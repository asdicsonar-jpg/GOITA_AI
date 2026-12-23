self.GOITA_CK_vid = $ck => {
  const {$, ACT_JA, AI_ICON, DATA_STORAGE, GoitaSec, PB, REC_TARGETS, RS_NAME_MAX, SND, STY_ON, V3, VID, VPREF_KEY, VTC_CREDIT, VVO, _drawKoma, _flipReduced, _rr, app, byPts, closeModal, closeReview, dealAnimAllowed, dealSeatOrder, displayState, downloadBlob, fitBoardToHeight, fx, kirikoSVG, kirikoTierCapped, komaGly, komaGlyDraw, komaKey, komaSty, modal, obsAct, obsAdv, openMatchGameSharePicker, openReviewOn, qsNoReveal, rebuildState, recMetaNow, renderAll, renderEquityGraph, renderReviewList, rsRecKey, rvReveal, scoreView, seatDisp, seatDispFor, shareGame, shareUrl, taimatsuSVG, teamDisp, toast, vid3dQuality, vidBtnClose, vidHiText, vidMime, vidMp4Box, vidMp4Bytes, vidMp4Mux, vidMp4Remux, vidRecOk, vidShareHtml, vidShareWire, vidStamp, vidTagVideo} = $ck;
  function vidSupported() { try { return typeof HTMLCanvasElement !== "undefined" && typeof HTMLCanvasElement.prototype.captureStream === "function" && vidMime(false) !== null; } catch (e) { return false; } }
  function vidMoveCount(rec) { try { rebuildState(rec, rec.moves.length); return ($ck._rebuildLast && $ck._rebuildLast.rec === rec) ? $ck._rebuildLast.applied : rec.moves.length; } catch (e) { return 0; } }
  const VCM = {CPS: 7, MIN: 1600, GAP: 300, PRE: 120, END0: 1000, INTRO0: 200, NUM: ["", "一", "二", "三", "四"], memo: new WeakMap()};
  function vidCmMs(c) { return c ? Math.max(VCM.MIN, ((c.a || "").length + (c.b || "").length) * 1000 / VCM.CPS) + VCM.GAP : 0; }
  function vidCmScript(rec, me, vv, dn) {   /* v249.28 DN: dn＝実況の量（cine 勝負所だけ・std 標準＝前のまま・rule ルール解説つき） */
    const key = (me || "S") + ":" + G.SEATS.map(s => (vv.b[s] ? 1 : 0)).join("") + (dn && dn !== "std" ? ":" + dn : "");   /* v249.28 DN: 量ごとに覚える */
    let mm = VCM.memo.get(rec); if (!mm) { mm = {}; VCM.memo.set(rec, mm); }
    if (mm[key]) return mm[key];
    const n = vidMoveCount(rec), nm = s => seatDispFor(me, s) || "", nc = s => nm(s) + "、", q = k => "「" + k + "」", tm = s => (G.team(s) === G.team(me) ? "あなた組" : "相手組");
    const pick = (i, ty, arr) => { let h = ((rec.gameNo || 1) * 131 + i * 7) | 0; for (const ch of ty) h = (Math.imul(h, 31) + ch.charCodeAt(0)) | 0; return arr[(h >>> 0) % arr.length]; };
    const ptOf = s => G.SEATS.find(x => x !== s && G.team(x) === G.team(s));
    const kakari = (s, k, hist) => {   /* v249.14 CV: かかり応えの形（vid3dNote・G.kakariGotae と同じ条件を、公開の攻めの並びだけで見る）。言い回しは pick で局と手ごとに替える。リーチ＝攻めの後の手駒 2 枚（Sonar の言葉）。上がり確定＝リーチで、公開の事実だけで誰も受けられないと分かる攻め */
      const pt = ptOf(s), myLed = new Set(); let ac = 0;
      for (const h of hist) { ac++; if (ac > 8) break; if (h.seat === s) { myLed.add(h.koma); continue; } if (h.seat !== pt) continue;
        if (!["金", "銀", "馬", "香"].includes(h.koma) || myLed.has(h.koma)) return false;
        return h.koma === k && (k === "香" ? ac <= 8 : ac <= 4); }
      return false; };
    const sc0 = vidScore(rec, me, "intro", 0), pts = !!(sc0.known && sc0.tg && rec.scoresBefore);   /* 点は記録に在る時だけ話す（補った 0 点を事実にしない） */
    const out = {intro: {ty: "ROUND_START", a: "第" + (rec.gameNo || 1) + "局、" + pick(0, "in", ["親は" + nm(rec.parent) + "です。", nm(rec.parent) + "の親で始まります。"]),
      b: pts ? sc0.tg + "点先取まで、あなた組あと" + Math.max(0, sc0.tg - sc0.b[0]) + "点、相手組あと" + Math.max(0, sc0.tg - sc0.b[1]) + "点。" : pick(0, "ib", ["配られた所から始めます。", "配りが終わりました。親の打ち出しからです。"])}, mv: [], end: null};
    /* v249.26 CS: Sonar の台詞の一覧（2026-12-15）に合わせた。局の初めの一言（五し・つる・必要な点）は最初の手（親の伏せ）に載せる */
    const need = pts ? [0, 1].map(t => Math.max(0, sc0.tg - sc0.b[t])) : null, res = rec.result;
    const gh = (Array.isArray(rec.goshiHolders) ? rec.goshiHolders : []).filter(s => G.SEATS.includes(s));
    const head = gh.length ? {ty: "GOSHI", pr: 75, a: nc(gh[0]) + "手役の五しの宣言です。", b: "相方と相談して、続けるか配り直すかを決めます。"}
      : need && need.includes(10) ? (t => {
        const my = t === 0, tn = my ? "あなた組" : "相手組";
        return {ty: "TSURU", pr: 72, a: pick(0, "ts", [tn + "はあと10点、つっています。", tn + "はつりました。勝利まであと10点です。"]),
          b: pick(0, "tsb", ["どの駒で上がっても勝ちですが、つるとなかなか勝てないとも言われる勝負所です。", (my ? "相手組" : "あなた組") + "としては、何としてもこの局を止めたいところです。"])}; })(need.indexOf(10))
      : need && need.some(x => x > 10 && x <= 50) ? (t => {
        const my = t === 0, tn = my ? "あなた組" : "相手組", r = need[t];
        const lv = r <= 20 ? q("香") + "以上の上がりで試合が決まります。" : r <= 30 ? q("銀") + "以上の上がりで試合が決まります。" : r <= 40 ? q("角") + "以上の上がりで試合が決まります。" : q("王") + "での上がりなら一気に試合が決まります。";
        return {ty: "NEED", pr: 66, a: pick(0, "nd", [tn + "はあと" + r + "点で勝利です。", lv]),
          b: pick(0, "ndb", ["上がるだけでなく、どの駒で点数を届かせるかが重要になります。", (my ? "相手組" : "あなた組") + "は高い駒での上がりを警戒したい場面です。"])}; })(need[0] > 10 && need[0] <= 50 && !(need[1] > 10 && need[1] < need[0]) ? 0 : 1)
      : null;
    const size = {}, seen = {}, atk = [], last = {}, kingBy = [], kyoBy = {}; let pend = null, passes = 0, through = null, lastCue = -9, rej = null, ppass = 0, late = false;
    G.SEATS.forEach(s => { size[s] = ((rec.initialHands || {})[s] || []).length; });
    const cut = k => k !== "王" && !G.UNCUTTABLE.has(k) && (seen["王"] || 0) < 2;
    const opn = (i, s, k) => k === "王" ? "王の攻めは、誰にも受けられません。" : k === "し" ? pick(i, "ob", ["初手のしは、し攻めの誘いか、余ったしの処理と見られます。", q(k) + "は王では切れません。"])
      : k === "香" ? pick(i, "ob", [q("香") + "の打ち出しは、王で切れない" + q("香") + "2枚持ちの合図とされます。", q(k) + "は王では切れません。"])
      : k === "飛" || k === "角" ? pick(i, "ob", ["大駒からの打ち出しです。", "同じ" + q(k) + "か王で受けられるかが見どころです。", "大駒の2枚持ちか、手駒がバラバラな時のでか順が考えられます。", "はっちょうばりのように手駒がバラバラな時は、大駒から出すでか順が定石です。"])
      : pick(i, "ob", [q(k) + "の打ち出しは、2枚持ちの合図とされます。", "同じ" + q(k) + "か王で受けられるかが見どころです。"]);
    for (let i = 0; i < n; i++) {
      const m = rec.moves[i], a = m.action || {}, s = m.seat, k = a.koma, ev = [];
      if (a.type !== "pass") size[s] = Math.max(0, size[s] - 1);
      const pub = !!k && (a.type === "attack" || a.type === "receive" || (a.type === "bury" && !!vv.b[s]));   /* 伏せ駒は見せる設定の席だけ */
      const k0 = pub && k === "王" ? (seen["王"] || 0) : 0;
      if (pub) seen[k] = (seen[k] || 0) + 1;
      const king = pub && k === "王" ? seen[k] : 0;
      if (king) kingBy.push(s);
      const rest = G.SEATS.reduce((t, x) => t + size[x], 0);
      if (i === 0 && head) ev.push(head);
      if (a.type === "receive") {
        const p = pend; pend = null; passes = 0; through = null; rej = null;
        if (p && size[s] === 1) ev.push({ty: "RECV_UP", pr: 88, a: pick(i, "ru2", [nc(s) + "残り2枚で受けました。", nc(s) + "受けました。これで上がり確定です。", nc(s) + "リーチの手駒から受けました。"]),
          b: pick(i, "rub2", ["手駒2枚からの受けなので、残る一枚を出して上がりです。", "受けた時点で上がりが決まりました。最後の一枚に注目です。"])});
        if (p && k === "王" && p.koma !== "王") ev.push({ty: "KING_CUT", pr: king === 2 ? 85 : 70,
          a: king === 2 ? pick(i, "kc2", ["ここで二枚目の王を使いました。", nc(s) + "二枚目の王で切りました。"]) : pick(i, "kc", ["ここで王を使いました。", nc(s) + "王で切りました。", nc(s) + "王切りです。"]),
          b: king === 2 ? pick(i, "kb2", ["これで王は二枚とも出ました。もう王では切れません。", "王は二枚とも出ました。ここからは同じ駒でしか受けられません。"])
            : pick(i, "kb", [q(p.koma) + "の攻めを王で切って、攻めの番を取りました。", "王切りで、攻めの番を奪いました。", "王切りで、攻めの番を自組へ取り返しました。", "王は、" + q("香") + "と" + q("し") + "の他なら切れます。"])});
        if (p && G.team(p.seat) !== G.team(s) && size[p.seat] === 2) ev.push({ty: "REACH_CUT", pr: 80, a: pick(i, "rc", [nm(p.seat) + "のリーチを止めました。", nc(s) + "リーチの攻めを受けました。"]),
          b: pick(i, "rcb", ["上がりの前に、攻めの番を取りました。", "ここは止めました。リーチはまだ残ります。"])});
        else if (p && G.team(p.seat) === G.team(s)) { if (p.koma === "し" && k === "し") rej = s;
          ev.push({ty: "PARTNER_RECV", pr: 50, a: pick(i, "pr", [nm(s) + "が" + nm(p.seat) + "の攻めを受けました。", nc(s) + "味方の攻めを受けます。"]),
            b: pick(i, "prb", ["味方の攻めをあえて受けました。強い攻め筋があるのかもしれません。", "味方の攻めを受けて、別の駒へ切り替える狙いかもしれません。"])}); }
        else if (p && k === p.koma) ev.push({ty: "RECV_SAME", pr: 45, a: pick(i, "rs", [nc(s) + q(k) + "で受けました。", "同じ" + q(k) + "で受けます。"]),
          b: k === "し" && rest <= 12 && size[s] <= 3 ? pick(i, "rsb", ["受けたので、" + nm(s) + "が攻めます。", "二枚しは大事にしろの格言どおり、終盤の受けに残していました。"]) : pick(i, "rsb", ["攻めの番が" + nm(s) + "に移ります。", "受けたので、" + nm(s) + "が攻めます。"])});
      } else if (a.type === "attack" && k) {
        const run = through && through.seat === s && through.koma === k && (k === "香" || k === "し");
        const kk = kakari(s, k, atk) && !atk.some(h => h.seat === s && h.koma === k), myFirst = !atk.some(h => h.seat === s);
        if (k === "香") kyoBy[s] = (kyoBy[s] || 0) + 1;
        const k2 = k === "王" && k0 === 0 && size[s] > 0;   /* 2 枚目の王が出ていないのに王で攻める＝1 人で 2 枚持ち（最後の 1 枚の強制は除く） */
        const exw = k !== "王" && k !== "し" && seen[k] === G.KOMA_COUNT[k];
        const why = k === "王" ? "王の攻めは、誰にも受けられません。" : (seen[k] || 0) >= G.KOMA_COUNT[k] && !cut(k)
          ? (k === "香" ? pick(i, "wy", ["もう" + q(k) + "は残っていません。", "もう" + q(k) + "は誰にも受けられません。"]) : k !== "し" && (seen["王"] || 0) >= 2 ? pick(i, "wy", ["もう" + q(k) + "は残っていません。", "王も二枚出ているため、もう誰にも受けられません。"]) : "もう" + q(k) + "は残っていません。")
          : G.SEATS.every(x => x === s || size[x] < 2) ? "手駒が1枚では受けられません。" : "";
        if (size[s] === 0) ev.push(res && res.dbl && i === n - 1 && !(n < rec.moves.length)
          ? {ty: "DOUBLE", pr: 92, a: k === "王" ? pick(i, "db", ["伏せも" + q(k) + "、倍付けで100点の大上がりです。", nc(s) + q(k) + "の倍付け、100点の大上がりです。"]) : "伏せも" + q(k) + "、倍付けで" + G.POINTS[k] * 2 + "点" + (G.POINTS[k] >= 40 ? "の大上がりです。" : "です。"),
            b: pick(i, "dbb", G.POINTS[k] >= 40 ? ["七枚目の伏せと八枚目の上がり駒が同じ、倍付けが決まりました。", "一気に試合の流れを変える大上がりです。", "伏せと同じ駒での上がり、見事な倍付けです。"] : ["七枚目の伏せと八枚目の上がり駒が同じ、倍付けが決まりました。", "伏せと同じ駒での上がり、見事な倍付けです。"])}
          : {ty: "FINISH", pr: 90, a: pick(i, "fa", [nc(s) + q(k) + "で上がりです。", nc(s) + "最後の一枚は" + q(k) + "です。"]), b: pick(i, "fb", ["手駒がなくなりました。", "これで手駒は0枚です。"])});
        else if (why) { const four = exw;
          const sa = k === "王" ? (k2 ? pick(i, "sa", [nc(s) + "王玉です。", nc(s) + "王で攻めます。"]) : nc(s) + "王で攻めます。")
            : four ? pick(i, "sa", [VCM.NUM[G.KOMA_COUNT[k]] + "枚目の" + q(k) + "です。", nc(s) + "最後の" + q(k) + "で攻めます。"]) : nc(s) + q(k) + "で攻めます。";
          if (size[s] === 2) ev.push({ty: "UP_SURE", pr: 95, a: pick(i, "us", [nc(s) + "受けられない攻めでリーチです。", sa]),
            b: (k2 ? pick(i, "ub", ["王を二枚とも持つ王玉、能登ではだまだまとも呼ぶ強力な手です。", why]) : why) + pick(i, "sb", ["上がりが決まりました。", "これで上がり確定です。", nm(s) + "の上がりが決まりました。"])});
          else ev.push({ty: "SURE", pr: 62, a: sa, b: k2 ? pick(i, "ub", ["王を二枚とも持つ王玉、能登ではだまだまとも呼ぶ強力な手です。", "もう一枚の王も手元にあるため、主導権を離さず攻め続けられます。"])
            : why + pick(i, "sb", ["もう一度攻められます。", "攻めの番は" + nm(s) + "のままです。"])}); }
        else if (size[s] === 2) ev.push({ty: "REACH", pr: 80, a: pick(i, "ra", [nc(s) + "リーチです。", nc(s) + "これでリーチです。", nc(s) + "手駒は残り2枚、リーチです。"]),
          b: (G.UNCUTTABLE.has(k) ? q(k) + "は王では切れません。" : "") + pick(i, "rb", ["この攻めが通れば上がりです。", "誰も受けなければ、そのまま上がりです。", "この攻めが通れば上がりです。受けられるかが勝負です。"])});
        if (rej === s && k !== "し") ev.push({ty: "SHI_REJECT", pr: 72, a: pick(i, "sr", [nc(s) + "相方の" + q("し") + "を受けて" + q(k) + "に切り替えました。", nc(s) + q("し") + "を受けて別の駒で攻めます。"]),
          b: pick(i, "srb", ["し攻めには乗らず、別の駒へ切り替えるし攻め拒否と見られます。", "手元の" + q("し") + "が少ない時や別の強い手がある時は、受けて切り替えるのが定石です。"])});
        rej = null;
        if (k === "香" && kyoBy[s] === 3) ev.push({ty: "SANKYO", pr: 76, a: pick(i, "sk", [nc(s) + "三枚目の" + q("香") + "です。", "王で切れない" + q("香") + "の連打、3香の攻めです。", nc(s) + "3香で押し切ります。"]),
          b: seen["香"] === 3 ? pick(i, "skb", ["残る" + q("香") + "はあと一枚だけ、誰が持っているかが勝負の分かれ目です。", "三枚の" + q("香") + "で押し切る3香は、王で止められない強力な攻め筋です。"]) : "三枚の" + q("香") + "で押し切る3香は、王で止められない強力な攻め筋です。"});
        if (kk) ev.push({ty: "KAKARI", pr: 75, a: pick(i, "kk", [nm(ptOf(s)) + "の" + q(k) + "に、" + nm(s) + "も" + q(k) + "で応えます。", nm(s) + "も" + q(k) + "で攻めます。"]),
          b: pick(i, "kkb", ["かかり応えの形です。" + q(k) + "が場に増えていきます。", "相方のかかりに応えました。かかり応えです。", "掛かりものがあれば" + q("し") + "はいらないと言われるとおり、かかりの駒を軸に攻め切ります。"])});
        else if (k === "し" && myFirst && atk.some(h => h.seat === ptOf(s) && h.koma === "し")) ev.push({ty: "SHI_JOIN", pr: 58, a: pick(i, "sj", [nm(s) + "も" + q(k) + "で続きます。", nc(s) + q(k) + "で攻めます。"]), b: pick(i, "sjb", ["し攻めに乗りました。", "組で" + q("し") + "の攻めを続けています。"])});
        if (!atk.length) ev.push({ty: "OPENING", pr: 50, a: pick(i, "oa", [(s === rec.parent ? "親は" : nm(s) + "は") + q(k) + "から攻めます。", "打ち出しは" + q(k) + "です。", nc(s) + q(k) + "の打ち出しです。"]), b: opn(i, s, k)});
        else if (myFirst && atk.length < 4 && !kk && ["金", "銀", "馬", "香"].includes(k)) ev.push({ty: "OPEN_SIG", pr: 48, a: nc(s) + q(k) + "で攻めます。", b: opn(i, s, k)});
        if (run) ev.push({ty: "RUN", pr: 55, a: pick(i, "ru", [nc(s) + "また" + q(k) + "です。", nc(s) + "続けて" + q(k) + "です。"]),
          b: k === "香" ? pick(i, "rub", [q(k) + "は王でも切れません。", "切れない" + q("香") + "で、攻めの番を握っています。"]) : pick(i, "rub", [q(k) + "は王でも切れません。", "し攻めが続きます。"])});
        atk.push({seat: s, koma: k}); pend = {seat: s, koma: k}; passes = 0; through = null;
      } else if (a.type === "pass") {
        if (pend && G.team(pend.seat) === G.team(s) && pend.seat !== s && ppass < 2) ev.push({ty: "PARTNER_PASS", pr: 40, a: pick(i, "pp", [nm(s) + "はなし、相方の攻めを通しました。", nc(s) + "ここは受けずに見送ります。", nc(s) + "味方の攻めをそのまま通します。"]),
          b: pick(i, "ppb", ["味方の攻めは受けずに通すのがごいたの基本です。", "相方に攻めの番を預けて、上がりを任せています。"])});
        passes++; if (passes === 3 && pend) { const ps = pend.seat;
          ev.push(size[ps] === 2 ? {ty: "REACH_THRU", pr: 82, a: pick(i, "ta", ["誰も受けません。", "リーチの攻めが通りました。"]), b: pick(i, "tb", [nm(ps) + "の上がりです。", "通りました。" + nm(ps) + "の上がりです。"])}
            : {ty: "PASS_ALL", pr: 45, a: pick(i, "pa", ["誰も受けません。", "全員なしです。", "攻めが通りました。"]), b: pick(i, "pb", [nm(ps) + "がもう一度攻めます。", nm(ps) + "が伏せて、もう一度攻めます。"])});
          through = pend; pend = null; }
      }
      if (king === 2 && kingBy[0] !== s && G.team(kingBy[0]) === G.team(s)) ev.push({ty: "HARIMA", pr: 86, a: pick(i, "hm", ["相方からも王が出ました。", "二枚目の王は味方の手元にありました。"]),
        b: pick(i, "hmb", ["味方同士で王を一枚ずつ持つ、いわゆるはりま王でした。", "両方の王が同じ組にあったことで、主導権を握りやすい展開でした。"])});
      if (king && !ev.some(e => /KING|SURE|FINISH|DOUBLE|HARIMA/.test(e.ty))) ev.push(king === 2 ? {ty: "LAST_KING", pr: 85, a: "二枚目の王が出ました。", b: "これで王は二枚とも出ました。もう王では切れません。"}
        : {ty: "FIRST_KING", pr: 60, a: "王が出ました。", b: "見えている王は、これで一枚です。"});
      if (pub && k !== "王" && k !== "し" && seen[k] === G.KOMA_COUNT[k] && !ev.some(e => /SURE|FINISH|DOUBLE/.test(e.ty))) ev.push({ty: "EXHAUST", pr: 60, a: pick(i, "xa", [q(k) + "は" + VCM.NUM[G.KOMA_COUNT[k]] + "枚とも出ました。", "これで" + q(k) + "は出切りました。"]),
        b: a.type === "attack" && cut(k) ? pick(i, "xb", ["同じ" + q(k) + "は出切りました。ここからは王で切るしかありません。", "もう" + q(k) + "は誰の手にも残っていません。"]) : "もう" + q(k) + "は誰の手にも残っていません。"});
      const n1 = G.nextSeat(s), n2 = G.nextSeat(n1), near = Math.min(size[n1], size[n2]), unk = Object.keys(G.KOMA_COUNT).filter(x => (seen[x] || 0) < G.KOMA_COUNT[x]).length;
      if (!late && rest > 0 && near >= 1 && near <= 2 && unk <= 5) { ev.push({ty: "TESAKO", pr: 56, a: pick(i, "te", ["盤上に駒が出尽くしてきました。", "駒が出尽くして、先が見えてきました。"]),   /* 手さこ: 出切った駒が 3 種以上（手の内の駒の種類が限られる）で、次か次の次の人が手駒 2 枚以下（上がりが見える）・1 局 1 回 */
        b: pick(i, "teb", ["どう打っても上がりが見えてくる、手さこの場面です。", "手の内に残る駒の種類が限られ、誰が何を持っているかが見えてきます。"])}); }
      ev.sort((x, y) => y.pr - x.pr);
      const GAP = dn === "rule" ? 2 : 4, c = ev.find(e => dn === "cine" ? e.pr >= 80 : e.pr >= 55 ? (e.pr >= 80 || !(i - (last[e.ty] == null ? -9 : last[e.ty]) < GAP)) : i - lastCue >= GAP);   /* v249.28 DN: 勝負所だけ＝優先 80 以上・ルール解説つき＝間を 1 手に詰める */   /* 優先 55 以上・同じ種は 3 手の間を空ける（80 以上は除く）・低い物は前 3 手に実況が無い時だけ */
      out.mv[i] = c ? {ty: c.ty, a: c.a, b: c.b} : null;
      if (c) { last[c.ty] = i; lastCue = i; if (c.ty === "PARTNER_PASS") ppass++; if (c.ty === "TESAKO") late = true; }
    }
    if (!res || n < rec.moves.length) out.end = {ty: "PARTIAL", a: "記録はここまでです。", b: "この後の手は記録にありません。"};
    else if (res.draw || !res.winner) out.end = {ty: "DRAW", a: pick(n, "da", ["流局です。", "ここで流局です。"]), b: pick(n, "db", ["点は動きません。", "この局は点が入りません。"])};
    else { const sc = vidScore(rec, me, "end", 1), w = res.winner, wk = res.koma ? q(res.koma) + "で" : "", lose = pts && sc.win ? sc.a[G.team(w) === G.team(me) ? 1 : 0] : -1;
      if (lose === 0) out.end = {ty: "DORO", a: pick(n, "do", [sc.a[G.team(w) === G.team(me) ? 0 : 1] + "対0、" + tm(w) + "の完封勝ちです。", "相手に1点も許さない完封、見事などろ勝ちです。"]),
        b: pick(n, "dob", ["相手に10点も取らせない勝ちを、ごいたではどろと呼びます。", "終始主導権を握り続けた試合でした。"])};
      else out.end = {ty: "ROUND_WIN", a: pick(n, "wa", [nm(w) + "が" + wk + "上がり、", wk ? nc(w) + wk + "上がり、" : nm(w) + "が上がり、"]) + (res.pts || 0) + "点です。",
        b: sc.win ? pick(n, "wb", ["これで" + sc.win + "の勝ちです。", sc.win + "が試合に勝ちました。"]) : res.dbl && !(out.mv[n - 1] && out.mv[n - 1].ty === "DOUBLE") ? pick(n, "wb", ["同じ駒の組での上がりで、点は倍です。", "伏せた駒と同じ駒で上がったので、点は倍です。"])
          : pts ? "あなた組あと" + Math.max(0, sc.tg - sc.a[0]) + "点、相手組あと" + Math.max(0, sc.tg - sc.a[1]) + "点。" : tm(w) + "の上がりです。"}; }
    mm[key] = out; return out;
  }
  const VSAY = {RATE: 1.15, GAP: 250, PAUSE_MS: 800, RD: [["3香", "さんごん"], ["王玉", "おうだま"], ["上家", "かみちゃ"], ["下家", "しもちゃ"], ["「王」", "おう"], ["「飛」", "ひ"], ["「角」", "かく"], ["「金」", "きん"], ["「銀」", "ぎん"], ["「馬」", "ばっこ"], ["「香」", "ごん"], ["「し」", "し"],
    ["王切り", "おうぎり"], ["かかり応え", "かかりごたえ"], ["相方", "あいかた"], ["先取", "せんしゅ"], ["手駒", "てごま"]]};
  function vidSayVoices() { try { if (typeof speechSynthesis === "undefined" || typeof SpeechSynthesisUtterance !== "function") return []; return speechSynthesis.getVoices().filter(v => /^ja/i.test(v.lang || "")); } catch { return []; } }
  function vidSayText(t) { let s = String(t || ""); VSAY.RD.forEach(([a, b]) => { s = s.split(a).join(b); }); return s; }
  function vidSayCues(recs, plan) {   /* 字幕の 2 行を読む時刻（ms）: 実況は字幕が出る時・解説は実況の後（読む間の中に収まる） */
    const out = [];
    plan.seg.forEach(s => { if (!s.cm || s.cm.u) return; const rec = recs[s.ri], a0 = s.kind === "move" ? vidLandMs(rec.moves[s.upto - 1].action.type, s.base, true) + VCM.PRE : s.kind === "intro" ? VCM.INTRO0 : VCM.END0;
      if (s.cm.a) out.push({t: s.t0 + a0, w: 0, x: s.cm.a});
      if (s.cm.b) out.push({t: s.t0 + a0 + (s.cm.a || "").length * 1000 / VCM.CPS + VSAY.GAP, w: 1, x: s.cm.b}); });
    return out;
  }
  function vidSayWire(video, cues, on) {   /* 再生の時刻で順に読む。シーク・止める・終わりで切る。戻り値は止める関数 */
    let last = -1, spokeAt = -1e9;   /* v249.8 VP: spokeAt＝最後に読み始めた時（performance.now）。iOS は読み始めで動画を止めるので、その直後の一時停止では切らない */
    const stop = () => { try { if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel(); } catch { /* 声の口が無い端末 */ } };
    const say = c => { const vs = vidSayVoices(); if (!vs.length) return; const m = vidSayMain(), o = vs.filter(x => x !== m), u = new SpeechSynthesisUtterance(vidSayText(c.x)), v = c.w === 1 && o.length && !vidSaySel ? o[0] : m;
      u.lang = "ja-JP"; u.voice = v; u.rate = VSAY.RATE; u.pitch = c.w === 1 && v === m ? 0.8 : 1; try { if (speechSynthesis.paused) speechSynthesis.resume(); speechSynthesis.speak(u); spokeAt = performance.now(); } catch { /* 声の口が無い端末 */ } };   /* 解説は 2 つ目の声（無ければ低めの声） */
    video.addEventListener("timeupdate", () => { if (!on() || video.paused) return; const t = video.currentTime * 1000; cues().forEach(c => { if (c.t > last && c.t <= t) say(c); }); last = t; });
    video.addEventListener("seeking", () => { stop(); last = video.currentTime * 1000; });
    video.addEventListener("play", () => { last = video.currentTime * 1000 - 1; });
    video.addEventListener("pause", () => { if (on() && !video.ended && performance.now() - spokeAt < VSAY.PAUSE_MS) { try { const p = video.play(); if (p && p.catch) p.catch(() => {}); } catch { /* 続けられない時は止まったまま（読みは続く） */ } return; } stop(); });
    video.addEventListener("ended", stop);
    return stop;
  }
  let vidSaySel = "", vidSayAu = null;
  function vidSayMain() { const vs = vidSayVoices(); return vs.find(v => v.name === vidSaySel) || vs.find(v => v.default) || vs[0] || null; }
  function vidSayPrime(on) {   /* v249.9 VQ: 指で触った時に、音の種類を再生にして無音を一瞬鳴らす（iOS の消音モードでも読み上げを鳴らす）。on=false で auto に戻す */
    try { const as = /** @type {any} */ (navigator).audioSession; if (as) as.type = on ? "playback" : "auto"; } catch { /* Audio Session API が無い端末 */ }
    if (!on) return;
    try { if (!vidSayAu) { const n = 400, b = new ArrayBuffer(44 + n * 2), d = new DataView(b), w = (o, s) => { for (let i = 0; i < s.length; i++) d.setUint8(o + i, s.charCodeAt(i)); };
        w(0, "RIFF"); d.setUint32(4, 36 + n * 2, true); w(8, "WAVEfmt "); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 16000, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, "data"); d.setUint32(40, n * 2, true);
        vidSayAu = new Audio(URL.createObjectURL(new Blob([b], {type: "audio/wav"}))); }
      const p = vidSayAu.play(); if (p && p.catch) p.catch(() => {}); } catch { /* 鳴らせない端末 */ }
  }
  function vidSayHello(note) {   /* v249.8 VP: 入り切りを入れた時（指で触った時）に一度読む。止められたら理由を note に */
    const vs = vidSayVoices(); if (!vs.length) return;
    try { const u = new SpeechSynthesisUtterance("読み上げを入れました"); u.lang = "ja-JP"; u.voice = vidSayMain(); u.rate = VSAY.RATE;
      u.onerror = e => { const r = e && e.error ? String(e.error) : ""; if (r && r !== "interrupted" && r !== "canceled") note("この端末では読み上げが止められました（" + r + "）。端末の設定で読み上げを使えるか確かめてください。"); };
      if (speechSynthesis.paused) speechSynthesis.resume(); speechSynthesis.speak(u); } catch { note("この端末では読み上げを使えませんでした。"); }
  }
  function vidVoLoad() {   /* パックを 1 度だけ読む。頭は "GVO1"・u32（頭の JSON の長さ）・JSON {credit, a: {文: [位置, 長さ, ms]}, b: {…}}・MP3 を並べた物 */
    if (!VVO.p) VVO.p = fetch(VVO.URL).then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error("vo " + r.status)))).then(async b => {
      const c = await vidVoCheck(b); VVO.buf = b; VVO.off = c.off; VVO.hd = c.hd; return c.hd; }).catch(e => { VVO.p = null; VVO.bad = true; throw e; });
    return VVO.p;
  }
  function vidVoEntOk(e, len) { return Array.isArray(e) && e.length === 3 && Number.isSafeInteger(e[0]) && e[0] >= 0 && Number.isSafeInteger(e[1]) && e[1] > 0 && Number.isFinite(e[2]) && e[2] >= 0 && e[0] + e[1] <= len; }
  async function vidVoCheck(b) {
    if (VVO.BYTES && b.byteLength !== VVO.BYTES) throw new Error("vo size");
    const cs = globalThis.crypto && globalThis.crypto.subtle;
    if (VVO.SHA256 && cs && typeof cs.digest === "function") { const hex = Array.from(new Uint8Array(await cs.digest("SHA-256", b)), x => x.toString(16).padStart(2, "0")).join(""); if (hex !== VVO.SHA256) throw new Error("vo sha256"); }
    const u = new Uint8Array(b), dv = new DataView(b); if (b.byteLength < 8 || String.fromCharCode(u[0], u[1], u[2], u[3]) !== "GVO1") throw new Error("vo magic");
    const n = dv.getUint32(4, true); if (n === 0 || n > VVO.MAX_HEAD || 8 + n > b.byteLength) throw new Error("vo head len");
    const hd = GoitaSec.safeJsonParse(new TextDecoder().decode(u.subarray(8, 8 + n))), len = b.byteLength - 8 - n, obj = x => !!x && typeof x === "object" && !Array.isArray(x);
    if (!obj(hd) || !obj(hd.a) || !obj(hd.b)) throw new Error("vo head");
    for (const d of [hd.a, hd.b]) for (const k of Object.keys(d)) if (!vidVoEntOk(d[k], len)) throw new Error("vo entry");
    return {hd, off: 8 + n};
  }
  function vidVoKeys(t, w) {   /* 1 行を「、」「。」で切り、長い順に部品を当てる。全部当たらなければ null（その行は字幕だけ） */
    const d = VVO.hd && VVO.hd[w ? "b" : "a"], s = String(t || ""); if (!d || !s) return null;
    const ps = s.match(/[^、。]*[、。]/g) || []; if (ps.join("") !== s) return null;
    const out = []; for (let i = 0; i < ps.length;) { let j = ps.length; while (j > i && !Object.prototype.hasOwnProperty.call(d, ps.slice(i, j).join(""))) j--; if (j === i) return null; out.push(ps.slice(i, j).join("")); i = j; }
    return out;
  }
  function vidVoMs(ks, w) { const d = VVO.hd[w ? "b" : "a"]; return ks.reduce((s, k) => s + d[k][2], 0) + VVO.GAP * (ks.length - 1); }
  function vidVoSeg(c, a0) {   /* 区切りの声: a＝実況の部品・b＝解説の部品・a0＝読み始め・tb＝解説の始め（a0 から）・ms＝読む間 */
    if (!VVO.hd || !c) return null;
    const ka = c.a ? vidVoKeys(c.a, 0) : null, kb = c.b ? vidVoKeys(c.b, 1) : null; if (!ka && !kb) return null;
    const ma = c.a ? (ka ? vidVoMs(ka, 0) : c.a.length * 1000 / VCM.CPS) : 0, mb = c.b ? (kb ? vidVoMs(kb, 1) : c.b.length * 1000 / VCM.CPS) : 0, tb = c.a ? ma + VVO.GAPB : 0;
    return {a: ka, b: kb, a0, tb, ms: Math.max(VCM.MIN, tb + mb) + VCM.GAP};
  }
  function vidVoJobs(plan) { const out = []; plan.seg.forEach(s => { const v = s.vo; if (!v) return; [[v.a, 0, 0], [v.b, 1, v.tb]].forEach(([ks, w, off]) => { if (!ks) return; let t = s.t0 + v.a0 + off; ks.forEach(k => { out.push({k, w, t}); t += VVO.hd[w ? "b" : "a"][k][2] + VVO.GAP; }); }); }); return out; }
  async function vidVoPrep(plan) {   /* 使う部品だけ MP3 を解いておく（48 kHz・混ぜる先の速さは AudioBufferSourceNode が合わせる） */
    if (!VVO.hd) return 0; let oc = null, n = 0;
    for (const j of vidVoJobs(plan)) { const key = (j.w ? "b" : "a") + j.k; if (VVO.dec.has(key)) continue;
      if (!oc) oc = new OfflineAudioContext(1, 1, VMP4.SR);
      const e = VVO.hd[j.w ? "b" : "a"][j.k]; const ab = await oc.decodeAudioData(VVO.buf.slice(VVO.off + e[0], VVO.off + e[0] + e[1])).catch(() => null); if (ab) n++;
      VVO.dec.set(key, ab); }
    return n;
  }
  const VMIX = {DUCK: 0.5, PRE: 0.03, POST: 0.04, RAMP: 0.03};
  function vidMixBus(ac, dest, plan, a0, mix, vo) {
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.12; const post = ac.createGain(); post.gain.value = Math.pow(10, -(-lim.threshold.value) * (1 - 1 / lim.ratio.value) * 0.6 / 20); lim.connect(post); post.connect(dest);   /* 仕様の自動の持ち上げ（makeup gain）を打ち消す */
    const vg = ac.createGain(), sg = ac.createGain(); vg.gain.value = mix.v; sg.gain.value = mix.s; vg.connect(lim); sg.connect(lim);
    let nd = 0;
    if (vo && mix.s > 0) { const iv = []; vidVoJobs(plan).forEach(j => { const ab = VVO.dec.get((j.w ? "b" : "a") + j.k); if (ab) iv.push([j.t / 1000 - VMIX.PRE, j.t / 1000 + ab.duration + VMIX.POST]); });
      iv.sort((x, y) => x[0] - y[0]); const mg = []; iv.forEach(x => { const l = mg[mg.length - 1]; if (l && x[0] <= l[1] + 2 * VMIX.RAMP) l[1] = Math.max(l[1], x[1]); else mg.push(x.slice()); });
      const lo = mix.s * VMIX.DUCK; sg.gain.setValueAtTime(mix.s, a0);
      mg.forEach(([t0, t1]) => { const s0 = a0 + Math.max(0, t0); sg.gain.setValueAtTime(mix.s, s0); sg.gain.linearRampToValueAtTime(lo, s0 + VMIX.RAMP); sg.gain.setValueAtTime(lo, a0 + t1); sg.gain.linearRampToValueAtTime(mix.s, a0 + t1 + VMIX.RAMP); nd++; }); }
    return {v: vg, s: sg, nd, lim};
  }
  function vidVoMix(ac, dest, plan, a0) {   /* 声を ac に並べる。a0＝動画の 0 秒の ac の時刻（秒）。戻り値は並べた数 */
    let n = 0; vidVoJobs(plan).forEach(j => { const ab = VVO.dec.get((j.w ? "b" : "a") + j.k); if (!ab) return; const src = ac.createBufferSource(), g = ac.createGain(); g.gain.value = VVO.GAIN; src.buffer = ab; src.connect(g); g.connect(dest); src.start(a0 + j.t / 1000); n++; });
    return n;
  }
  const VCARD = {MS: 900, FADE: 220};
  function vidCardOf(recs, me, vv, from) {
    const r0 = recs[0], one = recs.length === 1; let hl;
    try { const tys = new Set(); recs.forEach(r => { const sc = vidCmScript(r, me, vv); [sc.intro, sc.end, ...sc.mv].forEach(c => { if (c) tys.add(c.ty); }); }); const h = VPOST_HL.find(x => tys.has(x[0])); hl = h ? h[1] : ""; } catch { hl = ""; }
    const sc = vidScore(r0, me, "intro", 0), pts = sc.known && !!r0.scoresBefore;
    return {l1: one ? "第" + (r0.gameNo || 1) + "局" + (from ? "・第" + (from + 1) + "手から" : "") : "全 " + recs.length + " 局の試合", l2: hl ? "見どころ：" + hl : "対局のハイライト",
      l3: pts ? "あなた組 " + sc.b[0] + " ― 相手組 " + sc.b[1] + (sc.tg ? "（" + sc.tg + "点先取）" : "") : ""};
  }
  function vidCard(ctx, w, h, C, cd, t) {
    const a = t <= VCARD.MS - VCARD.FADE ? 1 : Math.max(0, (VCARD.MS - t) / VCARD.FADE); if (!(a > 0)) return;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = a; ctx.fillStyle = C.bg; ctx.fillRect(0, 0, w, h);
    const u = Math.min(w, h), SERIF = '"Hiragino Mincho ProN", serif'; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.strokeStyle = C.kin; ctx.lineWidth = Math.max(2, u * 0.004); ctx.strokeRect(u * 0.05, u * 0.05, w - u * 0.1, h - u * 0.1);
    ctx.fillStyle = C.gin; ctx.font = Math.round(u * 0.035) + "px " + SERIF; ctx.fillText("ごいた", w / 2, h * 0.3);
    ctx.fillStyle = C.kin; ctx.font = "700 " + Math.round(u * 0.08) + "px " + SERIF; ctx.fillText(cd.l1, w / 2, h * 0.42, w * 0.86);
    ctx.fillStyle = C.fg; ctx.font = "700 " + Math.round(u * 0.045) + "px " + SERIF; ctx.fillText(cd.l2, w / 2, h * 0.54, w * 0.86);
    if (cd.l3) { ctx.fillStyle = C.gin; ctx.font = Math.round(u * 0.036) + "px sans-serif"; ctx.fillText(cd.l3, w / 2, h * 0.64, w * 0.86); }
    ctx.restore();
  }
  function vidThumb(recs, me, m, onDone) {   /* サムネイル（PNG）: 平面の 1 枚目の絵＋カード。3D の動画でも平面で描く */
    const lay = vidLayout(m.asp), cv = document.createElement("canvas"); cv.width = lay.w; cv.height = lay.h; const ctx = cv.getContext("2d"), C = vidColors();
    const plan = vidPlan(recs, "normal", null, m.from, null, m.cp); vidPaint(ctx, C, lay, recs, plan.seg[0], {me, redact: m.redact});
    vidCard(ctx, lay.w, lay.h, C, m.card || vidCardOf(recs, me, vidVis(m.redact), m.from), 0);
    cv.toBlob(b => { if (!b) return; const fn = "goita_thumb_" + vidStamp() + ".png"; downloadBlob(b, fn); if (onDone) onDone(fn); }, "image/png");
  }
  function vidCueKey(ri, kind, upto) { return ri + ":" + (kind === "move" ? upto : kind); }
  function vidCueEdit(cm, ri, kind, upto, c) {
    const cu = cm && cm.cu; if (!cu) return c; const k = vidCueKey(ri, kind, upto), t = kind === "move" ? cu.add[k] : "";
    if (t) return {ty: "USER", a: String(t).slice(0, VCUE.MAX), b: "", u: true};
    return cu.off.has(k) ? null : c;
  }
  const VCUE = {MAX: 40};
  const VTC = {VER: 1, CREDIT: VTC_CREDIT, NAME: ["ずんだもん", "四国めたん"], ROLE: ["実況", "解説"], BAND: 0.18, HOP: 10, WIN: 20, GATE: 0.003981, REF_MIN: 0.015, ATT: 20, REL: 40, UP1: 0.18, DN1: 0.10, UP2: 0.58, DN2: 0.42, SIL: 3,
    LEAD: 80, HOLD: 350, TAIL: 180, BOB: 0.006, BL_MIN: 3000, BL_VAR: 3000, BL_ON: 20, BL_OFF: 120, ENV_MAX: 900,
    M: [{w: 300, h: 380, sw: 300, sh: 444, eye: [56, 121, 137, 64, 0, 380], m1: [105, 184, 42, 40, 139, 380], m2: [105, 184, 42, 40, 183, 380]}, {w: 300, h: 380, sw: 300, sh: 461, eye: [71, 75, 145, 81, 0, 380], m1: [131, 154, 36, 32, 147, 380], m2: [131, 154, 36, 32, 185, 380]}],
    SRC: ["data:image/webp;base64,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", "data:image/webp;base64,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"],
    img: null, p: null, bad: false, env: new Map(), sc: null, sx: null, diag: {an: 0, hit: 0, prep: 0, comp: 0, full: 0, t: -1}};
  function vidTcModeOf(v) { return v === "speaker" || v === "both" ? v : "off"; }
  function vidTcLoad() {
    if (VTC.p) return VTC.p;
    VTC.p = Promise.all(VTC.SRC.map((src, i) => new Promise(res => { const im = new Image(); im.onload = () => res(im.naturalWidth === VTC.M[i].sw && im.naturalHeight === VTC.M[i].sh ? im : null); im.onerror = () => res(null); im.src = src; })))
      .then(ims => { if (ims.every(Boolean)) { VTC.img = ims; return true; } VTC.bad = true; return false; }, () => { VTC.bad = true; return false; });
    return VTC.p;
  }
  function vidTcAnalyze(chs, sr) {
    const len = chs[0].length, hop = Math.max(1, Math.round(sr * VTC.HOP / 1000)), win = Math.max(hop, Math.round(sr * VTC.WIN / 1000)), n = Math.max(1, Math.ceil(len / hop)), nc = chs.length;
    const rms = new Float32Array(n), over = [];
    for (let i = 0; i < n; i++) { const a = i * hop, b = Math.min(len, a + win); let s = 0;
      for (let c = 0; c < nc; c++) { const d = chs[c]; for (let j = a; j < b; j++) s += d[j] * d[j]; }
      const r = b > a ? Math.sqrt(s / ((b - a) * nc)) : 0; rms[i] = r; if (r > VTC.GATE) over.push(r); }
    const m = new Uint8Array(n), l = new Uint8Array(n);
    if (!over.length) return {m, l, n, ref: 0};
    over.sort((x, y) => x - y);
    const ref = Math.max(VTC.REF_MIN, over[Math.min(over.length - 1, Math.floor(over.length * 0.9))]), ka = 1 - Math.exp(-VTC.HOP / VTC.ATT), kr = 1 - Math.exp(-VTC.HOP / VTC.REL);
    let y = 0, st = 0, sil = 0;
    for (let i = 0; i < n; i++) { const quiet = !(rms[i] > VTC.GATE), x = quiet ? 0 : Math.min(1, rms[i] / ref);
      y += (x > y ? ka : kr) * (x - y); sil = quiet ? sil + 1 : 0;
      if (sil >= VTC.SIL) st = 0;
      else if (st === 0) { if (y >= VTC.UP2) st = 2; else if (y >= VTC.UP1) st = 1; }
      else if (st === 1) { if (y >= VTC.UP2) st = 2; else if (y <= VTC.DN1) st = 0; }
      else if (y <= VTC.DN1) st = 0; else if (y <= VTC.DN2) st = 1;
      m[i] = st; l[i] = Math.round(Math.max(0, Math.min(1, y)) * 255); }
    return {m, l, n, ref};
  }
  function vidTcEnv(key, ab) {
    const k = JSON.stringify([VVO.SHA256.slice(0, 12), VTC.VER, key, ab.sampleRate]), hit = VTC.env.get(k);
    if (hit) { VTC.diag.hit++; return hit; }
    const chs = []; for (let c = 0; c < ab.numberOfChannels; c++) chs.push(ab.getChannelData(c));
    const e = vidTcAnalyze(chs, ab.sampleRate); VTC.diag.an++;
    if (VTC.env.size >= VTC.ENV_MAX) VTC.env.delete(VTC.env.keys().next().value);
    VTC.env.set(k, e);
    return e;
  }
  function vidTcKey(plan) {
    let h = 0x811c9dc5; const add = s => { for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); };
    vidVoJobs(plan).forEach(j => add(j.w + "|" + j.k + "|" + j.t + ";")); add(String(plan.total));
    return (h >>> 0).toString(36) + ":" + plan.seg.length;
  }
  function vidTcPrepare(plan) {
    if (!VVO.hd || !plan) return null;
    const by = [[], []], key = vidTcKey(plan); let n = 0;
    vidVoJobs(plan).forEach(j => { const dk = (j.w ? "b" : "a") + j.k, ab = VVO.dec.get(dk); if (!ab) return;
      by[j.w ? 1 : 0].push({t0: j.t, t1: j.t + ab.duration * 1000, env: vidTcEnv(dk, ab)}); n++; });
    if (!n) return null;
    const vis = by.map(ev => { ev.sort((a, b) => a.t0 - b.t0); const out = []; ev.forEach(e => { const l = out[out.length - 1]; if (l && e.t0 - l[2] < VTC.HOLD) { l[1] = Math.max(l[1], e.t1 + VTC.TAIL); l[2] = Math.max(l[2], e.t1); } else out.push([e.t0 - VTC.LEAD, e.t1 + VTC.TAIL, e.t1]); }); return out; });
    const bl = [0, 1].map(w => { let s = (Math.imul(parseInt(key, 36) | 0, 2654435761) + w * 0x9e3779b9) | 0; const rnd = () => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x6d2b79f5) | 0; return ((s >>> 8) & 0xffff) / 65536; };
      const out = []; for (let t = 1200 + rnd() * VTC.BL_VAR; t < plan.total; t += VTC.BL_MIN + rnd() * VTC.BL_VAR) out.push(Math.round(t)); return out; });
    VTC.diag.prep++;
    return {key, by, vis, bl, total: plan.total, n};
  }
  function vidTcFind(a, t, f) { let lo = 0, hi = a.length - 1, r = -1; while (lo <= hi) { const mid = (lo + hi) >> 1; if (f(a[mid]) <= t) { r = mid; lo = mid + 1; } else hi = mid - 1; } return r; }
  function vidTcSample(T, t, mode, calm) {
    return [0, 1].map(w => {
      const ev = T.by[w], i = vidTcFind(ev, t, e => e.t0); let mouth = 0, lv = 0, talk = false, ph = 0;
      for (let j = i; j >= 0 && j > i - 4; j--) { const e = ev[j]; if (t >= e.t1) continue;
        const u = (t - e.t0) / VTC.HOP, k = Math.floor(u); if (k < 0 || k >= e.env.n) { talk = true; continue; }
        const l0 = e.env.l[k], l1 = e.env.l[Math.min(e.env.n - 1, k + 1)], lx = (l0 + (l1 - l0) * (u - k)) / 255;
        talk = true; mouth = Math.max(mouth, e.env.m[k]); if (lx >= lv) { lv = lx; ph = (t - e.t0) / 1000 * 9 + j * 1.7; } }
      const vi = vidTcFind(T.vis[w], t, x => x[0]), vis = mode === "both" || (vi >= 0 && t < T.vis[w][vi][1]);
      const bi = vidTcFind(T.bl[w], t, x => x), bu = bi >= 0 ? t - T.bl[w][bi] : -1;
      return {vis, mouth, eye: !calm && bu >= VTC.BL_ON && bu < VTC.BL_OFF ? 1 : 0, talk, lv, dy: calm ? 0 : -VTC.BOB * lv * (0.5 + 0.5 * Math.sin(ph))};
    });
  }
  function vidTcFigure(ctx, w, st, x, y, hgt) {
    const im = VTC.img[w], M = VTC.M[w], s = hgt / M.h, yy = y + st.dy * hgt;
    ctx.drawImage(im, 0, 0, M.w, M.h, x, yy, M.w * s, hgt);
    const part = p => ctx.drawImage(im, p[4], p[5], p[2], p[3], x + p[0] * s, yy + p[1] * s, p[2] * s, p[3] * s);
    if (st.eye) part(M.eye);
    if (st.mouth === 1) part(M.m1); else if (st.mouth === 2) part(M.m2);
  }
  function vidTcRects(w, h) {
    const bh = Math.round(h * VTC.BAND), ch = h - bh, k = ch / h, dw = Math.round(w * k), fh = Math.round(bh * 0.9), fy = h - fh, pad = Math.round(Math.min(w, h) * 0.018);
    const fw = i => Math.round(VTC.M[i].w * fh / VTC.M[i].h);
    return {band: [0, ch, w, bh], content: [Math.round((w - dw) / 2), 0, dw, ch], fig: [[pad, fy, fw(0), fh], [w - pad - fw(1), fy, fw(1), fh]], pad};
  }
  function vidTcBand(ctx, w, h, C, st) {
    const R = vidTcRects(w, h), b = R.band, fs = Math.max(13, Math.min(Math.round(b[3] * 0.13), Math.floor((w - 2 * (R.fig[0][2] + 3 * R.pad)) / 14))), cs = Math.max(12, Math.round(Math.min(w, h) * 0.022));
    ctx.fillStyle = C.panel; ctx.fillRect(b[0], b[1], b[2], b[3]); ctx.fillStyle = C.line; ctx.fillRect(b[0], b[1], b[2], 2);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high"; ctx.textBaseline = "middle";
    [0, 1].forEach(i => { if (!st[i].vis) return; const f = R.fig[i]; vidTcFigure(ctx, i, st[i], f[0], f[1], f[3]);
      const nx = i ? f[0] - R.pad : f[0] + f[2] + R.pad, ny = b[1] + b[3] * 0.34; ctx.textAlign = i ? "right" : "left";
      ctx.font = "700 " + fs + "px sans-serif"; ctx.fillStyle = st[i].talk ? C.kin : C.fg; ctx.fillText((st[i].talk ? "♪ " : "") + VTC.NAME[i], nx, ny);
      ctx.font = Math.round(fs * 0.82) + "px sans-serif"; ctx.fillStyle = C.gin; ctx.fillText(VTC.ROLE[i], nx, ny + fs * 1.35); });
    ctx.textAlign = "center"; ctx.font = cs + "px sans-serif"; ctx.fillStyle = C.fg;
    const cy = b[1] + b[3] * 0.72, mw = w - 2 * (R.fig[0][2] + 2 * R.pad);
    ctx.fillText(VVO.CREDIT, w / 2, cy, mw); ctx.fillText(VTC.CREDIT, w / 2, cy + cs * 1.4, mw);
    return R;
  }
  function vidTcCompose(ctx, w, h, C, T, t, s, mode, card, calm) {
    if (!T || !VTC.img || mode === "off") { vidVoCredit(ctx, w, h); return null; }
    if (card || (s && (s.q || s.hdr || s.sum))) { VTC.diag.full++; vidVoCredit(ctx, w, h); return null; }
    if (!VTC.sc) { VTC.sc = document.createElement("canvas"); VTC.sx = VTC.sc.getContext("2d"); }
    if (VTC.sc.width !== w || VTC.sc.height !== h) { VTC.sc.width = w; VTC.sc.height = h; }
    VTC.sx.setTransform(1, 0, 0, 1, 0, 0); VTC.sx.globalAlpha = 1; VTC.sx.drawImage(ctx.canvas, 0, 0, w, h, 0, 0, w, h);
    const st = vidTcSample(T, t, mode, calm == null ? _flipReduced() : !!calm);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    const R = vidTcRects(w, h), c = R.content;
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, w, h); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    ctx.drawImage(VTC.sc, 0, 0, w, h, c[0], c[1], c[2], c[3]);
    vidTcBand(ctx, w, h, C, st);
    ctx.restore(); VTC.diag.comp++; VTC.diag.t = t;
    return st;
  }
  function vidVoCredit(ctx, w, h) {   /* 画面の右下に声のクレジット（VOICEVOX の規約） */
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const fs = Math.max(12, Math.round(Math.min(w, h) * 0.022)), tx = VVO.CREDIT;
    ctx.font = fs + "px sans-serif"; ctx.textAlign = "right"; ctx.textBaseline = "middle"; const tw = ctx.measureText(tx).width, x = w - Math.round(fs * 0.6), y = h - Math.round(fs * 0.9);
    ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(x - tw - Math.round(fs * 0.4), y - Math.round(fs * 0.7), tw + Math.round(fs * 0.8), Math.round(fs * 1.4)); ctx.fillStyle = "rgba(255,255,255,0.9)"; ctx.fillText(tx, x, y); ctx.restore();
  }
  function vidMp4AscOk(a) { return !!a && a.length >= 2 && (a[0] >> 3) === 2 && (((a[0] & 7) << 1) | (a[1] >> 7)) === 3 && ((a[1] >> 3) & 15) === 2; }
  function vidFromOf(rec, kind, here) {
    if (kind === "here") return Math.max(0, Math.min(rec.moves.length - 1, here | 0));
    if (kind !== "late" && kind !== "hot") return 0;
    const size = {}; G.SEATS.forEach(s => { size[s] = ((rec.initialHands || {})[s] || []).length; });
    for (let i = 0; i < rec.moves.length; i++) { const m = rec.moves[i], a = m.action || {}; if (a.type !== "pass") size[m.seat]--;
      if (kind === "late" && G.SEATS.some(s => size[s] <= 4)) return Math.max(0, i - 1);
      if (kind === "hot" && a.type === "attack" && size[m.seat] <= 2) return Math.max(0, i - 1); }
    return 0;
  }
  const VQUIZ = {LEAD: 900, COUNT: 3000, TAIL: 700};
  function vidQuizOf(rec, me, k, v) {
    const n = vidMoveCount(rec); if (!(k >= 1 && k < n)) return null;
    const mine = {}, all = {}; G.SEATS.forEach(s => { mine[s] = s === me; all[s] = true; });
    return {k, qv: {h: mine, b: Object.assign({}, mine), end: false, cap: false, note: v.note}, av: {h: all, b: Object.assign({}, all), end: true, cap: !!v.cap, note: v.note}};
  }
  function vidQuizAt(rec, me, here) {   /* 止める手（第 N 手の前・N は 2 以上）の既定: 観戦で止めた所 → 勝負所（最初のリーチ）の後で自分の番 → 後半で自分の番 */
    const n = vidMoveCount(rec), ok = i => i >= 1 && i < n && rec.moves[i].seat === me && rec.moves[i].action.type !== "bury";
    if (here > 0 && here < n) return here + 1;
    for (let i = Math.max(1, vidFromOf(rec, "hot")); i < n; i++) if (ok(i)) return i + 1;
    for (let i = Math.max(1, Math.floor(n / 2)); i < n; i++) if (ok(i)) return i + 1;
    return Math.max(2, Math.min(n, vidFromOf(rec, "hot") + 1));
  }
  const VHUD = {K: ["王", "飛", "角", "金", "銀", "馬", "香", "し"]};
  function vidHudOf(rec, upto, vv, rv) {   /* v249.32 HD: 場に表で出た駒・見せている席の手駒と伏せ駒を数え、残りを出す。手駒の枚数は公開 */
    const st = rebuildState(rec, upto), seen = {}, add = k => { if (k) seen[k] = (seen[k] || 0) + 1; };
    G.SEATS.forEach(seat => { (st.board[seat] || []).forEach(row => { if (row.def && row.def.koma && (row.def.type !== "bury" || rv || vv.b[seat])) add(row.def.koma); if (row.atk) add(row.atk); });
      if (rv || vv.h[seat]) (st.hands[seat] || []).forEach(add); });
    const left = {}; VHUD.K.forEach(k => { left[k] = Math.max(0, (G.KOMA_COUNT[k] || 0) - (seen[k] || 0)); });
    return {left, reach: G.SEATS.filter(s => { const n = (st.hands[s] || []).length; return n > 0 && n <= 2 && st.phase !== "over"; })};
  }
  function vidHud(ctx, w, h, C, rec, s, o, dt) {
    const vv = vidVis(s.vv || o.redact), upto = s.kind === "intro" ? (s.from || 0) : s.upto, rv = s.kind === "end" && !!rec.result && !!vv.end, d = vidHudOf(rec, upto, vv, rv);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const u = Math.min(w, h), fs = Math.max(11, Math.round(u * 0.024)), pad = Math.round(u * 0.012);
    if (d.reach.length) { const a = _flipReduced() ? 0.5 : 0.35 + 0.3 * (0.5 + 0.5 * Math.sin((dt || 0) / 1000 * Math.PI * 1.6)); ctx.globalAlpha = a; ctx.strokeStyle = C.kin; ctx.lineWidth = Math.max(3, u * 0.009); ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, w - ctx.lineWidth, h - ctx.lineWidth); ctx.globalAlpha = 1; }
    const parts = VHUD.K.filter(k => d.left[k] > 0).map(k => k + " 残" + d.left[k]), t1 = parts.length ? "見えていない駒 " + parts.join(" ") : "全部の駒が見えています";
    const t2 = d.reach.length ? "リーチ: " + d.reach.map(x => seatDispFor(o.me, x) || x).join("・") : "";
    ctx.font = "600 " + fs + "px sans-serif"; ctx.textAlign = "right"; ctx.textBaseline = "middle";
    const tw = Math.min(w * 0.96, Math.max(ctx.measureText(t1).width, t2 ? ctx.measureText(t2).width : 0) + pad * 2), bh = (fs + pad) * (t2 ? 2 : 1) + pad * 0.6, x = w - u * 0.02, y = h * 0.15 + (s.ans ? u * 0.07 : 0);
    ctx.fillStyle = "rgba(10,14,12,.72)"; ctx.fillRect(x - tw, y, tw, bh); ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.strokeRect(x - tw, y, tw, bh);
    ctx.fillStyle = C.kinari; ctx.fillText(t1, x - pad, y + pad * 0.3 + (fs + pad) / 2, tw - pad * 2); if (t2) { ctx.fillStyle = C.kin; ctx.fillText(t2, x - pad, y + pad * 0.3 + (fs + pad) * 1.5, tw - pad * 2); }
    ctx.restore();
  }
  function vidQuizDraw(ctx, w, h, C, s, dt) {   /* 問いと数え（s.q）・答えの帯（s.ans） */
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const u = Math.min(w, h), SERIF = '"Hiragino Mincho ProN", serif'; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    if (s.hdr || s.sum) { ctx.fillStyle = C.bg; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = C.kin; ctx.lineWidth = Math.max(2, u * 0.004); ctx.strokeRect(u * 0.05, u * 0.05, w - u * 0.1, h - u * 0.1);   /* v249.33 AC */
      if (s.hdr) { ctx.fillStyle = C.kin; ctx.font = "700 " + Math.round(u * 0.07) + "px " + SERIF; ctx.fillText(s.hdr.l1, w / 2, h * 0.42, w * 0.86); ctx.fillStyle = C.fg; ctx.font = Math.round(u * 0.042) + "px " + SERIF; ctx.fillText(s.hdr.l2, w / 2, h * 0.54, w * 0.86); }
      else { ctx.fillStyle = C.kin; ctx.font = "700 " + Math.round(u * 0.06) + "px " + SERIF; ctx.fillText("実戦と別案の結末", w / 2, h * 0.3, w * 0.86); ctx.fillStyle = C.fg; ctx.font = "700 " + Math.round(u * 0.042) + "px " + SERIF;
        ctx.fillText(s.sum.a, w / 2, h * 0.44, w * 0.86); ctx.fillStyle = C.kinari; ctx.fillText(s.sum.b, w / 2, h * 0.54, w * 0.86); if (s.sum.c) { ctx.fillStyle = C.gin; ctx.font = Math.round(u * 0.03) + "px sans-serif"; ctx.fillText(s.sum.c, w / 2, h * 0.66, w * 0.86); } } }
    if (s.ai) { ctx.font = "600 " + Math.round(u * 0.028) + "px sans-serif"; const t = "AI の続き（参考）", tw = ctx.measureText(t).width + u * 0.04, bh = u * 0.05; ctx.fillStyle = "rgba(10,14,12,.8)"; ctx.fillRect(u * 0.03, h * 0.15, tw, bh); ctx.strokeStyle = C.gin; ctx.lineWidth = 1; ctx.strokeRect(u * 0.03, h * 0.15, tw, bh); ctx.fillStyle = C.gin; ctx.fillText(t, u * 0.03 + tw / 2, h * 0.15 + bh / 2 + 1); }
    if (s.q) { ctx.fillStyle = "rgba(10,14,12,.6)"; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = C.kin; ctx.font = "700 " + Math.round(u * 0.058) + "px " + SERIF; ctx.fillText("第" + (s.q.k + 1) + "手、" + s.q.who + "ならどう打つ？", w / 2, h * 0.34, w * 0.9);
      ctx.fillStyle = C.fg; ctx.font = Math.round(u * 0.04) + "px " + SERIF; ctx.fillText(s.q.ask, w / 2, h * 0.43, w * 0.9);
      const c = dt - VQUIZ.LEAD, cx = w / 2, cy = h * 0.6, r = u * 0.085;
      if (c >= 0 && c < VQUIZ.COUNT) { const sec = Math.floor(c / 1000), f = (c % 1000) / 1000;
        ctx.lineWidth = Math.max(3, u * 0.008); ctx.strokeStyle = C.hair; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = C.kin; ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - f)); ctx.stroke();
        ctx.fillStyle = C.kinari; ctx.font = "700 " + Math.round(r * 1.1) + "px " + SERIF; ctx.fillText(String(3 - sec), cx, cy + 2); }
      else if (c >= VQUIZ.COUNT) { ctx.fillStyle = C.kinari; ctx.font = "700 " + Math.round(u * 0.045) + "px " + SERIF; ctx.fillText("答え合わせ（全員の駒を公開します）", w / 2, cy, w * 0.9); } }
    if (s.ans) { ctx.font = "700 " + Math.round(u * 0.032) + "px " + SERIF; const tw = Math.min(w * 0.92, ctx.measureText(s.ans).width + u * 0.06), bh = u * 0.06, y = h * 0.15;
      ctx.fillStyle = "rgba(10,14,12,.82)"; ctx.fillRect(w / 2 - tw / 2, y - bh / 2, tw, bh); ctx.strokeStyle = C.kin; ctx.lineWidth = 2; ctx.strokeRect(w / 2 - tw / 2, y - bh / 2, tw, bh);
      ctx.fillStyle = C.kin; ctx.fillText(s.ans, w / 2, y + 1, tw - u * 0.03); }
    ctx.restore();
  }
  const VCMP = {HDR: 800, SUM: 3200};
  function vidAltFull(rec) {
    if (rec.result) return rec;
    try { const sim = rebuildState(rec, rec.moves.length), moves = rec.moves.map(m => Object.assign({}, m, {action: Object.assign({}, m.action)})); let go = null;
      for (let it = 0; it < 240 && sim.phase !== "over"; it++) { const seat = sim.actor; let a = obsAct(G, sim, seat, {noMC: true});
        if (a.type === "receive" && !G.validReceive(a.koma, sim.pendingAttack)) a = {type: "pass"};
        if ((a.type === "bury" || a.type === "attack") && !sim.hands[seat].includes(a.koma)) a = {type: a.type, koma: sim.hands[seat][0]};
        moves.push({seat, action: a.type === "pass" ? {type: "pass"} : {type: a.type, koma: a.koma}, aiCont: true}); const ev = obsAdv(G, sim, a, true); if (ev && ev.gameOver) { go = ev.gameOver; break; } }
      if (!go) return null;
      return Object.assign({}, rec, {moves, result: {winner: go.winner || null, pts: go.pts || 0, dbl: !!go.dbl, draw: !!go.draw, koma: go.koma || null}});
    } catch { return null; }
  }
  function vidResText(rec, me) { const r = rec.result; if (!r) return "記録はここまで"; if (r.draw || !r.winner) return "流局";
    return (seatDispFor(me, r.winner) || r.winner) + "（" + (G.team(r.winner) === G.team(me) ? "あなた組" : "相手組") + "）の上がり " + (r.pts || 0) + "点" + (r.dbl ? "（倍付け）" : ""); }
  function vidCmpOf(main, alt0, name, me) {   /* 比べの形（分かれ目 j・見出し・結末）。作れない時は理由の文字 */
    if (!main || !alt0 || main === alt0 || !vidRecOk(main) || !main.result) return "本譜が終わった局でないので比べられません";
    let j = 0; while (j < main.moves.length && j < alt0.moves.length && main.moves[j].seat === alt0.moves[j].seat && JSON.stringify(main.moves[j].action) === JSON.stringify(alt0.moves[j].action)) j++;
    if (j >= alt0.moves.length || j >= main.moves.length) return "別案が本譜と分かれていません";
    const alt = vidAltFull(alt0); if (!alt) return "別案の続きを作れませんでした";
    const mt = x => vidMoveText(x, j + 1, me, null).replace(/^第\d+手\u3000/, "").replace(/\u3000/g, " "), ai = alt.moves.findIndex(m => m.aiCont);
    const cp = {j, alt, h0: {l1: "【実戦の進行】", l2: "第" + (j + 1) + "手 " + mt(main)}, h1: {l1: "【別案：" + String(name || "別案").slice(0, RS_NAME_MAX) + "】", l2: "第" + (j + 1) + "手 " + mt(alt) + " の場合"},
      sum: {a: "実戦: " + vidResText(main, me), b: "別案: " + vidResText(alt, me), c: ai >= 0 ? "別案の第" + (ai + 1) + "手から先は AI が打った続きです（参考）" : ""}};
    cp.note = "実戦と別案を続けて見せる動画です。第" + (j + 1) + "手で分かれます。" + (ai >= 0 ? "別案は第" + ai + "手までがあなたの試した手で、その先は AI が打った続き（参考）です。" : "");
    return cp;
  }
  function vidCmpOpen(doc, name) {
    const me = app.humanSeat || "S", cp = vidCmpOf(doc && doc.rec, doc && doc.lineRec, name, me);
    if (typeof cp === "string") { toast(cp); return; }
    showVideoModal([doc.rec, cp.alt], null, cp);
  }
  function vidCmpMark(seg, cp, ri, i, rec, put) {
    if (ri && rec.moves[i - 1] && rec.moves[i - 1].aiCont) seg[seg.length - 1].ai = true;
    if (!ri && i === cp.j) { put("move", i, VCMP.HDR, null, 0); Object.assign(seg[seg.length - 1], {still: true, hdr: cp.h0}); }
  }
  function vidPlan(recs, speed, cm, from, qz, cp) {   /* v249.33 AC: cp＝vidCmpOf の戻り値（recs＝[本譜, 別案]） */   /* v249.31 QZ: qz＝vidQuizOf の戻り値（1 局の時だけ） */   /* 時間割（ms）: 局ごとに 始め → 1 手ずつ → 結果 */
    /* v249.6 CM: cm＝{me, vv}（実況と解説の時）。区切りに base（動きの長さ・駒の着く時刻と音はこれで出す）と cm（2 行）を持たせ、読む間だけ t1 を伸ばす */
    const k = VID.SPEED[speed] || 1, seg = []; let t = 0;
    recs.forEach((rec, ri) => {
      const n = vidMoveCount(rec), qk = recs.length === 1 && qz && qz.k > (from > 0 ? Math.min(from, Math.max(0, n - 1)) : 0) && qz.k < n ? qz.k : -1, sc = cm ? vidCmScript(rec, cm.me, vidVis(qk > 0 ? qz.qv : cm.vv), cm.dn) : null, scA = cm && qk > 0 ? vidCmScript(rec, cm.me, vidVis(qz.av), cm.dn) : sc;   /* v249.31 QZ: 問いまでは自分の目線の台本・答えからは全公開の台本 */
      const put = (kind, upto, base, c, a0) => { c = vidCueEdit(cm, ri, kind, upto, c); const vo = c && !c.u && cm && cm.vo ? vidVoSeg(c, a0) : null, g = {kind, ri, upto, t0: t, t1: (t += c ? Math.max(base, a0 + (vo ? vo.ms : vidCmMs(c))) : base), base, cm: c || null}; if (vo) g.vo = vo; seg.push(g); };   /* v249.10 VV: 声の時は読む間を声の実の長さに */
      const f0 = cp ? (ri ? cp.j : 0) : recs.length === 1 && from > 0 ? Math.min(from, Math.max(0, n - 1)) : 0;
      if (cp && ri) { put(cp.j ? "move" : "intro", cp.j, VCMP.HDR, null, 0); Object.assign(seg[seg.length - 1], {still: true, hdr: cp.h1}); }   /* v249.33 AC: 別案は見出しから */
      else { put("intro", f0, VID.T_INTRO, f0 ? null : sc && sc.intro, VCM.INTRO0); if (f0) seg[seg.length - 1].from = f0; }
      if (cp && !ri && cp.j === 0) { put("intro", 0, VCMP.HDR, null, 0); Object.assign(seg[seg.length - 1], {still: true, hdr: cp.h0}); }   /* 途中からの時は、始めの実況を言わない（場面の文が合わないため） */
      const qOn = qk > 0; if (qOn) seg[seg.length - 1].vv = qz.qv;
      for (let i = f0 + 1; i <= n; i++) { const ty = rec.moves[i - 1].action.type, b = (ty === "pass" ? VID.T_PASS : VID.T_MOVE) * k; put("move", i, b, (i > qk && qOn ? scA : sc) && (i > qk && qOn ? scA : sc).mv[i - 1], vidLandMs(ty, b, true) + VCM.PRE); if (cp) vidCmpMark(seg, cp, ri, i, rec, put);
        if (!qOn) continue; const g = seg[seg.length - 1]; g.vv = i > qk ? qz.av : qz.qv;
        if (i === qk + 1) g.ans = "答え（実戦）: " + vidMoveText(rec, i, cm ? cm.me : (app.humanSeat || "S"), qz.av).replace(/\u3000/g, " ");
        if (i === qk) { const m = rec.moves[qk], me0 = cm ? cm.me : (app.humanSeat || "S"), ty2 = m.action.type;
          put("move", i, VQUIZ.LEAD + VQUIZ.COUNT + VQUIZ.TAIL, null, 0); const h = seg[seg.length - 1]; h.still = true; h.vv = qz.qv;
          h.q = {k: qk, who: m.seat === me0 ? "あなた" : seatDispFor(me0, m.seat) || m.seat, ask: ty2 === "bury" ? "どの駒を伏せる？" : ty2 === "attack" ? "どの駒で攻める？" : "受ける？ それとも「なし」？"}; } }
      put("end", n, VID.T_END, scA && scA.end, VCM.END0); if (qk > 0) seg[seg.length - 1].vv = qz.av;
      if (cp && ri) { put("end", n, VCMP.SUM, null, 0); Object.assign(seg[seg.length - 1], {still: true, sum: cp.sum}); }   /* v249.33 AC: 結末の比べ */
    });
    return {seg, total: t + VID.T_TAIL};
  }
  function vidColors() {
    const cs = getComputedStyle(document.documentElement);
    const v = (n, d) => { const x = (cs.getPropertyValue(n) || "").trim(); return x || d; };
    return {bg: v("--ink1", "#1b211c"), panel: v("--ink2", "#222a23"), line: v("--line", "#3a463b"), hair: v("--hair", "#2a332b"), fg: v("--fg", "#e7e2d4"),
      gin: v("--gin", "#b9b4a3"), gind: v("--gin-d", "#8a8576"), kinari: v("--kinari", "#e8dcc0"), kin: v("--kin", "#c2a35d"), shu: v("--shu", "#c0563a"), aoi: v("--aoi", "#5b7aa8"), ink: "#1b140f"};
  }
  function vidVis(r) {
    if (r && typeof r === "object") return r;
    const s = x => !r || x === r, m = {S: s("S"), N: s("N"), E: s("E"), W: s("W")};
    return {h: m, b: Object.assign({}, m), end: true, cap: true, note: true};
  }
  function vidVisKey(r) { const v = vidVis(r); return G.SEATS.map(s => (v.h[s] ? "1" : "0") + (v.b[s] ? "1" : "0")).join("") + (v.end ? "e" : "") + (v.cap ? "c" : "") + (v.note ? (v.note === "cm" ? "m" : "n") : ""); }
  function vidVisAll(v) { return G.SEATS.every(s => v.h[s] && v.b[s]); }
  function vidVisText(v, me) {
    if (vidVisAll(v)) return "全公開";
    if (G.SEATS.every(s => v.h[s] === (s === me) && v.b[s] === (s === me))) return "自分の目線・ほかの 3 人の手駒と伏せ駒は伏せています";
    return G.SEATS.every(s => !v.h[s] && !v.b[s]) ? "全員の手駒と伏せ駒を伏せています" : "一部の手駒・伏せ駒を伏せています";
  }
  function vidScore(rec, me, kind, e) {
    const myT = G.team(me), opT = myT === "NS" ? "EW" : "NS", res = rec.result, sb = rec.scoresBefore || {NS: 0, EW: 0};
    const known = !rec.kvText, b = [sb[myT] || 0, sb[opT] || 0], add = [0, 0];
    if (kind === "end" && res && res.winner && !res.draw) add[G.team(res.winner) === myT ? 0 : 1] = res.pts || 0;
    const k = kind === "end" ? (e == null ? 1 : e) : 0, cur = [Math.round(b[0] + add[0] * k), Math.round(b[1] + add[1] * k)];
    const tg = REC_TARGETS.has(rec.target) ? rec.target : null, win = known && tg && k >= 1 ? (cur[0] >= tg ? "あなた組" : cur[1] >= tg ? "相手組" : null) : null;
    return {known, b, a: [b[0] + add[0], b[1] + add[1]], cur, tg, win, p: add[0] + add[1]};
  }
  function vidHead(ctx, C, h, cur, win) {
    const W = VID.W; ctx.save(); ctx.textBaseline = "middle"; ctx.textAlign = "right";
    if (h.three && !h.kv && h.tg) {
      ctx.fillStyle = C.bg; ctx.fillRect(116, 2, W - 118, 52);
      ctx.fillStyle = C.gin; ctx.font = "15px sans-serif"; ctx.fillText(h.pre + "　" + h.tg + "点先取" + (win ? "・" + win + "の勝ち" : ""), W - 20, 16);
      ctx.fillStyle = C.fg; ctx.font = "700 18px sans-serif"; ctx.fillText("あなた組 " + cur[0] + "（あと" + Math.max(0, h.tg - cur[0]) + "）– " + cur[1] + "（あと" + Math.max(0, h.tg - cur[1]) + "）相手組", W - 20, 40);
    } else {
      ctx.fillStyle = C.bg; ctx.fillRect(116, 12, W - 118, 36);
      ctx.fillStyle = C.gin; ctx.font = "18px sans-serif"; ctx.fillText(h.pre + (h.kv ? "　通しの点は記録なし" : "　あなた組 " + cur[0] + " – " + cur[1] + " 相手組" + (win ? "　" + win + "の勝ち" : "")), W - 20, 30);
    }
    ctx.restore();
  }
  function vidFitFont(ctx, t, px, wt, max) { let s = px; const f = () => { ctx.font = wt + s + 'px "Hiragino Mincho ProN", serif'; }; f(); while (s > 12 && ctx.measureText(t).width > max) { s--; f(); } }
  function vidLandMs(type, dur, three) {
    if (!type || type === "pass" || _flipReduced()) return 0;
    const d = dur || 820;
    return Math.min(d * 0.6, three ? Math.max(140, Math.min(1, d / 820) * ({bury: 420, receive: 340, attack: 390}[type] || 340)) : Math.min(260, Math.max(120, d * 0.4)));
  }
  var VKR = {art: null, p: null};
  function vidKirikoReady(){
    if (VKR.p) return VKR.p;
    var load = function(svg, w, h){ return new Promise(function(ok){ var im = new Image(); im.onload = function(){ try { var c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(im, 0, 0, w, h); ok(c); } catch (e) { ok(null); } }; im.onerror = function(){ ok(null); };
      im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.replace("<svg ", '<svg width="' + w + '" height="' + h + '" ')); }); };
    var ks = kirikoSVG("氣如虹", 90), ys = [], m, re = /<text x="60" y="([\d.]+)" class="kf-banner">/g;
    while ((m = re.exec(ks))) ys.push(+m[1]);
    var noText = ks.replace(/<text [^>]*class="kf-banner"[^>]*>[^<]*<\/text>/g, "");
    var fam = "'Yuji Mai','Yuji Boku','Yuji Syuku','Hiragino Mincho ProN',serif";
    var fontP; try { fontP = Promise.race([document.fonts.load("700 46px " + fam), new Promise(function(z){ setTimeout(z, 400); })]); } catch (e) { fontP = Promise.resolve(); }
    VKR.p = Promise.all([load(noText, 336, 660), load(taimatsuSVG(false, 90), 320, 400), load(taimatsuSVG(true, 91), 120, 400), fontP]).then(function(r){
      VKR.art = r[0] && r[1] && r[2] ? {k: r[0], t: r[1], tp: r[2], ys: ys, fam: fam} : null; if (!VKR.art) VKR.p = null; return VKR.art; }, function(){ VKR.p = null; return null; });   /* v250.31 UR F05: 失敗は覚えず、次の動画で作り直す */
    return VKR.p;
  }
  function vidKirikoRng(seed){ var s = seed | 0; return function(){ s = (s + 0x6D2B79F5) | 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  VKR.D3 = 400;
  function vidKirikoOpts(){   /* v250.31 UR F04/F05: 動画を作り始める時に 1 度だけ決める（画面の演出と同じ: 意匠の切り・動きを減らす・演出の長さ min は出さない・short は 1 段目まで） */
    var red = false; try { red = !!(app.cfg && app.cfg.reduceMotion) || matchMedia("(prefers-reduced-motion:reduce)").matches; } catch (e) { void e; }
    var f = fx(), fam = VKR.art ? VKR.art.fam : "";
    try { if (fam && !document.fonts.check("700 46px 'Yuji Mai'")) fam = "'Hiragino Mincho ProN',serif"; } catch (e) { void e; }   /* 書体も決めた物で通す（途中で替わらない） */
    return {on: !(app.cfg && app.cfg.notoAccent === false) && !red && !!f.kiriko, cap: f.kirikoTierCap, art: VKR.art, fam: fam};
  }
  function vidKiriko(ctx, rec, dt, dur, opt){   /* opt: vidKirikoOpts() の決め（作っている動画）。無い時（再生の下見）はその時の設定 */
    var r = rec && rec.result;
    if (!r || r.draw || !r.winner || (r.pts || 0) < 40) return null;
    var O = opt || vidKirikoOpts(); if (!O.on) return null;
    var tier = kirikoTierCapped(r.pts || 0, O.cap), A = opt ? O.art : VKR.art; if (!tier) return null;
    if (!A) { if (!opt) vidKirikoReady(); return null; }   /* 作っている動画では、始めに絵が無ければ最後まで描かない（途中から出ない） */
    var t = dt / 1000, D = (dur || 2800) / 1000;
    var rise = Math.max(0, Math.min(1, (t - 0.5) / 0.6)), fade = Math.max(0, Math.min(1, (D - t) / 0.5)), al = rise * fade;
    if (al <= 0) return {n: 0, e: 0, lv: tier.lv};
    var seed = ((rec.gameNo || 1) * 7919 + (r.pts || 0) * 131 + "NESW".indexOf(r.winner) * 17 + (r.dbl ? 3 : 0) + (rec.moves ? rec.moves.length : 0)) | 0, rnd = vidKirikoRng(seed);
    /* 構図（動画の縦長の盤に合わせ、盤の真ん中を隠さない左右に寄せる） */
    /* 高さは自分の席の駒（下から 150 より上）に掛からない大きさ。キリコは下の帯と端の所だけに立つ */
    var KP = {1: [[62, 140, .9], [658, 140, .9]], 2: [[70, 175, 1]], 3: [[58, 160, 1], [662, 160, 1]], 4: [[58, 160, 1], [662, 160, 1]], 5: [[58, 160, 1], [662, 160, 1], [16, 120, .78], [704, 120, .78]]}[tier.lv];
    var TP = {1: [[128, 40, 0]], 2: [[138, 44, 0]], 3: [[128, 140, 1]], 4: [[124, 140, 1], [596, 140, 1]], 5: [[124, 140, 1], [596, 140, 1], [360, 40, 0]]}[tier.lv];   /* v250.31 UR F03: 置松明は絵の高さ（前は 90・100 の枠の下 3 分の 1 だけが絵） */
    var calm = t < 1.6 ? 1 : t < 2.4 ? 1 - (t - 1.6) / 0.8 * 0.6 : 0.4, w = 2 * Math.PI * $ck.KIRIKO_SWAY.speedHz;
    ctx.save();
    if (tier.lv === 4) { var z = 1 + 0.05 * Math.min(1, Math.max(0, (t - 0.8) / 1.4)); ctx.translate(58, 800); ctx.scale(z, z); ctx.translate(-58, -800); }   /* 80 点は左の 1 基に寄る */
    if (tier.lv === 5) { var z5 = 1.04 - 0.04 * Math.min(1, Math.max(0, (t - 0.5) / 1.6)); ctx.translate(360, 800); ctx.scale(z5, z5); ctx.translate(-360, -800); }   /* 100 点は引いて戻る */
    ctx.globalAlpha = al;
    TP.forEach(function(p){ var im = p[2] ? A.tp : A.t, h = p[1], wd = h * (p[2] ? 0.3 : 0.8); ctx.drawImage(im, p[0] - wd / 2, 800 - h + (1 - rise) * 30, wd, h); });
    var words = $ck.KIRIKO_DAISHO.slice(); for (var i = words.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), tmp = words[i]; words[i] = words[j]; words[j] = tmp; }
    var order = KP.map(function(p, i){ return i; }).sort(function(x, y){ return KP[x][2] - KP[y][2]; });
    order.forEach(function(i){ var p = KP[i], h = p[1], wd = h * 168 / 330, ph = Math.PI / 2 + i * (Math.PI / 3);
      var bob = -3 * calm * (0.5 + 0.5 * Math.sin(2 * w * t + ph)), ang = $ck.KIRIKO_SWAY.maxAngleDeg * calm * Math.sin(w * (t - 0.18) + ph) * Math.PI / 180;
      ctx.save(); ctx.globalAlpha = al * (p[2] < 1 ? 0.8 : 1);
      ctx.translate(p[0], 800 + bob + (1 - rise) * h * 0.25); ctx.rotate(ang); ctx.translate(-wd / 2, -h);
      ctx.drawImage(A.k, 0, 0, wd, h);
      var k = wd / 168; ctx.fillStyle = "#171310"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = "700 " + (46 * k).toFixed(1) + "px " + (O.fam || A.fam);
      var ch = words[i % words.length].split(""); A.ys.forEach(function(y, ci){ if (ch[ci]) ctx.fillText(ch[ci], (60 + 24) * k, y * k); });
      ctx.restore(); });
    /* 火の粉: 松明の頭から。粒 i は生まれ tb・初速・寿命を種から決め、年 a の位置は閉じた式 */
    var N = Math.min(100, tier.embers), e = 0; ctx.globalCompositeOperation = "lighter";
    for (var q = 0; q < N; q++) {
      var s0 = TP[q % TP.length], tb = 0.5 + rnd() * 1.1, life = 1.1 + rnd() * 1.2, fall = rnd() < 0.4, vx = (rnd() - 0.5) * (fall ? 120 : 70), vy = fall ? -(70 + rnd() * 90) : -(110 + rnd() * 150), sz = 1 + rnd() * 2.4, jx = (rnd() - 0.5) * 16;
      var ag = t - tb; if (ag < 0 || ag > life) continue;
      var x0 = s0[0] + jx, y0 = 800 - s0[1] * (1 - (s0[2] ? 34 / 200 : 32 / 100)) + (1 - Math.max(0, Math.min(1, (tb - 0.5) / 0.6))) * 30;   /* v250.31 UR F03: 起点は炎（SVG の炎の中ほど）・生まれた時の松明の上がりも足す */
      var x = x0 + vx * ag + 11 * ag * ag, y = fall ? y0 + vy * ag + 190 * ag * ag : y0 + vy * ag * (1 - 0.3 * Math.min(ag, 1.5));
      var u = ag / life, g = Math.round(247 - 160 * u), b = Math.round(218 - 200 * Math.min(1, u * 1.6));
      ctx.globalAlpha = al * (1 - u); ctx.fillStyle = "rgb(255," + g + "," + b + ")"; ctx.beginPath(); ctx.arc(x, y, sz * (1 - 0.6 * u), 0, 6.2832); ctx.fill(); e++;
    }
    ctx.restore();
    return {n: KP.length, e: e, lv: tier.lv, torch: TP.length};
  }
  function vid2dKeep(w, h) { vidKirikoReady(); const mk = () => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }; const base = mk(), base0 = mk(); return {si: -1, hi: null, hi0: null, pre: false, base, base0, bctx: base.getContext("2d"), bctx0: base0.getContext("2d")}; }
  function vid2dTick(ctx, C, lay, recs, s, o, k, i, t, total) {
    if (k.si !== i) { k.si = i; k.hi = vidPaint(k.bctx, C, lay, recs, s, o); k.pre = false; k.hi0 = null;
      if (s.kind === "move" && k.hi && k.hi.anim && k.hi.from) { k.hi0 = vidPaint(k.bctx0, C, lay, recs, {ri: s.ri, upto: s.upto - 1, kind: "move", t0: s.t0, t1: s.t1, vv: s.vv}, o); k.pre = true; } }
    const dt = t - s.t0, dur = s.base || s.t1 - s.t0, pre = k.pre && !s.still && dt < vidLandMs(k.hi.type, dur, false);   /* v249.6 CM: 動きは base（伸ばした所は着いた後の止まった絵） */
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(pre ? k.base0 : k.base, 0, 0); ctx.setTransform(lay.s, 0, 0, lay.s, lay.bx, lay.by);
    if (k.hi) k.hi.pre = pre;
    if (pre && k.hi0 && k.hi0.cap) vidCapBand(ctx, C, k.hi0.capLine, k.hi0.cap);
    vidOverlay(ctx, C, k.hi, Math.min(1, dt / 360), Math.min(1, t / total), dt, dur);
    if (s.kind === "end") { try { vidKiriko(ctx, recs[s.ri], dt, dur, k.kf); } catch (e) { void e; } }   /* v250.29 UE: 上がりのキリコ（時刻と種だけで描く） */
  }
  function vidFrame(ctx, C, rec, upto, o) {
    const W = VID.W, me = o.me, vv = vidVis(o.redact), rv = o.kind === "end" && !!rec.result && !!vv.end, hH = s => !rv && !vv.h[s], hB = s => !rv && !vv.b[s];   /* v247.28 V7: 席ごとの手駒・伏せ駒の見せ方。終わりに開けるのは結果の在る局で「終局後に公開」の時だけ */   /* v247.27 V6: 結果の在る局だけ終わりで全公開（途中の記録は開けない） */   /* 結果のコマは全公開 */
    const st = rebuildState(rec, upto);
    const seatLabel = s => seatDispFor(me, s), mine = s => G.team(s) === G.team(me);
    const last = (o.kind === "move" && upto > 0) ? rec.moves[upto - 1] : null;
    const passed = new Set(); { const h = st.history || []; for (let i = h.length - 1; i >= 0 && h[i].act === "pass"; i--) passed.add(h[i].seat); }
    let hi = null;
    const handAt = {};   /* v247.22 VA: 各席の手駒の真ん中（駒が動き出す所） */
    const SERIF = '"Hiragino Mincho ProN", serif';
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, VID.H);
    ctx.textBaseline = "middle"; ctx.textAlign = "left";
    ctx.fillStyle = C.kin; ctx.font = "700 26px " + SERIF; ctx.fillText("ごいた", 20, 30);
    const sb = rec.scoresBefore || {NS: 0, EW: 0}, myT = G.team(me), opT = myT === "NS" ? "EW" : "NS";
    ctx.fillStyle = C.gin; ctx.font = "18px sans-serif"; ctx.textAlign = "right";
    const scH = vidScore(rec, me, o.kind, 1), head = {pre: (o.nRecs > 1 ? (o.ri + 1) + "/" + o.nRecs + "　" : "") + "第" + (rec.gameNo || 1) + "局　親:" + (seatLabel(st.parent) || "-"), kv: !scH.known, tg: scH.tg, three: !!o.three};
    vidHead(ctx, C, head, scH.cur, scH.win);   /* v247.27 V6: 上の欄は vidScore の値（終わりは局の後の点・先取点に届けば勝ち） */   /* v247.25 V4: 棋譜の文から作った時は 0 点を通しの点として見せない */
    const seatBox = (seat, x, y, w, h, wide) => {
      ctx.fillStyle = C.panel; _rr(ctx, x, y, w, h, 10); ctx.fill();
      const border = (st.pendingAttack && seat === st.attacker) ? C.shu : (seat === st.actor && st.phase !== "over") ? C.kin : null;
      if (border) { ctx.strokeStyle = border; ctx.lineWidth = 3; _rr(ctx, x, y, w, h, 10); ctx.stroke(); }
      ctx.textBaseline = "alphabetic"; ctx.textAlign = "left";
      ctx.fillStyle = C.fg; ctx.font = "700 22px " + SERIF;
      const nm = seatLabel(seat); ctx.fillText(nm, x + 14, y + 30);
      let tx = x + 14 + ctx.measureText(nm).width + 10;
      ctx.font = "16px sans-serif";
      if (seat === st.parent) { ctx.fillStyle = C.kin; ctx.fillText("親", tx, y + 29); tx += ctx.measureText("親").width + 8; }
      const tm = mine(seat) ? "あなた組" : "相手組";
      ctx.fillStyle = mine(seat) ? C.aoi : C.shu; ctx.fillText(tm, tx, y + 29); tx += ctx.measureText(tm).width + 10;
      const hn = "手" + (st.hands[seat] || []).length;
      ctx.fillStyle = C.gind; ctx.fillText(hn, tx, y + 29); tx += ctx.measureText(hn).width + 12;
      if (passed.has(seat)) {
        const pw = 50, ph = 24, px = tx, py = y + 11;
        ctx.fillStyle = C.hair; _rr(ctx, px, py, pw, ph, 6); ctx.fill(); ctx.strokeStyle = C.gind; ctx.lineWidth = 1; _rr(ctx, px, py, pw, ph, 6); ctx.stroke();
        ctx.fillStyle = C.fg; ctx.font = "15px sans-serif"; ctx.textAlign = "center"; ctx.fillText("なし", px + pw / 2, py + 17); ctx.textAlign = "left";
        if (last && last.seat === seat && last.action.type === "pass") hi = {x: px, y: py, w: pw, h: ph};
      }
      const kw = 46, kh = 50, gap = 6, gx = x + 40, defY = y + 42, atkY = defY + kh + 4;
      ctx.fillStyle = C.gind; ctx.font = "15px sans-serif";
      ctx.fillText("受", x + 14, defY + kh / 2 + 5); ctx.fillText("攻", x + 14, atkY + kh / 2 + 5);
      const rows = st.board[seat] || [];
      rows.forEach((row, ci) => {
        const cx = gx + ci * (kw + gap), tail = ci === rows.length - 1;
        if (row.def) {
          const hide = (row.def.koma == null) || (hB(seat) && row.def.type === "bury");
          _drawKoma(ctx, cx, defY, kw, kh, hide ? "" : row.def.koma, (hide || row.def.type === "bury") ? "down" : "up", C);
          if (last && last.seat === seat && tail && !row.atk && (last.action.type === "bury" || last.action.type === "receive")) hi = {x: cx, y: defY, w: kw, h: kh};
        }
        if (row.atk) {
          _drawKoma(ctx, cx, atkY, kw, kh, row.atk, (st.pendingAttack && seat === st.attacker && tail) ? "atk" : "up", C);
          if (last && last.seat === seat && tail && last.action.type === "attack") hi = {x: cx, y: atkY, w: kw, h: kh};
          if (o.kind === "end" && tail && rec.result && !rec.result.draw && rec.result.winner === seat && st.phase === "over") hi = {x: cx, y: atkY, w: kw, h: kh};   /* 上がりの駒 */
        }
      });
      const hand = st.hands[seat] || [], hidden = hH(seat);
      const hw = wide ? 44 : 34, hh = wide ? 48 : 40, hg = wide ? 4 : 3;
      const hx0 = wide ? gx + 4 * (kw + gap) + 22 : x + 30, hy = wide ? defY + (2 * kh + 4 - hh) / 2 : atkY + kh + 12;
      ctx.fillStyle = C.gind; ctx.font = "15px sans-serif"; ctx.fillText("手", wide ? hx0 - 20 : x + 14, hy + hh / 2 + 5);
      handAt[seat] = {x: hx0 + Math.max(0, hand.length - 1) * (hw + hg) / 2, y: hy, w: hw, h: hh};
      if (last && last.seat === seat && last.action.type !== "pass") {   /* v247.27 V6: 動く駒は 1 手前の手駒の並びのその駒の所から（隠した席は端から） */
        const h0 = (rebuildState(rec, upto - 1).hands[seat] || []), hs0 = hidden ? h0.map(() => "") : h0.slice().sort(byPts), j0 = hidden ? hs0.length - 1 : hs0.indexOf(last.action.koma);
        if (j0 >= 0) handAt[seat] = {x: hx0 + j0 * (hw + hg), y: hy, w: hw, h: hh};
      }   /* v247.22 VA */
      (hidden ? hand.map(() => "") : hand.slice().sort(byPts)).forEach((k, j) => _drawKoma(ctx, hx0 + j * (hw + hg), hy, hw, hh, k, hidden ? "down" : "up", C));
    };
    seatBox("N", 16, 60, W - 32, 160, true);
    ctx.fillStyle = C.hair; _rr(ctx, 16, 228, W - 32, 52, 10); ctx.fill();
    ctx.textBaseline = "middle"; ctx.textAlign = "center";
    const res = rec.result;
    if (o.kind === "intro") { ctx.fillStyle = C.kin; ctx.font = "700 26px " + SERIF; ctx.fillText("第" + (rec.gameNo || 1) + "局　　" + (o.from ? "第" + (o.from + 1) + "手から" : "親：" + (seatLabel(st.parent) || "-")), W / 2, 254); }
    else if (o.kind === "end") { ctx.fillStyle = C.kin; ctx.font = "700 26px " + SERIF;
      ctx.fillText(res && res.draw ? "流局" : (res && res.winner) ? "上がり　" + (seatLabel(res.winner) || "") + (res.koma ? "「" + res.koma + "」" : "") + "　" + (res.pts || 0) + "点" + (res.dbl ? "（同駒二倍）" : "") : "ここまで（全" + upto + "手）", W / 2, 254); }
    else if (st.pendingAttack) { ctx.fillStyle = C.shu; ctx.font = "700 22px " + SERIF;
      ctx.fillText("▶ " + (seatLabel(st.attacker) || "") + " の攻め「" + st.pendingAttack + "」　—　" + (seatLabel(st.actor) || "") + " が受け番", W / 2, 254); }
    else { ctx.fillStyle = C.gin; ctx.font = "20px sans-serif";
      const ph = {bury: "伏せ", attack: "攻め", respond: "受け"}[st.phase] || "";
      ctx.fillText(st.phase === "over" ? "終局" : (seatLabel(st.actor) || "") + " の番（" + ph + "）", W / 2, 254); }
    seatBox("W", 16, 288, (W - 40) / 2, 212, false);
    seatBox("E", 24 + (W - 40) / 2, 288, (W - 40) / 2, 212, false);
    seatBox("S", 16, 508, W - 32, 160, true);
    ctx.fillStyle = C.hair; _rr(ctx, 16, 676, W - 32, 58, 10); ctx.fill();
    ctx.textBaseline = "middle"; ctx.textAlign = "center"; ctx.fillStyle = C.fg; ctx.font = "700 24px " + SERIF;
    let cap = "";
    if (o.kind === "intro") cap = o.from ? "第" + o.from + "手のあとから、1 手ずつ進みます" : "配られた所から、1 手ずつ進みます";
    else if (o.kind === "end") {   /* v247.27 V6: 下の帯も vidScore の値・途中の記録は「全N手まで」・開けた時だけ「ここからは全公開」 */
      cap = !res ? "全" + upto + "手まで（この後は記録にありません）" : (!scH.known ? (res.winner && !res.draw ? (mine(res.winner) ? "あなた組" : "相手組") + "の上がり　＋" + (res.pts || 0) + "点" : "流局（点は動きません）") : "あなた組 " + scH.a[0] + " – " + scH.a[1] + " 相手組" + (scH.win ? "　" + scH.win + "の勝ち" : "")) + (rv && !vidVisAll(vv) ? "　（ここからは全公開）" : ""); vidFitFont(ctx, cap, 24, "700 ", W - 64); }
    else if (last) { const a = last.action, sec = hB(last.seat) && a.type === "bury";
      cap = "第" + upto + "手　" + (seatLabel(last.seat) || "") + "：" + (ACT_JA[a.type] || a.type) + (a.type === "pass" ? "" : sec ? "（伏せ駒）" : "「" + (a.koma || "") + "」"); }
    ctx.fillText(cap, W / 2, 705);
    ctx.fillStyle = C.gind; ctx.font = "14px sans-serif"; ctx.textAlign = "left";
    ctx.fillText("能登・宇出津の伝承遊戯「ごいた」　棋譜の動画（" + vidVisText(vv, me) + "）", 20, 778);
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    if (hi && last) {   /* v247.22 VA: 動きと字幕に使う中身 */
      const a = last.action, hid = hB(last.seat) && a.type === "bury";
      hi.type = a.type; hi.k = hid ? "" : (a.koma || ""); hi.hid = hid; hi.from = handAt[last.seat] || null; hi.anim = !_flipReduced();
      if (last.cap && vv.cap) { hi.cap = String(last.cap); hi.capLine = cap; }
      if (vv.note === true) { const nt = vid3dNote(rec, upto); if (nt) { hi.note = nt.t; hi.noteLine = cap; } }   /* v247.28 V7: 2D にも解説（着いてから・// の字幕が先） */
    } else if (hi && o.kind === "end" && res && res.winner && !res.draw) {
      const b = [sb[myT] || 0, sb[opT] || 0], add1 = res.pts || 0, mineW = G.team(res.winner) === myT;
      hi.type = "end"; hi.anim = !_flipReduced(); hi.end = {b: scH.b, a: scH.a, r: rv && !vidVisAll(vv), kv: scH.known ? "" : (mineW ? "あなた組" : "相手組"), p: add1, h: head, win: scH.win};   /* v247.27 V6: 上の欄も同じ値で数え上げる */
      void b;
    }
    if (vv.note === "cm" && o.cm) { hi = hi || {}; hi.note = o.cm.b; hi.noteLine = o.cm.a; hi.cm = 1; }   /* v249.6 CM: 実況と解説の 2 行（上＝実況・下＝解説・着いてから・// の字幕が先） */
    return hi;
  }
  function vidCapBand(ctx, C, l1, cap) {
    const W = VID.W, SERIF = '"Hiragino Mincho ProN", serif', max = W - 64;
    const fit = (t, px, wt) => { let s = px; ctx.font = wt + s + "px " + SERIF; while (s > 12 && ctx.measureText(t).width > max) { s--; ctx.font = wt + s + "px " + SERIF; }
      let x = t; while (x.length > 1 && ctx.measureText(x).width > max) x = x.slice(0, -2) + "…"; return x; };
    ctx.fillStyle = C.bg; ctx.fillRect(16, 676, W - 32, 58);   /* v247.23 VB: 下の帯の字が透けて二重に見えないよう、先に地の色で塗る */
    ctx.fillStyle = C.hair; _rr(ctx, 16, 676, W - 32, 58, 10); ctx.fill();
    ctx.textBaseline = "middle"; ctx.textAlign = "center";
    ctx.fillStyle = C.fg; ctx.fillText(fit(l1 || "", 19, "700 "), W / 2, 692);
    ctx.fillStyle = C.kin; ctx.fillText(fit(cap, 18, ""), W / 2, 718);
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  }
  function vidAnim(ctx, C, hi, dt, dur) {
    if (!hi.anim) return undefined;
    const A = vidLandMs(hi.type === "end" ? "attack" : hi.type, dur, false) || 1;   /* v247.27 V6 */
    if ((hi.type === "bury" || hi.type === "receive" || hi.type === "attack") && hi.from) {
      if (dt < A) {
        const u = Math.max(0, dt / A), e = 1 - Math.pow(1 - u, 3), lift = Math.sin(Math.PI * u), f = hi.from;
        ctx.fillStyle = C.panel; ctx.fillRect(hi.x - 2, hi.y - 2, hi.w + 4, hi.h + 4); if (hi.pre && f) ctx.fillRect(f.x - 1, f.y - 1, f.w + 2, f.h + 2);   /* v247.23 VB: 置き場の縁（攻めの太い線）も消す */
        const w = f.w + (hi.w - f.w) * e, h = f.h + (hi.h - f.h) * e, x = f.x + (hi.x - f.x) * e, y = f.y + (hi.y - f.y) * e - 22 * lift;
        let face = hi.type === "bury" && hi.hid ? "down" : "up", sx = 1;
        if (hi.type === "bury" && !hi.hid && u > 0.5) { const qv = (u - 0.5) / 0.5; sx = Math.max(0.06, Math.abs(Math.cos(Math.PI * qv))); face = qv < 0.5 ? "up" : "down"; }
        ctx.save(); ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 4 + 10 * lift; ctx.shadowOffsetY = 2 + 5 * lift;
        ctx.translate(x + w / 2, y); ctx.scale(sx, 1); _drawKoma(ctx, -w / 2, 0, w, h, hi.k, face, C); ctx.restore();
        return null;
      }
      if (hi.type === "attack" && dt < A + 420) { const v = (dt - A) / 420, g = 4 + 18 * v;
        ctx.save(); ctx.globalAlpha = 1 - v; ctx.strokeStyle = C.shu; ctx.lineWidth = 3; _rr(ctx, hi.x - g, hi.y - g, hi.w + 2 * g, hi.h + 2 * g, 6 + g); ctx.stroke(); ctx.restore(); }
      return Math.min(1, (dt - A) / 360);
    }
    if (hi.type === "pass" && dt < 220) { ctx.save(); ctx.globalAlpha = 1 - dt / 220; ctx.fillStyle = C.panel; ctx.fillRect(hi.x - 2, hi.y - 2, hi.w + 4, hi.h + 4);   /* v247.23 VB: 置き場の縁（攻めの太い線）も消す */ ctx.restore(); return null; }
    if (hi.type === "end" && hi.end && dt < 900) {
      const v = Math.min(1, dt / 700), e = 1 - Math.pow(1 - v, 3), n = i => Math.round(hi.end.b[i] + (hi.end.a[i] - hi.end.b[i]) * e);
      ctx.fillStyle = C.bg; ctx.fillRect(16, 676, VID.W - 32, 58); ctx.fillStyle = C.hair; _rr(ctx, 16, 676, VID.W - 32, 58, 10); ctx.fill();   /* v247.23 VB: 先に地の色 */
      ctx.textBaseline = "middle"; ctx.textAlign = "center"; ctx.fillStyle = C.fg; ctx.font = '700 24px "Hiragino Mincho ProN", serif';
      const t = (hi.end.kv ? hi.end.kv + "の上がり　＋" + Math.round(hi.end.p * e) + "点" : "あなた組 " + n(0) + " – " + n(1) + " 相手組" + (v >= 1 && hi.end.win ? "　" + hi.end.win + "の勝ち" : "")) + (hi.end.r ? "　（ここからは全公開）" : "");
      vidFitFont(ctx, t, 24, "700 ", VID.W - 64); ctx.fillText(t, VID.W / 2, 705);
      if (hi.end.h) vidHead(ctx, C, hi.end.h, [n(0), n(1)], v >= 1 ? hi.end.win : null);   /* v247.27 V6: 上の欄も同じ進みで */
      ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    }
    return undefined;
  }
  function vidOverlay(ctx, C, hi, u, p, dt, dur) {   /* 直前の 1 手の輪（u: 0→1 で広がって消える）と、進み具合の線（p: 0〜1） */
    if (hi && hi.cap && !hi.pre) vidCapBand(ctx, C, hi.capLine, hi.cap); else if (hi && hi.note && !hi.pre) vidCapBand(ctx, C, hi.noteLine, hi.note);   /* v247.22 VA: 字幕（GIF にも出る） */
    if (hi && dt != null) { const r = vidAnim(ctx, C, hi, dt, dur); if (r === null) hi = null; else if (r !== undefined) u = r; }   /* v247.22 VA: 動き（dt＝区切りの始まりからの ms・dur＝区切りの長さ） */
    if (hi && hi.x != null) { const g = 3 + 11 * u;   /* v249.6 CM: 字幕だけの hi（局の始め・流局）には輪を描かない */
      ctx.strokeStyle = C.kin; ctx.lineWidth = 2; ctx.globalAlpha = .9; _rr(ctx, hi.x - 2, hi.y - 2, hi.w + 4, hi.h + 4, 6); ctx.stroke();
      if (u < 1) { ctx.globalAlpha = 1 - u; ctx.lineWidth = 3; _rr(ctx, hi.x - g, hi.y - g, hi.w + 2 * g, hi.h + 2 * g, 6 + g); ctx.stroke(); }
      ctx.globalAlpha = 1; }
    ctx.fillStyle = C.hair; ctx.fillRect(16, 746, VID.W - 32, 6); ctx.fillStyle = C.kin; ctx.fillRect(16, 746, (VID.W - 32) * p, 6);
  }
  function vidSfx(c, out, kind, koma, t, key) {   /* v250.18 SE: 動画・棋譜の再生の音も SND の同じ式（旧の式は残さない）。攻めの外は駒を見ない。tick の時の koma は数え（0〜16） */
    const e = SND.ev(kind, {attackClass: kind === "attack" ? SND.classOf(koma) : null, countIndex: kind === "tick" && typeof koma === "number" ? koma : 0}); if (!e) return null;
    try { return SND.render(c, out, e, t, Object.assign(SND.cfgOf(app.cfg), {key: key != null ? key : "v:" + kind + ":" + Math.round(t * 1000), stereoPan: false})); } catch { return null; }   /* v249.31 QZ: 数えのチクタク */
  }
  function vidSfxPlan(c, out, recs, plan, me, a0, so) {   /* v247.27 V6: so = {three, redact}。手の音は駒が着いた時（vidLandMs）・隠した伏せ駒は駒によらず同じ音 */   /* 時間割どおりに、全部の手の音を先に並べる */
    for (const s of plan.seg) { const rec = recs[s.ri], t = a0 + s.t0 / 1000 + 0.08;   /* 絵が変わった少し後に鳴らす（音が絵より先に出ると気付かれやすいので、後ろへ寄せてある） */
      if (s.q) { for (let j = 0; j < 3; j++) vidSfx(c, out, "tick", j * 6, a0 + (s.t0 + VQUIZ.LEAD + j * 1000) / 1000, "q:" + s.t0 + ":" + j); continue; } if (s.still) continue;   /* v249.33 AC: 見出し・比べの区切りも鳴らさない */   /* v249.31 QZ: 数えの音（止めた絵の区切りは駒の音を鳴らさない） */
      if (s.kind === "move") { const m = rec.moves[s.upto - 1], a = m.action, hid = !vidVis(s.vv || (so && so.redact)).b[m.seat] && a.type === "bury";
        vidSfx(c, out, a.type, a.type === "attack" && !hid ? a.koma : null, a0 + (s.t0 + vidLandMs(a.type, s.base || s.t1 - s.t0, !!(so && so.three))) / 1000, "m:" + s.t0); }   /* v249.6 CM: 着く時刻は base で */
      else if (s.kind === "end" && rec.result && rec.result.winner && !rec.result.draw) vidSfx(c, out, G.team(rec.result.winner) === G.team(me) ? "win" : "lose", null, t + 0.05, "e:" + s.t0); }
  }
  function vidGifLzw(px, out) {
    const clear = 256, eoi = 257; let size = 9, next = 258, cur = 0, bits = 0, dict = new Map();
    const emit = c => { cur |= c << bits; bits += size; while (bits >= 8) { out.push(cur & 255); cur >>>= 8; bits -= 8; } };
    emit(clear); let p = px[0];
    for (let i = 1; i < px.length; i++) { const k = px[i], key = (p << 8) | k, v = dict.get(key);
      if (v !== undefined) { p = v; continue; }
      emit(p);
      if (next === 4096) { emit(clear); next = 258; size = 9; dict = new Map(); }
      else { if (next >= (1 << size)) size++; dict.set(key, next++); }
      p = k; }
    emit(p); emit(eoi); if (bits > 0) out.push(cur & 255);
  }
  async function vidGif(recs, plan, o, onProg) {
    const w = Math.round(VID.W * VID.GIF_SC), h = Math.round(VID.H * VID.GIF_SC), C = vidColors();
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const ctx = cv.getContext("2d", {willReadFrequently: true});
    const draw = (s, i) => { ctx.setTransform(VID.GIF_SC, 0, 0, VID.GIF_SC, 0, 0); const hi = vidFrame(ctx, C, recs[s.ri], s.upto, {me: o.me, redact: s.vv || o.redact, kind: s.kind, nRecs: recs.length, ri: s.ri, cm: s.cm, from: s.from || 0}); vidOverlay(ctx, C, hi, 1, (i + 1) / plan.seg.length); return ctx.getImageData(0, 0, w, h).data; };
    const key = (d, j) => ((d[j] >> 3) << 10) | ((d[j + 1] >> 3) << 5) | (d[j + 2] >> 3);
    const hist = new Uint32Array(32768), samp = [0, Math.floor(plan.seg.length / 3), Math.floor(plan.seg.length * 2 / 3), plan.seg.length - 1];
    const rest = () => new Promise(r => setTimeout(r, 0));   /* 画面を止めないよう、1 コマごとに一息 */
    for (const i of samp) { const d = draw(plan.seg[i], i); for (let j = 0; j < d.length; j += 4) hist[key(d, j)]++; await rest(); if (o.dead && o.dead()) return null; }
    const top = []; for (let k = 0; k < 32768; k++) if (hist[k]) top.push(k); top.sort((a, b) => hist[b] - hist[a]); top.length = Math.min(top.length, 255);
    const pal = new Uint8Array(768), lut = new Int16Array(32768).fill(-1);
    top.forEach((k, i) => { const r = (k >> 10) & 31, g = (k >> 5) & 31, b = k & 31; pal[i * 3] = (r << 3) | (r >> 2); pal[i * 3 + 1] = (g << 3) | (g >> 2); pal[i * 3 + 2] = (b << 3) | (b >> 2); lut[k] = i; });
    const near = k => { let v = lut[k]; if (v >= 0) return v; const r = ((k >> 10) & 31) << 3, g = ((k >> 5) & 31) << 3, b = (k & 31) << 3; let best = 0, bd = 1e9;
      for (let i = 0; i < top.length; i++) { const dr = pal[i * 3] - r, dg = pal[i * 3 + 1] - g, db = pal[i * 3 + 2] - b, dd = dr * dr + dg * dg + db * db; if (dd < bd) { bd = dd; best = i; } } lut[k] = best; return best; };
    const out = [], u16 = n => { out.push(n & 255, (n >> 8) & 255); };
    for (const ch of "GIF89a") out.push(ch.charCodeAt(0));
    u16(w); u16(h); out.push(0xF7, 0, 0); for (let i = 0; i < 768; i++) out.push(pal[i]);
    out.push(0x21, 0xFF, 11); for (const ch of "NETSCAPE2.0") out.push(ch.charCodeAt(0)); out.push(3, 1, 0, 0, 0);
    let prev = null, pend = null;
    const flush = () => { if (!pend) return; out.push(0x21, 0xF9, 4, pend.first ? 0x04 : 0x05); u16(Math.max(2, Math.round(pend.ms / 10))); out.push(255, 0);
      out.push(0x2C); u16(pend.x); u16(pend.y); u16(pend.w); u16(pend.h); out.push(0, 8);
      const data = []; vidGifLzw(pend.px, data); for (let i = 0; i < data.length; i += 255) { const n = Math.min(255, data.length - i); out.push(n); for (let j = 0; j < n; j++) out.push(data[i + j]); } out.push(0); pend = null; };
    for (let i = 0; i < plan.seg.length; i++) {
      const s = plan.seg[i], d = draw(s, i), idx = new Uint8Array(w * h);
      for (let j = 0, q = 0; q < idx.length; j += 4, q++) idx[q] = near(key(d, j));
      const ms = (s.t1 - s.t0) + (i === plan.seg.length - 1 ? VID.T_TAIL + 1200 : 0);
      if (!prev) pend = {first: true, x: 0, y: 0, w, h, px: idx, ms};
      else { let x0 = w, y0 = h, x1 = -1, y1 = -1; for (let y = 0, q = 0; y < h; y++) for (let x = 0; x < w; x++, q++) if (idx[q] !== prev[q]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        if (x1 < 0) { pend.ms += ms; }   /* 前のコマと同じ → 見せる時間を足すだけ */
        else { flush(); const bw = x1 - x0 + 1, bh = y1 - y0 + 1, px = new Uint8Array(bw * bh); for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const q = (y0 + y) * w + x0 + x; px[y * bw + x] = idx[q] === prev[q] ? 255 : idx[q]; }
          pend = {first: false, x: x0, y: y0, w: bw, h: bh, px, ms}; } }
      prev = idx;
      if (onProg) onProg((i + 1) / plan.seg.length);
      await rest();
      if (o.dead && o.dead()) return null;
    }
    flush(); out.push(0x3B);
    return new Blob([new Uint8Array(out)], {type: "image/gif"});
  }
  const VMP4 = {GOP: 60, SR: 48000, ABPS: 128000, AFR: 1024,
    VC: ["avc1.640028", "avc1.4d0028", "avc1.42e028"]};
  function vidMp4EntryAvc(w, h, avcC) {   /* avc1 の見本（中に avcC） */
    return vidMp4Box("avc1", [vidMp4Bytes([["z", 6], [16, 1], ["z", 16], [16, w], [16, h], [32, 0x480000], [32, 0x480000], [32, 0], [16, 1], ["z", 32], [16, 0x18], [16, 0xffff]]), vidMp4Box("avcC", [avcC])]);
  }
  function vidMp4EntryAac(sr, ch, asc, bps) {   /* mp4a の見本（中に esds・AAC-LC） */
    const dsi = vidMp4Bytes([[8, 5], [8, asc.length], ["u", asc]]), dcd = vidMp4Bytes([[8, 4], [8, 13 + dsi.length], [8, 0x40], [8, 0x15], [24, 0], [32, bps], [32, bps], ["u", dsi]]);
    const esd = vidMp4Bytes([[8, 3], [8, 3 + dcd.length + 3], [16, 0], [8, 0], ["u", dcd], [8, 6], [8, 1], [8, 2]]);
    return vidMp4Box("mp4a", [vidMp4Bytes([["z", 6], [16, 1], ["z", 8], [16, ch], [16, 16], [16, 0], [16, 0], [32, sr * 65536 >>> 0]]), vidMp4Box("esds", [vidMp4Bytes([[32, 0]]), esd])]);
  }
  function vidMp4Asc(sr, ch) {   /* AAC-LC の AudioSpecificConfig（ブラウザが渡さない時だけ自分で作る） */
    const fi = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000].indexOf(sr);
    return new Uint8Array([(2 << 3) | (fi >> 1), ((fi & 1) << 7) | (ch << 3)]);
  }
  const V3K = ["し", "香", "馬", "銀", "金", "角", "飛", "王", ""];
  const V3M = {
    id() { const o = new Float32Array(16); o[0] = o[5] = o[10] = o[15] = 1; return o; },
    mul(a, b) { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; },
    tr(x, y, z) { const o = V3M.id(); o[12] = x; o[13] = y; o[14] = z; return o; },
    sc(x, y, z) { const o = V3M.id(); o[0] = x; o[5] = y; o[10] = z; return o; },
    ry(a) { const o = V3M.id(), c = Math.cos(a), s = Math.sin(a); o[0] = c; o[2] = -s; o[8] = s; o[10] = c; return o; },
    rz(a) { const o = V3M.id(), c = Math.cos(a), s = Math.sin(a); o[0] = c; o[1] = s; o[4] = -s; o[5] = c; return o; },
    rx(a) { const o = V3M.id(), c = Math.cos(a), s = Math.sin(a); o[5] = c; o[6] = s; o[9] = -s; o[10] = c; return o; },
    persp(fy, asp, n, f) { const t = 1 / Math.tan(fy / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; },
    look(e, c) { const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], nz = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; },
      cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      const z = nz(sub(e, c)), x = nz(cr([0, 1, 0], z)), y = cr(z, x), o = V3M.id();
      o[0] = x[0]; o[4] = x[1]; o[8] = x[2]; o[1] = y[0]; o[5] = y[1]; o[9] = y[2]; o[2] = z[0]; o[6] = z[1]; o[10] = z[2]; o[12] = -dt(x, e); o[13] = -dt(y, e); o[14] = -dt(z, e); return o; },
    xf(m, p) { const [x, y, z] = p, w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w]; }
  };
  function vid3dPieceLayers(sty, q) { const S = q === "lite" ? 1 : 2; return {cv: vid3dAtlas(sty, S), w: 128 * S, h: 160 * S}; }
  function vid3dAtlas(sty, S) {   /* 字の絵: 3×3 の升（1 升 128×160）。駒の先が升の上 */
    /* v248.2 KS: 見やすい（縁・濃い字・香は朱・王は金茶）と本物風（繊維・維管束・面取り・彫った字・裏は皮。v250.23 KB から節の横線なし）。sty は komaSty() */
    S = S || 1; const cv = document.createElement("canvas"); cv.width = 384 * S; cv.height = 640 * S; const c = cv.getContext("2d"); c.setTransform(S, 0, 0, S, 0, 0);
    let sd = 0x2545f491; const rnd = () => { sd = (Math.imul(sd ^ (sd >>> 15), 2246822519) + 0x6d2b79f5) | 0; return ((sd >>> 8) & 0xffff) / 65536; };   /* 決まった乱数（毎回同じ絵） */
    const PG = [[0.5, 0], [0.84, 0.24], [0.9, 1], [0.1, 1], [0.16, 0.24]];   /* 駒の形を升の中の座標で（先が上） */
    const poly = (x, y, k) => { c.beginPath(); PG.forEach(([pu, pv], j) => { const px = x + 64 + (pu - 0.5) * 128 * k, py = y + 80 + (pv - 0.5) * 160 * k; if (j) c.lineTo(px, py); else c.moveTo(px, py); }); c.closePath(); };
    const real = sty === "real" || sty === "hen", mj = sty === "mj" || sty === "dot", ink = k => mj ? komaGly().col[komaKey(k)] || "#1a1a1a" : k === "香" ? (real ? "#8e2414" : "#a8301a") : (k === "王" && !real) ? "#6e4a06" : "#1b140f";   /* v248.3 KV: 麻雀牌の字の色 */
    const lin = (x0, y0, x1, y1, st) => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
    V3K.forEach((k, i) => { const x = (i % 3) * 128, y = Math.floor(i / 3) * 160;
      c.save(); c.beginPath(); c.rect(x, y, 128, 160); c.clip();
      if (mj) {   /* v248.3 KV: 麻雀牌（表は白い地・裏は緑の背）。3D の上の面は升の横 0.1〜0.9 */
        c.fillStyle = k ? lin(x, y, x, y + 160, [[0, "#fdfaf2"], [1, "#ece3cb"]]) : lin(x, y, x, y + 160, [[0, "#39a36e"], [1, "#1b6740"]]); c.fillRect(x, y, 128, 160);
        c.fillStyle = lin(x, y, x, y + 60, [[0, "rgba(255,255,255,.5)"], [1, "rgba(255,255,255,0)"]]); c.fillRect(x, y, 128, 60);
      } else if (real && k) {
        c.fillStyle = lin(x, y, x + 128, y + 160, [[0, "#ecd6a2"], [1, "#d3b271"]]); c.fillRect(x, y, 128, 160);
        for (let j = 0; j < 46; j++) { const fx = x + rnd() * 128, al = 0.05 + rnd() * 0.16; c.strokeStyle = rnd() < 0.3 ? "rgba(255,246,220," + al + ")" : "rgba(110,72,24," + al + ")"; c.lineWidth = 0.6 + rnd() * 1.4; c.beginPath(); c.moveTo(fx, y); c.lineTo(fx + (rnd() - 0.5) * 3, y + 160); c.stroke(); }
        c.fillStyle = "rgba(100,62,20,.28)"; for (let j = 0; j < 70; j++) { c.beginPath(); c.ellipse(x + rnd() * 128, y + rnd() * 160, 0.8, 1.8, 0, 0, 7); c.fill(); }
        c.fillStyle = lin(x, y, x + 128, y, [[0.25, "rgba(255,255,240,0)"], [0.42, "rgba(255,250,228,.22)"], [0.6, "rgba(255,255,240,0)"]]); c.fillRect(x, y, 128, 160);
      } else if (real) {
        c.fillStyle = lin(x, y, x + 128, y, [[0, "#74561e"], [0.35, "#a8873c"], [0.5, "#bb9c50"], [0.75, "#93742f"], [1, "#62481a"]]); c.fillRect(x, y, 128, 160);
        for (let j = 0; j < 30; j++) { const fx = x + rnd() * 128; c.strokeStyle = "rgba(40,30,6," + (0.05 + rnd() * 0.1) + ")"; c.lineWidth = 0.6 + rnd(); c.beginPath(); c.moveTo(fx, y); c.lineTo(fx, y + 160); c.stroke(); }
        /* v250.23 KB: ここで描いていた節の横の帯はやめた（Sonar 2026-12-19） */   /* 節 */
        c.fillStyle = lin(x, y, x + 128, y, [[0.3, "rgba(255,250,220,0)"], [0.45, "rgba(255,250,220,.25)"], [0.55, "rgba(255,250,220,0)"]]); c.fillRect(x, y, 128, 160);
      } else {
        c.fillStyle = lin(x, y, x + 128, y + 160, [[0, k ? "#faefd2" : "#6a6432"], [1, k ? "#e8d29e" : "#47431f"]]); c.fillRect(x, y, 128, 160);
        c.strokeStyle = k ? "rgba(120,80,30,.07)" : "rgba(190,180,110,.12)"; c.lineWidth = 2;
        for (let j = 0; j < 7; j++) { c.beginPath(); c.moveTo(x + 8 + j * 18, y); c.lineTo(x + 8 + j * 18, y + 160); c.stroke(); }
      }
      if (mj) { c.beginPath(); c.roundRect(x + 16, y + 4, 96, 152, 14); c.lineWidth = 4; c.strokeStyle = k ? "rgba(110,98,72,.55)" : "rgba(220,255,230,.35)"; c.stroke(); }   /* v248.3 KV: 牌の縁 */
      else if (real) { poly(x, y, 0.95); c.lineWidth = 4; c.strokeStyle = k ? "rgba(90,58,18,.22)" : "rgba(20,14,2,.25)"; c.stroke();   /* 面取りの影 */
        poly(x, y, 0.9); c.lineWidth = 2.5; c.strokeStyle = k ? "rgba(255,244,210,.35)" : "rgba(255,236,170,.18)"; c.stroke(); }   /* 面取りの光 */
      else { poly(x, y, 0.95); c.lineWidth = 6; c.strokeStyle = k ? "rgba(70,48,18,.62)" : "rgba(230,214,150,.55)"; c.stroke(); }   /* 縁 */
      if (k && (sty === "dot" || sty === "hen")) komaGlyDraw(c, sty, k, x, y);   /* v248.3 KV */
      else if (k) { c.textAlign = "center"; c.textBaseline = "middle";
        c.font = (k === "王" && !mj ? '700 82px "Yuji Boku", ' : (real ? "700 78px " : "800 84px ")) + '"Hiragino Mincho ProN", "Noto Serif JP", serif';
        if (real) { c.fillStyle = "rgba(255,240,200,.85)"; c.fillText(k, x + 64, y + 98.5); c.fillStyle = "rgba(40,24,6,.9)"; c.fillText(k, x + 64, y + 95); }   /* 彫り: 下の縁の光・上の縁の影 */
        c.fillStyle = ink(k); c.fillText(k, x + 64, y + (real ? 96.5 : mj ? 86 : 98)); }
      c.restore(); });
    { const x = 0, y = 480, rl = sty === "real" || sty === "hen";
      c.save(); c.beginPath(); c.rect(x, y, 128, 160); c.clip();
      c.fillStyle = lin(x, y, x, y + 160, rl ? [[0, "#d9bb7c"], [0.5, "#cca866"], [1, "#b8924f"]] : [[0, "#eedcaa"], [0.5, "#e6d199"], [1, "#d6be82"]]); c.fillRect(x, y, 128, 160);
      for (let j = 0; j < (rl ? 22 : 8); j++) { const fy = y + 6 + rnd() * 148; c.strokeStyle = rnd() < 0.3 ? "rgba(255,246,220," + (0.08 + rnd() * 0.12) + ")" : "rgba(110,72,24," + (0.06 + rnd() * (rl ? 0.16 : 0.06)) + ")"; c.lineWidth = 1 + rnd() * 2.5; c.beginPath(); c.moveTo(x, fy); c.lineTo(x + 128, fy + (rnd() - 0.5) * 2); c.stroke(); }
      if (rl) { c.fillStyle = "rgba(96,60,20,.30)"; for (let j = 0; j < 90; j++) { c.beginPath(); c.ellipse(x + rnd() * 128, y + 8 + rnd() * 144, 1.6, 0.9, 0, 0, 7); c.fill(); } }
      c.restore(); }
    return cv;
  }
  function vid3dLost() { return V3.lost || (V3.ok === true && !!V3.gl && V3.gl.isContextLost()); }
  function vid3dWatch(cv) {
    cv.addEventListener("webglcontextlost", e => { e.preventDefault(); V3.lost = true; V3.lostN++; try { pbSync(); } catch { /* 続ける */ } });
    cv.addEventListener("webglcontextrestored", () => { vid3dResReset(); V3.backN++; try { pbSync(); } catch { /* 続ける */ } });
  }
  function vid3dInit() {   /* 1 度だけ: 描く場・影の絵の決まり・駒の形・字の絵。できなければ false */
    if (vid3dLost()) return false;   /* v250.1 SG: 失っている間は覚えずに false */
    if (V3.ok !== null) return V3.ok;
    V3.ok = false;
    try {
      const cv = V3.cv || document.createElement("canvas"); if (!V3.cv) { cv.width = 8; cv.height = 8; V3.cv = cv; vid3dWatch(cv); }
      const gl = cv.getContext("webgl2", {antialias: true, preserveDrawingBuffer: false, premultipliedAlpha: false}); if (!gl) { V3.diag.err = "webgl2 なし"; return false; }
      V3.gl = gl; V3.resources = [];
      const sh = (t, s) => { const o = vid3dRes("shader", gl.createShader(t), "core"); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) || "shader"); return o; };
      const pg = vid3dRes("program", gl.createProgram(), "core");
      gl.attachShader(pg, sh(gl.VERTEX_SHADER, "#version 300 es\nin vec3 aP;in vec3 aN;in vec2 aT;uniform mat4 uVP;uniform mat4 uM;uniform mat3 uN;out vec3 vN;out vec2 vT;out vec3 vW;" +
        "void main(){vec4 w=uM*vec4(aP,1.);vW=w.xyz;vN=uN*aN;vT=aT;gl_Position=uVP*w;}"));
      gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, "#version 300 es\n#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nprecision mediump sampler2DArray;" +
        "in vec3 vN;in vec2 vT;in vec3 vW;uniform sampler2D uTex;uniform sampler2DArray uArr;uniform float uLayer;uniform vec4 uUV;uniform vec4 uCol;uniform float uMode;uniform vec3 uL;uniform vec3 uTint;" +
        "uniform vec3 uEye;uniform vec4 uMat;uniform vec3 uSpec;uniform float uFill;out vec4 o;" +
        "void main(){" +
        "if(uMode>5.5){vec2 q=abs(vT-.5)*2.;float r=pow(pow(q.x,4.)+pow(q.y,4.),.25);o=vec4(0.,0.,0.,(1.-smoothstep(.62,1.,r))*uCol.a);return;}" +
        "if(uMode>1.5&&uMode<2.5){float r=length(vT-.5)*2.;o=vec4(0.,0.,0.,(1.-smoothstep(.35,1.,r))*uCol.a);return;}" +
        "vec4 c;" +
        "if(uMode>4.5){float q=max(abs(vW.x),abs(vW.z));c=vec4(vec3(.086,.278,.278)*(1.12-.14*smoothstep(0.,5.,length(vW.xz)))*(1.-.42*smoothstep(4.7,5.25,q)),1.);}" +
        "else if(uMode>3.5){c=texture(uArr,vec3(vT,uLayer));}" +
        "else if(uMode>2.5){c=vec4(texture(uTex,vT).rgb*uCol.rgb,1.);}" +
        "else if(uMode>.5){c=texture(uTex,uUV.xy+vT*uUV.zw);}else{c=uCol;}" +
        "if(uMat.z<.5){o=vec4(c.rgb+uTint,c.a);return;}" +
        "vec3 n=normalize(vN),L=normalize(uL);float d=max(dot(n,L),0.);" +
        "vec3 b=pow(max(c.rgb,0.),vec3(2.2));" +
        "vec3 am=mix(vec3(.14),vec3(.30),clamp(n.y*.5+.5,0.,1.));" +
        "vec3 col=b*(am+.75*d+uFill*max(dot(n,vec3(.7,.408,-.583)),0.));" +
        "if(uMat.x>0.&&uMat.w>.5){vec3 h=L+normalize(uEye-vW);float hl=length(h);if(hl>1e-4)col+=uSpec*uMat.x*pow(max(dot(n,h/hl),0.),uMat.y)*step(1e-4,d);}" +
        "o=vec4(pow(clamp(col,0.,1.),vec3(1./2.2))+uTint,c.a);}"));
      gl.linkProgram(pg); if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pg) || "link");
      const u = {}; ["uVP", "uM", "uN", "uTex", "uArr", "uLayer", "uUV", "uCol", "uMode", "uL", "uTint", "uEye", "uMat", "uSpec", "uFill"].forEach(n => { u[n] = gl.getUniformLocation(pg, n); });
      /* 駒の形（幅 0.8・長さ 1・厚み 0.24）。上の面・下の面・横の面の順。字の絵の座標は u＝0.5−x・v＝0.5−z（先が上・持ち主から見て字が正しい向き） */
      const T = 0.24, v = [];
      const put = (x, y, z, nx, ny, nz, tu, tv) => v.push(x, y, z, nx, ny, nz, tu, tv);
      const ext = vid3dPieceMesh(put, () => v.length / 8);
      const n0 = v.length / 8;   /* 平らな四角（影・台）: x・z が −0.5〜0.5 */
      for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) put(x, 0, z, 0, 1, 0, x + 0.5, z + 0.5);
      const nb = v.length / 8, R = [[-0.4, -0.5], [0.4, -0.5], [0.4, 0.5], [-0.4, 0.5]];   /* v248.3 KV: 麻雀牌の形（四角）。上の面 6・下の面 6・横の上の帯 24（白い地）・下の帯 24（緑の背） */
      for (const [y, ny] of [[T, 1], [0, -1]]) for (const j of [0, 1, 2, 0, 2, 3]) put(R[j][0], y, R[j][1], 0, ny, 0, 0.5 - R[j][0], 0.5 - R[j][1]);
      for (const [y0, y1] of [[T * 0.42, T], [0, T * 0.42]]) for (let i = 0; i < 4; i++) { const a = R[i], b = R[(i + 1) % 4], nx = i === 1 ? 1 : i === 3 ? -1 : 0, nz = i === 0 ? -1 : i === 2 ? 1 : 0;
        for (const [p, y] of [[a, y0], [b, y0], [b, y1], [a, y0], [b, y1], [a, y1]]) put(p[0], y, p[1], nx, 0, nz, 0, 0); }
      const nc = v.length / 8;   /* v249.4 FG: 人形の箱（前の面 6 が顔の絵・残り 30）と球（10×6） */
      for (const [n, A, B] of [[[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [1, 0, 0], [0, 1, 0]], [[1, 0, 0], [0, 0, 1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, 1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]]])
        for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) put(n[0] / 2 + A[0] * s / 2 + B[0] * t / 2, n[1] / 2 + A[1] * s / 2 + B[1] * t / 2, n[2] / 2 + A[2] * s / 2 + B[2] * t / 2, n[0], n[1], n[2], n[2] > 0 ? (s + 1) / 2 : 0, n[2] > 0 ? (1 - t) / 2 : 0);
      const ns = v.length / 8, sp = (i, j) => { const th = Math.PI * j / 6, ph = 2 * Math.PI * i / 10; return [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)]; };
      for (let j = 0; j < 6; j++) for (let i = 0; i < 10; i++) for (const [di, dj] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const p = sp(i + di, j + dj); put(p[0] / 2, p[1] / 2, p[2] / 2, p[0], p[1], p[2], 0, 0); }
      const nsN = v.length / 8 - ns;
      const atm = Object.assign(vid3dAtMeshes(put, () => v.length / 8), vid3dHbMeshes(put, () => v.length / 8)); Object.assign(ext, vid3dTableMesh(put, () => v.length / 8)); Object.assign(ext, vid3dShapeMesh(put, () => v.length / 8));   /* v249.12 AT: 装甲の形 */
      const buf = vid3dRes("buffer", gl.createBuffer(), "core"); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
      const va = vid3dRes("vao", gl.createVertexArray(), "core"); gl.bindVertexArray(va);
      const at = (n, k, off) => { const l = gl.getAttribLocation(pg, n); if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 32, off); } }; at("aP", 3, 0); at("aN", 3, 12); at("aT", 2, 24);
      const tex = vid3dRes("texture", gl.createTexture(), "core"); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, vid3dWoodCanvas()); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      V3.arr = null; V3.arrKey = ""; V3.sty = komaSty();
      { const geo = V3.diag.geo; V3.meshes = {}; V3.diag = {draws: 0, miss: {}, mat: {}, sing: 0, skip: 0, noEye: 0, texN: 0, freed: 0, err: "", geo: null}; V3.diag.geo = geo; V3.pal = {}; }
      [["quad", n0, 6],
       ["piece.tile.front", nb, 6], ["piece.tile.back", nb + 6, 6], ["piece.tile.sideTop", nb + 12, 24], ["piece.tile.sideBottom", nb + 36, 24],
       ["primitive.box", nc, 36], ["primitive.boxFace", nc, 6], ["primitive.boxBody", nc + 6, 30], ["primitive.sphere", ns, nsN]].forEach(r => vid3dMeshReg(r[0], r[1], r[2]));
      Object.keys(atm).forEach(k => vid3dMeshReg(k, atm[k][0], atm[k][1])); Object.keys(ext).forEach(k => vid3dMeshReg(k, ext[k][0], ext[k][1])); vid3dMeshReg("primitive.rbox", ext["primitive.rboxFace"][0], ext["primitive.rboxFace"][1] + ext["primitive.rboxBody"][1]);
      { const Q = V3.meshes;
        Object.assign(V3, {cv, gl, pg, u, buf, va, tex, nTop: Q["piece.bamboo.front"].count, nBot: Q["piece.bamboo.back"].count, nSide: Q["piece.bamboo.side"].count, n0: Q.quad.first, nb: Q["piece.tile.front"].first, nc: Q["primitive.box"].first, ns: Q["primitive.sphere"].first, nsN: Q["primitive.sphere"].count, atm, ok: true}); }   /* v249.4 FG: nc・ns・nsN */
    } catch (e) { V3.ok = false; V3.diag.err = String((e && e.message) || e); vid3dResFree(() => true); }
    return V3.ok;
  }
  function vid3dMeshReg(name, first, count) { V3.meshes[name] = {first, count}; }
  const V3MAT = {
    bambooCut: {s: 0.10, n: 24, lit: 1, c: [1, 1, 1]}, bambooSkin: {s: 0.18, n: 40, lit: 1, c: [1, 1, 1]}, tile: {s: 0.20, n: 40, lit: 1, c: [1, 1, 1]},
    wood: {s: 0.12, n: 28, lit: 1, c: [1, 1, 1]}, cloth: {s: 0.02, n: 12, lit: 1, c: [1, 1, 1]}, porcelain: {s: 0.25, n: 56, lit: 1, c: [1, 1, 1]},
    trimMetal: {s: 0.30, n: 64, lit: 1, c: [1, 0.86, 0.55]}, skin: {s: 0.05, n: 20, lit: 1, c: [1, 1, 1]}, hairFur: {s: 0.03, n: 16, lit: 1, c: [1, 1, 1]},
    paintedArmor: {s: 0.18, n: 36, lit: 1, c: [1, 1, 1]}, joint: {s: 0.03, n: 16, lit: 1, c: [1, 1, 1]}, metal: {s: 0.30, n: 64, lit: 1, c: [0.9, 0.93, 1]},
    face: {s: 0, n: 1, lit: 1, c: [1, 1, 1]}, unlitOverlay: {s: 0, n: 1, lit: 0, c: [0, 0, 0]}
  };
  const V3MT = {
    at: {armor: "paintedArmor", sec: "paintedArmor", edge: "paintedArmor", joint: "joint", metal: "metal", acc: "trimMetal"},
    human: {body: "cloth", trim: "cloth", skin: "skin", hair: "hairFur", hair2: "hairFur"},
    bear: {body: "hairFur", trim: "hairFur", skin: "hairFur", hair: "hairFur", hair2: "hairFur"},
    hito: {body: "cloth", inner: "cloth", trim: "trimMetal", skin: "porcelain", hair: "cloth", hair2: "trimMetal"}
  };
  function vid3dSetModel(m) {
    const a = m[0], b = m[1], c = m[2], d = m[4], e = m[5], f = m[6], g = m[8], h = m[9], i = m[10];
    const A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, det = a * A + b * B + c * C, N = V3.nm;
    if (!(Math.abs(det) > 1e-12)) { V3.diag.sing++; V3.modelOk = false; return false; }
    const r = 1 / det;
    N[0] = A * r; N[1] = B * r; N[2] = C * r; N[3] = (c * h - b * i) * r; N[4] = (a * i - c * g) * r; N[5] = (b * g - a * h) * r; N[6] = (b * f - c * e) * r; N[7] = (c * d - a * f) * r; N[8] = (a * e - b * d) * r;
    V3.gl.uniformMatrix4fv(V3.u.uM, false, m); V3.gl.uniformMatrix3fv(V3.u.uN, false, N); V3.modelOk = true;
    return true;
  }
  function vid3dSetMaterial(id, base) {
    const gl = V3.gl, u = V3.u, m = V3MAT[id] || V3MAT.cloth, f = V3.frame;
    if (!V3MAT[id]) V3.diag.mat[id] = (V3.diag.mat[id] || 0) + 1;
    V3.mat = id;
    gl.uniform4f(u.uMat, m.s, m.n, m.lit, f && f.eye ? 1 : 0); gl.uniform3f(u.uSpec, m.c[0], m.c[1], m.c[2]);
    if (base) gl.uniform4f(u.uCol, base[0], base[1], base[2], base.length > 3 ? base[3] : 1);
  }
  function vid3dDrawMesh(name) {
    const g = V3.meshes[name];
    if (!g) { V3.diag.miss[name] = (V3.diag.miss[name] || 0) + 1; return 0; }
    if (!V3.modelOk) { V3.diag.skip++; return 0; }
    V3.gl.drawArrays(V3.gl.TRIANGLES, g.first, g.count); V3.diag.draws++;
    return g.count;
  }
  function vid3dKomaTexSync() {
    const gl = V3.gl, sy = komaSty(), q = vid3dQuality(), key = sy + ":" + q;
    if (V3.arr && V3.arrKey === key) return true;
    const L = vid3dPieceLayers(sy, q), w = L.w, h = L.h, lv = Math.floor(Math.log2(Math.max(w, h))) + 1, t = vid3dRes("texture", gl.createTexture(), "piece:" + key), cx = L.cv.getContext("2d");
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, lv, gl.RGBA8, w, h, 10);
    for (let i = 0; i < 10; i++) { const d = cx.getImageData((i % 3) * w, Math.floor(i / 3) * h, w, h); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, d); }
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const er = gl.getError(); gl.activeTexture(gl.TEXTURE0);
    if (er !== gl.NO_ERROR) { vid3dResFree(r => r.obj === t); V3.diag.err = "array texture " + er; return !!V3.arr; }
    vid3dResFree(r => r.owner.slice(0, 6) === "piece:" && r.obj !== t);
    V3.arr = t; V3.arrKey = key; V3.sty = sy; V3.q = q; V3.arrInfo = {w, h, layers: 10, levels: lv}; V3.diag.texN++;
    return true;
  }
  function vid3dFramePrep() {
    const gl = V3.gl;
    gl.useProgram(V3.pg); gl.bindVertexArray(V3.va);
    if (!vid3dKomaTexSync()) return false;
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, V3.arr); gl.uniform1i(V3.u.uArr, 1);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, V3.tex); gl.uniform1i(V3.u.uTex, 0);
    return true;
  }
  function vid3dFrameBegin(f) {
    const gl = V3.gl, u = V3.u, e = f.eye && f.eye.length === 3 && f.eye.every(Number.isFinite) ? f.eye : null, q = f.quality === "lite" ? "lite" : "std";
    if (!e) V3.diag.noEye++;
    V3.frame = {vp: f.vp, eye: e, quality: q};
    gl.viewport(0, 0, f.width, f.height); gl.depthMask(true); gl.clearColor(0.043, 0.078, 0.102, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(u.uVP, false, f.vp); gl.uniform3f(u.uL, -0.35, 1, 0.55); gl.uniform3f(u.uTint, 0, 0, 0); gl.uniform3f(u.uEye, e ? e[0] : 0, e ? e[1] : 0, e ? e[2] : 0);
    gl.uniform1f(u.uFill, q === "lite" ? 0 : 0.12); gl.uniform1f(u.uLayer, 0); gl.uniform4f(u.uUV, 0, 0, 1, 1); gl.uniform1f(u.uMode, 0);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
    vid3dSetMaterial("cloth", [0, 0, 0, 1]);
  }
  function vid3dDrawTable() {
    const gl = V3.gl, u = V3.u;
    if (!vid3dSetModel(V3M.id())) return;
    gl.uniform1f(u.uMode, 5); vid3dSetMaterial("cloth", [1, 1, 1, 1]); vid3dDrawMesh("table.surface");
    gl.uniform1f(u.uMode, 3); vid3dSetMaterial("wood", [1, 1, 1, 1]); vid3dDrawMesh("table.frame");
    vid3dSetMaterial("wood", [0.62, 0.6, 0.58, 1]); vid3dDrawMesh("table.body");
    gl.uniform1f(u.uMode, 0);
  }
  function vid3dDrawTurnGlow(g) {
    if (!g || !(g.q > 0)) return;
    const gl = V3.gl, u = V3.u, R = V3M.mul(V3M.tr(g.x, 0.003, g.z), V3M.ry(g.yaw));
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1f(u.uMode, 0);
    vid3dSetMaterial("unlitOverlay", [g.col[0], g.col[1], g.col[2], 0.32 * g.q]); vid3dSetModel(V3M.mul(R, V3M.sc(10.6, 1, 0.78))); vid3dDrawMesh("quad");
    vid3dSetMaterial("unlitOverlay", [g.col[0], g.col[1], g.col[2], 0.5 * g.q]); vid3dSetModel(V3M.mul(R, V3M.sc(10.6, 1, 0.16))); vid3dDrawMesh("quad");
    gl.depthMask(true); gl.disable(gl.BLEND);
  }
  function vid3dDrawPieceShadows(pieces) {
    const gl = V3.gl, u = V3.u, lite = V3.frame.quality === "lite", tile = vid3dPieceTile();
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1f(u.uMode, 2);
    pieces.forEach(p => { const l = p.lift, s = p.scale;
      vid3dSetMaterial("unlitOverlay", [0, 0, 0, (lite ? 0.40 : 0.30) / (1 + 3 * l)]);
      vid3dSetModel(V3M.mul(V3M.tr(p.x + 0.07 + l * 0.5, 0.004, p.z - 0.09 - l * 0.8), V3M.mul(V3M.ry(p.yaw), V3M.sc((1.15 + l * 1.2) * s, 1, (1.28 + l * 1.2) * s)))); vid3dDrawMesh("quad"); });
    if (!lite) { gl.uniform1f(u.uMode, 6);
      pieces.forEach(p => { const l = p.lift, s = V3.PS * p.scale, k = 1 - Math.min(1, l / 0.08), a = 0.22 * k * k * (3 - 2 * k);
        if (!(a > 0.004)) return;
        vid3dSetMaterial("unlitOverlay", [0, 0, 0, a]);
        vid3dSetModel(V3M.mul(V3M.tr(p.x + 0.015, 0.0046, p.z - 0.02), V3M.mul(V3M.ry(p.yaw), V3M.sc((tile ? 0.95 : 0.93) * s, 1, 1.13 * s)))); vid3dDrawMesh("quad"); }); }
    gl.uniform1f(u.uMode, 0); gl.depthMask(true); gl.disable(gl.BLEND);
  }
  function vid3dPieceTile() { return V3.sty === "mj" || V3.sty === "dot"; }
  function vid3dPieceModel(p) {
    const T = 0.24, fl = p.down * Math.PI, s = V3.PS * p.scale, t = p.tint || [0, 0, 0];
    vid3dSetModel(V3M.mul(V3M.tr(p.x, p.lift, p.z), V3M.mul(V3M.ry(p.yaw), V3M.mul(V3M.rx(p.tilt), V3M.mul(V3M.tr(0, T / 2, 0), V3M.mul(V3M.rz(fl), V3M.mul(V3M.tr(0, -T / 2, 0), V3M.sc(s, 1, s))))))));
    V3.gl.uniform3f(V3.u.uTint, t[0], t[1], t[2]);
  }
  function vid3dPieceFace(p, front) {
    const gl = V3.gl, u = V3.u, i0 = V3K.indexOf(p.k || ""), i = front ? (i0 < 0 ? 8 : i0) : 8, tile = vid3dPieceTile();
    gl.uniform1f(u.uMode, 4); gl.uniform1f(u.uLayer, i); vid3dSetMaterial(tile ? "tile" : front && i < 8 ? "bambooCut" : "bambooSkin", null);
    vid3dDrawMesh((tile ? "piece.tile." : "piece.bamboo.") + (front ? "front" : "back"));
  }
  function vid3dPieceSide(p, tile) {
    const gl = V3.gl, u = V3.u;
    if (tile) { gl.uniform1f(u.uMode, 0); vid3dSetMaterial("tile", [0.95, 0.93, 0.85, 1]); vid3dDrawMesh("piece.tile.sideTop"); vid3dSetMaterial("tile", [0.15, 0.48, 0.31, 1]); vid3dDrawMesh("piece.tile.sideBottom"); }
    else { gl.uniform1f(u.uMode, 4); gl.uniform1f(u.uLayer, 9); vid3dSetMaterial("bambooCut", null); vid3dDrawMesh("piece.bamboo.edge"); vid3dDrawMesh("piece.bamboo.side"); }
  }
  function vid3dPiecesEnd() { V3.gl.uniform1f(V3.u.uMode, 0); V3.gl.uniform3f(V3.u.uTint, 0, 0, 0); vid3dSetMaterial("cloth", null); }
  function vid3dFrameEnd() {
    const gl = V3.gl, u = V3.u;
    gl.uniform1f(u.uMode, 0); gl.uniform3f(u.uTint, 0, 0, 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, V3.tex); gl.depthMask(true); gl.disable(gl.BLEND);
  }
  function vid3dPiece(it, scale, tint) {
    return {x: it.x, z: it.z, yaw: it.yaw, k: it.k, down: it.down || 0, lift: it.lift || 0, tilt: it.tilt || 0, scale, tint};
  }
  function vid3dPal(c, kind) {
    const key = kind + ":" + Object.keys(c).map(k => c[k]).join(""), hit = V3.pal[key];
    if (hit) return hit;
    const o = {}, t = V3MT[kind] || {};
    Object.keys(c).forEach(k => { o[k] = {h: c[k], mt: t[k] || "cloth"}; });
    V3.pal[key] = o;
    return o;
  }
  function vid3dRes(kind, obj, owner) { if (obj) V3.resources.push({kind, obj, owner}); return obj; }
  function vid3dResFree(pred) {
    const gl = V3.gl, live = !!gl && !gl.isContextLost();
    V3.resources = V3.resources.filter(r => {
      if (!pred(r)) return true;
      if (live) { if (r.kind === "texture") gl.deleteTexture(r.obj); else if (r.kind === "buffer") gl.deleteBuffer(r.obj); else if (r.kind === "vao") gl.deleteVertexArray(r.obj); else if (r.kind === "program") gl.deleteProgram(r.obj); else gl.deleteShader(r.obj); }
      V3.diag.freed++;
      return false;
    });
  }
  function vid3dResReset() {
    V3.resources = [];
    Object.assign(V3, {lost: false, ok: null, gl: null, pg: null, u: null, buf: null, va: null, tex: null, chTx: null, key: "", arr: null, arrKey: "", arrInfo: null, pal: {}, meshes: {}, qJob: null});
  }
  function vid3dHeadMesh() { return V3.frame && V3.frame.quality === "lite" ? "primitive.headLite" : "primitive.head"; }
  function vid3dShapeMesh(put, cnt) {
    const out = {}, mk = (name, f) => { const s = cnt(); f(); out[name] = [s, cnt() - s]; };
    const sphere = (name, NU, NV) => mk(name, () => { const pt = (i, j) => { const th = Math.PI * j / NV, ph = 2 * Math.PI * (i % NU) / NU; return j === 0 ? [0, 1, 0] : j === NV ? [0, -1, 0] : [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)]; };
      for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const q = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].map(([di, dj]) => pt(i + di, j + dj));
        (j === 0 ? q.slice(3) : j === NV - 1 ? q.slice(0, 3) : q).forEach(p => put(p[0] / 2, p[1] / 2, p[2] / 2, p[0], p[1], p[2], 0, 0)); } });
    sphere("primitive.head", 24, 16); sphere("primitive.headLite", 16, 10);
    const B = 0.06, H = 0.5, g = H - B, AX = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], add3 = (a, b, c) => [a[0] + b[0] + c[0], a[1] + b[1] + c[1], a[2] + b[2] + c[2]], mul = (v, k) => [v[0] * k, v[1] * k, v[2] * k];
    const QD = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
    const face = (n, A, Bv, uv) => QD.forEach(([s, t]) => { const p = add3(mul(n, H), mul(A, s * g), mul(Bv, t * g)); put(p[0], p[1], p[2], n[0], n[1], n[2], uv ? (s + 1) / 2 : 0, uv ? (1 - t) / 2 : 0); });
    mk("primitive.rboxFace", () => face([0, 0, 1], [1, 0, 0], [0, 1, 0], true));
    mk("primitive.rboxBody", () => {
      [[[0, 0, -1], [1, 0, 0], [0, 1, 0]], [[1, 0, 0], [0, 0, 1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, 1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]]].forEach(([n, A, Bv]) => face(n, A, Bv, false));
      for (let a = 0; a < 3; a++) for (let b = a + 1; b < 3; b++) { const c = 3 - a - b; for (const s1 of [-1, 1]) for (const s2 of [-1, 1]) { const n1 = mul(AX[a], s1), n2 = mul(AX[b], s2), nn = mul(add3(n1, n2, [0, 0, 0]), Math.SQRT1_2);
        const P = (k1, k2, t) => add3(mul(n1, k1), mul(n2, k2), mul(AX[c], t * g)), q = [P(H, g, -1), P(H, g, 1), P(g, H, 1), P(H, g, -1), P(g, H, 1), P(g, H, -1)];
        q.forEach(p => put(p[0], p[1], p[2], nn[0], nn[1], nn[2], 0, 0)); } }
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) { const k = 1 / Math.sqrt(3);
        [[sx * H, sy * g, sz * g], [sx * g, sy * H, sz * g], [sx * g, sy * g, sz * H]].forEach(p => put(p[0], p[1], p[2], sx * k, sy * k, sz * k, 0, 0)); }
    });
    return out;
  }
  function vid3dPieceMesh(put, cnt) {
    const P = [[-0.40, -0.5], [0.40, -0.5], [0.34, 0.26], [0, 0.5], [-0.34, 0.26]], T = 0.24, CUT = 0.035, B = 0.02, BH = 0.02, out = {}, st = {tris: 0, degen: 0, flip: 0};
    const O = [];
    for (let i = 0; i < 5; i++) { const p = P[i], a = P[(i + 4) % 5], b = P[(i + 1) % 5];
      for (const q of [a, b]) { const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz); O.push([p[0] + dx / l * CUT, p[1] + dz / l * CUT]); } }
    const n = O.length, en = O.map((p, i) => { const q = O[(i + 1) % n]; let nx = q[1] - p[1], nz = -(q[0] - p[0]); const l = Math.hypot(nx, nz); nx /= l; nz /= l;
      if (nx * (p[0] + q[0]) + nz * (p[1] + q[1]) < 0) { nx = -nx; nz = -nz; } return [nx, nz]; });
    const I = O.map((p, i) => { const n0 = en[(i + n - 1) % n], n1 = en[i], a = O[(i + n - 1) % n], c0 = n0[0] * a[0] + n0[1] * a[1] - B, c1 = n1[0] * p[0] + n1[1] * p[1] - B, d = n0[0] * n1[1] - n0[1] * n1[0];
      return [(c0 * n1[1] - c1 * n0[1]) / d, (n0[0] * c1 - n1[0] * c0) / d]; });
    const tri = (a, b, c, nn, uv) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
      st.tris++; if (Math.hypot(cx, cy, cz) < 1e-7) st.degen++;
      const fl = cx * nn[0] + cy * nn[1] + cz * nn[2] < 0, vs = fl ? [a, c, b] : [a, b, c], ts = fl ? [uv[0], uv[2], uv[1]] : uv; if (fl) st.flip++;
      vs.forEach((p, k) => put(p[0], p[1], p[2], nn[0], nn[1], nn[2], ts[k][0], ts[k][1])); };
    const mk = (name, f) => { const s = cnt(); f(); out[name] = [s, cnt() - s]; }, fuv = p => [0.5 - p[0], 0.5 - p[1]];
    const per = [0]; for (let i = 0; i < n; i++) { const q = O[(i + 1) % n]; per.push(per[i] + Math.hypot(q[0] - O[i][0], q[1] - O[i][1])); }
    mk("piece.bamboo.front", () => { for (let i = 1; i + 1 < n; i++) tri([I[0][0], T, I[0][1]], [I[i][0], T, I[i][1]], [I[i + 1][0], T, I[i + 1][1]], [0, 1, 0], [fuv(I[0]), fuv(I[i]), fuv(I[i + 1])]); });
    mk("piece.bamboo.back", () => { for (let i = 1; i + 1 < n; i++) tri([I[0][0], 0, I[0][1]], [I[i][0], 0, I[i][1]], [I[i + 1][0], 0, I[i + 1][1]], [0, -1, 0], [fuv(I[0]), fuv(I[i]), fuv(I[i + 1])]); });
    const band = (r0, y0, r1, y1, ny, v0, v1) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n, e = en[i], l = Math.hypot(1, ny), nn = [e[0] / l, ny / l, e[1] / l];
      const a = [r0[i][0], y0, r0[i][1]], b = [r0[j][0], y0, r0[j][1]], c = [r1[j][0], y1, r1[j][1]], d = [r1[i][0], y1, r1[i][1]], u0 = per[i] / 0.8, u1 = per[i + 1] / 0.8;
      tri(a, b, c, nn, [[u0, v0], [u1, v0], [u1, v1]]); tri(a, c, d, nn, [[u0, v0], [u1, v1], [u0, v1]]); } };
    mk("piece.bamboo.edge", () => { band(O, T - BH, I, T, B / BH, 0.12, 0.02); band(I, 0, O, BH, -B / BH, 0.98, 0.88); });
    mk("piece.bamboo.side", () => { band(O, BH, O, T - BH, 0, 0.88, 0.12); });
    V3.diag.geo = Object.assign(st, {n, cut: CUT, bevel: B, inset: I.map(p => [+p[0].toFixed(4), +p[1].toFixed(4)]), outer: O.map(p => [+p[0].toFixed(4), +p[1].toFixed(4)])});
    return out;
  }
  function vid3dTableMesh(put, cnt) {
    const out = {}, IN = 5.25, OUTR = 6.05, CH = 0.04, DROP = 0.35, mk = (name, f) => { const s = cnt(); f(); out[name] = [s, cnt() - s]; };
    const quad = (a, b, c, d, nn, uv) => { [[a, 0], [b, 1], [c, 2], [a, 0], [c, 2], [d, 3]].forEach(([p, k]) => put(p[0], p[1], p[2], nn[0], nn[1], nn[2], uv[k][0], uv[k][1])); };
    const rot = (p, k) => { let x = p[0], z = p[2]; for (let i = 0; i < k; i++) { const t = x; x = z; z = -t; } return [x, p[1], z]; }, rn = (v, k) => rot(v, k);
    mk("table.surface", () => quad([-IN, 0, -IN], [IN, 0, -IN], [IN, 0, IN], [-IN, 0, IN], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]));
    mk("table.frame", () => { for (let k = 0; k < 4; k++) { const e = OUTR - CH, R = p => rot(p, k), s = Math.SQRT1_2;
      quad(R([-IN, 0, IN]), R([IN, 0, IN]), R([e, 0, e]), R([-e, 0, e]), [0, 1, 0], [[(-IN) / 1.6 + k * 0.37, 0.02], [IN / 1.6 + k * 0.37, 0.02], [e / 1.6 + k * 0.37, 0.80], [-e / 1.6 + k * 0.37, 0.80]]);
      quad(R([-e, 0, e]), R([e, 0, e]), R([OUTR, -CH, OUTR]), R([-OUTR, -CH, OUTR]), rn([0, s, s], k), [[-e / 1.6 + k * 0.37, 0.80], [e / 1.6 + k * 0.37, 0.80], [OUTR / 1.6 + k * 0.37, 0.86], [-OUTR / 1.6 + k * 0.37, 0.86]]); } });
    mk("table.body", () => { for (let k = 0; k < 4; k++) { const R = p => rot(p, k);
      quad(R([-OUTR, -CH, OUTR]), R([OUTR, -CH, OUTR]), R([OUTR, -DROP, OUTR]), R([-OUTR, -DROP, OUTR]), rot([0, 0, 1], k), [[-OUTR / 1.6 + k * 0.53, 0.1], [OUTR / 1.6 + k * 0.53, 0.1], [OUTR / 1.6 + k * 0.53, 0.5], [-OUTR / 1.6 + k * 0.53, 0.5]]); } });
    return out;
  }
  function vid3dWoodCanvas() {
    const cv = document.createElement("canvas"); cv.width = 256; cv.height = 64; const c = cv.getContext("2d");
    let sd = 0x1f3d5b79; const rnd = () => { sd = (Math.imul(sd ^ (sd >>> 15), 2246822519) + 0x6d2b79f5) | 0; return ((sd >>> 8) & 0xffff) / 65536; };
    const g = c.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, "#5a3a22"); g.addColorStop(0.08, "#6f482a"); g.addColorStop(0.7, "#6a4427"); g.addColorStop(1, "#4a2f1b"); c.fillStyle = g; c.fillRect(0, 0, 256, 64);
    for (let i = 0; i < 26; i++) { const y = rnd() * 64, a = 0.05 + rnd() * 0.10, ph = rnd() * 6.28, am = 0.6 + rnd() * 1.6; c.strokeStyle = rnd() < 0.35 ? "rgba(214,160,98," + a + ")" : "rgba(42,22,8," + (a + 0.03) + ")"; c.lineWidth = 0.7 + rnd() * 1.5;
      c.beginPath(); for (let x = 0; x <= 256; x += 8) { const yy = y + am * Math.sin(x / 256 * 2 * Math.PI + ph); if (x) c.lineTo(x, yy); else c.moveTo(x, yy); } c.stroke(); }
    c.fillStyle = "rgba(20,10,4,.30)"; c.fillRect(0, 0, 256, 2.5);
    return cv;
  }
  const V3S = {S: {f: [0, -1], a: Math.PI}, N: {f: [0, 1], a: 0}, E: {f: [-1, 0], a: -Math.PI / 2}, W: {f: [1, 0], a: Math.PI / 2}};
  function vid3dAt(seat, r, side) { const s = V3S[seat], f = s.f, rt = [-f[1], f[0]]; return [-f[0] * r + rt[0] * side, -f[1] * r + rt[1] * side]; }
  function vid3dNote(rec, upto) {
    const m = upto > 0 ? rec.moves[upto - 1] : null; if (!m || !m.action) return null;
    const a = m.action, s0 = rebuildState(rec, upto - 1);
    if (a.type === "receive" && a.koma === "王" && s0.pendingAttack && s0.pendingAttack !== "王")
      return {kind: "ou", t: "王切り：「" + s0.pendingAttack + "」の攻めを王で受けました（王は飛・角・金・銀・馬を受けられます）"};
    if (a.type === "receive" && a.koma === "王" && s0.pendingAttack === "王") return {kind: "ou2", t: "王の受け：「王」の攻めを王で受けました"};   /* v247.27 V6: 王切りには数えない */
    if (a.type === "attack" && a.koma && G.kakariGotae({seat: m.seat, hand: s0.hands[m.seat] || [], hist: s0.history || []}) === a.koma
      && !rec.moves.slice(0, upto - 1).some(x => x.seat === m.seat && x.action.type === "attack" && x.action.koma === a.koma))   /* v247.27 V6: 応えは起点の後の最初の 1 回だけ（同じ駒の攻め直しには出さない） */
      return {kind: "kakari", t: "かかり応え（かかりごたえ）の形：相方の「" + a.koma + "」に同じ「" + a.koma + "」で応えました", ref: G.SEATS.find(x => x !== m.seat && G.team(x) === G.team(m.seat))};
    return null;
  }
  const V3AT = {
    solver: {w: 2.5, h: 2.4, d: 1.6, cw: 2.65, cd: 1.85, top: 2.40, sx: 1.32, sy: 1.96, sw: 1.00, L1: 1.70, L2: 2.07, uw: 0.64, fw: 0.94, fd: 0.78, hs: 0.16, hw: 0.40, fz: 0.45, bv: 0.17, n12: 1, c: {armor: "#D5C9C2", sec: "#9A83A8", edge: "#ECE1D6", joint: "#3D3942", metal: "#696670", acc: "#AA655E"}},
    strong: {w: 2.3, h: 2.4, d: 1.5, cw: 2.45, cd: 1.70, top: 2.40, sx: 1.23, sy: 1.96, sw: 0.82, L1: 1.68, L2: 2.07, uw: 0.58, fw: 0.84, fd: 0.72, hs: 0.12, hw: 0.36, fz: 0.45, bv: 0.12, c: {armor: "#BD9A62", sec: "#91754D", edge: "#E1C58F", joint: "#333532", metal: "#676B63", acc: "#685B43"}},
    t1: {w: 2.4, h: 2.5, d: 1.6, cw: 2.60, cd: 1.80, top: 2.50, sx: 1.30, sy: 2.05, sw: 0.96, L1: 1.70, L2: 2.09, uw: 0.64, fw: 0.92, fd: 0.80, hs: 0.14, hw: 0.42, fz: 0.45, bv: 0.14, c: {armor: "#444C8B", sec: "#303654", edge: "#6572AB", joint: "#292C36", metal: "#697083", acc: "#B7984E"}}
  };
  const V3ATG = 0.61;
  function vid3dAtMeshes(put, cnt) {   /* 装甲の形を作る。戻り値 {名: [始め, 数]}。外向きの法線・上下の蓋つき。角を落とした 8 角の輪を y の向きに積む */
    const out = {}, oct = (w, d, c) => { c = Math.min(c, w / 2 - 0.01, d / 2 - 0.01); return [[w / 2 - c, -d / 2], [w / 2, -d / 2 + c], [w / 2, d / 2 - c], [w / 2 - c, d / 2], [-w / 2 + c, d / 2], [-w / 2, d / 2 - c], [-w / 2, -d / 2 + c], [-w / 2 + c, -d / 2]]; };
    const ell = (w, d) => Array.from({length: 12}, (_, i) => [w / 2 * Math.sin(2 * Math.PI * (i + 0.5) / 12), -d / 2 * Math.cos(2 * Math.PI * (i + 0.5) / 12)]);   /* v249.15 RP: 12 角の楕円の輪（樽の胸） */
    const pr = (name, rings, e12) => { const f = cnt(), R = rings.map(([w, d, c, y]) => (e12 ? ell(w, d) : oct(w, d, c)).map(p => [p[0], y, p[1]])), N = R[0].length;
      for (let r = 0; r + 1 < R.length; r++) for (let i = 0; i < N; i++) { const a = R[r][i], b = R[r][(i + 1) % N], c = R[r + 1][(i + 1) % N], e = R[r + 1][i];
        const p = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], q = [e[0] - a[0], e[1] - a[1], e[2] - a[2]]; let n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
        const l = Math.hypot(n[0], n[1], n[2]) || 1; n = [n[0] / l, n[1] / l, n[2] / l]; if (n[0] * (a[0] + b[0]) + n[2] * (a[2] + b[2]) < 0) n = [-n[0], -n[1], -n[2]];
        for (const v of [a, b, c, a, c, e]) put(v[0], v[1], v[2], n[0], n[1], n[2], 0, 0); }
      for (const [ri, ny] of [[0, -1], [R.length - 1, 1]]) { const g = R[ri], y = g[0][1]; for (let i = 0; i < N; i++) for (const v of [[0, y, 0], g[i], g[(i + 1) % N]]) put(v[0], v[1], v[2], 0, ny, 0, 0, 0); }
      out[name] = [f, cnt() - f]; };
    { const f = cnt();   /* 円柱（関節の軸受け）: 12 角・半径 0.5・y −0.5〜0.5。軸と横の拡大は別でもよい（横の法線は軸に直角） */
      for (let i = 0; i < 12; i++) { const a0 = 2 * Math.PI * i / 12, a1 = 2 * Math.PI * (i + 1) / 12, P = a => [0.5 * Math.cos(a), 0.5 * Math.sin(a)], p = P(a0), q = P(a1);
        for (const [x, y, z, a] of [[p[0], -0.5, p[1], a0], [q[0], -0.5, q[1], a1], [q[0], 0.5, q[1], a1], [p[0], -0.5, p[1], a0], [q[0], 0.5, q[1], a1], [p[0], 0.5, p[1], a0]]) put(x, y, z, Math.cos(a), 0, Math.sin(a), 0, 0);
        for (const [y, ny] of [[-0.5, -1], [0.5, 1]]) for (const v of [[0, 0], p, q]) put(v[0], y, v[1], 0, ny, 0, 0, 0); }
      out.cyl = [f, cnt() - f]; }
    Object.keys(V3AT).forEach(k => { const p = V3AT[k], w = p.cw, d = p.cd, b = p.bv, sw = p.sw, fw = p.fw, fd = p.fd, uw = p.uw, A = p.L1, B = p.L2, t = p.top;   /* v249.15 RP: AT らしい体型（設計書 v2 §9）: 短い腰・細い腹の帯・厚い胸・低い首・短い腕 */
      pr(k + ".waist", [[0.70 * w, 0.62 * d, b, -0.2], [0.74 * w, 0.66 * d, b, 0.30], [0.62 * w, 0.56 * d, b, 0.42]]);
      pr(k + ".abd", [[0.52 * w, 0.52 * d, 0.08, 0.38], [0.52 * w, 0.52 * d, 0.08, 0.68]]);
      pr(k + ".lchest", [[0.78 * w, 0.82 * d, b, 0.62], [0.92 * w, 0.94 * d, b, 1.08]]);
      pr(k + ".chest", p.n12 ? [[0.90 * w, 0.90 * d, b, 1.02], [w, d, b, 1.56], [0.97 * w, 0.95 * d, b, 1.98], [0.78 * w, 0.78 * d, b, t]] : [[0.96 * w, 0.97 * d, b, 1.02], [w, d, b * 1.3, 1.60], [0.97 * w, 0.95 * d, b, 2.0], [0.80 * w, 0.80 * d, b, t]], p.n12);
      pr(k + ".sho", [[sw * 0.86, 0.56 * d, b * 0.8, -0.36], [sw, 0.62 * d, b, 0.10], [sw * 0.74, 0.52 * d, b, 0.34]]);
      pr(k + ".upper", [[uw * 0.9, uw, 0.09, 0.14 * A], [uw, uw * 1.05, 0.1, 0.5 * A], [uw * 0.88, uw * 0.95, 0.09, 0.82 * A]]);
      pr(k + ".fore", [[fw * 0.78, fd * 0.82, 0.12, 0.12 * B], [fw, fd, 0.14, 0.45 * B], [fw * 0.74, fd * 0.78, 0.1, 0.86 * B]]); });
    return out;
  }
  function vid3dIk(S, T, a, b, hint) {   /* v249.12 AT: 2 つの骨の腕（肩 S・手首 T・上腕 a・前腕 b・肘は hint の向き）。近すぎ・遠すぎは届く範囲に詰め、向きが決まらない時は決まった軸から作る（同じ入力なら同じ答え）。
       戻り値 {el（肘）, hd（手首）, v（肘が出る向き）, u（肩→手首の向き）} */
    const d = [T[0] - S[0], T[1] - S[1], T[2] - S[2]], L = Math.hypot(d[0], d[1], d[2]), eps = 1e-3;
    const uu = L > 1e-6 ? [d[0] / L, d[1] / L, d[2] / L] : [0, -1, 0], Lm = Math.max(Math.abs(a - b) + eps, Math.min(L, a + b - eps));
    const e = (a * a - b * b + Lm * Lm) / (2 * Lm), h = Math.sqrt(Math.max(0, a * a - e * e));
    const pole = hn => { const k = hn[0] * uu[0] + hn[1] * uu[1] + hn[2] * uu[2]; return [hn[0] - k * uu[0], hn[1] - k * uu[1], hn[2] - k * uu[2]]; };
    let v = pole(hint), vl = Math.hypot(v[0], v[1], v[2]);
    if (vl < 1e-4) { const ax = Math.abs(uu[0]) <= Math.abs(uu[1]) && Math.abs(uu[0]) <= Math.abs(uu[2]) ? [1, 0, 0] : Math.abs(uu[1]) <= Math.abs(uu[2]) ? [0, 1, 0] : [0, 0, 1]; v = pole(ax); vl = Math.hypot(v[0], v[1], v[2]) || 1; }
    v = [v[0] / vl, v[1] / vl, v[2] / vl];
    return {el: [S[0] + uu[0] * e + v[0] * h, S[1] + uu[1] * e + v[1] * h, S[2] + uu[2] * e + v[2] * h], hd: [S[0] + uu[0] * Lm, S[1] + uu[1] * Lm, S[2] + uu[2] * Lm], v, u: uu};
  }
  function vid3dFr(o, y, v) {   /* 骨の向き y と肘の向き v から向きの定まった座標（列: x＝曲げの軸・y＝骨・z＝外側）。o＝始まり */
    const yl = Math.hypot(y[0], y[1], y[2]) || 1, Y = [y[0] / yl, y[1] / yl, y[2] / yl], k = v[0] * Y[0] + v[1] * Y[1] + v[2] * Y[2];
    let Z = [v[0] - k * Y[0], v[1] - k * Y[1], v[2] - k * Y[2]], zl = Math.hypot(Z[0], Z[1], Z[2]);
    if (zl < 1e-4) { Z = Math.abs(Y[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1]; const k2 = Z[0] * Y[0] + Z[1] * Y[1] + Z[2] * Y[2]; Z = [Z[0] - k2 * Y[0], Z[1] - k2 * Y[1], Z[2] - k2 * Y[2]]; zl = Math.hypot(Z[0], Z[1], Z[2]); }
    Z = [Z[0] / zl, Z[1] / zl, Z[2] / zl]; const X = [Y[1] * Z[2] - Y[2] * Z[1], Y[2] * Z[0] - Y[0] * Z[2], Y[0] * Z[1] - Y[1] * Z[0]];
    return new Float32Array([X[0], X[1], X[2], 0, Y[0], Y[1], Y[2], 0, Z[0], Z[1], Z[2], 0, o[0], o[1], o[2], 1]);
  }
  function vid3dXf(M, p) { return [M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12], M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13], M[2] * p[0] + M[6] * p[1] + M[10] * p[2] + M[14]]; }
  function vid3dLean(p, hs, tg, nat, g) {
    const TH = 0.436, SH = 0.35, fz = p.fz || 0, L = p.L1 + p.L2 - 2e-3, cf = Math.cos(0.32), sf = Math.sin(0.32);
    let dx = tg[0], dz = tg[2] - fz; const l0 = Math.hypot(dx, dz);
    if (l0 < 1e-6) { dx = 0; dz = 1; } else { dx /= l0; dz /= l0; }
    if (dz < 0.3) { dz = 0.3; const l = Math.hypot(dx, dz); dx /= l; dz /= l; }
    const ax = [dz, 0, -dx], sk = [[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]];
    const mk = t => { const th = Math.min(TH, Math.max(nat, TH * t)), s = SH * t, c = Math.cos(th), sn = Math.sin(th), R = (i, j) => (i === j ? c : 0) + (1 - c) * ax[i] * ax[j] + sn * sk[i][j];
      return new Float32Array([R(0, 0), R(1, 0), R(2, 0), 0, R(0, 1), R(1, 1), R(2, 1), 0, R(0, 2), R(1, 2), R(2, 2), 0, dx * s, 0, fz + dz * s, 1]); };
    const far = t => { const S = vid3dXf(mk(t), [hs * p.sx, p.sy, 0.1]), h = Math.hypot(tg[0] - S[0], tg[2] - S[2]) || 1,
      w = [tg[0] - (tg[0] - S[0]) / h * g * cf, tg[1] + g * sf, tg[2] - (tg[2] - S[2]) / h * g * cf]; return Math.hypot(w[0] - S[0], w[1] - S[1], w[2] - S[2]) - L; };
    let t = 0;
    if (far(0) > 0) { if (far(1) >= 0) t = 1; else { let a = 0, b = 1; for (let i = 0; i < 18; i++) { const q = (a + b) / 2; if (far(q) > 0) a = q; else b = q; } t = b; } }
    return {M: mk(t), t, th: Math.min(TH, Math.max(nat, TH * t))};
  }
  function vid3dHand(p, pts, g) {   /* v249.15 RP: 運ぶ手を選ぶ（取る所・置く所の両方で、傾けて寄せても足りない長さの大きい方が小さい手。同じなら右手）。pts＝人形の座標の点 */
    const lack = hs => Math.max(...pts.map(q => { const r = vid3dLean(p, hs, q, 0, g); const S = vid3dXf(r.M, [hs * p.sx, p.sy, 0.1]); return Math.hypot(q[0] - S[0], q[1] - S[1], q[2] - S[2]) - (p.L1 + p.L2 + g); }));
    return lack(1) < lack(-1) - 1e-6 ? 1 : -1;
  }
  const V3HB = {
    strong_cooperative: {fam: "human", top: 2.30, sx: 0.88, sy: 1.95, L1: 1.78, L2: 2.00, ut: 0.48, ft: 0.40, fz: 0.45, cd: 1.10, G: 0.36, gy: 0.0, sl: "short", drop: [0, 1, 2, 3, 4, 5, 6, 7],
      pr: [[-0.2, 0.78, 0.50], [0.3, 0.80, 0.52], [0.9, 0.82, 0.53], [1.4, 0.90, 0.55], [1.75, 0.95, 0.55], [2.0, 0.88, 0.50], [2.2, 0.60, 0.42], [2.3, 0.30, 0.28]],
      c: {body: "#3f8f87", trim: "#7cbcb2", skin: "#e3a76a", hair: "#3a3a40", hair2: "#8c8c94"}},
    strong_solid: {fam: "human", top: 2.30, sx: 1.14, sy: 1.90, L1: 1.78, L2: 2.00, ut: 0.64, ft: 0.52, fz: 0.45, cd: 1.60, G: 0.36, gy: 0.0, sl: "long", drop: [0, 1, 2, 3],
      pr: [[-0.2, 1.18, 0.76], [0.4, 1.28, 0.80], [0.9, 1.30, 0.80], [1.4, 1.25, 0.76], [1.8, 1.16, 0.68], [2.05, 0.96, 0.58], [2.22, 0.60, 0.44], [2.3, 0.32, 0.30]],
      c: {body: "#5658ad", trim: "#f2ead6", skin: "#f2c49b", hair: "#d8b458", hair2: "#b48e3e"}},
    strong_bold: {fam: "bear", top: 2.40, sx: 1.04, sy: 1.93, L1: 1.72, L2: 1.92, ut: 0.70, ft: 0.62, fz: 0.45, cd: 1.70, G: 0.26, gy: -0.03, sl: "fur", drop: [],
      pr: [[-0.2, 1.05, 0.76], [0.3, 1.18, 0.85], [0.9, 1.20, 0.85], [1.5, 1.15, 0.80], [1.95, 1.00, 0.70], [2.25, 0.72, 0.56], [2.4, 0.46, 0.40]],
      c: {body: "#3b353d", trim: "#f0dfa3", skin: "#332d35", hair: "#3b353d", hair2: "#3b353d"}}
  };
  const V3HH = {   /* v250.3 HK: 人の席・段の無い席の人形（白磁×金継ぎ）。体の仕組みは V3HB と同じ。V3HB に足さないのは、前の版の試験が V3HB の中身を 3 つと決めているため */
    hito: {fam: "human", top: 2.32, sx: 1.04, sy: 1.94, L1: 1.78, L2: 2.00, ut: 0.56, ft: 0.48, fz: 0.45, cd: 1.38, G: 0.36, gy: 0.0, sl: "long", drop: [],
      pr: [[-0.20, 1.04, 0.66], [0.35, 1.12, 0.70], [0.90, 1.12, 0.70], [1.45, 1.08, 0.66], [1.85, 1.04, 0.60], [2.10, 0.86, 0.50], [2.24, 0.48, 0.38], [2.32, 0.28, 0.26]],
      c: {body: "#243248", inner: "#dfd6c5", trim: "#c9a655", skin: "#f0e8da", hair: "#243248", hair2: "#c9a655"}}
  };
  const V3HK = ["#c9a655", "#c96b57", "#74b0a1", "#9eabb8"];
  function vid3dHitoTrim(rec, seat, me) {
    if (G.SEATS.filter(s => vid3dTier(rec, s) === "hito").length <= 1) return V3HK[0];
    return V3HK[(G.SEATS.indexOf(seat) - G.SEATS.indexOf(G.SEATS.includes(me) ? me : "S") + 4) % 4] || V3HK[0];
  }
  function vid3dHbMeshes(put, cnt) {   /* v249.16 HB: 人物・クマの形。戻り値 {名: [始め, 数]}。grid＝点の格子（行 × 列）から三角を作り、法線は隣の点の差から（丸みが読める）・外向き */
    const out = {}, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const grid = (Pt, R, Cn, wrap, ctr) => { const P = []; for (let i = 0; i < R; i++) { P.push([]); for (let j = 0; j < Cn; j++) P[i].push(Pt(i, j)); }
      const nm = (i, j) => { const jp = wrap ? (j + 1) % Cn : Math.min(Cn - 1, j + 1), jm = wrap ? (j - 1 + Cn) % Cn : Math.max(0, j - 1), ip = Math.min(R - 1, i + 1), im = Math.max(0, i - 1);
        let n = crs(sub(P[ip][j], P[im][j]), sub(P[i][jp], P[i][jm])); const c = ctr(P[i][j]), o = sub(P[i][j], c); if (Math.hypot(n[0], n[1], n[2]) < 1e-9) n = Math.hypot(o[0], o[1], o[2]) > 1e-9 ? o : [0, 1, 0]; if (n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0) n = [-n[0], -n[1], -n[2]];
        const l = Math.hypot(n[0], n[1], n[2]) || 1; return [n[0] / l, n[1] / l, n[2] / l]; };
      const N = P.map((r, i) => r.map((_, j) => nm(i, j)));
      for (let i = 0; i + 1 < R; i++) for (let j = 0; j < (wrap ? Cn : Cn - 1); j++) { const j1 = (j + 1) % Cn;
        for (const [a, b] of [[i, j], [i, j1], [i + 1, j1], [i, j], [i + 1, j1], [i + 1, j]]) put(P[a][b][0], P[a][b][1], P[a][b][2], N[a][b][0], N[a][b][1], N[a][b][2], 0, 0); } };
    const cap = (y, rx, rz, ny) => { for (let j = 0; j < 12; j++) { const a0 = 2 * Math.PI * j / 12, a1 = 2 * Math.PI * (j + 1) / 12; for (const a of [null, a0, a1]) put(a === null ? 0 : rx * Math.sin(a), y, a === null ? 0 : rz * Math.cos(a), 0, ny, 0, 0, 0); } };
    const mk = (name, f) => { const s = cnt(); f(); out[name] = [s, cnt() - s]; };
    const ell = (cx, cy, cz, rx, ry, rz, t0, t1, R, Cn) => grid((i, j) => { const th = t0 + (t1 - t0) * i / (R - 1), ph = 2 * Math.PI * j / Cn; return [cx + rx * Math.sin(th) * Math.sin(ph), cy + ry * Math.cos(th), cz + rz * Math.sin(th) * Math.cos(ph)]; }, R, Cn, true, () => [cx, cy, cz]);
    const tube = (rs, L) => { grid((i, j) => { const [t, rx, rz] = rs[i], a = 2 * Math.PI * j / 12; return [rx * Math.sin(a), t * L, rz * Math.cos(a)]; }, rs.length, 12, true, p => [0, p[1], 0]);
      cap(rs[0][0] * L, rs[0][1], rs[0][2], -1); cap(rs[rs.length - 1][0] * L, rs[rs.length - 1][1], rs[rs.length - 1][2], 1); };
    Object.keys(V3HB).concat(Object.keys(V3HH)).forEach(k => { const p = V3HB[k] || V3HH[k], pr = p.pr, u = p.ut / 2, f = p.ft / 2;
      mk(k + ".torso", () => { grid((i, j) => { const a = 2 * Math.PI * j / 12; return [pr[i][1] * Math.sin(a), pr[i][0], pr[i][2] * Math.cos(a)]; }, pr.length, 12, true, q => [0, q[1], 0]);
        cap(pr[0][0], pr[0][1], pr[0][2], -1); cap(pr[pr.length - 1][0], pr[pr.length - 1][1], pr[pr.length - 1][2], 1); });
      mk(k + ".up", () => tube([[-0.06, u * 0.92, u * 0.92], [0.3, u, u], [0.7, u * 0.92, u * 0.9], [p.sl === "short" ? 1.04 : 1.0, u * 0.86, u * 0.84]], p.L1));
      mk(k + ".fore", () => tube([[0, f, f], [0.45, f * 0.95, f * 0.9], [0.92, f * 0.78, f * 0.74], [1.0, f * 0.74, f * 0.7]], p.L2));
      if (p.fam === "human") mk(k + ".palm", () => { grid((i, j) => { const ys = [0.0, 0.06, 0.24, 0.40, 0.44][i], w = [0.30, 0.38, 0.38, 0.32, 0.18][i], d = [0.16, 0.20, 0.19, 0.15, 0.08][i], a = 2 * Math.PI * j / 10;
        return [w / 2 * Math.sin(a), ys, d / 2 * Math.cos(a)]; }, 5, 10, true, q => [0, q[1], 0]); });   /* 掌（手首から先・面取りした平たい塊・指は 1 本ずつ作らない） */
      else mk(k + ".palm", () => ell(0, 0.24, 0, 0.29, 0.27, 0.14, 0, Math.PI, 6, 10));   /* 平たい前足（爪・指なし） */
    });
    /* 連携型の天然パーマ: 頭に沿う帽子の殻＋大きさ・向き・間を揃えない浅い房 16（決まった並び・左右は対称にしない）。こめかみに少しの灰色（別の形） */
    mk("strong_cooperative.hair", () => { ell(0, 0.30, -0.08, 0.86, 0.70, 0.88, 0, 1.95, 8, 14);
      [[0.0, 0.98, 0.1, 0.30], [0.32, 0.94, 0.28, 0.27], [-0.30, 0.96, 0.22, 0.29], [0.52, 0.80, 0.42, 0.22], [-0.55, 0.84, 0.46, 0.24], [0.18, 0.86, 0.58, 0.21], [-0.16, 0.90, 0.60, 0.23],
       [0.66, 0.62, -0.10, 0.26], [-0.70, 0.58, -0.04, 0.27], [0.40, 0.74, -0.52, 0.30], [-0.36, 0.80, -0.50, 0.28], [0.0, 0.66, -0.74, 0.30], [0.62, 0.30, -0.48, 0.25], [-0.64, 0.24, -0.44, 0.26], [0.12, 1.02, -0.22, 0.26], [-0.02, 0.36, -0.86, 0.24]]
        .forEach(([x, y, z, r], i) => ell(x, y, z, r * (1 + 0.12 * (i % 3)), r * 0.72, r * (1.08 - 0.1 * (i % 2)), 0, Math.PI, 5, 8)); });
    mk("strong_cooperative.hair2", () => { ell(0.80, 0.16, 0.18, 0.13, 0.16, 0.18, 0, Math.PI, 4, 8); ell(-0.79, 0.10, 0.12, 0.12, 0.13, 0.16, 0, Math.PI, 4, 8); });
    /* 堅実型のストレートのセミロング: 頭の上の殻（前髪まで）と、顔の前をあけた続いた幕（肩の近くまで・先は少し内へ・下の端は浅い段）。束は 2 つの色の帯で見せる（一本ずつの毛は作らない） */
    const se = (a, ax, az) => { const s = Math.sin(a), co = Math.cos(a), q = 4; return [ax * Math.sign(s) * Math.pow(Math.abs(s), 2 / q), az * Math.sign(co) * Math.pow(Math.abs(co), 2 / q)]; };
    const curtain = () => grid((i, j) => { const Ny = 9, y = 0.58 - (1.86 + 0.06 * ((j % 4) === 1 ? 1 : 0) - 0.05 * ((j % 5) === 3 ? 1 : 0)) * i / (Ny - 1), a = 0.95 + (2 * Math.PI - 1.9) * j / 17,
      tip = i >= Ny - 2 ? 0.93 : 1, sw = 1 + 0.03 * Math.sin(i * 0.9), e = se(a, 0.99 * tip * sw, 0.98 * tip); return [e[0], y, -0.05 + e[1]]; }, 9, 18, false, q => [0, q[1], -0.05]);
    mk("strong_solid.hair", () => { grid((i, j) => { const th = 1.25 * i / 6, a = 2 * Math.PI * j / 16, e = se(a, 0.99 * Math.sin(th) + 0.001, 0.98 * Math.sin(th) + 0.001); return [e[0], 0.58 + 0.44 * Math.cos(th), -0.05 + e[1]]; }, 7, 16, true, () => [0, 0.3, -0.05]);
      curtain(); });
    mk("strong_solid.hair2", () => { [3, 7, 11, 14].forEach(j0 => { const a = 0.95 + (2 * Math.PI - 1.9) * (j0 + 0.5) / 17, e = se(a, 1.005, 0.995);
      grid((i, j) => { const y = 0.5 - 1.6 * i / 6, w = (j - 0.5) * 0.10, tx = -Math.cos(a), tz = Math.sin(a); return [e[0] + tx * w, y, -0.05 + e[1] + tz * w]; }, 7, 2, false, q => [0, q[1], -0.05]); }); });
    /* 勝負型の胸の月輪: 胴の前の面に沿う薄い三日月の帯（1 つの形） */
    const b = V3HB.strong_bold, rAt = y => { const pr = b.pr; for (let i = 0; i + 1 < pr.length; i++) if (y <= pr[i + 1][0]) { const t = (y - pr[i][0]) / (pr[i + 1][0] - pr[i][0]); return [pr[i][1] + (pr[i + 1][1] - pr[i][1]) * t, pr[i][2] + (pr[i + 1][2] - pr[i][2]) * t]; } return [pr[pr.length - 1][1], pr[pr.length - 1][2]]; };
    mk("strong_bold.moon", () => grid((i, j) => { const u = -1 + 2 * j / 12, ph = 0.95 * u, yc = 1.62 + 0.24 * u * u, h = 0.09 * (1 - 0.55 * u * u), y = yc + (i ? h : -h), r = rAt(y);
      return [(r[0] + 0.025) * Math.sin(ph), y, (r[1] + 0.025) * Math.cos(ph)]; }, 2, 13, false, q => [0, q[1], 0]));
    /* v250.3 HK: 人の席の人形（白磁×金継ぎ）の飾り。金継ぎ＝頭の球（半径 0.5）に沿って額の右上から左の頬・顎の下へ走る細い帯／首／V 字の内襟／前立てと肩の金の線／袖口の金の帯 */
    const hk = V3HH.hito, hkR = y => { const pr = hk.pr; for (let i = 0; i + 1 < pr.length; i++) if (y <= pr[i + 1][0]) { const t = Math.max(0, (y - pr[i][0]) / (pr[i + 1][0] - pr[i][0])); return [pr[i][1] + (pr[i + 1][1] - pr[i][1]) * t, pr[i][2] + (pr[i + 1][2] - pr[i][2]) * t]; } return [pr[pr.length - 1][1], pr[pr.length - 1][2]]; };
    const hkP = (y, ph, off) => { const r = hkR(y); return [(r[0] + off) * Math.sin(ph), y, (r[1] + off) * Math.cos(ph)]; }, hkV = y => 0.07 + 0.50 * Math.max(0, (y - 1.62) / 0.62);   /* 胴の面の点・V 字の半分の開き（下 1.62 で閉じ、襟元で開く） */
    mk("hito.kintsugi", () => grid((i, j) => { const uu = j / 28, th = 0.22 + 1.92 * uu, ph = 0.58 - 1.18 * uu + 0.08 * Math.sin(uu * 4.2), w = (i ? 1 : -1) * 0.030 * (0.7 + 0.5 * Math.sin(uu * Math.PI)), R = 0.508;
      return [R * (Math.sin(th) * Math.sin(ph) + w * Math.cos(ph)), R * Math.cos(th), R * (Math.sin(th) * Math.cos(ph) - w * Math.sin(ph))]; }, 2, 29, false, () => [0, 0, 0]));
    mk("hito.neck", () => grid((i, j) => { const a = 2 * Math.PI * j / 12; return [0.22 * Math.sin(a), 2.18 + 0.36 * i, 0.20 * Math.cos(a)]; }, 2, 12, true, q => [0, q[1], 0]));
    mk("hito.inner", () => grid((i, j) => { const y = 1.62 + 0.55 * i / 5; return hkP(y, (j - 1) * hkV(y), 0.018); }, 6, 3, false, q => [0, q[1], 0]));
    mk("hito.piping", () => { [-1, 1].forEach(s => { grid((i, j) => { const y = 0.05 + 2.14 * i / 11, v = hkV(y); return hkP(y, s * (v + (j ? 0.045 : -0.045) / Math.max(0.5, hkR(y)[1])), 0.026); }, 12, 2, false, q => [0, q[1], 0]);
      grid((i, j) => { const ph = s * (0.62 + 0.86 * i / 6), y = 2.02 + (j ? 0.035 : -0.035); return hkP(y, ph, 0.024); }, 7, 2, false, q => [0, q[1], 0]); }); });
    mk("hito.cuff", () => { const f = hk.ft / 2; grid((i, j) => { const a = 2 * Math.PI * j / 12; return [(f * 0.82 + 0.014) * Math.sin(a), (0.86 + 0.11 * i) * hk.L2, (f * 0.78 + 0.014) * Math.cos(a)]; }, 2, 12, true, q => [0, q[1], 0]); });
    return out;
  }
  const V3C = {   /* 段 → 形。b＝胴の色・w/h/d＝胴の幅・高さ・奥行き・hd＝頭の幅・高さ・奥行き・hc＝頭の横と後ろの色・ht＝頭の上の色・ac＝腕の色・hn＝手の色と形・f＝顔の切り出し [x, y, w, h]（96px の絵の中）・x＝飾り・m＝所作 */
    naive: {b: "#3f9a8f", w: 2.1, h: 2.3, d: 1.3, hd: [2.0, 1.35, 1.4], hc: "#e9dcc0", ht: "#e9dcc0", ac: "#cf5f48", hn: ["#8b8f94", "claw"], f: [20, 27, 60, 38],
      x: [["s", "h", -1.12, 0, 0, 0.42, 0.5, 0.5, "#cf5f48"], ["s", "h", 1.12, 0, 0, 0.42, 0.5, 0.5, "#cf5f48"], ["b", "h", 0, 0.95, 0, 0.08, 0.6, 0.08, "#7a6a55"], ["s", "h", 0, 1.32, 0, 0.36, 0.36, 0.36, "#cf5f48"], ["b", "t", 0, 1.45, 0.66, 1.1, 0.6, 0.06, "#e8c64a"]],
      m: {rf: 0.36, lift: 1.3, head: 1, lean: 1, tilt: 0.16}},
    basic: {b: "#3f9a8f", w: 2.1, h: 2.3, d: 1.3, hd: [2.0, 1.35, 1.4], hc: "#ece0c4", ht: "#ece0c4", ac: "#b07fd0", hn: ["#8b8f94", "claw"], f: [24, 28, 52, 36],
      x: [["b", "h", 0, 0.95, 0, 0.08, 0.6, 0.08, "#7a6a55"], ["s", "h", 0, 1.32, 0, 0.36, 0.36, 0.36, "#cf5f48"], ["b", "h", 0.72, 0.78, 0.1, 0.42, 0.3, 0.18, "#b07fd0"], ["b", "h", 1.12, 0.78, 0.1, 0.42, 0.3, 0.18, "#b07fd0"], ["s", "h", 0.92, 0.78, 0.1, 0.2, 0.2, 0.2, "#9a5fbf"], ["b", "t", 0, 1.45, 0.66, 1.1, 0.6, 0.06, "#e8c64a"]],
      m: {rf: 0.3, lift: 1, head: 0.8, lean: 1, tilt: 0}},
    solver: {b: "#ead0c8", w: 2.5, h: 2.4, d: 1.6, hd: [1.8, 1.45, 1.6], hc: "#d9a9d6", ht: "#ead0c8", ac: "#b783c9", hn: ["#ead0c8", "claw"], f: [20, 24, 48, 30],
      x: [["s", "t", -1.45, 2.1, 0, 1.15, 1.0, 1.1, "#b783c9"], ["s", "t", 1.45, 2.1, 0, 1.15, 1.0, 1.1, "#b783c9"], ["b", "t", 0, 1.2, 0.81, 1.4, 0.8, 0.06, "#d7aaa6"]],
      m: {rf: 0.38, lift: 0.9, head: 0.6, lean: 0.75, tilt: 0, slow: 1}},
    strong: {b: "#d6b273", w: 2.3, h: 2.4, d: 1.5, hd: [2.0, 1.3, 1.6], hc: "#cfa865", ht: "#e0bf85", ac: "#c9a160", hn: ["#5a5048", "claw"], f: [20, 32, 44, 20],
      x: [["b", "t", -1.3, 2.05, 0, 0.8, 0.55, 1.4, "#e0bf85"], ["b", "t", 1.3, 2.05, 0, 0.8, 0.55, 1.4, "#e0bf85"], ["b", "h", -1.08, 0.6, -0.3, 0.1, 1.3, 0.1, "#6b6458"], ["b", "t", 0, 1.3, 0.76, 0.9, 0.3, 0.06, "#7a6a50"]],
      m: {rf: 0.22, lift: 0.8, head: 1, lean: 0.9, tilt: 0}},
    strong_cooperative: {b: "#3f8f87", w: 1.9, h: 2.3, d: 1.1, hd: [1.55, 1.75, 1.5], hc: "#e3a76a", ht: "#38383e", ac: "#3f8f87", hn: ["#e3a76a", "hand"], f: [24, 30, 52, 44],
      x: [["s", "h", 0, 0.88, -0.1, 1.9, 0.9, 1.75, "#38383e"], ["s", "h", -0.7, 0.55, 0.1, 0.62, 0.7, 0.7, "#44444b"], ["s", "h", 0.75, 0.62, 0.05, 0.6, 0.62, 0.66, "#38383e"], ["s", "h", 0.55, 0.95, -0.45, 0.62, 0.55, 0.6, "#6f6f78"], ["s", "h", -0.45, 1.02, 0.45, 0.55, 0.46, 0.5, "#38383e"], ["s", "h", 0.2, 0.1, -0.82, 1.3, 1.2, 0.5, "#38383e"], ["s", "h", -0.85, 0.05, -0.4, 0.45, 0.8, 0.6, "#44444b"], ["s", "h", 0.85, -0.1, -0.35, 0.42, 0.7, 0.55, "#6f6f78"]],
      m: {rf: 0.28, lift: 0.9, head: 1, lean: 1, tilt: 0, glance: 1}},
    strong_solid: {b: "#5a5cc0", w: 2.6, h: 2.3, d: 1.5, hd: [1.65, 1.75, 1.55], hc: "#f2c49b", ht: "#e8c25a", ac: "#5a5cc0", hn: ["#f2c49b", "hand"], f: [28, 22, 50, 48],
      x: [["b", "h", 0, 0.82, -0.05, 1.85, 0.32, 1.7, "#e8c25a"], ["b", "h", -0.9, -0.15, -0.05, 0.22, 1.9, 1.62, "#e8c25a"], ["b", "h", 0.9, -0.15, -0.05, 0.22, 1.9, 1.62, "#e8c25a"], ["b", "h", 0, -0.15, -0.82, 1.85, 1.9, 0.18, "#dcb24c"], ["s", "h", -0.86, -0.42, 0.3, 0.16, 0.16, 0.16, "#f4f0ea"], ["s", "h", 0.86, -0.42, 0.3, 0.16, 0.16, 0.16, "#f4f0ea"], ["b", "t", 0, 2.25, 0.5, 1.2, 0.12, 0.5, "#f4f0ea"]],
      m: {rf: 0.3, lift: 0.7, head: 0.5, lean: 0.6, tilt: 0}},
    strong_bold: {b: "#2f2a30", w: 2.4, h: 2.4, d: 1.5, hd: [2.0, 1.8, 1.7], hc: "#2f2a30", ht: "#2f2a30", ac: "#2f2a30", hn: ["#2f2a30", "paw"], f: [22, 24, 54, 40],
      x: [["s", "h", -0.78, 0.95, 0, 0.62, 0.62, 0.4, "#2f2a30"], ["s", "h", 0.78, 0.95, 0, 0.62, 0.62, 0.4, "#2f2a30"], ["s", "h", -0.78, 0.95, 0.12, 0.32, 0.32, 0.25, "#1d1a1e"], ["s", "h", 0.78, 0.95, 0.12, 0.32, 0.32, 0.25, "#1d1a1e"], ["b", "t", 0, 1.55, 0.76, 1.3, 0.3, 0.06, "#f0dfa3"], ["b", "t", -0.48, 1.75, 0.76, 0.42, 0.3, 0.06, "#f0dfa3"], ["b", "t", 0.48, 1.75, 0.76, 0.42, 0.3, 0.06, "#f0dfa3"]],
      m: {rf: 0.26, lift: 0.5, head: 0, lean: 0.5, tilt: 0}},
    t1: {b: "#3d48a8", w: 2.4, h: 2.5, d: 1.6, hd: [1.8, 1.35, 1.6], hc: "#3d48a8", ht: "#3d48a8", ac: "#3d48a8", hn: ["#d9a83a", "claw"], f: [30, 29, 38, 28],
      x: [["b", "h", 0, 0.95, 0, 0.14, 0.7, 1.0, "#d9a83a"], ["b", "h", -0.95, 0, 0.3, 0.1, 1.1, 0.9, "#d9a83a"], ["b", "h", 0.95, 0, 0.3, 0.1, 1.1, 0.9, "#d9a83a"], ["s", "t", -1.42, 2.15, 0, 1.15, 1.0, 1.2, "#4652b8"], ["s", "t", 1.42, 2.15, 0, 1.15, 1.0, 1.2, "#4652b8"], ["b", "t", 0, 1.3, 0.81, 0.5, 0.9, 0.06, "#d9a83a"], ["b", "t", 0, 1.35, 0.82, 0.12, 0.62, 0.06, "#3d48a8"]],
      m: {rf: 0.24, lift: 0.7, head: 0.25, lean: 0.8, tilt: 0, eye: 1}},
    hito: {b: "#243248", w: 2.1, h: 2.32, d: 1.38, hd: [1.46, 1.70, 1.48], hc: "#f0e8da", ht: "#f0e8da", ac: "#243248", hn: ["#f0e8da", "hand"], f: null, x: [], m: {rf: 0.3, lift: 0.85, head: 0.85, lean: 0.85, tilt: 0}}
  };
  const V3CK = ["naive", "basic", "solver", "strong", "strong_cooperative", "strong_solid", "strong_bold", "t1"];
  function vid3dTier(rec, seat) {   /* その席の形: 記録の AI の段。人の席・段の無い記録は木の人形 */
    const m = rec && rec.meta, hs = (m && m.hs) || rec.humanSeat || null, t = m && m.tiers ? m.tiers[seat] : null;
    const y = t === "strong" && m.sty ? m.sty[seat] : null, t2 = y && STY_ON[y] === 1 ? "strong_" + y : t;   /* v249.17 SV: 派生型の席は派生型の体 */
    return seat === hs || !t2 || !V3C[t2] ? "hito" : t2;
  }
  function vid3dChLoad() {   /* 顔の絵（アイコンの切り出し 8 つ）を 1 度だけ作る。できるまでは顔の面を頭の色で描く */
    if (V3.chP) return V3.chP;
    V3.chP = Promise.all(V3CK.map(k => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = AI_ICON[k] || ""; })))
      .then(ims => { const cv = document.createElement("canvas"); cv.width = 512; cv.height = 256; const c = cv.getContext("2d"); c.imageSmoothingEnabled = false;
        ims.forEach((im, i) => { const f = V3C[V3CK[i]].f; if (im && f) c.drawImage(im, f[0], f[1], f[2], f[3], (i % 4) * 128, Math.floor(i / 4) * 128, 128, 128); });
        V3.chCv = cv; V3.chTx = null; return true; }).catch(() => false);
    return V3.chP;
  }
  function vid3dHex(h) { return [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255]; }
  function vid3dPose(seat, kind, m, ctx) {
    const P = {lean: 0, hy: 0, hp: 0, hr: 0, hand: null, eye: 0, up: 0};
    if (!ctx.anim || ctx.dt == null) return P;
    const {last, a, dt, A, dur, mv} = ctx, kk = Math.min(1, (dur || 820) / 820), ease = q => q * q * (3 - 2 * q);
    const tm = G.team(seat), u1 = (t0, T) => Math.max(0, Math.min(1, (dt - t0) / Math.max(1, T)));   /* v249.5 FE: 局の終わりの反応と、相方へ顔を向ける所作 */
    if (ctx.kind === "end" && ctx.win && G.team(ctx.win) === tm) {   /* 上がりの組の 2 人が小さく応える（勝負が決まった時は少し大きく）。勝負型は顔をほぼ動かさない */
      const u = u1(700, 1000), big = ctx.match ? 1 : 0.55, b = Math.abs(Math.sin(Math.PI * 2 * u)) * (1 - u);
      P.up = (m.head ? 0.16 : 0.05) * big * b; P.hp = -(m.head ? 0.12 : 0.03) * big * Math.sin(Math.PI * u); if (m.eye && u > 0 && u < 0.4) P.eye = 1;
      if (ctx.match && m.head && u > 0 && u < 1) P.cheer = Math.sin(Math.PI * u);
      return P; }
    if (last && a && dt >= A) { const pt = G.SEATS.find(x => x !== seat && G.team(x) === tm);   /* かかり応えを打った人は相方へ・連携型は相方が打った後に相方へ、軽く顔を向けて戻す */
      if (last.seat === seat && ctx.kakari) { const u = u1(A, 650 * kk); if (u < 1) P.gl = {to: pt, w: 0.8 * Math.sin(Math.PI * u)}; }
      else if (m.glance && last.seat === pt) { const u = u1(A, 520 * kk); if (u < 1) P.gl = {to: pt, w: 0.7 * Math.sin(Math.PI * u)}; } }
    if (last && last.seat === seat && a) {
      if (a.type === "pass") { const T = Math.max(1, (dur || 520) * 0.6); if (dt < T) P.hy = 0.16 * Math.sin(2 * Math.PI * dt / T * 1.5) * (1 - dt / T) * (m.head ? 1 : 0.2); P.hp = -0.06 * Math.sin(Math.PI * Math.min(1, dt / T)); return P; }
      if (mv && mv.to) {
        const q = Math.max(0, dt / A), rf = m.rf, R = Math.max(1, Math.min(380 * kk * (m.slow ? 1.25 : 1), (dur - A) * 0.85));
        let w, at;   /* w: 手を伸ばす割合（0＝休み・1＝駒の所）・at: 手の先 */
        if (dt < A) { at = q < rf ? mv.from : mv.cur; w = q < rf ? ease(q / rf) : 1; }
        else { at = mv.to; w = 1 - ease(Math.min(1, (dt - A) / R)); }
        P.hand = {to: at, w, y: q < rf && dt < A ? 0.32 : 0.32 + (dt < A ? mv.lift : 0)};
        P.look = {to: dt < A ? at : mv.to, w: dt < A ? Math.min(1, q / Math.max(0.05, rf * 0.8)) : w};
        if (m.tilt && dt >= A) { const u = Math.min(1, (dt - A) / Math.max(1, (dur - A))); P.hr = m.tilt * Math.sin(Math.PI * u); }
        if (m.eye && dt >= A && dt < A + 300 * kk) P.eye = 1;
      }
    }
    return P;
  }
  const V3CO = {S: [0, 0], N: [0, 0], E: [-0.9, 0.3], W: [0.9, -0.3]};
  function vid3dChAt(seat) { const o = vid3dAt(seat, V3.CR, V3CO[seat][0]); return {x: o[0], z: o[1], a: V3S[seat].a + V3CO[seat][1]}; }
  function vid3dLoc(seat, p) { const b = vid3dChAt(seat), c = Math.cos(b.a), sn = Math.sin(b.a), x = p[0] - b.x, z = p[1] - b.z; return [c * x - sn * z, sn * x + c * z]; }
  function vid3dChars(rec, o, st, items, ctx) {   /* 4 席の人形を描く（駒を描いた後・同じ光） */
    const gl = V3.gl, u = V3.u; if (!V3.chTx && V3.chCv) { V3.chTx = vid3dRes("texture", gl.createTexture(), "face"); gl.bindTexture(gl.TEXTURE_2D, V3.chTx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, V3.chCv);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
    const M = V3M, col = h => { const pl = typeof h === "string", c = vid3dHex(pl ? h : h.h); vid3dSetMaterial(pl ? V3.dm : h.mt, [c[0], c[1], c[2], 1]); };
    const box = (m, c) => { vid3dSetModel(m); col(c); vid3dDrawMesh("primitive.box"); };
    const sph = (m, c) => { vid3dSetModel(m); col(c); vid3dDrawMesh("primitive.sphere"); };
    const seg = (W, p, q, t, c) => {   /* p→q の棒（太さ t） */
      const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(d[0], d[1], d[2]) || 1e-6, y = [d[0] / l, d[1] / l, d[2] / l];
      let x = [y[1], -y[0], 0]; if (Math.hypot(x[0], x[1]) < 1e-3) x = [1, 0, 0]; const xl = Math.hypot(x[0], x[1], x[2]); x = [x[0] / xl, x[1] / xl, x[2] / xl];
      const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
      const B = new Float32Array([x[0] * t, x[1] * t, x[2] * t, 0, y[0] * l, y[1] * l, y[2] * l, 0, z[0] * t, z[1] * t, z[2] * t, 0, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, 1]);
      box(M.mul(W, B), c);
    };
    const ik = (S, T, a, b, hint) => vid3dIk(S, T, a, b, hint);   /* v249.12 AT: 届く範囲の詰めと向きの決め方を足した物（vid3dIk）に替えた。下の ik0 は前の物（使わない） */
    const ik0 = (S, T, a, b, hint) => {   /* 2 つの骨の腕: 肩 S・手の先 T・上腕 a・前腕 b。肘は hint の向きに曲げる */
      let d = [T[0] - S[0], T[1] - S[1], T[2] - S[2]], L = Math.hypot(d[0], d[1], d[2]) || 1e-6; const Lm = Math.min(L, a + b - 1e-3), uu = [d[0] / L, d[1] / L, d[2] / L];
      const e = (a * a - b * b + Lm * Lm) / (2 * Lm), h = Math.sqrt(Math.max(0, a * a - e * e)), k = hint[0] * uu[0] + hint[1] * uu[1] + hint[2] * uu[2];
      let v = [hint[0] - k * uu[0], hint[1] - k * uu[1], hint[2] - k * uu[2]]; const vl = Math.hypot(v[0], v[1], v[2]) || 1; v = [v[0] / vl, v[1] / vl, v[2] / vl];
      return {el: [S[0] + uu[0] * e + v[0] * h, S[1] + uu[1] * e + v[1] * h, S[2] + uu[2] * e + v[2] * h], hd: [S[0] + uu[0] * Lm, S[1] + uu[1] * Lm, S[2] + uu[2] * Lm]};
    };
    V3.pose = {}; V3.at = {}; V3.atN = {}; V3.hb = {}; V3.hbN = {}; V3.hh = {}; void ik0;   /* v249.12 AT: 装甲の腕の届き（err）とつかみ（hold）・描いた回数と三角の数（試験が読む） */   /* v249.5 FE: 描いた時の 4 席の姿勢（試験が読む） */
    G.SEATS.forEach(seat => {
      if (ctx.skip && ctx.skip[seat]) return;   /* v249.41 PD: 3D の盤面で自分が打つ時は、手前の席（自分）の腕を描かない */
      const tier = vid3dTier(rec, seat), tc = tier === "hito" ? {h: vid3dHitoTrim(rec, seat, o && o.me), mt: "trimMetal"} : "", C = V3C[tier], m = C.m, P = vid3dPose(seat, tier, m, ctx), base = vid3dChAt(seat); V3.pose[seat] = P; V3.dm = V3HB[tier] ? "hairFur" : tier === "hito" ? "porcelain" : "paintedArmor";
      const W = M.mul(M.tr(base.x, 0, base.z), M.mul(M.ry(base.a), M.sc(V3.CK, V3.CK, V3.CK)));   /* 人形の座標 → 卓（大きさ V3.CK） */
      const K = V3.CK, at = V3AT[tier] || null, hl0 = P.hand ? vid3dLoc(seat, P.hand.to) : null, hl1 = hl0 ? [hl0[0] / K, hl0[1] / K] : null, ch = P.cheer || 0;
      /* v249.12 AT: 装甲の手は駒の手前の縁を爪ではさむ（つかむ所＝駒の真ん中から肩の側へ 0.30・高さは駒の厚みの真ん中）。置く所が左（+x）の遠くなら左手で運ぶ（右手では骨の長さで届かない所が出るため・1 手の間は替えない）。駒の動きと着く時刻は変えない */
      const hb = V3HB[tier] || V3HH[tier] || null, bd = at || hb, gG = at ? V3ATG : hb ? hb.G : 0;   /* v249.16 HB: 人物・クマの体（hb）も装甲の体（at）と同じ傾けと手の選び（bd＝どちらかの体） */
      const hs = bd && hl1 && ctx.mv && ctx.mv.to ? vid3dHand(bd, [ctx.mv.from, ctx.mv.to].filter(Boolean).map(q => { const l = vid3dLoc(seat, q); return [l[0] / K, 0.16 / K, l[1] / K]; }), gG) : -1, rx0 = bd ? bd.sx * 0.78 : C.w * 0.32, rz = bd ? bd.fz + bd.cd / 2 + 0.35 : 1.25, rest = [hs * rx0, 0.32 + 1.5 * ch, rz - 0.5 * ch];   /* v249.15 RP: 短い腕では、取る所と置く所の両方に届きやすい側の手で運ぶ（vid3dHand・1 手の間は替えない）。休みの手は胸の前の卓の縁 */
      const hl = hl1 && bd ? (() => { const dx = hs * bd.sx - hl1[0], dz = bd.fz + 0.1 - hl1[1], l = Math.hypot(dx, dz) || 1; return [hl1[0] + dx / l * 0.30 / K, hl1[1] + dz / l * 0.30 / K]; })() : hl1, hy0 = P.hand ? (at ? P.hand.y - 0.2 : hb ? P.hand.y - hb.gy : P.hand.y) / K : 0;
      const tgt = hl ? [rest[0] + (hl[0] - rest[0]) * P.hand.w, rest[1] + (hy0 - rest[1]) * P.hand.w, rest[2] + (hl[1] - rest[2]) * P.hand.w] : rest;
      const nA = V3.atN[seat] = {calls: 0, tris: 0}, msh = (mm, key, c) => { vid3dSetModel(mm); col(c); nA.calls++; nA.tris += vid3dDrawMesh(key) / 3; },
        bx = (mm, c) => { box(mm, c); nA.calls++; nA.tris += 12; };
      const lean = Math.min(1, Math.max(0, (tgt[2] - 2.4) / 2.6)) * 0.5 * m.lean, rl = bd ? vid3dLean(bd, hs, tgt, lean, gG) : null;   /* v249.15 RP: 装甲の体は vid3dLean で傾けて寄せる */   /* 遠い所へ手を伸ばす時は前へ傾く */
      const T = M.mul(W, rl ? rl.M : M.rx(lean)), sh = (C.h - 0.45), sx = C.w / 2 + 0.12, near = seat === "S";   /* 手前（カメラの側）の席は腕だけ（頭と胴が手駒を隠さないように） */
      if (!near && !at && !hb) { vid3dSetModel(M.mul(T, M.mul(M.tr(0, C.h / 2 - 0.1, 0), M.sc(C.w, C.h + 0.2, C.d)))); col(C.b); vid3dDrawMesh("primitive.rbox"); }
      const hN = V3.hbN[seat] = {calls: 0, tris: 0}, hmd = (mm, key, c) => { vid3dSetModel(mm); col(c); hN.calls++; hN.tris += vid3dDrawMesh(key) / 3; };
      if (!near && hb) { const c = vid3dPal(hb.c, hb.fam === "bear" ? "bear" : tier === "hito" ? "hito" : "human");   /* v249.16 HB: 楕円の輪をつないだ胴・襟（連携型は 2 枚の薄い布・堅実型はクリームの縁）・クマの月輪 */
        hmd(T, tier + ".torso", c.body);
        if (tier === "strong_cooperative") [-1, 1].forEach(s => { hN.calls++; hN.tris += 12; box(M.mul(T, M.mul(M.tr(s * 0.15, 2.21, 0.30), M.mul(M.ry(s * 0.55), M.mul(M.rx(0.5), M.sc(0.28, 0.05, 0.24))))), c.trim); });
        if (tier === "strong_solid") { hN.calls++; hN.tris += 12; box(M.mul(T, M.mul(M.tr(0, 2.2, 0.27), M.mul(M.rx(0.35), M.sc(0.62, 0.07, 0.16)))), c.trim); }
        if (tier === "strong_bold") hmd(T, tier + ".moon", c.trim);
        if (tier === "hito") { hmd(T, "hito.neck", c.skin); hmd(T, "hito.inner", c.inner); hmd(T, "hito.piping", tc); } }   /* 胴 */
      if (!near && at) { const c = vid3dPal(at.c, "at");   /* v249.12 AT: 腰・腹（暗い）・下の胸・胸（上は内へ傾く）・胸のハッチ（縁と板）・首の座・肩の装甲（胴に留める）。前の胴と胴の飾りは描かない */
        msh(T, tier + ".waist", c.sec); msh(T, tier + ".abd", c.joint); msh(T, tier + ".lchest", c.armor); msh(T, tier + ".chest", c.armor);
        [-1, 1].forEach(s => bx(M.mul(T, M.mul(M.tr(s * 0.40 * at.cw, 0.14, 0.04), M.sc(0.22, 0.34, 0.5 * at.cd))), c.armor));   /* v249.15 RP: 腰の左右の小さな装甲（短い腰） */
        bx(M.mul(T, M.mul(M.tr(0, 1.52, at.cd / 2 + 0.03), M.sc(at.hw * at.cw, 0.5, 0.09))), c.edge);
        bx(M.mul(T, M.mul(M.tr(0, 1.52, at.cd / 2 + 0.07), M.sc(at.hw * at.cw - 0.14, 0.36, 0.05))), c.sec);
        bx(M.mul(T, M.mul(M.tr(0, 1.40, at.cd / 2 + 0.10), M.sc(0.16, 0.07, 0.03))), c.acc);
        msh(M.mul(T, M.mul(M.tr(0, at.top + 0.03, 0), M.sc(0.86, 0.12, 0.82))), "cyl", c.joint);   /* 首の座は低く胸に埋める */
        [-1, 1].forEach(s => { const xo = s * (at.sx + 0.06); msh(M.mul(T, M.tr(xo, at.sy + 0.12, 0)), tier + ".sho", c.armor);
          bx(M.mul(T, M.mul(M.tr(xo, at.sy + 0.18, 0.31 * at.cd + 0.01), M.sc(at.sw * 0.5, 0.1, 0.04))), c.acc); }); }
      if (!near && !at && !hb) C.x.filter(x => x[1] === "t").forEach(x => { const mm = M.mul(T, M.mul(M.tr(x[2], x[3], x[4]), M.sc(x[5], x[6], x[7]))); if (x[0] === "s") sph(mm, x[8]); else box(mm, x[8]); });
      /* 頭（向き・傾き） */
      let hy = P.hy, hp = P.hp;
      if (P.look && m.head) { const lk = vid3dLoc(seat, P.look.to); hy += Math.max(-0.45, Math.min(0.45, Math.atan2(lk[0], Math.max(0.5, lk[1])))) * P.look.w * m.head; hp += 0.22 * P.look.w * m.head; }
      if (P.gl) { const g = P.gl, gb = vid3dChAt(g.to), lk = vid3dLoc(seat, [gb.x, gb.z]); hy += Math.max(-0.7, Math.min(0.7, Math.atan2(lk[0], Math.max(0.3, lk[1])))) * g.w; }
      if (!near) { const Hh = M.mul(T, M.mul(M.tr(0, (at ? at.top - at.hs : C.h) + C.hd[1] / 2 + 0.05 + P.up, 0.05), M.mul(M.ry(hy), M.mul(M.rx(hp), M.rz(P.hr)))));
      const hm = M.mul(Hh, M.sc(C.hd[0], C.hd[1], C.hd[2]));
      if (hb && hb.fam === "human") { hN.calls++; vid3dSetModel(hm); col({h: C.hc, mt: tier === "hito" ? "porcelain" : "skin"}); hN.tris += vid3dDrawMesh(vid3dHeadMesh()) / 3; }   /* v249.16 HB: 人物は顔の浅い平面を残し、横と後ろを丸い頭にする（髪の殻がその上にかぶる） */
      else { vid3dSetModel(hm); col(C.hc); vid3dDrawMesh("primitive.rboxBody"); }   /* 頭の横・上・後ろ */
      if (C.ht !== C.hc && !(hb && hb.fam === "human")) { box(M.mul(Hh, M.mul(M.tr(0, C.hd[1] / 2 - 0.04, -0.02), M.sc(C.hd[0] + 0.04, 0.1, C.hd[2] + 0.02))), C.ht); }
      const fi = V3CK.indexOf(tier);
      if (fi >= 0 && V3.chTx) { gl.bindTexture(gl.TEXTURE_2D, V3.chTx); gl.uniform1f(u.uMode, 1); vid3dSetMaterial("face", null); gl.uniform4f(u.uUV, (fi % 4) / 4, Math.floor(fi / 4) / 2, 1 / 4, 1 / 2);
        if (P.eye) gl.uniform3f(u.uTint, 0.10, 0.06, 0.16);
        vid3dSetModel(hm); vid3dDrawMesh("primitive.rboxFace"); gl.uniform3f(u.uTint, 0, 0, 0); gl.uniform1f(u.uMode, 0); gl.bindTexture(gl.TEXTURE_2D, V3.tex); }
      else if (tier !== "hito") { vid3dSetModel(hm); col(C.hc); vid3dDrawMesh("primitive.rboxFace"); }
      if (tier === "hito") hmd(hm, "hito.kintsugi", tc);
      if (hb && V3.atm[tier + ".hair"]) { hmd(Hh, tier + ".hair", hb.c.hair); hmd(Hh, tier + ".hair2", hb.c.hair2); }   /* v249.16 HB: 前の球と箱の髪は描かず、髪の殻を頭と一緒に動かす */
      C.x.filter((x, i) => x[1] === "h" && !(hb && hb.drop.includes(i))).forEach(x => { const mm = M.mul(Hh, M.mul(M.tr(x[2], x[3], x[4]), M.sc(x[5], x[6], x[7]))); if (x[0] === "s") sph(mm, x[8]); else box(mm, x[8]); }); }
      /* 腕: 右手（−x）が駒を運ぶ。左手は卓の縁に置いたまま */
      [{sd: -1, tg: hs < 0 ? tgt : [-rx0, 0.32 + 1.5 * ch, rz - 0.5 * ch]}, {sd: 1, tg: hs > 0 ? tgt : [rx0, 0.32 + 1.5 * ch, rz - 0.5 * ch]}].forEach(({sd, tg}) => {
        const S = rl ? vid3dXf(rl.M, [sd * bd.sx, bd.sy, 0.1]) : [sd * sx, sh * Math.cos(lean) - 0.1 * Math.sin(lean), sh * Math.sin(lean) + 0.1 * Math.cos(lean)];
        if (at) {   /* v249.12 AT: 肩の軸受け → 上腕（骨・装甲）→ 肘の軸受け → 前腕（骨・太い装甲・外の板）→ 手首 → 手のひら・2 本の爪。装甲の向きは骨と肘の向きで決める（途中で回らない） */
          const c = vid3dPal(at.c, "at"), dl = Math.hypot(tg[0] - S[0], tg[2] - S[2]), dh = dl > 1e-4 ? [(tg[0] - S[0]) / dl, (tg[2] - S[2]) / dl] : [0, 1], cf = Math.cos(0.32), sf = Math.sin(0.32);
          const ax = [dh[0] * cf, -sf, dh[1] * cf], up = [dh[0] * sf, cf, dh[1] * sf], hx = [ax[1] * up[2] - ax[2] * up[1], ax[2] * up[0] - ax[0] * up[2], ax[0] * up[1] - ax[1] * up[0]];
          const wt = [tg[0] - ax[0] * V3ATG, tg[1] - ax[1] * V3ATG, tg[2] - ax[2] * V3ATG], r = vid3dIk(S, wt, at.L1, at.L2, [sd * 0.9, -0.6, -0.2]);
          const F1 = vid3dFr(S, [r.el[0] - S[0], r.el[1] - S[1], r.el[2] - S[2]], r.v), F2 = vid3dFr(r.el, [r.hd[0] - r.el[0], r.hd[1] - r.el[1], r.hd[2] - r.el[2]], r.v);
          const Hm = new Float32Array([hx[0], hx[1], hx[2], 0, ax[0], ax[1], ax[2], 0, up[0], up[1], up[2], 0, r.hd[0], r.hd[1], r.hd[2], 1]);
          const hold = sd === hs && !!P.hand && P.hand.w >= 1 && ctx.dt != null && ctx.dt < ctx.A, gap = hold ? 0.34 : 0.52;
          seg(W, S, r.el, 0.26, c.joint); seg(W, r.el, r.hd, 0.26, c.joint); nA.calls += 2; nA.tris += 24;
          msh(M.mul(W, M.mul(M.tr(S[0], S[1], S[2]), M.mul(M.rz(Math.PI / 2), M.sc(0.45, 0.5, 0.45)))), "cyl", c.joint);
          msh(M.mul(W, F1), tier + ".upper", c.sec);
          msh(M.mul(W, M.mul(F1, M.mul(M.tr(0, at.L1, 0), M.mul(M.rz(Math.PI / 2), M.sc(0.42, 0.62, 0.42))))), "cyl", c.joint);
          msh(M.mul(W, F2), tier + ".fore", c.armor);
          bx(M.mul(W, M.mul(F2, M.mul(M.tr(0, 0.48 * at.L2, at.fd / 2 + 0.03), M.sc(at.fw * 0.5, 0.6 * at.L2, 0.07)))), c.edge);
          msh(M.mul(W, M.mul(F2, M.mul(M.tr(0, at.L2, 0), M.sc(0.24, 0.22, 0.24)))), "cyl", c.metal);
          bx(M.mul(W, M.mul(Hm, M.mul(M.tr(0, 0.27, 0), M.sc(0.40, 0.38, 0.24)))), c.metal);
          [-1, 1].forEach(s => bx(M.mul(W, M.mul(Hm, M.mul(M.tr(0, V3ATG, s * (gap / 2 + 0.03)), M.sc(0.30, 0.30, 0.06)))), c.joint));
          if (sd === hs) V3.at[seat] = {tier, hold, hs, err: Math.hypot(r.hd[0] + ax[0] * V3ATG - tg[0], r.hd[1] + ax[1] * V3ATG - tg[1], r.hd[2] + ax[2] * V3ATG - tg[2]), grip: tg, wrist: r.hd, el: r.el, v: r.v, S, L: [at.L1, at.L2], lean: rl ? rl.t : 0, th: rl ? rl.th : 0};
          return; }
        if (hb) {   /* v249.16 HB: 先細りの袖と腕（肩・肘に金物や球を出さない）→ 掌（人物）／平たい前足（クマ）。向きは装甲の腕と同じ決め方。連携型は肘までの袖・堅実型は手首までの袖 */
          const c = vid3dPal(hb.c, hb.fam === "bear" ? "bear" : tier === "hito" ? "hito" : "human"), dl = Math.hypot(tg[0] - S[0], tg[2] - S[2]), dh = dl > 1e-4 ? [(tg[0] - S[0]) / dl, (tg[2] - S[2]) / dl] : [0, 1], cf = Math.cos(0.32), sf = Math.sin(0.32);
          const ax = [dh[0] * cf, -sf, dh[1] * cf], up = [dh[0] * sf, cf, dh[1] * sf], hx = [ax[1] * up[2] - ax[2] * up[1], ax[2] * up[0] - ax[0] * up[2], ax[0] * up[1] - ax[1] * up[0]], G = hb.G;
          const wt = [tg[0] - ax[0] * G, tg[1] - ax[1] * G, tg[2] - ax[2] * G], r = vid3dIk(S, wt, hb.L1, hb.L2, [sd * 0.9, -0.6, -0.2]);
          const F1 = vid3dFr(S, [r.el[0] - S[0], r.el[1] - S[1], r.el[2] - S[2]], r.v), F2 = vid3dFr(r.el, [r.hd[0] - r.el[0], r.hd[1] - r.el[1], r.hd[2] - r.el[2]], r.v);
          const Hm = new Float32Array([hx[0], hx[1], hx[2], 0, ax[0], ax[1], ax[2], 0, up[0], up[1], up[2], 0, r.hd[0], r.hd[1], r.hd[2], 1]), arm = hb.sl === "short" ? c.skin : c.body, fur = hb.fam === "bear";
          hmd(M.mul(W, F1), tier + ".up", c.body);
          const ew = hb.ft * 0.5; hN.calls++; hN.tris += V3.nsN / 3; sph(M.mul(W, M.mul(M.tr(r.el[0], r.el[1], r.el[2]), M.sc(ew * 2, ew * 2, ew * 2))), arm);   /* 肘の隙間を同じ色の小さな面でふさぐ */
          hmd(M.mul(W, F2), tier + ".fore", arm);
          if (tier === "hito") hmd(M.mul(W, F2), "hito.cuff", tc);
          if (hb.sl === "short") hmd(M.mul(W, M.mul(F1, M.mul(M.tr(0, hb.L1 * 1.0, 0), M.sc(1.02, 0.06, 1.02)))), tier + ".up", c.trim);   /* 袖口の明るい縁 */
          hmd(M.mul(W, Hm), tier + ".palm", fur ? c.body : c.skin);
          if (!fur) { hN.calls++; hN.tris += V3.nsN / 3; sph(M.mul(W, M.mul(Hm, M.mul(M.tr(-sd * 0.19, 0.16, 0.05), M.mul(M.rz(-sd * 0.5), M.sc(0.10, 0.23, 0.11))))), c.skin); }   /* 小さな親指 */
          const hold = sd === hs && !!P.hand && P.hand.w >= 1 && ctx.dt != null && ctx.dt < ctx.A;
          if (sd === hs) (tier === "hito" ? V3.hh : V3.hb)[seat] = {tier, hold, hs, err: Math.hypot(r.hd[0] + ax[0] * G - tg[0], r.hd[1] + ax[1] * G - tg[1], r.hd[2] + ax[2] * G - tg[2]), grip: tg, wrist: r.hd, el: r.el, v: r.v, S, L: [hb.L1, hb.L2], lean: rl ? rl.t : 0, th: rl ? rl.th : 0};
          return; }
        const r = ik(S, tg, 2.3, 2.6, [sd * 0.9, -0.6, -0.2]), Sw = S;
        seg(W, Sw, r.el, 0.46, C.ac); seg(W, r.el, r.hd, 0.4, C.ac);
        sph(M.mul(W, M.mul(M.tr(Sw[0], Sw[1], Sw[2]), M.sc(0.58, 0.58, 0.58))), C.ac);
        const hn = C.hn[1] === "paw" ? 0.62 : C.hn[1] === "hand" ? 0.44 : 0.4;
        sph(M.mul(W, M.mul(M.tr(r.hd[0], r.hd[1], r.hd[2]), M.sc(hn, hn * 0.8, hn))), C.hn[0]);
      });
    });
  }
  V3.CR = 6.2; V3.CK = 0.75;
  const VCAMZ = {OU: 0.15, REACH: 0.12, DBL: 0.25, IN: 500, OUT: 380};
  function vid3dFocus(rec, upto, kind, dt, dur, segMs) {   /* v249.32 CZ: 寄る先（公開の駒の置き場）と寄る割合。手駒・伏せ駒の方へは寄らない */
    const ez = q => { q = Math.max(0, Math.min(1, q)); return q * q * (3 - 2 * q); };
    if (kind === "end") { const r = rec.result; if (!r || r.draw || !r.dbl || !r.winner) return null;
      const rows = (rebuildState(rec, upto).board[r.winner] || []), [x, z] = vid3dAt(r.winner, 3.1, (Math.max(0, rows.length - 1) - 1.5) * 0.8); return {p: [x, 0, z], z: VCAMZ.DBL * ez((dt - 400) / 900)}; }
    if (kind !== "move" || !(upto >= 1)) return null;
    const m = rec.moves[upto - 1], a = m && m.action; if (!a || a.type === "pass" || a.type === "bury") return null;
    const st = rebuildState(rec, upto), rows = st.board[m.seat] || [], side = (Math.max(0, rows.length - 1) - 1.5) * 0.8, nt = vid3dNote(rec, upto), nH = (st.hands[m.seat] || []).length; let Z = 0, at = null;
    if (nt && (nt.kind === "ou" || nt.kind === "kakari")) { Z = VCAMZ.OU; at = vid3dAt(m.seat, a.type === "attack" ? 3.1 : 2.1, side); }
    else if (a.type === "attack" && nH > 0 && nH <= 2) { Z = VCAMZ.REACH; at = vid3dAt(m.seat, 2.6, 0); }
    if (!at) return null;
    const A = vidLandMs(a.type, dur, true), L = segMs || dur || 1000;
    return {p: [at[0], 0, at[1]], z: Z * ez((dt - A) / VCAMZ.IN) * ez((L - dt) / VCAMZ.OUT)};
  }
  function vid3dCameraState(o, rec, anim, dt, dur, w, h, upto) {   /* v249.32 CZ: 人形の無い斜めの見方も、勝負所の寄りはここで */   /* v249.5 FE: 人形が在る時のカメラ。局の始めは高い所から卓と 4 人を見せて通常の所へ・上がりの後は少しだけ寄る（動きを減らす設定では動かない・毎手は動かさない） */
    if (!o.ch) { let e0 = [0, 12.6, 9.0], c0 = [0, 0, 0.35]; const f0 = anim && dt != null && !o.still ? vid3dFocus(rec, upto, o.kind, dt, dur, o.segMs) : null;
      if (f0 && f0.z > 0) { const L = (x, y, t) => x.map((v, i) => v + (y[i] - v) * t); e0 = L(e0, f0.p, f0.z); c0 = L(c0, f0.p, Math.min(1, f0.z * 2)); }
      return {vp: V3M.mul(V3M.persp(0.62, w / h, 1, 60), V3M.look(e0, c0)), eye: e0, target: c0}; }
    let e = [0, 15.5, 10.5], c = [0, 1.5, -0.2]; const ez = q => q * q * (3 - 2 * q);
    if (anim && dt != null && o.kind === "intro") { const u = ez(Math.min(1, dt / Math.max(1, (dur || 1200) * 0.85))); e = [0, 21 + (15.5 - 21) * u, 7 + (10.5 - 7) * u]; }
    else if (anim && dt != null && o.kind === "end" && rec.result && !rec.result.draw && !rec.result.dbl) { const u = ez(Math.min(1, Math.max(0, dt - 400) / 900)) * 0.09; e = [e[0] + (c[0] - e[0]) * u, e[1] + (c[1] - e[1]) * u, e[2] + (c[2] - e[2]) * u]; }
    { const f = anim && dt != null && !o.still ? vid3dFocus(rec, upto, o.kind, dt, dur, o.segMs) : null;
      if (f && f.z > 0) { const L = (x, y, t) => x.map((v, i) => v + (y[i] - v) * t); e = L(e, f.p, f.z); c = L(c, f.p, Math.min(1, f.z * 2)); } }
    return {vp: V3M.mul(V3M.persp(0.66, w / h, 1, 60), V3M.look(e, c)), eye: e, target: c};
  }
  function vid3dRf(rec, seat) { return V3C[vid3dTier(rec, seat)].m.rf; }
  function vid3dScene(rec, upto, o, dt, dur, w, h) {
    if (!vid3dInit()) return null;
    const cv = V3.cv;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const st = rebuildState(rec, upto), vv = vidVis(o.redact), rv = o.kind === "end" && !!rec.result && !!vv.end, hH = s => !rv && !vv.h[s], hB = s => !rv && !vv.b[s];   /* v247.28 V7 */   /* v247.27 V6: 途中の記録は終わりでも開けない */
    const last = (o.kind === "move" && upto > 0) ? rec.moves[upto - 1] : null, a = last ? last.action : null;
    /* v247.25 V4: 動きの長さは 1 倍速で 伏せ 420・受け 340・攻め 390ms（設計書 §3.1）。速い時は区切りの長さに合わせて縮む */
    const anim = !_flipReduced(), A = vidLandMs(a && a.type, dur, true), kk = Math.min(1, (dur || 820) / 820), mv = last && anim && dt != null && dt < A && a.type !== "pass";   /* v247.27 V6 */
    let from0 = null;
    const st0 = last ? rebuildState(rec, upto - 1) : null, note = last && vv.note ? vid3dNote(rec, upto) : null;
    const items = [];   /* {x, z, yaw, k（字・"" は裏）, down（0〜1 の返し）, lift, tint} */
    G.SEATS.forEach(seat => {
      const rows = st.board[seat] || [], yaw = V3S[seat].a;
      rows.forEach((row, ci) => {
        const side = (ci - 1.5) * 0.8, tail = ci === rows.length - 1;   /* v247.26 V5: 4 列置いても隣の席の駒と重ならない並び（列の間 0.8・受け 2.1・攻め 3.1・駒 0.84） */
        if (row.def) { const bury = row.def.type === "bury" || row.def.koma == null, hide = row.def.koma == null || (hB(seat) && row.def.type === "bury");
          const [x, z] = vid3dAt(seat, 2.1, side); let down = bury ? 1 : 0;
          if (bury && o.kind === "end" && rec.result && !hide) down = anim && dt != null ? Math.max(0, 1 - Math.max(0, dt - 200) / 500) : 0;   /* 局の終わりは伏せ駒を表に返す */
          items.push({x, z, yaw, k: hide ? "" : row.def.koma, lbl: bury && !hide && row.def.koma ? row.def.koma : "", down, last: !!(last && last.seat === seat && tail && !row.atk && (a.type === "bury" || a.type === "receive")), seat}); }
        if (row.atk) { const [x, z] = vid3dAt(seat, 3.1, side);
          items.push({x, z, yaw, k: row.atk, down: 0, isAtk: true, tail, atk: !!(st.pendingAttack && seat === st.attacker && tail), last: !!(last && last.seat === seat && tail && a.type === "attack") || !!(o.kind === "end" && tail && rec.result && rec.result.winner === seat && st.phase === "over"), seat}); }
      });
      const mvS = mv && seat === last.seat, hand = (mvS ? st0.hands[seat] : st.hands[seat]) || [], hid = hH(seat), hs = hid ? hand.map(() => "") : hand.slice().sort(byPts), sp = 0.84;
      const j0 = mvS ? (hid ? hs.length - 1 : hs.indexOf(a.koma)) : -1;   /* v247.27 V6: 動く間は 1 手前の手駒の並びのまま、その駒の所（隠した席は端）を空ける */
      hs.forEach((k, j) => { const [x, z] = vid3dAt(seat, 4.05, (j - (hs.length - 1) / 2) * sp); if (j === j0) { from0 = [x, z]; return; } items.push({x, z, yaw, k, down: hid ? 1 : 0, hand: true, seat}); });
    });
    let landed = true, mvx = null;   /* v249.4 FG: 動いている駒の始め・今・着く所（人形の手が追う） */
    if (mv) {   /* 直前の 1 手: 手駒の真ん中から弧を描いて置き場へ（伏せは返る） */
      const it = items.find(x => x.last); if (it) {
        const nH = (st.hands[last.seat] || []).length, from = from0 || vid3dAt(last.seat, 4.05, 0), rf = o.ch ? vid3dRf(rec, last.seat) : 0, q = Math.max(0, (dt / A - rf) / (1 - rf)), e = a.type === "attack" ? Math.pow(q, 1.4) : q * q * (3 - 2 * q);   /* V4: 攻めは終わりを速める */
        const mvTo = [it.x, it.z]; it.x = from[0] + (it.x - from[0]) * e; it.z = from[1] + (it.z - from[1]) * e; it.lift = 0.3 * Math.sin(Math.PI * q); it.tilt = 0.139 * Math.sin(Math.PI * q);   /* V4: 持ち上げは駒幅の約 0.4・傾きは最大 8 度 */
        if (a.type === "bury") it.down = it.k ? Math.min(1, Math.max(0, (q - 0.35) / 0.5)) : 1;
        it.last = false; landed = false; void nH; mvx = {from, to: mvTo, cur: [it.x, it.z], lift: it.lift}; }   /* v249.4 FG: 人形が手を伸ばす間（rf）は駒を動かさない（着く時刻は同じ）・手が追う所 */
    }
    if (last && anim && dt != null) {   /* V4: 受けは受けた攻め駒を・かかり応えは相方の最初の攻め駒を、着いた後しばらく光らせる */
      if (a.type === "receive" && st0 && st0.attacker && dt >= A && dt < A + 400 * kk) { const t = items.find(x => x.seat === st0.attacker && x.isAtk && x.tail); if (t) t.glow = 1; }
      if (note && note.kind === "kakari" && dt >= A && dt < A + 600 * kk) { const t = items.find(x => x.seat === note.ref && x.isAtk); if (t) t.glow = 1; }
    }
    if (!vid3dFramePrep()) return null;   /* v248.2 KS: 駒の見た目が替われば字の絵を描き直す */
    const CS = o.cam === "top" ? {vp: V3M.mul(V3M.persp(0.62, w / h, 1, 60), V3M.look([0, 17.5, 2.4], [0, 0, 0.25])), eye: [0, 17.5, 2.4], target: [0, 0, 0.25]} : vid3dCameraState(o, rec, anim && !o.noAuto, dt, dur, w, h, upto), VP = CS.vp;   /* v249.4 FG: 人形が在る時は少し引いて 4 人を入れる */
    vid3dFrameBegin({width: w, height: h, vp: VP, eye: CS.eye, quality: vid3dQuality()});
    vid3dDrawTable();   /* 台 */
    const pcs = items.map(it => vid3dPiece(it, 1, [it.glow ? 0.17 : it.last && landed ? 0.10 : it.atk ? 0.10 : 0, it.glow ? 0.14 : it.last && landed ? 0.07 : 0, it.glow ? 0.05 : 0]));
    vid3dDrawPieceShadows(pcs);   /* V4: 影は持ち上がるほど広く薄く */
    pcs.forEach(p => { vid3dPieceModel(p);   /* v248.3 KV: 麻雀牌は四角の形 */
      vid3dPieceFace(p, true);   /* 表（字） */
      vid3dPieceFace(p, false);   /* 裏 */
      if (vid3dPieceTile()) vid3dPieceSide(p, true);   /* v248.3 KV: 横（白い地と緑の背） */
      else vid3dPieceSide(p, false);   /* 横 */
    });
    vid3dPiecesEnd();
    if (o.ch) { const li = items.find(x => x.last);   /* v249.4 FG: 人形（動かない時は休みの姿勢） */
      vid3dChars(rec, o, st, items, {anim, dt, dur, A, last, a, mv: mvx || (li ? {to: [li.x, li.z]} : null), kind: o.kind,   /* v249.5 FE: 局の終わり・上がりの組・勝負が決まったか・かかり応え */
        win: o.kind === "end" && rec.result && !rec.result.draw ? rec.result.winner || null : null, match: o.kind === "end" && !!(rec.result && rec.result.winner && !rec.result.draw && vidScore(rec, rec.result.winner, "end", 1).win),
        kakari: !!(last && a && a.type === "attack" && ((note || vid3dNote(rec, upto)) || {}).kind === "kakari")}); }
    vid3dFrameEnd();
    const lbls = items.filter(it => it.lbl && (it.down || 0) > 0.5 && !it.lift).map(it => { const q = V3M.xf(VP, [it.x, 0.25, it.z]); return {x: q[0] * 0.5 + 0.5, y: 0.5 - q[1] * 0.5, t: "伏せ・" + it.lbl}; });   /* v247.28 V7: 見せてよい伏せ駒の札 */
    const lab = {}; G.SEATS.forEach(seat => { const p = seat === "W" ? vid3dAt(seat, 4.05, 4.25) : seat === "E" ? vid3dAt(seat, 4.05, -4.25) : vid3dAt(seat, seat === "S" ? 4.9 : 4.9, 0), q = V3M.xf(VP, [p[0], 0.3, p[1]]); lab[seat] = [q[0] * 0.5 + 0.5, 0.5 - q[1] * 0.5]; });
    return {cv, lab, lbls, landed, st, st0, show: landed || !st0 ? st : st0, note, items, ps: V3.PS, mvx};   /* v249.4 FG: mvx（試験が読む） */
  }
  function vid3dPaint(ctx, C, lay, recs, s, o, dt, dur, p) {
    if (s.vv) o = Object.assign({}, o, {redact: s.vv}); if (s.still) dt = Math.max(dt, dur);   /* v249.31 QZ */
    const rec = recs[s.ri], key = s.ri + ":" + s.upto + ":" + s.kind + ":" + vidVisKey(o.redact) + ":" + C.bg + ":" + o.me + ":" + (s.from || 0) + ":" + (s.cm ? s.cm.a + "|" + s.cm.b : "");   /* v249.30 CU */   /* v247.25 V4: 記録と目線の席も覚えの鍵に入れる */
    if (V3.key !== key || !V3.sc || V3.rec !== rec) {
      if (!V3.sc) { V3.sc = document.createElement("canvas"); V3.sc.width = VID.W; V3.sc.height = VID.H; V3.sx = V3.sc.getContext("2d"); }
      V3.sx.setTransform(1, 0, 0, 1, 0, 0); V3.hi = vidFrame(V3.sx, C, rec, s.upto, {me: o.me, redact: o.redact, kind: s.kind, nRecs: recs.length, ri: s.ri, three: true, cm: s.cm, from: s.from || 0}); V3.key = key; V3.rec = rec;
      V3.hi0 = null;
      if (s.kind === "move" && s.upto > 0) {   /* v247.27 V6: 駒が着くまでに見せる 1 手前の 2D の部分 */
        if (!V3.sc0) { V3.sc0 = document.createElement("canvas"); V3.sc0.width = VID.W; V3.sc0.height = VID.H; V3.sx0 = V3.sc0.getContext("2d"); }
        V3.sx0.setTransform(1, 0, 0, 1, 0, 0); V3.hi0 = vidFrame(V3.sx0, C, rec, s.upto - 1, {me: o.me, redact: o.redact, kind: "move", nRecs: recs.length, ri: s.ri, three: true}) || {};
      }
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (lay.side) { ctx.fillStyle = C.bg; ctx.fillRect(0, 0, lay.w, lay.h); }
    ctx.setTransform(lay.s, 0, 0, lay.s, lay.bx, lay.by);
    if (!V3.qJob || V3.qJob.recs !== recs) V3.qJob = {recs, q: vid3dQuality()};
    let r = null; V3.qFix = V3.qJob.q;
    try { r = vid3dScene(rec, s.upto, {me: o.me, redact: o.redact, kind: s.kind, ch: !!o.ch, cam: o.cam, noAuto: !!o.noAuto, segMs: s.t1 - s.t0, still: !!s.still}, dt, dur, Math.round(688 * lay.s), Math.round(556 * lay.s)); } finally { V3.qFix = null; }   /* v249.4 FG: ch＝人形を描く */
    if (!r) throw new Error("webgl2");
    const pre = !r.landed && !!V3.hi0, sc2 = pre ? V3.sc0 : V3.sc;   /* v247.27 V6: 着くまでは 1 手前の状態の帯・名札・下の帯 */
    ctx.drawImage(sc2, 0, 0);
    { /* v247.27 V6: 3D の上の欄は vidFrame（three）の vidHead が描く（この塊は空。前の注↓） */   /* v247.25 V4: 先取点が記録にある時は、上の欄に両方の組の点・あと何点・先取点（設計書 §6.1） */
    }
    ctx.fillStyle = C.bg; ctx.fillRect(0, 56, VID.W, 616); ctx.drawImage(r.cv, 16, 116, 688, 556);
    ctx.drawImage(sc2, 16, 228, 688, 52, 16, 60, 688, 52);
    if (r.lbls && r.lbls.length) { ctx.save(); ctx.textBaseline = "middle"; ctx.textAlign = "center"; ctx.font = "700 13px sans-serif";   /* v247.28 V7: 「伏せ・し」の札（駒の下） */
      r.lbls.forEach(b => { const x = 16 + b.x * 688, y = 116 + b.y * 556 + 24, tw = ctx.measureText(b.t).width + 12;
        ctx.fillStyle = "rgba(10,14,12,.78)"; _rr(ctx, x - tw / 2, y - 9, tw, 18, 9); ctx.fill(); ctx.fillStyle = C.kinari; ctx.fillText(b.t, x, y + 1); });
      ctx.restore(); }   /* 状態の帯（攻め・受け番など）を上に */
    const st = r.show || r.st, passed = new Set(); { const h = st.history || []; for (let i = h.length - 1; i >= 0 && h[i].act === "pass"; i--) passed.add(h[i].seat); }
    ctx.textBaseline = "middle"; ctx.textAlign = "center";
    G.SEATS.forEach(seat => {
      const [ux, uy] = r.lab[seat], x = Math.max(80, Math.min(640, 16 + ux * 688)), y = Math.max(132, Math.min(654, 116 + uy * 556));
      const mineT = G.team(seat) === G.team(o.me), t = seatDispFor(o.me, seat) + (seat === st.parent ? "・親" : "") + "　手" + (st.hands[seat] || []).length + (passed.has(seat) ? "　なし" : "");
      ctx.font = '700 19px "Hiragino Mincho ProN", serif'; const tw = ctx.measureText(t).width + 26;
      ctx.fillStyle = "rgba(10,14,12,.72)"; _rr(ctx, x - tw / 2, y - 16, tw, 32, 16); ctx.fill();
      ctx.strokeStyle = seat === st.actor && st.phase !== "over" ? C.kin : mineT ? C.aoi : C.shu; ctx.lineWidth = 2; _rr(ctx, x - tw / 2, y - 16, tw, 32, 16); ctx.stroke();
      ctx.fillStyle = C.fg; ctx.fillText(t, x, y + 1);
    });
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    const hi = V3.hi;
    if (pre) { if (V3.hi0 && V3.hi0.cap) vidCapBand(ctx, C, V3.hi0.capLine, V3.hi0.cap); }
    else if (hi && hi.cap) vidCapBand(ctx, C, hi.capLine, hi.cap);
    else if (hi && hi.cm && r.landed) vidCapBand(ctx, C, hi.noteLine, hi.note);   /* v249.6 CM: 実況と解説の 2 行（駒が着いてから） */
    else if (r.note && r.landed && vidVis(o.redact).note === true) vidCapBand(ctx, C, vidMoveText(rec, s.upto, o.me, o.redact), r.note.t);   /* V4: 王切り・かかり応えの形は駒が着いてから。棋譜の // の字幕が先 */
    if (hi && hi.type === "end" && dt != null) vidAnim(ctx, C, hi, dt, dur);
    if (s.kind === "end" && dt != null && !s.still) { try { vidKiriko(ctx, rec, dt - VKR.D3, dur - VKR.D3, o.kf); } catch (e) { void e; } }   /* v250.30 UV: 上がりのキリコ（2D 動画と同じ描き方・寄りの後から） */
    ctx.fillStyle = C.hair; ctx.fillRect(16, 746, VID.W - 32, 6); ctx.fillStyle = C.kin; ctx.fillRect(16, 746, (VID.W - 32) * p, 6);
    if (lay.side) { ctx.setTransform(1, 0, 0, 1, 0, 0); vidSide(ctx, C, lay, recs, pre ? {ri: s.ri, upto: s.upto - 1, kind: "move", t0: s.t0, t1: s.t1} : s, o); }   /* v247.29 V8: 横欄も着くまでは 1 手前 */
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  function pbCh() { return PB.on && !!app.cfg.board3dCh; }
  function pbEz(q) { q = Math.max(0, Math.min(1, q)); return q * q * (3 - 2 * q); }
  function pbLand(type) { return Math.round(Math.min({bury: 420, receive: 340, attack: 390}[type] || 340, Math.max(150, (app.cfg.speed || 850) * 0.55))); }
  function pbLandWait(type) { if (!PB.on || app.review || !type || type === "pass" || _flipReduced()) return 0; PB.sndN++; return pbLand(type); }
  const PBR = ["S", "E", "N", "W"];
  function pbMe() { return app.humanSeat || "S"; }
  function pbVs(seat) { return PBR[(PBR.indexOf(seat) - PBR.indexOf(pbMe()) + 4) % 4]; }
  function pbBig(seat) { return !!app.humanSeat && seat === app.humanSeat && !app.review; }
  function pbHandAt(seat, j, n, big) { return big ? vid3dAt(pbVs(seat), 4.85, (j - (n - 1) / 2) * 1.1) : vid3dAt(pbVs(seat), 4.05, (j - (n - 1) / 2) * 0.84); }
  function pbReq() { if (!PB.raf) PB.raf = requestAnimationFrame(pbDraw); }
  function pbSync() {
    const wrap = $("b3d"); if (!wrap) return;
    const want = !!(app.cfg && app.cfg.board3d) && !app.tutorial && !!displayState();
    let ok = want && vid3dInit();
    if (ok && V3.gl.isContextLost()) ok = false;
    if (want && !ok && !PB.warned && !vid3dLost()) { PB.warned = true; toast("この端末では 3D の盤面を描けないので、ふつうの盤面で続けます。"); }
    if (PB.on !== ok) { PB.on = ok; document.body.classList.toggle("b3d-on", ok); wrap.hidden = !ok; PB.n = -1; PB.anim = null; try { fitBoardToHeight(); } catch { /* 続ける */ } }
    if (ok && app.cfg.board3dCh && !PB.chL) { PB.chL = 1; const pr = vid3dChLoad(); if (pr && pr.then) pr.then(() => { PB.chL = 2; if (PB.on) pbReq(); }, () => { PB.chL = 2; }); }   /* v249.41 PD: 顔の絵ができたら描き直す */
    if (ok) pbReq();
  }
  function pbCam(w, h) {   /* 卓の全部（自分の大きい手駒まで）が入る一番近い所。画面の形ごとに 1 度だけ決める */   /* v249.40 PC: 戻り値は {e（目）, c（見る先）} */
    const ch = pbCh(), k = w + "x" + h + (ch ? "c" : ""); if (PB.fitK === k && PB.cp) return PB.cp;
    const c = [0, 0, 0.55], el = 1.02, pts = [[-4.85, 0.3, -4.75], [4.85, 0.3, -4.75], [0, 0.3, -4.75], [-4.85, 0.3, 6.05], [4.85, 0.3, 6.05], [0, 0.3, 6.05], [-4.85, 0.3, 0], [4.85, 0.3, 0]];
    if (ch) { pts.push([-1.2, 3.2, -6.2], [1.2, 3.2, -6.2]); if (w / h >= 1.15) pts.push([-6.4, 3.2, -0.9], [6.4, 3.2, 0.9]); else pts.push([-5.7, 1.3, 0], [5.7, 1.3, 0]); }   /* v249.41 PD: 向かいの人形の頭まで入れる。横長の画面は左右の人形の頭まで・縦長の画面は左右の人形の腕と肩まで（卓が小さくなり過ぎないように） */
    let e = [0, 9, 9];
    for (let d = 9; d <= 44; d += 0.25) {
      e = [0, Math.sin(el) * d, c[2] + Math.cos(el) * d];
      const m = V3M.mul(V3M.persp(0.62, w / h, 1, 90), V3M.look(e, c)); if (pts.every(p => { const q = V3M.xf(m, p); return Math.abs(q[0]) <= 0.97 && q[1] >= -0.97 && q[1] <= 0.9; })) break;
    }
    PB.fitK = k; PB.cp = {e, c}; return PB.cp;
  }
  function pbView(w, h, st, now, rm) {
    const b = pbCam(w, h), L = (x, y, t) => x.map((v, i) => v + (y[i] - v) * t); let e = b.e.slice(), c = b.c.slice(), mv = false;
    const me = pbMe(), tgt = !rm && pbBig(me) && st.actor === me && st.phase !== "over" && !PB.deal ? 1 : 0;
    if (!PB.zm) PB.zm = {v: tgt, a: tgt, b: tgt, t0: 0};
    const z = PB.zm; if (z.b !== tgt) { z.a = z.v; z.b = tgt; z.t0 = now; }
    { const q = rm ? 1 : Math.min(1, (now - z.t0) / 420); z.v = z.a + (z.b - z.a) * pbEz(q); if (q < 1) mv = true; }
    if (z.v > 0) { const H = [0, 0, 4.4]; e = L(e, H, 0.07 * z.v); c = L(c, H, 0.16 * z.v); }
    const f = PB.fz;
    if (f && rm) PB.fz = null;
    else if (f) { const dt = now - f.t0; if (dt >= f.T) PB.fz = null; else { const kz = f.z * pbEz((dt - f.d) / 500) * pbEz((f.T - dt) / 380); if (kz > 0) { e = L(e, f.p, kz); c = L(c, f.p, Math.min(1, kz * 1.3)); } f.k = kz; mv = true; } }
    if (PB.deal && !rm) { const u = 1 - pbEz((now - PB.deal.t0) / 800); if (u > 0) { e = [e[0], e[1] + 4.5 * u, e[2] - 2.2 * u]; mv = true; } }
    PB.camMv = mv; PB.eye = e.slice(); PB.vp = V3M.mul(V3M.persp(0.62, w / h, 1, 90), V3M.look(e, c)); return PB.vp;
  }
  function pbItems(st, reveal) {   /* 今の局面の駒の並び。{x, z, yaw, k（"" は裏）, down, sc, tint, lift, …}。自分の伏せ駒は裏向きのまま、字の札を上に重ねる（lbl） */
    const items = [], tray = $("hand"), ae = document.activeElement;
    G.SEATS.forEach(seat => {
      const vs = pbVs(seat), yaw = V3S[vs].a, rows = st.board[seat] || [], mine = !!app.humanSeat && seat === app.humanSeat;
      rows.forEach((row, ci) => {
        const side = (ci - 1.5) * 0.8, tail = ci === rows.length - 1;
        if (row.def) { const bury = row.def.type === "bury", show = !bury || reveal || mine, p = vid3dAt(vs, 2.1, side);
          items.push({x: p[0], z: p[1], yaw, k: show && row.def.koma ? row.def.koma : "", down: bury && !reveal ? 1 : 0, lbl: bury && !reveal && mine && row.def.koma ? row.def.koma : "", seat, def: true, tail: tail && !row.atk, sc: 1, lift: 0, tint: null}); }
        if (row.atk) { const p = vid3dAt(vs, 3.1, side), now = !!(st.pendingAttack && seat === st.attacker && tail && st.phase !== "over");
          items.push({x: p[0], z: p[1], yaw, k: row.atk, down: 0, seat, atk: true, tail, sc: 1, lift: 0, tint: now ? [0.12, 0.08, 0] : null}); }
      });
      const hand = (st.hands[seat] || []).slice().sort(byPts), big = pbBig(seat), show = reveal || mine;
      const kids = big && tray && tray.children.length === hand.length ? tray.children : null;
      hand.forEach((k, j) => {
        const p = pbHandAt(seat, j, hand.length, big), it = /** @type {any} */ ({x: p[0], z: p[1], yaw, k: show ? k : "", down: show ? 0 : 1, seat, hand: true, j, sc: big ? 1.3 : 1, lift: 0, tint: null, el: null, slot: null});
        const el = kids && kids[j] ? /** @type {any} */ (kids[j].firstElementChild) : null;
        if (el && el.textContent === k) { it.el = el; it.slot = kids[j];
          const act = el.getAttribute("role") === "button", armed = el.classList.contains("armed"), foc = ae === el;
          it.act = act; it.dis = el.classList.contains("dis"); it.rec = el.classList.contains("rec");
          if (armed) { it.lift = 0.3; it.tint = [0.2, 0.15, 0.02]; } else if (foc) { it.lift = 0.14; it.tint = [0.1, 0.1, 0.1]; } else if (it.rec) it.tint = [0.13, 0.1, 0]; else if (it.dis) it.tint = [-0.2, -0.2, -0.2]; }
        items.push(it);
      });
    });
    return items;
  }
  function pbRender(items, w, h) {   /* V3.cv に卓と駒を描く（vid3dScene と同じ描き方・人形なし） */
    const gl = V3.gl, u = V3.u, cv = V3.cv;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    if (!vid3dFramePrep()) return null;
    const VP = PB.vp || pbView(w, h, displayState() || {}, performance.now(), true), CS = {eye: PB.eye || null};   /* v249.40 PC: カメラは pbDraw が決めた物 */
    vid3dFrameBegin({width: w, height: h, vp: VP, eye: CS.eye, quality: vid3dQuality()});
    vid3dDrawTable();
    if (PB.gw && PB.gw.q > 0) {   /* v249.40 PC: 番の席の側の木枠を、組の色（自分の組＝藍・相手の組＝朱）で光らせる */
      const vs = pbVs(PB.gw.s), p = vid3dAt(vs, 5.66, 0), cl = G.team(PB.gw.s) === G.team(pbMe()) ? [0.42, 0.6, 0.95] : [0.95, 0.42, 0.26];
      vid3dDrawTurnGlow({x: p[0], z: p[1], yaw: V3S[vs].a, col: cl, q: PB.gw.q}); }
    const pcs = items.map(it => vid3dPiece(it, it.sc || 1, it.tint || null));
    vid3dDrawPieceShadows(pcs);
    pcs.forEach(p => {
      vid3dPieceModel(p);
      vid3dPieceFace(p, true);
      vid3dPieceFace(p, false);
      if (vid3dPieceTile()) vid3dPieceSide(p, true);
      else vid3dPieceSide(p, false);
    });
    vid3dPiecesEnd();
    if (pbCh() && PB.crec) {   /* v249.41 PD: 相方と相手の人形（3D の動画の人形をそのまま使う）。描けない時は人形なしで続ける */
      try { gl.uniform1f(u.uMode, 0); vid3dChars(PB.crec, {}, null, items, PB.cctx || {}); PB.chN++; } catch (e) { PB.chErr = String(e); }
      gl.uniform1f(u.uMode, 0); gl.uniform3f(u.uTint, 0, 0, 0); gl.bindTexture(gl.TEXTURE_2D, V3.tex); }
    vid3dFrameEnd();
    return VP;
  }
  function pbDraw() {
    PB.raf = 0; if (!PB.on) return;
    const st = displayState(), cv = /** @type {any} */ (PB.cv), wrap = $("b3d"); if (!st || !cv || !wrap) return;
    const cw = Math.round(wrap.clientWidth); if (cw < 40) return;
    const dpr = Math.min(vid3dQuality() === "lite" ? 1.25 : 2, window.devicePixelRatio || 1), ch = Math.round(Math.min(Math.max(cw, 240), Math.max(260, window.innerHeight * 0.6))), w = Math.round(cw * dpr), h = Math.round(ch * dpr);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; cv.style.height = ch + "px"; }
    const now = performance.now(), hs = st.history || [], gk = app.matchNo + ":" + app.gameNo + ":" + (app.review ? "r" : "");
    const reveal = app.review ? rvReveal() : (app.tutReveal ? true : ((st.phase === "over" && !qsNoReveal()) || (!app.humanSeat && !!app.cfg.watchReveal)));
    const rm = _flipReduced(), newGk = PB.gk !== gk;
    if (!app.review && !newGk && hs.length === PB.n + 1 && !rm) {   /* 直前の 1 手: 手駒の所から置き場へ動かす */   /* v249.40 PA: 弧を描く・長さは 3D の動画と同じ・着いた後に小さく弾む */
      const m = hs[hs.length - 1];
      if (m && m.act !== "pass") { const ph = PB.hands[m.seat] || [], big = pbBig(m.seat); let j = big ? ph.indexOf(m.koma) : ph.length - 1; if (j < 0) j = Math.max(0, ph.length - 1);
        PB.anim = {t0: now, A: pbLand(m.act), seat: m.seat, act: m.act, from: pbHandAt(m.seat, j, Math.max(1, ph.length), big), big, hit: 0}; PB.mvN++;
        const nh = (st.hands[m.seat] || []).length;   /* v249.40 PC: 攻めて手駒が残り 1〜2 枚（リーチ）なら、着いた後にその席へ少し寄って戻る */
        if (m.act === "attack" && nh >= 1 && nh <= 2 && st.phase !== "over") { const p = vid3dAt(pbVs(m.seat), 2.6, 0); PB.fz = {t0: now, d: PB.anim.A, T: PB.anim.A + 1500, z: 0.08, p: [p[0], 0, p[1]], why: "reach", k: 0}; PB.fzN++; } }
    } else if (newGk || hs.length !== PB.n) PB.anim = null;
    if (newGk) { PB.over = null; PB.fz = null; PB.ph = "";   /* v249.40 PA: 局の始めの配り（2D の配りの動きが出る時だけ＝「演出の長さ」が最小の時・練習・動きを減らす設定では出さない） */
      PB.deal = !app.review && !rm && hs.length === 0 && st.phase !== "over" && dealAnimAllowed() && !!app._dealAnimUntil && now < app._dealAnimUntil + 400 ? {t0: now} : null; if (PB.deal) PB.dealN++; }
    if (st.phase === "over" && PB.ph && PB.ph !== "over" && !app.review) {   /* v249.40 PA・PC: 局の終わり（伏せ駒と他家の手駒を返す・点の判子・上がりの駒へ寄って戻る） */
      PB.over = {t0: now}; const r = app.lastWin, wr = r && !r.draw && r.winner ? (st.board[r.winner] || []) : null;
      if (wr && !rm) { const p = vid3dAt(pbVs(r.winner), 3.1, (Math.max(0, wr.length - 1) - 1.5) * 0.8); PB.fz = {t0: now, d: 300, T: 2300, z: 0.11, p: [p[0], 0, p[1]], why: "end", k: 0}; PB.fzN++; } }
    if (st.phase !== "over") PB.over = null;
    PB.ph = st.phase;
    PB.gk = gk; PB.n = hs.length; G.SEATS.forEach(s => { PB.hands[s] = (st.hands[s] || []).slice().sort(byPts); });
    const items = pbItems(st, reveal);
    { const m = hs.length ? hs[hs.length - 1] : null;   /* 直前に置いた駒（受け・伏せ）はうっすら光らせる。攻めは「今の攻め」の光 */   /* v249.40 PA: 上がりの攻めも動かす */
      if (m && m.act !== "pass") { const it = items.find(x => x.seat === m.seat && x.tail && (m.act === "attack" ? x.atk : x.def)); if (it) { it.lastMv = true; if (!it.tint && st.phase !== "over") it.tint = [0.08, 0.055, 0]; } } }
    let moving = false;
    if (PB.anim) { const a = PB.anim, q = (now - a.t0) / a.A, it = items.find(x => x.lastMv && x.seat === a.seat), S = 150;
      if (!it || now - a.t0 >= a.A + S) PB.anim = null;
      else if (q < 1) { const e = a.act === "attack" ? Math.pow(q, 1.6) : q * q * (3 - 2 * q); it.x = a.from[0] + (it.x - a.from[0]) * e; it.z = a.from[1] + (it.z - a.from[1]) * e; it.lift = (a.act === "attack" ? 0.5 : 0.34) * Math.sin(Math.PI * q); it.tilt = 0.139 * Math.sin(Math.PI * q);
        if (a.big) it.sc = 1.3 + (1 - 1.3) * e;
        if (a.act === "bury" && it.down) it.down = it.k ? Math.min(1, Math.max(0, (q - 0.35) / 0.5)) : 1;
        it.tint = null; it.lbl = ""; moving = true; }
      else { const u = (now - a.t0 - a.A) / S;   /* 着いた手応え: 小さく弾んで、明るく光ってから収まる */
        if (!a.hit) { a.hit = 1; PB.landN++; }
        it.lift = 0.07 * Math.sin(Math.PI * u); it.tint = [0.24 * (1 - u), 0.18 * (1 - u), 0.05 * (1 - u)]; it.lbl = ""; moving = true; } }
    if (PB.deal) { const dq = now - PB.deal.t0, ord = dealSeatOrder(); let left = 0;   /* v249.40 PA: 配り。卓の真ん中の 4 つの山から、席の順に 1 枚ずつ手駒の所へ（自分の駒は飛ぶ間に表へ返る） */
      items.forEach(it => { if (!it.hand) return; const q = (dq - ord.indexOf(it.seat) * 120 - it.j * 30) / 260; if (q >= 1) return; left++;
        const p0 = vid3dAt(pbVs(it.seat), 1.15, 0), e = pbEz(q), fd = it.down; it.hx = it.x; it.hz = it.z;
        it.x = p0[0] + (it.x - p0[0]) * e; it.z = p0[1] + (it.z - p0[1]) * e; it.lift = (1 - e) * it.j * 0.1 + (q > 0 ? 0.55 * Math.sin(Math.PI * q) : 0); it.down = fd ? 1 : 1 - e; it.sc = 1 + ((it.sc || 1) - 1) * e; it.tint = null; });
      if (left) moving = true; else PB.deal = null; }
    if (PB.over && reveal && !rm) { const oq = (now - PB.over.t0 - 150) / 300;   /* v249.40 PA: 局の終わりに、裏だった駒を返して見せる */
      if (oq < 1) { const hid = pbItems(st, false), e = pbEz(oq); items.forEach((it, i) => { if (hid[i] && hid[i].down > 0.5 && !(it.down > 0.5) && !(it.lastMv && PB.anim)) it.down = 1 - e; }); moving = true; } }
    { const act = st.phase !== "over" && !app.review && !PB.deal ? st.actor : null;   /* v249.40 PC: 番の席の光（番が替わった時に 0.3 秒で点く・点いた後は描き続けない） */
      if ((PB.gw ? PB.gw.s : null) !== act) PB.gw = act ? {s: act, t0: now, q: 0} : null;
      if (PB.gw) { PB.gw.q = rm ? 1 : Math.min(1, (now - PB.gw.t0) / 320); if (PB.gw.q < 1) moving = true; } }
    if (pbCh()) {   /* v249.41 PD: 席の形（今の対局の AI の段・自分の席から見た並び）と、直前の 1 手で手を伸ばす人形の姿勢の元。動きを減らす設定では休みの姿勢のまま */
      const mt = recMetaNow(), tr = {}, sy = {}; G.SEATS.forEach(s0 => { const v = pbVs(s0); tr[v] = mt.tiers ? mt.tiers[s0] : null; sy[v] = mt.sty ? mt.sty[s0] || null : null; });
      PB.crec = {meta: {hs: app.humanSeat ? "S" : null, tiers: tr, sty: mt.sty ? sy : null}, humanSeat: null};
      if (!newGk && !rm && !app.review && hs.length === PB.chn + 1) { const m = hs[hs.length - 1], vs = pbVs(m.seat);
        if (m.act === "pass") PB.chm = {t0: now, A: 0, vs, act: "pass", from: null, to: null};
        else { const fin = pbItems(st, reveal).find(x => x.seat === m.seat && x.tail && (m.act === "attack" ? x.atk : x.def));
          PB.chm = fin ? {t0: now, A: pbLand(m.act), vs, act: m.act, from: PB.anim && PB.anim.t0 === now ? PB.anim.from : [fin.x, fin.z], to: [fin.x, fin.z]} : null; } }
      else if (newGk || hs.length !== PB.chn) PB.chm = null;
      PB.chn = hs.length;
      let cc = /** @type {any} */ ({skip: app.humanSeat ? {S: 1} : null}); const cm = PB.chm, lw = app.lastWin;
      if (cm && (rm || now - cm.t0 >= (cm.act === "pass" ? 320 : cm.A + 420))) PB.chm = null;
      else if (cm) { const dt = now - cm.t0, li = items.find(x => x.lastMv);
        cc = cm.act === "pass" ? {skip: cc.skip, anim: true, dt, A: 0, dur: 520, last: {seat: cm.vs}, a: {type: "pass"}, mv: null, kind: "move"}
          : {skip: cc.skip, anim: true, dt, A: cm.A, dur: cm.A + 420, last: {seat: cm.vs}, a: {type: cm.act}, mv: {from: cm.from, cur: li && dt < cm.A ? [li.x, li.z] : cm.to, to: cm.to, lift: li ? li.lift || 0 : 0}, kind: "move"};
        moving = true; }
      else if (PB.over && !rm && lw && !lw.draw && lw.winner && now - PB.over.t0 < 1800) { cc = {skip: cc.skip, anim: true, dt: now - PB.over.t0, kind: "end", win: pbVs(lw.winner), match: false}; moving = true; }   /* 上がった組の人形が小さく応える */
      PB.cctx = cc;
    } else { PB.chm = null; PB.chn = hs.length; PB.crec = null; }
    const VP = pbView(w, h, st, now, rm); if (PB.camMv) moving = true;
    pbRender(items, w, h);
    const cx = PB.cx || (PB.cx = cv.getContext("2d")); if (!cx) return;
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(V3.cv, 0, 0);
    const C = vidColors(), P = (x, y, z) => { const q = V3M.xf(VP, [x, y, z]); return [(q[0] * 0.5 + 0.5) * w, (0.5 - q[1] * 0.5) * h]; }, f = n => Math.round(n * dpr);
    const pill = (t, x, y, px, stroke, lw) => { cx.font = "700 " + f(px) + 'px "Hiragino Mincho ProN", "Yu Mincho", serif'; const tw = cx.measureText(t).width + f(px * 1.2), hh = f(px * 1.75);
      x = Math.max(tw / 2 + f(3), Math.min(w - tw / 2 - f(3), x)); y = Math.max(hh / 2 + f(3), Math.min(h - hh / 2 - f(3), y));
      cx.fillStyle = "rgba(10,14,12,.74)"; _rr(cx, x - tw / 2, y - hh / 2, tw, hh, hh / 2); cx.fill();
      if (stroke) { cx.strokeStyle = stroke; cx.lineWidth = f(lw || 1.5); _rr(cx, x - tw / 2, y - hh / 2, tw, hh, hh / 2); cx.stroke(); }
      cx.fillStyle = C.fg; cx.fillText(t, x, y + f(0.5)); return tw; };
    cx.textBaseline = "middle"; cx.textAlign = "center";
    const passed = new Set(); for (let i = hs.length - 1; i >= 0 && hs[i].act === "pass"; i--) passed.add(hs[i].seat);
    const me = pbMe(), labs = [];
    items.forEach(it => { if (it.lbl && it.down > 0.5 && !it.lift) { const q = P(it.x, 0.25, it.z); pill(it.lbl, q[0], q[1], 10.5, C.gind, 1); } });
    G.SEATS.forEach(seat => {
      const vs = pbVs(seat), big = pbBig(seat), p = vs === "W" ? [-5.3, -3.95] : vs === "E" ? [5.3, -3.95] : vs === "N" ? [0, -4.95] : big ? [-3.2, 3.82] : [0, 4.95], q = P(p[0], 0.3, p[1]);
      const n = (st.hands[seat] || []).length, turn = seat === st.actor && st.phase !== "over" && !app.review;
      const t = seatDisp(seat) + (seat === st.parent ? "・親" : "") + "　残" + n + (passed.has(seat) ? "　なし" : "");
      pill(t, q[0], q[1], big ? 12 : 12.5, turn ? C.kin : G.team(seat) === G.team(me) ? C.aoi : C.shu, turn ? 2.5 : 1.5);
      labs.push(t + (turn ? "（番）" : ""));
    });
    const say = (($("stage-idle") || {}).textContent || "").replace(/\s+/g, " ").trim();
    if (say) { cx.font = "700 " + f(12.5) + 'px "Hiragino Mincho ProN", "Yu Mincho", serif'; const ls = vidWrap(cx, say, w * 0.4, 2), c0 = P(0, 0.1, 0), lh = f(19);
      ls.forEach((l, i) => { pill(l, c0[0], c0[1] + (i - (ls.length - 1) / 2) * lh, 12.5, null, 0); }); }
    PB.seal = "";
    if (st.phase === "over" && !app.review && app.lastWin) {   /* v249.40 PA: 点の判子（上がりの駒の上に点・流局は卓の真ん中）。2D の判子は 3D の間は見えないので、その代わり */
      const r = app.lastWin, oq = PB.over && !rm ? (now - PB.over.t0 - 420) / 240 : 1;
      if (oq < 1) moving = true;
      if (oq > 0) { const wi = !r.draw && r.winner ? items.find(x => x.seat === r.winner && x.atk && x.tail) : null, c0 = wi ? P(wi.x, 0.3, wi.z) : P(0, 0.2, 0), e = pbEz(oq), R = f(wi ? 27 : 31) * (1 + 0.9 * (1 - e));
        const t1 = r.draw ? "流局" : String(r.pts || 0), t2 = r.draw ? "" : "点", x = Math.max(R + f(4), Math.min(w - R - f(4), c0[0])), y = Math.max(R + f(4), Math.min(h - R - f(4), c0[1] - (wi ? f(50) : 0)));
        cx.save(); cx.globalAlpha = Math.min(1, oq * 1.5); cx.translate(x, y); cx.rotate(-0.14);
        cx.fillStyle = "rgba(24,10,8,.62)"; cx.beginPath(); cx.arc(0, 0, R, 0, Math.PI * 2); cx.fill(); cx.strokeStyle = C.shu; cx.lineWidth = f(3.5); cx.stroke();
        cx.beginPath(); cx.arc(0, 0, R - f(5), 0, Math.PI * 2); cx.lineWidth = f(1); cx.stroke();
        cx.fillStyle = C.shu; cx.font = "700 " + Math.round(R * (r.draw ? 0.62 : 0.86)) + 'px "Hiragino Mincho ProN", "Yu Mincho", serif'; cx.fillText(t1, 0, t2 ? -R * 0.12 : 0);
        if (t2) { cx.font = "700 " + Math.round(R * 0.36) + 'px "Hiragino Mincho ProN", "Yu Mincho", serif'; cx.fillText(t2, 0, R * 0.52); }
        cx.restore(); PB.seal = t1 + t2; } }
    const hit = [];
    items.forEach(it => { if (!it.hand || !it.el) return; const X = it.hx != null ? it.hx : it.x, Z = it.hz != null ? it.hz : it.z, c = P(X, 0.24, Z), a = P(X + 0.55, 0.24, Z), b0 = P(X, 0.24, Z - 0.8), b1 = P(X, 0.24, Z + 0.8);   /* v249.40 PA: 配る間も、押す的は着く所 */
      hit.push({j: it.j, k: it.k, x: c[0] / dpr, y: c[1] / dpr, rx: Math.max(14, Math.abs(a[0] - c[0]) / dpr), ry: Math.max(18, Math.abs(b1[1] - b0[1]) / dpr / 2 + 4), el: it.el, act: !!it.act, dis: !!it.dis});
      const bd = it.slot ? it.slot.querySelector(".rh-badge") : null; if (bd && bd.textContent) pill(bd.textContent, c[0], b1[1] + f(5), 9.5, bd.classList.contains("rh-safe") ? C.aoi : C.shu, 1); });
    PB.hit = hit;
    { const sc = $("b3d-sc"); if (sc) { const sv = scoreView(), kv = !!(sv && sv.kv), tgt = (sv && sv.tg) || app.cfg.target || 150, a = G.team(me), b = a === "NS" ? "EW" : "NS";
      const t = "第" + Math.max(1, app.gameNo) + "局　" + teamDisp(a) + " " + (kv ? "–" : app.scores[a]) + " ／ " + teamDisp(b) + " " + (kv ? "–" : app.scores[b]) + "（" + tgt + "点先取）"; if (sc.textContent !== t) sc.textContent = t; } }
    { const t = "3D の盤面。" + (say ? say + "。" : "") + labs.join("、"); if (PB.aria !== t) { PB.aria = t; cv.setAttribute("aria-label", t); } }
    PB.draws++; PB.ms = performance.now() - now; PB.last = {w, h, cw, ch, dpr, moving, reveal, n: items.length, items: items.map(it => ({seat: it.seat, k: it.k, down: it.down, hand: !!it.hand, atk: !!it.atk, def: !!it.def, x: it.x, z: it.z, sc: it.sc, lift: it.lift})),
      fx: {deal: !!PB.deal, over: !!PB.over, seal: PB.seal, glow: PB.gw ? PB.gw.s : "", gq: PB.gw ? PB.gw.q : 0, zm: PB.zm ? PB.zm.v : 0, fz: PB.fz ? PB.fz.why : "", fk: PB.fz ? PB.fz.k : 0, A: PB.anim ? PB.anim.A : 0,
        ch: pbCh() && PB.crec ? {n: PB.chN, tiers: ["S", "W", "N", "E"].map(v => vid3dTier(PB.crec, v)), drawn: Object.keys(V3.pose || {}).sort().join(""), mvs: PB.chm ? PB.chm.vs : "", ma: PB.chm ? PB.chm.act : "", hw: PB.chm && V3.pose && V3.pose[PB.chm.vs] && V3.pose[PB.chm.vs].hand ? V3.pose[PB.chm.vs].hand.w : 0, cheer: PB.cctx && PB.cctx.kind === "end" ? PB.cctx.win : "", face: PB.chL, err: PB.chErr} : null}};   /* 煙が読む */
    if (moving) pbReq();
  }
  function pbPick(x, y) {   /* 画面の点に一番近い自分の手駒（駒の幅と長さの中だけ） */
    const cv = /** @type {any} */ (PB.cv); if (!cv) return null; const r = cv.getBoundingClientRect(); x -= r.left; y -= r.top;
    let best = null, bd = 1;
    PB.hit.forEach(t => { const d = Math.max(Math.abs(x - t.x) / t.rx, Math.abs(y - t.y) / t.ry); if (d <= bd) { bd = d; best = t; } });
    return best;
  }
  function pbInit() {
    const cv = /** @type {any} */ ($("b3d-cv")), tray = $("hand"); if (!cv) return; PB.cv = cv; app._pb = PB;   /* 煙が読む */
    cv.addEventListener("pointerdown", ev => { PB.dn = PB.on ? {t: pbPick(ev.clientX, ev.clientY), x: ev.clientX, y: ev.clientY, ts: ev.timeStamp} : null; });
    cv.addEventListener("pointercancel", () => { PB.dn = null; });
    cv.addEventListener("pointermove", ev => { if (ev.pointerType === "mouse") { const t = pbPick(ev.clientX, ev.clientY); cv.style.cursor = t && t.act ? "pointer" : ""; } });
    cv.addEventListener("pointerup", ev => {
      const d = PB.dn; PB.dn = null; if (!d || !d.t || !PB.on) return;
      const el = d.t.el, dy = d.y - ev.clientY, dx = Math.abs(ev.clientX - d.x), dt = ev.timeStamp - d.ts;
      if (!el || !el.isConnected) return;
      if (!d.t.act) { if (d.t.dis && dx < 12 && Math.abs(dy) < 12) toast("「" + d.t.k + "」は、今は出せません。"); return; }
      if (dy > 28 && dy > dx * 1.4 && dt < 500) {   /* 上へはじく: 2D の手駒と同じ道（フリックの判定）へ渡す */
        el.dispatchEvent(new PointerEvent("pointerdown", {bubbles: true, clientX: d.x, clientY: d.y, pointerType: ev.pointerType}));
        el.dispatchEvent(new PointerEvent("pointerup", {bubbles: true, cancelable: true, clientX: ev.clientX, clientY: ev.clientY, pointerType: ev.pointerType}));
      } else if (dx < 12 && Math.abs(dy) < 12) el.click();   /* 押す: 1 タップ・2 タップ（選んでからもう一度）は操作モードのまま */
      pbReq();
    });
    cv.addEventListener("touchstart", ev => { if (!PB.on || (app.cfg.opMode || "tap") !== "flick") return; const t0 = ev.touches[0]; if (t0) { const t = pbPick(t0.clientX, t0.clientY); if (t && t.act) ev.preventDefault(); } }, {passive: false});   /* はじく間に画面が流れないように */
    if (tray) { try { new MutationObserver(() => { if (PB.on) pbReq(); }).observe(tray, {subtree: true, childList: true, attributes: true, attributeFilter: ["class"]}); } catch { /* 続ける */ }
      tray.addEventListener("focusin", () => { if (PB.on) pbReq(); }); tray.addEventListener("focusout", () => { if (PB.on) pbReq(); }); }
    window.addEventListener("resize", () => { if (PB.on) { PB.fitK = ""; pbReq(); } });
  }
  pbInit();
  function vidLayout(asp) {
    const d = VID.ASP[asp] || VID.ASP.x, w = d[0], h = d[1];
    if (asp === "yoko") { const s = h / VID.H; return {asp, w, h, s, bx: 0, by: 0, side: {x: Math.round(VID.W * s) + 8, y: 0, w: w - Math.round(VID.W * s) - 8, h}}; }
    if (asp === "tate") { const s = w / VID.W, by = 90; return {asp, w, h, s, bx: 0, by, side: {x: 0, y: by + Math.round(VID.H * s), w, h: h - by - Math.round(VID.H * s)}, top: {x: 0, y: 0, w, h: by}}; }
    return {asp: "x", w, h, s: w / VID.W, bx: 0, by: 0, side: null};
  }
  function vidMoveText(rec, upto, me, redact) {
    const m = rec.moves[upto - 1]; if (!m) return "";
    const a = m.action, sec = !vidVis(redact).b[m.seat] && a.type === "bury";   /* v247.28 V7: redact は前の形（席）か見せ方 */
    return "第" + upto + "手　" + (seatDispFor(me, m.seat) || "") + "：" + (ACT_JA[a.type] || a.type) + (a.type === "pass" ? "" : sec ? "（伏せ駒）" : "「" + (a.koma || "") + "」");
  }
  function vidWrap(ctx, text, max, lines) {   /* 字の幅で折り返す（行の数まで・余りは …） */
    const out = []; let cur = "";
    for (const ch of String(text || "")) { if (ctx.measureText(cur + ch).width > max && cur) { out.push(cur); cur = ch; if (out.length === lines) break; } else cur += ch; }
    if (out.length < lines && cur) out.push(cur);
    else if (out.length === lines && cur) { let l = out[lines - 1]; while (l.length > 1 && ctx.measureText(l + "…").width > max) l = l.slice(0, -1); out[lines - 1] = l + "…"; }
    return out;
  }
  function vidSide(ctx, C, lay, recs, s, o) {   /* 横・下の欄: 題・局・今の手・字幕・直前の手の並び（文字は canvas に描くだけ） */
    if (s.kind === "move" && !(s.upto > 0)) s = {ri: s.ri, upto: 0, kind: "intro", t0: s.t0, t1: s.t1};   /* v247.29 V8: 第 1 手の前は配られた所（第 0 手の字幕を出さない） */
    const rec = recs[s.ri], sd = lay.side, SERIF = '"Hiragino Mincho ProN", serif', pad = 28, max = sd.w - pad * 2;
    let y = sd.y + (lay.asp === "yoko" ? 54 : 46);
    ctx.textBaseline = "alphabetic"; ctx.textAlign = "left";
    const head = (c2, x0, y0) => { c2.fillStyle = C.kin; c2.font = "700 40px " + SERIF; c2.fillText("ごいた", x0, y0); c2.fillStyle = C.gin; c2.font = "20px sans-serif"; c2.fillText("能登・宇出津の伝承遊戯", x0 + 136, y0 - 4); };
    if (lay.top) head(ctx, pad, 58); else { head(ctx, sd.x + pad, y); y += 48; }
    ctx.fillStyle = C.fg; ctx.font = "26px " + SERIF;
    const res = rec.result;
    const gl = (recs.length > 1 ? (s.ri + 1) + "/" + recs.length + "　" : "") + "第" + (rec.gameNo || 1) + "局　親:" + (seatDispFor(o.me, rec.parent) || "-");
    ctx.fillText(gl, sd.x + pad, y); y += 46;
    ctx.fillStyle = C.hair; _rr(ctx, sd.x + pad - 8, y - 30, sd.w - pad * 2 + 16, lay.asp === "yoko" ? 132 : 118, 12); ctx.fill();
    const now = s.kind === "intro" ? (s.from ? "第" + s.from + "手のあとから始めます" : "配られた所から始めます") : s.kind === "end" ? (res && res.draw ? "流局" : res && res.winner ? "上がり　" + (seatDispFor(o.me, res.winner) || "") + "「" + (res.koma || "") + "」 " + (res.pts || 0) + "点" : "ここまで（全" + s.upto + "手）") : vidMoveText(rec, s.upto, o.me, o.redact);
    ctx.fillStyle = C.fg; ctx.font = "700 30px " + SERIF; vidWrap(ctx, now, max, 1).forEach(l => ctx.fillText(l, sd.x + pad, y + 4));
    const mv = s.kind === "move" ? rec.moves[s.upto - 1] : null;
    if (mv && mv.cap && vidVis(o.redact).cap) { ctx.fillStyle = C.kin; ctx.font = "26px " + SERIF; vidWrap(ctx, String(mv.cap), max, 2).forEach((l, i) => ctx.fillText(l, sd.x + pad, y + 46 + i * 34)); }
    y += lay.asp === "yoko" ? 140 : 124;
    const n = s.kind === "intro" ? (s.from || 0) : s.upto, k0 = Math.max(1, n - (lay.asp === "yoko" ? 9 : 6) + (s.kind === "move" ? 1 : 0));
    ctx.font = "20px sans-serif";
    for (let k = k0; k <= n - (s.kind === "move" ? 1 : 0); k++) { ctx.fillStyle = C.gind; const t = vidWrap(ctx, vidMoveText(rec, k, o.me, o.redact), max, 1)[0] || ""; ctx.fillText(t, sd.x + pad, y); y += 30; if (y > sd.y + sd.h - 16) break; }
  }
  function vidPaint(bctx, C, lay, recs, s, o) {
    if (s.vv) o = Object.assign({}, o, {redact: s.vv});   /* v249.31 QZ */   /* 1 区切りの絵（盤＋欄）。戻り値は vidFrame の hi */
    bctx.setTransform(1, 0, 0, 1, 0, 0);
    if (lay.side) { bctx.fillStyle = C.bg; bctx.fillRect(0, 0, lay.w, lay.h); }
    bctx.setTransform(lay.s, 0, 0, lay.s, lay.bx, lay.by);
    const hi = vidFrame(bctx, C, recs[s.ri], s.upto, {me: o.me, redact: o.redact, kind: s.kind, nRecs: recs.length, ri: s.ri, cm: s.cm, from: s.from || 0});
    if (lay.side) { bctx.setTransform(1, 0, 0, 1, 0, 0); vidSide(bctx, C, lay, recs, s, o); }
    return hi;
  }
  async function vidMp4Cfg(audio, w, h, fps) {
    try { if (typeof VideoEncoder !== "function" || typeof VideoFrame !== "function") return null; } catch (e) { return null; }
    let vc = null;
    for (const codec of VMP4.VC) { const c = {codec, width: w, height: h, bitrate: (fps || VID.FPS) > 30 ? VID.BPS60 : VID.BPS, framerate: +(fps || VID.FPS), avc: {format: "avc"}};   /* v247.23 VB */
      try { if ((await VideoEncoder.isConfigSupported(c)).supported) { vc = c; break; } } catch (e) {} }
    if (!vc) return null;
    let ac = null;
    if (audio) { const c = {codec: "mp4a.40.2", sampleRate: VMP4.SR, numberOfChannels: 2, bitrate: VMP4.ABPS, aac: {format: "aac"}};
      try { if (typeof AudioEncoder === "function" && typeof AudioData === "function" && typeof OfflineAudioContext === "function" && (await AudioEncoder.isConfigSupported(c)).supported) ac = c; } catch (e) {} }
    return {v: vc, a: ac};
  }
  async function vidMp4(recs, plan, o, onProg) {
    const C = vidColors(), cv = o.cv, w = cv.width, h = cv.height, ctx = cv.getContext("2d"), cfg = o.cfg;
    try { await vidKirikoReady(); } catch (e) { void e; } o.kf = vidKirikoOpts();   /* v250.29 UE: キリコの絵を先に用意（書き出しの途中で絵が出たり出なかったりしない） */
    const k2 = vid2dKeep(w, h); k2.kf = o.kf;   /* v247.27 V6 */
    const rest = () => new Promise(r => setTimeout(r, 0));
    const vs = []; let avcC = null, err = null;
    const ve = new VideoEncoder({output: (ch, md) => { if (!avcC && md && md.decoderConfig && md.decoderConfig.description) { const d = md.decoderConfig.description; avcC = new Uint8Array(ArrayBuffer.isView(d) ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d.slice(0)); }
      const b = new Uint8Array(ch.byteLength); ch.copyTo(b); vs.push({d: b, ts: ch.timestamp, key: ch.type === "key"}); }, error: e => { err = e; }});
    const stopAll = () => { try { if (ve.state !== "closed") ve.close(); } catch (e) {} };
    try { ve.configure(cfg.v); } catch (e) { stopAll(); throw e; }
    const FPS = o.fps || VID.FPS, lay = o.lay || vidLayout("x"), GOP = FPS * 2;   /* v247.23 VB: コマの数・画面の形・GOP は 2 秒 */
    const N = Math.max(1, Math.ceil(plan.total * FPS / 1000)), fus = 1e6 / FPS;
    let si = -1;
    for (let f = 0; f < N; f++) {
      if (err) { stopAll(); throw err; }
      if (o.dead && o.dead()) { stopAll(); return null; }
      const t = f * 1000 / FPS;
      let i = Math.max(si, 0); while (i < plan.seg.length - 1 && t >= plan.seg[i].t1) i++;
      const s = plan.seg[i];
      if (o.style === "3d") { si = i; vid3dPaint(ctx, C, lay, recs, s, o, t - s.t0, s.base || s.t1 - s.t0, Math.min(1, t / plan.total)); } else {   /* v247.24 V3: 3D は 1 コマずつ描く */
      si = i; vid2dTick(ctx, C, lay, recs, s, o, k2, i, t, plan.total);   /* v247.27 V6 */   /* v247.22 VA */
      }   /* v247.24 V3 */
      if (o.hud) vidHud(ctx, w, h, C, recs[s.ri], s, o, t - s.t0);   /* v249.32 HD */
      if (s.q || s.ans || s.hdr || s.sum || s.ai) vidQuizDraw(ctx, w, h, C, s, t - s.t0);   /* v249.31 QZ */
      if (o.card && t < VCARD.MS) vidCard(ctx, w, h, C, o.card, t);   /* v249.29 TC */
      if (o.vo) vidTcCompose(ctx, w, h, C, o.tc || null, t, s, o.tcMode || "off", !!(o.card && t < VCARD.MS), !!o.calm);   /* v249.10 VV */
      const fr = new VideoFrame(cv, {timestamp: Math.round(f * fus), duration: Math.round(fus)});
      try { ve.encode(fr, {keyFrame: f % GOP === 0}); } finally { fr.close(); }
      while (ve.encodeQueueSize > 4 && !err) await new Promise(r => setTimeout(r, 4));
      if (f % 10 === 9) { if (onProg) onProg((f + 1) / N * (cfg.a ? 0.85 : 0.97)); await rest(); }
    }
    await ve.flush(); stopAll(); if (err) throw err;
    if (!avcC || !vs.length) throw new Error("no avcC");
    if (o.dead && o.dead()) return null;
    const vts = 90000, vd = Math.round(vts / FPS);   /* v247.23 VB: 60 コマは 1 コマ 1500 */   /* 90 kHz の目盛りで 1 コマ 3000 */
    const vtrack = {hd: "vide", ts: vts, entry: vidMp4EntryAvc(w, h, avcC), w, h, s: vs.map((x, i) => ({d: x.d, dur: vd, key: x.key || i === 0, cto: (Math.round(x.ts / fus) - i) * vd}))};   /* B コマが無ければ 0 */
    const tracks = [vtrack];
    if (cfg.a) {
      const len = Math.ceil(plan.total / 1000 * VMP4.SR), oc = new OfflineAudioContext(2, len, VMP4.SR);
      const bus = vidMixBus(oc, oc.destination, plan, 0, o.mix || {v: 1, s: 0.8}, !!o.vo && o.sfx !== false); if (o.onBus) o.onBus(bus);   /* v249.28 MX */
      if (o.sfx !== false) vidSfxPlan(oc, bus.s, recs, plan, o.me, 0, {three: o.style === "3d", redact: o.redact});
      if (o.vo) vidVoMix(oc, bus.v, plan, 0);   /* v249.10 VV: 声を混ぜる（駒の音を切っても声だけ入る） */
      const buf = await oc.startRendering(); if (o.dead && o.dead()) return null;
      const as = []; let asc = null, aerr = null;
      const ae = new AudioEncoder({output: (ch, md) => { if (!asc && md && md.decoderConfig && md.decoderConfig.description) { const d = md.decoderConfig.description; asc = new Uint8Array(ArrayBuffer.isView(d) ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d.slice(0)); }
        const b = new Uint8Array(ch.byteLength); ch.copyTo(b); as.push(b); }, error: e => { aerr = e; }});
      ae.configure(cfg.a);
      const L = buf.getChannelData(0), R = buf.getChannelData(1), F = VMP4.AFR;
      for (let p = 0, k = 0; p < len; p += F, k++) {
        const n = Math.min(F, len - p), pl = new Float32Array(n * 2); pl.set(L.subarray(p, p + n), 0); pl.set(R.subarray(p, p + n), n);
        const ad = new AudioData({format: "f32-planar", sampleRate: VMP4.SR, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(p * 1e6 / VMP4.SR), data: pl});
        try { ae.encode(ad); } finally { ad.close(); }
        if (k % 50 === 49) { if (aerr) break; if (onProg) onProg(0.85 + 0.12 * p / len); await rest(); if (o.dead && o.dead()) { try { ae.close(); } catch (e) {} return null; } }
      }
      await ae.flush(); try { ae.close(); } catch (e) {}
      if (aerr) throw aerr;
      if (as.length) tracks.push({hd: "soun", ts: VMP4.SR, entry: vidMp4EntryAac(VMP4.SR, 2, vidMp4AscOk(asc) ? asc : vidMp4Asc(VMP4.SR, 2), VMP4.ABPS), s: as.map(d => ({d, dur: F, key: true, cto: 0}))});
    }
    if (onProg) onProg(1);
    return {blob: vidMp4Mux(tracks), snd: tracks.length > 1};
  }
  const KV_MAX = 262144, KV_FILE_MAX = 262144;
  const KV_SET = {"し": 10, "香": 4, "馬": 4, "銀": 4, "金": 4, "角": 2, "飛": 2, "王": 2};
  const KV_ACT = {"伏せ": "bury", "攻め": "attack", "受け": "receive", "なし": "pass"};
  function kvSeatOf(me, label) { return G.SEATS.find(s => seatDispFor(me, s) === label) || null; }
  function kvFinish(g, me, out, err) {
    const nm = "第" + g.no + "局";
    if (!G.SEATS.every(s => Array.isArray(g.hands[s]))) { err(g.ln, nm + "の配りが 4 人分そろっていません"); return; }
    const cnt = {}; let bad = !G.SEATS.every(s => g.hands[s].length === 8);
    G.SEATS.forEach(s => g.hands[s].forEach(k => { cnt[k] = (cnt[k] || 0) + 1; }));
    if (bad || Object.keys(KV_SET).some(k => (cnt[k] || 0) !== KV_SET[k])) { err(g.ln, nm + "の配りの駒の数が合いません（1 人 8 枚・し 10・香 4・馬 4・銀 4・金 4・角 2・飛 2・王 2 の 32 枚）"); return; }
    if (!g.moves.length) { err(g.ln, nm + "に手がありません"); return; }
    const st = G.newGameState(g.hands, g.parent), gh = G.SEATS.filter(s => g.hands[s].filter(k => k === "し").length === 5);
    if (gh.length) st.goshiHolders = gh.slice();
    let res = null;
    for (const mv of g.moves) {
      const a = mv.action, who = seatDispFor(me, mv.seat), hand = st.hands[st.actor] || [];
      let bad2 = null;
      if (st.phase === "over") bad2 = "上がりの後にも手があります";
      else if (mv.seat !== st.actor) bad2 = "手番が違います（ここは" + seatDispFor(me, st.actor) + "の番です）";
      else if ((st.phase === "bury" && a.type !== "bury") || (st.phase === "attack" && a.type !== "attack") || (st.phase === "respond" && a.type !== "receive" && a.type !== "pass"))
        bad2 = "ここは" + ({bury: "伏せ", attack: "攻め", respond: "受けか、なし"}[st.phase] || "") + "の番です";
      else if (a.type !== "pass" && !hand.includes(a.koma)) bad2 = who + "の手駒に「" + a.koma + "」がありません";
      else if (a.type === "attack" && !G.legalAttacks(hand, st.history, st.actor).includes(a.koma)) bad2 = "「" + a.koma + "」はここでは攻めに使えません";
      else if (a.type === "receive" && !G.legalReceives(hand, st.pendingAttack).includes(a.koma)) bad2 = "「" + a.koma + "」では「" + st.pendingAttack + "」を受けられません";
      if (bad2) { err(mv.ln, bad2); return; }
      const ev = G.advance(st, {type: a.type, koma: a.koma || null});
      if (ev && ev.gameOver) res = ev.gameOver;
    }
    if (g.res) {
      const r = g.res, ok = r.draw ? !!(res && res.draw) : !!(res && !res.draw && res.winner === r.winner && res.koma === r.koma && res.pts === r.pts);
      if (!ok) { err(r.ln, "結果の行が手順と合いません（手順どおりなら " + (!res ? "まだ終わっていません" : res.draw ? "流局" : seatDispFor(me, res.winner) + "の上がり「" + res.koma + "」" + res.pts + "点") + "）"); return; }
    }
    let sb0 = null, warn = "";   /* v247.27 V6: 結果の行の [あなた組N 相手組M]（局の後の点）から勝った組の点を引いて、局の始めの点に戻す。負・先取点を越える時は戻さない */
    if (g.res && g.res.sc && res) { const myT = G.team(me), opT = myT === "NS" ? "EW" : "NS", af = {[myT]: g.res.sc[0], [opT]: g.res.sc[1]}, b0 = {NS: af.NS, EW: af.EW};
      if (!res.draw && res.winner) b0[G.team(res.winner)] -= (res.pts || 0);
      const okN = x => Number.isSafeInteger(x) && x >= 0;
      if (okN(b0.NS) && okN(b0.EW) && (!g.tgt || (b0.NS < g.tgt && b0.EW < g.tgt))) sb0 = b0; else warn = "点の記録が手順と合わないので、通しの点は出しません"; }
    const rec = {gameNo: g.no, parent: g.parent, initialHands: g.hands, scoresBefore: sb0 || {NS: 0, EW: 0}, imported: true, kvText: !sb0,
      moves: g.moves.map(m => { const o = {seat: m.seat, action: {type: m.action.type, koma: m.action.koma || null}, human: true}; if (m.cap) o.cap = m.cap; return o; })};
    if (gh.length) rec.goshiHolders = gh;
    if (g.tgt) rec.target = g.tgt; if (sb0) rec.scoreSrc = "text"; if (warn) rec.scoreWarn = warn;
    if (res) rec.result = {winner: res.winner || null, pts: res.pts || 0, dbl: !!res.dbl, draw: !!res.draw, koma: res.koma || null};
    out.recs.push(rec);
  }
  function parseKifuText(text, me) {
    me = me || "S";
    const out = {recs: [], errors: [], skipped: []};
    const err = (ln, msg) => { if (out.errors.length < 20) out.errors.push({line: ln, msg: msg}); };
    if (typeof text !== "string" || !text.trim()) { err(0, "棋譜の文字がありません"); return out; }
    if (!GoitaSec.bytesOk(text, KV_MAX)) { err(0, "棋譜が長すぎます（" + Math.round(KV_MAX / 1024) + " KB まで）"); return out; }
    const SL = "(自分|相方|下家|上家)", KC = "([王飛角金銀馬香し])";
    const reHead = new RegExp("^―― 第(\\d+)局\\s+親[:：]" + SL + "\\s*――$"), reYaku = /^―― 第(\d+)局\s+手役/, reView = /^―― 対局中/;
    const reHand = new RegExp("^配り\\s*" + SL + "\\s*[:：]\\s*(\\S*)$");
    const reMove = new RegExp("^(?:第(\\d+)局\\s+)?#(\\d+)\\s+" + SL + "\\s+(伏せ|攻め|受け|なし)(?:「([^」]*)」|([王飛角金銀馬香し]))?(.*)$");
    const reRes = new RegExp("^(?:受け)?上がり\\s+" + SL + "\\s*「" + KC + "」(?:×2)?\\s+(\\d+)点"), reDraw = /^流局/;
    const reSkip = /^(能登・宇出津の伝承遊戯|ごいた棋譜|※|（？|コーチ集計|【5し続行】)/, reTgt = /^ごいた棋譜\s+先取(\d+)点/, reSc = /\[(あなた組|相手組)(\d+)\s+(あなた組|相手組)(\d+)\]/;   /* v247.27 V6 */
    let tgt = null;
    const scOf = s => { const x = reSc.exec(s); if (!x || x[1] === x[3]) return null; return x[1] === "あなた組" ? [+x[2], +x[4]] : [+x[4], +x[2]]; };
    const lines = text.replace(/\r\n?/g, "\n").split("\n");
    let g = null;
    const close = () => { if (g) { kvFinish(g, me, out, err); g = null; } };
    for (let i = 0; i < lines.length; i++) {
      const ln = i + 1, s = lines[i].trim();
      let m;
      if ((m = reTgt.exec(s))) { const v = +m[1]; tgt = REC_TARGETS.has(v) ? v : null; continue; }
      if (!s || reSkip.test(s)) continue;
      if (reView.test(s)) { err(ln, "対局中の自分の目線の棋譜は、ほかの人の伏せ駒が分からないので動画にできません"); g = null; return out; }
      if ((m = reYaku.exec(s))) { close(); out.skipped.push(+m[1]); continue; }
      if ((m = reHead.exec(s))) { close(); g = {no: +m[1], parent: kvSeatOf(me, m[2]), ln: ln, hands: {}, moves: [], res: null, tgt: tgt}; continue; }
      if (!g) { err(ln, "局の頭（―― 第1局 親:自分 ―― の形）より前に読めない行があります"); continue; }
      if ((m = reHand.exec(s))) {
        const ks = [...m[2]];
        if (ks.some(k => !KV_SET[k])) { err(ln, "配りに駒でない字があります"); continue; }
        g.hands[kvSeatOf(me, m[1])] = ks; continue;
      }
      if ((m = reMove.exec(s))) {
        if (m[1] && +m[1] !== g.no) { err(ln, "第" + g.no + "局の中に第" + m[1] + "局の手があります"); continue; }
        const n = +m[2], type = KV_ACT[m[4]], koma = m[5] != null ? m[5] : (m[6] || null);
        if (type === "pass" ? koma != null : !(koma && KV_SET[koma])) { err(ln, type === "pass" ? "「なし」の後に駒があります" : "駒の字が読めません"); continue; }
        if (n < 1 || n > g.moves.length + 1) { err(ln, "手の番号が飛んでいます（#" + g.moves.length + " の次が #" + n + "）"); continue; }
        if (n <= g.moves.length) { g.moves.length = n - 1; g.res = null; }   /* 1 手戻し・再プレイ: 同じ番号の手からは後の物を使う */
        const mv = {seat: kvSeatOf(me, m[3]), action: {type: type, koma: koma}, ln: ln};
        const c = /\/\/\s*(.+)$/.exec(m[7] || "");
        if (c) { const t = [...c[1]].filter(ch => ch.charCodeAt(0) >= 32 && ch.charCodeAt(0) !== 127).join("").trim().slice(0, 60); if (t) mv.cap = t; }
        g.moves.push(mv); continue;
      }
      if ((m = reRes.exec(s))) { g.res = {ln: ln, winner: kvSeatOf(me, m[1]), koma: m[2], pts: +m[3], sc: scOf(s)}; continue; }
      if (reDraw.test(s)) { g.res = {ln: ln, draw: true, sc: scOf(s)}; continue; }
      err(ln, "読めない行です（「" + s.slice(0, 24) + (s.length > 24 ? "…" : "") + "」）");
    }
    close();
    if (!out.recs.length && !out.errors.length) err(0, out.skipped.length ? "手役の局だけで、動画にできる局がありません" : "棋譜の局が見つかりません（―― 第1局 親:自分 ―― の行が要ります）");
    return out;
  }
  function kvSummary(r, me) {
    const res = r.result, n = r.moves.length;
    return "第" + (r.gameNo || 1) + "局（全" + n + "手・" + (!res ? "途中まで" : res.draw ? "流局" : seatDispFor(me, res.winner) + "の上がり " + res.pts + "点") + "）";
  }
  function kvScoreNote(recs, me) {   /* v247.27 V6: 書き出した棋譜から戻した始めの点（と先取点）・戻せなかった訳 */
    const myT = G.team(me), opT = myT === "NS" ? "EW" : "NS";
    const a = recs.map(r => r.scoreSrc === "text" ? "第" + (r.gameNo || 1) + "局の始めの点 あなた組 " + r.scoresBefore[myT] + " – " + r.scoresBefore[opT] + " 相手組" + (r.target ? "（" + r.target + "点先取）" : "") : r.scoreWarn ? "第" + (r.gameNo || 1) + "局は" + r.scoreWarn : "").filter(Boolean);
    return a.length ? a.join("・") + "。" : "";
  }
  function openKifuVideo() {
    const me = app.humanSeat || "S", canPaste = !!(navigator.clipboard && typeof navigator.clipboard.readText === "function");
    const mb = modal(
      '<h3 class="serif">棋譜から動画を作る</h3>' +
      '<p class="note">「棋譜をコピー」で写した文字か、書き出した棋譜（.txt）を読んで、配られた所から 1 手ずつ進む動画にします。読んだ棋譜は保存しません。</p>' +
      '<textarea id="kv-text" rows="7" spellcheck="false" autocomplete="off" aria-label="棋譜の文字" placeholder="―― 第1局  親:自分 ――&#10;配り 自分: …&#10;#1 自分 伏せし" style="width:100%;box-sizing:border-box;font-size:.8rem;padding:6px;border:1px solid var(--line);border-radius:6px;background:var(--ink1);color:inherit"></textarea>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap;margin:6px 0"><button class="btn small" id="kv-file">ファイルを選ぶ（.txt）</button>' + (canPaste ? '<button class="btn small" id="kv-paste">貼り付ける</button>' : "") +
      '<input type="file" id="kv-input" accept=".txt,text/plain" hidden></div>' +
      '<p class="note" id="kv-stat" role="status" aria-live="polite"></p>' +
      '<ul class="note" id="kv-err" style="margin:4px 0;padding-left:1.2em;color:var(--shu)"></ul>' +
      '<div class="row"><button class="btn" id="kv-play" disabled>再生して見る</button><button class="btn primary" id="kv-go" disabled>動画にする</button><button class="btn" id="kv-close">閉じる</button></div>');
    const q = sel => mb.querySelector(sel), ta = q("#kv-text");
    let recs = [], tm = null;
    const run = () => {
      tm = null; const t = ta.value, ul = q("#kv-err"), st = q("#kv-stat"), go = q("#kv-go");
      ul.textContent = ""; recs = []; { const pb = q("#kv-play"); if (pb) pb.disabled = true; }
      if (!t.trim()) { st.textContent = ""; go.disabled = true; return; }
      const r = parseKifuText(t, me);
      r.errors.forEach(e => { const li = document.createElement("li"); li.textContent = (e.line ? e.line + " 行目: " : "") + e.msg; ul.appendChild(li); });
      if (r.errors.length) { st.textContent = "棋譜に直す所があります。"; go.disabled = true; return; }
      recs = r.recs;
      st.textContent = (recs.length === 1 ? kvSummary(recs[0], me) + "を読みました。" : recs.length + " 局を読みました（" + recs.map(x => kvSummary(x, me)).join("・") + "）。") + (r.skipped.length ? "手役の局は動画にしません。" : "") + kvScoreNote(recs, me);
      go.disabled = false; { const pb = q("#kv-play"); if (pb) pb.disabled = false; }
    };
    /** @type {any} */ (q("#kv-play")).onclick = () => { if (!recs.length) return; const rs = recs; closeModal(); spOpen(rs); };   /* v249.22 SP */
    const later = () => { if (tm) clearTimeout(tm); tm = setTimeout(run, 250); };
    ta.addEventListener("input", later);
    q("#kv-file").onclick = () => q("#kv-input").click();
    q("#kv-input").onchange = () => {
      const f = q("#kv-input").files && q("#kv-input").files[0]; if (!f) return;
      if (f.size > KV_FILE_MAX) { toast("ファイルが大きすぎます（256KB まで）"); return; }
      const fr = new FileReader();
      fr.onload = () => { ta.value = String(fr.result || ""); run(); };
      fr.onerror = () => toast("ファイルを読めませんでした");
      fr.readAsText(f);
    };
    ta.addEventListener("paste", ev => { const d = ev.clipboardData, s = d ? d.getData("text") : ""; if (s && !GoitaSec.bytesOk(s, KV_MAX)) { ev.preventDefault(); toast("貼り付けた文字が長すぎます（" + Math.round(KV_MAX / 1024) + " KB まで）"); } });   /* v250.16 IN: 欄に入れる前に切る */
    if (canPaste) q("#kv-paste").onclick = async () => { try { const s = await navigator.clipboard.readText(); if (!GoitaSec.bytesOk(s, KV_MAX)) { toast("貼り付けた文字が長すぎます（" + Math.round(KV_MAX / 1024) + " KB まで）"); return; } ta.value = s; run(); } catch { toast("貼り付けられませんでした（欄に直接貼ってください）"); } };
    q("#kv-go").onclick = () => { if (!recs.length) return; const rs = recs; closeModal(); showVideoModal(rs); };
    q("#kv-close").onclick = closeModal;
  }
  const SP = {RATES: [0.5, 1, 1.5, 2], DT_MAX: 250, WAKE_MS: 1500};
  let _spMem = null, _spCur = null;
  function spSeatOf(rec) { return rec && G.SEATS.includes(rec.humanSeat) ? rec.humanSeat : null; }
  function spVisInit(rec) {   /* §9.1: 記録に自分の席があればその席だけ公開・無ければ全員隠す。全公開は自分で選ぶ。終局後の公開と // の字幕は既定で切 */
    const s = spSeatOf(rec), m = {}; G.SEATS.forEach(x => { m[x] = x === s; });
    return {h: m, b: Object.assign({}, m), end: false, cap: false, note: true};
  }
  function spPoints(plan) { const pts = []; plan.seg.forEach(s => { if (s.kind === "intro") pts[0] = s.t1 - 1; else if (s.kind === "move") pts[s.upto] = s.t1 - 1; }); return pts; }
  function spSegAt(plan, t) { let i = 0; while (i < plan.seg.length - 1 && t >= plan.seg[i].t1) i++; return i; }
  function spLanded(P, t) {   /* 時刻 t に盤に出ている手の数（駒が着いた手まで） */
    const s = P.plan.seg[spSegAt(P.plan, t)]; if (s.kind === "intro") return 0; if (s.kind === "end") return P.n;
    const a = P.rec.moves[s.upto - 1].action; return t - s.t0 >= vidLandMs(a.type, s.base || s.t1 - s.t0, P.style === "3d") ? s.upto : s.upto - 1;
  }
  function spTargets(P) {   /* §6.3: 確定点 k に止まっている時は k−1／k+1。第 j 手の区切りの中は j−1／j（着いた後の説明の間も同じ）。配られた所の区切りは 0／1・結果の区切りは n−1／動かない */
    if (P.at != null) return {back: P.at > 0 ? P.at - 1 : null, fwd: P.at < P.n ? P.at + 1 : null};
    if (P.t >= P.plan.total) return {back: P.n, fwd: null};
    const s = P.plan.seg[spSegAt(P.plan, P.t)];
    if (s.kind === "intro") return {back: 0, fwd: P.n ? 1 : null};
    if (s.kind === "end") return {back: P.n, fwd: null};
    return {back: s.upto - 1, fwd: s.upto};
  }
  function spCm(P) { return P.vis.note === "cm" ? {me: P.me, vv: P.vis, vo: P.voice === "pack" && !!VVO.hd} : null; }
  function spOpen(recs, opt) {
    opt = opt || {};
    recs = (recs || []).filter(r => opt.line || opt.from === "review" ? !!(r && r.initialHands && Array.isArray(r.moves) && r.moves.length) : vidRecOk(r));
    if (!recs.length) { toast("再生できる局がありません"); return null; }
    const key = recs.map(r => rsRecKey(r)).join("+"), mem = _spMem && _spMem.key === key ? _spMem : null;
    const me = spSeatOf(recs[0]) || app.humanSeat || "S";
    const mb = modal(
      '<h3 class="serif" id="sp-title">棋譜を再生</h3>' +
      '<div class="sp-main"><div class="sp-stage" id="sp-stage" tabindex="-1">' +
        '<p class="note sp-head" id="sp-head"></p>' +
        '<canvas id="sp-cv" class="sp-cv" role="img" aria-label="盤面"></canvas>' +
        '<div class="sp-seek"><input type="range" id="sp-seek" min="0" max="0" value="0" step="1" aria-label="手の位置"><span id="sp-pos" class="note"></span></div>' +
        '<div class="sp-ctl" role="group" aria-label="再生の操作">' +
          '<button type="button" class="btn small" id="sp-first" aria-label="局の最初へ">⏮</button>' +
          '<button type="button" class="btn small" id="sp-back" aria-label="1手戻る">◀ 1手</button>' +
          '<button type="button" class="btn primary" id="sp-play" aria-label="再生">▶ 再生</button>' +
          '<button type="button" class="btn small" id="sp-fwd" aria-label="1手進む">1手 ▶</button>' +
          '<button type="button" class="btn small" id="sp-last" aria-label="局の最後へ">⏭</button>' +
          '<label class="note sp-rate-l">速さ <select id="sp-rate" aria-label="再生の速さ">' + SP.RATES.map(r => '<option value="' + r + '"' + (r === 1 ? " selected" : "") + '>' + r + '×</option>').join("") + '</select></label>' +
        '</div>' +
        '<p class="sr-only" id="sp-live" role="status" aria-live="polite"></p>' +
      '</div><div class="sp-side">' +
        (recs.length > 1 ? '<div class="row sp-games"><label class="note">局 <select id="sp-game" aria-label="局を選ぶ">' + recs.map((r, i) => '<option value="' + i + '">' + (i + 1) + '/' + recs.length + '　第' + (r.gameNo || 1) + '局</option>').join("") + '</select></label>' +
          '<label class="toggle"><input type="checkbox" id="sp-cont"><span>続けて次の局も再生する</span></label><button type="button" class="btn small" id="sp-next" hidden>次の局へ</button></div>' : "") +
        '<details class="sp-panel" id="sp-cmbox"><summary>解説と音</summary>' +
          '<label class="note sp-vl">解説 <select id="sp-cm"><option value="game">なし（手と結果だけ）</option><option value="note">要点（王切り・かかり応えなど）</option><option value="cm">詳しく（実況と解説の掛け合い・読む間だけ長くなります）</option></select></label>' +
          '<label class="note sp-vl">実況・解説の声 <select id="sp-voice"><option value="off">なし（字幕だけ）</option><option value="pack">声のパック（ずんだもん・四国めたん）</option><option value="say">端末の読み上げ</option></select></label>' +
          '<label class="note sp-vl">実況キャラクター <select id="sp-tc"><option value="off">なし</option><option value="speaker">話者だけ</option><option value="both">2人とも</option></select></label>' +
          '<label class="toggle"><input type="checkbox" id="sp-sfx"><span>駒の音</span></label>' +
          '<p class="note" id="sp-cmnote" role="status"></p>' +
        '</details>' +
        '<details class="sp-panel" id="sp-visbox"><summary>手駒の公開</summary>' +
          '<label class="note sp-vl">公開する駒 <select id="sp-vpre"><option value="none">全員隠す</option><option value="seat">指定した席だけ</option><option value="all">全員公開</option><option value="custom">個別設定</option></select></label>' +
          '<label class="note sp-vl" id="sp-vseat-l">席 <select id="sp-vseat" aria-label="公開する席">' + ["S", "E", "N", "W"].map(s => '<option value="' + s + '">' + seatDispFor(me, s) + '</option>').join("") + '</select></label>' +
          '<div id="sp-vgrid" class="note sp-vgrid" role="group" aria-label="席ごとの手駒と伏せ駒の公開"><span></span><span>手駒</span><span>伏せ駒</span>' +
            ["S", "E", "N", "W"].map(s => { const nm = seatDispFor(me, s); return '<span>' + nm + '</span><label><input type="checkbox" data-vh="' + s + '" aria-label="' + nm + 'の手駒を公開"> 公開</label><label><input type="checkbox" data-vb="' + s + '" aria-label="' + nm + 'の伏せ駒を公開"> 公開</label>'; }).join("") + '</div>' +
          '<label class="toggle"><input type="checkbox" id="sp-vend"><span>上がり・流局のあとに全員の駒を公開する</span></label>' +
          '<label class="toggle"><input type="checkbox" id="sp-vcap"><span>棋譜の // の字幕を出す（手駒や先の展開が書かれている事があります）</span></label>' +
        '</details>' +
        '<details class="sp-panel" id="sp-viewbox"><summary>表示</summary>' +
          '<label class="note sp-vl">描き方 <select id="sp-style"><option value="2d">平面（2D）</option><option value="3d">立体（3D）</option></select></label>' +
          '<label class="note sp-vl" id="sp-cam-l">視点 <select id="sp-cam"><option value="wide">斜め全景</option><option value="top">盤面中心</option></select></label>' +
          '<label class="toggle" id="sp-auto-l"><input type="checkbox" id="sp-auto"><span>自動カメラ（局の始めと終わりだけ動く）</span></label>' +
          '<label class="toggle" id="sp-ch-l"><input type="checkbox" id="sp-ch"><span>人物を出す</span></label>' +
          '<p class="note" id="sp-vnote" role="status"></p>' +
        '</details>' +
        '<details class="sp-panel" id="sp-listbox"><summary>手順</summary><label class="toggle"><input type="checkbox" id="sp-future"><span>先の展開を表示（まだ再生していない手と結果）</span></label><ol class="sp-list" id="sp-list"></ol></details>' +
        '<div class="row sp-acts" id="sp-acts"><button type="button" class="btn small" id="sp-study">この局面を検討する</button><button type="button" class="btn small" id="sp-video">動画を保存</button><button type="button" class="btn" id="sp-close">閉じる</button></div>' +
      '</div></div>');
    mb.classList.add("sp-wide");
    const q = sel => /** @type {any} */ (mb.querySelector(sel)), cv = q("#sp-cv"), ctx = cv.getContext("2d"), lay = vidLayout("x");
    cv.width = lay.w; cv.height = lay.h;
    const P = {recs, ri: 0, rec: null, plan: null, pts: [], n: 0, t: 0, at: null, playing: false, rate: 1, rev: 0, vis: mem ? mem.vis : spVisInit(recs[0]), me, drag: false, voice: mem && mem.voice || "off", sfx: mem && mem.sfx != null ? mem.sfx : true, aud: {g: null, n: 0, vo: 0, gen: 0, sayLast: -1, said: 0, src: [], an: null}, tc: vidTcModeOf(mem && mem.tc), tcT: null, tcBusy: null, ac: null, cues: [], style: mem && mem.style ? (mem.style === "3d" && !vid3dInit() ? "2d" : mem.style) : (vid3dInit() ? "3d" : "2d"), ch: mem && mem.ch != null ? mem.ch : true, cam: mem && mem.cam || "wide", auto: mem && mem.auto != null ? mem.auto : true, anchor: mem && mem.anchor || spSeatOf(recs[0]) || "S", k2: null, raf: 0, last: 0, cont: false, future: false, dead: false, line: opt.line || null, from: opt.from || null, key};
    _spCur = P;
    const say = t => { const e = q("#sp-live"); if (e) e.textContent = t; };
    const segOf = () => P.plan.seg[spSegAt(P.plan, P.t)];
    const spTcOn = () => P.tc !== "off" && P.style === "3d" && P.voice === "pack" && P.rate === 1 && P.vis.note === "cm" && !!VVO.hd && !P.aud.mute;
    const spTcPrep = () => { const plan = P.plan; if (P.tcT || P.tcBusy === plan) return; P.tcBusy = plan;
      vidVoPrep(plan).then(() => vidTcLoad()).then(ok => { if (P.dead || plan !== P.plan) return; P.tcT = ok ? vidTcPrepare(plan) : null; if (P.tcT && !P.playing) draw(); }, () => {}); };
    const draw = () => {
      if (P.dead) return;
      const tt = Math.min(P.t, P.plan.total - 1), i = spSegAt(P.plan, tt), s = P.plan.seg[i];
      if (P.style === "3d") {   /* v249.23 SV: 立体（§12）。描けない時（WebGL2 が無い・止まった）は同じ局面を平面で描き、理由を短く知らせる */
        try { const C3 = vidColors(); vid3dPaint(ctx, C3, lay, [P.rec], s, {me: P.me, redact: P.vis, ch: P.ch, cam: P.cam, noAuto: !P.auto}, tt - s.t0, s.base || s.t1 - s.t0, Math.min(1, tt / P.plan.total)); if (spTcOn()) { if (P.tcT) vidTcCompose(ctx, lay.w, lay.h, C3, P.tcT, tt, s, P.tc, false); else spTcPrep(); } return; }
        catch { P.style = "2d"; P.k2 = vid2dKeep(lay.w, lay.h); const sy = q("#sp-style"); if (sy) sy.value = "2d"; say("この端末では立体で描けなかったので、平面（2D）に切り替えました。"); svNote(); }
      }
      try { vid2dTick(ctx, vidColors(), lay, [P.rec], s, {me: P.me, redact: P.vis}, P.k2, i, tt, P.plan.total); } catch { say("この局面を描けませんでした。"); }
    };
    const posText = k => (k === 0 ? "配られた所" : "第" + k + "手") + "／全" + P.n + "手";
    const listPaint = () => {
      const ol = q("#sp-list"); if (!ol) return; const k = spLanded(P, Math.min(P.t, P.plan.total - 1)); ol.textContent = "";
      for (let i = 1; i <= P.n; i++) { const li = document.createElement("li"), seen = i <= k || P.future, b = document.createElement("button");
        b.type = "button"; b.className = "sp-mv"; b.dataset.k = String(i); b.textContent = seen ? vidMoveText(P.rec, i, P.me, P.vis) : "第" + i + "手";   /* §7: 先の展開を隠す間は、まだの手は番号だけ */
        if (i === k) li.className = "cur"; else if (!seen) li.className = "fut"; li.appendChild(b); ol.appendChild(li); }
      if (P.future && P.rec.result) { const li = document.createElement("li"); li.className = "sp-res"; li.textContent = "結果: " + (P.rec.result.draw ? "流局" : "上がり " + (seatDispFor(P.me, P.rec.result.winner) || "") + " " + (P.rec.result.pts || 0) + "点"); ol.appendChild(li); }
    };
    const ui = () => {
      if (P.dead) return;
      const k = spLanded(P, Math.min(P.t, P.plan.total - 1)), tg = spTargets(P), ended = P.t >= P.plan.total, pb = q("#sp-play");
      pb.textContent = P.playing ? "⏸ 一時停止" : ended ? "↺ 最初から" : "▶ 再生"; pb.setAttribute("aria-label", P.playing ? "一時停止" : ended ? "最初から再生" : "再生");
      q("#sp-back").disabled = tg.back == null || (P.at === 0); q("#sp-fwd").disabled = tg.fwd == null; q("#sp-first").disabled = P.at === 0; q("#sp-last").disabled = P.at === P.n;
      const sk = q("#sp-seek"); sk.max = String(P.n); if (!P.drag) sk.value = String(P.at != null ? P.at : k); sk.setAttribute("aria-valuetext", posText(P.at != null ? P.at : k));
      q("#sp-pos").textContent = posText(P.at != null ? P.at : k) + (ended ? "（終わり）" : "");
      q("#sp-head").textContent = (P.recs.length > 1 ? (P.ri + 1) + "/" + P.recs.length + "　" : "") + "第" + (P.rec.gameNo || 1) + "局" + (P.line ? "・" + P.line : "") + "　手駒: " + vidVisText(P.vis, P.me) + (P.rec.result ? "" : "　（記録はここまで）");
      cv.setAttribute("aria-label", "盤面（" + posText(P.at != null ? P.at : k) + "）");
      const nx = q("#sp-next"); if (nx) nx.hidden = !(ended && P.ri < P.recs.length - 1);
      const gs = q("#sp-game"); if (gs) gs.value = String(P.ri);
      { const vb = q("#sp-video"); if (vb) { vb.disabled = !vidRecOk(P.rec); vb.title = vb.disabled ? "終わりまでの記録が無い局（別案など）は動画にできません" : ""; } }
      if (q("#sp-listbox") && q("#sp-listbox").open) listPaint();
    };
    const stopClock = () => { if (P.raf) { cancelAnimationFrame(P.raf); P.raf = 0; } };
    const pause = () => { if (!P.playing) return; P.playing = false; P.rev++; stopClock(); if (P.onPause) P.onPause(); ui(); };
    const tick = now => {
      P.raf = 0; if (!P.playing || P.dead) return;
      { const A = P.aud, an = A.an;
        if (A.prep) { P.last = now; P.raf = requestAnimationFrame(tick); return; }
        if (an && P.rate === 1) { if (P.ac && P.ac.state === "running") P.t = Math.max(an.t, an.t + (P.ac.currentTime - an.ac) * 1000); else { pause(); draw(); say("音が止まったので、再生を止めました。「再生」を押すと、同じ所から続きます。"); return; } }
        else P.t += Math.max(0, Math.min(SP.DT_MAX, now - P.last)) * P.rate; } P.last = now;   /* 止まっていた間の時間を一度に進めない */
      if (P.t >= P.plan.total) { P.t = P.plan.total; P.playing = false; P.rev++; draw(); if (P.onPause) P.onPause();
        if (P.cont && P.ri < P.recs.length - 1) { setGame(P.ri + 1); play(); return; }
        say("局の終わりです。"); ui(); return; }
      if (P.onTick) P.onTick(); draw(); ui(); P.raf = requestAnimationFrame(tick);
    };
    const play = () => {
      if (P.dead || P.playing) return;
      if (P.t >= P.plan.total) { P.t = 0; P.at = null; }   /* 終わりからは最初から */
      else if (P.at != null) { P.t = P.at < P.n ? P.pts[P.at] + 1 : P.pts[P.n] + 1; P.at = null; }   /* 手送りで止めた所からは次の手（最後の手の後は結果）から */
      P.playing = true; P.rev++; P.last = performance.now(); if (P.onPlay) P.onPlay(); ui(); P.raf = requestAnimationFrame(tick);
    };
    const goK = (k, quiet) => {   /* 確定点 k へ（止める） */
      pause(); k = Math.max(0, Math.min(P.n, k | 0)); P.at = k; P.t = P.pts[k]; P.rev++; if (P.onSeek) P.onSeek(); draw(); ui();
      if (!quiet) say(posText(k) + (k > 0 ? "　" + vidMoveText(P.rec, k, P.me, P.vis) : ""));   /* §15: 手送りの時だけ、着手と局面の番号を知らせる */
    };
    function setGame(ri) {
      P.ri = Math.max(0, Math.min(P.recs.length - 1, ri)); P.rec = P.recs[P.ri]; P.plan = vidPlan([P.rec], "normal", spCm(P)); P.tcT = null; P.pts = spPoints(P.plan); P.cues = vidSayCues([P.rec], P.plan); P.n = P.pts.length - 1;
      P.k2 = vid2dKeep(lay.w, lay.h); P.t = 0; P.at = null; P.rev++; draw(); ui();
    }
    const step = d => { const tg = spTargets(P), k = d < 0 ? tg.back : tg.fwd; if (k != null) goK(k); else pause(); };
    const onVis = () => { if (document.hidden) pause(); };   /* §11.2: 裏へ回ったら止める。戻っても勝手に始めない */
    document.addEventListener("visibilitychange", onVis);
    const cleanup = () => { if (P.dead) return; P.dead = true; stopClock(); P.playing = false; if (P.onPause) P.onPause(); document.removeEventListener("visibilitychange", onVis); if (_spCur === P || !_spCur) mb.classList.remove("sp-wide"); if (mo) { try { mo.disconnect(); } catch { /* 外れていても続ける */ } }
      _spMem = {key, ri: P.ri, at: P.at != null ? P.at : spLanded(P, Math.min(P.t, P.plan.total - 1)), vis: P.vis, rate: P.rate, cont: P.cont, style: P.style, cam: P.cam, auto: P.auto, ch: P.ch, anchor: P.anchor, voice: P.voice, sfx: P.sfx, tc: P.tc}; if (P.ac) { try { P.ac.close(); } catch { /* 閉じられなくても続ける */ } P.ac = null; } if (_spCur === P) _spCur = null; };
    $ck._modalOnClose = cleanup;
    let mo = null; { const anchor = q("#sp-close"); try { mo = new MutationObserver(() => { if (!anchor.isConnected) cleanup(); }); mo.observe(mb, {childList: true}); } catch { mo = null; } }
    q("#sp-close").onclick = closeModal;
    q("#sp-play").onclick = () => { if (P.playing) pause(); else play(); };
    q("#sp-back").onclick = () => step(-1); q("#sp-fwd").onclick = () => step(1);
    q("#sp-first").onclick = () => goK(0); q("#sp-last").onclick = () => goK(P.n);
    q("#sp-rate").onchange = () => { P.rate = +q("#sp-rate").value || 1; if (P.onRate) P.onRate(); ui(); };   /* §6.4: 速さは時計に 1 度だけ掛ける。位置は戻さない */
    { const sk = q("#sp-seek");   /* §7: つまみは手の境目に合わせる。動かし始めで止め、動かす間は音なしで見せ、離した後も止めたまま */
      sk.addEventListener("pointerdown", () => { P.drag = true; pause(); });
      sk.addEventListener("input", () => { goK(+sk.value, true); });
      const up = () => { if (!P.drag) return; P.drag = false; say(posText(+sk.value)); ui(); };
      sk.addEventListener("pointerup", up); sk.addEventListener("change", up); }
    { const gs = q("#sp-game"); if (gs) gs.onchange = () => { pause(); setGame(+gs.value); P.at = 0; P.t = P.pts[0]; draw(); ui(); }; }   /* §6.2: 選んだ局の配られた所で止める */
    { const c = q("#sp-cont"); if (c) c.onchange = () => { P.cont = c.checked; }; }
    { const nx = q("#sp-next"); if (nx) nx.onclick = () => { setGame(P.ri + 1); P.at = 0; P.t = P.pts[0]; draw(); ui(); }; }
    q("#sp-future").onchange = () => { P.future = q("#sp-future").checked; listPaint(); };
    q("#sp-listbox").addEventListener("toggle", () => { if (q("#sp-listbox").open) listPaint(); });
    q("#sp-list").addEventListener("click", ev => { const b = ev.target.closest ? ev.target.closest(".sp-mv") : null; if (b) goK(+b.dataset.k); });   /* §6.2: 手の行はその手の着手後で止める */
    mb.addEventListener("keydown", ev => {   /* §15: プレイヤーの中だけ。文字の入力・選ぶ欄・つまみの上では奪わない */
      const el = /** @type {any} */ (ev.target), tag = el && el.tagName, typ = el && el.type;
      if (tag === "TEXTAREA" || tag === "SELECT" || (tag === "INPUT" && typ !== "checkbox") || (el && el.isContentEditable)) return;
      if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
      if (ev.key === " " || ev.key === "Spacebar") { if (tag === "BUTTON" || tag === "SUMMARY" || typ === "checkbox") return; ev.preventDefault(); if (P.playing) pause(); else play(); }
      else if (ev.key === "ArrowLeft") { ev.preventDefault(); step(-1); } else if (ev.key === "ArrowRight") { ev.preventDefault(); step(1); }
      else if (ev.key === "Home") { ev.preventDefault(); goK(0); } else if (ev.key === "End") { ev.preventDefault(); goK(P.n); }
    });
    /* v249.23 SV: 表示（描き方・視点・人物・自動カメラ）と手駒の公開（設計書 v1.1 §8・§9・§12 の段階 B）。視点と公開の基準の席は別に持ち、どちらを変えても対局の席（app.humanSeat）は変えない */
    const svIns = () => /** @type {any[]} */ ([...mb.querySelectorAll("#sp-vgrid input")]);
    const svPre = () => { const v = P.vis, A = P.anchor; return G.SEATS.every(s => v.h[s] && v.b[s]) ? "all" : G.SEATS.every(s => !v.h[s] && !v.b[s]) ? "none" : G.SEATS.every(s => v.h[s] === (s === A) && v.b[s] === (s === A)) ? "seat" : "custom"; };
    function svNote() {
      const e = q("#sp-vnote"); if (!e) return; const ok3 = vid3dInit();
      e.textContent = !ok3 ? "この端末では立体（3D）を使えないので、平面（2D）で表示します。" : _flipReduced() ? "動きを減らす設定なので、カメラは動かしません。" : P.style === "3d" ? "視点を選ぶと自動カメラは止まります（局の始めと終わりの小さな動きだけ）。" : "";
    }
    const svPaint = () => {
      const pre = svPre(); q("#sp-vpre").value = pre; q("#sp-vseat").value = P.anchor; q("#sp-vseat-l").hidden = pre !== "seat";
      svIns().forEach(x => { const s = x.getAttribute("data-vh") || x.getAttribute("data-vb"); x.checked = x.hasAttribute("data-vh") ? !!P.vis.h[s] : !!P.vis.b[s]; });
      q("#sp-vend").checked = !!P.vis.end; q("#sp-vcap").checked = !!P.vis.cap;
      q("#sp-style").value = P.style; q("#sp-cam").value = P.cam; q("#sp-auto").checked = !!P.auto; q("#sp-ch").checked = !!P.ch;
      const d3 = P.style === "3d"; q("#sp-cam-l").hidden = !d3; q("#sp-auto-l").hidden = !d3 || P.cam === "top" || !P.ch; q("#sp-ch-l").hidden = !d3; svNote();
    };
    const svApply = v => {   /* §9.2: 公開を変えたら止め、音と字幕の予約を止め、前の絵の覚えを捨ててから新しい設定で描く */
      pause(); P.vis = v; P.rev++; P.k2 = vid2dKeep(lay.w, lay.h); V3.key = null; if (P.onVis) P.onVis(); svPaint(); draw(); ui();
    };
    const svMk = (f, keep) => { const v = {h: {}, b: {}, end: !!P.vis.end, cap: !!P.vis.cap, note: P.vis.note}; G.SEATS.forEach(s => { v.h[s] = keep ? !!P.vis.h[s] : f(s); v.b[s] = keep ? !!P.vis.b[s] : f(s); }); return v; };
    q("#sp-vpre").onchange = () => { const p = q("#sp-vpre").value; if (p === "custom") { svPaint(); q("#sp-vpre").value = "custom"; q("#sp-vgrid").scrollIntoView({block: "nearest"}); return; }
      svApply(svMk(p === "all" ? () => true : p === "seat" ? s => s === P.anchor : () => false)); };
    q("#sp-vseat").onchange = () => { P.anchor = q("#sp-vseat").value; if (svPre() !== "custom" || q("#sp-vpre").value === "seat") svApply(svMk(s => s === P.anchor)); };
    q("#sp-vgrid").addEventListener("change", () => { const v = svMk(null, true); svIns().forEach(x => { const s = x.getAttribute("data-vh") || x.getAttribute("data-vb"); if (x.hasAttribute("data-vh")) v.h[s] = x.checked; else v.b[s] = x.checked; }); svApply(v); });
    q("#sp-vend").onchange = () => { const v = svMk(null, true); v.end = q("#sp-vend").checked; svApply(v); };
    q("#sp-vcap").onchange = () => { const v = svMk(null, true); v.cap = q("#sp-vcap").checked; svApply(v); };
    q("#sp-style").onchange = () => { pause(); const w = q("#sp-style").value === "3d" && vid3dInit() ? "3d" : "2d"; P.style = w; P.k2 = vid2dKeep(lay.w, lay.h); V3.key = null; P.rev++; if (w === "3d") { const pr = vid3dChLoad(); if (pr && pr.then) pr.then(() => { if (!P.dead) draw(); }, () => {}); } svPaint(); draw(); ui(); };   /* §12: 同じ再生の位置のまま描き方だけ替える */
    q("#sp-cam").onchange = () => { P.cam = q("#sp-cam").value; P.auto = false; svPaint(); draw(); };   /* §8.2: 視点を選んだら自動カメラは止める（戻すのは自分で） */
    q("#sp-auto").onchange = () => { P.auto = q("#sp-auto").checked; draw(); };
    q("#sp-ch").onchange = () => { P.ch = q("#sp-ch").checked; V3.key = null; svPaint(); draw(); };
    { const o3 = q('#sp-style option[value="3d"]'); if (o3 && !vid3dInit()) { o3.disabled = true; o3.textContent = "立体（3D・この端末では使えません）"; } }
    if (vid3dInit()) { const pr = vid3dChLoad(); if (pr && pr.then) pr.then(() => { if (!P.dead) draw(); }, () => {}); }
    /* v249.24 SC: 解説の量・声・駒の音（設計書 v1.1 §10・§11.4 の段階 C）。音は再生している間だけ鳴らし、止める・手送り・つまみ・公開や解説の替えで、予約した音と読み上げを全部止める。
       声は 1 倍の時だけ（ほかの速さは字幕だけ）。声のパックの読み込みと MP3 を解くのは非同期なので、終わった時に同じ再生（gen）のままかを照らしてから並べる。 */
    const voOk = () => P.rate === 1;
    const scHttp = /^https?:$/.test(location.protocol);
    function voNote() {
      const e = q("#sp-cmnote"); if (!e) return; const cm = P.vis.note === "cm", vs = q("#sp-voice"); if (vs) vs.disabled = !cm;
      { const te = q("#sp-tc"); if (te) te.disabled = !(cm && P.voice === "pack"); }
      e.textContent = !cm ? "声は「詳しく」の時だけ選べます。" : P.voice === "off" ? "" : !voOk() ? "この速さでは字幕だけです（声は 1× の時に出ます）。"
        : P.voice === "pack" ? (VVO.hd ? "声は VOICEVOX のずんだもん（実況）と四国めたん（解説）です。" : VVO.bad || !scHttp ? "声のデータを読めなかったので、字幕だけです。" : "声のデータを読み込んでいます（約 7 MB・初めの 1 回だけ）…")
        : vidSayVoices().length ? "端末の読み上げは、この画面で聞くための物です（動画には入りません）。" : "この端末には日本語の読み上げの声がありません（字幕だけです）。";
    }
    const audStop = () => { const A = P.aud; A.gen++; A.an = null; A.prep = false; A.mute = false; A.src.forEach(x => { try { x.stop(); x.disconnect(); } catch { A.gen += 0; } }); A.src = []; if (A.g) { try { A.g.disconnect(); } catch { /* 外れていても続ける */ } A.g = null; } A.n = 0; A.vo = 0;
      if (P.voice === "say") { try { if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel(); } catch { /* 声の口が無い端末 */ } } };
    const voGo = (gen, sfxGo) => {   /* 声のパックを今の位置から並べる。途中の部品は止めた所から鳴らす */
      const A = P.aud;
      const wake = () => { const ac = P.ac; return !ac || ac.state === "running" ? 0 : Promise.race([Promise.resolve().then(() => ac.resume()).catch(() => 0), new Promise(r => setTimeout(r, SP.WAKE_MS))]); };
      const open = msg => { A.prep = false; P.last = performance.now(); say(msg); if (sfxGo) sfxGo(); };
      return Promise.resolve(VVO.hd || vidVoLoad()).then(() => { if (!P.dead && gen === A.gen && P.playing && VVO.hd && !vidVoJobs(P.plan).length) { replan(); draw(); ui(); } return vidVoPrep(P.plan); }).then(wake).then(() => {
        if (P.dead || gen !== A.gen || !P.playing || !A.g || !voOk() || P.voice !== "pack") return "stale";
        if (P.ac.state !== "running") { A.mute = true; open("この端末では今は音を出せないので、声なしで再生します。"); return "mute"; }
        open("");
        const ac = P.ac, now = ac.currentTime, t = P.t; let n = 0;
        vidVoJobs(P.plan).forEach(j => { const ab = VVO.dec.get((j.w ? "b" : "a") + j.k); if (!ab || j.t + ab.duration * 1000 <= t) return;
          const src = ac.createBufferSource(), gg = ac.createGain(); gg.gain.value = VVO.GAIN; src.buffer = ab; src.connect(gg); gg.connect(A.g);
          if (j.t >= t) src.start(now + (j.t - t) / 1000); else src.start(now, (t - j.t) / 1000); A.src.push(src); n++; });
        A.vo = n; A.an = n ? {ac: now, t} : null; return "ok"; }, () => { if (!P.dead && gen === A.gen && P.playing) { A.mute = true; open("声のデータを読めなかったので、声なしで再生します。"); } voNote(); return "fail"; });
    };
    const audStart = () => {
      audStop(); const A = P.aud, gen = A.gen, t0 = P.t; A.sayLast = t0;
      if (!P.ac) { try { const AC = window.AudioContext || /** @type {any} */ (window).webkitAudioContext; P.ac = AC ? new AC() : null; } catch { P.ac = null; } }
      const ac = P.ac; if (!ac) return; if (ac.state === "suspended") { try { const pr = ac.resume(); if (pr && pr.catch) pr.catch(() => 0); } catch { /* 続ける */ } }
      const g = ac.createGain(); g.connect(ac.destination); A.g = g;
      const sfxGo = () => { const t0 = P.t, now = ac.currentTime, at = ms => now + (ms - t0) / 1000 / P.rate; if (P.sfx) P.plan.seg.forEach(s => {
        if (s.kind === "move") { const m = P.rec.moves[s.upto - 1], a = m.action, tl = s.t0 + vidLandMs(a.type, s.base || s.t1 - s.t0, P.style === "3d"); if (tl < t0) return;
          vidSfx(ac, g, a.type, a.type === "attack" ? a.koma : null, at(tl), "m:" + s.t0); A.n++; }   /* §9.2: 伏せた席の伏せ駒は駒によらず同じ音 */
        else if (s.kind === "end" && P.rec.result && P.rec.result.winner && !P.rec.result.draw && s.t0 + 80 >= t0) { vidSfx(ac, g, G.team(P.rec.result.winner) === G.team(P.me) ? "win" : "lose", null, at(s.t0 + 130), "e:" + s.t0); A.n++; }   /* v250.18 SE: 動画の書き出し（t0＋80＋50 ms）と同じ時刻 */ }); };
      if (P.voice === "pack" && voOk() && P.vis.note === "cm") { A.prep = true; say("声を用意しています…"); voGo(gen, sfxGo); } else sfxGo();
    };
    const sayIt = c => { const vs = vidSayVoices(); if (!vs.length) return;   /* 端末の読み上げ（v249.7 と同じ声の選び方）。過ぎた文は読み直さない */
      try { const m = vidSayMain(), o = vs.filter(x => x !== m), u = new SpeechSynthesisUtterance(vidSayText(c.x)), v = c.w === 1 && o.length && !vidSaySel ? o[0] : m;
        u.lang = "ja-JP"; u.voice = v; u.rate = VSAY.RATE; u.pitch = c.w === 1 && v === m ? 0.8 : 1; speechSynthesis.speak(u); P.aud.said++; } catch { /* 声の口が無い端末 */ } };
    P.onTick = () => { const A = P.aud; if (P.voice === "say" && voOk() && P.vis.note === "cm") (P.cues || []).forEach(c => { if (c.t > A.sayLast && c.t <= P.t) sayIt(c); }); A.sayLast = P.t; };
    const replan = () => {   /* §11.4: 時間割が変わる替え。局・手・区切りの中の進み（区切りの始めからの ms）を覚え、新しい時間割の同じ所へ。無ければその手の確定点へ */
      const at = P.at, ended = P.t >= P.plan.total, s = P.plan.seg[spSegAt(P.plan, Math.min(P.t, P.plan.total - 1))], dt = P.t - s.t0;
      P.plan = vidPlan([P.rec], "normal", spCm(P)); P.tcT = null; P.cues = vidSayCues([P.rec], P.plan); P.pts = spPoints(P.plan); P.k2 = vid2dKeep(lay.w, lay.h); V3.key = null; P.rev++;
      if (ended) P.t = P.plan.total; else if (at != null) P.t = P.pts[at];
      else { const ns = P.plan.seg.find(x => x.kind === s.kind && x.upto === s.upto); P.t = ns ? ns.t0 + Math.max(0, Math.min(ns.t1 - ns.t0 - 1, dt)) : P.pts[Math.max(0, Math.min(P.n, s.upto))]; }
    };
    P.onPlay = audStart; P.onPause = audStop; P.onSeek = audStop; P.onVis = () => { audStop(); replan(); };
    P.onRate = () => { if (P.playing) audStart(); voNote(); };
    q("#sp-cm").onchange = () => { pause(); const v = q("#sp-cm").value; P.vis = Object.assign({}, P.vis, {note: v === "cm" ? "cm" : v === "note"}); audStop(); replan(); draw(); ui(); voNote(); };
    q("#sp-voice").onchange = () => { pause(); P.voice = q("#sp-voice").value; audStop();
      if (P.voice === "pack" && !VVO.hd && scHttp && !VVO.bad) vidVoLoad().then(() => { if (!P.dead && P.voice === "pack") { replan(); draw(); ui(); } voNote(); }, () => voNote());
      if (P.voice === "say") vidSayPrime(true);
      replan(); draw(); ui(); voNote(); };
    q("#sp-sfx").onchange = () => { P.sfx = q("#sp-sfx").checked; if (P.playing) audStart(); };
    { const te = q("#sp-tc"); if (te) { te.value = P.tc; te.onchange = () => { P.tc = vidTcModeOf(te.value); draw(); voNote(); }; } }
    { const o = q('#sp-voice option[value="pack"]'); if (o && !scHttp) { o.disabled = true; o.textContent = "声のパック（この開き方では使えません）"; } }
    q("#sp-cm").value = P.vis.note === "cm" ? "cm" : P.vis.note ? "note" : "game"; q("#sp-voice").value = P.voice; q("#sp-sfx").checked = P.sfx; voNote();
    /* v249.25 SD: 検討と動画の保存への往復（設計書 v1.1 §13・§14 の段階 D）。新しい評価・保存の口は作らず、今の振り返り（openReviewOn・着手前）と動画の窓（showVideoModal）へ渡す */
    const sdK = () => P.at != null ? P.at : spLanded(P, Math.min(P.t, P.plan.total - 1));
    q("#sp-study").onclick = () => {   /* 選ぶ手＝次の手（最後の後は最後の手）。その着手前＝今の局面（最後の後は最後の手の前） */
      const k = sdK(), idx = Math.max(0, Math.min(P.n - 1, k)), rec = P.rec;
      const inRv = P.from === "review" && !!app.review && app.reviewRec === rec;
      closeModal();
      if (!inRv) openReviewOn(rec, idx);
      if (!app.review || app.reviewRec !== rec) return;
      app.review.idx = idx; app.review.pre = true; renderReviewList(); renderAll(); try { renderEquityGraph(app.reviewRec); } catch { /* 続ける */ }
    };
    q("#sp-video").onclick = () => {   /* §14: 押した時の設定の写しを渡す。範囲はこの局の全部。観戦の速さは写さない */
      if (!vidRecOk(P.rec)) return;
      const k = {vis: JSON.parse(JSON.stringify(P.vis)), style: P.style, cam: P.cam, auto: P.auto, ch: P.ch, rate: P.rate, voice: P.voice, tc: P.tc, gno: P.rec.gameNo || 1, here: P.at || 0};   /* v249.29 SC: here＝止めた所（範囲の欄で選べる） */
      const rec = P.rec; closeModal(); showVideoModal([rec], k);
    };
    P.api = {play, pause, step, goK, setGame, draw, ui, segOf, svApply, svPaint, replan, voGo, audio: () => Object.assign({}, P.aud, {g: !!P.aud.g}), targets: () => spTargets(P), landed: () => spLanded(P, Math.min(P.t, P.plan.total - 1))};
    setGame(mem ? mem.ri : 0); svPaint();
    if (mem) { P.rate = mem.rate || 1; q("#sp-rate").value = String(P.rate); P.cont = !!mem.cont; const c = q("#sp-cont"); if (c) c.checked = P.cont; goK(mem.at, true); }   /* §4: 戻った時は元の位置と表示。自動では再生しない */
    if (opt.at != null) goK(opt.at, true);
    return P;
  }
  app._sp = {closeReview, VVO, share: shareGame, pick: openMatchGameSharePicker, kv: openKifuVideo, open: spOpen, cur: () => _spCur, mem: () => _spMem, points: spPoints, targets: spTargets, landed: spLanded, visInit: spVisInit, chReady: () => vid3dInit() ? vid3dChLoad() : null};
  const VPRE = [
    {k: "x", nm: "X 投稿おすすめ", d: "立体・X 向け（縦 9:10）・1 秒 30 コマ・実況と解説＋声・ふつうの速さ・全員公開", s: {kind: "video", style: "3d", asp: "x", fps: "30", mode: "cm", vo: true, speed: "normal", view: "open", dens: "std"}},
    {k: "short", nm: "ショート動画", d: "立体・縦長（9:16）・1 秒 30 コマ・実況と解説＋声（勝負所だけ）・速い・全員公開", s: {kind: "video", style: "3d", asp: "tate", fps: "30", mode: "cm", vo: true, speed: "fast", view: "open", dens: "cine"}},
    {k: "quiz", nm: "思考問題用", d: "立体・X 向け・字幕だけ（声なし）・自分の駒だけ見せて、上がり・流局のあとに全部公開", s: {kind: "video", style: "3d", asp: "x", fps: "30", mode: "note", vo: false, speed: "normal", view: "me", end: true, quiz: true}},
    {k: "hq", nm: "高画質で保存", d: "立体・横長（16:9）・1 秒 60 コマ・実況と解説＋声（ルール解説つき）・ゆっくり・全員公開", s: {kind: "video", style: "3d", asp: "yoko", fps: "60", mode: "cm", vo: true, speed: "slow", view: "open", dens: "rule"}}];
  function vpRead() { try { const r = DATA_STORAGE.getItem(VPREF_KEY); const o = r ? GoitaSec.safeJsonParse(r) : null; return o && o.v === 1 && typeof o === "object" ? o : null; } catch { return null; } }
  function vpWrite(o) { try { DATA_STORAGE.setItem(VPREF_KEY, JSON.stringify(o)); } catch { /* 書けない端末では覚えない */ } }
  const VPOST_HL = [["DOUBLE", "倍付け"], ["DORO", "どろ（完封）"], ["TSURU", "あと10点「つる」の攻防"], ["HARIMA", "はりま王"], ["SANKYO", "3香"], ["RECV_UP", "受け上がり確定"], ["REACH_CUT", "リーチ止め"], ["KING_CUT", "王切り"], ["GOSHI", "五し"]];
  function vidPostText(recs, me, vv, vo, title) {   /* 見どころは実況の場面から（公開の事実だけ）・声を入れた動画だけクレジット */
    const tys = new Set(); recs.forEach(r => { try { const sc = vidCmScript(r, me, vv); [sc.intro, sc.end, ...sc.mv].forEach(c => { if (c) tys.add(c.ty); }); } catch { /* 読めない記録は見どころなし */ } });
    const hl = VPOST_HL.filter(x => tys.has(x[0])).slice(0, 2).map(x => x[1]);
    return "【ごいた 対局ハイライト】" + title + (hl.length ? "｜" + hl.join("・") : "") + (vo ? " " + VVO.CREDIT : "") + " #ごいた";
  }
  let _vidVisMem = null;
  function showVideoModal(recs, pre, cp) {   /* v249.33 AC: cp＝本譜と別案の比べ（vidCmpOf） */   /* v249.25 SD: pre＝観戦の「動画を保存」から来た時の設定の写し */
    recs = (recs || []).filter(vidRecOk);
    if (!recs.length) { toast("動画にできる局がありません"); return; }
    const one = recs.length === 1 ? recs[0] : null, me = app.humanSeat || "S", vmCam = pre && pre.style === "3d" && pre.cam === "top" ? "top" : "wide", vmNoAuto = !!(pre && pre.auto === false);
    const resOf = r => r.result ? (r.result.draw ? "（流局）" : "（" + (seatDispFor(me, r.result.winner) || "") + " " + r.result.pts + "点）") : "";
    const desc = "能登・宇出津の伝承遊戯「ごいた」 " + (one ? "第" + (one.gameNo || 1) + "局" + resOf(one) : recs.length + "局") + "の動画";
    const url = one ? shareUrl(one, one.moves.length - 1) : "";
    const ok = vidSupported();
    const mb = modal(
      '<h3 class="serif">対局の動画を作る</h3>' +
      '<canvas id="vm-cv" role="img" aria-label="作っている動画の画面" style="display:none;width:100%;height:auto;border:1px solid var(--line);border-radius:8px;margin:6px 0"></canvas>' +
      vidTagVideo(true) +
      '<label class="toggle" id="vm-sayrow" style="display:none"><input type="checkbox" id="vm-say"><span>この画面で再生する時に、実況を端末の声で読む（声は動画ファイルには入りません）</span></label>' +   /* v249.7 VO */
      '<p class="note" id="vm-saynote" role="status" aria-live="polite" style="display:none"></p>' +   /* v249.8 VP: 読み上げの手がかり */
      '<label id="vm-sayvrow" style="display:none;margin:0 0 6px">読む声 <select id="vm-sayvoice"></select></label>' +   /* v249.9 VQ: 聞こえない時は声を替えて試す */
      '<img id="vm-img" alt="できた GIF" style="display:none;width:100%;border:1px solid var(--line);border-radius:8px;margin:6px 0">' +
      '<div id="vm-opt">' +
        '<p class="note">' + (cp ? "本譜と別案" : one ? "この局" : "この試合の " + recs.length + " 局") + 'を、配られた所から 1 手ずつ進む動画か GIF にします。できた物はこの端末の中だけに在り、「共有」か「保存」を押すまで外へは出ません。' + (ok ? "" : "このブラウザには録画の機能が無いため、GIF だけ作れます。") + '</p>' +
        '<div id="vm-pre" role="group" aria-label="用途で選ぶ" style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:4px 0 2px">' + VPRE.map(p => '<button type="button" class="btn small" data-vp="' + p.k + '" aria-pressed="false" style="min-height:44px;width:100%;margin:0">' + p.nm + '</button>').join("") + '</div>' +   /* v249.27 PS */
        '<p class="note" id="vm-prenote" style="margin:2px 0 4px">用途を選ぶと、下の設定をまとめて合わせます。前に作った時の設定は、この端末に覚えます。</p>' +
        '<details id="vm-more" open><summary class="note" style="cursor:pointer;padding:12px 0;font-weight:700">細かく調整</summary>' +
        '<label class="note" style="display:block;margin:6px 0">形<select id="vm-kind" style="display:block;width:100%;max-width:100%;margin-top:4px">' + (ok ? '<option value="video">動画（音つき・作るのに少し待つ）</option>' : "") + '<option value="gif">GIF（音なし・すぐできる）</option></select></label>' +
        (one ? '<label class="note" id="vm-rangerow" style="display:block;margin:6px 0">範囲<select id="vm-range" style="display:block;width:100%;max-width:100%;margin-top:4px"><option value="all" selected>局の全部</option><option value="late">終盤だけ（手駒 4 枚以下から）</option><option value="hot">勝負所だけ（最初のリーチから）</option>' + (pre && pre.here > 0 ? '<option value="here">止めた所から（第 ' + (pre.here + 1) + ' 手から）</option>' : "") + '</select></label>' : "") +   /* v249.29 SC */
        '<label class="toggle" id="vm-hudrow"><input type="checkbox" id="vm-hud"><span>残りの駒の数とリーチの光を重ねる（その動画で見えている駒だけで数える）</span></label>' +   /* v249.32 HD */
        (one ? '<label class="toggle" id="vm-quizrow"><input type="checkbox" id="vm-quiz"><span>思考問題にする（止める手の前で 3 秒数え、全員の駒を公開して答えを見せる）</span></label>' +
          '<label class="note" id="vm-qatrow" style="display:none;margin:6px 0">止める手<select id="vm-qat" style="display:block;width:100%;max-width:100%;margin-top:4px;min-height:44px"></select></label>' : "") +   /* v249.31 QZ */
        '<label class="toggle" id="vm-cardrow"><input type="checkbox" id="vm-card" checked><span>先頭にタイトルカードを入れる（約 0.9 秒・局と見どころと点）</span></label>' +   /* v249.29 TC */
        '<label class="note" style="display:block;margin:6px 0">駒の公開範囲<select id="vm-view" style="display:block;width:100%;max-width:100%;margin-top:4px"><option value="open">全員公開（4 人の手駒と伏せ駒が見える）</option><option value="me">自分のみ（ほかの 3 人の手駒と伏せ駒は伏せる）</option><option value="none">全員隠す（誰の手駒と伏せ駒も見せない）</option><option value="custom">個別設定</option></select></label>' +
        '<div id="vm-vis" class="note" role="group" aria-label="席ごとの手駒と伏せ駒の公開" style="display:grid;grid-template-columns:auto auto auto;gap:2px 14px;margin:0 0 6px;align-items:center;justify-content:start;accent-color:var(--kin)"><span></span><span>手駒</span><span>伏せ駒</span>' +
          ["S", "E", "N", "W"].map(s => { const nm = seatDispFor(me, s); return '<span>' + nm + '</span><label><input type="checkbox" data-vh="' + s + '" aria-label="' + nm + 'の手駒を公開" checked> 公開</label><label><input type="checkbox" data-vb="' + s + '" aria-label="' + nm + 'の伏せ駒を公開" checked> 公開</label>'; }).join("") + '</div>' +
        '<label class="toggle"><input type="checkbox" id="vm-endrev"><span>上がり・流局のあとに全員の駒を公開する</span></label>' +
        '<label class="toggle" id="vm-caprow"><input type="checkbox" id="vm-cap" checked><span>棋譜の // の字幕を入れる（手駒や先の展開が書かれている事があります）</span></label>' +
        '<label class="note" style="display:block;margin:6px 0">説明<select id="vm-mode" style="display:block;width:100%;max-width:100%;margin-top:4px"><option value="note" selected>解説（かかり応え・王切りの説明も出す）</option><option value="cm">実況と解説（2 人の掛け合いを字幕で・読む間だけ長くなります）</option><option value="game">対局（手と結果だけ）</option></select></label>' +
        '<label class="note" id="vm-densrow" style="display:none;margin:6px 0">実況の量<select id="vm-dens" style="display:block;width:100%;max-width:100%;margin-top:4px"><option value="cine">勝負所だけ（王切り・リーチ・上がりなど）</option><option value="std" selected>標準</option><option value="rule">ルール解説つき（初心者向け・多め）</option></select></label>' +   /* v249.28 DN */
        '<label class="toggle" id="vm-vorow" style="display:none"><input type="checkbox" id="vm-vo" checked><span>声を動画に入れる（実況はずんだもん・解説は四国めたん／VOICEVOX）</span></label>' +
        '<label class="note" id="vm-tcrow" style="display:none;margin:6px 0">実況キャラクター（立ち絵）<select id="vm-tc" style="display:block;width:100%;max-width:100%;margin-top:4px"><option value="off" selected>なし</option><option value="speaker">話者だけ（話す間だけ出る）</option><option value="both">2人とも（ずっと出る）</option></select><span class="note" id="vm-tcnote" style="display:block;margin-top:4px"></span></label>' +   /* v249.10 VV */
        '<label class="note" style="display:block;margin:6px 0">速さ<select id="vm-speed" style="display:block;width:100%;max-width:100%;margin-top:4px"><option value="slow">ゆっくり</option><option value="normal" selected>ふつう</option><option value="fast">速い</option></select></label>' +
        '<label class="note" id="vm-asprow" style="display:block;margin:6px 0">画面の形<select id="vm-asp" style="display:block;width:100%;max-width:100%;margin-top:4px"><option value="x" selected>X 向け（縦 9:10・900×1000）</option><option value="yoko">横長（16:9・1280×720）</option><option value="tate">縦長（9:16・720×1280・ショート動画）</option></select></label>' +
        '<label class="note" id="vm-stylerow" style="display:block;margin:6px 0">描き方<select id="vm-style" style="display:block;width:100%;max-width:100%;margin-top:4px"><option value="2d" selected>平面（2D）</option><option value="3d">立体（3D・作るのに数倍掛かります）</option></select></label>' +
        '<label class="note" id="vm-chrow" style="display:none;margin:6px 0">人物（立体のとき）<select id="vm-ch" style="display:block;width:100%;max-width:100%;margin-top:4px"><option value="1" selected>あり（AI のキャラクターが卓を囲んで駒を置く）</option><option value="0">なし（駒だけ・卓を大きく）</option></select></label>' +   /* v249.4 FG */
        '<label class="note" id="vm-fpsrow" style="display:block;margin:6px 0">なめらかさ<select id="vm-fps" style="display:block;width:100%;max-width:100%;margin-top:4px"><option value="30" selected>ふつう（1 秒 30 コマ）</option><option value="60">なめらか（1 秒 60 コマ・作るのに倍ほど掛かります）</option></select></label>' +   /* v247.23 VB */
        (ok ? '<label class="toggle" id="vm-sndrow"><input type="checkbox" id="vm-snd" checked><span>駒の音を入れる</span></label>' : "") +
        (ok ? '<div id="vm-mixrow" class="note" style="display:grid;grid-template-columns:auto 1fr auto;gap:4px 8px;align-items:center;margin:6px 0">' +   /* v249.28 MX: 声の間は駒の音を自動で下げます */
          '<label for="vm-vvol">実況の音量</label><input type="range" id="vm-vvol" min="0" max="150" step="10" value="100" style="min-height:44px"><span id="vm-vvolv" aria-hidden="true">100%</span>' +
          '<label for="vm-svol">駒の音の音量</label><input type="range" id="vm-svol" min="0" max="150" step="10" value="80" style="min-height:44px"><span id="vm-svolv" aria-hidden="true">80%</span></div>' : "") +
        '</details>' +   /* v249.27 PS */
        '<p class="note" id="vm-est"></p>' +
        '<div class="row" id="vm-xfix" style="display:none;flex-wrap:wrap;gap:8px">' + (one ? '<button class="btn small" id="vm-xlate" style="min-height:44px">終盤だけにする</button>' : "") + '<button class="btn small" id="vm-xcine" style="min-height:44px">実況を勝負所だけにする</button><button class="btn small" id="vm-xfast" style="min-height:44px">速さを「速い」にする</button></div>' +   /* v249.30 XF */
        '<details id="vm-pvbox"><summary class="note" style="cursor:pointer;min-height:44px;line-height:44px">1 コマの下見</summary><canvas id="vm-pv" role="img" aria-label="動画の 1 コマの下見" style="display:block;width:100%;max-width:480px;height:auto;margin:6px auto;border:1px solid var(--line)"></canvas>' +
          '<label class="note" for="vm-pvk" style="display:block">見る所: <span id="vm-pvt"></span></label><input type="range" id="vm-pvk" min="0" max="1" step="1" value="0" style="display:block;width:100%;min-height:44px"></details>' +   /* v249.30 PV */
        '<details id="vm-cuebox"><summary class="note" style="cursor:pointer;min-height:44px;line-height:44px">台本の下見（実況と解説の時）</summary><p class="note" id="vm-cuenote"></p><div id="vm-cues" style="max-height:40vh;overflow:auto"></div>' +
          (one ? '<div class="row" style="flex-wrap:wrap;gap:6px;margin-top:6px;align-items:center"><label class="note" for="vm-addk">字幕を足す手</label><select id="vm-addk" style="min-height:44px"></select><input type="text" id="vm-addt" maxlength="40" placeholder="字幕だけ（声は入りません・40 字まで）" aria-label="足す字幕" style="flex:1 1 12em;min-width:0;min-height:44px;box-sizing:border-box;background:var(--ink2);color:var(--kinari);border:1px solid var(--hair2);border-radius:8px;padding:7px 10px;font:inherit"><button class="btn small" id="vm-addgo" style="min-height:44px">足す</button></div>' : "") + '</details>' +   /* v249.30 CU */
      '</div>' +
      '<p class="note" id="vm-stat" role="status" aria-live="polite"></p>' +
      '<progress id="vm-bar" max="1" value="0" style="display:none;width:100%"></progress>' +
      '<div id="vm-share" style="display:none">' + vidShareHtml({one, recs, redo: true, post: true}) + '</div>' +
      '<div class="row"><button class="btn primary" id="vm-start">作る</button><button class="btn" id="vm-stop" style="display:none">やめる</button>' + vidBtnClose(false) + '</div>'
    );
    const q = sel => mb.querySelector(sel), show = (sel, on) => { const e = q(sel); if (e) e.style.display = on ? "" : "none"; };
    let timer = null, mr = null, stream = null, actx = null, wl = null, blobUrl = "", blob = null, fname = "", dead = false, busy = false, job = 0, mo = null, hidNow = false;   /* v247.29 V8: hidNow＝できた動画で駒を伏せたか */
    const stat = t => { const e = q("#vm-stat"); if (e) e.textContent = t; };
    const drop = () => { if (blobUrl) { try { URL.revokeObjectURL(blobUrl); } catch (e) {} blobUrl = ""; } blob = null; };
    const halt = () => {   /* 作るのを止めて片づける（できた物は残す） */
      busy = false; job++;   /* job: 走っている GIF 作りに「もう要らない」と伝える番号 */
      if (timer) { clearInterval(timer); timer = null; }
      try { if (mr && mr.state !== "inactive") { mr.ondataavailable = null; mr.onstop = null; mr.onerror = null; mr.stop(); } } catch (e) {} mr = null;
      try { if (stream) stream.getTracks().forEach(t => t.stop()); } catch (e) {} stream = null;
      try { if (actx) actx.close(); } catch (e) {} actx = null;
      try { if (wl) wl.release(); } catch (e) {} wl = null;
    };
    const cleanup = () => { dead = true; halt(); sayStop(); { const b = /** @type {any} */ (mb.querySelector("#vm-say")); if (b && b.checked) vidSayPrime(false); } document.removeEventListener("visibilitychange", onVis); drop(); if (mo) { try { mo.disconnect(); } catch (e) {} mo = null; } };
    const backToOpt = msg => { halt(); show("#vm-cv", false); show("#vm-bar", false); show("#vm-stop", false); show("#vm-start", true); show("#vm-opt", true); stat(msg || ""); };
    const onVis = () => { if (document.hidden && (timer || busy)) backToOpt("画面を離れたので、作るのを止めました。もう一度「作る」を押してください。"); };
    document.addEventListener("visibilitychange", onVis);
    $ck._modalOnClose = cleanup;
    let sayCues = [];   /* v249.7 VO: できた動画の読み上げの時刻（実況と解説で作った動画だけ） */
    const sayStop = vidSayWire(mb.querySelector("#vm-video"), () => sayCues, () => { const b = /** @type {any} */ (mb.querySelector("#vm-say")); return !!(b && b.checked); });
    const sayNote = t => { const e = q("#vm-saynote"); if (e) e.textContent = t; show("#vm-saynote", !!t); };   /* v249.8 VP */
    const sayVoiceRow = () => {   /* v249.9 VQ: 声を選ぶ欄と、使っている声の名 */
      const vs = vidSayVoices(), m = vidSayMain(), sv = q("#vm-sayvoice"); if (!sv || !m) return;
      while (sv.firstChild) sv.removeChild(sv.firstChild); vs.forEach(v => { const op = document.createElement("option"); op.value = v.name; op.textContent = v.name + (v.default ? "（端末の既定）" : ""); if (v === m) op.selected = true; sv.appendChild(op); });
      show("#vm-sayvrow", true); sayNote("声: " + m.name + "。聞こえない時は、下の「読む声」で別の声を選ぶか、端末の消音（マナーモード）と音量を確かめてください。");
    };
    const sayRow = () => { const ok = sayCues.length > 0 && vidSayVoices().length > 0 && !!blobUrl && !/\.gif$/.test(fname); show("#vm-sayrow", ok); if (!ok) { sayNote(""); show("#vm-sayvrow", false); } else { const b = /** @type {any} */ (mb.querySelector("#vm-say")); if (b && b.checked) sayVoiceRow(); } };
    { const sb = /** @type {any} */ (mb.querySelector("#vm-say")); if (sb) sb.addEventListener("change", () => { if (sb.checked) { vidSayPrime(true); sayVoiceRow(); vidSayHello(sayNote); } else { sayStop(); vidSayPrime(false); show("#vm-sayvrow", false); sayNote(""); } }); }
    { const sv = q("#vm-sayvoice"); if (sv) sv.addEventListener("change", () => { vidSaySel = sv.value; vidSayPrime(true); sayStop(); sayVoiceRow(); vidSayHello(sayNote); }); }   /* v249.9 VQ: 選ぶとその声で一度読む */
    try { if (typeof speechSynthesis !== "undefined" && speechSynthesis.addEventListener) speechSynthesis.addEventListener("voiceschanged", () => { if (!dead) sayRow(); }); } catch { /* 声の口が無い端末 */ }   /* 声の一覧は後から届く事がある */
    { const anchor = q("#vm-close");   /* 「閉じる」を通らずに別の窓へ置き替わった時（modal() は前の窓の _modalOnClose を呼ばない）も片づける */
      try { mo = new MutationObserver(() => { if (!anchor.isConnected) cleanup(); }); mo.observe(mb, {childList: true}); } catch (e) { mo = null; } }
    q("#vm-close").onclick = closeModal;
    const inp = id => mb.getElementsByTagName("input").namedItem(id), boxes = () => [...q("#vm-vis").getElementsByTagName("input")], seatOf = x => x.getAttribute("data-vh") || x.getAttribute("data-vb");
    {   /* v247.28 V7: 公開範囲の決まった形と 8 つのチェック。伏せる所が在る時は // の字幕を既定で外す */
      const PRE = {open: () => true, me: s => s === me, none: () => false};
      const capAuto = () => { const c = inp("vm-cap"); if (c) c.checked = boxes().every(x => x.checked); };
      q("#vm-view").addEventListener("change", () => { const f = PRE[q("#vm-view").value]; if (f) boxes().forEach(x => { x.checked = f(seatOf(x)); }); capAuto(); });
      boxes().forEach(x => x.addEventListener("change", () => { const hit = Object.keys(PRE).find(k => boxes().every(y => y.checked === PRE[k](seatOf(y)))); q("#vm-view").value = hit || "custom"; capAuto(); }));
      if (_vidVisMem) { const m = _vidVisMem, f = PRE[m.view];   /* v247.29 V8: 前に作った時の公開範囲（決まった形は今の目線の席で作り直す） */
        q("#vm-view").value = m.view; boxes().forEach(x => { const s = seatOf(x); x.checked = f ? f(s) : x.hasAttribute("data-vh") ? !!m.v.h[s] : !!m.v.b[s]; });
        const e = inp("vm-endrev"), c = inp("vm-cap"); if (e) e.checked = !!m.v.end; if (c) c.checked = !!m.v.cap; q("#vm-mode").value = m.v.note === "cm" ? "cm" : m.v.note ? "note" : "game"; }
    }
    if (pre) {   /* v249.25 SD: 観戦の「動画を保存」から来た時は、押した時の設定の写しを入れ、何が入るかを先に出す（§14）。観戦の速さは写さない */
      const v = pre.vis; boxes().forEach(x => { const s = seatOf(x); x.checked = x.hasAttribute("data-vh") ? !!v.h[s] : !!v.b[s]; });
      { const b0 = boxes()[0]; if (b0) b0.dispatchEvent(new Event("change")); }
      const e = inp("vm-endrev"), c = inp("vm-cap"); if (e) e.checked = !!v.end; if (c) c.checked = !!v.cap; q("#vm-mode").value = v.note === "cm" ? "cm" : v.note ? "note" : "game";
      { const sy = q("#vm-style"); if (sy && !(pre.style === "3d" && !vid3dInit())) sy.value = pre.style === "3d" ? "3d" : "2d"; }
      { const ch = q("#vm-ch"); if (ch) ch.value = pre.ch === false ? "0" : "1"; }
      { const vb = inp("vm-vo"); if (vb) vb.checked = pre.voice === "pack"; }
      { const te = q("#vm-tc"); if (te) te.value = vidTcModeOf(pre.tc); }
      const fr = document.createElement("p"); fr.className = "note"; fr.id = "vm-from";
      fr.textContent = "観戦の設定を写しました: 第" + pre.gno + "局の全部・描き方 " + (pre.style === "3d" ? "立体" : "平面") + (pre.style === "3d" ? "・視点 " + (vmCam === "top" ? "盤面中心" : "斜め全景") + "・人物 " + (pre.ch === false ? "なし" : "あり") : "") + "・手駒 " + vidVisText(v, me) + "・終局後の公開 " + (v.end ? "あり" : "なし") + "・// の字幕 " + (v.cap ? "あり" : "なし")
        + "・解説 " + (v.note === "cm" ? "詳しく" : v.note ? "要点" : "なし") + "。" + (pre.rate !== 1 ? "観戦の速さ " + pre.rate + "× は動画には使いません（下の「速さ」で選びます）。" : "") + (pre.voice === "say" ? "端末の読み上げは動画に入りません。" : "")
        + "動画はできた時の設定のままで、あとで観戦の設定を変えても変わりません。";
      const op = q("#vm-opt"); if (op) op.insertBefore(fr, op.firstChild);
    }
    if (cp) { const p = document.createElement("p"); p.className = "note"; p.id = "vm-cmpnote"; p.textContent = cp.note; const op = q("#vm-opt"); if (op) op.insertBefore(p, op.firstChild); }   /* v249.33 AC */
    const visOf = () => { const v = {h: {}, b: {}, end: !!(inp("vm-endrev") || {}).checked, cap: !!(inp("vm-cap") || {}).checked, note: q("#vm-mode").value === "cm" ? "cm" : q("#vm-mode").value !== "game"}, bx = boxes();   /* v249.6 CM */
      G.SEATS.forEach(s => { const h = bx.find(x => x.getAttribute("data-vh") === s), b = bx.find(x => x.getAttribute("data-vb") === s); v.h[s] = !h || h.checked; v.b[s] = !b || b.checked; }); return v; };
    const isGif = () => q("#vm-kind").value === "gif";
    const chOn = () => !!(q("#vm-ch") && q("#vm-ch").value === "1"), chRow = () => show("#vm-chrow", !isGif() && !!q("#vm-style") && q("#vm-style").value === "3d");   /* v249.4 FG: 人形の入切は立体の動画だけ */
    const voOk = () => !isGif() && q("#vm-mode").value === "cm" && !!VVO.hd && !(mp4ok && !mp4ok.a);   /* v249.10 VV: 声を入れられる時（AAC を作れない MP4 は段 A のまま） */
    const voOn = () => voOk() && !!(inp("vm-vo") || {}).checked;
    const pvTcM = {key: "", T: null, busy: ""};
    const tcMode = () => { const e = q("#vm-tc"); return e && !e.disabled ? vidTcModeOf(e.value) : "off"; };
    const tcNote = () => { const e = q("#vm-tc"), n = q("#vm-tcnote"); if (!e || !n) return; const three = !!q("#vm-style") && q("#vm-style").value === "3d", vol = mixOf().v > 0, on = three && voOn() && !VTC.bad && vol; e.disabled = !on;
      n.textContent = VTC.bad ? "立ち絵の絵を読めなかったので、出せません。" : !three ? "描き方が「立体（3D）」の時だけ出せます。" : !voOn() ? "声を動画に入れる時だけ出せます。" : !vol ? "実況の音量が 0 なので、立ち絵は出しません（選んだ設定は残ります）。" : vidTcModeOf(e.value) === "off" ? "" : "画面の下を立ち絵の帯に使うので、盤面は少し小さくなります。動画に「" + VTC.CREDIT + "」と出ます。"; };
    const tcPrep = (plan, style) => tcMode() === "off" || style !== "3d" ? Promise.resolve(null) : vidTcLoad().then(ok => (ok ? vidTcPrepare(plan) : null));
    const pvTc = plan => { if (tcMode() === "off") return null; const k = vidTcKey(plan); if (pvTcM.key === k) return pvTcM.T; if (pvTcM.busy === k) return null; pvTcM.busy = k;
      vidVoPrep(plan).then(() => vidTcLoad()).then(ok => { if (pvTcM.busy !== k) return; pvTcM.key = k; pvTcM.T = ok ? vidTcPrepare(plan) : null; pvTcM.busy = ""; if (!dead) vmPvSoon(); }, () => { if (pvTcM.busy !== k) return; pvTcM.key = k; pvTcM.T = null; pvTcM.busy = ""; });
      return null; };
    const mixOf = () => { const r1 = q("#vm-vvol"), r2 = q("#vm-svol"); return {v: r1 ? Math.max(0, Math.min(1.5, +r1.value / 100)) : 1, s: r2 ? Math.max(0, Math.min(1.5, +r2.value / 100)) : 0.8}; };   /* v249.28 MX */
    const vmFrom = () => { const r = q("#vm-range"); return one && r ? vidFromOf(one, r.value, pre && pre.here) : 0; };   /* v249.29 SC */
    const vmQuiz = () => { const c = inp("vm-quiz"), a = q("#vm-qat"); if (!one || isGif() || !c || !c.checked || !a) return null; const k = (+a.value | 0) - 1; return k > vmFrom() ? vidQuizOf(one, me, k, visOf()) : null; };   /* v249.31 QZ */
    const vmCue = {off: new Set(), add: {}};   /* v249.30 CU: 切った行と足した字幕（この窓の間だけ） */
    let vmCard = null, vmLast = null;   /* v249.29 TC: 作った時のカードと見せ方（サムネイル用） */
    const cmOf = v => (v.note === "cm" ? {me, vv: v, vo: voOn(), dn: (q("#vm-dens") || {}).value || "std", cu: vmCue} : null);   /* v249.28 DN */   /* v249.6 CM: 実況の時は読む間を入れた長さ */
    const est = () => { const sec = Math.round(vidPlan(recs, q("#vm-speed").value, cmOf(visOf()), vmFrom(), vmQuiz(), cp).total / 1000); show("#vm-sndrow", !isGif());
      if (!isGif() && mp4ok && !mp4ok.a) show("#vm-sndrow", false);
      { const ov = q('#vm-kind option[value="video"]'); if (ov) ov.textContent = mp4ok && !mp4ok.a ? "動画（この環境では音なし・作るのに少し待つ）" : "動画（音つき・作るのに少し待つ）"; }   /* v247.29 V8 */   /* v243.2 MP4: AAC の音を作れないブラウザ（Linux・Firefox など）は、音なしの MP4 にする */
      q("#vm-est").textContent = "長さの目安: 約 " + sec + " 秒（" + (isGif() ? "すぐできます" : mp4ok ? "作るのに少し待ちます。その間はこの画面のままにしてください" + (mp4ok.a ? "" : "。このブラウザでは駒の音は入りません") : "作るのにも同じだけ掛かります。その間はこの画面のままにしてください") + "）" + (sec * 1000 > VID.X_MAX ? " X は Premium でない場合 2:20 までなので、この長さは X に上げられません（速さを「速い」にするか、1 局ずつ作ってください）。" : "") + (q("#vm-mode").value === "cm" && !isGif() ? (VVO.hd ? "" : VVO.bad ? " 声のデータを読み込めなかったので、声は入りません（字幕だけです）。" : " 声のデータを読み込んでいます（約 7 MB・初めの 1 回だけ）…") : "");
      show("#vm-vorow", voOk()); show("#vm-tcrow", voOk()); tcNote();
      vmPvSoon();   /* v249.30 PV */   /* v249.10 VV: 実況と解説を選んだら声のパックを読む */
      if (q("#vm-mode").value === "cm" && !isGif() && !VVO.hd && !VVO.p && !VVO.bad) { if (/^https?:$/.test(location.protocol)) vidVoLoad().then(() => { if (!dead) est(); }, () => { if (!dead) est(); }); else { VVO.bad = true; est(); } } };   /* v243.5 LN */
    { const vb = inp("vm-vo"); if (vb) vb.addEventListener("change", est); }
    { const te = q("#vm-tc"), sy = q("#vm-style"), vv = q("#vm-vvol"); if (te) te.addEventListener("change", () => { tcNote(); vmPvSoon(); }); if (sy) sy.addEventListener("change", tcNote); if (vv) vv.addEventListener("input", () => { tcNote(); vmPvSoon(); }); }   /* v249.10 VV */
    q("#vm-speed").onchange = est; q("#vm-mode").addEventListener("change", est); q("#vm-vis").addEventListener("change", est); q("#vm-view").addEventListener("change", est); q("#vm-kind").onchange = () => { est(); show("#vm-asprow", !isGif()); show("#vm-fpsrow", !isGif()); show("#vm-stylerow", !isGif()); show("#vm-mixrow", !isGif()); chRow(); };
    { const dnRow = () => show("#vm-densrow", q("#vm-mode").value === "cm"); q("#vm-mode").addEventListener("change", dnRow); dnRow(); const dn = q("#vm-dens"); if (dn) dn.addEventListener("change", est); }   /* v249.28 DN */
    let vmPvT = 0, pvK2 = null;   /* v249.30 PV: 下見はまとめて 1 度（設定を続けて変えた時） */
    function vmPvSoon() { if (vmPvT) clearTimeout(vmPvT); vmPvT = setTimeout(() => { vmPvT = 0; if (dead) return; try { xfixPaint(); cuePaint(); pvPaint(); } catch (e) { stat("下見を描けませんでした（" + ((e && e.message) || e) + "）。作る事はできます。"); } }, 60); }
    const pvPlan = () => vidPlan(recs, q("#vm-speed").value, cmOf(visOf()), vmFrom(), vmQuiz(), cp);
    const mmss = ms => Math.floor(ms / 60000) + ":" + String(Math.floor(ms / 1000) % 60).padStart(2, "0");
    const xfixPaint = () => { const over = !isGif() && pvPlan().total > VID.X_MAX, cmOn = q("#vm-mode").value === "cm", rg = q("#vm-range");
      show("#vm-xfix", over); show("#vm-xlate", over && !!rg && rg.value === "all"); show("#vm-xcine", over && cmOn && (q("#vm-dens") || {}).value !== "cine"); show("#vm-xfast", over && q("#vm-speed").value !== "fast"); };
    const pvPaint = () => { const bx = q("#vm-pvbox"), cv = q("#vm-pv"), sl = q("#vm-pvk"); if (!bx || !cv || !sl || !bx.open) return;
      const v = visOf(), plan = pvPlan(), sg = plan.seg; sl.max = String(sg.length - 1); const i = Math.max(0, Math.min(sg.length - 1, +sl.value || 0)), s = sg[i], tcP = !isGif() && voOn() && tcMode() !== "off" && !!s.vo && !(s.q || s.hdr || s.sum), tt = tcP ? Math.min(s.t1 - 1, s.t0 + s.vo.a0 + Math.min(400, (s.vo.ms || 0) / 2)) : s.t1 - 1;
      const lay = vidLayout(isGif() ? "x" : (q("#vm-asp") || {}).value || "x"); if (cv.width !== lay.w || cv.height !== lay.h || !pvK2) { cv.width = lay.w; cv.height = lay.h; pvK2 = vid2dKeep(lay.w, lay.h); }
      const ctx = cv.getContext("2d"), C = vidColors(), three = !isGif() && !!q("#vm-style") && q("#vm-style").value === "3d" && vid3dInit(); let how = three ? "立体" : "平面";
      if (three) { try { vid3dPaint(ctx, C, lay, recs, s, {me, redact: v, ch: chOn(), cam: vmCam, noAuto: vmNoAuto}, tt - s.t0, s.base || s.t1 - s.t0, Math.min(1, tt / plan.total)); } catch { how = "平面（立体で描けなかった）"; pvK2.si = -1; vid2dTick(ctx, C, lay, recs, s, {me, redact: v}, pvK2, i, tt, plan.total); } }
      else { pvK2.si = -1; vid2dTick(ctx, C, lay, recs, s, {me, redact: v}, pvK2, i, tt, plan.total); }
      if (hudOn()) vidHud(ctx, lay.w, lay.h, C, recs[s.ri], s, {me, redact: v}, tcP ? tt - s.t0 : 0);   /* v249.32 HD */
      if (s.q || s.ans || s.hdr || s.sum || s.ai) vidQuizDraw(ctx, lay.w, lay.h, C, s, s.q ? VQUIZ.LEAD + 200 : 0);   /* v249.31 QZ: 下見は「3」の所 */
      const card = !isGif() && i === 0 && !!(inp("vm-card") || {}).checked; if (card) vidCard(ctx, lay.w, lay.h, C, vidCardOf(recs, me, vidVis(v), vmFrom()), 0);
      if (!isGif() && voOn()) { vidTcCompose(ctx, lay.w, lay.h, C, three && how === "立体" ? pvTc(plan) : null, tt, s, tcMode(), card); if (three && pvTcM.busy) how += "・立ち絵を準備中"; else if (tcP) how += "・声の出ている所"; }
      const r = recs[s.ri], wh = s.kind === "intro" ? (s.from ? "第" + s.from + "手のあと" : "配られた所") + (card ? "（タイトルカード）" : "") : s.kind === "end" ? "結果" : s.q ? "第" + (s.q.k + 1) + "手の問い（3 秒数える）" : "第" + s.upto + "手";
      const t = q("#vm-pvt"); if (t) t.textContent = (recs.length > 1 ? "第" + (r.gameNo || 1) + "局の" : "") + wh + "・" + mmss(s.t0) + "／" + mmss(plan.total) + "・" + how; };
    const cueLab = (ri, kind, upto) => (recs.length > 1 ? "第" + (recs[ri].gameNo || 1) + "局 " : "") + (kind === "intro" ? "始め" : kind === "end" ? "結果" : "第" + upto + "手");
    const cuePaint = () => { const box = q("#vm-cues"), cb = q("#vm-cuebox"), cmOn = q("#vm-mode").value === "cm"; show("#vm-cuebox", cmOn); if (!box || !cb || !cmOn) return;
      const ak = q("#vm-addk"); if (ak && one && ak.options.length !== vidMoveCount(one)) { while (ak.firstChild) ak.removeChild(ak.firstChild); for (let i = 1; i <= vidMoveCount(one); i++) { const op = document.createElement("option"); op.value = String(i); op.textContent = "第" + i + "手"; ak.appendChild(op); } }
      if (!cb.open) return;
      const v = visOf(), cm = cmOf(v), plan = pvPlan(); box.textContent = ""; let nOn = 0, nOff = 0, nU = 0;
      plan.seg.forEach(s => { const sc = vidCmScript(recs[s.ri], me, vidVis(v), cm.dn), raw = s.kind === "intro" ? (s.from ? null : sc.intro) : s.kind === "end" ? sc.end : sc.mv[s.upto - 1], k = vidCueKey(s.ri, s.kind, s.upto), u = s.kind === "move" ? vmCue.add[k] : "";
        if (!raw && !u) return;
        const row = document.createElement("label"), ck = document.createElement("input"), sp = document.createElement("span"); row.className = "toggle vm-cue"; row.style.alignItems = "flex-start"; ck.type = "checkbox"; ck.setAttribute("data-ck", k);
        if (u) { ck.setAttribute("data-u", "1"); ck.checked = true; nU++; sp.textContent = cueLab(s.ri, s.kind, s.upto) + "・" + mmss(s.t0) + "　あなたの字幕（声なし）: " + u; }
        else { ck.checked = !vmCue.off.has(k); if (ck.checked) nOn++; else nOff++; sp.textContent = cueLab(s.ri, s.kind, s.upto) + "・" + mmss(s.t0) + "　実況: " + (raw.a || "") + (raw.b ? "　解説: " + raw.b : ""); if (!ck.checked) sp.style.textDecoration = "line-through"; }
        row.appendChild(ck); row.appendChild(sp); box.appendChild(row); });
      const n = q("#vm-cuenote"); if (n) n.textContent = "読む行 " + nOn + "・切った行 " + nOff + "・足した字幕 " + nU + "。チェックを外すと、その行は声も字幕も入りません。足した字幕は声を入れずに字幕だけ出し、その手の実況と入れ替わります。"; };
    { const box = q("#vm-cues"); if (box) box.addEventListener("change", e => { const x = /** @type {any} */ (e.target), k = x && x.getAttribute ? x.getAttribute("data-ck") : null; if (!k) return;
        if (x.hasAttribute("data-u")) { if (!x.checked) delete vmCue.add[k]; } else if (x.checked) vmCue.off.delete(k); else vmCue.off.add(k); est(); }); }
    { const ag = q("#vm-addgo"); if (ag) ag.onclick = () => { const k = q("#vm-addk"), t = q("#vm-addt"); const s = t ? String(t.value || "").trim().slice(0, VCUE.MAX) : ""; if (!k || !s) { stat("足す字幕を書いてください。"); return; } vmCue.add["0:" + k.value] = s; t.value = ""; est(); stat("第" + k.value + "手に字幕を足しました（声は入りません）。"); }; }
    ["#vm-pvbox", "#vm-cuebox"].forEach(id => { const d = q(id); if (d) d.addEventListener("toggle", () => { if (d.open) vmPvSoon(); }); });
    { const sl = q("#vm-pvk"); if (sl) sl.addEventListener("input", () => vmPvSoon()); }
    ["#vm-asp", "#vm-style", "#vm-ch", "#vm-card", "#vm-vo"].forEach(id => { const e = q(id); if (e) e.addEventListener("change", () => vmPvSoon()); });
    { const xs = (id, f) => { const b = q(id); if (b) b.onclick = f; }, setv = (id, v) => { const e = q(id); if (!e) return; e.value = v; e.dispatchEvent(new Event("change", {bubbles: true})); };   /* v249.30 XF: X の上限（2:20）を越える時のひと押し */
      xs("#vm-xlate", () => setv("#vm-range", "late")); xs("#vm-xcine", () => setv("#vm-dens", "cine")); xs("#vm-xfast", () => setv("#vm-speed", "fast")); }
    { const qa = q("#vm-qat"), qc = inp("vm-quiz");   /* v249.31 QZ: 止める手の一覧（第 2 手〜最後の手。席だけ書く） */
      if (qa && one) { const n = vidMoveCount(one), d = vidQuizAt(one, me, pre && pre.here);
        for (let i = 2; i <= n; i++) { const op = document.createElement("option"); op.value = String(i); op.textContent = "第" + i + "手の前（" + (one.moves[i - 1].seat === me ? "あなた" : seatDispFor(me, one.moves[i - 1].seat)) + "の番）" + (i === d ? "・おすすめ" : ""); if (i === d) op.selected = true; qa.appendChild(op); } }
      const qr = () => { const on = !!one && !isGif(); show("#vm-quizrow", on); show("#vm-qatrow", on && !!(qc && qc.checked)); }; qr();
      if (qc) qc.addEventListener("change", () => { qr(); est(); }); if (qa) qa.addEventListener("change", est); q("#vm-kind").addEventListener("change", qr); }
    { const rg = q("#vm-range"); if (rg) rg.addEventListener("change", () => { est(); const k = vmFrom(); const e = q("#vm-est"); if (e && rg.value !== "all") e.textContent = (k ? "第 " + (k + 1) + " 手から作ります。" : "この局には当たる所が無いので、局の全部で作ります。") + e.textContent; }); }   /* v249.29 SC */
    const hudOn = () => !isGif() && !!(inp("vm-hud") || {}).checked;   /* v249.32 HD */
    { const hr = () => show("#vm-hudrow", !isGif()); q("#vm-kind").addEventListener("change", hr); hr(); const hb = inp("vm-hud"); if (hb) hb.addEventListener("change", () => vmPvSoon()); }
    { const ck = q("#vm-card"), cr = () => show("#vm-cardrow", !isGif()); q("#vm-kind").addEventListener("change", cr); cr(); void ck; }   /* v249.29 TC: GIF には入れない */
    { const tb = q("#vm-thumb"); if (tb) tb.onclick = () => { if (!vmLast) return; vidThumb(recs, me, vmLast, fn => { const t = "サムネイルを保存しました: " + fn + "（ブラウザのダウンロードの置き場）"; toast("サムネイルを保存しました"); const d = q("#vm-done"); if (d) d.textContent = t; }); }; }   /* v249.29 TC */
    { const pv = (id, o) => { const r = q("#" + id), t = q("#" + o); const f = () => { if (r && t) t.textContent = r.value + "%"; }; if (r) r.addEventListener("input", f); f(); }; pv("vm-vvol", "vm-vvolv"); pv("vm-svol", "vm-svolv"); }   /* v249.28 MX */   /* v247.23 VB: GIF は今の形・30 コマのまま */
    let mp4ok = null, cfgP = (ok ? vidMp4Cfg(true, Math.round(VID.W * VID.SC), Math.round(VID.H * VID.SC)) : Promise.resolve(null)).catch(() => null); vidKirikoReady();   /* v243.2 MP4: 普通の MP4 を作れるか、先に聞いておく */
    { const o3 = q('#vm-style option[value="3d"]'); if (o3 && !vid3dInit()) { o3.disabled = true; o3.textContent = "立体（3D・この端末では使えません）"; } }
    if (vid3dInit()) vid3dChLoad();   /* v249.4 FG: 人形の顔の絵を先に作っておく */
    { const sy = q("#vm-style"); if (sy) sy.addEventListener("change", chRow); chRow(); }
    let vpCur = null, vpBusy = false, postTxt = "";   /* v249.27 PS: 今のプリセット・まとめて合わせている間・投稿文 */
    const vpSet = (sel, v) => { const e = q(sel); if (!e || v == null) return; if (e.tagName === "SELECT") { const op = [...e.options].find(o => o.value === String(v) && !o.disabled); if (op) e.value = op.value; } else e.checked = !!v; };
    const vpNote = t => { const e = q("#vm-prenote"); if (e) e.textContent = t; };
    const vpMark = () => mb.querySelectorAll("[data-vp]").forEach(b => { const on = b.getAttribute("data-vp") === vpCur; b.setAttribute("aria-pressed", on ? "true" : "false"); b.classList.toggle("primary", on); });
    const vpApply = s => { vpBusy = true;
      try { vpSet("#vm-kind", s.kind); vpSet("#vm-style", s.style === "3d" && !vid3dInit() ? "2d" : s.style); vpSet("#vm-asp", s.asp); vpSet("#vm-fps", s.fps); vpSet("#vm-mode", s.mode); vpSet("#vm-speed", s.speed); vpSet("#vm-ch", s.ch); vpSet("#vm-dens", s.dens); { const r1 = q("#vm-vvol"), r2 = q("#vm-svol"); if (r1 && s.vvol != null) { r1.value = String(s.vvol); r1.dispatchEvent(new Event("input")); } if (r2 && s.svol != null) { r2.value = String(s.svol); r2.dispatchEvent(new Event("input")); } }
        if (s.view === "custom" && s.h && s.b) { boxes().forEach(x => { const st = seatOf(x); x.checked = x.hasAttribute("data-vh") ? !!s.h[st] : !!s.b[st]; }); const b0 = boxes()[0]; if (b0) b0.dispatchEvent(new Event("change")); }
        else if (s.view && s.view !== "custom") { const vw = q("#vm-view"); vw.value = s.view; vw.dispatchEvent(new Event("change")); }
        vpSet("#vm-hud", s.hud); vpSet("#vm-quiz", !!s.quiz); { const qc = inp("vm-quiz"); if (qc) qc.dispatchEvent(new Event("change")); } vpSet("#vm-endrev", s.end); vpSet("#vm-cap", s.cap); vpSet("#vm-vo", s.vo); vpSet("#vm-snd", s.snd); if (s.tc != null) vpSet("#vm-tc", vidTcModeOf(s.tc));
        q("#vm-kind").onchange(); } finally { vpBusy = false; } };
    mb.querySelectorAll("[data-vp]").forEach(b => b.addEventListener("click", () => { const p = VPRE.find(x => x.k === b.getAttribute("data-vp")); if (!p) return; vpCur = p.k; vpApply(p.s); vpMark(); vpNote(p.nm + ": " + p.d + "。変えたい所は「細かく調整」で直せます。"); }));
    { const mo2 = q("#vm-more"); if (mo2) mo2.addEventListener("change", () => { if (!vpBusy && vpCur) { vpCur = null; vpMark(); vpNote("設定を手で変えました（用途の選びは外れます）。"); } }); }
    if (!pre) { const o = vpRead(); if (o) { vpApply(o); vpCur = VPRE.some(p => p.k === o.p) ? o.p : null; vpMark(); if (vpCur) { const d = q("#vm-more"); if (d) d.open = false; const p = VPRE.find(x => x.k === vpCur); vpNote("前と同じ「" + p.nm + "」: " + p.d + "。"); } else vpNote("前に作った時の設定を入れました。"); } }   /* 観戦から来た時は観戦の写しが勝つ */   /* v247.24 V3: WebGL2 が無い端末 */
    est(); cfgP.then(c => { mp4ok = c; if (!dead) est(); });
    const refreshOs = vidShareWire(q, {get: () => ({blob, url: blobUrl, fname}), hid: () => hidNow, one, recs, desc, url, lineShareText: "能登・宇出津の伝承遊戯「ごいた」" + (one ? " 第" + (one.gameNo || 1) + "局" + resOf(one) + "（URLから1手ずつ見られます）" : "")});
    const done = (bl, type, note) => {
      halt(); if (dead) return;
      if (!bl || bl.size < 1000) { backToOpt("作れませんでした（中身が空でした）。局面の画像・URL・QRコードは「この局を共有」から渡せます。"); return; }
      drop(); blob = bl; blobUrl = URL.createObjectURL(bl);
      const ext = /gif/.test(type) ? "gif" : /mp4/.test(type) ? "mp4" : "webm";
      fname = "goita_" + (one ? "g" + (one.gameNo || 1) : "match") + "_" + vidStamp() + "." + ext;
      show("#vm-cv", false); show("#vm-bar", false); show("#vm-stop", false); show("#vm-start", false);
      if (ext === "gif") { q("#vm-img").src = blobUrl; show("#vm-img", true); }
      else { const v = q("#vm-video"); v.onerror = () => stat("できた動画を、この画面では再生できませんでした。保存や共有は試せます。"); v.src = blobUrl; show("#vm-video", true); }
      show("#vm-share", true); refreshOs(); sayRow();
      { const pt = q("#vm-post"); if (pt) pt.value = postTxt; }   /* v249.27 PS */
      stat("できました（" + ext.toUpperCase().replace("WEBM", "WebM") + "・" + (bl.size / 1048576).toFixed(1) + " MB）。" + (note || "") + "下のボタンで渡せます。");
    };
    const start = () => {
      halt(); drop();
      const redact = visOf(), plan = vidPlan(recs, q("#vm-speed").value, cmOf(redact), vmFrom(), vmQuiz(), cp), C = vidColors(), vo = !isGif() && plan.seg.some(s => !!s.vo);   /* v249.10 VV */ sayStop(); show("#vm-sayrow", false); show("#vm-sayvrow", false); sayNote(""); sayCues = !isGif() && redact.note === "cm" && !vo ? vidSayCues(recs, plan) : []; hidNow = !vidVisAll(redact) || !!vmQuiz(); _vidVisMem = {view: q("#vm-view").value, v: redact};
      vmCard = !isGif() && !!(inp("vm-card") || {}).checked ? (cp ? {l1: "第" + (recs[0].gameNo || 1) + "局・実戦と別案", l2: cp.h1.l2, l3: ""} : vmQuiz() ? {l1: "第" + (one.gameNo || 1) + "局・思考問題", l2: "第" + (vmQuiz().k + 1) + "手、どう打つ？", l3: ""} : vidCardOf(recs, me, vidVis(redact), vmFrom())) : null;   /* v249.31 QZ: 問いの時は見どころ（答えの手掛かり）を出さない */ vmLast = {redact, from: vmFrom(), cp, card: vmCard, asp: isGif() ? "x" : (q("#vm-asp") || {}).value || "x"};   /* v249.29 TC */
      { const sv = s => { const e = q(s); return e ? (e.type === "checkbox" ? !!e.checked : e.value) : null; };   /* v249.27 PS: 作る時の設定を覚える（棋譜・名前は入れない） */
        vpWrite({v: 1, p: vpCur, kind: sv("#vm-kind"), style: sv("#vm-style"), asp: sv("#vm-asp"), fps: sv("#vm-fps"), mode: sv("#vm-mode"), speed: sv("#vm-speed"), ch: sv("#vm-ch"), view: q("#vm-view").value, h: redact.h, b: redact.b, end: redact.end, cap: redact.cap, vo: sv("#vm-vo"), snd: sv("#vm-snd"), dens: sv("#vm-dens"), vvol: +sv("#vm-vvol"), svol: +sv("#vm-svol"), quiz: sv("#vm-quiz"), hud: sv("#vm-hud"), tc: vidTcModeOf(sv("#vm-tc"))});
        postTxt = cp ? "【ごいた 実戦と別案】第" + (recs[0].gameNo || 1) + "局 " + cp.h1.l2 + (vo ? " " + VVO.CREDIT : "") + " #ごいた" : vmQuiz() ? "【ごいた 思考問題】第" + (one.gameNo || 1) + "局 第" + (vmQuiz().k + 1) + "手、あなたならどう打つ？" + (vo ? " " + VVO.CREDIT : "") + " #ごいた" : vidPostText(recs, me, vidVis(redact), vo, one ? "第" + (one.gameNo || 1) + "局" + resOf(one) : recs.length + "局の試合"); }   /* v247.29 V8 */   /* v247.28 V7: redact に見せ方を入れて流す */
      show("#vm-opt", false); show("#vm-video", false); show("#vm-img", false); show("#vm-share", false); show("#vm-start", false); show("#vm-stop", true); show("#vm-bar", true);
      if (isGif()) {
        busy = true; const my = job; stat("GIF を作っています…");
        vidGif(recs, plan, {me, redact, dead: () => dead || my !== job}, p => { const bar = q("#vm-bar"); if (bar && my === job) bar.value = p; })
          .then(bl => { if (bl && my === job) done(bl, "image/gif"); }, () => { if (my === job) backToOpt("この記録からは GIF を作れませんでした。"); });
        return;
      }
      const wantSnd = !!(q("#vm-snd") && q("#vm-snd").checked), my0 = job;
      busy = true; stat("動画を作る用意をしています…");
      const lay = vidLayout(q("#vm-asp") ? q("#vm-asp").value : "x"), fps = q("#vm-fps") && q("#vm-fps").value === "60" ? 60 : VID.FPS, style = q("#vm-style") && q("#vm-style").value === "3d" && vid3dInit() ? "3d" : "2d";   /* v247.23 VB */
      const tj = {T: null, mode: tcMode(), calm: _flipReduced(), v: mixOf().v};
      Promise.all([cfgP, style === "3d" ? vid3dChLoad() : null, vo ? vidVoPrep(plan).then(() => tcPrep(plan, style)).catch(() => null) : null, vidKirikoReady().catch(() => null)]).then(r => { tj.T = r[2] || null; return r[0]; }).then(c => (c && (lay.asp !== "x" || fps !== VID.FPS) ? vidMp4Cfg(true, lay.w, lay.h, fps).catch(() => null) : c)).then(c => { if (dead || my0 !== job) return; busy = false; if (c) mp4Go(c, wantSnd, redact, plan, lay, fps, style, vo, tj); else rtGo(wantSnd, redact, plan, C, lay, style, vo, tj); });   /* v243.2 MP4 */
    };
    /* v243.2 MP4: WebCodecs で 1 コマずつ作り、普通の MP4（H.264・AAC）に詰める。再生より短く済む */
    const mp4Go = (c, wantSnd, redact, plan, lay, fps, style, vo, tj) => {
      const cv = q("#vm-cv"), my = job, cfg = {v: c.v, a: wantSnd || vo ? c.a : null};
      cv.width = c.v.width; cv.height = c.v.height; show("#vm-cv", true); busy = true;
      try { if (navigator.wakeLock && navigator.wakeLock.request) navigator.wakeLock.request("screen").then(s => { if (my === job && busy) wl = s; else { try { s.release(); } catch (e) {} } }, () => {}); } catch (e) {}   /* 作っている間は画面を消灯させない */
      stat("動画を作っています…");
      vidMp4(recs, plan, {me, redact, cv, cfg, lay, fps, style, ch: style === "3d" && chOn(), cam: vmCam, noAuto: vmNoAuto, sfx: wantSnd, vo: !!(vo && cfg.a), mix: mixOf(), hud: hudOn(), card: vmCard, tc: vo && cfg.a && style === "3d" && tj && tj.v > 0 ? tj.T : null, tcMode: tj ? tj.mode : "off", calm: !!(tj && tj.calm), dead: () => dead || my !== job}, p => { const bar = q("#vm-bar"); if (bar && my === job) bar.value = p; })
        .then(r => { if (r && my === job && vo && !r.snd) sayCues = vidSayCues(recs, plan); if (r && my === job) done(r.blob, "video/mp4", (vo && r.snd ? VVO.NOTE : "") + (cfg.a ? "X などにそのまま上げられる形（H.264・AAC）です。" : wantSnd ? "このブラウザでは駒の音を入れられないので、音なしの MP4（H.264）です。" : "X などにそのまま上げられる形（H.264）です。")); },
          () => { if (my !== job) return; mp4ok = null; cfgP = Promise.resolve(null); backToOpt("この端末では MP4 を作れませんでした。もう一度「作る」を押すと、別の作り方（再生と同じだけ時間が掛かります）で作ります。"); });
    };
    /* v243.1 の作り方: 録画の機能（MediaRecorder）で、再生と同じ時間を掛けて録る。WebCodecs が無いブラウザで使う */
    const rtGo = (wantSnd, redact, plan, C, lay, style, vo, tj) => {
      lay = lay || vidLayout("x");   /* v247.23 VB: 形は選べる・コマは 30 */
      const cv = q("#vm-cv"), pw = lay.w, phh = lay.h;
      cv.width = pw; cv.height = phh; const ctx = cv.getContext("2d");
      const k2 = vid2dKeep(pw, phh); k2.kf = vidKirikoOpts();   /* v247.27 V6 */
      let adest = null;
      if (wantSnd || vo) { try { const AC = window.AudioContext || window.webkitAudioContext; actx = new AC(); adest = actx.createMediaStreamDestination(); if (actx.state === "suspended") { const pr = actx.resume(); if (pr && pr.catch) pr.catch(() => 0); } } catch { actx = null; adest = null; } }
      if (vo && !adest) sayCues = vidSayCues(recs, plan);   /* v249.10 VV: 声を録れない時は段 A に戻す */
      const mime = vidMime(!!adest), chunks = [];
      try { stream = cv.captureStream(VID.FPS); if (adest) adest.stream.getAudioTracks().forEach(t => stream.addTrack(t));
        mr = new MediaRecorder(stream, mime ? {mimeType: mime, videoBitsPerSecond: VID.BPS} : {videoBitsPerSecond: VID.BPS}); }
      catch (e) { backToOpt("このブラウザでは動画を作れませんでした。形を GIF にすると作れます。"); return; }
      const mr0 = mr, jobR = job;   /* v250.59 LV: 録り始めた時の番号。止めた直後に「やめる」を押したら、遅れて届いた録画は使わない */
      mr.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      mr.onerror = () => backToOpt("動画を作る途中で止まりました。もう一度試すか、形を GIF にしてください。");
      mr.onstop = () => { const type = mr0.mimeType || mime || (chunks[0] && chunks[0].type) || "video/webm", bl = new Blob(chunks, {type: type.split(";")[0]}), my = jobR;
        (/mp4/.test(type) ? vidMp4Remux(bl).catch(() => null) : Promise.resolve(null)).then(r => { if (my === job) done(r || bl, type, vo && adest ? VVO.NOTE : ""); }); };   /* v243.2 MP4: 断片の MP4 は普通の MP4 に詰め直す */   /* 形は、録り終えた時にブラウザが言う物を使う */
      try { if (navigator.wakeLock && navigator.wakeLock.request) navigator.wakeLock.request("screen").then(s => { if (mr === mr0) wl = s; else { try { s.release(); } catch (e) {} } }, () => {}); } catch (e) {}   /* 作っている間は画面を消灯させない */
      show("#vm-cv", true);
      stat("作っています…（約 " + Math.round(plan.total / 1000) + " 秒）");
      let si = -1, tcA0 = null, tcRan = false; const T0 = performance.now(), tcJ = (tj && tj.T) || null, tcM = tj ? tj.mode : "off", tcCalm = !!(tj && tj.calm), sync = !!vo && !!adest && !!tcJ && style === "3d" && tcM !== "off" && !!tj && tj.v > 0;
      const tick = () => {
        if (!cv.isConnected) { cleanup(); return; }   /* 窓がほかの窓に替わった時 */
        if (sync) { if (tcA0 != null && actx.state === "running") tcRan = true; else if (tcRan || performance.now() - T0 > 3000) { backToOpt("音の再生が止まったので、動画を作るのを止めました。もう一度「作る」を押してください。"); return; } }
        const t = sync ? (tcA0 != null ? Math.max(0, (actx.currentTime - tcA0) * 1000) : 0) : performance.now() - T0;
        if (t >= plan.total) { if (timer) { clearInterval(timer); timer = null; } try { mr.stop(); } catch (e) { backToOpt("動画を作る途中で止まりました。"); } return; }
        let i = Math.max(si, 0); while (i < plan.seg.length - 1 && t >= plan.seg[i].t1) i++;
        const s = plan.seg[i];
        if (style === "3d") { si = i; const p3 = Math.min(1, t / plan.total);   /* v247.24 V3 */
          try { vid3dPaint(ctx, C, lay, recs, s, {me, redact, ch: chOn(), cam: vmCam, noAuto: vmNoAuto, kf: k2.kf}, t - s.t0, s.base || s.t1 - s.t0, p3); } catch { backToOpt("この端末では 3D の動画を作れませんでした。描き方を「平面」にすると作れます。"); return; }
          if (hudOn()) vidHud(ctx, pw, phh, C, recs[s.ri], s, {me, redact}, t - s.t0);   /* v249.32 HD */
          if (s.q || s.ans || s.hdr || s.sum || s.ai) vidQuizDraw(ctx, pw, phh, C, s, t - s.t0);   /* v249.31 QZ */
          if (vmCard && t < VCARD.MS) vidCard(ctx, pw, phh, C, vmCard, t);   /* v249.29 TC */
          if (vo && adest) vidTcCompose(ctx, pw, phh, C, sync ? tcJ : null, t, s, tcM, !!(vmCard && t < VCARD.MS), tcCalm);   /* v249.10 VV */
          const bar3 = q("#vm-bar"); if (bar3) bar3.value = p3; return; }
        si = i; const p = Math.min(1, t / plan.total);
        try { vid2dTick(ctx, C, lay, recs, s, {me, redact}, k2, i, t, plan.total); } catch (e) { backToOpt("この記録からは動画を作れませんでした。"); return; }
        if (hudOn()) vidHud(ctx, pw, phh, C, recs[s.ri], s, {me, redact}, t - s.t0);   /* v249.32 HD */
        if (s.q || s.ans || s.hdr || s.sum || s.ai) vidQuizDraw(ctx, pw, phh, C, s, t - s.t0);   /* v249.31 QZ */
        if (vmCard && t < VCARD.MS) vidCard(ctx, pw, phh, C, vmCard, t);   /* v249.29 TC */
        if (vo && adest) vidTcCompose(ctx, pw, phh, C, sync ? tcJ : null, t, s, tcM, !!(vmCard && t < VCARD.MS), tcCalm);   /* v249.10 VV */   /* v247.27 V6 */   /* v247.22 VA */
        const bar = q("#vm-bar"); if (bar) bar.value = p;
      };
      tick(); if (!mr) return;   /* 最初の 1 コマが描けなかった時は、tick の中で止めてある */
      try { mr.start(); } catch (e) { backToOpt("このブラウザでは動画を作れませんでした。形を GIF にすると作れます。"); return; }
      if (adest) { try { const a0 = actx.currentTime + (sync ? 0.1 : 0); const bus = vidMixBus(actx, adest, plan, a0, mixOf(), !!vo && wantSnd); if (wantSnd) vidSfxPlan(actx, bus.s, recs, plan, me, a0, {three: style === "3d", redact}); if (vo) vidVoMix(actx, bus.v, plan, a0); if (sync) tcA0 = a0; }   /* v249.28 MX */ catch { /* 音を出せない端末は音なしで録る */ } }
      timer = setInterval(tick, Math.round(1000 / VID.FPS));
    };
    q("#vm-start").onclick = start;
    q("#vm-stop").onclick = () => backToOpt("止めました。");
    q("#vm-redo").onclick = () => { const v = q("#vm-video"); sayStop(); show("#vm-sayrow", false); show("#vm-sayvrow", false); sayNote(""); try { v.pause(); v.removeAttribute("src"); v.load(); } catch (e) {} q("#vm-img").removeAttribute("src"); show("#vm-video", false); show("#vm-img", false); show("#vm-share", false); backToOpt(""); };
  }
  function vidHiOpen(p) {
    if (!p.length) return; showVideoModal(p.map(x => x.rec)); if (!document.getElementById("vm-start")) return;
    const set = (id, val) => { const e = /** @type {any} */ (document.getElementById(id)); if (!e || e.disabled) return false; if (e.type === "checkbox") e.checked = val; else { if (![...e.options].some(o => o.value === val)) return false; e.value = val; } e.dispatchEvent(new Event("change", {bubbles: true})); return true; };
    const d3 = vid3dInit() && set("vm-style", "3d"), cm = set("vm-mode", "cm"), vo = set("vm-vo", true);
    const n = document.createElement("p"); n.className = "note"; n.id = "vm-hinote"; n.textContent = "録画した試合の名場面です: " + vidHiText(p) + "。" + [d3 ? "立体" : "", cm ? "実況と解説" + (vo ? "（声つき）" : "") : ""].filter(Boolean).join("・") + "で作る設定にしました。下で変えられます。";
    const op = document.getElementById("vm-opt"); if (op) op.insertBefore(n, op.firstChild);
  }
  return {openKifuVideo, pbLandWait, pbSync, showVideoModal, spOpen, vidCmpOpen, vidHiOpen};
};
