const noCache = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
const json = (body, status = 200) => Response.json(body, {status, headers:noCache});
const mediaTypes = new Set(['image/jpeg','image/png','image/webp','image/avif','video/mp4']);

function validLink(value, local = false) {
  return typeof value === 'string' && (/^https:\/\/[^\s]+$/i.test(value) ||
    /^#[\w-]+$/.test(value) || /^\/(?!\/)[\w/.-]+$/.test(value) ||
    (local && /^[\w.-]+(?:\/[\w.-]+)*(?:\?v=\d+)?$/.test(value)));
}

function validStudio(data){
 const s=data.studio;
 if(s==null)return true;
 const ids=new Set(data.produtos.map(p=>p.uid));
 const txt=(t,n=5000)=>typeof t==='string'&&t.length<=n;
 const img=v=>!v||validLink(v,true);
 const color=v=>/^#[0-9a-f]{6}$/i.test(v);
 const list=(xs,fn)=>Array.isArray(xs)&&xs.length<=200&&xs.every(x=>x&&ids.has(x.id)&&fn(x));
 const place=x=>/^[a-z0-9]{2,5}$/i.test(x.code)&&color(x.tone)&&img(x.image)&&img(x.background)&&(x.strength===undefined||range(x.strength,0,100));
 const values=(obj,fn)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.values(obj).every(v=>fn(v));
 const range=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
 if(s.packing!==undefined&&(!Array.isArray(s.packing)||s.packing.length>3||
 !s.packing.every(id=>id===''||ids.has(id))||new Set(s.packing.filter(Boolean)).size!==s.packing.filter(Boolean).length))return false;
 const sections=['intro','claim','routes','catalogo','pedido','sobre'];
 if(s.layout!==undefined&&(!Array.isArray(s.layout)||s.layout.length!==6||
 !sections.every(id=>s.layout.some(x=>x?.id===id&&typeof x.show==='boolean'))||
 !s.layout.some(x=>x.show&&(x.id!=='claim'||s.belt?.length)&&(x.id!=='routes'||s.routes?.length))))return false;
 const fonts=['F','D','Georgia','Arial','Verdana','Trebuchet MS','Times New Roman'];
 const t=s.type,m=s.motion;
 if(t!==undefined&&(!fonts.includes(t?.display)||!fonts.includes(t.body)||!['hero','titles','bodySize','card','buttons'].every(k=>range(t[k],80,120))))return false;
 const options={approach:['normal','linear','cinema','none'],exit:['right','fade'],slide:['side','up','fade','zoom'],belt:['scroll','manual'],snap:['yes','no'],route:['left','up','fade','manual'],hover:['zoom','lift','none']};
 const limits={entryX:[-48,-12],entryY:[-62,-25],angle:[-12,6],zoom:[75,100],smoke:[0,100],bounce:[0,9],depth:[0,55],arc:[-3,5],pan:[0,3],tilt:[-20,20]};
 if(m!==undefined&&(!Object.entries(options).every(([k,v])=>v.includes(m?.[k]))||!Object.entries(limits).every(([k,v])=>range(m[k],...v))))return false;
 return ids.size===data.produtos.length&&data.produtos.every(p=>txt(p.uid,80)&&p.uid&&img(p.destaque))&&
 list(s.hero,x=>img(x.image))&&s.hero.length>=1&&s.hero.length<=3&&new Set(s.hero.map(x=>x.id)).size===s.hero.length&&
 list(s.belt,x=>place(x)&&txt(x.origin,100))&&list(s.routes,x=>place(x)&&txt(x.place,100)&&txt(x.title)&&txt(x.desc))&&
 values(s.text,txt)&&values(s.labels,txt)&&values(s.images,v=>!v||validLink(v))&&values(s.links,v=>validLink(v))&&values(s.colors,color)&&
 ['hero','belt','routes'].every(k=>Number.isFinite(s.speed?.[k])&&s.speed[k]>=10&&s.speed[k]<=1000);
}

function validate(data) {
  if (!data || !Array.isArray(data.produtos) || data.produtos.length > 200 || !data.values) return false;
  if (data.contact && (!validLink(data.contact) || !data.contact.startsWith('https://'))) return false;
  for (const [key, value] of Object.entries(data.values)) {
    const field = seed.fields.find(f => f.id === key);
    if (!field || typeof value !== 'string' || value.length > 3000) return false;
    if (['src','href'].includes(field.kind) && !validLink(value, field.kind === 'src')) return false;
  }
  const label = value => typeof value === 'string' && value.trim() && value.length <= 90;
  const { categorias, regioes } = data;
  if (!categorias || typeof categorias !== 'object' || Array.isArray(categorias) ||
      !Object.keys(seed.categorias).every(key => Object.hasOwn(categorias,key)) ||
      !Object.entries(categorias).every(([key,name]) =>
        (Object.hasOwn(seed.categorias,key) || /^nicho-[a-f0-9]{32}$/.test(key)) && label(name))) return false;
  if (!regioes || Object.keys(regioes).length !== Object.keys(seed.regioes).length ||
      !Object.keys(seed.regioes).every(key => label(regioes[key]))) return false;

  const gallery = entry => !entry || (Array.isArray(entry) && validLink(entry[0], true) && typeof entry[1] === 'string');
  return data.produtos.every(p => p && typeof p.nome === 'string' && p.nome.trim() &&
    Object.hasOwn(categorias,p.categoria) && Object.hasOwn(regioes,p.regiao) && p.regiao !== 'todas' &&
    ['alt','descricao','apresentacao'].every(k=>typeof p[k]==='string') && validLink(p.foto,true) &&
    (p.preco == null || (Number.isFinite(p.preco) && p.preco >= 0)) &&
    gallery(p.extra) && gallery(p.complementar) &&
    (!p.video || (typeof p.video.arquivo==='string' && p.video.arquivo.trim() && (!p.video.poster || validLink(p.video.poster,true)) && typeof p.video.legenda==='string')));
}

function contentConflict() {
  return json({error:'O conteúdo mudou em outra aba. Reabra o painel antes de publicar.'},409);
}

async function current(env) {
  const saved = env.content ? await env.content.read() :
    await env.DB.prepare('SELECT revision, payload FROM site_content WHERE id = 1').first();
  if (saved) {
    const data = typeof saved.payload === 'string' ? JSON.parse(saved.payload) : saved.payload;
    return {revision:saved.revision, data};
  }
  return {revision:0, data:initialContent()};
}

function initialContent() {
  const { fields, ...defaults } = seed;
  return {...defaults, values:{}};
}

async function saveContent(env, revision, data) {
  if (env.content) return env.content.save(revision,data);

  const payload = JSON.stringify(data);
  const result = revision === 0
    ? await env.DB.prepare('INSERT OR IGNORE INTO site_content VALUES (1, 1, ?)').bind(payload).run()
    : await env.DB.prepare('UPDATE site_content SET payload = ?, revision = revision + 1 WHERE id = 1 AND revision = ?').bind(payload,revision).run();
  return Boolean(result.meta.changes);
}

function contentScript(data) {
  const changes = seed.fields.filter(f => Object.hasOwn(data.values,f.id))
    .map(f => ({id:f.id, kind:f.kind, value:f.default.replace(f.value,()=>data.values[f.id])}));
  return `window.one4you = ${JSON.stringify(data)};
for (const field of ${JSON.stringify(changes)}) {
  const node = document.querySelector('[data-edit-' + field.kind + '="' + field.id + '"]');
  if (!node) continue;
  const text = field.kind === 'text' ? node.firstChild : node.nextSibling;
  if (field.kind === 'text' || field.kind === 'tail') {
    if (text?.nodeType === 3) text.nodeValue = field.value;
  } else {
    node.setAttribute(field.kind, field.value);
  }
}
const contact = document.querySelector('#import-contact');
if (one4you.contact && contact) {
  contact.href = one4you.contact;
  contact.hidden = false;
}
document.querySelectorAll('[data-category]').forEach(button => {
  if (one4you.categorias[button.dataset.category] && button.tagName === 'BUTTON') {
    button.textContent = one4you.categorias[button.dataset.category];
  }
});`;
}

function embedded(request, asset) {
  const [type, encoded] = asset;
  const bytes = Uint8Array.from(atob(encoded), c=>c.charCodeAt(0));
  const headers = {'Content-Type':type,'Cache-Control':'public, max-age=3600','Accept-Ranges':'bytes'};
  const range = request.headers.get('Range')?.match(/^bytes=(\d+)-(\d*)$/);
  if (range) {
    const start = Number(range[1]);
    const end = Math.min(range[2] ? Number(range[2]) : bytes.length-1, bytes.length-1);
    if (start > end) return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+bytes.length}});
    headers['Content-Range'] = `bytes ${start}-${end}/${bytes.length}`;
    headers['Content-Length'] = String(end-start+1);
    return new Response(request.method==='HEAD'?null:bytes.subarray(start,end+1),{status:206,headers});
  }
  headers['Content-Length'] = String(bytes.length);
  return new Response(request.method==='HEAD'?null:bytes,{headers});
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/$/,'') || '/';
    const method = request.method;
    const privatePath = path === '/admin' || path === '/admin.js' || path.startsWith('/api/admin/');
    if (privatePath) {
      if (env.isAdmin) {
        if (!await env.isAdmin(request)) {
          if (path === '/admin') return new Response(null,{status:302,headers:{...noCache,Location:env.adminPath + '/entrar'}});
          return json({error:'Sessão administrativa necessária. Entre em outra aba para manter as edições abertas.'},401);
        }
      } else {
        const id = request.headers.get('oai-authenticated-user-id');
        const email = request.headers.get('oai-authenticated-user-email')?.toLowerCase();
        if (!id && path === '/admin') return new Response(null,{status:302,headers:{...noCache,Location:'/signin-with-chatgpt?return_to=%2Fadmin'}});
        if (!id || !env.ADMIN_EMAIL || email !== env.ADMIN_EMAIL.toLowerCase()) return json({error:'Acesso reservado ao administrador da One4You.'},403);
      }
      if (method !== 'GET' && method !== 'HEAD' && request.headers.get('Origin') !== url.origin) return json({error:'Origem inválida.'},403);
      if (path === '/api/admin/content' && method === 'GET') return json({...await current(env),fields:seed.fields, defaults:seed.produtos});
      if (path === '/api/admin/content' && method === 'PUT') {
        const raw = await request.text();
        if (raw.length > 350000) return json({error:'O conteúdo excede o limite.'},413);
        let body;
        try { body = JSON.parse(raw); } catch { return json({error:'JSON inválido.'},400); }
        const {revision,data} = body ?? {};
        if (!Number.isInteger(revision) || revision < 0 || !validate(data) || !validStudio(data)) return json({error:'Confira as categorias, os campos obrigatórios, os links, as fotos e os preços.'},400);
        const saved = await current(env);
        if (revision !== saved.revision) return contentConflict();
        const existingVideos = new Set(saved.data.produtos.map(product => product.video?.arquivo));
        for (const product of data.produtos) {
          if (!product.video) continue;

          const address = supabaseVideoUrl(product.video.arquivo);
          if (address) product.video.arquivo = address;
          else if (!existingVideos.has(product.video.arquivo)) {
            return json({error:publicVideoUrlError},400);
          }
        }
        const updated = await saveContent(env,revision,data);
        if (!updated) return contentConflict();
        return json({revision:revision+1});
      }
      if (path === '/api/admin/media' && method === 'POST') {
        const type = request.headers.get('Content-Type');
        const size = Number(request.headers.get('Content-Length'));
        if (env.media) return env.media.upload(request,type,size);
        if (!mediaTypes.has(type) || !size || size > 12*1024*1024) return json({error:'Envie imagem JPG, PNG, WebP, AVIF ou vídeo MP4 de até 12 MB.'},400);
        const key = crypto.randomUUID();
        await env.BUCKET.put(key,request.body,{httpMetadata:{contentType:type}});
        return json({url:'/media/'+key},201);
      }
    }
    if (method !== 'GET' && method !== 'HEAD') return json({error:'Método inválido.'},405);
    if (path === '/conteudo.js') {
      const headers = {...noCache,'Content-Type':'text/javascript; charset=utf-8'};
      if (method === 'HEAD') return new Response(null,{headers});
      try {
        return new Response(contentScript((await current(env)).data),{headers});
      } catch {
        console.error('A vitrine exibiu o catálogo inicial porque não conseguiu ler o catálogo salvo.');
        const data = {...initialContent(), catalogoInicial:true};
        return new Response(contentScript(data),{headers});
      }
    }
    if (/^\/media\/[\da-f-]{36}$/.test(path)) {
      if (env.media) return env.media.redirect(path.slice(7));
      const object = await env.BUCKET.get(path.slice(7),{range:request.headers});
      if (!object) return new Response(null,{status:404});
      const headers = new Headers({'X-Content-Type-Options':'nosniff','Cache-Control':'public, max-age=86400','Accept-Ranges':'bytes'});
      object.writeHttpMetadata(headers);
      const partial = request.headers.has('Range') && object.range && 'offset' in object.range;
      if (partial) headers.set('Content-Range',`bytes ${object.range.offset}-${object.range.offset+object.range.length-1}/${object.size}`);
      return new Response(method==='HEAD'?null:object.body,{headers,status:partial?206:200});
    }
    if (Object.hasOwn(assets,path)) return embedded(request,assets[path]);
    if (!Object.hasOwn(files,path)) return new Response('Página não encontrada.',{status:404});
    const type = path.endsWith('.js')?'text/javascript':path.endsWith('.css')?'text/css':'text/html';
    const body = path === '/admin' && env.adminPath ? files[path].replaceAll('__ADMIN_PATH__',env.adminPath) : files[path];
    return new Response(method==='HEAD'?null:body,{headers:{...noCache,'Content-Type':type+'; charset=utf-8'}});
  }
};

