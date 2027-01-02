// Keeps the app shell on the device so it opens with no signal. The data
// itself is kept offline by Firestore's own cache, not by this file.
const CACHE = "tutor-shell-v119";   // 2027-01-02: navy to-do on white, was v118   // 2026-12-22: mPower button, was v117   // 2026-12-14: French desirable difficulties, was v116 (2026-12-04b: French tab, was v115 (2026-12-04: range pills, was v114 (2026-11-30b: was v113 (2026-11-30: was v112 (2026-11-26: was v111 (2026-11-21: was v110 (2026-11-20f: was v109 (2026-11-20c: was v108))))))
const SHELL = ["./", "./index.html", "./styles.css", "./app.js", "./logic.js",
               "./firebase-config.js", "./manifest.webmanifest",
               "./icon-192.png", "./icon-512.png",
               "./french.js", "./french-logic.js", "./french-vocab.js", "./french.css",
               "./french-grammar.js"];   // 2026-12-04b, grammar 2026-12-15

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((k) => k.startsWith("tutor-shell-") && k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET") return;
  const shell = url.origin === self.location.origin;
  const sdk = url.hostname === "www.gstatic.com";
  if (!shell && !sdk) return;            // Firestore and sign in go straight out
  // Network first, so a new version shows up; the cache is the fallback.
  event.respondWith(
    fetch(event.request).then((answer) => {
      const copy = answer.clone();
      caches.open(CACHE).then((c) => c.put(event.request, copy));
      return answer;
    }).catch(() => caches.match(event.request))
  );
});
