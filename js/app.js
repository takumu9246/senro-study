// ===== 状態管理 =====
const STORE_KEY = 'senro-study-v1';
const defaultState = () => ({ records: {}, plan: {}, examDate: '', log: {}, calc: { ok: 0, total: 0 }, lessons: {} });
let state = load();

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE_KEY));
    return s ? { ...defaultState(), ...s } : defaultState();
  } catch { return defaultState(); }
}
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch { /* 保存不可でも動作は継続 */ }
}
const dateKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => dateKey(new Date());
function logAnswer(ok) {
  const t = today();
  const l = state.log[t] || { n: 0, ok: 0 };
  l.n++; if (ok) l.ok++;
  state.log[t] = l;
}

const $ = (sel) => document.querySelector(sel);
const view = () => $('#view');
const catName = (id) => (CATEGORIES.find((c) => c.id === id) || {}).name || '';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const qById = (id) => QUESTIONS.find((q) => q.id === id);
const NUMS = '①②③④⑤⑥⑦⑧⑨⑩';

// ===== 用語リンク =====
// 描画済みの要素内のテキストから用語を探し、タップで意味を表示できるようにする
function linkTerms(root) {
  if (!root) return;
  const seen = new Set();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement.closest('button, .term, code, .no, input, label, summary h2, svg, figcaption') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    const text = node.nodeValue;
    GLOSSARY_RE.lastIndex = 0;
    let m, last = 0, frag = null;
    while ((m = GLOSSARY_RE.exec(text))) {
      const key = glossaryKey(m[0]);
      if (seen.has(key)) continue; // 同じ用語は最初の1回だけリンク
      seen.add(key);
      frag = frag || document.createDocumentFragment();
      frag.appendChild(document.createTextNode(text.slice(last, m.index)));
      const s = document.createElement('span');
      s.className = 'term'; s.textContent = m[0]; s.dataset.term = key;
      s.setAttribute('role', 'button'); s.tabIndex = 0;
      frag.appendChild(s);
      last = m.index + m[0].length;
    }
    if (frag) { frag.appendChild(document.createTextNode(text.slice(last))); node.parentNode.replaceChild(frag, node); }
  }
}
function showTerm(term) {
  term = glossaryKey(term);
  const g = GLOSSARY[term]; if (!g) return;
  $('#sheet').innerHTML = `<div class="sheet-card" role="dialog" aria-label="${esc(term)}">
    <div class="sheet-head"><b>${esc(term)}</b>${g.yomi ? `<span class="muted small">${esc(g.yomi)}</span>` : ''}<button class="link" id="sheetClose" aria-label="閉じる">✕</button></div>
    <p>${esc(g.desc)}</p>
    ${(() => { const r = searchLessons(term).slice(0, 4); return r.length ? `<div class="sheet-lessons"><div class="muted small">この用語が出るレッスン</div>${r.map((x) => `<a href="#lesson/${x.l.id}" data-hl="${esc(term)}">${x.l.id} ${esc(x.l.title)}</a>`).join('')}<a href="#glossary/${encodeURIComponent(term)}">すべて見る →</a></div>` : ''; })()}</div>`;
  $('#sheet').classList.add('show');
  $('#sheet').querySelectorAll('[data-hl]').forEach((a) => a.addEventListener('click', () => { try { sessionStorage.setItem('hl', a.dataset.hl); } catch { /* noop */ } }));
  $('#sheetClose').addEventListener('click', hideTerm);
}
function hideTerm() { $('#sheet').classList.remove('show'); }
document.addEventListener('click', (e) => {
  const t = e.target.closest('.term');
  if (t) { e.preventDefault(); e.stopPropagation(); showTerm(t.dataset.term); return; }
  if (e.target.id === 'sheet') hideTerm();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') hideTerm();
  if (e.key === 'Enter' && e.target.classList?.contains('term')) showTerm(e.target.dataset.term);
});

// ===== ルーティング =====
const routes = { cheat: renderCheat, spot: renderSpot, mock: renderMock, home: renderHome, lessons: renderLessons, lesson: renderLesson, notes: renderNotes, glossary: renderGlossary, quiz: renderQuizMenu, calc: renderCalcMenu, stats: renderStats };
const navOf = { lesson: 'lessons', notes: 'lessons', glossary: 'lessons', cheat: 'lessons', mock: 'quiz', spot: 'quiz' };
function go() {
  const [name, arg] = (location.hash.slice(1) || 'home').split('/');
  const r = routes[name] ? name : 'home';
  reviewInit();
  hideTerm();
  document.querySelectorAll('.hlbar').forEach((b) => b.remove());
  routes[r](arg);
  document.querySelectorAll('.nav a').forEach((a) => a.classList.toggle('active', a.dataset.r === (navOf[r] || r)));
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', go);

// ===== ホーム =====
function daysLeft() {
  if (!state.examDate) return null;
  const ms = new Date(state.examDate + 'T00:00:00') - new Date(today() + 'T00:00:00');
  return Math.round(ms / 86400000);
}
function phaseRanges() {
  if (!state.examDate) return null;
  const start = new Date(today() + 'T00:00:00');
  const end = new Date(state.examDate + 'T00:00:00');
  const days = Math.max(0, Math.round((end - start) / 86400000));
  const pending = PLAN.filter((p) => !p.tasks.every((t) => state.plan[t.id]));
  const total = pending.reduce((s, p) => s + p.weight, 0) || 1;
  const out = {};
  let cur = 0;
  pending.forEach((p, i) => {
    const len = i === pending.length - 1 ? days - cur : Math.max(1, Math.round(days * p.weight / total));
    const s = new Date(start); s.setDate(s.getDate() + cur);
    const e = new Date(start); e.setDate(e.getDate() + Math.max(cur, cur + len - 1));
    out[p.id] = { s, e, len };
    cur += len;
  });
  return out;
}
const md = (d) => `${d.getMonth() + 1}/${d.getDate()}`;
const nextLesson = () => LESSONS.find((l) => !state.lessons[l.id]);

function renderHome() {
  const left = daysLeft();
  const ranges = phaseRanges();
  const nowPhase = PLAN.find((p) => !p.tasks.every((t) => state.plan[t.id]));
  const todayLog = state.log[today()] || { n: 0, ok: 0 };
  const allTasks = PLAN.flatMap((p) => p.tasks);
  const doneTasks = allTasks.filter((t) => state.plan[t.id]).length;
  const doneLessons = LESSONS.filter((l) => state.lessons[l.id]).length;
  const nl = nextLesson();

  view().innerHTML = `
  <section class="card hero">
    <div class="hero-row">
      <div>
        <div class="muted small">試験日</div>
        <input type="date" id="examDate" value="${state.examDate}" aria-label="試験日">
      </div>
      <div class="count">${left === null ? '<span class="muted small">試験日を設定すると<br>プランに日付が入ります</span>' : left >= 0 ? `あと <b>${left}</b> 日` : '試験日を過ぎました'}</div>
    </div>
    <div class="kpis">
      <div><b>${todayLog.n}</b><span>今日の解答数</span></div>
      <div><b>${doneLessons}/${LESSONS.length}</b><span>レッスン</span></div>
      <div><b>${doneTasks}/${allTasks.length}</b><span>プラン達成</span></div>
    </div>
  </section>

  ${nl ? `<section class="card focus">
    <div class="muted small">次のレッスン（${nl.exam}）</div>
    <h3>${nl.title}</h3>
    <div class="btns"><a class="btn primary" href="#lesson/${nl.id}">読んで問題を解く</a><a class="btn" href="#lessons">レッスン一覧</a></div>
  </section>` : `<section class="card focus"><h3>全レッスン完了 🎉</h3><p>「問題」の苦手モード・過去問類題と計算ドリルで仕上げましょう。</p><a class="btn primary" href="#quiz">問題へ</a></section>`}

  ${reviewCardHtml()}
  ${mockCardHtml()}
  ${finishCardHtml()}
  ${partsSummaryCard()}

  <section class="card">
    <h2>勉強の進め方</h2>
    <ol class="howto">
      <li><b>レッスンを順番に</b>：短い解説を読む → すぐ関連問題を解く。わからない<span class="term-sample">青い下線の用語</span>はタップすると意味が出ます</li>
      <li><b>計算は毎日少しずつ</b>：信頼性（問6）・張力・dB・反射は「計算」タブで数値を変えて反復</li>
      <li><b>週末は過去問</b>：公式の過去問を本番と同じ 150 分で1回分 → 間違いを該当レッスンで復習</li>
      <li><b>仕上げ</b>：「問題」の「過去問類題」「苦手」モードで、本番形式（誤っているもの／A〜C の正誤）に慣れる</li>
    </ol>
  </section>

  <section class="card">
    <h2>学習プラン</h2>
    <p class="muted small">チェックはこの端末に保存されます。${state.examDate ? '未完了のフェーズに残り日数を自動で割り振ります。' : ''}</p>
    ${PLAN.map((p) => {
      const done = p.tasks.filter((t) => state.plan[t.id]).length;
      const r = ranges && ranges[p.id];
      const complete = done === p.tasks.length;
      return `<details class="phase ${complete ? 'done' : ''}" ${p === nowPhase ? 'open' : ''}>
        <summary><span class="ph-title">${p.title}</span><span class="ph-meta">${complete ? '完了' : r ? `${md(r.s)}〜${md(r.e)}` : `目安 ${Math.round(p.weight * 100)}%`} · ${done}/${p.tasks.length}</span></summary>
        ${p.lessons ? `<div class="ph-lessons">${p.lessons.map((id) => { const l = LESSONS.find((x) => x.id === id); return `<a href="#lesson/${id}" class="chip ${state.lessons[id] ? 'on' : ''}">${state.lessons[id] ? '✓ ' : ''}${l.title}</a>`; }).join('')}</div>` : ''}
        <ul class="tasks">${p.tasks.map((t) => `<li><label><input type="checkbox" data-task="${t.id}" ${state.plan[t.id] ? 'checked' : ''}><span>${t.text}</span></label></li>`).join('')}</ul>
      </details>`;
    }).join('')}
  </section>

  <section class="card">
    <h2>試験について（令和8年度の問題用紙より）</h2>
    <ul class="small">
      <li>科目「線路設備及び設備管理」は <b>150 点満点・90 点以上で合格</b>。試験時間は 150 分（10:00〜12:30）。</li>
      <li>大問は <b>問1〜問8</b>：問1 光伝送技術（20点）／問2 線路の特性・ケーブル・架空（20点）／問3 設計・保守（20点）／問4 光海底ケーブル（15点）／問5 通信土木（15点）／問6 設備管理・信頼性（26点）／問7 施工管理・法令・安全（20点）／問8 情報セキュリティ（14点）</li>
      <li>形式は、語句の穴埋め、「誤っているもの／正しいもの」の選択、A〜C の正誤判定、計算。</li>
      <li>過去 20 回分を分析すると、同じテーマが繰り返し出題されています。問題には「過去問類題 R7-2 問1(3)」（その小問をもとにした類題）や「頻出テーマ R8-1 問6(6) ほか」（同じテーマが出た小問）のように出典を表示しています。R7-2 問1(3) は令和7年度第2回 問1 の (3) という意味です。</li>
      <li>試験日・出題範囲は必ず公式情報で確認してください。</li>
    </ul>
  </section>
  <p class="center muted small">アプリの版：${window.APP_VERSION || '-'}</p>`;

  $('#startReview')?.addEventListener('click', startReview);
  $('#examDate').addEventListener('change', (e) => { state.examDate = e.target.value; save(); renderHome(); });
  view().querySelectorAll('[data-task]').forEach((cb) => cb.addEventListener('change', (e) => {
    state.plan[e.target.dataset.task] = e.target.checked; save(); renderHome();
  }));
}

// ===== レッスン =====
function renderLessons() {
  const groups = [];
  LESSONS.forEach((l) => {
    const g = groups.find((x) => x.exam === l.exam);
    g ? g.list.push(l) : groups.push({ exam: l.exam, list: [l] });
  });
  const done = LESSONS.filter((l) => state.lessons[l.id]).length;
  view().innerHTML = `<h1 class="page-title">レッスン</h1>
  <section class="card">
    <p class="small">短い解説を読んでから、関連する問題を解きます。上から順に進めるのがおすすめです（${done}/${LESSONS.length} 完了）。</p>
    <div class="btns"><a class="btn" href="#glossary">🔍 用語検索</a><a class="btn" href="#notes">📝 要点まとめ</a><a class="btn" href="#cheat">⚡ 直前チェック</a></div>
  </section>
  <section class="card lesson-list">
    ${LESSONS.map((l, i) => {
      const r = state.lessons[l.id];
      return `<a class="lesson-row ${r ? 'done' : ''}" href="#lesson/${l.id}">
        <span class="ln">${r ? '✓' : i + 1}</span>
        <span class="lt"><b>${l.title}</b><span class="muted small">${l.exam} ・ ${l.qids.length}問${r ? ` ・ 前回 ${r.ok}/${r.n}` : ''}</span></span>
        <span class="chev">›</span>
      </a>`;
    }).join('')}
  </section>`;
}

// レッスン冒頭の「まずは概要」
function introHtml(id) {
  const it = typeof INTROS !== 'undefined' && INTROS[id];
  if (!it) return '';
  return `<section class="intro">
    <h2 class="lesson-sec">📖 まずは概要</h2>
    <p class="intro-lead">${it.lead}</p>
    ${it.items.map((x) => `<div class="intro-item"><h3>${x.t}</h3><p>${x.d}</p></div>`).join('')}
  </section>`;
}

// レッスン内の「よく出る例題」
function exCard(q, n) {
  return `<div class="ex-card" data-q="${q.id}" data-n="${n}">
      <div class="ex-head"><span class="tag">例題 ${n}</span>${srcBadge(q)}</div>
      <div class="qtext">${q.q}</div>
      <div class="choices ${q.c.some((c) => c.length > 30) ? 'long' : ''}">${(q.abc ? q.c.map((_, i) => i) : shuffle(q.c.map((_, i) => i))).map((oi, k) => `<button class="choice" data-i="${oi}"><span class="no">${NUMS[k]}</span><span>${q.c[oi]}</span></button>`).join('')}</div>
      <div class="ex-feed"></div>
    </div>`;
}
// 関連問題：レッスンの問題から、ページ内で例題として出したものを除く
// 頻出テーマの類題（variants.js）は最後にまとめて出す
function relatedIds(l) {
  const ex = new Set((typeof EXAMPLES !== 'undefined' && EXAMPLES[l.id] && EXAMPLES[l.id].qids) || []);
  let rest = l.qids.filter((id) => !ex.has(id));
  if (!rest.length) rest = l.qids;
  const isVar = (id) => { const q = qById(id); return q && q.variant; };
  // 過去問語句の穴埋め（p…）で、同じレッスンの別の問題と答え（数値以外）が同じものは出さない（同じ問題が続くのを防ぐ）
  const ansOf = (id) => { const q = qById(id); return q ? q.c[q.a].replace(/<[^>]+>/g, '').replace(/\s/g, '') : ''; };
  const others = new Set(l.qids.filter((id) => !/^p\d{3}$/.test(id)).map(ansOf).filter((a) => a && !/[0-9０-９]/.test(a)));
  rest = rest.filter((id) => !/^p\d{3}$/.test(id) || !others.has(ansOf(id)));
  return [...rest.filter((id) => !isVar(id)), ...rest.filter(isVar)];
}
// 頻出の計算：計算ドリルから数値違いの問題を作る
// 同じ数値の問題が続かないよう、すでに出した問題文と同じなら作り直す
// 比べるときは問題文に出てくる数値の組（並び順は問わない）を使う。固定の問題（過去問など）と同じ数値も避ける
function numSig(q) {
  const t = q.replace(/<[^>]+>/g, '');
  const n = (t.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, '').match(/\d+(?:[.,]\d+)*/g) || []).map((x) => x.replace(/,/g, ''));
  return n.length ? n.sort().join('|') : t;
}
function genUnique(type, avoid) {
  const used = new Set(avoid.map(numSig));
  let p = type.gen();
  for (let t = 0; t < 40 && used.has(numSig(p.q)); t++) p = type.gen();
  return p;
}
function calcVariants(lid) {
  if (typeof LESSON_CALC === 'undefined' || !LESSON_CALC[lid]) return [];
  const out = [];
  LESSON_CALC[lid].forEach((tid) => {
    const type = CALC_TYPES.find((t) => t.id === tid);
    if (!type) return;
    for (let k = 0; k < CALC_REPEAT; k++) {
      const fixed = ((LESSONS.find((x) => x.id === lid) || {}).qids || []).map(qById).filter(Boolean).map((q) => q.q);
      const p = genUnique(type, [...fixed, ...out.map((x) => x.q)]);
      out.push({ id: `gen-${tid}-${k}`, gen: true, cat: type.cat || (LESSONS.find((x) => x.id === lid) || {}).cat, calcName: type.name, q: p.q, c: p.choices, a: p.answer, e: `<b>解き方</b><br>${p.steps}`, abc: true });
    }
  });
  return out;
}
function examplesHtml(id) {
  const ex = typeof EXAMPLES !== 'undefined' && EXAMPLES[id];
  if (!ex) return '';
  const head = `<h2 class="lesson-sec">🎯 よく出る例題</h2>
    <div class="often"><b>出方：</b>${ex.often}</div>
    <div class="traps"><b>⚠ ひっかけ・押さえどころ</b><ul>${ex.traps.map((t) => `<li>${t}</li>`).join('')}</ul></div>`;
  if (!ex.topics) return `<section class="examples">${head}${ex.qids.map(qById).filter(Boolean).map((q, n) => exCard(q, n + 1)).join('')}${exResetHtml()}</section>`;
  return `<section class="examples">${head}
    <p class="muted small">関連問題に出てくるテーマを、テーマごとに 1 問ずつ例題にしています（全 ${ex.topics.length} テーマ）。</p>
    <ol class="topic-index">${ex.topics.map((t) => `<li>${t.t}<span class="muted small">（関連問題 ${t.ids.length} 問）</span></li>`).join('')}</ol>
    ${ex.topics.map((t, n) => `<div class="topic-block"><div class="topic-name">テーマ ${n + 1}：${t.t}</div>${exCard(qById(t.ex), n + 1)}</div>`).join('')}
    ${exResetHtml()}
  </section>`;
}
function exResetHtml() {
  return `<div class="ex-reset">
      <div class="muted small" id="exProg"></div>
      <button class="btn wide" id="exReset">🔄 例題をリセットしてもう一度解く</button>
    </div>`;
}
function exProgress() {
  const cards = view().querySelectorAll('.ex-card');
  const done = view().querySelectorAll('.ex-card .ex-feed .result');
  const ok = view().querySelectorAll('.ex-card .ex-feed .result.ok');
  const el = $('#exProg');
  if (el) el.textContent = done.length ? `例題 ${done.length} / ${cards.length} 問 解答済み（正解 ${ok.length}）` : `例題 ${cards.length} 問`;
}
function bindExamples() {
  view().querySelectorAll('.ex-card').forEach(bindExCard);
  exProgress();
  $('#exReset')?.addEventListener('click', () => {
    view().querySelectorAll('.ex-card').forEach((card) => {
      const q = qById(card.dataset.q);
      const tmp = document.createElement('div');
      tmp.innerHTML = exCard(q, Number(card.dataset.n));
      const fresh = tmp.firstElementChild;
      card.replaceWith(fresh);
      bindExCard(fresh);
    });
    exProgress();
    const first = view().querySelector('.examples .topic-index') || view().querySelector('.ex-card');
    if (first) first.scrollIntoView({ behavior: 'smooth', block: 'start' });
    toast('例題をリセットしました（選択肢の順番も入れ替わります）');
  });
}
function bindExCard(card) {
  {
    const q = qById(card.dataset.q);
    linkTerms(card.querySelector('.qtext'));
    card.querySelectorAll('.choice').forEach((b) => b.addEventListener('click', () => {
      const i = Number(b.dataset.i);
      const ok = i === q.a;
      const r = state.records[q.id] || { c: 0, w: 0, last: null };
      ok ? r.c++ : r.w++; r.last = ok ? 1 : 0; state.records[q.id] = r; recordReview(q.id, ok);
      logAnswer(ok); save();
      card.querySelectorAll('.choice').forEach((x) => {
        x.disabled = true;
        const xi = Number(x.dataset.i);
        if (xi === q.a) x.classList.add('correct'); else if (xi === i) x.classList.add('wrong');
      });
      const fb = card.querySelector('.ex-feed');
      fb.innerHTML = `<div class="result ${ok ? 'ok' : 'ng'}">${ok ? '⭕ 正解' : '❌ 不正解'}</div><div class="explain">${q.e}${srcNote(q)}</div>`;
      linkTerms(fb.querySelector('.explain'));
      exProgress();
    }));
  }
}

// レッスン内の「過去問で正解になった語句」
function pastTermsHtml(id) {
  if (typeof PAST_TERMS === 'undefined') return '';
  const list = PAST_TERMS.filter((t) => t.L === id);
  if (!list.length) return '';
  const toSrc = (s) => s.replace(/^R(\d)-(\d)/, 'R$1-$2').replace(/^H(\d\d)-(\d)/, 'H$1-$2');
  return `<section class="pastterms">
    <h2 class="lesson-sec">📌 過去問に出た語句・用語（${list.length}）</h2>
    <p class="muted small">過去問の穴埋めの正解や、正誤問題の文章に出てきた用語のうち、上の説明に出てこないものです。</p>
    ${list.map((t) => `<details class="pt">
      <summary><b>${t.w}</b><span class="pt-src">${t.kind === 'stmt' ? '文中 ' : '正解 '}${t.src.map(toSrc).join('・')}</span></summary>
      <p>${t.d}</p>
      <p class="pt-q">📝 ${t.q.replace('＿＿', '<span class="blank">（　　）</span>')}<br><span class="muted small">答え：</span><b class="pt-a">${t.c[0]}</b></p>
    </details>`).join('')}
  </section>`;
}

function relatedBtn(l) {
  const ids = relatedIds(l);
  const nv = ids.filter((id) => qById(id) && qById(id).variant).length;
  const nc = (typeof LESSON_CALC !== 'undefined' && LESSON_CALC[l.id]) ? LESSON_CALC[l.id].length * CALC_REPEAT : 0;
  const extra = nv + nc;
  return `${extra ? `<p class="muted small hint">🔁 よく出るテーマは、似た問題（類題 ${nv} 問${nc ? `・数値を変えた計算 ${nc} 問` : ''}）を最後にもう一度出します。</p>` : ''}
    <button class="btn primary wide" id="startLesson">関連問題を解く（例題以外の ${ids.length + nc} 問）→</button>`;
}
function renderLesson(id) {
  const idx = LESSONS.findIndex((l) => l.id === id);
  const l = LESSONS[idx];
  if (!l) { location.hash = '#lessons'; return; }
  view().innerHTML = `
  <div class="qbar"><a class="link" href="#lessons">← レッスン一覧</a><span>${idx + 1} / ${LESSONS.length}</span></div>
  <section class="card lesson">
    <div class="tag">${l.exam} ・ ${catName(l.cat)}</div>
    <h1 class="lesson-title">${l.title}</h1>
    ${introHtml(l.id)}
    <h2 class="lesson-sec">📝 試験のポイント</h2>
    <div class="lesson-body">${l.body}</div>
    ${examplesHtml(l.id)}
    ${pastTermsHtml(l.id)}
    <p class="muted small hint">青い下線の用語はタップで意味を表示</p>
    ${relatedBtn(l)}
  </section>`;
  linkTerms(view().querySelector('.lesson-body'));
  view().querySelectorAll('.intro-item p').forEach(linkTerms);
  view().querySelectorAll('.pastterms details > p:first-of-type').forEach(linkTerms);
  bindExamples();
  let hl = '';
  try { hl = sessionStorage.getItem('hl') || ''; sessionStorage.removeItem('hl'); } catch { /* noop */ }
  if (hl) {
    const n = view().querySelectorAll('.lesson mark.hl').length || highlightIn(view().querySelector('.lesson'), hl);
    const marks = view().querySelectorAll('.lesson mark.hl');
    const bar = document.createElement('div');
    bar.className = 'hlbar';
    bar.innerHTML = `「${esc(hl)}」を ${marks.length} か所ハイライト <button class="link" id="hlNext">次へ ↓</button><button class="link" id="hlClose">✕</button>`;
    document.body.appendChild(bar);
    let cur = -1;
    const next = () => { if (!marks.length) return; marks.forEach((m) => m.classList.remove('cur')); cur = (cur + 1) % marks.length; marks[cur].classList.add('cur'); marks[cur].scrollIntoView({ block: 'center', behavior: 'smooth' }); };
    $('#hlNext').addEventListener('click', next);
    $('#hlClose').addEventListener('click', () => bar.remove());
    window.addEventListener('hashchange', () => bar.remove(), { once: true });
    setTimeout(next, 80);
    void n;
  }
  $('#startLesson').addEventListener('click', () => {
    document.querySelectorAll('.hlbar').forEach((b) => b.remove());
    const list = [...relatedIds(l).map(qById).filter(Boolean), ...calcVariants(l.id)];
    quiz = { cat: l.cat, mode: 'lesson', lesson: l.id, list, i: 0, results: [] };
    renderQuestion();
  });
}

// ===== 要点まとめ =====
function renderNotes() {
  let open = '';
  try { open = sessionStorage.getItem('openNote') || ''; sessionStorage.removeItem('openNote'); } catch { /* noop */ }
  view().innerHTML = `<div class="qbar"><a class="link" href="#lessons">← レッスン</a></div><h1 class="page-title">要点まとめ</h1>
  ${NOTES.map((n) => `<details class="card note" ${n.cat === open ? 'open' : ''} id="note-${n.cat}">
    <summary><h2>${n.title}</h2></summary>
    <div class="note-body">${n.html}</div>
    <button class="btn primary" data-start="${n.cat}">この分野の問題を解く</button>
  </details>`).join('')}`;
  view().querySelectorAll('.note-body').forEach(linkTerms);
  view().querySelectorAll('[data-start]').forEach((a) => a.addEventListener('click', () => startQuiz(a.dataset.start, 'random')));
}

// ===== 用語集 =====
// ===== 用語検索 =====
// HTML からタグ・図を取り除いて検索用のテキストにする
function plainText(html) {
  return String(html || '').replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<figure[\s\S]*?<\/figure>/g, ' ')
    .replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
}
// レッスンごとに「概要／試験のポイント／例題／関連問題」の検索用テキストを作る（初回のみ）
let LESSON_INDEX = null;
function lessonIndex() {
  if (LESSON_INDEX) return LESSON_INDEX;
  LESSON_INDEX = LESSONS.map((l) => {
    const it = (typeof INTROS !== 'undefined' && INTROS[l.id]) || { lead: '', items: [] };
    const ex = (typeof EXAMPLES !== 'undefined' && EXAMPLES[l.id]) || { often: '', traps: [], qids: [] };
    const qText = (id) => { const q = qById(id); return q ? plainText([q.q, ...(q.abc ? [] : q.c), q.e].join(' ')) : ''; };
    return {
      l,
      parts: [
        { key: 'intro', label: '概要', text: plainText([it.lead, ...it.items.map((x) => x.t + ' ' + x.d)].join(' ')) },
        { key: 'body', label: '試験のポイント', text: plainText(l.title + ' ' + l.body) },
        { key: 'ex', label: 'よく出る例題', text: plainText([ex.often, ...ex.traps].join(' ') + ' ' + ex.qids.map(qText).join(' ')) },
        { key: 'past', label: '過去問の語句', text: plainText((typeof PAST_TERMS !== 'undefined' ? PAST_TERMS.filter((t) => t.L === l.id) : []).map((t) => t.w + ' ' + (t.y || '') + ' ' + t.d + ' ' + t.q.replace('＿＿', t.c[0])).join(' ')) },
      ],
      qs: l.qids.map((id) => ({ id, text: qText(id) })),
    };
  });
  return LESSON_INDEX;
}
function countIn(text, k) { let n = 0, i = 0; while ((i = text.indexOf(k, i)) !== -1) { n++; i += k.length; } return n; }
function snippet(text, k) {
  const i = text.toLowerCase().indexOf(k);
  if (i < 0) return '';
  const a = Math.max(0, i - 24), b = Math.min(text.length, i + k.length + 36);
  return (a > 0 ? '…' : '') + esc(text.slice(a, i)) + '<mark>' + esc(text.slice(i, i + k.length)) + '</mark>' + esc(text.slice(i + k.length, b)) + (b < text.length ? '…' : '');
}
function searchLessons(q) {
  const k = q.trim().toLowerCase();
  if (!k) return [];
  return lessonIndex().map(({ l, parts, qs }) => {
    const hits = parts.map((p) => ({ ...p, n: countIn(p.text.toLowerCase(), k) })).filter((p) => p.n > 0);
    const qhits = qs.filter((x) => x.text.toLowerCase().includes(k)).map((x) => x.id);
    const score = hits.reduce((s, p) => s + p.n * (p.key === 'ex' ? 1 : 2), 0) + qhits.length;
    return { l, hits, qhits, score, snip: hits.length ? snippet(hits[0].text, k) : (qhits.length ? snippet(lessonIndex().find((x) => x.l === l).qs.find((x) => x.id === qhits[0]).text, k) : '') };
  }).filter((r) => r.hits.length || r.qhits.length).sort((a, b) => b.score - a.score);
}

function renderGlossary(arg) {
  const init = arg ? decodeURIComponent(arg) : '';
  view().innerHTML = `<div class="qbar"><a class="link" href="#lessons">← レッスン</a></div><h1 class="page-title">用語検索</h1>
  <section class="card">
    <input type="search" id="gq" placeholder="用語を入力（例：EDFA、弛度、MTBF）" aria-label="用語を検索" value="${esc(init)}">
    <p class="muted small">用語の意味と、その用語が出てくるレッスン（概要・試験のポイント・例題・関連問題）を探せます。</p>
  </section>
  <div id="gres"></div>`;
  const draw = (q) => {
    const k = q.trim().toLowerCase();
    if (!k) {
      $('#gres').innerHTML = `<section class="card"><h2>用語集（${GLOSSARY_LIST.length}語）</h2>${GLOSSARY_LIST.map(([t, y, d]) => glossItem(t, y, d)).join('')}</section>`;
      return;
    }
    const gl = GLOSSARY_LIST.filter(([t, y, d]) => (t + y).toLowerCase().includes(k))
      .concat(GLOSSARY_LIST.filter(([t, y, d]) => !(t + y).toLowerCase().includes(k) && d.toLowerCase().includes(k)));
    const res = searchLessons(q);
    $('#gres').innerHTML = `
    <section class="card">
      <h2>📘 登場するレッスン（${res.length}件）</h2>
      ${res.length ? res.map((r) => `<div class="hit">
        <a class="hit-title" href="#lesson/${r.l.id}" data-hl="${esc(q.trim())}">${r.l.id} ${esc(r.l.title)}</a>
        <div class="muted small">${r.l.exam}</div>
        <div class="hit-tags">${r.hits.map((h) => `<span class="pill low">${h.label} ${h.n}</span>`).join('')}${r.qhits.length ? `<span class="pill mid">関連問題 ${r.qhits.length}問</span>` : ''}</div>
        <p class="hit-snip">${r.snip}</p>
        <div class="theme-btns" style="margin-left:0">
          <a class="btn sm primary" href="#lesson/${r.l.id}" data-hl="${esc(q.trim())}">レッスンを開く</a>
          ${r.qhits.length ? `<button class="btn sm" data-qs="${r.qhits.join(',')}" data-title="「${esc(q.trim())}」${esc(r.l.title)}">含む問題を解く（${r.qhits.length}）</button>` : ''}
        </div>
      </div>`).join('') : '<p class="muted">レッスンには見つかりませんでした</p>'}
    </section>
    <section class="card">
      <h2>📖 用語の意味（${gl.length}件）</h2>
      ${gl.length ? gl.slice(0, 30).map(([t, y, d]) => glossItem(t, y, d)).join('') : '<p class="muted">用語集にはありません</p>'}
    </section>`;
    view().querySelectorAll('[data-hl]').forEach((a) => a.addEventListener('click', () => { try { sessionStorage.setItem('hl', a.dataset.hl); } catch { /* noop */ } }));
    view().querySelectorAll('[data-qs]').forEach((b) => b.addEventListener('click', () => startList(b.dataset.qs.split(','), b.dataset.title)));
  };
  const input = $('#gq');
  input.addEventListener('input', (e) => {
    draw(e.target.value);
    history.replaceState(null, '', '#glossary' + (e.target.value.trim() ? '/' + encodeURIComponent(e.target.value.trim()) : ''));
  });
  $('#gres').addEventListener('click', (e) => {
    const b = e.target.closest('[data-find]');
    if (b) { input.value = b.dataset.find; input.dispatchEvent(new Event('input')); window.scrollTo(0, 0); }
  });
  draw(init);
}
function glossItem(t, y, d) {
  return `<div class="gitem"><b>${esc(t)}</b>${y ? ` <span class="muted small">${esc(y)}</span>` : ''}<p>${esc(d)}</p>
    <button class="link small" data-find="${esc(t)}">🔍 この用語が出るレッスン</button></div>`;
}
// レッスン内で検索語をハイライトして、最初の箇所までスクロール
function highlightIn(root, q) {
  const k = q.toLowerCase();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement.closest('svg, mark') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  let first = null;
  for (const node of nodes) {
    const text = node.nodeValue; const low = text.toLowerCase();
    if (!low.includes(k)) continue;
    const frag = document.createDocumentFragment();
    let i = 0, j;
    while ((j = low.indexOf(k, i)) !== -1) {
      frag.appendChild(document.createTextNode(text.slice(i, j)));
      const m = document.createElement('mark'); m.className = 'hl'; m.textContent = text.slice(j, j + k.length);
      frag.appendChild(m); first = first || m; i = j + k.length;
    }
    frag.appendChild(document.createTextNode(text.slice(i)));
    node.parentNode.replaceChild(frag, node);
  }
  return first;
}

// ===== 一問一答 =====
let quiz = null;

function catStats(cat, filter = () => true) {
  const qs = QUESTIONS.filter((q) => (cat === 'all' || q.cat === cat) && filter(q));
  const seen = qs.filter((q) => state.records[q.id]);
  const weak = qs.filter((q) => state.records[q.id] && state.records[q.id].last === 0);
  const ok = seen.reduce((s, q) => s + state.records[q.id].c, 0);
  const tot = seen.reduce((s, q) => s + state.records[q.id].c + state.records[q.id].w, 0);
  return { total: qs.length, seen: seen.length, weak: weak.length, rate: tot ? Math.round(ok / tot * 100) : null };
}

function renderQuizMenu() {
  let sel = 'all';
  try { sel = sessionStorage.getItem('quizCat') || 'all'; } catch { /* noop */ }
  const st = catStats(sel);
  const pastN = catStats(sel, (q) => q.past).total;
  view().innerHTML = `<h1 class="page-title">問題演習</h1>
  <section class="card">
    <h2>分野</h2>
    <div class="chips" id="cats">
      <button class="chip ${sel === 'all' ? 'on' : ''}" data-cat="all">すべて</button>
      ${CATEGORIES.map((c) => `<button class="chip ${sel === c.id ? 'on' : ''}" data-cat="${c.id}">${c.name}</button>`).join('')}
    </div>
    <p class="muted small">${st.total}問 ・ 学習済み ${st.seen} ・ 苦手 ${st.weak}${st.rate !== null ? ` ・ 正答率 ${st.rate}%` : ''}</p>
  </section>
  <section class="card">
    <h2>モード</h2>
    <div class="modes">
      <button class="btn primary" id="qReview">🔁 今日の復習<span class="badge">${reviewInfo().due}</span></button>
      <a class="btn" href="#mock">📝 模擬試験（本番形式・150 分）</a>
      <a class="btn" href="#spot">🔎 誤り探し（誤っている語句をタップ）</a>
      <button class="btn" data-mode="random">ランダム 10 問</button>
      <button class="btn" data-mode="past">過去問類題・頻出テーマ（本番形式）<span class="badge info">${pastN}</span></button>
      <button class="btn" data-mode="new">未学習の問題</button>
      <button class="btn" data-mode="weak">苦手（前回間違えた問題）<span class="badge">${st.weak}</span></button>
      <button class="btn" data-mode="all">全問（順番どおり）</button>
    </div>
  </section>`;
  view().querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => { try { sessionStorage.setItem('quizCat', b.dataset.cat); } catch { /* noop */ } renderQuizMenu(); }));
  view().querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => startQuiz(sel, b.dataset.mode)));
  $('#qReview').addEventListener('click', startReview);
}

function startQuiz(cat, mode) {
  try { sessionStorage.setItem('quizCat', cat); } catch { /* noop */ }
  let qs = QUESTIONS.filter((q) => cat === 'all' || q.cat === cat);
  if (mode === 'new') qs = qs.filter((q) => !state.records[q.id]);
  if (mode === 'weak') qs = qs.filter((q) => state.records[q.id] && state.records[q.id].last === 0);
  if (mode === 'past') qs = qs.filter((q) => q.past);
  if (mode !== 'all') qs = shuffle([...qs]);
  if (mode === 'random' || mode === 'past') qs = qs.slice(0, 10);
  if (!qs.length) {
    if (location.hash !== '#quiz') location.hash = '#quiz';
    setTimeout(() => toast(mode === 'weak' ? '苦手な問題はありません 👍' : '該当する問題はありません'), 50);
    return;
  }
  quiz = { cat, mode, list: qs, i: 0, results: [] };
  if (location.hash !== '#quiz') history.replaceState(null, '', '#quiz');
  document.querySelectorAll('.nav a').forEach((a) => a.classList.toggle('active', a.dataset.r === 'quiz'));
  renderQuestion();
}

function renderQuestion() {
  const q = quiz.list[quiz.i];
  // A〜C 判定問題と「〜のうち」形式は選択肢の順番を固定（本番と同じ）
  const order = q.abc ? q.c.map((_, i) => i) : shuffle(q.c.map((_, i) => i));
  const long = q.c.some((c) => c.length > 30);
  view().innerHTML = `
  <div class="qbar"><button class="link" id="quit">← やめる</button><span>${quiz.i + 1} / ${quiz.list.length}</span></div>
  <div class="progress"><div style="width:${(quiz.i) / quiz.list.length * 100}%"></div></div>
  <section class="card question">
    <div class="tag">${catName(q.cat)}</div>${srcBadge(q)}
    <div class="qtext">${q.q}</div>
    <div class="choices ${long ? 'long' : ''}">${order.map((oi, k) => `<button class="choice" data-i="${oi}"><span class="no">${NUMS[k]}</span><span>${q.c[oi]}</span></button>`).join('')}</div>
    <div id="feedback"></div>
  </section>`;
  $('#quit').addEventListener('click', () => {
    const lid = quiz.lesson, theme = quiz.mode === 'theme', back = quiz.back; quiz = null;
    if (back) { location.hash = back; go(); return; }
    if (theme) { location.hash = '#stats'; go(); return; }
    lid ? renderLesson(lid) : renderQuizMenu();
  });
  view().querySelectorAll('.choice').forEach((b) => b.addEventListener('click', () => answer(q, Number(b.dataset.i))));
  linkTerms(view().querySelector('.qtext'));
  window.scrollTo(0, 0);
}

// 図ごとの「この図が役立つ問題」の目印（キャプションの書き出し → 問題文・選択肢・解説に含まれる語）
const FIG_HINTS = [
  ['覚える目盛り', /dB|デシベル|対数/], ['レベル図', /dBm|レベル図|相対レベル|伝送レベル/],
  ['直列は掛け算', /直列|並列|冗長/], ['t = MTBF のとき', /信頼度|e\^|MTBF/],
  ['バスタブ曲線', /バスタブ|故障率曲線|初期故障|偶発故障|摩耗故障|DFR|CFR|IFR/],
  ['信頼度 R = e', /信頼度|e\^|指数分布/], ['FTA', /FTA|フォールトツリー|故障の木|頂上事象|AND ?ゲート|OR ?ゲート/],
  ['TTC JT-L92', /JT-L92|災害管理|応答|回復/], ['パレート図', /パレート/],
  ['管理図', /管理図|管理限界|UCL|LCL|3 ?σ/], ['○は結合点', /アロー|結合点|ダミー|クリティカル|最早|最遅|余裕|工期|PERT/],
  ['左：断面、右：光', /全反射|コア|クラッド|臨界角/],
  ['SI 型・GI 型', /SI ?型|GI ?型|ステップインデックス|グレーデッド|マルチモード|シングルモード|屈折率分布/],
  ['分散でパルス', /分散|パルス/], ['光ファイバの種類と分散', /分散シフト|DSF|NZ-DSF|G\.65\d|ゼロ分散|零分散|分散のゼロ/],
  ['損失は 1.55', /損失|散乱|吸収|OH|1\.55|1\.38/], ['直接変調と外部変調', /変調|チャーピング|EA|LN|マッハツェンダ/],
  ['EDFA', /EDFA|EDF|エルビウム|励起|光増幅|アイソレータ/], ['WDM', /WDM|波長多重|合波|分波|AWG|誘電体多層膜/],
  ['GE-PON', /PON|OLT|ONU|スプリッタ|上り|下り/], ['左：テープ心線', /テープ心線|間欠|スロット|テンションメンバ/],
  ['光ドロップ', /ドロップ|ノッチ|支持線/], ['接続損失の主な要因', /軸ずれ|角度ずれ|端面|間隔|フレネル|接続損失/],
  ['研磨の違い', /研磨|PC|反射減衰|APC|斜め/], ['OTDR', /OTDR|後方散乱|デッドゾーン|ゴースト|破断/],
  ['一様線路', /一次定数|分布定数|一様線路|コンダクタンス|インダクタンス|静電容量|漏えい/],
  ['インピーダンスの境目', /反射|インピーダンス|整合|Γ/], ['近端漏話', /漏話/],
  ['地絡電流', /電磁誘導|縦電圧|地絡|SPD|誘導/], ['弛度', /弛度|たるみ|径間|支線/],
  ['過去問の計算でよく出る3パターン', /張力|引き入れ|引入れ|摩擦係数|μ/], ['電食', /電食|排流|迷走電流|腐食|防食/],
  ['中継光海底', /給電|中継器|陸揚/], ['水深による外装', /外装|DA|SA|LW|埋設|水深|プラウ/],
  ['管路・マンホール', /管路|マンホール|とう道|シールド|開削/], ['土の粒', /礫|シルト|粘土|粒径/],
  ['標準貫入試験', /標準貫入|N ?値|SPT|63\.5/], ['液状化', /液状化|間隙水圧|有効応力/],
  ['契約関係', /請負|元請|下請|監督員|現場代理人|主任技術者|監理技術者|施工体制台帳/],
  ['ハインリッヒ', /ハインリッヒ|29|ヒヤリ/], ['どちらの鍵', /鍵|署名|暗号/], ['ファイアウォールと DMZ', /DMZ|ファイアウォール|FW/],
];

// 問題に合う図だけを、その問題を扱うレッスンから取り出す（解説の下に表示）。合う図がなければ何も出さない
function figsFor(q) {
  const qid = q.id;
  let l = LESSONS.find((x) => x.qids.includes(qid));
  if (!l) { const lid = Object.keys(LESSON_TOPICS).find((k) => LESSON_TOPICS[k].some((t) => t.includes(qid))); l = lid && LESSONS.find((x) => x.id === lid); }
  if (!l) return '';
  const text = [q.q, (q.c || [])[q.a], q.e].join(' ').replace(/<[^>]+>/g, ' ');
  const figs = (l.body.match(/<figure class="fig">[\s\S]*?<\/figure>/g) || []).filter((f) => {
    const cap = (f.match(/<figcaption>([\s\S]*?)<\/figcaption>/) || [])[1] || '';
    const h = FIG_HINTS.find(([k]) => cap.startsWith(k));
    return h && h[1].test(text);
  });
  if (!figs.length) return '';
  return `<details class="figbox" open><summary>📈 図で確認（${l.title}）</summary>${figs.join('')}<a class="link small" href="#lesson/${l.id}">レッスンを読む →</a></details>`;
}

function answer(q, i) {
  const ok = i === q.a;
  if (q.gen) {
    state.calc.total++; if (ok) state.calc.ok++;
  } else {
    const r = state.records[q.id] || { c: 0, w: 0, last: null };
    ok ? r.c++ : r.w++;
    r.last = ok ? 1 : 0;
    state.records[q.id] = r;
    recordReview(q.id, ok);
  }
  logAnswer(ok);
  save();
  quiz.results.push({ id: q.id, ok, q });
  view().querySelectorAll('.choice').forEach((b) => {
    b.disabled = true;
    const bi = Number(b.dataset.i);
    if (bi === q.a) b.classList.add('correct');
    else if (bi === i) b.classList.add('wrong');
  });
  const last = quiz.i === quiz.list.length - 1;
  $('#feedback').innerHTML = `
    <div class="result ${ok ? 'ok' : 'ng'}">${ok ? '⭕ 正解' : '❌ 不正解'}</div>
    <div class="explain">${q.e}${srcNote(q)}</div>
    ${figsFor(q)}
    <button class="btn primary wide" id="next">${last ? '結果を見る' : '次の問題 →'}</button>`;
  linkTerms($('#feedback .explain'));
  $('#next').addEventListener('click', () => { quiz.i++; last ? renderQuizResult() : renderQuestion(); });
  $('#feedback').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function renderQuizResult() {
  const ok = quiz.results.filter((r) => r.ok).length;
  const n = quiz.results.length;
  const wrong = quiz.results.filter((r) => !r.ok).map((r) => r.q || qById(r.id));
  const { cat, mode, lesson } = quiz;
  let nl = null;
  if (lesson) {
    state.lessons[lesson] = { ok, n, t: today() };
    save();
    const idx = LESSONS.findIndex((l) => l.id === lesson);
    nl = LESSONS[idx + 1];
  }
  view().innerHTML = `
  <section class="card center">
    <div class="muted small">${lesson ? LESSONS.find((l) => l.id === lesson).title : quiz.title || (cat === 'all' ? 'すべての分野' : catName(cat))}</div>
    <div class="score">${ok} / ${n}</div>
    <div class="muted">正答率 ${Math.round(ok / n * 100)}%（合格ライン 60%）</div>
    <div class="btns center">
      ${nl ? `<a class="btn primary" href="#lesson/${nl.id}">次のレッスンへ →</a>` : ''}
      ${wrong.length ? `<button class="btn ${nl ? '' : 'primary'}" id="retryWrong">間違えた問題をもう一度</button>` : ''}
      ${lesson ? `<a class="btn" href="#lesson/${lesson}">解説を読み直す</a>` : '<button class="btn" id="again">同じ条件でもう一度</button>'}
      <a class="btn" href="${lesson ? '#lessons' : '#quiz'}" id="menu">${lesson ? 'レッスン一覧' : 'メニューへ'}</a>
    </div>
  </section>
  ${wrong.length ? `<section class="card"><h2>間違えた問題</h2>${wrong.map((q) => `<div class="review"><div>${q.q}</div><p class="ans">正解：${q.c[q.a]}</p>${srcNote(q)}<p class="muted small">${q.e}</p></div>`).join('')}</section>` : ''}`;
  const back = quiz.back;
  $('#again')?.addEventListener('click', () => (mode === 'review' ? startReview() : mode === 'theme' ? startList(quiz.list.map((q) => q.id), quiz.title, back) : startQuiz(cat, mode)));
  if (mode === 'theme') $('#menu').setAttribute('href', back || '#stats');
  if (mode === 'review') $('#menu').setAttribute('href', '#home');
  $('#menu').addEventListener('click', () => { quiz = null; });
  if (wrong.length) $('#retryWrong').addEventListener('click', () => { quiz = { cat, mode, lesson: null, list: shuffle([...wrong]), i: 0, results: [] }; renderQuestion(); });
  view().querySelectorAll('.review').forEach(linkTerms);
}

// ===== 計算ドリル =====
let calcSel = 'random';
function renderCalcMenu(arg) {
  if (arg && CALC_TYPES.some((t) => t.id === arg)) calcSel = arg;
  view().innerHTML = `<h1 class="page-title">計算ドリル</h1>
  <section class="card">
    <p class="muted small">数値は毎回変わります。式を書いて解いてから選んでください。正答 ${state.calc.ok} / ${state.calc.total}</p>
    <div class="chips" id="ctypes">
      <button class="chip ${calcSel === 'random' ? 'on' : ''}" data-t="random">ランダム</button>
      ${CALC_TYPES.map((t) => `<button class="chip ${calcSel === t.id ? 'on' : ''}" data-t="${t.id}">${t.name}${t.past ? ' ★' : ''}</button>`).join('')}
    </div>
    <p class="muted small">★ は過去問で繰り返し出題されている形式</p>
  </section>
  <div id="calcArea"></div>`;
  view().querySelectorAll('[data-t]').forEach((b) => b.addEventListener('click', () => {
    calcSel = b.dataset.t;
    view().querySelectorAll('[data-t]').forEach((x) => x.classList.toggle('on', x === b));
    newCalc();
  }));
  newCalc();
}

function newCalc() {
  const type = calcSel === 'random' ? pick(CALC_TYPES) : CALC_TYPES.find((t) => t.id === calcSel);
  newCalc.recent = newCalc.recent || [];
  const p = genUnique(type, newCalc.recent);
  newCalc.recent = [p.q, ...newCalc.recent].slice(0, 5);
  $('#calcArea').innerHTML = `<section class="card question">
    <div class="tag">${type.name}</div>
    <div class="qtext">${p.q}</div>
    <div class="choices">${p.choices.map((c, i) => `<button class="choice" data-i="${i}"><span class="no">${NUMS[i]}</span><span>${esc(c)}</span></button>`).join('')}</div>
    <div id="cfeed"></div>
  </section>`;
  linkTerms($('#calcArea .qtext'));
  $('#calcArea').querySelectorAll('.choice').forEach((b) => b.addEventListener('click', () => {
    const i = Number(b.dataset.i);
    const ok = i === p.answer;
    state.calc.total++; if (ok) state.calc.ok++;
    logAnswer(ok); save();
    $('#calcArea').querySelectorAll('.choice').forEach((x) => {
      x.disabled = true;
      const xi = Number(x.dataset.i);
      if (xi === p.answer) x.classList.add('correct'); else if (xi === i) x.classList.add('wrong');
    });
    $('#cfeed').innerHTML = `<div class="result ${ok ? 'ok' : 'ng'}">${ok ? '⭕ 正解' : '❌ 不正解'}</div>
      <div class="explain"><div class="muted small">解き方</div>${p.steps}</div>
      <button class="btn primary wide" id="cnext">次の問題 →</button>`;
    $('#cnext').addEventListener('click', () => { newCalc(); $('#calcArea').scrollIntoView({ block: 'start' }); });
    $('#cfeed').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }));
}

// ===== 大問別の到達度 =====
// テーマの習得度：そのテーマの問題のうち「前回正解」の割合
function themeMastery(t) {
  const ok = t.qids.filter((id) => state.records[id] && state.records[id].last === 1).length;
  const tried = t.qids.filter((id) => state.records[id]).length;
  return { ok, tried, n: t.qids.length, m: t.qids.length ? ok / t.qids.length : 0 };
}
// 大問のカバー率：出題頻度で重み付けした習得度
function partCoverage(p) {
  const total = p.themes.reduce((s, t) => s + t.freq, 0);
  return p.themes.reduce((s, t) => s + t.freq * themeMastery(t).m, 0) / total;
}
// 頻出テーマ（★）だけで過去の出題の何割を占めるか
function frequentShare(p) {
  const total = p.themes.reduce((s, t) => s + t.freq, 0);
  return p.themes.filter((t) => t.freq >= FREQUENT).reduce((s, t) => s + t.freq, 0) / total;
}
function partStatus(cov) {
  if (cov >= 0.8) return { cls: 'ok', label: '仕上がり' };
  if (cov >= 0.6) return { cls: 'mid', label: '合格ライン付近' };
  if (cov > 0) return { cls: 'low', label: '学習中' };
  return { cls: 'none', label: '未着手' };
}
const estScore = () => EXAM_PARTS.reduce((s, p) => s + p.points * partCoverage(p), 0);

function openPart() { try { return sessionStorage.getItem('openPart'); } catch { return null; } }

function partsSummaryCard() {
  const est = Math.round(estScore());
  return `<section class="card">
    <h2>大問別の到達度</h2>
    <div class="parts-mini">${EXAM_PARTS.map((p) => {
      const c = partCoverage(p);
      return `<a href="#stats" class="pm"><span class="pm-no">問${p.no}</span><span class="meter"><span class="${partStatus(c).cls}" style="width:${Math.round(c * 100)}%"></span></span><span class="pm-v">${Math.round(c * 100)}%</span></a>`;
    }).join('')}</div>
    <p class="small">推定 <b>${est}</b> / 150 点（合格 90 点）<span class="muted">　※このアプリの問題の正答状況からの目安</span></p>
    <a class="btn" href="#stats">テーマ別に見る</a>
  </section>`;
}

function partsDetail() {
  const est = Math.round(estScore());
  return `<section class="card">
    <h2>大問別の到達度</h2>
    <p class="small">各大問のテーマと、直近 ${EXAM_ROUNDS} 回（令和3年度〜令和8年度第1回）で出題された回数です。<b>★ のテーマ（${EXAM_ROUNDS} 回中 ${FREQUENT} 回以上）をすべて「クリア」</b>（そのテーマの問題を 8 割以上正解）すれば、その大問の過去出題の大部分をカバーできます。</p>
    <div class="est"><span>推定</span><b>${est}</b><span>/ 150 点</span><span class="muted small">合格 90 点</span></div>
    <p class="muted small">推定点 ＝ 各大問の配点 × カバー率（出題回数で重み付けした正答状況）。アプリの問題での目安で、本番の点数を保証するものではありません。</p>
  </section>
  ${EXAM_PARTS.map((p) => {
    const c = partCoverage(p);
    const st = partStatus(c);
    const freqThemes = p.themes.filter((t) => t.freq >= FREQUENT);
    const cleared = freqThemes.filter((t) => themeMastery(t).m >= 0.8).length;
    return `<details class="card part" ${openPart() == p.no ? 'open' : ''} data-part="${p.no}">
      <summary>
        <div class="part-head"><b>問${p.no} ${p.title}</b><span class="muted small">${p.points}点</span></div>
        <div class="part-bar"><span class="meter big"><span class="${st.cls}" style="width:${Math.round(c * 100)}%"></span></span><span class="pill ${st.cls}">${st.label} ${Math.round(c * 100)}%</span></div>
        <div class="muted small">★ 頻出テーマ ${cleared}/${freqThemes.length} クリア ・ ★だけで過去出題の約 ${Math.round(frequentShare(p) * 100)}%</div>
      </summary>
      <div class="goal">🎯 <b>目標</b>：★ の ${freqThemes.length} テーマをクリア${freqThemes.length < p.themes.length ? '。余裕があれば残りのテーマも' : ''}</div>
      ${p.themes.map((t, ti) => {
        const m = themeMastery(t);
        const done = m.m >= 0.8;
        return `<div class="theme ${done ? 'done' : ''}">
          <div class="theme-head"><span class="star">${t.freq >= FREQUENT ? '★' : '　'}</span><span class="tn">${t.name}</span>${done ? '<span class="pill ok">クリア</span>' : ''}</div>
          <div class="theme-meta"><span class="freq" title="出題回数"><span class="dots">${'●'.repeat(t.freq)}${'○'.repeat(EXAM_ROUNDS - t.freq)}</span> ${EXAM_ROUNDS}回中${t.freq}回</span></div>
          <div class="theme-prog"><span class="meter"><span class="${done ? 'ok' : m.m > 0 ? 'mid' : 'none'}" style="width:${Math.round(m.m * 100)}%"></span></span><span class="muted small">${m.ok}/${m.n}問 正解</span></div>
          <div class="theme-btns">
            <button class="btn sm primary" data-theme="${p.no}-${ti}">解く</button>
            ${t.lessons.map((id) => `<a class="btn sm" href="#lesson/${id}">${id}</a>`).join('')}
            ${t.calc ? `<button class="btn sm" data-calc="${t.calc[0]}">計算ドリル</button>` : ''}
          </div>
          ${t.qids.length <= 2 ? '<div class="muted small thin">※アプリの問題が少ないテーマです。過去問でも確認してください</div>' : ''}
        </div>`;
      }).join('')}
    </details>`;
  }).join('')}`;
}

function bindParts() {
  view().querySelectorAll('[data-theme]').forEach((b) => b.addEventListener('click', () => {
    const [pn, ti] = b.dataset.theme.split('-').map(Number);
    const p = EXAM_PARTS.find((x) => x.no === pn);
    try { sessionStorage.setItem('openPart', pn); } catch { /* noop */ }
    startList(p.themes[ti].qids, `問${pn} ${p.themes[ti].name}`);
  }));
  view().querySelectorAll('[data-calc]').forEach((b) => b.addEventListener('click', () => { calcSel = b.dataset.calc; location.hash = '#calc'; }));
  view().querySelectorAll('details.part').forEach((d) => d.addEventListener('toggle', () => {
    try { if (d.open) sessionStorage.setItem('openPart', d.dataset.part); } catch { /* noop */ }
  }));
}

function startList(ids, title, back) {
  const list = shuffle(ids.map(qById).filter(Boolean));
  quiz = { cat: 'all', mode: 'theme', title, back, list, i: 0, results: [] };
  if (location.hash !== '#quiz') history.replaceState(null, '', '#quiz');
  document.querySelectorAll('.nav a').forEach((a) => a.classList.toggle('active', a.dataset.r === 'stats'));
  renderQuestion();
}

// ===== 記録 =====
function renderStats() {
  const days = [];
  for (let k = 13; k >= 0; k--) {
    const d = new Date(); d.setDate(d.getDate() - k);
    days.push({ d, n: (state.log[dateKey(d)] || {}).n || 0 });
  }
  const max = Math.max(5, ...days.map((x) => x.n));
  let streak = 0;
  for (let k = days.length - 1; k >= 0; k--) { if (days[k].n > 0) streak++; else if (k !== days.length - 1) break; }

  view().innerHTML = `<h1 class="page-title">到達度と記録</h1>
  ${partsDetail()}
  <section class="card">
    <h2>直近14日の解答数</h2>
    <p class="muted small">連続学習 ${streak} 日</p>
    <div class="bars">${days.map((x) => `<div class="bar"><div class="fill" style="height:${x.n / max * 100}%"></div><span class="v">${x.n || ''}</span><span class="l">${x.d.getDate()}</span></div>`).join('')}</div>
  </section>
  <section class="card">
    <h2>分野別の状況</h2>
    ${CATEGORIES.map((c) => {
      const s = catStats(c.id);
      return `<div class="stat-row">
        <div class="stat-head"><span>${c.name}</span><span class="muted small">${s.rate === null ? '未学習' : `正答率 ${s.rate}%`}</span></div>
        <div class="meter"><div style="width:${s.total ? s.seen / s.total * 100 : 0}%"></div></div>
        <div class="muted small">学習済み ${s.seen}/${s.total}・苦手 ${s.weak}</div>
      </div>`;
    }).join('')}
    <p class="muted small">計算ドリル：${state.calc.ok} / ${state.calc.total} 正解</p>
  </section>
  ${weakCardHtml()}
  ${backupCardHtml()}
  ${settingsCardHtml()}`;
  bindParts();
  bindWeak();
  bindBackup(renderStats);
  bindSettings(renderStats);
}

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.tm); toast.tm = setTimeout(() => t.classList.remove('show'), 2000);
}

// 今と同じページへのリンク（下のタブ、問題演習中の「解説を読み直す」など）を押したときも再描画する
// （アドレスが変わらないと hashchange が起きず、何も起きないため）
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.defaultPrevented) return;
  if (location.hash === a.getAttribute('href')) { e.preventDefault(); quiz = null; go(); }
});

go();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  // 新しいバージョンが入ったら一度だけ自動で再読み込み
  let reloaded = false;
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !reloaded) { reloaded = true; location.reload(); }
  });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => r.update()).catch(() => {});
}
