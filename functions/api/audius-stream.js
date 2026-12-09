export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const id = (url.searchParams.get('id') || '').trim();

  if (!/^[A-Za-z0-9]{2,24}$/.test(id)) {
    return new Response('Invalid track id', { status: 400 });
  }

  const upstreamUrl =
    'https://discoveryprovider.audius.co/v1/tracks/' +
    encodeURIComponent(id) +
    '/stream?app_name=web_player_demo';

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
