/* mPower lesson trail. TRAIL.draw(el, { title, host: { name, img }, units, back }) returns { close() }.
   split: true puts the trail on the left and the chosen level on the right (no pop-up bubble). foot: [{ label, go }] adds buttons
   under Start in that panel. Without split it works as before (the DT units trail uses that).
   Every level gets its own icon: a node's own icon, or one from a fixed list when it has none or when it would match the one
   before it. Chest and trophy always keep theirs.
   Plain JavaScript, nothing loaded from anywhere. All text goes in with textContent, so it can never turn into html. */
(() => {
'use strict';
const CSS = `
.trl-root{--trl-p:#6E2585;--trl-d:#521a64;--trl-l:#BDABCC;--trl-y:#FFCB05;--trl-i:#2a2238;position:relative;box-sizing:border-box;width:100%;height:100%;max-height:100vh;max-height:100dvh;display:flex;flex-direction:column;overflow:hidden;background:#fff;color:var(--trl-i);font:600 16px/1.35 Flex,"Segoe UI",system-ui,sans-serif;text-align:left}
.trl-root *{box-sizing:border-box}
.trl-root button{font:inherit;border:0;margin:0;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.trl-root button:focus{outline:none}
.trl-root button:focus-visible{outline:4px solid var(--trl-i);outline-offset:3px}
.trl-bar{flex:none;display:flex;align-items:center;gap:10px;margin:10px 10px 0;padding:8px;border-radius:20px;background:var(--trl-p);color:#fff}
.trl-root .trl-bar button{flex:none;min-width:56px;min-height:56px;border-radius:15px;background:var(--trl-d);color:#fff;display:flex;align-items:center;justify-content:center;gap:8px;padding:0 14px}
.trl-root .trl-bar button:focus-visible{outline-color:var(--trl-y);outline-offset:-4px}
.trl-bar svg{width:26px;height:26px;flex:none}
.trl-words{flex:1;min-width:0;padding:0 6px}
.trl-words>*{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere}
.trl-where{font-size:13px;color:#e6dbed}
.trl-unit{margin:0;font-size:19px;line-height:1.2;font-weight:800;color:#fff}
.trl-note{font-size:14px;color:#f3ecf7}
.trl-scroll{flex:1;min-height:0;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;position:relative}
.trl-path{position:relative;margin:0 auto;overflow:hidden}
.trl-road{position:absolute;left:0;top:0;pointer-events:none}
.trl-name{position:absolute;left:16px;right:16px;margin:0;display:flex;align-items:center;gap:14px;font-size:17px;font-weight:800;line-height:1.2;text-align:center}
.trl-name span{overflow-wrap:anywhere;max-width:75%}
.trl-name:before,.trl-name:after{content:"";flex:1;height:4px;border-radius:2px;background:#ece5f1}
.trl-host{position:absolute;width:100px;height:104px;object-fit:contain;pointer-events:none;user-select:none}
.trl-root .trl-node{position:absolute;width:72px;height:72px;padding:0;border-radius:50%;background:#e4deea;box-shadow:0 7px 0 #c6bdd0;color:#8b8098;transform:translate(-50%,-50%);display:grid;place-items:center}
.trl-root .trl-node:active{transform:translate(-50%,calc(-50% + 5px));box-shadow:0 2px 0 #c6bdd0}
.trl-node>svg{width:38px;height:38px}
.trl-root .trl-done{background:var(--trl-p);color:#fff;box-shadow:0 7px 0 var(--trl-d)}
.trl-root .trl-done:active{box-shadow:0 2px 0 var(--trl-d)}
.trl-root .trl-gold{background:var(--trl-y);color:var(--trl-i);box-shadow:0 7px 0 #d9a900}
.trl-root .trl-gold:active{box-shadow:0 2px 0 #d9a900}
.trl-root .trl-next{width:88px;height:88px;background:var(--trl-p);color:#fff;box-shadow:0 7px 0 var(--trl-d)}
.trl-root .trl-next:active{box-shadow:0 2px 0 var(--trl-d)}
.trl-next>svg{width:46px;height:46px}
.trl-node>.trl-ring{position:absolute;left:-14px;top:-10px;width:116px;height:116px;pointer-events:none}
.trl-badge{position:absolute;right:-6px;bottom:-8px;width:30px;height:30px;border-radius:50%;background:var(--trl-y);color:var(--trl-i);border:3px solid #fff;display:grid;place-items:center}
.trl-gold .trl-badge{background:var(--trl-p);color:#fff}
.trl-shut{background:#6b6079;color:#fff}
.trl-badge svg{width:16px;height:16px}
.trl-start{position:absolute;left:50%;bottom:calc(100% + 18px);margin-left:-44px;width:88px;height:36px;border-radius:12px;background:var(--trl-y);color:var(--trl-i);font-weight:800;font-size:15px;line-height:36px;text-align:center;letter-spacing:.06em;animation:trl-hop 1.1s ease-in-out infinite alternate}
.trl-start:after{content:"";position:absolute;left:50%;top:100%;margin:-1px 0 0 -8px;border:8px solid transparent;border-bottom-width:0;border-top-color:var(--trl-y)}
.trl-open .trl-start{visibility:hidden}
@keyframes trl-hop{from{transform:translateY(3px)}to{transform:translateY(-5px)}}
.trl-pop{position:absolute;z-index:5;width:300px;padding:16px;border-radius:20px;background:var(--trl-i);color:#fff;overflow-y:auto;overscroll-behavior:contain;animation:trl-in .16s ease-out}
.trl-pop:focus{outline:none}
.trl-tip{position:absolute;z-index:5;width:20px;height:20px;border-radius:4px;background:var(--trl-i);transform:rotate(45deg)}
@keyframes trl-in{from{opacity:0;transform:scale(.94)}to{opacity:1;transform:none}}
.trl-pop h3{margin:0;font-size:19px;line-height:1.2;font-weight:800;color:#fff;overflow-wrap:anywhere}
.trl-pop p{margin:6px 0 0;color:#ece5f1;font-size:15px;overflow-wrap:anywhere}
.trl-pop .trl-mins{color:var(--trl-l)}
.trl-pop .trl-why{padding:10px 12px;border-radius:12px;background:#453a57;color:#fff}
.trl-root .trl-go{display:block;width:100%;min-height:56px;margin-top:12px;border-radius:15px;background:var(--trl-y);color:var(--trl-i);font-weight:800;font-size:17px}
.trl-root .trl-go:focus-visible{outline-color:#fff;outline-offset:-6px}
.trl-short .trl-bar{margin:6px 6px 0;padding:4px;border-radius:18px}
.trl-short .trl-words>*{-webkit-line-clamp:1}
.trl-short .trl-where{display:none}
.trl-short .trl-unit{font-size:17px}
.trl-short .trl-pop{padding:12px}
.trl-short .trl-go{margin-top:8px}
.trl-thin .trl-guide span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.trl-split{flex-direction:row}
.trl-left{flex:none;width:clamp(170px,54%,400px);min-width:0;min-height:0;display:flex;flex-direction:column}
.trl-split .trl-bar{gap:4px;padding:6px;margin:8px 4px 0 8px}
.trl-root.trl-split .trl-bar button{min-width:48px;min-height:48px;padding:0 8px;border-radius:13px}
.trl-split .trl-words{padding:0 2px}
.trl-split .trl-unit{font-size:16px}
.trl-split .trl-where,.trl-split .trl-note{font-size:12.5px}
.trl-side{flex:1;min-width:0;min-height:0;overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column;padding:12px 12px 0 10px}
.trl-side:focus{outline:none}
.trl-big{flex:none;width:76px;height:76px;border-radius:50%;display:grid;place-items:center;background:#e4deea;color:#8b8098;margin-bottom:10px}
.trl-big svg{width:42px;height:42px}
.trl-split .trl-where{display:none}
.trl-big.trl-done{background:var(--trl-p);color:#fff}
.trl-big.trl-gold{background:var(--trl-y);color:var(--trl-i)}
.trl-big.trl-next{background:var(--trl-p);color:#fff;box-shadow:0 0 0 6px #fff,0 0 0 11px var(--trl-y)}
.trl-side h3{margin:0;font-size:20px;line-height:1.2;font-weight:800;color:var(--trl-i);overflow-wrap:anywhere}
.trl-side p{margin:6px 0 0;font-size:15px;color:#4a3f5a;overflow-wrap:anywhere}
.trl-side .trl-state{display:inline-flex;align-items:center;gap:6px;align-self:flex-start;margin-top:8px;padding:3px 10px;border-radius:12px;background:#f0ebf4;color:var(--trl-p);font-size:13.5px;font-weight:800}
.trl-side .trl-state svg{width:15px;height:15px}
.trl-side .trl-mins{color:#7a6c8a;font-size:14px}
.trl-side .trl-why{padding:10px 12px;border-radius:12px;background:#f0ebf4;color:var(--trl-i)}
.trl-acts{position:sticky;bottom:0;margin-top:auto;padding:10px 0 12px;background:#fff;display:grid;gap:8px}
.trl-acts:before{content:"";position:absolute;left:0;right:0;bottom:100%;height:14px;background:linear-gradient(rgba(255,255,255,0),#fff);pointer-events:none}
.trl-root .trl-acts .trl-go{margin-top:0}
.trl-root .trl-acts .trl-go:focus-visible{outline-color:var(--trl-i);outline-offset:3px}
.trl-root .trl-more{min-height:48px;padding:4px 12px;border-radius:15px;background:#fff;color:var(--trl-p);border:3px solid var(--trl-p);font-weight:800;font-size:15px}
.trl-sel:after{content:"";position:absolute;inset:-11px;border-radius:50%;border:5px solid var(--trl-y);pointer-events:none}
.trl-next.trl-sel:after{inset:-17px}
.trl-short .trl-side{display:block;padding-top:6px}
.trl-short .trl-big{float:left;width:44px;height:44px;margin:0 10px 4px 0}
.trl-short .trl-big.trl-next{box-shadow:0 0 0 3px #fff,0 0 0 6px var(--trl-y)}
.trl-short .trl-big svg{width:26px;height:26px}
.trl-short .trl-side .trl-state{margin-top:4px;padding:1px 8px}
.trl-short .trl-acts{clear:both;grid-auto-flow:column;grid-auto-columns:1fr}
.trl-short.trl-split .trl-note{display:none}
.trl-short.trl-split .trl-bar{margin:4px 4px 0 6px;padding:4px}
.trl-short .trl-side h3{font-size:17px}
.trl-short .trl-side p{margin-top:4px;font-size:14px}
.trl-short .trl-acts{padding:6px 0 6px;gap:6px}
.trl-short .trl-acts .trl-go,.trl-short .trl-more{min-height:48px}
@media (prefers-reduced-motion:reduce){.trl-root *,.trl-root *:before,.trl-root *:after{animation:none!important;transition:none!important}}
`;
// Icons: all drawn here. "currentColor" follows the button.
const F = 'fill="currentColor"', K = 'fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
const ICON = {
  book: `<path ${F} d="M3 7c4-2 8-2 12 1v18c-4-3-8-3-12-1zM29 7c-4-2-8-2-12 1v18c4-3 8-3 12-1z"/>`,
  try: `<path ${F} d="M21.5 4.5a3 3 0 0 1 4.2 0l1.8 1.8a3 3 0 0 1 0 4.2L12 26l-8 2 2-8z"/>`,
  person: `<circle ${F} cx="16" cy="10" r="6.5"/><path ${F} d="M4 28c0-6.500 5-10 12-10s12 3.500 12 10z"/>`,
  star: `<path ${F} stroke="currentColor" stroke-width="2.500" stroke-linejoin="round" d="M16 4l3.700 7.700 8.300 1.100-6.100 5.800 1.500 8.400L16 23l-7.400 4 1.500-8.400L4 12.800l8.300-1.100z"/>`,
  trophy: `<path ${F} d="M9 4h14v9a7 7 0 0 1-14 0zM14 19h4v5h-4zM9 24h14v4H9z"/><path fill="none" stroke="currentColor" stroke-width="2.800" d="M9 7H4.500c0 5 1.500 8 5.500 8.500M23 7h4.500c0 5-1.500 8-5.500 8.500"/>`,
  chest: `<path ${F} d="M4 14c0-5 3-8 7-8h10c4 0 7 3 7 8zM4 16h8v4h8v-4h8v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM14 14h4v4h-4z"/>`,
  open: `<path ${F} d="M5 9c0-4 3-6 6-6h10c3 0 6 2 6 6l-2 2H7zM3 18h10v3h6v-3h10v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle ${F} cx="10" cy="14.500" r="2"/><circle ${F} cx="16" cy="13.500" r="2.300"/><circle ${F} cx="22" cy="14.500" r="2"/>`,
  tick: `<path fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" d="M6 17l7 7L26 9"/>`,
  lock: `<path ${F} d="M6 14h20v14H6z"/><path fill="none" stroke="currentColor" stroke-width="4" d="M10 15v-4a6 6 0 0 1 12 0v4"/>`,
  bulb: `<path ${F} d="M16 3a9 9 0 0 0-5.200 16.300V22h10.400v-2.700A9 9 0 0 0 16 3z"/><path ${F} d="M11 24h10v2a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3z"/>`,
  hammer: `<path ${F} d="M5 5h13l5 5v5h-6v-3H5z"/><path ${F} d="M12 14h5v13.500a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2z"/>`,
  magnify: `<circle cx="13.500" cy="13.500" r="8.500" fill="none" stroke="currentColor" stroke-width="4"/><path fill="none" stroke="currentColor" stroke-width="5.500" stroke-linecap="round" d="M20 20l7 7"/>`,
  scales: `<path ${F} d="M14.800 4h2.400v21h-2.400zM9 25.500h14V29H9zM4 8h24v2.600H4z"/><path ${F} d="M2 19l4.500-9 4.500 9a4.500 4.500 0 0 1-9 0zM21 19l4.500-9 4.500 9a4.500 4.500 0 0 1-9 0z"/>`,
  gear: `<g ${F}><rect x="13" y="2" width="6" height="7" rx="1.500"/><rect x="13" y="23" width="6" height="7" rx="1.500"/><rect x="2" y="13" width="7" height="6" rx="1.500"/><rect x="23" y="13" width="7" height="6" rx="1.500"/><g transform="rotate(45 16 16)"><rect x="13" y="2" width="6" height="7" rx="1.500"/><rect x="13" y="23" width="6" height="7" rx="1.500"/><rect x="2" y="13" width="7" height="6" rx="1.500"/><rect x="23" y="13" width="7" height="6" rx="1.500"/></g></g><circle cx="16" cy="16" r="7.500" fill="none" stroke="currentColor" stroke-width="5"/>`,
  flask: `<path ${F} d="M11.500 3h9v2.500H19v6.500l7.400 12.300A3.200 3.200 0 0 1 23.600 29H8.400a3.200 3.200 0 0 1-2.800-4.700L13 12V5.500h-1.500z"/>`,
  globe: `<g fill="none" stroke="currentColor" stroke-width="2.600"><circle cx="16" cy="16" r="12"/><ellipse cx="16" cy="16" rx="5.200" ry="12"/><path d="M4 16h24M6.500 9.500h19M6.500 22.500h19"/></g>`,
  chat: `<path ${F} d="M4 7a3.500 3.500 0 0 1 3.500-3.500h17A3.500 3.500 0 0 1 28 7v12a3.500 3.500 0 0 1-3.500 3.500H14l-7 6v-6h0.500A3.500 3.500 0 0 1 4 19z"/>`,
  ruler: `<path ${F} d="M2.500 21.500l19-19 8 8-19 19z"/><path fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2.200" stroke-linecap="round" d="M9 15l3 3M13 11l2 2M17 7l3 3"/>`,
  flag: `<path ${F} d="M5.500 3h3.200v26H5.500z"/><path ${F} d="M10 4.500h16.500l-4.500 6 4.500 6H10z"/>`,
  bolt: `<path ${F} d="M19 2L6 18.500h8.500L12 30l14.500-17.500H18z"/>`,
  back: `<path ${K} d="M19 6L9 16l10 10"/>`,
  guide: `<path ${K} d="M7 4h18v24H7zM12 4v24M17 11h4M17 16h4"/>`
};
ICON.pencil = ICON.try;
// the order spare icons are handed out in. Never chest or trophy: those mean something
const POOL = ['book', 'bulb', 'pencil', 'magnify', 'hammer', 'scales', 'gear', 'flask', 'globe', 'chat', 'ruler', 'flag', 'bolt', 'star', 'person'];
const SET = { chest: 1, trophy: 1 }, USE = (k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(ICON, k) && !/^(open|tick|lock|back|guide)$/.test(k);
function pick(units) {
  let prev = null;
  units.forEach((U) => { const used = new Set();
    U.list.forEach((it, i) => {
      let ic = USE(it.n.icon) ? it.n.icon : null;
      if (!ic || (ic === prev && !SET[ic])) { const after = U.list[i + 1] && U.list[i + 1].n.icon; ic = null;
        for (let k = 0; k < POOL.length && !ic; k++) { const c = POOL[(i + k) % POOL.length]; if (c !== prev && c !== after && !used.has(c)) ic = c; }
        if (!ic) ic = POOL.find((c) => c !== prev) || 'book'; }
      it.icon = ic; used.add(ic); prev = ic; }); });
}
const svg = (k) => { const s = document.createElement('span'); s.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">${ICON[Object.prototype.hasOwnProperty.call(ICON, k) ? k : 'book']}</svg>`; return s.firstChild; };
const str = (v) => (v == null ? '' : String(v));
const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = str(text); return e; };
const live = new Map(); // el -> its close()
let style = null;

function draw(el, opts) {
  if (live.has(el)) live.get(el)();
  opts = opts || {};
  if (!style) { style = mk('style', '', CSS); style.id = 'trl-css'; document.head.append(style); }
  const units = (opts.units || []).map((u) => ({ u, list: [] })), all = [], host = opts.host || {};
  units.forEach((U, ui) => (U.u.nodes || []).forEach((n) => { const it = { n, ui, U }; U.list.push(it); all.push(it); }));
  const next = all.find((a) => !a.n.done && !a.n.locked) || null, split = !!opts.split;
  pick(units);

  const root = mk('div', 'trl-root'), bar = mk('div', 'trl-bar'), words = mk('div', 'trl-words');
  const where = mk('div', 'trl-where', opts.title), uname = mk('h2', 'trl-unit'), note = mk('div', 'trl-note');
  if (opts.back) { const b = mk('button', 'trl-back'); b.type = 'button'; b.setAttribute('aria-label', 'Back'); b.append(svg('back')); b.onclick = () => opts.back(); bar.append(b); }
  words.append(where, uname, note); bar.append(words);
  const guide = mk('button', 'trl-guide'); guide.type = 'button'; guide.append(svg('guide'), mk('span', '', 'Guidebook')); bar.append(guide);
  const scroll = mk('div', 'trl-scroll'), path = mk('div', 'trl-path'); scroll.append(path);
  const left = split ? mk('div', 'trl-left') : root, side = split ? mk('div', 'trl-side') : null;
  if (split) { root.classList.add('trl-split'); left.append(bar, scroll); side.setAttribute('aria-live', 'polite'); side.tabIndex = -1; root.append(left, side); } else root.append(bar, scroll);
  const road = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); road.setAttribute('class', 'trl-road'); road.setAttribute('aria-hidden', 'true'); path.append(road);

  units.forEach((U, i) => {
    if (i) { U.head = mk('div', 'trl-name'); U.head.setAttribute('role', 'heading'); U.head.setAttribute('aria-level', '3'); U.head.append(mk('span', '', U.u.title)); path.append(U.head); }
    U.list.forEach((it) => {
      const n = it.n, isNext = it === next, b = it.b = mk('button', 'trl-node'); b.type = 'button';
      if (n.done) b.classList.add(it.icon === 'trophy' || it.icon === 'chest' ? 'trl-gold' : 'trl-done');
      if (isNext) b.classList.add('trl-next');
      b.append(svg(it.icon === 'chest' && n.done ? 'open' : it.icon));
      if (n.done || n.locked) { const m = mk('span', n.done ? 'trl-badge' : 'trl-badge trl-shut'); m.append(svg(n.done ? 'tick' : 'lock')); b.append(m); }
      if (isNext) {
        const len = 2 * Math.PI * 53, part = U.list.filter((x) => x.n.done).length / U.list.length, r = mk('span');
        r.innerHTML = `<svg class="trl-ring" viewBox="0 0 116 116" aria-hidden="true"><circle cx="58" cy="58" r="53" fill="none" stroke="#e4deea" stroke-width="8"/>${part ? `<circle cx="58" cy="58" r="53" fill="none" stroke="#FFCB05" stroke-width="8" stroke-linecap="round" stroke-dasharray="${part * len} ${len}" transform="rotate(-90 58 58)"/>` : ''}</svg>`;
        const s = mk('span', 'trl-start', 'START'); s.setAttribute('aria-hidden', 'true'); b.append(r.firstChild, s);
      }
      b.setAttribute('aria-label', `${str(n.name)}, ${n.done ? 'done' : isNext ? 'next one' : n.locked ? 'locked' : 'not done yet'}`);
      if (split) { b.setAttribute('aria-pressed', 'false'); b.onclick = () => choose(it); }
      else { b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-expanded', 'false'); b.onclick = () => (pop && pop.it === it ? shut(true) : open(it)); }
      path.append(b);
    });
  });

  // ----- where everything goes. Runs again whenever el changes size -----
  let W = 0, hosts = [], pop = null, shown = -1;
  const viewH = () => scroll.clientHeight, still = matchMedia('(prefers-reduced-motion: reduce)');
  const height = { v: 0 };
  function place() {
    root.classList.toggle('trl-short', root.clientHeight < (split ? 260 : 420)); root.classList.toggle('trl-thin', left.clientWidth < 520);
    bar.style.minHeight = ''; let tall = 0; units.forEach((U, i) => { label(i); tall = Math.max(tall, bar.offsetHeight); }); if (units.length) bar.style.minHeight = `${tall}px`; shown = -1; // one height for every unit, so it never jumps
    W = scroll.clientWidth; const cx = W / 2, amp = Math.max(0, Math.min(100, cx - 66));
    let y = 10; const pts = [];
    units.forEach((U) => {
      U.top = y; if (U.head) { U.head.style.top = `${y + 14}px`; y += Math.max(52, U.head.offsetHeight + 28); }
      U.list.forEach((it) => { if (it === next) y += 58; it.x = cx + amp * Math.sin(all.indexOf(it) * Math.PI / 4); it.y = y + 54; y += 108; if (it === next) y += 8; it.b.style.left = `${it.x}px`; it.b.style.top = `${it.y}px`; pts.push(it); });
      y += 12;
    });
    height.v = y + 16; path.style.height = `${height.v}px`;
    // the road: a soft line, darker up to where you've got to
    const seg = (list) => list.map((p, i) => { if (!i) return `M${p.x} ${p.y}`; const q = list[i - 1], m = (p.y + q.y) / 2; return `C${q.x} ${m} ${p.x} ${m} ${p.x} ${p.y}`; }).join('');
    let upto = 0; while (upto < all.length && all[upto].n.done) upto++;
    road.setAttribute('width', W); road.setAttribute('height', height.v);
    road.innerHTML = `<g fill="none" stroke-width="16" stroke-linecap="round"><path stroke="#f0ebf4" d="${seg(pts)}"/><path stroke="#BDABCC" d="${seg(pts.slice(0, Math.min(upto + 1, pts.length)))}"/></g>`;
    // the character stands on the inside of each bend, if there's room
    hosts.forEach((h) => h.remove()); hosts = [];
    if (host.img && !split) {
      let at = all.filter((a, i) => i % 4 === 2); if (!at.length && all.length) at = [all[0]];
      at.forEach((it, k) => { const left = it.x >= cx, x = left ? it.x - 170 : it.x + 170; if (x < 54 || x > W - 54) return; const im = mk('img', 'trl-host'); im.alt = hosts.length ? '' : str(host.name); im.draggable = false; im.src = str(host.img); im.style.left = `${x - 50}px`; im.style.top = `${it.y - 54}px`; path.insertBefore(im, road.nextSibling); hosts.push(im); });
    }
    if (pop) fit();
    which();
  }
  // ----- the bar follows the unit in the middle of the screen -----
  function which() {
    if (!units.length) { if (shown < 0) { uname.textContent = str(opts.title); where.style.display = 'none'; guide.style.display = 'none'; shown = 0; } return; }
    const H = viewH(), max = scroll.scrollHeight - H, line = scroll.scrollTop + H / 2; let k = 0;
    if (max < 2) k = next ? next.ui : 0; else if (scroll.scrollTop >= max - 2) k = units.length - 1; else if (scroll.scrollTop > 2) units.forEach((U, i) => { if (U.top <= line) k = i; });
    if (k !== shown) { shown = k; label(k); }
  }
  function label(k) {
    const u = units[k].u;
    uname.textContent = str(u.title); note.textContent = str(u.note); note.style.display = u.note ? '' : 'none';
    guide.style.display = typeof u.guide === 'function' ? '' : 'none'; guide.onclick = () => { shut(false); u.guide(); };
  }
  // ----- split: the panel on the right shows the chosen level -----
  let sel = null;
  function choose(it) {
    if (sel) { sel.b.classList.remove('trl-sel'); sel.b.setAttribute('aria-pressed', 'false'); }
    sel = it; it.b.classList.add('trl-sel'); it.b.setAttribute('aria-pressed', 'true'); side.textContent = '';
    const n = it.n, chest = it.icon === 'chest', shut_ = n.locked && !n.done, big = mk('div', 'trl-big');
    if (n.done) big.classList.add(it.icon === 'trophy' || chest ? 'trl-gold' : 'trl-done'); else if (it === next) big.classList.add('trl-next');
    big.append(svg(chest && n.done ? 'open' : it.icon)); side.append(big, mk('h3', '', n.name));
    const st = mk('span', 'trl-state'); if (n.done || shut_) st.append(svg(n.done ? 'tick' : 'lock'));
    st.append(document.createTextNode(n.done ? (chest ? 'Opened' : 'Done') : shut_ ? 'Locked' : it === next ? 'Up next' : 'Not done yet')); side.append(st);
    if (n.text) side.append(mk('p', '', n.text)); if (n.mins) side.append(mk('p', 'trl-mins', `about ${str(n.mins)} min`));
    if (shut_) side.append(mk('p', 'trl-why', n.locked)); else if (chest && n.done) side.append(mk('p', 'trl-why', 'You\'ve already opened this one.'));
    const acts = mk('div', 'trl-acts');
    if (!shut_ && !(chest && n.done)) { const go = mk('button', 'trl-go', n.done ? 'Start again' : 'Start'); go.type = 'button'; go.onclick = () => { if (n.go) n.go(); }; acts.append(go); }
    (opts.foot || []).forEach((f) => { const b = mk('button', 'trl-more', f.label); b.type = 'button'; b.onclick = () => { if (f.go) f.go(); }; acts.append(b); });
    if (acts.childNodes.length) side.append(acts); side.scrollTop = 0;
  }
  // ----- the bubble -----
  function open(it) {
    shut(false); const n = it.n, box = mk('div', 'trl-pop'), tip = mk('div', 'trl-tip'), h = mk('h3', '', n.name);
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', str(n.name)); box.tabIndex = -1; box.append(h);
    if (n.text) box.append(mk('p', '', n.text)); if (n.mins) box.append(mk('p', 'trl-mins', `about ${str(n.mins)} min`));
    let go = null;
    if (n.locked && !n.done) box.append(mk('p', 'trl-why', n.locked));
    else if (n.icon === 'chest' && n.done) box.append(mk('p', 'trl-why', 'You\'ve already opened this one.'));
    else { go = mk('button', 'trl-go', n.done ? 'Start again' : 'Start'); go.type = 'button'; go.onclick = () => { shut(true); if (n.go) n.go(); }; box.append(go); }
    it.b.classList.add('trl-open'); it.b.setAttribute('aria-expanded', 'true'); it.b.after(tip, box); pop = { it, box, tip }; fit();
    (go || box).focus({ preventScroll: true });
    document.addEventListener('pointerdown', outside, true); document.addEventListener('keydown', esc, true);
  }
  function fit() {
    const { it, box, tip } = pop, H = viewH(), r = it === next ? 60 : 44, gap = 14, m = 8; let w = Math.min(300, W - 2 * m);
    box.style.width = `${w}px`; box.style.maxHeight = `${H - 2 * m}px`; let h = box.offsetHeight, x, y, top, bot;
    if (h + 2 * r + gap + 2 * m > H && W >= w + 2 * r + 2 * gap + 2 * m) { // short screen: beside the button, and wider
      w = Math.min(420, Math.max(it.x, W - it.x) - r - gap - m); box.style.width = `${w}px`; h = box.offsetHeight;
      const right = it.x + r + gap + w <= W - m; x = right ? it.x + r + gap : Math.max(m, it.x - r - gap - w); y = Math.max(m, Math.min(it.y - h / 2, height.v - h - m));
      tip.style.left = `${right ? x - 8 : x + w - 12}px`; tip.style.top = `${it.y - 10}px`; top = Math.min(y, it.y - r); bot = Math.max(y + h, it.y + r);
    } else {
      const below = it.y + r + gap + h <= height.v - m || it.y - r - gap - h < m; x = Math.max(m, Math.min(it.x - w / 2, W - w - m)); y = below ? it.y + r + gap : it.y - r - gap - h;
      if (y + h + m > height.v) path.style.height = `${y + h + m}px`;
      tip.style.left = `${it.x - 10}px`; tip.style.top = `${below ? y - 8 : y + h - 12}px`; top = below ? it.y - r : y; bot = below ? y + h : it.y + r;
      if (bot - top + 2 * m > H) { top = y; bot = y + h; }
    }
    box.style.left = `${x}px`; box.style.top = `${y}px`;
    const s = scroll.scrollTop, to = top - m < s ? top - m : bot + m > s + H ? bot + m - H : s; if (to !== s) scroll.scrollTo({ top: to, behavior: still.matches ? 'auto' : 'smooth' });
  }
  function shut(focus) {
    if (!pop) return; const { it, box, tip } = pop; pop = null; box.remove(); tip.remove(); path.style.height = `${height.v}px`;
    it.b.classList.remove('trl-open'); it.b.setAttribute('aria-expanded', 'false'); if (focus) it.b.focus({ preventScroll: true });
    document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', esc, true);
  }
  const outside = (e) => { if (pop && !pop.box.contains(e.target) && !pop.it.b.contains(e.target)) shut(false); };
  const esc = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shut(true); } };

  el.append(root); place();
  if (split) { const first = next || [...all].reverse().find((a) => a.n.done) || all[0]; if (first) choose(first); }
  const aim = next || (all.length && all.every((a) => a.n.done) ? all[all.length - 1] : all[0]); if (aim) scroll.scrollTop = aim.y - viewH() / 2; which();
  scroll.addEventListener('scroll', which, { passive: true });
  let first = true, lw = root.clientWidth, lh = root.clientHeight;
  const ro = new ResizeObserver(() => { if (first) { first = false; if (root.clientWidth === lw && root.clientHeight === lh) return; } const was = lw === 0 || lh === 0; if (root.clientWidth === lw && root.clientHeight === lh) return; const mid = height.v ? (scroll.scrollTop + viewH() / 2) / height.v : 0; lw = root.clientWidth; lh = root.clientHeight; place(); scroll.scrollTop = was && aim ? aim.y - viewH() / 2 : mid * height.v - viewH() / 2; if (pop) fit(); });
  ro.observe(root);

  function close() { if (live.get(el) !== close) return; live.delete(el); shut(false); ro.disconnect(); scroll.removeEventListener('scroll', which); root.remove(); if (!live.size && style) { style.remove(); style = null; } }
  live.set(el, close);
  return { close };
}
window.TRAIL = { draw };
})();
