'use strict';
// ⚔️ ARENA (eigener „Rivals“-Stil): 2–4 Freunde kämpfen gegeneinander auf Mini-Karten aus dem Spiel.
// Jeder startet mit der Mini-Pistole. Bessere Waffen, Skin-Kräfte (alle außer Admin-Skin und Beyza) und Rüstung/Schild
// kauft man mit Münzen – je stärker, desto teurer. Alle haben gleich viel Leben. Munition unendlich, Respawn nach dem Tod.
// Der Host zählt die Kills und schickt den Stand an alle. Erster mit 10 Kills (oder die meisten nach 4 Minuten) gewinnt.
(function () {
  const L = window.L, T = THREE, P = L.player, $ = L.$;
  const save = L.save;
  if (!Array.isArray(save.arenaOwned)) save.arenaOwned = ['minipistole'];
  if (!Array.isArray(save.arenaEquip)) save.arenaEquip = ['minipistole'];
  const AR = L.AR = { want: false, on: false, map: 0, t: 0, kills: {}, deaths: {}, round: null, next: 0, prot: 0, shieldCd: 0, blackT: 0, ring: null };
  const net = () => L.net || { role: 'solo', pid: 0 };
  const isHost = () => net().role === 'host', myPid = () => net().pid || 0;
  const nameOf = (pid) => (pid === myPid() ? 'Du' : L.remotes.get(pid) ? L.remotes.get(pid).name : 'Spieler ' + (pid + 1));
  const pids = () => [myPid(), ...L.remotes.keys()].filter((v, i, a) => a.indexOf(v) === i);
  const WIN_KILLS = 10, DUR = 240, HP = 100;
  // ---------- Karten (Mini-Versionen echter Orte) ----------
  const poi = (id, dx, dz) => () => { const p = (L.POIS || []).find((q) => q.id === id); return p ? { x: p.x + (dx || 0), z: p.z + (dz || 0) } : { x: 40, z: 40 }; };
  const MAPS = [
    { n: '🗼 Turmplatz', c: () => ({ x: L.TOWER.x + 32, z: L.TOWER.z + 32 }), r: 42 },
    { n: '🏎️ Autohaus-Straße', c: poi('autohaus', 0, 0), r: 40 },
    { n: '🛳️ Oststrand am Schiff', c: () => ({ x: 1462, z: 900 }), r: 38 },
    { n: '🚀 Raketenstart', c: () => (L.ROCKET ? { x: L.ROCKET.x + 20, z: L.ROCKET.z } : { x: -700, z: 900 }), r: 42 },
    { n: '🦭 Walross-Obby', c: () => (L.EGG && L.EGG.base ? { x: L.EGG.base.x, z: L.EGG.base.z } : { x: -1100, z: -1100 }), r: 36 },
    { n: '🌕 Mond', c: () => (L.MOON ? { x: L.MOON.x - 40, z: L.MOON.z + 40 } : { x: 120000, z: 0 }), r: 46 }
  ];
  // ---------- Shop: Waffen, Skin-Kräfte, Rüstung ----------
  const SHOP = [
    ['minipistole', '🔫 Mini-Pistole (Start)', 0, 'w'], ['pistole', '🔫 Pistole', 400, 'w'], ['schrotflinte', '💥 Schrotflinte', 1200, 'w'], ['gewehr', '🎯 Sturmgewehr', 2500, 'w'], ['granate', '💣 Granaten (3 pro Leben)', 800, 'w'],
    ['p_walross', '🦭 Walross-Kräfte', 2500, 'p', ['stosszahn', 'bauchplatscher', 'walrossbruell']],
    ['p_netz', '🕸️ Netzläufer-Kräfte', 3500, 'p', ['netzschuss', 'netzschwinger', 'netzzug', 'netzbombe']],
    ['p_stern', '⭐ Sternenschild-Kräfte', 4500, 'p', ['schildwurf', 'schildstoss', 'sternensprung']],
    ['p_loki', '🐍 Loki-Kräfte', 5000, 'p', ['lokidolch', 'lokizepter', 'illusion', 'tarnung']],
    ['p_koloss', '💚 Koloss-Kräfte', 6000, 'p', ['kolossfaust', 'donnerklatscher', 'erdbebensprung']],
    ['p_thor', '⚡ Thor-Kräfte', 7000, 'p', ['thorhammer', 'sturmaxt', 'gewitter']],
    ['a_weste', '🦺 Weste (+25 Rüstung)', 1500, 'a'], ['a_panzer', '🛡️ Panzer (+50 Rüstung)', 4000, 'a'], ['a_schild', '🔰 Energieschild (blockt alle 15 s einen Treffer)', 3000, 'a']
  ];
  const slotsOf = (k) => { const s = SHOP.find((q) => q[0] === k); return !s ? 0 : s[3] === 'p' ? s[4].filter((t) => L.ITEMS[t]).length : s[3] === 'w' ? 1 : 0; };
  const used = () => save.arenaEquip.reduce((a, k) => a + slotsOf(k), 0);
  const MAXSLOTS = 5;
  // ---------- Oberfläche ----------
  const css = document.createElement('style');
  css.textContent = `#arShop{position:fixed;inset:0;z-index:60;background:rgba(5,5,8,.86);display:flex;align-items:center;justify-content:center;padding:12px}
#arShop .bx{background:#14151c;border:2px solid #c02a2a;border-radius:16px;width:min(640px,100%);max-height:94vh;overflow:auto;color:#fff;padding:14px 16px;font-family:inherit}
#arShop h2{margin:0;font-family:Oswald,sans-serif;letter-spacing:1px}#arShop .co{color:#ffd84a;font-weight:800}
#arShop .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px;margin:10px 0}
#arShop .it{border:2px solid #333;border-radius:10px;padding:8px;background:#1c1e27;text-align:left;color:#fff;cursor:pointer;font:inherit}
#arShop .it.own{border-color:#4a6a4a}#arShop .it.eq{border-color:#ffd84a;box-shadow:0 0 0 1px #ffd84a}#arShop .it small{display:block;color:#aaa}#arShop .pr{color:#ffd84a;font-weight:700}
#arShop .row{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}
#arHud{position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:31;background:rgba(0,0,0,.65);color:#fff;font:600 16px Oswald,sans-serif;padding:5px 14px;border-radius:10px;pointer-events:none;white-space:nowrap}
#arBoard{position:fixed;right:10px;top:220px;z-index:31;background:rgba(0,0,0,.55);color:#fff;font:600 14px Oswald,sans-serif;padding:6px 10px;border-radius:10px;pointer-events:none;line-height:1.5}
#arBlack{position:fixed;inset:0;z-index:41;background:#000;opacity:0;pointer-events:none;display:flex;align-items:center;justify-content:center;color:#c02a2a;font:700 34px Oswald,sans-serif;transition:opacity .2s}
@media (max-width:600px){#arHud{top:auto;bottom:178px;font-size:14px}#arBoard{top:auto;bottom:220px;font-size:12px}}`;
  document.head.appendChild(css);
  const shop = document.createElement('div'); shop.id = 'arShop'; shop.hidden = true; document.body.appendChild(shop);
  const hud = document.createElement('div'); hud.id = 'arHud'; hud.hidden = true; document.body.appendChild(hud);
  const board = document.createElement('div'); board.id = 'arBoard'; board.hidden = true; document.body.appendChild(board);
  const black = document.createElement('div'); black.id = 'arBlack'; document.body.appendChild(black);
  function renderShop() {
    let h = `<div class="bx"><h2>⚔️ ARENA-SHOP</h2><div>Deine Münzen: <span class="co">🪙 ${(save.coins || 0).toLocaleString('de-DE')}</span> · Plätze: ${used()}/${MAXSLOTS}</div><p class="small" style="color:#aaa;margin:6px 0">Kaufen = für immer freigeschaltet. Antippen = ausrüsten (gilt ab dem nächsten Leben). Rüstung wirkt automatisch.</p>`;
    for (const [cat, title] of [['w', '🔫 Waffen'], ['p', '✨ Skin-Kräfte'], ['a', '🛡️ Rüstung & Schild']]) {
      h += `<h3 style="margin:8px 0 0">${title}</h3><div class="g">`;
      for (const s of SHOP.filter((q) => q[3] === cat)) {
        const own = save.arenaOwned.includes(s[0]), eq = save.arenaEquip.includes(s[0]) || (cat === 'a' && own);
        h += `<button class="it ${own ? 'own' : ''} ${eq ? 'eq' : ''}" data-k="${s[0]}">${s[1]}<small>${cat === 'p' ? s[4].filter((t) => L.ITEMS[t]).length + ' Fähigkeiten' : cat === 'a' ? 'wirkt immer' : 'unendlich Munition'}</small><span class="pr">${own ? (eq ? '✔ ausgerüstet' : 'gekauft') : s[2].toLocaleString('de-DE') + ' 🪙'}</span></button>`;
      }
      h += '</div>';
    }
    h += '<div class="row"><button class="btn" id="arClose">Schließen</button></div></div>';
    shop.innerHTML = h;
    shop.querySelectorAll('.it').forEach((b) => b.onclick = () => {
      const k = b.dataset.k, s = SHOP.find((q) => q[0] === k);
      if (!save.arenaOwned.includes(k)) { if ((save.coins || 0) < s[2]) { L.msg('🪙 Zu wenig Münzen.', 2000); return; } save.coins -= s[2]; save.arenaOwned.push(k); L.snd.pickup && L.snd.pickup(); if (s[3] !== 'a' && used() + slotsOf(k) <= MAXSLOTS) save.arenaEquip.push(k); }
      else if (s[3] !== 'a') { const i = save.arenaEquip.indexOf(k); if (i >= 0) { if (save.arenaEquip.length > 1) save.arenaEquip.splice(i, 1); } else if (used() + slotsOf(k) <= MAXSLOTS) save.arenaEquip.push(k); else L.msg('Nur ' + MAXSLOTS + ' Plätze in der Schnellleiste – erst etwas ablegen.', 2500); }
      L.persist(); renderShop();
    });
    shop.querySelector('#arClose').onclick = closeShop;
  }
  function openShop() { renderShop(); shop.hidden = false; L.uiBlock = true; if (L.unlock) L.unlock(); }
  function closeShop() { shop.hidden = true; L.uiBlock = false; }
  L.arShop = openShop;
  // Menü-Knopf + Lobby-Schalter
  addEventListener('load', () => {
    const hsb = $('btnHs');
    if (hsb) { const b = document.createElement('button'); b.className = 'btn'; b.id = 'btnArena'; b.textContent = '⚔️ Arena'; hsb.parentNode.insertBefore(b, hsb.nextSibling); b.onclick = () => { AR.want = true; if (L.HS) L.HS.want = false; $('btnMp').click(); renderToggle(); L.msg('⚔️ Arena: Erstelle einen Raum und gib den Code 1–3 Freunden. Im Shop (B) kaufst du Waffen und Kräfte.', 7000); }; const s2 = document.createElement('button'); s2.className = 'btn'; s2.textContent = '🛒 Arena-Shop'; s2.onclick = openShop; b.parentNode.insertBefore(s2, b.nextSibling); }
    const ht = $('hsToggle');
    if (ht) {
      const row = document.createElement('div'); row.className = 'row'; row.innerHTML = '<button class="btn" id="arToggle">⚔️ Arena: AUS</button><button class="btn" id="arMap"></button><button class="btn" id="arShopB">🛒 Shop</button>'; ht.parentNode.parentNode.insertBefore(row, ht.parentNode.nextSibling);
      const info = document.createElement('p'); info.className = 'small'; info.id = 'arInfo'; row.parentNode.insertBefore(info, row.nextSibling);
      $('arToggle').onclick = () => { AR.want = !AR.want; if (AR.want && L.HS) L.HS.want = false; renderToggle(); if (L.mp.renderLobby) L.mp.renderLobby(); };
      $('arMap').onclick = () => { AR.map = (AR.map + 1) % MAPS.length; renderToggle(); };
      $('arShopB').onclick = openShop;
    }
    const orl = L.mp.renderLobby; L.mp.renderLobby = function () { orl(); renderToggle(); };
    renderToggle();
    hookCore();
  });
  function renderToggle() {
    const t = $('arToggle'); if (!t) return; const host = isHost() || net().role === 'solo';
    t.textContent = '⚔️ Arena: ' + (AR.want ? 'AN' : 'AUS'); t.classList.toggle('primary', AR.want); t.disabled = !host;
    $('arMap').textContent = 'Karte: ' + MAPS[AR.map].n; $('arMap').disabled = !host || !AR.want;
    $('arInfo').textContent = AR.want ? 'Arena: 2–4 Spieler, jeder gegen jeden. Erster mit ' + WIN_KILLS + ' Kills gewinnt (oder die meisten nach 4 Minuten). Startwaffe: Mini-Pistole – bessere Waffen, Skin-Kräfte und Rüstung im Shop.' : '';
  }
  // ---------- Netz ----------
  function send(o) { if (L.mp && L.mp.send) L.mp.send(Object.assign({ t: 'ar' }, o)); }
  L.arMsg = function (m, from) {
    if (m.a === 'died') { if (isHost()) hostDied(from, m.k); return; }
    if (isHost()) return;
    if (m.a === 'start') begin(m); else if (m.a === 'state') { AR.kills = m.k || {}; AR.deaths = m.d || {}; AR.t = m.t; } else if (m.a === 'end') finish(m);
  };
  // ---------- Ablauf ----------
  const center = () => MAPS[AR.map].c();
  function spawnPoint() { const c = center(), R = MAPS[AR.map].r * .8; for (let k = 0; k < 40; k++) { const a = Math.random() * 6.283, d = Math.random() * R, x = c.x + Math.sin(a) * d, z = c.z + Math.cos(a) * d; if (!L.queryBoxes(x, z, 1).length && L.waterDepth(x, z) < -.2) return { x, z }; } return c; }
  function loadout() {
    const hot = []; for (const k of save.arenaEquip) { const s = SHOP.find((q) => q[0] === k); if (!s || !save.arenaOwned.includes(k)) continue; if (s[3] === 'w') hot.push({ type: k, count: k === 'granate' ? 3 : 1, mag: (L.ITEMS[k] && L.ITEMS[k].mag) || 1 }); else if (s[3] === 'p') for (const t of s[4]) if (L.ITEMS[t]) hot.push({ type: t, count: 1, mag: 1 }); }
    if (!hot.length) hot.push({ type: 'minipistole', count: 1, mag: 10 });
    for (let k = 0; k < P.hot.length; k++) P.hot[k] = hot[k] || null; P.sel = 0;
  }
  function armorMax() { return (save.arenaOwned.includes('a_panzer') ? 50 : 0) + (save.arenaOwned.includes('a_weste') ? 25 : 0); }
  function respawn() {
    const s = spawnPoint(); if (P.vehicle && L._leaveVehicle) L._leaveVehicle(true);
    P.x = s.x; P.z = s.z; P.y = .5; P.vx = P.vz = P.vy = 0; P.air = true; P.hp = HP; P.alive = true; AR.armor = armorMax(); AR.prot = 2; AR.shieldCd = 0; loadout();
  }
  function ringWall() {
    if (AR.ring) L.scene.remove(AR.ring); const c = center(), r = MAPS[AR.map].r;
    const m = new T.Mesh(new T.CylinderGeometry(r, r, 14, 64, 1, true), new T.MeshBasicMaterial({ color: 0xff3040, transparent: true, opacity: .16, side: T.DoubleSide, depthWrite: false }));
    m.position.set(c.x, 7, c.z); L.scene.add(m); AR.ring = m;
  }
  function begin(m) {
    AR.on = true; AR.map = m.map; AR.t = m.t; AR.kills = {}; AR.deaths = {}; L.hsPeace = true; ringWall(); respawn();
    L.banner('⚔️ ARENA: ' + MAPS[AR.map].n, 'Jeder gegen jeden! Erster mit ' + WIN_KILLS + ' Kills gewinnt. B = Shop (gilt ab dem nächsten Leben).');
  }
  function finish(m) {
    AR.on = false; L.hsPeace = false; hud.hidden = board.hidden = true; if (AR.ring) { L.scene.remove(AR.ring); AR.ring = null; }
    const mine = (m.k || AR.kills)[myPid()] || 0, win = m.win === myPid();
    const coins = (win ? 500 : 0) + mine * 50; save.coins = (save.coins || 0) + coins; L.persist();
    L.banner(win ? '🏆 DU HAST GEWONNEN!' : '⚔️ ' + nameOf(m.win) + ' GEWINNT!', 'Deine Kills: ' + mine + ' · +' + coins + ' 🪙' + (isHost() && AR.want ? ' · Nächste Runde in 15 s …' : ''));
    respawn();
  }
  function hostStart() {
    if (pids().length < 2) { L.msg('⚔️ Für die Arena brauchst du mindestens einen Freund im Raum (Code teilen).', 5000); AR.next = 20; return; }
    const m = { a: 'start', map: AR.map, t: DUR }; begin(m); send(m); AR.sendT = 0;
  }
  function hostDied(victim, killer) {
    AR.deaths[victim] = (AR.deaths[victim] || 0) + 1;
    if (killer != null && killer !== victim) { AR.kills[killer] = (AR.kills[killer] || 0) + 1; const txt = '💀 ' + nameOf(killer).replace('Du', 'Host') + ' → ' + nameOf(victim).replace('Du', 'Host'); L.mp.send({ t: 'msg', text: txt }); L.msg(txt.replace('Host →', 'Du →').replace('→ Host', '→ dich'), 2500); }
    send({ a: 'state', k: AR.kills, d: AR.deaths, t: AR.t });
    const top = Object.entries(AR.kills).sort((a, b) => b[1] - a[1])[0];
    if (top && top[1] >= WIN_KILLS) hostEnd(+top[0]);
  }
  function hostEnd(win) { const m = { a: 'end', win, k: AR.kills }; send(m); finish(m); AR.next = 15; }
  // Tod in der Arena: kein Rundenende, sondern Respawn
  function arenaDeath(why) {
    const killer = L.lastPvpFrom != null && performance.now() - (L.lastPvpT || 0) < 4000 ? L.lastPvpFrom : null;
    black.style.opacity = 1; black.textContent = '💀 ' + (why || 'Erwischt') + ' – gleich geht es weiter'; AR.blackT = 2;
    if (isHost()) hostDied(myPid(), killer); else send({ a: 'died', k: killer });
    L.lastPvpFrom = null; P.hp = HP; AR.prot = 3; respawn();
  }
  // ---------- Einhängen (nach dem Laden ganz außen) ----------
  function hookCore() {
    const oh = L.hurtPlayer;
    L.hurtPlayer = function (dmg, why) {
      if (!AR.on) return oh.apply(this, arguments);
      if (AR.prot > 0 || !(dmg > 0)) return;
      if (save.arenaOwned.includes('a_schild') && AR.shieldCd <= 0) { AR.shieldCd = 15; L.msg('🔰 Schild hat den Treffer geblockt!', 1200); L.snd.pickup && L.snd.pickup(); return; }
      if (AR.armor > 0) { const a = Math.min(AR.armor, dmg * .6); AR.armor -= a; dmg -= a; }
      if (P.hp - dmg <= 0) { arenaDeath(why); return; }
      P.hp -= dmg; P.hurtFlash = Math.min(1, (P.hurtFlash || 0) + dmg / 40); L.snd.hurt && L.snd.hurt();
    };
    // In der Arena gelten für alle die gleichen Werte (Skins nur als Aussehen, Kräfte kommen aus dem Shop)
    for (const k of ['heroDmgMul', 'heroSpeed', 'heroJump', 'heroSize', 'heroSwim']) { const o = L[k]; if (o) L[k] = function () { return AR.on ? 1 : o.apply(this, arguments); }; }
    for (const k of ['heroFly', 'heroNoFall', 'heroInvisX']) { const o = L[k]; if (o) L[k] = function () { return AR.on ? false : o.apply(this, arguments); }; }
    const os = L.suitOn; if (os) L.suitOn = function () { return AR.on ? false : os.apply(this, arguments); };
    const ou = L.updateEnv;
    L.updateEnv = function (dt, c, f, paused) { ou(dt, c, f, paused); if (!paused) tick(dt); };
    addEventListener('keydown', (e) => { if (AR.on && e.code === 'KeyB' && L.state === 'game') { if (shop.hidden) openShop(); else closeShop(); } });
  }
  function tick(dt) {
    if (L.state !== 'game' || !L.round) { if (AR.on) { AR.on = false; L.hsPeace = false; hud.hidden = board.hidden = true; } return; }
    if (isHost() && AR.want && !AR.on) { if (AR.round !== L.round) { AR.round = L.round; AR.next = 6; } AR.next -= dt; if (AR.next <= 0) hostStart(); }
    if (AR.blackT > 0) { AR.blackT -= dt; if (AR.blackT <= 0) black.style.opacity = 0; }
    if (!AR.on) { hud.hidden = board.hidden = true; return; }
    AR.prot = Math.max(0, AR.prot - dt); AR.shieldCd = Math.max(0, AR.shieldCd - dt); P.spawnProt = Math.max(P.spawnProt || 0, 1.5);
    if (isHost()) { AR.t -= dt; AR.sendT = (AR.sendT || 0) - dt; if (AR.sendT <= 0) { AR.sendT = 2; send({ a: 'state', k: AR.kills, d: AR.deaths, t: AR.t }); } if (AR.t <= 0) { const top = Object.entries(AR.kills).sort((a, b) => b[1] - a[1])[0]; hostEnd(top ? +top[0] : myPid()); return; } }
    else AR.t = Math.max(0, AR.t - dt);
    // Grenze der Mini-Karte
    if (P.vehicle && L._leaveVehicle) L._leaveVehicle(true);
    const c = center(), r = MAPS[AR.map].r, dx = P.x - c.x, dz = P.z - c.z, d = Math.hypot(dx, dz); if (d > r - 1) { P.x = c.x + dx / d * (r - 1); P.z = c.z + dz / d * (r - 1); }
    // unendlich Munition
    for (const h of P.hot) if (h && L.ITEMS[h.type] && L.ITEMS[h.type].mag) h.mag = L.ITEMS[h.type].mag;
    if (AR.ring) AR.ring.material.opacity = .12 + Math.sin(performance.now() / 300) * .05;
    const mine = AR.kills[myPid()] || 0;
    hud.hidden = false; hud.textContent = `⚔️ ${MAPS[AR.map].n} · ${Math.floor(AR.t / 60)}:${String(Math.floor(AR.t % 60)).padStart(2, '0')} · ${mine} Kills · ❤ ${Math.ceil(P.hp)}${AR.armor > 0 ? ' · 🛡️ ' + Math.ceil(AR.armor) : ''}${save.arenaOwned.includes('a_schild') ? (AR.shieldCd > 0 ? ' · 🔰 ' + Math.ceil(AR.shieldCd) + 's' : ' · 🔰 bereit') : ''}`;
    board.hidden = false; board.innerHTML = '<b>🏆 Kills</b><br>' + pids().map((p) => ({ p, k: AR.kills[p] || 0 })).sort((a, b) => b.k - a.k).map((o) => `${nameOf(o.p)}: ${o.k} <small style="opacity:.6">(${AR.deaths[o.p] || 0} ☠)</small>`).join('<br>');
  }
})();
