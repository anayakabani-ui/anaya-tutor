// The hand trick for exact sin, cos and tan (29 Dec 2026, Salman Kabani). Sits in the "Exact trig values" card.
// Left hand, back of the hand facing you, fingers to the right, thumb pointing DOWN.
// Little finger = 0°, ring = 30°, middle = 45°, first finger = 60°, thumb = 90°. Fold your angle:
// fingers above it give sin, fingers below give cos (root the count, then over 2). tan = sin over cos, and the 2s cancel.
// CLIPS: put an mp4 in clips/ and write its name here, e.g. sin: 'clips/hand-sin.mp4'. It then shows under that hand.
// Clips need the internet: sw.js leaves mp4s alone, because it can't keep the part-by-part answers videos use.
(() => {
if (window.Y7) return;
const CLIPS = { sin: '', cos: '', tan: '' };
const DEG = [0, 30, 45, 60, 90], NAME = ['little finger', 'ring finger', 'middle finger', 'first finger', 'thumb'];
const FING = [[128, 78, 218, 62], [140, 112, 258, 104], [142, 147, 270, 147], [136, 182, 256, 190], [92, 204, 150, 268]];
const LAB = [[250, 60], [290, 105], [302, 152], [288, 199], [184, 284]];
const VAL = { sin: ['0', '1/2', '√2/2', '√3/2', '1'], cos: ['1', '√3/2', '√2/2', '1/2', '0'], tan: ['0', '1/√3', '1', '√3', 'no value'] };
const n = (k) => k + (k === 1 ? ' finger' : ' fingers');

function words(f, a) {
  if (a < 0) return 'Tap the finger for your angle to fold it down.';
  const up = a, dn = 4 - a, h = `Fold the ${NAME[a]} (${DEG[a]}°). `, end = (s, v) => (s === v ? '' : ` = <b>${v}</b>`);
  if (f === 'tan') {
    const why = a === 4 ? ". You can't divide by 0, so tan 90° has <b>no value</b>." : [' = 0 ÷ 2 = <b>0</b>', ' = <b>1/√3</b>', ' = <b>1</b>', ' = <b>√3</b>'][a];
    return `${h}${up} above, ${dn} below. The over 2s cancel, so tan ${DEG[a]}° = √${up}/√${dn}${why}`;
  }
  const k = f === 'sin' ? up : dn, s = `√${k}/2`;
  return `${h}${n(k)} ${f === 'sin' ? 'above' : 'below'}, so ${f} ${DEG[a]}° = ${s === VAL[f][a] ? `<b>${s}</b>` : s}${end(s, VAL[f][a])}`;
}
function hand(f, a) {
  const on = (i) => a >= 0 && i !== a && (f === 'tan' || (f === 'sin' ? i < a : i > a));
  const fing = FING.map(([x, y, X, Y], i) => `<g class="fg${i === a ? ' dn' : ''}${on(i) ? (i < a ? ' up' : ' lo') : ''}" data-a="${i}" role="button" tabindex="0" aria-label="${NAME[i]}, ${DEG[i]} degrees" aria-pressed="${i === a}"><path class="hit" d="M${x} ${y}L${X} ${Y}"/><path class="f" pathLength="1" d="M${x} ${y}L${X} ${Y}"/><path class="nl" d="M${X - (X - x) * .02} ${Y - (Y - y) * .02}L${X + (X - x) * .03} ${Y + (Y - y) * .03}"/><text x="${LAB[i][0]}" y="${LAB[i][1]}">${DEG[i]}°</text></g>`);
  const tag = (t, y, c) => `<text class="side ${c}" x="8" y="${y}">${t}</text>`;
  return `<svg viewBox="0 0 350 304" role="group" aria-label="Left hand, thumb pointing down"><path d="M0 145H70" stroke="#6E2585" stroke-width="86"/>${fing.join('')}<path class="pm" d="M56 102Q58 62 104 62H124Q152 62 152 90V178Q152 206 122 206H98Q58 204 56 178Z"/>${f !== 'cos' ? tag('sin: above', 40, 'u') : ''}${f !== 'sin' ? tag('cos: below', 262, 'l') : ''}</svg>`;
}
function inside(f, a, play) {
  return `<div class="seg" role="group" aria-label="Pick one">${['sin', 'cos', 'tan'].map((k) => `<button class="btn sm${k === f ? '' : ' alt'}" data-f="${k}" aria-pressed="${k === f}">${k}</button>`).join('')}</div>
<div class="thh">${hand(f, a)}</div><p class="thw" aria-live="polite">${words(f, a)}</p><button class="btn alt sm" data-play="1">${play ? 'Stop' : `Play all five for ${f}`}</button>
${CLIPS[f] ? `<video src="${CLIPS[f]}" controls playsinline preload="metadata" aria-label="Clip of the ${f} hand trick"></video>` : ''}
<div class="ths"><span><b>Sin</b> is above.</span><span><b>Cos</b> is below.</span><span><b>Tan</b> is sin over cos.</span></div>`;
}
function draw(el, f, a, play) {
  const old = el.dataset.f; el.dataset.f = f; el.dataset.a = a;
  if (old !== f || !el.querySelector('svg')) el.innerHTML = inside(f, a, play);
  else {   // same hand: only change what moved, so the fold is a real movement and a clip keeps playing
    const t = document.createElement('div'); t.innerHTML = hand(f, a);
    el.querySelectorAll('.fg').forEach((g) => { const m = t.querySelector(`[data-a="${g.dataset.a}"]`); g.setAttribute('class', m.getAttribute('class')); g.setAttribute('aria-pressed', m.getAttribute('aria-pressed')); });
    el.querySelector('.thw').innerHTML = words(f, a); el.querySelector('[data-play]').textContent = play ? 'Stop' : `Play all five for ${f}`;
  }
}
const stop = (el) => { clearInterval(el._t); el._t = 0; };
function act(e) {
  const el = e.target.closest && e.target.closest('.trh'); if (!el) return false;
  const b = e.target.closest('[data-f]:not(.trh)'), g = e.target.closest('.fg'), f = el.dataset.f, a = +el.dataset.a;
  if (b) { stop(el); draw(el, b.dataset.f, a); const x = el.querySelector(`button[data-f="${b.dataset.f}"]`); x && x.focus({ preventScroll: true }); return true; }
  if (g) { stop(el); draw(el, f, +g.dataset.a === a ? -1 : +g.dataset.a); return true; }
  if (e.target.closest('[data-play]')) {
    if (el._t) { stop(el); draw(el, f, a); return true; }
    let i = 0; draw(el, f, 0, 1);
    el._t = setInterval(() => { if (!el.isConnected) return stop(el); if (++i > 4) { stop(el); return draw(el, f, 4); } draw(el, f, i, 1); }, 2600);
    return true;
  }
  return false;
}
document.addEventListener('click', act);
document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('.trh .fg')) { e.preventDefault(); e.stopPropagation(); act(e); } }, true);
document.addEventListener('error', (e) => { if (e.target.closest && e.target.closest('.trh video')) e.target.remove(); }, true);

const css = document.createElement('style');
css.textContent = `.trh{text-align:center;margin:8px 0 4px}.trh .seg{margin:0 0 4px}.thh svg{width:min(350px,100%);max-height:max(46vh,230px);display:block;margin:0 auto;border-radius:14px;background:#fff}
.trh .f{fill:none;stroke:#E6AE86;stroke-width:29;stroke-linecap:round;stroke-dasharray:1 2;stroke-dashoffset:0;transition:stroke-dashoffset .35s,stroke .25s}.trh .pm{fill:#E6AE86;pointer-events:none}.trh .nl{fill:none;stroke:#F9DDC9;stroke-width:13;stroke-linecap:round;transition:opacity .15s}
.trh .hit{fill:none;stroke:transparent;stroke-width:36;stroke-linecap:round;pointer-events:stroke}.trh .fg{cursor:pointer;outline:none}.trh .fg:focus-visible text{text-decoration:underline}
.trh .dn .f{stroke-dashoffset:.66;stroke:#C98A60}.trh .dn .nl{opacity:0}.trh .up .f{stroke:#FFCB05}.trh .lo .f{stroke:#5FB4E5}
.trh svg text{font-size:17px;font-weight:700;fill:#3b1e4a}.trh .fg text{text-anchor:middle;dominant-baseline:middle}.trh .dn text{fill:#a8480f}.trh .side.u{fill:#8a6500}.trh .side.l{fill:#1b6796}
.thw{min-height:3em;margin:8px 0}.trh video{display:block;width:min(350px,100%);max-height:50vh;margin:10px auto 0;border-radius:14px;background:#000}.ths{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 16px;margin:10px 0 4px}
@media (prefers-reduced-motion:reduce){.trh .f,.trh .nl{transition:none}}`;
document.head.appendChild(css);

const c = Object.values(LESSONS).flat().find((x) => x.h === 'Exact trig values'); if (!c) return;
const rest = c.idea;
Object.defineProperty(c, 'idea', { configurable: true, enumerable: true, get() {
  const G = window.__G, m = /^(sin|cos|tan)/.exec((G && G.LG && G.LG.Q[G.LG.i] && G.LG.Q[G.LG.i].ex) || ''), f = m ? m[1] : 'sin';
  return `<b>The hand trick.</b> Hold up your left hand with the back facing you and your thumb pointing down.<div class="trh" data-f="${f}" data-a="-1">${inside(f, -1)}</div><p><b>Prefer to draw it?</b> ${rest}</p>`;
} });
c.tip = 'Count the fingers, root it, then put it over 2. Do sin above and cos below, and tan is just one over the other.';
window.TRIGHAND = { CLIPS, words, VAL };
})();
