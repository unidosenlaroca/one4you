const adminApi = document.body.dataset.adminPath ? document.body.dataset.adminPath + '/api' : '/api/admin';
const editor = document.querySelector('#editor');
const publish = document.querySelector('#publish');
const statusLine = document.querySelector('#status');
let state;
let activeTab = 'products';
let selected = 0;
let dirty = false;
let pendingUploads = 0;
let productQuery = '';
let saving = false;
let savedVideoUrls = new Set();
const sectionCopy = {
  products: ['Produtos', 'Encontre um produto para editar ou adicione um novo.'],
  pages: ['Conteúdo do site', 'Abra a parte da vitrine que você quer editar.'],
  labels: ['Categorias e regiões', 'Crie nichos e edite os nomes que aparecem nos filtros da vitrine.'],
};

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function status(text, error = false) {
  statusLine.textContent = text;
  statusLine.classList.toggle('error',error);
}

function changed() {
  dirty = true;
  publish.disabled = saving || pendingUploads > 0;
  status('Alterações aguardando publicação.');
}

function button(text, click, className) {
  const node = element('button',text,className);
  node.type = 'button';
  node.addEventListener('click',click);
  return node;
}

function assetUrl(value) {
  return /^(https:\/\/|\/)/.test(value) ? value : '/assets/'+value.replace(/^assets\//,'');
}

function input(parent,label,value,onChange,{type='text',wide=false,options,upload}={}) {
  const field = element('div',null,wide?'field wide':'field');
  const wrapper = element('label',label);
  field.append(wrapper);
  parent.append(field);
  const control = element(options?'select':type==='textarea'?'textarea':'input');
  control.id = 'field-'+parent.querySelectorAll('input,textarea,select').length+'-'+crypto.randomUUID();
  wrapper.htmlFor = control.id;
  if (options) {
    for (const [key,name] of Object.entries(options)) {
      const option = element('option',name);
      option.value = key;
      control.append(option);
    }
  } else if (type === 'textarea') control.rows = 3;
  else control.type = type;
  if (type==='number') { control.min='0'; control.step='0.01'; }
  if (type==='checkbox') control.checked = Boolean(value);
  else control.value = value ?? '';
  const setValue = v => { onChange(v); changed(); };
  control.addEventListener('input',()=>setValue(type==='checkbox'?control.checked:control.value));
  wrapper.append(control);
  if (upload) {
    const fileLabel = element('label','Enviar imagem','upload');
    const file = element('input');
    file.type = 'file';
    file.accept = 'image/jpeg,image/png,image/webp,image/avif';
    fileLabel.append(file);
    field.append(fileLabel);
    file.addEventListener('change',async()=>{
      const item = file.files[0];
      if (!item) return;
      if (item.size > 4 * 1024 * 1024) {
        status('Escolha uma imagem de até 4 MB.',true);
        file.value = '';
        return;
      }
      pendingUploads++;
      publish.disabled = true;
      status('Enviando arquivo…');
      try {
        const result = await api(adminApi + '/media',{method:'POST',body:item,headers:{'Content-Type':item.type}});
        control.value = result.url;
        setValue(result.url);
      } catch (error) {
        status(error.message,true);
      } finally {
        pendingUploads--;
        publish.disabled = saving || !dirty || pendingUploads > 0;
        file.value = '';
      }
    });
  }
  return control;
}

function panel(parent,title,open=false) {
  const section = element('details');
  section.open = open;
  section.append(element('summary',title));
  const fields = element('div',null,'fields');
  section.append(fields);
  parent.append(section);
  return fields;
}

function productVideo(form, product) {
  const fields = panel(form,'Vídeo');
  const video = { ...product.video };
  const setVideo = (key, value) => {
    video[key] = value;
    product.video = video.arquivo ? { poster:'', legenda:'', ...video } : null;
  };

  const address = input(fields,'URL pública do vídeo no Supabase',video.arquivo,value => {
    const cleaned = value.trim();
    setVideo('arquivo',supabaseVideoUrl(cleaned) ?? cleaned);
    if (player.hasAttribute('src')) {
      player.removeAttribute('src');
      player.load();
    }
    player.hidden = true;
    feedback.textContent = '';
    test.disabled = !cleaned;
  },{wide:true});
  address.inputMode = 'url';
  address.autocapitalize = 'off';
  address.spellcheck = false;
  address.addEventListener('change',() => {
    address.value = supabaseVideoUrl(address.value) ?? address.value.trim();
  });
  const note = element('p','Copie a URL pública no Supabase Storage. Para maior compatibilidade, use MP4 com vídeo H.264.','panel-note');
  note.id = address.id + '-note';
  address.setAttribute('aria-describedby',note.id);
  address.closest('.field').append(note);

  const player = element('video',null,'video-preview');
  player.controls = true;
  player.playsInline = true;
  player.preload = 'metadata';
  player.hidden = true;
  player.setAttribute('aria-label','Prévia do vídeo do produto');
  const feedback = element('p',null,'panel-note');
  feedback.setAttribute('role','status');
  player.addEventListener('loadedmetadata',() => {
    feedback.textContent = 'Vídeo carregado. Use o player para assistir.';
  });
  player.addEventListener('error',() => {
    feedback.textContent = 'O vídeo não carregou. Confira o acesso público ao arquivo e o formato do vídeo.';
  });
  const test = button('Testar vídeo',() => {
    const value = address.value.trim();
    const url = supabaseVideoUrl(value) ?? (savedVideoUrls.has(value) ? assetUrl(value) : null);
    if (!url) {
      feedback.textContent = publicVideoUrlError;
      address.focus();
      return;
    }
    player.hidden = false;
    player.src = url;
    feedback.textContent = 'Carregando vídeo…';
  });
  test.disabled = !video.arquivo;
  const preview = element('div',null,'field wide');
  preview.append(test,feedback,player);
  fields.append(preview);

  input(fields,'Capa do vídeo',video.poster,value => setVideo('poster',value),{upload:'image'});
  input(fields,'Legenda do vídeo',video.legenda,value => setVideo('legenda',value));
}

function rememberVideoUrls() {
  savedVideoUrls = new Set(state.data.produtos.map(product => product.video?.arquivo).filter(Boolean));
}

const normalize = value => value.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();

function products() {
  const items = state.data.produtos;
  const frame = element('div',null,'catalog');
  const list = element('aside',null,'catalog-list');
  list.append(element('h2','Catálogo · '+items.length));
  const searchLabel = element('label','Buscar pelo nome');
  const search = element('input');
  search.type = 'search';
  search.value = productQuery;
  search.placeholder = 'Ex. Milka';
  searchLabel.append(search);
  list.append(searchLabel);
  const results = element('div',null,'product-items');
  const form = element('div',null,'sheet');
  list.append(button('+ Novo produto',()=>{
    items.push({nome:'Novo produto',categoria:'doces',regiao:'mix',apresentacao:'',descricao:'',foto:'',alt:''});
    selected=items.length-1;
    productQuery='';
    changed();
    render();
  },'new-product'));
  list.append(results);
  function showMatches() {
    results.replaceChildren();
    const query = normalize(productQuery.trim());
    items.forEach((p,i)=>{
      if (!normalize(p.nome || '').includes(query)) return;
      const control = button(p.nome || 'Produto sem nome',()=>{selected=i;render();});
      control.setAttribute('aria-pressed',String(i===selected));
      results.append(control);
    });
    if (!results.children.length) results.append(element('p','Nenhum produto encontrado.','panel-note'));
  }
  search.addEventListener('input',()=>{productQuery=search.value;showMatches();});
  showMatches();
  frame.append(list,form);
  editor.append(frame);
  const p = items[selected];
  if (!p) { form.append(element('p','Adicione um produto para começar.')); return; }
  const heading = element('div',null,'sheet-heading');
  const productTitle = element('h2',p.nome);
  form.append(heading);
  if (p.foto) {
    const image = element('img',null,'preview');
    image.src=assetUrl(p.foto);
    image.alt=p.alt;
    heading.append(image);
  }
  heading.append(productTitle);
  const fields = panel(form,'Informações principais',true);
  for (const [key,label,options] of [
    ['nome','Nome'],['categoria','Categoria',{options:state.data.categorias}],
    ['regiao','Região',{options:Object.fromEntries(Object.entries(state.data.regioes).filter(([k])=>k!=='todas'))}],
    ['preco','Preço em reais (opcional)',{type:'number'}],['apresentacao','Tamanho ou apresentação'],
    ['termos','Termos de busca'],['descricao','Descrição',{type:'textarea',wide:true}],
  ]) input(fields,label,p[key],v=>{p[key]=key==='preco'?(v===''?null:Number(v)):v;if(key==='nome'){productTitle.textContent=v || 'Produto sem nome';showMatches();}},options);

  const photos = panel(form,'Fotos');
  input(photos,'Foto principal',p.foto,v=>p.foto=v,{upload:'image'});
  input(photos,'Descrição da foto principal',p.alt,v=>p.alt=v);
  for (const [key,name] of [['extra','Segunda foto'],['complementar','Terceira foto']]) {
    const gallery = [...(p[key] || ['',''])];
    const set = (i,v)=>{gallery[i]=v;p[key]=gallery[0]?gallery:null;};
    input(photos,name,gallery[0],v=>set(0,v),{upload:'image'});
    input(photos,'Descrição da '+name.toLowerCase(),gallery[1],v=>set(1,v));
  }
  productVideo(form,p);
  const display = panel(form,'Exibição no catálogo');
  p.vitrine ??= {};
  input(display,'Enquadramento',p.vitrine.imagem || 'contexto',v=>p.vitrine.imagem=v,{options:{contexto:'Preencher o cartão',embalagem:'Mostrar a embalagem inteira'}});
  input(display,'Destacar no catálogo',p.vitrine.destaque,v=>p.vitrine.destaque=v,{type:'checkbox'});
  input(display,'Usar a segunda foto na vitrine',p.vitrine.usarExtra,v=>p.vitrine.usarExtra=v,{type:'checkbox'});
  form.append(button('Remover produto',()=>{
    if (!confirm('Remover este produto da próxima publicação?')) return;
    items.splice(selected,1);
    selected=Math.max(0,selected-1);
    changed();
    render();
  },'danger'));
}

function pages() {
  const groups = new Map();
  for (const field of state.fields) {
    if (!groups.has(field.group)) groups.set(field.group,[]);
    groups.get(field.group).push(field);
  }
  for (const [group,fields] of groups) {
    const panel = element('details',null,'page-group');
    panel.append(element('summary',group));
    const body = element('div',null,'fields');
    if (group==='Encomendas') input(body,'Link comercial para encomendas',state.data.contact,v=>state.data.contact=v);
    for (const field of fields) {
      const value = state.data.values[field.id] ?? field.value;
      const prefix = {src:'Imagem',alt:'Descrição da imagem',href:'Destino do link','aria-label':'Rótulo acessível',placeholder:'Campo de busca',content:'Descrição nos buscadores'}[field.kind];
      const name = field.value.length > 82 ? field.value.slice(0,79)+'…' : field.value;
      input(body,prefix?prefix+' · '+name:name,value,v=>{
        if (v===field.value) delete state.data.values[field.id];
        else state.data.values[field.id]=v;
      },{type:field.value.length>58&&!prefix?'textarea':'text',upload:field.kind==='src'?'image':undefined});
    }
    panel.append(body);
    editor.append(panel);
  }
}

function labels() {
  for (const [key,title] of [['categorias','Categorias'],['regioes','Regiões']]) {
    const section = element('details',null,'page-group');
    section.open = true;
    section.append(element('summary',title));
    const fields = element('div',null,'fields');
    const entries = state.data[key];
    for (const [id,name] of Object.entries(entries)) {
      input(fields,name,name,value => { entries[id] = value; }).maxLength = 90;
    }
    if (key === 'categorias') {
      const form = element('form',null,'field wide');
      const label = element('label','Nome do nicho');
      const name = element('input');
      name.id = 'new-category-name';
      name.required = true;
      name.maxLength = 90;
      name.placeholder = 'Ex. Eletrônicos';
      label.append(name);
      const add = element('button','Adicionar nicho','new-product');
      add.type = 'submit';
      form.append(label,add);
      name.addEventListener('input',() => name.setCustomValidity(''));
      form.addEventListener('submit',event => {
        event.preventDefault();
        const value = name.value.trim();
        if (!value) {
          name.setCustomValidity('Informe o nome do nicho.');
        } else if (Object.values(entries).some(item => normalize(item.trim()) === normalize(value))) {
          name.setCustomValidity('Já existe um nicho com esse nome.');
        }
        if (!name.reportValidity()) return;

        const id = 'nicho-' + crypto.randomUUID().replaceAll('-','');
        entries[id] = value;
        changed();
        render();
        document.getElementById(name.id).focus({ preventScroll:true });
      });
      fields.append(form);
    }
    section.append(fields);
    editor.append(section);
  }
}

function render() {
  editor.replaceChildren();
  const [title,description]=sectionCopy[activeTab];
  document.querySelector('#page-title').textContent=title;
  document.querySelector('#page-description').textContent=description;
  for (const b of document.querySelectorAll('[data-tab]')) b.setAttribute('aria-pressed',String(b.dataset.tab===activeTab));
  if (activeTab==='products') products();
  if (activeTab==='pages') pages();
  if (activeTab==='labels') labels();
}

async function api(path, options) {
  const response = await fetch(path,options);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Falha de comunicação.');
  return result;
}

document.querySelector('.navigation').addEventListener('click',event=>{
  if (!state || saving || !event.target.dataset.tab) return;
  activeTab=event.target.dataset.tab;
  render();
});
publish.addEventListener('click',async()=>{
  publish.disabled=true;
  editor.inert=true;
  saving=true;
  status('Publicando…');
  try {
    const result=await api(adminApi + '/content',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision:state.revision,data:state.data})});
    state.revision=result.revision;
    rememberVideoUrls();
    dirty=false;
    status('Alterações publicadas na vitrine.');
  } catch(error) {
    status(error.message,true);
  } finally {
    saving=false;
    editor.inert=false;
    publish.disabled=!dirty || pendingUploads>0;
  }
});
addEventListener('beforeunload',event=>{
  if (dirty) {event.preventDefault(); event.returnValue='';}
});
api(adminApi + '/content').then(data=>{state=data;rememberVideoUrls();render();status('Nenhuma alteração pendente.');}).catch(error=>status(error.message,true));
