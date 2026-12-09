const COOKIE_NAME = 'wp_admin_session';
const SESSION_TTL_SEC = 60 * 60 * 24 * 7; // 7 days

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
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

export async function isAdminRequest(request, env) {
  const secret = env.ADMIN_PASSWORD;
  if (!secret) return false;
  const cookies = parseCookies(request.headers.get('cookie'));
  const token = cookies[COOKIE_NAME];
  if (!token) return false;
  const dot = token.indexOf('.');
  if (dot <= 0) return false;
  const expStr = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const exp = Number.parseInt(expStr, 10);
  if (!Number.isFinite(exp) || Date.now() > exp) return false;
  const expected = await signValue(secret, 'admin:' + expStr);
  return sig === expected;
}

export async function onRequestGet(context) {
  const authenticated = await isAdminRequest(context.request, context.env);
  const configured = Boolean(context.env.ADMIN_PASSWORD);
  const b2Configured = Boolean(
    context.env.B2_KEY_ID &&
    context.env.B2_APP_KEY &&
    context.env.B2_BUCKET_ID &&
    context.env.B2_BUCKET_NAME
  );
  return Response.json({
    authenticated,
    configured,
    b2Configured,
    bucketName: authenticated && b2Configured ? context.env.B2_BUCKET_NAME : null,
  });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const secret = env.ADMIN_PASSWORD;
  if (!secret) {
    return Response.json(
      { ok: false, error: 'Пароль администратора ещё не задан в настройках Cloudflare Pages.' },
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
  if (password !== secret) {
    return Response.json({ ok: false, error: 'Неверный пароль' }, { status: 401 });
  }

  const exp = String(Date.now() + SESSION_TTL_SEC * 1000);
  const sig = await signValue(secret, 'admin:' + exp);
  const cookieVal = `${COOKIE_NAME}=${exp}.${sig}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_TTL_SEC}`;

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Set-Cookie': cookieVal,
    },
  });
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
