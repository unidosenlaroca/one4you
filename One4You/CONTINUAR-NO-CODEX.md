# One4You no Codex

Abra a pasta `One4You` no Codex e use este pedido para retomar o trabalho.

> Continue o projeto One4You a partir dos arquivos desta pasta. Leia este guia e preserve a integração existente com o catálogo e o painel administrativo. Faça as alterações localmente e me mostre o resultado antes de publicar.

## Estado atual

- Revisão de origem: `7d5cff44dfcb2c42f77385a2c647f1fe65741b22`.
- Vitrine publicada: https://one4you-catalogo.marvelousgoldfinch5.chatgpt.site/
- Painel protegido por login: https://one4you-catalogo.marvelousgoldfinch5.chatgpt.site/admin
- A última mudança organizou o painel por Produtos, Conteúdo do site e Categorias e regiões.

## Onde editar

- `dist/index.html`, `dist/styles.css` e `dist/assets/` contêm a vitrine e suas mídias.
- `dist/catalogo.js` contém o catálogo inicial e o comportamento da vitrine.
- `worker/admin.html`, `worker/admin.css` e `worker/admin.js` contêm o painel.
- `worker/index.js` contém rotas, controle de acesso, publicação de conteúdo e upload.
- `drizzle/` contém a migração. O banco D1 e os arquivos enviados ao R2 estão na hospedagem. Este ZIP tem o código e o catálogo inicial.

## Gerar o Worker

Use Node.js 22 ou mais recente, Python com `lxml` e FFmpeg com `libx264`. No Windows, você pode usar WSL com essas dependências.

```sh
node worker/build.mjs
node --check dist/server/index.js
```

O build gera `dist/server/index.js`. Para executar o painel com persistência e login em desenvolvimento, são necessários bindings locais de D1 e R2 e um ambiente de teste para o login do Sites. Para publicar no endereço atual, use o projeto existente no Sites, com a conta proprietária e a configuração de hospedagem já instalada. Credenciais e dados da produção ficam no ambiente hospedado.

## Revisar localmente

Rode `npm run build` e depois `npm run dev`. Abra `http://127.0.0.1:3000/` para ver a vitrine e `http://127.0.0.1:3000/admin` para revisar o painel.

A prévia usa o catálogo inicial e simula o login do administrador. O banco e os uploads ficam em memória até o servidor reiniciar. O botão “Publicar alterações” atualiza apenas a vitrine da prévia.

## Cadastrar vídeos de produtos

No painel, abra **Produtos**, selecione um produto e abra **Vídeo**. Cole a URL pública do objeto no Supabase Storage, no formato `https://<projeto>.supabase.co/storage/v1/object/public/<bucket>/<arquivo>`. Use **Testar vídeo** para conferir a reprodução antes de salvar. O painel adapta links de download para reprodução. Para maior compatibilidade, envie ao Supabase um MP4 com vídeo H.264 e áudio AAC.

## Destino GitHub e Vercel

O fluxo novo de deploy usa Vercel e Supabase. Veja `VERCEL-SUPABASE.md` para instalação, migração de dados, autenticação e preferências de cookies. Use `npm run build:vercel` e `npm run dev:vercel` para revisar essa versão localmente.
