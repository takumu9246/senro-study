// ===== 復習（間違えた問題を日を空けて出し直す）と 模擬試験 =====
// app.js より前に読み込む（関数は呼ばれた時点で app.js の state などを使う）

// ---------- 復習 ----------
// 間違えた問題を 1 日後に出し、正解するたびに 3 日後 → 7 日後 → 14 日後。14 日後も正解なら卒業。
const REVIEW_STEPS = [1, 3, 7, 14];
function addDays(n) {
  const d = new Date(today() + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return dateKey(d);
}
// 初回だけ：これまでに間違えたままの問題を、今日の復習に入れる
function reviewInit() {
  if (state.review) return;
  state.review = {};
  Object.entries(state.records).forEach(([id, r]) => { if (r.last === 0 && qById(id)) state.review[id] = { step: 0, due: today() }; });
  save();
}
function recordReview(id, ok) {
  state.miss = state.miss || {};
  if (ok) delete state.miss[id]; else state.miss[id] = (state.miss[id] || 0) + 1;
  if (!state.review) state.review = {};
  const r = state.review[id];
  if (!ok) { state.review[id] = { step: 0, due: addDays(REVIEW_STEPS[0]) }; return; }
  if (!r || r.due > today()) return; // 予定日より前に正解しても進めない
  const step = r.step + 1;
  if (step >= REVIEW_STEPS.length) delete state.review[id];
  else state.review[id] = { step, due: addDays(REVIEW_STEPS[step]) };
}
function reviewDue() {
  return Object.entries(state.review || {}).filter(([id, r]) => r.due <= today() && qById(id)).map(([id]) => id);
}
function reviewInfo() {
  const all = Object.entries(state.review || {}).filter(([id]) => qById(id));
  const t = today(), tm = addDays(1);
  return { due: all.filter(([, r]) => r.due <= t).length, tomorrow: all.filter(([, r]) => r.due === tm).length, total: all.length };
}
function startReview() {
  const ids = reviewDue();
  if (!ids.length) { toast('今日の復習はありません 👍'); return; }
  quiz = { cat: 'all', mode: 'review', title: '今日の復習', back: '#home', list: shuffle(ids.map(qById)), i: 0, results: [] };
  if (location.hash !== '#quiz') history.replaceState(null, '', '#quiz');
  document.querySelectorAll('.nav a').forEach((a) => a.classList.toggle('active', a.dataset.r === 'quiz'));
  renderQuestion();
}
function reviewCardHtml() {
  const r = reviewInfo();
  return `<section class="card review-card">
    <h2>🔁 今日の復習</h2>
    ${r.due ? `<p>間違えた問題のうち、今日出し直す問題が <b>${r.due} 問</b> あります。</p>
      <button class="btn primary wide" id="startReview">復習する（${r.due} 問）</button>`
    : `<p>${r.total ? '今日の復習はありません 👍' : 'まだ復習する問題はありません。'}</p>`}
    <p class="muted small">間違えた問題を 1 日後・3 日後・7 日後・14 日後に出し直します。続けて正解すると卒業です。${r.total ? `（明日 ${r.tomorrow} 問・復習待ち 合計 ${r.total} 問）` : ''}</p>
  </section>`;
}

// ---------- 模擬試験 ----------
const MOCK_MIN = 150;
const PASS_SCORE = 90;
// 大問ごとの小問の配点（合計 150 点）。calc：最後の小問を計算ドリルの問題（数値違い）にする
const MOCK_PLAN = [
  { no: 1, pts: [4, 4, 4, 4, 4] },
  { no: 2, pts: [4, 4, 4, 4, 4] },
  { no: 3, pts: [4, 4, 4, 4, 4], calc: ['pull', 'sagT', 'tensionK'] },
  { no: 4, pts: [3, 3, 3, 3, 3] },
  { no: 5, pts: [3, 3, 3, 3, 3] },
  { no: 6, pts: [4, 4, 4, 4, 4, 6], calc: ['mttr', 'invavail', 'avdata', 'seriesmtbf', 'npar', 'sysavail'] },
  { no: 7, pts: [4, 4, 4, 4, 4] },
  { no: 8, pts: [4, 4, 3, 3] },
];
const partOf = (no) => EXAM_PARTS.find((p) => p.no === no);

// 頻出テーマほど出やすく、同じテーマが続かないように選ぶ
function buildMock() {
  const used = new Set();
  const items = [];
  MOCK_PLAN.forEach((mp) => {
    const part = partOf(mp.no);
    const nText = mp.pts.length - (mp.calc ? 1 : 0);
    let themes = [];
    const pickTheme = () => {
      if (!themes.length) themes = part.themes.map((t) => ({ t, w: t.freq + Math.random() * 3 })).sort((a, b) => b.w - a.w).map((x) => x.t);
      // 頻度の重みでくじ引き
      const total = themes.reduce((s, t) => s + t.freq, 0);
      let r = Math.random() * total;
      const i = Math.max(0, themes.findIndex((t) => (r -= t.freq) < 0));
      return themes.splice(i, 1)[0];
    };
    let guard = 0;
    while (items.filter((x) => x.part === mp.no).length < nText && guard++ < 60) {
      const th = pickTheme();
      const pool = [...new Set([...th.qids, ...th.lessons.flatMap((lid) => (LESSONS.find((l) => l.id === lid) || { qids: [] }).qids)])]
        .map(qById).filter((q) => q && !used.has(q.id) && !used.has(q.base));
      if (!pool.length) continue;
      const past = pool.filter((q) => q.past && !q.variant);
      const q = pick(past.length && Math.random() < 0.8 ? past : pool);
      used.add(q.id); if (q.base) used.add(q.base);
      items.push({ part: mp.no, id: q.id, theme: th.name });
    }
    if (mp.calc) {
      const tid = pick(mp.calc);
      const type = CALC_TYPES.find((t) => t.id === tid);
      const g = genUnique(type, items.filter((x) => x.id).map((x) => qById(x.id).q));
      items.push({ part: mp.no, theme: type.name, gen: { id: 'gen-' + type.id, gen: true, cat: part.no === 6 ? 'reliability' : 'facility', calcName: type.name, q: g.q, c: g.choices, a: g.answer, e: `<b>解き方</b><br>${g.steps}`, abc: true } });
    }
    items.filter((x) => x.part === mp.no).forEach((x, k) => { x.pt = mp.pts[k]; });
  });
  items.forEach((x) => {
    const q = mockQ(x);
    x.order = q.abc ? q.c.map((_, i) => i) : shuffle(q.c.map((_, i) => i));
  });
  return { items, ans: {}, cur: 0, used: 0, run: null, date: today() };
}
const mockQ = (x) => x.gen || qById(x.id);

let mockTimer = null;
function mockElapsed(m) { return m.used + (m.run ? Date.now() - m.run : 0); }
function mockPause() {
  const m = state.mock;
  if (m && m.run) { m.used = mockElapsed(m); m.run = null; save(); }
  clearInterval(mockTimer); mockTimer = null;
}
window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#mock')) mockPause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && state && state.mock && state.mock.run) { state.mock.used = mockElapsed(state.mock); state.mock.run = Date.now(); save(); } });
const fmtTime = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

function renderMock(arg) {
  if (arg === 'result') { renderMockResult(); return; }
  if (state.mock && arg === 'go') { renderMockQuestion(); return; }
  const last = (state.mocks || []).slice(-5).reverse();
  view().innerHTML = `<h1 class="page-title">模擬試験</h1>
  <section class="card">
    <h2>本番と同じ形式で 1 回分</h2>
    <p>問1〜問8・<b>150 点満点</b>・試験時間 <b>${MOCK_MIN} 分</b>。合格ラインは <b>${PASS_SCORE} 点</b>（6 割）です。途中で答えは表示されず、最後に採点します。</p>
    <table class="ptable two mock-plan"><tr><th>大問</th><th>小問・配点</th></tr>
      ${MOCK_PLAN.map((mp) => `<tr><td>問${mp.no} ${partOf(mp.no).title}</td><td>${mp.pts.length} 問・${mp.pts.reduce((s, x) => s + x, 0)} 点${mp.calc ? '（最後は計算）' : ''}</td></tr>`).join('')}
    </table>
    <ul class="small muted">
      <li>過去 11 回によく出たテーマほど出やすくなっています。毎回違う組合せになります。</li>
      <li>問題は前後に移動でき、答えは採点までいつでも変えられます。</li>
      <li>「中断」を押すとタイマーが止まり、あとで続きから再開できます。</li>
      <li>間違えた問題は「今日の復習」に入り、日を空けて出し直されます。</li>
    </ul>
    ${state.mock ? `<div class="btns"><a class="btn primary" href="#mock/go">続きから再開（残り ${fmtTime(MOCK_MIN * 60000 - mockElapsed(state.mock))}）</a><button class="btn danger" id="mockDiscard">破棄する</button></div>`
    : '<button class="btn primary wide" id="mockStart">模擬試験を始める</button>'}
  </section>
  ${last.length ? `<section class="card"><h2>これまでの結果</h2>
    <table class="ptable mock-hist"><tr><th>日付</th><th>得点</th><th>時間</th></tr>
    ${last.map((r) => `<tr><td>${r.d}</td><td><b class="${r.score >= PASS_SCORE ? 'sc-ok' : 'sc-ng'}">${r.score}</b> / 150</td><td>${fmtTime(r.time)}</td></tr>`).join('')}</table>
    ${state.mockLast ? '<a class="btn" href="#mock/result">前回の結果を見る</a>' : ''}
  </section>` : ''}`;
  $('#mockStart')?.addEventListener('click', () => { state.mock = buildMock(); save(); location.hash = '#mock/go'; });
  $('#mockDiscard')?.addEventListener('click', () => { if (confirm('途中の模擬試験を破棄します。よろしいですか？')) { state.mock = null; save(); renderMock(); } });
}

function renderMockQuestion() {
  const m = state.mock;
  if (!m) { location.hash = '#mock'; return; }
  if (!m.run) { m.run = Date.now(); save(); }
  const x = m.items[m.cur];
  const q = mockQ(x);
  const part = partOf(x.part);
  const inPart = m.items.filter((y) => y.part === x.part);
  const k = inPart.indexOf(x);
  const answered = Object.keys(m.ans).length;
  const last = m.cur === m.items.length - 1;
  view().innerHTML = `
  <div class="mock-bar">
    <span class="mock-time" id="mockTime">残り ${fmtTime(MOCK_MIN * 60000 - mockElapsed(m))}</span>
    <span class="muted small">${answered}/${m.items.length} 解答</span>
    <button class="link" id="mockList">一覧</button>
    <button class="link" id="mockStop">中断</button>
  </div>
  <section class="card question">
    <div class="mock-head"><b>問${x.part}</b> ${part.title}<span class="muted small">　(${k + 1}) / ${inPart.length}・${x.pt} 点</span></div>
    <div class="qtext">${q.q}</div>
    <div class="choices ${q.c.some((c) => c.length > 30) ? 'long' : ''}">${x.order.map((oi, n) => `<button class="choice ${m.ans[m.cur] === oi ? 'sel' : ''}" data-i="${oi}"><span class="no">${NUMS[n]}</span><span>${q.c[oi]}</span></button>`).join('')}</div>
    <div class="btns mock-nav">
      <button class="btn" id="mockPrev" ${m.cur === 0 ? 'disabled' : ''}>← 前へ</button>
      ${last ? '<button class="btn primary" id="mockGrade">採点する</button>' : '<button class="btn primary" id="mockNext">次へ →</button>'}
    </div>
  </section>
  <div id="mockGrid"></div>`;
  linkTerms(view().querySelector('.qtext'));
  view().querySelectorAll('.choice').forEach((b) => b.addEventListener('click', () => {
    m.ans[m.cur] = Number(b.dataset.i); save();
    view().querySelectorAll('.choice').forEach((y) => y.classList.toggle('sel', y === b));
    view().querySelector('.mock-bar .small').textContent = `${Object.keys(m.ans).length}/${m.items.length} 解答`;
  }));
  const goTo = (i) => { m.cur = i; save(); renderMockQuestion(); window.scrollTo(0, 0); };
  $('#mockPrev').addEventListener('click', () => goTo(m.cur - 1));
  $('#mockNext')?.addEventListener('click', () => goTo(m.cur + 1));
  $('#mockGrade')?.addEventListener('click', () => confirmGrade());
  $('#mockStop').addEventListener('click', () => { mockPause(); toast('中断しました。続きから再開できます'); location.hash = '#mock'; });
  $('#mockList').addEventListener('click', () => {
    const g = $('#mockGrid');
    if (g.innerHTML) { g.innerHTML = ''; return; }
    g.innerHTML = `<section class="card"><h2>問題一覧</h2>
      ${MOCK_PLAN.map((mp) => `<div class="mgrid-row"><span class="mgrid-label">問${mp.no}</span>${m.items.map((y, i) => (y.part === mp.no ? `<button class="mcell ${m.ans[i] !== undefined ? 'done' : ''} ${i === m.cur ? 'cur' : ''}" data-go="${i}">${m.items.filter((z) => z.part === mp.no).indexOf(y) + 1}</button>` : '')).join('')}</div>`).join('')}
      <p class="muted small">色付き＝解答済み。番号を押すとその問題へ移動します。</p>
      <button class="btn primary wide" id="mockGrade2">採点する（未解答 ${m.items.length - Object.keys(m.ans).length} 問）</button></section>`;
    g.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => goTo(Number(b.dataset.go))));
    $('#mockGrade2').addEventListener('click', () => confirmGrade());
    g.scrollIntoView({ behavior: 'smooth' });
  });
  clearInterval(mockTimer);
  mockTimer = setInterval(() => {
    if (!state.mock) { clearInterval(mockTimer); return; }
    const rest = MOCK_MIN * 60000 - mockElapsed(state.mock);
    const el = $('#mockTime');
    if (el) { el.textContent = `残り ${fmtTime(rest)}`; el.classList.toggle('warn', rest < 10 * 60000); }
    if (rest <= 0) { clearInterval(mockTimer); toast('時間になりました。採点します'); gradeMock(); }
  }, 1000);
}

function confirmGrade() {
  const m = state.mock;
  const rest = m.items.length - Object.keys(m.ans).length;
  if (rest && !confirm(`未解答が ${rest} 問あります。採点しますか？`)) return;
  gradeMock();
}

function gradeMock() {
  const m = state.mock;
  if (!m) return;
  mockPause();
  const time = Math.min(mockElapsed(m), MOCK_MIN * 60000);
  const res = m.items.map((x, i) => {
    const q = mockQ(x);
    const a = m.ans[i];
    const ok = a === q.a;
    {
      if (x.gen) { state.calc.total++; if (ok) state.calc.ok++; }
      else {
        const r = state.records[q.id] || { c: 0, w: 0, last: null };
        ok ? r.c++ : r.w++; r.last = ok ? 1 : 0; state.records[q.id] = r;
        recordReview(q.id, ok);
      }
      logAnswer(ok);
    }
    return { ...x, a, ok };
  });
  const parts = {};
  MOCK_PLAN.forEach((mp) => { parts[mp.no] = res.filter((r) => r.part === mp.no && r.ok).reduce((s, r) => s + r.pt, 0); });
  const score = Object.values(parts).reduce((s, x) => s + x, 0);
  state.mocks = [...(state.mocks || []), { d: m.date, score, parts, time }].slice(-30);
  state.mockLast = { d: m.date, score, parts, time, res };
  state.mock = null;
  save();
  location.hash = '#mock/result';
}

function renderMockResult() {
  const r = state.mockLast;
  if (!r) { location.hash = '#mock'; return; }
  const pass = r.score >= PASS_SCORE;
  const wrong = r.res.filter((x) => !x.ok);
  // 間違えた問題のレッスン
  const weakLessons = {};
  wrong.forEach((x) => { if (x.id) { const l = LESSONS.find((y) => y.qids.includes(x.id)); if (l) weakLessons[l.id] = (weakLessons[l.id] || 0) + 1; } });
  const wl = Object.entries(weakLessons).sort((a, b) => b[1] - a[1]).slice(0, 5);
  view().innerHTML = `
  <section class="card center">
    <div class="muted small">模擬試験の結果（${r.d}）</div>
    <div class="score">${r.score} <span class="small muted">/ 150</span></div>
    <div class="result ${pass ? 'ok' : 'ng'}">${pass ? '⭕ 合格ライン（90 点）を超えました' : `❌ 合格ラインまであと ${PASS_SCORE - r.score} 点`}</div>
    <div class="muted small">かかった時間 ${fmtTime(r.time)}（制限 ${MOCK_MIN} 分）・正解 ${r.res.filter((x) => x.ok).length} / ${r.res.length} 問</div>
  </section>
  <section class="card">
    <h2>大問ごとの得点</h2>
    ${MOCK_PLAN.map((mp) => {
      const full = mp.pts.reduce((s, x) => s + x, 0);
      const got = r.parts[mp.no] || 0;
      const rate = got / full;
      return `<div class="stat-row">
        <div class="stat-head"><span>問${mp.no} ${partOf(mp.no).title}</span><span class="${rate >= 0.6 ? 'sc-ok' : 'sc-ng'}" style="white-space:nowrap;margin-left:8px"><b>${got}</b> / ${full} 点</span></div>
        <div class="meter ${rate >= 0.6 ? '' : 'low'}"><div style="width:${rate * 100}%"></div></div>
      </div>`;
    }).join('')}
    <p class="muted small">6 割（緑）に届かない大問を優先して復習しましょう。</p>
  </section>
  ${wl.length ? `<section class="card"><h2>読み直すとよいレッスン</h2>
    ${wl.map(([id, n]) => { const l = LESSONS.find((y) => y.id === id); return `<a class="btn wide left" href="#lesson/${id}">${id} ${l.title}<span class="badge">${n} 問ミス</span></a>`; }).join('')}
  </section>` : ''}
  <section class="card">
    <div class="btns">
      ${wrong.some((x) => x.id) ? '<button class="btn primary" id="mockRetry">間違えた問題を解き直す</button>' : ''}
      <a class="btn" href="#mock">模擬試験のページへ</a>
      <a class="btn" href="#home">ホーム</a>
    </div>
    <p class="muted small">間違えた問題は「今日の復習」に入りました。明日から日を空けて出し直します。</p>
  </section>
  ${wrong.length ? `<section class="card"><h2>間違えた問題（${wrong.length}）</h2>
    ${wrong.map((x) => { const q = mockQ(x); return `<div class="review"><div class="muted small">問${x.part}・${x.pt} 点</div><div>${q.q}</div>
      <p class="ans">あなたの答え：${x.a === undefined ? '未解答' : q.c[x.a]}<br>正解：${q.c[q.a]}</p>${x.gen ? '' : srcNote(q)}<div class="muted small">${q.e}</div></div>`; }).join('')}
  </section>` : ''}`;
  $('#mockRetry')?.addEventListener('click', () => startList(wrong.filter((x) => x.id).map((x) => x.id), '模擬試験の間違い', '#mock/result'));
  view().querySelectorAll('.review').forEach(linkTerms);
}

function mockCardHtml() {
  const last = (state.mocks || []).slice(-1)[0];
  return `<section class="card">
    <h2>📝 模擬試験</h2>
    <p class="small">本番と同じ問1〜問8・150 点満点・150 分で 1 回分を解きます。${last ? `前回 <b>${last.score}</b> 点（${last.d}）。` : ''}</p>
    <a class="btn ${state.mock ? 'primary' : ''} wide" href="${state.mock ? '#mock/go' : '#mock'}">${state.mock ? '模擬試験の続きから再開' : '模擬試験へ'}</a>
  </section>`;
}
