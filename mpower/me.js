// The player as a person: drawn in code so the arms and legs really move.
// Flat colours, no outlines, same proportions as the island people (400 units tall, feet at 0,0).
(() => {
  const TAU = Math.PI * 2, D = Math.PI / 180;
  // a darker or lighter version of a colour
  const mix = (h, k) => { const n = parseInt(h.slice(1), 16), t = k < 0 ? 20 : 255, a = Math.abs(k); return '#' + [16, 8, 0].map((s) => Math.round(((n >> s) & 255) * (1 - a) + t * a).toString(16).padStart(2, '0')).join(''); };
  const line = (c, col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
  const oval = (c, col, x, y, rx, ry, r = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, r, 0, TAU); c.fill(); };
  const path = (c, col, f) => { c.fillStyle = col; c.beginPath(); f(c); c.closePath(); c.fill(); };
  const HIP = -140, TH = 64, SH = 58, SHO = -238, UA = 58, FA = 52;

  // where each joint ends up. th = thigh, kn = knee bend, both in degrees, forward is +x
  const legAt = (x, th, kn) => { const a = th * D, b = (th - kn) * D, kx = x + Math.sin(a) * TH, ky = HIP + Math.cos(a) * TH; return { x, kx, ky, ax: kx + Math.sin(b) * SH, ay: ky + Math.cos(b) * SH, b }; };
  function legSide(c, L, col, shoe) {
    line(c, col, 42, L.x, HIP, L.kx, L.ky); line(c, col, 36, L.kx, L.ky, L.ax, L.ay - 6);
    c.save(); c.translate(L.ax, L.ay); c.rotate(-L.b * .55); foot(c, shoe); c.restore();
  }
  function foot(c, shoe) {
    path(c, shoe, () => { c.moveTo(-19, -14); c.lineTo(17, -14); c.quadraticCurveTo(20, -4, 34, -1); c.quadraticCurveTo(41, 2, 40, 11); c.lineTo(-19, 11); c.quadraticCurveTo(-24, -4, -19, -14); });
    c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-20, 9, 61, 8, 4); c.fill();
  }
  function armSide(c, x, a, bend, o, near) {
    const top = near ? o.top : mix(o.top, -.14), skin = near ? o.skin : mix(o.skin, -.12);
    const r = a * D, q = (a + bend) * D, ex = x + Math.sin(r) * UA, ey = SHO + Math.cos(r) * UA, hx = ex + Math.sin(q) * FA, hy = ey + Math.cos(q) * FA;
    line(c, skin, 26, x, SHO, ex, ey, hx, hy); oval(c, skin, hx + Math.sin(q) * 6, hy + Math.cos(q) * 6, 14, 15);
    line(c, top, 37, x, SHO, x + Math.sin(r) * 34, SHO + Math.cos(r) * 34);
    return { x: ex + (hx - ex) * .72, y: ey + (hy - ey) * .72, a: -q };
  }
  function watch(c, w) { c.save(); c.translate(w.x, w.y); c.rotate(w.a); c.fillStyle = '#4a3427'; c.beginPath(); c.roundRect(-13, -6, 26, 12, 4); c.fill(); oval(c, '#fff', 0, 0, 9, 9); oval(c, '#8fb7d8', 0, 0, 6, 6); c.restore(); }

  // hair behind the head, then the head, then hair in front. v: front, side, back. s = how far it swings
  function hairBack(c, o, v, s) {
    const h = o.hairc, d = mix(h, -.25), k = o.hair;
    if (k === 'pony') {
      if (v === 'side') path(c, d, () => { c.moveTo(-26, -366); c.bezierCurveTo(-70, -392 + s, -96, -350, -86 - s * .6, -296 + s); c.bezierCurveTo(-80 - s, -272, -70 - s, -262, -62 - s, -258); c.bezierCurveTo(-62, -300, -52, -330, -26, -340); });
      else if (v === 'back') { path(c, d, () => { c.moveTo(-13, -384); c.bezierCurveTo(-34, -372, -30, -310, -20 + s, -276); c.quadraticCurveTo(-8 + s, -244, 2 + s, -240); c.quadraticCurveTo(14 + s, -250, 22 + s, -280); c.bezierCurveTo(32, -312, 34, -372, 13, -384); }); line(c, '#6E2585', 9, -11, -378, 11, -378); }
      else path(c, d, () => { const m = -34; c.moveTo(m - 4, -380); c.bezierCurveTo(m - 50, -404, m - 62, -350, m - 46 + s, -290); c.bezierCurveTo(m - 40 + s, -272, m - 28 + s, -262, m - 20 + s, -258); c.bezierCurveTo(m - 8, -300, m + 4, -330, m + 10, -356); });
    }
    if (k === 'long') path(c, d, () => { c.moveTo(-46, -330); c.lineTo(-52 + s * .4, -236); c.quadraticCurveTo(0, -218, 52 + s * .4, -236); c.lineTo(46, -330); });
    if (k === 'bun') oval(c, d, v === 'side' ? -34 : 0, -392, 23, 21);
    if (k === 'curly') for (let i = 0; i < 7; i++) oval(c, d, -52 + i * 17.4, -300 - Math.sin(i / 6 * Math.PI) * 66, 25, 25);
  }
  function headFront(c, o, turn, blink, happy, v) {
    const sk = o.skin, sd = mix(sk, -.16), h = o.hairc, x = turn * 9;
    line(c, sd, 30, 0, -262, 0, -246);
    if (v !== 'back') { oval(c, sk, -40 + turn * 3, -306, 9, 12); oval(c, sk, 40 + turn * 3, -306, 9, 12); }
    path(c, sk, () => { c.moveTo(-41, -330); c.bezierCurveTo(-41, -386, 41, -386, 41, -330); c.bezierCurveTo(42, -290, 24, -264, 0, -264); c.bezierCurveTo(-24, -264, -42, -290, -41, -330); });
    if (v === 'back') { if (o.hair !== 'none') { path(c, h, () => { c.moveTo(-45, -318); c.bezierCurveTo(-54, -396, 54, -396, 45, -318); c.bezierCurveTo(44, -286, 26, -272, 0, -272); c.bezierCurveTo(-26, -272, -44, -286, -45, -318); }); } return; }
    // face
    for (const e of [-1, 1]) {
      const ex = x + e * 18, ey = -314;
      if (blink) { line(c, mix(sk, -.6), 4, ex - 7, ey, ex, ey + 3, ex + 7, ey); }
      else { oval(c, '#fff', ex, ey, 9.5, 9); oval(c, o.eye || '#4a2c1a', ex + turn * 2, ey + .5, 7.2, 8); oval(c, '#fff', ex + turn * 2 + 2.4, ey - 2.5, 2.3, 2.3); line(c, '#2a1a14', 4, ex - 9.5, ey - 4, ex - 5, ey - 8.5, ex + 5, ey - 8.5, ex + 9.5, ey - 4); }
      line(c, mix(h === '#e0b04a' ? '#a87a2a' : h, -.1), 4.5, ex - 8, ey - 17 + (e < 0 ? 1.5 : -1), ex + 8, ey - 17 + (e < 0 ? -1 : 1.5));
      oval(c, 'rgba(226,90,90,.22)', x + e * 26, -296, 8, 5.5);
    }
    line(c, sd, 5, x - 3 + turn * 3, -300, x + 3 + turn * 3, -299);
    c.strokeStyle = mix(sk, -.55); c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.arc(x + turn * 2, happy ? -293 : -296, happy ? 13 : 12, .18 * Math.PI, .82 * Math.PI); c.stroke();
    hairFront(c, o, v);
  }
  function hairFront(c, o, v) {
    const h = o.hairc, l = mix(h, .14), k = o.hair; if (k === 'none') return;
    if (v === 'side') {
      path(c, h, () => { c.moveTo(38, -338); c.bezierCurveTo(46, -400, -50, -408, -50, -330); c.bezierCurveTo(-50, -300, -42, -286, -26, -276); c.bezierCurveTo(-20, -290, -18, -304, -12, -322); c.bezierCurveTo(4, -330, 16, -346, 22, -352); c.bezierCurveTo(26, -346, 32, -340, 38, -338); });
      line(c, l, 6, -30, -364, -8, -376, 10, -374); return;
    }
    path(c, h, () => { c.moveTo(-46, -312); c.bezierCurveTo(-58, -404, 58, -404, 46, -312); c.bezierCurveTo(42, -326, 38, -336, 30, -346); c.bezierCurveTo(12, -334, -8, -336, -18, -350); c.bezierCurveTo(-26, -338, -40, -330, -46, -312); });
    if (k === 'curly') for (let i = 0; i < 5; i++) oval(c, h, -36 + i * 18, -360 - Math.sin(i / 4 * Math.PI) * 14, 17, 16);
    if (k === 'long') for (const e of [-1, 1]) line(c, h, 13, e * 43, -322, e * 46, -266);
    line(c, l, 6, -22, -374, 0, -380, 16, -377);
  }
  function headSide(c, o, blink, happy) {
    const sk = o.skin, sd = mix(sk, -.16);
    line(c, sd, 28, -2, -264, -2, -246);
    path(c, sk, () => { c.moveTo(-40, -330); c.bezierCurveTo(-40, -386, 38, -386, 39, -332); c.lineTo(39, -320); c.quadraticCurveTo(40, -312, 47, -304); c.quadraticCurveTo(48, -298, 40, -297); c.bezierCurveTo(40, -276, 28, -264, 8, -264); c.bezierCurveTo(-20, -264, -40, -290, -40, -330); });
    const ex = 22, ey = -314;
    if (blink) line(c, mix(sk, -.6), 4, ex - 6, ey, ex, ey + 3, ex + 6, ey);
    else { oval(c, '#fff', ex, ey, 8, 9); oval(c, o.eye || '#4a2c1a', ex + 2, ey + .5, 6, 8); oval(c, '#fff', ex + 4, ey - 2.5, 2, 2); line(c, '#2a1a14', 4, ex - 7, ey - 5, ex - 2, ey - 8.5, ex + 7, ey - 7.5); }
    line(c, mix(o.hairc, -.1), 4.5, ex - 7, ey - 17, ex + 8, ey - 16);
    oval(c, 'rgba(226,90,90,.22)', 14, -295, 8, 5.5);
    c.strokeStyle = mix(sk, -.55); c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.arc(25, -294, happy ? 11 : 9, .2 * Math.PI, .8 * Math.PI); c.stroke();
    hairFront(c, o, 'side'); if (o.hair !== 'long') { oval(c, sk, -12, -308, 9, 12); oval(c, sd, -11, -307, 4, 6); }
  }
  function torso(c, o, w, v) {
    const t = o.top, d = mix(t, -.14);
    path(c, o.bot, () => { c.moveTo(-w * .86, -158); c.lineTo(w * .86, -158); c.lineTo(w * .84, -126); c.quadraticCurveTo(0, -112, -w * .84, -126); });
    path(c, t, () => { c.moveTo(-w * .55, -256); c.quadraticCurveTo(-w * 1.02, -252, -w * 1.02, -226); c.lineTo(-w * .9, -146); c.quadraticCurveTo(0, -138, w * .9, -146); c.lineTo(w * 1.02, -226); c.quadraticCurveTo(w * 1.02, -252, w * .55, -256); });
    path(c, d, () => { c.moveTo(-w * .92, -160); c.quadraticCurveTo(0, -150, w * .92, -160); c.lineTo(w * .9, -146); c.quadraticCurveTo(0, -138, -w * .9, -146); });
    if (v !== 'back') path(c, mix(o.skin, -.1), () => { c.moveTo(-17 + (v === 'side' ? 6 : 0), -257); c.quadraticCurveTo(v === 'side' ? 8 : 0, -234, 17 + (v === 'side' ? 6 : 0), -257); });
  }

  // o: skin hair hairc top bot shoe watch happy blink. v: front side back. dir: 1 right, -1 left
  function figure(c, o, v, dir, walk, ph, t) {
    const s = Math.sin(ph), k = Math.cos(ph), br = walk ? 0 : Math.sin(t / 26) * 1.6, jd = mix(o.bot, -.2);
    if (v === 'side') {
      c.save(); c.scale(dir, 1);
      const A = legAt(3, walk ? 30 * s : 5, walk ? 8 + 50 * Math.max(0, k) : 3), B = legAt(-5, walk ? -30 * s : -7, walk ? 8 + 50 * Math.max(0, -k) : 3);
      const up = -17 - Math.max(A.ay, B.ay); c.translate(0, up);           // the lower foot is always on the ground
      const nearLeft = dir < 0, body = () => { c.save(); c.translate(0, HIP); c.rotate(walk ? .06 : 0); c.translate(0, -HIP + br); };
      body(); const far = armSide(c, 4, walk ? 32 * s : 8, walk ? 26 : 10, o, false); if (o.watch && !nearLeft) watch(c, far); hairBack(c, o, 'side', walk ? Math.sin(ph * 2) * 7 : 0); c.restore();
      legSide(c, B, jd, mix(o.shoe, -.18)); legSide(c, A, o.bot, o.shoe);
      body(); torso(c, o, 43, 'side'); headSide(c, o, o.blink, o.happy); const near = armSide(c, -4, walk ? -32 * s : -4, walk ? 26 : 10, o, true); if (o.watch && nearLeft) watch(c, near);
      c.restore(); c.restore(); return;
    }
    const back = v === 'back', turn = back ? 0 : dir * (walk ? .5 : .35), bob = walk ? -Math.abs(k) * 5 : 0;
    const legs = () => { for (const e of [-1, 1]) {
      const m = walk ? s * e : 0, lift = Math.max(0, m) * 24, x = e * 24, near = walk ? 1 + m * .05 : 1;
      line(c, e * s > 0 && walk ? o.bot : walk ? jd : o.bot, 42, x, HIP + bob, x + e * 2, -78 - lift * .8, x + e * 2, -26 - lift);
      c.save(); c.translate(x + e * 4, -17 - lift); c.scale(near, near);
      path(c, o.shoe, () => { c.moveTo(-20, -12); c.lineTo(20, -12); c.quadraticCurveTo(26 + e * 3, 2, 22 + e * 4, 11); c.lineTo(-22 + e * 4, 11); c.quadraticCurveTo(-26 + e * 3, 2, -20, -12); }); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-23 + e * 4, 9, 46, 8, 4); c.fill(); c.restore(); } };
    const arms = () => { for (const e of [-1, 1]) {
      const m = walk ? -s * e : 0, x = e * 55, q = (walk ? 11 : 9 + Math.sin(t / 26) * 1) * D, sh = 1 - Math.abs(m) * .12, up = Math.max(0, m) * 14;
      const ex = x + e * Math.sin(q) * UA, ey = SHO + Math.cos(q) * UA * sh, hx = ex + e * (4 - Math.max(0, m) * 14), hy = ey + FA * sh - up;
      line(c, o.skin, 26, x, SHO + 4, ex, ey, hx, hy); oval(c, o.skin, hx, hy + 7, 14, 15);
      line(c, mix(o.top, -.07), 37, x, SHO + 4, x + e * Math.sin(q) * 34, SHO + 4 + 32 * sh);
      if (o.watch && e === (back ? -1 : 1)) watch(c, { x: ex + (hx - ex) * .7, y: ey + (hy - ey) * .7, a: 0 }); } };   // their left wrist, always
    legs(); c.save(); c.translate(0, bob + br); c.rotate(walk ? s * .02 : 0);
    if (!back) hairBack(c, o, v, walk ? s * 7 : 0);
    arms(); torso(c, o, 53, v); headFront(c, o, turn, o.blink, o.happy, v); if (back) hairBack(c, { ...o, hairc: mix(o.hairc, .1) }, v, walk ? s * 9 : 0); c.restore();
  }
  window.ME = { figure, mix };
})();
