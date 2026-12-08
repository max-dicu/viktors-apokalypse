'use strict';
// Handy-Steuerung: Joystick links, Umsehen durch Wischen rechts, Knöpfe für alle Aktionen
(function () {
  const L = window.L, $ = L.$;
  const isTouch = /[?&]touch/.test(location.search) || (matchMedia('(pointer:coarse)').matches || (navigator.maxTouchPoints > 1 && /Macintosh|iPad/.test(navigator.userAgent)));
  L.isTouch = isTouch;
  if (!isTouch) return;
  document.body.classList.add('touch');
  // beim ersten Start am Handy: schnellere Grafik
  if (!L.save.mobileTuned) { const S = L.S(); S.shadows = false; S.view = 400; L.save.mobileTuned = true; L.persist(); }
  const P = L.player;

  const root = document.createElement('div');
  root.id = 'touch'; root.hidden = true;
  root.innerHTML = `
    <div id="tLook"></div>
    <div id="tJoy"><div id="tKnob"></div></div>
    <div class="tgrp" id="tTop">
      <button data-k="Tab" title="Inventar">🎒</button><button data-k="KeyM" title="Karte">🗺️</button><button data-act="chat" id="tChat" title="Chat">💬</button><button data-act="pause" title="Pause">☰</button>
    </div>
    <div class="tgrp" id="tFoot">
      <button data-k="ShiftLeft" data-toggle="1" id="tRun" title="Rennen">🏃</button><button data-k="KeyC" title="Schleichen">🧎</button>
      <button data-wheel="1" title="Nächster Platz">⏭️</button><button data-k="KeyU" title="Ultimate">⚡</button>
      <button data-k="KeyR" id="tReload" title="Nachladen">🔄</button><button data-act="more" id="tMore" title="Mehr">⋯</button>
      <button class="x" data-k="KeyX" title="Kriechen">🐛</button><button class="x" data-k="KeyG" title="Granate werfen">💣</button>
      <button class="x" data-k="KeyQ" title="Verband">🩹</button><button class="x" data-k="KeyZ" title="Dash">💨</button>
      <button class="x" data-k="KeyB" data-hold="1" title="Blocken">🛡️</button><button class="x" data-k="KeyL" title="Taschenlampe">🔦</button>
      <button class="x" data-act="zoom" title="Kamera: Ego-Sicht / nah / weit">🎥</button>
    </div>
    <div id="tAct">
      <button id="tFire" class="big" data-mouse="left" title="Benutzen / Angreifen">🔨</button>
      <button id="tJump" data-k="Space" title="Springen">⤴️</button>
      <button id="tAim" data-mouse="right" data-toggle="1" title="Zielen">🎯</button>
      <button id="tUse" data-k="KeyE" title="Aufheben / Benutzen">E</button>
      <button id="tVeh" data-k="KeyF" title="Einsteigen">🚗</button>
    </div>
    <div id="tCar" hidden>
      <div id="tCarSide"><button id="tZoomC" data-act="zoom" title="Kamera">🎥</button><button id="tHorn" data-k="KeyH" title="Hupe">📯</button><button id="tBelt" data-k="KeyB" title="Anschnallen">🔒</button><button id="tCust" data-k="KeyK" title="Customizen">🔧</button></div>
      <button id="tTele" data-k="KeyT" title="Teleport">🌀</button><button id="tWheel" data-k="ShiftLeft" title="Wheelie">🤸</button><button id="tFly" data-k="KeyV" title="Fliegen">🦸</button><button id="tUp" data-k="KeyE" title="Steigen">⬆️</button><button id="tDown" data-k="KeyC" title="Sinken">⬇️</button>
      <button id="tExit" data-k="KeyF" title="Aussteigen">🚪</button>
    </div>
    <div id="tDrive" hidden>
      <button id="dL" class="dp" data-k="KeyA" title="Links">◀</button><button id="dR" class="dp" data-k="KeyD" title="Rechts">▶</button>
      <button id="dGas" class="dp" data-k="KeyW" title="Gas">⏫</button><button id="dBrk" class="dp" data-k="KeyS" title="Bremse / Rückwärts">⏬</button>
      <button id="tBrake" class="dp" data-k="Space" title="Driften">DRIFT</button><button id="dOff" class="dp" data-act="krOff" title="Räder einfahren">🛞✖</button>
    </div>
    <div class="tgrp" id="tAdm" hidden style="position:absolute;left:118px;top:96px;display:grid;grid-template-columns:repeat(2,54px);gap:6px;z-index:5"><button id="tFly2" class="adm" data-k="KeyV" title="Fliegen an/aus">🦸<i>FLIEG</i></button><button id="tUp2" class="adm" data-k="Space" title="Hoch">⬆️<i>HOCH</i></button><button id="tDn2" class="adm" data-k="KeyC" title="Runter">⬇️<i>RUNTER</i></button><button id="tTp2" class="adm" data-k="KeyT" title="Teleport">🌀<i>TELEPORT</i></button><button id="tMp2" class="adm" data-k="KeyM" title="Karte">🗺️<i>PORTAL</i></button></div><div id="tSpd" hidden style="position:absolute;left:240px;top:96px;display:flex;flex-direction:column;gap:6px;z-index:5"><button class="adm" data-k="Equal" title="Schneller">➕<i>TEMPO</i></button><button class="adm" data-k="Minus" title="Langsamer">➖<i>TEMPO</i></button><button class="adm" data-k="ShiftLeft" data-toggle="1" title="Turbo">⚡<i>100er</i></button></div>
    <div id="rotateHint">📱 ↻<br>Bitte das Handy quer halten</div>`;
  document.body.appendChild(root);
  // Schließen-Knopf (✕) in allen großen Fenstern – am Handy gibt es keine M-/Tab-Taste
  for (const id of ['inv', 'mapPanel', 'keypad', 'noteView']) { const o = document.getElementById(id), p = o && (o.querySelector('.panel') || o); if (p && !p.querySelector('.ovX')) { const b = document.createElement('button'); b.className = 'ovX'; b.textContent = '✕'; b.addEventListener('click', (e) => { e.stopPropagation(); L.ui.closeOverlays(); }); p.appendChild(b); } }
  { const st = document.createElement('style'); st.textContent = '#tAdm[hidden],#tSpd[hidden]{display:none!important}.ovX{position:absolute;top:8px;right:8px;width:46px;height:46px;border-radius:12px;font-size:24px;z-index:9;background:rgba(200,40,40,.9);color:#fff;border:0;cursor:pointer}.overlay .panel{position:relative}#tAdm button.adm,#tSpd button.adm{width:54px;height:50px;font-size:21px;border-radius:14px;background:rgba(20,16,40,.72);border:2px solid #e8c040;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0;line-height:1}#tAdm button.adm i,#tSpd button.adm i{font:800 9px Arial;font-style:normal;margin-top:3px;letter-spacing:.5px}#tAdm button.on,#tSpd button.on{background:#e8c040;color:#000}'
    + '#tFoot:not(.open) .x{display:none}#tFoot{top:120px}'
    + '#tCarSide{position:absolute;right:8px;top:64px;display:flex;flex-direction:column;gap:6px}#touch #tCarSide button{position:relative}'
    + '#tDrive button{position:absolute}#touch #tDrive .dp{width:84px;height:84px;border-radius:20px;font-size:32px;background:rgba(10,10,14,.5);border:2px solid rgba(255,255,255,.35)}'
    + '#touch #tDrive .dp.on{background:rgba(255,255,255,.35)}#dL{left:18px;bottom:22px}#dR{left:116px;bottom:22px}'
    + '#touch #tDrive #dGas{right:18px;bottom:22px;height:104px;background:rgba(30,140,60,.55);border-color:#6f6}#touch #tDrive #dBrk{right:116px;bottom:22px;width:78px;height:78px;background:rgba(160,30,30,.55);border-color:#f77}'
    + '#touch #tDrive #tBrake{right:18px;bottom:140px;height:46px;border-radius:23px;font:900 15px Arial;letter-spacing:1px;background:rgba(200,150,20,.6);border-color:#fd4}#touch #tDrive #dOff{right:116px;bottom:112px;width:64px;height:50px;border-radius:16px;font-size:18px}'
    + '#touch #tCar #tExit{right:116px;bottom:112px;width:64px;height:50px;border-radius:16px}#touch #tCar #tUp{right:206px;bottom:90px}#touch #tCar #tDown{right:206px;bottom:26px}#touch #tCar #tTele{right:206px;bottom:154px}#touch #tCar #tWheel{right:116px;bottom:174px}'
    + '@media (max-height:500px){#touch #tDrive .dp{width:66px;height:66px;font-size:26px;border-radius:16px}#dR{left:94px}#touch #tDrive #dGas{height:84px}#touch #tDrive #dBrk{right:94px;width:62px;height:62px}#touch #tDrive #tBrake{bottom:114px;height:40px}#touch #tDrive #dOff,#touch #tCar #tExit{right:94px;bottom:92px;width:56px;height:44px}#touch #tCar #tUp{right:166px;bottom:76px}#touch #tCar #tDown{right:166px;bottom:20px}#touch #tCar #tTele{right:166px;bottom:132px}#touch #tCar #tWheel{right:94px;bottom:144px}#tFoot{top:104px}#tCarSide{top:56px}}'; document.head.appendChild(st); }

  // ---------- Knöpfe ----------
  const fireKey = (code, key) => {
    window.dispatchEvent(new KeyboardEvent('keydown', { code, key: key || code, bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keyup', { code, key: key || code, bubbles: true }));
  };
  function press(b) {
    L.initAudio();
    const k = b.dataset.k, mb = b.dataset.mouse, act = b.dataset.act;
    if (act === 'chat') { fireKey('Enter', 'Enter'); return null; }
    if (act === 'pause') { if (L.ui.pause) L.ui.pause(); return null; }
    if (act === 'zoom') { L.cycleZoom(); return null; }
    if (act === 'more') { const o = $('tFoot').classList.toggle('open'); b.classList.toggle('on', o); return null; }
    if (act === 'krOff') { if (L.krToggleWheels) L.krToggleWheels(); return null; }
    if (b.dataset.wheel) { P.sel = P.sel >= P.hot.length - 1 ? -1 : P.sel + 1; return null; }
    if (k === 'Tab' || k === 'KeyM') { fireKey(k); return null; }
    if (b.dataset.toggle) {
      if (k) { L.keys[k] = !L.keys[k]; b.classList.toggle('on', !!L.keys[k]); }
      if (mb) { L.mouse[mb] = !L.mouse[mb]; b.classList.toggle('on', !!L.mouse[mb]); }
      return null;
    }
    b.classList.add('on');
    if (k) { L.keys[k] = true; L.pressed.add(k); return () => { L.keys[k] = false; b.classList.remove('on'); }; }
    if (mb === 'left') { L.mouse.left = true; L.mouse.click = true; return () => { L.mouse.left = false; b.classList.remove('on'); }; }
    return () => b.classList.remove('on');
  }
  const held = new Map();
  root.querySelectorAll('button').forEach((b) => {
    b.addEventListener('touchstart', (e) => {
      e.preventDefault(); e.stopPropagation();
      for (const t of e.changedTouches) { const rel = press(b); if (rel) held.set(t.identifier, rel); }
    }, { passive: false });
    const end = (e) => {
      e.preventDefault(); e.stopPropagation();
      for (const t of e.changedTouches) { const rel = held.get(t.identifier); if (rel) { rel(); held.delete(t.identifier); } }
    };
    b.addEventListener('touchend', end, { passive: false });
    b.addEventListener('touchcancel', end, { passive: false });
  });

  // ---------- Joystick (links) und Umsehen (rechts) ----------
  const joy = $('tJoy'), knob = $('tKnob'), layer = $('tLook'), runBtn = $('tRun');
  let joyId = null, jx0 = 0, jy0 = 0, lookId = null, lx = 0, ly = 0;
  // Zwei-Finger-Zoom (Pinch): zwei Finger auf dem Spielfeld, die nicht der Joystick sind – oder zwei, die fast gleichzeitig aufsetzen
  const tp = new Map(); let pin = null;
  function pinStart(a, b) { const A = tp.get(a), B = tp.get(b); if (!A || !B || !L.setZoom) return false; pin = { a, b, d0: Math.max(30, Math.hypot(A.x - B.x, A.y - B.y)), z0: L.getZoom() }; if (joyId !== null && (joyId === a || joyId === b)) { joyId = null; setJoy(0, 0); joy.classList.remove('act'); joy.style.left = ''; joy.style.top = ''; } lookId = null; return true; }
  const R = 55; let driveOn = false;
  function setJoy(x, y) {
    knob.style.transform = `translate(${x * R}px, ${y * R}px)`;
    const th = 0.3;
    L.keys.KeyW = y < -th; L.keys.KeyS = y > th; L.keys.KeyA = x < -th; L.keys.KeyD = x > th;
    if (Math.hypot(x, y) < 0.15 && L.keys.ShiftLeft) { L.keys.ShiftLeft = false; runBtn.classList.remove('on'); }
  }
  function hotbarTap(x, y) {
    const hb = $('hotbar'); if (!hb) return false;
    const kids = hb.children;
    for (let i = 0; i < kids.length; i++) {
      const r = kids[i].getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) { L.selectSlot(i); return true; }
    }
    return false;
  }
  layer.addEventListener('touchstart', (e) => {
    e.preventDefault(); L.initAudio();
    for (const t of e.changedTouches) {
      if (hotbarTap(t.clientX, t.clientY)) continue;
      const now = performance.now(); tp.set(t.identifier, { x: t.clientX, y: t.clientY, x0: t.clientX, y0: t.clientY, t0: now });
      if (!pin && !driveOn) { const all = [...tp.keys()].filter((k) => k !== t.identifier); const free = all.filter((k) => k !== joyId); if (all.length === 1) { const o = tp.get(all[0]); if (now - o.t0 < 300 && Math.hypot(o.x - o.x0, o.y - o.y0) < 14 && pinStart(all[0], t.identifier)) continue; } if (free.length === 1 && free[0] === lookId && (t.clientX >= innerWidth * 0.42 || joyId !== null) && pinStart(lookId, t.identifier)) continue; }
      if (pin) continue;
      if (t.clientX < innerWidth * 0.42 && joyId === null && !driveOn) {
        joyId = t.identifier; jx0 = t.clientX; jy0 = t.clientY;
        joy.classList.add('act'); joy.style.left = (jx0 - 60) + 'px'; joy.style.top = (jy0 - 60) + 'px';
        setJoy(0, 0);
      } else if (lookId === null) { lookId = t.identifier; lx = t.clientX; ly = t.clientY; }
    }
  }, { passive: false });
  layer.addEventListener('touchmove', (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) { const q = tp.get(t.identifier); if (q) { q.x = t.clientX; q.y = t.clientY; } }
    if (pin) { const A = tp.get(pin.a), B = tp.get(pin.b); if (A && B) { const d = Math.max(10, Math.hypot(A.x - B.x, A.y - B.y)); L.setZoom(pin.z0 + (pin.d0 - d) / 22, true); } return; }
    for (const t of e.changedTouches) {
      if (t.identifier === joyId) {
        let dx = t.clientX - jx0, dy = t.clientY - jy0;
        const d = Math.hypot(dx, dy);
        if (d > R) { dx = dx / d * R; dy = dy / d * R; }
        setJoy(dx / R, dy / R);
      } else if (t.identifier === lookId) {
        L.mouse.dx += (t.clientX - lx) * 2.2; L.mouse.dy += (t.clientY - ly) * 2.2;
        lx = t.clientX; ly = t.clientY;
      }
    }
  }, { passive: false });
  const tend = (e) => {
    for (const t of e.changedTouches) {
      tp.delete(t.identifier);
      if (pin && (t.identifier === pin.a || t.identifier === pin.b)) { pin = null; L.persist(); }
      if (t.identifier === joyId) { joyId = null; setJoy(0, 0); joy.classList.remove('act'); joy.style.left = ''; joy.style.top = ''; }
      if (t.identifier === lookId) lookId = null;
    }
  };
  layer.addEventListener('touchend', tend);
  layer.addEventListener('touchcancel', tend);

  // Fenster (Inventar, Karte, Tastenfeld) durch Tippen daneben schließen
  ['inv', 'mapPanel', 'keypad'].forEach((id) => $(id).addEventListener('click', (e) => { if (e.target === $(id)) L.ui.closeOverlays(); }));

  // Vollbild und Querformat beim Starten
  function fullscreen() {
    const d = document.documentElement;
    try { if (!document.fullscreenElement && d.requestFullscreen) d.requestFullscreen().catch(() => {}); } catch (e) { /* nicht unterstützt */ }
    try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); } catch (e) { /* nicht unterstützt */ }
  }
  ['btnPlay', 'btnMp', 'mpStart', 'stashGo'].forEach((id) => { const b = $(id); if (b) b.addEventListener('click', fullscreen); });

  // ---------- Anzeige je nach Lage ----------
  setInterval(() => {
    const ing = L.state === 'game' && !L.paused && !L.mpPause;
    root.hidden = !ing;
    document.body.classList.toggle('ingame', L.state === 'game');
    if (!ing) { if (joyId !== null) { joyId = null; setJoy(0, 0); } return; }
    const inV = !!P.vehicle, wm = !!(L.krWheelsOn && L.krWheelsOn()), drv = (inV && !(P.seat > 0)) || wm;
    if (drv !== driveOn) { driveOn = drv; if (joyId !== null) { joyId = null; joy.classList.remove('act'); joy.style.left = ''; joy.style.top = ''; } setJoy(0, 0); L.keys.Space = false; }
    $('tDrive').hidden = !drv; $('dOff').hidden = !wm; joy.hidden = drv;
    $('tCar').hidden = !inV; $('tAct').hidden = inV || wm; $('tFoot').hidden = inV || wm;
    $('tBelt').hidden = !inV || P.vehicle.t.kind !== 'car';
    $('tTele').hidden = !inV || !P.vehicle.t.teleport || P.seat > 0;
    $('tWheel').hidden = !inV || !P.vehicle.t.wheelie || P.seat > 0;
    $('tFly').hidden = true;
    { const suit = !!(L.suitOn && L.suitOn()), adm = !inV && (suit || !!(L.titanOn && L.titanOn()) || !!(L.heroFly && L.heroFly())); $('tTp2').hidden = !suit; $('tAdm').hidden = !adm; $('tAdm').style.display = adm ? 'flex' : 'none'; $('tUp2').hidden = !P.flying; $('tDn2').hidden = !P.flying; $('tMp2').hidden = !suit; $('tFly2').classList.toggle('on', !!P.flying); $('tSpd').hidden = !(adm && P.flying); $('tSpd').style.display = adm && P.flying ? 'flex' : 'none'; const fs2 = document.getElementById('flySpd'); if (fs2) { fs2.style.bottom = 'auto'; fs2.style.top = '8px'; } }
    $('tCust').hidden = !(L.wsHint && L.wsHint());
    $('tDown').hidden = !inV || !(P.vehicle.t.fly || P.vehicle.t.plane || P.vehicle.t.sub) || P.seat > 0;
    $('tUp').hidden = !inV || !(P.vehicle.t.fly || P.vehicle.t.plane || P.vehicle.t.sub || P.vehicle.t.jetFly) || P.seat > 0;
    $('tBrake').textContent = inV && P.vehicle.t.sub ? '🚀' : 'DRIFT';
    $('tChat').hidden = !(L.net && L.net.connected);
    const it = L.selType ? L.selType() : null;
    $('tFire').textContent = it ? L.ITEMS[it].icon : '✋';
    $('tAim').hidden = !(it && L.isGun && L.isGun(it)); $('tReload').hidden = $('tAim').hidden;
    if ($('tAim').hidden && L.mouse.right) { L.mouse.right = false; $('tAim').classList.remove('on'); }
  }, 150);
})();
