'use strict';
// Adventskalender für Viktors Apokalypse: am Anfang Münzen, danach exklusive Weihnachts-Skins und Code-Skins.
// Ausgenommen: der Admin-Skin (Der Wächter) und Prinzessin Beyza.
(function () {
  const L = window.L, T = THREE, P = L.player;
  if (!L || !window.Advent) return;
  const G = () => L.GEO;

  // ---------- Code-Skins (zweiter, nur über den Kalender vergebener Code) ----------
  const ADV_CODE = { titan: 'XMAS-7HNT-Y4DWR', baer: 'XMAS-THQQ-G6Q8D', koloss: 'XMAS-26FE-DFN5Z', netz: 'XMAS-GGJ3-KMS8B', thor: 'XMAS-A5DN-9JYA8', loki: 'XMAS-H22N-7JSVL', walross: 'XMAS-33QB-VNYHW', marlon: 'XMAS-YDDQ-FMAX9', mystiker: 'XMAS-2PKC-ZN46B' };

  // ---------- Exklusive Weihnachts-Skins ----------
  const M = (c, o) => L.mat(c, o);
  function add(geo, col, sx, sy, sz, x, y, z, par, o) { const m = new T.Mesh(geo, M(col, o)); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = true; par.add(m); return m; }
  const BASE = { brows: 'normal', nose: 'normal', glasses: 'keine', scar: 'keine', height: 'mittel', build: 'normal', beard: 'kein', hat: 'keine' };
  const XS = {
    schneemann: { name: '☃️ Schneemann Frosti', look: { skin: '#f2f5fa', hair: 'buzz', hairColor: '#f2f5fa', eyes: '#111111', mouth: 'laecheln', hat: 'zylinder', hatColor: '#151515', top: 'puffer', topColor: '#f4f6fb', pants: 'jogging', pantsColor: '#eef1f6', shoeType: 'stiefel', shoes: '#2a2a2a', build: 'kraeftig' },
      deco(r) { const h = r.head, t = r.torso, g = G();
        const nose = add(g.cone, '#ff7a1a', 0.03, 0.14, 0.03, 0, 0.14, 0.2, h); nose.rotation.x = Math.PI / 2;
        for (let i = 0; i < 3; i++) add(g.sph, '#111111', 0.035, 0.035, 0.02, 0, 0.42 - i * 0.14, 0.17, t);
        add(g.box, '#c41a1a', 0.46, 0.08, 0.34, 0, 0.6, 0, t); const end = add(g.box, '#c41a1a', 0.09, 0.28, 0.04, 0.12, 0.45, 0.18, t); end.rotation.z = 0.15;
        add(g.box, '#2a8a3a', 0.2, 0.03, 0.2, 0, 0.33, 0, h);
        r.advOrb = []; for (let i = 0; i < 3; i++) r.advOrb.push(add(g.sph, '#ffffff', 0.03, 0.03, 0.03, 0, 0.5, 0, h, { emissive: 0xffffff, ei: 0.8 })); },
      fx(r, t) { if (r.advOrb) r.advOrb.forEach((o, i) => { const a = t * 1.8 + i * 2.1; o.position.set(Math.cos(a) * 0.28, 0.48 + Math.sin(t * 3 + i) * 0.05, Math.sin(a) * 0.28); }); } },
    elf: { name: '🧝 Weihnachtself Flinki', look: { skin: '#f1d2b6', hair: 'pony', hairColor: '#c0702a', eyes: '#2a8a4a', mouth: 'grinsen', hat: 'muetze', hatColor: '#1f8a3a', top: 'pullover', topColor: '#1f8a3a', pants: 'skinny', pantsColor: '#c01a1a', shoeType: 'stiefel', shoes: '#1f8a3a', height: 'klein', build: 'schmal' },
      deco(r) { const h = r.head, t = r.torso, g = G();
        for (const s of [-1, 1]) { const e = add(g.cone, '#f1d2b6', 0.035, 0.14, 0.03, s * 0.17, 0.2, 0, h); e.rotation.z = -s * 1.15; }
        const tip = add(g.cone, '#1f8a3a', 0.12, 0.32, 0.12, 0, 0.55, -0.04, h); tip.rotation.x = -0.35;
        r.advBell = add(g.sph, '#ffd23a', 0.045, 0.045, 0.045, 0, 0.7, -0.12, h, { metal: 0.9, rough: 0.2, emissive: 0x553300 });
        add(g.box, '#111111', 0.4, 0.06, 0.32, 0, 0.08, 0, t); add(g.box, '#ffd23a', 0.08, 0.07, 0.02, 0, 0.08, 0.165, t, { metal: 0.9, rough: 0.2 });
        for (let i = 0; i < 4; i++) add(g.box, i % 2 ? '#c01a1a' : '#ffffff', 0.42, 0.035, 0.33, 0, 0.5 - i * 0.04, 0, t); },
      fx(r, t) { if (r.advBell) r.advBell.position.x = Math.sin(t * 6) * 0.03; } },
    lebkuchen: { name: '🍪 Lebkuchen-Lukas', look: { skin: '#a8652e', hair: 'buzz', hairColor: '#8a4f22', eyes: '#ffffff', mouth: 'grinsen', top: 'tshirt', topColor: '#a8652e', pants: 'jogging', pantsColor: '#a8652e', shoeType: 'barfuss', shoes: '#a8652e', build: 'kraeftig' },
      deco(r) { const h = r.head, t = r.torso, g = G();
        for (let i = 0; i < 7; i++) { const z = add(g.box, '#ffffff', 0.08, 0.02, 0.02, -0.18 + i * 0.06, 0.55 + (i % 2) * 0.03, 0.165, t); z.rotation.z = i % 2 ? 0.5 : -0.5; }
        ['#e01a2a', '#2ab04a', '#ffffff'].forEach((c, i) => add(g.sph, c, 0.04, 0.04, 0.025, 0, 0.4 - i * 0.12, 0.17, t, { emissive: c === '#ffffff' ? 0x333333 : 0x220000 }));
        for (let i = 0; i < 5; i++) { const z = add(g.box, '#ffffff', 0.06, 0.015, 0.015, -0.12 + i * 0.06, 0.06 + (i % 2) * 0.02, 0.135, h); z.rotation.z = i % 2 ? 0.5 : -0.5; }
        add(g.sph, '#ff9ab0', 0.03, 0.02, 0.01, -0.09, 0.11, 0.135, h); add(g.sph, '#ff9ab0', 0.03, 0.02, 0.01, 0.09, 0.11, 0.135, h); } },
    rentier: { name: '🦌 Rentier Blitzer', look: { skin: '#8a5a3a', hair: 'buzz', hairColor: '#6a4028', eyes: '#1a0a05', mouth: 'laecheln', top: 'puffer', topColor: '#7a4a2a', pants: 'cargo', pantsColor: '#5a3820', shoeType: 'stiefel', shoes: '#2a1a10' },
      deco(r) { const h = r.head, g = G(), an = '#d8c08a';
        for (const s of [-1, 1]) { const a = add(g.box, an, 0.03, 0.26, 0.03, s * 0.12, 0.44, 0, h); a.rotation.z = -s * 0.35;
          for (let k = 0; k < 3; k++) { const b = add(g.box, an, 0.025, 0.1, 0.025, s * (0.15 + k * 0.03), 0.42 + k * 0.07, 0.03, h); b.rotation.z = -s * 1.1; } }
        for (const s of [-1, 1]) { const e = add(g.sph, '#7a4a2a', 0.05, 0.03, 0.02, s * 0.17, 0.24, 0, h); e.rotation.z = s * 0.6; }
        r.advNose = add(g.sph, '#ff1a1a', 0.045, 0.045, 0.045, 0, 0.13, 0.16, h, { emissive: 0xff0000, ei: 1 });
        add(g.box, '#c01a1a', 0.44, 0.06, 0.34, 0, 0.6, 0, r.torso); add(g.sph, '#ffd23a', 0.04, 0.04, 0.04, 0, 0.52, 0.18, r.torso, { metal: 0.9, rough: 0.2 }); },
      fx(r, t) { if (r.advNose) { const k = 0.85 + Math.sin(t * 5) * 0.25; r.advNose.scale.setScalar(0.045 * k); } } },
    zombiesanta: { name: '🎅 Zombie-Weihnachtsmann', look: { skin: '#8fa27a', hair: 'lang', hairColor: '#e8e8e8', eyes: '#ff2020', mouth: 'zaehne', beard: 'langbart', hat: 'muetze', hatColor: '#b01010', top: 'mantel', topColor: '#b01010', pants: 'jogging', pantsColor: '#b01010', shoeType: 'stiefel', shoes: '#111111', scar: 'kreuz', build: 'kraeftig', brows: 'boese' },
      deco(r) { const h = r.head, t = r.torso, g = G();
        add(g.box, '#ffffff', 0.3, 0.06, 0.31, 0, 0.29, 0, h); const tip = add(g.cone, '#b01010', 0.11, 0.25, 0.11, 0.05, 0.5, -0.06, h); tip.rotation.z = -0.5;
        add(g.sph, '#ffffff', 0.05, 0.05, 0.05, 0.16, 0.58, -0.08, h);
        add(g.box, '#111111', 0.44, 0.07, 0.34, 0, 0.1, 0, t); add(g.box, '#ffd23a', 0.1, 0.08, 0.02, 0, 0.1, 0.175, t, { metal: 0.9, rough: 0.2 });
        add(g.box, '#ffffff', 0.07, 0.5, 0.02, 0, 0.36, 0.172, t);
        add(g.box, '#5a0000', 0.06, 0.12, 0.02, 0.1, 0.3, 0.175, t); add(g.box, '#5a0000', 0.03, 0.04, 0.01, -0.06, 0.06, 0.14, h); } },
    krampus: { name: '👹 Krampus', look: { skin: '#4a2a22', hair: 'wuschel', hairColor: '#1a1010', eyes: '#ff0000', mouth: 'zaehne', brows: 'boese', beard: 'ziegenbart', top: 'mantel', topColor: '#1a1210', pants: 'cargo', pantsColor: '#1a1210', shoeType: 'stiefel', shoes: '#000000', height: 'sehr_gross', build: 'muskuloes' },
      deco(r) { const h = r.head, t = r.torso, g = G();
        for (const s of [-1, 1]) { let x = s * 0.1, y = 0.36, rz = -s * 0.5; for (let k = 0; k < 5; k++) { const sc = 0.06 - k * 0.009; const c = add(g.cone, k === 4 ? '#c8b89a' : '#2a1a14', sc, 0.12, sc, x, y, -0.02 - k * 0.015, h); c.rotation.z = rz; x += Math.sin(-rz) * 0.09; y += Math.cos(rz) * 0.09; rz -= s * 0.32; } }
        r.advEyes = []; for (const s of [-1, 1]) r.advEyes.push(add(g.sph, '#ff2000', 0.022, 0.022, 0.012, s * 0.058, 0.18, 0.14, h, { emissive: 0xff2000, ei: 2 }));
        for (let i = 0; i < 6; i++) { const c = add(g.box, '#b8a060', 0.05, 0.03, 0.05, -0.2 + i * 0.08, 0.55 - i * 0.08, 0.17, t, { metal: 0.8, rough: 0.3 }); c.rotation.z = 0.8; }
        const tg = add(g.box, '#c0304a', 0.05, 0.16, 0.02, 0, 0.0, 0.15, h); tg.rotation.x = 0.3;
        r.advFur = []; for (let i = 0; i < 10; i++) r.advFur.push(add(g.box, '#120c0a', 0.05, 0.12, 0.05, Math.cos(i / 10 * 6.28) * 0.22, 0.62, Math.sin(i / 10 * 6.28) * 0.16, t)); },
      fx(r, t) { if (r.advEyes) r.advEyes.forEach(e => { e.material.emissiveIntensity = 1.5 + Math.sin(t * 7) * 1; }); } }
  };
  const XKEYS = Object.keys(XS);
  XKEYS.forEach(k => L.SKINS.push(['x_' + k, XS[k].name]));
  L.save.advSkins = L.save.advSkins || [];
  L.advOwns = (sp) => typeof sp === 'string' && sp.startsWith('x_') && L.save.advSkins.includes(sp.slice(2));
  const obh = L.buildHuman;
  L.buildHuman = function (app, force) {
    const sp = app && app.special;
    if (typeof sp !== 'string' || !sp.startsWith('x_') || !XS[sp.slice(2)]) return obh(app, force);
    const X = XS[sp.slice(2)];
    const r = obh(Object.assign({}, app, BASE, X.look, { special: '', name: app.name }), force);
    try { X.deco(r); } catch (e) { /* Deko optional */ }
    r.app = Object.assign({}, r.app, app); r.advX = X;
    return r;
  };
  let tt = 0; const oapa = L.afterPlayerAnim;
  L.afterPlayerAnim = function (r, dt) { if (oapa) oapa(r, dt); if (r && r.advX && r.advX.fx) { tt += dt || 0.016; r.advX.fx(r, tt); } };

  // ---------- Kalender ----------
  const C = (id, icon, name, desc) => ({ t: 'skin', kind: 'code', id, icon, name, desc: desc || 'Ein Code-Skin – normalerweise nur mit Geheimcode! Jetzt dauerhaft freigeschaltet.' });
  const X = (k, icon, desc) => ({ t: 'skin', kind: 'exklusiv', id: 'x_' + k, icon, name: XS[k].name.replace(/^\S+\s/, ''), desc });
  const R = [
    { t: 'coins', n: 50 }, { t: 'coins', n: 75 }, { t: 'coins', n: 100 }, { t: 'coins', n: 150 }, { t: 'coins', n: 200 },
    { t: 'coins', n: 300, icon: '💰', desc: 'Nikolaus hat dir einen ganzen Sack voll Münzen dagelassen!' },
    X('schneemann', '☃️', 'Mit Karottennase, Zylinder und Schneeflocken, die um deinen Kopf kreisen. Nur aus dem Adventskalender.'),
    C('baer', '🧸', 'Pinker Bär'),
    { t: 'coins', n: 400 },
    X('elf', '🧝', 'Spitze Ohren, lange Mütze mit klingelndem Glöckchen und Ringel-Pulli.'),
    C('h_walross', '🦭', 'Walross'),
    X('lebkuchen', '🍪', 'Frisch aus dem Ofen – mit Zuckerguss und Bonbon-Knöpfen.'),
    C('h_loki', '🐍', 'Loki'),
    { t: 'coins', n: 500 },
    X('rentier', '🦌', 'Geweih, Glöckchen-Schal und eine rote Nase, die im Dunkeln pulsiert.'),
    C('h_netz', '🕸️', 'Der Netzläufer'),
    C('h_mystiker', '🔮', 'Der Mystiker'),
    X('zombiesanta', '🎅', 'Ho-ho-hungrig. Rote Augen, zerfetzter Mantel – Viktor hat ihn erwischt.'),
    C('h_thor', '⚡', 'Thor'),
    { t: 'coins', n: 750, icon: '💰' },
    C('titan', '🤖', 'Titan-Rüstung'),
    C('h_koloss', '💚', 'Der grüne Koloss'),
    C('h_marlon', '🩼', 'Krücken-Kämpfer'),
    X('krampus', '👹', 'Das Hauptgeschenk: riesige Hörner, glühende Augen, Ketten und Fell. Der Albtraum unterm Weihnachtsbaum.')
  ];
  function grant(id) {
    if (id.startsWith('x_')) { const k = id.slice(2); if (!L.save.advSkins.includes(k)) L.save.advSkins.push(k); L.persist(); return; }
    if (id === 'titan') { if (!L.titanToken()) L.save.titanKey = ADV_CODE.titan; }
    else if (id === 'baer') { if (!L.baerToken()) L.save.baerKey = ADV_CODE.baer; }
    else if (id.startsWith('h_')) { const h = id.slice(2); if (!(L.heroToken && L.heroToken(h))) L.heroUnlock(h, ADV_CODE[h]); }
    L.persist();
  }
  function equip(id) {
    const c = Object.assign({}, L.DEFAULT_CHAR, L.save.char || {}); c.special = id; delete c.tk; delete c.bk; delete c.wk;
    if (id === 'titan') c.tk = L.titanToken(); if (id === 'baer') c.bk = L.baerToken(); if (id.startsWith('h_')) c.hk = L.heroToken(id.slice(2));
    L.save.char = c; L.persist();
  }
  // Bodenleuchten: Zombies mit Weihnachtsmützen laufen unten durchs Bild
  const zs = [...Array(6)].map((_, i) => ({ x: Math.random(), s: 0.7 + Math.random() * 0.6, v: 0.01 + Math.random() * 0.015, p: Math.random() * 6 }));
  function bgFx(g, t, W, H) {
    const gr = g.createLinearGradient(0, H * 0.7, 0, H); gr.addColorStop(0, 'rgba(120,0,0,0)'); gr.addColorStop(1, 'rgba(150,10,10,.45)'); g.fillStyle = gr; g.fillRect(0, H * 0.7, W, H * 0.3);
    g.fillStyle = 'rgba(255,190,170,.12)'; g.beginPath(); g.arc(W * 0.85, H * 0.15, 70, 0, 7); g.fill();
    for (const z of zs) { z.x += z.v / 60; if (z.x > 1.1) z.x = -0.1; const x = z.x * W, y = H - 6, s = 34 * z.s, b = Math.abs(Math.sin(t * 3 + z.p)) * 3;
      g.fillStyle = 'rgba(0,0,0,.85)'; g.fillRect(x - s * 0.2, y - s * 1.6 + b, s * 0.4, s); g.fillRect(x - s * 0.18, y - s * 0.65, s * 0.14, s * 0.65); g.fillRect(x + s * 0.04, y - s * 0.65, s * 0.14, s * 0.65);
      g.fillRect(x, y - s * 1.45 + b, s * 0.7, s * 0.12); g.beginPath(); g.arc(x + s * 0.02, y - s * 1.82 + b, s * 0.22, 0, 7); g.fill();
      g.fillStyle = '#b01010'; g.beginPath(); g.moveTo(x - s * 0.24, y - s * 1.95 + b); g.lineTo(x + s * 0.26, y - s * 1.95 + b); g.lineTo(x + s * 0.4, y - s * 2.35 + b); g.fill();
      g.fillStyle = '#fff'; g.fillRect(x - s * 0.25, y - s * 1.98 + b, s * 0.52, s * 0.08); g.beginPath(); g.arc(x + s * 0.4, y - s * 2.35 + b, s * 0.07, 0, 7); g.fill();
      g.fillStyle = '#ff2a2a'; g.fillRect(x + s * 0.08, y - s * 1.86 + b, 2, 2); }
  }
  const A = Advent.create({
    key: 'apokalypse', title: 'BLUTIGER ADVENT', coinName: 'Münzen', coinIcon: '🪙',
    fontUrl: 'https://fonts.googleapis.com/css2?family=Black+Ops+One&family=Special+Elite&display=swap',
    theme: { style: 'bunker', particles: 'ash', music: 'eerie', bg: 'radial-gradient(ellipse at 50% 0%,#3a0a0e,#120406 55%,#050203)', bgSolid: '#120406', text: '#f1e6dc', acc: '#ff3b3b', acc2: '#ff9a3c', door: 'linear-gradient(160deg,#5a2a1c,#2a120c)', door2: 'linear-gradient(160deg,#4a3226,#221410)', inside: 'radial-gradient(circle,#5a0a0a,#120202)', num: '#f4e8d0', font: '"Special Elite",serif', tfont: '"Black Ops One",sans-serif', card: 'linear-gradient(170deg,#2a0a0a,#0a0303)', ray: 'rgba(255,60,40,.35)', deco: ['🧟', '🎄', '🕯️'], burst: ['#ff3b3b', '#ffd23a', '#ffffff', '#3ddc84', '#ff9a3c'], amount: 110, bgFx },
    rewards: R,
    waitText: 'Die Bunker-Türchen sind noch verschweißt. Am 1. Dezember geht’s los!',
    getCoins: () => L.save.coins || 0, addCoins: n => { L.save.coins = (L.save.coins || 0) + n; L.persist(); },
    grant: (id) => { grant(id); if (R[9] && id === R[9].id && L.bdayFilm && (() => { const n = new Date(); return n.getMonth() === 11 && n.getDate() >= 10; })()) setTimeout(() => { try { A.close && A.close(); } catch (e) { /* egal */ } L.bdayFilm(); }, 2200); }, equip, equipped: () => (L.save.char || {}).special || '',
    equipText: ' ist jetzt dein Charakter-Skin!', invNote: 'Antippen zum Anziehen – auch im Menü „Charakter“ unter „Exklusive Skins“.'
  });
  L.advent = A;
  const btns = document.querySelector('#menu .mbtns'), play = document.getElementById('btnPlay');
  if (btns) { const b = A.button('🎄 Adventskalender', 'btn'); b.style.cssText = 'background:linear-gradient(135deg,#b01010,#5a0a0a);color:#fff;border-color:#ff3b3b'; if (play && play.nextSibling) btns.insertBefore(b, play.nextSibling); else btns.appendChild(b); }
})();
