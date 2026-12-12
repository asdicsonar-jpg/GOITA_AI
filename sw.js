// ごいた — Service Worker（Web 公開版 v247.11）
// index.html sha256 76c864daae5d70034dcf5ebaeb95a5c4cecf8e92f3ed842c46da00d3cc9dd81b
// t1w.84589aaf8f4a.js sha256 84589aaf8f4af589b76912cb3eb8e3ff71a21434a9cf65ab025c6afb8d03a5ae
// gb.b4e18f2aef98.js sha256 b4e18f2aef982799b0258da525fb8b15ef22d874b1b21e773162f9e55469d9d6

const SCOPE = new URL(self.registration.scope);
const PFX = "goita|" + SCOPE.pathname + "|";
const BUILD = "v247.11+76c864daae5d";
const CACHE_NAME = PFX + "shell|" + BUILD;
const ASSET_CACHE = PFX + "assets";
const INDEX_SHA = "76c864daae5d70034dcf5ebaeb95a5c4cecf8e92f3ed842c46da00d3cc9dd81b";
const ASSETS = [{"u": "t1w.84589aaf8f4a.js", "sha256": "84589aaf8f4af589b76912cb3eb8e3ff71a21434a9cf65ab025c6afb8d03a5ae", "bytes": 2443143}, {"u": "gb.b4e18f2aef98.js", "sha256": "b4e18f2aef982799b0258da525fb8b15ef22d874b1b21e773162f9e55469d9d6", "bytes": 504706}];
const MARK = new URL("__goita_complete__", SCOPE).href;
const PRECACHE_OPTIONAL = [
  "manifest.json",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png"
];
const OPTIONAL_PATHS = new Set(PRECACHE_OPTIONAL.map((p) => new URL(p, SCOPE).pathname));
const ASSET_RE = /^(assets\/)?(t1w|gb)\.[0-9a-f]{12}\.js$/;

async function sha256(buf) {
  const d = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, "0")).join("");
}
async function okBody(res, want) {
  if (!res || !res.ok) return false;
  const b = await res.clone().arrayBuffer();
  if (want.bytes != null && b.byteLength !== want.bytes) return false;
  return (await sha256(b)) === want.sha256;
}
async function shellReady() {
  if (!(await caches.has(CACHE_NAME))) return null;
  const c = await caches.open(CACHE_NAME);
  return (await c.match(MARK)) ? c : null;
}

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil((async () => {
    if (await shellReady()) return;
    try {
      const ac = await caches.open(ASSET_CACHE);
      for (const a of ASSETS) {
        const abs = new URL(a.u, SCOPE).href;
        if (await okBody(await ac.match(abs), a)) continue;
        let res = await caches.match(abs);
        if (!(await okBody(res, a))) res = await fetch(abs, {cache: "force-cache"}).catch(() => null);
        if (!(await okBody(res, a))) res = await fetch(abs, {cache: "reload"}).catch(() => null);
        if (!(await okBody(res, a))) throw new Error("asset missing or mismatched: " + a.u);
        await ac.put(abs, res);
      }
      await caches.delete(CACHE_NAME);
      const shell = await caches.open(CACHE_NAME);
      const html = await fetch(new Request(SCOPE.href, {cache: "reload"}));
      if (!(await okBody(html, {sha256: INDEX_SHA}))) throw new Error("index.html is not this build");
      await shell.put(SCOPE.href, html);
      await Promise.all(PRECACHE_OPTIONAL.map(async (u) => {
        const abs = new URL(u, SCOPE).href;
        try { const res = await fetch(new Request(abs, {cache: "reload"})); if (res.ok && res.type === "basic") await shell.put(abs, res); } catch (e) {}
      }));
      await shell.put(MARK, new Response(BUILD));
    } catch (e) {
      await caches.delete(CACHE_NAME);
      throw e;
    }
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) {
      if (k === CACHE_NAME || k === ASSET_CACHE) continue;
      if (k.startsWith(PFX + "shell|")) { await caches.delete(k); continue; }
      if (k.startsWith("goita|")) continue;
      if (k.startsWith("goita-")) {
        const rs = await (await caches.open(k)).keys();
        if (rs.length > 0 && rs.every((r) => r.url.startsWith(SCOPE.href))) await caches.delete(k);
      }
    }
    const ac = await caches.open(ASSET_CACHE);
    const keep = new Set(ASSETS.map((a) => new URL(a.u, SCOPE).href));
    for (const r of await ac.keys()) if (!keep.has(r.url)) await ac.delete(r);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith(SCOPE.pathname) && ASSET_RE.test(url.pathname.slice(SCOPE.pathname.length))) {
    const want = ASSETS.find((a) => new URL(a.u, SCOPE).href === url.href);
    const p = (async () => {
      const hit = await (await caches.open(ASSET_CACHE)).match(url.href);
      if (hit) return {res: hit, copy: null};
      const res = await fetch(req);
      return {res, copy: (want && res && res.ok) ? res.clone() : null};
    })();
    event.waitUntil(p.then(async (x) => { if (x.copy && await okBody(x.copy, want)) await (await caches.open(ASSET_CACHE)).put(url.href, x.copy); }).catch(() => {}));
    event.respondWith(p.then((x) => x.res));
    return;
  }
  if (req.mode === "navigate" || req.destination === "document") {
    const isShell = url.pathname === SCOPE.pathname || url.pathname === SCOPE.pathname + "index.html";
    if (!isShell) return;
    const p = fetch(req).then((res) => ({res, copy: (isShell && res && res.ok) ? res.clone() : null}));
    event.waitUntil(p.then(async (x) => {
      if (!x.copy) return;
      if (await okBody(x.copy, {sha256: INDEX_SHA})) { const c = await shellReady(); if (c) await c.put(SCOPE.href, x.copy); }
      else await self.registration.update();
    }).catch(() => {}));
    event.respondWith(p.then((x) => x.res).catch(async () => {
      const c = await shellReady();
      const hit = c && await c.match(SCOPE.href);
      return hit || Response.error();
    }));
    return;
  }
  if (!OPTIONAL_PATHS.has(url.pathname)) return;
  const key = new URL(url.pathname, url.origin).href;
  const net = fetch(req).then(async (res) => {
    if (res && res.ok && res.type === "basic") { const c = await shellReady(); if (c) await c.put(key, res.clone()); }
    return res;
  });
  event.waitUntil(net.catch(() => {}));
  event.respondWith(shellReady().then((c) => c && c.match(key)).then((cached) => cached || net).catch(() => Response.error()));
});
