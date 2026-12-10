import { getAdminSession } from './admin-auth.js';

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

  const session = await getAdminSession(request, env);
  if (!session.authenticated) {
    return new Response('Unauthorized', {
      status: 401,
      headers: { 'Cache-Control': 'no-store' },
    });
  }

  if (!env.B2_KEY_ID || !env.B2_APP_KEY || !env.B2_BUCKET_NAME) {
    return new Response('Backblaze B2 is not configured', { status: 503 });
  }

  const url = new URL(request.url);
  const name = (url.searchParams.get('name') || '').trim();
  if (!name || name.includes('..') || name.startsWith('/')) {
    return new Response('Invalid file name', { status: 400 });
  }

  // Строгая изоляция между Папкой 1 (main) и Папкой 2 (folder2/)
  const isInFolder2 = name.startsWith(FOLDER2_PREFIX);
  if ((session.folder === 'folder2' && !isInFolder2) || (session.folder === 'main' && isInFolder2)) {
    return new Response('Forbidden', {
      status: 403,
      headers: { 'Cache-Control': 'no-store' },
    });
  }

  const range = request.headers.get('range') || '';
  const cache = typeof caches !== 'undefined' && caches.default ? caches.default : null;
  const cacheKeyUrl =
    url.origin +
    '/__b2_edge_cache/' +
    encodeURIComponent(env.B2_BUCKET_NAME) +
    '/' +
    encodeURIComponent(name) +
    '?r=' +
    encodeURIComponent(range || 'full');
  const cacheKey = new Request(cacheKeyUrl, { method: 'GET' });

  // 1. Ближайший Edge-кэш Cloudflare (доступен только после проверки сессии и папки)
  if (cache && request.method === 'GET') {
    try {
      const hit = await cache.match(cacheKey);
      if (hit) {
        const origStatus = Number(hit.headers.get('x-b2-orig-status')) || 200;
        const headers = new Headers();
        headers.set('Content-Type', hit.headers.get('content-type') || 'audio/mpeg');
        headers.set('Accept-Ranges', 'bytes');
        headers.set('Cache-Control', 'private, no-store');
        headers.set('X-B2-Cache', 'HIT');
        const cr = hit.headers.get('x-b2-orig-content-range');
        if (cr) headers.set('Content-Range', cr);
        const cl = hit.headers.get('content-length');
        if (cl) headers.set('Content-Length', cl);
        const etag = hit.headers.get('etag');
        if (etag) headers.set('ETag', etag);

        return new Response(hit.body, { status: origStatus, headers });
      }
    } catch (_) {}
  }

  // 2. Промах кэша: кэшированный токен B2 + стриминг из Backblaze B2
  try {
    let auth = await authorizeB2(env, false);
    const buildDownload = (a) =>
      `${a.downloadUrl}/file/${encodeURIComponent(env.B2_BUCKET_NAME)}/${encodeB2Path(name)}`;

    const fetchFromB2 = (a) => {
      const upstreamHeaders = new Headers({ Authorization: a.authorizationToken });
      if (range) upstreamHeaders.set('Range', range);
      return fetch(buildDownload(a), {
        method: request.method,
        headers: upstreamHeaders,
      });
    };

    let upstream = await fetchFromB2(auth);
    if (upstream.status === 401) {
      auth = await authorizeB2(env, true);
      upstream = await fetchFromB2(auth);
    }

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
    headers.set('Cache-Control', 'private, no-store');
    headers.set('X-B2-Cache', 'MISS');

    if (request.method === 'HEAD') {
      return new Response(null, { status: upstream.status, headers });
    }

    const contentLength = Number(headers.get('content-length') || '0');
    const shouldEdgeCache =
      cache &&
      (upstream.status === 200 || upstream.status === 206) &&
      contentLength > 0 &&
      contentLength <= 25 * 1024 * 1024;

    if (shouldEdgeCache && upstream.body) {
      const [clientStream, cacheStream] = upstream.body.tee();
      const cacheHeaders = new Headers({
        'Content-Type': headers.get('content-type') || 'audio/mpeg',
        'Content-Length': String(contentLength),
        'Cache-Control': 'public, max-age=604800',
        'X-B2-Orig-Status': String(upstream.status),
      });
      if (headers.has('content-range')) {
        cacheHeaders.set('X-B2-Orig-Content-Range', headers.get('content-range'));
      }
      if (headers.has('etag')) {
        cacheHeaders.set('ETag', headers.get('etag'));
      }

      context.waitUntil(
        cache
          .put(cacheKey, new Response(cacheStream, { status: 200, headers: cacheHeaders }))
          .catch(() => {})
      );

      return new Response(clientStream, { status: upstream.status, headers });
    }

    return new Response(upstream.body, { status: upstream.status, headers });
  } catch (err) {
    return new Response('Stream error: ' + String(err && err.message ? err.message : err), {
      status: 502,
    });
  }
}
