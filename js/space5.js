'use strict';
// WELTALL (Teil 5): CREW – bis zu 4 Spieler in EINEM Raumschiff.
// J (oder 👥) = bei einem Freund einsteigen / wieder aussteigen. Als Crew läufst du im Schiff herum (Spind = Raumanzug,
// Luftschleuse = Weltraumspaziergang), setzt dich auf einen Crew-Sitz (Bordschütze) und springst automatisch mit,
// wenn der Pilot durch Wurmlöcher, in den Spalt zum ZEUGEN oder in andere Universen fliegt. Landet der Pilot, landest du mit.
// Außerdem: F (🚶) = jederzeit aufstehen – auch in der Ego-Sicht und am Handy.
(function () {
  const L = window.L, T = THREE, SP = L.SPACE; if (!SP || !SP.RS) return;
  const { V3 } = SP; const ship = SP.ship, scene = SP.scene, RS = SP.RS, save = L.save;
  const SHIPBASE = V3(0, 70000, 0); const SEATS = [[-5, -2], [5, -2], [-5, 3], [5, 3]];
  const online = () => L.net && L.net.role !== 'solo' && L.net.connected;
  const nameOf = (pid) => { const r = L.remotes && L.remotes.get(pid); return r ? r.name : 'Mitspieler'; };
  const myPid = () => (L.net ? L.net.pid : 0);
  SP.crew = null;
  const real = () => SP._real || SP.mode;

  // echter Modus fürs Netz (space4 tarnt Innenräume als 'walk')
  const oN = SP.net; SP.net = function (dt) { SP._real = SP.mode; try { if (oN) oN(dt); } finally { SP._real = null; } };

  function pilots() { const now = performance.now(), out = []; for (const [pid, r] of RS) { if (now - r.last > 5000 || !(r.cw < 0 || r.cw === undefined)) continue; if (!['fly', 'walk', 'crewseat'].includes(r.mode)) continue; const n = [...RS.values()].filter((q) => q.cw === pid && now - q.last < 5000).length; out.push({ pid, r, n }); } return out; }
  function crewOf(pid) { const now = performance.now(); return [...RS.entries()].filter(([, q]) => q.cw === pid && now - q.last < 5000).map(([p]) => p); }

  // ---------- Einsteigen ----------
  function join(pid) {
    const r = RS.get(pid); if (!r || !r.p) return;
    if (crewOf(pid).length >= 3) { (SP.active ? SP.msg : L.msg)('🚫 Das Schiff von ' + nameOf(pid) + ' ist voll (4 Personen).', 3000); return; }
    if (!SP.active) { SP.enterSpaceMode(); SP.toSpace(); }
    SP.stopWalk(); SP.clearRoomExt(); if (SP.clearInterior) SP.clearInterior(); SP.U.visible = true; SP.setSkyVis(true);
    if (String(r.u) !== String(SP.uni)) SP.buildUniverse(r.u);
    if (ship.mesh && ship.mesh.parent) ship.mesh.parent.remove(ship.mesh);
    SP.crew = { pid, name: nameOf(pid), lostT: 0 };
    ship.pos.set(r.p[0], r.p[1], r.p[2]); ship.spd = 0; ship.vel.set(0, 0, 0); ship.inv = 3;
    SP.enterShipWalk(); SP.mode = 'shipwalk';
    SP.msg('👥 Du bist an Bord bei ' + SP.crew.name + '! Crew-Sitz (E) = Bordschütze · Spind = Raumanzug · J = aussteigen', 6000);
    if (L.mp) L.mp.send({ t: 'msg', text: '👥 ' + String((L.save.char || {}).name || 'Ein Freund').slice(0, 18) + ' ist jetzt Crew im Raumschiff von ' + SP.crew.name + '!' });
  }
  // ---------- Aussteigen (eigenes Schiff kommt) ----------
  function leave(why, toEarth) {
    const c = SP.crew; if (!c) return; SP.crew = null;
    const r = RS.get(c.pid); if (r && r.mesh) r.mesh.visible = true;
    if (toEarth) { SP.placeShipOnPad(); SP.leaveSpace(toEarth.x !== undefined ? toEarth : undefined); L.msg(why, 5000); return; }
    SP.stopWalk(); SP.clearRoomExt();
    SP.mode = 'fly'; SP.camPos = null; SP.U.visible = true; SP.setSkyVis(true);
    ship.mesh = SP.buildCur(); scene.add(ship.mesh); const a = SP.axes(); ship.pos.addScaledVector(a.right, 70); ship.spd = 0; ship.vel.set(0, 0, 0); ship.inv = 3;
    SP.msg(why || '🛸 Du fliegst wieder dein eigenes Schiff.', 4000);
  }
  SP.crewJoin = join; SP.crewLeave = leave;

  // ---------- Crew-Sitz: Bordschütze ----------
  let cs = { yaw: 0, pitch: 0, cd: 0 };
  function seatUpdate(dt) {
    const r = RS.get(SP.crew.pid);
    const ms = L.S().sens || 1; cs.yaw -= L.mouse.dx * .0024 * ms + SP.touch.x * 1.6 * dt; cs.pitch = Math.max(-1.3, Math.min(1.3, cs.pitch - L.mouse.dy * .0022 * ms - SP.touch.y * 1.6 * dt));
    const a = SP.axes(); const base = new T.Quaternion().copy(ship.q);
    const look = new T.Quaternion().setFromEuler(new T.Euler(cs.pitch, cs.yaw, 0, 'YXZ')); const q = base.clone().multiply(look);
    const dir = V3(0, 0, -1).applyQuaternion(q);
    const c = SP.cam; c.up.set(0, 1, 0);
    if (SP.view === 'first') { c.position.copy(ship.pos).addScaledVector(a.up, 3.2).addScaledVector(a.fwd, 6); if (r && r.mesh) r.mesh.visible = false; }
    else { c.position.copy(ship.pos).addScaledVector(dir, -38).addScaledVector(a.up, 9); if (r && r.mesh) r.mesh.visible = true; }
    c.quaternion.copy(q); c.fov = 72; c.updateProjectionMatrix();
    cs.cd -= dt; if ((L.mouse.left || SP.touch.fire) && cs.cd <= 0) { cs.cd = .18; SP.fireBolt(ship.pos.clone().addScaledVector(a.up, 3).addScaledVector(dir, 14), dir.clone(), 2600, '#60ffb0', 14, true); if (SP.netShot) SP.netShot(ship.pos.clone().addScaledVector(dir, 14), dir, '#60ffb0'); }
    SP.updateBolts(dt);
    if (SP.updateMons) SP.updateMons(dt);
    SP.hint('E: 🚶 Aufstehen · Klick/🔥 = schießen · V = Sicht · J = aussteigen');
    SP.H.tl.innerHTML = `<b>🎯 Bordschütze bei ${esc(SP.crew.name)}</b><br>❤ ${Math.ceil(L.player.hp)}`;
    SP.H.comp.textContent = SP.uniName + ' · 👥 Crew' + (SP.compExtra ? SP.compExtra() : '');
    if (L.hit('KeyE')) { if (r && r.mesh) r.mesh.visible = true; SP.enterShipWalk(); SP.msg('🚶 Aufgestanden.', 1500); }
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- Schleifen-Haken ----------
  const oUO = SP.updateOther;
  SP.updateOther = function (dt) {
    if (SP.crew && SP.mode === 'crewseat') { seatUpdate(dt); return; }
    if (SP.crew && SP.mode === 'shipwalk') {
      SP.walkUpdate(dt); if (SP.updateMons) SP.updateMons(dt); SP.updateBolts(dt);
      let hint = null; const W = SP.WK.pos;
      const near = (x, z, d) => Math.hypot(W.x - (SHIPBASE.x + x), W.z - (SHIPBASE.z + z)) < d;
      const seat = SEATS.find(([x, z]) => near(x, z, 1.9));
      if (near(0, -10, 2.6)) hint = '🧑‍✈️ Pilotensitz – hier fliegt ' + SP.crew.name;
      else if (seat) { hint = 'E: 💺 Auf den Crew-Sitz (Bordschütze)'; if (L.hit('KeyE')) { SP.stopWalk(); SP.clearRoomExt(); SP.mode = 'crewseat'; cs = { yaw: 0, pitch: 0, cd: 0 }; SP.U.visible = true; SP.setSkyVis(true); SP.msg('💺 Crew-Sitz: du schießt mit dem Bordlaser!', 3000); return; } }
      else if (near(-6.8, -1.6, 2.6)) { hint = save.spaceSuit ? 'E: Raumanzug ausziehen' : 'E: 🧑‍🚀 Raumanzug anziehen'; if (L.hit('KeyE')) { save.spaceSuit = !save.spaceSuit; L.persist(); SP.msg(save.spaceSuit ? '🧑‍🚀 Raumanzug an!' : 'Raumanzug aus.', 2500); } }
      else if (near(0, 12.6, 2.8)) { hint = save.spaceSuit ? 'E: 🚪 Luftschleuse → Weltraumspaziergang' : '🔒 Erst den Raumanzug anziehen (Spind links)'; if (save.spaceSuit && L.hit('KeyE')) { SP.stopWalk(); SP.startEva(); return; } }
      SP.hint(hint || 'J: 👥 Aussteigen (eigenes Schiff)');
      SP.H.tl.innerHTML = `<b>👥 An Bord bei ${esc(SP.crew.name)}</b><br>❤ ${Math.ceil(L.player.hp)} · ${save.spaceSuit ? '🧑‍🚀 Anzug an' : 'ohne Anzug'}`;
      SP.H.comp.textContent = SP.uniName + ' · Crew-Sitze links/rechts · Spind links · Luftschleuse hinten';
      return;
    }
    if (oUO) oUO(dt);
  };
  // F = aufstehen, auch schnell und in der Ego-Sicht (das Schiff bremst automatisch)
  const oUF = SP.updateFly;
  SP.updateFly = function (dt) {
    if (L.keys.KeyF || L.pressed.has('KeyF')) { if (Math.abs(ship.spd) >= 60) { ship.spd = 0; ship.vel.set(0, 0, 0); } }
    if (oUF) oUF(dt);
  };
  const oFH = SP.flyHint;
  SP.flyHint = function () { const h = oFH ? oFH() : null; if (h) return h; const ps = online() ? pilots().filter((p) => String(p.r.u) === String(SP.uni)) : []; if (ps.length) return 'F: 🚶 Aufstehen · J: 👥 Bei ' + nameOf(ps[0].pid) + ' einsteigen'; return 'F: 🚶 Aufstehen und im Schiff herumlaufen'; };

  // jedes Bild: Crew folgt dem Pilot-Schiff und seinem Universum
  const oUA = SP.updateAlways;
  SP.updateAlways = function (dt) {
    if (oUA) oUA(dt);
    if (L.hit('KeyJ')) {
      if (SP.crew) leave('🛸 Du hast die Crew verlassen – dein eigenes Schiff ist da.');
      else if (online()) { const ps = pilots().sort((a, b) => a.n - b.n); if (ps.length) join(ps[0].pid); else SP.msg('Kein Freund fliegt gerade im Weltall.', 2500); }
    }
    const c = SP.crew; if (!c) return;
    const r = RS.get(c.pid);
    if (!r || performance.now() - r.last > 6000) { c.lostT += dt; if (c.lostT > 1) leave('📡 ' + c.name + ' hat das Weltall verlassen – du fliegst wieder selbst.'); return; }
    c.lostT = 0;
    if (r.mode === 'descent' || r.mode === 'ascent') { leave('🌍 ' + c.name + ' landet auf der Erde – du steigst mit aus!', { x: r.p[0] + 6, z: r.p[2] + 6 }); return; }
    if (r.mode === 'tunnel' || r.mode === 'jump') { SP.H.comp.textContent = '🌀 ' + c.name + ' springt … haltet euch fest!'; return; }
    if (String(r.u) !== String(SP.uni)) {
      const m = SP.mode; SP.buildUniverse(r.u); SP.mode = m;
      SP.msg('🌀 ' + c.name + ' ist gesprungen – ihr seid jetzt in: ' + SP.uniName, 4500);
    }
    if (r.tp) { ship.pos.copy(r.tp); if (r.tq) ship.q.copy(r.tq); } else ship.pos.set(r.p[0], r.p[1], r.p[2]);
    ship.spd = 0; ship.vel.set(0, 0, 0); ship.inv = Math.max(ship.inv || 0, 1);
  };
  // Erde: Freund im All → Hinweis + J
  let earthT = 0;
  const oUG = L.updateGame;
  L.updateGame = function (dt, t) {
    const res = oUG(dt, t);
    if (!SP.active && online() && L.state === 'game') {
      earthT -= dt; const ps = pilots();
      if (ps.length) { if (L.hit('KeyJ')) join(ps[0].pid); else if (earthT <= 0) { earthT = 25; L.msg('👥 ' + nameOf(ps[0].pid) + ' fliegt im Weltall – drück J (📱 👥), um in sein Raumschiff zu steigen!', 6000); } }
    }
    return res;
  };
  // Pilot: Crew anzeigen
  const ocx = SP.compExtra;
  SP.compExtra = () => (ocx ? ocx() : '') + (online() && crewOf(myPid()).length ? ' · 👥 Crew: ' + crewOf(myPid()).map(nameOf).join(', ') : '');
  // Handy: Knöpfe 🚶 (F) und 👥 (J)
  if (L.isTouch) {
    const mk = (txt, css, key, show) => { const b = document.createElement('button'); b.textContent = txt; b.style.cssText = 'position:fixed;z-index:65;width:58px;height:58px;border-radius:50%;border:2px solid rgba(255,255,255,.6);background:rgba(20,30,60,.6);color:#fff;font-size:24px;display:none;' + css; b.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); L.pressed.add(key); L.keys[key] = true; setTimeout(() => { L.keys[key] = false; }, 120); }, { passive: false }); document.body.appendChild(b); setInterval(() => { b.style.display = show() ? 'block' : 'none'; }, 250); return b; };
    mk('🚶', 'right:20px;bottom:180px', 'KeyF', () => SP.active && SP.mode === 'fly' && !SP.crew);
    mk('👥', 'right:100px;bottom:180px', 'KeyJ', () => online() && ((SP.active && (SP.crew || SP.mode === 'fly')) || (!SP.active && L.state === 'game' && pilots().length > 0)));
  }
})();
