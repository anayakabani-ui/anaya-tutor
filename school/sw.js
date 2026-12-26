// School at home's own service worker (2026-12-18). Scope is this folder
// only. Keeps the page shell so it opens with no signal; the data comes
// from Firestore's own copy on the phone.
const CACHE = "school-home-h10";
const SHELL = ["./", "./index.html", "./school.css", "./school.js", "./school-logic.js",
               "../firebase-config.js", "./manifest.webmanifest", "./round-192.png", "./round-512.png", "./sky-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })))));
  self.skipWaiting();
});
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((k) => k.startsWith("school-home-") && k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.pathname.endsWith("/version.json")) return;   // "latest" is only said after really asking
  const mine = url.origin === self.location.origin;
  const sdk = url.hostname === "www.gstatic.com" || url.hostname === "fonts.googleapis.com" ||
              url.hostname === "fonts.gstatic.com";
  if (!mine && !sdk) return;
  event.respondWith(
    fetch(event.request).then((answer) => {
      const copy = answer.clone();
      caches.open(CACHE).then((c) => c.put(event.request, copy));
      return answer;
    }).catch(() => caches.match(event.request))
  );
});
