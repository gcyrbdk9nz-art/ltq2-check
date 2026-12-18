// LTQ2 Check: funciona sem internet. Troque VERSION a cada publicação.
// O site github.io pode ter outros apps: este só mexe nos caches com o prefixo "ltq2-".
const VERSION = "ltq2-3-qualidade";
const CORE = ["./","index.html","app.css","tema.js","itens.js","foto.js","qualidade.js","camera.js","planilha.js","app.js","manifest.webmanifest",
  "icons/icon-192-l2.png","icons/icon-512-l2.png","icons/apple-touch-icon-l2.png","icons/logo-l2.png",
  "fonts/plus-jakarta-sans-latin-400-normal.woff2","fonts/plus-jakarta-sans-latin-500-normal.woff2","fonts/plus-jakarta-sans-latin-600-normal.woff2","fonts/plus-jakarta-sans-latin-700-normal.woff2","fonts/plus-jakarta-sans-latin-800-normal.woff2"];
self.addEventListener("install", e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("ltq2-") && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then(x => x.put(req, c)); } return r; })
    .catch(() => caches.match(req, { cacheName: VERSION, ignoreSearch: true }).then(h => h || (req.mode === "navigate" ? caches.match("index.html", { cacheName: VERSION }) : undefined))));
});
