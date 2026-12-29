/* mPower: walk into Englishland's three buildings (29 Dec 2026, Salman Kabani). Year 10 only.
   Essay Mill = the three essays and what makes them different. Plot Tower = planning and the story in order. Sentence Works = sentences and poems.
   Every desk, board and shelf opens one screen of essay.js (ESSAY). The old build-and-quiz for each building is still a spot inside.
   The coach itself runs on the laptop: cloud.js's MPC sends what you wrote and brings the answer back. */
(() => {
const G = window.__G; if (!G || window.Y7 || !G.WSC || !G.WSC.eng || typeof room !== 'function' || !G.WALLS) return;
const F_ = (s, x, y, sh, cw, cd, use, useName) => ({ s, x, y, sh: sh * 1.25, cw: cw * 1.15, cd, use, useName }); // the same as index.html's
const sc = G.WSC.eng, S = G.S;
// ---- the rooms. Positions are in the flat 900x620 room plan, isoMap() puts them on the sloped floor
const desk = (x, y, r, n) => F_('desk', x, y, 80, 55, 35, 'ess:desk:' + r, n);
const DEF = {
  emill: { site: 'mill', title: 'The Essay Mill', floor: '#eadcc4', wall: '#e3d3ee',
    walls: { top: '#e9def4', stripe: '#e3d6f0', low: '#c9a77e', lh: 52, panel: '#bd9a70', rail: '#a8845a', skirt: '#8a6a45' },
    decor: [['wd_cork', 'm', .56, 100, 66], ['wd_clock', 'm', .12, 112, 50], ['wd_plants', 's', .2, 96, 60]],
    furn: [F_('board', 450, 232, 110, 60, 30, 'ess:lesson:lens', "What's different? Start here"), F_('bookshelf', 100, 280, 120, 50, 35, 'ess:book', 'Your essay notebook'),
      { ...F_('mapdesk', 290, 300, 70, 60, 38, 'ess:table', 'The detail table: things in the book'), }, desk(640, 300, 'unseen', 'Desk: write about an unseen poem'),
      desk(200, 470, 'omam', 'Desk: write about Of Mice and Men'), desk(700, 470, 'compare', 'Desk: compare two poems'),
      F_('chalk', 820, 290, 90, 35, 25, 'ess:old', 'Quick questions (build the mill)'), F_('rug2', 450, 470, 30, 0, 0), F_('lamp', 60, 430, 90, 15, 15), F_('cplant', 840, 560, 75, 20, 20)],
    extra: [{ ...F_('fp_books', 290, 302, 26, 0, 0), lift: 46 }],
    npcs: [{ id: 'mabel', x: 450, y: 360 }] },
  eplot: { site: 'plot', title: 'Plot Tower', floor: '#e6ddef', wall: '#cdbfe0',
    walls: { top: '#d8cce9', boards: 'rgba(110,37,133,.08)', low: '#9b86b8', lh: 46, rail: '#FFCB05', skirt: '#6E2585' },
    decor: [['wd_blueprint', 'm', .5, 104, 70], ['wd_island', 's', .2, 92, 72]],
    furn: [F_('board', 260, 240, 110, 60, 30, 'ess:plan', 'Planning wall: plan an answer'), F_('display', 640, 280, 100, 75, 40, 'ess:order', 'The story in order'),
      F_('armchair', 150, 460, 70, 40, 35, 'ess:lesson:omam', 'Learn the five moves for the book'), desk(720, 470, 'omam', 'Desk: write about Of Mice and Men'),
      F_('bookshelf', 840, 300, 120, 45, 35, 'ess:book', 'Your essay notebook'), F_('trophy', 470, 270, 70, 20, 18, 'ess:old', 'Quick questions (build the tower)'),
      F_('rug2', 450, 470, 30, 0, 0), F_('fd_globe', 60, 300, 60, 18, 15), F_('cplant', 60, 560, 75, 20, 20)],
    extra: [{ ...F_('fp_dog', 210, 470, 24, 0, 0) }], npcs: [] },
  esent: { site: 'sent', title: 'Sentence Works', floor: '#efe5d3', wall: '#f2d9a8',
    walls: { top: '#f6e2b5', stripe: '#f2dba6', low: '#b58a5a', lh: 52, panel: '#a87e50', rail: '#8f6a42', skirt: '#7a5835' },
    decor: [['wd_tools', 'm', .5, 104, 70], ['wd_paint', 's', .2, 92, 64]],
    furn: [F_('workbench', 320, 300, 90, 80, 45, 'ess:bench', 'Sentence bench: fix a sentence'), F_('toolbench', 650, 280, 100, 70, 40, 'ess:lesson:unseen', 'Learn to read an unseen poem'),
      desk(190, 480, 'unseen', 'Desk: write about an unseen poem'), desk(710, 480, 'compare', 'Desk: compare two poems'),
      F_('wallshelf', 840, 300, 90, 40, 25, 'ess:lesson:compare', 'Learn to compare two poems'), F_('chalk', 90, 300, 90, 35, 25, 'ess:old', 'Quick questions (build the works)'),
      F_('stool', 450, 470, 55, 20, 20, 'ess:book', 'Your essay notebook'), F_('lamp', 60, 560, 90, 15, 15), F_('cplant', 840, 560, 75, 20, 20)],
    extra: [], npcs: [] } };
if (window.ISLE && ISLE.load) ISLE.load('board', 'mapdesk', 'fp_books', 'fp_dog', 'display', 'trophy', 'fd_globe', 'wallshelf', 'workbench', 'toolbench', 'rug2', 'wd_blueprint', 'wd_tools', 'wd_paint');
const R = {};
for (const [id, d] of Object.entries(DEF)) {
  const r = room(id, d.title, d.floor, d.wall, d.furn.concat(d.extra), d.npcs.map((n) => ({ ...n })));
  [...r.furn, ...r.npcs].forEach((o) => { [o.x, o.y] = isoMap(o.x, o.y); });
  r.spots = r.furn.filter((f) => f.use).map((f) => ({ id: f.use, x: f.x, y: f.y + 22, name: f.useName, go: () => use(f.use) }));
  const [dx, dy] = RP(.5, 1); r.doors = [{ id: 'out', x: dx, y: dy - 14, name: 'Back outside', go: () => out(d.site) }];
  r.npcs.forEach((n) => { if (n.id === 'mabel') n.go = mabel; });
  G.WALLS[id] = d.walls; G.WALLD[id] = d.decor; R[id] = r;
}
const SITE = { mill: 'emill', plot: 'eplot', sent: 'esent' };
function enter(id) { const [x, y] = RP(.5, .88); G.go(R[id], x, y); }
function out(site) { const s = sc.spots.find((q) => q.id === 'sci:' + site) || { x: 640, y: 800 }; G.go(sc, s.x, s.y + 34); }
// walking up to a building outside takes you in. The old lesson and build questions are a spot inside
const fix = () => { sc.spots.forEach((s) => { const id = SITE[s.id.slice(4)]; if (id && !s.go) { s.go = () => enter(id); Object.defineProperty(s, 'name', { get: () => 'Go into ' + R[id].title, configurable: true }); } }); };
fix(); setInterval(fix, 2000); // england.js and the islands thread can rebuild the list
// ---- the screens, from essay.js
let E = null;
const pairs = () => ((window.POEMLAND && POEMLAND.PAIR) || []).filter((p) => p.ks && p.ks.length === 2).map((p) => { const P = (window.POEMS && POEMS.P) || {}, one = (k) => ({ n: (P[k] || {}).n || k, by: (P[k] || {}).by || '', text: '' }); return { id: p.id, idea: p.th, a: one(p.ks[0]), b: one(p.ks[1]) }; });
function ess() {
  if (E || !window.ESSAY) return E;
  S.essay = S.essay && typeof S.essay === 'object' ? S.essay : {};
  E = ESSAY.start({ state: S.essay, save: () => G.save(), gems: (n, why) => G.gems(n, why), coach: window.MPC || { on: () => false, send() {}, listen: () => () => {} },
    img: (n) => 'img/' + n + '.webp', pairs: pairs(), now: () => Date.now() });
  return E;
}
function panel() { const o = G.over('<div class="essroot" style="height:min(80vh,680px);height:min(80dvh,680px);margin:-8px -10px"></div>'); return o.querySelector('.essroot'); }
function use(id) {
  if (id === 'ess:old') { const r = G.scene, s = Object.keys(SITE).find((k) => SITE[k] === (r && r.id)); return s && G.labGame(s); }
  const e = ess(); if (!e) { const o = G.over('<h2>Nearly ready</h2><p>Mabel is still setting this part up. The quick questions in here work already.</p><button class="btn" id="x">Close</button>'); o.querySelector('#x').onclick = G.close; return; }
  const [, what, arg] = id.split(':'), el = panel(), back = () => G.close();
  if (what === 'lesson' || what === 'desk') e[what](el, arg, back); else e[what](el, back);
}
function mabel() {
  const e = ess(), n = e && e.next && e.next();
  if (!n) return G.say('mabel', null, 'Three essays, three different jobs. The board behind me shows you why. Start there.', [{ t: 'Show me', f: () => use('ess:lesson:lens') }, { t: 'Later', f: G.close }]);
  G.say('mabel', null, n.why || 'Here\'s what I\'d do next.', [{ t: 'Let\'s do it', f: () => use('ess:' + n.what + (n.id ? ':' + n.id : '')) }, { t: 'Open my notebook', f: () => use('ess:book') }, { t: 'Not now', f: G.close }]);
}
// ---- the notebook is one tap away anywhere in Englishland
const nb = document.createElement('button'); nb.id = 'essnb'; nb.type = 'button'; nb.textContent = 'Essay notebook';
nb.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:4;display:none;border:0;border-radius:999px;padding:10px 16px;min-height:44px;background:#6E2585;color:#fff;font-family:inherit;font-weight:600;font-size:14px;box-shadow:0 3px 0 #4b1860;cursor:pointer';
nb.onclick = () => use('ess:book'); document.body.appendChild(nb);
setInterval(() => { const s = G.scene, here = s === sc || Object.values(R).includes(s); nb.style.display = here && G.mode === 'walk' && window.ESSAY ? 'block' : 'none'; }, 400);
// the news card's "Take me there" goes through goHere, which asks POPUP first
if (window.POPUP && POPUP.has && POPUP.call) { const ph = POPUP.has, pc = POPUP.call; POPUP.has = (id) => id === 'emill' || ph(id); POPUP.call = (id) => (id === 'emill' ? enter('emill') : pc(id)); }
window.ESSAYROOMS = { R, enter, use, ess };
})();
