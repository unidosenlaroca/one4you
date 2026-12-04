import { Readable } from 'node:stream';

export function nodeRequest(req, origin, vercel = false) {
  const incoming = new URL(req.url,origin);
  if (incoming.origin !== origin) throw new TypeError('Endereço inválido.');
  const path = vercel && incoming.pathname === '/api/one4you' ?
    incoming.searchParams.get('one4youRoute') : incoming.pathname;
  if (!path || !/^\/(?!\/)[a-z\d/._-]*$/i.test(path) || path.includes('..')) {
    throw new TypeError('Rota inválida.');
  }
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    if (Array.isArray(value)) value.forEach(item => headers.append(name,item));
    else if (value !== undefined) headers.set(name,value);
  }
  const options = { method:req.method, headers };
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    options.body = Readable.toWeb(req);
    options.duplex = 'half';
  }
  return new Request(origin + path,options);
}

export function writeResponse(res, response) {
  for (const [name,value] of response.headers) {
    if (name !== 'set-cookie') res.setHeader(name,value);
  }
  const cookies = response.headers.getSetCookie();
  if (cookies.length) res.setHeader('Set-Cookie',cookies);
  res.statusCode = response.status;
  if (response.body) Readable.fromWeb(response.body).pipe(res);
  else res.end();
}
