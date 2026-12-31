/*
 * Cleanup only. The site has no offline mode (v0.10.52), but browsers that
 * visited an earlier version still run its worker. They pick this file up,
 * delete every saved copy, unregister and reload from the server.
 *
 * Can be deleted once no browser has the old worker.
 */
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
        await self.registration.unregister();
        const pages = await self.clients.matchAll({ type: 'window' });
        await Promise.all(pages.map((page) => page.navigate(page.url).catch(() => undefined)));
    })());
});
