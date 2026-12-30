/* La cuenta del viaje, siempre por persona: casa/GRUPO + vuelo + coches/GRUPO (+ bus o ferry) + comida + tasa turística fuera de Croacia. */
/* cuántos van: 8 o 9. Se recuerda entre páginas y viaja en la dirección */
let GRUPO = (() => { let n = new URLSearchParams(location.search || (location.hash.startsWith('#?') ? location.hash.slice(1) : '')).get('n'); try { n = n || localStorage.getItem('grupo'); } catch (e) {} return +n === 9 ? 9 : 8; })();
const ponGrupo = n => { GRUPO = n; try { localStorage.setItem('grupo', n); } catch (e) {} };
const LETRAS = { 8: 'ocho', 9: 'nueve' };
/* lo que cuesta la casa esa semana para los que van; nada si no caben */
const precioCasa = (c, s) => (c.plazas || 10) < GRUPO ? null : (GRUPO === 9 && c.precios9 && c.precios9[s]) || c.precios[s] || null;
/* nadie quiere más de cuatro horas seguidas al volante (con un pelín de margen: los tiempos son sin atascos) */
const TOPE_COCHE = 4.1;
const eur = n => Math.round(n).toLocaleString('es-ES') + '\u00a0€';
const MESES = { '06': 'junio', '07': 'julio', '08': 'agosto' };
const dia = s => Number(s.slice(8)), corta = s => dia(s) + '–' + dia(VIAJE.semanas[s]);
const larga = s => 'del ' + dia(s) + ' al ' + dia(VIAJE.semanas[s]) + ' de ' + MESES[s.slice(5, 7)];
const horas = h => { const m = Math.round(h * 60 / 5) * 5; return (m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') : '') : m + ' min'); };
const casaPorId = id => VIAJE.casas.find(c => c.id === id);

/* trazado y minutos en coche del aeropuerto a esa casa (tools/rutas.py) */
const trazado = (e, c) => (typeof RUTAS === 'undefined' ? null : RUTAS[e + ':' + c.ll[0].toFixed(3) + ',' + c.ll[1].toFixed(3)]);
function vueloHoras(o) { /* mismas horas locales en España, Italia y los Balcanes; en Marruecos lo da ya hecho llegar.json */
  const m = (o.ida || '').match(/(\d+):(\d+)\D+(\d+):(\d+)/); if (!m || o.pais === 'agadir') return null;
  let d = (m[3] * 60 + +m[4]) - (m[1] * 60 + +m[2]); if (d < 0) d += 1440; return d / 60;
}
/* Todas las formas de ir a una casa esa semana, en este orden: en avión con precio, del total más bajo al más alto;
   en ferry con vuestros coches y, al final, las que no tienen precio. Fuera las que piden más de cuatro horas de coche. */
/* Valencia y Alicante os pillan más cerca: Madrid solo gana si ahorra más de 15 € */
const pesa = o => o.total + (o.o === 'MAD' ? 15 : 0);
const TOPE_HORAS = 14;
function opciones(c, semana, origen) {
  const p = precioCasa(c, semana); if (!p) return [];
  const l = VIAJE.llegar.filter(o => o.pais === c.pais && o.zona === c.zona && o.s === semana && (!origen || o.o === origen)).map(o => {
    const aero = !o.modo && c.aero && c.aero[o.e], t = !o.modo && trazado(o.e, c), hc = aero ? aero / 60 : t ? t[0] / 60 : o.hc, vh = vueloHoras(o);
    const h = o.h ? o.h - (o.hc || 0) + (hc || 0) : hc && vh ? 3 + vh + hc : null, tasa = VIAJE.tasas[c.pais] || 0, propio = o.modo === 'propio', cg = GRUPO === 9 && o.c9 != null ? o.c9 : o.c, sin = !propio && (o.v == null || cg == null), noche = p / GRUPO;
    const coche = (cg || 0) / GRUPO; return { ...o, v: o.v || 0, c: coche, casa: c, semana, hc, puerta: h, noche, tasa, propio, sin, grupo: sin ? 3 : propio && !o.barco ? 2 : !propio && h >= TOPE_HORAS ? 1 : 0, total: sin ? null : noche + (o.v || 0) + coche + (o.b || 0) + VIAJE.comida + tasa };
  }).filter(o => !o.hc || o.hc <= TOPE_COCHE).sort((a, b) => a.grupo - b.grupo || pesa(a) - pesa(b) || (a.puerta || 99) - (b.puerta || 99));
  const m = l[0]; if (m && !m.grupo) { const r = l.filter(o => !o.grupo && o.total <= m.total + 15 && m.puerta - o.puerta >= 2).sort((a, b) => a.puerta - b.puerta)[0]; if (r) r.rapida = true; }
  return l;
}
/* la que manda en el precio que se ve: avión con precio y menos de 14 horas, o ferry con vuestros coches */
const buena = (c, s, origen) => { const o = opciones(c, s, origen)[0]; return o && !o.grupo ? o : null; };
const mejorDe = (c, semanas, origen) => semanas.map(s => buena(c, s, origen)).filter(Boolean).sort((a, b) => pesa(a) - pesa(b))[0] || null;
/* partidas redondeadas que suman justo el total redondeado (el resto va a la de mayor decimal) */
function partes(v) {
  const p = [['casa', v.noche], ['vuelo', v.v], [v.barco ? 'ferry y gasolina' : 'coche', v.c], ['bus o ferry', v.b || 0], ['comida', VIAJE.comida], ['tasas', v.tasa]].filter(x => x[1]).map(x => ({ n: x[0], x: x[1], e: Math.floor(x[1]) }));
  let falta = Math.round(v.total) - p.reduce((s, q) => s + q.e, 0);
  [...p].sort((a, b) => (b.x - b.e) - (a.x - a.e)).forEach(q => { if (falta > 0) { q.e++; falta--; } });
  return p.map(q => [q.n, q.e]);
}
const puerta = e => (VIAJE.puertas[e] || {}).n || e;
/* aviso corto cuando el avión aterriza de madrugada */
const madruga = o => { const m = (o.ida || '').match(/\D(\d+):(\d+)( \(\+1\))?$/); return m && +m[1] < 6 ? 'aterriza a la' + (+m[1] === 1 ? ' ' : 's ') + +m[1] + ':' + m[2] : ''; };
