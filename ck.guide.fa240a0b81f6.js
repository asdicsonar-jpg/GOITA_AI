self.GOITA_CK_guide = $ck => {
  const {$, DATA_STORAGE, QS_SCENE_ORDER, TIER_LABEL, TUT, TUT_AUTO_MIN_PACE, TWO_COL_MQ, actionbar, announce, app, applyAndLog, applyCfgSideEffects, cancelAppTimer, clearPendingSelection, closeReview, firstCfgKeep, haptic, hideThinking, homeFocus, homeTab, humanTurn, initMatchResumeUI, keikoEvalGradAsync, keikoEvalWeakAsync, kirikoRelease, linkifyGlossary, log, mixDrillAdvance, modeBanner, opTap, openTutorialMap, openUshitsuInfo, qsIsKey, qsMerge, qsNormalize, qsProgress, rebuildState, renderAll, renderHandTray, renderKeikoPanel, renderScores, restoreSeatSwap, seatDisp, setMyTurn, settleDealing, setupFormKeep, step, syncSetupFormFromCfg, tapWord, toast, tutLoad, tutNextKey, tutPct, tutSave, undoClone, undoReset, updateTutorialPanel} = $ck;
  const TUT_GUIDE = {"jo": {"learn": "盤の見方と、「攻め・受け・なし」の基本の流れ。", "keep": "同じ駒を持っていれば受け、無ければ「なし」。受けた人が次に攻める。手駒8枚を先に打ち切ると上がり。", "quiz": {"q": "攻められたとき、同じ駒を持っていなかったら、どうなりますか。", "c": ["「なし」になる", "手駒をもう1枚出して攻め返す", "相手の駒を1枚もらう"], "a": 0, "why": "同じ駒を持っていれば「受け」、無ければ「なし」です。"}}, "uke": {"learn": "攻めてきた駒を、同じ駒で受けること。", "keep": "受けは、攻めと同じ駒で。受けた人が次の手番になる。", "quiz": {"q": "一の巻で学んだ、受けの基本はどれですか。", "c": ["攻めより点の低い駒で受ける", "攻めと同じ駒で受ける", "攻めより強い駒で受ける"], "a": 1, "why": "攻めと同じ駒で受けるのが基本です。受けた人が次の手番になります。"}}, "fuse": {"learn": "親が、駒を1枚伏せてから攻める流れ。", "keep": "伏せは、要らない駒を1枚、裏向きに出すこと。中身は相手に見えない。", "quiz": {"q": "親が最初の手番で、まずすることはどれですか。", "c": ["「なし」と言う", "駒を2枚続けて攻める", "駒を1枚伏せる"], "a": 2, "why": "親はまず駒を1枚伏せてから攻めます。"}}, "ou": {"learn": "王で切るとき・王で攻めるときの決まり。", "keep": "王は香・し以外なら受けられる。王で攻められるのは、王を2枚持つときか、場に王が出ているときだけ。最後の1枚で上がるときは別。", "quiz": {"q": "王でも受けられない駒はどれですか。", "c": ["香と、し", "金と銀", "飛と角"], "a": 0, "why": "香と、しは同じ駒でしか受けられない“切れない駒”です。"}}, "ten": {"learn": "駒の点数と、上がったときに入る点。", "keep": "王50・飛角40・金銀30・馬香20・し10。最後に攻めた駒の点が入る。同じ駒2枚で上がると2倍。", "quiz": {"q": "残りが「金」と「馬」の2枚で、あなたの番です。点を高くして上がるには。", "c": ["どちらでも同じ点", "馬を伏せて、金で上がる", "金を伏せて、馬で上がる"], "a": 1, "why": "最後に攻めた駒の点が入ります。金は30点、馬は20点です。"}}, "goshi": {"learn": "五しが1人のとき、続行か配り直しかを相方が決めること。", "keep": "五しが1人なら、決めるのは相方。同じ組で五し・五しなら即勝利。", "quiz": {"q": "五しが1人だけいました。続行か配り直しかを決めるのは誰ですか。", "c": ["五しを持っている本人", "五しを持っている人の相方", "親"], "a": 1, "why": "五しを持っている人の相方が、自分の手駒を見て判断します。"}}, "yaku": {"learn": "配りで「し」が6枚以上あるときの点、手役。", "keep": "し6枚は残り2枚の点。違う駒なら高い方、同じ駒なら2倍。し7枚は残り1枚の2倍。", "quiz": {"q": "配りが、し6枚と「金」「馬」。手役の点はいくつですか。", "c": ["30点", "20点", "50点"], "a": 0, "why": "違う駒なら高い方の点です。金は30点です。"}}, "kakari": {"learn": "相方の1巡目の攻めに、同じ駒で応える定石。", "keep": "4枚ある駒、金・銀・馬・香で相方が攻めたら、自分も同じ駒で攻め返す。", "quiz": {"q": "かかり応えが成り立つ駒はどれですか。", "c": ["王・し", "金・銀・馬・香", "角・飛"], "a": 1, "why": "4枚ある駒、金・銀・馬・香だけです。"}}, "barabara": {"learn": "2枚持ちの無い手であることを、相方に伝える打ち方。", "keep": "2枚持ちが無い手は、1巡目に大駒（角か飛）か、しを打つ。1枚しかない金銀馬香は打たない。", "quiz": {"q": "金・銀・馬・香が1枚ずつの手です。1巡目に攻めるとよい駒はどれですか。", "c": ["金", "香", "角"], "a": 2, "why": "大駒（角か飛）か、しを打つのが2枚持ち無しの合図です。1枚しかない金銀馬香を打つと、相方がかかり応えと読み違えます。"}}, "ukenai": {"learn": "相方の攻めを受けない理由。", "keep": "相方の攻めは原則受けない。受けると手番と駒を失い、温存した敵を助ける。", "quiz": {"q": "相方が銀で攻めました。あなたも銀を持っています。原則はどうしますか。", "c": ["受けずに「なし」", "銀で受ける", "王で切る"], "a": 0, "why": "相方の攻めは原則受けません。受けると手番と駒を失い、敵を助けます。"}}, "ukenai2": {"learn": "受けてよい例外の1つ目、受けて確実に上がれるとき。", "keep": "受けて自分が確実に上がり切れるなら、相方の攻めを受けて手番を取ってよい。", "quiz": {"q": "相方の攻めを受けてよいのは、どんなときですか。", "c": ["自分の手が弱いとき", "受けて自分が確実に上がれるとき", "受けられる駒を持っているときは、いつでも"], "a": 1, "why": "例外の1つ目は、受けて自分が確実に上がり切れるときです。"}}, "ukenai3": {"learn": "受けてよい例外の2つ目、敵の上がりを止めるとき。", "keep": "駒を数えて敵の上がりが読めたら、相方の攻めを受けて止め、敵の持たない駒で攻め返す。", "quiz": {"q": "例外の2つ目で、相方の攻めを受けた後に攻める駒はどれですか。", "c": ["一番点の低い駒", "相方が攻めたのと同じ駒", "敵が持っていない駒"], "a": 2, "why": "敵が受けられない駒で攻め返して、主導権を取り戻します。"}}, "kyo": {"learn": "香を温存する理由と、香の合図。", "keep": "香が1枚なら、むやみに出さず持っておく。2枚以上あれば序盤に香で攻めて相方に伝える。", "quiz": {"q": "香を1枚だけ持っているときは、どうしますか。", "c": ["むやみに出さず持っておく", "最初の攻めに使う", "すぐに伏せる"], "a": 0, "why": "香は4枚しかなく、王でも受けられない駒です。1枚なら温存が基本です。"}}};
  const QS_FIXTURES = {"schemaVersion":1,"baseVersion":"v220.4","baseSha256":"aa98eeac7816b65f03b49bc9a6a1ba2294ecf5b75c84a33ca9dc40029e0bfe52","scenes":[{"id":"receive-attack","sourceDeal":"TUT_DEAL","parent":"E","hands":{"E":["角","香","銀","馬","金","飛","し","し"],"S":["角","飛","金","銀","馬","香","し","し"],"N":["王","金","銀","馬","香","し","し","し"],"W":["王","金","銀","馬","香","し","し","し"]},"preScript":[{"seat":"E","type":"bury","koma":"香"},{"seat":"E","type":"attack","koma":"角"},{"seat":"N","type":"pass"},{"seat":"W","type":"pass"}],"startExpected":{"actor":"S","phase":"respond","pendingAttack":"角","humanHandCount":8},"actions":[{"seat":"S","type":"receive","koma":"角","expected":{"actor":"S","phase":"attack","pendingAttack":null,"humanHandCount":7}},{"seat":"S","type":"attack","koma":"金","expected":{"actor":"E","phase":"respond","pendingAttack":"金","humanHandCount":6}}]},{"id":"pass","sourceDeal":"TUT_DEAL4","parent":"E","hands":{"S":["金","馬","香","香","し","し","銀","銀"],"E":["王","飛","金","馬","し","し","し","し"],"N":["王","飛","金","馬","香","し","し","し"],"W":["角","角","金","銀","銀","馬","香","し"]},"preScript":[{"seat":"E","type":"bury","koma":"し"},{"seat":"E","type":"attack","koma":"飛"},{"seat":"N","type":"pass"},{"seat":"W","type":"pass"}],"startExpected":{"actor":"S","phase":"respond","pendingAttack":"飛","humanHandCount":8,"legalReceives":[]},"actions":[{"seat":"S","type":"pass","expected":{"actor":"E","phase":"bury","pendingAttack":null,"humanHandCount":8}}]},{"id":"bury-finish","sourceDeal":"TUT_DEAL4","parent":"S","hands":{"S":["金","馬","香","香","し","し","銀","銀"],"E":["王","飛","金","馬","し","し","し","し"],"N":["王","飛","金","馬","香","し","し","し"],"W":["角","角","金","銀","銀","馬","香","し"]},"preScript":[{"seat":"S","type":"bury","koma":"し"},{"seat":"S","type":"attack","koma":"香"},{"seat":"E","type":"pass"},{"seat":"N","type":"pass"},{"seat":"W","type":"pass"},{"seat":"S","type":"bury","koma":"し"},{"seat":"S","type":"attack","koma":"香"},{"seat":"E","type":"pass"},{"seat":"N","type":"pass"},{"seat":"W","type":"pass"},{"seat":"S","type":"bury","koma":"銀"},{"seat":"S","type":"attack","koma":"銀"},{"seat":"E","type":"pass"},{"seat":"N","type":"pass"},{"seat":"W","type":"pass"}],"startExpected":{"actor":"S","phase":"bury","pendingAttack":null,"humanHandCount":2,"humanHand":["金","馬"]},"actions":[{"seat":"S","type":"bury","koma":"馬","expected":{"actor":"S","phase":"attack","pendingAttack":null,"humanHandCount":1}},{"seat":"S","type":"attack","koma":"金","expected":{"actor":"S","phase":"over","humanHandCount":0,"gameOver":{"winner":"S","pts":30,"dbl":false,"koma":"金"}}}]}]};
  const QS_FIRST_STEP = {"receive-attack": "Q1", "pass": "Q3", "bury-finish": "Q4"};
  const QS_STEPS = {
    Q1: {scene: "receive-attack", act: 0, next: "Q2"},
    Q2: {scene: "receive-attack", act: 1, next: "R1"},
    Q3: {scene: "pass", act: 0, next: "R2"},
    Q4: {scene: "bury-finish", act: 0, next: "Q5"},
    Q5: {scene: "bury-finish", act: 1, next: "DONE"},
  };
  const QS_TEXT = {
    Q1: {head: "1/3 受けて攻める", notes: ["手前があなた、向かいが相方。左右は相手です。", "この入門は1タップで操作"],
      body: "相手が「角」で攻め、ほかの2人は「なし」で通しました。同じ「角」を押して受けましょう。"},
    Q2: {head: "1/3 受けて攻める", prev: "角で受けました。", body: "受けると、続けて自分が攻めます。この練習では「金」を押して出しましょう。"},
    R1: {head: "1/3 受けて攻める", body: "受けて、攻めることができました。手駒が8枚から6枚になりました。"},
    Q3: {head: "2/3 なしで通す", notes: ["別の練習場面へ移りました。"], body: "相手の「飛」を受けられる駒がありません。「なし」を押しましょう。"},
    R2: {head: "2/3 なしで通す", body: "「なし」で通しました。誰も受けなかったので、攻めた相手がもう一度、伏せてから攻めます。",
      extra: "受けられる駒があっても「なし」を選べます。"},
    Q4: {head: "3/3 伏せて上がる", notes: ["終盤の練習場面へ移りました。残り2枚です。"],
      body: "あなたの「銀」を誰も受けず、手番が戻りました。まず「馬」を押して、裏向きに伏せましょう。"},
    Q5: {head: "3/3 伏せて上がる", prev: "馬を裏向きに伏せました。", body: "残った「金」を押して攻めましょう。手駒を使い切れば上がりです。"},
    DONE: {head: "入門修了", body: "金で上がり、あなたのチームに30点入りました。受け・攻め・なし・伏せを体験できました。",
      extra: "通常の対局は、先に150点に届いたチームの勝ちです。親は最初に、伏せてから攻めます。次の練習の1局は、成績に入りません。",
      more: "王や特別ルールは、詳しいガイドで学べます。"},
  };
  const QS_STORAGE_NOTE = "この端末では進捗を保存できません。このまま体験できます";
  const QS_TAP_NOTE = "この入門は1タップで操作";
  const QS_PHASE_OF = {bury: "bury", attack: "attack", receive: "respond", pass: "respond"};
  const QS_SEAT_STEPS = {Q1: "card-n"};
  const QS_OPNO = {Q1: 1, Q2: 2, Q3: 3, Q4: 4, Q5: 5}, QS_OPDONE = {R1: 2, R2: 3, DONE: 5};
  function qsOpLabel(id) { return QS_OPNO[id] ? `操作 ${QS_OPNO[id]}/5` : QS_OPDONE[id] != null ? `${QS_OPDONE[id]}/5 操作済み` : ""; }
  const QS_BAR_MAX_RATIO = 0.2;
  const QS_VERB = {bury: "伏せる", attack: "攻める", receive: "受ける"};
  var _qsSeq = 0;
  var _qsPendingStorageNotice = false;
  var _qsStorageAnnounced = false;
  var _qsBarWired = false;
  var _qsLastDown = null;
  var _qsSpaceDownTarget = null;
  function qsAnnounce(text) {
    const el = $("qs-live"); if (!el || !text) return;
    el.textContent = "";
    const put = () => { el.textContent = text; };
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(put); else setTimeout(put, 0);
  }
  function qsDescribe(target, ids) {
    if (!target || typeof target.setAttribute !== "function") return;
    const use = ids.filter(id => { const e = $(id); return e && !e.hidden && (e.textContent || "").trim() !== ""; });
    if (use.length) target.setAttribute("aria-describedby", use.join(" ")); else target.removeAttribute("aria-describedby");
  }
  function qsMain() { return !!(app.tutorial && app.tutorial.key === "quickstart"); }
  function qsScene(id) { return QS_FIXTURES.scenes.find(s => s.id === id) || null; }
  function qsNotes(t, id) {
    const notes = ((QS_TEXT[id] || {}).notes || []).slice();
    if (t && id === t.entryStep && notes.indexOf(QS_TAP_NOTE) < 0) notes.push(QS_TAP_NOTE);
    return notes;
  }
  function qsWriteProgress(p) {
    const ok = DATA_STORAGE.setItem("goita_tutorial_progress", JSON.stringify(p));
    if (!ok) { $ck._qsSaveFailed++; qsStorageNotice(); }
    return ok;
  }
  function patchQuickStartProgress(patch) {
    const p = tutLoad();
    const cur = qsMerge(qsNormalize(p.quickStart), $ck._qsSaveFailed ? $ck._qsMem : null);
    const next = qsNormalize(Object.assign({}, cur, patch));
    next.completed = !!(cur.completed || next.completed);
    next.practiceCompleted = !!(cur.practiceCompleted || next.practiceCompleted);
    if (next.completed) next.checkpoint = null;
    p.quickStart = next;
    $ck._qsMem = Object.assign({}, next);
    return qsWriteProgress(p);
  }
  function qsStorageNotice() {
    if ($ck._qsStorageNoticeShown) return;
    $ck._qsStorageNoticeShown = true;
    if (qsMain()) { _qsPendingStorageNotice = true; qsShowStorageNotice(); }
    else { try { toast(QS_STORAGE_NOTE); } catch (e) {} qsAnnounce(QS_STORAGE_NOTE); }
  }
  function qsShowStorageNotice() {
    const el = $("qsi-storage"); if (!el) return;
    el.hidden = false; el.textContent = QS_STORAGE_NOTE;
  }
  function qsCanStart(fromCourse) {
    const setup = $("setup-screen"), ms = $("main-screen");
    
    if (!fromCourse && (!setup || setup.style.display === "none" || (ms && ms.classList.contains("show")))) return false;
    if (app.drill || app.review || (app.research && app.research.active)) return false;
    return true;
  }
  function qsCleanupLeftovers() {
    if (($ck._tutBackup && $ck._tutBackup.kind === "qs") || (app.tutorial && qsIsKey(app.tutorial.key))) exitQuickStart({silent: true});
    else if (app.tutorial || $ck._tutBackup) exitTutorial(true);
  }
  function qsTempCfg(key) {
    const c = app.cfg, practice = key === "quickpractice";
    c.opMode = "tap"; c.autoPass = false; c.hints = true;
    c.advice = practice; c.assistHi = practice;
    c.reading = false; c.cand = false; c.counts = false; c.missGuard = false; c.readHint = false; c.sighonest = false;
    c.livebar = false; c.passHist = false; c.countsHold = false; c.watchReveal = false; c.riverseq = false; c.autoWorstTour = false; c.explain = false;
    c.sigEcho = false; c.belief = "off"; c.pvPreview = false; c.undo = false;
  }
  function qsEnter(key) {
    undoReset(); firstCfgKeep(); setupFormKeep();   /* v250.52 GO */
    $ck._tutBackup = {kind: "qs", cfg: Object.assign({}, app.cfg), tiers: Object.assign({}, app.tiers), humanSeat: app.humanSeat,
      qs: {st: app.st, rec: app.rec, lastRec: app.lastRec, scores: app.scores, parent: app.parent, gameNo: app.gameNo, matchNo: app.matchNo,
        matchOver: app.matchOver, stopped: app.stopped, review: app.review, drill: app.drill, preDrill: app.preDrill, mixQueue: app._mixQueue,
        tutReveal: app.tutReveal, lastWin: app.lastWin, scAtStart: app._scAtStart, armedKoma: app.armedKoma, research: app.research,
        wasMyTurn: app._wasMyTurn, revealedGame: app._revealedGame, tutorial: app.tutorial},
      logHTML: $("log") ? $("log").innerHTML : null,
      overlayLive: $("tut-overlay") ? $("tut-overlay").getAttribute("aria-live") : null};
    app.cfg = Object.assign({}, app.cfg);
    qsTempCfg(key);
    app.humanSeat = "S";
    app.tiers = {S: "human", N: "naive", W: "naive", E: "naive"};
    app.drill = null; app.preDrill = null; app._mixQueue = null; app.review = null; app.tutReveal = false;
    app.stopped = false; app.matchOver = false; app.armedKoma = null; app._scAtStart = null;
    cancelAppTimer();
    try { hideThinking(); } catch (e) {}
    
    actionbar("");
    if ($("stamp")) $("stamp").classList.remove("show");
    if ($("wincut")) $("wincut").classList.remove("show", "out");
    if ($("log")) $("log").innerHTML = "";
    
    if (key === "quickpractice" && $("tut-overlay")) $("tut-overlay").setAttribute("aria-live", "off");
    applyCfgSideEffects();
    document.body.classList.add("tut", "tut-" + key);
    $("setup-screen").style.display = "none"; $("main-screen").classList.add("show"); $("handarea").classList.add("show");
    qsListen(true);
  }
  function startQuickStart(opts) {
    opts = opts || {};
    qsCleanupLeftovers();
    if (!qsCanStart(false)) return;
    app.daily = null;   
    qsWireBar();
    const q = qsProgress();
    const replay = q.completed;   
    const scene = (!opts.restart && !replay && q.checkpoint) ? q.checkpoint : QS_SCENE_ORDER[0];
    qsEnter("quickstart");
    app.tutorial = {key: "quickstart", sessionId: 0, sceneId: null, stepId: null, stage: "busy", awaiting: null,
      blockStep: true, inputLocked: true, renderedAt: 0, replay, noticed: false, entryStep: QS_FIRST_STEP[scene]};
    $("quickstart-bar").hidden = false; $("quickstart-instruction").hidden = false;
    loadQuickStartScene(scene, {delay: 0});
  }
  function qsLegalMove(st, mv) {
    if (!st || st.phase === "over" || st.actor !== mv.seat) return false;
    if (st.phase !== QS_PHASE_OF[mv.type]) return false;
    const hand = st.hands[mv.seat] || [];
    if (mv.type !== "pass" && !hand.includes(mv.koma)) return false;
    if (mv.type === "receive" && !G.legalReceives(hand, st.pendingAttack).includes(mv.koma)) return false;
    if (mv.type === "attack" && !G.legalAttacks(hand, st.history, mv.seat).includes(mv.koma)) return false;
    return true;
  }
  function qsSameGameOver(a, b) {
    if (!a || !b) return false;
    const ka = Object.keys(a).sort(), kb = Object.keys(b).sort();
    return ka.join() === kb.join() && ka.every(k => a[k] === b[k]);
  }
  function qsCheckState(st, exp, go) {
    if (!exp) return true;
    for (const k of ["actor", "phase", "pendingAttack"]) if (Object.prototype.hasOwnProperty.call(exp, k) && st[k] !== exp[k]) return false;
    if (st.hands.S.length !== exp.humanHandCount) return false;
    if (exp.humanHand && JSON.stringify(st.hands.S) !== JSON.stringify(exp.humanHand)) return false;
    if (exp.legalReceives && JSON.stringify(G.legalReceives(st.hands.S, st.pendingAttack)) !== JSON.stringify(exp.legalReceives)) return false;
    if (exp.gameOver) return qsSameGameOver(go, exp.gameOver);
    return go === undefined || go === null;
  }
  function loadQuickStartScene(sceneId, opts) {
    const t = app.tutorial; if (!t || t.key !== "quickstart") return;
    qsClearTimers();
    const sc = qsScene(sceneId);
    if (!sc) { qsAbort("場面が見つかりません: " + sceneId); return; }
    const init = {N: sc.hands.N.slice(), W: sc.hands.W.slice(), S: sc.hands.S.slice(), E: sc.hands.E.slice()};
    const st = G.newGameState({N: init.N.slice(), W: init.W.slice(), S: init.S.slice(), E: init.E.slice()}, sc.parent);
    st.matchScores = {NS: 0, EW: 0};
    st.matchTarget = app.cfg.target;
    const rec = {gameNo: 1, parent: sc.parent, initialHands: init, scoresBefore: {NS: 0, EW: 0}, moves: [], practice: true};
    
    for (const mv of sc.preScript) {
      if (!qsLegalMove(st, mv)) { $ck._qsDiag.fixtureFails++; qsAbort("準備手が合法でない: " + sceneId + " " + JSON.stringify(mv)); return; }
      const ev = G.advance(st, {type: mv.type, koma: mv.koma || null});
      if (ev && ev.gameOver) { $ck._qsDiag.fixtureFails++; qsAbort("準備手で終局: " + sceneId); return; }
      rec.moves.push({seat: mv.seat, action: {type: mv.type, koma: mv.koma || null}, src: "qs-script", why: null, thinkMs: 0, human: mv.seat === app.humanSeat});
    }
    if (!qsCheckState(st, sc.startExpected, undefined)) { $ck._qsDiag.fixtureFails++; qsAbort("場面の初めの状態が違う: " + sceneId); return; }
    app.st = st; app.rec = rec;
    app.scores = {NS: 0, EW: 0}; app.parent = sc.parent; app.gameNo = 1; app.matchNo = 1; app.lastWin = null; app.matchOver = false;
    app._dealAnimPending = false;
    t.sceneId = sceneId;
    t.sessionId = ++_qsSeq;
    if (!t.replay) patchQuickStartProgress({checkpoint: sceneId});   
    qsGoStep(QS_FIRST_STEP[sceneId], opts && opts.delay != null ? opts.delay : 350);
  }
  function qsExpect(stepId) {
    const s = QS_STEPS[stepId]; if (!s) return null;
    const a = qsScene(s.scene).actions[s.act];
    return {type: a.type, koma: a.koma || null, expected: a.expected};
  }
  function qsGoStep(stepId, delay) {
    const t = app.tutorial; if (!t || t.key !== "quickstart") return;
    qsClearTimers();
    t.stepId = stepId;
    t.stage = QS_STEPS[stepId] ? "await" : "result";
    t.inputLocked = true;
    t.noticed = false;
    const ex = qsExpect(stepId);
    t.awaiting = ex ? {type: ex.type, koma: ex.koma} : null;
    renderAll();
    qsRenderStep();
    t.renderedAt = performance.now();
    if (delay > 0) qsLater(qsEnableInput, delay); else qsEnableInput();
  }
  function qsRenderStep() {
    const t = app.tutorial; if (!t || t.key !== "quickstart") return;
    const id = t.stepId, tx = QS_TEXT[id] || {};
    
    $("qsb-step").textContent = [tx.head || "", qsOpLabel(id)].filter(Boolean).join("　");   /* v250.34 XQ */
    $("qsb-retry").hidden = id === "DONE" || id === "R1";   
    qsFitBar();
    
    $("qsi-head").textContent = tx.head || "";
    $("qsi-note").textContent = qsNotes(t, id).join("　");
    $("qsi-prev").textContent = tx.prev || "";
    $("qsi-body").textContent = tx.body || "";
    $("qsi-extra").textContent = [tx.extra || "", tx.more || ""].filter(Boolean).join("　");
    $("qsi-notice").textContent = "";
    const st = $("qsi-storage"); if (st) st.hidden = !_qsPendingStorageNotice;
    const btns = $("qsi-btns"); btns.innerHTML = "";
    const addBtn = (label, cls, fn, id2) => {
      const b = document.createElement("button"); b.type = "button"; b.className = cls; b.textContent = label; if (id2) b.id = id2;
      b.addEventListener("click", () => { const c = app.tutorial; if (!c || c.key !== "quickstart" || c.inputLocked || c.stepId !== id) return; c.inputLocked = true; fn(); });
      btns.appendChild(b); return b;
    };
    $("hand").classList.remove("norecv");
    if (QS_STEPS[id]) {
      const ex = qsExpect(id);
      setMyTurn(true);
      $("hand-hint").textContent = "";
      if (ex.type === "pass") {
        renderHandTray(null);
        $("hand").classList.add("norecv");
        actionbar("", [{label: "なし", primary: true, fn: () => quickStartTryAction({type: "pass", koma: null})}]);
      } else {
        renderHandTray("pick", k => k === ex.koma);
        actionbar("");
        document.querySelectorAll("#hand .koma[role=button]").forEach(el => {
          const slot = el.parentElement;
          if (slot && slot.classList.contains("koma-slot")) {
            slot.classList.add("qs-target");
            const lb = document.createElement("span"); lb.className = "qs-tlabel"; lb.setAttribute("aria-hidden", "true"); lb.textContent = QS_VERB[ex.type];
            slot.appendChild(lb);
          }
        });
      }
      
      document.querySelectorAll("#hand .koma:not([role=button])").forEach(el => {
        const k = el.textContent;
        el.addEventListener("click", () => quickStartTryAction({type: ex.type === "pass" ? "receive" : ex.type, koma: k}));
      });
      /* v250.34 XQ: お手本。押すと今の正解の操作を 1 回だけ進める。onHandTap へは回さない。鍵の押しっぱなしでは続けて動かさない */
      { const demo = document.createElement("button"); demo.type = "button"; demo.className = "btn small ghost qs-demo"; demo.id = "qsi-demo";
        demo.textContent = "お手本を実行"; demo.title = "押すと、正解の操作を1回進めます"; demo.setAttribute("aria-description", "押すと、正解の操作を1回進めます");
        demo.addEventListener("keydown", ev => { if (ev.repeat) ev.preventDefault(); });
        demo.addEventListener("click", () => {
          const c = app.tutorial; if (!c || c.key !== "quickstart" || c.inputLocked || c.stage !== "await" || c.stepId !== id) return;
          const e2 = qsExpect(id); if (!e2) return;
          quickStartTryAction({type: e2.type, koma: e2.type === "pass" ? null : e2.koma});
        });
        btns.appendChild(demo); }
    } else {
      setMyTurn(false);
      renderHandTray(null);
      actionbar("");
      if (id === "R1") {
        addBtn("次の練習へ", "btn primary", () => qsNextScene("pass"), "qsi-primary");
        addBtn("この場面をやり直す", "btn", () => qsRetry());
      } else if (id === "R2") {
        addBtn("最後の練習へ", "btn primary", () => qsNextScene("bury-finish"), "qsi-primary");
      } else if (id === "DONE") {
        addBtn("助言つきで1局練習する", "btn primary", () => { exitQuickStart({silent: true}); startQuickPractice({fromCourse: true}); }, "qsi-primary").title = "成績には入りません";
        addBtn("ホームに戻る", "btn", () => exitQuickStart({dest: "home"}));
        addBtn("ルールを詳しく学ぶ", "btn ghost qsi-link", () => exitQuickStart({openGuide: true}));
      }
    }
    qsAfterRender();
  }
  function qsAfterRender() {
    if (!app.tutorial || app.tutorial.key !== "quickstart") return;
    const t = app.tutorial;
    document.querySelectorAll("#board .qs-atk").forEach(el => el.classList.remove("qs-atk"));
    document.querySelectorAll("#board .qs-atk-label").forEach(el => el.remove());
    if (t.stage !== "await" || !app.st || app.st.phase !== "respond") return;
    const now = document.querySelector("#board .fkoma.now");
    const pos = now && now.parentElement;
    if (pos && pos.classList.contains("fkoma-pos")) {
      pos.classList.add("qs-atk");
      const lb = document.createElement("span"); lb.className = "qs-atk-label"; lb.setAttribute("aria-hidden", "true"); lb.textContent = "相手の攻め";
      pos.appendChild(lb);
    }
  }
  function qsEnableInput() {
    const t = app.tutorial; if (!t || t.key !== "quickstart") return;
    t.inputLocked = false;
    app.turnT0 = performance.now();
    let target = null;
    if (QS_STEPS[t.stepId]) {
      const ex = qsExpect(t.stepId);
      target = ex.type === "pass" ? document.querySelector("#actionbar .btn")
        : document.querySelector("#hand .koma[role=button]:not(.dis)");
    } else target = $("qsi-primary");
    
    
    
    const storageFirst = !!target && _qsPendingStorageNotice && !_qsStorageAnnounced;   
    if (storageFirst) _qsStorageAnnounced = true;
    const parts = QS_STEPS[t.stepId] ? ["qsi-prev", "qsi-note", "qsi-body"] : ["qsi-body", "qsi-extra"];
    qsDescribe(target, storageFirst ? ["qsi-storage", ...parts] : parts);
    if (!target) qsAnnounce(parts.map(id => $(id)).filter(e => e && !e.hidden && (e.textContent || "").trim() !== "").map(e => e.textContent.trim()).join(" "));   
    if (target) { try { target.focus({preventScroll: true}); } catch (e) { try { target.focus(); } catch (e2) {} } }
    const reduce = !!(app.cfg && app.cfg.reduceMotion) || (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches);
    
    const keepEl = QS_SEAT_STEPS[t.stepId] ? $(QS_SEAT_STEPS[t.stepId]) : null;
    try { qsScrollIntoPlace(target, reduce, keepEl); } catch (e) {}
  }
  function qsSetUnstick(target, keepEl) {
    const barEl = $("quickstart-bar");
    if (barEl) barEl.classList.remove("qsb-unstick");
    if (keepEl && target && barEl && !barEl.hidden) {
      const fits = () => {
        const vh0 = window.innerHeight || document.documentElement.clientHeight;
        const sticky = getComputedStyle(barEl).position === "sticky";
        const ti = sticky ? barEl.getBoundingClientRect().height : 0;
        const r = target.getBoundingClientRect(); let bot = r.bottom;
        const slot = target.closest ? target.closest(".koma-slot") : null, lb = slot && slot.querySelector(".qs-tlabel");
        if (lb) bot = Math.max(bot, lb.getBoundingClientRect().bottom);
        const k = keepEl.getBoundingClientRect();
        return (bot + 8) - (k.top - 8 - ti) <= vh0;   
      };
      if (!fits()) {
        barEl.classList.add("qsb-unstick");
        if (!fits()) barEl.classList.remove("qsb-unstick");
      }
    }
  }
  function qsScrollIntoPlace(target, reduce, keepEl) {
    if (typeof window === "undefined" || typeof window.scrollTo !== "function") return;
    qsSetUnstick(target, keepEl);
    const vh = window.innerHeight || document.documentElement.clientHeight;
    const y0 = window.scrollY || window.pageYOffset || 0;
    const ins = $("quickstart-instruction"), bar = $("quickstart-bar"), ab = $("actionbar");
    const topInset = (bar && !bar.hidden && getComputedStyle(bar).position === "sticky") ? bar.getBoundingClientRect().height : 0;
    let botInset = 0;
    if (ab && target && !ab.contains(target)) { const cs = getComputedStyle(ab); if (cs.position === "sticky" && cs.display !== "none") botInset = ab.getBoundingClientRect().height; }
    const M = 8;
    let lo = -Infinity, hi = Infinity;
    
    
    const abSticky = !!(ab && target && ab.contains(target) && getComputedStyle(ab).position === "sticky");
    if (abSticky && ins && !ins.hidden) {
      const ir = ins.getBoundingClientRect(), abH = ab.getBoundingClientRect().height;
      const lo2 = y0 + ir.bottom + M + abH - vh, hi2 = y0 + ir.top - M - topInset;
      const y2 = lo2 <= hi2 ? Math.min(Math.max(y0, lo2), hi2) : hi2;
      if (isFinite(y2) && Math.abs(y2 - y0) >= 1) window.scrollTo({top: Math.max(0, y2), behavior: reduce ? "auto" : "smooth"});
      return;
    }
    if (target) {
      const r = target.getBoundingClientRect(); let bot = r.bottom;
      const slot = target.closest ? target.closest(".koma-slot") : null, lb = slot && slot.querySelector(".qs-tlabel");
      if (lb) bot = Math.max(bot, lb.getBoundingClientRect().bottom);
      lo = y0 + bot + M + botInset - vh;          
      hi = y0 + r.top - M - topInset;             
    }
    
    if (keepEl && target) {
      const hiK = Math.min(hi, y0 + keepEl.getBoundingClientRect().top - M - topInset);
      if (lo <= hiK) hi = hiK;
    }
    let y;
    if (ins && !ins.hidden) {
      const hiIns = Math.min(hi, y0 + ins.getBoundingClientRect().top - M - topInset);   
      if (lo <= hiIns) y = Math.min(Math.max(y0, lo), hiIns);                             
      else y = (lo === -Infinity) ? hiIns : lo;                                            
    } else y = Math.min(Math.max(y0, lo), hi);
    if (!isFinite(y) || Math.abs(y - y0) < 1) return;
    window.scrollTo({top: Math.max(0, y), behavior: reduce ? "auto" : "smooth"});
  }
  function qsNotice(t) {
    const ex = qsExpect(t.stepId); if (!ex) return;
    const msg = ex.type === "pass" ? "この練習では「なし」を押してみましょう"
      : ex.type === "receive" ? `この練習では「${ex.koma}」で受けてみましょう`
      : ex.type === "attack" ? `この練習では「${ex.koma}」で攻めてみましょう`
      : `この練習では「${ex.koma}」を伏せてみましょう`;   
    const el = $("qsi-notice"); if (el) el.textContent = msg;
    $ck._qsDiag.notices++;
    if (!t.noticed) { t.noticed = true; qsAnnounce(msg); }   
  }
  function quickStartTryAction(action) {
    const t = app.tutorial;
    if (!t || t.key !== "quickstart") return false;
    if (t.inputLocked || t.stage !== "await") return true;
    const ex = qsExpect(t.stepId); if (!ex) return true;
    const st = app.st;
    if (!st || st.phase === "over" || st.actor !== "S" || st.phase !== QS_PHASE_OF[ex.type]) { qsNotice(t); return true; }
    if (action.type !== ex.type || (action.koma || null) !== ex.koma) { qsNotice(t); return true; }
    if (!qsLegalMove(st, {seat: "S", type: action.type, koma: action.koma || null})) { qsNotice(t); return true; }
    t.inputLocked = true; t.stage = "busy"; t.awaiting = null;
    clearPendingSelection(); renderHandTray(null); actionbar("");
    if (action.type !== "pass") haptic(action.type === "bury" ? "bury" : action.type === "attack" ? "attack" : "receive");   
    const ms = Math.round(performance.now() - app.turnT0);
    const res = applyAndLog({type: action.type, koma: action.koma || null}, ms);
    if (!qsCheckState(app.st, ex.expected, res && res.gameOver)) { $ck._qsDiag.fixtureFails++; qsAbort("着手の後の状態が違う: " + t.stepId); return true; }
    renderAll();
    if (res && res.gameOver) { finishQuickStart(res.gameOver); return true; }
    const next = QS_STEPS[t.stepId].next;
    if (next === "R1") { if (!t.replay) patchQuickStartProgress({checkpoint: "pass"}); }
    else if (next === "R2") { if (!t.replay) patchQuickStartProgress({checkpoint: "bury-finish"}); }
    qsGoStep(next, 350);
    return true;
  }
  function qsNextScene(sceneId) { loadQuickStartScene(sceneId, {delay: 350}); }
  function qsRetry() {
    const t = app.tutorial; if (!t || t.key !== "quickstart" || !t.sceneId) return;
    loadQuickStartScene(t.sceneId, {delay: 350});
  }
  function finishQuickStart(go) {
    const t = app.tutorial; if (!t || t.key !== "quickstart") return;
    const exp = qsScene("bury-finish").actions[1].expected.gameOver;
    if (!qsSameGameOver(go, exp)) { $ck._qsDiag.fixtureFails++; qsAbort("終局の結果が違う"); return; }
    app.lastWin = go;
    app.scores = {NS: 30, EW: 0};   
    renderScores();
    if (!t.replay) patchQuickStartProgress({completed: true, checkpoint: null});
    qsGoStep("DONE", 350);
  }
  function qsAbort(msg) {
    $ck._qsDiag.aborts++;
    try { console.error("[quickstart] " + msg); } catch (e) {}
    const t = app.tutorial;
    if (t && t.key === "quickstart") {
      qsClearTimers();
      t.inputLocked = true; t.stage = "result"; t.stepId = "ABORT";
      if ($("qsb-retry")) $("qsb-retry").hidden = true;
      if ($("qsb-step")) $("qsb-step").textContent = "";   /* v250.34 XQ: 中断の時は進みを推し量らない */
      if ($("quickstart-bar")) $("quickstart-bar").classList.remove("qsb-unstick");   
      qsFitBar();   
      if ($("quickstart-instruction")) {
        $("qsi-head").textContent = "短い入門";
        $("qsi-note").textContent = ""; $("qsi-prev").textContent = ""; $("qsi-extra").textContent = ""; $("qsi-notice").textContent = "";
        $("qsi-body").textContent = "入門を始められませんでした。開始画面へ戻ってください。";
        const btns = $("qsi-btns"); btns.innerHTML = "";
        const b = document.createElement("button"); b.type = "button"; b.className = "btn primary"; b.textContent = "開始画面へ";
        b.onclick = () => exitQuickStart({}); btns.appendChild(b);
      }
      renderHandTray(null); actionbar("");
    }
  }
  function qsLater(fn, ms) {
    const t = app.tutorial; if (!t) return;
    const sid = t.sessionId, step = t.stepId;
    const id = setTimeout(() => {
      $ck._qsTimers.delete(id);
      const c = app.tutorial;
      if (!c || c.sessionId !== sid || c.stepId !== step) return;
      fn();
    }, ms);
    $ck._qsTimers.add(id);
  }
  function qsClearTimers() { $ck._qsTimers.forEach(id => clearTimeout(id)); $ck._qsTimers.clear(); }
  function qsBlock(e) { e.preventDefault(); e.stopImmediatePropagation(); }
  function qsOnKeyDown(e) {
    const t = app.tutorial; if (!t || !qsIsKey(t.key)) return;
    const k = e.key;
    if (k === "Enter" || k === " " || k === "Spacebar") {
      if (e.repeat && t.key === "quickstart") { $ck._qsDiag.blockedRepeats++; qsBlock(e); return; }
      if (k !== "Enter") _qsSpaceDownTarget = e.target;
    }
  }
  function qsOnKeyUp(e) {
    const t = app.tutorial; if (!t || t.key !== "quickstart") return;
    if ((e.key === " " || e.key === "Spacebar") && _qsSpaceDownTarget && _qsSpaceDownTarget !== e.target) { qsBlock(e); }
    if (e.key === " " || e.key === "Spacebar") _qsSpaceDownTarget = null;
  }
  function qsOnPointerDown(e) { _qsLastDown = {t: e.timeStamp, id: e.pointerId}; }
  function qsOnClick(e) {
    const t = app.tutorial; if (!t || !qsIsKey(t.key)) return;
    const el = e.target instanceof Element ? e.target : null;
    if (t.key === "quickstart") {
      
      const d = _qsLastDown;
      if (e.isTrusted && e.detail > 0 && d && d.t < t.renderedAt && (e.timeStamp - d.t) < 1000 &&
          (typeof e.pointerId !== "number" || e.pointerId < 0 || e.pointerId === d.id)) { $ck._qsDiag.blockedEarly++; qsBlock(e); return; }
      const ms = $("main-screen");
      if (el && ms && ms.classList.contains("show") && ms.contains(el) &&
          !el.closest("#hand, #actionbar, #quickstart-instruction, #quickstart-bar")) { $ck._qsDiag.blockedClicks++; qsBlock(e); return; }
    } else if (el && el.closest("#topbar-more, #btn-more")) { $ck._qsDiag.blockedClicks++; qsBlock(e); return; }
  }
  function qsListen(on) {
    if (on === $ck._qsListening) return;
    $ck._qsListening = on;
    const f = on ? "addEventListener" : "removeEventListener";
    document[f]("keydown", qsOnKeyDown, true);
    document[f]("keyup", qsOnKeyUp, true);
    document[f]("pointerdown", qsOnPointerDown, true);
    document[f]("click", qsOnClick, true);
    if (typeof window !== "undefined" && window[f]) window[f]("resize", qsOnResize);   
    if (!on) { _qsLastDown = null; _qsSpaceDownTarget = null; }
  }
  var _qsBarW = -1;
  function qsOnResize() {
    if (typeof window === "undefined" || window.innerWidth === _qsBarW) return;
    qsFitBar();
    
    const t = app.tutorial;
    if (t && t.key === "quickstart" && !t.inputLocked && QS_SEAT_STEPS[t.stepId]) {
      try { qsSetUnstick(document.querySelector("#hand .koma[role=button]:not(.dis)"), $(QS_SEAT_STEPS[t.stepId])); } catch (e) {}
    }
  }
  function qsFitBar() {
    const bar = $("quickstart-bar");
    if (!bar || typeof window === "undefined" || typeof bar.getBoundingClientRect !== "function") return;
    _qsBarW = window.innerWidth;
    bar.classList.remove("qsb-compact");
    if (!app.tutorial || app.tutorial.key !== "quickstart" || bar.hidden) return;
    const vh = window.innerHeight || document.documentElement.clientHeight;
    if (vh > 0 && bar.getBoundingClientRect().height > vh * QS_BAR_MAX_RATIO) bar.classList.add("qsb-compact");
  }
  function qsWireBar() {
    if (_qsBarWired) return;
    const r = $("qsb-retry"), x = $("qsb-exit");
    if (!r || !x) return;
    _qsBarWired = true;
    r.addEventListener("click", () => { const c = app.tutorial; if (!c || c.key !== "quickstart" || c.inputLocked || c.stepId === "DONE") return; c.inputLocked = true; qsRetry(); });
    x.addEventListener("click", () => { const c = app.tutorial; if (!c || c.key !== "quickstart") return; exitQuickStart({}); });
  }
  function exitQuickStart(opts) {
    opts = opts || {};
    const t = app.tutorial, b = $ck._tutBackup;
    if (t && qsIsKey(t.key)) { t.inputLocked = true; t.stage = "closed"; t.sessionId = -1; }    
    qsClearTimers(); cancelAppTimer();                                                           
    if (t && t.autoTimer) { clearTimeout(t.autoTimer); t.autoTimer = null; }
    try { clearPendingSelection(); } catch (e) {}                                                
    qsListen(false);                                                                             
    document.body.className = document.body.className.replace(/\btut(-[a-z]+)?\b/g, "").trim();
    $("tut-overlay").classList.remove("on");
    if ($("quickstart-bar")) { $("quickstart-bar").hidden = true; $("quickstart-bar").classList.remove("qsb-compact", "qsb-unstick"); }
    if ($("quickstart-instruction")) $("quickstart-instruction").hidden = true;
    actionbar(""); $("hand").classList.remove("norecv");
    try { hideThinking(); } catch (e) {}
    document.querySelectorAll("#board .qs-atk-label").forEach(el => el.remove());
    if (b && b.kind === "qs") {                                                                  
      app.cfg = b.cfg; app.tiers = b.tiers; app.humanSeat = b.humanSeat;
      const q = b.qs;
      app.st = q.st; app.rec = q.rec; app.lastRec = q.lastRec; app.scores = q.scores; app.parent = q.parent;
      app.gameNo = q.gameNo; app.matchNo = q.matchNo; app.matchOver = q.matchOver; app.stopped = q.stopped;
      app.review = q.review; app.drill = q.drill; app.preDrill = q.preDrill; app._mixQueue = q.mixQueue;
      app.tutReveal = q.tutReveal; app.lastWin = q.lastWin; app._scAtStart = q.scAtStart; app.armedKoma = q.armedKoma;
      app.research = q.research; app._wasMyTurn = q.wasMyTurn; app._revealedGame = q.revealedGame;
      if ($("log") && b.logHTML !== null && b.logHTML !== undefined) $("log").innerHTML = b.logHTML;
      const ov = $("tut-overlay");
      if (ov) { if (b.overlayLive === null || b.overlayLive === undefined) ov.removeAttribute("aria-live"); else ov.setAttribute("aria-live", b.overlayLive); }
    }
    $ck._tutBackup = null;
    app.tutorial = (b && b.kind === "qs") ? b.qs.tutorial : null;   
    _qsPendingStorageNotice = false;
    applyCfgSideEffects();                                                                        
    syncSetupFormFromCfg();                                                                       
    if (!opts.silent) {                                                                           
      if ($("setup-screen").style.display === "none") app._nav = (app._nav || 0) + 1;   /* v250.63 NV */
      $("main-screen").classList.remove("show"); $("setup-screen").style.display = "";
      updateTutorialPanel(); renderKeikoPanel(); keikoEvalWeakAsync(); keikoEvalGradAsync();
      if (opts.dest) {   /* v250.52 QP: 「遊ぶ」へ戻る口。home＝再開のカードが在ればそこ・無ければ開始、go＝対局の枠の見出し（自動では始めない） */
        homeTab("play", false); initMatchResumeUI(); const rp = $("resume-panel");
        homeFocus(opts.dest === "go" ? $("go-ttl") : rp && rp.style.display !== "none" ? $("resume-continue") : $("btn-start")); return;
      }
      const tp = $("tutorial-panel");                                                             
      if (tp && opts.openGuide) tp.open = true;
      homeTab("learn", false);   /* v249.37 HT: 短い入門の入口とガイドの枠は「学ぶ」のタブに在る */
      const target = opts.openGuide ? $("qs-guide-sub") : $("qs-entry-main");
      if (target) { try { target.focus({preventScroll: true}); target.scrollIntoView({block: "center"}); } catch (e) {} }
    }
  }
  function startQuickPractice(opts) {
    opts = opts || {};
    qsCleanupLeftovers();
    if (!qsCanStart(!!opts.fromCourse)) return;
    app.daily = null;   
    const sc = TUT.quickpractice;
    /* v250.37 QP: 配りと親は今回の練習の変わらない値として持つ（同じ配り＝その写しから）。別の配りは練習だけの乱数で作る（通常の対局の種・配りの数は使わない） */
    const qp = opts.ready || qpResolve(opts, sc);
    if (!qp) { toast("練習用の配りを作れませんでした。もう一度お試しください"); return; }
    qsEnter("quickpractice");
    app.tiers.W = app.tiers.E = qp.tier;   /* 相手の 2 席だけ（相方は初心者のまま） */
    app._qpCtx = qp;
    const sid = ++_qsSeq;
    const t = app.tutorial = {key: "quickpractice", sessionId: sid, idx: 0, awaiting: null, blockStep: true, free: true, recRef: null};
    const init = {N: qp.deal.N.slice(), W: qp.deal.W.slice(), S: qp.deal.S.slice(), E: qp.deal.E.slice()};
    app.st = G.newGameState({N: init.N.slice(), W: init.W.slice(), S: init.S.slice(), E: init.E.slice()}, qp.parent);
    app.st.matchScores = {NS: 0, EW: 0};
    app.st.matchTarget = app.cfg.target;
    app.rec = {gameNo: 1, parent: qp.parent, initialHands: init, scoresBefore: {NS: 0, EW: 0}, moves: [], practice: true};
    t.recRef = app.rec;
    app.scores = {NS: 0, EW: 0}; app.parent = qp.parent; app.gameNo = 1; app.matchNo = 1; app.lastWin = null;
    renderAll(); renderHandTray(null);
    $("tut-overlay").classList.add("on"); tutSpotlight(null);
    tutBubble(qp.kind === "fixed" ? sc.intro : (qp.kind === "same" ? "同じ配りでもう一度練習します。" : "別の配り（練習用・手役なし）で練習します。") + "相手の 2 人は" + (TIER_LABEL[qp.tier] || qp.tier) + "、相方は" + TIER_LABEL.naive + "です。", [{label: "練習をはじめる", primary: true, fn: () => {
      const c = app.tutorial; if (!c || c.key !== "quickpractice" || c.sessionId !== sid || !c.blockStep) return;
      $("tut-overlay").classList.remove("on"); c.blockStep = false; step();
    }}], {announce: null});
    qsDescribeBubble("tut-bubble-txt");   
  }
  function qsDescribeBubble(id) {
    const b = document.querySelector("#tut-bubble-btns .primary") || document.querySelector("#tut-bubble-btns button");
    if (b) b.setAttribute("aria-describedby", id);
  }
  let _qpSeq = 0;
  function qpDealOk(d) {
    const cnt = {};
    for (const s of G.SEATS) { if (!Array.isArray(d[s]) || d[s].length !== 8) return false; for (const k of d[s]) cnt[k] = (cnt[k] || 0) + 1; }
    return Object.keys(G.KOMA_COUNT).every(k => (cnt[k] || 0) === G.KOMA_COUNT[k]) && Object.keys(cnt).length === Object.keys(G.KOMA_COUNT).length;
  }
  function qpRandomDeal(seed) {
    const rng = G.mulberry32(seed >>> 0);
    for (let i = 0; i < 256; i++) {
      const h = G.dealOnce(rng);
      if (G.SEATS.some(s => h[s].filter(k => k === "し").length >= 5)) continue;   /* 手役（五し以上）の配りは練習の候補から外す */
      if (!qpDealOk(h)) continue;
      const parent = G.SEATS[Math.floor(rng() * 4) % 4];   /* 親も同じ練習の乱数から */
      return {deal: {N: h.N.slice(), W: h.W.slice(), S: h.S.slice(), E: h.E.slice()}, parent, seed: seed >>> 0};
    }
    return null;
  }
  function qpResolve(opts, sc) {
    const tier = opts.tier === "basic" ? "basic" : "naive";
    const prev = opts.qp || null;
    if (opts.deal === "same" && prev && qpDealOk(prev.deal)) return Object.freeze({kind: "same", tier, deal: prev.deal, parent: prev.parent, seed: prev.seed});
    if (opts.deal === "random") { const r = qpRandomDeal((Date.now() ^ Math.imul(++_qpSeq, 2654435761)) >>> 0); return r ? Object.freeze({kind: "random", tier, deal: r.deal, parent: r.parent, seed: r.seed}) : null; }
    return Object.freeze({kind: "fixed", tier, deal: {N: sc.deal.N.slice(), W: sc.deal.W.slice(), S: sc.deal.S.slice(), E: sc.deal.E.slice()}, parent: sc.parent, seed: null});
  }
  function finishQuickPractice(res) {
    const t = app.tutorial; if (!t || t.key !== "quickpractice") return;
    $("tut-overlay").classList.add("on"); tutSpotlight(null);
    if (!t.recRef || app.rec !== t.recRef) {   
      tutBubble("練習の局ではないため、完走に数えません。", [{label: "ホームに戻る", primary: true, fn: () => exitQuickStart({dest: "home"})}], {announce: null});
      qsDescribeBubble("tut-bubble-txt");
      return;
    }
    patchQuickStartProgress({practiceCompleted: true});
    const qp = app._qpCtx || null, cur = qp ? qp.tier : "naive", otherTier = cur === "basic" ? "naive" : "basic";   /* v250.37 QP */
    const mine = res.winner && G.team(res.winner) === G.team(app.humanSeat);
    const msg = res.draw ? "引き分けでした。" : (mine ? `あなたのチームが「${res.koma}」${res.pts}点で上がりました。` : `相手チームが「${res.koma}」${res.pts}点で上がりました。`);
    /* v250.52 QP: 次の配りを先に作ってから今の練習を片付ける。作れなければこの窓のまま（もう一度・ホームに戻るが選べる）。連打と古い回の釦は、教材の印が替わっているので何もしない */
    const again = o => () => {
      if (app.tutorial !== t) return;
      let next = null; try { next = qpResolve(o, TUT.quickpractice); } catch { /* 下で知らせる */ } if (!next) { toast("練習用の配りを作れませんでした。もう一度押すか、ホームに戻ってください"); return; }
      exitQuickStart({silent: true}); startQuickPractice({fromCourse: true, ready: next});
      if (!app.tutorial) exitQuickStart({dest: "home"});
    };
    const leave = o => () => { if (app.tutorial === t) exitQuickStart(o); };
    tutBubble(msg + "練習の1局なので、成績には入りません。", [
      {label: "別の配りでもう1局練習する", primary: true, fn: again({deal: "random", tier: cur})},
      {label: "通常対局の設定を確認する", fn: leave({dest: "go"})},
      {label: "ホームに戻る", fn: leave({dest: "home"})},
    ], {announce: null});
    { const bb = $("tut-bubble-btns"), dt = document.createElement("details"), sm = document.createElement("summary"), bx = document.createElement("div"); dt.className = "qp-more"; sm.textContent = "ほかの練習・学習"; dt.append(sm, bx);
      [["同じ配りでもう一度", again({deal: "same", qp: qp, tier: cur})], ["相手を" + (TIER_LABEL[otherTier] || otherTier) + "にして別の配り", again({deal: "random", tier: otherTier})], ["ルールを詳しく学ぶ", leave({openGuide: true})]]
        .forEach(x0 => { const x = /** @type {any} */ (x0), b = document.createElement("button"); b.type = "button"; b.className = "btn small ghost"; b.textContent = x[0]; b.addEventListener("click", x[1]); bx.appendChild(b); });
      bb.classList.add("qp-end"); bb.appendChild(dt); }
    
    
    const d = $("qs-desc"); if (d) d.textContent = [msg, "別の配り（練習用・手役なし）でもう1局・通常対局の設定の確認・ホームに戻る、から選べます。得点と成績には入りません。"].join(" ");
    qsDescribeBubble("qs-desc");
  }
  function startTutorial(key, opts) {
    if (key === "quickstart") { startQuickStart({}); return; }   
    if (key === "quickpractice") { startQuickPractice({}); return; }
    const sc = TUT[key]; if (!sc) return;
    app.drill = null;   /* v223.2 TXS: 前の練習の判定の印を教材へ持ち込まない */
    app.daily = null;   
    settleDealing("keep");   
    if (app.review || document.body.classList.contains("reviewing")) closeReview();   
    if ($ck._tutBackup) { if ($ck._tutBackup.kind === "qs") exitQuickStart({silent: true}); else exitTutorial(true); }   
    firstCfgKeep(); setupFormKeep();   /* v250.52 GO */
    $ck._tutBackup = {kind: "legacy", cfg: Object.assign({}, app.cfg), tiers: Object.assign({}, app.tiers), humanSeat: app.humanSeat};
    app.tutorial = {key, idx: 0, awaiting: null, blockStep: true};
    undoReset();   
    app.humanSeat = "S";
    const _oppT = opts && opts.oppTier;   
    app.tiers = {S: "human", N: sc.tiers.N, W: _oppT || sc.tiers.W, E: _oppT || sc.tiers.E};
    app.cfg.hints = true; app.cfg.advice = false; app.cfg.explain = false;
    app.tutReveal = !!sc.reveal; app.stopped = false; app.matchOver = false; app.review = null;
    app._fromSetup = false;   
    cancelAppTimer();
    
    try { hideThinking(); } catch (e) {}
    actionbar("");
    if ($("stamp")) $("stamp").classList.remove("show");
    clearTimeout(app._wcT);
    try { kirikoRelease(true); } catch (e) {}
    if ($("wincut")) $("wincut").classList.remove("show", "out");
    document.body.classList.add("tut", "tut-" + key);
    $("setup-screen").style.display = "none"; $("main-screen").classList.add("show"); $("handarea").classList.add("show");
    app.scores = {NS: 0, EW: 0}; app.matchNo = 1; app.gameNo = 1;
    const init = {N: sc.deal.N.slice(), W: sc.deal.W.slice(), S: sc.deal.S.slice(), E: sc.deal.E.slice()};
    app.st = G.newGameState({N: init.N.slice(), W: init.W.slice(), S: init.S.slice(), E: init.E.slice()}, sc.parent);
    app.st.matchScores = {NS: 0, EW: 0};
    app.st.matchTarget = app.cfg.target; 
    app.rec = {gameNo: 1, parent: sc.parent, initialHands: init, scoresBefore: {NS: 0, EW: 0}, moves: [], practice: true};
    if (sc.preScript) { for (const mv of sc.preScript) G.advance(app.st, {type: mv.type, koma: mv.koma || null}); }
    renderAll();
    $("tut-overlay").classList.add("on");
    if (sc.free) startTutorialFree(sc); else tutRunStep(0);
  }
  function tutGoshiDealHands() {
    for (let tries = 0; tries < 8000; tries++) {
      const deck = G.shuffle(G.fullDeck(), Math.random);
      const h = {N: deck.slice(0, 8), W: deck.slice(8, 16), S: deck.slice(16, 24), E: deck.slice(24, 32)};
      const shi = x => h[x].filter(k => k === "し").length;
      if (shi("N") === 5 && shi("S") <= 4 && shi("W") <= 4 && shi("E") <= 4) return h;
    }
    return null;
  }
  function tutGoshiRedeal() {
    const t = app.tutorial; if (!t) return;
    const sc = TUT[t.key];
    const hands = tutGoshiDealHands(); if (!hands) return;
    const init = {N: hands.N.slice(), W: hands.W.slice(), S: hands.S.slice(), E: hands.E.slice()};
    app.st = G.newGameState({N: init.N.slice(), W: init.W.slice(), S: init.S.slice(), E: init.E.slice()}, sc.parent);
    app.st.matchScores = {NS: 0, EW: 0};
    app.st.matchTarget = app.cfg.target; 
    app.rec = {gameNo: 1, parent: sc.parent, initialHands: init, scoresBefore: {NS: 0, EW: 0}, moves: [], practice: true};
    renderAll(); renderHandTray(null);
  }
  function tutResetDeal(deal, parentOverride) {
    
    const t = app.tutorial; if (!t) return;
    const sc = TUT[t.key]; const d = deal || sc.deal; const par = parentOverride || sc.parent;
    const init = {N: d.N.slice(), W: d.W.slice(), S: d.S.slice(), E: d.E.slice()};
    app.st = G.newGameState({N: init.N.slice(), W: init.W.slice(), S: init.S.slice(), E: init.E.slice()}, par);
    app.st.matchScores = {NS: 0, EW: 0};
    app.st.matchTarget = app.cfg.target; 
    app.rec = {gameNo: 1, parent: par, initialHands: init, scoresBefore: {NS: 0, EW: 0}, moves: [], practice: true};
    renderAll(); renderHandTray(null);
  }
  function tutRunStep(i) {
    const t = app.tutorial; if (!t) return;
    const sc = TUT[t.key]; t.idx = i;
    if (i >= sc.steps.length) { tutFinish(); return; }
    if (!Array.isArray(t.snaps)) t.snaps = [];
    t.snaps[i] = {st: undoClone(app.st), rec: app.rec, movesLen: app.rec ? app.rec.moves.length : 0, kifuLen: Array.isArray(app.kifuLines) ? app.kifuLines.length : 0};   
    const stp = sc.steps[i];
    if (stp.loadDeal) tutResetDeal(stp.loadDeal, stp.loadParent);
    else if (stp.reset) tutResetDeal();
    if (stp.mode !== "await") renderHandTray(null);
    tutSpotlight(stp.spot || (stp.mode === "auto" ? "#board" : null));
    if (stp.mode === "auto") {
      
      
      
      
      t.blockStep = true;
      const pace = Math.max(stp.pace || 850, TUT_AUTO_MIN_PACE);
      const movesBefore = app.rec.moves.length;   
      const replay = () => {   
        app.st = rebuildState(app.rec, movesBefore);
        app.rec.moves.length = movesBefore;
        renderAll(); renderHandTray(null);
        startPlayback();
      };
      const startPlayback = () => {
        if (!app.tutorial || t.autoPlaying) return;   
        t.autoPlaying = true;
        let j = 0;
        const run = () => {
          if (!app.tutorial || app.tutorial !== t || t.idx !== i) return;   
          if (j >= stp.auto.length) { t.autoPlaying = false; onDone(); return; }
          const mv = stp.auto[j++];
          applyAndLog({type: mv.type, koma: mv.koma || null}); renderAll();
          t.autoTimer = setTimeout(run, pace);
        };
        const pause = () => {   
          if (!t.autoPlaying) return;
          clearTimeout(t.autoTimer); t.autoPlaying = false;
          tutBubble(stp.say, [{label: "最初から見る", fn: replay}, {label: "▶ 続きを見る", primary: true, fn: resume}], {announce: `一時停止しました（${stp.auto.length}手のうち${j}手まで）。`});
        };
        const resume = () => {
          if (!app.tutorial || app.tutorial !== t || t.idx !== i || t.autoPlaying) return;
          t.autoPlaying = true;
          tutBubble(stp.say, [{label: "一時停止", fn: pause}], {announce: null});
          t.autoTimer = setTimeout(run, 250);
        };
        tutBubble(stp.say, [{label: "一時停止", fn: pause}], {announce: null});   
        t.autoTimer = setTimeout(run, 400);
      };
      const onDone = () => {
        const btns = [{label: "もう一度見る", fn: () => {
          
          
          
          app.st = rebuildState(app.rec, movesBefore);
          app.rec.moves.length = movesBefore;
          renderAll(); renderHandTray(null);
          startPlayback();
        }}, {label: "次へ", primary: true, fn: () => tutRunStep(i + 1)}];
        tutBubble(stp.say, btns, {announce: "実演が終わりました。もう一度見るか、次へ進んでください。"});
      };
      tutBubble(stp.say, [{label: "▶ 実演を見る", primary: true, fn: startPlayback}]);
    } else if (stp.mode === "await") {
      t.blockStep = false; t.awaiting = stp.await; tutBubble(stp.say, []); humanTurn(); tutSpotlight(stp.spot || null);
    } else if (stp.mode === "choice") {
      t.blockStep = true;
      tutBubble(stp.say, stp.choices.map(ch => ({label: ch.label, primary: ch.primary, fn: () => {
        tutBubble(ch.reply, [{label: stp.finish ? "修了" : "次へ", primary: true, fn: () => stp.finish ? tutFinish() : tutRunStep(i + 1)}]);
      }})));
    } else if (stp.mode === "goshiPlay") {
      t.blockStep = true;
      const ask = () => tutBubble(stp.say, [
        {label: "配り直す", fn: () => { tutGoshiRedeal(); tutSpotlight("#handarea"); ask(); }},
        {label: "このまま続行して打つ", primary: true, fn: () => {
          if (app.st) app.st.goshiHolders = ["N"];
          app.tutReveal = false; t.free = true; app.cfg.advice = true; app.cfg.hints = true;
          $("tut-overlay").classList.remove("on"); t.blockStep = false;
          renderAll(); step();
        }}
      ]);
      tutSpotlight(stp.spot || "#handarea"); ask();
    } else {
      t.blockStep = true;
      tutBubble(stp.say, [{label: stp.finish ? "修了" : "次へ", primary: true, fn: () => stp.finish ? tutFinish() : tutRunStep(i + 1)}]);
    }
  }
  function tutBack() {   
    const t = app.tutorial; if (!t || t.free || qsIsKey(t.key)) return;
    const i = t.idx; if (!(i > 0)) return;
    const sn = Array.isArray(t.snaps) ? t.snaps[i - 1] : null; if (!sn || !sn.st) return;
    const st = undoClone(sn.st); if (!st) return;
    clearTimeout(t.autoTimer); t.autoPlaying = false; t.awaiting = null; t.blockStep = true;
    clearPendingSelection();
    app.st = st; app.rec = sn.rec;
    if (app.rec && Array.isArray(app.rec.moves) && app.rec.moves.length > sn.movesLen) app.rec.moves.length = sn.movesLen;
    if (Array.isArray(app.kifuLines) && app.kifuLines.length > sn.kifuLen) app.kifuLines.length = sn.kifuLen;
    app._recKey = null; app._rec = null; app._crKey = null; app._cr = null; app.adviceKey = null; app.readKey = null; app.beliefKey = null; app._lbKey = null;
    app._slideFrom = null; app._slideSeat = null; app._flashKey = null; app._turnTokenNoAnim = true;
    renderAll(); renderHandTray(null);
    tutRunStep(i - 1);
  }
  function tutAfterHumanMove(action) {
    const t = app.tutorial;
    if (!t || !t.awaiting) return false;
    const e = t.awaiting;
    if (action.type === e.type && (action.koma || null) === (e.koma || null)) {
      t.awaiting = null; t.blockStep = true; renderHandTray(null); renderAll(); { const _idx0 = t.idx; setTimeout(() => { if (app.tutorial !== t || t.idx !== _idx0) return; tutRunStep(_idx0 + 1); }, 350); }   
    }
    return true;   
  }
  function tutMissTap(k) {   
    const t = app.tutorial; if (!t || !t.awaiting) return;
    const e = t.awaiting, fl = (app.cfg.opMode || "tap") === "flick";
    const msg = e.type === "pass" ? `この場面では駒を出しません。「なし」を${tapWord()}してください。`
      : `「${k}」は、この場面では選べません。光っている${e.koma ? "「" + e.koma + "」" : "駒"}を${fl ? "上にはじいて" : opTap() + "して"}ください。`;
    const tx = $("tut-bubble-txt"); if (!tx) return;
    let m = tx.querySelector(".tb-miss"); if (!m) { m = document.createElement("span"); m.className = "tb-miss"; tx.appendChild(m); }
    m.textContent = msg; announce(msg);
    try { m.scrollIntoView({block: "nearest"}); } catch (x) {}
  }
  function tutQuiz(pre) {   
    const t = app.tutorial; if (!t) return; const qz = (TUT_GUIDE[t.key] || {}).quiz; if (!qz) return;
    t.quiz = true; tutSpotlight(null);
    const pick = j => {
      if (j === qz.a) { t.quizOk = true; tutBubble("正解です。" + qz.why, [{label: "修了", primary: true, fn: tutFinish}]); }
      else tutBubble("ちがいます。" + qz.why, [{label: "もう一度選ぶ", primary: true, fn: () => tutQuiz()}]);
    };
    tutBubble((typeof pre === "string" ? pre : "") + "確認の1問 — " + qz.q, qz.c.map((c, j) => ({label: c, fn: () => pick(j)})));
  }
  function tutFinish() {
    const t = app.tutorial; if (!t) return;
    if (qsIsKey(t.key)) return;   
    if (!t.quizOk && !t.free && (TUT_GUIDE[t.key] || {}).quiz && !app._mixQueue) { tutQuiz(); return; }   
    if (t.finished) return;   /* v250.34 XQ: 連打・描き直しで 2 回記録しない */
    t.finished = true;   
    const p = tutLoad(); p.cleared = Array.from(new Set([...(p.cleared || []), t.key])); const saved = tutSave(p);
    
    if (app._mixQueue && app._mixQueue.drills[app._mixQueue.idx] && app._mixQueue.drills[app._mixQueue.idx].tut === t.key) {
      mixDrillAdvance(); return;
    }
    tutSpotlight(null);
    tutFinCard(t, p, saved);
  }
  function tutFinCard(t, p, saved) {
    const nk = tutNextKey(p), gd = TUT_GUIDE[t.key] || {}, pre = t.freeMsg ? t.freeMsg + "　実戦を完走しました。" : "";
    const note = saved ? "" : "進度をこの端末に保存できませんでした。アプリを閉じるまでは、この画面で進度を覚えています。";
    let head, btns;
    if (nk) {
      head = `${pre}「${TUT[t.key].title}」修了！　進度 ${tutPct(p)}%`;
      btns = [{label: "はじめの画面へ", fn: () => exitTutorial(false)},
        {label: "巻の一覧へ", fn: () => { exitTutorial(false); openTutorialMap(); }},
        {label: `未修了の巻へ（${TUT[nk].title}）`, primary: true, fn: () => { exitTutorial(true); startTutorial(nk); }}];
    } else {
      head = t.freeMsg ? `${pre}免許皆伝です！　基本も実戦もすべて修了しました。対面や大会でも、ここで学んだ流れがそのまま使えます。`
        : "免許皆伝 — 全課程を修了しました。お疲れさまでした。宇出津の大会は誰でも参加できます。";
      btns = [{label: "はじめの画面へ", primary: true, fn: () => exitTutorial(false)}, {label: "宇出津の大会について見る", fn: () => { exitTutorial(false); openUshitsuInfo(); }}];
    }
    const keep = gd.keep ? "この巻のポイント：" + gd.keep : "";
    tutBubble(head, btns, {announce: [head, keep, note].filter(Boolean).join(" ")});
    const tx = $("tut-bubble-txt"); if (!tx) return;
    if (keep) { const e = document.createElement("span"); e.className = "tb-keep"; e.textContent = keep; tx.appendChild(e); }
    if (note) { const e = document.createElement("span"); e.className = "tb-miss"; e.textContent = note; tx.appendChild(e); }
    tutPlaceBubble();
  }
  function startTutorialFree(sc) {
    const t = app.tutorial; t.free = true;
    app.cfg.advice = true; app.cfg.hints = true;
    tutSpotlight(null);
    tutBubble(sc.intro || "いよいよ実戦。初心者AIを相手に1局打ってみましょう。", [{label: "対局を始める", primary: true, fn: () => {
      $("tut-overlay").classList.remove("on"); t.blockStep = false; step();
    }}]);
  }
  function tutFreeOver(res) {
    renderAll();
    const t = app.tutorial; if (!t) return;
    if (t.key === "quickpractice") { finishQuickPractice(res); return; }   
    if (t.key === "quickstart") return;
    if (t.finished || t.freeMsg) return;   /* v250.34 XQ: 2 回目は何もしない */
    const mine = res.winner && G.team(res.winner) === G.team(app.humanSeat);
    const rmsg = res.draw ? "引き分けでした。" : (mine ? `あなたのチームが「${res.koma}」${res.pts}点で上がりました！` : `相手チームが「${res.koma}」${res.pts}点で上がりました。`);
    log((res.draw ? "流局" : `${seatDisp(res.winner)} 上がり「${res.koma}」${res.pts}点`) + "（実戦）", true);
    t.freeMsg = rmsg;
    /* v250.34 XQ: 確認の1問がある巻（五し）は、実戦の後に 1 問に答えてから修了にする。ミックス練習は今までどおり次へ進む */
    const inMix = !!(app._mixQueue && app._mixQueue.drills[app._mixQueue.idx] && app._mixQueue.drills[app._mixQueue.idx].tut === t.key);
    if (!inMix) { $("tut-overlay").classList.add("on"); tutSpotlight(null); }
    if (!inMix && !t.quizOk && (TUT_GUIDE[t.key] || {}).quiz) { tutQuiz(rmsg + "　"); return; }
    tutFinish();
  }
  function exitTutorial(silent) {
    if (($ck._tutBackup && $ck._tutBackup.kind === "qs") || (app.tutorial && qsIsKey(app.tutorial.key))) { exitQuickStart({silent: !!silent}); return; }   
    if ($ck._tutBackup) { app.cfg = $ck._tutBackup.cfg; app.tiers = $ck._tutBackup.tiers; app.humanSeat = $ck._tutBackup.humanSeat; $ck._tutBackup = null; applyCfgSideEffects(); }   
    
    
    if (app.tutorial && app.tutorial.autoTimer) { clearTimeout(app.tutorial.autoTimer); app.tutorial.autoTimer = null; }
    app.tutorial = null; app.tutReveal = false; app.stopped = true;
    cancelAppTimer();
    document.body.className = document.body.className.replace(/\btut(-[a-z]+)?\b/g, "").trim();
    $("tut-overlay").classList.remove("on");
    if (!silent) { restoreSeatSwap(); app.drill = null; app._mixQueue = null; app.preDrill = null; app.bannerBase = null; modeBanner(null);   /* v223.2 TXS: 「設定へ」と同じ後始末 */
      if ($("setup-screen").style.display === "none") app._nav = (app._nav || 0) + 1;   /* v250.63 NV */
      $("main-screen").classList.remove("show"); $("setup-screen").style.display = ""; syncSetupFormFromCfg(); initMatchResumeUI(); updateTutorialPanel(); renderKeikoPanel(); keikoEvalWeakAsync(); keikoEvalGradAsync(); }
  }
  function tutSpotlight(sel) {
    const spot = $("tut-spot"); if (!spot) return;
    const el = sel ? document.querySelector(sel) : null;
    if (el) {
      try { const _big = el.id === "board" || el.getBoundingClientRect().height > window.innerHeight * 0.55;
        el.scrollIntoView({block: _big ? "start" : "center", inline: "nearest"}); } catch (e) {}
      const r = el.getBoundingClientRect(), pad = 8;
      spot.style.left = (r.left - pad) + "px"; spot.style.top = (r.top - pad) + "px";
      spot.style.width = (r.width + pad * 2) + "px"; spot.style.height = (r.height + pad * 2) + "px";
    } else { spot.style.left = "50%"; spot.style.top = "50%"; spot.style.width = "0"; spot.style.height = "0"; }
    tutSpotSel = el ? sel : null;   // v220.41 SPN
    tutPlaceBubble();
  }
  const TUT_SPOT_NAME = {"#board": "盤", "#stage": "場", "#card-n": "相方の席", "#card-e": "下家の席", "#card-w": "上家の席"};
  let tutSpotSel = null;
  function tutSpotName() {   // 光の上 → 光の内側の左下 → 内側の左上 の順に（席の名前は左上にあるので、左下を先に）、吹き出しと重ならない所へ
    const nm = $("tut-spot-name"); if (!nm) return;
    const txt = tutSpotSel ? (TUT_SPOT_NAME[tutSpotSel] || "") : "", el = txt ? document.querySelector(tutSpotSel) : null;
    if (!el) { nm.hidden = true; nm.textContent = ""; return; }
    nm.textContent = txt; nm.hidden = false;
    const r = el.getBoundingClientRect(), pad = 8, h = nm.offsetHeight || 20, w = nm.offsetWidth || 60, x = Math.max(4, r.left - pad);
    const bu = $("tut-bubble"), b = bu ? bu.getBoundingClientRect() : null;
    const free = y => y >= 2 && y + h <= window.innerHeight - 2 && !(b && b.width > 0 && x < b.right && b.left < x + w && y < b.bottom && b.top < y + h);
    const cand = [[r.top - pad - h, false], [Math.min(r.bottom + pad, window.innerHeight) - h - 2, true], [Math.max(r.top - pad, 0) + 2, true]];
    const c = cand.find(([y]) => free(y)) || cand[2];
    nm.style.left = x + "px"; nm.style.top = c[0] + "px"; nm.classList.toggle("in", c[1]);
  }
  function tutPlaceBubble() {
    const b = $("tut-bubble"), spot = $("tut-spot"); if (!b || !spot) return;
    const sw = parseFloat(spot.style.width) || 0;
    let top = false;
    if (sw > 0) {
      const sc = (parseFloat(spot.style.top) || 0) + (parseFloat(spot.style.height) || 0) / 2;
      top = sc > window.innerHeight * 0.45;
    }
    if (top) { b.style.bottom = "auto"; b.style.top = "calc(14px + env(safe-area-inset-top))"; }
    else { b.style.top = "auto"; b.style.bottom = "calc(20px + env(safe-area-inset-bottom))"; }
    
    let _bl = "";
    try { if (TWO_COL_MQ && TWO_COL_MQ.matches && $("board")) { const br = $("board").getBoundingClientRect(); if (br.width > 0) _bl = Math.round(br.left + br.width / 2) + "px"; } } catch (e) {}
    b.style.left = _bl;
    tutSpotName();   // v220.41 SPN
  }
  function tutBubble(text, btns, opts) {
    const b = $("tut-bubble"); if (!b) return;
    const rawText = text;   
    tutFold(false);   /* v247.18 TP: 新しい説明は開いて見せる */
    if ((app.cfg.opMode || "tap") === "flick") text = String(text).replace(/をタップして/g, "を上にはじいて").replace(/をタップ(?=[。！]|$)/g, "を上にはじく");   
    
    $("tut-bubble-txt").innerHTML = linkifyGlossary(text);
    const t = app.tutorial;
    let gAnn = null;   
    { const gd = t && !t.free && !qsIsKey(t.key) && !t.quiz ? TUT_GUIDE[t.key] : null, sc = t ? TUT[t.key] : null, stp = sc && sc.steps ? sc.steps[t.idx] : null;
      if (gd && stp && rawText === stp.say) {
        const tx = $("tut-bubble-txt");
        if (t.idx === 0 && gd.learn) { const e = document.createElement("span"); e.className = "tb-learn"; e.textContent = "この巻で学ぶこと：" + gd.learn; tx.insertBefore(e, tx.firstChild); gAnn = e.textContent + " " + text; }
        if (stp.finish && gd.keep) { const e = document.createElement("span"); e.className = "tb-keep"; e.textContent = "覚えること：" + gd.keep; tx.appendChild(e); gAnn = (gAnn || text) + " " + e.textContent; }
      } }
    $("tut-bubble-step").textContent = (t && TUT[t.key].steps) ? `${TUT[t.key].title}　${t.idx + 1}/${TUT[t.key].steps.length}` : (t ? TUT[t.key].title : "");
    const bb = $("tut-bubble-btns"); bb.innerHTML = ""; bb.classList.remove("qp-end");
    if (t && !t.free && !qsIsKey(t.key) && t.idx > 0 && !t.autoPlaying && !t.quiz && !t.finished) {   
      const el = document.createElement("button"); el.type = "button"; el.className = "btn small ghost tb-back"; el.textContent = "◀ 戻る";
      el.setAttribute("aria-label", "1つ前の説明に戻る"); el.onclick = tutBack; bb.appendChild(el);
    }
    (btns || []).forEach(bn => { const el = document.createElement("button"); el.className = "btn small" + (bn.primary ? " primary" : " ghost"); el.textContent = bn.label; el.onclick = bn.fn; bb.appendChild(el); });
    tutHead();   /* v247.18 TP */
    tutPlaceBubble();
    
    
    if (!opts || opts.announce === undefined) announce(gAnn || text);   
    else if (opts.announce !== null) announce(opts.announce);
    
    
    
    if (btns && btns.length) {
      const target = bb.querySelector(".primary") || bb.firstElementChild;
      if (target) requestAnimationFrame(() => { try { target.focus(); } catch (e) {} });
    }
  }
  function tutHead() {
    const hd = $("tut-bubble-head"), t = app.tutorial; if (!hd) return;
    const sc = t ? TUT[t.key] : null, n = sc && Array.isArray(sc.steps) ? sc.steps.length : 0;
    const on = !!(t && n && !t.free && !qsIsKey(t.key));
    if (on) hd.removeAttribute("hidden"); else hd.setAttribute("hidden", "");
    const dm = $("tut-demo");
    if (dm) { if (on && t.awaiting && t.awaiting.koma) dm.removeAttribute("hidden"); else dm.setAttribute("hidden", ""); }
    if (!on) return;
    const pg = $("tut-bubble-prog"); if (!pg) return;
    pg.textContent = "";
    const fin = !!(t.quiz || t.finished);
    for (let i = 0; i < n; i++) { const s = document.createElement("i"); s.className = (fin || i < t.idx) ? "done" : (i === t.idx ? "cur" : ""); pg.appendChild(s); }
  }
  function tutFold(v) {
    const b = $("tut-bubble"), fd = $("tut-fold"); if (!b) return;
    const f = v === undefined ? !b.classList.contains("folded") : !!v;
    if (f === b.classList.contains("folded")) return;
    b.classList.toggle("folded", f);
    if (fd) { const l = f ? "説明をひらく" : "説明をたたむ"; fd.textContent = f ? "▴" : "▾"; fd.setAttribute("aria-expanded", String(!f)); fd.setAttribute("aria-label", l); fd.setAttribute("title", l); }
    tutPlaceBubble();
  }
  return {exitQuickStart, exitTutorial, qsAfterRender, quickStartTryAction, startQuickPractice, startQuickStart, startTutorial, tutAfterHumanMove, tutBubble, tutFold, tutFreeOver, tutMissTap, tutPlaceBubble, tutSpotlight};
};
