import { cookie, readCookie } from './auth.js';
import { json, smallJson } from './backend.js';

const days = 180 * 24 * 60 * 60;

export async function privacyApi(request, path, config, backend) {
  const secure = config.origin.startsWith('https:');
  const name = (secure ? '__Host-' : '') + 'one4you_privacy';
  const choice = readCookie(request, name);
  const signal = request.headers.get('Sec-GPC') === '1' || request.headers.get('DNT') === '1';

  if (path === '/api/privacy/consent' && request.method === 'GET') {
    return json({ choice: ['accepted','declined'].includes(choice) ? choice : null });
  }
  if (path === '/api/privacy/consent' && request.method === 'POST') {
    const body = await smallJson(request);
    if (!['accepted','declined'].includes(body?.choice)) return json({ error:'Escolha inválida.' },400);
    const selected = signal ? 'declined' : body.choice;
    return jsonWithCookie(selected, cookie(name, selected, days, secure));
  }
  if (path === '/api/privacy/pageview' && request.method === 'POST') {
    if (!signal && choice === 'accepted' && backend.ready) await backend.rpc('one4you_count_pageview');
    return new Response(null, { status:204 });
  }
  return json({ error:'Método inválido.' },405);
}

function jsonWithCookie(choice, value) {
  const response = json({ choice });
  response.headers.set('Set-Cookie',value);
  return response;
}
