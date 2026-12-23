/**
 * Studio-warm procedural Chill-Bounce Groove Engine for Jelly World:
 * - Original 98 BPM sunlit tropical / Desi-lo-fi-bounce pocket
 * - Soft kick, silky clap/snap, shuffled shaker, warm tabla-inspired hand-drum bounce
 * - Rubber-pluck bass, glassy electric-piano off-beat chords, catchy marimba/pluck hook
 * - Lush feedback delay send + master glue compressor so everything sounds warm & silky
 * - Harmonized interactive tap notes locked to the live chord progression
 * - Exposes a smooth real-time beat clock so every cartoon creature dances in tight sync
 */

export interface BeatState {
  playing: boolean;
  beatPulse: number;  // 0..1 smooth pulse on every quarter beat
  halfPulse: number;  // 0..1 subtle off-beat skank/bounce
  barBeat: number;    // 0..3 current beat in bar
  chordIdx: number;   // 0..3 current chord
  hype: number;       // 0..1 temporary fiesta energy boost
  bpm: number;
}

const BPM = 98;
const STEP_MS = (60 / BPM / 4) * 1000; // 16th-note grid

// Sunny, irresistible feel-good progression: Fmaj7 -> G6 -> Em7 -> Am9
const CHORDS = [
  { bass: 87.31, tones: [174.61, 220.0, 261.63, 329.63], scale: [349.23, 392.0, 440.0, 523.25, 659.25, 698.46, 783.99, 880.0] },
  { bass: 98.0, tones: [196.0, 246.94, 293.66, 329.63], scale: [392.0, 440.0, 493.88, 587.33, 659.25, 783.99, 880.0, 987.77] },
  { bass: 82.41, tones: [164.81, 196.0, 246.94, 293.66], scale: [329.63, 392.0, 440.0, 493.88, 587.33, 659.25, 783.99, 880.0] },
  { bass: 110.0, tones: [220.0, 261.63, 329.63, 392.0], scale: [329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0] }
];

// Playful original 4-bar marimba/kalimba-pluck melody hook (step 0..15, value = scale index or -1 rest)
const LEAD_HOOK: number[][] = [
  [4, -1, 4, 5, -1, 4, 2, -1, 3, -1, 2, -1, 0, -1, 2, -1],
  [4, -1, 5, -1, 6, 5, 4, -1, 2, -1, 4, -1, 5, -1, -1, -1],
  [4, -1, 4, 2, -1, 3, 4, -1, 5, -1, 4, 2, 0, -1, 2, -1],
  [3, -1, 4, 5, -1, 4, 2, -1, 0, -1, 2, 3, 2, -1, -1, -1]
];

// Syncopated rubber-pluck bass pattern (ratio relative to chord root: 1, 1.5 fifth, 2 octave, 0 rest)
const BASS_PATTERN = [1, 0, 0, 1, 0, 0, 1.5, 0, 2, 0, 0, 1.5, 1, 0, 1.5, 0];

// Warm tabla/dholak-inspired gentle bounce pattern (L = low ge, H = crisp na/tin, T = soft muted tap)
const HAND_DRUM = ['L', '', 'T', 'H', '', 'L', 'H', '', 'L', '', 'H', 'T', '', 'H', 'T', 'H'];

export class CalmAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private dryBus: GainNode | null = null;
  private delaySend: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private started = false;
  private step = 0;
  private bar = 0;
  private loopTimer: number | null = null;
  private lastBeatTime = 0;
  private lastHalfTime = 0;
  private hypeBars = 0;
  private lastPopAt = 0;

  unlock() {
    if (!this.ctx) {
      this.init();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.started && this.ctx && this.master) {
      this.started = true;
      this.master.gain.setTargetAtTime(0.42, this.ctx.currentTime, 0.25);
      this.startGroove();
    }
  }

  private muted = false;

  toggleMute() {
    if (!this.ctx || !this.master) return;
    this.muted = !this.muted;
    this.master.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.ctx.currentTime, 0.08);
  }

  suspend() {
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  resume() {
    if (this.started && this.ctx && this.ctx.state === 'suspended' && !this.muted) {
      this.ctx.resume().catch(() => {});
    }
  }

  getBeatState(): BeatState {
    if (!this.started || !this.ctx) {
      // Gentle visual idle heartbeat (~98 BPM) even before first user tap!
      const t = performance.now() / 1000;
      const beats = t * (BPM / 60);
      const frac = beats % 1;
      const hfrac = (beats + 0.5) % 1;
      return {
        playing: false,
        beatPulse: Math.pow(1 - frac, 3.2) * 0.45,
        halfPulse: Math.pow(1 - hfrac, 3.5) * 0.25,
        barBeat: Math.floor(beats) % 4,
        chordIdx: Math.floor(beats / 4) % 4,
        hype: 0,
        bpm: BPM
      };
    }

    const now = this.ctx.currentTime;
    const beatDur = 60 / BPM;
    const sinceBeat = Math.max(0, now - this.lastBeatTime);
    const sinceHalf = Math.max(0, now - this.lastHalfTime);
    const beatPulse = Math.max(0, 1 - sinceBeat / (beatDur * 0.72));
    const halfPulse = Math.max(0, 1 - sinceHalf / (beatDur * 0.48));
    return {
      playing: true,
      beatPulse: Math.pow(beatPulse, 2.2),
      halfPulse: Math.pow(halfPulse, 2.4),
      barBeat: Math.floor((this.step - 1 + 16) % 16 / 4),
      chordIdx: this.bar % 4,
      hype: this.hypeBars > 0 ? Math.min(1, this.hypeBars / 4) : 0,
      bpm: BPM
    };
  }

  private init() {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();

    // Master glue compressor -> destination (silky punch, zero clipping)
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 4;
    comp.attack.value = 0.008;
    comp.release.value = 0.16;
    comp.connect(this.ctx.destination);

    this.master = this.ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(comp);

    // Dry bus
    this.dryBus = this.ctx.createGain();
    this.dryBus.gain.value = 1;
    this.dryBus.connect(this.master);

    // Lush dotted-8th warm stereo-like echo delay send
    const delayTime = (60 / BPM) * 0.75;
    const delay = this.ctx.createDelay(1.0);
    delay.delayTime.value = delayTime;
    const fbFilter = this.ctx.createBiquadFilter();
    fbFilter.type = 'lowpass';
    fbFilter.frequency.value = 1850;
    const fbGain = this.ctx.createGain();
    fbGain.gain.value = 0.34;
    const wetGain = this.ctx.createGain();
    wetGain.gain.value = 0.32;

    this.delaySend = this.ctx.createGain();
    this.delaySend.gain.value = 1;
    this.delaySend.connect(delay);
    delay.connect(fbFilter);
    fbFilter.connect(fbGain);
    fbGain.connect(delay);
    fbFilter.connect(wetGain);
    wetGain.connect(this.master);

    // Pre-generate silky white noise buffer for hats/claps/shakers
    const sr = this.ctx.sampleRate;
    this.noiseBuf = this.ctx.createBuffer(1, Math.floor(sr * 0.4), sr);
    const data = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }

  private startGroove() {
    if (this.loopTimer !== null) return;
    const tick = () => {
      if (!this.ctx || this.ctx.state !== 'running') {
        this.loopTimer = window.setTimeout(tick, STEP_MS);
        return;
      }
      const isOdd16 = this.step % 2 === 1;
      const swingOffset = isOdd16 ? 0.016 : 0; // silky head-nodding swing pocket
      const t = this.ctx.currentTime + 0.02 + swingOffset;
      this.scheduleStep(this.step, this.bar, t);

      this.step++;
      if (this.step >= 16) {
        this.step = 0;
        this.bar++;
        if (this.hypeBars > 0) this.hypeBars--;
      }
      this.loopTimer = window.setTimeout(tick, STEP_MS);
    };
    tick();
  }

  private scheduleStep(step: number, bar: number, t: number) {
    const chord = CHORDS[bar % 4];
    const intro = bar === 0; // welcoming warm intro bar before full groove hits!

    // 1. Soft punchy Kick on 1, 2, 3, 4 (+ bouncy ghost kick on step 14!)
    if (step % 4 === 0 || (step === 14 && !intro)) {
      this.playKick(t, step % 4 === 0 ? (step === 0 ? 0.56 : 0.48) : 0.24);
      if (step % 4 === 0) this.lastBeatTime = t;
    }

    // Off-beat groove pulse
    if (step % 4 === 2) {
      this.lastHalfTime = t;
    }

    // 2. Silky layered Clap / Finger-Snap on beats 2 & 4
    if ((step === 4 || step === 12) && !intro) {
      this.playClap(t, 0.26);
    }

    // 3. Shuffling shaker / hi-hat pocket
    if (step % 2 === 0 || !intro) {
      const open = step === 6 || step === 14;
      this.playHat(t, open ? 0.095 : step % 4 === 2 ? 0.08 : 0.038, open);
    }

    // 4. Organic Tabla / Dholak-inspired gentle hand-drum bounce
    const hd = HAND_DRUM[step];
    if (hd && !intro) {
      this.playHandDrum(t, hd, this.hypeBars > 0 ? 1.15 : 0.92);
    }

    // 5. Bouncy rubber-pluck Bassline
    const bRatio = BASS_PATTERN[step];
    if (bRatio > 0) {
      this.playBass(t, chord.bass * bRatio, step % 4 === 0 ? 0.28 : 0.22);
    }

    // 6. Glassy electric-piano off-beat skank chords (pure sunny bounce!)
    if (step === 2 || step === 6 || step === 10 || step === 14) {
      this.playChordStab(t, chord.tones, intro ? 0.055 : 0.075);
    } else if (step === 0) {
      // Warm sustained pad cushion on downbeat
      this.playChordPad(t, chord.tones, 0.055);
    }

    // 7. Catchy tropical marimba/pluck melody hook!
    const melIdx = LEAD_HOOK[bar % 4][step];
    if (melIdx >= 0 && (!intro || step >= 8)) {
      const freq = chord.scale[melIdx % chord.scale.length];
      this.playLeadPluck(t, freq, this.hypeBars > 0 ? 0.115 : 0.088);
    }

    // 8. Fiesta sparkle arpeggio layer after double-tap!
    if (this.hypeBars > 0 && step % 2 === 0) {
      const arpFreq = chord.scale[(step / 2 + bar) % chord.scale.length] * 2;
      this.playSparkleArp(t, arpFreq, 0.042);
    }
  }

  private playKick(t: number, vol: number) {
    if (!this.ctx || !this.dryBus) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(142, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.095);
    osc.frequency.exponentialRampToValueAtTime(38, t + 0.22);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    osc.connect(g);
    g.connect(this.dryBus);
    osc.start(t);
    osc.stop(t + 0.27);
  }

  private playClap(t: number, vol: number) {
    if (!this.ctx || !this.dryBus || !this.noiseBuf || !this.delaySend) return;
    // Layered subtle hand-snap transients
    [0, 0.011].forEach((off, i) => {
      const src = this.ctx!.createBufferSource();
      src.buffer = this.noiseBuf!;
      const bp = this.ctx!.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = i === 0 ? 1850 : 2400;
      bp.Q.value = 1.4;
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.0001, t + off);
      g.gain.exponentialRampToValueAtTime(vol * (i === 0 ? 0.7 : 0.9), t + off + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + off + (i === 0 ? 0.05 : 0.13));
      src.connect(bp);
      bp.connect(g);
      g.connect(this.dryBus!);
      if (i === 1) {
        const s = this.ctx!.createGain();
        s.gain.value = 0.22;
        g.connect(s);
        s.connect(this.delaySend!);
      }
      src.start(t + off);
      src.stop(t + off + 0.16);
    });
  }

  private playHat(t: number, vol: number, open: boolean) {
    if (!this.ctx || !this.dryBus || !this.noiseBuf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = open ? 6200 : 7800;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (open ? 0.11 : 0.036));
    src.connect(hp);
    hp.connect(g);
    g.connect(this.dryBus);
    src.start(t);
    src.stop(t + (open ? 0.13 : 0.05));
  }

  private playHandDrum(t: number, kind: string, scale: number) {
    if (!this.ctx || !this.dryBus) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    if (kind === 'L') {
      // Warm tabla "ge" pitch-bent boom!
      osc.type = 'sine';
      osc.frequency.setValueAtTime(165, t);
      osc.frequency.exponentialRampToValueAtTime(220, t + 0.045);
      osc.frequency.exponentialRampToValueAtTime(125, t + 0.16);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.16 * scale, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
    } else if (kind === 'H') {
      // Crisp bright "na / tin" bell-skin knock
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, t);
      osc.frequency.exponentialRampToValueAtTime(325, t + 0.055);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.095 * scale, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    } else {
      // Soft muted pocket ghost tap
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(260, t);
      osc.frequency.exponentialRampToValueAtTime(190, t + 0.035);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.05 * scale, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    }
    osc.connect(g);
    g.connect(this.dryBus);
    osc.start(t);
    osc.stop(t + 0.22);
  }

  private playBass(t: number, freq: number, vol: number) {
    if (!this.ctx || !this.dryBus) return;
    const osc = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, t);
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(680, t);
    filt.frequency.exponentialRampToValueAtTime(180, t + 0.18);
    filt.Q.value = 3.2;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    osc.connect(filt);
    filt.connect(g);
    g.connect(this.dryBus);
    osc.start(t);
    osc.stop(t + 0.26);
  }

  private playChordStab(t: number, tones: number[], vol: number) {
    if (!this.ctx || !this.dryBus || !this.delaySend) return;
    tones.forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f * 2, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol * 0.42, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
      osc.connect(g);
      g.connect(this.dryBus!);
      const s = this.ctx!.createGain();
      s.gain.value = 0.28;
      g.connect(s);
      s.connect(this.delaySend!);
      osc.start(t);
      osc.stop(t + 0.22);
    });
  }

  private playChordPad(t: number, tones: number[], vol: number) {
    if (!this.ctx || !this.dryBus) return;
    const dur = (60 / BPM) * 4;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 620;
    filt.connect(this.dryBus);
    tones.forEach((f) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * 0.4, t + 0.25);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(filt);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    });
  }

  private playLeadPluck(t: number, freq: number, vol: number) {
    if (!this.ctx || !this.dryBus || !this.delaySend) return;
    const osc = this.ctx.createOscillator();
    const harmonic = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const hg = this.ctx.createGain();
    osc.type = 'triangle';
    harmonic.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    harmonic.frequency.setValueAtTime(freq * 2, t);
    hg.gain.value = 0.32;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    osc.connect(g);
    harmonic.connect(hg);
    hg.connect(g);
    g.connect(this.dryBus);
    const s = this.ctx.createGain();
    s.gain.value = 0.45;
    g.connect(s);
    s.connect(this.delaySend);
    osc.start(t);
    harmonic.start(t);
    osc.stop(t + 0.31);
    harmonic.stop(t + 0.31);
  }

  private playSparkleArp(t: number, freq: number, vol: number) {
    if (!this.ctx || !this.dryBus || !this.delaySend) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    osc.connect(g);
    g.connect(this.dryBus);
    g.connect(this.delaySend);
    osc.start(t);
    osc.stop(t + 0.25);
  }

  // ============================================================
  // HARMONIZED INTERACTIVE TAP & CUTE PET SFX
  // ============================================================

  playChime(normalizedY = 0.5) {
    if (!this.started || !this.ctx || !this.dryBus || !this.delaySend) return;
    const chord = CHORDS[this.bar % 4];
    const idx = Math.min(chord.scale.length - 1, Math.max(0, Math.floor((1 - normalizedY) * chord.scale.length)));
    const freq = chord.scale[idx];
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const over = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const og = this.ctx.createGain();
    osc.type = 'triangle';
    over.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    over.frequency.setValueAtTime(freq * 2, now);
    og.gain.value = 0.25;

    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.18, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);

    osc.connect(g);
    over.connect(og);
    og.connect(g);
    g.connect(this.dryBus);
    const s = this.ctx.createGain();
    s.gain.value = 0.52;
    g.connect(s);
    s.connect(this.delaySend);
    osc.start(now);
    over.start(now);
    osc.stop(now + 0.56);
    over.stop(now + 0.56);
  }

  playBloop(pitch = 1) {
    if (!this.started || !this.ctx || !this.dryBus) return;
    const now = this.ctx.currentTime;
    const chord = CHORDS[this.bar % 4];
    const base = chord.scale[Math.floor(Math.random() * 4)] * 0.72 * pitch;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.65, now + 0.07);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.14, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(g);
    g.connect(this.dryBus);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  playPop(pitch = 1) {
    if (!this.started || !this.ctx || !this.dryBus || !this.delaySend) return;
    const now = this.ctx.currentTime;
    if (now - this.lastPopAt < 0.04) return;
    this.lastPopAt = now;
    const chord = CHORDS[this.bar % 4];
    const target = chord.scale[4 + Math.floor(Math.random() * 4)] * Math.max(0.8, Math.min(1.25, pitch));
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(target * 0.55, now);
    osc.frequency.exponentialRampToValueAtTime(target, now + 0.042);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.14, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc.connect(g);
    g.connect(this.dryBus);
    const s = this.ctx.createGain();
    s.gain.value = 0.35;
    g.connect(s);
    s.connect(this.delaySend);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  playChomp() {
    if (!this.started || !this.ctx || !this.dryBus) return;
    const now = this.ctx.currentTime;
    [0, 0.088, 0.176].forEach((off, i) => {
      const t = now + off;
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      const base = 320 + i * 75;
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * 1.48, t + 0.045);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.11, t + 0.009);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.078);
      osc.connect(g);
      g.connect(this.dryBus!);
      osc.start(t);
      osc.stop(t + 0.09);
    });
  }

  playBloomChord() {
    if (!this.started || !this.ctx || !this.dryBus || !this.delaySend) return;
    this.hypeBars = 8; // Trigger sparkling hype dance groove for 8 bars!
    const chord = CHORDS[this.bar % 4];
    chord.scale.slice(0, 6).forEach((freq, i) => {
      const now = this.ctx!.currentTime + i * 0.048;
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.095, now + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
      osc.connect(g);
      g.connect(this.dryBus!);
      g.connect(this.delaySend!);
      osc.start(now);
      osc.stop(now + 1.25);
    });
  }

  playSneeze() {
    if (!this.started || !this.ctx || !this.dryBus) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(840, now);
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.11);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.11, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(g);
    g.connect(this.dryBus);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  playGiggle() {
    if (!this.started || !this.ctx || !this.dryBus || !this.delaySend) return;
    const chord = CHORDS[this.bar % 4];
    const now = this.ctx.currentTime;
    [2, 4, 5].forEach((idx, i) => {
      const t = now + i * 0.068;
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      const f = chord.scale[idx];
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.14, t + 0.04);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.095, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      osc.connect(g);
      g.connect(this.dryBus!);
      g.connect(this.delaySend!);
      osc.start(t);
      osc.stop(t + 0.13);
    });
  }

  playPeekaboo() {
    if (!this.started || !this.ctx || !this.dryBus || !this.delaySend) return;
    const now = this.ctx.currentTime;
    const chord = CHORDS[this.bar % 4];
    // Hilarious rising comic "BWOOP!" peek-a-boo surprise chord
    const f0 = chord.scale[1];
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f0 * 0.55, now);
    osc.frequency.exponentialRampToValueAtTime(f0 * 1.9, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(f0 * 1.5, now + 0.22);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.18, now + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    osc.connect(g);
    g.connect(this.dryBus);
    g.connect(this.delaySend);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  playBoing() {
    if (!this.started || !this.ctx || !this.dryBus) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.28);
    // Rubbery jelly trampoline vibrato wobble!
    lfo.frequency.value = 18;
    lfoGain.gain.value = 45;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.18, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
    osc.connect(g);
    g.connect(this.dryBus);
    lfo.start(now);
    osc.start(now);
    lfo.stop(now + 0.4);
    osc.stop(now + 0.4);
  }

  playWhistle() {
    if (!this.started || !this.ctx || !this.dryBus || !this.delaySend) return;
    const now = this.ctx.currentTime;
    const chord = CHORDS[this.bar % 4];
    [4, 6].forEach((idx, i) => {
      const t = now + i * 0.11;
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      const f = chord.scale[idx];
      osc.frequency.setValueAtTime(f * 0.92, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.15, t + 0.09);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.1, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(g);
      g.connect(this.dryBus!);
      g.connect(this.delaySend!);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  playCombo(level = 1) {
    if (!this.started || !this.ctx || !this.dryBus || !this.delaySend) return;
    const now = this.ctx.currentTime;
    const chord = CHORDS[this.bar % 4];
    const idx = Math.min(chord.scale.length - 1, Math.max(0, level));
    const freq = chord.scale[idx];
    const osc = this.ctx.createOscillator();
    const over = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    over.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    over.frequency.setValueAtTime(freq * 1.5, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.17, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    osc.connect(g);
    over.connect(g);
    g.connect(this.dryBus);
    g.connect(this.delaySend);
    osc.start(now);
    over.start(now);
    osc.stop(now + 0.36);
    over.stop(now + 0.36);
  }
}
