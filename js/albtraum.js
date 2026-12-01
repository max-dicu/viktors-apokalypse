'use strict';
// Albtraum-Monster (eigene Entwürfe): Die Mutter, Der Zahnmann, Das Flüsterkind.
// Sie nutzen die normale Monster-KI (hören, jagen, packen) – nur Aussehen, Bewegung und Geräusche sind neu.
(function () {
  const L = window.L, T = THREE;
  if (!L.MK) return;
  const G = () => L.GEO;
  function part(geo, color, sx, sy, sz, x, y, z, parent, o) { const m = new T.Mesh(geo, L.mat(color, o)); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = !(o && o.noShadow); if (parent) parent.add(m); return m; }
  const grp = (parent, x, y, z) => { const g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); if (parent) parent.add(g); return g; };
  function limb(parent, x, y, z, w, l1, l2, c1, c2) { const a = grp(parent, x, y, z); part(G().box, c1, w, l1, w, 0, -l1 / 2, 0, a); const b = grp(a, 0, -l1, 0); part(G().box, c2 || c1, w * 0.85, l2, w * 0.85, 0, -l2 / 2, 0, b); return { a, b }; }
  const out = (root, body, hips, torso, head, legs, arms, hipY, extra) => { root.traverse((o) => { if (o.isMesh && o.castShadow !== false) o.castShadow = true; }); return Object.assign({ root, body, hips, torso, head, legs: legs.map((l) => ({ leg: l.a, knee: l.b })), arms: arms.map((l) => ({ arm: l.a, elbow: l.b })), hipY }, extra); };
  const dark = { noShadow: true };

  // ---------- DIE MUTTER: 4,5 m, Nachthemd, Kopf verkehrt herum, trägt ein Bündel, das sich bewegt ----------
  L.buildMutter = function () {
    const root = new T.Group(), body = grp(root), hipY = 2.4, hips = grp(body, 0, hipY, 0), box = G().box, sph = G().sph;
    const gown = '#b9b09a', skin = '#a9a39a', hair = '#0b0a0a';
    const legs = [-1, 1].map((s) => limb(hips, s * 0.12, 0, 0, 0.09, 1.22, 1.2, skin, '#8a847c'));
    const torso = grp(hips);
    part(box, gown, 0.5, 1.5, 0.3, 0, 0.75, 0, torso);
    part(new T.CylinderGeometry(0.28, 0.62, 1, 10), gown, 1, 1.9, 1, 0, -0.75, 0, torso);
    for (let i = 0; i < 7; i++) part(box, '#5a2a1a', 0.08 + Math.random() * 0.12, 0.06 + Math.random() * 0.3, 0.02, (Math.random() - 0.5) * 0.4, -0.4 + Math.random() * 1.6, 0.16, torso, dark); // alte Flecken
    const arms = [-1, 1].map((s) => limb(torso, s * 0.3, 1.45, 0, 0.07, 1.55, 1.5, skin));
    for (const a of arms) for (let f = 0; f < 5; f++) { const fg = part(box, skin, 0.02, 0.5, 0.02, (f - 2) * 0.03, -1.7, 0, a.b); fg.rotation.z = (f - 2) * 0.1; }
    // Bündel im linken Arm, aus dem eine kleine graue Hand schaut
    const bundle = grp(arms[0].b, 0.1, -0.9, 0.25);
    part(sph, '#d8d0c0', 0.3, 0.22, 0.42, 0, 0, 0, bundle);
    part(box, '#7a1a14', 0.05, 0.2, 0.03, 0.05, 0.05, 0.3, bundle, dark);
    const baby = grp(bundle, 0, 0.12, 0.38); part(box, '#8a8f98', 0.05, 0.16, 0.05, 0, 0.08, 0, baby); for (let f = 0; f < 4; f++) part(box, '#8a8f98', 0.012, 0.07, 0.012, -0.018 + f * 0.012, 0.2, 0, baby);
    const neck = grp(torso, 0, 1.5, 0); part(box, skin, 0.08, 0.45, 0.08, 0, 0.2, 0, neck);
    const head = grp(neck, 0, 0.45, 0);
    part(sph, skin, 0.2, 0.27, 0.21, 0, 0.2, 0, head);
    for (const s of [-1, 1]) part(sph, '#000000', 0.055, 0.075, 0.03, s * 0.08, 0.26, 0.18, head, dark);
    const mouth = part(sph, '#000000', 0.08, 0.15, 0.03, 0, 0.06, 0.19, head, dark);
    for (let i = 0; i < 18; i++) { const hs = part(box, hair, 0.03, 0.5 + Math.random() * 0.6, 0.03, (Math.random() - 0.5) * 0.34, 0.3, -0.12 + Math.random() * 0.12, head); hs.position.y = 0.42 - hs.scale.y / 2 * -1; }
    return out(root, body, hips, torso, head, legs, arms, hipY, { kind: 'mutter', neck, mouth, baby });
  };
  function lullaby(p, wrong) {
    const N = [659, 587, 523, 587, 659, 659, 659, 587, 587, 587];
    N.forEach((f, i) => L.tn && L.tn({ f: wrong ? f * (0.94 + Math.random() * 0.03) : f, fTo: wrong ? f * 0.7 : f * 0.995, dur: 0.42, type: 'triangle', vol: wrong ? 0.09 : 0.06, pos: p, delay: i * 0.38 }));
  }

  // ---------- DER ZAHNMANN: krabbelt rückwärts auf allen vieren, überall Zähne ----------
  L.buildZahnmann = function () {
    const root = new T.Group(), body = grp(root), hipY = 0.95, hips = grp(body, 0, hipY, 0), box = G().box, sph = G().sph, cone = G().cone;
    const skin = '#d8b8a8', gum = '#9a2a3a', tooth = '#f2ecd8';
    const legs = [-1, 1].map((s) => limb(hips, s * 0.22, 0, -0.1, 0.1, 0.6, 0.65, skin, '#c4a090'));
    const torso = grp(hips, 0, 0.05, 0);
    part(box, skin, 0.5, 0.32, 1.3, 0, 0, 0.6, torso);
    // Zahnreihen auf dem Rücken
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { part(box, gum, 0.06, 0.04, 0.08, s * 0.12, 0.17, 0.05 + i * 0.13, torso, dark); const t = part(cone, tooth, 0.05, 0.12, 0.05, s * 0.12, 0.24, 0.05 + i * 0.13, torso, dark); t.rotation.z = s * 0.2; }
    const arms = [-1, 1].map((s) => limb(torso, s * 0.24, -0.05, 1.15, 0.09, 0.62, 0.62, skin, '#c4a090'));
    const head = grp(torso, 0, 0.05, 1.4);
    part(sph, skin, 0.28, 0.25, 0.3, 0, 0, 0.05, head);
    const mouth = grp(head, 0, -0.02, 0.27); part(sph, '#1a0006', 0.22, 0.16, 0.05, 0, 0, 0, mouth, dark);
    for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, t = part(cone, tooth, 0.03, 0.09, 0.03, Math.cos(a) * 0.19, Math.sin(a) * 0.13, 0.02, mouth, dark); t.rotation.z = a + Math.PI / 2; }
    for (const s of [-1, 1]) part(sph, '#ffffff', 0.05, 0.05, 0.03, s * 0.12, 0.15, 0.27, head, { basic: true, noShadow: true });
    return out(root, body, hips, torso, head, legs, arms, hipY, { kind: 'zahnmann', quad: true, mouth });
  };
  const chatter = (p, v) => { for (let i = 0; i < 9; i++) L.nz && L.nz({ dur: 0.03, f: 2600 + Math.random() * 1500, type: 'bandpass', q: 6, vol: v, pos: p, delay: i * 0.045 }); };

  // ---------- DAS FLÜSTERKIND: klein, weißes Kleid, Haare über dem Gesicht ----------
  L.buildFluesterkind = function () {
    const root = new T.Group(), body = grp(root), hipY = 0.62, hips = grp(body, 0, hipY, 0), box = G().box, sph = G().sph;
    const skin = '#cfcac2', dress = '#e8e4da', hair = '#060505';
    const legs = [-1, 1].map((s) => limb(hips, s * 0.07, 0, 0, 0.06, 0.32, 0.3, skin));
    const torso = grp(hips);
    part(new T.CylinderGeometry(0.13, 0.3, 1, 10), dress, 1, 0.75, 1, 0, 0.12, 0, torso);
    for (let i = 0; i < 4; i++) part(box, '#3a3028', 0.05 + Math.random() * 0.08, 0.05, 0.01, (Math.random() - 0.5) * 0.2, -0.1 + Math.random() * 0.4, 0.2, torso, dark);
    const arms = [-1, 1].map((s) => limb(torso, s * 0.16, 0.45, 0, 0.045, 0.32, 0.32, skin));
    const head = grp(torso, 0, 0.55, 0);
    part(sph, skin, 0.14, 0.16, 0.14, 0, 0.12, 0, head);
    for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, len = 0.5 + Math.random() * 0.45; const h = part(box, hair, 0.035, len, 0.035, Math.sin(a) * 0.12, 0.2 - len / 2, Math.cos(a) * 0.12, head); h.rotation.x = Math.cos(a) * 0.08; }
    return out(root, body, hips, torso, head, legs, arms, hipY, { kind: 'fluesterkind' });
  };
  const whisper = (p, v) => { for (let i = 0; i < 3; i++) L.nz && L.nz({ dur: 0.5 + Math.random() * 0.4, f: 1800 + Math.random() * 1600, type: 'bandpass', q: 3, vol: v, pos: p, delay: i * 0.5 }); };

  // ---------- Bewegung: auf animBeast aufsetzen und das Unheimliche drüberlegen ----------
  const t0 = () => performance.now() / 1000;
  L.MK.mutter = {
    build: () => L.buildMutter(),
    anim: (r, st) => { L.animBeast(r, st); const t = t0(), m = st.mode;
      r.neck.rotation.z = 1.15 + Math.sin(t * 0.7) * 0.15; r.head.rotation.z = Math.PI * 0.85; // Kopf hängt verkehrt herum zur Seite
      r.arms[0].arm.rotation.x = -0.25; r.arms[0].arm.rotation.z = 0.35; r.arms[0].elbow.rotation.x = -1.7; // hält das Bündel
      r.baby.rotation.x = Math.sin(t * 7) * 0.5; r.baby.rotation.z = Math.sin(t * 5.3) * 0.4;
      r.mouth.scale.y = m === 'run' || m === 'attack' ? 0.32 + Math.sin(t * 20) * 0.05 : 0.15;
      if (m === 'run') { r.torso.rotation.x = 0.5; r.arms[1].arm.rotation.x = -1.6 + Math.sin(t * 9) * 0.5; r.body.position.x = Math.sin(t * 13) * 0.05; } },
    spd: [1.1, 5.2, 9.8], hp: 420, r: 0.6, reach: 3.6, grab: 3.0, atk: 1.0, wind: 0.5, dmg: 55, veh: 45, knock: 12, up: 6, view: 320, hear: 1.15,
    cause: 'Die Mutter hat dich in ihr Bündel gelegt', voice: (p) => lullaby(p, true), idle: (p) => lullaby(p, false), hit: [[2.6, 0.5, 1], [3.9, 0.3, 2]],
  };
  L.MK.zahnmann = {
    build: () => L.buildZahnmann(),
    anim: (r, st) => { L.animBeast(r, st); const t = t0(), m = st.mode; r.head.rotation.z = Math.PI + Math.sin(t * 11) * (m === 'run' ? 0.25 : 0.06); r.mouth.scale.setScalar(m === 'run' || m === 'attack' ? 1 + Math.abs(Math.sin(t * 25)) * 0.35 : 0.8);
      if (m === 'run') r.body.position.y += Math.abs(Math.sin(t * 18)) * 0.08; },
    spd: [1.6, 7.5, 12.5], hp: 160, r: 0.6, reach: 2.4, grab: 2.2, atk: 0.55, wind: 0.25, dmg: 38, veh: 30, knock: 8, up: 3.5, view: 240,
    cause: 'Der Zahnmann hat dich gefunden. Alle seine Münder haben gegessen.', voice: (p) => chatter(p, 0.35), idle: (p) => chatter(p, 0.12), hit: [[0.95, 0.5, 1], [1.0, 0.3, 2]],
  };
  L.MK.fluesterkind = {
    build: () => L.buildFluesterkind(),
    anim: (r, st) => { L.animBeast(r, st); const t = t0(), m = st.mode;
      if (m !== 'run') { r.head.rotation.x = 0.35; r.head.rotation.z = Math.sin(t * 0.5) * 0.12; for (const a of r.arms) { a.arm.rotation.x = 0; a.elbow.rotation.x = 0; } }
      else { r.torso.rotation.x = 0.6; r.head.rotation.x = -0.4; for (const a of r.arms) { a.arm.rotation.x = 1.2; } } },
    spd: [0.9, 6.5, 11.5], hp: 70, r: 0.35, reach: 2, grab: 1.8, atk: 0.5, wind: 0.25, dmg: 30, veh: 20, knock: 6, up: 3, view: 300, hear: 1.3,
    cause: 'Das Flüsterkind hat dir etwas ins Ohr geflüstert. Du hörst es immer noch.', voice: (p) => { whisper(p, 0.3); L.tn && L.tn({ f: 900, fTo: 300, dur: 0.9, type: 'sine', vol: 0.1, pos: p, delay: 0.2 }); }, idle: (p) => whisper(p, 0.12), hit: [[0.6, 0.3, 1], [1.2, 0.18, 2]],
  };
  L.EXTRA_MK = ['mutter', 'zahnmann', 'fluesterkind'];
})();
