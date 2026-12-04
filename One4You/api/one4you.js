import { createApplication, readConfig } from '../server/application.js';

let app;
let config;

function plain(message, status) {
  return new Response(message, {
    status,
    headers:{ 'Cache-Control':'no-store', 'Content-Type':'text/plain; charset=utf-8' },
  });
}

async function handle(request) {
  try {
    config ??= readConfig();
    app ??= createApplication(config);
  } catch {
    console.error('Confira SITE_ORIGIN e SUPABASE_URL nas variáveis do One4You.');
    return plain('Serviço em configuração.',503);
  }

  const url = new URL(request.url);
  const path = url.pathname === '/api/one4you' ? url.searchParams.get('one4youRoute') : url.pathname;
  if (!path || !/^\/(?!\/)[a-z\d/._-]*$/i.test(path) || path.includes('..')) {
    return plain('Página não encontrada.',404);
  }
  return app(new Request(config.origin + path,request));
}

export { handle as GET, handle as HEAD, handle as POST, handle as PUT };
