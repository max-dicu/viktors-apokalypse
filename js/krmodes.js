'use strict';
// Krücken-Kämpfer: 6 Krücken-Düsen (Flug wie Iron Man, Düsen fahren unten aus den Krücken)
// 7 Krücken-Räder (Räder fahren unten aus den Krücken, bis 500 km/h, Driften mit Leertaste)
(function () {
  const L = window.L, T = THREE, P = L.player;
  const isM = () => !!(P.rig && P.rig.marlon);
  const VMAX = 500 / 3.6;
  const A = (name, icon) => ({ name, slot: 'waffe', icon, dmg: 0, rate: 0.5, noise: 40, range: 60, ammo: null, mag: 1, spread: 0, energy: true, kr: true, krMode: true });
  Object.assign(L.ITEMS, { kr_flug: A('Krücken-Düsen', '🚀'), kr_rad: A('Krücken-Räder', '🛞') });
  const M = L.krMode = { jet: false, jk: 0, wh: false, wk: 0, spd: 0, yaw: 0, lat: 0, steer: 0, drift: false, posed: false };

  // ---------- 7 Plätze ----------
  const ohs = L.heroStart;
  L.heroStart = function () {
    if (ohs) ohs();
    M.jet = M.wh = false; M.jk = M.wk = 0; M.spd = 0;
    if (!isM()) { if (P.hot.length > 5) P.hot.length = 5; return; }
    P.hot[5] = { type: 'kr_flug', count: 1, mag: 1 }; P.hot[6] = { type: 'kr_rad', count: 1, mag: 1 };
    L.msg('🩼 Krücken-Kämpfer: 1 Wurf · 2 Tornado · 3 Orthese · 4 Beben · 5 Stein-Strahl · 6 🚀 Düsen-Flug · 7 🛞 Räder (500 km/h)', 8000);
  };
  const ohf = L.heroFly; L.heroFly = () => (isM() && M.jet) || !!(ohf && ohf());
  const ohsp = L.heroSpeed; L.heroSpeed = () => (isM() && M.wh ? 0 : ohsp ? ohsp() : 1);
  const ohj = L.heroJump; L.heroJump = () => (isM() && M.wh ? 0 : ohj ? ohj() : 1);

  // ---------- Modelle an den Krücken ----------
  const metal = () => new T.MeshStandardMaterial({ color: 0x3a3d44, metalness: 0.9, roughness: 0.3 });
  const glow = (c, o) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false });
  function jetParts(c) {
    const g = new T.Group(); g.position.set(0, -1.1, -0.035); c.add(g);
    const noz = new T.Mesh(new T.CylinderGeometry(0.05, 0.085, 0.17, 14, 1, true), metal()); noz.material.side = T.DoubleSide; noz.position.y = -0.06; g.add(noz);
    const col = new T.Mesh(new T.TorusGeometry(0.075, 0.016, 6, 16), new T.MeshStandardMaterial({ color: 0xb8902a, metalness: 1, roughness: 0.25 })); col.rotation.x = Math.PI / 2; col.position.y = 0.02; g.add(col);
    const ring = new T.Mesh(new T.TorusGeometry(0.078, 0.012, 6, 18), glow(0x9fe0ff, 0.9)); ring.rotation.x = Math.PI / 2; ring.position.y = -0.145; g.add(ring);
    const fl = new T.Group(); fl.position.y = -0.15; g.add(fl);
    const outer = new T.Mesh(L.GEO.cone, glow(0xff7a20, 0.75)); outer.rotation.x = Math.PI; outer.scale.set(0.075, 0.6, 0.075); outer.position.y = -0.3; fl.add(outer);
    const core = new T.Mesh(L.GEO.cone, glow(0x9fd8ff, 0.95)); core.rotation.x = Math.PI; core.scale.set(0.04, 0.32, 0.04); core.position.y = -0.16; fl.add(core);
    const disk = new T.Mesh(new T.CircleGeometry(0.07, 16), glow(0xffffff, 0.9)); disk.rotation.x = Math.PI / 2; fl.add(disk);
    g.userData = { fl, outer, core, ring }; g.scale.setScalar(0.001); g.visible = false;
    return g;
  }
  function wheelParts(c) {
    const g = new T.Group(); g.position.set(0, -1.13, -0.035); c.add(g);
    const fork = new T.Mesh(L.GEO.box, metal()); fork.scale.set(0.1, 0.05, 0.05); fork.position.y = 0.04; g.add(fork);
    const spin = new T.Group(); g.add(spin);
    const tire = new T.Mesh(new T.TorusGeometry(0.1, 0.045, 10, 22), new T.MeshStandardMaterial({ color: 0x111111, roughness: 0.85 })); tire.rotation.y = Math.PI / 2; spin.add(tire);
    const rim = new T.Mesh(new T.TorusGeometry(0.085, 0.012, 6, 22), glow(0x40e0ff, 0.95)); rim.rotation.y = Math.PI / 2; spin.add(rim);
    const hub = new T.Mesh(L.GEO.cyl, new T.MeshStandardMaterial({ color: 0xc8ccd4, metalness: 1, roughness: 0.2 })); hub.scale.set(0.03, 0.11, 0.03); hub.rotation.z = Math.PI / 2; spin.add(hub);
    for (let k = 0; k < 3; k++) { const s = new T.Mesh(L.GEO.box, new T.MeshStandardMaterial({ color: 0xd0d4dc, metalness: 1, roughness: 0.25 })); s.scale.set(0.012, 0.17, 0.02); s.rotation.x = k * Math.PI / 3; spin.add(s); }
    g.userData = { spin, rim }; g.scale.setScalar(0.001); g.visible = false;
    return g;
  }
  function parts() {
    const r = P.rig; if (!r || !r.crutches) return [];
    return r.crutches.map((c) => { if (!c.userData.jet) { c.userData.jet = jetParts(c); c.userData.wheel = wheelParts(c); } return c.userData; });
  }
  const V = new T.Vector3();
  const tipPos = (o) => { o.getWorldPosition(V); return V; };

  // ---------- Geräusch (Motor / Düsen), leise und nur während der Fahrt ----------
  const S = { on: false };
  function sndStart() {
    const A = L.audio; if (!A || !A.ctx || S.on) return; const c = A.ctx; S.on = true;
    S.g = c.createGain(); S.g.gain.value = 0; S.g.connect(A.sfx);
    S.o = c.createOscillator(); S.o.type = 'sawtooth'; S.o.frequency.value = 60;
    S.lp = c.createBiquadFilter(); S.lp.type = 'lowpass'; S.lp.frequency.value = 500; S.o.connect(S.lp); S.lp.connect(S.g);
    S.n = c.createBufferSource(); S.n.buffer = A.noise; S.n.loop = true;
    S.bp = c.createBiquadFilter(); S.bp.type = 'bandpass'; S.bp.frequency.value = 900; S.bp.Q.value = 0.7;
    S.ng = c.createGain(); S.ng.gain.value = 0; S.n.connect(S.bp); S.bp.connect(S.ng); S.ng.connect(A.sfx);
    S.o.start(); S.n.start();
  }
  function sndStop() { if (!S.on) return; S.on = false; try { S.o.stop(); S.n.stop(); S.g.disconnect(); S.ng.disconnect(); } catch (e) { /* egal */ } }
  function sndSet(motor, mf, hiss, hf) {
    if (!S.on) return; const t = L.audio.ctx.currentTime;
    S.g.gain.setTargetAtTime(motor, t, 0.08); S.o.frequency.setTargetAtTime(mf, t, 0.08); S.lp.frequency.setTargetAtTime(300 + mf * 4, t, 0.1);
    S.ng.gain.setTargetAtTime(hiss, t, 0.08); S.bp.frequency.setTargetAtTime(hf, t, 0.1);
  }

  // ---------- Anzeige: km/h + Tempo-Streifen ----------
  const hud = document.createElement('div'); hud.id = 'krHud';
  hud.style.cssText = 'position:fixed;left:50%;bottom:92px;transform:translateX(-50%);z-index:7;pointer-events:none;font:900 26px Arial;color:#fff;text-shadow:0 0 8px #0af,0 2px 3px #000;display:none;text-align:center;letter-spacing:1px';
  const lines = document.createElement('div');
  lines.style.cssText = 'position:fixed;inset:-20%;z-index:5;pointer-events:none;opacity:0;background:repeating-conic-gradient(from 0deg at 50% 50%,rgba(255,255,255,.55) 0deg .35deg,transparent .35deg 4.5deg);-webkit-mask:radial-gradient(circle at 50% 50%,transparent 32%,#000 62%);mask:radial-gradient(circle at 50% 50%,transparent 32%,#000 62%)';
  document.body.appendChild(lines); document.body.appendChild(hud);

  // ---------- An / aus ----------
  function setJet(on) {
    if (on === M.jet) return;
    if (on) {
      if (M.wh) setWheels(false);
      M.jet = true; M.jt = 0; P.flying = 1; P.vy = 9; P.air = false; P.stance = 'stand';
      L.msg('🚀 KRÜCKEN-DÜSEN! Leertaste = hoch · C = runter · nach oben/unten schauen = steigen/sinken · 6 nochmal = landen', 4500);
      L.nz({ dur: 0.9, f: 300, fTo: 2400, type: 'bandpass', vol: 0.35, pos: { x: P.x, y: P.y, z: P.z } });
      shock(0x9fd8ff); L.shake = Math.max(L.shake || 0, 0.8); L.fovKick = Math.max(L.fovKick || 0, 8);
      for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283; L.fx('#b8aa90', P.x, 0.2, P.z, 1, 1, { vx: Math.sin(a) * 9, vz: Math.cos(a) * 9, up: 0.5, size: 0.5, life: 0.8, grow: 1.2 }); }
      sndStart();
    } else {
      if (P.flying === 1) { P.flying = 2; L.msg('🛬 Düsen: Landeanflug …', 1500); return; }
      M.jet = false; L.nz({ dur: 0.3, f: 2400, fTo: 400, type: 'bandpass', vol: 0.2 });
    }
  }
  function setWheels(on) {
    if (on === M.wh) return;
    if (on) {
      if (M.jet) { M.jet = false; P.flying = 0; }
      if (P.swim) { L.msg('🌊 Im Wasser gehen keine Räder.', 1500); return; }
      M.wh = true; M.yaw = P.yaw !== undefined ? P.yaw : P.camYaw; M.spd = 0; M.lat = 0; M.steer = 0;
      L.msg(L.isTouch ? '🛞 KRÜCKEN-RÄDER! ⏫ Gas · ⏬ Bremse/Rückwärts · ◀ ▶ lenken · DRIFT halten · bis 500 km/h' : '🛞 KRÜCKEN-RÄDER! W Gas · S Bremse/Rückwärts · A/D lenken · Leertaste = Driften · 7 nochmal = einfahren', 5000);
      L.nz({ dur: 0.12, f: 3200, type: 'bandpass', vol: 0.3, q: 4 }); L.nz({ dur: 0.12, f: 2600, type: 'bandpass', vol: 0.3, q: 4, delay: 0.14 });
      sndStart();
    } else {
      M.wh = false; L.nz({ dur: 0.12, f: 2200, type: 'bandpass', vol: 0.25, q: 4 });
      if (Math.abs(M.spd) > 3) { P.vx = Math.sin(M.yaw) * M.spd * 0.5; P.vz = Math.cos(M.yaw) * M.spd * 0.5; P.vy = 3; P.air = true; P.tumble = Math.abs(M.spd) > 25 ? 0.01 : 0; }
      M.spd = 0;
    }
  }
  L.krToggleWheels = () => setWheels(!M.wh);
  L.krWheelsOn = () => !!(M.wh && isM());
  function shock(col) {
    const m = new T.Mesh(new T.TorusGeometry(1, 0.1, 6, 40), glow(col, 0.9)); m.rotation.x = Math.PI / 2; m.position.set(P.x, (P.y || 0) + 0.2, P.z); L.scene.add(m);
    let t = 0; const iv = setInterval(() => { t += 0.03; m.scale.setScalar(0.5 + t * 14); m.material.opacity = 0.9 * (1 - t / 0.6); if (t >= 0.6) { clearInterval(iv); L.scene.remove(m); m.material.dispose(); } }, 30);
  }

  const owf = L.weaponFire;
  L.weaponFire = function (w, d) {
    if (!d || !d.krMode) return owf(w, d);
    P.fireCd = d.rate;
    if (!isM()) return true;
    if (w.type === 'kr_flug') { if (!M.jet) setJet(true); else if (P.flying === 1) setJet(false); }
    else setWheels(!M.wh);
    return true;
  };

  // ---------- jede Runde ----------
  const RES = { x: 0, z: 0, hit: false, nx: 0, nz: 0 };
  const oum = L.updateMarlon2;
  L.updateMarlon2 = function (dt) {
    if (oum) oum(dt);
    const on = isM() && P.alive && !P.vehicle;
    if (!on && (M.jet || M.wh)) { M.jet = false; if (M.wh) setWheels(false); }
    if (M.jet && P.flying === 0) { M.jet = false; L.nz({ dur: 0.3, f: 2400, fTo: 400, type: 'bandpass', vol: 0.2 }); }
    M.jk = L.clamp(M.jk + (M.jet ? dt * 2.5 : -dt * 3), 0, 1);
    M.wk = L.clamp(M.wk + (M.wh ? dt * 3 : -dt * 3), 0, 1);
    const pp = isM() ? parts() : [];
    // Düsen ausfahren (mit Überschwingen)
    const eb = (k) => (k <= 0 ? 0.001 : 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2));
    const hsp = Math.hypot(P.vx || 0, P.vz || 0), now = performance.now() / 1000;
    for (const u of pp) {
      const j = u.jet, w = u.wheel;
      j.visible = M.jk > 0; j.scale.setScalar(Math.max(0.001, eb(M.jk)));
      w.visible = M.wk > 0; w.scale.setScalar(Math.max(0.001, eb(M.wk)));
      if (M.jet) {
        const up = L.keys.Space ? 1 : 0, th = 0.7 + Math.min(1.3, hsp / 40) + up * 0.5;
        const f = j.userData; f.fl.scale.set(1 + Math.sin(now * 60) * 0.08, th * (0.85 + Math.random() * 0.3), 1 + Math.cos(now * 53) * 0.08);
        f.ring.material.opacity = 0.6 + Math.random() * 0.4;
        if (Math.random() < 0.7) { const p = tipPos(f.fl); L.fx(Math.random() < 0.5 ? '#ffb040' : '#ff6a20', p.x, p.y - 0.2, p.z, 1, 0.6, { basic: true, up: -4 - th * 3, size: 0.12, life: 0.35, g: 0 }); }
        if (hsp > 30 && Math.random() < 0.4) { const p = tipPos(f.fl); L.fx('#8a8a90', p.x, p.y, p.z, 1, 0.3, { up: 0, size: 0.35, life: 1.0, g: 0, grow: 1.5 }); }
      }
      if (w.visible) { w.userData.spin.rotation.x += (M.wh ? M.spd : 0) * dt / 0.145; w.userData.rim.material.opacity = 0.6 + Math.min(0.4, Math.abs(M.spd) / 60); }
    }
    if (M.jet) {
      M.jt += dt;
      // Landen auf dem Boden mit Düsen-Staub
      if (P.flying && (P.y || 0) < (L.mountainH(P.x, P.z) || 0) + 2.5 && Math.random() < 0.5) L.fx('#b8aa90', P.x + (Math.random() - 0.5) * 3, 0.2, P.z + (Math.random() - 0.5) * 3, 1, 2, { up: 0.6, size: 0.45, life: 0.7, grow: 1 });
      sndSet(0.02, 50 + hsp * 0.6, 0.09 + Math.min(0.12, hsp / 400) + (L.keys.Space ? 0.05 : 0), 700 + hsp * 12);
      L.fovKick = Math.max(L.fovKick || 0, Math.min(10, hsp / 12));
      lines.style.opacity = String(Math.min(0.5, Math.max(0, hsp - 40) / 200));
      hud.style.display = 'block'; hud.innerHTML = '🚀 ' + Math.round(hsp * 3.6) + ' km/h<div style="font-size:12px;opacity:.85">Höhe ' + Math.round(P.y || 0) + ' m</div>';
    }
    if (M.wh) drive(dt, pp);
    if (!M.jet && !M.wh) { if (S.on) sndStop(); if (hud.style.display !== 'none') hud.style.display = 'none'; lines.style.opacity = '0'; }
  };

  function drive(dt, pp) {
    const K = L.keys, blk = L.uiBlock;
    const thr = blk ? 0 : (K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0), str = blk ? 0 : (K.KeyA ? 1 : 0) - (K.KeyD ? 1 : 0), hb = !blk && !!K.Space;
    P.stam = Math.max(P.stam, 60);
    if (thr > 0) M.spd = M.spd < -0.5 ? M.spd + 40 * dt : Math.min(VMAX, M.spd + (9 + 34 * (1 - Math.max(0, M.spd) / VMAX)) * dt);
    else if (thr < 0) M.spd = M.spd > 0.5 ? M.spd - 50 * dt : Math.max(-14, M.spd - 9 * dt);
    else M.spd -= Math.sign(M.spd) * Math.min(Math.abs(M.spd), (1.5 + Math.abs(M.spd) * 0.05) * dt);
    if (hb) M.spd -= Math.sign(M.spd) * Math.min(Math.abs(M.spd), 4 * dt);
    if (P.swim) { M.spd *= 1 - Math.min(1, dt * 3); }
    // Lenken + Driften (Geschwindigkeit in Weltrichtung, dann auf neue Richtung umrechnen)
    const f0x = Math.sin(M.yaw), f0z = Math.cos(M.yaw), Vx = f0x * M.spd - f0z * M.lat, Vz = f0z * M.spd + f0x * M.lat;
    M.steer += (str - M.steer) * Math.min(1, dt * (str ? 5 : 8));
    const spd = Math.abs(M.spd), turn = 2.3 * L.clamp(spd / 5, 0, 1) * L.lerp(1, 0.32, L.clamp(spd / VMAX, 0, 1)) * (hb ? 1.7 : 1);
    M.yaw += M.steer * turn * Math.sign(M.spd || 1) * dt;
    const fx = Math.sin(M.yaw), fz = Math.cos(M.yaw), rx = -fz, rz = fx;
    M.spd = Vx * fx + Vz * fz; let lat = Vx * rx + Vz * rz;
    const grip = hb ? 1.3 : 9; lat *= Math.exp(-grip * dt);
    if (!hb && Math.abs(lat) > 0.5) M.spd += Math.sign(M.spd) * Math.abs(lat) * 0.4 * dt;
    M.lat = lat; M.drift = hb && spd > 8 && Math.abs(lat) > 2;
    // in kleinen Schritten fahren, Wände prüfen
    const mvx = (fx * M.spd + rx * lat) * dt, mvz = (fz * M.spd + rz * lat) * dt, n = Math.min(80, Math.max(1, Math.ceil(Math.hypot(mvx, mvz) / 0.4)));
    let crash = false;
    for (let i = 0; i < n; i++) {
      const nx = P.x + mvx / n, nz = P.z + mvz / n;
      L.collide(nx, nz, 0.4, P.y || 0, RES); P.x = RES.x; P.z = RES.z;
      if (RES.hit) crash = true;
      const mh = L.mountainH(P.x, P.z); if ((P.y || 0) < mh) P.y = mh;
    }
    if (crash && spd > 4) {
      const big = spd > 28;
      M.spd *= big ? 0.2 : 0.7; M.lat *= 0.3;
      if (big && !(M.crashT > 0)) { M.crashT = 0.6; L.shake = Math.max(L.shake || 0, Math.min(2, spd / 50)); L.snd.stomp && L.snd.stomp({ x: P.x, y: 1, z: P.z }); L.fx('#ffd060', P.x + fx, 1, P.z + fz, 18, 6, { basic: true, size: 0.12, life: 0.5 }); L.msg('💥 Krach!', 700); if (spd > 70 && L.hurtPlayer) L.hurtPlayer(Math.round((spd - 70) / 4), 'Krücken-Crash'); }
    }
    M.crashT = (M.crashT || 0) - dt;
    if (L.clampWorld) L.clampWorld(P, true);
    P.yaw = M.yaw; P.vx *= 0.5; P.vz *= 0.5;
    // Kamera schwenkt mit
    if (spd > 3) { let d = M.yaw - P.camYaw; d = Math.atan2(Math.sin(d), Math.cos(d)); P.camYaw += d * Math.min(1, dt * (L.isTouch ? 3.2 : 1.8)); }
    // Gegner umfahren
    if (spd > 12) for (const e of (L._targets ? L._targets() : [])) {
      if (e.dead || e.kind === 'remote' || (e._krRun || 0) > now()) continue;
      const d = Math.hypot(e.x - P.x, e.z - P.z) - (e.bigR || 0); if (d > 2.2) continue;
      e._krRun = now() + 0.6;
      L._marlonFiring = true; try { L.damageEnt(e, Math.min(900, spd * 6), P.x, P.z, P); } finally { L._marlonFiring = false; }
      if (L.MK && L.MK[e.kind]) { e.x += fx * 8; e.z += fz * 8; e.launchT = 0.8; e.stunT = 1.2; }
      L.blood && L.blood(e.x, 1, e.z, 14, true); L.shake = Math.max(L.shake || 0, 0.6); M.spd *= 0.85;
    }
    // Effekte
    const tips = pp.map((u) => tipPos(u.wheel).clone());
    for (const p of tips) {
      if (spd > 20 && Math.random() < Math.min(0.9, spd / 80)) L.fx(Math.random() < 0.5 ? '#ffd060' : '#ff9a30', p.x, p.y, p.z, 1, 1.2, { basic: true, vx: -fx * spd * 0.08, vz: -fz * spd * 0.08, up: 1.5, size: 0.07, life: 0.3 });
      if (M.drift && Math.random() < 0.6) L.fx('#d8d8d8', p.x, p.y + 0.1, p.z, 1, 0.8, { up: 0.6, size: 0.5, life: 1.1, g: 0, grow: 1.6 });
      if (spd > 60 && Math.random() < 0.25) L.fx('#40e0ff', p.x, p.y + 0.05, p.z, 1, 0.1, { basic: true, up: 0, size: 0.18, life: 0.5, g: 0 });
    }
    if (M.drift && L.decal && Math.random() < 0.5) for (const p of tips) L.decal(p.x, p.z, 0.18, '#141414');
    L.fovKick = Math.max(L.fovKick || 0, Math.min(16, spd / 8));
    lines.style.opacity = String(Math.min(0.75, Math.max(0, spd - 25) / 110));
    sndSet(0.05 + Math.min(0.07, spd / 900), 45 + spd * 2.2, M.drift ? 0.12 : 0.02 + Math.min(0.05, spd / 1500), M.drift ? 2600 : 600 + spd * 10);
    hud.style.display = 'block';
    hud.innerHTML = '🛞 ' + Math.round(spd * 3.6) + ' km/h' + (M.drift ? '<div style="font-size:15px;color:#ffd040;text-shadow:0 0 10px #f80">DRIFT!</div>' : '');
  }
  const now = () => performance.now() / 1000;

  // ---------- Posen ----------
  const oapa = L.afterPlayerAnim;
  L.afterPlayerAnim = function (r, dt) {
    if (oapa) oapa(r, dt);
    if (!r || !r.marlon || !r.arms) return;
    const [R, Lf] = r.arms; if (M.jet || M.wh) r.root.rotation.order = 'YXZ';
    if (M.jet && P.flying) {
      // Iron-Man-Haltung: Arme am Körper nach hinten unten, Beine gestreckt, bei Tempo nach vorne geneigt
      const hsp = Math.hypot(P.vx || 0, P.vz || 0), lean = Math.min(1, hsp / 50);
      R.arm.rotation.set(0.25 + lean * 0.35, 0, 0.22); Lf.arm.rotation.set(0.25 + lean * 0.35, 0, -0.22); R.elbow.rotation.x = Lf.elbow.rotation.x = 0;
      if (r.legs) r.legs.forEach((l, i) => { l.leg.rotation.x = 0.08 + Math.sin(now() * 3 + i) * 0.05; l.knee.rotation.x = 0.1; });
      if (r.torso) r.torso.rotation.x = 0;
      r.root.rotation.x = lean * 0.9; r.root.rotation.z = 0; M.posed = true;
    } else if (M.wh) {
      // auf den Krücken-Rädern: Arme fast senkrecht, Beine angezogen, in die Kurve legen
      const spd = Math.abs(M.spd), crouch = Math.min(1, spd / 60);
      R.arm.rotation.set(-0.12, 0, 0.12); Lf.arm.rotation.set(-0.12, 0, -0.12); R.elbow.rotation.x = Lf.elbow.rotation.x = -0.05;
      if (r.legs) r.legs.forEach((l, i) => { l.leg.rotation.x = -0.55 - crouch * 0.2 + i * 0.1; l.knee.rotation.x = 1.35; });
      if (r.torso) r.torso.rotation.x = 0.2 + crouch * 0.25;
      r.root.rotation.x = 0; r.root.rotation.z = -M.steer * 0.3 * Math.min(1, spd / 15); M.posed = true;
    } else if (M.posed) { M.posed = false; r.root.rotation.x = 0; r.root.rotation.z = 0; }
  };
})();
