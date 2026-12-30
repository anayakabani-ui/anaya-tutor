/* mPower map of all the islands (24 Dec 2026, Salman Kabani). Opens by really lifting off: the camera pulls up out of the island you're on until
   it's tiny, you tap an island, the airship flies there and you drop back down onto it. Every trip in the game uses it (G.flyTo and PIR.visit).
   A new island only has to be in G.WIPS and G.WSC (like wild.js does it). It gets a free slot, a dashed route from home and a label by itself.
   To choose where it sits, add its id to L and P below: [x, y, width]. */
(() => {
const G = window.__G, S = G.S, Y7 = !!window.Y7, $ = (s) => document.querySelector(s), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, u) => a + (b - a) * u;
const ease = (u) => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// where each island sits: laptop or sideways phone (1600 x 900), and upright phone (900 x 1560)
const L = { size: [1600, 900], home: [640, 450, 430], sci: [200, 235, 290], math: [1040, 210, 290], magic: [200, 665, 290], eng: [870, 750, 260], fr: [540, 770, 250], pirate: [1290, 545, 590], wild: [625, 165, 150], night: [362, 452, 112], spare: [[1440, 800, 170], [70, 450, 110]] };
const U = { size: [900, 1500], home: [450, 660, 480], sci: [205, 340, 310], math: [690, 340, 310], magic: [165, 985, 290], eng: [205, 1300, 280], fr: [525, 1345, 260], pirate: [610, 1040, 560], wild: [448, 190, 150], night: [765, 1300, 150], spare: [[100, 680, 120], [810, 680, 130]] };
// the two halves of Mathland sit side by side with one short bridge, like they do when you walk across
if (!Y7) { L.mcity = [928, 195, 330]; L.math = [1236, 199, 250]; L.town = [1494, 205, 216]; L.wild = [590, 165, 150]; U.mcity = [448, 340, 306]; U.math = [732, 343, 226]; U.sci = [134, 345, 258]; U.wild = [260, 150, 140]; }
if (Y7) { L.pirate = [1230, 440, 680]; L.eng = [860, 760, 260]; U.pirate = [560, 1060, 620]; }
const RECT = { home: [90, 90, 2220, 1720], pirate: [-60, -430, 5720, 3330] }, LAND = [0, 10, 1400, 1140]; // what part of each island's own world is shown
const SPOT = { home: [2100, 790], pirate: [196, 660] };                                                      // where you touch down
const built = () => ((S.pir || {}).step || 0) >= 4, rect = (id) => RECT[id] || LAND, sceneOf = (id) => id === 'home' ? G.ISL : id === 'pirate' ? window.PIR && PIR.isle : G.WSC[id];
const curId = () => { const s = G.scene; if (s === G.ISL) return 'home'; if (s.pir || s.id === 'pisle' || document.body.classList.contains('pirate')) return 'pirate'; const k = Object.keys(G.WSC).find((q) => G.WSC[q] === s); return k || 'home'; };
const pct = (id) => { const l = G.LANDS[id]; return l && l.sites && l.sites.length ? Math.round(l.sites.reduce((a, b) => a + Math.min(100, (S.sci || {})[b.id] || 0), 0) / l.sites.length) : null; };
const cap = (s) => s[0].toUpperCase() + s.slice(1);
let st = '', t0 = 0, spd = 1, A = [], M = L, V = null, from = null, to = null, C0 = null, C1 = null, dur = 0, done = null, ui = null, back = null, ship = null, last = 0, queue = [];
const wide = () => { const n = !!(G.WSC.omam || G.WSC.poems); L.size[1] = n ? 1180 : 900; U.size[1] = n ? 1960 : 1500; };
function places() {
  wide(); M = innerWidth / innerHeight < .9 ? U : L; const sp = M.spare.slice(), cur = curId(), out = [], add = (id, name, sub, more) => { if (out.some((o) => o.id === id)) return; const q = M[id] || (more && more.slot) || sp.shift(); if (q) out.push(Object.assign({ id, name, sub, x: q[0], y: q[1], w: q[2] }, more)); };
  add('home', 'Home', '');
  for (const w of G.WIPS) { if (Y7 && w.id === 'math') continue; if (w.wild) { if (!(w.up && w.up()) && w.id !== cur) continue; const n = w.id === 'w_night'; add(w.id, w.name, n ? (w.up && w.up() ? 'Until 8 pm' : 'Off to bed') : 'Only today', { slot: n ? M.night : M.wild, wild: 1 }); continue; } const p = pct(w.id); if (w.id === 'town' && window.TBRIDGE) { add(w.id, cap(w.name), p == null ? '' : p >= 100 ? 'All built' : p + '% built', { join: 'home' }); continue; } if (w.id === 'mcity') { add(w.id, "Archie's town", MCITY.nBuilt() + ' of 5 built', { join: 'math' }); continue; } add(w.id, cap(w.name), p == null ? '' : p >= 100 ? 'All built' : p + '% built'); }
  if (window.PIR && PIR.isle) add('pirate', built() ? (Y7 ? 'Mathland' : 'Pirate island') : Y7 ? 'Mathland' : 'Somewhere foggy', built() ? '' : 'Build the bridge first', { fog: !built(), bridge: Y7 ? 'home' : 'math' });
  if (window.CODEI) add('code', 'Computing island', CODEI.sub(), { fog: CODEI.open && CODEI.open() ? 0 : 1, go: CODEI.open && CODEI.open() ? CODEI.menu : null, lock: CODEI.lock, slot: CODEI.slot(), bridge: 'home' });
  return out;
}
const get = (id) => A.find((a) => a.id === id), sc = (a) => a.w / rect(a.id)[2];
const toA = (a, x, y) => { const r = rect(a.id), k = sc(a); return [a.x + (x - r[0] - r[2] / 2) * k, a.y + (y - r[1] - r[3] / 2) * k]; };
function fitView() { const [w, h] = M.size, top = innerHeight < 520 ? 34 : 58, z = Math.min(innerWidth / w, (innerHeight - top) / h); return { x: w / 2, y: h / 2 - top / 2 / z, z }; }
const at = (a, x, y, z) => { const p = toA(a, x, y); return { x: p[0], y: p[1], z: z / sc(a) }; };
// pulling up: zoom changes evenly, and the ground slides the way it does when you really rise
function between(a, b, u) { const z = Math.exp(mix(Math.log(a.z), Math.log(b.z), u)), k = Math.abs(1 / b.z - 1 / a.z) < 1e-9 ? u : (1 / z - 1 / a.z) / (1 / b.z - 1 / a.z); return { x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), z }; }
// small pictures of the real islands, drawn by the game itself, so whatever you've built shows up
function snap(a) { const s = sceneOf(a.id); if (!s) return; const r = rect(a.id), d = devicePixelRatio, w = Math.round(clamp(a.w * V.z * d * 1.5, 160, 1500)), h = Math.round(w * r[3] / r[2]), cv = a.cv || (a.cv = document.createElement('canvas')); cv.width = w; cv.height = h; try { G.drawBare(cv.getContext('2d'), s, r[0] + r[2] / 2, r[1] + r[3] / 2, w / r[2], w, h); a.ok = 1; } catch (e) { a.cv = null; } }
function lift(id) { // start from where you're standing
  if (G.scene !== G.ISL && !G.scene.wip) { try { G.leave(); } catch (e) { G.go(G.ISL, 1200, 740); } }
  A = places(); from = get(curId()) || get('home'); V = fitView(); queue = A.slice(); const same = sceneOf(from.id) === G.scene, p = G.P, q = same ? [G.cam.x, G.cam.y] : SPOT[from.id] || [1110, 600];
  back = { x: q[0], y: q[1], z: G.cam.z }; C0 = at(from, q[0], q[1], G.cam.z); C1 = V; ship = toA(from, same ? p.x : q[0], same ? p.y : q[1]); to = null; done = null; spd = 1;
  G.travel(1); document.body.classList.add('atl'); build(); phase('up', id ? 1150 : 1250); last = performance.now(); if (id) { const d = get(id); if (d) { to = d; say(d); } }
}
function phase(s, ms) { st = s; t0 = 0; dur = calm ? 200 : ms; ui.className = s; }
function say(d) { ui.querySelector('.fly').classList.remove('ask'); ui.querySelector('.fly').textContent = d.id === 'home' ? 'Heading home' : d.fog ? 'Off to the broken bridge' : 'Flying to ' + (d.id === 'pirate' && !Y7 ? 'the pirate island' : d.name); }
function build() {
  if (!ui) { ui = document.createElement('div'); ui.id = 'atlas'; ui.setAttribute('role', 'dialog'); ui.setAttribute('aria-label', 'Map of all the islands'); document.body.append(ui); ui.addEventListener('click', (e) => { if (!e.target.closest('button')) spd = st === 'map' ? 1 : 3.5; }); }
  ui.innerHTML = `<div class="ah"><b>Where to?</b><button class="btn alt sm" data-x>Back down</button></div><div class="fly"></div>` + A.map((a) => `<button class="ai${a.id === from.id ? ' me' : ''}${a.wild && a.id !== 'w_night' ? ' hi' : ''}" data-i="${a.id}"><i></i><span><b>${a.name}</b>${a.id === from.id ? '<small>You\'re here</small>' : a.sub ? `<small>${a.sub}</small>` : ''}</span></button>`).join('');
  ui.style.display = 'block'; ui.querySelector('[data-x]').onclick = () => home(); ui.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => pick(b.dataset.i))); place();
}
function place() { ui.querySelectorAll('.ai').forEach((b) => { const a = get(b.dataset.i), r = rect(a.id), z = V.z, w = Math.max(64, a.w * z), h = Math.max(48, a.w * z * r[3] / r[2]); b.style.cssText = `left:${innerWidth / 2 + (a.x - V.x) * z}px;top:${innerHeight / 2 + (a.y - V.y) * z}px`; const i = b.firstChild; i.style.width = w + 'px'; i.style.height = h * .84 + 'px'; });
  const lab = (id) => ui.querySelector(`[data-i=${id}] span`), near = (a, b) => { const p = lab(a), q = lab(b), A = get(a), B = get(b); return p && q && Math.abs(A.y - B.y) * V.z < 60 && Math.abs(A.x - B.x) * V.z < (p.offsetWidth + q.offsetWidth) / 2 + 4; }; for (const id of Y7 ? [] : ['mcity', 'town']) { const s = lab(id), up = s && near(id, 'math'); if (!s) continue; s.parentNode.classList.toggle('hi', !!up); s.style.marginLeft = up && innerHeight < 520 ? (id === 'town' ? 6 : 14) + 'px' : ''; } } // a small screen: one name goes above, so they don't cover each other
function pick(id) { if (st !== 'map') return; const d = get(id); if (!d) return; if (id === from.id) return home(id === 'pirate' && window.PIR ? PIR.map : (G.WSC[id] || {}).isle && G.WSC[id].map); if (d.fog) return locked(d); if (d.go) { G.sfx('ok'); return home(d.go); } to = d; done = null; say(d); G.sfx('ok'); go(); }
function locked(d) { G.sfx('bad'); const b = ui.querySelector(`[data-i="${d.id}"]`), f = ui.querySelector('.fly'); if (d.lock) { f.innerHTML = `<span>${d.lock.t()}</span><button class="btn y sm">${d.lock.b()}</button>`; f.classList.add('ask'); f.querySelector('button').onclick = (e) => { e.stopPropagation(); f.classList.remove('ask'); home(d.lock.f); }; return; } if (b) { b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); } f.innerHTML = `<span>Can't land in that fog. It clears once the bridge in ${Y7 ? 'on your island' : 'Mathland'} is built.</span><button class="btn y sm">Take me to the bridge</button>`.replace('bridge in on your', 'bridge on your'); f.classList.add('ask'); f.querySelector('button').onclick = (e) => { e.stopPropagation(); f.classList.remove('ask'); if (st !== 'map') return; to = d; done = null; say(d); go(); }; }
function go() { const m = Math.hypot(to.x - ship[0], to.y - ship[1]); phase('fly', 700 + m * .9); }
function home(then) { if (st !== 'map' && st !== 'up') return; const u = V; C0 = st === 'up' ? view() : u; to = null; done = then || null; C1 = at(from, back.x, back.y, back.z); phase('down', 900); }
function touch() { return to.fog ? (Y7 ? [1928, 1145] : [1110, 716]) : SPOT[to.id] || [1110, 600]; }
const view = () => { const u = ease(clamp(t0 / dur, 0, 1)); return st === 'up' || st === 'down' ? between(C0, C1, u) : V; };
function end() { st = ''; document.body.classList.remove('atl'); if (ui) ui.style.display = 'none'; }
function next() {
  if (st === 'up') { V = fitView(); if (to && to.id !== from.id) return go(); if (to) return home(done); phase('map', 1e9); const b = ui.querySelector('.ai.me'); b && b.focus({ preventScroll: true }); return; }
  if (st === 'fly') { const d = to.fog ? get(to.bridge) : to, p = touch(); C0 = V; C1 = at(d, p[0], p[1], G.roomZ()); return phase('down', 1250); }
  if (st === 'down') { const d = to, f = done; end(); G.travel(0); if (!d) { G.cam.z = back.z; if (f) setTimeout(f, 60); return; } G.cam.z = G.roomZ(); if (d.id === 'pirate') visit(); else G.arrive(d.id); }
}
const CL = Array.from({ length: 16 }, (_, i) => [((i * 397) % 1000) / 1000, ((i * 263) % 1000) / 1000, .5 + (i % 4) * .3]);
const PUFF = [[0, 0, 110, 30], [46, -16, 60, 36], [-40, -8, 44, 26]], cloud = (c, x, y, s, a) => { c.fillStyle = `rgba(255,255,255,${a})`; c.beginPath(); for (const [px, py, w, h] of PUFF) { c.moveTo(x + (px + w) * s, y + py * s); c.ellipse(x + px * s, y + py * s, w * s, h * s, 0, 0, Math.PI * 2); } c.fill(); };
const lock = (c, x, y, r) => { r = clamp(r, 15, 44); c.lineCap = 'round'; c.strokeStyle = '#8E97A8'; c.lineWidth = r * .34; c.beginPath(); c.moveTo(x - r * .5, y); c.lineTo(x - r * .5, y - r * .5); c.arc(x, y - r * .5, r * .5, Math.PI, 0); c.lineTo(x + r * .5, y); c.stroke(); c.fillStyle = '#6E2585'; c.beginPath(); c.roundRect(x - r * .95, y - r * .15, r * 1.9, r * 1.5, r * .36); c.fill(); c.fillStyle = '#FFCB05'; c.beginPath(); c.arc(x, y + r * .45, r * .24, 0, 7); c.fill(); c.beginPath(); c.roundRect(x - r * .09, y + r * .45, r * .18, r * .5, r * .09); c.fill(); };
function routes(c, t, v) { const z = v.z, h = get('home'), X = (x) => innerWidth / 2 + (x - v.x) * z, Y = (y) => innerHeight / 2 + (y - v.y) * z; c.lineCap = 'round';
  for (const a of A) { if (a === h || a.bridge || a.join) continue; const mx = (a.x + h.x) / 2, my = (a.y + h.y) / 2 - 36; c.setLineDash([12 * z + 3, 13 * z + 5]); c.lineDashOffset = -t * .35; c.strokeStyle = a.wild ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.95)'; c.lineWidth = Math.max(2, 5 * z); c.beginPath(); c.moveTo(X(h.x), Y(h.y)); c.quadraticCurveTo(X(mx), Y(my), X(a.x), Y(a.y)); c.stroke(); } c.setLineDash([]);
  const p = get('pirate'), q = p && !p.fog && get(p.bridge); if (q) bridgeTo(c, q, p, X, Y, z); }
// the short one between the two halves of Mathland
function joined(c, a, b, X, Y, z) { const n = 9, w = (b[0] - a[0]) / n, h = 17; for (let i = 0; i < n; i++) { const u = (i + .5) / n, x = X(mix(a[0], b[0], u)), y = Y(mix(a[1], b[1], u) - Math.sin(u * 3.1416) * 4); c.fillStyle = i % 2 ? '#a5683f' : '#c08552'; c.fillRect(x - w * z * .46, y - h * z / 2, w * z * .92, h * z); } c.strokeStyle = '#7f4a30'; c.lineCap = 'round'; c.lineWidth = Math.max(1.5, 3.4 * z); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(X(a[0]), Y(a[1] + s * h / 2)); c.quadraticCurveTo(X((a[0] + b[0]) / 2), Y((a[1] + b[1]) / 2 + s * h / 2 - 8), X(b[0]), Y(b[1] + s * h / 2)); c.stroke(); } }
// the finished bridge: real planks and ropes, from the posts on one side to the beach on the other
function bridgeTo(c, q, p, X, Y, z) { const a = Y7 ? [q.x + q.w * .47, q.y + q.w * .06] : toA(q, 1190, 772), b = [p.x - p.w * .45, p.y - p.w * .04], N = Math.max(14, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9)), dip = Math.min(34, Math.hypot(b[0] - a[0], b[1] - a[1]) * .16), at = (u, up) => [X(mix(a[0], b[0], u)), Y(mix(a[1], b[1], u) + 4 * dip * u * (1 - u) - up)], i0 = G.IM.pi_plank, rope = (up, w, f) => { c.strokeStyle = f; c.lineWidth = Math.max(1, w * z); c.beginPath(); for (let i = 0; i <= 24; i++) { const e = at(i / 24, up + (up > 6 ? 0 : 0)); i ? c.lineTo(...e) : c.moveTo(...e); } c.stroke(); };
  c.lineCap = 'round'; c.lineJoin = 'round'; rope(17, 2, '#8a5a32'); for (let i = 0; i < N; i++) { const e = at((i + .5) / N, 0), f = at((i + .7) / N, 0), an = Math.atan2(f[1] - e[1], f[0] - e[0]), w = Math.hypot(b[0] - a[0], b[1] - a[1]) / N * .82 * z, h = 15 * z; c.save(); c.translate(...e); c.rotate(an); if (i0 && i0.naturalWidth) c.drawImage(i0, -w / 2, -h / 2, w, h); else { c.fillStyle = '#b97a4a'; c.fillRect(-w / 2, -h / 2, w, h); } c.restore(); } rope(-7, 2, '#a8703f'); rope(8, 2, '#a8703f'); for (let i = 0; i <= 6; i++) { const e = at(i / 6, 8), f = at(i / 6, -7); c.lineWidth = Math.max(1, 1.6 * z); c.beginPath(); c.moveTo(...e); c.lineTo(...f); c.stroke(); } }
function draw(c, t) {
  const now = performance.now(), dt = Math.min(50, now - last) * spd; last = now; const d = devicePixelRatio, W = innerWidth, H = innerHeight; if (st !== 'map') { t0 += dt; if (t0 >= dur) { next(); if (!st) return; } } else V = fitView();
  if (queue.length && (st !== 'up' || t0 > 120)) snap(queue.shift());
  const v = view(), z = v.z, X = (x) => W / 2 + (x - v.x) * z, Y = (y) => H / 2 + (y - v.y) * z, far = clamp(2 - z / V.z, 0, 1);
  c.setTransform(d, 0, 0, d, 0, 0); const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#7cc8f2'); g.addColorStop(1, '#d9f1fc'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const zz = Math.pow(z / V.z, .35); CL.forEach(([x, y, s], i) => { const px = ((x * (W + 400) + t * (.12 + s * .16)) % (W + 400)) - 200; cloud(c, W / 2 + (px - W / 2) * zz, H / 2 + (y * H - H / 2) * zz, s * Math.min(1, W / 900) * zz, .5); });
  if (z < V.z * 8) { c.globalAlpha = clamp(1.4 - z / V.z / 6, 0, 1); routes(c, t, v); c.globalAlpha = 1; }
  const live = st === 'up' || (st === 'down' && !to) ? from : st === 'down' ? (to.fog ? get(to.bridge) : to) : null;
  A.slice().sort((a, b) => a.y - b.y).forEach((a, i) => { const r = rect(a.id), w = a.w * z, h = w * r[3] / r[2], x = X(a.x), y = Y(a.y) + Math.sin(t / 55 + a.x) * 5 * far; if (x + w / 2 < -50 || x - w / 2 > W + 50 || y + h / 2 < -50 || y - h / 2 > H + 50) return;
    if (a === live && far <= 0) { const k = z * sc(a), cx = r[0] + r[2] / 2 + (v.x - a.x) / sc(a), cy = r[1] + r[3] / 2 + (v.y - a.y) / sc(a); G.drawBare(c, sceneOf(a.id), cx, cy, k * d, cvW(), cvH()); c.setTransform(d, 0, 0, d, 0, 0); return; }
    if (a.cv && a.ok) { a.in = Math.min(1, (a.in || 0) + (a === live ? 1 : .08)); c.globalAlpha = a.in; if (a.fog) c.globalAlpha = a.in * .3; c.drawImage(a.cv, x - w / 2, y - h / 2, w, h); c.globalAlpha = 1; }
    if (a.fog) { for (let j = 0; j < 22; j++) { const u = j / 22 * 6.283 * 3.1, r = Math.sqrt((j + .5) / 22); cloud(c, x + Math.cos(u) * r * w * .4 + Math.sin(t / 170 + j) * w * .02, y + Math.sin(u) * r * h * .36, w / 560 * (.95 + (j % 3) * .3), .82); } lock(c, x, y - h * .02, w * .075); } });
  { const m = get('math'), k = m && get('mcity'); if (m && k && far > 0) { c.globalAlpha = far; joined(c, toA(k, 1350, 770), toA(m, 90, 600), X, Y, z); c.globalAlpha = 1; } }
  if (window.TBRIDGE) TBRIDGE.map(c, { get, toA, X, Y, z, far, joined });
  // the airship, with you in it
  let q = ship, face = 0; if (st === 'fly') { const u = ease(clamp(t0 / dur, 0, 1)), e = land(to); q = [mix(ship[0], e[0], u), mix(ship[1], e[1], u) - Math.sin(u * 3.1416) * 70]; face = e[0] > ship[0] ? 1 : 0; } else if (st === 'down' && to) { q = land(to); face = q[0] > ship[0] ? 1 : 0; }
  const near = z * sc(live || from), up = st === 'up' ? ease(clamp(t0 / dur * 1.6, 0, 1)) : st === 'down' ? 1 - ease(clamp((t0 / dur - .55) / .45, 0, 1)) : 1, hh = clamp(170 * near, W < 640 || H < 520 ? 58 : 82, 185), sx = X(q[0]), sy = Y(q[1]) - up * hh * .35 + Math.sin(t / 16) * 3 * up;
  G.rider(c, sx, sy + 8, hh, t, face);
  // clouds rush past as you go up or come down
  if (st === 'up' || st === 'down') { const u = clamp(t0 / dur, 0, 1), k = Math.sin(u * 3.1416); for (let i = 0; i < 7; i++) { const s = st === 'up' ? 1 - u : u, a = i * 2.4, r = (60 + i * 46) * (1 + s * 6); cloud(c, W / 2 + Math.cos(a) * r * 1.5, H / 2 + Math.sin(a) * r, .7 + s * 2.4, k * .5); } }
  c.setTransform(1, 0, 0, 1, 0, 0);
}
const land = (d) => { const p = touch(); return toA(d.fog ? get(d.bridge) : d, p[0], p[1]); }, cvW = () => innerWidth * devicePixelRatio, cvH = () => innerHeight * devicePixelRatio;
// ---- the ways in
let visit = null;
const ATLAS = window.ATLAS = { draw, open() { if (st || (G.mode !== 'walk' && G.mode !== 'over')) return; G.close(); lift(); }, fly(id) { if (st) return; A = places(); if (!get(id)) { G.arrive(id); return; } if (id === curId() && id !== 'pirate' && G.scene === sceneOf(id)) { G.arrive(id); return; } lift(id); }, places, get st() { return st; }, L, U, SPOT, RECT };
const wait = setInterval(() => { if (!window.PIR || !PIR.visit || !PIR.isle) return; clearInterval(wait); visit = PIR.visit; PIR.visit = () => { if (st) return; if (G.mode !== 'walk') G.close(); if (curId() === 'pirate' || (!built() && curId() === (Y7 ? 'home' : 'math') && G.scene === (Y7 ? G.ISL : G.WSC.math))) return visit(); lift('pirate'); }; }, 150);
setInterval(() => { if (st && G.mode !== 'travel') end(); }, 400); // something else took over: tidy up
addEventListener('resize', () => { if (!st) return; const old = A; A = places(); A.forEach((a) => { const o = old.find((q) => q.id === a.id); if (o) { a.cv = o.cv; a.ok = o.ok; a.in = 1; } }); from = get(from.id) || A[0]; if (to) to = get(to.id); V = fitView(); ship = toA(from, back.x, back.y); if (st === 'up') C1 = V; if (st === 'down') { C0 = V; const p = to ? touch() : 0; C1 = to ? at(to.fog ? get(to.bridge) : to, p[0], p[1], 1) : at(from, back.x, back.y, back.z); } place(); });
addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '') || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(); if (st) { if (k === 'escape' || k === 'i') { e.preventDefault(); e.stopImmediatePropagation(); home(); } else if (st !== 'map' && (k === ' ' || k === 'enter')) { e.preventDefault(); spd = 3.5; } return; } if (k === 'i' && G.mode === 'walk' && !['#sch', '#ho'].some((s) => { const q = $(s); return q && getComputedStyle(q).display !== 'none'; })) ATLAS.open(); }, true);
const mb = $('#mpb'); if (mb) mb.onclick = () => ATLAS.open();
if (location.hash === '#map') setTimeout(ATLAS.open, 1200);
})();
