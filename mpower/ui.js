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
  const o = G.over('<h2>Settings</h2>' + rows.map((r, i) => `<button class="set" role="switch" data-i="${i}"><span>${r[0]}<small>${r[1]}</small></span><span class="tog"></span></button>`).join('')
    + '<button class="set" id="sesave"><span>Your save<small>Share it between your phone and laptop</small></span><span class="btn sm alt">Open</span></button>'
    + (B.classList.contains('touch') ? '' : '<h2 style="font-size:20px;margin-top:22px">Controls</h2><div class="keys">' + [['Click', 'walk there, or use it'], ['WASD', 'walk'], ['E', 'talk or use'], ['1 to 6', 'pick an answer'], ['Drag', 'look around'], ['Scroll', 'zoom'], ['T', 'topics'], ['B', 'collection book'], ['N', 'notepad'], ['M', 'music'], ['F', 'full screen'], ['Esc', 'close, or open this']].map(([a, b]) => `<span><b>${a}</b>${b}</span>`).join('') + '</div>')
    + '<p><button class="btn" id="x">Close</button></p>');
  const draw = () => o.querySelectorAll('[data-i]').forEach((b) => b.setAttribute('aria-checked', String(rows[+b.dataset.i][2]())));
  o.querySelectorAll('[data-i]').forEach((b) => { b.onclick = async () => { await rows[+b.dataset.i][3](); G.save(); draw(); }; });
  o.querySelector('#x').onclick = G.close; o.querySelector('#sesave').onclick = () => $('#syb').click(); draw();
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
