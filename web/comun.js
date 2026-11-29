/* Metis Analytics · funciones compartidas por las tres opciones de landing.
   Usa los datos reales del relevamiento y el modelo general exportado (../web/assets/datos.js). */
const METIS_MAIL = 'somosmetisanalytics@gmail.com';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const fmt = (v, d = 0) => Number(v).toLocaleString('es-AR', { minimumFractionDigits: d, maximumFractionDigits: d });
const pesos = v => '$ ' + fmt(Math.round(v));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const CATS = ['Cámaras / Kits CCTV', 'Cerraduras digitales', 'Alarmas inteligentes'];
const CORTO = { 'Cámaras / Kits CCTV': 'Cámaras y CCTV', 'Cerraduras digitales': 'Cerraduras digitales', 'Alarmas inteligentes': 'Alarmas' };
const banda = d => d < -10 ? 'abajo' : d > 10 ? 'arriba' : 'dentro';

const M = window.METIS_MERCADO, MODELO = window.METIS_MODELO;
const MERCADO = M ? M.rows.map(r => Object.fromEntries(M.cols.map((c, i) => [c, r[i]]))) : [];

function predecir(x) {
  let s = 0;
  for (const t of MODELO.trees) { let n = 0; while (t.l[n] !== -1) n = x[t.f[n]] <= t.t[n] ? t.l[n] : t.r[n]; s += t.p[n]; }
  return s / MODELO.trees.length;
}

/* Análisis de un precio dentro de una categoría, con el modelo real. */
function analizar(cat, precio, opc = {}) {
  const c = MODELO.cats[cat];
  const d = (precio - c.prom) / c.prom * 100;
  const deCat = MERCADO.filter(r => r.categoria === cat);
  const masBaratos = deCat.filter(r => r.precio < precio).length / deCat.length * 100;
  const res = opc.resenas ?? 20, rat = opc.rating ?? 4.6;
  const x = [precio / c.med, opc.descuento ?? 0, opc.cuotas ? 1 : 0, opc.envio ?? 1 ? 1 : 0, 0, 0, rat, rat > 0 ? 1 : 0, Math.log1p(res), res / Math.max(c.medRes, 1)];
  const prob = predecir(x);
  const competidores = deCat.filter(r => r.precio < precio && r.prob_vende_mucho >= .5).sort((a, b) => b.prob_vende_mucho - a.prob_vende_mucho);
  const oportunidades = deCat.filter(r => r.prob_vende_mucho >= .5 && banda(r.distancia_precio_prom_pct) !== 'arriba').sort((a, b) => b.prob_vende_mucho - a.prob_vende_mucho);
  return { cat, c, precio, d, b: banda(d), masBaratos, prob, competidores, oportunidades, n: deCat.length };
}

/* Resumen de una categoría para el escáner. */
function resumenCat(cat) {
  const deCat = MERCADO.filter(r => r.categoria === cat);
  const enPrecio = deCat.filter(r => banda(r.distancia_precio_prom_pct) === 'dentro').length / deCat.length * 100;
  const baratos = deCat.filter(r => banda(r.distancia_precio_prom_pct) === 'abajo');
  const caros = deCat.filter(r => banda(r.distancia_precio_prom_pct) === 'arriba');
  const rot = l => l.length ? l.filter(r => r.prob_vende_mucho >= .5).length / l.length * 100 : 0;
  return { cat, n: deCat.length, prom: MODELO.cats[cat].prom, med: MODELO.cats[cat].med, enPrecio, rotBaratos: rot(baratos), rotCaros: rot(caros), filas: deCat };
}

/* Contador animado. */
function contar(el, hasta, { dec = 0, pre = '', suf = '', dur = 900 } = {}) {
  if (REDUCE) { el.textContent = pre + fmt(hasta, dec) + suf; return; }
  const desde = parseFloat(el.dataset.v || 0), t0 = performance.now();
  el.dataset.v = hasta;
  const paso = t => {
    const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
    el.textContent = pre + fmt(desde + (hasta - desde) * e, dec) + suf;
    if (k < 1) requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
}

/* Aparición al hacer scroll. */
function revelar(sel = '.rv') {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .15 });
  $$(sel).forEach(el => io.observe(el));
}

/* Pedido de piloto por mail, con lo que la persona probó en la página. */
function pedirPiloto(datos) {
  const cuerpo = Object.entries(datos).map(([k, v]) => `${k}: ${v}`).join('\n');
  location.href = `mailto:${METIS_MAIL}?subject=${encodeURIComponent('Quiero el piloto gratis de Metis Analytics')}&body=${encodeURIComponent(cuerpo + '\n\nNombre:\nTeléfono:\n')}`;
}

/* Ahorro del cliente con los supuestos de la presentación. */
const VALOR_HORA_USD = 4.28;
function ahorro(horasSemana, personas = 1) {
  const horasMes = horasSemana * 52 / 12;
  const bruto = horasMes * VALOR_HORA_USD;
  return { horasMes, bruto, neto: bruto - 30, dias: bruto > 0 ? 30 / (bruto / 30) : 0 };
}
