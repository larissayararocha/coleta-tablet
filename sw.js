/* Coleta no Tablet — service worker (Rev. 1.3)
 * Guarda os arquivos do app no iPad para abrir sem internet.
 * Estratégia: responde do cache (abre na hora, mesmo offline) e, se houver
 * internet, atualiza o cache em segundo plano — a versão nova entra na
 * próxima abertura. As LEITURAS não passam por aqui: ficam no localStorage.
 */
const CACHE = 'coleta-tablet-1.3';
const ARQUIVOS = ['./', './index.html', './manifest.webmanifest', './apple-touch-icon.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (ev) => {
  ev.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (ev) => {
  ev.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('coleta-tablet-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  ev.respondWith(caches.open(CACHE).then(async (c) => {
    const chave = req.mode === 'navigate' ? './index.html' : req;
    const cache = await c.match(chave, { ignoreSearch: true });
    const rede = fetch(req).then(r => { if (r && r.ok) c.put(chave, r.clone()); return r; }).catch(() => null);
    if (cache) { ev.waitUntil(rede); return cache; }
    const r = await rede;
    return r || new Response('Sem conexão e o app ainda não foi guardado neste aparelho. Abra uma vez com internet.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }));
});
