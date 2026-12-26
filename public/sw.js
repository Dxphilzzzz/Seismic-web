/*
 * Shows /offline.html when a page of this site cannot load (no internet).
 * It caches NOTHING else, so people always get the newest version of the site.
 * Change VERSION whenever offline.html changes.
 */
const VERSION = "offline-2";
const TIMEOUT_MS = 15000; // a Wi-Fi without internet may never answer

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      // Vercel serves the page only as /offline, other hosts as /offline.html.
      let res = await fetch("/offline", { cache: "reload" });
      if (!res.ok) res = await fetch("/offline.html", { cache: "reload" });
      if (!res.ok) throw new Error("offline page: " + res.status);
      // Rebuilt on purpose: the host may redirect /offline.html to /offline, and
      // browsers refuse a redirected response as the answer to a page load.
      const page = new Response(await res.text(), { headers: { "Content-Type": "text/html; charset=utf-8" } });
      await (await caches.open(VERSION)).put("/offline.html", page);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key !== VERSION) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    (async () => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
      try {
        return await fetch(event.request, { signal: ctrl.signal });
      } catch {
        return (await caches.match("/offline.html")) || Response.error();
      } finally {
        clearTimeout(timer);
      }
    })(),
  );
});
