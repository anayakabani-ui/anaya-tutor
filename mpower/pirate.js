/* mPower pirate island (23 Dec 2026, Salman Kabani). Joined to Mathland by a bridge the player rebuilds.
   Pictures: img/pi_*.webp, all made in Gemini. index.html only has small hooks marked PIRATE.
   Order of this file: helpers, the build screen (#pir), the four build steps, the bridge, the island, the people. */
(() => {
const $ = (s, r = document) => r.querySelector(s);
const pick = (a) => a[Math.floor(Math.random() * a.length)], ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const shuf = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((q) => q[1]);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, p) => a + (b - a) * p, ease = (p) => (p < .5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p));
let G, S, WM, bridge, isle, OX = 0, OY = 0; // OX, OY: on the Year 7 course the bridge starts at home, so it all moves over
const D = () => { const d = S.pir = S.pir || {}; d.step = d.step || 0; d.got = d.got || {}; return d; };
const built = () => D().step >= 4;
const sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0), coins = () => sum(D().got) - sum(D().sp);
const today = () => { const d = new Date(Date.now() - 18e6); return (d.getMonth() + 1) + '-' + d.getDate(); };
const daySeed = () => { const d = new Date(Date.now() - 18e6); return d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate(); };
const PICS = 'surd parrot monkey turtle crab whale wreck palm palm2 light wheel cannon hut stall sign chest dub barrel bottle anchor rocks gull drift grass post plank snap rope oak pine mdf saw lagoon ropeh b_oak b_pine b_mdf'.split(' ');
const SAND = { lip: '#c9a052', top: '#f3dfa6', patch: 'rgba(252,240,200,.6)', edge: '#fdf1cb' };

function pic(c, n, x, y, h, o = {}) { // standing on x,y
  const i = G.IM['pi_' + n]; if (!i || !i.naturalWidth) return 0;
  const w = i.naturalWidth * h / i.naturalHeight;
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); if (o.a != null) c.globalAlpha = o.a; c.scale(o.flip ? -1 : 1, o.sy || 1); c.drawImage(i, -w / 2, -h, w, h); c.restore(); return w;
}
const box = (c, x, y, w, h, r, f) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = f; c.fill(); };
const line = (c, pts, col, w, dash) => { c.save(); c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; if (dash) c.setLineDash(dash); c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); c.restore(); };
let tiny = 0; // smallest writing in the pictures, so a phone can still read it
function word(c, t, x, y, s = 20, f = '#2a2238', bg = '#fff') { s = Math.max(s, tiny); c.font = `700 ${s}px Flex,Segoe UI`; c.textAlign = 'center'; const w = c.measureText(t).width; if (bg) box(c, x - w / 2 - s * .55, y - s * 1.08, w + s * 1.1, s * 1.62, s * .5, bg); c.fillStyle = f; c.fillText(t, x, y); }
function ropeLine(c, pts, w = 6) { // the Gemini rope laid along any curve
  const i = G.IM.pi_ropeh; line(c, pts, '#c79f66', w * .8); if (!i || !i.naturalWidth) return; const h = w * 1.35, k = i.naturalHeight / h, L = i.naturalWidth / k, S = Math.max(10, w * 2.4); let at = 0;
  for (let p = 1; p < pts.length; p++) { const [x0, y0] = pts[p - 1], [x1, y1] = pts[p], d = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0); if (d < .5) continue; c.save(); c.translate(x0, y0); c.rotate(a); for (let u = 0; u < d;) { const n = Math.min(S * 4, d - u, L - at); if (d - u < .05) break; if (n < .05) { at = 0; continue; } c.drawImage(i, at * k, 0, n * k, i.naturalHeight, u, -h / 2, n + .6, h); u += n; at = (at + n) % L; if (L - at < .05) at = 0; } c.restore(); }
}
// a board from Gemini, bent to any shape: y(x) is the middle of it
function board(c, n, x0, x1, th, y, o = {}) { const i = G.IM['pi_b_' + n]; if (!i || !i.naturalWidth) return; const N = o.flat ? 1 : 180, w = (x1 - x0) / N; for (let j = 0; j < N; j++) { const x = x0 + j * w, u = (o.u0 || 0) + (o.u1 == null ? 1 : o.u1 - (o.u0 || 0)) * j / N, du = ((o.u1 == null ? 1 : o.u1) - (o.u0 || 0)) / N, t = typeof th === 'function' ? th(x + w / 2) : th; c.drawImage(i, i.naturalWidth * u, 0, i.naturalWidth * du, i.naturalHeight, x, y(x + w / 2) - t / 2, w + (N > 1 ? .7 : 0), t); } }
const puff = (c, x, y, s, a = .9) => { c.fillStyle = `rgba(255,255,255,${a})`; for (const [dx, dy, rx, ry] of [[0, 0, 110, 32], [46, -20, 62, 38], [-52, -12, 56, 30]]) { c.beginPath(); c.ellipse(x + dx * s, y + dy * s, rx * s, ry * s, 0, 0, 7); c.fill(); } };

// ===================================================================== the build screen
let el, cv, cx, view = null, tick = 0, raf = 0, loose = null;
const q = (s) => el.querySelector(s);
function makeScreen() {
  el = document.createElement('div'); el.id = 'pir';
  el.innerHTML = '<div class="pv"><canvas></canvas></div><div class="pp"><div class="ph"><b></b><i></i><button class="btn alt sm px2">Leave</button></div><div class="pb"></div></div>';
  document.body.append(el); cv = q('canvas'); cx = cv.getContext('2d'); q('.px2').onclick = hide;
  const at = (e) => { const r = cv.getBoundingClientRect(), v = fit(); return [(e.clientX - r.left - v.ox) / v.k, (e.clientY - r.top - v.oy) / v.k]; };
  cv.onpointerdown = (e) => { cv.setPointerCapture(e.pointerId); if (view && view.down) { view.down(...at(e)); loose = 1; } };
  cv.onpointermove = (e) => { if (loose && view && view.move) view.move(...at(e)); };
  cv.onpointerup = cv.onpointercancel = () => { loose = null; if (view && view.up) view.up(); };
  addEventListener('keydown', (e) => {
    if (!el.classList.contains('on')) return; e.stopImmediatePropagation(); const k = e.key;
    if (k === 'Escape') { e.preventDefault(); return hide(); }
    if (/INPUT/.test((document.activeElement || {}).tagName || '')) return;
    if (/^[1-6]$/.test(k)) { const b = el.querySelectorAll('.pb .ch')[+k - 1]; if (b) b.click(); }
    if ((k === 'Enter' || k === ' ') && document.activeElement.tagName !== 'BUTTON') { const b = q('.pb .y'); if (b) { e.preventDefault(); b.click(); } }
  }, true);
}
// each picture says which part of itself matters (box: x, y, w, h) and that part fills the space the words leave
function fit() {
  const w = cv.clientWidth, h = cv.clientHeight, p = q('.pp').getBoundingClientRect(), side = innerWidth > innerHeight, W = side ? p.left : w, b = (view && (typeof view.box === 'function' ? view.box() : view.box)) || [0, 0, 800, 440];
  const k = Math.min(W / b[2], h / b[3], 2.2); return { k, ox: (W - b[2] * k) / 2 - b[0] * k, oy: (h - b[3] * k) / 2 - b[1] * k, w, h };
}
function paint() {
  raf = requestAnimationFrame(paint); tick++;
  const r = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
  if (cv.width !== Math.round(w * r)) cv.width = Math.round(w * r); if (cv.height !== Math.round(h * r)) cv.height = Math.round(h * r);
  const c = cx; c.setTransform(r, 0, 0, r, 0, 0); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7cc8f2'); g.addColorStop(1, '#d9f1fc'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  const v = fit(); c.translate(v.ox, v.oy); c.scale(v.k, v.k);
  const X0 = -v.ox / v.k, Y0 = -v.oy / v.k, X1 = X0 + w / v.k, Y1 = Y0 + h / v.k;
  if (!view || !view.plain) for (let i = 0; i < 4; i++) puff(c, X0 + ((i * 310 + tick * (.15 + i * .05)) % (X1 - X0 + 400)) - 150, Y0 + 40 + (i * 53) % 110, .5 + (i % 3) * .15, .75);
  if (view) { tiny = view.plain ? 10.5 / (c.getTransform().a / (cv.width / cv.clientWidth)) : 0; view.draw(c, { X0, Y0, X1, Y1 }); tiny = 0; }
}
// when a phone's keyboard opens it covers half the page, so the picture and the question squash up into the half you can still see
const vv = window.visualViewport; if (vv) { const squash = () => { const on = el.classList.contains('on') && innerHeight > innerWidth && vv.height < innerHeight - 120 && vv.height > 220 && vv.scale < 1.05; el.classList.toggle('kb', on); el.style.top = on ? vv.offsetTop + 'px' : ''; el.style.height = on ? vv.height + 'px' : ''; el.style.bottom = on ? 'auto' : ''; el.style.setProperty('--kb', vv.height + 'px'); const i = on && q('.pb input'); if (i) i.scrollIntoView({ block: 'nearest' }); }; vv.addEventListener('resize', squash); vv.addEventListener('scroll', squash); }
function openScreen() { G.over(''); $('#over').style.display = 'none'; el.classList.add('on'); if (!raf) paint(); }
function hide() { el.classList.remove('on'); cancelAnimationFrame(raf); raf = 0; view = null; G.close(); }
const STEPS = ['The wood', 'The ropes', 'The planks', 'The load test'];
function head(i, L = STEPS) { q('.ph b').textContent = L[i]; q('.ph i').innerHTML = L.length < 2 ? '' : L.map((_, j) => `<u class="${j < i ? 'd' : j === i ? 'n' : ''}"></u>`).join(''); }
// what the panel says, plus buttons: [text, fn, class]
function panel(html, btns = []) {
  const b = q('.pb'); b.innerHTML = `<div class="pt">${html}</div><div class="pr"></div>`; b.scrollTop = 0;
  btns.forEach(([t, f, k]) => { const x = document.createElement('button'); x.className = 'btn ' + (k == null ? 'y' : k); x.textContent = t; x.onclick = () => f(x); b.querySelector('.pr').append(x); });
  return b;
}
const note = (html, ok) => { let n = q('.pb .fb'); if (!n) { n = document.createElement('div'); q('.pb .pr').before(n); } n.className = 'fb ' + (ok ? 'ok' : 'bad'); n.innerHTML = html; n.scrollIntoView({ block: 'nearest' }); };
const goOn = (t, f) => { const r = q('.pb .pr'); r.innerHTML = ''; const x = document.createElement('button'); x.className = 'btn y'; x.textContent = t; x.onclick = f; r.append(x); x.scrollIntoView({ block: 'nearest' }); };
// pick one. o: [text, true or false, what to say]
function choose(html, opts, next, nextText = 'Next') {
  panel(html); const r = q('.pb .pr'); let done = 0;
  shuf(opts).forEach(([t, ok, why], i) => { const b = document.createElement('button'); b.className = 'ch'; b.innerHTML = `<b>${i + 1}</b>`; b.append(t); if (ok && location.hostname === 'localhost') b.dataset.ok = 1; b.onclick = () => { if (done) return; G.sfx(ok ? 'ok' : 'bad'); if (!ok) { b.disabled = true; return note(why); } done = 1; note(why, 1); goOn(nextText, next); }; r.append(b); });
}
// type a number. hints: {wrong number: what probably happened}
function type(html, ans, unit, hints, help, good, next) {
  if (location.hostname === 'localhost') window.__ans = ans; // for the tests
  panel(html); const r = q('.pb .pr'); let n = 0, done = 0;
  r.innerHTML = `<div class="pn"><input class="amt" inputmode="decimal" autocomplete="off" aria-label="Your answer"><span>${unit}</span><button class="btn">Check</button></div>`;
  const inp = r.querySelector('input'), go = () => {
    if (done) return next(); const raw = inp.value.replace(/[^0-9.]/g, ''); if (!raw) return; const v = parseFloat(raw);
    if (Math.abs(v - ans) < .01) { done = 1; G.sfx('ok'); note(good, 1); if (view && view.win) view.win(); return goOn('Next', next); }
    n++; G.sfx('bad'); const k = Object.keys(hints).find((x) => Math.abs(+x - v) < .06); note((k ? hints[k] : n > 1 ? '' : 'Not that one. ') + (n > 1 || !k ? help : '')); inp.select();
  };
  r.querySelector('.btn').onclick = go; inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } }; if (!document.body.classList.contains('touch')) inp.focus();
}
function stepDone(i, text, btn, next) {
  const d = D(), first = d.step <= i; if (first) { d.step = i + 1; G.S.gems += 8; G.save(); }
  G.sfx('build'); panel(text + (first ? '<p class="gain">+8 gems</p>' : ''), [[btn, next], ['Stop here for now', hide, 'alt']]);
}
const RUN = [wood, ropes, planks, load];
function build(i = Math.min(3, D().step)) { openScreen(); RUN[i](); }

// ===================================================================== 1. the wood
const WOODS = { oak: { n: 'Oak', c: '#c9963f', d: '#8f6223', sag: 4, wet: 'Fine. A bit darker, that\'s all.' }, pine: { n: 'Pine', c: '#f2d489', d: '#cf9f55', sag: 5, wet: 'Soaks it up. Left bare, it starts to rot in a few years.' }, mdf: { n: 'MDF', c: '#c3ad8c', d: '#93805f', sag: 14, wet: 'Swells up like a biscuit in tea.' } };
function wood() {
  head(0); let on = 'oak', mode = '', t0 = 0; const seen = { oak: {}, pine: {}, mdf: {} };
  view = { box: [110, 70, 580, 350], draw(c, v) {
    c.fillStyle = '#e8cf92'; c.fillRect(v.X0, 372, v.X1 - v.X0, v.Y1 - 372); c.fillStyle = '#f3dfa6'; c.fillRect(v.X0, 372, v.X1 - v.X0, 16);
    pic(c, 'post', 190, 396, 170); pic(c, 'post', 610, 396, 170);
    const w = WOODS[on], p = Math.min(1, (tick - t0) / 34), hit = mode === 'load' && p > .55 ? Math.min(1, (p - .55) / .45) : 0, wob = hit ? Math.sin((tick - t0) / 4) * Math.exp(-(tick - t0 - 19) / 22) * 5 : 0;
    const sag = hit * w.sag * 5.4 + wob, wet = mode === 'rain' ? Math.min(1, (tick - t0) / 90) : 0, th = 24 + (on === 'mdf' ? wet * 16 : 0);
    const y = (x) => 214 + sag * (1 - ((x - 400) / 270) ** 2);
    board(c, on, 128, 672, on === 'mdf' ? (x) => th + wet * Math.sin(x / 13) * 8 : th + 6, y);
    if (wet) { c.save(); c.globalAlpha = wet * (on === 'oak' ? .16 : .3); c.beginPath(); for (let x = 128; x <= 672; x += 17) c.lineTo(x, y(x) - th / 2 - 3); for (let x = 672; x >= 128; x -= 17) c.lineTo(x, y(x) + th / 2 + 3); c.closePath(); c.fillStyle = '#4a3010'; c.fill(); c.restore(); }
    if (mode === 'load') { const by = p < .55 ? mix(-20, 200, (p / .55) ** 2) : y(400) - th / 2; pic(c, 'barrel', 400, by + 3, 92); if (hit >= 1) word(c, `bends ${w.sag} mm`, 400, y(400) + 56, 22); }
    if (mode === 'rain') { for (let i = 0; i < 60; i++) { const x = v.X0 + (i * 137) % (v.X1 - v.X0), yy = v.Y0 + ((i * 71 + tick * 11) % (372 - v.Y0)); line(c, [[x, yy], [x - 4, yy + 16]], 'rgba(60,110,170,.45)', 3); } puff(c, 400, v.Y0 + 34, 1.5, 1); }
  } };
  const show = () => {
    const n = Object.values(seen).reduce((a, s) => a + (s.load ? 1 : 0) + (s.rain ? 1 : 0), 0);
    panel(`<p>${n ? 'Keep testing. You want something that stays stiff <b>and</b> lives outside for years.' : 'The old bridge was built out of whatever was lying about. Test these before you trust one with your legs.'}</p><div class="pw">${Object.keys(WOODS).map((k) => `<button class="${k === on ? 'on' : ''}" data-k="${k}"><img src="img/pi_${k}.webp" alt=""><b>${WOODS[k].n}</b><small>${seen[k].load ? 'Bends ' + WOODS[k].sag + ' mm. ' : ''}${seen[k].rain ? WOODS[k].wet : ''}</small></button>`).join('')}</div>`,
      [['Drop a barrel', () => run('load'), ''], ['Leave it in rain', () => run('rain'), ''], ...(n >= 4 ? [["I've picked one", choice]] : [])]);
    q('.pb').querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => { on = b.dataset.k; mode = ''; show(); }; });
  };
  const run = (m) => { mode = m; t0 = tick; const k = on; seen[k][m] = 1; G.sfx(m === 'load' ? 'bad' : 'ok'); show(); };
  const choice = () => choose('<p>So which one do you want for the planks?</p>', [
    ['Oak', true, 'Good pick. Stiffest of the three, and the rain hardly bothered it.'],
    ['Pine', false, "It's cheap and light, and it bent about the same as oak. But bare pine rots outside. You'd be back here doing this again in a few years."],
    ['MDF', false, "It's lovely and flat, which is great for a bedroom shelf. Out here it bent the most and then fell apart in the rain."]], reason);
  const reason = () => { on = 'oak'; mode = ''; choose('<p>Drift wants a proper reason, the kind that gets marks in DT. Why oak?</p>', [
    ["It's a hardwood with natural tannins, so it's tough and slow to rot outdoors", true, "That's the one. You named what it's got (tannins) and said what that does for a bridge outside."],
    ["It's a hardwood, and every hardwood is harder than every softwood", false, "Sounds right but it isn't. Balsa is a hardwood and you can squash it with your thumb. Hardwood means it comes from a broad-leaved tree."],
    ["It's a manufactured board, so there are no knots for it to snap at", false, "That describes MDF or plywood. Oak is a natural timber, sawn straight from the tree."]], bolts); };
  const bolts = () => choose("<p>One catch. Those same tannins attack ordinary steel and leave black stains. Which bolts?</p>", [
    ['Stainless steel', true, "Yep. Costs more, but it won't rust and the oak won't eat it."],
    ['Mild steel, painted black', false, "Fine till the paint gets scratched, and it will, the first time you tighten one. Then it rusts from the inside."],
    ['Mild steel, but thicker ones', false, "Thicker just means it takes longer to rust through. You'd still have black streaks by spring."]],
    () => stepDone(0, "<p><b>That's the wood sorted.</b> Oak planks, stainless bolts.</p><p>Next is the rope. If the posts aren't tied back, the bridge pulls them straight over.</p>", 'Do the ropes', ropes));
  show();
}

// ===================================================================== 2. the ropes (Pythagoras)
function ropes() {
  head(1); let a = 6, b = 5, stage = 'drag', p = 0, goal = 0, lab = {}, won = 0;
  const U = 27, gx = 560, gy = 372;
  view = { box: () => (stage === 'proof' ? [200, 18, 400, 400] : stage === 'drag' ? [180, 160, 500, 270] : [gx - b * U - 50, gy - Math.max(a, 7) * U - 40, b * U + 170, Math.max(a, 7) * U + 110]), draw(c, v) {
    if (stage === 'proof') return proof(c);
    c.fillStyle = '#a9c763'; c.fillRect(v.X0, gy, v.X1 - v.X0, v.Y1 - gy); c.fillStyle = '#c6e07c'; c.fillRect(v.X0, gy, v.X1 - v.X0, 14);
    const lean = won ? 0 : stage === 'drag' ? 0 : .07 + Math.sin(tick / 30) * .012, px = gx - b * U, h = a * U;
    c.save(); c.translate(gx, gy + 8); c.rotate(lean); const w = 30; c.fillStyle = '#8a5a36'; box(c, -w / 2, -h - 14, w, h + 14, 8, '#9a6538'); box(c, -w / 2, -h - 14, 9, h + 14, 6, '#b57d4b'); box(c, -w / 2 - 4, -h - 6, w + 8, 12, 5, '#dcc08c'); c.restore();
    const tx = gx + Math.sin(lean) * h, ty = gy + 8 - Math.cos(lean) * h;
    if (stage === 'drag' || won) { ropeLine(c, [[tx, ty], [px, gy + 6]], 8); } else { ropeLine(c, [[tx, ty], [mix(tx, px, .5) + 20, mix(ty, gy, .5) + 50], [px, gy + 6]], 8); }
    box(c, px - 9, gy - 16, 18, 34, 6, '#6d4526'); box(c, px - 13, gy - 20, 26, 10, 5, '#8a5a36');
    if (stage === 'drag') { c.strokeStyle = 'rgba(110,37,133,.55)'; c.lineWidth = 4; c.beginPath(); c.arc(px, gy - 4, 26 + Math.sin(tick / 14) * 3, 0, 7); c.stroke(); }
    c.strokeStyle = '#fff'; c.lineWidth = 3; c.strokeRect(gx - 15 - 20, gy - 20, 20, 20);
    word(c, lab.a || a + ' m', gx + 62, gy - h / 2, 22); word(c, lab.b || b + ' m', (px + gx) / 2, gy + 44, 22);
    word(c, lab.c || Math.hypot(a, b).toFixed(1) + ' m', (px + tx) / 2 - 48, (gy + ty) / 2 - 10, 22, '#fff', '#6E2585');
  },
  down(x, y) { if (stage === 'drag' && y > 200) this.move(x); }, move(x) { if (stage === 'drag') { const n = clamp(Math.round((gx - x) / U), 1, 12); if (n !== b) { b = n; sums(); } } }, win() { won = 1; } };
  const sq = (x) => `${x}²`;
  const sums = () => { const e = q('.pb .ps'); if (e) e.innerHTML = `<span><b>${a * a}</b><small>${sq(a)}</small></span>+<span><b>${b * b}</b><small>${sq(b)}</small></span>=<span class="big"><b>${a * a + b * b}</b><small>rope²</small></span>`; };
  panel('<p>This rope holds the post up. <b>Drag the peg</b> along the ground and watch the rope change.</p><div class="ps"></div><p>Square the two straight sides, add them, and you always get the rope squared. Every time.</p>', [['Why does that work?', () => why()]]); sums();
  // four triangles in a square: slide them and the gap changes shape but not size
  const proof = (c) => {
    p += clamp(goal - p, -.018, .018); const e = ease(clamp(p, 0, 1)), A = 3, B = 4, s = 7, k = 50, X = 225, Y = 40, R = (x, y) => [X + x * k, Y + y * k];
    box(c, X - 9, Y - 9, s * k + 18, s * k + 18, 16, '#fff'); c.fillStyle = '#FFE48A'; c.fillRect(X, Y, s * k, s * k);
    [[[0, 0], [A, 0], [0, B], 0, 0], [[s, 0], [A, 0], [s, A], 0, B], [[s, s], [s, A], [B, s], -B, -A], [[0, s], [0, B], [B, s], A, 0]].forEach((t, i) => { c.beginPath(); t.slice(0, 3).forEach((z, j) => { const r = R(z[0] + t[3] * e, z[1] + t[4] * e); j ? c.lineTo(...r) : c.moveTo(...r); }); c.closePath(); c.fillStyle = i % 2 ? '#8b4ba3' : '#6E2585'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.lineJoin = 'round'; c.stroke(); });
    if (e < .04) word(c, 'rope²', X + 175, Y + 184, 26, '#2a2238', null);
    if (e > .96) { word(c, 'ground²', X + 5 * k, Y + 2 * k + 8, 24, '#2a2238', null); word(c, 'post²', X + 1.5 * k, Y + 5.5 * k + 8, 22, '#2a2238', null); }
  };
  const why = () => { stage = 'proof'; p = goal = 0; panel("<p>Four copies of the same triangle, sat in a box. The yellow gap in the middle is a square, and each side of it is the <b>rope</b>.</p><p>Now slide the triangles.</p>", [['Slide them', slid]]); };
  const slid = () => { goal = 1; panel("<p>Same box, same four triangles. So the yellow bit has to be the <b>same size</b> as before.</p><p>Only now it's two squares: one on the <b>post</b>, one on the <b>ground</b>. That's the whole of Pythagoras.</p>", [['Slide them back', () => { goal = 0; setTimeout(() => { if (stage === 'proof' && goal === 0) goal = 1; }, 2400); }, ''], ['Got it, use it', one]]); };
  const set = (x, y, l) => { stage = 'post'; a = x; b = y; won = 0; lab = l; };
  const one = () => { set(6, 8, { c: '? m' }); type("<p>Let's do the first post together. It's 6 m tall and the peg is 8 m away.</p><p>Square them both, then add. What do you get?</p>", 100, '', { 14: "That's 6 + 8. Square each one first.", 28: "That's doubling. 6² means 6 × 6.", 196: "You added first, then squared. It's 6² and 8² separately." }, '6 × 6 is 36 and 8 × 8 is 64. Put those together.', "36 + 64 = 100. That's the rope <b>squared</b>, so you're not done yet.", () => { won = 0; two(); }); view.win = () => {}; };
  const two = () => { view.win = () => { won = 1; lab = { c: '10 m' }; }; type('<p>Rope² = 100. So how long is the actual rope?</p>', 10, 'm', { 50: "That's half of 100. You want the number that times itself makes 100.", 100: "That's still the squared one. A 100 m rope would go right round the island." }, 'What times itself makes 100?', '10 m. The post stands up straight.', three); };
  const three = () => { set(5, 12, { c: '? m' }); view.win = () => { won = 1; lab = { c: '13 m' }; }; type("<p>Next post, on your own. It's <b>5 m</b> tall and the peg has to go <b>12 m</b> back. How much rope?</p>", 13, 'm', { 17: 'You added them. That would be the long way round, down the post and along the ground. The rope cuts the corner, so it has to be shorter than 17.', 169: "So close. That's the rope squared. Square root it.", 60: "That's 5 × 12. Square them, then add.", 34: 'Looks like you doubled them. Squaring is a number times itself.' }, '5² is 25 and 12² is 144. Add them, then square root.', '25 + 144 = 169, and √169 = 13.', four); };
  const four = () => { set(8, 15, { b: '? m', c: '17 m' }); view.win = () => { won = 1; lab = { b: '15 m', c: '17 m' }; }; type("<p>Last one's awkward. There's only one rope left and it's <b>17 m</b>. The post is <b>8 m</b>. How far away can the peg go?</p>", 15, 'm', { 18.8: "You added the squares. The 17 is already the longest side, so take away instead.", 353: 'You added the squares, and forgot the root. The 17 is already the longest side.', 9: "That's 17 − 8. You have to square them before you take away.", 225: "Nearly. That's the distance squared.", 25: "That's just adding them." }, 'The rope is the long side this time. So 17² − 8², then square root.', '289 − 64 = 225, and √225 = 15.', () => stepDone(1, '<p><b>Posts are up and they\'re not going anywhere.</b></p><p>Now something to walk on.</p>', 'Do the planks', planks)); };
}

// ===================================================================== 3. the planks
function planks() {
  head(2); let gap = 0, mode = '', t0 = 0, stage = 'gap', ok = {}, cut = 0, lx = null, side = 0;
  view = { box: () => (stage === 'saw' ? [200, 90, 520, 270] : stage === 'boards' ? [90, 110, 620, 230] : [170, 60, 460, 330]), draw(c, v) {
    if (stage === 'saw') return sawing(c, v); if (stage === 'boards') return boardPic(c, v);
    const cm = 9.2, pw = 20 * cm * .5, g = gap * cm * .5, n = Math.floor((v.X1 - v.X0) / (pw + g)) + 2, y = 190, e = Math.min(1, (tick - t0) / 60), sw = mode === 'rain' && gap < 3 ? e : 0;
    puff(c, 150, 420, 1.1); puff(c, 620, 450, 1.3);
    const x0 = 400 - pw / 2 - Math.ceil(n / 2) * (pw + g), at = (i) => x0 + i * (pw + g); ropeLine(c, [[v.X0, y - 6], [v.X1, y - 6]], 7); ropeLine(c, [[v.X0, y + 116], [v.X1, y + 116]], 7);
    for (let i = 0; i <= n; i++) { const up = sw * (i % 2 ? -14 : 9), im = G.IM.pi_plank; if (im && im.naturalWidth) { c.save(); c.translate(at(i) + pw / 2, y + 55 + up); c.rotate(sw * (i % 2 ? .05 : -.04)); c.drawImage(im, -pw / 2 - sw * 3, -75, pw + sw * 6, 150); c.restore(); } }
    if (mode === 'rain') { for (let i = 0; i < 50; i++) { const x = v.X0 + (i * 137) % (v.X1 - v.X0), yy = v.Y0 + ((i * 71 + tick * 11) % (v.Y1 - v.Y0)); line(c, [[x, yy], [x - 4, yy + 16]], 'rgba(60,110,170,.45)', 3); } }
    if (mode === 'walk') { const bad = gap > 8, stop = at(Math.ceil(n / 2)) - g / 2, x = mix(v.X0 - 30, bad ? stop : v.X1 + 60, bad ? Math.min(1, e * 1.2) : e), fell = bad && e > .84 ? (e - .84) / .16 : 0; c.save(); if (fell) { c.beginPath(); c.rect(v.X0, v.Y0, v.X1 - v.X0, y + 62 - v.Y0); c.clip(); } G.drawBlue2(c, x, y + 34 + fell * 30, 2.2, tick / 2); c.restore(); if (fell >= 1) word(c, 'Leg through the gap', x, y - 70, 20); }
    if (g > 14) { const x = at(Math.ceil(n / 2)); line(c, [[x - g, y + 152], [x, y + 152]], '#6E2585', 4); word(c, gap + ' cm', x - g / 2, y + 190, 20, '#fff', '#6E2585'); }
  },
  down(x) { if (stage === 'saw' && side) lx = x; }, move(x) { if (stage === 'saw' && lx != null && side && cut < 1) { cut = Math.min(1, cut + Math.abs(x - lx) / 1500); view.sx = clamp((view.sx || 0) + (x - lx), -90, 90); lx = x; if (cut >= 1) { G.sfx('build'); done(); } } }, up() { lx = null; } };
  const show = (txt, good) => { const b = panel(`<p>${txt}</p><label class="pg"><span>Gap between planks</span><input type="range" min="0" max="15" step="1" value="${gap}" aria-label="Gap between planks"><b>${gap} cm</b></label>`, [['Walk on it', () => run('walk'), ''], ['Rain on it', () => run('rain'), ''], ...(ok.walk && ok.rain ? [['That gap works', count]] : [])]);
    const r = b.querySelector('input'); r.oninput = () => { gap = +r.value; mode = ''; ok = {}; b.querySelector('.pg b').textContent = gap + ' cm'; const y = b.querySelector('.y'); if (y) y.remove(); }; };
  const run = (m) => { mode = m; t0 = tick; const bad = m === 'walk' ? gap > 8 : gap < 3; const mine = t0; setTimeout(() => { if (mine !== t0 || stage !== 'gap' || !el.classList.contains('on')) return; ok[m] = !bad; G.sfx(bad ? 'bad' : 'ok'); show(m === 'walk' ? (bad ? 'Leg straight through. Too wide.' : 'Nobody fell through. ' + (ok.rain ? '' : 'Now see what rain does to it.')) : (bad ? "Wet wood swells. There was nowhere for it to go, so the planks shoved each other up. They need a gap." : 'Water runs straight through, and the wood has room to swell. ' + (ok.walk ? '' : 'Can you still walk on it though?'))); }, 1150); };
  show('Do you even need gaps? Try a few and find out what goes wrong.');
  const count = () => { gap = 5; mode = ''; stage = 'fixed'; type("<p>Drift says go with <b>5 cm</b>. Each plank is <b>20 cm</b> wide.</p><p>So one plank and its gap use up 25 cm. How many fit in 1 metre?</p>", 4, 'planks', { 5: "That's 100 ÷ 20, so there'd be no gaps at all. They'd buckle.", 20: "That's 100 ÷ 5. You've counted gaps only." }, '1 metre is 100 cm. How many 25s in 100?', '4 every metre. That number does all the work now.', all); };
  const all = () => type('<p>The bridge is <b>24 metres</b> long. How many planks do you need?</p>', 96, 'planks', { 120: 'That works if the planks touch. You left out the gaps.', 480: "That's 2400 ÷ 5, so you've only counted the gaps.", 6: "You divided 24 by 4. There are 4 in every metre, so it's going to be a lot more than 24.", 24: "That's one a metre. You just found out how many fit in each one." }, "4 in every metre, and there are 24 metres.", '24 × 4 = 96. Drift goes a bit pale.', boards);
  const boardPic = (c, v) => { // 3 m of oak, 190 to the metre
    c.fillStyle = '#d9b27c'; c.fillRect(v.X0, 262, v.X1 - v.X0, v.Y1 - 262); c.fillStyle = '#e6c492'; c.fillRect(v.X0, 262, v.X1 - v.X0, 14);
    const X = 115, m = 190; board(c, 'oak', X, X + m * 3, 80, () => 226, { flat: 1 });
    const dim = (x0, x1, y, t, on) => { line(c, [[x0 + 4, y], [x1 - 4, y]], on ? '#6E2585' : '#2a2238', 4); word(c, t, (x0 + x1) / 2, y + 7, 19, on ? '#fff' : '#2a2238', on ? '#6E2585' : '#fff'); };
    dim(X, X + m * 3, 146, '3 m'); line(c, [[X + 1.2 * m, 192], [X + 1.2 * m, 260]], '#2a2238', 3, [9, 7]); dim(X, X + 1.2 * m, 300, '1.2 m', 1);
    if (cuts) { line(c, [[X + 2.4 * m, 192], [X + 2.4 * m, 260]], '#2a2238', 3, [9, 7]); dim(X + 1.2 * m, X + 2.4 * m, 300, '1.2 m', 1); word(c, '60 cm left', X + 2.7 * m, 232, 17, '#665a73'); }
  };
  let cuts = 0;
  const boards = () => { stage = 'boards'; view.win = () => { cuts = 1; }; type("<p>Bram sells oak in <b>3 metre</b> boards. Each plank is <b>1.2 metres</b> long.</p><p>How many boards for all 96?</p>", 48, 'boards', { 39: "You shared out the total length. But the last bit of each board is only 60 cm, and you can't walk on two halves glued together.", 38.4: "That's the total length ÷ 3. But the last 60 cm of each board is too short to be a plank, so it doesn't count.", 38: "That's the total length ÷ 3. The last 60 cm of each board is too short to use.", 40: "That's 2.4 planks a board. You can't get 0.4 of a plank, so round that down first.", 32: "You've got 3 planks out of a board. 3 × 1.2 is 3.6 m, which is longer than the board.", 96: "That's one plank per board. You can get more than that out of 3 metres.", 192: 'Other way round. Two planks come out of every board, so you need fewer boards than planks.' }, 'How many whole 1.2 m planks come out of one 3 m board? Then share 96 by that.', '2 planks a board, 60 cm left over. 96 ÷ 2 = 48. The leftovers make good steps.', () => { view.win = null; mark(); }); };
  const sawing = (c, v) => {
    c.fillStyle = '#d9b27c'; c.fillRect(v.X0, 300, v.X1 - v.X0, v.Y1 - 300); c.fillStyle = '#e6c492'; c.fillRect(v.X0, 300, v.X1 - v.X0, 14);
    const y = 196, h = 104, L = 470, k = side ? 16 : 0, fall = cut >= 1 ? Math.min(1, (tick - t0) / 20) : 0;
    board(c, 'oak', L + k - 5 - 880, L + k - 5, h, () => y + h / 2, { flat: 1, u1: .78 });
    c.save(); c.translate(L + k + 5, y); c.rotate(fall * .5); board(c, 'oak', 0, 250, h, () => h / 2 + fall * 26, { flat: 1, u0: .78 }); c.restore();
    if (cut < 1) { const i = G.IM.pi_b_oak; if (i && i.naturalWidth) c.drawImage(i, i.naturalWidth * .775, i.naturalHeight * cut, 12, i.naturalHeight * (1 - cut), L + k - 7, y + cut * h, 14, h - cut * h); }
    line(c, [[L, y + 5], [L, y + h - 5]], '#2a2238', 3, [9, 7]); if (!side || cut >= 1) { word(c, 'your plank', 320, y - 22, 19); word(c, 'leftover', 600, y - 22, 19, '#665a73'); }
    if (side && cut < 1) { const i = G.IM.pi_saw; if (i && i.naturalWidth) { c.save(); c.translate(L + k + (view.sx || 0), y + cut * h - 8); c.scale(-1, 1); c.rotate(-.12); c.drawImage(i, -170, -66, 300, 110); c.restore(); } }
  };
  const mark = () => { stage = 'saw'; cut = 0; side = 0; choose("<p>First cut. The line is at exactly 1.2 m. The saw blade is about 2 mm thick, and whatever it touches turns to dust. Where do you cut?</p>", [
    ['Just on the leftover side of the line', true, 'Yes. The blade eats into the bit you\'re not using. DT calls that the waste side.'],
    ['Right down the middle of the line', false, 'Then the blade takes a millimetre off your plank. Do that 96 times and nothing lines up.'],
    ['Just on the plank side, to be safe', false, "That makes the plank too short. You can always shave a bit off later, but you can't put it back."]], () => { side = 1; panel('<p><b>Drag the saw</b> back and forth. Long strokes.</p>'); }, 'Pick up the saw'); };
  const done = () => { t0 = tick; stepDone(2, '<p><b>One down, 95 to go.</b> Drift and Bram get through the rest while you have a drink.</p><p>It looks like a bridge now. Nobody\'s stood on it yet though.</p>', 'Do the load test', load); };
}

// ===================================================================== 4. the load test
function load() {
  head(3); const L = 90, R = 710, Y = 196, H = 92; let stage = 'slide', at = 200, n = 0, bad = '', fixed = 0, bob = 0, tried = {};
  const sagAt = (u) => 4 * u * (1 - u);
  view = { box: [40, 80, 720, 260], draw(c, v) {
    c.fillStyle = '#8f5637'; box(c, v.X0 - 40, Y + 12, L - v.X0 + 30, v.Y1 - Y + 40, 24, '#a5683f'); box(c, v.X0 - 40, Y - 2, L - v.X0 + 44, 28, 14, '#c6e07c'); box(c, R + 10, Y + 12, v.X1 - R + 40, v.Y1 - Y + 40, 24, '#b5744a'); box(c, R - 4, Y - 2, v.X1 - R + 50, 28, 14, '#f3dfa6');
    puff(c, 300, 425, 1.2); puff(c, 540, 440, 1.1);
    const u0 = clamp((at - L) / (R - L), .02, .98), wob = (bob *= .985) * Math.sin(tick / 5), k = stage === 'slide' || stage === 'free' ? 1 : n * .55;
    const y = (u) => Y + 26 * sagAt(u) + (stage === 'slide' || stage === 'free' ? 78 * sagAt(u0) * (u < u0 ? u / u0 : (1 - u) / (1 - u0)) : k * 17 * sagAt(u)) + wob * sagAt(u);
    const lean = bad === 'post' && !fixed ? .24 : 0, pts = (h) => Array.from({ length: 25 }, (_, i) => [L + (R - L) * i / 24, y(i / 24) - h * (1 - .22 * sagAt(i / 24))]);
    const hand = pts(H), deck = pts(0); hand[24] = [R + lean * H, hand[24][1] + lean * 26];
    for (let i = 2; i < 24; i += 2) line(c, [hand[i], deck[i]], '#c79f66', 3.5);
    if (bad === 'rope' && !fixed) { ropeLine(c, hand.slice(0, 7)); ropeLine(c, hand.slice(8)); const [a, b] = [hand[6], hand[8]]; line(c, [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 9], b], '#c79f66', 2); for (const [z, s] of [[a, 1], [b, -1]]) for (const o of [-9, -3, 4, 10]) line(c, [z, [z[0] + s * 13, z[1] + o]], '#e6cc98', 2.5); } else ropeLine(c, hand);
    for (let i = 0; i < 30; i++) { const u = (i + .5) / 30, off = bad === 'plank' && !fixed && i === 18; c.save(); c.translate(L + (R - L) * u, y(u) + (off ? 16 : 0)); c.rotate(off ? .75 : Math.atan2(y(u + .01) - y(u - .01), (R - L) * .02)); box(c, -8.5, -4, 17, 11, 3, i % 2 ? '#b57d4b' : '#a5703f'); c.restore(); }
    pic(c, 'post', L - 6, Y + 14, H + 30); pic(c, 'post', R + 6, Y + 14, H + 30, { rot: lean });
    const cone = (u) => { const i = G.IM.cone; if (i && i.naturalWidth) { const h = 46, w = i.naturalWidth * h / i.naturalHeight; c.drawImage(i, L + (R - L) * u - w / 2, y(u) - h - 1, w, h); } };
    if (stage === 'slide' || stage === 'free') { cone(u0); word(c, `sinks ${Math.round(4 + 34 * sagAt(u0))} cm`, clamp(L + (R - L) * u0, 130, 670), y(u0) + 54, 21, '#fff', '#6E2585'); } else for (let i = 0; i < n; i++) cone(.5 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .085);
  },
  down(x, y0) { if (stage === 'slide') return this.move(x); if (stage === 'find') tap(x, y0); }, move(x) { if (stage === 'slide') { at = clamp(x, L + 12, R - 12); tried[Math.round((at - L) / (R - L) * 4)] = 1; if (Object.keys(tried).length >= 4 && !tried.k) { tried.k = 1; ready(); } } } };
  panel("<p>Archie's lending you a cone full of sand, 40 kg. <b>Drag it along the bridge.</b> Watch how far it sinks.</p>");
  const ready = () => goOn("I've seen enough", worst);
  const worst = () => { stage = 'free'; at = 400; choose('<p>So where does the bridge have to work hardest, and why?</p>', [
    ["In the middle, because it's furthest from both posts", true, "Right. Near a post, that post does most of the lifting. In the middle nobody's close enough to help."],
    ["At the ends, because that's where it's tied on", false, "The knots do take a pull, but look at the numbers when you dragged it. The ends hardly moved."],
    ['Same everywhere, because the weight is the same', false, "Same weight, yes. But it sank a lot more in some places than others. Drag it back and check."]], pile); };
  const pile = () => { stage = 'pile'; n = 0; bad = pick(['rope', 'post', 'plank']); fixed = 0; add('Load it up, one cone at a time. All seven, if she holds.'); };
  const add = (t) => panel(`<p>${t}</p><p class="big">${n} ${n === 1 ? 'cone' : 'cones'} on <small>${n * 40} kg</small></p>`, [[n ? 'Another cone' : 'Put a cone on', () => { n++; bob = 6; G.sfx('ok'); if (n === 4 && !fixed) { bob = 26; G.sfx('bad'); stage = 'find'; return panel("<p><b>Whoa.</b> That's not a good wobble.</p><p>Something's not right. Look along the bridge and <b>tap what's wrong</b>.</p>"); } if (n >= 7) return setTimeout(held, 500); add(n < 4 ? 'Holding.' : 'Much better. Keep going.'); }]]);
  const tap = (x, y0) => { const spot = { rope: [L + (R - L) * .29, Y - 50], post: [R + 10, Y - 40], plank: [L + (R - L) * .617, Y + 60] }[bad]; if (Math.hypot(x - spot[0], y0 - spot[1]) < 78) { fixed = 1; stage = 'pile'; bob = 4; G.sfx('build'); return add({ rope: 'Frayed rope. You splice in a new bit and pull it tight.', post: 'That post was leaning, because its rope had gone slack. You tighten it back up.', plank: 'A plank with a bolt missing. You put the bolt in and it sits flat.' }[bad]); } G.sfx('bad'); note("That bit's fine. Look for something that doesn't match the rest."); };
  const held = () => { if (!el.classList.contains('on')) return; bob = 5; type("<p><b>All seven. It holds.</b></p><p>Before anyone walks on it you need a limit. The ropes snap at <b>900 kg</b>. Bridges never go past a <b>third</b> of that, just in case. If a person is about <b>75 kg</b>, how many at once?</p>", 4, 'people', { 12: "That's 900 ÷ 75, so the ropes would be right at snapping point. Take a third first.", 300: "300 kg is the safe weight. How many 75 kg people is that?", 36: "That's 3 times too many, not a third. You'd all be in the clouds.", 3: "Not quite, you can fit one more in 300 kg." }, 'A third of 900 is 300. How many 75s in 300?', "900 ÷ 3 = 300, and 300 ÷ 75 = 4. That's called a safety factor of 3.", finish); };
  const finish = () => { const first = D().step < 4; if (first) { D().step = 4; G.S.gems += PIR.kit.earn(20); D().got.bridge = 4; } G.save(); hide(); G.go(WM, 1120 + OX, 726 + OY); G.sfx('build'); G.confetti(1190 + OX, 700 + OY); setTimeout(() => G.confetti(1300 + OX, 720 + OY), 500); hud();
    G.chat('drift', first ? ['You did it. You actually did it.', "I've been flying round that gap for a year, feeling sorry for myself.", 'Here, I kept these from my last trip. 4 doubloons. Go on, you go first.'] : ['Solid as ever.'], [{ t: 'Walk across', go: cross }, { t: 'In a minute' }]); };
}

// ===================================================================== Mathland's side
const broken = [0, 1, 2, 3, 14, 15];
function mathUnder(c, t) { // drawn behind Mathland: the bridge and the island far away
  const X = 1190, Y = 762, X2 = 1730, Y2 = 850, up = built(), y = (u) => mix(Y, Y2, u) + 150 * u * (1 - u);
  G.vecIsland(c, 1960, 880, 260, 128, 96, SAND); pic(c, 'palm', 1800, 852, 92); pic(c, 'light', 1868, 830, 100); pic(c, 'wreck', 2010, 872, 150, { rot: -.05 }); pic(c, 'palm2', 2130, 880, 74);
  const N = 26, P = Array.from({ length: N + 1 }, (_, i) => [mix(X, X2, i / N), y(i / N)]), hi = (p, i) => [p[0], p[1] - 44 * (1 - .012 * i)];
  if (up && G.SNAP && !window.MLIVE) return; // the map draws the finished bridge itself, all the way across
  if (up) { ropeLine(c, P.map(hi), 4); for (let i = 0; i < N; i++) { const s = 1 - .016 * i, i0 = G.IM.pi_plank, h = 54 * s, w = 17 * s; if (i0 && i0.naturalWidth) c.drawImage(i0, P[i][0], P[i][1] - h / 2, w, h); } ropeLine(c, P.map(([x, y0], i) => [x, y0 + 26 * (1 - .016 * i)]), 4); ropeLine(c, P.map(([x, y0], i) => [x + 4, y0 - 20 * (1 - .012 * i)]), 4); return; }
  const sw = Math.sin(t / 40) * 6; ropeLine(c, [P[0], [1235, 800], [1262 + sw, 868], [1258 + sw * 1.6, 930]], 4); ropeLine(c, [[P[0][0], P[0][1] - 40], [1240, 760], [1290 + sw, 822], [1296 + sw * 1.7, 890]], 4);
  [[1206, 772, .15], [1228, 786, .4], [1248 + sw * .6, 822, .9]].forEach(([x, yy, r], i) => pic(c, i === 1 ? 'snap' : 'plank', x, yy + 26, 54, { rot: r }));
}
function mathEnts() { return [{ y: 730, d: (c) => pic(c, 'post', 1196, 738, 64) }, { y: 792, d: (c) => pic(c, 'post', 1184, 800, 66) }, ...(built() ? [] : [{ y: 770, d: (c) => pic(c, 'snap', 1118, 800, 40, { rot: 1.2 }) }])]; }
// Paying to have it done (Salman's own game only). It gives no bridge gems or doubloons back.
function skip() {
  const F = G.FAST, left = (4 - D().step) * 25, o = G.over(`<h2>Pay for the bridge</h2><p>Drift can get a crew in. You can still do the wood, the ropes and the maths another time.</p>${F.html(left, 'the bridge')}<p><button class="btn alt" id="x">Not now</button></p>`);
  o.querySelector('#x').onclick = G.close;
  F.wire(o, left, 'bridge', () => { D().step = 4; G.save(); G.close(); G.sfx('build'); G.confetti(1190 + OX, 700 + OY); G.toast('The bridge is up'); });
}
function atGap() {
  if (built()) return cross();
  const d = D(), go = { t: d.step ? 'Carry on building' : "Yeah, let's rebuild it", go: () => build() }, not = { t: 'Not now' }, pays = G.FAST && G.FAST.on && d.story ? [{ t: 'Pay to get it finished', go: skip }] : [];
  if (d.story) return G.chat('drift', [d.step ? `${['', 'Wood\'s done. Ropes next.', 'Posts are up. We need planks.', 'It looks like a bridge! Now, will it hold?'][d.step]}` : 'So? Fancy fixing a bridge?'], [go, ...pays, not]);
  d.story = 1; G.save();
  G.chat('drift', ['See that rope flapping about? That used to be a bridge.', window.Y7 ? "Mathland's on the other side. Proper pirate place. I was over there all the time." : "I found an island on the other side, ages back. Proper pirate place. I was over there all the time.", 'Then the big storm came through and wrecked it. Haven\'t been across since.', "Heard you're good at DT and maths... Perhaps you'd help?"], ask(go));
}
const ask = (go) => [go, { t: "What's over there?", r: ["A captain who won't stop talking. A parrot who gets everything wrong. A monkey who'll have the money out of your pocket.", 'And doubloons, just lying in the sand. Nobody\'s picked any up since the storm.'], then: [go, { t: 'Maybe later' }] }, { t: "Can't you just fly there?", r: ['Tried it. The wind round that island spins the airship like a leaf.', 'It\'s the bridge or nothing.'], then: [go, { t: 'Maybe later' }] }, { t: 'Maybe later' }];
function cross() { G.go(bridge, 74, deckY(74)); lastX = 74; }

// ===================================================================== walking across
const LEN = 1400, DY = 520; let lastX = 0;
const deckY = (x) => DY + 56 * 4 * clamp(x / LEN, 0, 1) * (1 - clamp(x / LEN, 0, 1));
function bridgeScene() {
  const dip = (x, t) => (Math.abs(x - G.P.x) < 130 ? 5 * Math.exp(-(((x - G.P.x) / 55) ** 2)) : 0) + Math.sin(t / 46 + x / 210) * 2.2 * 4 * (x / LEN) * (1 - x / LEN);
  const hy = (x) => deckY(x) - 74 + 26 * 4 * (x / LEN) * (1 - x / LEN) * .5;
  return { id: 'pbridge', wip: { id: 'pbridge', name: 'the bridge', b: 'drift' }, pir: 1, w: LEN, h: 1000, props: [], npcs: [], spots: [], doors: [],
    blocked(x, y) { return x < 8 || x > LEN - 8 || Math.abs(y - deckY(x) - 4) > 24; },
    draw(c, t) {
      const P = G.P; if (P.x !== lastX) { P.y = clamp(P.y + deckY(P.x) - deckY(lastX), deckY(P.x) - 18, deckY(P.x) + 26); lastX = P.x; }
      if (P.x < 30) return leaveBridge(() => { G.go(WM, 1128 + OX, 742 + OY); }, c, t); if (P.x > LEN - 30) return leaveBridge(land, c, t);
      const wx = ((t * .55) % 2600) - 500; pic(c, 'whale', wx, 860 + Math.sin(t / 70) * 26, 230, { rot: Math.sin(t / 90) * .05, flip: 1 });
      for (let i = 0; i < 9; i++) puff(c, ((i * 263 + t * (.2 + (i % 3) * .1)) % 2300) - 400, 760 + (i * 97) % 260, 1 + (i % 3) * .4, .82);
      G.vecIsland(c, -590, 560, 660, 384, 225, window.Y7 ? undefined : G.WSC.math.wip.tint); G.vecIsland(c, LEN + 590, 560, 660, 400, 240, SAND); pic(c, 'palm', LEN + 90, 470, 270); pic(c, 'grass', LEN + 40, 610, 34);
      const xs = Array.from({ length: 57 }, (_, i) => i * LEN / 56); ropeLine(c, xs.map((x) => [x, hy(x) - 32 + dip(x, t)]), 7); for (let i = 3; i < 56; i += 4) line(c, [[xs[i], hy(xs[i]) - 32 + dip(xs[i], t)], [xs[i], deckY(xs[i]) - 34 + dip(xs[i], t)]], '#c79f66', 4);
      const im = G.IM.pi_plank; if (im && im.naturalWidth) for (let x = 14; x < LEN - 10; x += 27) { c.save(); c.translate(x, deckY(x) + 4 + dip(x, t)); c.rotate(Math.sin(x) * .015); c.drawImage(im, -11.5, -42, 23, 86); c.restore(); }
      ropeLine(c, xs.map((x) => [x, deckY(x) - 36 + dip(x, t)]), 6); ropeLine(c, xs.map((x) => [x, deckY(x) + 42 + dip(x, t)]), 6);
      drawCoins(c, t, 'b');
    },
    ents(c, t) { const xs = Array.from({ length: 57 }, (_, i) => i * LEN / 56), f = (x) => deckY(x) + 14 + dip(x, t);
      return [{ y: DY - 40, d: () => { pic(c, 'post', 6, DY - 28, 112); pic(c, 'post', LEN - 6, DY - 28, 112); } }, { y: 990, d: () => { ropeLine(c, xs.map((x) => [x, f(x)]), 7); for (let i = 1; i < 56; i += 4) line(c, [[xs[i], f(xs[i])], [xs[i], deckY(xs[i]) + 42 + dip(xs[i], t)]], '#c79f66', 4); pic(c, 'post', 6, DY + 66, 118); pic(c, 'post', LEN - 6, DY + 66, 118); gulls(c, t, LEN); } }]; } };
}
let leaving = 0; function leaveBridge(f) { if (leaving) return; leaving = 1; setTimeout(() => { leaving = 0; f(); hud(); }, 0); }
function gulls(c, t, w) { for (let i = 0; i < 3; i++) { const x = ((t * (1.1 + i * .3) + i * 700) % (w + 900)) - 400; pic(c, 'gull', x, 230 + i * 70 + Math.sin(t / 30 + i * 2) * 14, 52 - i * 6, { sy: 1 + Math.sin(t / 9 + i) * .1 }); } }

// ===================================================================== the island
const EL = { cx: 900, cy: 640, rx: 860, ry: 490 }, POOL = { cx: 820, cy: 1006, rx: 372, ry: 116 };
const inEl = (e, x, y) => ((x - e.cx) / e.rx) ** 2 + ((y - e.cy) / e.ry) ** 2;
// picture, x, y, height, how wide it blocks, how deep
const PROPS = [['light', 430, 372, 330, 60, 34], ['palm', 300, 470, 290, 14, 10], ['wheel', 660, 376, 118, 34, 12], ['hut', 945, 372, 236, 118, 60], ['palm2', 1130, 300, 220, 14, 10], ['stall', 520, 746, 186, 98, 40], ['cannon', 1560, 776, 116, 66, 26], ['anchor', 1130, 640, 84, 26, 10], ['chest', 1500, 640, 58, 34, 18], ['barrel', 1086, 575, 58, 24, 12], ['barrel', 1048, 590, 58, 24, 12], ['rocks', 1290, 1012, 74, 50, 16], ['drift', 640, 850, 48, 26, 8], ['palm', 1650, 640, 280, 14, 10], ['palm2', 330, 860, 220, 14, 10], ['palm2', 1420, 330, 230, 14, 10], ['sign', 262, 612, 128, 14, 8], ['rocks', 700, 270, 62, 44, 14], ['grass', 560, 330, 30, 0, 0], ['grass', 340, 480, 28, 0, 0], ['grass', 1160, 306, 30, 0, 0], ['grass', 1620, 660, 30, 0, 0], ['grass', 1230, 900, 28, 0, 0], ['grass', 300, 870, 26, 0, 0], ['bottle', 1180, 860, 30, 10, 6]];
const WRECK = { x: 1310, y: 560, h: 500 };
// doubloons: id, x, y, where the turtle says it is, and how it's hidden
const FIND = [['c1', 250, 720, 'near the bridge. You walked straight past it'], ['c2', 470, 420, "round the foot of the lighthouse"], ['c3', 1180, 330, 'up the top, by the short palm behind the hut'], ['c4', 380, 800, 'under a crab. Get close and he shuffles off', 'crab0'], ['c5', 1420, 900, 'under the other crab, down by the front', 'crab1'], ['c6', 690, 868, 'by the driftwood'], ['c7', 1610, 700, 'over by the cannon, past the wreck'], ['c8', 1450, 372, 'behind the wreck, right at the back'], ['c9', 790, 300, 'at the back, somewhere past the rocks'], ['c10', 1240, 1040, 'down the far side of the lagoon, by the starfish'], ['c11', 1060, 640, 'in one of the barrels. Have a rummage', 'barrel'], ['c12', 1330, 640, 'inside the wreck. Stick your arm in the hole', 'wreck']];
const BC = [['b1', 700, 0, 'halfway across the bridge']];
let crabs, monkey, turtle, wash = [], washDay = '';
const shut = (n, t) => () => G.chat('surd', t, [{ t: 'I\'ll come back' }], 'Captain Surd');
function tide() { // four new ones every day, same places all day
  if (washDay === today()) return; washDay = today(); let s = daySeed() * 9301 + 49297; const rn = () => (s = (s * 9301 + 49297) % 233280) / 233280; wash = [];
  for (let i = 0; i < 900 && wash.length < 4; i++) { const x = 160 + rn() * 1480, y = 230 + rn() * 840; if (inEl(EL, x, y) < .8 && inEl(EL, x, y) > .3 && !isle.blocked(x, y) && !isle.blocked(x + 20, y) && !isle.blocked(x - 20, y) && wash.every((w) => Math.hypot(w[1] - x, w[2] - y) > 260)) wash.push(['t' + daySeed() + '-' + wash.length, x, y]); }
}
const hidden = (f) => f[4] && (/crab/.test(f[4]) ? !crabs[+f[4][4]].off : true);
const live = (k) => (k === 'b' ? BC.map((f) => [f[0], f[1], deckY(f[1])]) : FIND.filter((f) => !hidden(f)).concat(wash)).filter((f) => !D().got[f[0]]);
function drawCoins(c, t, k) {
  for (const f of live(k)) {
    const x = f[1], y = f[2], near = Math.hypot(G.P.x - x, G.P.y - y); if (near < 36 && G.mode === 'walk') { take(f[0], x, y); continue; }
    c.fillStyle = 'rgba(90,60,20,.2)'; c.beginPath(); c.ellipse(x, y + 1, 13, 4, 0, 0, 7); c.fill();
    const i = G.IM.pi_dub, s = Math.cos(t / 22 + x); if (i && i.naturalWidth) { c.save(); c.translate(x, y - 15 - Math.abs(Math.sin(t / 26 + x)) * 4); c.scale(Math.max(.16, Math.abs(s)), 1); c.drawImage(i, -13, -13, 26, 26); c.restore(); }
    if ((t + Math.round(x)) % 160 < 26) { const a = Math.sin(((t + Math.round(x)) % 160) / 26 * Math.PI); line(c, [[x + 11, y - 30 - 6 * a], [x + 11, y - 30 + 6 * a]], '#fff', 2.5); line(c, [[x + 11 - 6 * a, y - 30], [x + 11 + 6 * a, y - 30]], '#fff', 2.5); }
  }
}
function take(id, x, y, n = 1) { D().got[id] = n; bits.push({ x, y, t: 0 }); G.sfx('ok'); G.save(); hud(1); const left = FIND.filter((f) => !D().got[f[0]]).length; if (/^c/.test(id)) G.toast(left ? `Doubloon! ${left} still hidden` : 'That\'s every hidden one. Nice'); if (/^c/.test(id) && !left && !D().all) { D().all = 1; D().got.all = 5; G.save(); hud(1); G.confetti(x, y - 40); setTimeout(() => G.toast('All 12 found. Captain Surd throws in 5 more'), 2300); } }
let bits = [];
let pill; function hud(up) { if (!pill) { pill = document.createElement('div'); pill.id = 'pihud'; pill.className = 'hp'; pill.innerHTML = '<img src="img/pi_dub.webp" alt="Doubloons"><b></b>'; document.body.append(pill); } pill.querySelector('b').textContent = coins(); if (up) { pill.classList.remove('up'); void pill.offsetWidth; pill.classList.add('up'); } }

function islandScene() {
  crabs = [{ x: 380, y: 806, x0: 380, off: 0 }, { x: 1420, y: 906, x0: 1420, off: 0 }]; monkey = { id: 'minus', x: 1190, y: 720 }; turtle = { id: 'pi', x: 1290, y: 900 };
  const sc = { id: 'pisle', wip: { id: 'pisle', name: 'the pirate island', b: 'surd' }, pir: 1, w: 1800, h: 1300, props: [],
    npcs: [{ id: 'surd', x: 800, y: 600 }, { id: 'polly', x: 884, y: 622 }, monkey, turtle],
    doors: [{ id: 'pback', x: 128, y: 652, name: window.Y7 ? 'Bridge home' : 'Bridge to Mathland', go: () => { G.go(bridge, LEN - 74, deckY(LEN - 74)); lastX = LEN - 74; } }],
    spots: [
      { id: 'pw', x: 1330, y: 602, name: 'Shipwreck', go: peek }, { id: 'pba', x: 1066, y: 622, name: 'Rummage in the barrels', go: rummage },
      { id: 'pl', x: 430, y: 408, name: 'Lighthouse', go: shut('light', ['The Lighthouse. Dark since the storm. My keeper got blown clean off the balcony.', "Angles, that light. Point it wrong and ships hit the rocks. I'll need someone sharp once the keeper's back."]) },
      { id: 'pwh', x: 660, y: 408, name: "Ship's Wheel", go: shut('wheel', ["Hands off the wheel! It still steers, but the numbers have fallen off it.", 'My helmsman can put them back. Once somebody finds my helmsman.']) },
      { id: 'ph', x: 945, y: 408, name: 'Counting House', go: shut('hut', ['The Counting House. Locked. My purser had the key, and my purser is somewhere over there.', '*waves at the entire sky*']) },
      { id: 'pst', x: 520, y: 784, name: 'Trading Post', go: shut('stall', ["Trading Post. Doubloons in, treasure out. Nobody to mind the till yet.", "Hang on to your doubloons. You'll want them the minute it opens."]) },
      { id: 'pc', x: 1560, y: 812, name: 'Cannon', go: shut('cannon', ["Lovely, isn't it? Fires in a perfect curve. I've got no gunner to aim it though.", 'And I am not allowed. Not after last time.']) },
      { id: 'pch', x: 1500, y: 676, name: 'Locked chest', go: shut('chest', ['That chest? No idea what\'s in it. The map that says where the key is got torn to bits in the storm.', 'If a piece turns up, you\'ll be the first to know.']) }],
    blocked(x, y) { const big = PIR.land5; if (big ? !big.free(x, y) : inEl(EL, x, y) > .86) return true; if (inEl(POOL, x, y) < 1) return true; if (x > 1075 && x < 1545 && y > 478 && y < 570) return true; for (const [, px, py, , w, d] of PROPS) if (w && Math.abs(x - px) < w && y > py - d && y < py + 6) return true; return false; },
    draw(c, t) {
      tide(); const P = G.P;
      const wx = 2300 - ((t * .5) % 3400); pic(c, 'whale', wx, 150 + Math.sin(t / 80) * 20, 210, { rot: Math.sin(t / 90) * .04 });
      if (PIR.land5) PIR.land5.draw(c, t); else G.vecIsland(c, EL.cx, EL.cy, EL.rx, EL.ry, 235, SAND);
      c.lineCap = 'round'; c.strokeStyle = 'rgba(201,160,82,.22)'; c.lineWidth = 5; for (const [x, y, w] of [[520, 560, 60], [1180, 480, 70], [1500, 860, 54], [260, 760, 40], [760, 760, 80], [980, 800, 60], [620, 480, 46], [1360, 760, 64], [1040, 440, 40]]) { c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x, y - 14, x + w, y); c.stroke(); }
      c.fillStyle = 'rgba(176,132,62,.3)'; for (let i = 0; i < 34; i++) { const u = i / 33, x = mix(170, 760, u), y = 652 + Math.sin(u * 5) * 16 + (i % 2 ? 7 : -7); c.beginPath(); c.ellipse(x, y, 7, 4, .1, 0, 7); c.fill(); }
      const L = G.IM.pi_lagoon; if (L && L.naturalWidth) { const w = 770, h = w * L.naturalHeight / L.naturalWidth; c.drawImage(L, POOL.cx - w / 2, 892, w, h); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; for (let i = 0; i < 5; i++) { const x = 640 + i * 84 + Math.sin(t / 34 + i) * 9, y = 972 + (i % 3) * 22; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 28, y); c.stroke(); } for (let i = 0; i < 6; i++) { const k = ((t * 1.6 + i * 37) % 170) / 170, x = 760 + i * 24; line(c, [[x, 1146 + k * 150], [x, 1166 + k * 150]], `rgba(255,255,255,${.6 * Math.sin(k * 3.14)})`, 4); } }
      if (!PIR.land5) for (let i = 0; i < 6; i++) puff(c, ((i * 390 + t * .25) % 2300) - 200, 1380 + (i * 61) % 90, 1.1 + (i % 3) * .3, .85);
      pic(c, 'post', 96, 622, 78); pic(c, 'post', 84, 700, 80);
      crabs.forEach((k, i) => { const d = Math.hypot(P.x - k.x0, P.y - k.y); if (d < 95) k.off = 1; const to = k.x0 + (k.off ? (i ? 78 : -84) : 0); k.go = Math.abs(to - k.x) > 2; k.x += clamp(to - k.x, -3.4, 3.4); });
      roam(t); drawCoins(c, t, 'i'); if (PIR.under) PIR.under(c, t);
    },
    ents(c, t) {
      const E = PROPS.map(([n, x, y, h]) => ({ y, d: () => { const p = G.P, w = h * .4, hide = p.y < y - 8 && p.y > y - h && Math.abs(p.x - x) < w * .8 && h > 90; pic(c, n, x, y, h, { a: hide ? .5 : 1, rot: /palm/.test(n) ? Math.sin(t / 70 + x) * .012 : 0 }); } }));
      E.push({ y: WRECK.y, d: () => { const p = G.P, h = p.y < WRECK.y - 60 && Math.abs(p.x - WRECK.x) < 240 && p.y > 200; const m = PIR.ship && PIR.ship(); pic(c, m ? m[0] : 'wreck', WRECK.x, WRECK.y + 8, m ? m[1] : WRECK.h, { rot: m ? -.03 : -.06, a: h ? .55 : 1 }); c.fillStyle = '#f3dfa6'; c.beginPath(); c.ellipse(1300, 566, 250, 22, -.02, 0, 7); c.fill(); c.fillStyle = '#e7cc8b'; c.beginPath(); c.ellipse(1300, 574, 236, 11, -.02, 0, 7); c.fill(); } });
      crabs.forEach((k) => E.push({ y: k.y, d: () => pic(c, 'crab', k.x, k.y + (k.go ? -Math.abs(Math.sin(t / 3)) * 4 : 0), 34) }));
      E.push({ y: 1290, d: () => { gulls(c, t, 1800); bits = bits.filter((b) => b.t < 40); for (const b of bits) { b.t++; const i = G.IM.pi_dub; c.save(); c.globalAlpha = 1 - b.t / 40; c.drawImage(i, b.x - 16, b.y - 40 - b.t * 1.6, 32, 32); c.restore(); } } });
      if (PIR.ents) PIR.ents(E, c, t);
      return E;
    } };
  return sc;
}
function roam(t) { // the monkey hops about, the turtle takes its time
  const P = G.P, d = D();
  if (!monkey.path || !monkey.path.length) { if (t % 260 === 0 && Math.hypot(P.x - monkey.x, P.y - monkey.y) > 110) { const s = pick([[1190, 720], [1080, 760], [1000, 700], [1240, 800], [1140, 840]]); monkey.path = [{ x: s[0], y: s[1] }]; } } else { const p = monkey.path[0], dx = p.x - monkey.x, dy = p.y - monkey.y, l = Math.hypot(dx, dy); if (l < 4) monkey.path = []; else { monkey.x += dx / l * 2.6; monkey.y += dy / l * 2.6; if (Math.abs(dx) > 1) monkey.flip = dx < 0; } }
  turtle.x = 1270 + Math.sin(t / 900) * 70; turtle.flip = Math.cos(t / 900) < 0;
  if (G.mode === 'walk' && d.met && d.mk !== today() && coins() >= 3 && Math.hypot(P.x - monkey.x, P.y - monkey.y) < 120) { d.mk = today(); G.save(); setTimeout(nick, 0); }
}
function land() { // step onto the sand
  G.go(isle, 196, 660); const d = D(); hud(); tide(); const n = wash.filter((w) => !d.got[w[0]]).length;
  if (!d.met) { G.toast(window.Y7 ? 'Mathland' : 'The pirate island'); setTimeout(() => { if (G.scene === isle && G.mode === 'walk') G.pop(isle.npcs[0], 'WHO GOES THERE?', 5); }, 600); } else G.toast(n ? `The tide brought in ${n} ${n === 1 ? 'doubloon' : 'doubloons'}` : window.Y7 ? 'Mathland' : 'The pirate island');
}
function peek() { const d = D(); if (!d.got.c12) { take('c12', 1330, 620); return G.chat('surd', ['*You stick your arm in the hole. Something cold. A doubloon!*', "Oi. That's my ship you're rummaging in.", '...Keep it. But stay out of there for now, the floor\'s rotten. We\'ll patch her up together one day.'], [{ t: 'Deal' }]); } shut('w', ["Isn't she beautiful? Apart from the hole.", "Floor's rotten, so nobody's going in yet. One day we'll have her floating again."])(); }
function rummage() { if (!D().got.c11) { take('c11', 1066, 590); return G.pop(isle.npcs[0], 'Was that in my barrel?!', 3); } G.toast('Just seaweed now'); }

// ===================================================================== the people (and animals)
function surdTalk() {
  const d = D(), first = !d.met; d.met = 1; G.save(); const left = FIND.filter((f) => !d.got[f[0]]).length;
  G.chat('surd', first ? ['A visitor! On a bridge! I thought that bridge was firewood by now.', "Captain Surd. Real name's √2." + (window.Y7 ? " That's the number that makes 2 when you times it by itself. Try and find me. I'm more than 1.4 and less than 1.5." : " Go on, write me out as a decimal. I'll wait. I never end and I never repeat."), 'The storm put my ship on the beach and blew my crew all over the place. So nothing works.', "My doubloons are all over the sand too. Finders keepers. You fixed the bridge, it's only fair."] : [pick(['Back again! Mind the crabs.', "1.41421356... oh, hello. You caught me introducing myself.", 'Any sign of my crew? No? Fair enough.'])], [
    { t: window.Y7 ? 'So what are you as a decimal?' : 'Why do you never end?', r: window.Y7 ? ['1.41421356... and I could keep going all night. I never stop and I never repeat.', "√9 is 3 and √16 is 4. Nice and tidy. Most square roots aren't. I'm proud of it.", "You only need to know the tidy ones for now. The rest of us will wait."] : ["Because I'm irrational. There's no fraction in the world that makes exactly √2.", 'And only fractions give you decimals that stop, or go round in a loop. So I just... keep going.', 'People say irrational like it\'s an insult.'], then: [{ t: 'So is √9 irrational?', r: ["Ha! No. √9 is 3. Boring. That one just looks fancy because it's wearing a root.", "Same as √16 and √25. If it's a square number underneath, it isn't one of us."], then: [{ t: 'Good to know' }] }, { t: 'Fair enough' }] },
    { t: 'Where did your crew go?', r: ['Everywhere. The lighthouse keeper, the gunner, the purser, my helmsman. Gone with the wind.', "There was a map too. Torn to bits. Things do wash up, though. Come back and we'll look for them."], then: [{ t: 'I will' }] },
    { t: 'How many doubloons are left?', r: [left ? `${left} hidden ones, by my count. Ask Pi, the turtle. That one sees everything, slowly.` : "None! You've had the lot. The tide brings a few more in every day, though."], then: [{ t: 'Thanks' }] }, ...(PIR.surd ? PIR.surd() : []), { t: 'Bye, Captain' }]);
}
function piTalk() {
  const d = D(), f = FIND.concat(BC).filter((x) => !d.got[x[0]]), w = wash.filter((x) => !d.got[x[0]]), first = !d.pi; d.pi = 1; G.save();
  const side = (x) => (x[1] < 700 ? 'over by the bridge side' : x[1] > 1150 ? 'over on the wreck side' : 'round the middle') + (x[2] < 520 ? ', up the back.' : x[2] > 800 ? ', down the front.' : '.');
  G.chat('pi', [...(first ? ["Hello. I'm Pi. I'm three hundred and fourteen. And a bit."] : []), f.length ? `There's one ${pick(f)[3]}.` : w.length ? `The tide left one ${side(pick(w))}` : "Nothing left today. Sit down. Watch the water. There'll be more tomorrow."], [...(f.length + w.length > 1 ? [{ t: 'Another one?', go: piTalk }] : []), { t: 'Thanks, Pi' }]);
}
// Polly says what people get wrong. [what Polly says, right answer or 0 if Polly is right, wrong answer, why]
const SQ = window.Y7 ? Y7.SQ : [
  ['(x + 3)² is x² + 9!', 'x² + 6x + 9', 'x² + 3x + 9', "It's (x + 3)(x + 3), so you get 3x twice. That's the 6x Polly dropped."],
  ['√50 is 25! Just halve it!', '5√2', '2√5', '50 is 25 × 2, and √25 is 5. So 5√2, which is about 7.'],
  ['3⁻² is −9!', '1/9', '−1/9', 'The minus in the power means "one over". 3² is 9, so it\'s 1/9.'],
  ['The angle at the centre is the same as the one at the edge!', "It's double the one at the edge", "It's half the one at the edge", 'Same arc, but the centre is closer, so it opens twice as wide.'],
  ['Up 10%, then down 10%, and you\'re back where you started!', "You're 1% down", "You're 1% up", 'The second 10% comes off a bigger number. 100 goes to 110, then to 99.'],
  ['Post is 5, ground is 12, so the rope is 17!', "It's 13", "It's 169", 'Square, add, root. 25 + 144 = 169, and √169 = 13.'],
  ['√9 + √16 is the same as √25!', "No, it's 7", "No, it's 25", '3 + 4 = 7. You can\'t add what\'s under two roots.'],
  ['Anything to the power 0 is 0!', "It's 1", "It's the number itself", 'Each time the power drops by one you divide. 5² = 25, 5¹ = 5, 5⁰ = 1.'],
  ['3 × 10⁴ beats 2.9 × 10⁵! Three is bigger!', 'The second is nearly ten times bigger', "They're about the same", '30,000 against 290,000. Look at the power first.'],
  ['Angles in the same segment are equal!', 0, 'Only if the triangle has a right angle', 'They sit on the same chord, so they\'re all half of the same angle at the centre.'],
  ['A 20 cm plank with a 5 cm gap uses 25 cm of bridge!', 0, 'No, 20 cm. Gaps don\'t count', "That's how you got 4 planks in every metre."],
  ['A third plus a sixth is a half!', 0, "It's two ninths", 'A third is two sixths. Two sixths and one sixth is three sixths.'],
  ['MDF for the bridge! Lovely and flat!', 'Oak. Its tannins slow down rot', 'MDF is fine once you paint it', 'Any chip in the paint lets water in, and then MDF swells and crumbles.'],
];
function pollyTalk() {
  const d = D(); if (d.po && d.po.d === today() && d.po.n >= 3) return G.chat('polly', ["Squawk! That's all for today! Polly's resting her beak!"], [{ t: 'See you tomorrow' }]);
  G.chat('polly', [d.po ? 'Squawk! Polly knows EVERYTHING!' : 'Polly Nomial! Polly knows everything! Ask Polly!', ...(d.po ? [] : ["*Captain Surd leans in.* She doesn't. Catch her out and I'll give you a doubloon."])], [{ t: 'Go on then', go: squawk }, { t: 'Not now' }]);
}
function squawk() {
  const d = D(); if (!d.po || d.po.d !== today()) d.po = { d: today(), n: 0 }; const s = d.sq = d.sq || {}, low = Math.min(...SQ.map((_, i) => s['q' + i] || 0)), i = pick(SQ.map((_, j) => j).filter((j) => (s['q' + j] || 0) === low)), [t, right, wrong, why] = SQ[i];
  const opts = right ? shuf([[right, 1], [wrong, 0]]).concat([["Polly's right", 0]]) : shuf([["Polly's right", 1], [wrong, 0]]);
  G.say('polly', null, `"${t}"`, opts.map(([o, ok]) => ({ t: o, f: () => { d.po.n++; if (ok) { s['q' + i] = (s['q' + i] || 0) + 1; d.got['p' + daySeed() + '-' + d.po.n] = 1; } G.save(); hud(ok); G.sfx(ok ? 'ok' : 'bad'); const more = d.po.n < 3;
    G.say('polly', null, (ok ? (right ? 'Squawk!! Fine! ' : 'Told you! ') : right ? `Nope, it's this: ${right}. ` : 'Polly was right for once! ') + why + (ok ? '\n+1 doubloon' : ''), [...(more ? [{ t: 'Another one', f: squawk }] : []), { t: 'Bye, Polly', f: G.close }]); } })));
}
// Minus the monkey takes one, and gives it back for a quick estimate
const EST = [['19.7 × 4.12', ['20', '4'], '×', 80, [800, 8]], ['387 × 0.52', ['400', '0.5'], '×', 200, [2000, 800]], ['61.2 ÷ 0.29', ['60', '0.3'], '÷', 200, [20, 18]], ['8.93 × 31.4', ['9', '30'], '×', 270, [27, 2700]], ['592 ÷ 3.08', ['600', '3'], '÷', 200, [20, 1800]], ['0.21 × 48.6', ['0.2', '50'], '×', 10, [100, 1]], ['78.5 ÷ 0.41', ['80', '0.4'], '÷', 200, [20, 32]], ['6.2 × 7.9', ['6', '8'], '×', 48, [480, 14]]];
function nick() {
  G.pop(monkey, 'Ooh ooh! MINE!', 4); G.sfx('bad'); pill.querySelector('b').textContent = coins() - 1; const d = D(), n = d.mn || 0, e = EST[(n + daySeed()) % EST.length], [A, B] = e[0].split(/ [×÷] /), show = [0, 0], easy = n < 3;
  const o = G.over(`<div class="pmk"><img src="img/pi_monkey.webp" alt=""><div><h2>Minus nicked a doubloon!</h2><p>He'll swap it for a quick answer. Near enough is fine, he's a monkey.</p></div></div><p class="pest"><button data-i="0">${A}</button><span>${e[2]}</span><button data-i="1">${B}</button></p><p class="pes2">${easy ? 'Tap each number to round it to something easy.' : 'Round them in your head this time.'}</p><div id="pea"></div>`);
  const ans = () => { const a = o.querySelector('#pea'); if (a.childElementCount) return; shuf([[e[3], 1], ...e[4].map((v) => [v, 0])]).forEach(([v, ok]) => { const b = document.createElement('button'); b.className = 'ch'; b.textContent = 'About ' + v.toLocaleString('en-GB'); b.onclick = () => { if (ok) { G.sfx('ok'); d.mn = n + 1; d.got['m' + daySeed()] = 1; G.save(); hud(1); o.querySelector('.pes2').textContent = ''; a.innerHTML = `<div class="fb ok"><b>${e[1].join(' ' + e[2] + ' ')} = ${e[3]}.</b> He gives it back, plus one he took off somebody else.</div><p><button class="btn" id="x">Close</button></p>`; a.querySelector('#x').onclick = G.close; } else { G.sfx('bad'); b.disabled = true; show[0] = show[1] = 1; flip(); o.querySelector('.pes2').innerHTML = `Not that. Try it with ${e[1].join(' ' + e[2] + ' ')}.${e[2] === '÷' && +e[1][1] < 1 ? ' Dividing by something smaller than 1 makes it <b>bigger</b>.' : ' Watch the size of it.'}`; } }; a.append(b); }); };
  const flip = () => o.querySelectorAll('[data-i]').forEach((b) => { const i = +b.dataset.i; b.textContent = show[i] ? e[1][i] : [A, B][i]; b.className = show[i] ? 'on' : ''; });
  if (easy) o.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => { show[+b.dataset.i] = 1; flip(); if (show[0] && show[1]) { o.querySelector('.pes2').textContent = 'Now do that one.'; ans(); } }; }); else ans();
}

// ===================================================================== start
const boot = setInterval(() => {
  G = window.__G; if (!G || !G.go || !G.WSC || !G.ISL.npcs.length) return; clearInterval(boot); S = G.S; WM = window.Y7 ? G.ISL : G.WSC.math; if (window.Y7) { OX = 818; OY = 429; }
  PICS.forEach((n) => { const i = new Image(); i.src = `img/pi_${n}.webp`; G.IM['pi_' + n] = i; });
  Object.assign(G.CH, { surd: { n: 'Captain Surd', s: 'pi_surd', h: 136 }, polly: { n: 'Polly Nomial', s: 'pi_parrot', h: 58, fc: [0, 0, .78] }, minus: { n: 'Minus the monkey', s: 'pi_monkey', h: 66, fc: [.08, 0, .8] }, pi: { n: 'Pi the turtle', s: 'pi_turtle', h: 46, fc: [.44, 0, .56] } });
  Object.assign(G.TALK, { surd: surdTalk, polly: pollyTalk, pi: piTalk, minus: () => G.chat('minus', [D().mk === today() ? '*He shows you his empty hands. Then his empty feet.*' : '*He is looking at your pocket.*'], [{ t: 'Hm' }]) });
  makeScreen(); hud(); bridge = bridgeScene(); isle = islandScene();
  const over = (f) => (c, t) => { c.save(); c.translate(OX, OY); f(c, t); c.restore(); }; WM.under = over(mathUnder); WM.ents = () => mathEnts().map((e) => ({ y: e.y + OY, d: over(e.d) })); WM.doors.push({ id: 'pbr', x: 1158 + OX, y: 744 + OY, get name() { return built() ? (window.Y7 ? 'Cross to Mathland' : 'Cross to the pirate island') : D().step ? 'Carry on with the bridge' : 'Broken bridge'; }, go: atGap });
  const drift = G.TALK.drift; G.TALK.drift = (n) => { if (G.scene === WM && !built()) { const d = D(); if (!d.story && !window.Y7) return atGap(); if (window.Y7 && !G.S.flags.metDrift) return drift(n); return G.chat('drift', ['Bridge, or somewhere else?'], [{ t: d.step ? 'Carry on building' : 'The bridge', go: () => (d.story ? build() : atGap()) }, { t: 'Fly me somewhere', go: () => drift(n) }, { t: 'Nothing' }]); } drift(n); };
  let was = null; setInterval(() => { const s = G.scene; document.body.classList.toggle('pirate', s === isle || s === bridge); if (s === WM && was !== WM && !built()) setTimeout(() => { if (G.scene === WM && G.mode === 'walk') G.pop(WM.npcs.find((n) => n.id === 'drift'), D().step ? 'Ready to do some more bridge?' : 'Psst. Got a minute?', 6); }, 2600); was = s; }, 250);
  window.PIR = { kit: { earn: (n) => (window.EARN ? EARN(n) : n), G, $, pick, ri, shuf, clamp, mix, ease, pic, box, line, word, ropeLine, board, puff, panel, note, goOn, choose, type, openScreen, hide, head, D, sum, coins, hud, today, daySeed, inEl, EL, POOL, PROPS, WRECK, q, setView: (v) => { view = v; }, tick: () => tick, fit }, deckY, visit() { if (built()) land(); else { G.go(WM, 1110 + OX, 716 + OY); atGap(); } }, build, isle, bridge, land, cross, coins, D, nick, fit, get view() { return view; }, FIND, get wash() { return wash; } };
  if (location.hash === '#pirate') setTimeout(() => window.PIR.visit(), 900);
}, 120);
})();
