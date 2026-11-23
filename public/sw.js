// Service worker minimal: membuat aplikasi bisa dipasang di layar HP.
// Data selalu diambil langsung dari server (tidak di-cache) agar stok selalu terbaru.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});
