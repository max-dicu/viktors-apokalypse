'use strict';
// WELTALL (Teil 3): Mehrspieler bis 4 – du siehst die Schiffe (und Astronauten) deiner Freunde im selben Universum,
// ihre Laser, sie stehen auf der Weltall-Karte, und gegen DEN ZEUGEN kämpft ihr gemeinsam (Schaden wird geteilt).
(function () {
  const L = window.L, T = THREE, SP = L.SPACE; if (!SP) return;
  const { V3 } = SP; const W = SP.W, ship = SP.ship;
  const RS = SP.RS = new Map(); // pid -> { u, mode, ship mesh, astro, name, last, cw (Crew von), iw (im Schiff) }
  const online = () => L.net && L.net.role !== 'solo' && L.net.connected;
  const nameOf = (pid) => { const r = L.remotes && L.remotes.get(pid); return r ? r.name : 'Mitspieler'; };
  const colOf = (pid) => (L.mp && L.mp.color ? L.mp.color(pid) : '#ffb050');
  let sendT = 0;
  SP.net = function (dt) {
    if (!online()) return;
    sendT -= dt; if (sendT > 0) return; sendT = 0.1;
    const s = SP.curShip(), q = ship.q, WK = SP.WK;
    const walking = SP.mode === 'walk' || SP.mode === 'interior';
    L.mp.send({ t: 'sp', u: SP.uni, m: SP.mode, p: [Math.round(ship.pos.x), Math.round(ship.pos.y), Math.round(ship.pos.z)], q: [+q.x.toFixed(3), +q.y.toFixed(3), +q.z.toFixed(3), +q.w.toFixed(3)], k: s.kind, c: s.col || 0, cw: SP.crew ? SP.crew.pid : -1, iw: (SP._real || SP.mode) === 'shipwalk' ? 1 : 0, w: walking ? [+WK.pos.x.toFixed(1), +WK.pos.y.toFixed(1), +WK.pos.z.toFixed(1), +(WK.myaw || 0).toFixed(2)] : 0 });
  };
  SP.netOff = function () { if (online()) L.mp.send({ t: 'sp', off: 1 }); for (const pid of [...RS.keys()]) drop(pid); };
  SP.netShot = function (o, d, col) { if (!online()) return; if ((SP._shotN = (SP._shotN || 0) + 1) % 2) return; L.mp.send({ t: 'spb', u: SP.uni, o: [Math.round(o.x), Math.round(o.y), Math.round(o.z)], d: [+d.x.toFixed(2), +d.y.toFixed(2), +d.z.toFixed(2)], c: col }); };
  SP.netZ = function (d) { if (online()) L.mp.send({ t: 'spz', d: Math.round(d) }); };
  function drop(pid) { const r = RS.get(pid); if (!r) return; if (r.mesh) r.mesh.parent && r.mesh.parent.remove(r.mesh); if (r.astro) r.astro.parent && r.astro.parent.remove(r.astro); RS.delete(pid); }
  function astronaut(col) {
    const g = new T.Group(), suit = SP.std(0xf2f4f8, .6), vis = SP.std(0x1a2a4a, .1, .6, { emissive: 0x0a1a30 });
    const b = new T.Mesh(new T.CylinderGeometry(.32, .36, .9, 10), suit); b.position.y = 1.05; g.add(b);
    const h = new T.Mesh(new T.SphereGeometry(.3, 14, 10), suit); h.position.y = 1.75; g.add(h);
    const v = new T.Mesh(new T.SphereGeometry(.22, 12, 8, 0, Math.PI), vis); v.position.set(0, 1.76, .14); g.add(v);
    for (const s of [-1, 1]) { const l = new T.Mesh(new T.CylinderGeometry(.12, .12, .65, 6), suit); l.position.set(s * .15, .33, 0); g.add(l); }
    const stripe = new T.Mesh(new T.BoxGeometry(.7, .1, .74), SP.basic(new T.Color(col))); stripe.position.y = 1.2; g.add(stripe);
    const pack = new T.Mesh(new T.BoxGeometry(.5, .6, .3), suit); pack.position.set(0, 1.15, -.32); g.add(pack);
    return g;
  }
  function tag(text, col) { const s = SP.label(text, col); s.scale.set(26, 3.7, 1); return s; }
  L.spaceRemote = function (m, from) {
    if (m.t === 'spz') { if (SP.uni === 'rift' && SP.zeugeHit) SP.zeugeHit(m.d, true); return; }
    if (m.t === 'spb') { if (!SP.active || String(m.u) !== String(SP.uni)) return; SP.fireBolt(V3(m.o[0], m.o[1], m.o[2]), V3(m.d[0], m.d[1], m.d[2]), 2400, m.c, 0, false); const b = W.bolts[W.bolts.length - 1]; if (b) b.vis = true; return; }
    if (m.off) { drop(from); return; }
    let r = RS.get(from);
    if (!r) { r = { pid: from }; RS.set(from, r); if (SP.active) L.msg && 0; }
    r.u = m.u; r.mode = m.m; r.last = performance.now(); r.p = m.p; r.q = m.q; r.w = m.w; r.cw = typeof m.cw === 'number' ? m.cw : -1; r.iw = m.iw ? 1 : 0;
    if (r.kind !== m.k || r.c !== m.c || !r.mesh) {
      if (r.mesh && r.mesh.parent) r.mesh.parent.remove(r.mesh);
      r.kind = m.k; r.c = m.c; r.mesh = m.k === 'xel' ? SP.buildXel(m.c) : SP.buildKreuzer(new T.Color(colOf(from)).lerp(new T.Color(0xffffff), .55).getHex());
      const tg = tag('🛸 ' + nameOf(from), colOf(from)); tg.position.y = 9; r.mesh.add(tg);
      r.tp = new T.Vector3(m.p[0], m.p[1], m.p[2]); r.tq = new T.Quaternion();
    }
    if (!r.astro) { r.astro = astronaut(colOf(from)); const tg = tag(nameOf(from), colOf(from)); tg.scale.set(5, .7, 1); tg.position.y = 2.4; r.astro.add(tg); }
  };
  // jedes Bild: Freunde glätten und anzeigen (nur wenn sie im selben Universum sind)
  const qTmp = new T.Quaternion();
  SP.netDraw = function (dt) {
    const now = performance.now();
    for (const [pid, r] of RS) {
      if (now - r.last > 6000) { drop(pid); continue; }
      const same = SP.active && String(r.u) === String(SP.uni) && r.mode !== 'ascent' && r.mode !== 'descent' && r.mode !== 'tunnel' && r.mode !== 'jump' && r.mode !== 'interior';
      if (!r.mesh) continue;
      const shipVis = same && r.cw < 0; // Crew-Mitglieder haben kein eigenes Schiff draußen
      if (shipVis && r.mesh.parent !== SP.scene) SP.scene.add(r.mesh); else if (!shipVis && r.mesh.parent) r.mesh.parent.remove(r.mesh);
      if (!same) { if (r.astro.parent) r.astro.parent.remove(r.astro); continue; }
      r.tp.lerp(V3(r.p[0], r.p[1], r.p[2]), Math.min(1, dt * 8)); qTmp.set(r.q[0], r.q[1], r.q[2], r.q[3]); r.tq.slerp(qTmp, Math.min(1, dt * 8));
      r.mesh.position.copy(r.tp); r.mesh.quaternion.copy(r.tq);
      const myShip = SP.crew ? SP.crew.pid : (L.net ? L.net.pid : 0), inMine = SP.mode === 'shipwalk' && (r.cw >= 0 ? r.cw : pid) === myShip;
      if (r.w && (r.iw ? inMine : SP.mode !== 'shipwalk')) { if (r.astro.parent !== SP.scene) SP.scene.add(r.astro); r.astro.position.set(r.w[0], r.w[1], r.w[2]); r.astro.rotation.y = r.w[3]; }
      else if (r.astro.parent) r.astro.parent.remove(r.astro);
      if (Math.random() < .3 && r.mode === 'fly') SP.emit(r.tp.clone().add(V3(0, 0, 0)), V3(0, 0, 0), '#60c8ff', .25, 4);
    }
  };
  // Karte: Freunde eintragen
  const ome = SP.mapExtra;
  SP.mapExtra = function (g, P2, dot) {
    if (ome) ome(g, P2, dot);
    for (const [pid, r] of RS) if (String(r.u) === String(SP.uni) && r.p && r.cw < 0) dot(V3(r.p[0], r.p[1], r.p[2]), colOf(pid), 7, '🛸 ' + nameOf(pid));
    if (online()) for (const [pid, r] of RS) if (String(r.u) !== String(SP.uni)) { g.fillStyle = colOf(pid); g.fillText('🛸 ' + nameOf(pid) + ': ' + (r.u === 0 ? 'Heimat-Universum' : r.u === 'rift' ? 'im Spalt' : 'Universum ' + r.u), 200, 40 + pid * 20); }
  };
  // Freunde, die gerade im All sind, auch von der Erde aus ankündigen
  const oue = L.updateEnv;
  L.updateEnv = function (dt, c, f, paused) { oue(dt, c, f, paused); if (RS.size) SP.netDraw(dt); };
  const ocx = SP.compExtra;
  SP.compExtra = () => (ocx ? ocx() : '') + (RS.size ? ' · 👥 ' + [...RS.values()].filter((r) => String(r.u) === String(SP.uni)).length + ' Freunde hier' : '');
})();
