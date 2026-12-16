/* 0TP Drop Service Worker: intercepts Android Web Share Target POSTs (/drop/share)
   from S25 Ultra's native Share sheet, stashes shared link/image in Cache API,
   and redirects to /drop/?shared=1 for 1-tap Crypt intake. */
const SHARE_CACHE = 'otp-drop-share-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method === 'POST' && url.pathname.endsWith('/drop/share')) {
    e.respondWith((async () => {
      try {
        const fd = await e.request.formData();
        const cache = await caches.open(SHARE_CACHE);
        const meta = {
          title: String(fd.get('title') || ''),
          text: String(fd.get('text') || ''),
          url: String(fd.get('url') || ''),
          ts: Date.now(),
          hasImage: false,
        };
        const file = fd.get('media');
        if (file && typeof file.arrayBuffer === 'function' && file.size > 0) {
          meta.hasImage = true;
          meta.fileName = file.name || 'flyer.jpg';
          meta.fileType = file.type || 'image/jpeg';
          await cache.put('/drop/_shared_img', new Response(file, { headers: { 'Content-Type': meta.fileType } }));
        } else {
          await cache.delete('/drop/_shared_img');
        }
        await cache.put('/drop/_shared_meta', new Response(JSON.stringify(meta), { headers: { 'Content-Type': 'application/json' } }));
      } catch (err) {
        // Redirect anyway so UI can show manual fallback
      }
      return Response.redirect('/drop/?shared=1', 303);
    })());
  }
});
