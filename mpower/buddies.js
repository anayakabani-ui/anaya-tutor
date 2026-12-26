/* mPower: Ray and Drift, after the story (25 Dec 2026, Salman Kabani). Needs pirate6.js, faces.js and pets.js.
   Once Ray is home (S.pir.ry.st is 8) the two of them turn up together on every island: they wander about, race, wind each other up, and you can ask them to come with you.
   S.flags.bud counts how many times you've asked or let them go, so odd means they're with you. It only goes up, like the rest of the save. */
(() => {
const wait = setInterval(() => { if (!window.PIR || !PIR.story || !window.EXT || !window.PETS) return; clearInterval(wait); start(); }, 80);
function start() {
const G = PIR.kit.G, S = G.S, P = G.P, pick = PIR.kit.pick, isle = PIR.isle, { shade } = PETS, F = S.flags, clamp = PIR.kit.clamp;
const on = () => !!(S.pir && S.pir.ry && S.pir.ry.st >= 8), tag = () => (F.bud || 0) % 2 === 1;
const mine = { drift: { id: 'drift' }, ray: { id: 'ray' } }; let D = null, R = null, sc = null, base = null, goal = null, rest = 0, race = 0, trail = [], lx, ly, say = null, next = 0, last = null, borrowed = null;
const inIt = (o) => (G.scene.npcs || []).includes(o), PATH = (n) => (n.go ? { length: 1, 0: { x: n.x, y: n.y }, shift() {} } : []);

// what they talk about. Each one is a little back and forth: d is Drift, r is Ray
const TALKS = {
  any: [['r', 'Race you.', 'd', 'You always say that.', 'r', 'And I always win.', 1], ['d', 'You owe me four doubloons.', 'r', 'Five. You added interest.', 'd', 'Oh yeah.'], ['r', 'Knock knock.', 'd', 'No.', 'r', 'No who?', 'd', '...I hate you.'], ['d', 'You alright?', 'r', "I'm outside. I'm brilliant."], ['r', 'Your scarf is worse than I remember.', 'd', "It's the same scarf!", 'r', "That's what I'm saying."], ['d', 'What do you want for tea?', 'r', 'Not fish.', 'd', "It's fish."], ['r', 'Did you talk to my half of the compass?', 'd', 'No.', 'd', '...A bit.']],
  home: [['r', 'So this is where you live now.', 'd', 'Best island in the sky.', 'r', "There's a cake shop. You never SAID there was a cake shop."], ['d', "That's my dock. I built that.", 'r', "It's wonky.", 'd', "It's got character."]],
  math: [['r', 'They built all this out of maths?', 'd', 'And cones. Loads of cones.'], ['d', 'I used to stand by that gap and look across.', 'r', 'I used to look back.']],
  sci: [['r', 'What does this button do?', 'd', "Don't.", 'r', "I'm just asking.", 'd', "You're never just asking."]],
  eng: [['d', 'They write books here.', 'r', "I'll write one. Ray and the Very Annoying Pilot."]],
  magic: [['r', 'The ground is HUMMING.', 'd', 'It does that.', 'r', 'Is it humming in French?']],
  fr: [['r', 'Bonjour !', 'd', "You don't speak French.", 'r', 'I speak one French.']],
  frost: [['r', "It's freezing!", 'd', "You've got no sleeves!", 'r', "It's called style."]], wood: [['d', "Don't eat that one.", 'r', 'I was only looking.', 'd', 'With your mouth open?']], sand: [['r', "I'm made for this. Look at me.", 'd', "You've got sand in your ears."]], night: [['d', 'You flashed that candle every night?', 'r', 'Every night.', 'd', "I'm sorry I took so long.", 'r', 'You came, though.']],
  isle: [['r', 'Remember the egg?', 'd', 'On the volcano?', 'r', 'Best egg of my life.'], ['d', 'Mags took our names off the wall.', 'r', 'The BANNED one? Aw. I liked being banned.'], ['r', "Naught's washing up again.", 'd', 'Good.', 'r', '...Think anyone says thanks to him?', 'd', "You're too nice, you know that?"]],
  room: [['r', 'Wipe your boots.', 'd', 'YOU wipe your boots.'], ['d', "Don't touch anything.", 'r', "I'm touching it."]] };
const place = () => { const s = G.scene, id = String((s.wip && s.wip.id) || s.id || ''); if (s === isle) return 'isle'; if (s === G.ISL) return 'home'; if (s.floor || !s.wip) return 'room'; return Object.keys(TALKS).find((q) => id === q || id === 'w_' + q) || 'any'; };

// ===== who's here
const outside = () => !!(G.scene === G.ISL || G.scene === isle || (G.scene.wip && !G.scene.floor && G.scene.id !== 'pbridge'));
const free = (x, y) => !(G.scene.blocked && (G.scene.blocked(x, y) || G.scene.blocked(x + 16, y) || G.scene.blocked(x - 16, y)));
const nearBy = (x, y) => { for (let r = 0; r < 160; r += 14) for (let a = 0; a < 6.28; a += .6) { const X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r * .7; if (free(X, Y)) return [X, Y]; } return [x, y]; };
function arrive() { // a new place: borrow the Drift who's already standing there, or bring our own
  if (borrowed) { Object.assign(borrowed.n, { x: borrowed.x, y: borrowed.y, flip: borrowed.f, go: 0 }); borrowed.n.path = []; borrowed = null; } sc = G.scene; D = R = null; goal = null; trail = []; say = null; race = 0; lx = P.x; ly = P.y; next = (G.T ? G.T() : 0) + 200;
  if (!on() || (!outside() && !tag())) return; const d = (sc.npcs || []).find((n) => n.id === 'drift'), r = (sc.npcs || []).find((n) => n.id === 'ray');
  if (d && !outside()) return; D = d || mine.drift; R = r || mine.ray; if (d) { borrowed = { n: d, x: d.x, y: d.y, f: d.flip }; }
  if (sc === isle && d) base = [2800, 2010]; else if (d) base = [d.x, d.y]; else base = sc.wip ? [1110, 600] : [P.x, P.y];
  if (tag()) { D.x = P.x - 40; D.y = P.y - 6; R.x = P.x - 78; R.y = P.y + 2; } else { if (!d) [D.x, D.y] = nearBy(...base); if (!r) [R.x, R.y] = nearBy(D.x - 54, D.y + 8); }
  if (!F.budHi) { F.budHi = 1; G.save(); setTimeout(() => { if (D && G.scene === sc) say = { l: ['d', "Ray's never seen the other islands.", 'r', "So we're doing ALL of them.", 'd', 'Together, this time.'], i: 0, at: 0 }; }, 1500); }
}

// ===== moving about
const step = (n, x, y, sp) => { const dx = x - n.x, dy = y - n.y, d = Math.hypot(dx, dy); if (d < 4) { n.go = 0; return true; } const v = Math.min(sp, d); n.x += dx / d * v; n.y += dy / d * v; n.go = 1; if (Math.abs(dx) > 1.5) n.flip = dx < 0; return false; };
const clear = (a, b, c, d) => { const n = Math.ceil(Math.hypot(c - a, d - b) / 14); for (let i = 1; i <= n; i++) if (!free(a + (c - a) * i / n, b + (d - b) * i / n)) return false; return true; };
function move(t) {
  if (tag()) { if (Math.hypot(P.x - D.x, P.y - D.y) > 700) { D.x = P.x - 40; D.y = P.y; R.x = P.x - 78; R.y = P.y; trail = []; } if (P.x !== lx || P.y !== ly) { trail.push([P.x, P.y]); lx = P.x; ly = P.y; if (trail.length > 90) trail.shift(); }
    const a = trail[Math.max(0, trail.length - 15)], b = trail[Math.max(0, trail.length - 28)]; if (trail.length > 15) step(D, a[0], a[1], 5); else D.go = 0; if (trail.length > 28) step(R, b[0], b[1], 5); else R.go = 0; return; }
  if (say && !race) { D.go = R.go = 0; D.flip = R.x < D.x; R.flip = D.x < R.x; return; }
  const close = Math.min(Math.hypot(P.x - D.x, P.y - D.y), Math.hypot(P.x - R.x, P.y - R.y)) < 96; if (close && !race) { D.go = R.go = 0; rest = Math.max(rest, t + 90); return; } // stand still so you can talk to them
  if (!goal) { D.go = R.go = 0; if (t < rest) return; const wide = race ? 330 : 210; for (let k = 0; k < 14 && !goal; k++) { const a = Math.random() * 6.28, r = (race ? .6 : .25) * wide + Math.random() * wide * .7, x = base[0] + Math.cos(a) * r, y = base[1] + Math.sin(a) * r * .6, side = x > D.x ? -52 : 52; if (clear(D.x, D.y, x, y) && clear(R.x, R.y, x + side, y + 8)) goal = [x, y, side]; } if (!goal) { rest = t + 120; race = 0; } return; }
  const sp = race ? 5 : 1.7, a = step(D, goal[0], goal[1], race ? 4.3 : sp), b = step(R, goal[0] + goal[2], goal[1] + 8, sp); if (a && b) { goal = null; rest = t + (race ? 60 : 200 + Math.random() * 380); if (race) { race = 0; say = { l: pick([['r', 'I win!', 'd', 'My boots are new.'], ['r', 'Too slow!', 'd', 'I LET you.']]), i: 0, at: 0 }; } }
}
function talk(t) { // one bubble at a time, taking turns
  if (say) { if (t < say.at) return; if (say.i >= say.l.length || typeof say.l[say.i] === 'number') { if (say.l[say.i] === 1 && !tag()) { race = 1; goal = null; rest = 0; } say = null; next = t + 60 * (22 + Math.random() * 20); return; } const w = say.l[say.i + 1], n = say.l[say.i] === 'd' ? D : R, o = n === D ? R : D; const s = 1.6 + w.length / 17; if (o.bub) o.bub.until = 0; G.pop(n, w, s); say.at = t + s * 60; say.i += 2; return; }
  if (t < next || G.mode !== 'walk' || Math.hypot(P.x - D.x, P.y - D.y) > 420) return; say = { l: pick(Math.random() < .55 ? TALKS[place()] : TALKS.any), i: 0, at: 0 }; }

// ===== drawing them, and walking up to them
const bubble = (c, n, h) => { if (!n.bub || n.bub.until <= G.T()) return; c.save(); { const k = RTXT(); c.translate(n.x, n.y - h - 12); c.scale(k, k); c.translate(-n.x, -(n.y - h - 12)); } c.font = '15px Flex,Segoe UI'; const L = []; let l = ''; n.bub.t.split(' ').forEach((w) => { if (l && c.measureText(l + ' ' + w).width > 190) { L.push(l); l = w; } else l = l ? l + ' ' + w : w; }); L.push(l); const w = Math.max(...L.map((s) => c.measureText(s).width)) + 22, H = L.length * 19 + 12, y = n.y - h - 12; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(n.x - w / 2, y - H - 8, w, H, 12); c.fill(); c.beginPath(); c.moveTo(n.x - 8, y - 9); c.lineTo(n.x, y); c.lineTo(n.x + 8, y - 9); c.fill(); c.fillStyle = '#2a2238'; c.textAlign = 'center'; L.forEach((s, i) => c.fillText(s, n.x, y - H + 12 + i * 19)); c.restore(); };
function draw(c, n, t) { const ch = G.CH[n.id], i = G.IM[ch.s]; if (!i || !i.naturalWidth) return; const h = ch.h || 120, w = i.naturalWidth * h / i.naturalHeight, g = n.go; shade(c, n.x, n.y, 22); c.save(); c.translate(n.x, n.y - (g ? Math.abs(Math.sin(t / 5)) * 4 : 0)); c.scale(n.flip ? -1 : 1, g ? 1 + Math.abs(Math.sin(t / 5)) * .04 : 1 + Math.sin(t / 28 + (n.id === 'ray' ? 2 : 0)) * .012); c.drawImage(i, -w / 2, -h, w, h); c.restore(); bubble(c, n, h); }
EXT.e.push((E, c, t) => { if (G.scene !== sc || (on() && outside() && !D)) arrive(); if (!D || !on()) return;
  if (t !== last) { const n = last == null ? 1 : clamp(t - last, 1, 3); if (G.mode === 'walk' || race) for (let i = 0; i < n; i++) move(t); if (G.mode === 'walk') talk(t); [D, R].forEach((o) => { if (inIt(o)) { o.path = PATH(o); o.leaving = tag(); } }); last = t; }
  [D, R].forEach((o) => { if (!inIt(o)) E.push({ y: o.y, d: () => draw(c, o, t) }); }); });
EXT.t.push(() => { if (!D || !on() || G.scene !== sc) return []; const still = !tag() || (!D.go && !R.go); return still ? [D, R].filter((o) => tag() || !inIt(o)).map((o) => ({ t: 'npc', o: Object.assign(o, { name: G.CH[o.id].n }) })) : []; });

// ===== asking them along
const flip = () => { F.bud = (F.bud || 0) + 1; G.save(); trail = []; goal = null; rest = 0; if (D && !tag()) { base = borrowed && Math.hypot(borrowed.x - P.x, borrowed.y - P.y) < 260 ? [borrowed.x, borrowed.y] : [P.x, P.y]; [D, R].forEach((o) => { if (!free(o.x, o.y)) [o.x, o.y] = nearBy(P.x, P.y); }); if (!outside()) arrive(); } };
const HI = { any: ["[happy] There you are! We've been everywhere. Well, nearly.", "Don't tell Drift, but I like it here.", '[happy] Drift says I talk too much. I said to him, I said...'], home: ['[happy] Your house has a DOOR. That opens! I love it.'], night: ["[sad] It's quieter at night. I don't mind it now. He snores."], frost: ['I am NOT cold. My teeth do this for fun.'], isle: ['[happy] There they are! Sit down, Drift\'s burning the fish.'] };
const old = G.TALK.ray; G.TALK.ray = (n) => { if (!on()) return old(n); if (!S.pir.ry.pals) return old(n); const w = tag(), p = place();
  G.chat('ray', [pick([...(HI[p] || []), ...HI.any])], [{ t: w ? 'You two go and explore' : 'Come with me, both of you', r: w ? ["[happy] Right! Drift! Last one to that tree's a sardine!"] : ['[happy] Thought you\'d never ask. DRIFT! WE\'RE OFF!'], then: [{ t: w ? 'See you round' : "Let's go", go: () => { G.close(); flip(); } }] }, { t: 'How are you and Drift?', r: [pick(["We've got a year to catch up on. We're on about March.", "He won't let me carry the rope any more. I said it was ONE time.", "[happy] Best thing about having a brother you picked yourself? You already know he's good."])], then: [{ t: 'Aww', r: ["[cross] Don't you 'aww' me."], then: [{ t: 'Aww', go: G.close }] }, { t: 'Bye, Ray' }] }, ...(p === 'isle' ? [{ t: 'I fancy a rematch with Naught', r: ["[happy] Ha! He'd love that. He gets bored of plates. Go and bang on the gate at Fort Zero."], then: [{ t: 'On my way' }] }] : []), { t: 'Bye, Ray' }]); };
PIR.bud = { on, tag, flip, TALKS, place, get D() { return D; }, get R() { return R; }, get say() { return say; }, chat(l) { say = { l, i: 0, at: 0 }; }, race() { race = 1; goal = null; rest = 0; } };
}
})();
