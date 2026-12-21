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

  const adminPath = env.ADMIN_PATH || (local ? '/painel-00000000000000000000000000000000' : '');
  return {
    local, origin:origin.origin,
    adminPath:/^\/painel-[a-f\d]{32}$/.test(adminPath) ? adminPath : null, url:env.SUPABASE_URL?.replace(/\/$/, ''),
    publicKey:env.SUPABASE_PUBLISHABLE_KEY, secretKey:env.SUPABASE_SECRET_KEY,
    adminId:env.ADMIN_USER_ID?.toLowerCase(), cookieKey:env.AUTH_COOKIE_KEY,
    setupToken:env.ADMIN_MFA_SETUP_TOKEN, privacyEmail:env.PRIVACY_CONTACT_EMAIL,
  };
}

export function createApplication(config) {
  const backend = supabaseBackend(config);
  const auth = adminAuth(config, backend);
  const base = config.adminPath;
  const workerEnv = { adminPath:base, isAdmin:auth.isAdmin, content:backend.content, media:backend.media };
  const panelRoutes = new Map([
    ['', '/admin'],
    ['/painel.js', '/admin.js'],
    ['/api/content', '/api/admin/content'],
    ['/api/media', '/api/admin/media'],
  ]);
  const legacyAdmin = /^\/(?:admin(?:\/|$|\.js$)|api\/(?:auth|admin)(?:\/|$))/;

  return async request => {
    const path = new URL(request.url).pathname.replace(/\/$/,'') || '/';
    const panelRoute = base && (path === base || path.startsWith(base + '/')) ? path.slice(base.length) : null;
    const privateRoute = panelRoute !== null || legacyAdmin.test(path);
    const sameOrigin = request.headers.get('Origin') === config.origin;
    const safeMethod = request.method === 'GET' || request.method === 'HEAD';
    let response;
    try {
      if (legacyAdmin.test(path)) {
        response = json({ error:'Página não encontrada.' },404);
      } else if (!safeMethod && !sameOrigin) {
        response = json({ error:'Origem inválida.' },403);
      } else if (panelRoute !== null) {
        if (safeMethod && panelRoute === '/entrar') {
          response = await auth.isAdmin(request) ? new Response(null,{ status:302, headers:{ Location:base } }) :
            html(loginPage.replaceAll('__ADMIN_PATH__',base));
        } else if (panelRoute.startsWith('/auth/')) {
          response = await auth.handle(request,panelRoute.slice('/auth/'.length));
        } else if (panelRoutes.has(panelRoute)) {
          const internalUrl = new URL(panelRoutes.get(panelRoute),request.url);
          response = await worker.fetch(new Request(internalUrl,request),workerEnv);
        } else {
          response = json({ error:'Página não encontrada.' },404);
        }
      } else if (path.startsWith('/api/privacy/')) {
        response = await privacyApi(request,path,config,backend);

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
    "font-src 'self' data:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
  ].join('; '));
  if (privateRoute) headers.set('X-Robots-Tag','noindex, nofollow');

  return new Response(head ? null : response.body, { status:response.status, headers });
}
