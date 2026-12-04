import { createApplication, readConfig } from '../server/application.js';
import { nodeRequest, writeResponse } from '../server/node-http.js';

let app;
let config;

export default async function handler(req,res) {
  try {
    config ??= readConfig();
    app ??= createApplication(config);
  } catch {
    console.error('Configure o ambiente do One4You na Vercel.');
    res.writeHead(503, { 'Cache-Control':'no-store' });
    return res.end('Serviço em configuração.');
  }

  let request;
  try {
    request = nodeRequest(req,config.origin,true);
  } catch {
    res.writeHead(404, { 'Cache-Control':'no-store' });
    return res.end('Página não encontrada.');
  }
  writeResponse(res,await app(request));
}
