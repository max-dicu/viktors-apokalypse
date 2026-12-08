'use strict';
// ⚔️ ARENA-KARTEN: drei kleine, symmetrische Kampf-Inseln im Südmeer (eigener Entwurf im Stil kompakter Arena-Shooter).
// Jede Karte: Mitte mit großem Gebäude, 4 Deckungs-Häuschen, 4 niedrige Mauern, 4 hohe Bäume, Kisten zum Hochspringen.
// Feste Spawnpunkte am Rand (hinter Deckung). Grenze = Ring (Klemme in arena.js) + sichtbarer Zaun/Hecke/Felsen.
(function () {
  const L = window.L, T = THREE;
  const R = 32; // Innenradius (begehbar)
  const DEF = [
    { id: 'oma', n: '🧶 Oma-Insel', x: 3000, z: -8600, ground: '#78b856', beach: '#e8dca0' },
    { id: 'russ', n: '🪆 Russland-Insel', x: -3000, z: -8600, ground: '#eef2f6', beach: '#cfd8e0' },
    { id: 'insel', n: '🏝️ Palmeninsel', x: 0, z: -9400, ground: '#e2cf94', beach: '#f0e2b0' }
  ];
  // Land für den Boden (seaFloor = 0) – außerdem „kein offenes Meer“ für Haie/Meeresriesen
  L.ARENA_ISL = DEF.map((d) => ({ id: 'arena_' + d.id, x: d.x, z: d.z, r: R + 12, arena: true }));
  for (const I of L.ARENA_ISL) L.ISLANDS.push(I);
  const rot = (x, z, k) => (k === 0 ? [x, z] : k === 1 ? [-z, x] : k === 2 ? [-x, -z] : [z, -x]);
  const SP = []; for (let k = 0; k < 4; k++) { SP.push(rot(28, 0, k)); SP.push(rot(19.8, 19.8, k)); }

  function builder(d) {
    const g = new T.Group(); g.position.set(d.x, 0, d.z); L.scene.add(g);
    const mats = {}; const M = (c, o) => { const k = c + (o ? JSON.stringify(o) : ''); return mats[k] || (mats[k] = L.mat(c, o)); };
    const mesh = (geo, c, x, y, z, sx, sy, sz, ry, sh) => { const m = new T.Mesh(geo, typeof c === 'string' ? M(c) : c); m.position.set(x, y, z); m.scale.set(sx, sy, sz); if (ry) m.rotation.y = ry; m.castShadow = sh !== false; m.receiveShadow = true; g.add(m); return m; };
    const BOX = new T.BoxGeometry(1, 1, 1), SPH = new T.SphereGeometry(1, 14, 10), CYL = new T.CylinderGeometry(1, 1, 1, 12), CONE = new T.ConeGeometry(1, 1, 4), ROCK = new T.DodecahedronGeometry(1, 0);
    const col = (x, z, w, dd, h) => L.addBox(d.x + x - w / 2, d.z + z - dd / 2, d.x + x + w / 2, d.z + z + dd / 2, h, 'arena');
    const box = (x, z, w, dd, h, c, noCol) => { mesh(BOX, c, x, h / 2, z, w, h, dd); if (!noCol) col(x, z, w, dd, h); };
    // Boden + Strand
    mesh(new T.CylinderGeometry(R + 6, R + 7, 2, 72), d.ground, 0, -0.999, 0, 1, 1, 1, 0, false);
    mesh(new T.CylinderGeometry(R + 12, R + 16, 2, 72), d.beach, 0, -1.08, 0, 1, 1, 1, 0, false);
    const wallSeg = (fn) => { const n = 44; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; fn(Math.sin(a) * (R + 1.2), Math.cos(a) * (R + 1.2), a, (2 * Math.PI * (R + 1.2)) / n); } };
    const spawnPads = (c) => { for (const [x, z] of SP) { const p = mesh(new T.CylinderGeometry(1.3, 1.3, 0.06, 20), M(c, { basic: true }), x, 0.03, z, 1, 1, 1, 0, false); p.material.transparent = true; p.material.opacity = 0.5; } };
    if (d.id === 'oma') {
      // Mitte: Omas Häuschen
      box(0, 0, 7, 7, 3.2, '#f6efe2'); mesh(CONE, '#c8403a', 0, 4.5, 0, 5.6, 2.6, 5.6, Math.PI / 4);
      for (let k = 0; k < 4; k++) { const [x, z] = rot(0, 3.52, k); mesh(BOX, '#5a3a22', x, 1, z, k % 2 ? 0.05 : 1.1, 2, k % 2 ? 1.1 : 0.05); const [wx, wz] = rot(2, 3.53, k); mesh(BOX, '#9ad0f0', wx, 2, wz, k % 2 ? 0.05 : 1, 0.9, k % 2 ? 1 : 0.05); }
      wallSeg((x, z, a, len) => mesh(BOX, '#3e7a30', x, 1.2, z, len + 0.3, 2.4, 1.1, a));
      for (let k = 0; k < 4; k++) {
        let [x, z] = rot(12, 9, k); box(x, z, 3, 3, 2.6, '#8a5a32'); mesh(BOX, '#3a6a3a', x, 2.75, z, 3.4, 0.3, 3.4);
        [x, z] = rot(20, 0, k); box(x, z, k % 2 ? 5 : 1, k % 2 ? 1 : 5, 1.3, '#4a8a3a');
        [x, z] = rot(19, 14, k); box(x, z, 0.8, 0.8, 6, '#6a4a2a'); mesh(SPH, '#4a9a3a', x, 6, z, 2.4, 2, 2.4); for (let j = 0; j < 6; j++) mesh(SPH, '#e03030', x + Math.sin(j) * 2, 5.4 + (j % 3) * 0.5, z + Math.cos(j) * 2, 0.22, 0.22, 0.22);
        [x, z] = rot(7, 16, k); box(x, z, 2, 2, 1.4, '#e8c860'); [x, z] = rot(9.2, 16, k); box(x, z, 1.5, 1.5, 0.8, '#e8c860');
        // Gartenzwerg + Blumen (nur Deko)
        [x, z] = rot(25, -7, k); mesh(CYL, '#3a6ac0', x, 0.3, z, 0.25, 0.6, 0.25); mesh(SPH, '#f0c8a0', x, 0.75, z, 0.2, 0.2, 0.2); mesh(CONE, '#d03030', x, 1.1, z, 0.22, 0.5, 0.22);
        for (let j = 0; j < 10; j++) { const [fx, fz] = rot(15 + Math.sin(j * 3.1) * 7, -12 + Math.cos(j * 2.3) * 4, k); mesh(SPH, ['#ff6a8a', '#ffffff', '#ffe040', '#a070ff'][j % 4], fx, 0.25, fz, 0.18, 0.18, 0.18, 0, false); }
      }
      spawnPads('#ff8fc0');
    } else if (d.id === 'russ') {
      // Mitte: Turm mit Zwiebelkuppel
      box(0, 0, 6, 6, 5, '#f4f2ec'); mesh(CYL, '#e8e4da', 0, 6, 0, 2, 2, 2); mesh(SPH, '#2a6ac0', 0, 8.2, 0, 2.3, 2.9, 2.3); mesh(CONE, '#e8b830', 0, 11.4, 0, 0.5, 1.6, 0.5);
      for (let k = 0; k < 4; k++) { const [x, z] = rot(0, 3.02, k); mesh(BOX, '#5a3a22', x, 1.1, z, k % 2 ? 0.05 : 1.3, 2.2, k % 2 ? 1.3 : 0.05); }
      wallSeg((x, z, a, len) => { for (let j = -1; j <= 1; j++) mesh(CYL, '#7a5030', x + Math.cos(a) * j * len / 3, 1.6, z - Math.sin(a) * j * len / 3, 0.8, 3.2, 0.8); });
      for (let k = 0; k < 4; k++) {
        let [x, z] = rot(12, 9, k); box(x, z, 3, 3, 2.6, '#7a4a2a'); mesh(BOX, '#f4f8ff', x, 2.8, z, 3.5, 0.4, 3.5); mesh(BOX, '#e8c860', x, 1.4, z + (k % 2 ? 0 : 1.52), 0.9, 0.8, 0.04);
        [x, z] = rot(20, 0, k); box(x, z, k % 2 ? 5 : 1, k % 2 ? 1 : 5, 1.3, '#f4f8ff');
        [x, z] = rot(19, 14, k); box(x, z, 0.6, 0.6, 7, '#f2f2ee'); for (let j = 0; j < 7; j++) mesh(BOX, '#202020', x, 0.6 + j * 0.9, z, 0.62, 0.08, 0.3); mesh(SPH, '#b8c840', x, 7, z, 2, 2.4, 2);
        // Matroschka (Deckung) + Holzkiste
        [x, z] = rot(7, 16, k); col(x, z, 1.6, 1.6, 2.2); mesh(SPH, '#d03030', x, 0.75, z, 0.85, 0.85, 0.85); mesh(SPH, '#d03030', x, 1.75, z, 0.6, 0.65, 0.6); mesh(SPH, '#f8e0c8', x, 1.85, z + (k % 2 ? 0 : 0.42) * (k < 2 ? 1 : -1), 0.32, 0.3, 0.32); mesh(SPH, '#e8c040', x, 0.9, z, 0.88, 0.25, 0.88);
        [x, z] = rot(9.4, 16, k); box(x, z, 1.5, 1.5, 0.9, '#9a6a3a');
      }
      spawnPads('#60a0ff');
    } else {
      // Mitte: Strandhütte mit Palmdach
      box(0, 0, 6, 6, 3, '#a8784a'); mesh(CONE, '#7a9a3a', 0, 4.2, 0, 5.2, 2.4, 5.2, Math.PI / 4);
      for (let k = 0; k < 4; k++) { const [x, z] = rot(0, 3.02, k); mesh(BOX, '#3a2a1a', x, 1, z, k % 2 ? 0.05 : 1.2, 2, k % 2 ? 1.2 : 0.05); }
      wallSeg((x, z, a, len) => mesh(ROCK, '#8a8a84', x, 1, z, len * 0.75, 2.2, 1.6, a));
      for (let k = 0; k < 4; k++) {
        let [x, z] = rot(12, 9, k); box(x, z, 3, 3, 1.3, '#b08850'); mesh(BOX, '#b08850', x, 1.95, z, 2, 1.3, 2); col(x, z, 2, 2, 2.6);
        [x, z] = rot(20, 0, k); col(x, z, k % 2 ? 5 : 1, k % 2 ? 1 : 5, 1.1); { const m = mesh(CYL, '#8a6a4a', x, 0.55, z, 0.55, 5, 0.55); m.rotation.set(Math.PI / 2, 0, 0); if (k % 2) m.rotation.set(0, 0, Math.PI / 2); }
        [x, z] = rot(19, 14, k); box(x, z, 0.7, 0.7, 7, '#9a7a50'); for (let j = 0; j < 6; j++) { const f = mesh(BOX, '#3a9a3a', x + Math.sin(j) * 1.4, 7, z + Math.cos(j) * 1.4, 0.6, 0.12, 3); f.rotation.set(-0.4, j, 0); } mesh(SPH, '#6a4a2a', x, 6.8, z, 0.35, 0.35, 0.35);
        [x, z] = rot(7, 16, k); col(x, z, 2, 2, 1.5); mesh(ROCK, '#9a9a92', x, 0.75, z, 1.2, 0.9, 1.2); [x, z] = rot(9.2, 16, k); col(x, z, 1.4, 1.4, 0.8); mesh(ROCK, '#8a8a84', x, 0.4, z, 0.8, 0.55, 0.8);
      }
      spawnPads('#ffd84a');
    }
    return g;
  }
  L.ARENA_MAPS = DEF.map((d, i) => ({
    n: d.n, r: R + 1, id: d.id,
    c: () => ({ x: d.x, z: d.z }),
    spawns: SP.map(([x, z]) => ({ x: d.x + x, z: d.z + z })),
    build: () => { if (!d.g) d.g = builder(d); return d.g; }
  }));
})();
