/* mPower lab games (Salman Kabani, 26 Dec 2026). The three old labs on Scienceland are real games now, Year 10 only.
   This file is the part they share: the full screen, the loop, cards, sounds, the question afterwards and the building progress.
   A game adds itself with LGM.add(site id, { n, what, play(), next(), extra() }). Building progress stays in S.sci[site id], like before. */
(() => {
if (window.Y7) return;
const G = window.__G, games = {}, IMG = {};
const im = (n) => IMG[n] || (IMG[n] = Object.assign(new Image(), { src: `img/${n}.webp` }));
const $ = (s, r = document) => r.querySelector(s), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = (l) => l[Math.floor(Math.random() * l.length)];
const shuf = (l) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
const num = (v) => String(+(+v).toFixed(2));
document.head.appendChild(Object.assign(document.createElement('style'), { textContent: `
#lgm{position:fixed;inset:0;z-index:45;display:none;background:#241a3a;color:var(--ink);font-family:var(--font);touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden}
#lgm canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
#lgtop{position:absolute;left:0;right:0;top:0;padding:calc(8px + env(safe-area-inset-top)) 10px 0;display:flex;gap:7px;align-items:center;pointer-events:none}
#lgtop>*{background:#fff;border-radius:14px;min-height:40px;padding:0 13px;display:flex;align-items:center;gap:7px;font-weight:700;font-size:16px;box-shadow:var(--sh1);white-space:nowrap}
#lgtop button{pointer-events:auto;border:0;color:var(--p);font-family:inherit;cursor:pointer;margin-left:auto}
#lgbot{position:absolute;left:0;right:0;bottom:0;padding:0 10px calc(10px + env(safe-area-inset-bottom));display:flex;gap:8px;justify-content:center;flex-wrap:wrap;pointer-events:none}
#lgbot button{pointer-events:auto;border:0;border-radius:14px;background:#fff;color:var(--p);font:700 18px/1 var(--font);min-height:52px;min-width:56px;padding:0 12px;box-shadow:var(--sh1);cursor:pointer;touch-action:manipulation}
#lgbot button.on{background:var(--y);color:#3b1e4a}#lgbot button:disabled{opacity:.45}
#lgcard{position:absolute;inset:0;display:none;background:rgba(30,18,48,.55);overflow:auto;padding:14px;touch-action:pan-y}
#lgcard>div{background:#fff;border-radius:22px;max-width:620px;margin:auto;padding:20px 22px;box-shadow:var(--sh);font-size:17px;line-height:1.45}
#lgcard h2{margin:0 0 6px;color:var(--p);font-size:25px;line-height:1.2}#lgcard p{margin:8px 0}
#lgcard .who{display:flex;gap:12px;align-items:flex-start}#lgcard .who img{width:74px;height:74px;object-fit:cover;object-position:top;border-radius:16px;background:var(--pl);flex:none}
#lgcard .go{display:flex;gap:9px;flex-wrap:wrap;margin-top:14px}
#lgcard .go button,#lgcard .opt{border:0;border-radius:14px;font:700 17px/1.25 var(--font);min-height:48px;padding:10px 18px;cursor:pointer;background:var(--pl);color:var(--p)}
#lgcard .go .y{background:var(--y);color:#3b1e4a}
#lgcard .opt{display:block;width:100%;text-align:left;margin:8px 0;color:var(--ink)}#lgcard .opt small{display:block;font-weight:500;font-size:14.5px;color:var(--mut);margin-top:3px}
#lgcard .opt.ok{background:var(--ok)}#lgcard .opt.no{background:var(--bad)}
#lgcard .fact{background:#FFF6D1;border-radius:14px;padding:10px 14px;margin:10px 0}
@media (max-height:480px){#lgcard{padding:8px}#lgcard>div{padding:12px 16px;font-size:15px;line-height:1.35}#lgcard h2{font-size:20px}#lgcard .who img{width:52px;height:52px}#lgcard .opt{min-height:38px;margin:5px 0;padding:7px 12px;font-size:15px}#lgcard .go{margin-top:8px}#lgcard .go button{min-height:42px;padding:7px 14px}#lgbot button{min-height:42px;min-width:50px;font-size:16px}#lgtop>*{min-height:34px;font-size:14px;padding:0 10px}}
@media (max-width:480px){#lgcard .who{display:block}#lgcard .who img{float:left;margin:0 12px 6px 0}#lgcard .who>div{display:contents}#lgtop{gap:5px;padding-left:7px;padding-right:7px}#lgtop>*{padding:0 10px;font-size:14.5px}#lgbot{gap:6px}#lgbot button{min-width:0;flex:1 1 50px;padding:0 4px;font-size:17px}}` }));
const root = Object.assign(document.createElement('div'), { id: 'lgm', innerHTML: '<canvas></canvas><div id="lgtop"></div><div id="lgbot"></div><div id="lgcard"></div>' }); document.body.appendChild(root);
const cv = $('canvas', root), c = cv.getContext('2d'), top = $('#lgtop', root), bot = $('#lgbot', root), box = $('#lgcard', root);
let run = null, raf = 0, last = 0;
const lgm = window.LGM = { games, im, clamp, pick, shuf, num, top, bot, c, W: 0, H: 0, t: 0, add(id, g) { games[id] = g; }, has: (id) => !!games[id], get run() { return run; }, get up() { return root.style.display === 'block'; } };
// ===== the loop. It stops by itself when a card is open, when you look at another tab, and when school covers the game =====
const covered = () => document.hidden || box.style.display === 'block' || ['#sch', '#notes'].some((s) => { const q = $(s); return q && getComputedStyle(q).display !== 'none'; });
function size() { const d = Math.min(2, devicePixelRatio || 1), w = root.clientWidth, h = root.clientHeight; if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); } lgm.W = w; lgm.H = h; c.setTransform(d, 0, 0, d, 0, 0); }
function loop(now) { raf = requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; size(); if (!run) return; if (!covered()) { lgm.t += dt; run.step(dt); } if (run) run.draw(c); }
lgm.tick = (dt) => { if (run && box.style.display !== 'block') { lgm.t += dt; run.step(dt); } }; // for the tests
lgm.start = (r) => { run = r; if (root.style.display !== 'block') { G.over(''); root.style.display = 'block'; } lgm.hide(); if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } size(); };
lgm.quit = () => { if (run && run.stop) run.stop(); run = null; cancelAnimationFrame(raf); raf = 0; root.style.display = 'none'; box.style.display = 'none'; top.innerHTML = bot.innerHTML = ''; hum(0); G.close(); };
lgm.hide = () => { box.style.display = 'none'; box.innerHTML = ''; };
// a card over the game. acts = [[label, what to do, yellow?]]
lgm.card = (html, acts, who) => { hum(0); if (run && run.let) run.let(); const s = who && (who.s ? who : G.CH[who]); box.innerHTML = `<div>${s ? `<div class="who"><img src="img/${s.s}.webp" alt=""><div style="flex:1">${html}</div></div>` : html}<div class="go">${acts.map((a, i) => `<button data-i="${i}" class="${a[2] ? 'y' : ''}">${a[0]}</button>`).join('')}</div></div>`; box.style.display = 'block'; box.scrollTop = 0;
  const at = Date.now(); box.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => { if (Date.now() - at < 350) return; const f = acts[+b.dataset.i][1]; lgm.hide(); f && f(); })); return box; };
// pick one of a few. L = [[title, small print, what to do]]
lgm.choose = (html, L, who) => { lgm.card(html + L.map((o, i) => `<button class="opt" data-o="${i}">${o[0]}${o[1] ? `<small>${o[1]}</small>` : ''}</button>`).join(''), [], who); const at = Date.now(); box.querySelectorAll('[data-o]').forEach((b) => (b.onclick = () => { if (Date.now() - at < 350) return; lgm.hide(); L[+b.dataset.o][2](); })); };
// one question. q = { q, a, w: [[wrong answer, why it's wrong]], why, tip }. Wrong once? You see why, then have another go.
lgm.ask = (q, subject, done, title = 'One for the exam') => { const O = shuf([[q.a, ''], ...q.w]); let tries = 0; lgm.card(`<h2>${title}</h2><p>${q.q}</p><div id="lgo">${O.map((o, i) => `<button class="opt" data-o="${i}">${o[0]}</button>`).join('')}</div><div id="lgf"></div>`, []);
  box.querySelectorAll('[data-o]').forEach((b) => (b.onclick = () => { const o = O[+b.dataset.o], ok = o[0] === q.a; if (!tries && window.QB) QB.log(subject, ok, { q: q.q, opts: O.map((x) => x[0]), a: q.a, why: q.why }); tries++; b.classList.add(ok ? 'ok' : 'no'); b.disabled = true; G.sfx(ok ? 'ok' : 'bad');
    if (!ok) { $('#lgf', box).innerHTML = `<p class="fact">${o[1]} Have another go.</p>`; return; }
    box.querySelectorAll('[data-o]').forEach((x) => (x.disabled = true)); $('#lgf', box).innerHTML = `<p class="fact"><b>${q.why}</b>${q.tip ? `<br>${q.tip}` : ''}</p><div class="go"><button class="y">Next</button></div>`; const n = $('#lgf .y', box); n.onclick = () => { lgm.hide(); done(tries === 1); }; n.scrollIntoView({ block: 'nearest' }); })); };
// ===== building progress =====
lgm.lvl = (id) => (G.S.sci && G.S.sci[id]) || 0;
lgm.build = (id, n) => { const S = G.S; S.sci = S.sci || {}; const was = lgm.lvl(id); if (was >= 100) return 0; S.sci[id] = Math.min(100, was + Math.round(n)); G.save(); if (S.sci[id] >= 100) lgm.justBuilt = id; return S.sci[id] - was; };
lgm.gems = (n) => { const g = window.EARN ? EARN(n) : n; G.S.gems += g; G.save(); return g; };
lgm.leave = (id) => { lgm.quit(); if (window.ARC) ARC.did('lab'); if (lgm.justBuilt === id) { lgm.justBuilt = null; const b = G.ALLSITES().find((q) => q.id === id); if (window.siteBuilt) siteBuilt(b); } };
// ===== the front door =====
lgm.open = (id) => { const g = games[id], b = G.ALLSITES().find((q) => q.id === id), lv = lgm.lvl(id), full = lv >= 100;
  const o = G.over(`<h2>${b.name}</h2><p><b>${g.n}.</b> ${g.what}</p><div class="lstart"><button id="lgp" class="rec"><b>Play</b>${g.next()}${full ? '' : ` ${b.name} is ${lv}% built, and every go builds more of it.`}</button><button id="lgl"><b>Learn it first</b>${(LESSONS[id] || []).length} short cards on the science behind it.</button><button id="lgq"><b>Quick questions</b>The old round of questions, for revising.</button></div>${G.FAST ? G.FAST.html(100 - lv, b.name) : ''}<p><button class="btn alt sm" id="lgx">Leave</button></p>`); o.scrollTop = 0;
  $('#lgp', o).onclick = () => g.play(); $('#lgl', o).onclick = () => lessonShow(id, 0); $('#lgq', o).onclick = () => labStart(id); $('#lgx', o).onclick = G.close;
  if (G.FAST) G.FAST.wire(o, 100 - lv, id, () => { G.S.sci = G.S.sci || {}; G.S.sci[id] = 100; G.save(); G.close(); siteBuilt(b); }); };
// ===== drawing =====
lgm.pic = (n, x, y, h, o = {}) => { const i = im(n); if (!i.naturalWidth) return 0; const w = i.naturalWidth * h / i.naturalHeight; c.save(); c.translate(x, y); if (o.r) c.rotate(o.r); c.scale((o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1); if (o.a != null) c.globalAlpha = o.a; c.drawImage(i, -w / 2, o.mid ? -h / 2 : -h, w, h); c.restore(); return w; };
lgm.pill = (t, x, y, o = {}) => { const s = o.s || 16; c.font = `700 ${s}px Flex,"Segoe UI",Arial,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(t).width + s * 1.1; x = clamp(x, w / 2 + 4, lgm.W - w / 2 - 4); if (o.bg !== 0) { c.fillStyle = o.bg || '#fff'; c.beginPath(); c.roundRect(x - w / 2, y - s * .85, w, s * 1.7, s * .8); c.fill(); } c.fillStyle = o.f || '#2a2238'; c.fillText(t, x, y + s * .07); return w; };
lgm.bar = (x, y, w, h, k, col) => { c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.roundRect(x - w / 2, y, w, h, h / 2); c.fill(); if (k > 0) { c.fillStyle = col; c.beginPath(); c.roundRect(x - w / 2, y, Math.max(h, w * Math.min(1, k)), h, h / 2); c.fill(); } };
lgm.lines = (c, t, x, y, bad, fit) => { const s = lgm.W < 480 ? 15 : 18, max = Math.min(lgm.W - 40, fit || 620, 620); c.font = `700 ${s}px Flex,"Segoe UI",Arial,sans-serif`; const out = ['']; for (const w of t.split(' ')) { const k = out[out.length - 1] + (out[out.length - 1] ? ' ' : '') + w; if (c.measureText(k).width > max - 28) out.push(w); else out[out.length - 1] = k; } const w = Math.max(...out.map((l) => c.measureText(l).width)) + 30, h = out.length * s * 1.35 + 16; c.fillStyle = bad ? '#FDE6E2' : '#fff'; c.beginPath(); c.roundRect(x - w / 2, y - 12, w, h, 16); c.fill(); c.fillStyle = '#2a2238'; c.textAlign = 'center'; c.textBaseline = 'middle'; out.forEach((l, i) => c.fillText(l, x, y - 4 + s * .68 + i * s * 1.35)); };
// ===== sound: a buzz while something runs, and short blips. Quiet when the game's sound is off =====
let osc = null, gain = null;
const quiet = () => G.S.ui && G.S.ui.quiet, ctx = () => G.MUS.ctx || (G.MUS.ctx = new (window.AudioContext || window.webkitAudioContext)());
function hum(v, f = 90) { try { if (quiet()) v = 0; if (!v && !osc) return; const C = ctx(); if (!osc) { osc = C.createOscillator(); gain = C.createGain(); osc.type = 'sawtooth'; gain.gain.value = 0; osc.connect(gain); gain.connect(C.destination); osc.start(); } osc.frequency.setTargetAtTime(f, C.currentTime, .03); gain.gain.setTargetAtTime(v, C.currentTime, .03); } catch (_) {} }
lgm.hum = hum; lgm.blip = (f, len = .12, v = .06, to) => { if (quiet()) return; try { const C = ctx(), o = C.createOscillator(), g = C.createGain(), t = C.currentTime; o.type = 'triangle'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(C.destination); o.start(t); o.stop(t + len + .02); } catch (_) {} };
// ===== pointer and keys go to the running game =====
const at = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener('pointerdown', (e) => { if (!run) return; try { cv.setPointerCapture(e.pointerId); } catch (_) {} run.down && run.down(...at(e), e.pointerType); });
cv.addEventListener('pointermove', (e) => run && run.move && run.move(...at(e), e.pointerType));
['pointerup', 'pointercancel'].forEach((n) => cv.addEventListener(n, (e) => run && run.let && run.let(...at(e), e.pointerType)));
cv.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('blur', () => run && run.let && run.let());
for (const n of ['keydown', 'keyup']) addEventListener(n, (e) => { if (!lgm.up || e.ctrlKey || e.metaKey || e.altKey) return; const q = $('#sch'); if (q && getComputedStyle(q).display !== 'none') return; e.stopPropagation(); const k = e.key.toLowerCase();
  if (box.style.display === 'block') { if (n === 'keydown' && !e.repeat && /^[1-4]$/.test(k)) { const b = box.querySelectorAll('.opt')[k - 1]; if (b && !b.disabled) b.click(); } return; }
  if (/^arrow| $/.test(k)) e.preventDefault(); if (n === 'keydown' && k === 'escape') { const b = $('button', top); if (b) b.click(); return; } if (run && run.key && !e.repeat) run.key(k, n === 'keydown'); }, true);
})();
