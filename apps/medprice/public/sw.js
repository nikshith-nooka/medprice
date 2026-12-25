/* global self, caches, fetch, Response, URL */
// Service worker: MedPrice keeps working with no connection after one visit.
// Search and medicine pages then run in the browser (app/lib/offline.ts), so
// only the shell and the built files are saved, not one page per medicine.

// The build fills these two in (precacheSw in vite.config.ts); in development
// they stay as they are and nothing is cached.
const VERSION = "dev";
// "/", every built asset (including the offline search chunk), fonts, icons.
const SHELL = [];
const CACHE = `medprice-${VERSION}`;

const OFFLINE = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Offline · MedPrice</title>
<h1>You are offline</h1>
<p>This page is not saved on this phone. <a href="/">Search still works</a>: it uses the medicine list saved on this phone.</p>`;

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res.ok && !res.redirected) await cache.put(req, res.clone());
    return res;
  } catch (err) {
    // A saved "/" serves any "/?q=…": the page notices the query differs and
    // searches the copy in the browser.
    const hit =
      (await cache.match(req, { ignoreVary: true })) ??
      (await cache.match(req, { ignoreSearch: true, ignoreVary: true }));
    if (hit) return hit;
    if (req.mode !== "navigate") throw err;
    return new Response(OFFLINE, {
      status: 503,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": "default-src 'none'",
      },
    });
  }
}

if (VERSION !== "dev") {
  self.addEventListener("install", (event) => {
    event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)));
  });

  // No skipWaiting: an open tab keeps the old worker and cache until it closes,
  // so its lazily loaded chunks still load.
  self.addEventListener("activate", (event) => {
    event.waitUntil(
      caches
        .keys()
        .then((keys) =>
          Promise.all(
            keys
              .filter((k) => k.startsWith("medprice-") && k !== CACHE)
              .map((k) => caches.delete(k)),
          ),
        )
        .then(() => self.clients.claim()),
    );
  });

  self.addEventListener("fetch", (event) => {
    const req = event.request;
    const url = new URL(req.url);
    // Route data (.data) is left to the network: offline it fails and the
    // route's clientLoader searches in the browser instead.
    if (
      req.method !== "GET" ||
      url.origin !== self.location.origin ||
      url.pathname.endsWith(".data")
    )
      return;
    if (req.mode === "navigate") event.respondWith(networkFirst(req));
    // Assets have hashed names; fonts and icons change only with VERSION.
    // ignoreVary: fonts are requested with an Origin header.
    else
      event.respondWith(
        caches
          .match(req, { ignoreVary: true })
          .then((hit) => hit ?? fetch(req)),
      );
  });
}
