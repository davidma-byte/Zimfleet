// Retire the demo cache. Staff and customer pages always use the network.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.delete("zimfleet-demo-v1").then(() => self.clients.claim()));
});
