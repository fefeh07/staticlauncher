// Dia ou noite pelo relógio de quem visita, como no launcher. Roda antes da primeira pintura.
(function () {
  var h = new Date().getHours(), root = document.documentElement;
  root.dataset.ceu = h >= 6 && h < 18 ? 'dia' : 'noite';
  root.classList.add('js');
  // animações: vale a escolha feita aqui no site; sem escolha, vale o pedido do Windows
  let escolha = null;
  try { escolha = localStorage.getItem('animacoes'); } catch (e) { /* sem memória no navegador */ }
  const pede = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (escolha === 'nao' || (escolha !== 'sim' && pede)) root.classList.add('parado');
  if (pede && !escolha) root.classList.add('pede-calma');
})();
