import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve } from 'node:path';
import { createApplication, readConfig } from './application.js';
import { nodeRequest, writeResponse } from './node-http.js';

const config = readConfig();
const app = createApplication(config);
const staticRoot = resolve('vercel-public');
const types = new Map(Object.entries({
  '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.jpg':'image/jpeg', '.png':'image/png', '.webp':'image/webp', '.mp4':'video/mp4',
  '.woff2':'font/woff2',
}));

createServer(async (req,res) => {
  let request;
  try {
    request = nodeRequest(req,config.origin);
  } catch {
    res.writeHead(404);
    return res.end();
  }
  const path = new URL(request.url).pathname;
  if (['GET','HEAD'].includes(req.method) &&
      (/^\/assets\/[^.]/.test(path) || ['/login.js','/privacy.js','/privacy.css'].includes(path))) {
    const file = resolve(staticRoot, '.' + path);
    const info = await stat(file).catch(() => null);
    if (info?.isFile()) {
      res.writeHead(200, {
        'Content-Type':types.get(extname(file)) ?? 'application/octet-stream',
        'Content-Length':info.size,
        'X-Content-Type-Options':'nosniff',
      });
      if (req.method === 'HEAD') return res.end();
      return createReadStream(file).pipe(res);
    }
  }
  writeResponse(res,await app(request));
}).listen(Number(process.env.PORT || 3000),process.env.HOST || '127.0.0.1');
