const AUDIO_EXT_RE = /\.(mp3|m4a|wav|ogg|flac|aac)$/i;

async function authorizeB2(env) {
  const creds = btoa(`${env.B2_KEY_ID}:${env.B2_APP_KEY}`);
  const res = await fetch('https://api.backblazeb2.com/b2api/v2/b2_authorize_account', {
    headers: { Authorization: `Basic ${creds}` },
  });
  if (!res.ok) {
    throw new Error('B2 auth failed: ' + res.status);
  }
  return res.json();
}

function parseTrackName(fileName) {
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
    artist: 'Облачная папка',
    title: noExt || base,
  };
}

export async function onRequestGet(context) {
  const { env } = context;
  if (!env.B2_KEY_ID || !env.B2_APP_KEY || !env.B2_BUCKET_ID || !env.B2_BUCKET_NAME) {
    return Response.json({
      configured: false,
      tracks: [],
    });
  }

  try {
    const auth = await authorizeB2(env);
    const listRes = await fetch(`${auth.apiUrl}/b2api/v2/b2_list_file_names`, {
      method: 'POST',
      headers: {
        Authorization: auth.authorizationToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        bucketId: env.B2_BUCKET_ID,
        maxFileCount: 1000,
      }),
    });

    if (!listRes.ok) {
      return Response.json(
        { configured: true, error: 'Не удалось прочитать папку Backblaze B2', tracks: [] },
        { status: 502 }
      );
    }

    const listData = await listRes.json();
    const files = Array.isArray(listData.files) ? listData.files : [];

    const tracks = files
      .filter((f) => f && f.action === 'upload' && AUDIO_EXT_RE.test(f.fileName))
      .map((f) => {
        const parsed = parseTrackName(f.fileName);
        return {
          id: 'b2-' + f.fileId,
          fileId: f.fileId,
          fileName: f.fileName,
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
      { configured: true, error: String(err && err.message ? err.message : err), tracks: [] },
      { status: 502 }
    );
  }
}
