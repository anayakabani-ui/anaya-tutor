/* mPower arcade, part 4 (30 Dec 2026, Salman Kabani): the second branch and its portal. Year 10 and Year 7.
   Once four machines are open, Mr Jingle says you've been a great help and a portal goes in. Rosa's big sister Lola
   (she runs the funfair on Scienceland) gives them the empty patch by the big wheel. The three games from arcade3.js live there.
   How each one opens: Blue's Leap straight away. Cloud Climb when you score 6 on Leap. Puff Up when you catch a Puff cloudfish (that's Gulp).
   Year 10 can also walk in from Scienceland. Year 7 has no big Scienceland, so the portal is the way in for her.
   Ways in: ARC.branch() and ARC.portal(). Both ask DAILY.shut('arcade') first. Saves: S.arc.j.b (story step) and S.arc.j.bf (fish count when Gulp's job started). */
(() => {
const G = window.__G; if (!G || !window.ARC || !ARC.kit || !ARC.kit.GAMES.leap) return;
const S = G.S, A = ARC.A, J = ARC.J, M = ARC.M, Y7 = window.COURSE === 7, say = G.say, close = G.close;
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const NEED = 3, LEAP = 6, FISH = 'Puff cloudfish';
// Mr Jingle's room is drawn in perspective (index.html maps every room's 900 by 620 plan the same way), so the portal goes through the same sums
const RQ = { B: [250, 215], R: [930, 415], L: [-10, 440] }; RQ.F = [RQ.R[0] + RQ.L[0] - RQ.B[0], RQ.R[1] + RQ.L[1] - RQ.B[1]];
const RP = (u, v) => { const { B, R, L, F } = RQ; return [B[0] + u * (R[0] - B[0]) + v * (L[0] - B[0]) + u * v * (F[0] - R[0] - L[0] + B[0]), B[1] + u * (R[1] - B[1]) + v * (L[1] - B[1]) + u * v * (F[1] - R[1] - L[1] + B[1])]; };
const iso = (x, y) => RP(.05 + Math.max(0, Math.min(1, (x - 40) / 820)) * .9, .07 + Math.max(0, Math.min(1, (y - 192) / 413)) * .86);
const PORTAL = iso(850, 300), SITE = [-1780, 520], DOOR = [-1780, 560];
const lola = () => !Y7 && !!(G.CH.lola && window.SCILAND);
const sci = () => (window.SCILAND && SCILAND.isle) || null;
const ready = () => J.b >= 3, isOpen = (id) => !!A.open[id];
const fishes = () => (S.fish && S.fish[FISH]) || 0;
const save = () => G.save();

// ===== the machines' names, signs and screens =====
Object.assign(M.leap, { tag: 'LEAP' }); Object.assign(M.climb, { tag: 'CLIMB', sheet: 'NOT SAFE YET' }); Object.assign(M.puff, { tag: 'PUFF UP', sheet: 'NO FISH YET' });
const rr = (c, x, y, w, h, r, f) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = f; c.fill(); };
const dot = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
function screen(c, id, t) { // inside the 58 by 44 screen, centred on 0,0
  if (id === 'leap') { rr(c, -29, 10, 20, 12, 2, '#5FAE45'); rr(c, 11, 10, 18, 12, 2, '#5FAE45'); for (let i = 0; i < 3; i++) rr(c, -8 + i * 1, 6 - i * 9, 14, 3, 1.5, i === 1 ? '#FFCB05' : '#fff'); const k = (t % 80) / 80, x = -20 + k * 26, y = 4 - Math.sin(k * Math.PI) * 16; dot(c, x, y, 4, '#5FB3E8'); }
  if (id === 'climb') { const o = (t / 3) % 14; for (let i = 0; i < 4; i++) { const y = -16 + i * 14 + o - 14; rr(c, (i % 2 ? 4 : -22), y, 18, 5, 2.5, '#fff'); } dot(c, -2 + Math.sin(t / 20) * 10, 12, 4, '#F2A33C'); }
  if (id === 'puff') { for (const [x, g] of [[-10, -4], [18, 8]]) { const xx = ((x - t / 3) % 70 + 70) % 70 - 35; rr(c, xx - 4, -22, 8, 22 + g - 8, 2, '#E8637A'); rr(c, xx - 4, g + 8, 8, 30, 2, '#E8637A'); } dot(c, -14, Math.sin(t / 14) * 6, 5, '#FFCB05'); dot(c, -12, Math.sin(t / 14) * 6 - 1, 1.3, '#2a2238'); }
}

// ===== a portal: the gold ring we already have, with a swirl inside =====
{ const i = new Image(); i.src = 'img/pi_ring.webp'; G.IM.pi_ring = G.IM.pi_ring || i; }
function portalArt(c, x, y, t, s = 1) {
  const R = 62 * s, cy = y - R - 10 * s; c.save();
  c.fillStyle = 'rgba(20,8,40,.25)'; c.beginPath(); c.ellipse(x, y, 52 * s, 12 * s, 0, 0, 7); c.fill();
  c.beginPath(); c.ellipse(x, cy, R * .86, R * .92, 0, 0, 7); c.save(); c.clip();
  const g = c.createRadialGradient(x, cy, 4, x, cy, R); g.addColorStop(0, '#fff3b0'); g.addColorStop(.35, '#BDABCC'); g.addColorStop(1, '#6E2585'); c.fillStyle = g; c.fillRect(x - R, cy - R, R * 2, R * 2);
  c.lineWidth = 7 * s; c.lineCap = 'round'; for (let i = 0; i < 4; i++) { const a = t / 40 + i * Math.PI / 2; c.strokeStyle = i % 2 ? 'rgba(255,203,5,.7)' : 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(x, cy, R * (.3 + i * .14), a, a + 1.6); c.stroke(); }
  c.restore();
  const im = G.IM.pi_ring; if (im && im.naturalWidth) c.drawImage(im, x - R * 1.02, cy - R * 1.08, R * 2.04, R * 2.16); else { c.strokeStyle = '#c8902f'; c.lineWidth = 9 * s; c.beginPath(); c.ellipse(x, cy, R * .92, R * .98, 0, 0, 7); c.stroke(); }
  for (let i = 0; i < 5; i++) { const a = t / 30 + i * 1.26, r = R * 1.1; dot(c, x + Math.cos(a) * r, cy + Math.sin(a) * r * 1.05, 3 * s * (1 + Math.sin(t / 9 + i) * .4), '#FFCB05'); }
  c.restore();
}

// ===== the branch: its own room =====
const F = (s, x, y, sh, cw, cd) => ({ s, x, y, sh: sh * 1.25, cw: cw * 1.15, cd });
const MACH = [['leap', 245, 228], ['climb', 450, 222], ['puff', 655, 228]];
const furn = [...MACH.map(([a, x, y]) => ({ k: 'arc', arc: a, x, y, cw: 52, cd: 40 })), { x: 110, y: 430, cw: 44, cd: 26, sh: 150, after: (c, t) => portalArt(c, 110, 430, t) }, F('cplant', 830, 560, 80, 20, 20), F('plant', 70, 565, 70, 18, 18), F('beanbag', 700, 500, 55, 35, 25), F('beanbag', 790, 455, 55, 35, 25)];
const spots = [...MACH.map(([a, x, y]) => ({ id: 'b:' + a, x, y: y + 22, name: M[a].n, go: () => use(a) })), ];
const R = { id: 'arcb', w: 900, h: 620, title: 'The arcade, second branch', floor: '#57458c', wall: '#43326f', furn, npcs: [], spots,
  doors: [{ id: 'out', x: 450, y: 600, name: Y7 ? 'Go outside' : 'Go out onto Scienceland', go: () => out() }, { id: 'portal', x: 110, y: 452, name: 'Portal back to Mr Jingle', go: () => portal() }],
  blocked(x, y) { if (x < 40 || x > 860 || y < 192 || y > 605) return true; if (y > 590 && Math.abs(x - 450) > 40) return true; for (const f of R.furn) if (f.cw && Math.abs(x - f.x) < f.cw && y > f.y - f.cd && y < f.y + 6) return true; return false; },
  arcwall(c, on, m1, t) { const p = on(.87); c.save(); c.transform(1, m1, 0, 1, p[0], p[1] - 176); rr(c, -128, -21, 256, 38, 14, '#FFCB05'); c.font = '700 19px Flex,Segoe UI'; c.textAlign = 'center'; c.fillStyle = '#571a6b'; c.fillText("MR JINGLE'S, BRANCH 2", 0, 6); c.restore(); for (let i = 0; i < 15; i++) { const q = on(.03 + i * .067); dot(c, q[0], q[1] - 14, 4, (i + Math.floor(t / 24)) % 3 ? '#8b6bb0' : '#FFE27A'); } } };
G.ROOMS.arcb = R; if (G.WALLS && G.WALLS.arcade) G.WALLS.arcb = G.WALLS.arcade;
// Gulp sits on top of his machine once he's arrived
furn.push({ x: 655, y: 229, after: (c, t) => { if (!isOpen('puff')) return; const im = G.IM.f_puff; if (im && im.naturalWidth) { const h = 46, w = im.naturalWidth * h / im.naturalHeight; c.drawImage(im, 655 - w / 2, 229 - 172 - h + Math.sin(t / 16) * 4, w, h); } } });

// ===== the portal in Mr Jingle's room, once it's in =====
let placed = 0;
function place() { if (placed || !ready()) return; const RA = G.ROOMS.arcade; if (!RA) return; placed = 1;
  RA.furn.push({ x: PORTAL[0], y: PORTAL[1], cw: 44, cd: 26, sh: 150, after: (c, t) => portalArt(c, PORTAL[0], PORTAL[1], t) });
  RA.doors.push({ id: 'portal', x: PORTAL[0], y: PORTAL[1] + 22, name: 'Portal to the second branch', go: () => portal() }); // a door, not a spot: arcade.js renames every spot after a machine
  const is = sci(); if (is) { is.big.push(['arcade', SITE[0], SITE[1], 270, 130, 64]); is.build(); is.scene.doors.push({ id: 'arcb', x: DOOR[0], y: DOOR[1], name: 'Go in: the arcade, second branch', go: () => branch() }); if (is.scene.places) is.scene.places.arcb = ['The arcade, second branch', DOOR[0], DOOR[1] + 40, 'Three new machines and a portal', 260]; } }

// ===== the ways in and out =====
function shut() { const D = window.DAILY; if (!D || !D.shut || !D.shut('arcade')) return false; if (D.block) D.block('arcade'); else G.toast(D.shut('arcade')); return true; }
function branch() { if (!ready()) { G.sfx('bad'); return G.toast("This bit's still a building site"); } if (shut()) return; close(); G.enter('arcb'); G.sfx('ok'); hello(); }
function portal() { if (!ready()) return; if (G.scene === R) { close(); G.enter('arcade'); G.sfx('ok'); G.confetti && G.confetti(PORTAL[0], PORTAL[1] - 120); return; } if (shut()) return; close(); G.enter('arcb'); G.sfx('ok'); G.confetti && G.confetti(110, 310); hello(); }
function out() { close(); const is = sci(); if (!Y7 && is) return is.go(DOOR[0], DOOR[1] + 40); const d = G.ISL.doors.find((q) => q.id === 'arcade'); G.go(G.ISL, d ? d.x : 1300, d ? d.y + 38 : 1210); }
function hello() { if (J.bh) return; J.bh = 1; save(); setTimeout(() => G.toast(Y7 ? 'Through the portal! The door here opens onto a science island you can\'t sail to yet.' : 'Through the portal! This is Scienceland, right next to the big wheel.'), 400); }

// ===== using a machine in the branch =====
function use(id) { if (isOpen(id)) return ARC.intro(id);
  if (id === 'climb') return say('jingle', 'Safety notice', `Cloud Climb is built, but the safety rail is still in its box. The fitter only signs it off for someone who can land their jumps.\n\nScore ${LEAP} on Blue's Leap. Your best so far is ${A.best.leap || 0}.`, [{ t: "Play Blue's Leap", f: () => { close(); ARC.intro('leap'); } }, { t: 'Later', f: close }]);
  if (id === 'puff') { if (J.bf == null) { J.bf = fishes(); save(); }
    if (fishes() > J.bf) return gulp();
    return say('jingle', 'Puff Up', "Puff Up needs a star, and the star is a fish. A Puff cloudfish, the round grumpy one. They're easy to catch off the dock on your home island.\n\nCatch one, bring him here, and the machine's all his.", [{ t: 'Go fishing', f: () => { close(); out(); } }, { t: 'Later', f: close }]); }
}
function gulp() { opened('puff', "Meet Gulp. He's a Puff cloudfish, he puffs up when he's cross, and he's always cross. Swim him through the gap with the right answer. Mind the coral."); }
function opened(id, line) { A.open[id] = 1; save(); G.sfx('build'); if (G.scene === R) { const f = furn.find((q) => q.arc === id); f && G.confetti && G.confetti(f.x, f.y - 120); } G.toast(M[id].n + ' is open!'); say('jingle', M[id].n, line, [{ t: 'Let me try it', f: () => { close(); ARC.intro(id); } }, { t: 'In a bit', f: close }]); }

// ===== the story =====
function install(line) { J.b = 3; A.open.leap = 1; save(); place(); G.sfx('build'); G.confetti && G.confetti(G.P.x, G.P.y - 90);
  say(Y7 || !lola() ? 'rosa' : 'lola', null, line, [{ t: Y7 || G.scene.id === 'arcade' ? 'Take me through' : 'Show me', f: () => { close(); if (G.scene.id === 'arcade' || Y7) portal(); else branch(); } }, { t: 'Later', f: close }]); }
function jingle() { J.b = 1; save(); say('jingle', null, "Hold on. Before you go.\n\nYou've been a great help. A GREAT help. The machines are busy, people are queuing, and for once I'm not saying \u201cunderstaffed\u201d. So we're opening a second branch! And we're installing a portal right here, so you can step straight through to it.\n\nOne small problem. We haven't got anywhere to put the second branch. Rosa knows everybody. Ask her.", [{ t: "I'll ask Rosa", f: close }]); }
function rosa() { if (lola()) { J.b = 2; save(); return say('rosa', null, "A spot for a second arcade? Easy. My big sister Lola runs the funfair on Scienceland, and there's a patch of empty grass right next to her big wheel.\n\nGo and ask her. Say please, she likes that. And don't mention the drop tower, she's touchy about the drop tower.", [{ t: 'Off to Scienceland', f: () => { close(); SCILAND.visit(); } }, { t: 'Later', f: close }]); }
  install(Y7 ? "A spot? My big sister Lola runs a funfair on a science island. There's empty grass next to her big wheel. Hang on, I'll ring her.\n\n...She says yes! Your boat doesn't go there yet, but who needs a boat? The portal's going in right now." : "A spot? My big sister Lola's got a funfair, there's empty grass by the wheel. I'll ring her.\n\n...She says yes! The portal's going in right now.");
}
function lolaOffer() { install("Rosa sent you? About the arcade? Course you can have it. That patch next to the wheel's been empty since the storm, and an arcade brings people in. People who then go on my wheel.\n\nThe builders are on it now. There. Done. Fastest build on the island, and the portal's already humming."); }
// talking to people: the arcade's own talk goes first, so we get in before it
{ const old = ARC.talk; ARC.talk = (n) => { const id = n && n.id;
  if (id === 'jingle' && G.scene.id === 'arcade' && !J.b && A.st >= NEED) return jingle(), true;
  if (id === 'jingle' && G.scene.id === 'arcade' && J.b === 1) return say('jingle', null, 'Ask Rosa about a spot for the second branch. She knows everybody.', [{ t: 'Going', f: close }]), true;
  if (id === 'rosa' && J.b === 1) return rosa(), true;
  if (id === 'lola' && J.b === 2) return lolaOffer(), true;
  if (id === 'lola' && J.b >= 3 && Math.random() < .5) return say('lola', null, pick(["Your arcade's doing well. Half my queue goes in there.", 'If anybody asks, the drop tower is fine.', "Rosa keeps saying she found the spot. She didn't. I did."]), [{ t: 'Go in', f: () => { close(); branch(); } }, { t: 'Bye', f: close }]), true;
  return old(n); }; }

// ===== the job at the top of the screen =====
function job() {
  if (J.b === 1) return ['Find a spot for the second branch', 'Mr Jingle wants to open a second arcade, with a portal. Ask Rosa if she knows anywhere.', 'Go to the arcade', () => { const d = G.ISL.doors.find((q) => q.id === 'arcade'); G.go(G.ISL, d.x, d.y + 14); G.enter('arcade'); }];
  if (J.b === 2) return ['Ask Lola for the patch', "Rosa's big sister Lola runs the funfair on Scienceland. Ask her about the empty patch by the big wheel.", 'Fly to Scienceland', () => SCILAND.visit()];
  return null;
}

// ===== things that open by themselves =====
setInterval(() => { if (!ready() || G.mode !== 'walk') return; place();
  if (!isOpen('climb') && (A.best.leap || 0) >= LEAP) opened('climb', "You landed six jumps in a row, so the fitter signed it off. Cloud Climb is open! Jump up onto the cloud with the right answer. The wrong ones go pop.");
  else if (!isOpen('puff') && J.bf != null && fishes() > J.bf && !J.bt) { J.bt = 1; save(); G.toast('A Puff cloudfish! Take him to the arcade branch. Puff Up needs a star.'); } }, 900);
place();

window.ARC4 = { screen, job, branch, portal, place, R, PORTAL, SITE, DOOR, NEED, LEAP };
ARC.branch = branch; ARC.portal = portal;
if (location.hash === '#arcb') setTimeout(() => { if (ready()) branch(); }, 1300);
})();
