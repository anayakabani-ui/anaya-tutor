/* La Belle Île (24 Dec 2026, Salman Kabani): the French island in mPower. Real-life French, all said out loud.
   The lessons and conversations live in speak.js. This file is the place: the people, the buildings, and a passport that fills with stamps.
   Nothing new is scored here. A stamp is only a look at what's already in the save (S.speak, S.ho), so old progress counts. */
(() => {
const G = window.__G;
if (!G || !window.SPEAK || window.COURSE === 7) return;
const S = G.S, P = G.P, ID = 'fr', $ = (o, s) => o.querySelector(s);
S.frl = S.frl || {};
const PICS = ['school', 'fount', 'bench', 'lamp', 'house1', 'house2', 'stall', 'radio', 'scope', 'cafe', 'plane', 'bike', 'lav', 'post'];
PICS.forEach((n) => { const i = new Image(); i.src = `img/fr_${n}.webp`; G.IM['fr_' + n] = i; });
const FOLK = { leo: { n: 'Léo', h: 92 }, ines: { n: 'Inès', h: 98 } };
Object.entries(FOLK).forEach(([k, f]) => { const i = new Image(); i.src = `img/${k}.webp`; G.IM[k] = i; G.CH[k] = { n: f.n, s: k, h: f.h }; });
if (window.FX) FX.add('leo', 'ines');

// ===== the passport =====
const met = (k) => !!(((S.speak || {}).met || {})[k]), sceneDone = (k) => !!(((S.speak || {}).scenes || {})[k]);
const STAMPS = [
  ['me', 'Je me présente', 'Tell people about yourself', 'laurent', () => met('l:me') && (S.speak.me || {}).c1, () => SPEAK.open('me')],
  ['before', 'Avant, ici', 'Chat about where you used to live', 'leo', () => sceneDone('before'), () => SPEAK.open('scene:before')],
  ['ear', 'Avant ou maintenant', 'Hear the difference between was and is', 'radio', () => met('ear'), () => SPEAK.open('ear')],
  ['town', 'Ma ville', 'Say what a place is like', 'ines', () => met('l:town'), () => SPEAK.open('town')],
  ['cmp', 'Plus grand, plus calme', 'Compare two places', 'ines', () => met('l:cmp'), () => SPEAK.open('cmp')],
  ['feel', 'Trop content', 'Say how you feel, and why', 'leo', () => met('l:feel'), () => SPEAK.open('feel')],
  ['cafe', 'Au café', 'Order for yourself', 'pierre', () => sceneDone('cafe'), () => SPEAK.open('scene:cafe')],
  ['marche', 'Au marché', 'Do the shopping', 'marchand', () => ((S.ho || {}).made || {}).marche, () => window.HO && HO.market ? HO.market() : G.toast('The market isn\'t open yet')],
];
const got = () => STAMPS.filter((s) => s[4]()).length;
const faceOf = (k) => k === 'radio' ? 'img/fr_radio.webp' : `img/${k === 'marchand' ? 'fm_marchand' : k}.webp`;
function passport() {
  const n = got();
  const o = G.over(`<h2>Mon passeport</h2><p class="sub">${n === STAMPS.length ? 'Every page is stamped. You could live here.' : `${n} of ${STAMPS.length} stamps. Tap one to do it now.`}</p><div class="frpass">${STAMPS.map(([id, fr, en, who, done]) => `<button data-s="${id}" class="${done() ? 'got' : ''}"><img src="${faceOf(who)}" alt=""><span><b lang="fr">${fr}</b><small>${en}</small></span>${done() ? '<i>fait</i>' : ''}</button>`).join('')}</div><p class="labbar"><button class="btn" id="frx">Close</button></p>`);
  o.scrollTop = 0; $(o, '#frx').onclick = G.close;
  o.querySelectorAll('[data-s]').forEach((b) => { b.onclick = () => STAMPS.find((s) => s[0] === b.dataset.s)[5](); });
}
// A new stamp is noticed when you're back walking about, once each.
S.frl.seen = S.frl.seen || {};
setInterval(() => {
  if (G.mode !== 'walk' || G.scene.id !== ID) return;
  const s = STAMPS.find((x) => x[4]() && !S.frl.seen[x[0]]);
  if (!s) return;
  S.frl.seen[s[0]] = 1; const all = got() === STAMPS.length && !S.frl.paid;
  const pay = !all ? 0 : window.EARN ? EARN(60) : 60;
  if (all) { S.frl.paid = 1; S.gems += pay; }
  G.save(); G.sfx('ok'); G.confetti(P.x, P.y - 60);
  G.toast(all ? `Passport full! +${pay} gems` : `Stamp: ${s[1]}. ${got()} of ${STAMPS.length}`);
}, 900);

// ===== the people =====
const hub = (t) => () => SPEAK.open('tab:' + t), bye = { t: 'À plus !', f: G.close }, done = (k) => STAMPS.find((s) => s[0] === k)[4]();
const TALK = {
  laurent: () => G.say('laurent', null, done('me') ? 'Re-bonjour ! Shall we polish your introduction? The second time always sounds better.' : 'Bienvenue ! Here on the island nobody writes French, we only talk. So first, who are you? Where did you live before? I\'ll teach you how to say it.',
    [{ t: done('me') ? 'My introduction' : 'Teach me to introduce myself', f: STAMPS[0][5] }, { t: 'Tenses, quickfire', f: hub('tense') }, { t: 'My passport', f: passport }, bye]),
  leo: () => G.say('leo', null, done('before') ? 'Salut ! Ça va ? I was just thinking about my old street again.' : 'Salut ! Moi, c\'est Léo. I only moved here in September, so I\'m new too. Where did you live before?',
    [{ t: 'Chat about where you used to live', f: STAMPS[1][5] }, { t: 'Say how I feel, and why', f: STAMPS[5][5] }, { t: 'Talk about something else', f: hub('talk') }, bye]),
  ines: () => G.say('ines', null, 'Coucou ! I\'m Inès, I take photos of the same places every year. It\'s funny what changes. Look through the telescope and tell me what you see.',
    [{ t: 'Say what a place is like', f: STAMPS[3][5] }, { t: 'Compare two places', f: STAMPS[4][5] }, bye]),
  pierre: () => G.say('pierre', null, 'Bonjour ! I opened a second café. The view is better, the chairs are worse. What can I get you?',
    [{ t: 'Order out loud', f: STAMPS[6][5] }, { t: 'Order by typing', f: () => G.frOrder() }, { t: 'Help with the orders', f: () => G.pierreGame(0, 0) }, bye]),
  marchand: () => STAMPS[7][5](),
};
const SAY = { leo: ['Il fait beau, non ?', 'Avant, j\'habitais à Lyon.', 'Mes amis me manquent.'], ines: ['Quelle lumière !', 'C\'était différent avant.', 'Attends, je prends une photo.'], marchand: ['Tout est frais !', 'Goûtez, goûtez !'] };
Object.entries(SAY).forEach(([k, l]) => { G.AMB[k] = G.AMB[k] || l; });
Object.entries(TALK).forEach(([k, f]) => { const was = G.TALK[k]; G.TALK[k] = (n) => (G.scene.id === ID ? f(n) : was && was(n)); });

// ===== the place =====
const W = { id: ID, name: 'La Belle Île', ask: 'The French one, s\'il te plaît', b: 'laurent', tint: { lip: '#7fa24d', top: '#b9dc8a', patch: 'rgba(214,238,170,.6)', edge: '#d6efb0' }, frl: 1 };
G.WIPS.push(W);
const SQ = { x: 690, y: 560, rx: 236, ry: 118 };            // the square, with the fountain in the middle
const props = [
  ['fr_house1', 262, 396, 224], ['fr_school', 470, 380, 230], ['fr_house2', 690, 352, 236], ['fr_cafe', 940, 408, 210],
  ['fr_plane', 150, 560, 210], ['fr_plane', 1130, 420, 190], ['fr_fount', 690, 590, 130], ['fr_lamp', 470, 500, 130], ['fr_lamp', 912, 520, 130], ['fr_bench', 400, 640, 62], ['fr_radio', 540, 742, 104],
  ['fr_stall', 330, 800, 150], ['fr_scope', 1000, 760, 96], ['fr_bike', 1180, 700, 74], ['fr_lav', 820, 850, 52], ['fr_lav', 900, 868, 46], ['fr_lav', 740, 866, 44], ['fr_lav', 200, 700, 46], ['fr_post', 620, 420, 64], ['flowers1', 560, 862, 44], ['bush3', 640, 850, 60], ['bush3', 130, 640, 54],
].map(([s, x, y, h]) => ({ s, x, y, h }));
const SOLID = { fr_house1: [84, 60], fr_house2: [84, 60], fr_school: [118, 70], fr_cafe: [112, 66], fr_fount: [66, 34], fr_stall: [82, 40], fr_plane: [22, 16], fr_bench: [48, 18], fr_radio: [26, 16], fr_scope: [22, 14], fr_bike: [40, 12], fr_lamp: [10, 8], fr_post: [16, 12], bush3: [30, 14] };
const sc = G.WSC[ID] = { id: ID, wip: W, wild: 1, w: 1400, h: 1000, props,
  npcs: [{ id: 'laurent', x: 520, y: 432 }, { id: 'leo', x: 452, y: 664 }, { id: 'ines', x: 1056, y: 790 }, { id: 'pierre', x: 850, y: 462 }, { id: 'marchand', x: 432, y: 822 }, { id: 'drift', x: 1180, y: 560 }],
  spots: [], doors: [
    { id: 'fr_radio', x: 548, y: 766, name: 'Before or now? (listen)', go: () => SPEAK.open('ear') },
    { id: 'fr_scope', x: 962, y: 782, name: 'Look at two places', go: () => SPEAK.open(done('town') ? 'cmp' : 'town') },
    { id: 'fr_fount', x: 690, y: 622, name: 'Words and phrases', go: hub('words') },
    { id: 'fr_post', x: 640, y: 446, get name() { return `Mon passeport (${got()}/${STAMPS.length})`; }, go: passport },
  ],
  blocked(x, y) {
    if (((x - 700) / 670) ** 2 + ((y - 520) / 384) ** 2 > 0.86) return true;
    return props.some((p) => { const b = SOLID[p.s]; return b && Math.abs(x - p.x) < b[0] && y > p.y - b[1] && y < p.y + 3; });
  },
  draw(c) {
    const path = (w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(1180, 580); c.quadraticCurveTo(1000, 590, SQ.x, SQ.y); c.moveTo(SQ.x, SQ.y); c.quadraticCurveTo(480, 520, 470, 392); c.moveTo(SQ.x, SQ.y); c.quadraticCurveTo(900, 540, 940, 420); c.moveTo(SQ.x, SQ.y); c.quadraticCurveTo(560, 760, 350, 822); c.moveTo(SQ.x, SQ.y); c.quadraticCurveTo(860, 760, 980, 780); c.stroke(); };
    path(40, '#e2cfa3'); path(26, '#efe0bd');
    c.fillStyle = '#e2cfa3'; c.beginPath(); c.ellipse(SQ.x, SQ.y, SQ.rx, SQ.ry, 0, 0, 7); c.fill();
    c.fillStyle = '#efe0bd'; c.beginPath(); c.ellipse(SQ.x, SQ.y, SQ.rx - 12, SQ.ry - 8, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(205,180,130,.45)';                       // cobbles, in rings
    for (let r = 1; r < 5; r++) for (let i = 0, n = 10 + r * 9; i < n; i++) { const a = i / n * 6.283 + r * 0.4, k = r / 5; c.beginPath(); c.ellipse(SQ.x + Math.cos(a) * SQ.rx * k * 1.08, SQ.y + Math.sin(a) * SQ.ry * k * 1.08, 9, 4.5, 0, 0, 7); c.fill(); }
  },
  ents(c, t) {                                                   // string of little flags between the lamps
    return [{ y: 521, d: () => { const x0 = 470, x1 = 912, y0 = 384, y1 = 404, n = 13, at = (k) => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * 34 + Math.sin(t / 40 + k * 5) * 1.5]; c.strokeStyle = '#8a6a4a'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 24; i++) c.lineTo(...at(i / 24)); c.stroke(); for (let i = 1; i < n; i++) { const [x, y] = at(i / n); c.fillStyle = ['#3f63b5', '#fff8ec', '#d9534a'][i % 3]; c.beginPath(); c.moveTo(x - 9, y); c.lineTo(x + 9, y + 1); c.lineTo(x, y + 17); c.fill(); } } }];
  } };

function visit() { if (G.scene === sc) return; G.flyTo(ID); }
window.FRLAND = { visit, passport, got, STAMPS, W };
if (/^#(ile|frland)$/.test(location.hash)) setTimeout(() => G.go(sc, 1110, 600), 1400);
})();
