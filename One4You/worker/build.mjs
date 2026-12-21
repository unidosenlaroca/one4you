import { readFileSync, writeFileSync, readdirSync, cpSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { join, extname } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { runInNewContext } from 'node:vm';
import { editableContent } from './content.mjs';

const vercel = process.argv.includes('--vercel');

const tmp = mkdtempSync(join(tmpdir(), 'one4you-'));
try {
  const content = editableContent(readFileSync('dist/index.html','utf8'));
  const catalog = readFileSync('dist/catalogo.js', 'utf8');
  const end = catalog.indexOf('const reais');
  const seed = runInNewContext(catalog.slice(0,end) + `
    ({categorias, regioes, produtos: produtos.map(p => ({
      ...p, video:videos[p.foto], vitrine:fotosDeVitrine[p.foto], complementar:fotosComplementares[p.foto]
    }))})`);
  seed.fields = content.fields;
  const { fields, ...catalogDefaults } = seed;
  const fallback = JSON.stringify({...catalogDefaults, catalogoInicial:true});
  const catalogCode = `const { produtos, categorias, regioes } = window.one4you ??= ${fallback};\n` +
    catalog.slice(end)
      .replaceAll("fotosComplementares[produto.foto]",'produto.complementar')
      .replaceAll("videos[produtoAberto.foto]",'produtoAberto.video')
      .replaceAll("videos[produto.foto]",'produto.video')
      .replaceAll("fotosDeVitrine[produto.foto]",'produto.vitrine');
  let page = content.page.replace('<script defer="" src="catalogo.js?v=8"></script>', '<script src="/conteudo.js" defer></script><script defer src="/catalogo.js?v=15"></script>');
  const studio = readFileSync('worker/studio.html','utf8');
  page = studio.replace("const mode='local'", "const mode='public'")
      .replace('<script>\n(async()=>{','<script src="/conteudo.js"></script><script>\n(async()=>{');
  if (!page.includes('src="/conteudo.js"')) throw Error('Conteúdo não conectado');
  if (vercel) {
    page = page.replace('</footer>', '<div class="privacy-links"><a href="/privacidade">Privacidade</a><button type="button" id="privacy-preferences">Preferências de cookies</button></div></footer>');
    page = page.replace('</head>', '<link rel="stylesheet" href="/privacy.css"><script src="/privacy.js" defer></script></head>');
    page = page.replace('</body>', readFileSync('server/privacy-dialog.html','utf8') + '</body>');
  }
  const videoUrlCode = readFileSync('worker/video-url.js','utf8');
  const files = {
    '/':page, '/catalogo.js':catalogCode,
    '/styles.css':readFileSync('dist/styles.css','utf8'),
    '/entrada.js':readFileSync('dist/entrada.js','utf8'),
    '/movimento.js':readFileSync('dist/movimento.js','utf8'),
    '/admin':readFileSync('worker/admin.html','utf8').replace(
      '<a href="/signout-with-chatgpt?return_to=%2F">Sair</a>',
      vercel ? '<form action="__ADMIN_PATH__/auth/logout" method="post"><button type="submit">Sair</button></form>' :
        '<a href="/signout-with-chatgpt?return_to=%2F">Sair</a>',
    ).replace('src="/admin.js"',vercel ? 'src="__ADMIN_PATH__/painel.js"' : 'src="/admin.js"')
      .replace('href="/admin"',vercel ? 'href="__ADMIN_PATH__"' : 'href="/admin"')
      .replace('<body>',vercel ? '<body data-admin-path="__ADMIN_PATH__">' : '<body>'),
    '/admin.js':videoUrlCode + '\n' + readFileSync('worker/admin.js','utf8'),
    '/admin.css':readFileSync('worker/admin.css','utf8'),
  };
  files['/admin']=studio.replace("const mode='local'", "const mode='admin'");
  const types = {'.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.mp4':'video/mp4'};
  const assets = {};
  if (vercel) {
    mkdirSync('vercel-public',{recursive:true});
    cpSync("worker/favicon.ico","vercel-public/favicon.ico");
    // Serve studio scripts and styles from the same origin under the existing CSP.
    for (const route of ['/', '/admin']) {
      let n = 0, styles = '';
      files[route] = files[route].replace(/<(script|style)>([\s\S]*?)<\/\1>/g, (_, tag, source) => {
        const js = tag === 'script';
        const name = 'studio-' + (route === '/' ? 'shop' : 'editor') + '-' + n++ + (js ? '.js' : '.css');
        writeFileSync('vercel-public/' + name, source);
        if (js) return '<script src="/' + name + '"></script>';
        styles += '<link rel="stylesheet" href="/' + name + '">';
        return '';
      });
      files[route] = files[route].replace("</head>", styles + '<link rel="icon" href="/favicon.ico?v=1" sizes="16x16 32x32 48x48 64x64"></head>');
    }
    cpSync('dist/assets','vercel-public/assets',{recursive:true});
    for (const file of ['privacy.css','privacy.js','login.js']) {
      cpSync('server/' + file,'vercel-public/' + file);
    }
  } else for (const rel of readdirSync('dist/assets',{recursive:true})) {
    const type = types[extname(rel)];
    if (!type) continue;
    let path = join('dist/assets',rel);
    if (extname(rel) === '.mp4') {
      const output = join(tmp,rel.split('/').at(-1));
      execFileSync('ffmpeg',['-loglevel','error','-i',path,'-vf','scale=-2:480','-c:v','libx264','-crf','30','-c:a','aac','-b:a','64k','-movflags','+faststart',output]);
      path = output;
    }
    assets['/assets/'+rel] = [type,readFileSync(path).toString('base64')];
  }
  mkdirSync('dist/server',{recursive:true});
  const constants = `const seed = ${JSON.stringify(seed)};\nconst files = ${JSON.stringify(files)};\nconst assets = ${JSON.stringify(assets)};\n`;
  writeFileSync('dist/server/index.js',constants + videoUrlCode + '\n' + readFileSync('worker/index.js','utf8'));
} finally {
  rmSync(tmp,{recursive:true,force:true});
}

