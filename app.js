// Página do cliente: cardápio, sacola, finalizar e acompanhar pedido.
(function () {
  const { fmt, esc, horario } = TB;
  const { hora, DIAS } = horario;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // Dados vivos: recarregados quando o painel muda algo
  let config = TB.dados.config();
  let cardapio = TB.dados.cardapio();
  let grupos = TB.dados.grupos();

  // ---------- Estado ----------
  const estado = {
    turno: horario.daVez(),
    busca: '',
    sacolas: JSON.parse(sessionStorage.getItem('tb_sacolas') || '{"restaurante":[],"hamburgueria":[]}'),
  };
  const sacola = () => estado.sacolas[estado.turno];
  const salvarSacolas = () => sessionStorage.setItem('tb_sacolas', JSON.stringify(estado.sacolas));
  const podePedir = () => horario.aberto() === estado.turno;
  const subtotal = () => sacola().reduce((s, i) => s + i.total, 0);
  const qtdItens = () => sacola().reduce((s, i) => s + i.qtd, 0);
  const taxaMinima = () => Math.min(...config.bairros.map((b) => b.taxa));

  function textoFechado() {
    if (TB.dados.modo() === 'fechado') return 'Fechado no momento';
    const p = horario.proxima();
    if (!p) return 'Fechado no momento';
    return p.quando === 'hoje' ? `Abre ${horario.asHora(p.abre)}` : `Abre ${p.quando} ${horario.asHora(p.abre)}`;
  }

  // Aviso rápido
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'status');
  document.body.appendChild(toast);
  let timerToast;
  function avisar(msg) {
    toast.textContent = msg;
    toast.classList.add('visivel');
    clearTimeout(timerToast);
    timerToast = setTimeout(() => toast.classList.remove('visivel'), 2600);
  }

  // ---------- Capa da loja ----------
  function renderCapa() {
    const t = config.turnos[estado.turno];
    const aberto = podePedir();
    const hoje = horario.agora().getDay();
    const manual = TB.dados.modo() !== 'automatico'; // aberto pelo painel: não promete hora de fechar

    let sub;
    if (estado.turno === 'restaurante') {
      const pd = cardapio.restaurante.flatMap((c) => c.itens)
        .find((i) => i.dias && i.dias.length && i.dias.includes(hoje) && i.status !== 'oculto');
      sub = pd
        ? `Hoje é ${DIAS[hoje]}: <button type="button" class="link" data-item="${pd.id}">${esc(pd.nome)}</button> por ${fmt(pd.preco)}`
        : 'Comida caseira no almoço, feita na hora.';
    } else {
      sub = 'Burgers no pão brioche, batatas e combos. Entrega em Piabetá e região.';
    }

    $('#capa').innerHTML = `
      <div class="capa-conteudo">
        <div class="letreiro ${aberto ? 'aceso' : ''}"><h1>${esc(t.titulo)}</h1></div>
        <p class="capa-sub">${sub}</p>
        <p class="estado ${aberto ? 'aberto' : 'fechado'}">${aberto ? (manual ? 'Aberto agora' : `Aberto até ${hora(t.fecha)}`) : textoFechado()}</p>
        <dl class="capa-info">
          <div><dt>Entrega</dt><dd>${esc(t.tempoEntrega)}</dd></div>
          <div><dt>Taxa</dt><dd>a partir de ${fmt(taxaMinima())}</dd></div>
          <div><dt>Pedido mínimo</dt><dd>${fmt(config.pedidoMinimo)}</dd></div>
        </dl>
        <button type="button" class="link-info" data-info>Horários, bairros e endereço</button>
      </div>`;
  }

  // ---------- Cardápio ----------
  function categoriasVisiveis() {
    const hoje = horario.agora().getDay();
    return cardapio[estado.turno]
      .map((c) => ({ ...c, itens: c.itens.filter((i) => i.status !== 'oculto' && (!i.dias || !i.dias.length || i.dias.includes(hoje))) }))
      .filter((c) => c.itens.length);
  }

  const precoVitrine = (i) => i.status === 'esgotado' ? 'Esgotado'
    : i.tamanhos ? `a partir de ${fmt(i.preco)}` : fmt(i.preco);
  const MAIS = '<span class="mais" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 6v12M6 12h12" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></span>';

  function itemDestaque(i) {
    const esgotado = i.status === 'esgotado';
    const foto = i.mini || i.foto;
    return `
      <li>
        <button type="button" class="card${esgotado ? ' esgotado' : ''}${foto ? '' : ' sem-foto'}" data-item="${i.id}" ${esgotado ? 'disabled' : ''}>
          ${foto ? `<span class="card-foto"><img src="${esc(foto)}" alt="" width="480" height="480" loading="lazy"></span>` : ''}
          <span class="card-texto">
            <span class="card-nome">${esc(i.nome)}</span>
            <span class="card-desc">${esc(i.desc)}</span>
            <span class="card-rodape"><span class="card-preco">${precoVitrine(i)}</span>${esgotado ? '' : MAIS}</span>
          </span>
        </button>
      </li>`;
  }

  function itemLista(i) {
    const esgotado = i.status === 'esgotado';
    const foto = i.mini || i.foto;
    const tamanhos = i.tamanhos && !esgotado
      ? `<span class="tamanhos">${i.tamanhos.map((t) => `<span class="tam"><b>${esc(t.nome)}</b> ${fmt(t.preco)}</span>`).join('')}</span>` : '';
    return `
      <li>
        <button type="button" class="prato${foto ? ' com-foto' : ''}${esgotado ? ' esgotado' : ''}" data-item="${i.id}" ${esgotado ? 'disabled' : ''}>
          <span class="prato-texto">
            <span class="prato-nome">${esc(i.nome)}</span>
            ${i.desc ? `<span class="prato-desc">${esc(i.desc)}</span>` : ''}
            ${tamanhos || `<span class="prato-preco">${precoVitrine(i)}</span>`}
          </span>
          ${foto ? `<span class="prato-foto"><img src="${esc(foto)}" alt="" width="480" height="480" loading="lazy">${esgotado ? '' : MAIS}</span>` : (esgotado ? '' : MAIS)}
        </button>
      </li>`;
  }

  function itemCompacto(i) {
    const esgotado = i.status === 'esgotado';
    const foto = i.mini || i.foto;
    return `
      <li>
        <button type="button" class="tile${esgotado ? ' esgotado' : ''}" data-item="${i.id}" ${esgotado ? 'disabled' : ''}>
          <span class="tile-foto${foto ? '' : ' vazia'}">${foto ? `<img src="${esc(foto)}" alt="" loading="lazy">`
            : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 2h4v2.5l1.6 2.2c.6.8.9 1.7.9 2.7V20a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2V9.4c0-1 .3-1.9.9-2.7L10 4.5z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M7.5 12h9" stroke="currentColor" stroke-width="1.5"/></svg>'}
            ${esgotado ? '' : MAIS}</span>
          <span class="tile-nome">${esc(i.nome)}</span>
          <span class="tile-preco">${precoVitrine(i)}</span>
        </button>
      </li>`;
  }

  const RENDER = { destaque: itemDestaque, lista: itemLista, compacto: itemCompacto };
  const normalizar = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  function renderCardapio() {
    const cats = categoriasVisiveis();
    const q = normalizar(estado.busca.trim());
    $('#categorias').hidden = !!q;

    if (q) {
      const achados = cats.flatMap((c) => c.itens).filter((i) => normalizar(`${i.nome} ${i.desc}`).includes(q));
      $('#cardapio').innerHTML = `
        <section class="categoria estilo-lista" aria-live="polite">
          <h2 class="resultado-titulo">${achados.length ? `${achados.length} ${achados.length === 1 ? 'resultado' : 'resultados'} para “${esc(estado.busca.trim())}”` : `Nada encontrado para “${esc(estado.busca.trim())}”`}</h2>
          ${achados.length ? `<ul>${achados.map(itemLista).join('')}</ul>` : '<p class="cardapio-vazio">Tente outra palavra, como “bacon”, “batata” ou “cheddar”.</p>'}
        </section>`;
      return;
    }

    $('#categorias').innerHTML = cats.map((c) => `<a href="#cat-${c.id}" data-cat="${c.id}">${esc(c.categoria)}</a>`).join('');
    $('#cardapio').innerHTML = cats.length ? cats.map((c) => `
      <section class="categoria estilo-${c.estilo}" id="cat-${c.id}" aria-labelledby="h-${c.id}">
        <h2 id="h-${c.id}">${esc(c.categoria)}</h2>
        <ul>${c.itens.map(RENDER[c.estilo] || itemLista).join('')}</ul>
      </section>`).join('') : '<p class="cardapio-vazio">O cardápio deste horário ainda não tem itens.</p>';
    observarCategorias();
  }

  // Acende no menu a categoria em que o cliente está: a última cujo título já passou da barra fixa
  let catAtiva = null;
  function observarCategorias() {
    catAtiva = null;
    marcarCategoria();
  }
  function marcarCategoria() {
    const secoes = $$('.categoria[id]');
    if (!secoes.length) return;
    const limite = $('#barraCardapio').getBoundingClientRect().bottom + 24;
    let atual = secoes[0];
    for (const s of secoes) if (s.getBoundingClientRect().top <= limite) atual = s;
    const id = atual.id.slice(4);
    if (id === catAtiva) return;
    catAtiva = id;
    $$('#categorias a').forEach((a) => a.classList.toggle('ativa', a.dataset.cat === id));
    const ativa = $(`#categorias a[data-cat="${id}"]`);
    const nav = $('#categorias');
    if (ativa) nav.scrollTo({ left: ativa.offsetLeft - nav.clientWidth / 2 + ativa.clientWidth / 2, behavior: 'smooth' });
  }
  let quadro;
  window.addEventListener('scroll', () => {
    cancelAnimationFrame(quadro);
    quadro = requestAnimationFrame(marcarCategoria);
  }, { passive: true });

  let timerBusca;
  $('#busca').addEventListener('input', (e) => {
    clearTimeout(timerBusca);
    timerBusca = setTimeout(() => {
      estado.busca = e.target.value;
      renderCardapio();
    }, 150);
  });

  function acharItem(id) {
    for (const t of Object.values(cardapio)) for (const c of t) {
      const i = c.itens.find((x) => x.id === id);
      if (i) return i;
    }
  }

  // ---------- Janela do item ----------
  const dlgItem = $('#dlgItem');
  let itemAtual = null;
  let qtd = 1;
  let gruposAtuais = [];

  function blocoOpcoes(id, titulo, regra, obrigatorio, opcoes, unico, mostrarPreco) {
    return `
      <fieldset class="grupo" data-grupo="${id}">
        <legend>
          <span class="grupo-nome">${esc(titulo)}</span>
          <span class="grupo-regra">${esc(regra)}</span>
          ${obrigatorio ? '<span class="obrigatorio">Obrigatório</span>' : ''}
        </legend>
        ${opcoes.map((o, n) => `
          <label class="opcao">
            <input type="${unico ? 'radio' : 'checkbox'}" name="g-${id}" value="${n}">
            <span class="opcao-nome">${esc(o.nome)}</span>
            <span class="opcao-preco">${mostrarPreco(o)}</span>
          </label>`).join('')}
      </fieldset>`;
  }

  function abrirItem(id) {
    itemAtual = acharItem(id);
    if (!itemAtual || itemAtual.status === 'esgotado') return;
    qtd = 1;
    $('#formItem').reset();
    $('#itemNome').textContent = itemAtual.nome;
    $('#itemDesc').textContent = itemAtual.desc;
    $('#itemPrecoBase').textContent = itemAtual.tamanhos ? `A partir de ${fmt(itemAtual.preco)}` : fmt(itemAtual.preco);
    const foto = $('#itemFoto');
    foto.hidden = !itemAtual.foto;
    if (itemAtual.foto) { foto.src = itemAtual.foto; foto.alt = `Foto do ${itemAtual.nome}`; }

    gruposAtuais = TB.gruposDoItem(itemAtual, grupos);
    let html = '';
    if (itemAtual.tamanhos) {
      html += blocoOpcoes('_tamanho', 'Escolha o tamanho', 'Escolha 1', true, itemAtual.tamanhos, true, (t) => fmt(t.preco));
    }
    html += gruposAtuais.map((g) => blocoOpcoes(g.id, g.nome, TB.regraGrupo(g), g.min > 0, g.opcoes,
      Math.min(g.max, g.opcoes.length) === 1, (o) => (o.preco ? `+ ${fmt(o.preco)}` : ''))).join('');
    $('#itemOpcoes').innerHTML = html;
    atualizarItem();
    dlgItem.showModal();
    $('.modal-corpo', dlgItem).scrollTop = 0;
  }

  const marcados = (id) => $$(`input[name="g-${id}"]:checked`, dlgItem).map((c) => +c.value);

  function escolhas() {
    const tamanho = itemAtual.tamanhos ? itemAtual.tamanhos[marcados('_tamanho')[0]] : null;
    const opcoes = [];
    let falta = itemAtual.tamanhos && !tamanho ? 'Escolha o tamanho' : null;
    for (const g of gruposAtuais) {
      const sel = marcados(g.id);
      if (!falta && sel.length < g.min) falta = g.min - sel.length === 1 ? g.nome : `${g.nome}: falta ${g.min - sel.length}`;
      sel.forEach((n) => opcoes.push({ nome: g.rotulo === '+' ? g.opcoes[n].nome : `${g.rotulo}: ${g.opcoes[n].nome}`, preco: g.opcoes[n].preco || 0 }));
    }
    const base = tamanho ? tamanho.preco : itemAtual.preco;
    return { tamanho, opcoes, falta, unit: base + opcoes.reduce((s, o) => s + o.preco, 0) };
  }

  function atualizarItem() {
    for (const g of gruposAtuais) {
      const max = Math.min(g.max, g.opcoes.length);
      if (max === 1) continue;
      const caixas = $$(`input[name="g-${g.id}"]`, dlgItem);
      const cheio = caixas.filter((c) => c.checked).length >= max;
      caixas.forEach((c) => { c.disabled = cheio && !c.checked; });
    }
    const { falta, unit } = escolhas();
    const btn = $('#btnAdicionar');
    $('#itemQtd').textContent = qtd;
    btn.disabled = !podePedir() || !!falta;
    btn.textContent = !podePedir() ? textoFechado() : falta || `Adicionar ${fmt(unit * qtd)}`;
  }

  dlgItem.addEventListener('change', atualizarItem);
  $$('[data-qtd]', dlgItem).forEach((b) => b.addEventListener('click', () => {
    qtd = Math.max(1, Math.min(20, qtd + Number(b.dataset.qtd)));
    atualizarItem();
  }));

  $('#formItem').addEventListener('submit', (e) => {
    if (e.submitter?.value !== 'adicionar' || !podePedir()) return;
    const { tamanho, opcoes, falta, unit } = escolhas();
    if (falta) { e.preventDefault(); return; }
    const nome = tamanho ? `${itemAtual.nome} (${tamanho.nome})` : itemAtual.nome;
    sacola().push({
      uid: Math.random().toString(36).slice(2),
      id: itemAtual.id, nome, unit, qtd, total: unit * qtd, adicionais: opcoes,
      obs: $('textarea[name="obs"]', dlgItem).value.trim(),
    });
    salvarSacolas();
    renderSacolas(true);
    avisar(`${qtd > 1 ? qtd + 'x ' : ''}${nome} na sacola`);
  });

  // ---------- Sacola ----------
  // A mesma sacola aparece na coluna lateral (computador) e na gaveta (celular)
  function htmlSacola() {
    const itens = sacola();
    if (!itens.length) {
      return `<div class="sacola-vazia"><p>Sua sacola está vazia.</p><p>Escolha um item do cardápio para começar.</p></div>`;
    }
    const falta = config.pedidoMinimo - subtotal();
    let botao;
    if (!podePedir()) botao = `<button type="button" class="btn-principal largo" disabled>${textoFechado()}</button>`;
    else if (falta > 0) botao = `<button type="button" class="btn-principal largo" disabled>Faltam ${fmt(falta)} para o mínimo</button>`;
    else botao = `<button type="button" class="btn-principal largo" data-finalizar>Finalizar pedido</button>`;
    return `
      <ul class="lista-sacola">
        ${itens.map((i) => `
          <li>
            <div class="ls-info">
              <strong>${esc(i.nome)}</strong>
              ${i.adicionais.length ? `<span>${i.adicionais.map((a) => esc(a.nome)).join(', ')}</span>` : ''}
              ${i.obs ? `<span class="ls-obs">“${esc(i.obs)}”</span>` : ''}
            </div>
            <span class="ls-preco">${fmt(i.total)}</span>
            <div class="qtd pequena" role="group" aria-label="Quantidade de ${esc(i.nome)}">
              <button type="button" data-menos="${i.uid}" aria-label="${i.qtd === 1 ? 'Remover' : 'Diminuir'} ${esc(i.nome)}">${i.qtd === 1 ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 7h12M10 7V5h4v2M8 7l1 12h6l1-12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>' : '−'}</button>
              <output>${i.qtd}</output>
              <button type="button" data-mais="${i.uid}" aria-label="Aumentar ${esc(i.nome)}">+</button>
            </div>
          </li>`).join('')}
      </ul>
      <div class="totais">
        <div><span>Subtotal</span><span>${fmt(subtotal())}</span></div>
        <div class="nota"><span>Entrega</span><span>a partir de ${fmt(taxaMinima())}</span></div>
      </div>
      ${botao}`;
  }

  function renderSacolas(pulsar) {
    $$('[data-sacola]').forEach((el) => { el.innerHTML = htmlSacola(); });
    const n = qtdItens();
    $('#qtdSacola').textContent = n;
    $('#qtdSacola').hidden = n === 0;
    $('#topoSacola').textContent = n ? fmt(subtotal()) : 'Sacola';
    $('#barraSacola').hidden = n === 0;
    $('#barraQtd').textContent = n;
    $('#barraTotal').textContent = fmt(subtotal());
    if (dlgSacola.open && n === 0) dlgSacola.close();
    if (pulsar) {
      for (const b of [$('#abrirSacola'), $('#barraSacola')]) { b.classList.remove('pulsou'); void b.offsetWidth; b.classList.add('pulsou'); }
    }
  }

  const dlgSacola = $('#dlgSacola');
  const abrirSacola = () => { renderSacolas(); dlgSacola.showModal(); };
  $('#abrirSacola').addEventListener('click', () => {
    if (matchMedia('(min-width: 1024px)').matches) { $('.sacola-lateral').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); return; }
    abrirSacola();
  });
  $('#barraSacola').addEventListener('click', abrirSacola);

  document.addEventListener('click', (e) => {
    const menos = e.target.closest('[data-menos]');
    const mais = e.target.closest('[data-mais]');
    const alvo = menos || mais;
    if (alvo) {
      const uid = alvo.dataset.menos || alvo.dataset.mais;
      const lista = sacola();
      const i = lista.find((x) => x.uid === uid);
      if (!i) return;
      i.qtd = Math.min(20, i.qtd + (mais ? 1 : -1));
      if (i.qtd <= 0) lista.splice(lista.indexOf(i), 1);
      else i.total = i.unit * i.qtd;
      salvarSacolas();
      renderSacolas();
      return;
    }
    if (e.target.closest('[data-finalizar]')) { dlgSacola.open && dlgSacola.close(); abrirCheckout(); return; }
    if (e.target.closest('[data-info]')) { abrirInfo(); return; }
    const b = e.target.closest('[data-item]');
    if (b && !b.disabled) abrirItem(b.dataset.item);
  });

  // Fecha gavetas pelo X ou clicando fora
  $$('dialog').forEach((d) => d.addEventListener('click', (e) => {
    if (e.target === d || e.target.closest('[data-fechar]')) d.close();
  }));

  // ---------- Finalizar pedido ----------
  const dlgPedido = $('#dlgPedido');
  const form = $('#formPedido');

  function renderBairros() {
    const atual = form.bairro.value;
    $('#selBairro').innerHTML = '<option value="">Escolha o bairro</option>' +
      config.bairros.map((b, n) => `<option value="${n}">${esc(b.nome)}, entrega ${fmt(b.taxa)}</option>`).join('');
    if (config.bairros[atual]) form.bairro.value = atual;
  }

  function taxaAtual() {
    if (form.tipo.value !== 'entrega') return 0;
    const b = config.bairros[form.bairro.value];
    return b ? b.taxa : null;
  }

  function etapa(nome) {
    $$('.etapa', dlgPedido).forEach((s) => { s.hidden = s.dataset.etapa !== nome; });
    $('#btnVoltar').hidden = nome !== 'dados';
    $('#pedidoTitulo').textContent = nome === 'dados' ? 'Finalizar pedido' : 'Seu pedido';
  }

  function abrirCheckout() {
    etapa('dados');
    renderCheckout();
    $('#erroPedido').hidden = true;
    dlgPedido.showModal();
    $('.gaveta-corpo', dlgPedido).scrollTop = 0;
  }

  $('#btnVoltar').addEventListener('click', () => {
    dlgPedido.close();
    if (!matchMedia('(min-width: 1024px)').matches) abrirSacola();
  });

  function renderCheckout() {
    const entrega = form.tipo.value === 'entrega';
    const t = config.turnos[estado.turno];
    $('#tempoEntrega').textContent = t.tempoEntrega;
    $('#camposEndereco').hidden = !entrega;
    $$('#camposEndereco [required]').forEach((el) => (el.disabled = !entrega));
    $('#retiradaInfo').hidden = entrega;
    $('#retiradaInfo').textContent = `Retire em ${config.endereco}. Avisamos pelo WhatsApp quando estiver pronto.`;
    $('#resumoItens').innerHTML = sacola().map((i) => `
      <li><span>${i.qtd}x ${esc(i.nome)}</span><span>${fmt(i.total)}</span></li>`).join('');
    const taxa = taxaAtual();
    const total = subtotal() + (taxa || 0);
    renderPagamento(total, entrega);
    $('#totaisCheckout').innerHTML = `
      <div><span>Subtotal</span><span>${fmt(subtotal())}</span></div>
      <div><span>Entrega</span><span>${!entrega ? 'Grátis' : taxa == null ? 'escolha o bairro' : fmt(taxa)}</span></div>
      <div class="total"><span>Total</span><span>${fmt(total)}</span></div>`;
    const btn = $('#btnEnviar');
    btn.disabled = !podePedir();
    btn.textContent = !podePedir() ? textoFechado() : `Enviar pedido de ${fmt(total)}`;
  }
  form.addEventListener('change', renderCheckout);
  form.trocoPara.addEventListener('input', () => renderCheckout());

  // "100" / "100,00" / "1.000,50" -> número
  function valor(txt) {
    let s = String(txt ?? '').trim().replace(/[^\d,.]/g, '');
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    const n = parseFloat(s);
    return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
  }

  const pixPronto = () => config.pagamento.pix && String(config.pagamento.pixChave || '').trim();

  // Copiar para a área de transferência (com plano B para quando o navegador não deixa)
  async function copiar(texto, aviso) {
    try { await navigator.clipboard.writeText(texto); }
    catch {
      const t = document.createElement('textarea');
      t.value = texto; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove();
    }
    avisar(aviso);
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-copiar]');
    if (b) copiar(b.dataset.copiar, b.dataset.aviso || 'Copiado');
  });

  function renderPagamento(total, entrega) {
    const pg = config.pagamento;
    // só as formas que a loja aceita
    let aceitas = 0;
    $$('#opcoesPagamento [data-forma]').forEach((l) => {
      const ok = !!pg[l.dataset.forma];
      l.hidden = !ok;
      if (!ok) l.querySelector('input').checked = false;
      aceitas += ok;
    });
    $('#opcoesPagamento').className = `escolhas ${aceitas === 3 ? 'tres' : ''}`;
    $('#quandoDinheiro').textContent = entrega ? 'Na entrega' : 'Na retirada';
    $('[data-forma="pix"] small').textContent = pixPronto() ? 'Chave abaixo' : (entrega ? 'Na entrega' : 'Na retirada');

    const forma = form.pagamento.value;
    $('#blocoTroco').hidden = forma !== 'dinheiro';
    const precisa = forma === 'dinheiro' && form.precisaTroco.value === 'sim';
    $('#campoTroco').hidden = !precisa;
    const info = $('#trocoInfo');
    const v = valor(form.trocoPara.value);
    info.className = 'troco-info';
    if (!precisa || !form.trocoPara.value.trim()) info.textContent = `Total do pedido: ${fmt(total)}`;
    else if (!Number.isFinite(v)) { info.textContent = 'Use só números, como 100 ou 50,00.'; info.classList.add('ruim'); }
    else if (v <= total) { info.textContent = `Precisa ser mais que o total de ${fmt(total)}.`; info.classList.add('ruim'); }
    else info.textContent = `Seu troco: ${fmt(v - total)}`;

    const box = $('#blocoPix');
    box.hidden = forma !== 'pix';
    if (forma === 'pix') {
      box.innerHTML = pixPronto() ? `
        <p class="pix-rotulo">Chave Pix (${esc(TB.pixRotulos[pg.pixTipo] || 'Chave')})</p>
        <p class="pix-chave">${esc(pg.pixChave)}</p>
        ${pg.pixNome ? `<p class="pix-nome">Em nome de ${esc(pg.pixNome)}</p>` : ''}
        <button type="button" class="btn-secundario" data-copiar="${esc(TB.pixChaveFormatada(pg))}" data-aviso="Chave Pix copiada">Copiar chave Pix</button>
        <p class="nota">Depois de enviar o pedido, aparece o Pix Copia e Cola com o valor exato, ${fmt(total)}.</p>`
        : `<p class="nota">Você paga com Pix ${entrega ? 'na entrega' : 'na retirada'}. A loja informa a chave na hora.</p>`;
    }
  }

  form.telefone.addEventListener('input', () => {
    const d = form.telefone.value.replace(/\D/g, '').slice(0, 11);
    form.telefone.value = d.length > 6 ? `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`
      : d.length > 2 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d;
  });

  const nomesCampos = { nome: 'seu nome', telefone: 'seu WhatsApp', rua: 'a rua', numero: 'o número', bairro: 'o bairro' };

  let enviando = false;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (enviando) return;
    const erro = $('#erroPedido');
    const falhar = (msg, el) => { erro.textContent = msg; erro.hidden = false; el?.focus(); };

    if (!podePedir()) return falhar(`A loja não está aceitando pedidos agora. ${textoFechado()}.`);
    if (!sacola().length) return falhar('Sua sacola está vazia.');
    const invalido = $$('[required]', form).find((el) => !el.disabled && !el.value.trim());
    if (invalido) return falhar(`Preencha ${nomesCampos[invalido.name] || 'os campos obrigatórios'} para enviar o pedido.`, invalido);
    if (form.telefone.value.replace(/\D/g, '').length < 10) return falhar('Confira o WhatsApp: use DDD e número, como (21) 99736-8252.', form.telefone);

    const taxa = taxaAtual() || 0;
    const totalPedido = subtotal() + taxa;
    const forma = form.pagamento.value;
    if (!forma) return falhar('Escolha a forma de pagamento: dinheiro, cartão ou Pix.', $('#opcoesPagamento input:not([disabled])'));
    let trocoPara = null;
    if (forma === 'dinheiro') {
      const precisa = form.precisaTroco.value;
      if (!precisa) return falhar('Diga se você precisa de troco.', form.precisaTroco[0]);
      if (precisa === 'sim') {
        trocoPara = valor(form.trocoPara.value);
        if (!Number.isFinite(trocoPara)) return falhar('Diga para quanto é o troco, por exemplo 100.', form.trocoPara);
        if (trocoPara <= totalPedido) return falhar(`O troco precisa ser para um valor maior que o total de ${fmt(totalPedido)}.`, form.trocoPara);
      }
    }
    erro.hidden = true;

    const tipo = form.tipo.value;
    const btn = $('#btnEnviar');
    const textoBotao = btn.textContent;
    enviando = true;
    btn.disabled = true;
    btn.textContent = 'Enviando pedido...';
    let pedido;
    try {
      pedido = await TB.store.criar({
      turno: estado.turno,
      cliente: { nome: form.nome.value.trim(), telefone: form.telefone.value.trim() },
      entrega: tipo === 'entrega' ? {
        tipo,
        rua: form.rua.value.trim(), numero: form.numero.value.trim(),
        complemento: form.complemento.value.trim(),
        bairro: config.bairros[form.bairro.value].nome,
        referencia: form.referencia.value.trim(),
      } : { tipo },
      pagamento: { forma, trocoPara },
      obs: form.obs.value.trim(),
      itens: sacola().map(({ uid, ...i }) => i),
      subtotal: subtotal(), taxa, total: subtotal() + taxa,
      });
    } catch (err) {
      falhar(err.message || 'Não conseguimos enviar o pedido. Tente de novo.');
      btn.disabled = false;
      btn.textContent = textoBotao;
      return;
    } finally {
      enviando = false;
    }

    // guarda os dados para o próximo pedido
    localStorage.setItem('tb_cliente', JSON.stringify({
      nome: form.nome.value, telefone: form.telefone.value,
      rua: form.rua.value, numero: form.numero.value, complemento: form.complemento.value,
      bairro: form.bairro.value, referencia: form.referencia.value,
    }));
    localStorage.setItem('tb_ultimo_pedido', pedido.id);
    estado.sacolas[estado.turno] = [];
    salvarSacolas();
    renderSacolas();
    form.obs.value = '';
    form.trocoPara.value = '';
    etapa('acompanhar');
    renderAcompanhamento();
    renderFaixa();
    $('.gaveta-corpo[data-etapa="acompanhar"]').scrollTop = 0;
  });

  try {
    const c = JSON.parse(localStorage.getItem('tb_cliente'));
    if (c) for (const k of ['nome', 'telefone', 'rua', 'numero', 'complemento', 'referencia']) if (c[k]) form[k].value = c[k];
    var bairroSalvo = c?.bairro;
  } catch {}

  // ---------- Acompanhar pedido ----------
  function ultimoPedido() {
    const id = localStorage.getItem('tb_ultimo_pedido');
    const p = id && TB.store.listar().find((x) => x.id === id);
    if (!p || TB.store.hojeISO(new Date(p.criadoEm)) !== TB.store.hojeISO()) return null;
    return p;
  }

  const ETAPAS = (p) => [
    { st: 'novo', nome: 'Pedido recebido', desc: 'A cozinha já está com o seu pedido.' },
    { st: 'preparo', nome: 'Em preparo', desc: 'Seu pedido está sendo feito agora.' },
    p.entrega.tipo === 'entrega'
      ? { st: 'pronto', nome: 'Saiu para entrega', desc: 'O entregador está a caminho.' }
      : { st: 'pronto', nome: 'Pronto para retirar', desc: `Pode vir buscar em ${config.endereco}.` },
    { st: 'concluido', nome: p.entrega.tipo === 'entrega' ? 'Entregue' : 'Retirado', desc: 'Bom apetite!' },
  ];
  const ORDEM = ['novo', 'preparo', 'pronto', 'concluido'];

  function blocoPagarPix(p) {
    const pg = config.pagamento;
    const codigo = TB.pixCopiaECola(pg, p.total, `TB08P${TB.num(p.numero)}`);
    const msg = `Olá! Segue o comprovante do Pix do pedido ${TB.num(p.numero)}, em nome de ${p.cliente.nome}, no valor de ${fmt(p.total)}.`;
    return `
      <section class="pix-pagar" aria-labelledby="h-pix">
        <h3 id="h-pix">Pague ${fmt(p.total)} com Pix</h3>
        <ol class="pix-passos">
          <li>Copie o código abaixo.</li>
          <li>No app do seu banco, escolha Pix e depois "Pix Copia e Cola".</li>
          <li>Cole o código e confira o valor de ${fmt(p.total)}${pg.pixNome ? ` e o nome ${esc(pg.pixNome)}` : ''}.</li>
        </ol>
        <label class="campo"><span>Pix Copia e Cola</span><textarea class="pix-codigo" rows="3" readonly>${esc(codigo)}</textarea></label>
        <button type="button" class="btn-principal largo" data-copiar="${esc(codigo)}" data-aviso="Código Pix copiado">Copiar código Pix</button>
        <p class="pix-alternativa">Prefere digitar? Chave (${esc(TB.pixRotulos[pg.pixTipo] || 'Chave')}): <strong>${esc(pg.pixChave)}</strong>
          <button type="button" class="link" data-copiar="${esc(TB.pixChaveFormatada(pg))}" data-aviso="Chave Pix copiada">Copiar chave</button></p>
        <a class="btn-secundario largo" href="https://wa.me/${config.whatsapp}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">Enviar comprovante no WhatsApp</a>
      </section>`;
  }

  function renderAcompanhamento() {
    const p = ultimoPedido();
    const el = $('#acompanhamento');
    if (!p) { el.innerHTML = '<p>Nenhum pedido em andamento.</p>'; return; }
    const atual = ORDEM.indexOf(p.status);
    const msg = `Olá! Fiz o pedido ${TB.num(p.numero)} pelo site, em nome de ${p.cliente.nome}.`;
    el.innerHTML = `
      <p class="conf-numero">Pedido ${TB.num(p.numero)}</p>
      <p class="conf-sub">${p.entrega.tipo === 'entrega' ? `Entrega em ${esc(p.entrega.rua)}, ${esc(p.entrega.numero)}` : 'Retirada na loja'}. Total ${fmt(p.total)}.<br>Pagamento: ${esc(TB.textoPagamento(p.pagamento, p.total))}.</p>
      ${p.pagamento.forma === 'pix' && pixPronto() && !['concluido', 'cancelado'].includes(p.status) ? blocoPagarPix(p) : ''}
      ${p.status === 'cancelado'
        ? '<p class="cancelado">Este pedido foi cancelado pela loja. Fale com a gente pelo WhatsApp se tiver dúvida.</p>'
        : `<ol class="linha-tempo">${ETAPAS(p).map((e, n) => `
            <li class="${n < atual ? 'feito' : n === atual ? 'agora' : ''}">
              <strong>${e.nome}</strong>${n === atual ? `<span>${e.desc}</span>` : ''}
            </li>`).join('')}</ol>`}
      ${p.status === 'novo' || p.status === 'preparo' ? `<p class="previsao">Previsão: ${esc(config.turnos[p.turno].tempoEntrega)} a partir das ${new Date(p.criadoEm).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.</p>` : ''}
      <a class="btn-secundario largo" href="https://wa.me/${config.whatsapp}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">Falar com a loja no WhatsApp</a>
      <button type="button" class="btn-principal largo" data-fechar>Voltar ao cardápio</button>`;
  }

  function renderFaixa() {
    const p = ultimoPedido();
    const faixa = $('#faixaPedido');
    const ativo = p && !['concluido', 'cancelado'].includes(p.status);
    faixa.hidden = !ativo;
    if (ativo) {
      const nome = ETAPAS(p)[ORDEM.indexOf(p.status)].nome;
      faixa.innerHTML = `<span class="faixa-ponto" aria-hidden="true"></span><span>Pedido ${TB.num(p.numero)}: <strong>${nome}</strong></span><span class="faixa-link">Acompanhar</span>`;
    }
  }
  $('#faixaPedido').addEventListener('click', () => {
    etapa('acompanhar');
    renderAcompanhamento();
    dlgPedido.showModal();
  });

  TB.store.aoMudar(() => {
    renderFaixa();
    if (dlgPedido.open && !$('[data-etapa="acompanhar"]', dlgPedido).hidden) renderAcompanhamento();
  });

  // ---------- Informações da loja ----------
  function diasTexto(dias) {
    const d = [...dias].sort();
    if (d.length === 7) return 'todos os dias';
    if (!d.length) return 'sem dias definidos';
    const seguidos = d.every((x, n) => n === 0 || x === d[n - 1] + 1);
    if (seguidos && d.length > 2) return `de ${DIAS[d[0]]} a ${DIAS[d[d.length - 1]]}`;
    return d.map((x) => DIAS[x]).join(', ').replace(/, ([^,]*)$/, ' e $1');
  }
  const horarioTexto = (t) => `${diasTexto(t.dias)}, das ${hora(t.abre)} ${horario.asHora(t.fecha)}${horario.passaMeiaNoite(t) && t.fecha !== '00:00' ? ' da madrugada' : ''}`;

  const dlgInfo = $('#dlgInfo');
  function abrirInfo() {
    $('#infoCorpo').innerHTML = `
      <section class="info-bloco">
        <h3>Horários</h3>
        <p><strong>Hamburgueria</strong><br>${horarioTexto(config.turnos.hamburgueria)}</p>
        <p><strong>Almoço</strong><br>${horarioTexto(config.turnos.restaurante)}</p>
      </section>
      <section class="info-bloco">
        <h3>Taxa de entrega por bairro</h3>
        <ul class="info-lista">${config.bairros.map((b) => `<li><span>${esc(b.nome)}</span><span>${fmt(b.taxa)}</span></li>`).join('')}</ul>
        <p class="nota">Pedido mínimo de ${fmt(config.pedidoMinimo)}.</p>
      </section>
      <section class="info-bloco">
        <h3>Pagamento</h3>
        <p>${[config.pagamento.dinheiro && 'Dinheiro', config.pagamento.cartao && 'cartão de débito ou crédito', config.pagamento.pix && 'Pix'].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' e $1')}.</p>
      </section>
      <section class="info-bloco">
        <h3>Endereço</h3>
        <p>${esc(config.endereco)}</p>
        <a class="btn-secundario largo" href="https://wa.me/${config.whatsapp}" target="_blank" rel="noopener">Falar no WhatsApp</a>
      </section>`;
    dlgInfo.showModal();
  }

  function renderRodape() {
    $$('[data-horario]').forEach((el) => { el.textContent = horarioTexto(config.turnos[el.dataset.horario]); });
    $('[data-endereco]').textContent = config.endereco;
    $('[data-whats]').href = `https://wa.me/${config.whatsapp}`;
  }

  // ---------- Turno: pelo relógio ou pelo modo escolhido no painel ----------
  function aplicarTurno(turno) {
    estado.turno = turno;
    document.body.dataset.turno = turno;
    $('meta[name="theme-color"]').setAttribute('content', turno === 'restaurante' ? '#FFD000' : '#000000');
    renderCapa();
    renderCardapio();
    renderSacolas();
  }

  function conferir() {
    const vez = horario.daVez();
    if (vez !== estado.turno) {
      estado.sacolas[estado.turno] = [];
      salvarSacolas();
      dlgItem.open && dlgItem.close();
      dlgSacola.open && dlgSacola.close();
      if (dlgPedido.open && !$('[data-etapa="dados"]', dlgPedido).hidden) dlgPedido.close();
      aplicarTurno(vez);
    } else {
      renderCapa();
      renderSacolas();
      if (dlgItem.open) atualizarItem();
      if (dlgPedido.open && !$('[data-etapa="dados"]', dlgPedido).hidden) renderCheckout();
    }
  }

  TB.aoMudar('modo', conferir);
  TB.aoMudar('config', () => { config = TB.dados.config(); renderBairros(); renderRodape(); conferir(); });
  TB.aoMudar('cardapio', () => { cardapio = TB.dados.cardapio(); renderCardapio(); renderCapa(); });
  TB.aoMudar('grupos', () => { grupos = TB.dados.grupos(); });

  renderBairros();
  if (bairroSalvo && config.bairros[bairroSalvo]) form.bairro.value = bairroSalvo;
  renderRodape();
  aplicarTurno(estado.turno);
  renderFaixa();
  setInterval(conferir, 30_000);
})();
