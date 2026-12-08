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
    const MAPS = L.ARENA_MAPS; // kompakte Arena-Inseln (arenamaps.js)
  // ---------- Shop: Waffen, Skin-Kräfte, Rüstung ----------
  const SHOP = [
    ['minipistole', '🔫 Mini-Pistole (Start)', 0, 'w'], ['pistole', '🔫 Pistole', 400, 'w'], ['schrotflinte', '💥 Schrotflinte', 1200, 'w'], ['gewehr', '🎯 Sturmgewehr', 2500, 'w'], ['granate', '💣 Granaten (3 pro Leben)', 800, 'w'],
    ['p_walross', '🦭 Walross-Kräfte', 2500, 'p', ['stosszahn', 'bauchplatscher', 'walrossbruell']],
    ['p_netz', '🕸️ Netzläufer-Kräfte', 3500, 'p', ['netzschuss', 'netzschwinger', 'netzzug', 'netzbombe']],
    ['p_stern', '⭐ Sternenschild-Kräfte', 4500, 'p', ['schildwurf', 'schildstoss', 'sternensprung']],
    ['p_loki', '🐍 Loki-Kräfte', 5000, 'p', ['lokidolch', 'lokizepter', 'illusion', 'tarnung']],
    ['p_koloss', '💚 Koloss-Kräfte', 6000, 'p', ['kolossfaust', 'donnerklatscher', 'erdbebensprung']],
    ['p_thor', '⚡ Thor-Kräfte', 7000, 'p', ['thorhammer', 'sturmaxt', 'gewitter']],
    ['a_weste', '🦺 Weste (+25 Rüstung)', 1500, 'a'], ['a_panzer', '🛡️ Panzer (+50 Rüstung)', 4000, 'a'], ['a_holzschild', '🪵 Holzschild (hält 60 Schaden, bricht schnell)', 800, 'a'], ['a_stahlschild', '🛡️ Stahlschild (hält 160 Schaden)', 2200, 'a'], ['a_schild', '🔰 Energieschild (hält 260 Schaden, lädt sich wieder auf)', 3000, 'a']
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
    if (hsb) { const b = document.createElement('button'); b.className = 'btn'; b.id = 'btnArena'; b.textContent = '⚔️ Arena'; hsb.parentNode.insertBefore(b, hsb.nextSibling); const bb = document.createElement('button'); bb.className = 'btn'; bb.id = 'btnArenaBots'; bb.textContent = '🤖 Arena gegen Bots'; b.parentNode.insertBefore(bb, b.nextSibling); bb.onclick = () => { AR.botWant = true; AR.want = false; const pl = $('btnPlay'); if (pl) pl.click(); }; b.onclick = () => { AR.want = true; if (L.HS) L.HS.want = false; $('btnMp').click(); renderToggle(); L.msg('⚔️ Arena: Erstelle einen Raum und gib den Code 1–3 Freunden. Im Shop (B) kaufst du Waffen und Kräfte.', 7000); }; const s2 = document.createElement('button'); s2.className = 'btn'; s2.textContent = '🛒 Arena-Shop'; s2.onclick = openShop; b.parentNode.insertBefore(s2, b.nextSibling); }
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
  // ---------- Arena alleine gegen Bots: ein Pfad mit 12 Stufen ----------
  const LV = [
    { n: 'Blocklinge', m: [['blockling', 3]], w: ['minipistole'], map: 0, hp: .7 },
    { n: 'Mehr Blocklinge', m: [['blockling', 5]], w: ['minipistole'], map: 0, hp: .8 },
    { n: 'Viktor', m: [['viktor', 2]], w: ['pistole'], map: 1, hp: .8 },
    { n: 'Schwellengänger', m: [['schwelle', 3]], w: ['pistole'], map: 1, hp: .9 },
    { n: 'Viktor + Blocklinge', m: [['viktor', 3], ['blockling', 3]], w: ['schrotflinte'], map: 2, hp: 1 },
    { n: 'Die Gesichtslosen', m: [['langer', 3]], w: ['schrotflinte'], map: 2, hp: 1 },
    { n: 'Roller-Viktoren', m: [['rollerviktor', 3]], w: ['gewehr'], map: 0, hp: 1 },
    { n: 'Marsianer', m: [['marsianer', 4]], w: ['gewehr'], map: 1, hp: 1.1 },
    { n: 'Greifer', m: [['greifer', 2, .7]], w: ['gewehr', 'granate'], map: 2, hp: 1 },
    { n: 'BOSS: Daniel', m: [['daniel', 1]], w: ['schrotflinte', 'granate'], map: 0, hp: 1.6, boss: 1 },
    { n: 'BOSS: Capybara-Daniel + Viktoren', m: [['capydaniel', 1], ['viktor', 4]], w: ['gewehr', 'schrotflinte', 'granate'], map: 1, hp: 1.4, boss: 1 },
    { n: 'ENDBOSS: Der Rufer', m: [['rufer', 1, .5]], w: ['gewehr', 'schrotflinte', 'granate'], map: 2, hp: 1.2, boss: 1 }
  ];
  const ICON = { blockling: '🧱', viktor: '🧟', schwelle: '🚪', langer: '👤', rollerviktor: '🛴', marsianer: '👽', greifer: '🦑', daniel: '👮', capydaniel: '🦫', rufer: '📢' };
  let BOTS = [];
  const botsLeft = () => BOTS.filter((m) => !m.dead).length;
  const path = document.createElement('div'); path.id = 'arPath'; path.hidden = true; document.body.appendChild(path);
  { const st = document.createElement('style'); st.textContent = '#arPath{position:fixed;inset:0;z-index:62;background:radial-gradient(ellipse at 50% 30%,#2a0a0a,#07070a 70%);display:flex;flex-direction:column;align-items:center;overflow:auto;padding:14px;color:#fff;font-family:Oswald,Arial,sans-serif}#arPath h2{margin:4px 0;letter-spacing:2px}#arPath .pth{position:relative;width:min(760px,100%);display:grid;grid-template-columns:repeat(4,1fr);gap:18px 10px;margin:12px 0}#arPath .nd{position:relative;border:2px solid #444;border-radius:14px;background:#15161d;padding:8px;text-align:center;color:#fff;font:inherit;cursor:pointer;min-height:96px}#arPath .nd.done{border-color:#3ad86a}#arPath .nd.open{border-color:#ffd84a;box-shadow:0 0 14px rgba(255,216,74,.5)}#arPath .nd.lock{opacity:.45;cursor:not-allowed}#arPath .nd.boss{background:#2a0c0c}#arPath .nd b{display:block;font-size:13px}#arPath .nd i{font-style:normal;font-size:22px;letter-spacing:2px}#arPath .nd small{display:block;color:#aaa;font-size:11px}#arPath .nd em{position:absolute;top:-10px;left:-8px;background:#c02a2a;border-radius:50%;width:26px;height:26px;line-height:26px;font-style:normal;font-size:13px}#arPath .row{display:flex;gap:8px}@media (max-width:600px){#arPath .pth{grid-template-columns:repeat(2,1fr)}}'; document.head.appendChild(st); }
  const WN = { minipistole: '🔫 Mini-Pistole', pistole: '🔫 Pistole', schrotflinte: '💥 Schrotflinte', gewehr: '🎯 Sturmgewehr', granate: '💣 Granaten' };
  function openPath() {
    const done = save.arenaLvl || 0; L.uiBlock = true; if (L.unlock) L.unlock();
    let h = '<h2>🤖 ARENA-PFAD</h2><div style="color:#ccc;font-size:14px;text-align:center;max-width:620px">Alleine gegen Monster und Bosse. Die Waffen sind pro Stufe vorgegeben – unendlich Munition. Jede Stufe schaltet die nächste frei.</div><div class="pth">';
    LV.forEach((v, i) => { const st = i < done ? 'done' : i === done ? 'open' : 'lock'; h += '<button class="nd ' + st + (v.boss ? ' boss' : '') + '" data-i="' + i + '"><em>' + (i + 1) + '</em><i>' + v.m.map((q) => (ICON[q[0]] || '👾').repeat(Math.min(q[1], 4))).join('') + '</i><b>' + v.n + '</b><small>' + v.w.map((w) => WN[w] || w).join(' · ') + '</small><small>' + (i < done ? '✔ geschafft' : i === done ? '▶ starten' : '🔒') + '</small></button>'; });
    h += '</div><div class="row"><button class="btn" id="arPathX">Zurück in die Welt</button></div>'; path.innerHTML = h; path.hidden = false;
    path.querySelectorAll('.nd').forEach((b) => b.onclick = () => { const i = +b.dataset.i; if (i > (save.arenaLvl || 0)) { L.msg('🔒 Erst die Stufe davor schaffen!', 1500); return; } startBot(i); });
    path.querySelector('#arPathX').onclick = () => { path.hidden = true; L.uiBlock = false; AR.botWant = false; };
  }
  function clearBots() { const E = L.ents; for (const m of BOTS) { L.scene.remove(m.rig.root); const k = E.monsters.indexOf(m); if (k >= 0) E.monsters.splice(k, 1); if (L.byId) L.byId.delete(m.key); } BOTS = []; }
  function startBot(i) {
    const v = LV[i]; path.hidden = true; L.uiBlock = false; clearBots(); AR.bot = i + 1; AR.map = v.map; AR.on = true; AR.t = 600; AR.kills = {}; AR.deaths = {}; L.hsPeace = true; ringWall(); respawn();
    const lo = v.w.map((w) => ({ type: w, count: w === 'granate' ? 3 : 1, mag: (L.ITEMS[w] && L.ITEMS[w].mag) || 1 })); for (let k = 0; k < P.hot.length; k++) P.hot[k] = lo[k] || null; P.sel = 0;
    const c = center(); let n = 0; const SPS = MAPS[AR.map].spawns.slice().sort((a, b) => Math.hypot(b.x - P.x, b.z - P.z) - Math.hypot(a.x - P.x, a.z - P.z));
    for (const [kind, cnt, sc] of v.m) for (let q = 0; q < cnt; q++) { const sp = SPS[n++ % 5], x = sp.x + (Math.random() - .5) * 2, z = sp.z + (Math.random() - .5) * 2; const m = L.spawnMonster(kind, x, z); m.hp = Math.round(m.hp * v.hp); if (sc) m.rig.root.scale.setScalar(sc); m.home = { x: c.x, z: c.z }; m.isl = { x: c.x, z: c.z, r: MAPS[AR.map].r - 11, arena: true }; m.state = 'chase'; m.tx = P.x; m.tz = P.z; m.prey = P; m.timer = 6; m.arBot = true; BOTS.push(m); }
    L.banner('⚔️ STUFE ' + (i + 1) + ': ' + v.n, 'Besiege alle ' + BOTS.length + ' Gegner! Waffen: ' + v.w.map((w) => WN[w] || w).join(', '));
  }
  const CR = { x: 0, z: 0 };
  function botTick(dt) {
    const c = center(), r = MAPS[AR.map].r;
    for (const m of BOTS) { if (m.dead) continue; if (L.collide) { L.collide(m.x, m.z, .7, 0, CR); m.x = CR.x; m.z = CR.z; } const dx = m.x - c.x, dz = m.z - c.z, d = Math.hypot(dx, dz); if (d > r - 1) { m.x = c.x + dx / d * (r - 1); m.z = c.z + dz / d * (r - 1); } if (m.state === 'wander' || m.state === 'search') { m.state = 'chase'; m.tx = P.x; m.tz = P.z; m.prey = P; m.timer = 4; } }
    if (BOTS.length && !botsLeft()) { const i = AR.bot - 1, v = LV[i]; const first = (save.arenaLvl || 0) <= i; if (first) save.arenaLvl = i + 1; const coins = (v.boss ? 800 : 200) + i * 80; save.coins = (save.coins || 0) + (first ? coins : Math.round(coins / 4)); L.persist(); L.banner('🏆 STUFE ' + (i + 1) + ' GESCHAFFT!', '+' + (first ? coins : Math.round(coins / 4)) + ' 🪙' + (i + 1 < LV.length ? ' · Nächste Stufe freigeschaltet!' : ' · Du hast den ganzen Pfad geschafft!')); endBot(); setTimeout(openPath, 3500); }
  }
  function endBot() { egoOff(); AR.on = false; AR.bot = 0; L.hsPeace = false; hud.hidden = board.hidden = true; if (AR.ring) { L.scene.remove(AR.ring); AR.ring = null; } setTimeout(clearBots, 2500); }
  L.arOpenPath = openPath;
  // ---------- Netz ----------
  function send(o) { if (L.mp && L.mp.send) L.mp.send(Object.assign({ t: 'ar' }, o)); }
  L.arMsg = function (m, from) {
    if (m.a === 'died') { if (isHost()) hostDied(from, m.k); return; }
    if (isHost()) return;
    if (m.a === 'start') begin(m); else if (m.a === 'state') { AR.kills = m.k || {}; AR.deaths = m.d || {}; AR.t = m.t; } else if (m.a === 'end') finish(m);
  };
  // ---------- Ablauf ----------
  const center = () => MAPS[AR.map].c();
  function foes() { const o = []; for (const r of L.remotes.values()) if (r && !r.gone && r.x !== undefined) o.push(r); for (const m of BOTS) if (!m.dead) o.push(m); return o; }
  function spawnPoint() { const map = MAPS[AR.map], F = foes(); let best = null, bs = -1; for (const s of map.spawns) { let d = 999; for (const f of F) d = Math.min(d, Math.hypot(f.x - s.x, f.z - s.z)); d += Math.random() * 3; if (d > bs) { bs = d; best = s; } } return best ? { x: best.x, z: best.z } : map.c(); }
  function loadout() {
    const hot = []; for (const k of save.arenaEquip) { const s = SHOP.find((q) => q[0] === k); if (!s || !save.arenaOwned.includes(k)) continue; if (s[3] === 'w') hot.push({ type: k, count: k === 'granate' ? 3 : 1, mag: (L.ITEMS[k] && L.ITEMS[k].mag) || 1 }); else if (s[3] === 'p') for (const t of s[4]) if (L.ITEMS[t]) hot.push({ type: t, count: 1, mag: 1 }); }
    if (!hot.length) hot.push({ type: 'minipistole', count: 1, mag: 10 });
    for (let k = 0; k < P.hot.length; k++) P.hot[k] = hot[k] || null; P.sel = 0;
  }
  function shieldMax() { if (AR.bot) return 0; const o = save.arenaOwned; return o.includes('a_schild') ? 260 : o.includes('a_stahlschild') ? 160 : o.includes('a_holzschild') ? 60 : 0; }
  function armorMax() { if (AR.bot) return 0;  return (save.arenaOwned.includes('a_panzer') ? 50 : 0) + (save.arenaOwned.includes('a_weste') ? 25 : 0); }
  function respawn() {
    const s = spawnPoint(); if (P.vehicle && L._leaveVehicle) L._leaveVehicle(true);
    P.x = s.x; P.z = s.z; P.y = .5; P.vx = P.vz = P.vy = 0; P.air = true; P.hp = HP; P.alive = true; AR.armor = armorMax(); AR.shield = shieldMax(); AR.shieldT = 0; AR.prot = 2; AR.shieldCd = 0; loadout();
  }
  function ringWall() {
    if (AR.ring) L.scene.remove(AR.ring); MAPS[AR.map].build(); egoOn(); const c = center(), r = MAPS[AR.map].r;
    const m = new T.Mesh(new T.CylinderGeometry(r, r, 14, 64, 1, true), new T.MeshBasicMaterial({ color: 0xff3040, transparent: true, opacity: .16, side: T.DoubleSide, depthWrite: false }));
    m.position.set(c.x, 7, c.z); L.scene.add(m); AR.ring = m;
  }
  function begin(m) {
    AR.on = true; AR.map = m.map; AR.t = m.t; AR.kills = {}; AR.deaths = {}; L.hsPeace = true; ringWall(); respawn();
    L.banner('⚔️ ARENA: ' + MAPS[AR.map].n, 'Jeder gegen jeden! Erster mit ' + WIN_KILLS + ' Kills gewinnt. B = Shop (gilt ab dem nächsten Leben).');
  }
  function finish(m) {
    egoOff(); AR.on = false; L.hsPeace = false; hud.hidden = board.hidden = true; if (AR.ring) { L.scene.remove(AR.ring); AR.ring = null; }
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
    if (AR.bot) { black.style.opacity = 1; black.textContent = '💀 ' + (why || 'Erwischt') + ' – Stufe verloren'; AR.blackT = 2.5; P.hp = HP; endBot(); clearBots(); respawn(); setTimeout(openPath, 2600); return; }
    const killer = L.lastPvpFrom != null && performance.now() - (L.lastPvpT || 0) < 4000 ? L.lastPvpFrom : null;
    black.style.opacity = 1; black.textContent = '💀 ' + (why || 'Erwischt') + ' – gleich geht es weiter'; AR.blackT = 2;
    if (isHost()) hostDied(myPid(), killer); else send({ a: 'died', k: killer });
    L.lastPvpFrom = null; P.hp = HP; AR.prot = 3; respawn();
  }
  // ---------- Ego-Sicht wie bei Arena-Shootern (Kamera-Knopf / Mausrad schaltet weiter um) ----------
  function egoOn() { if (AR.ego || !L.setZoom) return; AR.ego = true; AR.zoomPrev = L.getZoom(); L.setZoom(0, true); }
  function egoOff() { if (!AR.ego || !L.setZoom) return; AR.ego = false; L.setZoom(AR.zoomPrev == null ? 4 : AR.zoomPrev, true); }
  // ---------- Treffer-Feedback: Trefferkreuz, Schadenszahlen, Eliminiert, Richtungsanzeige, rote Ränder ----------
  { const st = document.createElement('style'); st.textContent = '#arHit{position:fixed;left:50%;top:50%;width:28px;height:28px;margin:-14px 0 0 -14px;z-index:32;pointer-events:none;opacity:0;transition:opacity .18s}#arHit:before,#arHit:after{content:"";position:absolute;left:13px;top:0;width:2.5px;height:28px;background:#fff;box-shadow:0 0 3px #000;transform:rotate(45deg)}#arHit:after{transform:rotate(-45deg)}#arHit.k:before,#arHit.k:after{background:#ff3030}.arDmg{position:fixed;z-index:32;pointer-events:none;font:800 20px Oswald,Arial,sans-serif;color:#fff;text-shadow:0 2px 3px #000;transition:transform .8s ease-out,opacity .8s;white-space:nowrap}.arDmg.k{color:#ff4040;font-size:26px}#arKill{position:fixed;left:50%;top:36%;transform:translate(-50%,-50%) scale(1);z-index:33;font:800 32px Oswald,Arial,sans-serif;color:#ff4040;text-shadow:0 3px 8px #000;opacity:0;transition:opacity .25s,transform .25s;pointer-events:none;letter-spacing:2px}#arDir{position:fixed;left:50%;top:50%;width:240px;height:240px;margin:-120px 0 0 -120px;z-index:32;pointer-events:none;opacity:0;transition:opacity .5s}#arDir i{position:absolute;left:70px;top:0;width:100px;height:22px;border-top:7px solid rgba(255,40,40,.95);border-radius:50%/100% 100% 0 0;filter:drop-shadow(0 0 4px #f00)}#arLow{position:fixed;inset:0;z-index:30;pointer-events:none;opacity:0;box-shadow:inset 0 0 140px 30px rgba(200,0,0,.75);transition:opacity .3s}'; document.head.appendChild(st); }
  const mk = (id, h) => { const e = document.createElement('div'); e.id = id; if (h) e.innerHTML = h; document.body.appendChild(e); return e; };
  const hitEl = mk('arHit'), killEl = mk('arKill'), dirEl = mk('arDir', '<i></i>'), lowEl = mk('arLow');
  let hitT = 0, killT = 0, dirT = 0;
  function tick2(f, v, d) { try { if (L.initAudio) L.initAudio(); const A = L.audio, c = A && A.ctx; if (!c) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .6, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(A.sfx || A.master || c.destination); o.start(t); o.stop(t + d + .02); } catch (e) { /* kein Ton */ } }
  function dmgNum(e, dmg, kill) {
    const v = new T.Vector3(e.x, (e.y || 0) + 2.2, e.z).project(L.camera); if (v.z > 1) return;
    const el = document.createElement('div'); el.className = 'arDmg' + (kill ? ' k' : ''); el.textContent = kill ? '💀 ' + Math.round(dmg) : Math.round(dmg);
    el.style.left = ((v.x + 1) / 2 * innerWidth + (Math.random() - .5) * 30) + 'px'; el.style.top = ((1 - v.y) / 2 * innerHeight) + 'px'; document.body.appendChild(el);
    requestAnimationFrame(() => { el.style.transform = 'translateY(-50px)'; el.style.opacity = '0'; }); setTimeout(() => el.remove(), 900);
  }
  function hitFx(e, dmg, kill) { hitEl.classList.toggle('k', !!kill); hitEl.style.opacity = 1; hitT = kill ? .45 : .2; tick2(kill ? 1400 : 1900, kill ? .16 : .09, kill ? .18 : .06); if (dmg > 0) dmgNum(e, dmg, kill); if (kill) killFx(); }
  function killFx(name) { killEl.textContent = '💀 ELIMINIERT' + (name ? ': ' + name : ''); killEl.style.opacity = 1; killEl.style.transform = 'translate(-50%,-50%) scale(1.15)'; setTimeout(() => { killEl.style.transform = 'translate(-50%,-50%) scale(1)'; }, 120); killT = 1.4; tick2(900, .14, .3); }
  function hurtDir(src) {
    if (!src || !L.camera) return; const d = new T.Vector3(); L.camera.getWorldDirection(d); d.y = 0; if (d.lengthSq() < 1e-4) return; d.normalize();
    const rx = -d.z, rz = d.x, tx = src.x - P.x, tz = src.z - P.z; const ang = Math.atan2(tx * rx + tz * rz, tx * d.x + tz * d.z);
    dirEl.style.transform = 'rotate(' + ang + 'rad)'; dirEl.style.opacity = 1; dirT = .9;
  }
  function attacker() { if (L.lastPvpFrom != null && performance.now() - (L.lastPvpT || 0) < 600) return L.remotes.get(L.lastPvpFrom); let b = null, bd = 1e9; for (const m of BOTS) { if (m.dead) continue; const d = Math.hypot(m.x - P.x, m.z - P.z); if (d < bd) { bd = d; b = m; } } return b; }
  function fxTick(dt) {
    if (hitT > 0) { hitT -= dt; if (hitT <= 0) hitEl.style.opacity = 0; }
    if (killT > 0) { killT -= dt; if (killT <= 0) killEl.style.opacity = 0; }
    if (dirT > 0) { dirT -= dt; if (dirT <= 0) dirEl.style.opacity = 0; }
    lowEl.style.opacity = AR.on && P.hp < 45 ? String(Math.min(1, (45 - P.hp) / 35) * (.75 + Math.sin(performance.now() / 160) * .25)) : '0';
    const mine = AR.kills[myPid()] || 0; if (AR.on && !AR.bot && AR.lastK !== undefined && mine > AR.lastK) killFx(); AR.lastK = mine;
  }
  // ---------- Einhängen (nach dem Laden ganz außen) ----------
  function hookCore() {
    const oh = L.hurtPlayer;
    L.hurtPlayer = function (dmg, why) {
      if (!AR.on) return oh.apply(this, arguments);
      if (AR.prot > 0 || !(dmg > 0)) return;
      hurtDir(attacker());
      AR.shieldT = 0; if (AR.shield > 0) { const a = Math.min(AR.shield, dmg); AR.shield -= a; dmg -= a; if (AR.shield <= 0) { L.msg('💥 Dein Schild ist zerbrochen!', 1800); L.snd.hurt && L.snd.hurt(); } if (dmg <= 0) return; }
      if (AR.armor > 0) { const a = Math.min(AR.armor, dmg * .6); AR.armor -= a; dmg -= a; }
      if (P.hp - dmg <= 0) { arenaDeath(why); return; }
      P.hp -= dmg; P.hurtFlash = Math.min(1, (P.hurtFlash || 0) + dmg / 40); L.snd.hurt && L.snd.hurt();
    };
    // In der Arena gelten für alle die gleichen Werte (Skins nur als Aussehen, Kräfte kommen aus dem Shop)
    for (const k of ['heroDmgMul', 'heroSpeed', 'heroJump', 'heroSize', 'heroSwim']) { const o = L[k]; if (o) L[k] = function () { return AR.on ? 1 : o.apply(this, arguments); }; }
    for (const k of ['heroFly', 'heroNoFall', 'heroInvisX']) { const o = L[k]; if (o) L[k] = function () { return AR.on ? false : o.apply(this, arguments); }; }
    const os = L.suitOn; if (os) L.suitOn = function () { return AR.on ? false : os.apply(this, arguments); };
    const od = L.damageEnt;
    L.damageEnt = function (e, dmg, fx, fz, src) { const was = e && !e.dead, hp0 = e && e.hp; const r = od.apply(this, arguments); if (AR.on && src === P && was && (e.kind === 'remote' || e.arBot)) { const real = e.kind === 'remote' ? dmg : Math.max(0, (hp0 || 0) - Math.max(0, e.hp || 0)) || dmg; hitFx(e, real, !!e.dead); } return r; };
    const ou = L.updateEnv;
    L.updateEnv = function (dt, c, f, paused) { ou(dt, c, f, paused); if (!paused) tick(dt); };
    addEventListener('keydown', (e) => { if (AR.on && e.code === 'KeyB' && L.state === 'game') { if (shop.hidden) openShop(); else closeShop(); } });
  }
  function tick(dt) {
    fxTick(dt);
    if (L.state !== 'game' || !L.round) { if (AR.on) { egoOff(); AR.on = false; L.hsPeace = false; hud.hidden = board.hidden = true; } return; }
    if (AR.botWant && !AR.on && path.hidden && !L.uiBlock) { AR.botWant = false; openPath(); }
    if (isHost() && AR.want && !AR.on && !AR.bot) { if (AR.round !== L.round) { AR.round = L.round; AR.next = 6; } AR.next -= dt; if (AR.next <= 0) hostStart(); }
    if (AR.blackT > 0) { AR.blackT -= dt; if (AR.blackT <= 0) black.style.opacity = 0; }
    if (!AR.on) { hud.hidden = board.hidden = true; return; }
    L.sharkT = 30;
    AR.prot = Math.max(0, AR.prot - dt); AR.shieldCd = Math.max(0, AR.shieldCd - dt); AR.shieldT = (AR.shieldT || 0) + dt; if (save.arenaOwned.includes('a_schild') && !AR.bot && AR.shieldT > 6 && AR.shield < 260) AR.shield = Math.min(260, AR.shield + 10 * dt); P.spawnProt = Math.max(P.spawnProt || 0, 1.5);
    if (AR.bot) { botTick(dt); } else if (isHost()) { AR.t -= dt; AR.sendT = (AR.sendT || 0) - dt; if (AR.sendT <= 0) { AR.sendT = 2; send({ a: 'state', k: AR.kills, d: AR.deaths, t: AR.t }); } if (AR.t <= 0) { const top = Object.entries(AR.kills).sort((a, b) => b[1] - a[1])[0]; hostEnd(top ? +top[0] : myPid()); return; } }
    else AR.t = Math.max(0, AR.t - dt);
    // Grenze der Mini-Karte
    if (P.vehicle && L._leaveVehicle) L._leaveVehicle(true);
    const c = center(), r = MAPS[AR.map].r, dx = P.x - c.x, dz = P.z - c.z, d = Math.hypot(dx, dz); if (d > r - 1) { P.x = c.x + dx / d * (r - 1); P.z = c.z + dz / d * (r - 1); }
    // unendlich Munition
    for (const h of P.hot) if (h && L.ITEMS[h.type] && L.ITEMS[h.type].mag) h.mag = L.ITEMS[h.type].mag;
    AR.gT = (AR.gT || 0) + dt; if (AR.gT > 6) { AR.gT = 0; for (const h of P.hot) if (h && h.type === 'granate' && h.count < 3) h.count++; }
    if (AR.ring) AR.ring.material.opacity = .12 + Math.sin(performance.now() / 300) * .05;
    const mine = AR.kills[myPid()] || 0;
    hud.hidden = false; hud.textContent = `⚔️ ${MAPS[AR.map].n} · ${Math.floor(AR.t / 60)}:${String(Math.floor(AR.t % 60)).padStart(2, '0')} · ${mine} Kills · ❤ ${Math.ceil(P.hp)}${AR.armor > 0 ? ' · 🛡️ ' + Math.ceil(AR.armor) : ''}${AR.shield > 0 ? ' · 🔰 ' + Math.ceil(AR.shield) : shieldMax() ? ' · 🔰 kaputt' : ''}${AR.bot ? ' · 🤖 ' + botsLeft() + ' Gegner' : ''}`;
    if (AR.bot) { board.hidden = true; return; }
    board.hidden = false; board.innerHTML = '<b>🏆 Kills</b><br>' + pids().map((p) => ({ p, k: AR.kills[p] || 0 })).sort((a, b) => b.k - a.k).map((o) => `${nameOf(o.p)}: ${o.k} <small style="opacity:.6">(${AR.deaths[o.p] || 0} ☠)</small>`).join('<br>');
  }
})();
