// Wanderwhy Scroll's own service worker (2026-11-20f). Its scope is this
// folder only, so it never touches the tutor website's cache. The shell is
// kept here; the cards are kept by Firestore's own copy on the device and a
// spare copy of the newest batch in localStorage (scroll.js), so the last
// batch works with no signal. s26: SPEAK (speak.js).
const CACHE = "wanderwhy-scroll-s31";   // 2026-12-16: was s2 (offline cards, Library)
const SHELL = ["./", "./index.html", "./scroll.css", "./scroll.js", "./scroll-logic.js",
               "./scroll-config.js", "./speak.js", "../firebase-config.js", "./manifest.webmanifest",
               "./icon-192.png", "./icon-512.png", "./packs/index.json"];
const EXTRAS = ["./ile.webp"];          // nice to have: a missing one never stops the update

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)
    .then(() => Promise.all(EXTRAS.map((u) => c.add(u).catch(() => null))))));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((k) => k.startsWith("wanderwhy-scroll-") && k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  const mine = url.origin === self.location.origin;
  const sdk = url.hostname === "www.gstatic.com" || url.hostname === "fonts.googleapis.com" ||
              url.hostname === "fonts.gstatic.com";
  if (!mine && !sdk) return;              // Firestore and sign in go straight out
  event.respondWith(
    fetch(event.request).then((answer) => {
      const copy = answer.clone();
      caches.open(CACHE).then((c) => c.put(event.request, copy));
      return answer;
    }).catch(() => caches.match(event.request))
  );
});
