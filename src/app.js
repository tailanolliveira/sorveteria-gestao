'use strict';
/* ===== Utilidades ===== */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brl = c => (c / 100).toLocaleString('pt-BR', {style:'currency', currency:'BRL'});
const parseMoney = s => { const n = parseFloat(String(s).replace(/\./g,'').replace(',','.')); return isNaN(n) ? 0 : Math.round(n * 100); };
const fmtDT = t => new Date(t).toLocaleString('pt-BR', {dateStyle:'short', timeStyle:'short'});
const fmtH = t => new Date(t).toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'});
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const FORMAS = {dinheiro:'Dinheiro', pix:'Pix', credito:'Crédito', debito:'Débito'};

/* ===== Estado e persistência ===== */
const KEY = 'sorveteria-pdv-v2';
const seed = () => ({
  produtos: [
    {id:uid(), cat:'Açaí', nome:'Açaí 300 ml', preco:2500, tipo:'complementos', max:3},
    {id:uid(), cat:'Açaí', nome:'Açaí 400 ml', preco:3000, tipo:'complementos', max:3},
    {id:uid(), cat:'Açaí', nome:'Barca de açaí', preco:6000, tipo:'complementos', max:4},
    {id:uid(), cat:'Açaí', nome:'Roleta de açaí', preco:6000, tipo:'complementos', max:4},
  ],
  sabores: [],
  complementos: ['Amendoim','Confete (M&M\'s)','Granola','Bis','Negresco','Paçoca','Ovomaltine','Leite em pó','Creme de morango','Creme de leitinho','Creme de bombom','Morango','Banana','Uva','Mousse de maracujá','Mousse de morango','Nutella','Brigadeiro','Doce de leite','Leite condensado'].map(n => ({id:uid(), nome:n, ativo:true})),
  vendas: [], caixas: [], caixa: null
});
let S = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || seed(); } catch { return seed(); } })();
const save = () => localStorage.setItem(KEY, JSON.stringify(S));
let tela = 'pdv', catSel = 'Todos', cart = [], desconto = 0;

/* ===== Navegação ===== */
const TELAS = {pdv:'Vender', vendas:'Vendas do dia', caixa:'Caixa', cardapio:'Cardápio'};
function render() {
  $('#nav').innerHTML = Object.entries(TELAS).map(([k, v]) => `<button class="${tela === k ? 'on' : ''}" data-t="${k}">${v}</button>`).join('');
  $('#nav').querySelectorAll('button').forEach(b => b.onclick = () => { tela = b.dataset.t; render(); });
  $('#status').innerHTML = S.caixa
    ? `<span class="dot on"></span>Caixa aberto · <b>${esc(S.caixa.responsavel)}</b>`
    : `<span class="dot"></span>Caixa fechado`;
  ({pdv: telaPDV, vendas: telaVendas, caixa: telaCaixa, cardapio: telaCardapio})[tela]();
}

/* ===== Modal ===== */
function modal(html, bind) {
  $('#modal-root').innerHTML = `<div class="modal-bg"><div class="modal">${html}</div></div>`;
  $('#modal-root .modal-bg').onclick = e => { if (e.target.classList.contains('modal-bg')) fechar(); };
  bind && bind($('#modal-root .modal'));
}
const fechar = () => { $('#modal-root').innerHTML = ''; };

/* ===== PDV ===== */
const subtotal = () => cart.reduce((s, l) => s + l.unit * l.qtd, 0);
const total = () => Math.max(0, subtotal() - desconto);

function telaPDV() {
  const cats = ['Todos', ...new Set(S.produtos.map(p => p.cat))];
  const lista = S.produtos.filter(p => catSel === 'Todos' || p.cat === catSel);
  $('#app').innerHTML = `
  ${S.caixa ? '' : `<div class="card" style="margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;gap:10px"><span>O caixa está fechado. Abra o caixa para começar a vender.</span><button class="btn" id="abrir">Abrir caixa</button></div>`}
  <div class="pdv">
    <section>
      <div class="cats">${cats.map(c => `<button class="chip ${c === catSel ? 'on' : ''}" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      <div class="grid">${lista.map(p => `<button class="prod" data-id="${p.id}"><span class="n">${esc(p.nome)}</span>${p.tipo==='sabores'?`<small>${p.sabores} sabor${p.sabores>1?'es':''}</small>`:''}<span class="p">${brl(p.preco)}${p.tipo==='peso'?' /kg':''}</span></button>`).join('')}</div>
    </section>
    <aside class="card cart">
      <h3>Pedido</h3>
      ${cart.length ? cart.map((l, i) => `<div class="line"><div class="info"><b>${esc(l.nome)}</b>${l.detalhe?`<small>${esc(l.detalhe)}</small>`:''}<small>${brl(l.unit)}${l.gramas?'':' cada'}</small></div>
        ${l.gramas ? '' : `<div class="qty"><button data-m="${i}">−</button><b>${l.qtd}</b><button data-p="${i}">+</button></div>`}
        <b>${brl(l.unit * l.qtd)}</b><button class="qty" style="border:0;background:none;color:var(--erro)" data-x="${i}" title="Remover">✕</button></div>`).join('')
        : '<div class="empty">Toque num produto para adicionar</div>'}
      <div class="tot"><span>Subtotal</span><span>${brl(subtotal())}</span></div>
      <div class="tot"><span>Desconto <button class="chip" id="desc" style="padding:2px 10px">${desconto ? 'alterar' : 'aplicar'}</button></span><span>− ${brl(desconto)}</span></div>
      <div class="tot big"><span>Total</span><span>${brl(total())}</span></div>
      <button class="btn block" id="pagar" ${cart.length && S.caixa ? '' : 'disabled'}>Receber pagamento</button>
      <button class="btn sec block" id="limpar" ${cart.length ? '' : 'disabled'}>Limpar pedido</button>
    </aside>
  </div>`;
  const ab = $('#abrir'); if (ab) ab.onclick = abrirCaixaModal;
  document.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { catSel = b.dataset.c; render(); });
  document.querySelectorAll('.prod').forEach(b => b.onclick = () => addProduto(S.produtos.find(p => p.id === b.dataset.id)));
  document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { const l = cart[+b.dataset.m]; if (--l.qtd <= 0) cart.splice(+b.dataset.m, 1); render(); });
  document.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { cart[+b.dataset.p].qtd++; render(); });
  document.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { cart.splice(+b.dataset.x, 1); render(); });
  $('#limpar').onclick = () => { cart = []; desconto = 0; render(); };
  $('#desc').onclick = descontoModal;
  $('#pagar').onclick = pagarModal;
}

function pushLinha(p, extra = {}) {
  const key = p.id + (extra.detalhe || '');
  const ex = cart.find(l => l.key === key && !l.gramas);
  if (ex) ex.qtd++; else cart.push({key, pid: p.id, nome: p.nome, unit: p.preco, qtd: 1, ...extra});
  render();
}

function addProduto(p) {
  if (p.tipo === 'un') return pushLinha(p);
  if (p.tipo === 'peso') {
    return modal(`<h2>${esc(p.nome)}</h2><p class="muted">${brl(p.preco)} por kg</p>
      <label>Peso (gramas)</label><input id="g" inputmode="numeric" placeholder="ex.: 350" autofocus>
      <div class="tot big"><span>Valor</span><span id="v">${brl(0)}</span></div>
      <div class="row"><button class="btn sec" id="c">Cancelar</button><button class="btn" id="ok">Adicionar</button></div>`, m => {
      const g = m.querySelector('#g');
      g.oninput = () => m.querySelector('#v').textContent = brl(Math.round(p.preco * (+g.value || 0) / 1000));
      m.querySelector('#c').onclick = fechar;
      m.querySelector('#ok').onclick = () => { const gr = +g.value; if (!gr) return; fechar(); cart.push({key: uid(), pid: p.id, nome: p.nome, unit: Math.round(p.preco * gr / 1000), qtd: 1, gramas: gr, detalhe: gr + ' g'}); render(); };
    });
  }
  if (p.tipo === 'complementos') {
    const sel = [];
    return modal(`<h2>${esc(p.nome)}</h2><p class="muted">Escolha até ${p.max} complemento${p.max > 1 ? 's' : ''} (<span id="cnt">0</span>/${p.max})</p>
      <div class="sabores">${S.complementos.filter(c => c.ativo).map(c => `<button data-c="${esc(c.nome)}">${esc(c.nome)}</button>`).join('')}</div>
      <div class="row"><button class="btn sec" id="c">Cancelar</button><button class="btn" id="ok">Adicionar</button></div>`, m => {
      m.querySelectorAll('[data-c]').forEach(b => b.onclick = () => {
        const n = b.dataset.c, i = sel.indexOf(n);
        if (i >= 0) sel.splice(i, 1); else if (sel.length < p.max) sel.push(n); else return;
        b.classList.toggle('on', i < 0); m.querySelector('#cnt').textContent = sel.length;
      });
      m.querySelector('#c').onclick = fechar;
      m.querySelector('#ok').onclick = () => { fechar(); pushLinha(p, {detalhe: sel.length ? sel.join(', ') : 'sem complementos', sel: sel.join('|')}); };
    });
  }
  // sabores
  const ativos = S.sabores.filter(s => s.ativo), esc_ = [];
  modal(`<h2>${esc(p.nome)}</h2><p class="muted">Escolha ${p.sabores} sabor${p.sabores > 1 ? 'es' : ''} (<span id="cnt">0</span>/${p.sabores}) — toque de novo para repetir</p>
    <div class="sabores">${ativos.map(s => `<button data-s="${esc(s.nome)}">${esc(s.nome)} <span class="muted" data-n="${esc(s.nome)}"></span></button>`).join('')}</div>
    <div class="row"><button class="btn sec" id="c">Cancelar</button><button class="btn" id="ok" disabled>Adicionar</button></div>`, m => {
    const upd = () => {
      m.querySelector('#cnt').textContent = esc_.length;
      m.querySelector('#ok').disabled = esc_.length !== p.sabores;
      m.querySelectorAll('[data-s]').forEach(b => { const n = esc_.filter(x => x === b.dataset.s).length; b.classList.toggle('on', n > 0); b.querySelector('[data-n]').textContent = n ? '×' + n : ''; });
    };
    m.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { if (esc_.length < p.sabores) esc_.push(b.dataset.s); else esc_.length = 0, esc_.push(b.dataset.s); upd(); });
    m.querySelector('#c').onclick = fechar;
    m.querySelector('#ok').onclick = () => { fechar(); pushLinha(p, {detalhe: [...new Set(esc_)].map(n => { const q = esc_.filter(x => x === n).length; return q > 1 ? `${n} ×${q}` : n; }).join(', ')}); };
    upd();
  });
}

function descontoModal() {
  modal(`<h2>Desconto</h2><label>Valor em R$</label><input id="d" inputmode="decimal" placeholder="0,00" value="${desconto ? (desconto / 100).toFixed(2).replace('.', ',') : ''}">
    <div class="row" style="margin-top:14px"><button class="btn sec" id="c">Cancelar</button><button class="btn" id="ok">Aplicar</button></div>`, m => {
    m.querySelector('#c').onclick = fechar;
    m.querySelector('#ok').onclick = () => { desconto = Math.min(parseMoney(m.querySelector('#d').value), subtotal()); fechar(); render(); };
  });
}

function pagarModal() {
  let forma = 'dinheiro';
  const t = total();
  modal(`<h2>Pagamento</h2><div class="tot big"><span>Total</span><span>${brl(t)}</span></div>
    <div class="pay">${Object.entries(FORMAS).map(([k, v]) => `<button data-f="${k}" class="${k === forma ? 'on' : ''}">${v}</button>`).join('')}</div>
    <div id="din"><label>Valor recebido</label><input id="rec" inputmode="decimal" placeholder="${(t / 100).toFixed(2).replace('.', ',')}">
    <div class="tot"><span>Troco</span><b id="troco">${brl(0)}</b></div></div>
    <div class="row" style="margin-top:12px"><button class="btn sec" id="c">Voltar</button><button class="btn" id="ok">Concluir venda</button></div>`, m => {
    const rec = m.querySelector('#rec');
    const calc = () => { const r = rec.value ? parseMoney(rec.value) : t; m.querySelector('#troco').textContent = brl(Math.max(0, r - t)); m.querySelector('#ok').disabled = forma === 'dinheiro' && r < t; };
    rec.oninput = calc; calc();
    m.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { forma = b.dataset.f; m.querySelectorAll('[data-f]').forEach(x => x.classList.toggle('on', x === b)); m.querySelector('#din').style.display = forma === 'dinheiro' ? '' : 'none'; calc(); });
    m.querySelector('#c').onclick = fechar;
    m.querySelector('#ok').onclick = () => {
      const r = forma === 'dinheiro' && rec.value ? parseMoney(rec.value) : t;
      const v = {id: uid(), n: S.vendas.length + 1, quando: Date.now(), itens: cart.map(({nome, unit, qtd, detalhe}) => ({nome, unit, qtd, detalhe})), subtotal: subtotal(), desconto, total: t, forma, recebido: forma === 'dinheiro' ? r : t, troco: forma === 'dinheiro' ? Math.max(0, r - t) : 0, caixaId: S.caixa.id, cancelada: false};
      S.vendas.push(v); save(); cart = []; desconto = 0;
      modal(`<h2>Venda #${v.n} concluída ✅</h2><div class="tot big"><span>Total</span><span>${brl(v.total)}</span></div>${v.troco ? `<div class="tot big"><span>Troco</span><span class="ok">${brl(v.troco)}</span></div>` : ''}<button class="btn block" id="n">Nova venda</button>`, mm => mm.querySelector('#n').onclick = () => { fechar(); render(); });
    };
  });
}

/* ===== Caixa ===== */
function abrirCaixaModal() {
  modal(`<h2>Abrir caixa</h2><label>Responsável do dia</label><input id="r" placeholder="Nome de quem está no caixa" autofocus>
    <label>Fundo de troco (R$)</label><input id="f" inputmode="decimal" placeholder="0,00">
    <div class="row" style="margin-top:14px"><button class="btn sec" id="c">Cancelar</button><button class="btn" id="ok">Abrir</button></div>`, m => {
    m.querySelector('#c').onclick = fechar;
    m.querySelector('#ok').onclick = () => {
      const r = m.querySelector('#r').value.trim(); if (!r) { m.querySelector('#r').focus(); return; }
      S.caixa = {id: uid(), responsavel: r, fundo: parseMoney(m.querySelector('#f').value), abertoEm: Date.now()}; save(); fechar(); render();
    };
  });
}
const vendasDoCaixa = id => S.vendas.filter(v => v.caixaId === id && !v.cancelada);
function resumo(id) {
  const vs = vendasDoCaixa(id), por = {};
  Object.keys(FORMAS).forEach(k => por[k] = vs.filter(v => v.forma === k).reduce((s, v) => s + v.total, 0));
  return {qtd: vs.length, total: vs.reduce((s, v) => s + v.total, 0), por};
}
function telaCaixa() {
  if (!S.caixa) {
    $('#app').innerHTML = `<div class="card"><div class="h2"><h2>Caixa fechado</h2><button class="btn" id="a">Abrir caixa</button></div>
      <h3>Últimos fechamentos</h3>${S.caixas.length ? `<table><tr><th>Responsável</th><th>Abertura</th><th>Fechamento</th><th class="r">Vendas</th><th class="r">Diferença</th></tr>${[...S.caixas].reverse().slice(0, 15).map(c => `<tr><td>${esc(c.responsavel)}</td><td>${fmtDT(c.abertoEm)}</td><td>${fmtDT(c.fechadoEm)}</td><td class="r">${brl(c.total)}</td><td class="r ${c.diferenca ? 'err' : 'ok'}">${brl(c.diferenca)}</td></tr>`).join('')}</table>` : '<p class="muted">Nenhum fechamento ainda.</p>'}</div>`;
    return $('#a').onclick = abrirCaixaModal;
  }
  const r = resumo(S.caixa.id), esperado = S.caixa.fundo + r.por.dinheiro;
  $('#app').innerHTML = `<div class="h2"><h2>Caixa de ${esc(S.caixa.responsavel)}</h2><button class="btn red" id="f">Fechar caixa</button></div>
  <p class="muted">Aberto em ${fmtDT(S.caixa.abertoEm)} · fundo de troco ${brl(S.caixa.fundo)}</p>
  <div class="kpis"><div class="kpi"><span>Vendas</span><b>${r.qtd}</b></div><div class="kpi"><span>Faturamento</span><b>${brl(r.total)}</b></div>
  ${Object.entries(FORMAS).map(([k, v]) => `<div class="kpi"><span>${v}</span><b>${brl(r.por[k])}</b></div>`).join('')}
  <div class="kpi"><span>Dinheiro esperado na gaveta</span><b>${brl(esperado)}</b></div></div>`;
  $('#f').onclick = () => modal(`<h2>Fechar caixa</h2><p class="muted">Dinheiro esperado na gaveta: <b>${brl(esperado)}</b></p>
    <label>Dinheiro contado (R$)</label><input id="ct" inputmode="decimal" placeholder="0,00" autofocus>
    <div class="tot"><span>Diferença</span><b id="df">${brl(0)}</b></div>
    <div class="row"><button class="btn sec" id="c">Voltar</button><button class="btn red" id="ok">Fechar caixa</button></div>`, m => {
    const ct = m.querySelector('#ct');
    ct.oninput = () => m.querySelector('#df').textContent = brl(parseMoney(ct.value) - esperado);
    m.querySelector('#c').onclick = fechar;
    m.querySelector('#ok').onclick = () => {
      const contado = parseMoney(ct.value);
      S.caixas.push({...S.caixa, fechadoEm: Date.now(), total: r.total, esperado, contado, diferenca: contado - esperado});
      S.caixa = null; cart = []; desconto = 0; save(); fechar(); render();
    };
  });
}

/* ===== Vendas do dia ===== */
function telaVendas() {
  const vs = S.caixa ? S.vendas.filter(v => v.caixaId === S.caixa.id).reverse() : [];
  $('#app').innerHTML = `<div class="card"><div class="h2"><h2>Vendas do caixa atual</h2></div>
  ${vs.length ? `<table><tr><th>#</th><th>Hora</th><th>Itens</th><th>Pagamento</th><th class="r">Total</th><th></th></tr>${vs.map(v => `<tr class="${v.cancelada ? 'cancel' : ''}"><td>${v.n}</td><td>${fmtH(v.quando)}</td><td>${v.itens.map(i => `${i.qtd}× ${esc(i.nome)}${i.detalhe ? ' (' + esc(i.detalhe) + ')' : ''}`).join('<br>')}</td><td>${FORMAS[v.forma]}</td><td class="r">${brl(v.total)}</td><td>${v.cancelada ? 'cancelada' : `<button class="btn sec" data-k="${v.id}">Cancelar</button>`}</td></tr>`).join('')}</table>` : '<div class="empty">Nenhuma venda neste caixa.</div>'}</div>`;
  document.querySelectorAll('[data-k]').forEach(b => b.onclick = () => modal(`<h2>Cancelar venda?</h2><p class="muted">A venda deixa de contar no caixa. Não dá para desfazer.</p><div class="row"><button class="btn sec" id="c">Voltar</button><button class="btn red" id="ok">Cancelar venda</button></div>`, m => {
    m.querySelector('#c').onclick = fechar;
    m.querySelector('#ok').onclick = () => { S.vendas.find(v => v.id === b.dataset.k).cancelada = true; save(); fechar(); render(); };
  }));
}

/* ===== Cardápio ===== */
function telaCardapio() {
  const tipos = {un: 'Unidade', peso: 'Por peso (kg)', sabores: 'Com sabores', complementos: 'Com complementos'};
  $('#app').innerHTML = `<div class="card" style="margin-bottom:14px"><div class="h2"><h2>Produtos</h2><button class="btn" id="np">+ Novo produto</button></div>
  <table><tr><th>Produto</th><th>Categoria</th><th>Tipo</th><th class="r">Preço</th><th></th></tr>${S.produtos.map(p => `<tr><td>${esc(p.nome)}</td><td>${esc(p.cat)}</td><td>${tipos[p.tipo]}${p.tipo === 'sabores' ? ' (' + p.sabores + ')' : ''}${p.tipo === 'complementos' ? ' (até ' + p.max + ')' : ''}</td><td class="r">${brl(p.preco)}</td><td class="r"><button class="btn sec" data-e="${p.id}">Editar</button></td></tr>`).join('')}</table></div>
  <div class="card" style="margin-bottom:14px"><div class="h2"><h2>Complementos</h2><button class="btn" id="nc">+ Novo complemento</button></div>
  <div class="grid">${S.complementos.map(c => `<button class="prod" data-cp="${c.id}" style="min-height:auto"><span class="n ${c.ativo ? '' : 'cancel'}">${esc(c.nome)}</span><small>${c.ativo ? 'Disponível' : 'Em falta'} — tocar para alternar</small></button>`).join('')}</div></div>
  <div class="card"><div class="h2"><h2>Sabores</h2><button class="btn" id="ns">+ Novo sabor</button></div>
  <div class="grid">${S.sabores.map(s => `<button class="prod" data-s="${s.id}" style="min-height:auto"><span class="n ${s.ativo ? '' : 'cancel'}">${esc(s.nome)}</span><small>${s.ativo ? 'Disponível' : 'Em falta'} — tocar para alternar</small></button>`).join('')}</div></div>`;
  $('#np').onclick = () => prodModal();
  document.querySelectorAll('[data-cp]').forEach(b => b.onclick = () => { const c = S.complementos.find(x => x.id === b.dataset.cp); c.ativo = !c.ativo; save(); render(); });
  $('#nc').onclick = () => modal(`<h2>Novo complemento</h2><input id="n" placeholder="Nome do complemento" autofocus><div class="row" style="margin-top:14px"><button class="btn sec" id="c">Cancelar</button><button class="btn" id="ok">Salvar</button></div>`, m => {
    m.querySelector('#c').onclick = fechar;
    m.querySelector('#ok').onclick = () => { const n = m.querySelector('#n').value.trim(); if (!n) return; S.complementos.push({id: uid(), nome: n, ativo: true}); save(); fechar(); render(); };
  });
  document.querySelectorAll('[data-e]').forEach(b => b.onclick = () => prodModal(S.produtos.find(p => p.id === b.dataset.e)));
  document.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const s = S.sabores.find(x => x.id === b.dataset.s); s.ativo = !s.ativo; save(); render(); });
  $('#ns').onclick = () => modal(`<h2>Novo sabor</h2><input id="n" placeholder="Nome do sabor" autofocus><div class="row" style="margin-top:14px"><button class="btn sec" id="c">Cancelar</button><button class="btn" id="ok">Salvar</button></div>`, m => {
    m.querySelector('#c').onclick = fechar;
    m.querySelector('#ok').onclick = () => { const n = m.querySelector('#n').value.trim(); if (!n) return; S.sabores.push({id: uid(), nome: n, ativo: true}); save(); fechar(); render(); };
  });
}
function prodModal(p) {
  const novo = !p; p = p || {id: uid(), cat: 'Sorvetes', nome: '', preco: 0, tipo: 'un', sabores: 1};
  modal(`<h2>${novo ? 'Novo produto' : 'Editar produto'}</h2>
  <label>Nome</label><input id="n" value="${esc(p.nome)}"><label>Categoria</label><input id="ca" value="${esc(p.cat)}">
  <label>Tipo</label><select id="t"><option value="un">Unidade</option><option value="peso">Por peso (preço por kg)</option><option value="sabores">Com escolha de sabores</option><option value="complementos">Com complementos (até N)</option></select>
  <div id="qs"><label id="ql">Quantidade</label><input id="q" type="number" min="1" value="${p.tipo === 'complementos' ? p.max : p.sabores || 1}"></div>
  <label>Preço (R$)</label><input id="pr" inputmode="decimal" value="${(p.preco / 100).toFixed(2).replace('.', ',')}">
  <div class="row" style="margin-top:14px">${novo ? '' : '<button class="btn red" id="del">Excluir</button>'}<button class="btn sec" id="c">Cancelar</button><button class="btn" id="ok">Salvar</button></div>`, m => {
    const t = m.querySelector('#t'); t.value = p.tipo;
    const tg = () => { m.querySelector('#qs').style.display = ['sabores','complementos'].includes(t.value) ? '' : 'none'; m.querySelector('#ql').textContent = t.value === 'complementos' ? 'Máximo de complementos' : 'Quantidade de sabores'; }; t.onchange = tg; tg();
    m.querySelector('#c').onclick = fechar;
    const d = m.querySelector('#del'); if (d) d.onclick = () => { S.produtos = S.produtos.filter(x => x.id !== p.id); save(); fechar(); render(); };
    m.querySelector('#ok').onclick = () => {
      const n = m.querySelector('#n').value.trim(); if (!n) return;
      Object.assign(p, {nome: n, cat: m.querySelector('#ca').value.trim() || 'Outros', tipo: t.value, preco: parseMoney(m.querySelector('#pr').value), sabores: Math.max(1, +m.querySelector('#q').value || 1), max: Math.max(1, +m.querySelector('#q').value || 1)});
      if (novo) S.produtos.push(p); save(); fechar(); render();
    };
  });
}

render();
