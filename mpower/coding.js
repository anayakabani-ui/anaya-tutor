/* The Computing island's entry jobs, Year 7 only (26 Dec 2026, Salman Kabani). Three things to program with snap-together blocks. The game runs
   the program and checks what it DOES, so any program that works passes. All three done = the architects say yes, and then their flight gets delayed.
   The island itself isn't here yet. When it's built: CODEI.worthy() says if it can open, and CODEI.steer() is the crane code she wrote.
   Saved in S.code: d1 to d3 = done, p1 to p3 = the programs as text (text so that syncing never mixes two programs up), won = when she got in. */
(() => {
if (!window.Y7 || !window.LAB) return;
const G = window.__G, S = G.S, D = LAB.d, { rr, circ, oval, poly, line } = D, KIT = LAB.kit, INK = D.INK;
S.code = S.code || {}; const M = () => (S.code = S.code || {});
let C = null;
const FLAG = '<svg width="15" height="17" viewBox="0 0 15 17" style="vertical-align:-2px"><path d="M2 1v15" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M3 2c4-2 6 2 11 0v7c-5 2-7-2-11 0Z" fill="#2f9e4f"/></svg>';
// ===== the blocks: words, choices, first choice, colour. kids = other blocks go inside =====
const B = {
  flag: { t: `when ${FLAG} clicked`, c: 'ev', hat: 1 }, key: { t: 'when {} arrow pressed', v: ['up', 'down', 'left', 'right'], d: 'up', c: 'ev', hat: 1 },
  move: { t: 'move {} steps', v: [10, 50, 100, 150, 200], d: 10, c: 'mo' }, tr: { t: 'turn right {} degrees', v: [30, 45, 60, 90, 180], d: 45, c: 'mo' }, tl: { t: 'turn left {} degrees', v: [30, 45, 60, 90, 180], d: 45, c: 'mo' },
  dx: { t: 'change x by {}', v: [-50, -10, 0, 10, 50], d: 0, c: 'mo' }, dy: { t: 'change y by {}', v: [-50, -10, 0, 10, 50], d: 0, c: 'mo' }, top: { t: 'send the brick back up', c: 'mo' },
  rep: { t: 'repeat {}', v: [2, 3, 4, 5, 10], d: 10, c: 'co', kids: 1 }, ever: { t: 'forever', c: 'co', kids: 1 }, if: { t: 'if touching {} then', v: ['the edge', 'a brick'], d: 'the edge', c: 'co', kids: 1 },
  set: { t: 'set score to {}', v: [0, 1, 10], d: 10, c: 'va' }, chg: { t: 'change score by {}', v: [-1, 1, 10], d: 10, c: 'va' } };
const COL = { ev: ['#FFCB05', INK], mo: ['#6E2585', '#fff'], co: ['#1f7a6d', '#fff'], va: ['#b9520f', '#fff'] };
const make = (op) => { const b = B[op], n = { op }; if (b.v) n.v = b.d; if (b.kids || b.hat) n.k = []; return n; };
const walk = (L, f) => L.forEach((n) => { f(n); if (n.k) walk(n.k, f); });
const uses = (L, op) => { let r = 0; walk(L, (n) => { if (n.op === op) r = 1; }); return !!r; };
const inside = (L, a, b) => { let r = 0; walk(L, (n) => { if (n.op === a && uses(n.k, b)) r = 1; }); return !!r; };
// ===== running a program. It hands back control after every move ('act') and every time round a loop ('loop') =====
function* exec(L, w) { for (const n of L) { w.at = n; const v = n.v; switch (n.op) {
  case 'move': w.x += Math.cos(w.d * Math.PI / 180) * v; w.y += Math.sin(w.d * Math.PI / 180) * v; w.go.push([w.x, w.y, v, w.d]); yield 'act'; break;
  case 'tr': w.d -= v; yield 'act'; break; case 'tl': w.d += v; yield 'act'; break;
  case 'dx': w.x += v; yield 'act'; break; case 'dy': w.y += v; yield 'act'; break;
  case 'top': w.sent++; w.up && w.up(); break; case 'set': w.score = v; break; case 'chg': w.score += v; break;
  case 'rep': for (let i = 0; i < v; i++) { yield* exec(n.k, w); yield 'loop'; } break;
  case 'ever': for (;;) { yield* exec(n.k, w); yield 'loop'; }
  case 'if': if (w.touch && w.touch(v)) yield* exec(n.k, w); break; } } }
const world = (o) => ({ x: 0, y: 0, d: 0, go: [], score: 0, sent: 0, ...o });
const drain = (g, stop, n = 300) => { let r; while (n-- && !(r = g.next()).done) if (stop && r.value === stop) return r; return r || { done: true }; };
const hats = (P, op, v) => P.filter((n) => n.op === op && (v === undefined || n.v === v));
const EDGE = [240, 170];
// ===== the three checks: '' = right, or what went wrong (what it did, never the answer) =====
function check1(P) { const w = world({ x: -75, y: 0 }), h = hats(P, 'flag')[0]; if (!h || !h.k.length) return 'The drone hasn\'t moved. There\'s nothing under the flag yet.';
  const g = exec(h.k, w); for (let i = 0; i < 300; i++) { if (g.next().done) break; if (Math.abs(w.x) > EDGE[0] || Math.abs(w.y) > EDGE[1]) return 'It flew right off the plans. Either the walls are too long, or it isn\'t coming back round.'; }
  const W = []; for (const [, , v, d] of w.go) { const a = ((d % 360) + 360) % 360, l = W[W.length - 1]; if (l && l.a === a) l.v += v; else W.push({ a, v }); }
  if (!W.length) return 'It spun round, but it never went anywhere, so there\'s no line.'; if (W.length < 2) return 'That\'s one long wall. It never turned a corner.';
  const T = W.slice(1).map((q, i) => (((q.a - W[i].a) % 360) + 540) % 360 - 180); if (T.some((t) => Math.abs(t) !== 90)) return `Those corners aren't square. It turned ${Math.abs(T.find((t) => Math.abs(t) !== 90))} degrees at one of them.`;
  if (T.some((t) => t !== T[0])) return 'It turned one way and then the other, so it wiggled off instead of coming back round.'; if (W.length < 4) return `That's ${W.length} walls. The rain's going to get in.`;
  if (W.some((q) => q.v !== W[0].v)) return 'The walls aren\'t all the same length, so it\'s not a square.'; if (!inside(P, 'rep', 'move')) return 'It IS a square. But you\'ve written the same thing out again and again. Can a loop do that for you?'; return ''; }
function check2(P) { const press = (v) => { const w = world({}); for (const h of hats(P, 'key', v)) drain(exec(h.k, w)); return w; };
  if (!P.length) return 'I pressed both arrows. Nothing happened. There\'s no code in it yet.';
  for (const [v, s] of [['right', 1], ['left', -1]]) { if (!hats(P, 'key', v).length) return `I pressed the ${v} arrow and nothing happened. Nothing's listening for it.`; const w = press(v); if (w.y) return `I pressed ${v} and the bucket went ${w.y > 0 ? 'up' : 'down'}. x is the one that goes across.`; if (!w.x) return `It heard the ${v} arrow, but the bucket stayed where it was.`; if (Math.sign(w.x) !== s) return `I pressed ${v} and it went ${s > 0 ? 'left' : 'right'}! Look at the number.`; } return ''; }
function check3(P) { const H = hats(P, 'flag'); if (!H.length || !H.some((h) => h.k.length)) return 'I pressed the flag and nothing started.';
  let on = 0; const w = world({ score: 7, touch: (v) => v === 'a brick' && !!on, up() { on = 0; } }), g = H.map((h) => exec(h.k, w)), tick = (n) => { const L = []; for (let i = 0; i < n; i++) { g.forEach((q) => drain(q, 'loop')); L.push(w.score); } return L; };
  const a = tick(12); if (a[11] !== a[6]) return 'The score was changing before I\'d caught anything. It should only change when a brick\'s in the bucket.';
  if (a[11] === 7) return 'I finished the last game on 7, and this one started on 7 as well. That\'s cheating.'; if (a[11] !== 0) return `The game started with the score on ${a[11]}.`;
  let wrong = 0; walk(P, (n) => { if (n.op === 'if' && n.v !== 'a brick') wrong = 1; });
  w.sent = 0; on = 1; const b = tick(1)[0], c = tick(6)[5]; if (b === 0 && c === 0) { if (wrong) return 'I caught a brick and nothing happened. It\'s checking for the edge, not for bricks.'; if (!uses(P, 'if')) return 'I caught a brick and it didn\'t notice. How does it know when there\'s one in the bucket?'; if (!uses(P, 'ever')) return 'I caught a brick and nothing happened. It only checked right at the start, then it stopped looking.'; if (!uses(P, 'chg')) return 'It saw the brick, but the score didn\'t move.'; if (!inside(P, 'if', 'chg')) return 'I caught a brick and the score didn\'t move.'; return 'The score went back to 0 straight away. Something keeps resetting it.'; }
  if (inside(P, 'ever', 'set')) return 'I got a point, and then it went back to 0. Something keeps resetting it.'; if (!w.sent) return `One brick, and it counted it ${c > 1 || c < -1 ? 'over and over' : 'once'}. It's still sitting in the bucket.`; if (c !== 1) return `One brick gave me ${c} point${Math.abs(c) === 1 ? '' : 's'}. It should be 1.`;
  tick(3); on = 1; tick(3); if (w.score !== 2) return 'It counted the first brick and then ignored the second one.'; return ''; }

// ===== drawing. The stage is 480 by 360 with 0, 0 in the middle and y going up, same as the one at school =====
const BOX = [-256, -196, 512, 392];
function paper(c, v, sky) { c.fillStyle = sky ? '#cfeafa' : '#e4eefb'; c.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); if (sky) { for (const [x, y, s] of [[-170, -130, 1], [120, -150, .8], [30, -60, .6], [230, -70, .9]]) { oval(c, x, y, 46 * s, 15 * s, '#fff'); oval(c, x + 16 * s, y - 11 * s, 26 * s, 16 * s, '#fff'); } c.fillStyle = '#8fbf5e'; c.fillRect(v.x0, 168, v.x1 - v.x0, v.y1 - 168); c.fillStyle = '#a9d376'; c.fillRect(v.x0, 168, v.x1 - v.x0, 9); return; }
  c.fillStyle = '#d3e2f6'; for (let x = Math.ceil(v.x0 / 50) * 50; x < v.x1; x += 50) c.fillRect(x - 1, v.y0, 2, v.y1 - v.y0); for (let y = Math.ceil(v.y0 / 50) * 50; y < v.y1; y += 50) c.fillRect(v.x0, y - 1, v.x1 - v.x0, 2); }
function drone(c, x, y, d, t) { c.save(); c.translate(x, -y + Math.sin(t / 14) * 1.5); c.rotate(-d * Math.PI / 180); for (const [a, b] of [[-15, -17], [15, -17], [-15, 17], [15, 17]]) { line(c, [[0, 0], [a, b]], '#5b6b78', 5); oval(c, a, b, 13, 4 + Math.abs(Math.sin(t / 2 + a)) * 7, 'rgba(110,37,133,.28)'); circ(c, a, b, 3.5, '#5b6b78'); } rr(c, -17, -11, 34, 22, 9, '#6E2585'); poly(c, [[15, -8], [27, 0], [15, 8]], '#FFCB05'); circ(c, 6, 0, 5, '#fff'); circ(c, 7.5, 0, 2.6, INK); c.restore(); }
function brick(c, x, y) { rr(c, x - 19, y - 9, 38, 20, 4, '#d9653b'); rr(c, x - 14, y - 14, 11, 7, 2, '#e88058'); rr(c, x + 3, y - 14, 11, 7, 2, '#e88058'); }
function crane(c, x, v) { c.fillStyle = '#e0a21b'; c.fillRect(v.x0, -176, v.x1 - v.x0, 12); c.fillStyle = '#FFCB05'; c.fillRect(v.x0, -176, v.x1 - v.x0, 6); rr(c, x - 20, -181, 40, 24, 7, '#6E2585'); line(c, [[x - 9, -158], [x - 9, 112]], '#5b6b78', 2.5); line(c, [[x + 9, -158], [x + 9, 112]], '#5b6b78', 2.5); line(c, [[x - 9, 104], [x - 30, 122]], '#5b6b78', 3); line(c, [[x + 9, 104], [x + 30, 122]], '#5b6b78', 3); poly(c, [[x - 38, 120], [x + 38, 120], [x + 28, 162], [x - 28, 162]], '#6E2585'); rr(c, x - 42, 115, 84, 10, 5, '#8a4fa5'); }
function sign(c, v, t) { c.font = '700 20px Flex,"Segoe UI",Arial,sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; const w = c.measureText(t).width; rr(c, -232, -150, w + 26, 34, 10, '#fff'); c.fillStyle = INK; c.fillText(t, -219, -132); }

// ===== the three jobs =====
const JOBS = [
  { id: 1, who: 'archie', n: 'The drawing drone', sub: 'Make it draw a floor plan', set: ['flag', 'move', 'tr', 'tl', 'rep'], start: () => [make('flag')], go: 'Run it', check: check1,
    say: 'Our drone paints a line wherever it flies. Program it to draw a <b>square room</b>. And use a <b>loop</b>, please. Nobody here likes writing the same thing four times.',
    hint: ['Walk it in your head. You go along one wall, and then what do you do at the corner?', 'Every wall is the same two blocks. So how many times do they need to happen?', 'A corner of a square is a right angle. Check the number in your turn block.'],
    yes: 'That\'s a room! Four walls, four right angles, and you only wrote it once.', wow: 'Change the number of steps and you\'ve got a bigger house. Same code.' },
  { id: 2, who: 'ken', n: 'The crane', sub: 'Make it move when you press the arrows', set: ['key', 'dx', 'dy'], start: () => [], go: 'Show Ken', check: check2,
    say: 'I\'ve got a crane and no way to steer it. When I press the <b>right arrow</b>, the bucket goes <b>right</b>. <b>Left arrow, left.</b> That\'s it. That\'s the job.',
    hint: ['Each arrow needs its own "when" block. How many arrows does Ken want?', 'Going across is x. Going up and down is y.', 'Going right makes x bigger. So what kind of number takes you left?'],
    yes: 'Right goes right. Left goes left. You\'d be amazed how many people get that backwards.', wow: 'Every game you\'ve ever steered has something like this in it.' },
  { id: 3, who: 'rosa', n: 'The brick counter', sub: 'Turn the crane into a game', set: ['flag', 'ever', 'rep', 'if', 'set', 'chg', 'top'], start: () => [], go: 'Show Rosa', check: check3,
    say: 'Bricks fall, your crane catches them, and I want a <b>score</b>! It starts at <b>0</b> every game. Catch a brick, get <b>1 point</b>, and the brick goes <b>back up</b> so I can catch another. Your steering\'s already in.',
    hint: ['Some of it happens once, at the start. Some of it has to keep happening the whole game. Which is which?', 'A program only looks once unless you tell it to keep looking.', 'Two things happen when a brick\'s caught, and only then. So where do those two blocks go?', 'The score block goes first, above the loop. If it\'s inside, it\'ll keep going back.'],
    yes: 'IT COUNTS! Zero at the start, one for every brick, and it never gets bored of checking!', wow: 'Loop, if, score. That\'s the inside of nearly every catching game there is, and you just made one.' }];
const prog = (i) => { try { const p = JSON.parse(M()['p' + i] || ''); if (Array.isArray(p)) return p; } catch (e) { /* nothing yet */ } return JOBS[i - 1].start(); };
const steer = () => prog(2), done = () => JOBS.filter((j) => M()['d' + j.id]).length, worthy = () => done() === 3;

// ===== the editor =====
const css = document.createElement('style'); css.textContent = `
.cdp{background:#f6f1fa;border-radius:14px;padding:9px;margin:7px 0}.cdb{display:flex;align-items:center;gap:6px;width:fit-content;max-width:100%;border-radius:10px;padding:0 9px;min-height:40px;margin:3px 0;font:700 15.5px/1.2 inherit;font-family:inherit;cursor:pointer;border:0;text-align:left}.cdb.sel{outline:3px solid ${INK};outline-offset:1px}.cdb.run{outline:4px solid #FFCB05}
.cdb select{font:700 15.5px inherit;font-family:inherit;color:${INK};background:#fff;border:0;border-radius:99px;height:30px;padding:0 6px;cursor:pointer}.cdk{border-left:10px solid;border-radius:0 0 0 10px;padding:1px 0 1px 7px;margin:-6px 0 0}.cdh{padding:1px 0 1px 0}.cde{height:13px;width:120px;border-radius:0 8px 8px 10px;margin:-1px 0 5px;position:relative;cursor:pointer;border:0;padding:0;display:block}.cde:after{content:"";position:absolute;inset:-8px -20px -10px 0}
.cdi{height:9px;border-radius:9px;background:#FFCB05;box-shadow:0 0 0 2px ${INK};width:130px;margin:7px 2px}.cdn{color:#5d4d6d;font-size:14.5px;margin:4px 2px}.cdt{display:flex;gap:6px;margin:6px 0 2px}.cdt button{border:0;border-radius:10px;background:#fff;box-shadow:inset 0 0 0 2px #BDABCC;font:700 14.5px inherit;font-family:inherit;color:${INK};min-height:38px;padding:0 12px;cursor:pointer}.cdt button:disabled{opacity:.4}
.cda{display:flex;gap:6px;flex-wrap:wrap}.cda .cdb{margin:0}.cds{display:flex;gap:8px}.cds button{flex:1;min-height:50px;border:0;border-radius:12px;background:#F3EAF8;color:#6E2585;font:700 17px inherit;font-family:inherit;touch-action:none;user-select:none;-webkit-user-select:none;cursor:pointer}.cds button.on{background:#FFCB05;color:${INK}}
.cdf{scroll-margin-bottom:76px}#ho .cdbar{position:sticky;bottom:-16px;background:#fff;margin:4px -4px -16px;padding:6px 4px 16px;z-index:2}@media (min-width:900px) and (min-height:521px){.cdw{display:grid;grid-template-columns:1fr 1fr;gap:16px}}
@media (max-height:520px) and (min-aspect-ratio:1/1){.cdb{min-height:34px;font-size:14.5px}.cdb select{height:27px}.cds button{min-height:40px}}`; document.head.append(css);
const face = (n, live) => { const b = B[n.op]; if (!b.v) return b.t; return b.t.replace('{}', live ? `<select data-v aria-label="${b.t.replace(/<.*?>|\{\}/g, '').trim()}">${b.v.map((v) => `<option${v === n.v ? ' selected' : ''}>${v}</option>`).join('')}</select>` : `<span style="background:rgba(255,255,255,.92);color:${INK};border-radius:99px;padding:1px 8px">${n.v}</span>`); };
const paint = (n) => { const [a, b] = COL[B[n.op].c]; return `background:${a};color:${b}`; };
let ED = null; // what's being written: P = program, sel = picked block, into = the list new blocks go in, i = where in it
const find = (L, id) => { for (let i = 0; i < L.length; i++) { if (L[i]._ === id) return { L, i, n: L[i] }; if (L[i].k) { const r = find(L[i].k, id); if (r) return r; } } return null; };
let ids = 0; const tag = (P) => { walk(P, (n) => { if (!n._) Object.defineProperty(n, '_', { value: ++ids, writable: true }); }); return P; };
function code() { const gap = '<div class="cdi"></div>', list = (L) => { let h = ''; L.forEach((n, i) => { if (ED.into === L && ED.i === i) h += gap; h += block(n); }); if (ED.into === L && ED.i >= L.length) h += gap; return h; };
  const block = (n) => { const b = B[n.op], bar = `<div class="cdb${ED.sel === n._ ? ' sel' : ''}" data-n="${n._}" role="button" tabindex="0" style="${paint(n)}">${face(n, 1)}</div>`; if (b.hat) return `<div style="margin-bottom:12px">${bar}<div class="cdh">${list(n.k)}</div></div>`; if (!b.kids) return bar; const c = COL[b.c][0]; return `${bar}<div class="cdk" style="border-color:${c}">${list(n.k)}${n.k.length || ED.into === n.k ? '' : '<p class="cdn">Nothing inside yet</p>'}</div><button class="cde" data-end="${n._}" style="background:${c}" aria-label="Add after this loop"></button>`; };
  return ED.P.length ? ED.P.map(block).join('') : '<p class="cdn">No blocks yet. Every program needs something to start it, so begin with a yellow one.</p>'; }
const keep = () => { M()['p' + ED.job.id] = JSON.stringify(ED.P); G.save(); };
const aim = (L, i) => { ED.into = L; ED.i = i; };
const last = () => { const h = ED.P[ED.P.length - 1]; if (h) aim(h.k, h.k.length); else aim(null, 0); };
function show(fb) { const J = ED.job, r = C.root.querySelector('#hopan'), y = r.scrollTop; if (fb !== undefined) ED.fb = fb; tag(ED.P); const f = ED.sel && find(ED.P, ED.sel);
  C.panel(`${ED.said ? `<details class="cdn"><summary style="cursor:pointer;font-weight:700;color:#6E2585">What was the job?</summary><p>${J.say}</p></details>` : C.speech(J.who, J.say, '')}
${J.id === 1 ? '' : `<div class="cds"><button data-k="left" aria-label="Left arrow">◀ Left</button>${J.id === 3 ? `<button data-flag style="background:#e4f6dc;color:${INK}">${FLAG} Start</button>` : ''}<button data-k="right" aria-label="Right arrow">Right ▶</button></div>`}
<div class="cdw"><div><div class="cdp" id="cdcode">${code()}</div>${f ? `<div class="cdt"><button data-up ${f.i && !B[f.n.op].hat ? '' : 'disabled'}>Up</button><button data-dn ${f.i < f.L.length - 1 && !B[f.n.op].hat ? '' : 'disabled'}>Down</button><button data-del>Take it out</button></div>` : ''}</div><div><p class="cdn">Tap a block to add it at the yellow line. Tap one in your program to move it, or to add after it.</p><div class="cda">${J.set.map((op) => `<button class="cdb" data-add="${op}" style="${paint({ op })}">${face(make(op))}</button>`).join('')}</div></div></div>
<div class="hf cdf">${ED.fb || ''}</div><div class="hbar cdbar"><button class="hbt g" data-h>${ED.hint ? 'Another hint' : 'Hint'}</button><button class="hbt y" data-go>${J.go}</button></div>`); r.scrollTop = y; wire(); }
function wire() { const J = ED.job, on = (s, f) => KIT.btn(s, f), edit = () => { ED.said = 1; ED.fb = ''; halt(); keep(); show(); };
  on('[data-n]', (b) => { const f = find(ED.P, +b.dataset.n); if (!f) return; ED.sel = ED.sel === f.n._ ? 0 : f.n._; if (f.n.k) aim(f.n.k, B[f.n.op].hat ? 0 : f.n.k.length); else aim(f.L, f.i + 1); show(); });
  C.pan.querySelectorAll('[data-n]').forEach((b) => { b.onkeydown = (e) => { if (e.target === b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); b.click(); } }; });
  C.pan.querySelectorAll('[data-v]').forEach((s) => { s.onclick = (e) => e.stopPropagation(); s.onchange = () => { const f = find(ED.P, +s.closest('[data-n]').dataset.n), v = B[f.n.op].v.find((q) => String(q) === s.value); f.n.v = v; edit(); }; });
  on('[data-end]', (b) => { const f = find(ED.P, +b.dataset.end); aim(f.L, f.i + 1); ED.sel = 0; show(); });
  on('[data-add]', (b) => { const op = b.dataset.add, n = make(op); if (B[op].hat) { if (op === 'flag' && hats(ED.P, 'flag').length) { C.snd('bad'); return show('<div class="hfb no">You\'ve already got one of those. One flag starts the whole thing.</div>'); } if (op === 'key') { const free = B.key.v.find((v) => !hats(ED.P, 'key', v).length); if (!free) return; n.v = free; } ED.P.push(n); aim(n.k, 0); } else { if (!ED.into) { C.snd('bad'); return show('<div class="hfb no">Nothing would ever start that. Put a yellow "when" block in first.</div>'); } ED.into.splice(ED.i, 0, n); if (n.k) aim(n.k, 0); else ED.i++; } ED.sel = 0; C.snd('ok'); edit(); const e = C.pan.querySelector('.cdi'); if (e) e.scrollIntoView({ block: 'nearest' }); });
  on('[data-del]', () => { const f = find(ED.P, ED.sel); f.L.splice(f.i, 1); ED.sel = 0; if (f.L === ED.P) last(); else aim(f.L, f.i); edit(); });
  const mv = (d) => () => { const f = find(ED.P, ED.sel); f.L.splice(f.i, 1); f.L.splice(f.i + d, 0, f.n); aim(f.L, f.i + d + 1); edit(); }; on('[data-up]', mv(-1)); on('[data-dn]', mv(1));
  on('[data-h]', () => { const h = J.hint[Math.min(ED.hint, J.hint.length - 1)]; ED.hint++; ED.said = 1; show(`<div class="hfb" style="background:#FFF6D1">${h}</div>`); see(); });
  on('[data-go]', () => J.id === 1 ? fly() : judge()); on('[data-flag]', () => { ED.said = 1; begin(); }); pads(); }
const see = () => { const f = C.pan.querySelector('.hf'); if (f) f.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
function pads() { C.pan.querySelectorAll('[data-k]').forEach((b) => { const k = b.dataset.k; b.classList.toggle('on', !!(ED.held || {})[k]); b.onpointerdown = (e) => { e.preventDefault(); press(k); }; b.onpointerup = b.onpointercancel = b.onpointerleave = () => let_(k); b.oncontextmenu = (e) => e.preventDefault(); }); }

// ===== the stage while she plays with it =====
const live = () => ED && C && C.run === ED.run && C.root.style.display === 'grid';
const press = (k) => { if (!live() || ED.job.id === 1) return; ED.held[k] = D.tick; ED.said = 1; key(k); C.pan.querySelectorAll(`[data-k="${k}"]`).forEach((b) => b.classList.add('on')); }, let_ = (k) => { if (!ED) return; delete ED.held[k]; C.pan.querySelectorAll(`[data-k="${k}"]`).forEach((b) => b.classList.remove('on')); };
const key = (k) => { const w = ED.w; for (const h of hats(ED.job.id === 2 ? ED.P : steer(), 'key', k)) drain(exec(h.k, w)); w.x = D.clamp(w.x, -200, 200); w.y = D.clamp(w.y, -60, 150); };
addEventListener('keydown', (e) => { const k = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[e.key]; if (!k || !live() || ED.job.id === 1 || e.target.tagName === 'SELECT') return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) press(k); }, true);
addEventListener('keyup', (e) => { const k = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[e.key]; if (k && ED) let_(k); }, true); addEventListener('blur', () => { if (ED) ED.held = {}; });
function halt() { ED.g = null; ED.on = 0; ED.w.at = null; if (ED.job.id === 1) ED.w = world({ x: -75, y: 0 }), ED.v = null, ED.trail = [[-75, 0]]; }
function newBrick() { const b = ED.b; b.y = -210; b.x = -190 + ((b.n++ * 137) % 380); }
function begin() { ED.b = { n: ED.b ? ED.b.n : 1 }; newBrick(); ED.g = hats(ED.P, 'flag').map((h) => exec(h.k, ED.w)); ED.on = 1; C.snd('ok'); }
const caught = () => ED.b && Math.abs(ED.b.x - ED.w.x) < 44 && ED.b.y > 112 && ED.b.y < 160;
function scene(c, v) { const e = ED, t = D.tick; if (!e) return; const w = e.w, id = e.job.id; paper(c, v, id > 1);
  if (id === 1) { e.v = e.v || { x: w.x, y: w.y, d: w.d }; const k = e.g ? .22 : .3; e.v.x += (w.x - e.v.x) * k; e.v.y += (w.y - e.v.y) * k; e.v.d += (w.d - e.v.d) * k; const T = e.trail.slice(0, e.g || e.end ? undefined : 1); if (T.length > 1) line(c, [...T.slice(0, -1).map((p) => [p[0], -p[1]]), [e.v.x, -e.v.y]], '#6E2585', 7); circ(c, -75, 0, 6, '#FFCB05'); drone(c, e.v.x, e.v.y, e.v.d, t); return; }
  for (const k in e.held) if (t - e.held[k] > 14 && t % 4 === 0) key(k); e.v = e.v || { x: w.x, y: w.y }; e.v.x += (w.x - e.v.x) * .35; e.v.y += (w.y - e.v.y) * .35;
  if (id === 3 && e.on && e.g) { const b = e.b; b.y += 2.6; if (b.y > 190) newBrick(); const y0 = w.score; e.g.forEach((q) => drain(q, 'loop')); if (w.score > y0 && t - (e.ping || 0) > 20) { e.ping = t; C.snd('ok'); } if (e.b) brick(c, b.x, b.y); }
  if (id === 2) { for (const x of [-190, 150, 190]) brick(c, x, 158); brick(c, 170, 140); } c.save(); c.translate(0, -e.v.y); crane(c, e.v.x, v); c.restore(); if (e.v.y) { c.fillStyle = '#e0a21b'; }
  if (id === 3) sign(c, v, 'Score: ' + w.score); }
async function fly() { const e = ED; halt(); e.said = 1; e.end = 0; show(''); const h = hats(e.P, 'flag')[0]; if (!h || !h.k.length) return verdict(check1(e.P)); const g = exec(h.k, e.w); e.g = g; C.root.classList.add('cdgo'); const go = C.pan.querySelector('[data-go]'); if (go) go.disabled = true; C.root.querySelector('#hopan').scrollTop = 0;
  for (let n = 0; n < 60; n++) { let r; do { r = g.next(); } while (!r.done && r.value !== 'act'); if (r.done || e.g !== g) break; const at = e.w.at && C.pan.querySelector(`[data-n="${e.w.at._}"]`); C.pan.querySelectorAll('.run').forEach((b) => b.classList.remove('run')); if (at) at.classList.add('run'); const p = e.trail[e.trail.length - 1]; if (p[0] !== e.w.x || p[1] !== e.w.y) e.trail.push([e.w.x, e.w.y]); await C.wait(n < 16 ? 420 : 130); if (Math.abs(e.w.x) > EDGE[0] || Math.abs(e.w.y) > EDGE[1]) break; }
  if (e.g !== g) return; e.g = null; e.end = 1; await C.wait(250); if (e === ED && !e.g) verdict(check1(e.P)); }
const judge = () => { ED.said = 1; verdict(ED.job.check(ED.P)); };
async function verdict(bad) { const J = ED.job; ED.tries++; if (bad) { C.snd('bad'); show(`<div class="hfb no">${bad}</div>`); see(); return; }
  C.snd('build'); const first = !M()['d' + J.id]; M()['d' + J.id] = 1; keep(); if (J.id === 3) begin(); const pad = J.id === 1 ? '' : `<div class="cds"><button data-k="left" aria-label="Left arrow">◀ Left</button><button data-k="right" aria-label="Right arrow">Right ▶</button></div>`;
  C.panel(`${C.speech(J.who, J.yes, 'happy')}<p>${J.wow}</p>${pad}${J.id === 3 ? '<p class="cdn">It\'s running now. Have a go before you leave.</p>' : ''}`); pads(); if (first) KIT.pay(8, J.n); const all = worthy() && !M().won; await C.next(all ? 'What did the architects say?' : 'Next'); if (all) news(); else menu(); }
function job(i) { KIT.boot(); C = KIT.C; const J = JOBS[i - 1]; C.open(J.n, `Job ${i} of 3`, menu); ED = { job: J, P: tag(prog(i)), sel: 0, held: {}, hint: 0, tries: 0, run: C.run, w: world(i === 1 ? { x: -75 } : { touch: (v) => v === 'a brick' ? caught() : Math.abs(ED.w.x) >= 200, up: newBrick }), trail: [[-75, 0]], g: null }; last(); KIT.stage({ box: BOX, sky: 1, draw: scene }); show(); }

// ===== Archie: the way in, the yes, and the flight =====
const POST = [ // where the architects have got to. One a day after she gets in, and it stays on the last one until the island's here
  ['Their first flight was two hours late, so they missed the second one. They\'re asleep on their suitcases.', 'Missed their connecting flight'],
  ['They got on a plane! Then everyone had to get off again. Something about a seagull.', 'Delayed by a seagull'],
  ['They\'ve landed. Their suitcases haven\'t. The island plans were in the suitcases.', 'Looking for their suitcases'],
  ['The suitcases turned up. One had somebody else\'s trombone in it. They\'re sorting it out.', 'Sorting out a trombone'],
  ['They\'re at the last airport now, in the queue. It\'s a very long queue. I can hear them sighing down the phone.', 'In a very long queue']];
const post = () => POST[Math.min(POST.length - 1, Math.max(0, Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(M().won || Date.now()).setHours(0, 0, 0, 0)) / 864e5)))];
const hero = (who) => ({ box: [250, 0, 500, 420], draw(c) { D.shadow(c, 500, 432, 90); D.pic(c, who, 500, 640, 560); } });
function desk(sub, back) { KIT.boot(); C = KIT.C; ED = null; C.open('The Computing island', sub || '', back); KIT.stage(hero('archie')); }
async function news() { desk('A letter from the architects'); const say = async (t, b, m) => { C.panel(C.speech('archie', t, m)); await C.next(b); };
  await say('I sent all three of your programs to the architecture team. They\'ve had a meeting about you. A <b>long</b> one.', 'And?');
  C.snd('build'); G.confetti && G.confetti(); await say('The architects have decided <b>you\'re worthy</b>. The Computing island is going to be yours.', 'Yes!', 'happy');
  await say('Right! I\'ll place the orders. Bricks, cables, about four hundred screens. And the architects are flying in themselves to build it.', 'When do they get here?', 'happy');
  M().won = Date.now(); G.save(); C.snd('bad');
  await say('Any minute n... oh. Oh no. Their flight\'s been delayed.', 'How long for?', 'shock');
  await say('Two hours. Which means they\'ve missed their connecting flight. The next one\'s tomorrow. They\'re going to sleep on their suitcases.', 'Poor them', 'sad');
  await say('So the island isn\'t open yet, but your place on it is safe. I\'ll put news on the map while they\'re on their way. Look for the foggy one.', 'Okay', 'happy'); menu(); }
function menu() { if (worthy() && !M().won) return news(); desk(worthy() ? 'On its way' : `${done()} of 3 jobs done`); const n = done(), m = M(), hi = !m.met; m.met = 1; G.save();
  C.panel(`${C.speech('archie', worthy() ? post()[0] : hi ? 'Hello! I\'m Archie. I\'m an architect, I design islands. We\'d like to build one for computing, but the team want to know you can <b>program</b> first. So here are three jobs.' : n ? `That's ${n} down. The team keep asking me what you'll do next.` : 'Three things to program, and then the architects decide.')}
${worthy() ? '<p>The island isn\'t open yet. You\'ve done your part, and your programs are still here if you want to play with them.</p>' : ''}<div class="lbg">${JOBS.map((j) => { const ok = j.id === 1 || m['d' + (j.id - 1)]; return `<button data-j="${j.id}" class="${m['d' + j.id] ? 'dn' : ''}" ${ok ? '' : 'disabled style="opacity:.55"'}>${j.id}. ${j.n}${m['d' + j.id] ? ' ✓' : ''}<small>${ok ? j.sub : 'Do the one before it first'}</small></button>`; }).join('')}</div>`); KIT.btn('[data-j]', (b) => job(+b.dataset.j)); }
window.CODEI = { menu, job, worthy, steer, post, POST, checks: [check1, check2, check3], JOBS, get ED() { return ED; },
  // for the map (atlas.js): foggy until it's built
  sub: () => worthy() && M().won ? post()[1] : done() ? `${done()} of 3 jobs done` : 'Three jobs to get in',
  slot: () => innerWidth / innerHeight < .9 ? [690, 350, 250] : [985, 150, 200],
  lock: { t: () => worthy() && M().won ? 'Not open yet. The architects are still on their way.' : 'You can\'t land here yet. The architects want to see you program first.', b: () => worthy() ? 'Ask Archie' : 'See the jobs', f: () => menu() } };
// Archie walks up once, when she's just wandering about
if (!M().met) { let n = 0; const iv = setInterval(() => { if (M().met) return clearInterval(iv); const F = S.flags || {}; if (G.mode !== 'walk' || G.scene !== G.ISL || !F.hello || document.hidden || (F.stNew && !(F.st >= 9))) { n = 0; return; } if (++n < 14) return; clearInterval(iv);
  G.say('archie', null, 'Hello! I\'m Archie, I design islands. The architects want to build a new one, all about computing. But they\'ll only do it for somebody who can program.', [{ t: 'What do I have to do?', f: () => { M().met = 1; G.close(); menu(); } }, { t: 'Maybe later', f: () => { M().met = 1; G.save(); G.close(); G.toast('It\'s on your map whenever you want it'); } }]); }, 1000); }
})();
