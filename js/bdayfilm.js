'use strict';
// Geburtstagsfilm für Viktor (10. Dezember): Der Admin schenkt Viktor ein Walross-Plüschtier, es verwandelt sich in ein
// verstörendes echtes Walross, Daniel reißt es in zwei Hälften und legt aus den Organen „ALLES GUTE ZUM GEBURTSTAG VIKTOR“.
// Läuft beim Öffnen von Türchen 10 (ab dem 10.12.) – vorher nur als Vorschau für den Admin-Skin.
(function () {
  const L = window.L, T = THREE;
  const ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  const lerp = (a, b, k) => a + (b - a) * k, rnd = (a, b) => a + Math.random() * (b - a);
  const V = (x, y, z) => new T.Vector3(x, y, z);
  let F = null;

  // ---------- Ton ----------
  let AC = null, MV = null;
  function au() { if (AC) return; try { AC = new (window.AudioContext || window.webkitAudioContext)(); MV = AC.createGain(); MV.gain.value = .7; MV.connect(AC.destination); } catch (e) { AC = null; } }
  function tone(f, d, o) { if (!AC) return; o = o || {}; const t = AC.currentTime + (o.delay || 0); const os = AC.createOscillator(), g = AC.createGain(); os.type = o.type || 'sine'; os.frequency.setValueAtTime(f, t); if (o.slide) os.frequency.exponentialRampToValueAtTime(Math.max(20, f * o.slide), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.vol || .2, t + (o.a || .01)); g.gain.exponentialRampToValueAtTime(.0001, t + d); os.connect(g); g.connect(MV); os.start(t); os.stop(t + d + .05); }
  let NB = null; function nz(d, o) { if (!AC) return; o = o || {}; if (!NB) { NB = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const a = NB.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const t = AC.currentTime + (o.delay || 0); const s = AC.createBufferSource(); s.buffer = NB; const fl = AC.createBiquadFilter(); fl.type = o.ft || 'lowpass'; fl.frequency.value = o.f || 900; const g = AC.createGain(); g.gain.setValueAtTime(o.vol || .3, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(fl); fl.connect(g); g.connect(MV); s.start(t); s.stop(t + d + .05); }
  // Happy Birthday als Spieluhr (minor = schief, gegen Ende)
  const HB = [[0, 1], [0, 1], [2, 2], [0, 2], [5, 2], [4, 4], [0, 1], [0, 1], [2, 2], [0, 2], [7, 2], [5, 4]];
  function melody(base, minor, vol) { let t = 0; for (const [n, l] of HB) { const nn = minor && (n === 4 || n === 9) ? n - 1 : n; tone(base * Math.pow(2, nn / 12), l * .26 + .3, { type: 'triangle', vol: vol || .09, delay: t }); tone(base * 2 * Math.pow(2, nn / 12), l * .2, { type: 'sine', vol: (vol || .09) * .4, delay: t }); t += l * .24; } }
  const SND = {
    roar: () => { tone(70, 2.4, { type: 'sawtooth', slide: .6, vol: .35, a: .3 }); tone(105, 2, { type: 'sawtooth', slide: .55, vol: .2, a: .3 }); nz(2.2, { f: 300, vol: .35 }); },
    rip: () => { nz(.9, { f: 1800, vol: .7 }); nz(1.2, { f: 220, vol: .8 }); tone(50, 1.2, { vol: .7, slide: .5 }); for (let i = 0; i < 6; i++) nz(.07, { f: 3000, ft: 'highpass', vol: .5, delay: i * .08 }); },
    squelch: (v) => { nz(.25, { f: 280, vol: v || .25 }); nz(.12, { f: 900, vol: (v || .25) * .6, delay: .05 }); },
    pop: () => { tone(500, .15, { type: 'square', vol: .12, slide: 2 }); nz(.2, { f: 2500, vol: .2 }); },
    step: () => nz(.12, { f: 400, vol: .35 }), crunch: () => { for (let i = 0; i < 4; i++) nz(.06, { f: 1800, vol: .4, delay: i * .05 }); },
    heart: () => { tone(55, .18, { vol: .5 }); tone(50, .2, { vol: .45, delay: .22 }); }
  };

  // ---------- Bau der Szene ----------
  function tex(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t; }
  const fleshT = () => tex(64, 64, (g) => { g.fillStyle = '#7a1c24'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${rnd(80, 200) | 0},${rnd(0, 30) | 0},${rnd(10, 40) | 0},${rnd(.2, .7)})`; g.fillRect(rnd(0, 64), rnd(0, 64), rnd(1, 4), rnd(1, 3)); } g.strokeStyle = 'rgba(30,0,8,.8)'; for (let i = 0; i < 14; i++) { g.beginPath(); let x = rnd(0, 64), y = rnd(0, 64); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += rnd(-9, 9); y += rnd(-9, 9); g.lineTo(x, y); } g.stroke(); } });
  function mkPlush() { const g = new T.Group(), fur = new T.MeshLambertMaterial({ color: 0x9a7454 }), lt = new T.MeshLambertMaterial({ color: 0xc8a888 }), wh = new T.MeshLambertMaterial({ color: 0xfff8ec }), bk = new T.MeshBasicMaterial({ color: 0x111111 });
    const S = new T.SphereGeometry(1, 16, 12); const m = (geo, mt, x, y, z, sx, sy, sz) => { const o = new T.Mesh(geo, mt); o.position.set(x, y, z); o.scale.set(sx, sy, sz); g.add(o); return o; };
    m(S, fur, 0, .3, 0, .35, .3, .45); m(S, fur, 0, .58, .3, .25, .25, .25); m(S, lt, 0, .5, .5, .18, .11, .13); const eyes = [];
    for (const s of [-1, 1]) { eyes.push(m(S, bk, s * .1, .65, .5, .035, .035, .035)); const t = new T.Mesh(new T.ConeGeometry(.025, .18, 6), wh); t.position.set(s * .055, .36, .57); t.rotation.x = Math.PI; g.add(t); m(S, fur, s * .32, .1, .15, .2, .05, .1); }
    g.userData.eyes = eyes; return g; }
  // Horror-Walross aus zwei Hälften (z+ / z−), damit Daniel es zerreißen kann
  function mkHorror() {
    const g = new T.Group(), skin = new T.MeshPhongMaterial({ color: 0x4a3a34, shininess: 30, specular: 0x332222 }), raw = new T.MeshPhongMaterial({ map: fleshT(), color: 0xffffff, shininess: 90, specular: 0x663333, side: T.DoubleSide }), bone = new T.MeshLambertMaterial({ color: 0xe8e0c8 }), nail = new T.MeshLambertMaterial({ color: 0xd8d0a0 }), eyeM = new T.MeshBasicMaterial({ color: 0xff2010 });
    const halves = [];
    for (const side of [1, -1]) {
      const h = new T.Group(); g.add(h); halves.push(h);
      const ph0 = side > 0 ? 0 : Math.PI;
      const body = new T.Mesh(new T.SphereGeometry(1, 28, 20, ph0, Math.PI), skin); body.scale.set(1.6, 1.05, 1.15); body.position.y = 1.1; h.add(body);
      const cut = new T.Mesh(new T.CircleGeometry(1, 28), raw); cut.scale.set(1.6, 1.05, 1); cut.position.set(0, 1.1, 0); h.add(cut); h.userData.cut = cut;
      const head = new T.Mesh(new T.SphereGeometry(.62, 22, 16, ph0, Math.PI), skin); head.position.set(1.55, 1.75, 0); h.add(head);
      const hc = new T.Mesh(new T.CircleGeometry(.62, 22), raw); hc.position.set(1.55, 1.75, 0); h.add(hc);
      const mouth = new T.Mesh(new T.SphereGeometry(.32, 14, 10, ph0, Math.PI), new T.MeshBasicMaterial({ color: 0x120004, side: T.DoubleSide })); mouth.scale.set(.6, 1, 1); mouth.position.set(2.05, 1.55, 0); h.add(mouth); for (let i = 0; i < 6; i++) { const th = new T.Mesh(new T.ConeGeometry(.035, .16, 5), bone); th.position.set(2.12, 1.72 - (i % 2) * .34, side * (.03 + i * .045)); th.rotation.z = i % 2 ? 0 : Math.PI; h.add(th); } for (let i = 0; i < 5; i++) { const bl = new T.Mesh(new T.BoxGeometry(.05, rnd(.3, .9), .02), new T.MeshPhongMaterial({ color: 0x5a0008, shininess: 90 })); bl.position.set(rnd(-1, 1.6), rnd(.6, 1.3), side * 1.13); h.add(bl); }
      const tusk = new T.Mesh(new T.ConeGeometry(.07, 1.1, 8), bone); tusk.position.set(1.85, 1.05, side * .18); tusk.rotation.z = Math.PI + .25; h.add(tusk);
      for (let i = 0; i < 6; i++) { const r = new T.Mesh(new T.TorusGeometry(.95, .045, 6, 16, Math.PI * .8), bone); r.position.set(-.7 + i * .3, 1.15, side * .78); r.rotation.y = side > 0 ? 0 : Math.PI; r.rotation.x = Math.PI / 2; r.rotation.z = Math.PI * .1; r.visible = false; h.add(r); (h.userData.ribs = h.userData.ribs || []).push(r); }
      const fl = new T.Group(); fl.position.set(.8, .55, side * 1.05); h.add(fl); const fm = new T.Mesh(new T.BoxGeometry(.5, .14, .35), skin); fm.position.set(.25, -.1, 0); fl.add(fm);
      for (let i = 0; i < 4; i++) { const n = new T.Mesh(new T.ConeGeometry(.03, .7, 5), nail); n.position.set(.5, -.12, -.12 + i * .08); n.rotation.z = -Math.PI / 2; n.scale.y = .01; fl.add(n); (h.userData.nails = h.userData.nails || []).push(n); }
      for (let i = 0; i < 3; i++) { const e = new T.Mesh(new T.SphereGeometry(.07, 8, 6), eyeM); e.position.set(2.02, 1.85 + i * .14 - .1, side * (.18 + (i % 2) * .14)); h.add(e); (h.userData.eyes = h.userData.eyes || []).push(e); }
      const skinFlap = new T.Mesh(new T.PlaneGeometry(.6, .5), raw); skinFlap.position.set(-.2, 1.4, side * 1.1); skinFlap.visible = false; h.add(skinFlap); h.userData.flap = skinFlap;
    }
    g.userData.halves = halves; return g;
  }
  // Text aus Organ-Positionen
  function textPoints() { const c = document.createElement('canvas'); c.width = 360; c.height = 90; const q = c.getContext('2d'); q.fillStyle = '#000'; q.fillRect(0, 0, 360, 90); q.fillStyle = '#fff'; q.font = '900 34px Arial Black, Arial'; q.textAlign = 'center'; q.fillText('ALLES GUTE ZUM', 180, 36); q.fillText('GEBURTSTAG VIKTOR', 180, 80); const d = q.getImageData(0, 0, 360, 90).data, pts = [];
    for (let y = 0; y < 90; y += 3) for (let x = 0; x < 360; x += 3) if (d[(y * 360 + x) * 4] > 128) pts.push([(x - 180) * .055, (y - 45) * .055]); return pts; }
  function build() {
    const canvas = document.createElement('canvas'); canvas.id = 'bfC'; canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:900;background:#000';
    document.body.appendChild(canvas);
    const ui = document.createElement('div'); ui.style.cssText = 'position:fixed;inset:0;z-index:901;pointer-events:auto;font-family:Georgia,serif;color:#fff'; ui.innerHTML = '<div id="bfSub" style="position:absolute;left:50%;bottom:9%;transform:translateX(-50%);max-width:90vw;text-align:center;font:700 clamp(18px,3vw,30px) Georgia,serif;text-shadow:0 2px 8px #000,0 0 2px #000"></div><div style="position:absolute;right:14px;bottom:10px;font:12px Arial;opacity:.55">Tippen / ESC = überspringen</div><div style="position:absolute;inset:0;pointer-events:none;background:linear-gradient(#000 0,#000 7%,transparent 7%,transparent 93%,#000 93%)"></div><div id="bfFade" style="position:absolute;inset:0;background:#000;opacity:1;pointer-events:none;transition:opacity .6s"></div><div id="bfEnd" style="position:absolute;inset:0;display:none;align-items:center;justify-content:center;flex-direction:column;background:radial-gradient(circle,#3a0a10,#000);text-align:center"><div style="font:900 clamp(30px,7vw,80px) Impact,Arial Black;color:#ffd84a;text-shadow:0 0 30px #f60">ALLES GUTE ZUM GEBURTSTAG, VIKTOR!</div><div style="font:italic 700 clamp(16px,3vw,28px) Georgia;margin-top:12px">🎂 10. Dezember · vom Admin, von Daniel – und vom Walross (beiden Hälften)</div></div>';
    document.body.appendChild(ui);
    const R = new T.WebGLRenderer({ canvas, antialias: true }); R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(innerWidth, innerHeight, false); R.shadowMap.enabled = true; R.outputEncoding = T.sRGBEncoding;
    const sc = new T.Scene(); sc.background = new T.Color(0x0a0e1a); sc.fog = new T.FogExp2(0x0a0e1a, .028);
    const cam = new T.PerspectiveCamera(45, innerWidth / innerHeight, .05, 400);
    sc.add(new T.HemisphereLight(0x9ab4ff, 0x2a1a14, .55));
    const moon = new T.DirectionalLight(0xbfd0ff, .55); moon.position.set(-20, 30, 10); moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); Object.assign(moon.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15 }); sc.add(moon);
    const warm = new T.PointLight(0xffb060, 1.6, 30, 1.4); warm.position.set(0, 5, 4); sc.add(warm);
    const snowT = tex(128, 128, (g) => { g.fillStyle = '#e8eef8'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${rnd(180, 255) | 0},${rnd(190, 255) | 0},255,${rnd(.1, .4)})`; g.fillRect(rnd(0, 128), rnd(0, 128), 2, 2); } }); snowT.repeat.set(30, 30);
    const ground = new T.Mesh(new T.PlaneGeometry(200, 200), new T.MeshLambertMaterial({ map: snowT })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; sc.add(ground);
    for (let i = 0; i < 60; i++) { const a = rnd(0, 6.28), d = rnd(26, 70); const tr = new T.Group(); for (let k = 0; k < 3; k++) { const c = new T.Mesh(new T.ConeGeometry(2.2 - k * .55, 3, 8), new T.MeshLambertMaterial({ color: 0x1a3a2a })); c.position.y = 2 + k * 1.6; c.castShadow = true; tr.add(c); } tr.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); tr.scale.setScalar(rnd(.8, 1.6)); sc.add(tr); }
    // Lichterkette + Geburtstags-Banner
    const bulbs = []; for (let i = 0; i < 24; i++) { const x = -7 + i * .6, y = 4.2 - Math.sin(i / 23 * Math.PI) * .8; const b = new T.Mesh(new T.SphereGeometry(.07, 8, 6), new T.MeshBasicMaterial({ color: [0xff3030, 0x30ff60, 0xffd030, 0x3080ff][i % 4] })); b.position.set(x, y, -3); sc.add(b); bulbs.push(b); }
    const ban = tex(512, 96, (g) => { g.fillStyle = '#7a0a14'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#ffd84a'; g.font = 'bold 48px Georgia'; g.textAlign = 'center'; g.fillText('HAPPY BIRTHDAY VIKTOR', 256, 64); });
    const banner = new T.Mesh(new T.PlaneGeometry(9, 1.7), new T.MeshLambertMaterial({ map: ban, side: T.DoubleSide })); banner.position.set(0, 5.6, -3.4); sc.add(banner);
    for (const x of [-4.6, 4.6]) { const p = new T.Mesh(new T.CylinderGeometry(.08, .08, 6.4, 8), new T.MeshLambertMaterial({ color: 0x3a2a1a })); p.position.set(x, 3.2, -3.4); sc.add(p); }
    // Schneefall
    const SN = 900, sp = new Float32Array(SN * 3); for (let i = 0; i < SN; i++) { sp[i * 3] = rnd(-25, 25); sp[i * 3 + 1] = rnd(0, 18); sp[i * 3 + 2] = rnd(-25, 25); } const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3)); const snow = new T.Points(sg, new T.PointsMaterial({ color: 0xffffff, size: .08, transparent: true, opacity: .8 })); sc.add(snow);
    // Figuren
    const vik = L.buildViktor('grey'); vik.root.position.set(1.5, 0, 0); vik.root.rotation.y = -Math.PI / 2; vik.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); sc.add(vik.root);
    let adm; try { adm = L.buildHuman(Object.assign({}, L.DEFAULT_CHAR, L.save.char || {})); } catch (e) { adm = L.buildHuman(L.DEFAULT_CHAR); } adm.root.position.set(-9, 0, .4); adm.root.rotation.y = Math.PI / 2; adm.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); sc.add(adm.root);
    const dan = L.buildDaniel(); dan.root.position.set(14, 0, 6); dan.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); sc.add(dan.root);
    // Geschenk
    const gift = new T.Group(); const gb = new T.Mesh(new T.BoxGeometry(.7, .6, .7), new T.MeshPhongMaterial({ color: 0xc81a2a, shininess: 60 })); gb.position.y = .3; gift.add(gb); const gold = new T.MeshPhongMaterial({ color: 0xffd84a, shininess: 90, emissive: 0x332200 }); for (const r of [0, Math.PI / 2]) { const st = new T.Mesh(new T.BoxGeometry(.72, .62, .1), gold); st.position.y = .3; st.rotation.y = r; gift.add(st); }
    const lid = new T.Group(); lid.position.y = .6; gift.add(lid); const lm = new T.Mesh(new T.BoxGeometry(.78, .14, .78), gb.material); lm.position.y = .07; lid.add(lm); const bow = new T.Mesh(new T.TorusKnotGeometry(.12, .04, 40, 8), gold); bow.position.y = .22; lid.add(bow); sc.add(gift);
    const plush = mkPlush(); plush.visible = false; sc.add(plush);
    const hor = mkHorror(); hor.visible = false; hor.traverse((o) => { if (o.isMesh) o.castShadow = true; }); sc.add(hor);
    // Organe (Instanzen)
    const pts = textPoints(); const N = pts.length; const og = new T.SphereGeometry(1, 9, 7); { const p = og.attributes.position, v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + .22 * Math.sin(v.x * 4.1) * Math.sin(v.y * 3.3) + .14 * Math.sin(v.z * 5.3)); p.setXYZ(i, v.x, v.y, v.z); } og.computeVertexNormals(); }
    const om = new T.MeshPhongMaterial({ map: fleshT(), shininess: 95, specular: 0x773333 }); const org = new T.InstancedMesh(og, om, N); org.instanceMatrix.setUsage(T.DynamicDrawUsage); org.castShadow = true; sc.add(org); org.visible = false;
    const OC = [0xc82838, 0x8a1020, 0xe88898, 0x6a1a18, 0xb04050]; const col = new T.Color(); for (let i = 0; i < N; i++) { col.setHex(OC[i % OC.length]); org.setColorAt(i, col); }
    const ORG = pts.map(([tx, tz], i) => ({ p: V(0, 1, 0), v: V(rnd(-4, 4), rnd(2, 7), rnd(-4, 4)), t: V(tx - 1, .12, tz + 10), s: rnd(.09, .16), d: rnd(0, 1) * 4.5, rx: rnd(0, 6), ry: rnd(0, 6) }));
    // Gedärme-Schlauch zwischen den Hälften
    const gutM = new T.MeshPhongMaterial({ color: 0xe8a0a0, map: fleshT(), shininess: 90, specular: 0x663333 });
    F = { canvas, ui, R, sc, cam, vik, adm, dan, gift, lid, plush, hor, org, ORG, N, bulbs, snow, gutM, guts: [], t: 0, warm, last: performance.now() };
  }
  // ---------- Ablauf ----------
  const sub = (t) => { const e = document.getElementById('bfSub'); if (e && e.textContent !== t) e.textContent = t; };
  const DUR = 33;
  function frame() {
    if (!F) return; const now = performance.now(), dt = Math.min(.05, (now - F.last) / 1000); F.last = now; F.t += dt * (L.bfSpeed || 1); const t = F.t; L.bfT = t;
    const { cam, vik, adm, dan, gift, lid, plush, hor, org, ORG } = F, H = hor.userData.halves;
    // Schnee + Lichter
    const sa = F.snow.geometry.attributes.position; for (let i = 0; i < sa.count; i++) { let y = sa.getY(i) - dt * 1.2; if (y < 0) y = 18; sa.setY(i, y); } sa.needsUpdate = true;
    F.bulbs.forEach((b, i) => b.visible = Math.sin(t * 3 + i) > -.6 || t > 9.5 && t < 18 && Math.random() < .5);
    document.getElementById('bfFade').style.opacity = t < .8 ? 1 - t / .8 : t > DUR - 4.2 ? Math.min(1, (t - (DUR - 4.2)) / 1) : 0;
    if (t > DUR - 3.4) { document.getElementById('bfEnd').style.display = 'flex'; document.getElementById('bfFade').style.opacity = 0; }
    // 0–5: Admin kommt mit Geschenk
    const ap = ease(t / 4.5); adm.root.position.x = lerp(-9, -.6, ap); try { L.animHuman(adm, { mode: ap < 1 ? 'walk' : 'idle', phase: t * 6, speed: ap < 1 ? 1 : 0 }); } catch (e) { /* egal */ }
    if (t < 5.2) { gift.position.set(adm.root.position.x + .55, 1.05, adm.root.position.z); } else if (t < 6) { const u = ease((t - 5.2) / .8); gift.position.set(lerp(-.05, .95, u), 1.05 + Math.sin(u * Math.PI) * .25, lerp(.4, 0, u)); } else if (t > 9.5) { gift.position.y = Math.max(0, gift.position.y - dt * 6); gift.position.x = lerp(gift.position.x, .4, dt * 2); gift.rotation.z = Math.min(1.2, gift.rotation.z + dt * 3); }
    try { L.animViktor(vik, { mode: t > 9.5 && t < 18 ? 'alert' : 'idle', phase: t * 3 }); } catch (e) { /* egal */ }
    if (t < 4.5) { if (!F.m1) { F.m1 = 1; melody(523, false, .09); } sub('🎁 Admin: „Alles Gute zum Geburtstag, Viktor! Ich hab dir was mitgebracht …“'); }
    // 6–8: Geschenk öffnen, Plüsch-Walross
    if (t > 6.2) { const u = ease((t - 6.2) / .6); lid.position.set(0, .6 + u * 1.6, 0); lid.rotation.set(u * 2, 0, u * 1.2); if (!F.p1) { F.p1 = 1; SND.pop(); } }
    if (t > 6.5 && t < 9.5) { plush.visible = true; plush.position.set(.95, 1.2 + Math.min(.5, (t - 6.5) * .8), 0); plush.rotation.y = -Math.PI / 2 + Math.sin(t * 2) * .2; plush.scale.setScalar(1); sub('🦭 Viktor bekommt … ein Walross-Plüschtier!'); }
    // 8.2–11: es zuckt, die Augen glühen, es wächst
    if (t > 8.2 && t < 9.5) { plush.position.x += (Math.random() - .5) * .04; plush.rotation.z = (Math.random() - .5) * .3; plush.userData.eyes.forEach((e) => e.material.color.setHex(Math.random() < .5 ? 0xff0000 : 0x110000)); if (!F.hb) { F.hb = 1; SND.heart(); setTimeout(SND.heart, 700); } sub('… Moment. Hat es gerade gezuckt?'); }
    if (t > 9.5) { plush.visible = false; hor.visible = true; }
    const grow = ease((t - 9.5) / 1.6); hor.position.set(lerp(.95, 3.2, grow), 0, 0); hor.rotation.y = Math.PI; hor.scale.setScalar(t < 9.5 ? .01 : lerp(.15, 1.25, grow));
    if (t > 9.5 && !F.r1) { F.r1 = 1; SND.roar(); }
    if (t > 10.2) H.forEach((h) => { h.userData.ribs.forEach((r) => r.visible = true); h.userData.flap.visible = true; h.userData.nails.forEach((n) => { n.scale.y = Math.min(1, (t - 10.2) * .8); n.position.x = .5 + n.scale.y * .3; }); h.userData.eyes.forEach((e, i) => e.scale.setScalar(1 + Math.sin(t * 9 + i) * .3)); });
    if (t > 9.5 && t < 14) { vik.root.position.x = lerp(1.5, -1.2, ease((t - 10) / 1.2)); sub(t < 12 ? '😱 Das Plüschtier wird zu einem ECHTEN Walross!' : 'Es hat Fingernägel. Und Rippen. Und zu viele Augen.'); hor.position.y = Math.abs(Math.sin(t * 4)) * .1; if (Math.random() < dt * 2) SND.squelch(.2); }
    // 13–15: Daniel stürmt herein
    const dr = ease((t - 12.6) / 1.6); dan.root.position.set(lerp(14, 4.4, dr), 0, lerp(6, .2, dr)); dan.root.rotation.y = Math.atan2(4.4 - 14, .2 - 6) + (t > 14.3 ? 0 : 0); if (t > 14.2) dan.root.rotation.y = -Math.PI / 2;
    try { L.animDaniel(dan, { mode: t > 12.6 && t < 14.2 ? 'run' : 'alert', phase: t * 7 }); } catch (e) { /* egal */ }
    if (t > 12.6 && t < 14.4) { if (Math.random() < dt * 6) SND.step(); sub('👮 DANIEL: „FINGER WEG VON VIKTOR!“'); }
    // 15–17: Daniel reißt es in zwei Hälften
    const rip = ease((t - 15) / .9);
    if (t > 15) { H[0].position.z = rip * 2.4; H[1].position.z = -rip * 2.4; H[0].rotation.x = rip * .5; H[1].rotation.x = -rip * .5; if (!F.rp) { F.rp = 1; SND.rip(); F.shake = 1; } sub(t < 17 ? '💥 Daniel reißt das Walross in ZWEI HÄLFTEN!' : 'Überall Organe …'); }
    if (t > 15.2 && !F.g) { F.g = 1; for (const s of [1, -1]) { const pts = [V(3.2, 1.3, 0), V(3.4, .8, s * .9), V(3.1, .2, s * 1.7), V(2.4, .12, s * 2.3), V(3.6, .1, s * 2.6)]; const tg = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 60, .11, 8, false), F.gutM); tg.castShadow = true; F.sc.add(tg); F.guts.push(tg); } }
    // Organe: spritzen raus (15.2–17.5), dann legt Daniel sie zu Buchstaben (18–26)
    if (t > 15.2) { org.visible = true; const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), s3 = new T.Vector3();
      for (let i = 0; i < F.N; i++) { const o = ORG[i];
        if (t < 18 + o.d) { if (!o.init) { o.init = 1; o.p.set(3.2 + rnd(-.4, .4), 1.2, rnd(-.6, .6)); } o.v.y -= 9 * dt; o.p.addScaledVector(o.v, dt * (t < 17.5 ? 1 : 0)); if (o.p.y < .1) { o.p.y = .1; o.v.multiplyScalar(.3); o.v.y = 0; } }
        else { if (!o.f) { o.f = o.p.clone(); if (Math.random() < .02) SND.squelch(.15); } const u = ease((t - 18 - o.d) / 1.1); o.p.copy(o.f).lerp(o.t, u); o.p.y = o.t.y + Math.sin(u * Math.PI) * 1.4; }
        e.set(o.rx, o.ry + t * .2 * (t < 18 ? 1 : 0), 0); q.setFromEuler(e); s3.setScalar(o.s); m4.compose(o.p, q, s3); org.setMatrixAt(i, m4); }
      org.instanceMatrix.needsUpdate = true; }
    if (t > 18 && t < 26.5) { dan.root.position.set(lerp(4.4, -1, ease((t - 18) / 8)), 0, 4 + Math.sin(t * 2) * 1.5); dan.root.rotation.y = Math.sin(t * 2) > 0 ? Math.PI : 0; sub('👮 Daniel legt die Organe ordentlich hin …'); }
    if (t > 26.5 && t < DUR - 3.4) { sub('🩸 ALLES GUTE ZUM GEBURTSTAG, VIKTOR! 🎂'); if (!F.m2) { F.m2 = 1; melody(392, true, .1); } }
    // Kamera
    let cp, cl;
    if (t < 5) { cp = V(lerp(-6, -2, t / 5), 2.2, 7.5); cl = V(adm.root.position.x + .5, 1.5, 0); }
    else if (t < 9.6) { cp = V(-.2, 1.9, 3.2); cl = V(.95, 1.3, 0); }
    else if (t < 12.6) { const u = (t - 9.6) / 3; cp = V(lerp(-.4, -3, u), lerp(1.3, 1.6, u), lerp(2.2, 5.2, u)); cl = V(3, lerp(1.2, 2.4, u), 0); }
    else if (t < 15) { cp = V(-2, 2.2, 7); cl = V(lerp(dan.root.position.x, 3.2, .4), 1.8, lerp(dan.root.position.z, 0, .4)); }
    else if (t < 18) { cp = V(-1.5, 2.4, 3.4); cl = V(3.2, 1, 0); }
    else { const u = ease((t - 18) / 6); cp = V(lerp(0, -1, u), lerp(4, 21, u), lerp(9, 16.5, u)); cl = V(-1, 0, lerp(5.5, 10, u)); }
    F.shake = Math.max(0, (F.shake || 0) - dt * 1.5); const sh = F.shake * .25 + (t > 9.5 && t < 12 ? .05 : 0);
    cam.position.copy(cp).add(V(rnd(-sh, sh), rnd(-sh, sh), rnd(-sh, sh))); cam.lookAt(cl);
    F.warm.intensity = t > 9.5 && t < 18 ? .6 + Math.random() * .8 : 1.6; F.warm.color.setHex(t > 9.5 && t < 18 ? 0xff4020 : 0xffb060);
    F.R.render(F.sc, cam);
    if (t > DUR) { stop(); return; }
    requestAnimationFrame(frame);
  }
  function stop() { if (!F) return; try { F.R.dispose(); } catch (e) { /* egal */ } F.canvas.remove(); F.ui.remove(); F = null; removeEventListener('keydown', onKey); if (L.state === 'game' && L.unlock) { /* Spiel läuft weiter */ } }
  function onKey(e) { if (e.code === 'Escape' || e.code === 'Space') stop(); }
  L.bdayFilm = function () {
    if (F) return; au(); if (AC && AC.state === 'suspended') AC.resume(); try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* egal */ }
    build(); F.ui.addEventListener('click', stop); addEventListener('keydown', onKey); addEventListener('resize', () => { if (F) { F.R.setSize(innerWidth, innerHeight, false); F.cam.aspect = innerWidth / innerHeight; F.cam.updateProjectionMatrix(); } });
    F.cam.aspect = innerWidth / innerHeight; F.cam.updateProjectionMatrix(); requestAnimationFrame(frame);
  };
  // Vorschau-Knopf: nur mit Admin-Skin sichtbar (bis der 10. Dezember da ist)
  addEventListener('load', () => {
    const mb = document.querySelector('#menu .mbtns'); if (!mb) return;
    const b = document.createElement('button'); b.className = 'btn'; b.textContent = '🎬 Geburtstagsfilm (Vorschau, nur Admin)'; b.style.cssText = 'background:#2a0a3a;border-color:#c070ff;color:#fff;display:none'; b.onclick = () => L.bdayFilm(); mb.appendChild(b);
    const upd = () => { let adm = false; try { adm = !!(L.waechterToken && L.waechterToken()); } catch (e) { /* egal */ } b.style.display = adm ? '' : 'none'; };
    upd(); setInterval(upd, 2000);
  });
})();
