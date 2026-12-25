/* mPower opening story (24 Dec 2026, Salman Kabani): the storm, Drift and Ray, then setting up and a first walk round.
   New players get it by themselves. Anyone else is asked once, and can watch it again from Settings or the noticeboard.
   S.flags.st = how far they got (1 seen the story, 2 picked a look, 3 walked, 4 helped a builder, 9 all done). It only goes up. */
(() => {
const G = window.__G, S = G.S, P = G.P, F = S.flags, B = document.body, $ = (s, r = document) => r.querySelector(s);
const touch = () => B.classList.contains('touch'), esc = (t) => String(t).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
const up = (n) => { F.st = Math.max(F.st || 0, n); G.save(); };
const PAGES = [
  ['st_a', 'Not that long ago, all these islands were joined up by bridges. You could walk from Mathland to Café Coco before your hot chocolate went cold.'],
  ['st_b', 'Then, about a year ago, the storm came. It went on all night. By morning the bridges were gone, and the islands had floated apart.'],
  ['st_c', "Captain Drift and his best friend Ray were out in it together. They've been like brothers for years. In the morning Drift was still here. Ray wasn't."],
  ['st_c', "Drift still looks out for him every single day. All he's got left is half a brass compass. Ray has the other half."],
  ['st_d', "But there's something odd about these islands. When somebody works a thing out, really works it out, a bit of them grows back."],
  ['st_d', "Drift can't do it on his own. So he turned the airship round and went to find somebody who could help. That's you."],
];
// once they've found Ray on the pirate island, Drift stops asking
const found = () => ((S.pir && S.pir.ry && S.pir.ry.st) || 0) >= 8;
let el = null, keyOff = null, rain = 0, tour = 0;
function shut() { if (!el) return; el.remove(); el = null; cancelAnimationFrame(rain); removeEventListener('keydown', keyOff, true); G.close(); }
function stage() {
  shut(); G.over(''); el = document.createElement('div'); el.id = 'story';
  el.innerHTML = '<div class="stp"><img alt=""><canvas></canvas><div class="who2"></div></div><button class="btn alt sm skip">Skip</button><div class="cap"><div class="in"></div></div>'; B.append(el);
  // no walking about underneath while this is open
  keyOff = (e) => { if (!el) return; if (/INPUT/.test((document.activeElement || {}).tagName) && document.activeElement.type !== 'range') { if (e.key === 'Enter') { const b = $('.go', el); if (b) b.click(); } e.stopImmediatePropagation(); return; } if (e.key === 'Tab') return; e.stopImmediatePropagation(); if ([' ', 'Enter', 'ArrowRight', 'e'].includes(e.key)) { if (document.activeElement && el.contains(document.activeElement) && document.activeElement.tagName === 'BUTTON' && !document.activeElement.classList.contains('go') && e.key !== 'ArrowRight') return; e.preventDefault(); if (!e.repeat) { const b = $('.go', el); if (b) b.click(); } } if (e.key === 'Escape') $('.skip', el).click(); };
  addEventListener('keydown', keyOff, true);
}
const SHARP = {}; // the vector drawing, painted once at this screen's sharpness
function sharp(n) { if (SHARP[n] || SHARP['_' + n]) return; SHARP['_' + n] = 1; const v = new Image(); v.onload = () => { try {
  const w = Math.min(2880, Math.ceil(Math.max(innerWidth, innerHeight * 16 / 9) * Math.min(devicePixelRatio || 1, 2.5) * 1.08)), c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * 9 / 16); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
  c.toBlob((b) => { if (!b) return; SHARP[n] = URL.createObjectURL(b); const i = el && $('.stp img', el); if (i && i.dataset.n === n) i.src = SHARP[n]; }, 'image/webp', .95); } catch (e) {} }; v.src = 'img/' + n + '.svg'; }
function pic(n) { const i = $('.stp img', el); if (i.dataset.n === n) return; i.dataset.n = n; i.classList.remove('mv'); void i.offsetWidth; i.src = SHARP[n] || 'img/' + n + '.webp'; sharp(n); i.classList.add('mv'); weather(n === 'st_b'); }
// rain and lightning, only on the storm picture
function weather(on) {
  cancelAnimationFrame(rain); const c = $('canvas', el), x = c.getContext('2d'); c.width = c.offsetWidth / 2; c.height = c.offsetHeight / 2; x.clearRect(0, 0, c.width, c.height); if (!on || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const D = Array.from({ length: 90 }, () => [Math.random() * 1.2, Math.random(), .6 + Math.random() * .8]); let t = 0, fl = 0;
  const step = () => { if (!el) return; t++; const W = c.width, H = c.height; x.clearRect(0, 0, W, H); if (t % 210 === 60 || t % 210 === 68) fl = t % 210 === 60 ? .3 : .2; if (fl > .01) { x.fillStyle = `rgba(255,255,255,${fl})`; x.fillRect(0, 0, W, H); fl *= .86; }
    x.strokeStyle = 'rgba(210,225,255,.45)'; x.lineWidth = 1.2; x.lineCap = 'round'; x.beginPath(); D.forEach((d) => { d[1] += .022 * d[2]; d[0] -= .005 * d[2]; if (d[1] > 1) { d[1] = -.05; d[0] = Math.random() * 1.2; } x.moveTo(d[0] * W, d[1] * H); x.lineTo(d[0] * W - 4 * d[2], d[1] * H + 16 * d[2]); }); x.stroke(); rain = requestAnimationFrame(step); };
  step();
}
function play(replay) {
  stage(); let i = 0; const was = F.st || 0; PAGES.forEach((p) => { new Image().src = 'img/' + p[0] + '.webp'; });
  const end = () => { up(1); look(replay && was >= 2 || replay && F.stOld); };
  $('.skip', el).onclick = end;
  const page = () => { const p = PAGES[i]; if (!p) return end(); pic(p[0]); const c = $('.cap .in', el); c.innerHTML = `<p>${p[1]}</p><div class="row"><span class="ldots">${PAGES.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</span>${i ? '<button class="btn alt sm bk">Back</button>' : ''}<button class="btn go">Next</button></div>`; $('.go', c).onclick = () => { i++; page(); }; const b = $('.bk', c); if (b) b.onclick = () => { i--; page(); }; };
  page();
}
// ===== on the deck: your name and how you look =====
function people() { const w = $('.who2', el); if (!w.firstChild) w.innerHTML = '<img src="img/drift.webp" alt="Cap\'n Drift"><canvas width="300" height="420" aria-label="You"></canvas>'; const c = $('canvas', w).getContext('2d'); c.clearRect(0, 0, 300, 420); const b = S.av.type === 'blue'; G.drawBlue2(c, 150, b ? 330 : 290, b ? 4.6 : 6.2, 0); }
function look(replay) {
  if (!el) stage(); el.classList.add('deck'); new ResizeObserver(() => { if (el) el.style.setProperty('--caph', $('.cap', el).offsetHeight + 20 + 'px'); }).observe($('.cap', el)); pic('st_d'); $('.skip', el).onclick = () => { up(2); land(replay); }; const c = $('.cap .in', el), a = S.av;
  const name = () => { people(); c.innerHTML = `<h3>Cap'n Drift</h3><p>${replay ? `Hello again! Still going by this name?` : 'There you are! Mind that rope. What do I call you?'}</p><input class="amt" maxlength="24" placeholder="Your name" value="${esc(a.name || '')}"><div class="row"><button class="btn alt sm no">Rather not say</button><button class="btn go">That's me</button></div>`; const n = $('input', c); if (!touch()) n.focus(); $('.go', c).onclick = () => { a.name = n.value.trim(); G.save(); dress(); }; $('.no', c).onclick = () => { a.name = ''; G.save(); dress(); }; };
  const sw = (L, k) => `<span class="sws" role="group">${L.map((x, i) => `<button class="sw2 ${a[k] === i ? 'on' : ''}" style="background:${x}" data-k="${k}" data-v="${i}" aria-label="${k} ${i + 1}"></button>`).join('')}</span>`;
  const dress = () => { people(); const L = G.LOOK; c.innerHTML = `<h3>Cap'n Drift</h3><p>${a.name ? `Good to have you, ${esc(a.name)}. ` : ''}Fog's thick today, I can't quite see you. What do you look like?</p><div class="seg">${[['blue', window.DOT ? esc(DOT.name || 'Your dot') : 'Blue'], ['girl', 'Me'], ['person', 'My own person']].map(([k, t]) => `<button class="btn sm ${a.type === k ? '' : 'alt'}" data-t="${k}">${t}</button>`).join('')}</div>${a.type === 'person' ? `<div class="opts"><b>Skin</b>${sw(L.SKIN, 'skin')}<b>Hair</b><span class="seg">${L.HAIRS.map((h) => `<button class="btn sm ${a.hair === h ? '' : 'alt'}" data-hair="${h}">${h}</button>`).join('')}</span><b>Colour</b>${sw(L.HAIRC, 'hairc')}<b>Top</b>${sw(L.TOPS, 'top')}<b>Bottoms</b>${sw(L.TOPS, 'bot')}</div>` : a.type === 'girl' ? `<div class="opts"><b>T-shirt</b>${sw(L.TOPS, 'gt')}</div>` : window.DOT ? `<div class="opts"><b>Colour</b><span class="sws">${DOT.COLS.map(([n, x]) => `<button class="sw2 ${window.MPDOT.BODY.toLowerCase() === x ? 'on' : ''}" style="background:${x}" data-dc="${x}" aria-label="${n}"></button>`).join('')}</span></div>` : ''}<div class="row"><small>You can change this any time in the mirror at home.</small><button class="btn go">Looks right</button></div>`;
    c.querySelectorAll('[data-dc]').forEach((b) => b.onclick = () => { DOT.set({ colour: b.dataset.dc }); dress(); });
    c.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => { a.type = b.dataset.t; G.save(); dress(); }); c.querySelectorAll('[data-k]').forEach((b) => b.onclick = () => { a[b.dataset.k] = +b.dataset.v; G.save(); dress(); }); c.querySelectorAll('[data-hair]').forEach((b) => b.onclick = () => { a.hair = b.dataset.hair; G.save(); dress(); }); $('.go', c).onclick = job; };
  const job = () => { c.innerHTML = `<h3>Cap'n Drift</h3><p>${replay ? found() ? "And then you turned up, and look at us now. All three of us. I still can't believe you got him back. Right, off you go." : "And that's how we got here. Right, back to it. And if you ever hear anything about Ray, you come and find me first, yeah?" : "Ah, there we go. So here's the job. Answer questions, get gems and materials, and we put these islands back together. And if you hear anything about Ray, you tell me first. All right?"}</p><div class="row"><button class="btn go">${replay ? 'Back to the island' : 'All right. Take us down'}</button></div>`; $('.go', c).onclick = () => { up(2); land(replay); }; };
  if (replay) return job(); name();
}
// ===== a first walk round =====
const site = () => G.ISL.npcs.find((n) => n.build && !S.plots[n.build + 'Done']);
const AT = () => { if (tour === 2) return { x: 1760, y: 778, t: touch() ? 'Tap where you want to go. Walk to the yellow ring' : 'Walk to the yellow ring with the arrow keys, or click where you want to go' }; const n = site(); if (tour === 3 && n) return { x: n.x, y: n.y, t: `Now find ${G.CH[n.id].n}, over by the orange site. ${touch() ? 'Tap them to talk' : 'Press E to talk'}`, w: n.id }; return null; };
function land(replay) { shut(); if (replay || F.st >= 9) return; G.go(G.ISL, 2070, 790); G.cam.z = touch() ? .8 : 1; tour = 2; pill(); setTimeout(() => G.pop(G.ISL.npcs.find((n) => n.id === 'drift'), 'Here we are. Home sweet home.', 4), 500); }
let bar = null;
function pill() { const a = AT(); if (!a) { if (bar) bar.remove(); bar = null; return; } if (!bar) { bar = document.createElement('div'); bar.id = 'sttour'; B.append(bar); } bar.innerHTML = `<span>${a.t}</span><button aria-label="Skip the tour">Skip</button>`; $('button', bar).onclick = () => { tour = 0; pill(); finish(); }; }
setInterval(() => {
  if (!tour) return; if (bar) bar.style.display = G.mode === 'walk' && G.scene === G.ISL ? '' : 'none';
  const a = AT(); if (!a) { tour = 0; pill(); return finish(); }
  if (tour === 2 && G.mode === 'walk' && G.scene === G.ISL && Math.hypot(P.x - a.x, P.y - a.y) < 60) { up(3); G.sfx('build'); tour = 3; pill(); }
}, 150);
EXT.e.push((E, c, t) => { const a = tour && G.scene === G.ISL && AT(); if (!a) return; const s = 1 + Math.sin(t / 12) * .08;
  E.push({ y: 0, d: () => { c.save(); c.strokeStyle = '#FFCB05'; c.lineWidth = 8; c.beginPath(); c.ellipse(a.x, a.y, 52 * s, 22 * s, 0, 0, 7); c.stroke(); c.fillStyle = 'rgba(255,203,5,.25)'; c.fill(); c.restore(); } });
  // an arrow by the player when the ring is a long way off
  if (Math.hypot(P.x - a.x, P.y - a.y) > 190) E.push({ y: 1e6, d: () => { const g = Math.atan2(a.y - P.y, a.x - P.x), r = 86 + Math.sin(t / 8) * 5; c.save(); c.translate(P.x + Math.cos(g) * r, P.y - 40 + Math.sin(g) * r); c.rotate(g); c.fillStyle = '#FFCB05'; c.strokeStyle = '#FFCB05'; c.lineJoin = 'round'; c.lineWidth = 6; c.beginPath(); c.moveTo(16, 0); c.lineTo(-10, -14); c.lineTo(-10, 14); c.closePath(); c.fill(); c.stroke(); c.restore(); } }); });
['bo', 'ken', 'rosa'].forEach((id) => { const old = G.TALK[id]; G.TALK[id] = (n) => { const w = site(); if (tour !== 3 || !w || w.id !== id) return old(n); const pl = G.PLOTS.find((q) => q.id === w.build);
  G.chat(id, [`[happy]You're the one Drift went to fetch! Brilliant.`, `[sad]This is meant to be the ${pl.label}. We've been stuck since the storm. Nothing stays up.`, "[calm]Get one question right and you'll see what I mean. Ready?"], [{ t: 'Ready', go: () => { G.close(); quiz(w, pl); } }, { t: 'Not yet' }]); }; });
function quiz(w, pl) {
  const subs = QB.SUBS.filter((s) => /math|science|geog|english/i.test(s)), q = QB.get(QB.pick(subs.length ? subs : QB.SUBS), 1);
  const done2 = (sc) => { G.close(); up(4); tour = 0; pill(); S.plots[pl.id] = Math.min(pl.cost - 10, (S.plots[pl.id] || 0) + 10); G.save(); G.sfx('build'); G.confetti(pl.x + pl.w / 2, pl.y);
    G.chat(w.id, sc ? ['[happy]There! Did you see that? It grew. Every right answer does that, somewhere.'] : ["[calm]Not this time, and that's fine. You read why, so you'll get it next time it comes up. Look, it still grew a bit."], [{ t: 'What do I do now?', go: () => { G.close(); finish(); } }]); };
  if (!q.length) return done2(1);
  QB.run('One question', q, done2);
}
function finish() {
  const first = !F.stGems; up(9); if (first) { F.stGems = 1; S.gems += 30; G.save(); G.sfx('gem'); }
  const o = G.over(`<h2>You're all set${S.av.name ? ', ' + esc(S.av.name) : ''}</h2>${first ? '<p>Here\'s <b>30 gems</b> to get you going.</p>' : ''}<p>Three good places to start:</p><div class="stgo"><button data-g="t"><b>Topic board</b><small>Everything you can learn, by subject.${touch() ? '' : ' Press T any time.'}</small></button><button data-g="e"><b>The egg by the café</b><small>It hatches when you get questions right.</small></button><button data-g="d"><b>Cap'n Drift</b><small>He'll fly you to the other islands. He's by the airship.</small></button></div><p><button class="btn" id="x">I'll look round first</button></p>`);
  $('#x', o).onclick = G.close; o.querySelectorAll('[data-g]').forEach((b) => b.onclick = () => { G.close(); const g = b.dataset.g; if (g === 't') G.openTopics(); else if (g === 'e') PETS.visit(); else { G.go(G.ISL, 2060, 800); G.talk(G.ISL.npcs.find((n) => n.id === 'drift')); } });
}
function invite() { F.stAsk = 1; F.stOld = 1; G.save(); G.chat('drift', ['Skipper! Got a minute? I never told you how all this started.'], [{ t: 'Go on then', go: () => { G.close(); play(true); } }, { t: 'Maybe later', r: ["No bother. It's in Settings whenever you fancy it."], then: [{ t: 'Bye!' }] }]); }
window.STORY = { play, look, finish, land, get tour() { return tour; }, get open() { return !!el; } };
// start it when the game has finished loading
const jump = location.hash.length > 1; let n = 0; const wait = setInterval(() => {
  if (++n > 400) return clearInterval(wait); if ($('#load').style.display !== 'none' || G.mode !== 'walk' || window.MPASK || ['#sch', '#ho'].some((s) => { const q = $(s); return q && getComputedStyle(q).display !== 'none'; })) return;
  if (F.stNew && !(F.st >= 9)) { clearInterval(wait); if (!F.st) return play(); if (F.st < 2) return look(); tour = F.st < 3 ? 2 : 3; if (F.st >= 4) { tour = 0; return finish(); } if (G.scene !== G.ISL) G.go(G.ISL, 2070, 790); return pill(); }
  if (!F.stNew && !F.st && !F.stAsk) { if (jump || n < 12) return; clearInterval(wait); return invite(); }
  clearInterval(wait);
}, 250);
})();
