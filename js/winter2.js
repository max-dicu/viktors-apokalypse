'use strict';
// Winter-Feinschliff (nur Winter, Hauptkarte): Glatteis-Stellen (rutschig für Spieler und Fahrzeuge),
// Schneewälle am Straßenrand, Fußspuren im Schnee, Weihnachtsmützen auf manchen Monstern.
// Außerdem: 10.12.2026 – „Alles Gute zum Geburtstag, Viktor!“ (Band oben, nur an diesem Tag).
(function () {
  const L = window.L, T = THREE, P = L.player;
  const WINTER = L.SEASON && L.SEASON.id === 'winter';
  const R = (a, b) => a + Math.random() * (b - a);
  const onHome = (x) => !L.curIsland && !L.noSea(x) && !(L.inMoon && L.inMoon(x));

  // ---------- Glatteis ----------
  const ICE = [], CELL = 40, grid = new Map();
  const key = (cx, cz) => cx * 100003 + cz;
  L.iceAt = function (x, z) {
    if (!ICE.length || !onHome(x)) return false;
    const a = grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))); if (!a) return false;
    for (const p of a) { const dx = (x - p.x) / p.rx, dz = (z - p.z) / p.rz; if (dx * dx + dz * dz < 1) return true; }
    return false;
  };
  function iceGeo() {
    const N = 22, pos = [0, 0, 0], idx = [];
    const ph = Math.random() * 6;
    for (let i = 0; i <= N; i++) { const a = i / N * 6.283, r = 1 + Math.sin(a * 3 + ph) * .12 + Math.sin(a * 5 + ph * 2) * .08; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); if (i) idx.push(0, i + 1, i); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function buildIce() {
    const mat = new T.MeshPhongMaterial({ color: 0xcfe6ff, specular: 0xffffff, shininess: 140, transparent: true, opacity: 0.72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const geos = [iceGeo(), iceGeo(), iceGeo()];
    const meshes = geos.map((g) => { const m = new T.InstancedMesh(g, mat, 120); m.count = 0; m.frustumCulled = false; m.renderOrder = 1; L.scene.add(m); return m; });
    const o = new T.Object3D();
    const place = (x, z, rx, rz, rot) => {
      const m = meshes[ICE.length % 3]; if (m.count >= 120) return;
      o.position.set(x, 0.035, z); o.rotation.set(0, rot, 0); o.scale.set(rx, 1, rz); o.updateMatrix(); m.setMatrixAt(m.count++, o.matrix);
      // Kollision als Ellipse (achsparallel genähert)
      const p = { x, z, rx: Math.max(rx, rz) * .85, rz: Math.max(rx, rz) * .85 }; ICE.push(p);
      for (let cx = Math.floor((x - p.rx) / CELL); cx <= Math.floor((x + p.rx) / CELL); cx++) for (let cz = Math.floor((z - p.rz) / CELL); cz <= Math.floor((z + p.rz) / CELL); cz++) { const k = key(cx, cz); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p); }
    };
    // auf Straßen (Fahrzeuge rutschen!) und auf freien Wiesen/Plätzen
    for (let n = 0, tries = 0; n < 110 && tries < 2000; tries++) {
      const r = L.roads[Math.floor(Math.random() * L.roads.length)]; if (!r) break;
      const x = R(r.rx1 + 1.5, r.rx2 - 1.5), z = R(r.rz1 + 1.5, r.rz2 - 1.5);
      if (L.inTower && L.inTower(x, z, 10)) continue;
      const along = r.dir === 'x', len = R(3, 9), wid = R(1.6, Math.min(4, r.w * .4));
      place(x, z, along ? len : wid, along ? wid : len, R(-.15, .15)); n++;
    }
    for (let n = 0, tries = 0; n < 220 && tries < 4000; tries++) {
      const x = R(-1350, 1350), z = R(-1350, 1350);
      if (L.queryBoxes(x, z, 4).length || L.mountainH(x, z) > 0 || L.waterDepth(x, z) > -0.3 || (L.inTower && L.inTower(x, z, 10))) continue;
      const s = R(1.5, 5); place(x, z, s * R(.8, 1.3), s * R(.8, 1.3), R(0, 6.28)); n++;
    }
    for (const m of meshes) m.instanceMatrix.needsUpdate = true;
  }

  // ---------- Schneewälle am Straßenrand ----------
  function buildBanks() {
    const MAX = 3200, m = new T.InstancedMesh(new T.SphereGeometry(1, 10, 6, 0, 6.283, 0, Math.PI / 2), new T.MeshLambertMaterial({ color: 0xf2f6fc }), MAX);
    const o = new T.Object3D(); let n = 0;
    for (const r of L.roads) {
      const along = r.dir === 'x', a0 = along ? r.rx1 : r.rz1, a1 = along ? r.rx2 : r.rz2;
      for (const side of [-1, 1]) {
        const c = along ? (side < 0 ? r.rz1 - .6 : r.rz2 + .6) : (side < 0 ? r.rx1 - .6 : r.rx2 + .6);
        for (let a = a0 + 3; a < a1 - 3 && n < MAX; a += R(3.2, 5.5)) {
          const x = along ? a : c + R(-.2, .2), z = along ? c + R(-.2, .2) : a;
          const l = R(1.1, 1.9), ex = along ? l : 0, ez = along ? 0 : l;
          if (L.onRoad(x, z) || L.onRoad(x + ex + .8 * (along ? 0 : side), z + ez + .8 * (along ? side : 0)) || L.onRoad(x - ex, z - ez) || L.queryBoxes(x, z, 1.2).length || L.waterDepth(x, z) > -0.2) continue;
          o.position.set(x, -0.05, z); o.rotation.set(0, R(0, 6.28), 0); o.scale.set(along ? l : R(.6, .9), R(.3, .55), along ? R(.6, .9) : l); o.updateMatrix(); m.setMatrixAt(n++, o.matrix);
        }
      }
    }
    m.count = n; m.instanceMatrix.needsUpdate = true; m.receiveShadow = true; L.scene.add(m);
  }

  // ---------- Fußspuren ----------
  let steps = null, stepI = 0, lastX = 0, lastZ = 0, foot = 1;
  function buildSteps() {
    const g = new T.PlaneGeometry(0.16, 0.32); g.rotateX(-Math.PI / 2);
    steps = new T.InstancedMesh(g, new T.MeshBasicMaterial({ color: 0x9fb4cf, transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 160);
    steps.count = 0; steps.frustumCulled = false; L.scene.add(steps);
  }
  const so = new T.Object3D();
  function updateSteps() {
    if (!steps || !P || !P.alive || P.vehicle || P.air || P.swim || !onHome(P.x) || (P.y || 0) > 0.3) { if (P) { lastX = P.x; lastZ = P.z; } return; }
    const d = Math.hypot(P.x - lastX, P.z - lastZ); if (d < 0.7) return;
    if (d > 5) { lastX = P.x; lastZ = P.z; return; }
    lastX = P.x; lastZ = P.z; foot = -foot;
    if (L.onRoad(P.x, P.z) || L.iceAt(P.x, P.z)) return;
    const yaw = Math.atan2(P.vx || 0, P.vz || 0);
    so.position.set(P.x + Math.cos(yaw) * 0.13 * foot, 0.03, P.z - Math.sin(yaw) * 0.13 * foot); so.rotation.set(0, yaw, 0); so.scale.set(1, 1, 1); so.updateMatrix();
    steps.setMatrixAt(stepI, so.matrix); stepI = (stepI + 1) % 160; steps.count = Math.max(steps.count, stepI === 0 ? 160 : stepI); steps.instanceMatrix.needsUpdate = true;
  }

  // ---------- Weihnachtsmützen auf Monstern ----------
  function santaHat(size) {
    const g = new T.Group(), red = L.mat('#c8102e'), wht = L.mat('#f6f6f2');
    const cone = new T.Mesh(new T.ConeGeometry(0.5, 1.15, 14, 4, true), red); cone.position.set(0, 0.6, 0);
    // Spitze kippt zur Seite
    const pa = cone.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { const y = pa.getY(i) + 0.575; const k = y * y * 0.35; pa.setX(i, pa.getX(i) + k); pa.setY(i, pa.getY(i) - k * 0.4); } cone.geometry.computeVertexNormals();
    const rim = new T.Mesh(new T.TorusGeometry(0.5, 0.14, 8, 20), wht); rim.rotation.x = Math.PI / 2; rim.position.y = 0.05;
    const pom = new T.Mesh(new T.SphereGeometry(0.15, 10, 8), wht); pom.position.set(0.46, 1.02, 0);
    g.add(cone); g.add(rim); g.add(pom); g.scale.setScalar(size); g.userData.hat = true;
    return g;
  }
  const bb = new T.Box3(), v1 = new T.Vector3(), v2 = new T.Vector3(), wq = new T.Quaternion();
  function putHat(root) {
    root.updateMatrixWorld(true);
    let best = null, top = -1e9;
    root.traverse((o) => { if (!o.isMesh || !o.visible || o.isInstancedMesh) return; bb.setFromObject(o); const ww = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z); if (ww > 0.2 && bb.max.y > top && isFinite(bb.max.y)) { top = bb.max.y; best = { o, box: bb.clone() }; } });
    if (!best || top > 14) return;
    const w = Math.max(best.box.max.x - best.box.min.x, best.box.max.z - best.box.min.z);
    const hat = santaHat(L.clamp(w * 0.62, 0.12, 1.4));
    const par = best.o.parent || root;
    v1.set((best.box.min.x + best.box.max.x) / 2, best.box.max.y - w * 0.12, (best.box.min.z + best.box.max.z) / 2);
    par.worldToLocal(v1); hat.position.copy(v1);
    par.getWorldScale(v2); hat.scale.set(hat.scale.x / (v2.x || 1), hat.scale.y / (v2.y || 1), hat.scale.z / (v2.z || 1));
    par.getWorldQuaternion(wq); hat.quaternion.copy(wq.invert());
    par.add(hat);
  }
  function wrapHats() {
    const MK = L.MK; if (!MK) return;
    for (const k of Object.keys(MK)) {
      const D = MK[k]; if (!D || !D.build || D.fly || D._hat || k === 'flieger') continue;
      const ob = D.build; D._hat = true;
      D.build = function (v) {
        const rig = ob.apply(this, arguments);
        try { if (rig && rig.root && (L._hatAll || Math.random() < 0.4) && !L.curIsland) putHat(rig.root); } catch (e) { /* Modell ohne Kopf */ }
        return rig;
      };
    }
  }

  // ---------- Viktors Geburtstag 10.12.2026 ----------
  function berlinDay() {
    if (L._festNow) return L._festNow;
    try { const o = {}; for (const p of new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date())) o[p.type] = +p.value; return { y: o.year, m: o.month, d: o.day }; } catch (e) { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() }; }
  }
  L.viktorBirthday = () => { const t = berlinDay(); return t.y === 2026 && t.m === 12 && t.d === 10; };
  let ribbon = null;
  function birthdayRibbon() {
    const on = L.viktorBirthday() && L.state === 'game';
    if (on && !ribbon) {
      ribbon = document.createElement('div'); ribbon.id = 'vikBday'; ribbon.setAttribute('data-notr', '');
      ribbon.innerHTML = '<span>🎂</span> ALLES GUTE ZUM GEBURTSTAG, VIKTOR! <span>🎉</span>';
      ribbon.style.cssText = 'position:fixed;left:50%;top:44px;transform:translateX(-50%);z-index:40;pointer-events:none;padding:6px 18px;border-radius:999px;font:800 clamp(12px,2.4vw,20px) Oswald,Arial,sans-serif;letter-spacing:.06em;color:#fff;background:linear-gradient(90deg,#ff3a7a,#ffb020,#3ad08a,#3aa0ff,#c060ff,#ff3a7a);background-size:300% 100%;animation:vbg 6s linear infinite;box-shadow:0 4px 18px rgba(0,0,0,.4);white-space:nowrap;text-shadow:0 2px 2px rgba(0,0,0,.35)';
      const st = document.createElement('style'); st.textContent = '@keyframes vbg{to{background-position:300% 0}}'; document.head.appendChild(st);
      document.body.appendChild(ribbon);
    }
    if (ribbon) ribbon.style.display = on ? '' : 'none';
  }

  // ---------- Ablauf ----------
  let built = false, tick = 0;
  const ou = L.updateEnv;
  L.updateEnv = function (dt, cam, focus, paused) {
    ou(dt, cam, focus, paused);
    if (WINTER && !built && L.ground && L.roads && L.roads.length && L.instLeafy) { built = true; try { buildIce(); buildBanks(); buildSteps(); } catch (e) { console.error(e); } }
    tick -= dt; if (tick <= 0) { tick = 1; birthdayRibbon(); }
    if (paused || L.state !== 'game') return;
    if (WINTER) {
      updateSteps();
      if (P && !P.vehicle && L.iceAt(P.x, P.z) && !P._iceTold) { P._iceTold = true; L.msg('🧊 Glatteis! Hier rutschst du.'); setTimeout(() => { P._iceTold = false; }, 30000); }
    }
  };
  if (WINTER) setTimeout(wrapHats, 0);
})();
