// Dia ou noite pelo relógio de quem visita, como no launcher. Roda antes da primeira pintura.
(function () {
  var h = new Date().getHours(), root = document.documentElement;
  root.dataset.ceu = h >= 6 && h < 18 ? 'dia' : 'noite';
  root.classList.add('js');
})();
