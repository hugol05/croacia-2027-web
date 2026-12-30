/* Favoritas: unas pocas casas elegidas y por qué. Cada una se abre en el mapa. «Presentar» enseña las mismas a pantalla completa. */
(function () {
  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], lista = [];
  const enlace = (x, s) => 'index.html?' + (x.c.pais === 'croacia' ? '' : 'pais=' + x.c.pais + '&') + 'casa=' + x.c.id + (x.v ? '&semana=' + x.v.semana : '') + (s ? '&sitio=' + s : '');
  const fecha = (s, i) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + i); return DIAS[d.getDay()] + ' ' + d.getDate(); };
  const pinta = () => {
  lista.length = 0; const secciones = VIAJE.favoritas.map(g => '<section><h2>' + seguro(g.nombre) + '</h2>' + (g.nota ? '<p class="nota-g">' + seguro(g.nota) + '</p>' : '') + '<ul' + (g.casas.some(x => x.dias) ? ' class="con-dias"' : '') + '>' + g.casas.map(f => {
    const c = casaPorId(f.casa); if ((c.plazas || 10) < GRUPO) return ''; const v = mejorDe(c, f.semana ? [f.semana] : Object.keys(c.precios)), x = { ...f, c, v, g: g.nombre }; lista.push(x);
    return '<li>' + (f.video ? '<button type="button" class="ver-video" data-video="' + f.video + '" aria-label="Ver el vídeo de ' + seguro(c.nombre) + '"><img src="assets/video/' + f.video + '.jpg" alt=""><span>' + picto('reproducir') + 'Ver la semana</span></button>' : '') + '<a href="' + enlace(x) + '">' + (f.video ? '' : '<span data-foto>' + imagen(c.fotos[0], 1200, 'loading="lazy"') + '</span>') + '<h3>' + seguro(c.nombre) + '</h3>' + (v ? '<b>' + eur(v.total) + '</b>' : '') + '</a><p>' + (v ? 'Semana ' + larga(v.semana) + '. ' : '') + seguro(f.porque) + '</p>'
      + (f.dias && v ? '<ol>' + f.dias.map((d, i) => '<li><span>' + fecha(v.semana, i) + '</span>' + (d.sitios && d.sitios.length ? '<a href="' + enlace(x, d.sitios[0]) + '">' + seguro(d.que) + '</a>' : '<span>' + seguro(d.que) + '</span>') + '</li>').join('') + '</ol>' : '') + '</li>';
  }).join('') + '</ul></section>');
  secciones.splice(1, 0, '<section class="baratos"><h2>Las más baratas</h2><p>Por persona, con casa, avión y coche o ferry, y comida.</p><div class="segmentos" role="group" aria-label="Filtrar">' + [['todas', 'Todas'], ['piscina', 'Con piscina'], ['kvarner', 'Zona de Rijeka'], ['italia', 'Italia']].map(([k, n], i) => '<button type="button" data-f="' + k + '" aria-pressed="' + !i + '">' + n + '</button>').join('') + '</div><ol></ol></section>');
  document.querySelector('.favoritas').innerHTML = secciones.join('');

  /* de menos a más, por persona y todo incluido, cada casa en su semana más barata */
  const PAIS = { croacia: 'Croacia', albania: 'Albania', montenegro: 'Montenegro', agadir: 'Marruecos', italia: 'Italia', creta: 'Creta' }, orden = VIAJE.casas.filter(c => c.fotos.length).map(c => ({ c, v: mejorDe(c, Object.keys(c.precios)) })).filter(x => x.v && x.v.total).sort((a, b) => a.v.total - b.v.total);
  const PASA = { todas: () => true, piscina: c => c.piscina === 'privada' || c.piscina === 'compartida', kvarner: c => c.zona === 'kvarner', italia: c => c.pais === 'italia' }, cabe = document.querySelector('.baratos ol');
  const baratas = k => { cabe.innerHTML = orden.filter(x => PASA[k](x.c)).slice(0, 10).map(x => '<li><a href="' + enlace(x) + '"><span data-foto>' + imagen(x.c.fotos[0], 480, 'loading="lazy"') + '</span><h3>' + seguro(x.c.nombre) + '</h3><span class="donde">' + seguro([x.c.lugar, PAIS[x.c.pais]].join(', ')) + '</span><span class="tiene">' + [x.c.piscina === 'privada' || x.c.piscina === 'compartida' ? 'Piscina ' + x.c.piscina : '', x.c.camas && x.c.camas < GRUPO ? 'Cama para ' + x.c.camas + ' de los ' + GRUPO : ''].filter(Boolean).join('. ') + '</span><span class="cuando">' + corta(x.v.semana) + ' de julio' + (x.v.barco ? ', en ferry' : '') + '</span><b>' + eur(x.v.total) + '</b></a></li>').join(''); };
  baratas('todas'); document.querySelector('.baratos .segmentos').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; b.parentNode.querySelectorAll('button').forEach(o => o.setAttribute('aria-pressed', o === b)); baratas(b.dataset.f); });

  document.querySelectorAll('[data-video]').forEach(b => b.addEventListener('click', () => ve_video(b.dataset.video)));
  };
  const cine = document.querySelector('.cine'), peli = cine.querySelector('video');
  const ve_video = v => { peli.src = 'assets/video/' + v + '.mp4'; peli.poster = 'assets/video/' + v + '.jpg'; cine.showModal(); peli.play().catch(() => {}); if (cine.requestFullscreen) cine.requestFullscreen().catch(() => {}); };
  const somos = document.querySelector('.somos-f'), botones = () => { somos.innerHTML = [8, 9].map(n => '<button type="button" data-n="' + n + '" aria-pressed="' + (n === GRUPO) + '">Somos ' + n + '</button>').join(''); };
  somos.addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (!b) return; ponGrupo(+b.dataset.n); botones(); pinta(); });
  botones(); pinta();
  const cierra = () => { if (cine.open) cine.close(); }; cine.querySelector('button').addEventListener('click', cierra); peli.addEventListener('ended', cierra);
  cine.addEventListener('close', () => { peli.pause(); peli.removeAttribute('src'); peli.load(); if (document.fullscreenElement) document.exitFullscreen(); }); document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) cierra(); });

  const p = document.querySelector('.pase'); let n = -1;
  function ve(i) {
    const unicas = lista.filter((x, i) => lista.findIndex(y => y.c === x.c) === i); n = Math.max(0, Math.min(unicas.length - 1, i)); const x = unicas[n], sig = unicas[n + 1];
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
