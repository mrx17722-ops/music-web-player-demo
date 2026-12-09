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

function encodeB2Path(fileName) {
  return fileName
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
}

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  if (!env.B2_KEY_ID || !env.B2_APP_KEY || !env.B2_BUCKET_NAME) {
    return new Response('Backblaze B2 is not configured', { status: 503 });
  }

  const url = new URL(request.url);
  const name = (url.searchParams.get('name') || '').trim();
  if (!name || name.includes('..') || name.startsWith('/')) {
    return new Response('Invalid file name', { status: 400 });
  }

  try {
    const auth = await authorizeB2(env);
    const downloadUrl = `${auth.downloadUrl}/file/${encodeURIComponent(env.B2_BUCKET_NAME)}/${encodeB2Path(name)}`;

    const upstreamHeaders = new Headers({
      Authorization: auth.authorizationToken,
    });
    const range = request.headers.get('range');
    if (range) {
      upstreamHeaders.set('Range', range);
    }

    const upstream = await fetch(downloadUrl, {
      method: request.method,
      headers: upstreamHeaders,
    });

    const headers = new Headers();
    const passThrough = [
      'content-type',
      'content-length',
      'content-range',
      'accept-ranges',
      'etag',
      'last-modified',
    ];
    for (const h of passThrough) {
      const val = upstream.headers.get(h);
      if (val) headers.set(h, val);
    }
    if (!headers.has('accept-ranges')) {
      headers.set('Accept-Ranges', 'bytes');
    }
    if (!headers.has('content-type') || headers.get('content-type') === 'b2/x-auto') {
      headers.set('Content-Type', 'audio/mpeg');
    }
    headers.set('Access-Control-Allow-Origin', '*');
    headers.set('Cache-Control', 'public, max-age=3600');

    return new Response(request.method === 'HEAD' ? null : upstream.body, {
      status: upstream.status,
      headers,
    });
  } catch (err) {
    return new Response('Stream error: ' + String(err && err.message ? err.message : err), {
      status: 502,
    });
  }
}
