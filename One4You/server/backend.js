const bucket = 'one4you-media';
const maxImageSize = 4 * 1024 * 1024;
const mimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

export function json(body, status = 200) {
  return Response.json(body, { status });
}

export async function smallJson(request) {
  if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') return null;
  if (!request.body) return null;

  const reader = request.body.getReader();
  const chunks = [];
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.length;
      if (length > 8192) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export function supabaseBackend(config) {
  const ready = Boolean(config.url && config.publicKey && config.secretKey);
  if (ready) {
    const endpoint = new URL(config.url);
    const local = config.local && endpoint.protocol === 'http:' && endpoint.hostname === '127.0.0.1';
    if ((!local && endpoint.protocol !== 'https:') || endpoint.origin !== config.url) {
      throw new Error('Configuração inválida do Supabase.');
    }
  }

  async function db(path, { method = 'GET', body, prefer } = {}) {
    const headers = { apikey: config.secretKey };
    if (config.secretKey.startsWith('eyJ')) headers.Authorization = 'Bearer ' + config.secretKey;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (prefer) headers.Prefer = prefer;
    const response = await fetch(config.url + '/rest/v1/' + path, {
      method, headers, body: body === undefined ? undefined : JSON.stringify(body),
      redirect: 'error', signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      const details = await response.json().catch(() => null);
      const code = typeof details?.code === 'string' && /^[a-z\d_]{1,35}$/i.test(details.code) ? details.code : '';
      console.error('Operação no banco Supabase falhou. HTTP ' + response.status + (code ? ' (' + code + ')' : ''));
      throw new Error('O Supabase não concluiu a operação no banco.');
    }
    const text = await response.text();
    return text ? JSON.parse(text) : null;
  }

  async function auth(path, { method = 'GET', token, body } = {}) {
    const headers = { apikey: config.publicKey };
    if (token) headers.Authorization = 'Bearer ' + token;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const response = await fetch(config.url + '/auth/v1' + path, {
      method, headers, body: body === undefined ? undefined : JSON.stringify(body),
      redirect: 'error', signal: AbortSignal.timeout(8000),
    });
    if (response.status === 429) return { limited: true };
    if (response.status >= 500) throw new Error('O Supabase Auth está indisponível.');
    if (!response.ok) return null;
    const text = await response.text();
    return text ? JSON.parse(text) : {};
  }

  return {
    ready,
    db,
    auth,
    rpc: (name, body = {}) => db('rpc/' + name, { method: 'POST', body }),
    content: {
      async read() {
        if (!ready && config.local) return null;
        if (!ready) throw new Error('Configure o banco de dados do One4You.');
        return (await db('one4you_content?id=eq.1&select=revision,payload'))[0] ?? null;
      },
      save: (revision, payload) => db('rpc/one4you_save_content', {
        method: 'POST', body: { p_revision: revision, p_payload: payload },
      }),
    },
    media: {
      async upload(request, type, size) {
        if (!mimeTypes.has(type) || !size || size > maxImageSize) {
          return json({ error: 'Envie uma imagem JPG, PNG, WebP ou AVIF de até 4 MB.' }, 400);
        }
        const bytes = Buffer.from(await request.arrayBuffer());
        if (bytes.length !== size || !matchesImage(bytes, type)) {
          return json({ error: 'O conteúdo do arquivo não corresponde ao formato da imagem.' }, 400);
        }
        const id = crypto.randomUUID();
        const headers = { apikey: config.secretKey, 'Content-Type': type };
        if (config.secretKey.startsWith('eyJ')) headers.Authorization = 'Bearer ' + config.secretKey;
        const uploaded = await fetch(config.url + '/storage/v1/object/' + bucket + '/' + id, {
          method: 'POST', headers, body: bytes, redirect: 'error', signal: AbortSignal.timeout(15000),
        });
        if (!uploaded.ok) throw new Error('O Supabase não concluiu o envio da imagem.');
        return json({ url: '/media/' + id }, 201);
      },
      redirect(id) {
        return ready ? Response.redirect(config.url + '/storage/v1/object/public/' + bucket + '/' + id, 302) :
          new Response(null, { status: 404 });
      },
    },
  };
}

function matchesImage(data, type) {
  if (type === 'image/jpeg') return data.subarray(0, 3).toString('hex') === 'ffd8ff';
  if (type === 'image/png') return data.subarray(0, 8).toString('hex') === '89504e470d0a1a0a';
  if (type === 'image/webp') return data.toString('ascii', 0, 4) === 'RIFF' &&
    data.toString('ascii', 8, 12) === 'WEBP';
  return data.toString('ascii', 4, 8) === 'ftyp' && ['avif','avis'].includes(data.toString('ascii', 8, 12));
}
