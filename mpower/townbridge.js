/* mPower bridge from home to the town (26 Dec 2026, Salman Kabani). Year 10 and Year 7. The town sits just off home's west shore, and a wooden
   bridge joins them, done the way Mathland and Archie's town are joined (mathcity.js). Whichever side you're on, the other one is drawn live beside
   it, and half way over you carry on in the other side's numbers with nothing moving on the screen. A click on the far side walks you over first.
   T is how far apart they are: a spot on home at (x, y) is the same spot as (x + T[0], y + T[1]) in the town's own numbers. Open from the start, a
   signpost at each end, pets come too. Saves nothing. */
(() => {
const G = window.__G; if (!G || !G.ISL || !G.WSC || !G.WSC.town || !window.ISLE) return;
const HOME = G.ISL, TOWN = G.WSC.town, T = [1410, 60];
const GY = 655, A = -85, B = 225, MID = 70; // the bridge in home's numbers: y, west end, east end, and where you swap sides
const HPATH = [335, 622], TROAD = [1180, 632]; // home's sandy path by the house, the end of the town's main road
ISLE.load('en_post');

// ===== the bridge, the same one drawn from either side (ox, oy shift it into the town's numbers) =====
function bridge(E, c, ox, oy) { const a = A + ox, b = B + ox, y = GY + oy, n = 17, w = (b - a) / n, hump = (u) => Math.sin(u * 3.1416) * 8;
  E.push({ y: -1e5, d: () => { c.lineCap = 'round';
    for (const [lw, f] of [[34, '#e9d29a'], [20, '#f3e2b4']]) { c.strokeStyle = f; c.lineWidth = lw; c.beginPath(); c.moveTo(b - 14, y); c.quadraticCurveTo(HPATH[0] - 40 + ox, y + 2, HPATH[0] + ox, HPATH[1] + oy); c.stroke(); // up to the path by the house
      c.beginPath(); c.moveTo(a + 14, y); c.quadraticCurveTo(TROAD[0] - T[0] + 70 + ox, y + 4, TROAD[0] - T[0] + ox, TROAD[1] - T[1] + oy); c.stroke(); } // over to the town's road
    c.fillStyle = 'rgba(60,30,20,.18)'; c.fillRect(a + 10, y + 34, b - a - 20, 12);
    for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? '#a5683f' : '#b97a4a'; c.beginPath(); c.roundRect(a + i * w + 1, y - 40 - hump((i + .5) / n), w - 3, 80, 4); c.fill(); } } });
  const rail = (dy) => { const Y = y + dy; for (const u of [0, .2, .4, .6, .8, 1]) { const x = a + (b - a) * u, q = Y - hump(u), end = u === 0 || u === 1; c.fillStyle = '#7f4a30'; c.beginPath(); c.roundRect(x - (end ? 7 : 4), q - (end ? 58 : 38), end ? 14 : 8, end ? 64 : 42, 3); c.fill(); }
    c.strokeStyle = '#8a5a32'; c.lineWidth = 6; c.lineCap = 'round'; for (const h of [32, 16]) { c.beginPath(); for (let i = 0; i <= 14; i++) { const u = i / 14, x = a + (b - a) * u, q = Y - h - hump(u); i ? c.lineTo(x, q) : c.moveTo(x, q); } c.stroke(); } };
  E.push({ y: y - 40, d: () => rail(-38) }, { y: y + 44, d: () => rail(42) });
  // a signpost at each end, with a name on it
  const post = (x, py, txt) => E.push({ y: py, d: () => { ISLE.pic(c, 'en_post', x, py, 92); if (G.SNAP && !window.MLIVE) return; c.font = 'bold 15px Flex,Segoe UI,sans-serif'; c.textAlign = 'center'; const tw = c.measureText(txt).width + 22; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x - tw / 2, py - 124, tw, 28, 12); c.fill(); c.fillStyle = '#6E2585'; c.fillText(txt, x, py - 104); } });
  post(B + 34 + ox, y - 44, 'The town'); post(A - 40 + ox, y - 44, 'Home'); }
const onBridge = (x, y) => Math.abs(y - GY) < 28 && x > A - 60 && x < B + 50;

// walking: the bridge is ground on both sides
{ const h = HOME.blocked, k = TOWN.blocked; HOME.blocked = function (x, y) { return !onBridge(x, y) && h.call(this, x, y); }; TOWN.blocked = function (x, y) { return !onBridge(x - T[0], y - T[1]) && k.call(this, x, y); }; }

// the other side, drawn live beside the one you're on. Pets and followers stay out of it, they belong to your side
function beside(other, sx, sy, R) { return (c) => { if (G.SNAP || !G.cam) return; const z = G.cam.z, hw = innerWidth / 2 / z, hh = innerHeight / 2 / z, x = G.cam.x + sx, y = G.cam.y + sy; if (x + hw < R[0] || x - hw > R[2] || y + hh < R[1] || y - hh > R[3]) return;
  const e = window.EXT && EXT.ents, p = window.PIR && PIR.pet; c.save(); window.MLIVE = 1; if (e) EXT.ents = () => {}; if (p) PIR.pet = null; try { G.drawBare(c, other, x, y, z * devicePixelRatio, innerWidth * devicePixelRatio, innerHeight * devicePixelRatio); } finally { window.MLIVE = 0; if (e) EXT.ents = e; if (p) PIR.pet = p; c.restore(); } }; }
const townBy = beside(TOWN, T[0], T[1], [-1600, -340, 1480, 1700]), homeBy = beside(HOME, -T[0], -T[1], [0, 80, 2400, 1520]);
// home's own drawing hooks can be set later by other files (pirate.js does in Year 7), so keep ours wrapped round whatever is there
function hook() {
  if (!(HOME.under && HOME.under.tb)) { const u = HOME.under, f = function (c, t) { townBy(c); if (u) u.call(this, c, t); }; f.tb = 1; HOME.under = f; }
  if (!(HOME.ents && HOME.ents.tb)) { const o = HOME.ents, f = function (c, t) { const E = o ? o.call(this, c, t) : [], L = []; bridge(L, c, 0, 0); return E.concat(L); }; f.tb = 1; HOME.ents = f; }
  if (!(TOWN.under && TOWN.under.tb)) { const u = TOWN.under, f = function (c, t) { homeBy(c); if (u) u.call(this, c, t); }; f.tb = 1; TOWN.under = f; }
  if (!(TOWN.ents && TOWN.ents.tb)) { const o = TOWN.ents, f = function (c, t) { const E = o ? o.call(this, c, t) : []; bridge(E, c, T[0], T[1]); return E; }; f.tb = 1; TOWN.ents = f; }
}
hook(); setInterval(hook, 400);

// half way over: same step, same spot on the screen, the other side's numbers from here on
let next = null;
function cross() { const P = G.P, c = G.cam, h = G.scene === HOME; if (!h && G.scene !== TOWN) return; if (Math.abs(P.y - (h ? GY : GY + T[1])) > 40) return; if (h ? P.x > MID - 8 : P.x < MID + T[0] + 8) return;
  const s = h ? 1 : -1, x = P.x + s * T[0], y = P.y + s * T[1], cx = c.x + s * T[0], cy = c.y + s * T[1], free = c.free, to = next, pt = window.PETS && PETS.pt;
  if (pt && pt.sc === G.scene) { pt.x += s * T[0]; pt.y += s * T[1]; pt.sc = h ? TOWN : HOME; }
  G.go(h ? TOWN : HOME, x, y); c.x = cx; c.y = cy; c.free = free; next = null;
  if (to) G.walkTo(to[0], to[1]); }
// a click on the far side: walk to the bridge, then carry on to where you meant
function aim(x, y) { next = null; const h = G.scene === HOME; if (!h && G.scene !== TOWN) return [x, y]; if (h ? x > MID : x < MID + T[0]) return [x, y];
  const s = h ? 1 : -1; next = [x + s * T[0], y + s * T[1]]; return h ? [MID - 24, GY] : [MID + T[0] + 24, GY + T[1]]; }

// tap the signpost to walk over
if (window.EXT) EXT.t.push((sc) => sc === HOME ? [{ t: 'door', o: { id: 'tbr_town', x: B + 34, y: GY + 6, name: 'Over the bridge: the town', go: () => G.walkTo(TROAD[0] - T[0], TROAD[1] - T[1] + 50) } }]
  : sc === TOWN ? [{ t: 'door', o: { id: 'tbr_home', x: A - 40 + T[0], y: GY + T[1] + 6, name: 'Over the bridge: home', go: () => G.walkTo(HPATH[0] + 30 + T[0], HPATH[1] + T[1] + 40) } }] : []);

// the map: the town sits just west of home, with the bridge drawn between them (atlas.js calls map())
const at = setInterval(() => { if (!window.ATLAS) return; clearInterval(at); const Y7 = !!window.Y7, L = ATLAS.L, U = ATLAS.U;
  L.town = [240, 430, 240]; U.town = [109, 606, 180]; L.night = Y7 ? [1460, 140, 112] : [1490, 800, 112]; }, 50);
function map(c, k) { const t = k.get('town'), h = k.get('home'); if (!t || !h || k.far <= 0) return; c.globalAlpha = k.far; k.joined(c, k.toA(t, A + T[0] + 10, GY + T[1]), k.toA(h, B - 10, GY), k.X, k.Y, k.z); c.globalAlpha = 1; }

window.TBRIDGE = { T, cross, aim, map, onBridge, GY, MID };
})();
