// Qué se compra para cada ingrediente. d1: [ruta en d1.com.co, contenido]. ex: [nombre, precio, contenido] en Éxito.
// larga: dura varias semanas. etiqueta: conviene revisar que no lleve cebolla. est: precio estimado, sin confirmar en tienda.
const FECHA_EXITO = '2026-12-29'; // capturas de pedidos; precio normal cuando había descuento
const G = 'g', ML = 'ml', UD = 'ud';
const INGREDIENTES = {
  // Verduras y frutas
  tomate: { n: 'Tomate', u: G, s: 'Verduras y frutas', pieza: 110, d1: [['tomate-chonto-x-1000g-12005556', 1000]] },
  zanahoria: { n: 'Zanahoria', u: G, s: 'Verduras y frutas', pieza: 120, d1: [['zanahoria-x-1000g-12002258', 1000]] },
  papa: { n: 'Papa', u: G, s: 'Verduras y frutas', pieza: 150, d1: [['papa-pareja-2500g-12009027', 2500], ['papa-capira-x-2500g-12006191', 2500]], ex: [['Papa Frescampo 2 kg', 13000, 2000]] },
  criolla: { n: 'Papa criolla', u: G, s: 'Verduras y frutas', d1: [['papa-criolla-1000g-12007453', 1000]], ex: [['Papa criolla Frescampo 1 kg', 8840, 1000]] },
  platano: { n: 'Plátano', u: G, s: 'Verduras y frutas', pieza: 300, d1: [['platano-harton-x-1000g-12000110', 1000]], ex: [['Plátano verde, unidad', 2097, 300]] },
  verde: { n: 'Plátano verde', u: G, compra: 'platano', pieza: 300 },
  maduro: { n: 'Plátano maduro', u: G, compra: 'platano', pieza: 300 },
  yuca: { n: 'Yuca', u: G, s: 'Verduras y frutas', ex: [['Yuca 1 kg', 3800, 1000]], est: 1 },
  ahuyama: { n: 'Ahuyama', u: G, s: 'Verduras y frutas', d1: [['ahuyama-variedad-unidad-12006188', 1200]] },
  habichuela: { n: 'Habichuela', u: G, s: 'Verduras y frutas', ex: [['Habichuela 500 g', 3500, 500]], est: 1 },
  repollo: { n: 'Repollo', u: G, s: 'Verduras y frutas', ex: [['Repollo, unidad', 3500, 1000]], est: 1 },
  lechuga: { n: 'Lechuga', u: G, s: 'Verduras y frutas', d1: [['lechuga-verde-crespa-x-180g-12005805', 180]], ex: [['Lechuga batavia, unidad', 3100, 400]] },
  pepino: { n: 'Pepino cohombro', u: G, s: 'Verduras y frutas', pieza: 300, d1: [['pepino-cohombro-12007747', 300]], ex: [['Pepino cohombro, unidad', 2256, 300]] },
  pimenton: { n: 'Pimentón', u: UD, s: 'Verduras y frutas', d1: [['pimenton-unidad-12005183', 1]], ex: [['Pimentón, unidad', 1482, 1]] },
  ajo: { n: 'Ajo', u: 'dientes', s: 'Verduras y frutas', d1: [['ajo-malla-3-und-100g-12002709', 30]] },
  cilantro: { n: 'Cilantro', u: G, s: 'Verduras y frutas', d1: [['cilantro-unidad-100g-12007450', 100]] },
  limon: { n: 'Limón', u: G, s: 'Verduras y frutas', pieza: 60, d1: [['limon-tahiti-x-1000g-12005541', 1000]] },
  aguacate: { n: 'Aguacate', u: UD, s: 'Verduras y frutas', d1: [['aguacate-hass-unidad-12006122', 1], ['aguacate-12002754', 2]] },
  banano: { n: 'Banano', u: UD, s: 'Verduras y frutas', d1: [['banano-12005468', 1]], ex: [['Banano, unidad', 835, 1]] },
  // Carnes, pollo y pescado
  pechuga: { n: 'Pechuga de pollo', u: G, s: 'Carnes, pollo y pescado', etiqueta: 1, d1: [['trozos-pechuga-pollo-brasset-500g-12001277', 500], ['filetes-pechuga-brasset-600g-12002595', 600]] },
  perniles: { n: 'Muslos de pollo', u: G, s: 'Carnes, pollo y pescado', etiqueta: 1, d1: [['maxi-muslos-de-pollo-brasset-800g-12001273', 800]] },
  molida: { n: 'Carne molida de res', u: G, s: 'Carnes, pollo y pescado', d1: [['molida-res-85-15-red-cut-500g-12006573', 500], ['molida-res-95-5-red-cut-500g-12006574', 500]] },
  res: { n: 'Carne de res', u: G, s: 'Carnes, pollo y pescado', d1: [['sudado-res-red-cut-500g-12006276', 500], ['carne-res-para-asar-red-cut-500g-12006599', 500]] },
  cerdo: { n: 'Carne de cerdo', u: G, s: 'Carnes, pollo y pescado', d1: [['pulpa-de-cerdo-redcut-fazenda-500g-12007473', 500], ['lomo-cerdo-red-cut--fazenda-500g-12001637', 500]] },
  pescado: { n: 'Filete de pescado', u: G, s: 'Carnes, pollo y pescado', al: 'pescado', d1: [['filete-basa-400g-12007079', 400], ['filetes-tilapia-captain-bay-400g-12001958', 400]] },
  atun: { n: 'Atún en agua', u: 'latas', s: 'Carnes, pollo y pescado', al: 'pescado', etiqueta: 1, d1: [['atun-en-agua-carlo-forte-170g-12004370', 1], ['duopack-atun-agua-carlo-forte-12005690', 1]], ex: [['Atún en agua Frescampo 110,5 g', 4440, 0.65]] },
  // Huevos y lácteos
  huevo: { n: 'Huevos', u: UD, s: 'Huevos y lácteos', al: 'huevo', d1: [['huevo-tipo-aa-sol-naciente-12-und-12000291', 12], ['huevo-tipo-a-sol-naciente-30-und-12000344', 30], ['huevo-tipo-b-30-und-12002639', 30], ['huevo-tipo-aa-30-und-12003315', 30]], ex: [['Huevo rojo x 30', 15490, 30]] },
  leche: { n: 'Leche entera', u: ML, s: 'Huevos y lácteos', al: 'lacteos', d1: [['leche-entera-bolsa-uht-latti-900ml-12000094', 900], ['leche-entera-tetrapak-uht-latti-900ml-12000543', 900], ['leche-entera-pasteurizada-latti-1000ml-12000052', 1000]], ex: [['Leche entera Frescampo 900 ml', 3550, 900]] },
  queso: { n: 'Queso', u: G, s: 'Huevos y lácteos', al: 'lacteos', d1: [['queso-campesino-bloque-latti-x350g-12006219', 350], ['queso-costeno-bloque-latti-400gr-12005516', 400]] },
  crema: { n: 'Crema de leche', u: G, s: 'Huevos y lácteos', al: 'lacteos', d1: [['crema-de-leche-larga-vida-200-gr-12001250', 200]], ex: [['Crema de leche Alquería 400 g', 11300, 400]] },
  mantequilla: { n: 'Margarina', u: G, s: 'Huevos y lácteos', al: 'lacteos', ex: [['Margarina Rama 125 g', 1500, 125]] },
  // Granos, arepas y pan
  arroz: { n: 'Arroz', u: G, s: 'Granos, arepas y pan', d1: [['arroz-estandar-albar-500grs-12000051', 500], ['arroz-estandar-albar-2500g-12005770', 2500], ['arroz-economico-albar-2000grs-12002541', 2000], ['arroz-diana-500g-12002073', 500]] },
  lenteja: { n: 'Lentejas', u: G, s: 'Granos, arepas y pan', d1: [['lenteja-el-estio-500g-12000042', 500]] },
  frijol: { n: 'Fríjol', u: G, s: 'Granos, arepas y pan', d1: [['frijol-rojo-el-estio-500-g-12004975', 500], ['frijol-calima-el-estio-500g-12000308', 500]] },
  garbanzo: { n: 'Garbanzo', u: G, s: 'Granos, arepas y pan', d1: [['garbanzo-el-estio-500g-12000044', 500]] },
  maiz: { n: 'Maíz tierno', u: G, s: 'Granos, arepas y pan', d1: [['maiz-tierno-cooltivo-340g-12000191', 220], ['maiz-dulce-congelado-cooltivo-500g-12006460', 500]], ex: [['Maíz tierno San Jorge, 2 latas', 10150, 250]] },
  pasta: { n: 'Espagueti', u: G, s: 'Granos, arepas y pan', al: 'gluten', d1: [['spaghetti-caprissima-250g-12000066', 250], ['spaghetti-deliziare-500g-12000286', 500]] },
  avena: { n: 'Avena en hojuelas', u: G, s: 'Granos, arepas y pan', al: 'gluten', d1: [['avena-en-hojuelas-fit-graan-400-g-12007754', 400], ['avena-hojuelas-quaker-400g-12007684', 400]] },
  arepa: { n: 'Arepas blancas', u: UD, s: 'Granos, arepas y pan', d1: [['arepa-blanca-masmai-5-und-500g-12006920', 5], ['arepa-amarilla-5-und-masmai-500-g-12006922', 5]] },
  pan: { n: 'Pan tajado', u: 'tajadas', s: 'Granos, arepas y pan', al: 'gluten', d1: [['pan-tajado-blanco-horneaditos-450g-12000050', 16], ['pan-tajado-integral-horneaditos-450g-12004887', 16]], ex: [['Pan tajado integral masa madre 500 g', 9630, 16]] },
  harinamaiz: { n: 'Harina de maíz', u: G, s: 'Granos, arepas y pan', d1: [['harina-maiz-blanco-quicksy-1kg-12001208', 1000], ['harina-de-maiz-blanca-pan-800g-12005433', 800]] },
  // Despensa
  aceite: { n: 'Aceite', u: ML, s: 'Despensa', larga: 1, d1: [['aceite-imata-420ml-12006825', 420], ['aceite-vegetal-imata-12004358', 900]] },
  sal: { n: 'Sal', u: G, s: 'Despensa', larga: 1, d1: [['sal-refisal-1000g-12002874', 1000]] },
  panela: { n: 'Panela pulverizada', u: G, s: 'Despensa', larga: 1, d1: [['panela-pulverizada-el-refugio-500g-12002415', 500]] },
  soya: { n: 'Salsa de soya', u: ML, s: 'Despensa', larga: 1, al: 'soya', etiqueta: 1, d1: [['salsa-de-soya-zev-178ml-12000440', 178]] },
  comino: { n: 'Comino', u: G, s: 'Despensa', larga: 1, d1: [['comino-speciaria-28g-12003289', 28]] },
  color: { n: 'Color', u: G, s: 'Despensa', larga: 1, etiqueta: 1, d1: [['color-speciaria-40g-12006518', 40]] },
  paprika: { n: 'Paprika', u: G, s: 'Despensa', larga: 1, d1: [['paprika-speciaria-28g-12003839', 28]] },
  pimienta: { n: 'Pimienta', u: G, s: 'Despensa', larga: 1, d1: [['pimienta-molida-speciaria-28g-12003292', 28]] },
  oregano: { n: 'Orégano', u: G, s: 'Despensa', larga: 1, d1: [['oregano-speciaria-20g-12003291', 20]] },
  laurel: { n: 'Laurel', u: G, s: 'Despensa', larga: 1, d1: [['laurel-speciaria-20g-12003290', 20]] },
  canela: { n: 'Canela molida', u: G, s: 'Despensa', larga: 1, d1: [['canela-molida-speciaria-28g-12003282', 28]] },
};
if (typeof module !== 'undefined') module.exports = { INGREDIENTES, FECHA_EXITO };
