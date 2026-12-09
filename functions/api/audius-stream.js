export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const audiusId = (url.searchParams.get('id') || '').trim();
  const jamendoId = (url.searchParams.get('jamendo') || '').trim();

  let upstreamUrl = null;
  if (audiusId && /^[A-Za-z0-9]{2,24}$/.test(audiusId)) {
    upstreamUrl =
      'https://discoveryprovider.audius.co/v1/tracks/' +
      encodeURIComponent(audiusId) +
      '/stream?app_name=web_player';
  } else if (jamendoId && /^\d{1,12}$/.test(jamendoId)) {
    upstreamUrl =
      'https://prod-1.storage.jamendo.com/?trackid=' +
      encodeURIComponent(jamendoId) +
      '&format=mp32';
  } else {
    return new Response('Invalid track id', { status: 400 });
  }

  const upstream = await fetch(upstreamUrl, { redirect: 'follow' });
  if (!upstream.ok) {
    return new Response('Upstream error', { status: upstream.status });
  }

  const headers = new Headers();
  headers.set('Content-Type', upstream.headers.get('content-type') || 'audio/mpeg');
  const len = upstream.headers.get('content-length');
  if (len) headers.set('Content-Length', len);
  headers.set('Access-Control-Allow-Origin', '*');
  headers.set('Cache-Control', 'public, max-age=3600');

  return new Response(upstream.body, {
    status: 200,
    headers,
  });
}
