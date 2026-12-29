/* =========================================================
   호작탄(虎鵲彈) : 까치와 호랑이 — 사계절 탄막 반사 슈팅
   게임 로직 · 입력 · HUD · 상태 전환 · Web Audio 연동
   ========================================================= */
(function () {
  'use strict';

  const Art = window.HojakArt;
  const Sound = window.HojakSound;
  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const TAU = Math.PI * 2;

  const STAGES = [
    { id: 'spring', chapter: '제1장', season: '봄', place: '매화 언덕', boss: '매화 도깨비', hp: 820,
      sub: '흩날리는 꽃잎 속, 연등 불꽃을 삼켜라' },
    { id: 'summer', chapter: '제2장', season: '여름', place: '청류 연못', boss: '청류 이무기', hp: 1080,
      sub: '물결과 번개를 가르며, 수구를 삼켜라' },
    { id: 'autumn', chapter: '제3장', season: '가을', place: '단풍 보름달', boss: '만월 구미호', hp: 1320,
      sub: '여우불을 삼키면 대폭발 반사!' },
    { id: 'winter', chapter: '제4장', season: '겨울', place: '설산 혹한', boss: '설산 대산신', alias: '빙룡', hp: 1680,
      sub: '고드름을 피하고, 마지막 혹한 폭풍을 정화하라' }
  ];

  const PAW_SVG = '<svg viewBox="0 0 32 32" aria-hidden="true">' +
    '<ellipse cx="16" cy="21.5" rx="8.4" ry="6.8" fill="#e9962e" stroke="#35210f" stroke-width="1.9"/>' +
    '<ellipse cx="6.2" cy="13.4" rx="3.2" ry="4.2" transform="rotate(-24 6.2 13.4)" fill="#e9962e" stroke="#35210f" stroke-width="1.6"/>' +
    '<ellipse cx="11.9" cy="7.4" rx="3.1" ry="4.4" fill="#e9962e" stroke="#35210f" stroke-width="1.6"/>' +
    '<ellipse cx="20.1" cy="7.4" rx="3.1" ry="4.4" fill="#e9962e" stroke="#35210f" stroke-width="1.6"/>' +
    '<ellipse cx="25.8" cy="13.4" rx="3.2" ry="4.2" transform="rotate(24 25.8 13.4)" fill="#e9962e" stroke="#35210f" stroke-width="1.6"/>' +
    '</svg>';

  /* ---------------- 전역 상태 ---------------- */
  let canvas, ctx;
  let W = 0, H = 0, S = 1, DPR = 1, IS_TOUCH = false, bossBaseY = 0;
  let arena = { minX: 0, maxX: 0, minY: 0, maxY: 0 };
  let app, redVigEl, goldFlashEl, btnEat, absorbPill, cutinHideT = 0, toastTimer = 0;

  const G = {
    state: 'title', paused: false,
    realTime: 0, time: 0, stage: 0, stageT: 0,
    bullets: [], pshots: [], feathers: [], parts: [], floaters: [], rings: [], hazards: [], ambient: [], titleAmbient: [],
    player: null, boss: null,
    magpie: { x: 0, y: 0, link: 0, shotT: 1 },
    stats: { score: 0, combo: 0, comboTimer: 0, maxCombo: 0, reflects: 0, absorbs: 0, ultUsed: 0, purified: 0, hitsTaken: 0, bossKills: 0 },
    ult: { left: 3, active: 0, elapsed: 0, fired: false, slow: 0 },
    hitstop: 0, shake: 0, flashRed: 0, flashGold: 0,
    cutinTimer: 0, bossdownTimer: 0, pendingVictory: false,
    keys: {}, drag: { active: false, id: null, x: 0, y: 0, offset: 0 }
  };

  /* ---------------- 유틸 ---------------- */
  function comboMult() { return 1 + Math.min(60, G.stats.combo) * 0.04; }
  function addCombo(n) {
    G.stats.combo += n;
    G.stats.comboTimer = 3.6;
    if (G.stats.combo > G.stats.maxCombo) G.stats.maxCombo = G.stats.combo;
  }
  function setState(s) {
    G.state = s;
    app.dataset.state = s;
    $('hud').setAttribute('aria-hidden', (s === 'title' || s === 'result') ? 'true' : 'false');
    $('touch-controls').setAttribute('aria-hidden', 'true');
  }
  function toast(msg, ms) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), ms || 1600);
  }
  function floatText(x, y, text, color, size) {
    G.floaters.push({ x, y, text: String(text), color: color || '#8a5a10', size: (size || 20) * Math.max(0.82, Math.min(1.15, S)), life: 0.95, max: 0.95, vy: -62 });
    if (G.floaters.length > 40) G.floaters.shift();
  }
  function spawnBurst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      if (G.parts.length > 640) G.parts.shift();
      const a = rand(0, TAU), sp = rand(0.3, 1) * speed;
      G.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(0.28, 0.58), max: 0.58, size: rand(2, 8) * S * 0.62, color, shape: 'spark', drag: 2.2 });
    }
  }
  function addRing(x, y, r, vr, life, color, width) {
    G.rings.push({ x, y, r, vr, life, max: life, color, width: width * S });
    if (G.rings.length > 26) G.rings.shift();
  }

  /* ---------------- 캔버스 크기 ---------------- */
  function resize() {
    W = window.innerWidth || document.documentElement.clientWidth || 390;
    H = window.innerHeight || document.documentElement.clientHeight || 844;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    IS_TOUCH = document.body.classList.contains('is-touch');
    S = clamp(Math.min(W, H) / 860, 0.78, 1.08);
    bossBaseY = H * (IS_TOUCH ? 0.265 : 0.24);
    arena = { minX: 24 * S, maxX: W - 24 * S, minY: H * 0.40, maxY: H - (IS_TOUCH ? 132 : 48 * S) };
    if (G.player) {
      G.player.x = clamp(G.player.x, arena.minX, arena.maxX);
      G.player.y = clamp(G.player.y, arena.minY, arena.maxY);
    }
    if (G.boss) {
      G.boss.baseY = bossBaseY;
      G.boss.sc = S * (W < 520 ? 0.84 : 1.0);
      G.boss.r = 62 * S;
    }
  }

  function titleLayout() {
    if (IS_TOUCH || W < 821) {
      return { cx: W * 0.5, cy: H * 0.50, R: Math.min(W * 0.40, H * 0.235) };
    }
    return { cx: W * 0.715, cy: H * 0.52, R: Math.min(H * 0.30, W * 0.235) };
  }

  /* ---------------- HUD ---------------- */
  const lastHud = {};
  function updatePaws() {
    const wrap = $('paws');
    const left = G.ult.left;
    if (!wrap) return;
    if (wrap.children.length !== 3) {
      wrap.innerHTML = '';
      for (let i = 0; i < 3; i++) { const sp = document.createElement('span'); sp.className = 'paw'; sp.innerHTML = PAW_SVG; wrap.appendChild(sp); }
    }
    for (let i = 0; i < 3; i++) wrap.children[i].classList.toggle('used', i >= left);
    const badge = $('ult-left-badge'); if (badge) badge.textContent = String(left);
    const btn = $('btn-ult-touch'); if (btn) btn.classList.toggle('dim', left <= 0);
    wrap.classList.toggle('breathing', left > 0);
  }
  function updateHearts() {
    const wrap = $('hearts'); if (!wrap) return;
    const hp = G.player ? G.player.hp : 0;
    if (wrap.children.length !== 5) {
      wrap.innerHTML = '';
      for (let i = 0; i < 5; i++) { const s = document.createElement('span'); s.className = 'heart'; s.textContent = '♥'; wrap.appendChild(s); }
    }
    for (let i = 0; i < 5; i++) wrap.children[i].classList.toggle('lost', i >= hp);
  }
  function updateHud() {
    if (!G.boss || !G.player) return;
    const st = STAGES[G.stage], b = G.boss, p = G.player, s = G.stats;
    if (lastHud.stage !== G.stage) {
      lastHud.stage = G.stage;
      $('hud-chapter').textContent = st.chapter;
      $('hud-season').textContent = st.season;
      $('hud-boss').textContent = st.boss;
      app.dataset.season = st.id;
      lastHud.bossHp = null;
    }
    if (lastHud.bossHp !== b.hp || lastHud.bossMax !== b.maxHp) {
      lastHud.bossHp = b.hp; lastHud.bossMax = b.maxHp;
      $('boss-hp-fill').style.width = (clamp(b.hp / b.maxHp, 0, 1) * 100).toFixed(1) + '%';
      $('boss-hp-text').textContent = Math.ceil(b.hp).toLocaleString('ko-KR') + ' / ' + b.maxHp.toLocaleString('ko-KR');
      const ph = (G.stage === 3) ? (b.phase === 2 ? '2페이즈 · 혹한 폭풍' : '1페이즈') : '보스';
      if (lastHud.phase !== ph) {
        lastHud.phase = ph;
        $('boss-phase').textContent = ph;
        $('boss-phase').classList.toggle('phase2', ph.indexOf('2페이즈') === 0);
      }
    }
    if (lastHud.score !== s.score) {
      lastHud.score = s.score;
      $('hud-score').textContent = s.score.toLocaleString('ko-KR');
    }
    if (lastHud.combo !== s.combo) {
      if (s.combo > (lastHud.combo || 0)) {
        const cs = $('combo-stat');
        cs.classList.remove('bump'); void cs.offsetWidth; cs.classList.add('bump');
      }
      lastHud.combo = s.combo;
      $('hud-combo').textContent = String(s.combo);
    }
    const mult = '×' + comboMult().toFixed(1);
    if (lastHud.mult !== mult) { lastHud.mult = mult; $('hud-mult').textContent = mult; }
    if (lastHud.absorb !== p.absorbCount) {
      lastHud.absorb = p.absorbCount;
      $('absorb-count').textContent = String(p.absorbCount);
      $('absorb-fill').style.width = Math.min(100, p.absorbCount / 12 * 100) + '%';
    }
    if (lastHud.ultLeft !== G.ult.left) { lastHud.ultLeft = G.ult.left; updatePaws(); }
  }
  function resetHudCache() { for (const k in lastHud) delete lastHud[k]; }

  /* ---------------- 게임 시작 / 스테이지 ---------------- */
  function newGameState() {
    G.stats = { score: 0, combo: 0, comboTimer: 0, maxCombo: 0, reflects: 0, absorbs: 0, ultUsed: 0, purified: 0, hitsTaken: 0, bossKills: 0 };
    G.ult = { left: 3, active: 0, elapsed: 0, fired: false, slow: 0 };
    G.player = { x: W / 2, y: arena.maxY - 26 * S, vx: 0, vy: 0, hp: 5, maxHp: 5, invuln: 0, absorbHeld: false, absorbCount: 0, absorbValue: 0, foxCount: 0, sq: 0, hitFlash: 0 };
    G.bullets = []; G.pshots = []; G.feathers = []; G.parts = []; G.floaters = []; G.rings = []; G.hazards = []; G.ambient = [];
    G.hitstop = 0; G.shake = 0; G.flashRed = 0; G.flashGold = 0;
    G.pendingVictory = false; G.bossdownTimer = 0; G.paused = false;
    G.keys = {}; G.drag.active = false; G.drag.id = null;
    G.time = 0; G.stageT = 0;
    G.magpie = { x: W / 2 + 54 * S, y: arena.maxY - 90 * S, link: 0, shotT: 1.0 };
    lastHud.stage = undefined; lastHud.bossHp = null; lastHud.combo = 0; lastHud.absorb = 0; lastHud.ultLeft = G.ult.left;
    resetHudCache();
  }

  function hideCutinDom() { clearTimeout(cutinHideT); const el = $('cutin'); if (el) el.classList.remove('show'); }

  function showCutin(i, mini) {
    const st = STAGES[i], el = $('cutin');
    el.classList.toggle('mini', !!mini);
    $('cutin-chapter').textContent = mini ? ('2페이즈 · ' + st.season) : (st.chapter + ' · ' + st.season + ' — ' + st.place);
    $('cutin-boss').textContent = mini ? '혹한 폭풍' : (st.boss + (st.alias ? ' · ' + st.alias : ''));
    $('cutin-sub').textContent = mini ? '설산 대산신이 마지막 힘을 쏟아낸다!' : st.sub;
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(cutinHideT);
    cutinHideT = setTimeout(() => el.classList.remove('show'), mini ? 1750 : 1980);
  }

  function makeBoss(i) {
    const st = STAGES[i];
    const sc = S * (W < 520 ? 0.84 : 1.0);
    return {
      x: W / 2, y: bossBaseY, baseY: bossBaseY, t: 0,
      hp: st.hp, maxHp: st.hp, phase: 1, mouth: 0.25, mouthTarget: 0.25, hitFlash: 0, defeated: false,
      sc, r: 62 * S, spiral: Math.random() * TAU, volley: 0, ring: 0,
      t1: 1.5, t2: 3.4, t3: 5.6, t4: 7.2
    };
  }

  function beginStage(i) {
    G.stage = i; G.stageT = 0; G.time = 0;
    const st = STAGES[i];
    app.dataset.season = st.id;
    // 계절을 넘어갈 때 혼불 1개 회복 (최대 5)
    if (i > 0 && G.player && G.player.hp < G.player.maxHp) G.player.hp += 1;
    G.bullets = []; G.hazards = []; G.pshots = []; G.feathers = []; G.parts = []; G.floaters = []; G.rings = [];
    G.boss = makeBoss(i);
    const p = G.player;
    p.x = W / 2; p.y = arena.maxY - 26 * S; p.invuln = 1.5;
    p.absorbCount = 0; p.absorbValue = 0; p.foxCount = 0; p.absorbHeld = false; p.hitFlash = 0; p.sq = 0;
    G.magpie.x = p.x + 54 * S; G.magpie.y = p.y - 68 * S; G.magpie.link = 0; G.magpie.shotT = 1.2;
    G.ambient = Art.makeAmbient(i, W, H);
    G.pendingVictory = false;
    G.ult.active = 0; G.ult.elapsed = 0; G.ult.slow = 0; G.ult.fired = false;
    G.hitstop = 0; G.shake = 0;
    lastHud.stage = undefined; lastHud.bossHp = null;
    updateHearts();
    showCutin(i, false);
    setState('cutin');
    G.cutinTimer = 2.05;
    updateHud();
  }

  function startRun() {
    Sound.init(); Sound.resume();
    hideCutinDom();
    $('result-screen').hidden = true;
    $('pause-modal').hidden = true;
    newGameState();
    updatePaws(); updateHearts();
    if (Sound.startChime) Sound.startChime();
    if (Sound.startBgm) Sound.startBgm();
    beginStage(0);
  }

  function showTitle() {
    hideCutinDom();
    G.state = 'title'; setState('title');
    G.paused = false;
    $('result-screen').hidden = true;
    $('pause-modal').hidden = true;
    G.bullets = []; G.parts = []; G.rings = []; G.floaters = []; G.pshots = []; G.hazards = []; G.feathers = [];
    G.player = null; G.boss = null; G.ult.active = 0;
    app.dataset.season = 'spring';
    if (Sound.stopBgm) Sound.stopBgm();
    const best = parseInt(localStorage.getItem('hojak_best_v1') || '0', 10) || 0;
    $('title-best').textContent = best.toLocaleString('ko-KR');
    G.titleAmbient = Art.makeAmbient(0, W, H);
  }

  /* ---------------- 입력 : 흡수 / 반사 / 궁극기 ---------------- */
  function setAbsorb(on) {
    if (G.state !== 'playing' || G.paused || !G.player) return;
    const p = G.player;
    if (on === p.absorbHeld) return;
    p.absorbHeld = on;
    if (btnEat) btnEat.classList.toggle('holding', !!on);
    if (absorbPill) absorbPill.classList.toggle('active', !!on);
    Sound.resume();
    if (!on) releaseReflect();
  }

  function makePshot(x, y, ang, dmg, r, kind, delay) {
    const sp = kind === 'foxboom' ? 540 : 900;
    return { x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, dmg, r, kind, life: 2.6, delay: delay || 0, trail: [], age: 0 };
  }

  function releaseReflect() {
    const p = G.player;
    if (!p) return;
    if (p.absorbCount <= 0) { Sound.emptyTap(); return; }
    const n = Math.min(p.absorbCount, 12);
    const mult = comboMult();
    const hasFox = p.foxCount > 0;
    const total = Math.round(p.absorbValue * mult * (hasFox ? 2.2 : 1));
    const mx = p.x, my = p.y - 28 * S;
    let each = total / n;
    if (hasFox) {
      const boomDmg = total * 0.42;
      G.pshots.push(makePshot(mx, my, -Math.PI / 2, boomDmg, 26 * S, 'foxboom', 0.5));
      each = (total - boomDmg) / n;
    }
    for (let i = 0; i < n; i++) {
      const spread = (i - (n - 1) / 2) * (hasFox ? 0.15 : 0.19);
      const ang = -Math.PI / 2 + spread;
      G.pshots.push(makePshot(mx, my, ang, each, (hasFox ? 10 : 8) * S, 'gold'));
    }
    G.stats.reflects++;
    addCombo(2);
    G.stats.score += Math.round(25 + n * 8);
    Sound.reflectSound(n); Sound.chirp();
    G.magpie.link = 1;
    G.shake = Math.max(G.shake, 5 + Math.min(7, n * 0.5));
    G.hitstop = Math.max(G.hitstop, 0.035);
    addRing(mx, my, 14 * S, 520 * S, 0.32, '#ffd35e', 6);
    addRing(mx, my, 8 * S, 300 * S, 0.42, '#7fe6da', 3.5);
    for (let i = 0; i < Math.min(26, 8 + n * 2); i++) {
      const a = -Math.PI / 2 + rand(-0.95, 0.95), sp = rand(180, 520) * S;
      if (G.parts.length > 640) G.parts.shift();
      G.parts.push({ x: mx, y: my, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(0.25, 0.55), max: 0.55, size: rand(2, 5) * S, color: i % 2 ? '#ffe38a' : '#8ff0e0', shape: 'spark', drag: 2.2 });
    }
    floatText(p.x, p.y - 66 * S, (hasFox ? '대폭발 반사!! ×' : '반사! ×') + n, hasFox ? '#d9482f' : '#a06a08', hasFox ? 26 : 20);
    p.absorbCount = 0; p.absorbValue = 0; p.foxCount = 0;
    p.sq = Math.min(1, p.sq + 0.5);
    if (absorbPill) absorbPill.classList.remove('active');
  }

  function triggerUlt() {
    if (G.state !== 'playing' || G.paused || !G.player || !G.boss) return;
    if (G.boss.defeated) return;
    if (G.ult.left <= 0) { Sound.emptyTap(); toast('천지 호령은 전체 3회뿐! 모두 사용했다'); return; }
    if (G.ult.active > 0) return;
    const p = G.player;
    G.ult.left--; G.stats.ultUsed++;
    G.ult.active = 1.85; G.ult.elapsed = 0; G.ult.fired = false; G.ult.slow = 0;
    G.hitstop = Math.max(G.hitstop, 0.26);
    G.shake = 22; G.flashGold = 0.92;
    p.invuln = Math.max(p.invuln, 2.6);
    p.absorbHeld = false; p.absorbCount = 0; p.absorbValue = 0; p.foxCount = 0;
    if (btnEat) btnEat.classList.remove('holding');
    if (absorbPill) absorbPill.classList.remove('active');
    Sound.ultRoar();
    updatePaws();
    updateHud();
  }

  function fireUltOrbs() {
    G.ult.fired = true;
    const p = G.player, b = G.boss;
    if (!p || !b) return;
    const n = G.bullets.length;
    const total = Math.round(180 + 8 * Math.min(n, 36) + 20 * G.stage);
    for (const bl of G.bullets) spawnBurst(bl.x, bl.y, bl.type === 'danger' ? '#ffb36a' : '#ffe38a', 2, 170 * S);
    G.bullets = []; G.hazards = [];
    const count = clamp(Math.min(n, 26), 1, 26);
    for (let i = 0; i < count; i++) {
      let sx = W / 2 + rand(-W * 0.36, W * 0.36), sy = rand(H * 0.10, H * 0.62);
      if (i === 0) { sx = p.x; sy = p.y - 30 * S; }
      G.pshots.push({ x: sx, y: sy, vx: (b.x - sx) * 2, vy: (b.y - sy) * 2, dmg: total / count, r: (i === 0 ? 20 : 12) * S, kind: 'ult', life: 2.6, delay: 0.02 + i * 0.03, trail: [], age: 0 });
    }
    G.ult.slow = 0.95;
    addRing(p.x, p.y - 20 * S, 20 * S, 1500 * S, 0.55, '#ffe38a', 14);
    addRing(p.x, p.y - 20 * S, 10 * S, 950 * S, 0.7, '#ffffff', 5);
    G.shake = Math.max(G.shake, 16);
    G.stats.purified += n;
    G.stats.score += n * 15;
    Sound.gong(196, 1.6, 0.26, 0);
  }

  /* ---------------- 플레이어 갱신 ---------------- */
  function updatePlayer(dt) {
    const p = G.player;
    if (p.invuln > 0) p.invuln -= dt;
    if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt * 4);
    const speed = 430 * S;
    let ax = 0, ay = 0;
    const k = G.keys;
    if (k.KeyA || k.ArrowLeft) ax -= 1;
    if (k.KeyD || k.ArrowRight) ax += 1;
    if (k.KeyW || k.ArrowUp) ay -= 1;
    if (k.KeyS || k.ArrowDown) ay += 1;
    if (ax || ay) {
      const l = Math.hypot(ax, ay);
      p.x += ax / l * speed * dt;
      p.y += ay / l * speed * dt;
    } else if (G.drag.active) {
      const tx = clamp(G.drag.x, arena.minX, arena.maxX);
      const ty = clamp(G.drag.y - G.drag.offset, arena.minY, arena.maxY);
      const f = Math.min(1, 16 * dt);
      p.x += (tx - p.x) * f;
      p.y += (ty - p.y) * f;
    }
    p.x = clamp(p.x, arena.minX, arena.maxX);
    p.y = clamp(p.y, arena.minY, arena.maxY);
    p.sq += (0 - p.sq) * Math.min(1, 8 * dt);

    if (p.absorbHeld) absorbBullets(dt);
    if (p.invuln <= 0 && G.ult.active <= 0) collidePlayer();
  }

  function absorbBullets(dt) {
    const p = G.player;
    const mx = p.x, my = p.y - 22 * S;
    const pullR = 150 * S;
    for (let i = G.bullets.length - 1; i >= 0; i--) {
      const b = G.bullets[i];
      if (b.type !== 'absorb') continue;
      const dx = mx - b.x, dy = my - b.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < pullR) {
        if (!b.pulled) {
          b.pulled = true;
          if (b.wave) { b.waveX = b.x; b.waveY = b.y; b.vx = 0; b.vy = 0; }
        }
        const str = (b.kind === 'foxfire' ? 2700 : 2000) * (1 - (d / pullR) * 0.45);
        if (b.wave) {
          b.waveX += dx / d * str * dt; b.waveY += dy / d * str * dt;
          b.x += (mx - b.x) * Math.min(1, 11 * dt);
          b.y += (my - b.y) * Math.min(1, 11 * dt);
        } else {
          b.vx += dx / d * str * dt; b.vy += dy / d * str * dt;
          const damp = Math.pow(0.04, dt);
          b.vx *= damp; b.vy *= damp;
          b.x += b.vx * dt; b.y += b.vy * dt;
        }
        if (Math.hypot(mx - b.x, my - b.y) < 30 * S) consumeBullet(i, b);
      }
    }
  }

  function consumeBullet(i, b) {
    const p = G.player, st = G.stats;
    G.bullets.splice(i, 1);
    p.absorbCount = Math.min(99, p.absorbCount + 1);
    p.absorbValue += b.value || 14;
    if (b.kind === 'foxfire') p.foxCount++;
    p.sq = Math.min(1, p.sq + 0.34);
    st.absorbs++;
    addCombo(1);
    st.score += Math.round(12 * comboMult());
    Sound.absorbNote(p.absorbCount);
    for (let k = 0; k < 5; k++) {
      if (G.parts.length > 640) G.parts.shift();
      G.parts.push({ x: b.x + rand(-8, 8), y: b.y + rand(-8, 8), vx: (p.x - b.x) * 3.2 + rand(-70, 70), vy: (p.y - 24 * S - b.y) * 3.2 + rand(-70, 70), life: rand(0.24, 0.4), max: 0.4, size: rand(2, 4.4) * S, color: k % 2 ? '#ffe9a0' : '#ffffff', shape: 'spark', drag: 2.6 });
    }
    if (b.kind === 'foxfire') floatText(p.x, p.y - 60 * S, '여우불 흡수! 대폭발 대기', '#4468d8', 17);
    if (st.absorbs === 1) toast(IS_TOUCH ? '흡수 성공! 버튼을 떼면 반사!' : '흡수 성공! Space를 떼면 반사!', 900);
  }

  function collidePlayer() {
    const p = G.player;
    const hitR = 15 * S;
    const px = p.x, py = p.y - 2 * S;
    for (let i = G.bullets.length - 1; i >= 0; i--) {
      const bl = G.bullets[i];
      const d = Math.hypot(bl.x - px, bl.y - py);
      if (d < bl.r * 0.72 + hitR) {
        G.bullets.splice(i, 1);
        spawnBurst(bl.x, bl.y, bl.type === 'danger' ? '#ff5a4a' : '#ffe08a', 8, 220 * S);
        damagePlayer();
        break;
      }
    }
  }

  function damagePlayer() {
    const p = G.player;
    if (!p || p.invuln > 0 || G.ult.active > 0 || G.state !== 'playing') return;
    p.hp = Math.max(0, p.hp - 1);
    p.invuln = 1.6; p.hitFlash = 1;
    G.stats.hitsTaken++;
    G.stats.combo = 0; G.stats.comboTimer = 0;
    p.absorbCount = 0; p.absorbValue = 0; p.foxCount = 0; p.absorbHeld = false;
    if (btnEat) btnEat.classList.remove('holding');
    if (absorbPill) absorbPill.classList.remove('active');
    G.shake = 16; G.hitstop = Math.max(G.hitstop, 0.07); G.flashRed = 1;
    if (redVigEl) redVigEl.classList.add('on');
    Sound.hitSound();
    floatText(p.x, p.y - 52 * S, '앗!', '#c2271f', 24);
    spawnBurst(p.x, p.y - 10 * S, '#ff6a5a', 16, 320 * S);
    updateHearts();
    if (p.hp <= 0) gameOver();
  }

  /* ---------------- 탄막 · 예고선 · 반사탄 ---------------- */
  function spawnBullet(o) {
    if (G.bullets.length > 420) return;
    G.bullets.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, r: 10 * S, type: 'absorb', kind: 'petal', value: 14, age: 0, life: 14, rot: Math.random() * TAU, spin: 0, homing: 0, turn: 0, maxSpeed: 0, pulled: false }, o));
  }
  function spawnDanger(x, y, ang, speed, r, kind) {
    if (G.bullets.length > 460) return;
    G.bullets.push({ x, y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, r: r || 10 * S, type: 'danger', kind: kind || 'thorn', value: 0, age: 0, life: 14, rot: Math.random() * TAU, spin: 0, homing: 0, pulled: false });
  }

  function updateBullets(dt) {
    const p = G.player;
    for (let i = G.bullets.length - 1; i >= 0; i--) {
      const bl = G.bullets[i];
      bl.age += dt; bl.life -= dt;
      if (bl.life <= 0) { G.bullets.splice(i, 1); continue; }
      if (bl.type === 'absorb' && !bl.pulled) {
        if (bl.homing > 0) {
          const dx = p.x - bl.x, dy = p.y - bl.y;
          const cur = Math.atan2(bl.vy, bl.vx);
          const want = Math.atan2(dy, dx);
          const diff = ((want - cur + Math.PI * 3) % TAU) - Math.PI;
          const turn = Math.min(Math.abs(diff), (bl.turn || 1) * dt) * Math.sign(diff);
          const sp = Math.min(bl.maxSpeed || 160 * S, Math.hypot(bl.vx, bl.vy) + 20 * S * dt);
          const na = cur + turn;
          bl.vx = Math.cos(na) * sp; bl.vy = Math.sin(na) * sp;
          bl.x += bl.vx * dt; bl.y += bl.vy * dt;
        } else if (bl.wave) {
          bl.x = bl.wave.x0 + Math.sin(bl.age * bl.wave.freq + bl.wave.phase) * bl.wave.amp;
          bl.y += bl.vy * dt;
        } else {
          bl.x += bl.vx * dt; bl.y += bl.vy * dt;
        }
      } else {
        bl.x += bl.vx * dt; bl.y += bl.vy * dt;
      }
      bl.rot += bl.spin * dt;
      if (bl.x < -70 || bl.x > W + 70 || bl.y < -90 || bl.y > H + 70 || bl.age > 17) G.bullets.splice(i, 1);
    }
  }

  function updateHazards(dt) {
    const p = G.player;
    for (let i = G.hazards.length - 1; i >= 0; i--) {
      const h = G.hazards[i];
      h.t += dt;
      if (h.kind === 'lightning') {
        if (h.t >= h.tele && h.t < h.tele + h.strike && !h.hit) {
          if (Math.abs(p.x - h.x) < h.w * 0.5 + 10 * S && p.invuln <= 0 && G.ult.active <= 0) { h.hit = true; damagePlayer(); }
        }
        if (h.t >= h.tele + h.strike + 0.2) G.hazards.splice(i, 1);
      } else if (h.kind === 'icicle') {
        if (h.t >= h.tele && !h.spawned) {
          h.spawned = true;
          spawnDanger(h.x, h.y, h.ang, 560 * S, 14 * S, 'icicle');
          if (Sound._ok && Sound._ok()) Sound._noise(Sound._now(), 0.22, 0.16, 2400, 1.2, 'bandpass', 800);
          G.shake = Math.max(G.shake, 4);
        }
        if (h.t >= h.tele + 0.24) G.hazards.splice(i, 1);
      }
    }
  }

  function updatePlayerShots(dt) {
    const boss = G.boss;
    if (!boss) return;
    for (let i = G.pshots.length - 1; i >= 0; i--) {
      const s = G.pshots[i];
      if (s.delay > 0) { s.delay -= dt; continue; }
      s.age += dt; s.life -= dt;
      const dx = boss.x - s.x, dy = boss.y - s.y;
      const d = Math.hypot(dx, dy) || 1;
      const sp = s.kind === 'foxboom' ? 640 * S : (s.kind === 'ult' ? 1300 * S : 1000 * S);
      const steer = s.kind === 'ult' ? 10 : 5.5;
      const k = Math.min(1, steer * dt);
      s.vx = s.vx * (1 - k) + (dx / d) * sp * k;
      s.vy = s.vy * (1 - k) + (dy / d) * sp * k;
      const v = Math.hypot(s.vx, s.vy) || 1;
      s.vx = s.vx / v * sp; s.vy = s.vy / v * sp;
      s.x += s.vx * dt; s.y += s.vy * dt;
      s.trail.push({ x: s.x, y: s.y });
      if (s.trail.length > 10) s.trail.shift();
      const hitR = Math.max(26 * S, boss.r * 0.9) + s.r;
      if (d < hitR) {
        if (!boss.defeated) hitBoss(s.dmg, s);
        burstPshot(s);
        if (G.pshots[i] === s) G.pshots.splice(i, 1);
        if (!G.boss || G.boss.defeated) break;
      } else if (s.life <= 0 || s.x < -80 || s.x > W + 80 || s.y < -120 || s.y > H + 80) {
        G.pshots.splice(i, 1);
      }
    }
  }

  function burstPshot(s) {
    const c = s.kind === 'foxboom' ? '#ff8a4a' : s.kind === 'ult' ? '#ffe38a' : '#ffd35e';
    spawnBurst(s.x, s.y, c, s.kind === 'foxboom' || s.kind === 'ult' ? 16 : 7, (s.kind === 'foxboom' || s.kind === 'ult' ? 380 : 240) * S);
  }

  function hitBoss(dmg, s) {
    const b = G.boss;
    if (!b || b.defeated) return;
    dmg = Math.max(1, Math.round(dmg));
    const before = b.hp;
    b.hp = Math.max(0, b.hp - dmg);
    const dealt = Math.round(before - b.hp);
    b.hitFlash = 1;
    G.stats.score += Math.round(dealt * 0.6);
    const big = s.kind === 'foxboom' || s.kind === 'ult';
    floatText(b.x + rand(-36, 36) * S, b.y - 16 * S + rand(-12, 16), String(dealt), s.kind === 'ult' ? '#c8421a' : (s.kind === 'foxboom' ? '#d9482f' : '#a06a08'), big ? 30 : 20);
    if (s.kind !== 'feather') Sound.hitTick();
    G.shake = Math.max(G.shake, big ? 10 : 2.6);
    for (let k = 0; k < (big ? 8 : 3); k++) {
      if (G.parts.length > 640) G.parts.shift();
      const a = rand(0, TAU), sp = rand(60, 280) * S;
      G.parts.push({ x: b.x + rand(-30, 30) * S, y: b.y + rand(-24, 24) * S, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(0.25, 0.5), max: 0.5, size: rand(2, 5) * S, color: k % 2 ? '#ffe38a' : '#ffb347', shape: 'spark', drag: 2 });
    }
    if (big) addRing(b.x, b.y, 20 * S, 700 * S, 0.5, s.kind === 'ult' ? '#ffd35e' : '#ff8a4a', 10);
    if (b.hp <= 0) { onBossDown(); updateHud(); return; }
    maybePhase2();
    updateHud();
  }

  function maybePhase2() {
    const b = G.boss;
    if (G.stage === 3 && b && !b.defeated && b.phase === 1 && b.hp > 0 && b.hp <= b.maxHp * 0.5) {
      b.phase = 2;
      Sound.phase2();
      G.shake = Math.max(G.shake, 14); G.flashGold = Math.max(G.flashGold, 0.5);
      showCutin(3, true);
      floatText(W / 2, b.y + 70 * S, '2페이즈 · 혹한 폭풍!', '#1e5d97', 28);
      addRing(b.x, b.y, 30 * S, 900 * S, 0.7, '#ff8a6a', 12);
      addRing(b.x, b.y, 20 * S, 600 * S, 0.9, '#bfe9ff', 8);
    }
  }

  function onBossDown() {
    const b = G.boss, st = STAGES[G.stage];
    if (!b || b.defeated) return;
    b.defeated = true; b.hp = 0; b.hitFlash = 0;
    const bonus = 1000 + G.stage * 500;
    G.stats.score += bonus; G.stats.bossKills++;
    G.pendingVictory = (G.stage === 3);
    for (const bl of G.bullets) spawnBurst(bl.x, bl.y, bl.type === 'danger' ? '#ff8a6a' : '#ffe08a', 2, 140 * S);
    G.bullets.length = 0; G.hazards.length = 0; G.pshots.length = 0; G.feathers.length = 0;
    G.bossdownTimer = 2.2;
    G.shake = 20; G.flashGold = 0.9;
    Sound.bossDown();
    bigBossExplosion(b.x, b.y, G.stage);
    floatText(W / 2, b.y + 64 * S, st.season + ' 정화! +' + bonus.toLocaleString('ko-KR'), '#a06a08', 30);
    setState('bossdown');
    updateHud();
  }

  function bigBossExplosion(x, y, si) {
    const cols = [['#ff8fb2', '#ffe38a', '#ffffff'], ['#6fe0ea', '#ffe38a', '#ffffff'], ['#ff9a4a', '#ffd35e', '#fff3c8'], ['#8fd3ff', '#ffffff', '#ffe38a']][si % 4];
    for (let i = 0; i < 90; i++) {
      if (G.parts.length > 660) G.parts.shift();
      const a = rand(0, TAU), sp = rand(80, 640) * S;
      G.parts.push({ x: x + rand(-30, 30) * S, y: y + rand(-30, 30) * S, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(0.45, 1.1), max: 1.1, size: rand(3, 9) * S, color: cols[i % 3], shape: 'spark', drag: 1.6 });
    }
    addRing(x, y, 20 * S, 900 * S, 0.7, cols[1], 18);
    addRing(x, y, 10 * S, 600 * S, 0.9, cols[2], 8);
    addRing(x, y, 6 * S, 380 * S, 1.1, cols[0], 4);
  }

  /* ---------------- 까치 & 견제 깃털탄 ---------------- */
  function updateMagpie(dt, idle) {
    const p = G.player, m = G.magpie;
    if (!p || !m) return;
    const tx = clamp(p.x + 54 * S, 26, W - 26);
    const ty = p.y - 64 * S + Math.sin(G.realTime * 3.2) * 6 * S;
    const k = Math.min(1, 7 * dt);
    m.x += (tx - m.x) * k; m.y += (ty - m.y) * k;
    if (m.link > 0) m.link = Math.max(0, m.link - dt * 2.1);
    if (idle) return;
    m.shotT -= dt;
    if (m.shotT <= 0 && G.boss && !G.boss.defeated && G.state === 'playing') {
      m.shotT = 0.95;
      const b = G.boss;
      const ang = Math.atan2(b.y - m.y, b.x - m.x);
      G.feathers.push({ x: m.x, y: m.y, vx: Math.cos(ang) * 660 * S, vy: Math.sin(ang) * 660 * S, dmg: 5 + G.stage * 1.6, life: 2.2, trail: [] });
    }
  }
  function updateFeathers(dt) {
    const b = G.boss;
    if (!b) return;
    for (let i = G.feathers.length - 1; i >= 0; i--) {
      const f = G.feathers[i];
      f.life -= dt;
      if (f.life <= 0) { G.feathers.splice(i, 1); continue; }
      const dx = b.x - f.x, dy = b.y - f.y, d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, 3.2 * dt);
      f.vx = f.vx * (1 - k) + (dx / d) * 660 * S * k;
      f.vy = f.vy * (1 - k) + (dy / d) * 660 * S * k;
      f.x += f.vx * dt; f.y += f.vy * dt;
      f.trail.push({ x: f.x, y: f.y }); if (f.trail.length > 6) f.trail.shift();
      if (d < Math.max(26 * S, b.r * 0.85)) {
        spawnBurst(f.x, f.y, '#bff4ee', 3, 120 * S);
        G.feathers.splice(i, 1);
        if (!b.defeated) {
          b.hp = Math.max(0, b.hp - Math.round(f.dmg));
          b.hitFlash = Math.max(b.hitFlash, 0.35); G.stats.score += 3;
          if (b.hp <= 0) { onBossDown(); updateHud(); break; }
          maybePhase2();
        }
      }
    }
  }

  /* ---------------- 보스 위치 · 공격 패턴 ---------------- */
  function updateBossPosition(dt) {
    const b = G.boss;
    if (!b) return;
    b.t += dt;
    b.x = W / 2 + Math.sin(b.t * 0.7 + 0.6) * Math.min(W * 0.11, 150);
    let ent = 1;
    if (G.state === 'cutin') ent = clamp(1 - G.cutinTimer / 2.05, 0, 1);
    ent = 1 - Math.pow(1 - ent, 3);
    b.y = b.baseY - (1 - ent) * 150 * S + Math.sin(b.t * 1.7) * 5 * S;
    b.mouth += (b.mouthTarget - b.mouth) * Math.min(1, dt * 5);
    b.mouthTarget = 0.25;
    if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt * 4.5);
  }

  function updateBossAttack(dt) {
    const b = G.boss, P = G.player;
    if (!b || b.defeated) return;
    if (G.stage === 0) {
      // ── 1장 봄 · 매화 도깨비 : 꽃잎 나선 + 연등 불꽃 링 + 가시 꽃
      b.t1 -= dt;
      if (b.t1 <= 0) {
        b.t1 = 0.54; b.spiral += 0.42; b.volley++;
        const cnt = 5;
        for (let i = 0; i < cnt; i++) {
          const a = b.spiral + i * TAU / cnt;
          spawnBullet({ x: b.x + Math.cos(a) * 20 * S, y: b.y + 12 * S + Math.sin(a) * 12 * S, vx: Math.cos(a) * 114 * S, vy: Math.sin(a) * 114 * S, kind: 'petal', value: 14, r: 10 * S, spin: 1.6 });
        }
        if (b.volley % 4 === 0) {
          const a = Math.atan2(P.y - b.y, P.x - b.x);
          for (let j = -1; j <= 1; j++) spawnDanger(b.x, b.y + 14 * S, a + j * 0.17, 218 * S, 10 * S, 'thorn');
        }
        b.mouthTarget = 0.85;
      }
      b.t2 -= dt;
      if (b.t2 <= 0) {
        b.t2 = 5.2;
        const base = Math.atan2(P.y - b.y, P.x - b.x);
        const n = 12;
        for (let i = 1; i < n; i++) {
          const a = base + (i - n / 2) * (TAU / n);
          spawnBullet({ x: b.x, y: b.y + 10 * S, vx: Math.cos(a) * 88 * S, vy: Math.sin(a) * 88 * S, kind: 'lantern', value: 18, r: 12 * S, spin: 1.2 });
        }
        b.mouthTarget = 1;
        if (Sound._ok && Sound._ok()) Sound.gong(392, 0.9, 0.08, 0);
      }
    } else if (G.stage === 1) {
      // ── 2장 여름 · 청류 이무기 : 물결 사인파 + 수구 + 번개 예고선
      b.t1 -= dt;
      if (b.t1 <= 0) {
        b.t1 = 0.66; b.volley++;
        const rows = 7;
        for (let i = 0; i < rows; i++) {
          const x0 = W * (0.10 + i * (0.80 / (rows - 1)));
          const isDanger = (b.volley % 2 === 0) && (i === ((b.volley * 2 + 1) % rows));
          if (isDanger) spawnDanger(x0, b.y + 18 * S, Math.PI / 2, 182 * S, 10 * S, 'bubble');
          else spawnBullet({ x: x0, y: b.y + 14 * S, vy: 152 * S, kind: 'bead', value: 12, r: 9 * S, wave: { x0, amp: 32 * S, freq: 2.2, phase: i * 0.85 + b.volley * 0.45 } });
        }
        b.mouthTarget = 0.85;
      }
      b.t2 -= dt;
      if (b.t2 <= 0) {
        b.t2 = 4.8;
        const base = Math.atan2(P.y - b.y, P.x - b.x);
        for (let i = 0; i < 2; i++) {
          const a = base + (i ? 0.3 : -0.3);
          spawnBullet({ x: b.x, y: b.y + 10 * S, vx: Math.cos(a) * 112 * S, vy: Math.sin(a) * 112 * S, kind: 'water', value: 32, r: 17 * S, homing: 1, turn: 0.55, maxSpeed: 150 * S, spin: 0.8 });
        }
        b.mouthTarget = 1;
      }
      b.t3 -= dt;
      if (b.t3 <= 0) {
        b.t3 = 5.8;
        const xs = [P.x, clamp(P.x - 122, 40, W - 40), clamp(P.x + 122, 40, W - 40)];
        xs.forEach((x, i) => G.hazards.push({ kind: 'lightning', x, w: 62 * S, tele: 1.05, strike: 0.3, t: -i * 0.15, hit: false }));
        if (Sound._ok && Sound._ok()) Sound._noise(Sound._now(), 0.55, 0.09, 480, 2, 'bandpass', 1800);
      }
    } else if (G.stage === 2) {
      // ── 3장 가을 · 만월 구미호 : 단풍 부채꼴 + 호밍 여우불 + 달빛 고리
      b.t1 -= dt;
      if (b.t1 <= 0) {
        b.t1 = 0.96; b.volley++;
        const aim = Math.atan2(P.y - b.y, P.x - b.x) + (b.volley % 2 ? 0.08 : -0.08);
        const n = 9, spread = 1.28;
        for (let i = 0; i < n; i++) {
          const a = aim - spread / 2 + spread * i / (n - 1);
          if (i === 0 || i === n - 1) spawnDanger(b.x, b.y + 10 * S, a, 208 * S, 10 * S, 'shard');
          else spawnBullet({ x: b.x, y: b.y + 10 * S, vx: Math.cos(a) * 134 * S, vy: Math.sin(a) * 134 * S, kind: 'maple', value: 14, r: 11 * S, spin: 1.8 });
        }
        b.mouthTarget = 0.85;
      }
      b.t2 -= dt;
      if (b.t2 <= 0) {
        b.t2 = 5.4;
        for (let i = 0; i < 3; i++) {
          const a = -Math.PI / 2 + (i - 1) * 0.5 + rand(-0.08, 0.08);
          spawnBullet({ x: b.x + (i - 1) * 34 * S, y: b.y + 18 * S, vx: Math.cos(a) * 96 * S, vy: Math.sin(a) * 96 * S, kind: 'foxfire', value: 44, r: 13 * S, homing: 1, turn: 1.15, maxSpeed: 168 * S, spin: 2 });
        }
        b.mouthTarget = 1;
        Sound.chirp();
      }
      b.t3 -= dt;
      if (b.t3 <= 0) {
        b.t3 = 7.2; b.ring++;
        const n = 20, off = b.ring * 0.31;
        for (let i = 0; i < n; i++) {
          const a = off + i * TAU / n;
          if (i % 4 === 3) spawnDanger(b.x, b.y + 8 * S, a, 152 * S, 10 * S, 'shard');
          else spawnBullet({ x: b.x, y: b.y + 8 * S, vx: Math.cos(a) * 106 * S, vy: Math.sin(a) * 106 * S, kind: 'maple', value: 14, r: 10 * S, spin: 1.5 });
        }
      }
    } else {
      // ── 4장 겨울 · 설산 대산신(빙룡) : 빙결 고리 + 고드름 직선 돌진 + 눈보라 나선 (+2페이즈 폭풍)
      const p2 = b.phase === 2;
      b.t1 -= dt;
      if (b.t1 <= 0) {
        b.t1 = p2 ? 1.5 : 2.1; b.ring++;
        const n = p2 ? 18 : 14, off = b.ring * 0.23;
        for (let i = 0; i < n; i++) {
          const a = off + i * TAU / n;
          spawnBullet({ x: b.x, y: b.y + 10 * S, vx: Math.cos(a) * 102 * S, vy: Math.sin(a) * 102 * S, kind: 'ice', value: 12, r: 10 * S, spin: 1 });
        }
        b.mouthTarget = 0.9;
      }
      b.t2 -= dt;
      if (b.t2 <= 0) {
        b.t2 = p2 ? 2.5 : 3.5;
        const base = Math.atan2(P.y - b.y, P.x - b.x);
        const angs = p2 ? [base - 0.27, base, base + 0.27] : [base - 0.16, base + 0.16];
        angs.forEach((a, i) => G.hazards.push({ kind: 'icicle', x: b.x, y: b.y + 12 * S, ang: a, tele: 0.95, t: -i * 0.08, spawned: false }));
        b.mouthTarget = 1;
      }
      b.t3 -= dt;
      if (b.t3 <= 0) {
        b.t3 = p2 ? 0.44 : 0.6; b.spiral += 0.36; b.volley++;
        const cnt = p2 ? 4 : 3;
        for (let i = 0; i < cnt; i++) {
          const a = b.spiral + i * TAU / cnt;
          spawnBullet({ x: b.x, y: b.y + 8 * S, vx: Math.cos(a) * 106 * S, vy: Math.sin(a) * 106 * S, kind: 'snow', value: 12, r: 9 * S, spin: 0.6 });
        }
        if (p2 && b.volley % 3 === 0) {
          for (let i = 0; i < 2; i++) spawnDanger(rand(54, W - 54), 60, Math.PI / 2 + rand(-0.25, 0.25), 238 * S, 10 * S, 'shard');
        }
        b.mouthTarget = 0.85;
      }
    }
  }

  /* ---------------- 파티클 · 링 · 플로터 갱신 ---------------- */
  function updateParts(dt) {
    for (let i = G.parts.length - 1; i >= 0; i--) {
      const pt = G.parts[i];
      pt.life -= dt;
      if (pt.life <= 0) { G.parts.splice(i, 1); continue; }
      pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      if (pt.drag) { const k = Math.pow(0.03, pt.drag * dt); pt.vx *= k; pt.vy *= k; }
    }
  }
  function updateRings(dt) {
    for (let i = G.rings.length - 1; i >= 0; i--) {
      const r = G.rings[i];
      r.life -= dt; r.r += r.vr * dt;
      if (r.life <= 0) G.rings.splice(i, 1);
    }
  }
  function updateFloaters(dt) {
    for (let i = G.floaters.length - 1; i >= 0; i--) {
      const f = G.floaters[i];
      f.life -= dt; f.y += f.vy * dt; f.vy *= Math.pow(0.2, dt);
      if (f.life <= 0) G.floaters.splice(i, 1);
    }
  }
  function updateCombo(dt) {
    const s = G.stats;
    if (s.combo > 0) {
      s.comboTimer -= dt;
      if (s.comboTimer <= 0) { s.combo = 0; s.comboTimer = 0; }
    }
  }

  /* ---------------- 메인 루프 ---------------- */
  let lastTs = 0;
  function loop(ts) {
    requestAnimationFrame(loop);
    if (!lastTs) lastTs = ts;
    let realDt = (ts - lastTs) / 1000;
    lastTs = ts;
    if (realDt > 0.05) realDt = 0.05;
    if (realDt < 0) realDt = 0;
    G.realTime += realDt;
    update(realDt);
    render(G.realTime);
  }

  function update(realDt) {
    // 화면 효과기 (항상)
    if (G.shake > 0) G.shake = Math.max(0, G.shake - realDt * 42);
    if (G.flashGold > 0) {
      G.flashGold = Math.max(0, G.flashGold - realDt * 2.4);
      goldFlashEl.style.opacity = (G.flashGold * 0.85).toFixed(3);
    } else if (goldFlashEl.style.opacity !== '0') goldFlashEl.style.opacity = '0';
    if (G.flashRed > 0) {
      G.flashRed = Math.max(0, G.flashRed - realDt * 2.6);
      if (G.flashRed <= 0.05 && redVigEl) redVigEl.classList.remove('on');
    }

    if (G.state === 'title') {
      if (!G.titleAmbient || G.titleAmbient.length === 0) G.titleAmbient = Art.makeAmbient(0, W, H);
      Art.stepAmbient(G.titleAmbient, 0, W, H, realDt, G.realTime);
      return;
    }
    if (G.state === 'result' || G.state === 'paused') return;
    if (G.paused) return;

    // 앰비언트 · 파티클 (힛스톱 중에도 천천히)
    if (G.state !== 'cutin') Art.stepAmbient(G.ambient, G.stage, W, H, realDt, G.realTime);
    updateParts(realDt);
    updateRings(realDt);
    updateFloaters(realDt);

    // 궁극기 실시간 타임라인
    if (G.ult.active > 0) {
      G.ult.elapsed += realDt;
      if (!G.ult.fired && G.ult.elapsed >= 0.26) fireUltOrbs();
      G.ult.slow = Math.max(0, G.ult.slow - realDt);
      if (G.ult.elapsed >= 1.85) { G.ult.active = 0; G.ult.elapsed = 0; }
    }

    if (G.state === 'cutin') {
      G.cutinTimer -= realDt;
      updateBossPosition(realDt);
      updateMagpie(realDt, true);
      if (G.cutinTimer <= 0) {
        setState('playing');
        Sound.cutin();
        if (G.stage === 0 && G.stats.absorbs === 0) toast(IS_TOUCH ? '흡수 버튼을 누르면 삼키고, 떼면 반사!' : 'Space를 누르면 흡수! 떼면 반사!', 1700);
      }
      return;
    }

    if (G.hitstop > 0) { G.hitstop -= realDt; return; }

    const ts = (G.ult.slow > 0) ? 0.34 : 1;
    const dt = realDt * ts;
    G.time += dt;
    if (Sound.bgmTick) Sound.bgmTick(realDt, G.stage);

    if (G.state === 'bossdown') {
      G.bossdownTimer -= realDt;
      updateBossPosition(realDt);
      if (G.bossdownTimer <= 0) {
        if (G.pendingVictory) { Sound.victory(); showResult(true); }
        else beginStage(G.stage + 1);
      }
      return;
    }

    // playing
    G.stageT += dt;
    updatePlayer(dt);
    updateBossPosition(dt);
    updateBossAttack(dt);
    updateBullets(dt);
    updateHazards(dt);
    updatePlayerShots(dt);
    updateFeathers(dt);
    updateMagpie(dt, false);
    updateCombo(dt);
    updateHud();
  }

  /* ---------------- 렌더 ---------------- */
  function render(rt) {
    ctx.save();
    if (G.state === 'title') {
      Art.drawTitleScene(ctx, W, H, rt, titleLayout());
      Art.drawAmbient(ctx, G.titleAmbient, 0, rt, 0);
      ctx.restore();
      return;
    }
    if (!G.player || !G.boss) { ctx.restore(); return; }

    // 화면 흔들림
    if (G.shake > 0.2) {
      ctx.translate((Math.random() * 2 - 1) * G.shake, (Math.random() * 2 - 1) * G.shake);
    }

    Art.drawBackground(ctx, W, H, G.stage, rt, IS_TOUCH);
    Art.drawAmbient(ctx, G.ambient, G.stage, rt, 0);

    const p = G.player, b = G.boss, m = G.magpie;

    // 흡수 소용돌이 (호랑이 뒤)
    if (p.absorbHeld && G.state === 'playing' && G.ult.active <= 0) {
      Art.drawVortex(ctx, p.x, p.y - 24 * S, S, rt, 150 * S, p.absorbCount, Math.min(1, 0.5 + p.absorbCount * 0.07));
    }

    // 위험 예고선
    for (const h of G.hazards) Art.drawHazard(ctx, h, rt, W, H);

    // 보스
    if (G.state !== 'result') {
      ctx.save();
      if (b.defeated) ctx.globalAlpha = clamp(G.bossdownTimer / 2.2, 0, 1);
      ctx.save(); ctx.globalAlpha *= 0.14; ctx.fillStyle = '#3a2314'; ctx.beginPath(); ctx.ellipse(b.x, b.y + 94 * S * 0.82, 88 * S, 16 * S, 0, 0, TAU); ctx.fill(); ctx.restore();
      Art.drawBoss(ctx, G.stage, b, rt);
      ctx.restore();
    }

    drawFeathers(ctx);
    drawPshots(ctx);
    for (const bl of G.bullets) Art.drawBullet(ctx, bl, rt);

    // 까치 + 호랑이
    const blink = p.invuln > 0 && Math.floor(rt * 18) % 2 === 0;
    ctx.save();
    if (blink) ctx.globalAlpha = 0.42;
    if (p.hitFlash > 0) { ctx.translate(rand(-2, 2), rand(-2, 2)); }
    Art.drawTiger(ctx, p.x, p.y, S * 1.0, { t: rt, sq: p.sq, absorbing: p.absorbHeld, eyeGlow: p.absorbHeld, mouthPulse: Math.min(1, p.absorbCount / 10), lookX: 0, lookY: -1.4 });
    ctx.restore();
    if (m) Art.drawMagpie(ctx, clamp(m.x, 26, W - 26), m.y, S * 0.72, rt, { link: m.link, flip: false, fast: m.link > 0.2, tilt: Math.sin(rt * 3) * 0.06 });

    // 흡수 개수 표시
    if (p.absorbCount > 0) {
      const yy = p.y - 86 * S;
      ctx.save();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '900 ' + (23 * S) + 'px "Noto Serif CJK KR", "Noto Serif KR", serif';
      ctx.lineJoin = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = '#2a1408';
      ctx.strokeText('×' + p.absorbCount, p.x, yy);
      const g = ctx.createLinearGradient(0, yy - 14 * S, 0, yy + 14 * S);
      g.addColorStop(0, '#fff7c8'); g.addColorStop(1, '#ffc63a');
      ctx.fillStyle = g; ctx.fillText('×' + p.absorbCount, p.x, yy);
      if (p.foxCount > 0) {
        ctx.font = '900 ' + (12.5 * S) + 'px "Noto Sans CJK KR", "Noto Sans KR", sans-serif';
        ctx.lineWidth = 5; ctx.strokeText('여우불 대폭발 대기!', p.x, yy - 23 * S);
        ctx.fillStyle = '#dbe7ff'; ctx.fillText('여우불 대폭발 대기!', p.x, yy - 23 * S);
      }
      ctx.restore();
    }

    drawRings(ctx);
    drawParts(ctx);
    drawFloaters(ctx);

    // 궁극기 컷인
    if (G.ult.active > 0) Art.drawUltCutin(ctx, W, H, G.ult.elapsed);
    ctx.restore();
  }

  function drawPshots(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const s of G.pshots) {
      if (s.delay > 0) continue;
      const trailCol = s.kind === 'ult' ? '255,222,120' : (s.kind === 'foxboom' ? '255,140,70' : '255,198,72');
      if (s.trail.length > 1) {
        ctx.strokeStyle = 'rgba(255,234,160,.42)'; ctx.lineWidth = s.r * 1.05; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(s.trail[0].x, s.trail[0].y);
        for (let i = 1; i < s.trail.length; i++) ctx.lineTo(s.trail[i].x, s.trail[i].y);
        ctx.lineTo(s.x, s.y); ctx.stroke();
      }
      for (let i = 0; i < s.trail.length; i++) {
        const tp = s.trail[i], a = (i + 1) / s.trail.length;
        ctx.fillStyle = 'rgba(' + trailCol + ',' + (0.62 * a) + ')';
        ctx.beginPath(); ctx.arc(tp.x, tp.y, s.r * 0.82 * a + 1.4, 0, TAU); ctx.fill();
      }
      const g = ctx.createRadialGradient(s.x, s.y, 1, s.x, s.y, s.r * 2.7);
      if (s.kind === 'foxboom') { g.addColorStop(0, '#fff2d0'); g.addColorStop(0.45, '#ff7a2e'); g.addColorStop(1, 'rgba(255,120,40,0)'); }
      else if (s.kind === 'ult') { g.addColorStop(0, '#fffbe0'); g.addColorStop(0.45, '#ffb62e'); g.addColorStop(1, 'rgba(255,190,60,0)'); }
      else { g.addColorStop(0, '#fffbe0'); g.addColorStop(0.45, '#ffc93c'); g.addColorStop(1, 'rgba(255,200,60,0)'); }
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 2.7, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fffdf0';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 0.72, 0, TAU); ctx.fill();
      if (s.kind === 'foxboom' || s.kind === 'ult') {
        ctx.strokeStyle = s.kind === 'ult' ? 'rgba(255,226,140,.9)' : 'rgba(255,150,90,.9)';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 1.2 + Math.sin(G.realTime * 24) * 2, 0, TAU); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawFeathers(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const f of G.feathers) {
      for (let i = 0; i < f.trail.length; i++) {
        const tp = f.trail[i], a = (i + 1) / f.trail.length;
        ctx.fillStyle = 'rgba(150,235,225,' + (0.4 * a) + ')';
        ctx.beginPath(); ctx.arc(tp.x, tp.y, 3 * S * a + 0.6, 0, TAU); ctx.fill();
      }
      const ang = Math.atan2(f.vy, f.vx);
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(ang);
      ctx.fillStyle = '#eafffb';
      ctx.beginPath(); ctx.moveTo(9 * S, 0); ctx.lineTo(-7 * S, -4.2 * S); ctx.lineTo(-3 * S, 0); ctx.lineTo(-7 * S, 4.2 * S); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawRings(ctx) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const r of G.rings) {
      const a = clamp(r.life / r.max, 0, 1);
      ctx.globalAlpha = a; ctx.strokeStyle = r.color; ctx.lineWidth = r.width * a + 1;
      ctx.beginPath(); ctx.arc(r.x, r.y, Math.max(1, r.r), 0, TAU); ctx.stroke();
    }
    ctx.restore();
  }

  function drawParts(ctx) {
    for (const pt of G.parts) {
      const a = clamp(pt.life / pt.max, 0, 1);
      ctx.save();
      if (pt.shape === 'spark') ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size * (0.4 + 0.6 * a), 0, TAU); ctx.fill();
      ctx.restore();
    }
  }

  function drawFloaters(ctx) {
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    for (const f of G.floaters) {
      const a = clamp(f.life / f.max, 0, 1);
      const sc = 1 + (1 - a) * 0.25;
      ctx.globalAlpha = Math.min(1, a * 1.6);
      ctx.font = '900 ' + Math.round(f.size * sc) + 'px "Noto Serif CJK KR", "Noto Serif KR", serif';
      ctx.lineWidth = Math.max(3, f.size * 0.24); ctx.strokeStyle = 'rgba(42,20,8,.92)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
    }
    ctx.restore();
  }

  /* ---------------- 결과 ---------------- */
  function showResult(victory) {
    G.state = 'result'; setState('result');
    const tel = $('toast'); if (tel) { tel.classList.remove('show'); clearTimeout(toastTimer); }
    const st = STAGES[G.stage];
    const prevBest = parseInt(localStorage.getItem('hojak_best_v1') || '0', 10) || 0;
    const isBest = G.stats.score > prevBest;
    if (isBest) { try { localStorage.setItem('hojak_best_v1', String(G.stats.score)); } catch (e) { /* noop */ } }
    const seal = $('result-seal');
    seal.textContent = victory ? '勝' : '敗';
    seal.classList.toggle('lose', !victory);
    $('result-kicker').textContent = victory ? '사계절 정화 완료' : '호랑이의 혼불이 꺼졌다';
    $('result-title').textContent = victory ? '천지가 다시 밝아졌다!' : '다시 일어서자, 호랑이여';
    $('result-sub').textContent = victory
      ? '봄·여름·가을·겨울 네 계절의 도깨비를 모두 물리쳤다. 까치가 날갯짓으로 축하한다!'
      : st.chapter + ' ' + st.season + ' — ' + st.boss + '에게 혼불을 빼앗겼지만, 다시 타오르면 된다.';
    $('res-season').textContent = st.chapter + ' · ' + st.season;
    $('res-score').textContent = G.stats.score.toLocaleString('ko-KR');
    $('res-combo').textContent = G.stats.maxCombo + ' 콤보';
    $('res-reflect').textContent = G.stats.reflects + '회';
    $('res-ult').textContent = G.ult.left + ' / 3';
    $('res-absorb').textContent = G.stats.absorbs + '개';
    $('new-best').hidden = !isBest;
    $('title-best').textContent = Math.max(prevBest, G.stats.score).toLocaleString('ko-KR');
    const card = $('result-card');
    card.style.animation = 'none'; void card.offsetWidth; card.style.animation = '';
    $('result-screen').hidden = false;
    hideCutinDom();
    if (Sound.stopBgm) Sound.stopBgm();
    updatePaws();
  }

  function gameOver() {
    if (G.state === 'result') return;
    G.ult.active = 0;
    Sound.gameOver();
    showResult(false);
  }

  /* ---------------- 일시정지 ---------------- */
  function togglePause(force) {
    if (!(G.state === 'playing' || G.state === 'cutin' || G.state === 'bossdown')) return;
    const next = (typeof force === 'boolean') ? force : !G.paused;
    if (next === G.paused) return;
    G.paused = next;
    $('pause-modal').hidden = !next;
    if (next) {
      G.keys = {};
      if (G.player) { G.player.absorbHeld = false; G.player.absorbCount = 0; G.player.absorbValue = 0; G.player.foxCount = 0; }
      if (btnEat) btnEat.classList.remove('holding');
      if (absorbPill) absorbPill.classList.remove('active');
      if (Sound.stopBgm) Sound.stopBgm();
    } else {
      lastTs = 0;
      Sound.resume();
      if (Sound.startBgm) Sound.startBgm();
    }
  }

  function toggleSound() {
    Sound.init(); Sound.resume();
    const m = Sound.toggle();
    try { localStorage.setItem('hojak_muted_v1', m ? '1' : '0'); } catch (e) { /* noop */ }
    updateSoundUI();
    if (!m) Sound.click();
  }
  function updateSoundUI() {
    const m = Sound.muted;
    ['btn-sound', 'btn-sound-title'].forEach((id) => {
      const el = $(id); if (!el) return;
      el.textContent = m ? '🔇' : '🔊';
      el.classList.toggle('muted', m);
      el.setAttribute('aria-label', m ? '소리 켜기' : '소리 끄기');
    });
  }

  /* ---------------- 이벤트 바인딩 ---------------- */
  function bindEvents() {
    // 키보드
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(code) >= 0) e.preventDefault();
      if (e.repeat) return;
      if (code === 'KeyM') { toggleSound(); return; }
      if (code === 'KeyP' || code === 'Escape') {
        if (G.state === 'playing' || G.state === 'cutin' || G.state === 'bossdown') togglePause();
        return;
      }
      if (G.state === 'title') {
        if (code === 'Enter' || code === 'NumpadEnter') { Sound.init(); Sound.resume(); Sound.click(); startRun(); }
        return;
      }
      if (G.state === 'result') {
        if (code === 'Enter' || code === 'NumpadEnter' || code === 'KeyR') { Sound.click(); startRun(); }
        return;
      }
      if (G.state !== 'playing' || G.paused) return;
      G.keys[code] = true;
      if (code === 'Space') setAbsorb(true);
      if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyE') triggerUlt();
    });
    window.addEventListener('keyup', (e) => {
      const code = e.code;
      delete G.keys[code];
      if (code === 'Space') setAbsorb(false);
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && G.state === 'playing' && !G.paused) togglePause(true);
    });

    // 캔버스 드래그 이동
    canvas.addEventListener('pointerdown', (e) => {
      if (G.state !== 'playing' && G.state !== 'bossdown') return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      G.drag.active = true; G.drag.id = e.pointerId;
      G.drag.offset = (e.pointerType === 'touch' || IS_TOUCH) ? 78 * S : 0;
      G.drag.x = e.clientX; G.drag.y = e.clientY;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
      e.preventDefault();
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!G.drag.active || e.pointerId !== G.drag.id) return;
      G.drag.x = e.clientX; G.drag.y = e.clientY;
    });
    const endDrag = (e) => { if (e.pointerId === G.drag.id) { G.drag.active = false; G.drag.id = null; } };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    // 모바일 흡수/반사 버튼
    if (btnEat) {
      btnEat.addEventListener('pointerdown', (e) => {
        e.preventDefault(); Sound.init(); Sound.resume();
        try { btnEat.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
        setAbsorb(true);
      });
      const up = () => setAbsorb(false);
      btnEat.addEventListener('pointerup', up);
      btnEat.addEventListener('pointercancel', up);
      btnEat.addEventListener('lostpointercapture', up);
    }
    const btnUltT = $('btn-ult-touch');
    if (btnUltT) btnUltT.addEventListener('click', (e) => { e.preventDefault(); Sound.init(); Sound.resume(); triggerUlt(); });

    // 버튼들
    const on = (id, fn) => { const el = $(id); if (el) el.addEventListener('click', fn); };
    on('btn-start', () => { Sound.init(); Sound.resume(); Sound.click(); startRun(); });
    on('btn-sound', toggleSound);
    on('btn-sound-title', toggleSound);
    on('btn-pause', () => { Sound.click(); togglePause(); });
    on('btn-resume', () => { Sound.click(); togglePause(false); });
    on('btn-restart', () => { Sound.click(); togglePause(false); startRun(); });
    on('btn-quit', () => { Sound.click(); togglePause(false); showTitle(); });
    on('btn-retry', () => { Sound.click(); startRun(); });
    on('btn-title', () => { Sound.click(); showTitle(); });

    window.addEventListener('resize', () => {
      resize();
      if (G.state === 'title') G.titleAmbient = Art.makeAmbient(0, W, H);
    });
    window.addEventListener('orientationchange', () => setTimeout(resize, 200));
  }

  /* ---------------- 디버그 · 검증 API ---------------- */
  function snapshot() {
    const b = G.boss, p = G.player, st = STAGES[G.stage];
    return {
      state: G.state, paused: G.paused, stage: G.stage, stageName: st ? st.chapter + ' ' + st.season : null,
      bossName: st ? st.boss : null, bossHp: b ? Math.round(b.hp) : null, bossMaxHp: b ? b.maxHp : null,
      bossPhase: b ? b.phase : null, bossDefeated: b ? b.defeated : null,
      bossPos: b ? { x: Math.round(b.x), y: Math.round(b.y) } : null,
      player: p ? { x: Math.round(p.x), y: Math.round(p.y), hp: p.hp, invuln: +p.invuln.toFixed(2), absorbHeld: p.absorbHeld, absorbCount: p.absorbCount, foxCount: p.foxCount } : null,
      bullets: G.bullets.length, absorbBullets: G.bullets.filter((x) => x.type === 'absorb').length, dangerBullets: G.bullets.filter((x) => x.type === 'danger').length,
      hazards: G.hazards.length, pshots: G.pshots.length, feathers: G.feathers.length,
      score: G.stats.score, combo: G.stats.combo, maxCombo: G.stats.maxCombo, reflects: G.stats.reflects, absorbs: G.stats.absorbs,
      hitsTaken: G.stats.hitsTaken, purified: G.stats.purified,
      ultLeft: G.ult.left, ultActive: G.ult.active > 0, ultElapsed: +G.ult.elapsed.toFixed(2), ultUsed: G.stats.ultUsed,
      cutinTimer: +G.cutinTimer.toFixed(2), hitstop: +G.hitstop.toFixed(3), bossdownTimer: +G.bossdownTimer.toFixed(2),
      sounds: { muted: Sound.muted, ctx: !!Sound.ctx, ctxState: Sound.ctx ? Sound.ctx.state : null },
      size: { W, H, S: +S.toFixed(2), touch: IS_TOUCH }, dpr: DPR,
      best: parseInt(localStorage.getItem('hojak_best_v1') || '0', 10) || 0,
      resultVisible: !$('result-screen').hidden, cutinShown: $('cutin').classList.contains('show'),
      pawsUsed: Array.prototype.map.call($('paws').children, (el) => el.classList.contains('used')),
      hud: { score: $('hud-score').textContent, combo: $('hud-combo').textContent, mult: $('hud-mult').textContent, absorb: $('absorb-count').textContent, bossHp: $('boss-hp-text').textContent, season: $('hud-season').textContent, chapter: $('hud-chapter').textContent, boss: $('hud-boss').textContent, hearts: $('hearts').textContent },
      result: { title: $('result-title').textContent, season: $('res-season').textContent, score: $('res-score').textContent, combo: $('res-combo').textContent, reflect: $('res-reflect').textContent, ult: $('res-ult').textContent, absorb: $('res-absorb').textContent, newBest: !$('new-best').hidden }
    };
  }

  function prepDebug() {
    if (G.state === 'title' || !G.player || G.state === 'result') {
      newGameState();
      $('result-screen').hidden = true;
      $('pause-modal').hidden = true;
      G.paused = false;
      updatePaws(); updateHearts();
    }
  }

  window.__HOJAK__ = {
    getState: snapshot,
    start() { startRun(); return snapshot(); },
    title() { showTitle(); return snapshot(); },
    gotoStage(i, opts) {
      opts = opts || {};
      prepDebug();
      if (opts.ult != null) G.ult.left = opts.ult;
      beginStage(i);
      if (opts.skipCutin) {
        G.cutinTimer = 0; hideCutinDom(); setState('playing');
      }
      updatePaws(); updateHearts(); updateHud();
      return snapshot();
    },
    setBossHp(v) { if (G.boss) { G.boss.hp = clamp(v, 1, G.boss.maxHp); maybePhase2(); updateHud(); } return snapshot(); },
    setPlayerHp(v) { if (G.player) { G.player.hp = clamp(v, 0, 5); updateHearts(); } return snapshot(); },
    setCombo(n) { G.stats.combo = Math.max(0, n | 0); G.stats.comboTimer = 3.6; G.stats.maxCombo = Math.max(G.stats.maxCombo, G.stats.combo); return snapshot(); },
    setUltLeft(n) { G.ult.left = clamp(n | 0, 0, 3); updatePaws(); return snapshot(); },
    pressAbsorb(on) { setAbsorb(!!on); return snapshot(); },
    ultimate() { triggerUlt(); return snapshot(); },
    forceVictory() { if (G.boss && !G.boss.defeated) { G.boss.hp = 1; hitBoss(99999, { kind: 'ult' }); } return snapshot(); },
    forceGameOver() { if (G.player) { G.player.invuln = 0; G.player.hp = 1; damagePlayer(); } return snapshot(); },
    spawnTestBullets(n, kind) {
      if (!G.player) return snapshot();
      const p = G.player; const cnt = n || 8;
      const by = Math.max(bossBaseY + 62 * S, H * 0.40);
      for (let i = 0; i < cnt; i++) {
        const spread = (i - (cnt - 1) / 2) * 44 * S;
        const bx = clamp(p.x + spread, 30, W - 30);
        spawnBullet({ x: bx, y: by, vx: (p.x - bx) * 0.28, vy: 160 * S, kind: kind || 'petal', value: 14, r: 10 * S });
      }
      return snapshot();
    },
    getBullets() {
      return G.bullets.map((b) => ({ x: Math.round(b.x), y: Math.round(b.y), vx: Math.round(b.vx), vy: Math.round(b.vy), r: b.r, type: b.type, kind: b.kind }));
    },
    getHazards() {
      return G.hazards.map((h) => ({ kind: h.kind, x: Math.round(h.x), w: h.w || 0, y: Math.round(h.y || 0), ang: h.ang || 0, t: h.t, tele: h.tele }));
    },
    skipIntro() { if (G.state === 'cutin') { G.cutinTimer = 0; hideCutinDom(); setState('playing'); } if (G.state === 'bossdown') G.bossdownTimer = 0.05; return snapshot(); },
    stats() { return JSON.parse(JSON.stringify(G.stats)); },
    _G: G
  };

  /* ---------------- 부팅 ---------------- */
  function boot() {
    canvas = $('game');
    ctx = canvas.getContext('2d');
    app = $('app');
    redVigEl = $('red-vignette');
    goldFlashEl = $('gold-flash');
    btnEat = $('btn-eat');
    absorbPill = $('absorb-pill');

    // 터치 기기 판별
    const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const wantsTouch = /[?&]touch=1/.test(location.search) || coarse || (('ontouchstart' in window) && navigator.maxTouchPoints > 0 && Math.min(window.innerWidth, window.innerHeight) < 600);
    if (wantsTouch) document.body.classList.add('is-touch');

    // 음소거 설정 복원
    let muted = false;
    try { muted = localStorage.getItem('hojak_muted_v1') === '1'; } catch (e) { /* noop */ }
    Sound.muted = muted;

    resize();
    bindEvents();
    updateSoundUI();
    G.ult.left = 3;
    updatePaws();
    showTitle();
    requestAnimationFrame(loop);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
