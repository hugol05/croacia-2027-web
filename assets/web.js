/* Piezas comunes: escapar texto, rutas, pictogramas propios y tablas en el móvil. */
const seguro = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const RAIZ_WEB = document.currentScript.src.replace(/assets\/web\.js.*$/, '');
const ruta_img = s => /^https?:/.test(s) ? s : RAIZ_WEB + s;
const quieto = matchMedia('(prefers-reduced-motion: reduce)'), num = n => n.toLocaleString('es-ES');
const PICTO = {
  playas: 'M2 11C3 5.500 7.500 3 12 3s9 2.500 10 8zM11 11h2v9h7v2H4v-2h7z',
  barcos: 'M11 1h1.500l8 14H12.500v2H22l-3 5H5l-3-5h9zM10 5v10H4z',
  montanas: 'M9 4l5.500 9 2.500-4 6 11H1zM9 8.500L6.500 13l2 1.500L10 13l1.500 1z',
  parques: 'M12 1l6 8h-3l4 5h-3l4 5h-7v4h-2v-4H4l4-5H5l4-5H6z',
  pueblos: 'M9 21V7l3.500-5L16 7v4l6 4v6h-5v-4h-2v4zM2 21v-7l5-4v11zM11.500 9v3h2V9z',
  historia: 'M12 1l10 5.500V9H2V6.500zM4 10.500h3V18H4zM10.500 10.500h3V18h-3zM17 10.500h3V18h-3zM2 19.500h20V22H2z',
  noche: 'M3 3h18l-7.500 9v7.500H18V22H6v-2.500h4.500V12zM8 5.500L10 8h4l2-2.500z',
  agua: 'M1 14.500c3 0 3-2 5.500-2s2.500 2 5.500 2 3-2 5.500-2 2.500 2 5.500 2v2.500c-3 0-3-2-5.500-2s-2.500 2-5.500 2-3-2-5.500-2-2.500 2-5.500 2zM1 19.500c3 0 3-2 5.500-2s2.500 2 5.500 2 3-2 5.500-2 2.500 2 5.500 2V22c-3 0-3-2-5.500-2S15 22 12 22s-3-2-5.500-2S4 22 1 22zM12 1c3 3.500 4 5.200 4 7a4 4 0 0 1-8 0c0-1.800 1-3.500 4-7z',
  casa: 'M12 2L1.500 11H5v10h5v-6h4v6h5V11h3.500z',
  avion: 'M10.500 2.500c0-2 3-2 3 0V9l9 5.500V17l-9-2.800v4.300l2.500 2V22l-4-1.100L8 22v-1.500l2.500-2v-4.300L1.500 17v-2.500l9-5.500z',
  coche: 'M5.500 5h13L21 11v8h-3v-2H6v2H3v-8zM7 7l-1.600 4h13.200L17 7zM5 13v2h3v-2zM16 13v2h3v-2z',
  cama: 'M1 5h2.500v9H23v6h-2.500v-3h-17v3H1zM5 8.500h4.500v3.500H5zM11 8h7a5 5 0 0 1 5 4H11z',
  piscina: 'M1 14.500c3 0 3-2 5.500-2s2.500 2 5.500 2 3-2 5.500-2 2.500 2 5.500 2v2.500c-3 0-3-2-5.500-2s-2.500 2-5.500 2-3-2-5.500-2-2.500 2-5.500 2zM1 19.500c3 0 3-2 5.500-2s2.500 2 5.500 2 3-2 5.500-2 2.500 2 5.500 2V22c-3 0-3-2-5.500-2S15 22 12 22s-3-2-5.500-2S4 22 1 22zM8 11V5a3 3 0 0 1 6 0h-2a1 1 0 0 0-2 0v6zM15 11V5a3 3 0 0 1 6 0h-2a1 1 0 0 0-2 0v6z',
  comida: 'M4 1h1.500v7H7V1h1.500v7H10V1h1.500v8A3.500 3.500 0 0 1 9 12.300V23H6.500V12.300A3.500 3.500 0 0 1 4 9zM15 1c3.500 1 4.500 5.500 4.500 12.500h-2V23H15z',
  tasas: 'M4 1h16v22l-4-2.500-4 2.500-4-2.500L4 23zM8 6v2h8V6zM8 11v2h8v-2z',
  'bus o ferry': 'M4 3h16v15h-1v3h-3v-3H8v3H5v-3H4zM6.500 5.500v5h11v-5zM6.500 13v2.500H9V13zM15 13v2.500h2.500V13z',
  lista: 'M2 4h5v5H2zM9.500 5h12v3h-12zM2 15h5v5H2zM9.500 16h12v3h-12z',
  mapa: 'M1 5l7-3 8 3 7-3v17l-7 3-8-3-7 3zM9 5v12l6 2.200V7.200z',
  filtros: 'M2 4h20v3H2zM5 10.500h14v3H5zM9 17h6v3H9z',
  capas: 'M12 2l11 6-11 6L1 8zM3.500 11.500L12 16l8.500-4.500L23 13l-11 6L1 13z',
  presentar: 'M1 3h22v14H1zM3.500 5.500v9h17v-9zM10 7l5.500 3-5.500 3zM6 19h12v2.500H6z',
  estrella: 'M12 1.500l3.200 7 7.600.8-5.700 5.100 1.600 7.500L12 18l-6.700 3.900 1.600-7.500L1.200 9.300l7.600-.8z',
};
const picto = n => '<svg class="picto" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="' + (PICTO[n] || PICTO.casa) + '"/></svg>';
/* una foto que falla prueba su versión pequeña y, si tampoco, desaparece */
document.addEventListener('error', e => { const i = e.target; if (i.tagName !== 'IMG') return; if (i.dataset.b && i.src !== i.dataset.b) { i.src = i.dataset.b; return; } (i.closest('[data-foto]') || i).classList.add('rota'); }, true);
/* la foto a su tamaño justo: los portales dan la misma en varios anchos */
const ancho = (f, w) => f.src.includes('muscache') ? f.src.replace(/im_w=\d+/, 'im_w=' + (w <= 480 ? 480 : w <= 720 ? 720 : w <= 1200 ? 1200 : 2560)) : ruta_img(w > 1200 && f.g ? f.g : f.src);
const imagen = (f, w, extra = '') => '<img src="' + seguro(ancho(f, w)) + '" data-b="' + seguro(ruta_img(f.src)) + '" alt="' + seguro(f.alt || '') + '" referrerpolicy="no-referrer" decoding="async" draggable="false" ' + extra + '>';

/* en el móvil cada fila de una tabla se lee de arriba abajo, con el nombre de la columna junto al dato */
addEventListener('DOMContentLoaded', () => document.querySelectorAll('.rueda table').forEach(t => { const c = [...t.querySelectorAll('thead th')].map(x => x.textContent); t.querySelectorAll('tbody tr').forEach(f => [...f.children].forEach((d, i) => { d.dataset.l = c[i] || ''; })); }));
