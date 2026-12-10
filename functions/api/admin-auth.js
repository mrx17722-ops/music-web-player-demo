const COOKIE_NAME = 'wp_admin_session';
const SESSION_TTL_SEC = 60 * 60 * 24 * 7; // 7 days

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function getSigningSecret(env) {
  return `${env.ADMIN_PASSWORD || ''}:${env.ADMIN_PASSWORD_2 || ''}`;
}

async function signValue(secret, payload) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(payload));
  return toHex(sig);
}

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const eq = part.indexOf('=');
    if (eq > 0) {
      const k = part.slice(0, eq).trim();
      const v = part.slice(eq + 1).trim();
      out[k] = v;
    }
  }
  return out;
}

export function getFolderLabel(folder) {
  if (folder === 'folder2') return 'Папка 2 (folder2/)';
  if (folder === 'main') return 'Папка 1 (Основная)';
  return null;
}

export async function getAdminSession(request, env) {
  if (!env.ADMIN_PASSWORD && !env.ADMIN_PASSWORD_2) {
    return { authenticated: false, folder: null };
  }
  const cookies = parseCookies(request.headers.get('cookie'));
  const token = cookies[COOKIE_NAME];
  if (!token) return { authenticated: false, folder: null };

  const parts = token.split('.');
  if (parts.length !== 3) return { authenticated: false, folder: null };

  const [folder, expStr, sig] = parts;
  if (folder !== 'main' && folder !== 'folder2') {
    return { authenticated: false, folder: null };
  }
  const exp = Number.parseInt(expStr, 10);
  if (!Number.isFinite(exp) || Date.now() > exp) {
    return { authenticated: false, folder: null };
  }

  const expected = await signValue(getSigningSecret(env), `${folder}:${expStr}`);
  if (sig !== expected) {
    return { authenticated: false, folder: null };
  }
  return { authenticated: true, folder };
}

export async function isAdminRequest(request, env) {
  const session = await getAdminSession(request, env);
  return session.authenticated;
}

export async function onRequestGet(context) {
  const session = await getAdminSession(context.request, context.env);
  const configured = Boolean(context.env.ADMIN_PASSWORD || context.env.ADMIN_PASSWORD_2);
  const b2Configured = Boolean(
    context.env.B2_KEY_ID &&
    context.env.B2_APP_KEY &&
    context.env.B2_BUCKET_ID &&
    context.env.B2_BUCKET_NAME
  );
  return Response.json(
    {
      authenticated: session.authenticated,
      folder: session.folder,
      folderLabel: getFolderLabel(session.folder),
      configured,
      b2Configured,
      bucketName: session.authenticated && b2Configured ? context.env.B2_BUCKET_NAME : null,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env.ADMIN_PASSWORD && !env.ADMIN_PASSWORD_2) {
    return Response.json(
      { ok: false, error: 'Пароли администратора ещё не заданы в настройках Cloudflare Pages.' },
      { status: 503 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch (_) {
    return Response.json({ ok: false, error: 'Некорректный запрос' }, { status: 400 });
  }

  const password = typeof body.password === 'string' ? body.password : '';
  let folder = null;
  if (env.ADMIN_PASSWORD && password === env.ADMIN_PASSWORD) {
    folder = 'main';
  } else if (env.ADMIN_PASSWORD_2 && password === env.ADMIN_PASSWORD_2) {
    folder = 'folder2';
  }

  if (!folder) {
    return Response.json({ ok: false, error: 'Неверный пароль' }, { status: 401 });
  }

  const exp = String(Date.now() + SESSION_TTL_SEC * 1000);
  const sig = await signValue(getSigningSecret(env), `${folder}:${exp}`);
  const cookieVal = `${COOKIE_NAME}=${folder}.${exp}.${sig}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_TTL_SEC}`;

  return new Response(
    JSON.stringify({ ok: true, folder, folderLabel: getFolderLabel(folder) }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Set-Cookie': cookieVal,
      },
    }
  );
}

export async function onRequestDelete() {
  const clearCookie = `${COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Set-Cookie': clearCookie,
    },
  });
}
