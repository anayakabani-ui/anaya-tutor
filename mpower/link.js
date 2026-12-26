/* mPower "play together": the connection (26 Dec 2026, Salman Kabani).
   The real one is a WebRTC data channel straight between the two games. ntfy.sh is used only to swap the two connection notes
   (the guest's offer and the host's answer), on a topic made from the room code: no names, no saves, no game messages go there.
   Normal messages go on a reliable, ordered channel. Loose ones go on an unordered channel that doesn't resend.
   ?link=local (or a browser with no WebRTC, like the test setup) uses the pretend one: two tabs of one browser, with the test switches below.

   window.LINK = {
     host(on)         -> Promise of a 6 character code (no 0/O or 1/I). The host keeps that code until close(), so a guest
                         who drops out can join again with it, and on.open(true) runs when they do.
     join(code, on)   -> Promise that resolves when connected, or fails with {why: 'nocode' | 'full' | 'offline'}
     send(msg, loose) -> msg is a plain object under 8 KB. loose = true: fine if this one is lost or late
     close()          -> leave. The other side gets on.close('left')
   }
   on = { open(back), msg(m), close(why) }   why: 'left' (they left), 'lost' (the connection dropped)

   Pretend one only: ?lag=200 (ms on every message), &loss=0.2 (share of loose ones lost), &drop=30 (drop after 30 s), &dropfor=8 (s).
   LINK.test.drop(ms) drops it now, for ms (Infinity = for good). */
(() => {
const LOCAL = (() => {
const CODES = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', MAX = 8192;
const q = new URLSearchParams(location.search), num = (k, d) => { const v = parseFloat(q.get(k)); return isFinite(v) && v >= 0 ? v : d; };
const LAG = Math.min(5000, num('lag', 0)), LOSS = Math.min(.9, num('loss', 0)), DROP = num('drop', 0), DROPFOR = num('dropfor', 8);
const me = Math.random().toString(36).slice(2, 10);
let ch = null, role = '', code = '', peer = '', on = null, seq = 0, inSeq = 0, hb = 0, lastHeard = 0, peerHidden = false, up = false, down = 0;
const bc = () => ch || (ch = new BroadcastChannel('mpower-together'));
const mk = () => Array.from({ length: 6 }, () => CODES[Math.floor(Math.random() * CODES.length)]).join('');
// while the line is down nothing gets through. Normal messages wait and go when it's back (loose ones are just lost)
let outbox = [];
const post = (m) => { try { bc().postMessage(m); } catch (e) {} };
const raw = (m) => { if (down > Date.now()) { if (m.k === 'm' && !m.loose) outbox.push(m); return; } if (outbox.length) { const o = outbox; outbox = []; o.forEach(post); } post(m); };
// the pretend wire: every message waits LAG ms. Loose ones get a bit of extra jitter, and some go missing
const wire = (m, loose) => { if (loose && Math.random() < LOSS) return; const d = LAG + (loose ? Math.random() * LAG * .5 : 0); d ? setTimeout(() => raw(m), d) : raw(m); };
const pending = new Map();   // normal messages arrive once and in order, whatever the wire does
function hear(e) { const m = e.data; if (!m || typeof m !== 'object' || m.code !== code || m.from === me) return;
  if (m.k === 'down' && m.to === me) { down = Math.max(down, +m.until || 0); return; }
  if (m.k === 'hello' && role === 'host') { if (peer && peer !== m.from && up) return raw({ k: 'full', code, to: m.from, from: me });
    const back = peer === m.from; peer = m.from; inSeq = 0; seq = 0; pending.clear(); outbox = []; lastHeard = Date.now(); raw({ k: 'welcome', code, to: peer, from: me }); if (!up) { up = true; on && on.open && on.open(back); } return; }
  if (m.to !== me) return;
  if (m.k === 'welcome' || m.k === 'full') return;   // handled by join()
  if (m.from !== peer) return; if (down > Date.now()) return; lastHeard = Date.now();
  if (m.k === 'hb') { peerHidden = !!m.h; return; }
  if (m.k === 'bye') { const o = on; end(false); o && o.close && o.close('left'); return; }
  if (m.k !== 'm') return;
  if (m.loose) { on && on.msg && on.msg(m.b); return; }
  pending.set(m.n, m.b); while (pending.has(inSeq + 1)) { inSeq++; const b = pending.get(inSeq); pending.delete(inSeq); on && on.msg && on.msg(b); } }
// heartbeat: a tab in the background is slowed by the browser, which is not the same as gone
function beat() { clearInterval(hb); hb = setInterval(() => { if (!peer) return; if (outbox.length && down <= Date.now()) { const o = outbox; outbox = []; o.forEach(post); } wire({ k: 'hb', code, to: peer, from: me, h: document.hidden ? 1 : 0 }, false);
  const quiet = Date.now() - lastHeard, limit = peerHidden ? 600000 : 6000;
  if (up && quiet > limit) { up = false; on && on.close && on.close('lost'); if (role === 'guest') { const o = on; tryBack(o); } } }, 1000); }
// a guest that lost the host keeps knocking for a while. The game decides how long to wait (20 s), and calls close() to stop
function tryBack(o) { const c = code, t = setInterval(() => { if (role !== 'guest' || code !== c || up) return clearInterval(t); raw({ k: 'hello', code, from: me }); }, 1500);
  const w = (e) => { const m = e.data; if (m && m.code === c && m.to === me && m.k === 'welcome' && role === 'guest' && !up) { up = true; peer = m.from; lastHeard = Date.now(); seq = 0; inSeq = 0; pending.clear(); outbox = []; clearInterval(t); bc().removeEventListener('message', w); o && o.open && o.open(true); } };
  bc().addEventListener('message', w); }
function end(sayBye) { if (sayBye && peer) post({ k: 'bye', code, to: peer, from: me }); up = false; outbox = []; clearInterval(hb); if (role === 'guest') { role = ''; code = ''; on = null; } peer = ''; pending.clear(); }
const offline = () => typeof BroadcastChannel === 'undefined' || navigator.onLine === false;
const LOCAL = {
  host(o) { if (offline()) return Promise.reject({ why: 'offline' }); end(true); role = 'host'; code = mk(); on = o; seq = 0; inSeq = 0; pending.clear(); bc().onmessage = hear; beat(); return Promise.resolve(code); },
  join(c, o) { c = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (offline()) return Promise.reject({ why: 'offline' }); if (c.length !== 6 || [...c].some((x) => !CODES.includes(x))) return Promise.reject({ why: 'nocode' });
    end(true); role = 'guest'; code = c; on = o; seq = 0; inSeq = 0; pending.clear(); bc().onmessage = hear;
    return new Promise((ok, no) => { const tm = setTimeout(() => { bc().removeEventListener('message', w); role = ''; code = ''; on = null; no({ why: 'nocode' }); }, 2500 + LAG * 2);
      const w = (e) => { const m = e.data; if (!m || m.code !== c || m.to !== me) return; if (m.k === 'full') { clearTimeout(tm); bc().removeEventListener('message', w); role = ''; code = ''; on = null; return no({ why: 'full' }); }
        if (m.k === 'welcome') { clearTimeout(tm); bc().removeEventListener('message', w); peer = m.from; up = true; lastHeard = Date.now(); beat(); ok(); o && o.open && o.open(false); } };
      bc().addEventListener('message', w); raw({ k: 'hello', code: c, from: me }); }); },
  send(msg, loose) { if (!up || !peer) return false; let s; try { s = JSON.stringify(msg); } catch (e) { return false; } if (!s || s.length > MAX) return false;
    const m = { k: 'm', code, to: peer, from: me, loose: !!loose, b: JSON.parse(s) }; if (!loose) m.n = ++seq; wire(m, !!loose); return true; },
  close() { const was = role; end(true); if (was === 'host') { role = ''; code = ''; on = null; } },
  get up() { return up; }, get role() { return role; }, get code() { return code; },
  test: { up() { down = 0; }, drop(ms) { const u = Date.now() + ms; if (peer) post({ k: 'down', code, to: peer, from: me, until: u }); down = u; }, get lag() { return LAG; }, get loss() { return LOSS; } },
};
if (DROP) setTimeout(() => LOCAL.test.drop(DROPFOR * 1000), DROP * 1000);
addEventListener('pagehide', () => { if (peer) raw({ k: 'bye', code, to: peer, from: me }); });
return LOCAL;
})();

// ===== the real one: a WebRTC data channel straight between the two games =====
// ntfy.sh only carries the two connection notes (the guest's offer and the host's answer), on a topic made from the room code.
// Nothing else goes through ntfy: no names, no saves, no game messages. Those all go down the data channel.
const REAL = (() => {
  const CODES = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', MAX = 8192, NTFY = 'https://ntfy.sh/';
  const ICE = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }];
  const me = Math.random().toString(36).slice(2, 10);
  const topic = (c) => 'mpower-room-' + c.toLowerCase() + '-v1';
  let role = '', code = '', on = null, pc = null, rel = null, los = null, peer = '', up = false, es = null, hb = 0, last = 0, peerHidden = false, retry = 0, seen = new Set();
    // ntfy.sh only takes notes up to 4 KB (bigger ones turn into file attachments), and a connection note can be bigger,
  // so long notes go in numbered parts of 3000 characters and get joined back together on the other side.
  const PART = 3000;
  const send1 = (o) => fetch(NTFY + topic(code), { method: 'POST', body: JSON.stringify(o) }).catch(() => {});
  const post = (m) => { const s = JSON.stringify(m); if (s.length <= PART) return send1(m);
    const id = Math.random().toString(36).slice(2, 8), n = Math.ceil(s.length / PART);
    let chain = Promise.resolve(); for (let i = 0; i < n; i++) { const d = s.slice(i * PART, (i + 1) * PART); chain = chain.then(() => send1({ k: 'part', from: me, id, i, n, d })); } return chain; };
  const parts = new Map();
  const joinPart = (m) => { if (typeof m.id !== 'string' || m.id.length > 12 || !Number.isInteger(m.n) || m.n < 1 || m.n > 12 || !Number.isInteger(m.i) || m.i < 0 || m.i >= m.n || typeof m.d !== 'string' || m.d.length > PART) return null;
    const key = m.from + ':' + m.id; let b = parts.get(key); if (!b) { if (parts.size > 20) parts.clear(); b = { n: m.n, got: new Array(m.n), c: 0 }; parts.set(key, b); }
    if (b.n !== m.n || b.got[m.i] !== undefined) return null; b.got[m.i] = m.d; b.c++; if (b.c < b.n) return null; parts.delete(key);
    try { const whole = JSON.parse(b.got.join('')); return whole && typeof whole === 'object' && whole.from === m.from ? whole : null; } catch (x) { return null; } };
  // listen on the room's topic. Resolves once listening, fails if ntfy can't be reached
  function listen(c, got) { if (es) es.close(); return new Promise((ok, no) => { let done = false; const t = setTimeout(() => { if (!done) { done = true; no({ why: 'offline' }); } }, 8000);
    es = new EventSource(NTFY + topic(c) + '/sse'); es.onopen = () => { if (!done) { done = true; clearTimeout(t); ok(); } };
    es.onerror = () => { if (!done && es.readyState === 2) { done = true; clearTimeout(t); no({ why: 'offline' }); } };
    es.onmessage = (e) => { let d, m; try { d = JSON.parse(e.data); m = JSON.parse(d.message); } catch (x) { return; } if (!m || typeof m !== 'object' || m.from === me || typeof m.k !== 'string') return; if (d.id && seen.has(d.id)) return; if (d.id) seen.add(d.id); if (m.k === 'part') { m = joinPart(m); if (!m || typeof m.k !== 'string' || m.k === 'part') return; } got(m); }; }); }
  // ice gathered in one go, so each side sends one note and that's it
  const gathered = (p) => new Promise((ok) => { if (p.iceGatheringState === 'complete') return ok(); const t = setTimeout(ok, 3000); p.addEventListener('icegatheringstatechange', () => { if (p.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); });
  function wire(ch) { ch.onmessage = (e) => { let m; try { if (typeof e.data !== 'string' || e.data.length > MAX + 100) return; m = JSON.parse(e.data); } catch (x) { return; } last = Date.now();
      if (m && m.$ === 'hb') { peerHidden = !!m.h; return; } if (m && m.$ === 'bye') { const o = on; drop(); if (role === 'guest') { role = ''; code = ''; on = null; if (es) es.close(); } o && o.close && o.close('left'); return; }
      on && on.msg && on.msg(m); };
    ch.onopen = () => check(); ch.onclose = () => lost(); }
  function check() { if (up || !rel || !los || rel.readyState !== 'open' || los.readyState !== 'open') return; up = true; last = Date.now(); const back = retry > 0 || peerWas === peer; peerWas = peer; retry = 0; beat(); on && on.open && on.open(back); }
  let peerWas = '';
  function drop() { up = false; clearInterval(hb); try { rel && rel.close(); los && los.close(); pc && pc.close(); } catch (e) {} pc = rel = los = null; }
  function lost() { if (!up) return; drop(); on && on.close && on.close('lost'); if (role === 'guest') knock(); }
  // a tab in the background is slowed by the browser, which isn't the same as gone
  function beat() { clearInterval(hb); hb = setInterval(() => { if (!up) return; try { rel.send(JSON.stringify({ $: 'hb', h: document.hidden ? 1 : 0 })); } catch (e) {} if (Date.now() - last > (peerHidden ? 600000 : 8000)) lost(); }, 1000); }
  const newPc = () => { const p = new RTCPeerConnection({ iceServers: ICE }); p.onconnectionstatechange = () => { if (p === pc && (p.connectionState === 'failed' || p.connectionState === 'closed')) lost(); }; return p; };
  // the guest makes the offer (with both channels), the host answers
  async function offer() { drop(); pc = newPc(); rel = pc.createDataChannel('r', { ordered: true }); los = pc.createDataChannel('l', { ordered: false, maxRetransmits: 0 }); wire(rel); wire(los);
    await pc.setLocalDescription(await pc.createOffer()); await gathered(pc); post({ k: 'offer', from: me, s: pc.localDescription.sdp }); }
  async function answer(m) { drop(); peer = m.from; pc = newPc(); pc.ondatachannel = (e) => { if (e.channel.label === 'r') rel = e.channel; else los = e.channel; wire(e.channel); check(); };
    await pc.setRemoteDescription({ type: 'offer', sdp: m.s }); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc); post({ k: 'answer', from: me, to: peer, s: pc.localDescription.sdp }); }
  // after a drop the guest knocks again every few seconds, until it's back or the game calls close()
  function knock() { const c = code; retry = 1; const t = setInterval(() => { if (role !== 'guest' || code !== c || up) return clearInterval(t); offer().catch(() => {}); }, 4000); }
  const okSdp = (s) => typeof s === 'string' && s.length < 20000 && /^v=0/.test(s);
  return {
    host(o) { if (typeof RTCPeerConnection === 'undefined' || navigator.onLine === false) return Promise.reject({ why: 'offline' }); this.close(); role = 'host'; on = o; code = Array.from({ length: 6 }, () => CODES[Math.floor(Math.random() * CODES.length)]).join(''); peer = ''; peerWas = '';
      return listen(code, (m) => { if (role !== 'host') return; if (m.k === 'offer' && okSdp(m.s)) { if (up && peer && m.from !== peer) return post({ k: 'full', from: me, to: m.from }); if (peer && m.from !== peer && !up && pc) { /* someone new while the old one is reconnecting: let the new one in */ } answer(m).catch(() => {}); } }).then(() => code); },
    join(c, o) { c = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (typeof RTCPeerConnection === 'undefined' || navigator.onLine === false) return Promise.reject({ why: 'offline' }); if (c.length !== 6 || [...c].some((x) => !CODES.includes(x))) return Promise.reject({ why: 'nocode' });
      this.close(); role = 'guest'; code = c; on = null; peerWas = ''; retry = 0;
      return new Promise((ok, no) => { let done = false; const fail = (why) => { if (done) return; done = true; this.close(); no({ why }); };
        const t = setTimeout(() => fail('nocode'), 15000);
        listen(c, (m) => { if (role !== 'guest' || m.to !== me) return; if (m.k === 'full') { clearTimeout(t); return fail('full'); }
          if (m.k === 'answer' && okSdp(m.s) && pc && pc.signalingState === 'have-local-offer') { peer = m.from; pc.setRemoteDescription({ type: 'answer', sdp: m.s }).catch(() => {}); } })
          .then(() => { on = { open: (back) => { if (!done) { done = true; clearTimeout(t); ok(); } o && o.open && o.open(back); }, msg: (m) => o && o.msg && o.msg(m), close: (w) => o && o.close && o.close(w) }; return offer(); })
          .catch((e) => { clearTimeout(t); fail(e && e.why || 'offline'); }); }); },
    send(msg, loose) { if (!up) return false; let s; try { s = JSON.stringify(msg); } catch (e) { return false; } if (!s || s.length > MAX) return false; const ch = loose ? los : rel; if (!ch || ch.readyState !== 'open') return false; try { ch.send(s); return true; } catch (e) { return false; } },
    close() { if (up && rel) { try { rel.send(JSON.stringify({ $: 'bye' })); } catch (e) {} const p = pc, r = rel, l = los; up = false; clearInterval(hb); pc = rel = los = null; setTimeout(() => { try { r.close(); l && l.close(); p && p.close(); } catch (e) {} }, 300); } else drop(); if (es) { es.close(); es = null; } role = ''; code = ''; on = null; peer = ''; },
    get up() { return up; }, get role() { return role; }, get code() { return code; }, real: true,
  };
})();
addEventListener('pagehide', () => { if (window.LINK && window.LINK.real) window.LINK.close(); });

const pick = new URLSearchParams(location.search).get('link');
window.LINK = pick === 'local' || typeof RTCPeerConnection === 'undefined' ? LOCAL : REAL;
})();
