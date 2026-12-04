import { readFileSync } from 'node:fs';
import worker from '../dist/server/index.js';
import { adminAuth } from './auth.js';
import { json, supabaseBackend } from './backend.js';
import { privacyApi } from './privacy-api.js';

const loginPage = readFileSync(new URL('./login.html', import.meta.url),'utf8');
const privacyPage = readFileSync(new URL('./privacy.html', import.meta.url),'utf8');
const html = page => new Response(page, { headers:{ 'Content-Type':'text/html; charset=utf-8' } });

export function readConfig(env = process.env) {
  const local = !env.VERCEL && env.NODE_ENV !== 'production';
  const fallback = 'http://127.0.0.1:' + (env.PORT || '3000');
  const origin = new URL(env.SITE_ORIGIN || (local ? fallback : ''));
  if ((!local && origin.protocol !== 'https:') || origin.username || origin.password ||
      origin.pathname !== '/' || origin.search || origin.hash) throw new Error('SITE_ORIGIN inválida.');

  return {
    local, origin:origin.origin, url:env.SUPABASE_URL?.replace(/\/$/, ''),
    publicKey:env.SUPABASE_PUBLISHABLE_KEY, secretKey:env.SUPABASE_SECRET_KEY,
    adminId:env.ADMIN_USER_ID?.toLowerCase(), cookieKey:env.AUTH_COOKIE_KEY,
    setupToken:env.ADMIN_MFA_SETUP_TOKEN, privacyEmail:env.PRIVACY_CONTACT_EMAIL,
  };
}

export function createApplication(config) {
  const backend = supabaseBackend(config);
  const auth = adminAuth(config, backend);
  const workerEnv = { isAdmin:auth.isAdmin, content:backend.content, media:backend.media };

  return async request => {
    const path = new URL(request.url).pathname.replace(/\/$/,'') || '/';
    const privateRoute = path.startsWith('/admin') || path.startsWith('/api/admin/') || path.startsWith('/api/auth/');
    const sameOrigin = request.headers.get('Origin') === config.origin;
    const safeMethod = request.method === 'GET' || request.method === 'HEAD';
    let response;
    try {
      if (!safeMethod && !sameOrigin) {
        response = json({ error:'Origem inválida.' },403);
      } else if (path.startsWith('/api/auth/')) {
        response = await auth.handle(request,path);
      } else if (path.startsWith('/api/privacy/')) {
        response = await privacyApi(request,path,config,backend);
      } else if (safeMethod && path === '/admin/entrar') {
        response = await auth.isAdmin(request) ? new Response(null,{ status:302, headers:{ Location:'/admin' } }) : html(loginPage);
      } else if (safeMethod && path === '/privacidade') {
        const email = config.privacyEmail ?? '';
        const contact = /^[a-z\d._+%-]+@[a-z\d.-]+\.[a-z]{2,}$/i.test(email) ?
          '<p>Contato sobre privacidade <a href="mailto:' + email + '">' + email + '</a></p>' : '';
        response = html(privacyPage.replace('<p id="privacy-contact"></p>',contact));
      } else {
        response = await worker.fetch(request,workerEnv);
      }
    } catch {
      console.error('Falha no serviço One4You.');
      response = json({ error:'Serviço temporariamente indisponível.' },503);
    }
    return secureResponse(response,privateRoute,request.method === 'HEAD');
  };
}

function secureResponse(response, privateRoute, head) {
  const headers = new Headers(response.headers);
  headers.set('Cache-Control','no-store');
  headers.set('X-Content-Type-Options','nosniff');
  headers.set('X-Frame-Options','DENY');
  headers.set('Permissions-Policy','camera=(), microphone=(), geolocation=()');
  headers.set('Referrer-Policy','no-referrer');
  headers.set('Content-Security-Policy',[
    "default-src 'self'",
    "script-src 'self'",
    privateRoute ? "style-src 'self'" : "style-src 'self' 'unsafe-inline'",
    "img-src 'self' https: data:",
    "media-src 'self' https:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
  ].join('; '));
  if (privateRoute) headers.set('X-Robots-Tag','noindex, nofollow');

  return new Response(head ? null : response.body, { status:response.status, headers });
}
