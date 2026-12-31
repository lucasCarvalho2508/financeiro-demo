/* Service worker manual e simples (sem @angular/service-worker, para não
 * adicionar dependência nem configuração a mais).
 *
 * O que ele guarda: SÓ o "app shell" — a página e os arquivos dela
 * (HTML/CSS/JS/ícones/manifest), para abrir rápido e até offline depois
 * da primeira visita.
 *
 * O que ele NUNCA guarda: dados do usuário. Os lançamentos ficam no
 * localStorage do navegador (chave própria da demo) —
 * nada disso passa por aqui nem entra em cache. Requisições que não
 * são GET da própria origem são ignoradas.
 *
 * Versão nova sem ficar preso: navegação e index.html são network-first
 * (busca a versão nova; só usa o cache se estiver offline). Os arquivos
 * com hash no nome (JS/CSS do build) são cache-first, porque mudam de
 * nome a cada versão. Ao republicar na Vercel, a próxima abertura online
 * já pega a versão nova.
 */
const CACHE = 'financeiro-demo-shell-v1';
const SHELL = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/favicon.ico',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((chaves) => Promise.all(chaves.filter((c) => c !== CACHE).map((c) => caches.delete(c))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const ehNavegacao =
    request.mode === 'navigate' ||
    url.pathname === '/' ||
    url.pathname.endsWith('/index.html') ||
    url.pathname.endsWith('.webmanifest');

  if (ehNavegacao) {
    // Network-first: versão nova sempre que houver internet.
    event.respondWith(
      fetch(request)
        .then((resposta) => {
          const copia = resposta.clone();
          caches.open(CACHE).then((cache) => cache.put('/index.html', copia));
          return resposta;
        })
        .catch(() => caches.match('/index.html')),
    );
    return;
  }

  // Arquivos do app (JS/CSS com hash, ícones): cache-first, atualiza atrás.
  event.respondWith(
    caches.match(request).then((emCache) => {
      const daRede = fetch(request)
        .then((resposta) => {
          if (resposta.ok) {
            const copia = resposta.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copia));
          }
          return resposta;
        })
        .catch(() => emCache);
      return emCache || daRede;
    }),
  );
});
