/* Silakka54 Configurator service worker: lets the app open offline.
 *
 * The build (webpack.web.config.ts, PwaPlugin) replaces the two lines below
 * with this build's version and the list of files to keep ready. Pages are
 * fetched from the network first, so a new deploy shows up as soon as you are
 * online; everything else comes from the cache first. Big images are not
 * precached: they are cached the first time they are shown. */
/* eslint-disable no-restricted-globals -- in a service worker, self is the worker itself */
const VERSION = "__BUILD_VERSION__";
// The build replaces the string with the list (a string, so code formatting cannot move it)
const PRECACHE = JSON.parse("__PRECACHE__");

const CACHE = `silakka54-${VERSION}`;

self.addEventListener("install", event => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then(cache => cache.addAll(["./", ...PRECACHE]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches
      .keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith("silakka54-") && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const putInCache = (request, response) => {
  if (response && response.ok && response.type === "basic") {
    const copy = response.clone();
    caches.open(CACHE).then(cache => cache.put(request, copy));
  }
  return response;
};

self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    // The page: network first, the cached copy when offline
    event.respondWith(
      fetch(request)
        .then(response => putInCache("./", response))
        .catch(() => caches.match("./").then(cached => cached || new Response("Offline", { status: 503 }))),
    );
    return;
  }

  // Everything else (hashed, so it never changes under the same name): cache first
  event.respondWith(
    caches.match(request).then(cached => cached || fetch(request).then(response => putInCache(request, response))),
  );
});
