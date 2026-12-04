const produtos = [
  {
    nome: 'Alfajor Milka Super Dulce de Leche',
    categoria: 'doces',
    regiao: 'sul',
    apresentacao: 'Caixa mista · 4 unidades · 280 g',
    descricao: 'Quatro alfajores recheados com doce de leite. Dois com cobertura de chocolate ao leite e dois com cobertura de chocolate branco.',
    foto: 'milka-caixa.webp',
    alt: 'Caixa mista roxa com alfajores de chocolate branco e ao leite',
    extra: ['milka.webp', 'Alfajor cortado mostrando o recheio de doce de leite'],
  },
  {
    nome: 'Lotus Biscoff Travel Edition',
    categoria: 'doces',
    regiao: 'europa',
    apresentacao: '35 biscoitos recheados · 350 g',
    descricao: 'Biscoitos caramelizados com recheio de baunilha ou creme Biscoff. São sete pacotinhos com cinco biscoitos cada.',
    foto: 'biscoff.webp',
    alt: 'Pacote vermelho Lotus Biscoff Travel Edition com biscoitos recheados',
  },
  {
    nome: 'Chick-fil-A Sauce Original',
    categoria: 'molhos',
    regiao: 'eua',
    apresentacao: 'Frasco · 709 mL',
    descricao: 'Molho cremoso com notas de mostarda com mel e toque defumado. Combina com frango crocante, batatas fritas e hambúrguer.',
    foto: 'chick.webp',
    alt: 'Frasco de Chick-fil-A Sauce Original',
    extra: ['chick-burger.webp', 'Molho Chick-fil-A servido em um hambúrguer'],
  },
  {
    nome: 'Bath & Body Works Gingham',
    categoria: 'fragrancias',
    regiao: 'eua',
    apresentacao: 'Fine Fragrance Mist · 236 mL',
    descricao: 'Bruma corporal com perfil floral e fresco. Reúne frésia azul, pêssego branco e clementina.',
    foto: 'gingham.webp',
    alt: 'Frasco azul xadrez de Gingham Fine Fragrance Mist',
    termos: 'body splash perfume',
  },
  {
    nome: 'Ice Breakers Mints Wintergreen',
    categoria: 'doces',
    regiao: 'eua',
    apresentacao: 'Pastilhas sem açúcar · 42 g',
    descricao: 'Pastilhas refrescantes no sabor Wintergreen, em um pote compacto para levar na bolsa ou na mochila.',
    foto: 'ice-wintergreen.webp',
    alt: 'Pote verde de Ice Breakers Mints Wintergreen',
    termos: 'menta bala',
  },
  {
    nome: 'Travel Collection',
    categoria: 'doces',
    regiao: 'mix',
    apresentacao: '26 minichocolates · 250 g',
    descricao: 'Sortimento de minichocolates embalados individualmente, com Cadbury Dairy Milk, Toblerone, Milka e Oreo.',
    foto: 'travel.webp',
    alt: 'Pacote dourado Travel Collection com quatro marcas de chocolate',
    extra: ['travel-detalhe.webp', 'Travel Collection com minichocolates fora da embalagem'],
  },
  {
    nome: 'Alfajor Milka Triple Oreo',
    categoria: 'doces',
    regiao: 'sul',
    apresentacao: 'Caixa · 6 unidades',
    descricao: 'Alfajor Milka com camadas de biscoito e recheio estilo Oreo, cobertas com chocolate.',
    foto: 'milka-oreo.webp',
    alt: 'Caixa de alfajor Milka Triple Oreo com faixa azul',
  },
  {
    nome: 'Alfajor Milka Mousse Blanco',
    categoria: 'doces',
    regiao: 'sul',
    apresentacao: 'Alfajor com mousse branca',
    descricao: 'Camadas de massa com recheio de mousse e cobertura branca.',
    foto: 'milka-mousse.webp',
    alt: 'Caixa de alfajor Milka Mousse Blanco',
  },
  {
    nome: 'Alfajor Milka Super Dulce de Leche ao Leite',
    categoria: 'doces',
    regiao: 'sul',
    apresentacao: 'Caixa · 6 unidades',
    descricao: 'Alfajor recheado com doce de leite e coberto com chocolate ao leite.',
    foto: 'milka-leite.webp',
    alt: 'Caixa de alfajores Milka com cobertura de chocolate ao leite',
  },
  {
    nome: 'Alfajor Milka Super Dulce de Leche Branco',
    categoria: 'doces',
    regiao: 'sul',
    apresentacao: 'Caixa · 6 unidades',
    descricao: 'Alfajor com recheio de doce de leite e cobertura de chocolate branco.',
    foto: 'milka-branco.webp',
    alt: 'Caixa de alfajores Milka com cobertura de chocolate branco',
  },
  {
    nome: 'PocketBac Black Cherry Merlot',
    categoria: 'cuidados',
    regiao: 'eua',
    apresentacao: 'Gel perfumado para as mãos · 29 mL',
    descricao: 'Aroma frutado de cereja escura, doce e encorpado, em um frasco de bolso da coleção White Barn.',
    foto: 'pocket-cherry.webp',
    alt: 'Frasco rosa PocketBac Black Cherry Merlot',
    extra: ['cherry-detalhe.webp', 'PocketBac Black Cherry Merlot ao lado de cerejas'],
    termos: 'Bath & Body Works White Barn',
  },
  {
    nome: 'PocketBac Sunshine & Lemons',
    categoria: 'cuidados',
    regiao: 'eua',
    apresentacao: 'Gel perfumado para as mãos · 29 mL',
    descricao: 'Aroma cítrico de limão, leve e fresco, em um frasco de bolso da coleção White Barn.',
    foto: 'pocket-lemon.webp',
    alt: 'Frasco amarelo PocketBac Sunshine & Lemons',
    extra: ['lemon-detalhe.webp', 'PocketBac Sunshine & Lemons sobre a bancada'],
    termos: 'Bath & Body Works White Barn',
  },
  {
    nome: 'PocketBac Champagne Toast',
    categoria: 'cuidados',
    regiao: 'eua',
    apresentacao: 'Gel perfumado para as mãos · 29 mL',
    descricao: 'Aroma frutado e suave, em um frasco de bolso da coleção White Barn.',
    foto: 'pocket-champagne.webp',
    alt: 'Frasco rosa-claro PocketBac Champagne Toast',
    extra: ['champagne-detalhe.webp', 'PocketBac Champagne Toast em uma nécessaire rosa'],
    termos: 'Bath & Body Works White Barn',
  },
];

const categorias = {
  doces: 'Doces e snacks',
  molhos: 'Molhos',
  cuidados: 'Cuidados pessoais',
  fragrancias: 'Fragrâncias',
};

const regioes = {
  todas: 'Todas as regiões',
  eua: 'EUA',
  europa: 'Europa',
  sul: 'América do Sul',
  asia: 'Ásia',
  mix: 'Mix internacional',
};

const videoMilka = {
  arquivo: 'video/alfajores-milka.mp4',
  poster: 'video/alfajores-milka.jpg',
  legenda: 'Conheça as embalagens e versões dos alfajores Milka neste vídeo da One4You.',
};

const videos = {
  'milka-caixa.webp': videoMilka,
  'milka-oreo.webp': videoMilka,
  'milka-mousse.webp': videoMilka,
  'milka-leite.webp': videoMilka,
  'milka-branco.webp': videoMilka,
  'chick.webp': {
    arquivo: 'video/chick-fil-a-hamburguer.mp4',
    poster: 'video/chick-fil-a-hamburguer.jpg',
    legenda: 'Veja o molho Chick-fil-A Original servido com hambúrguer.',
  },
};

const fotosDeVitrine = {
  'milka-caixa.webp': { imagem: 'contexto', usarExtra: true, destaque: true },
  'biscoff.webp': { imagem: 'embalagem', tom: 'biscoff', destaque: true },
  'chick.webp': { imagem: 'embalagem', tom: 'chick' },
  'gingham.webp': { imagem: 'embalagem', tom: 'gingham' },
  'travel.webp': { imagem: 'contexto', usarExtra: true },
  'pocket-cherry.webp': { imagem: 'contexto', usarExtra: true },
  'pocket-lemon.webp': { imagem: 'contexto', usarExtra: true },
  'pocket-champagne.webp': { imagem: 'contexto', usarExtra: true },
};

const fotosComplementares = {
  'biscoff.webp': ['biscoff-pack.webp', 'Embalagem vermelha do Lotus Biscoff Travel Edition'],
  'pocket-champagne.webp': ['pocketbac-trio.webp', 'Champagne Toast, Black Cherry Merlot e Sunshine & Lemons lado a lado'],
  'pocket-cherry.webp': ['pocketbac-trio.webp', 'Champagne Toast, Black Cherry Merlot e Sunshine & Lemons lado a lado'],
  'pocket-lemon.webp': ['pocketbac-trio.webp', 'Champagne Toast, Black Cherry Merlot e Sunshine & Lemons lado a lado'],
};

const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
if (window.one4you?.catalogoInicial) {
  const aviso = document.querySelector('#catalog-connection');
  aviso.textContent = 'Exibindo a seleção inicial enquanto o catálogo atualizado está indisponível.';
  aviso.hidden = false;
}
const cards = document.querySelector('#produtos');
const busca = document.querySelector('#busca');
const barraFiltros = document.querySelector('.catalog-controls .filters');
const filtros = [...barraFiltros.querySelectorAll('[data-category]')];
for (const [categoria, nome] of Object.entries(categorias)) {
  if (filtros.some(filtro => filtro.dataset.category === categoria)) continue;
  const filtro = document.createElement('button');
  filtro.type = 'button';
  filtro.dataset.category = categoria;
  filtro.setAttribute('aria-pressed', 'false');
  filtro.textContent = nome;
  barraFiltros.append(filtro);
  filtros.push(filtro);
}
const listaRegioes = document.querySelector('#regioes');
const detalhe = document.querySelector('#detalhe');
const modelo = document.querySelector('#cartao');
const galeria = document.querySelector('#galeria');
const abas = [...detalhe.querySelectorAll('[role="tab"]')];
const abaFotos = document.querySelector('#aba-fotos');
const abaVideo = document.querySelector('#aba-video');
const player = document.querySelector('#detail-video');
const legendaVideo = document.querySelector('#detail-video-caption');
const erroVideo = document.querySelector('#detail-video-error');
const fotoDetalhe = document.querySelector('#detail-photo');
const surpresa = document.querySelector('#surpresa');
const rotas = document.querySelectorAll('[data-route]');
const outraSurpresa = document.querySelector('#outra-surpresa');
const rotuloSurpresa = document.querySelector('#surpresa-label');

let filaSurpresas = [];

let categoriaAtiva = 'todos';
let regiaoAtiva = 'todas';
let produtoAberto;
let fotosDoProduto = [];

function precoDe(produto) {
  return typeof produto.preco === 'number' ? reais.format(produto.preco) : 'Preço a confirmar';
}

function mediaUrl(caminho) {
  return /^(https:\/\/|\/)/i.test(caminho) ? caminho : '/assets/' + caminho.replace(/^assets\//, '');
}

function definirFoto(elemento, arquivo, alt) {
  elemento.src = mediaUrl(arquivo);
  elemento.alt = alt;
}

function mostrarFoto(indice) {
  const [arquivo, alt] = fotosDoProduto[indice];
  definirFoto(fotoDetalhe, arquivo, alt);
  document.querySelector('#detail-photo-caption').textContent = alt;
  for (const [i, controle] of [...galeria.children].entries()) {
    controle.setAttribute('aria-pressed', String(i === indice));
  }
}

function prepararGaleria(produto) {
  fotosDoProduto = [[produto.foto, produto.alt], produto.extra, fotosComplementares[produto.foto]].filter(Boolean);
  galeria.replaceChildren();
  galeria.hidden = fotosDoProduto.length < 2;
  if (!galeria.hidden) {
    fotosDoProduto.forEach(([arquivo, alt], indice) => {
      const botao = document.createElement('button');
      botao.type = 'button';
      botao.setAttribute('aria-label', 'Foto ' + (indice + 1) + ': ' + alt);
      const miniatura = document.createElement('img');
      definirFoto(miniatura, arquivo, '');
      miniatura.loading = 'lazy';
      botao.append(miniatura);
      botao.addEventListener('click', () => mostrarFoto(indice));
      galeria.append(botao);
    });
  }
  mostrarFoto(0);
}

function escolherAba(ativa) {
  for (const aba of abas) {
    const selecionada = aba === ativa;
    aba.setAttribute('aria-selected', String(selecionada));
    aba.tabIndex = selecionada ? 0 : -1;
    document.getElementById(aba.getAttribute('aria-controls')).hidden = !selecionada;
  }
  if (ativa === abaVideo) {
    const video = videos[produtoAberto.foto];
    if (!player.hasAttribute('src')) {
      if (video.poster) player.poster = mediaUrl(video.poster);
      player.src = mediaUrl(video.arquivo);
    }
  } else {
    player.pause();
  }
}

function abrirDetalhe(produto, porSurpresa = false) {
  produtoAberto = produto;
  player.pause();
  if (player.hasAttribute('src')) {
    player.removeAttribute('src');
    player.removeAttribute('poster');
    player.load();
  }
  erroVideo.hidden = true;
  const video = videos[produto.foto];
  abaVideo.hidden = !video;
  legendaVideo.textContent = video?.legenda ?? '';
  player.setAttribute('aria-label', video?.legenda ?? 'Vídeo do produto');
  prepararGaleria(produto);
  escolherAba(abaFotos);
  detalhe.dataset.category = produto.categoria;
  rotuloSurpresa.hidden = !porSurpresa;
  outraSurpresa.hidden = !porSurpresa;
  document.querySelector('#detail-category').textContent = categorias[produto.categoria];
  document.querySelector('#detail-title').textContent = produto.nome;
  document.querySelector('#detail-size').textContent = produto.apresentacao;
  document.querySelector('#detail-description').textContent = produto.descricao;
  document.querySelector('#detail-price').textContent = precoDe(produto);
  if (!detalhe.open) detalhe.showModal();
  detalhe.scrollTop = 0;
}

function criarCartao(produto) {
  const cartao = modelo.content.cloneNode(true);
  const item = cartao.querySelector('.card');
  const vitrine = fotosDeVitrine[produto.foto];
  const [foto, alt] = vitrine?.usarExtra && produto.extra ? produto.extra : [produto.foto, produto.alt];
  item.dataset.category = produto.categoria;
  item.dataset.imagem = vitrine?.imagem ?? 'contexto';
  if (vitrine?.tom) item.dataset.tom = vitrine.tom;
  item.toggleAttribute('data-destaque', Boolean(vitrine?.destaque));
  definirFoto(cartao.querySelector('img'), foto, alt);
  cartao.querySelector('.card-video').hidden = !videos[produto.foto];
  cartao.querySelector('.card-category').textContent = categorias[produto.categoria];
  cartao.querySelector('h3').textContent = produto.nome;
  cartao.querySelector('.card-size').textContent = produto.apresentacao;
  cartao.querySelector('.card-price').textContent = precoDe(produto);
  const botao = cartao.querySelector('.card-open');
  botao.setAttribute('aria-label', 'Ver produto: ' + produto.nome);
  botao.addEventListener('click', () => abrirDetalhe(produto));
  return cartao;
}

function surpreender() {
  if (!produtos.length) return;
  if (filaSurpresas.length === 0) {
    filaSurpresas = [...produtos];
  }

  const opcoes = filaSurpresas.filter(produto => produto !== produtoAberto);
  const candidatos = opcoes.length ? opcoes : filaSurpresas;
  const produto = candidatos[Math.floor(Math.random() * candidatos.length)];
  filaSurpresas = filaSurpresas.filter(item => item !== produto);
  abrirDetalhe(produto, true);
}

function normalizar(texto) {
  return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

function mostrarProdutos() {
  const termos = normalizar(busca.value.trim()).split(/\s+/);
  const encontrados = produtos.filter(produto => {
    const texto = normalizar([
      produto.nome,
      produto.apresentacao,
      produto.descricao,
      produto.termos,
      categorias[produto.categoria],
      regioes[produto.regiao],
    ].join(' '));
    const categoriaCorreta = categoriaAtiva === 'todos' || categoriaAtiva === produto.categoria;
    const regiaoCorreta = regiaoAtiva === 'todas' || produto.regiao === regiaoAtiva;
    return categoriaCorreta && regiaoCorreta && termos.every(termo => texto.includes(termo));
  });
  cards.dataset.view = categoriaAtiva === 'todos' && regiaoAtiva === 'todas' && !busca.value.trim() ? 'todos' : 'filtrado';
  cards.replaceChildren(...encontrados.map(criarCartao));
  document.querySelector('#sem-resultados').hidden = encontrados.length > 0;
  document.querySelector('#resultados').textContent = encontrados.length === 1
    ? '1 produto'
    : encontrados.length + ' produtos';
}

function escolherRegiao(regiao) {
  regiaoAtiva = regiao;
  for (const botao of listaRegioes.children) {
    botao.setAttribute('aria-pressed', String(botao.dataset.regiao === regiao));
  }
}

for (const [regiao, nome] of Object.entries(regioes)) {
  const quantidade = regiao === 'todas' ? produtos.length : produtos.filter(produto => produto.regiao === regiao).length;
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.dataset.regiao = regiao;
  botao.disabled = quantidade === 0;
  botao.setAttribute('aria-pressed', String(regiao === regiaoAtiva));
  botao.setAttribute('aria-controls', 'produtos');
  const rotulo = document.createElement('span');
  rotulo.textContent = nome;
  const contagem = document.createElement('span');
  contagem.className = 'region-count';
  contagem.textContent = quantidade ? String(quantidade) : 'Sem itens';
  botao.append(rotulo, contagem);
  botao.addEventListener('click', () => {
    escolherRegiao(regiao);
    mostrarProdutos();
  });
  listaRegioes.append(botao);
}
listaRegioes.closest('aside').hidden = false;

function mudarCategoria(categoria) {
  categoriaAtiva = categoria;
  for (const filtro of filtros) {
    filtro.setAttribute('aria-pressed', String(filtro.dataset.category === categoria));
  }
  mostrarProdutos();
}

for (const filtro of filtros) {
  filtro.addEventListener('click', () => mudarCategoria(filtro.dataset.category));
}

for (const rota of rotas) {
  rota.addEventListener('click', () => {
    busca.value = '';
    escolherRegiao('todas');
    mudarCategoria(rota.dataset.route);
  });
}

for (const aba of abas) {
  aba.addEventListener('click', () => escolherAba(aba));
  aba.addEventListener('keydown', evento => {
    const disponiveis = abas.filter(item => !item.hidden);
    const atual = disponiveis.indexOf(aba);
    const destinos = {
      ArrowLeft: (atual + disponiveis.length - 1) % disponiveis.length,
      ArrowRight: (atual + 1) % disponiveis.length,
      Home: 0,
      End: disponiveis.length - 1,
    };
    const destino = disponiveis[destinos[evento.key]];
    if (!destino) return;
    evento.preventDefault();
    escolherAba(destino);
    destino.focus();
  });
}

player.addEventListener('error', () => {
  erroVideo.hidden = false;
});
detalhe.addEventListener('close', () => player.pause());

document.querySelector('#limpar-busca').addEventListener('click', () => {
  busca.value = '';
  escolherRegiao('todas');
  mudarCategoria('todos');
  busca.focus();
});

surpresa.hidden = false;
surpresa.addEventListener('click', surpreender);
outraSurpresa.addEventListener('click', () => {
  surpreender();
  document.querySelector('#detail-title').focus();
});

busca.addEventListener('input', mostrarProdutos);
document.querySelector('.search-link').addEventListener('click', () => busca.focus({ preventScroll: true }));
detalhe.addEventListener('click', evento => {
  if (evento.target === detalhe) detalhe.close();
});
mostrarProdutos();
