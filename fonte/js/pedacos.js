'use strict';
/*
 * Corta o cenário (cenario.js) em pedaços de 16 blocos de largura, como os chunks do jogo. Cada pedaço é um SVG com a
 * altura toda, então o mundo pode aparecer, sumir e voltar pedaço por pedaço, animando só o transform de cada um.
 * Aqui também nasce a serra que fica atrás do launcher na página inicial, do mesmo nome e no mesmo bioma do cenário.
 */
(function (root) {
  const Cenario = typeof module !== 'undefined' && module.exports ? require('./cenario.js') : root.Cenario;
  const COLS = 480, ROWS = 30, W = 16, ALTO = 50; // ALTO: blocos a mais para cima, onde cabe a serra
  const box = (x, y, w, h) => 'M' + x + ' ' + y + 'h' + w + 'v' + h + 'h-' + w + 'z';

  // [altura, variação, largura das ondas] da serra de trás e da frente, e o que cresce em cima da frente
  const SERRAS = {
    planicie: { tras: [66, 12, 30], frente: [59, 10, 22], planta: 'carvalho', cada: [6, 13] },
    taiga: { tras: [67, 13, 20], frente: [59, 12, 15], planta: 'pinheiro', cada: [4, 8] },
    montanha: { tras: [62, 30, 15], frente: [56, 20, 13], neve: 60 },
    deserto: { tras: [66, 11, 38], frente: [59, 7, 26], planta: 'cacto', cada: [8, 18] },
  };
  function planta(tipo, x, y, r) {
    if (tipo === 'cacto') return box(x, y - 5, 1, 5) + box(x - 1, y - 4, 1, 1) + (r() < 0.6 ? box(x + 1, y - 3, 1, 1) : '');
    if (tipo === 'pinheiro') { const t = Math.floor(r() * 2); return box(x, y - 1, 1, 1) + box(x - 2, y - 3 - t, 5, 2 + t) + box(x - 1, y - 6 - t, 3, 3) + box(x, y - 8 - t, 1, 2); }
    const t = 2 + Math.floor(r() * 2);
    return box(x, y - t, 1, t) + box(x - 2, y - t - 2, 5, 2) + box(x - 1, y - t - 3, 3, 1);
  }
  /** Os caminhos da serra: cheia no lado direito da tela, some antes de chegar no texto. */
  function serra(id) {
    const b = SERRAS[Cenario.biomeOf(id).id], r = Cenario.random(Cenario.hash('serra:' + id));
    const onda = (p) => { const g = Array.from({ length: Math.ceil(COLS / p) + 2 }, r); return (x) => { const i = Math.floor(x / p), t = x / p - i, k = t * t * (3 - 2 * t); return g[i] + (g[i + 1] - g[i]) * k; }; };
    const alturas = ([base, varia, larga], fim) => {
      const a = onda(larga), c = onda(Math.max(4, Math.round(larga / 3)));
      return Array.from({ length: COLS }, (_, i) => { const x = i - (i % 2), t = Math.min(1, Math.max(0, (fim - (COLS - x)) / 36)); return Math.round((base + varia * (0.72 * a(x) + 0.28 * c(x) - 0.35)) * t * t * (3 - 2 * t)); });
    };
    const chao = (h, topo) => { let d = ''; for (let x = 0; x < COLS;) { let e = x + 1; while (e < COLS && h[e] === h[x]) e++; const alto = topo ? topo(h[x]) : h[x]; if (alto > 0) d += box(x, ROWS - h[x], e - x, alto); x = e; } return d; };
    const tras = alturas(b.tras, 108), frente = alturas(b.frente, 98);
    let mato = '';
    if (b.planta) for (let x = COLS - 74; x < COLS - 2; x += b.cada[0] + Math.floor(r() * (b.cada[1] - b.cada[0]))) if (frente[x] > 20) mato += planta(b.planta, x, ROWS - frente[x], r);
    const neve = b.neve ? (h) => Math.max(0, Math.min(4, Math.round((h - b.neve) / 2.4))) : null;
    const p = (c, d) => (d ? '<path class="' + c + '" d="' + d + '"/>' : '');
    return p('c-serra', chao(tras)) + (neve ? p('c-neve', chao(tras, neve)) : '') + p('c-mato', mato) + p('c-serra frente', chao(frente));
  }

  /** As caixas de cada camada do SVG do cenário: [classe, [x, y, largura, altura]...]. */
  function camadas(svg) {
    return [...svg.matchAll(/<path class="([^"]+)" d="([^"]*)"/g)].map((m) => [m[1],
      ...[...m[2].matchAll(/M(-?\d+) (-?\d+)h(\d+)v(\d+)h-\d+z/g)].map((b) => b.slice(1, 5).map(Number))]);
  }
  /** Só o que cai entre as colunas a e b, cortado nas beiradas. */
  function recorte(cam, a, b) {
    return cam.map(([classe, ...caixas]) => {
      let d = '';
      for (const [x, y, w, h] of caixas) {
        const i = Math.max(a, x), f = Math.min(b, x + w);
        if (f > i) d += box(i, y, f - i, h);
      }
      return d ? '<path class="' + classe + '" d="' + d + '"/>' : '';
    }).join('');
  }
  /** Os pedaços do mundo com esse nome, da direita para a esquerda. Cada um passa um fio por cima do vizinho, para não abrir fresta. */
  function miolos(id) {
    const cam = camadas(serra(id) + Cenario.scene(id, true)), out = [];
    for (let x = COLS - W; x >= 0; x -= W) out.push(recorte(cam, x, Math.min(COLS, x + W + 1)));
    return out;
  }
  const html = (id) => miolos(id).map((d, i) => '<svg viewBox="' + (COLS - W * (i + 1)) + ' ' + -ALTO + ' ' + (W + 0.1) + ' ' + (ROWS + ALTO) + '" shape-rendering="crispEdges" aria-hidden="true">' + d + '</svg>').join('');
  const api = { camadas, recorte, miolos, html };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Pedacos = api;
})(typeof window !== 'undefined' ? window : globalThis);
