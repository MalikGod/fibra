/* Fibra — offline. Stale-while-revalidate: responde do cache e atualiza por trás.
   Ao mudar a lista de arquivos, suba VERSION. */
const VERSION = 'v1', PREFIX = 'fibra-', CACHE = PREFIX + VERSION;
const FILES = [
  'index.html', 'manifest.webmanifest',
  'css/style.css', 'css/treino.css', 'css/dieta.css', 'css/progresso.css', 'css/hoje.css',
  'js/core.js', 'js/data/exercises.js', 'js/data/programs.js', 'js/data/foods.js',
  'js/views/hoje.js', 'js/views/treino.js', 'js/views/dieta.js', 'js/views/progresso.js', 'js/views/plano.js', 'js/views/perfil.js',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png',
];

self.addEventListener('install', (e) => {
  /* tudo ou nada: se um arquivo falhar, a versão anterior continua valendo */
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;
  const nav = req.mode === 'navigate', key = nav ? new URL('index.html', self.registration.scope).href : url.origin + url.pathname;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = await c.match(key);
    const net = fetch(nav ? key : req.url, { cache: 'no-cache' }).then(async (r) => { if (r.ok && !r.redirected) await c.put(key, r.clone()); return r; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net.catch(() => Response.error());
  }));
});
