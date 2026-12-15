// Guarda os arquivos do jogo para funcionar mesmo com internet ruim.
// Ao mudar o jogo, troque o número da versão abaixo.
const CACHE_NAME = 'universo-funcoes-v3';
const ASSETS = ['./', './index.html', './style.css', './main.js', './levels.js', './questions.js', './manifest.json', './icon-512.png'];

self.addEventListener('install', event => {
    self.skipWaiting();
    event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)));
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(names => Promise.all(names.map(n => (n !== CACHE_NAME ? caches.delete(n) : null))))
            .then(() => self.clients.claim())
    );
});

// Primeiro tenta a internet; se falhar, usa o que está guardado
self.addEventListener('fetch', event => {
    if (event.request.method !== 'GET') return;
    event.respondWith(
        fetch(event.request)
            .then(res => {
                const copy = res.clone();
                if (res.ok && new URL(event.request.url).origin === location.origin) {
                    caches.open(CACHE_NAME).then(c => c.put(event.request, copy));
                }
                return res;
            })
            .catch(() => caches.match(event.request))
    );
});
