'use strict';
// WELTALL (Teil 1): Sternenkreuzer auf der Heimatinsel → echter Start im Spiel → freier Flug durchs All.
// Erde, Mond, 100 schwebende Inseln, Wurmloch-Paare (Tunnel im Spiel), Kometen, Alien-UFOs, Xel-Kreuzer,
// das schwarze Loch zum SPALT (Zeitsprung), 1000 eigene Universen (Kristalle im Spalt). Ego-Sicht (Cockpit) und Außenansicht (V).
// Teil 2 (space2.js): Laufen auf Inseln, Piraten-Dublone, Entern von Alien-Schiffen, DER ZEUGE.
(function () {
  const L = window.L, T = THREE, P = L.player;
  const SP = L.SPACE = { active: false, mode: null, uni: 0, view: 'third', t: 0 };
  const V3 = (x, y, z) => new T.Vector3(x, y, z);
  const R = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  function rng(seed) { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const basic = (c, o) => new T.MeshBasicMaterial(Object.assign({ color: c, fog: false }, o || {}));
  const std = (c, r, m, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r == null ? .6 : r, metalness: m || 0 }, o || {}));
  const save = L.save;
  if (!Array.isArray(save.ships)) save.ships = [{ kind: 'kreuzer', name: 'Sternenkreuzer' }];
  if (save.shipSel == null || !save.ships[save.shipSel]) save.shipSel = 0;
  if (!Array.isArray(save.spaceVisited)) save.spaceVisited = [];

  // ---------- Texturen ----------
  const TX = {};
  function canvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); return t; }
  TX.glow = canvas(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  TX.dot = canvas(32, 32, (g) => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.5, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });
  function skyTex(pal, seed) {
    const r = rng(seed);
    return canvas(2048, 1024, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, pal.sky[0]); gr.addColorStop(.5, pal.sky[1]); gr.addColorStop(1, pal.sky[2] || pal.sky[0]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      // Nebel
      for (let i = 0; i < 26; i++) { const x = r() * w, y = h * (.32 + r() * .36), rad = 60 + r() * 200, c = pal.neb[i % pal.neb.length]; const q = g.createRadialGradient(x, y, 0, x, y, rad); q.addColorStop(0, c); q.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = .18 + r() * .22; g.fillStyle = q; g.beginPath(); g.ellipse(x, y, rad * (1 + r()), rad * (.4 + r() * .5), r() * 3, 0, 6.283); g.fill(); }
      g.globalAlpha = 1;
      // Milchstraßen-Band
      for (let i = 0; i < 2400; i++) { const x = r() * w, y = h * .5 + Math.sin(x / w * 6.283 + seed) * h * .14 + (r() - .5) * (r() * h * .18); g.fillStyle = `rgba(255,255,255,${r() * .35})`; g.fillRect(x, y, 1, 1); }
      for (let i = 0; i < 3200 * pal.stars; i++) { const x = r() * w, y = r() * h, s = r() < .97 ? 1 : 2; g.fillStyle = r() < .2 ? pal.starTint : `rgba(255,255,255,${.3 + r() * .7})`; g.fillRect(x, y, s, s); }
    });
  }
  function planetTex(kind, cols, seed) {
    const r = rng(seed);
    return canvas(512, 256, (g, w, h) => {
      g.fillStyle = cols[0]; g.fillRect(0, 0, w, h);
      if (kind === 'gas' || kind === 'ring') { for (let y = 0; y < h; y += 2) { g.fillStyle = cols[(Math.floor(y / 14 + Math.sin(y * .07) * 2) % cols.length + cols.length) % cols.length]; g.globalAlpha = .55; g.fillRect(0, y, w, 2); } g.globalAlpha = 1; for (let i = 0; i < 6; i++) { g.fillStyle = cols[1]; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 30, 8 + r() * 10, 0, 0, 6.283); g.fill(); } }
      else { for (let i = 0; i < 60; i++) { g.fillStyle = cols[1 + (i % (cols.length - 1))]; g.globalAlpha = .3 + r() * .5; g.beginPath(); g.ellipse(r() * w, r() * h, 6 + r() * 60, 4 + r() * 30, r() * 3, 0, 6.283); g.fill(); } g.globalAlpha = 1; }
      if (kind === 'lava') { g.strokeStyle = '#ffb040'; g.lineWidth = 2; for (let i = 0; i < 40; i++) { g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - .5) * 40; y += (r() - .5) * 20; g.lineTo(x, y); } g.stroke(); } }
    });
  }
  function earthTex() {
    return canvas(1024, 512, (g, w, h) => {
      const r = rng(42); g.fillStyle = '#1b4f9a'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) { g.fillStyle = i % 3 ? '#3f8a3a' : '#6a9a42'; g.beginPath(); g.ellipse(r() * w, 70 + r() * 370, 30 + r() * 120, 20 + r() * 80, r() * 3, 0, 6.283); g.fill(); }
      g.fillStyle = '#c8b070'; for (let i = 0; i < 8; i++) { g.beginPath(); g.ellipse(r() * w, 150 + r() * 200, 20 + r() * 50, 15 + r() * 30, r() * 3, 0, 6.283); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 90; i++) { g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 90, 5 + r() * 14, r() * .5, 0, 6.283); g.fill(); }
      g.fillStyle = '#f4f8fc'; g.fillRect(0, 0, w, 26); g.fillRect(0, h - 26, w, 26);
    });
  }
  function label(text, col) {
    const t = L.textTex(text, 512, 72, 'rgba(0,0,0,0)', col || '#ffffff', 'bold 40px Arial');
    const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); s.scale.set(140, 20, 1); return s;
  }
  function glowSprite(col, size, op) { const s = new T.Sprite(new T.SpriteMaterial({ map: TX.glow, color: col, transparent: true, opacity: op == null ? .9 : op, blending: T.AdditiveBlending, depthWrite: false, fog: false })); s.scale.set(size, size, 1); return s; }

  // ---------- Szene ----------
  const scene = SP.scene = new T.Scene();
  const cam = SP.cam = new T.PerspectiveCamera(70, 1, .3, 400000); cam.rotation.order = 'YXZ';
  const amb = new T.AmbientLight(0x6070a0, .55); scene.add(amb);
  const sunL = new T.DirectionalLight(0xfff2e0, 1.15); sunL.position.set(.6, .4, .7); scene.add(sunL);
  const U = new T.Group(); scene.add(U); // Inhalt des aktuellen Universums
  let sky = null;

  // ---------- Partikel ----------
  const PN = 2400, pPos = new Float32Array(PN * 3), pCol = new Float32Array(PN * 3), pVel = new Float32Array(PN * 3), pLife = new Float32Array(PN), pMax = new Float32Array(PN), pBase = new Float32Array(PN * 3);
  const pGeo = new T.BufferGeometry(); pGeo.setAttribute('position', new T.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new T.BufferAttribute(pCol, 3));
  const pts = new T.Points(pGeo, new T.PointsMaterial({ size: 3, map: TX.dot, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: true, fog: false }));
  pts.frustumCulled = false; scene.add(pts); let pHead = 0;
  for (let i = 0; i < PN; i++) pPos[i * 3 + 1] = -1e7;
  const tc = new T.Color();
  function emit(p, v, col, life, spread) {
    const i = pHead; pHead = (pHead + 1) % PN; const o = i * 3; spread = spread || 0;
    pPos[o] = p.x; pPos[o + 1] = p.y; pPos[o + 2] = p.z; pVel[o] = v.x + R(-spread, spread); pVel[o + 1] = v.y + R(-spread, spread); pVel[o + 2] = v.z + R(-spread, spread);
    tc.set(col); pBase[o] = tc.r; pBase[o + 1] = tc.g; pBase[o + 2] = tc.b; pLife[i] = pMax[i] = life;
  }
  SP.emit = emit;
  function boom(p, size, col) { for (let k = 0; k < 40 + size * 6; k++) emit(p, V3(R(-1, 1), R(-1, 1), R(-1, 1)).normalize().multiplyScalar(R(.2, 1) * size * 12), k % 3 ? (col || '#ffa040') : '#ffffff', R(.5, 1.4)); if (L.snd && L.snd.explosion) L.snd.explosion(); }
  SP.boom = boom;
  function updateParticles(dt) {
    for (let i = 0; i < PN; i++) { if (pLife[i] <= 0) continue; pLife[i] -= dt; const o = i * 3, k = Math.max(0, pLife[i] / pMax[i]); pPos[o] += pVel[o] * dt; pPos[o + 1] += pVel[o + 1] * dt; pPos[o + 2] += pVel[o + 2] * dt; pVel[o] *= .985; pVel[o + 1] *= .985; pVel[o + 2] *= .985; pCol[o] = pBase[o] * k; pCol[o + 1] = pBase[o + 1] * k; pCol[o + 2] = pBase[o + 2] * k; if (pLife[i] <= 0) pPos[o + 1] = -1e7; }
    pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
  }

  // ---------- Raumschiffe ----------
  const SHIPS = {
    kreuzer: { name: 'Sternenkreuzer', hull: 140, speed: 240, boost: 560, laser: { dmg: 24, rate: .11, col: 0x40e8ff } },
    xel: { name: 'Erbeuteter Xel-Kreuzer', hull: 260, speed: 280, boost: 640, laser: { dmg: 36, rate: .09, col: 0x9aff50 } }
  };
  SP.SHIPS = SHIPS;
  function buildKreuzer(c1, c2) {
    const g = new T.Group(), hull = std(c1 || 0xe8ecf2, .35, .55), dark = std(c2 || 0x1e2838, .4, .6), glass = std(0x60c8ff, .05, .3, { transparent: true, opacity: .75, emissive: 0x0a3050 }), glowM = basic(0x60e0ff);
    const body = new T.Mesh(new T.CylinderGeometry(1.1, 1.6, 9, 14), hull); body.rotation.x = Math.PI / 2; g.add(body);
    const nose = new T.Mesh(new T.ConeGeometry(1.1, 4.5, 14), hull); nose.rotation.x = -Math.PI / 2; nose.position.z = -6.7; g.add(nose);
    const can = new T.Mesh(new T.SphereGeometry(.95, 16, 10, 0, 6.283, 0, Math.PI / 2), glass); can.scale.set(1, .8, 2.2); can.position.set(0, .7, -2.8); g.add(can);
    for (const s of [-1, 1]) {
      const w = new T.Mesh(new T.BoxGeometry(6, .22, 3.2), hull); w.position.set(s * 3.6, -.2, 1.6); w.rotation.y = s * -.35; w.rotation.z = s * -.08; g.add(w);
      const tip = new T.Mesh(new T.BoxGeometry(.3, 1.6, 2.6), dark); tip.position.set(s * 6.4, .4, 2.6); g.add(tip);
      const gun = new T.Mesh(new T.CylinderGeometry(.12, .12, 2.4, 8), dark); gun.rotation.x = Math.PI / 2; gun.position.set(s * 6.4, -.3, .8); g.add(gun);
      const eng = new T.Mesh(new T.CylinderGeometry(.7, .8, 3, 12), dark); eng.rotation.x = Math.PI / 2; eng.position.set(s * 1.9, -.1, 3.6); g.add(eng);
      const gl = new T.Mesh(new T.CircleGeometry(.62, 16), glowM); gl.position.set(s * 1.9, -.1, 5.12); g.add(gl);
      const stripe = new T.Mesh(new T.BoxGeometry(.08, .1, 7), basic(0xff3a5a)); stripe.position.set(s * 1.25, .45, 0); g.add(stripe);
    }
    const fin = new T.Mesh(new T.BoxGeometry(.25, 2.4, 3), hull); fin.position.set(0, 1.6, 3.2); fin.rotation.x = -.35; g.add(fin);
    g.userData.engines = [V3(-1.9, -.1, 5.3), V3(1.9, -.1, 5.3)]; g.userData.guns = [V3(-6.4, -.3, -.6), V3(6.4, -.3, -.6)]; g.userData.len = 14;
    return g;
  }
  function buildXel(col) {
    const g = new T.Group(), m = std(col || 0x3a5a3a, .4, .5), gl = basic(0x9aff50), dk = std(0x10180f, .5, .4);
    const body = new T.Mesh(new T.SphereGeometry(3, 18, 12), m); body.scale.set(1.2, .5, 2.4); g.add(body);
    const ridge = new T.Mesh(new T.ConeGeometry(1.2, 9, 6), dk); ridge.rotation.x = -Math.PI / 2; ridge.position.set(0, .8, -3); g.add(ridge);
    for (const s of [-1, 1]) { const arm = new T.Mesh(new T.BoxGeometry(5, .4, 1.6), m); arm.position.set(s * 4.2, 0, 1); arm.rotation.y = s * .5; g.add(arm); const claw = new T.Mesh(new T.ConeGeometry(.7, 4, 8), dk); claw.rotation.x = -Math.PI / 2; claw.position.set(s * 6.2, 0, -1.2); g.add(claw); const eye = new T.Mesh(new T.SphereGeometry(.35, 8, 6), gl); eye.position.set(s * 1.2, .6, -6.4); g.add(eye); }
    const core = new T.Mesh(new T.SphereGeometry(.9, 12, 8), gl); core.position.set(0, 0, 6.6); g.add(core);
    g.userData.engines = [V3(0, 0, 7)]; g.userData.guns = [V3(-6.2, 0, -3.2), V3(6.2, 0, -3.2)]; g.userData.len = 16;
    return g;
  }
  SP.buildKreuzer = buildKreuzer; SP.buildXel = buildXel;
  const curShip = () => save.ships[save.shipSel] || save.ships[0];
  const shipDef = () => SHIPS[curShip().kind] || SHIPS.kreuzer;
  function padModel() { const m = buildCur(); if (curShip().kind === 'mega') m.scale.setScalar(.02); return m; }
  function buildCur() { const s = curShip(); return s.kind === 'mega' && SP.buildMega ? SP.buildMega(s.col, true) : s.kind === 'xel' ? buildXel(s.col) : buildKreuzer(); }

  // ---------- Schiffzustand ----------
  const ship = SP.ship = { pos: V3(0, 0, 0), q: new T.Quaternion(), vel: V3(0, 0, 0), spd: 0, hull: 140, shield: 60, fireCd: 0, boost: 0, mesh: null, inv: 0, roll: 0 };
  const fwd = new T.Vector3(), up = new T.Vector3(), right = new T.Vector3();
  function axes() { fwd.set(0, 0, -1).applyQuaternion(ship.q); up.set(0, 1, 0).applyQuaternion(ship.q); right.set(1, 0, 0).applyQuaternion(ship.q); }
  SP.axes = () => { axes(); return { fwd, up, right }; };

  // ---------- Cockpit (Ego-Sicht) ----------
  const cockpit = new T.Group(); cam.add(cockpit); scene.add(cam);
  (function () {
    const frame = std(0x2a3240, .5, .6), dash = std(0x161b24, .7, .3);
    const d = new T.Mesh(new T.BoxGeometry(2.4, .5, .9), dash); d.position.set(0, -.78, -1.1); d.rotation.x = -.35; cockpit.add(d);
    for (const s of [-1, 1]) { const p = new T.Mesh(new T.BoxGeometry(.06, 1.8, .06), frame); p.position.set(s * .95, -.05, -1.15); p.rotation.z = s * .38; cockpit.add(p); }
    const top = new T.Mesh(new T.BoxGeometry(1.4, .06, .06), frame); top.position.set(0, .72, -1.2); cockpit.add(top);
    const mid = new T.Mesh(new T.BoxGeometry(.05, .05, 1.2), frame); mid.position.set(0, .7, -.7); cockpit.add(mid);
    const scr = canvas(256, 96, () => {}); scr.needsUpdate = true;
    const sc = new T.Mesh(new T.PlaneGeometry(.9, .34), new T.MeshBasicMaterial({ map: scr, transparent: true })); sc.position.set(0, -.56, -.9); sc.rotation.x = -.35; cockpit.add(sc);
    SP.cockScreen = scr;
    for (const [x, c] of [[-.7, 0xff4060], [-.55, 0x40ff80], [.55, 0xffd040], [.7, 0x40c0ff]]) { const b = new T.Mesh(new T.CircleGeometry(.035, 10), basic(c)); b.position.set(x, -.6, -.86); b.rotation.x = -.35; cockpit.add(b); }
    const stick = new T.Mesh(new T.CylinderGeometry(.03, .04, .35, 8), frame); stick.position.set(.28, -.82, -.62); stick.rotation.x = .4; cockpit.add(stick); SP.stick = stick;
  })();
  cockpit.visible = false;
  function drawScreen() {
    const c = SP.cockScreen.image, g = c.getContext('2d'); g.clearRect(0, 0, 256, 96); g.fillStyle = 'rgba(10,30,50,.85)'; g.fillRect(0, 0, 256, 96);
    g.fillStyle = '#60e0ff'; g.font = 'bold 22px monospace'; g.fillText(Math.round(ship.spd * 3.6) + ' km/h', 10, 30);
    g.fillStyle = '#ff5a6a'; g.fillRect(10, 44, 236 * clamp(ship.hull / shipDef().hull, 0, 1), 12); g.fillStyle = '#60c0ff'; g.fillRect(10, 62, 236 * clamp(ship.shield / 60, 0, 1), 8);
    g.fillStyle = '#ffd040'; g.font = '14px monospace'; g.fillText(SP.uniName || '', 10, 90); SP.cockScreen.needsUpdate = true;
  }

  // ---------- Universen ----------
  const SYL = ['ka', 'lor', 'vin', 'zar', 'mu', 'thel', 'or', 'ix', 'quen', 'dra', 'sil', 'nok', 'pha', 'rii', 'gul', 've', 'oss', 'tan', 'ely', 'bru', 'xa', 'mir', 'zu', 'ark'];
  const EPI = { quallen: 'der Leuchtquallen', kristall: 'der Kristallwälder', ringe: 'der goldenen Ringe', wuerfel: 'der Schwebewürfel', regenbogen: 'des Regenbogenstroms', staub: 'der Sternenstürme', wale: 'der Weltraumwale', uhr: 'der Uhrwerke', meteore: 'des Feuerregens', faeden: 'der Lichtfäden', spiegel: 'der Spiegelsonne', blasen: 'der Seifenblasen', pilze: 'der Riesenpilze', tentakel: 'der Tiefen-Tentakel', ruinen: 'der schwebenden Tempel', augen: 'der tausend Augen', baeume: 'der Himmelsbäume', pyramiden: 'der Neon-Pyramiden', gitter: 'des endlosen Gitters', eis: 'der Eisnadeln', schlangen: 'der Sternenschlangen', nebelsaeulen: 'der Nebelsäulen' };
  const FEATS = Object.keys(EPI);
  function hsl(h, s, l) { return `hsl(${((h % 360) + 360) % 360},${s}%,${l}%)`; }
  function uniParams(n) {
    if (n === 0) return { name: 'Heimat-Universum', sky: ['#02030a', '#070a1c', '#020309'], neb: ['#3a2a8a', '#1a4a8a', '#7a2a6a'], stars: 1, starTint: '#ffe8c0', sun: [0xfff2d8], feats: [], fog: 0 };
    if (n === 'rift') return { name: 'Der Spalt', sky: ['#12001e', '#2a0a3a', '#001a24'], neb: ['#a020ff', '#00e0c0', '#ff2a8a'], stars: .6, starTint: '#c0a0ff', sun: [0xb080ff], feats: ['faeden'], fog: 0 };
    const r = rng(n * 7919 + 13), h = r() * 360, h2 = h + 60 + r() * 180;
    const name = (SYL[Math.floor(r() * SYL.length)] + SYL[Math.floor(r() * SYL.length)] + (r() < .5 ? SYL[Math.floor(r() * SYL.length)] : '')).replace(/^./, (c) => c.toUpperCase());
    const feats = []; const nf = 1 + Math.floor(r() * 3); while (feats.length < nf) { const f = FEATS[Math.floor(r() * FEATS.length)]; if (!feats.includes(f)) feats.push(f); }
    const dark = r() < .7;
    const ns = r() < .15 ? 0 : 1 + Math.floor(r() * 3);
    return {
      name: name + ' ' + EPI[feats[0]], sky: dark ? [hsl(h, 60, 4 + r() * 6), hsl(h2, 50, 8 + r() * 10), hsl(h, 40, 3)] : [hsl(h, 55, 14 + r() * 12), hsl(h2, 60, 24 + r() * 14), hsl(h, 50, 9)],
      neb: [hsl(h, 80, 50), hsl(h2, 80, 55), hsl(h + 120, 70, 50)], stars: dark ? .6 + r() * 1.2 : .25, starTint: hsl(h2, 90, 80),
      sun: Array.from({ length: ns }, (_, i) => new T.Color(hsl(h + i * 90 + r() * 40, 90, 70)).getHex()), feats, fog: r() < .3 ? .3 + r() * .5 : 0,
      planets: 1 + Math.floor(r() * 5), h, h2, seed: n, islands: 6 + Math.floor(r() * 5)
    };
  }
  SP.uniParams = uniParams;
  SP.UNI_N = 1000;

  // Gemeinsame Listen des aktuellen Universums
  const W = SP.W = { planets: [], islands: [], holes: [], comets: [], ufos: [], xels: [], bolts: [], feats: [], rift: null, earth: null, moon: null, spalt: null, back: null };
  function clearU() {
    while (U.children.length) { const o = U.children[0]; U.remove(o); o.traverse((q) => { if (q.geometry) q.geometry.dispose(); }); }
    for (const k of ['planets', 'islands', 'holes', 'comets', 'ufos', 'xels', 'feats']) W[k].length = 0;
    W.earth = W.moon = W.spalt = W.back = W.rift = null;
    if (SP.onClearU) SP.onClearU();
  }
  function setSky(pal, seed) {
    if (sky) { scene.remove(sky); sky.material.map.dispose(); }
    sky = new T.Mesh(new T.SphereGeometry(300000, 32, 16), new T.MeshBasicMaterial({ map: skyTex(pal, seed), side: T.BackSide, fog: false, depthWrite: false })); sky.renderOrder = -10; scene.add(sky);
    scene.fog = pal.fog ? new T.FogExp2(new T.Color(pal.neb[0]).multiplyScalar(.35), pal.fog * .00012) : null;
  }
  function planet(kind, rad, pos, cols, seed, ring) {
    const g = new T.Group(); g.position.copy(pos);
    let geo = new T.SphereGeometry(rad, 48, 32);
    if (kind === 'wuerfel') geo = new T.BoxGeometry(rad * 1.6, rad * 1.6, rad * 1.6, 4, 4, 4);
    if (kind === 'torus') geo = new T.TorusGeometry(rad, rad * .35, 24, 64);
    if (kind === 'kristall') geo = new T.IcosahedronGeometry(rad, 1);
    const mat = kind === 'kristall' ? std(cols[0], .1, .4, { emissive: new T.Color(cols[1]).multiplyScalar(.25), flatShading: true }) : new T.MeshStandardMaterial({ map: planetTex(kind, cols, seed), roughness: .9, emissive: kind === 'lava' ? 0x401000 : 0 });
    const m = new T.Mesh(geo, mat); g.add(m);
    if (kind !== 'wuerfel' && kind !== 'torus') { const at = glowSprite(new T.Color(cols[1]), rad * 2.7, .35); g.add(at); }
    if (ring || kind === 'ring') { const rg = new T.Mesh(new T.RingGeometry(rad * 1.4, rad * 2.3, 96), new T.MeshBasicMaterial({ color: cols[2] || cols[1], transparent: true, opacity: .55, side: T.DoubleSide, fog: false })); rg.rotation.x = Math.PI / 2 - .35; g.add(rg); }
    U.add(g); const P0 = { g, mesh: m, pos, rad: kind === 'torus' ? rad * 1.35 : rad, kind, spin: R(.005, .03) }; W.planets.push(P0); return P0;
  }

  // ---------- Schwebende Inseln (Fernansicht instanziert, nah ausführlich in space2) ----------
  const STYLES = [
    { n: 'Grasinsel', top: '#4a9a3a', rock: '#6a5a4a', deco: 'baum' }, { n: 'Schneeinsel', top: '#eef4fa', rock: '#7a8aa0', deco: 'tanne' },
    { n: 'Wüsteninsel', top: '#d8b868', rock: '#a0703a', deco: 'kaktus' }, { n: 'Kristallinsel', top: '#7ad8f0', rock: '#3a4a7a', deco: 'kristall' },
    { n: 'Lavainsel', top: '#3a2420', rock: '#2a1a18', deco: 'lava' }, { n: 'Pilzinsel', top: '#8a4aa0', rock: '#4a3a5a', deco: 'pilz' },
    { n: 'Bonbon-Insel', top: '#ff9ad0', rock: '#a06a8a', deco: 'bonbon' }, { n: 'Ruineninsel', top: '#7a8a6a', rock: '#5a5a5a', deco: 'ruine' }
  ];
  SP.STYLES = STYLES;
  let islFar = null;
  function islandGeo() {
    // Oberseite flach (y=0), Unterseite zerklüftet nach unten
    const seg = 18, rings = 5, pos = [], col = [], idx = [];
    pos.push(0, 0, 0); col.push(1, 1, 1);
    for (let i = 0; i < seg; i++) { const a = i / seg * 6.283; pos.push(Math.cos(a), 0, Math.sin(a)); col.push(1, 1, 1); }
    for (let i = 0; i < seg; i++) idx.push(0, 1 + ((i + 1) % seg), 1 + i);
    let prev = 1, rr = rng(5);
    for (let r = 1; r <= rings; r++) {
      const st = pos.length / 3, k = r / rings, rad = 1 - k * .95, y = -k * 1.6;
      for (let i = 0; i < seg; i++) { const a = i / seg * 6.283, j = 1 + (rr() - .5) * .25; pos.push(Math.cos(a) * rad * j, y + (rr() - .5) * .15, Math.sin(a) * rad * j); col.push(.55, .5, .45); }
      for (let i = 0; i < seg; i++) { const a = prev + i, b = prev + (i + 1) % seg, c = st + i, d = st + (i + 1) % seg; idx.push(a, b, c, b, d, c); }
      prev = st;
    }
    const tip = pos.length / 3; pos.push(0, -1.9, 0); col.push(.5, .45, .4);
    for (let i = 0; i < seg; i++) idx.push(prev + i, prev + (i + 1) % seg, tip);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  SP.islandGeo = islandGeo;
  function makeIslands(n, seed, area, center, palH) {
    const r = rng(seed), list = [];
    for (let i = 0; i < n; i++) {
      let p; for (let k = 0; k < 30; k++) { p = V3(center.x + (r() - .5) * area, center.y + (r() - .5) * area * .25, center.z + (r() - .5) * area); if (p.length() > 2600 && !list.some((q) => q.pos.distanceTo(p) < 900)) break; }
      const st = palH == null ? STYLES[Math.floor(r() * STYLES.length)] : Object.assign({}, STYLES[Math.floor(r() * STYLES.length)], { top: hsl(palH + r() * 80, 55, 45), rock: hsl(palH + 180, 20, 30) });
      list.push({ id: i, pos: p, R: 90 + r() * 170, style: st, seed: seed * 1000 + i, built: null });
    }
    islFar = new T.InstancedMesh(islandGeo(), new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, flatShading: true }), list.length);
    const o = new T.Object3D(), c = new T.Color();
    list.forEach((I, i) => { o.position.copy(I.pos); o.scale.set(I.R, I.R * .8, I.R); o.rotation.set(0, I.seed % 6, 0); o.updateMatrix(); islFar.setMatrixAt(i, o.matrix); islFar.setColorAt(i, c.set(I.style.top)); });
    islFar.instanceMatrix.needsUpdate = true; if (islFar.instanceColor) islFar.instanceColor.needsUpdate = true; U.add(islFar);
    W.islands.push(...list); SP.islFar = islFar;
  }

  // ---------- Wurmlöcher & schwarzes Loch ----------
  const swirlMat = (c1, c2) => new T.ShaderMaterial({
    uniforms: { t: { value: 0 }, c1: { value: new T.Color(c1) }, c2: { value: new T.Color(c2) } }, transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform float t; uniform vec3 c1; uniform vec3 c2; varying vec2 vU; void main(){ vec2 p = vU*2.0-1.0; float r = length(p); if(r>1.0) discard; float a = atan(p.y,p.x); float s = sin(a*5.0 + r*14.0 - t*4.0)*0.5+0.5; vec3 c = mix(c1, c2, s) * (1.3 - r); float hole = smoothstep(0.0, 0.35, r); gl_FragColor = vec4(c * hole + vec3(1.0)*(1.0-hole)*0.9, (1.0 - r*r) * 0.95); }'
  });
  function wormhole(pos, c1, c2, partner, label0) {
    const g = new T.Group(); g.position.copy(pos);
    const ring = new T.Mesh(new T.TorusGeometry(70, 7, 12, 48), std(0x202838, .3, .8, { emissive: new T.Color(c1).multiplyScalar(.6) })); g.add(ring);
    const disc = new T.Mesh(new T.CircleGeometry(66, 48), swirlMat(c1, c2)); g.add(disc);
    g.add(glowSprite(new T.Color(c1), 420, .45));
    if (label0) { const lb = label(label0, '#c0f0ff'); lb.position.y = 110; g.add(lb); }
    g.lookAt(0, 0, 0); U.add(g);
    const H = { g, disc, pos, partner, r: 66, c1 }; W.holes.push(H); return H;
  }
  function blackHole(pos) {
    const g = new T.Group(); g.position.copy(pos);
    g.add(new T.Mesh(new T.SphereGeometry(160, 32, 20), basic(0x000000)));
    const disk = new T.Mesh(new T.RingGeometry(190, 620, 96, 1), new T.ShaderMaterial({
      uniforms: { t: { value: 0 } }, transparent: true, depthWrite: false, side: T.DoubleSide,
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform float t; varying vec3 vP; void main(){ float r = length(vP.xy); float a = atan(vP.y,vP.x); float k = 1.0 - (r-190.0)/430.0; float s = sin(a*7.0 - t*3.0 + r*0.03)*0.5+0.5; vec3 c = mix(vec3(1.0,0.45,0.1), vec3(1.0,0.95,0.7), s*k); gl_FragColor = vec4(c, k*k*(0.6+0.4*s)); }'
    }));
    disk.rotation.x = Math.PI / 2 - .3; g.add(disk);
    g.add(glowSprite(0xffa040, 1500, .35));
    const lb = label('★ DER SPALT ★', '#ffd060'); lb.scale.set(500, 72, 1); lb.position.y = 700; g.add(lb);
    U.add(g); W.spalt = { g, disk, pos, r: 230 };
  }

  // ---------- Universum bauen ----------
  function buildUniverse(n) {
    clearU(); SP.uni = n; const p = uniParams(n); SP.uniName = n === 0 ? p.name : n === 'rift' ? p.name : 'Universum ' + n + ' · ' + p.name;
    setSky(p, n === 0 ? 1 : n === 'rift' ? 777 : n);
    // Sonnen
    const suns = p.sun.length ? p.sun : [];
    suns.forEach((c, i) => { const d = V3(.6 - i * .9, .35 + i * .2, .7 - i * .5).normalize(); const s = new T.Mesh(new T.SphereGeometry(2600, 24, 16), basic(c)); s.position.copy(d).multiplyScalar(120000); U.add(s); const gl = glowSprite(c, 26000, .8); gl.position.copy(s.position); U.add(gl); if (i === 0) { sunL.position.copy(d); sunL.color.set(c); } });
    sunL.intensity = suns.length ? 1.15 : .35; amb.intensity = suns.length ? .5 : .9;
    if (n === 0) {
      const e = new T.Group(); const em = new T.Mesh(new T.SphereGeometry(900, 64, 40), new T.MeshStandardMaterial({ map: earthTex(), roughness: .85 })); e.add(em);
      const atm = new T.Mesh(new T.SphereGeometry(960, 48, 32), new T.MeshBasicMaterial({ color: 0x5aa8ff, transparent: true, opacity: .18, side: T.BackSide, fog: false })); e.add(atm);
      e.add(glowSprite(0x6ab0ff, 2600, .35)); const lb = label('🌍 ERDE – hier landen', '#9ad0ff'); lb.scale.set(420, 60, 1); lb.position.y = 1150; e.add(lb);
      U.add(e); W.earth = { g: e, mesh: em, pos: V3(0, 0, 0), rad: 900 };
      const mo = planet('fels', 260, V3(9000, 700, -5200), ['#9a9a9e', '#7a7a80', '#bcbcc0'], 5); const ml = label('🌕 MOND – landen mit E', '#e0e0e0'); ml.scale.set(360, 52, 1); ml.position.y = 420; mo.g.add(ml); W.moon = mo;
      planet('ring', 1800, V3(-38000, 3000, -26000), ['#d8b878', '#b88a50', '#f0e0c0'], 9, true);
      planet('gas', 1200, V3(30000, -4000, 30000), ['#5a7ad8', '#8aa8f0', '#3a5ab0'], 10);
      planet('lava', 700, V3(-20000, -1500, 34000), ['#3a1a10', '#ff6a20', '#a02a10'], 11);
      makeIslands(400, 4242, 130000, V3(0, 0, 0), null);
      const WC = [['#40e0ff', '#a040ff'], ['#ff40a0', '#ffd040'], ['#40ff90', '#4060ff'], ['#ffa040', '#ff2050'], ['#a0ff40', '#20c0ff'], ['#ffffff', '#8040ff']];
      const r = rng(77);
      for (let i = 0; i < 6; i++) { const a = V3((r() - .5) * 40000, (r() - .5) * 6000, (r() - .5) * 40000), b = V3((r() - .5) * 40000, (r() - .5) * 6000, (r() - .5) * 40000); if (a.length() < 4000) a.setLength(5000); if (b.length() < 4000) b.setLength(6000); const A = wormhole(a, WC[i][0], WC[i][1], null, 'Wurmloch ' + (i + 1) + 'A'), B = wormhole(b, WC[i][1], WC[i][0], A, 'Wurmloch ' + (i + 1) + 'B'); A.partner = B; }
      blackHole(V3(-24000, 2500, 21000));
    } else if (n !== 'rift') {
      const r = rng(p.seed * 31 + 7), KINDS = ['fels', 'gas', 'eis', 'lava', 'ring', 'kristall', 'wuerfel', 'ozean', 'torus'];
      for (let i = 0; i < p.planets; i++) { const k = KINDS[Math.floor(r() * KINDS.length)], d = V3((r() - .5), (r() - .5) * .5, (r() - .5)).normalize().multiplyScalar(6000 + r() * 30000); planet(k, 400 + r() * 2400, d, [hsl(p.h + r() * 120, 60, 40), hsl(p.h2 + r() * 60, 70, 60), hsl(p.h + 180, 50, 70)], p.seed * 10 + i, r() < .25); }
      makeIslands(p.islands * 3, p.seed * 13 + 1, 60000, V3(0, 0, 0), p.h);
      const back = wormhole(V3(0, 300, -1400), '#ffffff', hsl(p.h, 90, 60), null, '⟲ HEIMWEG (Heimat-Universum)'); back.home = true; W.back = back;
      if (SP.buildFeatures) SP.buildFeatures(p);
    }
    if (n === 'rift' && SP.buildRift) SP.buildRift();
    if (SP.onBuildU) SP.onBuildU(n, p);
    SP.msg((n === 0 ? '🌌 ' : '✨ ') + SP.uniName, 4000);
    if (n !== 0 && n !== 'rift') { save.uniSeen = save.uniSeen || []; if (!save.uniSeen.includes(n)) { save.uniSeen.push(n); L.persist(); } }
  }
  SP.buildUniverse = buildUniverse;

  // ---------- Laser ----------
  const boltGeo = new T.BoxGeometry(.35, .35, 9);
  function fireBolt(pos, dir, spd, col, dmg, mine, size) {
    const m = new T.Mesh(boltGeo, new T.MeshBasicMaterial({ color: col, transparent: true, opacity: .95, blending: T.AdditiveBlending, fog: false, depthWrite: false }));
    m.position.copy(pos); m.lookAt(pos.clone().add(dir)); if (size) m.scale.set(size, size, size * .6); scene.add(m);
    W.bolts.push({ m, pos: pos.clone(), dir: dir.clone().normalize(), spd, dmg, mine, life: mine ? 1.6 : 3.5, r: mine ? 3 : 6 * (size || 1) });
  }
  SP.fireBolt = fireBolt;
  const tv = new T.Vector3(), tv2 = new T.Vector3();
  // Treffer-Ziele kommen aus beiden Teilen: { pos, r, hit(dmg, bolt) }
  SP.targets = [];
  function updateBolts(dt) {
    for (let i = W.bolts.length - 1; i >= 0; i--) {
      const b = W.bolts[i]; b.life -= dt; const step = b.spd * dt; b.pos.addScaledVector(b.dir, step); b.m.position.copy(b.pos);
      let hit = false;
      if (b.mine) {
        for (const tg of SP.targets) { if (!tg.alive || !tg.alive()) continue; const tp = tg.pos(); if (tv.subVectors(tp, b.pos).length() < tg.r + step) { tg.hit(b.dmg, b); hit = true; break; } }
        if (!hit) for (const c of W.comets) if (c.pos.distanceTo(b.pos) < c.r + 4) { c.hp -= b.dmg; hit = true; if (c.hp <= 0) { boom(c.pos, 6, '#a0e0ff'); c.dead = true; } break; }
      } else if (!b.vis && SP.mode === 'fly' && b.pos.distanceTo(ship.pos) < 9) { damage(b.dmg, 'Von einem Alien-Laser getroffen'); hit = true; }
      if (b.vis && !b.mine) hit = false;
      if (hit) emit(b.pos, V3(0, 0, 0), b.mine ? '#a0f0ff' : '#a0ff60', .3, 20);
      if (hit || b.life <= 0) { scene.remove(b.m); b.m.material.dispose(); W.bolts.splice(i, 1); }
    }
  }

  // ---------- Kometen ----------
  function spawnComet() {
    axes();
    const base = ship.pos.clone().addScaledVector(fwd, R(1500, 3500)).add(V3(R(-1200, 1200), R(-500, 500), R(-1200, 1200)));
    const dir = V3(R(-1, 1), R(-.3, .3), R(-1, 1)).normalize(); const start = base.clone().addScaledVector(dir, -R(1500, 2500));
    const r = R(14, 40), g = new T.Group();
    const rock = new T.Mesh(new T.IcosahedronGeometry(r, 1), std(0x9ab0c8, .8, .1, { flatShading: true, emissive: 0x102030 })); g.add(rock);
    g.add(glowSprite(0x80d0ff, r * 6, .6)); g.position.copy(start); U.add(g);
    W.comets.push({ g, pos: start, dir, spd: R(160, 320), r, hp: r * 3, rot: V3(R(-1, 1), R(-1, 1), R(-1, 1)), life: 30 });
  }
  function updateComets(dt) {
    for (let i = W.comets.length - 1; i >= 0; i--) {
      const c = W.comets[i]; c.life -= dt; c.pos.addScaledVector(c.dir, c.spd * dt); c.g.position.copy(c.pos); c.g.rotation.x += c.rot.x * dt; c.g.rotation.y += c.rot.y * dt;
      if (Math.random() < .9) emit(c.pos.clone().addScaledVector(c.dir, -c.r), c.dir.clone().multiplyScalar(-c.spd * .3), Math.random() < .5 ? '#a0e0ff' : '#ffffff', R(.8, 2), 10);
      if (SP.mode === 'fly' && c.pos.distanceTo(ship.pos) < c.r + 6) { damage(28 + c.r * .6, 'Von einem Kometen getroffen'); boom(c.pos, 8, '#a0e0ff'); c.dead = true; SP.shake = 1; }
      if (c.dead || c.life <= 0 || c.pos.distanceTo(ship.pos) > 9000) { U.remove(c.g); W.comets.splice(i, 1); }
    }
  }

  // ---------- UFOs ----------
  function buildUfo(col) {
    const g = new T.Group(), m = std(col || 0x8a9aa8, .3, .8), gl = basic(0x80ff80);
    const disc = new T.Mesh(new T.SphereGeometry(9, 24, 10), m); disc.scale.set(1, .28, 1); g.add(disc);
    const dome = new T.Mesh(new T.SphereGeometry(4, 16, 10, 0, 6.283, 0, Math.PI / 2), std(0x80ffb0, .1, .2, { transparent: true, opacity: .7, emissive: 0x206030 })); dome.position.y = 1.5; g.add(dome);
    for (let i = 0; i < 10; i++) { const l = new T.Mesh(new T.SphereGeometry(.7, 6, 4), gl); const a = i / 10 * 6.283; l.position.set(Math.cos(a) * 8.6, -.4, Math.sin(a) * 8.6); g.add(l); }
    g.add(glowSprite(0x80ff80, 40, .35));
    return g;
  }
  SP.buildUfo = buildUfo;
  function spawnUfo(at, col, opts) {
    axes(); const p = at || ship.pos.clone().addScaledVector(fwd, R(1200, 2200)).add(V3(R(-900, 900), R(-300, 300), R(-900, 900)));
    const g = buildUfo(col); g.position.copy(p); U.add(g);
    const u = { g, pos: p.clone(), anchor: p.clone(), vel: V3(0, 0, 0), hp: (opts && opts.hp) || 70, cd: R(1, 3), orbit: R(0, 6.28), dead: false, pirate: opts && opts.pirate, angry: !!(opts && opts.pirate) };
    u.tg = { pos: () => u.pos, r: 12, alive: () => !u.dead, hit: (d) => { if (!u.angry) { for (const o of W.ufos) if (o.pos.distanceTo(u.pos) < 1500) o.angry = true; SP.msg('👽 Du hast die Aliens angegriffen – jetzt wehren sie sich!', 2500); } u.hp -= d; emit(u.pos, V3(0, 0, 0), '#ffffff', .2, 30); if (u.hp <= 0 && !u.dead) { u.dead = true; boom(u.pos, 10, '#80ff80'); const coin = u.pirate ? 300 : 120; L.save.coins = (L.save.coins || 0) + coin; L.persist(); SP.msg('💥 UFO zerstört! +' + coin + ' 🪙', 2000); } } };
    SP.targets.push(u.tg); W.ufos.push(u); return u;
  }
  SP.spawnUfo = spawnUfo;
  function updateUfos(dt) {
    for (let i = W.ufos.length - 1; i >= 0; i--) {
      const u = W.ufos[i];
      if (u.dead) { U.remove(u.g); SP.targets.splice(SP.targets.indexOf(u.tg), 1); W.ufos.splice(i, 1); continue; }
      u.orbit += dt * .6; const d = ship.pos.distanceTo(u.pos);
      const goal = !u.angry ? u.anchor.clone().add(V3(Math.cos(u.orbit * .5) * 600, Math.sin(u.orbit * .3) * 150, Math.sin(u.orbit * .5) * 600)) : SP.mode === 'fly' ? ship.pos.clone().add(V3(Math.cos(u.orbit) * 380, Math.sin(u.orbit * .7) * 160, Math.sin(u.orbit) * 380)) : u.pos.clone().add(V3(Math.cos(u.orbit) * 40, 0, Math.sin(u.orbit) * 40));
      tv.subVectors(goal, u.pos); const want = tv.length() > 1 ? tv.normalize().multiplyScalar(Math.min(320, d * .5 + 60)) : tv.set(0, 0, 0);
      u.vel.lerp(want, Math.min(1, dt * 1.5)); u.pos.addScaledVector(u.vel, dt); u.g.position.copy(u.pos); u.g.rotation.y += dt * 2;
      u.cd -= dt;
      if (u.angry && SP.mode === 'fly' && u.cd <= 0 && d < 1600) { u.cd = R(1.2, 2.6); const lead = ship.pos.clone().addScaledVector(ship.vel, d / 700 * R(.4, 1)); fireBolt(u.pos.clone(), lead.sub(u.pos), 700, 0x90ff60, 9, false, 1.4); L.tn && L.tn({ f: 600, fTo: 200, dur: .2, type: 'square', vol: .05 }); }
      if (d > 12000) u.dead = true;
    }
  }

  // ---------- Xel-Kreuzer (zum Entern, Teil 2) ----------
  function buildXelBig() { const g = buildXel(0x2a4a2a); g.scale.setScalar(6); const lb = label('👽 XEL-KREUZER – mit Raumanzug entern (E)', '#a0ff80'); lb.scale.set(70, 10, 1); lb.position.y = 9; g.add(lb); const hang = new T.Mesh(new T.BoxGeometry(4, 1.5, .3), basic(0x9aff50, { transparent: true, opacity: .6 })); hang.position.set(0, -.6, 7.2); g.add(hang); return g; }
  function spawnXels(n) {
    const r = rng(99);
    for (let i = 0; i < n; i++) {
      const g = buildXelBig(), c = V3((r() - .5) * 30000, (r() - .5) * 3000, (r() - .5) * 30000); if (c.length() < 5000) c.setLength(7000); g.position.copy(c); U.add(g);
      const x = { g, pos: c, center: c.clone(), a: r() * 6, hp: 900, cd: 2, dead: false, id: i };
      x.tg = { pos: () => x.pos, r: 40, alive: () => !x.dead, hit: (d) => { if (!x.angry) { x.angry = true; SP.msg('👽 Der Xel-Kreuzer ist jetzt feindlich!', 2500); } x.hp -= d * .5; if (x.hp <= 0 && !x.dead) { x.dead = true; boom(x.pos, 30, '#9aff50'); L.save.coins = (L.save.coins || 0) + 800; L.persist(); SP.msg('💥 Xel-Kreuzer zerstört! +800 🪙 (Entern hätte ihn dir geschenkt …)', 4000); } } };
      SP.targets.push(x.tg); W.xels.push(x);
    }
  }
  function updateXels(dt) {
    for (let i = W.xels.length - 1; i >= 0; i--) {
      const x = W.xels[i]; if (x.dead) { U.remove(x.g); SP.targets.splice(SP.targets.indexOf(x.tg), 1); W.xels.splice(i, 1); continue; }
      x.a += dt * .03; const np = x.center.clone().add(V3(Math.cos(x.a) * 1500, Math.sin(x.a * 2) * 100, Math.sin(x.a) * 1500)); tv.subVectors(np, x.pos); x.pos.copy(np); x.g.position.copy(np); if (tv.lengthSq() > .001) x.g.lookAt(np.clone().sub(tv));
      x.cd -= dt; const d = x.pos.distanceTo(ship.pos);
      if (x.angry && SP.mode === 'fly' && d < 1400 && d > 140 && x.cd <= 0) { x.cd = R(.8, 1.6); for (const s of [-1, 1]) { const o = x.pos.clone().add(V3(s * 30, 0, 0)); fireBolt(o, ship.pos.clone().sub(o), 650, 0x9aff50, 7, false, 1.6); } }
    }
  }

  // ---------- Steuerung & Flug ----------
  const touch = SP.touch = { x: 0, y: 0, thrust: 0, brake: 0, fire: 0, roll: 0 };
  function damage(d, why) {
    if (ship.inv > 0 || SP.godmode) return;
    const sh = Math.min(ship.shield, d * .7); ship.shield -= sh; ship.hull -= d - sh; SP.shake = Math.max(SP.shake || 0, .6); SP.hurtFlash = 1; ship.regenT = 4;
    L.snd && L.snd.hurt && L.snd.hurt();
    if (ship.hull <= 0) shipDestroyed(why);
  }
  SP.damage = damage;
  function shipDestroyed(why) {
    if (SP.dying) return; SP.dying = 2.5; boom(ship.pos, 30, '#ff8030'); if (ship.mesh) ship.mesh.visible = false; SP.msg('💥 Dein Raumschiff wurde zerstört!', 3000); SP.deathWhy = why || 'Im Weltall gestorben';
  }
  const qT = new T.Quaternion(), eT = new T.Euler();
  function flight(dt) {
    const def = shipDef(), k = L.keys;
    let pitch = -L.mouse.dy * .0022 * (L.S().sens || 1) - touch.y * 1.6 * dt, yaw = -L.mouse.dx * .0022 * (L.S().sens || 1) - touch.x * 1.6 * dt;
    if (k.ArrowUp) pitch += 1.4 * dt; if (k.ArrowDown) pitch -= 1.4 * dt; if (k.ArrowLeft) yaw += 1.4 * dt; if (k.ArrowRight) yaw -= 1.4 * dt;
    const rollIn = (k.KeyA ? 1 : 0) - (k.KeyD ? 1 : 0) + touch.roll;
    ship.roll = L.lerp ? L.lerp(ship.roll, rollIn, Math.min(1, dt * 5)) : ship.roll + (rollIn - ship.roll) * Math.min(1, dt * 5);
    qT.setFromEuler(eT.set(clamp(pitch, -.12, .12), clamp(yaw, -.12, .12) + ship.roll * .25 * dt, ship.roll * 1.8 * dt, 'YXZ')); ship.q.multiply(qT).normalize();
    const boost = (k.ShiftLeft || k.ShiftRight) && ship.boost > 0;
    const thr = (k.KeyW ? 1 : 0) + touch.thrust - ((k.KeyS ? 1 : 0) + touch.brake);
    const top = boost ? def.boost : def.speed;
    if (thr > 0) ship.spd = Math.min(top, ship.spd + (boost ? 380 : 160) * dt); else if (thr < 0) ship.spd = Math.max(-40, ship.spd - 220 * dt); else ship.spd = Math.max(0, ship.spd - (ship.spd > def.speed ? 200 : 10) * dt);
    ship.boost = boost ? Math.max(0, ship.boost - dt) : Math.min(4, ship.boost + dt * .5);
    axes(); ship.vel.lerp(tv.copy(fwd).multiplyScalar(ship.spd), Math.min(1, dt * 3)); ship.pos.addScaledVector(ship.vel, dt);
    // Triebwerksfeuer
    if (ship.mesh) for (const e of ship.mesh.userData.engines) { if (Math.random() < .3 + ship.spd / def.boost) { tv2.copy(e).applyQuaternion(ship.q).add(ship.pos); emit(tv2, tv.copy(fwd).multiplyScalar(-ship.spd * .3 - 30), boost ? '#ff60ff' : '#60c8ff', R(.15, .4), 6); } }
    // Feuern
    ship.fireCd -= dt;
    if ((L.mouse.left || k.Space || touch.fire) && ship.fireCd <= 0 && ship.mesh) {
      ship.fireCd = def.laser.rate;
      const aim = aimPoint();
      for (const gp of ship.mesh.userData.guns) { const o = gp.clone().applyQuaternion(ship.q).add(ship.pos); fireBolt(o, aim.clone().sub(o), 2400, def.laser.col, def.laser.dmg, true); if (SP.netShot) SP.netShot(o, aim.clone().sub(o), def.laser.col); }
      L.tn && L.tn({ f: 1400, fTo: 300, dur: .09, type: 'sawtooth', vol: .05 });
    }
    // Schild lädt nach
    ship.regenT = (ship.regenT || 0) - dt; if (ship.regenT <= 0) ship.shield = Math.min(60, ship.shield + 8 * dt);
    ship.inv = Math.max(0, ship.inv - dt);
    // Planeten: abprallen
    for (const p of W.planets) { const d = ship.pos.distanceTo(p.pos); if (d < p.rad + 8) { tv.subVectors(ship.pos, p.pos).normalize(); ship.pos.copy(p.pos).addScaledVector(tv, p.rad + 9); if (ship.spd > 120) damage(ship.spd * .12, 'Gegen einen Planeten geflogen'); ship.spd *= -.3; } }
    for (const I of W.islands) { const d = tv.subVectors(ship.pos, I.pos); if (Math.abs(d.y + I.R * .5) < I.R * .7 && Math.hypot(d.x, d.z) < I.R * (d.y > 0 ? 1 : .8) && d.y < 6) { if (d.y > -2 && Math.hypot(d.x, d.z) < I.R) { ship.pos.y = I.pos.y + 6; if (ship.spd > 60) { damage(ship.spd * .1, 'Auf einer Insel zerschellt'); ship.spd *= .3; } } else { ship.pos.addScaledVector(d.normalize(), 6); ship.spd *= -.2; } } }
  }
  const ray = new T.Raycaster();
  function aimPoint() {
    axes(); const far = ship.pos.clone().addScaledVector(fwd, 2600);
    // Zielhilfe: nächstes Ziel im Kegel vor dem Schiff
    let best = null, bd = .985;
    for (const tg of SP.targets) { if (!tg.alive || !tg.alive()) continue; const p = tg.pos(); tv.subVectors(p, ship.pos); const dist = tv.length(); if (dist > 3000) continue; const dot = tv.normalize().dot(fwd); if (dot > bd) { bd = dot; best = p.clone(); } }
    return best || far;
  }
  function updateCam(dt) {
    axes(); const sh = (SP.shake || 0); SP.shake = Math.max(0, sh - dt * 1.5);
    const jit = V3(R(-1, 1), R(-1, 1), R(-1, 1)).multiplyScalar(sh * .6);
    if (SP.view === 'first') {
      cam.position.copy(ship.pos).addScaledVector(up, ship.mesh && ship.mesh.userData.len > 15 ? 1.6 : 1.1).addScaledVector(fwd, -2.4).add(jit);
      cam.quaternion.copy(ship.q); cockpit.visible = true; if (ship.mesh) ship.mesh.visible = false;
    } else {
      const kz = Math.max(1, ((ship.mesh && ship.mesh.userData.len) || 14) / 14);
      const want = ship.pos.clone().addScaledVector(fwd, -32 * kz - ship.spd * .02).addScaledVector(up, 9 * kz);
      SP.camPos = SP.camPos ? SP.camPos.lerp(want, Math.min(1, dt * 6)) : want;
      cam.position.copy(SP.camPos).add(jit); cam.up.copy(up); cam.lookAt(ship.pos.clone().addScaledVector(fwd, 40));
      cockpit.visible = false; if (ship.mesh && !SP.dying) ship.mesh.visible = true;
    }
    const f = 70 + clamp(ship.spd / 600, 0, 1) * 14; cam.fov += (f - cam.fov) * Math.min(1, dt * 3); cam.updateProjectionMatrix();
    if (sky) sky.position.copy(cam.position);
    if (SP.stick) SP.stick.rotation.z = -ship.roll * .4;
  }
  SP.updateCam = updateCam;

  // ---------- Start auf der Erde (im Spiel, kein Film) ----------
  const PAD = SP.PAD = { x: 0, z: 0, ship: null, locker: null, y: 0 };
  const ob = L.buildWorld;
  L.buildWorld = function (scene0) {
    ob(scene0);
    const rk = L.ROCKET || { x: -700, z: 900 };
    let spot = null;
    for (let k = 0; k < 300 && !spot; k++) { const a = k * .9, d = 40 + k * .6, x = rk.x + Math.sin(a) * d, z = rk.z + Math.cos(a) * d; let ok = Math.abs(x) < 1350 && Math.abs(z) < 1350; for (let i = -16; i <= 16 && ok; i += 4) for (let j = -16; j <= 16 && ok; j += 4) if (L.queryBoxes(x + i, z + j, 1).length || L.waterDepth(x + i, z + j) > -0.3 || L.mountainH(x + i, z + j) > 0 || L.onRoad(x + i, z + j)) ok = false; if (ok) spot = { x, z }; }
    spot = spot || { x: rk.x + 50, z: rk.z };
    PAD.x = spot.x; PAD.z = spot.z;
    const g = new T.Group(); scene0.add(g);
    const pad = new T.Mesh(new T.CylinderGeometry(13, 14, .6, 32), L.mat('#3a4050')); pad.position.set(spot.x, .3, spot.z); g.add(pad);
    const hm = new T.Mesh(new T.RingGeometry(9, 10, 32), new T.MeshBasicMaterial({ color: 0x40e0ff })); hm.rotation.x = -Math.PI / 2; hm.position.set(spot.x, .62, spot.z); g.add(hm);
    const locker = new T.Group(); const lb = new T.Mesh(L.GEO.box, L.mat('#d8dce4')); lb.scale.set(1.6, 2.6, .9); lb.position.y = 1.3; locker.add(lb); const lw = new T.Mesh(L.GEO.box, new T.MeshBasicMaterial({ color: 0x40c0ff })); lw.scale.set(1.2, .5, .1); lw.position.set(0, 2.1, .46); locker.add(lw); locker.position.set(spot.x + 15, 0, spot.z); g.add(locker);
    const sign = new T.Sprite(new T.SpriteMaterial({ map: L.textTex('🛸 STERNENKREUZER – Flug ins Weltall', 1024, 110, '#0a1430', '#7ae0ff', 'bold 52px Arial') })); sign.scale.set(16, 1.8, 1); sign.position.set(spot.x, 12, spot.z); g.add(sign);
    PAD.locker = locker; PAD.group = g;
    placeShipOnPad();
    L.addBox(spot.x + 14.2, spot.z - .5, spot.x + 15.8, spot.z + .5, 2.6, 'building');
    if (L.POIS) L.POIS.push({ id: 'sternenkreuzer', name: 'Sternenkreuzer (Weltall)', x: spot.x, z: spot.z, r: 14, icon: '🛸', sub: true });
  };
  function placeShipOnPad() {
    if (PAD.ship) PAD.group.remove(PAD.ship);
    PAD.ship = padModel(); PAD.ship.position.set(PAD.x, 2.4, PAD.z); PAD.ship.scale.setScalar(1); PAD.group.add(PAD.ship); PAD.y = 2.4;
  }
  SP.placeShipOnPad = placeShipOnPad;
  const nearPad = () => !P.vehicle && P.alive && !L.curIsland && !L.noSea(P.x) && PAD.ship && Math.hypot(P.x - PAD.ship.position.x, P.z - PAD.ship.position.z) < 14;
  const nearLocker = () => !P.vehicle && P.alive && PAD.locker && Math.hypot(P.x - PAD.locker.position.x, P.z - PAD.locker.position.z) < 3;
  const omh = L.moonHint, omi = L.moonInteract;
  L.moonHint = function () {
    if (nearLocker()) return save.spaceSuit ? 'E: 🧑‍🚀 Raumanzug ablegen' : 'E: 🧑‍🚀 Raumanzug anziehen (zum Entern von Alien-Schiffen)';
    if (nearPad()) return 'E: 🛸 In den ' + (curShip().name || 'Sternenkreuzer') + ' steigen' + (save.ships.length > 1 ? ' · H: Schiff wechseln' : '');
    return omh ? omh() : null;
  };
  L.moonInteract = function () {
    if (nearLocker()) { save.spaceSuit = !save.spaceSuit; L.persist(); L.msg(save.spaceSuit ? '🧑‍🚀 Raumanzug angezogen! Jetzt kannst du Alien-Schiffe entern.' : 'Raumanzug abgelegt.', 4000); L.snd.pickup && L.snd.pickup(); return true; }
    if (nearPad()) { enterSpaceMode(); return true; }
    return omi ? omi() : false;
  };

  // ---------- Ein-/Ausstieg ----------
  const hudEl = document.createElement('div'); hudEl.id = 'spHud'; hudEl.hidden = true; document.body.appendChild(hudEl);
  const st = document.createElement('style'); st.textContent = `#spHud{position:fixed;inset:0;pointer-events:none;z-index:30;font-family:Oswald,Arial,sans-serif;color:#cfefff;text-shadow:0 1px 3px #000}
#spHud .tl{position:absolute;left:18px;top:14px;font-size:15px;line-height:1.5}#spHud .tl b{font-size:22px;color:#fff}
#spHud .bar{width:220px;height:9px;background:rgba(255,255,255,.12);border-radius:5px;overflow:hidden;margin:3px 0}#spHud .bar i{display:block;height:100%}
#spHud .x{position:absolute;left:50%;top:50%;width:34px;height:34px;margin:-17px;border:2px solid rgba(120,230,255,.8);border-radius:50%}#spHud .x::after{content:'';position:absolute;left:50%;top:50%;width:4px;height:4px;margin:-2px;background:#7ae0ff;border-radius:50%}
#spHud .msg{position:absolute;left:50%;top:18%;transform:translateX(-50%);font-size:clamp(16px,2.6vw,24px);font-weight:700;text-align:center;max-width:90vw;transition:opacity .4s}
#spHud .hint{position:absolute;left:50%;bottom:16%;transform:translateX(-50%);font-size:18px;background:rgba(0,10,30,.55);padding:6px 14px;border-radius:10px;border:1px solid rgba(120,220,255,.35)}
#spHud .keys{position:absolute;right:16px;bottom:14px;font-size:13px;opacity:.75;text-align:right;line-height:1.5}
#spHud .hurt{position:absolute;inset:0;box-shadow:inset 0 0 160px rgba(255,40,40,.9);opacity:0}
#spHud .fade{position:absolute;inset:0;background:#000;opacity:0}
#spHud .comp{position:absolute;left:50%;top:10px;transform:translateX(-50%);font-size:14px;background:rgba(0,10,30,.5);padding:4px 12px;border-radius:9px}
body.touch #spHud .keys{display:none}#spMap{position:fixed;inset:5vh 5vw;z-index:31;background:rgba(2,4,14,.92);border:1px solid #3a5a8a;border-radius:18px;display:none;pointer-events:auto}#spMap canvas{width:100%;height:100%}
#spTouch{position:fixed;inset:0;z-index:32;pointer-events:none;display:none}#spTouch .joy{position:absolute;left:18px;bottom:18px;width:150px;height:150px;border-radius:50%;background:rgba(255,255,255,.08);border:2px solid rgba(255,255,255,.3);pointer-events:auto}
#spTouch .bt{position:absolute;pointer-events:auto;width:70px;height:70px;border-radius:50%;border:2px solid rgba(255,255,255,.5);background:rgba(20,40,80,.5);color:#fff;font:700 14px Arial}`;
  document.head.appendChild(st);
  hudEl.innerHTML = '<div class="hurt"></div><div class="fade"></div><div class="tl"></div><div class="comp"></div><div class="x"></div><div class="msg"></div><div class="hint" hidden></div><div class="keys">Maus: lenken · W/S: Gas/Bremse · A/D: rollen · Shift: Turbo<br>Klick/Leertaste: Laser · V: Ansicht · M: Karte · E: landen/benutzen</div>';
  const H = { tl: hudEl.querySelector('.tl'), msg: hudEl.querySelector('.msg'), hint: hudEl.querySelector('.hint'), hurt: hudEl.querySelector('.hurt'), fade: hudEl.querySelector('.fade'), comp: hudEl.querySelector('.comp'), x: hudEl.querySelector('.x'), keys: hudEl.querySelector('.keys') };
  SP.H = H;
  let msgT = 0; SP.msg = (t, ms) => { H.msg.textContent = t; H.msg.style.opacity = 1; msgT = (ms || 2500) / 1000; };
  SP.hint = (t) => { if (t) { H.hint.hidden = false; H.hint.textContent = t; } else H.hint.hidden = true; };

  // Touch-Steuerung
  const tEl = document.createElement('div'); tEl.id = 'spTouch'; tEl.innerHTML = '<div class="joy"></div>'; document.body.appendChild(tEl);
  const tb = (txt, css, on, off) => { const b = document.createElement('button'); b.className = 'bt'; b.textContent = txt; b.style.cssText = css; b.addEventListener('touchstart', (e) => { e.preventDefault(); on(); }, { passive: false }); b.addEventListener('touchend', (e) => { e.preventDefault(); if (off) off(); }, { passive: false }); tEl.appendChild(b); };
  // Umsehen durch Wischen (rechte Bildschirmhälfte) – zu Fuß und im Flug
  { const lk = document.createElement('div'); lk.style.cssText = 'position:absolute;right:0;top:0;width:55%;height:100%;pointer-events:auto'; tEl.appendChild(lk); let lid = null, lx = 0, ly = 0; lk.addEventListener('touchstart', (e) => { const t = e.changedTouches[0]; lid = t.identifier; lx = t.clientX; ly = t.clientY; e.preventDefault(); }, { passive: false }); lk.addEventListener('touchmove', (e) => { for (const t of e.changedTouches) if (t.identifier === lid) { L.mouse.dx += (t.clientX - lx) * 2.2; L.mouse.dy += (t.clientY - ly) * 2.2; lx = t.clientX; ly = t.clientY; } e.preventDefault(); }, { passive: false }); lk.addEventListener('touchend', () => { lid = null; }); }
  tb('GAS', 'right:100px;bottom:20px', () => { touch.thrust = 1; }, () => { touch.thrust = 0; });
  tb('🔥', 'right:20px;bottom:100px', () => { touch.fire = 1; }, () => { touch.fire = 0; });
  tb('BREMS', 'right:180px;bottom:20px', () => { touch.brake = 1; }, () => { touch.brake = 0; });
  tb('E', 'right:20px;bottom:20px', () => { L.pressed.add('KeyE'); });
  tb('👁', 'right:20px;top:20px', () => { L.pressed.add('KeyV'); });
  tb('🗺', 'right:100px;top:20px', () => { L.pressed.add('KeyM'); });
  // Knöpfe zu Fuß (Mutterschiff, eigenes Schiff, Inseln, Raumanzug)
  tb('⤴️', 'right:100px;bottom:20px', () => { L.pressed.add('Space'); L.keys.Space = true; }, () => { L.keys.Space = false; });
  tb('🏃', 'right:180px;bottom:20px', () => { L.keys.ShiftLeft = !L.keys.ShiftLeft; });
  tb('⬇️', 'right:180px;bottom:100px', () => { L.keys.ControlLeft = true; L.keys.KeyC = true; }, () => { L.keys.ControlLeft = false; L.keys.KeyC = false; });
  { const bs = [...tEl.querySelectorAll('button.bt')]; const mode = { GAS: 'fly', BREMS: 'fly', '⤴️': 'walk', '🏃': 'walk', '⬇️': 'eva' }; bs.forEach((b) => { if (mode[b.textContent]) b.dataset.m = mode[b.textContent]; });
    setInterval(() => { if (!L.isTouch || !SP.active) return; const fly = ['fly', 'ascent', 'descent', 'jump', 'tunnel', null].includes(SP.mode); for (const b of bs) { const m = b.dataset.m; if (!m) continue; b.style.display = m === 'fly' ? (fly ? '' : 'none') : m === 'walk' ? (!fly ? '' : 'none') : (SP.mode === 'eva' ? '' : 'none'); } if (fly && L.keys.ShiftLeft && !L.keys.__shiftKb) L.keys.ShiftLeft = false; }, 200); }
  { const j = tEl.querySelector('.joy'); let id = null, cx = 0, cy = 0; j.addEventListener('touchstart', (e) => { const t = e.changedTouches[0]; id = t.identifier; const r = j.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; e.preventDefault(); }, { passive: false }); j.addEventListener('touchmove', (e) => { for (const t of e.changedTouches) if (t.identifier === id) { touch.x = clamp((t.clientX - cx) / 70, -1, 1); touch.y = clamp((t.clientY - cy) / 70, -1, 1); if (SP.mode !== 'fly' && SP.mode !== 'ascent' && SP.mode !== 'descent') { SP.walkJoy = { x: touch.x, y: touch.y }; } } e.preventDefault(); }, { passive: false }); j.addEventListener('touchend', () => { id = null; touch.x = touch.y = 0; SP.walkJoy = null; }); }

  function enterSpaceMode() {
    if (SP.active) return;
    SP.active = true; SP.mode = 'ascent'; SP.t = 0; SP.dying = 0;
    const def = shipDef(); ship.hull = def.hull; ship.shield = 60; ship.spd = 0; ship.boost = 4; ship.inv = 3; ship.vel.set(0, 0, 0);
    ship.mesh = PAD.ship; ship.pos.copy(PAD.ship.position); ship.q.setFromEuler(eT.set(0, P.camYaw + Math.PI, 0, 'YXZ'));
    ship.q.setFromEuler(eT.set(0, Math.atan2(-Math.sin(P.camYaw), -Math.cos(P.camYaw)), 0, 'YXZ'));
    SP.ay = P.camYaw + Math.PI; SP.ap = 0; SP.av = V3(0, 0, 0); SP.landed = false; SP.camPos = null;
    P.rig.root.visible = false;
    document.getElementById('hud').hidden = true; hudEl.hidden = false; if (L.isTouch) tEl.style.display = 'block';
    SP.msg('🛸 ' + curShip().name + ': W = Gas geben und abheben! Fliege nach oben ins All.', 5000);
    L.tn && L.tn({ f: 60, fTo: 120, dur: 1.5, type: 'sawtooth', vol: .2 });
  }
  SP.enterSpaceMode = enterSpaceMode;
  // zurück ins normale Spiel (gelandet, gestorben, Mond …)
  function leaveSpace(where) {
    SP.active = false; SP.mode = null; L.spaceBlock = false; if (SP.netOff) SP.netOff(); hudEl.hidden = true; tEl.style.display = 'none'; document.getElementById('hud').hidden = false; mapEl.style.display = 'none';
    if (SP.onLeave) SP.onLeave();
    for (const b of W.bolts) scene.remove(b.m); W.bolts.length = 0;
    if (P.rig) { if (P.rig.root.parent !== L.scene) L.scene.add(P.rig.root); P.rig.root.visible = true; }
    if (where && where.x !== undefined) { P.x = where.x; P.z = where.z; P.y = where.y || .5; P.vx = P.vz = P.vy = 0; P.air = true; }
    P.spawnProt = Math.max(P.spawnProt || 0, 8);
  }
  SP.leaveSpace = leaveSpace;

  // ---------- Atmosphäre: Start und Landung in der echten Welt ----------
  function atmosFlight(dt, descending) {
    const def = shipDef(), k = L.keys;
    const yawIn = -L.mouse.dx * .002 - touch.x * 1.4 * dt + ((k.KeyA ? 1 : 0) - (k.KeyD ? 1 : 0)) * 1.2 * dt;
    const pitchIn = -L.mouse.dy * .002 - touch.y * 1.4 * dt;
    SP.ay = (SP.ay || 0) + yawIn; SP.ap = clamp((SP.ap || 0) + pitchIn, -1.2, 1.45);
    const thr = (k.KeyW ? 1 : 0) + touch.thrust, brk = (k.KeyS ? 1 : 0) + touch.brake;
    const ground = Math.max(0, L.mountainH ? L.mountainH(ship.pos.x, ship.pos.z) : 0) + 2.4;
    const onGround = ship.pos.y <= ground + .05;
    // Schub in Blickrichtung (Nase), dazu Schwerkraft
    SP.av = SP.av || V3(0, 0, 0);
    const nose = V3(Math.sin(SP.ay) * Math.cos(SP.ap) * -1, Math.sin(SP.ap), -Math.cos(SP.ay) * Math.cos(SP.ap));
    if (thr) { SP.av.addScaledVector(nose, (k.ShiftLeft ? 70 : 40) * dt); SP.av.y += 22 * dt; }
    if (brk) SP.av.multiplyScalar(1 - Math.min(1, dt * 1.8));
    SP.av.y -= 9.8 * dt * (onGround && !thr ? 0 : .6);
    SP.av.multiplyScalar(1 - dt * .15);
    ship.pos.addScaledVector(SP.av, dt);
    if (ship.pos.y < ground) {
      const vy = -SP.av.y; ship.pos.y = ground;
      if (vy > 28 || SP.av.length() > 45) { shipDestroyed('Bruchlandung mit dem Raumschiff'); return; }
      SP.av.set(0, 0, 0); if (descending && !SP.landed) { SP.landed = true; SP.msg('✅ Gelandet! E = aussteigen · W = wieder starten', 4000); }
    } else SP.landed = false;
    ship.q.setFromEuler(eT.set(SP.ap * (ship.pos.y > ground + 1 ? 1 : 0), SP.ay, -yawIn * 8, 'YXZ'));
    ship.mesh.position.copy(ship.pos); ship.mesh.quaternion.copy(ship.q);
    if (thr && Math.random() < .8) { L.fx && L.fx(Math.random() < .5 ? '#ffb040' : '#ffffff', ship.pos.x - nose.x * 7, ship.pos.y - nose.y * 7, ship.pos.z - nose.z * 7, 2, 5, { basic: true, size: .6, life: .5 }); if (ship.pos.y < 30) L.fx('#c8c8c8', ship.pos.x + R(-4, 4), .8, ship.pos.z + R(-4, 4), 3, 6, { size: 1.6, life: 2, g: -.1, grow: 1.2 }); }
    ship.spd = SP.av.length();
    // Kamera in der echten Welt
    axes();
    if (SP.view === 'first') { cam.position.copy(ship.pos).addScaledVector(up, 1.1).addScaledVector(fwd, -2.4); cam.quaternion.copy(ship.q); cockpit.visible = true; ship.mesh.visible = false; }
    else { const want = ship.pos.clone().add(V3(Math.sin(SP.ay) * 30, 10, Math.cos(SP.ay) * 30)); SP.camPos = SP.camPos ? SP.camPos.lerp(want, Math.min(1, dt * 5)) : want; cam.position.copy(SP.camPos); cam.up.set(0, 1, 0); cam.lookAt(ship.pos); cockpit.visible = false; ship.mesh.visible = true; }
    cam.far = 5000; cam.fov = 70; cam.updateProjectionMatrix();
    // Himmel wird dunkel, Sterne kommen
    const hk = clamp((ship.pos.y - 150) / 550, 0, 1); H.fade.style.background = `radial-gradient(circle at 50% 40%, rgba(0,0,20,${hk * .2}), rgba(0,0,10,${hk * .95}))`; H.fade.style.opacity = hk;
    if (!descending && ship.pos.y > 700) toSpace();
    if (descending && SP.landed && L.hit('KeyE')) land();
    if (!descending && onGround && L.hit('KeyE')) { leaveSpace({ x: PAD.x + 9, z: PAD.z + 9 }); ship.mesh.position.set(ship.pos.x, ground, ship.pos.z); ship.mesh.rotation.set(0, SP.ay, 0); }
    H.tl.innerHTML = `<b>${curShip().name}</b><br>Höhe ${Math.round(ship.pos.y)} m · ${Math.round(ship.spd * 3.6)} km/h<br>${descending ? 'Landung: langsam aufsetzen!' : 'Steig auf 700 m – dann bist du im Weltall'}`;
    H.comp.textContent = descending ? '🌍 Landeanflug · S = bremsen' : '🚀 Aufstieg ' + Math.round(clamp(ship.pos.y / 700, 0, 1) * 100) + ' %';
  }
  function toSpace() {
    SP.mode = 'fly'; H.fade.style.opacity = 0; H.fade.style.background = '#000';
    if (ship.mesh && ship.mesh.parent) ship.mesh.parent.remove(ship.mesh);
    ship.mesh = buildCur(); scene.add(ship.mesh);
    buildUniverse(0);
    // über der Erde, Nase vom Planeten weg
    const d = V3(PAD.x / 1400, 1, PAD.z / 1400).normalize();
    ship.pos.copy(d).multiplyScalar(1080); ship.q.setFromUnitVectors(V3(0, 0, -1), d); ship.spd = 120; ship.vel.copy(d).multiplyScalar(120); SP.camPos = null; cam.far = 400000; cam.updateProjectionMatrix();
    ship.inv = 3; SP.msg('🌌 WELTALL! Fliege zu Inseln, Wurmlöchern – und zum ★ SPALT (Karte: M)', 6000);
  }
  SP.toSpace = toSpace;
  function startDescent() {
    // Eintritt in die Atmosphäre: zurück in die echte Welt über der Heimatinsel
    const d = ship.pos.clone().normalize();
    const x = clamp(d.x * 1300, -1300, 1300), z = clamp(d.z * 1300, -1300, 1300);
    if (ship.mesh) scene.remove(ship.mesh);
    if (PAD.ship && PAD.ship.parent) PAD.ship.parent.remove(PAD.ship);
    PAD.ship = padModel(); PAD.group.add(PAD.ship); ship.mesh = PAD.ship;
    ship.pos.set(x, 650, z); SP.av = V3(0, -20, 0); SP.ay = Math.atan2(-x, -z) + Math.PI; SP.ap = -.6; SP.mode = 'descent'; SP.landed = false; SP.camPos = null;
    SP.msg('🔥 Wiedereintritt! Steuere zu einem freien Platz und lande sanft (S = bremsen).', 5000);
  }
  function land() {
    const s = ship.pos.clone();
    leaveSpace({ x: s.x + 7, z: s.z + 7 });
    ship.mesh.position.copy(s); ship.mesh.rotation.set(0, SP.ay, 0); PAD.y = s.y;
    if (SP.onLanded) SP.onLanded();
    L.msg('🌍 Willkommen zurück auf der Erde!', 4000);
  }

  // ---------- Karte ----------
  const mapEl = document.createElement('div'); mapEl.id = 'spMap'; mapEl.innerHTML = '<canvas></canvas><button id="spMapX" style="position:absolute;top:10px;right:10px;width:50px;height:50px;border-radius:14px;border:0;background:rgba(200,40,40,.9);color:#fff;font-size:26px;z-index:2;cursor:pointer">✕</button>'; document.body.appendChild(mapEl); mapEl.querySelector('#spMapX').addEventListener('click', (e) => { e.stopPropagation(); mapEl.style.display = 'none'; }); mapEl.querySelector('#spMapX').addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); mapEl.style.display = 'none'; }, { passive: false });
  const mapC = mapEl.querySelector('canvas');
  function drawMap() {
    const w = mapC.width = mapC.clientWidth * (devicePixelRatio || 1), h = mapC.height = mapC.clientHeight * (devicePixelRatio || 1), g = mapC.getContext('2d'), s = Math.min(w, h) / (SP.uni === 0 ? 140000 : 70000), cx = w / 2, cy = h / 2;
    g.fillStyle = '#02040e'; g.fillRect(0, 0, w, h);
    const P2 = (p) => [cx + p.x * s, cy + p.z * s];
    g.font = `${Math.round(12 * (devicePixelRatio || 1))}px Arial`; g.textAlign = 'center';
    const dot = (p, c, r, t) => { const [x, y] = P2(p); g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); if (t) { g.fillStyle = '#cfe8ff'; g.fillText(t, x, y - r - 4); } };
    for (const p of W.planets) dot(p.pos, '#8a9ab8', Math.max(4, p.rad * s), '');
    if (W.earth) dot(W.earth.pos, '#3a8aff', 9, '🌍 Erde');
    if (W.moon) dot(W.moon.pos, '#d0d0d0', 6, '🌕 Mond');
    for (const I of W.islands) dot(I.pos, save.spaceVisited.includes(SP.uni + ':' + I.id) ? '#7dff9a' : '#6a7a5a', 3);
    for (const hh of W.holes) dot(hh.pos, hh.c1, 5, hh.home ? '⟲ Heimweg' : '🌀');
    for (const x of W.xels) dot(x.pos, '#9aff50', 6, '👽');
    if (W.spalt) { const [x, y] = P2(W.spalt.pos); g.fillStyle = '#ffd060'; g.font = `${Math.round(26 * (devicePixelRatio || 1))}px Arial`; g.fillText('★', x, y + 9); g.font = `bold ${Math.round(13 * (devicePixelRatio || 1))}px Arial`; g.fillText('DER SPALT', x, y - 16); }
    if (SP.mapExtra) SP.mapExtra(g, P2, dot);
    axes(); const [px, py] = P2(ship.pos); g.save(); g.translate(px, py); g.rotate(Math.atan2(fwd.x, -fwd.z)); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -10); g.lineTo(6, 7); g.lineTo(-6, 7); g.fill(); g.restore();
    g.fillStyle = '#9ab'; g.textAlign = 'left'; g.font = `${Math.round(14 * (devicePixelRatio || 1))}px Arial`; g.fillText(SP.uniName + ' · grün = besuchte Inseln · M = schließen', 16, h - 16);
  }

  // ---------- Hauptschleife im All ----------
  let cometT = 4, ufoT = 10, scrT = 0;
  function update(dt) {
    SP.t += dt;
    if (msgT > 0) { msgT -= dt; if (msgT <= 0) H.msg.style.opacity = 0; }
    if (L.hit('KeyV')) { SP.view = SP.view === 'first' ? 'third' : 'first'; SP.msg(SP.view === 'first' ? '👁 Ego-Sicht (Cockpit)' : '🎥 Außenansicht', 1200); }
    if (L.hit('KeyM')) mapEl.style.display = mapEl.style.display === 'block' ? 'none' : 'block';
    if (mapEl.style.display === 'block' && Math.floor(SP.t * 4) !== Math.floor((SP.t - dt) * 4)) drawMap();
    H.hurt.style.opacity = SP.hurtFlash = Math.max(0, (SP.hurtFlash || 0) - dt * 2);
    if (SP.dying) {
      SP.dying -= dt; updateParticles(dt); if (SP.mode === 'fly') updateCam(dt);
      if (SP.dying <= 0) { const why = SP.deathWhy; SP.dying = 0; if (ship.mesh && ship.mesh.parent === scene) scene.remove(ship.mesh); placeShipOnPad(); leaveSpace({ x: PAD.x + 9, z: PAD.z + 9 }); if (SP.coinLost) SP.coinLost(); L.hurtPlayer(9999, why); }
      return;
    }
    if (SP.mode === 'ascent') { atmosFlight(dt, false); return; }
    if (SP.mode === 'descent') { atmosFlight(dt, true); return; }
    if (SP.mode === 'fly') {
      flight(dt);
      // Wurmlöcher, Erde, Mond, Spalt
      for (const hh of W.holes) { hh.disc.material.uniforms.t.value = SP.t; hh.g.rotation.z += dt * .2; if (ship.pos.distanceTo(hh.pos) < hh.r && SP.enterTunnel) { SP.enterTunnel(hh); break; } }
      if (W.spalt) { W.spalt.disk.material.uniforms.t.value = SP.t; const d = ship.pos.distanceTo(W.spalt.pos); if (d < 2200) { tv.subVectors(W.spalt.pos, ship.pos).normalize(); ship.pos.addScaledVector(tv, (2200 - d) * .08 * dt); } if (d < W.spalt.r && SP.enterTimeJump) SP.enterTimeJump(); }
      if (W.earth && ship.pos.length() < W.earth.rad + 60) { startDescent(); return; }
      let hint = null;
      if (W.moon && ship.pos.distanceTo(W.moon.pos) < W.moon.rad + 260) { hint = 'E: 🌕 Auf dem Mond landen'; if (L.hit('KeyE')) { const c = L.moonCheckpoint ? L.moonCheckpoint() : { x: 120000, z: 0 }; if (ship.mesh) scene.remove(ship.mesh); placeShipOnPad(); leaveSpace({ x: c.x, z: c.z, y: 2 }); L.msg('🌕 Mondlandung! (Zurück zur Erde mit der Mond-Rakete – dein Sternenkreuzer wartet auf dem Startplatz.)', 7000); return; } }
      if (SP.flyHint) hint = SP.flyHint() || hint;
      SP.hint(hint);
      cometT -= dt; if (cometT <= 0 && SP.uni !== 'rift') { cometT = R(3, 7); if (W.comets.length < 14) spawnComet(); }
      ufoT -= dt; if (ufoT <= 0 && SP.uni !== 'rift' && (!W.earth || ship.pos.length() > 2500)) { ufoT = R(14, 28); if (W.ufos.length < 5) { const n = 1 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) spawnUfo(null, SP.uni === 0 ? null : new T.Color().setHSL(Math.random(), .6, .5).getHex()); SP.msg('👽 Alien-UFOs in der Nähe – friedlich, solange du sie nicht angreifst.', 3000); } }
      updateComets(dt); updateUfos(dt); updateXels(dt); updateBolts(dt);
      if (SP.updateFly) SP.updateFly(dt);
      updateCam(dt);
      if (ship.mesh) { ship.mesh.position.copy(ship.pos); ship.mesh.quaternion.copy(ship.q); }
      const def = shipDef();
      H.tl.innerHTML = `<b>${curShip().name}</b><br>${Math.round(ship.spd * 3.6)} km/h${ship.boost < 4 ? ' · Turbo ' + Math.round(ship.boost / 4 * 100) + '%' : ''}<div class="bar"><i style="width:${clamp(ship.hull / def.hull, 0, 1) * 100}%;background:#ff4a5a"></i></div><div class="bar"><i style="width:${clamp(ship.shield / 60, 0, 1) * 100}%;background:#4ac0ff"></i></div>${L.save.coins || 0} 🪙`;
      H.comp.textContent = SP.uniName + (SP.compExtra ? SP.compExtra() : '');
      homeArrow();
      H.x.style.display = SP.view === 'first' || true ? 'block' : 'none';
      scrT -= dt; if (scrT <= 0 && SP.view === 'first') { scrT = .25; drawScreen(); }
    } else if (SP.updateOther) SP.updateOther(dt);
    updateParticles(dt);
    for (const p of W.planets) p.mesh.rotation.y += p.spin * dt;
    if (W.earth) W.earth.mesh.rotation.y += dt * .01;
    if (SP.updateAlways) SP.updateAlways(dt);
  }
  // Pfeil zum Heimweg: in jedem fremden Universum (und im Spalt) zeigt er, wo es zurück ins normale Universum geht
  const homeEl = document.createElement('div'); homeEl.style.cssText = 'position:fixed;z-index:60;pointer-events:none;transform:translate(-50%,-50%);font:bold 14px Arial;color:#fff;text-shadow:0 0 6px #000,0 0 3px #000;text-align:center;display:none;white-space:nowrap'; document.body.appendChild(homeEl);
  function homeArrow() { const hp = SP.uni === 'rift' ? V3(0, 200, 2600) : W.back ? (W.back.pos || W.back.g.position) : null; if (!hp || SP.uni === 0 || !SP.active || SP.mode !== 'fly') { homeEl.style.display = 'none'; return; }
    const v = hp.clone().project(cam), behind = v.z > 1; let x = v.x, y = v.y; if (behind) { x = -x; y = -y; } const m = Math.max(Math.abs(x), Math.abs(y)); const off = behind || m > .9; if (off) { x = x / m * .9; y = y / m * .82; }
    const d = Math.round(ship.pos.distanceTo(hp)); homeEl._t = performance.now(); homeEl.style.display = 'block'; homeEl.style.left = (x * .5 + .5) * innerWidth + 'px'; homeEl.style.top = (-y * .5 + .5) * innerHeight + 'px';
    const ang = Math.atan2(-y, x) * 180 / Math.PI; homeEl.innerHTML = (off ? '<div style="font-size:30px;transform:rotate(' + ang + 'deg)">➤</div>' : '<div style="font-size:26px">⟲</div>') + 'HEIMWEG · ' + (d > 9999 ? (d / 1000).toFixed(1) + ' km' : d + ' m'); }
  SP.homeEl = homeEl; setInterval(() => { if (performance.now() - (homeEl._t || 0) > 300) homeEl.style.display = 'none'; }, 200);
  SP.update = update; SP.updateBolts = updateBolts; SP.updateParticles = updateParticles; SP.spawnXels = spawnXels;
  SP.onBuildU = (n) => { if (n === 0) spawnXels(3); };

  // ---------- Einhängen in die Hauptschleife ----------
  function hook() {
  const oug = L.updateGame;
  L.updateGame = function (dt, t) {
    if (SP.active) {
      // Mehrspieler: Welt und Netz laufen weiter, aber deine Figur auf der Erde ist geparkt und unverwundbar
      if (L.net && L.net.role !== 'solo') { L.spaceBlock = true; P.spawnProt = Math.max(P.spawnProt || 0, 5); try { oug(dt, t); } catch (e) { console.error(e); } }
      try { update(Math.min(dt, .05)); } catch (e) { console.error(e); } if (SP.net) SP.net(dt); return;
    }
    L.spaceBlock = false; return oug(dt, t);
  };
  const orf = L.renderFrame;
  L.renderFrame = function (sc, c) {
    if (!SP.active) return orf ? orf(sc, c) : L.renderer.render(sc, c);
    const r = L.renderer, w = r.domElement.clientWidth || innerWidth, h = r.domElement.clientHeight || innerHeight; if (Math.abs(cam.aspect - w / h) > .001) { cam.aspect = w / h; cam.updateProjectionMatrix(); }
    if ((SP.mode === 'walk' || SP.mode === 'interior') && P.rig) P.rig.root.visible = SP.view !== 'first';
    if (SP.mode === 'ascent' || SP.mode === 'descent') { if (cam.parent !== L.scene) L.scene.add(cam); if (P.rig) P.rig.root.visible = false; r.render(L.scene, cam); }
    else { if (cam.parent !== scene) scene.add(cam); r.render(scene, cam); }
  };
  const oh = L.ui && L.ui.hud; if (oh) L.ui.hud = function (dt) { if (SP.active) return; return oh.call(this, dt); };
  // Schiff wechseln am Startplatz (H)
  const ou2 = L.updateEnv;
  L.updateEnv = function (dt, c, f, paused) {
    ou2(dt, c, f, paused);
    if (!SP.active && L.state === 'game' && !paused && save.ships.length > 1 && nearPad() && L.hit('KeyH')) { save.shipSel = (save.shipSel + 1) % save.ships.length; L.persist(); placeShipOnPad(); L.msg('🛸 Gewählt: ' + curShip().name, 2500); }
  };
  // neue Runde: Weltall sauber verlassen
  const osr = L.startRound;
  L.startRound = function () { if (SP.active) leaveSpace(); const r = osr.apply(this, arguments); if (SP.afterStart) SP.afterStart(); return r; };
  }
  addEventListener('load', hook);
  SP.curShip = curShip; SP.shipDef = shipDef; SP.buildCur = buildCur; SP.label = label; SP.glowSprite = glowSprite; SP.std = std; SP.basic = basic; SP.rng = rng; SP.R = R; SP.V3 = V3; SP.clamp = clamp; SP.swirlMat = swirlMat; SP.wormhole = wormhole; SP.hsl = hsl; SP.TX = TX; SP.U = U; SP.cockpit = cockpit; SP.amb = amb; SP.sunL = sunL; SP.setSky = setSky; SP.planet = planet; SP.clearU = clearU;
})();
