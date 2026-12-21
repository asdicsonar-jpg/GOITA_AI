// ごいた — Service Worker（Web 公開版 v250.50）
// index.html sha256 eb1fbb5fc3137cd92ae402f3ff6276dea8a0b1a5e8f30604a351c1a07ad52fda
// t1w.84589aaf8f4a.js sha256 84589aaf8f4af589b76912cb3eb8e3ff71a21434a9cf65ab025c6afb8d03a5ae
// gb.0d19fc4a7c99.js sha256 0d19fc4a7c99c67cb96fe68f3716012a74cec377c7445051c23cd02a2657f86b

const SCOPE = new URL(self.registration.scope);
const PFX = "goita|" + SCOPE.pathname + "|";
const BUILD = "v250.50+eb1fbb5fc313.9b247adf";
const CACHE_NAME = PFX + "shell|r2|" + BUILD;
const ASSET_CACHE = PFX + "assets|r2";
const OLD_ASSETS = PFX + "assets";
const INDEX_SHA = "eb1fbb5fc3137cd92ae402f3ff6276dea8a0b1a5e8f30604a351c1a07ad52fda";
const INDEX_BYTES = 3364997;
const ASSETS = [{"u": "t1w.84589aaf8f4a.js", "sha256": "84589aaf8f4af589b76912cb3eb8e3ff71a21434a9cf65ab025c6afb8d03a5ae", "bytes": 2443143}, {"u": "gb.0d19fc4a7c99.js", "sha256": "0d19fc4a7c99c67cb96fe68f3716012a74cec377c7445051c23cd02a2657f86b", "bytes": 514044}];
const LAZY = [{"u": "vo.eb891424e621.bin", "sha256": "eb891424e62173f0743cc7028ab3646ef3587c179682c76fc5b247953271bf27", "bytes": 6892036}];
const MANAGED = ASSETS.concat(LAZY);
const SHELL = {u: "./", sha256: INDEX_SHA, bytes: INDEX_BYTES};
const MARK = new URL("__goita_complete__", SCOPE).href;
const KEEP = new URL("__goita_assets_keep__", SCOPE).href;
const LIMITS = {html: {idle: 15000, total: 120000}, js: {idle: 30000, total: 180000}, bin: {idle: 30000, total: 300000}};
const MIME = {html: /^text\/html\b/i, js: /^(text|application)\/(x-)?javascript\b/i, bin: /^(?!text\/html\b)/i};
const UPDATE_GAP = 60000;
const CACHE_WAIT = 10000;
const PRECACHE_OPTIONAL = [
  "manifest.json",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png"
];
const OPTIONAL_PATHS = new Set(PRECACHE_OPTIONAL.map((p) => new URL(p, SCOPE).pathname));
const ASSET_RE = /^(assets\/)?((t1w|gb)\.[0-9a-f]{12}\.js|vo\.[0-9a-f]{12}\.bin)$/;
const RECOVERY = "<!doctype html><html lang=\"ja\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"><title>ごいた — 開けませんでした</title></head><body><h1>現在のアプリ一式を確認できませんでした</h1><p>通信の状況を確かめて、もう一度開いてください。</p><p>新しい版を準備していることがあります。1〜2 分待ってから、ごいたのタブとホーム画面から開いた窓をすべて閉じてから、開き直してください。</p><p>対局・設定データの削除は不要です。保存した棋譜や成績はそのまま残っています。</p><p><a href=\"./\">もう一度開く</a></p></body></html>";
const abs = (u) => new URL(u, SCOPE).href;
const kindOf = (u) => u.endsWith(".js") ? "js" : u.endsWith(".bin") ? "bin" : "html";

function note(code, where) {
  try { console.warn("[goita-sw] " + code + " " + where + " " + BUILD); } catch (e) {}
}
async function sha256(buf) {
  const d = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, "0")).join("");
}
async function readBody(res, max, beat) {
  if (!res.body) return null;
  const rd = res.body.getReader(), out = new Uint8Array(max);
  let n = 0;
  for (;;) {
    const {done, value} = await rd.read();
    if (done) break;
    beat();
    if (n + value.byteLength > max) { rd.cancel().catch(() => {}); return null; }
    out.set(value, n);
    n += value.byteLength;
  }
  return n === max ? out : null;
}
async function verified(res, want, beat) {
  if (!res || res.status !== 200 || res.redirected || (res.type !== "basic" && res.type !== "default")) return null;
  if (!MIME[kindOf(want.u)].test(res.headers.get("Content-Type") || "")) return null;
  const body = await readBody(res, want.bytes, beat);
  if (!body || (await sha256(body)) !== want.sha256) return null;
  const headers = new Headers(res.headers);
  for (const h of ["Content-Encoding", "Content-Length", "Content-Range", "Accept-Ranges", "Vary"]) headers.delete(h);
  return {body, headers};
}
const reply = (v) => new Response(v.body, {status: 200, headers: v.headers});

function within(p, ms) {
  let t = 0;
  return Promise.race([p, new Promise((r) => { t = setTimeout(() => r(null), ms); })]).finally(() => clearTimeout(t));
}
async function readCache(name, want, drop) {
  try {
    const hit = await caches.match(abs(want.u), {cacheName: name});
    if (!hit) return null;
    const v = await verified(hit, want, () => {});
    if (!v && drop) { note("CACHE_MISMATCH", want.u); await (await caches.open(name)).delete(abs(want.u)); }
    return v;
  } catch (e) { note("CACHE_READ_FAILED", want.u); return null; }
}
const fromCache = (name, want, drop) => within(readCache(name, want, drop), CACHE_WAIT);
async function fromNet(want, modes) {
  const lim = LIMITS[kindOf(want.u)];
  for (const cache of modes) {
    const ac = new AbortController(), stop = () => ac.abort();
    const all = setTimeout(stop, lim.total);
    let idle = setTimeout(stop, lim.idle);
    const beat = () => { clearTimeout(idle); idle = setTimeout(stop, lim.idle); };
    try {
      const res = await fetch(abs(want.u), {cache, redirect: "error", credentials: "same-origin", signal: ac.signal});
      beat();
      const v = await verified(res, want, beat);
      if (v) return v;
      stop();
    } catch (e) {
      if (ac.signal.aborted) break;
    } finally { clearTimeout(all); clearTimeout(idle); }
  }
  return null;
}
async function keep(name, want, v) {
  await (await caches.open(name)).put(abs(want.u), reply(v));
}
const flying = new Map();
function obtain(name, want, modes) {
  let p = flying.get(want.u);
  if (p) return p;
  p = (async () => {
    const hit = await fromCache(name, want, true);
    if (hit) return {v: hit, saved: null};
    const v = await fromNet(want, modes);
    return v ? {v, saved: keep(name, want, v).catch(() => note("CACHE_WRITE_FAILED", want.u))} : null;
  })();
  flying.set(want.u, p);
  const end = () => { flying.delete(want.u); };
  p.then(end, end);
  return p;
}
async function hasMark() {
  try { return !!(await caches.match(MARK, {cacheName: CACHE_NAME})); } catch (e) { return false; }
}
let asking = null, askedAt = 0;
function askUpdate() {
  if (asking) return asking;
  if (Date.now() - askedAt < UPDATE_GAP) return Promise.resolve();
  askedAt = Date.now();
  asking = self.registration.update().catch(() => {}).then(() => { asking = null; });
  return asking;
}
function recovery() {
  return new Response(RECOVERY, {status: 503, headers: {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Content-Security-Policy": "default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
  }});
}
async function fetchOptional(u) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), LIMITS.html.idle);
  try {
    const res = await fetch(abs(u), {cache: "reload", redirect: "error", signal: ac.signal});
    if (res.status !== 200 || res.type !== "basic") return;
    await (await caches.open(CACHE_NAME)).put(abs(u), res);
  } catch (e) {} finally { clearTimeout(t); }
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const was = await hasMark();
    try {
      for (const a of ASSETS) {
        if (await fromCache(ASSET_CACHE, a, true)) continue;
        const v = (await fromCache(OLD_ASSETS, a, false)) || (await fromNet(a, ["force-cache", "reload"]));
        if (!v) throw new Error("asset missing or mismatched: " + a.u);
        await keep(ASSET_CACHE, a, v);
      }
      if (!(await fromCache(CACHE_NAME, SHELL, true))) {
        const v = await fromNet(SHELL, ["reload"]);
        if (!v) throw new Error("index.html is not this build");
        await keep(CACHE_NAME, SHELL, v);
      }
      await Promise.all(PRECACHE_OPTIONAL.map(fetchOptional));
      await (await caches.open(CACHE_NAME)).put(MARK, new Response(BUILD));
    } catch (e) {
      note("UPDATE_INSTALL_FAILED", String((e && e.message) || e));
      if (!was) await caches.delete(CACHE_NAME).catch(() => {});
      throw e;
    }
  })());
});

async function tidy() {
  const ac = await caches.open(ASSET_CACHE);
  const now = {shell: CACHE_NAME, assets: MANAGED.map((a) => abs(a.u))};
  let rec = null;
  try { const m = await ac.match(KEEP); rec = m ? await m.json() : null; } catch (e) {}
  const good = (g) => !!g && typeof g.shell === "string" && Array.isArray(g.assets);
  let prev = rec && good(rec.now) ? rec.now : null;
  if (prev && prev.shell === now.shell) prev = good(rec.prev) ? rec.prev : null;
  await ac.put(KEEP, new Response(JSON.stringify({now, prev}), {headers: {"Content-Type": "application/json"}})).catch(() => note("CACHE_WRITE_FAILED", "keep"));
  if (self.registration.installing || self.registration.waiting) return;
  const shells = new Set([now.shell].concat(prev ? [prev.shell] : []));
  for (const k of await caches.keys()) {
    if (k.startsWith(PFX + "shell|") && !shells.has(k)) { await caches.delete(k); continue; }
    if (k.startsWith("goita|")) continue;
    if (k.startsWith("goita-")) {
      const rs = await (await caches.open(k)).keys();
      if (rs.length > 0 && rs.every((r) => r.url.startsWith(SCOPE.href))) await caches.delete(k);
    }
  }
  const stay = new Set(now.assets.concat(prev ? prev.assets : [], [KEEP]));
  for (const r of await ac.keys()) if (!stay.has(r.url)) await ac.delete(r);
  for (const a of LAZY) {
    if (await ac.match(abs(a.u))) continue;
    const v = await fromCache(OLD_ASSETS, a, false);
    if (!v) continue;
    await keep(ASSET_CACHE, a, v).catch(async () => { await caches.delete(OLD_ASSETS); await keep(ASSET_CACHE, a, v); }).catch(() => note("CACHE_WRITE_FAILED", a.u));
  }
  await caches.delete(OLD_ASSETS);
}
self.addEventListener("activate", (event) => {
  event.waitUntil(tidy().catch(() => note("CACHE_TIDY_FAILED", "")));
});

function relOf(url) {
  const raw = url.pathname.slice(SCOPE.pathname.length);
  let dec = raw;
  try { dec = decodeURIComponent(raw); } catch (e) {}
  return {raw, managed: ASSET_RE.test(dec.replace(/^\/+/, "").replace(/\/{2,}/g, "/"))};
}
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return;
  const rel = relOf(url);
  if (rel.managed) {
    const want = url.search ? null : MANAGED.find((a) => a.u === rel.raw);
    const task = want ? obtain(ASSET_CACHE, want, ["force-cache", "reload"]) : Promise.resolve(null);
    event.respondWith(task.then((x) => {
      if (x) return reply(x.v);
      note(want ? (LAZY.includes(want) ? "LAZY_ASSET_FAILED" : "ASSET_INTEGRITY_FAILED") : "ASSET_UNREGISTERED", url.pathname);
      return Response.error();
    }).catch(() => Response.error()));
    event.waitUntil(task.then((x) => x && x.saved).catch(() => {}));
    return;
  }
  if (req.mode === "navigate" || req.destination === "document") {
    if (rel.raw !== "" && rel.raw !== "index.html") return;
    const task = obtain(CACHE_NAME, SHELL, ["reload"]);
    event.respondWith(task.then((x) => {
      if (x) return reply(x.v);
      note("SHELL_UNAVAILABLE", url.pathname);
      return recovery();
    }).catch(() => recovery()));
    event.waitUntil(task.then((x) => x ? x.saved : askUpdate()).catch(() => {}));
    return;
  }
  if (!OPTIONAL_PATHS.has(url.pathname)) return;
  const key = SCOPE.origin + url.pathname;
  const task = (async () => {
    const hit = await caches.match(key, {cacheName: CACHE_NAME}).catch(() => null);
    if (hit) return {res: hit, saved: null};
    const res = await fetch(req);
    const copy = res.status === 200 && res.type === "basic" ? res.clone() : null;
    return {res, saved: copy ? caches.open(CACHE_NAME).then((c) => c.put(key, copy)).catch(() => note("CACHE_WRITE_FAILED", url.pathname)) : null};
  })();
  event.respondWith(task.then((x) => x.res).catch(() => Response.error()));
  event.waitUntil(task.then((x) => x.saved).catch(() => {}));
});
