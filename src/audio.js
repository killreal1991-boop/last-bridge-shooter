// Procedural Web Audio API sound manager (no external audio files required)

export class SoundManager {
  constructor(muted = false) {
    this._muted = Boolean(muted);
    this._ctx = null;
    this._masterGain = null;
    this._noiseBuffer = null;
    this._lastPlay = Object.create(null);
    this._gestureBound = false;
    this._bindGestureUnlock();
  }

  _bindGestureUnlock() {
    if (this._gestureBound || typeof window === 'undefined') return;
    this._gestureBound = true;
    const onGesture = () => {
      this.unlock();
      if (this._ctx && this._ctx.state === 'running') {
        window.removeEventListener('pointerdown', onGesture, true);
        window.removeEventListener('touchstart', onGesture, true);
        window.removeEventListener('keydown', onGesture, true);
      }
    };
    window.addEventListener('pointerdown', onGesture, { capture: true, passive: true });
    window.addEventListener('touchstart', onGesture, { capture: true, passive: true });
    window.addEventListener('keydown', onGesture, { capture: true, passive: true });
  }

  unlock() {
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      if (!this._ctx) {
        this._ctx = new AudioCtx();

        const compressor = this._ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-16, this._ctx.currentTime);
        compressor.knee.setValueAtTime(18, this._ctx.currentTime);
        compressor.ratio.setValueAtTime(6, this._ctx.currentTime);
        compressor.attack.setValueAtTime(0.003, this._ctx.currentTime);
        compressor.release.setValueAtTime(0.12, this._ctx.currentTime);

        this._masterGain = this._ctx.createGain();
        this._masterGain.gain.setValueAtTime(this._muted ? 0 : 0.75, this._ctx.currentTime);

        this._masterGain.connect(compressor);
        compressor.connect(this._ctx.destination);

        this._noiseBuffer = this._createNoiseBuffer(this._ctx, 1.0);
      }

      if (this._ctx.state === 'suspended' || this._ctx.state === 'interrupted') {
        const res = this._ctx.resume?.();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      }
    } catch {
      // Ignore audio initialization failures in restricted environments
    }
  }

  setMuted(val) {
    this._muted = Boolean(val);
    if (this._ctx && this._masterGain) {
      try {
        const now = this._ctx.currentTime;
        this._masterGain.gain.cancelScheduledValues(now);
        this._masterGain.gain.setValueAtTime(this._muted ? 0 : 0.75, now);
      } catch {
        // Ignore WebAudio state errors
      }
    }
  }

  isMuted() {
    return this._muted;
  }

  _ready(key, throttleMs) {
    if (this._muted) return false;
    if (!this._ctx) {
      this.unlock();
    }
    if (!this._ctx || this._ctx.state !== 'running') return false;

    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prev = this._lastPlay[key] || 0;
    if (nowMs - prev < throttleMs) return false;
    this._lastPlay[key] = nowMs;
    return true;
  }

  _createNoiseBuffer(ctx, durationSec) {
    const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  _playNoiseBurst({
    startTime,
    duration,
    gain = 0.2,
    filterType = 'bandpass',
    freqStart = 1200,
    freqEnd = 400,
    q = 1.0,
  }) {
    if (!this._ctx || !this._masterGain || !this._noiseBuffer) return;
    try {
      const ctx = this._ctx;
      const src = ctx.createBufferSource();
      src.buffer = this._noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.Q.setValueAtTime(q, startTime);
      filter.frequency.setValueAtTime(Math.max(40, freqStart), startTime);
      if (freqEnd !== freqStart) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), startTime + duration);
      }

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(gain, startTime + Math.min(0.006, duration * 0.2));
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      src.connect(filter);
      filter.connect(env);
      env.connect(this._masterGain);

      const maxOffset = Math.max(0, this._noiseBuffer.duration - duration - 0.01);
      const offset = maxOffset > 0 ? Math.random() * maxOffset : 0;
      src.start(startTime, offset, duration + 0.01);
    } catch {
      // Ignore transient WebAudio errors in mobile WebView
    }
  }

  _playTone({
    startTime,
    duration,
    type = 'sine',
    freqStart = 440,
    freqEnd = 440,
    gain = 0.15,
    attack = 0.005,
  }) {
    if (!this._ctx || !this._masterGain) return;
    try {
      const ctx = this._ctx;
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freqStart), startTime);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), startTime + duration);
      }

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(gain, startTime + Math.min(attack, duration * 0.35));
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(env);
      env.connect(this._masterGain);

      osc.start(startTime);
      osc.stop(startTime + duration + 0.015);
    } catch {
      // Ignore transient WebAudio errors in mobile WebView
    }
  }

  playShot(weaponId = 'pistol') {
    const id = String(weaponId || 'pistol').toLowerCase();
    const throttleMap = {
      pistol: 55,
      smg: 48,
      shotgun: 65,
      minigun: 45,
      laser: 52,
    };
    const throttle = throttleMap[id] ?? 55;
    if (!this._ready('shot', throttle)) return;

    const now = this._ctx.currentTime;
    const jitter = 0.94 + Math.random() * 0.12;

    switch (id) {
      case 'smg': {
        this._playTone({
          startTime: now,
          duration: 0.048,
          type: 'triangle',
          freqStart: 420 * jitter,
          freqEnd: 115,
          gain: 0.11,
          attack: 0.002,
        });
        this._playNoiseBurst({
          startTime: now,
          duration: 0.04,
          gain: 0.11,
          filterType: 'bandpass',
          freqStart: 2400 * jitter,
          freqEnd: 900,
          q: 1.4,
        });
        break;
      }
      case 'shotgun': {
        this._playTone({
          startTime: now,
          duration: 0.13,
          type: 'sine',
          freqStart: 165 * jitter,
          freqEnd: 42,
          gain: 0.24,
          attack: 0.003,
        });
        this._playNoiseBurst({
          startTime: now,
          duration: 0.12,
          gain: 0.22,
          filterType: 'lowpass',
          freqStart: 1800 * jitter,
          freqEnd: 280,
          q: 0.8,
        });
        break;
      }
      case 'minigun': {
        this._playTone({
          startTime: now,
          duration: 0.042,
          type: 'sawtooth',
          freqStart: 240 * jitter,
          freqEnd: 85,
          gain: 0.085,
          attack: 0.002,
        });
        this._playNoiseBurst({
          startTime: now,
          duration: 0.036,
          gain: 0.1,
          filterType: 'bandpass',
          freqStart: 1600 * jitter,
          freqEnd: 700,
          q: 1.8,
        });
        break;
      }
      case 'laser': {
        this._playTone({
          startTime: now,
          duration: 0.085,
          type: 'sawtooth',
          freqStart: 1350 * jitter,
          freqEnd: 280,
          gain: 0.09,
          attack: 0.002,
        });
        this._playTone({
          startTime: now,
          duration: 0.075,
          type: 'sine',
          freqStart: 1950 * jitter,
          freqEnd: 480,
          gain: 0.075,
          attack: 0.002,
        });
        break;
      }
      case 'pistol':
      default: {
        this._playTone({
          startTime: now,
          duration: 0.065,
          type: 'triangle',
          freqStart: 320 * jitter,
          freqEnd: 90,
          gain: 0.14,
          attack: 0.002,
        });
        this._playNoiseBurst({
          startTime: now,
          duration: 0.055,
          gain: 0.13,
          filterType: 'bandpass',
          freqStart: 1900 * jitter,
          freqEnd: 650,
          q: 1.1,
        });
        break;
      }
    }
  }

  playGateTick(isPositive = true) {
    if (!this._ready('gateTick', 42)) return;
    const now = this._ctx.currentTime;
    const base = isPositive ? 880 : 520;
    const jitter = 0.97 + Math.random() * 0.06;

    this._playTone({
      startTime: now,
      duration: 0.045,
      type: 'sine',
      freqStart: base * jitter,
      freqEnd: (isPositive ? base * 1.25 : base * 0.9) * jitter,
      gain: 0.09,
      attack: 0.002,
    });
  }

  playGateFlip() {
    if (!this._ready('gateFlip', 120)) return;
    const now = this._ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    notes.forEach((freq, idx) => {
      const t = now + (idx < 2 ? 0 : 0.075);
      this._playTone({
        startTime: t,
        duration: 0.19,
        type: 'triangle',
        freqStart: freq,
        freqEnd: freq * 1.01,
        gain: 0.11,
        attack: 0.005,
      });
    });
  }

  playGatePass(isPositive = true, comboStep = 0) {
    if (!this._ready('gatePass', 90)) return;
    const now = this._ctx.currentTime;

    if (isPositive) {
      const pitchMult = comboStep > 1 ? Math.min(1.45, 1 + (comboStep - 1) * 0.035) : 1;
      const chord = [523.25, 659.25, 783.99];
      chord.forEach((freq, idx) => {
        const f = freq * pitchMult;
        this._playTone({
          startTime: now + idx * 0.032,
          duration: 0.22,
          type: 'triangle',
          freqStart: f,
          freqEnd: f,
          gain: 0.12,
          attack: 0.006,
        });
      });
    } else {
      this._playTone({
        startTime: now,
        duration: 0.22,
        type: 'sawtooth',
        freqStart: 220,
        freqEnd: 98,
        gain: 0.14,
        attack: 0.008,
      });
      this._playTone({
        startTime: now + 0.05,
        duration: 0.2,
        type: 'triangle',
        freqStart: 165,
        freqEnd: 74,
        gain: 0.14,
        attack: 0.008,
      });
    }
  }

  playHit() {
    if (!this._ready('hit', 50)) return;
    const now = this._ctx.currentTime;
    const jitter = 0.92 + Math.random() * 0.16;

    this._playTone({
      startTime: now,
      duration: 0.035,
      type: 'sine',
      freqStart: 280 * jitter,
      freqEnd: 110,
      gain: 0.08,
      attack: 0.002,
    });
    this._playNoiseBurst({
      startTime: now,
      duration: 0.025,
      gain: 0.055,
      filterType: 'highpass',
      freqStart: 1800,
      freqEnd: 1200,
      q: 0.7,
    });
  }

  playExplode() {
    if (!this._ready('explode', 70)) return;
    const now = this._ctx.currentTime;

    // Sub-bass punch
    this._playTone({
      startTime: now,
      duration: 0.34,
      type: 'sine',
      freqStart: 130,
      freqEnd: 32,
      gain: 0.34,
      attack: 0.005,
    });
    // Low-mid rumble
    this._playTone({
      startTime: now,
      duration: 0.24,
      type: 'triangle',
      freqStart: 88,
      freqEnd: 28,
      gain: 0.2,
      attack: 0.006,
    });
    // Filtered blast noise
    this._playNoiseBurst({
      startTime: now,
      duration: 0.36,
      gain: 0.3,
      filterType: 'lowpass',
      freqStart: 1400,
      freqEnd: 140,
      q: 0.9,
    });
  }

  playBiplane() {
    if (!this._ready('biplane', 300)) return;
    if (!this._ctx || !this._masterGain) return;
    try {
      const ctx = this._ctx;
      const now = ctx.currentTime;

      // Propeller buzz with amplitude modulation (flyby)
      const propOsc = ctx.createOscillator();
      propOsc.type = 'sawtooth';
      propOsc.frequency.setValueAtTime(78, now);
      propOsc.frequency.linearRampToValueAtTime(104, now + 0.32);
      propOsc.frequency.linearRampToValueAtTime(68, now + 0.8);

      const propFilter = ctx.createBiquadFilter();
      propFilter.type = 'lowpass';
      propFilter.frequency.setValueAtTime(420, now);

      const lfo = ctx.createOscillator();
      lfo.frequency.setValueAtTime(22, now);
      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(0.055, now);

      const propGain = ctx.createGain();
      propGain.gain.setValueAtTime(0.001, now);
      propGain.gain.linearRampToValueAtTime(0.14, now + 0.22);
      propGain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

      lfo.connect(lfoGain);
      lfoGain.connect(propGain.gain);
      propOsc.connect(propFilter);
      propFilter.connect(propGain);
      propGain.connect(this._masterGain);

      propOsc.start(now);
      lfo.start(now);
      propOsc.stop(now + 0.88);
      lfo.stop(now + 0.88);

      // Falling bomb whistle
      this._playTone({
        startTime: now + 0.18,
        duration: 0.38,
        type: 'sine',
        freqStart: 920,
        freqEnd: 260,
        gain: 0.09,
        attack: 0.02,
      });
    } catch {
      // Ignore transient WebAudio errors in mobile WebView
    }
  }

  playUpgrade() {
    if (!this._ready('upgrade', 120)) return;
    const now = this._ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5]; // C5 E5 G5 C6 E6
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.05;
      this._playTone({
        startTime: t,
        duration: 0.18,
        type: 'triangle',
        freqStart: freq,
        freqEnd: freq * 1.005,
        gain: 0.13,
        attack: 0.005,
      });
    });
  }

  playVictory() {
    if (!this._ready('victory', 500)) return;
    const now = this._ctx.currentTime;
    const melody = [
      { f: 523.25, t: 0.0, d: 0.14 },
      { f: 659.25, t: 0.12, d: 0.14 },
      { f: 783.99, t: 0.24, d: 0.14 },
      { f: 1046.5, t: 0.38, d: 0.48 },
    ];
    melody.forEach((n) => {
      this._playTone({
        startTime: now + n.t,
        duration: n.d,
        type: 'triangle',
        freqStart: n.f,
        freqEnd: n.f,
        gain: 0.16,
        attack: 0.008,
      });
      this._playTone({
        startTime: now + n.t,
        duration: n.d,
        type: 'sine',
        freqStart: n.f * 0.5,
        freqEnd: n.f * 0.5,
        gain: 0.09,
        attack: 0.01,
      });
    });
  }

  playDefeat() {
    if (!this._ready('defeat', 500)) return;
    const now = this._ctx.currentTime;
    const notes = [
      { f: 349.23, t: 0.0, d: 0.18 },
      { f: 311.13, t: 0.16, d: 0.18 },
      { f: 261.63, t: 0.32, d: 0.38 },
    ];
    notes.forEach((n) => {
      this._playTone({
        startTime: now + n.t,
        duration: n.d,
        type: 'sawtooth',
        freqStart: n.f,
        freqEnd: n.f * 0.94,
        gain: 0.12,
        attack: 0.01,
      });
    });
  }
}
