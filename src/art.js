/* =========================================================
   호작탄 — 민화풍 캔버스 아트 (배경 · 호랑이 · 까치 · 사계절 보스 · 탄막)
   모든 그래픽은 절차적 Canvas 2D 드로잉 (외부 이미지 0)
   ========================================================= */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const INK = '#3a2314';
  const INK_D = '#2a180c';

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (a, b) => a + Math.random() * (b - a);

  function hexA(hex, a) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }
  function ell(ctx, x, y, rx, ry, rot) {
    ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot || 0, 0, TAU);
  }
  function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, Math.max(0.01, r), 0, TAU); }

  /* ---------------- 한지 질감 ---------------- */
  let _hanjiCanvas = null;
  function hanjiCanvas() {
    if (_hanjiCanvas) return _hanjiCanvas;
    const c = document.createElement('canvas'); c.width = c.height = 200;
    const g = c.getContext('2d');
    for (let i = 0; i < 90; i++) {
      const x = Math.random() * 200, y = Math.random() * 200, l = 6 + Math.random() * 30, a = Math.random() * Math.PI;
      g.strokeStyle = 'rgba(146,110,64,' + (0.05 + Math.random() * 0.06) + ')';
      g.lineWidth = 0.7 + Math.random() * 0.9;
      g.beginPath(); g.moveTo(x, y);
      g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + rnd(-5, 5), y + Math.sin(a) * l * 0.5 + rnd(-5, 5), x + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    }
    for (let i = 0; i < 240; i++) {
      g.fillStyle = 'rgba(120,88,46,' + (0.04 + Math.random() * 0.05) + ')';
      g.fillRect(Math.random() * 200, Math.random() * 200, 1.5, 1.5);
    }
    _hanjiCanvas = c; return c;
  }
  function hanjiOverlay(ctx, W, H, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha == null ? 0.55 : alpha;
    ctx.fillStyle = ctx.createPattern(hanjiCanvas(), 'repeat');
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  /* ---------------- 계절 팔레트 ---------------- */
  const BG = [
    { sky: ['#fff8ef', '#ffe6e6', '#f9cad7'], far: '#f4c6d5', near: '#e99dba', line: '#c87096', sun: '#ffd9a2', sunGlow: 'rgba(255,205,150,.55)', ground: '#e4a9c1', ground2: '#f3c7d8', deco: '#c15f86' },
    { sky: ['#f0fbfb', '#d3f0f4', '#a8e0e9'], far: '#9dd8dc', near: '#63b9c4', line: '#2f8c99', sun: '#fff5cb', sunGlow: 'rgba(255,246,205,.55)', ground: '#63bcc4', ground2: '#a7e4e6', deco: '#2f8c99' },
    { sky: ['#fff2dc', '#ffdcb6', '#f4b58b'], far: '#eda679', near: '#cb6e49', line: '#8f3f26', sun: '#fff3c8', sunGlow: 'rgba(255,224,160,.55)', ground: '#c8744e', ground2: '#e8ac7c', deco: '#8f3f26' },
    { sky: ['#f4faff', '#dfeefb', '#bedaf2'], far: '#c8dff1', near: '#96bede', line: '#5e8fb9', sun: '#fff9e4', sunGlow: 'rgba(255,246,222,.6)', ground: '#e9f3fb', ground2: '#ffffff', deco: '#5e8fb9' }
  ];

  function smoothHill(ctx, W, H, baseY, amp, color, phase, alpha, fillTo) {
    ctx.save(); ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(-30, fillTo || H + 20);
    let px = -30, py = baseY + Math.sin(phase) * amp;
    ctx.lineTo(px, py);
    const steps = 9;
    for (let i = 1; i <= steps; i++) {
      const x = -30 + (W + 60) * i / steps;
      const y = baseY + Math.sin(i * 0.82 + phase) * amp + Math.sin(i * 2.05 + phase * 1.7) * amp * 0.35;
      const mx = (px + x) / 2, my = (py + y) / 2;
      ctx.quadraticCurveTo(px, py, mx, my);
      px = x; py = y;
    }
    ctx.lineTo(px, py); ctx.lineTo(W + 30, fillTo || H + 20); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function blossom(ctx, x, y, r, rot, col, core) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
    ctx.fillStyle = col || '#ff9fbd';
    for (let i = 0; i < 5; i++) {
      ctx.save(); ctx.rotate(i * TAU / 5);
      ell(ctx, 0, -r * 0.62, r * 0.48, r * 0.62); ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = core || '#ffd35e'; circle(ctx, 0, 0, r * 0.3); ctx.fill();
    ctx.restore();
  }

  function plumBranch(ctx, x, y, s, rot, alpha) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s, s); ctx.globalAlpha *= alpha == null ? 1 : alpha;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#5b3524'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(90, 20, 170, 84); ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(66, 30); ctx.quadraticCurveTo(96, -8, 140, -22); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(112, 52); ctx.quadraticCurveTo(150, 60, 188, 44); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(40, 14); ctx.quadraticCurveTo(36, -30, 62, -52); ctx.stroke();
    ctx.strokeStyle = '#7a4a32'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(8, 2); ctx.quadraticCurveTo(88, 20, 164, 80); ctx.stroke();
    blossom(ctx, 62, -54, 12, 0.3, '#ff9fbd');
    blossom(ctx, 142, -26, 13, 1.1, '#ff8fb2');
    blossom(ctx, 192, 42, 11, 0.6, '#ffb3c9');
    blossom(ctx, 108, 38, 9, 0.2, '#ffd1de');
    blossom(ctx, 32, 24, 10, 0.9, '#ff8fb2');
    blossom(ctx, 166, 92, 9, 0.4, '#ffb3c9');
    ctx.restore();
  }

  function mapleBranch(ctx, x, y, s, rot, alpha) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s, s); ctx.globalAlpha *= alpha == null ? 1 : alpha;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#5e2f1f'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(70, 6, 150, 70); ctx.stroke();
    ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(52, 12); ctx.quadraticCurveTo(84, -22, 126, -32); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(96, 38); ctx.quadraticCurveTo(130, 30, 164, 8); ctx.stroke();
    const leaves = [[64, -30, 0.4, '#e8552a'], [128, -34, 1.2, '#f08a2f'], [164, 6, 0.2, '#d9482f'], [150, 76, 0.8, '#e66a22'], [104, 48, 1.6, '#f2a03a'], [34, 4, 0.9, '#d9482f'], [186, 58, 1.4, '#f08a2f']];
    for (const [lx, ly, lr, lc] of leaves) mapleLeaf(ctx, lx, ly, 15, lr, lc);
    ctx.restore();
  }

  function mapleLeaf(ctx, x, y, r, rot, col) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
    ctx.fillStyle = col || '#e8552a';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const rr = i % 2 === 0 ? r : r * 0.46;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(90,35,15,.5)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0, r * 0.3); ctx.lineTo(0, r * 1.15); ctx.stroke();
    ctx.restore();
  }

  function pineBranch(ctx, x, y, s, rot, alpha) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s, s); ctx.globalAlpha *= alpha == null ? 1 : alpha;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#4a3626'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(70, 14, 150, 62); ctx.stroke();
    ctx.fillStyle = '#2f6f62';
    const tufts = [[46, 2], [92, 28], [140, 54], [70, 40], [120, 16]];
    for (const [tx, ty] of tufts) {
      for (let k = 0; k < 5; k++) {
        ctx.save(); ctx.translate(tx, ty); ctx.rotate(-0.9 + k * 0.45);
        ell(ctx, 0, -15, 5, 17); ctx.fillStyle = k % 2 ? '#3b8271' : '#2f6f62'; ctx.fill();
        ctx.restore();
      }
    }
    ctx.fillStyle = '#fffaf2';
    for (const [tx, ty] of [[46, -12], [92, 12], [140, 38], [70, 24], [120, 0]]) { ell(ctx, tx, ty, 18, 6, 0.2); ctx.fill(); }
    ctx.restore();
  }

  /* ---------------- 배경 ---------------- */
  function drawBackground(ctx, W, H, si, t, isTouch) {
    const th = BG[si % 4];
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, th.sky[0]); sky.addColorStop(0.55, th.sky[1]); sky.addColorStop(1, th.sky[2]);
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

    // 해 / 달 + 광휘
    if (si === 0) {
      const sx = W * 0.82, sy = H * 0.16, sr = Math.min(W, H) * 0.095;
      const g = ctx.createRadialGradient(sx, sy, sr * 0.2, sx, sy, sr * 3.2);
      g.addColorStop(0, th.sunGlow); g.addColorStop(1, 'rgba(255,205,150,0)');
      ctx.fillStyle = g; circle(ctx, sx, sy, sr * 3.2); ctx.fill();
      ctx.fillStyle = th.sun; circle(ctx, sx, sy, sr); ctx.fill();
    } else if (si === 1) {
      const sx = W * 0.18, sy = H * 0.14, sr = Math.min(W, H) * 0.08;
      const g = ctx.createRadialGradient(sx, sy, sr * 0.2, sx, sy, sr * 3.4);
      g.addColorStop(0, th.sunGlow); g.addColorStop(1, 'rgba(255,246,205,0)');
      ctx.fillStyle = g; circle(ctx, sx, sy, sr * 3.4); ctx.fill();
      ctx.fillStyle = th.sun; circle(ctx, sx, sy, sr); ctx.fill();
      // 구름
      ctx.fillStyle = 'rgba(255,255,255,.72)';
      for (let i = 0; i < 4; i++) {
        const cx = ((i * 0.31 + t * 0.008) % 1.25 - 0.1) * W, cy = H * (0.12 + i * 0.07);
        ell(ctx, cx, cy, 78, 20); ctx.fill(); ell(ctx, cx + 44, cy - 10, 44, 18); ctx.fill(); ell(ctx, cx - 40, cy + 2, 40, 14); ctx.fill();
      }
    } else if (si === 2) {
      const sx = W * 0.82, sy = H * 0.17, sr = Math.min(W, H) * 0.105;
      const g = ctx.createRadialGradient(sx, sy, sr * 0.3, sx, sy, sr * 3);
      g.addColorStop(0, 'rgba(255,240,190,.65)'); g.addColorStop(1, 'rgba(255,220,150,0)');
      ctx.fillStyle = g; circle(ctx, sx, sy, sr * 3); ctx.fill();
      ctx.fillStyle = '#fff8dc'; circle(ctx, sx, sy, sr); ctx.fill();
      ctx.fillStyle = 'rgba(226,190,110,.35)';
      circle(ctx, sx - sr * 0.3, sy - sr * 0.2, sr * 0.2); ctx.fill();
      circle(ctx, sx + sr * 0.32, sy + sr * 0.12, sr * 0.14); ctx.fill();
      circle(ctx, sx + sr * 0.05, sy + sr * 0.42, sr * 0.11); ctx.fill();
    } else {
      const sx = W * 0.16, sy = H * 0.13, sr = Math.min(W, H) * 0.07;
      const g = ctx.createRadialGradient(sx, sy, sr * 0.2, sx, sy, sr * 3);
      g.addColorStop(0, th.sunGlow); g.addColorStop(1, 'rgba(255,246,222,0)');
      ctx.fillStyle = g; circle(ctx, sx, sy, sr * 3); ctx.fill();
      ctx.fillStyle = th.sun; circle(ctx, sx, sy, sr); ctx.fill();
      // 오로라
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 3; k++) {
        ctx.strokeStyle = ['rgba(140,230,210,.2)', 'rgba(160,200,255,.2)', 'rgba(200,170,255,.14)'][k];
        ctx.lineWidth = 26 - k * 6; ctx.lineCap = 'round';
        ctx.beginPath();
        for (let x = -20; x <= W + 20; x += 28) {
          const y = H * 0.08 + k * 26 + Math.sin(x * 0.006 + t * 0.35 + k * 1.7) * 22 + Math.sin(x * 0.013 - t * 0.2) * 10;
          if (x === -20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    // 계절 장식 가지 (화면 모서리)
    if (si === 0) { plumBranch(ctx, -10, -6, Math.min(1.05, W / 900), 0.32, 0.85); }
    else if (si === 2) { mapleBranch(ctx, -16, -10, Math.min(1.0, W / 950), 0.34, 0.85); mapleBranch(ctx, W + 10, -6, Math.min(0.85, W / 1050), Math.PI - 0.36, 0.7); }
    else if (si === 3) { pineBranch(ctx, -14, -8, Math.min(1.0, W / 950), 0.32, 0.85); }

    // 겹겹 산 / 언덕
    smoothHill(ctx, W, H, H * 0.60, 22, th.far, 0.6 + si, 0.85);
    smoothHill(ctx, W, H, H * 0.71, 26, th.near, 2.4 + si, 0.72);
    smoothHill(ctx, W, H, H * 0.84, 18, th.line, 4.1 + si, 0.32);

    // 맨 아래 땅/연못
    const grd = ctx.createLinearGradient(0, H * 0.86, 0, H);
    grd.addColorStop(0, hexA(th.deco, 0.0)); grd.addColorStop(1, hexA(th.deco, 0.42));
    ctx.fillStyle = grd; ctx.fillRect(0, H * 0.86, W, H * 0.14);

    if (si === 0) {
      // 봄: 꽃잎 흩뿌림 점
      ctx.fillStyle = 'rgba(255,150,180,.5)';
      for (let i = 0; i < 16; i++) { const x = (i * 173 + 40) % W, y = H * (0.9 + ((i * 37) % 9) / 100); circle(ctx, x, y, 3 + (i % 3)); ctx.fill(); }
    } else if (si === 1) {
      // 여름: 연못 물결 + 연잎
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const y = H * (0.88 + i * 0.03);
        ctx.beginPath();
        for (let x = 0; x <= W; x += 30) { const yy = y + Math.sin(x * 0.03 + t * 1.3 + i) * 4; if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy); }
        ctx.stroke();
      }
      for (let i = 0; i < 3; i++) {
        const lx = W * (0.14 + i * 0.36), ly = H * (0.93 + (i % 2) * 0.025);
        ctx.fillStyle = 'rgba(58,150,110,.6)'; circle(ctx, lx, ly, 26 - i * 4); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + 22, ly - 8); ctx.stroke();
      }
    } else if (si === 2) {
      // 가을: 단풍 점
      for (let i = 0; i < 9; i++) mapleLeaf(ctx, (i * 197 + 60) % W, H * (0.9 + ((i * 31) % 8) / 100), 9 + (i % 3) * 2, i * 0.7 + t * 0.1, i % 2 ? 'rgba(232,85,42,.7)' : 'rgba(240,138,47,.7)');
    } else {
      // 겨울: 눈 언덕
      smoothHill(ctx, W, H, H * 0.90, 12, 'rgba(255,255,255,.85)', 1.3, 1);
    }

    // 한지 질감 + 가장자리 따뜻한 비네트
    hanjiOverlay(ctx, W, H, 0.55);
    const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.72);
    vg.addColorStop(0, 'rgba(120,80,40,0)'); vg.addColorStop(1, 'rgba(120,76,36,.16)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }

  /* 계절 앰비언트 입자 */
  function makeAmbient(si, W, H) {
    const arr = [];
    const n = si === 0 ? 26 : si === 1 ? 80 : si === 2 ? 22 : 80;
    for (let i = 0; i < n; i++) {
      arr.push({
        x: Math.random() * W, y: Math.random() * H,
        vx: si === 1 ? -80 - Math.random() * 60 : (si === 3 ? -18 - Math.random() * 26 : -24 - Math.random() * 36),
        vy: si === 0 ? 36 + Math.random() * 50 : si === 1 ? 620 + Math.random() * 240 : si === 2 ? 44 + Math.random() * 56 : 52 + Math.random() * 70,
        size: si === 0 ? 7 + Math.random() * 6 : si === 1 ? 16 + Math.random() * 14 : si === 2 ? 9 + Math.random() * 7 : 2 + Math.random() * 3.4,
        rot: Math.random() * TAU, spin: (Math.random() - 0.5) * 1.8, phase: Math.random() * TAU, alpha: 0.5 + Math.random() * 0.4
      });
    }
    return arr;
  }
  function drawAmbient(ctx, list, si, t, dt) {
    if (!list) return;
    ctx.save();
    if (si === 0) {
      for (const p of list) {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot + Math.sin(t + p.phase) * 0.8);
        ctx.fillStyle = 'rgba(255,142,178,' + p.alpha + ')';
        ell(ctx, 0, 0, p.size, p.size * 0.55); ctx.fill();
        ctx.fillStyle = 'rgba(255,238,244,.85)'; ell(ctx, -p.size * 0.2, 0, p.size * 0.45, p.size * 0.24); ctx.fill();
        ctx.restore();
      }
    } else if (si === 1) {
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      for (const p of list) { ctx.globalAlpha = p.alpha * 0.7; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 3, p.y + p.size); ctx.stroke(); }
    } else if (si === 2) {
      for (const p of list) mapleLeaf(ctx, p.x, p.y, p.size, p.rot + t * 0.6, p.alpha > 0.75 ? '#e8552a' : p.alpha > 0.6 ? '#f08a2f' : '#d99a2b');
    } else {
      ctx.fillStyle = 'rgba(255,255,255,.88)';
      for (const p of list) { ctx.globalAlpha = p.alpha; circle(ctx, p.x, p.y, p.size); ctx.fill(); }
    }
    ctx.restore();
  }
  function stepAmbient(list, si, W, H, dt, t) {
    if (!list) return;
    for (const p of list) {
      const sway = si === 0 || si === 2 ? Math.sin(t * 1.4 + p.phase) * 34 : 0;
      p.x += (p.vx + sway) * dt; p.y += p.vy * dt; p.rot += p.spin * dt;
      if (p.y > H + 20) { p.y = -20; p.x = Math.random() * W; }
      if (p.x < -30) p.x = W + 20; if (p.x > W + 30) p.x = -20;
    }
  }

  /* ---------------- 호랑이 (플레이어) ---------------- */
  // 로컬 좌표: 몸통 중심 (0, 0) · 머리 중심 (0, -24) · 입 (0, -11) · 크기 약 92×116 (sc=1)
  function drawTiger(ctx, x, y, sc, o) {
    o = o || {};
    const t = o.t || 0;
    const sq = o.sq || 0;
    const sx = 1 + sq * 0.14;
    const sy = 1 - sq * 0.11;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sc * sx, sc * sy);
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    const ORANGE = '#f59a30', CREAM = '#fff1d3';
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';

    // 그림자
    ctx.save(); ctx.globalAlpha *= 0.16; ctx.fillStyle = INK; ell(ctx, 0, 45, 36, 9); ctx.fill(); ctx.restore();

    // 꼬리
    ctx.save();
    ctx.strokeStyle = INK; ctx.lineWidth = 11.5;
    ctx.beginPath(); ctx.moveTo(-24, 22); ctx.quadraticCurveTo(-54, 20, -56, -8); ctx.quadraticCurveTo(-57, -27, -42, -31); ctx.stroke();
    ctx.strokeStyle = ORANGE; ctx.lineWidth = 6.6;
    ctx.beginPath(); ctx.moveTo(-24, 22); ctx.quadraticCurveTo(-54, 20, -56, -8); ctx.quadraticCurveTo(-57, -27, -42, -31); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.8;
    for (const [lx, ly] of [[-45, 12], [-55, -6], [-51, -24]]) { ctx.beginPath(); ctx.moveTo(lx - 4, ly - 2); ctx.lineTo(lx + 4, ly + 2); ctx.stroke(); }
    ctx.restore();

    // 귀
    for (const s of [-1, 1]) {
      ctx.fillStyle = ORANGE; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      circle(ctx, s * 24, -47, 11.5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffcf9e'; circle(ctx, s * 24, -46, 6); ctx.fill();
    }

    // 몸통
    const bg = ctx.createLinearGradient(0, -6, 0, 46); bg.addColorStop(0, '#f8a63e'); bg.addColorStop(1, '#e87c24');
    ctx.fillStyle = bg; ctx.strokeStyle = INK; ctx.lineWidth = 3.2;
    ell(ctx, 0, 18, 30, 27); ctx.fill(); ctx.stroke();
    // 몸통 줄무늬
    ctx.strokeStyle = INK; ctx.lineWidth = 3.4;
    for (const s of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        ctx.beginPath(); ctx.moveTo(s * (27 - i * 4), 4 + i * 13);
        ctx.quadraticCurveTo(s * (19 - i * 3), 6 + i * 13, s * (13 - i * 2), 5 + i * 13); ctx.stroke();
      }
    }
    // 배
    ctx.fillStyle = CREAM; ell(ctx, 0, 23, 16, 19); ctx.fill();
    // 앞발
    for (const s of [-1, 1]) {
      ctx.fillStyle = CREAM; ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
      ell(ctx, s * 15, 40, 10, 6.5); ctx.fill(); ctx.stroke();
    }

    // 머리
    const hg = ctx.createLinearGradient(0, -56, 0, 4); hg.addColorStop(0, '#ffb452'); hg.addColorStop(1, '#f18e2c');
    ctx.fillStyle = hg; ctx.strokeStyle = INK; ctx.lineWidth = 3.4;
    ell(ctx, 0, -24, 33, 28); ctx.fill(); ctx.stroke();
    // 볼 털
    ctx.fillStyle = '#fff4dc';
    for (const s of [-1, 1]) { ell(ctx, s * 23, -15, 12, 10); ctx.fill(); }
    // 이마 王
    ctx.strokeStyle = INK; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(-8, -44); ctx.lineTo(8, -44); ctx.moveTo(-6, -39.5); ctx.lineTo(6, -39.5); ctx.moveTo(-8, -35); ctx.lineTo(8, -35); ctx.moveTo(0, -45); ctx.lineTo(0, -34); ctx.stroke();
    // 볼 줄무늬
    ctx.lineWidth = 2.6;
    for (const s of [-1, 1]) {
      for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.moveTo(s * 31, -26 + i * 7); ctx.lineTo(s * 24, -24 + i * 7); ctx.stroke(); }
    }
    // 눈
    const fierce = o.absorbing || o.roar;
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#fffdf5'; ell(ctx, s * 14, -26, 7.6, 8.4); ctx.fill();
      ctx.fillStyle = o.eyeGlow ? '#c26200' : '#2a170c';
      circle(ctx, s * 14 + (o.lookX || 0), -27.2 + (o.lookY || -1.2), 4.3); ctx.fill();
      ctx.fillStyle = '#fff'; circle(ctx, s * 14 + 1.6 + (o.lookX || 0), -29 + (o.lookY || -1.2), 1.5); ctx.fill();
    }
    // 눈썹
    ctx.strokeStyle = INK; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(-22, fierce ? -36 : -37.5); ctx.lineTo(-8, fierce ? -32.5 : -34.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(22, fierce ? -36 : -37.5); ctx.lineTo(8, fierce ? -32.5 : -34.5); ctx.stroke();
    // 코
    ctx.fillStyle = '#7a3a22'; ell(ctx, 0, -19, 4.4, 3.2); ctx.fill();
    // 입
    if (fierce) {
      const mo = 8.8 + Math.sin(t * 22) * 1.2 + (o.mouthPulse || 0) * 2.4;
      ctx.fillStyle = '#4d150f'; ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
      ell(ctx, 0, -11.5, mo, mo * 0.92); ctx.fill(); ctx.stroke();
      ctx.save(); ell(ctx, 0, -11.5, mo - 1.5, mo * 0.92 - 1.5); ctx.clip();
      ctx.strokeStyle = 'rgba(255,214,120,.95)'; ctx.lineWidth = 1.8;
      for (let k = 0; k < 2; k++) {
        ctx.beginPath();
        for (let a = 0; a < 2.6; a += 0.25) {
          const rr = a * 2.8; const ang = a * 2 + t * 9 + k * 3;
          ctx.lineTo(Math.cos(ang) * rr, -11.5 + Math.sin(ang) * rr * 0.9);
        }
        ctx.stroke();
      }
      ctx.restore();
      // 작은 송곳니
      ctx.fillStyle = '#fff8ea';
      ctx.beginPath(); ctx.moveTo(-mo * 0.7, -11.5 - mo * 0.75); ctx.lineTo(-mo * 0.42, -11.5 - mo * 0.6); ctx.lineTo(-mo * 0.56, -11.5 - mo * 0.2); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(mo * 0.7, -11.5 - mo * 0.75); ctx.lineTo(mo * 0.42, -11.5 - mo * 0.6); ctx.lineTo(mo * 0.56, -11.5 - mo * 0.2); ctx.closePath(); ctx.fill();
    } else {
      ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(0, -15.5); ctx.lineTo(0, -12.5); ctx.moveTo(-7, -12); ctx.quadraticCurveTo(-3.5, -8.5, 0, -12); ctx.quadraticCurveTo(3.5, -8.5, 7, -12); ctx.stroke();
    }
    // 수염
    ctx.strokeStyle = 'rgba(58,35,20,.72)'; ctx.lineWidth = 1.6;
    for (const s of [-1, 1]) {
      for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(s * 16, -15 + i * 3); ctx.lineTo(s * 34, -17 + i * 6.5); ctx.stroke(); }
    }
    ctx.restore();
  }

  /* ---------------- 까치 (동료) ---------------- */
  function drawMagpie(ctx, x, y, sc, t, o) {
    o = o || {};
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(o.tilt || 0);
    ctx.scale(sc * (o.flip ? -1 : 1), sc);
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    const flap = Math.sin(t * (o.fast ? 24 : 15)) * 0.55;
    const link = o.link || 0;

    // 꼬리
    ctx.fillStyle = '#1c2233'; ctx.strokeStyle = '#0f1320'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-10, 2); ctx.lineTo(-42, 16); ctx.lineTo(-38, 24); ctx.lineTo(-6, 11); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(70,120,190,.55)';
    ctx.beginPath(); ctx.moveTo(-15, 5); ctx.lineTo(-38, 15); ctx.lineTo(-36, 19); ctx.lineTo(-13, 9); ctx.closePath(); ctx.fill();

    // 먼 쪽 날개
    ctx.save(); ctx.translate(2, -3); ctx.rotate(-0.5 + flap);
    ctx.fillStyle = '#1b2134';
    ell(ctx, -14, -4, 20, 8, -0.35); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ell(ctx, -22, -2, 7, 3.6, -0.35); ctx.fill();
    ctx.restore();

    // 몸통
    ctx.fillStyle = '#1e2538'; ell(ctx, 0, 2, 17, 12, -0.15); ctx.fill();
    ctx.fillStyle = '#fffdf7'; ell(ctx, 4, 6, 11, 7.5, -0.15); ctx.fill();
    ctx.fillStyle = 'rgba(70,120,190,.5)'; ell(ctx, -4, -3, 10, 5, -0.2); ctx.fill();

    // 가까운 날개
    ctx.save(); ctx.translate(2, -2); ctx.rotate(0.35 - flap * 1.2);
    ctx.fillStyle = '#222a40'; ell(ctx, -12, -6, 21, 8.5, -0.3); ctx.fill();
    ctx.fillStyle = '#fffdf7'; ell(ctx, -19, -3, 8, 3.6, -0.3); ctx.fill();
    ctx.restore();

    // 머리
    ctx.fillStyle = '#1e2538'; circle(ctx, 14, -8, 9.5); ctx.fill();
    // 흰 뺨
    ctx.fillStyle = '#fffdf7'; ell(ctx, 18, -5, 5.5, 4.5, 0.2); ctx.fill();
    // 눈
    ctx.fillStyle = '#fff'; circle(ctx, 16, -10, 3); ctx.fill();
    ctx.fillStyle = '#111'; circle(ctx, 16.8, -10, 1.6); ctx.fill();
    // 부리
    ctx.fillStyle = '#f2b233'; ctx.strokeStyle = '#6b4410'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(22, -8); ctx.lineTo(32, -5.5); ctx.lineTo(22, -3.5); ctx.closePath(); ctx.fill(); ctx.stroke();

    // 반사 연계 이펙트
    if (link > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(255,214,110,' + (0.9 * link) + ')'; ctx.lineWidth = 3;
      circle(ctx, 0, 0, 26 + (1 - link) * 22); ctx.stroke();
      ctx.fillStyle = 'rgba(255,240,180,' + (0.7 * link) + ')';
      for (let i = 0; i < 5; i++) { const a = t * 8 + i * TAU / 5; circle(ctx, Math.cos(a) * (26 + (1 - link) * 20), Math.sin(a) * (26 + (1 - link) * 20), 3.2); ctx.fill(); }
      ctx.restore();
    }
    ctx.restore();
  }

  /* ---------------- 흡수 소용돌이 ---------------- */
  function drawVortex(ctx, mx, my, sc, t, pullR, count, power) {
    const p = clamp(power, 0, 1);
    if (p <= 0.01) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // 부드러운 황금빛 장
    const g = ctx.createRadialGradient(mx, my, 8, mx, my, pullR);
    g.addColorStop(0, 'rgba(255,236,170,' + (0.42 * p) + ')');
    g.addColorStop(0.45, 'rgba(255,196,86,' + (0.17 * p) + ')');
    g.addColorStop(1, 'rgba(120,220,210,0)');
    ctx.fillStyle = g; circle(ctx, mx, my, pullR); ctx.fill();

    // 나선 팔 3개
    ctx.lineCap = 'round';
    for (let arm = 0; arm < 3; arm++) {
      const base = t * 5.2 + arm * TAU / 3;
      ctx.beginPath();
      for (let k = 0; k <= 16; k++) {
        const fr = k / 16;
        const rr = pullR * 0.94 * (1 - fr * 0.86);
        const ang = base + fr * 3.4;
        const px = mx + Math.cos(ang) * rr, py = my + Math.sin(ang) * rr;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = 'rgba(255,226,140,' + (0.55 * p) + ')';
      ctx.lineWidth = 4.5 * sc; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,235,' + (0.5 * p) + ')';
      ctx.lineWidth = 1.6 * sc; ctx.stroke();
    }
    // 점선 흡수 범위 링
    ctx.setLineDash([10 * sc, 9 * sc]);
    ctx.lineDashOffset = -t * 46;
    ctx.strokeStyle = 'rgba(255,214,110,' + (0.5 * p) + ')';
    ctx.lineWidth = 2.2 * sc;
    circle(ctx, mx, my, pullR * 0.97); ctx.stroke();
    ctx.setLineDash([]);
    // 작은 반짝임
    for (let i = 0; i < 6; i++) {
      const a = t * 2.5 + i * TAU / 6;
      const rr = pullR * (0.55 + 0.3 * Math.sin(t * 3 + i));
      ctx.fillStyle = 'rgba(255,246,200,' + (0.55 * p) + ')';
      circle(ctx, mx + Math.cos(a) * rr, my + Math.sin(a) * rr, 2.4 * sc); ctx.fill();
    }
    ctx.restore();
  }

  /* ---------------- 보스 공통 헬퍼 ---------------- */
  function bossGlow(ctx, x, y, r, c1, c2) {
    const g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
    g.addColorStop(0, c1); g.addColorStop(1, c2);
    ctx.fillStyle = g; circle(ctx, x, y, r); ctx.fill();
  }
  function hitFlashOverlay(ctx, x, y, r, hitFlash) {
    if (!(hitFlash > 0)) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,' + (0.55 * hitFlash) + ')'); g.addColorStop(0.6, 'rgba(255,235,180,' + (0.28 * hitFlash) + ')'); g.addColorStop(1, 'rgba(255,235,180,0)');
    ctx.fillStyle = g; circle(ctx, x, y, r); ctx.fill();
    ctx.restore();
  }

  /* ============ 1장 봄 · 매화 도깨비 ============ */
  function drawBossSpring(ctx, b, t) {
    const sc = b.sc;
    ctx.save(); ctx.translate(b.x, b.y); ctx.scale(sc, sc);
    const bob = Math.sin(t * 1.8) * 5;
    ctx.translate(0, bob);
    ctx.rotate(Math.sin(t * 1.2) * 0.035);

    // 뒤 광휘
    bossGlow(ctx, 0, 0, 128, 'rgba(255,214,224,.85)', 'rgba(255,214,224,0)');

    // 등 뒤 매화 가지
    ctx.save(); ctx.lineCap = 'round';
    ctx.strokeStyle = '#5b3524'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-104, 42); ctx.quadraticCurveTo(-72, -20, 0, -58); ctx.quadraticCurveTo(72, -22, 104, 40); ctx.stroke();
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(-76, -4); ctx.lineTo(-98, -26); ctx.moveTo(76, -4); ctx.lineTo(98, -26); ctx.stroke();
    ctx.restore();
    blossom(ctx, -98, -30, 12, 0.4, '#ff9fbd'); blossom(ctx, 98, -30, 12, 1.3, '#ff9fbd');
    blossom(ctx, -70, -30, 9, 0.9, '#ffc2d4'); blossom(ctx, 68, -32, 9, 0.2, '#ffc2d4');
    blossom(ctx, 0, -64, 13, 0.7, '#ff86ae');

    // 소매 (양팔)
    for (const sd of [-1, 1]) {
      const sl = ctx.createLinearGradient(sd * 40, 40, sd * 78, 92);
      sl.addColorStop(0, '#a35bb8'); sl.addColorStop(1, '#6c3390');
      ctx.fillStyle = sl; ctx.strokeStyle = '#3a1648'; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(sd * 42, 50); ctx.quadraticCurveTo(sd * 82, 56, sd * 84, 88); ctx.quadraticCurveTo(sd * 70, 100, sd * 46, 92); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff3e0'; ell(ctx, sd * 78, 88, 8, 9); ctx.fill(); ctx.stroke();
    }
    // 도포 몸통
    const robe = ctx.createLinearGradient(0, 26, 0, 104);
    robe.addColorStop(0, '#a45cbb'); robe.addColorStop(1, '#64318a');
    ctx.fillStyle = robe; ctx.strokeStyle = '#3a1648'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(-58, 48); ctx.quadraticCurveTo(-68, 86, -46, 104); ctx.lineTo(46, 104); ctx.quadraticCurveTo(68, 86, 58, 48); ctx.quadraticCurveTo(0, 26, -58, 48); ctx.closePath(); ctx.fill(); ctx.stroke();
    // 도포 매화 무늬
    blossom(ctx, -34, 68, 7, 0.3, 'rgba(255,170,198,.9)', '#ffd35e');
    blossom(ctx, 36, 70, 6.5, 0.9, 'rgba(255,170,198,.9)', '#ffd35e');
    blossom(ctx, -14, 88, 6, 0.5, 'rgba(255,196,214,.8)', '#ffd35e');
    // 깃
    ctx.fillStyle = '#fff3e0'; ctx.strokeStyle = '#3a1648'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-22, 33); ctx.lineTo(0, 72); ctx.lineTo(22, 33); ctx.lineTo(10, 31); ctx.lineTo(0, 52); ctx.lineTo(-10, 31); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#e5b84c'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-40, 84); ctx.quadraticCurveTo(0, 94, 40, 84); ctx.stroke();

    // 뿔
    ctx.strokeStyle = '#3a1648'; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-22, -38); ctx.quadraticCurveTo(-34, -62, -22, -78); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(22, -38); ctx.quadraticCurveTo(34, -62, 22, -78); ctx.stroke();
    ctx.strokeStyle = '#ffd35e'; ctx.lineWidth = 6.5;
    ctx.beginPath(); ctx.moveTo(-22, -38); ctx.quadraticCurveTo(-34, -62, -22, -78); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(22, -38); ctx.quadraticCurveTo(34, -62, 22, -78); ctx.stroke();

    // 얼굴
    const face = ctx.createLinearGradient(0, -44, 0, 46);
    face.addColorStop(0, '#ffd0dc'); face.addColorStop(0.6, '#f497b3'); face.addColorStop(1, '#e0648a');
    ctx.fillStyle = face; ctx.strokeStyle = '#4a1e2a'; ctx.lineWidth = 3.6;
    ell(ctx, 0, 0, 50, 44); ctx.fill(); ctx.stroke();
    // 머리카락 한 가닥
    ctx.strokeStyle = '#4a1e2a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -44); ctx.quadraticCurveTo(6, -56, 16, -58); ctx.stroke();

    // 이마 매화 관
    blossom(ctx, -32, -30, 11, 0.3, '#ff9fbd', '#ffd35e');
    blossom(ctx, 0, -35, 12, 0.9, '#ff86ae', '#ffd35e');
    blossom(ctx, 32, -30, 11, 0.6, '#ff9fbd', '#ffd35e');

    // 눈썹
    ctx.strokeStyle = '#4a1e2a'; ctx.lineWidth = 5.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-34, -12); ctx.quadraticCurveTo(-24, -20, -10, -14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(34, -12); ctx.quadraticCurveTo(24, -20, 10, -14); ctx.stroke();
    // 눈
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#fffdf2'; ctx.strokeStyle = '#4a1e2a'; ctx.lineWidth = 2.4;
      ell(ctx, s * 19, -2, 10.5, 11.5); ctx.fill(); ctx.stroke();
      const ig = ctx.createRadialGradient(s * 19, -2, 1, s * 19, -2, 7);
      ig.addColorStop(0, '#ffe98a'); ig.addColorStop(1, '#f3a11e');
      ctx.fillStyle = ig; circle(ctx, s * 19, -2, 6.4); ctx.fill();
      ctx.fillStyle = '#2a0e14'; ell(ctx, s * 19, -2, 2.1, 6); ctx.fill();
      ctx.fillStyle = '#fff'; circle(ctx, s * 19 + 2.4, -5, 1.8); ctx.fill();
    }
    // 볼
    ctx.fillStyle = 'rgba(226,64,96,.38)';
    circle(ctx, -34, 14, 8); ctx.fill(); circle(ctx, 34, 14, 8); ctx.fill();

    // 입
    const mo = clamp(b.mouth || 0, 0, 1);
    if (mo > 0.55) {
      ctx.fillStyle = '#5b1826'; ctx.strokeStyle = '#4a1e2a'; ctx.lineWidth = 3;
      ell(ctx, 0, 22, 12 + mo * 8, 8 + mo * 6); ctx.fill(); ctx.stroke();
      bossGlow(ctx, 0, 24, 15 + mo * 10, 'rgba(255,214,120,' + (0.85 * mo) + ')', 'rgba(255,214,120,0)');
      ctx.fillStyle = '#fff8ea';
      ctx.beginPath(); ctx.moveTo(-9, 15); ctx.lineTo(-5, 23); ctx.lineTo(-1, 15); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(9, 15); ctx.lineTo(5, 23); ctx.lineTo(1, 15); ctx.closePath(); ctx.fill();
    } else {
      ctx.strokeStyle = '#4a1e2a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-18, 20); ctx.quadraticCurveTo(-9, 30, 0, 22); ctx.quadraticCurveTo(9, 30, 18, 20); ctx.stroke();
      ctx.fillStyle = '#fff8ea';
      ctx.beginPath(); ctx.moveTo(-11, 22); ctx.lineTo(-8, 29); ctx.lineTo(-5, 23); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(11, 22); ctx.lineTo(8, 29); ctx.lineTo(5, 23); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    hitFlashOverlay(ctx, b.x, b.y - 10 * sc, 120 * sc, b.hitFlash);
  }

  /* ============ 2장 여름 · 청류 이무기 ============ */
  function drawBossSummer(ctx, b, t) {
    const sc = b.sc;
    ctx.save(); ctx.translate(b.x, b.y); ctx.scale(sc, sc);
    const bob = Math.sin(t * 1.7) * 5;
    ctx.translate(0, bob);

    bossGlow(ctx, 0, 4, 132, 'rgba(160,240,245,.7)', 'rgba(160,240,245,0)');

    // 꼬리 몸통 — 왼쪽 아래로 물결치며 이어짐
    const seg = 20;
    for (let i = seg; i >= 1; i--) {
      const a = t * 2.0 - i * 0.5;
      const px = -i * 5.6 - Math.sin(a) * 22 - i * i * 0.12;
      const py = 12 + i * 4.2 + Math.sin(i * 0.36 - t * 1.5) * 16;
      const r = Math.max(4.5, 28 - i * 1.08);
      const g = ctx.createRadialGradient(px - r * 0.3, py - r * 0.3, r * 0.2, px, py, r);
      g.addColorStop(0, '#7fe0ea'); g.addColorStop(0.65, '#2fa6bb'); g.addColorStop(1, '#166f8c');
      ctx.fillStyle = g; ctx.strokeStyle = '#0b3c4f'; ctx.lineWidth = 2.6;
      circle(ctx, px, py, r); ctx.fill(); ctx.stroke();
      if (i % 2 === 0) {
        ctx.fillStyle = 'rgba(190,248,252,.55)';
        ell(ctx, px + r * 0.18, py + r * 0.3, r * 0.5, r * 0.3, 0.4); ctx.fill();
        ctx.fillStyle = '#ffd35e';
        ctx.beginPath(); ctx.moveTo(px - r * 0.5, py - r * 0.7); ctx.lineTo(px + r * 0.1, py - r * 1.55); ctx.lineTo(px + r * 0.35, py - r * 0.6); ctx.closePath(); ctx.fill();
      }
    }

    // 아가미 지느러미
    ctx.fillStyle = '#ffd35e'; ctx.strokeStyle = '#7a4a10'; ctx.lineWidth = 2.2;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(s * 40, 2); ctx.lineTo(s * 68, -12); ctx.lineTo(s * 72, 6); ctx.lineTo(s * 66, 26); ctx.lineTo(s * 40, 22); ctx.closePath(); ctx.fill(); ctx.stroke();
    }

    // 뿔 (사슴뿔)
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.strokeStyle = '#0b3c4f'; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(s * 18, -40); ctx.quadraticCurveTo(s * 32, -62, s * 26, -84); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 28, -62); ctx.lineTo(s * 44, -72); ctx.stroke();
      ctx.strokeStyle = '#f7d789'; ctx.lineWidth = 6.5;
      ctx.beginPath(); ctx.moveTo(s * 18, -40); ctx.quadraticCurveTo(s * 32, -62, s * 26, -84); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 28, -62); ctx.lineTo(s * 44, -72); ctx.stroke();
    }

    // 머리
    const hg = ctx.createLinearGradient(0, -46, 0, 40);
    hg.addColorStop(0, '#8fe7ef'); hg.addColorStop(0.55, '#3cb4c8'); hg.addColorStop(1, '#1c86a4');
    ctx.fillStyle = hg; ctx.strokeStyle = '#0b3c4f'; ctx.lineWidth = 3.6;
    ell(ctx, 0, -4, 48, 40); ctx.fill(); ctx.stroke();
    // 주둥이
    ctx.fillStyle = '#c4f4f7'; ctx.strokeStyle = '#0b3c4f'; ctx.lineWidth = 2.8;
    ell(ctx, 0, 16, 30, 20); ctx.fill(); ctx.stroke();
    // 콧구멍
    ctx.fillStyle = '#0b3c4f'; circle(ctx, -9, 10, 2.6); ctx.fill(); circle(ctx, 9, 10, 2.6); ctx.fill();

    // 눈
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#fffdf2'; ctx.strokeStyle = '#0b3c4f'; ctx.lineWidth = 2.4;
      ell(ctx, s * 21, -12, 10, 10.5); ctx.fill(); ctx.stroke();
      const ig = ctx.createRadialGradient(s * 21, -12, 1, s * 21, -12, 6);
      ig.addColorStop(0, '#fff09a'); ig.addColorStop(1, '#f0a01e');
      ctx.fillStyle = ig; circle(ctx, s * 21, -12, 6); ctx.fill();
      ctx.fillStyle = '#0b1f28'; ell(ctx, s * 21, -12, 2, 5.6); ctx.fill();
      ctx.fillStyle = '#fff'; circle(ctx, s * 21 + 2.2, -15, 1.7); ctx.fill();
    }
    // 눈썹
    ctx.strokeStyle = '#0b3c4f'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-34, -24); ctx.lineTo(-10, -19); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(34, -24); ctx.lineTo(10, -19); ctx.stroke();

    // 수염
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.strokeStyle = '#0b3c4f'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(s * 24, 20); ctx.quadraticCurveTo(s * 62, 34, s * 70, 6); ctx.quadraticCurveTo(s * 74, -6, s * 62, -4); ctx.stroke();
      ctx.strokeStyle = '#ffecb0'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(s * 24, 20); ctx.quadraticCurveTo(s * 62, 34, s * 70, 6); ctx.quadraticCurveTo(s * 74, -6, s * 62, -4); ctx.stroke();
    }

    // 아래턱 + 물구슬
    const mo = clamp(b.mouth || 0, 0, 1);
    ctx.fillStyle = '#2593ad'; ctx.strokeStyle = '#0b3c4f'; ctx.lineWidth = 3;
    ell(ctx, 0, 34 + mo * 8, 25, 11); ctx.fill(); ctx.stroke();
    if (mo > 0.35) {
      const or = 5 + mo * 10;
      bossGlow(ctx, 0, 26 + mo * 8, or * 3.2, 'rgba(140,250,255,.9)', 'rgba(140,250,255,0)');
      ctx.fillStyle = '#d8fdff'; circle(ctx, 0, 26 + mo * 8, or); ctx.fill();
      ctx.fillStyle = '#fff'; circle(ctx, -or * 0.3, 24 + mo * 8 - or * 0.3, or * 0.28); ctx.fill();
      // 이
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(-12, 22); ctx.lineTo(-8, 31); ctx.lineTo(-4, 22); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(12, 22); ctx.lineTo(8, 31); ctx.lineTo(4, 22); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    hitFlashOverlay(ctx, b.x, b.y - 6 * sc, 122 * sc, b.hitFlash);
  }

  /* ============ 3장 가을 · 만월 구미호 ============ */
  function drawBossAutumn(ctx, b, t) {
    const sc = b.sc;
    ctx.save(); ctx.translate(b.x, b.y); ctx.scale(sc, sc);
    const bob = Math.sin(t * 1.6) * 4;
    ctx.translate(0, bob);

    // 보름달 후광
    bossGlow(ctx, 0, -8, 170, 'rgba(255,238,170,.8)', 'rgba(255,238,170,0)');
    const mg = ctx.createRadialGradient(-18, -28, 10, 0, -8, 110);
    mg.addColorStop(0, '#fffef4'); mg.addColorStop(0.7, '#fff1c2'); mg.addColorStop(1, '#ffd98a');
    ctx.fillStyle = mg; ctx.strokeStyle = 'rgba(190,140,52,.55)'; ctx.lineWidth = 2.5;
    circle(ctx, 0, -8, 108); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(224,186,108,.28)';
    circle(ctx, -36, -36, 18); ctx.fill(); circle(ctx, 30, 18, 14); ctx.fill(); circle(ctx, 22, -50, 9); ctx.fill();

    // 구미호 아홉 꼬리
    ctx.save(); ctx.translate(0, 34);
    for (let i = 0; i < 9; i++) {
      const k = i - 4;
      const ang = k * 0.29 + Math.sin(t * 1.7 + i * 0.8) * 0.055;
      const len = 118 + (i % 2) * 18 - Math.abs(k) * 4;
      ctx.save(); ctx.rotate(ang);
      const tg = ctx.createLinearGradient(0, -18, 0, -len);
      tg.addColorStop(0, '#fffdf6'); tg.addColorStop(0.52, '#fff6e6'); tg.addColorStop(0.8, '#f8ad62'); tg.addColorStop(1, '#e65c36');
      ctx.fillStyle = tg; ctx.strokeStyle = '#6a3a2a'; ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-11, 0);
      ctx.bezierCurveTo(-27, -42, -22, -len * 0.74, k * 5, -len);
      ctx.bezierCurveTo(22, -len * 0.74, 27, -42, 11, 0);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -12); ctx.quadraticCurveTo(k * 2, -len * 0.5, k * 4, -len * 0.86); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // 몸통 (앉은 여우)
    const bg = ctx.createLinearGradient(0, 24, 0, 104);
    bg.addColorStop(0, '#fffdf7'); bg.addColorStop(1, '#f6e7d2');
    ctx.fillStyle = bg; ctx.strokeStyle = '#6a3a2a'; ctx.lineWidth = 3;
    ell(ctx, 0, 52, 32, 38); ctx.fill(); ctx.stroke();
    // 앞발
    for (const s of [-1, 1]) { ctx.fillStyle = '#fffdf7'; ctx.strokeStyle = '#6a3a2a'; ctx.lineWidth = 2.6; ell(ctx, s * 13, 88, 9, 12); ctx.fill(); ctx.stroke(); }
    // 목도리
    ctx.fillStyle = '#d9482f'; ctx.strokeStyle = '#7a2414'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-24, 32); ctx.quadraticCurveTo(0, 44, 24, 32); ctx.lineTo(22, 40); ctx.quadraticCurveTo(0, 52, -22, 40); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd35e'; circle(ctx, 0, 44, 5.5); ctx.fill(); ctx.strokeStyle = '#8a5a10'; ctx.lineWidth = 1.6; circle(ctx, 0, 44, 5.5); ctx.stroke();

    // 귀
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#fffdf7'; ctx.strokeStyle = '#6a3a2a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(s * 12, -26); ctx.lineTo(s * 36, -58); ctx.lineTo(s * 34, -14); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f08a78';
      ctx.beginPath(); ctx.moveTo(s * 18, -26); ctx.lineTo(s * 32, -48); ctx.lineTo(s * 30, -18); ctx.closePath(); ctx.fill();
    }
    // 머리
    const hg = ctx.createLinearGradient(0, -34, 0, 34);
    hg.addColorStop(0, '#fffef9'); hg.addColorStop(1, '#f7e8d4');
    ctx.fillStyle = hg; ctx.strokeStyle = '#6a3a2a'; ctx.lineWidth = 3.2;
    ell(ctx, 0, 0, 35, 31); ctx.fill(); ctx.stroke();
    // 이마 홍점
    ctx.strokeStyle = '#d9482f'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-6, -22); ctx.lineTo(0, -14); ctx.lineTo(6, -22); ctx.moveTo(0, -24); ctx.lineTo(0, -14); ctx.stroke();
    // 눈
    const blink = (Math.sin(t * 0.9) > 0.96);
    for (const s of [-1, 1]) {
      if (blink) {
        ctx.strokeStyle = '#6a3a2a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(s * 15, -4, 6, 0.15, Math.PI - 0.15); ctx.stroke();
      } else {
        ctx.fillStyle = '#fffdf2'; ctx.strokeStyle = '#6a3a2a'; ctx.lineWidth = 2.2;
        ell(ctx, s * 15, -4, 8.5, 8.5); ctx.fill(); ctx.stroke();
        const ig = ctx.createRadialGradient(s * 15, -4, 1, s * 15, -4, 5.5);
        ig.addColorStop(0, '#ffe98a'); ig.addColorStop(1, '#e88a1a');
        ctx.fillStyle = ig; circle(ctx, s * 15, -4, 5.2); ctx.fill();
        ctx.fillStyle = '#2a140e'; ell(ctx, s * 15, -4, 1.7, 4.6); ctx.fill();
        ctx.fillStyle = '#fff'; circle(ctx, s * 15 + 2, -6.5, 1.5); ctx.fill();
      }
    }
    // 눈썹 홍미
    ctx.strokeStyle = '#d9482f'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-24, -14); ctx.lineTo(-10, -11); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(24, -14); ctx.lineTo(10, -11); ctx.stroke();
    // 볼
    ctx.fillStyle = 'rgba(240,120,110,.35)'; circle(ctx, -24, 8, 6.5); ctx.fill(); circle(ctx, 24, 8, 6.5); ctx.fill();
    // 코 · 입
    ctx.fillStyle = '#4a2a20'; ctx.beginPath(); ctx.moveTo(-3.6, 8); ctx.lineTo(3.6, 8); ctx.lineTo(0, 12.5); ctx.closePath(); ctx.fill();
    const mo = clamp(b.mouth || 0, 0, 1);
    if (mo > 0.5) {
      ctx.fillStyle = '#5a1a1a'; ctx.strokeStyle = '#6a3a2a'; ctx.lineWidth = 2.4;
      ell(ctx, 0, 18, 7 + mo * 5, 5 + mo * 4); ctx.fill(); ctx.stroke();
      bossGlow(ctx, 0, 19, 18 + mo * 8, 'rgba(255,214,120,' + (0.8 * mo) + ')', 'rgba(255,214,120,0)');
    } else {
      ctx.strokeStyle = '#6a3a2a'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 12.5); ctx.lineTo(0, 15); ctx.moveTo(-6, 16); ctx.quadraticCurveTo(-3, 19, 0, 15.5); ctx.quadraticCurveTo(3, 19, 6, 16); ctx.stroke();
    }
    // 수염
    ctx.strokeStyle = 'rgba(106,58,42,.6)'; ctx.lineWidth = 1.5;
    for (const s of [-1, 1]) { for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(s * 15, 12 + i * 2.5); ctx.lineTo(s * 34, 10 + i * 5); ctx.stroke(); } }

    // 떠도는 여우불
    const fx = 58, fy = -74 + Math.sin(t * 2.4) * 6;
    bossGlow(ctx, fx, fy, 24, 'rgba(120,170,255,.75)', 'rgba(120,170,255,0)');
    ctx.fillStyle = '#6f9cff'; ctx.beginPath(); ctx.moveTo(fx, fy - 14); ctx.quadraticCurveTo(fx + 10, fy - 2, fx + 6, fy + 6); ctx.quadraticCurveTo(fx, fy + 12, fx - 6, fy + 6); ctx.quadraticCurveTo(fx - 10, fy - 2, fx, fy - 14); ctx.fill();
    ctx.fillStyle = '#ffe38a'; ctx.beginPath(); ctx.moveTo(fx, fy - 6); ctx.quadraticCurveTo(fx + 5, fy + 1, fx, fy + 7); ctx.quadraticCurveTo(fx - 5, fy + 1, fx, fy - 6); ctx.fill();

    ctx.restore();
    hitFlashOverlay(ctx, b.x, b.y + 6 * sc, 128 * sc, b.hitFlash);
  }

  /* ============ 4장 겨울 · 설산 대산신 (빙룡) ============ */
  function drawBossWinter(ctx, b, t) {
    const sc = b.sc;
    const p2 = b.phase === 2;
    ctx.save(); ctx.translate(b.x, b.y); ctx.scale(sc, sc);
    const bob = Math.sin(t * 1.7) * 4;
    ctx.translate(0, bob);

    // 냉기 광휘
    bossGlow(ctx, 0, 0, 140, p2 ? 'rgba(255,150,120,.5)' : 'rgba(150,220,255,.76)', 'rgba(150,220,255,0)');
    if (p2) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(255,110,80,' + (0.35 + 0.2 * Math.sin(t * 6)) + ')'; ctx.lineWidth = 5;
      circle(ctx, 0, 0, 108 + Math.sin(t * 4) * 6); ctx.stroke();
      ctx.restore();
    }

    // 눈 덮인 산 관 (산신 후광)
    const mr = ctx.createLinearGradient(0, -100, 0, 20);
    mr.addColorStop(0, '#ffffff'); mr.addColorStop(1, '#9fd0ee');
    ctx.fillStyle = mr; ctx.strokeStyle = '#2a5f86'; ctx.lineWidth = 3.2; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-118, 40); ctx.lineTo(-86, -30); ctx.lineTo(-62, -78); ctx.lineTo(-38, -40); ctx.lineTo(0, -100); ctx.lineTo(36, -42); ctx.lineTo(66, -82); ctx.lineTo(92, -26); ctx.lineTo(118, 40); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(130,185,222,.5)';
    ctx.beginPath(); ctx.moveTo(-86, -30); ctx.lineTo(-62, -78); ctx.lineTo(-46, -48); ctx.lineTo(-70, -16); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(66, -82); ctx.lineTo(92, -26); ctx.lineTo(70, -10); ctx.lineTo(54, -48); ctx.closePath(); ctx.fill();

    // 얼음 결정 궤도
    for (let i = 0; i < 6; i++) {
      const a = t * 0.9 + i * TAU / 6;
      const rx = Math.cos(a) * 104, ry = Math.sin(a) * 30 - 6;
      ctx.save(); ctx.translate(rx, ry); ctx.rotate(a * 1.4);
      ctx.fillStyle = 'rgba(190,240,255,.9)'; ctx.strokeStyle = '#2f86b8'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(7, 0); ctx.lineTo(0, 12); ctx.lineTo(-7, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // 목/몸통 (구름처럼 이어지는 얼음 몸)
    const neckG = ctx.createLinearGradient(0, 42, 0, 110);
    neckG.addColorStop(0, '#e9f8ff'); neckG.addColorStop(1, '#7dbfe1');
    ctx.fillStyle = neckG; ctx.strokeStyle = '#1c4f6b'; ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-44, 40); ctx.quadraticCurveTo(-66, 74, -48, 96); ctx.quadraticCurveTo(0, 118, 48, 96); ctx.quadraticCurveTo(66, 74, 44, 40); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(70,140,180,.6)'; ctx.lineWidth = 2.6;
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(0, 52 + k * 16, 34 - k * 4, 0.35, Math.PI - 0.35); ctx.stroke(); }

    // 사슴뿔 (얼음)
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.strokeStyle = '#1c4f6b'; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(s * 18, -36); ctx.quadraticCurveTo(s * 34, -58, s * 28, -82); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 28, -58); ctx.lineTo(s * 48, -70); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 30, -72); ctx.lineTo(s * 14, -88); ctx.stroke();
      ctx.strokeStyle = '#fff3cf'; ctx.lineWidth = 6.4;
      ctx.beginPath(); ctx.moveTo(s * 18, -36); ctx.quadraticCurveTo(s * 34, -58, s * 28, -82); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 28, -58); ctx.lineTo(s * 48, -70); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 30, -72); ctx.lineTo(s * 14, -88); ctx.stroke();
    }

    // 머리
    const hg = ctx.createLinearGradient(0, -42, 0, 42);
    hg.addColorStop(0, '#f6fdff'); hg.addColorStop(0.55, '#c3e8f8'); hg.addColorStop(1, '#88c6e4');
    ctx.fillStyle = hg; ctx.strokeStyle = '#1c4f6b'; ctx.lineWidth = 3.6;
    ell(ctx, 0, -2, 48, 38); ctx.fill(); ctx.stroke();
    // 뺨 얼음 가시
    ctx.fillStyle = '#e8f8ff'; ctx.strokeStyle = '#1c4f6b'; ctx.lineWidth = 2.4;
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo(s * (40 - i * 3), 2 + i * 9); ctx.lineTo(s * (64 - i * 5), 6 + i * 12); ctx.lineTo(s * (40 - i * 3), 12 + i * 9); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    }
    // 주둥이
    ctx.fillStyle = '#e4f6ff'; ctx.strokeStyle = '#1c4f6b'; ctx.lineWidth = 2.8;
    ell(ctx, 0, 15, 24, 15); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1c4f6b'; circle(ctx, -7, 10, 2.3); ctx.fill(); circle(ctx, 7, 10, 2.3); ctx.fill();

    // 눈
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#fffdf2'; ctx.strokeStyle = '#1c4f6b'; ctx.lineWidth = 2.6;
      ell(ctx, s * 22, -9, 11, 10); ctx.fill(); ctx.stroke();
      const eyeC = p2 ? '#ff5a3c' : '#2ec8ff';
      ctx.save(); ctx.shadowColor = eyeC; ctx.shadowBlur = 14;
      ctx.fillStyle = eyeC; circle(ctx, s * 22, -9, 6.4); ctx.fill(); ctx.restore();
      ctx.fillStyle = '#0d2a3a'; ell(ctx, s * 22, -9, 2, 5.8); ctx.fill();
      ctx.fillStyle = '#fff'; circle(ctx, s * 22 + 2.3, -12, 1.8); ctx.fill();
    }
    ctx.strokeStyle = '#1c4f6b'; ctx.lineWidth = 5.8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-36, -25); ctx.lineTo(-10, -17); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(36, -25); ctx.lineTo(10, -17); ctx.stroke();

    // 수염
    for (const s of [-1, 1]) {
      ctx.strokeStyle = '#1c4f6b'; ctx.lineWidth = 4.6;
      ctx.beginPath(); ctx.moveTo(s * 22, 20); ctx.quadraticCurveTo(s * 54, 38, s * 66, 16); ctx.quadraticCurveTo(s * 70, 4, s * 60, 4); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(s * 22, 20); ctx.quadraticCurveTo(s * 54, 38, s * 66, 16); ctx.quadraticCurveTo(s * 70, 4, s * 60, 4); ctx.stroke();
    }

    // 아래턱 + 서리 입김
    const mo = clamp(b.mouth || 0, 0, 1);
    ctx.fillStyle = '#7fc4e4'; ctx.strokeStyle = '#1c4f6b'; ctx.lineWidth = 3;
    ell(ctx, 0, 32 + mo * 9, 22, 11); ctx.fill(); ctx.stroke();
    if (mo > 0.35) {
      bossGlow(ctx, 0, 25 + mo * 8, 24 + mo * 10, 'rgba(190,240,255,' + (0.72 * mo) + ')', 'rgba(190,240,255,0)');
      // 얼음 이빨
      ctx.fillStyle = '#f4fdff'; ctx.strokeStyle = '#1c4f6b'; ctx.lineWidth = 1.6;
      for (const sx of [-13, -4.5, 4.5, 13]) {
        ctx.beginPath(); ctx.moveTo(sx - 3.5, 21); ctx.lineTo(sx, 32 + mo * 4); ctx.lineTo(sx + 3.5, 21); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    }
    ctx.restore();
    hitFlashOverlay(ctx, b.x, b.y - 8 * sc, 126 * sc, b.hitFlash);
  }

  function drawBoss(ctx, si, b, t) {
    if (si === 0) drawBossSpring(ctx, b, t);
    else if (si === 1) drawBossSummer(ctx, b, t);
    else if (si === 2) drawBossAutumn(ctx, b, t);
    else drawBossWinter(ctx, b, t);
  }

  /* ---------------- 탄막 ---------------- */
  const BCOL = {
    petal: { a: '#ffc1d3', b: '#f0507f' },
    lantern: { a: '#fff0b8', b: '#f7a531' },
    bead: { a: '#c8faf6', b: '#22a8ba' },
    water: { a: '#d4fcfa', b: '#148ea6' },
    foxfire: { a: '#ffe8a8', b: '#6d8cff' },
    maple: { a: '#ffd58a', b: '#e8552a' },
    ice: { a: '#ecfbff', b: '#5fb4e4' },
    snow: { a: '#ffffff', b: '#7cc9ef' }
  };

  function drawBullet(ctx, b, t) {
    const x = b.x, y = b.y, r = b.r;
    if (b.type === 'danger') {
      ctx.save(); ctx.translate(x, y); ctx.rotate(b.rot + b.age * 1.6);
      const g = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 2.1);
      g.addColorStop(0, 'rgba(255,58,70,.6)'); g.addColorStop(0.55, 'rgba(255,58,70,.25)'); g.addColorStop(1, 'rgba(255,58,70,0)');
      ctx.fillStyle = g; circle(ctx, 0, 0, r * 2.1); ctx.fill();
      const spikes = 7;
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const rr = i % 2 === 0 ? r * 1.5 : r * 0.74;
        const a = i * Math.PI / spikes;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fillStyle = '#2a0610'; ctx.strokeStyle = '#ff3d4d'; ctx.lineWidth = 2.4; ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ff5260'; circle(ctx, 0, 0, r * 0.42); ctx.fill();
      ctx.fillStyle = '#1b0409'; circle(ctx, 0, 0, r * 0.2); ctx.fill();
      ctx.restore();
      return;
    }
    const col = BCOL[b.kind] || BCOL.petal;
    ctx.save(); ctx.translate(x, y);
    // 발광 후광
    const hg = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 2.4);
    hg.addColorStop(0, hexA(col.a, 0.62)); hg.addColorStop(0.5, hexA(col.b, 0.26)); hg.addColorStop(1, hexA(col.b, 0));
    ctx.fillStyle = hg; circle(ctx, 0, 0, r * 2.4); ctx.fill();

    ctx.save(); ctx.rotate(b.rot + b.age * 0.8);
    if (b.kind === 'petal') {
      const pg = ctx.createLinearGradient(-r, 0, r, 0); pg.addColorStop(0, col.a); pg.addColorStop(1, col.b);
      ctx.fillStyle = pg; ell(ctx, 0, 0, r * 1.28, r * 0.78); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-r * 0.7, 0); ctx.lineTo(r * 0.7, 0); ctx.stroke();
    } else if (b.kind === 'lantern') {
      const lg = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 1, 0, 0, r * 1.2); lg.addColorStop(0, '#fffbe2'); lg.addColorStop(0.6, '#ffd35e'); lg.addColorStop(1, '#f08a1c');
      ctx.fillStyle = lg; ell(ctx, 0, 0, r, r * 1.12); ctx.fill();
      ctx.strokeStyle = '#8a4a10'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-r * 0.5, -r * 1.2); ctx.lineTo(r * 0.5, -r * 1.2); ctx.moveTo(-r * 0.5, r * 1.2); ctx.lineTo(r * 0.5, r * 1.2); ctx.stroke();
    } else if (b.kind === 'bead') {
      const wg = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 1, 0, 0, r * 1.15); wg.addColorStop(0, '#ffffff'); wg.addColorStop(0.5, col.a); wg.addColorStop(1, col.b);
      ctx.fillStyle = wg; circle(ctx, 0, 0, r); ctx.fill();
    } else if (b.kind === 'water') {
      const wg = ctx.createRadialGradient(-r * 0.3, -r * 0.35, 2, 0, 0, r * 1.1); wg.addColorStop(0, '#ffffff'); wg.addColorStop(0.45, col.a); wg.addColorStop(1, col.b);
      ctx.fillStyle = wg; circle(ctx, 0, 0, r); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; circle(ctx, 0, 0, r * 0.7); ctx.stroke();
    } else if (b.kind === 'foxfire') {
      const fg = ctx.createRadialGradient(0, r * 0.2, 1, 0, 0, r * 1.5);
      fg.addColorStop(0, '#fff6cf'); fg.addColorStop(0.45, '#ffc95a'); fg.addColorStop(1, 'rgba(95,130,255,.15)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.7);
      ctx.quadraticCurveTo(r * 1.25, -r * 0.5, r * 0.95, r * 0.45);
      ctx.quadraticCurveTo(r * 0.5, r * 1.15, 0, r * 1.05);
      ctx.quadraticCurveTo(-r * 0.5, r * 1.15, -r * 0.95, r * 0.45);
      ctx.quadraticCurveTo(-r * 1.25, -r * 0.5, 0, -r * 1.7);
      ctx.fill();
      ctx.fillStyle = '#6f9cff'; ell(ctx, 0, r * 0.15, r * 0.62, r * 0.7); ctx.fill();
      ctx.fillStyle = '#fff3c4'; ell(ctx, 0, r * 0.25, r * 0.3, r * 0.42); ctx.fill();
    } else if (b.kind === 'maple') {
      ctx.fillStyle = col.a;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5;
        const rr = i % 2 === 0 ? r * 1.32 : r * 0.6;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = col.b; circle(ctx, 0, 0, r * 0.42); ctx.fill();
    } else if (b.kind === 'ice') {
      ctx.fillStyle = col.a; ctx.strokeStyle = '#3a9fd6'; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6; if (i === 0) ctx.moveTo(Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15); else ctx.lineTo(Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-r * 0.5, 0); ctx.lineTo(r * 0.5, 0); ctx.moveTo(0, -r * 0.5); ctx.lineTo(0, r * 0.5); ctx.stroke();
    } else { // snow
      ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; ctx.beginPath(); ctx.moveTo(Math.cos(a) * -r * 1.1, Math.sin(a) * -r * 1.1); ctx.lineTo(Math.cos(a) * r * 1.1, Math.sin(a) * r * 1.1); ctx.stroke(); }
      ctx.fillStyle = col.a; circle(ctx, 0, 0, r * 0.55); ctx.fill();
    }
    ctx.restore();

    // 흰 링(흡수 가능 표식) + 중심 반짝임
    ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.lineWidth = 2;
    circle(ctx, 0, 0, r * 0.76); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.92)'; circle(ctx, -r * 0.28, -r * 0.28, r * 0.18); ctx.fill();
    ctx.restore();
  }

  /* ---------------- 위험 예고선 (번개 · 고드름) ---------------- */
  function drawHazard(ctx, h, t, W, H) {
    if (h.kind === 'lightning') {
      const prog = clamp(h.t / h.tele, 0, 1);
      const active = h.t >= h.tele && h.t < h.tele + h.strike;
      ctx.save();
      if (!active) {
        const a = 0.25 + 0.35 * prog + Math.sin(t * 26) * 0.1;
        ctx.fillStyle = 'rgba(255,244,180,' + (0.16 + 0.24 * prog) + ')';
        ctx.fillRect(h.x - h.w / 2, 0, h.w, H);
        ctx.strokeStyle = 'rgba(255,214,80,' + a + ')'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 60;
        ctx.beginPath(); ctx.moveTo(h.x - h.w / 2, 0); ctx.lineTo(h.x - h.w / 2, H); ctx.moveTo(h.x + h.w / 2, 0); ctx.lineTo(h.x + h.w / 2, H); ctx.stroke();
        ctx.setLineDash([]);
        // 아래쪽 경고 삼각형
        ctx.fillStyle = 'rgba(255,180,40,' + (0.5 + 0.4 * prog) + ')';
        ctx.beginPath(); ctx.moveTo(h.x, H - 54); ctx.lineTo(h.x - 14, H - 30); ctx.lineTo(h.x + 14, H - 30); ctx.closePath(); ctx.fill();
      } else {
        const k = 1 - clamp((h.t - h.tele) / h.strike, 0, 1);
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(190,230,255,' + (0.55 * k) + ')'; ctx.fillRect(h.x - h.w * 0.9, 0, h.w * 1.8, H);
        ctx.fillStyle = 'rgba(255,255,255,' + (0.95 * k) + ')'; ctx.fillRect(h.x - h.w * 0.35, 0, h.w * 0.7, H);
        ctx.strokeStyle = 'rgba(255,255,255,' + k + ')'; ctx.lineWidth = 7; ctx.lineJoin = 'miter';
        ctx.beginPath();
        let yy = 0, side = 0;
        ctx.moveTo(h.x, 0);
        while (yy < H) {
          yy += 46; side ^= 1;
          const xx = h.x + (side ? 1 : -1) * (h.w * 0.34) * ((Math.floor(yy / 46) % 3) - 0.6);
          ctx.lineTo(xx, yy);
        }
        ctx.stroke();
      }
      ctx.restore();
    } else if (h.kind === 'icicle') {
      const prog = clamp(h.t / h.tele, 0, 1);
      const L = 1600;
      const ex = h.x + Math.cos(h.ang) * L, ey = h.y + Math.sin(h.ang) * L;
      ctx.save();
      const a = 0.25 + 0.45 * prog + Math.sin(t * 28) * 0.08;
      ctx.strokeStyle = 'rgba(120,210,255,' + a + ')'; ctx.lineWidth = 4 + prog * 4; ctx.setLineDash([14, 10]); ctx.lineDashOffset = -t * 120;
      ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.35 * prog) + ')'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.lineTo(ex, ey); ctx.stroke();
      // 화살촉
      ctx.fillStyle = 'rgba(150,225,255,' + (0.5 + 0.4 * prog) + ')';
      ctx.save(); ctx.translate(h.x + Math.cos(h.ang) * 300, h.y + Math.sin(h.ang) * 300); ctx.rotate(h.ang);
      ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-10, -11); ctx.lineTo(-10, 11); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.restore();
    }
  }

  /* ---------------- 궁극기 「천지 호령」 컷인 ---------------- */
  function drawUltCutin(ctx, W, H, e) {
    let a = 0;
    if (e < 0.14) a = e / 0.14; else if (e < 1.02) a = 1; else if (e < 1.46) a = 1 - (e - 1.02) / 0.44; else a = 0;
    if (a <= 0) return;
    const tall = H > W * 1.2;
    const cx = W / 2, cy = tall ? H * 0.355 : H * 0.44;

    ctx.save();
    // 금빛 세례
    const g = ctx.createRadialGradient(cx, cy, 20, cx, cy, Math.max(W, H) * 0.78);
    g.addColorStop(0, 'rgba(255,250,224,' + (0.94 * a) + ')');
    g.addColorStop(0.42, 'rgba(255,210,96,' + (0.66 * a) + ')');
    g.addColorStop(1, 'rgba(52,20,6,' + (0.62 * a) + ')');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // 먹물 · 금빛 방사 파편
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(e * 0.22);
    const RM = Math.max(W, H) * 1.1;
    for (let i = 0; i < 30; i++) {
      const ang = i * TAU / 30;
      ctx.fillStyle = i % 2 ? 'rgba(42,20,8,' + (0.38 * a) + ')' : 'rgba(255,243,196,' + (0.33 * a) + ')';
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(ang - 0.035) * RM, Math.sin(ang - 0.035) * RM);
      ctx.lineTo(Math.cos(ang + 0.085) * RM, Math.sin(ang + 0.085) * RM);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    // 충격파 링
    const rr = (e * 1.5) % 1;
    ctx.strokeStyle = 'rgba(255,251,225,' + (0.9 * a * (1 - rr)) + ')';
    ctx.lineWidth = 12 * (1 - rr) + 2;
    circle(ctx, cx, cy + 10, 70 + rr * Math.max(W, H) * 0.62); ctx.stroke();

    // 먹물 원 + 큰 호랑이 포효
    const sc = Math.min(W / 175, H / 300);
    const ringR = 128 * sc * 0.68;
    ctx.save(); ctx.globalAlpha = a;
    const cg2 = ctx.createRadialGradient(cx - ringR * 0.2, cy - ringR * 0.25, ringR * 0.1, cx, cy, ringR);
    cg2.addColorStop(0, '#fffdf5'); cg2.addColorStop(0.75, '#fff1d6'); cg2.addColorStop(1, '#ffd9a6');
    ctx.fillStyle = cg2; circle(ctx, cx, cy + 6, ringR); ctx.fill();
    ctx.strokeStyle = 'rgba(58,28,12,.92)'; ctx.lineWidth = Math.max(4, sc * 2.4); circle(ctx, cx, cy + 6, ringR); ctx.stroke();
    ctx.setLineDash([9 * sc * 0.5, 10 * sc * 0.5]); ctx.strokeStyle = 'rgba(201,146,46,.9)'; ctx.lineWidth = 2.4;
    circle(ctx, cx, cy + 6, ringR * 0.9); ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
    ctx.save(); ctx.globalAlpha = a;
    hitFlashFreeTiger(ctx, cx, cy + 8, sc);
    ctx.restore();

    // 붓글씨 「천지 호령」
    const fs = Math.min(W * 0.18, H * 0.145, 136);
    ctx.save(); ctx.globalAlpha = a;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 ' + fs + 'px "Noto Serif CJK KR", "Noto Serif KR", "Nanum Myeongjo", serif';
    if ('letterSpacing' in ctx) ctx.letterSpacing = (fs * 0.09) + 'px';
    const ty = tall ? H * 0.645 : H * 0.785;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#2a1408'; ctx.lineWidth = fs * 0.13;
    ctx.strokeText('천지 호령', cx, ty);
    ctx.strokeStyle = '#fff6da'; ctx.lineWidth = fs * 0.055; ctx.strokeText('천지 호령', cx, ty);
    const tg = ctx.createLinearGradient(0, ty - fs * 0.55, 0, ty + fs * 0.55);
    tg.addColorStop(0, '#fffbe0'); tg.addColorStop(0.45, '#ffe27a'); tg.addColorStop(1, '#f09a24');
    ctx.fillStyle = tg; ctx.fillText('천지 호령', cx, ty);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';

    const ss = Math.max(13, fs * 0.235);
    ctx.font = '800 ' + ss + 'px "Noto Sans CJK KR", "Noto Sans KR", sans-serif';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(42,20,8,.9)'; ctx.lineWidth = ss * 0.36;
    ctx.strokeText('虎 令 · 천지를 울리는 포효', cx, ty + fs * 0.68);
    ctx.fillStyle = '#fff4d2'; ctx.fillText('虎 令 · 천지를 울리는 포효', cx, ty + fs * 0.68);
    // 낙관
    const sealW = Math.max(40, fs * 0.46), sealX = Math.min(W - sealW - 16, cx + fs * 2.42), sealY = ty - fs * 0.80;
    ctx.fillStyle = '#d23a22'; ctx.strokeStyle = '#7c1c0e'; ctx.lineWidth = 3;
    roundRect(ctx, sealX, sealY, sealW, sealW, 9); ctx.fill(); ctx.stroke();
    const sf = sealW * 0.58;
    ctx.fillStyle = '#fff6e2'; ctx.font = '900 ' + sf + 'px "Noto Serif CJK KR", "Noto Serif KR", serif';
    ctx.fillText('虎', sealX + sealW / 2, sealY + sealW * 0.29);
    ctx.fillText('令', sealX + sealW / 2, sealY + sealW * 0.71);
    ctx.restore();
    ctx.restore();
  }

  function hitFlashFreeTiger(ctx, cx, cy, sc) {
    // 거대한 포효 호랑이 (먹빛 테두리 강조)
    ctx.save();
    ctx.fillStyle = 'rgba(58,28,12,.28)'; ell(ctx, cx, cy + 2, 44 * sc, 54 * sc); ctx.fill();
    ctx.restore();
    drawTiger(ctx, cx, cy, sc * 1.12, { t: 0.6, sq: 0.08, absorbing: true, roar: true, eyeGlow: true, mouthPulse: 0.6 + 0.4 * Math.sin(Date.now() / 40) });
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  /* ---------------- 타이틀 장면 (민화 엠블럼) ---------------- */
  function drawTitleScene(ctx, W, H, t, layout) {
    const cx = layout.cx, cy = layout.cy, R = layout.R;
    // 바탕 하늘
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#fff9ec'); sky.addColorStop(0.5, '#ffeede'); sky.addColorStop(1, '#ffdcc6');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

    // 멀리 산
    smoothHill(ctx, W, H, H * 0.70, 34, '#f7c7b8', 1.2, 0.8);
    smoothHill(ctx, W, H, H * 0.82, 30, '#f0a99a', 3.1, 0.65);
    smoothHill(ctx, W, H, H * 0.92, 20, '#e38f84', 5.0, 0.5);

    // 모서리 매화 가지
    plumBranch(ctx, -14, -8, Math.min(1.15, W / 850), 0.36, 0.9);
    plumBranch(ctx, W + 14, -4, Math.min(0.9, W / 1050), Math.PI - 0.42, 0.6);

    // 엠블럼 원
    ctx.save();
    circle(ctx, cx, cy, R); ctx.clip();
    const cg = ctx.createRadialGradient(cx - R * 0.25, cy - R * 0.3, R * 0.1, cx, cy, R * 1.15);
    cg.addColorStop(0, '#fffdf6'); cg.addColorStop(0.6, '#fff2dd'); cg.addColorStop(1, '#ffdcc2');
    ctx.fillStyle = cg; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    // 붉은 해
    const sunX = cx + R * 0.22, sunY = cy - R * 0.26, sunR = R * 0.46;
    const sg = ctx.createRadialGradient(sunX, sunY, sunR * 0.2, sunX, sunY, sunR * 1.9);
    sg.addColorStop(0, 'rgba(255,190,120,.55)'); sg.addColorStop(1, 'rgba(255,190,120,0)');
    ctx.fillStyle = sg; circle(ctx, sunX, sunY, sunR * 1.9); ctx.fill();
    ctx.fillStyle = '#e75a3c'; circle(ctx, sunX, sunY, sunR); ctx.fill();
    ctx.fillStyle = 'rgba(247,140,90,.55)'; circle(ctx, sunX + sunR * 0.25, sunY + sunR * 0.2, sunR * 0.5); ctx.fill();
    // 원 안 산
    smoothHill(ctx, W, H, cy + R * 0.40, R * 0.10, '#e8a78f', 1.8, 0.9, cy + R * 1.1);
    smoothHill(ctx, W, H, cy + R * 0.54, R * 0.08, '#d58377', 3.4, 0.85, cy + R * 1.1);
    // 원 안 매화
    plumBranch(ctx, cx - R * 0.98, cy - R * 0.52, R / 300, 0.2, 0.95);
    // 은은한 광선
    ctx.save(); ctx.translate(sunX, sunY);
    for (let i = 0; i < 12; i++) {
      ctx.save(); ctx.rotate(i * TAU / 12 + t * 0.05);
      ctx.fillStyle = 'rgba(255,238,200,.35)';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(sunR * 2.6, -sunR * 0.1); ctx.lineTo(sunR * 2.6, sunR * 0.1); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    ctx.restore();

    // 원 테두리
    ctx.save();
    ctx.strokeStyle = 'rgba(58,35,20,.16)'; ctx.lineWidth = 14; circle(ctx, cx, cy, R + 8); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(3, R * 0.018); circle(ctx, cx, cy, R); ctx.stroke();
    ctx.setLineDash([R * 0.02, R * 0.05]); ctx.strokeStyle = 'rgba(201,146,46,.85)'; ctx.lineWidth = Math.max(2, R * 0.01);
    circle(ctx, cx, cy, R * 0.90); ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();

    // 호랑이 (엠블럼 주인공)
    const tsc = R / 100;
    const ty = cy + R * 0.20;
    // 발 밑 풀밭 그림자
    ctx.save(); ctx.fillStyle = 'rgba(58,35,20,.14)'; ell(ctx, cx, ty + 46 * tsc, 42 * tsc, 9 * tsc); ctx.fill(); ctx.restore();
    drawTiger(ctx, cx, ty, tsc, { t: t, sq: Math.sin(t * 2.2) * 0.05, absorbing: false, lookX: 1.2, lookY: -2.4 });
    // 어깨 위/옆에 앉은 까치
    drawMagpie(ctx, cx + R * 0.52, cy - R * 0.42 + Math.sin(t * 2.4) * R * 0.02, R / 155, t, {});

    // 한지 질감
    hanjiOverlay(ctx, W, H, 0.6);
    // 비네트
    const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.4, W / 2, H / 2, Math.max(W, H) * 0.75);
    vg.addColorStop(0, 'rgba(120,80,40,0)'); vg.addColorStop(1, 'rgba(112,70,34,.18)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }

  window.HojakArt = {
    drawBackground, makeAmbient, drawAmbient, stepAmbient,
    drawTiger, drawMagpie, drawVortex, drawBoss, drawBullet, drawHazard,
    drawUltCutin, drawTitleScene, hanjiOverlay, blossom, mapleLeaf, roundRect
  };
})();
