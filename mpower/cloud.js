// mPower's cloud side (2026-12-22, Salman Kabani): your save shared between
// phone and laptop, and School at home (warm-up, get ready, calm work screen).
// Loaded after the game. Everything it needs from the game is on window.__G.
(() => {
const G = window.__G, S = G.S, $ = (s, r = document) => r.querySelector(s);
const SAVE = window.MPSAVE || 'mpower.v1', SYNC = window.MPSYNC || 'mpower.sync', DOC = window.MPDOC || 'save';
const get = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } };
let sync = get(SYNC) || { at: 0, dirty: false };
if (!sync.dev) { sync.dev = Math.random().toString(36).slice(2, 10); put(SYNC, sync); }
let fresh = !localStorage.getItem(SAVE);         // nothing played here yet
let FB = null, uid = '', stops = [], pushT = null, school = {};

// ---------------------------------------------------------------- the save
const OWN = ['ui', 'shift', 'music', 'frMute'];  // stays on each device
const pack = () => { const o = {}; Object.keys(S).sort().forEach((k) => { if (!OWN.includes(k)) o[k] = S[k]; }); return JSON.stringify(o); };
let last = sync.dirty || !sync.at ? '' : pack();

// Both devices were played apart: keep the best of both, lose nothing.
function merge(a, b) {
  if (a === undefined || a === null) return b;
  if (b === undefined || b === null) return a;
  if (typeof a === 'number' && typeof b === 'number') return Math.max(a, b);
  if (typeof a === 'boolean' && typeof b === 'boolean') return a || b;
  if (Array.isArray(a) && Array.isArray(b)) {
    const seen = new Set(), out = [];
    a.concat(b).forEach((x) => { const k = JSON.stringify(x); if (!seen.has(k)) { seen.add(k); out.push(x); } });
    return out;
  }
  if (typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
    const out = {};
    new Set(Object.keys(a).concat(Object.keys(b))).forEach((k) => { out[k] = merge(a[k], b[k]); });
    return out;
  }
  return a === '' || a === 'none' ? b : a;
}

// The save changes in place. Pets, the arcade, the story and others hold on to their own part of it from when the game
// opened, so swapping that part for a new one left them writing to a copy nobody saves, and what you did next was lost.
const plain = (x) => x && typeof x === 'object' && !Array.isArray(x);
function pour(t, s, deep) {
  Object.keys(t).forEach((k) => { if (!(k in s)) { if (plain(t[k]) && deep < 2) pour(t[k], {}, deep + 1); else if (deep !== 1) delete t[k]; } });
  Object.keys(s).forEach((k) => {
    if (plain(t[k]) && plain(s[k])) pour(t[k], s[k], deep + 1);
    else if (Array.isArray(t[k]) && Array.isArray(s[k])) t[k].splice(0, t[k].length, ...s[k]);
    else t[k] = s[k];
  });
}
function adopt(data) {
  const own = {}; OWN.forEach((k) => { if (k in S) { own[k] = S[k]; delete S[k]; } });
  const d = { ...data }; OWN.forEach((k) => { delete d[k]; });
  pour(S, d, 0); Object.assign(S, own);
  put(SAVE, S);
  fresh = false;
}

window.__saved = () => {                         // the game calls this on every save
  if (pack() === last) return;
  if (!sync.dirty) { sync.dirty = true; put(SYNC, sync); }
  if (FB) { clearTimeout(pushT); pushT = setTimeout(push, 4000); }
};

// Marked as sent only once the cloud has said yes, so a save made with no
// internet is never forgotten. Before sending, look at what's up there: if
// the other device got in first, the two are put together.
let busy = false, again = false, sending = 0, leaving = false, failed = false;
const swap = (db, ref, make, F) => F.runTransaction(db, async (t) => { const v = make(await t.get(ref)); if (v) t.set(ref, v); });
const UA = navigator.userAgent, BY = (/Edg/.test(UA) ? 'Edge' : /OPR/.test(UA) ? 'Opera' : /SamsungBrowser/.test(UA) ? 'Samsung Internet' : /Firefox/.test(UA) ? 'Firefox' : /Chrome|CriOS/.test(UA) ? 'Chrome' : 'Safari') + (/iPhone|iPad/.test(UA) ? ' on an iPhone or iPad' : /Android/.test(UA) ? ' on a phone' : ' on a laptop');
const soon = (p) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('slow')), 15000))]);
async function push() {
  clearTimeout(pushT);
  if (!FB || navigator.onLine === false) return;
  if (busy) { again = true; return; }
  busy = true;
  const { F, db } = FB, me = uid;
  try {
    const ref = F.doc(db, 'users/' + me + '/mpower/' + DOC);
    let text = '', at = 0;
    // Look and write in one go, so if the other device saves at the same moment this one looks again first.
    // "at" only ever goes up, whatever this device's clock says: it's what decides which save is newer.
    await soon((F.swap || swap)(db, ref, (snap) => {
      const there = snap.exists() ? snap.data() : null;
      if (there) take(there);
      if (leaving) return null;
      text = pack();
      if (there && there.at === sync.at && there.v === 2 && text === there.data) { at = there.at; return null; }
      at = sending = Math.max(Date.now(), (sync.at || 0) + 1, there ? there.at + 1 : 0);
      return { data: text, at, v: 2, dev: sync.dev, by: BY };
    }, F));
    if (!leaving) {
      last = text;
      sync = { ...sync, at, v: 2, by: BY, dirty: pack() !== text, uid: me };
      again = again || sync.dirty;
    }
    failed = false;
  } catch (e) {
    failed = true;
    sync.dirty = true;                             // goes up with the next save, or when you're back online
  }
  busy = false; put(SYNC, sync);
  if (again) { again = false; pushT = setTimeout(push, 4000); }
  if (syncOpen()) drawSync();
}
window.addEventListener('online', () => { if (sync.dirty) setTimeout(push, 1500); });

// A few older copies stay on the device, in case a sync ever brings in something worse. One per half hour, five at most.
const BAK = SAVE + '.old';
function backUp() {
  const L = get(BAK) || [], now = Date.now();
  if (L.length && now - L[0].at < 18e5) return;
  try { localStorage.setItem(BAK, JSON.stringify([{ at: now, data: pack() }, ...L].slice(0, 5))); } catch (e) { try { localStorage.removeItem(BAK); } catch (e2) { /* fine */ } }
}

// Bring in a save from the cloud. Says true if this device has something to add.
function take(r) {
  if (!r.at || r.at === sync.at || r.at === sending) return sync.dirty;
  // Until 26 Dec "at" was only the clock, so a device whose clock was ahead ignored the other one. Anything from
  // then gets joined up with what's here, never dropped and never put on top.
  const linked = sync.at && sync.uid === uid && sync.v === 2 && r.v === 2;
  if (r.at < sync.at && linked) return sync.dirty; // an old one
  let theirs = null;
  try { theirs = JSON.parse(r.data); } catch (e) { return false; }
  if (fresh || (linked && !sync.dirty)) {
    const blank = fresh && window.Y7LOCK;
    if (!fresh) backUp();
    adopt(theirs);
    last = pack();
    sync = { ...sync, at: r.at, v: r.v, by: r.by, dirty: false, uid };
    if (blank) { put(SYNC, sync); leaving = true; location.reload(); return false; } // start the game again with the real save in it
  } else {
    backUp();
    adopt(merge(JSON.parse(pack()), theirs));
    sync = { ...sync, at: r.at, v: 2, by: r.by, dirty: true, uid };
  }
  put(SYNC, sync);
  return sync.dirty;
}
function saveCame(snap) {
  if (!snap.exists()) { if (!snap.metadata || !snap.metadata.fromCache) push(); return; }
  if (take(snap.data())) push();
  if (syncOpen()) drawSync();
}
document.addEventListener('visibilitychange', () => {
  if (sync.dirty || !document.hidden) push();
});
setInterval(() => { if (FB && failed && !document.hidden) push(); }, 60000);

// ---------------------------------------------------------------- signing in
window.addEventListener('mpcloud', (e) => {
  stops.forEach((f) => f()); stops = [];
  FB = e.detail; uid = FB ? FB.uid : ''; school = {};
  if (FB) {
    const at = (p) => FB.F.doc(FB.db, 'users/' + uid + '/' + p);
    stops.push(FB.F.onSnapshot(at('mpower/' + DOC), saveCame, () => {}));
    // the tutor already sends the next two weeks' lessons here (holidays, closures and week A/B worked out), for its own website
    if (!window.Y7LOCK && !window.Y7) stops.push(FB.F.onSnapshot(at('live/alldays'), (s) => { if (!s.exists()) return; try { const h = JSON.parse(s.data().data); window.MPTT = { today: h.today, school: h.school }; window.dispatchEvent(new Event('mptt')); } catch (e) { /* not a timetable, leave it */ } }, () => {}));
    if (!window.Y7LOCK) stops.push(FB.F.onSnapshot(at('school/state'), (s) => { school = s.exists() ? s.data() : {}; gems(); paint(); }, () => {}));
  }
  if (syncOpen()) drawSync();
  paint();
});

// ---------------------------------------------------------------- the Year 7 app's own save
// It signs in to a different place from the main game: the student's own account for their tutor, the one already on
// their laptop. The save is one field, mp7, on that account's own page. Only that student can write it, and the
// tutor only ever writes its own fields there, so the two never touch. It's kept apart from the other tutor's sign in
// on the same phone by having its own name ('mp7').
const HERE = /github\.io$|^localhost$/.test(location.hostname);
let asking = false, loading = false;
async function hers() {
  if (!HERE || window.__fbAuth || loading) return;
  loading = true; invite();
  try {
    const V = 'https://www.gstatic.com/firebasejs/10.12.2/firebase-';
    const [A, U, F] = await Promise.all(['app', 'auth', 'firestore'].map((n) => import(V + n + '.js')));
    const app = A.initializeApp({ apiKey: 'AIzaSyDj9dYVDn0V_DobwG_X9NguR1PrIpfjlU0', authDomain: 'tutor-6936a.firebaseapp.com', projectId: 'tutor-6936a' }, 'mp7');
    const db = F.getFirestore(app), au = U.getAuth(app);
    const wrap = (s) => { const v = s.exists() ? s.data().mp7 : null; return { exists: () => Boolean(v), data: () => v, metadata: s.metadata }; };
    const mine = {
      doc: (d, p) => F.doc(d, 'kids/' + p.split('/')[1]),
      getDocFromServer: async (ref) => wrap(await F.getDocFromServer(ref)),
      swap: (d, ref, make) => F.runTransaction(d, async (t) => { const s = await t.get(ref); if (!s.exists()) throw new Error('no page'); const v = make(wrap(s)); if (v) t.update(ref, { mp7: v }); }), // update, so it can never make a page for the wrong account
      onSnapshot: (ref, f, bad) => { let seen; return F.onSnapshot(ref, (s) => { if (s.exists() && !s.metadata.fromCache && window.DOT) DOT.cloud(s.data(), (dot) => F.updateDoc(ref, { dot })); const w = wrap(s), at = w.exists() ? w.data().at : 0; if (!s.exists() || at === seen) return; if (!s.metadata.fromCache) seen = at; f(w); }, bad); },
    };
    window.__fbAuth = {
      in: async (e, p) => { const u = (await U.signInWithEmailAndPassword(au, e, p)).user; const s = await F.getDocFromServer(F.doc(db, 'kids/' + u.uid)).catch(() => null); if (!s || !s.exists()) { await U.signOut(au); throw new Error('not a student'); } go(u); },
      out: () => U.signOut(au),
    };
    let on = '';
    const go = (u) => { const id = u ? u.uid : ''; if (id === on) return; on = id; if (!u && window.DOT) DOT.out(); window.dispatchEvent(new CustomEvent('mpcloud', { detail: u ? { F: mine, db, uid: id, who: u.email } : null })); };
    let first = true;
    U.onAuthStateChanged(au, (u) => { loading = false; if (first || !u) go(u); first = false; asked(u); });
  } catch (e) { loading = false; asked(); /* no internet: tried again when it's back */ }
}
window.addEventListener('online', () => { if (window.Y7LOCK) hers(); });
// Asked once on each device, the moment the game opens and before the opening story, so a phone picks up where the
// laptop got to instead of starting again. No internet: it lets you play, and asks next time.
function invite() {
  if (asking || get('mpower.sis.ask') || sync.uid || navigator.onLine === false) return;
  window.MPASK = 1;                                // the opening story waits for this (story.js)
  const t = setInterval(() => {
    if (FB || (!loading && !window.__fbAuth)) { window.MPASK = 0; return clearInterval(t); }
    if ($('#load').style.display !== 'none' || G.mode !== 'walk' || (window.STORY && (STORY.open || STORY.tour))) return;
    clearInterval(t); asking = true; drawSync(); window.MPASK = 0; if (!loading) put('mpower.sis.ask', 1);
  }, 30);
}
function asked(u) {
  if (!asking || !syncOpen()) return;
  if (u || !window.__fbAuth) return G.close();
  put('mpower.sis.ask', 1); drawSync();
}

const syncOpen = () => Boolean($('#sy-box')) && $('#over').style.display !== 'none'; // closing only hides it, so without this it came back after every save
function drawSync(err) {
  const o = G.over('<div id="sy-box"></div>'), box = $('#sy-box', o);
  if (FB) {
    box.innerHTML = '<h2>Your save</h2><p>Signed in. What you do here shows up on your other devices.</p><p id="sy-when"></p><p id="sy-who"></p><button class="btn" id="sy-now">Sync now</button> <button class="btn" id="sy-x">Close</button> <button class="btn alt" id="sy-out">Sign out</button>';
    $('#sy-when').textContent = busy || !sync.at ? 'Syncing...' : failed ? "I couldn't reach the shared save just now. What you do is safe on this device, and I'll keep trying." : `This is the newest save: ${S.gems} gems, last changed ${new Date(sync.at).toLocaleString('en-GB', { weekday: 'short', hour: 'numeric', minute: '2-digit', hour12: true })}${sync.by ? ' in ' + sync.by : ''}.`;
    $('#sy-who').textContent = `You're in ${BY}${FB.who ? ', signed in as ' + FB.who : ''}. Another browser on the same laptop counts as another device, so sign in there too.`;
    $('#sy-now').onclick = () => { push(); drawSync(); };
    $('#sy-out').onclick = () => window.__fbAuth.out();
  } else if (loading) {
    box.innerHTML = '<h2>Your save</h2><p>One moment…</p><button class="btn" id="sy-x">Close</button>';
  } else if (window.__fbAuth) {
    box.innerHTML = '<h2>Your save</h2><p>Sign in with your tutor\'s email and password. Your phone and laptop then share one save. If you\'ve played on both, nothing gets lost.</p><form id="sy-f"><p><input class="frin" id="sy-e" type="email" autocomplete="username" placeholder="Email" aria-label="Email" required></p><p><input class="frin" id="sy-p" type="password" autocomplete="current-password" placeholder="Password" aria-label="Password" required></p><p id="sy-err" role="alert" style="color:#b3261e"></p><button class="btn">Sign in</button> <button type="button" class="btn alt" id="sy-x">Not now</button></form>';
    $('#sy-err').textContent = err || '';
    $('#sy-f').onsubmit = (ev) => {
      ev.preventDefault();
      window.__fbAuth.in($('#sy-e').value.trim(), $('#sy-p').value).catch(() => { if ($('#sy-err')) $('#sy-err').textContent = "That email or password isn't right, or you're offline."; });
    };
  } else if (window.Y7LOCK && HERE) {
    box.innerHTML = '<h2>Your save</h2><p>I can\'t reach the internet right now. Everything you do is still saved on this device, and it catches up later.</p><button class="btn" id="sy-x">Close</button>';
  } else {
    box.innerHTML = '<h2>Your save</h2><p>Sharing your save works on your own site, once it\'s online:<br><a href="https://anayakabani-ui.github.io/anaya-tutor/mpower/">anayakabani-ui.github.io/anaya-tutor/mpower</a></p><button class="btn" id="sy-x">Close</button>';
  }
  $('#sy-x').onclick = G.close;
}
$('#syb').onclick = () => drawSync(); if (window.Y7LOCK) $('#syb').style.display = 'none'; if (window.Y7LOCK) hers();

// ---------------------------------------------------------------- school at home
const pad = (n) => String(n).padStart(2, '0');
const stamp = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
async function send(edit) {
  if (!FB) return;
  const d = new Date();
  const a = FB.F.addDoc(FB.F.collection(FB.db, 'users/' + uid + '/edits'), { kind: 'school', at: stamp(d) + '.' + String(d.getMilliseconds()).padStart(3, '0'), ...edit });
  FB.F.setDoc(FB.F.doc(FB.db, 'users/' + uid + '/meta/inbox'), { changed: stamp(d), open: stamp(d) }, { merge: true }).catch(() => {});
  return a;
}

// A goal you hit in a lesson earns gems here, once.
function gems() {
  S.sch = S.sch || {};
  let won = 0;
  (school.days || []).forEach((d) => d.slots.forEach((r) => {
    const n = { done: 15, partly: 5 }[r.result];
    if (n && r.id && !S.sch[r.id]) { S.sch[r.id] = n; won += n; }
  }));
  if (won) { S.gems += won; G.save(); setTimeout(() => G.toast('Lesson goals: +' + won + ' gems'), 1500); }
}

// The laptop opens mPower with the lesson after #school=. Used when this
// browser isn't signed in, or the cloud hasn't answered yet.
let link = null;
function readLink() {
  const h = location.hash;
  if (h.startsWith('#school=')) {
    try {
      const bin = atob(h.slice(8).replace(/-/g, '+').replace(/_/g, '/'));
      const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
      link = { s: String(o.s || '').slice(0, 40), g: String(o.g || '').slice(0, 240), id: String(o.id || ''), warm: Number(o.warm) || 0, end: Number(o.end) || 0 };
      sessionStorage.setItem('mp.school', JSON.stringify(link));
    } catch (e) { /* not ours */ }
    history.replaceState(null, '', location.pathname + location.search);
  } else {
    try { link = JSON.parse(sessionStorage.getItem('mp.school')); } catch (e) { link = null; }
  }
}
readLink();
window.addEventListener('hashchange', () => { if (location.hash.startsWith('#school=')) { readLink(); paint(); } });

// Only a real prayer locks the game. Any other gap in the day (Break, Replies) is just a break.
const prayer = (v) => (v.kind ? v.kind === 'namaz' : /fajr|dhuhr|zuhr|asr|maghrib|isha|jum|namaz|prayer/i.test(v.subject || ''));

// What school wants on screen right now, or null for just the game.
function now(ms) {
  const v = school.live;
  if (v && v.phase && school.at_ms && ms - school.at_ms < 6 * 60000) {
    const gone = v.paused ? 0 : Math.max(0, (ms - school.at_ms) / 1000);
    const left = v.left === null || v.left === undefined ? null : Math.max(0, v.left - gone);
    const base = { cloud: true, id: v.id, s: v.subject, room: v.room, g: v.goal || '', left, paused: v.paused, why: v.pause_why, n: v.n, of: v.of, kit: v.kit || [], photo: v.photo };
    if (v.phase === 'lesson') return { ...base, at: v.stage || 'work', warm: Math.max(0, (v.warm_left || 0) - gone) };
    if (v.phase === 'break') return { ...base, at: prayer(v) ? 'namaz' : 'break' };
    if (v.phase === 'change') return { ...base, at: 'change' };
    if (v.phase === 'away' && link) { link = null; try { sessionStorage.removeItem('mp.school'); } catch (e) { /* fine */ } }
    return null;                                 // school's done, or paused
  }
  if (link && ms < link.end) {
    const base = { id: link.id, s: link.s, g: link.g, kit: [], left: (link.end - ms) / 1000 };
    if (ms < link.warm) return { ...base, at: 'warm', warm: (link.warm - ms) / 1000 };
    return { ...base, at: link.ready ? 'work' : 'ready' };
  }
  return null;
}

const SPOTS = [[/math/i, ['spot', 'forge', 'trig', 'circ', 'kitchen']], [/english|lit/i, ['ranch', 'pier', 'mill', 'plot', 'sent']], [/chem/i, ['mine']], [/phys/i, ['spark']],
  [/bio/i, ['cell']], [/french/i, ['well', 'cafe']], [/geo/i, ['star']], [/\bdt\b|design|nea/i, ['wood']], [/business/i, ['potion']]];
function spotFor(subject, id) {
  const hit = SPOTS.find((x) => x[0].test(subject || ''));
  if (!hit) return '';
  let n = 0;
  for (const c of String(id)) n = (n * 31 + c.charCodeAt(0)) % 9973;
  return hit[1][n % hit[1].length];              // a different one each lesson
}
function warmGo(v) { const id = spotFor(v.s, v.id); if (id) { G.goHere(id); G.toast(v.s + ' warm-up'); } }

// ---- sounds for working: made here, no files
const SND = { ctx: null, nodes: [], kind: 'off', t: null };
function hush() { SND.nodes.forEach((n) => { try { n.stop ? n.stop() : n.disconnect(); } catch (e) { /* stopped */ } }); SND.nodes = []; clearInterval(SND.t); SND.kind = 'off'; }
function sound(kind) {
  hush();
  const AC = window.AudioContext || window.webkitAudioContext;
  if (kind === 'off' || !AC) return;
  const C = SND.ctx = SND.ctx || new AC(); C.resume();
  const buf = C.createBuffer(1, C.sampleRate * 6, C.sampleRate), d = buf.getChannelData(0);
  let b = 0;
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (kind === 'rain') d[i] = w; else { b = (b + 0.02 * w) / 1.02; d[i] = b * 3.5; } }
  const n = Math.floor(C.sampleRate / 10);       // no click where it loops
  for (let i = 0; i < n; i++) d[i] = d[i] * (i / n) + d[d.length - n + i] * (1 - i / n);
  const src = C.createBufferSource(); src.buffer = buf; src.loop = true; src.loopEnd = (d.length - n) / C.sampleRate;
  const f = C.createBiquadFilter(), g = C.createGain();
  f.type = 'lowpass'; f.frequency.value = kind === 'rain' ? 5200 : 750;
  g.gain.value = 0; g.gain.linearRampToValueAtTime(kind === 'rain' ? 0.05 : 0.3, C.currentTime + 2);
  src.connect(f); f.connect(g); g.connect(C.destination); src.start();
  SND.nodes = [src]; SND.kind = kind;
  if (kind === 'cafe') SND.t = setInterval(() => {   // a cup down now and then
    if (Math.random() > 0.35) return;
    const o = C.createOscillator(), v = C.createGain(), t = C.currentTime;
    o.frequency.value = 1900 + Math.random() * 1400; v.gain.setValueAtTime(0.012, t); v.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    o.connect(v); v.connect(C.destination); o.start(t); o.stop(t + 0.3);
  }, 2500);
}

// ---- the screens
const css = document.createElement('style');
css.textContent = `#sch{position:fixed;inset:0;z-index:60;background:#241a33;color:#f3ecfa;display:none;overflow:auto;touch-action:pan-y;font-family:inherit}
#sch .in{min-height:100%;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:28px 20px;gap:10px;max-width:640px;margin:0 auto}
#sch h2{margin:0;font-size:26px;color:#FFCB05}#sch p{margin:0;font-size:17px;line-height:1.45}#sch .q{color:#BDABCC;font-size:15px}
#sch .big{font-size:clamp(64px,19vw,132px);font-weight:800;line-height:1;font-variant-numeric:tabular-nums}
#sch .goal{font-size:20px;font-weight:600;overflow-wrap:anywhere}
#sch button,#sch .pick{font:700 16px inherit;font-family:inherit;min-height:44px;padding:10px 20px;border-radius:14px;border:0;background:rgba(255,255,255,.13);color:#f3ecfa;cursor:pointer;display:inline-flex;align-items:center;box-sizing:border-box}
#sch button.on,#sch .pick{background:#FFCB05;color:#241a33;}#sch .rowb{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:8px}
#sch label.k{display:flex;gap:12px;align-items:center;min-height:46px;font-size:18px;cursor:pointer;text-align:left}#sch label.k input{width:24px;height:24px;accent-color:#FFCB05}
#sch .pick input{position:absolute;opacity:0;width:1px;height:1px}
#schb{position:fixed;left:50%;transform:translateX(-50%);bottom:14px;z-index:40;display:none;align-items:center;gap:10px;background:#FFCB05;color:#241a33;font-weight:700;font-size:15px;border-radius:18px;padding:8px 8px 8px 18px;box-shadow:0 4px 14px rgba(0,0,0,.3);max-width:calc(100vw - 24px);box-sizing:border-box}
#schb button{font:700 14px inherit;font-family:inherit;min-height:40px;border:0;border-radius:12px;background:#6E2585;color:#fff;padding:8px 14px;cursor:pointer}`;
document.head.appendChild(css);
const el = document.createElement('div'); el.id = 'sch'; document.body.appendChild(el);
const bar = document.createElement('div'); bar.id = 'schb'; document.body.appendChild(bar);
const clock = (s) => { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + pad(s % 60); };
const text = (sel, t) => { const n = $(sel); if (n && n.textContent !== t) n.textContent = t; };
const TOUCH = matchMedia('(pointer:coarse)').matches;
let drawn = '', sentFor = '', wasMusic = false;

function nextStep(v) {
  const s = (school.subjects || []).find((x) => x.name === v.s);
  const open = s ? (s.path || []).filter((p) => p.result !== 'done' && p.id !== v.id) : [];
  return open.length ? 'Next ' + v.s + ' lesson: ' + open[0].text : '';
}
const homework = (v) => (school.homework || []).filter((h) => h.subject === v.s && h.stage !== 'done').map((h) => h.name + ', ' + h.line).join(' · ');

function locked(v) { return Boolean(v && (v.at === 'ready' || v.at === 'work' || v.at === 'namaz')); }

function paint() {
  const v = now(Date.now()), lock = locked(v);
  const key = !v ? '' : JSON.stringify([v.at, v.id, v.g, v.cloud, v.at === 'ready' ? [v.kit, v.photo, sentFor === v.id] : 0]);
  if (key !== drawn) { drawn = key; build(v); }
  if (!v) return;
  if (v.at === 'warm') text('#wb-t', v.s + ' warm-up · ' + clock(v.warm) + (v.paused ? ' (paused)' : ''));
  if (v.at === 'change') text('#wb-t', 'Next up: ' + v.s + (v.room ? ', ' + v.room : ''));
  if (v.at === 'break') text('#wb-t', 'Break · ' + clock(v.left));
  if (lock) text('#sc-t', v.left === null ? '' : clock(v.left));
  if (v.at === 'work') text('#sc-p', v.paused ? 'Paused' + (v.why ? ' (' + v.why + ')' : '') : '');
}

function build(v) {
  const lock = locked(v);
  el.style.display = lock ? 'block' : 'none';
  bar.style.display = v && !lock ? 'flex' : 'none';
  if (lock && G.MUS.on) { wasMusic = true; G.musStop(); }
  if (!lock) { hush(); if (wasMusic) { wasMusic = false; G.musStart(); } }
  if (!v) return;
  if (!lock) {
    bar.innerHTML = '<span id="wb-t"></span>' + (v.at === 'warm' ? '<button id="wb-g">Take me there</button><button id="wb-d">I\'m warmed up</button>' : '');
    if (v.at === 'warm') {
      $('#wb-g').onclick = () => warmGo(v);
      $('#wb-d').onclick = () => { if (v.cloud) { send({ do: 'warm_done', id: v.id }); G.toast('Checklist next'); } else { link.warm = Date.now(); paint(); } };
      if (sessionStorage.getItem('mp.warm') !== v.id) { sessionStorage.setItem('mp.warm', v.id); when(() => warmGo(v)); }
    }
    return;
  }
  if (v.at === 'work') {
    el.innerHTML = '<div class="in"><p class="q" id="sc-n"></p><h2 id="sc-s"></h2><div class="big" id="sc-t"></div><p id="sc-p" class="q"></p><p class="goal" id="sc-g"></p><p class="q" id="sc-h"></p><canvas id="sc-b" width="260" height="220" style="width:130px;height:110px" aria-label="Blue, sitting with you"></canvas><div class="rowb" id="sc-r"><button data-k="off">Quiet</button><button data-k="rain">Rain</button><button data-k="cafe">Café</button></div><p class="q" id="sc-x"></p></div>';
    text('#sc-n', v.of ? 'Lesson ' + v.n + ' of ' + v.of + (v.room ? ' · ' + v.room : '') : '');
    text('#sc-s', v.s); text('#sc-g', v.g ? 'Goal: ' + v.g : ''); text('#sc-h', homework(v) ? 'Homework: ' + homework(v) : ''); text('#sc-x', nextStep(v));
    const mark = () => el.querySelectorAll('[data-k]').forEach((b) => b.classList.toggle('on', b.dataset.k === SND.kind));
    el.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => { sound(b.dataset.k); mark(); }; });
    mark(); blue();
    return;
  }
  hush();
  if (v.at === 'namaz') {
    el.innerHTML = '<div class="in"><h2 id="sc-s"></h2><div class="big" id="sc-t"></div><p>School waits for you.</p></div>';
    text('#sc-s', v.s + ' namaz');
    return;
  }
  // get ready
  el.innerHTML = '<div class="in"><h2 id="sc-s"></h2><p id="sc-i"></p><div id="sc-k"></div><div class="rowb" id="sc-r"></div><p class="q" id="sc-m" role="status"></p><p class="q"><span id="sc-t"></span> left in this lesson</p></div>';
  text('#sc-s', 'Get ready for ' + v.s);
  if (!v.cloud) {
    text('#sc-i', "Your checklist is on the laptop's card. Once your desk's ready and the photo's sent, come back here.");
    $('#sc-r').innerHTML = '<button class="on" id="sc-go">I\'m ready to work</button>';
    $('#sc-go').onclick = () => { link.ready = true; sessionStorage.setItem('mp.school', JSON.stringify(link)); paint(); };
    text('#sc-m', 'Sign in on this device (the cloud button in mPower) and this keeps up by itself.');
    return;
  }
  text('#sc-i', v.photo ? "Photo's in. Tick what's left." : "Tick what's on your desk, then a photo of it.");
  v.kit.forEach((x, k) => {
    const l = document.createElement('label'), i = document.createElement('input');
    l.className = 'k'; i.type = 'checkbox'; i.checked = Boolean(x.ok);
    i.onchange = () => { x.ok = i.checked; if (school.live.kit[k]) school.live.kit[k].ok = i.checked; send({ do: 'kit', id: v.id, k, on: i.checked }); };
    l.append(i, document.createTextNode(x.t)); $('#sc-k').appendChild(l);
  });
  if (v.photo) return;
  if (sentFor === v.id) return text('#sc-m', 'Photo sent. Your laptop gets it in a few seconds.');
  if (!TOUCH) return text('#sc-m', 'Take the photo on your phone: open mPower or School at home there.');
  $('#sc-r').innerHTML = '<label class="pick">Photo my desk<input type="file" accept="image/*" capture="environment"></label>';
  $('#sc-r input').onchange = (e) => desk(e.target.files[0], v.id);
}

async function desk(file, id) {
  if (!file) return;
  text('#sc-m', 'Sending...');
  const url = URL.createObjectURL(file);
  try {
    const im = new Image();
    await new Promise((yes, no) => { im.onload = yes; im.onerror = no; im.src = url; });
    let img = '';
    for (const [most, q] of [[1280, 0.72], [1024, 0.6], [800, 0.5], [640, 0.4]]) {
      const k = Math.min(1, most / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      img = c.toDataURL('image/jpeg', q);
      if (img.length < 700000) break;
    }
    if (img.length >= 700000) throw new Error('too big');
    send({ do: 'desk_photo', id, img }).catch(() => { sentFor = ''; });
    sentFor = id;
    setTimeout(() => { if (sentFor === id && !(school.live || {}).photo) { sentFor = ''; paint(); } }, 60000);
    paint();
  } catch (e) { text('#sc-m', "That photo didn't work. Try again."); } finally { URL.revokeObjectURL(url); }
}

// Blue, just breathing
function blue() {
  const c = $('#sc-b');
  if (!c) return;
  const g = c.getContext('2d'), t = Date.now() / 60;
  g.clearRect(0, 0, 260, 220); g.save(); g.translate(130, 120); const k = 3.4 + Math.sin(t / 22) * 0.05; g.scale(3.4, k);
  G.drawBlue(g, 0, 0, false); g.restore();
  setTimeout(() => requestAnimationFrame(blue), 90);
}

// the game has to be up, and not in the middle of something
function when(fn, n = 0) {
  if (n > 40) return;
  const l = document.getElementById('load'), up = !l || getComputedStyle(l).display === 'none';
  if (up && G.mode !== 'over' && G.mode !== 'travel') fn(); else setTimeout(() => when(fn, n + 1), 500);
}
// While it's locked, keys don't reach the game underneath.
['keydown', 'keyup'].forEach((n) => window.addEventListener(n, (e) => { if (el.style.display === 'block') { e.stopImmediatePropagation(); } }, true));
setInterval(paint, 1000); paint();
// ---------------------------------------------------------------- the essay coach (29 Dec): what you wrote goes to the laptop, which marks it with its own key
(() => { const fns = []; let stop = null;
  const attach = () => { if (stop) { stop(); stop = null; } if (!FB || !fns.length) return;
    stop = FB.F.onSnapshot(FB.F.doc(FB.db, 'users/' + uid + '/mpower/coach'), (s) => { if (!s.exists()) return; let d = null; try { d = JSON.parse(s.data().data || 'null'); } catch (e) {} if (d && typeof d === 'object') fns.forEach((f) => { try { f(d); } catch (e) {} }); }, () => {}); };
  window.addEventListener('mpcloud', () => setTimeout(attach, 0));
  window.MPC = { on: () => !!FB && navigator.onLine !== false,
    send(obj) { if (!FB) return Promise.reject(new Error('offline')); const d = new Date();
      return FB.F.addDoc(FB.F.collection(FB.db, 'users/' + uid + '/edits'), { kind: 'coach', at: stamp(d) + '.' + String(d.getMilliseconds()).padStart(3, '0'), data: JSON.stringify(obj).slice(0, 12000) }); },
    listen(f) { fns.push(f); attach(); return () => { const i = fns.indexOf(f); if (i >= 0) fns.splice(i, 1); if (!fns.length) attach(); }; } };
})();
window.__MP = { locked: () => locked(now(Date.now())), home: (ms) => { const d = new Date(ms || Date.now()).toDateString(), same = (x) => !!x && new Date(x).toDateString() === d; return same(school.live && school.at_ms) || same(link && link.end); }, merge, now, pack, get sync() { return sync; }, spotFor, drawSync, setSchool: (x) => { school = x; paint(); } };
})();
