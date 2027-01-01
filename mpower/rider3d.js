/* mPower graph rider in 3D (30 Dec 2026, camera drag and speed 1 Jan 2027). Author: Salman Kabani. rider.js loads this, and three.rider.js before it, only when a ride starts.
   R3D.start(o) builds the coaster from o.pts (graph units, 1 across = 1 up), rides it, then calls o.done(skipped) once.
   It never changes the track: every point comes from the equation. Leaving frees every geometry, texture and listener.
   1 Jan 2027: drag to look around on every camera (wheel or pinch to zoom, Reset view puts it back), and a speed pill from Slow 0.5x to Insane 3x.
   The drag code is our own (no OrbitControls, nothing from the web). Speed only changes how fast the cart moves, never the track, stars or judging. */
(() => {
const T3 = window.THREE_R;
const CAMS = ['cart', 'behind', 'side'], CAMN = { cart: 'On the cart', behind: 'Behind', side: 'From the side' };
function start(o) {
  const pts = o.pts || []; if (pts.length < 2) throw new Error('no track');
  const host = document.createElement('div'); host.className = 'gr3'; host.setAttribute('role', 'dialog'); host.setAttribute('aria-label', 'Graph rider in 3D');
  host.innerHTML = '<div class="gpl gtl"><span class="gpill" id="g3t"></span><span class="gpill" id="g3s" hidden></span></div><div class="gpl gtr"><button type="button" class="gsm" id="g3r" hidden>Reset view</button><button type="button" id="g3v"></button><button type="button" id="g3c"></button><button type="button" id="g3m" aria-pressed="false">Calmer ride</button><button type="button" class="grp" id="g3k">Skip</button></div>';
  host.querySelector('#g3t').textContent = o.title || 'Graph rider';
  document.body.appendChild(host);
  const bag = new Set(), offs = [], V = (x, y, z) => new T3.Vector3(x, y, z); let raf = 0, dead = false, renderer = null, scene = null, frames = 0, slow = 0;
  const on = (el, ev, fn, opt) => { el.addEventListener(ev, fn, opt); offs.push(() => el.removeEventListener(ev, fn, opt)); };
  function free() { cancelAnimationFrame(raf); offs.splice(0).forEach((f) => f()); if (scene) scene.traverse((ob) => { if (ob.geometry) bag.add(ob.geometry); const ms = Array.isArray(ob.material) ? ob.material : ob.material ? [ob.material] : []; ms.forEach((m) => { bag.add(m); if (m.map) bag.add(m.map); }); if (ob.isInstancedMesh) bag.add(ob); });
    bag.forEach((x) => { try { x.dispose(); } catch (e) {} }); bag.clear(); if (renderer) { renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.width = renderer.domElement.height = 1; } scene = renderer = null; host.remove(); }
  const kill = (skipped) => { if (dead) return; dead = true; free(); if (o.done) o.done(skipped); };
  try {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  renderer = new T3.WebGLRenderer({ antialias: dpr < 2, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false });
  renderer.setPixelRatio(dpr); host.prepend(renderer.domElement);
  scene = new T3.Scene(); scene.background = new T3.Color('#8fd3f4');
  scene.add(new T3.HemisphereLight('#ffffff', '#e3efd6', 2.4)); const sun = new T3.DirectionalLight('#ffffff', 1.3); sun.position.set(-4, 12, 9); scene.add(sun);
  const mat = (c, x) => new T3.MeshLambertMaterial(Object.assign({ color: c, flatShading: true }, x));
  // ---- frames along the path: T forward, U up, B sideways (parallel transport, then the corkscrew's roll)
  const n = pts.length, P = pts.map((p) => V(p.x, p.y, p.z || 0)), Tg = [], U = [], B = [], cum = [0];
  for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)]; const t = b.clone().sub(a); if (t.lengthSq() < 1e-12) t.set(1, 0, 0); Tg.push(t.normalize()); if (i) cum.push(cum[i - 1] + P[i].distanceTo(P[i - 1])); }
  let up = V(0, 1, 0); for (let i = 0; i < n; i++) { up = up.clone().sub(Tg[i].clone().multiplyScalar(up.dot(Tg[i]))); if (up.lengthSq() < 1e-8) up = V(0, 0, 1).cross(Tg[i]); up.normalize(); let u = up.clone(), s = Tg[i].clone().cross(u).normalize(); if (pts[i].r) { u.applyAxisAngle(Tg[i], pts[i].r); s.applyAxisAngle(Tg[i], pts[i].r); } U.push(u); B.push(s); }
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; P.forEach((p) => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }); (o.stars || []).forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
  const gy = Math.min(-8.5, y0 - 1.5), cx = (x0 + x1) / 2;
  scene.fog = new T3.Fog('#8fd3f4', 40 + (x1 - x0), 120 + (x1 - x0));
  // ---- track: two rails and a spine as tubes, sleepers and supports as one instanced shape each
  const tube = (off, r, side) => { const N = 6, pos = [], idx = []; for (let i = 0; i < n; i++) { const c = P[i].clone().addScaledVector(B[i], off[0]).addScaledVector(U[i], off[1]); for (let k = 0; k < N; k++) { const a = k / N * Math.PI * 2, v = c.clone().addScaledVector(U[i], Math.cos(a) * r).addScaledVector(B[i], Math.sin(a) * r); pos.push(v.x, v.y, v.z); } if (i) for (let k = 0; k < N; k++) { const a = (i - 1) * N + k, b = (i - 1) * N + (k + 1) % N; idx.push(a, b, a + N, b, b + N, a + N); } }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return new T3.Mesh(g, side); };
  const railM = mat('#FFCB05', { flatShading: false }), spineM = mat('#6E2585', { flatShading: false });
  scene.add(tube([.24, .03], .05, railM), tube([-.24, .03], .05, railM), tube([0, -.13], .075, spineM));
  const m4 = new T3.Matrix4(), q = new T3.Quaternion(), sc = V(1, 1, 1);
  const at = (s) => { let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; cum[m] <= s ? (lo = m) : (hi = m); } const f = cum[hi] > cum[lo] ? (s - cum[lo]) / (cum[hi] - cum[lo]) : 0; return { i: lo, f, p: P[lo].clone().lerp(P[hi], f), t: Tg[lo].clone().lerp(Tg[hi], f).normalize(), u: U[lo].clone().lerp(U[hi], f).normalize(), b: B[lo].clone().lerp(B[hi], f).normalize() }; };
  const L = cum[n - 1], nSl = Math.max(2, Math.floor(L / .3)), sleepers = new T3.InstancedMesh(new T3.BoxGeometry(.07, .05, .62), mat('#571a6b'), nSl);
  for (let k = 0; k < nSl; k++) { const a = at(k * L / (nSl - 1) * .9999); m4.makeBasis(a.t, a.u, a.b).setPosition(a.p.addScaledVector(a.u, -.05)); sleepers.setMatrixAt(k, m4); } scene.add(sleepers);
  const sup = []; let lastX = -1e9; for (let s = .3; s < L; s += .1) { const a = at(s); if (pts[a.i].lp) continue; if (Math.abs(a.p.x - lastX) < 1) continue; if (a.p.y - gy > .4) { sup.push(a.p); lastX = a.p.x; } }
  if (sup.length) { const sm = new T3.InstancedMesh(new T3.CylinderGeometry(.06, .08, 1, 6), mat('#E4D7ED'), sup.length); sup.forEach((p, k) => { const h = p.y - .16 - gy; m4.compose(V(p.x, gy + h / 2, p.z), q.identity(), V(1, h, 1)); sm.setMatrixAt(k, m4); }); scene.add(sm); }
  // ---- ground, trees and clouds (same every time for the same track)
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const ground = new T3.Mesh(new T3.PlaneGeometry(400, 400), mat('#9ed67a', { flatShading: false })); ground.rotation.x = -Math.PI / 2; ground.position.y = gy; scene.add(ground);
  const nT = 18, cone = new T3.InstancedMesh(new T3.ConeGeometry(.9, 2.2, 6), mat('#4f9a4a'), nT), trunk = new T3.InstancedMesh(new T3.CylinderGeometry(.14, .2, .8, 5), mat('#8a5a3c'), nT);
  for (let k = 0; k < nT; k++) { const z = (rnd() < .5 ? -1 : 1) * (4.5 + rnd() * 10), x = x0 - 8 + rnd() * (x1 - x0 + 16), s = .7 + rnd() * .7; m4.compose(V(x, gy + .4 * s, z), q.identity(), V(s, s, s)); trunk.setMatrixAt(k, m4); m4.compose(V(x, gy + (.8 + 1.1) * s, z), q.identity(), V(s, s, s)); cone.setMatrixAt(k, m4); } scene.add(cone, trunk);
  const nC = 18, cloud = new T3.InstancedMesh(new T3.IcosahedronGeometry(1, 0), mat('#ffffff'), nC); for (let k = 0; k < nC; k += 3) { const x = x0 - 6 + rnd() * (x1 - x0 + 12), y = Math.max(y1, 4) + 5 + rnd() * 4, z = -6 - rnd() * 14; for (let j = 0; j < 3; j++) { const s = .9 + rnd() * .7; m4.compose(V(x + (j - 1) * 1.3, y + (j === 1 ? .4 : 0), z), q.identity(), V(s * 1.2, s * .8, s)); cloud.setMatrixAt(k + j, m4); } } scene.add(cloud);
  // ---- axes and grid behind the track, for matching the ride to the graph (side camera)
  { const zA = -1.2, gx0 = Math.floor(x0) - 1, gx1 = Math.ceil(x1) + 1, gy0 = Math.max(Math.floor(y0) - 1, Math.ceil(gy)), gy1 = Math.ceil(Math.max(y1, 0)) + 1, ln = [];
    const step = Math.max(1, Math.ceil(Math.max(gx1 - gx0, gy1 - gy0) / 30));
    for (let x = Math.ceil(gx0 / step) * step; x <= gx1; x += step) ln.push(x, gy0, zA, x, gy1, zA); for (let y = Math.ceil(gy0 / step) * step; y <= gy1; y += step) ln.push(gx0, y, zA, gx1, y, zA);
    const lg = new T3.BufferGeometry(); lg.setAttribute('position', new T3.Float32BufferAttribute(ln, 3)); scene.add(new T3.LineSegments(lg, new T3.LineBasicMaterial({ color: '#cfe4f1' })));
    const axM = mat('#8fa9bb', { flatShading: false }), bar = (w, h, x, y) => { const m = new T3.Mesh(new T3.BoxGeometry(w, h, .04), axM); m.position.set(x, y, zA + .02); scene.add(m); };
    if (gy0 <= 0 && gy1 >= 0) bar(gx1 - gx0, .06, (gx0 + gx1) / 2, 0); if (gx0 <= 0 && gx1 >= 0) bar(.06, gy1 - gy0, 0, (gy0 + gy1) / 2);
    const label = (txt, x, y) => { const c = document.createElement('canvas'); c.width = 96; c.height = 48; const g = c.getContext('2d'); g.font = '700 30px Flex,"Segoe UI",sans-serif'; g.fillStyle = '#5d7688'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 48, 26); const tx = new T3.CanvasTexture(c), sp = new T3.Sprite(new T3.SpriteMaterial({ map: tx, transparent: true, depthWrite: false })); sp.scale.set(.9, .45, 1); sp.position.set(x, y, zA + .05); scene.add(sp); };
    const ls = step * 2, fmt = (v) => String(v).replace('-', '\u2212'); let nl = 0;
    if (gy0 <= 0 && gy1 >= 0) for (let x = Math.ceil(gx0 / ls) * ls; x <= gx1 && nl < 40; x += ls) if (x) { label(fmt(x), x, -.45); nl++; }
    if (gx0 <= 0 && gx1 >= 0) for (let y = Math.ceil(gy0 / ls) * ls; y <= gy1 && nl < 60; y += ls) if (y) { label(fmt(y), -.5, y); nl++; } }
  // ---- stars and rocks
  const shp = new T3.Shape(); for (let k = 0; k < 10; k++) { const r = k % 2 ? .24 : .55, a = Math.PI / 2 + k * Math.PI / 5; k ? shp.lineTo(Math.cos(a) * r, Math.sin(a) * r) : shp.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const starG = new T3.ExtrudeGeometry(shp, { depth: .3, bevelEnabled: false }); starG.translate(0, 0, -.15); const starM = mat('#FFCB05', { emissive: '#6b5200' });
  const stars = (o.stars || []).map(([x, y], k) => { const m = new T3.Mesh(starG, starM); m.position.set(x, y, 0); scene.add(m); return { m, at: o.ev && o.ev.st ? o.ev.st[k] : -1, hit: false, k }; });
  const rockG = new T3.DodecahedronGeometry(.42, 0), rockM = mat('#8d8f93'); (o.rocks || []).forEach(([x, y]) => { const m = new T3.Mesh(rockG, rockM); m.position.set(x, y, 0); m.rotation.set(.4, .7, 0); scene.add(m); });
  const NP = 90, parts = new T3.InstancedMesh(new T3.BoxGeometry(.1, .1, .1), mat('#FFCB05', { emissive: '#6b5200' }), NP), live = []; m4.makeScale(0, 0, 0); for (let k = 0; k < NP; k++) parts.setMatrixAt(k, m4); scene.add(parts);
  const burst = (p) => { for (let k = 0; k < 15; k++) live.push({ p: p.clone(), v: V(rnd() * 6 - 3, rnd() * 5 - 1, rnd() * 6 - 3), t: 0, slot: (live.length + k) % NP }); };
  // ---- the cart with Blue in it, made of simple shapes. Faces +x; +y is up; +z is the side
  const BL = o.blue || {}, cart = new T3.Group(), add = (g, m, x, y, z, s, r) => { const me = new T3.Mesh(g, m); me.position.set(x, y, z); if (s) me.scale.set(s[0], s[1], s[2]); if (r) me.rotation.set(r[0], r[1], r[2]); cart.add(me); return me; };
  const purp = mat('#6E2585', { flatShading: false }), yel = mat('#FFCB05', { flatShading: false }), dark = mat('#2a2238');
  add(new T3.BoxGeometry(.92, .3, .64), purp, 0, .2, 0); add(new T3.BoxGeometry(.18, .36, .66), yel, .4, .26, 0); add(new T3.BoxGeometry(.12, .42, .66), purp, -.42, .3, 0);
  const wh = new T3.CylinderGeometry(.09, .09, .06, 10); [[.3, .29], [.3, -.29], [-.3, .29], [-.3, -.29]].forEach(([x, z]) => add(wh, dark, x, .04, z, null, [Math.PI / 2, 0, 0]));
  const body = mat(BL.BODY || '#5E9FD0', { flatShading: false }), arm = mat(BL.DARK || '#5087b0', { flatShading: false }), hand = mat(BL.HAND || '#69b2e9', { flatShading: false });
  const sph = new T3.SphereGeometry(1, 18, 12); add(sph, body, -.05, .55, 0, [.3, .3, .3]);
  const eye = mat('#3b2418', { flatShading: false }); [-1, 1].forEach((sd) => { add(sph, eye, .22, .6, sd * .1, [.025, .05, .034]); add(sph, mat('#f3a6b8', { flatShading: false, transparent: true, opacity: .55 }), .2, .5, sd * .18, [.02, .03, .05]); });
  add(new T3.TorusGeometry(.055, .012, 6, 14, Math.PI), mat(BL.INK && BL.INK !== '#ffffff' ? BL.INK : '#1C1D22'), .23, .5, 0, null, [Math.PI, Math.PI / 2, 0]);
  const armG = new T3.CylinderGeometry(.035, .035, .34, 6); [-1, 1].forEach((sd) => { add(armG, arm, -.08, .82, sd * .27, null, [sd * .5, 0, 0]); add(sph, hand, -.08, .98, sd * .36, [.06, .06, .06]); });
  scene.add(cart);
  // ---- cameras and the switches
  let calm = !!o.calm, cam = calm ? 'side' : 'cart', shake = 0, fit = null; const camera = new T3.PerspectiveCamera(70, 1, .05, 500);
  const fov = () => (cam === 'side' ? (calm ? 38 : 42) : calm ? 52 : cam === 'cart' ? 78 : 66);
  const size = () => { const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = fov(); camera.updateProjectionMatrix();
    const f = camera.fov * Math.PI / 360, bw = x1 - x0 + 2.5, bh = Math.max(y1, 0) - Math.min(y0, 0) + 3, d = Math.max(bh / 2 / Math.tan(f), bw / 2 / Math.tan(f) / camera.aspect) + 1.5; fit = { x: cx, y: (Math.max(y1, 0) + Math.min(y0, 0)) / 2, d: Math.max(6, d) }; };
  const bC = host.querySelector('#g3c'), bM = host.querySelector('#g3m'), bK = host.querySelector('#g3k'), sPill = host.querySelector('#g3s'), bR = host.querySelector('#g3r'), bV = host.querySelector('#g3v');
  // ---- speed: the pill steps Slow, Normal, Fast, Turbo, Insane. Calmer ride keeps the pick but never goes above 1.5x (rider.js works that out)
  const SPS = o.speeds && o.speeds.length ? o.speeds : [{ k: 'normal', n: 'Normal', x: 1 }], spOf = (k) => SPS.find((d) => d.k === k) || SPS.find((d) => d.x === 1) || SPS[0];
  let spk = spOf(o.speedKey).k; const sx = () => (o.speedX ? o.speedX(spk, calm) : spOf(spk).x), fx = (x) => String(x) + 'x';
  const paintSp = () => { const d = spOf(spk), e = sx(); bV.textContent = 'Speed: ' + d.n + ' ' + fx(d.x) + (e < d.x ? ', calm ' + fx(e) : ''); bV.setAttribute('aria-label', 'Change speed. Now: ' + d.n + ', ' + fx(e)); };
  const setSpeed = (k) => { if (!SPS.some((d) => d.k === k)) return; spk = k; if (o.setSpeed) o.setSpeed(k); paintSp(); };
  // ---- dragging the view. T* is where the finger left it, v* is what is shown and eases after it (slowly on Calmer ride, so nothing jumps)
  const LIM = { cart: { y: 2.4, p0: -1, p1: 1, z0: .7, z1: 2.5, r: 0 }, behind: { y: 3.1, p0: -.15, p1: 1.35, z0: .5, z1: 3, r: 1.6 }, side: { y: 1.4, p0: -.3, p1: 1.3, z0: .5, z1: 3, r: 3 } };
  let Ty = 0, Tp = 0, Tz = 1, vy = 0, vp = 0, vz = 1, drags = 0, gap = Infinity; const ptr = new Map(); let pinch = 0;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), clampView = () => { const l = LIM[cam]; Ty = cl(Ty, -l.y, l.y); Tz = cl(Tz, l.z0, l.z1); if (cam === 'cart') Tp = cl(Tp, l.p0, l.p1); else Tp = cl(Tp, -1.6, 1.6); };
  const moved = () => Math.abs(Ty) > .02 || Math.abs(Tp) > .02 || Math.abs(Tz - 1) > .02, showR = () => { const h = !moved(); if (bR.hidden !== h) bR.hidden = h; };
  const resetView = (now) => { Ty = Tp = 0; Tz = 1; if (now) { vy = vp = 0; vz = 1; } showR(); };
  const zoomBy = (f) => { if (isFinite(f) && f > 0) { Tz *= f; clampView(); showR(); } }, far = () => { const a = [...ptr.values()]; return a.length > 1 ? Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) : 0; };
  const paint = () => { bC.textContent = 'Camera: ' + CAMN[cam]; bC.setAttribute('aria-label', 'Switch camera. Now: ' + CAMN[cam]); bM.setAttribute('aria-pressed', calm ? 'true' : 'false'); bM.textContent = calm ? 'Calmer ride: on' : 'Calmer ride'; paintSp(); size(); };
  const setCam = (c) => { cam = CAMS.includes(c) ? c : 'behind'; camInit = false; resetView(true); paint(); }, setCalm = (v) => { calm = !!v; if (o.setCalm) o.setCalm(calm); paint(); };
  on(bC, 'click', () => setCam(CAMS[(CAMS.indexOf(cam) + 1) % 3])); on(bM, 'click', () => setCalm(!calm)); on(bK, 'click', () => kill(true));
  on(bR, 'click', () => resetView(false)); on(bV, 'click', () => setSpeed(SPS[(SPS.indexOf(spOf(spk)) + 1) % SPS.length].k));
  // a press on a button stays a tap on that button, even if the finger slides off before letting go. Anywhere else it drags the view. Nothing reaches the game behind, and the page never scrolls
  const onBtn = (e) => (e.target && e.target.closest ? e.target.closest('button') : null); let tapB = null, tapId = null;
  on(host, 'pointerdown', (e) => { const bt = onBtn(e); if (bt) { tapB = bt; tapId = e.pointerId; return; } e.preventDefault(); e.stopPropagation(); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { host.setPointerCapture(e.pointerId); } catch (er) {} pinch = far(); });
  on(host, 'pointermove', (e) => { const p = ptr.get(e.pointerId); if (!p) return; e.preventDefault(); e.stopPropagation(); const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (ptr.size === 1) { const k = 2.6 / Math.max(300, host.clientHeight || innerHeight); Ty += dx * k; Tp += dy * k; if (dx || dy) drags++; } else { const g = far(); if (pinch > 0 && g > 0) Tz *= g / pinch; pinch = g; } clampView(); showR(); });
  const lift = (e) => { if (tapB && e.pointerId === tapId) { const bt = tapB; tapB = null; if (e.type === 'pointerup' && !bt.contains(e.target) && bt.isConnected) bt.click(); return; } if (!ptr.delete(e.pointerId)) return; e.stopPropagation(); try { host.releasePointerCapture(e.pointerId); } catch (er) {} pinch = far(); };
  on(host, 'pointerup', lift); on(host, 'pointercancel', lift); on(host, 'lostpointercapture', lift);
  on(host, 'wheel', (e) => { e.preventDefault(); e.stopPropagation(); const d = e.deltaMode ? e.deltaY * 33 : e.deltaY; zoomBy(Math.exp(-cl(d, -120, 120) * .0015)); }, { passive: false });
  on(host, 'touchmove', (e) => e.preventDefault(), { passive: false }); on(host, 'contextmenu', (e) => e.preventDefault());
  on(window, 'resize', size); on(window, 'keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); kill(true); } else if ((e.key === 'c' || e.key === 'C') && !e.ctrlKey && !e.metaKey) { e.stopPropagation(); setCam(CAMS[(CAMS.indexOf(cam) + 1) % 3]); } else if ((e.key === 'r' || e.key === 'R') && !e.ctrlKey && !e.metaKey && moved()) { e.stopPropagation(); resetView(false); } }, true);
  const nS = stars.length; let got = 0; const sp = () => { if (!nS) return; sPill.hidden = false; sPill.textContent = '\u2605 ' + got + ' of ' + nS; }; sp();
  paint();
  // ---- the ride: speed comes from height, never below the chain lift
  const end = o.ev && o.ev.end >= 0 ? Math.min(n - 1, o.ev.end) : n - 1, sEnd = cum[end], h0 = P[0].y, speed = o.speed || (() => 3), spAt = o.speedAt || ((a, b, x) => x * speed(a, b)), bumps = (o.joins || []).filter((j) => j.kind === 'bump').map((j) => ({ x: j.x, done: false }));
  // the cart moves in small steps (o.advance, at most .08 long), so at 3x every star and bump along the way is still checked in order
  const iAt = (d) => { let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; cum[m] <= d ? (lo = m) : (hi = m); } return [lo, hi]; }, yAt = (d) => { const [lo, hi] = iAt(d), f = cum[hi] > cum[lo] ? (d - cum[lo]) / (cum[hi] - cum[lo]) : 0; return P[lo].y + (P[hi].y - P[lo].y) * f; };
  const advance = o.advance || ((d, e, t, v, ds, each) => { d = Math.min(e, d + v(d) * t); each(d); return d; });
  const catchAt = (d) => { const [lo, hi] = iAt(d), i = d >= cum[hi] - 1e-9 ? hi : lo; stars.forEach((st) => { if (!st.hit && st.at >= 0 && i >= st.at) { st.hit = true; st.m.visible = false; burst(st.m.position); got++; sp(); if (o.onStar) o.onStar(st.k); } }); bumps.forEach((b) => { if (!b.done && !pts[i].lp && pts[i].x >= b.x) { b.done = true; if (!calm) shake = .35; } }); };
  let xCur = sx(), steps = 0;
  let s = 0, fin = 0, last = performance.now(), tt = 0; const look = V(0, 0, 0), WUP = V(0, 1, 0), want = V(0, 0, 0), chase = V(0, 0, 0); let camInit = false;
  const frame = (now) => { if (dead) return; raf = requestAnimationFrame(frame); if (o.alive && !o.alive()) return kill('gone'); const rdt = Math.min(.05, Math.max(0, (now - last) / 1000)), dt = rdt * (o.rate || 1); last = now; tt += dt; frames++; if (dt > .034) slow++;
    xCur += (sx() - xCur) * (1 - Math.exp(-rdt * 4));
    if (!fin) { s = advance(s, sEnd, dt, (d) => spAt(h0, yAt(d), xCur), .08, (d) => { steps++; catchAt(d); }); if (s >= sEnd) { fin = now; if (o.ev && o.ev.rock) shake = calm ? 0 : .5; } } else if (now - fin > (o.ev && o.ev.rock ? 900 : 650)) return kill(false);
    const a = at(s); stars.forEach((st) => { st.m.quaternion.copy(camera.quaternion); st.m.rotateZ(tt * 1.2 + st.k); });
    m4.makeBasis(a.t, a.u, a.b).setPosition(a.p.clone().addScaledVector(a.u, .1)); cart.matrixAutoUpdate = false; cart.matrix.copy(m4); cart.matrixWorldNeedsUpdate = true;
    for (let k = live.length - 1; k >= 0; k--) { const pt = live[k]; pt.t += dt; pt.v.y -= 6 * dt; pt.p.addScaledVector(pt.v, dt); const z = Math.max(0, 1 - pt.t / .8); m4.compose(pt.p, q.identity(), sc.set(z, z, z)); parts.setMatrixAt(pt.slot, m4); if (pt.t > .8) live.splice(k, 1); } parts.instanceMatrix.needsUpdate = true;
    const upv = calm ? WUP : a.u;
    if (cam === 'side') { camera.up.copy(WUP); camera.position.set(fit.x, fit.y, fit.d); look.set(fit.x, fit.y, 0); }
    else if (cam === 'cart') { camera.up.copy(upv); camera.position.copy(a.p).addScaledVector(a.u, 1.2).addScaledVector(a.t, -.1); look.copy(a.p).addScaledVector(a.t, 5).addScaledVector(a.u, -.3); }
    else { camera.up.copy(calm ? WUP : V(0, 1, 0).lerp(a.u, .35).normalize()); if (pts[a.i].lp) { want.copy(a.p).add(V(0, .8, 6)); } else { const fl = V(a.t.x, 0, a.t.z); if (fl.lengthSq() < 1e-4) fl.set(1, 0, 0); fl.normalize(); want.copy(a.p).addScaledVector(fl, -3.6).addScaledVector(WUP, 1.9).add(V(0, 0, calm ? 1.4 : .7)); } if (!camInit) { chase.copy(want); camInit = true; } chase.lerp(want, 1 - Math.exp(-dt * 5 * Math.max(1, xCur))); camera.position.copy(chase); look.copy(a.p).addScaledVector(a.t, 1).addScaledVector(WUP, .4); }
    // the dragged view on top: the cart camera turns its head, the other two swing round what they look at. Never under the ground, never inside the track
    { const e = 1 - Math.exp(-rdt * (calm ? 4 : 22)); vy += (Ty - vy) * e; vp += (Tp - vp) * e; vz = Math.exp(Math.log(vz) + (Math.log(Tz) - Math.log(vz)) * e);
      const fw = fov() / (cam === 'cart' ? vz : 1); if (Math.abs(camera.fov - fw) > 1e-4) { camera.fov = fw; camera.updateProjectionMatrix(); }
      if (Math.abs(vy) > 1e-4 || Math.abs(vp) > 1e-4 || Math.abs(vz - 1) > 1e-4) { const l = LIM[cam];
        if (cam === 'cart') { const d = look.clone().sub(camera.position); d.applyAxisAngle(camera.up, vy); const r = d.clone().cross(camera.up); if (r.lengthSq() > 1e-8) d.applyAxisAngle(r.normalize(), vp); look.copy(camera.position).add(d); }
        else { const off = camera.position.clone().sub(look); off.applyAxisAngle(WUP, vy); const len = off.length() || 1, el0 = Math.asin(cl(off.y / len, -1, 1)); Tp = cl(Tp, l.p0 - el0, l.p1 - el0); const el = cl(el0 + vp, l.p0, l.p1), hz = V(off.x, 0, off.z); if (hz.lengthSq() < 1e-8) hz.set(0, 0, 1); hz.normalize(); const r = Math.max(l.r, len / vz);
          camera.position.copy(look).addScaledVector(hz, Math.cos(el) * r).add(V(0, Math.sin(el) * r, 0));
          let best = Infinity, bi = 0; for (let i = 0; i < n; i++) { const q2 = P[i].distanceToSquared(camera.position); if (q2 < best) { best = q2; bi = i; } } best = Math.sqrt(best); if (best < .9) { const pv = camera.position.clone().sub(P[bi]); if (pv.lengthSq() < 1e-8) pv.set(0, 1, 0); camera.position.copy(P[bi]).addScaledVector(pv.normalize(), .9); } gap = camera.position.distanceTo(P[bi]); }
        camera.position.y = Math.max(camera.position.y, gy + .5); } }
    if (shake > 0) { shake -= dt; const k = shake * .25; camera.position.add(V((rnd() - .5) * k, (rnd() - .5) * k, (rnd() - .5) * k)); }
    camera.lookAt(look); renderer.render(scene, camera); };
  raf = requestAnimationFrame(frame);
  bK.focus({ preventScroll: true });
  return { stop: () => kill(true), cam: setCam, calm: setCalm, get mode() { return cam; }, get isCalm() { return calm; }, get frames() { return frames; }, get slow() { return slow; }, get progress() { return sEnd ? s / sEnd : 1; },
    speed: setSpeed, get speedKey() { return spk; }, get speedX() { return sx(); }, get xNow() { return xCur; }, get steps() { return steps; }, resetView: () => resetView(false),
    get view() { return { yaw: Ty, pitch: Tp, zoom: Tz, shown: [vy, vp, vz], drags, gap, fov: camera.fov, y: camera.position.y, ground: gy, reset: !bR.hidden }; } };
  } catch (e) { dead = true; free(); throw e; }
}
window.R3D = { start, version: 1 };
})();
