/* mPower: the magic island goes, and its places pop up anywhere (26 Dec 2026, Salman Kabani). Both years.
   Potion Market, Star Compass and the Whispering Well shimmer in near you, outdoors on any island, on ground you can walk to. One tap
   whisks you in (the same lesson and build as before), and when you close it you're exactly where you were.
   - One at a time, now and then. Never on a door, a person or anything you can use, and never during a lesson, race, boss, story,
     map or lock. They fade out after a while.
   - Learning never depends on luck: POPUP.call('potion') opens one straight away. The Topics board, "Take me there" in the news,
     Juniper and the daily practice all use it.
   - Juniper now lives on the home island and calls any of the three for you. The Geography, Business and French (Year 7:
     Languages) bosses moved to the home island too.
   - Everything earned keeps its name: S.sci.potion, .star and .well, boss progress and question history. A half-built place shows
     its build, rising from the ground, with how far it's got. */
(() => {
const G = window.__G; if (!G || !G.LANDS || !G.LANDS.magic) return;
const S = G.S, P = G.P, LAND = 'magic';
const sites = () => G.ALLSITES().filter((b) => b.land === LAND), site = (id) => sites().find((b) => b.id === id);
const lvl = (id) => Math.min(100, (S.sci || {})[id] || 0);
const short = (b) => b.sub.split(':')[0];

// ===== the island goes: off the travel list and the map, and nobody can be left standing on it =====
{ const i = G.WIPS.findIndex((w) => w.id === LAND); if (i >= 0) G.WIPS.splice(i, 1); }
const onIt = () => G.scene && (G.scene.land === LAND || G.scene === G.WSC[LAND]);
setTimeout(() => { if (onIt()) { G.go(G.ISL, 2050, 820); G.camHome(); } }, 0);

// ===== Juniper moves to the home island, and the bosses come with her =====
const JUN = { x: 1150, y: 830 };
// index.html fills home with people a moment after loading (initNpcs replaces the whole list), so wait for that or she'd be wiped
const junIn = setInterval(() => { const L = G.ISL.npcs; if (!L || !L.some((n) => n.id === 'laurent')) return; clearInterval(junIn); if (!L.some((n) => n.id === 'juniper')) L.push({ id: 'juniper', x: JUN.x, y: JUN.y }); }, 200);
const HOME = { Geography: [1500, 410], Business: [310, 700], French: [1250, 1250], Languages: [1250, 1250] };
const moveBosses = () => { if (!window.BOSS || !BOSS.B) return; Object.entries(BOSS.B).forEach(([k, v]) => { if (v && v[3] === LAND) { const p = HOME[k] || [1250, 1250]; v[3] = 'home'; v[4] = p[0]; v[5] = p[1]; } }); };
moveBosses(); setTimeout(moveBosses, 0);   // Year 7 makes its Languages boss from the French one, maybe after this file
G.TALK.juniper = () => { const L = sites();
  G.say('juniper', null, S.flags && S.flags.junMoved ? 'Need one of the magic places? I can call it right here.' : 'You know the humming island? It sort of fizzed off. Now its places pop up wherever you are. Or I can call one for you, right now.',
    [...L.map((b) => ({ t: `${b.name}: ${short(b)}${lvl(b.id) < 100 ? ` (${lvl(b.id)}% built)` : ''}`, f: () => call(b.id) })), { t: 'Bye!', f: G.close }]);
  if (S.flags && !S.flags.junMoved) { S.flags.junMoved = 1; G.save(); } };

// ===== where one may appear =====
const busy = () => { if (G.mode !== 'walk') return true; const b = document.body.classList;
  if (b.contains('atl') || b.contains('hoon')) return true;                                  // the map, a lesson screen
  const sch = document.getElementById('sch'); if (sch && sch.style.display === 'block') return true;   // school or prayer lock
  if (window.__MP && __MP.locked && __MP.locked()) return true;
  if (G.indoors && G.indoors()) return true;
  const sc = G.scene; if (!sc || sc.floor || typeof sc.blocked !== 'function') return true;
  if (window.RIDE && RIDE.on) return true;
  return false; };
const things = (sc) => [...(sc.npcs || []), ...(sc.doors || []), ...(sc.spots || []), ...(window.EXT ? EXT.targets(sc).map((t) => t.o).filter((o) => o.id !== 'popup') : [])];
// walkable from here? a quick flood on a 20 px grid
function reach(sc, x0, y0, x1, y1, max = 40) { const g = 20, key = (x, y) => x + ',' + y, sx = Math.round(x0 / g), sy = Math.round(y0 / g), tx = Math.round(x1 / g), ty = Math.round(y1 / g), seen = new Set([key(sx, sy)]); let q = [[sx, sy]];
  for (let d = 0; d < max && q.length; d++) { const n = []; for (const [x, y] of q) { if (Math.abs(x - tx) <= 1 && Math.abs(y - ty) <= 1) return true; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, k = key(X, Y); if (seen.has(k) || sc.blocked(X * g, Y * g)) continue; seen.add(k); n.push([X, Y]); } } q = n; } return false; }
function spot(sc) { const T = things(sc);
  for (let i = 0; i < 60; i++) { const a = Math.random() * 6.283, r = 120 + Math.random() * 110, x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r * .8;
    if (x < 40 || y < 40 || x > (sc.w || 3000) - 40 || y > (sc.h || 3000) - 40) continue;
    if ([[0, 0], [-34, 0], [34, 0], [0, -24], [0, 18]].some(([dx, dy]) => sc.blocked(x + dx, y + dy))) continue;
    if (T.some((o) => Math.hypot(o.x - x, o.y - y) < 110)) continue;
    if (!reach(sc, P.x, P.y, x, y)) continue;
    return { x: Math.round(x), y: Math.round(y) }; } return null; }

// ===== the pop-up itself =====
let pop = null, quiet = 0, walked = 0;
const FIRST = 45, GAP = [120, 240], LIFE = 50;   // seconds: walking before the first, between them, how long one stays
const pickOne = () => { const L = sites(); if (!L.length) return null; const w = L.map((b) => 1 + (100 - lvl(b.id)) / 25); let r = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < L.length; i++) { r -= w[i]; if (r <= 0) return L[i]; } return L[0]; };
function show(id) { const sc = G.scene, b = id ? site(id) : pickOne(); if (!b || busy()) return null; const at = spot(sc); if (!at) return null;
  pop = { id: b.id, sc, x: at.x, y: at.y, t0: G.T ? G.T() : 0, born: Date.now() }; return pop; }
function gone() { pop = null; quiet = GAP[0] + Math.random() * (GAP[1] - GAP[0]); }
setInterval(() => { if (pop) { if (G.scene !== pop.sc || Date.now() - pop.born > LIFE * 1000) gone(); return; }
  if (busy()) return; walked++; if (quiet > 0) { quiet--; return; } if (walked < FIRST) return; if (Math.random() < .25) { if (show()) walked = FIRST; } }, 1000);

// drawn with the trees and people, rising out of the ground as far as it's built
const calm = () => matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
if (window.EXT) {
  EXT.e.push((E, c, t) => { if (!pop || G.scene !== pop.sc) return; const b = site(pop.id), im = b && G.IM[b.s]; if (!b) return; const age = (Date.now() - pop.born) / 1000, left = LIFE - age;
    const fade = Math.min(1, age / 1.2, Math.max(0, left) / 2), bob = calm() ? 0 : Math.sin(t / 22) * 4, H = 150 * (b.h / 230), x = pop.x, y = pop.y + bob, lv = lvl(b.id);
    E.push({ y: pop.y, d: () => { c.save(); c.globalAlpha = fade;
      // the shimmer on the ground
      const g = c.createRadialGradient(x, pop.y, 4, x, pop.y, 70); g.addColorStop(0, 'rgba(255,230,120,.75)'); g.addColorStop(1, 'rgba(189,171,204,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(x, pop.y, 70, 22, 0, 0, 7); c.fill();
      if (im && im.naturalWidth) { const w = im.naturalWidth * H / im.naturalHeight;
        c.globalAlpha = fade * .32; c.drawImage(im, x - w / 2, y - H, w, H);                  // the whole thing, faint
        const k = lv >= 100 ? 1 : .18 + .82 * lv / 100;                                       // and as much as is built, solid
        c.globalAlpha = fade; c.save(); c.beginPath(); c.rect(x - w, y - H * k, w * 2, H * k + 2); c.clip(); c.drawImage(im, x - w / 2, y - H, w, H); c.restore(); }
      if (!calm()) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + t / 30, r = 46 + Math.sin(t / 9 + i) * 10, h = (t * 1.3 + i * 37) % 150; c.globalAlpha = fade * (.4 + .4 * Math.sin(t / 7 + i)); c.fillStyle = i % 2 ? '#FFCB05' : '#fff'; c.beginPath(); c.arc(x + Math.cos(a) * r, pop.y - h, 3.2, 0, 7); c.fill(); }
      // its name, and how far it's built
      const label = lv >= 100 ? b.name : `${b.name} · ${lv}% built`; c.globalAlpha = fade; c.font = '700 20px Flex,"Segoe UI",Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      const tw = c.measureText(label).width, ly = y - H - 24; c.fillStyle = lv >= 100 ? '#6E2585' : '#fff'; c.beginPath(); c.roundRect(x - tw / 2 - 14, ly - 16, tw + 28, 32, 16); c.fill(); c.fillStyle = lv >= 100 ? '#FFCB05' : '#6E2585'; c.fillText(label, x, ly + 1);
      c.restore(); } }); });
  EXT.t.push((sc) => (pop && sc === pop.sc && site(pop.id) ? [{ t: 'door', o: { id: 'popup', x: pop.x, y: pop.y + 14, get name() { const b = site(pop ? pop.id : ''); return b ? `${b.name} (${short(b)})` : ''; }, go: () => enter(pop.id) } }] : []));
}

// ===== going in: a little whoosh, then the place itself. Closing it leaves you where you stood =====
const css = document.createElement('style');
css.textContent = '#popfx{position:fixed;inset:0;pointer-events:none;z-index:60;background:radial-gradient(circle at 50% 55%,rgba(255,240,170,.95),rgba(189,171,204,.85) 40%,rgba(110,37,133,0) 75%);opacity:0;transition:opacity .25s}#popfx.on{opacity:1}@media (prefers-reduced-motion: reduce){#popfx{transition:none;background:rgba(243,237,247,.85)}}';
document.head.appendChild(css);
const fx = document.createElement('div'); fx.id = 'popfx'; document.body.appendChild(fx);
function enter(id) { const b = site(id); if (!b) return; if (pop && pop.id === id) gone(); try { G.sfx('build'); } catch (e) {}
  fx.classList.add('on'); setTimeout(() => { fx.classList.remove('on'); G.labGame(id); }, calm() ? 60 : 380); }
// straight away, from anywhere: Topics, the news, Juniper, the daily practice
function call(id) { if (!site(id)) return false; if (G.mode === 'dlg' || G.mode === 'over') G.close(); enter(id); return true; }

window.POPUP = { call, has: (id) => !!site(id), show, get now() { return pop; }, sites, spot, busy, LIFE };
})();
