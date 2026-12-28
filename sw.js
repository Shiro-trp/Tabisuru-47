const CACHE_NAME = "tabisuru47-shell-v475";
const APP_SHELL = [
  "./",
  "./index.html",
  "./style.css",
  "./script.js",
  "./data/passes.json",
  "./data/i18n-en.json",
  "./data/dishes.json",
  "./data/places.json",
  "./data/souvenirs.json",
  "./data/transport-nodes.json",
  "./data/backgrounds/coverage.json",
  "./data/backgrounds/manifest.json",
  "./data/transport-services.json",
  "./score-attack.js",
  "./manifest.json",
  "./assets/maps/japan-prefectures.svg",
  "./assets/icons/tabisuru-icon.png",
  "./assets/icons/taxi.png",
  "./assets/icons/plane.png",
  "./assets/icons/ferry.png",
  "./assets/icons/bus.png",
  "./assets/icons/sinkansen.png",
  "./assets/icons/train.png",
  "./assets/backgrounds/spring.jpg",
  "./assets/backgrounds/summer.jpg",
  "./assets/backgrounds/autumn.jpg",
  "./assets/backgrounds/base-scenes/metropolis.svg",
  "./assets/backgrounds/base-scenes/regional-city.svg",
  "./assets/backgrounds/base-scenes/suburban.svg",
  "./assets/backgrounds/base-scenes/rural.svg",
  "./assets/backgrounds/base-scenes/coastal.svg",
  "./assets/backgrounds/base-scenes/mountain.svg",
  "./assets/backgrounds/base-scenes/port.svg",
  "./assets/backgrounds/base-scenes/airport.svg",
  "./assets/backgrounds/winter.jpg",
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("message", event => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Navigation is network-first so published updates are picked up promptly.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).then(response => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put("./index.html", copy));
        return response;
      }).catch(() => caches.match("./index.html"))
    );
    return;
  }

  // App files and data use network-first, with the last successful copy as fallback.
  event.respondWith(
    fetch(request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    }).catch(() => caches.match(request, { ignoreSearch: true }))
  );
});
