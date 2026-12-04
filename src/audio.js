// Procedural Retro Horror & Drunk Rage Audio Engine (Web Audio API)

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.volume = 0.75;
    this.ambientGain = null;
    this.opGain = null;
    this.staticGain = null;
    this.staticFilter = null;
    this.lastHeartbeat = 0;
    this.lastWhisper = 0;
    this.opStep = 0;
    this.lastOpBeat = 0;
    this.initialized = false;
  }

  init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        try { this.ctx.resume(); } catch {}
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    if (this.ctx.state === 'suspended') {
      try { this.ctx.resume(); } catch {}
    }

    // iOS Safari unlock: play a 1-sample silent buffer inside user gesture
    try {
      const silent = this.ctx.createBuffer(1, 1, 22050);
      const src = this.ctx.createBufferSource();
      src.buffer = silent;
      src.connect(this.ctx.destination);
      src.start(0);
    } catch {}
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 18;
    comp.ratio.value = 6;
    comp.attack.value = 0.005;
    comp.release.value = 0.18;

    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : this.volume;
    this.master.connect(comp);
    comp.connect(this.ctx.destination);

    this._setupAmbient();
    this.initialized = true;
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.master && !this.muted) {
      this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) {
      this.master.gain.setTargetAtTime(m ? 0 : this.volume, this.ctx.currentTime, 0.04);
    }
  }

  _noiseBuffer(duration = 1.0) {
    const len = Math.floor(this.ctx.sampleRate * duration);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  _setupAmbient() {
    const now = this.ctx.currentTime;
    // Deep haunted drone
    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.value = 0.14;
    this.ambientGain.connect(this.master);

    const freqs = [46.25, 48.1, 69.3];
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx === 2 ? 'triangle' : 'sawtooth';
      osc.frequency.value = f;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 150 + idx * 45;

      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = 0.11 + idx * 0.07;
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 40;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start(now);

      osc.connect(filter);
      filter.connect(this.ambientGain);
      osc.start(now);
    });

    // Proximity static / ghostly hiss layer
    const noiseSrc = this.ctx.createBufferSource();
    noiseSrc.buffer = this._noiseBuffer(2.0);
    noiseSrc.loop = true;

    this.staticFilter = this.ctx.createBiquadFilter();
    this.staticFilter.type = 'bandpass';
    this.staticFilter.frequency.value = 1800;
    this.staticFilter.Q.value = 2.5;

    this.staticGain = this.ctx.createGain();
    this.staticGain.gain.value = 0.0;

    noiseSrc.connect(this.staticFilter);
    this.staticFilter.connect(this.staticGain);
    this.staticGain.connect(this.master);
    noiseSrc.start(now);
  }

  updateAtmosphere(nearestGhostDist, isOverpower, drunkLevel, timeSec) {
    if (!this.initialized || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    // Proximity static & heartbeat when ghost is close (and not OP)
    const danger = Math.max(0, Math.min(1, (6.5 - nearestGhostDist) / 5.5));
    const staticTarget = isOverpower ? 0.01 : danger * danger * 0.14;
    this.staticGain.gain.setTargetAtTime(staticTarget, now, 0.08);
    this.staticFilter.frequency.setTargetAtTime(1200 + danger * 2200, now, 0.1);

    // Ambient drone dips during OP rage
    this.ambientGain.gain.setTargetAtTime(isOverpower ? 0.06 : 0.14 + danger * 0.06, now, 0.15);

    // Heartbeat when scared/sober near ghost
    if (!isOverpower && danger > 0.25) {
      const interval = Math.max(0.32, 0.95 - danger * 0.58);
      if (timeSec - this.lastHeartbeat > interval) {
        this.lastHeartbeat = timeSec;
        this._playHeartbeat(0.16 + danger * 0.28);
      }
    }

    // Overpower driving retro synth-bass pulse!
    if (isOverpower) {
      const beatInterval = 0.22;
      if (timeSec - this.lastOpBeat >= beatInterval) {
        this.lastOpBeat = timeSec;
        const notes = [55, 55, 65.4, 55, 73.4, 65.4, 55, 82.4];
        const freq = notes[this.opStep % notes.length];
        this.opStep++;
        this._playOpBass(freq);
      }
    }

    // Occasional creepy distant whisper
    if (!isOverpower && drunkLevel < 0.5 && timeSec - this.lastWhisper > 9 + Math.random() * 8) {
      this.lastWhisper = timeSec;
      if (Math.random() < 0.65) this.playCreepyWhisper();
    }
  }

  _playHeartbeat(vol) {
    const now = this.ctx.currentTime;
    [0, 0.14].forEach((offset, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(i === 0 ? 78 : 64, now + offset);
      osc.frequency.exponentialRampToValueAtTime(32, now + offset + 0.12);
      g.gain.setValueAtTime(vol * (i === 0 ? 1 : 0.7), now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.14);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now + offset);
      osc.stop(now + offset + 0.15);
    });
  }

  _playOpBass(freq) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620, now);
    filter.frequency.exponentialRampToValueAtTime(140, now + 0.18);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  playFootstep(fast = false) {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(0.09);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = fast ? 420 : 280;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(now);
  }

  playCreepyWhisper() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(0.9);
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 9;
    f.frequency.setValueAtTime(750, now);
    f.frequency.linearRampToValueAtTime(1400, now + 0.45);
    f.frequency.linearRampToValueAtTime(520, now + 0.9);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.09, now + 0.25);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(now);
  }

  playDoorCreak() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.linearRampToValueAtTime(215, now + 0.16);
    osc.frequency.linearRampToValueAtTime(118, now + 0.36);
    f.type = 'bandpass';
    f.frequency.value = 600;
    f.Q.value = 4;
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(f);
    f.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  playPickupBottle() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    [920, 1280].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      g.gain.setValueAtTime(0.18, now + i * 0.055);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.14);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.15);
    });
  }

  playDrink(isOverpowerTrigger = false) {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    // Glug-glug-glug bubbles
    [0, 0.1, 0.2].forEach((t, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220 + i * 45, now + t);
      osc.frequency.exponentialRampToValueAtTime(480 + i * 50, now + t + 0.075);
      g.gain.setValueAtTime(0.24, now + t);
      g.gain.exponentialRampToValueAtTime(0.001, now + t + 0.085);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now + t);
      osc.stop(now + t + 0.09);
    });

    if (isOverpowerTrigger) {
      // Powerup roar chord!
      [110, 165, 220, 330].forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f * 0.8, now + 0.25);
        osc.frequency.exponentialRampToValueAtTime(f, now + 0.55);
        g.gain.setValueAtTime(0.14, now + 0.25);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
        osc.connect(g);
        g.connect(this.master);
        osc.start(now + 0.25);
        osc.stop(now + 0.92);
      });
    }
  }

  playHiccup() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(460, now + 0.06);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.12);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  playSwing(heavy = false) {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(0.18);
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(heavy ? 520 : 880, now);
    f.frequency.exponentialRampToValueAtTime(180, now + 0.16);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(heavy ? 0.3 : 0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(now);
  }

  playWeakHit() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.09);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playGhostSmash(kill = false) {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;

    // Deep crunch punch
    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(kill ? 185 : 150, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.22);
    og.gain.setValueAtTime(0.42, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(og);
    og.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.25);

    // Glass/ectoplasm shatter burst!
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(kill ? 0.45 : 0.2);
    const f = this.ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 1400;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(kill ? 0.36 : 0.2, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + (kill ? 0.44 : 0.18));
    src.connect(f);
    f.connect(ng);
    ng.connect(this.master);
    src.start(now);

    if (kill) {
      // Crystal shards + ghost death wail descending
      [1900, 2650, 3400, 4100].forEach((freq, idx) => {
        const sOsc = this.ctx.createOscillator();
        const sg = this.ctx.createGain();
        sOsc.type = 'triangle';
        sOsc.frequency.setValueAtTime(freq + Math.random() * 400, now + idx * 0.028);
        sg.gain.setValueAtTime(0.13, now + idx * 0.028);
        sg.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.028 + 0.14);
        sOsc.connect(sg);
        sg.connect(this.master);
        sOsc.start(now + idx * 0.028);
        sOsc.stop(now + idx * 0.028 + 0.15);
      });

      const wail = this.ctx.createOscillator();
      const wg = this.ctx.createGain();
      wail.type = 'sawtooth';
      wail.frequency.setValueAtTime(680, now);
      wail.frequency.exponentialRampToValueAtTime(85, now + 0.48);
      wg.gain.setValueAtTime(0.18, now);
      wg.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      wail.connect(wg);
      wg.connect(this.master);
      wail.start(now);
      wail.stop(now + 0.52);
    }
  }

  playGhostScreech() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const car = this.ctx.createOscillator();
    const mod = this.ctx.createOscillator();
    const modG = this.ctx.createGain();
    const g = this.ctx.createGain();
    car.type = 'sawtooth';
    car.frequency.setValueAtTime(520, now);
    car.frequency.linearRampToValueAtTime(980, now + 0.12);
    car.frequency.exponentialRampToValueAtTime(240, now + 0.45);
    mod.frequency.value = 46;
    modG.gain.value = 260;
    mod.connect(modG);
    modG.connect(car.frequency);

    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    car.connect(g);
    g.connect(this.master);
    mod.start(now);
    car.start(now);
    mod.stop(now + 0.5);
    car.stop(now + 0.5);
  }

  playPlayerHurt() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.25);
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.27);
  }

  playLevelClear() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    [220, 277.18, 329.63, 440, 554.37].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.1);
      g.gain.setValueAtTime(0.2, now + i * 0.1);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.35);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now + i * 0.1);
      osc.stop(now + i * 0.1 + 0.36);
    });
  }

  playGameOver() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    [220, 196, 174.6, 110].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now + i * 0.22);
      g.gain.setValueAtTime(0.18, now + i * 0.22);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.22 + 0.45);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now + i * 0.22);
      osc.stop(now + i * 0.22 + 0.48);
    });
  }

  playBladeSlash() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(0.14);
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(2400, now);
    f.frequency.exponentialRampToValueAtTime(650, now + 0.13);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.26, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(now);
  }

  playGunshot(weaponId) {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const dur = weaponId === 'shotgun' || weaponId === 'sniper' ? 0.32 : weaponId === 'smg' ? 0.1 : 0.18;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(dur);

    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(weaponId === 'sniper' ? 3200 : weaponId === 'shotgun' ? 2200 : 2800, now);
    f.frequency.exponentialRampToValueAtTime(180, now + dur);

    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(weaponId === 'smg' ? 0.24 : 0.38, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(f);
    f.connect(ng);
    ng.connect(this.master);
    src.start(now);

    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = weaponId === 'sniper' ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(weaponId === 'shotgun' ? 130 : weaponId === 'sniper' ? 240 : 185, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + dur * 0.75);
    og.gain.setValueAtTime(weaponId === 'smg' ? 0.22 : 0.35, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.8);
    osc.connect(og);
    og.connect(this.master);
    osc.start(now);
    osc.stop(now + dur * 0.82);
  }

  playEmptyClick() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(950, now);
    g.gain.setValueAtTime(0.1, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  playAmmoPickup() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    [520, 780].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(f, now + i * 0.045);
      g.gain.setValueAtTime(0.1, now + i * 0.045);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.08);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now + i * 0.045);
      osc.stop(now + i * 0.045 + 0.09);
    });
  }

  playDropWeapon() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.12);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  playSecretFound() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    [392, 493.88, 587.33, 783.99].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.09);
      g.gain.setValueAtTime(0.2, now + i * 0.09);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.35);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.36);
    });
  }

  playRelicPickup(rarity) {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = rarity === 'legendary'
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
      : rarity === 'epic'
      ? [440, 554.37, 659.25, 880]
      : [440, 587.33, 740];
    notes.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.065);
      g.gain.setValueAtTime(0.18, now + i * 0.065);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.28);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now + i * 0.065);
      osc.stop(now + i * 0.065 + 0.3);
    });
  }

  playHealPickup() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.06);
      g.gain.setValueAtTime(0.16, now + i * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.22);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.24);
    });
  }

  playTypeBlip() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(340 + Math.random() * 90, now);
    g.gain.setValueAtTime(0.04, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.032);
  }
}
