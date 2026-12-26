/* mPower arcade, part 3 (26 Dec 2026, Salman Kabani): two platformers and a flappy one. Year 10 and Year 7.
   Blue's Leap: run, read the sum, jump onto the platform with the right answer. It holds and the gap gets a bridge, the others crumble.
   Cloud Climb: go up and up. The cloud with the right answer holds you, the others go pop. Off one side, back on the other.
   Puff Up: Gulp the pufferfish puffs to swim up. Swim through the gap with the right answer.
   Questions are ARC.QUICK and ARC.GCSE (Year 7 swaps its own maths into ARC.GCSE). Reading happens before a jump, never during one.
   The machines, room and portal are made elsewhere: this file only adds the games. ARC.intro('leap'), or #play=leap in the address. */
(() => {
const G = window.__G; if (!G || !window.ARC || !ARC.kit) return;
const X = ARC.kit, { GAMES, q, rr, txt, pick, ri, shuf, near, hud, wrong, right, burst, K } = X;
if (!X.HOW || !X.SIZE) return; // patch_arcade3.py puts HOW and SIZE in the kit
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, u) => a + (b - a) * u;
const plain = (s) => String(s).replace(/<[^>]*>/g, '');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const cap = (s) => (s = String(s || '')) ? s[0].toUpperCase() + s.slice(1) : s, stop = (s) => /[.!?]$/.test(s) ? s : s + '.';

// ===== the machines =====
Object.assign(ARC.M, {
  leap: { n: "Blue's Leap", c: '#5FB3E8', d: '#3F8FC4', t: '#8FCDF2', sub: 'Maths', his: 9 },
  climb: { n: 'Cloud Climb', c: '#F2A33C', d: '#C8811F', t: '#F7C27A', sub: 'Maths', his: 9 },
  puff: { n: 'Puff Up', c: '#2FA7A0', d: '#22817B', t: '#6CCBC2', sub: 'Maths', his: 9 },
});
Object.assign(X.SIZE, { leap: [84, 46, 152], climb: [84, 46, 152], puff: [84, 46, 152] });
const TOUCH = 'Left and right on the left, jump on the right. Hold jump to go higher.', KEYS = 'Arrow keys or A and D to run. Space or Up to jump, and hold it to go higher.';
Object.assign(X.HOW, {
  leap: ['Run up to the gap and read the sum. Then jump onto the platform with the right answer: it holds, and the gap gets a bridge. The wrong ones crumble. The higher ones need a longer jump. You have 3 lives.', TOUCH, KEYS],
  climb: ['Climb as high as you can. Read the question, then jump up onto the cloud with the right answer. The right one holds you up, the others go pop. Walk off one side and you come back on the other. You have 3 lives.', TOUCH, KEYS],
  puff: ['Gulp the pufferfish puffs up to swim higher. Read the sum, then swim through the gap with the right answer. Mind the coral. You have 3 lives.', 'Tap anywhere to puff.', 'Space, Up or a click to puff.'],
});
const st = document.createElement('style');
st.textContent = `#arc[data-g=leap]{background:#bfe3f7}#arc[data-g=climb]{background:#ffe3bf}#arc[data-g=puff]{background:#9fdbe0}#arc .ap{z-index:3}
#arc .a3p{position:absolute;left:0;right:0;bottom:0;display:none;justify-content:space-between;align-items:flex-end;padding:10px max(10px,env(safe-area-inset-left));pointer-events:none;z-index:2}
body.touch #arc .a3p{display:flex}#arc .a3p div{display:flex;gap:10px}
#arc .a3p button{pointer-events:auto;width:clamp(58px,17vmin,84px);height:clamp(58px,17vmin,84px);border:0;border-radius:50%;background:rgba(255,255,255,.72);display:grid;place-items:center;touch-action:none;-webkit-tap-highlight-color:transparent;padding:0}
#arc .a3p button.on{background:#fff}#arc .a3p button.j{background:rgba(255,203,5,.85);font:700 17px Flex,Segoe UI,sans-serif;color:#3b1e4a}#arc .a3p button.j.on{background:#FFCB05}`;
document.head.appendChild(st);

// ===== questions: three answers, one right. Easy ones first, then more course ones as you go =====
function ask(g, n = 3) { const hard = g.score >= 3 && Math.random() < Math.min(.85, .25 + g.score * .06); let x = null;
  for (let i = 0; i < 30; i++) { try { x = pick(hard ? ARC.GCSE : ARC.QUICK)(); } catch (e) { x = null; } if (x && x.w && near(x.a, x.w).length >= n - 1 && String(x.a).length < 16) break; x = null; }
  if (!x) { const a = ri(3, 12), b = ri(3, 12); x = { t: `${a} × ${b}`, a: a * b, w: [a * b + a, a * b - b, a * b + 10], y: `${a} lots of ${b}` }; }
  const a = plain(x.a), w = near(x.a, x.w).slice(0, n - 1).map(plain), t = plain(x.t);
  const y = stop(cap(plain(x.y))); if (plain(x.y).startsWith(t)) return { t, a, opts: shuf([a, ...w]), why: `The answer is <b>${esc(a)}</b>. ${esc(y)}`, item: [t, '→ ' + y] };
  return { t, a, opts: shuf([a, ...w]), why: `<b>${esc(t)}</b> is <b>${esc(a)}</b>. ${esc(stop(cap(plain(x.y))))}`, item: [t, '→ ' + a + '. ' + stop(cap(plain(x.y)))] }; }
const show = (x, lead) => { q('.aq').innerHTML = x ? `<b>${esc(x.t)}</b> <span style="color:var(--mut);font-size:.78em;white-space:nowrap">${lead}</span>` : ''; };
const nice = ['Yes!', 'Spot on.', 'Lovely.', 'Got it.', 'Nailed it.', 'Easy.'];

// ===== touch buttons for the platformers, two thumbs =====
const ARROW = (d) => `<svg width="34" height="34" viewBox="0 0 34 34"><path d="${d ? 'M12 6l12 11-12 11' : 'M22 6L10 17l12 11'}" fill="none" stroke="#6E2585" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
function pads(g) { let p = q('.av .a3p'); if (p) p.remove(); p = document.createElement('div'); p.className = 'a3p'; p.innerHTML = `<div><button data-k="arrowleft" aria-label="Left">${ARROW(0)}</button><button data-k="arrowright" aria-label="Right">${ARROW(1)}</button></div><button class="j" data-k="arrowup">Jump</button>`;
  q('.av').appendChild(p);
  p.querySelectorAll('button').forEach((b) => { const k = b.dataset.k, up = (e) => { e.preventDefault(); delete K[k]; b.classList.remove('on'); };
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (ARC.g !== g || g.hold > 0) return; K[k] = true; b.classList.add('on'); if (g.key) g.key(k); try { b.setPointerCapture(e.pointerId); } catch (er) {} });
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up); }); }
setInterval(() => { const p = q('.av .a3p'), g = ARC.g; if (p && (!g || !/^(leap|climb)$/.test(g.id))) p.remove(); }, 300);

// ===== shared jumping: a jump still counts just after you leave an edge, a press just before landing counts, and holding goes higher =====
const PH = { g: .62, gh: .3, v0: -11, run: 3.6, acc: .5, coyote: 7, buf: 8, fall: 11 };
const held = () => !!(K[' '] || K.arrowup || K.w), lr = () => (K.arrowright || K.d ? 1 : 0) - (K.arrowleft || K.a ? 1 : 0);
function run(p) { const a = lr(); if (a) { p.vx = clamp(p.vx + a * PH.acc, -PH.run, PH.run); p.dir = a; } else p.vx *= .72; if (Math.abs(p.vx) < .05) p.vx = 0;
  p.co = p.on ? PH.coyote : p.co - 1; if (p.jb > 0) { p.jb--; if (p.co > 0) { p.vy = PH.v0; p.co = 0; p.on = null; p.jb = 0; } }
  p.vy = Math.min(PH.fall, p.vy + (p.vy < 0 && held() ? PH.gh : PH.g)); }
// land on the top of anything you fall onto from above (platforms are one-way: you jump up through them)
function land(p, oy, list) { if (p.vy < 0) return null; for (const s of list) { if (s.gone) continue; if (oy <= s.y + .01 && p.y >= s.y && p.x > s.x0 - 8 && p.x < s.x1 + 8) { p.y = s.y; p.vy = 0; return s; } } return null; }
const isJump = (k) => k === ' ' || k === 'arrowup' || k === 'w';
function blue(c, x, y, t, dir, s = .85) { c.save(); if (dir < 0) { c.translate(x, 0); c.scale(-1, 1); x = 0; } try { G.drawBlue2(c, x, y - 20 * s, s, t); } catch (e) { rr(c, x - 14, y - 34, 28, 34, 12, '#4A66C9'); } c.restore(); }
function cloud(c, x, y, s, a = .9) { c.fillStyle = `rgba(255,255,255,${a})`; c.beginPath(); c.ellipse(x, y, 60 * s, 18 * s, 0, 0, 7); c.ellipse(x + 26 * s, y - 10 * s, 34 * s, 22 * s, 0, 0, 7); c.ellipse(x - 24 * s, y - 6 * s, 26 * s, 16 * s, 0, 0, 7); c.fill(); }
function label(c, t, x, y, w, on, f = '#6E2585') { const s = t.length > 9 ? 13 : 16; c.font = `700 ${s}px Flex,Segoe UI`; c.textAlign = 'center'; c.fillStyle = on ? f : '#b9aec6'; c.fillText(t, x, y + s * .36, w - 8); }
function bubble(c, t, x, y) { c.font = '700 14px Flex,Segoe UI'; const w = c.measureText(t).width + 20; rr(c, x - w / 2, y - 26, w, 26, 12, '#fff'); txt(c, t, x, y - 8, 14, '#6E2585'); }

// ===================================================================== Blue's Leap
GAMES.leap = (g) => {
  const p = { x: 120, y: 0, vx: 0, vy: 0, on: null, co: 0, jb: 0, dir: 1 }; let segs = [], cam = 0, say = null, fall = null, made = 0;
  Object.assign(g, { p });
  const GW = () => 300 + Math.min(50, g.score * 4), PW = () => Math.max(86, 112 - g.score * 2), HT = [-50, -105, -160];
  // each piece: a ledge, then a gap with three platforms stacked over the middle of it
  function add() { const prev = segs[segs.length - 1], x0 = prev ? prev.x1 + prev.gw : -400, len = prev ? ri(260, 360) : 640, gw = GW(), x1 = x0 + len, mid = x1 + gw / 2, w = PW();
    const s = { x0, x1, gw, n: made++, bridge: 0, plats: HT.map((h, i) => ({ h, x0: mid - w / 2, x1: mid + w / 2, mid, w, y: h, ph: Math.random() * 6, i })) }; segs.push(s); return s; }
  const active = () => segs.find((s) => !s.bridge);
  function deal(s) { s.x = ask(g); s.plats.forEach((pl, i) => { pl.t = s.x.opts[i]; pl.ok = pl.t === s.x.a; pl.gone = 0; pl.won = 0; }); show(s.x, 'Land on the answer'); }
  for (let i = 0; i < 4; i++) add(); deal(active());
  const home = (s) => { p.x = s.x1 - 70; p.y = 0; p.vx = p.vy = 0; p.on = null; p.jb = 0; };
  g.key = (k) => { if (isJump(k)) p.jb = PH.buf; };
  g.fit = () => {}; g.dbg = () => ({ segs, s: active(), fall, cam });
  pads(g);
  g.step = () => {
    const s = active();
    // moving platforms once you're warmed up
    for (const z of segs) for (const pl of z.plats) { const k = Math.max(0, z.n - 4), by = Math.min(16, k * 2.5) * Math.sin(g.t / 40 + pl.ph), bx = Math.min(22, Math.max(0, z.n - 8) * 3) * Math.sin(g.t / 55 + pl.ph); const nx = pl.mid + bx; pl.dx = nx - pl.x0 - pl.w / 2; pl.x0 = nx - pl.w / 2; pl.x1 = nx + pl.w / 2; pl.dy = pl.h + by - pl.y; pl.y = pl.h + by; }
    if (p.on && p.on.plat) { p.x += p.on.dx || 0; p.y = p.on.y; }
    run(p); const oy = p.y; p.x += p.vx; p.y += p.vy;
    const L = []; for (const z of segs) { L.push({ y: 0, x0: z.x0, x1: z.x1 }); if (z.bridge) L.push({ y: 0, x0: z.x1, x1: z.x1 + z.gw }); if (z !== fall) for (const pl of z.plats) L.push(Object.assign(pl, { plat: z })); }
    const hit = land(p, oy, L); if (hit) p.on = hit; else if (p.on && !(p.on.plat ? !p.on.gone && p.x > p.on.x0 - 8 && p.x < p.on.x1 + 8 && Math.abs(p.y - p.on.y) < 2 : p.x > p.on.x0 - 8 && p.x < p.on.x1 + 8)) p.on = null;
    if (hit && hit.plat && hit.plat === s && !hit.won) { // landed on one of the three
      if (hit.ok) { hit.won = 1; s.bridge = 1; s.plats.forEach((q2) => { if (q2 !== hit) { q2.gone = 1; } }); burst(hit.mid - cam, hit.y + gy() - 10); right(`${s.x.a}. ${pick(nice)}`); add(); const n = active(); deal(n); if (s.n % 5 === 4) say = { t: `${s.n + 1} gaps crossed!`, k: 90 }; }
      else { hit.gone = 1; p.on = null; fall = s; G.sfx('bad'); } }
    if (p.y > 90) { if (fall) { const z = fall; fall = null; wrong(z.x.why, z.x.item, () => { home(z); deal(z); }); p.y = 90; p.vy = 0; } else { home(active() || s); say = { t: 'Missed! Have another go', k: 80 }; } }
    if (p.x < segs[0].x0 + 20) { p.x = segs[0].x0 + 20; p.vx = 0; }
    while (segs.length > 6 && segs[1].x1 < p.x - 900) segs.shift();
    cam = mix(cam, p.x - X.W * .36, .12); if (say && !--say.k) say = null;
  };
  const gy = () => X.H - 44;
  g.draw = (c) => { const W = X.W, H = X.H, Y = gy(), t = g.t; c.save(); c.translate(-cam, 0);
    for (let i = 0; i < 9; i++) { const px = cam * .6 + ((i * 260 - cam * .4) % 2340 + 2340) % 2340 - 300; cloud(c, px, 40 + (i * 53) % (Math.max(60, H - 160)), .7 + (i % 3) * .2, .7); }
    for (const z of segs) { if (z.x0 > cam + W + 400 || z.x1 + z.gw < cam - 400) continue;
      rr(c, z.x0, Y, z.x1 - z.x0, H - Y + 30, 14, '#9b6a43'); rr(c, z.x0, Y, z.x1 - z.x0, 22, 11, '#8FD16A');
      if (z.n % 5 === 4) { const fx = z.x1 - 40; c.fillStyle = '#7f4a30'; c.fillRect(fx, Y - 70, 5, 70); c.fillStyle = z.bridge ? '#FFCB05' : '#E8637A'; c.beginPath(); c.moveTo(fx + 5, Y - 70); c.lineTo(fx + 40, Y - 60); c.lineTo(fx + 5, Y - 50); c.fill(); }
      if (z.bridge) { const n = Math.ceil(z.gw / 26); for (let i = 0; i < n; i++) rr(c, z.x1 + i * z.gw / n + 1, Y + 2, z.gw / n - 3, 16, 4, i % 2 ? '#a5683f' : '#c08552'); }
      const on = z === active();
      for (const pl of z.plats) { if (pl.gone) continue; const y = Y + pl.y; rr(c, pl.x0, y, pl.w, 28, 12, pl.won ? '#FFCB05' : on ? '#fff' : '#efe8f5'); rr(c, pl.x0 + 6, y + 24, pl.w - 12, 8, 4, 'rgba(110,37,133,.18)'); if (on || pl.won) label(c, pl.t || '', pl.mid, y + 14, pl.w, 1); else txt(c, '?', pl.mid, y + 20, 16, '#c8bcd6'); } }
    blue(c, p.x, Y + p.y, t, p.dir);
    if (say) bubble(c, say.t, p.x, Y + p.y - 52);
    c.restore();
    if (g.t < 240 && segs[0] && g.score === 0) bubble(c, 'Read the sum, then jump', W / 2, 38);
  };
};

// ===================================================================== Cloud Climb
GAMES.climb = (g) => {
  const R = 100, p = { x: 0, y: 0, vx: 0, vy: 0, on: null, co: 0, jb: 0, dir: 1 }; let rows = [], cur = 0, cam = -X.H * .74, say = null, popped = 0;
  Object.assign(g, { p, hud: () => g.score });
  const ry = (k) => -k * R;
  function row(k) { const W = X.W, n = 3, w = Math.max(74, 104 - k * 1.5), lane = W / n, sp = k < 4 ? 0 : Math.min(1, .25 + (k - 4) * .08) * (k % 2 ? 1 : -1);
    const r = { k, y: ry(k), clouds: Array.from({ length: n }, (_, i) => { const x = lane * (i + .5) + ri(-12, 12); return { x, w, x0: x - w / 2, x1: x + w / 2, y: ry(k), vx: sp, i }; }) }; rows[k] = r; return r; }
  function deal(k) { const r = rows[k] || row(k); r.x = ask(g); r.clouds.forEach((cl, i) => { cl.t = r.x.opts[i]; cl.ok = cl.t === r.x.a; cl.gone = 0; cl.won = 0; }); show(r.x, 'Jump onto the answer'); }
  const W0 = () => X.W; rows[0] = { k: 0, y: 0, ground: 1, clouds: [{ x: 0, x0: -60, x1: 9999, y: 0, w: 9999, ok: 1, won: 1, vx: 0 }] };
  p.x = W0() / 2; row(1); deal(1);
  const base = () => rows[cur].ground ? rows[cur].clouds[0] : rows[cur].clouds.find((cl) => cl.won);
  const home = () => { const b = base(); p.x = rows[cur].ground ? X.W / 2 : b.x; p.y = b.y; p.vx = p.vy = 0; p.on = b; p.jb = 0; };
  g.key = (k) => { if (isJump(k)) p.jb = PH.buf; };
  g.dbg = () => ({ rows, cur, popped, cam });
  g.fit = () => { for (const r of rows) if (r && !r.ground) r.clouds.forEach((cl, i) => { if (cl.x > X.W) cl.x = X.W * (i + .5) / 3; }); };
  pads(g);
  g.step = () => { const W = X.W;
    for (const r of rows) if (r && !r.ground) for (const cl of r.clouds) { cl.dx = cl.vx; cl.x += cl.vx; if (cl.x > W + cl.w / 2) cl.x -= W + cl.w; if (cl.x < -cl.w / 2) cl.x += W + cl.w; cl.x0 = cl.x - cl.w / 2; cl.x1 = cl.x + cl.w / 2; }
    if (p.on && !p.on.gone) p.x += p.on.dx || 0;
    run(p); const oy = p.y; p.x += p.vx; p.y += p.vy; if (p.x < -14) p.x += W + 28; if (p.x > W + 14) p.x -= W + 28;
    const L = []; for (const r of rows) if (r) for (const cl of r.clouds) if (!cl.gone && (cl.won || r.k === cur + 1)) L.push(Object.assign(cl, { row: r }));
    const hit = land(p, oy, L); if (hit) p.on = hit; else if (p.on && (p.on.gone || p.x < p.on.x0 - 8 || p.x > p.on.x1 + 8)) p.on = null;
    if (hit && hit.row.k === cur + 1 && !hit.won) { const r = hit.row;
      if (hit.ok) { hit.won = 1; r.clouds.forEach((cl) => { if (cl !== hit) cl.gone = 1; }); cur = r.k; right(`${r.x.a}. ${pick(nice)}`); burst(hit.x, hit.y - cam - 8); row(cur + 1); deal(cur + 1); if (cur % 10 === 0) say = { t: `${cur} clouds up!`, k: 90 }; }
      else { hit.gone = 1; p.on = null; popped = r.k; G.sfx('bad'); } }
    if (popped && (p.on || p.y > ry(cur) + 40)) { const r = rows[popped]; popped = 0; wrong(r.x.why, r.x.item, () => { home(); deal(cur + 1); }); }
    else if (!popped && p.y > ry(cur) + 160) { home(); say = { t: 'Whoops! Back you go', k: 80 }; }
    for (let k = 0; k < cur - 3; k++) if (rows[k] && !rows[k].ground) rows[k] = null;
    cam = mix(cam, ry(cur) - X.H * .74, .08); if (say && !--say.k) say = null;
  };
  g.draw = (c) => { const W = X.W, H = X.H, t = g.t; c.save(); c.translate(0, -cam);
    for (let i = 0; i < 8; i++) { const y = cam + ((i * 137 - cam * .35) % (H + 200) + H + 200) % (H + 200) - 100; cloud(c, ((i * 211) % W), y, .6 + (i % 3) * .2, .45); }
    if (rows[0] && cam + H > -10) { rr(c, -20, 0, W + 40, 400, 16, '#9b6a43'); rr(c, -20, 0, W + 40, 22, 11, '#8FD16A'); }
    for (const r of rows) { if (!r || r.ground) continue; const on = r.k === cur + 1;
      for (const cl of r.clouds) { if (cl.gone) continue; for (const dx of [0, cl.x0 < 0 ? W + cl.w : cl.x1 > W ? -W - cl.w : null]) { if (dx == null) continue; const x = cl.x + dx; c.fillStyle = cl.won ? '#FFF3C4' : '#fff'; c.beginPath(); c.ellipse(x, cl.y + 12, cl.w / 2, 15, 0, 0, 7); c.ellipse(x - cl.w * .22, cl.y + 2, cl.w * .2, 13, 0, 0, 7); c.ellipse(x + cl.w * .18, cl.y, cl.w * .24, 15, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(110,37,133,.12)'; c.beginPath(); c.ellipse(x, cl.y + 24, cl.w * .42, 5, 0, 0, 7); c.fill(); if (on) label(c, cl.t || '', x, cl.y + 12, cl.w, 1); } } }
    blue(c, p.x, p.y, t, p.dir); if (p.x < 20) blue(c, p.x + W + 28, p.y, t, p.dir); if (p.x > W - 20) blue(c, p.x - W - 28, p.y, t, p.dir);
    if (say) bubble(c, say.t, clamp(p.x, 70, W - 70), p.y - 52);
    c.restore();
    if (cur === 0 && g.t < 260) bubble(c, 'Hold jump to reach the clouds', W / 2, 38);
  };
};

// ===================================================================== Puff Up (Gulp the pufferfish)
if (window.ISLE && ISLE.load) ISLE.load('f_puff');
GAMES.puff = (g) => {
  const f = { y: 0, vy: 0, puff: 0 }; let gates = [], speed = 1.5, bub = [], hint = 1;
  Object.assign(g, { f });
  const FX = () => X.W * .28, R = 15, GWID = 46;
  const nOpt = () => (X.H < 360 ? 2 : 3);
  function shape(gt) { const H = X.H, n = gt.opts.length, m = 14, tot = H - 2 * m, gh = clamp(Math.min(118, tot * (n === 2 ? .36 : .25)) - Math.min(14, g.score), n === 2 ? 70 : 62, 130), ps = (tot - n * gh) / (n + 1);
    gt.gaps = gt.opts.map((t, i) => { const y0 = m + ps * (i + 1) + gh * i; return { y0, y1: y0 + gh, t, ok: t === gt.x.a }; }); }
  function make(x) { const gt = { x: ask(g, nOpt()), px: x, done: 0 }; gt.opts = gt.x.opts; shape(gt); gates.push(gt); return gt; }
  const next = () => gates.find((gt) => !gt.done);
  const head = () => { const n = next(); show(n ? n.x : null, 'Swim through the answer'); };
  f.y = X.H * .45; make(X.W + 220); head();
  const puff = () => { if (g.hold) return; f.vy = -3.5; f.puff = 14; hint = 0; };
  g.key = (k) => { if (isJump(k) || k === 'enter') puff(); };
  g.down = () => puff(); g.dbg = () => ({ gates, n: next(), f, speed, x: FX(), hint });
  g.fit = () => { gates.forEach((gt) => { if (!gt.done) { const n = nOpt(); if (gt.opts.length !== n && gt.px > FX() + 120) { gt.x = ask(g, n); gt.opts = gt.x.opts; } shape(gt); } }); f.y = clamp(f.y, R, X.H - R); head(); };
  g.step = () => { const W = X.W, H = X.H;
    if (!hint) { f.vy = Math.min(4.6, f.vy + .2); f.y += f.vy; } else f.y = H * .45 + Math.sin(g.t / 20) * 8;
    if (f.y < R) { f.y = R; f.vy = 0; } if (f.y > H - R) { f.y = H - R; f.vy = Math.min(0, f.vy); } if (f.puff) f.puff--;
    if (hint) return;
    speed = Math.min(3, 1.5 + g.score * .07); for (const gt of gates) gt.px -= speed;
    const last = gates[gates.length - 1]; if (!last || last.px < W - Math.max(W * .8, speed * 240) || !next()) make(Math.max(W + 60, last ? last.px + 300 : W + 60));
    const x = FX();
    for (const gt of gates) { if (gt.done) continue;
      if (x + R > gt.px && x - R < gt.px + GWID) { const in2 = gt.gaps.find((gp) => f.y > gp.y0 && f.y < gp.y1); if (!in2 || f.y - R + 6 < in2.y0 || f.y + R - 6 > in2.y1) { gt.done = 1; gt.bonk = 1; wrong('Bonk! Swim through a gap, not the coral.', null, () => { f.y = in2 ? (in2.y0 + in2.y1) / 2 : H / 2; f.vy = 0; head(); }); return; } }
      if (x > gt.px + GWID / 2) { gt.done = 1; const in2 = gt.gaps.find((gp) => f.y > gp.y0 && f.y < gp.y1); if (in2 && in2.ok) { gt.won = in2; right(`${gt.x.a}. ${pick(nice)}`); burst(x, f.y); head(); } else { gt.lost = in2; wrong(gt.x.why, gt.x.item, () => head()); return; } } }
    while (gates.length && gates[0].px < -GWID - 20) gates.shift();
    if (!next()) { const l = gates[gates.length - 1]; make(Math.max(W + 60, l ? l.px + 300 : W + 60)); }
    if (next() !== g.sh) { g.sh = next(); head(); }
    if (g.t % 9 === 0) bub.push({ x: W + 10, y: ri(10, H - 10), r: ri(2, 5) }); bub = bub.filter((b) => (b.x -= speed * .5 + .3) > -10);
  };
  g.draw = (c) => { const W = X.W, H = X.H, t = g.t, x = FX();
    const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#8fd5e6'); gr.addColorStop(1, '#3d9fb8'); c.fillStyle = gr; c.fillRect(-X.ox - 5, -5, W + X.ox * 2 + 10, H + 10);
    c.fillStyle = 'rgba(255,255,255,.35)'; for (const b of bub) { c.beginPath(); c.arc(b.x, b.y + Math.sin(t / 15 + b.x) * 2, b.r, 0, 7); c.fill(); }
    c.fillStyle = '#e9d29a'; c.beginPath(); c.moveTo(-X.ox - 5, H); for (let i = -1; i <= 12; i++) c.lineTo(i * W / 10, H - 8 - Math.sin(i * 1.7) * 5); c.lineTo(W + X.ox + 5, H); c.fill();
    for (const gt of gates) { const on = gt === next(); let y = 0; const segs = []; for (const gp of gt.gaps) { segs.push([y, gp.y0]); y = gp.y1; } segs.push([y, H]);
      for (const [a, b] of segs) { if (b - a < 2) continue; rr(c, gt.px, a - 12, GWID, b - a + 24, 14, '#F28C9E'); rr(c, gt.px + 6, a - 6, 10, b - a + 12, 5, 'rgba(255,255,255,.25)'); }
      for (const gp of gt.gaps) { const cx = gt.px + GWID / 2, cy = (gp.y0 + gp.y1) / 2; if (gt.won === gp) { c.fillStyle = 'rgba(255,203,5,.45)'; c.fillRect(gt.px, gp.y0, GWID, gp.y1 - gp.y0); }
        c.font = `700 ${gp.t.length > 7 ? 13 : 16}px Flex,Segoe UI`; const w = Math.max(40, c.measureText(gp.t).width + 16); rr(c, cx - w / 2, cy - 14, w, 28, 12, on ? '#fff' : 'rgba(255,255,255,.55)'); txt(c, gp.t, cx, cy + 5.5, gp.t.length > 7 ? 13 : 16, on ? '#6E2585' : '#8a7f98'); } }
    const s = 1 + (f.puff ? .18 * Math.sin(f.puff / 14 * Math.PI) : 0), im = G.IM.f_puff, h = 2 * R * 1.55 * s, tilt = clamp(f.vy * .06, -.4, .5);
    c.save(); c.translate(x, f.y); c.rotate(tilt); if (im && (im.naturalWidth || im.width)) { const w = h * (im.naturalWidth || im.width) / (im.naturalHeight || im.height); c.scale(-1, 1); c.drawImage(im, -w / 2, -h / 2, w, h); } else { c.fillStyle = '#cfeef5'; c.beginPath(); c.arc(0, 0, R * s, 0, 7); c.fill(); c.fillStyle = '#2a2238'; c.beginPath(); c.arc(6, -4, 3, 0, 7); c.fill(); } c.restore();
    if (hint) bubble(c, document.body.classList.contains('touch') ? 'Tap to puff' : 'Space or click to puff', x + 10, f.y - 34);
  };
};

// #play=leap (or any machine) opens it straight away, for testing
{ const m = /^#play=(\w+)/.exec(location.hash); if (m && GAMES[m[1]]) setTimeout(() => ARC.intro(m[1]), 1300); }
window.ARC3 = { ask, PH };
})();
