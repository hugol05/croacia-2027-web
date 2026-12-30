/* El mapa: casas con su precio, sitios por capas, filtros y ficha.
   Las casas y los sitios son etiquetas HTML colocadas a cada paso sobre MapLibre: así dos nunca se pisan
   (los precios que chocan se juntan en «3 desde 593 €» y se separan al acercarse). */
(function () {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const movil = matchMedia('(max-width: 820px)'), caja = $('#mapa'), capaHTML = $('.etiquetas'), ficha = $('.ficha-m'), mini = $('.mini'), lista = $('.lista'), aviso = $('.aviso');
  const CAPAS = { playas: 'Playas', barcos: 'Barcos', montanas: 'Montañas y rutas', parques: 'Parques', pueblos: 'Pueblos', historia: 'Historia', noche: 'Noche', agua: 'Agua' };
  const NOMBRE_PAIS = { croacia: [16.35, 45.62, 'Croacia'], albania: [20.15, 40.95, 'Albania'], montenegro: [19.35, 42.88, 'Montenegro'], agadir: [-8.55, 30.75, 'Marruecos'], italia: [12.6, 42.6, 'Italia'], creta: [24.9, 34.75, 'Creta'] };

  const ZONAS = Object.fromEntries((VIAJE.zonas || []).map(z => [z.id, z]));

  /* ── estado y dirección: todo lo elegido viaja en la URL ── */
  const VACIO = { pais: 'croacia', zona: '', semana: '', max: 0, origen: '', tipo: '', piscina: '', playa: 0, camas: '', capas: Object.keys(CAPAS).join('.'), vista: '', fondo: '' };
  const deURL = () => new URLSearchParams(location.search || (location.hash.startsWith('#?') ? location.hash.slice(1) : ''));
  const q0 = deURL(), f = { ...VACIO }; let sel = null, zonaAbierta = null;
  { const q = deURL(); for (const k in f) if (q.has(k)) f[k] = typeof VACIO[k] === 'number' ? +q.get(k) || 0 : q.get(k); if (!VIAJE.paises[f.pais]) f.pais = 'croacia'; if (f.semana && !VIAJE.semanas[f.semana]) f.semana = ''; if (f.zona && (ZONAS[f.zona] || {}).pais !== f.pais) f.zona = ''; }
  function aURL() {
    const q = new URLSearchParams(); for (const k in f) if (f[k] !== VACIO[k]) q.set(k, f[k]); if (GRUPO !== 8) q.set('n', GRUPO); if (sel) q.set('casa', sel.c.id); 
    const s = q.toString().replace(/%2C/g, ',');
    try { history.replaceState(null, '', location.pathname + (s ? '?' + s : '')); } catch (e) { location.replace('#?' + s); } /* abierto con doble clic, el navegador solo deja tocar la almohadilla */
  }

  /* ── qué casas quedan ── */
  const semanasDe = p => Object.keys(VIAJE.semanas).filter(s => VIAJE.casas.some(c => c.pais === p && precioCasa(c, s)));
  const cumple = c => (!f.zona || c.zona === f.zona) && (!f.tipo || c.tipo === f.tipo) && (!f.piscina || f.piscina.split(',').includes(c.piscina || '?')) && (!f.camas || c.camas >= GRUPO) && (!f.playa || (c.mp && c.mp[0] <= f.playa));
  let R = [], sinVuelo = [];
  function calcula() {
    R = []; sinVuelo = [];
    for (const c of VIAJE.casas) {
      if (!cumple(c)) continue;
      const S = f.semana && semanasDe(c.pais).includes(f.semana) ? [f.semana] : f.semana && c.pais === f.pais ? [f.semana] : Object.keys(c.precios), v = mejorDe(c, S, f.origen);
      if (v) { if (!f.max || Math.round(v.total) <= f.max) R.push(v); } else if (S.some(s => precioCasa(c, s))) sinVuelo.push(c);
    }
    R.sort((a, b) => a.total - b.total);
  }
  const aqui = () => R.filter(v => v.casa.pais === f.pais);

  /* ── mapa ── */
  const NOMBRE = ['coalesce', ['get', 'name:es'], ['get', 'name:latin'], ['get', 'name']], POB = (id, cl, min, tam, extra) => ({ id, type: 'symbol', source: 'ofm', 'source-layer': 'place', minzoom: min, filter: ['match', ['get', 'class'], cl, true, false], layout: { 'text-field': NOMBRE, 'text-font': ['Noto Sans Regular'], 'text-size': tam, 'text-max-width': 8, 'text-padding': 6, ...extra }, paint: {} });
  const via = (id, cl, min, ancho, color) => ({ id, type: 'line', source: 'ofm', 'source-layer': 'transportation', minzoom: min, filter: ['match', ['get', 'class'], cl, true, false], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': color, 'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], 6, ancho * .5, 10, ancho * 1.3, 14, ancho * 5] } });
  const estilo = {
    version: 8, glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: {
      sat: { type: 'raster', tiles: ['https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/{z}/{y}/{x}.jpg'], tileSize: 256, maxzoom: 14, attribution: '<a href="https://s2maps.eu" target="_blank" rel="noopener">Sentinel-2 cloudless</a> de EOX IT Services GmbH, con datos Copernicus Sentinel de 2024 modificados (CC BY-NC-SA)' },
      ofm: { type: 'vector', url: 'https://tiles.openfreemap.org/planet', attribution: '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © OpenMapTiles, © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' },
      paises: { type: 'geojson', data: CONTORNOS, tolerance: .2 }, viaje: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
    },
    layers: [
      { id: 'base', type: 'background', paint: { 'background-color': '#0c2b3e' } },
      { id: 'sat', type: 'raster', source: 'sat', paint: { 'raster-saturation': .1, 'raster-brightness-min': .13, 'raster-contrast': .12, 'raster-fade-duration': 150 } },
      { id: 'mar', type: 'fill', source: 'ofm', 'source-layer': 'water', paint: { 'fill-color': '#2f86ad', 'fill-opacity': .5, 'fill-antialias': false } }, /* aclara el mar, que el satélite da casi negro */
      { id: 'm-suelo', type: 'background', paint: { 'background-color': '#f4f8f3' } },
      { id: 'm-bosque', type: 'fill', source: 'ofm', 'source-layer': 'landcover', filter: ['match', ['get', 'class'], ['wood', 'forest'], true, false], paint: { 'fill-color': '#d3e8d5' } },
      { id: 'm-parque', type: 'fill', source: 'ofm', 'source-layer': 'park', paint: { 'fill-color': '#c3e2c9', 'fill-opacity': .6 } },
      { id: 'm-pueblo', type: 'fill', source: 'ofm', 'source-layer': 'landuse', filter: ['==', ['get', 'class'], 'residential'], paint: { 'fill-color': '#e5e9e4' } },
      { id: 'm-agua', type: 'fill', source: 'ofm', 'source-layer': 'water', paint: { 'fill-color': '#a9d6e5' } },
      via('m-menor', ['minor', 'service', 'track'], 11, .5, '#ffffff'), via('m-secundaria', ['secondary', 'tertiary'], 8.5, .8, '#ffffff'), via('m-principal', ['primary', 'trunk'], 7, 1.1, '#f0b429'), via('m-autopista', ['motorway'], 5, 1.7, '#e2703a'),
      { id: 'pais-fondo', type: 'fill', source: 'paises', paint: { 'fill-color': '#008053', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 6, .34, 8.6, .1, 10, 0] } },
      { id: 'pais-borde', type: 'line', source: 'paises', paint: { 'line-color': '#fff', 'line-width': ['interpolate', ['linear'], ['zoom'], 4, 1, 8, 2.2, 11, 1], 'line-opacity': ['interpolate', ['linear'], ['zoom'], 8, .95, 10, 0] } },
      { id: 'viaje-funda', type: 'line', source: 'viaje', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#fff', 'line-width': 9 } },
      { id: 'viaje', type: 'line', source: 'viaje', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#008053', 'line-width': 5 } },
      POB('l-aldea', ['village', 'hamlet', 'suburb'], 10.2, 13), POB('l-villa', ['town'], 8.2, ['interpolate', ['linear'], ['zoom'], 8, 13, 12, 17]), POB('l-ciudad', ['city'], 5.5, ['interpolate', ['linear'], ['zoom'], 6, 13, 11, 21]),
    ],
  };
  const INICIO = { croacia: [[13.4, 43.2], [17.3, 45.5]] };
  const map = window.mapa = new maplibregl.Map({ container: caja, style: estilo, center: [15.2, 44.5], zoom: 6.6, minZoom: 3, maxZoom: 15.5, attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false, renderWorldCopies: false, locale: { 'AttributionControl.ToggleAttribution': 'Ver de quién es el mapa', 'Map.Title': 'Mapa' } });
  map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right'); map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation();
  function fondo(m) {
    f.fondo = m === 'mapa' ? 'mapa' : ''; const esMapa = !!f.fondo; caja.classList.toggle('claro', esMapa); capaHTML.classList.toggle('claro', esMapa);
    if (map.getLayer('sat')) {
      for (const l of estilo.layers) { if (l.id.startsWith('m-')) map.setLayoutProperty(l.id, 'visibility', esMapa ? 'visible' : 'none'); if (l.id.startsWith('l-')) { map.setPaintProperty(l.id, 'text-color', esMapa ? '#1f3b32' : '#fff'); map.setPaintProperty(l.id, 'text-halo-color', esMapa ? '#fff' : 'rgba(4,28,40,.85)'); map.setPaintProperty(l.id, 'text-halo-width', 1.5); } }
      for (const l of ['sat', 'mar']) map.setLayoutProperty(l, 'visibility', esMapa ? 'none' : 'visible'); map.setPaintProperty('pais-borde', 'line-color', esMapa ? '#008053' : '#fff'); map.setPaintProperty('pais-fondo', 'fill-opacity', ['interpolate', ['linear'], ['zoom'], 6, esMapa ? .2 : .34, 8.6, esMapa ? .06 : .1, 10, 0]);
    }
    $$('[data-fondo]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.fondo === 'mapa') === esMapa));
  }
  map.on('style.load', () => fondo(f.fondo));
  /* si el satélite falla se vuelve a pedir; a la tercera, el fondo pasa a mapa para no quedarse a oscuras */
  let reintento = 0, vueltas = 0;
  map.on('error', e => { if (e.sourceId !== 'sat' || reintento || f.fondo) return; reintento = setTimeout(() => { reintento = 0; if (++vueltas > 3) fondo('mapa'); else { map.removeLayer('sat'); map.removeSource('sat'); map.addSource('sat', estilo.sources.sat); map.addLayer(estilo.layers.find(l => l.id === 'sat'), 'mar'); }; }, 2500 * (vueltas + 1)); });
  map.on('idle', () => { if (!reintento) vueltas = 0; });
  map.getCanvasContainer().append(capaHTML); /* dentro del mapa: arrastrar o hacer zoom encima de un precio también mueve el mapa */

  /* ── el hueco libre: lo que no tapan los paneles ── */
  function hueco() {
    const W = innerWidth, H = innerHeight, r = s => { const e = $(s); return e && !e.hidden && e.offsetParent !== null ? e.getBoundingClientRect() : null; };
    const h = { top: 12, left: 12, right: 12, bottom: 12 }, arriba = r('.mando'), abajo = r('.semanas'), izq = r('.capas'), fic = !ficha.hidden && ficha.getBoundingClientRect();
    if (arriba) h.top = arriba.bottom + 12; if (abajo) h.bottom = H - abajo.top + 12;
    const vis = r('.vistas'); if (vis) { if (movil.matches) h.top = vis.bottom + 8; else h.bottom = Math.max(h.bottom, H - vis.top + 6); }
    if (movil.matches) { if (fic) h.bottom = Math.max(h.bottom, H - (H - ficha.offsetHeight) + 14); }
    else { if (izq) h.left = izq.right + 12; if (fic) h.right = ficha.offsetWidth + 28; else h.right = 24; }
    return h;
  }
  const ETI = { top: 30, left: 62, right: 62, bottom: 30 }; /* media etiqueta: el precio entero dentro, no solo su punto */
  function encuadra(puntos, o = {}) {
    if (!puntos.length) return; const b = new maplibregl.LngLatBounds(); puntos.forEach(p => b.extend(p)); const h = hueco(), p = {}; for (const k in h) p[k] = h[k] + ETI[k];
    const W = innerWidth, H = innerHeight; if (p.left + p.right > W - 60) p.left = p.right = 30; if (p.top + p.bottom > H - 60) p.bottom = H - p.top - 80;
    map.fitBounds(b, { padding: p, maxZoom: 10.5, duration: quieto.matches || o.ya ? 0 : 1100, essential: true, ...o });
  }
  function centra(ll, zoom, o = {}) {
    const h = hueco(), x = (h.left + innerWidth - h.right) / 2 - innerWidth / 2, y = (h.top + innerHeight - h.bottom) / 2 - innerHeight / 2;
    map.easeTo({ center: ll, zoom: zoom || map.getZoom(), offset: [x, y], duration: quieto.matches ? 0 : 700, essential: true, ...o });
  }
  const tapada = ll => { const p = map.project(ll), h = hueco(); return p.x < h.left + 50 || p.x > innerWidth - h.right - 50 || p.y < h.top + 26 || p.y > innerHeight - h.bottom - 26; };
  const puntosPais = p => { const l = R.filter(v => v.casa.pais === p); return (l.length ? l.map(v => v.casa) : VIAJE.casas.filter(c => c.pais === p)).map(c => c.ll); };

  /* ── etiquetas ── */
  const nodos = new Map(); let marcado = null, viajeA = null;
  const nodo = (k, clase, crea) => { let n = nodos.get(k); if (!n) { n = document.createElement(clase.startsWith('rot') ? 'div' : 'button'); if (n.tagName === 'BUTTON') n.type = 'button'; crea && crea(n); capaHTML.append(n); nodos.set(k, n); } n.usado = true; if (n.clase !== clase) { n.className = clase; n.clase = clase; } return n; };
  const pon = (n, p, z) => { n.style.transform = 'translate(' + Math.round(p.x) + 'px,' + Math.round(p.y) + 'px) translate(-50%,-50%)'; if (n.zz !== z) { n.style.zIndex = z; n.zz = z; } };
  const txt = (n, s, html) => { if (n.txt !== s) { n.txt = s; if (html) n.innerHTML = s; else n.textContent = s; } };
  const choca = (a, b) => Math.abs(a.x - b.x) * 2 < a.w + b.w + 6 && Math.abs(a.y - b.y) * 2 < a.h + b.h + 6;
  let grupos = [];
  function coloca() {
    const W = innerWidth, H = innerHeight, z = map.getZoom(), dentro = p => p.x > -80 && p.y > -40 && p.x < W + 80 && p.y < H + 40;
    nodos.forEach(n => { n.usado = false; });
    /* precios: del más barato al más caro; el que pisa a otro se une a él */
    grupos = []; const A = movil.matches ? 70 : 76, AG = movil.matches ? 132 : 146;
    const v0 = sel && (sel.op || { casa: sel.c }), l = v0 ? [v0, ...R.filter(v => v.casa !== sel.c)] : R;
    for (const v of l) {
      const p = map.project(v.casa.ll); if (!dentro(p)) continue; const yo = { x: p.x, y: p.y, w: A, h: 38, l: [v], fijo: v === v0 };
      const g = grupos.find(g => !g.fijo && choca(g, yo)); if (g) { g.l.push(v); g.w = AG; } else grupos.push(yo);
    }
    for (let k = 0, cambia = true; cambia && k < 6; k++) { cambia = false; for (let i = 0; i < grupos.length; i++) for (let j = grupos.length - 1; j > i; j--) if (!grupos[i].fijo && choca(grupos[i], grupos[j])) { grupos[i].l.push(...grupos[j].l); grupos[i].w = AG; grupos.splice(j, 1); cambia = true; } }
    const puestas = [], ele = grupos.find(g => g.fijo); if (ele) for (const g of grupos) if (g !== ele && choca(g, ele)) g.y = ele.y + (g.y < ele.y ? -44 : 44); /* la elegida no tapa a sus vecinas: se apartan */
    for (const g of grupos) {
      const v = g.l[0], n = nodo('c' + v.casa.id, 'precio-m' + (g.l.length > 1 ? ' varios' : '') + (g.fijo ? ' elegida' : '') + (marcado && g.l.some(x => x.casa.id === marcado) ? ' marcada' : ''), n => { n.dataset.casa = v.casa.id; }); n.g = g;
      txt(n, g.l.length > 1 ? g.l.length + ' desde ' + eur(v.total) : v.total ? eur(v.total) : 'sin vuelo'); if (g.l.length === 1 && n.ari !== v.casa.nombre) { n.ari = v.casa.nombre; n.setAttribute('aria-label', v.casa.nombre + ', ' + n.txt); } else if (g.l.length > 1 && n.ari) { n.ari = ''; n.removeAttribute('aria-label'); }
      pon(n, g, g.fijo ? 40 : 20); puestas.push(g);
    }
    /* del trayecto elegido, el aeropuerto */
    if (viajeA) { const p = map.project(viajeA.ll), n = nodo('aero', 'aero'); txt(n, picto('avion') + '<span>' + seguro(viajeA.n) + '</span>', true); if (dentro(p)) { pon(n, p, 38); puestas.push({ x: p.x, y: p.y, w: n.offsetWidth || 120, h: 38 }); } else n.usado = false; }
    /* sitios: solo donde caben; el nombre aparece al acercarse */
    const on = f.capas.split('.');
    for (const s of SITIOS) {
      const luce = marcado === s.id, cerca = sel && sel.cerca && sel.cerca.has(s.id); if (!luce && (!on.includes(s.capa) || z < (s.top ? 6.2 : cerca ? 8 : 9))) continue;
      const p = map.project(s.ll); if (!dentro(p)) continue;
      const nombre = luce || z >= (s.top ? 8.6 : 10.2), vis = s.foto && z >= 8.8 && (movil.matches || p.x > 256) && (s.top || cerca || z >= 11.5) && { x: p.x, y: p.y, w: 112, h: 98, foto: true }, con = { x: p.x + (nombre ? s.w / 2 - 15 : 0), y: p.y, w: nombre ? s.w : 30, h: 30 }, solo = { x: p.x, y: p.y, w: 30, h: 30 };
      const hay = q => puestas.some(o => choca(o, q)), usa = vis && !hay(vis) ? vis : luce || !hay(con) ? con : !hay(solo) ? solo : null; if (!usa) continue;
      const n = nodo('s' + s.id, 'sitio-m' + (usa.foto ? ' con-foto' : usa === solo || !nombre ? ' mudo' : '') + (luce ? ' marcada' : ''), n => { n.dataset.sitio = s.id; n.innerHTML = picto(s.capa) + '<span>' + seguro(s.n) + '</span>'; n.setAttribute('aria-label', s.n); });
      if (usa.foto && !n.img) { n.img = true; n.insertAdjacentHTML('afterbegin', chica(s)); }
      n.style.transform = 'translate(' + Math.round(p.x - (usa.foto ? 56 : 15)) + 'px,' + Math.round(p.y - (usa.foto ? 49 : 15)) + 'px)'; if (n.zz !== (luce ? 45 : 10)) { n.zz = luce ? 45 : 10; n.style.zIndex = n.zz; } puestas.push(usa);
    }
    if (z >= 6.4 && z < 9.3) for (const k in ZONAS) { const o = ZONAS[k]; if (!o.ll || f.zona === k) continue; const p = map.project(o.ll); if (!dentro(p)) continue; const n = nodo('z' + k, 'zona-m', n => { n.dataset.zona = k; n.textContent = o.n; }), w = o.n.length * 9.5 + 26, q = [0, -44, 44, -88, 88].map(d => ({ x: p.x, y: p.y + d, w, h: 34 })).find(q => !puestas.some(o => choca(o, q))); if (q) { pon(n, q, 12); puestas.push(q); } else n.usado = false; }
    if (z < 7.6) for (const k in NOMBRE_PAIS) { const [x, y, t] = NOMBRE_PAIS[k], p = map.project([x, y]); if (!dentro(p)) continue; const n = nodo('p' + k, 'pais-m' + (k === f.pais ? ' este' : ''), n => { n.dataset.pais = k; n.textContent = t; }); if (!puestas.some(o => choca(o, { x: p.x, y: p.y, w: t.length * 17, h: 30 }))) pon(n, p, 5); else n.usado = false; }
    nodos.forEach(n => { if (n.hid === n.usado) { n.hid = !n.usado; n.hidden = n.hid; } else if (n.hid === undefined) { n.hid = !n.usado; n.hidden = n.hid; } });
  }
  const SITIOS = [...VIAJE.sitios].sort((a, b) => !!b.top - !!a.top || !!b.foto - !!a.foto), porId = Object.fromEntries(SITIOS.map(s => [s.id, s]));
  { const c = document.createElement('canvas').getContext('2d'); const mide = () => { c.font = '650 16px Archivo, sans-serif'; SITIOS.forEach(s => { s.w = Math.ceil(c.measureText(s.n).width) + 46; }); }; mide(); document.fonts && document.fonts.load('650 16px Archivo').then(() => { mide(); coloca(); }); }
  map.on('move', coloca); map.on('resize', coloca);
  /* al pasear por el mapa, el país que manda es el que se tiene delante */
  map.on('moveend', e => {
    if (!e.originalEvent) return; const h = hueco(), m = map.unproject([(h.left + innerWidth - h.right) / 2, (h.top + innerHeight - h.bottom) / 2]);
    const d = p => Math.min(...VIAJE.casas.filter(c => c.pais === p).map(c => (c.ll[0] - m.lng) ** 2 + (c.ll[1] - m.lat) ** 2)), k = Object.keys(VIAJE.paises).sort((a, b) => d(a) - d(b))[0];
    if (k !== f.pais && d(k) < 6 && !zonaAbierta) { f.pais = k; f.zona = ''; if (f.semana && !semanasDe(k).includes(f.semana)) f.semana = ''; pinta(); }
  });

  /* ── mandos ── */
  const topes = () => { const l = VIAJE.casas.filter(c => c.pais === f.pais).map(c => mejorDe(c, Object.keys(c.precios), f.origen)).filter(Boolean).map(v => v.total); return l.length ? [Math.floor(Math.min(...l) / 10) * 10 + 10, Math.ceil(Math.max(...l) / 10) * 10] : [500, 900]; };
  const op = (k, v, t, multi) => { const on = multi ? f[k].split(',').includes(v) : String(f[k] || '') === v; return '<button type="button" class="op" data-k="' + k + '" data-v="' + v + '"' + (multi ? ' data-multi' : '') + ' aria-pressed="' + on + '">' + t + '</button>'; };
  const zonasDe = p => Object.values(ZONAS).filter(z => z.pais === p && VIAJE.casas.some(c => c.zona === z.id));
  const FILTROS = {
    zona: ['Zona', () => f.zona ? ZONAS[f.zona].n : 'Zona', () => op('zona', '', 'Todas') + zonasDe(f.pais).map(z => op('zona', z.id, z.n)).join('')],
    max: ['Precio', () => f.max ? 'Hasta ' + eur(f.max) : 'Precio', () => { const [a, b] = topes(); return '<label class="barra"><output>' + (f.max ? 'Hasta ' + eur(f.max) : 'Sin tope') + '</output><input type="range" min="' + a + '" max="' + b + '" step="10" value="' + (f.max || b) + '" aria-label="Precio máximo por persona"></label>'; }],
    origen: ['Salida', () => f.origen ? 'Desde ' + VIAJE.origenes[f.origen] : 'Salida', () => op('origen', '', 'Cualquiera') + Object.entries(VIAJE.origenes).filter(o => VIAJE.llegar.some(l => l.pais === f.pais && l.o === o[0])).map(o => op('origen', o[0], o[1])).join('')],
    tipo: ['Tipo', () => ({ casa: 'Villa o casa entera', apartamento: 'Apartamento' }[f.tipo] || 'Tipo'), () => op('tipo', '', 'Todo') + op('tipo', 'casa', 'Villa o casa entera') + op('tipo', 'apartamento', 'Apartamento')],
    piscina: ['Piscina', () => f.piscina ? 'Piscina ' + f.piscina.split(',').map(x => ({ no: 'no' }[x] || x)).join(' o ') : 'Piscina', () => op('piscina', 'privada', 'Privada', 1) + op('piscina', 'compartida', 'Compartida', 1) + op('piscina', 'no', 'Sin piscina', 1)],
    playa: ['Playa en coche', () => f.playa ? 'Playa a ' + f.playa + ' min' : 'Playa', () => op('playa', '', 'Da igual') + [5, 10, 20, 30].map(n => op('playa', String(n), n + ' min')).join('')],
    camas: ['Camas', () => f.camas ? 'Todos en cama de verdad' : 'Camas', () => op('camas', '', 'Da igual') + op('camas', '1', 'De verdad para los ' + LETRAS[GRUPO])],
  };
  const pastillas = $('.pastillas'), cuadro = $('.cuadro'); let abierto = null;
  const activos = () => Object.keys(FILTROS).filter(k => f[k]).length;
  function mandos() {
    pastillas.innerHTML = movil.matches ? '<button type="button" class="pastilla' + (activos() ? ' on' : '') + '" data-f="todo" aria-expanded="' + (abierto === 'todo') + '">' + (activos() ? '' : picto('filtros')) + 'Filtros' + (activos() ? ' (' + activos() + ')' : '') + '</button>'
      : Object.entries(FILTROS).map(([k, x]) => '<button type="button" class="pastilla' + (f[k] ? ' on' : '') + '" data-f="' + k + '" aria-expanded="' + (abierto === k) + '">' + x[1]() + '</button>').join('') + (activos() ? '<button type="button" class="pastilla quita" data-limpia>Quitar filtros</button>' : '');
    $('.somos').innerHTML = [8, 9].map(n => '<button type="button" data-somos="' + n + '" aria-pressed="' + (n === GRUPO) + '"><span class="w">Somos\u00a0</span>' + n + '</button>').join('');
    $('.paises:not(.somos)').innerHTML = Object.entries(VIAJE.paises).map(p => '<button type="button" data-pais="' + p[0] + '" aria-pressed="' + (p[0] === f.pais) + '">' + p[1] + '</button>').join('');
    if (abierto) dibujaCuadro();
  }
  function dibujaCuadro() {
    const k = abierto, foco = document.activeElement && document.activeElement.closest('.cuadro') && [document.activeElement.dataset.k, document.activeElement.dataset.v];
    cuadro.innerHTML = k === 'todo' ? Object.entries(FILTROS).map(([n, x]) => '<fieldset><legend>' + x[0] + '</legend>' + x[2]() + '</fieldset>').join('') + '<div class="pie-c">' + (activos() ? '<button type="button" class="pastilla" data-limpia>Quitar filtros</button>' : '') + '<button type="button" class="pastilla on" data-cierra>Ver ' + cuantas() + '</button></div>' : FILTROS[k][2]();
    cuadro.hidden = false;
    if (k !== 'todo') { const b = $('[data-f="' + k + '"]', pastillas).getBoundingClientRect(); cuadro.style.left = Math.min(b.left, innerWidth - cuadro.offsetWidth - 14) + 'px'; cuadro.style.top = b.bottom + 8 + 'px'; } else cuadro.style.left = cuadro.style.top = '';
    if (foco) { const e = $('[data-k="' + foco[0] + '"][data-v="' + foco[1] + '"]', cuadro); if (e) e.focus(); }
  }
  const cierraCuadro = () => { if (!abierto) return; abierto = null; cuadro.hidden = true; mandos(); };
  const cuantas = () => { const n = aqui().length; return n + (n === 1 ? ' casa' : ' casas'); };
  const semanas = $('.semanas');
  function dibujaSemanas() {
    const S = semanasDe(f.pais), g = f.semana, min = s => { const l = VIAJE.casas.filter(c => c.pais === f.pais && cumple(c)).map(c => mejorDe(c, [s], f.origen)).filter(v => v && (!f.max || Math.round(v.total) <= f.max)); return l.length ? Math.min(...l.map(v => v.total)) : 0; };
    semanas.style.setProperty('--n', S.length + 1);
    semanas.innerHTML = '<button type="button" data-semana="" aria-pressed="' + !g + '"><b>Julio</b><span>entero</span></button>' + S.map(s => { const m = min(s); return '<button type="button" data-semana="' + s + '" aria-pressed="' + (s === g) + '"' + (m || s === g ? '' : ' disabled') + ' aria-label="' + larga(s) + (m ? ', desde ' + eur(m) : ', nada') + '"><b>' + corta(s) + '</b><span>' + (m ? eur(m) : 'nada') + '</span></button>'; }).join('');
  }
  function pinta() {
    if (mini.dataset.tipo === 'casa') quitaMini(); calcula(); mandos(); dibujaSemanas(); coloca(); const l = aqui(), sv = sinVuelo.filter(c => c.pais === f.pais).length;
    $('.cuenta-m').innerHTML = l.length ? '<b>' + cuantas() + '</b> desde ' + eur(l[0].total) : '<b>Ninguna casa</b> con esto';
    $('.sin-vuelo').hidden = !sv; $('.sin-vuelo').textContent = sv ? 'y ' + sv + (sv === 1 ? ' más sin vuelo con precio' : ' más sin vuelo con precio') : '';
    $$('.capas [data-capa]').forEach(b => b.setAttribute('aria-pressed', f.capas.split('.').includes(b.dataset.capa)));
    if (f.vista === 'lista') dibujaLista(); aURL();
  }

  /* ── la misma búsqueda, en lista ── */
  const tarjeta = v => { const c = v.casa; return '<li><button type="button" class="tarjeta" data-casa="' + c.id + '"><span data-foto>' + imagen(c.fotos[0], 720, 'loading="lazy"') + '</span><b>' + eur(v.total) + '</b><strong>' + seguro(c.nombre) + '</strong><span>' + seguro([c.lugar, corta(v.semana) + ' julio', v.barco ? 'en ferry' : '', /ida$/.test(c.piscina || '') || c.piscina === 'privada' ? 'piscina ' + c.piscina : '', madruga(v)].filter(Boolean).join(', ')) + '</span></button></li>'; };
  function dibujaLista() { const l = aqui(); $('ul', lista).innerHTML = l.map(tarjeta).join('') || '<li class="nada">Ninguna casa encaja. Quitad algún filtro.</li>'; }
  function vista(v) { f.vista = v; lista.hidden = v !== 'lista'; document.body.classList.toggle('en-lista', v === 'lista'); $('[data-vista]').innerHTML = v === 'lista' ? picto('mapa') + 'Mapa' : picto('lista') + 'Lista'; pinta(); if (v !== 'lista') map.resize(); }

  /* ── foto pequeña, abajo; crece al pasar por ella o al tocarla ── */
  function asoma(html, tipo) { mini.innerHTML = html; mini.dataset.tipo = tipo; mini.classList.remove('grande'); mini.hidden = false; }
  const quitaMini = () => { mini.hidden = true; mini.classList.remove('grande'); };
  const miniCasa = v => asoma('<span class="foto-m" data-foto>' + imagen(v.casa.fotos[0], 1200) + '</span><span class="pie-m"><b>' + seguro(v.casa.nombre) + '</b><span>' + seguro(v.casa.lugar) + (v.total ? ', ' + eur(v.total) + (madruga(v) ? ', ' + madruga(v) : '') : '') + '</span></span>', 'casa');
  function miniSitio(s) {
    const m = sel && (sel.c.cerca || []).find(x => x[0] === s.id);
    const F = s.fotos || (s.foto ? [s.foto] : []);
    asoma((s.foto ? '<span class="foto-m" data-foto>' + imagen(s.foto, 1600) + '</span>' + (F.length > 1 ? '<span class="tiras">' + F.map((x, i) => '<button type="button" data-mf="' + i + '" data-s="' + seguro(s.id) + '" aria-label="Foto ' + (i + 1) + '" aria-pressed="' + !i + '">' + imagen({ ...x, src: x.m || x.src, alt: '' }, 480) + '</button>').join('') + '</span>' : '') : '') + '<span class="pie-m"><b>' + seguro(s.n) + '</b><span>' + seguro(s.frase || '') + '</span>' + (m || s.precio ? '<span>' + seguro([m && m[1] + ' min en coche desde la casa', s.precio, s.dur].filter(Boolean).join(' · ')) + '</span>' : '') + (s.url ? '<a href="' + seguro(s.url) + '" target="_blank" rel="noopener noreferrer">Ver precios y reservas</a>' : '') + '</span>', 'sitio');
  }

  /* ── ficha de una casa ── */
  const camas = c => c.camas == null ? 'La ficha no aclara cuántas camas son de verdad' : c.camas >= GRUPO ? 'Cama de verdad para los ' + LETRAS[GRUPO] : c.camas + ' en cama, ' + (GRUPO - c.camas) + ' en sofá cama';
  const mas = '<svg class="picto" viewBox="0 0 24 24" aria-hidden="true"><path class="v" d="M10.5 3h3v18h-3z"/><path d="M3 10.5h18v3H3z"/></svg>';
  const PISCINA = { privada: 'Piscina privada', compartida: 'Piscina compartida', no: 'Sin piscina', 'sin aclarar': 'Piscina, sin aclarar si es privada', 'sin confirmar': 'Piscina sin confirmar' };
  function forma(o, on) {
    const quien = o.propio ? seguro(VIAJE.origenes[o.o]) + (o.barco ? ' – Barcelona, y ferry de noche' : ', por carretera') : seguro(VIAJE.origenes[o.o]) + ' – ' + seguro(puerta(o.e));
    const como = o.propio ? picto('barcos') + eur(o.c) + '<span>' + horas(o.puerta) + ' en total</span>' + (o.cama8 ? '<strong>En butaca. Con camarote, unos ' + eur(o.cama8) + ' más</strong>' : '') : (o.sin ? '' : picto('avion') + eur(o.v)) + (o.modo === 'bus' ? picto('bus o ferry') + 'bus y coche' : o.hc ? picto('coche') + horas(o.hc) : '') + (o.puerta ? '<span>' + horas(o.puerta) + ' en total</span>' : '');
    const nota = [o.rapida && 'Más rápida', madruga(o)].filter(Boolean).join(', ');
    return '<button type="button" data-o="' + o.id + '" aria-pressed="' + on + '"' + (o.sin ? ' disabled' : '') + '><span class="ruta">' + quien + '</span><b>' + (o.sin ? 'sin precio' : eur(o.total)) + '</b><span class="como">' + como + '</span>' + (nota ? '<em>' + nota + '</em>' : '') + '</button>';
  }
  /* fotos de la zona, qué ver con su foto y planes con su precio: lo mismo en la ficha de una casa y en la de una zona */
  const chica = s => imagen({ ...s.foto, src: s.foto.m || s.foto.src, alt: '' }, 480, 'loading="lazy"');
  const conFoto = l => l.length ? '<ul class="ver-z">' + l.map(([s, m]) => '<li><button type="button" data-cerca="' + seguro(s.id) + '"><span data-foto>' + chica(s) + '</span><b>' + seguro(s.n) + '</b>' + (m != null ? '<span>' + m + ' min</span>' : '') + '</button></li>').join('') + '</ul>' : '';
  const planes = l => l.length ? '<h3>Planes y precios</h3><p>Por persona. No están sumados en el total.</p><ul class="cerca planes">' + l.map(([s, m]) => '<li><button type="button" data-cerca="' + seguro(s.id) + '">' + picto(s.capa) + '<span>' + seguro(s.n) + '<small>' + seguro([m != null && 'a ' + m + ' min', s.dur].filter(Boolean).join(', ')) + '</small></span><b>' + seguro(s.precio) + '</b></button></li>').join('') + '</ul>' : '';
  const fotosF = c => '<div class="foto-f" data-foto><button type="button" class="ver-f" data-crece aria-label="Ver la foto en grande">' + imagen(c.fotos[fotoN], 1200) + '</button>' + (c.fotos.length > 1 ? '<div class="tiras">' + c.fotos.slice(0, 8).map((x, i) => '<button type="button" data-n="' + i + '" aria-label="Foto ' + (i + 1) + '" aria-pressed="' + (i === fotoN) + '">' + imagen({ ...x, src: x.m || x.src, alt: '' }, 480) + '</button>').join('') + '</div>' : '') + '</div><button type="button" class="cerrar-f" data-cierra-ficha>Cerrar</button><div class="rollo">';
  let fotoN = 0;
  /* ── ficha de una zona: cómo es, qué hay y qué cuesta ── */
  function abreZona(k) {
    const Z = ZONAS[k]; if (!Z) return; sel = null; zonaAbierta = k; fotoN = 0; marcado = null; quitaMini(); cierraCuadro();
    const del = SITIOS.filter(s => s.zona === k), casas = R.filter(v => v.casa.zona === k).slice(0, 5);
    ficha.innerHTML = (Z.fotos && Z.fotos.length ? fotosF(Z) : '<button type="button" class="cerrar-f" data-cierra-ficha>Cerrar</button><div class="rollo">') + '<h2>' + seguro(Z.n) + '</h2><p>' + seguro(Z.resumen) + '</p>'
      + (casas.length ? '<h3>Casas más baratas</h3><ul class="cerca casas-z">' + casas.map(v => '<li><button type="button" data-casa="' + v.casa.id + '"><span data-foto>' + imagen(v.casa.fotos[0], 480, 'loading="lazy"') + '</span><span>' + seguro(v.casa.nombre) + (v.casa.nombre.includes(v.casa.lugar) ? '' : '<small>' + seguro(v.casa.lugar) + '</small>') + '</span><b>' + eur(v.total) + '</b></button></li>').join('') + '</ul>' : '')
      + '<h3>Qué ver</h3>' + conFoto(del.filter(s => s.foto && !s.act).filter((s, i, l) => l.findIndex(y => y.foto.src === s.foto.src) === i).slice(0, 14).map(s => [s])) + planes(del.filter(s => s.act && s.precio).sort((a, b) => a.pp - b.pp).map(s => [s])) + '</div>';
    ficha.hidden = false; ficha.classList.remove('alta'); document.body.classList.add('con-ficha'); trayecto(false); pinta(); encuadra([...VIAJE.casas.filter(c => c.zona === k).map(c => c.ll), ...del.filter(s => s.top).map(s => s.ll)]);
  }
  function abre(id, o = {}) {
    const c = casaPorId(id); if (!c) return;
    const s = o.semana || (f.semana && precioCasa(c, f.semana) ? f.semana : (mejorDe(c, Object.keys(c.precios), f.origen) || { semana: Object.keys(c.precios)[0] }).semana);
    zonaAbierta = null; fotoN = 0; sel = { c, semana: s, op: buena(c, s, f.origen), foto: 0, cerca: new Set((c.cerca || []).map(x => x[0])) };
    if (f.zona && f.zona !== c.zona) f.zona = ''; if (c.pais !== f.pais) { f.pais = c.pais; if (f.semana && !semanasDe(c.pais).includes(f.semana)) f.semana = ''; }
    quitaMini(); cierraCuadro(); dibujaFicha(); ficha.hidden = false; ficha.classList.remove('alta'); $('.rollo', ficha).scrollTop = 0; document.body.classList.add('con-ficha'); pinta(); trayecto(false);
    const lejos = map.getZoom() < 8 || o.vuela; if (lejos || tapada(c.ll)) centra(c.ll, lejos ? Math.max(map.getZoom(), 9) : 0);
  }
  function cierra() { if (zonaAbierta) { zonaAbierta = null; ficha.hidden = true; quitaMini(); document.body.classList.remove('con-ficha'); marcado = null; coloca(); aURL(); return; } if (!sel) return; quitaMini(); const id = sel.c.id; sel = null; ficha.hidden = true; document.body.classList.remove('con-ficha'); viajeA = null; map.getSource('viaje') && map.getSource('viaje').setData({ type: 'FeatureCollection', features: [] }); marcado = null; coloca(); aURL(); const n = nodos.get('c' + id); if (n && !n.hidden) n.focus({ preventScroll: true }); }
  function dibujaFicha() {
    const { c, op, semana } = sel, S = semanasDe(c.pais), O = opciones(c, semana, f.origen), y = $('.rollo', ficha) ? $('.rollo', ficha).scrollTop : 0;
    const li = (n, t) => t ? '<li>' + picto(n) + '<span>' + seguro(t) + '</span></li>' : '';
    const todo = (c.cerca || []).map(x => [porId[x[0]], x[1]]).filter(x => x[0]), ver = todo.filter(x => x[0].foto && !x[0].act && x[1] <= 100).filter((x, i, l) => l.findIndex(y => y[0].foto.src === x[0].foto.src) === i).slice(0, 24).sort((a, b) => !!b[0].top - !!a[0].top || a[1] - b[1]).slice(0, 12).sort((a, b) => a[1] - b[1]), hacer = todo.filter((x, i, l) => l.findIndex(y => y[0].n === x[0].n) === i).filter(x => x[0].act && x[0].precio && x[1] <= 120).slice(0, 10), Z = ZONAS[c.zona];
    ficha.innerHTML = fotosF(c)
      + '<h2>' + seguro(c.nombre) + '</h2><p>' + seguro([c.lugar, c.tipo === 'apartamento' ? 'apartamento' : c.villa ? 'villa entera' : 'casa entera'].join(', ')) + '</p>'
      + (op ? '<p class="total-f">' + eur(op.total) + '<small> por persona</small></p><dl class="suma">' + partes(op).map(p => '<div><dt>' + picto(p[0] === 'vuelo' ? 'avion' : p[0] === 'ferry y gasolina' ? 'barcos' : p[0]) + '<span class="sr">' + p[0] + '</span></dt><dd>' + eur(p[1]) + '</dd></div>').join('') + '</dl>' + (op.pega ? '<p class="pega">' + seguro(op.pega) + '.</p>' : '') : '<p class="total-f">' + eur((precioCasa(c, semana) || c.precios[semana]) / GRUPO) + '<small> solo la casa</small></p><p>Esa semana no hay vuelo directo con precio.</p>')
      + (GRUPO === 9 && c.para8 && !(c.precios9 || {})[semana] ? '<p class="pega">El precio de la casa es para ocho. Con nueve puede subir.</p>' : '')
      + '<div class="acciones"><a class="boton" href="' + seguro(c.url) + '" target="_blank" rel="noopener noreferrer">Verla en ' + seguro(c.portal || 'su web') + '</a>' + (c.url2 ? '<a href="' + seguro(c.url2) + '" target="_blank" rel="noopener noreferrer">Y el segundo piso</a>' : '') + '</div>'
      + '<ul class="rasgos">' + li('cama', camas(c)) + li('piscina', PISCINA[c.piscina] || 'La ficha no dice si hay piscina') + li('playas', c.mp && (c.mp[2] ? 'Playa a ' + c.mp[2] + ', según el anuncio' : (c.mp[1] ? c.mp[1] + ', a ' : 'Playa a ') + c.mp[0] + ' min en coche')) + li('estrella', c.nota && c.resenas > 2 && num(c.nota) + ' sobre ' + c.escala + ', ' + c.resenas + ' reseñas') + (c.reglas || []).map(r => li('noche', r)).join('') + '</ul>'
      + '<h3>Cada semana</h3><div class="sem-f">' + S.map(s => { const v = buena(c, s, f.origen), hay = precioCasa(c, s); return '<button type="button" data-sf="' + s + '" aria-pressed="' + (s === semana) + '"' + (hay ? '' : ' disabled') + '><b>' + corta(s) + '</b><span>' + (v ? eur(v.total) : hay ? 'sin vuelo' : (c.ocupadas || []).includes(s) ? 'ocupada' : 'sin precio') + '</span></button>'; }).join('') + '</div>'
      + (ver.length ? '<h3>Cerca, en coche</h3>' + conFoto(ver) + (Z ? '<button type="button" class="pastilla on zona-b" data-zona="' + Z.id + '">Ver toda la zona</button>' : '') : '') + planes(hacer)
      + (O.length ? '<h3>Cómo llegar</h3><div class="llegar">' + O.filter(o => !o.propio && !o.sin).map(o => forma(o, !!op && o.id === op.id)).join('') + '</div>'
        + (O.some(o => o.propio) ? '<h4>En ferry, con vuestros coches</h4><div class="llegar">' + O.filter(o => o.propio).map(o => forma(o, !!op && o.id === op.id)).join('') + '</div>' : '')
        + (O.some(o => o.sin) ? '<h4>Con escala</h4><div class="llegar">' + O.filter(o => o.sin).map(o => forma(o, false)).join('') + '</div>' : '')
        + '<p class="nota-f">Horas puerta a puerta y sin atascos. Antes de pagar, pedid por escrito el coche con débito, los ' + LETRAS[GRUPO] + ' billetes y que aceptan un grupo de 18 a 23 años.</p>' : '')
      + ((c.letra || []).length ? '<details><summary>Camas, normas y cancelación' + mas + '</summary>' + c.letra.map(l => '<p>' + seguro(l) + '</p>').join('') + '</details>' : '') + '</div>';
    $('.rollo', ficha).scrollTop = y;
  }
  /* el coche sale del aeropuerto y llega a la casa */
  let anda = 0;
  function trayecto(mover) {
    const src = map.getSource('viaje'); if (!src) { map.once('load', () => trayecto(mover)); return; } cancelAnimationFrame(anda); viajeA = null;
    const o = sel && sel.op, p = o && VIAJE.puertas[o.e]; if (!p) { src.setData({ type: 'FeatureCollection', features: [] }); coloca(); return; }
    const t = trazado(o.e, sel.c), L = [p.ll]; if (t) for (let i = 0; i < t[2].length; i += 2) L.push([t[2][i], t[2][i + 1]]); L.push(sel.c.ll); viajeA = p;
    const linea = n => src.setData({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: L.slice(0, Math.max(2, n)) } });
    if (mover) encuadra(L); if (quieto.matches || !mover) linea(L.length); else { const t0 = performance.now(); const paso = t => { const k = Math.min(1, (t - t0) / 1300); linea(Math.ceil(L.length * k)); if (k < 1) anda = requestAnimationFrame(paso); }; anda = requestAnimationFrame(paso); }
    coloca();
  }

  /* ── gestos ── */
  let espera = 0;
  capaHTML.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); aviso.hidden = true; cierraCuadro();
    if (b.dataset.pais) return irPais(b.dataset.pais); if (b.dataset.zona) return abreZona(b.dataset.zona);
    if (b.dataset.sitio) { const s = porId[b.dataset.sitio]; marcado = s.id; miniSitio(s); if (tapada(s.ll)) centra(s.ll); coloca(); return; }
    const g = b.g; if (!g) return; if (g.l.length === 1) return abre(g.l[0].casa.id);
    const xs = g.l.map(v => v.casa.ll), junto = Math.max(...xs.map(p => Math.abs(p[0] - xs[0][0]) + Math.abs(p[1] - xs[0][1]))) < .004;
    if (junto || map.getZoom() > 12.5) menuGrupo(g, b); else encuadra(xs, { maxZoom: 13 });
  });
  /* varias casas en el mismo pueblo no se separan nunca: se elige de una lista */
  function menuGrupo(g, b) { const r = b.getBoundingClientRect(); aviso.innerHTML = g.l.map(v => '<button type="button" data-casa="' + v.casa.id + '"><span data-foto>' + imagen(v.casa.fotos[0], 480) + '</span><span>' + seguro(v.casa.nombre) + '</span><b>' + eur(v.total) + '</b></button>').join(''); aviso.hidden = false; aviso.style.left = Math.max(10, Math.min(innerWidth - aviso.offsetWidth - 10, r.left)) + 'px'; aviso.style.top = Math.max(hueco().top, Math.min(innerHeight - aviso.offsetHeight - 10, r.bottom + 6)) + 'px'; $('button', aviso).focus(); }
  capaHTML.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const b = e.target.closest('.precio-m'); if (b && b.g && b.g.l.length === 1 && !(sel && b.g.fijo)) { clearTimeout(espera); espera = setTimeout(() => miniCasa(b.g.l[0]), 60); } });
  mini.addEventListener('click', e => { const b = e.target.closest('[data-mf]'); if (b) { const x = porId[b.dataset.s].fotos[+b.dataset.mf], i = $('.foto-m img', mini); i.dataset.b = ruta_img(x.src); i.src = ancho(x, 1600); i.alt = x.alt || ''; $$('.tiras button', mini).forEach(q => q.setAttribute('aria-pressed', q === b)); return; } if (e.target.closest('a')) return; if (movil.matches || mini.dataset.tipo === 'sitio') mini.classList.toggle('grande'); });
  mini.addEventListener('pointerenter', e => { clearTimeout(espera); if (e.pointerType === 'mouse') mini.classList.add('grande'); }); mini.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') mini.classList.remove('grande'); });
  map.on('click', () => { aviso.hidden = true; cierraCuadro(); if (marcado) { marcado = null; coloca(); } quitaMini(); }); map.on('movestart', e => { aviso.hidden = true; if (e.originalEvent && mini.dataset.tipo === 'casa') quitaMini(); });
  function irPais(p) { if (zonaAbierta) cierra(); f.zona = ''; if (f.semana && !semanasDe(p).includes(f.semana)) f.semana = ''; if (f.max) f.max = 0; f.pais = p; if (sel && sel.c.pais !== p) cierra(); quitaMini(); pinta(); if (f.vista !== 'lista') encuadra(puntosPais(p), { duration: quieto.matches ? 0 : 1800 }); }
  document.addEventListener('click', e => {
    const b = e.target.closest('button, a'); if (!b || capaHTML.contains(b)) return; const d = b.dataset;
    if (d.f) { const k = d.f; aviso.hidden = true; if (abierto === k) cierraCuadro(); else { abierto = k; mandos(); const x = $('.op[aria-pressed="true"], input, .op', cuadro); if (x && !movil.matches) x.focus({ preventScroll: true }); } }
    else if ('k' in d) { if ('multi' in d) { const s = new Set(f[d.k].split(',').filter(Boolean)); s.has(d.v) ? s.delete(d.v) : s.add(d.v); f[d.k] = s.size === 3 ? '' : [...s].join(','); } else f[d.k] = typeof VACIO[d.k] === 'number' ? +d.v : d.v; if (d.k === 'zona') { cierraCuadro(); if (d.v) return abreZona(d.v); if (zonaAbierta) cierra(); pinta(); return encuadra(puntosPais(f.pais)); } pinta(); if (sel) refresca(); }
    else if ('limpia' in d) { for (const k in FILTROS) f[k] = VACIO[k]; abierto = abierto === 'todo' ? 'todo' : null; if (!abierto) cuadro.hidden = true; pinta(); }
    else if ('cierra' in d) cierraCuadro();
    else if (d.pais && b.closest('.paises')) irPais(d.pais);
    else if ('semana' in d) { f.semana = d.semana === f.semana ? '' : d.semana; pinta(); if (sel && f.semana && sel.c.precios[f.semana]) { sel.semana = f.semana; refresca(); } }
    else if (d.capa) { const s = new Set(f.capas.split('.').filter(Boolean)); s.has(d.capa) ? s.delete(d.capa) : s.add(d.capa); f.capas = Object.keys(CAPAS).filter(k => s.has(k)).join('.') || '0'; pinta(); }
    else if ('todas' in d) { f.capas = f.capas === '0' ? VACIO.capas : '0'; pinta(); }
    else if ('abrecapas' in d) $('.capas').classList.toggle('abierta');
    else if (d.fondo) { fondo(d.fondo); aURL(); }
    else if (d.zoom) map.easeTo({ zoom: map.getZoom() + +d.zoom, duration: quieto.matches ? 0 : 300 });
    else if ('vista' in d) { if (f.vista !== 'lista' && sel) cierra(); vista(f.vista === 'lista' ? '' : 'lista'); }
    else if (d.casa) { aviso.hidden = true; const v = f.vista === 'lista'; if (v) vista(''); abre(d.casa, { vuela: v }); }
    else if ('cierraFicha' in d) cierra();
    else if ('crece' in d) $('.foto-f', ficha).classList.toggle('grande');
    else if (d.n) { fotoN = +d.n; const i = $('.ver-f img', ficha), x = (sel ? sel.c : ZONAS[zonaAbierta]).fotos[fotoN]; i.dataset.b = ruta_img(x.src); i.src = ancho(x, 1200); i.alt = x.alt || ''; $$('.tiras button', ficha).forEach((q, k) => q.setAttribute('aria-pressed', k === fotoN)); }
    else if (d.sf) { sel.semana = d.sf; const a = sel.op, O = opciones(sel.c, d.sf, f.origen); sel.op = (a && a.elegida && O.find(o => !o.sin && o.o === a.o && o.e === a.e && o.modo === a.modo)) || buena(sel.c, d.sf, f.origen); if (sel.op && a && a.elegida) sel.op.elegida = true; dibujaFicha(); trayecto(false); $('[data-sf="' + d.sf + '"]', ficha).focus({ preventScroll: true }); }
    else if (d.o) { sel.op = opciones(sel.c, sel.semana, f.origen).find(o => o.id === d.o); sel.op.elegida = true; dibujaFicha(); if (movil.matches) ficha.classList.remove('alta'); trayecto(true); $('[data-o="' + d.o + '"]', ficha).focus({ preventScroll: true }); }
    else if (d.cerca) { const s = porId[d.cerca]; if (!s) return; marcado = s.id; miniSitio(s); if (sel) encuadra([sel.c.ll, s.ll], { maxZoom: 12 }); else centra(s.ll, Math.max(map.getZoom(), 10.5)); coloca(); }
    else if (d.zona) abreZona(d.zona);
    else if (d.somos) { ponGrupo(+d.somos); pinta(); if (sel) { if ((sel.c.plazas || 10) < GRUPO) cierra(); else refresca(); } else if (zonaAbierta) abreZona(zonaAbierta); }
  });
  function refresca() { const O = opciones(sel.c, sel.semana, f.origen); sel.op = O.find(o => sel.op && !o.sin && o.id === sel.op.id) || buena(sel.c, sel.semana, f.origen); dibujaFicha(); trayecto(false); }
  const pasa = (e, on) => { const b = e.target.closest && e.target.closest('[data-cerca]'); if (b) { marcado = on ? b.dataset.cerca : null; coloca(); } };
  ficha.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') pasa(e, true); }); ficha.addEventListener('pointerout', e => { if (e.pointerType === 'mouse') pasa(e, false); }); ficha.addEventListener('focusin', e => pasa(e, true));
  document.addEventListener('input', e => { if (e.target.type !== 'range') return; const v = +e.target.value; f.max = v >= +e.target.max ? 0 : v; $('output', cuadro.contains(e.target) ? e.target.parentNode : cuadro).textContent = f.max ? 'Hasta ' + eur(f.max) : 'Sin tope'; const a = abierto; abierto = null; pinta(); abierto = a; const b = $('[data-f="' + a + '"]', pastillas); if (b) b.setAttribute('aria-expanded', 'true'); const w = $('[data-cierra]', cuadro); if (w) w.textContent = 'Ver ' + cuantas(); });
  addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!aviso.hidden) aviso.hidden = true; else if (abierto) { const k = abierto; cierraCuadro(); const b = $('[data-f="' + k + '"]', pastillas); b && b.focus(); } else if (!mini.hidden) quitaMini(); else cierra(); });
  /* en el móvil la hoja sube al tocar su asa o al arrastrarla */
  let y0 = null; ficha.addEventListener('touchstart', e => { y0 = e.target.closest('.rollo') && $('.rollo', ficha).scrollTop > 0 ? null : e.touches[0].clientY; }, { passive: true });
  ficha.addEventListener('touchend', e => { if (y0 === null || !movil.matches) return; const d = e.changedTouches[0].clientY - y0; if (d < -40) ficha.classList.add('alta'); else if (d > 60) { if (ficha.classList.contains('alta')) ficha.classList.remove('alta'); else cierra(); } }, { passive: true });
  movil.addEventListener('change', () => { cierraCuadro(); pinta(); });

  $('.capas ul').innerHTML = Object.entries(CAPAS).filter(k => SITIOS.some(s => s.capa === k[0])).map(k => '<li><button type="button" data-capa="' + k[0] + '" aria-pressed="true">' + picto(k[0]) + '<span>' + k[1] + '</span></button></li>').join('');
  $$('[data-pone]').forEach(b => { b.insertAdjacentHTML('afterbegin', picto(b.dataset.pone)); });
  calcula(); vista(f.vista);
  const inicial = q0.get('casa'), sitioInicial = q0.get('sitio'); encuadra(puntosPais(f.pais), { ya: true });
  map.once('idle', () => { const a = $('.maplibregl-compact-show'); if (a && movil.matches) { a.classList.remove('maplibregl-compact-show'); a.removeAttribute('open'); } });
  map.once('style.load', () => { encuadra(puntosPais(f.pais), { ya: true }); if (inicial && casaPorId(inicial)) { abre(inicial, { vuela: true }); const s = porId[sitioInicial]; if (s) { marcado = s.id; miniSitio(s); encuadra([sel.c.ll, s.ll], { maxZoom: 12 }); } } coloca(); });
})();
