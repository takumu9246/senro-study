// 解説用の図（インラインSVG）。色は CSS 変数で指定しているのでダークモードでも見える
const SVG = (h, body, label) => `<svg viewBox="0 0 320 ${h}" role="img" aria-label="${label}"><defs>
<marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" class="mk"/></marker>
<marker id="aa" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" class="mka"/></marker>
<marker id="an" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" class="mkn"/></marker>
</defs>${body}</svg>`;
const fig = (key, caption) => `<figure class="fig">${FIG[key] || ''}${caption ? `<figcaption>${caption}</figcaption>` : ''}</figure>`;
const AX = (x0, y0, x1, y1) => `<path d="M${x0},${y1}V${y0}" class="st" marker-end="url(#ah)"/><path d="M${x0},${y1}H${x1}" class="st" marker-end="url(#ah)"/>`;

const FIG = {
  // ---------- dB ----------
  dbLevel: SVG(150, `${AX(30, 12, 305, 132)}
<text x="34" y="20" class="ts tm">レベル</text><text x="262" y="146" class="ts tm">距離 →</text>
<path d="M30,40L150,109" class="sa w3"/><path d="M150,109V66" class="so w3" marker-end="url(#ah)"/><path d="M150,63L300,109" class="sa w3"/>
<circle cx="30" cy="40" r="3" class="fa"/><text x="36" y="36">0 dBm</text>
<text x="36" y="104" class="ts">ケーブル 15 km</text><text x="36" y="117" class="ts tn">−30 dB（引き算）</text>
<text x="156" y="60" class="ts to">増幅 +20 dB（足し算）</text>
<text x="130" y="126" class="ts">−30 dBm</text><text x="168" y="80" class="ts">−10 dBm</text>
<text x="228" y="124" class="ts">−30 dBm</text>`, 'dBのレベル図'),
  dbScale: SVG(70, `<path d="M20,30H300" class="st"/>
${[[20, '1倍', '0'], [92, '2倍', '3'], [164, '10倍', '10'], [236, '100倍', '20'], [300, '1000倍', '30']].map(([x, a, b]) => `<path d="M${x},24V36" class="st"/><text x="${x}" y="18" class="c ts">${a}</text><text x="${x}" y="52" class="c ts ta tb">${b} dB</text>`).join('')}
<text x="160" y="67" class="c ts tm">電力の比（電圧の比なら dB は 2 倍）</text>`, 'dBの目盛'),

  // ---------- 信頼性 ----------
  seriesParallel: SVG(165, `<text x="10" y="14" class="tb">直列</text><text x="60" y="14" class="ts tm">全部動かないとダメ</text>
<path d="M10,40H60M110,40H140M190,40H230" class="st"/><rect x="60" y="27" width="50" height="26" rx="5" class="fs st"/><rect x="140" y="27" width="50" height="26" rx="5" class="fs st"/>
<text x="85" y="44" class="c">A₁</text><text x="165" y="44" class="c">A₂</text><text x="238" y="44" class="ta tb">A₁ × A₂</text>
<text x="10" y="82" class="tb">並列</text><text x="60" y="82" class="ts tm">どれか 1 つ動けばよい</text>
<path d="M10,125H40M40,103V147M40,103H85M40,147H85M135,103H170M135,147H170M170,103V147M170,125H200" class="st"/>
<rect x="85" y="91" width="50" height="24" rx="5" class="fs st"/><rect x="85" y="135" width="50" height="24" rx="5" class="fs st"/>
<text x="110" y="107" class="c">A₁</text><text x="110" y="151" class="c">A₂</text>
<text x="206" y="121" class="ta tb">1 − (1−A₁)(1−A₂)</text><text x="206" y="137" class="ts tm">＝1 − 両方止まる確率</text>`, '直列と並列'),
  bathtub: SVG(150, `${AX(30, 12, 305, 122)}
<text x="34" y="20" class="ts tm">故障率</text><text x="304" y="114" class="ts tm" text-anchor="end">時間→</text>
<path d="M120,30V122M215,30V122" class="st d tm2"/>
<path d="M38,32C62,92 90,102 120,102L215,102C250,102 272,88 298,40" class="sa w3"/>
<text x="75" y="138" class="c ts">初期故障</text><text x="75" y="58" class="c ts tm">減少（DFR）</text>
<text x="167" y="138" class="c ts">偶発故障</text><text x="167" y="94" class="c ts tm">一定（CFR）</text>
<text x="258" y="138" class="c ts">摩耗故障</text><text x="250" y="58" class="c ts tm">増加（IFR）</text>`, 'バスタブ曲線'),
  reliability: SVG(140, `${AX(30, 10, 305, 115)}
<text x="34" y="18" class="ts tm">信頼度 R</text><text x="268" y="133" class="ts tm">時間 t →</text>
<path d="M30,22C60,52 90,70 120,78S210,101 300,108" class="sa w3"/>
<path d="M120,78V115M30,78H120" class="st d"/><circle cx="120" cy="78" r="3.5" class="fa"/>
<text x="24" y="26" class="ts" text-anchor="end">1</text><text x="26" y="82" class="ts" text-anchor="end">0.37</text>
<text x="120" y="129" class="c ts">t = MTBF</text><text x="140" y="70" class="ts ta">R = e^(−λt) = e^(−t/MTBF)</text>`, '信頼度の曲線'),
  fta: SVG(200, `<rect x="110" y="6" width="100" height="26" rx="5" class="fs st"/><text x="160" y="23" class="c tb">システム停止</text>
<path d="M160,32V44" class="st"/><rect x="140" y="44" width="40" height="18" rx="9" class="fa"/><text x="160" y="57" class="c ts tw">OR</text>
<path d="M160,62V72M75,72H245M75,72V84M245,72V84" class="st"/>
<rect x="30" y="84" width="90" height="24" rx="5" class="fc st"/><text x="75" y="100" class="c">電源断</text>
<rect x="200" y="84" width="90" height="24" rx="5" class="fc st"/><text x="245" y="100" class="c">装置停止</text>
<path d="M245,108V118" class="st"/><rect x="225" y="118" width="40" height="18" rx="9" class="fo"/><text x="245" y="131" class="c ts tw">AND</text>
<path d="M245,136V146M195,146H290M195,146V156M290,146V156" class="st"/>
<rect x="165" y="156" width="60" height="22" rx="5" class="fc st"/><text x="195" y="171" class="c ts">装置A故障</text>
<rect x="262" y="156" width="56" height="22" rx="5" class="fc st"/><text x="290" y="171" class="c ts">装置B故障</text>
<text x="10" y="140" class="ts"><tspan class="ta tb">OR</tspan>：どれか 1 つで起きる</text>
<text x="10" y="156" class="ts"><tspan class="to tb">AND</tspan>：両方そろうと起きる</text>
<text x="10" y="194" class="ts tm">結果（頂上事象）から原因へ下る＝トップダウン</text>`, 'FTAの例'),
  disasterCycle: SVG(140, `<rect x="30" y="12" width="110" height="44" rx="8" class="fs st"/><text x="85" y="31" class="c tb">① 予防</text><text x="85" y="47" class="c ts">可能性を減らす</text>
<rect x="180" y="12" width="110" height="44" rx="8" class="fs st"/><text x="235" y="31" class="c tb">② 準備</text><text x="235" y="47" class="c ts">起きたときに備える</text>
<rect x="180" y="84" width="110" height="44" rx="8" class="fs st"/><text x="235" y="103" class="c tb">③ 応答</text><text x="235" y="119" class="c ts">収拾・二次災害防止</text>
<rect x="30" y="84" width="110" height="44" rx="8" class="fs st"/><text x="85" y="103" class="c tb">④ 回復</text><text x="85" y="119" class="c ts">元に戻す・再建</text>
<path d="M141,34H178" class="st" marker-end="url(#ah)"/><path d="M235,57V82" class="st" marker-end="url(#ah)"/><path d="M179,106H142" class="st" marker-end="url(#ah)"/><path d="M85,83V58" class="st" marker-end="url(#ah)"/>
<text x="242" y="74" class="ts tn tb">災害発生</text>`, '災害管理の4フェーズ'),

  // ---------- 品質・工程 ----------
  pareto: SVG(150, `${AX(30, 18, 270, 130)}
${[[40, 80, 'A'], [84, 50, 'B'], [128, 30, 'C'], [172, 15, 'D'], [216, 10, '他']].map(([x, h, l]) => `<rect x="${x}" y="${130 - h}" width="36" height="${h}" class="fs st"/><text x="${x + 18}" y="144" class="c ts">${l}</text>`).join('')}
<polyline points="58,87 102,60 146,44 190,36 234,30" class="sa w2"/>${[[58, 87], [102, 60], [146, 44], [190, 36], [234, 30]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" class="fa"/>`).join('')}
<text x="240" y="26" class="ts ta">累積 100%</text><text x="40" y="14" class="ts tm">件数の多い順に並べる → 上位が重点課題</text>`, 'パレート図'),
  controlChart: SVG(115, `<path d="M40,25H305M40,95H305" class="sn d"/><path d="M40,60H305" class="st"/>
<text x="36" y="29" class="ts" text-anchor="end">UCL</text><text x="36" y="64" class="ts" text-anchor="end">CL</text><text x="36" y="99" class="ts" text-anchor="end">LCL</text>
<polyline points="50,62 75,48 100,70 125,55 150,78 175,58 200,66 225,44 250,15 275,60 300,52" class="sa w2"/>
<circle cx="250" cy="15" r="6" class="sn w2 nofill"/><text x="242" y="12" class="ts tn" text-anchor="end">管理限界外＝異常</text>
<text x="40" y="112" class="ts tm">管理限界は中心線 ± 3σ</text>`, '管理図'),
  arrowDiagram: SVG(140, `${[[25, 55, '1'], [95, 55, '2'], [215, 55, '3'], [165, 100, '4'], [295, 55, '5']].map(([x, y, n]) => `<circle cx="${x}" cy="${y}" r="11" class="fc st"/><text x="${x}" y="${y + 4}" class="c ts">${n}</text>`).join('')}
<path d="M36,55H82" class="sa w3" marker-end="url(#aa)"/><path d="M106,55H202" class="sa w3" marker-end="url(#aa)"/><path d="M226,55H282" class="sa w3" marker-end="url(#aa)"/>
<path d="M104,62L154,94" class="st" marker-end="url(#ah)"/><path d="M174,92L206,64" class="st d" marker-end="url(#ah)"/>
<text x="59" y="47" class="c ts ta tb">A 3日</text><text x="155" y="47" class="c ts ta tb">C 6日</text><text x="255" y="47" class="c ts ta tb">D 2日</text>
<text x="112" y="96" class="c ts">B 4日</text><text x="214" y="96" class="ts tm">ダミー</text>
<text x="10" y="128" class="ts"><tspan class="ta tb">太線</tspan>＝クリティカルパス A→C→D = 11 日（B には 2 日の余裕）</text>`, 'アローダイアグラム'),

  // ---------- 光ファイバ ----------
  fiber: SVG(150, `<circle cx="60" cy="62" r="46" class="fs"/><circle cx="60" cy="62" r="30" class="fc st"/><circle cx="60" cy="62" r="6" class="fa"/>
<path d="M66,58L120,22" class="st"/><text x="122" y="20" class="ts"><tspan class="ta tb">コア</tspan> 約10μm・屈折率 n₁（高）</text>
<path d="M84,50L120,38" class="st"/><text x="122" y="40" class="ts"><tspan class="tb">クラッド</tspan> 外径125μm・n₂（低）</text>
<path d="M100,82L120,58" class="st"/><text x="122" y="60" class="ts tm">被覆</text>
<rect x="125" y="78" width="185" height="50" class="fc st"/><rect x="125" y="95" width="185" height="16" class="fs"/>
<polyline points="125,103 150,96 175,110 200,96 225,110 250,96 275,110 300,96 310,100" class="sa w2"/>
<text x="130" y="92" class="ts tm">クラッド</text><text x="130" y="124" class="ts tm">クラッド</text>
<text x="10" y="128" class="ts tb">断面</text><text x="200" y="144" class="c ts">コアとの境界で<tspan class="ta tb">全反射</tspan>して進む</text>`, '光ファイバの構造'),
  indexProfile: SVG(172, `<text x="56" y="14" class="c ts tb">SI 型</text><text x="56" y="27" class="c ts tm">マルチモード</text><rect x="8" y="34" width="96" height="60" class="fs st"/><rect x="8" y="44" width="96" height="40" class="fc"/><polyline points="8,82 20,46 32,82 44,46 56,82 68,46 80,82 92,46 104,82" class="sa w2"/><path d="M8,150H36V112H76V150H104" class="st w2" fill="none"/><text x="160" y="14" class="c ts tb">GI 型</text><text x="160" y="27" class="c ts tm">マルチモード</text><rect x="112" y="34" width="96" height="60" class="fs st"/><rect x="112" y="44" width="96" height="40" class="fc"/><path d="M112,64 Q124,48 136,64 Q148,80 160,64 Q172,48 184,64 Q196,80 208,64" class="sa w2" fill="none"/><path d="M112,150H140Q160,76 180,150H208" class="st w2" fill="none"/><text x="264" y="14" class="c ts tb">SM 型</text><text x="264" y="27" class="c ts tm">シングルモード</text><rect x="216" y="34" width="96" height="60" class="fs st"/><rect x="216" y="60" width="96" height="8" class="fc"/><path d="M216,64H312" class="sa w2"/><path d="M216,150H260V118H268V150H312" class="st w2" fill="none"/><text x="4" y="108" class="ts tm">屈折率</text><text x="160" y="166" class="c ts">上：光の進み方　下：屈折率の分布（横方向が断面の位置）</text>`, 'SI 型・GI 型・シングルモードの比較'),
  pulse: SVG(110, `<path d="M10,90C25,90 28,28 35,28C42,28 45,90 60,90" class="sa w2"/><text x="35" y="104" class="c ts">入力</text>
<rect x="80" y="58" width="110" height="14" rx="7" class="fs st"/><text x="135" y="50" class="c ts">長い光ファイバ</text><path d="M62,65H78M192,65H208" class="st" marker-end="url(#ah)"/>
<path d="M205,90C228,90 232,55 248,55C264,55 268,90 290,90" class="sa w2"/><path d="M228,90C251,90 255,55 271,55C287,55 291,90 313,90" class="sn w2 d"/>
<text x="250" y="104" class="c ts">出力：広がって隣と<tspan class="tn tb">重なる</tspan></text>`, 'パルスの広がり'),
  dispersion: SVG(170, `${AX(40, 10, 305, 160)}
<path d="M40,100H300" class="st d"/><text x="36" y="104" class="ts" text-anchor="end">0</text>
<text x="44" y="18" class="ts tm">波長分散 ps/nm/km</text><text x="262" y="156" class="ts tm">波長 →</text>
<path d="M242,14V160" class="sa d"/><text x="246" y="24" class="ts ta">1.55μm</text><path d="M103,96V104" class="st"/><text x="103" y="116" class="c ts">1.31</text>
<path d="M69,112L271,40" class="st w2"/><text x="50" y="40" class="ts tb">汎用SMF（G.652）1.55μmで≈+17</text>
<path d="M98,152L271,90" class="sn w2"/><text x="186" y="140" class="ts tn tb">DSF（G.653）ゼロ</text>
<path d="M155,110L271,80" class="so w2"/><text x="306" y="94" class="ts to tb" text-anchor="end">NZ-DSF</text>`, '光ファイバの分散'),
  lossSpectrum: SVG(150, `${AX(40, 10, 305, 130)}
<text x="48" y="18" class="ts tm">損失</text><text x="312" y="146" class="ts tm" text-anchor="end">波長→</text>
<path d="M44,18C80,70 140,100 190,108L200,108Q208,80 216,110C235,116 250,119 258,118C275,117 290,100 302,58" class="sa w3"/>
<text x="80" y="44" class="ts">レイリー散乱（λ⁻⁴）</text><text x="214" y="76" class="ts tn">OH基 1.38μm</text>
<text x="300" y="52" class="ts" text-anchor="end">赤外吸収</text>
<circle cx="258" cy="118" r="4" class="fo"/><text x="258" y="104" class="c ts to tb">最小 1.55μm</text>
<text x="188" y="144" class="c ts">1.31</text><text x="258" y="144" class="c ts">1.55</text><text x="60" y="144" class="c ts">0.85</text>`, '損失の波長特性'),
  modulation: SVG(125, `<text x="10" y="14" class="tb">直接変調</text>
<rect x="10" y="22" width="56" height="24" rx="5" class="fc st"/><text x="38" y="38" class="c ts">信号電流</text><path d="M66,34H86" class="st" marker-end="url(#ah)"/>
<rect x="88" y="22" width="40" height="24" rx="5" class="fs st"/><text x="108" y="38" class="c tb">LD</text><path d="M128,34H200" class="sa w2" marker-end="url(#aa)"/>
<text x="206" y="38" class="ts">光（<tspan class="tn">チャーピング</tspan>あり）</text>
<text x="10" y="70" class="tb">外部変調</text>
<rect x="10" y="80" width="56" height="24" rx="5" class="fc st"/><text x="38" y="96" class="c ts">一定電流</text><path d="M66,92H86" class="st" marker-end="url(#ah)"/>
<rect x="88" y="80" width="40" height="24" rx="5" class="fs st"/><text x="108" y="96" class="c tb">LD</text><path d="M128,92H168" class="sa w2" marker-end="url(#aa)"/><text x="132" y="86" class="ts tm">連続光</text>
<rect x="170" y="78" width="66" height="28" rx="5" class="fs st"/><text x="203" y="96" class="c ts tb">EA / LN</text>
<path d="M203,58V76" class="st" marker-end="url(#ah)"/><text x="210" y="66" class="ts">信号</text>
<path d="M236,92H310" class="sa w2" marker-end="url(#aa)"/><text x="312" y="120" class="ts" text-anchor="end">高速・低チャーピング</text>`, '直接変調と外部変調'),

  // ---------- 増幅・WDM・PON ----------
  edfa: SVG(120, `<text x="6" y="40" class="ts">信号 1.55μm</text><path d="M6,50H58" class="sa w2" marker-end="url(#aa)"/>
<rect x="60" y="38" width="52" height="24" rx="5" class="fc st"/><text x="86" y="54" class="c ts">カプラ</text>
<rect x="60" y="88" width="52" height="22" rx="5" class="fs st"/><text x="86" y="103" class="c ts">励起LD</text><path d="M86,87V64" class="so w2" marker-end="url(#ah)"/>
<text x="94" y="80" class="ts to">0.98/1.48μm</text>
<path d="M112,50H128" class="st"/>
<ellipse cx="142" cy="50" rx="12" ry="16" class="st"/><ellipse cx="160" cy="50" rx="12" ry="16" class="st"/><ellipse cx="178" cy="50" rx="12" ry="16" class="st"/>
<path d="M190,50H222" class="st"/><text x="160" y="84" class="c ts tb">EDF</text>
<rect x="222" y="40" width="36" height="20" rx="4" class="fc st"/><text x="240" y="54" class="c ts">→|</text><text x="240" y="34" class="c ts tm">アイソレータ</text>
<path d="M258,50H312" class="sa w3" marker-end="url(#aa)"/><text x="285" y="72" class="c ts ta tb">増幅</text>`, 'EDFAの構成（前方励起）'),
  wdm: SVG(100, `${[[18, 'sa', 'λ1'], [40, 'so', 'λ2'], [62, 'sn', 'λ3']].map(([y, c, l]) => `<text x="8" y="${y + 4}" class="ts">${l}</text><path d="M26,${y}L70,40" class="${c} w2"/><path d="M250,40L294,${y}" class="${c} w2"/><text x="300" y="${y + 4}" class="ts">${l}</text>`).join('')}
<rect x="70" y="26" width="34" height="28" rx="4" class="fs st"/><text x="87" y="44" class="c ts">合波</text>
<path d="M104,40H216" class="st w3"/><text x="160" y="32" class="c ts">光ファイバ 1 本</text>
<rect x="216" y="26" width="34" height="28" rx="4" class="fs st"/><text x="233" y="44" class="c ts">分波</text>
<text x="160" y="92" class="c ts tm">DWDM：AWG・狭い間隔／CWDM：誘電体多層膜フィルタ・20nm間隔</text>`, 'WDM'),
  pon: SVG(160, `<rect x="8" y="62" width="52" height="34" rx="6" class="fs st"/><text x="34" y="78" class="c tb">OLT</text><text x="34" y="91" class="c ts">局側</text>
<path d="M60,79H150" class="st w3"/><polygon points="150,64 150,94 178,79" class="fa"/><text x="164" y="108" class="c ts">光スプリッタ</text>
${[30, 79, 128].map((y, i) => `<path d="M178,79L250,${y}" class="st"/><rect x="250" y="${y - 13}" width="58" height="26" rx="6" class="fc st"/><text x="279" y="${y + 4}" class="c ts">ONU ${i + 1}</text>`).join('')}
<text x="62" y="20" class="ts"><tspan class="ta tb">下り 1.49μm</tspan>：全員に同じ信号（放送）</text>
<text x="62" y="152" class="ts"><tspan class="to tb">上り 1.31μm</tspan>：時間を分けて順番に（TDMA）</text>
<g><rect x="70" y="122" width="14" height="10" class="fa"/><rect x="88" y="122" width="14" height="10" class="fo"/><rect x="106" y="122" width="14" height="10" class="fn"/></g>`, 'PONの構成'),

  // ---------- ケーブル・接続・測定 ----------
  tape: SVG(130, `<text x="8" y="14" class="ts tb">テープ心線（全長を一括被覆）</text>
<rect x="8" y="20" width="140" height="36" rx="5" class="fs"/>${[26, 34, 42, 50].map((y) => `<path d="M12,${y}H144" class="sa w2"/>`).join('')}
<text x="8" y="76" class="ts tb">間欠接着型（ところどころ接着）</text>
${[84, 94, 104, 114].map((y) => `<path d="M12,${y}H144" class="sa w2"/>`).join('')}
${[[25, 84], [70, 94], [115, 104], [55, 84], [100, 94], [40, 104], [85, 104], [130, 84]].map(([x, y]) => `<rect x="${x}" y="${y}" width="10" height="10" class="fs st"/>`).join('')}
<circle cx="240" cy="66" r="52" class="fc st"/><circle cx="240" cy="66" r="9" class="fa"/>
${[0, 60, 120, 180, 240, 300].map((a) => { const r = 30, x = 240 + r * Math.cos(a * Math.PI / 180), y = 66 + r * Math.sin(a * Math.PI / 180); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9" class="fs st"/>`; }).join('')}
<text x="240" y="70" class="c ts tw">TM</text><text x="240" y="128" class="c ts">TM＝テンションメンバ（中心）</text>`, '心線とケーブルの断面'),
  polish: SVG(160, `<text x="6" y="14" class="ts tb">フラット研磨</text>
<rect x="30" y="18" width="108" height="26" class="fc st"/><rect x="148" y="18" width="108" height="26" class="fc st"/><path d="M30,31H138M148,31H256" class="sa"/>
<path d="M136,26Q120,20 108,26" class="sn w2" marker-end="url(#an)"/><text x="262" y="35" class="ts tn tb">反射 大</text><text x="143" y="56" class="c ts tm">すき間</text>
<text x="6" y="72" class="ts tb">PC研磨（凸球面で密着）</text>
<path d="M30,76H136Q146,89 136,102H30z" class="fc st"/><path d="M256,76H156Q146,89 156,102H256z" class="fc st"/><path d="M30,89H256" class="sa"/>
<text x="262" y="93" class="ts">反射 小</text>
<text x="6" y="124" class="ts tb">斜めPC研磨（約8°）：反射はクラッドへ逃げる</text>
<path d="M30,128H146L138,154H30z" class="fc st"/><path d="M256,128H148L140,154H256z" class="fc st"/><path d="M30,141H256" class="sa"/>
<path d="M141,141L118,154" class="sn w2" marker-end="url(#an)"/><text x="262" y="145" class="ts to tb">反射 最小</text>`, 'フェルール端面の研磨'),
  misalign: SVG(80, `${[[10, '軸ずれ'], [115, '角度ずれ'], [220, '端面の間隔']].map(([x, l]) => `<text x="${x + 45}" y="74" class="c ts tb">${l}</text>`).join('')}
<rect x="10" y="20" width="44" height="18" class="fs st"/><rect x="56" y="28" width="44" height="18" class="fs st"/>
<rect x="115" y="24" width="44" height="18" class="fs st"/><rect x="161" y="24" width="44" height="18" class="fs st" transform="rotate(-14 161 33)"/>
<rect x="220" y="24" width="40" height="18" class="fs st"/><rect x="270" y="24" width="40" height="18" class="fs st"/><text x="265" y="58" class="c ts tm">空気→フレネル反射</text>`, '接続損失の要因'),
  otdr: SVG(160, `${AX(30, 10, 305, 132)}
<text x="34" y="18" class="ts tm">戻り光のレベル</text><text x="190" y="152" class="ts tm">距離 = c·t / (2n) →</text>
<path d="M33,20V44L110,64V40L114,72L190,90V98L258,114V48L264,130H302" class="sa w2"/>
<path d="M33,138H48" class="sn w2"/><text x="40" y="150" class="c ts tn">デッドゾーン</text>
<text x="40" y="30" class="ts">入射端</text><text x="118" y="38" class="ts">コネクタ</text><text x="118" y="50" class="ts tm">反射＋損失</text>
<text x="150" y="72" class="ts">傾き＝損失</text><text x="172" y="112" class="ts">融着（段差）</text>
<text x="230" y="42" class="ts">遠端・破断点</text>`, 'OTDR波形'),

  // ---------- メタリック ----------
  ladder: SVG(115, `<path d="M10,30H300M10,92H300" class="st"/>
${[10, 140].map((x) => `<rect x="${x + 10}" y="24" width="26" height="12" class="fc st"/><text x="${x + 23}" y="18" class="c ts tb">R</text>
<rect x="${x + 44}" y="22" width="34" height="14" class="fc nostroke"/><path d="M${x + 44},30q4.25,-11 8.5,0q4.25,-11 8.5,0q4.25,-11 8.5,0q4.25,-11 8.5,0" class="st"/><text x="${x + 61}" y="18" class="c ts tb">L</text>
<path d="M${x + 92},30V48M${x + 92},72V92" class="st"/><rect x="${x + 86}" y="48" width="12" height="24" class="fc st"/><text x="${x + 80}" y="64" class="ts tb" text-anchor="end">G</text>
<path d="M${x + 112},30V56M${x + 112},64V92M${x + 104},56H${x + 120}M${x + 104},64H${x + 120}" class="st"/><text x="${x + 124}" y="64" class="ts tb">C</text>`).join('')}
<text x="285" y="64" class="c tb">…</text><text x="160" y="110" class="c ts tm">短い区間ごとに R・L（直列）と G・C（並列）が並ぶ＝分布定数回路</text>`, '分布定数回路'),
  reflection: SVG(105, `<path d="M20,40H180" class="st w3"/><rect x="180" y="26" width="40" height="28" rx="4" class="fs st"/><text x="200" y="45" class="c tb">Z_L</text>
<text x="100" y="62" class="c ts">特性インピーダンス Z₀</text>
<path d="M40,22H160" class="sa w2" marker-end="url(#aa)"/><text x="100" y="16" class="c ts ta">入射波</text>
<path d="M160,74H90" class="sn w2" marker-end="url(#an)"/><text x="124" y="88" class="c ts tn">反射波</text>
<text x="232" y="30" class="ts">Γ=(Z_L−Z₀)</text><text x="250" y="46" class="ts">/(Z_L+Z₀)</text><text x="232" y="66" class="ts to">Z_L=Z₀ なら 0</text>
<text x="20" y="100" class="ts tm">電流の反射係数は符号が逆（−Γ）</text>`, '反射'),
  crosstalk: SVG(140, `<rect x="6" y="24" width="44" height="22" rx="4" class="fs st"/><text x="28" y="39" class="c ts">送信</text><path d="M50,35H270" class="st w2"/><path d="M80,26H200" class="sa w2" marker-end="url(#aa)"/><text x="140" y="20" class="c ts ta">誘導回線（信号の向き）</text>
<rect x="6" y="94" width="44" height="22" rx="4" class="fc st"/><text x="28" y="109" class="c ts tb">近端</text>
<rect x="270" y="94" width="44" height="22" rx="4" class="fc st"/><text x="292" y="109" class="c ts tb">遠端</text>
<path d="M50,105H270" class="st w2"/><text x="160" y="98" class="c ts tm">被誘導回線</text>
<path d="M150,42Q110,70 56,100" class="sn d w2" marker-end="url(#an)"/><path d="M170,42Q210,70 266,100" class="so d w2" marker-end="url(#ah)"/>
<text x="10" y="134" class="ts"><tspan class="tn tb">近端漏話</tspan>＝静電＋電磁（和）</text><text x="186" y="134" class="ts"><tspan class="to tb">遠端漏話</tspan>＝差</text>`, '近端漏話と遠端漏話'),
  induction: SVG(150, `<path d="M10,22H310" class="sn w3"/><text x="14" y="16" class="ts tn tb">電力線</text>
<path d="M230,22L222,60L236,64L226,128" class="sn w2"/><text x="242" y="50" class="ts tn tb">地絡</text>
<path d="M60,30H200" class="sn" marker-end="url(#an)"/><path d="M215,124H150" class="sn d" marker-end="url(#an)"/><text x="182" y="118" class="c ts tm">大地を帰る電流</text>
<path d="M30,72H290" class="sa w3"/><text x="290" y="64" class="ts ta tb" text-anchor="end">通信線</text>
<path d="M10,130H310" class="st"/>${Array.from({ length: 15 }, (_, i) => `<path d="M${14 + i * 20},130l-8,10" class="st"/>`).join('')}
<path d="M98,76V126" class="st" marker-start="url(#ah)" marker-end="url(#ah)"/><text x="104" y="104" class="ts tb">縦電圧</text>
<rect x="38" y="88" width="34" height="20" rx="3" class="fs st"/><text x="55" y="102" class="c ts">SPD</text><path d="M55,72V88M55,108V130" class="st"/>
<text x="150" y="92" class="ts tm">磁界で誘導（電磁誘導）</text>`, '電磁誘導'),

  // ---------- 架空・布設 ----------
  sag: SVG(135, `<rect x="36" y="20" width="8" height="100" class="fm"/><rect x="276" y="20" width="8" height="100" class="fm"/>
<path d="M44,30H276" class="st d"/><path d="M44,30Q160,95 276,30" class="sa w3"/>
<path d="M160,31V61" class="st" marker-start="url(#ah)" marker-end="url(#ah)"/><text x="166" y="50" class="ts tb">弛度 D</text>
<path d="M46,112H274" class="st" marker-start="url(#ah)" marker-end="url(#ah)"/><text x="160" y="108" class="c ts">径間 S</text>
<path d="M58,36L44,30" class="st"/><text x="50" y="50" class="ts">T</text><text x="262" y="50" class="ts">T</text>
<path d="M284,26L314,120" class="st w2"/><text x="300" y="72" class="ts tb">支線</text>
<text x="160" y="90" class="c ta tb">D = WS²/(8T)</text>
<text x="10" y="132" class="ts tm">S が2倍→Dは4倍／T を大きく→D は小さく</text>`, '弛度'),
  tension: SVG(200, `<text x="6" y="12" class="ts tb">① 水平・直線</text>
<path d="M10,22H150M10,36H150" class="st"/><path d="M10,29H158" class="sa w2" marker-end="url(#aa)"/><text x="158" y="33" class="ts">T = T₀ + μWgL</text>
<text x="6" y="64" class="ts tb">② 上り坂（角度 θ）</text>
<path d="M10,124L150,78M14,136L154,90" class="st"/><path d="M12,130L156,82" class="sa w2" marker-end="url(#aa)"/>
<path d="M44,136H80" class="st d"/><text x="58" y="132" class="ts">θ</text><text x="160" y="106" class="ts tsm">T = T₀ + WgL(μcosθ + sinθ)</text>
<text x="6" y="160" class="ts tb">③ 曲がり</text><path d="M10,190H70Q110,190 110,150" class="sa w2" marker-end="url(#aa)"/>
<text x="120" y="172" class="ts">T₂ = T₁ × e^(μθ)</text><text x="120" y="188" class="ts tn">→ 曲がりの近い側から引き入れる</text>`, '布設張力'),

  // ---------- 腐食 ----------
  corrosion: SVG(160, `<rect x="6" y="6" width="54" height="26" rx="4" class="fs st"/><text x="33" y="23" class="c ts">変電所</text>
<path d="M60,40H310" class="st w3"/><text x="120" y="34" class="ts tb">レール</text><rect x="250" y="22" width="50" height="16" rx="3" class="fm"/><text x="275" y="16" class="c ts tm">電車</text>
<path d="M240,46V82" class="sn d" marker-end="url(#an)"/><text x="246" y="64" class="ts tn">漏れる</text>
<path d="M30,110H310" class="sa w3"/><text x="300" y="126" class="ts ta tb" text-anchor="end">ケーブル</text>
<path d="M220,88V104" class="st" marker-end="url(#ah)"/><text x="226" y="98" class="ts">流入（腐食しない）</text>
<path d="M210,116H120" class="st d" marker-end="url(#ah)"/>
<path d="M110,104V64" class="sn w2" marker-end="url(#an)"/><circle cx="110" cy="110" r="9" class="sn w2 nofill"/><text x="118" y="80" class="ts tn tb">流出部で腐食</text>
<path d="M60,110V40" class="so w2"/><rect x="40" y="62" width="40" height="22" rx="3" class="fc so w2"/><text x="60" y="77" class="c ts to">排流器</text>
<text x="10" y="150" class="ts tm">対策：排流器でケーブルの電流を導線でレールへ戻す（選択排流）</text>`, '電食'),

  // ---------- 海底 ----------
  submarine: SVG(130, `<rect x="6" y="22" width="62" height="44" rx="5" class="fs st"/><text x="37" y="40" class="c ts tb">陸揚局</text><text x="37" y="56" class="c ts">給電装置</text>
<rect x="252" y="22" width="62" height="44" rx="5" class="fs st"/><text x="283" y="40" class="c ts tb">陸揚局</text><text x="283" y="56" class="c ts">給電装置</text>
<path d="M68,44Q80,44 85,30" class="st"/><path d="M85,30Q100,26 115,30T145,30T175,30T205,30T235,30" class="sa"/><text x="160" y="22" class="c ts tm">海面</text>
<path d="M68,56Q90,110 120,110H200Q230,110 252,56" class="st w2"/>
${[110, 160, 210].map((x) => `<rect x="${x - 12}" y="103" width="24" height="14" rx="7" class="fa"/>`).join('')}
<text x="160" y="96" class="c ts ta tb">光海底中継器（EDFA）</text>
<text x="160" y="128" class="c ts">直列の中継器に<tspan class="tb">定電流</tspan>を給電</text>`, '中継光海底ケーブルシステム'),
  seabed: SVG(130, `<path d="M6,30H40Q80,32 120,60T240,110H314" class="st w2"/><path d="M6,30H40" class="st"/>
<text x="8" y="22" class="ts tm">陸</text><text x="300" y="104" class="ts tm" text-anchor="end">深海</text>
<text x="80" y="76" class="ts tb">DA（二重外装）</text><text x="80" y="90" class="ts tm">＋プラウで埋設</text>
<text x="166" y="72" class="ts tb">SA（一重）</text><text x="246" y="126" class="ts tb">LW（無外装）</text>
<text x="10" y="126" class="ts tn">浅い海＝漁具・錨 → 外装を厚く</text>`, '水深と外装'),

  // ---------- 土木 ----------
  underground: SVG(170, `<path d="M6,20H314" class="st w2"/><text x="10" y="14" class="ts tm">地表</text>
<rect x="20" y="34" width="52" height="64" rx="4" class="fs st"/><text x="46" y="70" class="c ts tb">マン</text><text x="46" y="84" class="c ts tb">ホール</text>
<rect x="248" y="34" width="52" height="64" rx="4" class="fs st"/><text x="274" y="70" class="c ts tb">マン</text><text x="274" y="84" class="c ts tb">ホール</text>
<path d="M72,56H248M72,66H248M72,76H248" class="st"/><path d="M46,20V34M274,20V34" class="st"/><text x="160" y="50" class="c ts">管路（呼び径75mm を多条）</text>
<circle cx="90" cy="134" r="26" class="fc st w2"/><circle cx="90" cy="134" r="20" class="fs"/><text x="90" y="138" class="c ts">円形</text><text x="90" y="168" class="c ts tb">シールド式とう道</text>
<rect x="190" y="110" width="74" height="46" class="fs st w2"/><text x="227" y="137" class="c ts">矩形</text><text x="227" y="168" class="c ts tb">開削式とう道</text>`, '地下設備'),
  soil: SVG(95, `${[[30, 22, '礫', '2mm以上'], [100, 13, '砂', '0.075〜2mm'], [170, 7, 'シルト', '〜0.075mm'], [240, 3, '粘土', '0.005mm未満']].map(([x, r, n, s]) => `<circle cx="${x}" cy="36" r="${r}" class="fs st"/><text x="${x}" y="72" class="c tb">${n}</text><text x="${x}" y="88" class="c ts tm">${s}</text>`).join('')}
<path d="M270,36H310" class="st" marker-end="url(#ah)"/><text x="288" y="28" class="c ts">小</text>`, '土の粒径'),
  spt: SVG(135, `<rect x="40" y="8" width="52" height="26" rx="4" class="fm"/><text x="66" y="25" class="c ts tw tb">63.5kg</text>
<path d="M66,34V60" class="st w3"/><path d="M110,10V58" class="st" marker-start="url(#ah)" marker-end="url(#ah)"/><text x="116" y="38" class="ts tb">76cm 落下</text>
<path d="M10,64H310" class="st w2"/><text x="300" y="58" class="ts tm" text-anchor="end">地表</text>
<path d="M66,60V100" class="st w3"/><rect x="60" y="100" width="12" height="28" class="fa"/>
<path d="M90,100V128" class="st" marker-start="url(#ah)" marker-end="url(#ah)"/><text x="96" y="118" class="ts tb">30cm 貫入</text>
<text x="180" y="96" class="ts">打撃回数＝<tspan class="ta tb">N値</tspan></text><text x="180" y="112" class="ts tm">大きいほど硬い地盤</text>`, '標準貫入試験'),
  liquefaction: SVG(115, `<rect x="10" y="10" width="140" height="80" rx="4" class="fs"/><rect x="170" y="10" width="140" height="80" rx="4" class="fs"/>
${[[30, 30], [52, 30], [74, 30], [96, 30], [118, 30], [41, 50], [63, 50], [85, 50], [107, 50], [129, 50], [30, 70], [52, 70], [74, 70], [96, 70], [118, 70]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" class="fc st"/>`).join('')}
${[[188, 28], [220, 40], [254, 26], [290, 38], [200, 64], [238, 72], [272, 58], [296, 76]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" class="fc st"/>`).join('')}
<text x="80" y="106" class="c ts">粒がかみ合って支える</text><text x="240" y="106" class="c ts tn">揺れで水圧↑ 粒が浮く</text>
<path d="M150,50H170" class="st" marker-end="url(#ah)"/>`, '液状化'),

  // ---------- 法令・安全・セキュリティ ----------
  contract: SVG(170, `<rect x="90" y="6" width="140" height="38" rx="6" class="fs st"/><text x="160" y="22" class="c tb">発注者</text><text x="160" y="37" class="c ts">監督員</text>
<path d="M160,44V64" class="st" marker-end="url(#ah)"/><text x="166" y="58" class="ts tm">請負契約（書面）</text>
<rect x="70" y="66" width="180" height="40" rx="6" class="fs st"/><text x="160" y="82" class="c tb">元請負人（受注者）</text><text x="160" y="98" class="c ts">現場代理人・主任技術者／監理技術者</text>
<path d="M160,106V126" class="st" marker-end="url(#ah)"/><text x="166" y="120" class="ts tm">下請契約</text>
<rect x="90" y="128" width="140" height="36" rx="6" class="fc st"/><text x="160" y="144" class="c tb">下請負人</text><text x="160" y="158" class="c ts">主任技術者</text>
<text x="8" y="146" class="ts ta">下請がある</text><text x="8" y="160" class="ts ta">→施工体制台帳</text>`, '契約と技術者'),
  heinrich: SVG(135, `<polygon points="160,8 122,45 198,45" class="fn"/><polygon points="122,45 198,45 236,82 84,82" class="fw"/><polygon points="84,82 236,82 274,119 46,119" class="fs"/>
<text x="160" y="38" class="c tb tw">1</text><text x="160" y="68" class="c tb">29 軽微な事故</text><text x="160" y="106" class="c tb">300 ヒヤリハット</text>
<text x="206" y="30" class="ts">重大事故</text>
<text x="10" y="132" class="ts tm">土台（ヒヤリハット）を減らせば重大事故も減る</text>`, 'ハインリッヒの法則'),
  crypto: SVG(150, `<text x="6" y="14" class="ts tb">暗号化（秘密にする）</text>
<rect x="6" y="22" width="132" height="34" rx="6" class="fs st"/><text x="72" y="37" class="c ts">送信者が</text><text x="72" y="50" class="c ts"><tspan class="ta tb">受信者の公開鍵</tspan>で暗号化</text>
<path d="M140,39H178" class="st" marker-end="url(#ah)"/><text x="159" y="32" class="c ts tm">暗号文</text>
<rect x="180" y="22" width="134" height="34" rx="6" class="fs st"/><text x="247" y="37" class="c ts">受信者が</text><text x="247" y="50" class="c ts"><tspan class="tn tb">自分の秘密鍵</tspan>で復号</text>
<text x="6" y="84" class="ts tb">デジタル署名（本人証明・改ざん検知）</text>
<rect x="6" y="92" width="132" height="34" rx="6" class="fc st"/><text x="72" y="107" class="c ts">送信者が</text><text x="72" y="120" class="c ts"><tspan class="tn tb">自分の秘密鍵</tspan>で署名</text>
<path d="M140,109H178" class="st" marker-end="url(#ah)"/>
<rect x="180" y="92" width="134" height="34" rx="6" class="fc st"/><text x="247" y="107" class="c ts">受信者が</text><text x="247" y="120" class="c ts"><tspan class="ta tb">送信者の公開鍵</tspan>で検証</text>
<text x="160" y="144" class="c ts tm">秘密鍵は本人だけが持つ／公開鍵はみんなに配る</text>`, '公開鍵暗号と署名'),
  dmz: SVG(150, `<ellipse cx="44" cy="74" rx="38" ry="26" class="fs st"/><text x="44" y="78" class="c ts">インター</text><text x="44" y="90" class="c ts">ネット</text>
<rect x="104" y="58" width="44" height="32" rx="4" class="fn"/><text x="126" y="78" class="c ts tw tb">FW</text>
<path d="M82,74H102" class="st w2"/>
<rect x="176" y="8" width="136" height="54" rx="6" class="fc sa d w2"/><text x="244" y="26" class="c ts ta tb">DMZ</text><text x="244" y="44" class="c ts">Web・メールサーバ</text>
<rect x="176" y="88" width="136" height="54" rx="6" class="fc so d w2"/><text x="244" y="106" class="c ts to tb">内部LAN</text><text x="244" y="124" class="c ts">社内のPC・サーバ</text>
<path d="M148,66L174,40" class="sa w2" marker-end="url(#aa)"/><text x="150" y="44" class="ts ta">許可</text>
<path d="M148,82L174,108" class="sn w2"/><path d="M156,100l10,-10M156,90l10,10" class="sn w2"/><text x="8" y="126" class="ts tn">外から内部LANへは遮断</text>`, 'ファイアウォールとDMZ'),
};
