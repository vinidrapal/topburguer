// Carrega cardápio e horários do servidor e só então monta a página do cliente.
(async function () {
  try {
    await TB.iniciar();
  } catch (e) {
    document.getElementById('cardapio').innerHTML = `
      <div class="falha-carga" role="alert">
        <p><strong>Não conseguimos carregar o cardápio.</strong></p>
        <p>Confira sua internet e tente de novo. Se continuar, peça pelo WhatsApp (21) 99736-8252.</p>
        <button type="button" class="btn-principal" onclick="location.reload()">Tentar de novo</button>
      </div>`;
    return;
  }
  const s = document.createElement('script');
  s.src = 'js/app.js';
  document.body.appendChild(s);
})();
