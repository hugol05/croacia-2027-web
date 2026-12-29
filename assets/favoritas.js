/* Favoritas: unas pocas casas elegidas y por qué. Cada una se abre en el mapa. «Presentar» enseña las mismas a pantalla completa. */
(function () {
  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], lista = [];
  const enlace = (x, s) => 'index.html?' + (x.c.pais === 'croacia' ? '' : 'pais=' + x.c.pais + '&') + 'casa=' + x.c.id + (x.v ? '&semana=' + x.v.semana : '') + (s ? '&sitio=' + s : '');
  const fecha = (s, i) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + i); return DIAS[d.getDay()] + ' ' + d.getDate(); };
  document.querySelector('.favoritas').innerHTML = VIAJE.favoritas.map(g => '<section><h2>' + seguro(g.nombre) + '</h2><ul' + (g.casas.some(x => x.dias) ? ' class="con-dias"' : '') + '>' + g.casas.map(f => {
    const c = casaPorId(f.casa), v = mejorDe(c, f.semana ? [f.semana] : Object.keys(c.precios)), x = { ...f, c, v, g: g.nombre }; lista.push(x);
    return '<li><a href="' + enlace(x) + '"><span data-foto>' + imagen(c.fotos[0], 1200, 'loading="lazy"') + '</span><h3>' + seguro(c.nombre) + '</h3>' + (v ? '<b>' + eur(v.total) + '</b>' : '') + '</a><p>' + (v ? 'Semana ' + larga(v.semana) + '. ' : '') + seguro(f.porque) + '</p>'
      + (f.dias && v ? '<ol>' + f.dias.map((d, i) => '<li><span>' + fecha(v.semana, i) + '</span>' + (d.sitios && d.sitios.length ? '<a href="' + enlace(x, d.sitios[0]) + '">' + seguro(d.que) + '</a>' : '<span>' + seguro(d.que) + '</span>') + '</li>').join('') + '</ol>' : '') + '</li>';
  }).join('') + '</ul></section>').join('');

  const unicas = lista.filter((x, i) => lista.findIndex(y => y.c === x.c) === i), p = document.querySelector('.pase'); let n = -1;
  function ve(i) {
    n = Math.max(0, Math.min(unicas.length - 1, i)); const x = unicas[n], sig = unicas[n + 1];
    p.innerHTML = '<span class="foto-p" data-foto>' + imagen(x.c.fotos[0], 2560) + '</span><div class="cartel"><h2>' + seguro(x.c.nombre) + '</h2>' + (x.v ? '<b>' + eur(x.v.total) + '</b>' : '') + '<p>' + seguro(x.porque) + '</p></div><div class="mandos-p"><button type="button" data-p="-1"' + (n ? '' : ' disabled') + '>Anterior</button><span>' + (n + 1) + ' de ' + unicas.length + '</span><button type="button" data-p="1"' + (sig ? '' : ' disabled') + '>Siguiente</button><a href="' + enlace(x) + '">En el mapa</a><button type="button" data-p="0">Salir</button></div>';
    if (sig) new Image().src = ancho(sig.c.fotos[0], 2560);
  }
  const abre = () => { p.hidden = false; document.body.classList.add('pasando'); ve(0); p.focus(); if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); };
  const sale = () => { if (p.hidden) return; p.hidden = true; document.body.classList.remove('pasando'); if (document.fullscreenElement) document.exitFullscreen(); boton.focus(); };
  const boton = document.querySelector('[data-presentar]'); boton.insertAdjacentHTML('afterbegin', picto('presentar')); boton.addEventListener('click', abre);
  p.addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) { if (b.dataset.p === '0') sale(); else { const d = b.dataset.p; ve(n + +d); const o = p.querySelector('[data-p="' + d + '"]'); (o.disabled ? p : o).focus(); } } });
  addEventListener('keydown', e => { if (p.hidden) return; if (e.key === 'Escape') sale(); else if (['ArrowRight', 'PageDown'].includes(e.key) || (e.key === ' ' && e.target === p)) { e.preventDefault(); ve(n + 1); } else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); ve(n - 1); } });
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) sale(); });
  let x0 = 0; p.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true }); p.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 50) ve(n + (d < 0 ? 1 : -1)); }, { passive: true });
})();
