'use strict';
/**
 * Gera o site do Static Launcher em docs/ (a pasta que o GitHub Pages publica).
 *   node gerar.js
 * As páginas ficam em fonte/paginas, com o cabeçalho e o rodapé daqui. Sem dependências.
 */
const fs = require('node:fs');
const path = require('node:path');
const Cenario = require('./fonte/js/cenario.js');
const Pedacos = require('./fonte/js/pedacos.js');

const SRC = path.join(__dirname, 'fonte'), OUT = path.join(__dirname, 'docs');
const SITE = 'https://fefeh07.github.io/staticlauncher/';
const INFO = JSON.parse(fs.readFileSync(path.join(SRC, 'download.json'), 'utf8')); // escrito pelo scripts/publish.js --site do launcher
const VERSION = INFO.versao;
/** A versão do Static Client que vem com ele. */
const CLIENT = '2.3.0';
/** O instalador público. Enquanto for null, o site diz que o download ainda não foi aberto. */
const DOWNLOAD = INFO.url ? INFO : null;
/** Contato público (e-mail) para dúvidas, direitos autorais e dados pessoais. Vazio: a página legal sai sem ele e o gerador avisa. */
const CONTATO = '';
const MODS = JSON.parse(fs.readFileSync(path.join(SRC, 'mods.json'), 'utf8'));
const COS = JSON.parse(fs.readFileSync(path.join(SRC, 'cosmeticos.json'), 'utf8'));
/** A página de aviso legal e privacidade só sai quando o dono aprovar o texto: até lá, nem a página nem os links para ela. */
const LEGAL = false;
const CLIENTS = ['1.7.10', '1.8.9', '1.9.4', '1.10.2', '1.11.2', '1.12.2', '1.14.4', '1.15.2', 
  '1.16.1', '1.16.2', '1.16.3', '1.16.4', '1.16.5', '1.17', '1.17.1', '1.18', '1.18.1', '1.18.2', '1.19', '1.19.1', '1.19.2', '1.19.3', '1.19.4', 
  '1.20', '1.20.1', '1.20.2', '1.20.3', '1.20.4', '1.20.5', '1.20.6', '1.21', '1.21.1', '1.21.2', '1.21.3', '1.21.4', '1.21.5', '1.21.6', '1.21.7', '1.21.8', '1.21.10', '1.21.11', 
  '26.1', '26.1.1', '26.1.2', '26.2', '26.3', '26.4', '26.4.1'];
/** As versões juntas por família, da mais nova para a mais antiga: "1.20 a 1.20.6". Onde falta uma no meio, a família se divide. */
const FAMILIAS = Object.values(CLIENTS.reduce((o, v, i) => {
  const p = v.split('.').map(Number), a = (CLIENTS[i - 1] || '').split('.').map(Number);
  if (p[0] !== 26 && p[1] === a[1] && p[2] !== (a[2] || 0) + 1) o.pula = (o.pula || 0) + 1;
  const k = p[0] === 26 ? 'n26' : 'v' + p[1] + '-' + (o.pula || 0);
  (o.l[k] = o.l[k] || []).push(v);
  return o;
}, { l: {} }).l).reverse().map((l) => (l.length > 2 ? l[0] + ' a ' + l[l.length - 1] : l.join(' e ')));

const TEMAS = [['esmeralda', 'Esmeralda', '#1A1C1E', '#EEF1F0', '#3CCB8B'], ['neve', 'Neve', '#F3F6F4', '#17201C', '#0B7D56'], ['azul', 'Azul', '#06080D', '#E6EBF5', '#2F7BFF'],
  ['industrial', 'Industrial', '#000000', '#E8E8E8', '#C6FF4A'], ['ambar', 'Âmbar', '#000000', '#E8E8E8', '#FFB800'], ['terminal', 'Terminal', '#000000', '#E8E8E8', '#00E676'],
  ['alerta', 'Alerta', '#000000', '#E8E8E8', '#FF3B30'], ['synthwave', 'Synthwave', '#0A0014', '#F2E9FF', '#FF006E'], ['oceano', 'Oceano', '#04121A', '#E4F4FA', '#00F0FF'],
  ['roxo', 'Roxo neon', '#07060B', '#F3F0FF', '#8B5CFF'], ['papel', 'Papel', '#F7F7F8', '#111111', '#E4002B'], ['klein', 'Azul Klein', '#FFFFFF', '#0A0A0A', '#002FA7'],
  ['argila', 'Argila', '#E8DCC7', '#2E2A22', '#C66B3D']];

const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Tamanho de um WebP, para reservar o lugar da imagem antes de ela chegar. */
function webpSize(file) {
  const b = fs.readFileSync(file), kind = b.toString('latin1', 12, 16);
  if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (kind === 'VP8L') { const n = b.readUInt32LE(21); return [(n & 0x3FFF) + 1, ((n >> 14) & 0x3FFF) + 1]; }
  return [b.readUInt16LE(26) & 0x3FFF, b.readUInt16LE(28) & 0x3FFF];
}
/** {{img nome | texto alternativo | tamanhos | agora}}: com a versão pequena no srcset, se existir. */
function img(name, alt, sizes, now, cls) {
  const big = path.join(SRC, 'img', name + '.webp'), small = path.join(SRC, 'img', name + '-p.webp');
  const [w, h] = webpSize(big);
  const set = fs.existsSync(small) ? ' srcset="img/' + name + '-p.webp ' + webpSize(small)[0] + 'w, img/' + name + '.webp ' + w + 'w" sizes="' + (sizes || '100vw') + '"' : '';
  return '<img' + (cls ? ' class="' + cls + '"' : '') + ' src="img/' + name + (set ? '-p' : '') + '.webp"' + set + ' width="' + w + '" height="' + h + '" alt="' + esc(alt) + '"'
    + (now ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async">';
}

const box = (x, y, w, h) => 'M' + x + ' ' + y + 'h' + w + 'v' + h + 'h-' + w + 'z';
/** Trechos da borda em blocos entre duas camadas, [x, largura, altura]: sempre os mesmos para o mesmo nome. */
function degraus(seed) {
  const r = Cenario.random(Cenario.hash('borda:' + seed)), cols = 160, out = [];
  let x = 0, h = 2;
  while (x < cols) {
    const w = Math.min(cols - x, 2 + Math.floor(r() * 7));
    h = Math.max(1, Math.min(4, h + (r() < 0.5 ? -1 : 1)));
    out.push([x, w, h]);
    x += w;
  }
  return out;
}
const edge = (seed) => '<svg class="edge" viewBox="0 0 160 4" shape-rendering="crispEdges" aria-hidden="true"><path d="' + degraus(seed).map(([x, w, h]) => box(x, 4 - h, w, h)).join('') + '"/></svg>';
/** Minérios nas laterais de uma camada (só em telas largas): grupinhos de blocos. */
function ores(seed, n) {
  const r = Cenario.random(Cenario.hash('minerio:' + seed));
  let left = '', right = '';
  for (let i = 0; i < n; i++) {
    const x = 1 + Math.floor(r() * 5), y = Math.floor((i + 0.2 + r() * 0.6) * (60 / n));
    let d = '';
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1], [2, 1], [1, 2]]) if (r() < 0.62) d += 'M' + (x + a) + ' ' + (y + b) + 'h1v1h-1z';
    if (i % 2) right += d; else left += d;
  }
  const s = (c, d) => '<svg class="ores ' + c + '" viewBox="0 0 8 60" shape-rendering="crispEdges" aria-hidden="true"><path d="' + d + '"/></svg>';
  return s('l', left) + s('r', right);
}

/** O lugar de cada mascote: uma janela do bioma (fundo) e uma faixa de grama na frente dos pés dela (frente). */
function palco(bioma, lado) {
  const svg = (d) => '<svg class="' + lado + '" viewBox="416 0 64 30" width="512" height="240" shape-rendering="crispEdges" aria-hidden="true">' + d + '</svg>';
  if (lado === 'fundo') {
    let n = 1;
    while (Cenario.biomeOf('mascote ' + n).id !== bioma) n++;
    return svg(Pedacos.recorte(Pedacos.camadas(Cenario.scene('mascote ' + n)), 416, 480));
  }
  const r = Cenario.random(Cenario.hash('palco:' + bioma));
  let chao = '', topo = '';
  for (let x = 0; x < 64;) {
    const w = Math.min(64 - x, 3 + Math.floor(r() * 6)), h = Math.abs(x + w / 2 - 32) < 13 ? 3 : 3 + Math.floor(r() * 3);
    chao += 'M' + (416 + x) + ' ' + (30 - h) + 'h' + w + 'v' + h + 'h-' + w + 'z';
    topo += 'M' + (416 + x) + ' ' + (30 - h) + 'h' + w + 'v1h-' + w + 'z';
    x += w;
  }
  return svg('<path class="c-near" d="' + chao + '"/><path class="c-top" d="' + topo + '"/>');
}
/** Cristais de ametista no teto do geodo: seguem os degraus da borda dele, em grupos, com alguns brilhos. */
function cristais(seed) {
  const r = Cenario.random(Cenario.hash('cristal:' + seed)), teto = [];
  for (const [x, w, h] of degraus(seed)) for (let i = 0; i < w * 2; i++) teto[x * 2 + i] = (4 - h) * 2;
  let forro = '', out = '', luz = '', n = 0, perto = 0;
  for (const [x, w, h] of degraus(seed)) forro += box(x * 2, (4 - h) * 2, w * 2, 1);
  for (let x = 2; x < 308;) {
    const claro = r() < 0.4, tam = 2 + Math.floor(r() * 3), alto = Math.floor(r() * tam);
    let a = '', b = '', c = '', ponta = null;
    for (let i = 0; i < tam; i++) {
      const w = i === alto ? 3 + Math.floor(r() * 2) : 2 + Math.floor(r() * 2);
      const len = i === alto ? (claro ? 8 : 5) + Math.floor(r() * 5) : 2 + Math.floor(r() * 4);
      const y = Math.min(teto[x], teto[x + w - 1]);
      // ponta em degraus: as beiradas acabam antes do meio
      a += box(x, y, 1, len - (w > 2 ? 2 : 1));
      if (w > 2) b += box(x + 1, y, w - 2, len);
      c += box(x + w - 1, y, 1, len - (w > 2 ? 1 : 0));
      if (i === alto) ponta = [x + w / 2, y + len];
      x += w;
    }
    out += '<g class="k' + (claro ? ' vivo' : '') + ' k' + (n++ % 7) + '"><path class="k-a" d="' + a + '"/><path class="k-b" d="' + b + '"/><path class="k-c" d="' + c + '"/></g>';
    if (claro && x - perto > 26) { const [u, v] = [ponta[0] + 1, ponta[1] - 2]; perto = x; luz += '<path class="luz" d="' + box(u + 0.4, v - 0.8, 0.2, 2.6) + box(u - 0.8, v + 0.4, 2.6, 0.2) + box(u + 0.2, v + 0.2, 0.6, 0.6) + '"/>'; }
    x += 3 + Math.floor(r() * 11);
  }
  return '<svg class="cristais" viewBox="0 0 320 22" shape-rendering="crispEdges" aria-hidden="true"><path class="forro" d="' + forro + '"/>' + out + luz + '</svg>';
}

const LOGO = '<svg viewBox="0 0 128 128" width="30" height="30" aria-hidden="true"><path d="M64.0 10.0 L110.8 37.0 L110.8 91.0 L64.0 118.0 L17.2 91.0 L17.2 37.0Z" fill="currentColor" fill-opacity=".14" stroke="currentColor" stroke-width="10" stroke-linejoin="round"/><path d="M64 16 95 64 64 112 33 64Z" fill="currentColor"/><path d="M64 16 64 64 33 64Z" fill="#FFFFFF" fill-opacity=".5"/><path d="M64 64 95 64 64 112Z" fill="#000000" fill-opacity=".38"/><path d="M64 46 67.6 60.4 82 64 67.6 67.6 64 82 60.4 67.6 46 64 60.4 60.4Z" fill="#FFFFFF"/></svg>';
const NAV = [['index.html#recursos', 'Recursos'], ['client.html', 'Static Client'], ['guia.html', 'Guia'], ['novidades.html', 'Novidades'], ['bug.html', 'Reportar bug']];

function page(file, meta, body) {
  const url = SITE + (file === 'index.html' ? '' : file);
  return `<!doctype html>
<html lang="pt-BR" data-ceu="dia">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' data:; style-src 'self'; font-src 'self'; script-src 'self'; base-uri 'none'; form-action 'none'">
<title>${esc(meta.titulo)}</title>
<meta name="description" content="${esc(meta.descricao)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Static Launcher">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="${esc(meta.titulo)}">
<meta property="og:description" content="${esc(meta.descricao)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}img/capa.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Static Launcher: qualquer Minecraft com um clique">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="img/icone.svg" type="image/svg+xml">
<link rel="icon" href="img/icone.png" type="image/png" sizes="64x64">
<link rel="preload" href="fonts/rubik-700.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/rubik-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/site.css">
<script src="js/ceu.js"></script>
</head>
<body class="p-${file.replace('.html', '')}">
<a class="skip" href="#conteudo">Pular para o conteúdo</a>
<header class="top">
  <a class="brand" href="index.html">${LOGO}<span>Static Launcher <small>${VERSION.replace(/\.0$/, '')}</small></span></a>
  <button class="menu-btn" type="button" aria-expanded="false" aria-controls="menu">Menu</button>
  <nav id="menu" aria-label="Principal">
    ${NAV.map(([h, t]) => '<a href="' + h + '"' + (h === file ? ' aria-current="page"' : '') + '>' + t + '</a>').join('\n    ')}
    <a class="btn small" href="index.html#baixar">${DOWNLOAD ? 'Baixar' : 'Download em breve'}</a>
  </nav>
</header>
<main id="conteudo">
${body}
</main>
<footer class="foot">
  <div class="wrap">
    <p class="brand">${LOGO}<span>Static Launcher ${VERSION}</span></p>
    <nav aria-label="Rodapé">${NAV.map(([h, t]) => '<a href="' + h + '">' + t + '</a>').join('')}<a href="index.html#perguntas">Perguntas</a>${LEGAL ? '<a href="legal.html"' + (file === 'legal.html' ? ' aria-current="page"' : '') + '>Aviso legal e privacidade</a>' : ''}</nav>
    <p><b>Não é um produto oficial do Minecraft. Não é aprovado pela Mojang ou pela Microsoft nem associado a elas.</b> <span lang="en">NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.</span></p>
    <p>© 2026 fefeh07. Todos os direitos reservados. O nome, a marca e o conteúdo do Minecraft são da Mojang e da Microsoft.</p>
    <p class="mexe"><button type="button" aria-pressed="true">Animações ligadas</button></p>
  </div>
</footer>
${file === 'index.html' ? '<script src="js/cenario.js" defer></script>\n<script src="js/pedacos.js" defer></script>\n' : ''}<script src="js/site.js" defer></script>${file === 'bug.html' ? '\n<script src="js/bug.js" defer></script>' : ''}
</body>
</html>
`;
}

const CAT = { hud: 'HUD', mecanica: 'Mecânicas', visual: 'Visual' };
const blocks = {
  versao: () => VERSION,
  'versao-client': () => CLIENT,
  contato: () => (CONTATO ? '<p>Para dúvidas, direitos autorais ou para apagar os seus dados, escreva para <a href="mailto:' + esc(CONTATO) + '">' + esc(CONTATO) + '</a>.</p>' : ''),
  total: () => String(MODS.length),
  cenario: (id) => Cenario.scene(id, true),
  pedacos: (id) => Pedacos.html(id),
  palco,
  cosmeticos: () => String(COS.modelos.length),
  'legal-servico': () => (LEGAL ? '<p class="gap-s"><a class="more" href="legal.html#servico">Tudo o que o serviço guarda</a></p>' : ''),
  /** Aura grande que se mexe: a imagem parada vem no HTML e o site.js troca pela animada quando ela está na tela. */
  aura: (id, alt, now) => '<img class="aura" src="img/cos/a/' + id + '.webp" data-aura="' + id + '" width="420" height="420" alt="' + esc(alt) + '"' + (now ? '' : ' loading="lazy"') + ' decoding="async">',
  vitrine: (quais) => (quais === 'trajes' ? ['guerreiro-lunar', 'cavaleiro-solar', 'samurai-carmesim', 'armadura-dragao', 'mago-arcano', 'androide-neon', 'valquiria', 'serpente-emplumada', 'espirito-raposa', 'sentinela-sol', 'raio-ciano', 'cometa-flamejante']
    : ['renascer', 'rosa-cosmica', 'dragao-gelo', 'mar-estrelas', 'supernova', 'lua-cheia', 'sol-radiante', 'saturno', 'jardim-lunar', 'dragao-chamas', 'juramento', 'buraco-negro', 'jardim', 'eclipse', 'fenix-astral', 'aurora']).map((id) => {
    const m = COS.modelos.find((x) => x[0] === id);
    return '<label><input type="radio" name="aura" value="' + id + '"' + (id === 'guerreiro-lunar' ? ' checked' : '') + '><img src="img/cos/' + id + '.webp" width="56" height="56" alt="" loading="lazy" decoding="async">' + esc(m[1]) + '</label>';
  }).join('\n          '),
  lugares: () => '<label><input type="radio" name="lugar" value="todos" checked>Todos</label>' + COS.lugares.map(([id, nome]) => '<label><input type="radio" name="lugar" value="' + id + '">' + esc(nome) + ' <small>' + COS.modelos.filter((m) => m[2] === id).length + '</small></label>').join(''),
  galeria: () => '<ul class="galeria" id="galeria">' + COS.modelos.map(([id, nome, lugar]) => '<li data-lugar="' + lugar + '"><img src="img/cos/' + id + '.webp" width="128" height="128" alt="" loading="lazy" decoding="async"><span>' + esc(nome) + '</span></li>').join('\n') + '</ul>',
  cristais,
  bioma: (id) => 'b-' + Cenario.biomeOf(id).id,
  borda: edge,
  minerio: (seed, n) => ores(seed, Number(n)),
  img: (name, alt, sizes, now) => img(name, alt, sizes, now === 'agora'),
  temas: () => TEMAS.map(([id, nome, bg, ink, sig], i) => '<label><input type="radio" name="tema" value="' + id + '"' + (i ? '' : ' checked') + '><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M0 0h20v20H0z" fill="' + bg + '"/><path d="M0 0h20v20H0z" fill="none" stroke="#888" stroke-width="1.6"/><path d="M4 5h12v3H4z" fill="' + ink + '"/><path d="M4 11h7v5H4z" fill="' + sig + '"/></svg>' + nome + '</label>').join('\n          '),
  'total-versoes': () => String(CLIENTS.length),
  versoes: (como) => '<ul class="chips">' + (como === 'juntas' ? FAMILIAS : [...CLIENTS].reverse()).map((v) => '<li>' + v + '</li>').join('') + '</ul>',
  mods: () => '<ul class="modlist" id="lista-mods">' + MODS.map((m) => '<li data-cat="' + m.cat + '"><h3>' + esc(m.nome) + '</h3><p>' + esc(m.desc) + '</p><span>' + CAT[m.cat] + '</span></li>').join('\n') + '</ul>',
  contagem: (c) => String(MODS.filter((m) => m.cat === c).length),
  'botao-baixar': () => (DOWNLOAD
    ? '<a class="btn" href="' + esc(DOWNLOAD.url) + '">Baixar para Windows</a>'
    : '<a class="btn" href="#baixar">Download em breve</a>'),
  'baixar-fora': () => '<a class="btn" href="index.html#baixar">' + (DOWNLOAD ? 'Baixar o Static Launcher' : 'Download em breve') + '</a>',
  'estado-download': () => (DOWNLOAD
    ? '<p class="lead">Versão ' + VERSION + ', ' + esc(DOWNLOAD.tamanho) + '. Para Windows 10 e 11, 64 bits.</p><p><a class="btn big" href="' + esc(DOWNLOAD.url) + '">Baixar para Windows</a></p>'
      + '<p class="hash">SHA-256 do instalador: <code>' + esc(DOWNLOAD.sha256) + '</code></p>'
    : '<p class="lead">A versão ' + VERSION + ' está pronta, para Windows 10 e 11, 64 bits. O download público ainda não foi aberto: quando abrir, o botão aparece aqui.</p>'),
};
function fill(html, vars, file) {
  html = html.replace(/\{\{total\}\}/g, blocks.total());
  return html.replace(/\{\{([^{}]+)\}\}/g, (_, x) => {
    const [name, ...a] = x.split('|').map((s) => s.trim()), [key, ...first] = name.split(' ');
    if (!blocks[key]) throw new Error(file + ': bloco desconhecido ' + key);
    return blocks[key](...(first.length ? [first.join(' ')] : []), ...a);
  });
}

fs.rmSync(OUT, { recursive: true, force: true });
for (const d of ['css', 'js', 'img', 'fonts']) fs.cpSync(path.join(SRC, d), path.join(OUT, d), { recursive: true });
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
const made = [];
for (const f of fs.readdirSync(path.join(SRC, 'paginas')).filter((x) => x.endsWith('.html') && (LEGAL || x !== 'legal.html'))) {
  const raw = read('paginas/' + f), m = /^<!--\s*([\s\S]*?)-->\s*/.exec(raw);
  const meta = Object.fromEntries(m[1].trim().split(/\r?\n/).map((l) => { const i = l.indexOf(':'); return [l.slice(0, i).trim(), fill(l.slice(i + 1).trim(), {}, f)]; }));
  let html = page(f, meta, fill(raw.slice(m[0].length), meta, f));
  // a 404 abre em qualquer endereço: os caminhos dela partem da raiz do site
  if (f === '404.html') html = html.replace('<meta http-equiv="Content-Security-Policy"', '<meta name="robots" content="noindex">\n$&').replace(/(href|src)="(?!https?:|#|\/)/g, '$1="' + new URL(SITE).pathname);
  fs.writeFileSync(path.join(OUT, f), html);
  if (f !== '404.html') made.push(SITE + (f === 'index.html' ? '' : f));
}
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + made.map((u) => '  <url><loc>' + u + '</loc></url>').join('\n') + '\n</urlset>\n');
console.log('gerado: ' + made.length + ' páginas, download ' + (DOWNLOAD ? 'aberto' : 'fechado') + (CONTATO ? '' : ' | FALTA o contato público (CONTATO no gerar.js)'));
