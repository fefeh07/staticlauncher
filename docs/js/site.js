'use strict';
(() => {
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = document.documentElement;
  const OUT = 'cubic-bezier(0.23, 1, 0.32, 1)', INOUT = 'cubic-bezier(0.77, 0, 0.175, 1)', CAI = 'cubic-bezier(0.5, 0, 0.9, 0.6)';
  /** Sem animação: pedido do Windows ou escolha de quem visita (o js/ceu.js decide antes de a página aparecer). */
  const calmo = () => root.classList.contains('parado');
  /** Avisa uma vez quando o elemento aparece na tela. */
  const aoVer = (el, parte, faz) => {
    if (!el) return;
    const o = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { o.disconnect(); faz(); } }, { threshold: parte });
    o.observe(el);
  };

  // liga e desliga as animações, no rodapé ou no aviso do topo, e lembra a escolha
  const mexe = $('.mexe button'), ligar = $('.ligar');
  if (mexe) {
    const diz = () => { const on = !calmo(); mexe.setAttribute('aria-pressed', String(on)); mexe.textContent = on ? 'Animações ligadas' : 'Animações desligadas'; };
    const troca = () => {
      root.classList.toggle('parado');
      try { localStorage.setItem('animacoes', calmo() ? 'nao' : 'sim'); } catch (e) { /* navegador sem memória: vale só nesta visita */ }
      diz();
    };
    diz();
    mexe.addEventListener('click', troca);
    if (ligar) $('button', ligar).addEventListener('click', () => { if (calmo()) troca(); ligar.textContent = 'Animações ligadas. Para desligar, use o botão no fim da página.'; });
  }
  // o que está fora da tela não gasta nada
  const vigia = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('longe', !e.isIntersecting)), { rootMargin: '80px' });
  $$('.sky, .mascots, .geode, .bed').forEach((el) => vigia.observe(el));

  // menu do celular
  const top = $('.top'), btn = $('.menu-btn');
  const menu = (open) => { top.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open)); btn.textContent = open ? 'Fechar' : 'Menu'; };
  btn.addEventListener('click', () => menu(!top.classList.contains('open')));
  $('nav', top).addEventListener('click', (e) => { if (e.target.closest('a')) menu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && top.classList.contains('open')) { menu(false); btn.focus(); } });

  // céu: o sol (ou a lua) troca dia e noite, e a luz se espalha a partir dele em um quadrado
  const sun = $('.sun');
  if (sun) {
    const name = () => sun.setAttribute('aria-label', root.dataset.ceu === 'dia' ? 'Trocar para noite' : 'Trocar para dia');
    const troca = () => { root.dataset.ceu = root.dataset.ceu === 'dia' ? 'noite' : 'dia'; name(); };
    name();
    sun.addEventListener('click', () => {
      if (!document.startViewTransition || calmo()) { troca(); return; }
      const r = sun.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, W = innerWidth, H = innerHeight;
      const longe = Math.max(x, y, W - x, H - y) + 4;
      const quadro = (k) => 'inset(' + [y - k, W - x - k, H - y - k, x - k].map((v) => v.toFixed(0) + 'px').join(' ') + ')';
      root.classList.add('troca-ceu');
      const t = document.startViewTransition(troca);
      t.ready.then(() => root.animate({ clipPath: [quadro(r.width / 2), quadro(longe)] }, { duration: 760, easing: INOUT, fill: 'both', pseudoElement: '::view-transition-new(root)' })).catch(() => { /* outro clique passou na frente */ });
      t.finished.finally(() => { if (!document.activeViewTransition) root.classList.remove('troca-ceu'); });
    });
  }

  // a paisagem do nome digitado, com o mesmo código do launcher: o mundo antigo afunda e o novo sobe, em onda
  const seed = $('#nome'), land = $('.land');
  if (seed && land && window.Cenario && window.Pedacos) {
    const sky = $('.sky');
    let last = seed.value.trim(), timer = 0, vez = 0, alvo = null;
    const draw = () => {
      const id = seed.value.trim();
      if (!id || id === last) return;
      last = id;
      const minha = ++vez, partes = $$('svg', land), novos = Pedacos.miolos(id);
      partes.forEach((p, i) => { p.getAnimations().forEach((a) => a.cancel()); if (alvo) p.innerHTML = alvo[i]; });
      alvo = novos;
      sky.className = sky.className.replace(/ b-[a-z]+/g, '') + ' b-' + Cenario.biomeOf(id).id;
      const vis = Math.ceil(innerWidth / 128);
      partes.forEach((p, i) => {
        if (calmo() || i >= vis) { p.innerHTML = novos[i]; return; }
        const k = vis - 1 - i, espera = 260 * (1 - Math.pow(1 - k / vis, 1.7));
        const sai = p.animate([{ transform: 'none' }, { transform: 'translateY(105%)' }], { duration: 210, delay: espera, easing: CAI, fill: 'forwards' });
        sai.finished.then(() => {
          if (minha !== vez) return;
          p.innerHTML = novos[i];
          p.animate([{ transform: 'translateY(105%)' }, { transform: 'none' }], { duration: 560, easing: OUT });
          sai.cancel();
        }).catch(() => { /* outro nome passou na frente */ });
      });
    };
    seed.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(draw, 200); });
    draw();
  }

  // passos do Jogar: a demonstração anda pela lista, na ordem de verdade
  const demo = $('.demo');
  if (demo) {
    const passos = $$('.steps li'), msg = $('.demo-msg', demo), bar = $('.demo-bar', demo), CADA = 950;
    const fases = ['Baixando o jogo', 'Conferindo os arquivos', 'Preparando o Java 21', 'Montando os mods', 'Abrindo o Minecraft'];
    let vez = 0;
    const espera = (ms) => new Promise((r) => setTimeout(r, ms));
    const roda = async () => {
      const minha = ++vez;
      passos.forEach((p) => p.classList.remove('agora', 'feito'));
      bar.classList.add('zera'); bar.style.setProperty('--ate', 0); void bar.offsetWidth; bar.classList.remove('zera');
      for (let i = 0; i < passos.length; i++) {
        msg.textContent = fases[i];
        passos[i].classList.add('agora');
        bar.style.setProperty('--ate', (i + 1) / passos.length);
        await espera(CADA);
        if (minha !== vez) return;
        passos[i].classList.replace('agora', 'feito');
      }
      msg.textContent = 'Jogo aberto. Bom jogo!';
    };
    $('.demo-jogar', demo).addEventListener('click', roda);
    aoVer($('.steps li:nth-child(2)'), 1, () => { if (!calmo() && !vez) roda(); });
  }

  // no celular o launcher fica mais embaixo: o mundo espera ele aparecer para se montar
  const stand = $('.stand');
  if (stand && innerWidth <= 1080 && !calmo()) {
    const sky = $('.sky');
    sky.classList.add('segura');
    aoVer(stand, 0.35, () => sky.classList.remove('segura'));
  }
  // os três visuais já ficam prontos antes de a cortina passar
  aoVer($('.telas'), 0.05, () => $$('.telas img').forEach((i) => { i.loading = 'eager'; i.decode().catch(() => { /* sem imagem, fica a de baixo */ }); }));

  // geodo: os cristais crescem quando ele aparece
  $$('.cristais').forEach((c) => {
    if (calmo()) return;
    c.classList.add('espera');
    aoVer(c, 0.2, () => c.classList.remove('espera'));
  });

  // launcher em miniatura: as partes deslizam para o lugar novo
  const mini = $('.mini');
  if (mini) {
    const partes = ['.mini-nav', '.mini-page', '.mini-dock'].map((s) => $(s, mini)), anda = new Map();
    const apply = (r) => {
      if (mini.dataset[r.name] === r.value) return;
      const antes = partes.map((p) => p.getBoundingClientRect());
      mini.dataset[r.name] = r.value;
      if (r.name !== 'layout' || calmo()) return;
      partes.forEach((p, i) => {
        if (anda.has(p)) anda.get(p).cancel();
        const a = antes[i], b = p.getBoundingClientRect(), mesmo = Math.abs(a.width - b.width) < 6 && Math.abs(a.height - b.height) < 6;
        anda.set(p, p.animate([{ transform: 'translate(' + (a.left - b.left) + 'px, ' + (a.top - b.top) + 'px)' }, { transform: 'none' }], { duration: 440, easing: INOUT }));
        if (!mesmo) p.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' }); // mudou de formato: o esmaecer cobre o salto
      });
    };
    $$('.pick input:is([name=tema], [name=layout])').forEach((r) => { if (r.checked) apply(r); r.addEventListener('change', () => apply(r)); });
  }

  // mascotes: caem no lugar delas quando aparecem; clicar faz pular, trocar a pose e a fala
  const turma = $$('.mascots button');
  turma.forEach((b) => {
    const img = $('img', b), q = $('q', b);
    let anim = [];
    q.setAttribute('aria-live', 'polite');
    const muda = () => {
      const other = { src: b.dataset.src, q: b.dataset.fala };
      b.dataset.src = img.getAttribute('src'); b.dataset.fala = q.textContent;
      img.src = other.src; q.textContent = other.q;
    };
    const prepara = () => { new Image().src = b.dataset.src; };
    b.addEventListener('pointerenter', prepara, { once: true });
    b.addEventListener('focus', prepara, { once: true });
    b.addEventListener('click', () => {
      anim.forEach((a) => a.cancel());
      anim = [];
      muda();
      if (calmo()) return;
      anim = [
        img.animate([{ transform: 'scale(1.08, 0.88)', easing: OUT }, { transform: 'translateY(-44px) scale(0.98, 1.04)', offset: 0.42, easing: CAI }, { transform: 'scale(1, 1)', offset: 0.74, easing: OUT }, { transform: 'scale(1.07, 0.92)', offset: 0.84, easing: 'ease-in-out' }, { transform: 'none' }], { duration: 620 }),
        q.animate([{ transform: 'translateX(-50%) scale(0.9)', opacity: 0 }, { transform: 'translateX(-50%)', opacity: 1 }], { duration: 240, delay: 90, easing: OUT, fill: 'backwards' }),
      ];
    });
  });
  if (turma.length && !calmo()) {
    const corpos = turma.map((b) => [$('img', b), $('q', b)]);
    const some = corpos.flat().map((el) => el.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 1, fill: 'forwards' }));
    aoVer($('.mascots'), innerWidth < 860 ? 0.2 : 0.45, () => {
      some.forEach((a) => a.cancel());
      corpos.forEach(([img, q], i) => {
        const delay = [0, 130, 230, 310][i];
        img.animate([{ transform: 'translateY(-300px)', opacity: 0, easing: CAI }, { opacity: 1, offset: 0.12 }, { transform: 'scale(1, 1)', offset: 0.6, easing: OUT }, { transform: 'scale(1.1, 0.86)', offset: 0.72, easing: 'ease-in-out' }, { transform: 'scale(0.98, 1.03)', offset: 0.87 }, { transform: 'none', opacity: 1 }], { duration: 680, delay, fill: 'backwards' });
        q.animate([{ transform: 'translateX(-50%) scale(0.9)', opacity: 0 }, { transform: 'translateX(-50%)', opacity: 1 }], { duration: 260, delay: delay + 560, easing: OUT, fill: 'backwards' });
      });
    });
  }

  // onde a pessoa está: altitude na página inicial, índice no guia
  const links = $$('.alt a, .toc a');
  if (links.length) {
    const alt = $('.alt'), now = $('.alt-now'), parts = links.map((a) => document.getElementById(a.getAttribute('href').slice(1)));
    let wait = false;
    const mark = () => {
      wait = false;
      const y = innerHeight * 0.4, tops = parts.map((p) => (p ? p.getBoundingClientRect().top : Infinity)), fim = innerHeight + scrollY >= root.scrollHeight - 4;
      let on = 0;
      tops.forEach((t, i) => { if (t <= y) on = i; });
      if (fim) on = parts.length - 1;
      links.forEach((a, i) => { if (i === on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      if (alt) alt.style.setProperty('--alt', on === 0 && root.dataset.ceu === 'dia' ? '#10201A' : '#F1F3F2');
      if (now) {
        // entre uma marca e a próxima, o marcador fica na mesma proporção da rolagem
        const passa = on < parts.length - 1 ? Math.min(1, Math.max(0, (y - tops[on]) / (tops[on + 1] - tops[on]))) : 0;
        now.style.transform = 'translateY(' + ((on + passa) * links[0].offsetHeight).toFixed(1) + 'px)';
      }
    };
    const later = () => { if (!wait) { wait = true; requestAnimationFrame(mark); } };
    addEventListener('scroll', later, { passive: true });
    addEventListener('resize', later);
    if (sun) sun.addEventListener('click', () => setTimeout(later, 60));
    mark();
  }

  // auras: parada até aparecer; na tela, e com as animações ligadas, entra a imagem que se mexe
  const auras = $$('.aura');
  if (auras.length) {
    const visiveis = new Set();
    const poe = (el) => {
      const id = el.dataset.aura, quer = 'img/cos/a/' + id + (visiveis.has(el) && !calmo() ? '-anima' : '') + '.webp';
      if (el.dataset.quer === quer) return;
      el.dataset.quer = quer;
      const nova = new Image();
      nova.src = quer;
      nova.decode().catch(() => { /* a parada continua no lugar */ }).then(() => { if (nova.naturalWidth && el.dataset.quer === quer) el.src = quer; });
    };
    const olho = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) visiveis.add(e.target); else visiveis.delete(e.target); poe(e.target); }), { rootMargin: '60px' });
    auras.forEach((el) => olho.observe(el));
    new MutationObserver(() => auras.forEach(poe)).observe(root, { attributes: true, attributeFilter: ['class'] });
    const palco = $('.provador .aura'), escolhe = (r) => { if (palco.dataset.aura === r.value) return; palco.dataset.aura = r.value; palco.src = 'img/cos/a/' + r.value + '.webp'; palco.alt = 'Jogador usando a aura ' + r.parentNode.textContent.trim(); poe(palco); };
    $$('input[name=aura]').forEach((r) => { if (r.checked) escolhe(r); r.addEventListener('change', () => escolhe(r)); });
  }

  // galeria de cosméticos: mostra só o lugar escolhido
  const galeria = $('#galeria');
  if (galeria) {
    const itens = $$('li', galeria), conta = $('#conta-cos');
    const mostra = () => {
      const lugar = $('input[name=lugar]:checked').value;
      let n = 0;
      for (const li of itens) { const ok = lugar === 'todos' || li.dataset.lugar === lugar; li.hidden = !ok; if (ok) n++; }
      conta.textContent = n + ' modelos';
    };
    $$('input[name=lugar]').forEach((r) => r.addEventListener('change', mostra));
    mostra();
  }

  // lista de mods do client: busca e categoria
  const list = $('#lista-mods');
  if (list) {
    const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const items = $$('li', list).map((el) => ({ el, cat: el.dataset.cat, text: plain(el.textContent) }));
    const q = $('#busca-mods'), count = $('.count');
    const run = () => {
      const words = plain(q.value).split(/\s+/).filter(Boolean), cat = $('input[name=cat]:checked').value;
      let n = 0;
      for (const i of items) { const ok = (cat === 'todos' || i.cat === cat) && words.every((w) => i.text.includes(w)); i.el.hidden = !ok; if (ok) n++; }
      count.textContent = n === 0 ? 'Nenhum mod com esse nome. Tente outra palavra ou escolha Todos.' : n === 1 ? '1 mod' : n + ' mods';
    };
    q.addEventListener('input', run);
    $$('input[name=cat]').forEach((r) => r.addEventListener('change', run));
    run();
  }
})();
