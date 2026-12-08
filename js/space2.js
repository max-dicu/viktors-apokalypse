'use strict';
// WELTALL (Teil 2): Laufen auf schwebenden Inseln (mit Monstern), verfluchte Piraten-Dublone (unendlich Geld),
// Wurmloch-Tunnel (im Spiel steuerbar), Zeitsprung durchs schwarze Loch in DEN SPALT, Bosskampf gegen DEN ZEUGEN,
// Tor-Ring zu 500 Universen (solange er K.O. ist), Entern von Xel-Kreuzern im Raumanzug, Start auf besuchten Inseln.
// Außerdem: jedes Fahrzeug hat mindestens 2 Plätze, Autos/Busse 4.
(function () {
  const L = window.L, T = THREE, P = L.player, SP = L.SPACE; if (!SP) return;
  const { V3, R, clamp, rng, std, basic, glowSprite, label, swirlMat } = SP;
  const W = SP.W, ship = SP.ship, save = L.save, scene = SP.scene, cam = SP.cam;
  const tv = new T.Vector3(), tv2 = new T.Vector3();

  // ================= Sitzplätze für alle Fahrzeuge =================
  const obv = L.buildVehicle;
  L.buildVehicle = function (type, cust) {
    const rig = obv.apply(this, arguments);
    try {
      const t = L.VTYPES && L.VTYPES[type];
      if (rig && rig.seat) {
        let seats = rig.seats || [rig.seat]; const s0 = seats[0];
        const car = t && t.kind === 'car';
        if (seats.length < 2) seats = [s0, { x: s0.x, y: s0.y + (car ? 0 : .05), z: s0.z - (car ? 1 : .6) }];
        if (car && seats.length < 4) { const l = (t.len || 4); while (seats.length < 4) { const i = seats.length; seats.push({ x: (i % 2 ? -1 : 1) * Math.abs(s0.x || .45), y: s0.y, z: s0.z - (i >= 2 ? l * .22 : 0) }); } }
        rig.seats = seats;
      }
    } catch (e) { /* Modell ohne Sitz */ }
    return rig;
  };

  // ================= Spieler-Schaden im All =================
  // Sichtlinie durch Innenräume (keine Schüsse durch Wände), alle 0,35 s neu geprüft
  function see(m) { m.losT = (m.losT || 0) - 1 / 60; if (m.losT > 0) return m.los; m.losT = .35; const a = m.pos, b = WK.pos; m.los = true; if (!WK.boxes) return true; const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 1.2); for (let i = 1; i < n && m.los; i++) { const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n; for (const q of WK.boxes) if (x > q[0] && x < q[2] && z > q[1] && z < q[3]) { m.los = false; break; } } return m.los; }
  SP.damagePlayer = function (d, why) {
    if (performance.now() < (SP.protUntil || 0)) return;
    if (SP.godmode || (L.suitOn && L.suitOn())) { SP.hurtFlash = 1; return; }
    P.hp -= d; SP.hurtFlash = 1; L.snd.hurt && L.snd.hurt();
    if (P.hp <= 0) { P.hp = 1; SP.deathWhy = why; SP.dying = .01; }
  };
  SP.walkHit = function (b) {
    if (!['walk', 'interior', 'shipwalk', 'mega', 'eva'].includes(SP.mode)) return false;
    if (b.pos.distanceTo(tv.copy(WK.pos).setY(WK.pos.y + 1.1)) < 1.1) { SP.damagePlayer(b.dmg, 'Von einem Alien-Blaster getroffen'); return true; }
    return false;
  };

  // ================= Ausführliche Inseln in der Nähe =================
  const built = [];
  function deco(g, st, r, I) {
    const n = Math.round(I.R / 9);
    for (let i = 0; i < n; i++) {
      const a = r() * 6.283, d = (.2 + r() * .72) * I.R; if (d < 22) continue; const x = Math.cos(a) * d, z = Math.sin(a) * d, s = .8 + r() * 1.4;
      const o = new T.Group(); o.position.set(x, 0, z);
      if (st.deco === 'baum') { const tr = new T.Mesh(new T.CylinderGeometry(.5, .7, 5, 6), std(0x5a3a22, .9)); tr.position.y = 2.5; o.add(tr); const cr = new T.Mesh(new T.IcosahedronGeometry(3, 0), std(0x3a8a30, .9, 0, { flatShading: true })); cr.position.y = 6.5; o.add(cr); }
      else if (st.deco === 'tanne') { for (let k = 0; k < 3; k++) { const c = new T.Mesh(new T.ConeGeometry(3 - k * .7, 3, 8), std(k % 2 ? 0x2a5a3a : 0xeef4fa, .9)); c.position.y = 2.5 + k * 2; o.add(c); } }
      else if (st.deco === 'kaktus') { const c = new T.Mesh(new T.CylinderGeometry(.6, .7, 5, 8), std(0x4a8a3a, .8)); c.position.y = 2.5; o.add(c); const ar = new T.Mesh(new T.CylinderGeometry(.4, .4, 2, 6), std(0x4a8a3a, .8)); ar.position.set(1, 3, 0); ar.rotation.z = -.9; o.add(ar); }
      else if (st.deco === 'kristall') { const c = new T.Mesh(new T.OctahedronGeometry(1.5, 0), std(0x7ae8ff, .1, .3, { emissive: 0x2070a0, flatShading: true })); c.scale.set(1, 3, 1); c.position.y = 4; c.rotation.z = r() - .5; o.add(c); }
      else if (st.deco === 'lava') { const c = new T.Mesh(new T.CircleGeometry(2.5, 12), basic(0xff6a20)); c.rotation.x = -Math.PI / 2; c.position.y = .12; o.add(c); const rk = new T.Mesh(new T.DodecahedronGeometry(1.4, 0), std(0x2a1a18, .9)); rk.position.set(3, .8, 0); o.add(rk); }
      else if (st.deco === 'pilz') { const s0 = new T.Mesh(new T.CylinderGeometry(.5, .7, 3, 8), std(0xf0e0d0, .8)); s0.position.y = 1.5; o.add(s0); const c = new T.Mesh(new T.SphereGeometry(2.4, 12, 8, 0, 6.283, 0, Math.PI / 2), std(r() < .5 ? 0xd03a6a : 0x8a3ad0, .6, 0, { emissive: 0x200818 })); c.position.y = 3; o.add(c); }
      else if (st.deco === 'bonbon') { const c = new T.Mesh(new T.TorusGeometry(1.6, .5, 8, 16), std([0xff6ab0, 0x6ad0ff, 0xffe060][i % 3], .3)); c.position.y = 2; o.add(c); const st2 = new T.Mesh(new T.CylinderGeometry(.15, .15, 3, 6), std(0xffffff, .5)); st2.position.y = .5; o.add(st2); }
      else { const c = new T.Mesh(new T.BoxGeometry(1.4, 3 + r() * 5, 1.4), std(0x8a8a80, .9)); c.position.y = 2; c.rotation.z = (r() - .5) * .3; o.add(c); }
      o.scale.setScalar(s); g.add(o);
    }
  }
  function buildDetail(I) {
    const r = rng(I.seed), st = I.style, g = new T.Group(); g.position.copy(I.pos);
    const top = new T.Mesh(new T.CircleGeometry(I.R * .99, 48), std(st.top, .95)); top.rotation.x = -Math.PI / 2; top.position.y = .35; g.add(top);
    const rim = new T.Mesh(new T.TorusGeometry(I.R * .99, 1.2, 6, 64), std(st.rock, .9)); rim.rotation.x = Math.PI / 2; rim.position.y = .2; g.add(rim);
    const pad = new T.Mesh(new T.RingGeometry(9, 11, 32), basic(0x40e0ff)); pad.rotation.x = -Math.PI / 2; pad.position.y = .45; g.add(pad);
    deco(g, st, r, I);
    const lb = label('🏝 Insel ' + (I.id + 1) + ' · ' + st.n, '#d0ffd8'); lb.position.y = 40; lb.scale.set(120, 17, 1); g.add(lb);
    if (SP.uni === 0 && I.id === SP.coinIsl && !SP.coinTaken) { const ch = chest(); ch.position.set(I.R * .55, .4, 0); g.add(ch); I.chest = ch; }
    SP.U.add(g); I.built = g; built.push(I);
  }
  function chest() {
    const g = new T.Group(), wood = std(0x6a3a18, .8), gold = std(0xffc840, .3, .9, { emissive: 0x402000 });
    const b = new T.Mesh(new T.BoxGeometry(2.4, 1.4, 1.6), wood); b.position.y = .7; g.add(b);
    const lid = new T.Mesh(new T.CylinderGeometry(.8, .8, 2.4, 12, 1, false, 0, Math.PI), wood); lid.rotation.z = Math.PI / 2; lid.position.y = 1.4; g.add(lid);
    for (const x of [-1, 1]) { const s = new T.Mesh(new T.BoxGeometry(.15, 1.5, 1.7), gold); s.position.set(x * .9, .8, 0); g.add(s); }
    const coin = new T.Mesh(new T.CylinderGeometry(.55, .55, .12, 24), gold); coin.rotation.x = Math.PI / 2; coin.position.y = 2.8; g.add(coin); g.userData.coin = coin;
    g.add(glowSprite(0xffc040, 9, .5));
    return g;
  }
  function updateIslands() {
    const ref = SP.mode === 'walk' ? WK.pos : ship.pos;
    for (const I of W.islands) { const d = I.pos.distanceTo(ref); if (!I.built && d < 3000) buildDetail(I); }
    if (built.length > 10) { built.sort((a, b) => b.pos.distanceTo(ref) - a.pos.distanceTo(ref)); const I = built.shift(); if (I !== WK.isl) { SP.U.remove(I.built); I.built = null; I.chest = null; } else built.push(I); }
  }

  // ================= Laufen (Inseln + Alien-Schiff) =================
  const WK = SP.WK = { pos: V3(0, 0, 0), vy: 0, yaw: 0, pitch: -.1, isl: null, floorY: 0, ph: 0, cd: 0, mons: [], boxes: null };
  function startWalk(I) {
    SP.mode = 'walk'; WK.isl = I; WK.boxes = null; WK.floorY = I.pos.y + .4;
    // Schiff auf das Landefeld
    ship.pos.set(I.pos.x, I.pos.y + 3.2, I.pos.z); ship.q.setFromAxisAngle(V3(0, 1, 0), SP.R(0, 6.28)); ship.spd = 0; ship.vel.set(0, 0, 0);
    if (ship.mesh) { ship.mesh.position.copy(ship.pos); ship.mesh.quaternion.copy(ship.q); ship.mesh.visible = true; }
    WK.pos.set(I.pos.x + 9, WK.floorY, I.pos.z + 9); WK.vy = 0; WK.yaw = Math.atan2(9, 9);
    scene.add(P.rig.root); P.rig.root.visible = true; SP.cockpit.visible = false;
    const key = SP.uni + ':' + I.id; if (!save.spaceVisited.includes(key)) { save.spaceVisited.push(key); L.persist(); SP.msg('🏝 Neue Insel entdeckt! Hier kannst du ab jetzt auch starten (Menü).', 4000); }
    else SP.msg('🏝 ' + I.style.n + ' – E am Schiff = weiterfliegen', 3000);
    spawnMonsters(I);
  }
  function startInteriorWalk() { SP.mode = 'interior'; scene.add(P.rig.root); P.rig.root.visible = SP.view !== 'first'; WK.vy = 0; }
  function stopWalk() { if (P.rig.root.parent === scene) scene.remove(P.rig.root); clearMons(); WK.isl = null; }
  SP.onLeave = () => { stopWalk(); clearInterior(); SP.renderer && 0; L.renderer.domElement.style.filter = ''; SP.U.visible = true; setSkyVis(true); if (tunnel) tunnel.g.visible = false; };
  function setSkyVis(v) { scene.traverse((o) => { if (o.geometry && o.geometry.parameters && o.geometry.parameters.radius === 300000) o.visible = v; }); }
  function walkUpdate(dt) {
    const k = L.keys;
    WK.yaw -= L.mouse.dx * .0024 * (L.S().sens || 1); WK.pitch = clamp(WK.pitch - L.mouse.dy * .0022 * (L.S().sens || 1), -1.2, 1.1);
    const jx = SP.walkJoy ? SP.walkJoy.x : 0, jy = SP.walkJoy ? SP.walkJoy.y : 0;
    let f = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0) - jy, s = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0) + jx;
    const run = k.ShiftLeft || k.ShiftRight, spd = run ? 8.5 : 4.8, len = Math.hypot(f, s) || 1;
    const fx = -Math.sin(WK.yaw), fz = -Math.cos(WK.yaw), rx = Math.cos(WK.yaw), rz = -Math.sin(WK.yaw);
    let mx = (fx * f + rx * s) / len * spd, mz = (fz * f + rz * s) / len * spd; if (!f && !s) mx = mz = 0;
    let nx = WK.pos.x + mx * dt, nz = WK.pos.z + mz * dt;
    if (WK.boxes) { for (const b of WK.boxes) { if (nx > b[0] - .4 && nx < b[2] + .4 && nz > b[1] - .4 && nz < b[3] + .4) { const ox = Math.min(nx - (b[0] - .4), b[2] + .4 - nx), oz = Math.min(nz - (b[1] - .4), b[3] + .4 - nz); if (ox < oz) nx = nx < (b[0] + b[2]) / 2 ? b[0] - .4 : b[2] + .4; else nz = nz < (b[1] + b[3]) / 2 ? b[1] - .4 : b[3] + .4; } } }
    WK.pos.x = nx; WK.pos.z = nz;
    // Boden
    let floor = WK.floorY;
    if (SP.mode === 'walk' && WK.isl) { const d = Math.hypot(WK.pos.x - WK.isl.pos.x, WK.pos.z - WK.isl.pos.z); if (d > WK.isl.R * .985) floor = -1e9; }
    WK.vy -= 22 * dt; WK.pos.y += WK.vy * dt;
    const onG = WK.pos.y <= floor + .01; if (onG) { WK.pos.y = floor; WK.vy = 0; if (L.hit('Space')) WK.vy = 8.5; }
    if (SP.mode === 'walk' && WK.pos.y < WK.floorY - 140) { SP.damagePlayer(25, 'Von einer Insel ins All gefallen'); WK.pos.set(ship.pos.x + 6, WK.floorY, ship.pos.z + 6); WK.vy = 0; SP.msg('🌌 Ins All gefallen – zurück beim Schiff.', 3000); }
    // Figur
    const moving = mx || mz; WK.ph += dt * (run ? 11 : 7) * (moving ? 1 : 0);
    const r = P.rig; r.root.position.copy(WK.pos); if (moving) WK.myaw = Math.atan2(mx, mz); r.root.rotation.set(0, WK.myaw || 0, 0);
    L.animHuman(r, { mode: !onG ? 'jump' : run && moving ? 'run' : 'walk', phase: WK.ph, speed: moving ? 1 : 0, aim: true, pitch: WK.pitch * .6 });
    // Kamera
    const dir = V3(-Math.sin(WK.yaw) * Math.cos(WK.pitch), Math.sin(WK.pitch), -Math.cos(WK.yaw) * Math.cos(WK.pitch));
    if (SP.view === 'first') { r.root.visible = false; cam.position.copy(WK.pos).add(V3(0, 1.62, 0)); }
    else { r.root.visible = true; const back = SP.mode === 'interior' ? 3.2 : 4.6; cam.position.copy(WK.pos).add(V3(0, 2.1, 0)).addScaledVector(dir, -back).add(V3(rx * .7, 0, rz * .7)); }
    cam.up.set(0, 1, 0); cam.lookAt(tv.copy(cam.position).add(dir)); SP.cockpit.visible = false; cam.fov = 72; cam.updateProjectionMatrix();
    // Laserpistole
    WK.cd -= dt;
    if ((L.mouse.left || SP.touch.fire) && WK.cd <= 0) {
      const wp = SP.weapon || { rate: .22, spd: 160, col: 0xff60a0, dmg: 22, n: 1, spread: 0, size: .25 };
      WK.cd = wp.rate; const o = WK.pos.clone().add(V3(0, 1.4, 0)).addScaledVector(V3(rx, 0, rz), .3);
      for (let i = 0; i < (wp.n || 1); i++) { const aim = cam.position.clone().addScaledVector(dir, 60).add(V3(R(-1, 1), R(-1, 1), R(-1, 1)).multiplyScalar((wp.spread || 0) * 60)); SP.fireBolt(o.clone(), aim.sub(o), wp.spd, wp.col, wp.dmg, true, wp.size || .25); } L.tn && L.tn({ f: 1800, fTo: 500, dur: .08, type: 'square', vol: .04 });
    }
    return { dir, rx, rz };
  }

  // ---------- Inselmonster ----------
  function monsterMesh(kind, col) {
    const g = new T.Group(), m = std(col, .6, .1, { emissive: new T.Color(col).multiplyScalar(.15) }), eye = basic(0xffff60), legs = [];
    if (kind === 'krabbler') { const b = new T.Mesh(new T.SphereGeometry(.9, 12, 8), m); b.scale.set(1.3, .7, 1); b.position.y = .9; g.add(b); for (let i = 0; i < 6; i++) { const l = new T.Mesh(new T.CylinderGeometry(.08, .05, 1.4, 5), m); const s = i < 3 ? -1 : 1; l.position.set(s * 1.1, .55, (i % 3 - 1) * .6); l.rotation.z = s * .9; g.add(l); legs.push(l); } for (const s of [-1, 1]) { const e = new T.Mesh(new T.SphereGeometry(.14, 6, 4), eye); e.position.set(s * .3, 1.2, .8); g.add(e); } }
    else if (kind === 'stachel') { const b = new T.Mesh(new T.IcosahedronGeometry(.9, 0), m); b.position.y = .95; g.add(b); for (let i = 0; i < 14; i++) { const sp = new T.Mesh(new T.ConeGeometry(.15, .9, 5), m); const d = V3(R(-1, 1), R(-1, 1), R(-1, 1)).normalize(); sp.position.copy(d).multiplyScalar(.95).add(V3(0, .95, 0)); sp.quaternion.setFromUnitVectors(V3(0, 1, 0), d); b.add(sp); sp.position.sub(V3(0, .95, 0)); } for (const s of [-1, 1]) { const e = new T.Mesh(new T.SphereGeometry(.16, 6, 4), eye); e.position.set(s * .3, 1.2, .78); g.add(e); } g.userData.roll = b; }
    else if (kind === 'xel') { const b = new T.Mesh(new T.CylinderGeometry(.35, .45, 1.2, 8), m); b.position.y = 1.1; g.add(b); const h = new T.Mesh(new T.SphereGeometry(.45, 12, 8), m); h.scale.set(1, 1.3, 1); h.position.y = 2.05; g.add(h); for (const s of [-1, 1]) { const e = new T.Mesh(new T.SphereGeometry(.13, 8, 6), basic(0x000000)); e.scale.set(1.4, 1, .6); e.position.set(s * .18, 2.15, .38); g.add(e); const l = new T.Mesh(new T.CylinderGeometry(.1, .08, 1, 6), m); l.position.set(s * .2, .5, 0); g.add(l); legs.push(l); } const gun = new T.Mesh(new T.BoxGeometry(.15, .15, .7), std(0x202020, .4, .6)); gun.position.set(.45, 1.3, .35); g.add(gun); }
    else { // geist (Geisterpirat)
      const b = new T.Mesh(new T.ConeGeometry(1.1, 2.6, 14, 1, true), std(0x9adfd0, .3, 0, { transparent: true, opacity: .65, emissive: 0x2a6a60, side: T.DoubleSide })); b.position.y = 1.6; b.rotation.x = Math.PI; g.add(b);
      const h = new T.Mesh(new T.SphereGeometry(.7, 12, 10), b.material); h.position.y = 3.1; g.add(h);
      const hat = new T.Mesh(new T.CylinderGeometry(.2, 1.1, .5, 3), std(0x101010, .8)); hat.position.y = 3.7; hat.rotation.y = Math.PI / 2; g.add(hat);
      for (const s of [-1, 1]) { const e = new T.Mesh(new T.SphereGeometry(.13, 6, 4), basic(0xff3030)); e.position.set(s * .25, 3.2, .6); g.add(e); }
      const sw = new T.Mesh(new T.BoxGeometry(.08, .08, 1.6), std(0xd0d0d0, .2, .9)); sw.position.set(.8, 2.2, .6); g.add(sw);
      g.userData.float = true;
    }
    g.userData.legs = legs; return g;
  }
  function addMon(kind, pos, hp, col, opts) {
    const g = monsterMesh(kind, col); g.position.copy(pos); scene.add(g);
    const m = Object.assign({ kind, g, pos: pos.clone(), home: pos.clone(), hp, max: hp, cd: R(.5, 1.5), dead: false, ph: R(0, 6), spd: kind === 'stachel' ? 6 : kind === 'geist' ? 5.5 : 4.6 }, opts || {});
    m.tg = { pos: () => tv2.copy(m.pos).setY(m.pos.y + 1), r: kind === 'geist' ? 1.6 : 1.1, alive: () => !m.dead, hit: (d) => { m.hp -= d; m.aggro = true; SP.emit(tv2.copy(m.pos).setY(m.pos.y + 1), V3(0, 2, 0), '#ffffff', .3, 4); if (m.hp <= 0 && !m.dead) killMon(m); } };
    SP.targets.push(m.tg); WK.mons.push(m); return m;
  }
  function killMon(m) {
    m.dead = true; m.deadT = 1.2; for (let i = 0; i < 30; i++) SP.emit(tv2.copy(m.pos).setY(m.pos.y + 1), V3(R(-6, 6), R(2, 9), R(-6, 6)), m.kind === 'xel' ? '#9aff50' : '#ffd0a0', R(.4, 1));
    const c = m.cap ? 3000 : m.boss ? 1500 : m.kind === 'xel' ? 60 : 40; if (m.onDie) setTimeout(() => m.onDie(m), 50); L.save.coins = (L.save.coins || 0) + c; L.persist(); SP.msg((m.cap ? '👑 Der Kapitän ist besiegt! ' : m.boss ? '☠️ Der Geisterpirat ist besiegt! ' : '💥 Besiegt! ') + '+' + c + ' 🪙', 2000);
  }
  function clearMons() { for (const m of WK.mons) { scene.remove(m.g); const i = SP.targets.indexOf(m.tg); if (i >= 0) SP.targets.splice(i, 1); } WK.mons.length = 0; }
  function spawnMonsters(I) {
    clearMons(); const r = rng(I.seed + 5), kinds = ['krabbler', 'stachel'], n = 2 + Math.floor(r() * 4);
    const col = new T.Color(I.style.top).offsetHSL(.5, 0, -.15).getHex();
    for (let i = 0; i < n; i++) { const a = r() * 6.28, d = I.R * (.3 + r() * .55); addMon(kinds[Math.floor(r() * 2)], V3(I.pos.x + Math.cos(a) * d, WK.floorY, I.pos.z + Math.sin(a) * d), 50 + Math.floor(r() * 40), col); }
    if (SP.uni === 0 && I.id === SP.coinIsl && !SP.coinTaken) addMon('geist', V3(I.pos.x + I.R * .45, WK.floorY, I.pos.z + 4), 420, 0x9adfd0, { boss: true, spd: 5 });
  }
  function updateMons(dt) {
    for (let i = WK.mons.length - 1; i >= 0; i--) {
      const m = WK.mons[i];
      if (m.dead) { m.deadT -= dt; m.g.rotation.z = Math.min(1.5, m.g.rotation.z + dt * 3); m.g.position.y -= dt * .5; if (m.deadT <= 0) { scene.remove(m.g); const k = SP.targets.indexOf(m.tg); if (k >= 0) SP.targets.splice(k, 1); WK.mons.splice(i, 1); } continue; }
      m.ph += dt * 6; const d = Math.hypot(WK.pos.x - m.pos.x, WK.pos.z - m.pos.z);
      if (m.kind === 'xel') {
        // Schütze: Abstand halten, zielen, feuern
        const sees = d < 34 && see(m); if (sees) { m.aggro = true; } if (m.aggro) { const want = d < 9 ? -1 : d > 18 ? 1 : 0; const ax = (WK.pos.x - m.pos.x) / (d || 1), az = (WK.pos.z - m.pos.z) / (d || 1); let nx = m.pos.x + (ax * want + -az * Math.sin(m.ph * .3)) * 2.6 * dt, nz = m.pos.z + (az * want + ax * Math.sin(m.ph * .3)) * 2.6 * dt; if (!blocked(nx, nz)) { m.pos.x = nx; m.pos.z = nz; } m.g.rotation.y = Math.atan2(ax, az);
          m.cd -= dt; if (m.cd <= 0 && sees) { const wp = m.wpn; m.cd = wp ? wp.rate * (m.cap ? 2.5 : 6) : R(1.1, 2); const o = m.pos.clone().add(V3(0, 1.3 * (m.g.scale.y || 1), 0)); for (let q = 0; q < (wp ? Math.min(wp.n, 4) : 1); q++) SP.fireBolt(o.clone(), WK.pos.clone().add(V3(R(-.6, .6), 1.1, R(-.6, .6))).sub(o), wp ? Math.min(70, wp.spd * .35) : 42, wp ? wp.col : 0x9aff50, wp ? Math.max(5, wp.dmg * (m.cap ? .45 : .3)) : 7, false, .5); } }
      } else {
        if (d < (m.boss ? 40 : 26) || m.aggro) { m.aggro = true; const ax = (WK.pos.x - m.pos.x) / (d || 1), az = (WK.pos.z - m.pos.z) / (d || 1); if (d > 1.6) { m.pos.x += ax * m.spd * dt; m.pos.z += az * m.spd * dt; } m.g.rotation.y = Math.atan2(ax, az); m.cd -= dt; if (d < 2 && m.cd <= 0 && Math.abs(WK.pos.y - m.pos.y) < 2) { m.cd = m.boss ? .8 : 1.1; SP.damagePlayer(m.boss ? 18 : 10, m.boss ? 'Der Geisterpirat hat dich erwischt' : 'Ein Inselmonster hat dich erwischt'); } }
        else { m.pos.x += Math.cos(m.ph * .1) * dt * 1.2; m.pos.z += Math.sin(m.ph * .13) * dt * 1.2; }
        if (WK.isl) { const dd = Math.hypot(m.pos.x - WK.isl.pos.x, m.pos.z - WK.isl.pos.z); if (dd > WK.isl.R * .9) { m.pos.x = WK.isl.pos.x + (m.pos.x - WK.isl.pos.x) * WK.isl.R * .9 / dd; m.pos.z = WK.isl.pos.z + (m.pos.z - WK.isl.pos.z) * WK.isl.R * .9 / dd; } }
      }
      m.g.position.copy(m.pos); if (m.g.userData.float) m.g.position.y += .4 + Math.sin(m.ph * .5) * .3;
      for (let k = 0; k < m.g.userData.legs.length; k++) m.g.userData.legs[k].rotation.x = Math.sin(m.ph + k * 1.7) * .5;
      if (m.g.userData.roll) m.g.userData.roll.rotation.x += dt * m.spd;
    }
  }
  const blocked = (x, z) => { if (!WK.boxes) return false; for (const b of WK.boxes) if (x > b[0] - .5 && x < b[2] + .5 && z > b[1] - .5 && z < b[3] + .5) return true; return false; };

  // ================= Piraten-Dublone =================
  SP.afterStart = function () {
    SP.coinIsl = Math.floor(Math.random() * 400); SP.coinTaken = false; SP.hasCoin = false;
    // Start auf einer besuchten Weltall-Insel
    const spot = save.spaceSpawn; if (spot && save.spaceVisited.includes(spot)) setTimeout(() => startOnIsland(spot), 300);
  };
  SP.coinLost = () => { if (SP.hasCoin) { SP.hasCoin = false; SP.coinTaken = false; L.msg('🪙 Die verfluchte Dublone ist zurück in ihre Truhe geflogen …', 4000); } };
  SP.onLanded = () => {
    if (SP.hasCoin) { SP.hasCoin = false; save.infMoney = true; save.coins = 999999999; L.persist(); L.banner('🏴‍☠️ DU HAST ES GESCHAFFT!', 'Die verfluchte Piraten-Dublone gehört dir – ab jetzt hast du UNENDLICH GELD!'); }
  };
  SP.mapExtra = function (g, P2, dot) {
    if (SP.uni === 0 && L.suitOn && L.suitOn() && !SP.coinTaken) { const I = W.islands[SP.coinIsl]; if (I) { const [x, y] = P2(I.pos); g.font = '22px Arial'; g.fillText('🪙', x, y + 8); g.fillStyle = '#ffd040'; g.fillText('Dublone (nur Admin)', x, y - 14); } }
    for (const k of save.spaceVisited) { const [u, id] = k.split(':'); if (String(SP.uni) === u && W.islands[+id]) dot(W.islands[+id].pos, '#7dff9a', 4); }
  };
  // unendlich Geld
  const oue = L.updateEnv; let moneyT = 0;
  L.updateEnv = function (dt, c, f, paused) { oue(dt, c, f, paused); moneyT -= dt; if (moneyT <= 0) { moneyT = 1; if (save.infMoney && (save.coins || 0) < 999999999) { save.coins = 999999999; } } };

  // ================= Start auf einer besuchten Insel =================
  function startOnIsland(key) {
    const [u, id] = key.split(':'); if (u !== '0') return;
    SP.enterSpaceMode(); SP.toSpace();
    const I = W.islands[+id]; if (!I) return;
    if (!I.built) buildDetail(I);
    startWalk(I); SP.msg('🏝 Start auf Insel ' + (I.id + 1) + ' (' + I.style.n + ') – E am Schiff zum Losfliegen', 5000);
  }
  addEventListener('load', () => {
    const sb = document.getElementById('btnSpawn'); if (!sb) return;
    const b = document.createElement('button'); b.className = 'btn'; b.id = 'btnSpaceSpawn';
    const lab = () => { const k = save.spaceSpawn; b.textContent = k ? '🛸 Weltall-Start: Insel ' + (+k.split(':')[1] + 1) : '🛸 Weltall-Start: aus'; };
    b.onclick = () => { const opts = [null].concat(save.spaceVisited.filter((k) => k.startsWith('0:'))); if (opts.length < 2) { b.title = 'Lande erst mit dem Sternenkreuzer auf einer Weltall-Insel.'; L.msg && L.msg('🛸 Lande erst auf einer Weltall-Insel – dann kannst du dort starten.', 3000); return; } save.spaceSpawn = opts[(opts.indexOf(save.spaceSpawn || null) + 1) % opts.length]; L.persist(); lab(); };
    sb.parentNode.insertBefore(b, sb.nextSibling); lab();
  });

  // ================= Wurmloch-Tunnel =================
  let tunnel = null;
  function buildTunnel() {
    const g = new T.Group(); g.position.set(0, -150000, 0);
    const mat = new T.ShaderMaterial({ uniforms: { t: { value: 0 }, c1: { value: new T.Color() }, c2: { value: new T.Color() } }, side: T.BackSide, depthWrite: true,
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform float t; uniform vec3 c1; uniform vec3 c2; varying vec2 vU; void main(){ float s = sin(vU.y*260.0 + t*30.0 + sin(vU.x*25.13)*2.0)*0.5+0.5; float w = sin(vU.x*6.2832*6.0 + vU.y*80.0 - t*6.0)*0.5+0.5; vec3 c = mix(c1, c2, w) * (0.5 + s*0.9); gl_FragColor = vec4(c, 1.0); }' });
    const cyl = new T.Mesh(new T.CylinderGeometry(60, 60, 9000, 40, 1, true), mat); cyl.rotation.x = Math.PI / 2; cyl.position.z = -4300; g.add(cyl);
    for (let i = 0; i < 30; i++) { const rg = new T.Mesh(new T.TorusGeometry(57, 1.2, 6, 40), basic(0xffffff, { transparent: true, opacity: .6 })); rg.position.z = -i * 300; g.add(rg); }
    scene.add(g); return { g, mat };
  }
  SP.enterTunnel = function (hole) {
    if (!tunnel) tunnel = buildTunnel();
    tunnel.g.visible = true; tunnel.mat.uniforms.c1.value.set(hole.c1 || '#40e0ff'); tunnel.mat.uniforms.c2.value.set(hole.c2 || '#a040ff');
    SP.mode = 'tunnel'; SP.tun = { hole, z: 0, x: 0, y: 0, t: 0 }; SP.U.visible = false; setSkyVis(false);
    SP.msg('🌀 WURMLOCH! Bleib in der Mitte – Wände kosten Schild!', 2500); L.tn && L.tn({ f: 80, fTo: 900, dur: 1.2, type: 'sawtooth', vol: .15 });
  };
  function tunnelUpdate(dt) {
    const T0 = SP.tun; T0.t += dt; tunnel.mat.uniforms.t.value += dt;
    const k = L.keys;
    T0.x += (L.mouse.dx * .05 + SP.touch.x * 40 * dt + ((k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0)) * 40 * dt); T0.y += (-L.mouse.dy * .05 - SP.touch.y * 40 * dt);
    T0.x += Math.sin(T0.t * 3.1) * 14 * dt; T0.y += Math.cos(T0.t * 2.3) * 12 * dt;
    const rr = Math.hypot(T0.x, T0.y); if (rr > 46) { T0.x *= 40 / rr; T0.y *= 40 / rr; SP.damage(8, 'In der Wurmloch-Wand zerrieben'); SP.shake = 1; }
    T0.z -= 1000 * dt;
    ship.pos.set(T0.x, -150000 + T0.y, T0.z); ship.q.setFromEuler(new T.Euler(-T0.y * .004, -T0.x * .004, Math.sin(T0.t * 4) * .2, 'YXZ')); ship.spd = 1000;
    if (ship.mesh) { ship.mesh.position.copy(ship.pos); ship.mesh.quaternion.copy(ship.q); }
    for (let i = 0; i < 4; i++) SP.emit(ship.pos.clone().add(V3(R(-50, 50), R(-50, 50), -R(100, 600))), V3(0, 0, 900), Math.random() < .5 ? '#ffffff' : '#a0e0ff', .5);
    SP.updateCam(dt);
    if (T0.t > 4) exitTunnel();
  }
  function exitTunnel() {
    const h = SP.tun.hole; tunnel.g.visible = false; SP.U.visible = true; setSkyVis(true); SP.mode = 'fly'; SP.camPos = null;
    if (h.target != null) { SP.buildUniverse(h.target); placeShip(V3(0, 300, -900), V3(0, 0, 1)); }
    else if (h.home) { SP.buildUniverse(0); placeShip(V3(2600, 600, 2600), V3(-1, -.15, -1)); }
    else if (h.partner) { const p = h.partner, d = V3(0, 0, 0).sub(p.pos).normalize(); placeShip(p.pos.clone().addScaledVector(d, 160), d); }
    SP.hurtFlash = 0; SP.H.fade.style.background = '#fff'; SP.H.fade.style.opacity = .9; setTimeout(() => { SP.H.fade.style.opacity = 0; SP.H.fade.style.background = '#000'; }, 120);
  }
  function placeShip(p, dir) { ship.pos.copy(p); ship.q.setFromUnitVectors(V3(0, 0, -1), dir.clone().normalize()); ship.spd = 160; ship.vel.copy(dir).setLength(160); ship.inv = 2; }
  SP.placeShip = placeShip;

  // ================= Zeitsprung (schwarzes Loch) =================
  SP.enterTimeJump = function () { SP.mode = 'jump'; SP.jt = 0; SP.msg('⏳ ZEITSPRUNG! Das schwarze Loch reißt dich durch die Zeit …', 4000); L.tn && L.tn({ f: 40, fTo: 20, dur: 4, type: 'sawtooth', vol: .25 }); };
  function jumpUpdate(dt) {
    SP.jt += dt; const t = SP.jt, c = L.renderer.domElement;
    c.style.filter = `hue-rotate(${Math.floor(t * 240)}deg) saturate(${1 + t}) contrast(${1 + t * .2})`;
    const year = Math.floor(2026 + Math.pow(10, t * 2.2)); SP.H.comp.textContent = '⏳ Jahr ' + year.toLocaleString('de-DE');
    ship.q.multiply(new T.Quaternion().setFromAxisAngle(V3(0, 0, 1), dt * (2 + t * 3))); SP.axes(); const a = SP.axes();
    ship.pos.addScaledVector(a.fwd, 300 * dt); if (ship.mesh) { ship.mesh.position.copy(ship.pos); ship.mesh.quaternion.copy(ship.q); ship.mesh.scale.set(1, 1, 1 + t * 1.5); }
    for (let i = 0; i < 20; i++) SP.emit(ship.pos.clone().add(V3(R(-200, 200), R(-200, 200), R(-200, 200))), a.fwd.clone().multiplyScalar(-1500), ['#ffffff', '#ff60ff', '#60ffff', '#ffd040'][i % 4], .4);
    SP.shake = 1; SP.updateCam(dt);
    SP.H.fade.style.background = '#ffffff'; SP.H.fade.style.opacity = Math.max(0, t - 3.6) * 2;
    if (t > 4.3) {
      c.style.filter = ''; if (ship.mesh) ship.mesh.scale.set(1, 1, 1); SP.buildUniverse('rift'); placeShip(V3(0, 220, 1800), V3(0, -.08, -1)); SP.mode = 'fly';
      SP.H.fade.style.opacity = 0; SP.H.fade.style.background = '#000';
    }
  }

  // ================= DER SPALT & DER ZEUGE =================
  const Z = SP.Z = { hp: 4000, max: 4000, ko: 0, g: null, atk: null, atkT: 4, shards: [], waves: [], beam: null, portals: [], page: 0 };
  function buildZeuge() {
    // Riesiger, kahler kosmischer Beobachter: gewaltiger Schädel, schwere Stirn, leuchtend weiße Augen, Toga + dunkler Umhang mit hohem Kragen, Steinthron
    const g = new T.Group(), skin = std(0xd6dbe6, .5), toga = std(0xe2ded4, .85), cape = std(0x1a1f42, .7, .1), trim = std(0xd8a840, .3, .8, { emissive: 0x302000 }), stone = std(0x2a2638, .85, .1), rune = basic(0x9a70ff);
    const box = (w, h, d, m, x, y, z, rx, ry, rz) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.set(rx || 0, ry || 0, rz || 0); g.add(o); return o; };
    const sph = (r, m, x, y, z, sx, sy, sz, par) => { const o = new T.Mesh(new T.SphereGeometry(r, 28, 20), m); o.position.set(x, y, z); o.scale.set(sx || 1, sy || sx || 1, sz || sx || 1); (par || g).add(o); return o; };
    const limb = (a, b, r0, r1, m) => { const d = b.clone().sub(a), o = new T.Mesh(new T.CylinderGeometry(r1, r0, d.length(), 14), m); o.position.copy(a).add(b).multiplyScalar(.5); o.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); g.add(o); return o; };
    // Thron
    box(140, 34, 104, stone, 0, 17, -6); box(160, 300, 26, stone, 0, 150, -66); const arch = new T.Mesh(new T.CylinderGeometry(80, 80, 26, 32, 1, false, 0, Math.PI), stone); arch.rotation.set(Math.PI / 2, 0, Math.PI / 2); arch.position.set(0, 300, -66); g.add(arch);
    for (const s2 of [-1, 1]) { box(22, 24, 96, stone, s2 * 76, 58, -4); box(22, 58, 22, stone, s2 * 76, 29, 38); box(20, 330, 20, stone, s2 * 82, 165, -66); const orb = sph(12, basic(0xb080ff), s2 * 82, 340, -66); void orb; }
    for (let i = 0; i < 9; i++) box(4, 22 + (i % 3) * 10, 2, rune, -40 + i * 10, 120 + (i % 2) * 70, -52);
    // Umhang mit hohem Kragen
    const cp = new T.Mesh(new T.CylinderGeometry(46, 62, 120, 24, 1, true, Math.PI * .5, Math.PI), cape); cp.material.side = T.DoubleSide; cp.position.set(0, 84, -20); g.add(cp);
    for (const s2 of [-1, 1]) box(8, 70, 46, cape, s2 * 30, 168, -34, 0, s2 * .5, s2 * .25);
    // Toga (sitzend)
    const pts = []; for (let i = 0; i <= 12; i++) { const y = i / 12; pts.push(new T.Vector2(36 + Math.sin(y * Math.PI) * 6 - y * 4 + (y > .85 ? -(y - .85) * 150 : 0), y * 98)); } const body = new T.Mesh(new T.LatheGeometry(pts, 28), toga); body.position.set(0, 34, -16); g.add(body);
    limb(V3(0, 110, -14), V3(-36, 48, 8), 9, 9, trim); // goldene Schärpe quer über die Brust
    const belt = new T.Mesh(new T.TorusGeometry(37, 3, 8, 28), trim); belt.rotation.x = Math.PI / 2; belt.position.set(0, 62, -16); g.add(belt);
    for (const s2 of [-1, 1]) { box(32, 26, 80, toga, s2 * 21, 46, 22); box(28, 58, 28, toga, s2 * 21, 15, 58); box(26, 10, 40, std(0x5a4030, .7), s2 * 21, -10, 66);
      // Arme: Schulter → Ellbogen → Hand auf der Armlehne
      const sh = V3(s2 * 44, 122, -14), el = V3(s2 * 58, 78, 8), ha = V3(s2 * 70, 74, 44); limb(sh, el, 13, 11, toga); limb(el, ha, 10, 9, skin); sph(16, toga, sh.x, sh.y, sh.z, 1, .9, 1);
      const hand = sph(10, skin, ha.x, ha.y, ha.z + 4, 1, .6, 1.4); if (s2 > 0) g.userData.hand = hand; for (let f = 0; f < 4; f++) { const fg = new T.Mesh(new T.CylinderGeometry(2.2, 2, 14, 8), skin); fg.rotation.x = Math.PI / 2 - .5; fg.position.set(ha.x - 6 + f * 4, ha.y - 4, ha.z + 18); g.add(fg); } }
    // Kopf: gewaltiger kahler Schädel
    const neck = new T.Group(); neck.position.set(0, 128, -16); g.add(neck);
    const nk = new T.Mesh(new T.CylinderGeometry(13, 15, 30, 16), skin); nk.position.y = 10; neck.add(nk);
    const head = sph(34, skin, 0, 56, -6, 1, 1.32, 1.12, neck); // riesige Kuppel
    sph(26, skin, 0, 34, 10, 1, 1.05, .95, neck); // Gesicht / Kiefer
    const brow = new T.Mesh(new T.BoxGeometry(56, 10, 14), skin); brow.position.set(0, 50, 25); brow.rotation.x = -.15; neck.add(brow);
    for (const s2 of [-1, 1]) { sph(9, skin, s2 * 15, 50, 27, 1.2, .7, .8, neck); sph(8, skin, s2 * 19, 33, 24, 1, .8, .8, neck); sph(8, skin, s2 * 34, 42, -2, .45, 1.3, .9, neck); }
    const nose = new T.Mesh(new T.BoxGeometry(7, 20, 9), skin); nose.position.set(0, 36, 33); nose.rotation.x = -.25; neck.add(nose);
    sph(10, skin, 0, 14, 22, 1, .8, .9, neck); const mouth = new T.Mesh(new T.BoxGeometry(17, 2, 2), std(0x6a5a64, .7)); mouth.position.set(0, 23, 31); neck.add(mouth);
    const eyes = [], lids = [];
    for (const s2 of [-1, 1]) {
      const e = new T.Group(); e.position.set(s2 * 12, 43, 27); neck.add(e);
      const sock = new T.Mesh(new T.SphereGeometry(7.5, 16, 12), basic(0x101018)); sock.scale.z = .5; e.add(sock);
      const ball = new T.Mesh(new T.SphereGeometry(5.8, 16, 12), basic(0xf4f6ff)); ball.position.z = 2.2; e.add(ball); // leuchtend weiß, keine Pupille
      const glow = glowSprite(0xe8e0ff, 34, 0); glow.position.z = 8; e.add(glow); e.userData.glow = glow;
      const lid = new T.Mesh(new T.SphereGeometry(7.2, 16, 10, 0, 6.283, 0, Math.PI / 2), skin); lid.scale.y = .05; lid.rotation.x = .2; lid.position.z = 1.5; e.add(lid);
      eyes.push(e); lids.push(lid);
    }
    const aura = glowSprite(0x8a70ff, 640, .22); aura.position.y = 170; g.add(aura);
    const kos = new T.Group(); kos.position.set(0, 110, 0); neck.add(kos); for (let i = 0; i < 5; i++) { const sp = new T.Sprite(new T.SpriteMaterial({ map: L.textTex('💫', 64, 64, 'rgba(0,0,0,0)', '#fff', '48px Arial'), transparent: true })); sp.scale.set(18, 18, 1); sp.position.set(Math.cos(i * 1.26) * 34, 0, Math.sin(i * 1.26) * 34); kos.add(sp); } kos.visible = false;
    const nm = label('DER ZEUGE', '#d0a0ff'); nm.scale.set(220, 32, 1); nm.position.y = 370; g.add(nm);
    g.scale.setScalar(2.4); g.position.set(0, -120, -1500); g.userData = Object.assign(g.userData, { neck, head, eyes, lids, kos });
    // Kollisions-Boxen (lokal, vor Skalierung): Thron, Armlehnen, Körper, Beine, Kopf
    g.userData.cols = [[-70, -20, -60, 70, 34, 50], [-82, 0, -80, 82, 345, -52], [-88, 40, -52, -64, 72, 44], [64, 40, -52, 88, 72, 44], [-46, 34, -56, 46, 126, 30], [-40, -16, 0, 40, 58, 86], [-38, 126, -50, 38, 222, 36]];
    return g;
  }
  SP.buildRift = function () {
    const U = SP.U;
    // schwebende Scherben + Lichtrisse
    // KRISTALL-SCHLUCHT: links neon-pink, rechts türkis-blau – facettierte Scherben, Lichtsäulen, schwebende Splitter
    const r = rng(31), o = new T.Object3D(), cc = new T.Color();
    const crystalMat = () => new T.MeshStandardMaterial({ color: 0xffffff, roughness: .18, metalness: .35, flatShading: true, emissive: 0x150820 });
    const geos = [new T.OctahedronGeometry(1, 0), new T.IcosahedronGeometry(1, 0), new T.TetrahedronGeometry(1, 0)];
    for (const side of [-1, 1]) for (let gi = 0; gi < 3; gi++) {
      const N = 520, m = new T.InstancedMesh(geos[gi], crystalMat(), N);
      for (let i = 0; i < N; i++) {
        const z = 3200 - r() * 6400, depth = Math.pow(r(), .6);
        const x = side * (330 + depth * 700 + Math.sin(z * .002) * 80), y = -700 + r() * 1700;
        o.position.set(x, y, z); o.rotation.set(r() * 3, r() * 3, r() * 3); const sz = 30 + r() * 170; o.scale.set(sz * (.4 + r() * .6), sz * (1 + r() * 2.5), sz * (.4 + r() * .6)); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
        if (side < 0) cc.setHSL(.86 + r() * .1, .9, .3 + r() * .3); else cc.setHSL(.5 + r() * .12, .85, .28 + r() * .32);
        if (r() < .12) cc.setHSL(side < 0 ? .78 : .62, .9, .7); m.setColorAt(i, cc);
      }
      m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; U.add(m);
    }
    // Boden und Decke: lockere Scherben
    { const m = new T.InstancedMesh(geos[0], crystalMat(), 700); for (let i = 0; i < 700; i++) { const up = r() < .5; o.position.set((r() - .5) * 900, up ? 900 + r() * 500 : -650 - r() * 400, 3200 - r() * 6400); o.rotation.set(r() * 3, r() * 3, r() * 3); const sz = 20 + r() * 90; o.scale.set(sz, sz * (1 + r() * 2), sz); o.updateMatrix(); m.setMatrixAt(i, o.matrix); cc.setHSL(o.position.x < 0 ? .88 : .52, .8, .5 + r() * .2); m.setColorAt(i, cc); } m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; U.add(m); }
    // farbige Lichter entlang der Schlucht
    for (let k = 0; k < 6; k++) { const z = 2600 - k * 1000; const lp = new T.PointLight(0xff40c0, 1.5, 2200, 1.2); lp.position.set(-420, 200, z); U.add(lp); const lc = new T.PointLight(0x40e0ff, 1.5, 2200, 1.2); lc.position.set(420, 200, z); U.add(lc); }
    // Lichtsäulen (links pink, rechts blau)
    for (let k = 0; k < 14; k++) { const side = k % 2 ? 1 : -1, z = 3000 - k * 450; const beam = new T.Mesh(new T.PlaneGeometry(60 + r() * 80, 2400), new T.MeshBasicMaterial({ color: side < 0 ? 0xff50d0 : 0x60e8ff, transparent: true, opacity: .18, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); beam.position.set(side * (360 + r() * 120), 300, z); beam.rotation.y = r() * 1.5; U.add(beam); }
    // schwebende kleine Splitter (Glitzer)
    { const n = 1500, pos = []; for (let i = 0; i < n; i++) pos.push((r() - .5) * 1100, -400 + r() * 1400, 3200 - r() * 6400); const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); U.add(new T.Points(pg, new T.PointsMaterial({ color: 0xffd0ff, size: 6, map: SP.TX.dot, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false }))); }
    const sh = new T.Group(); U.add(sh);
    const lp = []; for (let i = 0; i < 60; i++) { let p = V3((r() - .5) * 8000, (r() - .5) * 2500, (r() - .5) * 8000 - 1000); for (let k = 0; k < 6; k++) { const q = p.clone().add(V3((r() - .5) * 600, (r() - .5) * 600, (r() - .5) * 600)); lp.push(p.x, p.y, p.z, q.x, q.y, q.z); p = q; } }
    const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); const lines = new T.LineSegments(lg, new T.LineBasicMaterial({ color: 0x40ffe0, transparent: true, opacity: .6, fog: false })); U.add(lines); Z.lines = lines;
    const plat = new T.Mesh(new T.CylinderGeometry(560, 420, 60, 8), std(0x1a1028, .7, .3, { emissive: 0x0a0418 })); plat.position.set(0, -160, -1450); U.add(plat);
    Z.g = buildZeuge(); U.add(Z.g);
    Z.tg = { pos: () => Z.g.userData.head.getWorldPosition(tv2), r: 110, alive: () => Z.ko <= 0 && SP.uni === 'rift', hit: (d) => zeugeHit(d * 1.5) };
    Z.tgB = { pos: () => tv2.set(0, 200, -1450), r: 170, alive: () => Z.ko <= 0 && SP.uni === 'rift', hit: (d) => zeugeHit(d) };
    SP.targets.push(Z.tg, Z.tgB);
    const home = SP.wormhole(V3(0, 200, 2600), '#ffffff', '#40ffe0', null, '⟲ HEIMWEG'); home.home = true;
    Z.atkT = 5; Z.atk = null; Z.portals = []; buildUniCrystals();
    if (Z.ko > 0) openPortals(); else SP.msg('👁 DER ZEUGE sieht dich. Schieß ihn mit deinen Lasern K.O.!', 5000);
  };
  function zeugeHit(d, remote) {
    if (Z.ko > 0 || !Z.g) return; if (!remote && SP.netZ) SP.netZ(d); Z.hp -= d; SP.emit(Z.g.userData.head.getWorldPosition(tv2), V3(0, 0, 0), '#d0a0ff', .4, 40);
    if (Z.hp <= 0) { Z.hp = 0; Z.ko = 240; endAttack(); L.banner('💫 DER ZEUGE IST K.O.!', 'Jetzt leuchten die Kristalle: jeder ist ein eigenes Universum (' + SP.UNI_N + ' Stück) – flieg in einen hinein!'); openPortals(); L.save.coins = (L.save.coins || 0) + 5000; L.persist(); }
  }
  function endAttack() { if (Z.beam) { SP.U.remove(Z.beam); Z.beam = null; } for (const s of Z.shards) SP.U.remove(s.m); Z.shards.length = 0; for (const w of Z.waves) SP.U.remove(w.m); Z.waves.length = 0; Z.atk = null; }
  // Jeder Kristall an den Schluchtwänden ist ein eigenes Universum (1 … SP.UNI_N). Nur solange DER ZEUGE K.O. ist, leuchten sie und lassen dich hinein.
  function buildUniCrystals() {
    const N = SP.UNI_N, geo = new T.OctahedronGeometry(1, 0), dim = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .25, metalness: .4, flatShading: true, emissive: 0x080410 }), lit = new T.MeshBasicMaterial({ color: 0xffffff, fog: false });
    const m = new T.InstancedMesh(geo, dim, N), o = new T.Object3D(), pos = [], col = [], rr = rng(4711);
    for (let n = 1; n <= N; n++) { const side = n % 2 ? -1 : 1, idx = Math.floor((n - 1) / 2), c = idx % 25, row = Math.floor(idx / 25);
      const p = V3(side * (290 + (row % 3) * 26 + rr() * 20), -430 + row * 66 + rr() * 16, 2700 - c * 225 + (row % 2) * 110); pos.push(p);
      o.position.copy(p); o.rotation.set(rr() * .4, rr() * 3, rr() * .4); o.scale.set(20, 38, 20); o.updateMatrix(); m.setMatrixAt(n - 1, o.matrix);
      const pr = SP.uniParams(n); const cc = new T.Color(pr.neb[0]); col.push(cc.clone()); m.setColorAt(n - 1, cc); }
    m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; SP.U.add(m);
    const glow = new T.Points(new T.BufferGeometry().setFromPoints(pos), new T.PointsMaterial({ size: 70, map: SP.TX.dot, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false, vertexColors: true }));
    glow.geometry.setAttribute('color', new T.Float32BufferAttribute(col.flatMap((c) => [c.r, c.g, c.b]), 3)); SP.U.add(glow);
    Z.crys = { m, pos, col, dim, lit, glow, near: -1, lab: null, warnT: 0 };
  }
  function openPortals() { if (!Z.crys) return; Z.crys.m.material = Z.crys.lit; Z.crys.glow.material.opacity = .85; }
  function closePortals() { if (!Z.crys) return; Z.crys.m.material = Z.crys.dim; Z.crys.glow.material.opacity = 0; if (Z.crys.lab) { SP.U.remove(Z.crys.lab); Z.crys.lab = null; Z.crys.near = -1; } }
  function crystalUpdate(dt) { const C = Z.crys; if (!C) return; C.warnT -= dt; let best = -1, bd = 420;
    for (let i = 0; i < C.pos.length; i++) { const d = ship.pos.distanceTo(C.pos[i]); if (d < bd) { bd = d; best = i; } }
    if (best !== C.near) { if (C.lab) { SP.U.remove(C.lab); C.lab = null; } C.near = best; if (best >= 0) { const n = best + 1, pr = SP.uniParams(n); C.lab = label((Z.ko > 0 ? '💎 ' : '🔒 ') + 'Nr. ' + n + ' · ' + pr.name, Z.ko > 0 ? '#ffffff' : '#9a8aa8'); C.lab.scale.set(150, 21, 1); C.lab.position.copy(C.pos[best]).add(V3(0, 60, 0)); SP.U.add(C.lab); } }
    if (best >= 0 && bd < 40) { const n = best + 1;
      if (Z.ko > 0 && SP.mode === 'fly') { const c = C.col[best]; SP.enterTunnel({ target: n, c1: '#' + c.getHexString(), c2: '#ffffff' }); return true; }
      tv.subVectors(ship.pos, C.pos[best]).normalize(); ship.pos.copy(C.pos[best]).addScaledVector(tv, 41); ship.spd = Math.min(ship.spd, 40);
      if (C.warnT <= 0) { C.warnT = 3; SP.msg('🔒 Die Kristalle sind versiegelt – schieß erst DEN ZEUGEN K.O.!', 2500); } }
    return false; }
  // Kollision: Du kannst nicht durch Thron, Körper oder Plattform fliegen
  function zeugeCollide() { if (!Z.g || SP.mode !== 'fly') return; const sc = Z.g.scale.x, gp = Z.g.position, m = 14; let hit = false;
    for (let pass = 0; pass < 4; pass++) for (const c of Z.g.userData.cols) { const x0 = gp.x + c[0] * sc - m, y0 = gp.y + c[1] * sc - m, z0 = gp.z + c[2] * sc - m, x1 = gp.x + c[3] * sc + m, y1 = gp.y + c[4] * sc + m, z1 = gp.z + c[5] * sc + m; const p = ship.pos;
      if (p.x > x0 && p.x < x1 && p.y > y0 && p.y < y1 && p.z > z0 && p.z < z1) { const opts = [[p.x - x0, 'x', x0], [x1 - p.x, 'x', x1], [p.y - y0, 'y', y0], [y1 - p.y, 'y', y1], [p.z - z0, 'z', z0], [z1 - p.z, 'z', z1]].sort((a, b) => a[0] - b[0]); p[opts[0][1]] = opts[0][2]; hit = true; } }
    { const p = ship.pos; for (const c of Z.g.userData.cols) if (p.x > gp.x + c[0] * sc - m && p.x < gp.x + c[3] * sc + m && p.y > gp.y + c[1] * sc - m && p.y < gp.y + c[4] * sc + m && p.z > gp.z + c[2] * sc - m && p.z < gp.z + c[5] * sc + m) { p.z = Math.max(p.z, gp.z + c[5] * sc + m + 1); p.y = Math.max(p.y, gp.y + 40); } } // steckt man in einer Ecke fest: nach vorne raus
    { const p = ship.pos, dx = p.x, dz = p.z + 1450, r = Math.hypot(dx, dz); if (r < 575 && p.y > -205 && p.y < -115) { p.y = p.y > -160 ? -115 : -205; hit = true; } }
    if (hit) { ship.spd = Math.min(ship.spd, 30); ship.vel.multiplyScalar(.2); Z.bumpT = (Z.bumpT || 0) - 1; if (Z.bumpT <= 0) { Z.bumpT = 60; SP.msg('💥 Da kommst du nicht durch!', 1200); } } }
  function riftUpdate(dt) {
    if (!Z.g) return; const ud = Z.g.userData, t = SP.t; zeugeCollide(); if (SP.mode === 'fly' && crystalUpdate(dt)) return;
    if (Z.lines) Z.lines.material.opacity = .35 + Math.sin(t * 3) * .25;
    const shipW = ship.pos;
    // Kopf und Augen folgen dir
    if (Z.ko <= 0) { ud.neck.rotation.x = L.lerp ? L.lerp(ud.neck.rotation.x, 0, dt * 2) : 0; ud.neck.lookAt(tv.copy(shipW)); ud.neck.rotation.x = clamp(ud.neck.rotation.x, -.5, .5); for (const l of ud.lids) l.scale.y = .05; ud.kos.visible = false; }
    else { ud.neck.rotation.set(.6, .3, .35); for (const l of ud.lids) l.scale.y = 1; ud.kos.visible = true; ud.kos.rotation.y += dt * 2; }
    if (Z.ko > 0) {
      Z.ko -= dt;
      if (Z.crys) Z.crys.glow.material.size = 60 + Math.sin(t * 4) * 18;
      if (Z.ko <= 0) { Z.hp = Z.max; closePortals(); SP.msg('👁 DER ZEUGE ist wieder wach! Die Kristalle sind wieder versiegelt.', 4000); Z.atkT = 4; }
      return;
    }
    if (SP.mode !== 'fly') return;
    // Angriffe
    Z.atkT -= dt;
    if (!Z.atk && Z.atkT <= 0) { const k = ['beam', 'shards', 'wave', 'beam'][Math.floor(Math.random() * 4)]; Z.atk = { k, t: 0 }; if (k === 'beam') SP.msg('👁 Seine Augen laden auf – AUSWEICHEN!', 1500); }
    const A = Z.atk; if (!A) return; A.t += dt;
    const eyeP = ud.eyes[0].getWorldPosition(new T.Vector3()).add(ud.eyes[1].getWorldPosition(new T.Vector3())).multiplyScalar(.5);
    if (A.k === 'beam') {
      for (const e of ud.eyes) e.userData.glow.material.opacity = Math.min(1, A.t);
      if (A.t < 1.3) A.aim = shipW.clone();
      else if (A.t < 3) {
        if (!Z.beam) { Z.beam = new T.Mesh(new T.CylinderGeometry(14, 14, 1, 12, 1, true), new T.MeshBasicMaterial({ color: 0xd0a0ff, transparent: true, opacity: .8, blending: T.AdditiveBlending, fog: false, depthWrite: false })); SP.U.add(Z.beam); L.tn && L.tn({ f: 200, fTo: 90, dur: 1.6, type: 'sawtooth', vol: .2 }); }
        const dir = A.aim.clone().sub(eyeP).normalize(); A.aim.addScaledVector(tv.subVectors(shipW, A.aim), dt * .5);
        Z.beam.position.copy(eyeP).addScaledVector(dir, 3000); Z.beam.scale.y = 6000; Z.beam.quaternion.setFromUnitVectors(V3(0, 1, 0), dir);
        tv.subVectors(shipW, eyeP); const along = tv.dot(dir); const dist = tv.addScaledVector(dir, -along).length(); if (along > 0 && dist < 24) SP.damage(55 * dt, 'Vom Blick des Zeugen verbrannt');
      } else { endAttack(); for (const e of ud.eyes) e.userData.glow.material.opacity = 0; Z.atkT = R(2.5, 4.5); }
    } else if (A.k === 'shards') {
      if (!A.done) { A.done = true; for (let i = 0; i < 7; i++) { const m = new T.Mesh(new T.OctahedronGeometry(9, 0), std(0xb080ff, .2, .3, { emissive: 0x4020a0, flatShading: true })); m.position.copy(eyeP).add(V3(R(-120, 120), R(-60, 120), R(-40, 80))); SP.U.add(m); const s = { m, hp: 40, life: 9 }; s.tg = { pos: () => s.m.position, r: 12, alive: () => s.life > 0, hit: (d) => { s.hp -= d; if (s.hp <= 0) { s.life = 0; SP.boom(s.m.position.clone(), 5, '#c0a0ff'); } } }; SP.targets.push(s.tg); Z.shards.push(s); } SP.msg('💎 Kristallsplitter jagen dich – abschießen!', 1800); }
      for (let i = Z.shards.length - 1; i >= 0; i--) { const s = Z.shards[i]; s.life -= dt; tv.subVectors(shipW, s.m.position); const d = tv.length(); s.m.position.addScaledVector(tv.normalize(), Math.min(d, 240 * dt)); s.m.rotation.x += dt * 3; if (d < 14) { SP.damage(20, 'Von einem Kristallsplitter durchbohrt'); s.life = 0; SP.boom(s.m.position.clone(), 4, '#c0a0ff'); } if (s.life <= 0) { SP.U.remove(s.m); SP.targets.splice(SP.targets.indexOf(s.tg), 1); Z.shards.splice(i, 1); } }
      if (!Z.shards.length) { Z.atk = null; Z.atkT = R(2.5, 4); }
    } else if (A.k === 'wave') {
      if (!A.done) { A.done = true; const m = new T.Mesh(new T.SphereGeometry(1, 32, 16), new T.MeshBasicMaterial({ color: 0x40ffe0, transparent: true, opacity: .25, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false, fog: false })); m.position.copy(eyeP); SP.U.add(m); Z.waves.push({ m, r: 10, hit: false }); SP.msg('🌊 Zeit-Welle! Flieg weg oder hindurch mit Turbo (Shift)!', 1800); L.tn && L.tn({ f: 60, fTo: 30, dur: 2, type: 'sine', vol: .3 }); }
      for (let i = Z.waves.length - 1; i >= 0; i--) { const w = Z.waves[i]; w.r += 650 * dt; w.m.scale.setScalar(w.r); w.m.material.opacity = .3 * (1 - w.r / 3500); const d = shipW.distanceTo(w.m.position); if (!w.hit && Math.abs(d - w.r) < 25) { w.hit = true; if (!(L.keys.ShiftLeft && ship.boost > 0)) SP.damage(32, 'Von der Zeit-Welle zerrissen'); } if (w.r > 3500) { SP.U.remove(w.m); Z.waves.splice(i, 1); } }
      if (!Z.waves.length) { Z.atk = null; Z.atkT = R(2, 4); }
    }
  }
  SP.compExtra = () => (SP.uni === 'rift' ? (Z.ko > 0 ? ' · 💫 K.O. noch ' + Math.ceil(Z.ko) + ' s' : ' · 👁 DER ZEUGE ' + Math.ceil(Z.hp / Z.max * 100) + ' %') : '') + (SP.hasCoin ? ' · 🪙 DUBLONE: zur Erde!' : '');

  // ================= Besonderheiten der Universen =================
  SP.buildFeatures = function (p) {
    const U = SP.U, r = rng(p.seed * 17 + 3), c1 = new T.Color(p.neb[0]), c2 = new T.Color(p.neb[1]);
    const add = (o, upd) => { U.add(o); if (upd) W.feats.push(upd); };
    // Leuchtsäule über dem Heimweg – in jedem Universum von weitem sichtbar
    if (W.back) { const bp = W.back.pos || W.back.g.position; const beam = new T.Mesh(new T.CylinderGeometry(26, 26, 9000, 16, 1, true), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .22, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); beam.position.copy(bp); U.add(beam); const bl = label('⟲ HEIMWEG – zurück ins normale Universum', '#ffffff'); bl.scale.set(360, 50, 1); bl.position.copy(bp).add(V3(0, 190, 0)); U.add(bl); }
    const rndV = (sx, sy, sz) => V3((r() - .5) * sx, (r() - .5) * sy, (r() - .5) * sz);
    for (const f of p.feats) {
      if (f === 'pilze') for (let i = 0; i < 26; i++) { const g = new T.Group(), h = 200 + r() * 600; const st = new T.Mesh(new T.CylinderGeometry(20, 34, h, 12), std(0xe8e0d0, .8)); st.position.y = h / 2; g.add(st); const cap = new T.Mesh(new T.SphereGeometry(140 + r() * 160, 24, 12, 0, 6.283, 0, Math.PI / 2), new T.MeshStandardMaterial({ color: c1, emissive: c1.clone().multiplyScalar(.5), roughness: .6 })); cap.scale.y = .55; cap.position.y = h; g.add(cap); { const gs = glowSprite(c1.getHex(), 900, .25); gs.position.y = h; g.add(gs); } g.position.copy(rndV(16000, 3000, 16000)); g.rotation.set(r() - .5, r() * 6, r() - .5); add(g); }
      if (f === 'tentakel') for (let i = 0; i < 10; i++) { const pts = []; for (let k = 0; k < 10; k++) pts.push(V3(Math.sin(k * .7) * 220, k * 260, Math.cos(k * .5) * 160)); const tg = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 60, 70, 10), std(c2.clone().multiplyScalar(.6), .5, .1, { emissive: c2.clone().multiplyScalar(.15) })); const g = new T.Group(); g.add(tg); g.position.copy(rndV(14000, 1500, 14000)).add(V3(0, -2500, 0)); const ph = r() * 6; add(g, (dt, t) => { g.rotation.z = Math.sin(t * .4 + ph) * .3; g.rotation.x = Math.cos(t * .3 + ph) * .25; }); }
      if (f === 'ruinen') for (let i = 0; i < 18; i++) { const g = new T.Group(), sm = std(0xc8c0a8, .9); const base = new T.Mesh(new T.BoxGeometry(500, 40, 400), sm); g.add(base); for (let k = 0; k < 6; k++) { if (r() < .25) continue; const c = new T.Mesh(new T.CylinderGeometry(22, 26, 260 * (.4 + r() * .6), 12), sm); c.position.set(-200 + (k % 3) * 200, 130, k < 3 ? -150 : 150); g.add(c); } const roof = new T.Mesh(new T.ConeGeometry(330, 120, 4), sm); roof.position.y = 330; roof.rotation.y = Math.PI / 4; if (r() < .6) g.add(roof); g.position.copy(rndV(18000, 4000, 18000)); g.rotation.set((r() - .5) * .6, r() * 6, (r() - .5) * .6); add(g); }
      if (f === 'augen') { const eyes = []; for (let i = 0; i < 14; i++) { const g = new T.Group(), R0 = 120 + r() * 260; g.add(new T.Mesh(new T.SphereGeometry(R0, 28, 20), std(0xf4f0ea, .3))); const ir = new T.Mesh(new T.SphereGeometry(R0 * .45, 20, 14), basic(c1)); ir.position.z = R0 * .7; ir.scale.z = .45; g.add(ir); const pu = new T.Mesh(new T.SphereGeometry(R0 * .2, 16, 10), basic(0x000000)); pu.position.z = R0 * .92; pu.scale.z = .3; g.add(pu); g.position.copy(rndV(16000, 3000, 16000)); U.add(g); eyes.push(g); } W.feats.push(() => { for (const e of eyes) e.lookAt(ship.pos); }); }
      if (f === 'baeume') for (let i = 0; i < 20; i++) { const g = new T.Group(), h = 300 + r() * 500; const tr = new T.Mesh(new T.CylinderGeometry(24, 40, h, 10), std(0x5a3a22, .9)); tr.position.y = h / 2; g.add(tr); for (let k = 0; k < 5; k++) { const l = new T.Mesh(new T.IcosahedronGeometry(120 + r() * 100, 1), new T.MeshStandardMaterial({ color: c2, emissive: c2.clone().multiplyScalar(.2), roughness: .8, flatShading: true })); l.position.set((r() - .5) * 200, h + (r() - .3) * 160, (r() - .5) * 200); g.add(l); } const rock = new T.Mesh(new T.ConeGeometry(200, 360, 7), std(0x4a4048, .9)); rock.rotation.x = Math.PI; rock.position.y = -180; g.add(rock); g.position.copy(rndV(18000, 3500, 18000)); add(g); }
      if (f === 'pyramiden') for (let i = 0; i < 9; i++) { const g = new T.Group(), sz = 400 + r() * 700; const pm = new T.Mesh(new T.ConeGeometry(sz, sz * 1.1, 4), std(0x202028, .3, .8, { emissive: c1.clone().multiplyScalar(.1) })); g.add(pm); const wf = new T.LineSegments(new T.EdgesGeometry(new T.ConeGeometry(sz * 1.01, sz * 1.11, 4)), new T.LineBasicMaterial({ color: c1, fog: false })); g.add(wf); g.position.copy(rndV(20000, 3000, 20000)); const sp = (r() - .5) * .2; add(g, (dt) => { g.rotation.y += sp * dt; }); }
      if (f === 'gitter') for (const y of [-1800, 2400]) { const gh = new T.GridHelper(40000, 80, c1, c2); gh.position.y = y; gh.material.transparent = true; gh.material.opacity = .45; gh.material.fog = false; add(gh); }
      if (f === 'eis') { const m = new T.InstancedMesh(new T.ConeGeometry(1, 1, 5), new T.MeshStandardMaterial({ color: 0xcfe8ff, roughness: .1, metalness: .2, transparent: true, opacity: .85, flatShading: true }), 160), o = new T.Object3D(); for (let i = 0; i < 160; i++) { o.position.copy(rndV(16000, 4000, 16000)); o.rotation.set(r() * 3, r() * 3, r() * 3); o.scale.set(40 + r() * 80, 200 + r() * 700, 40 + r() * 80); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } add(m); }
      if (f === 'schlangen') for (let i = 0; i < 3; i++) { const segs = [], mt = std(c1.clone().lerp(new T.Color(0x203020), .4), .5, .2, { emissive: c1.clone().multiplyScalar(.15) }); for (let k = 0; k < 30; k++) { const sg = new T.Mesh(new T.SphereGeometry(90 - k * 2, 14, 10), mt); U.add(sg); segs.push(sg); } const R1 = 3000 + r() * 5000, ph = r() * 6, hy = (r() - .5) * 2000; W.feats.push((dt, t) => { segs.forEach((sg, k) => { const a = t * .12 + ph - k * .035; sg.position.set(Math.cos(a) * R1, hy + Math.sin(a * 3) * 400, Math.sin(a) * R1); }); }); }
      if (f === 'nebelsaeulen') for (let i = 0; i < 12; i++) { const m = new T.Mesh(new T.CylinderGeometry(300 + r() * 400, 600, 9000, 20, 1, true), new T.MeshBasicMaterial({ color: i % 2 ? c1 : c2, transparent: true, opacity: .08, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); m.position.copy(rndV(24000, 0, 24000)); add(m); }
    }
    for (const f of p.feats) {
      if (f === 'quallen') for (let i = 0; i < 18; i++) { const g = new T.Group(), b = new T.Mesh(new T.SphereGeometry(40, 16, 10, 0, 6.283, 0, Math.PI / 2), new T.MeshBasicMaterial({ color: c1, transparent: true, opacity: .5, fog: false })); g.add(b); g.add(glowSprite(c1, 220, .4)); const lp = []; for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; lp.push(Math.cos(a) * 30, 0, Math.sin(a) * 30, Math.cos(a) * 25, -160 - r() * 80, Math.sin(a) * 25); } const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); g.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: c2, transparent: true, opacity: .7, fog: false }))); g.position.set((r() - .5) * 16000, (r() - .5) * 3000, (r() - .5) * 16000); const ph = r() * 6; add(g, (dt, t) => { g.position.y += Math.sin(t * .6 + ph) * 20 * dt; b.scale.set(1 + Math.sin(t * 2 + ph) * .12, 1 - Math.sin(t * 2 + ph) * .1, 1 + Math.sin(t * 2 + ph) * .12); }); }
      if (f === 'kristall') { const m = new T.InstancedMesh(new T.OctahedronGeometry(1, 0), std(c1, .1, .3, { emissive: c1.clone().multiplyScalar(.4), flatShading: true }), 50), o = new T.Object3D(); for (let i = 0; i < 50; i++) { o.position.set((r() - .5) * 20000, (r() - .5) * 4000, (r() - .5) * 20000); o.scale.set(60 + r() * 100, 300 + r() * 900, 60 + r() * 100); o.rotation.set(r() - .5, r() * 3, r() - .5); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } add(m); }
      if (f === 'ringe') { const gold = std(0xffd040, .2, .9, { emissive: 0x403000 }); const rings = []; let p0 = V3(0, 300, 600); for (let i = 0; i < 16; i++) { const m = new T.Mesh(new T.TorusGeometry(70, 6, 10, 40), gold); p0 = p0.clone().add(V3((r() - .5) * 600, (r() - .5) * 200, 700)); m.position.copy(p0); m.lookAt(p0.clone().add(V3(0, 0, 1))); U.add(m); rings.push({ m, got: false }); } W.feats.push(() => { for (const q of rings) if (!q.got && ship.pos.distanceTo(q.m.position) < 70) { q.got = true; q.m.material = basic(0x60ff80); L.save.coins = (L.save.coins || 0) + 50; SP.msg('💛 Ring! +50 🪙', 1000); L.tn && L.tn({ f: 880, fTo: 1320, dur: .15, type: 'triangle', vol: .08 }); } }); }
      if (f === 'wuerfel') { const m = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), std(0xffffff, .4, .2), 90), o = new T.Object3D(), data = []; for (let i = 0; i < 90; i++) { data.push({ p: V3((r() - .5) * 9000, (r() - .5) * 2500, (r() - .5) * 9000), s: 30 + r() * 140, w: V3(r(), r(), r()) }); m.setColorAt(i, new T.Color().setHSL((p.h + r() * 120) / 360, .7, .55)); } add(m, (dt, t) => { data.forEach((d, i) => { o.position.copy(d.p); o.position.y += Math.sin(t * .3 + i) * 60; o.rotation.set(t * d.w.x, t * d.w.y, t * d.w.z); o.scale.setScalar(d.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; }); }
      if (f === 'regenbogen') { const pts = []; for (let i = 0; i < 12; i++) pts.push(V3(Math.cos(i * .6) * 6000, Math.sin(i * .9) * 1500, -14000 + i * 2600)); const tg = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 300, 90, 12, false); const col = []; const pa = tg.attributes.position; for (let i = 0; i < pa.count; i++) { const c = new T.Color().setHSL((i / pa.count * 6) % 1, .9, .6); col.push(c.r, c.g, c.b); } tg.setAttribute('color', new T.Float32BufferAttribute(col, 3)); add(new T.Mesh(tg, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .55, side: T.DoubleSide, fog: false }))); }
      if (f === 'staub') { const n = 3000, pos = []; for (let i = 0; i < n; i++) { const cx = (r() - .5) * 20000, cz = (r() - .5) * 20000; pos.push(cx + (r() - .5) * 2000, (r() - .5) * 1500, cz + (r() - .5) * 2000); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); add(new T.Points(g, new T.PointsMaterial({ color: c2, size: 40, map: SP.TX.dot, transparent: true, opacity: .5, depthWrite: false, blending: T.AdditiveBlending, fog: false }))); }
      if (f === 'wale') for (let i = 0; i < 5; i++) { const g = new T.Group(), m = std(c1.clone().lerp(new T.Color(0x8090a0), .5), .7); const b = new T.Mesh(new T.SphereGeometry(60, 20, 14), m); b.scale.set(1, .8, 3.2); g.add(b); const tail = new T.Mesh(new T.BoxGeometry(160, 8, 50), m); tail.position.z = 210; g.add(tail); for (const s of [-1, 1]) { const fin = new T.Mesh(new T.BoxGeometry(90, 6, 40), m); fin.position.set(s * 70, -20, -20); fin.rotation.z = s * .4; g.add(fin); } g.add(glowSprite(c2, 700, .2)); const R0 = 2000 + r() * 6000, ph = r() * 6, h0 = (r() - .5) * 2000; add(g, (dt, t) => { const a = t * .05 + ph; g.position.set(Math.cos(a) * R0, h0 + Math.sin(t * .3 + ph) * 120, Math.sin(a) * R0); g.rotation.y = -a; tail.rotation.x = Math.sin(t * 1.4 + ph) * .3; }); }
      if (f === 'uhr') for (let i = 0; i < 6; i++) { const g = new T.Group(), m = std(0xc8a050, .3, .9); const ring = new T.Mesh(new T.TorusGeometry(300, 40, 8, 40), m); g.add(ring); for (let k = 0; k < 24; k++) { const tooth = new T.Mesh(new T.BoxGeometry(60, 80, 60), m); const a = k / 24 * 6.283; tooth.position.set(Math.cos(a) * 360, Math.sin(a) * 360, 0); tooth.rotation.z = a; g.add(tooth); } g.position.set((r() - .5) * 14000, (r() - .5) * 3000, (r() - .5) * 14000); g.rotation.y = r() * 3; const sp = (r() - .5) * .4; add(g, (dt) => { g.rotation.z += sp * dt; }); }
      if (f === 'meteore') W.feats.push((dt) => { if (Math.random() < dt * 3) { const p0 = ship.pos.clone().add(V3(R(-3000, 3000), R(800, 2000), R(-3000, 3000))); for (let k = 0; k < 40; k++) SP.emit(p0.clone().add(V3(0, -k * 12, k * 6)), V3(0, -900, 400), k % 2 ? '#ff8030' : '#ffd040', R(.6, 1.4), 20); } });
      if (f === 'faeden') { const lp = []; for (let i = 0; i < 160; i++) { const a = V3((r() - .5) * 12000, (r() - .5) * 3000, (r() - .5) * 12000); lp.push(a.x, a.y, a.z, a.x + (r() - .5) * 3000, a.y + (r() - .5) * 1000, a.z + (r() - .5) * 3000); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); const ls = new T.LineSegments(g, new T.LineBasicMaterial({ color: c2, transparent: true, opacity: .6, fog: false })); add(ls, (dt, t) => { ls.material.opacity = .35 + Math.sin(t * 2) * .25; }); }
      if (f === 'spiegel') { const g = new T.Group(); g.add(new T.Mesh(new T.SphereGeometry(1400, 48, 32), std(0xffffff, .05, 1))); for (let k = 0; k < 3; k++) { const rg = new T.Mesh(new T.TorusGeometry(2000 + k * 500, 25, 8, 80), basic(c1)); rg.rotation.x = k * .8; g.add(rg); } g.add(glowSprite(0xffffff, 9000, .4)); g.position.set(-9000, 2500, -12000); add(g, (dt) => { g.rotation.y += dt * .05; g.rotation.z += dt * .03; }); }
      if (f === 'blasen') { const bs = []; for (let i = 0; i < 70; i++) { const m = new T.Mesh(new T.SphereGeometry(30 + r() * 120, 20, 14), new T.MeshStandardMaterial({ color: new T.Color().setHSL(r(), .8, .7), transparent: true, opacity: .25, roughness: .05, metalness: .6, depthWrite: false })); m.position.set((r() - .5) * 10000, (r() - .5) * 3000, (r() - .5) * 10000); U.add(m); bs.push({ m, v: V3(r() - .5, r() - .5, r() - .5).multiplyScalar(40) }); } W.feats.push((dt) => { for (const b of bs) b.m.position.addScaledVector(b.v, dt); }); }
    }
  };

  // ================= Xel-Kreuzer entern =================
  let interior = null;
  function clearInterior() { if (interior) { scene.remove(interior.g); interior = null; } WK.boxes = null; }
  function buildInterior() {
    const g = new T.Group(); g.position.set(0, 0, 0); const base = V3(0, 80000, 0); g.position.copy(base);
    const wallM = std(0x2a3a30, .6, .6), stripM = basic(0x9aff50), floorM = std(0x1a201c, .8, .4), boxes = [];
    // Räume: [x1,z1,x2,z2]
    const rooms = [[-12, -12, 12, 12], [-3, -52, 3, -12], [-9, -68, 9, -52], [-23, -66, -9, -54], [9, -66, 23, -54], [-10, -92, 10, -68]];
    const inside = (x, z) => rooms.some((r) => x > r[0] && x < r[2] && z > r[1] && z < r[3]);
    const fl = new T.Mesh(new T.PlaneGeometry(60, 110), floorM); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, -40); g.add(fl);
    const ce = new T.Mesh(new T.PlaneGeometry(60, 110), std(0x101410, .9)); ce.rotation.x = Math.PI / 2; ce.position.set(0, 6, -40); g.add(ce);
    // Wände: Raster aus 2x2-Blöcken überall, wo kein Raum ist (nur am Rand sichtbar)
    for (let x = -30; x < 30; x += 2) for (let z = -100; z < 16; z += 2) {
      if (inside(x + 1, z + 1)) continue;
      const nb = inside(x + 3, z + 1) || inside(x - 1, z + 1) || inside(x + 1, z + 3) || inside(x + 1, z - 1); if (!nb) continue;
      const w = new T.Mesh(new T.BoxGeometry(2, 6, 2), wallM); w.position.set(x + 1, 3, z + 1); g.add(w); boxes.push([base.x + x, base.z + z, base.x + x + 2, base.z + z + 2]);
      if ((x + z) % 6 === 0) { const s = new T.Mesh(new T.BoxGeometry(2.05, .15, 2.05), stripM); s.position.set(x + 1, 4.6, z + 1); g.add(s); }
    }
    const lamps = [[0, 0], [0, -32], [0, -60], [0, -80]]; for (const [x, z] of lamps) { const l = new T.PointLight(0x9aff70, 1.2, 40, 1.5); l.position.set(x, 5, z); g.add(l); }
    g.add(new T.AmbientLight(0x304030, .8));
    const con = new T.Group(); const cb = new T.Mesh(new T.BoxGeometry(5, 1.4, 1.6), std(0x202820, .5, .6)); cb.position.y = .7; con.add(cb); const sc = new T.Mesh(new T.PlaneGeometry(4.4, 1.2), basic(0x60ff90)); sc.position.set(0, 1.6, .2); sc.rotation.x = -.5; con.add(sc); con.position.set(0, 0, -86); g.add(con);
    const hatch = new T.Mesh(new T.BoxGeometry(6, .1, 6), basic(0x40e0ff)); hatch.position.set(0, .05, 8); g.add(hatch);
    scene.add(g);
    return { g, base, boxes, console: V3(base.x, base.y, base.z - 84), hatch: V3(base.x, base.y, base.z + 8), aliens: 0 };
  }
  function startBoarding(x) {
    clearInterior(); interior = buildInterior(); interior.xel = x; SP.protUntil = performance.now() + 2500;
    WK.boxes = interior.boxes; WK.floorY = interior.base.y; WK.pos.set(interior.base.x, interior.base.y, interior.base.z + 4); WK.yaw = 0; WK.pitch = 0;
    SP.U.visible = false; setSkyVis(false); if (ship.mesh) ship.mesh.visible = false;
    clearMons(); const spots = [[0, -30], [0, -45], [-16, -60], [16, -60], [-5, -62], [5, -62], [-6, -84], [6, -84], [0, -76]];
    for (const [sx, sz] of spots) addMon('xel', V3(interior.base.x + sx, interior.base.y, interior.base.z + sz), 60, 0x3a8a3a);
    startInteriorWalk();
    SP.msg('🧑‍🚀 Du bist an Bord! Besiege alle Xel und übernimm die Brücke (E an der Konsole).', 6000);
  }
  function interiorUpdate(dt) {
    walkUpdate(dt); updateMons(dt); SP.updateBolts(dt);
    const left = WK.mons.filter((m) => !m.dead).length;
    let hint = null;
    if (WK.pos.distanceTo(interior.console) < 4) { hint = left ? '🔒 Noch ' + left + ' Xel an Bord – erst alle besiegen!' : 'E: 🛸 Schiff übernehmen!'; if (!left && L.hit('KeyE')) { captureShip(); return; } }
    else if (WK.pos.distanceTo(interior.hatch) < 4) { hint = 'E: Zurück in dein Schiff'; if (L.hit('KeyE')) { exitBoarding(false); return; } }
    SP.hint(hint);
    SP.H.tl.innerHTML = `<b>An Bord: Xel-Kreuzer</b><br>❤ ${Math.ceil(P.hp)} · 👽 noch ${left}<br>${L.save.coins || 0} 🪙`;
    SP.H.comp.textContent = '🧑‍🚀 Entern · Klick = Laserpistole · V = Ansicht';
  }
  function exitBoarding(captured) {
    const x = interior.xel; clearInterior(); clearMons(); SP.U.visible = true; setSkyVis(true); if (P.rig.root.parent === scene) scene.remove(P.rig.root);
    SP.mode = 'fly'; if (ship.mesh) ship.mesh.visible = true;
    if (x) { const d = SP.axes().fwd.clone(); SP.placeShip(x.pos.clone().add(V3(0, 80, 0)), d.lengthSq() ? d : V3(0, 0, -1)); }
    if (captured && x) { x.dead = true; x.hp = 0; }
  }
  function captureShip() {
    const n = save.ships.filter((s) => s.kind === 'xel').length + 1, col = new T.Color().setHSL(.25 + Math.random() * .2, .5, .35).getHex();
    save.ships.push({ kind: 'xel', name: 'Xel-Kreuzer Nr. ' + n, col }); save.shipSel = save.ships.length - 1; L.persist();
    const x = interior.xel;
    // eigenes Schiff gegen das erbeutete tauschen
    if (ship.mesh) scene.remove(ship.mesh); ship.mesh = SP.buildXel(col); scene.add(ship.mesh); ship.hull = SP.SHIPS.xel.hull; ship.shield = 60;
    if (x) { const k = SP.targets.indexOf(x.tg); if (k >= 0) SP.targets.splice(k, 1); x.dead = true; x.g.visible = false; }
    exitBoarding(false);
    L.banner('🛸 SCHIFF ÜBERNOMMEN!', 'Der Xel-Kreuzer gehört jetzt dir und ist gespeichert. Am Startplatz mit H wechseln.');
  }

  // ================= Hinweise & Aktionen beim Fliegen =================
  SP.flyHint = function () {
    // Insel landen
    for (const I of W.islands) {
      if (!I.built) continue; const dx = ship.pos.x - I.pos.x, dz = ship.pos.z - I.pos.z, dy = ship.pos.y - I.pos.y;
      if (Math.hypot(dx, dz) < I.R * .9 && dy > 0 && dy < 160) { if (Math.abs(ship.spd) > 110) return '🏝 Langsamer werden (S), um zu landen'; if (L.hit('KeyE')) { startWalk(I); return null; } return 'E: 🏝 Auf ' + I.style.n + ' landen'; }
    }
    for (const x of W.xels) {
      if (x.dead) continue; const hang = x.g.localToWorld(V3(0, -.6, 7.2));
      if (ship.pos.distanceTo(hang) < 160) { if (!save.spaceSuit) return '🧑‍🚀 Ohne Raumanzug kannst du nicht entern (Spind am Startplatz auf der Erde)'; if (Math.abs(ship.spd) > 120) return 'Langsamer werden (S), um anzudocken'; if (L.hit('KeyE')) { startBoarding(x); return null; } return 'E: 🧑‍🚀 Xel-Kreuzer entern'; }
    }
    return null;
  };
  SP.updateFly = function (dt) {
    updateIslands();
    for (const f of W.feats) f(dt, SP.t);
    if (SP.uni === 'rift') riftUpdate(dt);
    // Dublone dabei: Geisterpiraten jagen dich
    if (SP.hasCoin) { SP.pirT = (SP.pirT || 0) - dt; if (SP.pirT <= 0) { SP.pirT = R(9, 15); if (W.ufos.length < 7) for (let i = 0; i < 2; i++) SP.spawnUfo(null, 0x101010, { hp: 120, pirate: true }); SP.msg('🏴‍☠️ Geisterpiraten jagen die Dublone!', 2000); } }
  };
  SP.updateOther = function (dt) {
    if (SP.mode === 'walk') {
      const I = WK.isl; walkUpdate(dt); updateMons(dt); SP.updateBolts(dt); updateIslands(); for (const f of W.feats) f(dt, SP.t);
      let hint = null;
      if (WK.pos.distanceTo(ship.pos) < 9) { hint = 'E: 🛸 Einsteigen und losfliegen'; if (L.hit('KeyE')) { stopWalk(); SP.mode = 'fly'; ship.pos.y += 4; ship.spd = 0; SP.camPos = null; SP.msg('🛸 W = Gas!', 1500); return; } }
      if (I && I.chest && !SP.coinTaken) { const cp = I.chest.getWorldPosition(new T.Vector3()); I.chest.userData.coin.rotation.z += dt * 3; if (WK.pos.distanceTo(cp) < 3.5) { const guard = WK.mons.find((m) => m.boss && !m.dead); hint = guard ? '☠️ Der Geisterpirat bewacht die Truhe!' : 'E: 🪙 Verfluchte Piraten-Dublone nehmen'; if (!guard && L.hit('KeyE')) { SP.coinTaken = true; SP.hasCoin = true; I.chest.userData.coin.visible = false; L.banner('🪙 DIE VERFLUCHTE DUBLONE!', 'Bring sie lebend zur Erde und lande – dann hast du unendlich Geld!'); } } }
      SP.hint(hint);
      SP.H.tl.innerHTML = `<b>${I ? I.style.n + ' (Insel ' + (I.id + 1) + ')' : ''}</b><br>❤ ${Math.ceil(P.hp)} · 👾 ${WK.mons.filter((m) => !m.dead).length}<br>${L.save.coins || 0} 🪙`;
      SP.H.comp.textContent = '🏝 Klick = Laserpistole · Leertaste = springen · V = Ansicht' + (SP.hasCoin ? ' · 🪙 Dublone dabei!' : '');
    } else if (SP.mode === 'interior') interiorUpdate(dt);
    else if (SP.mode === 'tunnel') tunnelUpdate(dt);
    else if (SP.mode === 'jump') jumpUpdate(dt);
  };
  SP.updateAlways = function (dt) {
    if (SP.uni === 'rift' && SP.mode !== 'fly') { /* Zeuge wartet */ }
  };
  Object.assign(SP, { addMon, updateMons, clearMons, walkUpdate, stopWalk, setSkyVis, monsterMesh, clearInterior });
  SP.zeugeHit = zeugeHit; SP.startWalk = startWalk; SP.startBoarding = startBoarding;
  SP.onClearU = function () {
    built.length = 0; clearMons(); Z.g = null; Z.lines = null; Z.portals.length = 0; Z.shards.length = 0; Z.waves.length = 0; Z.beam = null; Z.atk = null;
    for (let i = SP.targets.length - 1; i >= 0; i--) SP.targets.splice(i, 1);
  };
  // UFO/Xel-Ziele werden beim Neuaufbau wieder angelegt (spawnXels in onBuildU)

  // Spieler-Treffer durch Alien-Laser auch beim Laufen: in die Laser-Schleife von Teil 1 einklinken
  const oub = SP.updateBolts;
  SP.updateBolts = function (dt) {
    if (['walk', 'interior', 'shipwalk', 'mega', 'eva'].includes(SP.mode)) {
      for (let i = W.bolts.length - 1; i >= 0; i--) { const b = W.bolts[i]; if (!b.mine && SP.walkHit(b)) { scene.remove(b.m); W.bolts.splice(i, 1); } }
    }
    oub(dt);
  };
})();
