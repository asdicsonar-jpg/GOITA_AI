const G_B = (() => {
  const SEATS = ["N", "W", "S", "E"];               // 反時計回り。+2が相方
  const KOMA_COUNT = {王:2, 飛:2, 角:2, 金:4, 銀:4, 馬:4, 香:4, し:10};
  const POINTS = {王:50, 飛:40, 角:40, 金:30, 銀:30, 馬:20, 香:20, し:10};
  const UNCUTTABLE = new Set(["香", "し"]);          // 王で切れない
  let BELIEF_SHARPEN = 1;
  function setBeliefSharpen(g) { BELIEF_SHARPEN = g || 1; }
  // Phase0B(2026-08): faFactor証拠テンパリング指数α。beliefMC(ledgerRefine)の重みでのみ
  // f→f^α に圧縮(sampleWorldW側・faFactor内部(tblFactorAt/knLam共有)は対象外)。
  // 1=OFF(従来どおりf^1・NULL等価)。診断採用候補α=0.5(既定ON化はPhase2 A/B非劣性が条件)。
  // setterはfalsyを1に写す: α=0(fa全捨て)は実測で有意悪化のため格納不能とする。
  let FA_TEMPER = 0.5;
  function setFaTemper(a) { FA_TEMPER = a || 1; return FA_TEMPER; }
  // 馬ペア温存(し処分優先): 馬ペア+しがあれば、馬を崩さずしを伏せる。ユーザー提案・head-to-head +3.58pt。
  let BURY_PAIR_SHI = true;
  function setBuryPairShi(on) { BURY_PAIR_SHI = !!on; }
  // 敵のし攻め進行中(敵し攻め2回+)はしを伏せず受けに温存。ユーザー提案・検証用。
  // 0=OFF / 1=MC駆動で非し最良 / 2=香優先(脅威がしの時、香は温存価値が下がる)
  let KEEP_SHI_ESHI = 2; /* v220.48: 上の注釈の「受けに温存」は、決まり v1.4 では「し で受けずにパスし、温存した し で逆し攻めをする」(C-13) */   // 既定2=香優先(敵し攻め中はし温存・香伏せ)。検証で中立(z=0.40)・し温存達成。
  function setKeepShiEshi(m) { KEEP_SHI_ESHI = (m === true) ? 1 : (m === false ? 0 : (m | 0)); }
  // 敵がし攻めを見せている(≥SHI_ATK_AVOID_MIN回)かつし枯渇でないとき、攻めの占有率フォールバックで
  // 自分がしで攻めるのを回避する(占有率を強く割り引いて非しを優先)。し攻め相手にし攻めは「敵に塩を送る」=
  // 相手が同駒で受けて手番を取り返すため(能登・宇出津流儀)。1=ON(既定) / 0=従来(占有率任せ)。
  let SHI_ATK_AVOID = 1;
  let SHI_ATK_AVOID_MIN = 2;        // 敵し攻め回数の閾値(2=持続的なし攻めのみ対象 / 1=単発でも回避)
  let SHI_ATK_AVOID_FACTOR = 0.30;  // しの占有率割引係数(小さいほど強く回避)
  function setShiAtkAvoid(m) { SHI_ATK_AVOID = m | 0; }
  function setShiAtkAvoidMin(n) { SHI_ATK_AVOID_MIN = n | 0; }
  // 「受けを残す伏せ」(v95・PLAN_v95_bury_coverage.md): 通常フォールバックの伏せ選択に受け被覆
  // (自分の保有枚数から見た、敵が攻めやすいスート)の思考を組み込む。単騎(c[k]===1)を伏せると
  // そのスートの受けを丸ごと失う損失を未見枚数(敵の保有尤度の代理)で加重し、金銀馬ペアは
  // 自分の初攻め前のみペア符丁として保護する(pairBreak)。既定ON。
  // buryCoverPick()本体はrecvWidthOf直後に定義する。
  let BURY_COVER = true;
  function setBuryCover(on) { BURY_COVER = !!on; }
  function setCoopSignal(on) { }   // v241.0: 画面が honest に呼ぶ口だけ残す（旧 COOP_SIGNAL の枝は v145 から死んでいたので消した）
  function recvWidthOf(hand) {
    let w = 0;
    for (const k of ["王","飛","角","金","銀","馬","香","し"])
      if (legalReceives(hand, k).length > 0) w++;
    return w;
  }
  // 受け被覆スコアラ(v95): hist(河の攻め/受け。伏せは不可視のまま)から可視駒数を数える。
  function buryCoverVis(hist) {
    const v = {};
    for (const h of hist)
      if ((h.act === "attack" || h.act === "receive") && h.koma) v[h.koma] = (v[h.koma] || 0) + 1;
    return v;
  }
  let BURY_COVER_GAMMA = 2;   // ペア保護の重み(loseCover換算2相当)。自分の初攻め前のみ発火。A/B感度枝でγ=0を測定。
  function buryCoverScore(k, c, hist, seat, vis) {
    const unseenK = Math.max(0, (KOMA_COUNT[k] || 0) - (c[k] || 0) - (vis[k] || 0));
    const loseCover = (c[k] === 1) ? unseenK : 0;   // 単騎を伏せるとそのスートの受けを丸ごと失う
    const pairBreak = (c[k] === 2 && (k === "金" || k === "銀" || k === "馬") && isFirstAttackForMe(hist, seat))
      ? BURY_COVER_GAMMA : 0;   // 自分の初攻め前のみ: ペア符丁の将来価値を保護
    return {unseenK, loseCover, pairBreak, score: loseCover * 10 + pairBreak * 10 + POINTS[k] / 100};
  }
  // pool(伏せ候補の駒種配列。既存の保護/温存フィルタ通過後・重複可)からスコア最小の駒を選ぶ。
  // 単騎しか無い/全て同点等の縮退時は低点優先(POINTS[k]昇順)に自然に一致する。
  function buryCoverPick(pool, c, hist, seat) {
    const vis = buryCoverVis(hist);
    let best = null, bestScore = Infinity, bestPts = Infinity;
    for (const k of new Set(pool)) {
      const s = buryCoverScore(k, c, hist, seat, vis).score;
      if (best === null || s < bestScore || (s === bestScore && POINTS[k] < bestPts)) {
        best = k; bestScore = s; bestPts = POINTS[k];
      }
    }
    return best;
  }
  // buryCoverPickの結果に加え、旧ロジック(単騎優先→低点)との一致判定(縮退)と、被覆保護している
  // 単騎駒(protectedKoma)を返す。呼び出し側がwhy文言(事実のみ)を組み立てる。
  function buryCoverDecision(pool, c, hist, seat) {
    const picked = buryCoverPick(pool, c, hist, seat);
    const oldSingles = pool.filter(k => c[k] === 1);
    const oldPool = (oldSingles.length ? oldSingles : pool).slice().sort((a, b) => POINTS[a] - POINTS[b]);
    const degenerate = picked === oldPool[0];
    const hadSingles = oldSingles.length > 0;
    let protectedKoma = null;
    if (!degenerate) {
      const vis = buryCoverVis(hist);
      let maxUnseen = -1;
      for (const k of new Set(pool.filter(x => x !== picked && c[x] === 1))) {
        const u = buryCoverScore(k, c, hist, seat, vis).unseenK;
        if (u > maxUnseen) { maxUnseen = u; protectedKoma = k; }
      }
    }
    return {koma: picked, degenerate, hadSingles, protectedKoma};
  }
  function uncutBonus(k, unseenK) {
    if (!UNCUTTABLE.has(k)) return 1.0;
    return 1.3;
  }
  const BURY_PRIOR = {王:0.0013, 飛:0.0255, 角:0.0353, 金:0.1019,
                      銀:0.0804, 馬:0.3857, 香:0.0981, し:0.8276};
  // build v122(SAMPLER_BURY_FIX、2026-08-06、Opus5計画PLAN_SAMPLER_BURY_FIX_Opus5.md):
  // sampleWorldの逐次重み付き非復元抽出(伏せ廃棄)における提案重みを実測値で較正。
  // 経緯: BURY_PRIORはU1(本用途=sampleWorld)・U2(sampleWorldCのwDown)・U3(ledgerProbのβ比)
  // という3つの数学的に異なる役割を1つの定数配列が兼務していた(Opus5指摘)。本buildはU1のみを
  // 対象に独立較正する(U2・U3は不変)。
  // 前提の訂正: 当初計画は「伏せは4席×1回=常に4枚」としていたが誤りで、実装コード
  // (advance()のst.phase="bury"再遷移、コメント「流れた→攻め手が伏せ+攻め直し」)を確認した結果、
  // 攻めが受けられず流れるたびに攻め手が再度伏せることが判明、伏せ回数(nDis)は可変
  // (実測分布 n=12,273: 0:21.1% 1:36.6% 2:27.1% 3:11.2% 4:3.4% 5-6:少数、平均1.41)。
  // 較正方式: 方式A′(sampleWorldのアルゴリズムは不変、重み配列のみ実測値へ較正)。
  // 方式B(厳密周辺サンプラーへのアルゴリズム置換)はOpus5判定により棄却
  // ——nDis=1(全体の36.6%)は逐次性が数学的にゼロ(1回抽選=単純な重み比例選択)なため方式Bは
  // 無効。実測でも較正前TVDはnDis=1(9.8%)が抽選回数の多いnDis=4+(4.1%)より大きく、
  // 逐次抽出バイアス仮説(回数とともに歪みが増える)と正反対の傾向を示し、この判定を裏付けた。
  // 層別較正: 単一のプール重み(全nDis込みで1本較正)では、nDis=1層の「し」過大配分と
  // nDis>=2層の過小配分が相殺し、プール全体のTVDだけが見かけ上小さくなる「層間の打ち消し合い」
  // が生じることが判明(反復1で発見)。nDis=1とnDis>=2の2群に分けて独立に較正した
  // (fit n=3,202/3,681・holdout n=1,285/2,258、乗法更新η=0.7・L2縮小shrinkage λ=20/(20+n)で
  // w_pool基準へ縮小、exp(δ)は[0.5,2.0]にガードレールクリップ)。
  // 検証(holdout, K=1000): 残存比(較正前比) nDis=1:10.8% nDis=2:32.0% nDis=3:30.9%
  // nDis=4+:38.6%(全層50%未満)。診断A(ノイズ床、モデル正しいと仮定した帰無分布との比較、
  // REPS=60)全層で観測がp95以内。診断B(対応付きブートストラップ、改善量の95%下限)全層で
  // 有意(>0、最小はnDis=4+の0.797%)。プール全体TVDはW_POOL単独較正比+9.6%
  // (許容+10%以内・余裕僅少につきこの値を回帰基準として記録し、後続差分で超過したら要再検討)。
  // 香(nDis=1側)は実測比が0.001と極小(holdoutにnDis=1×香の伏せ事例がほぼ皆無)だが、
  // ガードレールにより0.5相当(=W_POOL比)まで引き上げられている——データ駆動値ではなく
  // クリップ支配値である点に注意。将来データが増えた際の最優先の再検討対象。
  let BURY_FIX_MODE = 1; // 0=旧BURY_PRIORのみ(回帰確認・退行検証用) / 1=nDisで層別した較正重み(既定)
  function setBuryFix(mode) { BURY_FIX_MODE = mode | 0; }
  const BURY_W_SAMPLER_ND1 = {王:0.00329, 飛:0.00302, 角:0.00992, 金:0.03786,
                              銀:0.02773, 馬:0.31109, 香:0.00095, し:0.93226}; // nDis<=1用
  const BURY_W_SAMPLER_ND2P = {王:0.00819, 飛:0.00552, 角:0.01636, 金:0.09444,
                               銀:0.06788, 馬:0.45264, 香:0.00272, し:0.83516}; // nDis>=2用
  function buryWFor(nDis) {
    if (BURY_FIX_MODE === 0) return BURY_PRIOR;
    return nDis <= 1 ? BURY_W_SAMPLER_ND1 : BURY_W_SAMPLER_ND2P;
  }
  // build v116(2026-08-05、Sonar依頼「香の使い方の深堀り」・Opus5計画PLAN_香の使い方深堀り_Opus5_v2.md
  // 提案B): 段階0-cで判明したledgerProbのpHold系統的過小評価(全駒種共通、香・金・銀で顕著)への
  // 対処。段階0''でBURY_PRIOR定数を実測と比較したが、誤差の大きさとpHold較正バイアスの大きさは
  // 相関しなかった(馬はBURY_PRIOR誤差最大だがpHoldバイアス最小、香/金/銀はBURY_PRIOR誤差最小だが
  // pHoldバイアス最大)ため、定数差し替え(B-1)は主因ではないと判断し、ロジット空間の2パラメータ
  // 較正(Platt scaling、B-2)を採用した。p' = σ(a・logit(p) + b)。
  // fit: 自己対戦100配牌(seed 0-99、KYO_R1_WAIT=false)・holdout: 別50配牌(seed 5000-5049)で
  // 汎化を確認。holdoutでのECE改善率: 香91.5%・金48.1%・馬53.6%・銀68.1%・飛76.3%・角50.9%・
  // し66.8%(いずれもBrierスコアは非悪化)。n(fit)はいずれも27,000超で閾値2,000を満たすため
  // 全駒種で較正を適用(閾値未満の駒は恒等写像a=1,b=0とする設計だが本較正では該当なし)。
  const LEDGER_CAL_AB = {
    王: {a: 1.0, b: 0.0},   // fitデータ不足(王は残枚数が少なくサンプルが薄い) — 恒等写像
    飛: {a: 1.2119, b: 0.2143},
    角: {a: 1.3798, b: 0.2435},
    金: {a: 1.1415, b: 0.3469},
    銀: {a: 1.0570, b: 0.3687},
    馬: {a: 1.0930, b: 0.2166},
    香: {a: 0.9387, b: 0.5055},
    し: {a: 1.4825, b: -0.2389},
  };
  let LEDGER_CAL = 0;   // v210: BELIEF_EST が有効なとき、この表(LEDGER_CAL_AB)は W 分布で当てた係数なので再較正が要る。0=既定OFF / 1=新規出口(提案2・3(c)、未実装)専用・現状no-op / 2=既存3出口
                         // (unseenMinusPartnerLedger・planRisk経由のpCanReceive) / 3=ledgerProb内部で全域適用(未実装)
  function setLedgerCal(m) { LEDGER_CAL = m | 0; }
  function _logit(p) { const e = Math.min(Math.max(p, 1e-4), 1 - 1e-4); return Math.log(e / (1 - e)); }
  function _sigmoid(z) { return 1 / (1 + Math.exp(-z)); }
  /** LEDGER_CAL>=2のとき、駒種別Platt較正パラメータでpHoldを較正する。硬い制約(0/1確定)には
   *  適用しない(呼び出し側でmin/maxチェック済みの値のみここを通る想定)。正規化(残枚数への
   *  再配分)は行わない設計判断: pHoldはP(1枚以上保有)であり期待枚数ではないため、単純な
   *  Σ再正規化はモデルの意味と整合しない。fit/holdoutで直接検証した較正精度で代替する
   *  (計画書提案B想定リスク参照、実装レポートに明記)。 */
  function calP(koma, p) {
    if (LEDGER_CAL < 2 || p == null) return p;
    const ab = LEDGER_CAL_AB[koma];
    if (!ab) return p;
    if (p <= 0 || p >= 1) return p;   // 硬い確定値はそのまま
    return _sigmoid(ab.a * _logit(p) + ab.b);
  }
  const team = s => (s === "N" || s === "S") ? "NS" : "EW";
  const nextSeat = s => SEATS[(SEATS.indexOf(s) + 1) % 4];
  const partnerOf = s => SEATS[(SEATS.indexOf(s) + 2) % 4];

  /* ---------- 乱数 (再現可能) ---------- */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, rng) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  /* build 3B-0(RNG計装フック・PLAN_Phase3B §2.6): 既定は素の mulberry32。呼び出し側が渡す
   * 第2引数(ストリームタグ文字列)はJS仕様上 mulberry32 には無視され、生成されるクロージャは
   * 従来と完全同一(NULL等価)。検証ハーネスだけが setRngFactory で計装ファクトリへ差し替え、
   * サンプラー系RNGのストリーム別消費回数・テープを取得する。本番経路での差し替えは禁止。 */
  let RNG_MK = mulberry32;
  function setRngFactory(f) { RNG_MK = (typeof f === "function") ? f : mulberry32; }
  const fullDeck = () => {
    const d = [];
    for (const k in KOMA_COUNT) for (let i = 0; i < KOMA_COUNT[k]; i++) d.push(k);
    return d;
  };
  const removeOne = (arr, k) => { const i = arr.indexOf(k); if (i >= 0) arr.splice(i, 1); };
  const counter = arr => { const c = {}; for (const k of arr) c[k] = (c[k] || 0) + 1; return c; };

  /* ================================================================
   * エンジン: 1局の状態機械
   * state.phase: 'bury'(伏せ待ち) | 'attack'(攻め待ち) | 'respond'(応答待ち) | 'over'
   * ================================================================ */
  function newGameState(hands, parent) {
    return {
      hands: {N: hands.N.slice(), W: hands.W.slice(), S: hands.S.slice(), E: hands.E.slice()},
      board: {N: [], W: [], S: [], E: []},   // 活性化列 {def:{koma,type}|null, atk:koma|null}
      history: [],                            // {seat, koma, act} 実種(マスクは閲覧時)
      parent, actor: parent, phase: "bury",
      attacker: null, pendingAttack: null, respQueue: [], respIdx: 0,
      solverCache: {},                        // AI: Solverの攻めキャッシュ
      goshiHolders: [],                       // 5し続行の保持者(公開情報)。配牌時に設定
      rejShi: {},                             // し攻め拒否ルールが発火した席(精密フラグ。Solver/乗り受けと区別)
    };
  }

  // 王で攻める条件: 王2枚保有、または場(攻め/受け)に王が見えている、または自席の伏せ王がある(build v105)
  // build v105(2026-07-28): (c)自席の伏せ王も自分にとっては「場に出ている」扱いとし王攻めを解禁
  // (Wikipedia「ごいた」記載の正ルール。他席の伏せ王は非公開のまま=解禁条件にならない点はh.seat===seatで担保)。
  function canAttackKing(hand, history, seat) {
    if (hand.filter(k => k === "王").length === 2) return true;
    return history.some(h => h.koma === "王" &&
      (h.act === "attack" || h.act === "receive" || (h.act === "bury" && h.seat === seat)));
  }
  // 受けの合法性
  function validReceive(koma, attack) {
    if (koma === attack) return true;                    // 同駒受け (王対王を含む)
    if (koma === "王" && attack !== "王" && !UNCUTTABLE.has(attack)) return true; // 王切り
    return false;
  }
  function legalReceives(hand, attack) {
    const out = []; if (hand.length < 2) return out;   /* v220.45 UAG: 手番は受け+攻めの2枚を使う。受けたら攻める駒が要るので、手駒1枚では受けられない */
    if (hand.includes(attack)) out.push(attack);
    if (attack !== "王" && !UNCUTTABLE.has(attack) && hand.includes("王") && attack !== "王") {
      if (!out.includes("王")) out.push("王");
    }
    return out;
  }
  function legalAttacks(hand, history, seat) {
    const ks = [...new Set(hand)];
    const kingOk = canAttackKing(hand, history, seat);
    const out = ks.filter(k => k !== "王" || kingOk);
    return out.length ? out : ks;   // 王しか残っていなければ強制
  }

  // 状態を1アクション進める。戻り値 ev.gameOver = {winner,pts,dbl,koma} (上がり時)
  function advance(st, a) {
    const ev = {seat: st.actor, type: a.type, koma: a.koma || null};
    if (a.type === "bury") {
      removeOne(st.hands[st.actor], a.koma);
      st.board[st.actor].push({def: {koma: a.koma, type: "bury"}, atk: null});
      st.history.push({seat: st.actor, koma: a.koma, act: "bury"});
      st.phase = "attack";
    } else if (a.type === "attack") {
      removeOne(st.hands[st.actor], a.koma);
      const row = st.board[st.actor];
      let cur = row.length && row[row.length - 1].atk === null ? row[row.length - 1] : null;
      if (!cur) { cur = {def: null, atk: null}; row.push(cur); }
      cur.atk = a.koma;
      st.history.push({seat: st.actor, koma: a.koma, act: "attack"}); if (st.solverCache) delete st.solverCache[st.actor];
      if (st.hands[st.actor].length === 0) {
        const dbl = !!(cur.def && cur.def.type === "bury" && cur.def.koma === a.koma);
        ev.gameOver = {winner: st.actor, pts: POINTS[a.koma] * (dbl ? 2 : 1), dbl, koma: a.koma};
        st.phase = "over";
        return ev;
      }
      st.attacker = st.actor;
      st.pendingAttack = a.koma;
      st.respQueue = [1, 2, 3].map(i => SEATS[(SEATS.indexOf(st.actor) + i) % 4]);
      st.respIdx = 0;
      st.actor = st.respQueue[0];
      st.phase = "respond";
    } else if (a.type === "pass") {
      st.history.push({seat: st.actor, koma: null, act: "pass"});
      st.respIdx++;
      if (st.respIdx < 3) {
        st.actor = st.respQueue[st.respIdx];
      } else {
        st.actor = st.attacker;
        st.pendingAttack = null;
        if (st.hands[st.attacker].length < 2) {
          // 【流局】伏せ+攻めに必要な2枚が残っていない (Python準拠: 無得点終局)
          ev.gameOver = {winner: null, pts: 0, draw: true, nextParent: st.attacker};
          st.phase = "over";
          return ev;
        }
        st.phase = "bury";          // 流れた → 攻め手が伏せ+攻め直し
      }
    } else if (a.type === "receive") {
      removeOne(st.hands[st.actor], a.koma);
      st.board[st.actor].push({def: {koma: a.koma, type: "receive"}, atk: null});
      st.history.push({seat: st.actor, koma: a.koma, act: "receive"});
      if (a.intent && a.intent.rejectShi) { if (!st.rejShi) st.rejShi = {}; st.rejShi[st.actor] = true; if (!st.rejShiAt) st.rejShiAt = {}; if (st.rejShiAt[st.actor] === undefined) st.rejShiAt[st.actor] = st.history.length - 1; }   // [A項] why文字列依存を撤廃しintentで判定 / build v218: 最初に立てた時点の添字(整合再生用)
      // 【受け上がり】最後の1枚で受けて手駒0 → 受けた側の勝ち (得点=攻め駒・2倍なし)
      if (st.hands[st.actor].length === 0) {   /* v220.45 UAG: 来ない(手駒1枚では受けられない)。上の注釈の「受け上がり」はルールに無い(上がりは最後の攻めだけ) */
        ev.gameOver = {winner: st.actor, pts: POINTS[st.pendingAttack], dbl: false,
                       koma: st.pendingAttack, recvFinish: true};
        st.phase = "over";
        return ev;
      }
      st.pendingAttack = null;
      st.phase = "attack";          // 受けた者がそのまま攻め (伏せなし)
    }
    return ev;
  }

  /* ================================================================
   * 合法情報レジーム (v952): 閲覧者ビュー
   * ================================================================ */
  function maskHistoryFor(viewer, history) {
    return history.map(h =>
      (h.act === "bury" && h.seat !== viewer) ? {seat: h.seat, koma: null, act: "bury"} : h);
  }
  function makeView(st, seat) {
    return {
      seat, hand: st.hands[seat].slice(),
      hist: maskHistoryFor(seat, st.history),
      sizes: {N: st.hands.N.length, W: st.hands.W.length, S: st.hands.S.length, E: st.hands.E.length},
      parent: st.parent, pending: st.pendingAttack, attacker: st.attacker,
      scores: st.matchScores || {NS: 0, EW: 0},
      goshiHolders: st.goshiHolders || [],
    };
  }
  // 不可視駒 (= 全32 − 自手 − 可視プレイ − 自分の伏せ)。他者の伏せは不可視のまま
  function unseenCounts(hand, maskedHist) {
    const u = Object.assign({}, KOMA_COUNT);
    for (const k of hand) u[k]--;
    for (const h of maskedHist) {
      if (h.koma !== null && (h.act === "attack" || h.act === "receive" || h.act === "bury")) u[h.koma]--;
    }
    return u;
  }
  const hiddenBurialCount = maskedHist =>
    maskedHist.filter(h => h.act === "bury" && h.koma === null).length;

  /* ================================================================
   * 終盤Solver (Python _solve_endgame_win の完全移植, 8枚まで)
   *  - 受け不能攻めの連鎖で確実に上がれるプランをDFS探索
   *  - unseen は最悪ケース仮定 (不可視駒は全て相手の手にあり得る)
   * ================================================================ */
  function isUnblockable(k, unseen) {
    if (k === "王") return (unseen["王"] || 0) === 0;
    if ((unseen[k] || 0) > 0) return false;
    if (!UNCUTTABLE.has(k) && (unseen["王"] || 0) > 0) return false;
    return true;
  }
  function solveWin(hand, isOya, attackKoma, unseen, kingOk, banFirst) {
    // Python _solve_endgame_win (v951_goshi) と厳密一致: 上限6・最大点数選択
    if (hand.length > 6) return null;
    if (isOya) {
      if (hand.length < 2) return null;
      if (hand.length === 2) {
        // 親番2枚: 最後の攻めは受けられても上がり (ゲートなし・同駒2倍)
        let best = null;
        for (const [bury, atk] of [[hand[0], hand[1]], [hand[1], hand[0]]]) {
          const sc = POINTS[atk] * (bury === atk ? 2 : 1);
          if (!best || sc > best.score) best = {score: sc, first: bury, second: atk};
        }
        return best;
      }
      // 4/6枚: 攻め(受け不能必須・王はkingOkゲート) × 伏せ → 再帰 (王フラグ不変)
      let best = null;
      for (const atk of new Set(hand)) {
        if (atk === "王" && !kingOk) continue;
        if (atk === banFirst) continue;
        if (!isUnblockable(atk, unseen)) continue;
        const temp = hand.slice(); removeOne(temp, atk);
        for (const bury of new Set(temp)) {
          const next = temp.slice(); removeOne(next, bury);
          const res = solveWin(next, true, null, unseen, kingOk);
          if (res && (!best || res.score > best.score || (OU_DEFER_ATTACK && res.score === best.score && (best.second === "王" || best.first === "王") && atk !== "王" && bury !== "王")))   /* v220.51 ODF: 同点は王を攻めにも伏せにも使わない手順を先に(王を最後に残す・solveAttackTurn と同じ考え) */
            best = {score: res.score, first: bury, second: atk};
        }
      }
      return best;
    }
    // 受け+新攻め
    if (hand.length < 2) return null;
    let best = null;
    for (const r of legalReceives(hand, attackKoma)) {
      const temp = hand.slice(); removeOne(temp, r);
      const nextKingOk = kingOk || r === "王";
      if (temp.length === 1) {
        // 受け+最後の駒で即上がり (ゲートなし・受けからの上がりは2倍なし)
        const a = temp[0];
        const sc = POINTS[a];
        if (!best || sc > best.score) best = {score: sc, first: r, second: a};
      } else {
        for (const a of new Set(temp)) {
          if (a === "王" && !nextKingOk) continue;
          if (a === banFirst) continue;
          if (!isUnblockable(a, unseen)) continue;
          const next = temp.slice(); removeOne(next, a);
          const res = solveWin(next, true, null, unseen, nextKingOk);
          if (res && (!best || res.score > best.score || (OU_DEFER_ATTACK && res.score === best.score && (best.second === "王" || best.first === "王") && a !== "王" && r !== "王")))   /* v220.51 ODF */
            best = {score: res.score, first: r, second: a};
        }
      }
    }
    return best;
  }
  function checkKingAtkOk(hand, unseen) {
    if (hand.length <= 2) return true;
    const n = hand.filter(k => k === "王").length;
    if (n === 2) return true;
    if (n === 1 && (unseen["王"] || 0) === 0) return true;
    return false;
  }
  // 王2枚秘匿: 1巡目に王で攻める確定勝ち手順は王2枚を敵に漏らす(=相方への「上がるな」合図)。
  // 王を初手攻めから除外して再探索し、非王の確定勝ち手順があれば差し替える(王は後で出す)。
  // モード 0=従来(王リード) / 1=同点の非王確定勝ちのみ差替(無コスト秘匿) / 2=非王確定勝ちがあれば常時差替
  // 注: 自己対戦20万局で mode1 は z=-3.4〜-6.0 の微負(王リードの支配が倍漬け上振れを取るため)だが、
  //     対人での可読性と王ペア秘匿(人間定石)を優先しユーザー判断で mode1 を採用。
  let OU_HIDE_MODE = 1;
  function setOuHide(m) { OU_HIDE_MODE = m; }
  // 同点(確実上がりが等価)の攻めが複数あるとき、王を後回しにして非王を先に打つ。
  // 王は相手の王でしか受けられない最強の締め駒なので最後(上がり)に残すのが人間定石。
  // 相方が王の所在を読みやすくなり協調に資する。確定スコアは不変(同点手の並べ替えのみ)。
  // 0=従来(王も等価なら採用) / 1=非王優先(王は最後)
  let OU_DEFER_ATTACK = 1;
  function setOuDeferAttack(m) { OU_DEFER_ATTACK = m; }
  function hideOuLead(res, hand, hist, validFirst, solveBan) {
    if (OU_HIDE_MODE === 0) return res;
    if (!res || res.second !== "王" || !isFirstRound(hist)) return res;
    if ((counter(hand)["王"] || 0) !== 2) return res;
    const alt = solveBan("王");
    if (!alt || alt.second === "王" || !validFirst(alt.first)) return res;
    if (OU_HIDE_MODE === 1 && alt.score < res.score) return res;
    return alt;
  }
  /* ================================================================
   * AI ルール中核 (K2系の主要定石を移植)
   * ================================================================ */
    function buryChoice(view, st, o) {
    const hand = view.hand, c = counter(hand), hist = view.hist, seat = view.seat;   if (hand.length === 2 && !(o && o.noMC)) { const _b2 = (POINTS[hand[1]] || 0) >= (POINTS[hand[0]] || 0) ? hand[0] : hand[1]; return {koma: _b2, why: "残り2枚 — 点の高い駒を上がりに残す", src: "rule"}; }   /* v220.51 BRY2: 本番の決定だけ(ロールアウトは今のまま) */
    const rl = (o && o.noMC) ? 2 : RULE_LEVEL;   // ロールアウト内は常に全規則 (評価器の安定)
    // 【5し続行の予兆】敵チームに5し宣言の保持者がいるなら、受け用にしを温存(し伏せ抑制)。
    // 公開確定情報なので伏せMCより優先。ただし自陣のし攻め中/発動予定は消費して攻める。
    {
      const enemyGoshi = KEEP_SHI_ESHI && (view.goshiHolders || []).some(h => team(h) !== team(seat));   /* v220.48: 上の注釈の「受け用に」は「逆し攻めに使うため」(C-13 v1.4) */
      if (enemyGoshi && !(o && o.mc && !o.noMC) && (c["し"] || 0) >= 1 && !shiStarted(hist, seat) &&
          !(isFirstAttackForMe(hist, seat) && canShiAttackC(c)) &&
          !shouldShiAttack(hist, seat, c, view, st) && !partnerSignaledShi(hist, seat)) {
        if ((c["香"] || 0) >= 1)
          return {koma: "香", why: "敵の5し続行 — しを温存し香を伏せる（受けずに逆し攻めに使う）", src: "rule"};
        const nonShi = hand.filter(k => k !== "し");
        if (nonShi.length) {
          const singles = nonShi.filter(k => c[k] === 1);
          const pool = singles.length ? singles : nonShi;
          pool.sort((a, b) => POINTS[a] - POINTS[b]);
          return {koma: pool[0], why: "敵の5し続行 — しを温存し" + pool[0] + "を伏せる（受けずに逆し攻めに使う）", src: "rule"};
        }
      }
    }
    // 【L0】伏せも計算で
    if (rl === 0 && o && st) {
      const b0 = buryMC(st, view, o);
      if (b0) return b0;
    }
    // 騙し香: しを伏せて王2+香1を隠す (条件成立時) 【個人定石: L2のみ】
    if (rl >= 2 && isDamashiKyouScore(c, view) && isFirstAttackForMe(hist, seat) &&
        kyouMixDraw(hist.length, seat)) {
      if ((c["し"] || 0) >= 1) return {koma: "し", why: "騙し香 — しを伏せて王2香1を隠す"};
      const singles = hand.filter(k => !["王", "し", "香"].includes(k) && c[k] === 1);
      if (singles.length) {
        singles.sort((a, b) => POINTS[a] - POINTS[b]);
        return {koma: singles[0], why: "騙し香 — 単騎を伏せて王2香1を隠す"};
      }
    }
    // し攻め進行中: し2枚以上なら1枚を伏せて消費(余剰整理)。shiStarted(コミット済み)または
    // チーム合計しきい値成立(shouldShiAttack)のいずれかで発動する(build v172でチーム合計ケースに
    // 拡張・レビューM-3対応: isFirstAttackForMe限定にすると2巡目以降の継続分岐が担当する伏せが
    // この保護の対象外になり、伏せでしを捨てる発端バグと同型の穴が残っていたため巡目非依存に統一)。
    // ただし最後の1枚のしは攻めに使うため温存し、非し駒を伏せる(し攻め継続のバグ修正 v952-19)。
    // 旧実装は最後のしも伏せて消費し、攻めが非しに逸れてし攻めを放棄していた。
    if (rl >= 1 && !shiCommitReleased(hist, seat) && (shiStarted(hist, seat) || shouldShiAttack(hist, seat, c, view, st)) &&
        !(st.rejShi && st.rejShi[seat])) {
      const nShi0 = c["し"] || 0;
      // 残り攻め回数(この伏せ以降に自分が打つ攻めの数)= 手駒数/2。し攻めは毎回しで攻めるのが本則。
      // 余剰のし(し枚数 > 残り攻め回数)があるときだけ1枚伏せて消費する。余剰でなければ全しを攻めに温存し、
      // 非し駒を伏せてし攻めを継続する。旧実装は「し2枚以上で即伏せ」で余剰でないしまで捨てていた(不具合)。
      const remAtk0 = Math.floor(hand.length / 2);
      if (nShi0 > remAtk0)
        return {koma: "し", why: "し攻め進行中 — 余剰のしを伏せて消費(し" + nShi0 + "枚>残り攻め" + remAtk0 + "回)"};
      if (o && o.mc && !o.noMC && (nShi0 === 2 || nShi0 === remAtk0) && hand.some(k => k !== "し") && (view.goshiHolders || []).some(h => team(h) === team(seat))) return {koma: "し", why: "5しの局のし攻め — しを1枚伏せて非しを残す(し" + nShi0 + "枚・残り攻め" + remAtk0 + "回)", src: "rule"}; if (o && o.mc && !o.noMC && nShi0 >= 2 && nShi0 === remAtk0 && hand.some(k => k !== "し") && !(view.goshiHolders || []).length) return {koma: "し", why: "し攻め継続 — 上がりは非しで打てるので、しを1枚伏せる(し" + nShi0 + "枚＝残り攻め" + remAtk0 + "回)", src: "rule"}; if (nShi0 >= 1) {
        const nonShi = hand.filter(k => k !== "し");
        if (nonShi.length) {
          const dispos = nonShi.filter(k => !["王", "飛", "角", "香"].includes(k));
          const pool = (dispos.length ? dispos : nonShi).slice();
          pool.sort((a, b) => POINTS[a] - POINTS[b]);
          return {koma: pool[0], why: "し攻め継続 — しを攻めに温存し非し(" + pool[0] + ")を伏せる(し" + nShi0 + "≦残り攻め" + remAtk0 + ")"};
        }
        return {koma: "し", why: "し攻め進行中 — 非し駒がなくしを伏せる"};
      }
    }
    if (rl >= 1 && isFirstAttackForMe(hist, seat) && (c["し"] || 0) >= 4)
      return {koma: "し", why: "し攻め発動 — し4枚以上はしを伏せて攻める(強ペア併存でも馬等の受けを温存)"};
    if (rl >= 1 && partnerSignaledShi(hist, seat) &&
        (canShiAttackC(c) || shouldShiAttack(hist, seat, c, view, st)) && (c["し"] || 0) >= 1) {
      const _c17block = SHI_PROTO >= 4 && shiCommitReleased(hist, seat);   // build v220.2(Q3・C-17): 中止後は相方のし合図に応答してしを伏せない
      if (_c17block) { SHI_PROTO4_DIAG.c17BuryBlock++; }
      else return {koma: "し", why: "相方のし合図に応答 — し攻めへ"};
    }
    // 【L1】個人定石の処分規則を伏せMCに置換
    if (rl === 1 && o && st) {
      const b1 = buryMC(st, view, o);
      if (b1) return b1;
    }
    // 通常: 王飛角香を保護し、し/馬を優先処分
    const nShi = c["し"] || 0;
    // 敵のし攻め進行中(敵チームのし攻め2回+)は、受けに必要なしを伏せず温存する
    const _eShiAtkCnt = hist.filter(x => x.act === "attack" && x.koma === "し" && team(x.seat) !== team(seat)).length;
    const _eShiPre = KEEP_SHI_ESHI &&
      _eShiAtkCnt >= 2 &&
      !(shiStarted(hist, seat) && !shiCommitReleased(hist, seat));   // build v220.0: C-17 中止後は敵し攻め中の し温存へ
    const _c13keep = SHI_PROTO >= 5 && _eShiPre && shiImmune(hist, seat, c);   // build v220.3(Q6・C-13): 敵の し攻め中は し免疫でも温存(敵の し を枯らす・逆し攻めに残す)
    if (_c13keep) SHI_PROTO5_DIAG.c13ImmuneKeep++;
    const enemyShiActive = _eShiPre && (SHI_PROTO >= 5 || !shiImmune(hist, seat, c));   // 段4以下: 自しで受け切れる(し免疫)なら温存不要→香を伏せず香連打ルールへ(従来)
    // し温存時の伏せ駒選択
    if (enemyShiActive && (c["し"] || 0) >= 1) {
      // モード2: 香優先(脅威はしなので香の温存価値が下がる)→香→孤立低点→馬→金銀 の順
      if (KEEP_SHI_ESHI === 2) {
        // 香は受け(し脅威)には不要だが攻めに有用(王切り不可)。人間相方との協力プレイで読み筋が分かりやすいよう香を温存し、
        // し・香以外の低点を伏せる。自己対戦では香伏せ比 z=-1.59 の微減だが、協力プレイの可読性を優先する方針。
        let nonShiKyo = hand.filter(k => k !== "し" && k !== "香");
        if (SHI_PROTO >= 6 && nonShiKyo.includes("王")) {   // build v220.4(Q12 rev.3・Sonar 2026-09-22): 敵の し攻め中の伏せでは王を伏せない。飛角金銀馬は従来どおり受けの見込みで選ぶ。王しか無ければ香、香も無ければ し を伏せる(終盤に し を温存する意味はない)
          SHI_PROTO6_DIAG.c13KeepBig++;
          nonShiKyo = nonShiKyo.filter(k => k !== "王");
          if (!nonShiKyo.length && !(c["香"] || 0)) return {koma: "し", why: "敵し攻め中 — 王は伏せず、ほかに伏せる駒がないのでしを伏せる", src: "rule"};
        }
        if (nonShiKyo.length) {
          if (BURY_COVER) {
            const d = buryCoverDecision(nonShiKyo, c, hist, seat);
            let why;
            if (d.degenerate) why = "敵し攻め中 — しと香を温存し" + d.koma + "を伏せる";
            else if (d.protectedKoma && c[d.koma] === 2) why = `敵し攻め中 — しと香を温存し、${d.koma}は2枚目を伏せて${d.protectedKoma}を受けに残す`;
            else if (d.protectedKoma) why = `敵し攻め中 — しと香を温存し、${d.protectedKoma}を受けに残し${d.koma}を伏せる`;
            else why = `敵し攻め中 — しと香を温存し受け被覆を優先して${d.koma}を伏せる`;
            return {koma: d.koma, why, src: "rule"};
          }
          const singles = nonShiKyo.filter(k => c[k] === 1);
          const pool = singles.length ? singles : nonShiKyo;
          pool.sort((a, b) => POINTS[a] - POINTS[b]);
          return {koma: pool[0], why: "敵し攻め中 — しと香を温存し" + pool[0] + "を伏せる", src: "rule"};
        }
        // し・香以外に伏せられる駒がなければ香を伏せる(最終手段)
        if ((c["香"] || 0) >= 1) return {koma: "香", why: "敵し攻め中 — 他に伏せ駒がなく香を伏せる", src: "rule"};
      }
      // モード1: MC評価で非し最良
      if (KEEP_SHI_ESHI === 1 && o && st && !o.noMC) {
        const bMC = buryMC(st, view, Object.assign({}, o, {buryExclude: "し"}));
        if (bMC && bMC.koma !== "し")
          return {koma: bMC.koma, why: "敵し攻め中 — しを温存し最良の非し駒を伏せる(MC)", src: "mc"};
      }
    }
    if (!enemyShiActive && (nShi >= 2 && nShi <= 3)) {
      const _c11keep = SHI_PROTO >= 4 && shiCommitLive(hist, seat, st);   // build v220.2(Q4・C-11/C-13): コミット中は敵のし攻め中でなくても余剰整理でしを伏せない
      if (_c11keep) { SHI_PROTO4_DIAG.c11BuryKeep++; }
      else return {koma: "し", why: "余剰のしを整理"};
    }
    // 馬ペア温存: 馬が2枚以上かつしがある時は、馬を崩さずし処分へ回す (ペアを相方への合図に残す)
    const keepUmaPair = BURY_PAIR_SHI && (c["馬"] || 0) >= 2 && nShi >= 1;
    // 馬攻めが既に通った等で敵が馬を受けられない(=攻めに使える安全牌)なら、馬を伏せ対象から外す。
    // 「受け手が多い」の静的定石を、馬攻め通過という動的証拠で上書きする(し免疫と同型の修正)。
    const umaSafe = umaSafeToAttack(hist, seat, c);
    if (!keepUmaPair && !umaSafe && (c["馬"] || 0) >= 1)
      return (o && o.mc && !o.noMC && hand.length === 4 && nShi === 1) ? {koma: "し", why: "伏せ4枚 — 馬は残し、1枚のしを伏せる"} : {koma: "馬", why: "馬の処分 — 受け手が多く伏せの定石"};
    if (!enemyShiActive && (nShi >= 1) && o && o.mc && !o.noMC && hand.length === 8 && Object.keys(c).filter(k => k !== "し" && k !== "王" && c[k] >= 2).length >= 2 && Object.keys(c).some(k => k !== "し" && k !== "王" && c[k] >= 3)) { const _e2 = ["馬", "金", "銀", "香"].find(k => c[k] === 2); if (_e2) return {koma: _e2, why: "伏せ8枚 — しを残し、3枚以上ある駒も残して、2枚の" + _e2 + "を1枚伏せる"}; } if (!enemyShiActive && (nShi >= 1) && !(o && o.mc && !o.noMC && hand.length === 8 && Object.keys(c).filter(k => k !== "し" && k !== "王" && c[k] >= 2).length >= 2) && !(o && o.mc && !o.noMC && hand.length === 6 && nShi <= 2 && (hist.filter(h => h.koma === "し" && (h.act === "attack" || h.act === "receive")).length >= 2 || (c["王"] || 0) === 0))) return {koma: "し", why: "しの処分"};   /* v230.0 B6: 伏せ 6 枚で し 2 枚以下・場に し 2 枚以上か王なしなら し を残す(強いの一番上の判断だけ) */
    const nonProtAll = hand.filter(k => !["王", "飛", "角", "香"].includes(k));
    let nonProt = nonProtAll.filter(k => !komaSafeToAttack(hist, seat, c, k));   // 攻め安全牌(馬/金/銀等)は伏せず温存
    if (!nonProt.length && nonProtAll.length && BRY_KYO && (c["香"] || 0) >= 1 && !komaSafeToAttack(hist, seat, c, "香")) return {koma: "香", why: "攻め安全牌(" + [...new Set(nonProtAll)].join("・") + ")を攻めに残し、敵に受けられうる香を伏せる"};   /* v220.47 BRY(Sonar 11-04): 保護しない駒が全部攻め安全牌なら、それを伏せずに受けられうる香を伏せる */ if (!nonProt.length) nonProt = nonProtAll;   // 全て安全 → 従来通り最安値を伏せる
    if (nonProt.length) {
      if (BURY_COVER) {
        const d = buryCoverDecision(nonProt, c, hist, seat);
        let why;
        if (d.degenerate) why = `${d.hadSingles ? "孤立した" : ""}${d.koma}の処分 — 王飛角香と攻め安全牌を温存`;
        else if (d.protectedKoma && c[d.koma] === 2) why = `受けを広く — ${d.koma}は2枚目を伏せ、敵の攻めやすい${d.protectedKoma}を受けに残す`;
        else if (d.protectedKoma) why = `受けを広く — 敵の攻めやすい${d.protectedKoma}を受けに残し${d.koma}を伏せる`;
        else why = `受けを広く — 受け被覆を優先し${d.koma}を伏せる`;
        return {koma: d.koma, why};
      }
      const singles = nonProt.filter(k => c[k] === 1);
      const pool = singles.length ? singles : nonProt;
      pool.sort((a, b) => POINTS[a] - POINTS[b]);
      return {koma: pool[0], why: `${singles.length ? "孤立した" : ""}${pool[0]}の処分 — 王飛角香と攻め安全牌を温存`};
    }
    if ((c["香"] || 0) >= 3) {
      for (const k of ["飛", "角"]) if ((c[k] || 0) >= 1)
        return {koma: k, why: "香3枚 — 香連打のため" + k + "を伏せる"};
      if ((c["王"] || 0) >= 1) return {koma: "王", why: "香3枚 — 香連打のため王を伏せる"};
    }
    if ((c["香"] || 0) >= 1) return {koma: "香", why: "余剰の香を伏せる"};
    const sorted = hand.slice().sort((a, b) => POINTS[a] - POINTS[b]);
    return {koma: sorted[0], why: "最小コストの駒を伏せる"};
  }
  // 例外(b): しを打つと敵が確実に受け上がりするか(100%確度のみ)。
  // 未見の非し駒が0(隠れ駒は全てし) かつ 敵の誰かがリーチ(残2) → その2枚はしし → しで受けて最後のしで攻めて上がる(規範 C-08 例外 B・v1.4)。
  function shiUkiagariCertain(view) {
    const u = unseenCounts(view.hand, view.hist);
    for (const k in u) { if (k !== "し" && u[k] > 0) return false; }
    const seat = view.seat;
    return SEATS.some(s => team(s) !== team(seat) && view.sizes[s] === 2);   /* v220.45 UAG: 敵がリーチ(残り2枚)で見えない駒が全部し → その2枚はしし → しで受けて最後のしで攻めて上がる。前の「残1で受け上がり」(上の注釈)はルールに無い */
  }
  // [協力/可読性] 符丁honesty強制: ペアを持たないのに早い単独 金/銀/馬/香 を攻めると、人間相方が定石
  // (早い単独金銀馬=ペア / 序盤香=香2)で誤読する。ペア未保有の早期signal駒を候補から除く(代替がある時のみ)。
  function honestSignalFilter(cands, c, hist) {
    if (!cands || cands.length <= 1) return cands;
    const myAc = totalAttackCount(hist) + 1;
    const bad = k => (((k === "金" || k === "銀" || k === "馬") && myAc <= 4) || (k === "香" && myAc <= 8)) && (c[k] || 0) < 2;
    const keep = cands.filter(k => !bad(k));
    return keep.length >= 2 ? keep : cands; // 正直フィルタは選好であって単独指定はしない(2026-07-03): 1択に潰れる場合はMC比較へ委ねる
  }
  function attackChoice(st, seat, view, o) {
    const hand = view.hand, c = counter(hand), hist = view.hist;
    if (hand.length === 1) return {koma: hand[0], why: "最後の1枚 — 攻めで上がり"};
    const rl = (o && o.noMC) ? 2 : RULE_LEVEL;   // ロールアウト内は常に全規則
    // 【L0】全合法手のMC比較 (定石フィルタなし)
    if (rl === 0 && o && o.attackMC && !o.noMC && hand.length >= 2) {
      let cands0 = [...new Set(legalAttacks(hand, hist, seat))];
      if (UNCUT_ATK_AVOID) { const sf0 = cands0.filter(k => !enemyLikelyHoldsUncut(hist, seat, c, k)); if (sf0.length) cands0 = sf0; }
      if (cands0.length === 1) return {koma: cands0[0], why: "唯一の合法攻め", src: "mc"};
      if (cands0.length >= 2) {
        const b = attackMC(st, seat, view, cands0, o);
        if (b !== null && hand.includes(b))
          return {koma: b, why: "MC評価(定石なし) — 全合法手の決定化比較", src: "mc"};
      }
    }
    // し攻め継続(コミット): 一旦しで攻めた(iAttackedShi)ら、かかり応え・香連打・王ペア等に逸れず
    // しで攻め続ける。例外(a)ソルバー確定上がりはpolicyActionで本関数より上位に解決済み。
    // 例外(b)しを打つと敵が確実に受け上がりする時のみ続行しない。
    // コミットは「本物のし攻め」shiStartedで判定する(不具合修正2026-06)。旧iAttackedShiはごめんなさいのし
    // 単発や相方の非し拒否(shiStarted=false)でも誤コミットしていた。
    const _shiCommitted = (SHI_COMMIT_REAL ? shiStarted(hist, seat) : iAttackedShi(hist, seat)) && !shiCommitReleased(hist, seat);   // build v220.0: C-17 の中止
    if (rl >= 1 && SHI_KYO_FIX && SHI_COMMIT && _shiCommitted && (c["し"] || 0) >= 1 &&
        !(st.rejShi && st.rejShi[seat]) && legalAttacks(hand, hist, seat).includes("し") &&
        !shiUkiagariCertain(view))
      return {koma: "し", why: "し攻め継続(コミット) — 一旦開始した本物のし攻めは途中拒否せず続行"};
    // 騙し香: 1巡目は香で攻め (王ペアを隠した奇襲) 【個人定石: L2のみ】
    // M-13(Planner裁定): engine B(coop/honest)の設計上のアイデンティティは「常に正直」。
    // honestSignalFilterはCOOP_SIGNAL非依存で無条件適用されるため、この分岐もCOOPゲートではなく
    // 恒偽ガードで無条件に無効化する(COOP_SIGNAL依存にすると研究モードB=honestの汚染が直らない)。
    if (false && rl >= 2 && isFirstAttackForMe(hist, seat) && damashiKyouAttackPhase(view) &&
        kyouMixDraw(myFirstBuryIdx(hist, seat), seat))
      return {koma: "香", why: "騙し香 — 王ペアを隠して香で誘う"};
    // build v220.2(Q5・C-04・SHI_PROTO >= 4): し受け直後の攻めはC-04の符丁がかかり応えより優先(M5bの残も1件)
    if (SHI_PROTO >= 4) {
      const c04w = shiProtoC04Want(view, c);
      if (c04w === "し" && (c["し"] || 0) >= 1 && legalAttacks(hand, hist, seat).includes("し") && !shiUkiagariCertain(view)) {   /* v243.0 C08: 敵が確実に し で受けて上がる時は し で攻めない(C-08) */
        SHI_PROTO4_DIAG.c04AtkPriority++;
        return {koma: "し", why: "C-04優先(SHI_PROTO段4) — し受け直後は乗った符丁のためかかり応えより先にしで攻める"};
      }
    }
    // かかり応え: 相方の金銀馬香攻めと同駒で攻める (チーム占有3/4の符丁)
    const kakari = rl >= 1 ? kakariGotae(view) : null;
    if (kakari !== null && (c[kakari] || 0) >= 1)
      return {koma: kakari, why: `かかり応え — 相方の${kakari}に同駒で応じる符丁`};
    // 香連続攻め (3枚は無条件 / 2枚は安全判定つき) 【個人定石: L2のみ】
    if (rl >= 2 && shouldKyouAttack(view, c) && (c["香"] || 0) >= 1)
      return {koma: "香", why: "香連打 — 王切り不可の香で主導権を握る"};
    // 王ペアは2巡目以降に連続攻めで上がりに行く 【個人定石: L2のみ】
    if (rl >= 2 && (c["王"] || 0) === 2 && !isFirstRound(hist))
      return {koma: "王", why: "王ペア — 2巡目以降は王連打で上がりに行く"};
    // し攻めスタート確定
    if (rl >= 1 && shiStarted(hist, seat) && (c["し"] || 0) >= 1 && !(st.rejShi && st.rejShi[seat]) && !shiCommitReleased(hist, seat) && !shiUkiagariCertain(view))   /* v243.0 C08: 上の「し攻め継続(コミット)」と同じ守り */
      return {koma: "し", why: "し攻め進行中 — 続行"};
    // 味方し合図への応答 (し3枚での参加拡張つき)
    if (rl >= 1 && partnerSignaledShi(hist, seat) && isFirstAttackForMe(hist, seat) && !shiCommitReleased(hist, seat) && !shiUkiagariCertain(view)) {   /* v243.0 C08: C-08 の守り */   // build v220.0: C-17 中止後は参加しない
      const teamOkSig = shouldShiAttack(hist, seat, c, view, st);
      if (teamOkSig || canShiAttackC(c))
        return {koma: "し", why: (teamOkSig && !canShiAttackC(c))
          ? "相方のし合図に応答(チーム合計) — し攻め参加" : "相方のし合図に応答 — し攻め参加"};
      if ((c["し"] || 0) >= 3 &&
          !["金", "銀", "馬", "香", "飛", "角"].some(k => (c[k] || 0) >= 2))
        return {koma: "し", why: "相方のし合図 — し3枚・ペアなしで参加"};
    }
    // 【し攻め継続】自陣のし攻め確定 かつ 敵のし枯渇(信念推定)時のみ、し枚数不問でし攻めを継続。
    // 勝っているし攻めだけ継続し、勝っていない局面では非し切替の余地を残す。
    if (rl >= 1 && shiStarted(hist, seat) && !shiCommitReleased(hist, seat) && (c["し"] || 0) >= 1 && enemyShiExhausted(hist, seat, c) &&
        [...new Set(legalAttacks(hand, hist, seat))].includes("し") && !shiUkiagariCertain(view))   /* v243.0 C08: C-08 の守り */
      return {koma: "し", why: "し攻め継続 — 敵のし枯渇(信念推定)で確定勝ち筋、しで攻め続ける"};
    // build v220.4(Q11・C-13 逆し攻め): 敵の し攻めを受け続けて枯らした後は、自軍が し攻めに転じる(自軍が未開始で し を持つとき)
    if (SHI_PROTO >= 6 && rl >= 1 && !shiStarted(hist, seat) && shiStarted(hist, nextSeat(seat)) && (c["し"] || 0) >= 1 &&
        enemyShiExhausted(hist, seat, c) && [...new Set(legalAttacks(hand, hist, seat))].includes("し") && !shiUkiagariCertain(view)) {   /* v243.0 C08: C-08 の守り */
      SHI_PROTO6_DIAG.c13Reverse++;
      return {koma: "し", why: "逆し攻め(C-13) — 敵のし が枯れた(推定)ので、しで攻めに転じる"};
    }
    // し攻め拒否の二段: 拒否の受け直後は非しで攻めて「し薄」を確定させる
    if (rl >= 1 && SHI_KYO_FIX && (st.rejShi && st.rejShi[seat]) && ((o && o.noMC) || shiProtoC04Want(view, c) === "非し")) {   /* v220.51 REJ: 二段は し受けの直後の攻めだけ(C-04 (c))。ロールアウトは今のまま */
      let legalNon = [...new Set(legalAttacks(hand, hist, seat))].filter(k => k !== "し");
      // 王ペア秘匿: 非王の非し手があれば王を除外し王ペアを温存（安易な王で2枚を晒さない）
      if (SHI_REJ_OU_HIDE && legalNon.some(k => k !== "王")) legalNon = legalNon.filter(k => k !== "王");   if (o && o.attackMC && !o.noMC && hand.length >= 2 && (hand.length <= 4 || (hand.length === 5 && o.dd && SEATS.reduce((_a, _s) => _a + st.hands[_s].length, 0) <= (o.ddLimit || 16))) && legalNon.length >= 2) { const _bm = attackMC(st, seat, view, legalNon, o); if (_bm !== null && hand.includes(_bm)) return {koma: _bm, why: "し攻め拒否の二段 — し以外の中からMC評価で最良", src: "mc"}; }   /* v220.51 REJ */
      if (legalNon.length) {
        const pairs = legalNon.filter(k => (c[k] || 0) >= 2);
        if (pairs.length) {
          pairs.sort((a, b) => POINTS[b] - POINTS[a]);
          return {koma: pairs[0], why: "し攻め拒否の二段 — ペアの非しで切り替え"};
        }
        legalNon.sort((a, b) => POINTS[a] - POINTS[b]);
        return {koma: legalNon[0], why: "し攻め拒否の二段 — 王ペアを温存し非しで切り替え"};
      }
    }
    // し攻め継続(チーム合計): shiStartedが不成立のまま流れた局面(2巡目以降)でも、チームし合計
    // (自分の実枚数+相方推定)がしきい値以上ならしで攻め続ける。isFirstAttackForMeの手番は
    // 直後の自発し攻め(既存canShiAttackC判定)に委ね、ここでは対象外にして重複発火を避ける。
    // レビューM-2対応: 既存の「し攻め継続(コミット)」と同様、敵が残り1枚でしを受けて確実に
    // 上がる局面(shiUkiagariCertain)ではしを打たないガードを追加(1手で局を献上するのを防ぐ)。
    if (rl >= 1 && !isFirstAttackForMe(hist, seat) && !(st.rejShi && st.rejShi[seat]) && !shiCommitReleased(hist, seat) &&
        shouldShiAttack(hist, seat, c, view, st) &&
        [...new Set(legalAttacks(hand, hist, seat))].includes("し") &&
        !shiUkiagariCertain(view)) {
      const pShiT2 = estimatePartnerShi(hist, seat, c, view, st);
      return {koma: "し", why: "し攻め継続(チーム合計) — チームし合計" + ((c["し"] || 0) + pShiT2) +
        "枚(自" + (c["し"] || 0) + "+相方推定" + pShiT2 + ")で継続"};
    }
    // 自発し攻め
    if (o && o.mc && !o.noMC && rl >= 1 && isFirstAttackForMe(hist, seat) && (view.goshiHolders || []).includes(partnerOf(seat)) && !(st.rejShi && st.rejShi[seat]) && !shiCommitReleased(hist, seat) && shouldShiAttack(hist, seat, c, view, st) && [...new Set(legalAttacks(hand, hist, seat))].includes("し") && !shiUkiagariCertain(view)) return {koma: "し", why: "5しの相方とのし攻め — 最初の攻めでチームし合計" + ((c["し"] || 0) + estimatePartnerShi(hist, seat, c, view, st)) + "枚(自" + (c["し"] || 0) + "+相方" + estimatePartnerShi(hist, seat, c, view, st) + ")", src: "rule"}; if (rl >= 1 && isFirstAttackForMe(hist, seat) && !shiCommitReleased(hist, seat) &&   // build v220.0: C-17 中止後は発動しない
        (canShiAttackC(c) || (view.parent === seat && canShiAttackAfterBuryC(c))) && !shiUkiagariCertain(view))   /* v243.0 C08: C-08 の守り */
      return {koma: "し", why: "し攻め発動 — し4枚・ペアなしで局面支配"};
    // 【拡張符丁】王持ち合図のし (送り手)
    if (ouOn(seat) && (c["王"] || 0) >= 1 && (c["し"] || 0) >= 1 && (c["し"] || 0) <= 3 &&
        !shiStarted(hist, seat) && !partnerSignaledShi(hist, seat) &&
        ouSignalContextNow(hist, seat) &&
        !(OU_SIG_SHI_GUARD && enemyLikelyHoldsUncut(hist, seat, c, "し")) && !(SEATS.some(s => team(s) !== team(seat) && view.sizes[s] === 2) && (unseenCounts(view.hand, view.hist)["し"] || 0) > 0))   /* v220.45 UAG: 残り2枚(リーチ)だけ。次の注釈の「残り1枚は受け上がり」はルールに無い */   /* v220.44 OSR: 敵が残り2枚以下で見えないしがあれば、しを受けて上がられる(残り2枚は受けて攻め・残り1枚は受け上がり)ので合図を見送る(C-14・C-08・K-19) */   // 敵がし攻め中(受け可)なら合図を見送り主導権保持
      return {koma: "し", why: "王持ちの合図 — しを早捨てし王での高得点上がりへ", src: "rule"};
    // ごめんなさいのし (相方が王持ち合図済みならしを温存して送らない)
    { const _bb = rl >= 1 && BRB_BIG ? baraBigPick(view, c, hand) : null; if (_bb) return {koma: _bb, why: "バラバラの合図 — ペア無し・大駒1枚の手は、その大駒で攻めて相方に伝える(§1・v1.4)", src: "rule"}; }   /* v220.46 BRB */ if (rl >= 1 && shouldGomenShi(view, c) && !shiCommitReleased(hist, seat) && !(ouOn(seat) && partnerSignaledOu(hist, partnerOf(seat))))   // build v220.0: C-17 中止後は送らない。v242.0: 下の恒真の守り（v151 の注）を消した（shouldGomenShi の下では ouSigAvoidNow が恒に偽・docs/exp_DC/PLAN_PREREG_死んだコードの整理3_v242.0.md）
      return {koma: "し", why: "ごめんなさいのし — バラバラの手を味方に誤読させない"};
    // ペア信号 (1巡目): 金銀馬ペアを持つ1巡目は、通りやすい単騎(角・飛等)でなくペアを攻めて「ペアあり」を
    // 相方へ伝える(単騎先導=「バラバラ」の偽信号を防ぐ)。敵リーチ時は生存優先(ベタオリ)のため適用外。
    const _enemyReach = view.sizes && SEATS.some(s => team(s) !== team(seat) && view.sizes[s] <= 2);
    const _signalPairs = (rl >= 1 && PAIR_SIGNAL && isFirstAttackForMe(hist, seat) && !_enemyReach)
      ? ["金", "銀", "馬"].filter(k => (c[k] || 0) >= 2 && legalAttacks(hand, hist, seat).includes(k))
      : [];
    const _forcePairLead = _signalPairs.length > 0;
    let _pairSignalActive = false;
    // ペアワイズ反事実+UCB1層 (手駒2〜4枚・候補2つ以上)
    if (o && o.attackMC && !o.noMC && hand.length >= 2 && (hand.length <= 4 || (hand.length === 5 && o.dd && SEATS.reduce((_a, _s) => _a + st.hands[_s].length, 0) <= (o.ddLimit || 16)) || rl < 2)) {   /* v220.52 MC5: 手駒 5 枚も総駒が全読みの範囲なら MC(受けの MC は 6 枚まで) */
      let cands = attackCandidates(view, c);
      if (shiCommitReleased(hist, seat)) { const nz = cands.filter(k => k !== "し"); if (nz.length && nz.length < cands.length) { SHI_PROTO_DIAG.atkFilter++; cands = nz; } }   // build v220.0: C-17 中止後は し で攻めない
      if (SHI_PROTO >= 3) { const w = shiProtoC04Want(view, c); if (w) { const nz = w === "し" ? cands.filter(k => k === "し") : cands.filter(k => k !== "し"); if (nz.length && nz.length < cands.length) { SHI_PROTO3_DIAG.c04Atk++; cands = nz; } } }   // build v220.1: C-04 の符丁の意味
      // [UNCUT除外を撤廃] 敵保有の香/し除外はDD/MCの最適手(テンポ捨て・同駒上がり布石等)を粗いハードルールで奪い勝率を下げるため削除（本番head-to-head検証: 撤廃で +1.9点/deal, z=4.28）
      if (ouOn(seat) && (c["し"] || 0) < 4 && cands.includes("し") && hist.filter(h => h.koma === "王" && (h.act === "attack" || h.act === "receive")).length < 2 &&   /* v220.51 OSA: 王が2枚出ていれば偽信号にならない。下の置き換えは残りが 2 つ以上のときだけ(1 つに潰して MC を飛ばさない) */
          (partnerSignaledOu(hist, partnerOf(seat)) ||
           (!(c["王"] || 0) && ouSigAvoidNow(hist, seat)))) {   // v151: 偽信号回避を読み手側と一致(OU_SIG_MIRROR)
        const rest = cands.filter(k => k !== "し");
        if (rest.length >= 2) cands = rest;     // 相方の合図→温存 / 王なし→偽信号の回避
      }
      if (_forcePairLead) { const pp = cands.filter(k => (c[k] || 0) >= 2); if (pp.length) cands = pp; }
      if (!_enemyReach) cands = honestSignalFilter(cands, c, hist);
      if (cands.length >= 2) {
        const best = attackMC(st, seat, view, cands, o);
        if (best !== null && hand.includes(best))
          return {koma: best, why: "MC評価 — 決定化のペアワイズ比較で最良", src: "mc"};
      }
    }
    // フォールバック: 占有率スコア (m/(m+o)·王切不可1.3·複数1+0.2m)
    const remaining = remainingByType(hand, hist);
    const nonOu = hand.filter(k => k !== "王");
    if (!nonOu.length) return {koma: "王", why: "王のみ — 王で攻める"};
    let cfb = [...new Set(nonOu)].filter(k => !(k === "し" && (c[k] || 0) === 1));
    if (!cfb.length) cfb = [...new Set(nonOu)];
    if (shiCommitReleased(hist, seat)) { const nz = cfb.filter(k => k !== "し"); if (nz.length && nz.length < cfb.length) { SHI_PROTO_DIAG.atkFilter++; cfb = nz; } }   // build v220.0: C-17 中止後は し で攻めない
    if (cfb.includes("し") && shiUkiagariCertain(view)) { const nz = cfb.filter(k => k !== "し"); if (nz.length) cfb = nz; else if (legalAttacks(hand, hist, seat).includes("王")) return {koma: "王", why: "C-08 — 敵が確実に し で受けて上がるので、し でなく王で攻める", src: "rule"}; }   /* v243.0 C08: 占有率の後ろ盾でも し を候補から外す(下の C-04 の絞りより先)。し のほかが王だけなら王で攻める */
    if (SHI_PROTO >= 3) { const w = shiProtoC04Want(view, c); if (w) { const nz = w === "し" ? cfb.filter(k => k === "し") : cfb.filter(k => k !== "し"); if (nz.length && nz.length < cfb.length) { SHI_PROTO3_DIAG.c04Atk++; cfb = nz; } } }   // build v220.1: C-04 の符丁の意味
    // [UNCUT除外を撤廃 (旧 #2修正 をリバート)] enemyLikelyHoldsUncut は「敵が一度でも露呈+未見>0」で発火する
    // 粗い述語で過剰除外し、実枚数を見る占有率スコア(m/(m+o)·1.3)の判断を上書きして損なう。本番head-to-head検証で
    // 撤廃が有益と確認 (per-deal +1.9点 z=4.28 / 150点先取マッチ 53.8% z=2.41)。コスト: NPS約20%低下。
    if (ouOn(seat) && (c["し"] || 0) < 4 && cfb.includes("し") &&
        (partnerSignaledOu(hist, partnerOf(seat)) ||
         (!(c["王"] || 0) && ouSigAvoidNow(hist, seat)))) {   // v151: 偽信号回避を読み手側と一致(OU_SIG_MIRROR)
      const rest = cfb.filter(k => k !== "し");
      if (rest.length) cfb = rest;         // 相方の合図→温存 / 王なし→偽信号の回避
    }
    // 最後の香ガード
    if ((c["香"] || 0) === 1 && cfb.includes("香") && hand.length > 2 && dangerousLastKyou(view, o)) {
      const others = cfb.filter(k => k !== "香");
      if (others.length) cfb = others;
    }
    // ペア信号: 1巡目に金銀馬ペアがあれば候補をペアに限定し、単騎先導の偽信号を防ぐ
    let _excludedSingles = [];
    if (_forcePairLead) { const pp = cfb.filter(k => (c[k] || 0) >= 2); if (pp.length) { _excludedSingles = cfb.filter(k => (c[k] || 0) < 2); cfb = pp; } }
    if (!_enemyReach) cfb = honestSignalFilter(cfb, c, hist);
    // 【拡張】危険度モデル (麻雀ベタオリ): 敵が残2枚=受ければ受け→最終攻めで即上がりの致死文脈。
    // 超幾何分布でリーチ敵がその駒を保有する確率 (王切り込み) を閉形式計算し、占有率×生存確率で順位付け。
    let dangerP = null, betaori = false;
    if (o && o.danger && cfb.length > 1 && view.sizes) {
      const lethalSeats = SEATS.filter(s2 => team(s2) !== team(seat) && view.sizes[s2] === 2);
      if (lethalSeats.length) {
        const un = unseenMinusPartner(unseenCounts(view.hand, hist), seat, hist);
        let T = 0;
        for (const k in un) T += Math.max(0, un[k]);
        if (T >= 2) {
          // P(2枚の手にu枚在庫の駒が1枚以上) = 1 - C(T-u,2)/C(T,2)
          const pHold = u => {
            const uu = Math.max(0, Math.min(u, T));
            return 1 - ((T - uu) * (T - uu - 1)) / (T * (T - 1));
          };
          const pOu = pHold(un["王"] || 0);
          dangerP = {};
          for (const k of cfb) {
            let p = pHold(un[k] || 0);
            if (!UNCUTTABLE.has(k)) p = Math.min(1, p + pOu * (1 - p));
            dangerP[k] = 1 - Math.pow(1 - p, lethalSeats.length);   // 複数リーチ敵の近似合成
          }
          betaori = true;
        }
      }
    }
    const score = k => {
      const m = c[k] || 0, ot = remaining[k] || 0;
      if (m + ot === 0) return 0;
      return m / (m + ot) * uncutBonus(k, ot) * (1 + 0.2 * m);
    };
    // 受けられ減点: リーチ文脈(dangerP)でなくても、敵が受けられる確率で占有率を割り引く。
    // build v110(段階5): コーチ専用(o.recvRisk、AI自己対戦のtierOptsには未付与=勝率不変)の
    // この確率推定を、枚数読み(komaLedger)ベースの席別偏在推定に置換する。
    let recvP = null;
    if (RECV_RISK_DISCOUNT && o && o.recvRisk && !dangerP && cfb.length > 1 && view.sizes) {
      const oppSig = new Set(pairAttackEvidence(view).filter(e => team(e.seat) !== team(seat)).map(e => e.koma));
      if (COUNT_RECVP) {
        const L = komaLedgerMaybeRefine(st, seat, view, komaLedger(view), o);
        recvP = {};
        for (const k of cfb) {
          let p = pEnemyReceives(L, seat, k);
          if (oppSig.has(k)) p = Math.max(p, 0.92);          // 敵がペア合図 ⟹ ほぼ確実に受けられる
          recvP[k] = p;
        }
      } else {
        // 旧来のunseenMinusPartnerベース閉形式(ロールバック用・COUNT_RECVP=false時)
        const unP = unseenMinusPartner(unseenCounts(view.hand, hist), seat, hist);
        const oppN = SEATS.filter(s2 => team(s2) !== team(seat)).reduce((acc, s2) => acc + (view.sizes[s2] || 0), 0);
        let Tp = 0; for (const kk in unP) Tp += Math.max(0, unP[kk] || 0);
        if (oppN > 0 && Tp >= oppN) {
          // P(敵oppN枚の中に駒xが1枚以上) = 1 - C(Tp-ux, oppN)/C(Tp, oppN)
          const noneRatio = ax => { let r = 1; for (let i = 0; i < oppN; i++) { const nu = Tp - ax - i; if (nu <= 0) return 0; r *= nu / (Tp - i); } return r; };
          const pKing = 1 - noneRatio(Math.max(0, unP["王"] || 0));
          recvP = {};
          for (const k of cfb) {
            let p = 1 - noneRatio(Math.max(0, unP[k] || 0));   // 敵が同駒kを保有
            if (!UNCUTTABLE.has(k)) p = p + pKing * (1 - p);   // 王切りで受けられる分(香・しは王切り不可)
            if (oppSig.has(k)) p = Math.max(p, 0.92);          // 敵がペア合図 ⟹ ほぼ確実に受けられる
            recvP[k] = p;
          }
        }
      }
    }
    // build v157(攻め矛盾Phase2・D2案:通率バンド絞り込み, PLAN_攻め占有率推奨と通る目安の矛盾修正_Fable5.md §4):
    // Phase0診断で参照オラクル一致率(判定木のG1)は本問題の局面群では測定手法自体が高ノイズと判明した
    // ため(同一手法を効力違いで走らせても一致率61〜80%)、mixed-engine A/Bを最終ゲートとして採用する。
    // バッジと同一の台帳(plain komaLedger、maybeRefineではない)で通り確率を求め、最良候補から
    // ATK_BAND_TH以内の候補のみに絞り込んでから占有率で選ぶ(戦略的価値=score()は温存しつつ、
    // 明確に受けられやすい候補だけを除外する)。o.atkBand未設定(既定)ならこのブロックは無効化され
    // NULL等価。tierOpts(strong)とadviceOptsに同一付与し三者一致を維持する(appブロック側で設定)。
    let recvB = null;
    const ATK_BAND_TH = 0.25;
    if (o && o.atkBand && !dangerP && !recvP && cfb.length > 1 && view.sizes) {
      let LB = null; try { LB = komaLedger(view); } catch (e) { LB = null; }
      if (LB) {
        const rb = {};
        let okB = true;
        for (const k of cfb) { try { rb[k] = pEnemyReceives(LB, seat, k); } catch (e) { okB = false; break; } }
        if (okB) {
          const minB = Math.min(...cfb.map(k => rb[k]));
          const survivors = cfb.filter(k => rb[k] <= minB + ATK_BAND_TH);
          if (survivors.length) { cfb = survivors; recvB = rb; }
        }
      }
    }
    // 敵がし攻め中(≥SHI_ATK_AVOID_MIN)かつし枯渇でない＝しで攻ぐと相手に受けられ手番を渡す。
    // 自分がし攻め中(shiStarted)は継続側ルールが上位で解決済みなので、ここでは非し攻め文脈のみ対象。
    const enemyShiAtkActive = SHI_ATK_AVOID &&
      hist.filter(x => x.act === "attack" && x.koma === "し" && team(x.seat) !== team(seat)).length >= SHI_ATK_AVOID_MIN &&
      !shiStarted(hist, seat) && !enemyShiExhausted(hist, seat, c);
    const eff = k => {
      let v = dangerP ? score(k) * (1 - dangerP[k])
            : recvP ? score(k) * (1 - RECV_RISK_W * recvP[k])
            : score(k);
      if (enemyShiAtkActive && k === "し") v *= SHI_ATK_AVOID_FACTOR;   // し攻め相手にし攻めを回避
      return v;
    };
    // build v157: recvBが有効(o.atkBand)なときのみ、eff同値のタイブレークを「手駒配列順」から
    // 「通り確率recvB昇順→POINTS降順」に変更する(共通要件・D1/D2/D4共通仕様)。
    // recvB===nullの既定時はこの節は常に0を返し、Array.sortの安定ソートで従来の並び順を完全維持
    // する(NULL等価性を壊さない)。
    cfb.sort((a, b) => (eff(b) - eff(a)) || (recvB ? ((recvB[a] - recvB[b]) || (POINTS[b] - POINTS[a])) : 0));
    if (_forcePairLead && _excludedSingles.length) _pairSignalActive = _excludedSingles.some(k => score(k) > score(cfb[0]));
    // build v156(攻め矛盾Phase1・PLAN_攻め占有率推奨と通る目安の矛盾修正_Fable5.md §2-1):
    // 占有率フォールバック由来であることをappブロックが判別できるよう src:"occ" を付与する
    // (koma/whyの選択ロジックには一切影響しない、戻り値への追記のみ)。
    return {koma: cfb[0], src: "occ",
      why: (betaori ? `ベタオリ — 敵リーチ(残2枚)。通る確率${((1 - dangerP[cfb[0]]) * 100).toFixed(0)}%の${cfb[0]}を選択・` : "") +
        `占有率${(score(cfb[0])).toFixed(2)}${betaori ? "" : `で${cfb[0]}が最有力`}` +
        (recvP && !betaori ? `（敵の受け確率${(recvP[cfb[0]] * 100).toFixed(0)}%を加味して選択）` : "") +
        (recvB ? `（通り目安が近い候補${ATK_BAND_TH * 100}pt以内に絞り込んだ上で占有率が最有力）` : "") +
        (enemyShiAtkActive && cfb[0] !== "し" ? "（敵し攻め中 — し攻めを回避し非しを優先）" : "") +
        (_pairSignalActive ? "（1巡目ペア信号 — 単騎を除外しペアで先導）" : "")};
  }
  // K2v6r_Refined.decide_receive (Python v951_goshi L780-882) の忠実移植
  function teamAttacks(hist, seat) {
    const p = partnerOf(seat);
    return hist.filter(h => h.act === "attack" && (h.seat === seat || h.seat === p));
  }
  function shiStarted(hist, seat) {
    const ta = teamAttacks(hist, seat);
    if (!(ta.length >= 2 && ta[0].koma === "し" && ta[1].koma === "し")) return false;
    // し攻め拒否: 前提に相方のしが含まれ、その相方が後に非しで攻めていたら読みを撤回
    // (ごめんなさいのし と し攻め開始 は相方の2攻め目でしか区別できない)
    if (SHI_KYO_FIX) {
      const p = partnerOf(seat);
      if (ta[0].seat === p || ta[1].seat === p) {
        for (const h of hist)
          if (h.seat === p && h.act === "attack" && h.koma !== "し") return false;
      }
    }
    return true;
  }
  function canShiAttackC(c) {
    if ((c["し"] || 0) < 4) return false;
    const fourPair = ["金", "銀", "馬", "香"].filter(k => (c[k] || 0) >= 2).length;
    const rarePair = ["飛", "角"].filter(k => (c[k] || 0) >= 2).length;
    return fourPair === 0 && rarePair === 0;
  }
  // 【敵し枯渇の信念推定】相方のし攻め参加から相方のし保有を推定し、未見しから差し引いて
  // 敵チームの残りし(現在手駒)期待値を出す。≤0なら敵はしで受けられない=し攻めは確定勝ち筋。
  //   未見し = 10 − 自分のし − 場に出たし
  //   相方の現在し ≈ 推定保有(し攻めなら≈4) − 相方が場に出したし  (未見しを上限にクリップ)
  //   敵し = 未見し − 相方の現在し  (伏せ札は敵手駒でないが不可視なので無視＝敵しを過大評価する保守側)
  function enemyShiExhausted(hist, seat, c) {
    const revealedShi = hist.filter(h => h.koma === "し").length;
    const unseenShi = 10 - (c["し"] || 0) - revealedShi;
    if (unseenShi <= 0) return true;                 // 未見し0 → 敵は確実に枯渇
    const p = partnerOf(seat);
    const inf = inferPartnerHoldings(hist, p);
    const partnerPlayedShi = hist.filter(h => h.seat === p && h.koma === "し").length;
    const partnerCurShi = Math.min(unseenShi, Math.max(0, (inf["し"] || 0) - partnerPlayedShi));
    return (unseenShi - partnerCurShi) <= 0;          // 敵し期待値 ≤ 0
  }
  // build v220.4(Q9・C-09 枯らしの計数): 敵の残り し = 10 − 自分の し(手駒＋自分が場に出した し) − 他席が場に出した し − 相方の手駒の し(推定)。
  //   相方の手駒の し = 推定保有(inferPartnerHoldings。し攻め・乗りなら 4、中止・パスは 0 = 不明分を敵に寄せる) − 相方が場に出した し。
  //   伏せ札など不明分は敵にあるとみなす(引かない)。敵の誰かがリーチなら、自軍の し攻め開始前に敵が伏せた駒を し とみなして引く。
  function enemyShiRemaining(view) {
    const hist = view.hist, seat = view.seat, p = partnerOf(seat), sizes = view.sizes || {};
    const own = view.hand.filter(k => k === "し").length + hist.filter(h => h.seat === seat && h.koma === "し").length;
    const seen = hist.filter(h => h.seat !== seat && h.koma === "し").length;
    const inf = inferPartnerHoldings(hist, p);
    const pHeld = Math.max(0, (inf["し"] || 0) - hist.filter(h => h.seat === p && h.koma === "し").length);
    let rem = 10 - own - seen - pHeld;
    const enemyReach = SEATS.some(s => team(s) !== team(seat) && (sizes[s] != null ? sizes[s] : 8) <= 2);
    if (enemyReach && shiStarted(hist, seat)) {
      let i0 = -1;   // rev.2(Sonar 裁定 2026-09-21): 起点は先導(開始) = チームの 1 攻め目(規範 §1・K-5)。コミットの起点(2 攻め目)ではない
      for (let i = 0; i < hist.length; i++) { const h = hist[i]; if (h.act === "attack" && team(h.seat) === team(seat)) { i0 = i; break; } }
      for (let i = 0; i < i0; i++) { const h = hist[i]; if (h.act === "bury" && team(h.seat) !== team(seat)) rem--; }
    }
    return Math.max(0, rem);
  }
  // 自陣のしで敵の残しし攻めを全て受け切れるか(=し免疫)。自し≥敵残ししならしは脅威でない。
  // 敵残ししは伏せ駒を敵保有とみなす保守的推定(過大評価=免疫判定は厳しめ=安全側)。
  function shiImmune(hist, seat, c) {
    const revealedShi = hist.filter(h => h.koma === "し").length;
    const unseenShi = 10 - (c["し"] || 0) - revealedShi;
    if (unseenShi <= 0) return true;                 // 未見し0 → 敵し攻めは尽きている=免疫
    const p = partnerOf(seat);
    const inf = inferPartnerHoldings(hist, p);
    const partnerPlayedShi = hist.filter(h => h.seat === p && h.koma === "し").length;
    const partnerCurShi = Math.min(unseenShi, Math.max(0, (inf["し"] || 0) - partnerPlayedShi));
    const enemyShi = Math.max(0, unseenShi - partnerCurShi);   // 敵の残しし(推定・保守的)
    return (c["し"] || 0) >= enemyShi;               // 自し ≥ 敵残しし → 受け切れる
  }
  // 発動伏せ後の救済: 親の初攻めでし3・ペアなし ⟹ 伏せ前はし4 (し3なら整理伏せでし2になる)
  function canShiAttackAfterBuryC(c) {
    if ((c["し"] || 0) !== 3) return false;
    const fourPair = ["金", "銀", "馬", "香"].filter(k => (c[k] || 0) >= 2).length;
    const rarePair = ["飛", "角"].filter(k => (c[k] || 0) >= 2).length;
    return fourPair === 0 && rarePair === 0;
  }
  // 相方の「し攻め」回数 (し攻め拒否の追従検出用)。全攻め回数ではなく相方のし攻めのみ数える。
  function partnerShiAttackCount(hist, seat) {
    const p = partnerOf(seat);
    let n = 0;
    for (const h of hist) if (h.seat === p && h.act === "attack" && h.koma === "し") n++;
    return n;
  }
  // 自分が既にしで攻めた=し攻めに乗った/開始した(committed)。一旦開始したし攻めは途中拒否しない(ユーザー原則2026-06)。
  function iAttackedShi(hist, seat) {
    return hist.some(h => h.seat === seat && h.act === "attack" && h.koma === "し");
  }
  /* ================================================================
   * 【SHI_TEAM】チーム合計し枚数によるし攻め判断 (build v172, ユーザー提案2026-08)
   * 自分の確定し枚数(常に真値・手駒の実カウント)+相方の推定し枚数の合計がしきい値(通常7・
   * 自分が5し宣言者なら8)以上のとき、強ペア併存や伏せによる自し減少に関わらずし攻めを優先する。
   * 相方の推定し枚数は (1)5し宣言の公開確定情報(goshiHolders) → (2)自分のし攻めへの相方応答
   * (同駒受け=4 / 明示パス=3。相方が実は0枚で受けられなかっただけの可能性は区別しない・無視する
   * とユーザーから明示指示あり) → (3)相方のし先導(既存のinferPartnerHoldings) → (4)未合図=0
   * の優先順で決定する。詳細設計は PLAN_shi_attack_v2.md 参照。
   * ================================================================ */
  let SHI_TEAM = true;
  function setShiTeam(on) { SHI_TEAM = !!on; }
  let SHI_TEAM_TH = 7;
  function setShiTeamTh(n) { SHI_TEAM_TH = n | 0; }
  let SHI_TEAM_TH_GOSHI = 8;
  function setShiTeamThGoshi(n) { SHI_TEAM_TH_GOSHI = n | 0; }
  let SHI_TEAM_DEFAULT = 0;
  function setShiTeamDefault(n) { SHI_TEAM_DEFAULT = n | 0; }
  // 自分がし(koma)で攻めた直後(index fromIdx以降)、相方の応答を探す。応答順は必ず
  // [敵1, 相方, 敵2] (SEATS配列の+1/+2/+3)なので、相方より先に別の攻めが発生した場合
  // (=敵1が受けて新たな攻めが始まった)は相方の意思を観測できない(窓が閉じた)としてnullを返す。
  function partnerShiSignalAt(hist, seat, fromIdx) {
    const p = partnerOf(seat);
    for (let i = fromIdx; i < hist.length; i++) {
      const h = hist[i];
      if (h.seat === p) {
        if (h.act === "receive") return {result: "receive", idx: i};
        if (h.act === "pass") return {result: "pass", idx: i};
        return null;   // 相方自身の伏せ/攻め(想定外の並び)は応答窓として扱わない
      }
      if (h.act === "attack" && i > fromIdx) return null;   // 敵が先に受けて次の攻めが始まった=窓が閉じた
    }
    return null;   // 履歴末尾まで到達=まだ応答が記録されていない
  }
  // 相方の現在し保有数(推定, 整数 >= 0)を返す純関数。
  function estimatePartnerShi(hist, seat, c, view, st) {
    const p = partnerOf(seat);
    const goshiHolders = (view && view.goshiHolders) || [];
    let base, isGoshiBase = false;
    if (goshiHolders.includes(p)) {
      base = 5;   // 公開確定情報(5し宣言者)。推定ではなく確定値からスタートする。
      isGoshiBase = true;
    } else {
      let signal = null;
      for (let i = 0; i < hist.length; i++) {
        const h = hist[i];
        if (h.seat === seat && h.act === "attack" && h.koma === "し") {
          signal = partnerShiSignalAt(hist, seat, i + 1);
          if (signal) break;   // 最初に観測できた応答窓一発で確定(以後は played 差し引きのみで更新)
        }
      }
      if (signal) {
        base = signal.result === "receive" ? 4 : 3;
      } else {
        const inf = inferPartnerHoldings(hist, p);   // 相方のし先導(既存推定パターンの再利用)
        base = (inf["し"] || 0) >= 4 ? 4 : SHI_TEAM_DEFAULT;
      }
    }
    // 撤回・拒否キャップ: 相方の受けが明示的な「し攻め拒否」(intent: rejectShi)だった場合は常に
    // キャップする。一方「相方が後に非しで攻めた」という間接的な撤回シグナルは、goshi確定情報
    // (base=5)には適用しない(レビューM-4対応: 5し宣言は配牌時点の確定情報であり、その後非しで
    // 攻めたからといって保有枚数が減るわけではない。減った分はplayedShiPの差し引きで既に表現
    // されている。適用すると本機能が最も効くべき「相方が5し宣言者」ケースを静かに殺してしまう)。
    const rejected = !!(st && st.rejShi && st.rejShi[p]);
    let retracted = false;
    if (!isGoshiBase)
      for (const h of hist) if (h.seat === p && h.act === "attack" && h.koma !== "し") { retracted = true; break; }
    if ((rejected || retracted) && base > 2) base = 2;
    const revealedShi = hist.filter(h => h.koma === "し").length;
    const unseenShi = Math.max(0, 10 - (c["し"] || 0) - revealedShi);
    let playedShiP = 0;
    for (const h of hist) if (h.seat === p && h.koma === "し" && (h.act === "attack" || h.act === "receive")) playedShiP++;
    const partnerHandSize = (view && view.sizes && view.sizes[p] != null) ? view.sizes[p] : Infinity;
    let est = base - playedShiP;
    if (est < 0) est = 0;
    if (est > unseenShi) est = unseenShi;
    if (est > partnerHandSize) est = partnerHandSize;
    return est;
  }
  // チームし合計がしきい値以上か(=し攻めを強く優先すべきか)を判定する純関数。
  function shouldShiAttack(hist, seat, c, view, st) {
    if (!SHI_TEAM) return false;
    const myShi = c["し"] || 0;
    if (myShi < 1) return false;
    const goshiHolders = (view && view.goshiHolders) || [];
    const th = goshiHolders.includes(seat) ? SHI_TEAM_TH_GOSHI : SHI_TEAM_TH;
    return (myShi + estimatePartnerShi(hist, seat, c, view, st)) >= th;
  }
  function visibleByType(hist) {
    const c = {};
    for (const h of hist)
      if (h.koma !== null && (h.act === "attack" || h.act === "receive")) c[h.koma] = (c[h.koma] || 0) + 1;
    return c;
  }
  // 攻撃者の手数から巡目: 6枚=1巡目, 4枚=2巡目, 2枚=3巡目
  function attackerRound(view) {
    const n = view.attacker != null ? view.sizes[view.attacker] : 6;
    return n >= 6 ? 1 : n >= 4 ? 2 : n >= 2 ? 3 : 4;
  }
  const KOMA_TYPES_ARR = ["王", "飛", "角", "金", "銀", "馬", "香", "し"];

  // ================================================================
  // 枚数読み (Count Ledger) — build v106 (2026-08-04, Sonar依頼・Opus5設計/Sonnet5実装)
  // 公開履歴(attack/receive=場に出た駒)+自分の既知の手札(手駒+自分の伏せ)から、
  // 駒種ごとの「残り枚数」がどの席に偏在しうるかを硬い制約(鳩の巣原理+否定証拠)のみで
  // 推論する読み取り専用の帳簿。既存のunseenCounts/visibleByTypeを置き換えず、それらの
  // 席別分解として並存する。
  //   exhausted = 駒種の全枚数が既に判明(誰も持たない) — 純粋な算術で100%確定
  //   forced    = 鳩の巣原理でその席が最低n枚を確定保有 — 純粋な算術で100%確定
  //   sole      = 残り枚数の唯一の候補席(他席は否定証拠で除外済み) — 他席が定石通りに
  //               振る舞った前提に依存するため「ほぼ確定」(100%と峻別する)
  //   probable  = 候補が複数残る(第4局#30「3席から1枚ずつ出た」はこれに該当。約30%程度)
  // 現段階(v106)ではreadingNotes(人間向け気づきパネル)への表示にのみ接続し、
  // Solver/受けMC等の決定ロジックには一切接続しない(COUNT_READ=0でも1でも着手は不変。
  // 純粋関数がview一つから読み取り専用の値を返すだけで、既存のどの分岐にも副作用がない)。
  let COUNT_READ = 1;   // 0=完全無効(読み込みすら行わない) / 1=readingNotesの気づき表示にのみ使用
  function setCountRead(m) { COUNT_READ = m | 0; }

  /** 席×駒種の公開枚数と、自席の未公開既知枚数(手駒+自分の伏せ)を集計する。純粋関数。 */
  function ledgerCount(view) {
    const zero = () => { const o = {}; for (const k of KOMA_TYPES_ARR) o[k] = 0; return o; };
    const shown = {}, down = {};
    for (const s of SEATS) { shown[s] = zero(); down[s] = 0; }
    const mine = zero();
    for (const k of view.hand) mine[k]++;
    for (const h of view.hist) {
      if (h.koma !== null && (h.act === "attack" || h.act === "receive")) shown[h.seat][h.koma]++;
      else if (h.act === "bury") {
        down[h.seat]++;
        if (h.seat === view.seat && h.koma !== null) mine[h.koma]++;   // 自分の伏せは自分にとって既知
      }
    }
    const residual = {};
    for (const k of KOMA_TYPES_ARR) {
      let sh = 0; for (const s of SEATS) sh += shown[s][k];
      residual[k] = Math.max(0, KOMA_COUNT[k] - sh - mine[k]);
    }
    const slots = {};
    for (const s of SEATS)
      slots[s] = (s === view.seat) ? {hand: 0, down: down[s], tot: 0}
                                    : {hand: view.sizes[s], down: down[s], tot: view.sizes[s] + down[s]};
    return {shown, mine, residual, slots};
  }

  /** 硬い否定証拠: 「敵の攻めにパスした(王切りでもない)」=その駒を持たない。
   *  味方の攻めへのパスは定石の既定動作(receiveChoiceの「手番を奪わない」)であり
   *  保有の否定証拠にならないため除外する。後にその駒を見せた席は証拠を撤回(鮮度ガード)。 */
  function ledgerNoHold(view) {
    const no = {}; for (const s of SEATS) no[s] = new Set();
    let cur = null, curSeat = null; const __hl = {N: 8, W: 8, S: 8, E: 8}, __soft = {}; let __ai = -1, __i = -1;
    for (const h of view.hist) { __i++;
      if (h.act === "attack") { cur = h.koma; curSeat = h.seat; __ai = __i; }
      else if (h.act === "receive") { cur = null; curSeat = null; }
      else if (h.act === "pass" && cur && curSeat && h.seat !== view.seat) {
        if (team(h.seat) !== team(curSeat)) { if (!PASSCAL) no[h.seat].add(cur); else if (__hl[h.seat] > 1) { const lr = ouKeepHumanSeat(h.seat) ? 0 : passLR(cur, __hl[h.seat], __ai === 1); if (lr > 0) { const __o = (__soft[h.seat] = __soft[h.seat] || {}); __o[cur] = __o[cur] == null ? lr : (PASS_COMB === 1 ? Math.min(__o[cur], lr) : __o[cur] * lr); } else no[h.seat].add(cur); } }
      } if (h.act === "bury" || h.act === "attack" || h.act === "receive") __hl[h.seat]--;
    }
    for (const h of view.hist)
      if (h.koma !== null && (h.act === "attack" || h.act === "receive")) { no[h.seat].delete(h.koma); if (__soft[h.seat]) delete __soft[h.seat][h.koma]; }
    if (PASSCAL && Object.keys(__soft).length) Object.defineProperty(no, "__soft", {value: __soft}); return no;
  }

  /** 上下界の制約伝播(硬い制約のみ・鳩の巣原理。3席×8駒種なので数回で収束)。 */
  function ledgerBounds(view, C, no) {
    const others = SEATS.filter(s => s !== view.seat);
    const min = {}, max = {}, minHard = {}, maxHard = {};
    for (const s of others) {
      min[s] = {}; max[s] = {}; minHard[s] = {}; maxHard[s] = {};
      for (const k of KOMA_TYPES_ARR) {
        min[s][k] = 0; minHard[s][k] = 0;
        maxHard[s][k] = Math.min(C.residual[k], C.slots[s].tot);   // H1のみ(noを参照しない)
        max[s][k] = no[s].has(k) ? 0 : maxHard[s][k];
      }
    } const __gF = GOSHI_HARD >= 1 ? goshiHardBounds(view, C, others, min, max, minHard, maxHard) : null;
    for (let it = 0; it < 4; it++) {
      let ch = false;
      for (const k of KOMA_TYPES_ARR) {
        const r = C.residual[k];
        for (const s of others) {
          let othMax = 0; for (const t of others) if (t !== s) othMax += max[t][k];
          const lo = Math.max(min[s][k], r - othMax);
          if (lo !== min[s][k]) { min[s][k] = Math.min(lo, max[s][k]); ch = true; }
        }
      }
      if (!ch) break;
    }
    // build v118(提案6 bit0/1/2の producer 側): H1のみ(maxHard)を入力とする鳩の巣伝播を別系統で回す。
    // H3(ledgerNoHoldのパス証拠)が一切混じらない「真に硬い」下限(minHard)を得る(計画v6§4.1 (2))。
    for (let it = 0; it < 4; it++) {
      let ch = false;
      for (const k of KOMA_TYPES_ARR) {
        const r = C.residual[k];
        for (const s of others) {
          let othMaxHard = 0; for (const t of others) if (t !== s) othMaxHard += maxHard[t][k];
          const lo = Math.max(minHard[s][k], r - othMaxHard);
          if (lo !== minHard[s][k]) { minHard[s][k] = Math.min(lo, maxHard[s][k]); ch = true; }
        }
      }
      if (!ch) break;
    }
    return __gF ? {min, max, minHard, maxHard, goshiFixed: __gF} : {min, max, minHard, maxHard};
  }

  /** 確信度ティア判定。sole は forced/exhausted と異なり定石依存のため区別する(要注意点)。 */
  function ledgerTier(view, C, B) {
    const others = SEATS.filter(s => s !== view.seat);
    const tier = {}; for (const s of others) tier[s] = {};
    const facts = [];
    for (const k of KOMA_TYPES_ARR) {
      if (C.residual[k] === 0) {
        facts.push({kind: "exhausted", koma: k});
        for (const s of others) tier[s][k] = "impossible";
        continue;
      }
      const cand = others.filter(s => B.max[s][k] > 0);
      for (const s of others) {
        if (B.max[s][k] === 0) tier[s][k] = "impossible";
        else if (B.min[s][k] > 0) { tier[s][k] = "forced"; facts.push({kind: "forced", seat: s, koma: k, n: B.min[s][k], isH3: B.minHard[s][k] === 0}); }
        else if (cand.length === 1) { tier[s][k] = "sole"; facts.push({kind: "sole", seat: s, koma: k, n: C.residual[k]}); }
        else tier[s][k] = "probable";
      }
    }
    return {tier, facts};
  }

  // build v159(SOLO_SIG・PLAN_単発早攻めの同種保有符丁_Fable5.md §2・診断レポート_単発早攻め符丁_
  // PhaseA_Sonnet5.md): 敵の単発自発早攻め(1巡目、応え文脈でない)を「同種2枚以上保有」の符丁として
  // 読み、komaLedgerの正典チェーン(pCanReceive最終値)に弱いフロアとして反映する。
  // Phase A-1実測: 自発時の的中率98.7%(金)/99.0%(銀)/99.5%(馬)(応え文脈は11-21%に低下)。
  // Phase A-2実測: 中盤時点(残20枚)のフロア値(地上真実率)は金0.804/銀0.773/馬0.789。
  // 既定OFF(SOLO_SIG=false)でsoloSigEvidenceは常にnullを返しkomaLedger/pCanReceiveは旧実装と
  // NULL等価(soloSigキーが台帳に一切現れない)。
  // build v160(Fable5レビューMust-fix対応、修正レポート_単発早攻め符丁_SOLO_SIG_Fixer_build_v160_
  // Sonnet5.md): M1(硬い制約ガード。L.max[s][k]===0/L.residual[k]===0でフロア不適用)、
  // M2(bluff除外の防御的二重化)、M3(soloSigEvidenceがkc:true・ac 5-8の未測定域まで拾っていた
  // 実装漏れをkc:false&&ac<=4に修正)を実施。M3は実質バグでPhase Cの再測定が必要と判断し再実行:
  // 勝率は引き続き有意差なし(50.64%、CI[44.64,57.08])だが、Brier較正はOFF 0.1173→ON 0.0948
  // (改善0.0225、CI[0.0203,0.0246]、n=3000)と修正前(悪化0.0064)から逆転し有意に改善。
  // 計画§5の無害性判定枠(得点差に有意な悪化なし+較正が有意に改善)を新たに満たしたため、
  // Sonar裁定により既定ONに変更(2026-08-10)。
  let SOLO_SIG = true;
  function setSoloSig(v) { SOLO_SIG = !!v; }
  const SOLO_SIG_P = {"金": 0.804, "銀": 0.773, "馬": 0.789};
  const SOLO_SIG_KOMA = new Set(["金", "銀", "馬"]);
  // 送り手鏡映(OU_SIG_MIRROR build v151の教訓): PAIR_SIGNALの送信側抑制(_enemyReach)を読み手側も
  // 鏡映する。履歴を先頭から辿り、対象席の攻め回数(伏せ1回+攻め/受けの累計)から手駒枚数を
  // 逆算する(このゲームの手駒消費規則: 初期8枚、伏せは1回のみ、以降は攻め/受けのたび1枚減)。
  function handSizeBeforeIdx(hist, seat, idx) {
    let n = 8;
    for (let i = 0; i < idx; i++) {
      const h = hist[i];
      if (h.seat === seat && (h.act === "bury" || h.act === "attack" || h.act === "receive")) n--;
    }
    return n;
  }
  function soloSigEvidence(view) {
    if (!SOLO_SIG) return null;
    const hist = view.hist;
    // build v160(Fixer M3): Phase A-1で実測した窓(自発=kc:false かつ ac<=4)に厳密一致させる。
    // firstAtkEvidenceの押込条件は「その席の初攻めでac<=8」であり(kc<=4窓とは別物)、
    // 駒種フィルタのみでは未測定域(kc:true・ac 5-8)まで符丁として拾ってしまう欠陥があった
    // (レビュー指摘: 実測は自発・ac<=4限定なのに実装はそれより広い集合に適用していた)。
    const raw = firstAtkEvidence(view).filter(e => SOLO_SIG_KOMA.has(e.koma) && !e.kc && e.ac <= 4);
    if (!raw.length) return null;
    const out = {};
    for (const e of raw) {
      // 消費チェック: その後に本人が同種を見せて(攻め/受け)いれば公開情報として消化済み、適用しない。
      let consumed = false;
      for (let i = e.idx + 1; i < hist.length; i++) {
        const h = hist[i];
        if (h.seat === e.seat && h.koma === e.koma && (h.act === "attack" || h.act === "receive")) { consumed = true; break; }
      }
      if (consumed) continue;
      // 送り手鏡映: その攻め時点で敵(evidence席から見た敵)がリーチ(残2枚以下)だったら読まない。
      const enemyReachThen = SEATS.some(s2 => team(s2) !== team(e.seat) &&
        handSizeBeforeIdx(hist, s2, e.idx) <= 2);
      if (enemyReachThen) continue;
      // build v160(Fixer M2): bluffプロファイル除外はfirstAtkEvidence内で既に適用済み(§8528-8529相当)
      // だが、上流の実装変更に依存しない防御的二重チェックとしてここでも明示する(冗長・意図的)。
      if (OPP_PROFILE[e.seat] && OPP_PROFILE[e.seat].bluff > 0.5) continue;
      (out[e.seat] = out[e.seat] || {})[e.koma] = true;
    }
    return Object.keys(out).length ? out : null;
  }
  /** 公開API(読み取り専用の純粋関数)。viewのみを参照し合法情報レジームを維持する。 */
  function komaLedger(view) {
    const C = ledgerCount(view);
    const no = ledgerNoHold(view);
    const B = ledgerBounds(view, C, no); if (no.__soft) B.passSoft = no.__soft;
    const T = ledgerTier(view, C, B);
    // build v114(層B): KYO_NEG_CLOSEDで層Bのみ独立にON/OFFできる(層AのbeliefMC適用とは別制御)。
    const neg = (KYO_NEG && KYO_NEG_CLOSED) ? kyoNegAttackEvidence(view) : null;
    const P = ledgerProb(view, C, B, neg);
    // build v159(SOLO_SIG): 既定OFF(SOLO_SIG=false)ならsoloSigEvidenceは常にnullを返し、
    // soloSigキーは台帳に一切付与されない(下のObject.assignはPと完全に同じ形になりNULL等価)。
    const solo = soloSigEvidence(view);
    const __L = solo ? Object.assign({seat: view.seat}, C, B, T, P, {soloSig: solo})
                     : Object.assign({seat: view.seat}, C, B, T, P);
    if (SHI_PROTO >= 6) Object.defineProperty(__L, "__view", {value: view, enumerable: false});   // build v220.4(Q9・C-09): pEnemyReceives の「し」を計数で答えるための参照(列挙・JSON・Object.assign に出ない)
    return __L;
  }

  // ================================================================
  // 枚数読み 段階3(build v108) — 確率推定 + Solverの過大な相方保有決め打ちのゲート
  // 第4局#30の根本原因(相方が最後の1枚を100%持つと決め打ちしていた)への対処。
  // ================================================================
  let COUNT_GATE = true;        // false=旧来のunseenMinusPartnerそのまま(ロールバック用)
  function setCountGate(on) { COUNT_GATE = !!on; }
  // build v118(2026-08-05、Sonar依頼「香の使い方の深堀り」・Opus5計画PLAN_香の使い方深堀り_Opus5_v6.md
  // 提案6 bit0): C-3診断で、ledgerNoHold由来の硬い証拠(H3・パス=非保有)がmc:true下で
  // 誤りを生むことが判明した(相方保有ゲートの本番監査: 誤控除率は「し」でmc:false 9.6%→mc:true 27.9%、
  // 「香」はmc:false/mc:trueとも0.0%で無傷)。ledgerNoHold自体(証拠の生成)は変更せず、
  // 消費先ごとにH1限定(minHard/maxHard)へ切り替えるビットマスクを新設する(v6§1.1、原則8/9)。
  // 駒種スコープの既定"shi"は、原則9(正しい発火の喪失/誤りの除去の比)の実測に基づく:
  // 「し」限定なら比2.5:1、全駒種なら11.6:1(v6§3.1)。香を含めると誤控除0%の駒を巻き込み純損失になる。
  let LEDGER_POLICY_EVID = 4;     // ビットマスク: bit0=相方保有ゲート/bit1=ledgerProb下側枝/bit2=sampleWorldC
  // build v120: bit2(sampleWorldCのH1化)がmixed-engine A/Bで有意な悪化なし・真世界排除率が
  // 統計的に有意に改善(mc:true 11.61%→0.00%、McNemar p=6.5e-71)したため既定ONに変更。
  // bit0/bit1は既定OFFのまま(EVID=0でのみ発火するので影響なし)。
  let LEDGER_POLICY_KOMA = "all"; // "shi"={し}のみ(bit0用) / "uncut"={香,し} / "all"=全駒種(bit1/bit2既定)
  function setLedgerPolicyEvid(n) { LEDGER_POLICY_EVID = n | 0; }
  function setLedgerPolicyKoma(s) { LEDGER_POLICY_KOMA = s; }
  function ledgerPolicyInScope(k) {
    if (LEDGER_POLICY_KOMA === "all") return true;
    if (LEDGER_POLICY_KOMA === "uncut") return UNCUTTABLE.has(k);
    return k === "し";   // "shi"(既定)
  }
  let COUNT_PLAN_CONF = 0.75;   // 相方保有の控除を認める閉形式確率の下限
  let COUNT_PLAN_RISK = 0.35;   // この確率を超えたら連携前提プランを危険とみなす(敵の受け確率)
  function setCountPlanConf(v) { COUNT_PLAN_CONF = v; }
  function setCountPlanRisk(v) { COUNT_PLAN_RISK = v; }
  // build v163(PLAN_香forced証拠修正_Phase1_Fable5.md・C'案): H3(ledgerNoHold由来のパス証拠)のみに
  // 由来するforced/impossible主張が、算術的確定(H1)と同格のpHold=1/0断定としてバッジ・AI判断に
  // 直結していた過剰確信を、cap/floorで較正的に妥当な範囲へ抑える(ledgerProb・ledgerRefineの
  // 早期リターンを分岐化)。同時にD2で確定した意味論バグ(minHard=「手駒+伏せ」の下限を
  // 「手駒のみ」のpHold=1に誤読み替え)も同じ行の修正として同梱する。
  // 出典: 診断レポート_香forced証拠_Phase0_Sonnet5.md(600局/2,774エピソード、Fable5レビュー承認済み)
  //  - forced×H3のみ: 誤り率28.49% Wilson95%CI[25.3%,31.9%] → 1.0断定は不当、capへ
  //  - impossible×H3のみ: 誤り率7.63% CI[6.5%,8.9%] → 0.0断定は不当、floorへ
  //  - D4 shadowグリッド: cap0.90〜0.95/floor0.10が最良(Brier 0.05302→0.05208、点精度93.99→94.03%)。
  //    既存soleキャップ0.95との設計一貫性を優先しcap=0.95を採用(D4ではcap0.90と同率最良)。
  //  - minHardは「手駒+伏せ」の下限であり手駒のみのpHold=1に直結できない(D2: H1誤り8/8件が伏せ充足)
  // 申し送り(Phase1計画§9.5): LEDGER_H3_FLOOR=0.10はKYO_UNBLOCK_TH=0.15(既定OFF)の直下であり、
  // 同機能を将来ON化する際はfloor値のpEnemyReceives(香)がTH判定に与える影響を再確認すること。
  // false時は旧実装とNULL等価(着手列・表示文言とも不変、170局のSHA-256一致で検証済み)。
  // build v164(2026-08-12、Sonar裁定「LEDGER_H3_SOFTを既定ONにして正式採用」): Phase1実装
  // レポート(実装レポート_香forced証拠修正_Phase1_Sonnet5.md)のFable5レビュー(Must-fix1件・
  // Should-fix5件、全対応済み)を経て、8.1〜8.4の受け入れ基準(較正Brier改善1.93%・
  // 「通100%」誤断定の実際的中率8.2%→0.0%・点精度非劣化93.82%→93.87%・mixed-engine A/B
  // 無害性〈フルマッチ119/120対が完全同一結果、得点差95%CI[-13.65,+12.40]〉)を全て満たした
  // ため、既定ONに変更。ロールバック用にトグル自体とsetLedgerH3Softは維持する。
  let LEDGER_H3_SOFT = true;    // true=本修正(cap/floor化+D2意味論修正+表示文言切替)を有効化(既定)
  const LEDGER_H3_CAP = 0.95;   // H3のみ由来forcedのpHold上限
  const LEDGER_H3_FLOOR = 0.10; // H3のみ由来impossibleのpHold下限
  function setLedgerH3Soft(v) { LEDGER_H3_SOFT = !!v; }

  /** 残余の閉形式事後確率(BURY_PRIORで伏せへの割引を近似)。硬い制約(min/max)を常に優先する。
   *  neg(build v114): kyoNegAttackEvidenceの出力。香に限り、m(=2-kyoShown)===1の席の
   *  占有重み(手駒枚数)にLAMBDA_KYO_NEGを掛けてから全体を再正規化する(層B)。
   *  r=1のときこれはベイズ更新「sが2枚保有」の厳密解と一致する(計画書§4.4)。
   *  m=2(未公開)はv1では対象外(beliefMCの層Aが決定化サンプル上で構成的に扱う)。 */
  function ledgerProb(view, C, B, neg) {
    const others = SEATS.filter(s => s !== view.seat);
    let D = 0, wSum = 0, wN = 0;
    for (const s of others) D += C.slots[s].down;
    for (const k of KOMA_TYPES_ARR) if (C.residual[k] > 0) { wSum += (BURY_PRIOR[k] || 0) * C.residual[k]; wN += C.residual[k]; }
    const piBar = wN ? wSum / wN : 0.3;
    const pHold = {}, pAny = {}, pDown = {};
    for (const s of others) { pHold[s] = {}; pAny[s] = {}; }
    const kyoTilt = {};
    if (neg) for (const e of neg) {
      const m = 2 - e.kyoShown;
      if (m === 1 && kyoTilt[e.seat] == null) kyoTilt[e.seat] = LAMBDA_KYO_NEG;
    }
    for (const k of KOMA_TYPES_ARR) {
      const r = C.residual[k];
      if (!r) { pDown[k] = 0; for (const s of others) { pHold[s][k] = 0; pAny[s][k] = 0; } continue; }
      const beta = piBar > 0 ? ((BURY_PRIOR[k] || 0) / piBar) : 1;
      let Hk = 0;
      const uHand = {};
      for (const s of others) {
        uHand[s] = (k === "香" && kyoTilt[s] != null) ? C.slots[s].hand * kyoTilt[s] : C.slots[s].hand; if (B.passSoft && B.passSoft[s] && B.passSoft[s][k] != null) uHand[s] *= (PASS_COMB === 1 ? Math.min(1, B.passSoft[s][k]) : B.passSoft[s][k]);
        Hk += uHand[s];
      }
      const T = Hk + beta * D;
      pDown[k] = T > 0 ? Math.pow(1 - Hk / T, r) : 0;
      // build v119(提案6 bit1): H3(ledgerNoHold由来)を含みうるB.max/B.minの代わりに、
      // スコープ内駒種についてはH1のみのB.maxHard/B.minHardを使う(産出はledgerBounds、v118)。
      // (a)由来のmax=0は「max=0でない」ことになりpHoldは閉形式値に戻る。(b)(c)由来は
      // maxHardでも0のままなのでpHold=0を維持する(H1は一切触られない・計画v6§4)。
      const __useHardBit1 = (LEDGER_POLICY_EVID & 2) && ledgerPolicyInScope(k);
      const __maxB = __useHardBit1 ? B.maxHard : B.max;
      const __minB = __useHardBit1 ? B.minHard : B.min;
      for (const s of others) {
        if (__maxB[s][k] === 0) {
          // build v163(LEDGER_H3_SOFT): OFF=現行踏襲(bit同一)。ON時、H3のみ由来(maxHard>0なのに
          // パス証拠だけでmax=0)ならfloorに留め、H1(maxHard===0=算術的確定)なら従来通り0。
          if (LEDGER_H3_SOFT && B.maxHard[s][k] > 0) { pHold[s][k] = LEDGER_H3_FLOOR; pAny[s][k] = LEDGER_H3_FLOOR; }
          else { pHold[s][k] = 0; pAny[s][k] = 0; }
          continue;
        }
        if (__minB[s][k] > 0) {
          if (!LEDGER_H3_SOFT) { pHold[s][k] = 1; pAny[s][k] = 1; continue; }
          if (B.minHard[s][k] > 0) {
            // H1: minHardは「手駒+伏せ」の下限(D2)。伏せ枚数を上回るときのみ手駒保有(pHold)が確定。
            pAny[s][k] = 1;
            // 備考(Fable5レビュー指摘): この時点でpHold[s][k]は本ループ内未計算(||0でNaN回避のみ)。
            // Math.maxは実質cap直接代入(計画書§3が「直接代入」と明記済み・無害な冗長表現)。
            pHold[s][k] = (B.minHard[s][k] > C.slots[s].down) ? 1 : Math.max(pHold[s][k] || 0, LEDGER_H3_CAP);
          } else {
            // H3のみ由来のforced(min>0だがminHard===0): min自体がH3タイント伝播由来で算術的に非保証。
            // pHold/pAny双方をcapに留める(pAny=1への断定も同様に不当なため)。
            pHold[s][k] = LEDGER_H3_CAP;
            pAny[s][k] = LEDGER_H3_CAP;
          }
          continue;
        }
        const q = T > 0 ? uHand[s] / T : 0;
        const qA = T > 0 ? (uHand[s] + beta * C.slots[s].down) / T : 0;
        const __rE = (k === "し" && B.goshiFixed && !(s in B.goshiFixed)) ? Math.max(0, r - Object.values(B.goshiFixed).reduce((u, x) => u + x, 0)) : r; pHold[s][k] = 1 - Math.pow(1 - q, __rE);
        pAny[s][k] = 1 - Math.pow(1 - qA, __rE);
      }
      // sole(候補席1つ)は定石依存の推論であり算術的確定ではないため0.95でクリップする。
      // build v119(bit1): 上のpHold計算と同じ境界(__maxB/__minB)を使う一貫性を保つ
      // (そうしないと、bit1でpHoldが閉形式に戻ったのに、ここで元のB.max/B.minベースの
      // sole判定が再び上書きし、bit1の効果を部分的に打ち消してしまう)。
      const cand = others.filter(s => __maxB[s][k] > 0);
      if (cand.length === 1 && __minB[cand[0]][k] === 0) {
        const s0 = cand[0];
        pHold[s0][k] = Math.min(0.95, Math.max(pHold[s0][k], 0.95 * (1 - pDown[k])));
        pAny[s0][k] = 0.95;
      }
    }
    return {pHold, pAny, pDown};
  }

  /** 席sが駒kを受けられる確率(王切りを含む)。 */
  function pCanReceive(L, s, k) {
    const p = calP(k, (L.pHold[s] && L.pHold[s][k]) || 0);
    let pFinal;
    if (UNCUTTABLE.has(k) || k === "王") pFinal = p;
    else {
      const pOu = calP("王", (L.pHold[s] && L.pHold[s]["王"]) || 0);
      pFinal = p + (1 - p) * pOu;
    }
    // build v159(SOLO_SIG §2): 正典チェーンの最終値(calP・王切り合成後)にのみフロアを適用する。
    // beliefRefined台帳(ledgerRefine成功後)には適用しない — beliefMCは同じ証拠をfaFactorで
    // 既に織り込み済みのため二重計上を避ける(§2「二重計上ガード」)。floorがpFinal以下なら
    // 何もしない(真のフロア=値を下げない)。対人はconvTrustOf(s)で減衰したブレンド。
    // build v160(Fixer M1): 硬い制約(L.max[s][k]===0=席sは駒kを絶対に保有し得ない鳩の巣制約、
    // またはL.residual[k]===0=駒kは全て公開済みで未公開分が存在しない)が成立する場合、
    // pFinalが低いのは他証拠の推定誤差ではなく算術的に確定した事実であり、フロアで上書きしては
    // ならない(レビュー指摘: 従来はpFinal<floorであれば理由を問わず一律に押し上げていた)。
    const soloHard = SOLO_SIG && L.soloSig && L.soloSig[s] && L.soloSig[s][k] && !L.beliefRefined &&
      !(L.max && L.max[s] && L.max[s][k] === 0) && !(L.residual && L.residual[k] === 0);
    if (soloHard) {
      const floor = SOLO_SIG_P[k];
      if (floor != null && floor > pFinal) pFinal = pFinal + (floor - pFinal) * convTrustOf(s);
    }
    return pFinal;
  }
  /** 敵チームのどちらかが駒kを受けられる確率。 */
  function pEnemyReceives(L, seat, k) {
    if (SHI_PROTO >= 6 && k === "し" && L && L.__view && L.__view.seat === seat &&
        shiStarted(L.__view.hist, seat) && !shiCommitReleased(L.__view.hist, seat)) {   // build v220.4(Q9・C-09): 自軍の し攻めコミット中は、敵が し を受けられるかを確率でなく枯らしの計数で答える
      SHI_PROTO6_DIAG.c09GateShi++;
      return enemyShiRemaining(L.__view) > 0 ? 1 : 0;
    }
    let safe = 1;
    for (const s of SEATS) if (s !== seat && team(s) !== team(seat)) safe *= (1 - pCanReceive(L, s, k));
    return 1 - safe;
  }
  /** プランの実リスク: 中間攻め(plan.second)が敵に受けられる確率。 */
  function recvRiskText(L, seat, k, p) { if (SHI_PROTO >= 6 && k === "し" && L && L.__view && L.__view.seat === seat && shiStarted(L.__view.hist, seat) && !shiCommitReleased(L.__view.hist, seat)) return p > 0 ? "敵の し 受け: 残りあり（し攻め中の数え）" : "敵の し 受け: 残りなしと数えた（相方の し の推定を含む）"; return "敵の受け確率" + Math.round(p * 100) + "%"; }   /* v228.0 RRT: し攻め中は確率でなく数えなので、そう言う */ function planRisk(L, seat, plan) {
    return plan ? pEnemyReceives(L, seat, plan.second) : 0;
  }

  /** unseenMinusPartnerの楽観的な控除を、枚数読みの硬い制約(min)または高確信度(pHold)でゲートする。
   *  硬い証明(鳩の巣)があればそのまま採用。無ければpHold>=COUNT_PLAN_CONFのときのみ採用。
   *  どちらも満たさない場合は控除前(より保守的)のunseenへ戻す。COUNT_GATE=falseで無効化(旧来動作)。 */
  function unseenMinusPartnerLedger(unseen, seat, hist, L) {
    const adj = unseenMinusPartner(unseen, seat, hist);
    if (!COUNT_GATE) return adj;
    const p = partnerOf(seat);
    const out = Object.assign({}, unseen);
    for (const k in unseen) {
      const ded = (unseen[k] || 0) - (adj[k] || 0);
      if (ded <= 0) { out[k] = adj[k]; continue; }
      const useHardOnly = (LEDGER_POLICY_EVID & 1) && ledgerPolicyInScope(k);
      const hard = useHardOnly
        ? ((L.minHard[p] && L.minHard[p][k]) || 0)
        : ((L.min[p] && L.min[p][k]) || 0);
      const soft = (L.pHold[p] && calP(k, L.pHold[p][k]) >= COUNT_PLAN_CONF) ? ded : 0;
      out[k] = (unseen[k] || 0) - Math.min(ded, Math.max(hard, soft));
    }
    return out;
  }

  // ================================================================
  // 枚数読み 段階5+6(build v110) — 占有率recvPの台帳化 + beliefMC融合
  // ================================================================
  let COUNT_RECVP = true;   // 占有率フォールバック(コーチ専用recvP)をkomaLedgerベースに置換
  function setCountRecvp(on) { COUNT_RECVP = !!on; }
  let COUNT_BELIEF = true;      // pHoldをbeliefMCで精緻化するか(終盤のみ・性能配慮)
  let COUNT_BELIEF_MAXHAND = 8; // この手駒枚数以下でのみbeliefMC融合を行う(v209: 6→8=全局面。Phase B 本走で E2E Brier 改善・着手不変を確認)
  function setCountBelief(on) { COUNT_BELIEF = !!on; }
  function setCountBeliefMaxHand(n) { COUNT_BELIEF_MAXHAND = n | 0; }
  let COUNT_BELIEF_MINHIST = 1;  // st.history がこの長さ未満(=親の初手伏せ・証拠なし)では精緻化しない(v209。Phase B 本走で hl=0 は Brier +0.00144 の悪化=標本雑音)
  function setCountBeliefMinHist(n) { COUNT_BELIEF_MINHIST = n | 0; }

  /** beliefMC(重み付き決定化+符牒等の証拠)の結果でkomaLedgerのpHoldを上書きする。
   *  硬い制約(min/max)は常にbeliefMCの結果より優先する(算術的確定は確率で薄めない)。 */
  /* v216: 台帳精緻化の ESS フォールバックを撤廃する。beliefMC の ess は wSum > 0 なら必ず 1 以上((Σw)² ≥ Σw²)、
   *   0 になるのは重み総和が 0(完全縮退)のときだけで、そのとき probs は全駒種 0 という無意味な値になる。
   *   その 1 件だけ従来どおり閉形式に残し、それ以外は ess が低くても MC の推定を採る。setCountBeliefMinEss(12) / #miness=12 で v215 と同一。 */
  let COUNT_BELIEF_MINESS = 1;
  function setCountBeliefMinEss(n) { COUNT_BELIEF_MINESS = n | 0; }
  function minEssDiag() { return {minEss: COUNT_BELIEF_MINESS}; }
  /* v210(BELIEF_EST): beliefMC の pHold を制御変量つきで書く推定量。既定 "cvs" = clip_ε(A + c_k + (W − U))。
   *   A = 上書き直前の閉形式 pHold、W = 重み付き MC 確率(v209 まではこれをそのまま書いていた)、
   *   U = 同一サンプル列の非重み付き頻度(holdU/K)。W と U は同じ標本なので W − U が標本雑音を打ち消す
   *   (Phase B 3-B′: 3 帯で主集合 24 セル平均 Brier −0.0016〜−0.0018、雑音分散 −41%、Cochran Q=0.93 で帯間異質性なし)。
   *   c_k は B-2 帯で凍結した駒種別 E[U − A](3B-0 付記)。clip は [ε, 1−ε] で 0/1 ちょうどを書かない —
   *   硬い断定(max=0 / min>0 の分岐)と値で区別を保ち、calP の「p<=0||p>=1 は較正を飛ばす」判定を踏まないため。
   *   効果の犠牲は 1e-6 未満(ε=0..0.01 の反実仮想で 5 桁目まで不変)。setBeliefEst("") で v209 と完全同一に戻る。 */
  let BELIEF_EST = "cvs";
  const BELIEF_EST_C = {"王": 0.0023, "飛": 0.0034, "角": 0.00248, "金": 0.01686, "銀": 0.01727, "馬": 0.01626, "香": 0.01535, "し": 0.03949};
  const BELIEF_EST_EPS = 0.001;
  const BELIEF_EST_DIAG = {refines: 0, writes: 0, clipped: 0};
  function setBeliefEst(name) {
    const n = name || "";
    if (n !== "" && n !== "cvs") throw new Error("unknown belief estimator: " + n);
    BELIEF_EST = n; return BELIEF_EST;
  }
  function beliefEstDiag() { return Object.assign({est: BELIEF_EST, eps: BELIEF_EST_EPS, c: Object.assign({}, BELIEF_EST_C)}, BELIEF_EST_DIAG); }   // v214: 内部定数表を参照で外に出さない(v210 第二読者 §5。v213 で検証済み)
  function beliefEstApply(__A, W, U, k) {
    const v = __A + (BELIEF_EST_C[k] || 0) + (W - U);
    if (v < BELIEF_EST_EPS) { BELIEF_EST_DIAG.clipped++; return BELIEF_EST_EPS; }
    if (v > 1 - BELIEF_EST_EPS) { BELIEF_EST_DIAG.clipped++; return 1 - BELIEF_EST_EPS; }
    return v;
  }
  function ledgerRefine(st, seat, L, opts) {
    const o = opts || {};
    const b = beliefMC(st, seat, {K: o.K || 96, weighted: true,
                                   lambda: o.lambda != null ? o.lambda : 0.7, seed: o.seed || 1});
    L.ess = b.ess;
    if (BELIEF_EST) BELIEF_EST_DIAG.refines++;
    // build v111(段階7): beliefMC内部サンプラーをsampleWorldC化した副作用でessが下がる
    // ケースが増えたため、ess不足(退化気味)のときは上書きせず閉形式のpHoldを維持する。
    if (b.ess < COUNT_BELIEF_MINESS) { L.beliefRefined = false; return L; }
    for (const s of Object.keys(b.players || {})) {
      if (!L.pHold[s]) continue;
      for (const k of KOMA_TYPES_ARR) {
        // build v163(LEDGER_H3_SOFT): ledgerProbとは独立の上書き経路(終盤beliefMC融合後)。
        // ledgerProb側だけ直すと手駒≤6の終盤で同じ断定が再発するため同型分岐を適用(Phase0 D5)。
        if (L.max[s] && L.max[s][k] === 0) {
          L.pHold[s][k] = (LEDGER_H3_SOFT && L.maxHard[s] && L.maxHard[s][k] > 0) ? LEDGER_H3_FLOOR : 0;
          continue;
        }
        if (L.min[s] && L.min[s][k] > 0) {
          if (!LEDGER_H3_SOFT) { L.pHold[s][k] = 1; continue; }
          if (L.minHard[s] && L.minHard[s][k] > 0) {
            const down = (L.slots && L.slots[s]) ? L.slots[s].down : 0;
            L.pHold[s][k] = (L.minHard[s][k] > down) ? 1 : Math.max(L.pHold[s][k] || 0, LEDGER_H3_CAP);
          } else {
            L.pHold[s][k] = LEDGER_H3_CAP;
          }
          continue;
        }
        const p = b.players[s].probs[k];
        if (p != null) {
          const __A = L.pHold[s][k];
          if (BELIEF_EST && __A != null) { L.pHold[s][k] = beliefEstApply(__A, p, b.players[s].probsU[k], k); BELIEF_EST_DIAG.writes++; }
          else L.pHold[s][k] = p;
        }
      }
    }
    L.beliefRefined = true;
    return L;
  }
  /** 手駒がCOUNT_BELIEF_MAXHAND以下(v209 既定 8=全局面)かつ st.history が COUNT_BELIEF_MINHIST 以上(初手伏せを除く)の局面でbeliefMC融合を行う。
   *  opts.noMC(ロールアウト内であることを示す既存の合図)のときは絶対に発動しない —
   *  beliefMC自体がMC(K回の決定化)なので、ロールアウト内で呼ぶと
   *  「MCの中でさらにMCを回す」多重ネストが起き、実測で致命的に遅くなる(build v111開発時に発見)。 */
  function komaLedgerMaybeRefine(st, seat, view, L, opts) {
    if (!COUNT_BELIEF || !st) return L;
    if (opts && opts.noMC) return L;
    if (view.hand.length > COUNT_BELIEF_MAXHAND) return L;
    if (st.history.length < COUNT_BELIEF_MINHIST) return L;   // v209: 証拠の無い初手伏せでは閉形式のまま(MC は標本雑音を足すだけ)
    return ledgerRefine(st, seat, L);
  }
  function totalAttackCount(hist) {
    let n = 0;
    for (const h of hist) if (h.act === "attack") n++;
    return n;
  }
  const isFirstRound = hist => totalAttackCount(hist) <= 4;
  function isFirstAttackForMe(hist, seat) {
    for (const h of hist) if (h.act === "attack" && h.seat === seat) return false;
    return true;
  }
  // 相方の推定保有の現在残り (攻め消費を控除)
  function partnerRemainingEstimate(hist, partner, inferred) {
    const consumed = {};
    for (const h of hist)
      if (h.seat === partner && h.koma &&
          (h.act === "attack" || h.act === "receive" || h.act === "bury"))
        consumed[h.koma] = (consumed[h.koma] || 0) + 1;
    const rem = {};
    for (const k in inferred) rem[k] = Math.max(0, inferred[k] - (consumed[k] || 0));
    return rem;
  }
  // チームSolver補正: 相方の確実保有分をunseenから控除 + 相方伏せ=し推定
  function unseenMinusPartner(unseen, seat, hist) {
    const partner = partnerOf(seat);
    const inferred = inferPartnerHoldings(hist, partner);
    const rem = partnerRemainingEstimate(hist, partner, inferred);
    const adj = Object.assign({}, unseen);
    for (const k in rem) if (k in adj) adj[k] = Math.max(0, adj[k] - rem[k]);
    const partnerAttacked = hist.some(h => h.seat === partner && h.act === "attack");
    if (partnerAttacked && (adj["し"] || 0) > 0) adj["し"] = adj["し"] - 1;
    return adj;
  }
  // 敵の受け筋から駒位置を特定 (v952-20): 受けは同駒受けが最優先(receiveChoice)なので、敵が
  // 非王・非香・非しの駒Xの攻めに対し「受けなかった(パス or 王切り)」=その敵はXを持たない、が
  // 定石受けに対しては確実に成立(実測誤り0)。両敵がXを受けず、かつ証拠に王切りを1つ以上含む(強証拠)
  // ときに限り、worst-case unseenのXを0にする。これによりSolverが見落としていた高得点の確定ラインを
  // 読み切る。受けMC相手では約4%外れるため「確実」とは別ラベルで扱う(呼び出し側で区別)。既定ON。
  let KING_READ = true;
  function unseenMinusEnemyNoRecv(unseen, seat, hist) {
    if (!KING_READ) return unseen;
    // build v107(段階2・枚数読みバグA修正): 「攻め手と同じチームの相手がパスした」は
    // 味方の攻めへのパス(受けチームの既定「手番を奪わない」定石)と区別がつかず、否定証拠にならない。
    // curSeat(攻め手席)を追跡し、team(curSeat) !== team(h.seat) の場合のみ証拠として採用する。
    const opp = SEATS.filter(s => team(s) !== team(seat));
    const passSet = {}, cutSet = {}; let cur = null, curSeat = null;
    for (const h of hist) {
      if (h.act === "attack") { cur = h.koma; curSeat = h.seat; }
      else if (h.act === "pass") { if (cur && curSeat && !UNCUTTABLE.has(cur) && cur !== "王" && opp.includes(h.seat) && team(h.seat) !== team(curSeat)) (passSet[cur] = passSet[cur] || new Set()).add(h.seat); }
      else if (h.act === "receive") { if (h.koma === "王" && cur && curSeat && cur !== "王" && !UNCUTTABLE.has(cur) && opp.includes(h.seat) && team(h.seat) !== team(curSeat)) (cutSet[cur] = cutSet[cur] || new Set()).add(h.seat); cur = null; curSeat = null; }
    }
    const adj = Object.assign({}, unseen);
    const allX = new Set([...Object.keys(passSet), ...Object.keys(cutSet)]);
    for (const X of allX) {
      const noRecv = new Set([...(passSet[X] || []), ...(cutSet[X] || [])]);
      if (noRecv.size === opp.length && cutSet[X] && cutSet[X].size > 0 && (X in adj)) adj[X] = 0;
    }
    return adj;
  }
  // 支配局面の点数最大化(v952-26): 王王保持時、両敵が王切り不可駒X(香/し)にパス実績＝Xを受けられない
  // 公算大なら、Xを埋め駒とみなして王王を温存し王×2等の高得点線を探索する。厳密確定(srW)より高得点なら
  // 賭ける(ユーザー選択: 中庸＝パス実績+枚数で高確率なら賭ける / 常に最大点)。王王は敵が絶対受けられず
  // 賭けが外れても確実な回収手段が残るため安全網になる。香は王切り不可なのでパス=同駒なしがほぼ確実。
  let DOMINANCE_MAXPTS = true;
  function setDominanceMaxpts(on) { DOMINANCE_MAXPTS = !!on; }
  // 両敵がパスした王切り不可駒の集合(=敵は受けられない公算大)。枚数ガード: 未見X<=2(相方分で説明可)。
  function enemyNoRecvUncut(seat, hist, unseen) {
    // build v107(段階2・枚数読みバグA修正): 上のunseenMinusEnemyNoRecvと同じ理由で、
    // 攻め手(curSeat)と同チームのパスは否定証拠から除外する。
    const opp = SEATS.filter(s => team(s) !== team(seat));
    const passSet = {}; let cur = null, curSeat = null;
    for (const h of hist) {
      if (h.act === "attack") { cur = h.koma; curSeat = h.seat; }
      else if (h.act === "pass") { if (cur && curSeat && UNCUTTABLE.has(cur) && opp.includes(h.seat) && team(h.seat) !== team(curSeat)) (passSet[cur] = passSet[cur] || new Set()).add(h.seat); }
      else if (h.act === "receive") { cur = null; curSeat = null; }
    }
    const out = new Set();
    for (const X in passSet)
      if (passSet[X].size === opp.length && (!unseen || (unseen[X] || 0) <= 2)) out.add(X);
    return out;
  }
  // 相方の初攻めがしか (し攻め合図)
  function partnerSignaledShi(hist, seat) {
    const p = partnerOf(seat);
    let sig = false;
    for (const h of hist) if (h.seat === p && h.act === "attack") { sig = h.koma === "し"; break; }
    if (!sig) return false;
    // 相方が後に非しで攻めていれば合図撤回 (ごめんなさい確定)
    if (SHI_KYO_FIX)
      for (const h of hist)
        if (h.seat === p && h.act === "attack" && h.koma !== "し") return false;
    return true;
  }
  // 味方の攻め履歴からの最低保有推定 (定石ベース)
  // 【拡張符丁】王持ち合図のし: 「1巡目に香を攻めた者の2巡目のし」「3巡目のし」= 王保有の合図。
  // 王持ちはしを早捨てして上がり駒の点数を高め、それを読んだ相方はしを温存する。
  // Python本流にない拡張のため座席ゲート式 (有効席のみ送受信。既定はUI設定で全席ON)。
  let OU_SIGNAL_SEATS = new Set();
  function setOuSignal(v) {
    OU_SIGNAL_SEATS = v === true || v === "all" ? new Set(["N", "W", "S", "E"])
      : Array.isArray(v) ? new Set(v) : new Set();
  }
  const ouOn = seat => RULE_LEVEL > 0 && OU_SIGNAL_SEATS.has(seat);
  // 符丁の適応信頼度: 席ごとの準拠度 0..1 (未設定=1.0: AIは構成的に準拠)。
  // 読み(王推定・し温存)は0.35以上、譲り(高リスク)は0.6以上で有効。
  let OU_TRUST = {};
  function setOuTrust(seat, v) {
    if (v == null) delete OU_TRUST[seat];
    else OU_TRUST[seat] = v;
  }
  const ouTrust = seat => OU_TRUST[seat] !== undefined ? OU_TRUST[seat] : 1.0;
  const TRUST_READ = 0.35, TRUST_DEFER = 0.6;
  // ===== 規約信頼度 (協力ロバスト性): 席が規約に従う度合い [0,1]。1=従う(既定)、低=人間/規約違反。
  // 低信頼席の規約ベース証拠を減衰: dcy(seat,λ)=1-trust·(1-λ) → trust=1で全λ・trust=0でλ無効(証拠なし)。
  // 提案E(PLAN_信頼値学習系統ブラッシュアップ_Fable5.md §3-E・裁定E1採用): app層は現状
  // setConvTrust(seat, convTrustVal())をOU_TRUST側にのみ注入しており(setOuTrustBoth)、
  // 本チャネル(setConvTrust/CONV_TRUST/dcy)への供給は意図的に行っていない。dcyは約40箇所の
  // 世界サンプリング証拠(規約ベース)を減衰する汎用チャネルであり、王持ち合図の的中度
  // (convTrustVal、王を持っているときにだけ観測できる狭い事象)をそのまま「一般的な規約準拠度」に
  // 転用すると意味論が過剰一般化される。一般符丁準拠率の実測(computeSignals/cfg.sighonest監査、
  // 既定OFF・UI専用)を接続してdcyへ供給する案(案E2)も検討したが、実データでの準拠率分布が
  // 無いまま接続すると較正されていない値がdcy約40箇所へ波及するリスクが実装コストに見合わず、
  // 本ビルドではE1(接続しない・意図を明文化するのみ)を採用する。E2は将来、実対局ログでの
  // 準拠率分布実測(提案A系)を経てから再検討する候補として温存する(コード変更なし)。
  let CONV_TRUST = {};
  function setConvTrust(seat, v) { if (v == null) delete CONV_TRUST[seat]; else CONV_TRUST[seat] = Math.max(0, Math.min(1, v)); }
  const convTrustOf = seat => CONV_TRUST[seat] !== undefined ? CONV_TRUST[seat] : 1.0;
  const dcy = (seat, lam) => 1 - convTrustOf(seat) * (1 - lam);
  // ⑥対人適応: 表専用trust(初/2/3攻め・受け表のみを緩和; convTrustとは独立)。既定1.0=従来挙動と厳密同一
  let TBL_TRUST = {};
  function setTblTrust(seat, v) { if (v == null) delete TBL_TRUST[seat]; else TBL_TRUST[seat] = Math.max(0, Math.min(1, v)); }
  const dcyT = (seat, f) => {
    const t = TBL_TRUST[seat] !== undefined ? TBL_TRUST[seat] : 1.0;
    return 1 - t * (1 - f);
  };
  // ===== 定石強度レベル: 2=全定石(現行) / 1=連携符丁のみ / 0=完全計算 (最上位判断のみ適用) =====
  let RULE_LEVEL = 2;   let MC_GATE_EARLY_REACH = 1; function setMcGateEarlyReach(n) { MC_GATE_EARLY_REACH = n ? 1 : 0; }   /* v246.0 MG: 手駒 8 枚でも後ろの敵リーチなら相方の攻めへの受けを MC で比べる（0 で v245.0 と同じ） */
  function setRuleLevel(v) { RULE_LEVEL = (v == null) ? 2 : Math.max(0, Math.min(2, v)); }
  let DIAG = null;
  function setDiag(d) { DIAG = d; }
  // 騙し香の混合率 (null=常時発火=従来)。伏せと攻めの2サイトを同一抽選でゲートし、
  // 鍵を「この席の最初の伏せのhist添字」に取ることで連動判断の整合を保証する。
  // し・香の扱い改善 (2026-06): 1巡目香の温存条件 + し攻め拒否の検出。既定ON、トグルは測定用。
  let SHI_KYO_FIX = true;
  function setShiKyoFix(on) { SHI_KYO_FIX = !!on; }
  // し攻めコミット(ユーザー原則2026-06): 一旦自分がしで攻めたら、途中で非しへ逸れず続行を維持する。
  // 例外は(a)ソルバー確定上がり(上位で解決)と(b)しを打つと敵が確実に受け上がりする場合のみ。
  let SHI_COMMIT = true;
  function setShiCommit(on) { SHI_COMMIT = !!on; }
  let SHI_COMMIT_REAL = true;   // コミット判定を「本物のし攻め」shiStarted(チーム最初の2攻めがし-し&相方非拒否)に限定。
  // ===== build v220.0: し攻めプロトコル v1.2(docs/PROTOCOL_し攻め_v1.2.md)への適合(第 1 便) =====
  //   C-06/C-16: コミット中(本物のし攻め・拒否なし・C-17 の中止なし)は Solver の非確定プランを し攻めに従属させる。
  //   C-07/C-13 例外: 確定上がり(worst-case)が し攻め継続 / し温存から逸れるときは (a) 敵の誰かがリーチ(残 2 枚以下)
  //                   または (b) 確定点 ≥ 手駒の し以外の最高点駒(K-14) のときだけ採用する。
  //   C-17: コミット後に敵が し で攻めたら即刻中止(以後 し は受け駒)。C-10: コミット中の敵の非し攻めは し以外の駒で受ける。
  //   SHI_PROTO: 0 = v219.5 と着手列が 1 手も変わらない / 1 = C-06・C-16・C-07・C-13 例外・C-17 / 2(既定) = 1 ＋ C-10 の受け規則。
  //   監査: docs/AUDIT_し攻め適合_v1.1.md(M1〜M9)。切り戻し: setShiProto(0) / #shiproto=0。
  let SHI_PROTO = 7;   // build v220.5: 既定を段 7(Q14 C-18 を C-07 に優先・Q15 H-6 と Solver の門の整合・Q17 K-17 の確定上がり)に上げる。6 = v220.4 / 5 = v220.3 / 4 = v220.2 / 3 = v220.1 / 2 = v220.0 / 0 = v219.5
  function setShiProto(n) { SHI_PROTO = Math.max(0, Math.min(7, n | 0)); }   let RVS_PASS = 1; const RVS_DIAG = {pass: 0, reach: 0, less: 0}; function rvsPassRule(view, attack, isPartnerAtk, st, lr) {   /* v220.46 RVS(逆し攻め・C-13 v1.4・Sonar 11-04): 敵の し攻めを し で受けられても、自軍の し の見込みが敵を上回るならパスして敵の し を枯らす */ if (RVS_PASS < 1 || SHI_PROTO < 7 || isPartnerAtk || attack !== "し" || !lr.includes("し")) return null; const hist = view.hist, seat = view.seat, sizes = view.sizes || {}; let X = null; for (let i = hist.length - 1; i >= 0; i--) if (hist[i].act === "attack") { X = hist[i].seat; break; } if (X === null || team(X) === team(seat) || shiStarted(hist, seat)) return null; if (!shiStarted(hist, X) || !teamAttacks(hist, X).every(h => h.koma === "し")) return null;   /* 本物の し攻め(§1: チームの最初の 2 攻めが し・し)で、し が続いている */ if ((sizes[X] != null ? sizes[X] : 8) <= 2) { RVS_DIAG.reach++; return null; }   /* 攻め手が残り 2 枚: パスすると伏せ＋攻めで上がられる */ const c = counter(view.hand), p = partnerOf(seat), myShi = c["し"] || 0; const u = Math.max(0, 10 - myShi - hist.filter(h => h.seat === seat && h.koma === "し").length - hist.filter(h => h.seat !== seat && h.koma === "し").length); const pE = Math.min(u, estimatePartnerShi(hist, seat, c, view, st)), pFree = Math.max(0, (sizes[p] != null ? sizes[p] : 8) - pE); let eK = 0, eFree = 0; for (const e of SEATS) { if (team(e) === team(seat)) continue; const sz = sizes[e] != null ? sizes[e] : 8; const k = Math.min(sz, Math.max(0, (inferPartnerHoldings(hist, e)["し"] || 0) - hist.filter(h => h.seat === e && h.koma === "し").length)); eK += k; eFree += Math.max(0, sz - k); } eK = Math.min(eK, Math.max(0, u - pE)); const r = Math.max(0, u - pE - eK), H = pFree + eFree + hist.filter(h => h.act === "bury" && h.koma === null).length; const tS = myShi + pE + (H > 0 ? r * pFree / H : 0), eS = eK + (H > 0 ? r * eFree / H : 0);   /* 見込み: 推定できる分(相方の合図・敵の し攻め=4 枚)＋残りを見えない枠の数で割り振る */ if (!(tS > eS)) { RVS_DIAG.less++; return null; } RVS_DIAG.pass++; return {type: "pass", src: "rule", why: "逆し攻め(C-13) — 敵のし攻めは し で受けずにパスして枯らす（自軍のし 見込み" + tS.toFixed(1) + "枚 ＞ 敵 " + eS.toFixed(1) + "枚）"}; }
  const SHI_PROTO_DIAG = {planGate: 0, defendPlanGate: 0, certainGate: 0, certainPass: 0, recvRule: 0, atkFilter: 0};
  function shiProtoDiag(reset) {
    const out = Object.assign({level: SHI_PROTO}, SHI_PROTO_DIAG, SHI_PROTO3_DIAG, SHI_PROTO4_DIAG, SHI_PROTO5_DIAG, SHI_PROTO6_DIAG, SHI_PROTO7_DIAG);
    if (reset) for (const k of Object.keys(SHI_PROTO_DIAG)) SHI_PROTO_DIAG[k] = 0;
    if (reset) for (const k of Object.keys(SHI_PROTO3_DIAG)) SHI_PROTO3_DIAG[k] = 0;
    if (reset) for (const k of Object.keys(SHI_PROTO4_DIAG)) SHI_PROTO4_DIAG[k] = 0;
    if (reset) for (const k of Object.keys(SHI_PROTO5_DIAG)) SHI_PROTO5_DIAG[k] = 0;
    if (reset) for (const k of Object.keys(SHI_PROTO6_DIAG)) SHI_PROTO6_DIAG[k] = 0;
    if (reset) for (const k of Object.keys(SHI_PROTO7_DIAG)) SHI_PROTO7_DIAG[k] = 0;
    return out;
  }
  // コミットの起点 = チームの 2 攻め目(本物のし攻め: shiStarted と同じ前提)の履歴添字。無ければ -1
  function shiCommitStartIdx(hist, seat) {
    if (!shiStarted(hist, seat)) return -1;
    let n = 0;
    for (let i = 0; i < hist.length; i++) { const h = hist[i]; if (h.act === "attack" && team(h.seat) === team(seat) && ++n === 2) return i; }
    return -1;
  }
  // C-17: コミット後に敵が し で攻めた → し攻めは中止(以後 shiCommitLive は false。し は受け駒として扱う)
  function shiCommitReleased(hist, seat) {
    if (!SHI_PROTO) return false;
    const i0 = shiCommitStartIdx(hist, seat);
    if (i0 < 0) return false;
    for (let i = i0 + 1; i < hist.length; i++) { const h = hist[i]; if (h.act === "attack" && h.koma === "し" && team(h.seat) !== team(seat)) return true; }
    return false;
  }
  // C-06 のコミット中: 本物のし攻め ∧ し攻め拒否なし ∧ C-17 の中止なし
  function shiCommitLive(hist, seat, st) {
    return !!SHI_PROTO && shiStarted(hist, seat) && !(st && st.rejShi && st.rejShi[seat]) && !shiCommitReleased(hist, seat);
  }
  // 受け側(C-13): 敵チームの本物のし攻め中で、自軍は し攻めしていない
  function shiDefending(hist, seat) { return shiStarted(hist, nextSeat(seat)) && !shiStarted(hist, seat); }
  // Solver プラン {first, second, score} が条文から逸れるか。0 = 逸れない / 1 = コミット中に し攻めから逸れる(C-06・C-11) / 2 = 受け側で し を伏せる(C-13)
  //   phase "bury": first = 伏せ駒・second = 攻め駒 / "respond": first = 受け駒・second = 攻め駒。し を持たない手・非し を持たない手には適用しない。
  function shiProtoDeviation(view, plan, phase, st) {
    if (!SHI_PROTO || !plan) return 0;
    const hand = view.hand, hist = view.hist, seat = view.seat;
    const nShi = hand.filter(k => k === "し").length;
    if (!nShi || nShi === hand.length) return 0;
    if (SHI_PROTO >= 6 && phase === "respond" && st && st.pendingAttack === "し" && st.attacker === partnerOf(seat) &&
        !partnerReachAtk(view, st) && shiSelfCommitted(hist, seat) && nShi <= 3 && !enemyShiExhausted(hist, seat, counter(hand))) {
      SHI_PROTO6_DIAG.c16K17Gate++;
      return 1;   // build v220.4(Q10・C-16/K-17): 自分も し で攻めた後の相方の し攻めを し 3 枚以下で受ける手はすべて逸脱(非確定は不採用・確定は C-07 の例外だけ通す)。相方リーチは C-18 に任せる
    }
    if (shiCommitLive(hist, seat, st)) {
      if (phase === "bury") {
        const surplus = nShi > Math.floor(hand.length / 2);   // 余剰の し は伏せて消費してよい(buryChoice「し攻め進行中」と同じ)
        return ((plan.first !== "し" || surplus) && plan.second === "し") ? 0 : 1;
      }
      return (plan.second === "し" || (plan.first === "し" && nShi === 1)) ? 0 : 1;
    }
    if (phase === "bury" && plan.first === "し" && shiDefending(hist, seat)) {
      if (SHI_PROTO >= 7 && hand.every(k => k === "し" || k === "王")) { SHI_PROTO7_DIAG.h6Dev++; return 0; }   // build v220.5(Q15・規範 v1.3 C-13・H-6): 手駒が し と王だけなら し を伏せるのは逸脱でない(規則 buryChoice と同じ)
      return 2;
    }
    return 0;
  }
  // 非確定プラン(solverTeam / solverRead / solverDom / solverKyoP): 逸れるなら採用しない(C-16)
  function shiProtoPlanOk(view, plan, phase, st) {
    const d = shiProtoDeviation(view, plan, phase, st);
    if (d === 1) SHI_PROTO_DIAG.planGate++; else if (d === 2) SHI_PROTO_DIAG.defendPlanGate++;
    return d === 0;
  }
  // 確定プラン(worst-case の solveWin): 逸れるときは (a) 敵の誰かが残 2 枚以下 または (b) 確定点 ≥ 手駒の し以外の最高点駒(K-14) でだけ採用(C-07・C-13 例外)
  function shiProtoCertainOk(view, plan, phase, st) {
    if (shiProtoDeviation(view, plan, phase, st) === 0) return true;
    const seat = view.seat, sizes = view.sizes || {};
    const enemyReach = SEATS.some(s => team(s) !== team(seat) && (sizes[s] != null ? sizes[s] : 8) <= 2);
    const line = Math.max(POINTS["し"], ...view.hand.filter(k => k !== "し").map(k => POINTS[k] || 0));
    if (enemyReach || plan.score >= line) { SHI_PROTO_DIAG.certainPass++; return true; }   if (certainWinsMatch(st, seat, plan.score)) { MATCH_WIN_DIAG.c07++; return true; }   /* v245.0 MW: C-07 例外 (c)（規範 v1.12）。確定上がりでマッチが決まるなら し攻めの線より先に取る */
    if (SHI_PROTO >= 7 && phase === "respond" && st && st.pendingAttack === "し" && partnerReachAtk(view, st)) {   // build v220.5(Q14・規範 v1.3 C-07/C-18・裁定 L-1): 相方リーチの し攻めへの応答は C-07 の門で退けず、続く C-18 の点比較(shiProtoC18Ok)で決める
      SHI_PROTO7_DIAG.c18First++;
      return true;
    }
    if (SHI_PROTO >= 7 && phase === "respond" && st && st.pendingAttack === "し" && st.attacker === partnerOf(seat) && !partnerReachAtk(view, st) &&
        shiSelfCommitted(view.hist, seat) && view.hand.filter(k => k === "し").length <= 3 && !enemyShiExhausted(view.hist, seat, counter(view.hand))) {   // build v220.5(Q17・裁定 L-6): コミット後の相方の し攻め(K-17)への応答では、確定上がりを C-07 の門にかけない(G-2 の見直し。非確定は従来どおり Q10 で退ける)
      SHI_PROTO7_DIAG.k17CertTake++;
      return true;
    }
    SHI_PROTO_DIAG.certainGate++;
    if (SHI_PROTO >= 6 && phase === "respond") _c18CertGateView = view;   // build v220.4(Q13): 理由文のためだけ
    return false;
  }
  // ===== build v220.1: し攻めプロトコル v1.2 への適合(第 2 便・SHI_PROTO 段 3) =====
  //   C-05(K-9): 初回応答は し枚数と受け幅で決める(4枚+ 乗る / 3枚広 パス / 3枚狭・1〜2枚 し受けで中止の合図 / 0枚 パス)。
  //   C-05(K-17): コミット後(自分も し で攻めた後)の相方の し攻めは、し 3 枚以下なら受けずに通す(し を受けに回さない・C-10)。
  //               4 枚以上は受けて し で攻めてよい。敵の し が枯れたと推定できるときは枚数によらず受けてよい(K-15)。
  //   C-18(K-10・K-16): 相方リーチ(残 2 枚)の し攻めは、自分に確定上がりが無ければ通す。あるときは点を比べ、自分が高いときだけ受ける(同点は通す)。
  //                     ただし敵に上がられる恐れ(K-4)があれば自分が確定上がりする。
  //   C-04: 相方の し を し で受けた直後の攻めは、乗ったなら し・中止の合図なら し以外。
  //   段 3 で不発にすると v220.0 と着手列が 1 手も変わらない(#shiproto=2)。
  const SHI_PROTO3_DIAG = {c05Ride: 0, c05Pass: 0, c05Reject: 0, k17Pass: 0, c18Yield: 0, c18Take: 0, c04Atk: 0, tieBreakShi: 0};
  // build v220.2: 段 4(C-18 完遂・C-17 中止後漏れ・伏せ整理)の発火計測(Q1〜Q5・§8 リスク S5)
  const SHI_PROTO4_DIAG = {c18PfConst: 0, c18NoCertPass: 0, c17BuryBlock: 0, c11BuryKeep: 0, c04AtkPriority: 0, c18Guard: 0};
  // build v220.3: 段 5(Q6 C-13免疫・Q7 C-18塞ぎ・Q8 C-18設計し直し)の発火計測(§4-1)
  const SHI_PROTO5_DIAG = {c13ImmuneKeep: 0, c18NonCertPass: 0, c18CmpTake: 0, c18K4Take: 0, c18CmpYield: 0};
  let _c18YieldView = null;   // build v220.3(H8): shiProtoC18Ok5 の「通す」で立てた view と shiProtoRespondRule の view が同じかの目印
  // build v220.4: 段 6(Q9 C-09 計数・Q10 C-16 一般化・Q11 逆し攻め・Q12 王飛角後回し・Q13 C-18 の残り)の発火計測
  const SHI_PROTO6_DIAG = {c09GateShi: 0, c16K17Gate: 0, c13Reverse: 0, c13KeepBig: 0, c18OuFix: 0};
  let _c18CertGateView = null;   // build v220.4(Q13): 応答で確定プランを C-07 の門が退けた決定の view(理由文のためだけ・判断には使わない)
  // build v220.5: 段 7(Q14 C-18 を C-07 に優先・Q15 H-6 と Solver の門の整合・Q17 K-17 の確定上がり)の発火計測
  const SHI_PROTO7_DIAG = {c18First: 0, h6Dev: 0, k17CertTake: 0};
  // 自分が し で攻めた後か(チーム単位の shiCommitLive と区別する。v220.0 レビューの申し送り 1)
  function shiSelfCommitted(hist, seat) { return iAttackedShi(hist, seat); }
  // K-12: し以外の手駒で受けられる敵の攻め種(王飛角金銀馬香の 7 種)の数。4 以上なら「受けが広い」
  function recvWidthNonShi(hand) {
    const h = hand.filter(k => k !== "し");
    let w = 0;
    for (const k of ["王", "飛", "角", "金", "銀", "馬", "香"]) if (legalReceives(h, k).length > 0) w++;
    return w;
  }
  // 相方が攻め手で残 2 枚(流れれば確定上がり)か
  function partnerReachAtk(view, st) {
    if (!st || !st.attacker || st.attacker !== partnerOf(view.seat)) return false;
    const sz = view.sizes ? view.sizes[st.attacker] : (st.hands && st.hands[st.attacker] ? st.hands[st.attacker].length : null);
    return sz === 2;
  }
  // C-18 の「相方の上がり点」推定(D-1 案 A: 確定的に演繹できるときだけ点を入れる。できなければ null)
  function partnerFinishPtsEst(view, st) {
    const p = partnerOf(view.seat);
    if (partnerOuPairWin(view.hist, p, view.seat, view.hand)) return POINTS["王"];   // 王ペア演繹 = 王上がり 50 点が確定
    const un = unseenCounts(view.hand, view.hist);
    const ouAtk = view.hist.some(h => h.seat === p && h.act === "attack" && h.koma === "王");
    if (ouAtk && (un["王"] || 0) <= 0) return POINTS["王"];                          // 公開王攻めで敵に王なし
    if (SHI_PROTO >= 4) { SHI_PROTO4_DIAG.c18PfConst++; return POINTS["飛"]; }          // build v220.2(C-18・案D・Q1): 演繹できなければ定数 40 とみなす(段 3 以下は従来どおり null)
    return null;                                                                     // 推定できない(段 3 以下)
  }
  // 自分が受けたときの確定上がり点(worst-case プランの得点)。プランが無ければ -1
  function myCertainPts(plan) { return plan && typeof plan.score === "number" ? plan.score : -1; }   let YIELD_MATCH_GUARD = 1; const YIELD_MATCH_DIAG = {n: 0}; function setYieldMatchGuard(n) { YIELD_MATCH_GUARD = n ? 1 : 0; } function yieldMatchDiag() { return Object.assign({}, YIELD_MATCH_DIAG); }   let KYO_NEXT_PASS = 0; const KYO_NEXT_PASS_DIAG = {n: 0}; function setKyoNextPass(n) { KYO_NEXT_PASS = n ? 1 : 0; } function kyoNextPassDiag() { return Object.assign({on: KYO_NEXT_PASS}, KYO_NEXT_PASS_DIAG); }   let MATCH_WIN_GUARD = 1; const MATCH_WIN_DIAG = {c07: 0, c18: 0}; function setMatchWinGuard(n) { MATCH_WIN_GUARD = n ? 1 : 0; } function matchWinDiag() { return Object.assign({}, MATCH_WIN_DIAG); } function certainWinsMatch(st, seat, pts) { return MATCH_WIN_GUARD === 1 && !!st && !!st.matchScores && Number.isFinite(st.matchScores[team(seat)]) && Number.isFinite(st.matchTarget) && st.matchTarget > 0 && typeof pts === "number" && pts > 0 && st.matchScores[team(seat)] + pts >= st.matchTarget; }   /* v245.0 MW: 確定上がりの点で自軍がマッチ（先取点）に届くか（v225.0 の支配の守りと同じ条件。点・先取点が数でなければ偽） */
  // C-18: 確定 Solver が相方リーチの し攻めを受けようとしたとき、通すべきなら false
  //   注: st.pendingAttack は駒名の文字列なので、呼び出し側の attack をそのまま受け取る
  function shiProtoC18Ok(view, plan, attack, st, o) {
    if (SHI_PROTO < 3 || !plan) return true;
    if (attack !== "し" || !partnerReachAtk(view, st)) return true;
    if (SHI_PROTO >= 5) return shiProtoC18Ok5(view, plan, st);   /* v245.0 MW: マッチの点を見るため st を渡す */
    const pf = partnerFinishPtsEst(view, st);
    if (pf == null) return true;                                     // D-1 案 A: 演繹できなければ点を比べず従来どおり受ける(台帳を作らない)。build v220.2: H1(案D)により段 4 の pf は POINTS["飛"]未満に落ちないため、ここに到達するのは段 3 以下のみ
    if (myCertainPts(plan) > pf) { SHI_PROTO3_DIAG.c18Take++; return true; }
    if (SHI_PROTO >= 4) {
      const sizes = view.sizes || {};
      const enemyReach = SEATS.some(s => team(s) !== team(view.seat) && (sizes[s] != null ? sizes[s] : 8) <= 2);
      if (enemyReach) { SHI_PROTO3_DIAG.c18Take++; return true; }   // build v220.2(E-5・H9・rev.4): K-4「敵に上がられる恐れ」は条文どおり敵リーチで見る(段4限定。flowbackYieldPassは広すぎるため撤去。shiProtoCertainOkと同一字面)
    } else {
      const fy = flowbackYieldPass(view, attack, true, st, o);      // build v220.2(rev.4): 段3(v220.1)の字面をそのまま残す
      if (!fy) { SHI_PROTO3_DIAG.c18Take++; return true; }
    }
    SHI_PROTO3_DIAG.c18Yield++;
    return false;                                                    // 同点は通す(K-16)
  }
  // build v220.3(Q8・C-18 設計し直し): P(相方の上がり点 < own)。相方の残り 2 枚を「自分から見えない駒」から一様に 2 枚引いたものとみなす。
  //   演繹(王ペア・公開王攻めで敵に王なし)が立てば相方は 50 点で確定。乱数を使わない閉じた式(ロールアウト内でも同じ)。
  function partnerFinishPLess(view, own) {
    const p = partnerOf(view.seat);
    if (partnerOuPairWin(view.hist, p, view.seat, view.hand)) return POINTS["王"] < own ? 1 : 0;
    const un = unseenCounts(view.hand, view.hist);
    const ouAtk = view.hist.some(h => h.seat === p && h.act === "attack" && h.koma === "王");
    if (ouAtk && (un["王"] || 0) <= 0) { if (SHI_PROTO >= 6) SHI_PROTO6_DIAG.c18OuFix++; else return POINTS["王"] < own ? 1 : 0; }   // build v220.4(Q13): 相方が王で攻め未見の王が無い = 相方はもう王を持たない。50 点とみなすのは段 5 以下だけ(段 6 は一様分布へ)
    const ks = Object.keys(un).filter(k => (un[k] || 0) > 0);
    let T = 0; for (const k of ks) T += un[k];
    if (T < 2) return 0;                                   // 見積もれない → 通す側
    let pl = 0;
    for (const x of ks) for (const y of ks) {
      const pxy = x === y ? un[x] * (un[x] - 1) / (T * (T - 1)) : un[x] * un[y] / (T * (T - 1));
      const v = x === y ? 2 * POINTS[x] : Math.max(POINTS[x], POINTS[y]);
      if (v < own) pl += pxy;
    }
    return pl;
  }
  // build v220.3(Q8): 段 5 の C-18。確定プランのみここに来る(非確定は shiProtoC18OkNC)
  function shiProtoC18Ok5(view, plan, st) {
    const own = myCertainPts(plan);   if (certainWinsMatch(st, view.seat, own)) { MATCH_WIN_DIAG.c18++; return true; }   /* v245.0 MW: C-18 の例外（規範 v1.12）。自分の確定上がりでマッチが決まるなら点比べをせず受ける */
    if (partnerFinishPLess(view, own) > 0.5) { SHI_PROTO5_DIAG.c18CmpTake++; return true; }   // 自分の方が高いと想定される(同点は < に入らない = K-16)
    const sizes = view.sizes || {};
    const enemyReach = SEATS.some(s => team(s) !== team(view.seat) && (sizes[s] != null ? sizes[s] : 8) <= 2);
    if (enemyReach) { SHI_PROTO5_DIAG.c18K4Take++; return true; }                             // K-4(E-5 のまま・敵リーチ)
    SHI_PROTO5_DIAG.c18CmpYield++;
    _c18YieldView = view;   // build v220.3(H8): shiProtoRespondRule と同じ view か照合するための目印
    return false;
  }
  // build v220.3(Q7・C-18 末尾): 確定でない Solver プラン(solverRead・solverTeam・solverKyoP)用。段 5 では相方リーチの し攻めを受けない
  function shiProtoC18OkNC(view, plan, attack, st, o) {
    if (SHI_PROTO < 5) return shiProtoC18Ok(view, plan, attack, st, o);   // 段 4 以下は v220.2 の字面そのもの
    if (!plan || attack !== "し" || !partnerReachAtk(view, st)) return true;
    SHI_PROTO5_DIAG.c18NonCertPass++;
    return false;
  }
  // C-05(K-9・K-17)・C-18 の応答規則。発火時は決定を、しないときは null を返す
  function shiProtoRespondRule(view, attack, isPartnerAtk, st, o, lr) {
    { const _rv = rvsPassRule(view, attack, isPartnerAtk, st, lr); if (_rv) return _rv; }   /* v220.46 RVS: 敵の し攻めは し で受けずにパス(逆し攻め・C-13 v1.4) */ if (SHI_PROTO < 3 || !isPartnerAtk || attack !== "し") return null;
    const hand = view.hand, hist = view.hist, seat = view.seat;
    const c = counter(hand);
    const nShi = c["し"] || 0;
    if (!lr.includes("し")) return null;                       // し で受けられないなら本規則の対象外
    const exhausted = enemyShiExhausted(hist, seat, c);        // K-15: 枯れ推定
    // C-18(「自分に確定上がりがなければ通す」): 相方リーチの し攻めは C-05 の応じ方(乗る/中止の合図)より優先して通す。
    //   確定上がりは F2 で判定済みなので、ここに来る時点で自分に確定上がりは無い。
    //   止めうる敵の受け確率は既存の flowbackYieldPass(枚数読み台帳・残りの応答者のうち敵だけ・build v188 の単一の真実の源)に委ねる。
    //   生の未見枚数で代用してはならない — し攻めの応答局面では未見の し がほぼ常に残り、いつも「止められる」側に倒れる(rev.3)。
    if (partnerReachAtk(view, st)) {
      if (SHI_PROTO >= 4) {   // build v220.2(C-18・E-1裁定・Q2): 自分に確定上がりが無い局面は pBlock ガードを外し無条件に通す
        SHI_PROTO4_DIAG.c18NoCertPass++; if (!((o && o.noMC) || flowbackYieldPass(view, attack, true, st, o))) { SHI_PROTO4_DIAG.c18NoCertPass--; SHI_PROTO4_DIAG.c18Guard++; } else   /* v220.53 C18(v1.5・K-26): 敵が受ける見込みが低いときだけ通す。高ければ C-05 へ */
        return {type: "pass", src: "rule", why: (SHI_PROTO >= 5 && _c18YieldView === view)
          ? (SHI_PROTO >= 6 ? "相方リーチのし攻め(C-18) — 相方の点が同じか高いと想定されるため通す(K-10・K-16)" : "相方リーチのし攻め(C-18) — 相方の方が高い点で上がると想定されるため通す(K-10・K-16)")
          : (SHI_PROTO >= 6 && _c18CertGateView === view) ? "相方リーチのし攻め(C-18) — 確定上がりはあるが、し攻めを優先して(C-07)相方に通す"
          : "相方リーチのし攻め(C-18) — 自分に確定上がりが無く、敵が受ける見込みも低いため通す(K-26)"};   // build v220.4(Q13): 理由文だけ(判断は変えない)
      }
      const fy = flowbackYieldPass(view, attack, true, st, o);
      if (fy) { SHI_PROTO3_DIAG.c18Yield++; return {type: "pass", src: "rule", why: fy.why}; }
    }
    if (shiSelfCommitted(hist, seat)) {
      // K-17: コミット後は し 3 枚以下なら受けずに通す(し を受けに回さない)。4 枚以上・枯れ推定は受けてよい
      if (nShi <= 3 && !exhausted) {
        SHI_PROTO3_DIAG.k17Pass++;
        return {type: "pass", src: "rule", why: "し攻め中の応答(C-05 K-17) — し" + nShi + "枚は受けに回さず通す（敵に受けさせて枯らす）"};
      }
      return null;   // 4 枚以上・枯れ推定 → 従来の経路(受けMC・receiveChoice)に任せる
    }
    // 初回応答(K-9)
    if (nShi >= 4) { SHI_PROTO3_DIAG.c05Ride++; return {type: "receive", koma: "し", src: "rule", why: "相方のし攻めに乗る(C-05 K-3) — し" + nShi + "枚で受けて し で攻め返す"}; }
    if (nShi === 0) { SHI_PROTO3_DIAG.c05Pass++; return {type: "pass", src: "rule", why: "相方のし攻めに応じる(C-05) — し0枚のため受けられない"}; }
    if (nShi === 3) {
      const w = recvWidthNonShi(hand);
      if (w >= 4) { SHI_PROTO3_DIAG.c05Pass++; return {type: "pass", src: "rule", why: "相方のし攻めに応じる(C-05 K-9) — し3枚・受け幅" + w + "(広)のためパスし、次の手番で し で攻める"}; }
      SHI_PROTO3_DIAG.c05Reject++;
      return {type: "receive", koma: "し", src: "rule", why: "し攻め中止の合図(C-05 K-13) — し3枚・受け幅" + w + "(狭)のため受けて し以外で攻める", intent: {rejectShi: true}};
    }
    if (exhausted) { SHI_PROTO3_DIAG.c05Ride++; return {type: "receive", koma: "し", src: "rule", why: "し攻めに乗る(K-15) — 敵のし枯渇推定のため し" + nShi + "枚でも受けて し で攻める"}; }
    SHI_PROTO3_DIAG.c05Reject++;
    return {type: "receive", koma: "し", src: "rule", why: "し攻め中止の合図(C-05) — し" + nShi + "枚のため受けて し以外で攻める", intent: {rejectShi: true}};
  }
  // C-04: 相方の し を し で受けた直後の攻めは符丁の意味に合わせる。"し" = 乗った(4枚+) / "非し" = 中止の合図 / null = 対象外
  function shiProtoC04Want(view, c) {
    if (SHI_PROTO < 3) return null;
    const hist = view.hist, seat = view.seat;
    let ri = -1;
    for (let i = hist.length - 1; i >= 0; i--) {      // 自席の直近の行動が「受け」であること(間に自分の攻めが無い)
      const h = hist[i];
      if (h.seat === seat && h.act === "attack") return null;
      if (h.seat === seat && h.act === "receive") { ri = i; break; }
    }
    if (ri < 0 || hist[ri].koma !== "し") return null;
    let pa = null;
    for (let i = ri - 1; i >= 0; i--) if (hist[i].act === "attack") { pa = hist[i]; break; }
    if (!pa || pa.koma !== "し" || pa.seat === seat || team(pa.seat) !== team(seat)) return null;
    return ((c["し"] || 0) >= 3) ? "し" : "非し";     // 受けで 1 枚使った後に 3 枚以上 = 受ける前に 4 枚以上(K-3)
  }
  function setShiCommitReal(on) { SHI_COMMIT_REAL = !!on; }   // false=旧iAttackedShi(ごめんなさいのし1枚で誤コミット)
  // 相方のし攻めへの応答時、非し手が強ければし攻めに乗らず拒否(非し攻めへ)。ユーザー提案(2026-06)。
  let SHI_REJECT_STRONG = true;   // ユーザー戦術・検証でマッチ中立(z=-0.30)・既定ON
  function setShiRejectStrong(on) { SHI_REJECT_STRONG = !!on; }
  // 王ペア秘匿: し攻め拒否の二段で、非王の合法非し手があるなら王ペアを温存する(安易に王2枚を晒さない/人間定石)。既定ON
  let SHI_REJ_OU_HIDE = true;
  // し支持優先: し3枚以上あり相方がし攻め中なら「非し手が強い」拒否をせず相方のし攻めを支持し、王等の強手は温存。既定ON
  let SHI_REJ_SUPPORT_SHI = true;
  // 相方のし攻めに「乗る」(受ける)とき、受け後も自分でし攻めを継続できるよう手元にし1枚以上を残す要件。
  // 1=要件あり(=し2枚以上のときだけ乗る・既定) / 0=従来(最後の1枚でも乗る→直後の攻めでし切れ→非しに逸れる)
  // 最後の1枚で乗ると相方のリードを切ったうえ継続不能になり、能登・宇出津の「し薄で続行は敵に塩」に反する。
  let SHI_RIDE_KEEP = 1;
  function setShiRideKeep(m) { SHI_RIDE_KEEP = m | 0; }
  // 【相方上がり通し】(build v187) PLAN_相方上がり通し_し受け誤り_Opus5.md
  // 相方(=攻め手)が手駒ちょうど2枚の局面で、この攻めが流れれば(全員パス)、advance()は
  // 攻め手へ手番を戻しphase="bury"に遷移する(伏せ1+攻め1=確定上がり)。この局面で
  // 「し攻め継続」等の専用ルールが手番を奪って受けてしまうと、確定していたはずの相方の
  // 上がりを自ら破棄することになる(第5局#25型: Wが受けた結果N20点勝ち、パスしていれば
  // E30点勝ちだった。診断はPLAN文書§0参照)。既定true。setFlowbackYield(false)でv186
  // (=v183〜v186)と完全に同一の挙動に戻る(この1行の条件分岐に閉じる)。
  let FLOWBACK_YIELD = true;
  let FLOWBACK_TH = 0.50;
  function setFlowbackYield(on) { FLOWBACK_YIELD = !!on; }
  function setFlowbackTh(t) { FLOWBACK_TH = +t; }
  // 【相方上がり通し・上位化】(build v188) 上のFLOWBACK_YIELDガードを、受けMCゲートより
  // 前段(policyAction内)でも評価するかどうか。false=v187と完全に同一の挙動(strongティア
  // 既定では本ガードが受けMCゲートに阻まれ不発のまま)。既定true(build v188出荷時)。
  // 根拠: Phase0/NULL等価性/R3安全性/レイテンシ/Playwright実機検証は全て合格。「流れれば
  // 相方が確定上がり」は構造的事実だが、FLOWBACK_TH=0.50下の判断自体は約31%で敵に
  // 止められる賭けであり、A/B(strongティアCRNペアリング456ペア)は目標情報ペア数150件に
  // 対し実測9件で判定不能(検出力不足、計画§6-4一次基準の第1枝=paired勝率95%CI下限49.74%
  // も不成立)。true化は基準充足による自動昇格ではなく、変更が着手を書き換える局面が
  // 約340〜490局に1回と極めて限定的(監査カウンタ全0・協力指標差1pt未満・情報ペアの
  // 方向性は新経路側に緩やかに優勢)という点を踏まえたSonarの裁量判断。
  // 詳細はIMPLEMENTATION_REPORT_相方上がり通し上位化_build_v188_Sonnet5.md参照。
  // FLOWBACK_YIELD=false のときは本トグルの値によらず新経路も停止する。
  let FLOWBACK_PREMC = true;
  function setFlowbackPreMc(on) { FLOWBACK_PREMC = !!on; }
  // 非し手の強さ判定: 2ペア以上 / 大駒(飛角)ペア / 金銀馬香が3枚以上
  // 非し手の強さ判定 (ユーザー基準 2026-06): 以下のいずれかで真。
  //  (1) 馬金銀香の2ペア以上 (例 金金銀銀) — ただし数学的に(3)に包含される (2ペア=金銀馬香4枚)
  //  (2) 大駒(飛/角)ペア   (3) 金銀馬香が3枚以上
  // ※王はペアに数えない(王ペアは受けが広くし攻め維持に有利なため拒否対象外)。実質「(2) or (3)」。
  function strongNonShi(c) {
    let pairs = 0;
    for (const k of ["金", "銀", "馬", "香"])
      if ((c[k] || 0) >= 2) pairs++;
    if (pairs >= 2) return true;
    if ((c["飛"] || 0) >= 2 || (c["角"] || 0) >= 2) return true;
    if (((c["金"] || 0) + (c["銀"] || 0) + (c["馬"] || 0) + (c["香"] || 0)) >= 3) return true;
    return false;
  }
  let KYOU_MIX = null;
  function setKyouMix(p) { KYOU_MIX = (p == null) ? null : Math.max(0, Math.min(1, p)); }
  function kyouMixDraw(idx, seat) {
    if (KYOU_MIX === null) return true;
    const r = mulberry32((0xDA51 ^ (idx * 2654435761) ^ (SEATS.indexOf(seat) * 40503)) >>> 0);
    return r() < KYOU_MIX;
  }
  function myFirstBuryIdx(hist, seat) {
    for (let i = 0; i < hist.length; i++)
      if (hist[i].seat === seat && hist[i].act === "bury") return i;
    return hist.length;   // 未伏せ = これから書かれる位置
  }
  const LAMBDA_SIG = 0.15;     // P(合図 | 王なし) — 規約下では合図はほぼ真
  function signalEvidence(view) {
    return [];   // v241.0: 王の合図の読み（SIG_READ・既定 false）を消した。読み手の口だけ残す
  }

  // ===== パス違反判定の方針鏡映: 1巡目の温存定石 (香温存・王温存・飛角の狭広) を考慮 =====
  // 従来の「受け手保有=違反」は自前の温存定石と矛盾し、誤った負の証拠を生んでいた (2026-06較正修正)。
  let PASS_MIRROR = true;
  function setPassMirror(on) { PASS_MIRROR = !!on; }
  // ===== 王温存の鏡映拡張 (build v183 / PLAN_信念モデル2巡目以降王温存未考慮_Opus5.md) =====
  // 現行は e.round>=2 と e.byPartner を無条件で「受けられるなら受けたはず」と判定していたが、
  // 地上真実(自己対戦300局・受け可能局面のみ)の実測パス率は
  //   敵・2巡目・王切りのみ  : 24.4% (続きなし条件下では45.4%)   ← 強判定は誤り
  //   敵・2巡目/3巡目・同駒  : 8.2% / 1.8%                        ← 強判定は正しい(触らない)
  //   相方・全巡(同駒/王切り): 86〜94%                            ← 強判定は全面的に誤り
  // であり、王(UNCUTTABLEを除く全攻めを受けられる唯一の万能駒)の温存局面だけを緩和する。
  // 相方経路は OPP_PROFILE 未注入時 evLambda=1.0 で死値だが、実機では人間席に profile が
  // 注入され lamP≈0.60 で有効化されるため、実害があるのはむしろ実機側である。
  // 王切り経路 = 「同駒を持たず、王を持ち、その攻めが王で切れる」局面。ここだけを緩和対象にする。
  function ouKeepPath(held, e) {
    const a = e.attack;
    let same = 0, ou = 0;
    for (const x of held) { if (x === a) same++; else if (x === "王") ou++; }
    if (same >= 1) return false;                 // 同駒受けは全巡・全席で現行どおり厳格に扱う
    if (a === "王" || UNCUTTABLE.has(a)) return false;   // 王攻め・香し攻めは王で切れない
    return ou >= 1;
  }
  function passViolates(held, e) {
    if (!PASS_MIRROR || e.byPartner || !e.round || e.round >= 2)
      return held.some(r => validReceive(r, e.attack));
    const a = e.attack;
    const c = {};
    for (const x of held) c[x] = (c[x] || 0) + 1;
    if ((c[a] || 0) >= 1) {
      // 上家様子見の鏡映: 有効時は1st応答の1巡目金銀馬同駒パスは定石どおり
      if (KAMIZA_WAIT > 0 && e.firstResp &&
          (KAMIZA_WAIT === 2 ? a === "銀" : ["金", "銀", "馬"].includes(a)))
        return false;
      if (a === "香" && SHI_KYO_FIX) {
        // 1巡目香温存の鏡映: 続き (し以外ペア or し4) がある時だけ受ける
        c["香"]--;
        const hasPair = Object.keys(c).some(k => k !== "し" && c[k] >= 2);
        return hasPair || (c["し"] || 0) >= 4;
      }
      return true;                                   // 同駒受けは無条件 (香以外)
    }
    // 同駒なし: 王切りのみが受け手 (香・しは王切り不可)
    if (a === "王" || UNCUTTABLE.has(a) || (c["王"] || 0) < 1) return false;
    // 弱い手の1巡目王温存: 続きがなければ切らない → パスは定石どおり
    c["王"]--;
    const hasPair2 = Object.keys(c).some(k => k !== "し" && c[k] >= 2);
    if (!hasPair2 && (c["し"] || 0) < 4) return false;
    if (a === "金" || a === "銀" || a === "馬") return false;   // 1巡目は無条件王温存
    // 飛角: 手が狭く敵に残りがあれば王切り → パスは違反
    const narrow = new Set(held).size <= 3;
    const enemyRemaining = Math.max(0, KOMA_COUNT[a] - (e.vis || 0));
    if (enemyRemaining >= 1) return narrow;
    return narrow && (c["香"] || 0) === 0;
  }

  // ===== 案D: 王温存パス証拠の較正λ (build v184 / PLAN_案D_較正λ_王温存パス証拠_Opus5.md) =====
  // build v183 は「王切り経路なら違反判定を完全に免除(w×1)」という二値処理を入れたが、
  // 統制実験で王Brier +4.7% / ESS +2.0% (重み分布の平坦化) という副作用が確認された
  // (原因究明レポート_PASS_OU_KEEP_Brier悪化のメカニズム_Sonnet5.md)。免除は
  // 「実測パス率が24〜94%」という中間的な知見を「常に違反でない」へ過剰単純化し、
  // 重み積を構成する項を丸ごと消してしまうため、候補世界間の相対差が縮む。
  // 本ブロックは免除をやめ、実測パス率をそのままλとする段階的減衰へ置き換える。
  //
  //   層1 PASS_OU_LAM: 敵の攻めへの王温存パスをバケット別λで較正 (自己対戦で検証可能)
  //     0 = OFF (NULL等価・既定)
  //     1 = 集約λ (敵2巡目以降を一律 OUK_E_AGG) ※Brier改善しない。後退用
  //     2 = バケット分割λ (続きあり/続きなし/3巡目)  ※採用。王Brier −1.2%前後(t<−5)
  //   層2 PASS_OU_HUM: OPP_PROFILE注入席(=実機の人間席)だけ人間較正λを使う
  //     0 = OFF (既定)
  //     1 = ON。profile未注入では構造的に完全な不発 = 自己対戦の測定を一切汚さない
  //
  // 層1と層2の役割分担 (PLAN_案D §0.1/§0.3):
  //   自己対戦の地上真実はAI席の行動分布であり、人間の王温存はAIより広い。したがって
  //   地上真実に忠実なλ(層1)だけでは報告局面(第5局38手目)は直らない。報告局面の修正は
  //   人間席にのみ適用される層2が担う。逆に層2を自己対戦Brierで評価してはならない
  //   (4席ともAIの条件では「AIを人間としてモデルする」ことになり構造的に悪化する)。
  //
  // ★実装時の再測定について(PLAN_案D §6.1 0-a の追試結果):
  //   計画書§0.5のλ根拠(原計画の300試合実測)をExecutorが独立追試したところ、
  //   敵2巡目・続きなし/集約バケットで+9〜11ptの乖離(計画の±5pt許容を超過)が出たため、
  //   Sonarの指示によりExecutor側で300試合(自己対戦・本番同一opts、seed 90001-90300)を
  //   再測定し、その値でλ定数を置き直した(検証レポート_Phase0地上真実追試の不一致_Sonnet5.md)。
  //   再測定後もバケット分割λが王Brierを有意に改善すること(t<-5、複数サンプルで再確認)、
  //   および層2 humE=0.70で報告局面が飛に修正されること(僅差S=45.5%)は変わらず成立した。
  //   ただし旧λでの安全マージン(S=47.6%)より薄くなったため、OUK_HUM_Eは0.70→0.75に
  //   引き上げてマージンを確保した(S=47.5%、旧λでの結果とほぼ同水準)。
  let PASS_OU_LAM = 2;   // build v185: 層1(バケット分割λ)を既定ONへ昇格(§7.2条件9/9中8合格・条件7[勝率下限]は僅差0.07pt差でSonar判断により実質達成扱い)
  let PASS_OU_HUM = 1;   // build v185: 層2(人間較正λ)を既定ONへ昇格(§7.3条件5/5すべて合格)
  function setPassOuLam(m) { PASS_OU_LAM = m | 0; }
  function setPassOuHum(m) { PASS_OU_HUM = m | 0; }
  // λ定数: Executorによる自己対戦300試合の再測定(2026-08-22、seed 90001-90300、本番同一opts)を
  // 現行の事前分布 lamE=Beta(2,8)平均0.20 / lamP=Beta(6,4)平均0.60 で縮小した値。
  //   敵2巡目・王切りのみ・続きあり : k/n = 100/996  = 10.0% → (100+2)/(996+10)  = 0.1014
  //   敵2巡目・王切りのみ・続きなし : k/n = 591/1044 = 56.6% → (591+2)/(1044+10) = 0.5626
  //   敵3巡目以降・王切りのみ(併合) : k/n = 39/497   = 7.8%  → (39+2)/(497+10)   = 0.0809
  //   敵2巡目・王切りのみ(集約)     : k/n = 691/2040 = 33.9% → (691+2)/(2040+10) = 0.3380
  //   相方全巡・王切りのみ(併合)    : k/n = 2490/2674= 93.1% → (2490+6)/(2674+10)= 0.9300
  // 検証レポート_Phase0地上真実追試の不一致_Sonnet5.md にPlanner版(計画書§0.5)との
  // 乖離と再測定の詳細を記載。3巡目は続き条件で分割せず併合値を使う(過適合回避、計画踏襲)。
  const OUK_E2_CONT   = 0.1014;
  const OUK_E2_NOCONT = 0.5626;
  const OUK_E3        = 0.0809;
  const OUK_E_AGG     = 0.3380;
  const OUK_FLOOR     = 0.05;    // 重み縮退防止のλ下限 (既存 kakuSigEvidence の λ=0.05 と同水準)
  // 層2の人間較正λ。自己対戦では観測できない量であり、現時点では実測値ではなく設計パラメータ。
  //   OUK_HUM_E: 人間は「続き」の有無に関わらず王を温存する(報告局面がまさに"続きあり"での温存)
  //              ため続き条件で分割しない。再測定後のλ(層1)を前提に報告局面を再スイープした
  //              結果、0.70でS=45.5%(僅差)・0.75でS=47.5%(旧λでの0.70相当の安全マージン)。
  //              マージン確保のため0.75を採用。免除(=1.0)ではないので情報は保たれる。
  //   OUK_HUM_P: 「味方の攻めは手番を奪わない」は人間側でも共有される定石であり、AI実測の
  //              93.1%(再測定後の縮小値)をそのままアンカーとして流用する。
  // 将来: auditOppProfile に王温存バケット専用カウンタ(pk)を追加すれば席別に学習できる。
  // 現状はapp層に供給がないため定数とする。
  const OUK_HUM_E = 0.75;
  const OUK_HUM_P = 0.9300;
  /* v212(OUK_H8): 敵攻め・2 巡目以降の王温存バケットを手駒 8(パス時に 1 枚も出していない)で分ける。λ は v211 自己対戦 1,200 マッチの実測パス率
   *   (k+2)/(n+10)(n<100 は v211 定数を据え置き)。OUK_H6_* は同じ測定の hand ≤ 6 側で、v212 では参照しない(記録)。setOukH8(0) で v211 と完全同一。 */
  let OUK_H8 = 1;
  const OUK_H8_E2_CONT = 0.0977, OUK_H8_E2_NOCONT = 0.1131, OUK_H8_E3 = 0.0412;
  const OUK_H6_E2_CONT = 0.5059, OUK_H6_E2_NOCONT = 0.6902, OUK_H6_E3 = 0.0713;   // v215: 手駒 {6,4} の王温存 λ(v212 方策の帯 L2 で k/n = 342/670・2,440/3,528・120/1,700 → (k+2)/(n+10)。v213 の凍結値と同一)
  const OUK_H2_E2 = 0.0050, OUK_H2_E3 = 0.0132;   // v214: 手駒 2 の王温存 λ(v212 方策の帯 L2 で k = 0/394・0/142 → (k+2)/(n+10)。実効は床 OUK_FLOOR 0.05)
  function setOukH8(on) { OUK_H8 = on ? 1 : 0; return OUK_H8; }
  function oukH8Diag() { return {on: OUK_H8, e2cont: OUK_H8_E2_CONT, e2nocont: OUK_H8_E2_NOCONT, e3: OUK_H8_E3, h6: [OUK_H6_E2_CONT, OUK_H6_E2_NOCONT, OUK_H6_E3]}; }
  /* v214(OUK_H2): 敵攻め・2 巡目以降・王切り経路で、パスした席の手駒が 2 なら手駒 2 用の λ(OUK_H2_*)を返す。手駒 {6,4} は v211 定数のまま。
   *   手駒 2 で王を持ちながら通す例は自己対戦 4 帯 2,176 機会で 0(王で受けて最後の 1 枚で上がれる)。続きは成立しない(王を 1 枚除くと 1 枚)。setOukH2(0) で v213 と完全同一。 */
  let OUK_H2 = 1;
  function setOukH2(on) { OUK_H2 = on ? 1 : 0; return OUK_H2; }
  function oukH2Diag() { return {on: OUK_H2, h2: [OUK_H2_E2, OUK_H2_E3]}; }
  /* v215(OUK_H6): 敵攻め・2 巡目以降・王切り経路で、パスした席の手駒が 6 または 4 なら手駒 {6,4} 用の λ(OUK_H6_*、v212 方策の帯 L2 の実測 (k+2)/(n+10))を返す。
   *   v213 の機序と同じ振る舞い(v213 は配信していない)。手駒 8 は OUK_H8(v212)、手駒 2 は OUK_H2(v214)。setOukH6(0) で v214 と完全同一。 */
  let OUK_H6 = 1;
  function setOukH6(on) { OUK_H6 = on ? 1 : 0; return OUK_H6; }
  function oukH6Diag() { return {on: OUK_H6, h64: [OUK_H6_E2_CONT, OUK_H6_E2_NOCONT, OUK_H6_E3], h2: [OUK_H2_E2, OUK_H2_E3]}; }
  // 「続き」= 王を1枚除いた後に「し以外のペア」または「し4枚以上」がある
  // (1巡目の既存王温存ロジックが使う判定式と逐語的に同じ形)。
  function ouKeepCont(held) {
    const c = {};
    for (const x of held) c[x] = (c[x] || 0) + 1;
    c["王"] = (c["王"] || 0) - 1;
    return Object.keys(c).some(k => k !== "し" && c[k] >= 2) || (c["し"] || 0) >= 4;
  }
  // 実機で OPP_PROFILE が注入されるのは applyOppProfile() 経由の app.humanSeat のみ
  // (index側で確認済み)。したがって「lamE/lamP を持つプロファイルがある席」= 人間席。
  function ouKeepHumanSeat(seat) {
    const pr = OPP_PROFILE[seat];
    return !!(pr && pr.lamE !== undefined && pr.lamP !== undefined);
  }
  // パス証拠1件の尤度係数。1 = 証拠なし(重み不変)。
  // passViolates が false を返すケースは一切触らない = 新たな違反を作ることは構造的にない。
  function passFactor(held, e, fallback) {
    if (!passViolates(held, e)) return 1;
    // ★NULL等価性の担保はこの1行に閉じる (両トグル0なら以降は v183 と逐語的に同一)
    if (!PASS_OU_LAM && !PASS_OU_HUM) return evLambda(e, fallback);
    if (e.round && ouKeepPath(held, e)) {
      if (PASS_OU_HUM && ouKeepHumanSeat(e.seat)) {
        if (e.byPartner) return OUK_HUM_P;
        if (e.round >= 2) return OUK_HUM_E;
      } else if (PASS_OU_LAM && !e.byPartner && e.round >= 2) {
        if (PASS_OU_LAM === 1) return Math.max(OUK_FLOOR, OUK_E_AGG);
        if (OUK_H8 && e.h8) return Math.max(OUK_FLOOR, e.round >= 3 ? OUK_H8_E3 : (ouKeepCont(held) ? OUK_H8_E2_CONT : OUK_H8_E2_NOCONT));   // v212
        if (OUK_H2 && e.hnd <= 2) return Math.max(OUK_FLOOR, e.round >= 3 ? OUK_H2_E3 : OUK_H2_E2);   // v214
        if (OUK_H6 && e.hnd >= 4 && e.hnd <= 6) return Math.max(OUK_FLOOR, e.round >= 3 ? OUK_H6_E3 : (ouKeepCont(held) ? OUK_H6_E2_CONT : OUK_H6_E2_NOCONT));   // v215
        return Math.max(OUK_FLOOR, e.round >= 3 ? OUK_E3
                        : (ouKeepCont(held) ? OUK_E2_CONT : OUK_E2_NOCONT));
      }
    }
    return evLambda(e, fallback);
  }

  // ===== 初手し攻めの構成証拠: 1巡目の初攻めし ⟹ ペアなし (し攻め/ごめんなさいの共通条件) =====
  // 地上真実 (1200局): 初攻め=しのペア率22.9% vs 非し89.1% → 尤度比 0.058/0.631 ≈ 0.09。
  // 手駒は単調減少のため「現在のサンプル手にペア ⟹ 攻め時もペア」が健全に成立する。
  let SHIPAIR_EV = true;
  function setShiPairEv(on) { SHIPAIR_EV = !!on; }
  const LAMBDA_SHIPAIR = 0.1;
  const PAIRABLE_KOMA = ["金", "銀", "馬", "香", "飛", "角"];   // 王ペアはし攻め条件外
  function shiPairEvidence(view) {
    if (!SHIPAIR_EV) return [];
    return []; // H6置換: し初攻め⟹非しペア証拠は統一初攻め表(faFactor)に置換済み
    const out = [], first = {};
    let ac = 0;
    for (const h of view.hist) {
      if (h.act !== "attack") continue;
      ac++;
      if (!(h.seat in first)) first[h.seat] = {koma: h.koma, ac};
    }
    for (const s of SEATS) {
      if (s === view.seat) continue;
      const f = first[s];
      if (f && f.koma === "し" && f.ac <= 4) out.push({seat: s});
    }
    return out;
  }
  function sampledHasPair(hand) {
    const c = {};
    for (const k of hand) c[k] = (c[k] || 0) + 1;
    return PAIRABLE_KOMA.some(k => (c[k] || 0) >= 2);
  }

  // ===== ペア示唆攻めの構成証拠 (正の証拠): 香攻め⟹香2 / 早期金銀馬⟹ペア =====
  // 地上真実1200局の尤度比: 香 P(攻|2枚)=72.8% vs P(攻|単騎)=12.3% → λ=0.17 /
  // 金銀馬(ac≤4) 58.9% vs 6.7% → λ=0.11。相方限定だったペア推定を全席のサンプリング証拠へ拡張。
  let KPAIR_EV = true;
  function setKPairEv(on) { KPAIR_EV = !!on; }
  const LAMBDA_KYO2 = 0.134, LAMBDA_KGB2 = 0.122; // λ_pooled再検証済(R10基線: atk2 net+64.5mb***, atk1 n.s., かかり標的+0.4mb)
  function pairAttackEvidence(view) {
    if (!KPAIR_EV) return [];
    const out = [], raw = [], firstShi = new Set(), firstSeen = new Set();
    const firstIdx = {}; // H6置換
    const secondIdx = {}, atkN = {}; // ④置換
    const thirdIdx = {}; // ⑤置換
    let ac = 0;
    view.hist.forEach((h, i) => {
      if (h.act !== "attack") return;
      ac++;
      atkN[h.seat] = (atkN[h.seat] || 0) + 1;
      if (atkN[h.seat] === 2) secondIdx[h.seat] = i;
      if (atkN[h.seat] === 3) thirdIdx[h.seat] = i;
      if (!firstSeen.has(h.seat)) {
        firstSeen.add(h.seat);
        firstIdx[h.seat] = i;
        // S40対象席 (初攻めし=ペアなし) への正のペア証拠は矛盾注入になるため除外
        if (h.koma === "し" && ac <= 4) firstShi.add(h.seat);
      }
      if (h.seat === view.seat) return;
      if (h.koma === "香" && ac <= 8)
        raw.push({seat: h.seat, koma: "香", lam: LAMBDA_KYO2, afterIdx: i});
      else if (["金", "銀", "馬"].includes(h.koma) && ac <= 4)
        raw.push({seat: h.seat, koma: h.koma, lam: LAMBDA_KGB2, afterIdx: i});
    });
    for (const e of raw) {
      if (firstShi.has(e.seat)) continue;
      if (e.afterIdx === firstIdx[e.seat]) continue; // H6置換: 初攻めペア証拠は統一表に置換済み
      if (e.afterIdx === secondIdx[e.seat]) continue; // ④置換: 第2攻め分は統一k1表に置換済み
      if (e.afterIdx === thirdIdx[e.seat]) continue; // ⑤置換: 第3攻め分は統一k2表に置換済み
      const pr = OPP_PROFILE[e.seat];
      if (pr && pr.bluff > 0.5) continue;            // 騙し率の高い席は読まない
      let shown = false;
      for (let i = e.afterIdx + 1; i < view.hist.length; i++) {
        const h = view.hist[i];
        if (h.seat === e.seat && h.koma === e.koma &&
            (h.act === "attack" || h.act === "receive")) { shown = true; break; }
      }
      if (!shown) out.push(e);                       // 2枚目を見せた席は公開情報で消化済み
    }
    return out;
  }

  // ===== 香ペア消極的証拠(build v114、Opus5計画・Sonar指摘): 香は王で受けられない(UNCUTTABLE)上に
  // 4枚と多く通りやすい強い駒であり、ペアで持つ席はその強い駒を早い巡目に優先して攻めに出すのが
  // 定石的に合理的である(pairAttackEvidenceの積極的証拠と同じ前提)。したがって「香を出せる状況で
  // 香以外の駒を攻めた」という観測は、その席が香を2枚(ペア)持っていないことの消極的証拠になる。
  // 「香は安いから早く出す」ではない点に注意(実装者への警告として計画書にも明記)。
  // 既定OFF: 新規のconvention-basedヒューリスティックであり、A/B未検証のうちは安全側に倒す
  // (このプロジェクトの既定挙動: 検証済み機能のみ既定ON、新規機能はA/Bで確認後に判断)。
  let KYO_NEG = false;
  let KYO_NEG_SCOPE = 2;           // 0=無効 / 1=敵席のみ / 2=全席(既定)
  const LAMBDA_KYO_NEG = 0.31;     // = (1-0.728)/(1-0.123)。pairAttackEvidenceのLAMBDA_KYO2の
                                    // 補事象の尤度比(裏返しではない。導出は計画書§3.2参照)
  let KYO_NEG_CLOSED = true;       // 層B(ledgerProbの閉形式tilt)のON/OFF。層A(beliefMC)とは独立
  function setKyoNeg(on) { KYO_NEG = !!on; }
  function setKyoNegScope(v) { KYO_NEG_SCOPE = v | 0; }
  function setKyoNegClosed(on) { KYO_NEG_CLOSED = !!on; }
  /** 「香を出せる状況で香以外の駒を攻めた」事象を抽出する(pairAttackEvidenceの補事象)。
   *  (G1)積極的証拠と同じac<=8窓を共有 (G2)攻め駒は香/王/し以外 (G3)観測者自身は除外
   *  (G4)騙し率の高い席は除外 (G5)かかり応え文脈(secondAtkEvidenceと同じkak追跡)は除外
   *  (G6)席あたり最初の1件のみ。既にkyoCodeEvidenceのfk事象として生きているindexは重複回避で除外。
   *  KYO_NEG_SCOPEにより敵席のみ/全席を選べる。 */
  function kyoNegAttackEvidence(view) {
    if (!KYO_NEG || KYO_NEG_SCOPE <= 0) return [];
    const out = [], done = new Set(), atkN = {}, kak = {};
    const fkIdx = new Set();
    for (const e of kyoCodeEvidence(view)) if (e.t === "fk") fkIdx.add(e.seat + "|" + e.afterIdx);
    let ac = 0;
    view.hist.forEach((h, i) => {
      if (h.act !== "attack") return;
      ac++;
      atkN[h.seat] = (atkN[h.seat] || 0) + 1;
      const kcHere = !!(kak[h.seat] && kak[h.seat].has(h.koma));
      if (ac <= 4 && (h.koma === "金" || h.koma === "銀" || h.koma === "馬" || h.koma === "香")) {
        const p = partnerOf(h.seat);
        (kak[p] = kak[p] || new Set()).add(h.koma);
      }
      if (ac > 8) return;                                          // (G1)
      if (h.koma === "香" || h.koma === "王" || h.koma === "し") return;   // (G2)
      if (h.seat === view.seat) return;                             // (G3)
      if (done.has(h.seat)) return;                                 // (G6)
      const pr = OPP_PROFILE[h.seat];
      if (pr && pr.bluff > 0.5) return;                             // (G4)
      if (kcHere) return;                                           // (G5)
      if (fkIdx.has(h.seat + "|" + i)) return;                      // kyoCodeEvidence(fk)との重複回避
      done.add(h.seat);
      out.push({seat: h.seat, koma: h.koma, idx: i, n: atkN[h.seat], kc: kcHere});
    });
    return out.filter(e => KYO_NEG_SCOPE >= 2 || team(e.seat) !== team(view.seat))
      .map(e => {
        const shown = [];
        let kyoShown = 0;
        for (let i = e.idx + 1; i < view.hist.length; i++) {
          const h = view.hist[i];
          if (h.seat !== e.seat || !h.koma) continue;
          if (h.act === "attack" || h.act === "receive") {
            shown.push(h.koma);
            if (h.koma === "香") kyoShown++;
          }
        }
        return Object.assign({}, e, {shown, kyoShown});
      });
  }

  // 香リスク王切り: 香0 (敵香優勢) で続きが強ければ1巡目でも王を切って手番を取る
  // モード 0=なし(従来) / 1=ペアがあれば切る / 2=強い攻め駒(飛角ペア・3枚組・複ペア)のみ
  // 王なしの飛角ペア積極攻め: 1-2巡目に飛角ペアを連打して敵の王切りを強いる (測定用)
  // 死蔵回避の相方受け: 受けが狭く強い攻め駒を持つ手は、相方の同駒攻めを受けて攻め番を確保
  // モード 0=なし(従来=通す) / 1=王なしのみ / 2=王問わず。条件: 種類≤4×手5枚以上×受け後も強度維持
  // 上家様子見: 1巡目の上家(直前手番)からの金銀馬攻めは1回スルーして様子を見る (能登熟練者定石)
  // ペア信号 (1巡目): 金銀馬ペア保有時は単騎でなくペアを攻めて「ペアあり」を相方に伝える。既定ON。
  let PAIR_SIGNAL = true;
  // 受けられ減点 (v952-25): 占有率フォールバックは枚数のみで保有者を区別しないため、敵が同駒(または
  // 王切り)で受けられる確率で割り引く。unseenMinusPartner=相方の推定保有を除いた敵side推定なので、
  // 相方が持つ駒(=受けられても安全/連携)は減点せず、敵が握る駒(=受けられて主導権喪失)を回避する。
  // コーチ/推奨専用(o.recvRisk)。AI自己対戦(tierOpts)には未付与で打ち筋・勝率は不変。
  let RECV_RISK_DISCOUNT = true;
  let RECV_RISK_W = 0.55;
  function kakuSigEvidence(view) {
    return [];   // v241.0: 角符丁（KAKU_SIGNAL・既定 false）を消した。読み手の口だけ残す
  }
  let KAMIZA_WAIT = 0;   // 0=なし(即受け=従来) / 1=金銀馬 / 2=銀のみ
  // build v115(2026-08-05、Sonar依頼「香の使い方の深堀り」・Opus5計画PLAN_香の使い方深堀り_Opus5_v2.md
  // 提案A): 段階0診断で本ゲートの成立率が実戦(mc:false)でわずか0.27%(1,489回中4回/1,544ゲーム)、
  // かつ成立した52局面の反実仮想で「受ける」方が平均+33.85点(z=+7.61)優位と判明したため、
  // 既定をtrue→falseに変更した(段階1a・非劣性A/Bで確認後に確定)。setKyoR1Wait(true)で旧挙動に
  // 完全復帰可能(NULL等価性はこちらで担保)。述語enemyKyoConcentratedStrict自体は削除せず維持
  // (信念層での将来の再利用可能性を残すため。計画書§3.A参照)。
  let KYO_R1_WAIT = false;   // 香温存ゲート(全巡・厳密 v952-17)。敵が香連打で2枚証明&もう片方0枚=最後の香を握れる時のみ温存。旧「1巡目無条件温存」(-1.2点/局)とbase香温存(弱い手,-0.33点/局)は1巡目に集中判別不可のため撤去。setKyoR1Wait(false)で全OFF
  function setKyoR1Wait(on) { KYO_R1_WAIT = !!on; }
  // build v115: KYO_R1_WAIT=false(既定)の下では、この例外枝(KYO_CERTAIN_RECVの条件2判定)は
  // KYO_R1_WAITの分岐自体に到達しないためdead code化する。setKyoR1Wait(true)でKYO_R1_WAITを
  // 復活させた場合のみ有効に戻る。削除はせず、記録なしトグルを増やさない原則(v114実装レポート)
  // に従いここに明記する。
  let KYO_CERTAIN_RECV = true;   // 確実に最後の香(場に香3枚可視+自分1枚=全4枚判明,敵は香を持ち得ない)なら温存せず受ける。条件2(片方の敵0枚は推定で敵が隠し持つ可能性)の時のみ温存。setKyoCertainRecv(false)で従来の常時温存
  function setKyoCertainRecv(on) { KYO_CERTAIN_RECV = !!on; }
  function setKamizaWait(m) { KAMIZA_WAIT = m | 0; }
  // ===== build v112: 味方の攻めを死に王で受けて手番を奪う (第3局#29型、Opus5計画) =====
  // 0 = OFF (既定・旧実装と完全に同一の振る舞い)
  // 1 = 保守的: 攻めに使えない王(canAttackKing=false)のみ・相方が確定上がり(2枚)ではないときだけ
  // 2 = 拡張: 1に加え、同駒受けによる手番奪取も同じEV判定で許可 (死蔵回避の一般化。今回は未実装)
  let OU_TAKE_TURN = 1;   // build v113: 既定ON(Sonar要件「何としてでも実装する」・A4/A7/A8達成を受けて)
  function setOuTakeTurn(m) { OU_TAKE_TURN = m | 0; }
  // build v113改訂(再計画・Opus5): build v112のclosed-form2特徴量(pSteal/pChain)による
  // 閾値判定を廃止し、実際のロールアウト評価(既存mcDecideReceive)のmargin判定に置き換えた。
  // 反実仮想診断で判明: pStealは「パスした場合に負けるか」との相関+0.009でほぼ無情報。
  // pChainは「自分の手が強い局面」を選んでしまい、戦術が最も必要な局面(パスすると負ける
  // 局面)を系統的に除外していた(pChain>=0.5でパス敗北率0.348→0.237)。一方mcPass/mcKingは
  // 同じ量との相関+0.302/+0.325と桁違いに高く、第3局#29もmcDecideReceiveをコード無改変で
  // 適用しただけで決定化24〜96すべてが「受け王」を選んだ(margin+0.105〜+0.127)。
  // 詳細はPLAN_味方の攻めを王で受ける戦術_再計画_Opus5.md参照。
  let OU_TT_MAXHAND = 6;      // この手駒枚数以下でのみ構造候補とする(最終判断はMCが担うため6に復帰)
  let OU_TT_MINCHAIN = 0.05;  // ouChainThroughPは決定変数ではなくプレフィルタ(自力で上がり得ない手だけ除外)
  let OU_TT_MARGIN = 0.05;    // mcDecideReceiveでの「受王 - なし」の期待値差の下限
  let OU_TT_DETS = 32;        // ouTakeTurnPick専用のmcDecideReceive決定化数(固定・呼び出し元optsを継承しない)
  function setOuTtMaxHand(n) { OU_TT_MAXHAND = n | 0; }
  function setOuTtMinChain(v) { OU_TT_MINCHAIN = v; }
  function setOuTtMargin(v) { OU_TT_MARGIN = v; }
  function setOuTtDets(n) { OU_TT_DETS = n | 0; }
  let _OU_TT_BUSY = false;   // 再入ガード(v111型のMC多重ネスト事故の再発防止・belt-and-braces)
  function kyoRiskStrength(c) {   // 王を除いた続きの強さ: 0=なし 1=ペア 2=強
    const pairs = ["金", "銀", "馬", "飛", "角"].filter(k => (c[k] || 0) >= 2);
    if (!pairs.length) return 0;
    const strong = pairs.some(k => k === "飛" || k === "角") ||
      ["金", "銀", "馬"].some(k => (c[k] || 0) >= 3) || pairs.length >= 2;
    return strong ? 2 : 1;
  }

  // ===== 香符牒: 自然な最善手が発する香情報の読み (2026-06考案・行動変更なしの受動的証拠) =====
  // A) 単騎飛角攻め(ac≤4) ⟹ 香2なし (香1は可): 攻め率は香1=40.3%/28.6% > 香0=24.8%/17.2% ≫ 香2+=8.9%/5.8%
  //    → 3区分重み (香1基準): 香2+世界×0.22/0.20・香0世界×0.62/0.60・香1世界×1.0
  // A2) 同攻め⟹バラバラ (ペアなら91.1%がペアから打つため): P(攻め|金銀馬・他大駒ペア)=6.0%/5.8%
  //     vs P(|ペアなし)=59.8%/39.8% → ペア世界×0.10/0.14 (し王香除く、香はA、王はS42が担当)
  // B) 1巡目香同駒受け ⟹ 続きあり(し以外ペアorし4): P(受け|続きあり)=100% vs 11.9% → λ0.12
  let KYO_CODE = true;
  function setKyoCode(on) { KYO_CODE = !!on; }
  function kyoCodeEvidence(view) {
    if (!KYO_CODE) return [];
    const out = [];
    const plays = {N: 0, W: 0, S: 0, E: 0};
    let ac = 0, curAtk = null, curAtkSeat = null, curRound = 1;
    const kcFirst = {}; // H6置換
    const kcSecond = {}, kcN = {}; // ④置換
    const kcThird = {}, rcN5 = {}, rcIdx5 = {}; // ⑤置換
    view.hist.forEach((h, i) => {
      if (h.act === "bury" || h.act === "attack" || h.act === "receive") plays[h.seat]++;
      if (h.act === "receive" && h.koma) { rcN5[h.seat] = (rcN5[h.seat] || 0) + 1; if (rcN5[h.seat] <= 2) rcIdx5[h.seat + "|" + i] = 1; }
      if (h.act === "attack") {
        ac++;
        curAtk = h.koma; curAtkSeat = h.seat;
        if (!(h.seat in kcFirst)) kcFirst[h.seat] = i;
        kcN[h.seat] = (kcN[h.seat] || 0) + 1;
        if (kcN[h.seat] === 2) kcSecond[h.seat] = i;
        if (kcN[h.seat] === 3) kcThird[h.seat] = i;
        const n = 8 - plays[h.seat];
        curRound = n >= 6 ? 1 : 2;
        if (h.seat !== view.seat && ac <= 4 && (h.koma === "角" || h.koma === "飛"))
          out.push({t: "fk", seat: h.seat, koma: h.koma,
                    lam2: h.koma === "角" ? 0.273 : 0.452,
                    lam0: h.koma === "角" ? 0.347 : 0.530,
                    lamP: h.koma === "角" ? 0.204 : 0.330, afterIdx: i}); // λ_pooled
      } else if (h.act === "receive" && h.koma === "香" && curAtk === "香" &&
                 h.seat !== view.seat && curAtkSeat && curRound === 1 &&
                 team(curAtkSeat) !== team(h.seat) && SHI_KYO_FIX) {
        out.push({t: "rcv", seat: h.seat, afterIdx: i});
      }
    });
    return out.filter(e => {
      if (e.t === "fk" && e.afterIdx === kcFirst[e.seat]) return false; // H6置換: fk初攻め分は統一表に置換済み
      if (e.t === "fk" && e.afterIdx === kcSecond[e.seat]) return false; // ④置換
      if (e.t === "fk" && e.afterIdx === kcThird[e.seat]) return false; // ⑤置換
      if (e.t === "rcv" && rcIdx5[e.seat + "|" + e.afterIdx]) return false; // ⑤置換: 受け証拠は統一受け表に置換済み
      const shown = [];
      let kyoShown = 0;
      for (let i = e.afterIdx + 1; i < view.hist.length; i++) {
        const h = view.hist[i];
        if (h.seat !== e.seat || !h.koma) continue;
        if (h.act === "attack" || h.act === "receive") {
          shown.push(h.koma);
          if (h.koma === "香") kyoShown++;
          if (e.t === "fk" && h.koma === e.koma) { e.drop = true; break; }  // ペア確定
        }
      }
      e.shown = shown; e.kyoShown = kyoShown;
      return !e.drop;
    });
  }
  function lacksContinuation(pieces) {
    const c = {};
    for (const k of pieces) c[k] = (c[k] || 0) + 1;
    return !(Object.keys(c).some(k => k !== "し" && c[k] >= 2) || (c["し"] || 0) >= 4);
  }

  // ===== かかり不応答の証拠: 相方の1巡目金銀馬香に同駒で応じなかった = その駒を持っていない合図 =====
  // かかり応えは保有時ほぼ決定的に発火する高優先規則のため、不応答は強い負の証拠になる。
  let KAKARI_EV = true;
  function setKakariEv(on) { KAKARI_EV = !!on; }
  const LAMBDA_KAKARI = 0.094; // P(不応答 | 保有) — 2026-07再較正(1万局): P(不応答|保持)=.094 / P(不応答|非保持)=1.000。対人はconvTrustで緩和
  function kakariEvidence(view) {
    if (!KAKARI_EV) return [];
    const out = [], done = new Set();
    // 各席の「未応答のかかり義務」: 相方の ac<=4 金銀馬香 / ac<=8 香
    const oblig = {};   // seat -> Set(koma)
    for (const s of SEATS) oblig[s] = new Set();
    const led = {};     // seat -> これまでに攻めた駒の集合 (v90.1: リード判定・応え文脈判定用)
    for (const s of SEATS) led[s] = new Set();
    let ac = 0;
    view.hist.forEach((h, i) => {
      if (h.act !== "attack") return;
      ac++;
      const s = h.seat;
      // 不応答イベント: 義務がある駒以外で攻めた (窓: 最初の8攻め、1件/席/駒)
      if (ac <= 8 && s !== view.seat) {
        for (const k of oblig[s]) {
          if (h.koma === k) { oblig[s].delete(k); continue; }   // 応えた → 義務消滅
          const key = s + k;
          if (!done.has(key)) {
            done.add(key);
            out.push({seat: s, koma: k, afterIdx: i});
          }
        }
      }
      // 義務の発生 (この攻めが相方に義務を課す)
      // 修正(v90.1): かかり=リード限定(kakariGotae)に合わせ、義務もその席の最初の攻めが
      // 金銀馬香で、かつ相方のリードへの応えでない場合のみ発生させる。非リードの攻めに義務を
      // 課すと「応えなかった=持っていない」の偽の負証拠が積もるため。
      if (led[s].size === 0 && ["金", "銀", "馬", "香"].includes(h.koma) && !led[partnerOf(s)].has(h.koma)) {
        if (ac <= 4 || (h.koma === "香" && ac <= 8)) oblig[partnerOf(s)].add(h.koma);
      }
      led[s].add(h.koma);
    });
    // 鮮度ガード: 後にその駒を見せた席のイベントは除外 (例外行動が確定)
    return out.filter(e => {
      for (let i = e.afterIdx + 1; i < view.hist.length; i++) {
        const h = view.hist[i];
        if (h.seat === e.seat && h.koma === e.koma &&
            (h.act === "attack" || h.act === "receive")) return false;
      }
      return true;
    });
  }

  // ===== 相手モデル (Opponent Modeling): プレイヤー固有の行動傾向 =====
  // lamE = P(パス | 受けられる, 敵の攻め) = 隠匿パス率。lamP = 同・相方の攻め (定石は通し=高い)。
  // bluff = P(単騎 | 序盤のペア示唆攻め: 香・金・銀・馬) = 騙し単騎率 (ペア推定のゲート)。
  let OPP_PROFILE = {};
  function setOppProfile(seat, prof) {
    if (!prof) delete OPP_PROFILE[seat];
    else OPP_PROFILE[seat] = prof;
  }
  // 人間の香温存癖の数値化: 席別κ (香保有バイアス)。κ>1 = 人間はAIの一様予測より香を握り続ける。
  // 信念サンプルで「その席が未公開の香を保持する世界」をκ倍に上方補正。κ=1で従来(バイアスなし)。
  // κの値は人間の対局ログから推定: κ ≈ (人間の香保持率 | 履歴) / (一様予測の香保持率)。
  function setKyoRetention(seat, kappa) {
    if (!OPP_PROFILE[seat]) OPP_PROFILE[seat] = {};
    if (kappa == null || kappa === 1) delete OPP_PROFILE[seat].kyoBias;
    else OPP_PROFILE[seat].kyoBias = kappa;
  }
  function kyoBiasOf(seat) {
    const p = OPP_PROFILE[seat];
    return (p && typeof p.kyoBias === "number") ? p.kyoBias : 1;
  }
  // 提案C(PLAN_信頼値学習系統ブラッシュアップ_Fable5.md §3-C): oppRatesFromCountsが算出する
  // 確信度ゲートgE/gP(旧仕様ではmodelRespAction専用でROLLOUT_OPP=false既定のため常時未使用=死値
  // だった)をevLambdaへ転用する。既定OFF(EV_LAMBDA_GATE=false)でbit等価。ONにすると、
  // profile注入直後(n=0近傍)はfallback(文脈依存の従来既定値)寄りに、データが蓄積するほど
  // 学習値(lamE/lamP)へ滑らかに寄せる(RNR式混合、oppRatesFromCountsのコメントの設計意図どおり)。
  // これにより「n=0でも学習値へ非連続にジャンプする」挙動(profile注入の瞬間、相方攻めパスの
  // 尤度が証拠なし=1.0から一律0.60へ切り替わる等)を解消する。
  let EV_LAMBDA_GATE = false;
  function setEvLambdaGate(on) { EV_LAMBDA_GATE = !!on; }
  // イベント別尤度: プロファイルがあれば文脈別の個人値、なければ従来動作
  // (敵攻めパス=固定λ・相方攻めパス=1.0=証拠なし) に厳密一致
  function evLambda(e, fallback) {
    const pr = OPP_PROFILE[e.seat];
    // FIX(REVIEW Must-fix1): pr自体は存在するがlamE/lamPを持たない不完全なプロファイル
    // (setKyoRetention等が席エントリを{}として再生成した場合等)を、プロファイル無しと
    // 同様にfallbackへ落とす防御ガード。従来はpr={}でもtruthyのため通過し、pr.lamE/lamPの
    // undefinedがdcyへ伝播してNaNになりうる経路があった(clearHumanLearningBothのバグは
    // 呼び出し側で修正済みだが、他の将来的なOPP_PROFILE操作に対する多重防御として残す)。
    if (!pr || pr.lamE === undefined || pr.lamP === undefined) return e.byPartner ? 1.0 : fallback;
    if (!EV_LAMBDA_GATE) return e.byPartner ? pr.lamP : pr.lamE;
    const g = e.byPartner ? (pr.gP !== undefined ? pr.gP : 1) : (pr.gE !== undefined ? pr.gE : 1);
    const lam = e.byPartner ? pr.lamP : pr.lamE;
    const fb = e.byPartner ? 1.0 : fallback;
    return g * lam + (1 - g) * fb;
  }
  // 観測カウント → ベータ事後 (事前は現行AIの標準想定に中心化、少データは自動的に標準へ縮小)
  function oppRatesFromCounts(c) {
    const g = (x, d) => (x && typeof x[d] === "number") ? x[d] : 0;
    return {
      lamE:  (2 + g(c.pe, "k")) / (10 + g(c.pe, "n")),   // Beta(2,8) 平均0.20
      lamP:  (6 + g(c.pp, "k")) / (10 + g(c.pp, "n")),   // Beta(6,4) 平均0.60
      bluff: (1 + g(c.bl, "k")) / (5 + g(c.bl, "n")),    // Beta(1,4) 平均0.20
      gE: Math.min(1, g(c.pe, "n") / 12),                // 確信度ゲート (RNR式混合率)
      gP: Math.min(1, g(c.pp, "n") / 12),
    };
  }
  // ===== ロールアウト相手モデル (Best Response MC) =====
  // ロールアウト内のモデル座席を「観測された傾向どおり」に動かす。確信度ゲート g で
  // ベースライン規則方針と混合 (g=0で完全に従来動作)。既定OFF。
  // 提案G(PLAN_信頼値学習系統ブラッシュアップ_Fable5.md §3-G・裁定): app層からsetRolloutOpp(true)
  // が呼ばれる経路は現状存在せず(2026-08時点でgrep 0件)、oppRatesFromCountsが返すgE/gPの
  // もう一つの消費先候補である本機構は供給ゼロのまま温存されている。当面は実験トグルとして
  // 現状維持(有効化しない)を既定判断とする — 評価には「学習済み傾向を再現する対戦相手」
  // ハーネスが必要で検証コストが高く、提案C(evLambdaへのgE/gP接続)でprofileの主活用経路が
  // 整ってから、rollout内行動モデルの追加効用を再評価する方が費用対効果が高いため。
  let ROLLOUT_OPP = false;
  function setRolloutOpp(on) { ROLLOUT_OPP = !!on; }
  let LEAF_DD = 0, LEAF_DD_LIMIT = 16, LEAF_DD_CAP = 60000;
  function setLeafDd(n) { LEAF_DD = n | 0; }
  function setLeafDdLimit(n) { LEAF_DD_LIMIT = n | 0; }
  function setLeafDdCap(n) { LEAF_DD_CAP = n | 0; }
  function modelRespAction(st, actor) {
    if (st.phase !== "respond" || !st.pendingAttack) return null;
    const pr = OPP_PROFILE[actor];
    if (!pr) return null;
    const lr = legalReceives(st.hands[actor], st.pendingAttack);
    if (!lr.length) return null;                       // 強制パスはモデル不要
    const byPartner = team(st.attacker) === team(actor);
    const g = byPartner ? (pr.gP !== undefined ? pr.gP : 1)
                        : (pr.gE !== undefined ? pr.gE : 1);
    if (g <= 0) return null;
    // 状態ハッシュ由来の決定的抽選: CRN対比較と完全再現性を保つ
    const r = mulberry32((0xB517 ^ (st.history.length * 2654435761) ^
      (SEATS.indexOf(actor) * 40503) ^ (st.pendingAttack.charCodeAt(0) * 97)) >>> 0);
    if (r() >= g) return null;                         // ゲート: ベースラインへ
    const lam = byPartner ? pr.lamP : pr.lamE;
    if (r() < lam) return {type: "pass"};
    const same = lr.find(k => k === st.pendingAttack);
    return {type: "receive", koma: same || lr.find(k => k !== "王") || lr[0]};
  }
  // 監査用: 席seatの攻めのうち王持ち合図として読まれるもののhistインデックスを列挙
  function detectOuSignals(hist, seat) {
    const out = [];
    let ac = 0, pFirst = null, pFirstAc = 0, pShiShown = 0;
    for (let i = 0; i < hist.length; i++) {
      const h = hist[i];
      if (h.seat === seat && h.act === "receive" && h.koma === "し") pShiShown++;
      if (h.act !== "attack") continue;
      ac++;
      if (h.seat !== seat) continue;
      if (pFirst === null) { pFirst = h.koma; pFirstAc = ac; }
      if (h.koma === "し") {
        if (pShiShown < 2 &&
            ((ac > 8 && ac <= 12 && pFirst !== "し") ||
             (ac > 4 && ac <= 8 && pFirst === "香" && pFirstAc <= 4)) &&
            !(shiStarted(hist.slice(0, i), seat) || partnerSignaledShi(hist.slice(0, i), seat)))   // M-11: し攻め文脈中は王合図と読まない(送り手と対称)
          out.push(i);
        pShiShown++;
      }
    }
    return out;
  }
  function firstAttackKyouR1(hist, seat) {
    let ac = 0;
    for (const h of hist) {
      if (h.act !== "attack") continue;
      ac++;
      if (h.seat === seat) return h.koma === "香" && ac <= 4;
    }
    return false;
  }
  function ouSignalContextNow(hist, seat) {
    let ac = 0;
    for (const h of hist) if (h.act === "attack") ac++;
    const next = ac + 1;                       // これから打つ攻めの通し番号
    if (next > 8 && next <= 12) return true;   // 3巡目のし
    if (next > 4 && next <= 8 && firstAttackKyouR1(hist, seat)) return true; // 1巡目香→2巡目し
    return false;
  }
  // 送り手側の「この『し』は相方に王合図と読まれるか」判定。
  // 読み手側の唯一の正典 detectOuSignals に、これから打つ「し」を仮に履歴末尾へ足して
  // 問い合わせる(app側の振り返り注記が使っているのと同じイディオム)。
  // OU_SIG_MIRROR=0 のときは従来の ouSignalContextNow をそのまま返す(NULL等価の担保はこの1点に閉じる)。
  function ouSigAvoidNow(hist, seat) {
    if (!OU_SIG_MIRROR) return ouSignalContextNow(hist, seat);
    if (ouTrust(seat) < TRUST_READ) return false;    // 読み手はこの席の合図をそもそも読まない
    const h2 = hist.concat([{seat: seat, koma: "し", act: "attack"}]);
    return detectOuSignals(h2, seat).indexOf(h2.length - 1) >= 0;
  }
  function partnerSignaledOu(hist, partner) {
    if (!ouOn(partner) || ouTrust(partner) < TRUST_READ) return false;
    let ac = 0, pFirst = null, pFirstAc = 0, sig = false, pShiShown = 0;
    for (let _oi = 0; _oi < hist.length; _oi++) {
      const h = hist[_oi];
      if (h.seat === partner && h.act === "receive" && h.koma === "し") pShiShown++;
      if (h.act !== "attack") continue;
      ac++;
      if (h.seat !== partner) continue;
      if (pFirst === null) { pFirst = h.koma; pFirstAc = ac; }
      if (h.koma === "し") {
        // し余りの懐疑: この時点までに既にし2枚以上を見せていれば合図と読まない
        // M-11: し攻め文脈中(shiStarted/partnerSignaledShi)は王合図と読まない(送り手と対称)
        if (pShiShown < 2 && !(shiStarted(hist.slice(0, _oi), partner) || partnerSignaledShi(hist.slice(0, _oi), partner))) {
          if (ac > 8 && ac <= 12 && pFirst !== "し") sig = true;
          else if (ac > 4 && ac <= 8 && pFirst === "香" && pFirstAc <= 4) sig = true;
        }
        pShiShown++;
      }
    }
    return sig;
  }
  // 相方の王ペア上がり(50点)をルールから演繹する。
  // canAttackKing: 場に王が未出のとき王を攻めるには王2枚(王ペア)保有が必須。
  // ゆえに「盤面初出の王イベントが相方の王攻め」かつ「王が場に1枚だけ(=第2の王は相方が握る)」なら、
  // 相方は第2の王で王上がり(50点)が確定し、敵に王は無い(両王とも相方由来)。信念でなく演繹なので安全…
  // だったが、build v105(2026-07-28)で「自席の伏せ王」も王攻め解禁条件に加わったため、相方が自ら
  // 王を伏せてから残る王で攻めた場合はこの演繹が厳密には破れる(第2の王は伏せ札で上がりに使えない)。
  // レビュー(Fable5)判定: 発生頻度が無視できる水準(buryChoiceは王を処分プールから原則除外)かつ
  // 影響も合法な次善手(過剰譲り)止まりのため、ロジックは現状維持し既知の例外としてここに記録する。
  function partnerOuPairWin(hist, partner, mySeat, myHand) {
    let firstKingSeat = null, kingsVisible = 0, partnerKingAtk = false;
    for (const h of hist) {
      if ((h.act === "attack" || h.act === "receive") && h.koma === "王") {
        if (firstKingSeat === null) firstKingSeat = h.seat;
        kingsVisible++;
      }
      if (h.seat === partner && h.act === "attack" && h.koma === "王") partnerKingAtk = true;
    }
    // 自分が王を持つなら第2の王は相方でなく自分 → 演繹不成立(過剰譲り防止)
    const iHaveKing = myHand ? myHand.indexOf("王") >= 0 : false;
    return partnerKingAtk && firstKingSeat === partner && kingsVisible === 1 && !iHaveKing;
  }
  function inferPartnerHoldings(hist, partner) {
    const inf = {};
    let ac = 0, pFirst = null, pFirstAc = 0, pShiShown = 0;
    const kakSet = new Set(), me = partnerOf(partner); // かかり応え文脈検出(2026-07-03)
    for (let _hi = 0; _hi < hist.length; _hi++) {
      const h = hist[_hi];
      if (h.seat === partner && h.act === "receive" && h.koma === "し") pShiShown++;
      if (h.act !== "attack") continue;
      ac++;
      if (h.seat === me && (h.koma === "香" ? ac <= 8 : ac <= 4) && (h.koma === "金" || h.koma === "銀" || h.koma === "馬" || h.koma === "香")) kakSet.add(h.koma);   // M-12(a): 香のかかり文脈窓をac<=8に対称化(kakariGotaeと一致)
      if (h.seat !== partner) continue;
      if (pFirst === null) { pFirst = h.koma; pFirstAc = ac; }
      const k = h.koma;
      // 騙し単騎率が高い相方のペア示唆攻め、および「かかり応え」文脈(実測: 応えペア率0.15-0.17 vs 自発0.94-1.00)からは2枚目を推定しない
      const pairN = (kakSet.has(k) || (OPP_PROFILE[partner] && OPP_PROFILE[partner].bluff > 0.5) || convTrustOf(partner) < 0.5) ? 1 : 2;
      if (k === "王") inf["王"] = Math.max(inf["王"] || 0, 2);
      else if (k === "香") { if (ac <= 8) inf["香"] = Math.max(inf["香"] || 0, pairN); }   // M-12(c): 香ペア読みにac<=8窓を追加(kakariGotae/detectSignalと対称)
      else if (k === "し") {
        // 打ち止めのし文脈では「し4枚」と誤読しない。ただしし余り(既にし2枚以上可視)は合図と読まない
        // M-11: し攻め文脈中(shiStarted/partnerSignaledShi)は王合図と読まない(送り手と対称)
        const ouCtx = ouOn(partner) && ouTrust(partner) >= TRUST_READ && pShiShown < 2 &&
          ((ac > 8 && ac <= 12 && pFirst !== "し") ||
           (ac > 4 && ac <= 8 && pFirst === "香" && pFirstAc <= 4)) &&
          !(shiStarted(hist.slice(0, _hi), partner) || partnerSignaledShi(hist.slice(0, _hi), partner));
        if (ouCtx) inf["王"] = Math.max(inf["王"] || 0, 1);
        else inf["し"] = Math.max(inf["し"] || 0, 4);
        pShiShown++;
      }
      else if ((k === "金" || k === "銀" || k === "馬") && ac <= 4)
        inf[k] = Math.max(inf[k] || 0, pairN);
    }
    return inf;
  }
  // 相方が香攻めにパス = 香なし確定
  function partnerPassedOnKyou(hist, partner) {
    let i = 0;
    const n = hist.length;
    while (i < n) {
      const h = hist[i];
      if (h.act === "attack" && h.koma === "香") {
        let j = i + 1;
        while (j < n) {
          const r = hist[j];
          if (r.act === "attack") break;
          if (r.seat === partner) {
            if (r.act === "pass") return true;
            if (r.act === "receive") break;
          }
          j++;
        }
        i = j;
      } else i++;
    }
    return false;
  }
  // 敵香集中の厳密検出(ユーザー提案2026-06): 片方の敵が香2回以上攻め=2枚以上を「証明」 &
  // もう片方が香にパス(0枚確定) = 自分が最後の香を握れる0+2型。この時のみ香温存が+EV。
  function enemyKyoConcentratedStrict(view) {
    const seat = view.seat;
    const enemies = SEATS.filter(s => team(s) !== team(seat));
    if (enemies.length !== 2) return false;
    const kyoAtk = {};
    for (const h of view.hist)
      if (h.act === "attack" && h.koma === "香") kyoAtk[h.seat] = (kyoAtk[h.seat] || 0) + 1;
    const [e0, e1] = enemies;
    const e0proven = (kyoAtk[e0] || 0) >= 2;
    const e1proven = (kyoAtk[e1] || 0) >= 2;
    const e0zero = partnerPassedOnKyou(view.hist, e0);
    const e1zero = partnerPassedOnKyou(view.hist, e1);
    return (e0proven && e1zero) || (e1proven && e0zero);
  }
  // 駒 koma が「攻めに使える安全牌」か。敵2人がそれぞれ koma 攻めにパス済み(=その駒なしの流儀)か、
  // 全枚数が自手+場で尽きている(敵に物理的になし)なら true。攻めが通った動的証拠を伏せ判断に反映する。
  // 馬に限らず金・銀など切られうる駒すべてに適用可。受け(王切り含む)が出た敵は安全集合から除外される。
  function komaSafeToAttack(hist, seat, c, koma) {
    const total = KOMA_COUNT[koma] || 0;
    const revealed = hist.filter(h => h.koma === koma).length;
    if ((total - (c[koma] || 0) - revealed) <= 0) return true;   // 全枚数が自手+場 → 敵になし
    const t0 = team(seat);
    const enemySeats = SEATS.filter(s => team(s) !== t0);
    if (!enemySeats.length) return false;
    const passed = new Set();
    let i = 0; const n = hist.length;
    while (i < n) {
      if (hist[i].act === "attack" && hist[i].koma === koma) {
        const atkTeam = team(hist[i].seat);   // build v107(段階2): 攻め手チームを記録
        let j = i + 1;
        while (j < n && hist[j].act !== "attack") {
          const r = hist[j];
          // build v107(段階2・枚数読みバグA修正): 攻め手と同チームのパスは味方への遠慮であり
          // 否定証拠にならないため、team(r.seat) !== atkTeam の場合のみ採用する。
          if (team(r.seat) !== t0 && team(r.seat) !== atkTeam) {
            if (r.act === "pass") passed.add(r.seat);
            else if (r.act === "receive") passed.delete(r.seat);  // 受け(王切り含む)→保有 → 取消
          }
          j++;
        }
        i = j;
      } else i++;
    }
    return enemySeats.every(s => passed.has(s));   // 敵全員が koma 攻めにパス → 敵に koma なし
  }
  function umaSafeToAttack(hist, seat, c) { return komaSafeToAttack(hist, seat, c, "馬"); }
  // 敵が露呈保有する王切り不可駒(香/し)をMCが攻め手に選ぶのを防ぐ。1=ON(既定) / 0=従来。
  let UNCUT_ATK_AVOID = 1;
  function setUncutAtkAvoid(m) { UNCUT_ATK_AVOID = m | 0; }
  // 王持ち合図のし: 敵がし攻め中(しを露呈保有=このしを受けられる)なら、合図のしを見送り主導権を保つ。
  // 合図は相手に受けられれば手番を渡すだけで、安全な攻め筋があるなら合図より主導権保持が優先。1=ON(既定)/0=従来。
  let OU_SIG_SHI_GUARD = 1;
  function setOuSigShiGuard(m) { OU_SIG_SHI_GUARD = m | 0; }
  // build v151(2026-08-10、Sonar報告「第2局#27で北がし攻めせず馬を選んだ」・Opus5計画
  // PLAN_王持ち合図のし偽信号回避修正_Opus5.md): 「王持ち合図のし」の偽信号回避(送り手側の自己抑制)が、
  // 読み手側の判定(detectOuSignals / partnerSignaledOu / inferPartnerHoldingsのouCtx)より
  // 緩い述語 ouSignalContextNow を使っていたため、相方が絶対に王合図と読まない「し」まで
  // 攻め候補から除外していた。OU_SIG_MIRROR=1 で送り手側の判定を読み手側の正典
  // (detectOuSignals)と厳密に一致させる。規約の意味論・送信条件・読み手側は一切変更しない。
  // 判定木 分岐B(中立・既定1で納品): ペア化A/B 615対9,074局で新勝率50.31%(95%CI[49.28%,51.45%]、
  // 下限48.5%基準を通過)・局あたり得点差(paired)+0.408点(95%CI[+0.048,+0.767]、0を含まず正)。
  // 根拠は勝率差ではなく読み手側正典(detectOuSignals)への定義整合(F2/F3)にあるため既定1採用。
  let OU_SIG_MIRROR = 1;   // 0=従来(ouSignalContextNowのみ・NULL等価・回帰確認用) / 1=読み手ミラー(既定)
  function setOuSigMirror(n) { OU_SIG_MIRROR = n | 0; }
  // 敵が王切り不可駒k(香/し)を露呈保有(攻め/受け)し、かつ未見kが残る＝その駒で攻ぐと必ず受けられ手番を渡す。
  function enemyLikelyHoldsUncut(hist, seat, c, k) {
    if (!UNCUTTABLE.has(k)) return false;
    const total = KOMA_COUNT[k] || 0;
    const revealed = hist.filter(h => h.koma === k).length;
    if (total - (c[k] || 0) - revealed <= 0) return false;   // 未見k=0 → 敵になし(安全)
    const t0 = team(seat);
    return hist.some(h => h.koma === k && (h.act === "attack" || h.act === "receive") && team(h.seat) !== t0);
  }
  // 王が打てない時の矯正先(手駒の最初の非王)。ただし敵が露呈保有する王切り不可駒(香/し)は避ける。
  // これを怠ると、MC候補から香を外しても「王候補→nonOu[0]=香」で香が裏口復帰する。
  function safeNonOu(hand, hist, seat) {
    const nonOu = hand.filter(k => k !== "王");
    if (!nonOu.length) return null;
    if (UNCUT_ATK_AVOID) {
      const cc = counter(hand);
      const safe = nonOu.find(k => !enemyLikelyHoldsUncut(hist, seat, cc, k));
      if (safe) return safe;
    }
    return nonOu[0];
  }
  function remainingByType(hand, hist) {
    const vis = visibleByType(hist), c = counter(hand), r = {};
    for (const k of KOMA_TYPES_ARR) r[k] = KOMA_COUNT[k] - (c[k] || 0) - (vis[k] || 0);
    return r;
  }
  // 騙し香: 王2+香1+し2-4 (し4→他1 / し2-3→他は別々の駒・飛角なし)
  function isDamashiKyou(c) {
    if ((c["王"] || 0) !== 2 || (c["香"] || 0) !== 1) return false;
    const nShi = c["し"] || 0;
    const others = {};
    let nOthers = 0;
    for (const k in c) if (k !== "王" && k !== "し" && k !== "香" && c[k] > 0) {
      others[k] = c[k]; nOthers += c[k];
    }
    if (nShi === 4 && nOthers === 1) return true;
    if ((nShi === 2 || nShi === 3) && nOthers === 8 - 2 - nShi - 1) {
      if (others["飛"] || others["角"]) return false;
      return Object.values(others).every(v => v === 1);
    }
    return false;
  }
  // 点数状況限定の拡張騙し香 (自軍90点以上 or 100点差で逆転必要)
  function isDamashiKyouScore(c, view) {
    if (isDamashiKyou(c)) return true;
    if ((c["王"] || 0) !== 2 || (c["香"] || 0) !== 1) return false;
    if (!((c["金"] || 0) >= 2 || (c["銀"] || 0) >= 2)) return false;
    const my = view.scores[team(view.seat)] || 0;
    const opp = view.scores[team(view.seat) === "NS" ? "EW" : "NS"] || 0;
    return my >= 90 || opp - my >= 100;
  }
  // 攻め時の騙し香: 直前にしを伏せていれば8枚を復元して判定
  function damashiKyouAttackPhase(view) {
    let myBury = null;
    for (let i = view.hist.length - 1; i >= 0; i--) {
      const h = view.hist[i];
      if (h.seat === view.seat && h.act === "bury") { myBury = h.koma; break; }
    }
    if (myBury === null) return false;
    const c = counter(view.hand.concat([myBury]));
    return isDamashiKyouScore(c, view);
  }
  // かかり応え: 相方が1巡目に金銀馬香で攻めた駒を自分も持てばその駒で攻める (香は2巡目まで)
  // 修正(v90.1): 符丁は相方の「リード」(その席の最初の攻め)のみ。従来は最初の4攻め窓内の相方の
  // 金銀馬香攻めを全て合図と読んだため、2巡目・攻め直し・応え文脈の駒(八丁の相方の金など)にまで
  // かかり応えを発火/推奨していた。符丁辞書(金銀馬香のリード)およびFIRSTATK_TBL較正メモの実測
  // (応え文脈ペア率0.15-0.17 vs 自発リード0.94-1.00)と整合するリード限定に改める。
  function kakariGotae(view) {
    const partner = partnerOf(view.seat);
    const c = counter(view.hand);
    let ac = 0;
    const myLed = new Set();   // 相方の攻めより前に自分が攻めた駒 → 相方の同駒は「応え」であり合図でない
    for (const h of view.hist) {
      if (h.act !== "attack") continue;
      ac++;
      if (ac > 8) break;
      if (h.seat === view.seat) { myLed.add(h.koma); continue; }
      if (h.seat !== partner) continue;
      // 相方の最初の攻め(リード)だけを判定し、2巡目以降・攻め直しは合図と読まない
      if (!["金", "銀", "馬", "香"].includes(h.koma)) return null;
      if (myLed.has(h.koma)) return null;
      if (h.koma === "香" ? ac <= 8 : ac <= 4) {
        if ((c[h.koma] || 0) >= 1) return h.koma;
      }
      return null;
    }
    return null;
  }
  // 案D: 敵に存在しうる香の推定枚数
  function kyouUnseenToEnemy(view, c) {
    let seen = 0;
    for (const h of view.hist)
      if (h.koma === "香" && (h.act === "attack" || h.act === "receive" || h.act === "bury")) seen++;
    const unseen = 4 - (c["香"] || 0) - seen;
    if (unseen <= 0) return 0;
    const partnerKyou = partnerRemainingEstimate(view.hist, partnerOf(view.seat), inferPartnerHoldings(view.hist, partnerOf(view.seat)))["香"] || 0;   /* v220.54 KYO: 相方がもう出した香は引かない(BUG-10) */
    return Math.max(0, unseen - partnerKyou);
  }
  // 香連続攻め: 3枚以上は無条件 / 2枚は案D安全判定+2巡目以降or王所持
  function shouldKyouAttack(view, c) {
    const kyou = c["香"] || 0;
    if (kyou >= 3) return true;
    if (kyou === 2) {
      if (kyouUnseenToEnemy(view, c) >= 2) return false;
      if (!isFirstAttackForMe(view.hist, view.seat)) return true;
      return (c["王"] || 0) >= 1;
    }
    return false;
  }
  // ごめんなさいのし: バラバラの手は1巡目をしで攻め味方の誤読を防ぐ
  function shouldGomenShi(view, c) {
    if (!isFirstAttackForMe(view.hist, view.seat)) return false;
    if (!isFirstRound(view.hist)) return false;
    if ((c["し"] || 0) < 1) return false;
    if (["金", "銀", "馬", "香"].some(k => (c[k] || 0) >= 2)) return false;
    if ((c["飛"] || 0) > 0 || (c["角"] || 0) > 0) return false;   /* v220.46 BRB: 大駒 1 枚のバラバラは下の baraBigPick(大駒で攻める)。2 枚はバラバラでない */
    return true;
  }   let BRB_BIG = 1; let BRY_KYO = 1; function baraBigPick(view, c, hand) {   /* v220.46 BRB(§1 v1.4・Sonar 11-04): 金銀馬香のペアなし・飛角は合わせて 1 枚・王は可 = バラバラ。1 巡目の初めの攻めはその大駒 */ if (!isFirstAttackForMe(view.hist, view.seat) || !isFirstRound(view.hist)) return null; if (["金", "銀", "馬", "香"].some(k => (c[k] || 0) >= 2) || (c["飛"] || 0) + (c["角"] || 0) !== 1 || (c["し"] || 0) > 2) return null;   /* し 3 枚は C-01 どおり し の先導も許し、手の比べに任せる(Sonar 11-04) */ const k = (c["飛"] || 0) ? "飛" : "角"; return legalAttacks(hand, view.hist, view.seat).includes(k) ? k : null; }
  // 最後の香ガード: 単騎香攻めが敵に「受け不能の香」を渡す危険か
  function dangerousLastKyou(view, o) {
    let seen = 0;
    for (const h of view.hist)
      if (h.koma === "香" && (h.act === "attack" || h.act === "receive" || h.act === "bury")) seen++;
    const unseenAfter = 4 - 0 - (seen + 1);
    if (unseenAfter <= 0) return false;
    const partner = partnerOf(view.seat);
    const _inf = inferPartnerHoldings(view.hist, partner); let partnerKyou = ((o && o.noMC) ? _inf : partnerRemainingEstimate(view.hist, partner, _inf))["香"] || 0;   /* v220.54 KYO: 本番の決定だけ、相方がもう出した香を引いた残りで数える(BUG-10) */
    if (partnerPassedOnKyou(view.hist, partner)) partnerKyou = 0;
    return unseenAfter - partnerKyou >= 1;
  }
  // 攻め候補の規則絞り込み: 王ペアは1巡目温存・し1枚除外
  function attackCandidates(view, c) {
    const nonOu = view.hand.filter(k => k !== "王");
    if (!nonOu.length) return ["王"];
    let cands = legalAttacks(view.hand, view.hist, view.seat);   /* v227.0 P1A2: 候補の元を合法な攻めに(攻めに使えない王を入れない) */
    if ((c["王"] || 0) === 2 && isFirstRound(view.hist)) cands = cands.filter(k => k !== "王");
    if ((c["し"] || 0) === 1 && !enemyShiExhausted(view.hist, view.seat, c) && !(view.hand.includes("王") && !cands.includes("王") && cands.filter(k => k !== "し").length < 2)) cands = cands.filter(k => k !== "し");   /* v227.0 P1A2: 王で攻められない「し・王・X」で候補を 1 つにしない */   /* v220.54 SGL: 敵の し が尽きたら、最後の し 1 枚も MC で比べる */
    if (!cands.length) cands = [...new Set(nonOu)];
    return cands.filter(k => view.hand.includes(k));
  }
  // ペアワイズ反事実+UCB1層 (16+32決定化, UCB_C=2.0, K2ルールエージェントで終局まで)
  // ===== ダブルダミー (完全情報) ソルバー: GIB式PIMC用 =====
  // 規則の再実装を避け、本物の advance() をクローン上で駆動する負探索。
  // 評価は evalFn(gameOver) ∈ [-1,1] (点数空間 or マッチエクイティ空間)。
  function ddClone(st) {
    const hands = {};
    for (const s of SEATS) hands[s] = st.hands[s].slice();
    const board = {};
    for (const s of SEATS)
      board[s] = st.board[s].map(c => ({def: c.def ? {...c.def} : null, atk: c.atk}));
    return {phase: st.phase, actor: st.actor, parent: st.parent,
            pendingAttack: st.pendingAttack, attacker: st.attacker,
            hands, board, history: st.history.slice(),
            respQueue: st.respQueue.slice(), respIdx: st.respIdx,
            matchScores: st.matchScores, matchTarget: st.matchTarget, solverCache: {},
            goshiHolders: st.goshiHolders || [],   // build v172: SHI_TEAM検証で欠落発覚・追加
            rejShi: Object.assign({}, st.rejShi)};   // build v174: レビューN-5対応・estimatePartnerShiの拒否キャップ入力に直結するため追加
  }
  /* ================================================================
   * v97: DD探索の効率化 (ddClone全廃・apply-undo方式)
   * ddApply(st,a) / ddUndo(st,u): advance()の全変異点(hands/board/history/
   * respQueue/respIdx/phase/actor/pendingAttack/attacker/rejShi)を単一の可変状態stに
   * in-placeで適用し、undoレコードuで完全に巻き戻す。ddSearch/ddRootValuesのノード毎
   * ddClone(深いコピー)を廃してこの往復に置換する(値としてddClone+advance(child,a)と
   * 完全等価。探索順・ddKey・budget消費・memo方針は無変更。入口の1回clone(ddSolve/
   * ddSolveNaive/ddRootValues呼び出し元)は維持し、ddClone関数自体も入口用に残す)。
   * ================================================================ */
  function ddApply(st, a) {
    const actor = st.actor;
    const u = {type: a.type, actor,
               prevPhase: st.phase, prevActor: actor,
               prevPendingAttack: st.pendingAttack, prevAttacker: st.attacker};
    const ev = {seat: actor, type: a.type, koma: a.koma || null};
    if (a.type === "bury") {
      const hand = st.hands[actor];
      const idx = hand.indexOf(a.koma);
      u.handIdx = idx; u.handKoma = a.koma;
      if (idx >= 0) hand.splice(idx, 1);
      st.board[actor].push({def: {koma: a.koma, type: "bury"}, atk: null});
      st.history.push({seat: actor, koma: a.koma, act: "bury"});
      st.phase = "attack";
    } else if (a.type === "attack") {
      const hand = st.hands[actor];
      const idx = hand.indexOf(a.koma);
      u.handIdx = idx; u.handKoma = a.koma;
      if (idx >= 0) hand.splice(idx, 1);
      const row = st.board[actor];
      let cur = row.length && row[row.length - 1].atk === null ? row[row.length - 1] : null;
      if (!cur) { cur = {def: null, atk: null}; row.push(cur); u.cellPushed = true; }
      else { u.cellPushed = false; u.cellRef = cur; }
      cur.atk = a.koma;
      st.history.push({seat: actor, koma: a.koma, act: "attack"});
      if (hand.length === 0) {
        const dbl = !!(cur.def && cur.def.type === "bury" && cur.def.koma === a.koma);
        ev.gameOver = {winner: actor, pts: POINTS[a.koma] * (dbl ? 2 : 1), dbl, koma: a.koma};
        st.phase = "over";
        return {ev, u};
      }
      u.rootChanged = true;
      u.prevRespQueue = st.respQueue; u.prevRespIdx = st.respIdx;
      st.attacker = actor;
      st.pendingAttack = a.koma;
      st.respQueue = [1, 2, 3].map(i => SEATS[(SEATS.indexOf(actor) + i) % 4]);
      st.respIdx = 0;
      st.actor = st.respQueue[0];
      st.phase = "respond";
    } else if (a.type === "pass") {
      st.history.push({seat: actor, koma: null, act: "pass"});
      u.prevRespIdx = st.respIdx;
      st.respIdx++;
      if (st.respIdx < 3) {
        st.actor = st.respQueue[st.respIdx];
      } else {
        st.actor = st.attacker;
        st.pendingAttack = null;
        if (st.hands[st.attacker].length < 2) {
          ev.gameOver = {winner: null, pts: 0, draw: true, nextParent: st.attacker};
          st.phase = "over";
          return {ev, u};
        }
        st.phase = "bury";
      }
    } else if (a.type === "receive") {
      const hand = st.hands[actor];
      const idx = hand.indexOf(a.koma);
      u.handIdx = idx; u.handKoma = a.koma;
      if (idx >= 0) hand.splice(idx, 1);
      st.board[actor].push({def: {koma: a.koma, type: "receive"}, atk: null});
      st.history.push({seat: actor, koma: a.koma, act: "receive"});
      if (a.intent && a.intent.rejectShi) {
        u.rejShiTouched = true;
        u.rejShiCreated = !st.rejShi;
        if (!st.rejShi) st.rejShi = {};
        u.rejShiHadKey = Object.prototype.hasOwnProperty.call(st.rejShi, actor);
        u.rejShiPrevVal = st.rejShi[actor];
        st.rejShi[actor] = true;
      }
      st.pendingAttack = null;
      st.phase = "attack";
    }
    return {ev, u};
  }
  function ddUndo(st, u) {
    st.phase = u.prevPhase;
    st.actor = u.prevActor;
    st.pendingAttack = u.prevPendingAttack;
    st.attacker = u.prevAttacker;
    st.history.pop();
    if (u.type === "bury") {
      st.board[u.actor].pop();
      if (u.handIdx >= 0) st.hands[u.actor].splice(u.handIdx, 0, u.handKoma);
    } else if (u.type === "attack") {
      if (u.cellPushed) st.board[u.actor].pop();
      else u.cellRef.atk = null;
      if (u.handIdx >= 0) st.hands[u.actor].splice(u.handIdx, 0, u.handKoma);
      if (u.rootChanged) { st.respQueue = u.prevRespQueue; st.respIdx = u.prevRespIdx; }
    } else if (u.type === "pass") {
      st.respIdx = u.prevRespIdx;
    } else if (u.type === "receive") {
      st.board[u.actor].pop();
      if (u.handIdx >= 0) st.hands[u.actor].splice(u.handIdx, 0, u.handKoma);
      if (u.rejShiTouched) {
        if (u.rejShiCreated) delete st.rejShi;
        else if (!u.rejShiHadKey) delete st.rejShi[u.actor];
        else st.rejShi[u.actor] = u.rejShiPrevVal;
      }
    }
  }
  const _KOMA_IDX = Object.fromEntries(KOMA_TYPES_ARR.map((k, i) => [k, i]));   // v98(c): koma→0-7 (KOMA_TYPES_ARR順・キー全Latin1化用)
  function ddKey(st) {
    // v98「memo空間コスト削減」: ddKeyの全単射コンパクト化 (挙動不変=同一等価類の短縮表現)。
    // (a) 各席8カウント(各0-8)をペアごとにbase-9で1バイトへ (旧: 区切り"|"+8桁=36文字 → 16文字)。
    // (c) pendingAttack/openのkoma(元来>255でキー文字列全体を2バイト表現に押し上げていた)を
    //     0-8 / 0-16 の1バイトへ符号化し、キーを全Latin1(V8の1バイト表現)化 (さらに約2×削減)。
    // 全フィールドが固定幅の位置符号化ゆえ、オリジナルと厳密に同一の衝突/ヒットパターンを保つ (単射)。
    let k = st.phase[0] + st.actor
          + String.fromCharCode(st.pendingAttack ? _KOMA_IDX[st.pendingAttack] : 8)   // koma→0-7 / 無→8
          + (st.attacker || "-") + st.respIdx;
    for (const s of SEATS) {
      const c = counter(st.hands[s]);
      k += String.fromCharCode((c["王"] || 0) * 9 + (c["飛"] || 0),
                               (c["角"] || 0) * 9 + (c["金"] || 0),
                               (c["銀"] || 0) * 9 + (c["馬"] || 0),
                               (c["香"] || 0) * 9 + (c["し"] || 0));
    }
    // 王の可視性 (王攻め合法性に影響) と攻め手の開いた伏せ/受け (同駒2倍判定に影響)
    let ouV = 0;
    for (const h of st.history) if (h.koma === "王" && h.act !== null) ouV++;
    const rows = st.board[st.actor];
    const open = rows.length && !rows[rows.length - 1].atk ? rows[rows.length - 1].def : null;
    // open: 伏せ0/受け8 + komaIdx(0-7)=0-15、開いていなければ16。ouVと共に末尾も固定幅1バイト。
    const openByte = open ? (open.type[0] === "b" ? 0 : 8) + _KOMA_IDX[open.koma] : 16;
    k += String.fromCharCode(ouV, openByte);
    return k;
  }
  function ddActions(st) {
    const hand = st.hands[st.actor];
    if (st.phase === "bury") return [...new Set(hand)].map(k => ({type: "bury", koma: k}));
    if (st.phase === "attack")
      return [...new Set(legalAttacks(hand, st.history, st.actor))].map(k => ({type: "attack", koma: k}));
    const acts = [{type: "pass"}];
    for (const k of new Set(legalReceives(hand, st.pendingAttack)))
      acts.push({type: "receive", koma: k});
    return acts;
  }
  // 戻り値: 視点チーム(povTeam)の値。budget.n を消費し、尽きたら null (中断)。
  function ddSearch(st, povTeam, evalFn, alpha, beta, memo, budget, prune) {
    if (--budget.n <= 0) return null;
    const key = ddKey(st);
    const hit = memo.get(key);
    if (hit !== undefined) return hit;
    const maximizing = team(st.actor) === povTeam;
    let best = maximizing ? -Infinity : Infinity;
    let cut = false;
    for (const a of ddActions(st)) {
      const {ev, u} = ddApply(st, a);
      let v;
      if (ev.gameOver) v = evalFn(ev.gameOver);
      else v = ddSearch(st, povTeam, evalFn, alpha, beta, memo, budget, prune);
      ddUndo(st, u);
      if (v === null) return null;
      if (maximizing) { if (v > best) best = v; if (prune && best > alpha) alpha = best; }
      else { if (v < best) best = v; if (prune && best < beta) beta = best; }
      if (prune && alpha >= beta) { cut = true; break; }
    }
    // カットオフ時の値は境界値であり真値でないため保存しない (置換表汚染防止)
    if (!cut) memo.set(key, best);
    return best;
  }
  // 根の全候補値を共有メモ1回の探索で取得 (決定化ごとの呼び出し用)
  // v98(b)＋v99値側レバー: 置換表をMapからopen-addressingのtyped-array(Uint8Arrayキー＋Float64Array値
  // ＋Uint8Array占有)へ置換。per-entryのJSオブジェクトオーバーヘッド(~547B/entry: 文字列オブジェクト
  // ＋ハッシュスロット＋boxed double)を除去し、実測700kエントリで383MB→45MB(~8.5×)。キーは(c)で
  // 全Latin1(<=255)化済みゆえUint8Arrayに無損失格納。挙動不変(get/set/clearの意味はMapと等価・
  // 単体検証で50万ユニークキー完全一致・エンジン決定等価で確認)。容量C=nextPow2(nodeCap*1.4)、
  // エントリ数<=nodeCap(budget上限=ddSearch毎に--budget.n・setは非cut時のみ)ゆえ負荷率<=0.71で溢れなし。
  // 決定化ごとは占有ビットfillで再利用(lever b: 同時生存1本)。ddRootValuesは非再入ゆえ単一状態で安全。
  const _MM_KEYLEN = 24;   // ddKeyは(a)(c)後は固定23バイト。+1余裕。
  let _mmC = 0, _mmKeys = null, _mmVals = null, _mmOcc = null;
  function _mmEnsure(nodeCap) {
    let need = 1; while (need < nodeCap * 1.4) need <<= 1;
    if (need > _mmC) { _mmC = need; _mmKeys = new Uint8Array(_mmC * _MM_KEYLEN); _mmVals = new Float64Array(_mmC); _mmOcc = new Uint8Array(_mmC); }
    else _mmOcc.fill(0);
  }
  const _ddMemo = {
    get(s) {
      const n = s.length, mask = _mmC - 1;
      let x = 2166136261; for (let j = 0; j < n; j++) { x ^= s.charCodeAt(j); x = Math.imul(x, 16777619); }
      let p = x >>> 0 & mask;
      while (_mmOcc[p]) { let same = true, b = p * _MM_KEYLEN; for (let j = 0; j < n; j++) if (_mmKeys[b + j] !== s.charCodeAt(j)) { same = false; break; } if (same) return _mmVals[p]; p = (p + 1) & mask; }
      return undefined;
    },
    set(s, v) {
      const n = s.length, mask = _mmC - 1;
      let x = 2166136261; for (let j = 0; j < n; j++) { x ^= s.charCodeAt(j); x = Math.imul(x, 16777619); }
      let p = x >>> 0 & mask;
      while (_mmOcc[p]) { let same = true, b = p * _MM_KEYLEN; for (let j = 0; j < n; j++) if (_mmKeys[b + j] !== s.charCodeAt(j)) { same = false; break; } if (same) { _mmVals[p] = v; return; } p = (p + 1) & mask; }
      _mmOcc[p] = 1; const b = p * _MM_KEYLEN; for (let j = 0; j < n; j++) _mmKeys[b + j] = s.charCodeAt(j); _mmVals[p] = v;
    }
  };
  const _ddMemoPool = new Map();   // 標準/小探索(nodeCap<1e6)用の高速Map(lever b: clear()再利用)
  /* ================================================================
   * build v197「Packed DD kernel (32bitスロット・ビットボード)」base=v196。
   * 計画: PLAN_v196_PackedDD_Opus5.md (goita-dev-loop / Planner=Opus5 / Executor=Sonnet5)
   *
   * 完全情報DD探索(ddRootValues配下)を、文字列鍵・配列splice・一時オブジェクト生成を
   * 持たない整数状態機械へ置き換える。legacy実装(ddSearch/ddApply/ddUndo/ddKey/ddActions/
   * _ddMemo/_ddMemoPool)は1行も変更せず、ddRootValues を ddRootValuesLegacy へ改名して
   * 薄いディスパッチャを被せるだけに留める(PACKED_DD=0 で v196 と完全NULL等価)。
   *
   * PACKED_DD: 0=legacy(v196完全等価・切り戻し用) / 1=packed(既定) / 2=シャドー比較(値のみ)
   * 既定値は build v198 で 0→1 に変更済み(Stage 3 実機ゲート通過・
   * REVIEW_REPORT_PackedDD_既定ON_build_v198 承認)。起動時 #pkdd=0|1|2 で切替可能。
   * ================================================================ */
  const PKDD = (function () {
    /* ================================================================
     * Packed DD kernel — 完全情報DD探索の32bitスロット・ビットボード実装
     * 計画: PLAN_v196_PackedDD_Opus5.md (goita-dev-loop / Planner=Opus5 / Executor=Sonnet5)
     *
     * 設計要点 (計画書 §4.1-4.3):
     *  (1) 各席の手駒は最大8枚(32枚÷4席)。ゆえに 4席×8スロット=32スロットが
     *      uint32 1語 `occ` に収まる。BigInt・WebAssembly・TypedArray以外の依存なし。
     *  (2) `occ` は「手駒配列の物理位置」であり、legacy の `[...new Set(hand)]` の
     *      初出順および `hand.indexOf(koma)` を再現するために使う。
     *  (3) 置換表の鍵は `occ` ではなく席ごとの `cnt`(8駒種×4bitニブルカウント)を使う。
     *      legacy `ddKey()` の等価類は駒種カウントであり、物理位置で鍵を作ると鍵が
     *      細かくなりヒット率が落ちてノード数が増える(=速いが非等価な探索になる)。
     *  (4) `ouV`(ddKeyの王公開数)は履歴から採取する。DD状態の履歴には他席の伏せが
     *      koma:null にマスクされたエントリが含まれるため、手駒から導出すると値が変わる。
     *  (5) 置換表への格納は再帰前のプローブ位置を再利用してはならない(子探索中に
     *      同一スロットへ別エントリが入るため)。格納時に再プローブする。
     *  (6) 王攻め解禁の3条件 (a)王2枚保有 (b)場に攻め/受けで出た王 (c)自席の伏せ王 は
     *      独立に保持する。単一フラグへ縮約しない。
     *
     * 契約: rootValues() は legacy ddRootValues() と同じ戻り値(Map / null)を返す。
     *       不変条件を満たさない局面では undefined を返し、呼び出し元が legacy へ委譲する。
     * ================================================================ */
    const SEATS = ["N","W","S","E"];
    const TYPES = ["王","飛","角","金","銀","馬","香","し"];   // KOMA_TYPES_ARR と同順
    const TIDX = {}; TYPES.forEach((k,i)=>TIDX[k]=i);
    const PTS = [50,40,40,30,30,20,20,10];
    const UNCUT = [0,0,0,0,0,0,1,1];                            // 香・し は王で切れない
    const PHASE_I = {bury:0, attack:1, respond:2, over:3};

    /* ---- pack時に確定し探索中は不変 ---- */
    const slotType     = new Int8Array(32);      // グローバルスロット(seat*8+idx) → 駒種0..7
    const seatTypeMask = new Uint32Array(32);    // [seat*8+type] → その席のその駒種のスロット群

    /* ---- 探索中の可変状態 ---- */
    let occ = 0;                                 // bit(seat*8+idx) = 在席。全4席の手駒配置が1語
    const cnt  = new Uint32Array(4);             // 席ごと 8駒種×4bit ニブルカウント(置換表鍵)
    const hlen = new Int32Array(4);              // 席ごと手駒枚数
    const openKind = new Int8Array(4);           // 0=なし 1=伏せ 2=受け (最終行のatk===nullのdef)
    const openKoma = new Int8Array(4);
    const buriedKing = new Int8Array(4);         // 王攻め解禁(c): 自席の伏せ王
    let actor=0, phase=0, attacker=-1, pending=-1, respIdx=0;
    let ouV=0;                                   // ddKey用: 履歴中の王出現数
    let kingPub=0;                               // 王攻め解禁(b): 場に攻め/受けで出た王

    // 深さ枠512の根拠 (レビュー N-3): 1手は必ず「駒を1枚減らす」か「パス」であり、
    // パスは3回で必ず解決して伏せ(=駒減)へ戻る。総駒数の上限は ddParAnalyze の20枚なので
    // 深さ <= 20 + 3*10 = 50。実測最大は通常DD 21・パー分析 31 で、16倍以上の余裕がある。
    const U      = new Int32Array(512*10);       // undoレコード (深さ×10語)
    const ACTBUF = new Int32Array(512*10);       // 着手バッファ (深さ×10語)

    /* ---- 置換表: オープンアドレス法 + 世代印(クリア不要) ---- */
    let MCAP = 1<<14, MMASK = MCAP-1;
    let mK = new Uint32Array(MCAP*5), mV = new Float64Array(MCAP), mG = new Uint32Array(MCAP);
    let gen = 0, entries = 0;
    function grow(){
      const oK=mK, oV=mV, oG=mG, oCap=MCAP;
      MCAP <<= 1; MMASK = MCAP-1;
      mK = new Uint32Array(MCAP*5); mV = new Float64Array(MCAP); mG = new Uint32Array(MCAP);
      for (let i=0;i<oCap;i++){
        if (oG[i]!==gen) continue;
        const b=i*5, k0=oK[b],k1=oK[b+1],k2=oK[b+2],k3=oK[b+3],k4=oK[b+4];
        let h=2166136261;
        h=Math.imul(h^k0,16777619); h=Math.imul(h^k1,16777619);
        h=Math.imul(h^k2,16777619); h=Math.imul(h^k3,16777619); h=Math.imul(h^k4,16777619);
        let p=(h^(h>>>15))&MMASK;
        while (mG[p]===gen) p=(p+1)&MMASK;
        mG[p]=gen; const nb=p*5;
        mK[nb]=k0;mK[nb+1]=k1;mK[nb+2]=k2;mK[nb+3]=k3;mK[nb+4]=k4; mV[p]=oV[i];
      }
    }

    let budget = 0, failed = false, NODES = 0;
    let evalFn = null, termCache = null;

    /* 不変条件チェック: 満たさない局面は packed を使わず legacy へ委譲する */
    function packable(st){
      // respond なのに攻め手/攻め駒が欠けた不正局面。attacker=-1 のまま探索へ入ると
      // hlen[-1] が undefined になり手駒が減らず無限再帰(RangeError)になる。
      // ディスパッチャの catch が拾って legacy へ落ちるので正味の挙動は v196 と同じだが、
      // スタックを使い切る前に委譲したほうが速く静かに失敗する (レビュー N-0)。
      // packable() が false を増やしても値は変わらない(legacy が答を出す)ので安全側の変更である。
      if (st.phase === "respond" && (!st.attacker || st.pendingAttack == null)) return false;
      for (let s=0;s<4;s++){
        const nm = SEATS[s];
        if (st.hands[nm].length > 8) return false;                 // 理論上発生しないが弾く
        const rows = st.board[nm];
        const last = rows.length ? rows[rows.length-1] : null;
        // legacy は伏せkoma=null時に openByte が NaN 経由で0になる。再現より委譲が安全。
        if (last && last.atk === null && last.def && last.def.koma == null) return false;
      }
      return true;
    }
    function pack(st){
      slotType.fill(-1); seatTypeMask.fill(0);
      occ = 0; cnt.fill(0); hlen.fill(0);
      for (let s=0;s<4;s++){
        const h = st.hands[SEATS[s]];
        for (let i=0;i<h.length;i++){
          const t = TIDX[h[i]], g = s*8+i;
          slotType[g]=t; occ |= (1<<g)>>>0;
          seatTypeMask[s*8+t] |= (1<<g)>>>0;
          cnt[s] += 1<<(4*t);
        }
        hlen[s]=h.length;
        const rows = st.board[SEATS[s]];
        const last = rows.length ? rows[rows.length-1] : null;
        if (last && last.atk === null && last.def){ openKind[s] = last.def.type[0]==="b"?1:2; openKoma[s]=TIDX[last.def.koma]; }
        else { openKind[s]=0; openKoma[s]=-1; }
        buriedKing[s]=0;
      }
      ouV=0; kingPub=0;
      for (const h of st.history){                    // (4) 履歴から採取。手駒から導出しない
        if (h.koma === "王"){
          ouV++;
          if (h.act==="attack"||h.act==="receive") kingPub=1;
          else if (h.act==="bury") buriedKing[SEATS.indexOf(h.seat)]=1;
        }
      }
      actor = SEATS.indexOf(st.actor);
      phase = PHASE_I[st.phase];
      attacker = st.attacker ? SEATS.indexOf(st.attacker) : -1;
      pending = st.pendingAttack ? TIDX[st.pendingAttack] : -1;
      respIdx = st.respIdx|0;
    }

    /* legacy ddKey の非カウント部を1語へ。openByte の定義は legacy と同一(伏せ0/受け8+駒種、無=16) */
    function metaKey(){
      const ob = openKind[actor] ? (openKind[actor]===1?0:8)+openKoma[actor] : 16;
      return (phase | (actor<<2) | ((pending+1)<<4) | ((attacker+1)<<8) | (respIdx<<11) | (ouV<<13) | (ob<<15))>>>0;
    }
    function memoFind(mk){
      let h = 2166136261;
      h = Math.imul(h ^ cnt[0],16777619); h = Math.imul(h ^ cnt[1],16777619);
      h = Math.imul(h ^ cnt[2],16777619); h = Math.imul(h ^ cnt[3],16777619);
      h = Math.imul(h ^ mk,16777619);
      let p = (h ^ (h>>>15)) & MMASK;
      for(;;){
        if (mG[p] !== gen) return ~p;
        const b = p*5;
        if (mK[b]===cnt[0]&&mK[b+1]===cnt[1]&&mK[b+2]===cnt[2]&&mK[b+3]===cnt[3]&&mK[b+4]===mk) return p;
        p = (p+1)&MMASK;
      }
    }
    function memoStore(mk, v){
      let p = memoFind(mk);                       // (5) 再帰前の位置を使い回さず再プローブする
      if (p>=0){ mV[p]=v; return; }
      p = ~p; mG[p]=gen; const b=p*5;
      mK[b]=cnt[0];mK[b+1]=cnt[1];mK[b+2]=cnt[2];mK[b+3]=cnt[3];mK[b+4]=mk; mV[p]=v;
      if (++entries > (MCAP*0.7)) grow();
    }

    /* 終局値キャッシュ: 鍵に koma を含める(評価関数差し替え時に静かに壊れるため)。
     * 【不変条件】evalFn は純粋関数でなければならない (レビュー N-1)。
     * legacy は終局ノードを訪れるたびに evalFn を呼ぶが、packed は rootValues 1回あたり
     * 相異なる終局シグネチャの数だけしか呼ばない(実測で 12,004,639 回 対 数十回のオーダー)。
     * evalFn に副作用(DIAG カウンタ等)を入れると packed だけ静かにずれる。
     * 現行の makeEvalFn / meqEval / matchEquity / ddParAnalyze のインライン評価はすべて純粋。 */
    function termVal(kind, winner, pts, dbl, komaT, nextParent){
      const ck = (komaT<<27)|(kind<<20)|((winner+1)<<16)|(pts<<6)|((nextParent+1)<<2)|(dbl?1:0);
      const hit = termCache.get(ck); if (hit !== undefined) return hit;
      let res;
      if (kind===2) res = {winner:null, pts:0, draw:true, nextParent:SEATS[nextParent]};
      else res = {winner:SEATS[winner], pts, dbl:!!dbl, koma:TYPES[komaT]};
      const v = evalFn(res); termCache.set(ck, v); return v;
    }

    /* 着手符号: (kind<<3)|type   kind: 0=bury 1=attack 2=pass 3=receive */
    function genActions(depth){
      const base = depth*10; let n=0;
      if (phase===2){                                   // respond: legacy legalReceives の順序
        ACTBUF[base]= (2<<3); n=1;                      //   pass が先頭
        if (pending>=0 && hlen[actor]>=2){   /* v220.45 UAG: 手駒1枚では受けの手を作らない(受けたら攻める駒が要る) */
          if (seatTypeMask[actor*8+pending] & occ) ACTBUF[base+n++] = (3<<3)|pending;   // 同駒受け
          if (pending!==0 && !UNCUT[pending] && (seatTypeMask[actor*8] & occ)) ACTBUF[base+n++] = (3<<3);  // 王切り
        }
        return n;
      }
      // bury / attack: 手駒配列の初出順に駒種を列挙 (= legacy [...new Set(hand)])
      let m = occ & (0xFF << (actor*8));
      let seen = 0;
      const kind = phase===0?0:1;
      while (m){
        const b = m & (-m), g = 31 - Math.clz32(b), t = slotType[g];
        if (!((seen>>>t)&1)){ seen |= 1<<t; ACTBUF[base+n++] = (kind<<3)|t; }
        m ^= b;
      }
      if (kind===1){                                    // (6) 王攻め解禁の3条件を独立に判定
        const kingOk = (cnt[actor]&0xF)===2 || kingPub || buriedKing[actor];
        if (!kingOk){
          let w=0; for(let i=0;i<n;i++){ const t=ACTBUF[base+i]&7; if(t!==0) ACTBUF[base+w++]=ACTBUF[base+i]; }
          if (w>0) n=w;                                 // 王しか無ければ強制 (legacy: out.length? out : ks)
        }
      }
      return n;
    }

    let TERMV = 0;
    function apply(a, depth){                           // 戻り値 1 = 終局(値は TERMV)
      const u = depth*10, kind = a>>>3, t = a&7;
      U[u]=kind; U[u+1]=actor; U[u+2]=phase; U[u+3]=attacker; U[u+4]=pending;
      U[u+5]=respIdx; U[u+6]=-1;
      U[u+7]=(openKind[actor]<<4)|(openKoma[actor]&15);
      U[u+8]=ouV|(kingPub<<4)|(buriedKing[actor]<<5);
      if (kind===2){                                    // pass
        respIdx++;
        if (respIdx<3){ actor = (attacker+1+respIdx)&3; }
        else {
          actor = attacker; pending = -1;
          if (hlen[attacker] < 2){ phase=3; TERMV = termVal(2,-1,0,0,0,attacker); return 1; }  // 流局
          phase = 0;                                    // 流れた → 攻め手が伏せ直し
        }
        return 0;
      }
      const mm = seatTypeMask[actor*8+t] & occ;         // その駒種の最下位スロット = legacy indexOf
      const b = mm & (-mm), g = 31 - Math.clz32(b);
      U[u+6]=g;
      occ ^= b; cnt[actor] -= 1<<(4*t); hlen[actor]--;
      if (t===0) ouV++;
      if (kind===0){                                    // bury
        if (t===0) buriedKing[actor]=1;
        openKind[actor]=1; openKoma[actor]=t;
        phase = 1;
        return 0;
      }
      if (kind===1){                                    // attack
        const dbl = (openKind[actor]===1 && openKoma[actor]===t) ? 1 : 0;   // 同駒2倍
        if (t===0) kingPub=1;
        openKind[actor]=0; openKoma[actor]=-1;          // 行が閉じる(またはdef:nullの新行)
        if (hlen[actor]===0){ phase=3; TERMV = termVal(0,actor,PTS[t]*(dbl?2:1),dbl,t,-1); return 1; }
        attacker = actor; pending = t; respIdx = 0; actor = (actor+1)&3; phase = 2;
        return 0;
      }
      if (t===0) kingPub=1;                             // receive
      openKind[actor]=2; openKoma[actor]=t;
      pending = -1; phase = 1;
      return 0;
    }
    function undo(depth){
      const u = depth*10, kind=U[u], ac=U[u+1];
      phase=U[u+2]; attacker=U[u+3]; pending=U[u+4]; respIdx=U[u+5];
      const g=U[u+6];
      if (g>=0){ const b=(1<<g)>>>0; occ|=b; const t=slotType[g]; cnt[ac]+=1<<(4*t); hlen[ac]++; }
      openKind[ac]=U[u+7]>>4; openKoma[ac]=(U[u+7]&15)===15?-1:(U[u+7]&15);
      const f=U[u+8]; ouV=f&15; kingPub=(f>>4)&1; buriedKing[ac]=(f>>5)&1;
      actor=ac;
    }

    function search(depth, povTeam){
      NODES++;
      if (--budget <= 0){ failed=true; return 0; }      // legacy: --budget.n<=0 → null
      const mk = metaKey();
      const p = memoFind(mk);
      if (p>=0) return mV[p];
      const maximizing = ((actor&1)===povTeam);         // SEATS index の偶奇 = NS/EW
      let best = maximizing ? -Infinity : Infinity;
      const n = genActions(depth), base = depth*10;
      for (let i=0;i<n;i++){
        const a = ACTBUF[base+i];
        const term = apply(a, depth);
        const v = term ? TERMV : search(depth+1, povTeam);
        undo(depth);
        if (failed) return 0;
        if (maximizing){ if (v>best) best=v; } else { if (v<best) best=v; }
      }
      memoStore(mk, best);
      return best;
    }

    /* build v199(PackedWorld Phase3A/3C・計画: PLAN_v199_PackedWorld_Phase3A3C最小縦切り_Fable5.md):
     * rootValues() の「actionsループ本体」を rootValuesCore() として逐語的に切り出した。
     * ロジックは1文字も変えていない(pack済みレジスタから読むだけの箇所を関数境界にしただけ)。
     * rootValues() = packable+pack+core (legacy経路・無改変の契約)
     * rootValuesPacked() = packRootCtx済みctx+PackedWorldからレジスタ直接ロード+core (Phase3C経路) */
    function rootValuesCore(povTeam, actions, nodeCap){
      budget = nodeCap || 300000; failed=false;
      gen++; if (gen===0){ mG.fill(0); gen=1; } entries = 0;
      const out = new Map();
      for (const a0 of actions){
        const a = a0.type==="pass"    ? (2<<3)
                : a0.type==="bury"    ? (0<<3)|TIDX[a0.koma]
                : a0.type==="attack"  ? (1<<3)|TIDX[a0.koma]
                :                       (3<<3)|TIDX[a0.koma];
        const term = apply(a, 0);
        const v = term ? TERMV : search(1, povTeam);
        undo(0);
        if (failed) return null;                        // 予算超過 → legacy と同じく null
        out.set(a0.koma !== undefined ? a0.koma : null, v);
      }
      return out;
    }
    /* legacy ddRootValues と同契約。undefined = 不変条件外につき legacy へ委譲されたい */
    function rootValues(st, seatStr, ef, actions, nodeCap){
      if (!packable(st)) return undefined;
      evalFn = ef; termCache = new Map();
      pack(st);
      const povTeam = SEATS.indexOf(seatStr)&1;
      return rootValuesCore(povTeam, actions, nodeCap);
    }
    /* packRootCtx: 決定(decision)ごとに1回だけ計算すればよい、sampled worldに依存しない部分
     * (board最終行由来のopenKind/openKoma・historyから採取するouV/kingPub/buriedKing・
     * actor/phase/attacker/pending/respIdx・自席手駒)をまとめて確定する。
     * 【重要な等価性の根拠】legacy 経路は cloneStateForRollout(DETERMINIZATION_V2=false・第2分岐)
     * が作った sim を pack() するが、その分岐は st.board を無条件コピーする一方、st.history は
     * 「h.act==='bury' && h.seat!==mySeat」のエントリだけ koma:null にマスクする。ここでも同じ
     * マスク規則で st.history を直接走査することで、simをpackした場合と同値になる。
     * 【不変条件】DETERMINIZATION_V2 が true の場合はこの関数を呼ばないこと(意味論が異なる)。
     * packable() の静的条件(respond不正局面・自席手駒>8・いずれかの席の未確定伏せ)はここで検査
     * するが、「自席以外の手駒>8」は sampled world 依存なので rootValuesPacked 側の責務とする。 */
    function packRootCtx(st, mySeatStr){
      if (st.phase === "respond" && (!st.attacker || st.pendingAttack == null)) return undefined;
      if (st.hands[mySeatStr].length > 8) return undefined;
      const ctxOpenKind = new Int8Array(4), ctxOpenKoma = new Int8Array(4), ctxBuriedKing = new Int8Array(4);
      for (let s=0;s<4;s++){
        const nm = SEATS[s];
        const rows = st.board[nm];
        const last = rows.length ? rows[rows.length-1] : null;
        if (last && last.atk === null && last.def && last.def.koma == null) return undefined;
        if (last && last.atk === null && last.def){ ctxOpenKind[s] = last.def.type[0]==="b"?1:2; ctxOpenKoma[s]=TIDX[last.def.koma]; }
        else { ctxOpenKind[s]=0; ctxOpenKoma[s]=-1; }
      }
      let ctxOuV=0, ctxKingPub=0;
      for (const h of st.history){
        if (h.act === "bury" && h.seat !== mySeatStr) continue;   // legacy cloneStateForRollout と同一マスク規則
        if (h.koma === "王"){
          ctxOuV++;
          if (h.act==="attack"||h.act==="receive") ctxKingPub=1;
          else if (h.act==="bury") ctxBuriedKing[SEATS.indexOf(h.seat)]=1;
        }
      }
      const myHand = st.hands[mySeatStr];
      let myCnt=0, myOrder=0;
      for (let i=0;i<myHand.length;i++){
        const t = TIDX[myHand[i]];
        myCnt += 1<<(4*t);
        myOrder |= t << (4*i);
      }
      for (let i=myHand.length;i<8;i++) myOrder |= 0xF << (4*i);
      return {
        mySeat: SEATS.indexOf(mySeatStr),
        actor: SEATS.indexOf(st.actor), phase: PHASE_I[st.phase],
        attacker: st.attacker ? SEATS.indexOf(st.attacker) : -1,
        pending: st.pendingAttack ? TIDX[st.pendingAttack] : -1,
        respIdx: st.respIdx|0,
        openKind: ctxOpenKind, openKoma: ctxOpenKoma, buriedKing: ctxBuriedKing,
        ouV: ctxOuV, kingPub: ctxKingPub,
        myCnt: myCnt>>>0, myOrder: myOrder>>>0, myLen: myHand.length,
        histLen: st.history.length
      };
    }
    /* rootValuesPacked: packRootCtx済みctxと PackedWorld(pw; 自席以外の3席分の手駒)から
     * レジスタを直接ロードし rootValuesCore へ渡す。戻り値契約は rootValues と同一。
     * build 3B-0(PLAN_Phase3B §1.3-0): レジスタロード部を内部関数 loadWorld(ctx, pw) として
     * 逐語的に切り出した(_benchLoadPacked と共有するため。ロジックは1文字も変えていない)。
     * loadWorld は不変条件外で undefined、成功で true を返す。 */
    function loadWorld(ctx, pw){
      if (!ctx || !pw) return undefined;
      for (let s=0;s<4;s++){ if (s!==ctx.mySeat && pw.handLen[s] > 8) return undefined; }
      slotType.fill(-1); seatTypeMask.fill(0);
      occ = 0; cnt.fill(0); hlen.fill(0);
      for (let s=0;s<4;s++){
        const isMe = (s === ctx.mySeat);
        const order = isMe ? ctx.myOrder : pw.handOrder[s];
        const cntWord = isMe ? ctx.myCnt : pw.handCnt[s];
        const len = isMe ? ctx.myLen : pw.handLen[s];
        for (let i=0;i<len;i++){
          const t = (order >>> (4*i)) & 0xF;
          const g = s*8+i;
          slotType[g]=t; occ |= (1<<g)>>>0;
          seatTypeMask[s*8+t] |= (1<<g)>>>0;
        }
        cnt[s] = cntWord>>>0;
        hlen[s]=len;
        openKind[s]=ctx.openKind[s]; openKoma[s]=ctx.openKoma[s]; buriedKing[s]=ctx.buriedKing[s];
      }
      ouV = ctx.ouV; kingPub = ctx.kingPub;
      actor = ctx.actor; phase = ctx.phase; attacker = ctx.attacker; pending = ctx.pending; respIdx = ctx.respIdx;
      return true;
    }
    function rootValuesPacked(ctx, pw, ef, actions, nodeCap){
      if (loadWorld(ctx, pw) === undefined) return undefined;
      evalFn = ef; termCache = new Map();
      const povTeam = ctx.mySeat & 1;
      return rootValuesCore(povTeam, actions, nodeCap);
    }
    /* shadow検証・テスト専用: 現在ロード済みレジスタ全語のスナップショット */
    function _dumpRegs(){
      return {
        occ, cnt: Array.from(cnt), hlen: Array.from(hlen),
        slotType: Array.from(slotType), seatTypeMask: Array.from(seatTypeMask),
        openKind: Array.from(openKind), openKoma: Array.from(openKoma), buriedKing: Array.from(buriedKing),
        ouV, kingPub, actor, phase, attacker, pending, respIdx
      };
    }
    /* ベンチ専用フック(3B-0・PLAN_Phase3B §1.3-0): 本番経路からは一切呼ばれない(不活性)。
     * _benchPackLegacy(st): legacy準備(packable判定→pack)だけを実行しレジスタを返す(探索しない)。
     * _benchLoadPacked(ctx, pw): rootValuesPacked のレジスタロード部(loadWorld)だけを実行する。
     * 両者の返すレジスタは regsEqual で突き合わせ、計測と正しさ検証を一体化する。 */
    function _benchPackLegacy(st){
      if (!packable(st)) return undefined;
      pack(st);
      return _dumpRegs();
    }
    function _benchLoadPacked(ctx, pw){
      if (loadWorld(ctx, pw) === undefined) return undefined;
      return _dumpRegs();
    }
    return {rootValues: rootValues, rootValuesPacked: rootValuesPacked, packRootCtx: packRootCtx,
            _dumpRegs: _dumpRegs,
            _benchPackLegacy: _benchPackLegacy, _benchLoadPacked: _benchLoadPacked,
            _coreSrc: rootValuesCore.toString(), _loadWorldSrc: loadWorld.toString(),
            nodes: function () { return NODES; }, resetNodes: function () { NODES = 0; }};
  })();
  let PACKED_DD = 1;
  const PACKED_DD_DIAG = {calls: 0, packed: 0, fallback: 0, budgetNull: 0, shadow: 0, mismatch: 0};
  function setPackedDd(n) { PACKED_DD = n | 0; return PACKED_DD; }
  function packedDdDiag() { return Object.assign({mode: PACKED_DD}, PACKED_DD_DIAG); }
  function packedDdSameValues(a, b) {
    if (a === null || b === null) return a === b;
    if (a.size !== b.size) return false;
    for (const [k, v] of a) {
      if (!b.has(k)) return false;
      const w = b.get(k);
      if (!(v === w || (Number.isNaN(v) && Number.isNaN(w)))) return false;   // bit一致を要求
    }
    return true;
  }
  function ddRootValues(st, seat, evalFn, actions, nodeCap) {
    if (!PACKED_DD) return ddRootValuesLegacy(st, seat, evalFn, actions, nodeCap);
    PACKED_DD_DIAG.calls++;
    let r;
    try { r = PKDD.rootValues(st, seat, evalFn, actions, nodeCap); }
    catch (e) { r = undefined; }                      // 不変条件違反・想定外は必ずlegacyへ後退
    if (r === undefined) { PACKED_DD_DIAG.fallback++; return ddRootValuesLegacy(st, seat, evalFn, actions, nodeCap); }
    if (PACKED_DD === 1) { PACKED_DD_DIAG.packed++; if (r === null) PACKED_DD_DIAG.budgetNull++; return r; }
    // PACKED_DD===2: シャドー比較。値のみを突き合わせ、返すのは常にlegacy値。
    // (ノード数一致は phase17/run_nodecount_diff.js が計測用ビルドで検証する)
    const legacy = ddRootValuesLegacy(st, seat, evalFn, actions, nodeCap);
    PACKED_DD_DIAG.shadow++;
    if (!packedDdSameValues(legacy, r)) PACKED_DD_DIAG.mismatch++;
    return legacy;
  }
  function ddRootValuesLegacy(st, seat, evalFn, actions, nodeCap) {
    const budget = {n: nodeCap || 300000};
    // 大探索(促成/振り返り: nodeCap>=1e6)はコンパクトmemoで<300MB。標準(小探索)は高速Mapを再利用
    // (コンパクトの占有fillクリアが小探索では割高で標準テンポを損なうため。しきい値で経路分離)。
    let memo;
    if (budget.n >= 1000000) { _mmEnsure(budget.n); memo = _ddMemo; }
    else { memo = _ddMemoPool; _ddMemoPool.clear(); }
    const out = new Map();
    for (const a of actions) {
      const {ev, u} = ddApply(st, a);
      const v = ev.gameOver ? evalFn(ev.gameOver)
        : ddSearch(st, team(seat), evalFn, -Infinity, Infinity, memo, budget, false);
      ddUndo(st, u);
      if (v === null) return null;     // 予算超過 → 呼び出し元がロールアウトへ後退
      out.set(a.koma !== undefined ? a.koma : null, v);
    }
    return out;
  }
  /* build v199(PackedWorld Phase3A/3C・計画: PLAN_v199_PackedWorld_Phase3A3C最小縦切り_Fable5.md):
   * DD呼び出し箇所が行っている「文字列サンプル世界 → cloneStateForRollout(JSオブジェクト状態
   * 構築) → PKDD.pack(再走査)」の往復を、PackedWorld(整数語) + 決定ごとに1回のRootCtx →
   * PKDDレジスタ直接ロードに置き換える最小縦切り。sampleWorld/W/C 自体は1文字も変更しない
   * (サンプラーを触らないためRNG消費順の等価性は構成的に自明)。
   * PACKED_WORLD: 0=legacy(切り戻し用・完全NULL等価) / 1=packed(既定) / 2=シャドー比較(値+レジスタ)。
   * v199は既定値0で出荷し、ゲート実測レポートを添えた別コミット v200 で既定値を1へ変更済み。 */
  function makePackedWorld() {
    return {
      handCnt: new Uint32Array(4), handOrder: new Uint32Array(4), handLen: new Int32Array(4),
      buriedCnt: new Uint32Array(4), buriedOrder: new Uint32Array(4), buriedLen: new Int32Array(4),
      flags: 0, gen: 0
    };
  }
  const PW = makePackedWorld();
  /* sampled({N,W,S,E}文字列配列 + 非enumerable __worldV2)を PackedWorld(整数語)へ変換する。
   * scratch規約: pw は次回呼び出しで上書きされる。消費側は同期的に使い切ること(保持禁止)。
   * 形状不正(手駒>8枚・未知の駒種文字列)を検出したら null を返す(呼び出し元は legacy へ後退)。
   * 8種有無ビットマスクではなく4bitニブルカウントを使うのは、同席重複(「し」等)を表すため。 */
  function packWorld(sampled, pw, mySeatStr) {
    for (let s = 0; s < 4; s++) {
      const nm = SEATS[s];
      const hand = sampled[nm];
      // build 3B-0(繰越3防御・PLAN_Phase3B §2.5-3): mySeatStr 指定時は、自席以外の席の hand が
      // 配列でなければ形状不正として null(呼び出し元は fbShape で legacy へ後退)。
      // mySeatStr 省略時(検証ハーネスの全席指定呼び出し等)は従来どおりの寛容な扱い。
      if (mySeatStr !== undefined && nm !== mySeatStr && !Array.isArray(hand)) return null;
      // sampled は自席(mySeat)を含まない(sampleWorld/W/C は他3席分しか返さない)。
      // 自席の要素は rootValuesPacked 側が ctx.my* から読むため、ここではゼロ埋めのまま放置してよい。
      if (hand === undefined) { pw.handCnt[s] = 0; pw.handOrder[s] = 0xFFFFFFFF >>> 0; pw.handLen[s] = 0; continue; }
      if (hand.length > 8) return null;
      let cw = 0, ow = 0;
      for (let i = 0; i < hand.length; i++) {
        const t = _KOMA_IDX[hand[i]];
        if (t === undefined) return null;
        cw += 1 << (4 * t);
        ow |= t << (4 * i);
      }
      for (let i = hand.length; i < 8; i++) ow |= 0xF << (4 * i);   // 空スロット番兵
      pw.handCnt[s] = cw >>> 0; pw.handOrder[s] = ow >>> 0; pw.handLen[s] = hand.length;
    }
    const meta = (sampled.__worldV2 && sampled.__worldV2.buriedBySeat) ? sampled.__worldV2.buriedBySeat : null;
    for (let s = 0; s < 4; s++) {
      const nm = SEATS[s];
      const list = meta ? meta[nm] : null;
      if (!list) { pw.buriedCnt[s] = 0; pw.buriedOrder[s] = 0xFFFFFFFF >>> 0; pw.buriedLen[s] = 0; continue; }
      if (list.length > 8) return null;
      let cw = 0, ow = 0;
      for (let i = 0; i < list.length; i++) {
        const t = _KOMA_IDX[list[i]];
        if (t === undefined) return null;
        cw += 1 << (4 * t);
        ow |= t << (4 * i);
      }
      for (let i = list.length; i < 8; i++) ow |= 0xF << (4 * i);
      pw.buriedCnt[s] = cw >>> 0; pw.buriedOrder[s] = ow >>> 0; pw.buriedLen[s] = list.length;
    }
    // build 3B-0(繰越2・flags bit1・PLAN_Phase3B §2.5-2): bit1 = packWorld 単独で判定可能な
    // 枚数整合(全席 handLen+buriedLen <= 8。TIDX全定義は上の null 返却で既に保証済み)。
    // st 依存の完全整合(worldV2Complete相当)は packRootCtx.histLen + pw.gen の鮮度検査として
    // ddRootValuesWorld 側で担保する(ABI文書: bit0=__worldV2有り / bit1=枚数整合)。
    let b1 = 1;
    for (let s = 0; s < 4; s++) if (pw.handLen[s] + pw.buriedLen[s] > 8) { b1 = 0; break; }
    pw.flags = (meta ? 1 : 0) | (b1 ? 2 : 0);
    pw.gen = (pw.gen + 1) | 0;
    return pw;
  }
  /* 検証専用: PackedWorld → legacy形式({N,W,S,E}文字列配列 + __worldV2buried)への復元。
   * 順序込みで復元する(run_pw_roundtrip.js 用)。本番経路では呼ばない。 */
  function unpackWorld(pw) {
    const out = {};
    const buriedBySeat = {};
    for (let s = 0; s < 4; s++) {
      const nm = SEATS[s];
      const hand = [];
      for (let i = 0; i < pw.handLen[s]; i++) hand.push(KOMA_TYPES_ARR[(pw.handOrder[s] >>> (4 * i)) & 0xF]);
      out[nm] = hand;
      const buried = [];
      for (let i = 0; i < pw.buriedLen[s]; i++) buried.push(KOMA_TYPES_ARR[(pw.buriedOrder[s] >>> (4 * i)) & 0xF]);
      buriedBySeat[nm] = buried;
    }
    out.__worldV2buried = buriedBySeat;
    return out;
  }
  let PACKED_WORLD = 1;
  const PACKED_WORLD_DIAG = {calls: 0, packed: 0, fbPkddOff: 0, fbV2: 0, fbNoCtx: 0,
                              fbShape: 0, fbKernelUndef: 0, fbErr: 0, fbStaleCtx: 0, budgetNull: 0, b1Off: 0, pwStale: 0,
                              shadow: 0, mismatchReg: 0, mismatchVal: 0, cmpN: 0};
  function setPackedWorld(n) { PACKED_WORLD = n | 0; return PACKED_WORLD; }
  function packedWorldDiag() { return Object.assign({mode: PACKED_WORLD}, PACKED_WORLD_DIAG); }
  /* G/G_B同期の機械確認用: 新設関数群のソースを連結して返す(run_gb_sync.js が文字列完全一致を要求)。 */
  function packedWorldSrc() {
    return [packWorld, unpackWorld, ddRootValuesWorld, setPackedWorld, packedWorldDiag, regsEqual,
            PKDD.packRootCtx, PKDD.rootValuesPacked, PKDD._dumpRegs,
            PKDD._benchPackLegacy, PKDD._benchLoadPacked, _pwPrepLegacy, setRngFactory,
            // 3B-1(PACKED_EV): 新設関数は追加のたびに連結対象へ入れる(PLAN §2.5-1 規約)。
            // 変更した既存2関数(sampleWorldW/beliefMC)も連結し、重みループ本体の鏡像性も機械確認する。
            setPackedEv, packedEvDiag, cwOf, hasPairC, distinctC, lacksContinuationC, _cwAnyPair,
            kyoRiskStrengthC, ouKeepPathC, ouKeepContC, passViolatesC, passFactorC,
            faFactorC, saFactorC, taFactorC, rcFactorC, makePackedEvCache,
            _evPwAt, __evAttachPw, _swwPackedW, _bmcPackedW, sampleWorldW, beliefMC,
            // FA_TEMPER(v201): 新設setterを連結対象へ(規約: 新設関数は追加のたびに入れる)。
            setFaTemper,
            // 3B-2(PACKED_BC): 新設setter/診断を連結対象へ(beliefMC本体=集計ループは3B-1で連結済み)。
            setPackedBc, packedBcDiag,
            // v205(A-1・PACKED_SOLVE): ddSolve ディスパッチャと改名した legacy 本体、setter/診断。
            ddSolve, ddSolveLegacy, setPackedSolve, packedSolveDiag,
            // v210(BELIEF_EST): pHold を書く経路も鏡像検査に載せる(第二読者 4-3)。可変の BELIEF_EST は
            // 連結しない(片側だけトグルを倒したテスト後に偽 FAIL が出るため)。定数表と ε は文字列で連結する。
            ledgerRefine, beliefEstApply, setBeliefEst, beliefEstDiag, minEssDiag,
            // v211(RECV8_OU_VETO): フックを含む policyAction と拡張した mcDecideReceive、setter/診断を連結。可変のトグルは連結しない。
            policyAction, policyActionCore, p4bTarget, p4bC, setP4bC, mcDecideReceive, setRecv8OuVeto, recv8OuVetoDiag,
            passEvidence, passFactor, setOukH8, oukH8Diag,   // v212(OUK_H8。passFactorC は連結済み)
            setOukH2, oukH2Diag,   // v214(OUK_H2)
            setOukH6, oukH6Diag, attackMC, atkConsWeight, atkConsFactor, setAtkConsW, setAtkConsTrust, atkConsDiag, advance,   // v218(ATK_CONS_W)
            setShiProto, shiProtoDiag, shiCommitStartIdx, shiCommitReleased, shiCommitLive, shiDefending, shiProtoDeviation, shiProtoPlanOk, shiProtoCertainOk, shiSelfCommitted, recvWidthNonShi, partnerReachAtk, partnerFinishPtsEst, myCertainPts, shiProtoC18Ok, partnerFinishPLess, shiProtoC18Ok5, shiProtoC18OkNC, enemyShiRemaining, pEnemyReceives, komaLedger, shiProtoRespondRule, shiProtoC04Want, buryChoice, receiveChoice]   // v220.1(SHI_PROTO 段 3)   // v220.0(SHI_PROTO。可変トグルは連結しない。attackChoice は G_B の M-13 差分のため載せない)
      .map(f => f.toString())
      .concat([PKDD._coreSrc, PKDD._loadWorldSrc, JSON.stringify(BELIEF_EST_C), String(BELIEF_EST_EPS), String(RECV8_OU_VETO_DETS), String(RECV8_OU_VETO_Z),
               String(OUK_H8_E2_CONT), String(OUK_H8_E2_NOCONT), String(OUK_H8_E3), String(OUK_H6_E2_CONT), String(OUK_H6_E2_NOCONT), String(OUK_H6_E3), String(OUK_H2_E2), String(OUK_H2_E3), String(ATK_CONS_LAMBDA), String(ATK_CONS_MIN_ESS)])
      .join('\n');
  }
  function regsEqual(a, b) {
    if (a.occ !== b.occ || a.ouV !== b.ouV || a.kingPub !== b.kingPub || a.actor !== b.actor ||
        a.phase !== b.phase || a.attacker !== b.attacker || a.pending !== b.pending || a.respIdx !== b.respIdx) return false;
    for (let i = 0; i < 4; i++) if (a.cnt[i] !== b.cnt[i] || a.hlen[i] !== b.hlen[i] ||
        a.openKind[i] !== b.openKind[i] || a.openKoma[i] !== b.openKoma[i] || a.buriedKing[i] !== b.buriedKing[i]) return false;
    for (let i = 0; i < 32; i++) if (a.slotType[i] !== b.slotType[i] || a.seatTypeMask[i] !== b.seatTypeMask[i]) return false;
    return true;
  }
  /* Phase3C最小縦切りディスパッチャ。既存呼び出し箇所の
   *   const sim = cloneStateForRollout(st, seat, sampled);
   *   const rv = ddRootValues(sim, seat, evalFn, actions, nodeCap);
   * を置き換える。pwCtx は呼び出し元がループ前に1回 PKDD.packRootCtx(st, seat) で計算して渡す
   * (同一決定内で st は不変なので、DD_ADAPT/ATK_DD_ADAPT の延長ループとも共有できる)。
   * 例外は握りつぶさず理由別カウンタ計上のうえ legacy へ後退する(既存 PACKED_DD_DIAG 踏襲)。 */
  function ddRootValuesWorld(st, seat, sampled, evalFn, actions, nodeCap, pwCtx) {
    const legacyPath = () => {
      const sim = cloneStateForRollout(st, seat, sampled);
      return ddRootValues(sim, seat, evalFn, actions, nodeCap);
    };
    if (!PACKED_WORLD) return legacyPath();
    if (PACKED_DD !== 1) { PACKED_WORLD_DIAG.fbPkddOff++; return legacyPath(); }
    if (DETERMINIZATION_V2) { PACKED_WORLD_DIAG.fbV2++; return legacyPath(); }
    if (pwCtx === undefined) { PACKED_WORLD_DIAG.fbNoCtx++; return legacyPath(); }
    // build 3B-0(繰越2・鮮度検査): pwCtx は決定ごとに1回計算される契約。st.history が伸びた後の
    // 古い ctx を検出したら正しさ優先で legacy へ後退する(現行呼び出し元では発火しない防御)。
    if (pwCtx.histLen !== st.history.length) { PACKED_WORLD_DIAG.fbStaleCtx++; return legacyPath(); }
    PACKED_WORLD_DIAG.calls++;
    // build 3B-1(PACKED_EV): sampleWorldW が当選世界へ添付した __pw が新鮮(__pwGen===gen)なら
    // packWorld 再実行を省略する(fbShape判定は添付時に済んでいる)。リング再利用で上書きされた
    // 古い添付は黙って再packする(正しさ優先・pwStale計上 — PLAN §2.8-3)。
    let pw;
    if (sampled.__pw !== undefined && sampled.__pw !== null && sampled.__pwGen === sampled.__pw.gen) {
      pw = sampled.__pw;
    } else {
      if (sampled.__pw !== undefined) PACKED_WORLD_DIAG.pwStale++;
      pw = packWorld(sampled, PW, seat);
    }
    if (pw === null) { PACKED_WORLD_DIAG.fbShape++; return legacyPath(); }
    if (PACKED_WORLD === 1) {
      let r, threw = false;
      try { r = PKDD.rootValuesPacked(pwCtx, pw, evalFn, actions, nodeCap); }
      catch (e) { threw = true; }
      if (threw) { PACKED_WORLD_DIAG.fbErr++; return legacyPath(); }
      if (r === undefined) { PACKED_WORLD_DIAG.fbKernelUndef++; return legacyPath(); }
      PACKED_WORLD_DIAG.packed++;
      if (r === null) PACKED_WORLD_DIAG.budgetNull++;
      return r;
    }
    // PACKED_WORLD===2: シャドー比較。packed経路(rootValuesPacked)とlegacy経路(pack(sim)経由の
    // rootValues)の両方をPKDDカーネル自身で計算し、レジスタ全語+値を突き合わせる。
    // 呼び出し元へ返すのは既存ディスパッチャ(ddRootValues)経由の値(挙動を一切変えない)。
    let rP, regP, errP = false;
    try { rP = PKDD.rootValuesPacked(pwCtx, pw, evalFn, actions, nodeCap); regP = PKDD._dumpRegs(); }
    catch (e) { errP = true; }
    const sim = cloneStateForRollout(st, seat, sampled);
    let rQ, regQ, errQ = false;
    try { rQ = PKDD.rootValues(sim, seat, evalFn, actions, nodeCap); regQ = PKDD._dumpRegs(); }
    catch (e) { errQ = true; }
    const rL = ddRootValues(sim, seat, evalFn, actions, nodeCap);
    if (errP || errQ) { PACKED_WORLD_DIAG.fbErr++; return rL; }
    if (rP === undefined || rQ === undefined) { PACKED_WORLD_DIAG.fbKernelUndef++; return rL; }
    PACKED_WORLD_DIAG.shadow++; PACKED_WORLD_DIAG.cmpN++;
    // build 3B-0(繰越2): shadow時のみ flags bit1(枚数整合)を検査する(正常な sampled では常に1)。
    if (!(pw.flags & 2)) PACKED_WORLD_DIAG.b1Off++;
    if (!regsEqual(regP, regQ)) PACKED_WORLD_DIAG.mismatchReg++;
    if (!packedDdSameValues(rP, rQ)) PACKED_WORLD_DIAG.mismatchVal++;
    return rL;
  }
  /* ベンチ専用(3B-0・PLAN_Phase3B §1.3-0): legacy準備コスト(cloneStateForRollout+packable+pack)
   * の正確な定義。マイクロベンチ(run_pw_bench2.js)専用で、本番経路からは一切呼ばれない。 */
  function _pwPrepLegacy(st, seat, sampled) {
    const sim = cloneStateForRollout(st, seat, sampled);
    return PKDD._benchPackLegacy(sim);
  }
  /* ===== Phase 3B-1(PACKED_EV): 証拠重み計算のPacked化 =====================================
   * PLAN_Phase3B以降_サンプラーPacked化と既定ON化判断_Fable5.md §2.3/§2.4 3B-1。
   * sampleWorldW / beliefMC の重みループが読むサンプル手駒配列(includes/filter/concat/counter)を
   * PackedWorld のカウント語(cw = 4bitニブル×8種、TIDX=KOMA_TYPES_ARR順: 王0 飛1 角2 金3 銀4
   * 馬5 香6 し7)で置き換える。RNGを消費するサンプラー核(draw経路)には1文字も触れない。
   * 規律:
   *  - family別プリミティブ(passViolatesC/faFactorC系/lacksContinuationC/hasPairC/distinctC等)
   *    のみを共有し、重みループ(family適用順=乗算順)は呼び出し元ごとに逐語保存する
   *    (sampleWorldW: ev→sig→kak→sp→kp→fa→sa→ta→rc→kyoBias→ks→kc /
   *     beliefMC:     ev→sig→kak→sp→kp→kn→kyoBias→ks→kc→fa→sa→ta→rc — 順序が異なるため共有不可)。
   *  - 係数はテーブル参照値/同一スカラー式そのものなので、適用順が保存されれば w はビット同一。
   *  - PACKED_EV: 0=legacy(切り戻し用・完全NULL等価) / 1=packed(既定・v200で既定ON化) / 2=shadow(両実装で w を計算し
   *    Object.is でビット一致を毎try比較。採用値はlegacy)。例外は握りつぶさず理由別カウンタ
   *    計上のうえlegacyへ後退する(PACKED_WORLD/PACKED_DDと同じ規律)。
   */
  let PACKED_EV = 1;
  const PACKED_EV_DIAG = {calls: 0, packed: 0, fbShape: 0, fbErr: 0,
                          shadow: 0, mismatchW: 0, cmpN: 0};
  function setPackedEv(n) { PACKED_EV = n | 0; return PACKED_EV; }
  function packedEvDiag() { return Object.assign({mode: PACKED_EV}, PACKED_EV_DIAG); }
  /* ===== Phase 3B-2(PACKED_BC): beliefMC 集計の語化 ==========================================
   * PLAN_Phase3B以降_サンプラーPacked化と既定ON化判断_Fable5.md §2.4 3B-2。
   * beliefMC の Kループ末尾の集計(counter(sampled[p]) の {} 割当 + for-in 列挙)を、
   * カウント語(cw)のニブル直読へ置換する。3B-1(PACKED_EV)が同一サンプルで pack 済みの
   * _BMC_PW(__pwT)があればそれを再利用(reuse)し、無い決定(証拠ゼロ・PACKED_EV=0等)では
   * cwOf(sampled[p]) で語を都度構築する(cwBuild。いずれもオブジェクト割当ゼロ)。
   * 等価性の根拠: 各 (席p, 駒種k) の累積器 acc[p].exp[k]/hold[k] は互いに独立な float であり、
   * カウント c>0 のときだけ同値(w*c / w)を加算する限り、サンプル内の駒種列挙順は各累積器の
   * 加算列(Kループの d 順)を変えない — PLAN §2.4-4 の「浮動小数加算順の罠」は 0 加算を
   * 発生させないことで構成的に回避する(受け入れ基準は着手列SHAに加え pHold/exp/ess の
   * 全チェックポイント Object.is 一致・許容誤差0)。
   * PACKED_BC: 0=legacy(切り戻し用・完全NULL等価) / 1=packed(既定・v203で既定ON化) / 2=shadow(採用値はlegacy集計のまま、
   * 8ニブル全駒種のカウントを counter() と毎サンプル突き合わせ)。トグルは PACKED_EV と独立に
   * 新設する(PACKED_EV は v200 で既定ONのため、計画§2.7の「PACKED_EV(3B-1/2)」へ相乗りすると
   * 本段が段別検証を経ないまま既定ONになる — 実装(OFF)→検証→既定ON判断の2段階規律を優先)。
   * フォールバックは fbShape(未知駒 cwOf=-1・その席のみ legacy 集計へ後退)のみ:
   * 集計ブロックは legacy が生き残れる throw を含まない(失敗面が legacy と同一)ため
   * fbErr 経路は設けない(途中まで加算した acc への二重加算事故を作らないための設計判断)。 */
  let PACKED_BC = 1;
  const PACKED_BC_DIAG = {calls: 0, packed: 0, reuse: 0, cwBuild: 0, fbShape: 0,
                          shadow: 0, mismatchC: 0, cmpN: 0};
  function setPackedBc(n) { PACKED_BC = n | 0; return PACKED_BC; }
  function packedBcDiag() { return Object.assign({mode: PACKED_BC}, PACKED_BC_DIAG); }
  /* 文字列駒配列 → カウント語。未知駒は -1 (呼び出し元は決定全体をlegacyへ後退させる)。 */
  function cwOf(arr) {
    let w = 0;
    for (let i = 0; i < arr.length; i++) {
      const t = _KOMA_IDX[arr[i]];
      if (t === undefined) return -1;
      w += 1 << (4 * t);
    }
    return w >>> 0;
  }
  /* = sampledHasPair: PAIRABLE_KOMA(金銀馬香飛角 = TIDX1..6)のいずれかが2枚以上。 */
  function hasPairC(w) {
    for (let t = 1; t <= 6; t++) if (((w >>> (4 * t)) & 15) >= 2) return true;
    return false;
  }
  /* = new Set(held).size: 非零ニブル数。 */
  function distinctC(w) {
    let n = 0;
    for (let t = 0; t < 8; t++) if ((w >>> (4 * t)) & 15) n++;
    return n;
  }
  /* = lacksContinuation: し以外(王含む)にペアが無く、かつ し<4。 */
  function lacksContinuationC(w) {
    for (let t = 0; t < 7; t++) if (((w >>> (4 * t)) & 15) >= 2) return false;
    return ((w >>> 28) & 15) < 4;
  }
  /* P=[金,銀,馬,香,飛,角](TIDX1..6)のうち excl 以外にペアがあるか (excl=-1 で除外なし)。 */
  function _cwAnyPair(w, excl) {
    for (let t = 1; t <= 6; t++) { if (t === excl) continue; if (((w >>> (4 * t)) & 15) >= 2) return true; }
    return false;
  }
  /* = kyoRiskStrength(c) (王/香/しを参照しないため、王減算前後どちらの語でも同値)。 */
  function kyoRiskStrengthC(w) {
    const cKin = (w >>> 12) & 15, cGin = (w >>> 16) & 15, cUma = (w >>> 20) & 15,
          cHi = (w >>> 4) & 15, cKaku = (w >>> 8) & 15;
    let pairs = 0;
    if (cKin >= 2) pairs++; if (cGin >= 2) pairs++; if (cUma >= 2) pairs++;
    if (cHi >= 2) pairs++; if (cKaku >= 2) pairs++;
    if (!pairs) return 0;
    const strong = (cHi >= 2 || cKaku >= 2) ||
      (cKin >= 3 || cGin >= 3 || cUma >= 3) || pairs >= 2;
    return strong ? 2 : 1;
  }
  /* = ouKeepPath(held, e)。pe = {at, aOu, aUncut} は makePackedEvCache のイベント別前計算。 */
  function ouKeepPathC(w, pe) {
    if (((w >>> (4 * pe.at)) & 15) >= 1) return false;   // 同駒受けは全巡・全席で厳格に扱う
    if (pe.aOu || pe.aUncut) return false;               // 王攻め・香し攻めは王で切れない
    return (w & 15) >= 1;
  }
  /* = ouKeepCont(held) (王を1枚除いた後に「し以外のペア」または「し4枚以上」)。 */
  function ouKeepContC(w) {
    if (((w & 15) - 1) >= 2) return true;
    for (let t = 1; t <= 6; t++) if (((w >>> (4 * t)) & 15) >= 2) return true;
    return ((w >>> 28) & 15) >= 4;
  }
  /* = passViolates(held, e) の語版。分岐構造を1対1で保存し、係数計算のみ語演算化(PLAN §2.8-1a)。 */
  function passViolatesC(w, e, pe) {
    if (!PASS_MIRROR || e.byPartner || !e.round || e.round >= 2) {
      // held.some(r => validReceive(r, attack)) ⟺ cnt(attack)≥1 ∨ (attack≠王 ∧ ¬UNCUTTABLE ∧ cnt(王)≥1)
      if (((w >>> (4 * pe.at)) & 15) >= 1) return true;
      return !pe.aOu && !pe.aUncut && (w & 15) >= 1;
    }
    const a = e.attack;
    const ca = (w >>> (4 * pe.at)) & 15;
    if (ca >= 1) {
      // 上家様子見の鏡映: 有効時は1st応答の1巡目金銀馬同駒パスは定石どおり
      if (KAMIZA_WAIT > 0 && e.firstResp &&
          (KAMIZA_WAIT === 2 ? a === "銀" : (a === "金" || a === "銀" || a === "馬")))
        return false;
      if (a === "香" && SHI_KYO_FIX) {
        // 1巡目香温存の鏡映: c["香"]-- 後に続き (し以外ペア or し4) がある時だけ受ける
        const ky = ((w >>> 24) & 15) - 1;
        let hasPair = ky >= 2;
        if (!hasPair) for (let t = 0; t <= 5; t++) if (((w >>> (4 * t)) & 15) >= 2) { hasPair = true; break; }
        return hasPair || ((w >>> 28) & 15) >= 4;
      }
      return true;                                   // 同駒受けは無条件 (香以外)
    }
    // 同駒なし: 王切りのみが受け手 (香・しは王切り不可)
    if (pe.aOu || pe.aUncut || (w & 15) < 1) return false;
    // 弱い手の1巡目王温存: c["王"]-- 後に続きがなければ切らない → パスは定石どおり
    const ouDec = (w & 15) - 1;
    let hasPair2 = ouDec >= 2;
    if (!hasPair2) for (let t = 1; t <= 6; t++) if (((w >>> (4 * t)) & 15) >= 2) { hasPair2 = true; break; }
    if (!hasPair2 && ((w >>> 28) & 15) < 4) return false;
    if (a === "金" || a === "銀" || a === "馬") return false;   // 1巡目は無条件王温存
    // 飛角: 手が狭く敵に残りがあれば王切り → パスは違反
    const narrow = distinctC(w) <= 3;
    const enemyRemaining = Math.max(0, KOMA_COUNT[a] - (e.vis || 0));
    if (enemyRemaining >= 1) return narrow;
    return narrow && ((w >>> 24) & 15) === 0;
  }
  /* = passFactor(held, e, fallback) の語版 (λ定数・分岐は legacy と同一。返り値は完全同一のfloat)。 */
  function passFactorC(w, e, fallback, pe) {
    if (!passViolatesC(w, e, pe)) return 1;
    if (!PASS_OU_LAM && !PASS_OU_HUM) return evLambda(e, fallback);
    if (e.round && ouKeepPathC(w, pe)) {
      if (PASS_OU_HUM && ouKeepHumanSeat(e.seat)) {
        if (e.byPartner) return OUK_HUM_P;
        if (e.round >= 2) return OUK_HUM_E;
      } else if (PASS_OU_LAM && !e.byPartner && e.round >= 2) {
        if (PASS_OU_LAM === 1) return Math.max(OUK_FLOOR, OUK_E_AGG);
        if (OUK_H8 && e.h8) return Math.max(OUK_FLOOR, e.round >= 3 ? OUK_H8_E3 : (ouKeepContC(w) ? OUK_H8_E2_CONT : OUK_H8_E2_NOCONT));   // v212
        if (OUK_H2 && e.hnd <= 2) return Math.max(OUK_FLOOR, e.round >= 3 ? OUK_H2_E3 : OUK_H2_E2);   // v214
        if (OUK_H6 && e.hnd >= 4 && e.hnd <= 6) return Math.max(OUK_FLOOR, e.round >= 3 ? OUK_H6_E3 : (ouKeepContC(w) ? OUK_H6_E2_CONT : OUK_H6_E2_NOCONT));   // v215
        return Math.max(OUK_FLOOR, e.round >= 3 ? OUK_E3
                        : (ouKeepContC(w) ? OUK_E2_CONT : OUK_E2_NOCONT));
      }
    }
    return evLambda(e, fallback);
  }
  /* fa/sa/ta/rc 表因子の語版。表(FIRSTATK_TBL等)とクラス式は1文字も変えず、カウント読みのみ
   * 語演算化する (較正済み値。返り値は完全同一のfloat — PLAN §2.3)。 */
  function faFactorC(k0, w, ev) {
    const row = ((ev && ev.kc) ? FIRSTATK_TBL[k0 + "A"] : FIRSTATK_TBL[k0]) || FIRSTATK_TBL[k0];
    if (!row) return 1;
    const ou = (w & 15) >= 1 ? 1 : 0;
    let cls;
    if (k0 === "王") {
      const p2 = (w & 15) >= 2 ? 1 : 0;
      const oth = _cwAnyPair(w, -1) ? 1 : 0;
      cls = p2 * 2 + oth;
    } else if (k0 === "飛" || k0 === "角") {
      const t0 = _KOMA_IDX[k0];
      const p2 = ((w >>> (4 * t0)) & 15) >= 2 ? 1 : 0;
      const ky = Math.min((w >>> 24) & 15, 2);
      const oth = _cwAnyPair(w, t0) ? 1 : 0;
      cls = p2 * 6 + ky * 2 + oth;
    } else if (k0 === "し") {
      const s4 = ((w >>> 28) & 15) >= 4 ? 1 : 0;
      const hp = _cwAnyPair(w, -1) ? 1 : 0;
      cls = s4 * 4 + hp * 2 + ou;
    } else {
      const t0 = _KOMA_IDX[k0];
      const p2 = ((w >>> (4 * t0)) & 15) >= 2 ? 1 : 0;
      const oth = _cwAnyPair(w, t0) ? 1 : 0;
      cls = p2 * 4 + ou * 2 + oth;
    }
    const f = row[cls];
    return (f == null) ? 1 : f;
  }
  function saFactorC(k1, w, ev) {
    const row = ((ev && ev.kc) ? SECONDATK_TBL[k1 + "A"] : SECONDATK_TBL[k1]) || SECONDATK_TBL[k1];
    if (!row) return 1;
    const ou = (w & 15) >= 1 ? 1 : 0;
    let cls;
    if (k1 === "王") {
      const p2 = (w & 15) >= 2 ? 1 : 0;
      const oth = _cwAnyPair(w, -1) ? 1 : 0;
      cls = p2 * 2 + oth;
    } else if (k1 === "飛" || k1 === "角") {
      const t0 = _KOMA_IDX[k1];
      const p2 = ((w >>> (4 * t0)) & 15) >= 2 ? 1 : 0;
      const ky = Math.min((w >>> 24) & 15, 2);
      const oth = _cwAnyPair(w, t0) ? 1 : 0;
      cls = p2 * 6 + ky * 2 + oth;
    } else if (k1 === "し") {
      const s4 = ((w >>> 28) & 15) >= 4 ? 1 : 0;
      const hp = _cwAnyPair(w, -1) ? 1 : 0;
      cls = s4 * 4 + hp * 2 + ou;
    } else {
      const t0 = _KOMA_IDX[k1];
      const p2 = ((w >>> (4 * t0)) & 15) >= 2 ? 1 : 0;
      const oth = _cwAnyPair(w, t0) ? 1 : 0;
      cls = p2 * 4 + ou * 2 + oth;
    }
    const f = row[cls];
    return (f == null) ? 1 : f;
  }
  function taFactorC(k0, w) {
    const row = THIRDATK_TBL[k0];
    if (!row) return 1;
    const ou = (w & 15) >= 1 ? 1 : 0;
    let cls;
    if (k0 === "王") {
      const p2 = (w & 15) >= 2 ? 1 : 0;
      const oth = _cwAnyPair(w, -1) ? 1 : 0;
      cls = p2 * 2 + oth;
    } else if (k0 === "飛" || k0 === "角") {
      const t0 = _KOMA_IDX[k0];
      const p2 = ((w >>> (4 * t0)) & 15) >= 2 ? 1 : 0;
      const ky = Math.min((w >>> 24) & 15, 2);
      const oth = _cwAnyPair(w, t0) ? 1 : 0;
      cls = p2 * 6 + ky * 2 + oth;
    } else if (k0 === "し") {
      const s4 = ((w >>> 28) & 15) >= 4 ? 1 : 0;
      const hp = _cwAnyPair(w, -1) ? 1 : 0;
      cls = s4 * 4 + hp * 2 + ou;
    } else {
      const t0 = _KOMA_IDX[k0];
      const p2 = ((w >>> (4 * t0)) & 15) >= 2 ? 1 : 0;
      const oth = _cwAnyPair(w, t0) ? 1 : 0;
      cls = p2 * 4 + ou * 2 + oth;
    }
    const f = row[cls];
    return (f == null) ? 1 : f;
  }
  function rcFactorC(k0, w) {
    const row = RECEIVE_TBL[k0];
    if (!row) return 1;
    const ou = (w & 15) >= 1 ? 1 : 0;
    let cls;
    if (k0 === "王") {
      const p2 = (w & 15) >= 2 ? 1 : 0;
      const oth = _cwAnyPair(w, -1) ? 1 : 0;
      cls = p2 * 2 + oth;
    } else if (k0 === "飛" || k0 === "角") {
      const t0 = _KOMA_IDX[k0];
      const p2 = ((w >>> (4 * t0)) & 15) >= 2 ? 1 : 0;
      const ky = Math.min((w >>> 24) & 15, 2);
      const oth = _cwAnyPair(w, t0) ? 1 : 0;
      cls = p2 * 6 + ky * 2 + oth;
    } else if (k0 === "し") {
      const s4 = ((w >>> 28) & 15) >= 4 ? 1 : 0;
      const hp = _cwAnyPair(w, -1) ? 1 : 0;
      cls = s4 * 4 + hp * 2 + ou;
    } else {
      const t0 = _KOMA_IDX[k0];
      const p2 = ((w >>> (4 * t0)) & 15) >= 2 ? 1 : 0;
      const oth = _cwAnyPair(w, t0) ? 1 : 0;
      cls = p2 * 4 + ou * 2 + oth;
    }
    const f = row[cls];
    return (f == null) ? 1 : f;
  }
  /* kcのfk分岐が走査するペア候補 ["金","銀","馬","飛","角"] のTIDX(legacyの走査順を保存)。 */
  const _KC_PAIR_T = [3, 4, 5, 1, 2];
  /* 決定ごとに1回: 既存の証拠cache(makePassEvCacheの結果 / beliefMCの関数内前計算)から
   * Packed付加情報(席index・駒TIDX・shownカウント語)を構築する。証拠抽出ロジックには触れない
   * (PLAN §2.8-5)。構成できない要素があれば null (呼び出し元は決定全体をlegacy重みで評価)。 */
  function makePackedEvCache(c) {
    const seatsOf = list => {
      const n = list.length, a = new Int32Array(n);
      for (let j = 0; j < n; j++) { const i = SEATS.indexOf(list[j].seat); if (i < 0) return null; a[j] = i; }
      return a;
    };
    const komasOf = list => {
      const n = list.length, a = new Int32Array(n);
      for (let j = 0; j < n; j++) { const t = _KOMA_IDX[list[j].koma]; if (t === undefined) return null; a[j] = t; }
      return a;
    };
    const cwsOf = lists => {
      const n = lists.length, a = new Uint32Array(n);
      for (let j = 0; j < n; j++) { const w = cwOf(lists[j]); if (w < 0) return null; a[j] = w; }
      return a;
    };
    const P = {};
    if (c.ev && c.ev.length) {
      const n = c.ev.length;
      P.evSi = new Int32Array(n); P.evShW = new Uint32Array(n); P.evPe = new Array(n);
      for (let j = 0; j < n; j++) {
        const e = c.ev[j];
        const i = SEATS.indexOf(e.seat), at = _KOMA_IDX[e.attack], sw = cwOf(c.shownAfter[j]);
        if (i < 0 || at === undefined || sw < 0) return null;
        P.evSi[j] = i; P.evShW[j] = sw;
        P.evPe[j] = {at, aOu: e.attack === "王", aUncut: UNCUTTABLE.has(e.attack)};
      }
    }
    if (c.sig && c.sig.length) { if ((P.sigSi = seatsOf(c.sig)) === null) return null; }
    if (c.kak && c.kak.length) {
      if ((P.kakSi = seatsOf(c.kak)) === null) return null;
      if ((P.kakKt = komasOf(c.kak)) === null) return null;
    }
    if (c.sp && c.sp.length) { if ((P.spSi = seatsOf(c.sp)) === null) return null; }
    if (c.kp && c.kp.length) {
      if ((P.kpSi = seatsOf(c.kp)) === null) return null;
      if ((P.kpKt = komasOf(c.kp)) === null) return null;
    }
    if (c.kn && c.kn.length) {
      if ((P.knSi = seatsOf(c.kn)) === null) return null;
      if ((P.knShW = cwsOf(c.kn.map(e => e.shown))) === null) return null;
    }
    if (c.ks && c.ks.length) { if ((P.ksSi = seatsOf(c.ks)) === null) return null; }
    if (c.kc && c.kc.length) {
      if ((P.kcSi = seatsOf(c.kc)) === null) return null;
      if ((P.kcShW = cwsOf(c.kc.map(e => e.shown))) === null) return null;
      const n = c.kc.length;
      P.kcKt = new Int32Array(n);
      for (let j = 0; j < n; j++) {
        const e = c.kc[j];
        if (e.t === "fk") { const t = _KOMA_IDX[e.koma]; if (t === undefined) return null; P.kcKt[j] = t; }
        else P.kcKt[j] = -1;
      }
    }
    if (c.fa && c.fa.length) {
      if ((P.faSi = seatsOf(c.fa)) === null) return null;
      if ((P.faShW = cwsOf(c.faShown)) === null) return null;
    }
    if (c.sa && c.sa.length) {
      if ((P.saSi = seatsOf(c.sa)) === null) return null;
      if ((P.saShW = cwsOf(c.saShown)) === null) return null;
    }
    if (c.ta && c.ta.length) {
      if ((P.taSi = seatsOf(c.ta)) === null) return null;
      if ((P.taShW = cwsOf(c.taShown)) === null) return null;
    }
    if (c.rc && c.rc.length) {
      if ((P.rcSi = seatsOf(c.rc)) === null) return null;
      if ((P.rcShW = cwsOf(c.rcShown)) === null) return null;
    }
    return P;
  }
  /* tryごとのpack先リング (sampleWorldW用)。scratch規約: 次のsampleWorldW呼び出しで上書きされる。
   * 当選世界へ添付した pw の鮮度は __pwGen === pw.gen で検査する(PLAN §2.8-3)。 */
  const _EV_PW_RING = [];
  function _evPwAt(i) {
    while (_EV_PW_RING.length <= i) _EV_PW_RING.push(makePackedWorld());
    return _EV_PW_RING[i];
  }
  const _BMC_PW = makePackedWorld();   // beliefMC用 (消費が同期的なので1本でよい)
  /* ルーレット当選世界へ pw を非enumerable添付する (PLAN §2.4 3B-1 手順3)。
   * ddRootValuesWorld は __pwGen === __pw.gen のときだけ packWorld 再実行を省略する。 */
  function __evAttachPw(s, pw) {
    if (pw) {
      Object.defineProperty(s, "__pw", {value: pw, configurable: true});
      Object.defineProperty(s, "__pwGen", {value: pw.gen, configurable: true});
    }
    return s;
  }
  /* sampleWorldW の重みループの語版。family適用順・分岐形・乗算順を legacy と逐語的に一致させる
   * (係数はテーブル/λ定数そのものなので w はビット同一 — PACKED_EV=2 shadowが毎tryこれを検査)。 */
  function _swwPackedW(pw, pev, cache, lambda, viewSeat) {
    const hc = pw.handCnt;
    let w = 1;
    for (let j = 0; j < cache.ev.length; j++) {
      const ahw = (hc[pev.evSi[j]] + pev.evShW[j]) >>> 0;
      { const __pf = passFactorC(ahw, cache.ev[j], lambda, pev.evPe[j]);
        if (__pf !== 1) w *= dcy(cache.ev[j].seat, __pf); }
    }
    if (cache.sig)
      for (let j = 0; j < cache.sig.length; j++)
        if ((hc[pev.sigSi[j]] & 15) === 0) w *= dcy(cache.sig[j].seat, LAMBDA_SIG);
    if (cache.kak)
      for (let j = 0; j < cache.kak.length; j++)
        if (((hc[pev.kakSi[j]] >>> (4 * pev.kakKt[j])) & 15) >= 1) w *= dcy(cache.kak[j].seat, LAMBDA_KAKARI);
    if (cache.sp)
      for (let j = 0; j < cache.sp.length; j++)
        if (hasPairC(hc[pev.spSi[j]])) w *= dcy(cache.sp[j].seat, LAMBDA_SHIPAIR);
    if (cache.kp)
      for (let j = 0; j < cache.kp.length; j++)
        if (((hc[pev.kpSi[j]] >>> (4 * pev.kpKt[j])) & 15) === 0) w *= dcy(cache.kp[j].seat, cache.kp[j].lam);
    if (cache.fa)
      for (let j = 0; j < cache.fa.length; j++) {
        const ahw = (hc[pev.faSi[j]] + pev.faShW[j]) >>> 0;
        w *= dcy(cache.fa[j].seat, dcyT(cache.fa[j].seat, faFactorC(cache.fa[j].koma, ahw, cache.fa[j])));
      }
    if (cache.sa)
      for (let j = 0; j < cache.sa.length; j++) {
        const ahw = (hc[pev.saSi[j]] + pev.saShW[j]) >>> 0;
        w *= dcy(cache.sa[j].seat, dcyT(cache.sa[j].seat, saFactorC(cache.sa[j].koma, ahw, cache.sa[j])));
      }
    if (cache.ta)
      for (let j = 0; j < cache.ta.length; j++) {
        const ahw = (hc[pev.taSi[j]] + pev.taShW[j]) >>> 0;
        w *= dcy(cache.ta[j].seat, dcyT(cache.ta[j].seat, taFactorC(cache.ta[j].koma, ahw)));
      }
    if (cache.rc)
      for (let j = 0; j < cache.rc.length; j++) {
        const ahw = (hc[pev.rcSi[j]] + pev.rcShW[j]) >>> 0;
        w *= dcy(cache.rc[j].seat, dcyT(cache.rc[j].seat, rcFactorC(cache.rc[j].koma, ahw)));
      }
    for (let si = 0; si < 4; si++) {
      const se = SEATS[si];
      if (se === viewSeat) continue;                          // 自席はサンプル世界に含まれない
      const kappa = kyoBiasOf(se);
      if (kappa !== 1 && ((hc[si] >>> 24) & 15) >= 1) w *= kappa;   // 人間の香温存補正
    }
    if (cache.ks)
      for (let j = 0; j < cache.ks.length; j++) {
        const cw = hc[pev.ksSi[j]];
        if (((cw >>> 8) & 15) === 0 &&
            ((cw >>> 24) & 15) + cache.ks[j].kyoShown < 2) w *= dcy(cache.ks[j].seat, 0.05);
      }
    if (cache.kc)
      for (let j = 0; j < cache.kc.length; j++) {
        const e = cache.kc[j];
        const cw = hc[pev.kcSi[j]];
        if (e.t === "fk") {
          if (((cw >>> (4 * pev.kcKt[j])) & 15) === 0) {
            const ky = ((cw >>> 24) & 15) + e.kyoShown;
            if (ky >= 2) w *= dcy(e.seat, e.lam2); else if (ky === 0) w *= dcy(e.seat, e.lam0);
            const shW = pev.kcShW[j];
            for (let x = 0; x < 5; x++) {
              const t = _KC_PAIR_T[x];
              if (t === pev.kcKt[j]) continue;
              if (((cw >>> (4 * t)) & 15) + ((shW >>> (4 * t)) & 15) >= 2) { w *= dcy(e.seat, e.lamP); break; }
            }
          }
        } else if (lacksContinuationC((cw + pev.kcShW[j]) >>> 0)) w *= dcy(e.seat, 0.12);
      }
    return w;
  }
  /* beliefMC の重みループの語版 (family適用順は beliefMC のKループと同一 — sampleWorldWと異なる)。 */
  function _bmcPackedW(pw, pev, c, knLam, lambda, seat) {
    const hc = pw.handCnt;
    let w = 1;
    for (let j = 0; j < c.ev.length; j++) {
      const ahw = (hc[pev.evSi[j]] + pev.evShW[j]) >>> 0;
      { const __pf = passFactorC(ahw, c.ev[j], lambda, pev.evPe[j]);
        if (__pf !== 1) w *= dcy(c.ev[j].seat, __pf); }
    }
    for (let j = 0; j < c.sig.length; j++)
      if ((hc[pev.sigSi[j]] & 15) === 0) w *= dcy(c.sig[j].seat, LAMBDA_SIG);
    for (let j = 0; j < c.kak.length; j++)
      if (((hc[pev.kakSi[j]] >>> (4 * pev.kakKt[j])) & 15) >= 1) w *= dcy(c.kak[j].seat, LAMBDA_KAKARI);
    for (let j = 0; j < c.sp.length; j++)
      if (hasPairC(hc[pev.spSi[j]])) w *= dcy(c.sp[j].seat, LAMBDA_SHIPAIR);
    for (let j = 0; j < c.kp.length; j++)
      if (((hc[pev.kpSi[j]] >>> (4 * pev.kpKt[j])) & 15) === 0) w *= dcy(c.kp[j].seat, c.kp[j].lam);
    for (let j = 0; j < c.kn.length; j++) {
      const ky = ((hc[pev.knSi[j]] >>> 24) & 15) + ((pev.knShW[j] >>> 24) & 15);
      if (ky >= 2) w *= dcy(c.kn[j].seat, knLam[j]);
    }
    for (let si = 0; si < 4; si++) {
      const se = SEATS[si];
      if (se === seat) continue;                              // 自席はサンプル世界に含まれない
      const kappa = kyoBiasOf(se);
      if (kappa !== 1 && ((hc[si] >>> 24) & 15) >= 1) w *= kappa;
    }
    for (let j = 0; j < c.ks.length; j++) {
      const cw = hc[pev.ksSi[j]];
      if (((cw >>> 8) & 15) === 0 &&
          ((cw >>> 24) & 15) + c.ks[j].kyoShown < 2) w *= dcy(c.ks[j].seat, 0.05);
    }
    for (let j = 0; j < c.kc.length; j++) {
      const e = c.kc[j];
      const cw = hc[pev.kcSi[j]];
      if (e.t === "fk") {
        if (((cw >>> (4 * pev.kcKt[j])) & 15) === 0) {
          const ky = ((cw >>> 24) & 15) + e.kyoShown;
          if (ky >= 2) w *= dcy(e.seat, e.lam2); else if (ky === 0) w *= dcy(e.seat, e.lam0);
          const shW = pev.kcShW[j];
          for (let x = 0; x < 5; x++) {
            const t = _KC_PAIR_T[x];
            if (t === pev.kcKt[j]) continue;
            if (((cw >>> (4 * t)) & 15) + ((shW >>> (4 * t)) & 15) >= 2) { w *= dcy(e.seat, e.lamP); break; }
          }
        }
      } else if (lacksContinuationC((cw + pev.kcShW[j]) >>> 0)) w *= dcy(e.seat, 0.12);
    }
    for (let j = 0; j < c.fa.length; j++) {
      const ahw = (hc[pev.faSi[j]] + pev.faShW[j]) >>> 0;
      const __f = faFactorC(c.fa[j].koma, ahw, c.fa[j]);
      w *= dcy(c.fa[j].seat, dcyT(c.fa[j].seat, FA_TEMPER === 1 ? __f : Math.pow(__f, FA_TEMPER)));
    }
    for (let j = 0; j < c.sa.length; j++) {
      const ahw = (hc[pev.saSi[j]] + pev.saShW[j]) >>> 0;
      w *= dcy(c.sa[j].seat, dcyT(c.sa[j].seat, saFactorC(c.sa[j].koma, ahw, c.sa[j])));
    }
    for (let j = 0; j < c.ta.length; j++) {
      const ahw = (hc[pev.taSi[j]] + pev.taShW[j]) >>> 0;
      w *= dcy(c.ta[j].seat, dcyT(c.ta[j].seat, taFactorC(c.ta[j].koma, ahw)));
    }
    for (let j = 0; j < c.rc.length; j++) {
      const ahw = (hc[pev.rcSi[j]] + pev.rcShW[j]) >>> 0;
      w *= dcy(c.rc[j].seat, dcyT(c.rc[j].seat, rcFactorC(c.rc[j].koma, ahw)));
    }
    return w;
  }
  // パー分析: 全手公開(神視点)での各合法手の厳密値 (振り返り用)
  function ddParAnalyze(st, nodeCap) {
    if (!["bury", "attack", "respond"].includes(st.phase))
      return {ok: false, msg: "判断局面ではありません"};
    const seat = st.actor;
    const total = SEATS.reduce((a, s) => a + st.hands[s].length, 0);
    if (total > 20) return {ok: false, msg: "局面が大きすぎます（総駒" + total + "・上限20）"};
    const acts = ddActions(st);
    const evalFn = res => res.draw ? 0
      : (team(res.winner) === team(seat) ? 1 : -1) * res.pts / 100;
    const rv = ddRootValues(st, seat, evalFn, acts, nodeCap || 2000000);
    if (rv === null) return {ok: false, msg: "探索予算超過（総駒" + total + "）"};
    const rows = acts.map(a => {
      const key = a.koma !== undefined ? a.koma : null;
      return {type: a.type, koma: key, v: rv.get(key) * 100};
    });
    rows.sort((x, y) => y.v - x.v);
    return {ok: true, total, seat, phase: st.phase, rows};
  }
  /* build v205(A-1・PACKED_SOLVE: ddSolve の Packed 化)
   * 計画: PLAN_v205_探索予算の精度転換_Opus5.md rev.2 §4.2 A-1
   *      (goita-dev-loop・Planner/Reviewer/Executor=Opus5。Fable5 がAPIレート制限のため代打)。
   * 背景: v197/v198 の Packed DD カーネルは ddRootValues にだけディスパッチャを被せており、
   *   ddSolve は legacy ddSearch を直接呼んでいた。ddSolve の本番経路での唯一の呼び出し元は
   *   rollout() 内の LEAF_DD 分岐であり(ddSolve 自体は export されているので検証ハーネスからは
   *   直接呼べる)、LEAF_DD は既定OFFなので出荷挙動には現れず、この適用漏れは v197 以来
   *   誰にも見えていなかった(Phase0 診断 §2.4)。実測: LEAF_DD=1 のコストは PACKED_DD の有無で
   *   ほぼ不変(×12.83 / ×12.0相当)=Packed の恩恵をまったく受けていなかった。
   * 方式: 次の恒等式で単一値を再構成する。
   *   ddSolve(st, seat) == extremum_{a in ddActions(st)} ddRootValues(st, seat, evalFn, acts, cap-1)[a]
   *   extremum は team(st.actor)===team(seat) なら max、そうでなければ min。これは下の ddSearch の
   *   maximizing 判定 (team(st.actor) === povTeam) と同一である。
   *   Phase0 実測で G/G_B とも 210/210 局面で値が一致し、LEAF_DD=1 下の着手列も完全一致した。
   * 予算(budget)の対応 — cap-1 を渡す理由:
   *   legacy ddSolve は根でも ddSearch に入り budget を1消費するが、ddRootValues は根で ddApply
   *   してから子で探索に入るため根の分を消費しない(Phase0 実測: 消費ノード差は G/G_B とも常に +1)。
   *   子部分木の総invoke数を S、legacy の予算を N とすると
   *     legacy 成功 <=> 1+S <= N-1 <=> S <= N-2 / packed(予算 M) 成功 <=> S <= M-1
   *   なので M = N-1 とすれば成功/null の境界も消費ノード数も厳密に一致する。
   *   cap<=1 のときは cap-1 が 0 になり ddRootValues 側の `nodeCap || 300000` で既定値へ化けるため、
   *   legacy へ委譲する(legacy は cap<=1 では根の --budget.n<=0 で必ず null を返す)。
   * PACKED_DD !== 1 のときは本経路も legacy へ委譲する(0=legacy切り戻し / 2=シャドー比較の両方)。
   *   「PACKED_DD が packed 単独モードでないならDD探索は legacy に揃える」という既存の切り戻し
   *   規約を壊さないため。診断カウンタ fbPkddOff は 0 のときだけでなく 2 のときも計上する
   *   (名前は fbPkddOff のままだが意味は「PACKED_DD が 1 ではない」である)。
   * PACKED_SOLVE: 0=legacy(既定・完全NULL等価) / 1=packed / 2=シャドー比較(値を突き合わせ、返すのはlegacy)。
   * 切り戻し: setPackedSolve(0) または起動時 #pksolve=0。既定0なので出荷挙動は v204 と完全同一
   *   (出荷既定は LEAF_DD=0 であり ddSolve は1度も呼ばれない。Phase0 実測で呼出0回を確認済み)。
   */
  let PACKED_SOLVE = 0;
  const PACKED_SOLVE_DIAG = {calls: 0, packed: 0, fbPkddOff: 0, fbTinyCap: 0, fbNoActs: 0,
                             fbErr: 0, fbUndef: 0, budgetNull: 0, shadow: 0, mismatch: 0};
  function setPackedSolve(n) { PACKED_SOLVE = n | 0; return PACKED_SOLVE; }
  function packedSolveDiag() { return Object.assign({mode: PACKED_SOLVE}, PACKED_SOLVE_DIAG); }
  function ddSolve(st, seat, evalFn, nodeCap) {
    if (PACKED_SOLVE === 0) return ddSolveLegacy(st, seat, evalFn, nodeCap);
    PACKED_SOLVE_DIAG.calls++;
    if (PACKED_DD !== 1) { PACKED_SOLVE_DIAG.fbPkddOff++; return ddSolveLegacy(st, seat, evalFn, nodeCap); }
    const cap = nodeCap || 300000;
    if (cap <= 1) { PACKED_SOLVE_DIAG.fbTinyCap++; return ddSolveLegacy(st, seat, evalFn, nodeCap); }
    const acts = ddActions(st);
    if (!acts || acts.length === 0) { PACKED_SOLVE_DIAG.fbNoActs++; return ddSolveLegacy(st, seat, evalFn, nodeCap); }
    let rv, threw = false;
    // ddClone は legacy ddSolve と同じ「呼び出し元の st を汚さない」契約を保つための防御。
    // ddRootValues 経路は apply/undo で必ず復元するが、契約を経路によって変えない。
    try { rv = ddRootValues(ddClone(st), seat, evalFn, acts, cap - 1); }
    catch (e) { threw = true; }
    if (threw) { PACKED_SOLVE_DIAG.fbErr++; return ddSolveLegacy(st, seat, evalFn, nodeCap); }
    if (rv === undefined) { PACKED_SOLVE_DIAG.fbUndef++; return ddSolveLegacy(st, seat, evalFn, nodeCap); }
    let v = null;
    if (rv === null) PACKED_SOLVE_DIAG.budgetNull++;
    else {
      const maximizing = team(st.actor) === team(seat);
      v = maximizing ? -Infinity : Infinity;
      for (const x of rv.values()) { if (maximizing ? x > v : x < v) v = x; }
    }
    if (PACKED_SOLVE === 1) { PACKED_SOLVE_DIAG.packed++; return v; }
    // PACKED_SOLVE===2: シャドー比較。値を突き合わせ、呼び出し元へ返すのは常に legacy 値。
    const legacy = ddSolveLegacy(st, seat, evalFn, nodeCap);
    PACKED_SOLVE_DIAG.shadow++;
    if (!Object.is(legacy, v)) PACKED_SOLVE_DIAG.mismatch++;
    return legacy;
  }
  function ddSolveLegacy(st, seat, evalFn, nodeCap) {
    // 枝刈りなし+メモ化 (全ノード値が真値=置換表が常に安全。αβのfail-soft境界値問題を回避)
    const budget = {n: nodeCap || 300000};
    const v = ddSearch(ddClone(st), team(seat), evalFn,
                       -Infinity, Infinity, new Map(), budget, false);
    return v;
  }
  // 検証用: 枝刈り・メモなしの素朴全探索
  function ddSolveNaive(st, seat, evalFn, nodeCap) {
    const budget = {n: nodeCap || 2000000};
    return ddSearch(ddClone(st), team(seat), evalFn,
                    -Infinity, Infinity, {get: () => undefined, set: () => {}}, budget, false);
  }

  // ===== マッチエクイティ: W(自得点, 敵得点, 自チーム親か) = マッチ勝率 =====
  // モデル: 先取150 / 勝者が次局の親 / 親チーム勝率0.59 (1500局実測) /
  //         上がり点の経験分布 (1500局: 同駒2倍13.3%込み)
  const MEQ_TARGET = 150;
  const MEQ_PWIN = 0.59;
  const MEQ_PTS = (() => {
    const raw = [[10, .128], [20, .2745], [30, .278], [40, .173], [50, .0711],
                 [60, .0427], [80, .0206], [100, .0109]];
    const s = raw.reduce((a, [, p]) => a + p, 0);
    return raw.map(([v, p]) => [v, p / s]);   // 正規化 (丸めの質量漏れ解消)
  })();
  const meqMemo = new Map();
  function matchEquity(a, b, pm, tgt) { const T = (tgt === 100 || tgt === 300) ? tgt : MEQ_TARGET;   /* v222.0 MEQ: 先取点（100・300）を受け取る。ほかの値・省略は今までどおり 150 */
    if (!Number.isFinite(a) || !Number.isFinite(b)) return 0.5;   // 異常入力ガード（NaN点等での無限再帰を防止）
    if (a >= T) return 1;
    if (b >= T) return 0;
    const key = ((T * 1024 + a) * 1024 + b) * 2 + (pm ? 1 : 0);   /* 先取点を鍵に入れる（先取点の違う値を取り違えない） */
    let v = meqMemo.get(key);
    if (v !== undefined) return v;
    const pw = pm ? MEQ_PWIN : 1 - MEQ_PWIN;
    let winSide = 0, loseSide = 0;
    for (const [pts, p] of MEQ_PTS) {
      winSide += p * matchEquity(a + pts, b, true, T);
      loseSide += p * matchEquity(a, b + pts, false, T);
    }
    v = pw * winSide + (1 - pw) * loseSide;
    meqMemo.set(key, v);
    return v;
  }
  // 終局の統一評価 (点数空間 or マッチエクイティ空間、流局対応)
  function makeEvalFn(st, seat, o) {
    const PB = (o && o.parentBonus) || 0;
    if (o && o.matchEq) {
      return res => {
        if (res.draw) {
          const ms = st.matchScores || {NS: 0, EW: 0};
          const myT = team(seat), opT = myT === "NS" ? "EW" : "NS";
          const pm = res.nextParent ? team(res.nextParent) === myT : true;
          return (matchEquity(ms[myT] || 0, ms[opT] || 0, pm, st.matchTarget) - 0.5) * 2;
        }
        return meqEval(st, seat, res);
      };
    }
    return res => res.draw ? 0
      : (team(res.winner) === team(seat) ? 1 : -1) * (res.pts + PB) / 100;
  }
  // ロールアウト終局のマッチエクイティ評価 (o.matchEq時)
  function meqEval(st, seat, res) {
    const ms = st.matchScores || {NS: 0, EW: 0};
    const myT = team(seat), opT = myT === "NS" ? "EW" : "NS";
    const a = ms[myT] || 0, b = ms[opT] || 0;
    const pts = Number.isFinite(res.pts) ? res.pts : 0;          // 終局点の非有限ガード
    const myWin = team(res.winner) === myT;
    const W = myWin ? matchEquity(a + pts, b, true, st.matchTarget)
                    : matchEquity(a, b + pts, false, st.matchTarget);
    return (W - 0.5) * 2;          // [-1, 1] に整形 (UCBのスケール整合)
  }
  // 伏せMC: 各伏せ候補をDD厳密解/ロールアウト(CRN対評価)で比較。L0/L1の伏せ定石代替。
  function buryMC(st, view, o) {
    const seat = view.seat;
    let cands = [...new Set(view.hand)];
    if (o && o.buryExclude) { const f = cands.filter(k => k !== o.buryExclude); if (f.length) cands = f; }
    if (cands.length === 1) return {koma: cands[0], why: "唯一の伏せ候補", src: "mc"};
    const evalFn = makeEvalFn(st, seat, o);
    const total = SEATS.reduce((a, s2) => a + st.hands[s2].length, 0);
    const wc = (o && o.wSample) ? makePassEvCache(view, (SAMPLER_UNIFY & 2) !== 0) : null;
    const rngB = RNG_MK((0xB0B1 ^ (view.hist.length * 977 + SEATS.indexOf(seat))) >>> 0, "buryMC");
    const sampleB = () => wc
      ? sampleWorldW(view, rngB, wc, o.wLambda || 0.2, o.wTries || 6)
      : sampleWorld(view, rngB);
    const acts = cands.map(k => ({type: "bury", koma: k}));
    const acc = new Map(cands.map(k => [k, 0]));
    let n = 0;
    const dets = (o && o.ddDets) || 12;
    // build v199(PackedWorld Phase3C): 同一決定内でstは不変なのでpwCtxはループ前に1回巻き上げる。
    const pwCtx = (PACKED_WORLD && PACKED_DD === 1 && !DETERMINIZATION_V2) ? PKDD.packRootCtx(st, seat) : undefined;
    for (let d = 0; d < dets; d++) {
      const sampled = sampleB();
      if (o && o.dd && total <= (o.ddLimit || 16)) {
        const rv = ddRootValuesWorld(st, seat, sampled, evalFn, acts, o.ddNodeCap || 400000, pwCtx);
        if (rv) {
          for (const k of cands) acc.set(k, acc.get(k) + rv.get(k));
          n++;
          if (DIAG) DIAG.buryDD = (DIAG.buryDD || 0) + 1;
          continue;
        }
      }
      for (const k of cands) {
        const sim2 = cloneStateForRollout(st, seat, sampled);
        const res = rollout(sim2, seat, {type: "bury", koma: k}, {noMC: true, solver: false}, evalFn);
        if (typeof res === "number") acc.set(k, acc.get(k) + res);
        else if (res && res.winner != null) acc.set(k, acc.get(k) + evalFn(res));
      }
      n++;
      if (DIAG) DIAG.buryRoll = (DIAG.buryRoll || 0) + 1;
    }
    if (!n) return null;
    let pick = null, pv = -Infinity;
    for (const k of cands) {
      const v = acc.get(k) / n;
      if (v > pv) { pv = v; pick = k; }
    }
    return pick !== null
      ? {koma: pick, why: `伏せMC — ${n}決定化の比較で${pick}`, src: "mc"} : null;
  }
  // build v161(ATK_DD_ADAPT・計画書_提案N_攻めdd経路へのDD_ADAPT横展開_fugu.md、診断レポート_
  // ATK_DD_ADAPT_Phase0_Sonnet5.md): 受けDD_ADAPT(build v154・+5.687点/局)の同型機構を攻めdd経路
  // (attackMC)へ横展開。Phase0実測: 発火率は受け側と有意差なし(2.31% vs 2.39%)、適応延長で
  // REF一致率が全体+6.9pt・接戦局面+17.0pt改善、NPS増は+1.7〜4.5%(ゲート15%以内)。
  // 既定OFF(ATK_DD_ADAPT=0)では下記perAdaptブロックに一切入らず、既存ddループ(無改変)と
  // 完全NULL等価。
  // build v161 mixed-engine A/B(ペア化9,000対=18,000局): 勝率57.35%(95%CI[50.71%,63.98%])で
  // 事前登録基準(CI下限>50%)を満たしたため既定ON。
  let ATK_DD_ADAPT = 1, ATK_DD_ADAPT_MAX = 48, ATK_DD_ADAPT_BLOCK = 8, ATK_DD_ADAPT_Z = 1.96;
  // build v218(G2c-soft・整合重み): 攻めの DD-PIMC(attackMC の dd 分岐。総手駒 ≤ 16・手駒 ≤ 4)で、候補世界ごとに「他 3 席の履歴上の
  //   全決定を規則のみ(opts.noMC: MC/DD/refine なし)で再生したときの観測との不一致数 k」を数え、その世界の DD 値に
  //   Π_席 (1 − ATK_CONS_TRUST[席]·(1 − λ))^{k_席} の重みを掛けて信念平均を取る(λ = ATK_CONS_LAMBDA = 0.2 — v219。v218 の 0.5 は判定帯 SH で条件 3 未達、0.2 は事前登録帯 SH2 で通過。AI 席は trust 未設定 = 1.0 で λ^k、
  //   対人席は app が表整合性の事後(n ≥ 12 のとき tblTrustVal、それまで 0 = 数えない)を setAtkConsTrust で供給する — dcyT と同じ形の減衰)。
  //   適応的追加標本(ATK_DD_ADAPT)の停止規則と世界列は無重みのまま(v216 と同じ世界列)。重みは最終の平均にだけ掛け、
  //   実効標本数 ESS = (Σw)²/Σw² が ATK_CONS_MIN_ESS 未満の決定は無重み(v216 の平均)に退避する。ATK_CONS_W = 0 で v216 と着手列が 1 手も変わらない
  //   (acc は無重みのまま積み、重み付き累積 accW は別)。根拠: 診断 D27/D27b(MEMO_D27_noMC整合重み_rev2)。再生は 0.74 ms/世界。
  //   候補世界の goshiHolders は復元した初期手から再導出する(計器と同一)。復元不能(shape)・desync の世界は重み 1(計数のみ)。
  let ATK_CONS_W = 1;
  const ATK_CONS_LAMBDA = 0.2, ATK_CONS_MIN_ESS = 4;
  let ATK_CONS_TRUST = {};
  const ATK_CONS_DIAG = {worlds: 0, kSum: 0, shape: 0, desync: 0, wMin: 1, decisions: 0, lowEss: 0, goshiDiff: 0, totalMax: 0};
  function setAtkConsW(n) { ATK_CONS_W = n ? 1 : 0; }  let ATK_CW_FLAT = 0; const ATK_CW_DIAG = {decisions: 0, kSum: 0, worlds: 0, common: 0, missing: 0, nullRet: 0, evals: 0}; function setAtkCwFlat(n) { ATK_CW_FLAT = n ? 1 : 0; } function atkCwDiag(reset) { const out = Object.assign({on: ATK_CW_FLAT}, ATK_CW_DIAG); if (reset) for (const k of Object.keys(ATK_CW_DIAG)) ATK_CW_DIAG[k] = 0; return out; }  let GOSHI_MODEL = 0, GOSHI_MODEL_FN = null; const GOSHI_W = [-0.07470934241379948,-0.0012828896801237877,0.10211400805193302,0.007662559864002265,0.005599675039546094,0.012859541054461503,-0.005930722845808219,-0.00041483316922991294,0.032467331973048165,0.00748077952182466,0.015121254992029091,-0.009160212530730238,-0.012550916106279383,0.02523087008116572,0.02781541537224992,0.02223161737767097,0.004282780707700253,-0.02820803749961146,-4.85722573273506e-17,0.012562179999205801,0.015381317698338256,-0.005970972553848444,0.011564215666048322,-0.0074149648517341515,-0.07647594380516959,-0.036317058827289986,-0.05596189497366332,0.05620733507766641,0.1386693384864662,0.01870714879688376,0.0027419344708403542,-0.005011837067506991,0.009684529757792552,-0.026786577428085327,-0.005123083708745493,0.058031437094841105,-0.0030343981538398443,-0.009577638736330014,-0.0030321703593476565,-0.0034562761659281188,-0.013202432676288855,-0.002935457274325607,-0.007844937901841752,0.000616243319688542,-0.007256975341347189,-0.007402471033847259,0.012896328547463337,0.014827383750371173,-0.0005691567814350134,0.007871868659971124,0.00876406506004002,0.009200072676076008,0.026121775958010074]; const GOSHI_GAIN = {"0,0":[0.5546875,0.5898438,0.625,0.6601562,0.6953125,0.7304688,0.8007812,0.8632812,0.4453125,0.4101562,0.375,0.3398438,0.3046875,0.2695312,0.1992188,0.1367188],"0,10":[0.5195312,0.5546875,0.5898438,0.6289062,0.6640625,0.703125,0.7773438,0.84375,0.4101562,0.375,0.3398438,0.3046875,0.2695312,0.234375,0.1679688,0.1054688],"0,20":[0.4863281,0.5234375,0.5585938,0.59375,0.6328125,0.671875,0.75,0.8203125,0.375,0.3398438,0.3046875,0.2695312,0.234375,0.1992188,0.1367188,0.078125],"0,30":[0.4511719,0.4863281,0.5234375,0.5625,0.5976562,0.6367188,0.71875,0.796875,0.3398438,0.3046875,0.2695312,0.234375,0.1992188,0.1679688,0.1054688,0.0546875],"0,40":[0.4160156,0.4511719,0.4863281,0.5234375,0.5625,0.6054688,0.6875,0.7734375,0.3046875,0.2695312,0.234375,0.1992188,0.1679688,0.1367188,0.078125,0.0507812],"0,50":[0.3789062,0.4121094,0.4492188,0.4863281,0.5273438,0.5664062,0.65625,0.7421875,0.2695312,0.234375,0.1992188,0.1679688,0.1367188,0.1054688,0.0546875,0],"0,60":[0.3417969,0.375,0.4101562,0.4472656,0.4863281,0.5273438,0.6171875,0.7109375,0.234375,0.1992188,0.1679688,0.1367188,0.1054688,0.078125,0.0507812,0],"0,70":[0.3027344,0.3339844,0.3671875,0.4042969,0.4433594,0.484375,0.5742188,0.671875,0.1992188,0.1679688,0.1367188,0.1054688,0.078125,0.0546875,0,0],"0,80":[0.2636719,0.2929688,0.3261719,0.3613281,0.3984375,0.4394531,0.53125,0.6328125,0.1679688,0.1367188,0.1054688,0.078125,0.0546875,0.0507812,0,0],"0,90":[0.2275391,0.2539062,0.2851562,0.3183594,0.3554688,0.3945312,0.4863281,0.5898438,0.1367188,0.1054688,0.078125,0.0546875,0.0507812,0,0,0],"0,100":[0.1914062,0.2167969,0.2451172,0.2753906,0.3105469,0.3476562,0.4375,0.5390625,0.1054688,0.078125,0.0546875,0.0507812,0,0,0,0],"0,110":[0.1523438,0.1738281,0.1982422,0.2255859,0.2578125,0.2910156,0.3769531,0.4785156,0.078125,0.0546875,0.0507812,0,0,0,0,0],"0,120":[0.1142578,0.1318359,0.1533203,0.1757812,0.203125,0.234375,0.3125,0.4121094,0.0546875,0.0507812,0,0,0,0,0,0],"0,130":[0.0878906,0.1030273,0.1210938,0.1416016,0.1660156,0.1943359,0.2675781,0.3632812,0.0507812,0,0,0,0,0,0,0],"0,140":[0.0800781,0.0942383,0.1113281,0.1308594,0.1542969,0.1816406,0.2539062,0.3496094,0,0,0,0,0,0,0,0],"10,0":[0.5898438,0.625,0.6601562,0.6953125,0.7304688,0.765625,0.8320312,0.8945312,0.4804688,0.4453125,0.4101562,0.3710938,0.3359375,0.296875,0.2226562,0.15625],"10,10":[0.5546875,0.5898438,0.6289062,0.6640625,0.703125,0.7382812,0.8085938,0.8789062,0.4453125,0.4101562,0.3710938,0.3359375,0.296875,0.2617188,0.1914062,0.1210938],"10,20":[0.5234375,0.5585938,0.59375,0.6328125,0.671875,0.7109375,0.7851562,0.859375,0.4101562,0.3710938,0.3359375,0.296875,0.2617188,0.2226562,0.15625,0.0898438],"10,30":[0.4863281,0.5234375,0.5625,0.5976562,0.6367188,0.6796875,0.7578125,0.8398438,0.3710938,0.3359375,0.296875,0.2617188,0.2226562,0.1914062,0.1210938,0.0664062],"10,40":[0.4511719,0.4863281,0.5234375,0.5625,0.6054688,0.6484375,0.7304688,0.8164062,0.3359375,0.296875,0.2617188,0.2226562,0.1914062,0.15625,0.0898438,0.0585938],"10,50":[0.4121094,0.4492188,0.4863281,0.5273438,0.5664062,0.609375,0.6992188,0.7929688,0.296875,0.2617188,0.2226562,0.1914062,0.15625,0.1210938,0.0664062,0],"10,60":[0.375,0.4101562,0.4472656,0.4863281,0.5273438,0.5742188,0.6640625,0.765625,0.2617188,0.2226562,0.1914062,0.15625,0.1210938,0.0898438,0.0585938,0],"10,70":[0.3339844,0.3671875,0.4042969,0.4433594,0.484375,0.53125,0.6210938,0.7304688,0.2226562,0.1914062,0.15625,0.1210938,0.0898438,0.0664062,0,0],"10,80":[0.2929688,0.3261719,0.3613281,0.3984375,0.4394531,0.484375,0.578125,0.6953125,0.1914062,0.15625,0.1210938,0.0898438,0.0664062,0.0585938,0,0],"10,90":[0.2539062,0.2851562,0.3183594,0.3554688,0.3945312,0.4394531,0.5351562,0.6523438,0.15625,0.1210938,0.0898438,0.0664062,0.0585938,0,0,0],"10,100":[0.2167969,0.2451172,0.2753906,0.3105469,0.3476562,0.390625,0.484375,0.609375,0.1210938,0.0898438,0.0664062,0.0585938,0,0,0,0],"10,110":[0.1738281,0.1982422,0.2255859,0.2578125,0.2910156,0.3320312,0.4199219,0.546875,0.0898438,0.0664062,0.0585938,0,0,0,0,0],"10,120":[0.1318359,0.1533203,0.1757812,0.203125,0.234375,0.2714844,0.3535156,0.484375,0.0664062,0.0585938,0,0,0,0,0,0],"10,130":[0.1030273,0.1210938,0.1416016,0.1660156,0.1943359,0.2294922,0.3066406,0.4375,0.0585938,0,0,0,0,0,0,0],"10,140":[0.0942383,0.1113281,0.1308594,0.1542969,0.1816406,0.2158203,0.2929688,0.421875,0,0,0,0,0,0,0,0],"20,0":[0.625,0.6601562,0.6953125,0.7304688,0.765625,0.8007812,0.8632812,0.921875,0.5136719,0.4765625,0.4414062,0.40625,0.3671875,0.328125,0.25,0.1796875],"20,10":[0.5898438,0.6289062,0.6640625,0.703125,0.7382812,0.7773438,0.84375,0.9101562,0.4765625,0.4414062,0.40625,0.3671875,0.328125,0.2890625,0.2148438,0.140625],"20,20":[0.5585938,0.59375,0.6328125,0.671875,0.7109375,0.75,0.8203125,0.8984375,0.4414062,0.40625,0.3671875,0.328125,0.2890625,0.25,0.1796875,0.1015625],"20,30":[0.5234375,0.5625,0.5976562,0.6367188,0.6796875,0.71875,0.796875,0.8828125,0.40625,0.3671875,0.328125,0.2890625,0.25,0.2148438,0.140625,0.078125],"20,40":[0.4863281,0.5234375,0.5625,0.6054688,0.6484375,0.6875,0.7734375,0.8632812,0.3671875,0.328125,0.2890625,0.25,0.2148438,0.1796875,0.1015625,0.0703125],"20,50":[0.4492188,0.4863281,0.5273438,0.5664062,0.609375,0.65625,0.7421875,0.84375,0.328125,0.2890625,0.25,0.2148438,0.1796875,0.140625,0.078125,0],"20,60":[0.4101562,0.4472656,0.4863281,0.5273438,0.5742188,0.6171875,0.7109375,0.8203125,0.2890625,0.25,0.2148438,0.1796875,0.140625,0.1015625,0.0703125,0],"20,70":[0.3671875,0.4042969,0.4433594,0.484375,0.53125,0.5742188,0.671875,0.7890625,0.25,0.2148438,0.1796875,0.140625,0.1015625,0.078125,0,0],"20,80":[0.3261719,0.3613281,0.3984375,0.4394531,0.484375,0.53125,0.6328125,0.7578125,0.2148438,0.1796875,0.140625,0.1015625,0.078125,0.0703125,0,0],"20,90":[0.2851562,0.3183594,0.3554688,0.3945312,0.4394531,0.4863281,0.5898438,0.7226562,0.1796875,0.140625,0.1015625,0.078125,0.0703125,0,0,0],"20,100":[0.2451172,0.2753906,0.3105469,0.3476562,0.390625,0.4375,0.5390625,0.6796875,0.140625,0.1015625,0.078125,0.0703125,0,0,0,0],"20,110":[0.1982422,0.2255859,0.2578125,0.2910156,0.3320312,0.3769531,0.4785156,0.625,0.1015625,0.078125,0.0703125,0,0,0,0,0],"20,120":[0.1533203,0.1757812,0.203125,0.234375,0.2714844,0.3125,0.4121094,0.5625,0.078125,0.0703125,0,0,0,0,0,0],"20,130":[0.1210938,0.1416016,0.1660156,0.1943359,0.2294922,0.2675781,0.3632812,0.515625,0.0703125,0,0,0,0,0,0,0],"20,140":[0.1113281,0.1308594,0.1542969,0.1816406,0.2158203,0.2539062,0.3496094,0.5039062,0,0,0,0,0,0,0,0],"30,0":[0.6601562,0.6953125,0.7304688,0.765625,0.8007812,0.8320312,0.8945312,0.9453125,0.5488281,0.5136719,0.4765625,0.4375,0.4023438,0.3632812,0.28125,0.203125],"30,10":[0.6289062,0.6640625,0.703125,0.7382812,0.7773438,0.8085938,0.8789062,0.9335938,0.5136719,0.4765625,0.4375,0.4023438,0.3632812,0.3203125,0.2421875,0.1601562],"30,20":[0.59375,0.6328125,0.671875,0.7109375,0.75,0.7851562,0.859375,0.921875,0.4765625,0.4375,0.4023438,0.3632812,0.3203125,0.28125,0.203125,0.1171875],"30,30":[0.5625,0.5976562,0.6367188,0.6796875,0.71875,0.7578125,0.8398438,0.9101562,0.4375,0.4023438,0.3632812,0.3203125,0.28125,0.2421875,0.1601562,0.0898438],"30,40":[0.5234375,0.5625,0.6054688,0.6484375,0.6875,0.7304688,0.8164062,0.8945312,0.4023438,0.3632812,0.3203125,0.28125,0.2421875,0.203125,0.1171875,0.0820312],"30,50":[0.4863281,0.5273438,0.5664062,0.609375,0.65625,0.6992188,0.7929688,0.875,0.3632812,0.3203125,0.28125,0.2421875,0.203125,0.1601562,0.0898438,0],"30,60":[0.4472656,0.4863281,0.5273438,0.5742188,0.6171875,0.6640625,0.765625,0.8554688,0.3203125,0.28125,0.2421875,0.203125,0.1601562,0.1171875,0.0820312,0],"30,70":[0.4042969,0.4433594,0.484375,0.53125,0.5742188,0.6210938,0.7304688,0.828125,0.28125,0.2421875,0.203125,0.1601562,0.1171875,0.0898438,0,0],"30,80":[0.3613281,0.3984375,0.4394531,0.484375,0.53125,0.578125,0.6953125,0.8007812,0.2421875,0.203125,0.1601562,0.1171875,0.0898438,0.0820312,0,0],"30,90":[0.3183594,0.3554688,0.3945312,0.4394531,0.4863281,0.5351562,0.6523438,0.7695312,0.203125,0.1601562,0.1171875,0.0898438,0.0820312,0,0,0],"30,100":[0.2753906,0.3105469,0.3476562,0.390625,0.4375,0.484375,0.609375,0.7304688,0.1601562,0.1171875,0.0898438,0.0820312,0,0,0,0],"30,110":[0.2255859,0.2578125,0.2910156,0.3320312,0.3769531,0.4199219,0.546875,0.6757812,0.1171875,0.0898438,0.0820312,0,0,0,0,0],"30,120":[0.1757812,0.203125,0.234375,0.2714844,0.3125,0.3535156,0.484375,0.6132812,0.0898438,0.0820312,0,0,0,0,0,0],"30,130":[0.1416016,0.1660156,0.1943359,0.2294922,0.2675781,0.3066406,0.4375,0.5703125,0.0820312,0,0,0,0,0,0,0],"30,140":[0.1308594,0.1542969,0.1816406,0.2158203,0.2539062,0.2929688,0.421875,0.5585938,0,0,0,0,0,0,0,0],"40,0":[0.6953125,0.7304688,0.765625,0.8007812,0.8320312,0.8632812,0.921875,0.9492188,0.5839844,0.5488281,0.5136719,0.4765625,0.4375,0.3945312,0.3125,0.2265625],"40,10":[0.6640625,0.703125,0.7382812,0.7773438,0.8085938,0.84375,0.9101562,0.9414062,0.5488281,0.5136719,0.4765625,0.4375,0.3945312,0.3515625,0.2695312,0.1835938],"40,20":[0.6328125,0.671875,0.7109375,0.75,0.7851562,0.8203125,0.8984375,0.9296875,0.5136719,0.4765625,0.4375,0.3945312,0.3515625,0.3125,0.2265625,0.1367188],"40,30":[0.5976562,0.6367188,0.6796875,0.71875,0.7578125,0.796875,0.8828125,0.9179688,0.4765625,0.4375,0.3945312,0.3515625,0.3125,0.2695312,0.1835938,0.1054688],"40,40":[0.5625,0.6054688,0.6484375,0.6875,0.7304688,0.7734375,0.8632812,0.90625,0.4375,0.3945312,0.3515625,0.3125,0.2695312,0.2265625,0.1367188,0.09375],"40,50":[0.5273438,0.5664062,0.609375,0.65625,0.6992188,0.7421875,0.84375,0.8867188,0.3945312,0.3515625,0.3125,0.2695312,0.2265625,0.1835938,0.1054688,0],"40,60":[0.4863281,0.5273438,0.5742188,0.6171875,0.6640625,0.7109375,0.8203125,0.8671875,0.3515625,0.3125,0.2695312,0.2265625,0.1835938,0.1367188,0.09375,0],"40,70":[0.4433594,0.484375,0.53125,0.5742188,0.6210938,0.671875,0.7890625,0.84375,0.3125,0.2695312,0.2265625,0.1835938,0.1367188,0.1054688,0,0],"40,80":[0.3984375,0.4394531,0.484375,0.53125,0.578125,0.6328125,0.7578125,0.8164062,0.2695312,0.2265625,0.1835938,0.1367188,0.1054688,0.09375,0,0],"40,90":[0.3554688,0.3945312,0.4394531,0.4863281,0.5351562,0.5898438,0.7226562,0.7851562,0.2265625,0.1835938,0.1367188,0.1054688,0.09375,0,0,0],"40,100":[0.3105469,0.3476562,0.390625,0.4375,0.484375,0.5390625,0.6796875,0.7460938,0.1835938,0.1367188,0.1054688,0.09375,0,0,0,0],"40,110":[0.2578125,0.2910156,0.3320312,0.3769531,0.4199219,0.4785156,0.625,0.6914062,0.1367188,0.1054688,0.09375,0,0,0,0,0],"40,120":[0.203125,0.234375,0.2714844,0.3125,0.3535156,0.4121094,0.5625,0.6328125,0.1054688,0.09375,0,0,0,0,0,0],"40,130":[0.1660156,0.1943359,0.2294922,0.2675781,0.3066406,0.3632812,0.515625,0.5898438,0.09375,0,0,0,0,0,0,0],"40,140":[0.1542969,0.1816406,0.2158203,0.2539062,0.2929688,0.3496094,0.5039062,0.578125,0,0,0,0,0,0,0,0],"50,0":[0.7304688,0.765625,0.8007812,0.8320312,0.8632812,0.8945312,0.9453125,1,0.6210938,0.5878906,0.5507812,0.5136719,0.4726562,0.4335938,0.34375,0.2578125],"50,10":[0.703125,0.7382812,0.7773438,0.8085938,0.84375,0.8789062,0.9335938,1,0.5878906,0.5507812,0.5136719,0.4726562,0.4335938,0.390625,0.3007812,0.2070312],"50,20":[0.671875,0.7109375,0.75,0.7851562,0.8203125,0.859375,0.921875,1,0.5507812,0.5136719,0.4726562,0.4335938,0.390625,0.34375,0.2578125,0.15625],"50,30":[0.6367188,0.6796875,0.71875,0.7578125,0.796875,0.8398438,0.9101562,1,0.5136719,0.4726562,0.4335938,0.390625,0.34375,0.3007812,0.2070312,0.125],"50,40":[0.6054688,0.6484375,0.6875,0.7304688,0.7734375,0.8164062,0.8945312,1,0.4726562,0.4335938,0.390625,0.34375,0.3007812,0.2578125,0.15625,0.1132812],"50,50":[0.5664062,0.609375,0.65625,0.6992188,0.7421875,0.7929688,0.875,1,0.4335938,0.390625,0.34375,0.3007812,0.2578125,0.2070312,0.125,0],"50,60":[0.5273438,0.5742188,0.6171875,0.6640625,0.7109375,0.765625,0.8554688,1,0.390625,0.34375,0.3007812,0.2578125,0.2070312,0.15625,0.1132812,0],"50,70":[0.484375,0.53125,0.5742188,0.6210938,0.671875,0.7304688,0.828125,1,0.34375,0.3007812,0.2578125,0.2070312,0.15625,0.125,0,0],"50,80":[0.4394531,0.484375,0.53125,0.578125,0.6328125,0.6953125,0.8007812,1,0.3007812,0.2578125,0.2070312,0.15625,0.125,0.1132812,0,0],"50,90":[0.3945312,0.4394531,0.4863281,0.5351562,0.5898438,0.6523438,0.7695312,1,0.2578125,0.2070312,0.15625,0.125,0.1132812,0,0,0],"50,100":[0.3476562,0.390625,0.4375,0.484375,0.5390625,0.609375,0.7304688,1,0.2070312,0.15625,0.125,0.1132812,0,0,0,0],"50,110":[0.2910156,0.3320312,0.3769531,0.4199219,0.4785156,0.546875,0.6757812,1,0.15625,0.125,0.1132812,0,0,0,0,0],"50,120":[0.234375,0.2714844,0.3125,0.3535156,0.4121094,0.484375,0.6132812,1,0.125,0.1132812,0,0,0,0,0,0],"50,130":[0.1943359,0.2294922,0.2675781,0.3066406,0.3632812,0.4375,0.5703125,1,0.1132812,0,0,0,0,0,0,0],"50,140":[0.1816406,0.2158203,0.2539062,0.2929688,0.3496094,0.421875,0.5585938,1,0,0,0,0,0,0,0,0],"60,0":[0.765625,0.8007812,0.8320312,0.8632812,0.8945312,0.921875,0.9492188,1,0.6582031,0.625,0.5898438,0.5527344,0.5136719,0.4726562,0.3828125,0.2890625],"60,10":[0.7382812,0.7773438,0.8085938,0.84375,0.8789062,0.9101562,0.9414062,1,0.625,0.5898438,0.5527344,0.5136719,0.4726562,0.4257812,0.3359375,0.234375],"60,20":[0.7109375,0.75,0.7851562,0.8203125,0.859375,0.8984375,0.9296875,1,0.5898438,0.5527344,0.5136719,0.4726562,0.4257812,0.3828125,0.2890625,0.1796875],"60,30":[0.6796875,0.71875,0.7578125,0.796875,0.8398438,0.8828125,0.9179688,1,0.5527344,0.5136719,0.4726562,0.4257812,0.3828125,0.3359375,0.234375,0.1445312],"60,40":[0.6484375,0.6875,0.7304688,0.7734375,0.8164062,0.8632812,0.90625,1,0.5136719,0.4726562,0.4257812,0.3828125,0.3359375,0.2890625,0.1796875,0.1328125],"60,50":[0.609375,0.65625,0.6992188,0.7421875,0.7929688,0.84375,0.8867188,1,0.4726562,0.4257812,0.3828125,0.3359375,0.2890625,0.234375,0.1445312,0],"60,60":[0.5742188,0.6171875,0.6640625,0.7109375,0.765625,0.8203125,0.8671875,1,0.4257812,0.3828125,0.3359375,0.2890625,0.234375,0.1796875,0.1328125,0],"60,70":[0.53125,0.5742188,0.6210938,0.671875,0.7304688,0.7890625,0.84375,1,0.3828125,0.3359375,0.2890625,0.234375,0.1796875,0.1445312,0,0],"60,80":[0.484375,0.53125,0.578125,0.6328125,0.6953125,0.7578125,0.8164062,1,0.3359375,0.2890625,0.234375,0.1796875,0.1445312,0.1328125,0,0],"60,90":[0.4394531,0.4863281,0.5351562,0.5898438,0.6523438,0.7226562,0.7851562,1,0.2890625,0.234375,0.1796875,0.1445312,0.1328125,0,0,0],"60,100":[0.390625,0.4375,0.484375,0.5390625,0.609375,0.6796875,0.7460938,1,0.234375,0.1796875,0.1445312,0.1328125,0,0,0,0],"60,110":[0.3320312,0.3769531,0.4199219,0.4785156,0.546875,0.625,0.6914062,1,0.1796875,0.1445312,0.1328125,0,0,0,0,0],"60,120":[0.2714844,0.3125,0.3535156,0.4121094,0.484375,0.5625,0.6328125,1,0.1445312,0.1328125,0,0,0,0,0,0],"60,130":[0.2294922,0.2675781,0.3066406,0.3632812,0.4375,0.515625,0.5898438,1,0.1328125,0,0,0,0,0,0,0],"60,140":[0.2158203,0.2539062,0.2929688,0.3496094,0.421875,0.5039062,0.578125,1,0,0,0,0,0,0,0,0],"70,0":[0.8007812,0.8320312,0.8632812,0.8945312,0.921875,0.9453125,1,1,0.6972656,0.6660156,0.6328125,0.5957031,0.5566406,0.515625,0.4257812,0.328125],"70,10":[0.7773438,0.8085938,0.84375,0.8789062,0.9101562,0.9335938,1,1,0.6660156,0.6328125,0.5957031,0.5566406,0.515625,0.46875,0.3789062,0.2695312],"70,20":[0.75,0.7851562,0.8203125,0.859375,0.8984375,0.921875,1,1,0.6328125,0.5957031,0.5566406,0.515625,0.46875,0.4257812,0.328125,0.2109375],"70,30":[0.71875,0.7578125,0.796875,0.8398438,0.8828125,0.9101562,1,1,0.5957031,0.5566406,0.515625,0.46875,0.4257812,0.3789062,0.2695312,0.171875],"70,40":[0.6875,0.7304688,0.7734375,0.8164062,0.8632812,0.8945312,1,1,0.5566406,0.515625,0.46875,0.4257812,0.3789062,0.328125,0.2109375,0.15625],"70,50":[0.65625,0.6992188,0.7421875,0.7929688,0.84375,0.875,1,1,0.515625,0.46875,0.4257812,0.3789062,0.328125,0.2695312,0.171875,0],"70,60":[0.6171875,0.6640625,0.7109375,0.765625,0.8203125,0.8554688,1,1,0.46875,0.4257812,0.3789062,0.328125,0.2695312,0.2109375,0.15625,0],"70,70":[0.5742188,0.6210938,0.671875,0.7304688,0.7890625,0.828125,1,1,0.4257812,0.3789062,0.328125,0.2695312,0.2109375,0.171875,0,0],"70,80":[0.53125,0.578125,0.6328125,0.6953125,0.7578125,0.8007812,1,1,0.3789062,0.328125,0.2695312,0.2109375,0.171875,0.15625,0,0],"70,90":[0.4863281,0.5351562,0.5898438,0.6523438,0.7226562,0.7695312,1,1,0.328125,0.2695312,0.2109375,0.171875,0.15625,0,0,0],"70,100":[0.4375,0.484375,0.5390625,0.609375,0.6796875,0.7304688,1,1,0.2695312,0.2109375,0.171875,0.15625,0,0,0,0],"70,110":[0.3769531,0.4199219,0.4785156,0.546875,0.625,0.6757812,1,1,0.2109375,0.171875,0.15625,0,0,0,0,0],"70,120":[0.3125,0.3535156,0.4121094,0.484375,0.5625,0.6132812,1,1,0.171875,0.15625,0,0,0,0,0,0],"70,130":[0.2675781,0.3066406,0.3632812,0.4375,0.515625,0.5703125,1,1,0.15625,0,0,0,0,0,0,0],"70,140":[0.2539062,0.2929688,0.3496094,0.421875,0.5039062,0.5585938,1,1,0,0,0,0,0,0,0,0],"80,0":[0.8320312,0.8632812,0.8945312,0.921875,0.9453125,0.9492188,1,1,0.7363281,0.7070312,0.6738281,0.6386719,0.6015625,0.5605469,0.46875,0.3671875],"80,10":[0.8085938,0.84375,0.8789062,0.9101562,0.9335938,0.9414062,1,1,0.7070312,0.6738281,0.6386719,0.6015625,0.5605469,0.515625,0.421875,0.3046875],"80,20":[0.7851562,0.8203125,0.859375,0.8984375,0.921875,0.9296875,1,1,0.6738281,0.6386719,0.6015625,0.5605469,0.515625,0.46875,0.3671875,0.2421875],"80,30":[0.7578125,0.796875,0.8398438,0.8828125,0.9101562,0.9179688,1,1,0.6386719,0.6015625,0.5605469,0.515625,0.46875,0.421875,0.3046875,0.1992188],"80,40":[0.7304688,0.7734375,0.8164062,0.8632812,0.8945312,0.90625,1,1,0.6015625,0.5605469,0.515625,0.46875,0.421875,0.3671875,0.2421875,0.1835938],"80,50":[0.6992188,0.7421875,0.7929688,0.84375,0.875,0.8867188,1,1,0.5605469,0.515625,0.46875,0.421875,0.3671875,0.3046875,0.1992188,0],"80,60":[0.6640625,0.7109375,0.765625,0.8203125,0.8554688,0.8671875,1,1,0.515625,0.46875,0.421875,0.3671875,0.3046875,0.2421875,0.1835938,0],"80,70":[0.6210938,0.671875,0.7304688,0.7890625,0.828125,0.84375,1,1,0.46875,0.421875,0.3671875,0.3046875,0.2421875,0.1992188,0,0],"80,80":[0.578125,0.6328125,0.6953125,0.7578125,0.8007812,0.8164062,1,1,0.421875,0.3671875,0.3046875,0.2421875,0.1992188,0.1835938,0,0],"80,90":[0.5351562,0.5898438,0.6523438,0.7226562,0.7695312,0.7851562,1,1,0.3671875,0.3046875,0.2421875,0.1992188,0.1835938,0,0,0],"80,100":[0.484375,0.5390625,0.609375,0.6796875,0.7304688,0.7460938,1,1,0.3046875,0.2421875,0.1992188,0.1835938,0,0,0,0],"80,110":[0.4199219,0.4785156,0.546875,0.625,0.6757812,0.6914062,1,1,0.2421875,0.1992188,0.1835938,0,0,0,0,0],"80,120":[0.3535156,0.4121094,0.484375,0.5625,0.6132812,0.6328125,1,1,0.1992188,0.1835938,0,0,0,0,0,0],"80,130":[0.3066406,0.3632812,0.4375,0.515625,0.5703125,0.5898438,1,1,0.1835938,0,0,0,0,0,0,0],"80,140":[0.2929688,0.3496094,0.421875,0.5039062,0.5585938,0.578125,1,1,0,0,0,0,0,0,0,0],"90,0":[0.8632812,0.8945312,0.921875,0.9453125,0.9492188,1,1,1,0.7724609,0.7460938,0.7148438,0.6816406,0.6445312,0.6054688,0.5136719,0.4101562],"90,10":[0.84375,0.8789062,0.9101562,0.9335938,0.9414062,1,1,1,0.7460938,0.7148438,0.6816406,0.6445312,0.6054688,0.5605469,0.4648438,0.3476562],"90,20":[0.8203125,0.859375,0.8984375,0.921875,0.9296875,1,1,1,0.7148438,0.6816406,0.6445312,0.6054688,0.5605469,0.5136719,0.4101562,0.2773438],"90,30":[0.796875,0.8398438,0.8828125,0.9101562,0.9179688,1,1,1,0.6816406,0.6445312,0.6054688,0.5605469,0.5136719,0.4648438,0.3476562,0.2304688],"90,40":[0.7734375,0.8164062,0.8632812,0.8945312,0.90625,1,1,1,0.6445312,0.6054688,0.5605469,0.5136719,0.4648438,0.4101562,0.2773438,0.2148438],"90,50":[0.7421875,0.7929688,0.84375,0.875,0.8867188,1,1,1,0.6054688,0.5605469,0.5136719,0.4648438,0.4101562,0.3476562,0.2304688,0],"90,60":[0.7109375,0.765625,0.8203125,0.8554688,0.8671875,1,1,1,0.5605469,0.5136719,0.4648438,0.4101562,0.3476562,0.2773438,0.2148438,0],"90,70":[0.671875,0.7304688,0.7890625,0.828125,0.84375,1,1,1,0.5136719,0.4648438,0.4101562,0.3476562,0.2773438,0.2304688,0,0],"90,80":[0.6328125,0.6953125,0.7578125,0.8007812,0.8164062,1,1,1,0.4648438,0.4101562,0.3476562,0.2773438,0.2304688,0.2148438,0,0],"90,90":[0.5898438,0.6523438,0.7226562,0.7695312,0.7851562,1,1,1,0.4101562,0.3476562,0.2773438,0.2304688,0.2148438,0,0,0],"90,100":[0.5390625,0.609375,0.6796875,0.7304688,0.7460938,1,1,1,0.3476562,0.2773438,0.2304688,0.2148438,0,0,0,0],"90,110":[0.4785156,0.546875,0.625,0.6757812,0.6914062,1,1,1,0.2773438,0.2304688,0.2148438,0,0,0,0,0],"90,120":[0.4121094,0.484375,0.5625,0.6132812,0.6328125,1,1,1,0.2304688,0.2148438,0,0,0,0,0,0],"90,130":[0.3632812,0.4375,0.515625,0.5703125,0.5898438,1,1,1,0.2148438,0,0,0,0,0,0,0],"90,140":[0.3496094,0.421875,0.5039062,0.5585938,0.578125,1,1,1,0,0,0,0,0,0,0,0],"100,0":[0.8945312,0.921875,0.9453125,0.9492188,1,1,1,1,0.8085938,0.7832031,0.7548828,0.7246094,0.6894531,0.6523438,0.5625,0.4609375],"100,10":[0.8789062,0.9101562,0.9335938,0.9414062,1,1,1,1,0.7832031,0.7548828,0.7246094,0.6894531,0.6523438,0.609375,0.515625,0.390625],"100,20":[0.859375,0.8984375,0.921875,0.9296875,1,1,1,1,0.7548828,0.7246094,0.6894531,0.6523438,0.609375,0.5625,0.4609375,0.3203125],"100,30":[0.8398438,0.8828125,0.9101562,0.9179688,1,1,1,1,0.7246094,0.6894531,0.6523438,0.609375,0.5625,0.515625,0.390625,0.2695312],"100,40":[0.8164062,0.8632812,0.8945312,0.90625,1,1,1,1,0.6894531,0.6523438,0.609375,0.5625,0.515625,0.4609375,0.3203125,0.2539062],"100,50":[0.7929688,0.84375,0.875,0.8867188,1,1,1,1,0.6523438,0.609375,0.5625,0.515625,0.4609375,0.390625,0.2695312,0],"100,60":[0.765625,0.8203125,0.8554688,0.8671875,1,1,1,1,0.609375,0.5625,0.515625,0.4609375,0.390625,0.3203125,0.2539062,0],"100,70":[0.7304688,0.7890625,0.828125,0.84375,1,1,1,1,0.5625,0.515625,0.4609375,0.390625,0.3203125,0.2695312,0,0],"100,80":[0.6953125,0.7578125,0.8007812,0.8164062,1,1,1,1,0.515625,0.4609375,0.390625,0.3203125,0.2695312,0.2539062,0,0],"100,90":[0.6523438,0.7226562,0.7695312,0.7851562,1,1,1,1,0.4609375,0.390625,0.3203125,0.2695312,0.2539062,0,0,0],"100,100":[0.609375,0.6796875,0.7304688,0.7460938,1,1,1,1,0.390625,0.3203125,0.2695312,0.2539062,0,0,0,0],"100,110":[0.546875,0.625,0.6757812,0.6914062,1,1,1,1,0.3203125,0.2695312,0.2539062,0,0,0,0,0],"100,120":[0.484375,0.5625,0.6132812,0.6328125,1,1,1,1,0.2695312,0.2539062,0,0,0,0,0,0],"100,130":[0.4375,0.515625,0.5703125,0.5898438,1,1,1,1,0.2539062,0,0,0,0,0,0,0],"100,140":[0.421875,0.5039062,0.5585938,0.578125,1,1,1,1,0,0,0,0,0,0,0,0],"110,0":[0.921875,0.9453125,0.9492188,1,1,1,1,1,0.8476562,0.8261719,0.8017578,0.7744141,0.7421875,0.7089844,0.6230469,0.5214844],"110,10":[0.9101562,0.9335938,0.9414062,1,1,1,1,1,0.8261719,0.8017578,0.7744141,0.7421875,0.7089844,0.6679688,0.5800781,0.453125],"110,20":[0.8984375,0.921875,0.9296875,1,1,1,1,1,0.8017578,0.7744141,0.7421875,0.7089844,0.6679688,0.6230469,0.5214844,0.375],"110,30":[0.8828125,0.9101562,0.9179688,1,1,1,1,1,0.7744141,0.7421875,0.7089844,0.6679688,0.6230469,0.5800781,0.453125,0.3242188],"110,40":[0.8632812,0.8945312,0.90625,1,1,1,1,1,0.7421875,0.7089844,0.6679688,0.6230469,0.5800781,0.5214844,0.375,0.3085938],"110,50":[0.84375,0.875,0.8867188,1,1,1,1,1,0.7089844,0.6679688,0.6230469,0.5800781,0.5214844,0.453125,0.3242188,0],"110,60":[0.8203125,0.8554688,0.8671875,1,1,1,1,1,0.6679688,0.6230469,0.5800781,0.5214844,0.453125,0.375,0.3085938,0],"110,70":[0.7890625,0.828125,0.84375,1,1,1,1,1,0.6230469,0.5800781,0.5214844,0.453125,0.375,0.3242188,0,0],"110,80":[0.7578125,0.8007812,0.8164062,1,1,1,1,1,0.5800781,0.5214844,0.453125,0.375,0.3242188,0.3085938,0,0],"110,90":[0.7226562,0.7695312,0.7851562,1,1,1,1,1,0.5214844,0.453125,0.375,0.3242188,0.3085938,0,0,0],"110,100":[0.6796875,0.7304688,0.7460938,1,1,1,1,1,0.453125,0.375,0.3242188,0.3085938,0,0,0,0],"110,110":[0.625,0.6757812,0.6914062,1,1,1,1,1,0.375,0.3242188,0.3085938,0,0,0,0,0],"110,120":[0.5625,0.6132812,0.6328125,1,1,1,1,1,0.3242188,0.3085938,0,0,0,0,0,0],"110,130":[0.515625,0.5703125,0.5898438,1,1,1,1,1,0.3085938,0,0,0,0,0,0,0],"110,140":[0.5039062,0.5585938,0.578125,1,1,1,1,1,0,0,0,0,0,0,0,0],"120,0":[0.9453125,0.9492188,1,1,1,1,1,1,0.8857422,0.8681641,0.8466797,0.8242188,0.796875,0.765625,0.6875,0.5878906],"120,10":[0.9335938,0.9414062,1,1,1,1,1,1,0.8681641,0.8466797,0.8242188,0.796875,0.765625,0.7285156,0.6464844,0.515625],"120,20":[0.921875,0.9296875,1,1,1,1,1,1,0.8466797,0.8242188,0.796875,0.765625,0.7285156,0.6875,0.5878906,0.4375],"120,30":[0.9101562,0.9179688,1,1,1,1,1,1,0.8242188,0.796875,0.765625,0.7285156,0.6875,0.6464844,0.515625,0.3867188],"120,40":[0.8945312,0.90625,1,1,1,1,1,1,0.796875,0.765625,0.7285156,0.6875,0.6464844,0.5878906,0.4375,0.3671875],"120,50":[0.875,0.8867188,1,1,1,1,1,1,0.765625,0.7285156,0.6875,0.6464844,0.5878906,0.515625,0.3867188,0],"120,60":[0.8554688,0.8671875,1,1,1,1,1,1,0.7285156,0.6875,0.6464844,0.5878906,0.515625,0.4375,0.3671875,0],"120,70":[0.828125,0.84375,1,1,1,1,1,1,0.6875,0.6464844,0.5878906,0.515625,0.4375,0.3867188,0,0],"120,80":[0.8007812,0.8164062,1,1,1,1,1,1,0.6464844,0.5878906,0.515625,0.4375,0.3867188,0.3671875,0,0],"120,90":[0.7695312,0.7851562,1,1,1,1,1,1,0.5878906,0.515625,0.4375,0.3867188,0.3671875,0,0,0],"120,100":[0.7304688,0.7460938,1,1,1,1,1,1,0.515625,0.4375,0.3867188,0.3671875,0,0,0,0],"120,110":[0.6757812,0.6914062,1,1,1,1,1,1,0.4375,0.3867188,0.3671875,0,0,0,0,0],"120,120":[0.6132812,0.6328125,1,1,1,1,1,1,0.3867188,0.3671875,0,0,0,0,0,0],"120,130":[0.5703125,0.5898438,1,1,1,1,1,1,0.3671875,0,0,0,0,0,0,0],"120,140":[0.5585938,0.578125,1,1,1,1,1,1,0,0,0,0,0,0,0,0],"130,0":[0.9492188,1,1,1,1,1,1,1,0.9121094,0.8969727,0.8789062,0.8583984,0.8339844,0.8056641,0.7324219,0.6367188],"130,10":[0.9414062,1,1,1,1,1,1,1,0.8969727,0.8789062,0.8583984,0.8339844,0.8056641,0.7705078,0.6933594,0.5625],"130,20":[0.9296875,1,1,1,1,1,1,1,0.8789062,0.8583984,0.8339844,0.8056641,0.7705078,0.7324219,0.6367188,0.484375],"130,30":[0.9179688,1,1,1,1,1,1,1,0.8583984,0.8339844,0.8056641,0.7705078,0.7324219,0.6933594,0.5625,0.4296875],"130,40":[0.90625,1,1,1,1,1,1,1,0.8339844,0.8056641,0.7705078,0.7324219,0.6933594,0.6367188,0.484375,0.4101562],"130,50":[0.8867188,1,1,1,1,1,1,1,0.8056641,0.7705078,0.7324219,0.6933594,0.6367188,0.5625,0.4296875,0],"130,60":[0.8671875,1,1,1,1,1,1,1,0.7705078,0.7324219,0.6933594,0.6367188,0.5625,0.484375,0.4101562,0],"130,70":[0.84375,1,1,1,1,1,1,1,0.7324219,0.6933594,0.6367188,0.5625,0.484375,0.4296875,0,0],"130,80":[0.8164062,1,1,1,1,1,1,1,0.6933594,0.6367188,0.5625,0.484375,0.4296875,0.4101562,0,0],"130,90":[0.7851562,1,1,1,1,1,1,1,0.6367188,0.5625,0.484375,0.4296875,0.4101562,0,0,0],"130,100":[0.7460938,1,1,1,1,1,1,1,0.5625,0.484375,0.4296875,0.4101562,0,0,0,0],"130,110":[0.6914062,1,1,1,1,1,1,1,0.484375,0.4296875,0.4101562,0,0,0,0,0],"130,120":[0.6328125,1,1,1,1,1,1,1,0.4296875,0.4101562,0,0,0,0,0,0],"130,130":[0.5898438,1,1,1,1,1,1,1,0.4101562,0,0,0,0,0,0,0],"130,140":[0.578125,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0],"140,0":[1,1,1,1,1,1,1,1,0.9199219,0.9057617,0.8886719,0.8691406,0.8457031,0.8183594,0.7460938,0.6503906],"140,10":[1,1,1,1,1,1,1,1,0.9057617,0.8886719,0.8691406,0.8457031,0.8183594,0.7841797,0.7070312,0.578125],"140,20":[1,1,1,1,1,1,1,1,0.8886719,0.8691406,0.8457031,0.8183594,0.7841797,0.7460938,0.6503906,0.4960938],"140,30":[1,1,1,1,1,1,1,1,0.8691406,0.8457031,0.8183594,0.7841797,0.7460938,0.7070312,0.578125,0.4414062],"140,40":[1,1,1,1,1,1,1,1,0.8457031,0.8183594,0.7841797,0.7460938,0.7070312,0.6503906,0.4960938,0.421875],"140,50":[1,1,1,1,1,1,1,1,0.8183594,0.7841797,0.7460938,0.7070312,0.6503906,0.578125,0.4414062,0],"140,60":[1,1,1,1,1,1,1,1,0.7841797,0.7460938,0.7070312,0.6503906,0.578125,0.4960938,0.421875,0],"140,70":[1,1,1,1,1,1,1,1,0.7460938,0.7070312,0.6503906,0.578125,0.4960938,0.4414062,0,0],"140,80":[1,1,1,1,1,1,1,1,0.7070312,0.6503906,0.578125,0.4960938,0.4414062,0.421875,0,0],"140,90":[1,1,1,1,1,1,1,1,0.6503906,0.578125,0.4960938,0.4414062,0.421875,0,0,0],"140,100":[1,1,1,1,1,1,1,1,0.578125,0.4960938,0.4414062,0.421875,0,0,0,0],"140,110":[1,1,1,1,1,1,1,1,0.4960938,0.4414062,0.421875,0,0,0,0,0],"140,120":[1,1,1,1,1,1,1,1,0.4414062,0.421875,0,0,0,0,0,0],"140,130":[1,1,1,1,1,1,1,1,0.421875,0,0,0,0,0,0,0],"140,140":[1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0]}; function goshiModelY(hand, teamIsParent, enemyAlso, ctx) { const IX = {N: 0, W: 1, S: 2, E: 3}, ORD = ["王", "飛", "角", "金", "銀", "馬", "香", "し"]; const oh = (v, m) => { const a = new Array(m + 1).fill(0); a[Math.max(0, Math.min(v, m))] = 1; return a; }; const c = ORD.map(k => hand.filter(x => x === k).length); const myIdx = IX[ctx.mySeat], dealer = IX[ctx.parentSeat]; if (myIdx == null || dealer == null || !ctx.matchScores) return null; const hs = new Set((ctx.holders || []).map(h => IX[h])), oL = (myIdx + 1) % 4, oR = (myIdx + 3) % 4; const pat = hs.has(oL) ? 1 : (hs.has(oR) ? 2 : 0); const myPos = ((myIdx - dealer) % 4 + 4) % 4; const x = [].concat(oh(c[0], 2), oh(Math.max(c[1], c[2]), 2), oh(Math.min(c[1], c[2]), 2), oh(Math.max(c[3], c[4]), 4), oh(Math.min(c[3], c[4]), 4), oh(c[5], 4), oh(c[6], 4), oh(myPos, 3), oh(pat, 2)); const my = myIdx % 2 === 0 ? ctx.matchScores.NS : ctx.matchScores.EW, opp = myIdx % 2 === 0 ? ctx.matchScores.EW : ctx.matchScores.NS; const _gt = (ctx.matchScores.target === 100 || ctx.matchScores.target === 300) ? ctx.matchScores.target : 150; const g = GOSHI_GAIN[(my + 150 - _gt) + "," + (opp + 150 - _gt)] || GOSHI_GAIN[my + "," + opp]; if (!g || x.length !== 36) return null; let y = GOSHI_W[52]; for (let i = 0; i < 36; i++) y += GOSHI_W[i] * x[i]; for (let i = 0; i < 16; i++) y += GOSHI_W[36 + i] * g[i]; return y; } GOSHI_MODEL_FN = goshiModelY; const GOSHI_MODEL_DIAG = {calls: 0, used: 0, fallback: 0, changed: 0}; function setGoshiModel(n, fn) { GOSHI_MODEL = n ? 1 : 0; if (fn !== undefined) GOSHI_MODEL_FN = fn; } function goshiModelDiag(reset) { const out = Object.assign({on: GOSHI_MODEL, hasFn: !!GOSHI_MODEL_FN}, GOSHI_MODEL_DIAG); if (reset) for (const k of Object.keys(GOSHI_MODEL_DIAG)) GOSHI_MODEL_DIAG[k] = 0; return out; }
  function setAtkConsTrust(seat, v) { if (v == null) delete ATK_CONS_TRUST[seat]; else ATK_CONS_TRUST[seat] = Math.max(0, Math.min(1, v)); }
  function atkConsDiag(reset) {
    const out = Object.assign({on: ATK_CONS_W, lambda: ATK_CONS_LAMBDA, minEss: ATK_CONS_MIN_ESS, trust: Object.assign({}, ATK_CONS_TRUST)}, ATK_CONS_DIAG);
    if (reset) { for (const k of Object.keys(ATK_CONS_DIAG)) ATK_CONS_DIAG[k] = 0; ATK_CONS_DIAG.wMin = 1; }
    return out;
  }
  function atkConsFactor(seat) { const t = ATK_CONS_TRUST[seat] !== undefined ? ATK_CONS_TRUST[seat] : 1.0; return 1 - t * (1 - ATK_CONS_LAMBDA); }
  function atkConsWeight(st, seat, sampled, o) {
    ATK_CONS_DIAG.worlds++;
    const meta = worldV2Metadata(sampled); const bi = {N: 0, W: 0, S: 0, E: 0}; const hands = {};
    for (const x of SEATS) hands[x] = (x === seat ? st.hands[x] : sampled[x]).slice();
    for (const h of st.history) {
      if (h.act === "pass") continue;
      if (h.act === "bury" && h.seat !== seat) {
        const list = meta && meta.buriedBySeat ? meta.buriedBySeat[h.seat] : null;
        const k = list ? list[bi[h.seat]++] : undefined;
        if (k === undefined) { ATK_CONS_DIAG.shape++; return 1; }
        hands[h.seat].push(k);
      } else hands[h.seat].push(h.koma);
    }
    for (const x of SEATS) { if (hands[x].length !== 8) { ATK_CONS_DIAG.shape++; return 1; } hands[x].sort(); }
    const r = newGameState(hands, st.parent);
    r.matchScores = st.matchScores; r.matchTarget = st.matchTarget;
    r.goshiHolders = SEATS.filter(x => hands[x].filter(kk => kk === "し").length === 5);   // 候補世界の初期手から再導出(計器と同一)
    if (r.goshiHolders.join() !== (st.goshiHolders || []).join()) ATK_CONS_DIAG.goshiDiff++;
    const oR = Object.assign({}, o, {noMC: true});
    const bj = {N: 0, W: 0, S: 0, E: 0};   // 他席の伏せは候補世界の割当てで再生する(真の伏せ駒は非公開 — 見ない。cloneStateForRollout と同じ)
    let logw = 0, k = 0;
    for (let i = 0; i < st.history.length; i++) {
      const h = st.history[i];
      if (r.actor !== h.seat || r.phase === "over") { ATK_CONS_DIAG.desync++; return 1; }
      const koma = (h.act === "bury" && h.seat !== seat) ? meta.buriedBySeat[h.seat][bj[h.seat]++] : h.koma;
      if (h.seat !== seat) {
        const rep = policyAction(r, h.seat, oR);
        if (!rep || rep.type !== h.act || (rep.koma || null) !== koma) { k++; logw += Math.log(atkConsFactor(h.seat)); }
      }
      const a = {type: h.act, koma};
      if (st.rejShiAt && st.rejShiAt[h.seat] === i) a.intent = {rejectShi: true};
      advance(r, a);
    }
    ATK_CONS_DIAG.kSum += k;
    const w = Math.exp(logw);
    if (w < ATK_CONS_DIAG.wMin) ATK_CONS_DIAG.wMin = w;
    return w;
  }
  function setAtkDdAdapt(n) { ATK_DD_ADAPT = n ? 1 : 0; }
  function setAtkDdAdaptMax(n) { ATK_DD_ADAPT_MAX = n | 0; }
  function setAtkDdAdaptBlock(n) { ATK_DD_ADAPT_BLOCK = n | 0; }
  function setAtkDdAdaptZ(n) { ATK_DD_ADAPT_Z = +n; }
  function attackMC(st, seat, view, candidates, o) {
    const PB = (o && o.parentBonus) || 0;   // 親番プレミアム: 勝ち=次局の親 (先手価値)
    const wCacheA = (o && o.wSample) ? makePassEvCache(view, (SAMPLER_UNIFY & 2) !== 0) : null;
    const sampleW = rng => wCacheA
      ? sampleWorldW(view, rng, wCacheA, o.wLambda || 0.2, o.wTries || 6)
      : sampleWorld(view, rng);
    // GIB式DD-PIMC: 総残り駒が閾値以下なら各決定化を厳密に解く (根1回の共有メモ探索で全候補)
    if (o && o.dd) {
      const total = SEATS.reduce((a, s2) => a + st.hands[s2].length, 0);
      if (total <= (o.ddLimit || 16)) {
        const evalFn = makeEvalFn(st, seat, o);
        const dets = o.ddDets || 16;
        const rngDD = RNG_MK(0x5dd ^ (st.history.length * 131 + SEATS.indexOf(seat)), "attackMC");
        const acts = candidates.map(k => ({type: "attack", koma: k}));
        const acc = new Map(candidates.map(c => [c, 0]));
        let nOK = 0, fail = false, sumW = 0, sumW2 = 0;   // build v218: 整合重みの和と二乗和(ESS 用)。acc は無重みのまま
        const accW = ATK_CONS_W ? new Map(candidates.map(c => [c, 0])) : null;   // build v218: 重み付き累積(OFF では作らない)
        // build v161(ATK_DD_ADAPT): OFF時はperAdapt=nullで下の既存ループに一切影響しない。
        const perAdapt = ATK_DD_ADAPT ? [] : null;
        // build v199(PackedWorld Phase3C): 同一決定内でstは不変なのでpwCtxは本体・adapt延長で共有する。
        const pwCtx = (PACKED_WORLD && PACKED_DD === 1 && !DETERMINIZATION_V2) ? PKDD.packRootCtx(st, seat) : undefined;
        for (let d = 0; d < dets; d++) {
          const sampled = sampleW(rngDD);
          const rv = ddRootValuesWorld(st, seat, sampled, evalFn, acts, (o.ddNodeCap || 400000), pwCtx);
          if (rv === null) { fail = true; break; }      // 予算超過 → DD放棄しロールアウトへ
          for (const c of candidates) acc.set(c, acc.get(c) + rv.get(c));
          if (accW) { const w = atkConsWeight(st, seat, sampled, o); for (const c of candidates) accW.set(c, accW.get(c) + w * rv.get(c)); sumW += w; sumW2 += w * w; if (total > ATK_CONS_DIAG.totalMax) ATK_CONS_DIAG.totalMax = total; }   // build v218
          nOK++;
          if (perAdapt) perAdapt.push(candidates.map(c => rv.get(c)));
        }
        // build v161(ATK_DD_ADAPT): 上のddループ(既存・無改変)が成功した場合のみ、上位2候補の
        // 対標本z検定が非有意ならATK_DD_ADAPT_BLOCKずつATK_DD_ADAPT_MAXまで、同一rngストリーム
        // で追加サンプリングする(受けDD_ADAPT・build v154と同型)。ATK_DD_ADAPT=0(既定)では
        // このifブロック自体に入らず、v160までと完全一致する。
        if (!fail && ATK_DD_ADAPT && candidates.length >= 2) {
          let n = nOK;
          const meanOf = (ci, upTo) => { let s = 0; for (let dd = 0; dd < upTo; dd++) s += perAdapt[dd][ci]; return s / upTo; };
          while (n < ATK_DD_ADAPT_MAX) {
            const ranked = candidates.map((c, ci) => ({ci, m: meanOf(ci, n)})).sort((a, b) => b.m - a.m);
            const top1 = ranked[0].ci, top2 = ranked[1] ? ranked[1].ci : null;
            let sig = true;
            if (top2 != null) {
              const diffs = []; for (let dd = 0; dd < n; dd++) diffs.push(perAdapt[dd][top1] - perAdapt[dd][top2]);
              const mean = diffs.reduce((a, b) => a + b, 0) / n;
              const varr = diffs.reduce((a, b) => a + (b - mean) * (b - mean), 0) / (n - 1 || 1);
              const se = Math.sqrt(varr) / Math.sqrt(n);
              const z = se > 0 ? mean / se : (mean === 0 ? 0 : Infinity);
              sig = Math.abs(z) >= ATK_DD_ADAPT_Z;
            }
            if (sig) break;
            const target = Math.min(n + ATK_DD_ADAPT_BLOCK, ATK_DD_ADAPT_MAX);
            for (let dd = n; dd < target; dd++) {
              const sampled = sampleW(rngDD);
              const rv = ddRootValuesWorld(st, seat, sampled, evalFn, acts, (o.ddNodeCap || 400000), pwCtx);
              if (rv === null) { fail = true; break; }
              for (const c of candidates) acc.set(c, acc.get(c) + rv.get(c));
              if (accW) { const w = atkConsWeight(st, seat, sampled, o); for (const c of candidates) accW.set(c, accW.get(c) + w * rv.get(c)); sumW += w; sumW2 += w * w; }   // build v218
              nOK++;
              perAdapt.push(candidates.map(c => rv.get(c)));
            }
            if (fail) break;
            n = target;
          }
        }
        if (!fail && nOK > 0) {
          let pick = null, pv = -Infinity;
          const useW = !!accW && sumW > 0 && (sumW * sumW / sumW2) >= ATK_CONS_MIN_ESS;   // build v218: ESS が足りる決定だけ重み付き平均
          if (accW) { ATK_CONS_DIAG.decisions++; if (!useW) ATK_CONS_DIAG.lowEss++; }
          for (const c of candidates) {
            const v = useW ? accW.get(c) / sumW : acc.get(c) / nOK;
            if (v > pv) { pv = v; pick = c; }
          }
          return pick;
        }
      }
    }
    // 【候補3】ISMCTS (情報集合モンテカルロ木探索, Cowling 2012):
    // 決定化間で木を共有し、可用性項付きUCB (部分腕バンディット) で選択。
    // 木の遷移は本物のadvance()駆動 (DD同様、規則ドリフトゼロ)。葉は規則エージェントのプレイアウト。
    if (o && o.ismcts) {
      const evalFn = makeEvalFn(st, seat, o);
      const baseIters = Math.max(1, (o.ismctsIters || 320) | 0);
      const maxIters = Math.max(baseIters, (o.ismctsMaxIters || baseIters) | 0);
      const C = o.ismctsC != null ? o.ismctsC : 0.7;
      const rootTeam = team(seat);
      const defaultSeed = (0x15c7 ^ ((view.hist.length * 197 + SEATS.indexOf(seat)) >>> 0)) >>> 0;
      const traceSeed = o.ismctsSeed != null ? (Number(o.ismctsSeed) >>> 0) : defaultSeed;
      const rngT = mulberry32(traceSeed);
      const mkNode = () => ({ch: new Map(), n: 0, w: 0, avail: 1});
      const root = mkNode();
      const aKey = a => a.type === "pass" ? "p" : a.type[0] + a.koma;
      const earlyStop = !!o.ismctsEarlyStop;
      const minIters = Math.min(maxIters, Math.max(candidates.length * 8, (o.ismctsMinIters || 64) | 0));
      const checkEvery = Math.max(1, (o.ismctsCheckEvery || 16) | 0);
      const delta = Math.min(.5, Math.max(1e-6, Number(o.ismctsDelta) || .05));
      const rootStats = () => candidates.map(k => {
        const n = root.ch.get("a" + k);
        return {koma: k, visits: n ? n.n : 0, availability: n ? n.avail : 0,
          mean: n && n.n ? n.w / n.n : null};
      });
      const confidenceSeparated = () => {
        const rows = rootStats();
        if (rows.some(r => r.visits < 2 || r.mean === null)) return false;
        const logTerm = Math.log((2 * rows.length) / delta);
        const bands = rows.map(r => Object.assign({}, r,
          {rad: Math.sqrt((2 * logTerm) / r.visits)}));
        const leader = bands.slice().sort((a, b) => b.visits - a.visits)[0];
        return leader.mean - leader.rad > Math.max(...bands.filter(r => r !== leader).map(r => r.mean + r.rad));
      };
      let iterationsRun = 0, stopReason = "budget";
      for (let t = 0; t < maxIters; t++) {
        const sampled = sampleW(rngT);
        const sim = cloneStateForRollout(st, seat, sampled);
        let node = root;
        let acts = candidates.map(k => ({type: "attack", koma: k}));
        const path = [];
        let v = null, expanded = false, guard = 0;
        while (guard++ < 64) {
          let chosen = null, key = null;
          const unexp = [];
          for (const a of acts) {
            const k = aKey(a), c = node.ch.get(k);
            if (c) c.avail++;
            else unexp.push(a);
          }
          if (unexp.length) {
            chosen = unexp[Math.floor(rngT() * unexp.length)];
            key = aKey(chosen);
            node.ch.set(key, mkNode());
            expanded = true;
          } else {
            const sign = team(sim.actor) === rootTeam ? 1 : -1;
            let bestU = -Infinity;
            for (const a of acts) {
              const k = aKey(a), c = node.ch.get(k);
              const u = sign * (c.w / c.n) +
                        C * Math.sqrt(Math.log(Math.max(2, c.avail)) / c.n);
              if (u > bestU) { bestU = u; chosen = a; key = k; }
            }
          }
          const child = node.ch.get(key);
          path.push(child);
          const ev = advance(sim, chosen);
          if (ev.gameOver) { v = evalFn(ev.gameOver); break; }
          if (expanded) break;
          node = child;
          acts = ddActions(sim);
        }
        if (v === null) {
          const res = rollout(sim, seat, null, {noMC: true, solver: false});
          v = res ? evalFn(res) : 0;
        }
        for (const c of path) { c.n++; c.w += v; }
        root.n++;
        iterationsRun = t + 1;
        if (earlyStop && iterationsRun >= minIters && iterationsRun % checkEvery === 0 &&
            confidenceSeparated()) { stopReason = "confidence"; break; }
      }
      let pick = null, bestN = -1;
      for (const k of candidates) {
        const c = root.ch.get("a" + k);
        if (c && c.n > bestN) { bestN = c.n; pick = k; }
      }
      if (typeof o.ismctsTrace === "function") {
        try { o.ismctsTrace({schema: "goita-ismcts-trace-v1", seed: traceSeed,
          baseBudget: baseIters, maxBudget: maxIters, iterationsRun, stopReason,
          C, delta, candidates: rootStats(), pick}); } catch (e) { /* 診断callbackは意思決定を壊さない */ }
      }
      if (pick !== null) return pick;
      // 異常時は平坦相へ後退
    }
    const INIT = 16, UCBN = 32, UCB_C = 2.0;
    const wins = {}, plays = {};
    for (const c of candidates) { wins[c] = 0; plays[c] = 0; }
    let detId = 0;
    const histLen = view.hist.length;
    const detRng = id => mulberry32((((id * 2654435761) ^ (SEATS.indexOf(seat) * 40503) ^ (histLen * 97) ^ ((o && o.evalSeriesId != null) ? Math.imul(((o.evalSeriesId >>> 0) + 1) | 0, 0x9E3779B1) : 0)) >>> 0) + 1);
    const evalFnLeaf = makeEvalFn(st, seat, o);
    const evalIn = (cand, sampled) => {
      let fk = cand;
      if (fk === "王" && !canAttackKing(view.hand, view.hist, seat)) {
        const nonOu = view.hand.filter(k => k !== "王");
        if (nonOu.length) fk = safeNonOu(view.hand, view.hist, seat);   // Python矯正等価(敵露呈香/し回避)
      }
      const sim = cloneStateForRollout(st, seat, sampled);
      const res = rollout(sim, seat, {type: "attack", koma: fk}, {noMC: true, solver: false}, evalFnLeaf);
      if (typeof res === "number") return res;
      if (!res || res.winner == null) return null;
      if (o && o.matchEq) return meqEval(st, seat, res);
      return (team(res.winner) === team(seat) ? 1 : -1) * (res.pts + PB) / 100;
    };
    if (ATK_CW_FLAT && candidates.length >= 2) { const K = candidates.length, W = INIT + Math.floor(UCBN / K); ATK_CW_DIAG.decisions++; ATK_CW_DIAG.kSum += K; const sumC = {}; for (const c of candidates) sumC[c] = 0; let nC = 0; for (let d = 0; d < W; d++) { const sampled = sampleW(detRng(detId)); detId++; ATK_CW_DIAG.worlds++; const row = []; let okAll = true; for (const cand of candidates) { const r = evalIn(cand, sampled); ATK_CW_DIAG.evals++; if (r === null || !isFinite(r)) { okAll = false; break; } row.push(r); } if (!okAll) { ATK_CW_DIAG.missing++; continue; } candidates.forEach((c, ci) => { sumC[c] += row[ci]; }); nC++; } ATK_CW_DIAG.common += nC; if (nC === 0) { ATK_CW_DIAG.nullRet++; return null; } let pickC = null, pvC = -Infinity; for (const c of candidates) { const v = sumC[c] / nC; if (v > pvC) { pvC = v; pickC = c; } } return pickC; } for (let d = 0; d < INIT; d++) {
      const sampled = sampleW(detRng(detId));
      for (const cand of candidates) {
        const r = evalIn(cand, sampled);
        if (r !== null) { wins[cand] += r; plays[cand]++; }
      }
      detId++;
    }
    for (let d = 0; d < UCBN; d++) {
      const total = Object.values(plays).reduce((a, b) => a + b, 0) || 1;
      let best = null, bestU = -Infinity;
      for (const cand of candidates) {
        const u = plays[cand] === 0 ? Infinity
          : wins[cand] / plays[cand] + Math.sqrt(UCB_C * Math.log(total) / plays[cand]);
        if (u > bestU) { bestU = u; best = cand; }
      }
      const sampled = sampleW(detRng(detId));
      const r = evalIn(best, sampled);
      if (r !== null) { wins[best] += r; plays[best]++; }
      detId++;
    }
    let pick = null, pv = -Infinity;
    for (const cand of candidates) {
      const v = plays[cand] > 0 ? wins[cand] / plays[cand] : 0;
      if (v > pv) { pv = v; pick = cand; }
    }
    return pick;
  }
  // [A項] 事後ラベリング: 選ばれた受け(koma)がreceiveChoiceの「し攻め拒否」(下記2分岐)と同一条件か判定。
  // MC/Solver等どの経路で受けが決まっても、機能的にし攻めを拒否していればrejShiを立てられる(経路依存の解消)。
  function receiveRejectShiIntent(view, attack, koma, isPartnerAtk) {
    if (!isPartnerAtk || attack !== "し" || koma !== "し") return false;
    const c = counter(view.hand), hist = view.hist, seat = view.seat;
    const nShi = c["し"] || 0;
    if (nShi < 1) return false;
    if (!view.hand.some(k => k !== "し")) return false;
    if (!(partnerShiAttackCount(hist, seat) >= 1)) return false;
    if (iAttackedShi(hist, seat)) return false;
    const base   = SHI_KYO_FIX && nShi <= 2;
    const strong = SHI_REJECT_STRONG && nShi <= 3 && strongNonShi(c);
    return base || strong;
  }
  /** 受け後の「攻め →(流れれば)伏せ+攻め → …」が最後まで通り切って上がる確率の閉形式近似 (build v112)。
   *  引数 hand は「受け駒を除いた後」の手駒(通常は奇数枚)を渡すこと。最後の1枚での攻めは
   *  advance() の仕様上「受けられても上がり」(応答を待たず即gameOver)なのでリスクなし・無条件で
   *  数えない。それ以前の各攻めは pEnemyReceives で見積もった「敵に受けられる確率」の残余を掛け合わせる。
   *  新しい確率モデルは作らず、既存の pEnemyReceives (枚数読み台帳ベース) をそのまま再利用する。 */
  function ouChainThroughP(L, seat, hand, hist) {
    if (hand.length % 2 === 0) return 0;   // 受け後の手駒は本来奇数枚のはず(パリティ不整合への安全側)
    let rest = hand.slice(), p = 1;
    while (rest.length > 1) {
      let bestP = -1, bestK = null;
      for (const k of new Set(rest)) {
        if (k === "王" && !canAttackKing(rest, hist, seat)) continue;   // 攻めに使えない王は候補外
        const pr = 1 - pEnemyReceives(L, seat, k);
        if (pr > bestP) { bestP = pr; bestK = k; }
      }
      if (bestK == null) return 0;   // 攻められる駒がない(理論上稀・安全側)
      rest.splice(rest.indexOf(bestK), 1);
      if (rest.length === 0) break;   // 最後の1枚を使い切った攻め = 無条件上がり、リスク計上しない
      p *= bestP;
      // 伏せ(POINTS最小・同点は単騎優先。buryChoiceの簡易版)を1枚除去してから次の攻めへ
      let buryK = rest.slice().sort((a, b) => {
        const pa = POINTS[a] || 0, pb = POINTS[b] || 0;
        if (pa !== pb) return pa - pb;
        return rest.filter(x => x === a).length - rest.filter(x => x === b).length;
      })[0];
      rest.splice(rest.indexOf(buryK), 1);
    }
    return p;
  }
  /** 味方の攻めを、攻めに使えない王(死に王)で受けて手番を奪う判定 (第3局#29型、Opus5再計画・build v113)。
   *  戻り値: {koma:"王", margin} または null。安価な構造ガード→closed-formプレフィルタ
   *  (ouChainThroughPは決定変数ではなく「自力で上がり得ない手」を除外するだけ)→最終判断は
   *  既存のmcDecideReceive(実ロールアウト評価)のmargin基準に委ねる。新しい確率モデルは追加しない
   *  (build v112のclosed-form2特徴量pSteal/pChainは反実仮想診断でpStealが実質無情報・pChainが
   *  「戦術が最も必要な局面」を逆選択することが判明したため廃止)。
   *  v111型のMC多重ネスト事故対策: noMC(ロールアウト内)では最優先で即return、
   *  _OU_TT_BUSYで再入も構造的に禁止し、mcDecideReceiveへは固定optsのみ渡す(呼び出し元optsを継承しない)。 */
  function ouTakeTurnPick(view, attack, st, o) {
    if (OU_TAKE_TURN <= 0) return null;
    if (o && o.noMC) return null;   // 【最重要】ロールアウト内では絶対に発動しない(build v111の教訓)
    if (_OU_TT_BUSY) return null;   // 再入ガード(belt-and-braces)
    if (!st) return null;           // mcDecideReceiveにはst(ゲーム状態)が必須
    if (attack === "王" || UNCUTTABLE.has(attack)) return null;   // 香・しには王を使えない
    const hand = view.hand, hist = view.hist, seat = view.seat;
    const c = counter(hand);
    if ((c["王"] || 0) < 1) return null;
    if (canAttackKing(hand, hist, seat)) return null;   // 王が攻めに使えるなら温存(死に王ではない)
    if (hand.length % 2 !== 0 || hand.length < 4) return null;   // 2枚は既存solveWinの対象・奇数は上がり切れない
    if (hand.length > OU_TT_MAXHAND) return null;
    if (isFirstRound(hist)) return null;   // 1巡目の相方リードは符丁送信であり、奪うと符丁体系が壊れる
    const partner = partnerOf(seat);
    const m = view.sizes ? view.sizes[partner] : null;
    if (m == null || m <= 2) return null;   // 相方の確定上がり(残り2枚)は絶対に奪わない

    // プレフィルタ(決定変数ではない・自力で上がり得ない手だけを安価に除外): komaLedgerMaybeRefine
    // (beliefMC起動の可能性がある)は使わず、閉形式のkomaLedgerのみを直接使う。最終判断はこの後の
    // MCが担うため、ここでの精緻化は不要かつロールアウト外でも無駄なコスト。
    const L = komaLedger(view);
    const after = hand.slice();
    after.splice(after.indexOf("王"), 1);
    const pChain = ouChainThroughP(L, seat, after, hist);
    if (pChain < OU_TT_MINCHAIN) return null;

    // 最終判断: 実際のロールアウト評価(mcDecideReceive)にmargin基準で委ねる。
    // optsは固定リテラルのみ(呼び出し元oのdd/wSample/matchEq/attackMC等を継承しない —
    // 継承すると評価スケールとコストがtierごとに変わり、margin閾値の意味が壊れる)。
    let r;
    _OU_TT_BUSY = true;
    try {
      r = mcDecideReceive(st, seat, view, attack, {mc: true, mcDets: OU_TT_DETS, mcSeed: (o && o.mcSeed) || 1});
    } finally {
      _OU_TT_BUSY = false;
    }
    if (!r || r.pick !== "王") return null;   // 「なし」や同駒受けに劣るなら見送り
    const mKing = r.means.find(x => x.c === "王");
    const mNone = r.means.find(x => x.c === null);
    if (!mKing || !mNone) return null;
    const margin = mKing.m - mNone.m;
    if (!(margin >= OU_TT_MARGIN)) return null;

    return {koma: "王", margin};
  }
  // 【相方上がり通し】判定の単一の真実の源 (build v188)。build v187ではこのロジックが
  // receiveChoice()のisPartnerAtk分岐にインラインで置かれていたが、本番既定のstrongティア
  // (tierOpts("strong") / adviceOpts() = mc:true+matchEq+dd 等のフル構成)では受けMCゲートが
  // 先に決着をつけてしまい到達しなかった。v188でpolicyAction側の受けMCゲート直前からも
  // 呼べるよう関数化した(重複実装を作らないため、receiveChoice側もこの関数を呼ぶ)。
  // 発火時は {pBlock, why} を、非発火時は null を返す。副作用なし・状態を持たない。
  // コスト順序の厳守: 安価な構造条件(トグル/手駒枚数/応答者の並び)をすべて通過してから
  // 初めて枚数読み台帳を作る。台帳作成(komaLedgerMaybeRefine→beliefMC)はフル構成で
  // 実測 約5ms/callであり、無条件に先行させてはならない。
  function flowbackYieldPass(view, attack, isPartnerAtk, st, o) {
    if (!(FLOWBACK_YIELD && isPartnerAtk && st && st.attacker &&
          view.hand.length > 2 && (view.sizes ? view.sizes[st.attacker] : Infinity) === 2)) return null;
    const rest = (st.respQueue || []).slice((st.respIdx || 0) + 1);
    const blockers = rest.filter(s => team(s) !== team(view.seat));
    if (rest.length !== blockers.length) return null;
    let pBlock = null;
    try {
      const L = komaLedgerMaybeRefine(st, view.seat, view, komaLedger(view), o);
      pBlock = 1;
      for (const b of blockers) pBlock *= (1 - pCanReceive(L, b, attack));
      pBlock = 1 - pBlock;
    } catch (e) { pBlock = null; }
    if (pBlock == null) {
      const un = unseenCounts(view.hand, view.hist);
      const outs = (un[attack] || 0) + (UNCUTTABLE.has(attack) ? 0 : (un["王"] || 0));
      pBlock = outs > 0 ? 1 : 0;
    }
    if (!(pBlock <= FLOWBACK_TH)) return null;
    return {pBlock: pBlock,
            why: "相方上がり通し — 相方(攻め手)残2枚、流れれば確定上がり。止めうる敵の受け確率"
                 + (pBlock * 100).toFixed(0) + "% — 手番を奪わず通す"};
  }
  /* v211(RECV8_OU_VETO): hand 8・敵攻めで規則が王切りする局面に限り、受け MC(dets 16・dd なし・候補 {通し, 王})の対標本 z が
   *   1.64 以上なら通す(Phase B 第 5 単位: 分岐あたり +5.04 点 [3.52, 6.56]、h2h 600 ペア非劣性 PASS、同駒を持ちながら通す振る舞いは増えない)。
   *   se=0 ∧ mean>0 は z=∞ で通す(16 世界すべてで通しが勝った。第 5 単位の測定と同一)。setRecv8OuVeto(0) で v210 と完全同一。 */
  let RECV8_OU_VETO = 1;
  const RECV8_OU_VETO_DETS = 16, RECV8_OU_VETO_Z = 1.64;
  let _RECV8_OU_BUSY = false;
  const RECV8_OU_DIAG = {runs: 0, pass: 0, seZero: 0, seZeroPass: 0, pairNull: 0, pairMissing: 0, reentry: 0, rolloutHits: 0};
  function setRecv8OuVeto(on) { RECV8_OU_VETO = on ? 1 : 0; _RECV8_OU_BUSY = false; return RECV8_OU_VETO; }
  function recv8OuVetoDiag() { return Object.assign({on: RECV8_OU_VETO, dets: RECV8_OU_VETO_DETS, z: RECV8_OU_VETO_Z}, RECV8_OU_DIAG); }
  function receiveChoice(view, attack, isPartnerAtk, st, o) {
    const hand = view.hand, c = counter(hand), hist = view.hist;
    // 【し飽和】自陣のし攻め確定後、敵のし攻めはしを持つ限り受け続ける
    if (attack === "し" && (c["し"] || 0) >= 1 && !isPartnerAtk && shiStarted(hist, view.seat))
      return {koma: "し", why: "し飽和 — 自陣のし攻め確定後は受け続ける（様子見の「なし」は厳禁）"};
    // 【味方の攻め】し攻め発動条件を満たすときのみし受け、それ以外は手番を奪わない
    if (isPartnerAtk) {
      // 【相方上がり通し】(build v187) 相方=攻め手が手駒ちょうど2枚のとき、この攻めが流れれば
      // advance()は攻め手へ手番を戻しphase="bury"に遷移する(伏せ1+攻め1=確定上がり)。相方の
      // 攻めに応答する自分は構造上つねにrespIdx=1(攻め手の対面)であり、流れを止めうるのは
      // 自分の後ろの敵1人(攻め手+3席)だけ。その敵が受けられる見込みが薄いなら、以降の
      // 専用ルール(し攻め継続・味方のし攻めに乗る・死蔵回避・手番奪取)より優先して手番を
      // 奪わず通す。生未見(unseenCounts)ではなく枚数読み台帳(komaLedger)のpCanReceiveを
      // 使う — 生未見は相手の伏せ札を区別できず、この種の局面で不発になりやすいため。
      // (build v188) 判定ロジックはflowbackYieldPass()へ切り出し済み(単一の真実の源)。
      const fy = flowbackYieldPass(view, attack, true, st, o);
      if (fy) return {koma: null, why: fy.why};
      // 【し攻め継続】自陣のし攻めが確定済み、かつ敵がしを受けきれない(信念推定で敵し枯渇)時のみ
      // 相方のし攻めに乗る。ただし受け後も継続できるよう し2枚以上(SHI_RIDE_KEEP)を要件化:
      // 最後の1枚で乗ると受けでし切れ→直後の攻めが非しに逸れ、相方のリードを切るだけで継続不能になる。
      // し1枚のときは下のルールも !iAttackedShi で不発 → 既定の「手番を奪わない(パス)」に落ち相方のリード温存。
      if (attack === "し" && (c["し"] || 0) >= 1 + SHI_RIDE_KEEP &&
          shiStarted(hist, view.seat) && !shiCommitReleased(hist, view.seat) && enemyShiExhausted(hist, view.seat, c))
        return {koma: "し", why: "し攻め継続 — 敵のし枯渇(信念推定で受け不能)、受け後も継続可(し2枚以上)で乗る"};
      if (attack === "し" && (c["し"] || 0) >= 4 && (SHI_PROTO >= 3 || canShiAttackC(c) || (c["し"] || 0) >= 5))   // build v220.1: K-3 は 4 枚以上なら常に乗る
        return {koma: "し", why: "味方のし攻めに乗る — " + ((c["し"] || 0) >= 5 ? "し5枚は強ペアでも乗る" : "し4枚でし攻め発動")};
      // し攻め拒否: し薄(し1〜2)なら相方のし攻めに直面するたび毎回、受けて手番を取り非しへ切り替える。
      // 能登・宇出津流儀: し薄でし攻め続行は敵に塩を送る。上がり確定(worst-case Solver)のみ優先。
      if (SHI_KYO_FIX && attack === "し" && (c["し"] || 0) >= 1 && (c["し"] || 0) <= 2 &&
          hand.some(k => k !== "し") && partnerShiAttackCount(hist, view.seat) >= 1 &&
          !iAttackedShi(hist, view.seat))
        return {koma: "し", why: "し攻め拒否 — し薄のため受けて非しへ切り替える", intent: {rejectShi: true}};
      // し攻め拒否(拡張): し3枚で参加資格はあるが非し手が強い(2ペア+/大駒ペア/金銀馬香3+)なら
      // 相方のし攻めに直面するたび毎回、乗らず受けて非し攻めへ切り替える (強い独立手を活かす)
      if (SHI_REJECT_STRONG && !(SHI_REJ_SUPPORT_SHI && (c["し"] || 0) >= 3 && !(SHI_PROTO >= 3 && recvWidthNonShi(hand) <= 3)) && attack === "し" && (c["し"] || 0) >= 1 && (c["し"] || 0) <= 3 &&   // build v220.1: 3 枚は受け幅(K-12)で分岐
          hand.some(k => k !== "し") && partnerShiAttackCount(hist, view.seat) >= 1 && strongNonShi(c) &&
          !iAttackedShi(hist, view.seat))
        return {koma: "し", why: "し攻め拒否 — 非し手が強いため受けて非し攻めへ切り替える", intent: {rejectShi: true}};
      // 味方のし攻めに乗る(チーム合計): レビューM-5対応で拒否ルール群の後ろに移設(計画書§C冒頭の
      // 「st.rejShi(し攻め拒否)と敵し攻め温存ルールには劣後させる」という優先順位に合わせる)。
      if (attack === "し" && (c["し"] || 0) >= 1 + SHI_RIDE_KEEP && shouldShiAttack(hist, view.seat, c, view, st)) {
        const pShiR = estimatePartnerShi(hist, view.seat, c, view, st);
        return {koma: "し", why: "味方のし攻めに乗る(チーム合計) — チームし合計" + ((c["し"] || 0) + pShiR) + "枚で参加"};
      }
      // 【手番奪取】攻めに使えない王(死に王)で相方の攻めを受け、自分の手で上がり切る (第3局#29型、build v112)
      if (OU_TAKE_TURN > 0) {
        const tk = ouTakeTurnPick(view, attack, st, o);
        if (tk) return {koma: tk.koma, why: "手番奪取 — 死に王で受け、受けMCがパスを上回ると判定(margin +" + tk.margin.toFixed(3) + ")"};
      }
      return {koma: null, why: "味方の攻め — 手番を奪わない（定石）"};
    }
    // 上家様子見: 1巡目・上家(自分が最初の応答者)の金銀馬は1回スルー (熟練者定石・測定用)
    if (KAMIZA_WAIT > 0 && (c[attack] || 0) >= 1 && attackerRound(view) < 2 &&
        (KAMIZA_WAIT === 2 ? attack === "銀" : ["金", "銀", "馬"].includes(attack)) &&
        view.hist.length && view.hist[view.hist.length - 1].act === "attack")
      return {koma: null, why: "上家様子見 — 1巡目の上家攻めは1回スルーして様子を見る"};
    // 【敵の攻め】同駒は受ける（最優先）— ただし1巡目の香は続きがある時だけ (香経済の保護)
    if ((c[attack] || 0) >= 1) {
      // 香温存(厳密・全巡 v952-17): 旧「1巡目無条件温存」も「base香温存(弱い手)」も、1巡目には
      // 敵香の集中(0+2)を判別できず的を絞れないため撤去(実測 -1.2 / -0.33点/局)。検出可能な集中
      // ケース=敵が香連打で2枚を証明&もう片方が香0枚=最後の香を握れると確定した時のみ温存する。
      if (KYO_R1_WAIT && SHI_KYO_FIX && attack === "香" && (c["香"] || 0) === 1 && enemyKyoConcentratedStrict(view)) {
        const _visKyo = hist.filter(h => h.koma === "香" && (h.act === "attack" || h.act === "receive")).length;
        const _certainLast = (_visKyo + (c["香"] || 0)) >= 4;   // 場の可視香+自分の香=全4枚判明 → 敵は香を持ち得ない=確実に最後の香
        if (!(KYO_CERTAIN_RECV && _certainLast))
          return {koma: null, why: "香温存 — 敵が香連打で2枚証明・もう片方0枚、最後の香を握る"};
        // _certainLast: 敵が香を持ち得ず温存は無意味 → 同駒受けに落として受ける
      }
      return {koma: attack, why: "同駒受け — 敵の攻めは同駒で確実に止める"};
    }
    // 【王切り】同駒なし・王所持・香し以外
    if (attack !== "王" && !UNCUTTABLE.has(attack) && (c["王"] || 0) >= 1) {
      const round = attackerRound(view);
      // 弱い手での1巡目王温存: 受け後に強い続き(し以外ペア or し4枚)がなければ切らない
      if (round < 2) {
        const after = Object.assign({}, c);
        after["王"]--;
        const hasPair = Object.keys(after).some(k => k !== "し" && after[k] >= 2);
        const hasShiAtk = (after["し"] || 0) >= 4;
        if (!hasPair && !hasShiAtk)
          return {koma: null, why: "弱い手 — 1巡目の王切りは温存（受けても続かない）"};
      }
      if (attack === "飛" || attack === "角") {
        if (round >= 2) return {koma: "王", why: `2巡目以降の${attack} — 王切りでリーチ阻止`};
        const narrow = new Set(hand).size <= 3;
        const visible = visibleByType(hist);
        const enemyRemaining = Math.max(0,
          KOMA_COUNT[attack] - (c[attack] || 0) - (visible[attack] || 0));
        if (enemyRemaining >= 1)
          return narrow
            ? {koma: "王", why: `1巡目の${attack} — 手が狭く2枚目が来る前に王切り`}
            : {koma: null, why: `1巡目の${attack} — 手が広いので王温存`};
        return (narrow && (c["香"] || 0) === 0)
          ? {koma: "王", why: `最後の${attack} — 手が狭く香なしのため王切り`}
          : {koma: null, why: `最後の${attack} — 王温存`};
      }
      if (attack === "金" || attack === "銀" || attack === "馬") {
        if (round >= 2) return {koma: "王", why: `2巡目以降の${attack} — 王切りでリーチ阻止`};
        return {koma: null, why: `1巡目の${attack} — 王温存`};
      }
    }
    return {koma: null, why: (c["王"] || 0) >= 1 && UNCUTTABLE.has(attack)
      ? `${attack}は王で切れない — なし` : "受け駒なし・温存"};
  }
  /* ================================================================
   * サンプラー (v952.1: 伏せ事前分布つき) + ロールアウト + 受けMC
   * ================================================================ */
  // Phase 1: 既存の席別handプロパティは変えず、非列挙metadataへ席別伏せ駒を保持する。
  let DETERMINIZATION_V2 = false;
  function setDeterminizationV2(on) { DETERMINIZATION_V2 = !!on; }
  function worldV2Metadata(sampled) { return sampled && sampled.__worldV2 ? sampled.__worldV2 : null; }
  function hiddenBurySlots(view) {
    const out = [];
    for (let i = 0; i < view.hist.length; i++) {
      const h = view.hist[i];
      if (h.act === "bury" && h.koma === null && h.seat !== view.seat) out.push({seat: h.seat, historyIndex: i});
    }
    return out;
  }
  function attachWorldV2(sampled, buriedBySeat) {
    const bySeat = {N: [], W: [], S: [], E: []};
    for (const s of SEATS) if (buriedBySeat && buriedBySeat[s]) bySeat[s] = buriedBySeat[s].slice();
    Object.defineProperty(sampled, "__worldV2", {
      enumerable: false, configurable: false, writable: false,
      value: {version: 1, buriedBySeat: bySeat}
    });
    return sampled;
  }
  function worldV2Complete(st, mySeat, meta) {
    if (!meta || meta.version !== 1 || !meta.buriedBySeat) return false;
    const need = {N: 0, W: 0, S: 0, E: 0};
    for (const h of st.history)
      if (h.act === "bury" && h.seat !== mySeat) need[h.seat]++;
    return SEATS.every(s => {
      const xs = meta.buriedBySeat[s];
      return Array.isArray(xs) && xs.length === need[s] && xs.every(k => KOMA_COUNT[k] > 0);
    });
  }
  function sampleWorld(view, rng) { if (GOSHI_HARD >= 2 && !GOSHI_IN) { const __gw = sampleWorldGoshi(view, rng); if (__gw) return __gw; }
    const unseen = unseenCounts(view.hand, view.hist);
    const pool = [];
    for (const k in unseen) for (let i = 0; i < unseen[k]; i++) pool.push(k);
    shuffle(pool, rng);
    // 他者の伏せ枠: 伏せ事前分布 (実測性向・build v122でnDis層別較正) で重み付き廃棄
    const others = SEATS.filter(s => s !== view.seat);
    const deficit = others.reduce((a, s) => a + view.sizes[s], 0);
    let nDiscard = Math.min(hiddenBurialCount(view.hist), Math.max(0, pool.length - deficit));
    const __hiddenSlots = hiddenBurySlots(view), __buriedBySeat = {N: [], W: [], S: [], E: []};
    let __hiddenSlotIdx = 0;
    const __bw = buryWFor(nDiscard);
    if (DIAG) { DIAG.bfDraw = (DIAG.bfDraw || 0) + 1; DIAG.bfNDis = (DIAG.bfNDis || 0) + nDiscard; }
    while (nDiscard-- > 0) {
      let tw = 0; const ws = pool.map(k => { tw += __bw[k]; return __bw[k]; });
      let r = rng() * tw, idx = pool.length - 1;
      for (let i = 0; i < ws.length; i++) { r -= ws[i]; if (r <= 0) { idx = i; break; } }
      const __downKoma = pool[idx];
      pool.splice(idx, 1);
      const __slot = __hiddenSlots[__hiddenSlotIdx++];
      if (__slot) __buriedBySeat[__slot.seat].push(__downKoma);
    }
    const sampled = {};
    let p = 0;
    for (const s of others) { sampled[s] = pool.slice(p, p + view.sizes[s]); p += view.sizes[s]; }
    return attachWorldV2(sampled, __buriedBySeat);
  }

  // build v109(段階4): 枚数読み(komaLedger)の硬い制約(min/max)を尊重する決定化サンプラー。
  // 既存sampleWorldは席ごとの否定証拠(ledgerNoHold)や鳩の巣による下界を一切見ずに、
  // 全体の伏せ枚数をBURY_PRIOR加重で大域的に間引くだけだった(潜在バグB: 「誰が伏せたか」の
  // 席帰属が無い)。本関数はLが渡された場合のみ、(1)硬い下界(min)を先に配置し、
  // (2)残りは各席の上限(max)を尊重しつつ手駒/伏せへランダム配分する。Lが無い、または
  // 前提の枚数が食い違う(想定外の状態)場合は必ず既存sampleWorldへ安全側フォールバックする
  // (COUNT_SAMPLE=falseでも常に既存sampleWorldそのまま=ロールバック用)。
  let COUNT_SAMPLE = true;
  function setCountSample(on) { COUNT_SAMPLE = !!on; }
  // build v121(提案1): 決定化サンプラーの統合。sampleWorldWの提案分布をsampleWorldCに差し替える。
  // 【段階1(bit0)で評価済み・不採用。既定ONにしてはならない】(Opus5判定・計画書v7 §7判定木D確定)。
  //   段階0診断(n=2,411決定点): 根pick変化率23.89%(到達性は良好)・不可能世界サンプル率
  //   off 0.021%→on 0.0000%(効果の上界=0.021%、これがこの施策で除去できる誤りの総量)。
  //   一方でA-2a完全一致率(off0.823%→on0.743%, t=-2.17)・A-2b周辺MAE(off0.3793→on0.3816,
  //   t=3.90)がともに悪化。原因: sampleWorldWの重みπは提案分布の比を含まないため、q₀を
  //   sampleWorldCに差し替えると「不可能世界の除去」ではなく「事後分布の形そのものの置換」に
  //   なってしまう(most-constrained-first+一様按分は、旧sampleWorldのグローバルシャッフル+
  //   BURY_PRIOR加重より事後分布の忠実度が低い)。NPS低下27.82%も許容(<=20%)を超過。
  //   0.021%の効果上界とNPS-27.8%が釣り合わないため段階1を終結・段階2(bit1)も恒久的に取り下げ。
  //   ビットマスク自体・__swcOut計装・makePassEvCache(view,wantL)は段階3(SAMPLER_BURY_FIX)で
  //   再利用するため残置する。
  // ビットマスク(既定0=完全OFF・旧挙動と1文字も変わらない):
  //   bit0(1): mcDecideReceive(受けMC)のwSample経路      ← 段階1で評価済み・不採用(上記)
  //   bit1(2): attackMC / buryMCのwSample経路           ← 段階2は恒久的に取り下げ(上記と同じ理由)
  //   bit2(4): gameEquityMC(形勢表示のみ・着手に影響しない) ← 診断用
  let SAMPLER_UNIFY = 0;
  function setSamplerUnify(n) { SAMPLER_UNIFY = n | 0; }
  // build v121(提案1・計装): 直近のsampleWorldC呼び出しがフォールバックしたかを呼び出し元に伝える。
  // 0=硬い制約で絞れた / 1=L無しorCOUNT_SAMPLE=false / 2=前提不一致(pool≠totalNeed) /
  // 3=①下界配置で矛盾 / 4=②配分が実行不能。着手には一切影響しない(読み取り専用)。
  let __swcOut = 0;
  function sampleWorldC(view, rng, L) {
    if (!L || !COUNT_SAMPLE) { __swcOut = 1; return sampleWorld(view, rng); }
    const unseen = unseenCounts(view.hand, view.hist);
    const pool = [];
    for (const k in unseen) for (let i = 0; i < unseen[k]; i++) pool.push(k);
    shuffle(pool, rng);

    const others = SEATS.filter(s => s !== view.seat);
    const need = {}, downNeed = {}, sampled = {}, __buriedBySeat = {N: [], W: [], S: [], E: []};
    for (const s of others) {
      sampled[s] = [];
      need[s] = view.sizes[s];
      downNeed[s] = (L.slots[s] && L.slots[s].down) || 0;
    }
    const totalNeed = others.reduce((a, s) => a + need[s] + downNeed[s], 0);
    if (pool.length !== totalNeed) { __swcOut = 2; return sampleWorld(view, rng); }   // 前提不一致 → 安全側へ退避

    const cntIn = (arr, k) => { let n = 0; for (const x of arr) if (x === k) n++; return n; };
    // build v120(提案6 bit2): スコープ内駒種はH1限定のminHard/maxHardを使う
    // (no[]由来のH3混入を除去し、真の世界を排除しない硬い境界のみでサンプリングする)。
    const __boundsMin = k => ((LEDGER_POLICY_EVID & 4) && ledgerPolicyInScope(k)) ? L.minHard : L.min;
    const __boundsMax = k => ((LEDGER_POLICY_EVID & 4) && ledgerPolicyInScope(k)) ? L.maxHard : L.max;

    // ① 硬い下界(min)を先に配置(鳩の巣原理・5し宣言等で確定している分)
    for (const s of others) {
      for (const k of KOMA_TYPES_ARR) {
        const __Lmin = __boundsMin(k);
        const m = (__Lmin[s] && __Lmin[s][k]) || 0;
        for (let i = 0; i < m && need[s] > 0; i++) {
          const j = pool.indexOf(k);
          if (j < 0) { __swcOut = 3; return sampleWorld(view, rng); }   // 矛盾(想定外)→ 安全側へ退避
          pool.splice(j, 1); sampled[s].push(k); need[s]--;
        }
      }
    }

    // ② 残りを、制約が厳しい駒から順に配る(most-constrained-first)。
    //    処理順を固定(シャッフル済みpoolのまま)にすると、後回しにされた駒が「候補席は
    //    まだ空きがある(max未達)のに、手駒枠(need)が先に別の駒種で埋まってしまい
    //    行き場を失う」デッドロックを起こしやすい。残りプールから毎回「今その駒を
    //    受け入れられる席の数が最も少ない駒」を選んで先に配ることでこれを避ける。
    const remaining = pool.slice();
    while (remaining.length) {
      let bestIdx = 0, bestN = Infinity;
      for (let i = 0; i < remaining.length; i++) {
        const k = remaining[i];
        const __Lmax = __boundsMax(k);
        const n = others.filter(s => need[s] > 0 &&
          cntIn(sampled[s], k) < ((__Lmax[s] && __Lmax[s][k] != null) ? __Lmax[s][k] : Infinity)).length;
        if (n < bestN) { bestN = n; bestIdx = i; if (n === 0) break; }
      }
      const k = remaining[bestIdx];
      remaining.splice(bestIdx, 1);
      const __Lmax2 = __boundsMax(k);
      const cands = others.filter(s => need[s] > 0 &&
        cntIn(sampled[s], k) < ((__Lmax2[s] && __Lmax2[s][k] != null) ? __Lmax2[s][k] : Infinity));
      const dCands = others.filter(s => downNeed[s] > 0);
      const wHand = cands.length;
      const wDown = dCands.length * (BURY_PRIOR[k] || 0.01);
      const total = wHand + wDown;
      if (total <= 0) { __swcOut = 4; return sampleWorld(view, rng); }   // 実行不能(想定外)→ 安全側へ退避
      if (rng() * total < wHand) {
        const s = cands[Math.floor(rng() * cands.length)];
        sampled[s].push(k); need[s]--;
      } else {
        const s = dCands[Math.floor(rng() * dCands.length)];
        downNeed[s]--; __buriedBySeat[s].push(k);
      }
    }
    __swcOut = 0;
    return attachWorldV2(sampled, __buriedBySeat);
  }

  // AIアクション (noMC: ロールアウト内の再帰禁止)
  var GOSHI_HARD = 2; var GOSHI_DIAG = {applied: 0, skipped: 0, redraw: 0, capHit: 0, preplace: 0}; function setGoshiHard(n) { GOSHI_HARD = n | 0; } function goshiHardDiag() { return Object.assign({}, GOSHI_DIAG); } function resetGoshiHardDiag() { for (const k in GOSHI_DIAG) GOSHI_DIAG[k] = 0; } function goshiFixedOf(view, C) { const out = {}; if (!GOSHI_HARD || !view || !Array.isArray(view.goshiHolders)) return out; for (const s of view.goshiHolders) { if (s === view.seat || !C.slots[s]) continue; const r = 5 - C.shown[s]["し"]; if (r >= 0 && r <= Math.min(C.residual["し"], C.slots[s].tot)) out[s] = r; else GOSHI_DIAG.skipped++; } let sum = 0; for (const s in out) sum += out[s]; if (sum > C.residual["し"]) { GOSHI_DIAG.skipped += Object.keys(out).length; return {}; } return out; } function goshiHardBounds(view, C, others, min, max, minHard, maxHard) { const F = goshiFixedOf(view, C); const ks = Object.keys(F); if (!ks.length) return null; let sum = 0; for (const s of ks) { min[s]["し"] = max[s]["し"] = minHard[s]["し"] = maxHard[s]["し"] = F[s]; sum += F[s]; GOSHI_DIAG.applied++; } for (const t of others) if (!(t in F)) { const cap = C.residual["し"] - sum; max[t]["し"] = Math.min(max[t]["し"], cap); maxHard[t]["し"] = Math.min(maxHard[t]["し"], cap); if (min[t]["し"] > max[t]["し"]) min[t]["し"] = max[t]["し"]; } return F; } var GOSHI_WMAP = new WeakMap(); function __gC(n, k) { if (k < 0 || k > n) return 0; let v = 1; for (let i = 0; i < k; i++) v = v * (n - i) / (i + 1); return v; } var GOSHI_TRIES = 40, GOSHI_IN = false; function setGoshiTries(n) { GOSHI_TRIES = n | 0; } function goshiWorldOk(view, w, F) { for (const s in F) { const bs = (w.__worldV2 && w.__worldV2.buriedBySeat[s]) || []; let n = 0; for (const k of w[s]) if (k === "し") n++; for (const k of bs) if (k === "し") n++; if (n !== F[s]) return false; } return true; } function sampleWorldGoshi(view, rng) { let F = GOSHI_WMAP.get(view); if (F === undefined) { F = (Array.isArray(view.goshiHolders) && view.goshiHolders.length) ? goshiFixedOf(view, ledgerCount(view)) : {}; if (!Object.keys(F).length) F = null; GOSHI_WMAP.set(view, F); } if (!F) return null; GOSHI_IN = true; try { for (let t = 0; t < GOSHI_TRIES; t++) { const w = sampleWorld(view, rng); if (goshiWorldOk(view, w, F)) { GOSHI_DIAG.redraw++; return w; } } } finally { GOSHI_IN = false; } const unseen = unseenCounts(view.hand, view.hist); let pool = []; for (const k in unseen) for (let i = 0; i < unseen[k]; i++) pool.push(k); const others = SEATS.filter(s => s !== view.seat); const deficit = others.reduce((a, s) => a + view.sizes[s], 0); const slots = hiddenBurySlots(view); if (Math.min(hiddenBurialCount(view.hist), Math.max(0, pool.length - deficit)) !== slots.length || pool.length !== deficit + slots.length) { GOSHI_DIAG.capHit++; return null; } const dSeat = {N: 0, W: 0, S: 0, E: 0}; for (const x of slots) dSeat[x.seat]++; let sumR = 0; for (const s in F) sumR += F[s]; if (pool.filter(k => k === "し").length < sumR) { GOSHI_DIAG.capHit++; return null; } for (let i = 0; i < sumR; i++) pool.splice(pool.indexOf("し"), 1); const hand = {}, bur = {N: [], W: [], S: [], E: []}, fixedPos = {N: [], W: [], S: [], E: []}; for (const s of others) hand[s] = []; const bw0 = buryWFor(slots.length); let __bs = 0, __bn = 0; for (const k of pool) if (k !== "し") { __bs += bw0[k]; __bn++; } const beta = __bn && __bs > 0 ? bw0["し"] / (__bs / __bn) : 1; for (const s in F) { const r = F[s], size = view.sizes[s], d = dSeat[s]; const hs = []; let tw = 0; for (let h = Math.max(0, r - d); h <= Math.min(r, size); h++) { const w = __gC(size, h) * __gC(d, r - h) * Math.pow(beta, r - h); hs.push([h, w]); tw += w; } if (!(tw > 0)) { GOSHI_DIAG.capHit++; return null; } let u = rng() * tw, h = hs[hs.length - 1][0]; for (const [hh, w] of hs) { u -= w; if (u <= 0) { h = hh; break; } } for (let i = 0; i < h; i++) hand[s].push("し"); const pos = []; for (let i = 0; i < d; i++) pos.push(i); shuffle(pos, rng); fixedPos[s] = pos.slice(0, r - h); } const bw = buryWFor(slots.length); const idxIn = {N: 0, W: 0, S: 0, E: 0}; for (const x of slots) { const t = x.seat, j = idxIn[t]++; if (fixedPos[t].includes(j)) { bur[t].push("し"); continue; } const ok = k => !(t in F && k === "し"); let tw = 0; const ws = pool.map(k => { const w = ok(k) ? bw[k] : 0; tw += w; return w; }); if (!(tw > 0)) { GOSHI_DIAG.capHit++; return null; } let u = rng() * tw, idx = -1; for (let i = 0; i < ws.length; i++) { if (!ws[i]) continue; idx = i; u -= ws[i]; if (u <= 0) break; } bur[t].push(pool[idx]); pool.splice(idx, 1); } shuffle(pool, rng); for (const s in F) { const need = view.sizes[s] - hand[s].length; for (let i = 0; i < pool.length && hand[s].length < view.sizes[s]; ) { if (pool[i] !== "し") { hand[s].push(pool[i]); pool.splice(i, 1); } else i++; } if (hand[s].length !== view.sizes[s] || need < 0) { GOSHI_DIAG.capHit++; return null; } shuffle(hand[s], rng); } let p = 0; for (const s of others) if (!(s in F)) { hand[s] = pool.slice(p, p + view.sizes[s]); p += view.sizes[s]; } if (p !== pool.length) { GOSHI_DIAG.capHit++; return null; } GOSHI_DIAG.preplace++; return attachWorldV2(hand, bur); } var PASSCAL = 1; function setPassCal(n) { PASSCAL = n | 0; } var PASS_COMB = 0; function setPassComb(n) { PASS_COMB = n | 0; } var PASS_LR_TAB = {"8f": {"金": 0.22, "銀": 0.20, "馬": 0.21}, "67": {"し": 0.135, "香": 0.19, "金": 0.29, "銀": 0.28, "馬": 0.29, "角": 0.12, "飛": 0.08}, "45": {"し": 0.076, "香": 0.11, "金": 0.12, "銀": 0.11, "馬": 0.12, "角": 0.054, "飛": 0.079}}; function passLR(k, hl, first) { const b = hl === 8 ? (first ? "8f" : null) : (hl >= 6 ? "67" : hl >= 4 ? "45" : null); if (!b) return 0; const v = PASS_LR_TAB[b][k]; return v == null ? 0 : v; } var __P4B_D = 0, P4B_C = 1; function setP4bC(n) { P4B_C = n ? 1 : 0; } function p4bTarget(view) { const h = view.hist; if (!h || h.length !== 2) return false; const p = view.parent; if (h[0].seat !== p || h[0].act !== "bury" || h[1].seat !== p || h[1].act !== "attack") return false; const a = h[1].koma; if (a !== "金" && a !== "銀" && a !== "馬") return false; if (view.pending !== a || view.attacker !== p || nextSeat(p) !== view.seat) return false; if (view.hand.length !== 8 || view.hand.includes("王")) return false; return view.hand.filter(k => k === a).length === 1; } function p4bC(st, seat, opts, base) { if (st.phase !== "respond" || st.actor !== seat) return base; const view = makeView(st, seat); if (!p4bTarget(view)) return base; const o = opts || {}; if (o.noMC || !o.mc) return base; const attack = view.pending; if (!(base && base.type === "receive" && base.koma === attack && base.src === "rule")) return base; const r = mcDecideReceive(st, seat, view, attack, Object.assign({}, o, {mcDets: 96, dd: false, __cands: [null, attack], __pairs: true})); if (!r || r.usedDD || !r.pair) return base; const d = r.pair, tot = d.n + d.missing; if (d.n < 16 || (tot > 0 && d.missing / tot > 0.1)) return base; return (d.mean > 0) ? {type: "pass", src: "mc", why: "MC評価 — 受けずに通す（パス−同駒受け +" + d.mean.toFixed(3) + "・" + d.n + "決定化）"} : base; } function policyAction(st, seat, opts) { __P4B_D++; try { const b0 = policyActionCore(st, seat, opts); const b = (__P4B_D === 1 && P4B_C) ? p4bC(st, seat, opts, b0) : b0; return (__P4B_D === 1 && opts && opts.style) ? styleAdjust(st, seat, opts, b) : b; } finally { __P4B_D--; } }   /* v248.0 SY: 強いAI の派生型（連携型・堅実型・勝負型）。一番上の攻めの判断だけ、通常の手を基準に同じ世界で比べ、推定の勝ちやすさが通常より大きく落ちないと確かめた候補の中から副評価で選ぶ。opts.style が無ければ今までと同じ */ var STYLE_ON = 1; var STYLE_CFG = {eps: 0.01, nExp: 32, nConf: 128, alpha: 0.2, maxAlt: 2, tailMin: 20, sig: 0.05, boot: 400, expSlack: 0.02}; var STYLE_DIAG = {calls: 0, fired: 0, kept: 0, ms: 0, skip: {}, by: {}}; var STYLE_SET = {cooperative: 1, solid: 1, bold: 1}; var STYLE_PROT = {solver: 1, solverDom: 1, solverRead: 1, solverTeam: 1, forced: 1}; function setStyleOn(n) { STYLE_ON = n ? 1 : 0; return STYLE_ON; } function setStyleCfg(o) { if (o) for (const k in o) if (k in STYLE_CFG && Number.isFinite(+o[k])) STYLE_CFG[k] = +o[k]; return Object.assign({}, STYLE_CFG); } function styleDiag(reset) { const d = JSON.parse(JSON.stringify(STYLE_DIAG)); if (reset) { STYLE_DIAG.calls = 0; STYLE_DIAG.fired = 0; STYLE_DIAG.kept = 0; STYLE_DIAG.ms = 0; STYLE_DIAG.skip = {}; STYLE_DIAG.by = {}; } return d; } function _styKeep(r) { STYLE_DIAG.skip[r] = (STYLE_DIAG.skip[r] || 0) + 1; return null; } function _styOutcome(st, seat, sampled, koma) { const sim = cloneStateForRollout(st, seat, sampled); const res = rollout(sim, seat, {type: "attack", koma: koma}, {noMC: true, solver: false}); if (!res || typeof res !== "object") return null; const ms = st.matchScores || {NS: 0, EW: 0}, myT = team(seat), opT = myT === "NS" ? "EW" : "NS"; const a = ms[myT] || 0, b = ms[opT] || 0; let W; if (res.draw) { W = matchEquity(a, b, res.nextParent ? team(res.nextParent) === myT : true, st.matchTarget); } else { if (res.winner == null) return null; const pts = Number.isFinite(res.pts) ? res.pts : 0; W = team(res.winner) === myT ? matchEquity(a + pts, b, true, st.matchTarget) : matchEquity(a, b + pts, false, st.matchTarget); } if (!Number.isFinite(W)) return null; return {W: W, pw: (!res.draw && res.winner === partnerOf(seat)) ? 1 : 0, dec: W >= 1 ? 1 : 0}; } function _styEval(st, seat, view, cands, n, rng, wc, o) { const rows = cands.map(() => []); for (let i = 0; i < n; i++) { const w = wc ? sampleWorldW(view, rng, wc, o.wLambda || 0.2, o.wTries || 6) : sampleWorld(view, rng); for (let j = 0; j < cands.length; j++) { const r = _styOutcome(st, seat, w, cands[j]); if (!r) return null; rows[j].push(r); } } return rows; } function _styMean(x) { let s = 0; for (const v of x) s += v; return x.length ? s / x.length : 0; } function _stySe(x) { const n = x.length; if (n < 2) return Infinity; const m = _styMean(x); let s = 0; for (const v of x) s += (v - m) * (v - m); return Math.sqrt(s / (n - 1) / n); } function _styZ(p) { const t = Math.sqrt(-2 * Math.log(p)); return t - (2.515517 + 0.802853 * t + 0.010328 * t * t) / (1 + 1.432788 * t + 0.189269 * t * t + 0.001308 * t * t * t); } function _styTail(W, alpha, up) { const s = W.slice().sort((x, y) => up ? y - x : x - y); const k = Math.max(1, Math.ceil(alpha * s.length)); let t = 0; for (let i = 0; i < k; i++) t += s[i]; return t / k; } function _styMetric(style, R) { const W = R.map(r => r.W); if (style === "cooperative") return _styMean(R.map(r => r.pw)); if (style === "solid") return _styTail(W, STYLE_CFG.alpha, false); return _styMean(R.map(r => r.dec)) * 10 + _styTail(W, STYLE_CFG.alpha, true); } function _styBootLow(R0, Ra, f, q, rng) { const n = R0.length, B = STYLE_CFG.boot | 0, ds = []; for (let b = 0; b < B; b++) { const i0 = [], ia = []; for (let i = 0; i < n; i++) { const j = Math.floor(rng() * n); i0.push(R0[j].W); ia.push(Ra[j].W); } ds.push(f(ia) - f(i0)); } ds.sort((x, y) => x - y); return ds[Math.max(0, Math.floor(q * B) - 1)]; } function _styBenefit(style, R0, Ra, z, q, rng) { if (style === "cooperative") { const e = Ra.map((r, i) => r.pw - R0[i].pw); return {ok: _styMean(e) - z * _stySe(e) > 0, est: _styMean(e)}; } if (style === "solid") { const lo = _styBootLow(R0, Ra, W => _styTail(W, STYLE_CFG.alpha, false), q, rng); return {ok: lo > 0, est: _styTail(Ra.map(r => r.W), STYLE_CFG.alpha, false) - _styTail(R0.map(r => r.W), STYLE_CFG.alpha, false)}; } const e = Ra.map((r, i) => r.dec - R0[i].dec); if (e.some(v => v !== 0)) return {ok: _styMean(e) - z * _stySe(e) > 0, est: _styMean(e), lv: 1}; const lo = _styBootLow(R0, Ra, W => _styTail(W, STYLE_CFG.alpha, true), q, rng); return {ok: lo > 0, est: _styTail(Ra.map(r => r.W), STYLE_CFG.alpha, true) - _styTail(R0.map(r => r.W), STYLE_CFG.alpha, true), lv: 2}; } var STYLE_WHY = {cooperative: "連携型 — 勝ちやすさが近い中で、相方の上がりにつながる手", solid: "堅実型 — 勝ちやすさが近い中で、不利な展開の損を抑える手", bold: "勝負型 — 勝ちやすさが近い中で、試合を決める・大きく好転する手"}; function styleAdjust(st, seat, o, b) { const style = o && o.style; if (!STYLE_ON || !STYLE_SET[style]) return b; if (!b || b.type !== "attack" || st.phase !== "attack" || st.actor !== seat) return b; STYLE_DIAG.calls++; const by = STYLE_DIAG.by[style] || (STYLE_DIAG.by[style] = {calls: 0, fired: 0}); by.calls++; const t0 = Date.now(); try { const r = _styCore(st, seat, o, b, style); if (r) { STYLE_DIAG.fired++; by.fired++; return r; } STYLE_DIAG.kept++; return b; } catch { _styKeep("error"); STYLE_DIAG.kept++; return b; } finally { STYLE_DIAG.ms += Date.now() - t0; } } function _styCore(st, seat, o, b, style) { if (!o.mc || o.noMC || o.naive) return _styKeep("noMC"); if (STYLE_PROT[b.src]) return _styKeep("proof_lock"); if (st.solverCache && st.solverCache[seat]) return _styKeep("proof_lock"); const hand = st.hands[seat]; if (hand.length < 2) return _styKeep("last"); const view = makeView(st, seat); const cands = legalAttacks(hand, view.hist, seat).filter((k, i, A) => A.indexOf(k) === i); if (cands.length < 2 || cands.indexOf(b.koma) < 0) return _styKeep("single"); const ms = st.matchScores || {NS: 0, EW: 0}, T = (st.matchTarget === 100 || st.matchTarget === 300) ? st.matchTarget : 150; const myT = team(seat); const a0 = b.koma, alts = cands.filter(k => k !== a0), all = [a0].concat(alts); const seed = ((o.mcSeed || 1) * 2654435761 ^ (st.history.length * 40503) ^ (SEATS.indexOf(seat) * 97) ^ 0x5717e) >>> 0; const rngE = mulberry32(seed + 1), rngC = mulberry32(seed + 7), rngB = mulberry32(seed + 13); const wc = o.wSample ? makePassEvCache(view, (SAMPLER_UNIFY & 2) !== 0) : null; const E = _styEval(st, seat, view, all, STYLE_CFG.nExp | 0, rngE, wc, o); if (!E) return _styKeep("incomplete"); const m0 = _styMetric(style, E[0]), W0 = E[0].map(r => r.W); const short = []; for (let j = 1; j < all.length; j++) { const loss = _styMean(W0.map((w, i) => w - E[j][i].W)); const mj = _styMetric(style, E[j]); if (loss <= STYLE_CFG.expSlack && mj > m0) short.push({k: all[j], m: mj}); } if (!short.length) return _styKeep("noCand"); short.sort((x, y) => y.m - x.m); const pick = short.slice(0, STYLE_CFG.maxAlt | 0).map(x => x.k); const C = _styEval(st, seat, view, [a0].concat(pick), STYLE_CFG.nConf | 0, rngC, wc, o); if (!C) return _styKeep("incomplete"); const q = STYLE_CFG.sig / pick.length, z = _styZ(q); if (style !== "cooperative" && Math.ceil(STYLE_CFG.alpha * C[0].length) < STYLE_CFG.tailMin) return _styKeep("tail"); let best = null; for (let j = 1; j < C.length; j++) { const d = C[0].map((r, i) => r.W - C[j][i].W); const U = _styMean(d) + z * _stySe(d); if (!(U <= STYLE_CFG.eps)) continue; const bf = _styBenefit(style, C[0], C[j], z, q, rngB); if (!bf.ok) continue; const lv = bf.lv || 0; if (!best || lv < best.lv || (lv === best.lv && bf.est > best.est)) best = {k: pick[j - 1], est: bf.est, U: U, dW: -_styMean(d), lv: lv}; }   /* v249.0 SY2: 勝負型は決着の改善（lv1）を上側の改善（lv2）より先にし、同じ lv の中だけで比べる */ if (!best) return _styKeep("gate"); if (hand.indexOf(best.k) < 0 || legalAttacks(hand, view.hist, seat).indexOf(best.k) < 0) return _styKeep("illegal"); return {type: "attack", koma: best.k, src: "mc", why: STYLE_WHY[style] + "（基準の手 " + a0 + "・推定の勝ちやすさの差 " + (best.dW * 100).toFixed(1) + " ポイント）", style: {style: style, base: a0, U: best.U, dW: best.dW, est: best.est, lv: best.lv, n: C[0].length, ms: T, sc: [ms[myT] || 0, ms[myT === "NS" ? "EW" : "NS"] || 0]}}; } function policyActionCore(st, seat, opts) {   /* v226.0 P4B: 親の最初の金銀馬への第 1 応答（8 枚・王 0・同駒 1 枚）でパスと同駒受けを MC で比べる（一番上の判断だけ） */
    const o = opts || {};
    const view = makeView(st, seat);
    if (st.phase === "bury") {
      if (o.naive)
        return {type: "bury", koma: view.hand[Math.floor(Math.random() * view.hand.length)], src: "naive"};
      if (o.solver !== false) {
        // worst-caseで真に保証される上がりを最優先 (「確実」表記はこの場合のみ)
        const unseenW = unseenCounts(view.hand, view.hist);
        const kingOkW = checkKingAtkOk(view.hand, unseenW);
        let srW = solveWin(view.hand, true, null, unseenW, kingOkW);
        srW = hideOuLead(srW, view.hand, view.hist, f => view.hand.includes(f),
                         ban => solveWin(view.hand, true, null, unseenW, kingOkW, ban));
        // 支配局面の点数最大化(賭け): 王王保持＋敵が受けられない王切り不可駒を埋め駒に、高得点線を優先。
        if (DOMINANCE_MAXPTS && view.hand.filter(k => k === "王").length === 2) {
          const safe = enemyNoRecvUncut(seat, view.hist, unseenW);
          if (safe.size) {
            const unseenD = Object.assign({}, unseenW);
            for (const X of safe) unseenD[X] = 0;
            let srD = solveWin(view.hand, true, null, unseenD, checkKingAtkOk(view.hand, unseenD));
            if (srD && view.hand.includes(srD.first) && (!srW || srD.score > srW.score) && !(srW && view.hand.includes(srW.first) && st.matchScores && Number.isFinite(st.matchScores[team(seat)]) && Number.isFinite(st.matchTarget) && st.matchTarget > 0 && st.matchScores[team(seat)] + srW.score >= st.matchTarget && shiProtoCertainOk(view, srW, "bury", st)) && shiProtoPlanOk(view, srD, "bury", st)) {   /* v225.0 P0: 確定の上がり(srW)の点でマッチが決まるなら、推定の高い筋(solverDom)より先に確定の筋を返す。点・先取点が数でなければ今までどおり(0 対 0 は有効) */
              st.solverCache[seat] = {k: srD.second, c: false, n: st.history.length, f: srD.first};
              return {type: "bury", koma: srD.first, src: "solverDom",
                      why: "支配局面 — 敵は" + [...safe].join("") + "を受けられない公算大。王王を温存し" + srD.score + "点狙い（ほぼ確実）"};
            }
          }
        }
        if (srW && view.hand.includes(srW.first) && shiProtoCertainOk(view, srW, "bury", st)) {
          st.solverCache[seat] = {k: srW.second, c: true, n: st.history.length, f: srW.first};
          return {type: "bury", koma: srW.first, src: "solver",
                  why: "Solver — " + srW.score + "点の確実な上がり手順を読み切り"};
        }
        // 敵の受け筋から駒位置を特定 (王切り強証拠) — 定石受けなら確定の上がり筋
        const unseenR = unseenMinusEnemyNoRecv(unseenW, seat, view.hist);
        if (unseenR !== unseenW) {
          const kingOkR = checkKingAtkOk(view.hand, unseenR);
          let srR = solveWin(view.hand, true, null, unseenR, kingOkR);
          srR = hideOuLead(srR, view.hand, view.hist, f => view.hand.includes(f),
                           ban => solveWin(view.hand, true, null, unseenR, kingOkR, ban));
          if (srR && view.hand.includes(srR.first) && shiProtoPlanOk(view, srR, "bury", st)) {
            st.solverCache[seat] = {k: srR.second, c: true, n: st.history.length, f: srR.first};
            return {type: "bury", koma: srR.first, src: "solverRead",
                    why: "Solver — " + srR.score + "点の上がり手順を読み切り（敵の受け筋から駒位置を特定・定石受けなら確定）"};
          }
        }
        // worst-caseで無ければ相方の連携前提で探索 (チーム戦略・プレイは残すが表記は正直に)
        // build v108(段階3): 楽観的な相方保有の控除を枚数読み(硬い制約/高確信度)でゲートし、
        // 危険な中間攻めは敵の受け確率で再探索・プラン破棄する(第4局#30型の事故対策)。
        const LBury = komaLedgerMaybeRefine(st, seat, view, komaLedger(view), o);   // build v110/111: 終盤はbeliefMCで精緻化(noMC=rollout内は不発動)
        const unseenB = unseenMinusPartnerLedger(unseenCounts(view.hand, view.hist), seat, view.hist, LBury);
        let sr = solveWin(view.hand, true, null, unseenB, checkKingAtkOk(view.hand, unseenB));
        if (sr && view.hand.includes(sr.first)) {
          let risk = COUNT_GATE ? planRisk(LBury, seat, sr) : 0;
          if (COUNT_GATE && risk > COUNT_PLAN_RISK) {
            const alt = solveWin(view.hand, true, null, unseenB, checkKingAtkOk(view.hand, unseenB), sr.second);
            const altRisk = alt ? planRisk(LBury, seat, alt) : 1;
            if (alt && view.hand.includes(alt.first) && altRisk < risk - 0.15 && alt.score >= sr.score - 10) { sr = alt; risk = altRisk; }
            else if (risk > COUNT_PLAN_RISK) sr = null;
          }
        }
        if (sr && view.hand.includes(sr.first) && shiProtoPlanOk(view, sr, "bury", st)) {
          st.solverCache[seat] = {k: sr.second, c: false, n: st.history.length, f: sr.first};
          const pTxt = COUNT_GATE
            ? "（相方の" + sr.second + "保持推定" + Math.round((((LBury.pHold[partnerOf(seat)] || {})[sr.second]) || 0) * 100) + "%・" + recvRiskText(LBury, seat, sr.second, planRisk(LBury, seat, sr)) + "・枚数読み）"
            : "（相方の連携前提・確定ではない）";
          return {type: "bury", koma: sr.first, src: "solverTeam",
                  why: "Solver — " + sr.score + "点の上がり筋" + pTxt};
        }
      }
      const bc = buryChoice(view, st, o);
      return {type: "bury", koma: bc.koma, src: bc.src || "rule", why: bc.why};
    }
    if (st.phase === "attack") {
      const _rv = st.solverCache[seat], _rl = st.history[st.history.length - 1];
      const cachedObj = (_rv && _rv.n === st.history.length - 1 && _rl && _rl.seat === seat && (_rl.act === "bury" || _rl.act === "receive") && _rl.koma === _rv.f) ? _rv : undefined;
      const cached = cachedObj && cachedObj.k;
      if (cached && view.hand.includes(cached)) {
        let ck = cached;
        if (ck === "王" && !canAttackKing(view.hand, view.hist, seat)) {
          const nonOu = view.hand.filter(k => k !== "王");
          if (nonOu.length) ck = safeNonOu(view.hand, view.hist, seat);   // Python準拠矯正(敵露呈香/し回避)
        }
        // 王2枚の秘匿: 1巡目の王攻めは worst-case確定勝ち(真の「上がるな」合図)のときのみ許可。
        // 非確定(相方連携前提)なら王ペアを漏らさずプラン破棄→通常選択(attackCandidatesが1巡目王除外)。
        if (!(ck === "王" && isFirstRound(view.hist) && !(cachedObj && cachedObj.c)))
          return {type: "attack", koma: ck, src: "solver", why: ck === cached ? "Solverプランの続行" : "Solverの予約は王 — 今は王で攻められないので" + ck + "で攻める"};
      }
      if (o.naive) {
        const la = legalAttacks(view.hand, view.hist, seat);
        return {type: "attack", koma: la[Math.floor(Math.random() * la.length)], src: "naive"};
      }
      if (o.solver !== false && view.hand.length >= 3) { const _uA = unseenCounts(view.hand, view.hist); const _sA = solveAttackTurn(view.hand, _uA, checkKingAtkOk(view.hand, _uA)); if (_sA && view.hand.includes(_sA.first) && legalAttacks(view.hand, view.hist, seat).includes(_sA.first) && !(_sA.first === "王" && isFirstRound(view.hist)) && shiProtoCertainOk(view, {first: null, second: _sA.first, score: _sA.score}, "attack", st)) return {type: "attack", koma: _sA.first, src: "solver", why: "Solver — " + _sA.score + "点の確実な上がり手順を読み切り"}; }   /* v220.51 SAT: 控えが無い攻め番でも確定上がりを探す(C-07 の門つき) */   const ac = attackChoice(st, seat, view, o);
      let koma = ac.koma;
      if (koma === "王" && !canAttackKing(view.hand, view.hist, seat)) {
        const nonOu = view.hand.filter(k => k !== "王");
        if (nonOu.length) koma = safeNonOu(view.hand, view.hist, seat);   // Python準拠矯正(敵露呈香/し回避)
      }
      return {type: "attack", koma, src: ac.src || "rule", why: ac.why};
    }
    if (st.phase === "respond") {
      const attack = st.pendingAttack;
      const isPartnerAtk = team(st.attacker) === team(seat);
      const lr = legalReceives(view.hand, attack);
      if (!lr.length) return {type: "pass", src: "forced", why: "受け駒なし"};
      if (o.naive) {
        const cands = [null, ...lr];
        const c = cands[Math.floor(Math.random() * cands.length)];
        return c ? {type: "receive", koma: c, src: "naive"} : {type: "pass", src: "naive"};
      }
      // 【拡張】上がり譲り (DEFER): 相方の確定上がりが自分の上がりより高ければパスで譲る。
      // 条件: 自分=手駒2(受け→残1攻め=確定上がり) / 攻め手=相方かつ残2枚(流れ→伏せ+最終攻め=確定上がり)
      //       / 自分の後の応答者(敵2人)がこの攻めを受けられない(チーム補正カウントで確定)
      //       / 相方の想定上がり点(打ち止めのし合図→王50点・鮮度ガード付) > 自分の上がり点
      if (ouOn(seat) && view.hand.length === 2 && isPartnerAtk) {
        const partner = st.attacker;
        let myBest = -1;
        for (const r of lr) {
          const rest = view.hand.slice();
          rest.splice(rest.indexOf(r), 1);
          myBest = Math.max(myBest, POINTS[rest[0]] || 0);
        }
        let pf = 0;
        if (partnerSignaledOu(view.hist, partner) && ouTrust(partner) >= TRUST_DEFER &&
            !view.hist.some(h => h.seat === partner && h.koma === "王"))
          pf = 50;                                    // 王持ち合図(高信頼)かつ王を未消費
        const pSize = view.sizes ? view.sizes[partner]
                                 : (st.hands[partner] || []).length;
        if (pf > myBest && pSize === 2) {
          const un = unseenCounts(view.hand, view.hist);   // v96: 変種2と同じ生の未見(相方控除しない・過剰譲り防止)
          const enemySafe = (un[attack] || 0) <= 0 &&
                            (UNCUTTABLE.has(attack) || (un["王"] || 0) <= 0);
          if (enemySafe && YIELD_MATCH_GUARD === 1 && certainWinsMatch(st, seat, myBest) && !certainWinsMatch(st, seat, POINTS["し"])) { const ygK = lr.find(r => { const x = view.hand.slice(); x.splice(x.indexOf(r), 1); return (POINTS[x[0]] || 0) === myBest; }); if (ygK) { YIELD_MATCH_DIAG.n++; return {type: "receive", koma: ygK, src: "rule", why: `上がり譲りをしない — 自分の上がり(${myBest}点)で試合が決まる。相方の上がり点は合図だけで確かでない`}; } }   /* v247.0 YG: 試合が決まる確定上がりは、合図だけを根拠に譲らない */ if (enemySafe)
            return {type: "pass", src: "rule",
                    why: `上がり譲り — 相方の王上がり(50点)を優先 (自分は${myBest}点)`};
        }
      }
      // 【拡張】上がり譲り(公開王攻め版): 相方が現に王を攻めて盤面支配し上がり間近のとき受けずに譲る。
      //   符丁(ouOn)非依存・観測+演繹のみ。安全側に厳しく限定 (自分=手駒2 / 攻め手=相方残2 / この攻めを敵が受け不能):
      //   (1)王ペア演繹成立(相方が盤面初出の王を攻めた=王2枚保有→第2の王で王上がり50点確定・敵に王無し)
      //      → 50点 > 自分の上がり点 なら譲る (例: 自分20点でも相方50点に譲る)。
      //   (2)それ以外で王攻め盤面支配(敵に王なし) → 自分=最低点(し10)のときのみ譲る (相方は必ず10点以上)。
      if (view.hand.length === 2 && isPartnerAtk) {
        const partner2 = st.attacker;
        let myBest2 = -1;
        for (const r of lr) {
          const rest2 = view.hand.slice();
          rest2.splice(rest2.indexOf(r), 1);
          myBest2 = Math.max(myBest2, POINTS[rest2[0]] || 0);
        }
        const pSize2 = view.sizes ? view.sizes[partner2]
                                  : (st.hands[partner2] || []).length;
        const partnerOuAtk = view.hist.some(h => h.seat === partner2 && h.act === "attack" && h.koma === "王");
        const pairWin = partnerOuPairWin(view.hist, partner2, seat, view.hand);
        if (pSize2 === 2 && (partnerOuAtk || pairWin)) {
          // 生の未見(相方控除しない)で判定 — 未見の王/受け駒が敵にある可能性を保守的に排除(過剰譲り防止)
          const un2 = unseenCounts(view.hand, view.hist);
          // 王ペア演繹成立なら第2の王は相方が握る=敵に王無しが確定。それ以外は生未見で保守判定。
          const enemyNoKing = pairWin ? true : (un2["王"] || 0) <= 0;
          const enemyCantRecv = (un2[attack] || 0) <= 0 && (UNCUTTABLE.has(attack) || enemyNoKing);
          // 相方の想定上がり点 pf2: 王ペア=王上がり50点(確定) / 王攻め支配のみ=最低保証10点(し下限)
          const pf2 = pairWin ? POINTS["王"] : POINTS["し"];
          // 譲り条件: 王ペアは「50点>自分の上がり」/ 王攻め支配のみは従来どおり「自分=最低点10」に限定(安全側)
          const beats = pairWin ? (pf2 > myBest2) : (myBest2 === POINTS["し"]);
          const partnerControl = pairWin || (partnerOuAtk && enemyNoKing);
          if (beats && partnerControl && enemyCantRecv)
            return {type: "pass", src: "rule",
                    why: pairWin
                      ? `上がり譲り — 相方が王上がり(${pf2}点)を握り盤面支配。自分${myBest2}点のため相方の上がりを通す`
                      : `上がり譲り — 相方が王攻めで盤面支配。自分は最低${myBest2}点のため相方の上がりを通す`};
        }
      }
      // Solver: 受けて確実に上がれるなら最優先 (味方の攻めでも — Python準拠)
      if (o.solver !== false) {
        // worst-caseで真に保証される上がりを最優先 (「確実」表記はこの場合のみ)
        const unseenW = unseenCounts(view.hand, view.hist);
        const kingOkRW = checkKingAtkOk(view.hand, unseenW);
        let srW = solveWin(view.hand, false, attack, unseenW, kingOkRW);
        srW = hideOuLead(srW, view.hand, view.hist, f => lr.includes(f),
                         ban => solveWin(view.hand, false, attack, unseenW, kingOkRW, ban));
        if (srW && lr.includes(srW.first) && shiProtoCertainOk(view, srW, "respond", st) && shiProtoC18Ok(view, srW, attack, st, o)) {
          st.solverCache[seat] = {k: srW.second, c: true, n: st.history.length, f: srW.first};
          return {type: "receive", koma: srW.first, src: "solver",
                  why: "Solver — 受けて" + srW.score + "点の確実な上がり手順"};
        }
        const unseenRR = unseenMinusEnemyNoRecv(unseenW, seat, view.hist);
        if (unseenRR !== unseenW) {
          const kingOkRR = checkKingAtkOk(view.hand, unseenRR);
          let srRR = solveWin(view.hand, false, attack, unseenRR, kingOkRR);
          srRR = hideOuLead(srRR, view.hand, view.hist, f => lr.includes(f),
                            ban => solveWin(view.hand, false, attack, unseenRR, kingOkRR, ban));
          if (srRR && lr.includes(srRR.first) && shiProtoPlanOk(view, srRR, "respond", st) && (SHI_PROTO < 4 || shiProtoC18OkNC(view, srRR, attack, st, o))) {   // build v220.2(H8・E-5・rev.4): C-18 ゲートを solverRead 経路にも適用(段4限定)
            st.solverCache[seat] = {k: srRR.second, c: true, n: st.history.length, f: srRR.first};
            return {type: "receive", koma: srRR.first, src: "solverRead",
                    why: "Solver — 受けて" + srRR.score + "点の上がり手順（敵の受け筋から駒位置を特定・定石受けなら確定）"};
          }
        }
        // build v108(段階3): buryフェーズと同様、枚数読みでゲート+リスク再探索する。
        const LResp = komaLedgerMaybeRefine(st, seat, view, komaLedger(view), o);   // build v110/111: 終盤はbeliefMCで精緻化(noMC=rollout内は不発動)
        const unseen = unseenMinusPartnerLedger(unseenCounts(view.hand, view.hist), seat, view.hist, LResp);
        let sr = solveWin(view.hand, false, attack, unseen, checkKingAtkOk(view.hand, unseen));
        if (sr && lr.includes(sr.first) && (SHI_PROTO < 4 || shiProtoC18OkNC(view, sr, attack, st, o))) {   // build v220.2(H8・E-5・rev.4): C-18 ゲートを solverTeam の枚数読み再探索の手前にも適用(計画rev.3 §12-3・ゲート無しの方。段4限定)
          let risk = COUNT_GATE ? planRisk(LResp, seat, sr) : 0;
          if (COUNT_GATE && risk > COUNT_PLAN_RISK) {
            const alt = solveWin(view.hand, false, attack, unseen, checkKingAtkOk(view.hand, unseen), sr.second);
            const altRisk = alt ? planRisk(LResp, seat, alt) : 1;
            if (alt && lr.includes(alt.first) && altRisk < risk - 0.15 && alt.score >= sr.score - 10) { sr = alt; risk = altRisk; }
            else if (risk > COUNT_PLAN_RISK) sr = null;
          }
        }
        if (sr && lr.includes(sr.first) && shiProtoPlanOk(view, sr, "respond", st) && (SHI_PROTO < 4 || shiProtoC18OkNC(view, sr, attack, st, o))) {   // build v220.2(H8・E-5・rev.4): C-18 ゲートを solverTeam 経路にも適用(計画rev.3 §12-3・shiProtoPlanOk 付きの方。段4限定)
          st.solverCache[seat] = {k: sr.second, c: false, n: st.history.length, f: sr.first};
          const pTxt = COUNT_GATE
            ? "（相方の" + sr.second + "保持推定" + Math.round((((LResp.pHold[partnerOf(seat)] || {})[sr.second]) || 0) * 100) + "%・" + recvRiskText(LResp, seat, sr.second, planRisk(LResp, seat, sr)) + "・枚数読み）"
            : "（相方の連携前提・確定ではない）";
          return {type: "receive", koma: sr.first, src: "solverTeam",
                  why: "Solver — 受けて" + sr.score + "点の上がり筋" + pTxt};
        }
      }
      // build v220.0(C-10・SHI_PROTO ≥ 2): コミット中の敵の非し攻めは、し以外の受け駒があれば受けて手番を取り返し し で攻め続ける
      //   (受けMC の「なし」より上位・C-16)。同駒(非王)を優先し、他に無ければ王で受ける(王の出し惜しみをしない・K-6)。
      //   確定 Solver(受けて N 点の確実)と (1) を通った solverTeam はこの規則より上位。し攻め中でない席・し を持たない席では不発。
      // build v220.1(C-05 K-9/K-17・C-18・SHI_PROTO >= 3): 相方の し攻めへの応答を条文で決める(受けMC・flowbackYieldPass・receiveChoice より上位)。
      //   確定 Solver(上の srW。F2 の C-18 ゲートを通ったもの)はこの規則より上位。
      {
        const _r3 = shiProtoRespondRule(view, attack, isPartnerAtk, st, o, lr);
        if (_r3) return _r3;
      }
      if (SHI_PROTO >= 2 && !isPartnerAtk && attack !== "し" && view.hand.includes("し") && shiCommitLive(view.hist, seat, st)) {
        const pick = lr.find(k => k !== "王") || lr[0];
        SHI_PROTO_DIAG.recvRule++;
        return {type: "receive", koma: pick, src: "rule", why: "し攻め中の受け(C-10) — し以外の" + pick + "で受けて手番を取り返し、しで攻め続ける"};
      }
      // 受けMC (検証済み構成の軽量版): 敵の攻め×手駒6枚以下×候補2つ以上
      // v96: 相方し攻めは定石パスをMC評価で覆せるようにする(検証報告の主因13件対応)
      // build v113: OU_TAKE_TURN用の_ouTT OR条件は撤去(v111時点の条件に復帰)。
      // 新ouTakeTurnPick自身がmcDecideReceiveを固定optsで直接呼びmargin基準で判断するため、
      // ここで先にMCを走らせて生pickをそのまま採用すると二重評価かつmargin基準を迂回してしまう。
      // 味方の非し攻めは、1巡目でなく後ろの敵が残り2枚以下(手駒6枚以下)のときこのゲートで受けMCに掛け(v220.54 PRB)、ほかは素通りしreceiveChoice内のouTakeTurnPickが処理する。
      const mcGateOn = !o.noMC && (o.mc || RULE_LEVEL === 0) &&
          (RULE_LEVEL === 0 || ((!isPartnerAtk || attack === "し" || (!isFirstRound(view.hist) && view.sizes[nextSeat(seat)] <= 2)) && (view.hand.length <= 6 || (MC_GATE_EARLY_REACH === 1 && isPartnerAtk && attack !== "し" && !isFirstRound(view.hist) && view.sizes[nextSeat(seat)] <= 2))));   /* v220.54 PRB: 相方の攻めでも、後ろの敵がリーチなら受けの MC で比べる */
      // 【相方上がり通し・上位化】(build v188) REVIEW_REPORT_相方上がり通し_し受け誤り_
      // build_v187_Opus5.md §4-2。「相方(攻め手)が残2枚なら、この攻めが流れた時点で
      // advance()がphase="bury"へ遷移し伏せ1+攻め1=確定上がり」はエンジン実装から演繹
      // できる構造的事実であり、評価差が±0.02で揺れる探索層(matchEq+dd)の下位に置く
      // べきものではない。受けMCゲートが動く決定に限って先に判定し、発火時のみ即パスを
      // 返す(非発火時は従来どおりMCへ進むため、挙動が変わる決定集合は「MCゲート該当
      // かつ ガード発火」の厳密な部分集合)。build v96由来のタイブレーク(この下のMC分岐
      // 内、isPartnerAtk&&attack==="し"&&margin<0.10の条件式)には一切触れない — 過去の
      // A/B調整を壊さないため。mcGateOnを先に見ることでロールアウト内({noMC:true}固定・
      // rollout()の全呼出元が該当)では本ゲートが1度も評価されず、探索コストは増えない。
      if (FLOWBACK_PREMC && mcGateOn) {
        const fyU = flowbackYieldPass(view, attack, isPartnerAtk, st, o);
        if (fyU) return {type: "pass", src: "rule", why: fyU.why};
      }
      if (mcGateOn) {
        const r = mcDecideReceive(st, seat, view, attack, o);
        if (r !== undefined) {
          if (r.pick) {
            // [A項] MCが選んだ受け駒を事後評価し、し攻め拒否条件を満たせばintent付与(経路非依存でrejShi連動)
            const intent = receiveRejectShiIntent(view, attack, r.pick, isPartnerAtk) ? {rejectShi: true} : undefined;
            return {type: "receive", koma: r.pick, src: "mc", why: r.note, intent};
          }
          // v96''': 相方し攻め(isPartnerAtk && attack==="し")限定のタイブレーク(コストゼロ・
          // 資源昇格なし。F-1'(dd/mcDets等の自動昇格)は1決定70秒・メモリ0.4〜2.6GBで出荷不可と
          // 判定され撤回済み。F-1''(margin<0.10かつ未見のし>=1のみ)はA/Bで有意悪化(本命
          // -0.580±0.183・帰属-0.585±0.206)のため不採用 — REVIEW_REPORT_v96.md「再々レビュー」
          // 参照)。診断(800配牌・タイブレーク転換候補46件を収集し反実仮想[転換した場合/しない場合]
          // の完局まで比較。beneficial 8件・harmful 17件・neutral 21件)の結果、優先候補
          // (a)応答者のし>=2 (b)相方し攻め進行中(shiStarted) (c)敵最小手駒<=4 は単独では
          // ほぼ判別力がない((a)単独: harmful保持15/17=88%とほぼ無変化。(b)単独: beneficial保持
          // 6/8=75%に対しharmful保持13/17=76%と同率で選別できていない。(c)単独: beneficial
          // 6/8=75%・harmful12/17=70%)。組合せでは(a)&(c)がbeneficial保持6/8=75%を維持したまま
          // harmful保持を10/17=59%まで絞れる最良点(候補(b)を加えた3条件同時=harmful保持は同じ
          // 10/17のままbeneficial保持だけ5/8に低下するため(b)は寄与なしと判断し除外)。この
          // (a)&(c)を最小の追加条件として採用する(deal#128はし2枚・敵最小手駒4で(a)&(c)を
          // 満たす)。受けMCが「なし」と「受し」を区別できない(margin<0.10 = candidateRanking/
          // tempoヒューリスティック/coachと同一の既存「互角」定数の再利用。新設の閾値ではない)、
          // かつ未見のしが1枚以上(unseenCounts)、かつ応答者のし枚数>=2、かつ敵の最小手駒数<=4の
          // 場合に限り、受け側を選ぶ。根拠: MC自身が「区別できない」局面かつ上記データで有害転換の
          // 比率が相対的に低い部分集合に限定した上で、パス側の失敗(敵のし受けによる手番奪取→逆転)は
          // 受け側の失敗(相方の一時的なテンポ損失)より非対称に重い、というSonar検証済みのドメイン
          // 知識でタイを割る。MCが明確な選好を持つ場合(margin>=0.10)は従来どおりMCの判断(なし)に
          // 従う。
          if (isPartnerAtk && attack === "し" && lr.includes("し")) {
            const noneM = r.means.find(x => x.c === null);
            const shiM = r.means.find(x => x.c === "し");
            if (noneM && shiM) {
              const margin = noneM.m - shiM.m;
              const unseenShi = unseenCounts(view.hand, view.hist)["し"] || 0;
              const respShiCount = view.hand.filter(k => k === "し").length;
              const enemies = SEATS.filter(s => team(s) !== team(seat));
              const enemyMinHand = Math.min.apply(null, enemies.map(s => st.hands[s].length));
              if (SHI_PROTO >= 3 && margin < 0.10 && unseenShi >= 1 && respShiCount >= 2 && enemyMinHand <= 4) SHI_PROTO3_DIAG.tieBreakShi++;
              if (SHI_PROTO < 3 && margin < 0.10 && unseenShi >= 1 && respShiCount >= 2 && enemyMinHand <= 4) {   // build v220.1: 段 3 は F3 が先に決着(到達したら診断)
                const intent = receiveRejectShiIntent(view, attack, "し", isPartnerAtk) ? {rejectShi: true} : undefined;
                return {type: "receive", koma: "し", src: "mc",
                        why: "受けMC互角(margin" + margin.toFixed(2) + "<0.10)・未見のし残存(" +
                             unseenShi + "枚)・自し" + respShiCount + "枚・敵最小手駒" + enemyMinHand +
                             " — 敵の手番奪取を防ぐ側で受け", intent};
              }
            }
          }
          return {type: "pass", src: "mc", why: r.note};
        }
      }
      const rc = receiveChoice(view, attack, isPartnerAtk, st, o);
      if (KYO_NEXT_PASS && o && o.mc && !o.noMC && !isPartnerAtk && attack === "香" && rc.koma === "香" && view.hand.length === 8 && view.hand.filter(k => k === "香").length === 1 && typeof rc.why === "string" && rc.why.startsWith("同駒受け") && view.attacker && (SEATS.indexOf(seat) - SEATS.indexOf(view.attacker) + 4) % 4 === 1 && view.hist.filter(h => h.seat === view.attacker && h.act === "attack").length <= 1) { KYO_NEXT_PASS_DIAG.n++; return {type: "pass", src: "rule", why: "香の様子見 — 敵の最初の香の攻めは、すぐ次の番なら1回通して様子を見る"}; }   if (RECV8_OU_VETO && view.hand.length === 8 && !isPartnerAtk && rc.koma === "王" && attack !== "王" && lr.includes("王")) {   // v211: 王切りの局面だけ
        if (o && o.noMC) RECV8_OU_DIAG.rolloutHits++;   // ロールアウト内では発動しない(計数のみ)
        else if (_RECV8_OU_BUSY) RECV8_OU_DIAG.reentry++;
        else if (o.mc || RULE_LEVEL === 0) {
          _RECV8_OU_BUSY = true;
          try {
            RECV8_OU_DIAG.runs++;
            const r = mcDecideReceive(st, seat, view, attack, Object.assign({}, o, {mcDets: RECV8_OU_VETO_DETS, dd: false, __cands: [null, "王"], __pairs: true}));
            if (!r || !r.pair) RECV8_OU_DIAG.pairNull++;
            else {
              if (r.pair.missing) RECV8_OU_DIAG.pairMissing += r.pair.missing;
              if (r.pair.n >= 2 && r.pair.se === 0) RECV8_OU_DIAG.seZero++;
              const __z = (r.pair.n >= 2 && r.pair.mean !== null) ? (r.pair.se > 0 ? r.pair.mean / r.pair.se : (r.pair.mean > 0 ? Infinity : (r.pair.mean === 0 ? 0 : -Infinity))) : null;
              if (r.pair.n >= RECV8_OU_VETO_DETS && r.pair.mean > 0 && __z >= RECV8_OU_VETO_Z) { RECV8_OU_DIAG.pass++; if (r.pair.se === 0) RECV8_OU_DIAG.seZeroPass++; return {type: "pass", src: "mc", why: "王を温存して通す — 王で切るより通したほうが有利"}; }
            }
          } finally { _RECV8_OU_BUSY = false; }
        }
      }
      return (rc.koma && lr.includes(rc.koma))
        ? {type: "receive", koma: rc.koma, src: "rule", why: rc.why, intent: rc.intent}
        : {type: "pass", src: "rule", why: rc.why, intent: rc.intent};
    }
    return {type: "pass"};
  }

  function cloneStateForRollout(st, mySeat, sampled) {
    const hands = {};
    for (const s of SEATS) hands[s] = (s === mySeat ? st.hands[s] : sampled[s]).slice();
    const meta = worldV2Metadata(sampled);
    if (DETERMINIZATION_V2 && worldV2Complete(st, mySeat, meta)) {
      const pos = {N: 0, W: 0, S: 0, E: 0};
      const history = st.history.map(h => {
        if (h.act !== "bury" || h.seat === mySeat) return {seat: h.seat, koma: h.koma, act: h.act};
        const list = meta && meta.buriedBySeat ? meta.buriedBySeat[h.seat] : null;
        const koma = list && pos[h.seat] < list.length ? list[pos[h.seat]++] : null;
        return {seat: h.seat, koma, act: "bury"};
      });
      const board = {N: [], W: [], S: [], E: []};
      for (const h of history) {
        if (h.act === "bury" || h.act === "receive") {
          board[h.seat].push({def: {koma: h.koma, type: h.act}, atk: null});
        } else if (h.act === "attack") {
          const row = board[h.seat];
          let cur = row.length && row[row.length - 1].atk === null ? row[row.length - 1] : null;
          if (!cur) { cur = {def: null, atk: null}; row.push(cur); }
          cur.atk = h.koma;
        }
      }
      return {
        hands, board, history,
        parent: st.parent, actor: st.actor, phase: st.phase,
        attacker: st.attacker, pendingAttack: st.pendingAttack,
        respQueue: st.respQueue.slice(), respIdx: st.respIdx,
        matchScores: st.matchScores, matchTarget: st.matchTarget, solverCache: {},
        rejShi: Object.assign({}, st.rejShi),
        goshiHolders: st.goshiHolders || [],
      };
    }
    return {
      hands,
      board: {N: st.board.N.map(c => ({def: c.def, atk: c.atk})),
              W: st.board.W.map(c => ({def: c.def, atk: c.atk})),
              S: st.board.S.map(c => ({def: c.def, atk: c.atk})),
              E: st.board.E.map(c => ({def: c.def, atk: c.atk}))},
      history: st.history.map(h =>
        (h.act === "bury" && h.seat !== mySeat) ? {seat: h.seat, koma: null, act: "bury"} : h),
      parent: st.parent, actor: st.actor, phase: st.phase,
      attacker: st.attacker, pendingAttack: st.pendingAttack,
      respQueue: st.respQueue.slice(), respIdx: st.respIdx,
      matchScores: st.matchScores, matchTarget: st.matchTarget,
      solverCache: {},
      rejShi: Object.assign({}, st.rejShi),
      goshiHolders: st.goshiHolders || [],   // build v172: SHI_TEAM検証で欠落発覚・追加
    };
  }
  function rollout(st, mySeat, forcedFirst, agentOpts, evalFn) {
    const aOpts = agentOpts || {noMC: true};
    let first = true, iter = 0;
    while (st.phase !== "over" && iter++ < 150) {
      // C-dd: ddホライズン打ち切り(LEAF_DD=0のとき完全にNULL)。forcedFirst消化後にのみ発火。
      // 消化前に発火すると全候補が同一局面から同一dd値になり選択が壊れるためガード必須。
      if (LEAF_DD && !first && evalFn &&
          SEATS.reduce((a2, s2) => a2 + st.hands[s2].length, 0) <= LEAF_DD_LIMIT) {
        const v = ddSolve(st, mySeat, evalFn, LEAF_DD_CAP);
        if (v !== null) {
          if (DIAG) DIAG.leafDdHit = (DIAG.leafDdHit || 0) + 1;
          return v;
        }
        if (DIAG) DIAG.leafDdFail = (DIAG.leafDdFail || 0) + 1;
      }
      let a;
      if (first && st.actor === mySeat && forcedFirst) {
        a = forcedFirst; first = false;
      } else {
        a = (ROLLOUT_OPP ? modelRespAction(st, st.actor) : null) ||
            policyAction(st, st.actor, aOpts);
      }
      // 合法性ガード (ロールアウト安全網)
      if (a.type === "receive" && !validReceive(a.koma, st.pendingAttack)) a = {type: "pass"};
      if ((a.type === "bury" || a.type === "attack") && !st.hands[st.actor].includes(a.koma))
        a = {type: a.type, koma: st.hands[st.actor][0]};
      const ev = advance(st, a);
      if (ev.gameOver) return ev.gameOver;
    }
    return null;
  }
  // build v154(バグB対応・DD_ADAPT・既定OFF): Phase0診断(dd領域局面n=350・実ゲームNPS実測n=400ペア局)
  // で選定した既定値。DD_ADAPT=0では下のmcDecideReceive内の関連ブロックは一切実行されず、
  // build v153とのNULL等価性が担保される(詳細はPhase0診断レポート参照)。
  let DD_ADAPT = 1, DD_ADAPT_MAX = 48, DD_ADAPT_BLOCK = 8, DD_ADAPT_Z = 1.96;
  function setDdAdapt(n) { DD_ADAPT = n ? 1 : 0; }
  function setDdAdaptMax(n) { DD_ADAPT_MAX = n | 0; }
  function setDdAdaptBlock(n) { DD_ADAPT_BLOCK = n | 0; }
  function setDdAdaptZ(n) { DD_ADAPT_Z = +n; }
  // build v180(MC_ADAPT): 受けMC「ロールアウト」層の逐次適応延長。Phase0診断(PLAN_MC_ADAPT_v2_Opus5.md
  // §2〜§3: 実対局240マッチ/50,795着手の経路実測 + 受けMC発火局面n=718を576決定化ストリームで
  // split-half独立参照)により BASE=32/BLOCK=16/MAX=288/Z=1.64 を選定。固定96に対し
  // 平均決定化 103.2(≒同コスト)で参照解一致率 87.19%→91.64%(McNemar z=4.28)。
  // 既存dd経路(L8145-8199)とは排他: ddOK成立時は dets=0 のため下のブロックへ到達しない(実測0/4,849)。
  // MC_ADAPT=0(既定)では mcAdaptOn=false となり build v179 と完全NULL等価。
  // MIN_DETS: 適用を実対局トリオ(tierOpts strong / adviceOpts / candidateRanking = mcDets 96)に限定する
  // ゲート。ouTakeTurnPick(OU_TT_DETS=32)・aiHesitation(14)・振り返り(MC_REVIEW_DETS=24)は従来固定のまま。
  let MC_ADAPT = 1, MC_ADAPT_BASE = 32, MC_ADAPT_BLOCK = 16, MC_ADAPT_MAX = 288,
      MC_ADAPT_Z = 1.64, MC_ADAPT_MIN_DETS = 96;
  function setMcAdapt(n) { MC_ADAPT = n ? 1 : 0; }
  function setMcAdaptBase(n) { MC_ADAPT_BASE = n | 0; }
  function setMcAdaptBlock(n) { MC_ADAPT_BLOCK = n | 0; }
  function setMcAdaptMax(n) { MC_ADAPT_MAX = n | 0; }
  function setMcAdaptZ(n) { MC_ADAPT_Z = +n; }
  function setMcAdaptMinDets(n) { MC_ADAPT_MIN_DETS = n | 0; }
  function mcDecideReceive(st, seat, view, attack, opts) {
    const lr = legalReceives(view.hand, attack);
    const cands = (opts && opts.__cands) ? opts.__cands.slice() : [null, ...lr];   // v211: 候補の限定(未指定なら従来どおり)
    if (cands.length < 2) return undefined;
    let dets = opts.mcDets || 12;
    let usedDD = false, ddN = 0;   // build v153(バグA修正): 表示ラベル用にDD経路の使用有無・実サンプル数を
    // dets(ロールアウトスキップ用の内部フラグ、7693の閾値判定にも波及するため意味は変更しない)とは
    // 独立に保持する。旧実装はdets=0をラベル生成にも流用しており、DD経路(全読み)を通っても
    // 常に「受けMC 0決定化」と表示される誤りがあった(実際はddDets個のダブルダミー決定化で評価)。
    const rng = RNG_MK((opts.mcSeed || 1) * 7919 + st.history.length * 131 + SEATS.indexOf(seat), "recvMC");
    const sums = new Map(cands.map(c => [c, {v: 0, n: 0}]));
    const wCacheR = opts.wSample ? makePassEvCache(view, (SAMPLER_UNIFY & 1) !== 0) : null;
    // build v109(段階4): wSample(既存の重み付きサンプラー)を使わない経路でのみ、
    // 枚数読みの硬い制約を尊重するsampleWorldCに置き換える(wSample経路は別の仕組みなので不変)。
    const ledgerR = (!wCacheR && COUNT_SAMPLE) ? komaLedger(view) : null;
    const sampleWR = () => wCacheR
      ? sampleWorldW(view, rng, wCacheR, opts.wLambda || 0.2, opts.wTries || 6)
      : (ledgerR ? sampleWorldC(view, rng, ledgerR) : sampleWorld(view, rng));
    // GIB式DD: 閾値以下なら各決定化を厳密解 (全候補を根1回で)
    const ddOK = opts.dd &&
      SEATS.reduce((a, s2) => a + st.hands[s2].length, 0) <= (opts.ddLimit || 16);
    if (ddOK) {
      const evalFn = makeEvalFn(st, seat, opts);
      const acts = cands.map(c => c === null ? {type: "pass"} : {type: "receive", koma: c});
      const ddDets = opts.ddDets || 16;
      let fail = false;
      // build v154(DD_ADAPT): OFF時はperAdapt=nullで下の既存ループに一切影響しない。
      const perAdapt = DD_ADAPT ? [] : null;
      // build v199(PackedWorld Phase3C): 同一決定内でstは不変なのでpwCtxは本体・adapt延長で共有する。
      const pwCtx = (PACKED_WORLD && PACKED_DD === 1 && !DETERMINIZATION_V2) ? PKDD.packRootCtx(st, seat) : undefined;
      for (let d = 0; d < ddDets; d++) {
        const sampled = sampleWR();
        const rv = ddRootValuesWorld(st, seat, sampled, evalFn, acts, opts.ddNodeCap || 400000, pwCtx);
        if (rv === null) { fail = true; break; }
        for (const c of cands) {
          const e = sums.get(c); e.v += rv.get(c); e.n++;
        }
        if (perAdapt) perAdapt.push(cands.map(c => rv.get(c)));
      }
      // build v154(バグB対応・DD_ADAPT): 上のddループ(既存・無改変)が成功した場合のみ、
      // 上位2候補の対標本z検定が非有意ならDD_ADAPT_BLOCKずつDD_ADAPT_MAXまで、同一rng
      // ストリームで追加サンプリングする(Phase0診断§4で選定したBASE=ddDets/BLOCK=8/MAX=48/
      // Z=1.96が既定値)。DD_ADAPT=0(既定)ではこのifブロック自体に入らず、v153と完全一致する。
      if (!fail && DD_ADAPT && cands.length >= 2) {
        let n = ddDets;
        const meanOf = (ci, upTo) => { let s = 0; for (let dd = 0; dd < upTo; dd++) s += perAdapt[dd][ci]; return s / upTo; };
        while (n < DD_ADAPT_MAX) {
          const ranked = cands.map((c, ci) => ({ci, m: meanOf(ci, n)})).sort((a, b) => b.m - a.m);
          const top1 = ranked[0].ci, top2 = ranked[1] ? ranked[1].ci : null;
          let sig = true;
          if (top2 != null) {
            const diffs = []; for (let dd = 0; dd < n; dd++) diffs.push(perAdapt[dd][top1] - perAdapt[dd][top2]);
            const mean = diffs.reduce((a, b) => a + b, 0) / n;
            const varr = diffs.reduce((a, b) => a + (b - mean) * (b - mean), 0) / (n - 1 || 1);
            const se = Math.sqrt(varr) / Math.sqrt(n);
            const z = se > 0 ? mean / se : (mean === 0 ? 0 : Infinity);
            sig = Math.abs(z) >= DD_ADAPT_Z;
          }
          if (sig) break;
          const target = Math.min(n + DD_ADAPT_BLOCK, DD_ADAPT_MAX);
          for (let dd = n; dd < target; dd++) {
            const sampled = sampleWR();
            const rv = ddRootValuesWorld(st, seat, sampled, evalFn, acts, opts.ddNodeCap || 400000, pwCtx);
            if (rv === null) { fail = true; break; }
            for (const c of cands) { const e = sums.get(c); e.v += rv.get(c); e.n++; }
            perAdapt.push(cands.map(c => rv.get(c)));
          }
          if (fail) break;
          n = target;
        }
        if (!fail) ddN = n;
      }
      if (fail) for (const c of cands) { const e = sums.get(c); e.v = 0; e.n = 0; }
      else { dets = 0; usedDD = true; if (!DD_ADAPT) ddN = ddDets; }   // dets=0はロールアウトループをスキップする内部フラグ(7693の閾値判定は不変)
    }
    const evalFnRecv = makeEvalFn(st, seat, opts);
    // build v180(MC_ADAPT): mcAdaptOn=false のとき plan===dets・mcPer===null となり、
    // 下のループは v179 の固定 for ループと逐語的に同一の実行になる(dets=0 のDD経路も素通り)。
    const mcAdaptOn = (MC_ADAPT === 1 && dets >= MC_ADAPT_MIN_DETS && cands.length >= 2);
    const mcMax = mcAdaptOn ? Math.max(MC_ADAPT_BASE, MC_ADAPT_MAX) : dets;
    const mcPer = (mcAdaptOn || (opts && opts.__pairs)) ? [] : null;      // 決定化ごとの候補別スコア(対標本検定用)。v211: __pairs 指定時も収集(未指定なら従来どおり)
    let mcN = 0;                               // 実施済み決定化数(dets=0のスキップ用フラグとは独立)
    let plan = mcAdaptOn ? Math.min(MC_ADAPT_BASE, mcMax) : dets;
    while (mcN < plan) {
      for (let d = mcN; d < plan; d++) {
        const sampled = sampleWR();
        const row = mcPer ? [] : null;
        for (const c of cands) {
          const sim = cloneStateForRollout(st, seat, sampled);
          const forced = c === null ? {type: "pass"} : {type: "receive", koma: c};
          const res = rollout(sim, seat, forced, undefined, evalFnRecv);
          let v = null;
          if (typeof res === "number") v = res;
          else if (res && res.winner != null) v = evalFnRecv(res);
          if (v !== null) { const e = sums.get(c); e.v += v; e.n++; }
          if (row) row.push(v);
        }
        if (mcPer) mcPer.push(row);
      }
      mcN = plan;
      if (!mcAdaptOn || mcN >= mcMax) break;
      // 上位2候補の対標本z検定 (DD_ADAPT・L8168-8195 と同一の統計量)
      const meanOfR = (ci, upTo) => { let s = 0, k = 0;
        for (let dd = 0; dd < upTo; dd++) { const v = mcPer[dd][ci]; if (v !== null) { s += v; k++; } }
        return k ? s / k : -Infinity; };
      const rankedR = cands.map((c, ci) => ({ci, m: meanOfR(ci, mcN)})).sort((a, b) => b.m - a.m);
      const t1 = rankedR[0].ci, t2 = rankedR[1] ? rankedR[1].ci : null;
      let sigR = true;
      if (t2 != null) {
        const diffs = [];
        for (let dd = 0; dd < mcN; dd++) {
          const a = mcPer[dd][t1], b = mcPer[dd][t2];
          if (a !== null && b !== null) diffs.push(a - b);
        }
        if (diffs.length >= 2) {
          const mean = diffs.reduce((a, b) => a + b, 0) / diffs.length;
          const varr = diffs.reduce((a, b) => a + (b - mean) * (b - mean), 0) / (diffs.length - 1 || 1);
          const se = Math.sqrt(varr) / Math.sqrt(diffs.length);
          const z = se > 0 ? mean / se : (mean === 0 ? 0 : Infinity);
          sigR = Math.abs(z) >= MC_ADAPT_Z;
        }
      }
      if (sigR) break;
      plan = Math.min(mcN + MC_ADAPT_BLOCK, mcMax);
    }
    // 実サンプル数を dets へ反映(L8220 の有効標本しきい値と L8231 のラベルを実態に一致させる)。
    // MC_ADAPT=0 では実行されないため v179 の意味は不変。
    if (mcAdaptOn) dets = mcN;
    let best, bestV = -Infinity, ok = 0;
    const evs = [], means = [];
    for (const [c, e] of sums) {
      if (e.n >= Math.max(3, dets / 3)) {
        ok++;
        const m = e.v / e.n;
        evs.push((c === null ? "なし" : "受" + c) + (m >= 0 ? "+" : "") + m.toFixed(2));
        means.push({c, m});
        if (m > bestV) { bestV = m; best = c; }
      }
    }
    if (ok < 2) return undefined;
    let pair = null;
    if (opts && opts.__pairs) {
      if (usedDD || !mcPer) pair = null;   // DD 経路(dd:false なら到達しない)では対を作らない → 呼び出し側は発動しない(fail-closed)
      else { let n = 0, s = 0, s2 = 0, missing = 0;
        for (const row of mcPer) { const a = row[0], b = row[1]; if (a === null || a === undefined || b === null || b === undefined) { missing++; continue; } const d = a - b; n++; s += d; s2 += d * d; }
        const mean = n ? s / n : null; const se = n >= 2 ? Math.sqrt(Math.max(0, (s2 - n * mean * mean) / (n - 1)) / n) : null;
        pair = {n, mean, se, missing}; }
    }
    return {pick: best, means, usedDD, ddN, pair,
            note: (usedDD ? "受け全読み(GIB式DD) " + ddN + "決定化の期待値 ["
                          : "受けMC " + dets + "決定化の期待値 [") + evs.join(" / ") + "]"};
  }

  /* ================================================================
   * 5し相談 (v951準拠: 相方が自分の手のみで判断)
   * ================================================================ */
  function certainCore(c) {
    if ((c["王"] || 0) === 2 && ((c["飛"] || 0) === 2 || (c["角"] || 0) === 2 ||
        ["金", "銀", "馬", "香"].some(k => (c[k] || 0) === 4))) return true;
    if ((c["香"] || 0) === 4) return true;
    return false;
  }
  // 戻り値 true = 配り直し希望
  function aiVoteAsPartner(hand, teamIsParent, enemyAlsoGoshi, ctx) { const _cur = aiVoteAsPartnerCur(hand, teamIsParent, enemyAlsoGoshi); if (!GOSHI_MODEL || !GOSHI_MODEL_FN || !ctx) return _cur; GOSHI_MODEL_DIAG.calls++; if (!enemyAlsoGoshi && certainCore(counter(hand))) return _cur; let y = null; try { y = GOSHI_MODEL_FN(hand, teamIsParent, enemyAlsoGoshi, ctx); } catch (e) { y = null; } if (typeof y !== "number" || !isFinite(y) || y === 0) { GOSHI_MODEL_DIAG.fallback++; return _cur; } const v = !(y > 0); GOSHI_MODEL_DIAG.used++; if (v !== _cur) GOSHI_MODEL_DIAG.changed++; return v; } function aiVoteAsPartnerCur(hand, teamIsParent, enemyAlsoGoshi) {
    const c = counter(hand);
    if (enemyAlsoGoshi) {
      const cont = teamIsParent
        ? (c["王"] || 0) === 2
        : ((c["王"] || 0) >= 1 || (c["飛"] || 0) === 2 || (c["角"] || 0) === 2);
      return !cont;
    }
    const cont = certainCore(c) || (c["し"] || 0) >= 4 ||
                 ((c["し"] || 0) === 3 && (c["王"] || 0) === 2);
    return !cont;
  }

  // 配牌+5し判定。human判断が必要なら {needHuman:{holder,partner,enemyAlso}} を返す
  function dealOnce(rng) {
    const deck = shuffle(fullDeck(), rng);
    const hands = {};
    SEATS.forEach((s, i) => hands[s] = deck.slice(i * 8, (i + 1) * 8).sort());
    return hands;
  }
  function goshiCheck(hands, parent, humanSeat, ms) {
    const sc = {}; SEATS.forEach(s => sc[s] = hands[s].filter(k => k === "し").length);
    // 配牌手役 (Python check_special 準拠): し6枚以上は即勝利
    for (const s of SEATS) {
      if (sc[s] >= 8)
        return {special: {team: team(s), pts: 100, seat: s, reason: `${s}のし8枚手役`}};
      if (sc[s] === 7) {
        const other = hands[s].find(k => k !== "し");
        const pts = POINTS[other] * 2;
        return {special: {team: team(s), pts, seat: s, reason: `${s}のし7枚手役（${other}×2）`}};
      }
      if (sc[s] === 6) {
        const others = hands[s].filter(k => k !== "し");
        const pts = others[0] === others[1] ? POINTS[others[0]] * 2
                  : Math.max(POINTS[others[0]], POINTS[others[1]]);
        return {special: {team: team(s), pts, seat: s, reason: `${s}のし6枚手役`}};
      }
    }
    // 同チーム5し-5しは即勝利
    for (const [tm, seats] of [["NS", ["N", "S"]], ["EW", ["E", "W"]]]) {
      if (seats.every(s => sc[s] === 5))
        return {special: {team: tm, pts: 9999, seat: seats[0], reason: `し5-5即勝利（${tm}）`}};
    }
    const five = SEATS.filter(s => sc[s] === 5);
    if (five.length === 1) {
      const holder = five[0], p = partnerOf(holder);
      if (p === humanSeat) return {needHuman: [{holder, partner: p, enemyAlso: false}]};
      const redeal = aiVoteAsPartner(hands[p],
        holder === parent || p === parent, false, ms ? {mySeat: p, parentSeat: parent, holders: five.slice(), matchScores: ms} : undefined);
      return {redeal, holder, reason: redeal ? `5し(${holder}) 相方判断で配り直し` : `5し(${holder}) 相方判断で続行`};
    }
    if (five.length === 2 && team(five[0]) !== team(five[1])) {
      const votes = [], humanAsks = [];
      for (const holder of five) {
        const p = partnerOf(holder);
        if (p === humanSeat) humanAsks.push({holder, partner: p, enemyAlso: true});
        else votes.push(aiVoteAsPartner(hands[p],
          holder === parent || p === parent, true, ms ? {mySeat: p, parentSeat: parent, holders: five.slice(), matchScores: ms} : undefined));
      }
      if (humanAsks.length) return {needHuman: humanAsks, aiVotes: votes};
      return {redeal: votes.every(v => v), holders: five, reason: "敵同士2人5し"};
    }
    return {redeal: false};
  }

  /* ================================================================
   * ヘッドレス自己対戦テスト (移植検証用 / Nodeとブラウザ両対応)
   * ================================================================ */
  function playOneGame(hands, parent, opts, audit) {
    const st = newGameState(hands, parent);
    let iter = 0;
    while (st.phase !== "over" && iter++ < 300) {
      const a = policyAction(st, st.actor, opts);
      if (audit) {
        if (a.type === "attack" && a.koma === "王" &&
            !canAttackKing(st.hands[st.actor], st.history, st.actor) &&
            st.hands[st.actor].some(k => k !== "王")) audit.kingViolations++;
        if (a.type === "receive" && !validReceive(a.koma, st.pendingAttack)) audit.recvViolations++;
      }
      const ev = advance(st, a);
      if (ev.gameOver) {
        if (audit) {
          // 駒保存則: 残り手駒 + 履歴のプレイ駒 = 32
          let n = 0;
          for (const s of SEATS) n += st.hands[s].length;
          n += st.history.filter(h => h.koma !== null).length;
          if (n !== 32) audit.conservation++;
        }
        return ev.gameOver;
      }
    }
    if (audit) audit.stuck++;
    return null;
  }
  function selfTest(nMatches, opts) {
    const o = Object.assign({mc: false}, opts);
    const audit = {kingViolations: 0, recvViolations: 0, conservation: 0, stuck: 0};
    let games = 0, parentTeamWins = 0, dbls = 0, redeals = 0;
    const ptsHist = [];
    for (let m = 0; m < nMatches; m++) {
      const rng = mulberry32(20260000 + m);
      const scores = {NS: 0, EW: 0};
      let parent = SEATS[m % 4], g = 0;
      while (scores.NS < 150 && scores.EW < 150 && g++ < 60) {
        let hands, chk, tries = 0;
        do {
          hands = dealOnce(rng);
          chk = goshiCheck(hands, parent, null);
          if (chk.redeal) redeals++;
        } while (chk.redeal && ++tries < 8);
        const res = playOneGame(hands, parent, o, audit);
        if (!res) break;
        games++;
        if (team(res.winner) === team(parent)) parentTeamWins++;
        if (res.dbl) dbls++;
        ptsHist.push(res.pts);
        scores[team(res.winner)] += res.pts;
        parent = res.winner;
      }
    }
    return {
      matches: nMatches, games, audit, redeals,
      parentTeamWinRate: +(parentTeamWins / games).toFixed(4),
      avgPts: +(ptsHist.reduce((a, b) => a + b, 0) / ptsHist.length).toFixed(2),
      doubleRate: +(dbls / games).toFixed(4),
    };
  }

  // 純攻め手番 (受けた直後・伏せなし) の確定上がり解決
  function solveAttackTurn(hand, unseen, kingOk) {
    // 攻め手番の確実上がり (コーチ用プローブ)。solveWin親番と同じゲート/フラグ規律。
    if (hand.length === 1)
      return {score: POINTS[hand[0]], first: hand[0]};   // 最後の1枚はゲートなしで即上がり
    let best = null;
    for (const atk of new Set(hand)) {
      if (atk === "王" && !kingOk) continue;
      if (!isUnblockable(atk, unseen)) continue;
      const rest = hand.slice();
      removeOne(rest, atk);
      const res = solveWin(rest, true, null, unseen, kingOk);
      if (res && (!best || res.score > best.score ||
                  (OU_DEFER_ATTACK && res.score === best.score && best.first === "王" && atk !== "王")))
        best = {score: res.score, first: atk};   // 同点は非王優先＝王を最後に残す(人間定石)
    }
    return best;
  }
  // 再現可能なSolverプローブ: 状態の純関数 (キャッシュ非依存・全フェーズ対応)
  function freshSolverProbe(st, seat, allowDom) {
    if (allowDom === undefined) allowDom = true;
    if (st.actor !== seat || st.phase === "over") return null;
    const view = makeView(st, seat);
    // 「確定」は不可視駒がどこにあっても成立する真の保証でなければならない。
    // 相方の推定保有(unseenMinusPartner)は確率的(ペア示唆等)で、控除すると受け不能を誤認し
    // 確定でない勝ちを確定と主張する(偽陽性7.8%)。最悪ケースのunseenで厳密に判定する (2026-06修正)。
    const unseen = unseenCounts(view.hand, view.hist);
    const kOk = checkKingAtkOk(view.hand, unseen);
    // 支配局面の点数最大化(賭け): 王王保持＋敵が受けられない王切り不可駒を埋め駒に高得点線を探索。
    // strictScoreより高得点なら採用。dom:true で返し、コーチ側は「読み切り逃し(=Solver証明)」に数えない。
    const domBet = (strictScore, solveFn) => {
      if (!allowDom || !DOMINANCE_MAXPTS || view.hand.filter(k => k === "王").length !== 2) return null;
      const safe = enemyNoRecvUncut(seat, view.hist, unseen);
      if (!safe.size) return null;
      const unseenD = Object.assign({}, unseen);
      for (const X of safe) unseenD[X] = 0;
      const srD = solveFn(unseenD, checkKingAtkOk(view.hand, unseenD));
      return (srD && (strictScore == null || srD.score > strictScore)) ? {srD, safe} : null;
    };
    if (st.phase === "respond") {
      const lr = legalReceives(view.hand, st.pendingAttack);
      if (!lr.length) return null;
      const sr = solveWin(view.hand, false, st.pendingAttack, unseen, kOk);
      return (sr && lr.includes(sr.first))
        ? {move: {type: "receive", koma: sr.first}, score: sr.score,
           why: "Solver — 受けて" + sr.score + "点の確実な上がり手順"}
        : null;
    }
    if (st.phase === "attack") {
      const la = legalAttacks(view.hand, view.hist, seat);
      const sr = solveAttackTurn(view.hand, unseen, kOk);
      const dom = domBet(sr ? sr.score : null, (uD, kD) => solveAttackTurn(view.hand, uD, kD));
      if (dom && la.includes(dom.srD.first))
        return {move: {type: "attack", koma: dom.srD.first}, score: dom.srD.score, dom: true,
                why: "支配局面 — 敵は" + [...dom.safe].join("") + "を受けられない公算大。王王を温存し" + dom.srD.score + "点狙い（ほぼ確実）"};
      return (sr && la.includes(sr.first))
        ? {move: {type: "attack", koma: sr.first}, score: sr.score,
           why: "Solver — " + sr.score + "点の確実な上がり手順を読み切り"}
        : null;
    }
    if (st.phase === "bury") {
      const sr = solveWin(view.hand, true, null, unseen, kOk);
      const dom = domBet(sr ? sr.score : null, (uD, kD) => solveWin(view.hand, true, null, uD, kD));
      if (dom && view.hand.includes(dom.srD.first))
        return {move: {type: "bury", koma: dom.srD.first}, score: dom.srD.score, dom: true,
                why: "支配局面 — 敵は" + [...dom.safe].join("") + "を受けられない公算大。王王を温存し" + dom.srD.score + "点狙い（ほぼ確実）"};
      return (sr && view.hand.includes(sr.first))
        ? {move: {type: "bury", koma: sr.first}, score: sr.score,
           why: "Solver — " + sr.score + "点の確実な上がり手順を読み切り"}
        : null;
    }
    return null;
  }
  // K2(v79): 詰めごいた生成用 — 敵2席の実保有(unseenEnemy)を受け手モデルに用いた確実上がり証明。
  //   「相方は受けて妨害しない」前提の証明で、視点のみの freshSolverProbe が失敗し本関数が成功する
  //   局面 = 敵の保有推測(かかり読み・パス読み)を要する局面。王攻め合法性(kOk)だけは実際の
  //   可視情報(unseenCounts)で判定する(相方の王を可視扱いすると違法な王攻め手順を「確実」と誤認するため)。
  //   出題フィルタ専用の純関数で、対局中のAI・コーチからは使用しない。
  function puzzleTruthProbe(st, seat, unseenEnemy) {
    if (st.actor !== seat || st.phase === "over") return null;
    const view = makeView(st, seat);
    const kOk = checkKingAtkOk(view.hand, unseenCounts(view.hand, view.hist));
    if (st.phase === "attack") {
      const la = legalAttacks(view.hand, view.hist, seat);
      const sr = solveAttackTurn(view.hand, unseenEnemy, kOk);
      return (sr && la.includes(sr.first))
        ? {move: {type: "attack", koma: sr.first}, score: sr.score,
           why: "Solver — 敵手の推測込みで" + sr.score + "点の確実な上がり手順"}
        : null;
    }
    if (st.phase === "respond") {
      const lr = legalReceives(view.hand, st.pendingAttack);
      if (!lr.length) return null;
      const sr = solveWin(view.hand, false, st.pendingAttack, unseenEnemy, kOk);
      return (sr && lr.includes(sr.first))
        ? {move: {type: "receive", koma: sr.first}, second: sr.second, score: sr.score,
           why: "Solver — 受けて" + sr.score + "点（敵手の推測込み）"}
        : null;
    }
    if (st.phase === "bury") {
      const sr = solveWin(view.hand, true, null, unseenEnemy, kOk);
      return (sr && view.hand.includes(sr.first))
        ? {move: {type: "bury", koma: sr.first}, second: sr.second, score: sr.score,
           why: "Solver — 伏せてから" + sr.score + "点（敵手の推測込み）"}
        : null;
    }
    return null;
  }
  /* ================================================================
   * ベイズ推定: 各家の手駒保持確率
   *  A層 beliefExact — 一様交換可能仮定の超幾何 (閉形式・厳密)
   *  B層 beliefMC    — 伏せ事前分布つき決定化サンプラーの事後
   *  C層 beliefMC weighted — 敵攻めパスの行動尤度で重み付け
   * ================================================================ */
  function beliefExact(st, seat) {
    const view = makeView(st, seat);
    const unseen = unseenCounts(view.hand, view.hist);
    const T = Object.values(unseen).reduce((a, b) => a + b, 0);
    const others = SEATS.filter(s => s !== seat);
    const players = {};
    for (const p of others) {
      const n = view.sizes[p];
      const probs = {}, exp = {};
      for (const k in unseen) {
        const m = unseen[k];
        let pNone = 1;
        for (let i = 0; i < n; i++) pNone *= Math.max(0, (T - m - i)) / Math.max(1, (T - i));
        probs[k] = (T && n) ? 1 - pNone : 0;
        exp[k] = T ? n * m / T : 0;
      }
      players[p] = {n, probs, exp};
    }
    return {basis: "A", T, unseen, players};
  }
  // 敵攻めパスの証拠: [{seat, attack, afterIdx}] — afterIdx以降にその家が見せた駒は当時も保持
  function passEvidence(view) {
    const ev = [];
    let curAttack = null, curAttacker = null, curRound = 1, curVis = 0, curKyoVis = 0, curResp = 0;
    const plays = {N: 0, W: 0, S: 0, E: 0}, vis = {};
    view.hist.forEach((h, i) => {
      if (h.act === "bury" || h.act === "attack" || h.act === "receive") plays[h.seat]++;
      if (h.koma !== null && (h.act === "attack" || h.act === "receive"))
        vis[h.koma] = (vis[h.koma] || 0) + 1;
      if (h.act === "attack") {
        curAttack = h.koma; curAttacker = h.seat;
        const n = 8 - plays[h.seat];
        curRound = n >= 6 ? 1 : n >= 4 ? 2 : n >= 2 ? 3 : 4;
        curVis = vis[h.koma] || 0;   // この攻めを含む可視枚数 (規則の評価時点と同一)
        curKyoVis = vis["香"] || 0;
        curResp = 0;
      } else if (h.act === "pass" && curAttack !== null && h.seat !== view.seat &&
               curAttacker !== null && curAttacker !== h.seat) {
        ev.push({seat: h.seat, attack: curAttack, afterIdx: i, round: curRound, vis: curVis,
                 kyoVis: curKyoVis, firstResp: curResp === 0,
                 byPartner: team(curAttacker) === team(h.seat), h8: plays[h.seat] === 0, hnd: 8 - plays[h.seat]});   // v212: パス時に手駒 8(OUK_H8)。v214: 手駒数 hnd(OUK_H2)
        curResp++;
      } else if (h.act === "pass") {
        curResp++;
      }
    });
    return ev;
  }
  // 【候補2】行動尤度重み付きサンプリング (スカート/GIB式):
  // パス証拠の尤度 λ^違反数 でtries本の候補世界からルーレット選択。証拠なしなら素通し。
  function makePassEvCache(view, wantL) {
    const sig = signalEvidence(view);
    const kak = kakariEvidence(view);
    const sp = shiPairEvidence(view);
    const kp = pairAttackEvidence(view);
    const ks = kakuSigEvidence(view);
    const kc = kyoCodeEvidence(view);
    const fa = firstAtkEvidence(view);
    const sa = secondAtkEvidence(view);
    const ta = thirdAtkEvidence(view);
    const rc = receiveEvidence(view);
    const faShown = fa.map(e => {
      const set = [e.koma];
      for (let i = e.idx + 1; i < view.hist.length; i++) {
        const h = view.hist[i];
        if (h.seat === e.seat && h.koma !== null &&
            (h.act === "attack" || h.act === "receive")) set.push(h.koma);
      }
      return set;
    });
    const saShown = sa.map(e => {
      const set = [e.koma];
      for (let i = e.idx + 1; i < view.hist.length; i++) {
        const h = view.hist[i];
        if (h.seat === e.seat && h.koma !== null &&
            (h.act === "attack" || h.act === "receive")) set.push(h.koma);
      }
      return set;
    });
    const taShown = ta.map(e => {
      const set = [e.koma];
      for (let i = e.idx + 1; i < view.hist.length; i++) {
        const h = view.hist[i];
        if (h.seat === e.seat && h.koma !== null &&
            (h.act === "attack" || h.act === "receive")) set.push(h.koma);
      }
      return set;
    });
    const rcShown = rc.map(e => {
      const set = [e.koma];
      for (let i = e.idx + 1; i < view.hist.length; i++) {
        const h = view.hist[i];
        if (h.seat === e.seat && h.koma !== null &&
            (h.act === "attack" || h.act === "receive")) set.push(h.koma);
      }
      return set;
    });
    const ev = passEvidence(view);
    const shownAfter = ev.map(e => {
      const set = [];
      for (let i = e.afterIdx + 1; i < view.hist.length; i++) {
        const h = view.hist[i];
        if (h.seat === e.seat && h.koma !== null &&
            (h.act === "attack" || h.act === "receive")) set.push(h.koma);
      }
      return set;
    });
    const kn = KYO_NEG ? kyoNegAttackEvidence(view) : [];
    // build v121(提案1): SAMPLER_UNIFYのスコープに入る呼び出し元からのみ枚数読み台帳を積む。
    // viewは決定化ループ中不変なのでkomaLedgerも不変であり、ここで1回だけ計算すれば足りる
    // (sampleWorldWの中で毎回計算するとmcDets回に膨れる)。komaLedgerは純関数でbeliefMCを
    // 呼ばないため、ロールアウト内から呼ばれても再帰しない(計画v7 §3.5)。
    const L = (wantL && COUNT_SAMPLE) ? komaLedger(view) : null;
    return {ev, shownAfter, sig, kak, sp, kp, ks, kc, fa, faShown, sa, saShown, ta, taShown, rc, rcShown, kn, L};
  }
  // 対人UI用: 現在の証拠を自然な日本語の読み筋に翻訳 (view.seat=人間の視点)。
  // 既存の証拠コレクタ(かかり・し構成・ペア示唆・香符牒A/B・王合図)を流用。
  function readingNotes(view) {
    const cache = makePassEvCache(view);
    const order = ["N", "W", "S", "E"];
    const me = view.seat;
    const rel = s => {
      if (s === partnerOf(me)) return "相方";
      const i = order.indexOf(me);
      if (s === order[(i + 3) % 4]) return "上家";
      if (s === order[(i + 1) % 4]) return "下家";
      return "敵";
    };
    const seen = new Set(), notes = [];
    const add = (seat, pri, text) => {
      const key = seat + "|" + text;
      if (seen.has(key)) return;
      seen.add(key);
      notes.push({seat, rel: rel(seat), pri, text});
    };
    if (cache.sig) for (const e of cache.sig) add(e.seat, 4, "王持ちの合図 — 王を保持し上がり間近");
    if (cache.kak) for (const e of cache.kak) add(e.seat, 3, e.koma + "のかかりに応えず — " + e.koma + "を持たない公算");
    if (cache.kc) for (const e of cache.kc) {
      if (e.t === "fk") add(e.seat, 3, "単騎" + e.koma + "で攻め — 香ペアなし(香は薄い)");
      else add(e.seat, 3, "1巡目に香を受け — 続きの強い手(ペアかし4)");
    }
    if (cache.sp) for (const e of cache.sp) add(e.seat, 2, "初手にしで攻め — し4枚(ペア)の公算");
    if (cache.kp) for (const e of cache.kp) add(e.seat, 1, e.koma + "で攻め — " + e.koma + "のペアの公算");
    if (cache.kn) for (const e of cache.kn) add(e.seat, 2, "香を出せる場面で" + e.koma + "で攻め — 香ペアなし(香は薄い)の公算");
    if (COUNT_READ >= 1) {
      const L = komaLedger(view);
      for (const f of L.facts) {
        if (f.kind === "exhausted") add(view.seat, 4, f.koma + "は全" + KOMA_COUNT[f.koma] + "枚が判明 — 誰も受けられない(枚数読み)");
        else if (f.kind === "forced") {
          const h3Only = LEDGER_H3_SOFT && f.isH3;
          add(f.seat, 4, f.koma + "を" + f.n + (h3Only ? "枚以上濃厚保有(パス根拠・枚数読み)" : "枚以上確定保有(枚数の鳩の巣・枚数読み)"));
        }
        else if (f.kind === "sole") add(f.seat, 3, "残り" + f.n + "枚の" + f.koma + "の唯一の候補席(ほぼ確定・枚数読み)");
      }
    }
    notes.sort((a, b) => b.pri - a.pri);
    return notes;
  }
  // 協力連携の文脈: 相方の合図(かかり/し合図/打ち止め/し攻め)を、人間が取るべき連携行動として翻訳。
  function coopContext(st, seat) {
    if (!st || st.phase === "over") return null;
    const view = makeView(st, seat);
    const hist = view.hist;
    const partner = partnerOf(seat);
    const c = counter(view.hand);
    // 打ち止め(相方が王で上がり間近)は全フェーズで関連: 点を与えない
    if (partnerSignaledOu(hist, partner))
      return {tag: "ou", text: "相方が王で上がり間近の合図。点を与えず、相方の上がりを通すのが得。"};
    // 以下は自分の攻め番での連携行動 — 受け(respond)フェーズでは非該当のため出さない
    if (st.phase !== "respond") {
      if (partnerSignaledShi(hist, seat)) {
        if (canShiAttackC(c)) return {tag: "shi", text: "相方がし攻めを示唆。し4枚で乗れる — し攻めのチャンス。"};
        if ((c["し"] || 0) >= 3) return {tag: "shi", text: "相方がし攻めを示唆。し3枚で参加できる。"};
        return {tag: "shi", text: "相方がし攻めを示唆。し薄なら無理に乗らず受けに備える。"};
      }
      const kakari = kakariGotae(view);
      if (kakari !== null) {
        if ((c[kakari] || 0) >= 1)
          return {tag: "kakari", text: "相方の" + kakari + "かかり。同駒の" + kakari + "で応えてチーム占有を伝える。"};
        return {tag: "kakari", text: "相方の" + kakari + "かかり。" + kakari + "が無いので、別駒で「持たない」と相方に伝わる。"};
      }
      if (shiStarted(hist, seat) && (c["し"] || 0) >= 1)
        return {tag: "shi", text: "し攻め進行中。し を続けてチームのし攻めを継続できる。"};
    }
    return null;
  }
  // 協力支援: 人間プレイヤーの手番で、検証済み強エンジンの推奨手と理由を返す。
  // policyActionは全席をモデル化し相方(AI)の好手も前提にするため、協力プレイに即した推奨になる。
  function moveHint(st, seat, o) {
    if (!st || st.phase === "over" || st.actor !== seat) return null;
    const _hc = st.solverCache; let a; st.solverCache = _hc && Object.assign({}, _hc); try { a = policyAction(st, seat, o || {}); } finally { st.solverCache = _hc; }   /* v225.0 HINT: 推奨は本番の予約(solverCache)を書かない・消さない(予約の入れ物の浅い写しの上で考え、元に戻す) */
    if (!a) return null;   // パス(komaなし)も有効な推奨として扱う
    const ph = st.phase;
    let label, kind;
    if (ph === "bury") { label = "伏せる：" + a.koma; kind = "bury"; }
    else if (ph === "respond") {
      if (a.type === "pass") { label = "受けない（なし）"; kind = "pass"; }
      else { label = "受ける：" + a.koma; kind = "receive"; }
    } else { label = "攻める：" + a.koma; kind = "attack"; }
    const cc = coopContext(st, seat);
    return {koma: a.koma, type: a.type || ph, kind, label, why: a.why || "", src: a.src || "", coop: cc ? cc.text : "", coopTag: cc ? cc.tag : ""};
  }
  function sampleWorldW(view, rng, cache, lambda, tries) {
    const anyKyoBias = SEATS.some(s => kyoBiasOf(s) !== 1);
    // build v121(提案1): 提案分布のみをsampleWorldCに差し替える。重み計算(以下のw *= …)には
    // 一切触れない。baseLがnullのときdraw()はsampleWorld(view, rng)と完全に同一であり、
    // SAMPLER_UNIFY=0では1文字も挙動が変わらない(NULL等価性の担保はこの1点に閉じる)。
    const baseL = (cache && cache.L && COUNT_SAMPLE) ? cache.L : null;
    const draw = () => {
      if (!baseL) return sampleWorld(view, rng);
      const s = sampleWorldC(view, rng, baseL);
      if (DIAG) {
        DIAG.swuDraw = (DIAG.swuDraw || 0) + 1;
        if (__swcOut) { DIAG.swuFb = (DIAG.swuFb || 0) + 1;
                        DIAG["swuFb" + __swcOut] = (DIAG["swuFb" + __swcOut] || 0) + 1; }
      }
      return s;
    };
    // BELIEF_SHARPEN: 重みのγ乗でサンプル分布を尖鋭化 (低確率保有を更に下げる試験用)
    if (!cache || (!anyKyoBias && !cache.ev.length && !(cache.sig && cache.sig.length) &&
                   !(cache.kak && cache.kak.length) && !(cache.sp && cache.sp.length) &&
                   !(cache.kp && cache.kp.length) && !(cache.fa && cache.fa.length) && !(cache.sa && cache.sa.length) && !(cache.ta && cache.ta.length) && !(cache.rc && cache.rc.length)))
      return draw();
    const cands = [], ws = [];
    let wTot = 0;
    // ===== 3B-1(PACKED_EV): 証拠重みのPacked評価。サンプラー核=draw()には一切触れない =====
    // __pevはcacheへ1回だけメモ化(証拠cacheは決定ごとに1個なのでmakePackedEvCacheは決定ごと1回)。
    // 構成不能(fbShape)・pack失敗・例外(fbErr)は、そのtry(または決定全体)をlegacy重みで評価する。
    let __pev = null;
    if (PACKED_EV) {
      if (cache.__pev === undefined) {
        PACKED_EV_DIAG.calls++;
        cache.__pev = makePackedEvCache(cache);
        if (cache.__pev === null) PACKED_EV_DIAG.fbShape++;
      }
      __pev = cache.__pev;
    }
    const __pwArr = __pev ? [] : null;
    for (let t = 0; t < tries; t++) {
      const s = draw();
      let __pwT = null, __wP;
      if (__pev) {
        __pwT = packWorld(s, _evPwAt(t), view.seat);
        if (__pwT === null) PACKED_EV_DIAG.fbShape++;
        else {
          try { __wP = _swwPackedW(__pwT, __pev, cache, lambda, view.seat); }
          catch (err) { __wP = undefined; __pwT = null; PACKED_EV_DIAG.fbErr++; }
        }
        __pwArr.push(__pwT);
      }
      let w = 1;
      if (PACKED_EV === 1 && __wP !== undefined) {
        w = __wP; PACKED_EV_DIAG.packed++;
      } else {
      for (let j = 0; j < cache.ev.length; j++) {
        const held = s[cache.ev[j].seat].concat(cache.shownAfter[j]);
        { const __pf = passFactor(held, cache.ev[j], lambda);
          if (__pf !== 1) w *= dcy(cache.ev[j].seat, __pf); }
      }
      if (cache.sig)
        for (const e of cache.sig)
          if (!s[e.seat].includes("王")) w *= dcy(e.seat, LAMBDA_SIG);
      if (cache.kak)
        for (const e of cache.kak)
          if (s[e.seat].includes(e.koma)) w *= dcy(e.seat, LAMBDA_KAKARI);
      if (cache.sp)
        for (const e of cache.sp)
          if (sampledHasPair(s[e.seat])) w *= dcy(e.seat, LAMBDA_SHIPAIR);
      if (cache.kp)
        for (const e of cache.kp)
          if (!s[e.seat].includes(e.koma)) w *= dcy(e.seat, e.lam);
      if (cache.fa)
        for (let j = 0; j < cache.fa.length; j++) {
          const ah = s[cache.fa[j].seat].concat(cache.faShown[j]);
          w *= dcy(cache.fa[j].seat, dcyT(cache.fa[j].seat, faFactor(cache.fa[j].koma, ah, cache.fa[j])));
        }
      if (cache.sa)
        for (let j = 0; j < cache.sa.length; j++) {
          const ah = s[cache.sa[j].seat].concat(cache.saShown[j]);
          w *= dcy(cache.sa[j].seat, dcyT(cache.sa[j].seat, saFactor(cache.sa[j].koma, ah, cache.sa[j])));
        }
      if (cache.ta)
        for (let j = 0; j < cache.ta.length; j++) {
          const ah = s[cache.ta[j].seat].concat(cache.taShown[j]);
          w *= dcy(cache.ta[j].seat, dcyT(cache.ta[j].seat, taFactor(cache.ta[j].koma, ah)));
        }
      if (cache.rc)
        for (let j = 0; j < cache.rc.length; j++) {
          const ah = s[cache.rc[j].seat].concat(cache.rcShown[j]);
          w *= dcy(cache.rc[j].seat, dcyT(cache.rc[j].seat, rcFactor(cache.rc[j].koma, ah)));
        }
      for (const se of SEATS) {
        if (se === view.seat) continue;                          // 自席はサンプル世界に含まれない(クラッシュ防止)
        const kappa = kyoBiasOf(se);
        if (kappa !== 1 && s[se].includes("香")) w *= kappa;   // 人間の香温存補正
      }
      if (cache.ks)
        for (const e of cache.ks) {
          const sh = s[e.seat];
          if (!sh.includes("角") &&
              sh.filter(x => x === "香").length + e.kyoShown < 2) w *= dcy(e.seat, 0.05);
        }
      if (cache.kc)
        for (const e of cache.kc) {
          const sh = s[e.seat];
          if (e.t === "fk") {
            if (!sh.includes(e.koma)) {
              const ky = sh.filter(x => x === "香").length + e.kyoShown;
              if (ky >= 2) w *= dcy(e.seat, e.lam2); else if (ky === 0) w *= dcy(e.seat, e.lam0);
              for (const k of ["金", "銀", "馬", "飛", "角"]) {
                if (k === e.koma) continue;
                let n2 = 0;
                for (const x of sh) if (x === k) n2++;
                for (const x of e.shown) if (x === k) n2++;
                if (n2 >= 2) { w *= dcy(e.seat, e.lamP); break; }
              }
            }
          } else if (lacksContinuation(sh.concat(e.shown))) w *= dcy(e.seat, 0.12);
        }
      // 3B-1 shadow(PACKED_EV=2): legacy w と packed w のビット一致(Object.is)を毎try検査。採用値はlegacy。
      if (PACKED_EV === 2 && __wP !== undefined) {
        PACKED_EV_DIAG.shadow++; PACKED_EV_DIAG.cmpN++;
        if (!Object.is(w, __wP)) PACKED_EV_DIAG.mismatchW++;
      }
      }
      cands.push(s); ws.push(BELIEF_SHARPEN === 1 ? w : Math.pow(w, BELIEF_SHARPEN)); wTot += ws[ws.length - 1];
    }
    // build v121(提案1・計装): 有効サンプル数ess = (Σw)²/Σw²。v111でbeliefMC側にsampleWorldC化
    // によるess低下の前例があるため、本経路でも退化を監視する。DIAGがnullの本番では一切実行
    // されず、DIAG有りでもRNGを消費しないので着手は不変。
    if (DIAG) {
      let s1 = 0, s2 = 0;
      for (const w2 of ws) { s1 += w2; s2 += w2 * w2; }
      const ess = s2 > 0 ? (s1 * s1) / s2 : 0;
      const tag = baseL ? "On" : "Off";
      DIAG["swEssSum" + tag] = (DIAG["swEssSum" + tag] || 0) + ess;
      DIAG["swEssN" + tag]   = (DIAG["swEssN" + tag]   || 0) + 1;
    }
    let x = rng() * wTot;
    // 3B-1: 当選世界にはそのtryのpwを添付(有効時のみ)。返り値は従来どおり文字列世界そのもの。
    for (let i = 0; i < cands.length; i++) { x -= ws[i]; if (x <= 0) return __evAttachPw(cands[i], __pwArr ? __pwArr[i] : null); }
    return __evAttachPw(cands[cands.length - 1], __pwArr ? __pwArr[cands.length - 1] : null);
  }
  // ===== 初動駒→王保有の学習尤度項 (2026-07, B_coop 1万局適合, 情報レベル検証済 ou +8.2mb) =====
  // f = P(初動=k0 | 王保有クラス) / P(初動=k0)。攻め時点手札は sampled+shownSince で厳密復元
  // (受けは手駒から出るため初攻め前の受けも正しく除外される)。王リード行は canAttackKing
  // 制約(王攻め⟹王2枚)の軟符号化。clamp [0.05, 5]。対人は dcy(convTrust) で緩和。
  const FIRSTATK_EV = true;
  const FIRSTATK_TBL = {"王":[2.9614,0.03,7.7186,7.3559],"飛":[2.1027,0.2172,5.2977,0.1,1.0,0.6899,1.3921,5.2671,2.7399,4.0509,1.0,4.8983],"角":[3.1944,0.2047,8.0,0.1,1.0,0.6904,1.8846,6.3609,1.0212,4.2839,1.0,5.2191],"金":[0.129,0.0557,0.5478,0.0898,3.8038,2.509,3.8537,2.2849],"銀":[0.05,0.0629,0.1695,0.0538,3.7664,1.6316,4.2766,1.9722],"馬":[0.0549,0.05,0.0708,0.0528,2.6636,0.9058,4.067,0.8419],"香":[0.0571,0.0753,0.2748,0.0609,2.1164,2.6006,2.7422,2.9417],"し":[3.2942,2.091,0.5198,0.3051,1.339,1.0808,2.5851,2.893],"金A":[1.011,0.9245,1.0351,1.0164,0.7079,0.6405,0.52,1.1042],"銀A":[0.9759,1.0412,1.0626,1.0259,0.5882,0.8613,0.5675,0.753],"馬A":[0.9791,0.794,1.1472,1.4044,0.395,1.1127,0.6132,0.4756],"香A":[0.9616,0.9203,0.9582,1.0722,0.4994,0.8771,1.5487,0.5752]}; // (b)かかり応え文脈分離+336セル結合較正(2026-07-03)。駒A行=応え文脈(実測: 応えペア率0.15-0.17 vs 自発0.94-1.00)
  function firstAtkEvidence(view) {
    if (!FIRSTATK_EV) return [];
    const out = [], seen = {};
    let ac = 0;
    const kak = {};
    for (let i = 0; i < view.hist.length; i++) {
      const h = view.hist[i];
      if (h.act !== "attack") continue;
      ac++;
      const kcHere = !!(kak[h.seat] && kak[h.seat].has(h.koma));
      if ((h.koma === "香" ? ac <= 8 : ac <= 4) && (h.koma === "金" || h.koma === "銀" || h.koma === "馬" || h.koma === "香")) {   // M-12(b): 香のかかり文脈窓をac<=8に対称化(kakariGotaeと一致)
        const p = partnerOf(h.seat);
        (kak[p] = kak[p] || new Set()).add(h.koma);
      }
      if (!(h.seat in seen)) {
        seen[h.seat] = true;
        if (ac <= 8 && h.seat !== view.seat &&
            !(OPP_PROFILE[h.seat] && OPP_PROFILE[h.seat].bluff > 0.5))
          out.push({seat: h.seat, koma: h.koma, idx: i, kc: kcHere, ac: ac});   // build v160(Fixer M3): ac追加(呼び出し側でac<=4窓を再検証できるように)
      }
    }
    return out;
  }
  function faFactor(k0, hand, ev) {
    const row = ((ev && ev.kc) ? FIRSTATK_TBL[k0 + "A"] : FIRSTATK_TBL[k0]) || FIRSTATK_TBL[k0];
    if (!row) return 1;
    const c = {};
    for (const k of hand) c[k] = (c[k] || 0) + 1;
    const ou = (c["王"] || 0) >= 1 ? 1 : 0;
    const P = ["金", "銀", "馬", "香", "飛", "角"];
    let cls;
    if (k0 === "王") {
      const p2 = (c["王"] || 0) >= 2 ? 1 : 0;
      const oth = P.some(k => (c[k] || 0) >= 2) ? 1 : 0;
      cls = p2 * 2 + oth;
    } else if (k0 === "飛" || k0 === "角") {
      const p2 = (c[k0] || 0) >= 2 ? 1 : 0;
      const ky = Math.min(c["香"] || 0, 2);
      const oth = P.some(k => k !== k0 && (c[k] || 0) >= 2) ? 1 : 0;
      cls = p2 * 6 + ky * 2 + oth;
    } else if (k0 === "し") {
      const s4 = (c["し"] || 0) >= 4 ? 1 : 0;
      const hp = P.some(k => (c[k] || 0) >= 2) ? 1 : 0;
      cls = s4 * 4 + hp * 2 + ou;
    } else {
      const p2 = (c[k0] || 0) >= 2 ? 1 : 0;
      const oth = P.some(k => k !== k0 && (c[k] || 0) >= 2) ? 1 : 0;
      cls = p2 * 4 + ou * 2 + oth;
    }
    const f = row[cls];
    return (f == null) ? 1 : f;
  }
  const SECONDATK_EV = true;
  const SECONDATK_TBL = {"王":[0.0559,0.1251,3.7797,8.0],"飛":[2.3874,0.7716,1.5823,0.6559,1.0,0.9604,2.8186,1.9052,2.4159,3.0138,1.0,2.272],"角":[1.1091,0.4802,1.9731,0.629,1.0,0.5988,4.3331,2.9164,4.6845,3.0257,1.0,1.6286],"金":[0.5973,0.2163,1.8227,0.0714,2.4636,3.0786,2.3422,4.4597],"銀":[0.4116,0.1797,1.2193,0.05,2.5629,3.0189,2.9322,4.0824],"馬":[0.4667,0.069,0.5406,0.0519,2.2491,3.5662,2.684,2.5653],"香":[0.2586,0.169,0.2226,0.0524,2.7099,3.7545,4.0997,3.9537],"し":[0.9156,0.9069,0.4349,0.1651,0.7183,5.0,1.0,1.0],"金A":[0.7297,0.9859,0.9768,0.6199,0.4605,0.2902,0.1,0.0667],"銀A":[0.8185,0.9247,0.9422,0.7363,0.5459,0.3649,0.082,1.1502],"馬A":[1.1826,0.5039,1.295,0.3746,0.5565,0.4108,0.05,0.0667],"香A":[1.0876,1.0896,0.8781,0.8281,0.0639,0.1456,0.05,0.0667]}; // (b)文脈分離+結合較正(2026-07-03)
  function secondAtkEvidence(view) {
    if (!SECONDATK_EV) return [];
    const out = [], cnt = {};
    let ac = 0;
    const kak = {};
    for (let i = 0; i < view.hist.length; i++) {
      const h = view.hist[i];
      if (h.act !== "attack") continue;
      ac++;
      const kcHere = !!(kak[h.seat] && kak[h.seat].has(h.koma));
      if (ac <= 4 && (h.koma === "金" || h.koma === "銀" || h.koma === "馬" || h.koma === "香")) {
        const p = partnerOf(h.seat);
        (kak[p] = kak[p] || new Set()).add(h.koma);
      }
      cnt[h.seat] = (cnt[h.seat] || 0) + 1;
      if (cnt[h.seat] === 2 && ac <= 12 && h.seat !== view.seat &&
          !(OPP_PROFILE[h.seat] && OPP_PROFILE[h.seat].bluff > 0.5))
        out.push({seat: h.seat, koma: h.koma, idx: i, kc: kcHere});
    }
    return out;
  }
  function saFactor(k1, hand, ev) {
    const row = ((ev && ev.kc) ? SECONDATK_TBL[k1 + "A"] : SECONDATK_TBL[k1]) || SECONDATK_TBL[k1];
    if (!row) return 1;
    const c = {};
    for (const k of hand) c[k] = (c[k] || 0) + 1;
    const ou = (c["王"] || 0) >= 1 ? 1 : 0;
    const P = ["金", "銀", "馬", "香", "飛", "角"];
    let cls;
    if (k1 === "王") {
      const p2 = (c["王"] || 0) >= 2 ? 1 : 0;
      const oth = P.some(k => (c[k] || 0) >= 2) ? 1 : 0;
      cls = p2 * 2 + oth;
    } else if (k1 === "飛" || k1 === "角") {
      const p2 = (c[k1] || 0) >= 2 ? 1 : 0;
      const ky = Math.min(c["香"] || 0, 2);
      const oth = P.some(k => k !== k1 && (c[k] || 0) >= 2) ? 1 : 0;
      cls = p2 * 6 + ky * 2 + oth;
    } else if (k1 === "し") {
      const s4 = (c["し"] || 0) >= 4 ? 1 : 0;
      const hp = P.some(k => (c[k] || 0) >= 2) ? 1 : 0;
      cls = s4 * 4 + hp * 2 + ou;
    } else {
      const p2 = (c[k1] || 0) >= 2 ? 1 : 0;
      const oth = P.some(k => k !== k1 && (c[k] || 0) >= 2) ? 1 : 0;
      cls = p2 * 4 + ou * 2 + oth;
    }
    const f = row[cls];
    return (f == null) ? 1 : f;
  }
  const THIRDATK_EV = true, RECEIVE_EV = true;
  const THIRDATK_TBL = {"王":[0.2977,0.8846,8.0,1.0],"飛":[0.9013,1.4395,0.854,0.1,1.0,1.1101,3.6555,1.0,3.8243,1.0,1.0,1.0],"角":[1.0759,2.7968,0.8256,0.1,1.0,1.8183,2.3155,1.0,4.2204,1.0,1.0,1.0],"金":[0.61,0.6999,1.1705,0.05,1.2027,1.0,5.0,1.0],"銀":[0.5538,0.9875,1.1535,0.05,1.1521,1.0,3.174,1.0],"馬":[0.7347,0.7684,0.8685,0.05,0.9579,1.0,2.0419,1.0],"香":[0.6346,1.3002,0.4797,0.05,2.1055,1.0,5.0,1.0],"し":[0.4516,0.8563,1.243,0.05,1.0,1.0,1.0,1.0]}; // (b)336セル結合較正(2026-07-03)で更新
  const RECEIVE_TBL = {"王":[2.1454,1.6751,1.0702,1.1156],"飛":[0.7149,0.9151,1.6657,1.249,1.0,0.9423,0.1,0.1,0.1,0.1,1.0,0.1],"角":[0.7487,0.759,1.4093,1.4895,1.0,0.9969,0.1,0.1,0.1,0.1,1.0,0.1],"金":[0.8256,0.7237,1.1761,0.6807,1.1222,1.5066,0.6939,1.4156],"銀":[0.8081,0.6125,0.9748,0.7082,1.0004,1.2025,1.2286,1.0881],"馬":[1.1938,0.6641,1.2384,0.9235,0.8475,1.2102,0.8919,0.9516],"香":[0.5581,0.5571,0.5215,0.5632,1.1137,1.4336,1.3845,1.6011],"し":[1.0615,1.2173,1.1492,1.3634,0.3861,0.2778,0.6942,0.5916]}; // (b)336セル結合較正(2026-07-03)で更新
  function thirdAtkEvidence(view) {
    if (!THIRDATK_EV) return [];
    const out = [], cnt = {};
    let ac = 0;
    for (let i = 0; i < view.hist.length; i++) {
      const h = view.hist[i];
      if (h.act !== "attack") continue;
      ac++;
      cnt[h.seat] = (cnt[h.seat] || 0) + 1;
      if (cnt[h.seat] === 3 && ac <= 16 && h.seat !== view.seat &&
          !(OPP_PROFILE[h.seat] && OPP_PROFILE[h.seat].bluff > 0.5))
        out.push({seat: h.seat, koma: h.koma, idx: i});
    }
    return out;
  }
  function receiveEvidence(view) {
    if (!RECEIVE_EV) return [];
    const out = [], cnt = {};
    for (let i = 0; i < view.hist.length; i++) {
      const h = view.hist[i];
      if (h.act !== "receive" || !h.koma) continue;
      cnt[h.seat] = (cnt[h.seat] || 0) + 1;
      if (cnt[h.seat] <= 2 && h.seat !== view.seat &&
          !(OPP_PROFILE[h.seat] && OPP_PROFILE[h.seat].bluff > 0.5))
        out.push({seat: h.seat, koma: h.koma, idx: i});
    }
    return out;
  }
  function taFactor(k0, hand) {
    const row = THIRDATK_TBL[k0];
    if (!row) return 1;
    const c = {};
    for (const k of hand) c[k] = (c[k] || 0) + 1;
    const ou = (c["王"] || 0) >= 1 ? 1 : 0;
    const P = ["金", "銀", "馬", "香", "飛", "角"];
    let cls;
    if (k0 === "王") {
      const p2 = (c["王"] || 0) >= 2 ? 1 : 0;
      const oth = P.some(k => (c[k] || 0) >= 2) ? 1 : 0;
      cls = p2 * 2 + oth;
    } else if (k0 === "飛" || k0 === "角") {
      const p2 = (c[k0] || 0) >= 2 ? 1 : 0;
      const ky = Math.min(c["香"] || 0, 2);
      const oth = P.some(k => k !== k0 && (c[k] || 0) >= 2) ? 1 : 0;
      cls = p2 * 6 + ky * 2 + oth;
    } else if (k0 === "し") {
      const s4 = (c["し"] || 0) >= 4 ? 1 : 0;
      const hp = P.some(k => (c[k] || 0) >= 2) ? 1 : 0;
      cls = s4 * 4 + hp * 2 + ou;
    } else {
      const p2 = (c[k0] || 0) >= 2 ? 1 : 0;
      const oth = P.some(k => k !== k0 && (c[k] || 0) >= 2) ? 1 : 0;
      cls = p2 * 4 + ou * 2 + oth;
    }
    const f = row[cls];
    return (f == null) ? 1 : f;
  }
  function rcFactor(k0, hand) {
    const row = RECEIVE_TBL[k0];
    if (!row) return 1;
    const c = {};
    for (const k of hand) c[k] = (c[k] || 0) + 1;
    const ou = (c["王"] || 0) >= 1 ? 1 : 0;
    const P = ["金", "銀", "馬", "香", "飛", "角"];
    let cls;
    if (k0 === "王") {
      const p2 = (c["王"] || 0) >= 2 ? 1 : 0;
      const oth = P.some(k => (c[k] || 0) >= 2) ? 1 : 0;
      cls = p2 * 2 + oth;
    } else if (k0 === "飛" || k0 === "角") {
      const p2 = (c[k0] || 0) >= 2 ? 1 : 0;
      const ky = Math.min(c["香"] || 0, 2);
      const oth = P.some(k => k !== k0 && (c[k] || 0) >= 2) ? 1 : 0;
      cls = p2 * 6 + ky * 2 + oth;
    } else if (k0 === "し") {
      const s4 = (c["し"] || 0) >= 4 ? 1 : 0;
      const hp = P.some(k => (c[k] || 0) >= 2) ? 1 : 0;
      cls = s4 * 4 + hp * 2 + ou;
    } else {
      const p2 = (c[k0] || 0) >= 2 ? 1 : 0;
      const oth = P.some(k => k !== k0 && (c[k] || 0) >= 2) ? 1 : 0;
      cls = p2 * 4 + ou * 2 + oth;
    }
    const f = row[cls];
    return (f == null) ? 1 : f;
  }
  function tblFactorAt(nth, koma, hand, kc) {
    // ⑥監査用: 第n攻め(1-3)/受け(0)の表因子を真手札で評価。kc=かかり応え文脈
    if (nth === 1) return faFactor(koma, hand, kc ? {kc: true} : null);
    if (nth === 2) return saFactor(koma, hand, kc ? {kc: true} : null);
    if (nth === 3) return taFactor(koma, hand);
    return rcFactor(koma, hand);
  }
  /** build v114: 「k0を1枚+香をky枚だけ持つ最小手」を合成する。tblFactorAtのクラス式は
   *  p2/oth/ou/ky にしか依存しないため、他の駒を含めない最小手で正しいセルに落ちる
   *  (kyoNegAttackEvidenceの増分λ計算専用のプローブ、実際の手駒ではない)。 */
  function _kyClsProbe(k0, ky) {
    const h = [k0];
    for (let i = 0; i < ky; i++) h.push("香");
    return h;
  }
  function beliefMC(st, seat, opts) {
    const o = opts || {};
    const K = o.K || 160;
    const lambda = o.weighted ? (o.lambda != null ? o.lambda : 0.7) : 1.0;
    const view = makeView(st, seat);
    const rng = RNG_MK((o.seed || 1) * 48271 + st.history.length * 257 + SEATS.indexOf(seat), "beliefMC");
    // build v111(段階7): 内部の決定化サンプラーを、枚数読み(komaLedger)の硬い制約を
    // 尊重するsampleWorldCに置き換える(COUNT_SAMPLEで段階4と共通のロールバック)。
    const beliefL = COUNT_SAMPLE ? komaLedger(view) : null;
    const others = SEATS.filter(s => s !== seat);
    const ev = lambda < 1 ? passEvidence(view) : [];
    const sigEv = lambda < 1 ? signalEvidence(view) : [];
    const kakEv = lambda < 1 ? kakariEvidence(view) : [];
    const spEv = lambda < 1 ? shiPairEvidence(view) : [];
    const kpEv = lambda < 1 ? pairAttackEvidence(view) : [];
    // build v114(層A): 香ペア消極的証拠。既存の較正済み表(faFactor/saFactor/taFactor)が
    // 飛/角についてはky次元で同じ情報を(弱く)語っているため、その分を差し引いた増分λのみを
    // 掛ける(二重計上の回避。計画書§4.3案C)。tblLR・lamEffはサンプルに依存しないため
    // K回のループの外で1度だけ計算する。
    const knEv = (lambda < 1 && KYO_NEG) ? kyoNegAttackEvidence(view) : [];
    const knLam = knEv.map(e => {
      const n = Math.min(e.n, 3);
      const tblLR = tblFactorAt(n, e.koma, _kyClsProbe(e.koma, 2), e.kc) /
                    tblFactorAt(n, e.koma, _kyClsProbe(e.koma, 1), e.kc);
      return Math.max(0.05, Math.min(1.0, LAMBDA_KYO_NEG / Math.max(0.25, Math.min(1.5, tblLR))));
    });
    const ksEv = lambda < 1 ? kakuSigEvidence(view) : [];
    const kcEv = lambda < 1 ? kyoCodeEvidence(view) : [];
    const faEv = lambda < 1 ? firstAtkEvidence(view) : [];
    const saEv = lambda < 1 ? secondAtkEvidence(view) : [];
    const taEv = lambda < 1 ? thirdAtkEvidence(view) : [];
    const rcEv = lambda < 1 ? receiveEvidence(view) : [];
    const faShown = faEv.map(e => {
      const set = [e.koma];
      for (let i = e.idx + 1; i < view.hist.length; i++) {
        const h = view.hist[i];
        if (h.seat === e.seat && h.koma !== null &&
            (h.act === "attack" || h.act === "receive")) set.push(h.koma);
      }
      return set;
    });
    const saShown = saEv.map(e => {
      const set = [e.koma];
      for (let i = e.idx + 1; i < view.hist.length; i++) {
        const h = view.hist[i];
        if (h.seat === e.seat && h.koma !== null &&
            (h.act === "attack" || h.act === "receive")) set.push(h.koma);
      }
      return set;
    });
    const taShown = taEv.map(e => {
      const set = [e.koma];
      for (let i = e.idx + 1; i < view.hist.length; i++) {
        const h = view.hist[i];
        if (h.seat === e.seat && h.koma !== null &&
            (h.act === "attack" || h.act === "receive")) set.push(h.koma);
      }
      return set;
    });
    const rcShown = rcEv.map(e => {
      const set = [e.koma];
      for (let i = e.idx + 1; i < view.hist.length; i++) {
        const h = view.hist[i];
        if (h.seat === e.seat && h.koma !== null &&
            (h.act === "attack" || h.act === "receive")) set.push(h.koma);
      }
      return set;
    });
    // パス後にその家が見せた駒 (当時の保持が確定する補集合)
    const shownAfter = ev.map(e => {
      const set = [];
      for (let i = e.afterIdx + 1; i < view.hist.length; i++) {
        const h = view.hist[i];
        if (h.seat === e.seat && h.koma !== null &&
            (h.act === "attack" || h.act === "receive")) set.push(h.koma);
      }
      return set;
    });
    // ===== 3B-1(PACKED_EV): Packed証拠前計算 (決定ごと1回)。証拠もkyoBiasも無ければlegacyのまま
    // 素通し(重みループ自体が全て空振りする局面でpackコストを払わない)。 =====
    let __pev = null, __partsB = null;
    if (PACKED_EV &&
        (ev.length || sigEv.length || kakEv.length || spEv.length || kpEv.length || knEv.length ||
         ksEv.length || kcEv.length || faEv.length || saEv.length || taEv.length || rcEv.length ||
         SEATS.some(s2 => s2 !== seat && kyoBiasOf(s2) !== 1))) {
      PACKED_EV_DIAG.calls++;
      __partsB = {ev, shownAfter, sig: sigEv, kak: kakEv, sp: spEv, kp: kpEv, kn: knEv,
                  ks: ksEv, kc: kcEv, fa: faEv, faShown, sa: saEv, saShown, ta: taEv, taShown,
                  rc: rcEv, rcShown};
      __pev = makePackedEvCache(__partsB);
      if (__pev === null) PACKED_EV_DIAG.fbShape++;
    }
    // 3B-2(PACKED_BC): others→SEATS index の前計算(集計語化が __pwT.handCnt を席indexで読むため)。
    // 既定(PACKED_BC=1・v203〜)ではこの配列生成とカウンタ更新が決定ごとに毎回発生する(legacy相当のPACKED_BC=0へ切り戻した場合のみ割当・カウンタ更新とも発生しない)。
    const __oIdx = PACKED_BC ? others.map(p2 => SEATS.indexOf(p2)) : null;
    if (PACKED_BC) PACKED_BC_DIAG.calls++;
    const acc = {};
    for (const p of others) {
      acc[p] = {hold: {}, exp: {}, holdU: {}};
      for (const k in KOMA_COUNT) { acc[p].hold[k] = 0; acc[p].exp[k] = 0; acc[p].holdU[k] = 0; }
    }
    let wSum = 0, w2Sum = 0;
    for (let d = 0; d < K; d++) {
      const sampled = beliefL ? sampleWorldC(view, rng, beliefL) : sampleWorld(view, rng);
      // 3B-1: packは消費が同期的なので専用1本(_BMC_PW)へ。失敗はtry単位でlegacy重みへ後退。
      let __pwT = null, __wP;
      if (__pev) {
        __pwT = packWorld(sampled, _BMC_PW, seat);
        if (__pwT === null) PACKED_EV_DIAG.fbShape++;
        else {
          try { __wP = _bmcPackedW(__pwT, __pev, __partsB, knLam, lambda, seat); }
          catch (err) { __wP = undefined; PACKED_EV_DIAG.fbErr++; }
        }
      }
      let w = 1;
      if (PACKED_EV === 1 && __wP !== undefined) {
        w = __wP; PACKED_EV_DIAG.packed++;
      } else {
      for (let j = 0; j < ev.length; j++) {
        const held = sampled[ev[j].seat].concat(shownAfter[j]);
        { const __pf = passFactor(held, ev[j], lambda);
          if (__pf !== 1) w *= dcy(ev[j].seat, __pf); }
      }
      for (const e of sigEv)
        if (!sampled[e.seat].includes("王")) w *= dcy(e.seat, LAMBDA_SIG);
      for (const e of kakEv)
        if (sampled[e.seat].includes(e.koma)) w *= dcy(e.seat, LAMBDA_KAKARI);
      for (const e of spEv)
        if (sampledHasPair(sampled[e.seat])) w *= dcy(e.seat, LAMBDA_SHIPAIR);
      for (const e of kpEv)
        if (!sampled[e.seat].includes(e.koma)) w *= dcy(e.seat, e.lam);
      for (let j = 0; j < knEv.length; j++) {
        const ah = sampled[knEv[j].seat].concat(knEv[j].shown);
        let ky = 0; for (const x of ah) if (x === "香") ky++;
        if (ky >= 2) w *= dcy(knEv[j].seat, knLam[j]);
      }
      for (const se of SEATS) {
        if (se === seat) continue;                               // 自席はサンプル世界に含まれない(クラッシュ防止)
        const kappa = kyoBiasOf(se);
        if (kappa !== 1 && sampled[se].includes("香")) w *= kappa;
      }
      for (const e of ksEv) {
        const sh = sampled[e.seat];
        if (!sh.includes("角") &&
            sh.filter(x => x === "香").length + e.kyoShown < 2) w *= dcy(e.seat, 0.05);
      }
      for (const e of kcEv) {
        const sh = sampled[e.seat];
        if (e.t === "fk") {
          if (!sh.includes(e.koma)) {
            const ky = sh.filter(x => x === "香").length + e.kyoShown;
            if (ky >= 2) w *= dcy(e.seat, e.lam2); else if (ky === 0) w *= dcy(e.seat, e.lam0);
            for (const k of ["金", "銀", "馬", "飛", "角"]) {
              if (k === e.koma) continue;
              let n2 = 0;
              for (const x of sh) if (x === k) n2++;
              for (const x of e.shown) if (x === k) n2++;
              if (n2 >= 2) { w *= dcy(e.seat, e.lamP); break; }
            }
          }
        } else if (lacksContinuation(sh.concat(e.shown))) w *= dcy(e.seat, 0.12);
      }
      for (let j = 0; j < faEv.length; j++) {
        const ah = sampled[faEv[j].seat].concat(faShown[j]);
        const __f = faFactor(faEv[j].koma, ah, faEv[j]);
        w *= dcy(faEv[j].seat, dcyT(faEv[j].seat, FA_TEMPER === 1 ? __f : Math.pow(__f, FA_TEMPER)));
      }
      for (let j = 0; j < saEv.length; j++) {
        const ah = sampled[saEv[j].seat].concat(saShown[j]);
        w *= dcy(saEv[j].seat, dcyT(saEv[j].seat, saFactor(saEv[j].koma, ah, saEv[j])));
      }
      for (let j = 0; j < taEv.length; j++) {
        const ah = sampled[taEv[j].seat].concat(taShown[j]);
        w *= dcy(taEv[j].seat, dcyT(taEv[j].seat, taFactor(taEv[j].koma, ah)));
      }
      for (let j = 0; j < rcEv.length; j++) {
        const ah = sampled[rcEv[j].seat].concat(rcShown[j]);
        w *= dcy(rcEv[j].seat, dcyT(rcEv[j].seat, rcFactor(rcEv[j].koma, ah)));
      }
      // 3B-1 shadow(PACKED_EV=2): legacy w と packed w のビット一致(Object.is)を毎回検査。採用値はlegacy。
      if (PACKED_EV === 2 && __wP !== undefined) {
        PACKED_EV_DIAG.shadow++; PACKED_EV_DIAG.cmpN++;
        if (!Object.is(w, __wP)) PACKED_EV_DIAG.mismatchW++;
      }
      }
      wSum += w; w2Sum += w * w;
      // 3B-2(PACKED_BC): mode1 は集計をカウント語のニブル直読で行う。cw は同一サンプル d で
      // pack 済みの __pwT(_BMC_PW)を再利用し、無ければ cwOf で構築する。未知駒(cwOf=-1)は
      // その席のみ legacy 集計へ後退(fbShape)。cwOf が -1 を返す駒は sampleWorld 系の pool
      // (=KOMA_COUNT 由来の既知8種)には現れないため、本番経路では到達しない防御分岐。
      if (PACKED_BC === 1) {
        for (let oi = 0; oi < others.length; oi++) {
          const p = others[oi];
          const cw = __pwT !== null ? __pwT.handCnt[__oIdx[oi]] : cwOf(sampled[p]);
          if (cw === -1) {
            PACKED_BC_DIAG.fbShape++;
            const cnt = counter(sampled[p]);
            for (const k in cnt) { acc[p].exp[k] += w * cnt[k]; }
            for (const k in cnt) if (cnt[k] > 0) acc[p].hold[k] += w;
            for (const k in cnt) if (cnt[k] > 0) acc[p].holdU[k] += 1;
            continue;
          }
          if (__pwT !== null) PACKED_BC_DIAG.reuse++; else PACKED_BC_DIAG.cwBuild++;
          PACKED_BC_DIAG.packed++;
          const a = acc[p];
          for (let t = 0; t < 8; t++) {
            const c = (cw >>> (4 * t)) & 15;
            if (c) { const k = KOMA_TYPES_ARR[t]; a.exp[k] += w * c; a.hold[k] += w; a.holdU[k] += 1; }
          }
        }
      } else {
        for (const p of others) {
          const cnt = counter(sampled[p]);
          for (const k in cnt) { acc[p].exp[k] += w * cnt[k]; }
          for (const k in cnt) if (cnt[k] > 0) acc[p].hold[k] += w;
          for (const k in cnt) if (cnt[k] > 0) acc[p].holdU[k] += 1;
        }
        // 3B-2 shadow(PACKED_BC=2): 採用値は上のlegacy集計のまま、8ニブル全駒種のカウント一致を
        // 毎サンプル検査する(cmpN=比較ニブル数・mismatchC=不一致数)。
        if (PACKED_BC === 2) {
          for (let oi = 0; oi < others.length; oi++) {
            const p = others[oi];
            const cw = __pwT !== null ? __pwT.handCnt[__oIdx[oi]] : cwOf(sampled[p]);
            if (cw === -1) { PACKED_BC_DIAG.fbShape++; continue; }
            const cnt = counter(sampled[p]);
            PACKED_BC_DIAG.shadow++;
            for (let t = 0; t < 8; t++) {
              PACKED_BC_DIAG.cmpN++;
              if (((cw >>> (4 * t)) & 15) !== (cnt[KOMA_TYPES_ARR[t]] || 0)) PACKED_BC_DIAG.mismatchC++;
            }
          }
        }
      }
    }
    const players = {};
    for (const p of others) {
      const probs = {}, exp = {}, probsU = {};
      for (const k in KOMA_COUNT) {
        probsU[k] = acc[p].holdU[k] / K;
        probs[k] = wSum ? acc[p].hold[k] / wSum : 0;
        exp[k] = wSum ? acc[p].exp[k] / wSum : 0;
      }
      players[p] = {n: view.sizes[p], probs, exp, probsU};
    }
    return {basis: lambda < 1 ? "C" : "B", K, lambda,
            ess: wSum ? Math.round(wSum * wSum / w2Sum) : 0, players};
  }
  function countsFor(st, seat) {
    const view = makeView(st, seat);
    return unseenCounts(view.hand, view.hist);
  }
  function mcEvalReceive(st, seat, opts) {
    if (st.phase !== "respond" || st.actor !== seat)
      return {ok: false, msg: "応答局面ではありません"};
    const view = makeView(st, seat);
    const attack = st.pendingAttack;
    if (!legalReceives(view.hand, attack).length)
      return {ok: false, msg: "受け駒なし（強制的になし）"};
    const r = mcDecideReceive(st, seat, view, attack,
      Object.assign({mcDets: 24, mcSeed: 1}, opts || {}));
    if (r === undefined) return {ok: false, msg: "MC未決着（サンプル不足）"};
    return {ok: true, note: r.note, pick: r.pick, means: r.means};
  }
  // この局のNS勝率をMCで推定。参照席refSeatの情報集合(=自視点)から隠れ手を標本化し、各決定化を
  // 方策でロールアウトして勝ち頻度(0..1)を返す。全情報の決定論ロールアウトは0/1に階段化するため
  // (実測で確認)、隠れ情報の不確実性を分散源とする不完全情報ゲームの公平な形勢推定。
  function gameEquityMC(st, refSeat, opts) {
    opts = opts || {};
    if (st.phase === "over") return null;
    const k = opts.k || 24;
    const view = makeView(st, refSeat);
    const rng = RNG_MK((opts.seed || 1) * 7919 + (st.history ? st.history.length : 0) * 131 + SEATS.indexOf(refSeat), "geqMC");
    const cache = makePassEvCache(view, (SAMPLER_UNIFY & 4) !== 0);
    const lambda = opts.lambda != null ? opts.lambda : 0.2;
    const tries = opts.tries || 6;
    let nsWins = 0, decided = 0;
    for (let d = 0; d < k; d++) {
      const sampled = sampleWorldW(view, rng, cache, lambda, tries);
      if (!sampled) continue;
      const sim = cloneStateForRollout(st, refSeat, sampled);
      const g = rollout(sim, refSeat, null, {noMC: true});
      if (g && g.winner) { decided++; if (team(g.winner) === "NS") nsWins++; }
    }
    return decided ? nsWins / decided : null;
  }
  return {setStyleOn, setStyleCfg, styleDiag, styleAdjust, setYieldMatchGuard, yieldMatchDiag, setKyoNextPass, kyoNextPassDiag, setMcGateEarlyReach, setMatchWinGuard, matchWinDiag, setDeterminizationV2, worldV2Metadata, diagnosticCloneStateForRollout: cloneStateForRollout, setTblTrust, tblFactorAt, setOuSignal, setAtkCwFlat, atkCwDiag, setGoshiModel, goshiModelDiag, isUnblockable, solveAttackTurn, setOuTrust, detectOuSignals, partnerSignaledOu, partnerSignaledShi, kakariGotae, shiStarted, canShiAttackC, setOppProfile, oppRatesFromCounts, setEvLambdaGate, inferPartnerHoldings, setKyouMix, setShiKyoFix, setShiCommit, setShiCommitReal, setKakariEv, kakariEvidence, setPassMirror, setShiPairEv, shiPairEvidence, setKPairEv, pairAttackEvidence, setKyoNeg, setKyoNegScope, setKyoNegClosed, kyoNegAttackEvidence, _kyClsProbe, setLedgerCal, calP, setKamizaWait, kakuSigEvidence, setKyoCode, kyoCodeEvidence, setKyoRetention, kyoBiasOf, setBeliefSharpen, setFaTemper, setBuryPairShi, setKeepShiEshi, setBuryCover, buryCoverPick, setCoopSignal, setConvTrust, convTrustOf, moveHint, coopContext, setShiRejectStrong, setShiRideKeep, setFlowbackYield, setFlowbackTh, setFlowbackPreMc, flowbackYieldPass, setShiAtkAvoid, setShiAtkAvoidMin, setUncutAtkAvoid, setOuSigShiGuard, strongNonShi, setKyoR1Wait, setKyoCertainRecv, setRuleLevel, setDiag, setRolloutOpp, modelRespAction, setLeafDd, setLeafDdLimit, setLeafDdCap, matchEquity, ddSolve, ddSolveNaive, ddRootValues, ddParAnalyze, sampleWorldW, makePassEvCache, readingNotes, komaLedger, setCountRead, setCountGate, setCountPlanConf, setCountPlanRisk, planRisk, unseenMinusPartnerLedger, sampleWorldC, setCountSample, setCountRecvp, setCountBelief, setCountBeliefMaxHand, setCountBeliefMinHist, setCountBeliefMinEss, minEssDiag, setBeliefEst, beliefEstDiag, ledgerRefine, komaLedgerMaybeRefine, setSoloSig, setOuTakeTurn, setOuTtMaxHand, setOuTtMinChain, setOuTtMargin, setOuTtDets, ouTakeTurnPick, ouChainThroughP, mcDecideReceive, pCanReceive, setRecv8OuVeto, recv8OuVetoDiag, setOukH8, oukH8Diag, setOukH2, oukH2Diag, setOukH6, oukH6Diag, setAtkConsW, setAtkConsTrust, atkConsDiag, setShiProto, shiProtoDiag, shiCommitLive, shiCommitReleased, shiProtoDeviation, shiSelfCommitted, recvWidthNonShi, partnerFinishPtsEst, enemyShiRemaining, partnerFinishPLess, shiProtoC18OkNC, shiImmune, enemyShiExhausted, pEnemyReceives, isFirstRound, SEATS, KOMA_COUNT, POINTS, UNCUTTABLE, team, nextSeat, partnerOf, mcEvalReceive, gameEquityMC, countsFor, freshSolverProbe, puzzleTruthProbe, beliefExact, beliefMC,
          mulberry32, shuffle, fullDeck, counter,
          newGameState, advance, canAttackKing, validReceive, legalReceives, legalAttacks,
          maskHistoryFor, makeView, unseenCounts, solveWin, checkKingAtkOk,
          policyAction, sampleWorld, setOuHide, setOuDeferAttack, setP4bC, setPassCal, passLR, setPassComb, setGoshiHard, goshiHardDiag, resetGoshiHardDiag, sampleWorldGoshi, setGoshiTries,
          setDominanceMaxpts, enemyNoRecvUncut,
          setLedgerPolicyEvid, setLedgerPolicyKoma, setSamplerUnify, setBuryFix, setLedgerH3Soft,
          setDdAdapt, setDdAdaptMax, setDdAdaptBlock, setDdAdaptZ,
          setMcAdapt, setMcAdaptBase, setMcAdaptBlock, setMcAdaptMax, setMcAdaptZ, setMcAdaptMinDets,
          setAtkDdAdapt, setAtkDdAdaptMax, setAtkDdAdaptBlock, setAtkDdAdaptZ,
          setOuSigMirror, ouSigAvoidNow, setPassOuLam, setPassOuHum,
          certainCore, aiVoteAsPartner, dealOnce, goshiCheck,
          estimatePartnerShi, shouldShiAttack, partnerShiSignalAt,
          setShiTeam, setShiTeamTh, setShiTeamThGoshi, setShiTeamDefault,
          playOneGame, selfTest,
          setPackedDd, packedDdDiag,
          setPackedWorld, packedWorldDiag, packedWorldSrc, packWorld, unpackWorld, makePackedWorld,
          setPackedEv, packedEvDiag, cwOf, hasPairC, distinctC, lacksContinuationC,
          passViolatesC, passFactorC, faFactorC, saFactorC, taFactorC, rcFactorC,
          makePackedEvCache, _swwPackedW, _bmcPackedW,
          setPackedBc, packedBcDiag,
          setPackedSolve, packedSolveDiag,
          // 3B-1 検証専用: 網羅差分テスト・ベンチ用のlegacy参照(本番使用禁止)
          passViolates, passFactor, sampledHasPair, lacksContinuation, dcy, dcyT,
          // 3B-0 検証専用API(ベンチ・RNG計装・fbNoCtx動的テスト。本番使用禁止)
          setRngFactory, _pwPrepLegacy, regsEqual, _ddRootValuesWorld: ddRootValuesWorld,
          _pwPackRootCtx: PKDD.packRootCtx, _benchPackLegacy: PKDD._benchPackLegacy, _benchLoadPacked: PKDD._benchLoadPacked};
})();
