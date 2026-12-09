export async function onRequest(context) {
  const { request, env } = context;

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  const assetResponse = await env.ASSETS.fetch(new Request(request.url, { method: 'GET' }));
  if (!assetResponse.ok) {
    return assetResponse;
  }

  const buffer = await assetResponse.arrayBuffer();
  const total = buffer.byteLength;
  const contentType = assetResponse.headers.get('content-type') || 'audio/mpeg';
  const etag = assetResponse.headers.get('etag');

  const baseHeaders = new Headers({
    'Content-Type': contentType,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'public, max-age=86400',
    'Access-Control-Allow-Origin': '*',
  });
  if (etag) {
    baseHeaders.set('ETag', etag);
  }

  if (request.method === 'HEAD') {
    baseHeaders.set('Content-Length', String(total));
    return new Response(null, { status: 200, headers: baseHeaders });
  }

  const rangeHeader = request.headers.get('range');
  if (!rangeHeader) {
    baseHeaders.set('Content-Length', String(total));
    return new Response(buffer, { status: 200, headers: baseHeaders });
  }

  const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
  if (!match) {
    baseHeaders.set('Content-Range', `bytes */${total}`);
    return new Response('Range Not Satisfiable', { status: 416, headers: baseHeaders });
  }

  let start;
  let end;
  if (match[1] === '' && match[2] !== '') {
    // Suffix range: bytes=-500
    const suffixLength = Number.parseInt(match[2], 10);
    start = Math.max(0, total - suffixLength);
    end = total - 1;
  } else {
    start = Number.parseInt(match[1], 10);
    end = match[2] === '' ? total - 1 : Number.parseInt(match[2], 10);
  }

  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= total || start > end) {
    baseHeaders.set('Content-Range', `bytes */${total}`);
    return new Response('Range Not Satisfiable', { status: 416, headers: baseHeaders });
  }

  end = Math.min(end, total - 1);
  const chunk = buffer.slice(start, end + 1);

  baseHeaders.set('Content-Range', `bytes ${start}-${end}/${total}`);
  baseHeaders.set('Content-Length', String(chunk.byteLength));

  return new Response(chunk, {
    status: 206,
    headers: baseHeaders,
  });
}
