export interface RadioTrackInfo {
  id: string;
  label: string;
  shortLabel: string;
  isOff: boolean;
}

const RADIO_TRACKS: RadioTrackInfo[] = [
  { id: 'chill_study', label: 'Chill Study Lo-Fi', shortLabel: '♪ Chill Study', isOff: false },
  { id: 'rainy_window', label: 'Rainy Window Lo-Fi', shortLabel: '♪ Rainy Window', isOff: false },
  { id: 'midnight_chalk', label: 'Midnight Chalk Beats', shortLabel: '♪ Midnight Chalk', isOff: false },
  { id: 'off', label: 'Radio Off', shortLabel: 'Radio (Off)', isOff: true },
];

export class AudioManager {
  private ctx: AudioContext | null = null;
  private bgmAudio: HTMLAudioElement | null = null;
  private muted = false;
  private musicPlaying = false;
  private unlocked = false;
  private trackIndex = 0;

  private synthTimer: number | null = null;
  private synthStep = 0;
  private rainNoiseNode: AudioBufferSourceNode | null = null;
  private rainGainNode: GainNode | null = null;
  private usingFallbackForTrack0 = false;

  constructor() {
    if (typeof Audio !== 'undefined') {
      const audio = new Audio('assets/audio/lofi_study.mp3');
      audio.loop = true;
      audio.volume = 0.34;
      audio.preload = 'auto';
      this.bgmAudio = audio;
    }
  }

  public unlockAndStartMusic(): void {
    this.unlocked = true;
    this.ensureContext();
    if (!this.muted && !this.getCurrentTrack().isOff) {
      this.startCurrentTrack();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isMusicPlaying(): boolean {
    return this.musicPlaying && !this.muted && !this.getCurrentTrack().isOff;
  }

  public getCurrentTrack(): RadioTrackInfo {
    return RADIO_TRACKS[this.trackIndex];
  }

  public cycleRadioTrack(): RadioTrackInfo {
    this.unlocked = true;
    this.ensureContext();
    this.trackIndex = (this.trackIndex + 1) % RADIO_TRACKS.length;
    const track = this.getCurrentTrack();

    // If user clicks radio while globally muted and picks a music track, unmute so they hear it
    if (this.muted && !track.isOff) {
      this.muted = false;
    }

    this.playRadioTunerClick();
    this.stopMusic();
    if (!track.isOff && !this.muted) {
      this.startCurrentTrack();
    }
    return track;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopMusic();
    } else if (this.unlocked) {
      if (this.getCurrentTrack().isOff) {
        this.trackIndex = 0;
      }
      this.startCurrentTrack();
      this.playClick();
    }
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    if (!this.ctx) {
      this.ctx = new Ctx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private startCurrentTrack(): void {
    if (this.muted) return;
    const track = this.getCurrentTrack();
    if (track.isOff) {
      this.stopMusic();
      return;
    }

    this.stopMusic();

    if (track.id === 'chill_study') {
      if (this.bgmAudio && !this.usingFallbackForTrack0) {
        this.bgmAudio.volume = 0.34;
        const p = this.bgmAudio.play();
        if (p) {
          p.then(() => {
            this.musicPlaying = true;
          }).catch(() => {
            this.usingFallbackForTrack0 = true;
            this.startSynthGroove('chill_study');
          });
        } else {
          this.musicPlaying = true;
        }
      } else {
        this.startSynthGroove('chill_study');
      }
    } else if (track.id === 'rainy_window') {
      this.startSynthGroove('rainy_window');
    } else if (track.id === 'midnight_chalk') {
      this.startSynthGroove('midnight_chalk');
    }
  }

  private stopMusic(): void {
    this.musicPlaying = false;
    if (this.bgmAudio) {
      try {
        this.bgmAudio.pause();
      } catch {
        // ignore
      }
    }
    if (this.synthTimer !== null) {
      window.clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
    if (this.rainNoiseNode) {
      try {
        this.rainNoiseNode.stop();
        this.rainNoiseNode.disconnect();
      } catch {
        // ignore
      }
      this.rainNoiseNode = null;
    }
    if (this.rainGainNode) {
      try {
        this.rainGainNode.disconnect();
      } catch {
        // ignore
      }
      this.rainGainNode = null;
    }
  }

  private startRainTexture(ctx: AudioContext): void {
    const dur = 2.0;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      // Warm pink/brown rain hiss
      last = (last + 0.04 * white) / 1.04;
      data[i] = last * 1.4;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1150;
    filter.Q.value = 0.7;

    const gain = ctx.createGain();
    gain.gain.value = 0.032;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();

    this.rainNoiseNode = src;
    this.rainGainNode = gain;
  }

  private startSynthGroove(preset: 'chill_study' | 'rainy_window' | 'midnight_chalk'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.musicPlaying = true;
    this.synthStep = 0;

    if (preset === 'rainy_window') {
      this.startRainTexture(ctx);
    }

    const chordSets: Record<typeof preset, number[][]> = {
      chill_study: [
        [261.63, 329.63, 392.0, 493.88], // Cmaj7
        [220.0, 261.63, 329.63, 392.0], // Am7
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [196.0, 246.94, 293.66, 349.23], // G7
      ],
      rainy_window: [
        [293.66, 349.23, 440.0, 523.25], // Dm7
        [196.0, 246.94, 349.23, 440.0], // G9
        [261.63, 329.63, 392.0, 493.88], // Cmaj7
        [220.0, 277.18, 329.63, 392.0], // A7
      ],
      midnight_chalk: [
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [164.81, 196.0, 246.94, 293.66], // Em7
        [146.83, 174.61, 220.0, 261.63], // Dm7
        [196.0, 246.94, 293.66, 392.0], // G6
      ],
    };

    const melodyNotes: Record<typeof preset, number[]> = {
      chill_study: [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 493.88],
      rainy_window: [659.25, 587.33, 523.25, 440.0, 523.25, 587.33, 659.25, 783.99],
      midnight_chalk: [440.0, 523.25, 587.33, 659.25, 587.33, 523.25, 440.0, 392.0],
    };

    const stepMs = preset === 'midnight_chalk' ? 360 : preset === 'rainy_window' ? 420 : 390;

    const tickStep = () => {
      if (this.muted || !this.ctx || !this.musicPlaying) return;
      const now = this.ctx.currentTime;
      const step = this.synthStep;
      this.synthStep++;

      // Play warm Rhodes chord every 4 beats
      if (step % 4 === 0) {
        const chordIdx = Math.floor(step / 4) % chordSets[preset].length;
        const chord = chordSets[preset][chordIdx];
        chord.forEach((freq, idx) => {
          if (!this.ctx) return;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          const lp = this.ctx.createBiquadFilter();
          osc.type = preset === 'midnight_chalk' ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(freq, now + idx * 0.015);
          lp.type = 'lowpass';
          lp.frequency.value = preset === 'rainy_window' ? 920 : 1200;

          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(0.036, now + 0.07);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + (stepMs * 3.8) / 1000);

          osc.connect(lp);
          lp.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now + idx * 0.015);
          osc.stop(now + (stepMs * 4.0) / 1000);
        });
      }

      // Soft lo-fi kick on beat 0 & 2.5 feel (steps 0, 2)
      if (step % 4 === 0 || (preset === 'midnight_chalk' && step % 4 === 2)) {
        const kick = this.ctx.createOscillator();
        const kGain = this.ctx.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(115, now);
        kick.frequency.exponentialRampToValueAtTime(42, now + 0.12);
        kGain.gain.setValueAtTime(0.09, now);
        kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        kick.connect(kGain);
        kGain.connect(this.ctx.destination);
        kick.start(now);
        kick.stop(now + 0.15);
      }

      // Soft brush snare on beat 2 (step % 4 === 2 for rainy/chill, 1 & 3 for midnight)
      if (step % 4 === 2 || (preset === 'rainy_window' && step % 8 === 6)) {
        const len = Math.floor(this.ctx.sampleRate * 0.08);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          d[i] = (Math.random() * 2 - 1) * (1 - i / len);
        }
        const nSrc = this.ctx.createBufferSource();
        nSrc.buffer = buf;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1650;
        const sGain = this.ctx.createGain();
        sGain.gain.value = 0.036;
        nSrc.connect(bp);
        bp.connect(sGain);
        sGain.connect(this.ctx.destination);
        nSrc.start(now);
      }

      // Gentle plucked lo-fi melody accent on alternating beats
      if (step % 2 === 1) {
        const mList = melodyNotes[preset];
        const mFreq = mList[Math.floor(step / 2) % mList.length];
        const mOsc = this.ctx.createOscillator();
        const mGain = this.ctx.createGain();
        mOsc.type = 'sine';
        mOsc.frequency.setValueAtTime(mFreq, now);
        mGain.gain.setValueAtTime(0.0001, now);
        mGain.gain.linearRampToValueAtTime(0.026, now + 0.02);
        mGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
        mOsc.connect(mGain);
        mGain.connect(this.ctx.destination);
        mOsc.start(now);
        mOsc.stop(now + 0.36);
      }
    };

    tickStep();
    this.synthTimer = window.setInterval(tickStep, stepMs);
  }

  public playRadioTunerClick(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Crisp dial click + tiny static blip
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(840, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.04);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playClick(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.045);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playChalk(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const duration = 0.09;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize) * 0.45;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1900;
    filter.Q.value = 1.8;
    const gain = ctx.createGain();
    gain.gain.value = 0.14;
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  public playStickyPop(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playHonorChime(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [587.33, 739.99, 880.0, 1174.66];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.075;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public playErrorPuff(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(195, now);
    osc.frequency.exponentialRampToValueAtTime(125, now + 0.22);
    oscGain.gain.setValueAtTime(0.07, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);

    const dur = 0.28;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      const env = Math.sin((i / d.length) * Math.PI);
      d[i] = (Math.random() * 2 - 1) * env * 0.5;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 950;
    const nGain = ctx.createGain();
    nGain.gain.value = 0.16;
    src.connect(lp);
    lp.connect(nGain);
    nGain.connect(ctx.destination);
    src.start(now);
  }

  public playPowerOutage(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.95);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 420;
    osc.connect(lp);
    lp.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 1.05);

    const click = ctx.createOscillator();
    const cGain = ctx.createGain();
    click.type = 'square';
    click.frequency.setValueAtTime(1100, now);
    cGain.gain.setValueAtTime(0.12, now);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    click.connect(cGain);
    cGain.connect(ctx.destination);
    click.start(now);
    click.stop(now + 0.04);
  }

  public playKeypadBeep(pitch = 740): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, now);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playCorrectPizzazz(stepIndex = 0): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const pitchLift = 1 + Math.min(stepIndex, 3) * 0.08;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((baseFreq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === notes.length - 1 ? 'sine' : 'triangle';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(baseFreq * pitchLift, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(i === notes.length - 1 ? 0.14 : 0.11, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playTriviaFanfare(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [659.25, 880.0, 1174.66, 1318.51];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.06;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.34);
    });
  }

  public playDoorUnlock(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    [880, 1174.66].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.095;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.12);
    });

    const latchTime = now + 0.34;
    const bolt = ctx.createOscillator();
    const boltGain = ctx.createGain();
    bolt.type = 'square';
    bolt.frequency.setValueAtTime(220, latchTime);
    bolt.frequency.exponentialRampToValueAtTime(88, latchTime + 0.085);
    boltGain.gain.setValueAtTime(0.13, latchTime);
    boltGain.gain.exponentialRampToValueAtTime(0.001, latchTime + 0.1);
    bolt.connect(boltGain);
    boltGain.connect(ctx.destination);
    bolt.start(latchTime);
    bolt.stop(latchTime + 0.11);

    const swingTime = now + 0.56;
    const chord = [261.63, 329.63, 392.0, 523.25, 659.25];
    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = swingTime + idx * 0.045;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.08, t + 0.18);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.95);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.98);
    });
  }

  public playVictory(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
    const times = [0, 0.1, 0.2, 0.32, 0.48, 0.6];
    fanfare.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + times[idx];
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.15, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }
}
