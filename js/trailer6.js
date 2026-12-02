'use strict';
// TikTok-Trailer 6 (~32 s): kurz geschnitten, alles vorgeladen (kein Ruckeln), nur Intro-/Outro-Text (+ „JOYOR PREISLEISTUNG“).
// Nur auf dem Gerät mit dem Krücken-Code, einmalig.
(function () {
  const L = window.L, T = THREE, P = L.player;
  const lerp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
  const ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };

  // ---------- Musik + Effekte ----------
  function music(A, t0, E) {
    const out = A.createGain(); out.gain.value = 0.85; const comp = A.createDynamicsCompressor(); out.connect(comp); comp.connect(A.destination);
    const rv = A.createConvolver(), ir = A.createBuffer(2, A.sampleRate * 2, A.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.6); } rv.buffer = ir; const rg = A.createGain(); rg.gain.value = 0.28; rv.connect(rg); rg.connect(out);
    const nb = A.createBuffer(1, A.sampleRate * 3, A.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const at = (x) => t0 + x;
    const osc = (type, f, s, d, v, f2, cut, rev) => { const o = A.createOscillator(), g = A.createGain(), fl = A.createBiquadFilter(); o.type = type; o.frequency.setValueAtTime(f, s); if (f2) o.frequency.exponentialRampToValueAtTime(f2, s + d); fl.type = 'lowpass'; fl.frequency.value = cut || 8000; g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(v, s + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, s + d); o.connect(fl); fl.connect(g); g.connect(out); if (rev) g.connect(rv); o.start(s); o.stop(s + d + 0.05); return fl; };
    const noise = (s, d, v, type, f, f2, q) => { const n = A.createBufferSource(), fl = A.createBiquadFilter(), g = A.createGain(); n.buffer = nb; fl.type = type || 'lowpass'; fl.Q.value = q || 1; fl.frequency.setValueAtTime(f || 1000, s); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, s + d); g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(0.0001, s + d); n.connect(fl); fl.connect(g); g.connect(out); g.connect(rv); n.start(s, Math.random()); n.stop(s + d + 0.05); };
    const kick = (s, v) => osc('sine', 150, s, 0.35, v || 0.9, 40);
    const snare = (s) => { noise(s, 0.18, 0.5, 'bandpass', 1800, 1200, 0.8); osc('triangle', 220, s, 0.1, 0.25, 120); };
    const hat = (s, v) => noise(s, 0.05, v || 0.12, 'highpass', 8000);
    const braam = (s, d) => { [36.7, 55, 73.4, 87.3, 110].forEach((f, i) => { const fl = osc('sawtooth', f, s, d, 0.22 / (1 + i * 0.4), 0, 200, true); fl.frequency.setValueAtTime(200, s); fl.frequency.exponentialRampToValueAtTime(2400, s + 0.25); fl.frequency.exponentialRampToValueAtTime(300, s + d); }); kick(s, 1); };
    const whoosh = (s) => noise(s, 0.45, 0.3, 'bandpass', 600, 3000, 1.5);
    const impact = (s) => { osc('sine', 90, s, 1.2, 1, 28); noise(s, 0.6, 0.7, 'lowpass', 2500, 200); };
    const B = 60 / 150, bass = [36.7, 36.7, 43.6, 32.7], pat = [293.7, 293.7, 349.2, 293.7, 329.6, 293.7, 261.6, 293.7];
    braam(at(0.1), 2.4);
    for (let b = 0; 2.5 + b * B < E.outro; b++) {
      const x = 2.5 + b * B, drop = x > E.drop;
      kick(at(x), drop ? 1 : 0.8); if (b % 2) snare(at(x)); hat(at(x + B / 2)); if (drop) { hat(at(x + B / 4), 0.08); hat(at(x + B * 0.75), 0.08); }
      if (b % 4 === 0) osc('sawtooth', bass[(b / 4) % 4], at(x), B * 3.8, 0.28, 0, 260);
      osc('sawtooth', pat[b % 8], at(x), 0.14, 0.05, 0, 1500); osc('sawtooth', pat[(b + 4) % 8], at(x + B / 2), 0.12, 0.04, 0, 1500);
    }
    E.cuts.forEach((x) => whoosh(at(x - 0.2))); E.hits.forEach((x) => impact(at(x))); E.braams.forEach((x) => braam(at(x), 2.5));
    [146.8, 174.6, 220, 293.7].forEach((f) => osc('triangle', f, at(E.outro), 4, 0.05, 0, 3000, true)); braam(at(E.outro), 3.5);
    return out;
  }

  function start() {
    const keep = { char: L.save.char, gaunt: L.save.gauntlet };
    L.save.char = Object.assign({}, L.DEFAULT_CHAR, { special: 'h_marlon', hk: L.heroToken('marlon') || '125d0ys3kw3' });
    L._catBypass = true; document.getElementById('btnPlay').click(); L._catBypass = false;
    const css = document.createElement('style');
    css.textContent = `body.trl5>*:not(#c):not(#trl5):not(#introV):not(#catFilm){visibility:hidden!important}#introV{z-index:700!important}#introV small{display:none!important}#catFilm>div[style*="right:14px"]{display:none!important}#trl5{position:fixed;inset:0;z-index:500;pointer-events:none}
    #t5Dip{position:absolute;inset:0;background:#000;opacity:1}#t5Fl{position:absolute;inset:0;background:#fff;opacity:0}#t5In{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#e8e2cc;text-align:center}
    #t5Joy{position:absolute;left:0;right:0;top:38%;text-align:center;font:900 clamp(34px,8vw,96px) Impact,'Arial Black';color:#ffde20;-webkit-text-stroke:3px #000;text-shadow:0 6px 0 #000;transform:scale(.3) rotate(-6deg);opacity:0}
    #t5Joy.on{animation:t5p .3s cubic-bezier(.2,1.7,.4,1) forwards}@keyframes t5p{to{transform:scale(1) rotate(-6deg);opacity:1}}#t5Prep{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font:700 22px Arial;background:#000;pointer-events:auto;cursor:pointer;text-align:center;gap:12px}`;
    document.head.appendChild(css);
    const wrap = document.createElement('div'); wrap.id = 'trl5'; wrap.innerHTML = '<div id="t5Dip"></div><div id="t5In"></div><div id="t5Joy"></div><div id="t5Fl"></div><div id="t5Prep"><div>⏳ Trailer wird vorbereitet …</div><div id="t5Bar" style="font-size:16px;opacity:.7">0 %</div></div>';
    document.body.appendChild(wrap);
    const q = (id) => wrap.querySelector(id);
    const U = { wrap, css, dip: q('#t5Dip'), fl: q('#t5Fl'), intro: q('#t5In'), joy: q('#t5Joy'), prep: q('#t5Prep'), bar: q('#t5Bar') };
    let firstCut = true;
    U.dipIt = () => { if (!firstCut) return; firstCut = false; U.dip.style.transition = 'opacity .3s'; U.dip.style.opacity = '0'; }; // keine Schwarzblenden zwischen den Szenen
    U.whip = () => { const c = L.renderer && L.renderer.domElement; if (!c) return; const ph = matchMedia('(pointer: coarse)').matches; c.style.transition = 'none'; c.style.filter = ph ? 'brightness(1.25)' : 'blur(3px) brightness(1.15)'; requestAnimationFrame(() => requestAnimationFrame(() => { c.style.transition = 'filter .12s ease-out'; c.style.filter = ''; setTimeout(() => { c.style.transition = ''; }, 200); })); };
    U.flash = (o) => { U.fl.style.transition = 'none'; U.fl.style.opacity = String(o || 1); requestAnimationFrame(() => { U.fl.style.transition = 'opacity .45s'; U.fl.style.opacity = '0'; }); };
    setTimeout(() => go(keep, U), 1500);
  }

  function go(keep, U) {
    document.body.classList.add('trl5');
    try { const phone = matchMedia('(pointer: coarse)').matches || innerWidth < 900; L.renderer.setPixelRatio(phone ? 0.75 : Math.min(2, devicePixelRatio || 1)); if (phone) L.renderer.shadowMap.enabled = false; } catch (e) { /* egal */ }
    // Handy: weniger Grafiklast, damit nichts abstürzt oder ruckelt
    const phone = ('ontouchstart' in window) || navigator.maxTouchPoints > 0 || innerWidth < 900;
    if (phone) { try { L.renderer.setPixelRatio(Math.min(1, 0.85)); L.renderer.shadowMap.enabled = false; L.scene.traverse((o) => { if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach((m) => { m.needsUpdate = true; }); } }); } catch (e) { /* egal */ } }
    L.mGodOn = true; L.mGodNoTag = true; P.spawnProt = 9999; L.save.gauntlet = true;
    const tp = (x, z, y) => { if (P.vehicle && L._leaveVehicle) L._leaveVehicle(true); P.vehicle = null; P.x = x; P.z = z; P.y = y || 0; P.vx = P.vz = P.vy = 0; P.flying = 0; P.air = false; };
    const sky = (time, w) => { L.env.time = time; if (L.setWeather) L.setWeather(w); L.env.wT = 999; L.env.rain = /regen|gewitter/.test(w) ? 1 : 0; };
    const fire = (slot, type) => { P.hot[slot] = { type, count: 1, mag: 1 }; P.sel = slot; P.fireCd = 0; try { L.weaponFire(P.hot[slot], L.ITEMS[type]); } catch (e) { /* egal */ } };
    const spawned = []; const mon = (k, x, z) => { try { const m = L._spawnMonster(k, x, z); if (m) spawned.push(m); return m; } catch (e) { return null; } };
    const cleanScene = () => { try { L.clearMasikFx && L.clearMasikFx(); L.clearBattleFx && L.clearBattleFx(); } catch (e) { /* egal */ } for (const m of spawned) { try { m.dead = true; if (m.rig && m.rig.root) { m.rig.root.visible = false; L.scene.remove(m.rig.root); } const i = L.ents.monsters.indexOf(m); if (i >= 0) L.ents.monsters.splice(i, 1); } catch (e) { /* egal */ } } spawned.length = 0; P.hot[2] = null; P.hot[3] = null; P.hot[4] = null; P.sel = -1; if (P.rig && P.rig.head) P.rig.head.visible = true; L.shake = 0; L.fovKick = 0; };
    const used = []; const meadow = (rad, seed) => { for (let k = 0; k < 1500; k++) { const a = (k + seed * 37) * 0.53, d = 450 + (k % 18) * 50, cx = Math.sin(a) * d, cz = Math.cos(a) * d; if (Math.abs(cx) > 1350 || Math.abs(cz) > 1350) continue; let ok = true; try { ok = !L.queryBoxes(cx, cz, rad).some((b) => b.h > 1.5) && !L.queryBoxes(cx, cz + 90, rad * 0.6).some((b) => b.h > 1.5); } catch (e) { ok = true; } if (ok && used.every((p) => Math.hypot(p[0] - cx, p[1] - cz) > 160)) { used.push([cx, cz]); return [cx, cz]; } } for (let k = 0; k < 400; k++) { const cx = -1250 + (k % 20) * 130, cz = -1250 + Math.floor(k / 20) * 130; if (used.every((p) => Math.hypot(p[0] - cx, p[1] - cz) > 160)) { used.push([cx, cz]); return [cx, cz]; } } return [900, 900]; }; // nie zwei Szenen am selben Ort
    const SP = {}; ['u', 'm', 'w', 'n', 'c', 'g', 'r', 'j', 'f', 'v', 'p', 'a', 'k', 'o'].forEach((k) => { SP[k] = meadow(k === 'w' ? 40 : 60, k.charCodeAt(0)); });
    for (let n = 0; n < 40 && Math.hypot(SP.k[0] - SP.r[0], SP.k[1] - SP.r[1]) < 650; n++) SP.k = meadow(60, 200 + n);
    for (let n = 0; n < 40 && Math.hypot(SP.o[0] - SP.r[0], SP.o[1] - SP.r[1]) < 650; n++) SP.o = meadow(60, 300 + n);
    const tpS = (k) => tp(SP[k][0], SP[k][1]); L._t6SP = SP;
    const props = []; const prop = (o, x, y, z, s) => { if (!o) return null; const r = o.rig ? o.rig.root : (o.root || o.g || o); if (!r || !r.isObject3D) return null; if (r.parent) r.parent.remove(r); if (s) r.scale.setScalar(s); r.position.set(x, y, z); r.traverse((m) => { m.frustumCulled = false; }); L.scene.add(r); props.push(r); return r; };
    // ---------- Darsteller vorab bauen (kein Nachladen während der Aufnahme) ----------
    const A0 = {};
    const W = { kill: 0 };
    // Masik mit Zauberkreis
    A0.massig = L.buildMasik ? L.buildMasik() : null; if (A0.massig) { A0.massig.cape.visible = A0.massig.horns.visible = true; prop(A0.massig.g, SP.m[0], 6, SP.m[1], 6); }
    A0.mring = new T.Mesh(new T.TorusGeometry(9, 0.25, 8, 64), new T.MeshBasicMaterial({ color: 0x60ff90, transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false })); A0.mring.rotation.x = Math.PI / 2; A0.mring.position.set(SP.m[0], 0.3, SP.m[1]); L.scene.add(A0.mring); props.push(A0.mring);
    // Ewigkeitshandschuh für die Ich-Perspektive (Finger beweglich, Steine leuchten)
    A0.glove = (() => {
      const g = new T.Group(), gold = new T.MeshStandardMaterial({ color: 0xf0c050, metalness: 0.45, roughness: 0.3, emissive: 0x6a4410, emissiveIntensity: 0.55 }), dk = new T.MeshStandardMaterial({ color: 0xb08030, metalness: 0.45, roughness: 0.4, emissive: 0x3a2408, emissiveIntensity: 0.5 });
      const bx = (w, h, d, x, y, z, m, par) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m || gold); o.position.set(x, y, z); (par || g).add(o); return o; };
      const cols = [0xff2a2a, 0xffd020, 0x2a7aff, 0x30e070, 0xa040ff, 0xff8a20], stones = [];
      const stone = (c, r0, x, y, z, par) => { const s = new T.Mesh(new T.OctahedronGeometry(r0), new T.MeshBasicMaterial({ color: c })); s.scale.set(1, 1.25, 0.8); s.position.set(x, y, z); (par || g).add(s); const h = new T.Mesh(new T.SphereGeometry(r0 * 1.35, 10, 8), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.25, blending: T.AdditiveBlending, depthWrite: false })); h.position.copy(s.position); (par || g).add(h); stones.push(h); };
      bx(0.13, 0.13, 0.055, 0, 0, 0); bx(0.12, 0.02, 0.06, 0, 0.045, 0.004, dk); bx(0.12, 0.02, 0.06, 0, -0.045, 0.004, dk);
      const cuff = new T.Mesh(new T.CylinderGeometry(0.075, 0.09, 0.3, 16), gold); cuff.position.set(0, -0.21, 0); g.add(cuff);
      for (let k = 0; k < 3; k++) { const rg = new T.Mesh(new T.TorusGeometry(0.08, 0.007, 6, 24), dk); rg.rotation.x = Math.PI / 2; rg.position.y = -0.1 - k * 0.06; g.add(rg); }
      stone(cols[5], 0.026, 0, -0.005, 0.034);
      const fingers = [];
      for (let i = 0; i < 4; i++) { const p = new T.Group(); p.position.set(-0.045 + i * 0.03, 0.066, 0); g.add(p); bx(0.026, 0.05, 0.032, 0, 0.025, 0, i % 2 ? gold : gold, p); stone(cols[i], 0.012, 0, 0.022, 0.019, p); const p2 = new T.Group(); p2.position.y = 0.05; p.add(p2); bx(0.024, 0.04, 0.03, 0, 0.02, 0, dk, p2); const p3 = new T.Group(); p3.position.y = 0.04; p2.add(p3); bx(0.022, 0.032, 0.028, 0, 0.016, 0, gold, p3); fingers.push([p, p2, p3]); }
      const th = new T.Group(); th.position.set(-0.066, -0.012, 0.004); g.add(th); bx(0.03, 0.058, 0.034, 0, 0.029, 0, gold, th); stone(cols[4], 0.012, 0, 0.03, 0.02, th); const th2 = new T.Group(); th2.position.y = 0.058; th.add(th2); bx(0.027, 0.042, 0.03, 0, 0.021, 0, dk, th2);
      const light = new T.PointLight(0xffc860, 0, 2.5); light.position.set(0, 0.05, 0.12); g.add(light);
      g.visible = false; g.traverse((o) => { o.frustumCulled = false; }); L.scene.add(g); props.push(g);
      return { g, fingers, th, th2, stones, light };
    })();
    // fliegende Walrosse
    A0.wal = []; for (let i = 0; i < 6; i++) { const w = L.buildWalross(); prop(w, SP.w[0] + (i - 2.5) * 14, 30 + (i % 2) * 8, SP.w[1] - i * 10, 3 + (i % 3)); A0.wal.push(w); }
    // NINA + Walrosse aus dem Boden
    A0.nina = prop(L._buildIslandBoss && L._buildIslandBoss('nina'), SP.n[0], 0, SP.n[1] + 40);
    A0.nwal = []; for (let i = 0; i < 5; i++) { const w = L.buildWalross(); prop(w, SP.n[0] + (i - 2) * 9, -8, SP.n[1] + 52 + (i % 2) * 5, 1.6); w.root.rotation.y = Math.PI; A0.nwal.push(w); }
    // Fahrzeuge
    const veh = (type, x, z, yaw) => { try { L._g.spawnVehicle({ type, x, z, yaw }); const vs = L.ents.vehicles; return vs[vs.length - 1]; } catch (e) { return null; } };
    A0.veh = veh;
    // Bifröst-Säule in Asgard
    { const ob = L.ASGARD.obs || L.ASGARD; A0.bif = new T.Mesh(new T.CylinderGeometry(2.2, 2.2, 400, 24, 1, true), new T.MeshBasicMaterial({ map: L.rainbowTex ? L.rainbowTex() : null, transparent: true, opacity: 0.75, side: T.BackSide, blending: T.AdditiveBlending, depthWrite: false })); A0.bif.position.set(ob.x + 4, L.ASGARD.y + 200, ob.z + 4); L.scene.add(A0.bif); props.push(A0.bif); }
    // Ruslan mit Schild vor seinem Riesenbagger
    try { A0.rus = prop(L._buildRuslan && L._buildRuslan(), SP.k[0], 0, SP.k[1], 5); if (A0.rus) A0.rus.rotation.y = Math.PI; A0.bag = prop(L._buildBagger && L._buildBagger(), SP.k[0] + 14, 0, SP.k[1] + 30, 1); if (A0.bag) A0.bag.rotation.y = Math.PI * 1.15; } catch (e) { /* egal */ }
    // Richard, Viktor und Daniel nebeneinander
    try { A0.trio = [prop(L.buildHuman(L.RICHARD_APP), SP.o[0], 0, SP.o[1], 1.2), prop(L.buildViktor('grey'), SP.o[0] - 3.2, 0, SP.o[1] + 0.6, 1), prop(L.buildDaniel(), SP.o[0] + 3.4, 0, SP.o[1] + 0.6, 1)]; A0.trio.forEach((r) => { if (r) r.rotation.y = Math.PI; }); } catch (e) { A0.trio = []; }
    // ---------- Szenen ----------
    const side = (cx, cy, cz, k, R, h, s, dir) => { k = Math.max(0, Math.min(1, k)); const o = (k - 0.5) * s * (dir || 1); return { x: cx + o, y: h, z: cz - R + k * 0.8, lx: cx + o * 0.25, ly: cy, lz: cz }; };
    // jede Szene: Kamera gleitet gleichmäßig nach rechts (wie beim Richard-Viktor-Daniel-Clip)
    const NOWALK = /snap|iva|rich/;
    const walk = (s, u) => { const c = s.cam(u); if (!c || NOWALK.test(s.id || '') || s.ownCam) return c; if (!s.c0) s.c0 = Object.assign({}, c); const b = s.c0; let dx = b.lx - b.x, dz = b.lz - b.z; const d = Math.hypot(dx, dz) || 1; const dist = Math.hypot(dx, b.ly - b.y, dz); const o = Math.max(1.5, Math.min(60, dist * 0.27)) * u; dx /= d; dz /= d; return { x: b.x - dz * o + dx * o * 0.5, y: b.y, z: b.z + dx * o + dz * o * 0.5, lx: b.lx, ly: b.ly, lz: b.lz }; }; // wie Richard/Viktor/Daniel: seitlich nach rechts, leicht nach vorn, Blick bleibt auf der Szene
    const omniXZ = () => (L.omni ? [L.omni.x, L.omni.z] : [SP.u[0], SP.u[1] + 70]);
    const SH = [
      // Viktor & Daniel rennen auf die Kamera zu
      { d: 1.3, place() { tpS('v'); sky(23.5, 'nebel'); P.camYaw = 0; }, spawn() { ['viktor', 'daniel', 'viktor', 'daniel', 'rollerviktor'].forEach((k, i) => mon(k, P.x + (i - 2) * 4, P.z + 20 + (i % 2) * 4)); }, cam(u) { return { x: P.x + 1, y: 1.2, z: P.z + 2 + u * 0.5, lx: P.x, ly: 1.8, lz: P.z + 20 }; } },
      // Infinity-Ultron gegen Infinity Colossus: Hand hoch
      { id: 'hand', d: 2.0, place() { tpS('u'); sky(19.5, 'klar'); }, cam(u) { const O = L.omni, H2 = O && O.hulk; const hx = H2 ? H2.x : P.x, hz = H2 ? H2.z : P.z, [ox, oz] = omniXZ(); const fx = ox - hx, fz = oz - hz, d = Math.hypot(fx, fz) || 1; return { x: hx - fx / d * 60 + fz / d * 85, y: 40, z: hz - fz / d * 60 - fx / d * 85, lx: (hx + ox) / 2, ly: 70, lz: (hz + oz) / 2 }; } },
      // The Strongest Battlegrounds: ERNSTHAFTER SCHLAG in Zeitlupe
      { id: 'tsbA', d: 1.8, place() { tpS('g'); sky(17.5, 'klar'); P.camYaw = 0; P.sel = -1; }, spawn() { ['viktor', 'daniel', 'greifer', 'viktor', 'daniel'].forEach((k, i) => mon(k, P.x + (i - 2) * 3, P.z + 9 + (i % 2) * 3)); setTimeout(() => { try { P.camYaw = 0; L.battleUse && L.battleUse('u', ''); } catch (e) { /* egal */ } }, 250); }, cam(u) { return side(P.x, 1.5, P.z + 5, u / this.d, 8, 1.6, 4.5, -1); } },
      // Himmel voller fliegender Walrösser, Zimtschnecken und Vögel
      { d: 1.3, place() { tpS('w'); sky(11, 'klar'); try { L.flyersHere && L.flyersHere(P.x, P.z); } catch (e) { /* egal */ } }, cam(u) { return { x: P.x, y: 3, z: P.z, lx: P.x + Math.sin(u * 0.4) * 60, ly: 70, lz: P.z + 80 }; } },
      // The Strongest Battlegrounds: Thor-Blitze + Koloss-Bodenschlag
      { d: 1.4, place() { tpS('g'); sky(15, 'gewitter'); P.camYaw = 0; }, spawn() { ['viktor', 'daniel', 'greifer', 'viktor'].forEach((k, i) => mon(k, P.x + (i - 1.5) * 5, P.z + 12 + (i % 2) * 3)); setTimeout(() => { try { P.camYaw = 0; L.battleUse && L.battleUse('u', 'h_thor'); } catch (e) { /* egal */ } }, 120); setTimeout(() => { try { P.camYaw = 0; L.battleUse && L.battleUse('u', 'h_koloss'); } catch (e) { /* egal */ } }, 900); }, cam(u) { return side(P.x, 2.4, P.z + 7, u / this.d, 13, 1.7, 5, 1); } },
      // The Strongest Battlegrounds: Loki-Illusionen + Walross-Regen
      { id: 'tsbB', d: 1.7, place() { tpS('j'); sky(16, 'klar'); P.camYaw = 0; P.sel = -1; }, spawn() { ['viktor', 'daniel', 'marsianer', 'viktor'].forEach((k, i) => mon(k, P.x + (i - 1.5) * 4, P.z + 11 + (i % 2) * 3)); setTimeout(() => { try { P.camYaw = 0; L.battleUse && L.battleUse('u', 'h_loki'); } catch (e) { /* egal */ } }, 100); setTimeout(() => { try { P.camYaw = 0; L.battleUse && L.battleUse('u', 'h_walross'); } catch (e) { /* egal */ } }, 800); }, cam(u) { return side(P.x, 2.2, P.z + 7, u / this.d, 13, 1.7, 5, -1); } },
      // Krieg der Welten: Greifer, Flugmaschine, Marsianer
      { d: 1.3, place() { tpS('a'); sky(20.5, 'nebel'); }, spawn() { mon('greifer', P.x, P.z + 26); mon('flieger', P.x + 14, P.z + 46); ['marsianer', 'marsianer'].forEach((k, i) => mon(k, P.x + (i ? 6 : -6), P.z + 14)); }, cam(u) { return { x: P.x - 4, y: 1.4, z: P.z + 2 + u * 2, lx: P.x + 2, ly: 9 + u * 4, lz: P.z + 30 }; } },
      // Pusha, der weise Hund
      { d: 1.1, place() { const s0 = L.pushaSpot || { x: L.TOWER.x + 120, z: L.TOWER.z, yaw: 0 }; tp(s0.x + Math.sin(s0.yaw) * 9, s0.z + Math.cos(s0.yaw) * 9); sky(16.5, 'klar'); }, cam(u) { const s0 = L.pushaSpot || { x: P.x, z: P.z, yaw: 0 }, fx = Math.sin(s0.yaw), fz = Math.cos(s0.yaw); return { x: s0.x + fx * (6.5 - u * 1.6) + fz * 1.5, y: 3.1, z: s0.z + fz * (6.5 - u * 1.6) - fx * 1.5, lx: s0.x, ly: 2.6, lz: s0.z }; } },
      // Dreamcore
      { id: 'dream', d: 1.6, place() { const I = (L.ISL || []).find((q) => q.id === 'dim') || L.DIM; tp(I.x + 20, I.z + 20, 1); }, cam(u) { const I = (L.ISL || []).find((q) => q.id === 'dim') || L.DIM; const a = 0.8 + u * 0.25; return { x: I.x + Math.sin(a) * 70, y: 22 + u * 6, z: I.z + Math.cos(a) * 70, lx: I.x, ly: 30, lz: I.z }; } },
      // Märchenwelt: Blick über das Dorf aufs Königsschloss (Beyza ausgeblendet)
      { d: 1.2, place() { try { L.fairyEnter && L.fairyEnter(); L.fairyBeyzaVis && L.fairyBeyzaVis(false); } catch (e) { /* egal */ } }, cam(u) { const S0 = L.FAIRY_LOC && L.FAIRY_LOC.schloss, tx = S0 ? S0.x : P.x, tz = S0 ? S0.z : P.z - 900, dx = tx - P.x, dz = tz - P.z, d = Math.hypot(dx, dz) || 1; const k = u / this.d, px = -dz / d, pz = dx / d; return { x: P.x - dx / d * 6 + px * (k - 0.5) * 6, y: (P.y || 0) + 2.2, z: P.z - dz / d * 6 + pz * (k - 0.5) * 6, lx: tx, ly: 40, lz: tz }; }, end() { L.fairyBeyzaVis && L.fairyBeyzaVis(true); } },
      // Ruslan mit Schild vor seinem Riesenbagger
      { id: 'rus', d: 2.3, place() { tp(SP.k[0], SP.k[1] - 40); sky(13.5, 'klar'); }, cam(u) { const k = u / this.d; return { x: SP.k[0] - 13 + k * 9, y: 1.8, z: SP.k[1] - 30 + k * 2, lx: SP.k[0] + 2 + k * 3, ly: 7.5, lz: SP.k[1] + 10 }; } },
      // Richard, Viktor und Daniel
      { d: 1.2, place() { tp(SP.o[0], SP.o[1] - 12); sky(18, 'klar'); }, cam(u) { return { x: SP.o[0] + 1 - u * 2, y: 1.8, z: SP.o[1] - 7 + u * 1.2, lx: SP.o[0], ly: 1.6, lz: SP.o[1] }; } },
      // Auge des Agamotto: Zeit anhalten
      { d: 1.3, place() { tpS('p'); sky(21, 'klar'); P.camYaw = 0; }, spawn() { ['viktor', 'daniel', 'marsianer', 'blockling'].forEach((k, i) => mon(k, P.x + Math.sin(i * 1.6) * 8, P.z + 6 + Math.cos(i * 1.6) * 4)); setTimeout(() => { try { P.hot[2] = { type: 'agamotto', count: 1, mag: 1 }; P.sel = 2; P.fireCd = 0; L.weaponFire(P.hot[2], L.ITEMS.agamotto); } catch (e) { /* egal */ } }, 200); }, cam(u) { return side(P.x, 1.5, P.z + 3, u / this.d, 8, 1.7, 5, 1); } },
      // Asgard: Heimdall schickt dich durch den Bifröst
      { d: 1.3, place() { const ob = L.ASGARD.obs || L.ASGARD; tp(ob.x + 4, ob.z + 4, L.ASGARD.y); sky(19, 'klar'); }, cam(u) { A0.bif.rotation.y += 0.1; const lift = Math.max(0, u - 0.5) * 20; P.y = L.ASGARD.y + lift; return { x: P.x + 24, y: L.ASGARD.y + 8 + lift * 0.6, z: P.z + 18, lx: P.x, ly: L.ASGARD.y + 3 + lift, lz: P.z }; }, end() { U.flash(1); } },
      // Backrooms
      { d: 1.0, place() { try { L.backEnter(0); } catch (e) { /* egal */ } P.camYaw = 0; }, cam(u) { return { x: P.x, y: 1.6, z: P.z - 2 + u * 1.5, lx: P.x + Math.sin(u) * 2, ly: 1.5, lz: P.z + 10 }; } },
      // NINA beschwört Walrosse
      { d: 1.2, place() { tpS('n'); sky(15.5, 'wolkig'); }, cam(u) { A0.nwal.forEach((w, i) => { w.root.position.y = Math.min(0, -8 + Math.max(0, u - i * 0.12) * 14); }); return { x: SP.n[0] + 14 - u / this.d * 10, y: 3.5, z: SP.n[1] + 95 - u / this.d * 3, lx: SP.n[0], ly: 9, lz: SP.n[1] + 40 }; }, id: 'nina' },
      // Richard entsteht (Ruslan-Walross-Film)
      { id: 'rich', d: 1.7, place() { tpS('r'); sky(13, 'klar'); }, cam() { const C = L.ruslanBoss && L.ruslanBoss.cam; return C && (C.x || C.y) ? C : { x: P.x, y: 30, z: P.z, lx: P.x, ly: 0, lz: P.z + 1 }; } },
      // Autos, E-Roller, fliegender E-Roller, teleportierender E-Roller
      { d: 1.6, place() { tpS('c'); sky(12, 'klar'); }, spawn() { if (!A0.car) { A0.car = veh('sportwagen', SP.c[0] - 6, SP.c[1], 0); A0.joy = veh('joyort10', SP.c[0], SP.c[1], 0); A0.joy6 = veh('joyort6e', SP.c[0] + 6, SP.c[1], 0); } }, cam(u) { const z0 = SP.c[1]; if (A0.car) { A0.car.z = z0 + u * 30; A0.car.rig.root.position.set(A0.car.x, 0, A0.car.z); } if (A0.joy) { A0.joy.z = z0 + u * 24; const y = Math.max(0, (u - 0.4) * 9); A0.joy.rig.root.position.set(A0.joy.x, y, A0.joy.z); } if (A0.joy6) { const tpd = u > 0.8 ? 18 : 0; A0.joy6.z = z0 + u * 22 + tpd; A0.joy6.rig.root.position.set(A0.joy6.x, 0, A0.joy6.z); if (u > 0.8 && !this.tpd) { this.tpd = true; U.flash(0.5); } } return { x: SP.c[0] + 13, y: 1.7, z: z0 - 6 + u * 20, lx: SP.c[0], ly: 2, lz: z0 + 8 + u * 22 }; } },
      // GROSSE MAMA: Suplex auf Bernhard
      { id: 'iva', d: 2.4, place() { tp(SP.r[0], SP.r[1] + 200); sky(12, 'klar'); }, cam() { const V = L._iva && L._iva(); return V && V.cam && (V.cam.x || V.cam.y) ? V.cam : { x: P.x, y: 300, z: P.z, lx: P.x, ly: 0, lz: P.z + 1 }; } },
      // Ich-Perspektive: Schnipp mit dem Ewigkeitshandschuh – Gegner zerfallen zu Staub
      { id: 'snap', d: 2.2, place() { tpS('p'); sky(17, 'klar'); P.camYaw = 0; P.sel = -1; this.sn = 0; A0.glove.g.visible = true; },
        spawn() { this.mons = []; ['viktor', 'daniel', 'marsianer', 'greifer', 'viktor'].forEach((k, i) => { const m = mon(k, P.x + (i - 2) * 4.5, P.z + 14 + (i % 2) * 5); if (m) { m.calmT = 99; this.mons.push(m); } }); },
        cam(u) {
          const G = A0.glove, cl = (v) => Math.max(0, Math.min(1, v)), sm = (v) => v * v * (3 - 2 * v);
          if (P.rig) P.rig.root.visible = false;
          const pos = new T.Vector3(P.x, (P.y || 0) + 1.65, P.z), look = new T.Vector3(P.x, (P.y || 0) + 1.45 + u * 0.05, P.z + 12);
          const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(pos, look, new T.Vector3(0, 1, 0)));
          const raise = sm(cl(u / 0.5)), pre = sm(cl((u - 0.5) / 0.35)), sn = cl((u - 0.9) / 0.07), after = cl((u - 1.0) / 0.4);
          const shake = 0;
          G.g.position.copy(new T.Vector3(0.22 - 0.18 * raise, -0.62 + 0.4 * raise - after * 0.02 - sn * 0.02, -0.56 + 0.02 * raise).applyQuaternion(q).add(pos)); G.g.scale.setScalar(1.3);
          G.g.quaternion.copy(q); G.g.rotateZ(0.55 - 0.45 * raise); G.g.rotateX(-0.55 + 0.1 * pre); G.g.rotateY(-0.15);
          G.fingers.forEach((f, i) => { const c = i === 1 ? -0.15 - 0.45 * pre - 1.1 * sn : i === 0 ? -0.1 - 0.15 * pre : -0.2 - 0.75 * pre; f[0].rotation.x = c; f[1].rotation.x = c * 0.9; f[2].rotation.x = c * 0.7; });
          G.th.rotation.z = 0.8 - 0.55 * pre + 0.25 * sn; G.th.rotation.x = -0.5 * pre; G.th2.rotation.z = -0.2 * pre;
          const glow = Math.min(1, pre * 0.6 + sn) * (1 - after * 0.6); G.light.intensity = glow * 3; G.stones.forEach((s) => { s.material.opacity = 0.15 + glow * 0.45; s.scale.setScalar(0.7 + glow * 0.35); });
          if (u >= 0.9 && !this.sn) { this.sn = u; try { L._gStone && L._gStone(6); } catch (e) { /* egal */ } U.flash(0.9); L.fovKick = 6;
            try { L.nz({ dur: 0.05, f: 4200, type: 'highpass', vol: 0.7 }); L.nz({ dur: 1.2, f: 200, fTo: 60, type: 'lowpass', vol: 0.5, delay: 0.05 }); } catch (e) { /* egal */ } }
          if (this.sn) { const k = (u - this.sn) / 1.0; (this.mons || []).forEach((m, i) => { if (!m.rig || !m.rig.root) return; const kk = k - i * 0.08; if (kk > 0 && kk < 1) { for (let n = 0; n < 3; n++) L.fx(L.pick(['#5a4a3a', '#7a6a58', '#3a3028', '#9a8a70']), m.x + (Math.random() - 0.5) * 1.2, 0.3 + Math.random() * 2 * (1 - kk), m.z + (Math.random() - 0.5) * 1.2, 1, 0.4, { vx: 2.5, vz: -1, up: 0.8, g: -0.1, size: 0.09, life: 1.6 }); m.rig.root.scale.y = Math.max(0.05, 1 - kk); m.calmT = 99; } if (kk >= 1) m.rig.root.visible = false; }); }
          return { x: pos.x, y: pos.y, z: pos.z, lx: look.x, ly: look.y, lz: look.z };
        }, end() { if (P.rig) P.rig.root.visible = true; if (P.rig && P.rig.head) P.rig.head.visible = true; A0.glove.g.visible = false; } },
      // Infinity Colossus: SMASH + Krater
      { id: 'smash', d: 1.8, place() { tpS('u'); sky(19.5, 'klar'); }, cam(u) { const O = L.omni, H2 = O && O.hulk; const cx = H2 && H2.cx ? H2.cx : omniXZ()[0], cz = H2 && H2.cz ? H2.cz : omniXZ()[1]; return { x: cx + 160 - u * 10, y: 25 + u * 40, z: cz + 110, lx: cx, ly: 20, lz: cz }; } },
      // POV vom Mond: die Erde zerbricht
      { d: 1.2, place() { tp(L.MOON.x - 260, L.MOON.z + 220); sky(22, 'klar'); }, spawn() { setTimeout(() => { try { const I = L._moonDbg && L._moonDbg.isl(); if (!I || !I.earth) return; const Ep = I.earth.position.clone(); I.earth.visible = false; if (I.atmo) I.atmo.visible = false; for (let k = 0; k < 20; k++) { const f = new T.Mesh(new T.DodecahedronGeometry(250 + Math.random() * 450), new T.MeshBasicMaterial({ color: k % 3 ? 0x2a6ac0 : 0x3a8a3a, fog: false })); f.position.copy(Ep); f.userData.v = new T.Vector3(L.rand(-1, 1), L.rand(-0.4, 1), L.rand(-1, 1)).multiplyScalar(2200); L.scene.add(f); props.push(f); A0.frags = (A0.frags || []).concat([f]); } U.flash(0.8); } catch (e) { /* egal */ } }, 250); },
        cam(u) { (A0.frags || []).forEach((f) => { f.position.addScaledVector(f.userData.v, 1 / 60); f.rotation.x += 0.05; }); return { x: P.x + 2, y: 1.7, z: P.z + 3, lx: P.x - 900, ly: 420, lz: P.z - 1100 }; } },
    ];
    // Zeitplan
    // Reihenfolge: Szenen vor dem Smash so dehnen/stauchen, dass Hand (Kill + 2,75 s) und Smash (Kill + 21,3 s) genau passen
    const ix = (id) => SH.findIndex((q) => q.id === id);
    { const H = SH.splice(ix('hand'), 1)[0]; let pos = ix('smash'), acc = 0; while (pos > 0 && acc + SH[pos - 1].d + H.d <= 18.6) { pos--; acc += SH[pos].d; } SH.splice(pos, 0, H); }
    { const h = ix('hand'), sm = ix('smash'); let gap = 0; for (let i = h; i < sm; i++) gap += SH[i].d; const need = 18.15, flex = SH.slice(h + 1, sm).filter((q) => !q.id); const per = (need - gap) / Math.max(1, flex.length); flex.forEach((q) => { q.d = Math.max(0.8, q.d + per); }); }
    // Weltwechsel (Märchenwelt, Mond, Dreamcore, Backrooms, Asgard): die ersten Bilder kurz verdecken, bis die Welt fertig aufgebaut ist
    SH.forEach((q) => { q.ownCam = /ASGARD|veh[(]|backEnter/.test(q.place.toString() + (q.spawn ? q.spawn.toString() : "")); q.dip = /fairyEnter|MOON|DIM|backEnter|ASGARD/.test(q.place.toString()); });
    const INTRO = 0.2; let tt = INTRO; SH.forEach((s) => { s.t = tt; tt += s.d; });
    const OUTRO = tt, END = OUTRO + 3.8;
    // Ereignisse, die zeitlich passen müssen: Koloss-Hand (Kill + 2,7–5,5 s), Smash (Kill + 21,3 s), Suplex (IVA-Start + 17,2–20,5 s), Richard (Ruslan-Start + 11,2 s)
    const iHand = ix('hand'), iSmash = ix('smash'), iIva = ix('iva'), iRich = ix('rich');
    const killAt = SH[iHand].t - 2.75, ivaAt = SH[iIva].t - 17.6, rusAt = SH[iRich].t - 11.0;
    const iSnap = ix('snap');
    const E = { outro: OUTRO, drop: SH[iSnap].t + 0.9, cuts: SH.map((s) => s.t), hits: [SH[iHand + 1].t + 0.2, SH[iHand + 1].t + 0.8, SH[iHand].t + 1.55, SH[iSnap].t + 0.9, SH[iSmash].t + 0.45], braams: [SH[iHand].t, SH[iSmash].t + 0.45] };
    // ---------- Vorladen ----------
    const prepList = SH.map((s) => s);
    let pi = 0, pcam = null;
    const shot = () => {
      L.shake = 0;
      if (!ready) return pcam || { x: P.x, y: 300, z: P.z, lx: P.x, ly: 0, lz: P.z + 1 };
      const t = performance.now() / 1000 - t0;
      // zeitkritische Hintergrund-Ereignisse
      if (!W.omni && t >= killAt - 1.2) { W.omni = true; try { if (!L.omni) L.spawnOmni(); const O = L.omni; if (O) { O.rise = 1; O.x = SP.u[0]; O.z = SP.u[1] + 70; if (O.rift) { L.scene.remove(O.rift); O.rift = null; } } } catch (e) { /* egal */ } }
      if (!W.kill && t >= killAt) { W.kill = true; try { if (L.omni && !L.omni.dead) { L._gauntletFiring = true; L.damageEnt(L.omni, 1e9, P.x, P.z, P); } } catch (e) { /* egal */ } L._gauntletFiring = false; }
      if (!W.iva && t >= ivaAt) { W.iva = true; try { L._ivaShow && L._ivaShow(); } catch (e) { /* egal */ } }
      if (!W.rus && t >= rusAt) { W.rus = true; try { const B = L.ruslanBoss; B.x = SP.r[0]; B.z = SP.r[1] + 30; B.yaw = 0; L._ruslanWalrus && L._ruslanWalrus(); } catch (e) { /* egal */ } }
      if (t < INTRO) return { x: SP.m[0], y: 300, z: SP.m[1], lx: SP.m[0], ly: 0, lz: SP.m[1] + 1 };
      if (t < OUTRO) {
        const i = SH.findIndex((s) => t >= s.t && t < s.t + s.d);
        if (i >= 0 && i !== cur) { if (cur >= 0 && SH[cur].end) { try { SH[cur].end(); } catch (e) { /* egal */ } } cur = i; SH[i].c0 = null; cleanScene(); U.dipIt(); U.whip(); if (SH[i].dip) { U.dip.style.transition = 'none'; U.dip.style.opacity = '1'; clearTimeout(U.dipT); U.dipT = setTimeout(() => { U.dip.style.transition = 'opacity .22s'; U.dip.style.opacity = '0'; }, 320); } if (i === 0) U.intro.innerHTML = ''; try { SH[i].place(); SH[i].ax = P.x; SH[i].az = P.z; if (SH[i].spawn) SH[i].spawn(); } catch (e) { /* egal */ } }
        if (cur >= 0 && SH[cur].ax !== undefined) { P.x = SH[cur].ax; P.z = SH[cur].az; P.vx = P.vz = 0; }
        try { return walk(SH[cur], t - SH[cur].t); } catch (e) { return { x: P.x, y: 20, z: P.z, lx: P.x, ly: 0, lz: P.z + 1 }; }
      }
      if (t < END) {
        // Outro: aus der Stadt herauszoomen
        if (!U.out) { U.out = true; if (cur >= 0 && SH[cur].end) { try { SH[cur].end(); } catch (e) { /* egal */ } } tp(0, 60); sky(17.8, 'klar'); U.dipIt(); setTimeout(() => { U.intro.innerHTML = '<div style="font:900 clamp(34px,7vw,90px) Impact,Arial Black;letter-spacing:3px;color:#fff;text-shadow:0 0 30px rgba(200,40,40,.8),0 4px 0 #000">VIKTORS APOKALYPSE</div><div style="font:900 clamp(18px,3.4vw,40px) Arial;color:#fff;margin-top:24px;text-shadow:0 0 22px rgba(200,40,40,.6),0 3px 0 #000">Dieses und weitere Spiele</div><div style="font:900 clamp(18px,3.4vw,40px) Arial;color:#fff;text-shadow:0 0 22px rgba(200,40,40,.6),0 3px 0 #000">🔗 in der Bio</div>'; }, 900); }
        const k = (t - OUTRO); return { x: 3 - k * 2.2, y: 1.8, z: 74 - k * 1.1, lx: 0, ly: 6, lz: 0 };
      }
      finish(true); return null;
    };
    let ready = false, t0 = 0, cur = -1, ended = false, out = null; L._t6SH = SH; L._t6time = () => (ready ? performance.now() / 1000 - t0 : -1); const AC = L.audio && L.audio.ctx;
    function finish(done) {
      if (ended) return; ended = true;
      try { if (out) out.gain.setTargetAtTime(0, AC.currentTime, 0.3); } catch (e) { /* egal */ }
      L.save.char = keep.char; L.save.gauntlet = keep.gaunt; L.mGodOn = false; L.mGodNoTag = false;  L.persist && L.persist();
      setTimeout(() => location.reload(), 900);
    }
    const keepCine = () => { if (ended) return; if (!L.cine || L.cine.tr5 !== true) L.cine = { t: 0, dur: 1e9, checked: true, tr5: true, shot }; L.cine.t = 0.5; requestAnimationFrame(keepCine); };
    keepCine();
    try { L.renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); U.intro.innerHTML = '<div style="font:700 22px Arial;color:#fff">Grafik wurde zurückgesetzt – lade neu, der Trailer bleibt verfügbar …</div>'; U.dip.style.opacity = '1'; finish(false); }, { once: true }); } catch (e) { /* egal */ }
    addEventListener('keydown', (e) => { if (e.code === 'Escape') finish(false); });
    // Vorladen: jede Szene einmal besuchen und rendern (Welten bauen, Shader kompilieren)
    const step = () => {
      if (ended) return;
      if (pi < prepList.length) {
        const s = prepList[pi]; try { s.place(); pcam = s.cam(0.5); } catch (e) { pcam = null; }
        U.bar.textContent = Math.round(pi / prepList.length * 100) + ' %'; pi++; setTimeout(step, 650); return;
      }
      // Monden/Asgard/Backrooms sind jetzt gebaut – Shader einmal komplett kompilieren
      try { L.renderer.compile(L.scene, L.camera); } catch (e) { /* egal */ }
      if (P.rig && P.rig.head) P.rig.head.visible = true; tp(SP.m[0], SP.m[1]); pcam = { x: SP.m[0], y: 300, z: SP.m[1], lx: SP.m[0], ly: 0, lz: SP.m[1] + 1 };
      U.prep.innerHTML = '<div style="font-size:30px">✅ Bereit!</div><div>Starte jetzt die Bildschirmaufnahme (Windows + Alt + R)</div><div style="font-size:18px;opacity:.75">… und dann hier klicken / tippen</div>';
      const tapGo = (e) => { if (e && e.cancelable) e.preventDefault(); U.prep.onclick && U.prep.onclick(); };
      U.prep.addEventListener('touchend', tapGo, { once: true, passive: false }); U.prep.addEventListener('pointerup', tapGo, { once: true });
      U.prep.onclick = () => {
        if (U.prepStarted) return; U.prepStarted = true;
        U.prep.remove(); U.dip.style.opacity = '1';
        U.intro.innerHTML = '<div id="t5a" style="font:600 clamp(14px,2.6vw,26px) Georgia,serif;letter-spacing:8px;color:#d8d0b8;opacity:0;transition:opacity .6s">MAXI D. STUDIO PRESENTS</div><div id="t5b" style="font:900 clamp(40px,9vw,110px) Impact,Arial Black;letter-spacing:4px;color:#e8e2cc;text-shadow:0 0 30px rgba(200,40,40,.6);opacity:0;transform:scale(1.25);transition:opacity .7s,transform 1.6s ease-out;margin-top:16px">VIKTORS APOKALYPSE</div>';
        setTimeout(() => { const a = U.intro.querySelector('#t5a'); if (a) a.style.opacity = 1; }, 50); setTimeout(() => { const a = U.intro.querySelector('#t5a'); if (a) a.style.opacity = 0; }, 1000); setTimeout(() => { const b = U.intro.querySelector('#t5b'); if (b) { b.style.opacity = 1; b.style.transform = 'scale(1)'; } }, 1100);
        const startMain = () => { try { L.initAudio && L.initAudio(); if (AC) out = music(AC, AC.currentTime + 0.05, E); } catch (e) { /* ohne Ton */ } U.intro.innerHTML = ''; t0 = performance.now() / 1000; ready = true; };
        ready = false; U.dip.style.opacity = '1'; U.intro.style.visibility = 'hidden'; let started = false;
        const go2 = () => { if (started) return; started = true; U.intro.style.visibility = ''; startMain(); };
        const masik = () => { if (L.playCatFilm) L.playCatFilm(go2, { from: 16.6, to: 23.8, z: 700 }); else go2(); };
        if (L.playIntro) { const iv0 = document.getElementById('introV'); if (iv0) iv0.remove(); L.playIntro(masik, 7.6); } else masik();
      };
    };
    setTimeout(step, 300);
  }
  // Easter Egg: eigenes kleines Menü „🎬 Trailer“ ganz unten im Hauptmenü (wie „Namen ändern“)
  function openMenu() {
    let d = document.getElementById('trlScr'); if (d) d.remove();
    d = document.createElement('div'); d.id = 'trlScr';
    d.style.cssText = 'position:fixed;inset:0;z-index:120;background:rgba(8,8,14,.96);color:#fff;font-family:Arial,sans-serif;display:flex;align-items:center;justify-content:center;padding:16px';
    d.innerHTML = '<div style="max-width:420px;width:100%;background:#16151f;border:1px solid #2c2a3a;border-radius:14px;padding:18px;text-align:center"><h2 style="margin:4px 0 6px;font-size:22px">🎬 Trailer</h2><div style="opacity:.7;font-size:13px;margin-bottom:16px">Der TikTok-Trailer von Viktors Apokalypse (ca. 1 Minute). Esc = abbrechen.</div><button id="trlPlay" style="padding:12px 18px;border-radius:10px;border:0;background:#e8c040;font-weight:800;font-size:16px;cursor:pointer;width:100%">▶ Trailer abspielen</button><button id="trlBack" style="margin-top:10px;padding:9px 14px;border-radius:10px;border:0;background:#444;color:#fff;font-weight:700;cursor:pointer;width:100%">Zurück</button></div>';
    document.body.appendChild(d);
    d.querySelector('#trlBack').onclick = () => d.remove();
    d.querySelector('#trlPlay').onclick = () => { d.remove(); start(); };
  }
  function addBtn() {
    return; // Trailer sind dauerhaft aus
    const c = document.getElementById('btnHelp'); if (!c || document.getElementById('btnTrlMenu')) return;
    const b = document.createElement('button'); b.className = 'btn'; b.id = 'btnTrlMenu'; b.textContent = '🎬 Trailer'; b.onclick = openMenu; c.after(b);
  }
  L.playTrailer6 = start;
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', () => setTimeout(addBtn, 1300)); else setTimeout(addBtn, 1300);
})();
