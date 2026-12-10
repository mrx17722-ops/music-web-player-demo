import { getAdminSession } from './admin-auth.js';

const AUDIO_EXT_RE = /\.(mp3|m4a|wav|ogg|flac|aac)$/i;
const FOLDER2_PREFIX = 'folder2/';
let cachedAuth = null;
const AUTH_TTL_MS = 12 * 60 * 60 * 1000;

async function authorizeB2(env, forceRefresh) {
  if (!forceRefresh && cachedAuth && Date.now() < cachedAuth.expiresAt) {
    return cachedAuth.data;
  }
  const creds = btoa(`${env.B2_KEY_ID}:${env.B2_APP_KEY}`);
  const res = await fetch('https://api.backblazeb2.com/b2api/v2/b2_authorize_account', {
    headers: { Authorization: `Basic ${creds}` },
  });
  if (!res.ok) {
    throw new Error('B2 auth failed: ' + res.status);
  }
  const data = await res.json();
  cachedAuth = { data, expiresAt: Date.now() + AUTH_TTL_MS };
  return data;
}

function parseTrackName(fileName, folder) {
  const base = fileName.split('/').pop() || fileName;
  const noExt = base.replace(/\.[^.]+$/, '').trim();
  const dashIdx = noExt.indexOf(' - ');
  if (dashIdx > 0 && dashIdx < noExt.length - 3) {
    return {
      artist: noExt.slice(0, dashIdx).trim(),
      title: noExt.slice(dashIdx + 3).trim(),
    };
  }
  return {
    artist: folder === 'folder2' ? 'Папка 2' : 'Облачная папка',
    title: noExt || base,
  };
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const session = await getAdminSession(request, env);
  if (!session.authenticated) {
    return Response.json(
      { configured: false, restricted: true, tracks: [] },
      {
        status: 401,
        headers: { 'Cache-Control': 'no-store' },
      }
    );
  }

  if (!env.B2_KEY_ID || !env.B2_APP_KEY || !env.B2_BUCKET_ID || !env.B2_BUCKET_NAME) {
    return Response.json({
      configured: false,
      folder: session.folder,
      tracks: [],
    });
  }

  try {
    let auth = await authorizeB2(env, false);
    const listBody = {
      bucketId: env.B2_BUCKET_ID,
      maxFileCount: 1000,
    };
    if (session.folder === 'folder2') {
      listBody.prefix = FOLDER2_PREFIX;
    }

    const fetchList = (a) =>
      fetch(`${a.apiUrl}/b2api/v2/b2_list_file_names`, {
        method: 'POST',
        headers: {
          Authorization: a.authorizationToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(listBody),
      });

    let listRes = await fetchList(auth);
    if (listRes.status === 401) {
      auth = await authorizeB2(env, true);
      listRes = await fetchList(auth);
    }

    if (!listRes.ok) {
      return Response.json(
        { configured: true, folder: session.folder, error: 'Не удалось прочитать папку Backblaze B2', tracks: [] },
        { status: 502 }
      );
    }

    const listData = await listRes.json();
    const files = Array.isArray(listData.files) ? listData.files : [];

    const tracks = files
      .filter((f) => {
        if (!f || f.action !== 'upload' || !AUDIO_EXT_RE.test(f.fileName)) return false;
        const isInFolder2 = f.fileName.startsWith(FOLDER2_PREFIX);
        return session.folder === 'folder2' ? isInFolder2 : !isInFolder2;
      })
      .map((f) => {
        const parsed = parseTrackName(f.fileName, session.folder);
        return {
          id: 'b2-' + f.fileId,
          fileId: f.fileId,
          fileName: f.fileName,
          displayName: f.fileName.startsWith(FOLDER2_PREFIX)
            ? f.fileName.slice(FOLDER2_PREFIX.length)
            : f.fileName,
          size: f.contentLength || 0,
          uploadedAt: f.uploadTimestamp || 0,
          title: parsed.title,
          artist: parsed.artist,
          src: 'api/b2-stream?name=' + encodeURIComponent(f.fileName),
          artwork: null,
          duration: 0,
          source: 'b2',
          isLive: false,
        };
      });

    return Response.json(
      {
        configured: true,
        folder: session.folder,
        tracks,
      },
      {
        headers: {
          'Cache-Control': 'no-store',
        },
      }
    );
  } catch (err) {
    return Response.json(
      { configured: true, folder: session.folder, error: String(err && err.message ? err.message : err), tracks: [] },
      { status: 502 }
    );
  }
}
