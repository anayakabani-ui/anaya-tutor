/* mPower "play together" (26 Dec 2026, Salman Kabani). Both years. window.TOG
   Two players: a host, and a guest who joins the host's world. Only messages go between them, through window.LINK (link.js).
   - The guest walks in the host's world: the host's islands, with what the host has built.
   - Everything the guest does (questions, lessons, people's talk, rewards) is their own, saved in their own save.
   - Islands the guest doesn't have, or has but as different land (Year 7's small sci island, say), are drawn on the guest's side
     from plain data the host sends: where you can walk, the pictures and where they go, and where the places are with their subject.
     None of the host's code, questions, people or talk come across. Every place there opens the guest's own things in that subject.
     The guest can only go there while the host is there.
   - On islands they both have, the guest's own game draws them, with the host's building progress put in only while drawing.
   With nobody connected nothing changes, apart from the "Play together" button in Settings and on the map. */
(() => {
const G = window.__G; if (!G || !window.LINK) return;
const S = G.S, P = G.P, Y7 = !!window.Y7, $ = (s, r = document) => r.querySelector(s);
const now = () => Date.now();
const LIFE = 60000;                       // how long to wait when the connection drops
const PHRASES = ['Hi!', 'Over here!', 'Wait for me', 'Follow me', 'Nice one!'];
let role = '', other = null, state = 'off', lostAt = 0, isl = null, ghosts = {}, worldV = null, myN = 0, lastSent = { k: '', x: 0, y: 0, t: 0 }, follow = null, asked = '', helloSent = false;

// ===== which place is this? the same name on both sides =====
function key(sc) { sc = sc || G.scene; if (!sc) return ''; if (sc === G.ISL) return 'home'; if (sc.togKey) return sc.togKey;
  if (G.ROOMS) for (const k in G.ROOMS) if (G.ROOMS[k] === sc) return 'room:' + k;
  if (window.PIR && sc === PIR.isle) return 'pirate';
  for (const k in G.WSC) if (G.WSC[k] === sc && !/^tog_/.test(k)) return k;
  return 'x:' + String(sc.id || ''); }
function sceneOf(k) { if (k === 'home') return G.ISL; if (/^room:/.test(k)) return G.ROOMS && G.ROOMS[k.slice(5)]; if (k === 'pirate') return window.PIR && PIR.isle; if (ghosts[k] && ghosts[k].sc) return ghosts[k].sc; return G.WSC[k] && !/^tog_/.test(k) ? G.WSC[k] : null; }
// where the land really is: some islands go far past 0 to 1400 (Scienceland reaches x = -1800)
const BOX = new WeakMap();
function bounds(sc) { if (BOX.has(sc)) return BOX.get(sc); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let y = -2400; y <= 4400; y += 40) for (let x = -3200; x <= 5200; x += 40) { let ok = false; try { ok = !sc.blocked(x, y); } catch (e) {} if (ok) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  if (x0 > x1) { x0 = 0; y0 = 0; x1 = sc.w || 1400; y1 = sc.h || 1000; } x0 = Math.floor((x0 - 80) / 20) * 20; y0 = Math.floor((y0 - 120) / 20) * 20; const b = { x0, y0, W: Math.min(6000, Math.ceil((x1 + 80 - x0) / 20) * 20), H: Math.min(6000, Math.ceil((y1 + 80 - y0) / 20) * 20) }; BOX.set(sc, b); return b; }
// a fingerprint of the land: where you can and can't walk, on a 32 by 20 grid over where the land is
function sig(sc) { const { x0, y0, W: w, H: h } = bounds(sc); let s = ''; for (let j = 0; j < 20; j++) { let b = 0; for (let i = 0; i < 32; i++) { let v = 0; try { v = sc.blocked(x0 + (i + .5) * w / 32, y0 + (j + .5) * h / 20) ? 0 : 1; } catch (e) {} b = b * 2 + v; if (i % 4 === 3) { s += b.toString(16); b = 0; } } } return s; }
// and what's built on it: the ids of its sites, doors and spots (just names, nothing you'd read)
function ids(sc) { const L = [...((sc.land && G.LANDS[sc.land]) ? G.LANDS[sc.land].sites.map((b) => b.id) : []), ...(sc.doors || []).map((d) => d.id), ...(sc.spots || []).map((d) => d.id)].map((x) => String(x).slice(0, 30)).filter((x) => /^[a-z0-9_:]+$/i.test(x)); return [...new Set(L)].sort().slice(0, 80); }
const overlap = (a, b) => { const A = new Set(a), B = new Set(b), n = new Set([...a, ...b]).size; if (!n) return 1; let k = 0; for (const x of A) if (B.has(x)) k++; return k / n; };
const alike = (a, b) => { if (!a || !b || a.length !== b.length) return 0; let same = 0, n = 0; for (let i = 0; i < a.length; i++) { const x = parseInt(a[i], 16), y = parseInt(b[i], 16); for (let k = 0; k < 4; k++) { n++; if (((x >> k) & 1) === ((y >> k) & 1)) same++; } } return same / n; };
function myIslands() { const L = [['home', 'Home', G.ISL]]; for (const w of G.WIPS) { if (/^tog_/.test(w.id) || L.some((x) => x[0] === w.id)) continue; const sc = G.WSC[w.id]; if (sc && sc.blocked) L.push([w.id, String(w.name || w.id), sc]); }
  // places you reach another way (a door, the magic map, a portal) and that aren't on the island list: the guest can still follow you there
  for (const k of Object.keys(G.WSC)) { const sc = G.WSC[k]; if (/^tog_/.test(k) || L.some((x) => x[0] === k) || !sc || !sc.blocked || sc === G.ISL || (window.PIR && sc === PIR.isle)) continue; L.push([k, String((sc.wip && sc.wip.name) || sc.name || k), sc]); }
  if (window.PIR && PIR.isle && PIR.isle.blocked) L.push(['pirate', 'The pirate island', PIR.isle]); return L; }

// ===== trust nothing that arrives =====
const str = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f<>]/g, '').slice(0, n) : '');
const numIn = (v, a, b) => typeof v === 'number' && isFinite(v) && v >= a && v <= b;
const KEY = /^(home|pirate|room:[a-z0-9_]{1,30}|[a-z0-9_]{1,30}|x:[a-z0-9_]{0,30})$/i, IMG = /^[a-z0-9_]{1,40}$/i, COL = /^#[0-9a-f]{3,8}$|^rgba?\([0-9., ]{5,40}\)$/i;
function cleanLook(l) { if (!l || typeof l !== 'object') return null; const av = {}; if (l.av && typeof l.av === 'object') for (const [k, v] of Object.entries(l.av).slice(0, 40)) { if (!/^[a-z0-9_]{1,20}$/i.test(k)) continue; if (typeof v === 'string' && v.length <= 40) av[k] = v.replace(/[<>]/g, ''); else if (typeof v === 'number' && isFinite(v)) av[k] = v; else if (typeof v === 'boolean') av[k] = v; }
  const dot = {}; if (l.dot && typeof l.dot === 'object') for (const k of ['BODY', 'DARK', 'HAND', 'INK']) if (typeof l.dot[k] === 'string' && COL.test(l.dot[k])) dot[k] = l.dot[k];
  return { av, hat: typeof l.hat === 'string' && /^[a-z0-9_]{0,20}$/i.test(l.hat) ? l.hat : '', dot: Object.keys(dot).length === 4 ? dot : null, name: str(l.name, 20).trim() || 'Player 2' }; }
const myName = () => str((S.av && S.av.name) || (window.MPDOT && MPDOT.name) || '', 20).trim() || (role === 'host' ? 'Player 1' : 'Player 2');
const myLook = () => ({ av: S.av || {}, hat: S.hat || '', dot: window.MPDOT ? { BODY: MPDOT.BODY, DARK: MPDOT.DARK, HAND: MPDOT.HAND, INK: MPDOT.INK } : null, name: myName() });

// ===== am I free to walk about? =====
function busy() { if (G.mode !== 'walk') return true; const sch = document.getElementById('sch'); if (sch && sch.style.display === 'block') return true;
  if (window.__MP && __MP.locked && __MP.locked()) return true; const b = document.body.classList; return b.contains('hoon') || b.contains('atl'); }

// ===== sending =====
const send = (m, loose) => (state === 'on' || (state === 'hi' && m.t === 'hi')) && LINK.send(m, loose);
function sendPos(force) { if (state !== 'on') return; const k = key(), t = now(), mv = Math.hypot(P.x - lastSent.x, P.y - lastSent.y) > 1 || k !== lastSent.k;
  if (!force && !mv && t - lastSent.t < 2000) return; lastSent = { k, x: P.x, y: P.y, t };
  send({ t: 'p', n: ++myN, k, x: Math.round(P.x), y: Math.round(P.y), d: P.dir < 0 || P.flip ? -1 : 1, m: mv ? 1 : 0, b: busy() ? 1 : 0, a: document.hidden ? 1 : 0 }, true); }
setInterval(() => sendPos(false), 100);
document.addEventListener('visibilitychange', () => sendPos(true));

// the host's building progress: only the few numbers drawing needs, and again when they change
function worldNow() { const sci = {}, plots = {}; for (const [k, v] of Object.entries(S.sci || {}).slice(0, 400)) if (/^[a-z0-9_]{1,40}$/i.test(k) && typeof v === 'number') sci[k] = Math.max(0, Math.min(100, Math.round(v)));
  for (const [k, v] of Object.entries(S.plots || {}).slice(0, 400)) if (/^[a-z0-9_]{1,40}$/i.test(k) && (typeof v === 'number' || typeof v === 'boolean')) plots[k] = typeof v === 'number' ? Math.round(v) : v;
  return { t: 'w', sci, plots, step: S.pir && typeof S.pir.step === 'number' ? S.pir.step : 0 }; }
let lastWorld = '';
setInterval(() => { if (state !== 'on' || role !== 'host') return; const w = worldNow(), s = JSON.stringify(w); if (s !== lastWorld && s.length < 7800) { lastWorld = s; send(w); } }, 3000);

// ===== the land of an island, as plain data (host side) =====
const CHS = () => new Set(Object.values(G.CH || {}).map((c) => c && c.s).filter(Boolean).concat(Object.keys(G.CH || {})));
function landOf(k) { const sc = sceneOf(k); if (!sc || !sc.blocked) return null; const { x0: X0, y0: Y0, W, H } = bounds(sc), C = 20, cols = Math.ceil(W / C), rows = Math.ceil(H / C);
  // where you can walk, one bit for each 20 px square
  const bytes = new Uint8Array(Math.ceil(cols * rows / 8)); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { let ok = 0; try { ok = sc.blocked(X0 + i * C + C / 2, Y0 + j * C + C / 2) ? 0 : 1; } catch (e) {} if (ok) { const n = j * cols + i; bytes[n >> 3] |= 1 << (n & 7); } }
  let g = ''; for (const b of bytes) g += String.fromCharCode(b); g = btoa(g);
  // the pictures, found by drawing the island once (without people, pets, bosses or anything else added on top)
  const pics = [], who = CHS(), person = (n) => who.has(n) || /^fm_/.test(n) || who.has(n.replace(/^[a-z]+_/, '')), cv = document.createElement('canvas'), K = .5; cv.width = Math.ceil(W * K); cv.height = Math.ceil(H * K); const c = cv.getContext('2d'), di = c.drawImage.bind(c);
  c.drawImage = function (im, ...a) { try { const m = (im && im.src || '').match(/img\/([a-z0-9_]+)\.webp(\?|$)/i); if (m && !person(m[1]) && pics.length < 900) { let dx, dy, dw, dh; if (a.length >= 8) [, , , , dx, dy, dw, dh] = a; else if (a.length >= 4) [dx, dy, dw, dh] = a; else { [dx, dy] = a; dw = im.naturalWidth; dh = im.naturalHeight; }
      const t = c.getTransform(), pts = [[dx, dy], [dx + dw, dy], [dx, dy + dh], [dx + dw, dy + dh]].map(([x, y]) => [(t.a * x + t.c * y + t.e) / K + X0, (t.b * x + t.d * y + t.f) / K + Y0]), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); if (x1 - x0 > 2 && y1 - y0 > 2 && x1 > X0 - 200 && x0 < X0 + W + 200 && y1 > Y0 - 600 && y0 < Y0 + H + 200) pics.push([m[1], Math.round((x0 + x1) / 2), Math.round(y1), Math.round(x1 - x0), Math.round(y1 - y0), t.a < 0 ? 1 : 0, Math.round(c.globalAlpha * 100) / 100]); } } catch (e) {} return di(im, ...a); };
  const ext = window.EXT ? EXT.e : null; if (ext) EXT.e = [];
  try { G.drawBare(c, sc, X0 + W / 2, Y0 + H / 2, K, cv.width, cv.height); } catch (e) {} finally { if (ext) EXT.e = ext; }
  // the places, each with just its subject
  const T = [...(sc.doors || []), ...(sc.spots || []), ...(window.EXT ? EXT.targets(sc).map((t) => t.o) : [])].filter((o) => o && numIn(o.x, X0 - 50, X0 + W + 50) && numIn(o.y, Y0 - 50, Y0 + H + 50));
  const places = T.slice(0, 60).map((o) => [Math.round(o.x), Math.round(o.y), subOf(o)]);
  const tint = {}; const tw = sc.wip && sc.wip.tint; if (tw) for (const n of ['lip', 'top', 'patch', 'edge']) if (typeof tw[n] === 'string' && COL.test(tw[n])) tint[n] = tw[n];
  return { k, X0, Y0, W, H, C, cols, rows, g, pics, places, tint }; }
// what a place is about, from its own name: only one word goes across
const SUBW = [['Maths', /math|sum|ratio|angle|number|fraction|graph|percent|bus|park|clock|town hall|beam|drawing|algebra|shape/i], ['English', /poem|quote|novel|ranch|mice|lit|writ|story|book|library|word|reading/i],
  ['Physics', /spark|volt|watt|circuit|energy|force|wave|power|light|electric|physics/i], ['Chemistry', /chem|acid|burn|flame|reaction|mine|element|atom/i], ['Biology', /cell|germ|bio|green|enzyme|clinic|reflex|heart|plant|body/i],
  ['Geography', /geo|river|coast|map|star|storm|compass|weather/i], ['Business', /business|market|money|potion|profit|shop/i], ['French', /fr_|french|caf|laurent|march|cole|passeport|parle/i], ['DT', /\bdt\b|timber|workshop|bench|bram|design/i]];
function subOf(o) { const id = String(o.id || ''), n = String(o.name || ''), bare = id.replace(/^sci:/, '');
  if (window.QB && QB.subOf) { try { const s = QB.subOf(bare); if (s) return String(s).slice(0, 20); } catch (e) {} }
  const site = G.ALLSITES().find((b) => b.id === bare); if (site) { const L = { sci: 'Science', math: 'Maths', eng: 'English' }[site.land]; for (const [s, re] of SUBW) if (re.test(site.sub)) return s; if (L) return L; }
  const t = id + ' ' + n; for (const [s, re] of SUBW) if (re.test(t)) return s; return ''; }

// ===== the land, drawn on the guest's side from that data =====
const PIC = {}; const pic = (n) => PIC[n] || (PIC[n] = Object.assign(new Image(), { src: `img/${n}.webp` }));
function ghostOf(d, name) { const k = d.k, cols = d.cols, rows = d.rows, C = d.C, X0 = d.X0, Y0 = d.Y0, bits = Uint8Array.from(atob(d.g), (ch) => ch.charCodeAt(0));
  const walk = (x, y) => { const i = Math.floor((x - X0) / C), j = Math.floor((y - Y0) / C); if (i < 0 || j < 0 || i >= cols || j >= rows) return false; const n = j * cols + i; return !!(bits[n >> 3] & (1 << (n & 7))); };
  const tint = Object.assign({ lip: '#7aa35a', top: '#a8d07a', patch: 'rgba(200,230,160,.55)', edge: '#c9e6a5' }, d.tint);
  let base = null; const ground = () => { if (base) return base; const K = .5, cv = document.createElement('canvas'); cv.width = Math.ceil(d.W * K); cv.height = Math.ceil(d.H * K) + 30; const c = cv.getContext('2d'); c.scale(K, K);
    const blob = (col, dy, r) => { c.fillStyle = col; c.beginPath(); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) if (walk(X0 + i * C + 1, Y0 + j * C + 1)) { const x = i * C + C / 2, y = j * C + C / 2 + dy; c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); } c.fill(); };
    blob(tint.lip, 34, C * .95); blob(tint.edge, 6, C * .95); blob(tint.top, 0, C * .82); base = cv; return cv; };
  const ents = d.pics.map(([n, x, y, w, h, f, a]) => ({ y, d: (c) => { const im = pic(n); if (!im.naturalWidth) return; c.save(); if (a < 1) c.globalAlpha = a; if (f) { c.translate(x, 0); c.scale(-1, 1); c.drawImage(im, -w / 2, y - h, w, h); } else c.drawImage(im, x - w / 2, y - h, w, h); c.restore(); } }));
  const wip = { id: 'tog_' + k, name, tint, b: null, tog: 1 };
  const sc = { id: 'tog_' + k, togKey: k, wip, own: 1, w: d.W, h: d.H, x0: X0, y0: Y0, props: [], npcs: [], spots: [], doors: [], blocked: (x, y) => !walk(x, y), draw(c) { const g = ground(); c.drawImage(g, X0, Y0, g.width * 2, g.height * 2); }, ents: () => ents, places: d.places };
  return sc; }
// every place on a ghost island opens the guest's own things in that subject
const NEAR = { Science: 'Chemistry', French: Y7 ? 'Languages' : 'French', Business: Y7 ? 'Maths' : 'Business', 'English Lit': 'English', Spanish: 'Languages', Arabic: 'Languages' };
function own(sub) { const B = (window.QB && QB.BANK) || {}, has = (s) => B[s] && ((B[s].gen || []).length || (B[s].sets || []).length);
  let s = NEAR[sub] || sub; if (!has(s)) { const L = Object.keys(B).filter(has); s = L.length ? L[Math.abs([...String(sub)].reduce((a, ch) => a + ch.charCodeAt(0), 7)) % L.length] : ''; } if (!s) return { s: '', L: [] };
  const sites = G.ALLSITES(), L = [];
  for (const id of B[s].gen || []) { const b = sites.find((x) => x.id === id); if (b) L.push({ t: b.name, go: () => G.labGame(id) }); }
  for (const id of B[s].sets || []) { const t = window.TEACH && TEACH.SETS && TEACH.SETS[id]; if (t) L.push({ t: t.n, go: () => TEACH.show(id, 0) }); }
  return { s, L: L.slice(0, 4) }; }
function placeMenu(sub) { const o = own(sub), say = o.s ? `Your own ${o.s === 'Languages' ? 'languages' : o.s.toLowerCase()} in here.` : 'Your own questions in here.';
  const p = G.over(`<h2>Your own questions in here</h2><p class="sub"></p><div class="lstart">${o.L.map((x, i) => `<button data-i="${i}"><b></b></button>`).join('')}</div><p><button class="btn alt" id="togx">Back outside</button></p>`);
  p.querySelector('.sub').textContent = say; p.querySelectorAll('[data-i]').forEach((b) => { const x = o.L[+b.dataset.i]; b.querySelector('b').textContent = x.t; b.onclick = () => { G.close(); x.go(); }; }); p.querySelector('#togx').onclick = G.close; return p; }
if (window.EXT) EXT.t.push((sc) => (sc && sc.togKey && sc.places ? sc.places.map(([x, y, sub], i) => ({ t: 'door', o: { id: 'tog_place' + i, x, y, name: 'Your own questions in here', go: () => placeMenu(sub) } })) : []));

// ===== islands: which ones the guest shares, which are drawn from data, and which wait until the host is there =====
function gotIslands(L) { isl = {}; const mine = {}; for (const [k, n, sc] of myIslands()) { const b = bounds(sc); mine[k] = { n, sc, W: b.W, H: b.H, s: sig(sc), i: ids(sc) }; }
  for (const [k, n, w, h, s, i] of L) { const m = mine[k]; const same = !!m && Math.abs(m.W - w) <= 120 && Math.abs(m.H - h) <= 120 && alike(m.s, s) >= .9 && overlap(m.i, i) >= .75; isl[k] = { n, same }; if (!same && !ghosts[k]) { ghosts[k] = { n, sc: null }; send({ t: 'need', k }); } }
  isl.home = isl.home || { n: 'Home', same: true };
  for (let i = G.WIPS.length - 1; i >= 0; i--) { const w = G.WIPS[i]; if (/^tog_/.test(w.id) || w.tog) continue; if (!isl[w.id] || !isl[w.id].same) { hidden.push([i, w]); G.WIPS.splice(i, 1); } } }
let hidden = [];
function unhide() { hidden.sort((a, b) => a[0] - b[0]).forEach(([i, w]) => { if (!G.WIPS.includes(w)) G.WIPS.splice(Math.min(i, G.WIPS.length), 0, w); }); hidden = []; }
const parts = {};
function gotLand(m) { const p = parts[m.k] || (parts[m.k] = []); p[m.i] = m.s; if (p.filter((x) => typeof x === 'string').length !== m.of) return; delete parts[m.k];
  let d; try { d = JSON.parse(p.join('')); } catch (e) { return; } if (!okLand(d, m.k) || !ghosts[m.k]) return;
  const sc = ghostOf(d, ghosts[m.k].n); ghosts[m.k].sc = sc; G.WSC['tog_' + m.k] = sc; if (!G.WIPS.includes(sc.wip)) G.WIPS.push(sc.wip); }
function okLand(d, k) { return d && d.k === k && numIn(d.X0, -4000, 4000) && numIn(d.Y0, -4000, 4000) && numIn(d.W, 100, 6000) && numIn(d.H, 100, 6000) && d.C === 20 && d.cols === Math.ceil(d.W / 20) && d.rows === Math.ceil(d.H / 20) && typeof d.g === 'string' && d.g.length < 80000 && /^[A-Za-z0-9+/=]*$/.test(d.g)
  && Array.isArray(d.pics) && d.pics.length <= 900 && d.pics.every((q) => Array.isArray(q) && q.length === 7 && IMG.test(q[0]) && numIn(q[1], -5000, 9000) && numIn(q[2], -5000, 9000) && numIn(q[3], 1, 3000) && numIn(q[4], 1, 3000) && (q[5] === 0 || q[5] === 1) && numIn(q[6], 0, 1))
  && Array.isArray(d.places) && d.places.length <= 60 && d.places.every((q) => Array.isArray(q) && q.length === 3 && numIn(q[0], -5000, 9000) && numIn(q[1], -5000, 9000) && typeof q[2] === 'string' && q[2].length <= 20)
  && d.tint && typeof d.tint === 'object' && Object.entries(d.tint).every(([n, v]) => /^(lip|top|patch|edge)$/.test(n) && COL.test(v)); }
function sendLand(k) { if (!KEY.test(k)) return; const d = landOf(k); if (!d) return; const s = JSON.stringify(d), N = 6000, of = Math.ceil(s.length / N); for (let i = 0; i < of; i++) send({ t: 'land', k, i, of, s: s.slice(i * N, (i + 1) * N) }); }
const shared = (k) => !!(isl && isl[k] && isl[k].same) || /^room:/.test(k) && !!sceneOf(k);
const ghostReady = (k) => !!(ghosts[k] && ghosts[k].sc);
const inWorld = (k) => role !== 'guest' || !isl || !!isl[k] || /^room:/.test(k);

// ===== the host's building progress, in only while the guest's game draws, and out straight after =====
let swapped = null;
function swapIn() { if (swapped || role !== 'guest' || !worldV || !shared(key())) return; swapped = { sci: {}, plots: {}, had: !!S.pir && 'step' in S.pir, step: S.pir && S.pir.step, did: false };
  S.sci = S.sci || {}; for (const [k, v] of Object.entries(worldV.sci)) { swapped.sci[k] = k in S.sci ? S.sci[k] : undefined; S.sci[k] = v; }
  S.plots = S.plots || {}; for (const [k, v] of Object.entries(worldV.plots)) { swapped.plots[k] = k in S.plots ? S.plots[k] : undefined; S.plots[k] = v; }
  if (S.pir && typeof worldV.step === 'number') { swapped.did = true; S.pir.step = worldV.step; }
  queueMicrotask(swapOut); }
function swapOut() { const w = swapped; if (!w) return; swapped = null; for (const [k, v] of Object.entries(w.sci)) { if (v === undefined) delete S.sci[k]; else S.sci[k] = v; } for (const [k, v] of Object.entries(w.plots)) { if (v === undefined) delete S.plots[k]; else S.plots[k] = v; } if (w.did) { if (w.had) S.pir.step = w.step; else delete S.pir.step; } }
{ const sv = G.save; G.save = function () { swapOut(); return sv.apply(this, arguments); }; }   // belt and braces: never save while the host's numbers are in
// index.html's own save() writes straight to localStorage without going through G.save, and it can run while drawing (a first visit, a reward).
// So catch the write itself: if the host's numbers are in, take them out and write the guest's own save instead.
{ const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (swapped && k === (window.MPSAVE || 'mpower.v1')) { swapOut(); try { v = JSON.stringify(S); } catch (e) {} } return set.call(this, k, v); }; }
addEventListener('pagehide', swapOut);

// ===== drawing the other player =====
const tall = (av) => !!av && av.type !== 'blue';
// the two bridges join two places into one walk: Mathland and Archie's town, home and the town. A spot on one = the same spot + T on the other
const PAIRS = () => [window.MCITY && MCITY.T && ['math', 'mcity', MCITY.T], window.TBRIDGE && TBRIDGE.T && ['home', 'town', TBRIDGE.T]].filter(Boolean);
function shift(from, to) { for (const [a, b, T] of PAIRS()) { if (from === a && to === b) return [T[0], T[1]]; if (from === b && to === a) return [-T[0], -T[1]]; } return null; }
function drawOther(c, t, dx = 0, dy = 0) { const o = other; if (!o || !o.look) return; const x = o.rx + dx, y = o.ry + dy, l = o.look;
  const sa = S.av, sh = S.hat, sd = window.MPDOT;
  let saved = false;
  try { S.av = Object.assign({}, sa, l.av); S.hat = l.hat; if (l.dot) window.MPDOT = Object.assign({}, sd || {}, l.dot, { name: l.name });
    c.save(); saved = true; const z = tall(l.av) ? 1.7 : 1.1; c.translate(x, y + 8 - 20 * z - (o.m ? Math.abs(Math.sin(t / 3)) * 3 : 0)); c.scale(o.d < 0 ? -1 : 1, 1); G.drawBlue2(c, 0, 0, z, t); }
  catch (e) { if (saved) { c.restore(); saved = false; } c.fillStyle = (l.dot && l.dot.BODY) || '#5E9FD0'; c.beginPath(); c.arc(x, y - 30, 22, 0, 7); c.fill(); }
  finally { if (saved) c.restore(); S.av = sa; S.hat = sh; window.MPDOT = sd; }
  // name, and away or busy
  const nm = l.name.length > 12 ? l.name.slice(0, 11) + '…' : l.name, tag = o.a ? `${nm} (away)` : o.b ? `${nm} (busy)` : nm; /* long names cut so the pill fits a phone */ c.save(); c.font = '700 18px Flex,"Segoe UI",Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(tag).width, ty = y - (tall(l.av) ? 150 : 74);
  c.globalAlpha = o.a ? .6 : 1; c.fillStyle = '#6E2585'; c.beginPath(); c.roundRect(x - w / 2 - 12, ty - 14, w + 24, 28, 14); c.fill(); c.fillStyle = '#fff'; c.fillText(tag, x, ty + 1);
  if (o.wave && now() - o.wave.t < 3500) bubble(c, x, ty - 40, PHRASES[o.wave.i]); c.restore(); }
function bubble(c, x, y, s) { c.font = '700 20px Flex,"Segoe UI",Arial,sans-serif'; const w = c.measureText(s).width; c.fillStyle = '#FFCB05'; c.beginPath(); c.roundRect(x - w / 2 - 14, y - 18, w + 28, 36, 18); c.fill(); c.beginPath(); c.moveTo(x - 8, y + 16); c.lineTo(x + 8, y + 16); c.lineTo(x, y + 28); c.fill(); c.fillStyle = '#2a2238'; c.fillText(s, x, y + 1); }
let myWave = null;
if (window.EXT) EXT.e.push((E, c, t) => { if (state === 'off') return;
  E.push({ y: -1e9, d: swapIn }); E.push({ y: 1e9, d: swapOut });
  const o = other, mk = key(), sh = o && o.k && o.k !== mk && !(G.scene && G.scene.togKey) ? shift(o.k, mk) : null;   // on the far half of a bridge, they're drawn there too
  if (o && o.k && (o.k === mk || sh) && o.look) { const f = o.rx == null || Math.hypot(o.x - o.rx, o.y - o.ry) > 300 ? 1 : .22; o.rx = o.rx == null ? o.x : o.rx + (o.x - o.rx) * f; o.ry = o.ry == null ? o.y : o.ry + (o.y - o.ry) * f; const dx = sh ? sh[0] : 0, dy = sh ? sh[1] : 0; E.push({ y: o.ry + dy, d: () => drawOther(c, t, dx, dy) }); }
  if (myWave && now() - myWave.t < 3500) E.push({ y: 1e9 - 1, d: () => { c.save(); bubble(c, P.x, P.y - (tall(S.av) ? 170 : 84), PHRASES[myWave.i]); c.restore(); } }); });

// ===== free ground next to somebody =====
function freeNear(sc, x, y) { if (!sc || !sc.blocked) return null; for (let r = 40; r <= 700; r += r < 260 ? 20 : 60) for (let a = 0; a < 6.28; a += .5) { const X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r * .7; if (!sc.blocked(X, Y) && !sc.blocked(X + 16, Y) && !sc.blocked(X - 16, Y)) return [Math.round(X), Math.round(Y)]; } return !sc.blocked(x, y) ? [x, y] : null; }
function goTo(k, x, y) { const sc = sceneOf(k); if (!sc) return false; const p = freeNear(sc, x, y) || (sc === G.ISL ? [1200, 740] : null); if (!p) return false; G.go(sc, p[0], p[1]); G.camHome(); sendPos(true); return true; }
function goToThem() { const o = other; if (!o || !o.k) return; if (role === 'guest' && !inWorld(o.k)) return G.toast('They\'re somewhere you can\'t go'); if (role === 'guest' && ghosts[o.k] && !ghostReady(o.k)) return G.toast('Nearly ready, try again in a second');
  if (!sceneOf(o.k)) return G.toast(`${o.look ? o.look.name : 'They'} ${o.b ? 'is busy' : 'is somewhere you can\'t go'}`); if (!goTo(o.k, o.x, o.y)) G.toast('No room to land there'); }

// ===== the guest goes where the host goes, when it's their world only =====
setInterval(() => { if (state !== 'on' || role !== 'guest' || !other || !other.k || !isl) return; const hk = other.k, mk = key();
  const onGhost = !!(G.scene && G.scene.togKey);
  if (onGhost && mk !== hk) { if (busy()) return; // finish the question first
    if (ghosts[hk] && ghostReady(hk)) { G.toast(`Off you go with ${other.look ? other.look.name : 'them'}`); goTo(hk, other.x, other.y); return; }
    if (sceneOf(hk) && shared(hk)) { G.toast(`Back with ${other.look ? other.look.name : 'them'}`); goTo(hk, other.x, other.y); return; }
    G.go(G.ISL, 1200, 740); G.camHome(); return; }
  if (ghosts[hk] && ghostReady(hk) && mk !== hk && asked !== hk && !busy()) { asked = hk; comeAlong(hk); }
  if (!ghosts[hk]) asked = ''; }, 500);
function comeAlong(k) { const n = other && other.look ? other.look.name : 'They'; G.say('drift', null, `${n} just flew to ${ghosts[k].n}. You can only go there with them. Come along?`, [{ t: 'Come along', f: () => { G.close(); if (other && other.k === k) goTo(k, other.x, other.y); } }, { t: 'Not now', f: G.close }]); }

// ===== the guest stays in the host's world =====
{ const fly = G.flyTo; G.flyTo = function (id) { if (state === 'on' && role === 'guest') { const k = /^tog_/.test(id) ? id.slice(4) : id;
    if (ghosts[k]) { G.close(); if (other && other.k === k && ghostReady(k)) return goTo(k, other.x, other.y); return G.toast('Only when they\'re there'); }
    if (!inWorld(k)) return G.toast('Not while you\'re visiting'); } return fly.apply(this, arguments); }; }
{ const arr = G.arrive; G.arrive = function (id) { if (/^tog_/.test(id)) { const k = id.slice(4); G.travel && G.travel(0); if (other && other.k === k) return goTo(k, other.x, other.y); return goTo('home', 1200, 740); } return arr.apply(this, arguments); }; }
// on the map: islands only they have wait for them, and the guest's own extra ones wait for later
addEventListener('click', (e) => { if (state !== 'on' || role !== 'guest') return; const b = e.target.closest && e.target.closest('#atlas [data-i]'); if (!b) return; const id = b.dataset.i;
  if (/^tog_/.test(id)) { if (!other || other.k !== id.slice(4)) { e.stopPropagation(); e.preventDefault(); G.toast('Only when they\'re there'); } return; }
  if (!inWorld(id)) { e.stopPropagation(); e.preventDefault(); G.toast('Not while you\'re visiting'); } }, true);

// ===== the messages =====
function onMsg(m) { if (!m || typeof m !== 'object' || typeof m.t !== 'string') return;
  if (m.t === 'hi') { if (m.v !== window.MPIN) { send({ t: 'hi', v: window.MPIN, look: myLook() }); return stop('pin'); } const l = cleanLook(m.look); if (!l) return; other = Object.assign(other || {}, { look: l }); if (!helloSent || role === 'host') sayHi(); if (state === 'hi') start(); return; }   
  if (state !== 'on') return;
  if (m.t === 'p') { if (!numIn(m.n, 0, 1e9) || !KEY.test(String(m.k || '')) || !numIn(m.x, -6000, 9000) || !numIn(m.y, -6000, 9000)) return; const o = other || (other = {}); if (o.n != null && m.n <= o.n && m.n > o.n - 1e6) return;
    Object.assign(o, { n: m.n, k: m.k, x: m.x, y: m.y, d: m.d === -1 ? -1 : 1, m: !!m.m, b: !!m.b, a: !!m.a, seen: now() }); if (o.rx != null && o.k !== o.lk) { const sh = shift(o.lk, o.k); if (sh) { o.rx += sh[0]; o.ry += sh[1]; } else o.rx = o.ry = null; } o.lk = o.k; paint(); return; }
  if (m.t === 'wave') { if (numIn(m.i, 0, PHRASES.length - 1) && Number.isInteger(m.i) && other) { other.wave = { i: m.i, t: now() }; } return; }
  if (m.t === 'w' && role === 'guest') { if (m.sci && typeof m.sci === 'object' && m.plots && typeof m.plots === 'object') { const sci = {}, plots = {}; for (const [k, v] of Object.entries(m.sci).slice(0, 400)) if (/^[a-z0-9_]{1,40}$/i.test(k) && numIn(v, 0, 100)) sci[k] = v; for (const [k, v] of Object.entries(m.plots).slice(0, 400)) if (/^[a-z0-9_]{1,40}$/i.test(k) && (typeof v === 'boolean' || numIn(v, -1e6, 1e6))) plots[k] = v; worldV = { sci, plots, step: numIn(m.step, 0, 99) ? m.step : 0 }; } return; }
  if (m.t === 'isl' && role === 'guest') { const first = !isl; if (Array.isArray(m.L) && m.L.length <= 60) gotIslands(m.L.filter((q) => Array.isArray(q) && KEY.test(String(q[0])) && numIn(q[2], 100, 6000) && numIn(q[3], 100, 6000) && typeof q[4] === 'string' && /^[0-9a-f]{160}$/.test(q[4]) && Array.isArray(q[5]) && q[5].length <= 80 && q[5].every((x) => typeof x === 'string' && /^[a-z0-9_:]{1,30}$/i.test(x))).map((q) => [q[0], str(q[1], 40) || 'An island', q[2], q[3], q[4], q[5]])); if (first) joinPlace(); return; }
  if (m.t === 'want' && role === 'host') { sendIsl(); const w = worldNow(); lastWorld = JSON.stringify(w); send(w); return; }
  if (m.t === 'need' && role === 'host') { if (typeof m.k === 'string') sendLand(m.k); return; }
  if (m.t === 'land' && role === 'guest') { if (typeof m.k === 'string' && ghosts[m.k] && numIn(m.of, 1, 60) && Number.isInteger(m.i) && m.i >= 0 && m.i < m.of && typeof m.s === 'string' && m.s.length <= 6000) gotLand(m); return; }
  if (m.t === 'bye') { stop('left'); } }
// the guest lands next to the host, wherever that is in the host's world
function joinPlace() { if (role !== 'guest' || !other || !other.k) return setTimeout(joinPlace, 400); const k = other.k;
  if (shared(k) && goTo(k, other.x, other.y)) return; if (ghosts[k]) { if (ghostReady(k)) { goTo(k, other.x, other.y); return; } return setTimeout(joinPlace, 400); } goTo('home', 1200, 740); }

// ===== starting, losing and leaving =====
const handlers = { open(back) { if (back && state === 'lost') { state = 'on'; lostAt = 0; G.toast('Back together'); sayHi(); if (role === 'host') sendIsl(); paint(); return; } state = 'hi'; helloSent = false; sayHi(); },
  msg: onMsg, close(why) { if (why === 'lost') { if (state !== 'on') return; state = 'lost'; lostAt = now(); paint(); G.toast('Lost the connection. Waiting a moment in case it comes back'); return; } stop(why); } };
function sayHi() { helloSent = true; LINK.send({ t: 'hi', v: window.MPIN, look: myLook() }); }
// if a hello or the island list goes missing on the way, the guest asks again (the host answers every hello)
setInterval(() => { if (role !== 'guest') return; if (state === 'hi') sayHi(); else if (state === 'on' && (!isl || !worldV)) send({ t: 'want' }); }, 1500);
function sendIsl() { send({ t: 'isl', L: myIslands().map(([k, n, sc]) => { const b = bounds(sc); return [k, n, b.W, b.H, sig(sc), ids(sc)]; }) }); lastWorld = ''; }
function start() { state = 'on'; G.close(); G.toast(`${other.look.name} ${role === 'host' ? 'joined you' : 'is here'}`); sendPos(true); if (role === 'host') sendIsl(); paint(); }
setInterval(() => { if (state === 'lost' && now() - lostAt > LIFE) { G.toast('They didn\'t come back, so it\'s just you again'); stop('gone'); } }, 1000);
function stop(why) { const wasGuest = role === 'guest', name = other && other.look ? other.look.name : 'They'; try { LINK.close(); } catch (e) {} swapOut(); state = 'off'; role = ''; other = null; worldV = null; isl = null; asked = '';
  unhide(); for (const k of Object.keys(ghosts)) { const w = G.WIPS.findIndex((x) => x.id === 'tog_' + k); if (w >= 0) G.WIPS.splice(w, 1); delete G.WSC['tog_' + k]; delete (S.flags || {})['seen_tog_' + k]; } ghosts = {};
  if (wasGuest && G.scene) { G.go(G.ISL, 1200, 740); G.camHome(); }   // the guest goes back to their own home island
  if (why === 'pin') panel('Different versions', 'You\'re on different versions of the game. Both of you refresh the page, then try again.');
  else if (why === 'left') G.toast(`${name} left`); paint(); }
function leave() { if (state !== 'off') { send({ t: 'bye' }); } stop('me'); if (G.scene && G.scene.togKey) { G.go(G.ISL, 1200, 740); G.camHome(); } }

// ===== the screens: start or join, and the pill while together =====
const css = document.createElement('style');
css.textContent = `#togp{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 66px);transform:translateX(-50%);z-index:40;display:none;align-items:center;gap:6px;background:#fff;border-radius:999px;padding:6px 8px 6px 14px;box-shadow:0 4px 18px rgba(60,30,80,.18);font-weight:700;color:#2a2238;max-width:calc(100vw - 24px);flex-wrap:wrap;justify-content:center}
#togp b{color:#6E2585;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:40vw}#togp small{color:#6b5b7a;font-weight:600}#togp button{min-height:40px;border:0;border-radius:999px;padding:0 14px;font:inherit;font-weight:700;cursor:pointer;background:#F3EDF7;color:#2a2238}#togp button.y{background:#FFCB05}
body.togon #toast{pointer-events:none}#togw{display:none;gap:6px;flex-wrap:wrap;justify-content:center;width:100%}#togw.on{display:flex}body.hoon #togp,body.atl #togp{display:none!important}
.togcode{font-size:44px;font-weight:800;letter-spacing:.18em;color:#6E2585;text-align:center;margin:10px 0;user-select:all}.togin{font-size:28px;letter-spacing:.2em;text-transform:uppercase;text-align:center;width:100%;max-width:280px}`;
document.head.appendChild(css);
const pill = document.createElement('div'); pill.id = 'togp'; pill.style.display = 'none'; pill.innerHTML = '<span><b></b> <small></small></span><button data-g>Go to them</button><button data-w>Wave</button><button data-l>Leave</button><div id="togw"></div>'; document.body.appendChild(pill);
PHRASES.forEach((p, i) => { const b = document.createElement('button'); b.textContent = p; b.onclick = () => { myWave = { i, t: now() }; send({ t: 'wave', i }); $('#togw').classList.remove('on'); }; $('#togw').append(b); });
pill.querySelector('[data-g]').onclick = goToThem; pill.querySelector('[data-w]').onclick = () => $('#togw').classList.toggle('on'); pill.querySelector('[data-l]').onclick = leave;
function paint() { document.body.classList.toggle('togon', state !== 'off'); if (state === 'off') { pill.style.display = 'none'; return; } pill.style.display = 'flex'; const o = other, n = o && o.look ? o.look.name : '...';
  pill.querySelector('b').textContent = state === 'lost' ? 'Connection lost' : `With ${n}`; pill.querySelector('small').textContent = state === 'lost' ? 'waiting...' : o && o.a ? 'away' : o && o.b ? 'busy' : o && o.k && o.k !== key() ? 'somewhere else' : ''; }
setInterval(paint, 1000);
function panel(h, p, html = '') { const o = G.over(`<h2></h2><p></p>${html}<p class="labbar" id="togbar"></p>`); o.querySelector('h2').textContent = h; o.querySelector('p').textContent = p; return o; }
function open() { if (state === 'on' || state === 'lost') return panel('Playing together', `You're playing with ${other && other.look ? other.look.name : 'someone'}.`, '<p class="labbar"><button class="btn" id="togl">Leave</button> <button class="btn alt" id="togc">Close</button></p>'), wire({ togl: leave, togc: G.close });
  if (!navigator.onLine) return panel('Play together', 'Playing together needs the internet. Try again when you\'re online.', '<p class="labbar"><button class="btn alt" id="togc">Close</button></p>'), wire({ togc: G.close });
  panel('Play together', 'One of you starts and gets a code. The other types it in on their own device and lands next to you. Everything you each do is saved in your own game.', '<p class="labbar"><button class="btn" id="togh">Start, and get a code</button> <button class="btn y" id="togj">I have a code</button> <button class="btn alt" id="togc">Close</button></p>');
  wire({ togh: host, togj: joinScreen, togc: G.close }); }
function wire(m) { const o = $('#over'); for (const [id, f] of Object.entries(m)) { const b = o.querySelector('#' + id); if (b) b.onclick = f; } }
function host() { role = 'host'; state = 'wait'; panel('Your code', 'Getting one...'); LINK.host(handlers).then((code) => { const o = panel('Your code', 'Tell them this code. They type it in under Play together. Keep this game open.', '<div class="togcode"></div><p class="labbar"><button class="btn alt" id="togx">Stop</button></p>'); o.querySelector('.togcode').textContent = code; wire({ togx: () => { leave(); G.close(); } }); })
  .catch((e) => { role = ''; state = 'off'; panel('Play together', e && e.why === 'offline' ? 'Playing together needs the internet.' : 'That didn\'t work. Try again in a moment.'); }); }
function joinScreen() { const o = panel('Type their code', 'Six letters and numbers, from their screen.', '<p><input class="togin" maxlength="14" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC123"></p><p class="labbar"><button class="btn" id="togg">Join</button> <button class="btn alt" id="togc">Back</button></p><p class="sub" id="togm"></p>');
  const inp = o.querySelector('input'), msg = o.querySelector('#togm'); inp.oninput = () => { inp.value = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); }; inp.onkeydown = (e) => { if (e.key === 'Enter') join(); }; if (!document.body.classList.contains('touch')) inp.focus();
  const join = () => { const c = inp.value; if (c.length !== 6) { msg.textContent = 'The code has six letters and numbers.'; return; } msg.textContent = 'Joining...'; role = 'guest'; state = 'wait';
    LINK.join(c, handlers).catch((e) => { role = ''; state = 'off'; msg.textContent = e && e.why === 'full' ? 'That game already has two players.' : e && e.why === 'offline' ? 'Playing together needs the internet.' : e && e.why === 'blocked' ? 'Found their game, but your two internets won\'t link up. Try both on the same wifi. No luck? One of you turns on a phone hotspot and the other joins it.' : 'No game with that code. Check it with them and try again.'; }); };
  wire({ togg: join, togc: open }); }
// the button in Settings (patch_together.py adds the row) and on the map screen
addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('#setog,#atltog'); if (!b) return; e.preventDefault(); if (b.id === 'atltog' && window.ATLAS && ATLAS.st) { const t = setInterval(() => { if (!ATLAS.st) { clearInterval(t); open(); } }, 100); const x = $('#atlas [data-x]'); if (x) x.click(); return; } open(); });
setInterval(() => { const a = document.getElementById('atlas'); if (!a || a.querySelector('#atltog')) return; const b = document.createElement('button'); b.id = 'atltog'; b.className = 'btn sm'; b.textContent = 'Play together'; b.style.cssText = 'position:absolute;left:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 12px);z-index:5'; a.appendChild(b); }, 500);

window.TOG = { open, leave, host, get state() { return state; }, get role() { return role; }, get other() { return other; }, get islands() { return isl; }, get ghosts() { return ghosts; }, key, sceneOf, landOf, goToThem, busy, own, sig };
})();
