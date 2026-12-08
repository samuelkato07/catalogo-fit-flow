catalogoProdutos.forEach((p, i) => { p.id = i; }); // id estável, independe do filtro

let categoriaAtual = 'Todos';
let produtoAberto = null;
const carrinho = new Map(); 

const $ = id => document.getElementById(id);
const divCatalogo = $('div-catalogo');
const campoFiltro = $('filtro');

const IMAGEM_PADRAO = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">' +
  '<rect width="400" height="300" fill="#E4ECE4"/>' +
  '<text x="200" y="160" text-anchor="middle" font-family="Georgia,serif" ' +
  'font-size="22" fill="#3F5E45">Imagem indisponível</text></svg>'
);

const removerAcentos = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const formatarPreco = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

function escapar(texto) {
  const el = document.createElement('div');
  el.textContent = texto;
  return el.innerHTML;
}

function carregarImagem(img, src) {
  img.onerror = () => { img.onerror = null; img.src = IMAGEM_PADRAO; };
  img.src = src;
}

function avisar(texto) {
  $('toast-texto').textContent = texto;
  bootstrap.Toast.getOrCreateInstance($('toast'), { delay: 2000 }).show();
}

function criarCard(p) {
  const col = document.createElement('div');
  col.className = 'col';
  col.innerHTML = `
    <article class="card h-100 shadow-sm">
      <div class="ratio ratio-4x3 card-img-wrapper">
        <img class="card-img-top object-fit-cover" loading="lazy" alt="${escapar(p.nome)}">
      </div>
      <div class="card-body d-flex flex-column">
        <h3 class="card-title h6">${escapar(p.nome)}</h3>
        <p class="card-text small text-secondary">${escapar(p.descricao)}</p>
        <span class="badge badge-categoria align-self-start mt-auto mb-3">${escapar(p.categoria)}</span>
        <p class="fs-5 fw-bold mb-2">${formatarPreco(p.preco)}</p>
        <div class="d-flex gap-2">
          <button type="button" class="btn btn-outline-secondary btn-sm flex-fill" data-acao="detalhes" data-id="${p.id}">Detalhes</button>
          <button type="button" class="btn btn-comprar btn-sm flex-fill" data-acao="comprar" data-id="${p.id}">Comprar</button>
        </div>
      </div>
    </article>`;
  carregarImagem(col.querySelector('img'), p.imagem);
  return col;
}

function mostrarCatalogoProdutos() {
  const filtro = removerAcentos(campoFiltro.value.trim().toLowerCase());

  const lista = catalogoProdutos.filter(p =>
    (categoriaAtual === 'Todos' || p.categoria === categoriaAtual) &&
    removerAcentos(`${p.nome} ${p.descricao} ${p.categoria}`.toLowerCase()).includes(filtro)
  );

  divCatalogo.replaceChildren();

  if (lista.length === 0) {
    divCatalogo.innerHTML = '<p class="col-12 text-center text-secondary">Nenhum produto encontrado. Tente "sono", "skincare" ou "suplementos".</p>';
    $('contador').textContent = '';
    return;
  }
  lista.forEach(p => divCatalogo.appendChild(criarCard(p)));
  $('contador').textContent = `${lista.length} produto(s) encontrado(s)`;
}

function criarBotoesCategoria() {
  const categorias = ['Todos', ...new Set(catalogoProdutos.map(p => p.categoria))];
  const box = $('filtros-categoria');
  categorias.forEach(cat => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn btn-categoria btn-sm';
    b.textContent = cat;
    b.dataset.categoria = cat;
    box.appendChild(b);
  });
  marcarCategoria();
}

function marcarCategoria() {
  document.querySelectorAll('#filtros-categoria button').forEach(b => {
    const ativo = b.dataset.categoria === categoriaAtual;
    b.classList.toggle('active', ativo);
    b.setAttribute('aria-pressed', ativo);
  });
}

function definirCategoria(cat) {
  categoriaAtual = cat;
  marcarCategoria();
  mostrarCatalogoProdutos();
}

function abrirDetalhes(id) {
  produtoAberto = catalogoProdutos[id];
  $('modal-titulo').textContent = produtoAberto.nome;
  $('modal-descricao').textContent = produtoAberto.descricao;
  $('modal-categoria').textContent = produtoAberto.categoria;
  $('modal-preco').textContent = formatarPreco(produtoAberto.preco);
  $('modal-imagem').alt = produtoAberto.nome;
  carregarImagem($('modal-imagem'), produtoAberto.imagem);
  bootstrap.Modal.getOrCreateInstance($('modal-produto')).show();
}

function adicionar(id) {
  carrinho.set(id, (carrinho.get(id) || 0) + 1);
  renderCarrinho();
  avisar(`${catalogoProdutos[id].nome} adicionado ao carrinho`);
}

function alterarQuantidade(id, delta) {
  const nova = (carrinho.get(id) || 0) + delta;
  if (nova <= 0) carrinho.delete(id); else carrinho.set(id, nova);
  renderCarrinho();
}

function renderCarrinho() {
  const lista = $('lista-carrinho');
  lista.replaceChildren();
  let total = 0, itens = 0;

  if (carrinho.size === 0) {
    lista.innerHTML = '<li class="list-group-item text-secondary">Carrinho vazio.</li>';
  }

  carrinho.forEach((qtd, id) => {
    const p = catalogoProdutos[id];
    total += p.preco * qtd;
    itens += qtd;
    const li = document.createElement('li');
    li.className = 'list-group-item px-0';
    li.innerHTML = `
      <div class="small fw-bold">${escapar(p.nome)}</div>
      <div class="d-flex justify-content-between align-items-center mt-1">
        <div class="btn-group btn-group-sm" role="group" aria-label="Quantidade">
          <button type="button" class="btn btn-outline-secondary" data-acao="menos" data-id="${id}" aria-label="Diminuir">−</button>
          <span class="btn btn-outline-secondary disabled">${qtd}</span>
          <button type="button" class="btn btn-outline-secondary" data-acao="mais" data-id="${id}" aria-label="Aumentar">+</button>
        </div>
        <span>${formatarPreco(p.preco * qtd)}</span>
      </div>`;
    lista.appendChild(li);
  });

  $('total-carrinho').textContent = formatarPreco(total);
  $('badge-carrinho').textContent = itens;
}

$('form-contato').addEventListener('submit', e => {
  e.preventDefault();
  const form = e.currentTarget;
  form.classList.add('was-validated');
  if (!form.checkValidity()) return;
  form.reset();
  form.classList.remove('was-validated');
  $('alerta-contato').classList.remove('d-none');
});

campoFiltro.addEventListener('input', mostrarCatalogoProdutos);
$('form-busca').addEventListener('submit', e => { e.preventDefault(); mostrarCatalogoProdutos(); });

$('filtros-categoria').addEventListener('click', e => {
  const b = e.target.closest('button[data-categoria]');
  if (b) definirCategoria(b.dataset.categoria);
});

document.querySelectorAll('#carrossel a[data-categoria]').forEach(a =>
  a.addEventListener('click', () => definirCategoria(a.dataset.categoria)));

divCatalogo.addEventListener('click', e => {
  const b = e.target.closest('button[data-acao]');
  if (!b) return;
  const id = Number(b.dataset.id);
  if (b.dataset.acao === 'detalhes') abrirDetalhes(id);
  if (b.dataset.acao === 'comprar') adicionar(id);
});

$('lista-carrinho').addEventListener('click', e => {
  const b = e.target.closest('button[data-acao]');
  if (!b) return;
  alterarQuantidade(Number(b.dataset.id), b.dataset.acao === 'mais' ? 1 : -1);
});

$('modal-comprar').addEventListener('click', () => {
  if (!produtoAberto) return;
  adicionar(produtoAberto.id);
  bootstrap.Modal.getInstance($('modal-produto')).hide();
});

$('limpar-carrinho').addEventListener('click', () => { carrinho.clear(); renderCarrinho(); });

criarBotoesCategoria();
mostrarCatalogoProdutos();
renderCarrinho();