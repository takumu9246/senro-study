// 直前チェック・誤り探し・苦手の分析・バックアップ・表示設定
// app.js より前に読み込む（app.js の関数は呼び出し時に使う）

// ===== 表示設定（文字サイズ・ダークモード）=====
// 学習記録とは別のキーに保存する（バックアップの復元で表示が変わらないように）
const UI_KEY = 'senro-study-ui';
const FONT_SIZES = [['s', '小', 15], ['m', '標準', 16], ['l', '大', 18], ['xl', '特大', 20]];
const THEMES = [['auto', '端末に合わせる'], ['light', 'ライト'], ['dark', 'ダーク']];
function uiGet() {
  try { return JSON.parse(localStorage.getItem(UI_KEY)) || {}; } catch { return {}; }
}
function uiSet(patch) {
  const u = { ...uiGet(), ...patch };
  try { localStorage.setItem(UI_KEY, JSON.stringify(u)); } catch { /* noop */ }
  applyUi();
}
function applyUi() {
  const u = uiGet();
  const root = document.documentElement;
  const f = FONT_SIZES.find((x) => x[0] === u.font) || FONT_SIZES[1];
  root.style.fontSize = f[2] + 'px';
  if (u.theme === 'light' || u.theme === 'dark') root.dataset.theme = u.theme; else delete root.dataset.theme;
}
applyUi();

function settingsCardHtml() {
  const u = uiGet();
  return `<section class="card" id="settings">
    <h2>表示の設定</h2>
    <div class="muted small">文字の大きさ</div>
    <div class="chips">${FONT_SIZES.map(([id, name]) => `<button class="chip ${(u.font || 'm') === id ? 'on' : ''}" data-font="${id}">${name}</button>`).join('')}</div>
    <div class="muted small" style="margin-top:10px">画面の色（ダークモード）</div>
    <div class="chips">${THEMES.map(([id, name]) => `<button class="chip ${(u.theme || 'auto') === id ? 'on' : ''}" data-theme-set="${id}">${name}</button>`).join('')}</div>
  </section>`;
}
function bindSettings(rerender) {
  view().querySelectorAll('[data-font]').forEach((b) => b.addEventListener('click', () => { uiSet({ font: b.dataset.font }); rerender(); }));
  view().querySelectorAll('[data-theme-set]').forEach((b) => b.addEventListener('click', () => { uiSet({ theme: b.dataset.themeSet }); rerender(); }));
}

// ===== 直前チェック（公式・数値）=====
function renderCheat() {
  let kind = 'all', hide = false;
  try { kind = sessionStorage.getItem('cheatKind') || 'all'; hide = sessionStorage.getItem('cheatHide') === '1'; } catch { /* noop */ }
  const lessonTitle = (id) => (LESSONS.find((l) => l.id === id) || {}).title || '';
  const secs = CHEAT.filter((s) => kind === 'all' || s.kind === kind);
  view().innerHTML = `<div class="qbar"><a class="link" href="#lessons">← レッスン</a></div>
  <h1 class="page-title">直前チェック</h1>
  <section class="card">
    <p class="small">計算の公式と覚える数値を 1 ページにまとめました。試験前にざっと見返す用です。「答えを隠す」にすると、項目だけを見て思い出す練習ができます（タップで表示）。</p>
    <div class="chips">
      ${[['all', 'すべて'], ['calc', '計算の公式'], ['num', '覚える数値']].map(([id, n]) => `<button class="chip ${kind === id ? 'on' : ''}" data-kind="${id}">${n}</button>`).join('')}
      <button class="chip ${hide ? 'on' : ''}" id="cheatHide">${hide ? '✓ ' : ''}答えを隠す</button>
    </div>
  </section>
  ${secs.map((s) => `<section class="card">
    <h2>${s.h}</h2>
    <div class="cheat ${hide ? 'hide' : ''}">
    ${s.rows.map((r) => `<div class="cheat-row">
      <div class="ck">${r.k}</div>
      <div class="cv"><div class="cf">${r.v}</div>${r.n ? `<div class="cn">${r.n}</div>` : ''}</div>
      <div class="clinks">${r.l ? `<a href="#lesson/${r.l}" title="${esc(lessonTitle(r.l))}">📖 解説</a>` : ''}${r.calc ? `<a href="#calc/${r.calc}">🧮 練習</a>` : ''}</div>
    </div>`).join('')}
    </div>
  </section>`).join('')}`;
  view().querySelectorAll('[data-kind]').forEach((b) => b.addEventListener('click', () => {
    try { sessionStorage.setItem('cheatKind', b.dataset.kind); } catch { /* noop */ }
    renderCheat();
  }));
  $('#cheatHide').addEventListener('click', () => {
    try { sessionStorage.setItem('cheatHide', hide ? '0' : '1'); } catch { /* noop */ }
    renderCheat();
  });
  view().querySelectorAll('.cheat-row').forEach((row) => row.addEventListener('click', (e) => {
    if (e.target.closest('a')) return;
    row.classList.toggle('show');
  }));
}

// ===== 誤り探し =====
// [語句] と [[誤>正]] を分解する
function spotParts(t) {
  const parts = [];
  const re = /\[\[([^\]>]+)>([^\]]+)\]\]|\[([^\]]+)\]/g;
  let last = 0, m;
  while ((m = re.exec(t))) {
    if (m.index > last) parts.push({ text: t.slice(last, m.index) });
    if (m[1]) parts.push({ word: m[1], fix: m[2], bad: true });
    else parts.push({ word: m[3] });
    last = re.lastIndex;
  }
  if (last < t.length) parts.push({ text: t.slice(last) });
  return parts;
}
const spotFixed = (s) => spotParts(s.t).map((p) => (p.bad ? `<b class="sc-ok">${p.fix}</b>` : p.word || p.text)).join('');
function spotLesson(s) {
  const l = LESSONS.find((x) => x.qids.includes(s.base));
  if (l) return l;
  const th = EXAM_PARTS.flatMap((p) => p.themes).find((t) => t.qids.includes(s.base));
  return th && th.lessons.length ? LESSONS.find((x) => x.id === th.lessons[0]) : null;
}

let spotRun = null;
function spotRec(id) { state.spot = state.spot || {}; return state.spot[id]; }
function startSpot(mode) {
  state.spot = state.spot || {};
  let list;
  if (mode === 'weak') list = shuffle(SPOTS.filter((s) => state.spot[s.id] && state.spot[s.id].last === 0));
  else if (mode === 'all') list = shuffle([...SPOTS]);
  else {
    // まだ解いていないもの・前回間違えたものを優先して 10 問
    const rank = (s) => { const r = state.spot[s.id]; return !r ? 0 : r.last === 0 ? 1 : 2; };
    list = shuffle([...SPOTS]).sort((a, b) => rank(a) - rank(b)).slice(0, 10);
  }
  if (!list.length) { toast('対象の問題がありません'); return; }
  spotRun = { list, i: 0, res: [] };
  if (location.hash === '#spot/go') renderSpot('go'); else location.hash = '#spot/go';
}

function renderSpot(arg) {
  if (arg === 'go' && spotRun) return spotRun.i < spotRun.list.length ? renderSpotQ() : renderSpotResult();
  state.spot = state.spot || {};
  const seen = SPOTS.filter((s) => state.spot[s.id]).length;
  const weak = SPOTS.filter((s) => state.spot[s.id] && state.spot[s.id].last === 0).length;
  view().innerHTML = `<div class="qbar"><a class="link" href="#quiz">← 問題演習</a></div>
  <h1 class="page-title">誤り探し</h1>
  <section class="card">
    <p class="small">本番の「誤っているものはどれか」「A〜C の正誤」で、実際に<b>誤りの文</b>として出た文章を使っています。文の中の<b>誤っている語句をタップ</b>してください。どこが違うのかを言えるようになると、正誤問題で迷わなくなります。</p>
    <p class="muted small">全 ${SPOTS.length} 問 ・ 解いた ${seen} ・ 前回間違えた ${weak}</p>
    <div class="modes">
      <button class="btn primary" data-spot="pick">10 問に挑戦（未挑戦・前回ミスを優先）</button>
      <button class="btn" data-spot="weak">前回間違えたものだけ<span class="badge">${weak}</span></button>
      <button class="btn" data-spot="all">全問（${SPOTS.length} 問）</button>
    </div>
  </section>`;
  view().querySelectorAll('[data-spot]').forEach((b) => b.addEventListener('click', () => startSpot(b.dataset.spot)));
}

function renderSpotQ() {
  const run = spotRun;
  const s = run.list[run.i];
  const parts = spotParts(s.t);
  const nBad = parts.filter((p) => p.bad).length;
  view().innerHTML = `<div class="qbar"><button class="link" id="spotQuit">← やめる</button><span>${run.i + 1} / ${run.list.length}</span></div>
  <section class="card question">
    <div class="tag">誤り探し</div>
    <p class="muted small">次の文の<b>誤っている語句</b>をタップしてください。${nBad > 1 ? `<b>誤りは ${nBad} か所</b>あります。` : ''}</p>
    <div class="spot-text">${parts.map((p, k) => (p.word ? `<button class="spot-w" data-k="${k}">${p.word}</button>` : p.text)).join('')}</div>
    <div id="spotFeed"></div>
  </section>`;
  $('#spotQuit').addEventListener('click', () => { spotRun = null; location.hash = '#spot'; });
  let found = 0, done = false;
  const finish = (ok) => {
    done = true;
    view().querySelectorAll('.spot-w').forEach((b) => {
      const p = parts[b.dataset.k];
      b.disabled = true;
      if (p.bad && !b.classList.contains('hit')) { b.classList.add('reveal'); b.insertAdjacentHTML('afterend', `<span class="spot-fix">→ ${p.fix}</span>`); }
    });
    const r = state.spot[s.id] || { c: 0, w: 0 };
    if (ok) r.c++; else r.w++;
    r.last = ok ? 1 : 0;
    state.spot[s.id] = r;
    logAnswer(ok); save();
    run.res.push({ s, ok });
    const l = spotLesson(s);
    $('#spotFeed').innerHTML = `<div class="result ${ok ? 'ok' : 'ng'}">${ok ? '⭕ 正解' : '❌ 不正解'}</div>
      <div class="explain">${s.e}<div class="spot-right"><div class="muted small">正しい文</div>${spotFixed(s)}</div>
      ${l ? `<a class="link small" href="#lesson/${l.id}">📖 レッスン「${l.title}」で確認</a>` : ''}</div>
      <button class="btn primary wide" id="spotNext">${run.i + 1 < run.list.length ? '次へ →' : '結果を見る'}</button>`;
    linkTerms($('#spotFeed .explain'));
    $('#spotNext').addEventListener('click', () => { run.i++; renderSpot('go'); window.scrollTo(0, 0); });
    $('#spotFeed').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };
  view().querySelectorAll('.spot-w').forEach((b) => b.addEventListener('click', () => {
    if (done || b.classList.contains('hit')) return;
    const p = parts[b.dataset.k];
    if (p.bad) {
      b.classList.add('hit');
      b.insertAdjacentHTML('afterend', `<span class="spot-fix">→ ${p.fix}</span>`);
      if (++found === nBad) finish(true);
    } else {
      b.classList.add('miss');
      finish(false);
    }
  }));
}

function renderSpotResult() {
  const run = spotRun;
  const ok = run.res.filter((r) => r.ok).length;
  const wrong = run.res.filter((r) => !r.ok);
  view().innerHTML = `<section class="card center">
    <div class="muted small">誤り探しの結果</div>
    <div class="score">${ok}<small> / ${run.res.length}</small></div>
  </section>
  ${wrong.length ? `<section class="card"><h2>間違えた文（正しい形）</h2>
    <ol class="small">${wrong.map((r) => `<li>${spotFixed(r.s)}</li>`).join('')}</ol></section>` : ''}
  <div class="btns">
    ${wrong.length ? '<button class="btn primary" id="spotRetry">間違えたものをもう一度</button>' : ''}
    <button class="btn" id="spotMore">もう 10 問</button>
    <a class="btn" href="#spot">メニューへ</a>
  </div>`;
  $('#spotRetry')?.addEventListener('click', () => { spotRun = { list: shuffle(wrong.map((r) => r.s)), i: 0, res: [] }; renderSpot('go'); });
  $('#spotMore').addEventListener('click', () => startSpot('pick'));
}

// ===== 苦手の分析 =====
const plainQ = (q) => q.q.replace(/<div class="abc">[\s\S]*$/, '').replace(/<[^>]+>/g, '');
function qForm(q) {
  if (q.abc) return 'A〜C の正誤判定';
  if (/誤っている/.test(q.q)) return '誤っているものを選ぶ';
  if (/正しい/.test(q.q)) return '正しいものを選ぶ';
  return '語句・用語';
}
function weakThemes() {
  const out = [];
  EXAM_PARTS.forEach((p) => p.themes.forEach((t) => {
    const ids = [...new Set(t.qids)].filter((id) => qById(id));
    const seen = ids.filter((id) => state.records[id]);
    if (!seen.length) return;
    const wrong = seen.filter((id) => state.records[id].last === 0);
    let c = 0, w = 0;
    seen.forEach((id) => { c += state.records[id].c; w += state.records[id].w; });
    if (wrong.length) out.push({ p, t, ids, wrong, rate: Math.round(c / (c + w) * 100) });
  }));
  return out.sort((a, b) => b.wrong.length / b.ids.length - a.wrong.length / a.ids.length || a.rate - b.rate);
}
function weakCardHtml() {
  const recs = Object.keys(state.records).filter((id) => qById(id));
  if (!recs.length) return `<section class="card"><h2>苦手の分析</h2><p class="muted small">問題を解くと、間違えやすいテーマや問題の形式がここに出ます。</p></section>`;
  const themes = weakThemes().slice(0, 5);
  const miss = Object.entries(state.miss || {}).filter(([id, n]) => n >= 2 && qById(id)).sort((a, b) => b[1] - a[1]);
  const forms = {};
  recs.forEach((id) => {
    const r = state.records[id], f = qForm(qById(id));
    forms[f] = forms[f] || { c: 0, w: 0 };
    forms[f].c += r.c; forms[f].w += r.w;
  });
  if (state.calc.total) forms['計算ドリル'] = { c: state.calc.ok, w: state.calc.total - state.calc.ok };
  window.__weak = { themes, miss };
  return `<section class="card">
    <h2>苦手の分析</h2>
    <h3 class="sub">間違えている問題が多いテーマ</h3>
    ${themes.length ? themes.map((x, i) => `<div class="weak-row">
      <div><b>問${x.p.no}</b> ${x.t.name}<div class="muted small">今間違えている ${x.wrong.length} / ${x.ids.length} 問 ・ 正答率 ${x.rate}%</div></div>
      <button class="btn small" data-weak-theme="${i}">解く</button>
    </div>`).join('') : '<p class="muted small">今間違えたままの問題はありません 👍</p>'}
    ${miss.length ? `<h3 class="sub">続けて間違えている問題</h3>
      <ul class="weak-miss small">${miss.slice(0, 5).map(([id, n]) => `<li><span class="sc-ng">${n} 回連続ミス</span> ${esc(plainQ(qById(id)).slice(0, 48))}…</li>`).join('')}</ul>
      <button class="btn" id="weakMiss">続けて間違えている ${miss.length} 問を解く</button>` : ''}
    <h3 class="sub">問題の形式別の正答率</h3>
    ${Object.entries(forms).map(([f, v]) => {
      const rate = Math.round(v.c / Math.max(1, v.c + v.w) * 100);
      return `<div class="stat-row"><div class="stat-head"><span>${f}</span><span class="muted small">${rate}%（${v.c} / ${v.c + v.w}）</span></div>
      <div class="meter ${rate < 60 ? 'low' : ''}"><div style="width:${rate}%"></div></div></div>`;
    }).join('')}
    <p class="muted small">正誤問題が苦手なら「問題」→「誤り探し」で、どの語句が違うのかを確かめる練習がおすすめです。</p>
  </section>`;
}
function bindWeak() {
  const w = window.__weak;
  if (!w) return;
  view().querySelectorAll('[data-weak-theme]').forEach((b) => b.addEventListener('click', () => {
    const x = w.themes[b.dataset.weakTheme];
    startList([...x.wrong, ...x.ids.filter((id) => !x.wrong.includes(id))], x.t.name, '#stats');
  }));
  $('#weakMiss')?.addEventListener('click', () => startList(w.miss.map(([id]) => id), '続けて間違えている問題', '#stats'));
}

// ===== バックアップ =====
function backupCardHtml() {
  const n = Object.keys(state.records).length;
  const at = state.backupAt;
  const old = n && (!at || (new Date(today()) - new Date(at)) / 86400000 >= 7);
  return `<section class="card" id="backup">
    <h2>データのバックアップ・引き継ぎ</h2>
    <p class="muted small">記録はこのブラウザの中だけに保存されています。履歴の削除や機種変更で消えないよう、ときどきファイルに保存してください。別の端末で「ファイルから復元」すると続きから使えます。</p>
    <p class="small">${at ? `最後のバックアップ：${at}` : 'まだバックアップしていません'}${old ? ' <span class="sc-ng">（そろそろ保存しましょう）</span>' : ''}</p>
    <div class="btns">
      <button class="btn primary" id="bkSave">ファイルに保存</button>
      <label class="btn">ファイルから復元<input type="file" id="bkFile" accept=".json,application/json,text/plain" hidden></label>
    </div>
    <details class="bk-more"><summary class="small">文字列でコピー・貼り付けする</summary>
      <div class="btns"><button class="btn" id="bkCopy">文字列をコピー</button></div>
      <textarea id="bkText" rows="4" placeholder="ここにバックアップの文字列を貼り付け"></textarea>
      <button class="btn" id="bkPaste">貼り付けた文字列から復元</button>
    </details>
    <div class="btns"><button class="btn danger" id="reset">記録をリセット</button></div>
  </section>`;
}
function backupText() { return JSON.stringify({ app: 'senro-study', at: new Date().toISOString(), state }); }
function markBackup() { state.backupAt = today(); save(); }
function restoreFrom(txt, rerender) {
  let data;
  try { data = JSON.parse(txt); } catch { toast('読み込めませんでした（形式が違います）'); return; }
  const s = data && data.state ? data.state : data;
  if (!s || typeof s !== 'object' || typeof s.records !== 'object') { toast('学習記録が見つかりませんでした'); return; }
  const n = Object.keys(s.records).length, m = (s.mocks || []).length;
  if (!confirm(`解答記録 ${n} 問・模擬試験 ${m} 回のデータで、今の記録を置き換えます。よろしいですか？`)) return;
  state = { ...defaultState(), ...s };
  save(); toast('復元しました'); rerender();
}
function bindBackup(rerender) {
  $('#bkSave').addEventListener('click', () => {
    markBackup();
    const blob = new Blob([backupText()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `senro-study-backup-${today()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('ファイルに保存しました'); rerender();
  });
  $('#bkFile').addEventListener('change', (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => restoreFrom(String(rd.result), rerender);
    rd.readAsText(f);
  });
  $('#bkCopy').addEventListener('click', async () => {
    markBackup();
    const txt = backupText();
    try { await navigator.clipboard.writeText(txt); toast('コピーしました。メモ帳などに貼り付けて保存してください'); } catch { $('#bkText').value = txt; $('#bkText').select(); toast('下の欄の文字列をコピーしてください'); }
  });
  $('#bkPaste').addEventListener('click', () => {
    const txt = $('#bkText').value.trim();
    if (!txt) { toast('文字列を貼り付けてください'); return; }
    restoreFrom(txt, rerender);
  });
  $('#reset').addEventListener('click', () => {
    if (confirm('すべての学習記録とプランのチェックを消去します。よろしいですか？')) { state = defaultState(); save(); rerender(); }
  });
}

// ホームの「仕上げ」カード
function finishCardHtml() {
  return `<section class="card">
    <h2>仕上げ</h2>
    <div class="btns">
      <a class="btn" href="#cheat">⚡ 公式・数値の直前チェック</a>
      <a class="btn" href="#spot">🔎 誤り探し（正誤問題対策）</a>
    </div>
  </section>`;
}
