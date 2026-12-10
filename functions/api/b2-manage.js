import { getAdminSession } from './admin-auth.js';

const FOLDER2_PREFIX = 'folder2/';

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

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

export async function onRequestPost(context) {
  const { request, env } = context;
  const session = await getAdminSession(request, env);
  if (!session.authenticated) {
    return Response.json({ ok: false, error: 'Требуется вход администратора' }, { status: 401 });
  }
  if (!env.B2_KEY_ID || !env.B2_APP_KEY || !env.B2_BUCKET_ID) {
    return Response.json({ ok: false, error: 'Backblaze B2 ещё не подключён' }, { status: 503 });
  }

  const rawName = request.headers.get('x-file-name') || '';
  let fileName = '';
  try {
    fileName = decodeURIComponent(rawName).trim();
  } catch (_) {
    fileName = rawName.trim();
  }
  fileName = fileName.replace(/[\\]+/g, '/').replace(/^\/+/, '');
  if (!fileName || fileName.includes('..')) {
    return Response.json({ ok: false, error: 'Некорректное имя файла' }, { status: 400 });
  }

  // Привязываем загрузку строго к текущей авторизованной папке
  if (session.folder === 'folder2') {
    const cleanBase = fileName.replace(/^folder2\//, '');
    fileName = FOLDER2_PREFIX + cleanBase;
  } else if (fileName.startsWith(FOLDER2_PREFIX)) {
    return Response.json({ ok: false, error: 'Нет доступа к папке folder2/' }, { status: 403 });
  }

  try {
    const fileBuf = await request.arrayBuffer();
    if (!fileBuf) {
      return Response.json({ ok: false, error: 'Пустой файл' }, { status: 400 });
    }

    const sha1Buf = await crypto.subtle.digest('SHA-1', fileBuf);
    const sha1Hex = toHex(sha1Buf);

    const auth = await authorizeB2(env);
    const uploadUrlRes = await fetch(`${auth.apiUrl}/b2api/v2/b2_get_upload_url`, {
      method: 'POST',
      headers: {
        Authorization: auth.authorizationToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ bucketId: env.B2_BUCKET_ID }),
    });
    if (!uploadUrlRes.ok) {
      return Response.json({ ok: false, error: 'Не удалось получить URL загрузки B2' }, { status: 502 });
    }
    const uploadInfo = await uploadUrlRes.json();

    const contentType = request.headers.get('content-type') || 'audio/mpeg';
    const encodedName = fileName
      .split('/')
      .map((s) => encodeURIComponent(s))
      .join('/');

    const uploadRes = await fetch(uploadInfo.uploadUrl, {
      method: 'POST',
      headers: {
        Authorization: uploadInfo.authorizationToken,
        'X-Bz-File-Name': encodedName,
        'Content-Type': contentType,
        'Content-Length': String(fileBuf.byteLength),
        'X-Bz-Content-Sha1': sha1Hex,
      },
      body: fileBuf,
    });

    if (!uploadRes.ok) {
      const errText = await uploadRes.text();
      return Response.json(
        { ok: false, error: 'Ошибка загрузки в B2: ' + errText.slice(0, 180) },
        { status: 502 }
      );
    }

    const uploaded = await uploadRes.json();
    return Response.json({
      ok: true,
      folder: session.folder,
      fileId: uploaded.fileId,
      fileName: uploaded.fileName,
      size: uploaded.contentLength,
    });
  } catch (err) {
    return Response.json(
      { ok: false, error: String(err && err.message ? err.message : err) },
      { status: 502 }
    );
  }
}

export async function onRequestDelete(context) {
  const { request, env } = context;
  const session = await getAdminSession(request, env);
  if (!session.authenticated) {
    return Response.json({ ok: false, error: 'Требуется вход администратора' }, { status: 401 });
  }
  if (!env.B2_KEY_ID || !env.B2_APP_KEY) {
    return Response.json({ ok: false, error: 'Backblaze B2 ещё не подключён' }, { status: 503 });
  }

  const url = new URL(request.url);
  const fileId = (url.searchParams.get('fileId') || '').trim();
  const fileName = (url.searchParams.get('name') || '').trim();
  if (!fileId || !fileName) {
    return Response.json({ ok: false, error: 'Не указаны fileId и name' }, { status: 400 });
  }

  const isInFolder2 = fileName.startsWith(FOLDER2_PREFIX);
  if ((session.folder === 'folder2' && !isInFolder2) || (session.folder === 'main' && isInFolder2)) {
    return Response.json({ ok: false, error: 'Нет доступа к файлу из другой папки' }, { status: 403 });
  }

  try {
    const auth = await authorizeB2(env);
    const delRes = await fetch(`${auth.apiUrl}/b2api/v2/b2_delete_file_version`, {
      method: 'POST',
      headers: {
        Authorization: auth.authorizationToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fileId, fileName }),
    });
    if (!delRes.ok) {
      const errText = await delRes.text();
      return Response.json({ ok: false, error: errText.slice(0, 180) }, { status: 502 });
    }
    return Response.json({ ok: true });
  } catch (err) {
    return Response.json(
      { ok: false, error: String(err && err.message ? err.message : err) },
      { status: 502 }
    );
  }
}
