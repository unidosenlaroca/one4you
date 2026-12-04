# One4You na Vercel com Supabase

A versão para Vercel serve o catálogo público e o painel na mesma origem. As edições de produtos, textos e categorias ficam no Postgres do Supabase. As novas imagens do painel vão para o bucket público `one4you-media`. Os vídeos continuam sendo cadastrados por URL pública do Supabase Storage.

## Informações para conectar os serviços

- Link do repositório do GitHub e branch desejada.
- Domínio definitivo da Vercel ou domínio próprio do site.
- URL do projeto Supabase e UUID do único administrador, exibido em **Authentication → Users**.
- E-mail público para contato sobre privacidade, se houver.

## Supabase

1. Aplique `supabase/migrations/202612030001_one4you.sql` no projeto correto, pelo SQL Editor ou pelo fluxo de migrations da CLI.
2. Em **Authentication**, desative o cadastro aberto e habilite a verificação por aplicativo autenticador (TOTP). Crie o usuário administrador pelo Dashboard com confirmação de e-mail e uma senha longa e exclusiva. Guarde a senha em um gerenciador de senhas.
3. Copie as chaves do projeto em **Settings → API Keys** para configurar a Vercel. Prefira as chaves atuais `sb_publishable_…` e `sb_secret_…`.
4. Se houver edições no site antigo, obtenha uma exportação autenticada do conteúdo antes da troca. Importe o payload em `public.one4you_content` como a linha de ID 1 e revisão positiva. Copie os arquivos referenciados por `/media/<uuid>` do R2 para o bucket `one4you-media`, com as mesmas chaves. Para mídias antigas fora dos formatos ou limites do bucket, migre por URL pública e atualize as referências no payload. O catálogo inicial já está no código e funciona com uma tabela vazia.

## Variáveis de ambiente na Vercel

| Variável | Valor |
| --- | --- |
| `SITE_ORIGIN` | Endereço HTTPS canônico e sem barra final, por exemplo `https://one4you.vercel.app` |
| `SUPABASE_URL` | URL HTTPS do projeto Supabase, sem caminho |
| `SUPABASE_PUBLISHABLE_KEY` | Chave publicável do projeto |
| `SUPABASE_SECRET_KEY` | Chave secreta do Supabase, usada pelas funções de servidor |
| `ADMIN_USER_ID` | UUID do usuário criado em Supabase Auth |
| `ADMIN_PATH` | Caminho do painel no formato `/painel-` seguido de 32 caracteres hexadecimais minúsculos. Gere com `openssl rand -hex 16` e adicione o prefixo `/painel-` |
| `AUTH_COOKIE_KEY` | Chave aleatória de 32 bytes em hexadecimal. Gere com `openssl rand -hex 32` |
| `ADMIN_MFA_SETUP_TOKEN` | Chave temporária de configuração do autenticador. Gere outra com `openssl rand -hex 32` |
| `PRIVACY_CONTACT_EMAIL` | E-mail público para pedidos de privacidade. Deixe em branco quando não houver. |

Cadastre os valores secretos diretamente em **Project Settings → Environment Variables**, com proteção de valor sensível. Use chaves diferentes para produção e teste, preferencialmente em projetos Supabase distintos.

## GitHub, Vercel e primeiro acesso

1. Importe o repositório na Vercel e selecione a pasta que contém `vercel.json` como **Root Directory**. A configuração do repositório seleciona o build, diretório público e rotas.
2. Preencha as variáveis no ambiente desejado. Para uma implantação de revisão, use a origem correspondente a ela em `SITE_ORIGIN`.
3. Na primeira validação com o Supabase conectado, abra o caminho de `ADMIN_PATH`, faça login, informe `ADMIN_MFA_SETUP_TOKEN` e cadastre o autenticador pelo QR code. Após conferir que um novo login com senha e código funciona, remova `ADMIN_MFA_SETUP_TOKEN` e aplique uma nova implantação.
4. Confira o acesso com uma sessão anônima, edite um item de teste, confira a vitrine e reverta a edição. Ative o domínio de produção após a revisão.

O servidor fixa o UUID do administrador e o ID do fator cadastrado. As sessões expiram após 30 minutos e “Sair” revoga a sessão atual no banco. Para revogar todas as sessões, execute `delete from public.one4you_admin_sessions;` no SQL Editor. Em caso de perda do autenticador, remova o fator antigo em Supabase Auth, apague a linha do administrador em `one4you_admin_factors`, revogue as sessões e repita o cadastro com uma nova chave de configuração.

## Cookies e estatísticas

A vitrine oferece **Só os necessários** e **Aceitar estatísticas**. A escolha pode ser alterada no rodapé e é lembrada por 180 dias. O rastreamento opcional soma visitas por dia na tabela `public.one4you_daily_pageviews`. O evento não inclui identificadores, URL da página ou parâmetros de campanha e respeita os sinais de privacidade GPC e DNT.

O painel usa cookies de sessão com `HttpOnly`, `SameSite=Strict` e, em HTTPS, `Secure` e prefixo `__Host-`. A vitrine mantém as estatísticas desligadas até o aceite. A configuração não inclui Google Analytics, pixels de anúncios nem Vercel Web Analytics.

## Rodar localmente

```sh
npm ci
npm run build:vercel
npm run dev:vercel
```

Acesse `http://127.0.0.1:3000/`. O caminho de desenvolvimento é `/painel-00000000000000000000000000000000`, ou o valor de `ADMIN_PATH` se configurado. Sem variáveis locais, a vitrine usa o catálogo inicial e o painel segue bloqueado. Para verificar o login e a persistência, copie `.env.example` para `.env.local`, configure um projeto Supabase de teste e defina `SITE_ORIGIN=http://127.0.0.1:3000`.

Se o painel mostrar “O acesso administrativo ainda está em configuração”, confira os nomes das variáveis nos logs da Vercel. O sistema exige as duas chaves do Supabase, o UUID e `AUTH_COOKIE_KEY` com 64 caracteres hexadecimais. Adicione as variáveis ao ambiente correspondente à implantação e faça um novo deploy. Se a vitrine mostrar a seleção inicial temporária, confira as chaves do banco e a migração aplicada no Supabase.
