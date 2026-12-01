'use strict';
// 🙈 VERSTECKSPIEL für bis zu 4 Freunde: Einer sucht, alle anderen verstecken sich.
// Wer gefunden wird, sucht mit. Monster lassen euch in Ruhe, solange gespielt wird.
// Der Host rechnet alles (Zeit, Finden) und schickt den Stand an alle.
(function () {
  const L = window.L, $ = L.$, P = L.player;
  const HIDE_T = 45, SEEK_T = 300, FIND_R = 1.9;
  const HS = L.HS = { want: false, on: false, phase: 'idle', seekers: [], found: [], t: 0, round: null, next: 0, lastSent: 0, fx: 0, fz: 0, heartT: 0, sought: [] };
  const net = () => L.net || { role: 'solo', pid: 0 };
  const isHost = () => net().role === 'host';
  const isClient = () => net().role === 'client';
  const myPid = () => net().pid || 0;
  const pids = () => [myPid(), ...L.remotes.keys()].filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => a - b);
  const nameOf = (pid) => (pid === myPid() ? 'Du' : L.remotes.get(pid) ? L.remotes.get(pid).name : 'Spieler ' + (pid + 1));
  const posOf = (pid) => { if (pid === myPid()) return P.alive && !P.gone ? { x: P.x, z: P.z } : null; const r = L.remotes.get(pid); return r && r.inRound && !r.gone ? { x: r.x, z: r.z } : null; };
  const amSeeker = () => HS.on && HS.seekers.includes(myPid());
  const hiders = () => pids().filter((p) => !HS.seekers.includes(p) && posOf(p));
  const fmt = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

  // ---------- Oberfläche ----------
  const css = document.createElement('style');
  css.textContent = `#hsBlind{position:fixed;inset:0;z-index:40;background:#000;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font:700 clamp(22px,5vw,46px) Oswald,sans-serif;text-align:center;pointer-events:none;padding:16px}
#hsBlind small{font-size:.45em;opacity:.75;font-weight:400;margin-top:10px}
#hsHud{position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:30;background:rgba(0,0,0,.6);color:#fff;font:600 17px Oswald,sans-serif;padding:5px 14px;border-radius:10px;pointer-events:none;white-space:nowrap;max-width:94vw;overflow:hidden;text-overflow:ellipsis}
#hsVig{position:fixed;inset:0;z-index:29;pointer-events:none;box-shadow:inset 0 0 0 0 rgba(200,0,0,0);transition:box-shadow .15s}
@media (max-width:600px){#hsHud{top:auto;bottom:178px;font-size:14px}}`;
  document.head.appendChild(css);
  const blind = document.createElement('div'); blind.id = 'hsBlind'; blind.hidden = true; document.body.appendChild(blind);
  const hud = document.createElement('div'); hud.id = 'hsHud'; hud.hidden = true; document.body.appendChild(hud);
  const vig = document.createElement('div'); vig.id = 'hsVig'; document.body.appendChild(vig);

  // Lobby-Schalter (nur der Host entscheidet)
  const tg = $('hsToggle');
  function renderToggle() {
    if (!tg) return;
    const host = isHost(), solo = !L.net || L.net.role === 'solo';
    tg.textContent = '🙈 Versteckspiel: ' + (HS.want ? 'AN' : 'AUS');
    tg.classList.toggle('primary', HS.want);
    tg.disabled = !(host || solo);
    const info = $('hsInfo');
    if (info) info.textContent = HS.want ? 'Einer sucht, alle anderen verstecken sich (45 s Zeit). Wer gefunden wird, sucht mit. Monster lassen euch in Ruhe. Erstelle einen Raum, lade bis zu 3 Freunde ein und starte die Runde.' : (isClient() ? 'Der Host kann das Versteckspiel einschalten.' : '');
  }
  if (tg) tg.onclick = () => { HS.want = !HS.want; renderToggle(); };
  const btn = $('btnHs');
  if (btn) btn.onclick = () => { HS.want = true; $('btnMp').click(); renderToggle(); L.msg('🙈 Versteckspiel: Erstelle einen Raum und gib den Code bis zu 3 Freunden.', 6000); };
  const oldRender = L.mp.renderLobby;
  L.mp.renderLobby = function () { oldRender(); renderToggle(); };
  renderToggle();

  // Karte & Namensschilder: Sucher sehen Versteckte nicht
  L.hsHide = (r) => amSeeker() && r && !HS.seekers.includes(r.pid);

  // ---------- Ablauf ----------
  function apply(m) {
    const wasOn = HS.on, wasSeeker = amSeeker();
    HS.on = m.phase === 'hide' || m.phase === 'seek';
    HS.phase = m.phase; HS.t = m.t; HS.seekers = m.seekers || []; HS.found = m.found || [];
    L.hsPeace = HS.on;
    if (!wasSeeker && amSeeker() && wasOn && HS.phase === 'seek') { L.banner('😱 GEFUNDEN!', 'Jetzt suchst du mit. Finde die anderen!'); if (L.snd.heart) L.snd.heart(0.8); }
  }
  function begin(m) {
    apply(m);
    // alle treffen sich beim Host
    const a = Math.random() * 6.28;
    if (!P.vehicle) { P.x = m.cx + Math.sin(a) * 3; P.z = m.cz + Math.cos(a) * 3; P.vx = P.vz = 0; }
    HS.fx = P.x; HS.fz = P.z;
    if (amSeeker()) L.banner('🔎 DU SUCHST!', 'Augen zu und bis ' + HIDE_T + ' zählen … dann finde alle!');
    else L.banner('🙈 VERSTECK DICH!', nameOf(m.seekers[0]) + ' sucht. Du hast ' + HIDE_T + ' Sekunden. Häuser, Büsche, hinter Autos – leise sein!');
  }
  function finish(m) {
    HS.on = false; L.hsPeace = false; HS.phase = 'idle'; blind.hidden = true; hud.hidden = true; vig.style.boxShadow = '';
    const left = (m.left || []).map(nameOf);
    if (m.win === 'seek') L.banner('🔎 ALLE GEFUNDEN!', 'Die Sucher gewinnen in ' + fmt(m.time || 0) + '.' + (isHost() && HS.want ? ' Neue Runde in 15 s …' : ''));
    else L.banner('🙈 DIE VERSTECKTEN GEWINNEN!', 'Nicht gefunden: ' + (left.join(', ') || '–') + '.' + (isHost() && HS.want ? ' Neue Runde in 15 s …' : ''));
  }
  L.hsMsg = function (m) {
    if (isHost()) return;
    if (m.a === 'start') begin(m);
    else if (m.a === 'state') apply(m);
    else if (m.a === 'end') finish(m);
  };
  function send(o) { if (L.mp && L.mp.send) L.mp.send(Object.assign({ t: 'hs' }, o)); }
  function state() { return { phase: HS.phase, t: Math.round(HS.t * 10) / 10, seekers: HS.seekers.slice(), found: HS.found.slice() }; }
  function hostStart() {
    const all = pids().filter((p) => posOf(p));
    if (all.length < 2) { L.msg('🙈 Fürs Versteckspiel brauchst du mindestens einen Freund in der Runde.', 5000); HS.next = 20; return; }
    let pool = all.filter((p) => !HS.sought.includes(p)); if (!pool.length) { HS.sought = []; pool = all; }
    const seeker = pool[Math.floor(Math.random() * pool.length)]; HS.sought.push(seeker);
    const m = { a: 'start', phase: 'hide', t: HIDE_T, seekers: [seeker], found: [], cx: Math.round(P.x * 10) / 10, cz: Math.round(P.z * 10) / 10 };
    begin(m); send(m); HS.lastSent = 0;
  }
  function hostEnd(win) {
    const m = { a: 'end', win, left: hiders(), time: SEEK_T - HS.t };
    send(m); finish(m); HS.next = 15;
  }

  L.updateHideSeek = function (dt) {
    if (L.state !== 'game' || !L.round) { if (HS.on) { HS.on = false; L.hsPeace = false; blind.hidden = true; hud.hidden = true; } return; }
    // Host: Runde automatisch starten / wiederholen
    if (isHost() && HS.want && !HS.on) {
      if (HS.round !== L.round) { HS.round = L.round; HS.next = 7; HS.sought = []; }
      HS.next -= dt; if (HS.next <= 0) hostStart();
    }
    if (!HS.on) { blind.hidden = true; hud.hidden = true; return; }
    HS.t = Math.max(0, HS.t - dt);
    P.spawnProt = Math.max(P.spawnProt || 0, 1.5); // Monster ignorieren dich
    const me = amSeeker();
    if (HS.phase === 'hide') {
      if (me) { if (!P.vehicle) { P.x = HS.fx; P.z = HS.fz; P.vx = P.vz = 0; } blind.hidden = false; blind.innerHTML = '🙈 AUGEN ZU!<br>' + Math.ceil(HS.t) + '<small>Die anderen verstecken sich …</small>'; }
      else blind.hidden = true;
      hud.hidden = false; hud.textContent = me ? '🔎 Gleich suchst du …' : '🙈 Versteck dich! ' + Math.ceil(HS.t) + ' s';
    } else {
      blind.hidden = true;
      const h = hiders().length;
      hud.hidden = false;
      hud.textContent = me ? `🔎 Suchen · noch ${h} versteckt · ${fmt(HS.t)}` : `🙈 Bleib versteckt · ${fmt(HS.t)} · Sucher: ${HS.seekers.map(nameOf).join(', ')}`;
      // Herzklopfen + roter Rand, wenn ein Sucher nah ist
      if (!me) {
        let d = 1e9; for (const s of HS.seekers) { const p = posOf(s); if (p) d = Math.min(d, Math.hypot(p.x - P.x, p.z - P.z)); }
        const k = d < 16 ? 1 - d / 16 : 0;
        vig.style.boxShadow = k > 0 ? `inset 0 0 ${60 + k * 120}px ${k * 40}px rgba(190,0,0,${0.25 + k * 0.5})` : '';
        HS.heartT -= dt; if (k > 0 && HS.heartT <= 0 && L.snd.heart) { L.snd.heart(0.2 + k * 0.6); HS.heartT = 1.1 - k * 0.75; }
      } else vig.style.boxShadow = '';
    }
    if (!isHost()) return;
    // Host: Phasen, Finden, Ende
    if (HS.phase === 'hide' && HS.t <= 0) { HS.phase = 'seek'; HS.t = SEEK_T; send(Object.assign({ a: 'state' }, state())); if (amSeeker()) L.banner('🔎 LOS!', 'Finde alle! Lauf einfach in sie hinein.'); else L.msg('🔎 ' + HS.seekers.map(nameOf).join(', ') + ' sucht jetzt!', 4000); }
    else if (HS.phase === 'seek') {
      for (const s of HS.seekers.slice()) {
        const sp = posOf(s); if (!sp) continue;
        for (const h of hiders()) {
          const hp = posOf(h); if (!hp || Math.hypot(sp.x - hp.x, sp.z - hp.z) > FIND_R) continue;
          if (L.worldOf && L.worldOf(sp.x, sp.z) !== L.worldOf(hp.x, hp.z)) continue;
          HS.seekers.push(h); HS.found.push(h);
          L.msg('👀 ' + (s === myPid() ? 'Du hast ' : nameOf(s) + ' hat ') + (h === myPid() ? 'dich' : nameOf(h)) + ' gefunden!', 4000);
          L.mp.send({ t: 'msg', text: '👀 ' + (s === myPid() ? 'Der Host' : nameOf(s)) + ' hat ' + (h === myPid() ? 'den Host' : nameOf(h)) + ' gefunden!' });
          send(Object.assign({ a: 'state' }, state()));
          if (h === myPid()) L.banner('😱 GEFUNDEN!', 'Jetzt suchst du mit. Finde die anderen!');
        }
      }
      if (!hiders().length) hostEnd('seek');
      else if (HS.t <= 0) hostEnd('hide');
    }
    HS.lastSent -= dt; if (HS.on && HS.lastSent <= 0) { HS.lastSent = 1; send(Object.assign({ a: 'state' }, state())); }
  };
})();
