import { Score, type Mood } from './score';

export interface BeatState {
  playing: boolean;
  beatPulse: number;  // 0..1 smooth pulse on every quarter beat
  halfPulse: number;  // 0..1 subtle off-beat skank/bounce
  barBeat: number;    // 0..3 current beat in bar
  chordIdx: number;   // 0..3 current chord
  hype: number;       // 0..1 temporary fiesta energy boost
  bpm: number;
}

const BPM = 120;

const CHORDS = [
  { bass: 87.31, tones: [174.61, 220.0, 261.63, 329.63], scale: [349.23, 392.0, 440.0, 523.25, 659.25, 698.46, 783.99, 880.0] },
  { bass: 98.0, tones: [196.0, 246.94, 293.66, 329.63], scale: [392.0, 440.0, 493.88, 587.33, 659.25, 783.99, 880.0, 987.77] },
  { bass: 82.41, tones: [164.81, 196.0, 246.94, 293.66], scale: [329.63, 392.0, 440.0, 493.88, 587.33, 659.25, 783.99, 880.0] },
  { bass: 110.0, tones: [220.0, 261.63, 329.63, 392.0], scale: [329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0] }
];

export class CalmAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private dryBus: GainNode | null = null;
  private delaySend: GainNode | null = null;
  private started=false;
  private score?:Score;
  private bar=0;
  private hypeBars=0;
  private lastPopAt=0;
  private analyser: AnalyserNode | null = null;
  private freqData: Uint8Array<ArrayBuffer> | null = null;
  private energy = 0;
  private beatPeak = 0.28;

  react(mood:Mood){this.score?.react(mood)}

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
      this.score=new Score(this.ctx,this.master);
      this.ctx.addEventListener("statechange",()=>this.score?.tick());
      this.score.tick();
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
      // Gentle visual idle heartbeat  even before first user tap!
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

    this.score?.tick();
    const beats=this.ctx.currentTime*BPM/60;
    const bar=Math.floor(beats/4);
    this.hypeBars=Math.max(0,this.hypeBars-(bar-this.bar));
    this.bar=bar;
    let beatPulse=Math.pow(Math.max(0,1-(beats%1)/.72), 2.2);
    let halfPulse=Math.pow(Math.max(0,1-((beats+.5)%1)/.48), 2.4);
    if (this.analyser && this.freqData && this.ctx.state === 'running') {
      this.analyser.getByteFrequencyData(this.freqData);
      // Average lowest 5 bins (kick / bass warmth)
      const low = (this.freqData[0] + this.freqData[1] + this.freqData[2] + this.freqData[3] + this.freqData[4]) / (5 * 255);
      const mid = (this.freqData[5] + this.freqData[6] + this.freqData[7] + this.freqData[8]) / (4 * 255);
      this.beatPeak = Math.max(0.18, this.beatPeak * 0.996, low);
      const norm = Math.min(1, low / this.beatPeak);
      this.energy += (norm - this.energy) * (norm > this.energy ? 0.42 : 0.14);
      if (low > 0.02 || mid > 0.02) {
        beatPulse = Math.max(beatPulse * 0.25, Math.pow(this.energy, 1.4));
        halfPulse = Math.min(1, mid / this.beatPeak);
      }
    }
    return {
      playing: true,
      beatPulse,
      halfPulse,
      barBeat: Math.floor(beats)%4,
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

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 64;
    this.analyser.smoothingTimeConstant = 0.65;
    this.freqData = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
    this.analyser.connect(comp);

    this.master = this.ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(this.analyser);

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

  }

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

  playStep() {
    if (!this.started || !this.ctx || !this.dryBus || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    const base = 115 + Math.random() * 24;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.055);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.045, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);
    osc.connect(g);
    g.connect(this.dryBus);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  playWhoosh() {
    if (!this.started || !this.ctx || !this.dryBus || this.muted) return;
    const now = this.ctx.currentTime;
    const dur = 0.28;
    const buf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.sin((i / data.length) * Math.PI);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(420, now);
    filt.frequency.exponentialRampToValueAtTime(1650, now + dur * 0.7);
    filt.Q.value = 1.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.085, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filt).connect(g).connect(this.dryBus);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  playBiomeChime() {
    if (!this.started || !this.ctx || !this.dryBus || !this.delaySend || this.muted) return;
    const chord = CHORDS[this.bar % 4];
    const now = this.ctx.currentTime;
    [3, 5, 7].forEach((idx, i) => {
      const t = now + i * 0.14;
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(chord.scale[idx] * (i === 2 ? 1.5 : 1), t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.055, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      osc.connect(g);
      g.connect(this.dryBus!);
      g.connect(this.delaySend!);
      osc.start(t);
      osc.stop(t + 1.15);
    });
  }

  /**
   * Signature gentle 4-note nostalgic "Jelly Motif" (F4 - A4 - C5 - G4).
   * Sparse, warm Rhodes-like chime woven into first load, Home Tree moments, and calm nightfall.
   */
  playJellyMotif(quiet = false) {
    if (!this.started || !this.ctx || !this.dryBus || !this.delaySend || this.muted) return;
    const notes = [349.23, 440.0, 523.25, 392.0];
    const now = this.ctx.currentTime;
    const peak = quiet ? 0.055 : 0.095;
    notes.forEach((freq, i) => {
      const t = now + i * 0.48;
      const osc = this.ctx!.createOscillator();
      const over = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      over.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      over.frequency.setValueAtTime(freq * 2, t);
      const og = this.ctx!.createGain();
      og.gain.value = 0.14;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + 0.045);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.65);
      osc.connect(g);
      over.connect(og).connect(g);
      g.connect(this.dryBus!);
      g.connect(this.delaySend!);
      osc.start(t);
      over.start(t);
      osc.stop(t + 1.7);
      over.stop(t + 1.7);
    });
  }

  playFrogCroak() {
    if (!this.started || !this.ctx || !this.dryBus || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(118, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(132, now + 0.16);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.05, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    osc.connect(g).connect(this.dryBus);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  setCalmMode(calmness: number) {
    if (!this.ctx || !this.master || this.muted || !this.started) return;
    // Gently exhale volume down when peacefully watching, brighten when playing!
    const target = 0.42 - Math.max(0, Math.min(1, calmness)) * 0.12;
    this.master.gain.setTargetAtTime(target, this.ctx.currentTime, 0.8);
  }
}
