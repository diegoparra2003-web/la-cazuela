// Red primero y copia guardada si no hay conexión: así la lista de compras abre dentro del supermercado.
const CACHE = 'cazuela-5';
const ARCHIVOS = ['./', 'index.html', 'estilo.css', 'recetas.js', 'productos.js', 'motor.js', 'dibujos.js', 'app.js', 'data/d1.json', 'titulos.woff2', 'manifest.webmanifest', 'icons/icono.svg', 'icons/icono-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('cazuela-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), guardado = await c.match(e.request, { ignoreSearch: true });
    const red = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!guardado) return red;
    red.catch(() => {});
    const espera = new Promise(ok => setTimeout(() => ok(guardado), 3000)); // señal muy lenta: usa la copia
    return Promise.race([red.catch(() => guardado), espera]);
  })());
});
