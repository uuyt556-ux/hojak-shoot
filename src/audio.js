/* =========================================================
   호작탄 — Web Audio 합성 사운드 엔진 (외부 파일 0)
   장구·북·가야금 궁상각치우(宮商角徵羽) 5음계 기반
   ========================================================= */
(function () {
  'use strict';

  // 궁(宮) C · 상(商) D · 각(角) E · 치(徵) G · 우(羽) A — 3옥타브
  const PENTA = [
    261.63, 293.66, 329.63, 392.00, 440.00,
    523.25, 587.33, 659.25, 783.99, 880.00,
    1046.50, 1174.66, 1318.51, 1567.98, 1760.00
  ];
  const BGM_PATTERNS = [
    [0, 2, 4, 3, 2, -1, 4, -1, 5, 4, 2, 3, 4, 2, 0, -1, 0, 2, 4, 5, 7, 5, 4, -1, 2, 4, 5, 4, 3, 2, 0, -1],
    [2, 4, 5, 4, 7, -1, 5, 4, 2, 3, 4, -1, 5, 7, 8, 7, 5, 4, 2, -1, 4, 5, 7, 5, 4, 2, 3, 2, 0, -1, 2, -1],
    [4, 5, 7, 8, 7, 5, 4, 3, 2, -1, 4, 5, 7, -1, 8, 7, 5, 4, 5, 3, 2, 3, 4, 5, 7, 8, 7, 5, 4, 2, 0, -1],
    [0, 3, 4, 3, 2, -1, 0, -1, 3, 4, 5, 4, 3, 2, 0, -1, 5, 7, 8, 7, 5, 4, 3, -1, 4, 5, 3, 2, 0, -1, -1, -1]
  ];

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.muted = false;
      this.noiseBuf = null;
      this._lastAbsorb = 0;
      this._lastTick = 0;
      this.bgmOn = false;
      this.bgmT = 0;
      this.bgmStep = 0;
    }

    init() {
      if (this.ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.6;
        this.master.connect(this.ctx.destination);
        // white noise buffer (2s)
        const len = this.ctx.sampleRate * 2;
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        // soft-clip curve for growl
        this.curve = new Float32Array(256);
        for (let i = 0; i < 256; i++) {
          const x = (i / 128) - 1;
          this.curve[i] = Math.tanh(x * 2.4);
        }
      } catch (e) {
        this.ctx = null;
      }
    }

    resume() {
      if (this.ctx && this.ctx.state === 'suspended') {
        try { this.ctx.resume(); } catch (e) { /* noop */ }
      }
    }

    setMuted(m) {
      this.muted = !!m;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.6, this.ctx.currentTime, 0.03);
      }
    }

    toggle() { this.setMuted(!this.muted); return this.muted; }

    _now() { return this.ctx ? this.ctx.currentTime : 0; }
    _ok() { return !!this.ctx && !this.muted; }

    /* ---------- 기본 음색 ---------- */
    _tone(type, f0, f1, t, dur, vol, dest, curve) {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(Math.max(20, f0), t);
      if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + Math.min(0.012, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(dest || this.master);
      if (curve) {
        const ws = this.ctx.createWaveShaper(); ws.curve = curve;
        g.disconnect(); g.connect(ws); ws.connect(dest || this.master);
      }
      o.start(t); o.stop(t + dur + 0.06);
      return o;
    }

    _noise(t, dur, vol, freq, q, type, sweepTo) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = true;
      const f = this.ctx.createBiquadFilter();
      f.type = type || 'bandpass';
      f.frequency.setValueAtTime(freq, t);
      if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
      f.Q.value = q || 1;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + Math.min(0.015, dur * 0.2));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(g); g.connect(this.master);
      src.start(t, Math.random()); src.stop(t + dur + 0.05);
    }

    // 가야금(개량) 플럭: 살짝 눌렀다 푸는 피치 벤드 + 배음
    pluck(freq, dur, vol, when, dest) {
      if (!this._ok()) return;
      const t = this._now() + (when || 0);
      const o1 = this.ctx.createOscillator(); o1.type = 'triangle';
      o1.frequency.setValueAtTime(freq * 1.035, t);
      o1.frequency.exponentialRampToValueAtTime(freq, t + 0.085);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3600;
      o1.connect(lp); lp.connect(g); g.connect(dest || this.master);
      o1.start(t); o1.stop(t + dur + 0.05);

      const o2 = this.ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = freq * 2.004;
      const g2 = this.ctx.createGain();
      g2.gain.setValueAtTime(0.0001, t);
      g2.gain.linearRampToValueAtTime(vol * 0.28, t + 0.005);
      g2.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.55);
      o2.connect(g2); g2.connect(dest || this.master);
      o2.start(t); o2.stop(t + dur + 0.05);

      // 손끝 마찰
      this._noise(t, 0.035, vol * 0.35, 2600, 1.4, 'bandpass');
    }

    // 장구/북: 궁편(저음) + 북편(피막)
    janggu(vol, when, pitch) {
      if (!this._ok()) return;
      const t = this._now() + (when || 0);
      const p = pitch || 1;
      this._tone('sine', 150 * p, 52 * p, t, 0.2, 0.55 * vol);
      this._noise(t, 0.085, 0.28 * vol, 720 * p, 0.9, 'bandpass');
      this._noise(t, 0.03, 0.16 * vol, 2400, 1.2, 'highpass');
    }

    gong(freq, dur, vol, when) {
      if (!this._ok()) return;
      const t = this._now() + (when || 0);
      const partials = [1, 2.02, 2.94, 4.07, 5.31, 6.6];
      const amps = [1, 0.5, 0.36, 0.22, 0.13, 0.08];
      for (let i = 0; i < partials.length; i++) {
        const o = this.ctx.createOscillator(); o.type = 'sine';
        o.frequency.setValueAtTime(freq * partials[i] * (1 + (Math.random() - 0.5) * 0.004), t);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol * amps[i], t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur / (1 + i * 0.45));
        o.connect(g); g.connect(this.master);
        o.start(t); o.stop(t + dur + 0.1);
      }
      this._noise(t, 0.12, vol * 0.25, 1800, 0.8, 'bandpass');
    }

    /* ---------- UI ---------- */
    click() {
      if (!this._ok()) return;
      const t = this._now();
      this._noise(t, 0.045, 0.22, 1500, 2.2, 'bandpass');
      this._tone('sine', 660, 560, t, 0.06, 0.12);
    }

    startChime() {
      if (!this._ok()) return;
      this.pluck(PENTA[4], 0.5, 0.2, 0);
      this.pluck(PENTA[6], 0.5, 0.18, 0.08);
      this.pluck(PENTA[8], 0.7, 0.2, 0.16);
      this.janggu(0.55, 0.16);
    }

    cutin() {
      if (!this._ok()) return;
      this.pluck(PENTA[7], 0.55, 0.2, 0);
      this.pluck(PENTA[10], 0.75, 0.19, 0.09);
      this.janggu(0.5, 0.04);
      this.gong(392, 1.1, 0.1, 0.02);
    }

    /* ---------- 전투 ---------- */
    absorbNote(n) {
      if (!this._ok()) return;
      const t = this._now();
      if (t - this._lastAbsorb < 0.028) return;
      this._lastAbsorb = t;
      const idx = Math.min(PENTA.length - 1, Math.max(0, (n - 1) % 15));
      const f = PENTA[idx];
      // 흡수: 낮게 시작해 빨려 들어가는 듯이 살짝 상승
      const t0 = t;
      const o = this.ctx.createOscillator(); o.type = 'triangle';
      o.frequency.setValueAtTime(f * 0.72, t0);
      o.frequency.exponentialRampToValueAtTime(f * 1.02, t0 + 0.07);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.15, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
      o.connect(g); g.connect(this.master);
      o.start(t0); o.stop(t0 + 0.26);
      this._noise(t0, 0.09, 0.05, 500, 1.2, 'bandpass', 2200);
    }

    emptyTap() {
      if (!this._ok()) return;
      this._noise(this._now(), 0.09, 0.1, 900, 1.4, 'bandpass', 420);
    }

    reflectSound(n) {
      if (!this._ok()) return;
      const t = this._now();
      const heavy = Math.min(1, n / 8);
      // 휘익 — 바람 가르는 소리
      this._noise(t, 0.28, 0.3, 520, 1.1, 'bandpass', 3200);
      // 화음 (가야금)
      const root = PENTA[n >= 8 ? 7 : 5];
      this.pluck(root, 0.55, 0.2, 0);
      this.pluck(root * 1.5, 0.5, 0.16, 0.02);
      this.pluck(root * 2, 0.62, 0.14, 0.04);
      this.pluck(root * 3, 0.45, 0.08, 0.07);
      this.janggu(0.6 + heavy * 0.4, 0.01);
      // 청록빛 파열
      this._tone('sine', 1300, 2600, t, 0.16, 0.08 + heavy * 0.04);
    }

    chirp() {
      if (!this._ok()) return;
      const t = this._now();
      this._tone('sine', 1900, 2700, t, 0.07, 0.07);
      this._tone('sine', 2300, 3100, t + 0.075, 0.08, 0.07);
    }

    hitTick() {
      if (!this._ok()) return;
      const t = this._now();
      if (t - this._lastTick < 0.045) return;
      this._lastTick = t;
      this._tone('triangle', 980 + Math.random() * 120, 620, t, 0.08, 0.07);
    }

    hitSound() {
      if (!this._ok()) return;
      const t = this._now();
      this.janggu(1.0, 0, 0.72);
      this._tone('sawtooth', 240, 70, t, 0.38, 0.22);
      this._noise(t, 0.22, 0.26, 380, 0.8, 'lowpass');
    }

    ultRoar() {
      if (!this._ok()) return;
      const t = this._now();
      // 1) 호랑이 포효 — 톱니파 + 저역 통과 + 소프트 클립
      const o = this.ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(96, t);
      o.frequency.exponentialRampToValueAtTime(52, t + 0.95);
      const lfo = this.ctx.createOscillator(); lfo.frequency.value = 27;
      const lfoG = this.ctx.createGain(); lfoG.gain.value = 14;
      lfo.connect(lfoG); lfoG.connect(o.frequency);
      const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass';
      lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(320, t + 1.0);
      const ws = this.ctx.createWaveShaper(); ws.curve = this.curve;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.5, t + 0.05);
      g.gain.setValueAtTime(0.5, t + 0.55);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.25);
      o.connect(lp); lp.connect(ws); ws.connect(g); g.connect(this.master);
      o.start(t); o.stop(t + 1.3); lfo.start(t); lfo.stop(t + 1.3);

      // 2) 대북·징
      this._tone('sine', 70, 36, t, 0.85, 0.6);
      this.gong(98, 2.8, 0.42, 0.02);

      // 3) 궁상각치우 초고속 상행
      for (let i = 0; i < 10; i++) {
        this.pluck(PENTA[i], 0.42, 0.14, 0.06 + i * 0.045);
      }

      // 4) 폭풍 소용돌이
      this._noise(t, 0.5, 0.34, 260, 0.7, 'lowpass', 2400);
      this._noise(t + 0.3, 0.8, 0.2, 3000, 1.0, 'bandpass', 400);
      this._tone('sine', 600, 1900, t + 0.1, 0.5, 0.09);
    }

    phase2() {
      if (!this._ok()) return;
      const t = this._now();
      this.gong(110, 2.0, 0.36, 0);
      this._tone('sawtooth', 70, 110, t, 0.7, 0.26, null, this.curve);
      this._noise(t, 0.7, 0.28, 300, 0.8, 'bandpass', 2600);
      this.janggu(1, 0.1, 0.8);
    }

    bossDown() {
      if (!this._ok()) return;
      const t = this._now();
      this.gong(147, 2.4, 0.42, 0);
      this._noise(t, 0.5, 0.3, 900, 0.8, 'lowpass', 200);
      this.janggu(1, 0.02, 0.8);
      for (let i = 0; i < 6; i++) this.pluck(PENTA[10 - i], 0.5, 0.14, 0.12 + i * 0.07);
      this._tone('sine', 1800, 3400, t + 0.05, 0.25, 0.09);
    }

    victory() {
      if (!this._ok()) return;
      const seq = [5, 7, 8, 10, 12, 13, 14, 13, 12, 10, 12, 14];
      for (let i = 0; i < seq.length; i++) {
        this.pluck(PENTA[seq[i]], 0.65, 0.2, 0.05 + i * 0.09);
      }
      this.gong(196, 3.0, 0.34, 0.05);
      for (let i = 0; i < 4; i++) this.janggu(0.7, 0.1 + i * 0.16, 1 - i * 0.06);
      this.pluck(PENTA[5], 1.6, 0.18, 1.1);
      this.pluck(PENTA[8], 1.6, 0.16, 1.1);
      this.pluck(PENTA[10], 1.6, 0.16, 1.1);
      this.pluck(PENTA[13], 1.6, 0.14, 1.12);
    }

    gameOver() {
      if (!this._ok()) return;
      const seq = [8, 7, 5, 4, 2, 0];
      for (let i = 0; i < seq.length; i++) {
        this.pluck(PENTA[seq[i]], 0.8, 0.19, i * 0.17);
      }
      this.janggu(0.9, 0.1, 0.7);
      this.gong(98, 2.4, 0.3, 0.35);
    }

    /* ---------- 배경음 (가야금 잔가락 + 장구) ---------- */
    startBgm() { this.bgmOn = true; this.bgmT = 0.3; this.bgmStep = 0; }
    stopBgm() { this.bgmOn = false; }

    bgmTick(dt, stageIdx) {
      if (!this._ok() || !this.bgmOn) return;
      this.bgmT -= dt;
      if (this.bgmT > 0) return;
      this.bgmT = 0.27;
      const step = this.bgmStep++;
      const pat = BGM_PATTERNS[stageIdx % BGM_PATTERNS.length];
      const n = pat[step % pat.length];
      if (n >= 0) {
        this.pluck(PENTA[Math.min(PENTA.length - 1, n + 5)], 0.42, 0.045, 0);
      }
      if (step % 4 === 0) this.janggu(0.22, 0, 0.9);
      if (step % 4 === 2) this._tone('sine', 130.8, 130.8, this._now(), 0.5, 0.035);
      if (step % 16 === 14) this.gong(392, 1.4, 0.05, 0);
    }
  }

  window.HojakSound = new SoundEngine();
})();
