// ZimFleet demo service worker.
// Goal: once the app has been opened with signal, it keeps opening with no signal.
//  - Key screens are stored when the app is installed.
//  - Every other page, script and image is stored the first time it is used.
//  - Pages try the network first (so updates arrive) and fall back to the stored copy.

const VERSION = "zimfleet-demo-v1";
const SCREENS = [
  "/",
  "/driver",
  "/driver/expense",
  "/driver/pod",
  "/driver/receipts",
  "/driver/history",
  "/dispatch",
  "/dispatch/new",
  "/dispatch/trips",
  "/dispatch/fleet",
  "/track/0412",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(VERSION).then((cache) =>
      // One missing page must not stop the rest from being stored.
      Promise.all(SCREENS.map((url) => cache.add(url).catch(() => undefined))),
    ),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isPage = req.mode === "navigate" || url.searchParams.has("_rsc");
  const isAsset = url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/");

  if (isPage) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy));
          return res;
        })
        .catch(async () => {
          const hit = await caches.match(req);
          if (hit) return hit;
          // A screen we never stored: open the home screen instead of the browser's dinosaur page.
          if (req.mode === "navigate") return (await caches.match("/")) || Response.error();
          // Next.js falls back to a normal page load, which the branch above handles.
          return Response.error();
        }),
    );
    return;
  }

  if (isAsset) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(req, copy));
            return res;
          }),
      ),
    );
  }
});
