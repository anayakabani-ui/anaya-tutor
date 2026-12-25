// The dot you play as in the Year 7 app: the same name and colour as the one in the student's own tutor.
// Only runs on that page. On the main game there's no MPDOT, so Blue stays Blue. Author: Salman Kabani
// Kept on the device in mpower.sis.dot, and on the student's own page in their tutor's cloud as the field
// dot = {name, colour, at}. The newest "at" wins. Until there is one, it takes the tutor's own name and colour.
(() => {
if (!window.Y7LOCK) return;
const KEY = 'mpower.sis.dot', G = window.__G, HEX = /^#[0-9a-f]{6}$/i;
const COLS = [['Pink', '#ff6fae'], ['Coral', '#f0716a'], ['Orange', '#f2a03d'], ['Yellow', '#f4c430'], ['Green', '#4fb286'], ['Teal', '#35b5b5'], ['Blue', '#5e9fd0'], ['Lilac', '#a98be0'], ['Purple', '#8a4fb0']];
let me = { name: '', colour: '#5e9fd0', at: 0 };
try { me = { ...me, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) { /* fresh start */ }
const part = (i, h) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
const mix = (h, to, k) => '#' + [0, 1, 2].map((i) => Math.round(part(i, h) + (to - part(i, h)) * k).toString(16).padStart(2, '0')).join('');
const light = (h) => (part(0, h) * .3 + part(1, h) * .59 + part(2, h) * .11) / 255;
function paint() {
  const c = HEX.test(me.colour) ? me.colour : '#5e9fd0';
  window.MPDOT = { name: me.name, BODY: c, DARK: mix(c, 0, .15), HAND: mix(c, 255, .16), INK: light(c) < .24 ? '#ffffff' : '#1C1D22' };
}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(me)); } catch (e) { /* full */ } paint(); };
const clean = (d) => ({ name: String(d.name || '').slice(0, 24), colour: HEX.test(d.colour || '') ? d.colour : me.colour, at: +d.at || 0 });
let send = null;                                  // set while signed in
window.DOT = {
  get name() { return me.name; },
  // cloud.js calls this with the student's page each time it changes
  cloud(doc, put) {
    send = put; const d = doc && doc.dot, t = doc && doc.tutor; let next = null;
    if (d && +d.at > me.at) { next = clean(d); if (!next.name) next.name = clean(t || {}).name || me.name; }   // the laptop sends no name if that dot was never given one
    else if (me.at && (!d || +d.at < me.at)) put(me).catch(() => {});
    else if (!d && !me.at && t) next = { ...clean(t), at: 0 };
    if (!next || (next.name === me.name && next.colour === me.colour && next.at === me.at)) return;
    const same = next.name === me.name && next.colour === me.colour; me = next; keep(); if (same) return; if (box()) panel();
    else if (!localStorage.getItem('mpower.sis.dot.told')) { const iv = setInterval(() => { if (G.mode !== 'walk') return; clearInterval(iv); localStorage.setItem('mpower.sis.dot.told', 1); G.toast('Your dot matches your tutor now. Change it in Settings'); }, 800); }
  },
  out() { send = null; }, panel, COLS,
  set(o) { me = { ...me, ...o, at: Date.now() }; keep(); if (send) send(me).catch(() => {}); },
};
const box = () => document.querySelector('#dotp') && document.querySelector('#over').style.display !== 'none';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function panel() {
  const o = G.over(`<div id="dotp"><h2>Your dot</h2><div class="dotrow"><canvas width="220" height="220" aria-label="Your dot"></canvas><div>
    <label><b>Name</b><br><input class="frin" maxlength="24" placeholder="Name your dot" value="${esc(me.name)}"></label>
    <p style="margin:12px 0 4px"><b>Colour</b></p><div class="dotc">${COLS.map(([n, c]) => `<button class="sw" style="background:${c}" data-c="${c}" aria-label="${n}"></button>`).join('')}<label class="sw any" title="Any colour"><input type="color" aria-label="Any colour" value="${me.colour}"></label></div>
    </div></div><p><button class="btn" id="x">Done</button></p></div>`);
  const cv = o.querySelector('canvas'), g = cv.getContext('2d'), nm = o.querySelector('.frin');
  const show = () => { g.clearRect(0, 0, 220, 220); g.save(); g.translate(110, 116); g.scale(4, 4); G.drawBlue(g, 0, 0, false); g.restore(); let hit = 0; o.querySelectorAll('[data-c]').forEach((b) => { const on = b.dataset.c.toLowerCase() === me.colour.toLowerCase(); b.classList.toggle('on', on); hit |= on; }); o.querySelector('.any').classList.toggle('on', !hit); };
  o.querySelectorAll('[data-c]').forEach((b) => b.onclick = () => { DOT.set({ colour: b.dataset.c }); show(); });
  const any = o.querySelector('[type=color]'); any.oninput = () => { const c = me; me = { ...me, colour: any.value }; paint(); show(); me = c; }; any.onchange = () => { DOT.set({ colour: any.value }); show(); };
  const name = () => { const v = nm.value.trim(); if (v !== me.name) DOT.set({ name: v }); }; nm.onchange = name;
  o.querySelector('#x').onclick = () => { name(); G.close(); }; show();
}
const st = document.createElement('style'); st.textContent = '.dotrow{display:flex;gap:20px;flex-wrap:wrap;align-items:center}.dotrow canvas{width:150px;height:150px;background:var(--pl);border-radius:20px}.dotrow>div{flex:1;min-width:230px}.dotc .sw{border:0;padding:0;vertical-align:middle}.dotc .any{position:relative;overflow:hidden;background:conic-gradient(#ff5f6d,#ffc371,#7bd88f,#4fc3f7,#a78bfa,#ff5f6d)}.dotc .any.on{overflow:visible}.dotc .any input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}@media(max-height:520px){.dotrow canvas{width:110px;height:110px}}'; document.head.append(st);
paint();
})();
