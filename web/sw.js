/* Discover Fusion — offline service worker */
const CACHE = "discover-fusion-v3";
const ASSETS = [
  "./",
  "index.html",
  "app.js",
  "styles.css",
  "data.json",
  "timetable.json",
  "manifest.json",
  "design/styles.css",
  "design/tokens/fonts.css",
  "design/tokens/colors.css",
  "design/tokens/typography.css",
  "design/tokens/spacing.css",
  "design/tokens/base.css",
  "design/assets/logo-wordmark.svg",
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Cross-origin (Spotify/SoundCloud embeds, Google Fonts) -> straight to network.
  if (url.origin !== location.origin) return;

  // data.json: network-first (fresh when online, cached fallback offline).
  if (url.pathname.endsWith("/data.json")) {
    e.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
        return res;
      }).catch(() => caches.match(req))
    );
    return;
  }

  // Everything else: cache-first, fall back to network (and cache it).
  e.respondWith(
    caches.match(req).then((cached) =>
      cached ||
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
        return res;
      })
    )
  );
});
