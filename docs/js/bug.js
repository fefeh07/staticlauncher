'use strict';
/**
 * Reportar bug: monta o e-mail e abre no Gmail ou no programa de e-mail. Quem envia é a pessoa, da conta dela: assim o site
 * não precisa de senha, de servidor nem de serviço de terceiros. É o mesmo formato do core/bugreport.js do launcher.
 */
(() => {
  const PARA = 'staticlauncher@gmail.com', MAX_LINK = 1900; // o Windows recusa endereços muito maiores que isso
  const $ = (id) => document.getElementById(id), form = $('bug'), aviso = $('bug-aviso');
  if (!form) return;
  const titulo = $('bug-titulo'), texto = $('bug-texto');

  const linha = (el) => el.value.replace(/\s+/g, ' ').trim();
  const CAMPOS = [
    [titulo, () => (linha(titulo).length < 4 ? 'Escreva um título para o problema.' : '')],
    [texto, () => (texto.value.trim().length < 10 ? 'Conte o que aconteceu, com pelo menos uma frase.' : '')],
  ];
  const mostra = (el, erro) => {
    $(el.id + '-erro').textContent = erro;
    if (erro) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
  };
  const diz = (t, ruim) => { aviso.textContent = t; aviso.classList.toggle('ruim', !!ruim); };
  /** O e-mail pronto, ou null se falta algo (com o aviso no campo). */
  const monta = () => {
    const erros = CAMPOS.map(([el, ve]) => [el, ve()]);
    erros.forEach(([el, e]) => mostra(el, e));
    const falta = erros.find(([, e]) => e);
    if (falta) { diz(''); falta[0].focus(); return null; }
    const extra = [['Launcher', linha($('bug-launcher'))], ['Minecraft', linha($('bug-jogo'))]].filter(([, v]) => v).map(([k, v]) => k + ': ' + v);
    return { assunto: '[Bug] ' + $('bug-onde').value + ': ' + linha(titulo), corpo: texto.value.replace(/\r\n/g, '\n').trim() + '\n\n--- Enviado pelo site ---' + (extra.length ? '\n' + extra.join('\n') : '') };
  };
  const inteiro = (m) => m.assunto + '\n\n' + m.corpo;
  // caractere partido ao meio (meio emoji) derruba o encodeURIComponent
  const cod = (s) => encodeURIComponent(s.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '$1'));
  const endereco = (m, gmail) => {
    const faz = (corpo) => {
      const c = cod(corpo.replace(/\n/g, '\r\n'));
      return gmail ? 'https://mail.google.com/mail/?view=cm&fs=1&to=' + cod(PARA) + '&su=' + cod(m.assunto) + '&body=' + c
        : 'mailto:' + PARA + '?subject=' + cod(m.assunto) + '&body=' + c;
    };
    const url = faz(m.corpo);
    if (url.length <= MAX_LINK) return { url, cortado: false };
    const fim = '\n[continua: cole aqui com Ctrl+V]', letras = Array.from(m.corpo);
    let a = 0, b = letras.length;
    while (a < b) { const meio = (a + b + 1) >> 1; if (faz(letras.slice(0, meio).join('') + fim).length <= MAX_LINK) a = meio; else b = meio - 1; }
    return { url: faz(letras.slice(0, a).join('') + fim), cortado: true };
  };
  const copia = async (t) => { try { await navigator.clipboard.writeText(t); return true; } catch (e) { return false; } };

  const abre = async (gmail) => {
    const m = monta();
    if (!m) return;
    const e = endereco(m, gmail);
    // a cópia vem antes: depois de abrir a outra janela, o navegador não deixa mais copiar
    const copiou = e.cortado && await copia(inteiro(m));
    if (gmail) window.open(e.url, '_blank', 'noopener'); else location.href = e.url;
    if (e.cortado) diz(copiou ? 'O texto era grande e foi copiado inteiro. No e-mail, cole com Ctrl+V no lugar do que veio cortado.' : 'O texto era grande e o e-mail abriu cortado. Volte aqui, copie o resto e cole nele.', !copiou);
    else diz(gmail ? 'O Gmail abre em outra aba. Confira e aperte Enviar.' : 'Confira no seu app de e-mail e aperte Enviar. Se nada abriu, use o Gmail ou Copiar tudo.');
  };
  form.addEventListener('submit', (e) => { e.preventDefault(); abre(true); });
  $('bug-programa').addEventListener('click', () => abre(false));
  $('bug-copiar').addEventListener('click', async () => {
    const m = monta();
    if (!m) return;
    const ok = await copia(inteiro(m));
    diz(ok ? 'Copiado. Cole num e-mail para ' + PARA + '.' : 'O navegador não deixou copiar. Use Abrir no Gmail.', !ok);
  });
  // o erro some assim que o campo fica certo
  CAMPOS.forEach(([el, ve]) => el.addEventListener('input', () => { if (el.hasAttribute('aria-invalid') && !ve()) mostra(el, ''); }));
})();
