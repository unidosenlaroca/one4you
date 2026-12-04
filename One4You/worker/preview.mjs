import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import { DatabaseSync } from 'node:sqlite';
import worker from '../dist/server/index.js';

const db = new DatabaseSync(':memory:');
db.exec(readFileSync(new URL('../drizzle/0000_conteudo.sql', import.meta.url), 'utf8'));
const media = new Map();
const env = {
  ADMIN_EMAIL: 'preview@one4you.invalid',
  DB: {
    prepare(sql) {
      const statement = db.prepare(sql);
      return {
        first: () => statement.get(),
        bind: (...args) => ({
          run: () => ({ meta: { changes: statement.run(...args).changes } }),
        }),
      };
    },
  },
  BUCKET: {
    async put(key, body, { httpMetadata }) {
      const bytes = new Uint8Array(await new Response(body).arrayBuffer());
      media.set(key, { bytes, httpMetadata });
    },
    get(key, { range }) {
      const item = media.get(key);
      if (!item) return null;

      const { bytes, httpMetadata } = item;
      const result = {
        body: bytes,
        size: bytes.length,
        writeHttpMetadata: headers => headers.set('Content-Type', httpMetadata.contentType),
      };
      const match = range.get('Range')?.match(/^bytes=(\d+)-(\d*)$/);
      if (match) {
        const offset = Number(match[1]);
        const end = match[2] ? Number(match[2]) + 1 : bytes.length;
        const part = bytes.subarray(offset, end);
        if (part.length) {
          result.body = part;
          result.range = { offset, length: part.length };
        }
      }
      return result;
    },
  },
};

createServer(async (req, res) => {
  try {
    const headers = new Headers(req.headers);
    const localOrigin = 'http://' + req.headers.host;
    const previewOrigin = process.env.ONE4YOU_PREVIEW_ORIGIN;
    const origin = previewOrigin && headers.get('origin') === previewOrigin ? previewOrigin : localOrigin;
    const url = new URL(req.url, origin);
    headers.set('oai-authenticated-user-id', 'local-preview');
    headers.set('oai-authenticated-user-email', env.ADMIN_EMAIL);
    const options = { method: req.method, headers };
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      options.body = Readable.toWeb(req);
      options.duplex = 'half';
    }
    const response = await worker.fetch(new Request(url, options), env);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    if (response.body) Readable.fromWeb(response.body).pipe(res);
    else res.end();
  } catch (error) {
    console.error(error);
    res.writeHead(500);
    res.end('Falha na prévia local.');
  }
}).listen(Number(process.env.PORT || 3000), process.env.HOST || '127.0.0.1');
