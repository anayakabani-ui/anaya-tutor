// mPower's menu, top bar, panels and laptop controls (23 Dec 2026)
{
const G = window.__G, $ = (s) => document.querySelector(s), B = document.body, over = $('#over');
const dim = document.createElement('div'); dim.id = 'dim'; B.insertBefore(dim, over);
const X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';

// every panel gets a cross in the corner that does what its own Close or Leave does
const word = (b) => b.textContent.trim();
const quit = () => [...over.querySelectorAll('button')].find((b) => /^(Close|Leave|Done|Not now|Cancel|Back)$/.test(word(b)));
const mild = () => { const q = quit(); return q && /^(Close|Done|Not now)$/.test(word(q)); };
function dress() {
  if (over.style.display !== 'block') return;
  const q = quit(), has = over.querySelector('.px');
  if (!q) { if (has) has.remove(); return; }
  if (/^(Close|Leave)$/.test(word(q))) { q.classList.add('gone'); const p = q.parentElement; if (p !== over && p.children.length === 1 && word(p) === word(q)) p.classList.add('gone'); }
  if (has) return;
  const x = document.createElement('button');
  x.className = 'px'; x.setAttribute('aria-label', word(q)); x.innerHTML = X;
  x.onclick = () => { const b = quit(); if (b) b.click(); };
  over.prepend(x);
}
new MutationObserver(dress).observe(over, { childList: true, subtree: true });
new MutationObserver(() => {
  const on = over.style.display === 'block';
  if (on && !B.classList.contains('pan')) over.scrollTop = 0;
  B.classList.toggle('pan', on); dress();
}).observe(over, { attributes: true, attributeFilter: ['style'] });
dim.onclick = () => { if (mild()) quit().click(); };

// ===== settings =====
const ui = () => (G.S.ui = G.S.ui || {});
const ROWS = [
  ['Music', 'Quiet background tune', () => G.MUS.on, () => G.musToggle()],
  ['Game sounds', 'Right, wrong and building sounds', () => !ui().quiet, () => { ui().quiet = !ui().quiet; G.sfx('ok'); }],
  [window.Y7 ? 'Voices' : 'French voice', window.Y7 ? 'Spanish, Arabic and French get read out loud' : 'Pierre and the others read French out loud', () => !G.S.frMute, () => { G.S.frMute = !G.S.frMute; }],
  ['Original eyes', 'The old eyes with white and shine. The game restarts', () => !!window.EYES0, () => { try { localStorage.setItem('mpower.eyes0', window.EYES0 ? '0' : '1'); } catch (e) {} G.save(); location.reload(); }],
  ['Full screen', 'Hides the browser around the game', () => !!document.fullscreenElement, full, () => document.fullscreenEnabled],
];
async function full() {
  try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); }
  catch (e) { G.toast("Full screen isn't allowed here"); }
}
function settings() {
  const rows = ROWS.filter((r) => !r[4] || r[4]());
  const o = G.over('<h2>Settings</h2>' + (SITE ? `<button class="set" id="seapp"><span>mPower app<small>${line()}</small></span>${isApp() ? '' : '<span class="btn sm">Install</span>'}</button>` : '') + `<button class="set" id="sever"><span>Version<small>${verLine()}</small></span><b class="pin">PIN ${window.MPIN || '?'}</b></button>` + rows.map((r, i) => `<button class="set" role="switch" data-i="${i}"><span>${r[0]}<small>${r[1]}</small></span><span class="tog"></span></button>`).join('')
    + (window.DOT ? '<button class="set" id="sedot"><span>Your dot<small>Its name and colour</small></span><span class="btn sm alt">Change</span></button>' : '')
    + (window.DAILY ? '<button class="set" id="sedaily"><span>Daily 5s<small>Your subjects each day, and when school ends</small></span><span class="btn sm alt">Set up</span></button>' : '')
    + '<button class="set" id="sestory"><span>Opening story<small>The storm, Drift and Ray</small></span><span class="btn sm alt">Watch</span></button>'
    + (window.Y7LOCK || !window.setCourse ? '' : `<div class="set" id="secourse"><span>Course<small>${window.COURSE === 7 ? 'Year 7' : 'Year 10'} is on. Each one keeps its own save</small></span><span class="cseg"><button class="btn sm ${window.COURSE === 7 ? 'alt' : ''}" data-c="10">Year 10</button><button class="btn sm ${window.COURSE === 7 ? '' : 'alt'}" data-c="7">Year 7</button></span></div>`)
    + ('<button class="set" id="sesave"><span>Your save<small>Share it between your phone and laptop</small></span><span class="btn sm alt">Open</span></button>')
    + (window.TOG ? '<button class="set" id="setog"><span>Play together<small>Join each other\'s game with a code</small></span><span class="btn sm alt">Open</span></button>' : '')
    + (B.classList.contains('touch') ? '' : '<h2 style="font-size:20px;margin-top:22px">Controls</h2><div class="keys">' + [['Click', 'walk there, or use it'], ['WASD', 'walk'], ['E', 'talk or use'], ['1 to 6', 'pick an answer'], ['Drag', 'look around'], ['Scroll', 'zoom'], ['T', 'topics'], ['B', 'collection book'], ['N', 'notepad'], ['M', 'music'], ['F', 'full screen'], ['Esc', 'close, or open this']].map(([a, b]) => `<span><b>${a}</b>${b}</span>`).join('') + '</div>')
    + '<p><button class="btn" id="x">Close</button></p>');
  const draw = () => o.querySelectorAll('[data-i]').forEach((b) => b.setAttribute('aria-checked', String(rows[+b.dataset.i][2]())));
  o.querySelectorAll('[data-i]').forEach((b) => { b.onclick = async () => { await rows[+b.dataset.i][3](); G.save(); draw(); }; });
  const ap = o.querySelector('#seapp'); if (ap) ap.onclick = () => { if (!isApp()) install(); };
  o.querySelector('#sever').onclick = () => { if (ver === 'old') location.reload(); else check(); }; check();
  if (window.DOT) o.querySelector('#sedot').onclick = () => DOT.panel();
  o.querySelector('#sestory').onclick = () => STORY.play(true); if (o.querySelector('#sedaily')) o.querySelector('#sedaily').onclick = () => DAILY.setup();
  o.querySelector('#x').onclick = G.close; if (o.querySelector('#sesave')) o.querySelector('#sesave').onclick = () => $('#syb').click(); o.querySelectorAll('[data-c]').forEach((b) => { b.onclick = () => { if (+b.dataset.c === window.COURSE) return; G.save(); setCourse(+b.dataset.c); }; }); draw();
}
// ===== the app: install it, play with no internet (your own site only) =====
const SITE = /github\.io$|^localhost$/.test(location.hostname) && 'serviceWorker' in navigator;
let ask = null, left = null;
if (/[?&]app=1/.test(location.search)) { try { sessionStorage.setItem('mpApp', '1'); } catch (e) { /* fine */ } }
const isApp = () => { try { return sessionStorage.getItem('mpApp') === '1' && !matchMedia('(display-mode: browser)').matches; } catch (e) { return false; } };
const inside = () => !isApp() && matchMedia('(display-mode: standalone)').matches;   // opened from inside the tutor's app
const line = () => {
  if (left !== 0) return navigator.onLine === false ? 'Not all saved yet. Open it once with internet' : 'Saving the game to this device...';
  return isApp() ? 'Installed. Works with no internet' : 'Works with no internet. Put it with your apps';
};
if (SITE) {
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e; });
  addEventListener('appinstalled', () => { ask = null; G.toast('mPower is with your apps now'); });
  navigator.serviceWorker.addEventListener('message', (e) => { if (e.data && e.data.mpower === 'files') { left = e.data.left; const s = $('#seapp small'); if (s) s.textContent = line(); } });
  const go = () => navigator.serviceWorker.register((window.MPHER || '') + 'sw.js', { updateViaCache: 'none' }).then(() => navigator.serviceWorker.ready).then((r) => { r.active.postMessage('fill'); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); }).catch(() => {});
  if (document.readyState === 'complete') go(); else addEventListener('load', go);
}
async function install() {
  if (ask) { const a = ask; ask = null; a.prompt(); await a.userChoice.catch(() => {}); return; }
  const phone = B.classList.contains('touch'), url = location.origin + location.pathname;
  const o = G.over(`<h2>Put mPower with your apps</h2>${inside() ? '<p>You\'re inside the Tutor app right now, and it can\'t install another app. Copy this link and open it in Chrome first.</p>' : ''}<p>${phone
    ? 'In Chrome, tap the <b>three dots</b> at the top right, then <b>Add to home screen</b>, then <b>Install</b>.'
    : 'In Chrome, click the <b>three dots</b> at the top right, then <b>Cast, save and share</b>, then <b>Install page as app</b>. In Edge it\'s <b>Apps</b>, then <b>Install this site as an app</b>.'}</p><p><button class="btn" id="cp">Copy the link</button> <button class="btn alt" id="x">Close</button></p>`);
  o.querySelector('#x').onclick = G.close;
  o.querySelector('#cp').onclick = async () => { try { await navigator.clipboard.writeText(url); G.toast('Copied'); } catch (e) { G.toast(url); } };
}
// ===== am I on the latest version? =====
// Asks the site for the newest PIN, then checks that the files this page really ran are the ones that go with it.
let ver = '', busyV = false, next = 0;
const verLine = () => ({ latest: "You're on the latest version", old: `PIN ${next} is on its way in. Tap to swap now`, part: 'An update is still arriving. Try again in a few minutes', off: "Can't check with no internet" }[ver] || 'Checking...');
const setVer = (v) => { ver = v; const s = $('#sever small'); if (s) s.textContent = verLine(); };
const print = async (r) => [...new Uint8Array(await crypto.subtle.digest('SHA-1', await r.arrayBuffer()))].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 10);
const keptRan = () => new Promise((ok) => {
  const c = navigator.serviceWorker.controller; if (!c) return ok({});
  const hear = (e) => { if (e.data && e.data.mpower === 'ran') { navigator.serviceWorker.removeEventListener('message', hear); ok(e.data.kept); } };
  navigator.serviceWorker.addEventListener('message', hear); c.postMessage('ran'); setTimeout(() => ok(null), 3000);
});
let ranOld = null;
async function check() {
  if (busyV) { again = true; return; } busyV = true; if (ver !== 'latest' && ver !== 'old') setVer('');
  try {
    if (!SITE || !window.MPIN) throw 0;
    const v = await (await fetch('version.json?t=' + Date.now(), { cache: 'no-store' })).json();
    if (v.pin > window.MPIN) { next = v.pin; setVer('old'); getReady(v); return; }
    if (v.pin < window.MPIN) { setVer('part'); return; }
    if (!ranOld) ranOld = await keptRan();
    if (!ranOld) { setVer('part'); return; }
    const box = await caches.open(window.MPHER ? 'mpower7-app-1' : 'mpower-app-1');
    for (const [f, h] of Object.entries(v.code)) {
      const got = ranOld[f] || await print(await box.match(new URL(f, document.baseURI).href.replace(/\?.*/, '')) || await fetch(f));
      if (got !== h) { setVer('part'); getReady(v, 1); return; }
    }
    setVer('latest'); note(`Cool, you're on the latest version! <b>PIN ${window.MPIN}</b>`, 'pin' + window.MPIN);
  } catch (e) { setVer('off'); } finally { busyV = false; if (again) { again = false; setTimeout(check, 300); } }
}
// a one-time note: waits until you're walking about, and never says the same thing twice
function note(text, id, tap) {
  const seen = () => { try { return localStorage.getItem('mpower.note') === id; } catch (e) { return false; } };
  if (seen()) return;
  const t = setInterval(() => {
    if (seen()) return clearInterval(t);
    if (G.mode !== 'walk' || document.hidden || ['#sch', '#ho'].some((s) => { const q = $(s); return q && getComputedStyle(q).display !== 'none'; }) || getComputedStyle($('#load')).display !== 'none') return;
    clearInterval(t); try { localStorage.setItem('mpower.note', id); } catch (e) { /* fine */ }
    const n = document.createElement('div'); n.id = 'vnote'; n.innerHTML = `<span>${text}</span><button>${tap ? 'Get it' : 'Nice'}</button>`; B.append(n);
    const off = () => n.remove(); n.querySelector('button').onclick = () => { off(); if (tap) tap(); }; setTimeout(off, 15000);
  }, 700);
}
// ===== updates arrive by themselves =====
// A newer PIN is fetched and checked quietly, then the game swaps over when you're not in the middle of anything.
const KEEP = { get: (k) => { try { return sessionStorage.getItem('mpower.' + k); } catch (e) { return null; } }, set: (k, v) => { try { sessionStorage.setItem('mpower.' + k, v); } catch (e) { /* fine */ } }, del: (k) => { try { sessionStorage.removeItem('mpower.' + k); } catch (e) { /* fine */ } } };
let upd = null, again = false, used = Date.now(), born = Date.now();
['pointerdown', 'keydown', 'pointermove', 'wheel'].forEach((n) => addEventListener(n, () => { used = Date.now(); }, { passive: true, capture: true }));
const free = () => { const a = document.activeElement; return G.mode === 'walk' && !G.K && !G.WALK && !(window.STORY && (STORY.open || STORY.tour)) && !B.classList.contains('notes') && !(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) && getComputedStyle($('#load')).display === 'none' && !['#sch', '#ho'].some((s) => { const q = $(s); return q && getComputedStyle(q).display !== 'none'; }); };
async function getReady(v, same) {   // same = this PIN is open, but an old copy of one of its files is what ran
  const key = same ? 'fix' : 'got'; if (upd) return; if (KEEP.get(key) === String(v.pin)) return same ? 0 : note(`There's a newer version, <b>PIN ${v.pin}</b>`, 'old' + v.pin, () => location.reload());   // tried once already, so don't go round in circles
  upd = { pin: v.pin }; if (navigator.serviceWorker.controller) navigator.serviceWorker.getRegistration().then((r) => r && r.update()).catch(() => {});
  try {   // the site gets a new version one file at a time, so wait until all of it has landed
    for (const [f, h] of Object.entries(v.code)) { const r = await fetch(f + '?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok || await print(r) !== h) throw 0; }
  } catch (e) { upd = null; setTimeout(check, 75000); return; }
  const t = setInterval(() => { if (!free() || !(document.hidden || (Date.now() - born < 15000 && Date.now() - used > 1500) || Date.now() - used > 20000)) return; clearInterval(t); swap(v.pin, key); }, 700);
}
function swap(pin, key) { G.save(); const s = G.scene, w = Object.keys(G.WSC).find((k) => G.WSC[k] === s), r = Object.keys(G.ROOMS).find((k) => G.ROOMS[k] === s); KEEP.set(key, pin); KEEP.set('back', JSON.stringify([s === G.ISL ? 'i' : w ? 'w' : r ? 'r' : '', w || r || '', G.P.x, G.P.y, Date.now()])); location.reload(); }
// after swapping, put you back where you stood
(() => { const b = KEEP.get('back'); if (!b) return; KEEP.del('back'); try { const [k, id, x, y, at] = JSON.parse(b), s = k === 'i' ? G.ISL : k === 'w' ? G.WSC[id] : null; if (Date.now() - at > 60000 || !s) return; const t = setInterval(() => { if (getComputedStyle($('#load')).display !== 'none') return; clearInterval(t); if (G.mode === 'walk') G.go(s, x, y); }, 60); } catch (e) { /* start at home */ } })();
if (SITE) {
  setTimeout(check, 1200); setInterval(() => { if (!document.hidden) check(); }, 600000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { born = Date.now(); check(); } });
  // Chrome and Edge let an installed app look for a new version now and then while it's closed
  navigator.serviceWorker.ready.then(async (r) => { if (!r.periodicSync) return; const p = await navigator.permissions.query({ name: 'periodic-background-sync' }); if (p.state === 'granted') await r.periodicSync.register('mpower-new', { minInterval: 6 * 3600e3 }); }).catch(() => {});
}
if (SITE) { addEventListener('online', () => setTimeout(check, 1500)); }
// a small on/off switch for use inside a panel
window.UISW = (id, text, on) => `<button class="set in" id="${id}" role="switch" aria-checked="${on}"><span>${text}</span><span class="tog"></span></button>`;

// ===== top bar =====
const open = (f) => () => { if (G.mode === 'walk') f(); };
$('#tpb').onclick = open(G.openTopics); $('#bkb').onclick = open(G.openBook); $('#seb').onclick = open(settings);
$('#ntb').onclick = () => G.toggleNotes();
document.querySelectorAll('#bar button,#zoom button').forEach((b) => b.addEventListener('click', () => b.blur()));
let was = '';
function top() {
  const m = G.bankMin(), now = [G.S.gems, m, G.cam.free, G.scene.id, B.classList.contains('notes')].join();
  if (now === was) return;
  const gem = $('#hgem b'); if (was && gem.textContent !== String(G.S.gems)) { const h = $('#hgem'); h.classList.remove('up'); void h.offsetWidth; h.classList.add('up'); }
  was = now; gem.textContent = G.S.gems; $('#hgem').title = G.S.gems + ' gems';
  $('#hmin').hidden = m == null; $('#hmin').style.display = m == null ? 'none' : ''; if (m != null) $('#hmin b').textContent = m + ' min';
  const pl = $('#hplace'); pl.textContent = G.scene.title || ''; pl.style.display = G.scene.title ? '' : 'none';
  B.classList.toggle('free', !!G.cam.free); $('#ntb').setAttribute('aria-pressed', B.classList.contains('notes'));
}
setInterval(top, 120); top();

// ===== keys =====
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  const a = document.activeElement, typing = a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.type !== 'range', k = e.key.toLowerCase();
  const busy = ['#sch', '#ho'].some((s) => { const q = $(s); return q && getComputedStyle(q).display !== 'none'; });
  if (busy) return;
  if (k === 'escape') {
    if (typing) return;
    if (B.classList.contains('notes')) G.toggleNotes();
    else if (G.mode === 'over') { const q = quit(); if (q) q.click(); }
    else if (G.mode === 'dlg') { if (!$('#dlg .timer')) G.close(); }
    else if (G.mode === 'walk') settings();
    return;
  }
  if (typing) return;
  if (k === 'f' && G.mode === 'walk') full();
  if (G.mode !== 'over') return;
  if (k === 'n') G.toggleNotes();
  if (/^[1-9]$/.test(k)) { const b = [...over.querySelectorAll('.ch:not(:disabled)')].find((x) => { const n = x.querySelector('b'); return n && word(n) === k; }); if (b) { e.preventDefault(); b.click(); } }
});
// a hint for the first few visits, then it leaves you alone
if ((ui().hint || 0) < 3) {
  ui().hint = (ui().hint || 0) + 1;
  const h = document.createElement('div'); h.id = 'hint'; h.innerHTML = '<b>Click</b> to walk &nbsp; <b>E</b> talk or use &nbsp; <b>Esc</b> menu'; B.append(h);
  setTimeout(() => { h.style.opacity = 0; setTimeout(() => h.remove(), 600); }, 9000);
}
}

/* accidental double taps (TAPGUARD). A menu opens right where the finger already is, so a quick second tap used to pick a choice, like "Wind them up".
   Taps are ignored for the first half second after a menu, shop or lesson opens, and choices for a moment after the words change. */
(() => {
const IDS = ['dlg', 'over', 'ho', 'pir'], T = {}, seen = (e) => e.offsetWidth > 0 || e.offsetHeight > 0; let last = -1e4;
const watch = (e) => { if (!e || T[e.id]) return; const s = T[e.id] = { vis: seen(e), open: -1e4, words: -1e4 };
  new MutationObserver((L) => { const v = seen(e), n = performance.now(); if (v && !s.vis) s.open = n; s.vis = v; if (e.id === 'dlg' && L.some((m) => m.type === 'childList' && m.target.classList.contains('chs') && m.removedNodes.length)) s.words = n; }).observe(e, { attributes: true, attributeFilter: ['style', 'class'], childList: true, subtree: e.id === 'dlg' }); };
const all = () => IDS.forEach((i) => watch(document.getElementById(i))); all(); new MutationObserver(all).observe(document.body, { childList: true });
['pointerdown', 'keydown'].forEach((k) => addEventListener(k, () => { last = performance.now(); }, true));
addEventListener('click', (e) => { const box = e.target.closest && e.target.closest('#dlg,#over,#ho,#pir'), s = box && T[box.id], n = performance.now(); if (!s || !(e.isTrusted || n - last < 50)) return;
  if (n - s.open < 500 || (e.target.closest('.ch') && n - s.words < 350)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
})();
