/* mPower French words (26 Dec 2026, Salman Kabani). Year 10 only. Every word from all 57 units (frwords-data.js), taught the way
   Salman's teacher does it, five or so at a time:
   1. Hear the French and say it.  2. See the French, say the English.  3. See the English, say the French, accents and all.
   4. See the English and write the French in 5 seconds (or more, or no timer). The ones you miss get wiped and done again.
   5. A stubborn word asks "How will you remember it?" and shows your own hook next time.
   Only writing counts as knowing a word. Words come back on later days, using french2.js's own save (S.fw) and gaps, so the
   140 Module 2 words keep their progress. Settings and hooks live in S.frw. Open it with FRW.hub(). */
(() => {
const G = window.__G; if (!G || window.Y7 || !window.FRW_DATA) return;
const S = G.S, DATA = FRW_DATA, $ = (s, r = document) => r.querySelector(s);
S.fw = S.fw || {};
const F = () => { const f = S.frw = S.frw || {}; f.hooks = f.hooks || {}; f.sets = f.sets || {}; if (f.timer == null) f.timer = '5'; return f; };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const shuf = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((q) => q[1]);
// the same day and gaps as french2.js, so a word means the same in both places
const DAY = () => Math.floor((Date.now() - 18e6 - new Date().getTimezoneOffset() * 6e4) / 864e5), GAP = [0, 1, 3, 7, 16, 35];
const lvl = (k) => { const w = S.fw[k]; return w ? Math.max(0, w.o - 2 * w.b) : -1; }, due = (k) => { const w = S.fw[k]; return !w || DAY() >= w.d + GAP[Math.min(5, lvl(k))]; };
// known = written right at least once (old french2.js words: only typing could take them past level 2)
const known = (k) => { const w = S.fw[k]; return !!w && ((w.wr || 0) >= 1 || lvl(k) >= 3); };

// ===== the words =====
const UNITS = DATA.U.map(([n, m, t, w]) => ({ n, m, t, w: w.map(([k, fr, en]) => ({ k, fr, en, u: n })) }));
const ALL = (() => { const seen = new Map(); for (const u of UNITS) for (const w of u.w) if (!seen.has(w.k)) seen.set(w.k, w); return [...seen.values()]; })();
const parts = (en) => en.toLowerCase().split(/[,/;]/).map((x) => x.trim()).filter((x) => x.length >= 4);
// words that share an English meaning (funny: drôle and rigolo, scarf: écharpe and foulard). Both are right, and never a wrong answer for each other
// pairs of different words on one card (clean / dirty, north / south): one side alone isn't enough, so these want both
const BOTH = new Set(['le sous-sol / la cave', 'le nord / le sud', "l'est / l'ouest", 'propre / sale', 'juste / injuste', 'bien payé / mal payé', 'utile / inutile', 'le dessin / les arts plastiques']), both = (w) => BOTH.has(w.fr), noun = (w) => /^(le |la |les |l')/.test(w.fr);
const TWINS = new Map(); for (const a of ALL) { const p = parts(a.en); TWINS.set(a.k, both(a) ? [] : ALL.filter((b) => b !== a && !both(b) && noun(a) === noun(b) && parts(b.en).some((x) => p.includes(x)))); }
const SETN = 5, sets = (u) => { const o = []; for (let i = 0; i < u.w.length; i += SETN) o.push(u.w.slice(i, i + SETN)); if (o.length > 1 && o[o.length - 1].length < 3) o[o.length - 2].push(...o.pop()); return o; };
const unitOf = (n) => UNITS.find((u) => u.n === n);
const say = (t) => { try { G.frSay(String(t).split(' / ')[0].replace(/\.\.\.|…/g, '')); } catch (e) {} };

// ===== marking: either side of a slash, a missing accent is right but flagged, œ can be oe, and nouns need their le, la or l' =====
const plain = (t) => String(t).toLowerCase().replace(/[\u2019`´]/g, "'").replace(/\.\.\.|…/g, '').replace(/[?!.,;:]/g, ' ').replace(/\s+/g, ' ').trim().replace(/\u0153/g, 'oe').replace(/\u00e6/g, 'ae');
const bare = (t) => plain(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/-/g, ' ');
const ART = /^(le |la |les |l'|un |une |des )/;
function mark(w, typed) {
  const v = plain(typed); if (!v) return null;
  const flat = (s) => s.replace(/\s*\/\s*/g, ' ').replace(/ (et|ou) /g, ' ');
  const forms = (x) => both(x) ? [x.fr] : x.fr === 'se casser le bras / la jambe' ? ['se casser le bras', 'se casser la jambe', x.fr] : x.fr.split(' / ').map((s) => s.trim()).concat([x.fr]);
  const test = (x) => { const f = forms(x); if (f.some((s) => flat(plain(s)) === flat(v))) return 'ok'; if (f.some((s) => flat(bare(s)) === flat(bare(v)))) return 'accent'; if (f.some((s) => ART.test(plain(s)) && bare(s).replace(ART, '') === bare(v))) return 'article'; return ''; };
  const r = test(w); if (r === 'ok' || r === 'accent') return { ok: true, accent: r === 'accent' };
  for (const t of TWINS.get(w.k) || []) { const r2 = test(t); if (r2 === 'ok' || r2 === 'accent') return { ok: true, accent: r2 === 'accent', twin: t }; }
  return { ok: false, article: r === 'article' };
}
const note = (w, m) => { const c = S.fw[w.k] || (S.fw[w.k] = { o: 0, b: 0, d: 0 }); if (m) { c.o++; c.wr = (c.wr || 0) + 1; } else c.b++; c.d = DAY(); if (window.QB) { try { QB.log('French', !!m); } catch (e) {} } G.save(); };

const css = document.createElement('style');
css.textContent = `.fwm{display:grid;gap:8px;margin:12px 0}.fwm button{display:grid;grid-template-columns:1fr auto;gap:2px 12px;text-align:left;border:0;border-radius:16px;background:var(--pl);padding:12px 16px;font:inherit;color:var(--ink);cursor:pointer}
.fwm button b{color:var(--p)}.fwm button small{color:var(--mut);grid-column:1}.fwm button i{grid-row:1/3;grid-column:2;align-self:center;font-style:normal;font-weight:700;color:var(--pd)}.fwm button em{grid-column:1/3;display:block;height:8px;border-radius:8px;background:var(--pm);overflow:hidden}.fwm button u{display:block;height:100%;background:var(--y);border-radius:8px}
.fwm button:hover,.fwm button:focus-visible{background:#FFF3C4}
.fwl{display:grid;gap:6px;margin:10px 0}.fwl>div{display:flex;align-items:center;gap:10px;background:var(--pl);border-radius:14px;padding:8px 12px}.fwl>div b{flex:1;color:var(--p);font-size:19px}.fwl>div span{color:var(--mut)}
.fwbig{font-size:30px;font-weight:700;color:var(--p);text-align:center;margin:18px 0 6px;line-height:1.2}.fwsm{text-align:center;color:var(--mut);margin:0 0 10px}
.fwhook{background:#FFF3C4;border-radius:14px;padding:8px 12px;margin:8px 0}.fwtime{height:8px;border-radius:8px;background:var(--pm);overflow:hidden;margin:8px 0}.fwtime u{display:block;height:100%;width:100%;background:var(--y);border-radius:8px;transition:width .2s linear}.fwtime.over u{background:#F2A6B8}
.fwrow{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.fwrow .btn{margin:0}.fwdots{display:flex;gap:4px;justify-content:center;margin:6px 0}.fwdots i{width:9px;height:9px;border-radius:50%;background:var(--pm)}.fwdots i.on{background:var(--y)}`;
document.head.appendChild(css);
const dots = (i, n) => `<div class="fwdots">${Array.from({ length: n }, (_, k) => `<i class="${k < i ? 'on' : ''}"></i>`).join('')}</div>`;
const hear = (t) => `<button class="hear" data-say="${esc(String(t).split(' / ')[0])}">Hear it</button>`;
function accents(box, inp) { 'é è ê à â ç ô û î ï œ'.split(' ').forEach((a) => { const b = document.createElement('button'); b.className = 'btn sm alt'; b.textContent = a; b.onclick = () => { const p = inp.selectionStart == null ? inp.value.length : inp.selectionStart; inp.value = inp.value.slice(0, p) + a + inp.value.slice(inp.selectionEnd == null ? p : inp.selectionEnd); inp.focus(); try { inp.setSelectionRange(p + 1, p + 1); } catch (e) {} }; box.append(b, ' '); }); }
// tells the Daily 5s (job 5) that this is French practice, so the time counts
const busy = () => { if (window.DAILY && DAILY.on) DAILY.on('French'); };
const kn = (u) => u.w.filter((w) => known(w.k)).length;

// ===== home: 8 modules, then units, with how many words you know =====
function hub() { busy(); const back = ALL.filter((w) => known(w.k) && due(w.k)).length;
  const o = G.over(`<h2>All my French words</h2><p class="sub">Every word from your 57 units, five at a time. Start with Module 1, then 2, but nothing's locked. A word counts as known once you've written it.</p>${back ? `<p class="labbar"><button class="btn y" id="fwr">${back} word${back > 1 ? 's' : ''} ready to come back</button></p>` : ''}
    <div class="fwm">${DATA.M.map((name, i) => { const us = UNITS.filter((u) => u.m === i + 1), ks = [...new Set(us.flatMap((u) => u.w.map((w) => w.k)))], k = ks.filter(known).length; return `<button data-m="${i + 1}"><b>Module ${i + 1}</b><i>${k} of ${ks.length}</i><small>${esc(name)}</small><em><u style="width:${Math.round(k / ks.length * 100)}%"></u></em></button>`; }).join('')}</div>
    <p class="labbar"><button class="btn alt" id="fwt">Timer: ${F().timer === 'off' ? 'off' : F().timer + ' seconds'}</button> <button class="btn alt" id="fwx">Close</button></p>`); o.scrollTop = 0;
  o.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => mod(+b.dataset.m))); const r = o.querySelector('#fwr'); if (r) r.onclick = () => review();
  o.querySelector('#fwt').onclick = () => { const L = ['5', '8', '12', 'off'], f = F(); f.timer = L[(L.indexOf(f.timer) + 1) % L.length]; G.save(); hub(); }; o.querySelector('#fwx').onclick = G.close; return o; }
function mod(m) { busy(); const us = UNITS.filter((u) => u.m === m);
  const o = G.over(`<h2>Module ${m}</h2><p class="sub">${esc(DATA.M[m - 1])}</p><div class="fwm">${us.map((u) => `<button data-u="${u.n}"><b>Unit ${u.n}</b><i>${kn(u)} of ${u.w.length}</i><small>${esc(u.t)}</small><em><u style="width:${Math.round(kn(u) / u.w.length * 100)}%"></u></em></button>`).join('')}</div><p class="labbar"><button class="btn alt" id="fwb">All modules</button> <button class="btn alt" id="fwx">Close</button></p>`); o.scrollTop = 0;
  o.querySelectorAll('[data-u]').forEach((b) => (b.onclick = () => unit(+b.dataset.u))); o.querySelector('#fwb').onclick = hub; o.querySelector('#fwx').onclick = G.close; return o; }
// a unit: a few small sets, then a mix of the lot. Module 2 keeps its grammar, reading, building and speaking
function unit(n) { busy(); const u = unitOf(n); if (!u) return hub(); const S5 = sets(u), f2 = u.m === 2 && window.FR2 && FR2.U && FR2.U[n - 9] ? n - 9 : 0;
  const o = G.over(`<h2>Unit ${u.n}</h2><p class="sub">${esc(u.t)} · ${kn(u)} of ${u.w.length} known</p><div class="fwm">${S5.map((s, i) => { const k = s.filter((w) => known(w.k)).length; return `<button data-s="${i}"><b>Set ${i + 1}</b><i>${k} of ${s.length}</i><small>${esc(s.map((w) => w.fr.split(' / ')[0]).join(', '))}</small><em><u style="width:${Math.round(k / s.length * 100)}%"></u></em></button>`; }).join('')}
    <button data-mix><b>The mix</b><i>${u.w.length} words</i><small>Write every word in the unit, in any order</small></button>${f2 ? `<button data-f2><b>More Module 2</b><i></i><small>Grammar, reading, building sentences and speaking</small></button>` : ''}</div><p class="labbar"><button class="btn alt" id="fwb">Module ${u.m}</button> <button class="btn alt" id="fwx">Close</button></p>`); o.scrollTop = 0;
  o.querySelectorAll('[data-s]').forEach((b) => (b.onclick = () => learn(S5[+b.dataset.s], () => unit(n), `Unit ${n}, set ${+b.dataset.s + 1}`, `${n}_${b.dataset.s}`)));
  o.querySelector('[data-mix]').onclick = () => write(shuf(u.w.slice()), () => unit(n), `Unit ${n}: the mix`); const f = o.querySelector('[data-f2]'); if (f) f.onclick = () => FR2.unit(f2);
  o.querySelector('#fwb').onclick = () => mod(u.m); o.querySelector('#fwx').onclick = G.close; return o; }

// ===== the five steps for one small set =====
function learn(set, back, name, id) { busy(); let step = 1;
  const go = () => [listen, frEn, enFr, () => write(set.slice(), done, name)][step - 1]();
  const done = () => { F().sets[id] = 1; G.save(); back(); };
  const next = () => { step++; go(); };
  // 1. hear it, say it
  function listen() { const o = G.over(`<h2>${esc(name)}</h2>${dots(0, 4)}<p class="sub">Step 1 of 4: listen to each word and say it out loud.</p><div class="fwl">${set.map((w) => `<div><b lang="fr">${esc(w.fr)}</b><span>${esc(w.en)}</span>${hear(w.fr)}</div>`).join('')}</div><p class="labbar"><button class="btn" id="fwall">Play them all</button> <button class="btn y" id="fwn">I've said them all</button> <button class="btn alt" id="fwl">Leave</button></p>`); o.scrollTop = 0;
    o.querySelector('#fwall').onclick = () => set.forEach((w, i) => setTimeout(() => say(w.fr), i * 1800)); o.querySelector('#fwn').onclick = next; o.querySelector('#fwl').onclick = back; }
  // 2 and 3: see one side, say the other, then check. Saying is practice, so nothing is marked
  const flip = (fr2en) => () => { const L = shuf(set.slice()); let i = 0, again = [];
    const card = () => { const w = L[i]; if (!w) { if (again.length) { L.push(...again); again = []; return card(); } return next(); }
      const h = F().hooks[w.k], o = G.over(`<h2>${esc(name)}</h2>${dots(step - 1, 4)}<p class="sub">Step ${step} of 4: ${fr2en ? 'see the French, say the English' : 'see the English, say the French out loud, accents and all'}.</p><div class="fwbig" ${fr2en ? 'lang="fr"' : ''}>${esc(fr2en ? w.fr : w.en)}</div>${fr2en ? `<p class="fwsm">${hear(w.fr)}</p>` : ''}${h && !fr2en ? `<div class="fwhook">Your hook: ${esc(h)}</div>` : ''}<div class="fa"></div><p class="labbar"><button class="btn y" id="fws">Show me</button> <button class="btn alt" id="fwl">Leave</button></p>`);
      o.scrollTop = 0; o.querySelector('#fwl').onclick = back;
      o.querySelector('#fws').onclick = (e) => { e.target.remove(); if (!fr2en) say(w.fr); o.querySelector('.fa').innerHTML = `<div class="fwbig" style="font-size:24px" ${fr2en ? '' : 'lang="fr"'}>${esc(fr2en ? w.en : w.fr)}</div>${fr2en ? '' : `<p class="fwsm">${hear(w.fr)}</p>`}<p class="labbar"><button class="btn" id="fwy">I got it</button> <button class="btn alt" id="fwno">Not yet</button></p>`;
        o.querySelector('#fwy').onclick = () => { i++; card(); }; o.querySelector('#fwno').onclick = () => { again.push(w); i++; card(); }; }; }; card(); };
  const frEn = flip(true), enFr = flip(false);
  go(); }

// ===== step 4: write it. The timer is a nudge, never a punishment. Misses get wiped and done again =====
function write(L, back, name) { busy(); const n0 = L.length, miss = new Map(); let i = 0, right = 0, round = 1, redo = [], t = null; const counted = new Set();
  const stop = () => { if (t) { clearInterval(t); t = null; } };
  const step = () => { stop(); const w = L[i];
    if (!w) { if (redo.length && round < 4) { round++; L = shuf(redo); redo = []; i = 0; return step(); } return end(); }
    const h = F().hooks[w.k], secs = F().timer === 'off' ? 0 : +F().timer * (both(w) ? 2 : 1);
    const o = G.over(`<h2>${esc(name)}</h2><p class="sub">${round > 1 ? 'Again, the ones that got away.' : 'Write the French, with le, la or l\' for nouns.'} ${i + 1} of ${L.length}</p><div class="fwbig">${esc(w.en)}</div>${(TWINS.get(w.k) || []).length ? `<p class="fwsm">Two French words can mean this. Either one is right.</p>` : ''}${both(w) ? '<p class="fwsm">Write both words.</p>' : ''}${h ? `<div class="fwhook">Your hook: ${esc(h)}</div>` : ''}${secs ? '<div class="fwtime"><u></u></div>' : ''}<div class="labin"><input class="frin" style="flex:1;min-width:200px" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" lang="fr" placeholder="Type it in French"><button class="btn" id="fwc">Check</button></div><p class="acc"></p><div class="fa"></div><p class="labbar"><button class="btn" id="fwn" style="display:none">Next</button> <button class="btn alt sm" id="fwl">Leave</button></p>`);
    o.scrollTop = 0; const inp = o.querySelector('input'), ck = o.querySelector('#fwc'), bar = o.querySelector('.fwtime'); accents(o.querySelector('.acc'), inp); o.querySelector('#fwl').onclick = () => { stop(); back(); };
    let t0 = 0, late = false;
    // the clock starts when the keyboard is up (when the box gets focus), not before
    const run = () => { if (!secs || t0) return; t0 = Date.now(); t = setInterval(() => { const u = (Date.now() - t0) / 1000 / secs; if (bar) bar.firstChild.style.width = Math.max(0, 100 - u * 100) + '%'; if (u >= 1 && !late) { late = true; bar && bar.classList.add('over'); stop(); } }, 100); };
    inp.addEventListener('focus', run); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') ck.click(); });
    if (!document.body.classList.contains('touch')) inp.focus();
    ck.onclick = () => { const m = mark(w, inp.value); if (!m) return; stop(); inp.disabled = ck.disabled = true; const first = !counted.has(w.k); counted.add(w.k);
      // right counts the first time only. Right but slow counts too, and comes round once more. A miss is seen again, never a punishment
      if (m.ok) { if (first) { right++; note(w, true); } if (late) redo.push(w); }
      else { if (first) note(w, false); redo.push(w); miss.set(w.k, (miss.get(w.k) || 0) + 1); }
      G.sfx(m.ok ? 'ok' : 'bad'); say(w.fr);
      const msg = m.ok ? (m.twin ? `Right too! This one's <b>${esc(w.fr)}</b>, and <b>${esc(m.twin.fr)}</b> means the same.` : m.accent ? `Yes. Watch the accent: <b>${esc(w.fr)}</b>` : 'Yes!') + (late ? ' A bit slow, so it comes round again.' : '')
        : m.article ? `You had the word. Learn it with its le or la: <b>${esc(w.fr)}</b>` : `It's <b>${esc(w.fr)}</b>.`;
      o.querySelector('.fa').innerHTML = `<div class="fb ${m.ok ? 'ok' : 'bad'}"><b>${msg}</b></div>`;
      const stubborn = !m.ok && ((miss.get(w.k) || 0) >= 2 || (S.fw[w.k] && S.fw[w.k].b >= 2)) && !F().hooks[w.k];
      if (stubborn) { o.querySelector('.fa').insertAdjacentHTML('beforeend', `<div class="fwhook"><b>How will you remember it?</b> A picture, a sound, a silly sentence. Yours shows up next time.<div class="labin" style="margin-top:6px"><input class="fwh" style="flex:1;min-width:180px" maxlength="120" placeholder="My hook for ${esc(w.fr.split(' / ')[0])}"><button class="btn sm" id="fwhs">Keep it</button></div></div>`);
        o.querySelector('#fwhs').onclick = () => { const v = o.querySelector('.fwh').value.trim(); if (v) { F().hooks[w.k] = v; G.save(); G.toast('Hook saved'); } o.querySelector('#fwhs').disabled = true; }; }
      const nb = o.querySelector('#fwn'); nb.style.display = ''; nb.onclick = () => { i++; step(); }; nb.focus({ preventScroll: true }); nb.scrollIntoView({ block: 'nearest' }); };
  };
  const end = () => { stop(); const p = n0 ? Math.round(right / n0 * 100) : 0, g = right ? (window.EARN ? EARN(Math.max(1, Math.round(right / 4))) : 1) : 0; if (g) S.gems += g; G.save(); G.sfx('build');
    const o = G.over(`<h2>${right} of ${n0} first time</h2><p>${p === 100 ? 'Parfait!' : p >= 70 ? 'Très bien.' : 'Pas mal. They\'ll stick with a few more goes.'} ${g ? `+${g} gem${g > 1 ? 's' : ''}.` : ''}</p>${miss.size ? `<div class="fb bad"><b>These come back tomorrow</b>${[...miss.keys()].map((k) => { const w = ALL.find((x) => x.k === k); return `<div class="why"><b>${esc(w.fr)}</b> = ${esc(w.en)}</div>`; }).join('')}</div>` : ''}<p class="labbar"><button class="btn y" id="fwb">Carry on</button></p>`); o.scrollTop = 0; o.querySelector('#fwb').onclick = back; };
  step(); }
// words you know, back on the day they're due
function review() { const L = shuf(ALL.filter((w) => known(w.k) && due(w.k))).slice(0, 12); if (!L.length) return hub(); write(L, hub, 'Words coming back'); }

// ===== the ways in: Madame Laurent (at home and on La Belle Île), the school on La Belle Île, and the Topics board =====
{ const l0 = G.TALK.laurent; G.TALK.laurent = (n) => { if (l0) l0(n); if (window.TEACH && TEACH.add) TEACH.add('All my French words', hub, true); }; }
if (window.EXT && G.WSC.fr) EXT.t.push((sc) => (sc === G.WSC.fr ? [{ t: 'door', o: { id: 'frw_school', x: 470, y: 400, name: 'L\'école: all my French words', go: hub } }] : []));
// the Topics board calls this once it's drawn (patch_frwords.py): a yellow button on the French row
function topics(o) { const row = [...o.querySelectorAll('.tp')].find((t) => (t.querySelector('.tph b') || {}).textContent === 'French'); if (!row || row.querySelector('.frwgo')) return; const box = row.querySelector('div[style]') || row; const b = document.createElement('button'); b.className = 'btn sm y frwgo'; b.textContent = 'Go here: all my French words (57 units)'; b.onclick = () => { G.close(); hub(); }; box.prepend(b); }
window.FRW = { hub, topics, mod, unit, learn, write, review, mark, known, UNITS, ALL, TWINS };
if (location.hash === '#frwords') setTimeout(hub, 1200);
})();
