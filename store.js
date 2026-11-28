// Camada de dados da Top Burguer 08.
//
// Com servidor (TB.SUPABASE em js/config.js): cardápio, opções, horários e modo
// ficam na tabela tb_loja; pedidos em tb_pedidos. Os dados são carregados uma vez
// (TB.iniciar) e mantidos numa memória local, atualizada em tempo real.
// Sem servidor: tudo fica no navegador (localStorage), útil para testes.
window.TB = window.TB || {};

(function () {
  const CHAVES = { pedidos: 'tb_pedidos', cardapio: 'tb_cardapio', grupos: 'tb_grupos', config: 'tb_config', modo: 'tb_modo' };
  const TOPICOS_LOJA = ['cardapio', 'grupos', 'config', 'modo'];
  const TOPICO_POR_CHAVE = Object.fromEntries(Object.entries(CHAVES).map(([t, k]) => [k, t]));
  const canal = 'BroadcastChannel' in window ? new BroadcastChannel('tb_dados') : null;
  const ouvintes = { pedidos: [], cardapio: [], grupos: [], config: [], modo: [], erro: [] };
  const clone = (x) => JSON.parse(JSON.stringify(x));

  // Cliente do Supabase (ou null quando roda só no navegador)
  TB.nuvem = TB.SUPABASE && window.supabase
    ? window.supabase.createClient(TB.SUPABASE.url, TB.SUPABASE.chave, { auth: { persistSession: true } })
    : null;

  // Memória dos dados da loja quando há servidor
  const memoria = {};

  function ler(topico, padrao) {
    if (TB.nuvem && TOPICOS_LOJA.includes(topico)) return topico in memoria ? clone(memoria[topico]) : padrao;
    try {
      const v = localStorage.getItem(CHAVES[topico]);
      return v == null ? padrao : JSON.parse(v);
    } catch { return padrao; }
  }

  function gravar(topico, valor) {
    if (TB.nuvem && TOPICOS_LOJA.includes(topico)) {
      memoria[topico] = clone(valor);
      avisar(topico);
      TB.nuvem.from('tb_loja')
        .upsert({ chave: topico, dados: valor, atualizado_em: new Date().toISOString() })
        .then(({ error }) => { if (error) falhou(`Não foi possível salvar no servidor (${error.message}).`); });
      return;
    }
    try {
      localStorage.setItem(CHAVES[topico], JSON.stringify(valor));
    } catch (e) {
      throw new Error('Não há mais espaço para salvar. Use fotos menores ou remova fotos que não usa.');
    }
    canal && canal.postMessage(topico);
    avisar(topico);
  }

  function avisar(topico) { ouvintes[topico].forEach((fn) => fn()); }
  function falhou(msg) { console.error(msg); ouvintes.erro.forEach((fn) => fn(msg)); }
  window.addEventListener('storage', (e) => { const t = TOPICO_POR_CHAVE[e.key]; if (t) avisar(t); });
  canal && canal.addEventListener('message', (e) => ouvintes[e.data] && avisar(e.data));

  TB.aoMudar = (topico, fn) => ouvintes[topico].push(fn);
  TB.aoErro = (fn) => ouvintes.erro.push(fn);
  TB.clone = clone;
  TB.novoId = (p = 'it') => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

  // ---------- Cardápio, configuração e modo ----------
  function normalizarCardapio(c) {
    for (const turno of Object.keys(c)) for (const cat of c[turno]) {
      cat.id = cat.id || TB.novoId('cat');
      cat.estilo = cat.estilo || 'lista';
      for (const i of cat.itens) {
        i.adicionais = i.adicionais || [];
        i.grupos = i.grupos || [];
        i.status = i.status || 'disponivel';
        if (i.tamanhos && !i.tamanhos.length) delete i.tamanhos;
        // com tamanhos, o preço "a partir de" é o do menor tamanho
        if (i.tamanhos) i.preco = Math.min(...i.tamanhos.map((t) => t.preco));
        i.preco = i.preco || 0;
      }
    }
    return c;
  }

  // Dados salvos com versão antiga do cardápio de exemplo são ignorados
  function lerVersionado(topico, padrao) {
    const v = ler(topico, null);
    if (v && v.versao === TB.padrao.versao && v.dados) return v.dados;
    return clone(padrao);
  }
  const gravarVersionado = (topico, dados) => gravar(topico, { versao: TB.padrao.versao, dados });

  TB.dados = {
    cardapio() { return normalizarCardapio(lerVersionado('cardapio', TB.padrao.cardapio)); },
    salvarCardapio(c) { gravarVersionado('cardapio', c); },
    grupos() { return lerVersionado('grupos', TB.padrao.grupos); },
    salvarGrupos(g) { gravarVersionado('grupos', g); },
    config() {
      const salvo = ler('config', null);
      // campos novos do padrão entram em configurações salvas antes deles
      const c = { ...clone(TB.padrao.config), ...(salvo || {}) };
      // garante campos novos em configurações salvas antes
      for (const [k, t] of Object.entries(TB.padrao.config.turnos)) c.turnos[k] = { ...clone(t), ...c.turnos[k] };
      c.pagamento = { ...clone(TB.padrao.config.pagamento), ...(salvo?.pagamento || {}) };
      return c;
    },
    salvarConfig(c) { gravar('config', c); },
    // 'automatico' | 'restaurante' | 'hamburgueria' | 'fechado'
    modo() { return ler('modo', 'automatico'); },
    definirModo(m) { gravar('modo', m); },
    restaurarExemplo() {
      const topicos = ['cardapio', 'grupos', 'config'];
      if (TB.nuvem) {
        topicos.forEach((t) => { delete memoria[t]; avisar(t); });
        TB.nuvem.from('tb_loja').delete().in('chave', topicos)
          .then(({ error }) => { if (error) falhou(`Não foi possível restaurar no servidor (${error.message}).`); });
        return;
      }
      topicos.forEach((t) => localStorage.removeItem(CHAVES[t]));
      topicos.forEach((t) => { canal && canal.postMessage(t); avisar(t); });
    },
  };

  // Grupos de opções que valem para um item, na ordem do item.
  // Os "adicionais" próprios do item viram um grupo opcional no fim.
  TB.gruposDoItem = function (item, grupos = TB.dados.grupos()) {
    const lista = (item.grupos || []).map((id) => grupos.find((g) => g.id === id)).filter(Boolean);
    if (item.adicionais && item.adicionais.length) {
      lista.push({ id: '_proprios', nome: 'Adicionais', rotulo: '+', min: 0, max: item.adicionais.length, opcoes: item.adicionais });
    }
    return lista;
  };

  // Texto da regra de um grupo, do ponto de vista do cliente
  TB.regraGrupo = function (g) {
    const n = g.opcoes.length;
    const max = Math.min(g.max || n, n);
    if (g.min > 0 && g.min === max) return g.min === 1 ? 'Escolha 1' : `Escolha ${g.min}`;
    if (g.min > 0) return `Escolha de ${g.min} a ${max}`;
    return max === 1 ? 'Opcional, escolha até 1' : max >= n ? 'Opcional' : `Opcional, até ${max}`;
  };

  // ---------- Horário ----------
  // Com ?simular=HH:MM no link, finge que é esse horário (só para testes).
  // Só vale no computador de testes, nunca no site publicado
  const local = /^(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+)$/.test(location.hostname);
  const simular = local ? new URLSearchParams(location.search).get('simular') : null;
  const min = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
  const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

  TB.horario = {
    DIAS,
    agora() {
      const d = new Date();
      if (simular && /^\d{1,2}:\d{2}$/.test(simular)) {
        const [h, m] = simular.split(':').map(Number);
        d.setHours(h, m, 0, 0);
      }
      return d;
    },
    hora: (hhmm) => hhmm === '00:00' ? 'meia-noite'
      : hhmm.endsWith(':00') ? hhmm.slice(0, 2).replace(/^0/, '') + 'h' : hhmm.replace(':', 'h').replace(/^0(?=\d)/, ''),
    // "às 23h", "à 1h", "à meia-noite", "à 0h30"
    asHora: (hhmm) => (hhmm.startsWith('01') || hhmm.startsWith('00') ? 'à ' : 'às ') + TB.horario.hora(hhmm),

    // Fecha depois da meia-noite? (ex.: abre 19:00, fecha 01:00 do dia seguinte)
    passaMeiaNoite: (t) => min(t.fecha) <= min(t.abre),

    // Turno aberto pelo relógio, sem considerar o modo manual.
    // Os "dias" são os dias em que o turno ABRE: a madrugada de sábado
    // pertence à noite de sexta.
    pelaHora(d = TB.horario.agora(), config = TB.dados.config()) {
      const n = d.getHours() * 60 + d.getMinutes();
      const hoje = d.getDay();
      const ontem = (hoje + 6) % 7;
      for (const [k, t] of Object.entries(config.turnos)) {
        const abre = min(t.abre), fecha = min(t.fecha);
        if (fecha > abre) {
          if (t.dias.includes(hoje) && n >= abre && n < fecha) return k;
        } else {
          if (t.dias.includes(hoje) && n >= abre) return k;          // antes da meia-noite
          if (t.dias.includes(ontem) && n < fecha) return k;         // madrugada do dia seguinte
        }
      }
      return null;
    },

    // Intervalos da semana em minutos (0 = domingo 00:00), para checar sobreposição
    intervalos(t) {
      const abre = min(t.abre);
      const dur = ((min(t.fecha) - abre + 1440) % 1440) || 1440;
      return t.dias.map((dia) => [dia * 1440 + abre, dia * 1440 + abre + dur]);
    },

    // Turno que está aceitando pedidos agora (considera o modo do painel)
    aberto(d = TB.horario.agora()) {
      const modo = TB.dados.modo();
      if (modo === 'fechado') return null;
      if (modo === 'restaurante' || modo === 'hamburgueria') return modo;
      return TB.horario.pelaHora(d);
    },

    // Próxima abertura pelo relógio: { turno, abre, quando }
    proxima(d = TB.horario.agora(), config = TB.dados.config()) {
      const agoraMin = d.getHours() * 60 + d.getMinutes();
      let melhor = null;
      for (let k = 0; k < 8; k++) {
        const dia = (d.getDay() + k) % 7;
        for (const [turno, t] of Object.entries(config.turnos)) {
          if (!t.dias.includes(dia)) continue;
          const em = min(t.abre) + k * 1440;
          if (em > agoraMin && (!melhor || em < melhor.em)) {
            melhor = { turno, em, abre: t.abre, quando: k === 0 ? 'hoje' : k === 1 ? 'amanhã' : DIAS[dia] };
          }
        }
      }
      return melhor;
    },

    // Turno cujo cardápio a página mostra: o aberto, ou o próximo a abrir
    daVez(d = TB.horario.agora()) {
      const modo = TB.dados.modo();
      if (modo === 'restaurante' || modo === 'hamburgueria') return modo;
      return TB.horario.aberto(d) || TB.horario.proxima(d)?.turno || 'hamburgueria';
    },
  };

  // ---------- Pedidos ----------
  // Dia de movimento da loja (AAAA-MM-DD). Pedidos antes das 5h da manhã contam
  // no dia anterior: o pedido da 0h40 de sábado é do movimento de sexta.
  TB.VIRADA_DO_DIA = 5;
  const hojeISO = (d = new Date()) => new Date(d.getTime() - TB.VIRADA_DO_DIA * 3600000).toLocaleDateString('sv-SE');

  // --- Pedidos com servidor ---
  // Painel (administrador): todos os pedidos dos últimos 90 dias, em tempo real.
  // Cliente: só os próprios pedidos, guardados no aparelho; a situação vem do servidor.
  let pedidosNuvem = [];
  let ehPainel = false;
  const MEUS = 'tb_meus_pedidos';

  // linha da tabela -> formato usado pelo site
  const doBanco = (r) => ({
    id: r.id, numero: r.numero, dia: r.dia, criadoEm: r.criado_em, status: r.status, impresso: r.impresso,
    turno: r.turno, cliente: r.cliente, entrega: r.entrega, pagamento: r.pagamento, itens: r.itens, obs: r.obs,
    subtotal: Number(r.subtotal), taxa: Number(r.taxa), total: Number(r.total),
  });
  const meusPedidos = () => { try { return JSON.parse(localStorage.getItem(MEUS)) || []; } catch { return []; } };
  const guardarMeus = (l) => localStorage.setItem(MEUS, JSON.stringify(l.slice(-20)));

  async function atualizarMeusPedidos() {
    const lista = meusPedidos();
    const ativos = lista.filter((p) => !['concluido', 'cancelado'].includes(p.status) && hojeISO(new Date(p.criadoEm)) === hojeISO());
    if (!ativos.length) return;
    let mudou = false;
    for (const p of ativos) {
      const { data, error } = await TB.nuvem.rpc('tb_acompanhar', { p_id: p.id });
      if (error || !data || !data[0]) continue;
      if (data[0].status !== p.status || data[0].numero !== p.numero) {
        Object.assign(p, { status: data[0].status, numero: data[0].numero });
        mudou = true;
      }
    }
    if (mudou) { guardarMeus(lista); avisar('pedidos'); }
  }

  TB.store = {
    listar() {
      if (!TB.nuvem) return ler('pedidos', []);
      return clone(ehPainel ? pedidosNuvem : meusPedidos());
    },

    // Cria o pedido. Com servidor é assíncrono: use `await TB.store.criar(...)`.
    async criar(pedido) {
      if (!TB.nuvem) {
        const lista = ler('pedidos', []);
        const hoje = hojeISO();
        pedido.numero = lista.filter((p) => hojeISO(new Date(p.criadoEm)) === hoje).reduce((m, p) => Math.max(m, p.numero), 0) + 1;
        pedido.id = TB.novoId('pd');
        pedido.criadoEm = new Date().toISOString();
        pedido.status = 'novo';
        pedido.impresso = false;
        lista.push(pedido);
        gravar('pedidos', lista);
        return pedido;
      }
      const id = crypto.randomUUID();
      const { error } = await TB.nuvem.from('tb_pedidos').insert({
        id, turno: pedido.turno, cliente: pedido.cliente, entrega: pedido.entrega, pagamento: pedido.pagamento,
        itens: pedido.itens, obs: pedido.obs || '', subtotal: pedido.subtotal, taxa: pedido.taxa, total: pedido.total,
      });
      if (error) throw new Error('Não conseguimos enviar o pedido. Confira sua internet e tente de novo.');
      const { data } = await TB.nuvem.rpc('tb_acompanhar', { p_id: id });
      const criado = { ...pedido, id, numero: data?.[0]?.numero ?? 0, status: 'novo', impresso: false, criadoEm: data?.[0]?.criado_em || new Date().toISOString() };
      guardarMeus([...meusPedidos(), criado]);
      avisar('pedidos');
      return criado;
    },

    atualizar(id, campos) {
      if (!TB.nuvem) {
        const lista = ler('pedidos', []);
        const p = lista.find((x) => x.id === id);
        if (!p) return;
        Object.assign(p, campos);
        gravar('pedidos', lista);
        return;
      }
      const p = pedidosNuvem.find((x) => x.id === id);
      if (p) { Object.assign(p, campos); avisar('pedidos'); }
      TB.nuvem.from('tb_pedidos').update(campos).eq('id', id)
        .then(({ error }) => { if (error) falhou(`Não foi possível atualizar o pedido (${error.message}).`); });
    },
    aoMudar: (fn) => TB.aoMudar('pedidos', fn),
    hojeISO,
  };

  // ---------- Inicialização ----------
  // Carrega os dados do servidor. No painel, também os pedidos (exige login de administrador).
  TB.iniciar = async function ({ painel = false } = {}) {
    if (!TB.nuvem) return;
    ehPainel = painel;

    const { data, error } = await TB.nuvem.from('tb_loja').select('chave, dados');
    if (error) throw new Error('Não foi possível carregar o cardápio. Confira sua internet e recarregue a página.');
    for (const r of data) memoria[r.chave] = r.dados;

    // mudanças feitas no painel chegam na hora para quem está com a página aberta
    TB.nuvem.channel('loja')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tb_loja' }, (m) => {
        const chave = m.new?.chave || m.old?.chave;
        if (!TOPICOS_LOJA.includes(chave)) return;
        if (m.eventType === 'DELETE') delete memoria[chave];
        else memoria[chave] = m.new.dados;
        avisar(chave);
      })
      .subscribe();

    if (painel) {
      const desde = new Date(Date.now() - 90 * 86400000).toLocaleDateString('sv-SE');
      const r = await TB.nuvem.from('tb_pedidos').select('*').gte('dia', desde).order('criado_em');
      if (r.error) throw new Error(`Não foi possível carregar os pedidos (${r.error.message}).`);
      pedidosNuvem = r.data.map(doBanco);
      TB.nuvem.channel('pedidos')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'tb_pedidos' }, (m) => {
          if (m.eventType === 'DELETE') pedidosNuvem = pedidosNuvem.filter((p) => p.id !== m.old.id);
          else {
            const novo = doBanco(m.new);
            const i = pedidosNuvem.findIndex((p) => p.id === novo.id);
            if (i >= 0) pedidosNuvem[i] = novo; else pedidosNuvem.push(novo);
          }
          avisar('pedidos');
        })
        .subscribe();
    } else {
      // cliente: confere a situação dos próprios pedidos a cada 15 s
      atualizarMeusPedidos();
      setInterval(atualizarMeusPedidos, 15000);
    }
  };

  // ---------- Formatação ----------
  TB.fmt = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  TB.num = (n) => String(n).padStart(3, '0');
  TB.esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  TB.formasPagamento = { dinheiro: 'Dinheiro', cartao: 'Cartão', pix: 'Pix' };

  // Pagamento por extenso, para a cozinha, a comanda e o cliente
  TB.textoPagamento = function (pg, total) {
    if (pg.forma === 'dinheiro') {
      if (pg.trocoPara) return `Dinheiro, troco para ${TB.fmt(pg.trocoPara)} (devolver ${TB.fmt(pg.trocoPara - total)})`;
      return 'Dinheiro, sem troco';
    }
    if (pg.forma === 'cartao') return 'Cartão, levar a maquininha';
    return 'Pix';
  };

  // ---------- Pix ----------
  // Chave no formato que o Banco Central espera, a partir do que o admin digitou
  TB.pixChaveFormatada = function (pg) {
    const k = String(pg.pixChave || '').trim();
    if (pg.pixTipo === 'celular') {
      const d = k.replace(/\D/g, '');
      return '+' + (d.startsWith('55') && d.length > 11 ? d : '55' + d);
    }
    if (pg.pixTipo === 'cpf' || pg.pixTipo === 'cnpj') return k.replace(/\D/g, '');
    if (pg.pixTipo === 'email') return k.toLowerCase();
    return k;
  };

  // "Pix Copia e Cola" (BR Code estático) com o valor do pedido
  TB.pixCopiaECola = function (pg, valor, identificador) {
    const limpar = (s, max) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^A-Za-z0-9 ]/g, '').trim().toUpperCase().slice(0, max);
    const campo = (id, v) => id + String(v.length).padStart(2, '0') + v;
    const conta = campo('00', 'br.gov.bcb.pix') + campo('01', TB.pixChaveFormatada(pg));
    const txid = (String(identificador || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 25)) || '***';
    let s = campo('00', '01')
      + campo('26', conta)
      + campo('52', '0000')
      + campo('53', '986')
      + (valor > 0 ? campo('54', valor.toFixed(2)) : '')
      + campo('58', 'BR')
      + campo('59', limpar(pg.pixNome, 25) || 'TOP BURGUER 08')
      + campo('60', limpar(pg.pixCidade, 15) || 'MAGE')
      + campo('62', campo('05', txid))
      + '6304';
    // CRC16-CCITT (polinômio 0x1021, início 0xFFFF)
    let crc = 0xFFFF;
    for (let i = 0; i < s.length; i++) {
      crc ^= s.charCodeAt(i) << 8;
      for (let b = 0; b < 8; b++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF;
    }
    return s + crc.toString(16).toUpperCase().padStart(4, '0');
  };

  TB.pixRotulos = { celular: 'Celular', cpf: 'CPF', cnpj: 'CNPJ', email: 'E-mail', aleatoria: 'Chave aleatória' };

  // ---------- Comanda para impressora térmica de 80 mm ----------
  TB.comanda = function (p) {
    const esc = TB.esc;
    const data = new Date(p.criadoEm);
    const itens = p.itens.map((i) => `
      <div class="c-item">
        <div class="c-linha"><strong>${i.qtd}x ${esc(i.nome)}</strong><span>${TB.fmt(i.total)}</span></div>
        ${i.adicionais.map((a) => `<div class="c-sub">+ ${esc(a.nome)}</div>`).join('')}
        ${i.obs ? `<div class="c-obs">Obs: ${esc(i.obs)}</div>` : ''}
      </div>`).join('');

    const e = p.entrega;
    const entrega = e.tipo === 'entrega'
      ? `<div class="c-bloco"><strong>ENTREGA</strong><br>${esc(e.rua)}, ${esc(e.numero)}${e.complemento ? ' - ' + esc(e.complemento) : ''}<br>${esc(e.bairro)}${e.referencia ? '<br>Ref: ' + esc(e.referencia) : ''}</div>`
      : `<div class="c-bloco"><strong>RETIRADA NO BALCÃO</strong></div>`;

    const pagamento = TB.textoPagamento(p.pagamento, p.total);

    return `
      <div class="comanda">
        <div class="c-centro c-marca">TOP BURGUER 08</div>
        <div class="c-centro">${p.turno === 'restaurante' ? 'Restaurante' : 'Hamburgueria'}</div>
        <div class="c-sep"></div>
        <div class="c-centro c-numero">PEDIDO ${TB.num(p.numero)}</div>
        <div class="c-centro">${data.toLocaleDateString('pt-BR')} ${data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</div>
        <div class="c-sep"></div>
        <div class="c-bloco"><strong>${esc(p.cliente.nome)}</strong><br>${esc(p.cliente.telefone)}</div>
        ${entrega}
        <div class="c-sep"></div>
        ${itens}
        <div class="c-sep"></div>
        <div class="c-linha"><span>Subtotal</span><span>${TB.fmt(p.subtotal)}</span></div>
        ${e.tipo === 'entrega' ? `<div class="c-linha"><span>Entrega</span><span>${TB.fmt(p.taxa)}</span></div>` : ''}
        <div class="c-linha c-total"><span>TOTAL</span><span>${TB.fmt(p.total)}</span></div>
        <div class="c-bloco">Pagamento: ${esc(pagamento)}</div>
        ${p.obs ? `<div class="c-sep"></div><div class="c-obs">Obs. do pedido: ${esc(p.obs)}</div>` : ''}
        <div class="c-sep"></div>
        <div class="c-centro">Pedido feito pelo link</div>
      </div>`;
  };
})();
