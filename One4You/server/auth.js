import {
  createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual,
} from 'node:crypto';
import QRCode from 'qrcode';
import { json, smallJson } from './backend.js';

const loginError = 'Não foi possível autenticar. Confira os dados e tente novamente.';
const pendingSeconds = 300;
const sessionSeconds = 1800;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const digest = value => createHash('sha256').update(value).digest();

export function readCookie(request, name) {
  return request.headers.get('Cookie')?.split(';').map(pair => pair.trim())
    .find(pair => pair.startsWith(name + '='))?.slice(name.length + 1);
}

export function cookie(name, value, seconds, secure) {
  return `${name}=${value}; Path=/; Max-Age=${seconds}; HttpOnly; SameSite=Strict${secure ? '; Secure' : ''}`;
}

function withCookies(response, ...cookies) {
  for (const value of cookies) response.headers.append('Set-Cookie', value);
  return response;
}

export function adminAuth(config, backend) {
  const secure = config.origin.startsWith('https:');
  const prefix = secure ? '__Host-' : '';
  const pendingName = prefix + 'one4you_pending';
  const sessionName = prefix + 'one4you_admin';
  const key = Buffer.from(config.cookieKey ?? '', 'hex');
  const missing = [
    !config.url && 'SUPABASE_URL',
    !config.publicKey && 'SUPABASE_PUBLISHABLE_KEY',
    !config.secretKey && 'SUPABASE_SECRET_KEY',
    !uuid.test(config.adminId ?? '') && 'ADMIN_USER_ID',
    (key.length !== 32 || !/^[a-f\d]{64}$/i.test(config.cookieKey)) && 'AUTH_COOKIE_KEY',
  ].filter(Boolean);
  const ready = backend.ready && missing.length === 0;
  const setupEnabled = (config.setupToken?.length ?? 0) >= 32;
  const setPending = (value, seconds) => cookie(pendingName, value, seconds, secure);
  const setSession = (value, seconds) => cookie(sessionName, value, seconds, secure);
  const invalid = () => json({ error: loginError }, 401);

  function pending(value) {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    const payload = JSON.stringify({ ...value, expires: Date.now() + pendingSeconds * 1000 });
    const encrypted = Buffer.concat([cipher.update(payload), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64url');
  }

  function readPending(request) {
    const value = readCookie(request, pendingName);
    if (!value || value.length > 3900 || !/^[\w-]+$/.test(value)) return null;
    try {
      const bytes = Buffer.from(value, 'base64url');
      const decipher = createDecipheriv('aes-256-gcm', key, bytes.subarray(0, 12));
      decipher.setAuthTag(bytes.subarray(12, 28));
      const payload = JSON.parse(Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]));
      return payload.expires > Date.now() ? payload : null;
    } catch {
      return null;
    }
  }

  function sessionHash(request) {
    const value = readCookie(request, sessionName);
    return ready && /^[\w-]{43}$/.test(value ?? '') ? digest(value).toString('hex') : null;
  }

  async function isAdmin(request) {
    const hash = sessionHash(request);
    if (!hash) return false;
    const matches = await backend.db(
      'one4you_admin_sessions?select=user_id&token_hash=eq.' + hash +
      '&user_id=eq.' + config.adminId + '&expires_at=gt.' + encodeURIComponent(new Date().toISOString()),
    );
    return matches.length === 1;
  }

  async function pinnedFactor() {
    const factors = await backend.db('one4you_admin_factors?select=factor_id&user_id=eq.' + config.adminId);
    return factors[0]?.factor_id ?? null;
  }

  async function login(body) {
    const email = typeof body?.email === 'string' ? body.email.trim() : '';
    if (!email || email.length > 254 || typeof body?.password !== 'string' ||
        !body.password || body.password.length > 1024) return invalid();
    if (!await backend.rpc('one4you_auth_attempt', { p_action: 'password' })) return limited();
    const login = await backend.auth('/token?grant_type=password', {
      method: 'POST', body: { email, password: body.password },
    });
    if (login?.limited) return limited();
    if (login?.user?.id !== config.adminId || !login.access_token) return invalid();

    const user = await backend.auth('/user', { token: login.access_token });
    if (user?.id !== config.adminId) return invalid();
    const factor = await pinnedFactor();
    if (factor && !user.factors?.some(entry => entry.id === factor &&
        entry.factor_type === 'totp' && entry.status === 'verified')) {
      return json({ error: 'O autenticador cadastrado está indisponível.' }, 403);
    }
    if (!factor && !setupEnabled) {
      return json({ error: 'O segundo fator ainda precisa ser ativado pelo administrador.' }, 403);
    }
    const value = pending({ jwt: login.access_token, factor, enrolling: !factor });
    if (value.length > 3900) throw new Error('Sessão de autenticação excedeu o limite.');
    return withCookies(json({ step: factor ? 'totp' : 'setup' }), setPending(value, pendingSeconds));
  }

  async function enroll(state, body) {
    if (!state.enrolling || state.factor || !setupEnabled || typeof body?.setupKey !== 'string') return invalid();
    if (!await backend.rpc('one4you_auth_attempt', { p_action: 'enroll' })) return limited();
    if (!timingSafeEqual(digest(body.setupKey), digest(config.setupToken))) return invalid();

    if (await pinnedFactor()) return invalid();
    const user = await backend.auth('/user', { token: state.jwt });
    if (user?.id !== config.adminId) return invalid();
    if (user.factors?.some(entry => entry.factor_type === 'totp' && entry.status === 'verified')) {
      return json({ error: 'Já existe um autenticador nessa conta. Confirme o cadastro pelo Supabase.' }, 409);
    }
    for (const factor of user.factors ?? []) {
      if (uuid.test(factor.id) && factor.factor_type === 'totp' && factor.status === 'unverified') {
        await backend.auth('/factors/' + factor.id, { method: 'DELETE', token: state.jwt });
      }
    }
    const factor = await backend.auth('/factors', {
      method: 'POST', token: state.jwt, body: { factor_type: 'totp', issuer: 'One4You' },
    });
    if (factor?.limited) return limited();
    if (!uuid.test(factor?.id ?? '') || !factor.totp?.uri || !factor.totp?.secret) {
      return json({ error: 'Não foi possível configurar o autenticador. Tente novamente.' }, 409);
    }
    const qr = await QRCode.toDataURL(factor.totp.uri, { width: 240, margin: 2 });
    return withCookies(
      json({ step: 'totp', qr, secret: factor.totp.secret }),
      setPending(pending({ ...state, factor: factor.id }), pendingSeconds),
    );
  }

  async function verify(state, body) {
    if (!uuid.test(state.factor ?? '') || typeof body?.code !== 'string' || !/^\d{6}$/.test(body.code)) return invalid();
    if (!await backend.rpc('one4you_auth_attempt', { p_action: 'totp' })) return limited();
    const path = '/factors/' + state.factor;
    const challenge = await backend.auth(path + '/challenge', { method: 'POST', token: state.jwt, body: {} });
    if (challenge?.limited) return limited();
    if (!uuid.test(challenge?.id ?? '')) return invalid();

    const result = await backend.auth(path + '/verify', {
      method: 'POST', token: state.jwt, body: { challenge_id: challenge.id, code: body.code },
    });
    if (result?.limited) return limited();
    if (!verifiedAdmin(result?.access_token, config.adminId)) return invalid();

    if (state.enrolling && setupEnabled) {
      await backend.db('one4you_admin_factors?on_conflict=user_id', {
        method: 'POST',
        body: { user_id: config.adminId, factor_id: state.factor },
        prefer: 'resolution=ignore-duplicates',
      });
    }
    if (await pinnedFactor() !== state.factor) return invalid();

    const token = randomBytes(32).toString('base64url');
    const now = new Date();
    await backend.db('one4you_admin_sessions?expires_at=lt.' + encodeURIComponent(now.toISOString()), { method: 'DELETE' });
    await backend.db('one4you_admin_sessions', {
      method: 'POST',
      body: {
        token_hash: digest(token).toString('hex'), user_id: config.adminId,
        expires_at: new Date(now.getTime() + sessionSeconds * 1000).toISOString(),
      },
    });
    return withCookies(json({ ok: true }), setPending('', 0), setSession(token, sessionSeconds));
  }

  async function handle(request, action) {
    if (!['login','enroll','verify','logout'].includes(action)) return json({ error:'Página não encontrada.' },404);
    if (request.method !== 'POST') return json({ error:'Método inválido.' },405);
    if (!ready) {
      console.error('Confira as variáveis do painel One4You: ' + missing.join(', '));
      return json({ error:'O acesso administrativo ainda está em configuração.' },503);
    }

    if (action === 'logout') {
      const hash = sessionHash(request);
      if (hash) await backend.db('one4you_admin_sessions?token_hash=eq.' + hash, { method: 'DELETE' });
      return withCookies(new Response(null, { status: 303, headers: { Location: config.adminPath + '/entrar' } }),
        setPending('', 0), setSession('', 0));
    }
    const body = await smallJson(request);
    if (!body) return json({ error: 'Dados inválidos.' }, 400);
    if (action === 'login') return login(body);
    const state = readPending(request);
    if (!state) return json({ error: 'O acesso expirou. Recomece pela senha.' }, 401);
    if (action === 'enroll') return enroll(state, body);
    return verify(state, body);
  }

  return { handle, isAdmin };
}

function verifiedAdmin(token, user) {
  if (typeof token !== 'string') return false;
  try {
    // This JWT comes directly from the trusted Supabase MFA verify response.
    const claims = JSON.parse(Buffer.from(token.split('.')[1], 'base64url'));
    return claims.aal === 'aal2' && claims.sub === user && claims.exp > Date.now() / 1000;
  } catch {
    return false;
  }
}

function limited() {
  const response = json({ error: 'Muitas tentativas. Aguarde alguns minutos antes de tentar novamente.' }, 429);
  response.headers.set('Retry-After', '300');
  return response;
}
