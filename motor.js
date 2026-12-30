// Lógica de La cazuela, sin nada de pantalla. Día 0 = domingo, día 6 = sábado.
// Un plan guarda recetas por casilla: des (desayuno), alm (almuerzo) y cen (cena). null = día ya pasado.
// De lunes a viernes el almuerzo es lo que se cocinó la noche anterior.
const Motor = (() => {
  const nodo = typeof module !== 'undefined';
  const ING = nodo ? require('./productos.js').INGREDIENTES : INGREDIENTES;
  const RECS = nodo ? require('./recetas.js').RECETAS : RECETAS;
  const POR_ID = Object.fromEntries(RECS.map(r => [r.id, r]));
  const PREFS = {
    personas: 2, presupuesto: 150000, minutos: 40, equipo: ['estufa', 'freidora', 'licuadora', 'microondas'],
    evitar: [], alergias: [], tienda: 'd1',
  };
  const laboral = d => d >= 1 && d <= 5;
  const clave = k => ING[k].compra || k;

  function minutos(r, p) { return p.equipo.includes('olla') ? r.minOlla : r.min; }

  function permitida(r, p) {
    return r.equipo.every(e => p.equipo.includes(e)) && Object.keys(r.ing).every(k => {
      const c = ING[clave(k)];
      return !p.evitar.includes(clave(k)) && ![].concat(c.al || []).some(a => p.alergias.includes(a));
    });
  }

  // ¿Sirve esta receta en esta casilla?
  function cabe(r, comida, dia, p, separado) {
    if (!permitida(r, p)) return false;
    if (comida === 'des') return r.tipo === 'd';
    if (r.tipo !== 'p') return false;
    const m = minutos(r, p);
    if (comida === 'alm') return laboral(dia) ? r.lleva && m <= (dia === 1 ? 110 : p.minutos) : m <= 110;
    if (dia < 5 && !separado && !r.lleva) return false;
    return m <= (laboral(dia) ? p.minutos : 110);
  }

  // Opciones de compra de un ingrediente, con el precio vigente de cada una.
  function opciones(k, datos, p) {
    const c = ING[k], propia = (datos.propios || {})[k], lista = [];
    if (propia) return [{ tienda: propia.tienda, nombre: c.n, precio: propia.precio, q: propia.q, propio: true }];
    for (const [ruta, q] of c.d1 || []) {
      const x = datos.d1.productos[`/${ruta}/p`];
      if (x && x.disponible) lista.push({ tienda: 'D1', nombre: x.nombre, precio: x.precio, q, url: `https://www.d1.com.co/${ruta}/p` });
    }
    const ex = (c.ex || []).map(([nombre, precio, q]) => ({ tienda: 'Éxito', nombre, precio, q, est: !!c.est }));
    if (p.tienda === 'd1' && lista.length) return lista;
    return lista.concat(ex);
  }

  function elegir(k, necesita, datos, p) {
    const memo = datos.memo || (datos.memo = new Map());
    const id = `${p.tienda}|${k}|${necesita.toFixed(2)}`;
    if (memo.has(id)) return memo.get(id);
    let mejor = null;
    for (const o of opciones(k, datos, p)) {
      const n = Math.max(1, Math.ceil(necesita / o.q - 0.03)); // 3 % de margen: nadie compra un kilo por 20 g
      if (!mejor || n * o.precio < mejor.total) mejor = { ...o, n, total: n * o.precio };
    }
    memo.set(id, mejor);
    return mejor;
  }

  function casillas(plan) {
    const l = [];
    for (let d = 0; d < 7; d++) for (const c of ['des', 'alm', 'cen']) if (plan[c][d]) l.push({ d, c, r: POR_ID[plan[c][d]] });
    return l;
  }

  function necesidades(plan, p) {
    const t = {};
    for (const { r } of casillas(plan)) for (const k in r.ing) {
      const x = t[clave(k)] || (t[clave(k)] = { total: 0, partes: {} });
      x.total += r.ing[k] * p.personas;
      x.partes[k] = (x.partes[k] || 0) + r.ing[k] * p.personas;
    }
    return t;
  }

  // Lista de compras con paquetes completos. `tengo` son ingredientes que no hay que comprar.
  function compras(plan, p, datos, tengo = {}) {
    const nec = necesidades(plan, p), items = [];
    let total = 0;
    for (const k in nec) {
      const o = elegir(k, nec[k].total, datos, p), ya = !!tengo[k];
      if (o && !ya) total += o.total;
      items.push({ k, necesita: nec[k].total, partes: nec[k].partes, compra: o, tengo: ya });
    }
    return { items, total, sinPrecio: items.filter(i => !i.compra && !i.tengo).length };
  }

  const tope = (plan, p) => Math.round(p.presupuesto * casillas(plan).length / 21);

  // Sesiones de cocina: junta la cena con el almuerzo del día siguiente si son el mismo plato.
  function cocinar(plan, d) {
    const cena = plan.cen[d], man = d < 6 && laboral(d + 1) ? plan.alm[d + 1] : null;
    if (cena && cena === man) return [{ id: cena, veces: 2, para: 'ambas' }];
    return [cena && { id: cena, veces: 1, para: 'cena' }, man && { id: man, veces: 1, para: 'llevar' }].filter(Boolean);
  }

  // Recetas que se pueden hacer con los productos elegidos: primero las que no necesitan comprar nada.
  // Lo de la despensa (sal, aceite, especias) se avisa aparte y no cuenta como faltante.
  function conLoQueHay(tengo, p, tipo) {
    return RECS.filter(r => permitida(r, p) && (!tipo || r.tipo === tipo)).map(r => {
      const ks = [...new Set(Object.keys(r.ing).map(clave))], no = ks.filter(k => !tengo[k]);
      const falta = no.filter(k => ING[k].s !== 'Despensa');
      const usa = ks.filter(k => tengo[k] && ING[k].s !== 'Despensa');
      return { r, usa, falta, basicos: no.filter(k => ING[k].s === 'Despensa') };
    }).filter(x => x.usa.length)
      .sort((a, b) => a.falta.length - b.falta.length || b.usa.length - a.usa.length || a.basicos.length - b.basicos.length);
  }

  function puntos(plan, p, datos, tengo, previas, usar) {
    const lista = compras(plan, p, datos, tengo), gasto = lista.total, limite = tope(plan, p);
    let s = gasto / 7000 + Math.max(0, gasto - limite) / 250;
    if (usar.length) { // manda lo que hay en casa: cada producto por comprar pesa mucho, y dejar algo sin usar también
      const pide = new Set();
      for (const i of lista.items) { pide.add(i.k); if (!i.tengo) s += ING[i.k].s === 'Despensa' ? 3 : 24; }
      for (const k of usar) if (!pide.has(k)) s += 12;
    }
    const serie = [], usos = {}, prot = {};
    for (let d = 0; d < 7; d++) {
      if (plan.alm[d] && !laboral(d)) serie.push(plan.alm[d]);
      if (plan.cen[d]) serie.push(plan.cen[d]);
      const x = plan.des[d];
      if (x) { usos[x] = (usos[x] || 0) + 1; if (x === plan.des[d - 1]) s += 4; if (previas.has(x)) s += 1; }
    }
    for (const x in usos) if (usos[x] > 2) s += 15 * (usos[x] - 2);
    serie.forEach((x, i) => {
      const r = POR_ID[x];
      prot[r.prot] = (prot[r.prot] || 0) + 1;
      if (serie.indexOf(x) !== i) s += 60;
      if (i && POR_ID[serie[i - 1]].prot === r.prot) s += 6;
      if (previas.has(x)) s += 8;
    });
    for (const k in prot) if (prot[k] > 3) s += 10 * (prot[k] - 3);
    if (serie.length > 6) { if (!prot.pescado) s += 6; if (!prot.legumbre) s += 6; if (!(prot.res || prot.cerdo)) s += 6; }
    return s;
  }

  // Arma una semana probando cambios al azar y quedándose con los que mejoran variedad y costo.
  function generar(p, datos, { desde = 0, base = null, tengo = {}, usar = [], previas = [], azar = Math.random, vueltas = 1500 } = {}) {
    const prev = new Set(previas), lugares = [];
    for (let d = desde; d < 7; d++) {
      lugares.push(['des', d], ['cen', d]);
      if (!laboral(d)) lugares.push(['alm', d]);
    }
    const usaAlgo = r => Object.keys(r.ing).some(k => usar.includes(clave(k)));
    const listas = lugares.map(([c, d]) => {
      const caben = RECS.filter(r => cabe(r, c, d, p)), mias = caben.filter(usaAlgo);
      return (mias.length ? mias : caben).map(r => r.id); // toda comida usa algo de lo que hay, si existe una que sirva
    });
    if (listas.some(l => !l.length)) return null;
    const uno = l => l[Math.floor(azar() * l.length)];
    let mejor = null, notaMejor = Infinity;
    for (let ronda = 0; ronda < 3; ronda++) {
      const plan = { des: Array(7).fill(null), alm: Array(7).fill(null), cen: Array(7).fill(null) };
      if (base) { // conserva lo ya vivido, incluido el almuerzo de hoy que se cocinó anoche
        for (const c in plan) for (let d = 0; d < desde; d++) plan[c][d] = base[c][d];
        if (laboral(desde)) plan.alm[desde] = base.alm[desde];
      }
      const poner = (i, id) => {
        const [c, d] = lugares[i];
        plan[c][d] = id;
        if (c === 'cen' && d < 5) plan.alm[d + 1] = id;
      };
      listas.forEach((l, i) => poner(i, uno(l)));
      let nota = puntos(plan, p, datos, tengo, prev, usar);
      for (let v = 0; v < vueltas; v++) {
        const i = Math.floor(azar() * lugares.length), [c, d] = lugares[i], antes = plan[c][d];
        poner(i, uno(listas[i]));
        const n = puntos(plan, p, datos, tengo, prev, usar), calor = 6 * (1 - v / vueltas) ** 2;
        if (n <= nota || azar() < Math.exp((nota - n) / (calor + 0.01))) nota = n; else poner(i, antes);
        if (nota < notaMejor) { notaMejor = nota; mejor = JSON.parse(JSON.stringify(plan)); }
      }
    }
    return mejor;
  }

  // Cambia una casilla. junto: cena y almuerzo del día siguiente cambian a la vez.
  function cambiar(plan, comida, dia, id, junto) {
    const n = JSON.parse(JSON.stringify(plan));
    n[comida][dia] = id;
    if (junto && comida === 'cen' && dia < 5 && n.alm[dia + 1]) n.alm[dia + 1] = id;
    if (junto && comida === 'alm' && laboral(dia) && n.cen[dia - 1]) n.cen[dia - 1] = id;
    return n;
  }

  function alternativas(plan, comida, dia, p, datos, tengo, junto) {
    const base = compras(plan, p, datos, tengo).total, actual = plan[comida][dia];
    const usadas = new Set([...plan.alm, ...plan.cen]);
    return RECS.filter(r => r.id !== actual && cabe(r, comida, dia, p, !junto)
      && (!junto || comida !== 'alm' || cabe(r, 'cen', dia - 1, p)))
      .map(r => ({ r, usada: usadas.has(r.id), dif: compras(cambiar(plan, comida, dia, r.id, junto), p, datos, tengo).total - base }))
      .sort((a, b) => a.usada - b.usada || a.dif - b.dif);
  }

  return { ING, RECS, POR_ID, PREFS, laboral, clave, minutos, permitida, cabe, opciones, elegir, necesidades, compras, tope, cocinar, conLoQueHay, generar, cambiar, alternativas, casillas };
})();
if (typeof module !== 'undefined') module.exports = Motor;
