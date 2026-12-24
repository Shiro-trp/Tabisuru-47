const CACHE_NAME = "tabisuru47-shell-v351";
const APP_SHELL = [
  "./",
  "./index.html",
  "./style.css",
  "./script.js",
  "./data/passes.json",
  "./data/i18n-en.json",
  "./data/dishes.json",
  "./data/transport-nodes.json",
  "./data/transport-services.json",
  "./data/places.json",
  "./data/souvenirs.json",
  "./score-attack.js",
  "./manifest.json",
  "./assets/maps/japan-prefectures.svg",
  "./assets/backgrounds/spring.jpg",
  "./assets/backgrounds/summer.jpg",
  "./assets/backgrounds/autumn.jpg",
  "./assets/backgrounds/winter.jpg",
  "./assets/icons/tabisuru-icon.png",
  "./assets/icons/taxi.png",
  "./assets/icons/plane.png",
  "./assets/icons/ferry.png",
  "./assets/icons/bus.png",
  "./assets/icons/sinkansen.png",
  "./assets/icons/train.png",
  "./assets/sounds/bgm/bgm.mp3",
  "./assets/sounds/bgm/titlebgm.mp3",
  "./assets/sounds/effect/click.mp3",
  "./assets/sounds/effect/train.mp3",
  "./assets/sounds/effect/bus.mp3",
  "./assets/sounds/effect/ferry.mp3",
  "./assets/sounds/effect/plane.mp3",
  "./assets/sounds/effect/settlement.mp3",
  "./assets/sounds/effect/gameover.mp3",
  "./assets/sounds/effect/gameclear.mp3",
  "./assets/sounds/effect/missionclear.mp3",
  "./assets/sounds/effect/smallachieve.mp3",
  "./assets/sounds/effect/bigachieve.mp3",
  "./assets/sounds/effect/lose.mp3"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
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
