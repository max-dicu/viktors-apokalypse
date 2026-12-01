'use strict';
// SPORTWAGEN & MOTORRÄDER (eigene Entwürfe): 5 Sportwagen mit geschwungener Karosserie und 5 Motorrad-Arten.
// Alle sind in der Werkstatt komplett tunbar (Lack, Akzente, Felgen, Reifen, LEDs mit Effekten, Muster, Lichter, Spoiler …).
// Ein Autohaus in der Stadt zeigt alle 10 – einsteigen und losfahren.
(function () {
  const L = window.L, T = THREE;
  const NEW = {
    blitzfalke: { name: 'Blitzfalke GT', vmax: 330, acc: 16, hp: 110, kind: 'car', len: 4.6, wid: 2.0, off: 0.4, h: 1.15, body: '#ff6a10', acc2: '#111111' },
    nebelhai: { name: 'Nebelhai RS', vmax: 350, acc: 17, hp: 105, kind: 'car', len: 4.8, wid: 2.0, off: 0.4, h: 1.15, body: '#1a2a6a', acc2: '#00e5ff' },
    vulkan: { name: 'Vulkan V12', vmax: 310, acc: 15, hp: 140, kind: 'car', len: 4.9, wid: 2.0, off: 0.45, h: 1.25, body: '#c01818', acc2: '#111111' },
    eisphantom: { name: 'Eisphantom E', vmax: 370, acc: 20, hp: 100, kind: 'car', electric: true, len: 4.7, wid: 2.0, off: 0.4, h: 1.15, body: '#eef4fa', acc2: '#3ac8ff' },
    donnerkeil: { name: 'Donnerkeil Track', vmax: 340, acc: 19, hp: 95, kind: 'car', len: 4.4, wid: 2.0, off: 0.35, h: 1.0, body: '#ffcc00', acc2: '#111111', open: true },
    feuerpfeil: { name: 'Feuerpfeil RR', vmax: 320, acc: 22, hp: 70, kind: 'bike', len: 2.1, wid: 0.75, off: 0.5, wheelie: true, body: '#d8141e', acc2: '#f2f2f2' },
    praeriewolf: { name: 'Präriewolf Chopper', vmax: 190, acc: 11, hp: 90, kind: 'bike', len: 2.7, wid: 0.9, off: 0.5, wheelie: true, body: '#1a1a1a', acc2: '#d4af37' },
    stachelkopf: { name: 'Stachelkopf Naked', vmax: 270, acc: 20, hp: 75, kind: 'bike', len: 2.1, wid: 0.8, off: 0.55, wheelie: true, body: '#39b014', acc2: '#1a1a1a' },
    kaffeeblitz: { name: 'Kaffeeblitz Café Racer', vmax: 210, acc: 14, hp: 70, kind: 'bike', len: 2.1, wid: 0.75, off: 0.55, wheelie: true, body: '#2a4a3a', acc2: '#c8a060' },
    gespann: { name: 'Gespann mit Beiwagen', vmax: 160, acc: 9, hp: 120, kind: 'bike', quad: true, len: 2.3, wid: 1.9, off: 0.6, body: '#6a1a1a', acc2: '#e8e0d0' }
  };
  Object.assign(L.VTYPES, NEW);
  // Werkstatt: volle Anpassung
  if (L.CUSTOM_TYPES && L.CUSTOM_DEF) for (const [k, t] of Object.entries(NEW)) {
    L.CUSTOM_TYPES[k] = 1;
    L.CUSTOM_DEF[k] = { body: t.body, accent: t.acc2, frame: '#1a1a1a', seat: '#1a1a1a', rims: t.kind === 'car' ? '#2a2c33' : '#7a7a7a', tires: t.kind === 'car' ? 'slick' : 'std', rimStyle: t.kind === 'car' ? 'tief' : 'std', led: k === 'nebelhai' ? '#00e5ff' : k === 'eisphantom' ? '#2a6aff' : 'none', ledFx: 'static', light: 'std', decal: k === 'vulkan' ? 'streifen' : 'none', bar: 'std', exhaust: 'std', extra: k === 'blitzfalke' || k === 'donnerkeil' ? 'spoiler' : 'none', plate: '' };
  }
  const M = (c, o) => L.mat(c, o);
  const glow = (c) => new T.MeshBasicMaterial({ color: c });
  const wheelGeo = new T.CylinderGeometry(1, 1, 1, 22).rotateZ(Math.PI / 2);
  const torus = new T.TorusGeometry(1, .22, 8, 22).rotateY(Math.PI / 2);
  function wheel(root, wheels, x, y, z, r, w, c, parent) {
    const piv = new T.Group(); piv.position.set(x, y, z); (parent || root).add(piv);
    const tireR = c.tires === 'monster' ? r * 1.25 : r, tw = c.tires === 'slick' ? w * 1.15 : w;
    const spin = new T.Group(); piv.add(spin);
    const tire = new T.Mesh(wheelGeo, M('#121212')); tire.scale.set(tw, tireR, tireR); spin.add(tire);
    if (c.tires === 'weisswand') { const ww = new T.Mesh(torus, M('#f2f2f2')); ww.scale.set(1, tireR * .72, tireR * .72); ww.position.x = Math.sign(x || 1) * tw * .51; spin.add(ww); }
    if (c.tires === 'offroad') for (let i = 0; i < 12; i++) { const k = new T.Mesh(L.GEO.box, M('#1a1a1a')); const a = i / 12 * 6.283; k.scale.set(tw * 1.02, .06, .1); k.position.set(0, Math.cos(a) * tireR, Math.sin(a) * tireR); k.rotation.x = a; spin.add(k); }
    const rimCol = c.rimStyle === 'chrom' ? '#e8eef4' : c.rimStyle === 'gold' ? '#d4af37' : c.rims;
    const rm = M(rimCol, c.rimStyle === 'chrom' || c.rimStyle === 'gold' ? { emissive: rimCol, ei: .15 } : undefined);
    const rimR = tireR * (c.rimStyle === 'tief' ? .78 : .66);
    const hub = new T.Mesh(wheelGeo, rm); hub.scale.set(tw * 1.04, rimR * .28, rimR * .28); spin.add(hub);
    const nSp = c.rimStyle === 'speiche' ? 16 : 5;
    for (let i = 0; i < nSp; i++) { const s = new T.Mesh(L.GEO.box, rm); const a = i / nSp * 6.283; s.scale.set(tw * 1.03, rimR * 2, c.rimStyle === 'speiche' ? .025 : rimR * .32); s.rotation.x = a; spin.add(s); }
    const rimRing = new T.Mesh(torus, rm); rimRing.scale.set(1.04, rimR, rimR); spin.add(rimRing);
    wheels.push(spin); return piv;
  }
  // Karosserie aus Seitenprofil (Extrusion mit runden Kanten)
  function profile(pts, curve) {
    const s = new T.Shape(); s.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) { const p = pts[i]; if (p.length === 4) s.quadraticCurveTo(p[2], p[3], p[0], p[1]); else s.lineTo(p[0], p[1]); }
    void curve; return s;
  }
  function extrude(shape, width, mat, bevel) {
    const b = bevel == null ? .07 : bevel;
    const g = new T.ExtrudeGeometry(shape, { depth: width - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, steps: 1, curveSegments: 10 });
    g.translate(0, 0, -(width - b * 2) / 2); g.rotateY(-Math.PI / 2);
    const m = new T.Mesh(g, mat); m.castShadow = true; return m;
  }
  function box(root, c, sx, sy, sz, x, y, z, o) { const m = new T.Mesh(L.GEO.box, typeof c === 'string' ? M(c, o) : c); m.scale.set(sx, sy, sz); m.position.set(x, y, z); root.add(m); return m; }
  // LED-Unterboden + Effekt
  const LEDS = [];
  function underglow(root, c, w, len, y) {
    if (!c.led || c.led === 'none') return;
    const mat = new T.MeshBasicMaterial({ color: c.led, transparent: true, opacity: .55, depthWrite: false });
    const p = new T.Mesh(new T.PlaneGeometry(w * 1.35, len * 1.15), mat); p.rotation.x = -Math.PI / 2; p.position.y = .04; root.add(p);
    const strip = new T.Mesh(L.GEO.box, new T.MeshBasicMaterial({ color: c.led })); strip.scale.set(w * .9, .03, len * .8); strip.position.y = y; root.add(strip);
    LEDS.push({ mat, strip: strip.material, base: new T.Color(c.led), fx: c.ledFx, root });
  }
  function lights(root, c, w, len, yH, yT, style) {
    const hl = glow('#fff6e0'), tl = glow('#ff1020');
    if (c.light === 'neon' || style === 'strip') { box(root, hl, w * .7, .05, .05, 0, yH, len / 2 + .02); }
    else for (const s of [-1, 1]) { box(root, hl, .38, .09, .05, s * w * .32, yH, len / 2 - .02); if (c.light === 'doppel') box(root, hl, .2, .07, .05, s * w * .18, yH - .1, len / 2 - .02); }
    if (c.light === 'bar') box(root, hl, w * .6, .07, .07, 0, yH + .55, len * .05);
    box(root, tl, w * .82, .06, .05, 0, yT, -len / 2 - .01);
    for (const s of [-1, 1]) box(root, tl, .3, .1, .05, s * w * .36, yT - .04, -len / 2 - .01);
  }
  function decal(root, c, w, len, y) {
    if (!c.decal || c.decal === 'none') return;
    const col = c.accent;
    if (c.decal === 'streifen') { for (const s of [-.16, .16]) box(root, col, .18, .02, len * .98, s * w, y, 0); return; }
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const g = cv.getContext('2d'); g.fillStyle = col; g.strokeStyle = col; g.lineWidth = 5;
    if (c.decal === 'flammen') for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(0, 32); g.quadraticCurveTo(60 + i * 30, 10 + (i % 2) * 40, 120 + i * 22, 32); g.quadraticCurveTo(60 + i * 30, 54 - (i % 2) * 40, 0, 32); g.fill(); }
    else if (c.decal === 'blitz') { g.beginPath(); g.moveTo(10, 10); g.lineTo(120, 30); g.lineTo(100, 36); g.lineTo(246, 56); g.lineTo(130, 40); g.lineTo(150, 34); g.closePath(); g.fill(); }
    else if (c.decal === 'sterne') for (let i = 0; i < 9; i++) { g.font = '28px Arial'; g.fillText('★', i * 28, 20 + (i % 2) * 28); }
    else { for (let i = 0; i < 16; i++) g.fillRect(i * 16 + (i % 2) * 4, 0, 6, 64); }
    const tx = new T.CanvasTexture(cv);
    for (const s of [-1, 1]) { const p = new T.Mesh(new T.PlaneGeometry(len * .6, .3), new T.MeshBasicMaterial({ map: tx, transparent: true, side: T.DoubleSide, depthWrite: false })); p.position.set(s * (w / 2 + .03), y, 0); p.rotation.y = s * Math.PI / 2; root.add(p); }
  }
  function plate(root, c, z, y) { const t = L.textTex(c.plate || 'MD-' + (Math.random() * 900 + 100 | 0), 256, 60, '#f4f4f4', '#111', 'bold 40px Arial'); const p = new T.Mesh(new T.PlaneGeometry(.52, .13), new T.MeshBasicMaterial({ map: t })); p.position.set(0, y, z); p.rotation.y = Math.PI; root.add(p); }

  // ---------------- Sportwagen ----------------
  function buildCar(type, c) {
    const t = NEW[type], root = new T.Group(), wheels = [], steer = [], Lh = t.len / 2, W = t.wid;
    const paint = M(c.body, { metal: .3, rough: .35 }), acc = M(c.accent), dark = M('#111111'), glass = new T.MeshLambertMaterial({ color: 0x0c1824, transparent: true, opacity: .82 });
    let body, cabin;
    if (type === 'blitzfalke') {
      body = profile([[-Lh, .32], [-Lh, .86], [-Lh * .55, .96, -Lh * .8, .95], [-Lh * .2, 1.0], [Lh * .25, .78], [Lh * .78, .62, Lh * .55, .7], [Lh, .4, Lh * .97, .55], [Lh * .96, .28], [-Lh, .32]]);
      cabin = profile([[-Lh * .42, .95], [-Lh * .1, 1.2, -Lh * .3, 1.17], [Lh * .1, 1.18], [Lh * .38, .82, Lh * .27, 1.02], [-Lh * .42, .95]]);
    } else if (type === 'nebelhai') {
      body = profile([[-Lh, .34], [-Lh, .8], [-Lh * .5, .92, -Lh * .85, .9], [Lh * .2, .8, -Lh * .1, .98], [Lh, .42, Lh * .75, .66], [Lh * .95, .27], [-Lh, .34]]);
      cabin = profile([[-Lh * .5, .9], [Lh * .05, 1.18, -Lh * .25, 1.2], [Lh * .35, .8, Lh * .25, 1.05], [-Lh * .5, .9]]);
    } else if (type === 'vulkan') {
      body = profile([[-Lh, .36], [-Lh, .9], [-Lh * .6, .96], [-Lh * .1, .98], [Lh * .9, .82], [Lh, .62, Lh, .78], [Lh * .97, .3], [-Lh, .36]]);
      cabin = profile([[-Lh * .62, .95], [-Lh * .3, 1.3, -Lh * .55, 1.25], [-Lh * .02, 1.3], [Lh * .18, .97, Lh * .1, 1.2], [-Lh * .62, .95]]);
    } else if (type === 'eisphantom') {
      body = profile([[-Lh, .32], [-Lh * .95, .9], [-Lh * .3, 1.0, -Lh * .7, 1.0], [Lh * .3, .86, Lh * .05, .98], [Lh, .4, Lh * .8, .7], [Lh * .96, .27], [-Lh, .32]]);
      cabin = profile([[-Lh * .55, .98], [Lh * .05, 1.2, -Lh * .25, 1.22], [Lh * .35, .86, Lh * .22, 1.08], [-Lh * .55, .98]]);
    } else {
      body = profile([[-Lh, .3], [-Lh, .78], [-Lh * .3, .82], [Lh * .1, .74], [Lh, .38, Lh * .7, .62], [Lh * .96, .24], [-Lh, .3]]);
      cabin = null;
    }
    root.add(extrude(body, W, paint, .09));
    if (cabin) { const cb = extrude(cabin, W * .78, glass, .05); root.add(cb); const roof = extrude(profile([[-Lh * .3, 1.13], [Lh * .02, 1.19], [Lh * .02, 1.16], [-Lh * .3, 1.1]]), W * .74, paint, .02); if (type !== 'eisphantom') root.add(roof); }
    else { // offenes Cockpit: Überrollbügel, Sitze, Lenkrad
      const hoop = new T.Mesh(new T.TorusGeometry(.42, .05, 8, 16, Math.PI), acc); hoop.position.set(.45, .78, -.4); root.add(hoop); const hoop2 = hoop.clone(); hoop2.position.x = -.45; root.add(hoop2);
      for (const s of [-1, 1]) { box(root, '#1a1a1a', .5, .6, .5, s * .45, .65, -.15); }
      const sw = new T.Mesh(new T.TorusGeometry(.17, .03, 6, 14), dark); sw.position.set(.45, 1.0, .35); sw.rotation.x = -.4; root.add(sw);
      const ws = new T.Mesh(L.GEO.box, glass); ws.scale.set(1.6, .2, .05); ws.position.set(0, .9, .7); ws.rotation.x = -.5; root.add(ws);
    }
    // Details je Modell
    const ZF = Lh * .62, ZR = -Lh * .62, r = .36;
    for (const s of [-1, 1]) {
      box(root, dark, .06, .14, Lh * .9, s * (W / 2 + .01), .38, 0); // Seitenschweller
      box(root, acc, .3, .14, .06, s * (W / 2 - .05), .42, ZF + .55); // Bremsbelüftung
      // Bremssättel in Akzentfarbe
      box(root, acc, .1, .18, .22, s * (W / 2 - .2), r + .05, ZF); box(root, acc, .1, .18, .22, s * (W / 2 - .2), r + .05, ZR);
    }
    if (type === 'blitzfalke') { for (const s of [-1, 1]) { const intake = new T.Mesh(L.GEO.box, dark); intake.scale.set(.08, .28, .9); intake.position.set(s * (W / 2 + .02), .7, -Lh * .3); intake.rotation.y = s * .15; root.add(intake); } }
    if (type === 'nebelhai') { for (const s of [-1, 1]) box(root, glow(c.accent), .03, .03, Lh * 1.5, s * (W / 2 + .03), .72, 0); const fin = new T.Mesh(L.GEO.box, paint); fin.scale.set(.06, .3, 1.1); fin.position.set(0, 1.05, -Lh * .55); root.add(fin); }
    if (type === 'vulkan') { const scoop = box(root, dark, .6, .14, .8, 0, .99, Lh * .45); scoop.rotation.x = .1; for (const s of [-1, 1]) for (const d of [-.12, .12]) { const ex = new T.Mesh(wheelGeo, M('#c8c8c8')); ex.rotation.z = Math.PI / 2; ex.rotation.y = Math.PI / 2; ex.scale.set(.25, .07, .07); ex.position.set(s * .55 + d, .35, -Lh - .05); root.add(ex); } }
    if (type === 'eisphantom') { for (const s of [-1, 1]) { box(root, glow(c.accent), .03, .03, Lh * 1.7, s * (W / 2 + .03), .55, 0); box(root, paint, .05, .38, .9, s * (W / 2 + .02), .5, ZR); } box(root, glow(c.accent), W * .9, .03, .04, 0, .75, Lh + .01); }
    if (type === 'donnerkeil') { box(root, dark, W * .9, .2, .5, 0, .22, -Lh + .2); for (const s of [-1, 1]) box(root, paint, .35, .35, Lh * .9, s * (W / 2 - .1), .55, -Lh * .2); }
    // Diffusor + Heckflügel (Extras: Spoiler)
    box(root, dark, W * .85, .12, .25, 0, .3, -Lh + .05);
    if (c.extra === 'spoiler' || type === 'donnerkeil') { const big = type === 'donnerkeil'; for (const s of [-1, 1]) box(root, dark, .06, big ? .45 : .3, .2, s * W * .3, big ? .9 : .9, -Lh + .3); box(root, c.accent === '#111111' ? dark : acc, W * (big ? 1.02 : .9), .06, big ? .55 : .4, 0, big ? 1.35 : 1.2, -Lh + .3); }
    lights(root, c, W, t.len, .66, .8, type === 'nebelhai' || type === 'eisphantom' ? 'strip' : '');
    decal(root, c, W, t.len, type === 'vulkan' ? 1.0 : .62);
    plate(root, c, -Lh - .02, .5);
    underglow(root, c, W, t.len, .24);
    for (const s of [-1, 1]) { steer.push(wheel(root, wheels, s * W * .45, r, ZF, r, .28, c)); wheel(root, wheels, s * W * .45, r, ZR, r + .02, .32, c); }
    const seat = { x: W * .22, y: .2, z: -Lh * .08 }, seats = [seat, { x: -W * .22, y: .2, z: -Lh * .08 }];
    root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    return { root, wheels, steer, seat, seats, glassZ: 0, color: c.body };
  }

  // ---------------- Motorräder ----------------
  function buildBike(type, c) {
    const t = NEW[type], root = new T.Group(), wheels = [], steer = [];
    const paint = M(c.body, { metal: .3, rough: .35 }), acc = M(c.accent), dark = M('#151515'), chrome = M('#d8dee6'), frame = M(c.frame);
    const cyl = (mat, r1, r2, len, x, y, z, rx, rz) => { const m = new T.Mesh(new T.CylinderGeometry(r1, r2, len, 10), mat); m.position.set(x, y, z); m.rotation.set(rx || 0, 0, rz || 0); root.add(m); return m; };
    let rF = .34, rR = .35, zF = .78, zR = -.72, seat;
    if (type === 'praeriewolf') { rF = .32; rR = .38; zF = 1.25; zR = -.9; }
    // Rahmen + Motor
    const eng = new T.Mesh(L.GEO.box, M('#3a3a3a')); eng.scale.set(.34, .36, .45); eng.position.set(0, .5, .05); root.add(eng);
    for (const s of [-1, 1]) cyl(chrome, .05, .05, .3, s * .2, .55, .05, 0, Math.PI / 2);
    if (type === 'feuerpfeil') {
      const fair = extrude(profile([[-.9, .78], [-.5, .9], [-.1, .95], [.3, 1.05], [.62, 1.12, .5, 1.12], [.82, .75, .78, 1.0], [.6, .38], [-.2, .35], [-.9, .78]]), .5, paint, .05); root.add(fair);
      box(root, acc, .52, .08, .9, 0, .62, .25); const scr = new T.Mesh(L.GEO.box, new T.MeshLambertMaterial({ color: 0x1a2a3a, transparent: true, opacity: .6 })); scr.scale.set(.32, .25, .04); scr.position.set(0, 1.18, .58); scr.rotation.x = -.6; root.add(scr);
      box(root, dark, .26, .08, .45, 0, .98, -.45); cyl(chrome, .06, .07, .5, 0, .85, -.85, Math.PI / 2 - .3);
      seat = { x: 0, y: .3, z: -.35 };
    } else if (type === 'praeriewolf') {
      const tank = new T.Mesh(new T.SphereGeometry(.24, 16, 12), paint); tank.scale.set(1, .8, 1.6); tank.position.set(0, .95, .25); root.add(tank);
      box(root, acc, .5, .03, .7, 0, .95, .25); box(root, M('#3a2010'), .42, .1, .55, 0, .72, -.3); box(root, M('#3a2010'), .3, .35, .08, 0, .9, -.6);
      for (const s of [-1, 1]) { const f = cyl(chrome, .035, .035, 1.2, s * .1, .82, .95, -.55); f.rotation.x = -.55; } // langer Gabel
      for (const s of [-1, 1]) { cyl(chrome, .02, .02, .6, s * .35, 1.55, .78); cyl(chrome, .045, .05, 1.1, s * .2, .35, -.45, Math.PI / 2 - .05); }
      cyl(chrome, .02, .02, .7, 0, 1.85, .78, 0, Math.PI / 2);
      seat = { x: 0, y: .12, z: -.3 };
    } else if (type === 'stachelkopf') {
      for (let i = 0; i < 6; i++) { const a = i / 6; cyl(frame, .03, .03, .9, (i % 2 ? .14 : -.14), .65 + Math.sin(a * 3) * .1, -.2 + a * .6, .9 - a * 1.8); }
      const tank = extrude(profile([[-.35, .85], [-.1, 1.05], [.3, 1.08], [.42, .88], [-.35, .85]]), .45, paint, .04); root.add(tank);
      box(root, acc, .3, .08, .5, 0, .9, -.45); const hl = new T.Mesh(L.GEO.box, glow('#e8f4ff')); hl.scale.set(.22, .12, .05); hl.position.set(0, 1.05, .78); root.add(hl);
      for (const s of [-1, 1]) { const sp = new T.Mesh(new T.ConeGeometry(.04, .2, 6), acc); sp.position.set(s * .1, 1.2, .72); sp.rotation.x = .6; root.add(sp); }
      cyl(chrome, .055, .065, .55, .18, .55, -.7, Math.PI / 2 - .5);
      seat = { x: 0, y: .25, z: -.3 };
    } else if (type === 'kaffeeblitz') {
      const tank = new T.Mesh(new T.CylinderGeometry(.2, .2, .75, 16), paint); tank.rotation.x = Math.PI / 2; tank.scale.set(1.1, 1, .9); tank.position.set(0, .95, .15); root.add(tank);
      box(root, acc, .44, .025, .75, 0, 1.12, .15); box(root, M('#4a2a18'), .3, .1, .55, 0, .9, -.4); const hump = new T.Mesh(new T.SphereGeometry(.18, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), paint); hump.scale.set(1, 1, .8); hump.position.set(0, .9, -.7); root.add(hump);
      const hl = new T.Mesh(new T.CylinderGeometry(.13, .13, .12, 16), chrome); hl.rotation.x = Math.PI / 2; hl.position.set(0, 1.0, .72); root.add(hl); const hg = new T.Mesh(new T.CircleGeometry(.11, 16), glow('#fff6d8')); hg.position.set(0, 1.0, .79); root.add(hg);
      for (const s of [-1, 1]) cyl(chrome, .02, .02, .3, s * .22, .98, .55, 0, Math.PI / 2);
      cyl(chrome, .045, .05, 1.1, .18, .4, -.3, Math.PI / 2 - .08);
      seat = { x: 0, y: .27, z: -.35 };
    } else { // Gespann
      const tank = new T.Mesh(new T.SphereGeometry(.22, 14, 10), paint); tank.scale.set(1, .8, 1.5); tank.position.set(0, .95, .2); root.add(tank);
      box(root, M('#2a1a10'), .32, .1, .5, 0, .8, -.3);
      const car = extrude(profile([[-.9, .35], [-.85, .75], [.2, .8], [.7, .62, .6, .8], [.8, .35], [-.9, .35]]), .7, paint, .06); car.position.x = -1.05; root.add(car);
      box(root, M('#2a1a10'), .5, .15, .6, -1.05, .75, -.25); box(root, M('#3a2a1a'), .5, .45, .1, -1.05, .9, -.55);
      const ws = new T.Mesh(L.GEO.box, new T.MeshLambertMaterial({ color: 0x1a2a3a, transparent: true, opacity: .55 })); ws.scale.set(.6, .25, .03); ws.position.set(-1.05, 1.0, .25); ws.rotation.x = -.4; root.add(ws);
      box(root, chrome, .9, .05, .05, -.55, .4, .1); wheel(root, wheels, -1.05, .28, -.1, .28, .14, c);
      seat = { x: 0, y: .25, z: -.3 };
    }
    // Lenker
    const bh = c.bar === 'hoch' ? .5 : c.bar === 'tief' ? -.08 : 0;
    cyl(dark, .02, .02, .7, 0, 1.2 + bh, .62, 0, Math.PI / 2); for (const s of [-1, 1]) cyl(dark, .025, .025, .5 + bh, s * .09, .95 + bh / 2, .66, -.3);
    // Lichter + Rücklicht
    if (type !== 'kaffeeblitz' && type !== 'stachelkopf') box(root, glow('#fff6e0'), .16, .1, .05, 0, 1.02, .82);
    box(root, glow('#ff1020'), .16, .06, .04, 0, .85, -1.0);
    if (c.extra === 'flagge') { cyl(dark, .01, .01, 1.4, -.15, 1.5, -.9); box(root, acc, .02, .3, .45, -.15, 2.0, -1.1); }
    decal(root, c, .45, 1.0, .75);
    underglow(root, c, .5, t.len, .3);
    steer.push(wheel(root, wheels, 0, rF, zF, rF, type === 'praeriewolf' ? .1 : .13, c)); wheel(root, wheels, 0, rR, zR, rR, type === 'praeriewolf' ? .26 : .19, c);
    const seats = [seat, { x: type === 'gespann' ? -1.05 : 0, y: type === 'gespann' ? .2 : seat.y + .08, z: type === 'gespann' ? -.25 : seat.z - .42 }];
    root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    return { root, wheels, steer, seat, seats, glassZ: 0, color: c.body };
  }

  const obv = L.buildVehicle;
  L.buildVehicle = function (type, cust) {
    const t = NEW[type]; if (!t) return obv.apply(this, arguments);
    const c = Object.assign({}, L.CUSTOM_DEF[type], cust || {});
    return t.kind === 'car' ? buildCar(type, c) : buildBike(type, c);
  };

  // ---------- Autohaus in der Stadt + öfter im Verkehr ----------
  const obw = L.buildWorld;
  L.buildWorld = function (scene) {
    obw(scene);
    const types = Object.keys(NEW);
    // Showroom-Reihe an einer Stadtstraße
    let placed = 0;
    for (const lineI of [152, -152, 228, -228]) {
      if (placed) break;
      const ok = []; for (let k = 0; k < 10; k++) { const z = -60 + k * 11; if (L.onRoad(lineI + 2.5, z) && !L.queryBoxes(lineI + 2.5, z, 2).length) ok.push(z); }
      if (ok.length < 10) continue;
      ok.forEach((z, i) => L.vehSpots.push({ x: lineI + 2.5, z, yaw: 0, type: types[i] }));
      const sign = new T.Sprite(new T.SpriteMaterial({ map: L.textTex('🏎️ AUTOHAUS · 10 neue Modelle · in der Werkstatt tunen', 1024, 110, '#101418', '#ffcc00', 'bold 46px Arial') }));
      sign.scale.set(20, 2.2, 1); sign.position.set(lineI + 9, 6, 0); scene.add(sign); placed = 1;
      if (L.POIS) L.POIS.push({ id: 'autohaus', name: 'Autohaus (Sportwagen & Motorräder)', x: lineI + 2.5, z: 0, r: 30, icon: '🏎️', sub: true });
    }
    // zusätzlich verteilt im Verkehr
    let n = 0; for (const s of L.vehSpots) if ((s.type === 'sportwagen' || s.type === 'motorrad' || s.type === 'limousine') && Math.random() < .45) s.type = types[(n++) % types.length];
  };

  // ---------- LED-Effekte ----------
  const oue = L.updateEnv;
  L.updateEnv = function (dt, c, f, p) {
    oue(dt, c, f, p);
    if (!LEDS.length) return; const t = performance.now() / 1000;
    for (let i = LEDS.length - 1; i >= 0; i--) {
      const l = LEDS[i]; if (!l.root.parent) { if (!l.dead) l.dead = 1; else if (l.dead++ > 600) LEDS.splice(i, 1); continue; } l.dead = 0;
      let col = l.base, op = .55;
      if (l.fx === 'puls') op = .25 + (Math.sin(t * 4) * .5 + .5) * .5;
      else if (l.fx === 'blink') op = Math.sin(t * 10) > 0 ? .6 : .05;
      else if (l.fx === 'regenbogen') col = new T.Color().setHSL((t * .3) % 1, 1, .55);
      else if (l.fx === 'bluete') col = new T.Color().setHSL(.92 + Math.sin(t) * .04, .8, .75);
      else if (l.fx === 'schwarzweiss') col = Math.sin(t * 6) > 0 ? new T.Color('#ffffff') : new T.Color('#222222');
      else if (l.fx === 'galaxie') col = new T.Color().setHSL(.7 + Math.sin(t * .7) * .1, .9, .5);
      l.mat.color.copy(col); l.strip.color.copy(col); l.mat.opacity = op;
    }
  };
})();
