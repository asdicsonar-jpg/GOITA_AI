// ごいた — Service Worker
// 対象: index.html (build v244.4, SHA-256 17390d3f6a602c18ffe396eb68975cee0ccfb22ac178143a81df174568a3fbcf)
//
// v205: A-1「ddSolve の Packed 化(PACKED_SOLVE、既定0=legacy)」。出荷既定では1行も
// 実行されない基盤整備であり、着手列SHA-256 は v204 と完全一致することを機械確認済み。
// v206: A-2「レイテンシ予算の再配分(TEMPO_BUDGET、既定0)」。app層のみでエンジンは無変更、
// 既定0では v205 と完全NULL等価。1 でも着手列は変わらないことを実ブラウザ(観戦モード)で確認済み。
// v207: 振り返り画面のレイアウト崩れ修正(CSSのみ・JSは1行も変えていない)。タッチ端末で
// 手一覧の行が44pxに潰れて本文とボタンが重なる件、形勢グラフが全端末で潰れる件、
// 課題が無い局でも「60秒で解き直す」が出て押しても何も起きない件の3点。
// v208: 右上の版数バッジをボタン化し、押すと「更新内容」(前の版からの変更点)を表示する。
// 版数は APP_CHANGELOG の先頭から自動生成するので、以後 v198 のまま取り残されることはない。
// エンジン(G/G_B)は両ブロックとも v207 とバイト完全一致。
// v209: 相手の持ち駒推測(beliefMC 精緻化)を手駒8枚でも行う既定に変更(COUNT_BELIEF_MAXHAND 6→8)。
// 初手伏せ(証拠なし)は除外(COUNT_BELIEF_MINHIST=1 新設)。エンジン G/G_B の既定値・ゲート条件のみ。着手列は測定範囲で不変。
// v210: 相手の持ち駒推測(beliefMC)の pHold を制御変量つき推定量 cvs = clip(A + c_k + (W − U)) で書く既定に変更
//       (BELIEF_EST 新設・既定 "cvs"、setBeliefEst("") で v209 と同一)。推定の雑音分散 −41%、Brier −0.0016〜−0.0018。着手列は 1.6〜2.0% のマッチで分岐(得点は不変。v210 実装レポート rev.2 の実測は 1/150 マッチ — v213 で併記)。
// v211: 手駒 8 枚・敵攻めで規則が王切りする局面に限り、受け MC(dets 16)の対標本 z ≥ 1.64 なら王を温存して通す(RECV8_OU_VETO 新設・既定 1、
//       setRecv8OuVeto(0) / #recv8=0 で v210 と同一)。分岐あたり +5.04 点、h2h 600 ペア非劣性 PASS、4 席合計で 25 局に 1 回。
// v212: 相方の「なし」の読み(王温存バケットの λ)を手駒 8 枚で分けて v211 の打ち筋に合わせて較正(OUK_H8 新設・既定 1、
//       setOukH8(0) / #oukh8=0 で v211 と同一)。打ち筋は直接変えない。h2h 600 ペア非劣性 PASS。
// v212.1: UI-1(局面コード / パス履歴 / 観戦時の手駒公開)。UI 層のみ・エンジン G/G_B/T1 は v212 と byte 同一。新設定 2 つは既定 OFF。
// v213: v212.1 以前の build ヘッダ 115 本を index.html から docs/BUILD_HISTORY_index.md へ外出し(gzip −111 KB)。エンジン G/G_B は v212 / v212.1 とバイト同一。
// v214: 手駒 2 で敵の攻めを通した席の王温存 λ を実測(王あり・王切り経路で通し 0/2,176 機会)に合わせて床 0.05 に(OUK_H2 新設・既定 1、
//       setOukH2(0) / #oukh2=0 で v213 と同一)。手駒 {6,4}/{8} の λ は v213 と同一。
// v215: 手駒 {6,4} で敵の攻めを通した席の王温存 λ を v212 方策の実測(帯 L2)に合わせて較正(OUK_H6 新設・既定 1、setOukH6(0) / #oukh6=0 で v214 と同一)。
//       v214(OUK_H2)は未配信のまま本版に含む。手駒 {8}/{2} の λ は v214 と同一。
// v216: 台帳精緻化(相手の手の読みの詳細化)が、実効標本数の低さを理由に結果を捨てて粗い近似へ戻していた処理を撤廃
//       (既定 1、setCountBeliefMinEss(12) / #miness=12 で v215 と同一)。打ち筋の規則・王温存バケットの λ は v215 と同一。
// v219: 終盤(総手駒 ≤ 16・手駒 ≤ 4)の攻めの DD-PIMC で、候補世界ごとに他席の履歴を規則方策で再生し観測との不一致数 k で 0.2^k の重みを付ける(v218 = 0.5^k は未配信)
//       (ATK_CONS_W 新設・既定 1、setAtkConsW(0) / #atkcons=0 で v216 と着手列が 1 手も変わらない)。対人席は表整合性の事後で減衰(setAtkConsTrust)。
// v219.2: UI-2（駒数の長押し表示 / 観戦の残り点 / プレイスタイル / 席の交換 / サマリー画像）＋ UI-3 第 1 便（開始画面 / 受けの助言 / 2 タップ確定 / タップ領域 / 自動振り返り既定 OFF）＋ 継ぎ目の修正（駒数の長押しを補助として揃える）。UI 層のみ・エンジン区画は v219 と byte 同一。v219.1 は未配信のまま本版に含む。
// v219.3: 席の呼び方を自分・相方・上家・下家に統一（観戦・サマリー画像・練習の帯・保存する棋譜も）。UI 層とマークアップのみ・エンジン区画は v219.2 と byte 同一。
// v219.4: 開始画面の「初心者向け・完全ガイド」を同じ位置で1行に折りたたみ（押すと今までどおり開く）。表示制御のみ・エンジン区画は v219.3 と byte 同一。
// v219.5: 対局プリセットの相手AIを一段ずつ上げ（はじめて＝標準AI・腕試し＝強いAI・大会仕様＝最強AI。大会仕様は相方も最強AI）、出場前チェックリストの勝ち越し判定を強いAI以上に広げた。設定値と表示のみ・エンジン区画は v219.4 と byte 同一。
// v220.0: し攻めコミット中に Solver の非確定プランや確定プランが別の駒(王攻め等)へ逸れる経路を条文で縛り、敵のし攻めで即刻中止し、コミット中の敵の非し攻めはし以外の駒で受ける(SHI_PROTO 既定2、setShiProto(0) / #shiproto=0 で v219.5 と着手列が同一)。
// v220.1: 相方のし攻めへの応じ方を条文どおりにし(初回応答はし枚数と受け幅で決め、自分もし攻めした後はしを受けに回さず通し、相方リーチのし攻めは自分に確定上がりが無ければ通す)、しを受けた直後の攻めを符丁の意味に合わせる(SHI_PROTO 既定2、setShiProto(2) / #shiproto=2 で v220.0 と着手列が同一)。
// v220.2: 相方がリーチでしで攻めてきたときは原則として相方に上がらせ(敵の誰かが残り2枚で上がりそうな時だけ自分が先取り。K-4)、自分に確定上がりが無ければ無条件に譲り、C-17 中止後の漏れとコミット中の余剰整理でのし伏せを直し、し受け直後はかかり応えよりしの符丁を優先する(SHI_PROTO 既定4、setShiProto(3) / #shiproto=3 で v220.1 と着手列が同一)。
// v220.3: 敵の し攻め中は自分の し が敵の残りより多くても温存して枯らし(Q6・C-13)、相方リーチの し攻めは確定でない Solver プランでは受けず(Q7・C-18末尾)、確定プランでは見えない駒からの分布で相方の上がり点を見積もり自分の方が高いと想定されるときは受けて上がり、そうでなければ譲る(同点は譲る)。ただし敵の誰かが残り 2 枚で上がりそうなときは、これまでどおり自分が先に受けて上がる(K-4。Q8・K-16)。SHI_PROTO 既定5、setShiProto(4) / #shiproto=4 で v220.2 と着手列が同一。
// v220.4: 自軍のし攻めコミット中は敵の残りしを枯らしの計数enemyShiRemainingで数え(起点はチームの1攻め目。Q9・C-09)、自分もしで攻めた後の相方のし攻めはし3枚以下なら確定プランでも例外(敵リーチ・確定点が最高点駒以上)のときだけ受ける(Q10・C-16一般化)。敵のしを受けて枯らしたら自軍からしで攻めに転じ(Q11・C-13逆し攻め)、敵のし攻め中の伏せは王を伏せない(Q12・C-10。裁定H-5・H-6)。読みヒントの表示は従来どおりの確率のまま(裁定H-1)。SHI_PROTO 既定6、setShiProto(5) / #shiproto=5 で v220.3 と着手列が同一。
// v220.5: 相方がリーチでしで攻めてきたときの応答は、C-07の門でなくC-18の点比較で確定上がりの可否を決める(Q14・裁定L-1)。敵のし攻め中の伏せで手駒がしと王だけならしを伏せるのはSolverの門でも逸脱としない(Q15・裁定L-5)。自分もしで攻めた後の相方のし攻め(相方リーチでない)にし3枚以下で応答するときは、確定上がりの手順があれば受けて、その手順の攻めを打つ(次の攻め番からはC-07に戻る。Q17・裁定L-6・L-8)。SHI_PROTO 既定7、setShiProto(6) / #shiproto=6 で v220.4 と着手列が同一。
// v220.6: UI の不具合の直し（再開の乱数・対局中の棋譜・調整の保存・吹き出しとトーストの幅・残り駒表・詰めの成績の二重計上・未定義の CSS 変数・描画の無駄・表記・教材の開始と途中退出・初回の既定・読み込み中の開始ボタン）。エンジン区画は v220.5 と byte 一致。
// v220.7: 短い入門コース（3 場面・5 着手）と助言つきの 1 局練習を配信（apply_quickstart_v2.py・検討書 B7 の直しを含む）。エンジン区画は v220.6 と byte 一致。
// v220.8: 小さな直しと UI の整理（apply_v220_8.py）。本体の事前キャッシュを 1 本にし、成功した応答だけを保存。エンジン区画は v220.7 と byte 一致。
// v220.9: PC の 2 列配置（apply_v220_9.py）。エンジン区画は v220.8 と byte 一致。
// v220.10: 打つ前の相方への伝わり方（apply_v220_10.py）。エンジン区画は v220.9 と byte 一致。
// v220.11: 1 手戻す（apply_v220_11.py）。エンジン区画は v220.10 と byte 一致。
// v220.12: 今日の一局＋Q-2（apply_v220_12.py）。エンジン区画は v220.11 と byte 一致。
// v220.13: 前からある記録の不具合 5 件と Q-3（apply_v220_13.py）。エンジン区画は v220.12 と byte 一致。
// v220.14: 勝負の番号・五し相談・詰めごいたの記録の直し（apply_v220_14.py）。エンジン区画は v220.13 と byte 一致。
// v220.15: 2タップの案内・フリックのみのキーボード・保存の確認の最初のフォーカス・読みヒントの説明の文言（apply_v220_15.py）。エンジン区画は v220.14 と byte 一致。
// v220.16: フリック一式（apply_v220_16.py）。エンジン区画は v220.15 と byte 一致。
// v220.17: フリックと長押しの開始領域を輪（タップ領域）にそろえた（apply_v220_17.py）。エンジン区画は v220.16 と byte 一致。
// v220.18: 持ち越しの直し（apply_v220_18.py）。エンジン区画は v220.17 と byte 一致。
// v220.19: 配りの途中で止まる・局番が飛ぶ不具合の直し（apply_v220_19.py）。エンジン区画は v220.18 と byte 一致。
// v220.20: 小さな不具合の直し 12 件（apply_v220_20.py）。エンジン区画は v220.19 と byte 一致。
// v220.21: 不具合の直し（apply_v220_21.py）。エンジン区画は v220.20 と byte 一致。
// v220.22: 不具合 3 件の直し（apply_v220_22.py）。エンジン区画は v220.21 と byte 一致。
// v220.23: キーボードの1手戻す・スマホの手番の枠・駒札の固定表示（apply_v220_23.py）。エンジン区画は v220.22 と byte 一致。
// v220.24: 読みヒントの数字を 0%・100% と言い切らない（apply_v220_24.py）。エンジン区画は v220.23 と byte 一致。
// v220.25: 今日の一局の戻り・手駒の見出し・練習の5し宣言・振り返りの文字の色（apply_v220_25.py）。エンジン区画は v220.24 と一致。
// v220.26: 生成りの残りの淡い文字・読みの枠の札と空の枠（apply_v220_26.py）。エンジン区画は v220.25 と一致。
// v220.27: 振り返りの朱と助言の符丁札の hover（apply_v220_27.py）。エンジン区画は v220.26 と一致。
// v220.28: 振り返りから定石の試す（apply_v220_28.py）。エンジン区画は v220.27 と一致。
// v220.29: 教材の押し間違いの案内（apply_v220_29.py）。エンジン区画は v220.28 と一致。
// v220.30: はじめての方の順番（apply_v220_30.py）。エンジン区画は v220.29 と一致。
// v220.31: ガイドの戻ると実演の一時停止（apply_v220_31.py）。エンジン区画は v220.30 と一致。
// v220.32: 巻の並べ替え（apply_v220_32.py）。エンジン区画は v220.31 と一致。
// v220.33: 学ぶこと・覚えること・確認の1問（apply_v220_33.py）。エンジン区画は v220.32 と一致。
// v220.34: 容量確保（apply_v220_34.py）。エンジン区画は v220.33 と一致。
// v220.35: MSR-C 上の段の畳み方（apply_v220_35.py）。エンジン区画は v220.34 と一致。
// v220.36: 小さい字の下限と対の駒の当たり判定（apply_v220_36.py）。エンジン区画は v220.35 と一致。
// v220.37: 横の席の強さの札を 2 行目に（spec v220_37_apply.py）。エンジン区画は v220.36 と一致。
// v220.38: T1 の重みの詰め方を変えた（lib/t1pack.py・中身は v220.37 と同じ）。エンジン区画は v220.37 と一致。
// v220.39: 第2エンジン G_B を第1エンジンとの差で持つ（lib/gbpack.py・組み立てた文は v220.38 と同じ）。
// v220.40: 横の席の札の 2 行目を駒の置き場の上の余白に重ねる（spec v220_40_apply.py）。エンジン区画は v220.39 と一致。
// v220.41: 巻マップの所要時間・スポットの名前の札（spec v220_41_apply.py）。エンジン区画は v220.40 と一致。
// v220.42: 狭い画面で手駒を操作の帯の上に（spec v220_42_apply.py）。エンジン区画は v220.41 と一致。
// v220.43: 教材の文に予測の問いと失敗例との違い（spec v220_43_apply.py）。エンジン区画は v220.42 と一致。
// v220.44: 王持ちの合図のしのリーチ守り・棋譜の上がりの駒（spec v220_44_apply.py）。エンジン A の 1 行を変えた。
// v220.45: 受け上がりを外す（spec v220_45_apply.py）。エンジン A の 7 か所を変えた。
// v220.46: 逆し攻めとバラバラの手（spec v220_46_apply.py）。エンジン A の 5 か所と教材の 2 か所を変えた。
// v220.47: 安全牌を残す伏せと共有リンクの棋譜（spec v220_47_apply.py）。エンジン A の 2 か所と UI の 1 か所を変えた。
// v220.48: バラバラの手と逆し攻めの文（spec v220_48_apply.py）。教材・定石の文とエンジン A の理由の文を変えた。
// v220.49: バラバラの巻の最後の歩の文（spec v220_49_apply.py）。教材の文 1 本を変えた。
// v220.50: バラバラの巻の 1・4 歩目の文（spec v220_50_apply.py）。教材の文 2 本を変えた。
// v220.51: 強いAIの悪手を減らす 第1便（spec v220_51_apply.py）。エンジン A の 8 行を変えた。
// v220.52: 手駒 5 枚の攻めも全読みの MC（spec v220_52_apply.py）。エンジン A の 2 行を変えた。
// v220.53: 相方リーチの し は敵が受ける見込みが低いときだけ通す（spec v220_53_apply.py・C-18 v1.5）。エンジン A の 3 行を変えた。
// v220.54: 最後の香・最後の し・相方の攻めの受け方（spec v220_54_apply.py・KYO・SGL・PRB）。エンジン A の 6 行を変えた。
// v220.55: 最強AIのデータが読めないときに知らせる（spec v220_55_apply.py・T1R・C18T）。エンジンは変えない。
// v220.56: T1 の重みを丸めた（lib/t1quant.py・表 v220_56_apply.py の MODE）。G・G_B と T1 のエンジンは v220.55 と一致。
// v220.57: エンジンの注釈 1 行を直した（v220_57_apply.py・OTC）。AI の判断は v220.56 と同じ。
// v220.58: 最強AIが読めないときの窓を配る前に出す（v220_58_apply.py・T1G）。AI の判断は v220.57 と同じ。
// v220.59: 最強AIが読めないときの窓を Esc・外のクリックで閉じない（v220_59_apply.py・T1L）。AI の判断は v220.58 と同じ。
// v221.0: 強いAIの攻めの読み（TA-02A）と 5 し の相談（TA-04）・棋譜分析の出し口（v221_0_apply.py）。
// v221.1: 記録の守り（v221_1_apply.py・DPS・DPQ・DPI）。保存・再読み込み・書き出しと読み込みで棋譜と成績を失わない。AI の判断は v221.0 と同じ。
// v221.2: 練習から今の対局へ戻る・局面の作り直しの検査・巻き戻しの権限（v221_2_apply.py・PSR・RBS・RWP）。AI の判断は v221.1 と同じ。
// v221.3: 詰めごいたの窓の文を、元の局に戻れる動きに合わせる（v221_3_apply.py・PZT）。AI の判断は v221.2 と同じ。
// v221.4: 棋譜の番号と始まりの条件の記録・巻き戻しは今の勝負の棋譜だけ（v221_4_apply.py・RID・RWL）。AI の判断は v221.3 と同じ。
// v221.5: 振り返りの「確かめた見直し」（最後の 2 枚の伏せ）・応答の数え直し・点の文の言い直し（v221_5_apply.py・PFA・LSD・RSP・CRA・DLR）。AI の判断は v221.4 と同じ。
// v221.6: 振り返りの途中の手の上がり筋の確認（v221_6_apply.py・KFC）。AI の判断は v221.5 と同じ。
// v221.7: 今回の 1 問（v221_7_apply.py・KFQ）。AI の判断は v221.6 と同じ。
// v222.0: 強い AI の勝負の評価に先取点を渡す（v222_0_apply.py・MEQ）。エンジンの便。先取点 150 の手は v221.7 と同じ。
// v223.0: 5 し の相談の票に先取点を渡す（v223_0_apply.py・GST）。エンジンの便。先取点 150 の票は v222.0 と同じ。指し手は変わらない。
// v223.1: 勝ちの演出の間に次の局へ進んだ時、終わった局の自動の振り返りを開かない（v223_1_apply.py・WCG）。UI の便。エンジン・保存は v223.0 と同じ。
// v223.2: 教材の設定に戻るの後始末と、振り返りを閉じた後の対局の続き（v223_2_apply.py・TXS）。UI の便。エンジン・保存の形は v223.1 と同じ。
// v223.3: 保存した対局の破棄の確認の窓と、プリセットの選択の読み上げ（v223_3_apply.py・RDC・LAP）。UI の便。エンジン・保存の形・画面の並びは v223.2 と同じ。
// v223.4: プリセットの選択の印を、今の設定と合っている時だけ付ける（v223_4_apply.py・LMJ）。UI の便。エンジン・保存の形・画面の並びは v223.3 と同じ。
// v223.5: 相手・相方の AI の段を保存する（v223_5_apply.py・STS）。UI の便。エンジン・対局と記録の保存の形は v223.4 と同じ。
// v223.6: はじめの画面の配置と字の色（v223_6_apply.py・LAY・CTR）。UI の便（CSS と HTML）。JS・エンジン・保存の形は v223.5 と同じ。
// v223.7: はじめの画面の小さい字と、文字を大きくした時の題字（v223_7_apply.py・SFT・RFL）。UI の便（CSS だけ）。HTML・JS・エンジン・保存の形は v223.6 と同じ。
// v223.8: 保存が無い時は稽古札をカードの下へ・主操作のボタンの字を 16px に（v223_8_apply.py・KPL・MBF）。UI の便。稽古札の中身と出る条件・エンジン・保存の形は v223.7 と同じ。
// v223.9: 局の終わりの帯を、振り返り・練習から戻った後も同じ並びに／流局の局も共有できる（v223_9_apply.py・OBK・SHO）。UI の便。エンジン・保存の形・解析は v223.8 と同じ。
// v223.10: 合図・受けの助言・悪手ツアーの文の言い直し（v223_10_apply.py・SGT・MGT・TET）。UI の便（文だけ）。出る条件・働き・エンジン・保存の形は v223.9 と同じ。
// v223.11: 成績の窓に 選択の傾向（件数）（v223_11_apply.py・KFT・KF-03 案 A）。UI の便。エンジン・保存の形・今の成績と解析は v223.10 と同じ。
// v223.12: はじめの画面に 学ぶ・記録 の入口（v223_12_apply.py・ENT）。UI の便。エンジン・保存の形・それぞれの窓の中身は v223.11 と同じ。
// v223.13: 選択の傾向（件数）で助言を出した局を別にする・条件の内訳を添える（v223_13_apply.py・HNT）。UI の便。エンジン・保存の形・成績の集計は v223.12 と同じ。
// v223.14: 対局中の 成績の対象外 の札・振り返りと観戦の 全公開 の札（v223_14_apply.py・XTG・OTG）。UI の便。エンジン・保存の形・成績の集計は v223.13 と同じ。
// v223.15: はじめの画面の 学ぶ・記録 に 調整 と 過去の局（v223_15_apply.py・ADJ・PGL）。UI の便。エンジン・保存の形・調整の窓の中身・振り返りは v223.14 と同じ。
// v223.16: 状況表示を高さの足りる広い画面でも出す・出せる駒の下に線（v223_16_apply.py・TFW・LGM）。UI の便。CSS だけ。エンジン・保存の形は v223.15 と同じ。
// v223.17: 駒数ボタンを押して出したままに・動きを減らす 設定（v223_17_apply.py・CPN・RMO）。UI の便。エンジンは v223.16 と同じ。
// v223.18: 出したままの駒数の表を盤のすぐ下へ・出せない駒はタップで駒札（v223_18_apply.py・CPS・KTP）。UI の便。エンジンは v223.17 と同じ。
// v223.19: はじめの画面へ戻るボタンの名前を揃える・小さい駒数の表は数字だけ・札が開いていても 1 回のタップで駒が出る（v223_19_apply.py・NAM・CP2・KT2）。UI の便。エンジンは v223.18 と同じ。
// v223.20: 選択の傾向の一覧から、その手を 1 問で開く（v223_20_apply.py・KQL）。UI の便。エンジンは v223.19 と同じ。
// v223.21: 振り返りで、選んだ 1 手をほかの候補と推定で比べる（v223_21_apply.py・KFE）。UI の便。エンジンは v223.20 と同じ。
// v224.0: 相方の合図の文をし攻めに（v224_0_apply.py・SKW）。エンジンの便（文だけ）。指し手・出る条件・保存の形は v223.21 と同じ。
// v225.0: 受攻の整合の直し（v225_0_apply.py・P0・HINT）。エンジンの便。保存の形は v224.0 と同じ。
// v226.0: P4-b 方式 C（v226_0_apply.py・P4B）。エンジンの便。保存の形は v225.0 と同じ。
// v227.0: P1-a′（v227_0_apply.py・P1A2）。エンジンの便。保存の形は v226.0 と同じ。
// v228.0: し攻め中の受け確率の言い方（v228_0_apply.py・RRT）。エンジンの文だけ。保存の形は v227.0 と同じ。
// v229.0: Solver の予約を書いた時の手に結び付ける（v229_0_apply.py・RSV）。保存の形は v228.0 と同じ。
// v230.0: B6（v230_0_apply.py・B6）。エンジンの便。保存の形は v229.0 と同じ。
// v231.0: B8K・OUT（v231_0_apply.py）。エンジンの便。保存の形は v230.0 と同じ。
// v232.0: B8KP（v232_0_apply.py）。エンジンの便。保存の形は v231.0 と同じ。
// v233.0: B4U（v233_0_apply.py）。エンジンの便。保存の形は v232.0 と同じ。
// v234.0: GS（v234_0_apply.py）。エンジンの便。保存の形は v233.0 と同じ。
// v235.0: PC（v235_0_apply.py）。エンジンの便。保存の形は v234.0 と同じ。
// v235.1: PM（v235_1_apply.py）。UI の便。エンジン・保存の形は v235.0 と同じ。
// v237.0: GE・GC（v237_0_apply.py）。エンジンの便。保存の形は v235.1 と同じ。
// v238.0: SKeq（v238_0_apply.py）。エンジンの便。保存の形は v237.0 と同じ。
// v239.0: 5しの相方とのし攻め・理由の文の直し（v239_0_apply.py）。エンジンの便。保存の形は v238.0 と同じ。
// v239.1: GW（v239_1_apply.py）。UI の便。エンジン・保存の形は v239.0 と同じ。
// v239.2: PT・GC（v239_2_apply.py）。UI の便。エンジン・保存の形は v239.1 と同じ。
// v240.0: エンジンの死んだコードの整理（v240_0_apply.py）。エンジンの便（挙動は変えない）。保存の形は v239.2 と同じ。
// v241.0: エンジンの死んだコードの整理（v241_0_apply.py）。エンジンの便（挙動は変えない）。保存の形は v240.0 と同じ。
// v241.1: 遊び方と定石の文から受け上がりを外す（v241_1_apply.py）。UI の便。保存の形は v241.0 と同じ。
// v242.0: エンジンの死んだコードの整理 3 回目（v242_0_apply.py）。エンジンの便（挙動は変えない）。保存の形は v241.1 と同じ。
// v243.0: 規範 C-08 の守り・G_B の組み立ての照らし（v243_0_apply.py）。エンジンの便。保存の形は v242.0 と同じ。
// v243.1: VID 対局を動画や GIF にして渡す・PC は打っている画面の録画（v243_1_apply.py）。UI の便。保存の形は v243.0 と同じ。
// v243.2: MP4 動画を X に上げられる MP4（H.264・AAC）にする（v243_2_apply.py）。UI の便。保存の形は v243.1 と同じ。
// v243.3: UI の便 1（U3 互角の線・U5 応答の記録・U4 文字を大きく・v243_3_apply.py）。保存の形は v243.2 と同じ。
// v243.4: UI の便 2（U1 推奨は開くまで出さない・U2 定石だけなら…の対比・v243_4_apply.py）。保存の形は v243.3 と同じ。
// v243.5: 録画して観戦・録画の後の窓の並べ直し・長さの知らせ・共有の URL の付け替え（v243_5_apply.py）。保存の形は v243.4 と同じ。
// v243.6: 勝負の終わりの局ごとの点・テーマ「端末に合わせる」（v243_6_apply.py）。保存の形は v243.5 と同じ。
// v243.7: PC の AI分析を右の列に・PC のキーで打つ（v243_7_apply.py）。保存の形は v243.6 と同じ。
// v243.8: スマホの横向きで「縦にしてください」の帯（v243_8_apply.py）。保存の形は v243.7 と同じ。
// v243.9: 設定の読み書きを 1 つの表から（v243_9_apply.py）。保存の形は v243.8 と同じ。
// v243.10: 設定の入口を「調整」の窓に 1 つに（v243_10_apply.py）。保存の形は v243.9 と同じ。
// v243.11: 成績の窓を 3 つのタブに（v243_11_apply.py）。保存の形は v243.10 と同じ。
// v244.0: G_B の組み立てを関数の差し替えに（v244_0_apply.py・D3）。エンジンの便（組み立てた B は v243.11 と同じ）。保存の形は v243.11 と同じ。
// v244.1: 今日の一局の対AI基準差（v244_1_apply.py）。保存の形は v244.0 と同じ。
// v244.2: 仲間内のセット対戦（v244_2_apply.py）。新しい保存 goita_dup_*_v1。ほかの保存の形は v244.1 と同じ。
// v244.3: 振り返りで仮説を試す・#study=（v244_3_apply.py）。保存の形は v244.2 と同じ。
// v244.4: 局面エディタ・途中局面の #study=（v244_4_apply.py）。保存の形は v244.3 と同じ。
//
// このファイルは index.html と同じディレクトリに配置すること。index.html 側は
// すでに以下の登録コードを持っている(http(s)配信時のみ有効。file://や未配置時は
// 静かに無視されるため、このファイルが無くてもゲーム自体は問題なく動く):
//
//   navigator.serviceWorker.register("sw.js")
//
// 【重要】次に index.html を更新して配信し直すときは、必ず CACHE_NAME の版数を
// 繰り上げること(例: goita-v207 → goita-v208)。繰り上げを忘れると、既にこの
// アプリを開いたことがある端末には古いキャッシュが残り続け、新しい index.html が
// 配信されない(PWAの典型的な事故)。

// Web 公開版（mkweb.py）: 上の注釈の sha は単一 HTML 版の物。この SW が配る Web 版の index.html は sha256 2970ce783bccc9254f6e050c126fe98318b0e60d88fcd29489400fabc08c54be、重みは t1w.84589aaf8f4a.js（sha256 84589aaf8f4af589b76912cb3eb8e3ff71a21434a9cf65ab025c6afb8d03a5ae）。

// ===== Web 公開版（harness/kit/mkweb.py が作る・軽量化 W1b）=====
// W1 との違い（Web 版の直しの提案 2026-11-07 の P1〜P3・7.1〜7.3）:
//   - キャッシュの名前に配信の場所（スコープのパス）を入れる。同じオリジンのほかの場所の物は消さない。
//   - 本体のキャッシュの名前を、版と Web 版の index の sha で一意にする。最後に「できた」の印（MARK）を書き、印のある物だけを使う。
//   - install で、HTML と重みの中身を sha256 で照らす。合わなければ install を失敗させる（前の版の SW とキャッシュはそのまま）。
//     失敗のときに消すのは、この回に作りかけた本体のキャッシュだけ（名前が一意なので、前の版の物ではない）。
//   - HTML をネットワークから取ったとき、この版の sha と同じときだけ保存する（別の版の HTML で正常なオフライン用を上書きしない）。
//   - キャッシュへの書き込みは event.waitUntil で待つ。
const SCOPE = new URL(self.registration.scope);
const PFX = "goita|" + SCOPE.pathname + "|";
const BUILD = "v244.4+2970ce783bcc";
const CACHE_NAME = PFX + "shell|" + BUILD;
const ASSET_CACHE = PFX + "assets";
const INDEX_SHA = "2970ce783bccc9254f6e050c126fe98318b0e60d88fcd29489400fabc08c54be";
const ASSETS = [{"u": "t1w.84589aaf8f4a.js", "sha256": "84589aaf8f4af589b76912cb3eb8e3ff71a21434a9cf65ab025c6afb8d03a5ae", "bytes": 2443143}];
const MARK = new URL("__goita_complete__", SCOPE).href;
const PRECACHE_OPTIONAL = [
  "manifest.json",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png"
];

async function sha256(buf) {
  const d = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, "0")).join("");
}
async function okBody(res, want) {   // 応答が 200 で、中身の sha256（と長さ）が want と同じか。res そのものは読まない
  if (!res || !res.ok) return false;
  const b = await res.clone().arrayBuffer();
  if (want.bytes != null && b.byteLength !== want.bytes) return false;
  return (await sha256(b)) === want.sha256;
}
async function shellReady() {        // この版の本体のキャッシュが「できた」か
  if (!(await caches.has(CACHE_NAME))) return null;
  const c = await caches.open(CACHE_NAME);
  return (await c.match(MARK)) ? c : null;
}

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil((async () => {
    if (await shellReady()) return;                             // 同じ版がもうできている
    try {
      const ac = await caches.open(ASSET_CACHE);
      for (const a of ASSETS) {
        const abs = new URL(a.u, SCOPE).href;
        if (await okBody(await ac.match(abs), a)) continue;      // 同じ中身がもうある
        let res = await caches.match(abs);                       // 前の名前のキャッシュにある物も使う（取り直さない）
        if (!(await okBody(res, a))) res = await fetch(abs, {cache: "force-cache"}).catch(() => null);
        if (!(await okBody(res, a))) res = await fetch(abs, {cache: "reload"}).catch(() => null);
        if (!(await okBody(res, a))) throw new Error("重みが取れない・中身が違う: " + a.u);
        await ac.put(abs, res);
      }
      await caches.delete(CACHE_NAME);                           // 印の無い作りかけを捨てる（この版の物だけ）
      const shell = await caches.open(CACHE_NAME);
      const html = await fetch(SCOPE.href, {cache: "no-cache"});
      if (!(await okBody(html, {sha256: INDEX_SHA}))) throw new Error("HTML がこの版の物でない");
      await shell.put(SCOPE.href, html);
      await Promise.all(PRECACHE_OPTIONAL.map((u) => shell.add(u).catch(() => {})));   // 無くてもよい物
      await shell.put(MARK, new Response(BUILD));                // 最後に「できた」の印
    } catch (e) {
      await caches.delete(CACHE_NAME);                           // この回に作りかけた物だけを消す
      throw e;                                                   // install を失敗させる（前の版の SW とキャッシュのまま）
    }
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) {
      if (k === CACHE_NAME || k === ASSET_CACHE) continue;
      if (k.startsWith(PFX + "shell|")) { await caches.delete(k); continue; }   // この場所の前の版
      if (k.startsWith("goita|")) continue;                                      // ほかの場所の物は消さない
      if (k.startsWith("goita-")) {                                              // 場所の入っていない前の名前: 中身が全部この場所の物なら消す
        const rs = await (await caches.open(k)).keys();
        if (rs.every((r) => r.url.startsWith(SCOPE.href))) await caches.delete(k);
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
  // 重み: キャッシュにあればそれを返す。無ければ取って、この版の重みで中身が合うときだけ保存する
  if (url.pathname.startsWith(SCOPE.pathname) && /^(assets\/)?t1w\.[0-9a-f]{12}\.js$/.test(url.pathname.slice(SCOPE.pathname.length))) {   // W1c: 重みは一番上（前の作りの assets/ の中の物も同じに扱う）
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
  // 本体（HTML）はネットワーク優先。この版の HTML（sha が同じ）のときだけ保存する
  if (req.mode === "navigate" || req.destination === "document") {
    const isShell = url.pathname === SCOPE.pathname || url.pathname === SCOPE.pathname + "index.html";
    const p = fetch(req).then((res) => ({res, copy: (isShell && res && res.ok) ? res.clone() : null}));
    event.waitUntil(p.then(async (x) => {
      if (!x.copy) return;
      if (await okBody(x.copy, {sha256: INDEX_SHA})) { const c = await shellReady(); if (c) await c.put(SCOPE.href, x.copy); }
      else await self.registration.update();                    // 別の版の HTML: 保存しない・新しい SW を探す
    }).catch(() => {}));
    event.respondWith(p.then((x) => x.res).catch(async () => {
      const c = await shellReady();
      const hit = c && await c.match(SCOPE.href);
      return hit || Response.error();
    }));
    return;
  }
  // そのほか（manifest・アイコン）はキャッシュを先に返し、裏で取り直す
  const net = fetch(req).then(async (res) => {
    if (res && res.ok) { const c = await shellReady(); if (c) await c.put(req, res.clone()); }
    return res;
  });
  event.waitUntil(net.catch(() => {}));
  event.respondWith(shellReady().then((c) => c && c.match(req)).then((cached) => cached || net).catch(() => Response.error()));   // caches.open は使わない（消した後に空の物を作り直さない）
});
