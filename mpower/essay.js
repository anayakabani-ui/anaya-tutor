/* mPower essay coach (29 Dec 2026). Author: Salman Kabani.
   ESSAY.start(o) runs the teaching in essay-data.js (window.ESSAYDATA). Plain JavaScript, nothing loaded from anywhere.
   Only text from essay-data.js goes into the page as html. Anything typed, pasted, or sent by the coach or the game goes in as text. */
(() => {
'use strict';
const CSS = `
.ess-root{--p:#6E2585;--pd:#571a6b;--pl:#BDABCC;--y:#FFCB05;--ink:#2a2238;--soft:#f3edf7;--cream:#FBF7F1;--h:600px;position:relative;box-sizing:border-box;width:100%;height:100%;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;background:var(--cream);color:var(--ink);font:500 16px/1.45 Flex,"Segoe UI",system-ui,sans-serif;text-align:left}
.ess-root *{box-sizing:border-box}
.ess-root h2,.ess-root h3,.ess-root p{margin:0}
.ess-root button{font:inherit;color:var(--ink);border:0;margin:0;cursor:pointer;min-height:44px;min-width:44px;padding:8px 14px;border-radius:14px;background:#fff;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.ess-root button:disabled{opacity:.45;cursor:default}
.ess-root :focus{outline:none}
.ess-root [tabindex="-1"]:focus-visible{outline:none}
.ess-root :focus-visible{outline:3px solid var(--ink);outline-offset:2px}
.ess-root textarea,.ess-root input[type=text],.ess-root input[type=search]{font:inherit;font-size:16px;color:var(--ink);width:100%;border:2px solid #e4dcea;border-radius:14px;padding:10px 12px;background:#fff;min-height:44px}
.ess-root textarea{resize:vertical;line-height:1.5}
.ess-root textarea:focus,.ess-root input:focus{border-color:var(--p)}
.ess-top{position:sticky;top:0;z-index:5;padding:8px 10px 10px;pointer-events:none;background:linear-gradient(var(--cream) 75%,rgba(251,247,241,0))}
.ess-row1{display:flex;align-items:center;gap:8px}
.ess-top button,.ess-top .ess-pill{pointer-events:auto}
.ess-pill{background:#fff;border-radius:999px;padding:8px 16px;font-weight:700;box-shadow:0 2px 6px rgba(42,34,56,.08)}
.ess-root .ess-back{flex:none;white-space:nowrap;border-radius:999px;font-weight:700;box-shadow:0 2px 6px rgba(42,34,56,.08)}
.ess-ttl{min-width:0;flex:0 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ess-bar{height:6px;margin:8px 4px 0;border-radius:3px;background:#e9e1ef;overflow:hidden}
.ess-bar i{display:block;height:100%;width:0;background:var(--p);transition:width .3s}
.ess-main{max-width:760px;margin:0 auto;padding:4px 14px 48px}
.ess-wide .ess-main.ess-big{max-width:1080px}
.ess-card{background:#fff;border-radius:18px;padding:16px;margin:10px 0;overflow-wrap:anywhere}
.ess-card>*+*{margin-top:10px}
.ess-soft{background:var(--soft)}
.ess-h{font-size:20px;line-height:1.25;font-weight:800}
.ess-sub{font-size:14px;color:#5d5368}
.ess-s{font-size:17px}
.ess-q{font-size:17px;font-weight:700}
.ess-rowb{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.ess-root .ess-go{background:var(--p);color:#fff;font-weight:700}
.ess-root .ess-yel{background:var(--y);font-weight:700}
.ess-root .ess-ghost{background:var(--soft)}
.ess-root .ess-link{background:none;text-decoration:underline;padding:8px 6px}
.ess-root .ess-opt{display:block;width:100%;text-align:left;margin:8px 0 0;border:2px solid #e4dcea;background:#fff;font-weight:600}
.ess-root .ess-opt.ess-right{border-color:var(--p);background:var(--soft)}
.ess-root .ess-opt.ess-tried{opacity:.55}
.ess-reply{padding:10px 14px;border-radius:14px;background:var(--soft)}
.ess-reply.ess-no{background:#fff4cc}
.ess-poem{background:#fff;border-radius:18px;padding:14px 16px;white-space:pre-wrap;overflow-wrap:anywhere;font-size:16px;line-height:1.55}
.ess-poem b{display:block;font-size:17px;white-space:normal}
.ess-poem small{display:block;color:#5d5368;margin-bottom:6px;white-space:normal}
.ess-two{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start}
.ess-two>*{flex:1 1 260px;min-width:0}
.ess-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px}
.ess-grid>.ess-card{margin:0}
.ess-rt ul{margin:6px 0 0;padding-left:18px}
.ess-rt .ess-not{color:#6d1f1f;background:#fff4cc;border-radius:10px;padding:6px 10px}
.ess-chain{display:flex;flex-direction:column-reverse;gap:8px}
.ess-root .ess-rung{display:block;width:100%;text-align:left;border:2px solid #e4dcea;background:#f6f3f8;color:#8a8096}
.ess-root .ess-rung.ess-lit{background:var(--y);color:var(--ink);border-color:var(--y);font-weight:700}
.ess-root .ess-rung.ess-open{background:#fff;color:var(--ink);border-color:var(--pl)}
.ess-rung span{display:block;font-weight:500;margin-top:4px}
.ess-sort{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.ess-box{border:2px dashed var(--pl);border-radius:16px;padding:8px;min-height:90px}
.ess-box.ess-over{background:var(--soft)}
.ess-root .ess-boxh{width:100%;background:var(--soft);font-weight:800}
.ess-placed{padding:8px 10px;margin-top:8px;border-radius:12px;background:#fff;border:2px solid var(--pl);font-size:15px}
.ess-placed i{display:block;font-style:normal;color:#5d5368;font-size:14px;margin-top:4px}
.ess-root .ess-chip{border:2px solid #e4dcea;background:#fff;font-weight:600;text-align:left}
.ess-root .ess-chip[aria-pressed=true]{border-color:var(--p);background:var(--p);color:#fff}
.ess-shake{animation:ess-shake .35s}
@keyframes ess-shake{20%{transform:translateX(-8px)}60%{transform:translateX(8px)}}
.ess-tap{white-space:normal;line-height:44px}
.ess-root .ess-word{min-width:0;padding:0 4px;margin:0 1px;background:none;border-radius:8px;font-weight:600}
.ess-root .ess-word.ess-key{background:var(--y)}
.ess-root .ess-word.ess-meh{background:#eee8f1}
.ess-para{padding:12px;border-radius:14px;background:var(--cream);line-height:1.7}
.ess-c0{background:#eadcf2}.ess-c1{background:#fff0b3}.ess-c2{background:#d9efe2}.ess-c3{background:#dce8f7}.ess-c4{background:#f8dde5}
.ess-para span{border-radius:6px;padding:1px 3px;box-decoration-break:clone;-webkit-box-decoration-break:clone}
.ess-para span small{font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;margin-right:4px;color:#4b3f58}
.ess-legend{display:flex;flex-wrap:wrap;gap:6px;font-size:13px}
.ess-legend span{border-radius:999px;padding:2px 10px}
.ess-things{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.ess-root .ess-thing{display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px;border-radius:18px;background:#fff;text-align:center;font-weight:700}
.ess-thing img{width:96px;height:96px;object-fit:contain}
.ess-thing small{font-weight:600;color:#5d5368}
.ess-ol{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.ess-ol li{display:flex;gap:10px;align-items:flex-start;padding:10px;border-radius:14px;background:var(--soft);min-height:48px}
.ess-ol li b{flex:none;width:28px;height:28px;border-radius:50%;background:var(--p);color:#fff;display:grid;place-items:center;font-size:14px}
.ess-ol li.ess-empty{background:none;border:2px dashed var(--pl)}
.ess-ol li i{display:block;font-style:normal;color:#5d5368;font-size:14px}
.ess-pool{display:flex;flex-wrap:wrap;gap:8px}
.ess-mabel{width:40px;height:40px;border-radius:50%;object-fit:cover;flex:none;background:var(--soft)}
.ess-coach{display:flex;gap:10px;align-items:flex-start}
.ess-coach>div{flex:1;min-width:0}
.ess-desk.ess-hasp{display:block}
.ess-side{position:sticky;top:64px;z-index:3;max-height:calc(var(--h) * .32);overflow-y:auto;border-radius:18px;box-shadow:0 4px 14px rgba(42,34,56,.12);margin:6px 0}
.ess-side.ess-hide{max-height:none;box-shadow:none}
.ess-side.ess-hide .ess-poems{display:none}
.ess-sidebar{display:flex;justify-content:space-between;align-items:center;background:#fff;padding:4px 8px 0 14px;position:sticky;top:0;font-weight:700}
.ess-poems .ess-poem{border-radius:0}
.ess-wide .ess-desk.ess-hasp{display:grid;grid-template-columns:minmax(0,1fr) minmax(260px,36%);gap:16px;align-items:start}
.ess-wide .ess-desk.ess-hasp .ess-side{order:2;top:64px;max-height:calc(var(--h) - 76px)}
.ess-short .ess-side{max-height:calc(var(--h) * .3)}
.ess-move{border-left:6px solid var(--pl);padding-left:12px}
.ess-move.ess-c0b{border-color:#c9a8dc}.ess-move.ess-c1b{border-color:#f0cf3c}.ess-move.ess-c2b{border-color:#8ccaa5}.ess-move.ess-c3b{border-color:#8fb3e2}.ess-move.ess-c4b{border-color:#e69ab0}
.ess-move label{display:block;font-weight:700}
.ess-tip{font-size:14px;color:#5d5368;background:var(--cream);border-radius:10px;padding:6px 10px}
.ess-big-in{min-height:220px}
.ess-check{display:flex;gap:10px;align-items:center;min-height:44px}
.ess-check input{width:24px;height:24px;flex:none;accent-color:#6E2585}
.ess-dots{display:inline-flex;gap:4px;vertical-align:middle}
.ess-dots i{width:12px;height:12px;border-radius:50%;background:#e4dcea}
.ess-dots i.ess-on{background:var(--p)}
.ess-score{max-width:480px;display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:6px 14px;align-items:center}
.ess-score>span{font-size:13px;color:#5d5368}
.ess-root .ess-dotb{min-width:44px;padding:4px;background:var(--soft)}
.ess-root .ess-dotb[aria-pressed=true]{background:var(--p)}
.ess-root .ess-dotb[aria-pressed=true] i{background:#fff}
.ess-clock{font-weight:800;font-variant-numeric:tabular-nums;font-size:20px}
.ess-note{font-size:14px;background:#fff4cc;border-radius:10px;padding:4px 10px;display:inline-block}
.ess-quick li{margin:4px 0}
.ess-tabs{display:flex;flex-wrap:wrap;gap:6px;padding:4px 0 6px}
.ess-root .ess-tab{flex:none;border-radius:999px;background:#fff;font-weight:700}
.ess-root .ess-tab[aria-selected=true]{background:var(--p);color:#fff}
.ess-root details{background:#fff;border-radius:16px;margin:8px 0;overflow-wrap:anywhere}
.ess-root summary{cursor:pointer;padding:12px 16px;font-weight:700;min-height:44px;list-style-position:inside}
.ess-root details>div{padding:0 16px 14px}
.ess-root details>div>*+*{margin-top:8px}
.ess-pre{white-space:pre-wrap}
.ess-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.ess-short .ess-top{padding:4px 8px 6px}
.ess-short .ess-pill{padding:4px 12px;font-size:16px}
.ess-short .ess-bar{margin-top:4px}
@media (prefers-reduced-motion:reduce){.ess-root *,.ess-root *:before,.ess-root *:after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
`;
const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const str = (v) => (v == null ? '' : String(v));
const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = str(text); return e; };
const raw = (tag, cls, html) => { const e = h(tag, cls); e.innerHTML = str(html); return e; }; // essay-data.js only
const btn = (cls, text, fn) => { const b = h('button', cls, text); b.type = 'button'; if (fn) b.onclick = fn; return b; };
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const dots = (n, label) => { const s = h('span', 'ess-dots'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', `${label}: ${n} of 2`); for (let i = 0; i < 2; i++) s.append(h('i', i < n ? 'ess-on' : '')); return s; };
const STEP = ['', 'Together', 'Nudges', 'Checklist', 'On your own', 'Exam'];
const UP = {
  2: 'Two good ones in a row. The starters and tips go away now, because you\'re not leaning on them any more. If you get stuck, the tip is behind "I\'m stuck".',
  3: 'Two good ones with only the questions. Now it\'s one big box and a checklist, because you know the moves well enough to check them yourself.',
  4: 'Two good ones off the checklist. Now it\'s a blank page, and you score yourself before the coach does.',
  5: 'Two good ones on your own. Time for the real thing: a whole answer against the clock, and no help until the end.' };
const DONE = 'Three good ones in exam mode. This essay is yours now, so the coach goes quiet and the desk is just a page and a clock. You can still ask the coach if you want.';
const OFF = 'Your laptop isn\'t answering. I\'ve kept this and I\'ll send it when it\'s back.';
const STOP = new Set('the and that this with from they their them then than have what when which were will your about into there just also only does make makes made because shows show it\'s isn\'t'.split(' '));
let css = null, users = 0;

function start(o) {
  o = isObj(o) ? o : {};
  const DATA = window.ESSAYDATA;
  if (!DATA) throw new Error('essay-data.js has not loaded');
  const { ROUTES, SLIPS, LESSON, POEM, MOMENT, OMAMQ, THING, ORDER, BENCH } = DATA, RIDS = ['omam', 'unseen', 'compare'];
  const st = isObj(o.state) ? o.state : {};
  const now = () => { try { const t = +o.now(); return isFinite(t) ? t : Date.now(); } catch (e) { return Date.now(); } };
  const save = () => { dirty = false; try { if (o.save) o.save(); } catch (e) { /* the game's problem */ } };
  const gems = (n, why) => { try { if (o.gems) o.gems(n, why); } catch (e) { /* ignore */ } };
  const img = (n) => { try { return str(o.img ? o.img(n) : ''); } catch (e) { return ''; } };
  const coach = isObj(o.coach) ? o.coach : {};
  const coachOn = () => { try { return !!(coach.on && coach.on()); } catch (e) { return false; } };
  const day = () => new Date(now()).toDateString();
  const uid = () => `e${now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
  const pairs = () => (Array.isArray(o.pairs) ? o.pairs : []).filter((p) => isObj(p) && p.id != null && isObj(p.a) && isObj(p.b));
  let dirty = false, cur = null, stopped = false;
  const offs = [], timers = [];
  const on = (t, ev, fn, opt, list) => { t.addEventListener(ev, fn, opt); (list || offs).push(() => t.removeEventListener(ev, fn, opt)); };

  // ---------- the saved state, made safe. A broken part gets a fresh one; the rest stays ----------
  (function fix() {
    const O = (k) => { if (!isObj(st[k])) st[k] = {}; return st[k]; }, A = (k) => { if (!Array.isArray(st[k])) st[k] = []; return st[k]; };
    ['lessons', 'table', 'order', 'lvl', 'run', 'done', 'drafts', 'slips', 'bench', 'got'].forEach(O); ['plans', 'writing', 'queue'].forEach(A);
    RIDS.forEach((r) => { const v = Math.floor(+st.lvl[r]); st.lvl[r] = v >= 1 && v <= 5 ? v : 1; if (!isObj(st.run[r])) st.run[r] = {}; ['good', 'weak', 'exam'].forEach((k) => { st.run[r][k] = Math.max(0, Math.floor(+st.run[r][k]) || 0); }); });
    st.plans = st.plans.filter((p) => isObj(p) && typeof p.id === 'string' && Array.isArray(p.picks) && Array.isArray(p.ideas));
    st.writing = st.writing.filter((w) => isObj(w) && typeof w.id === 'string' && ROUTES[w.route] && isObj(w.msg) && typeof w.msg.text === 'string');
    const ids = new Set(st.writing.map((w) => w.id)); st.queue = st.queue.filter((q, i, a) => typeof q === 'string' && ids.has(q) && a.indexOf(q) === i);
    Object.keys(st.drafts).forEach((r) => { const d = st.drafts[r]; if (!ROUTES[r] || !isObj(d) || typeof d.key !== 'string' || typeof d.q !== 'string') { delete st.drafts[r]; return; } if (!Array.isArray(d.parts)) d.parts = []; d.parts = ROUTES[r].moves.map((_, i) => str(d.parts[i])); d.text = str(d.text); if (!Array.isArray(d.ticks)) d.ticks = []; if (!isObj(d.self)) d.self = {}; if (d.clock != null && !isObj(d.clock)) d.clock = null; });
    Object.keys(st.slips).forEach((k) => { const s = st.slips[k]; if (!isObj(s) || !SLIPS[k.split(':')[1]]) delete st.slips[k]; else ['n', 'clean', 'all'].forEach((q) => { s[q] = Math.max(0, +s[q] || 0); }); });
    if (st.wait != null && (!isObj(st.wait) || !ids.has(st.wait.id))) st.wait = null;
    if (st.offer != null && !ROUTES[st.offer]) st.offer = null;
    if (st.msg != null && (!isObj(st.msg) || !ROUTES[st.msg.r])) st.msg = null;
  })();
  const byId = (id) => st.writing.find((w) => w.id === id);
  const once = (k, n, why) => { if (!st.got[k]) { st.got[k] = 1; gems(n, why); } };

  if (!css) { css = h('style', '', CSS); css.id = 'ess-css'; document.head.append(css); } users++;

  // ---------- one screen at a time ----------
  function close() {
    if (!cur) return; if (dirty) save();
    cur.offs.forEach((f) => f()); if (cur.ro) cur.ro.disconnect(); cur.root.remove(); cur = null;
  }
  function screen(el, back, title, big) {
    close(); if (!el || !el.append) throw new Error('ESSAY needs an element');
    const root = h('div', 'ess-root'), top = h('div', 'ess-top'), row = h('div', 'ess-row1'), main = h('div', big ? 'ess-main ess-big' : 'ess-main');
    const S = { el, root, top, row, main, offs: [], back: typeof back === 'function' ? back : () => {} };
    const b = btn('ess-back', '\u2190 Back', () => { const f = S.back; close(); f(); }); b.setAttribute('aria-label', 'Back');
    const t = h('h2', 'ess-pill ess-ttl', title); row.append(b, t); top.append(row); root.append(top, main);
    root.setAttribute('role', 'region'); root.setAttribute('aria-label', title);
    cur = S; el.append(root);
    ['keydown', 'keyup', 'keypress'].forEach((k) => on(el, k, (e) => e.stopPropagation(), false, S.offs)); // typing never reaches the game
    const fit = () => { root.classList.toggle('ess-wide', root.clientWidth >= 760); root.classList.toggle('ess-short', root.clientHeight < 420); root.style.setProperty('--h', `${root.clientHeight || 600}px`); };
    fit(); if (window.ResizeObserver) { S.ro = new ResizeObserver(fit); S.ro.observe(root); }
    return S;
  }
  const card = (parent, cls) => { const c = h('div', cls ? `ess-card ${cls}` : 'ess-card'); parent.append(c); return c; };
  const top = (S) => { S.root.scrollTop = 0; };

  // ---------- small shared pieces ----------
  function poemBox(t, by, lines) { const b = h('div', 'ess-poem'); b.append(h('b', '', t)); if (by) b.append(h('small', '', by)); b.append(document.createTextNode(str(lines))); return b; }
  function routeTable() {
    const g = h('div', 'ess-grid');
    RIDS.forEach((r) => { const R = ROUTES[r], c = card(g, 'ess-rt ess-soft'); c.append(h('h3', 'ess-h', R.name), h('p', 'ess-sub', `${R.part}, ${R.marks} marks, ${R.mins} minutes`)); const ul = h('ul'); R.pays.forEach((p) => ul.append(raw('li', '', p))); c.append(ul, raw('p', 'ess-not', R.not), raw('p', 'ess-q', R.ask)); });
    return g;
  }
  function model(r, names) {
    const R = ROUTES[r], p = h('div', 'ess-para'); R.model.forEach((s, i) => { const sp = h('span', `ess-c${i % 5}`); if (names) sp.append(h('small', '', R.moves[i] ? R.moves[i].n : '')); sp.append(document.createTextNode(s)); p.append(sp, document.createTextNode(' ')); });
    return p;
  }
  function legend(r) { const l = h('div', 'ess-legend'); ROUTES[r].moves.forEach((m, i) => l.append(h('span', `ess-c${i % 5}`, m.n))); return l; }
  function say(parent, text, no) { const r = raw('div', no ? 'ess-reply ess-no' : 'ess-reply', text); r.setAttribute('role', 'status'); parent.append(r); return r; }

  // ============================================================ 1. lessons
  function lesson(el, id, back) {
    const L = LESSON[id]; if (!L) return book(el, back);
    const S = screen(el, back, L.n), bar = h('div', 'ess-bar'), fill = h('i'); bar.append(fill); S.top.append(bar);
    bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-valuemin', '0'); bar.setAttribute('aria-valuemax', String(L.steps.length));
    let i = 0;
    function step() {
      const s = L.steps[i]; S.main.replaceChildren(); fill.style.width = `${(i + 1) / L.steps.length * 100}%`; bar.setAttribute('aria-valuenow', String(i + 1));
      const c = card(S.main); c.tabIndex = -1; let ready = !(s.q || s.chain || s.sort || s.tap || s.build);
      const last = i === L.steps.length - 1, nx = btn('ess-go', s.b || (last ? 'Done' : 'Next'), () => { if (last) finish(); else { i++; step(); top(S); } });
      const done = () => { ready = true; nx.disabled = false; };
      if (s.s) c.append(raw('div', 'ess-s', s.s));
      if (s.table) c.append(routeTable());
      let area = c;
      if (s.poem && POEM[s.poem] && !s.tap) { const two = h('div', 'ess-two'), P = POEM[s.poem]; area = h('div'); two.append(poemBox(P.t, P.by, P.lines), area); c.append(two); }
      if (s.q) quiz(area, s.q, s.o || [], done);
      if (s.chain) chain(c, s.chain, done);
      if (s.sort) sorter(c, s.sort, done);
      if (s.tap) tapper(c, s.tap, s.after, done);
      if (s.build) builder(c, s.build, s.slots || [], done);
      nx.disabled = !ready; const row = h('div', 'ess-rowb'); row.append(nx); S.main.append(row);
      c.focus({ preventScroll: true });
    }
    function finish() {
      const first = !st.lessons[id]; st.lessons[id] = 1; if (first) gems(10, `Finished ${L.n}`); save();
      S.main.replaceChildren(); const c = card(S.main); c.append(h('h3', 'ess-h', 'That\'s it.'), h('p', '', 'It\'s in your notebook now, so you can look it up whenever you like.'));
      const row = h('div', 'ess-rowb'); row.append(btn('ess-go', 'Open the notebook', () => book(el, back)), btn('ess-ghost', 'Back', () => { close(); back(); })); c.append(row); fill.style.width = '100%';
    }
    step();
  }
  function quiz(area, q, opts, done) {
    if (q) area.append(raw('p', 'ess-q', q)); const list = h('div'), rep = h('div'); area.append(list, rep);
    shuffle(opts).forEach((op) => {
      const b = raw('button', 'ess-opt', op[0]); b.type = 'button';
      b.onclick = () => { rep.replaceChildren(); say(rep, op[1], !op[2]); if (op[2]) { b.classList.add('ess-right'); list.querySelectorAll('button').forEach((x) => { x.disabled = x !== b; }); b.setAttribute('aria-pressed', 'true'); done(); } else b.classList.add('ess-tried'); };
      list.append(b);
    });
  }
  function chain(c, rungs, done) {
    const box = h('div', 'ess-chain'); c.append(box); let k = 0; const bs = [];
    rungs.forEach((r, j) => {
      const b = btn('ess-rung', null, () => { if (j !== k) return; b.classList.remove('ess-lit'); b.classList.add('ess-open'); b.append(h('span', '', r[1])); b.setAttribute('aria-expanded', 'true'); k++; if (bs[k]) { bs[k].disabled = false; bs[k].classList.add('ess-lit'); bs[k].focus(); } else done(); });
      b.append(document.createTextNode(`${j + 1}. ${str(r[0])}`)); b.setAttribute('aria-expanded', 'false'); if (j) b.disabled = true; else b.classList.add('ess-lit'); bs.push(b); box.append(b);
    });
  }
  function sorter(c, s, done) {
    const pool = h('div', 'ess-pool'), grid = h('div', 'ess-sort'), msg = h('div'); msg.setAttribute('aria-live', 'polite'); let sel = null, left = s.items.length;
    const boxes = s.cats.map((name, k) => { const b = h('div', 'ess-box'), hd = btn('ess-boxh', name, () => sel && place(sel, k)); hd.setAttribute('aria-label', `Put it in: ${name}`); b.append(hd); grid.append(b);
      on(b, 'dragover', (e) => { e.preventDefault(); b.classList.add('ess-over'); }, false, cur.offs); on(b, 'dragleave', () => b.classList.remove('ess-over'), false, cur.offs); on(b, 'drop', (e) => { e.preventDefault(); b.classList.remove('ess-over'); if (sel) place(sel, k); }, false, cur.offs); return b; });
    function place(it, k) {
      msg.replaceChildren();
      if (it.d[1] !== k) { it.b.classList.remove('ess-shake'); void it.b.offsetWidth; it.b.classList.add('ess-shake'); say(msg, 'Not that box. Try the other one.', true); return; }
      const p = h('div', 'ess-placed', it.d[0]); p.append(h('i', '', it.d[2])); boxes[k].append(p); it.b.remove(); sel = null; left--; if (!left) { say(msg, 'All sorted.'); done(); }
    }
    shuffle(s.items).forEach((d) => { const it = { d }; it.b = btn('ess-chip', d[0], () => { pool.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', 'false')); sel = it; it.b.setAttribute('aria-pressed', 'true'); say(msg.replaceChildren() || msg, 'Now tap the box it goes in.'); });
      it.b.setAttribute('aria-pressed', 'false'); it.b.draggable = true; on(it.b, 'dragstart', (e) => { sel = it; try { e.dataTransfer.setData('text/plain', 'x'); } catch (x) { /* old browsers */ } }, false, cur.offs); pool.append(it.b); });
    c.append(pool, grid, msg);
  }
  function tapper(c, t, after, done) {
    const P = POEM[t.poem]; if (!P) { done(); return; }
    const keys = (t.key || []).map((k) => k.toLowerCase()), got = new Set(), need = t.min || 3, box = h('div', 'ess-poem ess-tap'), msg = h('div'); msg.setAttribute('aria-live', 'polite');
    box.append(h('b', '', P.t), h('small', '', P.by));
    str(P.lines).split('\n').forEach((line) => { const ln = h('div'); line.split(/(\s+)/).forEach((w) => { if (!w.trim()) { ln.append(document.createTextNode(w)); return; } const k = w.toLowerCase().replace(/[^a-z']/g, '').replace(/^'+|'+$/g, '');
      const b = btn('ess-word', w, () => { if (got.size >= need) return; if (keys.includes(k)) { b.classList.add('ess-key'); b.setAttribute('aria-pressed', 'true'); got.add(k); msg.replaceChildren(); say(msg, `${got.size} of ${need}`); if (got.size >= need) { msg.replaceChildren(); if (after) say(msg, after); done(); } } else { b.classList.add('ess-meh'); msg.replaceChildren(); say(msg, 'That one isn\'t doing much. Try another.', true); } });
      ln.append(b); }); box.append(ln); });
    c.append(box, msg);
  }
  function builder(c, r, slots, done) {
    const para = h('div', 'ess-para'), ask = h('div'), names = []; c.append(legend(r), para, ask); let k = 0;
    para.setAttribute('aria-live', 'polite');
    function slot() {
      ask.replaceChildren(); if (k >= slots.length) { para.replaceChildren(); names.forEach(([n, t], j) => { const sp = h('span', `ess-c${j % 5}`); sp.append(h('small', '', n), document.createTextNode(t)); para.append(sp, document.createTextNode(' ')); }); say(ask, 'There\'s your whole paragraph, one move per colour.'); done(); return; }
      const [n, q, opts] = slots[k], rep = h('div'); ask.append(raw('p', 'ess-q', `${str(n)}: ${str(q)}`));
      shuffle(opts).forEach((op) => { const b = btn('ess-opt', op[0], () => { rep.replaceChildren(); say(rep, op[1], !op[2]); if (op[2]) { ask.querySelectorAll('.ess-opt').forEach((x) => { x.disabled = true; }); b.classList.add('ess-right'); names.push([n, op[0]]); const sp = h('span', `ess-c${(names.length - 1) % 5}`, op[0]); para.append(sp, document.createTextNode(' ')); const nx = btn('ess-yel', k + 1 < slots.length ? 'Next move' : 'See it all', () => { k++; slot(); }); rep.append(nx); nx.focus(); } else b.classList.add('ess-tried'); }); ask.append(b); });
      ask.append(rep);
    }
    slot();
  }

  // ============================================================ 2. the detail table
  function table(el, back) {
    const S = screen(el, back, 'The detail table');
    function list() {
      S.main.replaceChildren(); const c = card(S.main); c.append(h('p', 'ess-s', 'Six things on the table. Pick one up and climb it.')); const g = h('div', 'ess-things'); S.main.append(g);
      THING.forEach((T, i) => { const n = Math.min(3, +st.table[i] || 0), b = btn('ess-thing', null, () => climb(i)), im = h('img'); im.alt = ''; im.src = img(T[0]); b.append(im, h('span', '', T[1]), h('small', '', n >= 3 ? 'Done' : n ? `${n} of 3` : 'Not yet')); g.append(b); });
    }
    function climb(i) {
      const T = THING[i], M = MOMENT[T[2]] || ['', '', '', '', []]; S.main.replaceChildren(); top(S);
      const c = card(S.main), im = h('img'); im.alt = ''; im.src = img(T[0]); im.style.cssText = 'width:110px;height:110px;object-fit:contain;display:block;margin:0 auto'; c.append(im, h('h3', 'ess-h', T[1]));
      const n = () => Math.min(3, +st.table[i] || 0), up = () => { st.table[i] = n() + 1; save(); if (n() >= 3) once(`t${i}`, 5, `Climbed ${T[1]}`); draw(); };
      const body = h('div'); c.append(body);
      function rung(title, opts, at) {
        const r = h('div', 'ess-card ess-soft'); r.append(h('p', 'ess-q', title)); body.append(r);
        if (n() > at) { const right = opts.find((x) => x[2]); r.append(h('p', '', right ? right[0] : '')); return false; }
        quiz(r, '', opts, () => { const nx = btn('ess-yel', 'Climb', up); r.append(nx); nx.focus(); }); return true;
      }
      function draw() {
        body.replaceChildren();
        const r0 = h('div', 'ess-card ess-soft'); r0.append(h('p', 'ess-q', 'What is it?')); body.append(r0);
        if (n() < 1) { r0.append(btn('ess-yel', 'Pick it up', up)); return; } r0.append(h('p', '', M[1]));
        if (rung('What does it show?', T[3], 1)) return;
        if (rung('And the 1930s?', T[4], 2)) return;
        const f = h('div', 'ess-card'); f.append(h('p', 'ess-q', 'Climbed. It\'s a card in your notebook now.')); body.append(f);
      }
      draw(); const row = h('div', 'ess-rowb'); row.append(btn('ess-ghost', 'Back to the table', list)); S.main.append(row);
    }
    list();
  }

  // ============================================================ 3. the story in order
  function order(el, back) {
    const S = screen(el, back, 'The story in order'); if (!isObj(st.order)) st.order = {};
    function draw() {
      S.main.replaceChildren(); const k = Math.max(0, Math.min(ORDER.length, Math.floor(+st.order.k) || 0)), c = card(S.main);
      c.append(h('p', 'ess-s', k >= ORDER.length ? 'All eight, in order.' : 'Put the eight events in order. Tap the one that comes next, or drag it onto the list.'));
      const ol = h('ol', 'ess-ol'), msg = h('div'); msg.setAttribute('aria-live', 'polite');
      ORDER.forEach((e, j) => { const li = h('li', j < k ? '' : 'ess-empty'); li.append(h('b', '', j + 1)); if (j < k) { const d = h('div', '', e[0]); d.append(h('i', '', e[1])); li.append(d); } ol.append(li); });
      const pool = h('div', 'ess-pool'), pick = (j, b) => { if (j === k) { st.order.k = k + 1; if (k + 1 >= ORDER.length) { st.order.done = 1; once('order', 10, 'Story in order'); } save(); draw(); } else { b.classList.remove('ess-shake'); void b.offsetWidth; b.classList.add('ess-shake'); msg.replaceChildren(); say(msg, 'Not yet. Something else happens before that.', true); } };
      let drag = -1;
      shuffle(ORDER.map((e, j) => j).filter((j) => j >= k)).forEach((j) => { const b = btn('ess-chip', ORDER[j][0], () => pick(j, b)); b.draggable = true; on(b, 'dragstart', (e) => { drag = j; try { e.dataTransfer.setData('text/plain', 'x'); } catch (x) { /* ok */ } }, false, cur.offs); pool.append(b); });
      on(ol, 'dragover', (e) => e.preventDefault(), false, cur.offs); on(ol, 'drop', (e) => { e.preventDefault(); const b = [...pool.children].find((x) => x.textContent === str(ORDER[drag] && ORDER[drag][0])); if (b) pick(drag, b); }, false, cur.offs);
      if (k < ORDER.length) c.append(pool, msg, ol); else { c.append(ol, msg); const row = h('div', 'ess-rowb'); row.append(btn('ess-ghost', 'Do it again', () => { st.order.k = 0; save(); draw(); })); c.append(row); }
    }
    draw();
  }

  // ============================================================ 4. plan an answer
  const words = (t) => new Set(str(t).toLowerCase().match(/[a-z']{4,}/g)?.filter((w) => !STOP.has(w)) || []);
  function samePoint(ideas) {
    for (let a = 0; a < ideas.length; a++) for (let b = a + 1; b < ideas.length; b++) { const A = words(ideas[a]), B = words(ideas[b]); if (A.size < 2 || B.size < 2) continue; let n = 0; A.forEach((w) => { if (B.has(w)) n++; }); if (n / Math.min(A.size, B.size) >= 0.6) return [a + 1, b + 1]; }
    return null;
  }
  function plan(el, back, editId) {
    const S = screen(el, back, 'Plan an answer');
    let P = editId && st.plans.find((p) => p.id === editId);
    P = P ? { ...P, picks: P.picks.slice(), ideas: P.ideas.slice() } : null;
    function questions() {
      S.main.replaceChildren(); top(S);
      if (st.plans.length) { const c = card(S.main); c.append(h('h3', 'ess-h', 'Your plans')); st.plans.forEach((p) => { const row = h('div', 'ess-rowb'); row.append(btn('ess-chip', p.q, () => { P = { ...p, picks: p.picks.slice(), ideas: p.ideas.slice() }; arrange(); })); c.append(row); }); }
      const c = card(S.main); c.append(h('h3', 'ess-h', 'Pick a question'));
      OMAMQ.forEach(([theme, q]) => { const b = btn('ess-opt', q, () => { P = { id: '', theme, q, picks: [], ideas: ['', '', ''] }; moments(); }); c.append(b); });
    }
    function moments() {
      S.main.replaceChildren(); top(S); const c = card(S.main); c.append(h('p', 'ess-q', P.q), h('p', 'ess-sub', 'These moments fit. Choose three.'));
      const ids = Object.keys(MOMENT).filter((k) => (MOMENT[k][4] || []).includes(P.theme)), go = btn('ess-go', 'Next', arrange), count = h('p', 'ess-sub'); count.setAttribute('aria-live', 'polite');
      const sync = () => { count.textContent = `${P.picks.length} of 3 chosen`; go.disabled = P.picks.length !== 3; };
      ids.forEach((k) => { const M = MOMENT[k], b = btn('ess-chip', null, () => { const at = P.picks.indexOf(k); if (at >= 0) P.picks.splice(at, 1); else if (P.picks.length < 3) P.picks.push(k); b.setAttribute('aria-pressed', String(P.picks.includes(k))); sync(); });
        b.style.cssText = 'display:block;width:100%;margin-top:8px'; b.append(h('b', '', M[0]), h('div', 'ess-sub', M[1])); b.setAttribute('aria-pressed', String(P.picks.includes(k))); c.append(b); });
      P.picks = P.picks.filter((k) => ids.includes(k)); const row = h('div', 'ess-rowb'); row.append(go, count, btn('ess-ghost', 'Other questions', questions)); S.main.append(row); sync();
    }
    function arrange() {
      S.main.replaceChildren(); top(S); const c = card(S.main); c.append(h('p', 'ess-q', P.q), h('p', 'ess-sub', 'Put them in the order you\'d write them, and give each one short idea.'));
      while (P.ideas.length < P.picks.length) P.ideas.push('');
      const warn = h('div'); warn.setAttribute('aria-live', 'polite');
      const check = () => { warn.replaceChildren(); const s = samePoint(P.ideas); if (s) say(warn, `Ideas ${s[0]} and ${s[1]} sound like the same point. Could one of them go somewhere else?`, true); };
      P.picks.forEach((k, j) => {
        const M = MOMENT[k] || ['?', '', '', '', []], b = h('div', 'ess-card ess-soft'), row = h('div', 'ess-rowb');
        b.append(h('p', 'ess-q', `${j + 1}. ${M[0]}`));
        const upB = btn('ess-ghost', 'Up', () => { swap(j, j - 1); }), dn = btn('ess-ghost', 'Down', () => { swap(j, j + 1); }); upB.disabled = !j; dn.disabled = j === P.picks.length - 1; upB.setAttribute('aria-label', `Move ${M[0]} up`); dn.setAttribute('aria-label', `Move ${M[0]} down`); row.append(upB, dn);
        const lab = h('label', 'ess-sub', 'My idea for this one'), inp = h('input'); inp.type = 'text'; inp.maxLength = 200; inp.value = str(P.ideas[j]); const iid = `ess-i${j}`; inp.id = iid; lab.htmlFor = iid;
        on(inp, 'input', () => { P.ideas[j] = inp.value; check(); }, false, cur.offs);
        const hint = h('details'); hint.append(h('summary', '', 'Stuck? What it can show')); const hd = h('div'); hd.append(h('p', '', M[2])); hint.append(hd);
        b.append(row, lab, inp, hint); c.append(b);
      });
      function swap(a, z) { [P.picks[a], P.picks[z]] = [P.picks[z], P.picks[a]]; [P.ideas[a], P.ideas[z]] = [P.ideas[z], P.ideas[a]]; arrange(); }
      c.append(warn); check();
      const row = h('div', 'ess-rowb'), msg = h('div'); msg.setAttribute('aria-live', 'polite');
      row.append(btn('ess-go', 'Save the plan', () => { msg.replaceChildren(); if (P.picks.length !== 3 || P.ideas.some((x) => !x.trim())) { say(msg, 'Give each moment an idea first.', true); return; }
        const fresh = !P.id; if (fresh) P.id = uid(); P.at = now(); P.ideas = P.ideas.map((x) => x.trim().slice(0, 200)); const at = st.plans.findIndex((p) => p.id === P.id); if (at >= 0) st.plans.splice(at, 1); st.plans.unshift({ id: P.id, theme: P.theme, q: P.q, picks: P.picks.slice(), ideas: P.ideas.slice(), at: P.at }); st.plans.length = Math.min(st.plans.length, 30); save(); if (fresh) once('plan', 5, 'Planned an answer');
        msg.replaceChildren(); say(msg, 'Saved. It\'s in your notebook too.'); const w = btn('ess-yel', 'Write it at the desk', () => desk(el, 'omam', back, P.id)); msg.append(w); w.focus(); }), btn('ess-ghost', 'Change the moments', moments));
      S.main.append(row, msg);
    }
    if (P) arrange(); else questions();
  }

  // ============================================================ 5. the bench
  function bench(el, back) {
    const S = screen(el, back, 'Fix-a-sentence bench');
    function list() {
      S.main.replaceChildren(); top(S); const c = card(S.main); c.append(h('p', 'ess-s', 'Small jobs. Write one sentence and I\'ll tell you what it still needs.'));
      BENCH.forEach((B, i) => { const b = btn('ess-opt', `${st.bench[i] ? '\u2713 ' : ''}${B.k}: ${B.give}`, () => job(i)); c.append(b); });
    }
    function job(i) {
      const B = BENCH[i]; S.main.replaceChildren(); top(S); const c = card(S.main);
      c.append(h('h3', 'ess-h', B.k), raw('p', 'ess-q', B.q), h('div', 'ess-card ess-soft ess-pre', B.give));
      const lab = h('label', 'ess-sr', 'Your sentence'), ta = h('textarea'); ta.rows = 3; ta.id = 'ess-bench'; lab.htmlFor = 'ess-bench'; ta.maxLength = 600; const out = h('div'); out.setAttribute('aria-live', 'polite');
      const check = () => { out.replaceChildren(); const t = ta.value.trim(); if (!t) { say(out, 'Write your sentence first.', true); return; }
        const miss = B.need.filter(([re]) => { try { re.lastIndex = 0; return !re.test(t); } catch (e) { return false; } });
        if (miss.length) { const r = say(out, '', true); r.append(h('p', '', 'Still missing:')); const ul = h('ul'); miss.forEach(([, w]) => ul.append(h('li', '', w))); r.append(ul); return; }
        if (!st.bench[i]) { st.bench[i] = 1; save(); gems(3, 'Bench job'); }
        const r = say(out, ''); r.append(h('p', 'ess-q', 'Everything\'s there.'), h('p', 'ess-sub', 'One way it could go:'), h('p', '', B.model)); };
      const row = h('div', 'ess-rowb'); row.append(btn('ess-go', 'Check it', check), btn('ess-ghost', i + 1 < BENCH.length ? 'Next job' : 'All jobs', () => (i + 1 < BENCH.length ? job(i + 1) : list())), btn('ess-link', 'All jobs', list));
      c.append(lab, ta, row, out); ta.focus({ preventScroll: true });
    }
    list();
  }

  // ============================================================ the coach: one at a time, kept until it answers
  function poemText(d) {
    if (d.route === 'unseen') { const P = d.own || POEM[d.poem]; return P && P.lines ? `${str(P.t)}${P.by ? ` by ${str(P.by)}` : ''}\n\n${str(P.lines)}` : ''; }
    if (d.route === 'compare') { const p = pairs().find((x) => String(x.id) === d.pair); if (!p) return ''; return [p.a, p.b].filter((x) => str(x.text).trim()).map((x) => `${str(x.n)}${x.by ? ` by ${str(x.by)}` : ''}\n${str(x.text)}`).join('\n\n'); }
    return '';
  }
  const goodOne = (r, mv) => { const ids = ROUTES[r].moves.map((m) => m.id), v = ids.map((k) => +mv[k] || 0); return v.every((x) => x >= 1) && v.filter((x) => x >= 2).length >= 3; };
  function trySend() {
    if (stopped) return;
    if (st.wait) { if (now() - st.wait.at < 60000) return; const w = byId(st.wait.id); if (w && !w.res) { w.slow = 1; w.late = 1; } st.wait = null; st.retry = now() + 60000; save(); paint(); }
    if (st.retry && now() < st.retry) return;
    if (st.limit === day() || !st.queue.length || !coachOn()) return;
    const id = st.queue[0], w = byId(id); if (!w || w.res) { st.queue.shift(); save(); trySend(); return; }
    st.wait = { id, at: now() }; w.err = ''; save();
    try { coach.send({ ...w.msg }); } catch (e) { st.wait = null; st.retry = now() + 60000; save(); }
    later(trySend, 60100); paint();
  }
  function got(a) {
    if (stopped || !isObj(a) || typeof a.id !== 'string') return;
    const w = byId(a.id); if (!w || w.res) return; // old, or the same answer twice
    if (st.wait && st.wait.id === a.id) st.wait = null;
    if (a.error) { w.err = a.error === 'limit' ? 'limit' : 'busy'; if (w.err === 'limit') st.limit = day(); else st.retry = now() + 60000; save(); paint(); return; }
    const mv = isObj(a.moves) ? a.moves : {}, moves = {}; ROUTES[w.route].moves.forEach((m) => { moves[m.id] = Math.max(0, Math.min(2, Math.round(+mv[m.id]) || 0)); });
    w.res = { at: +a.at || now(), moves, slip: SLIPS[a.slip] ? a.slip : 'none', good: str(a.good).slice(0, 1500), fix: str(a.fix).slice(0, 1500), ask: str(a.ask).slice(0, 1500), wrong: str(a.wrong).slice(0, 1500) };
    w.err = ''; st.queue = st.queue.filter((q) => q !== w.id); if (w.queued || w.slow) w.late = 1;
    learn(w); save(); paint(); later(trySend, 50);
  }
  function learn(w) {
    const r = w.route, slip = w.res.slip;
    Object.keys(st.slips).forEach((k) => { if (k.startsWith(`${r}:`) && k !== `${r}:${slip}`) { const s = st.slips[k]; if (s.n > 0) { s.clean++; if (s.clean >= 2) { s.n = 0; s.clean = 0; } } } });
    if (slip !== 'none') { const s = st.slips[`${r}:${slip}`] || (st.slips[`${r}:${slip}`] = { n: 0, clean: 0, all: 0 }); s.n++; s.all++; s.clean = 0; }
    if (w.fin || st.done[r] || w.level !== st.lvl[r]) return; // finished essays, old steps and asked-for checks don't move anything
    const R = st.run[r], good = goodOne(r, w.res.moves); w.good = good ? 1 : 0;
    if (good) { R.good++; R.weak = 0; gems(5, 'A good paragraph'); } else { R.weak++; R.good = 0; }
    if (st.lvl[r] < 5) { if (R.good >= 2) { st.lvl[r]++; R.good = 0; R.weak = 0; st.msg = { r, up: st.lvl[r] }; } }
    else if (good) { R.exam++; if (R.exam >= 3) { st.done[r] = 1; st.msg = { r, done: 1 }; gems(50, `Finished ${ROUTES[r].name}`); } }
    if (R.weak >= 2 && st.lvl[r] > 1) st.offer = r;
  }
  function quick(w) {
    const t = w.msg.text, n = (t.match(/\S+/g) || []).length, out = [], want = w.level >= 5 ? 250 : 60;
    out.push(n >= want ? `${n} words. A good length.` : `${n} words. A ${w.level >= 5 ? 'whole answer is usually 250' : 'paragraph is usually 60'} or more.`);
    if (w.route !== 'omam') out.push(/["\u201c\u201d\u2018\u2019]/.test(t) ? 'You\'ve used quote marks.' : 'No quote marks yet. Put the poet\'s exact words in them.');
    if (w.route === 'compare') { const p = pairs().find((x) => String(x.id) === w.pair); if (p) { const has = (x) => [x.n, ...str(x.by).split(/\s+/).slice(-1)].some((s) => str(s).trim().length > 2 && t.toLowerCase().includes(str(s).trim().toLowerCase())); out.push(has(p.a) && has(p.b) ? 'Both poems are named.' : 'Name both poems, or both poets, so it\'s clear you\'re comparing.'); } }
    if (Array.isArray(w.ticks) && w.level === 3) out.push(`You ticked ${w.ticks.length} of ${ROUTES[w.route].moves.length} moves.`);
    return out;
  }
  const later = (f, ms) => { const t = setTimeout(() => { timers.splice(timers.indexOf(t), 1); if (!stopped) f(); }, ms); timers.push(t); };
  let paintFn = null; const paint = () => { if (paintFn) paintFn(); };

  // ============================================================ 6. the writing desk
  function slipsFor(r) { return Object.keys(st.slips).filter((k) => k.startsWith(`${r}:`) && st.slips[k].n >= 2).sort((a, b) => st.slips[b].n - st.slips[a].n).map((k) => k.split(':')[1]); }
  function keep(d) { // a draft that's being dropped goes in the notebook, so no writing is ever lost
    const text = (d.text.trim() || d.parts.map((s) => s.trim()).filter(Boolean).join(' ')).trim(); if (!text) return;
    if (d.cur) { const w = byId(d.cur); if (w && w.msg.text === text) return; }
    st.writing.unshift({ id: uid(), route: d.route, level: st.lvl[d.route], q: d.q, at: now(), kept: 1, msg: { text } }); trimWriting();
  }
  function trimWriting() { const keepIds = new Set(st.queue.concat(Object.values(st.drafts).map((d) => d && d.cur))); let n = 0; st.writing = st.writing.filter((w) => keepIds.has(w.id) || ++n <= 40); }
  function desk(el, route, back, planId) {
    if (!ROUTES[route]) route = 'omam';
    if (planId) { const p = st.plans.find((x) => x.id === planId); if (p) { if (st.drafts[route]) keep(st.drafts[route]); st.drafts[route] = fresh(route, `plan:${p.id}`, p.q, { plan: p.id }); save(); } }
    const d = st.drafts[route];
    if (d && d.key) write(el, route, back); else pick(el, route, back);
  }
  function fresh(route, key, q, extra) { return { route, key, q: str(q).slice(0, 400), parts: ROUTES[route].moves.map(() => ''), text: '', ticks: [], self: {}, clock: null, cur: '', at: now(), ...extra }; }
  function pick(el, route, back) {
    const S = screen(el, back, ROUTES[route].short), R = ROUTES[route], choose = (key, q, extra) => { st.drafts[route] = fresh(route, key, q, extra); save(); write(el, route, back); };
    const c = card(S.main); c.append(h('h3', 'ess-h', 'Pick a question'), h('p', 'ess-sub', `${R.part}, ${R.marks} marks, ${R.mins} minutes`), raw('p', 'ess-q', R.ask));
    if (route === 'omam') {
      if (st.plans.length) { const p = card(S.main); p.append(h('h3', 'ess-h', 'From your plans')); st.plans.forEach((x) => p.append(btn('ess-opt', x.q, () => choose(`plan:${x.id}`, x.q, { plan: x.id })))); }
      const q = card(S.main); q.append(h('h3', 'ess-h', 'Questions')); OMAMQ.forEach(([th, t]) => q.append(btn('ess-opt', t, () => choose(`q:${th}`, t))));
    } else if (route === 'unseen') {
      const q = card(S.main); q.append(h('h3', 'ess-h', 'Pick a poem'));
      Object.keys(POEM).forEach((k) => { const P = POEM[k]; q.append(btn('ess-opt', `${P.t}, ${P.by}`, () => choose(`p:${k}`, `How does the poet present ${P.on}?`, { poem: k }))); });
      const own = card(S.main); own.append(h('h3', 'ess-h', 'Or paste your own'));
      const f = (lab, id, el2) => { const l = h('label', 'ess-sub', lab); l.htmlFor = id; el2.id = id; own.append(l, el2); return el2; };
      const t = f('Title', 'ess-pt', h('input')), by = f('Poet', 'ess-pb', h('input')), onx = f('What is it about? A few words, like "a storm"', 'ess-po', h('input')), ta = f('The poem', 'ess-pl', h('textarea'));
      [t, by, onx].forEach((x) => { x.type = 'text'; x.maxLength = 120; }); ta.rows = 8; ta.maxLength = 2500; const msg = h('div');
      own.append(btn('ess-go', 'Use this poem', () => { msg.replaceChildren(); if (!ta.value.trim() || !onx.value.trim()) { say(msg, 'I need the poem and what it\'s about.', true); return; } choose(`own:${now()}`, `How does the poet present ${onx.value.trim()}?`, { own: { t: t.value.trim() || 'Your poem', by: by.value.trim(), lines: ta.value.slice(0, 2500) } }); }), msg);
    } else {
      const q = card(S.main); q.append(h('h3', 'ess-h', 'Pick a pair')); const ps = pairs();
      if (!ps.length) q.append(h('p', '', 'There aren\'t any pairs of poems here yet.'));
      ps.forEach((p) => q.append(btn('ess-opt', `${str(p.a.n)} and ${str(p.b.n)}: ${str(p.idea)}`, () => choose(`pair:${p.id}`, `Compare how the poets present ${str(p.idea)}.`, { pair: String(p.id) }))));
    }
  }
  function write(el, route, back) {
    const R = ROUTES[route], d = st.drafts[route]; d.route = route;
    const S = screen(el, back, R.short, true), lv = st.lvl[route], fin = !!st.done[route], exam = lv === 5 || fin;
    const poemT = route === 'omam' ? '' : poemText(d), wrap = h('div', poemT ? 'ess-desk ess-hasp' : 'ess-desk'), col = h('div'); S.main.append(wrap);
    if (poemT) { // the poem stays in view
      const side = h('div', 'ess-side'), bar = h('div', 'ess-sidebar'), box = h('div', 'ess-poems'), tg = btn('ess-link', 'Hide', () => { side.classList.toggle('ess-hide'); tg.textContent = side.classList.contains('ess-hide') ? 'Show the poem' : 'Hide'; });
      bar.append(h('span', '', route === 'compare' ? 'The poems' : 'The poem'), tg); side.append(bar, box);
      if (route === 'unseen') { const P = d.own || POEM[d.poem]; box.append(poemBox(P.t, P.by, P.lines)); } else { const p = pairs().find((x) => String(x.id) === d.pair); [p.a, p.b].forEach((x) => { if (str(x.text).trim()) box.append(poemBox(x.n, x.by, x.text)); }); }
      wrap.append(side);
    }
    wrap.append(col);
    const head = card(col); head.append(h('p', 'ess-q', d.q));
    const where = h('p', 'ess-sub', fin ? 'Finished. It\'s just you, the page and the clock.' : `Step ${lv} of 5: ${STEP[lv]}`); head.append(where);
    const tools = h('div', 'ess-rowb'); head.append(tools);
    tools.append(btn('ess-link', 'Change question', () => { keep(d); delete st.drafts[route]; save(); pick(el, route, back); }));
    if (!fin) { const sp = h('details'), dv = h('div', 'ess-rowb'); sp.append(h('summary', '', 'Change step'), dv); for (let k = 1; k <= 5; k++) { const b = btn(k === lv ? 'ess-go' : 'ess-ghost', `${k}. ${STEP[k]}`, () => setLvl(k)); b.setAttribute('aria-pressed', String(k === lv)); dv.append(b); } head.append(sp); }
    else tools.append(btn('ess-link', 'Practise with help again', () => { st.done[route] = 0; st.run[route].exam = 0; st.lvl[route] = 4; save(); write(el, route, back); }));
    function setLvl(k) { st.lvl[route] = k; Object.assign(st.run[route], { good: 0, weak: 0, exam: 0 }); if (st.offer === route) st.offer = null; save(); write(el, route, back); }
    // messages: moving up, an offer to go back, a slip that keeps coming up
    if (st.msg && st.msg.r === route) { const m = card(col, 'ess-soft'); m.append(h('p', 'ess-q', st.msg.done ? 'That\'s this essay done.' : `Step ${st.msg.up}: ${STEP[st.msg.up]}`), h('p', '', st.msg.done ? DONE : UP[st.msg.up])); st.msg = null; save(); }
    if (st.offer === route && !fin && lv > 1) { const m = card(col, 'ess-soft'); m.append(h('p', '', 'The last two didn\'t quite land. Want to go back a step for a bit? You can come straight back up.')); const row = h('div', 'ess-rowb'); row.append(btn('ess-yel', `Go back to step ${lv - 1}`, () => setLvl(lv - 1)), btn('ess-ghost', 'Stay here', () => { st.offer = null; save(); m.remove(); })); m.append(row); }
    if (!exam) { const s = slipsFor(route)[0]; if (s) { const m = card(col, 'ess-soft'); m.append(h('p', '', `Watch out for this one: ${SLIPS[s][0]}. ${SLIPS[s][1]}`)); } }
    const typed = () => { dirty = true; };
    // the writing itself
    const body = h('div'); col.append(body); let selfBox = null;
    if (!exam && lv === 1) { const m = card(body, 'ess-soft'); m.append(h('p', 'ess-q', 'Here\'s one that works. Each colour is one move.'), legend(route), model(route, false)); }
    if (!exam && lv <= 2) {
      R.moves.forEach((mv, k) => {
        const c = card(body, `ess-move ess-c${k % 5}b`), id = `ess-m${k}`, lab = h('label', '', `${mv.n}: ${mv.q}`), ta = h('textarea'); lab.htmlFor = id; ta.id = id; ta.rows = 2; ta.maxLength = 2000; ta.value = d.parts[k] || '';
        on(ta, 'input', () => { d.parts[k] = ta.value; typed(); }, false, S.offs); c.append(lab);
        if (lv === 1) {
          const sb = btn('ess-chip', `Use: ${mv.start}`, () => { if (!ta.value.startsWith(mv.start)) { ta.value = mv.start + ta.value; d.parts[k] = ta.value; typed(); } ta.focus(); const q = mv.start.indexOf('""'); const at = q >= 0 ? q + 1 : mv.start.length; ta.setSelectionRange(at, at); });
          c.append(sb, ta, h('p', 'ess-tip', mv.tip));
        } else { const tip = h('p', 'ess-tip', mv.tip); tip.hidden = true; const sb = btn('ess-link', 'I\'m stuck', () => { tip.hidden = !tip.hidden; sb.setAttribute('aria-expanded', String(!tip.hidden)); }); sb.setAttribute('aria-expanded', 'false'); c.append(ta, sb, tip); }
      });
    } else {
      const c = card(body), lab = h('label', 'ess-sr', 'Your answer'), ta = h('textarea', 'ess-big-in'); ta.id = 'ess-big'; lab.htmlFor = 'ess-big'; ta.rows = exam ? 14 : 9; ta.maxLength = 12000; ta.value = d.text;
      on(ta, 'input', () => { d.text = ta.value; typed(); }, false, S.offs); c.append(lab);
      if (exam) {
        if (!isObj(d.clock)) d.clock = { left: R.mins * 60, off: 0, paused: 0 };
        const row = h('div', 'ess-rowb'), clk = h('span', 'ess-clock'); clk.setAttribute('role', 'timer'); clk.setAttribute('aria-label', 'Time left');
        const pb = btn('ess-ghost', '', () => { d.clock.paused = d.clock.paused ? 0 : 1; show(); save(); }), ob = btn('ess-ghost', '', () => { d.clock.off = d.clock.off ? 0 : 1; show(); save(); });
        const show = () => { const L = Math.max(0, Math.round(d.clock.left)); clk.textContent = d.clock.off ? 'No clock' : L ? `${Math.floor(L / 60)}:${String(L % 60).padStart(2, '0')}` : 'Time\'s up'; pb.textContent = d.clock.paused ? 'Carry on' : 'Pause'; pb.hidden = !!d.clock.off; ob.textContent = d.clock.off ? 'Clock on' : 'Clock off'; };
        let last = now(); const t = setInterval(() => { const n2 = now(), dt = (n2 - last) / 1000; last = n2; if (!d.clock.off && !d.clock.paused && d.clock.left > 0) { d.clock.left = Math.max(0, d.clock.left - dt); dirty = true; show(); } }, 1000); S.offs.push(() => clearInterval(t));
        row.append(clk, pb, ob); c.append(row); show();
      }
      c.append(ta);
      if (!exam && lv === 3) { const ck = card(body); ck.append(h('p', 'ess-q', 'Tick each move once it\'s in.')); R.moves.forEach((mv) => { const l = h('label', 'ess-check'), i = h('input'); i.type = 'checkbox'; i.checked = d.ticks.includes(mv.id); on(i, 'change', () => { d.ticks = d.ticks.filter((x) => x !== mv.id); if (i.checked) d.ticks.push(mv.id); typed(); sendB.disabled = d.ticks.length < R.moves.length; }, false, S.offs); l.append(i, h('span', '', `${mv.n}: ${mv.q}`)); ck.append(l); }); }
      if (!exam && lv === 4) selfBox = card(body);
    }
    const row = h('div', 'ess-rowb'), sendB = btn('ess-go ess-send', fin ? 'Ask the coach about it' : exam ? 'I\'ve finished' : 'Send to the coach', send), note = h('div'); note.setAttribute('aria-live', 'polite');
    row.append(sendB); body.append(row, note); if (!exam && lv === 3) sendB.disabled = d.ticks.length < R.moves.length;
    if (fin) sendB.className = 'ess-ghost ess-send';
    if (selfBox) drawSelf();
    function drawSelf() { // step 4: score yourself first
      selfBox.replaceChildren(); selfBox.append(h('p', 'ess-q', 'Before the coach looks: how did you do on each move?'));
      const g = h('div', 'ess-score'); g.append(h('span', '', 'Move'), h('span', '', ''), h('span', '', ''));
      R.moves.forEach((mv) => { g.append(h('span', '', mv.n)); const bs = h('div', 'ess-rowb'); [0, 1, 2].forEach((v) => { const b = btn('ess-dotb', null, () => { d.self[mv.id] = v; typed(); drawSelf(); }); b.append(dots(v, `${mv.n}`)); b.setAttribute('aria-pressed', String(d.self[mv.id] === v)); bs.append(b); }); g.append(bs, h('span')); });
      selfBox.append(g); sendB.disabled = R.moves.some((mv) => d.self[mv.id] == null);
    }
    const fb = h('div'); body.append(fb);
    function send() {
      note.replaceChildren();
      const text = (!exam && lv <= 2 ? d.parts.map((s) => s.trim()).filter(Boolean).join(' ') : d.text).trim();
      if (!text) { say(note, 'Write something first.', true); return; }
      const prev = d.cur && byId(d.cur), lastFix = st.writing.find((w) => w.route === route && w.res && w.res.fix);
      const w = { id: uid(), route, level: fin ? 5 : lv, fin: fin ? 1 : 0, q: d.q, at: now(), pair: d.pair || '', prev: prev && prev.res ? prev.id : '', ticks: d.ticks.slice(), self: lv === 4 && !exam ? { ...d.self } : null, res: null, err: '' };
      w.msg = { id: w.id, route, level: w.level, q: d.q.slice(0, 400), text: text.slice(0, 6000), poem: poemText(d).slice(0, 2500), before: lastFix ? lastFix.res.fix : '' };
      if (!coachOn()) w.queued = 1;
      st.writing.unshift(w); st.queue.push(w.id); d.cur = w.id; trimWriting(); save(); trySend(); paintDesk(); fb.scrollIntoView({ block: 'nearest' });
    }
    function paintDesk() {
      fb.replaceChildren(); const w = d.cur && byId(d.cur); if (!w) return;
      const c = card(fb), co = h('div', 'ess-coach'), m = h('img', 'ess-mabel'), tx = h('div'); m.alt = 'Mabel'; m.src = img('mabel'); co.append(m, tx); c.append(co);
      if (!w.res) {
        if (w.err === 'busy') tx.append(h('p', '', 'The coach is busy. I\'ll try again in a minute.'));
        else if (w.err === 'limit') tx.append(h('p', '', 'That\'s enough coaching for today. I\'ve kept this, and it goes tomorrow.'));
        else if (st.wait && st.wait.id === w.id) tx.append(h('p', '', 'Reading it now...'));
        else if (w.queued || w.slow || !coachOn()) {
          tx.append(h('p', '', OFF)); const qc = h('div', 'ess-card ess-soft'); qc.append(h('p', 'ess-q', 'Quick check (this isn\'t marking)')); const ul = h('ul', 'ess-quick'); quick(w).forEach((x) => ul.append(h('li', '', x))); qc.append(ul); c.append(qc);
        } else tx.append(h('p', '', 'Waiting for its turn...'));
        return;
      }
      const r = w.res, prev = w.prev && byId(w.prev);
      if (w.late) tx.append(h('span', 'ess-note', 'Your coach replied'));
      const g = h('div', 'ess-score'); g.append(h('span', '', 'Move'), h('span', '', w.self ? 'You' : ''), h('span', '', 'Coach'));
      R.moves.forEach((mv) => { g.append(h('span', '', mv.n), w.self ? dots(+w.self[mv.id] || 0, `You, ${mv.n}`) : h('span'), dots(r.moves[mv.id], `Coach, ${mv.n}`)); });
      tx.append(g);
      if (r.good) tx.append(h('p', 'ess-q', 'What worked'), h('p', '', r.good));
      if (r.fix) tx.append(h('p', 'ess-q', 'One thing to fix'), h('p', '', r.fix));
      if (r.ask) tx.append(h('p', 'ess-q', 'Something to think about'), h('p', '', r.ask));
      if (r.wrong) tx.append(h('p', 'ess-q', 'About the book'), h('p', '', r.wrong));
      if (prev && prev.res) { const ups = R.moves.filter((mv) => r.moves[mv.id] > (prev.res.moves[mv.id] || 0)).map((mv) => mv.n); tx.append(h('p', 'ess-sub', ups.length ? `Went up since last time: ${ups.join(', ')}.` : 'Nothing went up this time. Look at the fix again.')); }
      const row2 = h('div', 'ess-rowb'); row2.append(h('span', 'ess-sub', 'Fix it above and send it again, or start a new one.'), btn('ess-yel', 'Write a new one', () => { keep(d); st.drafts[route] = fresh(route, d.key, d.q, { poem: d.poem, own: d.own, pair: d.pair, plan: d.plan }); save(); write(el, route, back); })); tx.append(row2);
      if (st.msg && st.msg.r === route) { const up = h('div', 'ess-card ess-soft'); up.append(h('p', 'ess-q', st.msg.done ? 'That\'s this essay done.' : `You're moving up to step ${st.msg.up}: ${STEP[st.msg.up]}`), h('p', '', st.msg.done ? DONE : UP[st.msg.up]), h('p', 'ess-sub', 'It starts with your next one.')); c.append(up); }
      if (st.offer === route && !w.fin) { const of = h('div', 'ess-card ess-soft'); of.append(h('p', '', 'The last two didn\'t quite land. Want to go back a step for a bit?')); const rr = h('div', 'ess-rowb'); rr.append(btn('ess-ghost', `Go back to step ${Math.max(1, st.lvl[route] - 1)}`, () => setLvl(Math.max(1, st.lvl[route] - 1))), btn('ess-link', 'Stay here', () => { st.offer = null; save(); of.remove(); })); of.append(rr); c.append(of); }
    }
    paintFn = paintDesk; S.offs.push(() => { if (paintFn === paintDesk) paintFn = null; });
    // a reply that arrives for a finished paragraph shows only when you're done exam writing
    paintDesk();
  }

  // ============================================================ 7. the notebook
  const TABS = [['diff', 'What\'s different?'], ['how', 'How to'], ['things', 'Things and moments'], ['mine', 'My writing'], ['plans', 'My plans'], ['slips', 'Things I keep forgetting']];
  function fold(parent, title, fill, open) { const d = h('details'); if (open) d.open = true; d.append(h('summary', '', title)); const b = h('div'); d.append(b); parent.append(d); fill(b); return d; }
  function book(el, back, tab) {
    const S = screen(el, back, 'My notebook'), tabs = h('div', 'ess-tabs'), page = h('div'); tabs.setAttribute('role', 'tablist'); S.main.append(tabs, page);
    let at = TABS.some((t) => t[0] === tab) ? tab : (st.lessons.lens ? 'diff' : 'how');
    TABS.forEach(([k, n]) => { const b = btn('ess-tab', n, () => { at = k; draw(); b.focus(); }); b.setAttribute('role', 'tab'); b.dataset.k = k; tabs.append(b); });
    function draw() {
      tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.k === at)));
      page.replaceChildren(); ({ diff, how, things, mine, plans, slips })[at](page);
    }
    function diff(p) {
      if (!st.lessons.lens) { const c = card(p); c.append(h('p', '', 'This page fills in when you finish the What\'s different? lesson.'), btn('ess-yel', 'Do it now', () => lesson(el, 'lens', back))); return; }
      p.append(routeTable());
      const ch = LESSON.lens.steps.find((s) => s.chain), sw = LESSON.lens.steps.find((s) => /Swap the word/.test(str(s.s)));
      if (ch) fold(p, 'The climb', (b) => { const ol = h('ol'); ch.chain.forEach(([q, a]) => { const li = h('li'); li.append(h('b', '', q), document.createTextNode(` ${a}`)); ol.append(li); }); b.append(ol); });
      if (sw) fold(p, 'The swap test', (b) => b.append(raw('div', '', sw.s)));
    }
    function how(p) { RIDS.forEach((r) => { const R = ROUTES[r]; fold(p, R.name, (b) => { const ol = h('ol'); R.moves.forEach((m) => { const li = h('li'); li.append(h('b', '', m.n), document.createTextNode(`: ${m.q}`)); ol.append(li); }); b.append(raw('p', 'ess-q', R.ask), ol, legend(r), model(r, true)); if (st.lessons[r]) b.append(h('p', 'ess-sub', 'You\'ve done this lesson.')); else b.append(btn('ess-ghost', 'Do the lesson', () => lesson(el, r, back))); }); }); }
    function things(p) {
      const climbed = THING.map((T, i) => [T, i]).filter(([, i]) => (+st.table[i] || 0) >= 3);
      if (climbed.length) { const c = card(p); c.append(h('h3', 'ess-h', 'From the table')); climbed.forEach(([T]) => fold(c, T[1], (b) => { const M = MOMENT[T[2]]; const r1 = T[3].find((x) => x[2]), r2 = T[4].find((x) => x[2]); if (M) b.append(h('p', '', M[1])); if (r1) b.append(h('p', '', `Shows: ${r1[0]}`)); if (r2) b.append(h('p', '', `1930s: ${r2[0]}`)); })); }
      const themes = [...new Set(Object.values(MOMENT).flatMap((m) => m[4] || []))], sl = h('label', 'ess-sr', 'Search moments'), s = h('input'); s.type = 'search'; s.id = 'ess-search'; sl.htmlFor = 'ess-search'; s.placeholder = 'Search';
      let th = ''; const chips = h('div', 'ess-tabs'), list = h('div');
      [['', 'All'], ...themes.map((t) => [t, t])].forEach(([k, n]) => { const b = btn('ess-tab', n, () => { th = k; fill(); }); b.dataset.k = k; chips.append(b); });
      function fill() { chips.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.k === th))); list.replaceChildren(); const q = s.value.trim().toLowerCase();
        const ks = Object.keys(MOMENT).filter((k) => { const m = MOMENT[k]; return (!th || (m[4] || []).includes(th)) && (!q || m.slice(0, 4).join(' ').toLowerCase().includes(q)); });
        if (!ks.length) list.append(h('p', 'ess-sub', 'Nothing matches that.'));
        ks.forEach((k) => { const m = MOMENT[k]; fold(list, m[0], (b) => { b.append(h('p', '', m[1]), h('p', '', `Shows: ${m[2]}`), h('p', '', `1930s: ${m[3]}`), h('p', 'ess-sub', (m[4] || []).join(', '))); }); }); }
      on(s, 'input', fill, false, cur.offs); p.append(sl, s, chips, list); fill();
    }
    function mine(p) {
      const ws = st.writing.slice(0, 40); if (!ws.length) { card(p).append(h('p', '', 'Nothing yet. Your paragraphs land here once you\'ve written some.')); return; }
      ws.forEach((w) => fold(p, `${ROUTES[w.route].short}: ${w.q}`, (b) => { b.append(h('p', 'ess-sub', new Date(w.at || 0).toLocaleDateString()));
        if (w.res && w.late) b.append(h('span', 'ess-note', 'Your coach replied'));
        b.append(h('p', 'ess-pre', w.msg.text));
        if (w.kept) b.append(h('p', 'ess-sub', 'Not sent.'));
        else if (w.res) { if (w.res.fix) b.append(h('p', 'ess-q', 'One thing to fix'), h('p', '', w.res.fix)); }
        else b.append(h('p', 'ess-sub', w.err === 'limit' ? 'Goes tomorrow.' : 'Waiting for your laptop.')); }));
    }
    function plans(p) {
      if (!st.plans.length) { card(p).append(h('p', '', 'No plans yet.'), btn('ess-yel', 'Plan one', () => plan(el, back))); return; }
      st.plans.forEach((x) => fold(p, x.q, (b) => { const ol = h('ol'); x.picks.forEach((k, j) => { const li = h('li'); li.append(h('b', '', MOMENT[k] ? MOMENT[k][0] : k), document.createTextNode(`: ${str(x.ideas[j])}`)); ol.append(li); }); const row = h('div', 'ess-rowb'); row.append(btn('ess-yel', 'Write it at the desk', () => desk(el, 'omam', back, x.id)), btn('ess-ghost', 'Change it', () => plan(el, back, x.id))); b.append(ol, row); }));
    }
    function slips(p) {
      const all = {}; Object.keys(st.slips).forEach((k) => { const n = k.split(':')[1]; all[n] = (all[n] || 0) + st.slips[k].all; });
      const ks = Object.keys(all).filter((k) => all[k] > 0).sort((a, b) => all[b] - all[a]);
      if (!ks.length) { card(p).append(h('p', '', 'Nothing here yet. If the coach spots the same slip a few times, it shows up here.')); return; }
      ks.forEach((k) => fold(p, `${SLIPS[k][0]} (${all[k]})`, (b) => b.append(h('p', '', SLIPS[k][1]))));
    }
    draw();
  }

  // ============================================================ the best thing to do next
  function next() {
    if (!st.lessons.lens) return { what: 'lesson', id: 'lens', why: 'Start with What\'s different? It takes about 6 minutes and it changes how you write all three.' };
    for (const r of RIDS) { const d = st.drafts[r]; if (d && (d.text.trim() || d.parts.some((s) => s.trim()))) return { what: 'desk', id: r, why: `You've got a ${ROUTES[r].short} answer on the go. Pick it back up.` }; }
    for (const r of RIDS) if (!st.lessons[r]) return { what: 'lesson', id: r, why: `Next lesson: ${LESSON[r].n}. About ${LESSON[r].mins} minutes.` };
    if (THING.some((T, i) => (+st.table[i] || 0) < 3)) return { what: 'table', id: '', why: 'There\'s still something on the detail table to climb.' };
    if (!st.order.done) return { what: 'order', id: '', why: 'Put the story in order. It\'s quick, and it helps with the big questions.' };
    const left = RIDS.filter((r) => !st.done[r]).sort((a, b) => st.lvl[a] - st.lvl[b]);
    if (left.length) { const r = left[0]; return { what: 'desk', id: r, why: `Your ${ROUTES[r].short} is on step ${st.lvl[r]} of 5. One more paragraph?` }; }
    return { what: 'book', id: '', why: 'All three are finished. Have a flick through the notebook before the exam.' };
  }

  // ---------- running in the background: sending, saving, never losing writing ----------
  const g = [];
  let stopListen = null;
  try { if (coach.listen) stopListen = coach.listen(got); } catch (e) { stopListen = null; }
  const tick = setInterval(() => { if (dirty) save(); trySend(); }, 3000);
  const flush = () => { if (dirty) save(); };
  on(window, 'pagehide', flush, false, g); on(window, 'beforeunload', flush, false, g); on(document, 'visibilitychange', () => { if (document.hidden) flush(); }, false, g);
  later(trySend, 0);
  function stop() {
    if (stopped) return; flush(); close(); stopped = true; clearInterval(tick); timers.splice(0).forEach(clearTimeout); g.splice(0).forEach((f) => f()); offs.splice(0).forEach((f) => f());
    try { if (typeof stopListen === 'function') stopListen(); } catch (e) { /* ignore */ }
    users--; if (users <= 0 && css) { css.remove(); css = null; users = 0; }
  }
  const guard = (f) => (...a) => { if (stopped) return undefined; return f(...a); };
  return { lesson: guard(lesson), table: guard(table), order: guard(order), plan: guard((el, back) => plan(el, back)), bench: guard(bench), desk: guard((el, r, back) => desk(el, r, back)), book: guard((el, back) => book(el, back)), next: guard(next), stop };
}
window.ESSAY = { start };
})();
