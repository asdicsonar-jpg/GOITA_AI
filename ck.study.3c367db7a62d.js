self.GOITA_CK_study = $ck => {
  const {$, APP_CHANGELOG, DATA_STORAGE, DUP_TARGETS, ED_PRESET_MAX, ED_PRESET_NAME_MAX, GW, GoitaSec, KF_RULES, QR_KIND_ORDER, QR_SEAT_ORDER, QR_TYPE_ORDER, RB, REC_TARGETS, RS_FILE_MAX, RS_KEY, RS_MAX, RS_NAME_MAX, RS_SCHEMA, ST_CM_NODE, ST_CM_TOTAL, ST_MAX_BYTES, ST_MAX_DEPTH, ST_MAX_NODES, ST_URL_MAX, _rbDone, adviceOpts, app, closeModal, computeEquityCurve, displayState, downloadBlob, dupCopy, dupMenuModal, dupPubUrl, dupRefOpts, dupShareBox, dupUtf8, dupUtf8Dec, edPresetId, edPresetLabel, edPresetSetReason, edPresetsLoad, edPresetsSave, enterFromSetupScreen, enterReviewFromShare, kfeSame, kifuLocked, modal, obsAct, obsFor, qrB64urlFromBytes, qrBytesFromB64url, rbAct, rbCands, rbCompute, rbFinish, rbKey, rbNormInv, rbPrep, rbStats, rbStep, rbTInv, rebuildOk, renderAll, renderReviewList, rsCheck, rsReadAll, rsRecCopy, rsRecKey, rsUid, seatDisp, spOpen, stLen, stMoveLabel, startPractice, toast, vaMove, vaReplay, vaRootFull, vidCmpOpen} = $ck;
  let _stOrder32 = null;
  function stOrder32() { if (!_stOrder32) { _stOrder32 = []; for (const k of QR_KIND_ORDER) for (let i = 0; i < G.KOMA_COUNT[k]; i++) _stOrder32.push(k); } return _stOrder32; }
  function stBaseOf(rec) {
    return {initialHands: {N: rec.initialHands.N.slice(), W: rec.initialHands.W.slice(), S: rec.initialHands.S.slice(), E: rec.initialHands.E.slice()}, parent: rec.parent, scoresBefore: {NS: (rec.scoresBefore && rec.scoresBefore.NS) || 0, EW: (rec.scoresBefore && rec.scoresBefore.EW) || 0},
            target: REC_TARGETS.has(rec.target) ? rec.target : app.cfg.target, goshiHolders: Array.isArray(rec.goshiHolders) ? rec.goshiHolders.filter(s => G.SEATS.includes(s)) : [],
            matchSeed: rec.matchSeed, dealSeq: rec.dealSeq};
  }
  function stNew(rec) {   /* 本譜から木を作る（本譜は子の 0 番目） */
    const base = stBaseOf(rec), e0 = vaRootFull(base.initialHands, base.goshiHolders);
    if (e0) return {err: e0};
    const n = Math.min(rec.moves.length, ST_MAX_DEPTH), r = vaReplay(base, rec.moves.slice(0, n));
    if (r.err) return {err: "第" + (r.at + 1) + "手: " + r.err};
    const doc = {rec, base, nodes: [{p: -1, mv: null, kids: [], cm: ""}], cur: 0, ev: {}, mainN: n, cut: rec.moves.length > n, view: app.humanSeat || "S", lineIds: [], lineRec: rec, aiBusy: false, aiStop: false};
    let p = 0;
    for (let i = 0; i < n; i++) { const id = doc.nodes.length; doc.nodes.push({p, mv: rec.moves[i], kids: [], cm: "", main: true}); doc.nodes[p].kids.push(id); p = id; }
    doc.lineIds = stLine(doc, 0);
    return {doc};
  }
  function stPath(doc, id) { const a = []; for (let x = id; x > 0; x = doc.nodes[x].p) a.push(x); return a.reverse(); }
  function stLine(doc, id) { const a = stPath(doc, id); let x = id; while (doc.nodes[x].kids.length) { x = doc.nodes[x].kids[0]; a.push(x); } return a; }
  function stMoves(doc, ids) { return ids.map(i => doc.nodes[i].mv); }
  function stState(doc, id) { return vaReplay(doc.base, stMoves(doc, stPath(doc, id))).st; }
  function stSame(a, b) { return a.seat === b.seat && a.action.type === b.action.type && (a.action.koma || null) === (b.action.koma || null); }
  function stDfs(doc) { const out = []; const go = id => { out.push(id); for (const k of doc.nodes[id].kids) go(k); }; go(0); return out; }
  function stLeaves(doc) { return stDfs(doc).filter(id => id > 0 && !doc.nodes[id].kids.length); }
  function stLineRec(doc, ids) {   /* 見ている筋の rec（本譜そのものなら元の rec・仮説なら写し） */
    if (ids.length === doc.mainN && ids.every(i => doc.nodes[i].main)) return doc.rec;
    const moves = ids.map(i => Object.assign({}, doc.nodes[i].mv)), r = vaReplay(doc.base, moves), go = r.ev && r.ev.gameOver;
    const R = doc.rec;
    return {gameNo: R.gameNo || 1, matchNo: R.matchNo, parent: doc.base.parent, initialHands: doc.base.initialHands, scoresBefore: doc.base.scoresBefore, target: doc.base.target,
            ...(doc.base.goshiHolders.length ? {goshiHolders: doc.base.goshiHolders.slice()} : {}), humanSeat: R.humanSeat, imported: R.imported, origin: R.origin, matchSeed: R.matchSeed, dealSeq: R.dealSeq,
            moves, practice: true, studyLine: true, result: go ? {winner: go.winner || null, pts: go.pts || 0, dbl: !!go.dbl, draw: !!go.draw, koma: go.koma || null} : null};
  }
  function stAdd(pid, mv) {   /* 子を足す（同じ手の子があればそれ） → id か null */
    const doc = app.study, P = doc.nodes[pid];
    const hit = P.kids.find(k => stSame(doc.nodes[k].mv, mv)); if (hit != null) return hit;
    if (doc.nodes.length >= ST_MAX_NODES) { toast("別案は全部で " + (ST_MAX_NODES - 1) + " 手までです"); return null; }
    if (stPath(doc, pid).length >= ST_MAX_DEPTH) { toast("1 本の筋は " + ST_MAX_DEPTH + " 手までです"); return null; }
    const st = stState(doc, pid), e = vaMove(st, mv); if (e) { toast(e); return null; }
    const id = doc.nodes.length; doc.nodes.push({p: pid, mv: {seat: mv.seat, action: {type: mv.action.type, koma: mv.action.koma || null}, hyp: true}, kids: [], cm: "", u: rsUid()}); P.kids.push(id);
    return id;
  }
  function stRenumber(doc, drop) {   /* drop の下を消し、DFS の順に番号を振り直す → 古い番号から新しい番号への表 */
    const order = []; const go = id => { if (id === drop) return; order.push(id); for (const k of doc.nodes[id].kids) go(k); }; go(0);
    const map = new Map(order.map((id, i) => [id, i]));
    const nodes = order.map(id => { const n = doc.nodes[id]; return Object.assign({}, n, {p: n.p < 0 ? -1 : map.get(n.p), kids: n.kids.filter(k => map.has(k)).map(k => map.get(k))}); });
    const ev = {}; for (const k of Object.keys(doc.ev)) { const [a, b] = k.split(":"); if (map.has(+a)) ev[map.get(+a) + ":" + b] = doc.ev[k]; }
    doc.nodes = nodes; doc.ev = ev;
    return map;
  }
  function stPanel() {
    let p = $("st-panel");
    if (!p) { const row = $("rv-seek-row"); if (!row) return null; p = document.createElement("section"); p.id = "st-panel"; p.setAttribute("role", "region"); p.setAttribute("aria-label", "別案を試す（検討）"); p.style.cssText = "margin:4px 0 8px;padding:6px 8px;border:1px solid var(--line,#999);border-radius:8px"; row.parentNode.insertBefore(p, row.nextSibling); }
    return p;
  }
  function stBtn(host, label, fn, opt) { const b = document.createElement("button"); b.type = "button"; b.className = "btn small" + (opt && opt.cls ? " " + opt.cls : ""); b.textContent = label; if (opt && opt.pressed != null) b.setAttribute("aria-pressed", opt.pressed ? "true" : "false"); if (opt && opt.disabled) b.disabled = true; if (opt && opt.title) b.title = opt.title; b.addEventListener("click", fn); host.appendChild(b); return b; }
  function stRow(host, cls) { const d = document.createElement("div"); d.className = "row " + (cls || ""); d.style.cssText = "gap:6px;flex-wrap:wrap;margin:4px 0"; host.appendChild(d); return d; }
  function stCmTotal(doc) { return doc.nodes.reduce((a, n) => a + stLen(n.cm), 0); }
  function studyStart() {
    const rec = app.reviewRec; if (!rec || !app.review) return;
    const sv = rsFind(rec), r = sv ? rsBuild(rec, sv) : stNew(rec);
    if (r.err) { toast("この棋譜では別案を試せません（" + r.err + "）"); return; }
    app.study = r.doc;
    { const b = $("rv-study"); if (b) { b.setAttribute("aria-pressed", "true"); b.textContent = "別案を閉じる"; } }
    studyRender();
    if (r.doc.cut) toast("本譜は先頭の " + ST_MAX_DEPTH + " 手まで木にしました");
  }
  function studyEnd(silent) {
    const doc = app.study; if (!doc) return;
    try { rsSave(doc, false); } catch { /* 続ける */ }
    try { if (doc.aiBusy) GW.cancel(); } catch { /* 続ける */ }
    app.study = null;
    { const b = $("rv-study"); if (b) { b.setAttribute("aria-pressed", "false"); b.textContent = "別案を試す"; } }
    { const p = $("st-panel"); if (p) { p.textContent = ""; p.hidden = true; } }
    if (silent || !app.review) return;
    if (app.reviewRec === doc.lineRec && doc.lineRec !== doc.rec) {   /* 仮説の筋を見ていた: 本譜の分かれた所へ戻す */
      let x = doc.cur; while (x > 0 && !doc.nodes[x].main) x = doc.nodes[x].p;
      app.reviewRec = doc.rec; app.review.idx = Math.max(0, Math.min(doc.rec.moves.length - 1, stPath(doc, x).length - 1));
      computeEquityCurve(doc.rec);
    }
    renderReviewList(); renderAll();
  }
  function stShow(id, depth) {   /* id の筋を見る（depth を渡せばその手の局面・無ければ id の局面） */
    const doc = app.study; if (!doc || !app.review) return;
    const ids = stLine(doc, id), rec = stLineRec(doc, ids);
    doc.lineIds = ids; doc.lineRec = rec;
    const d = depth != null ? depth : stPath(doc, id).length;
    app.reviewRec = rec; app.review.idx = Math.max(0, Math.min(ids.length - 1, d - 1)); app.review.pre = false;
    renderReviewList(); computeEquityCurve(rec); renderAll();
  }
  function studyRender() {
    const doc = app.study, host = stPanel(); if (!doc || !host || !app.review) return;
    host.hidden = false; host.textContent = "";
    const ids = doc.lineIds, idx = app.review.idx, cur = !ids.length ? 0 : app.review.pre ? (idx > 0 ? (ids[Math.min(idx, ids.length) - 1] || 0) : 0) : (ids[Math.min(idx, ids.length - 1)] || 0); doc.cur = cur;
    const st = stState(doc, cur);
    const h = document.createElement("p"); h.className = "note"; h.style.margin = "0 0 4px";
    h.textContent = "別案を試す: 下の手のボタンを押すと、その局面から本譜と違う手を試せます。本譜の棋譜・成績・学習は変わりません。実際の配りで試すので、1 回の結果だけで手の良し悪しは決まりません。AI で進める時は、どの席も強いAI（今回の指定）で打ちます（当時の AI の再現ではありません）。覚えている手 " + (doc.nodes.length - 1) + " / " + (ST_MAX_NODES - 1);
    host.appendChild(h);
    /* 分岐の札 */
    const chips = stRow(host, "st-chips"); let hn = 0;
    const curLeaf = ids[ids.length - 1];
    for (const lf of stLeaves(doc)) {
      const line = stLine(doc, lf), main = line.every(i => doc.nodes[i].main);
      const lab = main ? "本譜" : rsLineName(doc, line, ++hn);
      stBtn(chips, lab, () => stShow(lf, Math.min(stPath(doc, cur).length, line.length)), {pressed: lf === curLeaf, cls: "st-chip"});
    }
    /* この局面 */
    const info = document.createElement("p"); info.className = "note st-info"; info.style.margin = "4px 0";
    const ph = {bury: "伏せの番", attack: "攻めの番", respond: "受けるか「なし」かの番"};
    info.textContent = st.phase === "over" ? "第" + stPath(doc, cur).length + "手の後: 終局" : (cur > 0 ? "第" + stPath(doc, cur).length + "手の後: " : "局の初め: ") + seatDisp(st.actor) + "の" + (ph[st.phase] || st.phase);
    host.appendChild(info);
    if (st.phase === "over") { const rs = document.createElement("p"); rs.className = "note st-result"; rs.style.margin = "2px 0"; rs.textContent = stResultText(doc, cur); host.appendChild(rs); }   /* v244.8 ST: 筋の結果（本譜と比べる）と、終局では試せない事の案内 */
    const mvRow = stRow(host, "st-moves");
    if (st.phase !== "over") {
      const s = st.actor, hand = st.hands[s] || [], opts = [];
      const ord = ks => QR_KIND_ORDER.filter(k => ks.includes(k));
      if (st.phase === "bury") for (const k of ord([...new Set(hand)])) opts.push({seat: s, action: {type: "bury", koma: k}});
      else if (st.phase === "attack") for (const k of ord(G.legalAttacks(hand, st.history, s))) opts.push({seat: s, action: {type: "attack", koma: k}});
      else if (st.phase === "respond") { for (const k of ord(G.legalReceives(hand, st.pendingAttack))) opts.push({seat: s, action: {type: "receive", koma: k}}); opts.push({seat: s, action: {type: "pass", koma: null}}); }
      const kids = doc.nodes[cur].kids;
      for (const mv of opts) {
        const k = kids.find(x => stSame(doc.nodes[x].mv, mv)), main = k != null && doc.nodes[k].main;
        stBtn(mvRow, stMoveLabel(mv) + (main ? "（本譜）" : k != null ? "（別案あり）" : ""), () => { const id = stAdd(cur, mv); if (id != null) stShow(id); }, {cls: "st-mv", disabled: doc.aiBusy});
      }
    }
    const aiRow = stRow(host, "st-ai");
    if (doc.aiBusy) stBtn(aiRow, "AI を止める", () => { doc.aiStop = true; }, {cls: "st-stop"});
    else {
      stBtn(aiRow, "+1手AI", () => stAi(false), {disabled: st.phase === "over", cls: "st-ai1"});
      stBtn(aiRow, "終局までAI", () => stAi(true), {disabled: st.phase === "over", cls: "st-aiall"});
    }
    if (cur > 0 && !doc.nodes[cur].main) stBtn(aiRow, "この手から先を消す", () => stDel(cur), {cls: "st-del", disabled: doc.aiBusy});
    /* 評価 */
    const evRow = stRow(host, "st-eval");
    const tot = G.SEATS.reduce((a, s) => a + (st.hands[s] || []).length, 0), hn2 = st.phase === "over" ? 99 : (st.hands[st.actor] || []).length;
    stBtn(evRow, "確定読み切り", () => stEval("solve"), {disabled: st.phase === "over" || st.phase === "bury" || hn2 > 6, title: "手駒 6 枚以下の攻め・受けの番で使えます", cls: "st-ev-solve"});
    stBtn(evRow, "全手駒で答え合わせ", () => stEval("par"), {disabled: st.phase === "over" || tot > 20, title: "全員の手駒の合計が 20 枚以下で使えます", cls: "st-ev-par"});
    stBtn(evRow, "受けの候補比較", () => stEval("cand"), {disabled: st.phase !== "respond", title: "受けの番で使えます", cls: "st-ev-cand"});
    stBtn(evRow, "この局面をエディタで開く", () => stToEditor(st), {disabled: st.phase === "over", title: "伏せの中身を隠した途中局面として、局面エディタで開きます", cls: "st-toed"});   /* v244.8 ST */
    { const why = document.createElement("p"); why.className = "note st-evwhy"; why.style.margin = "2px 0"; why.textContent = "確定読み切り: 手番の人の手駒 6 枚以下（伏せの番は除く）／全手駒で答え合わせ: 全員の手駒の合計 20 枚以下／受けの候補比較: 受けの番"; host.appendChild(why); }   /* v244.8 ST: 灰色の訳（スマホでは title が見えない） */
    const out = document.createElement("div"); out.className = "note st-evout"; out.setAttribute("role", "status");
    out.textContent = ["solve", "par", "cand"].map(k => doc.ev[cur + ":" + k]).filter(Boolean).join("\n"); out.style.whiteSpace = "pre-wrap";
    host.appendChild(out);
    /* コメント */
    if (cur > 0) {
      const lab = document.createElement("label"); lab.className = "note"; lab.style.display = "block"; lab.textContent = "この手のコメント（140 字まで・全体で 200 字まで）";
      const ta = document.createElement("textarea"); ta.id = "st-cm"; ta.rows = 2; ta.style.cssText = "width:100%;box-sizing:border-box"; ta.value = doc.nodes[cur].cm;
      const cnt = document.createElement("span"); cnt.className = "note st-cmcnt";
      const paint = () => { cnt.textContent = "この手 " + stLen(doc.nodes[cur].cm) + " / " + ST_CM_NODE + " 字・全体 " + stCmTotal(doc) + " / " + ST_CM_TOTAL + " 字"; };
      ta.addEventListener("input", () => {
        let v = Array.from(ta.value).slice(0, ST_CM_NODE).join("");
        const room = ST_CM_TOTAL - (stCmTotal(doc) - stLen(doc.nodes[cur].cm));
        if (stLen(v) > room) { v = Array.from(v).slice(0, Math.max(0, room)).join(""); toast("コメントは全体で " + ST_CM_TOTAL + " 字までです"); }
        if (v !== ta.value) ta.value = v;
        doc.nodes[cur].cm = v; paint();
      });
      lab.appendChild(ta); host.appendChild(lab); host.appendChild(cnt); paint();
    }
    /* 共有 */
    const shRow = stRow(host, "st-share");
    stBtn(shRow, "検討データを共有", () => stShare(), {cls: "st-sharebtn"});
    const box = document.createElement("div"); box.id = "st-out"; host.appendChild(box);
  }
  function stParText(pr) {
    const ty = {bury: "伏せ ", attack: "攻め ", receive: "受け "};
    return "全手駒で答え合わせ（事後の参考。全員の手駒が見えたとした時の最善の点・" + seatDisp(pr.seat) + "の組から見た点。大きいほど良い）: " + pr.rows.map(x => (x.koma === null ? "なし" : (ty[x.type] || "") + x.koma) + " " + (x.v >= 0 ? "+" : "") + x.v.toFixed(0)).join(" ／ ");
  }
  function stResText(res) { return !res ? "（結果なし）" : res.draw ? "流局" : seatDisp(res.winner) + "が「" + res.koma + "」で上がり " + res.pts + "点"; }
  function stResultText(doc, cur) {
    let res = null; try { const v = vaReplay(doc.base, stMoves(doc, stPath(doc, cur))); res = v.ev && v.ev.gameOver; } catch { /* 続ける */ }
    const main = stPath(doc, cur).every(i => doc.nodes[i].main);
    const mr = doc.rec && doc.rec.result;
    if (main) return "本譜の結果: " + stResText(res || mr) + "。終局からは試せません。◀ で手を戻すか、棋譜の一覧で手を選ぶと、その局面から別の手を試せます";
    return "この別案の結果: " + stResText(res) + (mr ? "（本譜: " + stResText(mr) + "）" : "");
  }
  function stSnapOf(st) {
    const seats = {};
    for (const s of G.SEATS) seats[s] = {hand: (st.hands[s] || []).slice(), rows: (st.board[s] || []).map(r => ({def: r.def && r.def.type !== "bury" ? r.def.koma : null, atk: r.atk || null}))};
    const kingFlags = G.SEATS.filter(s => (st.board[s] || []).some(r => r.def && r.def.type === "bury" && r.def.koma === "王"));
    const ms = st.matchScores || {NS: 0, EW: 0}, sc = v => Math.max(0, Math.min(290, Math.round((v || 0) / 10) * 10));
    return {seats, actor: st.actor, phase: st.phase, attacker: st.phase === "respond" ? st.attacker : null, kingFlags, goshi: (st.goshiHolders || []).slice(),
            parent: st.parent || st.actor, target: DUP_TARGETS.includes(st.matchTarget) ? st.matchTarget : 150, scoresBefore: {NS: sc(ms.NS), EW: sc(ms.EW)}};
  }
  function stToEditor(st) {
    if (!st || st.phase === "over") return;
    const sn = stSnapOf(st), E = snCheck(sn);
    if (E.length) { toast("この局面はエディタで開けません（" + E[0] + "）"); return; }
    edOpen({snap: sn});
  }
  function stDel(id) {
    const doc = app.study; if (!doc || id <= 0 || doc.nodes[id].main) return;
    const p = doc.nodes[id].p;
    const map = stRenumber(doc, id), np = map.get(p);
    stShow(np);
  }
  function stAi(all) {
    const doc = app.study; if (!doc || doc.aiBusy) return;
    doc.aiStop = false;
    const step = () => {
      if (app.study !== doc) return;
      const cur = doc.cur, st = stState(doc, cur);
      if (st.phase === "over" || doc.aiStop) { doc.aiBusy = false; doc.aiStop = false; studyRender(); return; }
      const seat = st.actor, opts = dupRefOpts();
      doc.aiBusy = true; studyRender();
      const done = a => {
        if (app.study !== doc) return;
        doc.aiBusy = false;
        const id = a ? stAdd(cur, {seat, action: {type: a.type, koma: a.koma || null}}) : null;
        if (id == null) { studyRender(); return; }
        stShow(id);
        if (all && !doc.aiStop) { doc.aiBusy = true; setTimeout(step, 0); } else { doc.aiStop = false; studyRender(); }
      };
      try { if (GW.usable(G, opts)) GW.decide(st, seat, opts, done, () => app.study === doc && !doc.aiStop && doc.cur === cur, () => { if (app.study === doc) { doc.aiBusy = false; doc.aiStop = false; studyRender(); } }); else setTimeout(() => done(obsAct(G, st, seat, opts)), 0); }
      catch { doc.aiBusy = false; toast("AI の手を出せませんでした"); studyRender(); }
    };
    step();
  }
  function stEval(kind) {
    const doc = app.study; if (!doc) return;
    const cur = doc.cur, st = stState(doc, cur), seat = st.actor, key = cur + ":" + kind;
    if (doc.ev[key]) { studyRender(); return; }
    let t = "";
    try {
      if (kind === "solve") {
        const r = G.freshSolverProbe(st, seat);
        t = r && r.move ? "確定読み切り（" + seatDisp(seat) + "の見え方・見えない駒は最悪の置き方）: " + stMoveLabel({action: r.move}) + "で " + r.score + " 点の確実な上がり手順があります"
                        : "確定読み切り: 今回の探索では、" + seatDisp(seat) + "から見て確実に上がる手順は確かめられませんでした（無いとは限りません）";
      } else if (kind === "par") {
        const r = G.ddParAnalyze(st);
        t = !r.ok ? "全手駒で答え合わせ: 出せません（" + r.msg + "）" : stParText(r);
      } else if (kind === "cand") {
        const r = G.mcEvalReceive(obsFor(G, st, seat), seat, Object.assign({}, adviceOpts(), {mc: true, mcSeed: 1}));
        t = !(r && r.ok && Array.isArray(r.means) && r.means.length) ? "受けの候補比較: 出せません" : "受けの候補比較（" + seatDisp(seat) + "の見え方・MC）: " + r.means.slice().sort((a, b) => b.m - a.m).slice(0, 3).map(x => (x.c === null ? "なし" : "受" + x.c) + " " + (x.m >= 0 ? "+" : "") + x.m.toFixed(1)).join(" ／ ");
      }
    } catch (e) { t = "評価できませんでした（" + (e && e.message || e) + "）"; }
    doc.ev[key] = t; studyRender();
  }
  const RC_PHASE = {bury: "伏せ", attack: "攻め", respond: "受けるか「なし」か"};
  function rcAltName(doc, leaf) {   /* 葉 leaf の筋の名前（本譜／別案 n）。番号は木の DFS の順で studyRender の札と同じ */
    let n = 0;
    for (const lf of stLeaves(doc)) { const main = stLine(doc, lf).every(i => doc.nodes[i].main); if (!main) n++; if (lf === leaf) return main ? "本譜" : rsLineName(doc, stLine(doc, lf), n); }
    return "別案";
  }
  function rcMainLeaf(doc) { return stLeaves(doc).find(lf => stLine(doc, lf).every(i => doc.nodes[i].main)); }
  const RB_ST = {idle: "未分析", run: "計算中", ok: "推定結果あり", small: "差を判定できません", out: "対象外", time: "時間切れ", fail: "計算失敗", incomplete: "途中まで（参考）", cancel: "止めました（参考）"};
  function rbCancel(keep) { const j = $ck._rb; $ck._rb = null; if (j && j.timer) clearTimeout(j.timer); if (j && keep && j.state === "run") rbFinish(j, "cancel"); }
  function rbTick(job) {
    if ($ck._rb !== job) return;
    if (!app.review || app.reviewRec !== job.rec || app.review.idx !== job.i) { rbCancel(false); return; }   /* 別の棋譜・別の手へ移ったら結果を出さない */
    let done;
    try { done = rbStep(job, RB.sliceMs); } catch (e) { job.state = "done"; job.res = {status: "fail", why: String(e && e.message || e), i: job.i, base: job.base, alt: job.alt}; done = true; }
    if (done) $ck._rb = null;
    try { rcPaint(); } catch { /* 続ける */ }
    if (!done) job.timer = setTimeout(() => rbTick(job), 0);
  }
  function rbStart(rec, i, alt) {
    rbCancel(false);
    const job = rbPrep(rec, i, alt);
    if (job.why) { toast("比べられません（" + job.why + "）"); return false; }
    $ck._rb = job; job.timer = setTimeout(() => rbTick(job), 0);
    try { rcPaint(); } catch { /* 続ける */ }
    return true;
  }
  function rbResult(rec, i, alt) { const m = _rbDone.get(rec); return m ? (m.get(i + "|" + rbKey(alt)) || null) : null; }
  function rbText(r) {   /* 結果の文（根拠つきの決まった形・設計書 §6・§12） */
    const sg = x => (x > 0 ? "+" : x < 0 ? "−" : "±") + Math.abs(x).toFixed(1), iv = s => sg(s.lo) + "〜" + sg(s.hi);
    const bn = r.line ? "基準の手" : "実戦の手", L = [];
    L.push("第" + (r.i + 1) + "手（" + seatDisp(r.seat) + "）: " + bn + "「" + rbAct(r.base) + "」と「" + rbAct(r.alt) + "」を、当時の情報で比べた結果（推定）");
    if (r.status === "fail" || r.status === "out") { L.push(RB_ST[r.status] + "（" + (r.why || "") + "）"); return L; }
    const vtxt = r.status === "ok" ? (r.verdict === "alt" ? "比べた手「" + rbAct(r.alt) + "」が有力（推定）" : bn + "「" + rbAct(r.base) + "」が有力（推定）") : RB_ST[r.status];
    L.push("判定: " + vtxt + (r.status === "incomplete" ? "。打ち進められない配り方が " + r.missing + " 個あったので、判定はしません" : r.status === "time" || r.status === "cancel" ? "。配り方 " + r.tried + "／" + RB.n + " 個までの値なので、判定はしません" : ""));
    if (r.n > 1) L.push("局の点の差（比べた手 − " + bn + "）: " + sg(r.pts.m) + " 点（95% の区間 " + iv(r.pts) + " 点・配り方 " + r.n + " 個）");
    if (r.eq && r.n > 1) L.push("試合の評価の差（モデルによる推定・参考。勝率ではありません）: " + sg(r.eq.m) + " ポイント（区間 " + iv(r.eq) + "）");
    else if (!r.eq) L.push("先取点か局の前の点が記録に無いので、局の点だけを比べました");
    L.push("4 席とも速い打ち方（強いAI ではありません）で局の終わりまで打ち進めた推定です。見えていない駒の配り方は推定で、続きの打ち方と配り方の推定によって結果は変わります。区間は配り方の揺れの目安で、推定の誤りは含みません。"
      + "「差を判定できません」は同じ強さという意味ではありません。悪手・正解の判定ではなく、成績や見直しの件数には入りません。（分析の版 " + r.ver + "・両側 t 区間。95% の区間の全体が ±" + r.dPts + " 点より外にある時だけ「有力」と出します・種 " + r.seed + "）");
    return L;
  }
  function rbPaint(p, rec, i) {   /* #rv-cmp の中の「この手と比較」 */
    const box = document.createElement("div"); box.className = "rc-cmp"; p.appendChild(box);
    const c = rbCands(rec, i);
    if (c.why) { const q = document.createElement("p"); q.className = "note rc-cmp-out"; q.textContent = "手を比べる: " + RB_ST.out + "（" + c.why + "）"; box.appendChild(q); return; }
    const row = document.createElement("div"); row.className = "row rc-cmp-row";
    const lab = document.createElement("label"); lab.className = "note"; lab.textContent = "比べる手 ";
    const sel = document.createElement("select"); sel.id = "rc-alt"; sel.className = "rc-alt";
    const alts = c.list.filter(x => !kfeSame(x, c.base));
    const keep = app.review && app.review.rcAlt;
    for (const a of alts) { const o = document.createElement("option"); o.value = rbKey(a); o.textContent = rbAct(a); if (keep === o.value) o.selected = true; sel.appendChild(o); }
    sel.addEventListener("change", () => { if (app.review) app.review.rcAlt = sel.value; rcPaint(); });
    lab.appendChild(sel); row.appendChild(lab);
    const altOf = () => alts.find(a => rbKey(a) === sel.value) || alts[0];
    const run = $ck._rb && $ck._rb.rec === rec && $ck._rb.i === i ? $ck._rb : null;
    const go = document.createElement("button"); go.type = "button"; go.className = "btn small rc-cmp-go"; go.textContent = "この手と比較"; go.disabled = !!run;
    go.addEventListener("click", () => { const a = altOf(); if (app.review) { app.review.rcAlt = rbKey(a); app.review.pre = true; } rbStart(rec, i, a); renderAll(); });
    row.appendChild(go); box.appendChild(row);
    const out = document.createElement("div"); out.className = "note rc-cmp-out"; out.setAttribute("role", "status"); box.appendChild(out);
    if (run) {
      const q = document.createElement("span"); q.className = "rc-cmp-run"; q.textContent = RB_ST.run + "… 配り方 " + run.w + "／" + RB.n + " 個 "; out.appendChild(q);
      const stop = document.createElement("button"); stop.type = "button"; stop.className = "btn small rc-cmp-stop"; stop.textContent = "止める"; stop.addEventListener("click", () => { rbCancel(true); rcPaint(); }); out.appendChild(stop);
      return;
    }
    const r = rbResult(rec, i, altOf());
    if (!r) { out.textContent = "手を比べる: " + RB_ST.idle + "（「この手と比較」で、" + (app.study && rec === app.study.lineRec && rec !== app.study.rec ? "基準の手" : "実戦の手") + "と同じ条件で比べます）"; return; }
    rbText(r).forEach((t, n) => { const q = document.createElement("p"); q.className = n === 0 ? "rc-cmp-head" : "rc-cmp-line"; q.textContent = t; out.appendChild(q); });
  }
  function rsPack(doc) {   /* 木 → 保存の形（節は u・親は u・本譜の印・名前・コメント） */
    for (const n of doc.nodes) if (!n.u) n.u = rsUid();
    const nodes = stDfs(doc).filter(id => id > 0).map(id => { const n = doc.nodes[id]; return {u: n.u, p: n.p > 0 ? doc.nodes[n.p].u : null, mv: {seat: n.mv.seat, action: {type: n.mv.action.type, koma: n.mv.action.koma || null}}, main: !!n.main, cm: n.cm || "", ...(n.name ? {name: n.name} : {})}; });
    const lf = doc.lineIds.length ? doc.lineIds[doc.lineIds.length - 1] : 0;
    return {nodes, curU: doc.cur > 0 ? doc.nodes[doc.cur].u : null, leafU: lf > 0 ? doc.nodes[lf].u : null, idx: app.review ? app.review.idx : 0, pre: !!(app.review && app.review.pre)};
  }
  function rsAlts(doc) { return doc.nodes.filter(n => n.p >= 0 && !n.main).length; }
  function rsSave(doc, force) {   /* → {ok, msg}。別案が無ければ保存の印を消す */
    if (!doc || !doc.rec) return {ok: false, msg: ""};
    const key = rsRecKey(doc.rec), all = rsReadAll(), cur = all.docs[key];
    if (!rsAlts(doc)) { if (cur && (force || (doc._rsSig && (!cur.sid || cur.sid === doc._rsSid)))) { delete all.docs[key]; DATA_STORAGE.setItem(RS_KEY, JSON.stringify(all)); } doc._rsMsg = ""; return {ok: true, msg: ""}; }
    const body = rsPack(doc), sig = JSON.stringify(body.nodes);
    if (!force && doc._rsSig === sig) return {ok: true, msg: doc._rsMsg || ""};
    let k = key, note = "";
    if (cur && (cur.rev || 0) > (doc._rsRev || 0) && cur.sid !== doc._rsSid) { k = key + "~" + rsUid(); note = "（ほかの画面で先に保存されていたので、上書きせず写しとして保存しました）"; }
    const rev = ((all.docs[k] && all.docs[k].rev) || 0) + 1;
    all.docs[k] = {rev, sid: doc._rsSid || (doc._rsSid = rsUid()), t: Date.now(), rec: rsRecCopy(doc.rec), ...body};
    const keys = Object.keys(all.docs).sort((a, b) => (all.docs[b].t || 0) - (all.docs[a].t || 0)); for (const x of keys.slice(RS_MAX)) delete all.docs[x];
    let wrote; try { wrote = DATA_STORAGE.setItem(RS_KEY, JSON.stringify(all)); } catch { wrote = false; }
    if (!wrote) { doc._rsSig = null; doc._rsMsg = "保存できませんでした（端末の保存の空きなど）。「検討データを書き出す」でファイルに残せます"; doc._rsOk = false; return {ok: false, msg: doc._rsMsg}; }
    if (k !== key) { doc._rsKeyCopy = k; }
    doc._rsRev = rev; doc._rsSig = sig; doc._rsOk = true; doc._rsMsg = "この端末に保存済み（別案 " + rsAlts(doc) + " 手）" + note;
    return {ok: true, msg: doc._rsMsg};
  }
  function rsFind(rec) { const all = rsReadAll(), d = all.docs[rsRecKey(rec)]; return d && Array.isArray(d.nodes) ? d : null; }
  function rsBuild(rec, saved) {   /* 保存の形 → 木（本譜は棋譜から作り直し、別案は 1 手ずつ合法を確かめて足す）→ {doc, bad} */
    const r = stNew(rec); if (r.err) return {err: r.err};
    const doc = r.doc, prev = app.study; app.study = doc;
    const byU = new Map(); let bad = 0, x = 0;
    for (const n of saved.nodes) if (n && n.main) { x = doc.nodes[x] && doc.nodes[x].kids.find(k => doc.nodes[k].main); if (x == null) break; doc.nodes[x].u = n.u; if (n.cm) doc.nodes[x].cm = String(n.cm).slice(0, ST_CM_NODE); if (n.name) doc.nodes[x].name = String(n.name).slice(0, RS_NAME_MAX); byU.set(n.u, x); }
    for (const n of saved.nodes) {
      if (!n || n.main) continue;
      const pid = n.p == null ? 0 : byU.get(n.p);
      if (pid == null || !n.mv || !n.mv.action) { bad++; continue; }
      const id = stAdd(pid, {seat: n.mv.seat, action: {type: n.mv.action.type, koma: n.mv.action.koma || null}});
      if (id == null) { bad++; continue; }
      doc.nodes[id].u = n.u; doc.nodes[id].cm = String(n.cm || "").slice(0, ST_CM_NODE); if (n.name) doc.nodes[id].name = String(n.name).slice(0, RS_NAME_MAX); byU.set(n.u, id);
    }
    app.study = prev;
    doc._rsRev = saved.rev || 0; doc._rsSid = saved.sid || rsUid(); doc._rsSig = JSON.stringify(rsPack(doc).nodes);
    return {doc, bad, cur: byU.get(saved.curU), leaf: byU.get(saved.leafU)};
  }
  function rsOpen(rec, saved) {   /* 保存した別案を開き、前の位置（筋と手と着手前／後）へ戻す */
    const b = rsBuild(rec, saved);
    if (b.err) { toast("保存した別案を開けません（" + b.err + "）"); return false; }
    if (app.study) studyEnd(true);
    app.study = b.doc;
    { const bt = $("rv-study"); if (bt) { bt.setAttribute("aria-pressed", "true"); bt.textContent = "別案を閉じる"; } }
    const leaf = b.leaf != null ? b.leaf : stLine(b.doc, 0).slice(-1)[0];
    stShow(leaf, Math.max(1, (saved.idx | 0) + 1));
    if (app.review) { app.review.pre = !!saved.pre; renderReviewList(); renderAll(); }
    b.doc._rsMsg = "保存した別案を開きました" + (b.bad ? "（合わない手 " + b.bad + " 手は読みませんでした）" : "");
    try { rcPaint(); } catch { /* 続ける */ }
    return true;
  }
  function rsExport(doc) {   /* 版つき JSON を書き出す（全員の手駒と伏せを含む） */
    if (!doc) return;
    for (const n of doc.nodes) if (!n.u) n.u = rsUid();
    const o = {schema: RS_SCHEMA, schemaVersion: 1, app: (typeof APP_CHANGELOG !== "undefined" && APP_CHANGELOG[0] && APP_CHANGELOG[0].v) || "", rules: KF_RULES, exported: new Date().toISOString(), note: "全員の手駒と伏せを含む検討データです", rec: rsRecCopy(doc.rec), ...rsPack(doc)};
    const blob = new Blob([JSON.stringify(o, null, 1)], {type: "application/json"});
    downloadBlob(blob, "goita_study_" + new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-") + ".json");
    return o;
  }
  function rsImport(text) {   /* 文字列 → 振り返りと別案を開く。断る時は理由を toast */
    if (typeof text !== "string" || !GoitaSec.bytesOk(text, RS_FILE_MAX)) { toast("検討データが大きすぎます"); return false; }   /* v250.16 IN: バイトで */
    if (kifuLocked()) { toast("局の途中は検討データを読み込めません（局が終わると読み込めます）"); return false; }
    let o; try { o = GoitaSec.safeJsonParse(text); } catch { o = null; }
    const why = rsCheck(o); if (why) { toast("検討データを読めません（" + why + "）"); return false; }
    const r = o.rec, rec = {gameNo: r.gameNo || 1, matchNo: r.matchNo || null, parent: r.parent, initialHands: {N: r.initialHands.N.slice(), W: r.initialHands.W.slice(), S: r.initialHands.S.slice(), E: r.initialHands.E.slice()},
      scoresBefore: {NS: (r.scoresBefore && r.scoresBefore.NS) | 0, EW: (r.scoresBefore && r.scoresBefore.EW) | 0}, target: REC_TARGETS.has(r.target) ? r.target : undefined,
      ...(Array.isArray(r.goshiHolders) && r.goshiHolders.length ? {goshiHolders: r.goshiHolders.slice()} : {}), moves: r.moves.map(m => ({seat: m.seat, action: {type: m.action.type, koma: m.action.koma || null}})),
      humanSeat: G.SEATS.includes(r.humanSeat) ? r.humanSeat : null, imported: true, origin: "file", result: null};
    { const v = vaReplay(stBaseOf(rec), rec.moves), go = v.ev && v.ev.gameOver; if (go) rec.result = {winner: go.winner || null, pts: go.pts || 0, dbl: !!go.dbl, draw: !!go.draw, koma: go.koma || null}; }
    { const b = rsBuild(rec, o); if (b.err || b.bad) { toast("検討データを読めません（" + (b.err || "合法でない手が " + b.bad + " 手あります") + "）"); return false; } }
    enterReviewFromShare(rec, Math.max(0, Math.min(rec.moves.length - 1, o.idx | 0)));
    return rsOpen(rec, o);
  }
  function rsPick() {   /* ファイルを選ぶ（読み込み） */
    const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".json,application/json";
    inp.addEventListener("change", () => { const f = inp.files && inp.files[0]; if (!f) return; if (f.size > RS_FILE_MAX) { toast("検討データが大きすぎます"); return; } f.text().then(rsImport, () => toast("ファイルを読めませんでした")); });
    inp.click();
  }
  function rsPaint(p, rec, onAlt) {   /* #rv-cmp の中の保存の行 */
    const doc = app.study, row = document.createElement("div"); row.className = "row rc-save";
    const b = (cls, lab, fn) => { const x = document.createElement("button"); x.type = "button"; x.className = "btn small " + cls; x.textContent = lab; x.addEventListener("click", fn); row.appendChild(x); return x; };
    const msg = document.createElement("p"); msg.className = "note rc-save-msg"; msg.setAttribute("role", "status");
    if (doc && (rec === doc.rec || rec === doc.lineRec)) {
      if (onAlt) {
        const ids = doc.lineIds; let first = 0; for (const id of ids) if (!doc.nodes[id].main) { first = id; break; }
        if (first) {
          const lab = document.createElement("label"); lab.className = "note rc-name-l"; lab.textContent = "別案の名前 ";
          const inp = document.createElement("input"); inp.type = "text"; inp.id = "rc-name"; inp.maxLength = RS_NAME_MAX; inp.value = doc.nodes[first].name || ""; inp.placeholder = rcAltName(doc, ids[ids.length - 1]);
          inp.addEventListener("change", () => { const v = Array.from(inp.value.trim()).slice(0, RS_NAME_MAX).join(""); doc.nodes[first].name = v || undefined; rsSave(doc, true); studyRender(); rcPaint(); });
          lab.appendChild(inp); row.appendChild(lab);
        }
      }
      b("rc-export", "検討データを書き出す（全員の手駒と伏せを含む）", () => rsExport(doc));
      const r = rsSave(doc, false); msg.textContent = r.msg || doc._rsMsg || "";
    } else {
      const saved = rsFind(rec);
      if (saved) { b("rc-restore", "保存した別案を開く（" + saved.nodes.filter(n => n && !n.main).length + " 手）", () => rsOpen(rec, saved)); msg.textContent = "この棋譜の別案が、この端末に保存されています"; }
    }
    b("rc-import", "検討データを読み込む", () => rsPick());
    p.appendChild(row); if (msg.textContent) p.appendChild(msg);
  }
  function rsLineName(doc, line, n) { const f = line.find(i => !doc.nodes[i].main); return (f && doc.nodes[f].name) || "別案" + n; }
  function rcPaint() {
    const row = $("rv-seek-row"); let p = $("rv-cmp");
    if (!row) return;
    if (!p) { p = document.createElement("section"); p.id = "rv-cmp"; p.setAttribute("role", "region"); p.setAttribute("aria-label", "選んだ手を比べる・別の手を試す"); }
    if (p.previousElementSibling !== row) row.parentNode.insertBefore(p, row.nextSibling);
    p.textContent = "";
    const rec = app.reviewRec, rv = app.review, mv = rec && rv ? rec.moves[rv.idx] : null;
    if (!mv || !mv.action) { p.hidden = true; return; }
    p.hidden = false;
    const i = rv.idx, pre = !!rv.pre, doc = app.study, onAlt = !!doc && rec === doc.lineRec && rec !== doc.rec;
    const st = rebuildOk(rec, i);
    const head = document.createElement("div"); head.className = "rc-top";
    const h = document.createElement("h3"); h.className = "rc-head"; h.textContent = "第" + (i + 1) + "手" + (pre ? "を選ぶ前の局面" : "の後の局面");
    const tag = document.createElement("span"); tag.className = "rc-line" + (onAlt ? " alt" : ""); tag.textContent = onAlt ? rcAltName(doc, doc.lineIds[doc.lineIds.length - 1]) : "本譜";
    head.appendChild(tag); head.appendChild(h);
    const seg = document.createElement("span"); seg.className = "rc-seg"; seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "盤に出す局面");
    for (const o of [{cls: "rc-pre", lab: "着手前", v: true}, {cls: "rc-post", lab: "着手後", v: false}]) {
      const b = document.createElement("button"); b.type = "button"; b.className = "btn small " + o.cls; b.textContent = o.lab; b.setAttribute("aria-pressed", pre === o.v ? "true" : "false");
      b.addEventListener("click", () => { if (!app.review) return; app.review.pre = o.v; renderReviewList(); renderAll(); });
      seg.appendChild(b);
    }
    head.appendChild(seg); p.appendChild(head);
    const sub = document.createElement("p"); sub.className = "note rc-sub";
    sub.textContent = (st ? seatDisp(mv.seat) + "の" + (RC_PHASE[st.phase] || st.phase) + "の番。" : "") + (onAlt ? "この別案の手: " : "実戦の手: ") + stMoveLabel(mv) + (st ? "" : "（この手の前の局面を組み直せません）");
    p.appendChild(sub);
    const info = document.createElement("p"); info.className = "note rc-info";
    info.textContent = "AI で比べる時に使うのは、" + seatDisp(mv.seat) + "の手駒と、この手の前までに見えた手だけです（ほかの席の手駒・伏せの中身・この先の手は使いません）。盤に全員の手駒が出ていても同じです。";
    p.appendChild(info);
    const act = document.createElement("div"); act.className = "row rc-act";
    const bt = (cls, lab, fn, dis) => { const b = document.createElement("button"); b.type = "button"; b.className = "btn small " + cls; b.textContent = lab; if (dis) b.disabled = true; b.addEventListener("click", fn); act.appendChild(b); return b; };
    bt("rc-try", "別の手を試す", () => rcTry(i), !st);
    if (onAlt) bt("rc-main", "本譜に戻る", () => rcMain());
    bt("rc-watch", onAlt ? "この別案を再生して見る" : "この局面から再生して見る", () => spOpen([rec], {at: pre ? i : i + 1, line: onAlt ? tag.textContent : null, from: "review"}));   /* v249.25 SD: 観戦へ（着手前＝i 手の後・着手後＝i+1 手の後で止めて開く） */
    if (onAlt) bt("rc-cmpvid", "本譜と比べる動画を作る", () => vidCmpOpen(doc, tag.textContent));   /* v249.33 AC */
    p.appendChild(act);
    if (st) rbPaint(p, rec, i);
    rsPaint(p, rec, onAlt);
  }
  function rcTry(i) {   /* 第 i+1 手の直前から別案を作る口（本譜を見ている時は本譜の同じ手・別案を見ている時はその筋の同じ手） */
    const rv = app.review; if (!rv || !app.reviewRec) return;
    if (!app.study) { studyStart(); if (!app.study) return; }
    const doc = app.study, ids = doc.lineIds;
    if (i >= ids.length) { toast("この手は別案の木に入っていません（" + ST_MAX_DEPTH + " 手まで）"); return; }
    stShow(ids[ids.length - 1], i + 1);
    if (app.review) { app.review.pre = true; renderReviewList(); renderAll(); }
  }
  function rcMain() {   /* 本譜の、分かれた手の直前へ戻す（別案は消さない） */
    const doc = app.study; if (!doc || !app.review) return;
    const path = stPath(doc, doc.cur), lf = rcMainLeaf(doc);
    if (lf == null) return;
    let d = 0; while (d < path.length && doc.nodes[path[d]].main) d++;
    doc.lastAlt = doc.cur;
    stShow(lf, d + 1);
    if (app.review) { app.review.pre = true; renderReviewList(); renderAll(); }
  }
  app._rc = {rcPaint, rcTry, rcMain, rcAltName, displayState: () => displayState(), RB, rbNormInv, rbTInv, rbStats, rbCands, rbPrep, rbStep, rbFinish, rbCompute, rbStart, rbCancel, rbResult, rbText, rbState: () => $ck._rb ? {i: $ck._rb.i, w: $ck._rb.w, id: $ck._rb.id, state: $ck._rb.state} : null, RS_KEY, rsRecKey, rsReadAll, rsPack, rsSave, rsFind, rsBuild, rsOpen, rsExport, rsCheck, rsImport};
  function stMoveByte(mv) {
    const a = mv.action, s = QR_SEAT_ORDER.indexOf(mv.seat), t = QR_TYPE_ORDER.indexOf(a.type);
    if (s < 0 || t < 0) throw new Error("手の符号を作れません");
    const k = a.type === "pass" ? 0 : QR_KIND_ORDER.indexOf(a.koma); if (k < 0) throw new Error("手の符号を作れません");
    return (s << 6) | (t << 4) | k;
  }
  function stMoveOf(b) {
    const s = QR_SEAT_ORDER[(b >>> 6) & 3], t = QR_TYPE_ORDER[(b >>> 4) & 3], k = b & 15;
    if (t === "pass") { if (k !== 0) throw new Error("なしの手の印が不正です"); return {seat: s, action: {type: "pass", koma: null}}; }
    if (k > 7) throw new Error("駒の符号が不正です");
    return {seat: s, action: {type: t, koma: QR_KIND_ORDER[k]}};
  }
  function stSeedOk(base) {   /* seed と配りの番から同じ手駒が作れるか（作れれば根は 6B） */
    if (!Number.isSafeInteger(base.matchSeed) || base.matchSeed < 0 || base.matchSeed > 0xFFFFFFFF || !Number.isSafeInteger(base.dealSeq) || base.dealSeq < 1 || base.dealSeq > 0x10000) return false;
    const rng = G.mulberry32(base.matchSeed); for (let i = 0; i < base.dealSeq - 1; i++) G.dealOnce(rng);
    const h = G.dealOnce(rng), srt = a => a.slice().sort().join("");
    return G.SEATS.every(s => srt(h[s]) === srt(base.initialHands[s]));
  }
  function stEncodeBytes(doc) {
    const b = doc.base, order = stDfs(doc), idOf = new Map(order.map((id, i) => [id, i]));
    if (order.length > ST_MAX_NODES) throw new Error("手が多すぎます");
    const tc = DUP_TARGETS.indexOf(b.target); if (tc < 0) throw new Error("先取点を符号にできません");
    const sn = b.scoresBefore.NS, se = b.scoresBefore.EW;
    if ([sn, se].some(v => v < 0 || v > 310 || v % 10)) throw new Error("局の前の点を符号にできません");
    const hasSeed = stSeedOk(b) ? 1 : 0, gm = G.SEATS.reduce((m, s, i) => m | (b.goshiHolders.includes(s) ? (8 >>> i) : 0), 0);
    const sv = ((sn / 10) << 11) | ((se / 10) << 6);
    const out = [(1 << 4) | (hasSeed << 2), (QR_SEAT_ORDER.indexOf(b.parent) << 6) | (Math.max(0, QR_SEAT_ORDER.indexOf(doc.view || "S")) << 4) | (tc << 2), gm << 4, (sv >>> 8) & 255, sv & 255];
    if (hasSeed) { const sk = b.dealSeq - 1; out.push((b.matchSeed >>> 24) & 255, (b.matchSeed >>> 16) & 255, (b.matchSeed >>> 8) & 255, b.matchSeed & 255, (sk >>> 8) & 255, sk & 255); }
    else {
      const left = {}; for (const s of G.SEATS) { left[s] = {}; for (const k of b.initialHands[s]) left[s][k] = (left[s][k] || 0) + 1; }
      const own = stOrder32().map(k => { const i = G.SEATS.findIndex(s => left[s][k] > 0); left[G.SEATS[i]][k]--; return i; });
      for (let i = 0; i < 32; i += 4) out.push((own[i] << 6) | (own[i + 1] << 4) | (own[i + 2] << 2) | own[i + 3]);
    }
    out.push(idOf.get(doc.cur) || 0);
    const emit = id => { for (const k of doc.nodes[id].kids) { out.push(stMoveByte(doc.nodes[k].mv)); emit(k); out.push(0xFF); } };
    emit(0); out.push(0xFF);   /* 根で 0xFF＝木の終わり */
    const cms = order.filter(id => doc.nodes[id].cm);
    if (cms.length > 255) throw new Error("コメントが多すぎます");
    out.push(cms.length);
    for (const id of cms) { const u = dupUtf8(doc.nodes[id].cm); out.push(idOf.get(id), (u.length >>> 8) & 255, u.length & 255, ...u); }
    if (out.length > ST_MAX_BYTES) throw new Error("スタディが大きすぎます");
    return out;
  }
  function stEncode(doc) { return qrB64urlFromBytes(stEncodeBytes(doc)); }
  function stDecode(str) {   /* 断る時は Error を投げる（E-06） */
    if (str.length > ST_URL_MAX) throw new Error("URL が長すぎます");
    let b; try { b = Array.from(qrBytesFromB64url(str)); } catch (e) { throw new Error("URL の文字が壊れています", {cause: e}); }
    if (b.length > ST_MAX_BYTES) throw new Error("大きすぎます");
    if (b.length < 5) throw new Error("短すぎます");
    let p = 0; const rd = () => { if (p >= b.length) throw new Error("途中で切れています"); return b[p++]; };
    const b0 = rd(), b1 = rd(), b2 = rd(), b3 = rd(), b4 = rd();
    if ((b0 >>> 4) !== 1) throw new Error("知らない版です（" + (b0 >>> 4) + "）");
    if (b0 & 8) return snDecodeRest(b, p, b0, b1, b2, b3, b4);   /* v244.4 SN: 途中局面（mode 1） */
    if ((b0 & 1) || (b1 & 3) || (b2 & 15) || (b4 & 63)) throw new Error("予約の bit が 0 ではありません");
    const hasSeed = !!(b0 & 4), parent = QR_SEAT_ORDER[b1 >>> 6], view = QR_SEAT_ORDER[(b1 >>> 4) & 3], tc = (b1 >>> 2) & 3;
    if (tc === 3) throw new Error("先取点の符号が不正です");
    const goshi = G.SEATS.filter((s, i) => b2 & (128 >>> i)), sv = (b3 << 8) | b4;
    const base = {parent, target: DUP_TARGETS[tc], goshiHolders: goshi, scoresBefore: {NS: ((sv >>> 11) & 31) * 10, EW: ((sv >>> 6) & 31) * 10}};
    if (hasSeed) {
      const seed = ((rd() << 24) | (rd() << 16) | (rd() << 8) | rd()) >>> 0, sk = (rd() << 8) | rd();
      const rng = G.mulberry32(seed); for (let i = 0; i < sk; i++) G.dealOnce(rng);
      base.initialHands = G.dealOnce(rng); base.matchSeed = seed; base.dealSeq = sk + 1;
    } else {
      const hands = {N: [], W: [], S: [], E: []};
      for (let i = 0; i < 8; i++) { const x = rd(); for (let j = 0; j < 4; j++) hands[G.SEATS[(x >>> (6 - 2 * j)) & 3]].push(stOrder32()[i * 4 + j]); }
      base.initialHands = hands;
    }
    const e0 = vaRootFull(base.initialHands, base.goshiHolders); if (e0) throw new Error("根の局面: " + e0);
    const curIdx = rd();
    const nodes = [{p: -1, mv: null, kids: [], cm: ""}];
    let cur = 0;
    for (;;) {
      const x = rd();
      if (x === 0xFF) { if (cur === 0) break; cur = nodes[cur].p; continue; }
      const mv = stMoveOf(x);
      if (nodes.length >= ST_MAX_NODES) throw new Error("手が " + (ST_MAX_NODES - 1) + " を越えます");
      const path = []; for (let y = cur; y > 0; y = nodes[y].p) path.unshift(nodes[y].mv);
      if (path.length >= ST_MAX_DEPTH) throw new Error("筋が " + ST_MAX_DEPTH + " 手を越えます");
      if (nodes[cur].kids.some(k => stSame(nodes[k].mv, mv))) throw new Error("同じ手の分岐が重なっています");
      const r = vaReplay(base, path.concat([mv])); if (r.err) throw new Error("違法な手（" + r.err + "）");
      const id = nodes.length; nodes.push({p: cur, mv, kids: [], cm: ""}); nodes[cur].kids.push(id); cur = id;
    }
    if (curIdx >= nodes.length) throw new Error("見ていた手の番号が不正です");
    const M = rd(); let tot = 0; const seen = new Set();
    for (let i = 0; i < M; i++) {
      const ni = rd(), len = (rd() << 8) | rd();
      if (ni === 0 || ni >= nodes.length || seen.has(ni)) throw new Error("コメントの番号が不正です");
      if (p + len > b.length) throw new Error("途中で切れています");
      let s; try { s = dupUtf8Dec(b.slice(p, p + len)); } catch (e) { throw new Error("コメントの文字が壊れています", {cause: e}); }
      p += len; seen.add(ni);
      if (!s || stLen(s) > ST_CM_NODE) throw new Error("コメントが長すぎます");
      tot += stLen(s); if (tot > ST_CM_TOTAL) throw new Error("コメントの合計が長すぎます");
      nodes[ni].cm = s;
    }
    if (p !== b.length) throw new Error("長さが合いません");
    /* 本譜＝根から子の 0 番目をたどった筋 */
    for (let x = 0; nodes[x].kids.length; ) { x = nodes[x].kids[0]; nodes[x].main = true; }   /* stDfs の番号と同じ順（DFS の先行順で作った） */
    return {base, nodes, cur: curIdx, view};
  }
  function studyLoadShared(b64, defer) {
    let d; try { d = stDecode(b64); } catch (e) { toast("スタディの URL を読めませんでした（" + e.message + "）"); return false; }
    const main = []; for (let x = 0; d.nodes[x].kids.length; ) { x = d.nodes[x].kids[0]; main.push(d.nodes[x].mv); }
    if (!main.length) { const go = () => edOpen(d.snap ? {snap: d.snap, base: d.base} : {full: d.base}); if (defer) setTimeout(go, 0); else go(); return true; }   /* v244.4 ED: 手の無いスタディ（自作の配り・途中局面）はエディタで開く（QR の窓から開く時は、その窓が閉じた後） */
    const B = d.base;
    const rec = {gameNo: 1, parent: B.parent, scoresBefore: B.scoresBefore, initialHands: B.initialHands, moves: main.map(m => ({seat: m.seat, action: {type: m.action.type, koma: m.action.koma}})), target: B.target,
                 ...(B.goshiHolders.length ? {goshiHolders: B.goshiHolders.slice()} : {}), ...(B.matchSeed != null ? {matchSeed: B.matchSeed, dealSeq: B.dealSeq} : {}), imported: true, shared: true, studyShared: true};
    enterReviewFromShare(rec, 0);
    const doc = {rec, base: stBaseOf(rec), nodes: d.nodes, cur: d.cur, ev: {}, mainN: main.length, cut: false, view: d.view, lineIds: [], lineRec: rec, aiBusy: false, aiStop: false};
    for (let x = 0, i = 0; doc.nodes[x].kids.length; i++) { x = doc.nodes[x].kids[0]; doc.nodes[x].mv = rec.moves[i]; }   /* 本譜の手は rec の手そのもの */
    app.study = doc;
    { const b = $("rv-study"); if (b) { b.setAttribute("aria-pressed", "true"); b.textContent = "別案を閉じる"; } }
    stShow(doc.cur > 0 ? doc.cur : stLine(doc, 0)[0]);
    return true;
  }
  function stShare() {
    const doc = app.study, box = $("st-out"); if (!doc || !box) return;
    let url; try { url = dupPubUrl("study", stEncode(doc)); } catch (e) { box.textContent = "共有できません（" + e.message + "）"; return; }
    dupShareBox(box, url);
    if (url.length <= ST_URL_MAX) { const cb = document.createElement("button"); cb.type = "button"; cb.className = "btn small"; cb.textContent = "URLをコピー"; cb.onclick = () => dupCopy(url, "検討データの URL をコピーしました"); box.appendChild(cb); }
  }
  app._study = {vaRootFull, vaMove, vaReplay, stNew, stLine, stPath, stDfs, stLeaves, stAdd, stShow, stDel, stAi, stEval, stMoveByte, stMoveOf, stSeedOk, stEncodeBytes, stEncode, stDecode, studyStart, studyEnd, studyLoadShared, stShare, stOrder32};
  const SN_BADGE = "手順なしの途中局面：過去のパスや合図は考慮せず、確定読み切りと全公開の最善のみ分析します";
  const SN_PHASES = ["bury", "attack", "respond"];
  function snCheck(sn) {   /* 合わない理由を全部返す（[] なら通る） */
    const E = [], K = QR_KIND_ORDER, KC = G.KOMA_COUNT;
    for (const s of G.SEATS) {
      const x = sn.seats[s];
      if (!x || !Array.isArray(x.hand) || !Array.isArray(x.rows)) { E.push(seatDisp(s) + "の欄がありません"); continue; }
      if (x.hand.some(k => !K.includes(k))) E.push(seatDisp(s) + "の手駒に知らない駒があります");
      if (x.rows.some(r => (r.def !== null && !K.includes(r.def)) || (r.atk !== null && !K.includes(r.atk)))) E.push(seatDisp(s) + "の場の列に知らない駒があります");
      const n = x.hand.length + x.rows.reduce((a, r) => a + 1 + (r.atk ? 1 : 0), 0);
      if (n !== 8) E.push(seatDisp(s) + "の手駒と場の駒が " + n + " 枚です（8 枚のはず）");
      if (x.hand.length > 8 || x.rows.length > 8) E.push(seatDisp(s) + "の枚数が多すぎます");
    }
    if (E.length) return E;
    const known = {}; for (const k of K) known[k] = 0;
    for (const s of G.SEATS) { const x = sn.seats[s]; for (const k of x.hand) known[k]++; for (const r of x.rows) { if (r.def !== null) known[r.def]++; if (r.atk) known[r.atk]++; } }
    for (const k of K) if (known[k] > KC[k]) E.push("「" + k + "」が " + known[k] + " 枚見えています（全部で " + KC[k] + " 枚）");
    const a = sn.actor, ph = sn.phase;
    if (!G.SEATS.includes(a)) E.push("手番の席がありません");
    if (!SN_PHASES.includes(ph)) E.push("段（伏せ・攻め・受け）がありません");
    if (E.length) return E;
    if (G.SEATS.some(s => !sn.seats[s].hand.length)) E.push("手駒が 0 枚の席があります（終わった局）");
    for (const s of G.SEATS) {
      const h = sn.seats[s].hand.length;
      if (s !== a && h % 2) E.push(seatDisp(s) + "は手番でないので手駒は偶数のはずです（" + h + " 枚）");
    }
    const ah = sn.seats[a].hand.length;
    if (ph === "bury" && (ah % 2 || ah < 2)) E.push("伏せの番の人の手駒は 2・4・6・8 枚のはずです（" + ah + " 枚）");
    if (ph === "attack" && ah % 2 === 0) E.push("攻めの番の人の手駒は 1・3・5・7 枚のはずです（" + ah + " 枚）");
    if (ph === "respond" && (ah % 2 || ah < 2)) E.push("受けの番の人の手駒は 2 枚以上の偶数のはずです（" + ah + " 枚）");
    for (const s of G.SEATS) sn.seats[s].rows.forEach((r, i, rows) => {
      const lastOfActor = s === a && i === rows.length - 1 && ph === "attack";
      if (!r.atk && !lastOfActor) E.push(seatDisp(s) + "の " + (i + 1) + " 列目に攻めの駒がありません（攻めの無い列は攻めの番の人の最後の列だけ）");
      if (r.atk && lastOfActor) E.push("攻めの番の人の最後の列には、まだ攻めの駒を置きません");
    });
    if (ph === "attack" && !sn.seats[a].rows.length) E.push("攻めの番の人に伏せか受けの列がありません");
    if (ph === "respond") {
      const t = sn.attacker;
      if (!G.SEATS.includes(t) || t === a) E.push("受けの番には、手番の人と別の攻め手が要ります");
      else { const rr = sn.seats[t].rows; if (!rr.length || !rr[rr.length - 1].atk) E.push("攻め手の最後の列に攻めの駒がありません"); }
    } else if (sn.attacker) E.push("攻め手は受けの番の時だけ決めます");
    /* 伏せに王の印: 伏せの中身は 32 枚の残り。残りの王は印のある席の伏せに入る */
    const rk = KC["王"] - known["王"], fl = G.SEATS.filter(s => (sn.kingFlags || []).includes(s));
    const buryOf = s => sn.seats[s].rows.filter(r => r.def === null).length;
    for (const s of fl) if (!buryOf(s)) E.push(seatDisp(s) + "に伏せが無いのに「伏せに王」の印があります");
    if (fl.length > rk) E.push("「伏せに王」の印が、伏せに残る王（" + rk + " 枚）より多いです");
    if (rk > 0 && fl.reduce((x, s) => x + buryOf(s), 0) < rk) E.push("伏せに残る王（" + rk + " 枚）を入れる席がありません（「伏せに王」の印をつけてください）");
    /* 五し */
    const shiK = s => sn.seats[s].hand.filter(k => k === "し").length + sn.seats[s].rows.reduce((x, r) => x + (r.def === "し" ? 1 : 0) + (r.atk === "し" ? 1 : 0), 0);
    for (const s of G.SEATS) if (shiK(s) >= 6) E.push(seatDisp(s) + "のしが 6 枚以上です（配りの役で終わる局）");
    for (const s of sn.goshi || []) if (!(shiK(s) <= 5 && 5 <= shiK(s) + buryOf(s))) E.push(seatDisp(s) + "の五しの印がしの枚数と合いません");
    if ((sn.goshi || []).some(s => (sn.goshi || []).includes(G.partnerOf(s)))) E.push("同じ組の 2 人に五しの印があります（配りの役で終わる局）");
    return E;
  }
  function snBuryFill(sn) {   /* 伏せの中身（32 枚の残り）を席に入れる: 王の印の席に王を先に → 残り */
    const K = QR_KIND_ORDER, rest = []; const known = {}; for (const k of K) known[k] = 0;
    for (const s of G.SEATS) { const x = sn.seats[s]; for (const k of x.hand) known[k]++; for (const r of x.rows) { if (r.def) known[r.def]++; if (r.atk) known[r.atk]++; } }
    for (const k of K) for (let i = known[k]; i < G.KOMA_COUNT[k]; i++) rest.push(k);
    const fill = {}; for (const s of G.SEATS) fill[s] = [];
    const slots = s => sn.seats[s].rows.filter(r => r.def === null).length;
    const take = k => { const i = rest.indexOf(k); if (i < 0) return false; rest.splice(i, 1); return true; };
    const fl = G.SEATS.filter(s => (sn.kingFlags || []).includes(s));
    for (const s of fl) if (take("王")) fill[s].push("王");
    for (const s of fl) while (rest.includes("王") && fill[s].length < slots(s)) { take("王"); fill[s].push("王"); }
    const non = rest.filter(k => k !== "王"); const kings = rest.filter(k => k === "王");
    for (const s of G.SEATS) while (fill[s].length < slots(s)) { const k = non.length ? non.shift() : kings.shift(); fill[s].push(k); }
    return fill;
  }
  function snState(sn) {   /* 途中局面 → st（最小の履歴・席ごとに列を並べる・なし無し） */
    const fill = snBuryFill(sn), dummy = {N: [], W: [], S: [], E: []};
    const st = G.newGameState(dummy, sn.parent || sn.actor);
    for (const s of G.SEATS) {
      const x = sn.seats[s], f = fill[s].slice();
      st.hands[s] = x.hand.slice();
      st.board[s] = x.rows.map(r => {
        const dk = r.def === null ? f.shift() : r.def;
        st.history.push({seat: s, koma: dk, act: r.def === null ? "bury" : "receive"});
        if (r.atk) st.history.push({seat: s, koma: r.atk, act: "attack"});
        return {def: {koma: dk, type: r.def === null ? "bury" : "receive"}, atk: r.atk || null};
      });
    }
    st.actor = sn.actor; st.phase = sn.phase; st.goshiHolders = (sn.goshi || []).slice();
    st.matchScores = {NS: sn.scoresBefore.NS, EW: sn.scoresBefore.EW}; st.matchTarget = sn.target;
    if (sn.phase === "respond") {
      const rr = sn.seats[sn.attacker].rows;
      st.attacker = sn.attacker; st.pendingAttack = rr[rr.length - 1].atk;
      st.respQueue = [1, 2, 3].map(i => G.SEATS[(G.SEATS.indexOf(sn.attacker) + i) % 4]); st.respIdx = st.respQueue.indexOf(sn.actor);
    }
    return st;
  }
  function snSolve(sn) {   /* 確定読み切り: 手番の人から見て、見えない駒（相手の手駒・伏せ）は最悪の置き方 */
    const a = sn.actor, hand = sn.seats[a].hand.slice();
    if (hand.length > 6) return {ok: false, msg: "手駒が 7 枚以上なので読み切りません（6 枚以下で使えます）"};
    const unseen = Object.assign({}, G.KOMA_COUNT);
    for (const k of hand) unseen[k]--;
    for (const s of G.SEATS) for (const r of sn.seats[s].rows) { if (r.def) unseen[r.def]--; if (r.atk) unseen[r.atk]--; }
    if ((sn.kingFlags || []).includes(a) && unseen["王"] > 0) unseen["王"]--;   /* 自分の伏せた王は自分には見えている */
    const kOk = G.checkKingAtkOk(hand, unseen);
    let sr, t;
    if (sn.phase === "attack") { sr = G.solveAttackTurn(hand, unseen, kOk); t = "攻め"; }
    else if (sn.phase === "bury") { sr = G.solveWin(hand, true, null, unseen, kOk); t = "伏せ"; }
    else { const pa = snState(sn).pendingAttack, lr = G.legalReceives(hand, pa); sr = lr.length ? G.solveWin(hand, false, pa, unseen, kOk) : null; if (sr && !lr.includes(sr.first)) sr = null; t = "受け"; }
    const first = sr ? sr.first : null;
    return {ok: true, win: !!sr, first, score: sr ? sr.score : null, text: sr ? "確定読み切り（" + seatDisp(a) + "の見え方・見えない駒は最悪の置き方）: " + t + "「" + first + "」から " + sr.score + " 点の確実な上がり手順があります"
                                                         : "確定読み切り: " + seatDisp(a) + "から見て、確実に上がる手順はありません"};
  }
  function snPar(sn) {
    const tot = G.SEATS.reduce((x, s) => x + sn.seats[s].hand.length, 0);
    if (tot > 20) return {ok: false, msg: "全員の手駒の合計が " + tot + " 枚です（20 枚以下で使えます）"};
    const r = G.ddParAnalyze(snState(sn));
    if (!r.ok) return {ok: false, msg: r.msg};
    return {ok: true, rows: r.rows, text: stParText(r)};
  }
  function snEncodeBytes(sn) {
    const K = QR_KIND_ORDER, tc = DUP_TARGETS.indexOf(sn.target); if (tc < 0) throw new Error("先取点を符号にできません");
    const sb = sn.scoresBefore; if ([sb.NS, sb.EW].some(v => v < 0 || v > 310 || v % 10)) throw new Error("局の前の点を符号にできません");
    const gm = G.SEATS.reduce((m, s, i) => m | ((sn.goshi || []).includes(s) ? (8 >>> i) : 0), 0), sv = ((sb.NS / 10) << 11) | ((sb.EW / 10) << 6);
    const out = [(1 << 4) | 8, (QR_SEAT_ORDER.indexOf(sn.parent || sn.actor) << 6) | (Math.max(0, QR_SEAT_ORDER.indexOf(sn.view || "S")) << 4) | (tc << 2), gm << 4, (sv >>> 8) & 255, sv & 255];
    for (const s of G.SEATS) {
      const x = sn.seats[s]; out.push((x.hand.length << 4) | x.rows.length);
      const nib = x.hand.map(k => K.indexOf(k)); if (nib.length % 2) nib.push(15);
      for (let i = 0; i < nib.length; i += 2) out.push((nib[i] << 4) | nib[i + 1]);
      for (const r of x.rows) out.push(((r.def === null ? 8 : K.indexOf(r.def)) << 4) | (r.atk ? K.indexOf(r.atk) : 15));
    }
    const kf = G.SEATS.reduce((m, s, i) => m | ((sn.kingFlags || []).includes(s) ? (8 >>> i) : 0), 0);
    const pend = sn.phase === "respond" ? K.indexOf(snState(sn).pendingAttack) : 15;
    out.push((QR_SEAT_ORDER.indexOf(sn.actor) << 6) | (SN_PHASES.indexOf(sn.phase) << 4) | ((sn.phase === "respond" ? QR_SEAT_ORDER.indexOf(sn.attacker) : 0) << 2), (pend << 4) | kf, 0);
    out.push(0, 0xFF, 0);   /* 木: 見ていた手 0・根で終わり・コメント 0 */
    return out;
  }
  function snEncode(sn) { return qrB64urlFromBytes(snEncodeBytes(sn)); }
  function snDecodeRest(b, p, b0, b1, b2, b3, b4) {   /* stDecode の続き（頭 5B は読んだ後） */
    if (b0 & 4) throw new Error("途中局面に seed はありません");
    if ((b0 & 1) || (b1 & 3) || (b2 & 15) || (b4 & 63)) throw new Error("予約の bit が 0 ではありません");
    const K = QR_KIND_ORDER;
    let q = p; const rd = () => { if (q >= b.length) throw new Error("途中で切れています"); return b[q++]; };
    const tc = (b1 >>> 2) & 3; if (tc === 3) throw new Error("先取点の符号が不正です");
    const sv = (b3 << 8) | b4;
    const sn = {parent: QR_SEAT_ORDER[b1 >>> 6], view: QR_SEAT_ORDER[(b1 >>> 4) & 3], target: DUP_TARGETS[tc], goshi: G.SEATS.filter((s, i) => b2 & (128 >>> i)),
                scoresBefore: {NS: ((sv >>> 11) & 31) * 10, EW: ((sv >>> 6) & 31) * 10}, seats: {}, kingFlags: []};
    for (const s of G.SEATS) {
      const hdr = rd(), hc = hdr >>> 4, rc = hdr & 15;
      if (hc > 8 || rc > 8) throw new Error("枚数の符号が不正です");
      const hand = [];
      for (let i = 0; i < Math.ceil(hc / 2); i++) { const x = rd(), a = x >>> 4, c = x & 15; if (a > 7) throw new Error("手駒の符号が不正です"); hand.push(K[a]); if (hand.length < hc) { if (c > 7) throw new Error("手駒の符号が不正です"); hand.push(K[c]); } else if (c !== 15) throw new Error("手駒の埋めが 15 ではありません"); }
      const rows = [];
      for (let i = 0; i < rc; i++) { const x = rd(), d = x >>> 4, t = x & 15; if (d > 8) throw new Error("列の受けの符号が不正です"); if (t > 7 && t !== 15) throw new Error("列の攻めの符号が不正です"); rows.push({def: d === 8 ? null : K[d], atk: t === 15 ? null : K[t]}); }
      sn.seats[s] = {hand, rows};
    }
    const x1 = rd(), x2 = rd(), x3 = rd();
    if ((x1 & 3) || x3) throw new Error("予約の bit が 0 ではありません");
    sn.actor = QR_SEAT_ORDER[x1 >>> 6]; const ph = (x1 >>> 4) & 3; if (ph === 3) throw new Error("段の符号が不正です"); sn.phase = SN_PHASES[ph];
    const at = (x1 >>> 2) & 3, pend = x2 >>> 4;
    sn.attacker = sn.phase === "respond" ? QR_SEAT_ORDER[at] : null;
    if (sn.phase !== "respond" && (at !== 0 || pend !== 15)) throw new Error("受けの番でないのに攻め手の符号があります");
    sn.kingFlags = G.SEATS.filter((s, i) => x2 & (8 >>> i));
    const E = snCheck(sn); if (E.length) throw new Error("途中局面: " + E[0]);
    if (sn.phase === "respond" && K.indexOf(snState(sn).pendingAttack) !== pend) throw new Error("待っている攻めが攻め手の最後の攻めと合いません");
    if (rd() !== 0 || rd() !== 0xFF) throw new Error("途中局面の木は手なしだけです");
    if (rd() !== 0) throw new Error("途中局面にコメントはありません");
    if (q !== b.length) throw new Error("長さが合いません");
    return {base: {parent: sn.parent, target: sn.target, goshiHolders: sn.goshi, scoresBefore: sn.scoresBefore}, nodes: [{p: -1, mv: null, kids: [], cm: ""}], cur: 0, view: sn.view, snap: sn};
  }
  function edRandomFill(hands) {   /* hands: 席ごとに 8 枠（"" は空き）→ 埋めた手駒（作れなければ null） */
    const rest = []; const used = {}; for (const k of QR_KIND_ORDER) used[k] = 0;
    for (const s of G.SEATS) for (const k of hands[s]) if (k) used[k]++;
    for (const k of QR_KIND_ORDER) { if (used[k] > G.KOMA_COUNT[k]) return null; for (let i = used[k]; i < G.KOMA_COUNT[k]; i++) rest.push(k); }
    const rnd = n => { const a = new Uint32Array(1); try { crypto.getRandomValues(a); } catch { a[0] = Math.floor(Math.random() * 4294967296); } return a[0] % n; };
    for (let t = 0; t < 200; t++) {
      const r = rest.slice(); for (let i = r.length - 1; i > 0; i--) { const j = rnd(i + 1); const x = r[i]; r[i] = r[j]; r[j] = x; }
      const out = {}; for (const s of G.SEATS) out[s] = hands[s].map(k => k || r.pop());
      if (!vaRootFull(out, [])) return out;
    }
    return null;
  }
  function edOpen(init) {
    const mb = modal('<h2 class="serif">局面エディタ</h2>' +
      '<div class="row" role="radiogroup" aria-label="作る物" style="gap:8px;flex-wrap:wrap"><label><input type="radio" name="ed-mode" id="ed-mode-full" checked> 配りから</label><label><input type="radio" name="ed-mode" id="ed-mode-snap"> 途中局面</label></div>' +
      '<div id="ed-body"></div><div id="ed-err" class="note" role="alert" style="color:var(--shu,#c33);white-space:pre-wrap"></div><div id="ed-out" class="note" role="status" style="white-space:pre-wrap"></div>' +
      '<div id="ed-pre" class="ed-pre"></div>' +
      '<div class="row" style="margin-top:8px"><button class="btn" id="ed-close">閉じる</button></div>');
    const q = s => /** @type {any} */ (mb.querySelector(s));
    const E = {mode: "full", full: null, snap: null};
    const K = QR_KIND_ORDER;
    const blankFull = () => ({hands: {N: Array(8).fill(""), W: Array(8).fill(""), S: Array(8).fill(""), E: Array(8).fill("")}, parent: "S", target: 150, scoresBefore: {NS: 0, EW: 0}});
    const blankSnap = () => ({seats: {N: {hand: [], rows: []}, W: {hand: [], rows: []}, S: {hand: [], rows: []}, E: {hand: [], rows: []}}, actor: "S", phase: "bury", attacker: null, kingFlags: [], goshi: [], parent: "S", target: 150, scoresBefore: {NS: 0, EW: 0}});
    E.full = blankFull(); E.snap = blankSnap();
    if (init && init.full) { const B = init.full; for (const s of G.SEATS) E.full.hands[s] = B.initialHands[s].slice(); E.full.parent = B.parent; E.full.target = B.target; E.full.scoresBefore = Object.assign({}, B.scoresBefore); }
    if (init && init.snap) { E.mode = "snap"; E.snap = JSON.parse(JSON.stringify(init.snap)); q("#ed-mode-snap").checked = true; }
    const sel = (opts, val, lab, cls) => { const s = document.createElement("select"); if (cls) s.className = cls; s.setAttribute("aria-label", lab); for (const [v, t] of opts) { const o = document.createElement("option"); o.value = v; o.textContent = t; s.appendChild(o); } s.value = val == null ? "" : String(val); return s; };
    /* v244.9 EK: 置けない駒はプルダウンに出さない（今の値は残す）。ok(k) が真の駒だけ（前の kindOpts の代わり） */
    const kindOptsLim = (blank, cur, ok, fmt) => [["", blank]].concat(K.filter(k => k === cur || ok(k)).map(k => [k, fmt ? fmt(k) : k]));
    const tally = ks => { const c = {}; for (const k of K) c[k] = 0; for (const k of ks) if (k in c) c[k]++; return c; };
    const limNote = (host, t) => { const p = document.createElement("p"); p.className = "note ed-limnote"; p.style.margin = "2px 0"; p.textContent = t; host.appendChild(p); };
    const btn = (host, t, fn, cls) => { const b = document.createElement("button"); b.type = "button"; b.className = "btn small" + (cls ? " " + cls : ""); b.textContent = t; b.addEventListener("click", fn); host.appendChild(b); return b; };
    const row = (host) => { const d = document.createElement("div"); d.className = "row"; d.style.cssText = "gap:4px;flex-wrap:wrap;align-items:center;margin:3px 0"; host.appendChild(d); return d; };
    const lbl = (host, t) => { const s = document.createElement("span"); s.className = "note"; s.textContent = t; host.appendChild(s); return s; };
    const scoreOpts = []; for (let v = 0; v <= 290; v += 10) scoreOpts.push([String(v), String(v)]);
    const common = (host, o) => {
      const r = row(host);
      lbl(r, "親"); const ps = sel(G.SEATS.map(s => [s, seatDisp(s)]), o.parent, "親", "ed-parent"); ps.onchange = () => { o.parent = ps.value; paint(); }; r.appendChild(ps);
      lbl(r, "先取"); const ts = sel(DUP_TARGETS.map(v => [String(v), String(v)]), o.target, "先取", "ed-target"); ts.onchange = () => { o.target = +ts.value; paint(); }; r.appendChild(ts);
      const tmNS = "あなた組（" + seatDisp("S") + "・" + seatDisp("N") + "）", tmEW = "相手組（" + seatDisp("E") + "・" + seatDisp("W") + "）";   /* v247.30 RA: NS・EW の字を出さない（F23）。保存の形は同じ */
      lbl(r, "開始時の点 あなた組").title = tmNS; const sn = sel(scoreOpts, o.scoresBefore.NS, "開始時の点 " + tmNS, "ed-sbns"); sn.onchange = () => { o.scoresBefore.NS = +sn.value; paint(); }; r.appendChild(sn);   /* v247.34 ST: v247.30 の長い札が 390・320 で窓の横にはみ出した。見える札は組の名だけ（席の名は読み上げと title に） */
      lbl(r, "相手組").title = tmEW; const se = sel(scoreOpts, o.scoresBefore.EW, "開始時の点 " + tmEW, "ed-sbew"); se.onchange = () => { o.scoresBefore.EW = +se.value; paint(); }; r.appendChild(se);
    };
    const fullErr = () => { const H = E.full.hands; const empty = G.SEATS.reduce((x, s) => x + H[s].filter(k => !k).length, 0); if (empty) return ["空きの枠が " + empty + " あります（駒を選ぶか、「ランダム補充」で残りを埋めてください）"]; const e = vaRootFull(H, G.SEATS.filter(s => H[s].filter(k => k === "し").length === 5)); return e ? [e] : []; };
    const fullBase = () => { const H = E.full.hands; return {initialHands: {N: H.N.slice(), W: H.W.slice(), S: H.S.slice(), E: H.E.slice()}, parent: E.full.parent, target: E.full.target, scoresBefore: Object.assign({}, E.full.scoresBefore), goshiHolders: G.SEATS.filter(s => H[s].filter(k => k === "し").length === 5)}; };
    function paintFull(host) {
      const H = E.full.hands, cnt = tally(G.SEATS.flatMap(s => H[s])), shiN = s => H[s].filter(k => k === "し").length;
      /* v244.9 EK: 32 枚を使い切った駒・1 人 6 枚目のし・同じ組で 2 人目の五しになるしは選べない */
      const okFull = (s, cur) => k => {
        if (cnt[k] - (cur === k ? 1 : 0) >= G.KOMA_COUNT[k]) return false;
        if (k !== "し") return true;
        const own = shiN(s) - (cur === "し" ? 1 : 0) + 1;
        return own <= 5 && !(own === 5 && shiN(G.partnerOf(s)) === 5);
      };
      for (const s of G.SEATS) {
        const r = row(host); lbl(r, seatDisp(s));
        H[s].forEach((k, i) => { const x = sel(kindOptsLim("空き", k, okFull(s, k)), k, seatDisp(s) + "の " + (i + 1) + " 枚目", "ed-k"); x.dataset.seat = s; x.dataset.i = String(i); x.dataset.k = k; x.onchange = () => { H[s][i] = x.value; paint(); }; r.appendChild(x); });
      }
      limNote(host, "選べるのは、まだ置ける駒だけです（使い切った駒と、1 人で 6 枚目になるし・同じ組の 2 人目の五しになるしは出ません）");   /* v244.9 EK */
      common(host, E.full);
      edLeftLine(host, G.SEATS.flatMap(s => H[s].filter(Boolean)), "まだ置いていない駒");   /* v244.8 ED */
      const r = row(host);
      btn(r, "ランダム補充", () => { const f = edRandomFill(H); if (!f) { toast("この駒の組み合わせでは埋められません"); return; } for (const s of G.SEATS) H[s] = f[s]; paint(); }, "ed-fill");
      btn(r, "全部消す", () => { E.full = blankFull(); paint(); }, "ed-clear");
      const err = fullErr();
      const r2 = row(host); r2.classList.add("ed-act");
      const play = btn(r2, "この配りで打つ（練習・成績に入りません）", () => edPlayFull(fullBase()), "primary ed-play"); play.disabled = err.length > 0;
      const sh = btn(r2, "URL・QR で共有", () => edShare(stEncode({base: Object.assign(fullBase(), {matchSeed: null, dealSeq: null}), nodes: [{p: -1, mv: null, kids: [], cm: ""}], cur: 0, view: "S"})), "ed-share"); sh.disabled = err.length > 0;
      return err;
    }
    function paintSnap(host) {
      const S = E.snap;
      const seen = tally(G.SEATS.flatMap(s => S.seats[s].hand.concat(...S.seats[s].rows.map(r => [r.def, r.atk].filter(Boolean))))), okSn = cur => k => seen[k] - (cur === k ? 1 : 0) < G.KOMA_COUNT[k];   /* v244.9 EK: 見えている駒で使い切った駒は選べない */
      const badge = document.createElement("p"); badge.className = "note ed-badge"; badge.textContent = SN_BADGE; badge.style.cssText = "border:1px solid currentColor;border-radius:6px;padding:3px 6px"; host.appendChild(badge);
      for (const s of G.SEATS) {
        const x = S.seats[s], box = document.createElement("fieldset"); box.style.cssText = "margin:4px 0;padding:4px 6px"; const lg = document.createElement("legend"); lg.textContent = seatDisp(s); box.appendChild(lg); host.appendChild(box);
        const r = row(box); lbl(r, "手駒");
        for (let i = 0; i < 8; i++) { const v = x.hand[i] || ""; const k = sel(kindOptsLim("―", v, okSn(v)), v, seatDisp(s) + "の手駒 " + (i + 1), "ed-sh"); k.dataset.k = v; k.onchange = () => { const h = x.hand.slice(); while (h.length < 8) h.push(""); h[i] = k.value; x.hand = h.filter(Boolean); paint(); }; r.appendChild(k); }
        x.rows.forEach((rw, i) => {
          const rr = row(box); lbl(rr, (i + 1) + " 列");
          const d = sel(kindOptsLim("伏せ", rw.def, okSn(rw.def), k => "受け " + k), rw.def, seatDisp(s) + "の " + (i + 1) + " 列の下", "ed-def"); d.onchange = () => { rw.def = d.value || null; paint(); }; rr.appendChild(d);
          const a = sel(kindOptsLim("攻めなし", rw.atk, okSn(rw.atk), k => "攻め " + k), rw.atk, seatDisp(s) + "の " + (i + 1) + " 列の攻め", "ed-atk"); a.onchange = () => { rw.atk = a.value || null; paint(); }; rr.appendChild(a);
          btn(rr, "列を消す", () => { x.rows.splice(i, 1); paint(); }, "ed-rowdel");
        });
        const r3 = row(box);
        btn(r3, "列を足す", () => { if (x.rows.length < 8) x.rows.push({def: null, atk: null}); paint(); }, "ed-rowadd");
        const kl = document.createElement("label"); kl.className = "note"; const kc = document.createElement("input"); kc.type = "checkbox"; kc.className = "ed-kf"; kc.checked = S.kingFlags.includes(s);
        kc.onchange = () => { S.kingFlags = G.SEATS.filter(t => t === s ? kc.checked : S.kingFlags.includes(t)); paint(); }; kl.appendChild(kc); kl.appendChild(document.createTextNode(" 伏せに王がある")); r3.appendChild(kl);
        const gl = document.createElement("label"); gl.className = "note"; const gc = document.createElement("input"); gc.type = "checkbox"; gc.className = "ed-goshi"; gc.checked = (S.goshi || []).includes(s);
        gc.onchange = () => { S.goshi = G.SEATS.filter(t => t === s ? gc.checked : (S.goshi || []).includes(t)); paint(); }; gl.appendChild(gc); gl.appendChild(document.createTextNode(" 五し")); r3.appendChild(gl);
      }
      const r = row(host);
      lbl(r, "手番"); const ac = sel(G.SEATS.map(s => [s, seatDisp(s)]), S.actor, "手番", "ed-actor"); ac.onchange = () => { S.actor = ac.value; paint(); }; r.appendChild(ac);
      lbl(r, "段"); const ph = sel([["bury", "伏せ"], ["attack", "攻め"], ["respond", "受け（受けるか なし）"]], S.phase, "段", "ed-phase"); ph.onchange = () => { S.phase = ph.value; if (S.phase !== "respond") S.attacker = null; paint(); }; r.appendChild(ph);
      if (S.phase === "respond") { lbl(r, "攻め手"); const at = sel([["", "―"]].concat(G.SEATS.map(s => [s, seatDisp(s)])), S.attacker, "攻め手", "ed-attacker"); at.onchange = () => { S.attacker = at.value || null; paint(); }; r.appendChild(at); }
      common(host, S);
      edLeftLine(host, G.SEATS.flatMap(s => S.seats[s].hand.concat(...S.seats[s].rows.map(r => [r.def, r.atk].filter(Boolean)))), "見えていない駒（伏せの中身になる駒）");   /* v244.8 ED */
      limNote(host, "選べるのは、まだ見えていない駒だけです（32 枚のうち使い切った駒は出ません）");   /* v244.9 EK */
      const err = snCheck(S);
      const r2 = row(host); r2.classList.add("ed-act"); const ok = !err.length, hn = ok ? S.seats[S.actor].hand.length : 99, tot = G.SEATS.reduce((x, s) => x + S.seats[s].hand.length, 0);
      const b1 = btn(r2, "確定読み切り", () => { const v = snSolve(S); q("#ed-out").textContent = v.ok ? v.text : "確定読み切り: " + v.msg; }, "ed-solve"); b1.disabled = !ok || hn > 6; b1.title = "手駒 6 枚以下で使えます";
      const b2 = btn(r2, "全公開の最善", () => { const v = snPar(S); q("#ed-out").textContent = v.ok ? v.text : "全公開の最善: " + v.msg; }, "ed-par"); b2.disabled = !ok || tot > 20; b2.title = "全員の手駒の合計が 20 枚以下で使えます";
      { const g = document.createElement("p"); g.className = "note ed-offnote"; g.style.margin = "2px 0"; g.textContent = "確定読み切りは手番の人の手駒 6 枚以下、全公開の最善は全員の手駒の合計 20 枚以下で使えます。MC の候補比較・最強AI・駒の行方（台帳）・読みのメモは、過去の手順が無いと誤った評価になるので、途中局面では使いません。"; host.appendChild(g); }   /* v244.8 ED: 押せない 4 つの釦（死んだ釦）を 1 行の説明に */
      const sh = btn(r2, "URL・QR で共有", () => edShare(snEncode(Object.assign({view: "S"}, S))), "ed-share"); sh.disabled = !ok;
      return err;
    }
    function paint() {
      const host = q("#ed-body"), eb = q("#ed-err"); host.parentNode.insertBefore(eb, host.nextSibling); host.textContent = "";
      const err = E.mode === "full" ? paintFull(host) : paintSnap(host);
      const act = host.querySelector(".ed-act"); if (act) host.insertBefore(eb, act);   /* v244.8 ED: 理由は押せない釦のすぐ上に（前は窓の一番下で見えなかった） */
      edPrePaint(err);   /* v244.10 PR */
      const onlyEmpty = E.mode === "full" && err.length === 1 && /^空きの枠/.test(err[0]);
      eb.textContent = err.length ? (onlyEmpty ? "まだそろっていません:\n・" : "確定できません:\n・") + err.join("\n・") : "";
    }
    /* v244.8 ED: 32 枚のうち、まだ置いていない（見えていない）駒の数 */
    function edLeftLine(host, placed, label) {
      const left = {}; for (const k of K) left[k] = G.KOMA_COUNT[k]; for (const k of placed) if (k in left) left[k]--;
      const parts = K.filter(k => left[k] > 0).map(k => k + " " + left[k]), n = K.reduce((a, k) => a + Math.max(0, left[k]), 0);
      const p = document.createElement("p"); p.className = "note ed-left"; p.style.margin = "4px 0";
      p.textContent = label + ": " + (n ? parts.join("・") + "（計 " + n + " 枚）" : "なし（32 枚とも置きました）");
      host.appendChild(p);
    }
    q("#ed-mode-full").onchange = () => { E.mode = "full"; q("#ed-out").textContent = ""; paint(); };
    q("#ed-mode-snap").onchange = () => { E.mode = "snap"; q("#ed-out").textContent = ""; paint(); };
    q("#ed-close").onclick = closeModal;
    /* v244.10 PR: 保存した局面（プリセット）。名前の欄・選んだ物・消す確かめは描き直しでも残す */
    function edPrePaint(err) {
      const pre = q("#ed-pre"); if (!pre) return; pre.textContent = "";
      const L = edPresetsLoad();
      if (E.preSel && !L.some(p => p.id === E.preSel)) E.preSel = "";
      if (!E.preSel && L.length) E.preSel = L[0].id;
      const box = document.createElement("fieldset"); box.className = "ed-pre-box"; box.style.cssText = "margin:8px 0 0;padding:4px 6px";
      const lg = document.createElement("legend"); lg.textContent = "保存した局面（プリセット）"; box.appendChild(lg); pre.appendChild(box);
      const r1 = row(box);
      const nm = document.createElement("input"); nm.className = "ed-pre-name"; nm.maxLength = ED_PRESET_NAME_MAX; nm.placeholder = "名前（なくてもよい）"; nm.setAttribute("aria-label", "保存する局面の名前");
      nm.style.cssText = "flex:1 1 9em;min-width:0"; nm.value = E.preName || ""; nm.oninput = () => { E.preName = nm.value; }; r1.appendChild(nm);
      const sv = btn(r1, "この局面を保存", () => edPreSave(), "ed-pre-save"); sv.disabled = err.length > 0; if (sv.disabled) sv.title = "そろった局面だけ保存できます";
      lbl(r1, "保存 " + L.length + " / " + ED_PRESET_MAX).classList.add("ed-pre-count");
      if (L.length) {
        const r2 = row(box), cur = L.find(p => p.id === E.preSel);
        const ps = sel(L.map(p => [p.id, edPresetLabel(p)]), E.preSel, "保存した局面", "ed-pre-sel"); ps.style.maxWidth = "100%"; ps.onchange = () => { E.preSel = ps.value; E.preDel = ""; edPrePaint(err); }; r2.appendChild(ps);
        btn(r2, "読み込む", () => edPreLoad(cur), "ed-pre-load");
        btn(r2, E.preDel === cur.id ? "もう一度押すと消えます" : "消す", () => {
          if (E.preDel !== cur.id) { E.preDel = cur.id; edPrePaint(err); return; }
          edPresetsSave(edPresetsLoad().filter(p => p.id !== cur.id)); E.preDel = ""; E.preSel = ""; toast("「" + cur.name + "」を消しました"); edPrePaint(err);
        }, "ed-pre-del");
        const why = edPresetSetReason(cur);
        const ds = btn(r2, "セット対戦で使う", () => { closeModal(); dupMenuModal({pick: [cur.id]}); }, "ed-pre-dup"); ds.disabled = !!why;
        if (why) { ds.title = why; const w = document.createElement("p"); w.className = "note ed-pre-why"; w.style.margin = "2px 0"; w.textContent = "この局面はセット対戦に使えません（" + why + "）"; box.appendChild(w); }
      }
      const g = document.createElement("p"); g.className = "note ed-pre-note"; g.style.margin = "2px 0";
      g.textContent = "保存はこの端末の中だけです（" + ED_PRESET_MAX + " 件まで）。セット対戦に使えるのは、配りからの局面で、どの席もしが 4 枚以下の物です（途中局面・しが 5 枚の席がある配りは使えません）。";
      box.appendChild(g);
    }
    function edPreSave() {
      const L = edPresetsLoad();
      if (L.length >= ED_PRESET_MAX) { toast("保存は " + ED_PRESET_MAX + " 件までです。いらない局面を消してください"); return; }
      const kind = E.mode === "full" ? "full" : "snap";
      const name = (E.preName || "").trim().slice(0, ED_PRESET_NAME_MAX) || ((kind === "full" ? "配り " : "途中局面 ") + (L.length + 1));
      const p = {v: 1, id: edPresetId(), name, kind, t: Date.now()};
      if (kind === "full") { const B = fullBase(); p.full = {hands: B.initialHands, parent: B.parent, target: B.target, scoresBefore: B.scoresBefore}; } else p.snap = JSON.parse(JSON.stringify(E.snap));
      L.push(p); edPresetsSave(L);
      if (!edPresetsLoad().some(x => x.id === p.id)) { toast("保存できませんでした"); return; }
      E.preName = ""; E.preSel = p.id; E.preDel = ""; toast("「" + name + "」を保存しました"); paint();
    }
    function edPreLoad(p) {
      if (!p) return; E.preDel = "";
      if (p.kind === "full") {
        E.mode = "full"; E.full = blankFull(); for (const s of G.SEATS) E.full.hands[s] = p.full.hands[s].slice();
        E.full.parent = p.full.parent; E.full.target = DUP_TARGETS.includes(p.full.target) ? p.full.target : 150; E.full.scoresBefore = Object.assign({NS: 0, EW: 0}, p.full.scoresBefore); q("#ed-mode-full").checked = true;
      } else { E.mode = "snap"; E.snap = JSON.parse(JSON.stringify(p.snap)); q("#ed-mode-snap").checked = true; }
      q("#ed-out").textContent = ""; toast("「" + p.name + "」を読み込みました"); paint();
    }
    app._ed = E; app._edPaint = paint;
    paint();
  }
  function edShare(b64) {
    const out = $("ed-out"); if (!out) return;
    const url = dupPubUrl("study", b64);
    dupShareBox(out, url);
    const cb = document.createElement("button"); cb.type = "button"; cb.className = "btn small"; cb.textContent = "URLをコピー"; cb.onclick = () => dupCopy(url, "URL をコピーしました"); out.appendChild(cb);
  }
  function edPlayFull(base) {
    if (vaRootFull(base.initialHands, base.goshiHolders)) return;
    closeModal();
    const rec = {gameNo: 1, parent: base.parent, initialHands: base.initialHands, scoresBefore: base.scoresBefore, moves: [], target: base.target, ...(base.goshiHolders.length ? {goshiHolders: base.goshiHolders} : {}), practice: true, custom: true};
    enterFromSetupScreen();
    startPractice(rec, 0, {custom: true, judged: true}, "自作の配り");
  } Object.assign(app._study, {stResultText, stParText, stSnapOf, stToEditor, snCheck, snBuryFill, snState, snSolve, snPar, snEncodeBytes, snEncode, snDecodeRest, edRandomFill, edOpen, edPlayFull, SN_BADGE});
  return {edOpen, rbCancel, rcPaint, studyEnd, studyLoadShared, studyRender, studyStart};
};
