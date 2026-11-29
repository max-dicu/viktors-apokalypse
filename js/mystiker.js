'use strict';
// Code-Skin „🔮 Der Mystiker“: eigener Zauberer (eigener Entwurf) – violetter Schwebe-Umhang, Amulett, orange Runenkreise.
// 1 Runen-Schild · 2 Feuerpeitsche · 3 Portal · 4 Bann-Kreis · 5 Astral-Stoß · V = schweben (Umhang).
(function () {
  const L = window.L, T = THREE, P = L.player;
  const ID = 'mystiker', PK = '25jot3jw39e';
  const ok = (app) => !!(app && typeof app.hk === 'string' && L.keq(L.hash53(app.hk), PK));
  const oTok = L.heroToken, oChk = L.heroCheck;
  L.heroToken = (id) => { if (id !== ID) return oTok ? oTok(id) : null; const k = L.save && L.save.heroKeys && L.save.heroKeys[ID]; return k && L.keq(L.hash53(L.hash53(k)), PK) ? L.hash53(k) : null; };
  L.heroCheck = (code) => (L.keq(L.hash53(L.hash53(code)), PK) ? ID : oChk ? oChk(code) : null);
  L.SKINS.push(['h_' + ID, '🔮 Der Mystiker']);
  const isMy = () => !!(P.rig && P.rig.mystiker);
  const LOOK = { name: 'Mystiker', koerper: 'mann', skin: '#e3b48f', hair: 'zurueck', hairColor: '#2a2420', eyes: '#3a6a8a', brows: 'normal', mouth: 'ernst', nose: 'normal', beard: 'kinnbart',
    top: 'mantel', topColor: '#1d3550', pants: 'anzughose', pantsColor: '#1a1c24', shoeType: 'stiefel', shoes: '#2a1c14', build: 'normal', height: 'gross', schmuck: 'kein' };

  // ---------- Runen-Textur (selbst gezeichnet) ----------
  let runeT = null;
  function runeTex() {
    if (runeT) return runeT;
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.translate(128, 128);
    g.strokeStyle = '#ffb040'; g.shadowColor = '#ff7a10'; g.shadowBlur = 10; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 118, 0, 6.283); g.stroke();
    g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 100, 0, 6.283); g.stroke(); g.beginPath(); g.arc(0, 0, 56, 0, 6.283); g.stroke(); g.beginPath(); g.arc(0, 0, 20, 0, 6.283); g.stroke();
    for (let k = 0; k < 2; k++) { g.save(); g.rotate(k * Math.PI / 4); g.strokeRect(-70, -70, 140, 140); g.restore(); }
    g.beginPath(); for (let k = 0; k < 3; k++) { const a = k / 3 * 6.283 - Math.PI / 2; g.lineTo(Math.cos(a) * 56, Math.sin(a) * 56); } g.closePath(); g.stroke();
    g.beginPath(); for (let k = 0; k < 3; k++) { const a = k / 3 * 6.283 + Math.PI / 2; g.lineTo(Math.cos(a) * 56, Math.sin(a) * 56); } g.closePath(); g.stroke();
    // kleine Zeichen im Ring
    g.lineWidth = 2; for (let k = 0; k < 28; k++) { g.save(); g.rotate(k / 28 * 6.283); g.beginPath(); const v = k % 4; g.moveTo(0, -103); g.lineTo(0, -115); if (v === 0) { g.moveTo(-4, -112); g.lineTo(4, -106); } if (v === 1) { g.moveTo(-4, -109); g.lineTo(4, -109); } if (v === 2) { g.moveTo(0, -110); g.lineTo(5, -114); } g.stroke(); g.restore(); }
    runeT = new T.CanvasTexture(c); return runeT;
  }
  const runeMat = (op) => new T.MeshBasicMaterial({ map: runeTex(), color: 0xff9a40, transparent: true, opacity: op == null ? 1 : op, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
  const glowMat = (c, op) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op == null ? 1 : op, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });

  // ---------- Modell ----------
  const obh = L.buildHuman;
  L.buildHuman = function (app, force) {
    if (!app || app.special !== 'h_' + ID) return obh(app, force);
    if (!force && !ok(app)) return obh(Object.assign({}, app, { special: '' }), force);
    const r = obh(Object.assign({}, app, LOOK, { special: '' }), force);
    r.app = Object.assign({}, r.app, app); r.mystiker = true;
    const SM = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.8 }, o || {}));
    const box = (m, w, h, d, x, y, z, par) => { const o = new T.Mesh(L.GEO.box, m); o.scale.set(w, h, d); o.position.set(x, y, z); o.castShadow = true; par.add(o); return o; };
    const vio = SM(0x4a1a6a), vioD = SM(0x2e0e44), gold = SM(0xd8a838, { metalness: 0.8, roughness: 0.3, emissive: 0x3a2400, emissiveIntensity: 0.4 });
    // Schwebe-Umhang (violett, Goldrand, hoher Kragen)
    const cape = new T.Group(); cape.position.set(0, 0.62, -0.2); r.torso.add(cape);
    box(vio, 0.5, 0.6, 0.03, 0, -0.3, 0, cape); box(vioD, 0.48, 0.58, 0.01, 0, -0.3, 0.02, cape);
    const low = new T.Group(); low.position.y = -0.58; cape.add(low); low.rotation.x = 0.08;
    box(vio, 0.6, 0.5, 0.03, 0, -0.25, 0, low); box(vioD, 0.58, 0.48, 0.01, 0, -0.25, 0.02, low);
    for (let k = -2; k <= 2; k++) box(vioD, 0.03, 0.95, 0.035, k * 0.1, -0.05, -0.015, k ? low : low).position.y = -0.2;
    box(gold, 0.62, 0.035, 0.035, 0, -0.5, -0.01, low); for (const s of [-1, 1]) { box(gold, 0.03, 0.6, 0.035, s * 0.25, -0.3, -0.01, cape); box(gold, 0.03, 0.5, 0.035, s * 0.3, -0.25, -0.01, low); }
    for (const s of [-1, 1]) { const col = box(vio, 0.2, 0.3, 0.03, s * 0.22, 0.12, 0.06, cape); col.rotation.set(-0.2, s * 0.5, s * 0.25); }
    r.cape = cape;
    // Amulett (Gold, violetter Stein) + Gürtel mit Runen
    const am = new T.Group(); am.position.set(0, 0.43, 0.16); r.torso.add(am);
    const disc = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, 0.02, 20), gold); disc.rotation.x = Math.PI / 2; am.add(disc);
    const gem = new T.Mesh(new T.OctahedronGeometry(0.035), glowMat(0xb050ff)); gem.position.z = 0.02; am.add(gem);
    const ring = new T.Mesh(new T.TorusGeometry(0.075, 0.01, 6, 20), gold); am.add(ring);
    box(SM(0x6a3a1a), 0.44, 0.06, 0.32, 0, 0.0, 0, r.torso);
    r.mystGem = gem;
    // Runen an den Händen (nur beim Zaubern sichtbar)
    r.mystRunes = (r.arms || []).map((a) => { const m = new T.Mesh(new T.PlaneGeometry(0.42, 0.42), runeMat(0.95)); m.position.set(0, -0.62, 0.12); m.visible = false; a.elbow.add(m); return m; });
    return r;
  };

  // ---------- Effekte ----------
  const FX = [];
  const addFx = (o, life, upd) => { L.scene.add(o); FX.push({ o, t: 0, life, upd }); return o; };
  const fwd = () => ({ x: Math.sin(P.camYaw), z: Math.cos(P.camYaw) });
  const targets = () => (L._targets ? L._targets() : []).filter((e) => !e.dead && e.kind !== 'remote');
  const hit = (e, dmg) => { try { L.damageEnt(e, dmg, P.x, P.z, P); } catch (x) { /* egal */ } };
  const snd = (f, f2, dur, vol, type) => { try { L.nz({ dur, f, fTo: f2, type: type || 'bandpass', vol, rev: true }); } catch (e) { /* egal */ } };
  function runeDisk(x, y, z, r, flat, life, spin) {
    const m = new T.Mesh(new T.PlaneGeometry(r * 2, r * 2), runeMat(0)); m.position.set(x, y, z); if (flat) m.rotation.x = -Math.PI / 2;
    return addFx(m, life, (o, k, dt) => { o.material.opacity = Math.min(0.8, k * 8, (1 - k) * 5); if (flat) o.rotation.z += dt * (spin || 1.5); else o.rotateZ(dt * (spin || 2)); o.scale.setScalar(Math.min(1, k * 6)); });
  }
  function sparksAt(x, y, z, n, s) { for (let i = 0; i < n; i++) L.fx(Math.random() < 0.6 ? '#ffb040' : '#ff7a10', x, y, z, 1, s || 3, { basic: true, size: 0.09, life: 0.5 }); }

  // ---------- Fähigkeiten ----------
  const A = (name, icon, rate) => ({ name, slot: 'waffe', icon, dmg: 0, rate, noise: 50, range: 60, ammo: null, mag: 1, spread: 0, energy: true, myst: true });
  Object.assign(L.ITEMS, { myst_schild: A('Runen-Schild', '🛡️', 7), myst_peitsche: A('Feuerpeitsche', '🔥', 1.2), myst_portal: A('Portal', '🌀', 4), myst_bann: A('Bann-Kreis', '🔮', 9), myst_astral: A('Astral-Stoß', '👻', 6) });
  const ITEMS = ['myst_schild', 'myst_peitsche', 'myst_portal', 'myst_bann', 'myst_astral'];
  const S = { shield: 0, cast: 0, castK: '' , shieldM: null };
  function castPose(k, d) { S.cast = d; S.castD = d; S.castK = k; }
  const ACT = {
    myst_schild() {
      castPose('schild', 0.6); S.shield = 5; snd(300, 1400, 0.7, 0.3);
      const m = new T.Mesh(new T.PlaneGeometry(2.6, 2.6), runeMat(0)); S.shieldM = m;
      addFx(m, 5, (o, k, dt) => { const f = fwd(); o.position.set(P.x + f.x * 1.1, (P.y || 0) + 1.25, P.z + f.z * 1.1); o.lookAt(P.x + f.x * 5, (P.y || 0) + 1.25, P.z + f.z * 5); o.rotateZ(performance.now() / 600); o.material.opacity = Math.min(0.95, k * 10, (1 - k) * 8); });
      L.msg('🛡️ Runen-Schild – 5 Sekunden kein Schaden', 1500);
    },
    myst_peitsche() {
      castPose('peitsche', 0.45); snd(800, 3000, 0.35, 0.3);
      const f = fwd(), len = 18, pts = [];
      for (let i = 0; i <= 24; i++) { const u = i / 24, side = Math.sin(u * Math.PI) * 1.6; pts.push(new T.Vector3(P.x + f.x * len * u + f.z * side, (P.y || 0) + 1.3 + Math.sin(u * Math.PI) * 0.8, P.z + f.z * len * u - f.x * side)); }
      const tube = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 48, 0.07, 6, false), glowMat(0xff9a30, 1));
      addFx(tube, 0.45, (o, k) => { o.material.opacity = 1 - k; o.geometry.setDrawRange(0, Math.floor(Math.min(1, k * 4) * o.geometry.index.count)); });
      for (let i = 0; i < pts.length; i += 3) sparksAt(pts[i].x, pts[i].y, pts[i].z, 2, 2);
      for (const e of targets()) { const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz); if (d > len + (e.bigR || 0) || (d > 1.5 && (dx * f.x + dz * f.z) / d < 0.75)) continue; hit(e, 140); sparksAt(e.x, 1.4, e.z, 10, 4); if (L.MK && L.MK[e.kind]) { e.x += f.x * 3; e.z += f.z * 3; e.stunT = Math.max(e.stunT || 0, 0.8); } }
    },
    myst_portal() {
      castPose('portal', 0.9); snd(200, 900, 1.2, 0.35);
      const f = fwd(), x0 = P.x + f.x * 2.2, z0 = P.z + f.z * 2.2, y0 = (P.y || 0) + 1.2;
      const ring = (x, y, z, life) => { const g = new T.Group(); g.position.set(x, y, z); g.lookAt(x + f.x, y, z + f.z); const rm = new T.Mesh(new T.RingGeometry(0.95, 1.15, 48), glowMat(0xffa030, 1)); const inner = new T.Mesh(new T.CircleGeometry(0.95, 40), glowMat(0x2a1040, 0.6)); g.add(inner); g.add(rm); return addFx(g, life, (o, k) => { o.scale.setScalar(Math.min(1, k * 5) * (k > 0.85 ? (1 - k) / 0.15 : 1) + 0.001); o.rotation.z += 0.05; if (Math.random() < 0.8) { const a = Math.random() * 6.283; L.fx('#ffb040', x + Math.cos(a) * f.z * 1.1, y + Math.sin(a) * 1.1, z - Math.cos(a) * f.x * 1.1, 1, 1.5, { basic: true, size: 0.07, life: 0.4 }); } }); };
      ring(x0, y0, z0, 1.6);
      setTimeout(() => { if (!isMy() || !P.alive) return; const D = 70; const nx = P.x + f.x * D, nz = P.z + f.z * D; ring(nx + f.x * 1.5, y0, nz + f.z * 1.5, 1.2); P.x = nx; P.z = nz; P.vx = P.vz = 0; if (L.clampWorld) L.clampWorld(P, true); L.fovKick = Math.max(L.fovKick || 0, 10); snd(1200, 300, 0.5, 0.3); }, 650);
    },
    myst_bann() {
      castPose('bann', 1.0); snd(120, 600, 1.6, 0.4, 'lowpass');
      const cx = P.x, cz = P.z, R = 14;
      runeDisk(cx, (P.y || 0) + 0.08, cz, R, true, 3.2, 0.6);
      runeDisk(cx, (P.y || 0) + 0.12, cz, R * 0.55, true, 3.2, -1.2);
      const hitT = { n: 0 };
      addFx(new T.Group(), 3.2, (o, k) => { const n = Math.floor(k * 6); if (n > hitT.n) { hitT.n = n; for (const e of targets()) { if (Math.hypot(e.x - cx, e.z - cz) > R + (e.bigR || 0)) continue; hit(e, 45); e.stunT = Math.max(e.stunT || 0, 0.8); if (L.MK && L.MK[e.kind]) e.launchT = Math.max(e.launchT || 0, 0.5); sparksAt(e.x, 0.8 + Math.random() * 1.5, e.z, 4, 1.5); } } });
      L.shake = Math.max(L.shake || 0, 0.5);
    },
    myst_astral() {
      // Seele aus dem Körper stoßen: Gegner vor dir wird betäubt, sein Geist fliegt nach hinten weg
      const f = fwd(); let best = null, bd = 30;
      for (const e of targets()) { const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz); if (d < bd && (d < 2 || (dx * f.x + dz * f.z) / d > 0.6)) { bd = d; best = e; } }
      if (!best) { L.msg('👻 Kein Gegner vor dir.', 1000); P.fireCd = 0.3; return; }
      castPose('astral', 0.6); snd(500, 150, 1.0, 0.35);
      const e = best, src = e.rig && e.rig.root;
      hit(e, Math.max(120, (e.hp || 300) * 0.3)); e.stunT = Math.max(e.stunT || 0, 3);
      if (src) { const gh = src.clone(true); gh.traverse((o) => { if (o.isMesh) { o.material = glowMat(0x9ad8ff, 0.45); o.castShadow = false; } }); const sx = src.position.x, sz = src.position.z, sy = src.position.y;
        addFx(gh, 1.4, (o, k) => { o.position.set(sx + f.x * k * 9, sy + k * 1.5, sz + f.z * k * 9); o.traverse((m) => { if (m.isMesh) m.material.opacity = 0.45 * (1 - k); }); }); }
      const p = new T.Mesh(new T.RingGeometry(0.2, 0.32, 32), glowMat(0xffffff, 1)); p.position.set(e.x, 1.5, e.z); p.lookAt(P.x, 1.5, P.z);
      addFx(p, 0.4, (o, k) => { o.scale.setScalar(1 + k * 8); o.material.opacity = 1 - k; });
    },
  };
  const owf = L.weaponFire;
  L.weaponFire = function (w, d) {
    if (!d || !d.myst) return owf(w, d);
    P.fireCd = d.rate;
    if (!isMy()) return true;
    try { ACT[w.type](); } catch (e) { console.error(e); }
    L.makeNoise && L.makeNoise(P.x, P.z, d.noise, P);
    return true;
  };
  // Schild: kein Schaden, Angreifer werden zurückgestoßen
  const ohp = L.hurtPlayer;
  L.hurtPlayer = function (dmg, why) {
    if (isMy() && S.shield > 0) { const f = fwd(); sparksAt(P.x + f.x * 1.1, (P.y || 0) + 1.3, P.z + f.z * 1.1, 8, 3); for (const e of targets()) { const dd = Math.hypot(e.x - P.x, e.z - P.z); if (dd < 4 && L.MK && L.MK[e.kind]) { e.x += (e.x - P.x) / (dd || 1) * 4; e.z += (e.z - P.z) / (dd || 1) * 4; e.stunT = Math.max(e.stunT || 0, 0.6); } } return 0; }
    return ohp(dmg, why);
  };
  // Schweben mit dem Umhang (V)
  const ohf = L.heroFly; L.heroFly = () => isMy() || !!(ohf && ohf());
  const ohs = L.heroStart;
  L.heroStart = function () {
    if (ohs) ohs();
    S.shield = 0; S.cast = 0;
    if (!isMy()) return;
    ITEMS.forEach((k, i) => { P.hot[i] = { type: k, count: 1, mag: 1 }; }); P.sel = 0;
    L.msg('🔮 Der Mystiker: 1 Runen-Schild · 2 Feuerpeitsche · 3 Portal · 4 Bann-Kreis · 5 Astral-Stoß · V = schweben', 8000);
  };
  // jedes Bild
  const oub = L.updateBattle;
  L.updateBattle = function (dt) {
    if (oub) oub(dt);
    S.shield = Math.max(0, S.shield - dt); S.cast = Math.max(0, S.cast - dt);
    for (let i = FX.length - 1; i >= 0; i--) { const f = FX[i]; f.t += dt; const k = Math.min(1, f.t / f.life); try { f.upd(f.o, k, dt); } catch (e) { /* egal */ } if (k >= 1) { L.scene.remove(f.o); FX.splice(i, 1); } }
    if (isMy() && P.rig && P.rig.mystGem) { const g = P.rig.mystGem; g.rotation.y += dt * 2; g.scale.setScalar(1 + Math.sin(performance.now() / 250) * 0.15 + (S.cast > 0 ? 0.6 : 0)); }
  };
  // Zauber-Posen: Hände vor der Brust, Finger kreisen, Runen leuchten an den Händen
  const oapa = L.afterPlayerAnim;
  L.afterPlayerAnim = function (r, dt) {
    if (oapa) oapa(r, dt);
    if (!r || !r.mystiker || !r.arms || r.arms.length < 2) return;
    const casting = S.cast > 0 || S.shield > 0;
    if (r.mystRunes) r.mystRunes.forEach((m, i) => { m.visible = casting; if (casting) { m.rotation.z += dt * (i ? -4 : 4); m.material.opacity = 0.7 + Math.sin(performance.now() / 90) * 0.25; } });
    if (P.flying && !casting) { const [R, Lf] = r.arms; R.arm.rotation.set(0.2, 0, 0.35); Lf.arm.rotation.set(0.2, 0, -0.35); if (r.legs) r.legs.forEach((l, i) => { l.leg.rotation.x = 0.05 + Math.sin(performance.now() / 500 + i) * 0.06; l.knee.rotation.x = 0.15; }); }
    if (!casting) return;
    const [R, Lf] = r.arms, u = S.castD ? 1 - S.cast / S.castD : 1, t = performance.now() / 1000;
    switch (S.castK) {
      case 'peitsche': R.arm.rotation.set(u < 0.4 ? -2.6 * (u / 0.4) : -2.6 + (u - 0.4) * 3.5, 0, 0.2); R.elbow.rotation.x = -0.3; Lf.arm.rotation.set(-0.9, 0, -0.3); if (r.torso) r.torso.rotation.y = u < 0.4 ? 0.4 : -0.3; break;
      case 'portal': R.arm.rotation.set(-1.4, 0, -0.2 + Math.sin(t * 9) * 0.35); Lf.arm.rotation.set(-1.4, 0, 0.2 + Math.cos(t * 9) * 0.35); R.elbow.rotation.x = Lf.elbow.rotation.x = -0.4; break;
      case 'bann': { const g = Math.sin(Math.min(1, u) * Math.PI); R.arm.rotation.set(-2.9 * g, 0, 0.3); Lf.arm.rotation.set(-2.9 * g, 0, -0.3); if (r.torso) r.torso.rotation.x = -0.2 * g; break; }
      case 'astral': R.arm.rotation.set(-1.55, 0, 0); R.elbow.rotation.x = 0; Lf.arm.rotation.set(-0.5, 0, -0.4); if (r.torso) r.torso.rotation.y = -0.4 * (1 - u); break;
      default: R.arm.rotation.set(-1.35, 0, -0.35); Lf.arm.rotation.set(-1.35, 0, 0.35); R.elbow.rotation.x = Lf.elbow.rotation.x = -0.6 + Math.sin(t * 6) * 0.1;
    }
  };
})();
