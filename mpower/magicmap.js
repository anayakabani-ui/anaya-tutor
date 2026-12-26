/* mPower magic map (26 Dec 2026, Salman Kabani). Open the map, tap an island, see it close up with its places named, tap one and you're magicked
   there: a second of swirl and sparkles and you're standing right beside it. "Just land here" drops you at the island's usual spot.
   Drift still chats like anyone else, and "Show me the map" is one of his options: that opens the same map, but he flies you there in the airship like before. ATLAS.fly, G.flyTo and G.goHere still fly.
   Every island gets this by itself: places come from each scene's doors, spots, people, extra targets (EXT) and, on the big islands, its named areas.
   Story spots on the pirate island stay locked and nameless. Never lands in water, in a building or on a person, and always somewhere you can walk away from. */
(() => {
const G = window.__G; if (!G || !window.ATLAS) return;
const S = G.S, Y7 = !!window.Y7, $ = (s, r = document) => r.querySelector(s), calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const LAND = [0, 10, 1400, 1140], rect = (id) => (ATLAS.RECT || {})[id] || LAND;
const pir = () => S.pir || {}, built = () => (pir().step || 0) >= 4;
const sceneOf = (id) => id === 'home' ? G.ISL : id === 'pirate' ? window.PIR && PIR.isle : G.WSC[id];
const isPir = (s) => !!(window.PIR && s && (s === PIR.isle || s.id === 'pisle'));
const curScene = () => G.scene;

// ---------- what's on an island
const nameOf = (o) => { try { const n = typeof o.name === 'function' ? o.name() : o.name; return typeof n === 'string' ? n : ''; } catch (e) { return ''; } };
const tidy = (n) => { n = n.replace(/^(Enter|Go in:|Build:|Read:)\s*/i, '').replace(/\s*\([^)]*\)\s*$/, '').replace(/:\s*build it in.*$/i, '').replace(/\*$/, '').trim(); return n ? n[0].toUpperCase() + n.slice(1) : n; };
const SKIP = (id, n) => id === 'out' || /^junk/.test(id) || /^map\d*$|_map$/.test(id) || /^map of/i.test(n);
function placesOf(id) {
  const sc = sceneOf(id); if (!sc) return [];
  const out = [], story = isPir(sc), r = rect(id);
  const put = (p) => { if (!p.n && !p.lock) return; if (!isFinite(p.x) || !isFinite(p.y)) return; if (p.x < r[0] - 40 || p.x > r[0] + r[2] + 40 || p.y < r[1] - 40 || p.y > r[1] + r[3] + 40) return; /* parked off the map, so not there right now */ if (p.n && out.some((q) => q.n === p.n && Math.hypot(q.x - p.x, q.y - p.y) < 160)) return; out.push(p); };
  for (const [list, kind] of [[sc.doors, 'door'], [sc.spots, 'spot']]) for (const o of list || []) { const n = nameOf(o); if (SKIP(o.id, n)) continue; if (/not open yet/i.test(n)) { put({ n: tidy(n.replace(/:\s*not open yet/i, '')), x: o.x, y: o.y, k: kind, lock: 'soon' }); continue; } put({ n: tidy(n), x: o.x, y: o.y, k: kind }); }
  let ext = []; try { ext = window.EXT && EXT.targets ? EXT.targets(sc) : []; } catch (e) { ext = []; }
  for (const t of ext) { const o = t.o || {}, n = nameOf(o); if (/^junk/.test(o.id || '')) continue; if (story) { put({ n: '', x: o.x, y: o.y, k: 'door', lock: 'story' }); continue; } if (SKIP(o.id || '', n)) continue; put({ n: tidy(n), x: o.x, y: o.y, k: 'door' }); }
  for (const o of sc.npcs || []) { if (o.leaving || !G.CH[o.id]) continue; put({ n: G.CH[o.id].n, x: o.x, y: o.y, k: 'who', who: o.id }); }
  for (const [, p] of Object.entries(sc.places || {})) if (p && p[0]) put({ n: tidy(p[0]), x: p[1], y: p[2], k: 'area' });
  return out;
}

// ---------- a safe spot to stand: not water, not a building, not on top of someone, and you can walk off it
function canStand(sc, x, y) { try { if (sc.blocked(x, y)) return false; } catch (e) { return false; } for (const n of sc.npcs || []) if (Math.hypot(n.x - x, n.y - y) < 34) return false; return true; }
function roomy(sc, x, y) { const C = 20, seen = new Set(['0,0']); let q = [[0, 0]], n = 1; while (q.length && n < 40) { const nq = []; for (const [i, j] of q) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (i + a) + ',' + (j + b); if (seen.has(k)) continue; seen.add(k); const px = x + (i + a) * C, py = y + (j + b) * C; let ok = false; try { ok = !sc.blocked(px, py); } catch (e) {} if (ok) { nq.push([i + a, j + b]); n++; } } q = nq; } return n >= 30; }
function spotBy(sc, x, y, who) {
  const R = who ? [46, 60, 80, 110, 150, 200, 260] : [34, 54, 80, 110, 150, 200, 260, 330], A = [90, 60, 120, 30, 150, 0, 180, 45, 135, 270, 240, 300];
  for (const r of R) for (const a of who ? [0, 180, 30, 150, 90, 330, 210, 270] : A) { const px = x + Math.cos(a * Math.PI / 180) * r, py = y + Math.sin(a * Math.PI / 180) * r * .8; if (canStand(sc, px, py) && roomy(sc, px, py)) return [Math.round(px), Math.round(py)]; }
  return null;
}

// ---------- the close-up of one island
let box = null, cur = null, mode = 'magic', pass = 0, pend = null, busy = 0;
const css = document.createElement('style');
css.textContent = `#mmap{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(980px,calc(100vw - 20px));max-height:calc(100vh - 20px);overflow:auto;background:#fff;border-radius:22px;box-shadow:var(--sh);padding:14px 16px 16px;z-index:5;color:var(--ink)}
#mmap .mmh{display:flex;align-items:center;gap:10px;flex-wrap:wrap}#mmap .mmh h2{margin:0;font-size:24px;color:var(--p);flex:1 1 auto;line-height:1.2}#mmap .mmh h2 small{display:block;font-size:14.5px;color:var(--mut);font-weight:400;margin-top:2px}
#mmap .mmh .btn{margin:0;flex:none}#mmap .mmgo{background:var(--y);color:#2b1c33}
#mmap .mmw{position:relative;margin-top:10px;border-radius:16px;overflow:auto;background:#bfe6f8;-webkit-overflow-scrolling:touch}#mmap .mmw>div{position:relative;min-width:640px}#mmap canvas{display:block;width:100%;height:auto}
#mmap .mmp{position:absolute;transform:translate(-50%,-50%);border:0;background:none;padding:0;margin:0;font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
#mmap .mmp i{display:block;width:16px;height:16px;border-radius:50%;background:var(--p);border:3px solid #fff;box-shadow:0 2px 6px rgba(42,20,56,.35);margin:auto}
#mmap .mmp.who i{background:var(--y)}#mmap .mmp.area i{display:none}#mmap .mmp.lock i{background:#9aa1ad;width:14px;height:14px}
#mmap .mmp span{position:absolute;left:50%;top:100%;transform:translateX(-50%);margin-top:2px;background:#fff;border-radius:9px;padding:2px 8px;font-size:13px;font-weight:700;white-space:nowrap;box-shadow:0 2px 6px rgba(42,20,56,.25);color:var(--ink)}
#mmap .mmp.area span{position:static;transform:none;display:block;background:rgba(255,255,255,.72);color:var(--pd);font-style:italic;box-shadow:none}
#mmap .mmp.lock span{color:var(--mut)}#mmap .mmp.off span{display:none}#mmap .mmp:hover span,#mmap .mmp:focus-visible span{display:block;background:var(--y);color:#2b1c33;z-index:2}
#mmap .mmp.me i{background:#fff;border-color:var(--p);width:20px;height:20px}
#mmap .mmsay{min-height:22px;margin:10px 2px 0;font-weight:700;color:var(--pd)}#mmap .mmsay:empty{display:none}
#mmap .mml{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}#mmap .mml button{border:0;border-radius:11px;background:var(--pl);color:var(--pd);font:inherit;font-size:14.5px;font-weight:700;padding:7px 12px;cursor:pointer}#mmap .mml button.who{background:#fff5cc;color:#5b4300}#mmap .mml button.lock{background:#eef0f3;color:#6b7280}
#mmap .mml button:hover,#mmap .mml button:focus-visible{background:var(--y);color:#2b1c33}
#atlas.mmon .ai,#atlas.mmon .ah,#atlas.mmon .mmnote,#atlas.mmon .fly{opacity:0!important;pointer-events:none!important}
#atlas .mmnote{position:absolute;left:50%;top:calc(max(10px,env(safe-area-inset-top)) + 56px);transform:translateX(-50%);background:rgba(255,255,255,.9);border-radius:12px;padding:5px 12px;font-size:14px;color:var(--mut);white-space:nowrap;opacity:0;pointer-events:none;transition:opacity .3s}#atlas.map .mmnote{opacity:1}@media (max-width:760px),(max-height:480px){#atlas .mmnote{display:none}}
#mmfx{position:fixed;inset:0;z-index:60;pointer-events:none;overflow:hidden}#mmfx .sw{position:absolute;left:50%;top:50%;width:150vmax;height:150vmax;margin:-75vmax 0 0 -75vmax;border-radius:50%;background:conic-gradient(from 0deg,#6E2585,#BDABCC,#FFCB05,#6E2585,#BDABCC,#FFCB05,#6E2585);animation:mmsw 1s ease-in-out forwards;opacity:0}
#mmfx .gl{position:absolute;inset:0;background:radial-gradient(circle,rgba(255,255,255,.95),rgba(255,255,255,0) 60%);animation:mmgl 1s ease-in-out forwards;opacity:0}
#mmfx b{position:absolute;width:14px;height:14px;background:#fff;clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%);animation:mmsp 1s ease-out forwards;opacity:0}
#mmfx.calm .sw,#mmfx.calm b{display:none}#mmfx.calm .gl{background:rgba(189,171,204,.9);animation:mmcalm .42s ease-in-out forwards}
@keyframes mmsw{0%{transform:scale(0) rotate(0);opacity:0}40%{transform:scale(1) rotate(300deg);opacity:1}55%{transform:scale(1) rotate(420deg);opacity:1}100%{transform:scale(0) rotate(760deg);opacity:0}}
@keyframes mmgl{0%,30%{opacity:0}48%{opacity:1}62%{opacity:.8}100%{opacity:0}}
@keyframes mmsp{0%{opacity:0;transform:translate(0,0) scale(.3) rotate(0)}30%{opacity:1}100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(1.3) rotate(200deg)}}
@keyframes mmcalm{0%{opacity:0}45%{opacity:1}55%{opacity:1}100%{opacity:0}}`;
document.head.appendChild(css);

const islandName = (d) => d.id === 'home' ? 'Home' : d.id === 'pirate' ? (Y7 ? 'Mathland' : 'The pirate island') : d.name;
function closeUp(d) {
  const ui = $('#atlas'); if (!ui) return; shut(); cur = d;
  const sc = sceneOf(d.id); if (!sc) return;
  const P = placesOf(d.id), r = rect(d.id), here = curScene() === sc, drift = mode === 'drift';
  const lead = drift ? "Tap a place and I'll fly you there." : 'Tap a place and you\'ll land right next to it.';
  box = document.createElement('div'); box.id = 'mmap'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Close-up of ' + islandName(d));
  const pin = (p, i) => `<button class="mmp ${p.lock ? 'lock' : p.k}" data-p="${i}" style="left:${((p.x - r[0]) / r[2] * 100).toFixed(2)}%;top:${((p.y - r[1]) / r[3] * 100).toFixed(2)}%" aria-label="${esc(p.lock ? (p.n || 'Locked') : p.n)}"><i></i><span>${esc(p.lock === 'story' ? '?' : p.n)}</span></button>`;
  const chip = (p, i) => p.lock === 'story' ? '' : `<button class="${p.lock ? 'lock' : p.k === 'who' ? 'who' : ''}" data-p="${i}">${esc(p.n)}${p.lock ? ' (not yet)' : ''}</button>`;
  const order = P.map((p, i) => [p, i]).sort((a, b) => (a[0].k === 'who') - (b[0].k === 'who') || (a[0].k === 'area') - (b[0].k === 'area') || !!a[0].lock - !!b[0].lock);
  box.innerHTML = `<div class="mmh"><h2>${esc(islandName(d))}<small>${lead}</small></h2><button class="btn sm mmgo" data-land>Just land here</button><button class="btn sm alt" data-back>All islands</button></div>
    <div class="mmw"><div><canvas></canvas>${here ? `<button class="mmp me" data-me style="left:${((G.P.x - r[0]) / r[2] * 100).toFixed(2)}%;top:${((G.P.y - r[1]) / r[3] * 100).toFixed(2)}%" aria-label="You're here"><i></i><span>You</span></button>` : ''}${P.map(pin).join('')}</div></div>
    <p class="mmsay" aria-live="polite"></p><div class="mml">${order.map(([p, i]) => chip(p, i)).join('')}</div>`;
  ui.appendChild(box); ui.classList.add('mmon');
  const cv = $('canvas', box), w = Math.round(Math.min(1500, Math.max(640, Math.min(innerWidth - 32, 948)) * Math.min(2, devicePixelRatio || 1))), h = Math.round(w * r[3] / r[2]);
  cv.width = w; cv.height = h; try { G.drawBare(cv.getContext('2d'), sc, r[0] + r[2] / 2, r[1] + r[3] / 2, w / r[2], w, h); } catch (e) {}
  box.querySelector('[data-back]').onclick = shut; box.querySelector('[data-land]').onclick = () => go(d, null);
  box.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => tap(d, P[+b.dataset.p])));
  const me = box.querySelector('[data-me]'); if (me) me.onclick = () => say("That's you.");
  const wr = $('.mmw', box); requestAnimationFrame(() => { wr.scrollLeft = Math.max(0, wr.scrollWidth * ((here ? G.P.x : r[0] + r[2] / 2) - r[0]) / r[2] - wr.clientWidth / 2); unclash(); });
  const f = box.querySelector('[data-land]'); f && f.focus({ preventScroll: true });
}
// names that would sit on top of each other: keep the first, the rest show on hover and in the list below
function unclash() { if (!box) return; const got = []; box.querySelectorAll('.mmp span').forEach((s) => { const b = s.getBoundingClientRect(); if (!b.width) return; if (got.some((q) => b.left < q.right && b.right > q.left && b.top < q.bottom && b.bottom > q.top)) s.parentNode.classList.add('off'); else got.push(b); }); }
function shut() { const ui = $('#atlas'); if (ui) ui.classList.remove('mmon'); if (box) box.remove(); box = null; cur = null; }
function say(t) { const s = box && $('.mmsay', box); if (s) s.textContent = t; }
function tap(d, p) {
  if (!p) return; if (p.lock === 'story') { G.sfx('bad'); return say("Something's here, but it's part of a story. It'll open when the story gets that far."); }
  if (p.lock === 'soon') { G.sfx('bad'); return say(`${p.n} isn't open yet.`); }
  go(d, p);
}

// ---------- getting there
function go(d, p) {
  if (busy) return; const sc = sceneOf(d.id); if (!sc) return;
  let at = null; if (p) { at = spotBy(sc, p.x, p.y, p.k === 'who'); if (!at) { G.sfx('bad'); return say(`I can't find a safe spot by ${p.n}. Try one nearby.`); } }
  const drift = mode === 'drift' && sc !== curScene();
  if (drift) { pend = { id: d.id, p, at, t: Date.now() }; const b = $(`#atlas .ai[data-i="${d.id}"]`); shut(); pass = 1; try { b && b.click(); } finally { pass = 0; } return; }
  shut(); magic(() => land(d.id, sc, p, at));
}
function land(id, sc, p, at) {
  const same = curScene() === sc;
  if (!same) { if (id === 'pirate') { if (window.PIR && PIR.land) PIR.land(); else G.go(sc, 196, 660); } else G.arrive(id); }
  else G.travel(0);
  if (at) { if (G.mode !== 'walk') G.close(); G.go(sc, at[0], at[1]); }
  else if (same) { const q = (ATLAS.SPOT || {})[id] || [1110, 600]; const s = spotBy(sc, q[0], q[1]) || q; G.go(sc, s[0], s[1]); }
  G.camHome(); if (p) setTimeout(() => G.toast(p.k === 'who' ? `Poof! Right next to ${p.n}` : `Poof! ${p.n}`), same ? 0 : 900);
}
function magic(swap) {
  busy = 1; const q = calm(), atl = $('#atlas');
  document.body.classList.remove('atl'); if (atl) atl.style.display = 'none'; G.travel(0);
  const fx = document.createElement('div'); fx.id = 'mmfx'; if (q) fx.className = 'calm';
  fx.innerHTML = '<div class="sw"></div><div class="gl"></div>' + (q ? '' : Array.from({ length: 18 }, (_, i) => { const a = i / 18 * 6.283, r = 18 + (i * 37) % 30; return `<b style="left:${50 + Math.cos(a) * 6}%;top:${50 + Math.sin(a) * 6}%;--dx:${Math.round(Math.cos(a) * r)}vmin;--dy:${Math.round(Math.sin(a) * r)}vmin;animation-delay:${(i % 6) * 40}ms"></b>`; }).join(''));
  document.body.appendChild(fx); G.sfx('ok');
  setTimeout(() => { try { swap(); } catch (e) { console.error(e); } }, q ? 190 : 470);
  setTimeout(() => { fx.remove(); busy = 0; }, q ? 450 : 1050);
}

// ---------- the airship way, for Drift: fly, then step out right by the place you picked
const arr0 = G.arrive; G.arrive = (id) => { arr0(id); if (pend && pend.id === id) step(); };
function step() { const q = pend; pend = null; const sc = curScene(); if (!q || !q.p) return; const at = spotBy(sc, q.p.x, q.p.y, q.p.k === 'who') || q.at; if (!at) return; G.go(sc, at[0], at[1]); G.camHome(); }
setInterval(() => { if (!pend) return; if (Date.now() - pend.t > 30000) { pend = null; return; } if (!ATLAS.st && G.mode === 'walk' && curScene() === sceneOf(pend.id)) step(); }, 200);

// ---------- the big map: tapping an island opens its close-up instead of flying straight off
function find(id) { try { return ATLAS.places().find((a) => a.id === id); } catch (e) { return null; } }
addEventListener('click', (e) => {
  if (pass) return; const b = e.target && e.target.closest && e.target.closest('#atlas .ai'); if (!b || ATLAS.st !== 'map') return;
  const d = find(b.dataset.i); if (!d || d.fog || d.lock) return; // fog and locked islands keep saying why, the way they always have
  const w = G.WIPS.find((q) => q.id === d.id); if (w && w.wild && w.up && !w.up() && curScene() !== sceneOf(d.id)) { e.stopPropagation(); e.preventDefault(); G.sfx('bad'); G.toast(`${d.name} isn't here today`); return; }
  e.stopPropagation(); e.preventDefault(); G.sfx('ok'); closeUp(d);
}, true);
addEventListener('keydown', (e) => { if (box && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shut(); } });
addEventListener('resize', () => { if (box && cur) { const d = cur; closeUp(d); } });
// the header says what to do, and which wild islands have drifted off for today
function dress() { const ui = $('#atlas'); if (!ui) return; const b = $('.ah b', ui); if (b) b.textContent = mode === 'drift' ? 'Where to, skipper?' : 'Tap an island'; if ($('.mmnote', ui)) return;
  const away = G.WIPS.filter((w, i, a) => w.wild && w.up && !w.up() && a.findIndex((q) => q.id === w.id) === i && curScene() !== G.WSC[w.id]).map((w) => w.id === 'w_night' ? w.name + ' (evenings only)' : w.name);
  if (away.length) { const n = document.createElement('div'); n.className = 'mmnote'; n.textContent = 'Not here today: ' + away.join(', '); ui.appendChild(n); } }
const open0 = ATLAS.open; ATLAS.open = function () { open0.apply(this, arguments); if (ATLAS.st) dress(); else mode = 'magic'; };
setInterval(() => { if (ATLAS.st === 'map') dress(); if (!ATLAS.st) { if (box) shut(); if (!pend) mode = 'magic'; } else if (ATLAS.st !== 'map' && box) shut(); }, 250);

// ---------- Drift: still a person you can chat to, with "Show me the map" as one of his options instead of a long list of islands.
// Ray's story and the bridge still come first, because pirate.js and pirate6.js wrap him from the outside.
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const SMALL = [
  ["Engine's purring today. Mostly. There's a rattle I've decided not to hear.", "If it falls off, it wasn't important."],
  ['Saw a gull try to land on the balloon this morning.', 'It bounced. Twice. Then looked at me like it was my fault.'],
  ["People think flying's all freedom and wind in your hair.", "It's mostly checking the fuel and shouting at clouds."],
  ["Best view in the game, up there. You can see every island at once.", "Well. Every island that's turned up today."],
  ["I talk to the airship sometimes. She doesn't answer.", "Which, honestly, makes her a great listener."],
  ['Wind\'s coming from the west. Or the east. One of the sides.', "Doesn't matter much. I just point her at where you want and hope."]];
function drift() {
  const first = !S.flags.metDrift; S.flags.metDrift = 1; G.save(); const home = curScene() === G.ISL;
  const fly = () => { if (G.mode !== 'walk') G.close(); mode = 'drift'; ATLAS.open(); if (!ATLAS.st) mode = 'magic'; };
  const says = () => [{ t: 'Show me the map', go: fly }, ...(home ? [] : [{ t: 'Take me home', go: () => { G.close(); G.flyTo('home'); } }]),
    { t: "How's it going?", go: () => { const s = pick(SMALL); G.chat('drift', s, [{ t: 'Show me the map', go: fly }, { t: 'Ha. See you later', r: ['Mind how you go, skipper.'], then: [{ t: 'Bye!' }] }]); } },
    { t: 'Just chilling', r: [home ? "Good call. Island's not going anywhere, mate." : "No rush. I'll be right here with the engine running."], then: [{ t: 'Bye!' }] }];
  G.chat('drift', first ? ["Ahoy! Name's Drift. I fly the airship.", 'The other islands are still building sites. You can visit, just don\'t touch the wet cement.', 'And every day some wild island drifts past. No idea where they come from. Different one each day.', 'So. Where to, skipper?']
    : [pick(home ? ['Back again? Where to, skipper?', "Oi oi. Fancy a trip, or just saying hello?", 'Skipper! Engine\'s warm if you want it.'] : ['Seen enough? Where next?', 'Nice spot, this. Staying, or off somewhere?', "Want a lift, or are you just being friendly?"])], says());
  return true;
}
window.MAGICMAP = { drift, placesOf, spotBy, open: () => ATLAS.open(), get mode() { return mode; }, get box() { return box; } };
})();
