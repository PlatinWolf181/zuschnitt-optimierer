/* Service Worker des Zuschnittoptimierers: Mit Internet kommt immer die neueste Version
   (Netz zuerst), ohne Internet - etwa an der Maschine ohne WLAN - die zuletzt geladene aus
   dem Zwischenspeicher. Die Projekte selbst liegen im Browser (localStorage), nicht hier. */
const CACHE = "zuschnitt-v1";
const START = ["./", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"];
const wurzel = () => new URL("./", self.registration.scope).href;

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(START)).catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(namen => Promise.all(namen.filter(n => n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const r = e.request, url = new URL(r.url);
  if (url.origin !== self.location.origin || r.method !== "GET") return;
  e.respondWith(netzZuerst(r, url));
});

async function netzZuerst(r, url) {
  const seite = r.mode === "navigate", schluessel = seite ? wurzel() : url.origin + url.pathname;
  try {
    const a = seite
      ? await fetch(r.url, { cache: "no-cache", redirect: "manual", credentials: "same-origin" })
      : await fetch(r);
    if (a.ok && a.type === "basic") { const c = await caches.open(CACHE); await c.put(schluessel, a.clone()); }
    return a;
  } catch (fehler) {
    const alt = await caches.match(schluessel, { cacheName: CACHE });
    if (alt) return alt;
    throw fehler;
  }
}
