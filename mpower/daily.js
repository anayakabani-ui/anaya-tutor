/* mPower daily 5s (26 Dec 2026, Salman Kabani). Year 10 only.
   After school on a school day, every subject you had that day gets 5 active minutes of practice before the fun parts open:
   the arcade, pets, fishing, wild islands and the rewards shelf. Lessons, walking about and talking are never locked.
   The timetable comes from your own tutor once you're signed in, holidays and week A/B included. It's never in a file. If the tutor has
   nothing to say about a day, the small setup card in your own save (S.daily) is used, and if that's empty too, nothing locks.
   No lock on days off, holidays, school at home days or after 9 pm. cloud.js's own locks (prayer times, school at home) always win.
   One check for everything: DAILY.shut(what) gives '' or the friendly reason. Testing: ?day=2026-12-29T15:30 sets this file's clock.
   Later questions: ideas you've been taught come back after about 1, 3, 7 and 21 days. Add more to LATER below. */
(() => {
const G = window.__G; if (!G || window.Y7) return;
const S = G.S, $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pick = (a) => a[Math.floor(Math.random() * a.length)], shuf = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((q) => q[1]);
const NEED = 300, IDLE = 40000, LATE = 21; // 5 minutes each, idle after 40 s, nothing after 9 pm
const SUBS = ['Maths', 'English', 'Biology', 'Chemistry', 'Physics', 'Geography', 'Business', 'French', 'DT'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WHAT = { arcade: 'the arcade', pets: 'your pets', fish: 'fishing', wild: 'the wild islands', mom: 'the real-life shelf' };

// ===== the clock: the real one, or the one ?day= sets for testing =====
const OFF = (() => { const m = /[?&]day=([0-9T:-]+)/.exec(location.search); const t = m ? Date.parse(decodeURIComponent(m[1])) : NaN; return isNaN(t) ? 0 : t - Date.now(); })();
const now = () => Date.now() + OFF;
const pad = (n) => String(n).padStart(2, '0'), dkey = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const dnum = (k) => Math.round(Date.parse(k + 'T12:00:00Z') / 864e5 - .5);

// ===== the save. Seconds are kept per day, per subject, per device, and added up, because the online join keeps the bigger number =====
const D = () => { const d = S.daily = S.daily || {}; d.sets = d.sets || {}; d.t = d.t || {}; d.treat = d.treat || {}; d.later = d.later || {}; return d; };
const DEV = (() => { try { const s = JSON.parse(localStorage.getItem(window.MPSYNC || 'mpower.sync')); if (s && s.dev) return 'd' + s.dev; } catch (e) {} let k = localStorage.getItem('mpower.daily.dev'); if (!k) { k = 'd' + Math.random().toString(36).slice(2, 10); try { localStorage.setItem('mpower.daily.dev', k); } catch (e) {} } return k; })();
// the setup is saved under its own version number, so two devices can never mix two timetables up. The newest wins
function setup() { const v = Object.keys(D().sets).map(Number).filter((n) => n > 0).sort((a, b) => b - a)[0]; if (!v) return null; try { const c = JSON.parse(D().sets[v]); return c && c.d ? c : null; } catch (e) { return null; } }
function saveSetup(c) { const d = D(), v = Math.max(Date.now(), ...Object.keys(d.sets).map(Number).filter((n) => n > 0).map((n) => n + 1)); d.sets[v] = JSON.stringify(c); G.save(); }
const secs = (day, sub) => { const t = D().t[day] || {}; let n = 0; for (const dev in t) n += Math.max(0, +(t[dev] || {})[sub] || 0); return n; };
function add(sub, n) { const d = D(), k = dkey(now()), t = d.t[k] = d.t[k] || {}, m = t[DEV] = t[DEV] || {}; m[sub] = (m[sub] || 0) + n; }
// tidy away days older than a month. Day keys are dates, so if the join brings one back it's still that old day, never today
function prune() { const d = D(), today = dnum(dkey(now())); for (const k of Object.keys(d.t)) if (today - dnum(k) > 31) delete d.t[k]; for (const k of Object.keys(d.treat)) if (today - dnum(k) > 62) delete d.treat[k];
  const v = Object.keys(d.sets).map(Number).sort((a, b) => b - a); for (const k of v.slice(3)) delete d.sets[k]; }

// ===== the timetable from the tutor (29 Dec). cloud.js hears it once you're signed in, and it's kept on this device for when there's no internet =====
const TK = 'mpower.tt', NAME = [[/math/i, 'Maths'], [/english|literature/i, 'English'], [/bio/i, 'Biology'], [/chem/i, 'Chemistry'], [/physics/i, 'Physics'], [/geog/i, 'Geography'], [/business/i, 'Business'], [/french/i, 'French'], [/design|\bd\s*&?\s*t\b|product/i, 'DT']];
// clubs and after-school time (ECAs, library) aren't lessons and don't push back when the Daily 5s open (Salman 2 Jan: the 3:15 clubs are mostly his sister's, he's in the library)
const NOT = /^(unscheduled|free|break|lunch|recess|registration|reg)$|\b(ecas?|clubs?|library|after ?school)\b/i, subName = (n) => (NAME.find(([r]) => r.test(n)) || [])[1] || '';
let TT = (() => { try { return JSON.parse(localStorage.getItem(TK)) || null; } catch (e) { return null; } })();
const iso = (n) => new Date(n * 864e5 + 432e5).toISOString().slice(0, 10);
function fromTutor(t) { if (!t || !/^\d{4}-\d\d-\d\d$/.test(t.today || '') || !t.school || typeof t.school !== 'object' || Array.isArray(t.school)) return;
  const real = (L) => Array.isArray(L) && L.some((l) => l && String(l.subject || '').trim());
  if (!Object.values(t.school).some(real) && !(TT && TT.seen)) return; // never had a lesson in it: no timetable in the tutor yet
  const a = dnum(t.today), days = (TT && TT.days) || {}, clock = (v) => /^\d\d:\d\d$/.test(v || '') ? v : '';
  for (let k = a; k < a + 14; k++) { const L = (Array.isArray(t.school[iso(k)]) ? t.school[iso(k)] : []).filter((l) => l && String(l.subject || '').trim() && !NOT.test(String(l.subject).trim()));
    days[iso(k)] = L.length ? { s: SUBS.filter((x) => L.some((l) => subName(l.subject) === x)), end: L.map((l) => clock(l.end)).sort().pop() || '', no: [...new Set(L.filter((l) => !subName(l.subject)).map((l) => String(l.subject).trim()))] } : 0; }
  for (const k in days) if (a - dnum(k) > 62 || dnum(k) >= a + 14) delete days[k];
  TT = { seen: 1, at: t.today, days }; try { localStorage.setItem(TK, JSON.stringify(TT)); } catch (e) { /* full, it comes again next time */ } was = ''; }
// undefined = the tutor hasn't said anything about that day, so your own card counts. 0 = no school
const tutorDay = (k) => TT && TT.days ? TT.days[k] : undefined;
const linked = () => tutorDay(dkey(now())) !== undefined;

// ===== cloud.js wins: while one of its screens is up, this shows nothing and counts nothing =====
const cloudLock = () => { try { return !!(window.__MP && __MP.locked && __MP.locked()); } catch (e) { return false; } };
const atHome = () => { try { return !!(window.__MP && __MP.home && __MP.home(now())); } catch (e) { return false; } };

// ===== where today stands =====
function state() {
  const ms = now(), d = new Date(ms), day = dkey(ms), T = tutorDay(day), c = T === undefined ? setup() : { end: (T && T.end) || (setup() || {}).end }; if (!c) return { mode: 'none' };
  const subs = T === undefined ? (c.d[d.getDay()] || []).filter((s) => SUBS.includes(s)) : T ? T.s : [];
  if (!subs.length) return { mode: 'off', day };
  if (c.off && day < c.off) return { mode: 'holiday', day, subs };
  const [h, m] = String(c.end || '15:00').split(':').map(Number), mins = d.getHours() * 60 + d.getMinutes();
  const left = subs.filter((s) => secs(day, s) < NEED), base = { day, subs, left };
  if (atHome()) return { ...base, mode: 'home' };
  if (mins < h * 60 + (m || 0)) return { ...base, mode: 'school' };
  if (d.getHours() >= LATE) return { ...base, mode: 'late' };
  return { ...base, mode: left.length ? 'due' : 'done' };
}
const list = (a) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const mins = (s) => { const l = Math.max(0, NEED - s); return l >= 60 ? Math.ceil(l / 60) + ' min' : Math.ceil(l) + ' s'; };
function shut(what) { if (cloudLock()) return ''; const s = state(); if (s.mode !== 'due') return '';
  return `${WHAT[what] ? WHAT[what][0].toUpperCase() + WHAT[what].slice(1) : 'That'} opens once today's daily 5s are done. Still to go: ${list(s.left.map((x) => `${x} (${mins(secs(s.day, x))})`))}.`; }

// ===== what to practise: two or three different things a subject, a different mix each day =====
const PLACE = { theory: 'DT', svolt: 'Physics', sfair: 'Physics', power: 'Physics', sburger: 'Chemistry', sgreen: 'Biology', clinic: 'Biology', mdraw: 'Maths', hotel: 'Maths', library: 'English', rest: 'Business', fire: 'Physics', theatre: 'English', school: 'Maths' };
const JOB = { desk: 'French', shelve: 'Maths', burn: 'Chemistry', split: 'Chemistry', exting: 'Chemistry', ladder: 'Maths', lights: 'Physics', tickets: 'Maths', acid: 'Chemistry', wave: 'Physics' };
const jobSub = (L) => L ? JOB[L.id] || (L.place ? PLACE[L.place] : 'DT') || null : null;
const bank = (sub) => (window.QB && QB.BANK && QB.BANK[sub]) || { gen: [], sets: [] };
const subOf = (id) => { if (window.QB && QB.subOf) { const s = QB.subOf(id); if (s) return s === 'English Lit' ? 'English' : s; } return null; };
function things(sub) { const B = bank(sub), sites = (G.ALLSITES ? G.ALLSITES() : []), out = [];
  for (const id of B.gen || []) { const s = sites.find((x) => x.id === id); if (s) out.push({ k: 'site', t: s.name, go: () => G.labGame(id) }); }
  for (const id of B.sets || []) { const s = window.TEACH && TEACH.SETS && TEACH.SETS[id]; if (s) out.push({ k: 'set', t: s.n, go: () => TEACH.show(id, 0) }); }
  if (window.LAB) for (const L of LAB.LABS) if (jobSub(L) === sub) out.push({ k: 'lab', t: L.n, go: () => LAB.run(L.id) });
  if (sub === 'French' && window.FR2) out.push({ k: 'fr2', t: 'French units', go: () => FR2.hub() });
  if (sub === 'French' && window.FRW) out.push({ k: 'fr2', t: 'All my French words', go: () => FRW.hub() });
  // the same three all day, a new mix tomorrow, and never three of the same kind if there's a choice
  let seed = dnum(dkey(now())) * 7 + SUBS.indexOf(sub); const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const mixd = out.map((o) => [r(), o]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const got = []; for (const k of ['lab', 'site', 'set', 'fr2']) { const o = mixd.find((x) => x.k === k && !got.includes(x)); if (o && got.length < 3) got.push(o); } for (const o of mixd) if (got.length < 3 && !got.includes(o)) got.push(o); return got; }

// ===== which subject you're doing right now: set when a lesson opens, wherever it was opened from =====
let cur = null, last = now(), was = '';
['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((e) => addEventListener(e, () => { last = now(); }, { capture: true, passive: true }));
const open = () => G.mode !== 'walk' || (() => { const h = $('#ho'); return !!h && getComputedStyle(h).display !== 'none'; })();
const wrap = (o, k, sub) => { if (!o || typeof o[k] !== 'function') return; const f = o[k]; o[k] = function () { const s = typeof sub === 'function' ? sub.apply(this, arguments) : sub; if (s) cur = s; return f.apply(this, arguments); }; };
wrap(window.TEACH, 'show', (id) => subOf(id)); ['hub', 'unit', 'words', 'read', 'build', 'sayIt'].forEach((k) => wrap(window.FR2, k, 'French'));
wrap(G, 'labGame', (id) => subOf(id)); wrap(window.POEMS, 'shelf', 'English');
function sense() { // the ones opened from inside the game's own code: a lab job, a building site, the kitchen, the French café
  if (window.LABNOW && window.LAB) { const L = LAB.LABS.find((l) => l.id === window.LABNOW); window.LABNOW = null; if (L) cur = jobSub(L); }
  if (!cur && G.mode === 'over') { const n = (G.scene.spots || []).find((s) => /^sci:/.test(s.id) && Math.hypot(s.x - G.P.x, s.y - G.P.y) < 90); if (n) cur = subOf(n.id.slice(4)); }
  if (!cur && G.K) cur = 'Maths'; if (!cur && G.FO) cur = 'French';
  if (!cur && (G.mode === 'over' || G.mode === 'dlg')) { const id = G.scene && G.scene.id; if (id === 'omam' || id === 'poems' || id === 'farm' || id === 'wip_farm') cur = 'English'; if (id === 'fr') cur = 'French'; } }
setInterval(() => { sense(); if (!open()) { cur = null; return; }
  if (!cur || cloudLock() || document.hidden || now() - last > IDLE) return;
  const s = state(), before = s.subs && s.subs.includes(cur) && secs(s.day, cur) < NEED; add(cur, 1);
  if (before && secs(s.day, cur) >= NEED) done1(cur); }, 1000);
setInterval(() => { prune(); G.save(); }, 30000);
function done1(sub) { G.sfx('build'); G.toast(`${sub}: 5 minutes done!`); const s = state(); if (s.mode === 'done' && !D().treat[s.day]) treat(s); paint(); }
function treat(s) { const d = D(); d.treat[s.day] = 1; const g = window.EARN ? EARN(15) : 15; if (g) S.gems += g; G.save(); try { G.confetti(); } catch (e) {} setTimeout(() => G.toast(`Daily 5s done! +${g} gems. Everything's open`), 700); }
const streak = () => { const t = D().treat, c = setup() || { d: {} }; let n = 0, gap = 0, k = dnum(dkey(now())); if (!t[dkey(now())]) k--; for (; ; k--) { const day = new Date(k * 864e5).toISOString().slice(0, 10), ms = Date.parse(day + 'T12:00:00'); if (t[day]) { n++; gap = 0; } else if (tutorDay(day) !== undefined ? !tutorDay(day) || !tutorDay(day).s.length : !((c.d || {})[new Date(ms).getDay()] || []).length && ++gap < 7) continue; /* a day off doesn't break it */ else break; if (n > 60) break; } return n; };

// ===== the sunflower: a petal for every subject done today, and it grows taller every day in a row =====
function flower(s) { const n = s.subs ? s.subs.length : 0, d = s.subs ? s.subs.filter((x) => secs(s.day, x) >= NEED).length : 0, h = 30 + Math.min(10, streak()) * 5, cx = 60, cy = 104 - h, P = [];
  for (let i = 0; i < Math.max(1, n); i++) { const a = i / Math.max(1, n) * 6.283 - 1.571, x = cx + Math.cos(a) * 15, y = cy + Math.sin(a) * 15; P.push(`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="11" ry="6" transform="rotate(${(a * 57.3).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${i < d ? '#FFCB05' : '#E4D7ED'}"/>`); }
  return `<svg class="dyf" viewBox="0 0 120 112" aria-hidden="true"><rect x="57" y="${cy}" width="6" height="${104 - cy}" rx="3" fill="#5FAE45"/><ellipse cx="46" cy="${(cy + 104) / 2 + 8}" rx="12" ry="5" fill="#8FD16A" transform="rotate(-30 46 ${(cy + 104) / 2 + 8})"/>${P.join('')}<circle cx="${cx}" cy="${cy}" r="10" fill="#9b6a43"/><rect x="34" y="102" width="52" height="10" rx="5" fill="#c08552"/></svg>`; }

const css = document.createElement('style');
css.textContent = `#dypill{position:fixed;left:50%;top:calc(max(10px,env(safe-area-inset-top)) + 54px);transform:translateX(-50%);z-index:25;display:none;align-items:center;gap:8px;border:0;border-radius:16px;background:#6E2585;color:#fff;font:700 15px Flex,Segoe UI,sans-serif;padding:8px 14px;box-shadow:0 4px 12px rgba(42,20,56,.3);cursor:pointer;max-width:calc(100vw - 180px)}
#dypill i{display:inline-block;width:10px;height:10px;border-radius:50%;background:rgba(255,255,255,.35)}#dypill i.on{background:#FFCB05}
.dyh{display:flex;gap:14px;align-items:center}.dyh h2{margin:0}.dyf{width:96px;height:90px;flex:none}
.dyl{display:grid;gap:10px;margin:12px 0}.dyl>div{background:var(--pl);border-radius:16px;padding:10px 14px}.dyl b{color:var(--p)}.dyl .ok{background:var(--ok)}
.dyl em{display:block;height:10px;border-radius:10px;background:var(--pm);overflow:hidden;margin:6px 0}.dyl u{display:block;height:100%;background:var(--y);border-radius:10px}
.dyl .rowb{display:flex;flex-wrap:wrap;gap:6px}.dyl .rowb .btn{margin:0}
.dyset{display:grid;gap:8px;margin:10px 0}.dyset>div{display:flex;flex-wrap:wrap;gap:5px;align-items:center}.dyset>div>b{width:44px;color:var(--p)}
.dyset button{border:0;border-radius:10px;padding:6px 10px;font:600 14px Flex,Segoe UI,sans-serif;background:var(--pl);color:var(--pd);cursor:pointer}.dyset button.on{background:var(--p);color:#fff}
.dyrow{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:10px 0}.dyrow input{font:600 16px Flex,Segoe UI,sans-serif;padding:7px 10px;border-radius:10px;border:2px solid var(--pm)}
.dyq{display:grid;gap:8px;margin:12px 0}.dyq .btn{margin:0;text-align:left;justify-content:flex-start}.dyidea{background:var(--pl);border-radius:16px;padding:12px 14px;margin:10px 0;line-height:1.45}`;
document.head.appendChild(css);
const pill = document.createElement('button'); pill.id = 'dypill'; pill.onclick = () => card(); document.body.appendChild(pill);

// ===== the card with today's subjects =====
function card() {
  const s = state(); if (s.mode === 'none') return setupCard();
  const head = { off: 'No school today, so nothing to do. Enjoy it.', holiday: 'Holidays! Nothing to do until school starts again.', school: 'Your daily 5s open after school. Nothing is locked until then.', late: "It's after 9, so nothing's locked. Go to bed!", home: "School at home today, so there's no lock.", due: `Five active minutes for each subject you had today. ${s.left ? s.left.length : 0} to go, then the fun stuff opens.`, done: 'All done for today. Everything is open.' }[s.mode];
  const rows = (s.subs || []).map((x) => { const t = secs(s.day, x), ok = t >= NEED, th = ok ? [] : things(x);
    return `<div class="${ok ? 'ok' : ''}"><b>${esc(x)}</b> ${ok ? '· done' : `· ${mins(t)} to go`}<em><u style="width:${Math.min(100, t / NEED * 100).toFixed(0)}%"></u></em>${ok ? '' : `<div class="rowb">${th.map((o, i) => `<button class="btn sm ${i ? 'alt' : 'y'}" data-s="${esc(x)}" data-i="${i}">${esc(o.t)}</button>`).join('')}</div>`}</div>`; }).join('');
  const due = laterDue();
  const el = G.over(`<div class="dyh">${flower(s)}<div><h2>Daily 5s</h2><p class="sub">${head}${streak() > 1 ? ` ${streak()} school days in a row.` : ''}</p></div></div><div class="dyl">${rows}</div>${due.length ? `<p><button class="btn" data-later>Look back: ${due.length} quick ${due.length === 1 ? 'question' : 'questions'}</button></p>` : ''}<p class="labbar"><button class="btn alt" data-set>${linked() ? 'My timetable' : 'Change my week'}</button> <button class="btn alt" data-x>Close</button></p>`);
  el.querySelectorAll('[data-s]').forEach((b) => (b.onclick = () => { const o = things(b.dataset.s)[+b.dataset.i]; if (!o) return; G.close(); cur = b.dataset.s; setTimeout(() => { cur = b.dataset.s; o.go(); }, 30); }));
  const L = el.querySelector('[data-later]'); if (L) L.onclick = () => later(due[0]);
  el.querySelector('[data-set]').onclick = setupCard; el.querySelector('[data-x]').onclick = G.close; return el;
}
// ===== with the tutor linked, the timetable is only shown here. It's changed in the tutor =====
function tutorCard() { const a = dnum(dkey(now())), rows = [];
  for (let k = a; k < a + 14 && rows.length < 5; k++) { const t = tutorDay(iso(k)); if (!t) continue; const d = new Date(iso(k) + 'T12:00:00');
    rows.push(`<div><b>${k === a ? 'Today' : `${DAYS[d.getDay()]} ${d.getDate()} ${d.toLocaleDateString('en-GB', { month: 'short' })}`}</b> ${t.s.length ? esc(t.s.join(', ')) : 'Nothing to practise'}${t.no.length ? `<br><small>Not in the game: ${esc(t.no.join(', '))}</small>` : ''}${t.end ? `<br><small>Opens after ${esc(t.end)}</small>` : ''}</div>`); }
  const el = G.over(`<h2>Your daily 5s</h2><p class="sub">Your subjects come straight from the timetable in your tutor, holidays included. If a day looks wrong, change it in the tutor and it'll update here.</p><div class="dyl">${rows.join('') || '<p>No school in the next two weeks.</p>'}</div><p class="labbar"><button class="btn alt" id="dyx">Close</button></p>`);
  el.querySelector('#dyx').onclick = G.close; return el; }
// ===== the setup card: which subjects each day, when school ends, and holidays. Only used without the tutor =====
function setupCard() { if (linked()) return tutorCard(); const c = setup() || { d: {}, end: '15:00', off: '' }, w = JSON.parse(JSON.stringify(c.d || {}));
  const el = G.over(`<h2>Your daily 5s</h2><p class="sub">Tap the subjects you have on each day. After school, each one needs 5 minutes of practice before the arcade, pets, fishing, wild islands and the real-life shelf open. A day with nothing ticked is a day off. This stays in your own save.</p>
    <div class="dyset">${[0, 1, 2, 3, 4, 5, 6].map((d) => `<div><b>${DAYS[d]}</b>${SUBS.map((x) => `<button data-d="${d}" data-s="${x}" class="${(w[d] || []).includes(x) ? 'on' : ''}">${x}</button>`).join('')}</div>`).join('')}</div>
    <div class="dyrow"><label>School ends at <input type="time" id="dyend" value="${esc(c.end || '15:00')}"></label></div>
    <div class="dyrow"><label>No school until <input type="date" id="dyoff" value="${esc(c.off || '')}"></label><button class="btn sm alt" id="dyoffx">Clear</button></div>
    <p class="labbar"><button class="btn" id="dyok">Save</button> <button class="btn alt" id="dyx">Cancel</button></p>`);
  el.querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => { const d = b.dataset.d, a = w[d] = w[d] || [], i = a.indexOf(b.dataset.s); if (i < 0) a.push(b.dataset.s); else a.splice(i, 1); b.classList.toggle('on', i < 0); }));
  el.querySelector('#dyoffx').onclick = () => { el.querySelector('#dyoff').value = ''; };
  el.querySelector('#dyok').onclick = () => { const end = el.querySelector('#dyend').value || '15:00', off = el.querySelector('#dyoff').value || ''; for (const k in w) w[k] = SUBS.filter((x) => w[k].includes(x)); saveSetup({ d: w, end, off }); D().nudged = 1; G.save(); G.toast('Saved your week'); G.close(); paint(); };
  el.querySelector('#dyx').onclick = G.close; return el; }
// one friendly nudge, once, until it's set up
let nT = 0;
setInterval(() => { if (linked() || setup() || D().nudged || G.mode !== 'walk' || cloudLock()) return; if (++nT < 30) return; D().nudged = 1; G.save();
  const el = G.over(`<h2>Daily 5s</h2><p>Want the game to help with five minutes of each subject after school? Tell it which subjects you have on which days. Until you do, nothing's locked.</p><p class="labbar"><button class="btn y" id="dygo">Set it up</button> <button class="btn alt" id="dyno">Not now</button></p><p class="sub">You can always do it later in Settings.</p>`);
  el.querySelector('#dygo').onclick = setupCard; el.querySelector('#dyno').onclick = G.close; }, 1000);

// ===== the lock: one check, a friendly card, and a button straight to the next subject =====
function block(what) { const r = shut(what); if (!r) return false; const s = state(), nx = s.left[0], o = nx && things(nx)[0];
  const el = G.over(`<h2>Daily 5s first</h2><p>${esc(r)}</p><p class="labbar">${o ? `<button class="btn y" data-n>Next: ${esc(nx)}</button> ` : ''}<button class="btn alt" data-c>My daily 5s</button> <button class="btn alt" data-x>Close</button></p>`);
  const n = el.querySelector('[data-n]'); if (n) n.onclick = () => { G.close(); cur = nx; setTimeout(() => { cur = nx; o.go(); }, 30); };
  el.querySelector('[data-c]').onclick = card; el.querySelector('[data-x]').onclick = G.close; G.sfx('bad'); return true; }
const guard = (o, k, what, when) => { if (!o || typeof o[k] !== 'function') return; const f = o[k]; o[k] = function () { if ((!when || when.apply(this, arguments)) && block(what)) return; return f.apply(this, arguments); }; };
if (window.ARC) { guard(ARC, 'use', 'arcade', (id) => id !== 'ball' && ARC.A && ARC.A.open && ARC.A.open[id] && !(id === 'whack' && ARC.A.st === 4)); guard(ARC, 'intro', 'arcade'); }
if (window.PETS) ['visit', 'panel', 'ball', 'where'].forEach((k) => guard(PETS, k, 'pets'));
const wild = (id) => /^w_/.test(String(id || '')), wildScene = (sc) => !!sc && Object.keys(G.WSC).some((k) => wild(k) && G.WSC[k] === sc);
guard(G, 'flyTo', 'wild', wild); guard(G, 'arrive', 'wild', wild); guard(G, 'go', 'wild', (sc) => wildScene(sc) && G.scene !== sc);
if (window.ATLAS) guard(ATLAS, 'fly', 'wild', wild); if (window.WILD) guard(WILD, 'visit', 'wild');
addEventListener('click', (e) => { const b = e.target && e.target.closest && e.target.closest('#atlas .ai'); if (!b || !wild(b.dataset.i) || !shut('wild')) return; e.stopPropagation(); e.preventDefault(); const f = $('#atlas .fly'); G.sfx('bad'); if (f) { f.textContent = 'Wild islands open once your daily 5s are done.'; f.classList.remove('ask'); } else G.toast('Wild islands open once your daily 5s are done'); }, true);

addEventListener('mptt', () => { fromTutor(window.MPTT); }); if (window.MPTT) fromTutor(window.MPTT);

// ===== the pill at the top: only while something's still to do =====
function paint() { const s = state(), show = s.mode === 'due' && G.mode === 'walk' && !cloudLock() && !document.body.classList.contains('atl');
  if (!show) { if (pill.style.display !== 'none') pill.style.display = 'none'; return; }
  const k = s.subs.map((x) => secs(s.day, x) >= NEED ? 1 : 0).join('') + s.left.length; if (k !== was) { was = k; pill.innerHTML = `<span>Daily 5s</span>${s.subs.map((x) => `<i class="${secs(s.day, x) >= NEED ? 'on' : ''}"></i>`).join('')}`; pill.setAttribute('aria-label', `Daily 5s: ${s.left.length} to go`); }
  pill.style.display = 'flex'; }
setInterval(paint, 700);

// ===================================================================== later questions
// One list: {idea, from: the job that taught it, card: which of its cards to show again, qs: [q, right, wrong, wrong, wrong]}. Only for jobs you've done.
const LATER = [
  { idea: 'amps', from: 'el_carts', card: 0, qs: [
    ['A wire carries 3 A. What does that mean, in carts?', '3 carts go past each point every second', 'Each cart is carrying 3 sparks', 'There are 3 carts in the whole wire', 'It hands over 3 sparks a second'],
    ['Two lamps in series. 0.5 A goes into the first one. How much comes out of the second?', '0.5 A, because carts never get used up', '0.25 A, because each lamp takes half', '0 A, because the lamps use it all', '1 A, because the two lamps add up'],
    ['2 A flows for 10 seconds. How many carts (coulombs) went past?', '20 C', '5 C', '12 C', '0.2 C'],
    ['A 3 A charger fills a phone faster than a 2 A one at the same volts. Why?', 'More carts reach the battery every second', 'Each cart carries more sparks', 'The carts go a longer way round', 'The phone has less to fill'] ] },
  { idea: 'volts', from: 'el_carts', card: 0, qs: [
    ['A battery says 9 V. What does that mean, in carts and sparks?', 'Each cart leaves it carrying 9 sparks', '9 carts leave it every second', 'It hands over 9 sparks every second', 'It lasts about 9 hours'],
    ['A cart with 6 sparks goes through two identical lamps in series. How many sparks does it leave at each lamp?', '3', '6', '12', '2'],
    ['5 C of charge goes through a lamp with 4 V across it. How much energy did the lamp get?', '20 J', '1.25 J', '9 J', '0.8 J'] ] },
  { idea: 'ohms', from: 'el_tunnel', card: 0, qs: [
    ['Same battery, but you swap in a resistor with twice the ohms. What happens to the current?', 'It halves: fewer carts squeeze through each second', 'It doubles', 'It stays the same, the battery decides', 'It stops completely'],
    ['12 V across a 4 Ω resistor. What current flows?', '3 A', '48 A', '8 A', '0.33 A'],
    ['A lamp has 0.5 A through it and 6 V across it. What is its resistance?', '12 Ω', '3 Ω', '6.5 Ω', '0.083 Ω'] ] },
  { idea: 'watts', from: 'el_watts', card: 0, qs: [
    ['A lamp says 60 W. What does that mean, in sparks?', 'It hands over 60 sparks (joules) every second', '60 carts go through it every second', 'Each cart drops 60 sparks in it', 'It uses 60 joules in total'],
    ['2 A flows at 12 V. What is the power?', '24 W', '6 W', '14 W', '0.17 W'],
    ['A 1000 W kettle runs for 2 minutes. How much energy does it hand over?', '120 000 J', '2000 J', '1120 J', '8.3 J'],
    ['A 2000 W hairdryer for 1 minute, or a 100 W lamp for 10 minutes. Which hands over more energy?', 'The hairdryer: 120 000 J against 60 000 J', 'The lamp, because it runs for longer', 'They hand over the same', 'You can\'t tell without the volts'] ] },
];
const GAPS = [1, 3, 7, 21];
function laterDue() { const today = dnum(dkey(now())), labs = ((S.ho || {}).lab) || {}, out = [];
  for (const L of LATER) { if (!labs[L.from]) continue; const r = D().later[L.idea] = D().later[L.idea] || {}; if (!r.t0) { r.t0 = today; G.save(); }
    const due = (r.lw || 0) >= (r.lr || 0) && r.lw ? r.lw + 1 : r.lr ? r.lr + GAPS[Math.min(GAPS.length - 1, r.r || 0)] : r.t0 + 1; if (today >= due) out.push(L); }
  return out; }
function later(L) { if (!L) return card(); const r = D().later[L.idea], fresh = L.qs.filter((x, i) => i !== r.lq), q = pick(fresh.length ? fresh : L.qs), o = shuf(q.slice(1)); r.lq = L.qs.indexOf(q); cur = 'Physics';
  const el = G.over(`<h2>Look back</h2><p class="sub">Something from the Spark Train, a few days on. What does it really mean?</p><p><b>${esc(q[0])}</b></p><div class="dyq">${o.map((x, i) => `<button class="btn" data-i="${i}">${esc(x)}</button>`).join('')}</div>`);
  el.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => { const ok = o[+b.dataset.i] === q[1], today = dnum(dkey(now())), job = window.LAB && LAB.LABS.find((l) => l.id === L.from), c = job && job.cards && job.cards[L.card];
    if (ok) { r.r = (r.r || 0) + 1; r.lr = Math.max(r.lr || 0, today); G.sfx('ok'); } else { r.w = (r.w || 0) + 1; r.lw = Math.max(r.lw || 0, today); G.sfx('bad'); } G.save();
    const more = laterDue();
    const e2 = G.over(`<h2>${ok ? 'Yes!' : 'Not quite'}</h2><p>${ok ? '' : `It's <b>${esc(q[1])}</b>.`}</p>${!ok && c ? `<div class="dyidea"><b>${esc(c.h || '')}</b><br>${c.idea || ''}${c.why ? `<br><small>${c.why}</small>` : ''}</div><p class="sub">This one comes back tomorrow.</p>` : `<p class="sub">See you again in a few days.</p>`}<p class="labbar">${more.length ? '<button class="btn y" data-m>Next one</button> ' : ''}<button class="btn alt" data-b>Back to my daily 5s</button></p>`);
    const m = e2.querySelector('[data-m]'); if (m) m.onclick = () => later(more[0]); e2.querySelector('[data-b]').onclick = card; })); return el; }

// on('French'): a lesson from another file says what you're doing, so its time counts (frwords.js uses it)
window.DAILY = { shut, block, state, card, setup: setupCard, secs, LATER, laterDue, now, get cur() { return cur; }, on(s) { if (SUBS.includes(s)) cur = s; }, things, jobSub };
})();
