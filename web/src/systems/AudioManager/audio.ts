/**
 * Synthesised ambience and effects (WebAudio, no files): wind, birdsong, a distant temple
 * bell, footsteps and the creak of the old teak door. The audio context is created on the
 * first user gesture, as browsers require.
 */
class AudioManager {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private ambience!: GainNode;
  private indoorFilter!: BiquadFilterNode;
  private noise!: AudioBuffer;
  private birdTimer: number | null = null;
  private bellTimer: number | null = null;
  private enabled = true;
  private outdoor = 1;
  private stepToggle = false;

  /** Call from a click/tap handler. Safe to call repeatedly. */
  unlock() {
    if (!this.ctx) {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.build();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  get ready() {
    return Boolean(this.ctx);
  }

  setEnabled(on: boolean) {
    this.enabled = on;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setTargetAtTime(on ? 0.9 : 0, t, 0.25);
  }

  /** 1 = out on the street, 0 = deep inside the house. */
  setOutdoor(amount: number) {
    if (!this.ctx || Math.abs(amount - this.outdoor) < 0.02) return;
    this.outdoor = amount;
    const t = this.ctx.currentTime;
    this.indoorFilter.frequency.setTargetAtTime(500 + amount * 7000, t, 0.6);
    this.ambience.gain.setTargetAtTime(0.35 + amount * 0.65, t, 0.6);
  }

  private build() {
    const ctx = this.ctx!;
    this.master = ctx.createGain();
    this.master.gain.value = this.enabled ? 0.9 : 0;
    this.master.connect(ctx.destination);

    this.indoorFilter = ctx.createBiquadFilter();
    this.indoorFilter.type = 'lowpass';
    this.indoorFilter.frequency.value = 7500;
    this.ambience = ctx.createGain();
    this.ambience.gain.value = 1;
    this.ambience.connect(this.indoorFilter).connect(this.master);

    // 4 s of noise, reused by every effect.
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02; // brown noise
      d[i] = last * 3.2;
    }

    // Wind: brown noise through a slowly swept band-pass.
    const wind = ctx.createBufferSource();
    wind.buffer = this.noise;
    wind.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'lowpass';
    band.frequency.value = 520;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.16;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.08;
    lfo.connect(lfoGain).connect(windGain.gain);
    const lfo2 = ctx.createOscillator();
    lfo2.frequency.value = 0.045;
    const lfo2Gain = ctx.createGain();
    lfo2Gain.gain.value = 220;
    lfo2.connect(lfo2Gain).connect(band.frequency);
    wind.connect(band).connect(windGain).connect(this.ambience);
    wind.start();
    lfo.start();
    lfo2.start();

    this.scheduleBirds();
    this.scheduleBell(9000);
  }

  private scheduleBirds() {
    const next = () => {
      if (this.ctx && this.enabled) this.birdPhrase();
      this.birdTimer = window.setTimeout(next, 1400 + Math.random() * 4800);
    };
    this.birdTimer = window.setTimeout(next, 800);
  }

  private birdPhrase() {
    const ctx = this.ctx!;
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.random() * 1.6 - 0.8;
    pan.connect(this.ambience);
    const kind = Math.random();
    const notes = kind < 0.4 ? 3 + Math.floor(Math.random() * 4) : 1 + Math.floor(Math.random() * 2);
    let t = ctx.currentTime + 0.02;
    const base = 2200 + Math.random() * 1800;
    for (let i = 0; i < notes; i++) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      const dur = kind < 0.4 ? 0.07 + Math.random() * 0.05 : 0.18 + Math.random() * 0.12;
      const f0 = base * (kind < 0.4 ? 1 + i * 0.04 : 1);
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(f0 * (kind < 0.4 ? 1.35 : 0.7), t + dur);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.045, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      o.connect(g).connect(pan);
      o.start(t);
      o.stop(t + dur + 0.02);
      t += dur + 0.04 + Math.random() * 0.06;
    }
  }

  private scheduleBell(delay: number) {
    this.bellTimer = window.setTimeout(() => {
      if (this.ctx && this.enabled) this.bell();
      this.scheduleBell(35000 + Math.random() * 40000);
    }, delay);
  }

  /** A far-off temple bell: inharmonic partials with a long decay. */
  private bell() {
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const out = ctx.createGain();
    out.gain.value = 0.05;
    out.connect(this.ambience);
    for (const [ratio, amp, decay] of [[1, 1, 5], [2.76, 0.5, 3], [5.4, 0.25, 1.6], [8.9, 0.12, 0.8]] as const) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 392 * ratio;
      g.gain.setValueAtTime(amp, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      o.connect(g).connect(out);
      o.start(t);
      o.stop(t + decay);
    }
  }

  private noiseBurst(at: number, dur: number, filterType: BiquadFilterType, freq: number, gain: number, q = 1) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = filterType;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(gain, at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0005, at + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(at, Math.random() * 3);
    src.stop(at + dur + 0.05);
  }

  /** Soft footstep; brighter on tiles than on the earthen street. */
  footstep(surface: 'earth' | 'tile') {
    if (!this.ctx || !this.enabled) return;
    this.stepToggle = !this.stepToggle;
    const t = this.ctx.currentTime;
    const pitch = this.stepToggle ? 1 : 0.88;
    if (surface === 'earth') this.noiseBurst(t, 0.13, 'bandpass', 380 * pitch, 0.18, 0.9);
    else {
      this.noiseBurst(t, 0.07, 'bandpass', 900 * pitch, 0.12, 1.4);
      this.noiseBurst(t, 0.1, 'lowpass', 260 * pitch, 0.12);
    }
  }

  /** Latch, long creak of the hinges, then the leaves settling against the wall. */
  doorOpen() {
    if (!this.ctx || !this.enabled) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    this.noiseBurst(t, 0.05, 'highpass', 2400, 0.25);
    this.noiseBurst(t + 0.06, 0.08, 'bandpass', 1200, 0.2, 3);
    for (const [start, len, f0] of [[0.25, 1.5, 115], [0.4, 1.3, 162]] as const) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f0, t + start);
      o.frequency.linearRampToValueAtTime(f0 * 1.25, t + start + len * 0.4);
      o.frequency.linearRampToValueAtTime(f0 * 0.85, t + start + len);
      const wobble = ctx.createOscillator();
      wobble.frequency.value = 17;
      const wg = ctx.createGain();
      wg.gain.value = f0 * 0.09;
      wobble.connect(wg).connect(o.frequency);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 900;
      bp.Q.value = 6;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t + start);
      g.gain.linearRampToValueAtTime(0.06, t + start + 0.2);
      g.gain.setValueAtTime(0.05, t + start + len * 0.7);
      g.gain.exponentialRampToValueAtTime(0.0005, t + start + len);
      o.connect(bp).connect(g).connect(this.master);
      o.start(t + start);
      wobble.start(t + start);
      o.stop(t + start + len + 0.05);
      wobble.stop(t + start + len + 0.05);
    }
    // Heavy wooden thud as the leaves come to rest.
    const thudAt = t + 2.05;
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(90, thudAt);
    o.frequency.exponentialRampToValueAtTime(45, thudAt + 0.3);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.35, thudAt);
    g.gain.exponentialRampToValueAtTime(0.001, thudAt + 0.4);
    o.connect(g).connect(this.master);
    o.start(thudAt);
    o.stop(thudAt + 0.45);
    this.noiseBurst(thudAt, 0.2, 'lowpass', 500, 0.25);
  }

  /** Small brass "tink" for confirmations (add to cart, wishlist). */
  chime() {
    if (!this.ctx || !this.enabled) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    for (const [f, a] of [[1568, 0.05], [2349, 0.03]] as const) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = f;
      g.gain.setValueAtTime(a, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      o.connect(g).connect(this.master);
      o.start(t);
      o.stop(t + 0.95);
    }
  }

  dispose() {
    if (this.birdTimer) clearTimeout(this.birdTimer);
    if (this.bellTimer) clearTimeout(this.bellTimer);
    void this.ctx?.close();
    this.ctx = null;
  }
}

export const audio = new AudioManager();
