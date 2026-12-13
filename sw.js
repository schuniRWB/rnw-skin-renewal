// Service worker para RENW Gestão — instalável + funciona offline.
// Importante: nunca serve uma cópia antiga da própria página quando há rede.
// Para o documento principal (navegação), vai sempre à rede primeiro; só usa
// a cópia em cache quando não há mesmo ligação. Ficheiros estáticos (fontes,
// SDK do Firebase) usam cache-first, pois raramente mudam.
const CACHE = 'rnw-erp-shell-v4';

self.addEventListener('install', e => {
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;

  const isPage = e.request.mode === 'navigate' || e.request.destination === 'document';

  if (isPage) {
    // {cache:'no-store'} obriga a ir mesmo à rede, ignorando o cache HTTP do
    // próprio navegador — sem isto, o Cache-Control que o GitHub Pages envia
    // podia fazer o navegador devolver uma cópia antiga da página mesmo
    // quando este fetch() "vai à rede primeiro", dando a sensação de que a
    // atualização ainda não chegou (apesar de já estar publicada no GitHub).
    e.respondWith(
      fetch(e.request, {cache:'no-store'}).then(res => {
        if (res && res.ok) caches.open(CACHE).then(c => c.put(e.request, res.clone()));
        return res;
      }).catch(() => caches.match(e.request))
    );
    return;
  }

  e.respondWith(
    caches.open(CACHE).then(cache =>
      cache.match(e.request).then(cached => {
        const network = fetch(e.request).then(res => {
          if (res && res.ok) cache.put(e.request, res.clone());
          return res;
        }).catch(() => cached);
        return cached || network;
      })
    )
  );
});
