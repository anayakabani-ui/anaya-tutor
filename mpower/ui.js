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
  ['French voice', 'Pierre and the others read French out loud', () => !G.S.frMute, () => { G.S.frMute = !G.S.frMute; }],
  ['Full screen', 'Hides the browser around the game', () => !!document.fullscreenElement, full, () => document.fullscreenEnabled],
];
async function full() {
  try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); }
  catch (e) { G.toast("Full screen isn't allowed here"); }
}
function settings() {
  const rows = ROWS.filter((r) => !r[4] || r[4]());
  const o = G.over('<h2>Settings</h2>' + (SITE ? `<button class="set" id="seapp"><span>mPower app<small>${line()}</small></span>${isApp() ? '' : '<span class="btn sm">Install</span>'}</button>` : '') + rows.map((r, i) => `<button class="set" role="switch" data-i="${i}"><span>${r[0]}<small>${r[1]}</small></span><span class="tog"></span></button>`).join('')
    + '<button class="set" id="sesave"><span>Your save<small>Share it between your phone and laptop</small></span><span class="btn sm alt">Open</span></button>'
    + (B.classList.contains('touch') ? '' : '<h2 style="font-size:20px;margin-top:22px">Controls</h2><div class="keys">' + [['Click', 'walk there, or use it'], ['WASD', 'walk'], ['E', 'talk or use'], ['1 to 6', 'pick an answer'], ['Drag', 'look around'], ['Scroll', 'zoom'], ['T', 'topics'], ['B', 'collection book'], ['N', 'notepad'], ['M', 'music'], ['F', 'full screen'], ['Esc', 'close, or open this']].map(([a, b]) => `<span><b>${a}</b>${b}</span>`).join('') + '</div>')
    + '<p><button class="btn" id="x">Close</button></p>');
  const draw = () => o.querySelectorAll('[data-i]').forEach((b) => b.setAttribute('aria-checked', String(rows[+b.dataset.i][2]())));
  o.querySelectorAll('[data-i]').forEach((b) => { b.onclick = async () => { await rows[+b.dataset.i][3](); G.save(); draw(); }; });
  const ap = o.querySelector('#seapp'); if (ap) ap.onclick = () => { if (!isApp()) install(); };
  o.querySelector('#x').onclick = G.close; o.querySelector('#sesave').onclick = () => $('#syb').click(); draw();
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
  const go = () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(() => navigator.serviceWorker.ready).then((r) => { r.active.postMessage('fill'); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); }).catch(() => {});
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
