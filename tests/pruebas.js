const t = require('node:test'), a = require('node:assert'), fs = require('fs'), path = require('path');
const M = require('../motor.js'), d1 = require('../data/d1.json');
const raiz = path.join(__dirname, '..'), P = (x = {}) => ({ ...M.PREFS, ...x });
const larga = Object.fromEntries(Object.keys(M.ING).filter(k => M.ING[k].larga).map(k => [k, 1]));
const revisar = (plan, p) => {
  for (const { d, c, r } of M.casillas(plan)) {
    a.ok(M.permitida(r, p), r.id);
    a.ok(M.cabe(r, c, d, p), `${r.id} no cabe en ${c} ${d}`);
  }
  for (let d = 0; d < 5; d++) a.equal(plan.cen[d], plan.alm[d + 1], 'la cena se lleva al día siguiente');
};

t('ningún ingrediente ni producto lleva cebolla', () => {
  const malo = /ceboll|puerro|chalota|marinad|adobad|sazon|tricompleto|caldo de|embutid|salchich|chorizo/i;
  for (const k in M.ING) a.ok(!malo.test(k + M.ING[k].n + JSON.stringify(M.ING[k].d1 || '') + JSON.stringify(M.ING[k].ex || '')), k);
  for (const r of M.RECS) for (const p of [r.nombre, ...r.pasos]) a.ok(!/ceboll/i.test(p.replace(/sin cebolla/gi, '')), `${r.id}: ${p}`);
});
t('recetas completas y sin repetir', () => {
  a.ok(M.RECS.length >= 60 && M.RECS.length <= 100);
  a.equal(new Set(M.RECS.map(r => r.id)).size, M.RECS.length);
  for (const r of M.RECS) {
    a.ok(r.min > 0 && r.pasos.length > 1 && !r.equipo.includes('horno'), r.id);
    for (const k in r.ing) a.ok(M.ING[k] && r.ing[k] > 0, `${r.id}: ${k}`);
    if (r.tipo === 'd') a.ok(r.min <= 15, r.id);
  }
});
t('todos los ingredientes tienen precio', () => {
  for (const k in M.ING) if (!M.ING[k].compra) a.ok(M.opciones(k, { d1 }, P()).length, k);
});
t('40 semanas cumplen horarios, repetición y presupuesto', () => {
  let previas = [];
  const p = P(), datos = { d1 };
  for (let i = 0; i < 40; i++) {
    const tengo = i ? larga : {}, plan = M.generar(p, datos, { previas, tengo });
    revisar(plan, p);
    const platos = [plan.alm[0], plan.alm[6], ...plan.cen];
    a.equal(new Set(platos).size, 9, 'platos distintos');
    a.ok(M.compras(plan, p, datos, tengo).total <= p.presupuesto, 'presupuesto');
    previas = [...plan.des, ...plan.alm, ...plan.cen];
  }
});
t('alergias y alimentos evitados se respetan siempre', () => {
  for (const x of [{ alergias: ['huevo'] }, { alergias: ['lacteos'] }, { alergias: ['gluten', 'pescado', 'soya'] }, { evitar: ['tomate'] }, { evitar: ['verde', 'maduro'] }]) {
    const p = P(x), plan = M.generar(p, { d1 });
    if (plan) revisar(plan, p); else a.ok(x.evitar, 'debería haber plan');
    for (const { r } of plan ? M.casillas(plan) : []) for (const k in r.ing) {
      a.ok(!p.evitar.includes(M.clave(k)));
      a.ok(![].concat(M.ING[k].al || []).some(x => p.alergias.includes(x)));
    }
  }
});
t('rehacer a mitad de semana conserva lo anterior', () => {
  const p = P(), uno = M.generar(p, { d1 }), dos = M.generar(p, { d1 }, { desde: 3, base: uno });
  for (const c of ['des', 'alm', 'cen']) a.deepEqual(dos[c].slice(0, 3), uno[c].slice(0, 3));
  a.equal(dos.alm[3], uno.alm[3]);
});
t('cambiar un plato: junto o solo uno', () => {
  const plan = M.generar(P(), { d1 });
  a.equal(M.cambiar(plan, 'cen', 1, 'arroz-atun', true).alm[2], 'arroz-atun');
  const solo = M.cambiar(plan, 'cen', 1, 'arroz-atun', false);
  a.equal(solo.alm[2], plan.alm[2]);
  if (plan.cen[1] !== 'arroz-atun') a.equal(M.cocinar(solo, 1).length, 2);
});
t('las compras alcanzan para lo que pide el plan', () => {
  const p = P({ personas: 3 }), datos = { d1 }, l = M.compras(M.generar(p, datos), p, datos);
  for (const i of l.items) a.ok(i.compra.n * i.compra.q >= i.necesita - 0.031 * i.compra.q, i.k);
});
t('un precio corregido manda sobre el automático', () => {
  const o = M.elegir('huevo', 10, { d1, propios: { huevo: { tienda: 'Éxito', precio: 9000, q: 15 } } }, P());
  a.equal(o.total, 9000); a.equal(o.tienda, 'Éxito');
});
t('la copia sin conexión incluye archivos que existen', () => {
  const sw = fs.readFileSync(path.join(raiz, 'sw.js'), 'utf8').match(/ARCHIVOS = \[(.*?)\]/s)[1];
  for (const [, f] of sw.matchAll(/'([^']+)'/g)) a.ok(fs.existsSync(path.join(raiz, f)), f);
});
t('con lo que hay: ordena por faltantes y no inventa', () => {
  const h = { huevo: 1, arepa: 1, tomate: 1, pimenton: 1 }, l = M.conLoQueHay(h, P());
  a.ok(l.some(x => x.r.id === 'pericos-pimenton' && !x.falta.length));
  l.forEach((x, i) => {
    a.ok(x.usa.length);
    if (i) a.ok(x.falta.length >= l[i - 1].falta.length);
    for (const k of Object.keys(x.r.ing).map(M.clave)) a.ok(h[k] || x.falta.includes(k) || x.basicos.includes(k), `${x.r.id}: ${k}`);
  });
  a.equal(M.conLoQueHay({}, P()).length, 0);
  a.ok(M.conLoQueHay(h, P({ alergias: ['huevo'] })).every(x => !x.r.ing.huevo));
});
t('armar la semana usa los productos elegidos', () => {
  const usar = ['pechuga', 'lenteja', 'papa', 'atun', 'ahuyama', 'garbanzo'], tengo = Object.fromEntries(usar.map(k => [k, 1])), p = P();
  for (let i = 0; i < 8; i++) {
    const plan = M.generar(p, { d1 }, { tengo, usar }), nec = M.necesidades(plan, p);
    revisar(plan, p);
    a.ok(usar.filter(k => nec[k]).length >= 5, usar.filter(k => !nec[k]).join());
  }
});
t('la semana sale de lo que hay y compra lo mínimo', () => {
  const medir = usar => {
    const p = P(), tengo = { ...larga, ...Object.fromEntries(usar.map(k => [k, 1])) }, r = [];
    for (let i = 0; i < 6; i++) {
      const plan = M.generar(p, { d1 }, { tengo, usar });
      revisar(plan, p);
      for (const { r } of M.casillas(plan)) a.ok(Object.keys(r.ing).some(k => usar.includes(M.clave(k))), `${r.id} no usa nada`);
      r.push(M.compras(plan, p, { d1 }, tengo).items.filter(i => !i.tengo).length);
    }
    return Math.max(...r);
  };
  const nevera = 'huevo arepa tomate pimenton pechuga arroz ajo papa zanahoria lenteja molida pasta queso leche avena banano verde maduro limon'.split(' ');
  a.ok(medir(nevera) <= 3, 'nevera surtida: casi nada por comprar');
  a.ok(medir(['huevo', 'arroz', 'tomate', 'ajo', 'pechuga', 'papa']) <= 9, 'nevera pequeña');
});
t('cada receta y cada ingrediente tiene dibujo', () => {
  const D = require('../dibujos.js');
  for (const k in M.ING) a.ok(D.ING_SVG[k], k);
  for (const r of M.RECS) {
    a.ok(D.PLATOS[r.id], r.id);
    for (const x of D.PLATOS[r.id].k) for (const n of x.split('+')) a.ok(D.COMIDA[n], `${r.id}: ${n}`);
    a.ok(!/undefined|NaN/.test(D.plato(r.id)), r.id);
  }
});
t('plátano verde y maduro son productos distintos', () => {
  const con = k => M.conLoQueHay({ [k]: 1 }, P()).filter(x => x.usa.includes(k)).map(x => x.r.id);
  a.ok(con('maduro').includes('platano-queso') && !con('verde').includes('platano-queso'));
  a.ok(con('verde').includes('patacon-pollo') && !con('maduro').includes('patacon-pollo'));
  a.ok(!M.ING.platano);
});
