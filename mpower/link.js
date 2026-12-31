/* mPower "play together": the real connection between two devices (26 Dec 2026, Salman Kabani). Same shape as Duet's pretend one (link_pretend.js):
     host(on) -> Promise of a 6 character code    join(code, on) -> Promise, or fails with {why: 'nocode' | 'full' | 'offline' | 'blocked'}
     send(msg, loose)    close()    on = { open(back), msg(m), close(why) }   why: 'left' | 'lost'
   The two games talk straight to each other (WebRTC). To find each other they swap one short note each through ntfy.sh. The note is locked with a key made
   from the code, ntfy is told not to keep it, and there's no name or save in it. Nothing goes through anybody's online save. */
(() => {
const CODES = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', MAX = 8192, AT = 'https://ntfy.sh/', ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
const enc = new TextEncoder(), dec = new TextDecoder(), wait = (ms) => new Promise((r) => setTimeout(r, ms)), id = [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, '0')).join('');
const b64 = (u) => { let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s); }, un64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
let run = 0, role = '', code = '', on = null, peer = '', wire = null, up = false, heard = 0, away = false, hb = 0, box = null, tries = 0, seen = new Set();
const mk = () => [...crypto.getRandomValues(new Uint8Array(6))].map((x) => CODES[x & 31]).join('');

// ---- the letterbox: where the two notes are swapped
async function letterbox(c, got) {
  const k = await crypto.subtle.importKey('raw', enc.encode(c), 'PBKDF2', false, ['deriveBits']), bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('mpower-together-1'), iterations: 150000 }, k, 384));
  const topic = 'mpw' + [...bits.slice(0, 16)].map((b) => b.toString(16).padStart(2, '0')).join(''), key = await crypto.subtle.importKey('raw', bits.slice(16), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const es = new EventSource(AT + topic + '/sse');
  es.addEventListener('message', async (e) => { try { const u = un64(JSON.parse(e.data).message), m = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, key, u.slice(12)))); if (m && typeof m === 'object' && m.from !== id) got(m); } catch (x) { /* not ours */ } });
  const b = { shut: () => es.close(), async post(m) { const iv = crypto.getRandomValues(new Uint8Array(12)), d = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify({ ...m, from: id })))), all = new Uint8Array(12 + d.length); all.set(iv); all.set(d, 12);
    const r = await fetch(AT + topic + '?cache=no&firebase=no', { method: 'POST', body: b64(all) }); if (!r.ok) throw new Error('ntfy ' + r.status); } };
  await new Promise((ok, no) => { const t = setTimeout(() => { es.close(); no(new Error('slow')); }, 10000); es.addEventListener('open', () => { clearTimeout(t); ok(); }, { once: true }); });
  return b;
}
// ---- one straight line between the two games: m = every message, in order. p = positions, fine to lose. Messages that come before this line is the one in use wait in w.q
const slim = (s) => s.split('\r\n').filter((l) => !/^a=candidate:\S+ \d tcp /i.test(l)).join('\r\n');
const ready = (pc) => Promise.race([wait(2500), new Promise((r) => { const f = () => pc.iceGatheringState === 'complete' && r(); pc.addEventListener('icegatheringstatechange', f); f(); })]);
function line(first) {
  const w = { pc: new RTCPeerConnection({ iceServers: ICE }), m: null, p: null, dead: false, q: [] };
  const use = (ch) => { if (ch.label !== 'm' && ch.label !== 'p') return; w[ch.label] = ch; ch.onmessage = (e) => { if (wire === w) hear(e.data); else if (!w.dead && w.q && w.q.length < 100) w.q.push(e.data); }; if (ch.label === 'm') { const go = () => { const f = w.live; w.live = null; f && f(); }; ch.onopen = go; ch.onclose = () => drop(w); if (ch.readyState === 'open') setTimeout(go, 0); } };
  if (first) { use(w.pc.createDataChannel('m')); use(w.pc.createDataChannel('p', { ordered: false, maxRetransmits: 0 })); } else w.pc.ondatachannel = (e) => use(e.channel);
  w.pc.onconnectionstatechange = () => { if (w.pc.connectionState === 'failed') drop(w); };
  w.shut = () => { w.dead = true; w.live = null; try { w.pc.close(); } catch (e) {} };
  return w;
}
function hear(d) { if (typeof d !== 'string' || d.length > MAX + 200) return; let m; try { m = JSON.parse(d); } catch (e) { return; } if (!m || !up) return; heard = Date.now(); if (wire && wire.hold) { const L = wire.hold; wire.hold = null; for (const x of L) try { wire.m.send(x); } catch (e) {} }
  if (m.k === 'hb') { away = !!m.h; return; }
  if (m.k === 'bye') { const o = on; end(false); o && o.close('left'); return; }
  if (m.k === 'm' && m.b && typeof m.b === 'object') on && on.msg(m.b); }
// The host's side opens a moment before the guest's, and anything sent in that moment can be lost. So the host holds what it sends until it first hears the guest.
function opened(w, back) { if (wire && wire !== w) wire.shut(); wire = w; up = true; away = false; heard = Date.now(); if (role === 'host') w.hold = []; beat(); if (role === 'guest') pulse(); on && on.open(back); const q = w.q; w.q = null; if (q) for (const d of q) if (wire === w) hear(d); }
function drop(w) { if (w.dead || wire !== w) return; w.shut(); wire = null; if (!up) return; up = false; const o = on, r = run; o && o.close('lost'); if (role === 'guest' && run === r) again(r); }
const pulse = () => { if (up && wire && wire.m.readyState === 'open') try { wire.m.send(JSON.stringify({ k: 'hb', h: document.hidden ? 1 : 0 })); } catch (e) {} };
function beat() { clearInterval(hb); hb = setInterval(() => { if (!up) return; pulse(); if (Date.now() - heard > (away ? 600000 : 7000)) drop(wire); }, 1000); }
document.addEventListener('visibilitychange', () => { if (!document.hidden) heard = Math.max(heard, Date.now() - 3000); pulse(); });

// the host answers anybody who knocks with the right code, one at a time
async function knock(m, r) {
  if (typeof m.offer !== 'string' || typeof m.from !== 'string' || seen.has(m.from + m.n)) return;
  if (peer && peer !== m.from && up) return box.post({ to: m.from, full: 1 }).catch(() => {});
  seen.add(m.from + m.n); const back = peer === m.from, w = line(false);
  try { await w.pc.setRemoteDescription({ type: 'offer', sdp: m.offer }); await w.pc.setLocalDescription(await w.pc.createAnswer()); await ready(w.pc); if (run !== r) return w.shut();
    w.live = () => { if (run !== r) return w.shut(); if (up && peer !== m.from) return w.shut(); if (up && wire) drop(wire); peer = m.from; opened(w, back); };
    await box.post({ to: m.from, n: m.n, answer: slim(w.pc.localDescription.sdp) }); setTimeout(() => { if (wire !== w) w.shut(); }, 30000);
  } catch (e) { w.shut(); }
}
// the guest knocks. Resolves with an open line, or fails with why
function dial(r, ms) { return new Promise(async (ok, no) => {
  const w = line(true), n = ++tries; let t = 0, rep = 0, hit = false; const stop = (why) => { clearTimeout(t); clearInterval(rep); box && (box.hear = null); w.shut(); no({ why }); };
  try { await w.pc.setLocalDescription(await w.pc.createOffer()); await ready(w.pc); if (run !== r) return stop('left');
    box.hear = (m) => { if (m.to !== id || run !== r) return; if (m.full) return stop('full'); if (m.n !== n || hit || typeof m.answer !== 'string') return; hit = true; clearInterval(rep); peer = m.from; w.pc.setRemoteDescription({ type: 'answer', sdp: m.answer }).catch(() => stop('blocked')); clearTimeout(t); t = setTimeout(() => stop('blocked'), 15000); };
    w.live = () => { clearTimeout(t); clearInterval(rep); box && (box.hear = null); if (run !== r) return w.shut(); ok(w); };
    const say = () => box && box.post({ n, offer: slim(w.pc.localDescription.sdp) }); await say(); rep = setInterval(() => { const p = say(); p && p.catch(() => {}); }, 4000); t = setTimeout(() => stop('nocode'), ms);
  } catch (e) { stop('offline'); } }); }
async function again(r) { while (run === r && !up) { try { if (!box) await openBox(r); const w = await dial(r, 8000); if (run !== r) return w.shut(); opened(w, true); hang(); return; } catch (e) { await wait(1200); } } }
async function openBox(r) { const b = await letterbox(code, (m) => { if (run !== r) return; if (role === 'host') knock(m, r); else if (box && box.hear) box.hear(m); }); if (run !== r) { b.shut(); throw { why: 'left' }; } box = b; }
const hang = () => { if (box) { box.shut(); box = null; } };       // the guest doesn't need the letterbox once connected
function end(say) { run++; clearInterval(hb); const w = wire; if (w) { if (say && up) try { w.m.send('{"k":"bye"}'); } catch (e) {} w.dead = true; w.live = null; setTimeout(() => w.shut(), say ? 400 : 0); } wire = null; up = false; hang(); role = ''; code = ''; on = null; peer = ''; seen = new Set(); }
const offline = () => navigator.onLine === false || typeof RTCPeerConnection === 'undefined' || !crypto.subtle;
window.LINK = {
  async host(o) { if (offline()) throw { why: 'offline' }; end(true); const r = run; role = 'host'; code = mk(); on = o; try { await openBox(r); } catch (e) { if (run === r) end(false); throw { why: 'offline' }; } return code; },
  async join(c, o) { c = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (offline()) throw { why: 'offline' }; if (c.length !== 6 || [...c].some((x) => !CODES.includes(x))) throw { why: 'nocode' };
    end(true); const r = run; role = 'guest'; code = c; on = o; try { await openBox(r); } catch (e) { if (run === r) end(false); throw { why: 'offline' }; }
    try { const w = await dial(r, 14000); if (run !== r) { w.shut(); throw { why: 'left' }; } hang(); setTimeout(() => { if (run === r) opened(w, false); }, 0); } catch (e) { if (run === r) end(false); throw { why: (e && e.why) || 'nocode' }; } },
  send(msg, loose) { if (!up || !wire) return false; let s; try { s = JSON.stringify(msg); } catch (e) { return false; } if (!s || s.length > MAX) return false; if (wire.hold) { if (loose || wire.hold.length > 200) return false; wire.hold.push('{"k":"m","b":' + s + '}'); return true; } const ch = loose && wire.p && wire.p.readyState === 'open' ? wire.p : wire.m; if (loose && ch.bufferedAmount > 60000) return false; try { ch.send('{"k":"m","b":' + s + '}'); return true; } catch (e) { return false; } },
  close() { end(true); },
  get up() { return up; }, get role() { return role; }, get code() { return code; }, test: { cut() { if (wire) drop(wire); } },
};
addEventListener('pagehide', () => { if (up && wire) try { wire.m.send('{"k":"bye"}'); } catch (e) {} });
})();
