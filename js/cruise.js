'use strict';
// KREUZFAHRTSCHIFF „ALTHEIM-STERN“: liegt von Anfang an am Oststrand der Heimatinsel. 4 Decks zum Chillen:
// 1 Autodeck (dein Fahrzeug fährt sichtbar mit) · 2 Restaurant & Buffet · 3 Lounge, Kino & Arcade · 4 Sonnendeck mit Pool,
// Rutsche, Bar, Tanzfläche und Brücke. Treppen zwischen den Decks. Fährt wirklich (kein Film) – zu Inseln oder als
// Rundfahrt um die Heimat. Im Mehrspieler fährt das Schiff bei allen gleichzeitig, alle an Bord fahren mit.
(function () {
  const L = window.L, T = THREE, P = L.player;
  const W = 30, D = 150, DECK = [1.3, 5.9, 10.5, 15.1], STAIR = { x0: -W / 2 + .7, x1: -W / 2 + 4.7, seg: [[-66, -52], [-48, -34], [-30, -16]] };
  const SHIP = { gang: 34, plank: null, g: null, x: 1540, z: 900, yaw: 0, dock: 'home', voy: null, veh: null, vehClone: null, onboard: false, lx: 0, lz: 0, dance: [], water: null, screen: null, scrT: 0 };
  L.CRUISE = SHIP;
  const box = () => L.GEO.boxB;
  function add(g, c, sx, sy, sz, x, y, z, o) { const m = new T.Mesh(box(), L.mat(c, o)); m.scale.set(sx, sy, sz); m.position.set(x, y, z); g.add(m); return m; }
  const basic = (c, o) => new T.MeshBasicMaterial(Object.assign({ color: c }, o || {}));
  function winTex() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#f6f6f4'; g.fillRect(0, 0, 256, 64);
    for (let i = 0; i < 8; i++) { g.fillStyle = '#1e2c3a'; g.fillRect(8 + i * 31, 18, 22, 20); g.fillStyle = 'rgba(120,180,255,.35)'; g.fillRect(10 + i * 31, 20, 8, 7); }
    const t = new T.CanvasTexture(c); t.wrapS = T.RepeatWrapping; return t;
  }

  // ---------- Modell ----------
  function build() {
    const g = new T.Group(), hw = W / 2, hd = D / 2;
    // Rumpf unter Wasser + Wasserlinie
    add(g, '#16284a', W, 8, D, 0, -7, 0); add(g, '#c02a2a', W + .1, .7, D + .1, 0, .4, 0);
    const bow = new T.Mesh(new T.CylinderGeometry(hw, hw, DECK[3] + 8, 24, 1, false, 0, Math.PI), L.mat('#f4f4f2')); bow.rotation.y = -Math.PI / 2; bow.scale.set(1, 1, 1.6); bow.position.set(0, (DECK[3] + 8) / 2 - 7, hd); g.add(bow);
    // Seitenwände mit Fensterbändern (Tür im Westen auf Deck 1 für den Laufsteg)
    const wt = winTex(); wt.repeat.set(D / 10, 1);
    const wm = new T.MeshLambertMaterial({ map: wt });
    for (const s of [-1, 1]) {
      for (let k = 1; k < 3; k++) { const m = new T.Mesh(box(), wm); m.scale.set(.4, DECK[k + 1] - DECK[k], D); m.position.set(s * hw, DECK[k], 0); g.add(m); }
      if (s > 0) add(g, '#f4f4f2', .4, DECK[1] - DECK[0], D, s * hw, DECK[0] - 1.3 + 1.3, 0);
      else { add(g, '#f4f4f2', .4, DECK[1] - DECK[0], hd - 3, s * hw, DECK[0], (hd + 3) / 2); add(g, '#f4f4f2', .4, DECK[1] - DECK[0], hd - 3, s * hw, DECK[0], -(hd + 3) / 2); }
      add(g, '#f4f4f2', .4, 1.3, D, s * hw, 0, 0);
      add(g, '#d8dde2', .12, 1.1, D, s * (hw - .1), DECK[3], 0); // Reling oben
    }
    add(g, '#f4f4f2', W, DECK[3] - 0, .4, 0, 0, -hd); // Heck
    add(g, '#2a2a2a', 8, 3.6, .45, 0, DECK[0], -hd); // Autotor (Deko)
    add(g, '#d8dde2', W, 1.1, .12, 0, DECK[3], -hd + .2);
    // Decks (mit Treppenloch in der linken Spalte)
    const deckCol = ['#6a6e76', '#b08a5a', '#7a5a8a', '#c8a070'];
    for (let k = 0; k < 4; k++) {
      const y = DECK[k], th = .3, col = deckCol[k];
      add(g, col, W - (STAIR.x1 + hw), th, D, (STAIR.x1 + hw) / 2, y - th, 0);
      // Streifen der Treppenspalte – ohne das Loch der ankommenden Treppe
      const hole = k > 0 ? STAIR.seg[k - 1] : null, sw = STAIR.x1 - (-hw), sx = (-hw + STAIR.x1) / 2;
      if (!hole) add(g, col, sw, th, D, sx, y - th, 0);
      else { add(g, col, sw, th, hole[0] + hd, sx, y - th, (-hd + hole[0]) / 2); add(g, col, sw, th, hd - hole[1], sx, y - th, (hole[1] + hd) / 2); }
    }
    // Treppen
    for (let k = 0; k < 3; k++) { const [a, b] = STAIR.seg[k], n = 14; for (let i = 0; i < n; i++) { const u = (i + .5) / n; add(g, '#e8e2d8', STAIR.x1 - STAIR.x0, .25, (b - a) / n, (STAIR.x0 + STAIR.x1) / 2, DECK[k] + (DECK[k + 1] - DECK[k]) * (1 - u) - .25, a + (b - a) * u); } add(g, '#c8b080', .1, 1, b - a, STAIR.x1 + .05, DECK[k] + (DECK[k + 1] - DECK[k]) / 2, (a + b) / 2); }
    deck1(g); deck2(g); deck3(g); deck4(g);
    // Schornsteine + Name
    for (let k = 0; k < 2; k++) { const f = new T.Mesh(new T.CylinderGeometry(2.8, 3.4, 10, 16), L.mat('#c02a2a')); f.position.set(0, DECK[3] + 5, -20 - k * 16); g.add(f); add(g, '#1a1a1a', 6.4, 1.2, 6.4, 0, DECK[3] + 10, -20 - k * 16); }
    const nm = new T.Mesh(new T.PlaneGeometry(22, 2.6), new T.MeshBasicMaterial({ map: L.textTex('ALTHEIM-STERN', 1024, 120, 'rgba(0,0,0,0)', '#1e3a6a', 'bold 90px Georgia'), transparent: true, side: T.DoubleSide }));
    nm.position.set(-hw - .25, 3.2, 30); nm.rotation.y = -Math.PI / 2; g.add(nm); const nm2 = nm.clone(); nm2.position.x = hw + .25; nm2.rotation.y = Math.PI / 2; g.add(nm2);
    return g;
  }
  function deck1(g) {
    const y = DECK[0];
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) add(g, '#ffd040', .15, .02, 5, s * 4 + s * 3.2 * 0, y + .01, -50 + i * 12);
    for (let i = 0; i < 8; i++) add(g, '#ffffff', 22, .02, .15, 3, y + .01, -53 + i * 12);
    add(g, '#3a3e46', 3, 2.6, 3, 10, y, 40); add(g, '#ffd040', .1, .5, 2.6, 8.45, y + 1.4, 40);
    const sign = new T.Mesh(new T.PlaneGeometry(8, 1.4), new T.MeshBasicMaterial({ map: L.textTex('🚗 AUTODECK', 512, 90, '#1e3a6a', '#ffffff', 'bold 52px Arial') })); sign.position.set(0, y + 3.2, 60); sign.rotation.y = Math.PI; g.add(sign);
    const l = new T.PointLight(0xfff0d0, .9, 70, 1.6); l.position.set(0, y + 3.8, 0); g.add(l);
  }
  function deck2(g) {
    const y = DECK[1];
    // Restaurant: runde Tische mit Stühlen, Buffet, Klavier, Kronleuchter
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const x = -6 + i * 6, z = 10 + j * 9; const t = new T.Mesh(new T.CylinderGeometry(1.3, 1.3, .1, 16), L.mat('#ffffff')); t.position.set(x, y + .85, z); g.add(t);
      add(g, '#5a3a22', .2, .85, .2, x, y, z);
      for (let c = 0; c < 4; c++) { const a = c * 1.571; add(g, '#a02a3a', .6, .5, .6, x + Math.cos(a) * 1.9, y, z + Math.sin(a) * 1.9); add(g, '#a02a3a', .6, .6, .12, x + Math.cos(a) * 2.2, y + .5, z + Math.sin(a) * 2.2).rotation.y = -a + Math.PI / 2; }
      const cdl = new T.Mesh(L.GEO.sph, basic(0xffe0a0)); cdl.scale.setScalar(.12); cdl.position.set(x, y + 1.05, z); g.add(cdl);
    }
    add(g, '#ececec', 14, 1, 1.6, 4, y, 52); for (let k = 0; k < 9; k++) { const f = new T.Mesh(L.GEO.sph, L.mat(['#ff8a2a', '#ffd040', '#60c040', '#d04040', '#f0e0c0'][k % 5])); f.scale.set(.45, .25, .45); f.position.set(-2 + k * 1.5, y + 1.1, 52); g.add(f); }
    const sg = new T.Mesh(new T.PlaneGeometry(8, 1.4), new T.MeshBasicMaterial({ map: L.textTex('🍽️ RESTAURANT & BUFFET', 512, 90, '#5a1a2a', '#ffe0a0', 'bold 40px Georgia') })); sg.position.set(4, y + 3, 53.3); sg.rotation.y = Math.PI; g.add(sg);
    add(g, '#111111', 2.4, 1, 1.4, 10, y, -6); add(g, '#111111', 2.4, .1, 1.6, 10, y + 1, -6); for (let k = 0; k < 3; k++) add(g, '#5a3a22', .1, .7, .1, 9 + k, y, -6.5);
    for (const z of [-10, 15, 40]) { const ch = new T.Mesh(new T.OctahedronGeometry(.8, 0), basic(0xfff0c0)); ch.position.set(3, y + 3.9, z); g.add(ch); }
    const l = new T.PointLight(0xffd8a0, 1, 70, 1.6); l.position.set(3, y + 3.6, 20); g.add(l);
  }
  function deck3(g) {
    const y = DECK[2];
    // Kino: Leinwand + Sofas
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const st = new T.CanvasTexture(c); SHIP.screen = { c, t: st };
    const scr = new T.Mesh(new T.PlaneGeometry(14, 6.4), new T.MeshBasicMaterial({ map: st })); scr.position.set(3, y + 3.6, 62); scr.rotation.y = Math.PI; g.add(scr);
    for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) { const x = -3 + k * 6, z = 44 - r * 6; add(g, ['#3a5aa0', '#a03a5a', '#3a8a6a'][r], 4.6, .6, 1.6, x, y, z); add(g, ['#2a4a90', '#902a4a', '#2a7a5a'][r], 4.6, 1, .5, x, y + .6, z - .8); }
    // Arcade-Automaten
    for (let k = 0; k < 6; k++) { const x = 12.5, z = -10 + k * 3.2; add(g, '#1a1a2a', 1.6, 2.4, 1.2, x, y, z); const s = new T.Mesh(new T.PlaneGeometry(1.2, .9), basic(new T.Color().setHSL(k / 6, 1, .55))); s.position.set(x - .61, y + 1.6, z); s.rotation.y = -Math.PI / 2; g.add(s); SHIP.dance.push(s); }
    // Lounge: Sessel, Teppich, Kabinentüren
    add(g, '#6a2a5a', 12, .02, 14, 0, y + .01, -20);
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; add(g, '#e8d8b0', 1.4, .9, 1.4, Math.cos(a) * 4, y, -20 + Math.sin(a) * 4); }
    for (let k = 0; k < 10; k++) { add(g, '#8a5a3a', .1, 2.2, 1.2, 14.7, y, -60 + k * 5); add(g, '#ffd040', .12, .1, .1, 14.6, y + 1.2, -59.7 + k * 5); }
    const sg = new T.Mesh(new T.PlaneGeometry(8, 1.4), new T.MeshBasicMaterial({ map: L.textTex('🎬 KINO · 🕹️ ARCADE · 🛋️ LOUNGE', 512, 90, '#2a1a4a', '#c0a0ff', 'bold 30px Arial') })); sg.position.set(3, y + 3.7, 30); sg.rotation.y = Math.PI; g.add(sg);
    const l = new T.PointLight(0xc0a0ff, .9, 70, 1.6); l.position.set(3, y + 3.6, 0); g.add(l);
  }
  function deck4(g) {
    const y = DECK[3];
    // Pool + Wasser
    add(g, '#e8f0f8', 12, .6, 18, 2, y, 10);
    const water = new T.Mesh(new T.PlaneGeometry(11, 17), new T.MeshLambertMaterial({ color: 0x3ab0e8, transparent: true, opacity: .85, emissive: 0x0a3050 })); water.rotation.x = -Math.PI / 2; water.position.set(2, y + .55, 10); g.add(water); SHIP.water = water;
    // Rutsche (Spirale)
    const pts = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 3, h = 9 * (1 - i / 40); pts.push(new T.Vector3(-8 + Math.cos(a) * 3, y + .8 + h, 0 + Math.sin(a) * 3)); } pts.push(new T.Vector3(-3, y + .7, 6));
    const sl = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 80, .7, 8, false), L.mat('#ffd040')); g.add(sl);
    add(g, '#c02a2a', .4, 9.8, .4, -8, y, 0);
    // Liegen + Schirme
    const tow = ['#ff5a8a', '#40a0ff', '#ffd040', '#60e080'];
    for (let k = 0; k < 12; k++) { const x = (k % 2 ? 1 : -1) * 11, z = -8 + Math.floor(k / 2) * 5; add(g, '#ffffff', 1.3, .45, 2.5, x, y, z); add(g, tow[k % 4], 1.1, .06, 1.9, x, y + .48, z + .1); }
    for (let k = 0; k < 4; k++) { const x = (k % 2 ? 1 : -1) * 9, z = -4 + Math.floor(k / 2) * 12; add(g, '#888', .08, 2.6, .08, x, y, z); const u = new T.Mesh(L.GEO.cone, L.mat(k % 2 ? '#ff5a5a' : '#ffd040')); u.scale.set(2, .6, 2); u.position.set(x, y + 2.8, z); g.add(u); }
    // Bar
    add(g, '#5a3a20', 7, 1.1, 1.4, 4, y, -12); add(g, '#2a2a2a', 7.2, .1, 1.6, 4, y + 1.1, -12);
    for (let k = 0; k < 5; k++) add(g, '#c02a2a', .55, .8, .55, 1.6 + k * 1.2, y, -10.6);
    for (const [c, x] of [['#40c0ff', 2.5], ['#ff8a2a', 4], ['#60e080', 5.5]]) add(g, c, .3, .35, .3, x, y + 1.2, -12);
    // Tanzfläche
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const t2 = new T.Mesh(box(), new T.MeshBasicMaterial({ color: 0xffffff })); t2.scale.set(1.4, .05, 1.4); t2.position.set(-5 + i * 1.45, y + .01, 30 + j * 1.45); g.add(t2); SHIP.dance.push(t2); }
    // Whirlpool
    const hot = new T.Mesh(new T.CylinderGeometry(2.4, 2.4, .7, 20), L.mat('#e8f0f8')); hot.position.set(9, y + .35, 30); g.add(hot); const hw2 = new T.Mesh(new T.CircleGeometry(2.1, 20), new T.MeshLambertMaterial({ color: 0x60d0ff, emissive: 0x104050 })); hw2.rotation.x = -Math.PI / 2; hw2.position.set(9, y + .72, 30); g.add(hw2);
    // Palmen
    for (const [x, z] of [[-12, 22], [12, 18], [-12, 44], [12, 44]]) { add(g, '#8a5a3a', .9, .7, .9, x, y, z); const tr = new T.Mesh(L.GEO.cylB, L.mat('#7a5a3a')); tr.scale.set(.18, 3.6, .18); tr.position.set(x, y + .7, z); g.add(tr); for (let l = 0; l < 6; l++) { const lf = new T.Mesh(box(), L.mat('#3a9a3a')); lf.scale.set(.5, .06, 2.4); const a = l * 1.05; lf.position.set(x + Math.sin(a) * 1, y + 4.2, z + Math.cos(a) * 1); lf.rotation.set(-.4, a, 0); g.add(lf); } }
    // Lichterketten
    for (const s of [-1, 1]) for (let k = 0; k < 30; k++) { const b = new T.Mesh(L.GEO.sph, basic([0xff4060, 0xffd040, 0x40c0ff, 0x60ff80][k % 4])); b.scale.setScalar(.14); b.position.set(s * (W / 2 - .3), y + 3.4 - Math.abs(Math.sin(k / 29 * Math.PI)) * .7, -D / 2 + 8 + k * 4.6); g.add(b); }
    // Brücke vorne mit Steuerrad
    add(g, '#f4f4f2', 18, 4, 9, 0, y, 58); add(g, '#20303e', 18.1, 1.4, 9.1, 0, y + 2.3, 58);
    const wheel = new T.Mesh(new T.TorusGeometry(.8, .08, 6, 16), L.mat('#7a4a22')); wheel.position.set(0, y + 1.6, 53.2); g.add(wheel); SHIP.wheel = wheel;
    add(g, '#3a3a3a', .2, 1.4, .2, 0, y, 53.4);
  }

  // ---------- Begehbarkeit ----------
  function toLocal(x, z) { const c = Math.cos(SHIP.yaw), s = Math.sin(SHIP.yaw), dx = x - SHIP.x, dz = z - SHIP.z; return [dx * c - dz * s, dx * s + dz * c]; }
  function toWorld(lx, lz) { const c = Math.cos(SHIP.yaw), s = Math.sin(SHIP.yaw); return [SHIP.x + lx * c + lz * s, SHIP.z - lx * s + lz * c]; }
  const shipY = () => (SHIP.g ? SHIP.g.position.y : 0);
  function inStair(lx, lz, k) { const s = STAIR.seg[k]; return lx > STAIR.x0 - .2 && lx < STAIR.x1 + .2 && lz > s[0] && lz < s[1]; }
  function gangway(lx, lz) { return !SHIP.voy && lz > -2.2 && lz < 2.2 && lx < -W / 2 && lx > -W / 2 - SHIP.gang; }
  function floorLocal(lx, lz, y) {
    const by = shipY(); let best = null;
    const cand = (h) => { if (h <= y - by + .75 && (best === null || h > best)) best = h; };
    if (gangway(lx, lz)) { const u = (lx + W / 2 + SHIP.gang) / SHIP.gang; cand(.2 + u * (DECK[0] - .2)); }
    const bowR = lz > D / 2 ? Math.max(0, 1 - (lz - D / 2) / (W * .8)) * W / 2 : W / 2;
    if (Math.abs(lx) > bowR - .2 || lz < -D / 2 + .3 || lz > D / 2 + W * .78) return best === null ? null : best + by;
    for (let k = 0; k < 4; k++) { if (k > 0 && inStair(lx, lz, k - 1)) continue; if (lz > D / 2 && k < 3) continue; cand(DECK[k]); }
    for (let k = 0; k < 3; k++) if (inStair(lx, lz, k)) { const s = STAIR.seg[k], u = (lz - s[0]) / (s[1] - s[0]); cand(DECK[k] + (DECK[k + 1] - DECK[k]) * (1 - u)); }
    return best === null ? null : best + by;
  }
  const ofa = L.floorAt;
  L.floorAt = function (x, z, y) {
    if (SHIP.g && SHIP.g.visible && Math.abs(x - SHIP.x) < 140 && Math.abs(z - SHIP.z) < 140) { const [lx, lz] = toLocal(x, z); const f = floorLocal(lx, lz, y || 0); if (f !== null) return f; }
    return ofa ? ofa(x, z, y) : null;
  };
  const onDeck = () => { if (!SHIP.g || P.vehicle || !P.alive) return false; const [lx, lz] = toLocal(P.x, P.z); return (P.y || 0) > shipY() + 1 && Math.abs(lx) < W / 2 + .3 && lz > -D / 2 - .5 && lz < D / 2 + W * .8; };

  // ---------- Fahren ----------
  const docks = () => (L._cruise ? L._cruise.docks : []);
  function startVoyage(toId, remote) {
    if (!SHIP.g || SHIP.voy) return;
    const to = toId === 'tour' ? null : docks().find((d) => d.id === toId); if (toId !== 'tour' && !to) return;
    const path = [];
    if (toId === 'tour') { const R0 = 1640; path.push([SHIP.x + 60, SHIP.z], [R0, -R0], [-R0, -R0], [-R0, R0], [R0, R0], [R0, 900], [1540, 900]); }
    else { const a = Math.atan2(to.sx - SHIP.x, to.sz - SHIP.z); path.push([SHIP.x + Math.sin(a) * 80, SHIP.z + Math.cos(a) * 80], [to.sx, to.sz]); }
    SHIP.voy = { to, tour: toId === 'tour', path, i: 0, spd: 0, max: toId === 'tour' ? 24 : 45, back: false };
    const fromDock = docks().find((d) => d.id === SHIP.dock); if (fromDock && fromDock.model) fromDock.model.visible = true;
    if (to && to.model) to.model.visible = false;
    // Fahrzeug am Anleger mitnehmen
    const v = L.myVeh, t = v && v.t;
    if (!remote && v && L.ents.vehicles.includes(v) && !t.police && !t.boat && !t.sub && !t.plane && v.hp > 0 && !v.occupied && P.vehicle !== v && Math.hypot(v.x - SHIP.x, v.z - SHIP.z) < 140) {
      SHIP.veh = v; v.rig.root.visible = false; v.x = v.z = 1e7; SHIP.vehClone = L.buildVehicle(v.type, v.cust).root; SHIP.vehClone.position.set(4, DECK[0], -30); SHIP.g.add(SHIP.vehClone);
      L.msg('🚗 Dein ' + t.name + ' steht auf dem Autodeck (Deck 1).', 4000);
    }
    L.voyageOn = true; L.snd.horn && L.snd.horn({ x: SHIP.x, y: 20, z: SHIP.z });
    if (onDeck() || !remote) L.banner('🛳️ LEINEN LOS!', SHIP.voy.tour ? 'Rundfahrt um die Heimatinsel – chillt an Deck! (Kapitän: E am Steuerrad = zurück)' : 'Kurs auf ' + to.name + ' – 4 Decks zum Chillen!');
    if (!remote && L.mp && L.net && L.net.role !== 'solo') L.mp.send({ t: 'cruise', a: 'go', to: toId });
  }
  function headBack(remote) {
    const V = SHIP.voy; if (!V || V.back) return; V.back = true; V.tour = false; V.to = docks().find((d) => d.id === 'home'); V.path = [[1600, SHIP.z > 900 ? 1100 : 700], [1540, 900]]; V.i = 0;
    L.msg('🛳️ Der Kapitän fährt zurück zum Heimathafen.', 3000);
    if (!remote && L.mp && L.net && L.net.role !== 'solo') L.mp.send({ t: 'cruise', a: 'back' });
  }
  SHIP.start = (id) => startVoyage(id);
  L.cruiseRemote = function (m) { if (m.a === 'go') startVoyage(m.to, true); if (m.a === 'back') headBack(true); };
  function arrive() {
    const V = SHIP.voy, to = V.to; SHIP.voy = null; L.voyageOn = false; SHIP.dock = to ? to.id : 'home';
    const home = !to || to.id === 'home'; SHIP.x = to ? to.sx : 1540; SHIP.z = to ? to.sz : 900; SHIP.yaw = home ? 0 : (to.yaw || 0) - Math.PI / 2; SHIP.gang = home ? 34 : Math.max(20, Math.hypot(to.x - to.sx, to.z - to.sz) - W / 2 + 4); place();
    L.snd.horn && L.snd.horn({ x: SHIP.x, y: 20, z: SHIP.z });
    if (onDeck()) L.msg('🛳️ Angekommen: ' + (to ? to.name : 'Heimat') + ' – über den Laufsteg (Deck 1, Westseite) an Land.', 6000);
    if (SHIP.veh) {
      const v = SHIP.veh, [gx, gz] = toWorld(-W / 2 - 40, 0); let sp = { x: gx, z: gz };
      for (let k = 0; k < 80; k++) { const a = k * .8, d = 4 + k * .7, x = gx + Math.sin(a) * d, z = gz + Math.cos(a) * d; if (L.waterDepth(x, z) < -.2 && !L.queryBoxes(x, z, 3).length) { sp = { x, z }; break; } }
      v.x = sp.x; v.z = sp.z; v.yaw = 0; v.speed = 0; v.alt = 0; v.vy = 0; v.sink = 0; v.isl = L.islandAt ? L.islandAt(sp.x, sp.z) : null; v.rig.root.visible = true; v.rig.root.position.set(v.x, 0, v.z);
      if (SHIP.vehClone) SHIP.g.remove(SHIP.vehClone); SHIP.vehClone = null; SHIP.veh = null;
      if (L.mp && L.mp.send) L.mp.send({ t: 'vmove', id: v.id, x: v.x, z: v.z, yaw: v.yaw });
      L.msg('🚗 Dein Fahrzeug steht an Land beim Anleger.', 5000);
    }
  }
  function place() { if (!SHIP.g) return; if (SHIP.plank) { SHIP.plank.visible = !SHIP.voy; const L2 = SHIP.gang, h = DECK[0] - .2; SHIP.plank.scale.set(Math.hypot(L2, h), .25, 2.6); SHIP.plank.position.set(-W / 2 - L2 / 2, .2 + h / 2 - .12, 0); SHIP.plank.rotation.set(0, 0, Math.atan2(h, L2)); } SHIP.g.position.set(SHIP.x, SHIP.g.position.y, SHIP.z); SHIP.g.rotation.set(0, SHIP.yaw, SHIP.g.rotation.z); }
  function updateVoyage(dt) {
    const V = SHIP.voy; if (!V) return;
    const tgt = V.path[V.i], dx = tgt[0] - SHIP.x, dz = tgt[1] - SHIP.z, dist = Math.hypot(dx, dz);
    const last = V.i === V.path.length - 1;
    V.spd = Math.min(V.max, V.spd + dt * 3); if (last && dist < 120) V.spd = Math.max(3, Math.min(V.spd, dist * .25));
    const want = Math.atan2(dx, dz); SHIP.yaw += L.angDiff(SHIP.yaw, want) * Math.min(1, dt * .35);
    const step = Math.min(dist, V.spd * dt);
    const ox = SHIP.x, oz = SHIP.z, oyaw = SHIP.yaw;
    SHIP.x += Math.sin(SHIP.yaw) * step; SHIP.z += Math.cos(SHIP.yaw) * step;
    if (dist < (last ? 4 : 60)) { if (last) { arrive(); return; } V.i++; }
    void ox; void oz; void oyaw;
    if (Math.random() < dt * 20) L.fx('#f0f8ff', SHIP.x - Math.sin(SHIP.yaw) * 80, 0, SHIP.z - Math.cos(SHIP.yaw) * 80, 3, 3, { size: 1, life: 1.5 });
  }
  // Spieler an Deck fährt mit (lokale Koordinaten merken)
  function carry(before) {
    if (before) { SHIP.onboard = onDeck(); if (SHIP.onboard) { [SHIP.lx, SHIP.lz] = toLocal(P.x, P.z); SHIP.ly = (P.y || 0) - shipY(); } return; }
    if (!SHIP.onboard) return;
    const [x, z] = toWorld(SHIP.lx, SHIP.lz); P.x = x; P.z = z;
    if (SHIP.voy) { // an Bord bleiben
      const [lx, lz] = toLocal(P.x, P.z); const cx = L.clamp(lx, -W / 2 + .8, W / 2 - .8), cz = L.clamp(lz, -D / 2 + 1, D / 2 + 8); if (cx !== lx || cz !== lz) { [P.x, P.z] = toWorld(cx, cz); }
      if ((P.y || 0) < shipY() + DECK[0] - .5) { P.y = shipY() + DECK[0] + .2; P.vy = 0; }
    }
  }

  // ---------- Kapitän & Ticket ----------
  let pick = null;
  function nearWheel() { if (!SHIP.g || P.vehicle) return false; const [lx, lz] = toLocal(P.x, P.z); return Math.abs(lx) < 3 && Math.abs(lz - 53) < 3 && (P.y || 0) > shipY() + DECK[3] - 1; }
  function nearTicket() { if (!SHIP.g || P.vehicle || SHIP.voy) return false; const [lx, lz] = toLocal(P.x, P.z); return lx < -W / 2 + 4 && lx > -W / 2 - 6 && Math.abs(lz) < 4 && Math.abs((P.y || 0) - shipY() - DECK[0]) < 2.5; }
  function openPick() {
    if (!pick) {
      pick = document.createElement('div'); pick.className = 'overlay'; pick.id = 'cruise2';
      pick.innerHTML = '<div class="panel"><h2>🛳️ Altheim-Stern <small>Wohin geht die Fahrt?</small></h2><p class="small">Alle an Bord fahren mit – auch deine Freunde. Dein Fahrzeug am Anleger kommt aufs Autodeck.</p><div id="c2List" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px;margin:10px 0"></div><button class="btn" id="c2X">Abbrechen</button></div>';
      document.getElementById('hud').parentNode.appendChild(pick); pick.querySelector('#c2X').onclick = closePick;
    }
    const list = pick.querySelector('#c2List'); list.innerHTML = '';
    const opts = [['tour', '🌊 Rundfahrt (chillen)']].concat(docks().filter((d) => d.id !== SHIP.dock).map((d) => [d.id, d.name]));
    opts.forEach(([id, n], i) => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = (i + 1) + ') ' + n; b.onclick = () => { closePick(); startVoyage(id); }; list.appendChild(b); });
    pick.hidden = false; L.uiBlock = true; if (L.unlock) L.unlock();
  }
  function closePick() { if (pick) pick.hidden = true; L.uiBlock = false; }
  document.addEventListener('keydown', (e) => { if (!pick || pick.hidden) return; const n = parseInt(e.key, 10), bs = [...pick.querySelectorAll('#c2List button')]; if (n >= 1 && n <= bs.length) { e.preventDefault(); bs[n - 1].click(); } if (e.key === 'Escape') closePick(); });
  L.cruiseHint = function () {
    if (nearWheel()) return SHIP.voy ? (SHIP.voy.back ? '🛳️ Fahrt zurück zum Heimathafen …' : 'E: 🛳️ Kapitän: zurück zum Heimathafen') : 'E: 🛳️ Kapitän: Fahrt starten';
    if (nearTicket()) return 'E: 🎫 Kreuzfahrt: Ziel wählen';
    return L.cruiseHintOld ? L.cruiseHintOld() : null;
  };
  L.cruiseInteract = function () {
    if (nearWheel()) { if (SHIP.voy) headBack(); else openPick(); return true; }
    if (nearTicket()) { openPick(); return true; }
    if (L.cruiseHintOld && L.cruiseHintOld()) { // Ticket an einer Insel: das große Schiff holt dich ab
      const d = docks().find((q) => Math.hypot(P.x - q.x, P.z - q.z) < 3.2);
      if (d && !SHIP.voy && SHIP.dock !== d.id) { startVoyage(d.id); L.msg('🛳️ Der Altheim-Stern ist unterwegs zu dir!', 4000); return true; }
      if (d && SHIP.dock === d.id) { L.msg('🛳️ Das Schiff liegt hier – geh über den Laufsteg an Bord (Deck 1).', 3000); return true; }
    }
    return false;
  };

  // ---------- jedes Bild ----------
  let made = false;
  const oux = L.updateExtras;
  L.updateExtras = function (dt) {
    if (!made && L.scene && L._cruise) { made = true; SHIP.g = build(); L.scene.add(SHIP.g); SHIP.plank = new T.Mesh(new T.BoxGeometry(1, 1, 1), L.mat('#8a6a42')); SHIP.g.add(SHIP.plank); place(); if (L.POIS) L.POIS.push({ id: 'kreuzfahrt', name: 'Kreuzfahrtschiff (4 Decks)', x: 1540, z: 900, r: 20, icon: '🛳️', sub: true }); }
    carry(true);
    oux && oux(dt);
    updateVoyage(dt);
    if (SHIP.g) {
      const t = performance.now() / 1000;
      SHIP.g.position.y = SHIP.voy ? Math.sin(t * .7) * .3 : 0; SHIP.g.rotation.z = SHIP.voy ? Math.sin(t * .45) * .012 : 0; place();
      SHIP.dance.forEach((m, i) => m.material.color.setHSL(((i * .13 + Math.floor(t * 3) * .17) % 1), 1, .55));
      if (SHIP.water) SHIP.water.material.color.setHSL(.55, .7, .5 + Math.sin(t * 2) * .05);
      if (SHIP.wheel) SHIP.wheel.rotation.z = SHIP.voy ? Math.sin(t * .3) * .8 : 0;
      SHIP.scrT -= dt; if (SHIP.screen && SHIP.scrT <= 0 && Math.hypot(P.x - SHIP.x, P.z - SHIP.z) < 200) { SHIP.scrT = .15; drawScreen(t); }
    }
    carry(false);
  };
  function drawScreen(t) {
    const { c, t: tex } = SHIP.screen, g = c.getContext('2d');
    // kleiner Zeichentrick: Walross schwimmt übers Meer
    g.fillStyle = '#4ab0f0'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#2a70c0'; g.fillRect(0, 80, 256, 48);
    const x = (t * 40) % 300 - 30; g.fillStyle = '#8a6a4a'; g.beginPath(); g.ellipse(x, 78, 26, 14, 0, 0, 6.283); g.fill(); g.fillStyle = '#fff'; g.fillRect(x + 14, 84, 3, 12); g.fillRect(x + 20, 84, 3, 12);
    g.fillStyle = '#ffd040'; g.beginPath(); g.arc(220, 24, 14, 0, 6.283); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 14px Arial'; g.fillText('KINO: Walross-Abenteuer', 8, 18);
    tex.needsUpdate = true;
  }
  const ocx = L.clearExtras;
  L.clearExtras = function () { ocx && ocx(); if (SHIP.vehClone && SHIP.g) SHIP.g.remove(SHIP.vehClone); SHIP.vehClone = null; SHIP.veh = null; SHIP.voy = null; L.voyageOn = false; SHIP.x = 1540; SHIP.z = 900; SHIP.yaw = 0; SHIP.gang = 34; SHIP.dock = 'home'; place(); closePick(); };
  setTimeout(() => { if (L.round !== undefined) 0; }, 0);
})();
