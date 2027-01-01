// ごいた — Service Worker（Web 公開版 v251.10）
// index.html sha256 ff9f814f90fb89ff570570d24e7e982b89bf22d448fc2d3c38d516f761efe12a

const SCOPE = new URL(self.registration.scope);
const PFX = "goita|" + SCOPE.pathname + "|";
const BUILD = "v251.10+ff9f814f90fb.8050de22";
const CACHE_NAME = PFX + "shell|r2|" + BUILD;
const ASSET_CACHE = PFX + "assets|r2";
const OLD_ASSETS = PFX + "assets";
const INDEX_SHA = "ff9f814f90fb89ff570570d24e7e982b89bf22d448fc2d3c38d516f761efe12a";
const INDEX_BYTES = 1832460;
const ASSETS = [];
const LAZY = [{"u": "vo.f9fc1a763d8e.bin", "sha256": "f9fc1a763d8e9678a6a3b39f6c36fe74c4ef0f9a6c7f75c7002c78b751ab584f", "bytes": 8855279}, {"u": "fonts/ZenKakuGothicNew-Regular-core.e8d5b73acec1.woff2", "sha256": "e8d5b73acec156d7d123fa56d6cd04c31c4c11245d7d1b450433e98577aad367", "bytes": 191536}, {"u": "fonts/ZenKakuGothicNew-Regular-ext.c2a7c3dc08b3.woff2", "sha256": "c2a7c3dc08b3348cc7e2efbe99790c45d5d5aaf6621274d8cd677e4665f83880", "bytes": 282428}, {"u": "fonts/ZenKakuGothicNew-Medium-core.c39ce91c5170.woff2", "sha256": "c39ce91c517076e4623944bbe74ef29ab41c06774c6c0bd3bf01ff0f692e95ce", "bytes": 193556}, {"u": "fonts/ZenKakuGothicNew-Medium-ext.4a2d7cb550c1.woff2", "sha256": "4a2d7cb550c199ad7569c100efa5da77195f025fa04245c5868f0c8488628e93", "bytes": 285988}, {"u": "fonts/ZenKakuGothicNew-Bold-core.bb9584a837fd.woff2", "sha256": "bb9584a837fd221ef34784f9c47ad1a3b4e675bd81c68745f702f501a3a97e53", "bytes": 195144}, {"u": "fonts/ZenKakuGothicNew-Bold-ext.d0fc644d9e6e.woff2", "sha256": "d0fc644d9e6ed1c1411ef3ced68276f2f7f414d48e7c4ae3edb83186467158f0", "bytes": 289120}, {"u": "fonts/ShipporiMincho-Medium-core.7441f705d469.woff2", "sha256": "7441f705d469de9ebda1428d3e2e8a3971fafed35bd6eeb5dba01ce4e432f3d2", "bytes": 276144}, {"u": "fonts/ShipporiMincho-Medium-ext.a6c14d2cffa7.woff2", "sha256": "a6c14d2cffa736b1ac24ab0238f8ab4cbee20a72280fbdc1adcd9561c6722e19", "bytes": 390032}, {"u": "fonts/ShipporiMincho-Bold-core.ed36f3a5b5be.woff2", "sha256": "ed36f3a5b5be52446c06edb15a285fb5b980996d0d3e7f3f5d0b7cadacc7f3ac", "bytes": 283880}, {"u": "fonts/ShipporiMincho-Bold-ext.436b4d46939a.woff2", "sha256": "436b4d46939add88624138ea114298ff6d84c4e997fdff0a8f3646df1b277c2e", "bytes": 401316}, {"u": "fonts/YujiBoku-Regular-core.a1de598b49ac.woff2", "sha256": "a1de598b49ac809acb66e1eab6e587dc0a34ca3e6dc42b53f64c8e896c6fa1d0", "bytes": 176092}, {"u": "fonts/YujiBoku-Regular-ext.5895989778cc.woff2", "sha256": "5895989778cc924ee681c1a3b8cf6b63362437d8943eba30fc31bb25d2cb9ccb", "bytes": 496424}, {"u": "fonts/YujiMai-Regular-core.9ca93f7b0dfd.woff2", "sha256": "9ca93f7b0dfd04f12f6605e95d2d5df8513c54210e94331902559bac64655b27", "bytes": 178216}, {"u": "fonts/YujiMai-Regular-ext.11c732d48833.woff2", "sha256": "11c732d4883309b2b7b59c981e0307666bfa610f69aa2b489d117c0ef875123a", "bytes": 495636}, {"u": "fonts/YujiSyuku-Regular-core.936693ffad24.woff2", "sha256": "936693ffad24904774794dfbd5e632ac3b0961a108e9ccef3b63eb0e1236ff06", "bytes": 172788}, {"u": "fonts/YujiSyuku-Regular-ext.82ab146d5eb7.woff2", "sha256": "82ab146d5eb785fdd0fe8281ff7e68474c5c616dd2151bd23b02e449f1581a03", "bytes": 494912}, {"u": "ck.jsqr.4bfffab8ec59.js", "sha256": "4bfffab8ec591d6ae65e536e83584367c8092063a197e76671b20f0542d3fb81", "bytes": 130218, "warm": true}, {"u": "ck.study.8d00e32a7bc2.js", "sha256": "8d00e32a7bc26ae46631e54910e5800fc55070ca15ad5c18edb0f8fd3a5034ed", "bytes": 73507, "warm": true}, {"u": "ck.ush.a5ec5e4ac246.js", "sha256": "a5ec5e4ac2467ba57bbc67cfc4fbef3d2543df73623dc11a2a11220a208b17b5", "bytes": 45983, "warm": true}, {"u": "ck.vid.40500aa5a421.js", "sha256": "40500aa5a421e1ed20d0148c38703dc40e413e1a8a7ff80209c20bfae77f92ee", "bytes": 453700, "warm": true}, {"u": "ck.qr.d7c632afa15c.js", "sha256": "d7c632afa15c65e7d0b328f58c100e5a1b1b21b82eceb36f38f94ee304106326", "bytes": 25057, "warm": true}, {"u": "ck.koma.22ed1f002cce.js", "sha256": "22ed1f002ccee05364ea0f71b5b6aa07212c7a8d99c8301fb84918d42a797e18", "bytes": 108689, "warm": false}, {"u": "ck.chr.f9d5f866c060.js", "sha256": "f9d5f866c060aa18c85f1d604bfa05cdcee0416aba5311c7e595ad6d306de1ac", "bytes": 208086, "warm": false}, {"u": "ck.cnaive.c7425d68f1ac.js", "sha256": "c7425d68f1ac06adbef4c3d9cd49ed50d290747dfaf696572a0705d95fbd625c", "bytes": 131214, "warm": false}, {"u": "ck.cbasic.b0d78e88e257.js", "sha256": "b0d78e88e257c1ead6991655448ce69ac9fa0e14c71f52b0030ecaa8fa4b3d31", "bytes": 129112, "warm": false}, {"u": "ck.csolver.e1c050350695.js", "sha256": "e1c0503506959890ced7299984c10b7d18d98629288b1d193707556e976f7afc", "bytes": 148432, "warm": false}, {"u": "ck.cstrong.b5212d53900f.js", "sha256": "b5212d53900f3929ddc65dc1af277ae18461d1f56909dce19bfa97d0416f157b", "bytes": 159876, "warm": false}, {"u": "ck.ccoop.c80d0fe89bf9.js", "sha256": "c80d0fe89bf9da98f35e74e39f3facdd84e77b010c7547d3a488100280c9515e", "bytes": 205978, "warm": false}, {"u": "ck.csolid.63e0c29bd16a.js", "sha256": "63e0c29bd16a7b92dbd54fbd821ac92ccfa43bbe354291ccbff7ced6a0a6fd09", "bytes": 243789, "warm": false}, {"u": "ck.cbear.5b052f561e9b.js", "sha256": "5b052f561e9ba7da012b6762098733a88d108563fb07e3d7098ff336ed0cb242", "bytes": 73582, "warm": false}, {"u": "ck.ct1.8ed0f9a9a69e.js", "sha256": "8ed0f9a9a69ec033fc58076a9e2545d95dd4c09aa33e58dbcb8241da2e3084e0", "bytes": 156431, "warm": false}, {"u": "ck.chito.ae1c6c3d64f9.js", "sha256": "ae1c6c3d64f960c59b288f8dabeac06641d81129f8efe0c582efe10648c7fd08", "bytes": 89111, "warm": false}, {"u": "ck.ctex.894831b7ca49.js", "sha256": "894831b7ca49bfefe4dcd22ae41dc22f06cdbc97e39f9f523ecf5a48299d4edc", "bytes": 150991, "warm": false}, {"u": "ck.guide.8b80723dd6bf.js", "sha256": "8b80723dd6bfdec5f35f267e874d752fa7fc896833c6fcc02c1c06bf9bfbee43", "bytes": 113148, "warm": true}, {"u": "ck.iv1.61890bd8fa7f.js", "sha256": "61890bd8fa7f739e3a543f4f86c178a3ed8b52fe6c296733895bad86a23fa77e", "bytes": 339823, "warm": false}, {"u": "ck.iv2.3175534ff5f4.js", "sha256": "3175534ff5f40d574955691724008c2f6fffa4bec86653138bb2d8e026734f4c", "bytes": 403887, "warm": false}, {"u": "ck.iv3.3ee44a3da336.js", "sha256": "3ee44a3da3367796d6a871b4b72f3c61a7870d773d831f0608f9aa5518bebcc1", "bytes": 369167, "warm": false}, {"u": "ck.log.0e129e5fa3ab.js", "sha256": "0e129e5fa3ab5a9b915ca1d33d54766d3c15e8544661d6e2c4481ca23050b28f", "bytes": 244096, "warm": true}, {"u": "t1w.84589aaf8f4a.js", "sha256": "84589aaf8f4af589b76912cb3eb8e3ff71a21434a9cf65ab025c6afb8d03a5ae", "bytes": 2443143, "warm": true}];
const MANAGED = ASSETS.concat(LAZY);
const SHELL = {u: "./", sha256: INDEX_SHA, bytes: INDEX_BYTES};
const MARK = new URL("__goita_complete__", SCOPE).href;
const KEEP = new URL("__goita_assets_keep__", SCOPE).href;
const LIMITS = {html: {idle: 15000, total: 120000}, js: {idle: 30000, total: 180000}, bin: {idle: 30000, total: 300000}};
const MIME = {html: /^text\/html\b/i, js: /^(text|application)\/(x-)?javascript\b/i, bin: /^(?!text\/html\b)/i};
const UPDATE_GAP = 60000;
const CACHE_WAIT = 10000;
const WARM_WAIT = 20000;
const PRECACHE_OPTIONAL = [
  "manifest.json",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png"
];
const OPTIONAL_PATHS = new Set(PRECACHE_OPTIONAL.map((p) => new URL(p, SCOPE).pathname));
const ASSET_RE = /^(assets\/)?((t1w|gb|ck\.[a-z0-9]+)\.[0-9a-f]{12}\.js|vo\.[0-9a-f]{12}\.bin|fonts\/[A-Za-z-]+\.[0-9a-f]{12}\.woff2)$/;
const RECOVERY = "<!doctype html><html lang=\"ja\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"><title>ごいた — 開けませんでした</title></head><body><h1>現在のアプリ一式を確認できませんでした</h1><p>通信の状況を確かめて、もう一度開いてください。</p><p>新しい版を準備していることがあります。1〜2 分待ってから、ごいたのタブとホーム画面から開いた窓をすべて閉じてから、開き直してください。</p><p>対局・設定データの削除は不要です。保存した棋譜や成績はそのまま残っています。</p><p><a href=\"./\">もう一度開く</a></p></body></html>";
const abs = (u) => new URL(u, SCOPE).href;
const kindOf = (u) => u.endsWith(".js") ? "js" : /\.(bin|woff2)$/.test(u) ? "bin" : "html";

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

async function warm(a) {
  try {
    const x = await obtain(ASSET_CACHE, a, ["force-cache", "reload"]);
    if (x) await x.saved; else note("WARM_FAILED", a.u);
  } catch (e) { note("WARM_FAILED", a.u); }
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
        const v = await fromNet(SHELL, ["force-cache", "reload"]);
        if (!v) throw new Error("index.html is not this build");
        await keep(CACHE_NAME, SHELL, v);
      }
      await Promise.all(PRECACHE_OPTIONAL.map(fetchOptional));
      await (await caches.open(CACHE_NAME)).put(MARK, new Response(BUILD));
      await within(Promise.all(LAZY.filter((a) => a.warm).map(warm)), WARM_WAIT);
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
