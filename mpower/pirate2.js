/* mPower pirate island, part 2 (23 Dec 2026, Salman Kabani): treasure maps, digging and the Trading Post.
   Needs pirate.js (it hands over its helpers in PIR.kit). Pictures: img/pi_*.webp, all made in Gemini.
   Order of this file: the save, map pieces, making a map, the map screen, walking and digging, the Trading Post, the things you can wear, start. */
(() => {
const wait = setInterval(() => { if (!window.PIR || !PIR.kit || !PIR.isle) return; clearInterval(wait); start(PIR.kit); }, 120);
function start(K) {
const { G, $, pick, ri, shuf, clamp, mix, ease, pic, box, line, word, panel, note, goOn, choose, type, openScreen, hide, head, D, sum, coins, hud, today, daySeed, inEl, EL, POOL, q, setView, fit } = K, S = G.S, isle = PIR.isle;
const go2 = PIR.visit, still = () => q('.pb') && document.querySelector('#pir').classList.contains('on');
'pearl ruby moon odd boot spade hole scroll piece compass percy trihat patch pet pole cloth scales redx parch awning e_skull e_swords e_star e_wave e_anchor e_turtle'.split(' ').forEach((n) => { const i = new Image(); i.src = `img/pi_${n}.webp`; G.IM['pi_' + n] = i; });
{ const i = new Image(); i.src = 'img/gem.webp'; G.IM.gem = G.IM.gem || i; }
const img = (n, h, alt = '') => `<img src="img/pi_${n}.webp" alt="${alt}" style="height:${h}px">`;

// ===================================================================== the save. Everything only ever goes up, so two devices can be joined together safely
// mp: map pieces found, mu: maps finished, gi/us: shiny things got and used, sp: doubloons spent, dl: deals looked at, ow: things owned
const M = (k) => (D()[k] = D()[k] || {});
const pieces = () => Math.max(0, sum(M('mp')) - 4 * (D().mu || 0)), ready = () => pieces() >= 4;
const have = (k) => Object.entries(M('gi')).concat(Object.entries(M('us')).map(([a, b]) => [a, -b])).reduce((t, [id, n]) => t + (id.split(':')[0] === k ? n : 0), 0);
const uid = () => Date.now().toString(36) + ri(100, 999), give = (k, n = 1, id = uid()) => { M('gi')[k + ':' + id] = n; }, use = (k, n = 1) => { M('us')[k + ':' + uid()] = n; };
const spend = (n, id = uid()) => { M('sp')[id] = (M('sp')[id] || 0) + n; }, earn = (n, id = uid()) => { D().got['w' + id] = n; };
K.pay = (n, id) => { if (coins() < n) return false; spend(n, id); G.save(); hud(1); return true; }; // other files take doubloons through this
const day = () => String(daySeed()), rnd = (s) => { s = (s * 9301 + 49297) % 233280; return () => (s = (s * 9301 + 49297) % 233280) / 233280; };
const own = (k) => !!M('ow')[k];

// ===================================================================== map pieces
const LOOSE = [['f2', 1000, 470], ['f4', 1470, 850]]; // two lie on the sand, one's in the bottle, one's in Captain Surd's hat
function gotPiece(id, x, y) {
  if (M('mp')[id]) return false; M('mp')[id] = 1; G.save(); G.sfx('ok'); mapPill(1); const n = pieces();
  G.toast(n === 4 ? 'That\'s a whole map! Tap the map to open it' : n > 4 ? 'Another map piece, for the next one' : `Map piece! ${n} of 4`); if (x) G.confetti(x, y - 20); return true;
}
let pill; function mapPill(up) {
  if (!pill) { pill = document.createElement('button'); pill.id = 'pimap'; pill.innerHTML = '<img src="img/pi_piece.webp" alt=""><b></b>'; pill.onclick = () => { if (G.mode === 'walk') openMap(); }; document.body.append(pill); }
  const n = pieces(); pill.querySelector('b').textContent = n >= 4 ? 'Treasure' : n + ' of 4 bits'; pill.classList.toggle('go', n >= 4); pill.setAttribute('aria-label', n >= 4 ? 'Open the treasure map' : `Map pieces, ${n} of 4`); pill.querySelector('img').src = `img/pi_${n >= 4 ? 'scroll' : 'piece'}.webp`; if (up) { pill.classList.remove('up'); void pill.offsetWidth; pill.classList.add('up'); }
}
function bottle() {
  const d = M('mp'), id = d.f1 ? 'w' + day() : 'f1'; if (d[id]) return G.toast('Empty. The sea might bring another one tomorrow');
  gotPiece(id, 1180, 860);
}
// finishing a set of questions anywhere in mPower finds you one. Each place gives one a day
function site(id, name) { if (D().step < 4) return ''; const k = 's' + id + day(); if (M('mp')[k]) return ''; M('mp')[k] = 1; G.save(); mapPill(); const n = pieces(); return `<p class="pfound">${img('piece', 44)}<span><b>There was a bit of map in there.</b> ${n >= 4 ? 'That makes a whole one. Take it to the pirate island.' : `You've got ${n} of 4.`}</span></p>`; }
const surdOpts = () => (M('mp').f3 ? [] : [{ t: 'Got any bits of map?', r: ['Map? No. Wait.', '*Takes hat off. Shakes it. A torn bit of paper falls out, and also a sandwich.*', "The paper's yours. The sandwich is not."], then: [{ t: 'Take the paper', go: () => { G.close(); gotPiece('f3', 800, 560); } }] }]);
function noMap() {
  const n = pieces(), d = M('mp'), find = [!d.f1 && "There's something rolled up in that <b>bottle</b> on the sand.", !d.f3 && '<b>Captain Surd</b> might have a bit. Ask.', (!d.f2 || !d.f4) && 'Some of it blew about in the sand. <b>Have a walk.</b>'].filter(Boolean);
  const o = G.over(`<h2>Map pieces</h2><div class="pslots">${[0, 1, 2, 3].map((i) => `<i class="${i < n ? 'on' : ''}">${img('piece', 74)}</i>`).join('')}</div><p>${n ? `You've got <b>${n}</b>. Four make a map.` : 'Four pieces make a map.'}</p>${find.length ? `<ul>${find.map((t) => `<li>${t}</li>`).join('')}</ul>` : `<ul><li>Finish a set of questions anywhere in mPower. Each place has one a day.</li><li>${d['w' + day()] ? "You've had today's bottle." : 'Check the <b>bottle</b> on the beach, there\'s one a day.'}</li></ul>`}<p><button class="btn" id="x">Close</button></p>`);
  o.querySelector('#x').onclick = G.close;
}

// ===================================================================== making a map. 1 pace is 10 across the island, and up is north
const U = 10, LM = { palm: ['the tall palm', 300, 470], light: ['the lighthouse', 430, 372], wheel: ["the ship's wheel", 660, 376], hut: ['the Counting House', 945, 372], stall: ['the Trading Post', 520, 746], cannon: ['the cannon', 1560, 776], anchor: ['the anchor', 1130, 640], wreck: ['the wreck', 1310, 566], rocks: ['the starfish rock', 1290, 1012] };
const at = (k) => (typeof k === 'string' ? LM[k].slice(1) : k), nm = (k) => LM[k][0], Nm = (k) => nm(k)[0].toUpperCase() + nm(k).slice(1);
const dist = (a, b) => { a = at(a); b = at(b); return Math.hypot(a[0] - b[0], a[1] - b[1]) / U; };
const brg = (a, b) => { a = at(a); b = at(b); return (Math.atan2(b[0] - a[0], a[1] - b[1]) * 180 / Math.PI + 360) % 360; };
const step = (a, th, n) => { a = at(a); const r = th * Math.PI / 180; return [a[0] + Math.sin(r) * n * U, a[1] - Math.cos(r) * n * U]; };
const d3 = (n) => String(Math.round(n) % 360).padStart(3, '0') + '°', off = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
const meet = (p, u, r, v) => { const k = u[0] * v[1] - u[1] * v[0]; if (Math.abs(k) < .5) return null; const s = ((r[0] - p[0]) * v[1] - (r[1] - p[1]) * v[0]) / k, w = ((r[0] - p[0]) * u[1] - (r[1] - p[1]) * u[0]) / k; return { x: p[0] + u[0] * s, y: p[1] + u[1] * s, s, w }; };
const dirv = (th) => [Math.sin(th * Math.PI / 180), -Math.cos(th * Math.PI / 180)];
const clear = (x, y) => inEl(EL, x, y) < .74 && [[0, 0], [34, 0], [-34, 0], [0, 26], [0, -26]].every(([a, b]) => !isle.blocked(x + a, y + b)) && [...isle.spots.filter((s) => s.id !== 'pdig'), ...isle.doors, isle.npcs[0], isle.npcs[1]].every((s) => Math.hypot(s.x - x, s.y - y) > 96);
// old topics, hidden in the paces. [question, answer, wrong answers people get, how]
const INK = window.Y7 ? Y7.INK : [
  ['√50 × √8', 20, { 29: "That's √50 and √8 squashed together then rounded. Multiply what's under the roots." , 400: "That's 50 × 8. You still need the root." }, '√50 × √8 = √400, and √400 = 20.'],
  ['16<sup>¾</sup> × 5', 40, { 60: "That's ¾ of 16. The 4 on the bottom means fourth root.", 80: 'The fourth root of 16 is 2, not 4. Then cube it.' }, 'Fourth root of 16 is 2. 2³ = 8. 8 × 5 = 40.'],
  ['the angle at the edge, if the angle at the centre on the same arc is 84°', 42, { 168: 'You doubled it. The centre is the big one.', 84: "They're not the same. The centre is double the edge.", 96: "That's 180 − 84, which is for opposite corners of a cyclic quadrilateral." }, 'The centre is double the edge, so 84 ÷ 2 = 42.'],
  ['(4√3)²', 48, { 12: 'You only squared the √3. Square the 4 as well.', 144: "√3 squared is 3, not 9.", 24: "That's doubling. Square it." }, '4² = 16 and (√3)² = 3. 16 × 3 = 48.'],
  ['(3 × 10³) ÷ (7.5 × 10¹)', 40, { 400: 'One zero too many. 10³ ÷ 10¹ is 10².', 4: 'One zero short. 10³ ÷ 10¹ is 10².' }, '3 ÷ 7.5 = 0.4 and 10³ ÷ 10¹ = 10². 0.4 × 100 = 40.'],
  ['the third side of a right triangle, if the longest side is 53 and another is 28', 45, { 60: 'You added the squares. 53 is the longest side, so take away.', 25: "That's 53 − 28. Square them first." }, '53² − 28² = 2809 − 784 = 2025, and √2025 = 45.'],
  ['27<sup>⅔</sup> × 4', 36, { 72: "That's ⅔ of 27, then × 4. The 3 on the bottom means cube root.", 12: "That's just the cube root × 4. Square it too." }, 'Cube root of 27 is 3. 3² = 9. 9 × 4 = 36.'],
  ['the side opposite 30°, if the hypotenuse is 60', 30, { 52: "That's cos 30°. Opposite and hypotenuse is sine.", 51.96: "That's cos 30°. Opposite and hypotenuse is sine.", 120: "You divided. The hypotenuse is the longest side, so this has to be shorter than 60." }, 'sin 30° = ½, and ½ × 60 = 30.'],
  ['5<sup>−2</sup> × 1000', 40, { 25000: 'A minus power means one over. It makes the number small.' }, '5⁻² is 1/25. 1000 ÷ 25 = 40.'],
  ['the opposite corner of a cyclic quadrilateral, if this one is 138°', 42, { 222: "That's 360 − 138. All four add up to 360, but opposite pairs make 180.", 69: "You halved it. That's the centre and edge rule." }, 'Opposite corners add up to 180°. 180 − 138 = 42.'],
  ['√12 × √75', 30, { 900: "That's 12 × 75. Now root it.", 87: "That's 12 + 75. Multiply what's under the roots." }, '√12 × √75 = √900 = 30.'],
  ['a side of the big shape, if the small one is 12 and the area scale factor is 9', 36, { 108: 'Area went up 9 times. Lengths only go up by √9.', 54: 'Lengths go up by √9, which is 3.' }, 'Length scale factor is √9 = 3. 12 × 3 = 36.'],
];
const MAPS = {};
function theMap(n) {
  if (MAPS[n]) return MAPS[n]; const r = rnd(n * 131 + 17), of = (a) => a[Math.floor(r() * a.length)], ks = Object.keys(LM), kind = n < 4 ? 'becr'[n] : 'bcbebr'[(n - 4) % 6], ink = n >= 4 && kind === 'b' ? INK[(n * 5) % INK.length] : null; let m = null;
  if (n === 0) m = { a: 'palm', th: 110, n: 40 };
  for (let i = 0; i < 6000 && !m; i++) {
    const a = of(ks), b = of(ks), c = of(ks); if (a === b || b === c || a === c) continue;
    if (kind === 'b') { const th = 10 * Math.floor(r() * 36), k = ink ? ink[1] : 20 + Math.floor(r() * 40); if (th % 90 && clear(...step(a, th, k))) m = { a, th, n: k }; }
    if (kind === 'e') { const p = at(a), z = at(b), L = dist(a, b), th = 10 * Math.floor(r() * 36), u = [-(z[1] - p[1]) / L / U, (z[0] - p[0]) / L / U], h = meet([(p[0] + z[0]) / 2, (p[1] + z[1]) / 2], u, at(c), dirv(th)); if (h && Math.abs(u[0] * dirv(th)[1] - u[1] * dirv(th)[0]) > .7 && L > 25 && h.w > 150 && h.w < 700 && clear(h.x, h.y) && dist(a, [h.x, h.y]) < 75) m = { a, b, c, th, t: [h.x, h.y] }; }
    if (kind === 'c') { const t1 = 10 * Math.floor(r() * 36), t2 = 10 * Math.floor(r() * 36), x = off(t1, t2), h = meet(at(a), dirv(t1 + 180), at(b), dirv(t2 + 180)); if (h && x > 55 && x < 125 && t1 % 90 && t2 % 90 && h.s > 130 && h.w > 130 && h.s < 700 && h.w < 700 && clear(h.x, h.y)) m = { a, b, t1, t2, t: [h.x, h.y] }; }
    if (kind === 'r') { const [x, y] = of([[1, 2], [2, 3], [3, 1], [3, 2], [1, 3], [3, 5], [1, 4], [5, 3]]), L = dist(a, b), l = Math.round(L); if (l > 40 && l < 125 && l % (x + y) === 0) { const p = at(a), z = at(b), f = x / (x + y), t = [mix(p[0], z[0], f), mix(p[1], z[1], f)]; if (clear(...t)) m = { a, b, x, y, L: l, t }; } }
  }
  m = m || { a: 'palm', th: 110, n: 40 }; m.k = m.n ? 'b' : kind; m.i = n; m.ink = m.n ? ink : null; if (!m.t) m.t = step(m.a, m.th, m.n); return (MAPS[n] = m);
}
const clue = (m, solved = !m.ink) => (m.k === 'b' ? `From <b>${nm(m.a)}</b>, bearing <b>${d3(m.th)}</b>, ${solved ? `<b>${m.n} paces</b>` : /^(the|a) /.test(m.ink[0]) ? `and as many paces as <b>${m.ink[0]}</b>` : `<b>${m.ink[0]}</b> paces`}.` : m.k === 'e' ? `Stand the <b>same distance</b> from <b>${nm(m.a)}</b> and <b>${nm(m.b)}</b>. The spot is on a bearing of <b>${d3(m.th)}</b> from <b>${nm(m.c)}</b>.` : m.k === 'c' ? `Dig where <b>${nm(m.a)}</b> is on a bearing of <b>${d3(m.t1)} from you</b>, and <b>${nm(m.b)}</b> is on <b>${d3(m.t2)} from you</b>.` : `Walk straight from <b>${nm(m.a)}</b> to <b>${nm(m.b)}</b>. The treasure splits that line in the ratio <b>${m.x}&nbsp;:&nbsp;${m.y}</b>.`);

// ===================================================================== the map screen
let X = null, dug = 0, tries = 0; // X is where your cross is
function mapView(m, o = {}) { // o: ring (landmark), big (show the bearing), ropes [a, b], paces from, line [a, b], from (bearings from the cross), dots, free
  const keys = [m.a, m.b, m.c].filter(Boolean), pts = keys.map(at).concat([m.t]); let grab = null;
  let tags = []; const put = (c, w, s, t, x, y) => { c.font = `700 ${15 * s}px Flex,Segoe UI`; const h = c.measureText(t).width / 2 + 13 * s; word(c, t, clamp(x, w.X0 + h, w.XR - h), clamp(y, w.Y0 + 26 * s, w.Y1 - 12 * s), 15 * s, '#fff', '#6E2585'); };
  const v = { plain: 1, o, box: () => { const up = innerWidth < innerHeight; const x0 = Math.min(...pts.map((p) => p[0])) - 170, x1 = Math.max(...pts.map((p) => p[0])) + 170, y0 = Math.min(...pts.map((p) => p[1])) - 230, y1 = Math.max(...pts.map((p) => p[1])) + 190, w = Math.max(x1 - x0, up ? 900 : 1250), h = Math.max(y1 - y0, up ? 620 : 760); return [clamp((x0 + x1) / 2 - w / 2, -40, 1840 - w), clamp((y0 + y1) / 2 - h / 2, 90, 1200 - h), w, h]; },
    draw(c, w) {
      const f = fit(), s = 1 / f.k, P = G.IM.pi_parch, pr = q('.pp').getBoundingClientRect(); w.XR = innerWidth > innerHeight ? (pr.left - f.ox) / f.k : w.X1; w.YB = innerWidth > innerHeight ? w.Y1 : (pr.top - f.oy) / f.k; tags = []; o.put = (...a) => tags.push(a); c.fillStyle = '#ecd3a0'; c.fillRect(w.X0, w.Y0, w.X1 - w.X0, w.Y1 - w.Y0);
      if (P && P.naturalWidth) { const k = Math.max((w.X1 - w.X0) / P.naturalWidth, (w.Y1 - w.Y0) / P.naturalHeight) * 1.02, pw = P.naturalWidth * k, ph = P.naturalHeight * k; c.drawImage(P, (w.X0 + w.X1 - pw) / 2, (w.Y0 + w.Y1 - ph) / 2, pw, ph); }
      const el = (e, k, f) => { c.beginPath(); c.ellipse(e.cx, e.cy, e.rx * k, e.ry * k, 0, 0, 7); c.fillStyle = f; c.fill(); };
      el(EL, 1, 'rgba(176,128,62,.32)'); el(EL, .975, '#f7e6b8'); el(POOL, .96, '#7fcfd3'); el(POOL, .8, '#5fbfc9');
      for (const [k, h] of [['palm', 1.35], ['light', 1.5], ['wheel', .8], ['hut', 1.05], ['stall', .95], ['anchor', .75], ['wreck', 1.5], ['cannon', .75], ['rocks', .7]]) { const [x, y] = at(k), on = keys.includes(k) || k === o.ring; pic(c, k, x, y + 6 * s, 52 * h * s, { a: on ? 1 : .42 }); }
      if (o.dots) for (const d of o.dots) { c.fillStyle = '#6E2585'; c.beginPath(); c.arc(d[0], d[1], 5 * s, 0, 7); c.fill(); }
      if (o.bis) line(c, o.bis, '#6E2585', 4 * s, [12 * s, 9 * s]);
      if (o.ring) ring(c, s, o); if (o.line) { const [a, b] = o.line.map(at); line(c, [a, b], '#6E2585', 4 * s, [12 * s, 9 * s]); }
      const tag = (k, t) => { const [a, b] = at(k), u = [a - X[0], b - X[1]], l = Math.hypot(...u) || 1; if (l > 60) o.put(t, X[0] + u[0] * .5 - u[1] / l * 20 * s, X[1] + u[1] * .5 + u[0] / l * 20 * s + 5 * s); };
      if (o.ropes) for (const k of o.ropes) { PIR.kit.ropeLine(c, [at(k), X], 7 * s); tag(k, Math.round(dist(k, X)) + ' paces'); }
      if (o.from) for (const k of o.from) { line(c, [X, at(k)], '#6E2585', 3.5 * s); tag(k, o.big ? d3(brg(X, k)) : Nm(k)); }
      if (o.from) north(c, X[0], X[1], 66 * s, s);
      keys.concat(o.ring && !keys.includes(o.ring) ? [o.ring] : []).forEach((k) => { const [x, y] = at(k), dn = k === o.ring ? Math.max(190, 74 * s) + 22 * s : 27 * s, side = X[1] > y && Math.abs(X[0] - x) < 90 * s && X[1] - y < dn + 40 * s; word(c, Nm(k), clamp(x, w.X0 + 62 * s, 1e4), k === o.ring && side ? y - dn - 12 * s : y + dn, 14 * s); });
      const i = G.IM.pi_redx, z = 42 * s; if (i && i.naturalWidth) c.drawImage(i, X[0] - z / 2, X[1] - z / 2, z, z); else { line(c, [[X[0] - 14 * s, X[1] - 14 * s], [X[0] + 14 * s, X[1] + 14 * s]], '#d2352f', 8 * s); line(c, [[X[0] + 14 * s, X[1] - 14 * s], [X[0] - 14 * s, X[1] + 14 * s]], '#d2352f', 8 * s); }
      tags.forEach((a) => put(c, w, s, ...a));
    },
    down(x, y) { if (o.locked) return; const s = 1 / fit().k; grab = Math.hypot(x - X[0], y - X[1]) < 60 * s ? [X[0] - x, X[1] - y] : [0, 0]; this.move(x, y); }, move(x, y) { if (o.locked || !grab) return; x += grab[0]; y += grab[1]; const e = Math.sqrt(inEl(EL, x, y) / .8); if (e > 1) { x = EL.cx + (x - EL.cx) / e; y = EL.cy + (y - EL.cy) / e; } X = [x, y]; if (o.on) o.on(); } };
  setView(v); return v;
}
function north(c, x, y, r, s) { line(c, [[x, y], [x, y - r]], '#2a2238', 3 * s); line(c, [[x - 6 * s, y - r + 10 * s], [x, y - r], [x + 6 * s, y - r + 10 * s]], '#2a2238', 3 * s); word(c, 'N', x, y - r - 5 * s, 14 * s, '#2a2238', null); }
// a protractor all the way round, with north at the top. lab 2: numbers, 1: just the marks
function ring(c, s, o) {
  const [x, y] = at(o.ring), R = Math.max(190, 74 * s), t = brg(o.ring, X), n = dist(o.ring, X), rad = (a) => (a - 90) * Math.PI / 180, on = (a, r) => [x + Math.cos(rad(a)) * r, y + Math.sin(rad(a)) * r];
  c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill();
  c.fillStyle = 'rgba(110,37,133,.24)'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, R * .5, rad(0), rad(t)); c.closePath(); if (o.big || o.lab) c.fill();
  for (let a = 0; a < 360; a += 10) line(c, [on(a, R - (a % 30 ? 8 : 14) * s), on(a, R)], '#6E2585', (a % 30 ? 1.6 : 2.6) * s);
  if (o.lab) for (let a = 30; a < 360; a += 30) { const p = on(a, R - 25 * s); word(c, String(a).padStart(3, '0'), p[0], p[1] + 4 * s, 11.5 * s, '#4d1a5e', null); }
  north(c, x, y, R - 6 * s, s); const e = X, far = on(t, Math.max(n * U, R)); if (n * U < R) line(c, [e, far], 'rgba(110,37,133,.35)', 2.5 * s); line(c, [[x, y], e], '#6E2585', 4 * s);
  for (let k = 5; k < n; k += 5) { const p = on(t, k * U), w = (k % 10 ? 4 : 8) * s, z = rad(t) + Math.PI / 2; line(c, [[p[0] - Math.cos(z) * w, p[1] - Math.sin(z) * w], [p[0] + Math.cos(z) * w, p[1] + Math.sin(z) * w]], '#6E2585', 2.5 * s); }
  const u = [Math.cos(rad(t)), Math.sin(rad(t))], txt = (o.big ? d3(t) + (o.nop ? '' : ', ') : '') + (o.nop ? '' : Math.round(n) + ' paces'); if (txt && (o.big || n > 2)) o.put(txt, X[0] + u[0] * (38 + txt.length * 3) * s, X[1] + u[1] * 40 * s + 5 * s);
}
const cur = () => D().mu || 0;
function openMap() {
  if (!ready()) return noMap(); const m = theMap(cur()), d = D(); openScreen(); head(0, [`Treasure map ${cur() + 1}`]); X = X && X.m === m.i ? X : null; if (!X) { X = [900, 760]; }
  const L = M('le'); if (m.k === 'b' && !L.b) return learnB(m); if (m.k === 'e' && !L.e) return learnE(m); if (m.k === 'c' && !L.c) return learnC(m); if (m.k === 'r' && !L.r) return learnR(m);
  if (m.ink && !M('ik')['m' + m.i]) return ink(m); plan(m);
}
function ink(m) { mapView(m, { ring: m.a, nop: 1 }); type(`<p>${clue(m)}</p><p>Somebody thought that was funny. Work out how many paces it is.</p>`, m.n, 'paces', m.ink[2], 'Have another go. ', m.ink[3], () => { M('ik')['m' + m.i] = 1; G.save(); plan(m); }); }
const help = { b: 'Drag the cross. The line starts at the landmark and goes clockwise from north.', e: 'Drag the cross until both ropes match, then slide along to get the bearing right.', c: 'Drag the cross. The lines go from you to each landmark.', r: 'Work out the paces, then drag the cross along the line.' };
function plan(m, msg) {
  const later = m.i > 0 && tries < 2, ring = { b: m.a, e: m.c }[m.k], o = m.k === 'b' ? { ring, lab: m.i < 3 || tries > 1, big: !later } : m.k === 'e' ? { ring, lab: 1, big: tries > 1, ropes: [m.a, m.b], nop: 1 } : m.k === 'c' ? { from: [m.a, m.b], big: 1 } : { line: [m.a, m.b], ropes: [m.a] };
  mapView(m, o); panel(`${msg || ''}<p>${clue(m, 1)}</p>${m.k === 'r' ? `<p>It's <b>${m.L} paces</b> from ${nm(m.a)} to ${nm(m.b)}.</p>` : ''}<p class="mut">${help[m.k]}</p>`, [["That's the spot", () => { const [x, y] = X; if (!okDig(x, y)) return note(inEl(POOL, x, y) < 1.05 ? "That's in the lagoon. It won't be in there." : "You can't stand there, something's in the way."); setOff(m); }]]);
}
const okDig = (x, y) => inEl(EL, x, y) < .82 && [[0, 0], [16, 0], [-16, 0]].every(([a, b]) => !isle.blocked(x + a, y + b));
// ---- the four lessons, first time you need each one
function learnB(m) {
  const seen = {}; let n = 0; X = [420, 330]; const v = mapView(m, { ring: 'palm', lab: 1, big: 1, nop: 1, on() { const k = Math.floor(brg('palm', X) / 60); if (!seen[k]) { seen[k] = 1; n++; if (n === 4) goOn('What are the numbers?', why); } } });
  panel('<p>A real map. First, how pirates give directions.</p><p><b>Drag the cross all the way round the palm</b> and watch the number.</p>');
  const why = () => { v.o.locked = 1; X = step('palm', 60, 34); choose("<p>That number is a <b>bearing</b>. It's how far you've turned from north, going <b>clockwise</b>. It always has three digits, so 60° gets written 060°.</p><p>You're facing <b>west</b>, straight left on the map. What's the bearing?</p>", [['270°', true, 'North is 000, east is 090, south is 180, west is 270. Always the long way round, never backwards.'], ['090°', false, "That's what you'd get going anticlockwise, and bearings never do. 090° is east."], ['180°', false, "That's half a turn, so you'd be facing south."]], two); };
  const two = () => { X = step('palm', 200, 30); choose("<p>One more. South-east is halfway between east and south. Bearing?</p>", [['135°', true, 'East is 090, south is 180, and 135 is bang in the middle.'], ['045°', false, "That's north-east, halfway to east."], ['225°', false, "That's south-west. You went past south."]], () => { M('le').b = 1; G.save(); X = [560, 330]; plan(m, '<p><b>Now the real one.</b></p>'); }); };
}
function learnE(m) {
  const dots = [], A = at(m.a), B = at(m.b), mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], L = dist(m.a, m.b) * U, u = [-(B[1] - A[1]) / L, (B[0] - A[0]) / L]; X = [clamp(mid[0] + u[0] * 60 + 120, 200, 1600), mid[1] + u[1] * 60 + 40]; let done = 0;
  const o = { ropes: [m.a, m.b], dots, on() { if (Math.abs(dist(m.a, X) - dist(m.b, X)) < .9 && dots.every((d) => Math.hypot(d[0] - X[0], d[1] - X[1]) > 38)) { const s = (X[0] - mid[0]) * u[0] + (X[1] - mid[1]) * u[1]; dots.push([mid[0] + u[0] * s, mid[1] + u[1] * s]); G.sfx('ok'); const c = q('#pdots'); if (c) c.textContent = Math.min(5, dots.length); if (dots.length >= 5 && !done) { done = 1; const ss = [-1400, 1400].map((k) => [mid[0] + u[0] * k, mid[1] + u[1] * k]), cut = (p) => { let k = 1; while (k > 0 && inEl(EL, mid[0] + (p[0] - mid[0]) * k, mid[1] + (p[1] - mid[1]) * k) > .97) k -= .01; return [mid[0] + (p[0] - mid[0]) * k, mid[1] + (p[1] - mid[1]) * k]; }; o.bis = ss.map(cut); goOn('What am I looking at?', why); } } } }; mapView(m, o);
  panel(`<p>This map has a new sort of clue: <b>the same distance from two things</b>.</p><p>Drag the cross until both ropes match. It leaves a dot. Find <b>5 different</b> places that work.</p><p class="big"><span id="pdots">0</span> <small>of 5</small></p>`);
  const why = () => choose(`<p>All your dots are on one line. What's special about that line?</p>`, [['It cuts the line between them in half, at 90°', true, "Right. It's called the <b>perpendicular bisector</b>. On paper you draw it with two equal compass arcs, which is the same trick as your two equal ropes."], ['It joins the two landmarks together', false, "Look which way it goes. It crosses between them, it doesn't touch either."], ["It's the edge of a circle round one of them", false, "On a circle you stay the same distance from one thing. This keeps you level with two at once, and it's straight."]], () => { M('le').e = 1; G.save(); X = [mid[0] + 60, mid[1] + 60]; plan(m, "<p><b>Now the real one.</b> The line gives you loads of places. The bearing picks one.</p>"); }); }
function learnC(m) {
  const seen = {}; let n = 0; X = [m.t[0] + 130, m.t[1] - 60]; const o = { from: [m.a], ring: m.a, lab: 0, nop: 1, big: 1, on() { const e = q('.pb .ps'); if (e) e.innerHTML = num(); const k = Math.floor(brg(X, m.a) / 40); if (!seen[k]) { seen[k] = 1; n++; if (n === 3) goOn("What's going on there?", why); } } }, num = () => `<span><b>${d3(brg(X, m.a))}</b><small>it, from you</small></span><span class="big"><b>${d3(brg(m.a, X))}</b><small>you, from it</small></span>`; mapView(m, o);
  panel(`<p>This one tells you what you can see <b>from where you're standing</b>.</p><p>Drag the cross about. Two numbers for the same line. How are they linked?</p><div class="ps">${num()}</div>`);
  const why = () => { o.locked = 1; choose('<p>So how do you get from one to the other?</p>', [['They\'re always 180° apart', true, "You've just turned round to face the other way, and that's half a turn. Under 180, add it. Over 180, take it off."], ['They add up to 360°', false, "Sometimes looks like it, but check the numbers on the map now. Take one away from the other instead."], ['You swap the first and last digits', false, 'Ha, no. Take one away from the other and see what you get.']], use); };
  const use = () => { const f = (m.t1 + 180) % 360; type(`<p>The clue says ${nm(m.a)} is on <b>${d3(m.t1)}</b> from the treasure. So standing at ${nm(m.a)}, what bearing is the treasure on?</p>`, f, '°', { [m.t1]: "That's the way you look from the treasure. Now turn round.", [360 - m.t1]: "That's 360 minus it. You only turn half way round, so it's 180." }, m.t1 < 180 ? `Add 180 to ${m.t1}.` : `Take 180 off ${m.t1}.`, `${m.t1} ${m.t1 < 180 ? '+' : '−'} 180 = ${f}. So the treasure is somewhere along that line. The other landmark gives you a second line, and it's where they cross.`, () => { M('le').c = 1; G.save(); plan(m); }); };
}
function learnR(m) {
  const n = m.x + m.y, one = m.L / n; X = at(m.a).slice(); mapView(m, { line: [m.a, m.b], ropes: [m.a], locked: 1 });
  type(`<p>${clue(m)}</p><p>It's <b>${m.L} paces</b> all the way. ${m.x} : ${m.y} means ${m.x} ${m.x > 1 ? 'parts' : 'part'} before the treasure and ${m.y} after. How long is <b>one part</b>?</p>`, one, 'paces', { [m.L / m.y]: `You split it into ${m.y}. Count the parts on both sides.`, [m.L / m.x]: `You split it into ${m.x}. Count the parts on both sides.`, [n]: "That's how many parts there are. How long is each?" }, `${m.x} + ${m.y} = ${n} parts altogether. Share ${m.L} between them.`, `${m.L} ÷ ${n} = ${one}. Now go that far for each part on the first side.`, () => { M('le').r = 1; G.save(); plan(m); });
}

// ===================================================================== walking there and digging
const dig = { id: 'pdig', x: -999, y: -999, name: 'Dig here', go: () => shovel() }; let act = null;
function setOff(m) { X.m = m.i; hide(); dig.x = X[0]; dig.y = X[1]; if (G.scene !== isle) PIR.land(); G.toast('Your cross is on the sand. Go and dig'); }
function shovel() { if (act) return; const m = theMap(cur()); act = { x: dig.x, y: dig.y, t: 0, m, ok: Math.hypot(dig.x - m.t[0], dig.y - m.t[1]) <= 4.6 * U }; dig.x = dig.y = -999; G.sfx('build'); }
function under(c, t) { // drawn on the sand, before anyone standing on it
  for (const [id, x, y] of LOOSE) if (!M('mp')[id]) { if (G.mode === 'walk' && Math.hypot(G.P.x - x, G.P.y - y) < 38) { gotPiece(id, x, y); continue; } pic(c, 'piece', x, y + Math.sin(t / 24 + x) * 3, 34, { rot: Math.sin(t / 30 + x) * .12 }); }
  if (dig.x > 0) { const i = G.IM.pi_redx; c.save(); c.translate(dig.x, dig.y); c.scale(1, .62); if (i && i.naturalWidth) c.drawImage(i, -26, -26, 52, 52); c.restore(); }
  if (act) pic(c, 'hole', act.x, act.y + 26, 20 + 44 * Math.min(1, act.t / 70));
}
function ents(E, c, t) {
  if (!M('mp')['w' + day()] || !M('mp').f1) E.push({ y: 861, d: () => { if (t % 150 < 30) { const a = Math.sin((t % 150) / 30 * Math.PI); line(c, [[1194, 836 - 7 * a], [1194, 836 + 7 * a]], '#fff', 2.5); line(c, [[1194 - 7 * a, 836], [1194 + 7 * a, 836]], '#fff', 2.5); } } });
  if (own('flag')) E.push({ y: 560, d: () => flag(c, 200, 560, 190, t) });
  if (!act) return; act.t++; const a = act, z = a.t;
  if (z < 72) E.push({ y: a.y + 40, d: () => { pic(c, 'spade', a.x + 34, a.y + 14 - Math.abs(Math.sin(z / 11)) * 26, 82, { rot: .3 + Math.sin(z / 11) * .3 }); for (let i = 0; i < 4; i++) { const k = ((z + i * 9) % 36) / 36; c.fillStyle = `rgba(226,190,112,${1 - k})`; c.beginPath(); c.arc(a.x - 10 - k * 46 - i * 4, a.y - Math.sin(k * 3) * 44, 6, 0, 7); c.fill(); } } });
  if (z === 24 || z === 48) G.sfx('build');
  if (z >= 72) { const k = Math.min(1, (z - 72) / 26), up = Math.sin(k * Math.PI) * 60; E.push({ y: a.y + 30, d: () => pic(c, a.ok ? (z > 110 ? 'chesto' : 'chest') : 'boot', a.x, a.y + 8 - up, (a.ok ? 74 : 50) * ease(k), { rot: a.ok ? 0 : (1 - k) * 4 }) }); if (z === 74) { G.sfx(a.ok ? 'ok' : 'bad'); if (a.ok) G.confetti(a.x, a.y - 50); } if (z === 150) setTimeout(() => (a.ok ? won(a.m) : boot(a)), 0); if (z > 400) act = null; }
}
function won(m) {
  setTimeout(() => { act = null; }, 1500);
  const n = m.i, d = D(), prize = n === 0 ? [['pearl', 2]] : n % 8 === 7 ? [['moon', 1]] : n % 3 === 1 ? [['ruby', 1]] : [['pearl', 2]]; tries = 0; X = null;
  if ((d.mu || 0) === n) { d.mu = n + 1; d.got['x' + n] = 3; prize.forEach(([k, a]) => give(k, a, 'x' + n)); G.S.gems += K.earn(5); } G.save(); hud(1); mapPill(1);
  const o = G.over(`<h2>You found it!</h2><div class="prize">${[['dub', 3, 'doubloons'], ...prize.map(([k, a]) => [k, a, { pearl: 'pearls', ruby: 'ruby', moon: 'moonstone' }[k]])].map(([k, a, t]) => `<span>${img(k, 62)}<b>${a}</b><small>${t}</small></span>`).join('')}<span><img src="img/gem.webp" alt="" style="height:62px" onerror="this.style.display='none'"><b>${K.earn(5)}</b><small>gems</small></span></div>${n === 0 ? `<p>And a <b>small iron key</b>, right at the bottom. Didn't Captain Surd have a locked chest over by the wreck?</p>` : ''}<p>Shiny things can be swapped at the <b>Trading Post</b>.${ready() ? ' And you\'ve already got enough pieces for another map.' : ''}</p><p><button class="btn" id="x">Nice</button></p>`); o.querySelector('#x').onclick = G.close;
}
const near = (a, b, e = 7) => off(a, b) <= e;
function wrong(m, p) { // where did it go wrong
  if (m.k === 'b') { const t = brg(m.a, p), n = dist(m.a, p), th = m.th, dn = Math.abs(n - m.n); if (near(t, th, 5)) return `Right direction. But you went <b>${Math.round(n)} paces</b> and it's ${m.n}.`; if (near(t, (360 - th) % 360)) return `You're on ${d3(t)}. That's what you get going <b>anticlockwise</b> from north. Go the other way.`; if (near(t, (th + 180) % 360)) return `You're on ${d3(t)}, so you've gone exactly backwards. Turn round.`; if (near(t, (90 - th + 360) % 360) || near(t, (90 + th) % 360)) return `You're on ${d3(t)}. Looks like you started measuring from the side. Always start at <b>north</b>.`; const k = Object.keys(LM).find((x) => x !== m.a && near(brg(x, p), th, 5) && Math.abs(dist(x, p) - m.n) < 5); if (k) return `Good measuring, wrong place. You started at ${nm(k)}, not ${nm(m.a)}.`; return `You were on <b>${d3(t)}</b>. The clue says ${d3(th)}.${dn > 5 ? ` The distance was off as well, ${Math.round(n)} and not ${m.n}.` : ''}`; }
  if (m.k === 'e') { const a = dist(m.a, p), b = dist(m.b, p), t = brg(m.c, p); if (Math.abs(a - b) > 4) return `You were <b>${Math.round(a)} paces</b> from ${nm(m.a)} and <b>${Math.round(b)}</b> from ${nm(m.b)}. Those need to match.`; if (near(t, (360 - m.th) % 360)) return `The ropes match, well done. But ${d3(t)} is ${d3(m.th)} measured backwards. Bearings go clockwise.`; return `The ropes match, so that bit's done. But from ${nm(m.c)} you were on <b>${d3(t)}</b>, not ${d3(m.th)}. Slide along the line.`; }
  if (m.k === 'c') { const f = (k, t) => near(brg(k, p), t), a = near(brg(p, m.a), m.t1, 5), b = near(brg(p, m.b), m.t2, 5); if (f(m.a, m.t1) && !a) return `You drew ${d3(m.t1)} <b>from ${nm(m.a)}</b>. The clue is what you see from the treasure, so turn it round: ${d3(m.t1 + 180)} from ${nm(m.a)}.`; if (a || b) { const k = a ? m.b : m.a; return `${Nm(a ? m.a : m.b)} was right. But ${nm(k)} was on <b>${d3(brg(p, k))}</b> from where you dug, not ${d3(a ? m.t2 : m.t1)}.`; } return `From there, ${nm(m.a)} was on <b>${d3(brg(p, m.a))}</b> and ${nm(m.b)} on <b>${d3(brg(p, m.b))}</b>. Get one right first, then slide along that line for the other.`; }
  const A = at(m.a), B = at(m.b), L2 = (B[0] - A[0]) ** 2 + (B[1] - A[1]) ** 2, f = ((p[0] - A[0]) * (B[0] - A[0]) + (p[1] - A[1]) * (B[1] - A[1])) / L2, side = Math.abs((p[0] - A[0]) * (B[1] - A[1]) - (p[1] - A[1]) * (B[0] - A[0])) / Math.sqrt(L2) / U, n = m.x + m.y, c = (v) => Math.abs(f - v) < .05;
  if (side > 4.5) return "You wandered off the straight line. Stay on it."; if (c(m.y / n) && m.x !== m.y) return `Right split, wrong end. It's ${m.x} from ${nm(m.a)}, then ${m.y}.`; if (m.x < m.y && c(m.x / m.y)) return `That's <sup>${m.x}</sup>⁄<sub>${m.y}</sub> of the way. ${m.x} : ${m.y} makes ${n} parts, so it's ${m.x} out of <b>${n}</b>.`; return `You went <b>${Math.round(f * m.L)} paces</b>. ${m.x} : ${m.y} makes ${n} parts of ${m.L / n}, and you want ${m.x} of them.`;
}
function boot(a) { act = null; const m = a.m, p = [a.x, a.y]; tries++; D().bo = (D().bo || 0) + 1; G.save(); openScreen(); head(0, [`Treasure map ${cur() + 1}`]); X = p.slice(); plan(m, `<div class="fb bad pboot">${img('boot', 46)}<span><b>An old boot.</b> ${wrong(m, p)}</span></div>`); }
// the locked chest by the wreck. The first map has its key
function lockbox() {
  const d = D(); if (d.ch) return G.toast('Empty. You had the lot'); if (!d.mu) return G.chat('surd', ["That chest? Locked. I buried the key so nobody'd nick it.", 'Then I drew a map so I wouldn\'t forget. Then the storm ripped up the map. Four pieces, all over the island.'], [{ t: "I'll look out for them" }], 'Captain Surd');
  d.ch = 1; d.got.chest = 4; give('ruby', 1, 'chest'); give('odd', 1, 'chest'); G.save(); hud(1); G.sfx('build'); G.confetti(1500, 610); const p = K.PROPS.find((x) => x[0] === 'chest'); if (p) p[0] = 'chesto';
  const o = G.over(`<h2>The key fits</h2><div class="prize"><span>${img('dub', 62)}<b>4</b><small>doubloons</small></span><span>${img('ruby', 62)}<b>1</b><small>ruby</small></span><span>${img('odd', 62)}<b>1</b><small>???</small></span></div><p>That last one's a coin, sort of. It's got a square hole in it and it's warm. Captain Surd says it isn't theirs, and goes a bit quiet.</p><p><button class="btn" id="x">Keep it safe</button></p>`); o.querySelector('#x').onclick = G.close;
}

// ===================================================================== the Trading Post
const WORTH = { pearl: 5, ruby: 20, moon: 80 }, NAME = { pearl: ['pearl', 'pearls'], ruby: ['ruby', 'rubies'], moon: ['moonstone', 'moonstones'], coin: ['doubloon', 'doubloons'] }, some = (n, k) => `${n} ${NAME[k][n === 1 ? 0 : 1]}`, LIM = 20;
const purse = (k) => (k === 'coin' ? coins() : have(k));
let shop = { draw: null, face: 0 };
function counter(draw, b) { // the shop front: the trader on the left, whatever you're looking at on the counter
  setView({ box: b || [70, 60, 680, 380], draw(c, v) {
    c.fillStyle = '#f3dfa6'; c.fillRect(v.X0, 330, v.X1 - v.X0, v.Y1 - 330); c.fillStyle = '#e7cc8b'; c.fillRect(v.X0, 330, v.X1 - v.X0, 10);
    pic(c, 'percy', 170, 372 + Math.sin(K.tick() / 26) * 2, 262); const P = G.IM.pi_plank; c.fillStyle = '#8f5b34'; c.fillRect(v.X0, 352, v.X1 - v.X0, v.Y1 - 352);
    if (P && P.naturalWidth) for (let x = Math.floor(v.X0 / 62) * 62; x < v.X1; x += 62) c.drawImage(P, x, 364, 64, 170); box(c, v.X0 - 20, 344, v.X1 - v.X0 + 40, 26, 8, '#c58b55'); box(c, v.X0 - 20, 344, v.X1 - v.X0 + 40, 9, 6, '#dba66c');
    if (draw) draw(c, v); const A = G.IM.pi_awning; if (A && A.naturalWidth) { const w = (v.X1 - v.X0) * 1.1, h = w * A.naturalHeight / A.naturalWidth; c.drawImage(A, (v.X0 + v.X1) / 2 - w / 2, v.Y0 - h * .12, w, h); } } });
}
const row = (c, k, n, x, y, h, w, max = 10) => { for (let i = 0; i < Math.min(n, max); i++) pic(c, k === 'coin' ? 'dub' : k, x + i * w, y, h); };
const gemPic = (c, x, y, h) => { const i = G.IM.gem; if (i && i.naturalWidth) { const w = i.naturalWidth * h / i.naturalHeight; c.drawImage(i, x - w / 2, y - h, w, h); } else { c.fillStyle = '#8b3fb0'; c.beginPath(); c.moveTo(x, y - h); c.lineTo(x + h * .36, y - h * .6); c.lineTo(x, y); c.lineTo(x - h * .36, y - h * .6); c.closePath(); c.fill(); c.fillStyle = '#b678d4'; c.beginPath(); c.moveTo(x, y - h); c.lineTo(x + h * .36, y - h * .6); c.lineTo(x, y - h * .5); c.lineTo(x - h * .36, y - h * .6); c.closePath(); c.fill(); } };
function post() {
  openScreen(); head(0, ['Trading Post']); const first = !M('le').hi; M('le').hi = 1; G.save();
  counter((c) => { pic(c, 'scales', 420, 350, 150); ['pearl', 'ruby', 'moon'].forEach((k, i) => pic(c, k, 540 + i * 78, 350, 56)); });
  const left = 3 - [0, 1, 2].filter((i) => M('dl')[day() + '-' + i]).length;
  panel(`<p>${first ? "Percy Cent, at your service! Heard there was a bridge again, so I packed the stall and legged it over. Everything's a bargain. <b>Nearly</b> everything." : pick(["Back again! Mind the pearls, they roll.", 'What\'ll it be?', "I'd never cheat you. Check anyway."])}</p><p class="purse">${['coin', 'pearl', 'ruby', 'moon'].map((k) => `<span>${img(k === 'coin' ? 'dub' : k, 26, NAME[k][1])}<b>${purse(k)}</b></span>`).join('')}</p>`, [['Swap doubloons for gems', swap, ''], [left ? `Percy's deals (${left} left today)` : "Percy's deals", deals, ''], ['Pirate stuff', stuff, ''], ]);
}
// ---- doubloons to gems
const RATES = [[5, 8], [4, 6], [10, 15], [2, 3], [5, 7], [10, 20, 10], [4, 7], [5, 9], [10, 20, 25], [10, 14]], rate = () => RATES[daySeed() % RATES.length];
const swapped = () => Object.entries(M('sp')).reduce((t, [k, n]) => t + (k.startsWith('g' + day()) ? n : 0), 0);
function swapPic(a, b, n, show) { // every pile of doubloons with its gems under it
  counter((c) => { const g = n / a, w = Math.min(150, 460 / g), x0 = 515 - (g - 1) * w / 2, per = Math.min(5, Math.ceil(Math.max(a, b) / 2)), z = Math.min(30, (w * .84) / per);
    const grid = (k, m, x, y) => { for (let j = 0; j < m; j++) { const r = Math.floor(j / per), len = Math.min(per, m - r * per), px = x + ((j % per) - (len - 1) / 2) * z, py = y + r * z; k ? gemPic(c, px, py, z * .96) : pic(c, 'dub', px, py, z * .96); } };
    for (let i = 0; i < g; i++) { const x = x0 + i * w; box(c, x - w * .47, 146, w * .94, 190, 14, '#fff'); box(c, x - w * .47, 236, w * .94, 100, 14, '#f0e8f5'); const f = Math.max(15, Math.min(21, w * .17)); grid(0, a, x, 146 + z + 8); word(c, String(a), x, 228, f, '#2a2238', null); if (show) grid(1, Math.min(b, 20), x, 236 + Math.min(z, 24) + 8); word(c, show ? String(b) : '?', x, 328, f, '#6E2585', null); } }, [70, 60, 690, 380]);
}
function swap() {
  const [a, b, cut] = rate(), left = Math.floor(Math.min(LIM - swapped(), LIM) / a) * a, L = M('le');
  if (left < a) { counter((c) => pic(c, 'scales', 480, 350, 170)); return panel(`<p>That's your lot for today. I can only swap <b>${LIM}</b> doubloons a day or I'd run out of gems.</p><p>New rate tomorrow. Might be better. Might not.</p>`, [['Back', post, 'alt']]); }
  if (!L.x) return learnX(a, b, cut); const max = Math.floor(Math.min(left, coins()) / a) * a; let n = Math.max(a, Math.min(max, a * 2));
  if (max < a) { swapPic(a, b, a, 1); return panel(`<p>Today it's <b>${a} doubloons for ${b} gems</b>. You've only got ${coins()}.</p>`, [['Back', post, 'alt']]); }
  const show = () => { swapPic(a, b, n, 0); const p = panel(`<p>Today: <b>${a} doubloons get you ${b} gems</b>.${cut ? ` Then I keep <b>${cut}%</b> for my trouble.` : ''}</p><label class="pg"><span>How many are you swapping?</span><input type="range" min="${a}" max="${max}" step="${a}" value="${n}" aria-label="Doubloons to swap"><b>${n}</b></label>`, [['Put them on the counter', ask], ['Back', post, 'alt']]); const r = p.querySelector('input'); r.oninput = () => { n = +r.value; p.querySelector('.pg b').textContent = n; swapPic(a, b, n, 0); }; };
  const ask = () => { const full = n / a * b, ans = cut ? full * (100 - cut) / 100 : full, h = { [n * b]: `That's ${n} × ${b}. You get ${b} for every <b>${a}</b>, not for every one.`, [n + b - a]: `You added ${b - a}. But you get ${b - a} extra for <b>every</b> ${a} you hand over.`, [n * a / b]: "Upside down. You should end up with more gems than doubloons today." }; if (cut) { h[full] = `That's before I take my ${cut}%.`; h[full * cut / 100] = "That's the bit I keep. What's left for you?"; h[full - cut] = `You took off ${cut} gems. It's ${cut} <b>percent</b>.`; } delete h[ans];
    type(`<p><b>${n} doubloons</b>, at ${a} for ${b}${cut ? `, less ${cut}%` : ''}.</p><p>How many gems do I owe you? Go on, keep me honest.</p>`, ans, 'gems', h, `How many ${a}s are in ${n}? You get ${b} for each.${cut ? ` Then take off ${cut}%.` : ''}`, `${n} ÷ ${a} = ${n / a}, and ${n / a} × ${b} = ${full}.${cut ? ` ${cut}% of that is ${full * cut / 100}, so ${ans} for you.` : ''} A pleasure.`, () => { spend(n, 'g' + day() + '-' + uid()); G.S.gems += ans; G.save(); hud(1); G.sfx('build'); swapPic(a, b, n, 1); panel(`<p><b>+${ans} gems.</b> You've got ${coins()} doubloons left.</p>`, [...(Math.min(LIM - swapped(), coins()) >= a ? [['Swap some more', swap, '']] : []), ['Back', post]]); }); };
  show();
}
function learnX(a, b, cut) { // what a rate is, before the first swap
  let n = a, moved = 0; swapPic(a, b, n, 1); const top = Math.floor(LIM / a) * a, p = panel(`<p>First swap, so here's how it works. Today it's <b>${a} doubloons for ${b} gems</b>.</p><label class="pg"><span>Slide it and watch</span><input type="range" min="${a}" max="${top}" step="${a}" value="${a}" aria-label="Doubloons"><b></b></label><div class="ps"></div>`);
  const r = p.querySelector('input'), sums = () => { p.querySelector('.pg b').textContent = n; p.querySelector('.ps').innerHTML = `<span><b>${n}</b><small>doubloons</small></span>→<span class="big"><b>${n / a * b}</b><small>gems</small></span>`; swapPic(a, b, n, 1); }; sums(); r.oninput = () => { n = +r.value; sums(); if (++moved === 2) goOn("What's the pattern?", why); };
  const k = Math.floor(LIM / a) >= 3 ? 3 : 2, why = () => { swapPic(a, b, a * k, 1); choose(`<p>${a} gets you ${b}. What happens when you hand over <b>${a * k}</b>?</p>`, [[`${b * k}, because it's ${k} lots of the same swap`, true, `That's all an exchange rate is. Whatever you multiply one side by, you do to the other. Per doubloon it's ${b} ÷ ${a} = ${+(b / a).toFixed(2)} gems.`], [`${b + a * (k - 1)}, because you handed over ${a * (k - 1)} more`, false, `Adding the same amount doesn't work. You'd be giving me the extra for ${a * (k - 1) === 1 ? 'a gem' : 'a gem each'}, and the rate's better than that. Look at the piles.`], [`Still about ${b}, that's the rate`, false, `The rate is for every ${a}. More piles, more gems.`]], () => { M('le').x = 1; G.save(); swap(); }); };
}
// ---- deals. Some are honest and some are not
function makeDeal(i) {
  const r = rnd(daySeed() * 7 + i * 977 + 3), of = (a) => a[Math.floor(r() * a.length)], kind = [of(['set', 'bulk']), of(['off', 'off', 'updown']), of(['bulk', 'set', 'off'])][i], good = r() < .5;
  if (kind === 'set') { const y = of([1, 1, 2]), up = r() < .3 ? ['ruby', 'moon'] : ['pearl', 'ruby'], x = 4 * y + (good ? -1 : of([1, 2])), [lo, hi] = up, w = WORTH[lo]; return { q: `Your <b>${some(x, lo)}</b> for my <b>${some(y, hi)}</b>. Straight swap.`, good, yes: "Good for me", no: "Bad for me", why: `${some(x, lo)} ${x === 1 ? 'is' : 'are'} worth ${x} × ${w} = <b>${x * w}</b>. ${some(y, hi)} ${y === 1 ? 'is' : 'are'} worth <b>${y * WORTH[hi]}</b>. ${good ? `You're up ${y * WORTH[hi] - x * w}.` : `You'd lose ${x * w - y * WORTH[hi]}.`}`, give: [lo, x], get: [hi, y], show: [[lo, x], [hi, y]] }; }
  if (kind === 'bulk') { const n = of([4, 6, 7, 8]), fair = n * 5, p = fair + (good ? -of([3, 4, 5]) : of([2, 3])); return { q: `<b>${n} pearls</b> in a bag, <b>${p} doubloons</b>. Bulk price!`, good, yes: 'Cheaper than buying singles', no: 'Dearer than buying singles', why: `${n} on their own would be ${n} × 5 = <b>${fair}</b>. The bag's ${p}, so ${good ? `you save ${fair - p}.` : `you'd pay ${p - fair} <b>more</b> for the bag.`}`, give: ['coin', p], get: ['pearl', n], show: [['pearl', n]], tag: p }; }
  if (kind === 'updown') { const pc = of([10, 20]), k = of([20, 80]) === 20 ? 'ruby' : 'moon', w = WORTH[k], up = w * (100 + pc) / 100, real = +(up * (100 - pc) / 100).toFixed(2); return { q: `I put my ${NAME[k][1]} <b>up ${pc}%</b> yesterday. Today they're <b>${pc}% off</b>, so it's back to <b>${w}</b>, same as always.`, good: false, yes: 'Yep, that works out', no: "That's not right", why: `${w} up ${pc}% is ${up}. The ${pc}% off is ${pc}% of <b>${up}</b>, which is ${+(up * pc / 100).toFixed(2)}. So it should be <b>${real}</b>, not ${w}. The second ${pc}% is always of a bigger number.`, show: [[k, 1]], tag: w }; }
  const [k, pc] = of([['ruby', 10], ['ruby', 15], ['ruby', 20], ['ruby', 25], ['ruby', 35], ['moon', 15], ['moon', 25], ['moon', 30], ['moon', 5]]), w = WORTH[k], real = w * (100 - pc) / 100, say = good ? real : real + of(k === 'moon' ? [4, 6] : [1, 2]);
  return { q: `This ${NAME[k][0]} is normally ${w}. For you, <b>${pc}% off</b>. That's <b>${say} doubloons</b>.`, good, yes: `Yes, that's ${pc}% off`, no: "No, that's not enough off", why: `10% of ${w} is ${w / 10}, so ${pc}% is ${w * pc / 100}. ${w} − ${w * pc / 100} = <b>${real}</b>. ${good ? "He's being straight with you." : `He's charging ${say - real} too much.`}`, give: ['coin', say], get: [k, 1], show: [[k, 1]], tag: say };
}
function dealPic(d) { counter((c) => { const [l, r] = d.show; if (r) { const f = (k, n, x) => { const s = n > 5 ? 34 : 46; for (let i = 0; i < n; i++) pic(c, k, x + ((i % 5) - Math.min(4, n - 1) / 2) * (s * .86), 344 - Math.floor(i / 5) * s, s); }; f(l[0], l[1], 415); f(r[0], r[1], 625); word(c, 'yours', 415, 238, 18, '#2a2238'); word(c, "Percy's", 625, 238, 18, '#fff', '#6E2585'); } else { const n = l[1], s = n > 1 ? 46 : 84; for (let i = 0; i < n; i++) pic(c, l[0], 510 + ((i % 4) - Math.min(3, n - 1) / 2) * 50, 346 - Math.floor(i / 4) * 46, s); if (d.tag) { word(c, d.tag + ' doubloons', 510, 240, 22, '#fff', '#6E2585'); } } prices(c); }, [70, 60, 690, 380]); }
const prices = (c) => { c.save(); c.translate(0, 66); box(c, 330, 78, 372, 60, 16, '#fff'); ['pearl', 'ruby', 'moon'].forEach((k, i) => { pic(c, k, 366 + i * 122, 127, 38); word(c, '= ' + WORTH[k], 416 + i * 122, 115, 20, '#2a2238', null); }); c.restore(); };
function deals() {
  if (!M('le').p) return learnP(); const i = [0, 1, 2].find((j) => !M('dl')[day() + '-' + j]);
  if (i == null) { counter((c) => { prices(c); pic(c, 'scales', 510, 350, 170); }); return panel("<p>No more deals today. I need to think up some new... <b>honest</b> ones.</p>", [['Back', post, 'alt']]); }
  const d = makeDeal(i); dealPic(d); const b = panel(`<p>"${d.q}"</p><p>What do you reckon?</p>`), r = b.querySelector('.pr'); let done = 0;
  [[d.yes, true], [d.no, false]].forEach(([t, v], j) => { const x = document.createElement('button'); x.className = 'ch'; x.innerHTML = `<b>${j + 1}</b>`; x.append(t); x.onclick = () => { if (done) return; done = 1; const ok = v === d.good; M('dl')[day() + '-' + i] = 1; if (ok) earn(1, 'd' + day() + '-' + i); G.save(); hud(ok); G.sfx(ok ? 'ok' : 'bad'); r.innerHTML = ''; note(`${ok ? '<b>Spot on.</b> ' : '<b>Not this time.</b> '}${d.why}${ok ? ' <b>+1 doubloon</b> for checking.' : ''}`, ok);
    const can = d.good && d.give && purse(d.give[0]) >= d.give[1], add = (t2, f, k) => { const z = document.createElement('button'); z.className = 'btn ' + k; z.textContent = t2; z.onclick = f; r.append(z); };
    if (can) add('Shake on it', () => { d.give[0] === 'coin' ? spend(d.give[1]) : use(d.give[0], d.give[1]); give(d.get[0], d.get[1]); G.save(); hud(1); G.sfx('build'); r.innerHTML = ''; note(`Done. You've now got ${some(have(d.get[0]), d.get[0])}.`, 1); add(i < 2 ? 'Next deal' : 'Back', i < 2 ? deals : post, 'y'); }, 'y'); else if (d.good && d.give) note(q('.pb .fb').innerHTML + ` You'd need ${some(d.give[1], d.give[0])} though, and you've got ${purse(d.give[0])}.`, ok);
    add(i < 2 ? 'Next deal' : 'Back', i < 2 ? deals : post, can ? 'alt' : 'y'); }; r.append(x); });
}
function learnP() { // percentages off, once, before the first deals
  let pc = 10, moved = 0; const pict = () => counter((c) => { for (let i = 0; i < 10; i++) { const x = 330 + i * 40, k = clamp((pc - i * 10) / 10, 0, 1); box(c, x, 210, 36, 118, 8, '#fff'); if (k) box(c, x, 210 + 118 * (1 - k), 36, 118 * k, 8, '#FFCB05'); pic(c, 'dub', x + 18, 262, 30); pic(c, 'dub', x + 18, 316, 30); } word(c, `${pc}% off = ${+(pc / 5).toFixed(1)}`, 420, 182, 21, '#2a2238', '#FFCB05'); word(c, `you pay ${+(20 - pc / 5).toFixed(1)}`, 632, 182, 21, '#fff', '#6E2585'); }, [70, 60, 690, 380]); pict();
  const p = panel(`<p>Before I offer you anything, let's be fair. <b>Percent off.</b></p><p>Here's 20 doubloons in 10 stacks, so each stack is 10%.</p><label class="pg"><span>Slide the discount</span><input type="range" min="0" max="60" step="5" value="10" aria-label="Percent off"><b>10%</b></label>`), r = p.querySelector('input'); r.oninput = () => { pc = +r.value; p.querySelector('.pg b').textContent = pc + '%'; pict(); if (++moved === 3) goOn('Got it, test me', test); };
  const test = () => { pc = 10; pict(); type('<p>10% of 20 is 2. That\'s one stack.</p><p>So a 20 doubloon ruby with <b>35% off</b>. What do you pay?</p>', 13, 'doubloons', { 7: "That's what comes <b>off</b>. What's left to pay?", 15: 'You took off 5. 35% is three and a half stacks.', 14: "That's 30% off. Half a stack more.", 12: "That's 40% off. Half a stack less." }, '35% is three and a half stacks of 2. Take that off 20.', '3½ stacks is 7, and 20 − 7 = 13. Find 10%, then build whatever you need out of it.', () => { M('le').p = 1; G.save(); deals(); }); const w = PIR.view; if (w) w.win = () => { pc = 35; pict(); }; };
}
// ---- pirate stuff
const STUFF = [['patch', 'Eyepatch', 12, 'coin', `For ${window.DOT ? DOT.name || 'your dot' : 'Blue'}. Very serious.`], ['tri', 'Pirate hat', 20, 'coin', 'Skull included.'], ['flag', 'Your own flag', 16, 'coin', 'You design it. It flies by the bridge.'], ['pet', 'A tiny parrot', 1, 'moon', 'Follows you about. Everywhere.']], PIC = { patch: 'patch', tri: 'trihat', flag: 'pole', pet: 'pet' };
const sale = () => { const r = rnd(daySeed() * 3 + 5), l = STUFF.filter((s) => s[3] === 'coin' && !own(s[0])); if (!l.length) return null; const s = l[Math.floor(r() * l.length)], p = [25, 50, 5, 15, 10, 35].filter((x) => (s[2] * x) % 100 === 0); return p.length ? { id: s[0], pc: p[Math.floor(r() * p.length)] } : null; };
function stuff() {
  counter((c, v) => { if (own('flag')) flag(c, 640, 350, 250, K.tick()); else pic(c, 'pole', 640, 350, 220); pic(c, 'trihat', 400, 348, 84); pic(c, 'patch', 510, 340, 40); pic(c, 'pet', 520, 240 + Math.sin(K.tick() / 16) * 8, 84); }); const sl = sale(), d = D();
  const b = panel(`<div class="pstuff">${STUFF.map(([id, n, p, k, t]) => { const on = id === 'tri' ? G.S.hat === 'tri' : id === 'patch' ? !d.np : id === 'pet' ? !d.nt : 0; return `<div>${img(PIC[id], 48)}<span><b>${n}</b><small>${own(id) ? 'Yours' : t}</small></span><button class="btn sm ${own(id) ? 'alt' : ''}" data-b="${id}">${own(id) ? (id === 'flag' ? 'Change it' : on ? 'Take off' : id === 'pet' ? 'Call it' : 'Wear') : `${sl && sl.id === id ? `${sl.pc}% off ` : ''}${img(k === 'coin' ? 'dub' : k, 18, NAME[k][1])} ${sl && sl.id === id ? `<s>${p}</s>` : p}`}</button></div>`; }).join('')}</div>`, [['Back', post, 'alt']]);
  b.querySelectorAll('[data-b]').forEach((x) => { x.onclick = () => { const id = x.dataset.b, it = STUFF.find((s) => s[0] === id); if (own(id)) { if (id === 'flag') return design(); if (id === 'tri') G.S.hat = G.S.hat === 'tri' ? 'none' : 'tri'; if (id === 'patch') d.np = d.np ? 0 : 1; if (id === 'pet') d.nt = d.nt ? 0 : 1; G.save(); return stuff(); } buy(it, sl && sl.id === id ? sl.pc : 0); }; });
}
function buy([id, n, p, k], pc) {
  const pay = (c) => { if (purse(k) < c) return note(`You need ${some(c, k)} and you've got ${purse(k)}.${k === 'moon' ? ' 4 pearls make a ruby, 4 rubies make a moonstone. Look out for good deals.' : ''}`); k === 'coin' ? spend(c, 'b' + id) : use(k, c); M('ow')[id] = 1; if (id === 'tri') { if (!G.S.hats.includes('tri')) G.S.hats.push('tri'); G.S.hat = 'tri'; } G.save(); hud(1); G.sfx('build'); if (id === 'flag') return design(1); stuff(); note({ patch: 'It suits Blue. Wear it, or keep it for best.', tri: 'Very captain.', pet: 'It bit Percy, then landed on you. Friends for life.' }[id], 1); };
  if (!pc) return pay(p); const c = p * (100 - pc) / 100; type(`<p><b>${n}</b>, normally ${p}, <b>${pc}% off</b> today.</p><p>So what are you paying me?</p>`, c, 'doubloons', { [p - c]: "That's what comes off. What's left?", [p - pc]: `You took off ${pc} doubloons. It's ${pc} <b>percent</b>.`, [p]: "That's the full price. Generous, but no." }, `10% of ${p} is ${p / 10}. Build ${pc}% from that, then take it off.`, `${pc}% of ${p} is ${p - c}, so you pay ${c}.`, () => { stuff(); pay(c); });
}
const CLOTH = ['#2a2238', '#c8322f', '#6E2585', '#1f6fb2', '#2f8f5b', '#e58a1f', '#FFCB05', '#f4f1f7'], MARK = ['skull', 'swords', 'anchor', 'star', 'wave', 'turtle'];
function design(isNew) {
  const d = D(); d.fc = d.fc || 0; d.fm = d.fm || 0; counter((c) => flag(c, 400, 352, 262, K.tick()), [270, 60, 440, 340]);
  const b = panel(`<p>${isNew ? 'All yours. ' : ''}What's it going to look like?</p><div class="psw">${CLOTH.map((x, i) => `<button style="background:${x}" class="${d.fc === i ? 'on' : ''}" data-c="${i}" aria-label="Colour ${i + 1}"></button>`).join('')}</div><div class="psw em">${MARK.map((x, i) => `<button class="${d.fm === i ? 'on' : ''}" data-m="${i}" aria-label="${x}">${img('e_' + x, 40)}</button>`).join('')}</div>`, [['Fly it', () => { G.save(); G.sfx('build'); hide(); G.toast("It's up, by the bridge"); }]]);
  b.querySelectorAll('[data-c]').forEach((x) => { x.onclick = () => { d.fc = +x.dataset.c; G.save(); design(isNew); }; }); b.querySelectorAll('[data-m]').forEach((x) => { x.onclick = () => { d.fm = +x.dataset.m; G.save(); design(isNew); }; });
}
// the plain cloth from Gemini, dyed, with the picture on, waving a bit
let dyed = {}; function cloth() {
  const d = D(), k = (d.fc || 0) + '-' + (d.fm || 0), i = G.IM.pi_cloth, e = G.IM['pi_e_' + MARK[d.fm || 0]]; if (dyed[k]) return dyed[k]; if (!i || !i.naturalWidth || !e || !e.naturalWidth) return null;
  const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const x = c.getContext('2d'); x.drawImage(i, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = CLOTH[d.fc || 0]; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(i, 0, 0); x.globalCompositeOperation = 'source-over';
  const h = c.height * .56, w = h * e.naturalWidth / e.naturalHeight, t = document.createElement('canvas'); t.width = Math.ceil(w); t.height = Math.ceil(h); const y = t.getContext('2d'); y.drawImage(e, 0, 0, w, h); y.globalCompositeOperation = 'source-in'; y.fillStyle = (d.fc || 0) >= 6 ? '#2a2238' : '#fff'; y.fillRect(0, 0, w, h); x.drawImage(t, c.width * .5 - w / 2, c.height * .5 - h / 2); dyed = { [k]: c }; return c;
}
function flag(c, x, y, h, t) { pic(c, 'pole', x, y, h); const f = cloth(); if (!f) return; const w = h * .62, fh = w * f.height / f.width, n = 16; for (let i = 0; i < n; i++) { const u = i / n; c.drawImage(f, f.width * u, 0, f.width / n + 1, f.height, x + 3 + w * u, y - h * .93 + Math.sin(t / 14 - u * 5) * 7 * u, w / n + .8, fh); } }

// ===================================================================== things Blue wears, and the parrot that follows you
function hat(c, h) { if (h !== 'tri') return; const i = G.IM.pi_trihat; if (i && i.naturalWidth) { const w = 44, z = w * i.naturalHeight / i.naturalWidth; c.drawImage(i, -w / 2, 6 - z, w, z); } }
function patch(c, f, R) { if (!own('patch') || D().np) return; const i = G.IM.pi_patch; if (!i || !i.naturalWidth) return; const w = R * 1.9, z = w * i.naturalHeight / i.naturalWidth; c.save(); c.beginPath(); c.arc(0, 0, R, 0, 7); c.clip(); c.drawImage(i, (-.34 + f * .3) * R - w * .35, -.02 * R - z * .66, w, z); c.restore(); }
let pet = null;
function petEnt(E, c, t) { if (!own('pet') || D().nt) return; const P = G.P; if (!pet || Math.hypot(pet.x - P.x, pet.y - P.y) > 420) pet = { x: P.x - 60, y: P.y, d: 1 }; const s = P.dir < 0 ? 1 : -1, tx = P.x + s * 58, ty = P.y - 4; pet.vx = (tx - pet.x) * .06; pet.x += pet.vx; pet.y += (ty - pet.y) * .06; pet.d = Math.abs(pet.vx) > .5 ? Math.sign(pet.vx) : (P.x > pet.x ? 1 : -1); E.push({ y: pet.y + 1, d: () => pic(c, 'pet', pet.x, pet.y - 62 + Math.sin(t / 15) * 6, 38, { flip: pet.d < 0, sy: 1 + Math.sin(t / 4) * .06 }) }); }
const hats = (H) => (G.S.hats.includes('tri') ? H.concat([['tri', 'Pirate hat', 0]]) : H);

// ===================================================================== start
G.CH.percy = { n: 'Percy Cent', s: 'pi_percy', h: 128 }; G.TALK.percy = () => post(); isle.npcs.push({ id: 'percy', x: 652, y: 772 });
const sp = (id) => isle.spots.find((s) => s.id === id); sp('pst').go = post; sp('pch').go = lockbox; Object.defineProperty(sp('pch'), 'name', { get: () => (D().ch ? 'Empty chest' : D().mu ? 'Try the key' : 'Locked chest') });
isle.spots.push(dig, { id: 'pbot', x: 1180, y: 884, get name() { return M('mp').f1 && M('mp')['w' + day()] ? 'Empty bottle' : 'Open the bottle'; }, go: bottle });
if (D().ch) { const p = K.PROPS.find((x) => x[0] === 'chest'); if (p) p[0] = 'chesto'; }
Object.defineProperties(PIR, Object.getOwnPropertyDescriptors({ under, ents, surd: surdOpts, site, hat, patch, pet: petEnt, hats, openMap, theMap, clue, wrong, post, makeDeal, rate, M, pieces, have, give, earn, get X() { return X; }, set X(v) { X = v; }, dig, get act() { return act; }, setOff, clear, LM, INK, flag, stuff, deals, swap, design, bottle, lockbox, dist, brg, ready }));
mapPill();
}
})();
