'use strict';
(() => {
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // menu do celular
  const top = $('.top'), btn = $('.menu-btn');
  const menu = (open) => { top.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open)); btn.textContent = open ? 'Fechar' : 'Menu'; };
  btn.addEventListener('click', () => menu(!top.classList.contains('open')));
  $('nav', top).addEventListener('click', (e) => { if (e.target.closest('a')) menu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && top.classList.contains('open')) { menu(false); btn.focus(); } });

  // céu: o sol (ou a lua) troca dia e noite
  const sun = $('.sun');
  if (sun) {
    const root = document.documentElement;
    const name = () => sun.setAttribute('aria-label', root.dataset.ceu === 'dia' ? 'Trocar para noite' : 'Trocar para dia');
    name();
    sun.addEventListener('click', () => { root.dataset.ceu = root.dataset.ceu === 'dia' ? 'noite' : 'dia'; name(); });
  }

  // a paisagem do nome digitado, com o mesmo código do launcher
  const seed = $('#nome'), land = $('.land');
  if (seed && land && window.Cenario) {
    const sky = $('.sky');
    let last = seed.value.trim(), timer = 0;
    const draw = () => {
      const id = seed.value.trim();
      if (!id || id === last) return;
      last = id;
      sky.className = sky.className.replace(/ b-[a-z]+/g, '') + ' b-' + Cenario.biomeOf(id).id;
      land.innerHTML = Cenario.scene(id, true);
      land.classList.remove('swap');
      void land.offsetWidth;
      land.classList.add('swap');
    };
    seed.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(draw, 180); });
    draw();
  }

  // launcher em miniatura
  const mini = $('.mini');
  if (mini) {
    const apply = (r) => { mini.dataset[r.name] = r.value; };
    $$('.pick input[type=radio]').forEach((r) => { if (r.checked) apply(r); r.addEventListener('change', () => apply(r)); });
  }

  // mascotes: clicar troca a pose e a fala
  $$('.mascots button').forEach((b) => b.addEventListener('click', () => {
    const img = $('img', b), q = $('q', b), other = { src: b.dataset.src, q: b.dataset.fala };
    b.dataset.src = img.getAttribute('src'); b.dataset.fala = q.textContent;
    img.src = other.src; q.textContent = other.q;
  }));

  // onde a pessoa está: altitude na página inicial, índice no guia
  const links = $$('.alt a, .toc a');
  if (links.length) {
    const alt = $('.alt'), parts = links.map((a) => document.getElementById(a.getAttribute('href').slice(1)));
    let wait = false;
    const mark = () => {
      wait = false;
      const y = innerHeight * 0.4;
      let on = 0;
      parts.forEach((p, i) => { if (p && p.getBoundingClientRect().top <= y) on = i; });
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) on = parts.length - 1;
      links.forEach((a, i) => { if (i === on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      if (alt) alt.style.setProperty('--alt', on === 0 && document.documentElement.dataset.ceu === 'dia' ? '#10201A' : '#F1F3F2');
    };
    const later = () => { if (!wait) { wait = true; requestAnimationFrame(mark); } };
    addEventListener('scroll', later, { passive: true });
    addEventListener('resize', later);
    if (sun) sun.addEventListener('click', later);
    mark();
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
