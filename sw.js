// Biology Practice Lab — Offline Service Worker (v11)
const CACHE_NAME = "bio-practice-lab-v11";
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./data/manifest.json",
  "./data/tests/1878708.json",
  "./data/chapters/bio_23.json",
  "./data/chapters/bio_24.json",
  "./data/chapters/bio_26.json",
  "./data/chapters/bio_5.json",
  "./data/chapters/bio_6.json",
  "./data/chapters/bio_7.json",
  "./data/chapters/chem_18.json",
  "./data/chapters/phy_23.json",
  "./data/chapters/phy_24.json",
  "./assets/img/bio_23_008.png",
  "./assets/img/bio_23_021.png",
  "./assets/img/bio_24_006.png",
  "./assets/img/bio_24_014.png",
  "./assets/img/bio_24_035.png",
  "./assets/img/bio_24_044.png",
  "./assets/img/bio_24_061.png",
  "./assets/img/bio_24_090.png",
  "./assets/img/bio_24_091.png",
  "./assets/img/bio_24_099.png",
  "./assets/img/bio_24_125.png",
  "./assets/img/bio_24_166.png",
  "./assets/img/bio_26_004.png",
  "./assets/img/bio_26_016.png",
  "./assets/img/bio_26_017.png",
  "./assets/img/bio_26_023.png",
  "./assets/img/bio_26_025.png",
  "./assets/img/chem_18_003.png",
  "./assets/img/chem_18_004.png",
  "./assets/img/chem_18_052.png",
  "./assets/img/chem_18_053.png",
  "./assets/img/chem_18_064.png",
  "./assets/img/phy_23_020.png",
  "./assets/img/phy_23_022.png",
  "./assets/img/phy_23_034.png",
  "./assets/img/phy_23_046.png",
  "./assets/img/phy_23_052.png",
  "./assets/img/phy_23_053.png",
  "./assets/img/phy_23_059.png",
  "./assets/img/phy_23_063.png",
  "./assets/img/phy_23_092.png",
  "./assets/img/phy_23_119.png",
  "./assets/img/phy_23_121.png",
  "./assets/img/phy_24_026.png",
  "./assets/img/phy_24_056.png",
  "./assets/img/phy_24_057.png",
  "./assets/img/q1.png",
  "./assets/img/q11.png",
  "./assets/img/q16.png",
  "./assets/img/q3.png",
  "./assets/img/q36.png",
  "./assets/img/q45.png",
  "./assets/img/q71.png",
  "./assets/img/q72.png",
  "./assets/img/q81.png",
  "./assets/img/q85.png",
  "./assets/img/q87.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Network-first for manifest & index so updates propagate cleanly on GitHub Pages
  if (url.pathname.endsWith("/manifest.json") || url.pathname.endsWith("/index.html") || url.pathname === "/") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Cache-first for chapter JSON & PNG assets
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      });
    })
  );
});
