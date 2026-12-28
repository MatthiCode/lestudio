// Permet de jouer hors ligne. Le réseau passe toujours en premier : une mise à jour
// du jeu arrive donc dès l'ouverture suivante, et la copie locale ne sert que de secours.
const CACHE = 'lestudio', POLICES = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
const garde = url => url.startsWith(self.registration.scope) || POLICES.test(url);
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || !garde(r.url)) return;
  const nav = r.mode === 'navigate';
  e.respondWith((async () => {
    const c = await caches.open(CACHE), copie = () => nav ? c.match(self.registration.scope) : c.match(r.url);
    const reseau = fetch(r).then(async x => { if (x.ok || x.type === 'opaque') await c.put(nav ? self.registration.scope : r.url, x.clone()).catch(() => {}); return x; });
    e.waitUntil(reseau.catch(() => {}));
    try { // réseau trop lent : au bout de 5 s on prend la copie si elle existe
      return await Promise.race([reseau, new Promise((_, non) => setTimeout(non, 5000))]);
    } catch { return (await copie()) || reseau; }
  })());
});
// La page envoie la liste de ses fichiers : on garde ceux-là, on retire les anciens.
self.addEventListener('message', e => {
  if (!Array.isArray(e.data?.fichiers)) return;
  e.waitUntil((async () => {
    const c = await caches.open(CACHE), liste = new Set([self.registration.scope, ...e.data.fichiers.filter(garde)]);
    let complet = true;
    for (const u of liste) if (!await c.match(u)) try { const x = await fetch(u, POLICES.test(u) && u.includes('googleapis') ? { mode: 'no-cors' } : {}); if (x.ok || x.type === 'opaque') await c.put(u, x); else complet = false; } catch { complet = false; }
    if (complet) for (const k of await c.keys()) if (!liste.has(k.url) && !POLICES.test(k.url)) await c.delete(k);
  })());
});
