/* mPower lesson levels (26 Dec 2026, Salman Kabani). Both years.
   1. Every job in a workshop gets a short path of small levels, a few minutes each, like Duolingo. It opens after you pick a job, never on
      walking in. LAB.spot(place, job) is the way in (patch_levels.py adds it to testlab.js if it isn't there). LAB.run(id) still plays the lot.
      The levels come from the job's kind, so a job added later gets them by itself:
        items (try things, then pick one for somebody): the idea, try them out, a customer, one more customer
        goals (set it up so it works for somebody):     the idea, try it, the other customers, prove it (the quick checks)
        play  (its own thing):                          the idea, play it
      Leaving half way keeps the levels you finished. The last level finishes the job the normal way (finish() in testlab.js), so
      S.ho.lab, buildings, rides and trains work as before. A job already in S.ho.lab shows as done. Saved in S.lv.
   2. Pip: a menu board in place of her long list, with one marked as next. Mid-bake she still says what she needs.
   3. Anybody else with lots of choices: three, then "More choices", then the goodbye.
   30 Dec 2026: the path shows the place's scene and the host's words on top (C.open + K.stage, like a level), and under them the trail
   on the left with the chosen level on the right (TRAIL split mode). LEVELS.trail({ scene }) does that; without scene it is full screen
   as before, so the DT units trail is unchanged. If there isn't room, the scene gets smaller first, then goes. */
(() => {
const G = window.__G; if (!G || !window.LAB || !LAB.kit) return;
const S = G.S, K = LAB.kit, D = LAB.d, $ = (s, r = document) => r.querySelector(s);
const SV = () => (S.lv = S.lv || {}), J = (id) => { const v = SV(); return v[id] = v[id] || { d: {}, r: 0, a: 0 }; };
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const lab = () => (S.ho && S.ho.lab) || {};
const find = (id) => LAB.LABS.find((l) => l.id === id);
const who = (id) => (G.CH[id] || {}).n || '';
const host = (L) => ((LAB.PLACES[L.place] || {}).host) || 'bram';

const css = document.createElement('style');
css.textContent = `.lvp{display:grid;gap:8px;margin:10px 0}.lvp button{display:grid;grid-template-columns:44px 1fr auto;align-items:center;gap:4px 12px;text-align:left;border:0;border-radius:18px;background:#F3EDF7;padding:10px 14px;font:inherit;color:#2a2238;cursor:pointer;min-height:56px}
.lvp button i{grid-row:1/3;width:40px;height:40px;border-radius:50%;background:#BDABCC;color:#fff;font-style:normal;font-weight:800;display:grid;place-items:center;font-size:18px}
.lvp button b{font-size:17px}.lvp button small{grid-column:2;color:#6b5b7a;font-size:13.5px;line-height:1.3}.lvp button em{grid-row:1/3;grid-column:3;font-style:normal;font-weight:800;font-size:13px;color:#6E2585}
.lvp button.dn i{background:#6E2585}.lvp button.nx{background:#FFF3C4}.lvp button.nx i{background:#FFCB05;color:#2a2238}
.pipb{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin:12px 0}.pipb button{border:0;border-radius:18px;background:#F3EDF7;padding:10px;font:inherit;color:#2a2238;cursor:pointer;display:grid;justify-items:center;gap:4px;text-align:center;position:relative}
.pipb button img{height:78px;max-width:100%;object-fit:contain}.pipb button b{font-size:16px}.pipb button small{color:#6b5b7a;font-size:13px}.pipb button.nx{background:#FFF3C4}.pipb button.nx:after{content:'Next';position:absolute;top:8px;right:8px;background:#FFCB05;border-radius:10px;padding:2px 8px;font-size:12px;font-weight:800}
.pipbh{display:flex;gap:12px;align-items:center;background:#2f3a33;color:#fff;border-radius:18px;padding:12px 16px}.pipbh img{width:54px;height:54px;object-fit:contain}.pipbh p{margin:0}`;
document.head.appendChild(css);

// ===== the levels each kind gets =====
function levelsOf(L) {
  const titles = (L.cards || []).map((c) => c.h).filter(Boolean), idea = { k: 'idea', n: 'The idea', t: titles.length ? titles.slice(0, 3).join(', ') : 'What it is and why it matters', m: 2 };
  if (L.play) return [idea, { k: 'play', n: 'Play it', t: L.sub || 'The real thing, start to finish', m: 4, last: 1 }];
  if (L.items) { const names = Object.values(L.items).map((x) => x.n); return [idea,
    { k: 'try', n: 'Try them out', t: `Test ${names.slice(0, 3).join(', ')}${names.length > 3 ? ' and more' : ''}, and take notes`, m: 3 },
    { k: 'use', n: 'Help a customer', t: 'Pick the right one for somebody, then say why', m: 2 },
    { k: 'prove', n: 'One more customer', t: 'On your own this time. Then the job counts', m: 2, last: 1 }]; }
  const each = L.each || 2, out = [idea, { k: 'g1', n: 'Try it', t: 'Set it up for your first customer', m: 2 }];
  if (each > 1) out.push({ k: 'g2', n: each > 2 ? `${each - 1} more customers` : 'Another customer', t: 'Same idea, a different ask', m: 3 });
  out.push({ k: 'prove', n: 'Prove it', t: (L.qs || []).length ? 'Quick questions, like the test. Then the job counts' : 'Show you can do it. Then the job counts', m: 2, last: 1 });
  return out; }
const doneAll = (L) => !!lab()[L.id];
const isDone = (L, i) => doneAll(L) || !!J(L.id).d[i];
const nextOf = (L) => { const lv = levelsOf(L); const i = lv.findIndex((_, k) => !isDone(L, k)); return i < 0 ? -1 : i; };

// ===== the trail (a Duolingo style path, drawn by trail.js). One panel at a time, anyone can use it =====
const tcss = document.createElement('style');
tcss.textContent = `.lvtr{position:fixed;inset:0;z-index:30;background:#f6f1f9;display:flex;flex-direction:column}.lvtr-in{flex:1;min-height:0;width:100%;max-width:760px;margin:0 auto;background:#fff}.lvtr-ft{flex:none;display:flex;gap:8px;justify-content:center;flex-wrap:wrap;padding:8px 10px calc(8px + env(safe-area-inset-bottom));width:100%;max-width:760px;margin:0 auto;background:#fff}.lvtr-ft button{min-height:48px;padding:0 20px;border-radius:24px;border:3px solid #6E2585;background:#fff;color:#6E2585;font:inherit;font-weight:800;cursor:pointer}@media (max-height:420px){.lvtr-ft{padding:4px 10px}.lvtr-ft button{min-height:38px;font-size:14px}}
.lvtr-sp{position:relative;width:100%;min-height:150px;overflow:hidden;background:#fff;border-radius:18px}.lvtr-short .lvtr-say{max-height:3.6em;overflow-y:auto;overscroll-behavior:contain}`;
document.head.append(tcss);
let TR = null;
const who2 = (h) => { if (!h) return null; if (typeof h === 'object') return h; const c = G.CH[h]; return c ? { name: c.n, img: 'img/' + c.s + '.webp' } : null; };
function trail(o) { o = o || {}; if (TR) TR.close();
  const C = K.C; if (o.scene && C && C.open && C.panel && C.speech) { const t = scened(o, C); if (t) return t; }
  if (document.body.classList.contains('hoon') && K.C) K.C.shut(); else if (G.close) G.close();
  const box = document.createElement('div'), inn = document.createElement('div'); box.className = 'lvtr'; inn.className = 'lvtr-in'; box.append(inn); document.body.append(box);
  let t = null; const close = () => { if (!box.isConnected) return; if (t) t.close(); box.remove(); removeEventListener('keydown', key, true); if (TR && TR.box === box) TR = null; };
  const leave = (f) => () => { close(); if (f) f(); };
  const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); leave(o.back)(); } else if (/^Arrow|^[wasd ]$/i.test(e.key)) e.stopPropagation(); };
  addEventListener('keydown', key, true);
  if ((o.foot || []).length) { const ft = document.createElement('div'); ft.className = 'lvtr-ft'; o.foot.forEach((f) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = f.label; b.onclick = leave(f.go); ft.append(b); }); box.append(ft); }
  const units = (o.units || []).map((u) => Object.assign({}, u, { guide: typeof u.guide === 'function' ? leave(u.guide) : undefined, nodes: (u.nodes || []).map((n) => Object.assign({}, n, { go: n.go ? leave(n.go) : undefined })) }));
  t = TRAIL.draw(inn, { title: o.title || '', host: who2(o.host) || { name: '' }, units, back: leave(o.back), split: !!o.split });
  TR = { box, close }; return TR; }
const wrap = (o, leave) => (o.units || []).map((u) => Object.assign({}, u, { guide: typeof u.guide === 'function' ? leave(u.guide) : undefined, nodes: (u.nodes || []).map((n) => Object.assign({}, n, { go: n.go ? leave(n.go) : undefined })) }));
// the scene and the host's words on top (the lesson screen itself), the split trail in the panel under them
function scened(o, C) {
  let t = null, gone = false, cv = null, ho = null, sp = null, raf = 0;
  const close = () => { if (gone) return; gone = true; if (t) t.close(); removeEventListener('keydown', key, true); removeEventListener('resize', soon); cancelAnimationFrame(raf);
    if (cv) { cv.style.maxHeight = ''; cv.style.objectFit = ''; cv.style.display = ''; } if (ho) ho.classList.remove('lvtr-short'); if (sp && sp.isConnected) sp.remove(); if (TR && TR.close === close) TR = null; };
  const leave = (f) => () => { close(); if (f) f(); };
  const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); leave(o.back)(); } else if (/^Arrow|^[wasd ]$/i.test(e.key)) e.stopPropagation(); };
  o.scene.open(leave(o.back));
  C.panel(`<div class="lvtr-say">${C.speech(o.scene.host, esc(o.scene.say || ''))}</div><div class="lvtr-sp"></div>`);
  sp = $('.lvtr-sp'); if (!sp) { gone = true; return null; }
  ho = sp.closest('#ho') || $('#ho') || sp.parentElement; cv = $('canvas', ho);
  // how much room is left under the words. Too little: the scene gets smaller, then goes, and only then do we scroll down to it
  function fit() { if (gone) return; const H = innerHeight, short = H < 420; ho.classList.toggle('lvtr-short', short);
    const MIN = short ? 150 : Math.round(Math.max(260, Math.min(440, H * 0.5))), room = () => H - sp.getBoundingClientRect().top - 4;
    sp.style.height = `${MIN}px`; if (cv) { cv.style.maxHeight = ''; cv.style.objectFit = ''; cv.style.display = ''; }
    let r = room();
    if (r < MIN && cv) { const ch = cv.getBoundingClientRect().height, want = ch - (MIN - r); if (want < 70) cv.style.display = 'none'; else { cv.style.maxHeight = `${Math.floor(want)}px`; cv.style.objectFit = 'contain'; } r = room(); }
    if (r >= MIN) sp.style.height = `${Math.floor(r)}px`; else sp.scrollIntoView({ block: 'end' }); }
  const soon = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fit); };
  addEventListener('keydown', key, true); addEventListener('resize', soon); fit();
  t = TRAIL.draw(sp, { title: o.title || '', host: who2(o.host) || { name: '' }, units: wrap(o, leave), back: leave(o.back), split: true,
    foot: (o.foot || []).map((f) => ({ label: f.label, go: leave(f.go) })) });
  soon(); TR = { box: sp, close }; return TR; }

const ICON = { idea: 'bulb', try: 'magnify', use: 'chat', g1: 'hammer', g2: 'gear', prove: 'trophy', play: 'star' };
// the lesson screen's top: the place and its host, the same in the path and in a level
const stage = (L) => K.stage({ box: L.box || [250, 0, 500, 420], draw(c, vv) { if (L.idle) L.idle(c, vv, window.LCARD); else { D.shadow(c, 500, 432, 90); const P = LAB.PLACES[L.place]; D.pic(c, host(L), 500, (P && P.foot) || 640, (P && P.h) || 560); } } });
function chest(L) { const j = J(L.id); if (j.chest) return path(L.id); const g = window.EARN ? EARN(5, 1) : 5; j.chest = 1; S.gems += g; G.save(); if (G.sfx) G.sfx('build'); path(L.id); try { G.confetti(); } catch (e) {} G.toast(`The chest had ${g} gem${g === 1 ? '' : 's'} in it`); }
let gbH = null;
function guide(L) { const o = G.over(`<h2>${esc(L.n)}: the guidebook</h2>${(L.cards || []).map((c) => `<h3>${esc(c.h)}</h3>${c.idea ? `<p>${c.idea}</p>` : ''}${c.ex ? `<p>${c.ex}</p>` : ''}${c.tip ? `<p><small>${c.tip}</small></p>` : ''}`).join('')}<p class="labbar"><button class="btn y" id="lvgb">Back to the levels</button></p>`); o.scrollTop = 0;
  // Year 7 rewrites the words in this box a moment later, so listen on the box, not the button
  if (gbH) gbH.o.removeEventListener('click', gbH.f); gbH = { o, f: (e) => { if (!e.target.closest || !e.target.closest('#lvgb')) return; o.removeEventListener('click', gbH.f); gbH = null; path(L.id); } }; o.addEventListener('click', gbH.f); }

// ===== the path for one job =====
function path(id, place) { const L = find(id); if (!L) return; window.LABNOW = L.id; /* so daily.js counts the time for its subject */ K.boot(); K.use(L);
  const lv = levelsOf(L), j = J(L.id), P = LAB.PLACES[L.place] || {};
  const nodes = lv.map((v, i) => ({ id: 'l' + i, name: v.n, text: v.t, mins: v.m, icon: ICON[v.k] || 'star', done: isDone(L, i), locked: '', go: () => play(L, i) }));
  const two = isDone(L, Math.min(1, lv.length - 1));
  nodes.splice(Math.min(2, nodes.length), 0, { id: 'chest', name: 'Treasure chest', text: 'Something shiny inside. It only opens once.', icon: 'chest', done: !!j.chest, locked: two ? '' : 'Finish level 2 first.', go: () => chest(L) });
  const nx = nextOf(L), say = nx < 0 ? `That's every level of ${L.n}. Have another go at any of them.` : nx === 0 ? `${L.n}: ${lv.length} short levels, a few minutes each. Stop after any of them.` : `Welcome back. ${lv[nx].n} is next.`;
  return trail({ title: P.n || L.n, host: host(L), back: () => LAB.menu(L.place), foot: [{ label: 'Play it all in one go', go: () => LAB.run(L.id) }],
    scene: { host: host(L), say, open: (back) => { K.C.open(L.n, 'Levels', back); stage(L); } },
    units: [{ id: L.id, title: L.n, note: L.sub || `${lv.length} short levels. Stop after any of them.`, guide: (L.cards || []).length ? () => guide(L) : undefined, nodes }] }); }

// ===== playing one level =====
const SEEN = {};
const seenOf = (L) => SEEN[L.id] || (SEEN[L.id] = Object.assign({}, J(L.id).seen || {}));
function mark(L, i, r = 0, a = 0) { const j = J(L.id); j.d[i] = 1; j.r += r; j.a += a; if (SEEN[L.id]) j.seen = SEEN[L.id]; G.save(); }
function after(L, i) { const C = K.C; C.snd('build'); path(L.id); G.toast(`Level ${i + 1} done`); }
async function play(L, i) { const lv = levelsOf(L), v = lv[i]; if (!v) return path(L.id); window.LABNOW = L.id; K.boot(); K.use(L); const C = K.C;
  C.open(L.n, `Level ${i + 1} of ${lv.length}: ${v.n}`, () => path(L.id)); const run = C.run;
  stage(L);
  // the last level finishes the job the normal way, with everything right so far added in
  const last = (r, a) => { const j = J(L.id), R = j.r + r, A = j.a + a; mark(L, i); j.r = 0; j.a = 0; G.save(); return K.finish(L, R, Math.max(1, A)); };
  const fin = (r, a) => { if (C.run !== run) return; mark(L, i, r, a); after(L, i); };
  if (v.k === 'idea') { await C.warmup('lab_' + L.id); if (C.run !== run) return; await C.learn('lab_' + L.id, host(L), L.cards || [], true); if (C.run !== run) return; return fin(0, 0); }
  if (v.k === 'play') { await L.play(L); if (C.run === run || doneAll(L)) mark(L, i); return; }
  if (L.items) { if (v.k === 'try') return K.itemLab(L, { part: 'try', seen: seenOf(L), fin: () => fin(0, 0) });
    return K.itemLab(L, { seen: seenOf(L), jobs: K.turn(L, 'job', L.jobs, 1), fin: v.last ? last : fin }); }
  const each = L.each || 2;
  if (v.k === 'g1') return K.goalLab(L, { part: 'try', goals: K.turn(L, 'goal', L.goals, 1), fin });
  if (v.k === 'g2') return K.goalLab(L, { part: 'use', goals: K.turn(L, 'goal', L.goals, each - 1), fin });
  return K.goalLab(L, { goals: [], fin: last }); }

// ===== the way in. Leave it as it was if someone has already wrapped it =====
LAB.spot = ((was) => (place, job) => { const L = find(job); if (!L) return was && was(place, job); return path(job, place); })(LAB.spot);

// ===== Pip's menu board =====
const PIPB = [
  { id: 'prep', n: 'Your orders', t: 'Work it out, cut, weigh', pic: 'k_scale', go: () => HO.prepRun() },
  { id: 'quick', n: 'Quick bake', t: 'Scale a recipe, then bake it', pic: 'k_scones', go: () => G.startBake() },
  { id: 'shift', get n() { return S.shift ? `Back to the pancakes (${S.shift.n} people)` : 'Pancake shift'; }, t: 'Big orders at the stove', pic: 'k_pancakes', go: () => (S.shift ? (S.shift.stage === 'cook' ? G.shiftCook() : G.shiftMix ? G.shiftMix() : G.shiftStart()) : G.shiftStart()) },
  { id: 'jar', n: 'Problem jar', t: 'Harder, up to 15 gems', pic: 'fd_jar', go: () => HO.jar() },
  { id: 'cafe', n: 'Bakery workshop', t: 'Just play (20 gems)', pic: 'k_ccake', go: () => HO.cafe() },
];
const PIPSAY = ["Darling! Pick something off the board. The yellow one's my suggestion.", 'Back again! What are we making today?', "My head's spinning with orders. Pick one, any one."];
function pipNext() { const u = (SV().pip = SV().pip || {}); if (S.shift) return 'shift'; const fresh = PIPB.find((b) => !u[b.id]); if (fresh) return fresh.id; return PIPB.slice().sort((a, b) => (u[a.id] || 0) - (u[b.id] || 0))[0].id; }
function board() { const nx = pipNext(), u = (SV().pip = SV().pip || {});
  const o = G.over(`<div class="pipbh"><img src="img/pip.webp" alt=""><p>${PIPSAY[Math.floor(Math.random() * PIPSAY.length)]}</p></div><div class="pipb">${PIPB.map((b) => `<button data-b="${b.id}" class="${b.id === nx ? 'nx' : ''}"><img src="img/${b.pic}.webp" alt=""><b>${esc(b.n)}</b><small>${esc(b.t)}</small></button>`).join('')}</div><p class="labbar"><button class="btn alt" id="pipx">Later</button></p>`); o.scrollTop = 0;
  o.querySelectorAll('[data-b]').forEach((e) => (e.onclick = () => { const b = PIPB.find((x) => x.id === e.dataset.b); u[b.id] = Date.now(); G.save(); G.close(); b.go(); })); o.querySelector('#pipx').onclick = G.close; return o; }
// mid-bake she says what she needs next, as before
const midBake = () => { const k = G.K; return k && k.stage && k.stage !== 'done' ? k : null; };
// handson.js puts its own Pip in a moment after loading, so wait for it or its long list wins
const pipIn = setInterval(() => { if (!window.HO || !HO.ready) return; clearInterval(pipIn); const was = G.TALK.pip; G.TALK.pip = (n) => { if (!window.HO || !HO.jar) return was && was(n); const k = midBake();
  if (k) return G.say('pip', null, `We're mid-bake, darling! Next I need the ${k.stage === 'oven' ? 'oven' : (k.R && k.R.ing[k.step] || ['next thing'])[0]}. Your order's pinned top-left, and press N for your notepad.`, [{ t: 'On it', f: G.close }, { t: 'Start a different recipe', f: () => G.startBake() }, { t: 'Something else', f: board }]);
  board(); }; }, 60);
// the board on the kitchen wall, by the fridge
if (G.ROOMS && G.ROOMS.kitchen && window.HO) { const R = G.ROOMS.kitchen; R.furn.push({ s: 'chalk', x: 640, y: 362, sh: 70, cw: 22, cd: 12 }); R.spots.push({ id: 'pipboard', x: 640, y: 386, name: "Pip's menu board", go: board }); }

// ===== too many choices: three, "More choices", and the goodbye =====
const MAX = 5, KEEP = 3;
let busy = false;
function tidy() { const box = $('#dlg .chs'), dlg = $('#dlg'); if (!box || busy || !dlg || dlg.classList.contains('story') || box.dataset.lvopen) return;
  const all = [...box.querySelectorAll(':scope > .ch')]; if (all.length <= MAX) return;
  busy = true; const extra = all.slice(KEEP, -1), more = document.createElement('button'); more.className = 'ch lvmore'; more.innerHTML = '<b></b>'; more.append(`More choices (${extra.length})`);
  extra.forEach((e) => e.remove()); box.insertBefore(more, all[all.length - 1]);
  const num = () => box.querySelectorAll(':scope > .ch').forEach((e, i) => { const b = e.querySelector('b'); if (b) b.textContent = i + 1; }); num();
  more.onclick = () => { busy = true; box.dataset.lvopen = 1; extra.forEach((e) => box.insertBefore(e, more)); more.remove(); num(); open1 = box.firstElementChild; busy = false; };
  busy = false; }
// a new list (the box emptied and filled again) starts folded again
let open1 = null;
{ const box = $('#dlg .chs'); if (box && window.MutationObserver) new MutationObserver(() => { if (busy) return; if (box.dataset.lvopen && box.firstElementChild !== open1) delete box.dataset.lvopen; Promise.resolve().then(tidy); }).observe(box, { childList: true }); }

window.LEVELS = { path, play, levelsOf, board, tidy, nextOf, trail };
})();
