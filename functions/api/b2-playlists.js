import { getAdminSession } from './admin-auth.js';

let cachedAuth = null;
const AUTH_TTL_MS = 12 * 60 * 60 * 1000;

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function authorizeB2(env, forceRefresh) {
  if (!forceRefresh && cachedAuth && Date.now() < cachedAuth.expiresAt) {
    return cachedAuth.data;
  }
  const creds = btoa(`${env.B2_KEY_ID}:${env.B2_APP_KEY}`);
  const res = await fetch('https://api.backblazeb2.com/b2api/v2/b2_authorize_account', {
    headers: { Authorization: `Basic ${creds}` },
  });
  if (!res.ok) throw new Error('B2 auth failed: ' + res.status);
  const data = await res.json();
  cachedAuth = { data, expiresAt: Date.now() + AUTH_TTL_MS };
  return data;
}

function getPlaylistFileName(folder) {
  return folder === 'folder2' ? 'folder2/_playlists.json' : '_playlists.json';
}

function encodeB2Path(fileName) {
  return fileName
    .split('/')
    .map((s) => encodeURIComponent(s))
    .join('/');
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const session = await getAdminSession(request, env);
  if (!session.authenticated) {
    return Response.json({ ok: false, playlists: [] }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  }
  if (!env.B2_KEY_ID || !env.B2_APP_KEY || !env.B2_BUCKET_NAME) {
    return Response.json({ ok: true, playlists: [] }, { headers: { 'Cache-Control': 'no-store' } });
  }

  try {
    let auth = await authorizeB2(env, false);
    const fileName = getPlaylistFileName(session.folder);
    const download = (a) =>
      fetch(`${a.downloadUrl}/file/${encodeURIComponent(env.B2_BUCKET_NAME)}/${encodeB2Path(fileName)}`, {
        headers: { Authorization: a.authorizationToken },
      });

    let res = await download(auth);
    if (res.status === 401) {
      auth = await authorizeB2(env, true);
      res = await download(auth);
    }

    if (res.status === 404) {
      return Response.json({ ok: true, folder: session.folder, playlists: [] }, { headers: { 'Cache-Control': 'no-store' } });
    }
    if (!res.ok) {
      return Response.json({ ok: false, playlists: [] }, { status: 502 });
    }

    const parsed = await res.json();
    const playlists = Array.isArray(parsed) ? parsed : Array.isArray(parsed.playlists) ? parsed.playlists : [];
    return Response.json(
      { ok: true, folder: session.folder, playlists },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return Response.json(
      { ok: false, error: String(err && err.message ? err.message : err), playlists: [] },
      { status: 502 }
    );
  }
}

export async function onRequestPut(context) {
  const { request, env } = context;
  const session = await getAdminSession(request, env);
  if (!session.authenticated) {
    return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }
  if (!env.B2_KEY_ID || !env.B2_APP_KEY || !env.B2_BUCKET_ID) {
    return Response.json({ ok: false, error: 'B2 not configured' }, { status: 503 });
  }

  let body;
  try {
    body = await request.json();
  } catch (_) {
    return Response.json({ ok: false, error: 'Invalid JSON' }, { status: 400 });
  }

  const playlists = Array.isArray(body && body.playlists) ? body.playlists.slice(0, 60) : [];
  const payloadStr = JSON.stringify({ playlists, updatedAt: Date.now() });
  const payloadBuf = new TextEncoder().encode(payloadStr);
  if (payloadBuf.byteLength > 2 * 1024 * 1024) {
    return Response.json({ ok: false, error: 'Payload too large' }, { status: 413 });
  }

  try {
    let auth = await authorizeB2(env, false);
    const getUploadUrl = (a) =>
      fetch(`${a.apiUrl}/b2api/v2/b2_get_upload_url`, {
        method: 'POST',
        headers: {
          Authorization: a.authorizationToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ bucketId: env.B2_BUCKET_ID }),
      });

    let upUrlRes = await getUploadUrl(auth);
    if (upUrlRes.status === 401) {
      auth = await authorizeB2(env, true);
      upUrlRes = await getUploadUrl(auth);
    }
    if (!upUrlRes.ok) {
      return Response.json({ ok: false, error: 'Failed to get upload URL' }, { status: 502 });
    }
    const upInfo = await upUrlRes.json();
    const sha1Hex = toHex(await crypto.subtle.digest('SHA-1', payloadBuf));
    const fileName = getPlaylistFileName(session.folder);

    const upRes = await fetch(upInfo.uploadUrl, {
      method: 'POST',
      headers: {
        Authorization: upInfo.authorizationToken,
        'X-Bz-File-Name': encodeB2Path(fileName),
        'Content-Type': 'application/json',
        'Content-Length': String(payloadBuf.byteLength),
        'X-Bz-Content-Sha1': sha1Hex,
      },
      body: payloadBuf,
    });

    if (!upRes.ok) {
      return Response.json({ ok: false, error: 'Failed to save playlists' }, { status: 502 });
    }

    return Response.json({ ok: true, folder: session.folder, count: playlists.length });
  } catch (err) {
    return Response.json({ ok: false, error: String(err && err.message ? err.message : err) }, { status: 502 });
  }
}
