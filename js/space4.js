'use strict';
// WELTALL (Teil 4): MUTTERSCHIFFE (10× so groß wie das Kreuzfahrtschiff) zum Entern – im Raumanzug per Weltraumspaziergang
// oder direkt angedockt. Drinnen: viele Räume, Aliens mit der eigenen Waffe dieses Schiffs (Waffenkammer: mitnehmen!),
// und auf der Brücke der KAPITÄN – wer ihn besiegt, übernimmt das Schiff (gespeichert, fliegbar).
// Dazu: im eigenen Raumschiff aufstehen und herumlaufen (auch mit Freunden), Raumanzug anziehen, Luftschleuse → Weltraum.
(function () {
  const L = window.L, T = THREE, P = L.player, SP = L.SPACE; if (!SP) return;
  const { V3, R, rng, std, basic, label, glowSprite } = SP;
  const W = SP.W, ship = SP.ship, scene = SP.scene, cam = SP.cam, WK = SP.WK, save = L.save;
  if (!Array.isArray(save.alienWeapons)) save.alienWeapons = [];
  const tv = new T.Vector3();

  // ================= Alien-Waffen (jede Schiff hat eine eigene) =================
  const WA = ['Plasma', 'Säure', 'Blitz', 'Grav', 'Splitter', 'Frost', 'Nebel', 'Sonnen', 'Schatten', 'Sternen', 'Glut', 'Echo'];
  const WB = ['werfer', 'kanone', 'peitsche', 'spritze', 'orb', 'strahler', 'schleuder', 'büchse'];
  function weaponFor(seed) {
    const r = rng(seed * 97 + 5), n = 1 + Math.floor(r() * r() * 6);
    const rate = .08 + r() * .5 + (n > 2 ? .2 : 0), dmg = Math.round((14 + r() * 40) * (n > 2 ? .55 : 1) * (rate > .4 ? 1.6 : 1));
    return { id: 'aw' + seed, name: WA[Math.floor(r() * WA.length)] + WB[Math.floor(r() * WB.length)], col: new T.Color().setHSL(r(), .9, .6).getHex(), dmg, rate: +rate.toFixed(2), spd: 90 + r() * 200, n, spread: n > 1 ? .03 + r() * .05 : r() * .01, size: .2 + r() * .4 };
  }
  const BASE_W = { id: 'laser', name: 'Laserpistole', col: 0xff60a0, dmg: 22, rate: .22, spd: 160, n: 1, spread: 0, size: .25 };
  const allWeapons = () => [BASE_W].concat(save.alienWeapons);
  function equip(i) { const ws = allWeapons(); save.wpSel = ((i % ws.length) + ws.length) % ws.length; SP.weapon = ws[save.wpSel]; wpEl.textContent = '🔫 ' + SP.weapon.name + (ws.length > 1 ? ' · Q = wechseln' : ''); }
  const wpEl = document.createElement('div'); wpEl.style.cssText = 'position:fixed;left:50%;bottom:64px;transform:translateX(-50%);z-index:31;background:rgba(0,10,30,.6);color:#cfefff;font:600 15px Oswald,Arial;padding:4px 12px;border-radius:9px;pointer-events:none'; wpEl.hidden = true; document.body.appendChild(wpEl);
  equip(save.wpSel || 0);

  // ================= Mutterschiff-Modell =================
  function buildMega(col, fly) {
    const g = new T.Group(), c = new T.Color(col || 0x2a3a2a), hull = std(c.getHex(), .5, .5), dark = std(c.clone().multiplyScalar(.45).getHex(), .6, .4), glow = basic(0x9aff50);
    const L0 = 1500;
    const body = new T.Mesh(new T.SphereGeometry(1, 40, 20), hull); body.scale.set(180, 110, L0 / 2); g.add(body);
    const spine = new T.Mesh(new T.BoxGeometry(60, 80, L0 * .8), dark); spine.position.y = 110; g.add(spine);
    for (const s of [-1, 1]) {
      const wing = new T.Mesh(new T.BoxGeometry(420, 20, 500), hull); wing.position.set(s * 330, -20, 150); wing.rotation.z = s * .12; g.add(wing);
      const pod = new T.Mesh(new T.CylinderGeometry(50, 60, 380, 16), dark); pod.rotation.x = Math.PI / 2; pod.position.set(s * 520, -10, 260); g.add(pod);
      const eg = new T.Mesh(new T.CircleGeometry(45, 20), glow); eg.position.set(s * 520, -10, 452); g.add(eg);
    }
    const prow = new T.Mesh(new T.ConeGeometry(110, 380, 16), hull); prow.rotation.x = -Math.PI / 2; prow.position.z = -L0 / 2 - 120; g.add(prow);
    // Fensterlichter
    const win = new T.InstancedMesh(new T.BoxGeometry(5, 3, 1), basic(0xd8ffb0), 500), o = new T.Object3D(), r = rng(col | 0 || 3);
    for (let i = 0; i < 500; i++) { const z = (r() - .5) * L0 * .9, a = (r() - .5) * 2.4 + (r() < .5 ? 0 : Math.PI); o.position.set(Math.sin(a) * 180 * Math.cos(z / L0 * 2.6) * .98, Math.cos(a) * 110 * .9, z); o.lookAt(0, 0, z); o.updateMatrix(); win.setMatrixAt(i, o.matrix); }
    g.add(win);
    // Hangar (Eingang) seitlich
    const hang = new T.Mesh(new T.PlaneGeometry(90, 50), basic(0x9aff50, { transparent: true, opacity: .55, side: T.DoubleSide })); hang.position.set(182, -10, 80); hang.rotation.y = Math.PI / 2; g.add(hang);
    const frame = new T.Mesh(new T.TorusGeometry(60, 4, 6, 4), glow); frame.position.copy(hang.position); frame.rotation.y = Math.PI / 2; frame.rotation.z = Math.PI / 4; frame.scale.set(1, .6, 1); g.add(frame);
    g.add(glowSprite(0x9aff50, 3000, .12));
    g.userData = { len: L0, hangar: V3(200, -10, 80), turrets: [V3(0, 160, -400), V3(0, 160, 300), V3(-190, 40, 0), V3(190, 40, -300), V3(0, -120, 100)] };
    if (fly) { g.scale.setScalar(.25); g.userData.len = L0 * .25; g.userData.engines = [V3(-130, -2.5, 113), V3(130, -2.5, 113)]; g.userData.guns = [V3(-130, -5, -60), V3(130, -5, -60), V3(0, 40, -150)]; }
    return g;
  }
  SP.buildMega = buildMega;
  SP.SHIPS.mega = { name: 'Erobertes Mutterschiff', hull: 1200, speed: 170, boost: 360, laser: { dmg: 70, rate: .16, col: 0x9aff50 } };

  // ================= Mutterschiffe im Universum =================
  const MEGA = [];
  function spawnMegas(n, seed) {
    const r = rng(seed);
    for (let i = 0; i < n; i++) {
      const id = (SP.uni === 0 ? 0 : (typeof SP.uni === 'number' ? SP.uni : 999)) * 10 + i;
      const capKey = String(SP.uni) + ':' + i; if ((save.megaTaken || []).includes(capKey)) continue;
      const col = new T.Color().setHSL(.2 + r() * .3, .4, .28).getHex();
      const g = buildMega(col); const p = V3((r() - .5) * 90000, (r() - .5) * 8000, (r() - .5) * 90000); if (p.length() < 15000) p.setLength(20000);
      g.position.copy(p); g.rotation.y = r() * 6.28; SP.U.add(g);
      const lb = label('👽 MUTTERSCHIFF · entern im Raumanzug · Kapitän besiegen = übernehmen', '#a0ff80'); lb.scale.set(900, 128, 1); lb.position.y = 320; g.add(lb);
      const M = { g, pos: p, id, capKey, col, hp: 6000, angry: false, cd: 2, wpn: weaponFor(id + 11), name: WA[id % WA.length] + '-Mutterschiff' };
      M.tg = { pos: () => M.pos, r: 380, alive: () => !M.dead, hit: (d) => { if (!M.angry) { M.angry = true; SP.msg('👽 Das Mutterschiff wehrt sich!', 2500); } M.hp -= d * .2; if (M.hp <= 0 && !M.dead) { M.dead = true; SP.boom(M.pos, 80, '#9aff50'); SP.U.remove(M.g); save.coins = (save.coins || 0) + 5000; L.persist(); SP.msg('💥 Mutterschiff zerstört! +5000 🪙', 4000); } } };
      SP.targets.push(M.tg); MEGA.push(M);
    }
  }
  const hangarW = (M) => M.g.localToWorld(M.g.userData.hangar.clone());
  function updateMegas(dt) {
    for (const M of MEGA) {
      if (M.dead) continue; M.g.rotation.y += dt * .004;
      if (!M.angry || SP.mode !== 'fly') continue; M.cd -= dt; const d = ship.pos.distanceTo(M.pos);
      if (d < 4000 && M.cd <= 0) { M.cd = R(.4, .9); const t = M.g.userData.turrets[Math.floor(Math.random() * 5)], o = M.g.localToWorld(t.clone()); SP.fireBolt(o, ship.pos.clone().sub(o), 900, M.wpn.col, 9, false, 2.2); }
    }
  }
  // ---- weitere Welten zum Landen (Heimat-Universum) ----
  const WORLDS = [];
  function addWorlds() {
    WORLDS.length = 0;
    const mk = (name, icon, kind, rad, pos, cols, fn, code) => { const p = SP.planet(kind, rad, pos, cols, name.length * 7); const lb = label(icon + ' ' + name.toUpperCase() + (code ? ' – 🔒 nur mit Code' : ' – landen mit E'), '#ffe0b0'); lb.scale.set(rad * 1.6, rad * .23, 1); lb.position.y = rad * 1.4; p.g.add(lb); WORLDS.push({ name, icon, pos, rad, fn, code }); };
    mk('Jupiter', '🪐', 'gas', 1400, V3(14000, 800, -9000), ['#c8a070', '#e8d0a8', '#a06a40'], () => L.jupLand && L.jupLand());
    mk('Titanmond', '🔴', 'lava', 320, V3(16900, 1500, -7400), ['#5a2a1a', '#c0603a', '#8a3a2a'], () => L.titanLand && L.titanLand());
    mk('Märchenwelt', '🏰', 'ozean', 520, V3(-12000, 1500, 9000), ['#ffb8e0', '#fff0a0', '#a0e0ff'], () => L.fairyEnter && L.fairyEnter(), 'BEYZA');
    mk('Die Dimension', '🌌', 'kristall', 600, V3(8000, -2000, 16000), ['#7a40ff', '#40ffe0', '#ff40c0'], () => { const I = (L.ISL || []).find((i) => i.id === 'dim'); if (I) { const c = L.islandCheckpoint(I); L.player.x = c.x; L.player.z = c.z; L.player.y = 2; L.player.air = true; } });
  }
  // Code-Abfrage (Märchenwelt nur mit Code, wie bei Heimdall)
  let codeBox = null;
  function askCode(w) {
    if (!codeBox) { codeBox = document.createElement('div'); codeBox.style.cssText = 'position:fixed;inset:0;z-index:70;display:flex;align-items:center;justify-content:center;background:rgba(0,0,10,.6)'; codeBox.innerHTML = '<div style="background:#140c24;border:2px solid #ff80d0;border-radius:16px;padding:16px 18px;color:#fff;font-family:Oswald,Arial;text-align:center;width:min(360px,92vw)"><div style="font-size:22px">🔒 Code eingeben</div><div id="cbT" style="opacity:.8;margin:6px 0 10px"></div><input id="cbI" maxlength="20" style="width:100%;padding:8px;border-radius:9px;border:0;font-size:18px;text-align:center;text-transform:uppercase"><div style="display:flex;gap:8px;margin-top:10px"><button id="cbOk" class="btn" style="flex:1">Landen</button><button id="cbX" class="btn" style="flex:1">Abbrechen</button></div></div>'; document.body.appendChild(codeBox); }
    codeBox.style.display = 'flex'; codeBox.querySelector('#cbT').textContent = w.icon + ' ' + w.name + ' lässt nur Eingeweihte landen.'; const inp = codeBox.querySelector('#cbI'); inp.value = ''; L.uiBlock = true; if (document.exitPointerLock) document.exitPointerLock(); setTimeout(() => inp.focus(), 50);
    const close = () => { codeBox.style.display = 'none'; L.uiBlock = false; };
    codeBox.querySelector('#cbX').onclick = close;
    const ok = () => { if (inp.value.trim().toUpperCase() !== w.code) { SP.msg('🔒 Falscher Code.', 2000); close(); return; } w.ok = true; close(); land(w); };
    codeBox.querySelector('#cbOk').onclick = ok; inp.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') ok(); if (e.key === 'Escape') close(); };
  }
  function land(w) { if (ship.mesh) scene.remove(ship.mesh); SP.placeShipOnPad(); SP.leaveSpace(); try { w.fn(); } catch (e) { console.error(e); } L.player.spawnProt = Math.max(L.player.spawnProt || 0, 8); L.msg(w.icon + ' Gelandet: ' + w.name + '! (Dein Raumschiff wartet am Startplatz auf der Erde.)', 6000); }
  function worldHint() {
    for (const w of WORLDS) if (ship.pos.distanceTo(w.pos) < w.rad + 450) { if (w.code && !w.ok) { if (L.hit('KeyE')) { askCode(w); return null; } return 'E: 🔒 ' + w.name + ' – Code eingeben'; } if (L.hit('KeyE')) { if (ship.mesh) scene.remove(ship.mesh); SP.placeShipOnPad(); SP.leaveSpace(); try { w.fn(); } catch (e) { console.error(e); } L.player.spawnProt = Math.max(L.player.spawnProt || 0, 8); L.msg(w.icon + ' Gelandet: ' + w.name + '! (Dein Raumschiff wartet am Startplatz auf der Erde.)', 6000); return null; } return 'E: ' + w.icon + ' Auf ' + w.name + ' landen'; }
    return null;
  }
  const oBU = SP.onBuildU; SP.onBuildU = function (n, p) { if (oBU) oBU(n, p); MEGA.length = 0; if (n === 0) addWorlds(); else WORLDS.length = 0; if (n === 0) spawnMegas(3, 31); else if (n !== 'rift') spawnMegas(1, (typeof n === 'number' ? n : 1) * 7 + 1); };

  // ================= Innenräume (eigenes Schiff + Mutterschiff) =================
  let room = null;
  function clearRoom() { if (room) { scene.remove(room.g); room = null; } WK.boxes = null; }
  // Räume als Rechtecke; Wände entstehen automatisch am Rand (instanziert)
  function buildRooms(base, rects, wallCol, stripCol, H) {
    const g = new T.Group(); g.position.copy(base); scene.add(g);
    const inside = (x, z) => rects.some((r) => x > r[0] && x < r[2] && z > r[1] && z < r[3]);
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const r of rects) { x0 = Math.min(x0, r[0]); z0 = Math.min(z0, r[1]); x1 = Math.max(x1, r[2]); z1 = Math.max(z1, r[3]); }
    const cells = []; for (let x = Math.floor(x0 / 2) * 2 - 2; x < x1 + 2; x += 2) for (let z = Math.floor(z0 / 2) * 2 - 2; z < z1 + 2; z += 2) { if (inside(x + 1, z + 1)) continue; if (inside(x + 3, z + 1) || inside(x - 1, z + 1) || inside(x + 1, z + 3) || inside(x + 1, z - 1)) cells.push([x, z]); }
    const wm = new T.InstancedMesh(new T.BoxGeometry(2, H, 2), std(wallCol, .6, .5), cells.length), o = new T.Object3D(), boxes = [];
    cells.forEach(([x, z], i) => { o.position.set(x + 1, H / 2, z + 1); o.updateMatrix(); wm.setMatrixAt(i, o.matrix); boxes.push([base.x + x, base.z + z, base.x + x + 2, base.z + z + 2]); }); g.add(wm);
    const sm = new T.InstancedMesh(new T.BoxGeometry(2.05, .15, 2.05), basic(stripCol), cells.length); cells.forEach(([x, z], i) => { o.position.set(x + 1, H * .75, z + 1); o.updateMatrix(); sm.setMatrixAt(i, o.matrix); }); g.add(sm);
    const fl = new T.Mesh(new T.PlaneGeometry(x1 - x0 + 4, z1 - z0 + 4), std(0x1a201c, .8, .4)); fl.rotation.x = -Math.PI / 2; fl.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); g.add(fl);
    const ce = fl.clone(); ce.rotation.x = Math.PI / 2; ce.position.y = H; ce.material = std(0x0e120f, .9); g.add(ce);
    g.add(new T.AmbientLight(0x405048, .9));
    return { g, base, boxes, inside };
  }
  // ---- eigenes Schiff (innen größer als außen 😉) ----
  const SHIPBASE = V3(0, 70000, 0);
  function enterShipWalk() {
    clearRoom(); SP.stopWalk && SP.stopWalk();
    const rects = [[-5, -14, 5, -6], [-8, -6, 8, 8], [-3, 8, 3, 14]];
    room = buildRooms(SHIPBASE, rects, 0xd8dde6, 0x40e0ff, 4); room.kind = 'ship';
    const g = room.g; const lt = new T.PointLight(0xdff0ff, 1.1, 40, 1.4); lt.position.set(0, 3.6, 0); g.add(lt);
    // Cockpit vorne mit Fenster
    const seat = new T.Mesh(new T.BoxGeometry(1.2, 1.2, 1.2), std(0x20242c, .6)); seat.position.set(0, .6, -11); g.add(seat);
    const wnd = new T.Mesh(new T.PlaneGeometry(9, 3), basic(0x06101c)); wnd.position.set(0, 2, -13.9); g.add(wnd);
    for (let i = 0; i < 60; i++) { const st = new T.Mesh(new T.PlaneGeometry(.05, .05), basic(0xffffff)); st.position.set(R(-4.4, 4.4), R(.6, 3.4), -13.85); g.add(st); }
    const dash = new T.Mesh(new T.BoxGeometry(6, 1, .8), std(0x1a1e26, .5, .5)); dash.position.set(0, .5, -13); g.add(dash);
    // Mannschaftssitze, Spinde, Luftschleuse
    for (const [x, z] of [[-5, -2], [5, -2], [-5, 3], [5, 3]]) { const c = new T.Mesh(new T.BoxGeometry(1.4, .8, 1.4), std(0x2a4a8a, .7)); c.position.set(x, .4, z); g.add(c); }
    for (let i = 0; i < 4; i++) { const lk = new T.Mesh(new T.BoxGeometry(1.2, 2.6, .6), std(0xe8e8ee, .4, .3)); lk.position.set(-7.6, 1.3, -4 + i * 1.6); g.add(lk); const w = new T.Mesh(new T.PlaneGeometry(.8, .5), basic(0x40c0ff)); w.position.set(-7.29, 2, -4 + i * 1.6); w.rotation.y = Math.PI / 2; g.add(w); }
    const door = new T.Mesh(new T.BoxGeometry(4, 3.4, .3), std(0x505868, .4, .6)); door.position.set(0, 1.7, 13.8); g.add(door); const dl = new T.Mesh(new T.PlaneGeometry(2.4, .3), basic(0xffb020)); dl.position.set(0, 3.2, 13.6); dl.rotation.y = Math.PI; g.add(dl);
    room.spots = { pilot: V3(0, 0, -10), locker: V3(-6.8, 0, -1.6), lock: V3(0, 0, 12.6) };
    WK.boxes = room.boxes; WK.floorY = SHIPBASE.y; WK.pos.set(SHIPBASE.x, SHIPBASE.y, SHIPBASE.z - 9); WK.yaw = Math.PI; WK.pitch = 0; WK.vy = 0;
    ship.spd = 0; ship.vel.set(0, 0, 0); SP.mode = 'shipwalk'; SP.U.visible = true; scene.add(P.rig.root);
    SP.msg('🚶 Du läufst im Schiff herum. Spind = Raumanzug · Luftschleuse hinten = raus ins All · Pilotensitz = fliegen', 5000);
  }
  // ---- Mutterschiff innen: viele Räume, Waffenkammer, Brücke mit Kapitän ----
  function enterMega(M) {
    clearRoom(); SP.stopWalk && SP.stopWalk(); SP.clearMons && SP.clearMons();
    const base = V3(M.id * 3000 + 20000, 90000, 0), r = rng(M.id * 13 + 7);
    const rects = [], CX = 4, CZ = 5, S = 22;
    for (let i = 0; i < CX; i++) for (let j = 0; j < CZ; j++) { rects.push([i * S, -j * S - 18, i * S + 18, -j * S]); if (i < CX - 1) rects.push([i * S + 17, -j * S - 11, i * S + 23, -j * S - 7]); if (j < CZ - 1) rects.push([i * S + 7, -j * S - 23, i * S + 11, -j * S - 17]); }
    room = buildRooms(base, rects, 0x2a3a30, M.wpn.col, 6); room.kind = 'mega'; room.M = M;
    for (let i = 0; i < CX; i += 2) for (let j = 0; j < CZ; j += 2) { const l = new T.PointLight(M.wpn.col, .9, 40, 1.5); l.position.set(i * S + 9, 5, -j * S - 9); room.g.add(l); }
    // Waffenkammer + Brücke
    const armory = V3(base.x + (CX - 1) * S + 9, base.y, base.z - 9), bridge = V3(base.x + 9, base.y, base.z - (CZ - 1) * S - 9);
    const rack = new T.Mesh(new T.BoxGeometry(4, 2.4, .8), std(0x202820, .5, .6)); rack.position.set(armory.x - base.x, 1.2, armory.z - base.z - 6); room.g.add(rack);
    const gunM = new T.Mesh(new T.BoxGeometry(2, .3, .3), basic(M.wpn.col)); gunM.position.set(armory.x - base.x, 1.9, armory.z - base.z - 5.5); room.g.add(gunM); room.gunM = gunM;
    const cons = new T.Mesh(new T.BoxGeometry(6, 1.4, 1.6), std(0x202820, .5, .6)); cons.position.set(bridge.x - base.x, .7, bridge.z - base.z - 6); room.g.add(cons);
    room.spots = { armory, bridge, exit: V3(base.x + 9, base.y, base.z - 9) };
    WK.boxes = room.boxes; WK.floorY = base.y; WK.pos.copy(room.spots.exit); WK.yaw = Math.PI; WK.pitch = 0; WK.vy = 0;
    // Aliens mit der Waffe dieses Schiffs
    const n = 14 + Math.floor(r() * 8);
    for (let k = 0; k < n; k++) { const i = Math.floor(r() * CX), j = Math.floor(r() * CZ); if (i === 0 && j === 0) continue; const m = SP.addMon('xel', V3(base.x + i * S + 3 + r() * 12, base.y, base.z - j * S - 3 - r() * 12), 70, 0x3a8a3a); m.wpn = M.wpn; }
    const cap = SP.addMon('xel', V3(bridge.x, base.y, bridge.z - 2), 900, 0x8a2a8a, { cap: true, boss: true }); cap.wpn = M.wpn; cap.g.scale.setScalar(1.7); cap.tg.r = 1.8;
    const crown = new T.Mesh(new T.ConeGeometry(.3, .5, 5), basic(0xffd040)); crown.position.y = 2.7; cap.g.add(crown);
    cap.onDie = () => captured(M);
    SP.protUntil = performance.now() + 2500; SP.mode = 'mega'; SP.U.visible = false; SP.setSkyVis(false); scene.add(P.rig.root); if (ship.mesh) ship.mesh.visible = false;
    SP.msg('👽 An Bord des ' + M.name + '! Waffenkammer: ' + M.wpn.name + ' · Brücke: der Kapitän 👑', 6000);
  }
  function captured(M) {
    if (M.taken) return; M.taken = true;
    save.ships.push({ kind: 'mega', name: M.name, col: M.col }); save.shipSel = save.ships.length - 1;
    save.megaTaken = save.megaTaken || []; save.megaTaken.push(M.capKey); L.persist();
    L.banner('👑 MUTTERSCHIFF ÜBERNOMMEN!', 'Das ' + M.name + ' gehört dir! Geh zur Brücken-Konsole (E), um es zu fliegen.');
  }
  function leaveMega(flyMega) {
    const M = room && room.M; clearRoom(); SP.clearMons(); if (P.rig.root.parent === scene) scene.remove(P.rig.root);
    SP.U.visible = true; SP.setSkyVis(true); SP.mode = 'fly'; SP.camPos = null;
    if (flyMega && M) {
      if (ship.mesh) scene.remove(ship.mesh); ship.mesh = buildMega(M.col, true); scene.add(ship.mesh); ship.hull = SP.SHIPS.mega.hull; ship.shield = 60;
      ship.pos.copy(M.pos); ship.q.setFromEuler(new T.Euler(0, M.g.rotation.y + Math.PI, 0)); SP.U.remove(M.g); M.dead = true; const k = SP.targets.indexOf(M.tg); if (k >= 0) SP.targets.splice(k, 1);
      SP.msg('🛸 Du steuerst jetzt das Mutterschiff! (Am Startplatz auf der Erde mit H wechseln)', 5000);
    } else if (M) { ship.pos.copy(hangarW(M)).add(V3(0, 0, 0)).addScaledVector(tv.subVectors(hangarW(M), M.pos).normalize(), 120); if (ship.mesh) ship.mesh.visible = true; }
  }

  // ================= Weltraumspaziergang (Raumanzug) =================
  let astro = null, O2 = 120;
  function astroMesh() {
    const g = new T.Group(), suit = std(0xf2f4f8, .6), vis = std(0x1a2a4a, .1, .6, { emissive: 0x0a1a30 });
    const b = new T.Mesh(new T.CylinderGeometry(.32, .36, .9, 10), suit); b.position.y = 1.05; g.add(b);
    const h = new T.Mesh(new T.SphereGeometry(.3, 14, 10), suit); h.position.y = 1.75; g.add(h);
    const v = new T.Mesh(new T.SphereGeometry(.22, 12, 8, 0, Math.PI), vis); v.position.set(0, 1.76, .14); g.add(v);
    for (const s of [-1, 1]) { const l = new T.Mesh(new T.CylinderGeometry(.12, .12, .65, 6), suit); l.position.set(s * .15, .33, 0); g.add(l); const a = new T.Mesh(new T.CylinderGeometry(.09, .09, .6, 6), suit); a.position.set(s * .42, 1.1, 0); g.add(a); }
    const pack = new T.Mesh(new T.BoxGeometry(.5, .6, .3), std(0xd0d4dc, .5, .4)); pack.position.set(0, 1.15, -.32); g.add(pack);
    for (const s of [-1, 1]) { const n = new T.Mesh(new T.ConeGeometry(.07, .2, 8), std(0x333333, .4, .6)); n.position.set(s * .15, .78, -.4); n.rotation.x = Math.PI; g.add(n); }
    return g;
  }
  function startEva() {
    clearRoom(); if (P.rig.root.parent === scene) scene.remove(P.rig.root);
    if (!astro) astro = astroMesh(); scene.add(astro); astro.visible = true; SP.mode = 'eva'; O2 = 120;
    SP.axes(); const a = SP.axes(); WK.pos.copy(ship.pos).addScaledVector(a.fwd, -12).addScaledVector(a.up, 2); WK.vel = V3(0, 0, 0); WK.yaw = Math.atan2(-a.fwd.x, -a.fwd.z) + Math.PI; WK.pitch = 0;
    if (ship.mesh) ship.mesh.visible = true; SP.U.visible = true; SP.setSkyVis(true);
    SP.msg('🧑‍🚀 Weltraumspaziergang! WASD fliegen · Leertaste hoch · C runter · Shift schneller · E an Luftschleuse/Hangar', 6000);
  }
  function evaUpdate(dt) {
    const k = L.keys, ms = L.S().sens || 1;
    WK.yaw -= L.mouse.dx * .0024 * ms; WK.pitch = Math.max(-1.3, Math.min(1.3, WK.pitch - L.mouse.dy * .0022 * ms));
    const dir = V3(-Math.sin(WK.yaw) * Math.cos(WK.pitch), Math.sin(WK.pitch), -Math.cos(WK.yaw) * Math.cos(WK.pitch)), rt = V3(Math.cos(WK.yaw), 0, -Math.sin(WK.yaw));
    const jx = SP.walkJoy ? SP.walkJoy.x : 0, jy = SP.walkJoy ? SP.walkJoy.y : 0;
    const acc = V3(0, 0, 0).addScaledVector(dir, (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0) - jy).addScaledVector(rt, (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0) + jx).add(V3(0, (k.Space ? 1 : 0) - (k.KeyC ? 1 : 0), 0));
    const sp = (k.ShiftLeft ? 26 : 9);
    WK.vel.lerp(acc.multiplyScalar(sp), Math.min(1, dt * 2)); WK.pos.addScaledVector(WK.vel, dt);
    if (acc.lengthSq() > .01 && Math.random() < .5) SP.emit(WK.pos.clone().add(V3(0, .8, 0)).addScaledVector(dir, -.4), acc.clone().multiplyScalar(-1), '#e0f0ff', .4, 1);
    astro.position.copy(WK.pos); astro.rotation.set(0, WK.yaw + Math.PI, 0);
    if (SP.view === 'first') { astro.visible = false; cam.position.copy(WK.pos).add(V3(0, 1.7, 0)); } else { astro.visible = true; cam.position.copy(WK.pos).add(V3(0, 2, 0)).addScaledVector(dir, -5); }
    cam.up.set(0, 1, 0); cam.lookAt(tv.copy(cam.position).add(dir)); cam.fov = 72; cam.updateProjectionMatrix();
    // Sauerstoff
    O2 -= dt; if (O2 <= 0) { SP.damagePlayer(dt * 8, 'Im All erstickt'); }
    // Schießen auch draußen
    WK.cd = (WK.cd || 0) - dt; if ((L.mouse.left || SP.touch.fire) && WK.cd <= 0) { const wp = SP.weapon || BASE_W; WK.cd = wp.rate; const o = WK.pos.clone().add(V3(0, 1.3, 0)); for (let i = 0; i < (wp.n || 1); i++) SP.fireBolt(o.clone(), dir.clone().add(V3(R(-1, 1), R(-1, 1), R(-1, 1)).multiplyScalar(wp.spread || 0)), wp.spd * 4, wp.col, wp.dmg, true, wp.size); }
    let hint = null;
    const lock = ship.pos.clone().addScaledVector(SP.axes().fwd, -10);
    if (WK.pos.distanceTo(lock) < 12) { hint = 'E: 🚪 Zurück durch die Luftschleuse'; if (L.hit('KeyE')) { astro.visible = false; scene.remove(astro); enterShipWalk(); WK.pos.copy(SHIPBASE).add(V3(0, 0, 11)); return; } }
    for (const M of MEGA) { if (M.dead) continue; if (WK.pos.distanceTo(hangarW(M)) < 70) { hint = 'E: 👽 Ins ' + M.name + ' eindringen'; if (L.hit('KeyE')) { astro.visible = false; scene.remove(astro); enterMega(M); return; } } }
    SP.hint(hint);
    SP.H.tl.innerHTML = `<b>🧑‍🚀 Weltraumspaziergang</b><br>❤ ${Math.ceil(P.hp)} · 🫧 Sauerstoff ${Math.max(0, Math.ceil(O2))} s<br>Schiff: ${Math.round(WK.pos.distanceTo(ship.pos))} m`;
    SP.H.comp.textContent = SP.uniName + ' · zurück zum Schiff: Luftschleuse hinten';
    SP.updateBolts(dt); SP.updateParticles(dt);
  }

  // ================= Einhängen =================
  const oFH = SP.flyHint;
  SP.flyHint = function () {
    for (const M of MEGA) {
      if (M.dead) continue; const d = ship.pos.distanceTo(hangarW(M));
      if (d < 260) { if (!save.spaceSuit) return '🧑‍🚀 Ohne Raumanzug kein Entern – steh auf (F) und zieh ihn am Spind an'; if (Math.abs(ship.spd) > 120) return 'Langsamer werden (S), um anzudocken'; if (L.hit('KeyE')) { enterMega(M); return null; } return 'E: 👽 Am Hangar andocken und entern · oder F: aufstehen → Luftschleuse'; }
    }
    const wh = worldHint(); if (wh || SP.mode !== 'fly') return wh;
    const h = oFH ? oFH() : null; if (h) return h;
    if (Math.abs(ship.spd) < 40) return 'F: 🚶 Aufstehen und im Schiff herumlaufen';
    return null;
  };
  const oUF = SP.updateFly;
  SP.updateFly = function (dt) { if (oUF) oUF(dt); updateMegas(dt); wpEl.hidden = true; if (L.hit('KeyF') && Math.abs(ship.spd) < 60) enterShipWalk(); };
  const oUO = SP.updateOther;
  SP.updateOther = function (dt) {
    if (SP.mode === 'shipwalk' || SP.mode === 'mega') {
      wpEl.hidden = false; if (L.hit('KeyQ')) equip((save.wpSel || 0) + 1);
      SP.walkUpdate(dt); SP.updateMons(dt); SP.updateBolts(dt); updateMegas(dt);
      let hint = null; const S2 = room && room.spots;
      if (room && room.kind === 'ship') {
        if (WK.pos.distanceTo(S2.pilot.clone().add(SHIPBASE)) < 2.6) { hint = 'E: 🧑‍✈️ Hinsetzen und fliegen'; if (L.hit('KeyE')) { clearRoom(); SP.stopWalk(); SP.mode = 'fly'; SP.camPos = null; return; } }
        else if (WK.pos.distanceTo(S2.locker.clone().add(SHIPBASE)) < 2.6) { hint = save.spaceSuit ? 'E: Raumanzug ausziehen' : 'E: 🧑‍🚀 Raumanzug anziehen'; if (L.hit('KeyE')) { save.spaceSuit = !save.spaceSuit; L.persist(); SP.msg(save.spaceSuit ? '🧑‍🚀 Raumanzug an – jetzt kannst du raus und entern!' : 'Raumanzug aus.', 2500); } }
        else if (WK.pos.distanceTo(S2.lock.clone().add(SHIPBASE)) < 2.8) { hint = save.spaceSuit ? 'E: 🚪 Luftschleuse öffnen → Weltraum' : '🔒 Erst den Raumanzug anziehen (Spind links)'; if (save.spaceSuit && L.hit('KeyE')) { SP.stopWalk(); startEva(); return; } }
        SP.H.tl.innerHTML = `<b>🚶 Im ${SP.curShip().name}</b><br>❤ ${Math.ceil(P.hp)} · ${save.spaceSuit ? '🧑‍🚀 Anzug an' : 'ohne Anzug'}`;
        SP.H.comp.textContent = SP.uniName + ' · Pilotensitz vorne · Spind links · Luftschleuse hinten';
      } else if (room && room.kind === 'mega') {
        const M = room.M, left = WK.mons.filter((m) => !m.dead).length, capAlive = WK.mons.some((m) => m.cap && !m.dead);
        if (WK.pos.distanceTo(S2.armory) < 4 && room.gunM.visible) { hint = 'E: 🔫 ' + M.wpn.name + ' mitnehmen'; if (L.hit('KeyE')) { if (!save.alienWeapons.some((w) => w.id === M.wpn.id)) save.alienWeapons.push(M.wpn); L.persist(); equip(allWeapons().findIndex((w) => w.id === M.wpn.id)); room.gunM.visible = false; SP.msg('🔫 Neue Alien-Waffe: ' + M.wpn.name + ' (' + M.wpn.dmg + ' Schaden' + (M.wpn.n > 1 ? ' × ' + M.wpn.n : '') + ')', 4000); } }
        else if (WK.pos.distanceTo(S2.bridge) < 6) { hint = capAlive ? '👑 Besiege den Kapitän!' : M.taken ? 'E: 🛸 Mutterschiff fliegen' : '…'; if (!capAlive && M.taken && L.hit('KeyE')) { leaveMega(true); return; } }
        else if (WK.pos.distanceTo(S2.exit) < 4) { hint = 'E: Zurück in dein Schiff'; if (L.hit('KeyE')) { leaveMega(false); return; } }
        SP.H.tl.innerHTML = `<b>👽 ${M.name}</b><br>❤ ${Math.ceil(P.hp)} · Aliens: ${left}${capAlive ? ' · 👑 Kapitän lebt' : ' · 👑 besiegt!'}<br>${save.coins || 0} 🪙`;
        SP.H.comp.textContent = 'Waffenkammer: ' + M.wpn.name + ' · Brücke: Kapitän · Q = Waffe wechseln';
      }
      SP.hint(hint); return;
    }
    if (SP.mode === 'eva') { wpEl.hidden = false; if (L.hit('KeyQ')) equip((save.wpSel || 0) + 1); evaUpdate(dt); return; }
    wpEl.hidden = !(SP.mode === 'walk' || SP.mode === 'interior'); if (!wpEl.hidden && L.hit('KeyQ')) equip((save.wpSel || 0) + 1);
    if (oUO) oUO(dt);
  };
  const oCU = SP.onClearU; SP.onClearU = function () { if (oCU) oCU(); MEGA.length = 0; };
  const oLv = SP.onLeave; SP.onLeave = function () { if (oLv) oLv(); clearRoom(); if (astro) scene.remove(astro); wpEl.hidden = true; };
  // Karte: Mutterschiffe
  const oME = SP.mapExtra; SP.mapExtra = function (g, P2, dot) { if (oME) oME(g, P2, dot); for (const M of MEGA) if (!M.dead) dot(M.pos, '#9aff50', 9, '👽 ' + M.name); for (const w of WORLDS) dot(w.pos, '#ffd080', 8, w.icon + ' ' + w.name); };
  // Netz: Astronauten draußen/innen sichtbar
  const oN = SP.net; if (oN) SP.net = function (dt) { if (SP.mode === 'eva' || SP.mode === 'shipwalk' || SP.mode === 'mega') { const m = SP.mode; SP.mode = 'walk'; try { oN(dt); } finally { SP.mode = m; } } else oN(dt); };
  SP.enterShipWalk = enterShipWalk; SP.clearRoomExt = () => { clearRoom(); if (P.rig.root.parent === scene) scene.remove(P.rig.root); if (astro) { astro.visible = false; scene.remove(astro); } }; SP.enterMega = (i) => enterMega(MEGA[i || 0]); SP.startEva = startEva; SP.MEGA = MEGA;
})();
