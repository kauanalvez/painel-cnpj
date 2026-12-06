/* Barra de indicadores: Selic, IPCA e dólar (Banco Central, séries SGS).
   Arquivo novo e independente: não altera js/app.js nem css/style.css. */
(function () {
  'use strict';
  var SERIES = [
    { id: 'selic',  rot: 'Selic (meta)',     cod: 432,   txt: function (v) { return num(v, 2) + '% a.a.'; } },
    { id: 'ipca',   rot: 'IPCA no mês',      cod: 433,   txt: function (v) { return num(v, 2) + '%'; }, mes: true },
    { id: 'ipca12', rot: 'IPCA em 12 meses', cod: 13522, txt: function (v) { return num(v, 2) + '%'; } },
    { id: 'dolar',  rot: 'Dólar (venda)',    cod: 1,     txt: function (v) { return 'R$ ' + num(v, 4); } }
  ];
  var CHAVE = 'ind_v1', MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  var estado = {}, barra = null;

  function num(v, d) { return Number(v).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function lerCache() { try { return JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch (e) { return {}; } }
  function gravarCache() { try { localStorage.setItem(CHAVE, JSON.stringify(estado)); } catch (e) {} }

  function css() {
    var s = document.createElement('style');
    s.textContent =
      '#ix{background:var(--card);border-bottom:1px solid var(--bd);overflow:hidden;white-space:nowrap;font-size:12px;color:var(--mut)}' +
      '#ix .ix-t{display:inline-flex;animation:ixrola var(--ixd,40s) linear infinite}' +
      '#ix:hover .ix-t{animation-play-state:paused}' +
      '#ix .ix-g{display:inline-flex}' +
      '#ix .ix-i{padding:7px 20px;border-right:1px solid var(--bd)}' +
      '#ix .ix-i b{color:var(--tx);font-weight:600;margin-left:6px}' +
      '@keyframes ixrola{to{transform:translateX(calc(var(--ixw,0px) * -1))}}' +
      '@media (prefers-reduced-motion:reduce){#ix{overflow-x:auto}#ix .ix-t{animation:none}#ix .ix-c{display:none}}';
    document.head.appendChild(s);
  }

  function itens() {
    var h = '';
    SERIES.forEach(function (s) {
      var d = estado[s.id];
      if (!d || d.valor == null || isNaN(Number(d.valor))) return;
      var rot = s.rot;
      if (s.mes && d.data) { var p = d.data.split('/'); if (p.length === 3) rot += ' (' + MESES[Number(p[1]) - 1] + '/' + p[2].slice(2) + ')'; }
      h += '<span class="ix-i" title="' + esc(s.rot + ' · dado de ' + (d.data || '')) + '">' + esc(rot) + '<b>' + esc(s.txt(d.valor)) + '</b></span>';
    });
    if (h) h += '<span class="ix-i">Fonte: Banco Central do Brasil (SGS)</span>';
    return h;
  }

  function desenhar() {
    var h = itens();
    if (!h) { if (barra) { barra.remove(); barra = null; } return; }
    if (!barra) {
      barra = document.createElement('div');
      barra.id = 'ix';
      barra.setAttribute('role', 'region');
      barra.setAttribute('aria-label', 'Indicadores econômicos');
      document.body.insertBefore(barra, document.body.firstChild);
    }
    barra.innerHTML = '<div class="ix-t"><div class="ix-g">' + h + '</div></div>';
    var t = barra.firstChild, g = t.firstChild, w = g.offsetWidth;
    if (!w) return;
    var copias = Math.ceil((window.innerWidth || 1200) / w) + 1;
    for (var i = 0; i < copias; i++) {
      var c = g.cloneNode(true);
      c.className = 'ix-g ix-c';
      c.setAttribute('aria-hidden', 'true');
      t.appendChild(c);
    }
    barra.style.setProperty('--ixw', w + 'px');
    barra.style.setProperty('--ixd', Math.max(20, Math.round(w / 45)) + 's');
  }

  function buscar(s) {
    var ctl = window.AbortController ? new AbortController() : null;
    var tm = setTimeout(function () { if (ctl) ctl.abort(); }, 8000);
    var url = 'https://api.bcb.gov.br/dados/serie/bcdata.sgs.' + s.cod + '/dados/ultimos/1?formato=json';
    return fetch(url, ctl ? { signal: ctl.signal } : undefined)
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (j) {
        var u = j && j[j.length - 1];
        if (u && u.valor != null) estado[s.id] = { data: u.data, valor: Number(String(u.valor).replace(',', '.')) };
      })
      .catch(function () { /* mantém o último valor guardado, se houver */ })
      .then(function () { clearTimeout(tm); });
  }

  function iniciar() {
    css();
    estado = lerCache();
    desenhar();
    Promise.all(SERIES.map(buscar)).then(function () { gravarCache(); desenhar(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
