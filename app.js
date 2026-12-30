{
const M = Motor, ING = M.ING, $ = s => document.querySelector(s);
const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const COMIDAS = { des: 'Desayuno', alm: 'Almuerzo', cen: 'Cena' };
const SECCIONES = [...new Set(Object.values(ING).map(i => i.s).filter(Boolean))];
const LLAVE = 'la-cazuela';
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const plata = n => '$' + Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, '.');
const ICONO = { cambiar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h14l-4-4M20 15H6l4 4"/></svg>' };

// ---------- Fechas y estado ----------
const iso = f => `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
const fecha = (t, mas = 0) => { const [a, m, d] = t.split('-').map(Number); return new Date(a, m - 1, d + mas); };
const corta = f => `${f.getDate()} ${MESES[f.getMonth()]}`;
const hoy = () => { const f = new Date(); return { dia: f.getDay(), semana: iso(new Date(f.getFullYear(), f.getMonth(), f.getDate() - f.getDay())) }; };
const proxima = () => iso(fecha(hoy().semana, 7));

let E, datos, vista = 'hoy', cual = 'esta', hoja = null;
const leer = () => { try { return JSON.parse(localStorage.getItem(LLAVE)) || {}; } catch { return {}; } };
const guardar = () => { try { localStorage.setItem(LLAVE, JSON.stringify(E)); } catch { avisar('No se pudo guardar en este celular'); } };
const llaveSemana = () => cual === 'esta' ? hoy().semana : proxima();
const semana = (k = llaveSemana()) => E.semanas[k];
const tengo = s => ({ ...E.despensa, ...s.tengo });
const lista = s => M.compras(s.plan, E.prefs, datos, tengo(s));

function planear(k) {
  const previas = [];
  for (const x in E.semanas) {
    const s = E.semanas[x];
    if (x !== k) for (const i in s.comprado) if (ING[i]?.larga) E.despensa[i] = 1; // lo de larga duración queda en la despensa
    if (Math.abs(fecha(x) - fecha(k)) < 8 * 864e5) previas.push(...s.plan.des, ...s.plan.alm, ...s.plan.cen);
  }
  const h = hoy(), viejo = E.semanas[k];
  const plan = M.generar(E.prefs, datos, { desde: k === h.semana ? h.dia : 0, previas: previas.filter(Boolean), tengo: viejo ? tengo(viejo) : E.despensa, base: viejo?.plan });
  if (!plan) { avisar('No quedan recetas con esos ajustes. Quita alguna restricción.'); return false; }
  E.semanas[k] = { plan, tengo: viejo?.tengo || {}, comprado: viejo?.comprado || {} };
  for (const x of Object.keys(E.semanas).sort().slice(0, -4)) delete E.semanas[x];
  guardar();
  return true;
}

// ---------- Textos de cantidades ----------
const frac = n => {
  const e = Math.floor(n + 0.06), r = n - e, f = r > 0.62 ? '¾' : r > 0.4 ? '½' : r > 0.12 ? '¼' : '';
  return (e || !f ? String(e) : '') + f;
};
function cantidad(k, n) {
  const c = ING[k];
  if (k === 'sal') return 'al gusto';
  if (k === 'laurel') return `${Math.max(1, Math.round(n / 0.4))} hojas`;
  if (k === 'aceite' || k === 'soya') return n < 12 ? `${frac(Math.max(n / 5, .5))} cdta` : `${frac(n / 15)} cda`;
  if (c.s === 'Despensa' && k !== 'panela') return n < 0.6 ? '1 pizca' : `${frac(Math.max(n / 2.5, .25))} cdta`;
  if (c.u === 'g' && c.pieza) return `${frac(Math.max(n / c.pieza, .5))} ${n / c.pieza > 1.12 ? 'unidades' : 'unidad'} (${Math.round(n / 5) * 5} g)`;
  if (c.u === 'g' || c.u === 'ml') return n >= 1000 ? `${(n / 1000).toFixed(1).replace('.', ',')} ${c.u === 'g' ? 'kg' : 'L'}` : `${Math.max(5, Math.round(n / 5) * 5)} ${c.u}`;
  const una = n <= 1;
  return `${frac(n)} ${c.u === 'ud' ? (una ? 'unidad' : 'unidades') : una ? c.u.replace(/s$/, '') : c.u}`;
}
const porcionesTxt = n => `${n} ${n === 1 ? 'porción' : 'porciones'}`;

// ---------- Vistas ----------
const DIBUJO = `<svg viewBox="0 0 340 190" aria-hidden="true"><ellipse cx="170" cy="176" rx="130" ry="11" fill="#7a2d18"/>
<g class="vapor" fill="none" stroke="#f6c9a0" stroke-width="7" stroke-linecap="round"><path d="M128 52c-14-15 13-21 0-42M170 46c-14-15 13-21 0-42M212 52c-14-15 13-21 0-42"/></g>
<path d="M44 88q-26 2-22 20t34 12M296 88q26 2 22 20t-34 12" fill="none" stroke="#4d1a0d" stroke-width="13" stroke-linecap="round"/>
<path d="M44 82h252c4 58-30 94-82 94h-88c-52 0-86-36-82-94z" fill="#5e2212"/><path d="M214 176c52 0 86-36 82-94h-40c2 52-14 82-62 94z" fill="#461709"/>
<path d="M62 112c4 26 16 40 34 50" fill="none" stroke="#8f4630" stroke-width="7" stroke-linecap="round"/>
<ellipse cx="170" cy="82" rx="126" ry="27" fill="#7d3320"/><ellipse cx="170" cy="84" rx="110" ry="20" fill="#d9822b"/><ellipse cx="156" cy="80" rx="80" ry="11" fill="#e99a3f"/>
<path d="M96 82l20-9 14 9-18 9z" fill="#fbe08a"/><path d="M200 90l22-10 12 9-19 8z" fill="#fbe08a"/><circle cx="160" cy="91" r="9" fill="#c8402a"/><circle cx="244" cy="79" r="8" fill="#c8402a"/>
<path d="M176 76q12-15 27-4-13 13-27 4zM128 91q-13-11-23-1 11 11 23 1z" fill="#5d8a45"/></svg>`;

function remojo(d, s) {
  const man = d < 6 ? s.plan : semana(proxima())?.plan, m = (d + 1) % 7;
  if (!man) return '';
  const l = [man.cen[m], M.laboral(m) ? null : man.alm[m]].filter(Boolean).map(i => M.POR_ID[i]);
  const r = l.find(r => r.ing.frijol || r.ing.garbanzo);
  return r ? `<p class="nota"><b>Esta noche, deja en remojo</b> los ${r.ing.frijol ? 'fríjoles' : 'garbanzos'} para mañana: ${esc(r.nombre)}.</p>` : '';
}

function fila(k, d, c, id, sub) {
  const r = M.POR_ID[id];
  return `<div class="item"><button class="txt" data-a="receta" data-k="${k}" data-d="${d}" data-c="${c}"><span class="momento">${COMIDAS[c]}</span><h3>${r.nombre}</h3>${sub ? `<span class="suave chico">${sub}</span>` : ''}</button>
    <button class="icono" data-a="cambiar" data-k="${k}" data-d="${d}" data-c="${c}" aria-label="Cambiar ${COMIDAS[c].toLowerCase()}: ${r.nombre}">${ICONO.cambiar}</button></div>`;
}
function subtitulo(s, d, c) {
  const r = M.POR_ID[s.plan[c][d]], m = `${M.minutos(r, E.prefs)} min`;
  if (c === 'alm' && M.laboral(d)) return s.plan.cen[d - 1] === r.id ? 'Listo desde la noche anterior' : s.plan.cen[d - 1] ? `${m} · se cocina la noche anterior` : m;
  if (c === 'cen' && d < 5 && s.plan.alm[d + 1] === r.id) return `${m} · alcanza para llevar el ${DIAS[d + 1].toLowerCase()}`;
  return m;
}

const VISTAS = {
  hoy() {
    const h = hoy(), s = semana(h.semana), d = h.dia, k = h.semana, n = E.prefs.personas;
    const cocina = M.cocinar(s.plan, d), a = cocina[0], otra = cocina[1], r = M.POR_ID[a.id];
    return `<section class="hero">${DIBUJO}<p>${DIAS[d]} ${corta(new Date())} · Esta noche cocinas</p><h1>${r.nombre}</h1>
      <div class="reparto">${a.para === 'llevar' ? '' : `<span><b>${n}</b>para cenar</span>`}${a.para === 'cena' ? '' : `<span><b>${n}</b>para llevar mañana</span>`}<span><b>${M.minutos(r, E.prefs)}</b>minutos</span></div>
      <div class="fila"><button class="btn claro" data-a="receta" data-k="${k}" data-d="${d}" data-c="cen">Ver receta</button></div></section>
      <div class="cuerpo">${otra ? `<p class="nota">También cocinas <b>${M.POR_ID[otra.id].nombre}</b>: ${porcionesTxt(n)} para llevar mañana.</p>` : ''}${remojo(d, s)}
      <section><h2>Hoy en la mesa</h2><div class="lista">${['des', 'alm', 'cen'].filter(c => s.plan[c][d]).map(c => fila(k, d, c, s.plan[c][d], subtitulo(s, d, c))).join('')}</div></section>
      ${d === 6 && !semana(proxima()) ? `<button class="btn" data-a="planear-proxima">Planear la próxima semana</button>` : ''}</div>`;
  },
  semana() {
    const k = llaveSemana(), s = semana(k), h = hoy();
    return `<header class="cab"><h1>Tu semana</h1><p class="suave">${corta(fecha(k))} al ${corta(fecha(k, 6))}</p></header><div class="cuerpo">${selector()}${s ? `${prohibidas(s)}
      ${resumen(s)}<div class="fila"><button class="btn linea" data-a="rehacer">Armar otra semana</button></div>
      ${DIAS.map((n, d) => {
        const c = ['des', 'alm', 'cen'].filter(c => s.plan[c][d]), pas = cual === 'esta' && d < h.dia;
        return c.length ? `<section class="dia ${cual === 'esta' && d === h.dia ? 'hoy' : ''} ${pas ? 'pasado' : ''}"><h2>${n} <span class="suave chico">${corta(fecha(k, d))}</span></h2>${c.map(c => fila(k, d, c, s.plan[c][d], subtitulo(s, d, c))).join('')}</section>` : '';
      }).join('')}` : sinPlan()}</div>`;
  },
  compras() {
    const s = semana();
    if (!s) return `<header class="cab"><h1>Compras</h1></header><div class="cuerpo">${selector()}${sinPlan()}</div>`;
    const l = lista(s), comprar = l.items.filter(i => !i.tengo), ya = l.items.filter(i => i.tengo), grupos = {};
    for (const i of comprar) { const t = i.compra?.tienda || 'Sin precio', g = grupos[t] || (grupos[t] = {}); (g[ING[i.k].s] || (g[ING[i.k].s] = [])).push(i); }
    const item = i => {
      const o = i.compra, hecho = s.comprado[i.k];
      return `<div class="item ${hecho ? 'hecho' : ''}"><input type="checkbox" class="check" id="c-${i.k}" data-a="comprado" data-k="${i.k}" ${hecho ? 'checked' : ''} aria-label="Comprado: ${ING[i.k].n}">
        <button class="txt" data-a="producto" data-k="${i.k}"><h3>${ING[i.k].n}</h3><span class="suave chico">${o ? `${o.n} × ${esc(o.nombre)}${o.est ? ' · precio estimado' : ''}` : 'Toca para poner el precio'}</span></button><span class="precio">${o ? plata(o.total) : '—'}</span></div>`;
    };
    return `<header class="cab"><h1>Compras</h1></header><div class="cuerpo">${selector()}${prohibidas(s)}${resumen(s, l)}
      <p class="suave chico">Toca un producto para corregir su precio o decir que ya lo tienes.</p>
      ${['D1', 'Éxito', 'Sin precio'].filter(t => grupos[t]).map(t => `<section><h2>${t} <span class="suave chico">${plata(Object.values(grupos[t]).flat().reduce((a, i) => a + (i.compra?.total || 0), 0))}</span></h2>
        ${SECCIONES.filter(g => grupos[t][g]).map(g => `<p class="momento" style="margin-top:14px">${g}</p><div class="lista">${grupos[t][g].map(item).join('')}</div>`).join('')}</section>`).join('')}
      ${ya.length ? `<section><h2>Ya lo tengo</h2><div class="lista">${ya.map(i => `<div class="item"><div><h3>${ING[i.k].n}</h3></div><button class="btn linea" data-a="falta" data-k="${i.k}">Comprar</button></div>`).join('')}</div></section>` : ''}
      <div class="fila"><button class="btn linea" data-a="copiar">Copiar la lista</button></div>
      <p class="suave chico">Precios de D1 leídos el ${corta(fecha(datos.d1.fecha))}; los de Éxito salen de tus pedidos del ${corta(fecha(FECHA_EXITO))}, salvo los marcados como estimados. En tienda pueden variar.</p></div>`;
  },
  ajustes() {
    const p = E.prefs, chip = (a, v, t, on) => `<button data-a="${a}" data-v="${v}" aria-pressed="${on}">${t}</button>`;
    const evitables = Object.keys(ING).filter(k => !ING[k].compra && ING[k].s !== 'Despensa').sort((a, b) => ING[a].n.localeCompare(ING[b].n));
    const n = M.RECS.filter(r => M.permitida(r, p)).length;
    return `<header class="cab"><h1>Ajustes</h1><p class="suave">${n} de ${M.RECS.length} recetas sirven con estos ajustes.</p></header><div class="cuerpo">
      <div class="campo"><h2>Personas</h2><div class="paso"><button data-a="personas" data-v="-1" aria-label="Una persona menos">−</button><b>${p.personas}</b><button data-a="personas" data-v="1" aria-label="Una persona más">+</button></div></div>
      <div class="campo"><label for="presu"><h2>Presupuesto semanal</h2></label><input id="presu" inputmode="numeric" value="${plata(p.presupuesto)}"></div>
      <div class="campo"><h2>Tiempo máximo entre semana</h2><div class="chips">${[30, 35, 40, 60].map(m => chip('minutos', m, `${m} min`, p.minutos === m)).join('')}</div></div>
      <div class="campo"><h2>Dónde compras</h2><div class="chips">${chip('tienda', 'd1', 'D1, y Éxito si falta algo', p.tienda === 'd1')}${chip('tienda', 'ambas', 'Lo más barato de los dos', p.tienda === 'ambas')}</div></div>
      <div class="campo"><h2>Tu cocina</h2><div class="chips">${[['estufa', 'Estufa'], ['freidora', 'Freidora de aire'], ['licuadora', 'Licuadora'], ['microondas', 'Microondas'], ['olla', 'Olla a presión']].map(([v, t]) => chip('equipo', v, t, p.equipo.includes(v))).join('')}</div></div>
      <div class="campo"><h2>Alergias</h2><div class="chips">${[['lacteos', 'Lácteos'], ['huevo', 'Huevo'], ['gluten', 'Gluten'], ['pescado', 'Pescado'], ['soya', 'Soya']].map(([v, t]) => chip('alergias', v, t, p.alergias.includes(v))).join('')}</div><p class="suave chico">Quita las recetas con ese ingrediente. Revisa siempre la etiqueta: puede haber trazas.</p></div>
      <div class="campo"><h2>Nunca en la mesa</h2><div class="chips"><span class="fijo">Cebolla: nunca</span>${evitables.map(k => chip('evitar', k, ING[k].n, p.evitar.includes(k))).join('')}</div></div>
      <button class="btn" data-a="rehacer">Rehacer el plan con estos ajustes</button>
      <p class="suave chico">Todo se guarda solo en este celular. Si borras los datos del navegador, se pierde.</p></div>`;
  },
};
const selector = () => `<div class="seg">${[['esta', 'Esta semana'], ['proxima', 'Próxima']].map(([v, t]) => `<button data-a="cual" data-v="${v}" aria-pressed="${cual === v}">${t}</button>`).join('')}</div>`;
const sinPlan = () => `<section class="campo"><h2>Aún no has planeado esta semana</h2><p class="suave">Va del domingo ${corta(fecha(proxima()))} al sábado ${corta(fecha(proxima(), 6))}.</p><button class="btn" data-a="planear-proxima">Planear la próxima semana</button></section>`;
const prohibidas = s => {
  const m = [...new Set(M.casillas(s.plan).filter(x => !M.permitida(x.r, E.prefs)).map(x => x.r.nombre))];
  return m.length ? `<div class="nota alerta campo"><p><b>Este plan no respeta tus ajustes actuales:</b> ${m.join(', ')}.</p><button class="btn" data-a="rehacer">Rehacer el plan</button></div>` : '';
};
function resumen(s, l = lista(s)) {
  const t = M.tope(s.plan, E.prefs), sobra = t - l.total, dias = M.casillas(s.plan).length;
  return `<section class="total"><p class="cifra">${plata(l.total)}</p><div class="barra ${sobra < 0 ? 'mal' : ''}"><i style="width:${Math.min(100, l.total / t * 100 || 0)}%"></i></div>
    <p>${sobra >= 0 ? `Te sobran ${plata(sobra)} de ${plata(t)}` : `Te pasas ${plata(-sobra)} de ${plata(t)}. Cambia un plato o marca lo que ya tienes.`}${dias < 21 ? ` <span class="suave">(presupuesto de los días que quedan)</span>` : ''}</p></section>`;
}

function pintar(arriba) {
  $('#vista').innerHTML = VISTAS[vista]();
  document.querySelectorAll('#nav button').forEach(b => b.dataset.v === vista ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  if (arriba) scrollTo(0, 0);
}
let reloj;
function avisar(t) { const a = $('#aviso'); a.textContent = t; a.classList.add('ve'); clearTimeout(reloj); reloj = setTimeout(() => a.classList.remove('ve'), 3500); }
function abrir(html) { const h = $('#hoja'); h.innerHTML = `<div class="hoja"><div class="cierra"><button data-a="cerrar">Cerrar</button></div>${html}</div>`; if (!h.open) h.showModal(); h.scrollTop = 0; }

// ---------- Hojas ----------
function verReceta(k, d, c) {
  const s = semana(k), id = s.plan[c][d], r = M.POR_ID[id], n = E.prefs.personas;
  const junto = (c === 'cen' && d < 5 && s.plan.alm[d + 1] === id) || (c === 'alm' && M.laboral(d) && s.plan.cen[d - 1] === id);
  const total = junto ? n * 2 : n, legumbre = r.ing.frijol || r.ing.garbanzo;
  abrir(`<div class="campo"><h1>${r.nombre}</h1><p class="suave">${M.minutos(r, E.prefs)} min · ${porcionesTxt(total)}${legumbre ? ' · remojo desde la noche anterior' : ''}</p></div>
    ${junto ? `<p class="nota"><b>Sirve ${n} para la cena y guarda ${n} para llevar.</b> Refrigera antes de 2 horas y al día siguiente calienta hasta que humee.</p>` : ''}
    <section class="campo"><h2>Ingredientes</h2><ul class="ing">${Object.keys(r.ing).sort((a, b) => (ING[a].s === 'Despensa') - (ING[b].s === 'Despensa')).map(i => `<li><span>${ING[i].n}</span><b>${cantidad(i, r.ing[i] * total)}</b></li>`).join('')}</ul></section>
    <section class="campo"><h2>Preparación</h2><ol class="pasos">${r.pasos.map(p => `<li><span>${p}</span></li>`).join('')}</ol></section>
    <button class="btn linea" data-a="cambiar" data-k="${k}" data-d="${d}" data-c="${c}">Cambiar este plato</button>`);
}
function verCambio(k, d, c, junto) {
  const s = semana(k), id = s.plan[c][d];
  const pareja = (c === 'cen' && d < 5 && s.plan.alm[d + 1] === id) || (c === 'alm' && M.laboral(d) && s.plan.cen[d - 1] === id);
  if (junto === undefined) junto = pareja;
  hoja = { k, d, c, junto };
  const alt = M.alternativas(s.plan, c, d, E.prefs, datos, tengo(s), junto);
  abrir(`<div class="campo"><h2>Cambiar ${COMIDAS[c].toLowerCase()} del ${DIAS[d].toLowerCase()}</h2><p class="suave">Ahora: ${M.POR_ID[id].nombre}</p></div>
    ${pareja ? `<div class="seg"><button data-a="junto" data-v="1" aria-pressed="${junto}">Cena y almuerzo</button><button data-a="junto" data-v="" aria-pressed="${!junto}">Solo ${COMIDAS[c].toLowerCase()}</button></div>` : ''}
    <div class="lista">${alt.map(({ r, usada, dif }) => `<button class="item" data-a="elegir" data-v="${r.id}"><div><h3>${r.nombre}</h3><span class="suave chico">${M.minutos(r, E.prefs)} min${usada ? ' · ya está en la semana' : ''}</span></div><span class="precio">${dif ? (dif > 0 ? '+' : '−') + plata(Math.abs(dif)) : 'igual'}</span></button>`).join('') || '<p>No hay otra receta que sirva aquí con tus ajustes.</p>'}</div>`);
}
function verProducto(k) {
  const s = semana(), i = lista(s).items.find(x => x.k === k), o = i.compra, c = ING[k], partes = Object.keys(i.partes);
  hoja = { k };
  abrir(`<div class="campo"><h1>${c.n}</h1><p>Necesitas ${partes.length > 1 || partes[0] !== k ? partes.map(x => `${cantidad(x, i.partes[x])} de ${ING[x].n.toLowerCase()}`).join(' y ') : k === 'sal' ? 'solo un poco' : cantidad(k, i.necesita)}.</p>
    ${o ? `<p>${o.tienda}: ${esc(o.nombre)}, ${plata(o.precio)}.${o.url ? ` <a href="${esc(o.url)}" target="_blank" rel="noopener">Ver en D1</a>` : ''}</p>` : ''}
    ${c.etiqueta ? '<p class="nota">Revisa la etiqueta: algunas marcas agregan caldo o condimentos con cebolla.</p>' : ''}</div>
    ${i.tengo ? '' : `<button class="btn" data-a="tengo" data-k="${k}">Ya lo tengo</button>`}
    <form class="campo" id="form-precio"><h2>Corregir el precio</h2>
      <label class="campo" for="f-tienda">Tienda<select id="f-tienda"><option>Éxito</option><option ${o?.tienda === 'D1' ? 'selected' : ''}>D1</option></select></label>
      <label class="campo" for="f-precio">Precio del paquete<input id="f-precio" inputmode="numeric" required value="${o ? o.precio : ''}"></label>
      <label class="campo" for="f-q">Contenido (${c.u === 'g' ? 'gramos' : c.u === 'ml' ? 'mililitros' : c.u === 'ud' ? 'unidades' : c.u})<input id="f-q" inputmode="decimal" required value="${o ? o.q : ''}"></label>
      <div class="fila"><button class="btn">Guardar precio</button>${E.propios[k] ? `<button type="button" class="btn linea" data-a="auto" data-k="${k}">Volver al automático</button>` : ''}</div></form>`);
}

// ---------- Acciones ----------
const cerrar = () => $('#hoja').close();
const alternar = (l, v) => l.includes(v) ? l.filter(x => x !== v) : [...l, v];
const refrescar = () => { datos.memo = null; guardar(); pintar(); };
const ACCIONES = {
  ir: b => { vista = b.dataset.v; pintar(true); },
  cual: b => { cual = b.dataset.v; pintar(true); },
  cerrar,
  receta: b => verReceta(b.dataset.k, +b.dataset.d, b.dataset.c),
  cambiar: b => verCambio(b.dataset.k, +b.dataset.d, b.dataset.c),
  junto: b => verCambio(hoja.k, hoja.d, hoja.c, !!b.dataset.v),
  elegir: b => { const s = semana(hoja.k); s.plan = M.cambiar(s.plan, hoja.c, hoja.d, b.dataset.v, hoja.junto); refrescar(); cerrar(); avisar('Plato cambiado. La lista de compras ya está al día.'); },
  'planear-proxima': () => { if (planear(proxima())) { cual = 'proxima'; vista = 'semana'; pintar(true); } },
  rehacer: () => {
    if (!confirm('Se cambiarán los platos que quedan de la semana. ¿Seguimos?')) return;
    const k = vista === 'ajustes' ? hoy().semana : llaveSemana();
    if (!planear(k)) return;
    if (vista === 'ajustes') { if (semana(proxima())) planear(proxima()); cual = 'esta'; vista = 'semana'; }
    pintar(true); avisar('Listo, semana nueva.');
  },
  producto: b => verProducto(b.dataset.k),
  comprado: b => { const s = semana(); if (b.checked) s.comprado[b.dataset.k] = 1; else delete s.comprado[b.dataset.k]; guardar(); b.closest('.item').classList.toggle('hecho', b.checked); },
  tengo: b => { const k = b.dataset.k; (ING[k].larga ? E.despensa : semana().tengo)[k] = 1; refrescar(); cerrar(); },
  falta: b => { delete E.despensa[b.dataset.k]; delete semana().tengo[b.dataset.k]; refrescar(); },
  auto: b => { delete E.propios[b.dataset.k]; refrescar(); cerrar(); },
  personas: b => { E.prefs.personas = Math.min(8, Math.max(1, E.prefs.personas + +b.dataset.v)); refrescar(); },
  minutos: b => { E.prefs.minutos = +b.dataset.v; refrescar(); },
  tienda: b => { E.prefs.tienda = b.dataset.v; refrescar(); },
  equipo: b => { E.prefs.equipo = alternar(E.prefs.equipo, b.dataset.v); refrescar(); },
  alergias: b => { E.prefs.alergias = alternar(E.prefs.alergias, b.dataset.v); refrescar(); },
  evitar: b => { E.prefs.evitar = alternar(E.prefs.evitar, b.dataset.v); refrescar(); },
  async copiar() {
    const l = lista(semana()), t = ['D1', 'Éxito'].map(x => { const i = l.items.filter(i => !i.tengo && i.compra?.tienda === x); return i.length ? `${x}\n` + i.map(i => `- ${i.compra.n} × ${i.compra.nombre} (${plata(i.compra.total)})`).join('\n') : ''; }).filter(Boolean).join('\n\n') + `\n\nTotal: ${plata(l.total)}`;
    try { await navigator.clipboard.writeText(t); avisar('Lista copiada'); } catch { avisar('No se pudo copiar la lista'); }
  },
};
document.addEventListener('click', e => {
  if (e.target === $('#hoja')) return cerrar();
  const b = e.target.closest('[data-a]');
  if (b) ACCIONES[b.dataset.a](b);
});
document.addEventListener('submit', e => {
  e.preventDefault();
  const precio = +$('#f-precio').value.replace(/\D/g, ''), q = parseFloat($('#f-q').value.replace(',', '.'));
  if (!(precio > 0 && q > 0)) return avisar('Escribe un precio y un contenido mayores que cero');
  E.propios[hoja.k] = { tienda: $('#f-tienda').value, precio, q };
  refrescar(); cerrar(); avisar('Precio guardado');
});
document.addEventListener('change', e => {
  if (e.target.id !== 'presu') return;
  const n = +e.target.value.replace(/\D/g, '');
  if (n >= 10000) E.prefs.presupuesto = n; else avisar('El presupuesto mínimo es $10.000');
  refrescar();
});
// Al volver a la app otro día, muestra el día correcto.
let ultimo = '';
function alDia() {
  const h = hoy(), marca = h.semana + h.dia;
  if (marca === ultimo) return;
  ultimo = marca;
  if (!semana(h.semana) || !semana(h.semana).plan.cen[h.dia]) { delete E.semanas[h.semana]; if (!planear(h.semana)) vista = 'ajustes'; }
  pintar();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && datos) alDia(); });

(async () => {
  const g = leer();
  E = { despensa: {}, propios: {}, semanas: {}, ...g, prefs: { ...M.PREFS, ...g.prefs } };
  try {
    const r = await fetch('data/d1.json');
    if (!r.ok) throw 0;
    datos = { d1: await r.json(), get propios() { return E.propios; } };
    alDia();
  } catch (x) { console.error(x); $('#vista').innerHTML = '<p class="cargando">No se pudieron cargar los precios. Revisa tu conexión y vuelve a abrir la app.</p>'; }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
}
