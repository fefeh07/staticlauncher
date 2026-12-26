'use strict';
/**
 * Gera o site do Static Launcher em docs/ (a pasta que o GitHub Pages publica).
 *   node gerar.js
 * As páginas ficam em fonte/paginas, com o cabeçalho e o rodapé daqui. Sem dependências.
 */
const fs = require('node:fs');
const path = require('node:path');
const Cenario = require('./fonte/js/cenario.js');

const SRC = path.join(__dirname, 'fonte'), OUT = path.join(__dirname, 'docs');
const SITE = 'https://fefeh07.github.io/staticlauncher/';
const VERSION = '3.0.0';
/** O instalador público. Enquanto for null, o site diz que o download ainda não foi aberto. */
const DOWNLOAD = JSON.parse(fs.readFileSync(path.join(SRC, 'download.json'), 'utf8')).url ? JSON.parse(fs.readFileSync(path.join(SRC, 'download.json'), 'utf8')) : null;
const MODS = JSON.parse(fs.readFileSync(path.join(SRC, 'mods.json'), 'utf8'));
const CLIENTS = ['1.7.10', '1.8.9', '1.12.2', '1.16.5', '1.17.1', '1.18.2', '1.19.4', '1.20.1', '1.20.4', '1.21.1', '26.3'];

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

/** Borda em blocos entre duas camadas do chão: sempre a mesma para o mesmo nome. */
function edge(seed) {
  const r = Cenario.random(Cenario.hash('borda:' + seed)), cols = 160;
  let d = '', x = 0, h = 2;
  while (x < cols) {
    const w = Math.min(cols - x, 2 + Math.floor(r() * 7));
    h = Math.max(1, Math.min(4, h + (r() < 0.5 ? -1 : 1)));
    d += 'M' + x + ' ' + (4 - h) + 'h' + w + 'v' + h + 'h-' + w + 'z';
    x += w;
  }
  return '<svg class="edge" viewBox="0 0 160 4" shape-rendering="crispEdges" aria-hidden="true"><path d="' + d + '"/></svg>';
}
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

const LOGO = '<svg viewBox="0 0 128 128" width="30" height="30" aria-hidden="true"><path d="M64.0 10.0 L110.8 37.0 L110.8 91.0 L64.0 118.0 L17.2 91.0 L17.2 37.0Z" fill="currentColor" fill-opacity=".14" stroke="currentColor" stroke-width="10" stroke-linejoin="round"/><path d="M64 16 95 64 64 112 33 64Z" fill="currentColor"/><path d="M64 16 64 64 33 64Z" fill="#FFFFFF" fill-opacity=".5"/><path d="M64 64 95 64 64 112Z" fill="#000000" fill-opacity=".38"/><path d="M64 46 67.6 60.4 82 64 67.6 67.6 64 82 60.4 67.6 46 64 60.4 60.4Z" fill="#FFFFFF"/></svg>';
const NAV = [['index.html#recursos', 'Recursos'], ['client.html', 'Static Client'], ['guia.html', 'Guia'], ['novidades.html', 'Novidades']];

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
  <a class="brand" href="index.html">${LOGO}<span>Static Launcher</span></a>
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
    <nav aria-label="Rodapé">${NAV.map(([h, t]) => '<a href="' + h + '">' + t + '</a>').join('')}<a href="index.html#perguntas">Perguntas</a></nav>
    <p>© 2026 fefeh07. Todos os direitos reservados. O Static Launcher não é oficial do Minecraft e não tem ligação com a Mojang Studios ou a Microsoft. Minecraft é marca da Mojang Studios.</p>
  </div>
</footer>
${file === 'index.html' ? '<script src="js/cenario.js" defer></script>\n' : ''}<script src="js/site.js" defer></script>
</body>
</html>
`;
}

const CAT = { hud: 'HUD', mecanica: 'Mecânicas', visual: 'Visual' };
const blocks = {
  versao: () => VERSION,
  total: () => String(MODS.length),
  cenario: (id) => Cenario.scene(id, true),
  bioma: (id) => 'b-' + Cenario.biomeOf(id).id,
  borda: edge,
  minerio: (seed, n) => ores(seed, Number(n)),
  img: (name, alt, sizes, now) => img(name, alt, sizes, now === 'agora'),
  temas: () => TEMAS.map(([id, nome, bg, ink, sig], i) => '<label><input type="radio" name="tema" value="' + id + '"' + (i ? '' : ' checked') + '><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M0 0h20v20H0z" fill="' + bg + '"/><path d="M0 0h20v20H0z" fill="none" stroke="#888" stroke-width="1.6"/><path d="M4 5h12v3H4z" fill="' + ink + '"/><path d="M4 11h7v5H4z" fill="' + sig + '"/></svg>' + nome + '</label>').join('\n          '),
  versoes: () => '<ul class="chips">' + CLIENTS.map((v) => '<li>' + v + '</li>').join('') + '</ul>',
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
for (const f of fs.readdirSync(path.join(SRC, 'paginas')).filter((x) => x.endsWith('.html'))) {
  const raw = read('paginas/' + f), m = /^<!--\s*([\s\S]*?)-->\s*/.exec(raw);
  const meta = Object.fromEntries(m[1].trim().split(/\r?\n/).map((l) => { const i = l.indexOf(':'); return [l.slice(0, i).trim(), fill(l.slice(i + 1).trim(), {}, f)]; }));
  let html = page(f, meta, fill(raw.slice(m[0].length), meta, f));
  // a 404 abre em qualquer endereço: os caminhos dela partem da raiz do site
  if (f === '404.html') html = html.replace('<meta http-equiv="Content-Security-Policy"', '<meta name="robots" content="noindex">\n$&').replace(/(href|src)="(?!https?:|#|\/)/g, '$1="' + new URL(SITE).pathname);
  fs.writeFileSync(path.join(OUT, f), html);
  if (f !== '404.html') made.push(SITE + (f === 'index.html' ? '' : f));
}
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + made.map((u) => '  <url><loc>' + u + '</loc></url>').join('\n') + '\n</urlset>\n');
console.log('gerado: ' + made.length + ' páginas, download ' + (DOWNLOAD ? 'aberto' : 'fechado'));
