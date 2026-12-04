// Minimal service worker.
// Its only job is to make the app installable: it registers a fetch handler but
// caches nothing, so every visit gets the newest deploy.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
