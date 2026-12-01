'use strict';
// EASTEREGG: Das Walross-Plüschtier. Drei Rätsel-Schilder (Turm, Raketenstart, Kreuzfahrt-Laufsteg) führen
// ans Ende der einsamen Straße im Westen. Dort schweben Steine in den Himmel: ein Obby (Hüpf-Parkour).
// Oben sitzt das Plüsch-Walross – aktivieren → es wird lebendig und fliegt dich in einer Szene zurück in die Stadt.
// Belohnung beim ersten Mal: 1.000.000 Münzen.
(function () {
  const L = window.L, T = THREE, P = L.player;
  const EG = L.EGG = { plats: [], base: null, plush: null, ride: null, signs: [] };
  // ---------- Plüsch-Walross ----------
  function fluff() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#9a7454'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 1400; i++) { const v = Math.random(); g.fillStyle = v < .5 ? 'rgba(70,45,25,.25)' : 'rgba(200,170,130,.25)'; g.fillRect(Math.random() * 128, Math.random() * 128, 1, 2 + Math.random() * 3); } return new T.CanvasTexture(c); }
  function plush() {
    const g = new T.Group(), fur = new T.MeshLambertMaterial({ map: fluff() }), belly = L.mat('#c8a888'), tusk = L.mat('#fff8ec'), eye = L.mat('#111111'), pink = L.mat('#ff9ab8'), seam = L.mat('#5a3a22');
    const body = new T.Mesh(new T.SphereGeometry(1, 24, 18), fur); body.scale.set(1, .85, 1.35); body.position.y = .9; g.add(body);
    const bel = new T.Mesh(new T.SphereGeometry(.8, 18, 12), belly); bel.scale.set(.9, .6, 1.2); bel.position.set(0, .55, .15); g.add(bel);
    const head = new T.Mesh(new T.SphereGeometry(.72, 22, 16), fur); head.position.set(0, 1.55, 1.05); g.add(head);
    const snout = new T.Mesh(new T.SphereGeometry(.42, 16, 12), belly); snout.scale.set(1.25, .8, .9); snout.position.set(0, 1.35, 1.6); g.add(snout);
    for (const s of [-1, 1]) {
      const e = new T.Mesh(new T.SphereGeometry(.11, 10, 8), eye); e.position.set(s * .3, 1.78, 1.58); g.add(e);
      const hl = new T.Mesh(new T.SphereGeometry(.035, 6, 4), L.mat('#ffffff')); hl.position.set(s * .3 + .03, 1.83, 1.68); g.add(hl);
      const t2 = new T.Mesh(new T.ConeGeometry(.07, .6, 8), tusk); t2.position.set(s * .2, .98, 1.78); t2.rotation.x = Math.PI + .15; g.add(t2);
      const ch = new T.Mesh(new T.SphereGeometry(.12, 8, 6), pink); ch.scale.set(1, .6, .5); ch.position.set(s * .48, 1.5, 1.45); g.add(ch);
      const fl = new T.Mesh(new T.SphereGeometry(.45, 12, 8), fur); fl.scale.set(1.3, .25, .7); fl.position.set(s * .95, .35, .5); fl.rotation.z = s * .3; g.add(fl); g.userData['fl' + s] = fl;
      for (let k = 0; k < 3; k++) { const w = new T.Mesh(L.GEO.box, L.mat('#f4ece0')); w.scale.set(.45, .015, .015); w.position.set(s * .55, 1.38 + k * .06, 1.72); w.rotation.z = s * (k - 1) * .12; g.add(w); }
    }
    const tail = new T.Mesh(new T.SphereGeometry(.5, 12, 8), fur); tail.scale.set(1.4, .25, .7); tail.position.set(0, .3, -1.35); g.add(tail);
    const sm = new T.Mesh(new T.TorusGeometry(.98, .025, 4, 40), seam); sm.rotation.y = Math.PI / 2; sm.position.y = .9; sm.scale.set(1, .85, 1.35); g.add(sm);
    const bow = new T.Group(); bow.position.set(0, 2.2, 1.0); g.add(bow); for (const s of [-1, 1]) { const b = new T.Mesh(new T.ConeGeometry(.18, .35, 4), pink); b.rotation.z = s * Math.PI / 2; b.position.x = s * .18; bow.add(b); }
    const tag = new T.Mesh(new T.BoxGeometry(.25, .3, .02), L.mat('#ffffff')); tag.position.set(.5, .6, -.9); tag.rotation.y = .4; g.add(tag);
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    return g;
  }
  L.buildPlushWalrus = plush;

  // ---------- Obby bauen ----------
  const ob = L.buildWorld;
  L.buildWorld = function (scene) {
    ob(scene);
    // Ende der einsamen Straße im Westen (Straße x=-1100 bis z=-1052) – freien Platz in der Nähe suchen
    let base = null;
    for (let k = 0; k < 200 && !base; k++) { const a = k * .7, d = 30 + k * 1.2, x = -1100 + Math.sin(a) * d, z = -1060 + Math.cos(a) * d; let ok = Math.abs(x) < 1440 && Math.abs(z) < 1440; for (let i = -24; i <= 24 && ok; i += 6) for (let j = -24; j <= 24 && ok; j += 6) if (L.queryBoxes(x + i, z + j, 2).length || L.waterDepth(x + i, z + j) > -.3 || L.mountainH(x + i, z + j) > 1) ok = false; if (ok) base = { x, z }; }
    base = base || { x: -1100, z: -1100 }; EG.base = base;
    const g = new T.Group(); scene.add(g); EG.group = g;
    const COLS = ['#ff5a8a', '#ffd040', '#40c0ff', '#60e080', '#c060ff', '#ff8a2a'];
    let y = .8, a = 0, rad = 9;
    const push = (x, z, w, d, top, col, o) => { const m = new T.Mesh(L.GEO.boxB, L.mat(col)); m.scale.set(w, .5, d); m.position.set(x, top - .5, z); g.add(m); const p = Object.assign({ m, x, z, w, d, top, x0: x, z0: z }, o || {}); EG.plats.push(p); return p; };
    push(base.x, base.z, 5, 5, .5, '#8a6a4a'); // Start
    const sg = new T.Sprite(new T.SpriteMaterial({ map: L.textTex('🦭 WALROSS-OBBY · ganz oben wartet etwas …', 1024, 100, '#2a1a10', '#ffd8a0', 'bold 44px Arial') })); sg.scale.set(14, 1.4, 1); sg.position.set(base.x, 4, base.z); g.add(sg);
    for (let i = 0; i < 30; i++) {
      a += .42 + (i % 5 === 4 ? .2 : 0); y += .78; rad = 9 + Math.sin(i * .5) * 3;
      const x = base.x + Math.cos(a) * rad, z = base.z + Math.sin(a) * rad, col = COLS[i % COLS.length];
      const narrow = i % 7 === 5, mover = i % 6 === 3, blink = i > 16 && i % 5 === 1;
      push(x, z, narrow ? 1.1 : 2.6, narrow ? 1.1 : 2.6, y, col, mover ? { amp: 2.2, spd: 1 + i * .02, ph: i } : blink ? { blink: true, ph: i } : null);
    }
    // Trampolin → goldene Plattform
    const ta = a + .45, tx = base.x + Math.cos(ta) * 9, tz = base.z + Math.sin(ta) * 9; y += .7;
    const tr = push(tx, tz, 2.6, 2.6, y, '#30c0ff', { tramp: true });
    const tpad = new T.Mesh(new T.CylinderGeometry(1.1, 1.1, .15, 20), L.mat('#ff3a8a')); tpad.position.set(tx, y + .05, tz); g.add(tpad); void tr;
    const gx = base.x, gz = base.z, gy = y + 4.2;
    push(gx, gz, 5, 5, gy, '#d4af37');
    const ped = new T.Mesh(new T.CylinderGeometry(1.2, 1.4, .6, 20), L.mat('#f2f2f2')); ped.position.set(gx, gy + .3, gz); g.add(ped);
    EG.plush = plush(); EG.plush.position.set(gx, gy + .6, gz); EG.plush.scale.setScalar(.6); g.add(EG.plush); EG.top = { x: gx, z: gz, y: gy };
    const beam = new T.Mesh(new T.CylinderGeometry(.6, 1.6, 40, 16, 1, true), new T.MeshBasicMaterial({ color: 0xffd8a0, transparent: true, opacity: .12, depthWrite: false, side: T.DoubleSide })); beam.position.set(gx, gy + 20, gz); g.add(beam);
    // Rätsel-Schilder
    const RID = [
      ['🦭 Rätsel 1/3', 'Ein flauschiges Walross hat sich verirrt. Es sitzt dort, wo die Sonne untergeht – im Westen der Insel.', L.TOWER.x + 16, L.TOWER.z],
      ['🦭 Rätsel 2/3', 'Im Westen gibt es eine einsame lange Straße. Folge ihr ganz bis an ihr Ende.', L.ROCKET ? L.ROCKET.x + 14 : 0, L.ROCKET ? L.ROCKET.z - 10 : 0],
      ['🦭 Rätsel 3/3', 'Am Ende der Straße schweben bunte Steine in den Himmel. Spring bis ganz nach oben! Belohnung: 1.000.000 Münzen.', 1478, 912]
    ];
    for (const [h, txt, x, z] of RID) {
      const s = new T.Group(); const post = new T.Mesh(L.GEO.boxB, L.mat('#6a4a2a')); post.scale.set(.15, 1.6, .15); s.add(post);
      const board = new T.Mesh(new T.BoxGeometry(1.3, .8, .08), L.mat('#c8a070')); board.position.y = 1.8; s.add(board);
      const ic = new T.Mesh(new T.PlaneGeometry(.6, .6), new T.MeshBasicMaterial({ map: L.textTex('🦭', 128, 128, '#c8a070', '#000', '96px Arial') })); ic.position.set(0, 1.8, .05); s.add(ic); const ic2 = ic.clone(); ic2.rotation.y = Math.PI; ic2.position.z = -.05; s.add(ic2);
      s.position.set(x, 0, z); scene.add(s); EG.signs.push({ x, z, h, txt });
    }
  };
  // ---------- begehbar ----------
  const ofa = L.floorAt;
  L.floorAt = function (x, z, y) {
    if (EG.base && Math.abs(x - EG.base.x) < 30 && Math.abs(z - EG.base.z) < 30 && !L.curIsland) {
      let best = null;
      for (const p of EG.plats) { if (p.hidden) continue; if (Math.abs(x - p.x) < p.w / 2 + .25 && Math.abs(z - p.z) < p.d / 2 + .25 && p.top <= y + .75 && (best === null || p.top > best)) best = p.top; }
      if (best !== null) { const o = ofa ? ofa(x, z, y) : null; return o !== null && o > best ? o : best; }
    }
    return ofa ? ofa(x, z, y) : null;
  };
  // Hinweise an den Schildern + Aktivieren oben
  const oh = L.cruiseHint;
  L.cruiseHint = function () {
    for (const s of EG.signs) if (Math.hypot(P.x - s.x, P.z - s.z) < 2.6) return 'E: ' + s.h + ' lesen';
    if (EG.top && Math.hypot(P.x - EG.top.x, P.z - EG.top.z) < 3 && Math.abs((P.y || 0) - EG.top.y) < 1.5 && !EG.ride) return 'E: 🦭 Walross-Plüschtier aktivieren!';
    return oh ? oh() : null;
  };
  const oi = L.cruiseInteract;
  L.cruiseInteract = function () {
    for (const s of EG.signs) if (Math.hypot(P.x - s.x, P.z - s.z) < 2.6) { L.banner(s.h, s.txt); return true; }
    if (EG.top && Math.hypot(P.x - EG.top.x, P.z - EG.top.z) < 3 && Math.abs((P.y || 0) - EG.top.y) < 1.5 && !EG.ride) { startRide(); return true; }
    return oi ? oi() : false;
  };
  // ---------- Flug-Szene ----------
  function startRide() {
    const W0 = EG.plush; EG.ride = { t: 0, from: new T.Vector3(EG.top.x, EG.top.y + .6, EG.top.z), to: new T.Vector3(L.TOWER.x + 30, 0, L.TOWER.z + 30) };
    W0.userData.home = W0.position.clone();
    L.snd.pickup && L.snd.pickup();
    const first = !L.save.walrusEgg;
    L.startCine('🦭 DAS PLÜSCH-WALROSS ERWACHT!', 12, (t) => {
      const R = EG.ride; if (!R) return null;
      const c = R.cam || (R.cam = {}); const p = W0.position;
      if (t < 2.5) { Object.assign(c, { x: p.x + 7, y: p.y + 2.5, z: p.z + 7, lx: p.x, ly: p.y + 1, lz: p.z }); }
      else { const k = Math.min(1, (t - 2.5) / 8.5); const back = new T.Vector3(R.to.x - R.from.x, 0, R.to.z - R.from.z).normalize(); Object.assign(c, { x: p.x - back.x * 14 + 6, y: p.y + 5 - k * 1, z: p.z - back.z * 14 + 4, lx: p.x, ly: p.y + 1, lz: p.z }); }
      return c;
    });
    if (first) { L.save.walrusEgg = true; L.save.coins = (L.save.coins || 0) + 1000000; L.persist(); }
    EG.ride.first = first;
  }
  function updateRide(dt) {
    const R = EG.ride; if (!R) return; R.t += dt; const W0 = EG.plush, t = R.t;
    if (t < 2.5) { // wächst, hüpft, schüttelt sich
      const s = .6 + Math.min(1, t / 2) * 1.4; W0.scale.setScalar(s); W0.position.y = R.from.y + Math.abs(Math.sin(t * 6)) * .5; W0.rotation.y = Math.sin(t * 8) * .2;
      if (Math.random() < dt * 30) L.fx(['#ff9ab8', '#ffd040', '#ffffff'][Math.floor(Math.random() * 3)], W0.position.x, W0.position.y + 2, W0.position.z, 2, 4, { basic: true, size: .15, life: 1.2 });
    } else {
      const k = Math.min(1, (t - 2.5) / 8.5), e = k * k * (3 - 2 * k);
      const x = R.from.x + (R.to.x - R.from.x) * e, z = R.from.z + (R.to.z - R.from.z) * e, y = R.from.y + Math.sin(e * Math.PI) * 120 + (R.to.y - R.from.y) * e + 1;
      W0.position.set(x, y, z); W0.rotation.set(-.15 + Math.sin(t * 3) * .05, Math.atan2(R.to.x - R.from.x, R.to.z - R.from.z), Math.sin(t * 2) * .15);
      for (const s of [-1, 1]) if (W0.userData['fl' + s]) W0.userData['fl' + s].rotation.z = s * (.3 + Math.sin(t * 12) * .6);
      if (Math.random() < dt * 25) L.fx('#ffffff', x, y, z, 2, 2, { basic: true, size: .3, life: 1 });
      // Spieler reitet auf dem Rücken
      P.x = x; P.z = z; P.y = y + 1.9; P.vy = 0; if (P.rig) { P.rig.root.position.set(x, y + 1.9, z); P.rig.root.rotation.y = W0.rotation.y; }
    }
    if (t >= 11.5 || !L.cine) {
      P.x = R.to.x; P.z = R.to.z; P.y = .5; P.vx = P.vz = P.vy = 0; P.air = true; P.spawnProt = Math.max(P.spawnProt || 0, 10);
      W0.position.copy(W0.userData.home); W0.scale.setScalar(.6); W0.rotation.set(0, 0, 0); EG.ride = null;
      if (R.first) L.banner('🦭 EASTEREGG GEFUNDEN!', 'Das Plüsch-Walross schenkt dir 1.000.000 Münzen!'); else L.msg('🦭 Danke fürs Mitfliegen! (Die Million gibt es nur einmal.)', 5000);
    }
  }
  // ---------- jedes Bild: bewegte/blinkende Plattformen, Fallen = zurück zum Start ----------
  const ou = L.updateEnv;
  let lastOn = null;
  L.updateEnv = function (dt, c, f, paused) {
    ou(dt, c, f, paused);
    if (!EG.base || paused || L.state !== 'game') return;
    updateRide(dt);
    const near = Math.abs(P.x - EG.base.x) < 60 && Math.abs(P.z - EG.base.z) < 60; if (!near) return;
    const t = performance.now() / 1000;
    let on = null; const py = P.y || 0;
    for (const p of EG.plats) {
      if (p.amp) { const nx = p.x0 + Math.sin(t * p.spd + p.ph) * p.amp; if (Math.abs(P.x - p.x) < p.w / 2 + .3 && Math.abs(P.z - p.z) < p.d / 2 + .3 && Math.abs(py - p.top) < .1) { P.x += nx - p.x; on = p; } p.x = nx; p.m.position.x = nx; }
      if (p.blink) { const ph = (t * .5 + p.ph * .37) % 3; p.hidden = ph > 2.3; p.m.visible = !p.hidden || ph < 2.45; p.m.material = L.mat(ph > 1.8 && !p.hidden ? '#ff2020' : '#c060ff'); }
      if (p.tramp && Math.abs(P.x - p.x) < p.w / 2 && Math.abs(P.z - p.z) < p.d / 2 && Math.abs(py - p.top) < .15 && !P.air) { P.vy = 15; P.air = true; P.y = p.top + .1; L.snd.land && L.snd.land({ x: P.x, y: py, z: P.z }); }
    }
    lastOn = on;
    // Absturz abfangen: zurück zum Start (ohne Sturzschaden)
    if (P.air && P.vy < -12 && py < 6 && Math.hypot(P.x - EG.base.x, P.z - EG.base.z) < 26 && !EG.ride) { P.x = EG.base.x; P.z = EG.base.z + 1; P.y = .6; P.vy = 0; P.air = false; L.msg('🦭 Runtergefallen – nochmal von vorn!', 1500); }
    if (EG.plush && !EG.ride) EG.plush.rotation.y += dt * .6;
  };
})();
