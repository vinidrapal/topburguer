// Dados INICIAIS da Top Burguer 08.
// Depois do primeiro uso, cardápio, grupos de opções e horários são editados pelo
// painel (painel.html) e ficam salvos. Este arquivo só vale até lá, ou quando o
// painel usar "Restaurar dados de exemplo".
//
// Hamburgueria: cardápio real, copiado da loja no Olá Click em 27/11/2026.
// Almoço (restaurante): ainda é EXEMPLO.
window.TB = window.TB || {};

(function () {
  const iphone = (n) => ({ foto: `assets/burgers/img_${n}.jpg`, mini: `assets/burgers/mini/${n}.jpg` });
  const ola = (arq) => ({ foto: `assets/ola/${arq}.jpg`, mini: `assets/ola/${arq}.jpg` });

  // Grupos de opções usados pelos lanches da linha X e pelas batatas
  const X = ['molhos', 'molhos-extra', 'turbinar'];
  // Tops: também escolhem o ponto da carne
  const TOP = ['ponto', 'molhos', 'molhos-extra', 'turbinar'];

  TB.padrao = {
    // Aumente quando mudar o cardápio de exemplo de forma incompatível:
    // cardápios salvos com versão menor são substituídos por este.
    versao: 2,

    config: {
      nome: 'Top Burguer 08',
      whatsapp: '5521997368252',
      instagram: 'topburguer_08',
      endereco: 'R. Guaxupé, 1295, Vila Inhomirim, Piabetá, Magé',
      pedidoMinimo: 20,
      // Formas de pagamento aceitas. A chave Pix é cadastrada pelo painel.
      // pixTipo: 'celular' | 'cpf' | 'cnpj' | 'email' | 'aleatoria'
      pagamento: { dinheiro: true, cartao: true, pix: true, pixTipo: 'celular', pixChave: '', pixNome: '', pixCidade: 'Mage' },
      turnos: {
        // dias: 0 = domingo ... 6 = sábado
        restaurante: { nome: 'Restaurante', titulo: 'Almoço', abre: '11:00', fecha: '15:00', dias: [1, 2, 3, 4, 5, 6], tempoEntrega: '30 a 40 min' },
        hamburgueria: { nome: 'Hamburgueria', titulo: 'Hamburgueria', abre: '19:00', fecha: '23:59', dias: [0, 1, 2, 3, 4, 5, 6], tempoEntrega: '40 a 55 min' },
      },
      bairros: [
        { nome: 'Piabetá', taxa: 5 },
        { nome: 'Bairros vizinhos', taxa: 8 },
        { nome: 'Mais distantes', taxa: 12 },
      ],
    },

    // Grupos de opções compartilhados.
    // min: quantas o cliente PRECISA escolher (0 = opcional). max: quantas pode escolher.
    // rotulo: como aparece na comanda da cozinha.
    grupos: [
      { id: 'ponto', nome: 'Ponto da carne', rotulo: 'Ponto', min: 0, max: 1, opcoes: [
        { nome: 'Selada, mal passada', preco: 0 },
        { nome: 'Ao ponto, vermelhinha por dentro', preco: 0 },
        { nome: 'Bem passada', preco: 0 },
      ] },
      { id: 'molhos', nome: 'Escolha seus molhos', rotulo: 'Molho', min: 1, max: 3, opcoes: [
        { nome: 'Maionese artesanal', preco: 0 },
        { nome: 'Rosé', preco: 0 },
        { nome: 'Barbecue', preco: 0 },
      ] },
      { id: 'molhos-extra', nome: 'Quer mais molho?', rotulo: 'Molho extra', min: 0, max: 3, opcoes: [
        { nome: 'Maionese artesanal', preco: 1 },
        { nome: 'Rosé', preco: 1 },
        { nome: 'Barbecue', preco: 1 },
      ] },
      { id: 'turbinar', nome: 'Turbine seu lanche', rotulo: 'Turbinar', min: 0, max: 16, opcoes: [
        { nome: 'Carne 100 g', preco: 7 },
        { nome: 'Carne 180 g', preco: 12 },
        { nome: 'Bacon', preco: 4 },
        { nome: 'Queijo mussarela', preco: 2.9 },
        { nome: 'Queijo provolone', preco: 3.9 },
        { nome: 'Cheddar', preco: 2.9 },
        { nome: 'Creme de cheddar', preco: 4.9 },
        { nome: 'Catupiry', preco: 4.9 },
        { nome: 'Ovo', preco: 2 },
        { nome: 'Calabresa', preco: 2.9 },
        { nome: 'Farofa de bacon', preco: 4.9 },
        { nome: 'Geleia de pimenta', preco: 4.9 },
        { nome: 'Doritos', preco: 5 },
        { nome: 'Batata 120 g', preco: 3.9 },
        { nome: 'Nuggets, 6 unidades', preco: 9.9 },
        { nome: 'Anéis de cebola, 6 unidades', preco: 9.9 },
      ] },
      { id: 'top-1', nome: 'Escolha seu Top', rotulo: 'Top', min: 1, max: 1, opcoes:
        ['Top 1', 'Top 3', 'Top 4', 'Top 5', 'Top 6', 'Top 7', 'Top 8', 'Top 9'].map((nome) => ({ nome, preco: 0 })) },
      { id: 'top-2', nome: 'Escolha o segundo Top', rotulo: '2º Top', min: 1, max: 1, opcoes:
        ['Top 1', 'Top 3', 'Top 4', 'Top 5', 'Top 6', 'Top 7', 'Top 8', 'Top 9'].map((nome) => ({ nome, preco: 0 })) },
      { id: 'refri-lata', nome: 'Qual refrigerante?', rotulo: 'Refri', min: 1, max: 1, opcoes: [
        { nome: 'Guaraná Antarctica lata', preco: 0 },
        { nome: 'Coca-Cola lata', preco: 0 },
      ] },
    ],

    // status: 'disponivel' | 'esgotado' | 'oculto'
    // estilo da categoria: 'destaque' (fotos grandes) | 'lista' | 'compacto' (grade pequena, para bebidas)
    // tamanhos (opcional): o cliente escolhe um; o preço vem do tamanho
    cardapio: {
      hamburgueria: [
        { id: 'cat-combos', categoria: 'Combos', estilo: 'destaque', itens: [
          { id: 'combo-solteiro', nome: 'Combo Solteiro', desc: 'Um Top à sua escolha, batata e um refrigerante lata.', preco: 39.9,
            grupos: ['top-1', 'ponto', 'molhos', 'refri-lata', 'molhos-extra', 'turbinar'], ...ola('combo-solteiro') },
          { id: 'combo-casal', nome: 'Combo Casal', desc: 'Dois Tops à sua escolha, batata cheddar e bacon M e Guaraná Antarctica 1 L.', preco: 89.9,
            grupos: ['top-1', 'top-2', 'ponto', 'molhos', 'molhos-extra', 'turbinar'], ...ola('combo-casal') },
        ] },
        { id: 'cat-tops', categoria: 'Tops, carne de 180 g', estilo: 'destaque', itens: [
          { id: 'top-1', nome: 'Top 1', desc: 'Pão brioche, carne 180 g, bastante cheddar, bastante bacon, cebola caramelizada e alface americana.', preco: 29.9, grupos: TOP, ...iphone('3881') },
          { id: 'top-3', nome: 'Top 3', desc: 'Pão brioche, carne 180 g, bastante mussarela, bastante bacon, cebola caramelizada e alface americana.', preco: 29.9, grupos: TOP, ...iphone('3909') },
          { id: 'top-4', nome: 'Top 4', desc: 'Pão brioche, carne 180 g, bastante provolone, bastante bacon, cebola caramelizada e alface americana.', preco: 31.9, grupos: TOP, ...iphone('3907') },
          { id: 'top-5', nome: 'Top 5', desc: 'Pão brioche, carne 180 g, quatro queijos, bastante bacon, cebola caramelizada e alface americana.', preco: 32.9, grupos: TOP, ...iphone('3911') },
          { id: 'top-6', nome: 'Top 6', desc: 'Pão brioche, carne 180 g, bastante cheddar, geleia de pimenta, Doritos e bacon.', preco: 32.9, grupos: TOP, ...iphone('3925') },
          { id: 'top-7', nome: 'Top 7', desc: 'Pão brioche, carne 180 g, bastante catupiry e farofa de bacon.', preco: 32.9, grupos: TOP, ...iphone('3908') },
          { id: 'top-8', nome: 'Top 8', desc: 'Pão brioche, carne 180 g, cheddar, medalhão de bacon com queijo e maionese de bacon.', preco: 36.9, grupos: X, ...iphone('3933') },
          { id: 'top-9', nome: 'Top 9', desc: 'Pão brioche, carne 180 g, provolone, doce de leite e farofa de bacon.', preco: 36.9, grupos: X, ...iphone('3898') },
        ] },
        { id: 'cat-classicos', categoria: 'Clássicos, carne de 100 g', estilo: 'lista', itens: [
          { id: 'x-hamburguer', nome: 'Hambúrguer', desc: 'Pão brioche, carne 100 g, cebola caramelizada e alface americana.', preco: 11.9, grupos: X, ...ola('hamburguer') },
          { id: 'x-burguer', nome: 'X-Burguer', desc: 'Pão brioche, carne 100 g, cheddar e mussarela, cebola caramelizada e alface americana.', preco: 14.9, grupos: X, ...iphone('3861') },
          { id: 'x-egg-burguer', nome: 'Egg X-Burguer', desc: 'Pão brioche, carne 100 g, cheddar e mussarela, ovo, cebola caramelizada e alface americana.', preco: 16.9, grupos: X, ...ola('egg-x-burguer') },
          { id: 'x-bacon', nome: 'X-Bacon', desc: 'Pão brioche, carne 100 g, cheddar e mussarela, bastante bacon, cebola caramelizada e alface americana.', preco: 20.9, grupos: X, ...ola('x-bacon') },
          { id: 'x-egg-bacon', nome: 'Egg X-Bacon', desc: 'Pão brioche, carne 100 g, cheddar e mussarela, bastante bacon, ovo, cebola caramelizada e alface americana.', preco: 22.9, grupos: X, ...ola('egg-x-bacon') },
          { id: 'x-calabresa', nome: 'X-Calabresa', desc: 'Pão brioche, carne 100 g, cheddar e mussarela, bastante calabresa, cebola caramelizada e alface americana.', preco: 20.9, grupos: X, ...ola('x-calabresa') },
          { id: 'x-egg-calabresa', nome: 'Egg X-Calabresa', desc: 'Pão brioche, carne 100 g, cheddar e mussarela, bastante calabresa, ovo, cebola caramelizada e alface americana.', preco: 22.9, grupos: X, ...ola('egg-x-calabresa') },
          { id: 'x-tudo', nome: 'X-Tudo', desc: 'Pão brioche, carne 100 g, cheddar e mussarela, calabresa, bacon, ovo, cebola caramelizada e alface americana.', preco: 20.9, grupos: X, ...iphone('3886') },
          { id: 'x-duplo', nome: 'X-Duplo', desc: 'Pão brioche, 2 carnes de 100 g, cheddar e mussarela, bacon, calabresa, 2 ovos, cebola caramelizada e alface americana.', preco: 31.9, grupos: X, ...ola('x-duplo') },
          { id: 'x-triplo', nome: 'X-Triplo', desc: 'Pão brioche, 3 carnes de 100 g, cheddar e mussarela, bacon, calabresa, 3 ovos, cebola caramelizada e alface americana.', preco: 35.9, grupos: X, ...ola('x-triplo') },
        ] },
        { id: 'cat-batatas', categoria: 'Batatas', estilo: 'lista', itens: [
          { id: 'bt-simples', nome: 'Batata simples', desc: 'Batata frita sequinha.', grupos: ['molhos', 'molhos-extra'], ...ola('batata-p-simples'),
            tamanhos: [{ nome: 'P', preco: 9.9 }, { nome: 'M', preco: 14.9 }, { nome: 'G', preco: 19.9 }] },
          { id: 'bt-queijo', nome: 'Batata com queijo', desc: 'Batata frita coberta de queijo.', grupos: ['molhos', 'molhos-extra'], ...ola('batata-m-com-queijo'),
            tamanhos: [{ nome: 'P', preco: 12.9 }, { nome: 'M', preco: 17.9 }, { nome: 'G', preco: 29.9 }] },
          { id: 'bt-maluca', nome: 'Batata maluca', desc: 'Batata, bacon, calabresa, mussarela e cheddar.', grupos: ['molhos', 'molhos-extra'], ...ola('batata-m-maluca'),
            tamanhos: [{ nome: 'P', preco: 14.9 }, { nome: 'M', preco: 24.9 }, { nome: 'G', preco: 39.9 }] },
          { id: 'bt-catupiry', nome: 'Batata com catupiry e farofa de bacon', desc: 'Batata, catupiry e farofa de bacon.', grupos: ['molhos', 'molhos-extra'], ...ola('batata-m-catupiry-e-farofa-de-bacon'),
            tamanhos: [{ nome: 'P', preco: 14.9 }, { nome: 'M', preco: 24.9 }, { nome: 'G', preco: 39.9 }] },
          { id: 'bt-cheddar', nome: 'Batata com cheddar e farofa de bacon', desc: 'Batata, creme de cheddar e farofa de bacon.', grupos: ['molhos', 'molhos-extra'], ...ola('batata-m-cheddar-e-farofa-de-bacon'),
            tamanhos: [{ nome: 'P', preco: 14.9 }, { nome: 'M', preco: 24.9 }, { nome: 'G', preco: 39.9 }] },
        ] },
        { id: 'cat-porcoes', categoria: 'Porções', estilo: 'lista', itens: [
          { id: 'po-nugget', nome: 'Nuggets', desc: 'Nuggets de frango crocantes.', grupos: ['molhos', 'molhos-extra'], ...ola('nugget-10-und'),
            tamanhos: [{ nome: '10 unidades', preco: 14.9 }, { nome: '20 unidades', preco: 29.9 }] },
          { id: 'po-aneis', nome: 'Anéis de cebola', desc: 'Anéis de cebola empanados.', grupos: ['molhos', 'molhos-extra'], ...ola('aneis-de-cebola-10-und'),
            tamanhos: [{ nome: '10 unidades', preco: 14.9 }, { nome: '20 unidades', preco: 29.9 }] },
        ] },
        { id: 'cat-bebidas', categoria: 'Bebidas', estilo: 'compacto', itens: [
          { id: 'bb-guarana-lata', nome: 'Guaraná Antarctica lata', desc: '350 ml', preco: 6.9, ...ola('antarctica-lata') },
          { id: 'bb-coca-lata', nome: 'Coca-Cola lata', desc: '350 ml', preco: 6.9, ...ola('coca-lata') },
          { id: 'bb-coca-zero-lata', nome: 'Coca-Cola Zero lata', desc: '350 ml', preco: 6.9, ...ola('coca-zero-lata') },
          { id: 'bb-guaraviton', nome: 'Guaraviton', desc: '500 ml', preco: 6.9, ...ola('guaraviton') },
          { id: 'bb-h2o', nome: 'H2OH! Limoneto', desc: '500 ml', preco: 6.9, ...ola('h2o-limoneto-500ml') },
          { id: 'bb-guarana-1l', nome: 'Guaraná Antarctica 1 L', desc: '', preco: 7.9, ...ola('antarctica-1l') },
          { id: 'bb-coca-15', nome: 'Coca-Cola 1,5 L', desc: '', preco: 12.9, ...ola('coca-1-5l') },
          { id: 'bb-coca-zero-15', nome: 'Coca-Cola Zero 1,5 L', desc: '', preco: 12.9, ...ola('coca-zero-1-5l') },
          { id: 'bb-guaravita', nome: 'Guaravita', desc: 'Copo', preco: 2.9, ...ola('guaravita') },
          { id: 'bb-agua-gas', nome: 'Água com gás', desc: '', preco: 3 },
          { id: 'bb-agua', nome: 'Água sem gás', desc: '', preco: 2 },
        ] },
      ],

      // EXEMPLO: troque pelo cardápio real do almoço no painel
      restaurante: [
        { id: 'cat-pd', categoria: 'Prato do dia', estilo: 'destaque', itens: [
          { id: 'pd-seg', dias: [1], nome: 'Bife acebolado', desc: 'Arroz, feijão, fritas e salada.', preco: 24 },
          { id: 'pd-ter', dias: [2], nome: 'Frango à parmegiana', desc: 'Arroz, purê de batata e salada.', preco: 26 },
          { id: 'pd-qua', dias: [3], nome: 'Feijoada', desc: 'Arroz, couve, farofa, laranja e torresmo.', preco: 28 },
          { id: 'pd-qui', dias: [4], nome: 'Strogonoff de frango', desc: 'Arroz, batata palha e salada.', preco: 25 },
          { id: 'pd-sex', dias: [5], nome: 'Peixe frito', desc: 'Arroz, feijão, pirão e salada.', preco: 27 },
          { id: 'pd-sab', dias: [6], nome: 'Feijoada completa', desc: 'Arroz, couve, farofa, laranja e torresmo.', preco: 32 },
        ] },
        { id: 'cat-exec', categoria: 'Executivos', estilo: 'lista', itens: [
          { id: 'ex-frango', nome: 'Filé de frango grelhado', desc: 'Arroz, feijão, fritas e salada.', preco: 23,
            adicionais: [{ nome: 'Ovo frito', preco: 2.5 }, { nome: 'Troca fritas por purê', preco: 0 }] },
          { id: 'ex-bife', nome: 'Contrafilé na chapa', desc: 'Arroz, feijão, fritas e salada.', preco: 29,
            adicionais: [{ nome: 'Ovo frito', preco: 2.5 }, { nome: 'Cebola na chapa', preco: 2 }] },
          { id: 'ex-calabresa', nome: 'Calabresa acebolada', desc: 'Arroz, feijão, farofa e salada.', preco: 22 },
          { id: 'ex-omelete', nome: 'Omelete de queijo', desc: 'Arroz, feijão e salada.', preco: 19 },
        ] },
        { id: 'cat-marmitas', categoria: 'Marmitas', estilo: 'lista', itens: [
          { id: 'mm', nome: 'Marmita', desc: 'Arroz, feijão, carne do dia e salada.',
            tamanhos: [{ nome: 'Pequena', preco: 17 }, { nome: 'Grande', preco: 23 }] },
        ] },
        { id: 'cat-rbebidas', categoria: 'Bebidas', estilo: 'compacto', itens: [
          { id: 'rb-suco', nome: 'Suco natural 500 ml', desc: 'Laranja, limão, maracujá ou abacaxi com hortelã.', preco: 8 },
          { id: 'rb-guarana', nome: 'Guaraná Antarctica lata', desc: '350 ml', preco: 6.9, ...ola('antarctica-lata') },
          { id: 'rb-coca', nome: 'Coca-Cola lata', desc: '350 ml', preco: 6.9, ...ola('coca-lata') },
          { id: 'rb-agua', nome: 'Água sem gás', desc: '', preco: 2 },
        ] },
        { id: 'cat-sobremesas', categoria: 'Sobremesas', estilo: 'lista', itens: [
          { id: 'rs-pudim', nome: 'Pudim de leite', desc: 'Fatia.', preco: 7 },
          { id: 'rs-mousse', nome: 'Mousse de maracujá', desc: 'Pote 200 ml.', preco: 7 },
        ] },
      ],
    },

    // Fotos que o painel oferece para escolher
    fotos: [
      ...['3861', '3869', '3871', '3875', '3881', '3882', '3886', '3898', '3902', '3906', '3907', '3908', '3909', '3911', '3916', '3925', '3933'].map(iphone),
      ...['hamburguer', 'egg-x-burguer', 'x-bacon', 'egg-x-bacon', 'x-calabresa', 'egg-x-calabresa', 'x-duplo', 'x-triplo',
        'combo-solteiro', 'combo-casal', 'batata-p-simples', 'batata-m-simples', 'batata-g-simples', 'batata-p-com-queijo', 'batata-m-com-queijo',
        'batata-p-maluca', 'batata-m-maluca', 'batata-g-maluca', 'batata-m-catupiry-e-farofa-de-bacon', 'batata-m-cheddar-e-farofa-de-bacon',
        'nugget-10-und', 'nugget-20-und', 'aneis-de-cebola-10-und', 'aneis-de-cebola-20-und',
        'antarctica-lata', 'coca-lata', 'coca-zero-lata', 'guaraviton', 'h2o-limoneto-500ml', 'antarctica-1l', 'coca-1-5l', 'coca-zero-1-5l', 'guaravita'].map(ola),
    ],
  };
})();
