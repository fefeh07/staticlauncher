'use strict';
// Static Launcher · © 2026 fefeh07. Todos os direitos reservados. Uso sujeito à LICENSE.txt e aos TERMOS-DE-USO.md.
/*
 * Cenário do visual 3.0: uma paisagem de blocos feita a partir do nome da instância, como a seed de um mundo. A mesma
 * instância tem sempre a mesma paisagem, no Início (grande) e nas listas (miniatura). São poucos caminhos de SVG com
 * classes: as cores vêm do tema pela folha style-v3.css, e nada é redesenhado nem animado enquanto o launcher fica aberto.
 */
(function (root) {
  const COLS = 480, ROWS = 30; // blocos do cenário grande (8 px cada: cobre telas de até 3840 px)

  /** Texto -> número de 32 bits (FNV-1a). */
  function hash(s) {
    let h = 2166136261;
    for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  /** Sorteio repetível (mulberry32): a mesma seed dá sempre a mesma sequência. */
  function random(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // relevo e plantas de cada bioma: [altura, variação, largura das ondas] da camada de longe, do meio e de perto
  const BIOMES = [
    { id: 'planicie', far: [11, 8, 26], mid: [8, 5, 18], near: [4, 3, 22], plant: 'oak', every: [7, 18] },
    { id: 'taiga', far: [12, 10, 18], mid: [8, 7, 14], near: [4, 4, 16], plant: 'spruce', every: [4, 11] },
    { id: 'montanha', far: [12, 20, 15], mid: [8, 11, 12], near: [4, 4, 14], plant: 'spruce', every: [12, 28] },
    { id: 'deserto', far: [11, 10, 34], mid: [8, 5, 26], near: [4, 3, 30], plant: 'cactus', every: [9, 24] },
  ];
  // o número muda a seed de todas: este espalha bem os biomas entre as versões do client
  const seedOf = (id) => hash('216:' + id);
  const biomeOf = (id) => BIOMES[Math.floor(random(seedOf(id))() * BIOMES.length)];

  /** Alturas (em blocos) de uma camada: duas ondas somadas, em degraus de 2 colunas. */
  function heights(rnd, cols, [base, amp, period], low) {
    const wave = (p) => { const g = Array.from({ length: Math.ceil(cols / p) + 2 }, rnd); return (x) => { const i = Math.floor(x / p), t = (x / p) - i, k = t * t * (3 - 2 * t); return g[i] + (g[i + 1] - g[i]) * k; }; };
    const a = wave(period), b = wave(Math.max(4, Math.round(period / 3)));
    return Array.from({ length: cols }, (_, x) => { const c = x - (x % 2); return Math.max(1, Math.round((base + amp * (0.72 * a(c) + 0.28 * b(c) - 0.35)) * (low ? low(c) : 1))); });
  }
  /** Silhueta preenchida até embaixo; top > 0 desenha só a camada de cima (a grama), com essa espessura. */
  function ground(h, rows, top) {
    let d = '';
    for (let x = 0; x < h.length;) {
      let e = x + 1;
      while (e < h.length && h[e] === h[x]) e++;
      d += 'M' + x + ' ' + (rows - h[x]) + 'h' + (e - x) + 'v' + (top || h[x]) + 'h-' + (e - x) + 'z';
      x = e;
    }
    return d;
  }
  const box = (x, y, w, h) => 'M' + x + ' ' + y + 'h' + w + 'v' + h + 'h-' + w + 'z';
  /** Uma planta em pé na coluna x, com a base na linha y. */
  function plant(kind, x, y, rnd) {
    if (kind === 'cactus') { const t = 3 + Math.floor(rnd() * 2); return box(x, y - t, 1, t) + box(x - 1, y - t + 1, 1, 1) + (rnd() < 0.5 ? box(x + 1, y - 2, 1, 1) : ''); }
    if (kind === 'spruce') return box(x, y - 1, 1, 1) + box(x - 2, y - 3, 5, 2) + box(x - 1, y - 5, 3, 2) + box(x, y - 6, 1, 1);
    const t = 2 + Math.floor(rnd() * 2);
    return box(x, y - t, 1, t) + box(x - 2, y - t - 2, 5, 2) + box(x - 1, y - t - 3, 3, 1);
  }
  /** clear: sem plantas à esquerda, onde fica o texto do Início. */
  function layers(id, cols, rows, small, clear) {
    const b = biomeOf(id), rnd = random(seedOf(id));
    // miniatura: as mesmas camadas em escala menor; cenário grande: à esquerda, embaixo do texto, o relevo fica baixo
    const fit = (l) => (small ? [l[0] * 0.55, l[1] * 0.62, Math.max(6, l[2] / 2.4)] : l);
    const low = small ? null : (x) => { const t = Math.min(1, Math.max(0, (84 - (cols - x)) / 34)); return 0.42 + 0.58 * t * t * (3 - 2 * t); };
    const far = heights(rnd, cols, fit(b.far), low), mid = heights(rnd, cols, fit(b.mid), low), near = heights(rnd, cols, small ? [2, 2.4, 7] : b.near);
    let plants = '';
    for (let x = 3 + Math.floor(rnd() * 5); x < cols - 3; x += (small ? 6 : b.every[0]) + Math.floor(rnd() * (small ? 6 : b.every[1] - b.every[0]))) { const d = plant(b.plant, x, rows - near[x], rnd); if (!clear || cols - x < 80) plants += d; }
    let ore = '';
    if (!small) for (let x = 6; x < cols; x += 9 + Math.floor(rnd() * 22)) if (near[x] > 2) ore += box(x, rows - 1 - Math.floor(rnd() * (near[x] - 2)), 1, 1);
    const p = (c, d) => (d ? '<path class="' + c + '" d="' + d + '"/>' : '');
    return p('c-far', ground(far, rows)) + p('c-mid', ground(mid, rows)) + p('c-plant', plants) + p('c-near', ground(near, rows)) + p('c-top', ground(near, rows, 1)) + p('c-ore', ore);
  }

  /** Cenário grande, para o Início (clear) e a tela de entrar. */
  function scene(id, clear) {
    return '<svg class="c-land b-' + biomeOf(id).id + '" viewBox="0 0 ' + COLS + ' ' + ROWS + '" width="' + COLS * 8 + '" height="' + ROWS * 8 + '" shape-rendering="crispEdges" aria-hidden="true">' + layers(id, COLS, ROWS, false, clear) + '</svg>';
  }
  /** Miniatura da instância, para as listas. */
  function thumb(id) {
    return '<svg class="c-thumb v3-only b-' + biomeOf(id).id + '" viewBox="0 0 20 15" shape-rendering="crispEdges" aria-hidden="true">' + layers(id, 20, 15, true) + '</svg>';
  }
  /** Sol das 6h às 18h e lua no resto, andando da esquerda para a direita: x de 0 a 1 e altura de 0 (horizonte) a 1. */
  function sky(hour) {
    const day = hour >= 6 && hour < 18;
    const x = ((day ? hour - 6 : (hour + 6) % 24) % 12) / 12;
    return { day, x, y: Math.sin(Math.PI * x) };
  }

  /** Desenha o cenário da instância no elemento; repetir com a mesma instância só acerta o céu. */
  function paint(el, id, date) {
    if (!el) return;
    if (el.dataset.seed !== id) {
      const first = !el.dataset.seed;
      el.dataset.seed = id;
      el.className = el.className.replace(/ b-[a-z]+/g, '') + ' b-' + biomeOf(id).id;
      el.innerHTML = '<i class="c-cloud a"></i><i class="c-cloud b"></i><i class="c-cloud c"></i><i class="c-sun"></i>' + scene(id, el.id === 'scene');
      if (!first) { el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap'); }
    }
    const d = date || new Date();
    const s = sky(d.getHours() + d.getMinutes() / 60);
    el.dataset.sky = s.day ? 'day' : 'night';
    const sun = el.querySelector('.c-sun');
    sun.style.left = (46 + s.x * 40).toFixed(1) + '%';
    sun.style.top = (46 - s.y * 32).toFixed(1) + '%';
  }

  const api = { hash, random, biomeOf, scene, thumb, sky, paint, BIOMES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Cenario = api;
})(typeof window !== 'undefined' ? window : globalThis);
