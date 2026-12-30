/* mPower arcade (23 Dec 2026): Mr Jingle's room, the machines, and the jobs that open them.
   Times tables is open from the start. Everything else is understaffed until Salman does something about it.
   To add a machine: one entry in M, one in GAMES, one line of furniture in ROOMS.arcade (index.html), and a job in JOBS. */
(() => {
const G = window.__G, S = G.S, $ = (s) => document.querySelector(s);
const pick = (a) => a[Math.floor(Math.random() * a.length)], ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const shuf = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((q) => q[1]);
const A = S.arc = Object.assign({ w: 0, st: 0, open: {}, best: {}, n: {}, day: '', go: {} }, S.arc || {});
A.open.blitz = 1;
const save = () => G.save();

// ===== machines =====
const M = {
  blitz: { n: 'Times-Table Blitz', c: '#FFCB05', d: '#D9A900', t: '#EFBB00', sub: 'Maths', his: null },
  inv: { n: 'Number Invaders', c: '#4A66C9', d: '#364E9F', t: '#6F88DE', sub: 'Maths', his: 14 },
  snake: { n: 'Phrase Snake', c: '#5FAE45', d: '#468A31', t: '#83C96A', sub: window.Y7 ? 'Spanish' : 'French', his: 4 },
  claw: { n: window.Y7 ? 'Atom Claw' : 'Ion Claw', c: '#E8637A', d: '#BE4860', t: '#F28C9E', sub: 'Chemistry', his: 6 },
  whack: { n: 'Whack-It', c: '#F28A3C', d: '#C76B25', t: '#F8AC6F', sub: 'A bit of everything', his: 24 },
  pin: { n: 'Angle Pinball', c: '#4A7BD0', d: '#345CA3', t: '#7FA6EA', sub: 'Maths', his: 8 },
  sing: { n: 'Quote Karaoke', c: '#A04A9A', d: '#7C3478', t: '#C57BC0', sub: 'English', his: 12 },
  two: { n: 'Two-player table', c: '#38A89D', d: '#27827A', t: '#6CCBC2', sub: 'Bring a friend', his: null },
};
const isOpen = (id) => !!A.open[id];

// ===== drawing the machines in the room (same angle as the walls) =====
const U = [.96, .282], V = [-.72, .62];
const quad = (c, p, f) => { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); c.fillStyle = f; c.fill(); };
function box(c, x, y, w, d, h, front, side, top, up = 0) {
  const a = [x - U[0] * w / 2, y - U[1] * w / 2 - up], b = [x + U[0] * w / 2, y + U[1] * w / 2 - up], k = (p, q) => [p[0] - V[0] * q, p[1] - V[1] * q];
  const hi = (p) => [p[0], p[1] - h];
  c.lineJoin = 'round'; c.lineWidth = 7;
  const soft = (p, f) => { quad(c, p, f); c.strokeStyle = f; c.stroke(); };
  soft([b, k(b, d), hi(k(b, d)), hi(b)], side); soft([hi(a), hi(b), hi(k(b, d)), hi(k(a, d))], top); soft([a, b, hi(b), hi(a)], front);
}
// draw flat things on the front face: x from -w/2 to w/2, y up is negative
function onFront(c, x, y, f) { c.save(); c.transform(U[0], U[1], 0, 1, x, y); f(c); c.restore(); }
const rr = (c, x, y, w, h, r, f) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = f; c.fill(); };
const txt = (c, t, x, y, s, f = '#fff', w = 700, al = 'center') => { c.font = `${w} ${s}px Flex,Segoe UI`; c.textAlign = al; c.fillStyle = f; c.fillText(t, x, y); };
const SIZE = { blitz: [84, 46, 152], inv: [84, 46, 152], snake: [84, 46, 152], claw: [96, 62, 176], whack: [112, 74, 62], pin: [70, 104, 66], sing: [90, 46, 140], two: [128, 78, 58] };
function shadow(c, x, y, w, d) { c.fillStyle = 'rgba(20,8,40,.28)'; const a = [x - U[0] * w / 2 - 6, y - U[1] * w / 2 + 5], b = [x + U[0] * w / 2 + 8, y + U[1] * w / 2 + 6]; quad(c, [a, b, [b[0] - V[0] * d + 8, b[1] - V[1] * d], [a[0] - V[0] * d, a[1] - V[1] * d]], 'rgba(20,8,40,.28)'); }
function screenArt(c, id, t) { // 58 wide, 44 tall, centred on 0,0
  c.save(); c.beginPath(); c.roundRect(-29, -22, 58, 44, 7); c.fillStyle = '#1d1633'; c.fill(); c.clip();
  if (id === 'blitz') { const q = [['7×8', '56'], ['6×9', '54'], ['12×4', '48'], ['8×8', '64']][Math.floor(t / 90) % 4]; txt(c, t % 90 < 55 ? q[0] : q[1], 0, 7, 21, t % 90 < 55 ? '#fff' : '#FFCB05'); }
  if (id === 'inv') { for (let i = 0; i < 4; i++) rr(c, -24 + i * 12 + Math.sin(t / 25) * 4, -15, 9, 8, 3, ['#8FD16A', '#FFCB05', '#F28C9E', '#7cc8f2'][i]); rr(c, -5 + Math.sin(t / 40) * 14, 12, 10, 6, 2, '#fff'); rr(c, -1 + Math.sin(t / 40) * 14, 8 - (t % 40) * .6, 2, 5, 1, '#FFCB05'); }
  if (id === 'snake') { for (let i = 0; i < 6; i++) { const a = t / 22 - i * .35; rr(c, Math.cos(a) * 17 - 4, Math.sin(a) * 11 - 4, 8, 8, 3, i ? '#8FD16A' : '#FFCB05'); } }
  if (window.ARC4) ARC4.screen(c, id, t);
  c.restore();
}
const cloth = (id) => ({ pin: '#CFC2DD', sing: '#C6B8D6', two: '#D5C9E1' }[id] || '#CDBFDB');
function draw(c, f, t) {
  const id = f.arc, m = M[id], [w, d, h] = SIZE[id], x = f.x, y = f.y;
  shadow(c, x, y, w, d);
  if (!isOpen(id)) { // a dust sheet and a sign
    const k = cloth(id); box(c, x, y - 3, w, d, h, k, '#A897BC', '#E4DAEC');
    onFront(c, x, y - 3, () => {
      c.fillStyle = 'rgba(110,80,140,.16)'; for (const q of [-.3, .02, .33]) { c.beginPath(); c.moveTo(w * q, -h + 6); c.quadraticCurveTo(w * q + 7, -h / 2, w * q - 3, 0); c.lineTo(w * q + 8, 0); c.quadraticCurveTo(w * q + 14, -h / 2, w * q, -h + 6); c.fill(); }
      c.save(); c.translate(0, -h * .56); c.rotate(-.05); const s = Math.min(1, w / 94); c.scale(s, s); rr(c, -44, -17, 88, 34, 9, '#FFCB05'); txt(c, m.sheet || 'UNDERSTAFFED', 0, -2, 10.5, '#2a2238'); txt(c, m.n, 0, 10.5, 9, '#571a6b', 600); c.restore();
    });
    return;
  }
  if (id === 'whack') {
    box(c, x, y, w, d, h, m.c, m.d, m.t);
    onFront(c, x, y, () => { rr(c, -46, -h + 12, 92, 26, 9, '#fff'); txt(c, 'WHACK-IT', 0, -h + 31, 17, '#C76B25'); });
    for (let i = 0; i < 6; i++) { const u = (i % 3 - 1) * 33, v = (i < 3 ? .28 : .72) * d, hx = x + U[0] * u - V[0] * v, hy = y - h + U[1] * u - V[1] * v; c.fillStyle = '#8a4517'; c.beginPath(); c.ellipse(hx, hy, 14, 7.500, .28, 0, 7); c.fill(); const up = Math.max(0, Math.sin(t / 26 + i * 2.1)) * 17; if (up > 3) { c.save(); c.beginPath(); c.rect(hx - 16, hy - 44, 32, 46); c.clip(); rr(c, hx - 9.500, hy - up + 2, 19, 26, 9, '#8d6a56'); c.fillStyle = '#2a2238'; c.beginPath(); c.arc(hx - 3.500, hy - up + 11, 1.6, 0, 7); c.arc(hx + 3.500, hy - up + 11, 1.6, 0, 7); c.fill(); c.restore(); } }
    return crown(c, id, x + 20, y - h - 40, t);
  }
  if (id === 'claw') {
    box(c, x, y, w, d, 66, m.c, m.d, '#f8d3da'); box(c, x, y, w, d, 82, 'rgba(207,233,247,.42)', 'rgba(160,205,232,.5)', 'rgba(207,233,247,.4)', 70);
    const cx = Math.sin(t / 60) * 24; onFront(c, x + 9, y - 74, () => { const P = [['#FFCB05', -28, -8], ['#8FD16A', -10, -8], ['#7cc8f2', 9, -8], ['#c79be0', 27, -8], ['#7cc8f2', -19, -23], ['#FFCB05', 1, -23], ['#8FD16A', 19, -22]]; for (const [k, a, b] of P) { c.fillStyle = k; c.beginPath(); c.arc(a, b, 9, 0, 7); c.fill(); } rr(c, cx - 1.5, -80, 3, 26, 1, '#6b6480'); rr(c, cx - 7, -56, 14, 7, 3, '#6b6480'); c.strokeStyle = '#6b6480'; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx - 5, -50); c.quadraticCurveTo(cx - 12, -44, cx - 5, -37); c.moveTo(cx + 5, -50); c.quadraticCurveTo(cx + 12, -44, cx + 5, -37); c.stroke(); });
    box(c, x, y, w, d, 22, m.c, m.d, m.t, 156);
    onFront(c, x, y, () => { txt(c, 'ION CLAW', 0, -161, 16); rr(c, -36, -52, 32, 32, 8, '#8d2f45'); rr(c, 12, -50, 7, 16, 3, '#2a2238'); c.fillStyle = '#FFCB05'; c.beginPath(); c.arc(15.500, -52, 7, 0, 7); c.fill(); c.beginPath(); c.arc(34, -40, 5.500, 0, 7); c.fillStyle = '#fff'; c.fill(); });
    return crown(c, id, x + 24, y - h - 32, t);
  }
  if (id === 'pin' || id === 'two') {
    const tp = (u, v) => [x + U[0] * u - V[0] * v, y - h + U[1] * u - V[1] * v], face = (u0, u1, v0, v1, f) => { const p = [tp(u0, v0), tp(u1, v0), tp(u1, v1), tp(u0, v1)]; quad(c, p, f); c.strokeStyle = f; c.lineWidth = 6; c.lineJoin = 'round'; c.stroke(); }, dot = (u, v, r, f, up = 0) => { const p = tp(u, v); c.fillStyle = f; c.beginPath(); c.ellipse(p[0], p[1] - up, r, r * (up ? 1 : .62), 0, 0, 7); c.fill(); };
    box(c, x, y, w, d, h, m.c, m.d, m.t); face(-w / 2 + 9, w / 2 - 9, 10, d - 10, id === 'pin' ? '#2f4f8f' : '#1f5f59');
    if (id === 'pin') { onFront(c, x, y, () => { rr(c, -28, -h + 14, 56, 22, 8, '#fff'); txt(c, 'ANGLES', 0, -h + 30, 13, m.d); }); dot(-10, d * .42, 8, '#E8637A'); dot(12, d * .56, 8, '#8FD16A'); dot(-6, d * .74, 8, '#FFCB05'); const k = t / 34; dot(Math.sin(k) * 19, d * (.5 + Math.cos(k * 1.7) * .3), 4.500, '#fff');
      const a = tp(-w / 2, d - 2), b = tp(w / 2, d - 2), up = 52; quad(c, [a, b, [b[0], b[1] - up], [a[0], a[1] - up]], '#FFCB05'); c.strokeStyle = '#FFCB05'; c.lineWidth = 7; c.stroke(); c.save(); c.transform(U[0], U[1], 0, 1, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - up / 2); txt(c, 'PINBALL', 0, 5, 14, '#345CA3'); c.restore(); return crown(c, id, x + 34, y - h - 108, t); }
    onFront(c, x, y, () => { rr(c, -44, -h + 13, 88, 24, 9, '#fff'); txt(c, '1 v 1', 0, -h + 31, 16, m.d); }); const rp = Math.sin(t / 40) * 14; for (let i = -4; i <= 4; i++) dot(i * 11, d / 2, 4, i < 0 ? '#7cc8f2' : i ? '#F2A6B8' : '#fff'); dot(rp, d / 2, 7, '#FFCB05', 3); for (const [u, f] of [[-44, '#7cc8f2'], [44, '#F2A6B8']]) { dot(u, d * .3, 6, '#123f3b'); dot(u, d * .3, 7, f, 14); } return;
  }
  if (id === 'sing') {
    box(c, x, y, w, d, h, m.c, m.d, m.t); onFront(c, x, y, () => { rr(c, -40, -h + 6, 80, 22, 8, '#fff'); txt(c, 'KARAOKE', 0, -h + 22, 14, m.d); rr(c, -36, -h + 35, 72, 42, 8, '#1d1633'); const L = [[30, 20], [22, 32]], k = Math.floor(t / 22) % 5; L.forEach((r, i) => { let a = -29; r.forEach((v, j) => { rr(c, a, -h + 45 + i * 14, v, 6, 3, i * 2 + j < k ? '#FFCB05' : '#6b5b8f'); a += v + 5; }); }); for (const s of [-1, 1]) { c.fillStyle = m.d; c.beginPath(); c.arc(s * 21, -30, 15, 0, 7); c.fill(); c.fillStyle = m.t; c.beginPath(); c.arc(s * 21, -30, 6 + Math.sin(t / 8) * 1.2, 0, 7); c.fill(); } }); return crown(c, id, x + 22, y - h - 36, t);
  }
  box(c, x, y, w, d, h, m.c, m.d, m.t);
  onFront(c, x, y, () => {
    rr(c, -37, -h + 5, 74, 24, 8, '#fff'); const nm = { blitz: 'BLITZ', inv: 'INVADERS', snake: 'SNAKE' }[id] || m.tag || ''; txt(c, nm, 0, -h + 22.500, 14, m.d);
    c.save(); c.translate(0, -h + 58); c.scale(1.18, 1.05); screenArt(c, id, t); c.restore();
    rr(c, -40, -h + 88, 80, 17, 7, m.d); rr(c, -26, -h + 79, 5, 15, 2, '#2a2238'); c.fillStyle = '#fff'; c.beginPath(); c.arc(-23.500, -h + 78, 6, 0, 7); c.fill(); for (let i = 0; i < 3; i++) { c.fillStyle = ['#E8637A', '#fff', '#7cc8f2'][i]; c.beginPath(); c.arc(6 + i * 13, -h + 96, 4.500, 0, 7); c.fill(); }
    rr(c, -15, -34, 30, 22, 6, m.d); rr(c, -1.5, -30, 3, 11, 1.5, '#2a2238');
  });
  crown(c, id, x + 20, y - h - 32, t);
}
// one rule for the crown you see and the crowns Ken counts
const beaten = (id) => (id === 'blitz' ? A.w >= 3 : A.best[id] > M[id].his);
function crown(c, id, x, y, t) { if (!beaten(id)) return; y += Math.sin(t / 30) * 2; c.fillStyle = '#FFCB05'; c.beginPath(); c.moveTo(x - 14, y + 8); c.lineTo(x - 16, y - 9); c.lineTo(x - 7, y - 2); c.lineTo(x, y - 13); c.lineTo(x + 7, y - 2); c.lineTo(x + 16, y - 9); c.lineTo(x + 14, y + 8); c.closePath(); c.fill(); }
// the lit sign and bulbs on the back wall
function wall(c, on, m1, t) {
  const p = on(.83); c.save(); c.transform(1, m1, 0, 1, p[0], p[1] - 176); rr(c, -112, -21, 224, 38, 14, '#FFCB05'); txt(c, "MR JINGLE'S ARCADE", 0, 6, 20, '#571a6b'); c.restore();
  for (let i = 0; i < 15; i++) { const q = on(.03 + i * .067); c.fillStyle = (i + Math.floor(t / 24)) % 3 ? '#8b6bb0' : '#FFE27A'; c.beginPath(); c.arc(q[0], q[1] - 14, 4, 0, 7); c.fill(); }
}

// ===== jobs: what opens each machine =====
const fishN = () => Object.values(S.fish || {}).reduce((a, b) => a + b, 0), bakeN = () => (S.bakes || []).length;
const NEXT = { 1: 'inv', 2: 'snake', 3: 'claw', 4: 'whack', 5: 'pin', 6: 'sing', 7: 'two' }, J = A.j = A.j || {};
const FUND = 60, RISE = 30;
const has = () => ({ mag: fishN() - (J.f0 || 0) >= 2, hook: !!J.hook, ball: !!J.ball });
function job() { const b = window.ARC4 && ARC4.job(); return b || job0(); }
function job0() { // what to do now: [title, detail, button, where]
  if (!S.plots.arcadeDone) return null;
  if (A.st === 0) return A.w ? [`Beat Mr Jingle: ${A.w} of 3`, 'Win the Times-Table Blitz race three times.', 'Go to the arcade', () => inRoom('arcade')] : null;
  if (A.st > 7) return null;
  const nw = NEXT[A.st - 1]; if (!J.on && (!nw || A.n[nw])) return ['Talk to Mr Jingle', nw ? "He's got another problem. He's always got another problem." : 'You beat him three times and now he wants to ask you something.', 'Go to the arcade', () => inRoom('arcade')];
  if (!J.on) return ['Try the new machine', `Have a go on ${M[NEXT[A.st - 1]].n}, then talk to Mr Jingle.`, 'Go to the arcade', () => inRoom('arcade')];
  if (A.st === 1) {
    if (!J.rosa) return ['Find someone for the arcade', `Number Invaders needs someone to run it. Walk around and ask people if they want the job. Asked so far: ${Object.keys(J.ask || {}).length}.`, null];
    if (J.rosa === 1) return ['Find Rosa', 'She finished building the arcade and has been bored ever since. Last seen by the airship.', 'Take me to the airship', () => air()];
    if (J.rosa === 2) return ['Get Rosa a coffee', "She'll take the job, but not before a coffee. Madame Coco only serves people who ask properly.", 'Go to Café Coco', () => inRoom('cafe')];
    return ['Bring Rosa her coffee', "It's getting cold. She's by the airship.", 'Take me to the airship', () => air()];
  }
  if (A.st === 2) return ['Pay for the rewiring', `Something chewed the cable on Phrase Snake. Mr Jingle needs ${FUND} gems, and he's got ${J.paid || 0}. You have ${S.gems}.`, 'Go to the arcade', () => inRoom('arcade')];
  if (A.st === 3) { const h = has(), t = (k, s) => `<li class="${h[k] ? 'done' : ''}">${s}</li>`; return ['Find the claw parts', `<ul class="arl">${t('mag', '<b>A magnet.</b> It got dropped in the lake. Catch 2 fish and it should turn up.')}${t('hook', "<b>A steel hook.</b> Bram has one. He won't hand it to someone who doesn't know their wood.")}${t('ball', '<b>A box of ' + (window.Y7 ? 'atom' : 'ion') + ' balls.</b> Finish a round at any Scienceland site and they\'ll give you some.')}</ul>`, h.mag && h.hook && h.ball ? 'Take them to Mr Jingle' : !h.mag ? 'Go fishing' : !h.hook ? 'Go to Bram' : 'Fly to Scienceland', () => (h.mag && h.hook && h.ball ? inRoom('arcade') : !h.mag ? lake() : !h.hook ? inRoom('wood') : G.flyTo('sci'))]; }
  if (A.st === 5) { const t = (k, s) => `<li class="${k ? 'done' : ''}">${s}</li>`; return ['Fix Angle Pinball', `<ul class="arl">${t(J.pball, '<b>The ball.</b> It rolled out of the door. Somebody saw a shiny thing roll past the lake, heading south.')}${t(J.lev, '<b>A spirit level.</b> The table leans. Archie ' + (window.Y7 ? 'on the pirate island' : 'in Mathland') + ' has one, but he only lends it to people who know their angles.')}</ul>`, J.pball && J.lev ? 'Take them to Mr Jingle' : J.lev ? 'Go to the lake' : (window.Y7 ? 'Go to Mathland' : 'Fly to Mathland'), () => (J.pball && J.lev ? inRoom('arcade') : J.lev ? lake() : G.flyTo('math'))]; }
  if (A.st === 6) { const n = heard(); return ['Hold the auditions', `Three new people want to sing at the arcade. Listen to all of them, then tell Mr Jingle who got their quote <b>exactly</b> right. Heard so far: ${n} of 3.`, ...(G.scene.id !== 'arcade' ? ['Go to the arcade', () => inRoom('arcade')] : n < 3 ? ['Call the next singer over', () => audition(Object.keys(AUD).find((k) => !(J.aud || {})[k]))] : ['Tell Mr Jingle who got it right', () => jingle({ id: 'jingle' })])]; }
  if (A.st === 7) return ['Get past the inspector', `Ken won't sign off the two-player table until someone has beaten Mr Jingle on <b>2 machines</b>. You've done <b>${Math.min(2, crowns())} of 2</b>. A machine you've beaten has a crown on it.`, crowns() >= 2 ? 'Go and tell Ken' : 'Go to the arcade', () => inRoom('arcade')];
  const baked = bakeN() > (J.b0 || 0); return ['Settle the mole strike', `The moles in Whack-It have gone on strike. They want ${RISE} gems and something freshly baked.<ul class="arl"><li class="${baked ? 'done' : ''}">Bake something in the Ratio Kitchen</li><li class="${S.gems >= RISE ? 'done' : ''}">Have ${RISE} gems (you have ${S.gems})</li><li>Then go and talk to them at the machine</li></ul>`, baked ? 'Go to the arcade' : 'Go to the Ratio Kitchen', () => inRoom(baked ? 'arcade' : 'kitchen')];
}
const crowns = () => ['blitz', 'inv', 'snake', 'claw', 'whack', 'pin', 'sing'].filter(beaten).length;
// straight through the front door (goHere('cafe') would open Pip's bakery game instead)
const inRoom = (id) => { const d = G.ISL.doors.find((q) => q.id === id); G.go(G.ISL, d.x, d.y + 14); G.enter(id); };
const air = () => G.go(G.ISL, 2050, 800), lake = () => G.go(G.ISL, 1385, 1010);
function jobPanel() { const j = job(); if (!j) return; const o = G.over(`<h2>${j[0]}</h2><div>${j[1][0] === '<' ? j[1] : `<p>${j[1]}</p>`}</div><p>${j[2] ? `<button class="btn" id="arg">${j[2]}</button> ` : ''}<button class="btn alt" id="x">Close</button></p>`); o.querySelector('#x').onclick = G.close; if (j[2]) o.querySelector('#arg').onclick = () => { G.close(); j[3](); }; }
const pill = document.createElement('button'); pill.id = 'arjob'; document.body.append(pill); pill.onclick = () => { if (G.mode === 'walk') jobPanel(); pill.blur(); };
const say = G.say, close = G.close;
function opened(id, line, who = 'jingle') { A.open[id] = 1; A.st++; J.on = 0; save(); sync(); G.sfx('build'); if (G.scene.id === 'arcade') { const f = G.ROOMS.arcade.furn.find((q) => q.arc === id); G.confetti(f.x, f.y - 120); } G.toast(M[id].n + ' is open!'); say(who, null, line, [{ t: 'Let me try it', f: () => intro(id) }, { t: 'In a bit', f: close }]); }
const NO = {
  laurent: "Moi ? Non, merci. I would shout at the customers in French. Though, tiens, Drift sees everyone who comes and goes. Ask at the airship.",
  mo: "Tempting, but then who sells the hats? The hats need me. Try Drift, he knows who's looking for work.",
  bram: "Hmph. Flashing lights. No. I've got a chair to glue. Drift was moaning about someone hanging round his dock, though.",
  coco: "And leave my café with Pierre? He would name a sandwich after himself. Ask Drift, he hears everything.",
  pierre: "I am an artist of the sandwich, not the joystick. Désolé.",
  pip: "Oh darling, I'd get batter in the buttons! Ask Drift, he's always got gossip.",
  fizz: "I tried it once. The noise frightened my limpets.",
  wil: "At my age? I'd nod off by the second level. Lovely offer, though.",
  bo: "Can't, mate. This site won't build itself. You know who's free, though? Ask Drift.",
  ken: "I'd need to measure every machine first. It would take until March.",
};
// first say on every chat, before the person's usual lines
function talk(n) {
  const id = n.id, usual = () => G.TALK[id](n);
  if (window.SCILAND && G.scene === SCILAND.isle.scene) return false; // on Scienceland everyone's busy with the Fizzival, so the arcade story waits
  if (id === 'jingle') return jingle(n), true;
  if (G.scene.id === 'arcade' && id === 'ken') return inspector(), true;
  if (G.scene.id === 'arcade' && AUD[id]) return audition(id), true;
  if (id === 'archie' && A.st === 5 && J.on && !J.lev) { say('archie', null, 'A spirit level? For a pinball table? I do have one. But if you mix up your angles you will only make it lean the other way.', [{ t: 'Test me', f: () => level(0) }, { t: 'I came for something else', f: usual }]); return true; }
  if (id === 'rosa' && !n.build) return rosa(n), true;
  if (A.st === 1 && J.on && !J.rosa && (NO[id] || id === 'drift')) {
    if ((J.ask || {})[id]) return false;
    say(id, null, id === 'drift' ? "Ahoy! You've got the look of someone who wants something." : 'Hello again! What can I do for you?', [{ t: 'Do you want a job at the arcade?', f: () => {
      (J.ask = J.ask || {})[id] = 1;
      if (id === 'drift') { J.rosa = 1; save(); sync(); return say(id, null, "Me? Nah, mate, I'm allergic to indoors. But Rosa's been sitting on my dock all week. Built your arcade, ran out of things to build, now she's just kicking crates. Please take her.", [{ t: 'On it', f: close }]); }
      save(); say(id, null, NO[id], [{ t: 'Fair enough', f: close }]);
    } }, { t: 'Just saying hi', f: usual }]); return true;
  }
  if (A.st === 1 && J.rosa === 2 && id === 'coco') { coffee(); return true; }
  if (A.st === 3 && J.on && !J.hook && id === 'bram') { say('bram', null, "A steel hook? I've got one. But I don't hand tools to people who can't tell oak from chipboard.", [{ t: 'Try me', f: () => hook(0) }, { t: 'I came for something else', f: usual }]); return true; }
  return false;
}
function coffee(why) {
  const O = shuf([['Je voudrais un café à emporter, s\'il vous plaît.', 1], ['Je veux un café à apporter, s\'il vous plaît.', "Close! <b>Apporter</b> is to bring. Takeaway is <b>à emporter</b>. And <b>je voudrais</b> is politer than <b>je veux</b>."], ['Je voudrais une café à emporter, s\'il vous plaît.', 'Nearly! <b>Café</b> is masculine, so it\'s <b>un</b> café.']]);
  say('coco', null, (why ? why.replace(/<\/?b>/g, '') + '\n\n' : 'Bonjour ! ') + 'You want a coffee to take away? Ask me properly, in French.', O.map((o) => ({ t: o[0], f: () => { if (o[1] !== 1) { G.sfx('bad'); return coffee(o[1]); } G.sfx('ok'); J.rosa = 3; save(); if (G.frSay) G.frSay(o[0]); say('coco', null, 'Parfait ! Voilà, one coffee, very hot. For Rosa? Then I made it strong.', [{ t: 'Merci !', f: close }]); } })));
}
const WOOD = [
  ['Someone wants a garden bench. Which one, and why?', ['Oak. It\'s a dense hardwood and lasts outside', 1], ['Balsa. It\'s a hardwood, so it lasts outside', "Balsa is a hardwood, fair play, but it's soft and weak. The name is about the tree, not how hard it is."], ['Chipboard. It\'s cheap and won\'t warp', "Chipboard drinks water and falls apart. Fine for an indoor shelf, hopeless in rain."]],
  ['Before you put a screw near the end of a plank, what do you do?', ['Drill a pilot hole so the wood doesn\'t split', 1], ['Sand it so the screw slides in easier', "Sanding only does the surface. The screw still wedges the fibres apart, and it splits."], ['Use a longer screw so it grips more', "A longer screw forces more wood apart. It'd split sooner."]],
  ['Best joint for the front of a drawer that gets pulled all day?', ['Dovetail. The shape locks against the pull', 1], ['Butt joint. There\'s more room for glue', "A butt joint has the least to hold it. One good tug and it's off."], ['Halving joint. It\'s the quickest to cut', "Quick, yes, but nothing in it stops the front being pulled away."]],
];
function hook(i, why) {
  if (i >= WOOD.length) { J.hook = 1; save(); G.sfx('build'); return say('bram', null, "Hmph. You'll do. Here, one steel hook. Don't lick it.", [{ t: 'Thanks, Bram', f: close }]); }
  const [q, ...o] = WOOD[i]; say('bram', null, (why ? why + '\n\n' : '') + q, shuf(o).map((a) => ({ t: a[0], f: () => { if (a[1] === 1) { G.sfx('ok'); hook(i + 1, i < 2 ? 'Right.' : ''); } else { G.sfx('bad'); hook(i, a[1]); } } })));
}
const LEVEL = window.Y7 ? Y7.LEVEL : [
  ['The table meets the wall on a straight line. One side is 112°. What is the other side?', ['68°, because a straight line is 180°', 1], ['248°, because all the way round is 360°', '360° is a full turn. A straight line is only half of that.'], ['22°, because 112° is 22° past a right angle', "That's how far past 90° it is. We want what's left of the 180°."]],
  ['Two table legs are parallel and a bar crosses both. One angle inside is 75°. What is the other one inside, on the same side of the bar?', ['105°, they are co-interior', 1], ['75°, they are alternate', 'Alternate angles are on opposite sides of the bar. These are on the same side.'], ['15°, they make a right angle', 'Nothing here makes 90°. Co-interior angles add to 180°.']],
  ['The table top is a regular hexagon. How big is each inside corner?', ['120°, because 180 − 60', 1], ['60°, because 360 ÷ 6', "60° is the outside angle. The inside one is what's left of 180°."], ['108°, because 540 ÷ 5', "That's a pentagon. A hexagon has six corners."]],
];
function level(i, why) {
  if (i >= LEVEL.length) { J.lev = 1; save(); sync(); G.sfx('build'); return say('archie', null, 'Perfect. To the degree. Take the spirit level. And tell Mr Jingle to stop leaning on things.', [{ t: 'Thanks, Archie', f: close }]); }
  const [q, ...o] = LEVEL[i]; say('archie', null, (why ? why + '\n\n' : '') + q, shuf(o).map((a) => ({ t: a[0], f: () => { if (a[1] === 1) { G.sfx('ok'); level(i + 1, i < 2 ? 'Correct.' : ''); } else { G.sfx('bad'); level(i, a[1]); } } })));
}
const AUD = window.Y7 ? Y7.AUD : {
  otis: ["Good evening, arcade! I sang on ferries for thirty years. This one's from Of Mice and Men.\n\n\u201cGuys like us, that work on ranches, are the luckiest guys in the world.\u201d\n\nThank you, thank you. I'm here all week.", "George says <b>loneliest</b>, not luckiest. Otis changed the whole point of the book."],
  bea: ["Hi. Sorry. I've got cards. Um. The Tyger, by William Blake.\n\n\u201cWhat immortal hand or eye could frame thy fearful sympathy?\u201d\n\nWas that alright? You can say no.", "It's fearful <b>symmetry</b>. Blake means the tiger's perfect stripes. Bea just feels sorry for it."],
  zuri: ["Is this on? Okay. War Photographer, by Duffy.\n\n\u201cSpools of suffering set out in ordered rows.\u201d\n\nThat's it. That's the line. I don't do encores."],
};
// the three singers are new in town (26 Dec 2026). Whoever gets a job at the arcade wears the staff vest there: Rosa and Zuri
const FOLK = { otis: ['Otis', 124], bea: ['Bea', 112], zuri: ['Zuri', 122] };
[...Object.keys(FOLK), 'zuri_v', 'rosa_v'].forEach((k) => { const i = new Image(); i.src = `img/${k}.webp`; G.IM[k] = i; });
for (const k in FOLK) G.CH[k] = { n: FOLK[k][0], s: k, h: FOLK[k][1] };
const vest = (id) => G.scene.id === 'arcade' && (id === 'rosa' ? !!J.hired : id === 'zuri' && isOpen('sing'));
for (const [k, n] of [['rosa', 'Rosa'], ['zuri', 'Zuri']]) { const c = G.CH[k], s = c.s, long = c.n; Object.defineProperty(c, 's', { get: () => (vest(k) ? k + '_v' : s), configurable: true }); Object.defineProperty(c, 'n', { get: () => (vest(k) ? n : long), configurable: true }); }
if (window.FX) { FX.as = (id) => (vest(id) ? id + '_v' : id); FX.add('rosa_v', 'zuri_v'); }
for (const k in FOLK) G.TALK[k] = () => audition(k);
Object.assign(G.AMB, { otis: ['La la laaa!', 'I once sang to a whole ferry.', 'Is there a piano?'], bea: ['Don\'t look at my cards.', 'Breathe in. Breathe out.', 'Is everyone watching?'], zuri: ['One two. One two.', 'Words matter.', 'Pick a song.'] });
const heard = () => Object.keys(AUD).filter((k) => (J.aud || {})[k]).length;
const OLD = { drift: 'otis', pip: 'bea', pierre: 'zuri' }; // the singers before today. Anyone already heard still counts
function audition(id) {
  if (A.st !== 6 || !J.on) { const first = id === 'zuri' && !J.zu && (A.n.sing || 0) > 0; if (id === 'zuri' && !J.zu) { J.zu = 1; save(); } return say(id, null, first ? "I'm Zuri. I run the karaoke now. Pierre went back to his café, he missed the soup.\n\nSame songs. Better vest." : id === 'zuri' ? pick(['People sing the word they expect. I sing the word the writer chose.', 'If the missing word has you stuck, think about what the writer wants you to feel.', 'Someone asked me to sing it louder. It\'s a sad poem. No.']) : 'Hello! Just visiting.', id === 'zuri' && isOpen('sing') ? [{ t: 'Play Quote Karaoke', f: () => intro('sing') }, { t: 'See you, Zuri', f: close }] : [{ t: 'Bye', f: close }]); }
  say(id, null, AUD[id][0], [{ t: 'Thank you. Next!', f: () => { (J.aud = J.aud || {})[id] = 1; save(); sync(); close(); if (heard() === 3) G.toast('Tell Mr Jingle who got it right'); } }]);
}
function judge(why) {
  const o = (id, t) => ({ t, f: () => { if (id !== 'zuri') { G.sfx('bad'); return judge(AUD[id][1].replace(/<\/?b>/g, '')); } G.sfx('ok'); opened('sing', "Zuri! Word for word! She starts now, and she gets a vest. Everyone who works here gets a vest. The song stops at a missing word, you fill it in, then you say what the line is really about."); } });
  say('jingle', null, (why ? why + '\n\n' : '') + 'So? Who got every single word right?', [o('otis', 'Otis, with ' + (window.Y7 ? 'true love' : 'Of Mice and Men')), o('bea', 'Bea, with ' + (window.Y7 ? 'the foolish animals' : 'The Tyger')), o('zuri', 'Zuri, with ' + (window.Y7 ? 'love and the mind' : 'War Photographer')), { t: 'Let me hear them again', f: close }]);
}
function inspector() {
  const n = crowns(); if (n < 2) return say('ken', null, `Regulation 12, part B. A two-player table needs a trained player on site. That means someone with a crown on two machines. I count ${n}. I counted twice.`, [{ t: "I'll go and win some", f: close }]);
  say('ken', null, `${n} crowns. I've checked them, I've measured them, and I've written it down. Regulation 12 is satisfied. Approved.`, [{ t: 'Finally!', f: () => opened('two', "It's OPEN! Two people, one table, pull the rope to your side. Nobody with you? I'll play. I'm very good. I practise on my own.") }]);
}
function rosa() {
  if (G.scene.id === 'arcade') return say('rosa', null, pick(["Loudest machine in the room, and I run it. Dream job.", "Here's a trick: ×9 is ×10, take one lot away. 9 × 7 is 70 minus 7.", "Stuck on a percentage? Find 10% first, then build the rest from it.", "Someone hit the wrong number three times. Wasn't me."]), [{ t: 'Play Number Invaders', f: () => intro('inv') }, { t: 'See you, Rosa', f: close }]);
  if (J.rosa === 1) return say('rosa', null, "I am SO bored. I've stacked these crates four times. A job? At the arcade I built? With the noise and the lights?\n\n...Yes. But I'm not moving until I've had a coffee.", [{ t: 'One coffee, coming up', f: () => { J.rosa = 2; save(); close(); } }]);
  if (J.rosa === 2) return say('rosa', null, 'Coffee first. Café Coco, over by the houses. You have to ask in French or she pretends not to hear.', [{ t: 'Going', f: close }]);
  say('rosa', null, 'Ohhh that is STRONG. Right. I can see sounds. Where do I start?', [{ t: 'Number Invaders, let\'s go', f: () => { J.rosa = 4; J.hired = 1; save(); G.enter('arcade'); opened('inv', "I pulled the sheet off and gave it a kick, and it's working! And look, I got a VEST. Hit the right answer, not the others. Easy.", 'rosa'); } }]);
}
function jingle(n) {
  const out = G.scene.id !== 'arcade';
  if (out) return say('jingle', null, 'Step right up! Everything\'s inside.', [{ t: 'Go in', f: () => { close(); G.enter('arcade'); } }, { t: 'Later', f: close }]);
  const bye = { t: 'Bye', f: close }, play = { t: 'Race me at times tables', f: () => intro('blitz') };
  if (A.st === 0) return say('jingle', null, A.w ? `That's ${A.w} to you. I was going easy. Again?` : "Welcome, welcome! Don't mind the sheets, we're a bit... understaffed. Completely understaffed. It's just me. But the Times-Table Blitz works! First to 10. Nobody has ever beaten me.", [play, { t: 'Teach me the tricks', f: () => TEACH.show('tables', 0) }, { t: "What's under the sheets?", f: () => say('jingle', null, "Games! Brilliant ones! And nobody to run them, no money to fix them, and bits missing off half of them. One thing at a time.", [play, bye]) }, bye]);
  if (A.st > 7) { if (!J.fin) { J.fin = 1; S.gems += 40; save(); G.sfx('build'); return say('jingle', null, "Eight machines. EIGHT. Not one sheet left. I've been saying \u201cunderstaffed\u201d for so long I don't know what to say now.\n\nHere, 40 gems. That's the first wage I've ever paid. Don't tell Rosa.", [{ t: 'Thanks, boss', f: close }]); } return say('jingle', null, pick(["Fully staffed! I just walk around now. It's wonderful. It's a bit boring. Race me?", "Somebody asked if we were hiring. ME. They asked ME.", "Ken came back and measured the ceiling. He won't say why."]), [play, bye]); }
  if (!J.on) { const p = NEXT[A.st - 1]; if (p && !A.n[p]) return say('jingle', null, `${M[p].n} is running! Go and have a go on it, then come and see me. I've got another problem. I've always got another problem.`, [{ t: 'Play it now', f: () => intro(p) }, bye]); return offer(); }
  if (A.st === 2) return fund();
  if (A.st === 3) { const h = has(), k = [h.mag, h.hook, h.ball].filter(Boolean).length; if (k === 3) return say('jingle', null, 'The magnet! The hook! The balls! You actually found them. Stand back, I\'m going to use a screwdriver.', [{ t: 'Fix it up', f: () => opened('claw', window.Y7 ? "IT GRABS! Every ball in there is an atom. I'll ask for something, you grab exactly what it's made of." : "IT GRABS! Every ball in there is an ion. I'll ask for a compound, you grab exactly what it's made of.") }]); return say('jingle', null, `The claw still needs ${3 - k} ${k === 2 ? 'thing' : 'things'}. ${!h.mag ? 'The magnet is somewhere in the lake. ' : ''}${!h.hook ? 'Bram has a steel hook. ' : ''}${!h.ball ? 'Scienceland has the ion balls, they give them out after a round. ' : ''}`, [{ t: 'Show me the list', f: () => { close(); jobPanel(); } }, play, bye]); }
  if (A.st === 4) return say('jingle', null, "The moles won't even look at me. Go and talk to them, they're under the sheet over there.", [play, bye]);
  if (A.st === 5) { if (J.pball && J.lev) return say('jingle', null, "The ball! And a spirit level! Hold the bubble in the middle... left a bit... THERE. It's flat! It's never been flat!", [{ t: 'Switch it on', f: () => opened('pin', "Work out the missing angle, then bounce the ball into the right answer. And watch how it comes off the wall: the angle in is the same as the angle out.") }]); return say('jingle', null, `The pinball still needs ${!J.pball && !J.lev ? 'its ball and a spirit level' : J.lev ? 'its ball. It rolled south, past the lake' : 'a spirit level. Archie ' + (window.Y7 ? 'on the pirate island' : 'in Mathland') + ' has one'}.`, [{ t: 'Show me the list', f: () => { close(); jobPanel(); } }, play, bye]); }
  if (A.st === 6) return heard() < 3 ? say('jingle', null, "They're all here! Go and listen to each of them. I can't tell if they're right, I've only read the back of the book.", [play, bye]) : judge();
  if (A.st === 7) return say('jingle', null, "Ken's over there with his clipboard. He won't tell me what he wants. He just says \u201cregulation 12\u201d.", [play, bye]);
  say('jingle', null, J.rosa ? "Rosa! Of course! She built the place. Go and get her." : "Anyone yet? Just walk up to people and ask. Somebody out there wants this job. Probably.", [play, bye]);
}
function offer() {
  const s = A.st, on = (f) => ({ t: { 1: "I'll find someone", 2: 'Let\'s see the bill', 3: "I'll find them", 4: "I'll talk to them", 5: "I'll sort it", 6: 'Send them in', 7: "I'll talk to Ken" }[s], f: () => { J.on = 1; if (f) f(); save(); sync(); if (s === 2) fund(); else close(); } });
  if (s === 1) return say('jingle', null, "Three times. You beat me THREE times.\n\nHeyyy, wait. You're clearly good with people. Well, you're good at beating people. Maybe YOU could find us a staff member? Walk around, see if anyone's willing. Get me one person and I can open Number Invaders.", [on(), { t: 'Not right now', f: close }]);
  if (s === 2) return say('jingle', null, `Rosa's brilliant. So brilliant she looked inside Phrase Snake. Something has chewed right through the cable. Probably not a snake. It's ${FUND} gems to rewire it, and I've got... a button.`, [on(), { t: 'Not right now', f: close }]);
  if (s === 3) return say('jingle', null, "Next up, the claw machine! Slight problem. The claw's missing. And the magnet. And everything you'd want to pick up.", [on(() => { J.f0 = fishN(); J.hook = 0; J.ball = 0; }), { t: 'Not right now', f: close }]);
  if (s === 5) return say('jingle', null, "Angle Pinball! My favourite. Two tiny problems. The table leans, so the ball always rolls left. And last week it rolled left, off the table, out of the door, and down the hill. South, past the lake. So we need a ball. And someone who can make a table flat.", [on(() => { J.pball = 0; J.lev = 0; }), { t: 'Not right now', f: close }]);
  if (s === 6) return say('jingle', null, "Quote Karaoke works! It just needs a singer. I put up one poster and THREE people came. But I'm not sure they know the words. If they sing it wrong, everyone learns it wrong. Will you judge?", [on(() => { J.aud = {}; }), { t: 'Not right now', f: close }]);
  if (s === 7) return say('jingle', null, "Last one. The two-player table. It works, it's plugged in, it's perfect. But an inspector turned up. He's measuring my carpet. Please make him stop.", [on(), { t: 'Not right now', f: close }]);
  say('jingle', null, "So, Whack-It. The moles have gone on strike. They've got little signs and everything. I'm not good with confrontation. Could you...?", [on(() => { J.b0 = bakeN(); }), { t: 'Not right now', f: close }]);
}
function fund() {
  const left = FUND - (J.paid || 0), o = [10, 20, left].filter((v, i, a) => v <= left && a.indexOf(v) === i);
  say('jingle', null, `The rewiring is ${FUND} gems. ${J.paid ? `You've put in ${J.paid}, so ${left} to go. ` : ''}You've got ${S.gems}. No rush, pay it in bits if you like.`, [...o.map((v) => ({ t: `Put in ${v} gems`, f: () => { if (S.gems < v) { G.toast('Not enough gems yet'); return fund(); } S.gems -= v; J.paid = (J.paid || 0) + v; save(); if (J.paid >= FUND) return opened('snake', "It's alive! Steer the snake through the French words in the right order. Mind the wrong ones, they're sneaky."); fund(); } })), { t: 'Later', f: close }]);
}
function moleFace() { const cn = $('#face'), c = cn.getContext('2d'); c.clearRect(0, 0, 240, 240); rr(c, 52, 40, 136, 230, 68, '#8d6a56'); rr(c, 80, 112, 80, 56, 28, '#c9a48d'); rr(c, 108, 112, 24, 17, 8, '#e77f8f'); c.fillStyle = '#2a2238'; for (const x of [94, 146]) { c.beginPath(); c.arc(x, 92, 8, 0, 7); c.fill(); } rr(c, 30, 176, 180, 50, 16, '#FFCB05'); txt(c, 'ON STRIKE', 120, 209, 27, '#2a2238'); }
function moles() {
  const baked = bakeN() > (J.b0 || 0), last = baked && S.bakes[bakeN() - 1];
  if (!J.on || A.st !== 4) return shut('whack');
  const nm = 'The moles';
  if (!J.met) { J.met = 1; save(); }
  if (!baked) return say('jingle', nm, `WHAT DO WE WANT? Snacks! WHEN DO WE WANT THEM? With ${RISE} gems!\n\nWe get bonked on the head all day. The least you can do is bake us something.`, [{ t: "That's fair", f: close }]), moleFace();
  say('jingle', nm, `*sniff sniff* Is that... ${last.name}?${last.perfect === false ? ' A bit wonky. We like wonky.' : ''} And the ${RISE} gems?`, [{ t: `Hand it all over (${RISE} gems)`, f: () => { if (S.gems < RISE) { G.toast('Not enough gems yet'); return close(); } S.gems -= RISE; save(); opened('whack', "They're back in their holes and they look happy about it! You'll get a rule. Bonk what fits, leave what doesn't."); } }, { t: 'Not yet', f: close }]); moleFace();
}
function shut(id) {
  const m = M[id], cur = NEXT[A.st] === id && J.on;
  if (cur) return jobPanel();
  say('jingle', null, m.later ? pick([`${m.n}? Can't open it, nobody to run it. One day!`, `Hands off the sheet! ${m.n} is still understaffed.`, `${m.n} is waiting for its moment. And for staff. Mostly for staff.`]) : A.st === 0 ? `Ah. ${m.n}. Understaffed, I'm afraid. ${A.w ? '' : 'The Blitz works, though. '}Beat me at that and we'll talk.` : `${m.n} isn't ready yet. Come and talk to me, one problem at a time.`, [{ t: 'Alright', f: close }]);
}
function use(id) { if (id === 'ball') { J.pball = 1; save(); sync(); G.sfx('build'); G.toast('Found the pinball! It was in the long grass'); return; } if (id === 'whack' && A.st === 4 && J.on) return moles(); return isOpen(id) ? intro(id) : shut(id); }
function did(what) { if (what === 'lab' && A.st === 3 && J.on && !J.ball) { J.ball = 1; save(); setTimeout(() => G.toast(`They gave you a box of ${window.Y7 ? 'atom' : 'ion'} balls`), 600); } }
const BALL = [1735, 1258]; G.DECH.arcball = 22; { const i = G.IM.arcball = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="88" height="88"><circle cx="44" cy="44" r="42" fill="#c9d2e3"/><path d="M44 86a42 42 0 0 0 38-60A48 48 0 0 1 14 74a42 42 0 0 0 30 12z" fill="#a9b5cc"/><circle cx="30" cy="28" r="11" fill="#fff"/></svg>'); }
let magSaid = false, pillK = '';
function sync() {
  const R = G.ROOMS.arcade; if (!R) return;
  if (S.plots.arcadeDone) {
    if (!G.ISL.doors.some((d) => d.id === 'arcade')) G.ISL.doors.push({ id: 'arcade', x: 1400, y: 1306, name: 'Enter Arcade' });
    const i = G.ISL.npcs.findIndex((n) => n.id === 'jingle' && !(n.path && n.path.length) && !(n.bub && n.bub.until > G.T())); if (i >= 0) G.ISL.npcs.splice(i, 1);
  }
  const ro = G.ISL.npcs.findIndex((n) => n.id === 'rosa' && !n.build && n.job);
  const want = A.st === 1 && J.rosa >= 1 && J.rosa < 4; if (want && ro < 0) G.ISL.npcs.push({ id: 'rosa', x: 2050, y: 735, job: 1 }); if (!want && ro >= 0) G.ISL.npcs.splice(ro, 1);
  if (J.hired && !R.npcs.some((n) => n.id === 'rosa')) { const f = R.furn.find((q) => q.arc === 'inv'); R.npcs.push({ id: 'rosa', x: f.x + 74, y: f.y + 62 }); }
  const bl = A.st === 5 && J.on && !J.pball, bi = G.ISL.spots.findIndex((s) => s.id === 'arc:ball'); if (bl && bi < 0) { G.ISL.spots.push({ id: 'arc:ball', x: BALL[0], y: BALL[1], name: 'Something shiny' }); G.DEC.push({ s: 'arcball', x: BALL[0], y: BALL[1], r: 0 }); } if (!bl && bi >= 0) { G.ISL.spots.splice(bi, 1); const di = G.DEC.findIndex((d) => d.s === 'arcball'); if (di >= 0) G.DEC.splice(di, 1); }
  const cast = (id, on, x, y) => { const i = R.npcs.findIndex((n) => n.id === id); if (on && i < 0) R.npcs.push({ id, x, y }); if (on && i >= 0) { R.npcs[i].x = x; R.npcs[i].y = y; } if (!on && i >= 0) R.npcs.splice(i, 1); }, au = A.st === 6 && !!J.on; // in front of the machines, never behind one: a person nobody can see is a person nobody can talk to
  if (J.aud) for (const k in OLD) if (J.aud[k] != null) { J.aud[OLD[k]] = 1; delete J.aud[k]; }
  cast('otis', au, 420, 460); cast('bea', au, 492, 505); cast('zuri', au || isOpen('sing'), au ? 585 : 668, au ? 432 : 415); cast('ken', A.st === 7 && !!J.on, 545, 505);
  R.spots.forEach((s) => { const id = s.id.slice(4); s.name = isOpen(id) ? M[id].n : id === 'whack' && A.st === 4 && J.on ? 'Talk to the moles' : M[id].n + ' (understaffed)'; });
  if (A.st === 3 && J.on && !J.magSaid && has().mag) { J.magSaid = 1; save(); setTimeout(() => G.toast('A magnet was stuck to that one!'), 1500); }
  const j = job(), vis = !!j && G.mode === 'walk' && !(window.SCILAND && G.scene === SCILAND.isle.scene) && !document.body.classList.contains('fishing'), k = vis + (j ? j[0] : ''); if (k !== pillK) { pillK = k; pill.style.display = vis ? '' : 'none'; pill.innerHTML = j ? `<i></i><span>${j[0]}</span>` : ''; }
}
pill.style.display = 'none'; setInterval(sync, 350);

// ===== the machine screen =====
const el = document.createElement('div'); el.id = 'arc';
el.innerHTML = '<div class="ah"><b class="an"></b><span class="as"></span><span class="al"></span><button class="btn alt ax">Leave</button></div><div class="aq"></div><div class="av"><canvas></canvas><div class="am"></div><div class="ap"></div></div><div class="ac"></div>';
document.body.append(el);
const q = (s) => el.querySelector(s), cv = q('canvas'), c2 = cv.getContext('2d');
let g = null, raf = 0, W = 360, H = 300, SC = 1, acc = 0, last = 0;
const K = {};
function size() { const r = q('.av').getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!r.width) return; SC = Math.min(r.width / 360, r.height / 270); W = Math.min(r.width / SC, 620); H = r.height / SC; const ox = (r.width / SC - W) / 2; cv.width = r.width * d; cv.height = r.height * d; cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px'; c2.setTransform(SC * d, 0, 0, SC * d, ox * SC * d, 0); size.ox = ox; if (g && g.fit) g.fit(); }
new ResizeObserver(() => el.classList.contains('on') && size()).observe(q('.av'));
function show(id) { G.over(''); $('#over').style.display = 'none'; el.classList.add('on'); el.dataset.g = id; q('.an').textContent = M[id].n; q('.as').textContent = ''; q('.al').textContent = ''; q('.aq').innerHTML = ''; q('.ac').innerHTML = ''; q('.am').className = 'am'; el.style.setProperty('--m', M[id].c); el.style.setProperty('--md', M[id].d); size(); c2.clearRect(-900, -9, 2400, 2400); }
function hide() { cancelAnimationFrame(raf); raf = 0; g = null; el.classList.remove('on'); q('.ap').classList.remove('pads'); G.close(); sync(); }
q('.ax').onclick = () => hide();
const HOW = {
  blitz: ['Race Mr Jingle to 10. Get one wrong and you stand still for two seconds while you see the answer.', 'Tap an answer.', 'Click an answer, or press 1 to 4.'],
  inv: ['A sum comes up. Shoot the right answer before they land. You have 3 lives.', 'Tap a number to shoot it.', 'Arrow keys to move and Space to shoot, or just click a number.'],
  snake: [`Eat the ${window.Y7 ? 'Spanish' : 'French'} words in the right order to build the sentence. Some words are traps. You have 3 lives.`, 'Swipe to turn. Going off one edge brings you back on the other.', 'Arrow keys to turn. Going off one edge brings you back on the other.'],
  claw: window.Y7 ? Y7.HOW.claw : ['Grab the exact ions the compound needs, so the charges cancel out. Beat the clock.', 'Tap a ball to grab it.', 'Click a ball to grab it, or use the arrow keys and Space.'],
  pin: ['Work out the missing angle, then bounce the ball into the right answer. Off a wall first is worth 2. You have 3 lives.', 'Slide your finger to aim, let go to shoot.', 'Aim with the mouse and click, or use the arrow keys and Space.'],
  sing: ['Sing along and fill in the missing word before the music runs out. Then say what the line is really about. You have 3 lives.', 'Tap the answer.', 'Click the answer, or press 1 to 3.'],
  whack: ['You get a rule. Bonk everything that fits it and leave the rest. You have 3 lives.', 'Tap the moles.', 'Click the moles, or press the number under each hole.'],
};
const INTRO = {};
function intro(id) {
  g = null; cancelAnimationFrame(raf); show(id); q('.ap').classList.remove('pads'); if (INTRO[id]) { q('.ap').style.display = ''; return INTRO[id](() => start(id)); } const m = M[id], b = A.best[id], lv = id === 'inv';
  const rec = id === 'blitz' ? (A.w ? `You've beaten Mr Jingle ${A.w} ${A.w === 1 ? 'time' : 'times'}.` : "Mr Jingle hasn't been beaten yet.") : `${b ? `Your best: <b>${b}</b>. ` : ''}Mr Jingle's score: <b>${m.his}</b>.`;
  q('.ap').innerHTML = `<div class="card"><small>${m.sub}</small><h2>${m.n}</h2><p>${HOW[id][0]}</p><p class="q">${HOW[id][document.body.classList.contains('touch') ? 1 : 2]}</p><p>${rec}</p>${lv ? '<div class="seg"><button class="btn" data-l="0">Quick sums</button><button class="btn" data-l="1">' + (window.Y7 ? 'Year 7 mix' : 'GCSE mix') + '</button></div>' : ''}<button class="btn y big" data-p>Start</button>${id === 'blitz' ? '<button class="btn alt" data-tm style="margin-top:10px">Teach me the tricks</button>' : ''}</div>`; q('.ap').style.display = ''; const tb = q('[data-tm]'); if (tb) tb.onclick = () => { hide(); TEACH.show('tables', 0); };
  if (lv) { const set = (v) => { A.lv = v; q('.ap').querySelectorAll('[data-l]').forEach((x) => x.classList.toggle('alt', +x.dataset.l !== v)); }; set(A.lv == null ? 1 : A.lv); q('.ap').querySelectorAll('[data-l]').forEach((x) => (x.onclick = () => set(+x.dataset.l))); }
  q('[data-p]').onclick = () => start(id);
}
function start(id) {
  q('.ap').classList.remove('pads'); q('.ap').style.display = 'none'; q('.ap').innerHTML = ''; show(id); for (const k in K) delete K[k];
  g = { id, t: 0, score: 0, lives: 3, hold: 0, miss: [], fx: [] }; GAMES[id](g); hud(); acc = 0; last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
}
const heart = '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 21C5 15.500 2.500 12 2.500 8.300 2.500 5.300 4.800 3.500 7.200 3.500c2 0 3.700 1.100 4.800 2.900 1.100-1.800 2.800-2.900 4.800-2.900 2.400 0 4.700 1.800 4.700 4.800C21.500 12 19 15.500 12 21z" fill="F"/></svg>';
function hud() { if (!g) return; q('.as').textContent = g.hud ? g.hud() : g.score; q('.al').innerHTML = g.nolives ? '' : [0, 1, 2].map((i) => heart.replace('"F"', i < g.lives ? '"#E8637A"' : '"#E4D7ED"')).join(''); }
const msg = (h, ok) => { const m = q('.am'); m.className = 'am on ' + (ok ? 'ok' : 'no'); m.innerHTML = h; };
// a mistake stops the game long enough to read why; a tap moves on
function wrong(why, item, after, cost = 1) { G.sfx('bad'); g.lives -= g.nolives ? 0 : cost; if (item) g.miss.push(item); hud(); msg(why + (document.body.classList.contains('touch') ? '<small>Tap to carry on</small>' : '<small>Click or press any key to carry on</small>')); g.hold = 60 * 9; g.min = 35; g.after = () => { q('.am').className = 'am'; if (!g.nolives && g.lives <= 0) return end(); if (after) after(); }; }
function right(why, n = 1) { G.sfx('ok'); g.score += n; hud(); if (why) { msg(why, 1); g.okT = 80; } }
function loop(now) {
  if (!g) return; raf = requestAnimationFrame(loop); acc += Math.min(100, now - last); last = now;
  while (acc >= 1000 / 60 && g) { acc -= 1000 / 60; if (g.hold > 0) { g.hold--; g.min--; if (!g.hold) { const f = g.after; g.after = null; f && f(); } continue; } g.t++; if (g.okT && !--g.okT) q('.am').className = 'am'; g.step(); }
  if (!g) return; c2.clearRect(-size.ox - 5, -5, W + size.ox * 2 + 10, H + 10); g.draw(c2);
  g.fx = g.fx.filter((p) => p.t-- > 0); for (const p of g.fx) { p.x += p.vx; p.y += p.vy; p.vy += .12; rr(c2, p.x, p.y, 6, 6, 2, p.c); }
}
const burst = (x, y) => { for (let i = 0; i < 14; i++) g.fx.push({ x, y, vx: (Math.random() - .5) * 5, vy: -Math.random() * 4, t: 40, c: pick(['#FFCB05', '#8FD16A', '#7cc8f2', '#F28C9E']) }); };
function skip() { if (g && g.hold > 0 && g.min <= 0) { g.hold = 0; const f = g.after; g.after = null; f && f(); return true; } return !!(g && g.hold > 0); }
function end(extra) {
  const id = g.id, s = g.score, was = A.best[id] || 0, his = M[id].his, day = new Date().toDateString(); if (A.day !== day) { A.day = day; A.go = {}; }
  A.n[id] = (A.n[id] || 0) + 1; A.best[id] = Math.max(was, s); const k = A.go[id] = (A.go[id] || 0) + 1;
  let gem = extra ? extra.gems : Math.min(10, Math.round(s / his * 6)); if (k > 5) gem = 0; if (!extra && s > his && was <= his) gem += 10; gem = EARN(gem); if (gem) S.gems += gem; save();
  const miss = [...new Map(g.miss.map((m) => [m[0], m])).values()].slice(-5), beat = !extra && s > his;
  cancelAnimationFrame(raf); raf = 0; const id2 = g; g = null; q('.am').className = 'am'; q('.ac').innerHTML = ''; q('.aq').innerHTML = '';
  if (extra ? extra.won : beat || s > was) G.sfx('build');
  q('.ap').innerHTML = `<div class="card"><h2>${extra ? extra.head : beat ? (was > his ? `${s}. Still ahead of Mr Jingle` : `${s}! You beat Mr Jingle`) : s > was && was ? `${s}. That's a new best` : `You scored ${s}`}</h2><p>${extra ? extra.text : beat ? '' : `Mr Jingle's score is ${his}. `}${gem ? `+${gem} gems.` : k > 5 ? 'No more gems from this machine today, but you can keep playing.' : ''}</p>${miss.length ? `<div class="miss"><b>Worth another look</b>${miss.map((m) => `<p><b>${m[0]}</b> ${m[1]}</p>`).join('')}</div>` : ''}<div class="row">${extra && extra.go ? `<button class="btn y big" data-n>${extra.go[0]}</button><button class="btn alt" data-p>Play again</button>` : '<button class="btn y big" data-p>Play again</button><button class="btn alt" data-x>Leave</button>'}</div></div>`; q('.ap').style.display = '';
  q('.ap [data-p]').onclick = () => start(id); const x = q('.ap [data-x]'); if (x) x.onclick = hide; const n = q('.ap [data-n]'); if (n) n.onclick = () => { hide(); extra.go[1](); };
  return id2;
}
const at = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / SC - size.ox, (e.clientY - r.top) / SC]; };
q('.av').addEventListener('pointerdown', (e) => { if (!g || e.target.closest('.ap')) return; e.preventDefault(); if (skip()) return; if (g.down) g.down(...at(e)); });
q('.av').addEventListener('pointermove', (e) => { if (g && !g.hold && g.move) g.move(...at(e), e.buttons || e.pointerType === 'touch'); });
addEventListener('pointerup', (e) => { if (g && !g.hold && g.up) g.up(...at(e)); });
addEventListener('keydown', (e) => { if (!el.classList.contains('on')) return; e.stopImmediatePropagation(); const k = e.key.toLowerCase(); if (k === 'escape') { e.preventDefault(); return hide(); } if (e.ctrlKey || e.metaKey || e.altKey) return; if (/^arrow| |enter/.test(k)) { if (!g && k !== 'enter' && k !== ' ') return; e.preventDefault(); } if (/^(INPUT|SELECT)$/.test(e.target.tagName)) return; if (!g) { if ((k === ' ' || k === 'enter') && !e.repeat) { const b = q('.ap .big'); if (b) b.click(); } return; } if (e.repeat) return; if (skip()) return; K[k] = true; if (g.key) g.key(k); }, true);
addEventListener('keyup', (e) => { delete K[e.key.toLowerCase()]; }, true);

// ===== the games =====
const near = (ans, L) => { const s = new Set([String(ans)]), o = []; for (const v of L) { if (v == null || s.has(String(v)) || (typeof v === 'number' && !Number.isFinite(v))) continue; s.add(String(v)); o.push(v); } return o; };
function tables(w) {
  const r = Math.random();
  if (w > 2 && r < .3) { const a = ri(6, 12), b = ri(3, 12); return { t: `${a * b} ÷ ${a}`, a: b, w: near(b, shuf([b + 1, b - 1, b + 2, a])), y: `${a} × ${b} = ${a * b}` }; }
  if (w > 2 && r < .45) { const a = ri(11, 15); return { t: `${a}²`, a: a * a, w: near(a * a, shuf([a * a + a, a * a - a, a * a + 10, a * 2 * 10])), y: `${a} × ${a} = ${a * a}` }; }
  const a = ri(w ? 4 : 3, 12), b = ri(w ? 4 : 3, 12), v = a * b; return { t: `${a} × ${b}`, a: v, w: near(v, shuf([v + a, v - a, v + b, v - b, v + 10, v - 2])), y: `${a} × ${b} = ${v}` };
}
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '-': '⁻' }, sup = (n) => String(n).split('').map((d) => SUP[d]).join('');
const QUICK = [() => tables(1), () => tables(3), () => { const p = pick([10, 20, 25, 50, 5, 75]), n = pick([40, 60, 80, 120, 200, 160]), v = p * n / 100; return { t: `${p}% of ${n}`, a: v, w: near(v, shuf([v * 2, v / 2, v + 10, n - v, v + 5])), y: `${p === 5 ? '10% is ' + n / 10 + ', halve it' : p === 20 ? '10% is ' + n / 10 + ', double it' : p === 75 ? 'half is ' + n / 2 + ', a quarter is ' + n / 4 : p === 25 ? 'halve it, then halve it again' : p === 50 ? 'half of it' : 'divide by 10'}, so ${v}` }; }, () => { const a = ri(2, 12), b = ri(3, 15), v = a - b; return pick([{ t: `${a} − ${b}`, a: v, w: near(v, shuf([-v, v - 2, v + 2, -(a + b)])), y: `Start at ${a}, go down ${b}, land on ${v}` }, { t: `−${a} × ${b}`, a: -a * b, w: near(-a * b, [a * b, -a * b + a, b - a, -a - b]), y: 'A negative times a positive is negative' }]); }];
const GCSE = [
  () => { const b = pick([2, 3, 5, 7]), m = ri(2, 6), n = ri(2, 5); return Math.random() < .5 ? { t: `${b}${sup(m)} × ${b}${sup(n)}`, a: `${b}${sup(m + n)}`, w: near(`${b}${sup(m + n)}`, [`${b}${sup(m * n)}`, `${b * b}${sup(m + n)}`, `${b}${sup(m + n + 1)}`, `${b * b}${sup(m * n)}`]), y: `Same base, so add the powers: ${m} + ${n} = ${m + n}` } : { t: `(${b}${sup(m)})${sup(n)}`, a: `${b}${sup(m * n)}`, w: near(`${b}${sup(m * n)}`, [`${b}${sup(m + n)}`, `${b * n}${sup(m)}`, `${b}${sup(m * n + n)}`, `${b * b}${sup(m + n)}`]), y: `A power of a power: multiply, ${m} × ${n} = ${m * n}` }; },
  () => pick([{ t: '2⁻³', a: '1/8', w: ['−8', '−6', '1/6', '8'], y: 'A negative power means one over: 1 ÷ 2³ = 1/8' }, { t: '5⁻²', a: '1/25', w: ['−25', '−10', '1/10', '25'], y: '1 ÷ 5² = 1/25' }, { t: '7⁰', a: '1', w: ['0', '7', '1/7', '70'], y: 'Anything (not zero) to the power 0 is 1' }, { t: '27^⅓'.replace('^⅓', ' to the power 1/3'), a: '3', w: ['9', '1/27', '81', '13.500'.slice(0, 4)], y: 'Power 1/3 means cube root. 3 × 3 × 3 = 27' }, { t: '16 to the power 1/2', a: '4', w: ['8', '1/16', '32', '2'], y: 'Power 1/2 means square root' }]),
  () => { const [n, a, b] = pick([[50, 5, 2], [12, 2, 3], [18, 3, 2], [75, 5, 3], [48, 4, 3], [72, 6, 2], [45, 3, 5], [20, 2, 5], [32, 4, 2], [98, 7, 2]]); return { t: `Simplify √${n}`, a: `${a}√${b}`, w: near(`${a}√${b}`, [`${a * a}√${b}`, `${b}√${a}`, `${a}√${b + 1}`, `${a + 1}√${b}`]), y: `√${n} = √${a * a} × √${b} = ${a}√${b}` }; },
  () => { const p = pick([5, 12, 20, 35, 3, 8]), up = Math.random() < .5, v = up ? 1 + p / 100 : 1 - p / 100, f = (x) => String(+x.toFixed(3)); return { t: `Multiplier for a ${p}% ${up ? 'increase' : 'decrease'}`, a: f(v), w: near(f(v), [f(up ? 1 - p / 100 : 1 + p / 100), f(p / 100), p < 10 ? f(1 + (up ? 1 : -1) * p / 10) : f(1 + (up ? 1 : -1) * p / 1000), f(v + .1)]), y: `100% ${up ? '+' : '−'} ${p}% = ${up ? 100 + p : 100 - p}%, which is ${f(v)}` }; },
  () => { const a = ri(3, 9), x = ri(2, 9), b = ri(2, 15), n = Math.random() < .5; return { t: `${a}x ${n ? '−' : '+'} ${b} = ${n ? a * x - b : a * x + b}`, a: `x = ${x}`, w: near(`x = ${x}`, shuf([`x = ${x + 1}`, `x = ${x - 1}`, `x = −${x}`, `x = ${x + 2}`])), y: `${n ? 'Add' : 'Take away'} ${b} to get ${a}x = ${a * x}, then divide by ${a}` }; },
  () => { const n = pick([5, 6, 8, 10]), nm = { 5: 'pentagon', 6: 'hexagon', 8: 'octagon', 10: 'decagon' }[n], v = (n - 2) * 180; return { t: `Angles inside ${n === 8 ? 'an' : 'a'} ${nm} add to`, a: v + '°', w: near(v + '°', [n * 180 + '°', (n - 1) * 180 + '°', (n - 3) * 180 + '°', '360°']), y: `(${n} − 2) × 180 = ${v}` }; },
  () => pick([{ t: 'sin 30°', a: '1/2', w: ['√3/2', '1/√3', '1', '√2/2'], y: 'sin 30° = 1/2, and so is cos 60°' }, { t: 'cos 60°', a: '1/2', w: ['√3/2', '√3', '0', '√2/2'], y: 'cos 60° = 1/2, and so is sin 30°' }, { t: 'tan 45°', a: '1', w: ['√2/2', '0', '√3', '1/2'], y: 'At 45° the opposite and adjacent are equal, so tan is 1' }, { t: 'cos 30°', a: '√3/2', w: ['1/2', '1/√3', '√2/2', '√3'], y: 'cos 30° = √3/2, and so is sin 60°' }]),
  () => { const a = ri(2, 7), b = ri(2, 7); return { t: `x² ${a > b ? '−' : a < b ? '+' : '+'} ${a === b ? '0' : Math.abs(b - a)}x − ${a * b} = 0, positive x`.replace(' + 0x', '').replace(' 1x', ' x'), a: String(a), w: near(String(a), [String(b), String(a * b), String(a + b), String(Math.abs(a - b)), String(a + 1), String(b + 2), String(a + 3)]), y: `(x − ${a})(x + ${b}) = 0, so x = ${a} or −${b}` }; },
  () => { const m = pick([3.2, 4.5, 7.1, 6.04, 2.8]), p = ri(3, 5), big = Math.random() < .5, v = big ? (m * 10 ** p).toFixed(0) : (m / 10 ** p).toFixed(p + (String(m).split('.')[1] || '').length), s = (e) => `${m} × 10${sup(e)}`; return { t: `${v} in standard form`, a: s(big ? p : -p), w: near(s(big ? p : -p), [s(big ? -p : p), s(big ? p + 1 : -p - 1), s(big ? p - 1 : -p + 1), `${+(m * 10).toFixed(2)} × 10${sup(big ? p - 1 : -p - 1)}`]), y: `The point moves ${p} places${big ? '' : ', and it\'s smaller than 1, so the power is negative'}` }; },
];
const GAMES = {
  // race: first to 10
  blitz(g) {
    const w = A.w, pace = Math.max(150, 270 - w * 22); Object.assign(g, { nolives: 1, him: 0, me: 0, hx: 0, mx: 0, hud: () => `${g.me} v ${g.him}` });
    const ac = q('.ac'); ac.className = 'ac four';
    const ask = () => { const x = tables(w); g.x = x; g.ht0 = g.t; q('.aq').textContent = x.t + ' = ?'; const o = shuf([x.a, ...x.w.slice(0, 3)]); ac.innerHTML = o.map((v, i) => `<button class="ch"><b>${i + 1}</b>${v}</button>`).join(''); [...ac.children].forEach((b, i) => (b.onclick = () => hit(o[i], b))); };
    const hit = (v, b) => { if (g.stun || g.over) return; if (v === g.x.a) { g.me++; G.sfx('ok'); b.classList.add('ok'); hud(); g.next = 8; g.stun = 9; } else { b.classList.add('bad'); [...ac.children].find((z) => z.lastChild.textContent === String(g.x.a)).classList.add('ok'); G.sfx('bad'); g.miss.push([g.x.t, 'is ' + g.x.a]); q('.aq').textContent = g.x.y; g.next = 120; g.stun = 121; } };
    g.key = (k) => { const b = ac.children[+k - 1]; if (b) b.click(); }; g.hn = pace * 1.3; ask();
    g.step = () => { if (g.stun) g.stun--; if (g.next && !--g.next && g.me < 10) ask(); if (--g.hn <= 0) { g.him++; g.hn = pace * (.7 + Math.random() * .6); hud(); } g.mx += (g.me - g.mx) * .12; g.hx += (g.him - g.hx) * .12;
      if (!g.over && (g.me >= 10 || g.him >= 10)) { g.over = 1; const won = g.me >= 10; if (won) A.w++; const st = A.st, third = won && st === 0 && A.w >= 3; if (third) A.st = 1; setTimeout(() => g && end({ won, gems: won ? 8 : Math.ceil(g.me / 4), head: won ? `You won, 10 to ${g.him}` : `Mr Jingle won, 10 to ${g.me}`, text: won ? (third ? 'That\'s three. Mr Jingle has gone very quiet. ' : st === 0 ? `That's ${A.w} of 3. ` : 'He gets a bit faster every time. ') : 'He does this all day. Have another go. ', go: third ? ['See what he wants', () => { if (G.scene.id !== 'arcade') G.enter('arcade'); offer(); }] : null }), 700); } };
    g.draw = (c) => { const n = H, y1 = n * .36, y2 = n * .84, x0 = 46, x1 = W - 40, L = x1 - x0; [[y1, '#E9DDF1'], [y2, '#FFF1B8']].forEach(([y, f]) => { rr(c, x0 - 26, y - 14, L + 44, 28, 14, f); for (let i = 0; i <= 10; i++) { c.fillStyle = i === 10 ? '#6E2585' : 'rgba(110,37,133,.18)'; c.beginPath(); c.arc(x0 + L * i / 10, y, i === 10 ? 7 : 3.500, 0, 7); c.fill(); } });
      const s = Math.min(1, H / 230), im = G.IM.jingle, jx = x0 + L * g.hx / 10, h = 92 * s; if (im && im.naturalWidth) c.drawImage(im, jx - h * im.naturalWidth / im.naturalHeight / 2, y1 + 8 - h - Math.abs(Math.sin(g.t / 7)) * 4, h * im.naturalWidth / im.naturalHeight, h); G.drawBlue2(c, x0 + L * g.mx / 10, y2 - 12 * s - Math.abs(Math.sin(g.t / 6)) * 4, 1.5 * s, g.t); };
  },
  inv(g) {
    const cap = (t) => t[0].toUpperCase() + t.slice(1), told = (x) => (x.y.startsWith(x.t) ? x.y + '.' : `${x.t}${/=|Simplify|Multiplier|standard|Angles/.test(x.t) ? ' gives' : ' ='} ${x.a}. ${cap(x.y)}.`), item = (x) => [x.t, '→ ' + x.a + (x.y.startsWith(x.t) ? '' : '. ' + cap(x.y) + '.')];
    const L = A.lv ? GCSE : QUICK; let bag = []; Object.assign(g, { x: W / 2, tx: null, sh: [], cool: 0, n: 0 });
    const wave = () => { if (!bag.length) bag = shuf(L.slice()); let x; do x = bag.pop()(); while (x.w.length < 3); g.cur = x; const big = x.w.concat(x.a).some((v) => String(v).length > 7), k = big ? 3 : W > 430 ? 5 : 4; const o = shuf([x.a, ...x.w.slice(0, k - 1)]); g.y = 34; g.in = 30; g.cols = o.length; g.al = o.map((v, i) => ({ v: String(v), ok: v === x.a, i, c: ['#8FD16A', '#7cc8f2', '#F2A6B8', '#FFD95A', '#C9A7E3'][i % 5] })); q('.aq').textContent = x.t; g.sh = []; g.n++; };
    const pos = (a) => { const gap = (W - 20) / g.cols; return [10 + gap * (a.i + .5) + Math.sin(g.t / 55) * 8, g.y + Math.sin(g.t / 20 + a.i) * 2]; };
    g.fit = () => { g.x = Math.min(g.x, W - 20); }; g.wave = wave; wave();
    g.down = (x) => { let b = null, bd = 1e9; for (const a of g.al) { const d = Math.abs(pos(a)[0] - x); if (d < bd) { bd = d; b = a; } } g.aim = b; };
    const fire = () => { if (g.cool > 0 || g.sh.length) return; g.sh.push({ x: g.x, y: H - 46 }); g.cool = 16; };
    g.key = (k) => { if (k === ' ' || k === 'arrowup' || k === 'enter') fire(); if (/^[1-5]$/.test(k) && g.al[k - 1]) g.aim = g.al[k - 1]; };
    g.step = () => { const v = 5.2; if (K.arrowleft || K.a) { g.x -= v; g.aim = null; } if (K.arrowright || K.d) { g.x += v; g.aim = null; } if (g.aim) { const d = pos(g.aim)[0] - g.x; g.x += Math.max(-9, Math.min(9, d)); if (Math.abs(d) < 5) { fire(); g.aim = null; } } g.x = Math.max(18, Math.min(W - 18, g.x)); g.cool--; if (g.in > 0) { g.in--; }
      const secs = Math.max(8, (A.lv ? 21 : 14) - g.n * .35); g.y += (H - 112) / (secs * 60);
      for (const s of g.sh) { s.y -= 9; for (const a of g.al) { const [ax, ay] = pos(a), hw = Math.min((W - 20) / g.cols * .45, 60); if (Math.abs(s.x - ax) < hw && s.y < ay + 18 && s.y > ay - 22) { s.dead = 1; if (a.ok) { burst(ax, ay); right(null); wave(); return; } a.hit = 1; g.sh = []; return wrong(told(g.cur), item(g.cur), wave); } } } g.sh = g.sh.filter((s) => !s.dead && s.y > -10);
      if (g.y > H - 78) wrong('They landed! ' + told(g.cur), item(g.cur), wave); };
    g.draw = (c) => { rr(c, 0, H - 14, W, 30, 8, '#364E9F'); for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.arc((i * 97) % W, (i * 53 + g.t * .12 * (1 + i % 3)) % H, 1 + i % 2, 0, 7); c.fill(); }
      for (const a of g.al) { const [x, y] = pos(a), w = Math.min((W - 20) / g.cols - 8, 116), show = g.hold > 0 && a.ok; c.globalAlpha = g.hold > 0 && !a.ok && !a.hit ? .35 : 1; rr(c, x - w / 2 + 6, y + 12, 9, 12, 4, a.c); rr(c, x + w / 2 - 15, y + 12, 9, 12, 4, a.c); rr(c, x - w / 2, y - 20, w, 38, 13, show ? '#8FD16A' : a.hit ? '#E8637A' : a.c); let s = 19; c.font = `700 ${s}px Flex,Segoe UI`; while (c.measureText(a.v).width > w - 12 && s > 11) c.font = `700 ${--s}px Flex,Segoe UI`; txt(c, a.v, x, y + s * .35, s, '#2a2238'); c.globalAlpha = 1; }
      for (const s of g.sh) rr(c, s.x - 3, s.y - 8, 6, 16, 3, '#FFCB05'); rr(c, g.x - 5, H - 48, 10, 18, 4, '#fff'); rr(c, g.x - 20, H - 34, 40, 22, 9, '#fff'); };
  },
  snake(g) {
    const S1 = window.Y7 ? Y7.S1 : [
      ['I would like to visit Paris with my family.', ["J'aimerais", 'visiter', 'Paris', 'avec', 'ma', 'famille'], ['visité', 'After <b>j\'aimerais</b> you need the infinitive: visiter.'], ['mon', 'Famille is feminine, so it\'s <b>ma</b> famille.']],
      ['Yesterday, I watched a film with my friends.', ['Hier,', "j'ai", 'regardé', 'un film', 'avec', 'mes amis'], ['je suis', 'Regarder takes <b>avoir</b> in the past: j\'ai regardé.'], ['regarder', 'After <b>j\'ai</b> you need the past participle: regardé.']],
      ['We went to the beach last summer.', ['Nous', 'sommes', 'allés', 'à la plage', "l'été dernier"], ['avons', 'Aller takes <b>être</b> in the past: nous sommes allés.'], ['au plage', 'Plage is feminine, so it\'s <b>à la</b> plage.']],
      ['Tomorrow, I am going to play tennis.', ['Demain,', 'je vais', 'jouer', 'au tennis'], ["j'ai", '<b>Going to</b> do something is je <b>vais</b> + infinitive.'], ['joué', 'After <b>je vais</b> you need the infinitive: jouer.']],
      ["I don't like maths because it's difficult.", ['Je', "n'aime", 'pas', 'les maths', 'parce que', "c'est", 'difficile'], ['pour que', '<b>Because</b> is parce que. Pour que means "so that".'], ['difficiles', '<b>C\'est</b> is always followed by the plain masculine form: difficile.']],
      ['When I was little, I used to play football.', ['Quand', "j'étais", 'petit,', 'je', 'jouais', 'au foot'], ['je suis', '<b>I was</b> is the imperfect here: j\'étais.'], ['ai joué', '<b>Used to</b> means the imperfect: je jouais.']],
      ['In my opinion, my school is too big.', ['À mon avis,', 'mon', 'collège', 'est', 'trop', 'grand'], ['ma', 'Collège is masculine, so it\'s <b>mon</b> collège.'], ['grande', 'Collège is masculine, so grand has no <b>e</b>.']],
      ['She has a big white house.', ['Elle', 'a', 'une', 'grande', 'maison', 'blanche'], ['blanc', 'Maison is feminine, so it\'s blanc<b>he</b>. And colours go after the noun.'], ['est', '<b>She has</b> is elle a. Elle est means "she is".']],
      ['If it is sunny, we will go to the park.', ["S'il", 'fait', 'beau,', 'on', 'ira', 'au parc'], ['est', 'Weather uses <b>faire</b>: il fait beau.'], ['va', 'After "if + present" use the future: on <b>ira</b>.']],
      ['I get up at seven o\'clock every day.', ['Je', 'me lève', 'à', 'sept heures', 'tous les jours'], ['lève', 'It\'s reflexive, you get <b>yourself</b> up: je me lève.'], ['tout le jour', '<b>Every day</b> is tous les jours. Tout le jour isn\'t it.']],
      ['There are lots of shops in my town.', ['Il y a', 'beaucoup', 'de', 'magasins', 'dans', 'ma ville'], ['des', 'After beaucoup it\'s always <b>de</b>: beaucoup de magasins.'], ['Ils sont', '<b>There are</b> is il y a.']],
      ['My brother is taller than me.', ['Mon', 'frère', 'est', 'plus', 'grand', 'que', 'moi'], ['de', '<b>Than</b> is que: plus grand que moi.'], ['je', 'After que you need the strong form: <b>moi</b>.']],
    ];
    const cell = 30; let bag = []; Object.assign(g, { tick: 0 });
    const cols = () => Math.floor(W / cell), rows = () => Math.floor(H / cell);
    const wid = (w) => { c2.font = '700 15px Flex,Segoe UI'; return Math.max(1, Math.ceil((c2.measureText(w).width + 14) / cell)); };
    const place = (w, kind, why) => { const n = Math.min(wid(w), cols() - 1); for (let k = 0; k < 160; k++) { const x = ri(0, cols() - n), y = ri(0, rows() - 1), pad = k < 110 ? 1 : 0; if (g.words.some((o) => Math.abs(o.y - y) <= (k < 60 ? 1 : 0) && x < o.x + o.n + pad && o.x < x + n + pad)) continue; if (g.body.some((b) => b[1] === y && b[0] >= x - 1 && b[0] <= x + n)) continue; const hd = g.body[0]; if (k < 120 && Math.abs(hd[1] - y) < 2 && Math.abs(hd[0] - x) < 5 + n) continue; g.words.push({ w, x, y, n, kind, why }); return; } };
    const fill = () => { const next = g.s[1][g.i], on = new Set(g.words.map((o) => o.w)); if (!on.has(next)) place(next, 0); for (const w of g.s[1].slice(g.i + 1, g.i + 3)) if (!on.has(w)) place(w, 0); for (const d of g.s.slice(2)) if (!on.has(d[0]) && !d.eaten) place(d[0], 1, d[1]); };
    const line = () => (q('.aq').innerHTML = `${g.s[0]}<span class="fr">${g.s[1].map((w, i) => (i < g.i ? w : '<i></i>')).join(' ')}</span>`);
    const next = () => { if (!bag.length) bag = shuf(S1); g.s = bag.pop().map((x) => (Array.isArray(x) ? x.slice() : x)); g.i = 0; g.words = []; line(); fill(); };
    const reset = () => { const y = Math.floor(rows() / 2); g.body = [[2, y], [1, y], [0, y]]; g.dir = [1, 0]; g.nd = [1, 0]; };
    g.fit = () => { if (!g.body) return; for (const b of g.body) { b[0] %= cols(); b[1] %= rows(); } g.words = []; fill(); }; reset(); next();
    const turn = (x, y) => { if (x === -g.dir[0] && y === -g.dir[1]) return; g.nd = [x, y]; };
    g.key = (k) => { const d = { arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0], arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1] }[k]; if (d) turn(...d); };
    g.down = (x, y) => { g.p = [x, y]; g.sw = 0; }; g.move = (x, y, b) => { if (!g.p || !b) return; const dx = x - g.p[0], dy = y - g.p[1]; if (Math.hypot(dx, dy) > 16) { Math.abs(dx) > Math.abs(dy) ? turn(Math.sign(dx), 0) : turn(0, Math.sign(dy)); g.p = [x, y]; g.sw = 1; } };
    g.up = (x, y) => { if (g.p && !g.sw) { const h = g.body[0], dx = x - (h[0] + .5) * cell, dy = y - (h[1] + .5) * cell; g.dir[0] ? turn(0, Math.sign(dy) || 1) : turn(Math.sign(dx) || 1, 0); } g.p = null; };
    g.hud = () => g.score;
    g.step = () => { if (++g.tick < Math.max(10, 17 - g.score * .8)) return; g.tick = 0; g.dir = g.nd; const h = [(g.body[0][0] + g.dir[0] + cols()) % cols(), (g.body[0][1] + g.dir[1] + rows()) % rows()]; g.body.unshift(h); if (g.body.length > 4 + Math.min(8, g.score * 2 + Math.floor(g.i / 2))) g.body.pop();
      const w = g.words.find((o) => o.y === h[1] && h[0] >= o.x && h[0] < o.x + o.n); if (!w) return; const want = g.s[1][g.i];
      if (w.w === want) { g.words = g.words.filter((o) => o !== w); g.i++; line(); burst((h[0] + .5) * cell, (h[1] + .5) * cell); if (g.i >= g.s[1].length) { const f = g.s[1].join(' '); right(`<b>${f}</b>`); g.okT = 170; try { if (!(S.ui && S.ui.quiet) && G.frSay) G.frSay(f); } catch (e) { /* fine */ } g.words = []; next(); } else { G.sfx('ok'); fill(); } return; }
      g.words = g.words.filter((o) => o !== w); if (w.kind) for (const d of g.s.slice(2)) if (d[0] === w.w) d.eaten = 1;
      wrong(w.kind ? w.why : `Not yet. <b>${w.w}</b> comes later. Next is <b>${want}</b>.`, w.kind ? [g.s[1].join(' ') + '.', w.why] : [g.s[1].join(' ') + '.', g.s[0]], () => fill()); };
    g.draw = (c) => { const X = cols() * cell, Y = rows() * cell; c.save(); c.translate((W - X) / 2, 0); for (let i = 0; i < cols(); i++) for (let j = 0; j < rows(); j++) if ((i + j) % 2) rr(c, i * cell, j * cell, cell, cell, 4, 'rgba(255,255,255,.22)');
      for (const o of g.words) { rr(c, o.x * cell + 2, o.y * cell + 2, o.n * cell - 4, cell - 4, 9, '#fff'); let s = 15; c.font = `700 ${s}px Flex,Segoe UI`; while (c.measureText(o.w).width > o.n * cell - 10 && s > 10) c.font = `700 ${--s}px Flex,Segoe UI`; txt(c, o.w, (o.x + o.n / 2) * cell, o.y * cell + 20, s, '#2a2238'); }
      for (let i = g.body.length - 1; i >= 0; i--) { const [x, y] = g.body[i]; rr(c, x * cell + 2, y * cell + 2, cell - 4, cell - 4, i ? 9 : 12, i ? (i % 2 ? '#3f8f2b' : '#4ba035') : '#2f7a1e'); if (!i) for (const s of [-1, 1]) { const ex = (x + .5) * cell + g.dir[0] * 5 + (g.dir[1] ? s * 6 : 0), ey = (y + .5) * cell + g.dir[1] * 5 + (g.dir[0] ? s * 6 : 0); c.fillStyle = '#fff'; c.beginPath(); c.arc(ex, ey, 4, 0, 7); c.fill(); c.fillStyle = '#2a2238'; c.beginPath(); c.arc(ex + g.dir[0] * 1.5, ey + g.dir[1] * 1.5, 2, 0, 7); c.fill(); } } c.restore(); };
  },
  claw(g) {
    const ION = window.Y7 ? Y7.CLAW.ION : { Na: ['Na⁺', 1, 'Sodium'], K: ['K⁺', 1, 'Potassium'], Li: ['Li⁺', 1, 'Lithium'], Mg: ['Mg²⁺', 2, 'Magnesium'], Ca: ['Ca²⁺', 2, 'Calcium'], Al: ['Al³⁺', 3, 'Aluminium'], Fe2: ['Fe²⁺', 2, 'Iron(II)'], Fe3: ['Fe³⁺', 3, 'Iron(III)'], Cu: ['Cu²⁺', 2, 'Copper(II)'], NH4: ['NH₄⁺', 1, 'Ammonium'], Cl: ['Cl⁻', -1, 'Chloride'], Br: ['Br⁻', -1, 'Bromide'], O: ['O²⁻', -2, 'Oxide'], S: ['S²⁻', -2, 'Sulfide'], OH: ['OH⁻', -1, 'Hydroxide'], NO3: ['NO₃⁻', -1, 'Nitrate'], SO4: ['SO₄²⁻', -2, 'Sulfate'], CO3: ['CO₃²⁻', -2, 'Carbonate'] };
    const C1 = window.Y7 ? Y7.CLAW.C1 : [['sodium chloride', 'NaCl', 'Na', 1, 'Cl', 1], ['magnesium oxide', 'MgO', 'Mg', 1, 'O', 1], ['calcium chloride', 'CaCl₂', 'Ca', 1, 'Cl', 2], ['sodium oxide', 'Na₂O', 'Na', 2, 'O', 1], ['magnesium bromide', 'MgBr₂', 'Mg', 1, 'Br', 2], ['lithium sulfide', 'Li₂S', 'Li', 2, 'S', 1], ['potassium bromide', 'KBr', 'K', 1, 'Br', 1]];
    const C2 = window.Y7 ? Y7.CLAW.C2 : [['aluminium chloride', 'AlCl₃', 'Al', 1, 'Cl', 3], ['copper(II) sulfate', 'CuSO₄', 'Cu', 1, 'SO4', 1], ['sodium carbonate', 'Na₂CO₃', 'Na', 2, 'CO3', 1], ['calcium hydroxide', 'Ca(OH)₂', 'Ca', 1, 'OH', 2], ['iron(III) chloride', 'FeCl₃', 'Fe3', 1, 'Cl', 3], ['iron(II) chloride', 'FeCl₂', 'Fe2', 1, 'Cl', 2], ['magnesium nitrate', 'Mg(NO₃)₂', 'Mg', 1, 'NO3', 2], ['aluminium oxide', 'Al₂O₃', 'Al', 2, 'O', 3], ['ammonium sulfate', '(NH₄)₂SO₄', 'NH4', 2, 'SO4', 1], ['iron(III) oxide', 'Fe₂O₃', 'Fe3', 2, 'O', 3], ['potassium sulfate', 'K₂SO₄', 'K', 2, 'SO4', 1]];
    const TRAP = window.Y7 ? Y7.CLAW.TRAP : { Na: ['Fe2', 'K'], K: ['Na', 'Ca'], Li: ['Na', 'Mg'], Mg: ['Na', 'Ca'], Ca: ['K', 'Mg'], Al: ['Mg', 'Fe3'], Fe2: ['Fe3', 'Cu'], Fe3: ['Fe2', 'Al'], Cu: ['Fe2', 'Ca'], NH4: ['NO3', 'Na'], Cl: ['Br', 'O'], Br: ['Cl', 'S'], O: ['OH', 'S'], S: ['SO4', 'O'], OH: ['O', 'NO3'], NO3: ['NH4', 'CO3'], SO4: ['S', 'CO3'], CO3: ['O', 'SO4'] };
    let bag = [], b2 = []; Object.assign(g, { time: 75 * 60, x: W / 2, st: 'move', y: 0, hud: () => g.score });
    const next = () => { let m; if (g.score < 3) { if (!bag.length) bag = shuf(C1); m = bag.pop(); } else { if (!b2.length) b2 = shuf(C2); m = b2.pop(); } g.m = m; g.got = { [m[2]]: 0, [m[4]]: 0 };
      const L = [...Array(m[3]).fill(m[2]), ...Array(m[5]).fill(m[4])]; const T = shuf([...TRAP[m[2]], ...TRAP[m[4]], m[3] < 2 ? m[2] : null, m[5] < 3 ? m[4] : null].filter((v) => v && ION[v])); while (L.length < 9 && T.length) L.push(T.pop()); g.b = shuf(L).map((k, i) => ({ k, i, n: 0 })); g.nb = g.b.length; q('.aq').innerHTML = `Make <b>${m[0]}</b>`; tray(); };
    const tray = () => { const m = g.m, s = [m[2], m[4]].flatMap((k) => Array(g.got[k]).fill(k)), sum = s.reduce((a, k) => a + ION[k][1], 0); q('.ac').className = 'ac tray'; q('.ac').innerHTML = `<div>${s.length ? s.map((k) => `<span class="${ION[k][1] > 0 ? 'pos' : 'neg'}">${ION[k][0]}</span>`).join('') : '<em>Your tray is empty</em>'}</div>${window.Y7 ? '' : `<b>Charge: ${sum > 0 ? '+' + sum : sum < 0 ? '−' + -sum : '0'}</b>`}`; };
    const bp = (b) => [12 + (W - 24) / g.nb * (b.i + .5), H - 34 - (b.i % 2) * 34]; const rad = () => Math.min(25, W / g.nb * .62);
    const drop = () => { if (g.st === 'move') { g.st = 'down'; g.hit = null; } };
    g.down = (x, y) => { if (g.st !== 'move') return; let b = null, bd = 60; for (const o of g.b) { const p = bp(o), d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; b = o; } } if (b) g.aim = b; }; g.key = (k) => { if (k === ' ' || k === 'arrowdown' || k === 'enter') drop(); }; g.fit = () => { g.x = Math.min(g.x, W - 20); }; next();
    const check = (k) => { const m = g.m, nd = { [m[2]]: m[3], [m[4]]: m[5] }, [sy, , nm] = ION[k], p = ION[m[2]], n = ION[m[4]], f = `${m[3]} × ${p[0]} and ${m[5]} × ${n[0]}${window.Y7 ? '' : ' cancel out'}, so it's <b>${m[1]}</b>.`;
      if (!nd[k]) { g.time -= 180; return wrong(`<b>${sy}</b> is ${nm.toLowerCase()}, not in ${m[0]}. You need <b>${p[0]}</b> and <b>${n[0]}</b>.`, [m[0], `is ${m[1]}. ${p[0]} and ${n[0]}.`], null); }
      if (g.got[k] >= nd[k]) { g.time -= 180; return wrong(`Too many <b>${sy}</b>. ${f}`, [m[0], `is ${m[1]}. ${f.split(', so')[0]}.`], null); }
      g.got[k]++; tray(); if (g.got[m[2]] === m[3] && g.got[m[4]] === m[5]) { g.time = Math.min(90 * 60, g.time + 60 * 7); burst(W / 2, 60); right(`<b>${m[1]}</b> done. ${window.Y7 ? `${m[3]} ${p[0]} and ${m[5]} ${n[0]}.` : `+${p[1] * m[3]} and −${-n[1] * m[5]} make 0.`}`); g.okT = 130; next(); } else G.sfx('ok'); };
    g.step = () => { g.time--; if (g.time <= 0) return end(); if (g.st === 'move') { if (K.arrowleft || K.a) { g.x -= 4.4; g.aim = null; } if (K.arrowright || K.d) { g.x += 4.4; g.aim = null; } if (g.aim) { const d = bp(g.aim)[0] - g.x; g.x += Math.max(-9, Math.min(9, d)); if (Math.abs(d) < 1) { g.aim = null; drop(); } } g.x = Math.max(16, Math.min(W - 16, g.x)); }
      if (g.st === 'down') { g.y += 7; let b = null, bd = W / g.nb * .55; for (const o of g.b) { const d = Math.abs(bp(o)[0] - g.x); if (d < bd) { bd = d; b = o; } } const lim = b ? bp(b)[1] - rad() - 44 : H - 74; if (g.y >= lim) { g.y = lim; g.hit = b; g.st = 'up'; } }
      if (g.st === 'up') { g.y -= 7; if (g.y <= 0) { g.y = 0; g.st = 'move'; const b = g.hit; g.hit = null; if (b) { g.b = g.b.filter((o) => o !== b); check(b.k); if (g && g.hold > 0) g.b.push(b); } } } };
    g.draw = (c) => { rr(c, 6, 4, W - 12, H - 8, 18, 'rgba(255,255,255,.45)'); rr(c, 14, 10, W - 28, 8, 4, '#fff'); const p = Math.max(0, g.time / (90 * 60)); rr(c, 14, 10, (W - 28) * p, 8, 4, p < .2 ? '#E8637A' : '#5FAE45'); rr(c, 14, H - 14, W - 28, 8, 4, '#BE4860');
      const r = rad(), ball = (k, x, y) => { c.fillStyle = ION[k][1] > 0 ? '#FFD95A' : '#7cc8f2'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.arc(x - r * .35, y - r * .42, r * .2, 0, 7); c.fill(); let s = 15; c.font = `700 ${s}px Flex,Segoe UI`; while (c.measureText(ION[k][0]).width > r * 1.75 && s > 9) c.font = `700 ${--s}px Flex,Segoe UI`; txt(c, ION[k][0], x, y + 5, s, '#2a2238'); };
      for (const b of [...g.b].sort((a, b) => b.i % 2 - a.i % 2)) if (b !== g.hit) ball(b.k, ...bp(b)); const y = 26 + g.y; rr(c, g.x - 2, 18, 4, y - 14, 2, '#6b6480'); rr(c, g.x - 13, y, 26, 11, 5, '#4d4663'); const o = g.st === 'up' && g.hit ? 13 : 20; c.strokeStyle = '#4d4663'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(g.x + s * 9, y + 9); c.quadraticCurveTo(g.x + s * (o + 4), y + 20, g.x + s * (o - 5), y + 34); } if (g.hit) ball(g.hit.k, g.x, y + 18 + r); c.strokeStyle = '#4d4663'; c.lineWidth = 5; c.stroke(); };
  },
  whack(g) {
    const R = window.Y7 ? Y7.R : [
      ['Bonk the <b>hardwoods</b>', { Oak: 1, Beech: 1, Ash: 1, Mahogany: 1, Balsa: 1, Birch: 1 }, { Pine: 'Pine is a softwood, it\'s an evergreen conifer.', Spruce: 'Spruce is a softwood.', Cedar: 'Cedar is a softwood, even though it lasts outside.', Larch: 'Larch is a softwood. It\'s a conifer that drops its needles.', MDF: 'MDF is a manufactured board, made from wood fibres and glue.' }, 'is a hardwood, from a broad-leaved tree'],
      ['Bonk the <b>manufactured boards</b>', { MDF: 1, Plywood: 1, Chipboard: 1, Hardboard: 1, Blockboard: 1 }, { Oak: 'Oak is a natural hardwood.', Pine: 'Pine is a natural softwood.', Balsa: 'Balsa is a natural hardwood, a very light one.', Ash: 'Ash is a natural hardwood.', Cedar: 'Cedar is a natural softwood.' }, 'is a manufactured board'],
      ['Bonk the <b>prime numbers</b>', { 2: 1, 13: 1, 17: 1, 23: 1, 29: 1, 31: 1, 37: 1, 41: 1, 53: 1 }, { 1: '1 isn\'t prime, it only has one factor.', 9: '9 = 3 × 3', 15: '15 = 3 × 5', 21: '21 = 3 × 7', 27: '27 = 3 × 9', 39: '39 = 3 × 13', 49: '49 = 7 × 7', 51: '51 = 3 × 17. Sneaky one.', 57: '57 = 3 × 19. Sneaky one.' }, 'is prime'],
      ['Bonk the verbs that take <b>être</b> in the past', { aller: 1, venir: 1, partir: 1, arriver: 1, sortir: 1, rester: 1, tomber: 1, naître: 1 }, { manger: 'J\'ai mangé. Manger takes avoir.', courir: 'J\'ai couru. Courir takes avoir, even though it\'s moving.', voyager: 'J\'ai voyagé. Voyager takes avoir, even though it\'s moving.', finir: 'J\'ai fini. Finir takes avoir.', visiter: 'J\'ai visité. Visiter takes avoir.', dormir: 'J\'ai dormi. Dormir takes avoir.' }, 'takes être'],
      ['Bonk the <b>feminine</b> nouns', { maison: 1, plage: 1, voiture: 1, eau: 1, main: 1, fleur: 1, ville: 1, télévision: 1 }, { collège: 'Le collège, masculine.', musée: 'Le musée, masculine, even though it ends in ée.', problème: 'Le problème, masculine.', silence: 'Le silence, masculine, even though it ends in ce.', village: 'Le village, masculine.', parc: 'Le parc, masculine.' }, 'is feminine'],
      ['Bonk the <b>alkali metals</b> (Group 1)', { Lithium: 1, Sodium: 1, Potassium: 1, Rubidium: 1, Caesium: 1 }, { Magnesium: 'Magnesium is in Group 2.', Calcium: 'Calcium is in Group 2.', Chlorine: 'Chlorine is a halogen, Group 7.', Aluminium: 'Aluminium is in Group 3.', Helium: 'Helium is a noble gas, Group 0.', Iron: 'Iron is a transition metal.' }, 'is in Group 1'],
      ['Bonk the <b>vectors</b> (size and direction)', { Force: 1, Velocity: 1, Weight: 1, Momentum: 1, Displacement: 1, Acceleration: 1 }, { Speed: 'Speed has no direction. Velocity does.', Mass: 'Mass has no direction. Weight does.', Distance: 'Distance has no direction. Displacement does.', Energy: 'Energy has no direction, it\'s a scalar.', Time: 'Time is a scalar.', Temperature: 'Temperature is a scalar.' }, 'is a vector'],
      ['Bonk what you find in an <b>animal cell</b>', { Nucleus: 1, Ribosomes: 1, Mitochondria: 1, Cytoplasm: 1, Membrane: 1 }, { Chloroplast: 'Chloroplasts are only in plant cells and algae.', 'Cell wall': 'Animal cells have a membrane but no wall.', Vacuole: 'The big permanent vacuole is a plant cell thing.', Plasmid: 'Plasmids are in bacteria.' }, 'is in an animal cell'],
      ['Bonk the landforms made by <b>deposition</b>', { Beach: 1, Spit: 1, Bar: 1, Tombolo: 1, 'Sand dune': 1, 'Salt marsh': 1 }, { Stack: 'A stack is left behind by erosion.', Arch: 'An arch is cut through by erosion.', Cave: 'A cave is worn out by erosion.', Headland: 'A headland is hard rock that erodes slowly.', Stump: 'A stump is a stack that eroded and fell.' }, 'is made by deposition'],
      ['Bonk the <b>irrational</b> numbers', { '√2': 1, 'π': 1, '√5': 1, '√7': 1, '√10': 1, '2π': 1 }, { '√9': '√9 = 3, so it\'s rational.', '√16': '√16 = 4, so it\'s rational.', '1/3': '1/3 is a fraction, so it\'s rational.', '0.3̇': '0.3 recurring is 1/3, so it\'s rational.', '22/7': '22/7 is a fraction. It\'s only close to π.', '√0.25': '√0.25 = 0.5, so it\'s rational.' }, 'is irrational'],
    ];
    let bag = []; Object.assign(g, { h: [], rt: 0, card: 0, n: 0, hud: () => g.score });
    const grid = () => { const wide = W / H > 1.25; return [wide ? 4 : 3, wide ? 2 : 3]; };
    const rule = () => { if (!bag.length) bag = shuf(R); g.r = bag.pop(); g.n++; g.rt = 60 * 15; g.card = 95; q('.aq').innerHTML = g.r[0]; g.inn = []; g.out = []; const [a, b] = grid(); g.h = Array(a * b).fill(0).map(() => ({ up: 0, wait: ri(10, 70) })); };
    const cell = (i) => { const [a, b] = grid(), w = W / a, h = H / b; return [w * (i % a + .5), h * (Math.floor(i / a) + 1) - h * .2, w, h]; };
    g.fit = () => { const [a, b] = grid(); g.h = Array(a * b).fill(0).map(() => ({ up: 0, wait: ri(10, 60) })); }; rule();
    const hit = (i) => { const o = g.h[i]; if (!o || !o.w || o.done || g.card > 0) return; o.done = 1; o.t = 22; const why = g.r[2][o.w]; if (!why) { o.good = 1; const [x, y, , h] = cell(i); burst(x, y - h * .5); right(null); } else { o.bad = 1; wrong(`<b>${o.w}</b>? ${why}`, [o.w + ':', why], () => { o.t = 1; }); } };
    g.down = (x, y) => { const [a, b] = grid(); hit(Math.floor(x / (W / a)) + Math.floor(y / (H / b)) * a); }; g.key = (k) => { if (/^[1-9]$/.test(k)) hit(+k - 1); };
    g.step = () => { if (g.card > 0) { g.card--; return; } if (--g.rt <= 0) return rule(); const live = Math.max(80, 165 - g.n * 9 - g.score * .5), mx = Math.min(4, 2 + Math.floor(g.n / 2)); let up = g.h.filter((o) => o.w).length;
      for (const o of g.h) { if (!o.w) { if (--o.wait <= 0) { if (up >= mx) { o.wait = 14; continue; } const good = Math.random() < .55, used = new Set(g.h.map((z) => z.w)); const key = good ? 'inn' : 'out'; if (!g[key].length) g[key] = shuf(Object.keys(good ? g.r[1] : g.r[2])); const w = g[key].pop(); if (used.has(w)) { o.wait = 12; continue; } Object.assign(o, { w, t: live, l: live, done: 0, good: 0, bad: 0, isGood: good }); up++; } } else { o.t--; const k = o.l - o.t; o.up += ((o.t > 10 && !o.good ? 1 : 0) - o.up) * .22; if (o.t <= 0) { if (o.isGood && !o.done) g.miss.push([o.w, 'got away. It ' + g.r[3] + '.']); o.w = ''; o.up = 0; o.wait = ri(14, 60); } } } };
    g.draw = (c) => { for (let i = 0; i < g.h.length; i++) { const o = g.h[i], [x, y, w, h] = cell(i), rx = Math.min(w * .42, 62), ry = Math.min(h * .13, 15); c.fillStyle = '#8a4517'; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill();
      if (o.w || o.up > .02) { const mh = Math.min(h * .72, 92), mw = Math.min(rx * 1.24, mh * .85), top = y - mh * o.up; c.save(); c.beginPath(); c.rect(x - w / 2, y - h, w, h); c.ellipse(x, y, rx, ry, 0, 0, 7); c.clip(); rr(c, x - mw / 2, top, mw, mh + 24, mw / 2, o.bad ? '#b95a4a' : '#8d6a56'); if (o.up > .02) { c.fillStyle = '#54296f'; c.fillRect(x - mw / 2, top + mh * .62, mw, mh); c.fillStyle = '#FFCB05'; c.fillRect(x - 1.5, top + mh * .62, 3, mh); c.beginPath(); c.arc(x - mw * .3, top + mh * .9, 3.5, 0, 7); c.fill(); } rr(c, x - mw * .3, top + mh * .3, mw * .6, mh * .26, mw * .13, '#c9a48d'); c.fillStyle = '#2a2238'; for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * mw * .17, top + mh * .22, 3, 0, 7); c.fill(); } rr(c, x - 5, top + mh * .31, 10, 7, 3.500, '#e77f8f');
        const sw = Math.min(w - 6, 124), sy = top + mh * .5; rr(c, x - sw / 2, sy, sw, 27, 9, o.good ? '#8FD16A' : o.bad ? '#F2A6B8' : '#fff'); let s = 17; c.font = `700 ${s}px Flex,Segoe UI`; while (c.measureText(o.w || '').width > sw - 10 && s > 10) c.font = `700 ${--s}px Flex,Segoe UI`; txt(c, o.w || '', x, sy + 13.500 + s * .35, s, '#2a2238'); c.restore(); }
      if (!document.body.classList.contains('touch')) txt(c, String(i + 1), x, y + ry + 13, 12, 'rgba(255,255,255,.9)'); }
      if (g.card > 0) { const t = g.r[0].replace(/<\/?b>/g, ''); c.fillStyle = 'rgba(42,34,56,.35)'; c.fillRect(-300, 0, W + 600, H); rr(c, W / 2 - 160, H / 2 - 42, 320, 84, 20, '#fff'); let s = 21; c.font = `700 ${s}px Flex,Segoe UI`; while (c.measureText(t).width > 290 && s > 12) c.font = `700 ${--s}px Flex,Segoe UI`; txt(c, t, W / 2, H / 2 - 3, s, '#6E2585'); txt(c, g.n > 1 ? 'New rule!' : 'Get ready', W / 2, H / 2 + 24, 15, '#665a73', 600); } };
  },
};
const kit = { GAMES, INTRO, HOW, SIZE, q, rr, txt, pick, ri, shuf, near, hud, wrong, right, end, burst, size, K, get W() { return W; }, get H() { return H; }, get SC() { return SC; }, get ox() { return size.ox; } };
const visit = () => { if (S.plots.arcadeDone) return inRoom('arcade'); G.go(G.ISL, 1530, 1335); G.toast('Rosa is building the arcade here. Give her gems for materials'); };
window.ARC = { kit, crowns, visit, draw, wall, use, talk, did, sync, intro, start, hide, job, jobPanel, QUICK, GCSE, tables, get g() { return g; }, A, J, M };
if (location.hash === '#arcade') setTimeout(() => { if (S.plots.arcadeDone) { G.close(); inRoom('arcade'); } }, 900);
sync();
})();
