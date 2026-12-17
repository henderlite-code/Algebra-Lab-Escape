(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // ../tmp/pf-build-phaser-shim-UcV19J/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-UcV19J/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/audio.ts
  var RADIO_TRACKS = [
    { id: "chill_study", label: "Chill Study Lo-Fi", shortLabel: "\u266A Chill Study", isOff: false },
    { id: "rainy_window", label: "Rainy Window Lo-Fi", shortLabel: "\u266A Rainy Window", isOff: false },
    { id: "midnight_chalk", label: "Midnight Chalk Beats", shortLabel: "\u266A Midnight Chalk", isOff: false },
    { id: "off", label: "Radio Off", shortLabel: "Radio (Off)", isOff: true }
  ];
  var AudioManager = class {
    ctx = null;
    bgmAudio = null;
    muted = false;
    musicPlaying = false;
    unlocked = false;
    trackIndex = 0;
    synthTimer = null;
    synthStep = 0;
    rainNoiseNode = null;
    rainGainNode = null;
    usingFallbackForTrack0 = false;
    constructor() {
      if (typeof Audio !== "undefined") {
        const audio = new Audio("assets/audio/lofi_study.mp3");
        audio.loop = true;
        audio.volume = 0.34;
        audio.preload = "auto";
        this.bgmAudio = audio;
      }
    }
    unlockAndStartMusic() {
      this.unlocked = true;
      this.ensureContext();
      if (!this.muted && !this.getCurrentTrack().isOff) {
        this.startCurrentTrack();
      }
    }
    isMuted() {
      return this.muted;
    }
    isMusicPlaying() {
      return this.musicPlaying && !this.muted && !this.getCurrentTrack().isOff;
    }
    getCurrentTrack() {
      return RADIO_TRACKS[this.trackIndex];
    }
    cycleRadioTrack() {
      this.unlocked = true;
      this.ensureContext();
      this.trackIndex = (this.trackIndex + 1) % RADIO_TRACKS.length;
      const track = this.getCurrentTrack();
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
    toggleMute() {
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
    ensureContext() {
      if (typeof window === "undefined") return null;
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      if (!this.ctx) {
        this.ctx = new Ctx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {
        });
      }
      return this.ctx;
    }
    startCurrentTrack() {
      if (this.muted) return;
      const track = this.getCurrentTrack();
      if (track.isOff) {
        this.stopMusic();
        return;
      }
      this.stopMusic();
      if (track.id === "chill_study") {
        if (this.bgmAudio && !this.usingFallbackForTrack0) {
          this.bgmAudio.volume = 0.34;
          const p = this.bgmAudio.play();
          if (p) {
            p.then(() => {
              this.musicPlaying = true;
            }).catch(() => {
              this.usingFallbackForTrack0 = true;
              this.startSynthGroove("chill_study");
            });
          } else {
            this.musicPlaying = true;
          }
        } else {
          this.startSynthGroove("chill_study");
        }
      } else if (track.id === "rainy_window") {
        this.startSynthGroove("rainy_window");
      } else if (track.id === "midnight_chalk") {
        this.startSynthGroove("midnight_chalk");
      }
    }
    stopMusic() {
      this.musicPlaying = false;
      if (this.bgmAudio) {
        try {
          this.bgmAudio.pause();
        } catch {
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
        }
        this.rainNoiseNode = null;
      }
      if (this.rainGainNode) {
        try {
          this.rainGainNode.disconnect();
        } catch {
        }
        this.rainGainNode = null;
      }
    }
    startRainTexture(ctx) {
      const dur = 2;
      const bufferSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.04 * white) / 1.04;
        data[i] = last * 1.4;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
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
    startSynthGroove(preset) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      this.musicPlaying = true;
      this.synthStep = 0;
      if (preset === "rainy_window") {
        this.startRainTexture(ctx);
      }
      const chordSets = {
        chill_study: [
          [261.63, 329.63, 392, 493.88],
          // Cmaj7
          [220, 261.63, 329.63, 392],
          // Am7
          [174.61, 220, 261.63, 329.63],
          // Fmaj7
          [196, 246.94, 293.66, 349.23]
          // G7
        ],
        rainy_window: [
          [293.66, 349.23, 440, 523.25],
          // Dm7
          [196, 246.94, 349.23, 440],
          // G9
          [261.63, 329.63, 392, 493.88],
          // Cmaj7
          [220, 277.18, 329.63, 392]
          // A7
        ],
        midnight_chalk: [
          [174.61, 220, 261.63, 329.63],
          // Fmaj7
          [164.81, 196, 246.94, 293.66],
          // Em7
          [146.83, 174.61, 220, 261.63],
          // Dm7
          [196, 246.94, 293.66, 392]
          // G6
        ]
      };
      const melodyNotes = {
        chill_study: [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 493.88],
        rainy_window: [659.25, 587.33, 523.25, 440, 523.25, 587.33, 659.25, 783.99],
        midnight_chalk: [440, 523.25, 587.33, 659.25, 587.33, 523.25, 440, 392]
      };
      const stepMs = preset === "midnight_chalk" ? 360 : preset === "rainy_window" ? 420 : 390;
      const tickStep = () => {
        if (this.muted || !this.ctx || !this.musicPlaying) return;
        const now = this.ctx.currentTime;
        const step = this.synthStep;
        this.synthStep++;
        if (step % 4 === 0) {
          const chordIdx = Math.floor(step / 4) % chordSets[preset].length;
          const chord = chordSets[preset][chordIdx];
          chord.forEach((freq, idx) => {
            if (!this.ctx) return;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const lp = this.ctx.createBiquadFilter();
            osc.type = preset === "midnight_chalk" ? "sine" : "triangle";
            osc.frequency.setValueAtTime(freq, now + idx * 0.015);
            lp.type = "lowpass";
            lp.frequency.value = preset === "rainy_window" ? 920 : 1200;
            gain.gain.setValueAtTime(1e-4, now);
            gain.gain.linearRampToValueAtTime(0.036, now + 0.07);
            gain.gain.exponentialRampToValueAtTime(1e-4, now + stepMs * 3.8 / 1e3);
            osc.connect(lp);
            lp.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now + idx * 0.015);
            osc.stop(now + stepMs * 4 / 1e3);
          });
        }
        if (step % 4 === 0 || preset === "midnight_chalk" && step % 4 === 2) {
          const kick = this.ctx.createOscillator();
          const kGain = this.ctx.createGain();
          kick.type = "sine";
          kick.frequency.setValueAtTime(115, now);
          kick.frequency.exponentialRampToValueAtTime(42, now + 0.12);
          kGain.gain.setValueAtTime(0.09, now);
          kGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.14);
          kick.connect(kGain);
          kGain.connect(this.ctx.destination);
          kick.start(now);
          kick.stop(now + 0.15);
        }
        if (step % 4 === 2 || preset === "rainy_window" && step % 8 === 6) {
          const len = Math.floor(this.ctx.sampleRate * 0.08);
          const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
          const d = buf.getChannelData(0);
          for (let i = 0; i < len; i++) {
            d[i] = (Math.random() * 2 - 1) * (1 - i / len);
          }
          const nSrc = this.ctx.createBufferSource();
          nSrc.buffer = buf;
          const bp = this.ctx.createBiquadFilter();
          bp.type = "bandpass";
          bp.frequency.value = 1650;
          const sGain = this.ctx.createGain();
          sGain.gain.value = 0.036;
          nSrc.connect(bp);
          bp.connect(sGain);
          sGain.connect(this.ctx.destination);
          nSrc.start(now);
        }
        if (step % 2 === 1) {
          const mList = melodyNotes[preset];
          const mFreq = mList[Math.floor(step / 2) % mList.length];
          const mOsc = this.ctx.createOscillator();
          const mGain = this.ctx.createGain();
          mOsc.type = "sine";
          mOsc.frequency.setValueAtTime(mFreq, now);
          mGain.gain.setValueAtTime(1e-4, now);
          mGain.gain.linearRampToValueAtTime(0.026, now + 0.02);
          mGain.gain.exponentialRampToValueAtTime(1e-4, now + 0.34);
          mOsc.connect(mGain);
          mGain.connect(this.ctx.destination);
          mOsc.start(now);
          mOsc.stop(now + 0.36);
        }
      };
      tickStep();
      this.synthTimer = window.setInterval(tickStep, stepMs);
    }
    playRadioTunerClick() {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(840, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.04);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.045);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.05);
    }
    playClick() {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.045);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.055);
    }
    playChalk() {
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
      filter.type = "bandpass";
      filter.frequency.value = 1900;
      filter.Q.value = 1.8;
      const gain = ctx.createGain();
      gain.gain.value = 0.14;
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
    }
    playStickyPop() {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        const t = now + i * 0.065;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.14, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.24);
      });
    }
    playHonorChime() {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const notes = [587.33, 739.99, 880, 1174.66];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        const t = now + i * 0.075;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.11, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.38);
      });
    }
    playErrorPuff() {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(195, now);
      osc.frequency.exponentialRampToValueAtTime(125, now + 0.22);
      oscGain.gain.setValueAtTime(0.07, now);
      oscGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.24);
      osc.connect(oscGain);
      oscGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
      const dur = 0.28;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) {
        const env = Math.sin(i / d.length * Math.PI);
        d[i] = (Math.random() * 2 - 1) * env * 0.5;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 950;
      const nGain = ctx.createGain();
      nGain.gain.value = 0.16;
      src.connect(lp);
      lp.connect(nGain);
      nGain.connect(ctx.destination);
      src.start(now);
    }
    playPowerOutage() {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.95);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 1);
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 420;
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.05);
      const click = ctx.createOscillator();
      const cGain = ctx.createGain();
      click.type = "square";
      click.frequency.setValueAtTime(1100, now);
      cGain.gain.setValueAtTime(0.12, now);
      cGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.035);
      click.connect(cGain);
      cGain.connect(ctx.destination);
      click.start(now);
      click.stop(now + 0.04);
    }
    playKeypadBeep(pitch = 740) {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(pitch, now);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.075);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    }
    playCorrectPizzazz(stepIndex = 0) {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const pitchLift = 1 + Math.min(stepIndex, 3) * 0.08;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((baseFreq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i === notes.length - 1 ? "sine" : "triangle";
        const t = now + i * 0.055;
        osc.frequency.setValueAtTime(baseFreq * pitchLift, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(i === notes.length - 1 ? 0.14 : 0.11, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.3);
      });
    }
    playTriviaFanfare() {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const notes = [659.25, 880, 1174.66, 1318.51];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        const t = now + i * 0.06;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.12, t + 0.012);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.32);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.34);
      });
    }
    playDoorUnlock() {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      [880, 1174.66].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        const t = now + i * 0.095;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.12, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.11);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.12);
      });
      const latchTime = now + 0.34;
      const bolt = ctx.createOscillator();
      const boltGain = ctx.createGain();
      bolt.type = "square";
      bolt.frequency.setValueAtTime(220, latchTime);
      bolt.frequency.exponentialRampToValueAtTime(88, latchTime + 0.085);
      boltGain.gain.setValueAtTime(0.13, latchTime);
      boltGain.gain.exponentialRampToValueAtTime(1e-3, latchTime + 0.1);
      bolt.connect(boltGain);
      boltGain.connect(ctx.destination);
      bolt.start(latchTime);
      bolt.stop(latchTime + 0.11);
      const swingTime = now + 0.56;
      const chord = [261.63, 329.63, 392, 523.25, 659.25];
      chord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        const t = swingTime + idx * 0.045;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.08, t + 0.18);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.95);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.98);
      });
    }
    playVictory() {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const fanfare = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
      const times = [0, 0.1, 0.2, 0.32, 0.48, 0.6];
      fanfare.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        const t = now + times[idx];
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.15, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.42);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.45);
      });
    }
  };

  // src/ClassroomScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var FLASHLIGHT_TEX_KEY = "flashlight_veil_tex";
  var ClassroomScene = class extends import_phaser.default.Scene {
    callbacks = null;
    challenges = [];
    progressMap = /* @__PURE__ */ new Map();
    musicActive = true;
    radioTrackLabel = "\u266A Chill Study";
    powerOutage = false;
    modalOpen = false;
    doorUnlockProgress = 0;
    // 0 = closed, 0..1 = opening animation
    // Display objects
    bgImage;
    radioSprite;
    radioLabel;
    notebookSprite;
    notebookLabel;
    notebookStars = [];
    keypadSprite;
    keypadLed;
    keypadLedHalo;
    keypadLabel;
    boardTitleText;
    boardCards = [];
    stickyDeskNotes = [];
    // Lighting, Door Unlock & VFX
    ambientGraphics;
    doorUnlockGraphics;
    confettiGraphics;
    chalkDustGraphics;
    flashlightCanvasTex = null;
    flashlightOverlay;
    blackoutFlash;
    ambientMotes = [];
    dustPuffs = [];
    confettiParticles = [];
    musicNotes = [];
    noteSpawnTimer = 0;
    // Pointer tracking for flashlight
    pointerX = 640;
    pointerY = 320;
    smoothLightX = 640;
    smoothLightY = 320;
    ledPulseTime = 0;
    // Bound listener for clean teardown
    resizeHandler;
    // Background geometry cache
    bgDrawX = 0;
    bgDrawY = 0;
    bgDrawW = 1280;
    bgDrawH = 720;
    constructor() {
      super({ key: "ClassroomScene" });
    }
    configure(challenges, progress, callbacks) {
      this.challenges = challenges;
      this.progressMap = progress;
      this.callbacks = callbacks;
      if (this.scene?.isActive?.("ClassroomScene") && this.boardCards.length > 0) {
        this.refreshVisualState();
      }
    }
    preload() {
      this.load.image("classroom_bg", "assets/backgrounds/classroom_bg.png");
      this.load.image("desk_radio", "assets/sprites/desk_radio.png");
      this.load.image("notebook", "assets/sprites/notebook.png");
      this.load.image("door_keypad", "assets/sprites/door_keypad.png");
      this.load.image("honor_star", "assets/sprites/honor_star.png");
    }
    create() {
      this.boardCards = [];
      this.stickyDeskNotes = [];
      this.notebookStars = [];
      this.dustPuffs = [];
      this.confettiParticles = [];
      this.musicNotes = [];
      this.noteSpawnTimer = 0;
      this.ledPulseTime = 0;
      this.modalOpen = false;
      this.doorUnlockProgress = 0;
      const w = this.scale.width;
      const h = this.scale.height;
      this.pointerX = w * 0.5;
      this.pointerY = h * 0.45;
      this.smoothLightX = this.pointerX;
      this.smoothLightY = this.pointerY;
      this.bgImage = this.add.image(w / 2, h / 2, "classroom_bg").setOrigin(0.5, 0.5);
      this.ambientGraphics = this.add.graphics().setDepth(5);
      this.ambientMotes = [];
      for (let i = 0; i < 24; i++) {
        this.ambientMotes.push({
          x: Math.random() * w,
          y: Math.random() * h * 0.85,
          vx: 4 + Math.random() * 8,
          vy: -2 + Math.random() * 6,
          r: 1.5 + Math.random() * 2.2,
          alpha: 0.14 + Math.random() * 0.22
        });
      }
      this.boardTitleText = this.add.text(w * 0.49, h * 0.25, "ALGEBRA LAB \u2014 6 LOCK CHALLENGES", {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: "20px",
        color: "#f5f2dc",
        stroke: "#162b22",
        strokeThickness: 3
      }).setOrigin(0.5, 0.5).setDepth(10);
      this.createBoardCards();
      this.radioSprite = this.add.image(0, 0, "desk_radio").setDepth(20).setInteractive({ useHandCursor: true });
      this.radioLabel = this.add.text(0, 0, "Lo-Fi Radio", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "13px",
        color: "#fff8e7",
        backgroundColor: "rgba(42, 28, 18, 0.82)",
        padding: { x: 8, y: 3 }
      }).setOrigin(0.5, 0.5).setDepth(22);
      this.radioSprite.on("pointerover", () => {
        if (this.modalOpen) return;
        this.tweens.add({ targets: this.radioSprite, scale: this.radioSprite.getData("baseScale") * 1.07, duration: 110 });
      });
      this.radioSprite.on("pointerout", () => {
        this.tweens.add({ targets: this.radioSprite, scale: this.radioSprite.getData("baseScale"), duration: 110 });
      });
      this.radioSprite.on("pointerdown", () => {
        if (this.modalOpen) return;
        this.callbacks?.onToggleRadio();
      });
      this.notebookSprite = this.add.image(0, 0, "notebook").setDepth(20).setInteractive({ useHandCursor: true });
      this.notebookLabel = this.add.text(0, 0, "Honor Notebook", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "13px",
        color: "#fff8e7",
        backgroundColor: "rgba(42, 28, 18, 0.82)",
        padding: { x: 8, y: 3 }
      }).setOrigin(0.5, 0.5).setDepth(22);
      for (let i = 0; i < 6; i++) {
        const star = this.add.image(0, 0, "honor_star").setDepth(21).setVisible(false);
        this.notebookStars.push(star);
      }
      this.notebookSprite.on("pointerover", () => {
        if (this.modalOpen) return;
        this.tweens.add({ targets: this.notebookSprite, scale: this.notebookSprite.getData("baseScale") * 1.07, duration: 110 });
      });
      this.notebookSprite.on("pointerout", () => {
        this.tweens.add({ targets: this.notebookSprite, scale: this.notebookSprite.getData("baseScale"), duration: 110 });
      });
      this.notebookSprite.on("pointerdown", () => {
        if (this.modalOpen) return;
        this.callbacks?.onOpenNotebook();
      });
      this.keypadSprite = this.add.image(0, 0, "door_keypad").setDepth(20).setInteractive({ useHandCursor: true });
      this.keypadLedHalo = this.add.circle(0, 0, 14, 3991675, 0).setDepth(21);
      this.keypadLed = this.add.circle(0, 0, 5, 16730955, 1).setDepth(22);
      this.keypadLabel = this.add.text(0, 0, "Door Keypad", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "13px",
        color: "#fff8e7",
        backgroundColor: "rgba(26, 36, 52, 0.88)",
        padding: { x: 8, y: 3 }
      }).setOrigin(0.5, 0.5).setDepth(22);
      this.keypadSprite.on("pointerover", () => {
        if (this.modalOpen) return;
        this.tweens.add({ targets: this.keypadSprite, scale: this.keypadSprite.getData("baseScale") * 1.08, duration: 110 });
      });
      this.keypadSprite.on("pointerout", () => {
        this.tweens.add({ targets: this.keypadSprite, scale: this.keypadSprite.getData("baseScale"), duration: 110 });
      });
      this.keypadSprite.on("pointerdown", () => {
        if (this.modalOpen) return;
        this.callbacks?.onOpenKeypad();
      });
      this.doorUnlockGraphics = this.add.graphics().setDepth(32);
      this.confettiGraphics = this.add.graphics().setDepth(74);
      if (this.textures.exists(FLASHLIGHT_TEX_KEY)) {
        this.textures.remove(FLASHLIGHT_TEX_KEY);
      }
      this.flashlightCanvasTex = this.textures.createCanvas(FLASHLIGHT_TEX_KEY, 512, 288);
      this.flashlightOverlay = this.add.image(w / 2, h / 2, FLASHLIGHT_TEX_KEY).setDepth(60).setVisible(false);
      this.blackoutFlash = this.add.rectangle(w / 2, h / 2, w, h, 329748, 0).setDepth(65);
      this.chalkDustGraphics = this.add.graphics().setDepth(75);
      this.input.on("pointermove", (p) => {
        this.pointerX = p.x;
        this.pointerY = p.y;
      });
      this.input.on("pointerdown", (p) => {
        this.pointerX = p.x;
        this.pointerY = p.y;
      });
      this.layoutScene(w, h);
      this.refreshVisualState();
      this.resizeHandler = (gameSize) => {
        this.layoutScene(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
      });
      this.callbacks?.onReady();
    }
    createBoardCards() {
      const ids = [1, 2, 3, 4, 5, 6];
      const rotations = [-0.03, 0.02, -0.02, 0.025, -0.025, 0.03];
      ids.forEach((id, idx) => {
        const challenge = this.challenges.find((c) => c.id === id);
        const container = this.add.container(0, 0).setDepth(14).setRotation(rotations[idx]);
        const cardW = 166;
        const cardH = 104;
        const paperBg = this.add.rectangle(0, 0, cardW, cardH, 16775394, 0.97).setStrokeStyle(2.5, 4140575, 1);
        const pinDot = this.add.circle(0, -cardH / 2 + 8, 5, 14239803, 1).setStrokeStyle(1.5, 6035988, 1);
        const headerText = this.add.text(0, -28, `${id}. ${challenge?.shortTitle ?? `Lock ${id}`}`, {
          fontFamily: "LilitaOne, sans-serif",
          fontSize: "15px",
          color: "#2c241b"
        }).setOrigin(0.5, 0.5);
        const previewText = this.add.text(0, 2, challenge?.boardPreview ?? "?", {
          fontFamily: "SpaceMono, monospace",
          fontSize: "15px",
          color: "#1e4d3a"
        }).setOrigin(0.5, 0.5);
        const statusBadge = this.add.text(0, 31, "TAP TO SOLVE", {
          fontFamily: "VarelaRound, sans-serif",
          fontSize: "11px",
          color: "#6e4e2a",
          backgroundColor: "#f3e3b4",
          padding: { x: 8, y: 2 }
        }).setOrigin(0.5, 0.5);
        const starSprite = this.add.image(cardW / 2 - 14, -cardH / 2 + 16, "honor_star").setDisplaySize(26, 26).setVisible(false);
        container.add([paperBg, pinDot, headerText, previewText, statusBadge, starSprite]);
        container.setSize(cardW, cardH);
        container.setInteractive({ useHandCursor: true });
        container.on("pointerover", () => {
          if (this.modalOpen) return;
          const cardRef = this.boardCards[idx];
          if (!cardRef) return;
          this.tweens.add({
            targets: container,
            scale: cardRef.baseScale * 1.07,
            duration: 100
          });
        });
        container.on("pointerout", () => {
          const cardRef = this.boardCards[idx];
          if (!cardRef) return;
          this.tweens.add({
            targets: container,
            scale: cardRef.baseScale,
            duration: 100
          });
        });
        container.on("pointerdown", () => {
          if (this.modalOpen) return;
          this.callbacks?.onSelectChallenge(id);
        });
        this.boardCards.push({
          id,
          container,
          paperBg,
          pinDot,
          headerText,
          previewText,
          statusBadge,
          starSprite,
          baseScale: 1
        });
      });
    }
    bgToScreen(nx, ny) {
      return {
        x: this.bgDrawX + nx * this.bgDrawW,
        y: this.bgDrawY + ny * this.bgDrawH
      };
    }
    layoutScene(w, h) {
      const texW = 2048;
      const texH = 1024;
      const scale = Math.max(w / texW, h / texH);
      this.bgDrawW = texW * scale;
      this.bgDrawH = texH * scale;
      this.bgDrawX = (w - this.bgDrawW) * 0.5;
      this.bgDrawY = Math.min(0, h - this.bgDrawH);
      this.bgImage.setPosition(this.bgDrawX + this.bgDrawW * 0.5, this.bgDrawY + this.bgDrawH * 0.5).setDisplaySize(this.bgDrawW, this.bgDrawH);
      const boardLeft = Math.max(24, this.bgToScreen(0.225, 0.22).x);
      const boardRight = Math.min(w - 110, this.bgToScreen(0.755, 0.22).x);
      const boardTop = Math.max(62, this.bgToScreen(0.49, 0.225).y);
      const boardBottom = Math.min(h * 0.69, this.bgToScreen(0.49, 0.665).y);
      const boardCenterX = (boardLeft + boardRight) * 0.5;
      const boardW = Math.max(280, boardRight - boardLeft);
      const boardH = Math.max(180, boardBottom - boardTop);
      this.boardTitleText.setPosition(boardCenterX, boardTop + Math.min(20, boardH * 0.08));
      const titleFontSize = Math.max(13, Math.min(22, Math.round(boardW * 0.028)));
      this.boardTitleText.setFontSize(`${titleFontSize}px`);
      const gridTop = boardTop + Math.max(30, boardH * 0.16);
      const gridH = Math.max(130, boardBottom - gridTop - 6);
      const cellW = boardW / 3;
      const cellH = gridH / 2;
      const cardScale = Math.max(0.5, Math.min(1.06, Math.min((cellW - 14) / 166, (cellH - 12) / 104)));
      this.boardCards.forEach((card, idx) => {
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        const cx = boardLeft + cellW * (col + 0.5);
        const cy = gridTop + cellH * (row + 0.5);
        card.baseScale = cardScale;
        card.container.setPosition(cx, cy).setScale(cardScale);
      });
      const deskY = Math.min(h - 38, this.bgToScreen(0.5, 0.89).y);
      const propScaleBase = Math.max(0.28, Math.min(0.58, Math.min(w / 1280, h / 720) * 0.54));
      const radioX = Math.max(66, Math.min(w * 0.16, this.bgToScreen(0.16, 0.84).x));
      const radioY = deskY - propScaleBase * 24;
      this.radioSprite.setPosition(radioX, radioY).setScale(propScaleBase * 0.92).setData("baseScale", propScaleBase * 0.92);
      this.radioLabel.setPosition(radioX, Math.min(h - 14, radioY + propScaleBase * 124));
      const nbX = Math.max(radioX + 120, Math.min(w * 0.42, this.bgToScreen(0.39, 0.9).x));
      const nbY = deskY + propScaleBase * 8;
      this.notebookSprite.setPosition(nbX, nbY).setScale(propScaleBase * 0.98).setData("baseScale", propScaleBase * 0.98);
      this.notebookLabel.setPosition(nbX, Math.min(h - 14, nbY + propScaleBase * 98));
      this.notebookStars.forEach((star, i) => {
        const col = i % 3;
        const row = Math.floor(i / 3);
        const sx = nbX + (col - 1) * (24 * propScaleBase * 1.45);
        const sy = nbY + (row === 0 ? -12 : 12) * (propScaleBase * 1.45);
        star.setPosition(sx, sy).setDisplaySize(22 * propScaleBase * 1.5, 22 * propScaleBase * 1.5);
      });
      const kpX = Math.min(w - 54, Math.max(boardRight + 48, this.bgToScreen(0.835, 0.51).x));
      const kpY = Math.max(120, Math.min(h * 0.56, this.bgToScreen(0.835, 0.51).y));
      const kpScale = propScaleBase * 0.78;
      this.keypadSprite.setPosition(kpX, kpY).setScale(kpScale).setData("baseScale", kpScale);
      this.keypadLed.setPosition(kpX, kpY + kpScale * 86);
      this.keypadLedHalo.setPosition(kpX, kpY + kpScale * 86);
      this.keypadLabel.setPosition(kpX, kpY + kpScale * 144);
      this.layoutStickyDeskNotes(w, h, deskY, propScaleBase);
      this.flashlightOverlay.setPosition(w / 2, h / 2).setDisplaySize(w, h);
      this.blackoutFlash.setPosition(w / 2, h / 2).setSize(w, h);
    }
    layoutStickyDeskNotes(w, h, deskY, propScale) {
      const startX = Math.max(w * 0.57, this.bgToScreen(0.58, 0.89).x);
      const endX = Math.min(w - 42, this.bgToScreen(0.88, 0.89).x);
      const span = Math.max(150, endX - startX);
      const noteScale = Math.max(0.62, Math.min(1, propScale * 1.85));
      this.stickyDeskNotes.forEach((note, idx) => {
        const t = this.stickyDeskNotes.length <= 1 ? 0.5 : idx / 5;
        const nx = startX + t * span;
        const ny = Math.min(h - 32, deskY + (idx % 2 === 0 ? -12 : 14));
        note.container.setPosition(nx, ny).setScale(noteScale);
      });
    }
    refreshVisualState() {
      let solvedCount = 0;
      let honorCount = 0;
      this.boardCards.forEach((card) => {
        const challenge = this.challenges.find((c) => c.id === card.id);
        const prog = this.progressMap.get(card.id);
        if (challenge) {
          card.headerText.setText(`${card.id}. ${challenge.shortTitle}`);
          card.previewText.setText(challenge.boardPreview);
        }
        const totalQ = challenge?.questions.length ?? 3;
        const doneQ = prog?.currentQuestionIndex ?? 0;
        if (prog?.solved) {
          solvedCount++;
          if (prog.honorRoll) honorCount++;
          card.paperBg.setFillStyle(15268328, 0.98);
          card.paperBg.setStrokeStyle(2.5, 2783816, 1);
          card.pinDot.setFillStyle(2792796, 1);
          card.statusBadge.setText(`CLUE #${card.id}: ${prog.codeChar}`).setColor("#ffffff").setBackgroundColor("#247a47");
          card.starSprite.setVisible(prog.honorRoll);
        } else if (doneQ > 0) {
          card.paperBg.setFillStyle(16774356, 0.98);
          card.paperBg.setStrokeStyle(2.5, 12088091, 1);
          card.pinDot.setFillStyle(15243555, 1);
          card.statusBadge.setText(`${doneQ}/${totalQ} DONE`).setColor("#543308").setBackgroundColor("#ffd880");
          card.starSprite.setVisible(false);
        } else {
          card.paperBg.setFillStyle(16775394, 0.97);
          card.paperBg.setStrokeStyle(2.5, 4140575, 1);
          card.pinDot.setFillStyle(14239803, 1);
          card.statusBadge.setText(`0/${totalQ} \u2022 TAP`).setColor("#6e4e2a").setBackgroundColor("#f3e3b4");
          card.starSprite.setVisible(false);
        }
      });
      this.notebookStars.forEach((star, idx) => {
        star.setVisible(idx < honorCount);
      });
      if (this.doorUnlockProgress > 0) {
        this.keypadLed.setFillStyle(3991675, 1);
        this.keypadLedHalo.setFillStyle(3991675, 0.45);
        this.keypadLabel.setText("DOOR UNLOCKED!");
        this.keypadLabel.setBackgroundColor("rgba(20, 145, 72, 0.98)");
      } else if (solvedCount >= 6) {
        this.keypadLed.setFillStyle(3991675, 1);
        this.keypadLedHalo.setFillStyle(3991675, 0.22);
        this.keypadLabel.setText("UNLOCK DOOR!");
        this.keypadLabel.setBackgroundColor("rgba(24, 118, 62, 0.95)");
      } else {
        this.keypadLed.setFillStyle(16730955, 1);
        this.keypadLedHalo.setAlpha(0);
        this.keypadLabel.setText(`Keypad (${solvedCount}/6)`);
        this.keypadLabel.setBackgroundColor("rgba(26, 36, 52, 0.88)");
      }
      this.rebuildStickyNotes();
    }
    rebuildStickyNotes() {
      this.stickyDeskNotes.forEach((n) => n.container.destroy());
      this.stickyDeskNotes = [];
      const solvedList = Array.from(this.progressMap.values()).filter((p) => p.solved).sort((a, b) => a.solvedOrder - b.solvedOrder);
      const tilts = [-0.08, 0.06, -0.05, 0.09, -0.06, 0.05];
      solvedList.forEach((prog, idx) => {
        const def = this.challenges.find((c) => c.id === prog.id);
        const colorHex = def?.stickyColor ?? "#FFE566";
        const colorNum = import_phaser.default.Display.Color.HexStringToColor(colorHex).color;
        const container = this.add.container(0, 0).setDepth(24 + idx).setRotation(tilts[idx % tilts.length]);
        const shadow = this.add.rectangle(3, 4, 58, 60, 2825490, 0.28);
        const sheet = this.add.rectangle(0, 0, 58, 60, colorNum, 1).setStrokeStyle(1.8, 6046504, 0.85);
        const topStrip = this.add.rectangle(0, -23, 56, 12, 0, 0.08);
        const lockTag = this.add.text(0, -21, `#${prog.id}`, {
          fontFamily: "VarelaRound, sans-serif",
          fontSize: "11px",
          color: "#3a2b1a"
        }).setOrigin(0.5, 0.5);
        const charText = this.add.text(0, 6, prog.codeChar, {
          fontFamily: "SpaceMono, monospace",
          fontSize: "26px",
          color: "#1b140d"
        }).setOrigin(0.5, 0.5);
        container.add([shadow, sheet, topStrip, lockTag, charText]);
        this.stickyDeskNotes.push({ id: prog.id, container });
      });
      const w = this.scale.width;
      const h = this.scale.height;
      const deskY = Math.min(h - 38, this.bgToScreen(0.5, 0.89).y);
      const propScaleBase = Math.max(0.28, Math.min(0.58, Math.min(w / 1280, h / 720) * 0.54));
      this.layoutStickyDeskNotes(w, h, deskY, propScaleBase);
    }
    setMusicPlaying(active, trackLabel) {
      this.musicActive = active;
      if (trackLabel) {
        this.radioTrackLabel = trackLabel;
      }
      if (this.radioLabel) {
        this.radioLabel.setText(active ? this.radioTrackLabel : "Radio (Off)");
      }
    }
    setModalOpen(open) {
      this.modalOpen = open;
    }
    resetDoorState() {
      this.doorUnlockProgress = 0;
      this.doorUnlockGraphics?.clear();
      this.confettiParticles = [];
      this.confettiGraphics?.clear();
    }
    triggerCelebrationBurst(originX, originY, count = 44) {
      const w = this.scale.width;
      const h = this.scale.height;
      const ox = originX ?? w * 0.5;
      const oy = originY ?? h * 0.45;
      const colors = [16770406, 3991675, 16744104, 7327999, 16757575, 13936127];
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 110 + Math.random() * 290;
        this.confettiParticles.push({
          x: ox + (Math.random() - 0.5) * 40,
          y: oy + (Math.random() - 0.5) * 30,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 130,
          w: 6 + Math.random() * 6,
          h: 4 + Math.random() * 5,
          color: colors[i % colors.length],
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 10,
          life: 0,
          maxLife: 1.05 + Math.random() * 0.65
        });
      }
    }
    playDoorUnlockAnimation(onComplete) {
      this.doorUnlockProgress = 0.01;
      this.setPowerOutage(false, false);
      this.setModalOpen(true);
      if (this.keypadLed) {
        this.keypadLed.setFillStyle(3991675, 1);
      }
      if (this.keypadLedHalo) {
        this.keypadLedHalo.setFillStyle(3991675, 0.55);
        this.tweens.add({
          targets: this.keypadLedHalo,
          scale: 2.2,
          alpha: 0.15,
          duration: 420,
          yoyo: true,
          repeat: 2
        });
      }
      if (this.keypadLabel) {
        this.keypadLabel.setText("ACCESS GRANTED!");
        this.keypadLabel.setBackgroundColor("rgba(20, 145, 72, 0.98)");
      }
      this.cameras.main.shake(120, 25e-4);
      const doorState = { t: 0.02 };
      this.tweens.add({
        targets: doorState,
        t: 1,
        duration: 1450,
        ease: "Cubic.easeOut",
        onUpdate: () => {
          this.doorUnlockProgress = doorState.t;
        },
        onComplete: () => {
          this.doorUnlockProgress = 1;
          const doorCenter = this.bgToScreen(0.92, 0.48);
          this.triggerCelebrationBurst(doorCenter.x - 40, doorCenter.y, 65);
          this.time.delayedCall(380, () => {
            onComplete();
          });
        }
      });
    }
    setPowerOutage(active, animate = true) {
      this.powerOutage = active;
      if (!this.flashlightOverlay) return;
      if (!active) {
        this.flashlightOverlay.setVisible(false);
        this.blackoutFlash.setAlpha(0);
        return;
      }
      this.flashlightOverlay.setVisible(true);
      this.renderFlashlightTexture(this.scale.width, this.scale.height);
      if (animate) {
        this.tweens.killTweensOf(this.blackoutFlash);
        this.blackoutFlash.setAlpha(0.85);
        this.tweens.chain({
          targets: this.blackoutFlash,
          tweens: [
            { alpha: 0.15, duration: 75 },
            { alpha: 0.92, duration: 95 },
            { alpha: 0.25, duration: 85 },
            { alpha: 0.88, duration: 110 },
            { alpha: 0, duration: 240 }
          ]
        });
      } else {
        this.blackoutFlash.setAlpha(0);
      }
    }
    triggerChalkDust() {
      const w = this.scale.width;
      const h = this.scale.height;
      this.cameras.main.shake(170, 4e-3);
      for (let i = 0; i < 36; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 45 + Math.random() * 190;
        this.dustPuffs.push({
          x: w * 0.5 + (Math.random() - 0.5) * w * 0.32,
          y: h * 0.48 + (Math.random() - 0.5) * h * 0.22,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 25,
          radius: 14 + Math.random() * 34,
          alpha: 0.72 + Math.random() * 0.24,
          life: 0,
          maxLife: 0.7 + Math.random() * 0.45
        });
      }
    }
    getFlashlightPosition() {
      return { x: Math.round(this.smoothLightX), y: Math.round(this.smoothLightY) };
    }
    renderDoorUnlockOverlay() {
      if (!this.doorUnlockGraphics) return;
      this.doorUnlockGraphics.clear();
      const t = this.doorUnlockProgress;
      if (t <= 0) return;
      const topL = this.bgToScreen(0.882, 0.145);
      const topR = this.bgToScreen(0.985, 0.08);
      const botR = this.bgToScreen(0.985, 0.935);
      const botL = this.bgToScreen(0.882, 0.865);
      const openAmt = import_phaser.default.Math.Clamp((t - 0.15) / 0.85, 0, 1);
      if (t < 0.45) {
        const handlePos = this.bgToScreen(0.955, 0.605);
        const sparkAlpha = Math.sin(t / 0.45 * Math.PI);
        this.doorUnlockGraphics.fillStyle(8257458, sparkAlpha * 0.85);
        this.doorUnlockGraphics.fillCircle(handlePos.x, handlePos.y, 12 + t * 44);
        this.doorUnlockGraphics.fillStyle(16777215, sparkAlpha * 0.95);
        this.doorUnlockGraphics.fillCircle(handlePos.x, handlePos.y, 6 + t * 14);
      }
      if (openAmt <= 0) return;
      const slitXTop = import_phaser.default.Math.Linear(topR.x, topL.x, openAmt * 0.72);
      const slitXBot = import_phaser.default.Math.Linear(botR.x, botL.x, openAmt * 0.72);
      const slitYTop = import_phaser.default.Math.Linear(topR.y, topL.y, openAmt * 0.72);
      const slitYBot = import_phaser.default.Math.Linear(botR.y, botL.y, openAmt * 0.72);
      this.doorUnlockGraphics.fillStyle(16774863, Math.min(0.96, openAmt * 1.15));
      this.doorUnlockGraphics.beginPath();
      this.doorUnlockGraphics.moveTo(slitXTop, slitYTop);
      this.doorUnlockGraphics.lineTo(topR.x, topR.y);
      this.doorUnlockGraphics.lineTo(botR.x, botR.y);
      this.doorUnlockGraphics.lineTo(slitXBot, slitYBot);
      this.doorUnlockGraphics.closePath();
      this.doorUnlockGraphics.fillPath();
      const w = this.scale.width;
      const h = this.scale.height;
      const beamReachX = import_phaser.default.Math.Linear(topL.x, w * 0.28, openAmt);
      this.doorUnlockGraphics.fillStyle(16771484, openAmt * 0.24);
      this.doorUnlockGraphics.beginPath();
      this.doorUnlockGraphics.moveTo(slitXTop, slitYTop);
      this.doorUnlockGraphics.lineTo(beamReachX, h * 0.34);
      this.doorUnlockGraphics.lineTo(beamReachX - 60, h);
      this.doorUnlockGraphics.lineTo(slitXBot, slitYBot);
      this.doorUnlockGraphics.closePath();
      this.doorUnlockGraphics.fillPath();
      this.doorUnlockGraphics.lineStyle(4, 16777215, openAmt * 0.9);
      this.doorUnlockGraphics.beginPath();
      this.doorUnlockGraphics.moveTo(slitXTop, slitYTop);
      this.doorUnlockGraphics.lineTo(slitXBot, slitYBot);
      this.doorUnlockGraphics.strokePath();
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      const w = this.scale.width;
      const h = this.scale.height;
      this.ambientGraphics.clear();
      const moteColor = this.powerOutage ? 14280959 : 16774340;
      for (const m of this.ambientMotes) {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.x > w + 10) m.x = -10;
        if (m.y < -10) m.y = h * 0.85;
        if (m.y > h * 0.88) m.y = 0;
        this.ambientGraphics.fillStyle(moteColor, this.powerOutage ? m.alpha * 0.45 : m.alpha);
        this.ambientGraphics.fillCircle(m.x, m.y, m.r);
      }
      if (this.musicActive && !this.modalOpen && this.radioSprite) {
        this.noteSpawnTimer += dt;
        if (this.noteSpawnTimer >= 1.35) {
          this.noteSpawnTimer = 0;
          const symbols = ["\u266A", "\u266B", "\u2669"];
          const sym = symbols[Math.floor(Math.random() * symbols.length)];
          const noteText = this.add.text(this.radioSprite.x + (Math.random() - 0.5) * 32, this.radioSprite.y - 38, sym, {
            fontFamily: "VarelaRound, sans-serif",
            fontSize: "18px",
            color: this.powerOutage ? "#ffe79e" : "#3e2a18"
          }).setDepth(23).setAlpha(0.85);
          this.musicNotes.push({
            text: noteText,
            vx: (Math.random() - 0.5) * 18,
            vy: -26 - Math.random() * 14,
            life: 0,
            maxLife: 1.6
          });
        }
      }
      for (let i = this.musicNotes.length - 1; i >= 0; i--) {
        const n = this.musicNotes[i];
        n.life += dt;
        n.text.x += n.vx * dt;
        n.text.y += n.vy * dt;
        n.text.setAlpha(Math.max(0, 1 - n.life / n.maxLife));
        if (n.life >= n.maxLife) {
          n.text.destroy();
          this.musicNotes.splice(i, 1);
        }
      }
      this.ledPulseTime += dt * 4;
      if (this.keypadLed) {
        const pulse = 0.68 + 0.32 * Math.sin(this.ledPulseTime);
        this.keypadLed.setAlpha(pulse);
      }
      if (this.doorUnlockProgress > 0) {
        this.renderDoorUnlockOverlay();
      }
      this.chalkDustGraphics.clear();
      for (let i = this.dustPuffs.length - 1; i >= 0; i--) {
        const p = this.dustPuffs[i];
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.radius += 26 * dt;
        const ratio = 1 - p.life / p.maxLife;
        if (ratio <= 0) {
          this.dustPuffs.splice(i, 1);
          continue;
        }
        this.chalkDustGraphics.fillStyle(16250347, p.alpha * ratio);
        this.chalkDustGraphics.fillCircle(p.x, p.y, p.radius);
      }
      if (this.confettiGraphics) {
        this.confettiGraphics.clear();
        for (let i = this.confettiParticles.length - 1; i >= 0; i--) {
          const c = this.confettiParticles[i];
          c.life += dt;
          c.vy += 360 * dt;
          c.vx *= 0.985;
          c.x += c.vx * dt;
          c.y += c.vy * dt;
          c.rot += c.vrot * dt;
          const ratio = 1 - c.life / c.maxLife;
          if (ratio <= 0) {
            this.confettiParticles.splice(i, 1);
            continue;
          }
          this.confettiGraphics.fillStyle(c.color, Math.min(1, ratio * 1.4));
          this.confettiGraphics.fillRect(c.x - c.w * 0.5, c.y - c.h * 0.5, c.w, c.h);
        }
      }
      if (this.powerOutage && this.flashlightOverlay.visible && this.flashlightCanvasTex) {
        this.smoothLightX += (this.pointerX - this.smoothLightX) * Math.min(1, dt * 14);
        this.smoothLightY += (this.pointerY - this.smoothLightY) * Math.min(1, dt * 14);
        this.renderFlashlightTexture(w, h);
      }
    }
    renderFlashlightTexture(viewW, viewH) {
      const tex = this.flashlightCanvasTex;
      if (!tex) return;
      const ctx = tex.getContext();
      const cw = tex.width;
      const ch = tex.height;
      ctx.clearRect(0, 0, cw, ch);
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "rgba(7, 11, 24, 0.84)";
      ctx.fillRect(0, 0, cw, ch);
      const lx = this.smoothLightX / Math.max(1, viewW) * cw;
      const ly = this.smoothLightY / Math.max(1, viewH) * ch;
      const outerRadius = Math.max(185, Math.min(cw, ch) * 0.68);
      ctx.globalCompositeOperation = "destination-out";
      const holeGrad = ctx.createRadialGradient(lx, ly, outerRadius * 0.24, lx, ly, outerRadius);
      holeGrad.addColorStop(0, "rgba(0, 0, 0, 1)");
      holeGrad.addColorStop(0.68, "rgba(0, 0, 0, 0.96)");
      holeGrad.addColorStop(0.88, "rgba(0, 0, 0, 0.45)");
      holeGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = holeGrad;
      ctx.beginPath();
      ctx.arc(lx, ly, outerRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";
      const warmGrad = ctx.createRadialGradient(lx, ly, 6, lx, ly, outerRadius * 0.95);
      warmGrad.addColorStop(0, "rgba(255, 250, 224, 0.22)");
      warmGrad.addColorStop(0.55, "rgba(255, 236, 178, 0.09)");
      warmGrad.addColorStop(1, "rgba(255, 224, 150, 0)");
      ctx.fillStyle = warmGrad;
      ctx.beginPath();
      ctx.arc(lx, ly, outerRadius * 0.95, 0, Math.PI * 2);
      ctx.fill();
      tex.refresh();
    }
  };

  // src/platform.ts
  var STORAGE_KEY = "algebra_lab_escape_v1";
  var memoryStore = /* @__PURE__ */ new Map();
  async function safeGet(key) {
    try {
      const pf = window.pillowfort?.storage;
      if (pf?.getItem) {
        const result = await Promise.race([
          Promise.resolve(pf.getItem(key)),
          new Promise((resolve) => setTimeout(() => resolve(null), 600))
        ]);
        if (typeof result === "string") return result;
      }
    } catch {
    }
    try {
      return window.localStorage.getItem(key);
    } catch {
      return memoryStore.get(key) ?? null;
    }
  }
  async function safeSet(key, value) {
    memoryStore.set(key, value);
    try {
      const pf = window.pillowfort?.storage;
      if (pf?.setItem) {
        await Promise.resolve(pf.setItem(key, value));
        return;
      }
    } catch {
    }
    try {
      window.localStorage.setItem(key, value);
    } catch {
    }
  }
  async function loadSaveRecord() {
    const raw = await safeGet(STORAGE_KEY);
    if (!raw) {
      return { bestTimeRemaining: 0, bestHonorStars: 0, escapesCount: 0 };
    }
    try {
      const parsed = JSON.parse(raw);
      return {
        bestTimeRemaining: typeof parsed.bestTimeRemaining === "number" ? parsed.bestTimeRemaining : 0,
        bestHonorStars: typeof parsed.bestHonorStars === "number" ? parsed.bestHonorStars : 0,
        escapesCount: typeof parsed.escapesCount === "number" ? parsed.escapesCount : 0
      };
    } catch {
      return { bestTimeRemaining: 0, bestHonorStars: 0, escapesCount: 0 };
    }
  }
  async function saveEscapeRecord(timeRemaining, honorStars) {
    const prev = await loadSaveRecord();
    const next = {
      bestTimeRemaining: Math.max(prev.bestTimeRemaining, Math.round(timeRemaining)),
      bestHonorStars: Math.max(prev.bestHonorStars, honorStars),
      escapesCount: prev.escapesCount + 1
    };
    await safeSet(STORAGE_KEY, JSON.stringify(next));
    return next;
  }

  // src/puzzles.ts
  var STICKY_COLORS = [
    "#FFE566",
    // sunny yellow
    "#FF9FB2",
    // pastel pink
    "#9AE5B5",
    // mint green
    "#8FD3FE",
    // sky blue
    "#FFC680",
    // warm peach
    "#D4B3FF"
    // soft lavender
  ];
  var VARIANTS = [
    {
      challenges: [
        {
          id: 1,
          shortTitle: "Vocabulary",
          fullTitle: "Lock 1: Algebra Vocabulary",
          solTag: "SOL 6.PFA.3a",
          boardPreview: "4x + 7",
          codeChar: "4",
          stickyColor: STICKY_COLORS[0],
          questions: [
            {
              kind: "vocab",
              expression: "4x + 7",
              prompt: "Match each part of the algebraic expression to its vocabulary term.",
              chips: ["x", "4", "7", "4x + 7"],
              answers: {
                variable: "x",
                coefficient: "4",
                constant: "7",
                expression: "4x + 7"
              },
              hint: "A variable is the letter, a coefficient multiplies the variable, the constant term has no variable, and the whole phrase is the expression.",
              revealAnswer: "Variable: x \u2022 Coefficient: 4 \u2022 Constant Term: 7 \u2022 Expression: 4x + 7."
            },
            {
              kind: "typein",
              prompt: "Type the COEFFICIENT in the expression shown below.",
              displayMath: "9y + 2",
              inputPrefix: "Coefficient =",
              placeholder: "e.g. 5",
              inputMode: "numeric",
              acceptedAnswers: ["9", "+9"],
              hint: "The coefficient is the number multiplied directly in front of the variable.",
              revealAnswer: "Answer: 9 \u2014 Because 9 is the number multiplying the variable y."
            },
            {
              kind: "typein",
              prompt: "Type the VARIABLE in the algebraic expression shown below.",
              displayMath: "5m + 11",
              inputPrefix: "Variable =",
              placeholder: "letter",
              inputMode: "text",
              acceptedAnswers: ["m"],
              hint: "Look for the letter that represents an unknown value.",
              revealAnswer: "Answer: m \u2014 The letter m is the variable in 5m + 11."
            }
          ],
          bonusTrivia: {
            question: 'The word "algebra" comes from the 9th-century Arabic book title "al-jabr". What does "al-jabr" mean?',
            options: [
              { id: "t1_a", text: "Reunion of broken parts" },
              { id: "t1_b", text: "Counting stars at night" },
              { id: "t1_c", text: "Secret geometry code" }
            ],
            correctOptionId: "t1_a",
            funFact: 'Mathematician Al-Khwarizmi wrote "al-jabr" around 820 CE\u2014the word literally means restoring or balancing broken parts, just like balancing an equation!'
          }
        },
        {
          id: 2,
          shortTitle: "Algebra Tiles",
          fullTitle: "Lock 2: Algebra Tile Model",
          solTag: "SOL 6.PFA.3b",
          boardPreview: "2x + 3 = 9",
          codeChar: "A",
          stickyColor: STICKY_COLORS[1],
          questions: [
            {
              kind: "tiles",
              equation: "2x + 3 = 9",
              prompt: "Choose the Algebra Tile balance mat that models the equation 2x + 3 = 9.",
              options: [
                {
                  id: "opt_a",
                  label: "Model A",
                  left: { posX: 2, negX: 0, posOne: 3, negOne: 0 },
                  right: { posX: 0, negX: 0, posOne: 9, negOne: 0 }
                },
                {
                  id: "opt_b",
                  label: "Model B",
                  left: { posX: 3, negX: 0, posOne: 2, negOne: 0 },
                  right: { posX: 0, negX: 0, posOne: 9, negOne: 0 }
                },
                {
                  id: "opt_c",
                  label: "Model C",
                  left: { posX: 2, negX: 0, posOne: 0, negOne: 3 },
                  right: { posX: 0, negX: 0, posOne: 9, negOne: 0 }
                },
                {
                  id: "opt_d",
                  label: "Model D",
                  left: { posX: 2, negX: 0, posOne: 3, negOne: 0 },
                  right: { posX: 0, negX: 0, posOne: 6, negOne: 0 }
                }
              ],
              correctOptionId: "opt_a",
              hint: "Count the green +x bars and yellow +1 squares on the left side, and make sure the right side matches the total positive unit squares.",
              revealAnswer: "Answer: Model A \u2014 It has 2 green +x bars and 3 yellow +1 squares on the left, balanced with 9 yellow +1 squares on the right."
            },
            {
              kind: "typein",
              prompt: "A balance mat shows 3 green +x bars on the left and 12 yellow +1 squares on the right. Type the value of x!",
              displayMath: "3x = 12",
              inputPrefix: "x =",
              placeholder: "?",
              inputMode: "numeric",
              acceptedAnswers: ["4", "+4"],
              hint: "Share the 12 unit squares equally among the 3 green +x bars.",
              revealAnswer: "Answer: x = 4 \u2014 Dividing 12 unit squares into 3 equal groups gives 4 per x bar."
            },
            {
              kind: "mcq",
              prompt: "You have 1 green +x bar and 4 yellow +1 squares balanced with 10 yellow +1 squares. What should you remove from BOTH sides to isolate x?",
              displayMath: "x + 4 = 10",
              options: [
                { id: "q2_a", text: "Remove 4 yellow +1 squares from both sides" },
                { id: "q2_b", text: "Add 4 yellow +1 squares to both sides" },
                { id: "q2_c", text: "Remove 10 yellow +1 squares from the left only" },
                { id: "q2_d", text: "Remove the green +x bar from the left" }
              ],
              correctOptionId: "q2_a",
              hint: "To keep the scale balanced and get x alone, undo the +4 tiles on both sides.",
              revealAnswer: "Answer: Remove 4 yellow +1 squares from both sides \u2014 That leaves x alone on the left and 6 squares on the right."
            }
          ],
          bonusTrivia: {
            question: 'Why did mathematician Robert Recorde invent the equals sign "=" in 1557 using two parallel lines?',
            options: [
              { id: "t2_a", text: "Because no two things can be more equal" },
              { id: "t2_b", text: "Because they looked like train tracks" },
              { id: "t2_c", text: "Because his quill had two tips" }
            ],
            correctOptionId: "t2_a",
            funFact: 'Recorde wrote that he chose twin parallel lines of the exact same length "because no two things can be more equal" \u2014 and he was tired of writing out "is equal to"!'
          }
        },
        {
          id: 3,
          shortTitle: "Solve It",
          fullTitle: "Lock 3: One-Step Equation",
          solTag: "SOL 6.PFA.3c",
          boardPreview: "x + 8 = 15",
          codeChar: "7",
          stickyColor: STICKY_COLORS[2],
          questions: [
            {
              kind: "onestep",
              story: "Maya scored x points in the first half of the basketball game and 8 points in the second half for 15 points total.",
              equation: "x + 8 = 15",
              variable: "x",
              answer: 7,
              quickChoices: [5, 7, 9, 23],
              hint: "Use the inverse operation: subtract 8 from both sides of the equation to isolate x.",
              revealAnswer: "Answer: x = 7 \u2014 Subtract 8 from both sides: 15 - 8 = 7."
            },
            {
              kind: "typein",
              prompt: "Solve this one-step equation and type the value of m.",
              displayMath: "m - 9 = 14",
              inputPrefix: "m =",
              placeholder: "?",
              inputMode: "numeric",
              acceptedAnswers: ["23", "+23"],
              hint: "What is the opposite (inverse) of subtracting 9? Apply it to both sides!",
              revealAnswer: "Answer: m = 23 \u2014 Add 9 to both sides: 14 + 9 = 23."
            },
            {
              kind: "typein",
              prompt: "Solve for k by typing your answer below.",
              displayMath: "4k = 36",
              inputPrefix: "k =",
              placeholder: "?",
              inputMode: "numeric",
              acceptedAnswers: ["9", "+9"],
              hint: "Since k is multiplied by 4, divide both sides by 4.",
              revealAnswer: "Answer: k = 9 \u2014 Divide both sides by 4: 36 \xF7 4 = 9."
            }
          ],
          bonusTrivia: {
            question: "Zero wasn\u2019t always treated as a real number! Which ancient civilization first developed rules for arithmetic with zero?",
            options: [
              { id: "t3_a", text: "Ancient India" },
              { id: "t3_b", text: "Ancient Rome" },
              { id: "t3_c", text: "Medieval Vikings" }
            ],
            correctOptionId: "t3_a",
            funFact: "Indian mathematician Brahmagupta wrote the first formal rules for adding, subtracting, and multiplying with zero in 628 CE!"
          }
        },
        {
          id: 4,
          shortTitle: "Spot Mistake",
          fullTitle: "Lock 4: Spot the Mistake",
          solTag: "SOL 6.PFA.3d",
          boardPreview: "x + 6 = 14 ?",
          codeChar: "L",
          stickyColor: STICKY_COLORS[3],
          questions: [
            {
              kind: "mistake",
              equation: "x + 6 = 14",
              studentName: "Jordan",
              steps: [
                { stepNumber: 1, label: "Step 1", math: "x + 6 = 14" },
                { stepNumber: 2, label: "Step 2", math: "x + 6 + 6 = 14 + 6" },
                { stepNumber: 3, label: "Step 3", math: "x = 20" }
              ],
              wrongStepNumber: 2,
              explanations: [
                { id: "exp_1", text: "Added 6 to both sides instead of subtracting 6 from both sides." },
                { id: "exp_2", text: "Multiplied by 6 instead of dividing by 6." },
                { id: "exp_3", text: "Only changed the left side and forgot the right side." }
              ],
              correctExplanationId: "exp_1",
              hint: 'Look closely at Step 2: to undo "+ 6", check whether Jordan used the inverse operation.',
              revealAnswer: "Answer: Step 2 \u2014 Jordan added 6 to both sides instead of subtracting 6 from both sides."
            },
            {
              kind: "typein",
              prompt: "Now fix Jordan\u2019s work! Type the TRUE solution to the equation.",
              displayMath: "x + 6 = 14",
              inputPrefix: "x =",
              placeholder: "?",
              inputMode: "numeric",
              acceptedAnswers: ["8", "+8"],
              hint: "Subtract 6 from both sides of the original equation.",
              revealAnswer: "Answer: x = 8 \u2014 Subtracting 6 from both sides gives 14 - 6 = 8."
            },
            {
              kind: "mcq",
              prompt: "Taylor solved x - 5 = 11 and got x = 6. What mistake did Taylor make?",
              displayMath: "x - 5 = 11  \u2192  x = 6 ?",
              options: [
                { id: "q4_a", text: "Subtracted 5 from 11 instead of adding 5 to both sides" },
                { id: "q4_b", text: "Multiplied 11 by 5 instead of dividing" },
                { id: "q4_c", text: "No mistake \u2014 6 minus 5 equals 11" },
                { id: "q4_d", text: "Added 11 to both sides" }
              ],
              correctOptionId: "q4_a",
              hint: 'Plug x = 6 back into x - 5 = 11. What operation actually undoes "- 5"?',
              revealAnswer: "Answer: Subtracted 5 from 11 instead of adding 5 \u2014 The real solution is x = 16."
            }
          ],
          bonusTrivia: {
            question: "What is the ONLY number in the English language whose letters are spelled in alphabetical order?",
            options: [
              { id: "t4_a", text: "Forty" },
              { id: "t4_b", text: "Eight" },
              { id: "t4_c", text: "Twelve" }
            ],
            correctOptionId: "t4_a",
            funFact: 'F-O-R-T-Y goes straight in alphabetical order! And "ONE" is the only number spelled in reverse alphabetical order!'
          }
        },
        {
          id: 5,
          shortTitle: "Number Line",
          fullTitle: "Lock 5: Inequality Graph",
          solTag: "SOL 6.PFA.4a",
          boardPreview: "\u2190\u2014\u25CF\u2501\u2501\u2501\u2192",
          codeChar: "2",
          stickyColor: STICKY_COLORS[4],
          questions: [
            {
              kind: "numberline",
              min: -6,
              max: 6,
              boundary: -2,
              closedCircle: true,
              direction: "right",
              options: [
                { id: "nl_a", text: "x \u2265 -2" },
                { id: "nl_b", text: "x > -2" },
                { id: "nl_c", text: "x \u2264 -2" },
                { id: "nl_d", text: "x < -2" }
              ],
              correctOptionId: "nl_a",
              hint: "Check whether the circle is solid (includes the boundary) or open, and which direction the shaded arrow points.",
              revealAnswer: 'Answer: x \u2265 -2 \u2014 Solid circle means "or equal to", and the arrow pointing right means "greater than".'
            },
            {
              kind: "mcq",
              prompt: "When graphing x > 5 on a number line, which circle and arrow should you draw?",
              displayMath: "x > 5",
              options: [
                { id: "q5_a", text: "Open circle at 5, arrow pointing right" },
                { id: "q5_b", text: "Closed circle at 5, arrow pointing right" },
                { id: "q5_c", text: "Open circle at 5, arrow pointing left" },
                { id: "q5_d", text: "Closed circle at 5, arrow pointing left" }
              ],
              correctOptionId: "q5_a",
              hint: 'Notice there is NO "or equal to" bar under ">", and greater numbers sit to the right.',
              revealAnswer: "Answer: Open circle at 5, arrow pointing right \u2014 5 is not included, and numbers greater than 5 are to the right."
            },
            {
              kind: "typein",
              prompt: "Type ANY number that satisfies the inequality below!",
              displayMath: "x \u2265 -2",
              inputPrefix: "x =",
              placeholder: "any valid #",
              inputMode: "numeric",
              inequalityRule: { op: ">=", boundary: -2 },
              hint: "Pick -2 itself or any number to the right of -2 on the number line.",
              revealAnswer: "Example Answers: -2, 0, 1, 5, or any number greater than or equal to -2!"
            }
          ],
          bonusTrivia: {
            question: 'The "<" and ">" symbols were first printed in 1631. How many numbers are in the solution set of x > 0?',
            options: [
              { id: "t5_a", text: "Infinitely many!" },
              { id: "t5_b", text: "Exactly 100" },
              { id: "t5_c", text: "Only 9" }
            ],
            correctOptionId: "t5_a",
            funFact: "An inequality arrow goes on forever! Even between 0 and 1 alone, there are infinitely many decimals and fractions!"
          }
        },
        {
          id: 6,
          shortTitle: "Solution Set",
          fullTitle: "Lock 6: Solution Set",
          solTag: "SOL 6.PFA.4e",
          boardPreview: "x > 2",
          codeChar: "9",
          stickyColor: STICKY_COLORS[5],
          questions: [
            {
              kind: "solutionset",
              inequality: "x > 2",
              prompt: "Select EVERY number in the set below that makes the inequality x > 2 true.",
              candidates: [-3, 0, 2, 5, 7],
              correctValues: [5, 7],
              hint: "Test each number by substituting it for x. Remember: a number is NOT strictly greater than itself!",
              revealAnswer: "Answer: 5 and 7 \u2014 Only 5 and 7 are strictly greater than 2 (2 > 2 is false)."
            },
            {
              kind: "typein",
              prompt: "Type ANY whole number that makes the inequality x > 2 true!",
              displayMath: "x > 2",
              inputPrefix: "x =",
              placeholder: "e.g. 10",
              inputMode: "numeric",
              inequalityRule: { op: ">", boundary: 2, integerOnly: true },
              hint: "Think of any whole number bigger than 2 (remember, 2 itself is not greater than 2).",
              revealAnswer: "Example Answers: 3, 4, 5, 10 \u2014 Any whole number larger than 2 works!"
            },
            {
              kind: "typein",
              prompt: "Type the SMALLEST whole number that makes the inequality below true.",
              displayMath: "x > 7",
              inputPrefix: "Smallest x =",
              placeholder: "?",
              inputMode: "numeric",
              acceptedAnswers: ["8", "+8"],
              hint: "7 is not strictly greater than 7, so step up to the very next whole number!",
              revealAnswer: "Answer: 8 \u2014 Because 7 > 7 is false, 8 is the smallest whole number greater than 7."
            }
          ],
          bonusTrivia: {
            question: "Which famous math symbol looks like a sideways figure-eight and represents a value without any end?",
            options: [
              { id: "t6_a", text: "\u221E (Infinity)" },
              { id: "t6_b", text: "\u03C0 (Pi)" },
              { id: "t6_c", text: "\u2211 (Sigma)" }
            ],
            correctOptionId: "t6_a",
            funFact: "English mathematician John Wallis introduced the \u221E symbol in 1655\u2014its looping curve has no beginning and no end!"
          }
        }
      ]
    },
    {
      challenges: [
        {
          id: 1,
          shortTitle: "Vocabulary",
          fullTitle: "Lock 1: Algebra Vocabulary",
          solTag: "SOL 6.PFA.3a",
          boardPreview: "6n + 5",
          codeChar: "6",
          stickyColor: STICKY_COLORS[0],
          questions: [
            {
              kind: "vocab",
              expression: "6n + 5",
              prompt: "Match each part of the algebraic expression to its vocabulary term.",
              chips: ["n", "6", "5", "6n + 5"],
              answers: {
                variable: "n",
                coefficient: "6",
                constant: "5",
                expression: "6n + 5"
              },
              hint: "A variable is the letter, the coefficient multiplies that letter, the constant term stands alone without a letter, and the full phrase is the expression.",
              revealAnswer: "Variable: n \u2022 Coefficient: 6 \u2022 Constant Term: 5 \u2022 Expression: 6n + 5."
            },
            {
              kind: "typein",
              prompt: "Type the CONSTANT TERM in the expression shown below.",
              displayMath: "7k + 12",
              inputPrefix: "Constant =",
              placeholder: "?",
              inputMode: "numeric",
              acceptedAnswers: ["12", "+12"],
              hint: "The constant term is the number all by itself with no variable attached.",
              revealAnswer: "Answer: 12 \u2014 Because 12 has no variable attached to it."
            },
            {
              kind: "typein",
              prompt: "Type the COEFFICIENT in the expression shown below.",
              displayMath: "8p + 4",
              inputPrefix: "Coefficient =",
              placeholder: "?",
              inputMode: "numeric",
              acceptedAnswers: ["8", "+8"],
              hint: "Find the number multiplying the variable p.",
              revealAnswer: "Answer: 8 \u2014 The number 8 multiplies the variable p."
            }
          ],
          bonusTrivia: {
            question: 'Why do mathematicians love using the letter "x" for unknown values?',
            options: [
              { id: "t1b_a", text: "Descartes popularized x, y, z for unknowns in 1637" },
              { id: "t1b_b", text: "It was the only letter left on old chalkboards" },
              { id: "t1b_c", text: "Because pirates drew x on treasure maps first" }
            ],
            correctOptionId: "t1b_a",
            funFact: 'Ren\xE9 Descartes used a, b, c for known numbers and x, y, z for unknowns in 1637, and printers had plenty of "x" tiles in their letter trays!'
          }
        },
        {
          id: 2,
          shortTitle: "Algebra Tiles",
          fullTitle: "Lock 2: Algebra Tile Model",
          solTag: "SOL 6.PFA.3b",
          boardPreview: "3x + 2 = 8",
          codeChar: "B",
          stickyColor: STICKY_COLORS[1],
          questions: [
            {
              kind: "tiles",
              equation: "3x + 2 = 8",
              prompt: "Choose the Algebra Tile balance mat that models the equation 3x + 2 = 8.",
              options: [
                {
                  id: "opt_a",
                  label: "Model A",
                  left: { posX: 2, negX: 0, posOne: 3, negOne: 0 },
                  right: { posX: 0, negX: 0, posOne: 8, negOne: 0 }
                },
                {
                  id: "opt_b",
                  label: "Model B",
                  left: { posX: 3, negX: 0, posOne: 2, negOne: 0 },
                  right: { posX: 0, negX: 0, posOne: 8, negOne: 0 }
                },
                {
                  id: "opt_c",
                  label: "Model C",
                  left: { posX: 3, negX: 0, posOne: 0, negOne: 2 },
                  right: { posX: 0, negX: 0, posOne: 8, negOne: 0 }
                },
                {
                  id: "opt_d",
                  label: "Model D",
                  left: { posX: 3, negX: 0, posOne: 2, negOne: 0 },
                  right: { posX: 0, negX: 0, posOne: 6, negOne: 0 }
                }
              ],
              correctOptionId: "opt_b",
              hint: "Match the number of green +x bars and yellow +1 squares on the left with the 8 yellow +1 squares on the right.",
              revealAnswer: "Answer: Model B \u2014 It shows 3 green +x bars and 2 yellow +1 squares balanced with 8 yellow +1 squares."
            },
            {
              kind: "typein",
              prompt: "A balance mat has 2 green +x bars on the left and 10 yellow +1 squares on the right. Type the value of x!",
              displayMath: "2x = 10",
              inputPrefix: "x =",
              placeholder: "?",
              inputMode: "numeric",
              acceptedAnswers: ["5", "+5"],
              hint: "Split the 10 unit squares evenly between the 2 green +x bars.",
              revealAnswer: "Answer: x = 5 \u2014 Dividing 10 squares into 2 equal groups gives 5 per x bar."
            },
            {
              kind: "mcq",
              prompt: "On a balance mat for x + 5 = 11, how do you isolate the green +x bar?",
              displayMath: "x + 5 = 11",
              options: [
                { id: "q2b_a", text: "Remove 5 yellow +1 squares from both sides" },
                { id: "q2b_b", text: "Add 5 yellow +1 squares to the right side only" },
                { id: "q2b_c", text: "Remove 11 yellow +1 squares from both sides" },
                { id: "q2b_d", text: "Add another green +x bar to the left" }
              ],
              correctOptionId: "q2b_a",
              hint: "Whatever you remove from the left side to get x alone, remove the same amount from the right!",
              revealAnswer: "Answer: Remove 5 yellow +1 squares from both sides \u2014 That leaves x = 6."
            }
          ],
          bonusTrivia: {
            question: 'A balance scale stays level when both sides have equal weight. Which ancient Greek inventor shouted "Eureka!" after discovering how objects float?',
            options: [
              { id: "t2b_a", text: "Archimedes" },
              { id: "t2b_b", text: "Euclid" },
              { id: "t2b_c", text: "Pythagoras" }
            ],
            correctOptionId: "t2b_a",
            funFact: 'Archimedes was famous for levers, pulleys, and balance scales\u2014he once joked, "Give me a place to stand, and I will move the Earth!"'
          }
        },
        {
          id: 3,
          shortTitle: "Solve It",
          fullTitle: "Lock 3: One-Step Equation",
          solTag: "SOL 6.PFA.3c",
          boardPreview: "3x = 21",
          codeChar: "7",
          stickyColor: STICKY_COLORS[2],
          questions: [
            {
              kind: "onestep",
              story: "A basketball team made 3 identical scoring runs totaling 21 points. Solve for x points per run.",
              equation: "3x = 21",
              variable: "x",
              answer: 7,
              quickChoices: [6, 7, 18, 24],
              hint: "Since 3 is multiplied by x, use the inverse operation on both sides.",
              revealAnswer: "Answer: x = 7 \u2014 Divide both sides by 3: 21 \xF7 3 = 7."
            },
            {
              kind: "typein",
              prompt: "Solve this equation and type the value of y.",
              displayMath: "y - 6 = 13",
              inputPrefix: "y =",
              placeholder: "?",
              inputMode: "numeric",
              acceptedAnswers: ["19", "+19"],
              hint: "Use the opposite of subtracting 6 on both sides of the equation.",
              revealAnswer: "Answer: y = 19 \u2014 Add 6 to both sides: 13 + 6 = 19."
            },
            {
              kind: "typein",
              prompt: "Solve for k and type your answer below.",
              displayMath: "k \xF7 5 = 4",
              inputPrefix: "k =",
              placeholder: "?",
              inputMode: "numeric",
              acceptedAnswers: ["20", "+20"],
              hint: "To undo dividing by 5, multiply both sides by 5!",
              revealAnswer: "Answer: k = 20 \u2014 Multiply both sides by 5: 4 \xD7 5 = 20."
            }
          ],
          bonusTrivia: {
            question: "If you add up all the numbers on a standard 1-to-6 dice cube, what total do you get?",
            options: [
              { id: "t3b_a", text: "21" },
              { id: "t3b_b", text: "18" },
              { id: "t3b_c", text: "24" }
            ],
            correctOptionId: "t3b_a",
            funFact: "1 + 2 + 3 + 4 + 5 + 6 = 21! Plus, opposite faces on a standard die always add up to 7!"
          }
        },
        {
          id: 4,
          shortTitle: "Spot Mistake",
          fullTitle: "Lock 4: Spot the Mistake",
          solTag: "SOL 6.PFA.3d",
          boardPreview: "4x = 28 ?",
          codeChar: "M",
          stickyColor: STICKY_COLORS[3],
          questions: [
            {
              kind: "mistake",
              equation: "4x = 28",
              studentName: "Sam",
              steps: [
                { stepNumber: 1, label: "Step 1", math: "4x = 28" },
                { stepNumber: 2, label: "Step 2", math: "4x \xF7 4 = 28" },
                { stepNumber: 3, label: "Step 3", math: "x = 28" }
              ],
              wrongStepNumber: 2,
              explanations: [
                { id: "exp_1", text: "Subtracted 4 instead of adding 4." },
                { id: "exp_2", text: "Divided only the left side by 4 instead of dividing both sides by 4." },
                { id: "exp_3", text: "Multiplied both sides by 4 instead of dividing." }
              ],
              correctExplanationId: "exp_2",
              hint: "To keep an equation balanced, check whether Sam applied the operation to BOTH sides.",
              revealAnswer: "Answer: Step 2 \u2014 Sam divided only the left side by 4 instead of dividing both sides by 4."
            },
            {
              kind: "typein",
              prompt: "Fix Sam\u2019s work! Type the TRUE solution to 4x = 28.",
              displayMath: "4x = 28",
              inputPrefix: "x =",
              placeholder: "?",
              inputMode: "numeric",
              acceptedAnswers: ["7", "+7"],
              hint: "Divide BOTH sides of the equation by 4.",
              revealAnswer: "Answer: x = 7 \u2014 Dividing both sides by 4 gives 28 \xF7 4 = 7."
            },
            {
              kind: "mcq",
              prompt: "Alex solved x \xF7 3 = 9 and got x = 3. What went wrong?",
              displayMath: "x \xF7 3 = 9  \u2192  x = 3 ?",
              options: [
                { id: "q4b_a", text: "Divided 9 by 3 instead of multiplying both sides by 3" },
                { id: "q4b_b", text: "Subtracted 3 from both sides" },
                { id: "q4b_c", text: "No mistake \u2014 3 divided by 3 equals 9" },
                { id: "q4b_d", text: "Added 9 to both sides" }
              ],
              correctOptionId: "q4b_a",
              hint: "What inverse operation undoes division by 3?",
              revealAnswer: "Answer: Divided 9 by 3 instead of multiplying both sides by 3 \u2014 The real solution is x = 27."
            }
          ],
          bonusTrivia: {
            question: "Every odd number in English contains which letter in its spelling?",
            options: [
              { id: "t4b_a", text: 'The letter "E"' },
              { id: "t4b_b", text: 'The letter "A"' },
              { id: "t4b_c", text: 'The letter "S"' }
            ],
            correctOptionId: "t4b_a",
            funFact: 'OnE, thrEE, fivE, sEvEn, ninE, ElEvEn... every single odd number in English has the letter "E" in it!'
          }
        },
        {
          id: 5,
          shortTitle: "Number Line",
          fullTitle: "Lock 5: Inequality Graph",
          solTag: "SOL 6.PFA.4a",
          boardPreview: "\u2190\u2501\u2501\u2501\u25CB\u2014\u2192",
          codeChar: "3",
          stickyColor: STICKY_COLORS[4],
          questions: [
            {
              kind: "numberline",
              min: -6,
              max: 6,
              boundary: 3,
              closedCircle: false,
              direction: "left",
              options: [
                { id: "nl_a", text: "x \u2264 3" },
                { id: "nl_b", text: "x < 3" },
                { id: "nl_c", text: "x > 3" },
                { id: "nl_d", text: "x \u2265 3" }
              ],
              correctOptionId: "nl_b",
              hint: "Check whether the circle at 3 is open (not included) or closed, and which way the arrow points.",
              revealAnswer: "Answer: x < 3 \u2014 Open circle means 3 is not included, and the arrow pointing left means less than."
            },
            {
              kind: "mcq",
              prompt: "How would you graph x \u2264 -1 on a number line?",
              displayMath: "x \u2264 -1",
              options: [
                { id: "q5b_a", text: "Closed circle at -1, arrow pointing left" },
                { id: "q5b_b", text: "Open circle at -1, arrow pointing left" },
                { id: "q5b_c", text: "Closed circle at -1, arrow pointing right" },
                { id: "q5b_d", text: "Open circle at -1, arrow pointing right" }
              ],
              correctOptionId: "q5b_a",
              hint: 'The bar under "\u2264" means the boundary is included, and smaller numbers are to the left.',
              revealAnswer: "Answer: Closed circle at -1, arrow pointing left \u2014 Closed circle includes -1, and left means less than."
            },
            {
              kind: "typein",
              prompt: "Type ANY number that satisfies the inequality x < 3!",
              displayMath: "x < 3",
              inputPrefix: "x =",
              placeholder: "any valid #",
              inputMode: "numeric",
              inequalityRule: { op: "<", boundary: 3 },
              hint: "Pick any number to the left of 3 on the number line (remember, 3 itself is NOT included!).",
              revealAnswer: "Example Answers: 2, 0, -1, -5 \u2014 Any number strictly less than 3 works!"
            }
          ],
          bonusTrivia: {
            question: "Which temperature is the EXACT same number in both Celsius and Fahrenheit?",
            options: [
              { id: "t5b_a", text: "-40\xB0" },
              { id: "t5b_b", text: "0\xB0" },
              { id: "t5b_c", text: "-10\xB0" }
            ],
            correctOptionId: "t5b_a",
            funFact: "Negative numbers can do cool tricks: -40\xB0C equals -40\xB0F \u2014 the one point where both temperature scales cross!"
          }
        },
        {
          id: 6,
          shortTitle: "Solution Set",
          fullTitle: "Lock 6: Solution Set",
          solTag: "SOL 6.PFA.4e",
          boardPreview: "x \u2264 1",
          codeChar: "8",
          stickyColor: STICKY_COLORS[5],
          questions: [
            {
              kind: "solutionset",
              inequality: "x \u2264 1",
              prompt: "Select EVERY number in the set below that makes the inequality x \u2264 1 true.",
              candidates: [-4, 0, 1, 3, 6],
              correctValues: [-4, 0, 1],
              hint: 'Pay close attention to the "\u2264" symbol: check whether the boundary value itself makes the statement true.',
              revealAnswer: "Answer: -4, 0, and 1 \u2014 All three are less than or equal to 1."
            },
            {
              kind: "typein",
              prompt: "Type ANY number that makes the inequality x \u2264 1 true!",
              displayMath: "x \u2264 1",
              inputPrefix: "x =",
              placeholder: "e.g. 0",
              inputMode: "numeric",
              inequalityRule: { op: "<=", boundary: 1 },
              hint: "Pick 1 or any number smaller than 1 (including 0 or negative numbers).",
              revealAnswer: "Example Answers: 1, 0, -2, -10 \u2014 Any number less than or equal to 1 works!"
            },
            {
              kind: "typein",
              prompt: "Type the LARGEST whole number that makes the inequality below true.",
              displayMath: "x < 10",
              inputPrefix: "Largest x =",
              placeholder: "?",
              inputMode: "numeric",
              acceptedAnswers: ["9", "+9"],
              hint: "10 is not strictly less than 10, so step down to the whole number right below it!",
              revealAnswer: "Answer: 9 \u2014 Since 10 < 10 is false, 9 is the largest whole number less than 10."
            }
          ],
          bonusTrivia: {
            question: 'A "googol" is the number 1 followed by how many zeros?',
            options: [
              { id: "t6b_a", text: "100 zeros" },
              { id: "t6b_b", text: "10 zeros" },
              { id: "t6b_c", text: "1,000 zeros" }
            ],
            correctOptionId: "t6b_a",
            funFact: 'A 9-year-old boy named Milton Sirotta invented the name "googol" in 1920 when his mathematician uncle asked what to call 10\xB9\u2070\u2070!'
          }
        }
      ]
    }
  ];
  function createRunChallenges(variantIndex) {
    const idx = typeof variantIndex === "number" ? Math.abs(variantIndex) % VARIANTS.length : Math.floor(Math.random() * VARIANTS.length);
    return VARIANTS[idx].challenges;
  }

  // src/ui.ts
  var PIZZAZZ_CHEERS = [
    "\u{1F389} BRILLIANT!",
    "\u26A1 ALGEBRA ACE!",
    "\u{1F31F} SPOT ON!",
    "\u{1F525} NAILED IT!",
    "\u{1F680} MATH WIZARD!",
    "\u2728 AWESOME WORK!"
  ];
  var GameUI = class {
    root;
    callbacks;
    titleOverlay;
    hudBar;
    timerEl;
    progressEl;
    cluesStripEl;
    honorEl;
    audioBtn;
    flashlightBadge;
    toastEl;
    modalBackdrop;
    modalBox;
    chalkFlashEl;
    confettiLayerEl;
    toastTimer = null;
    powerOutage = false;
    activeModalName = null;
    keypadBuffer = "";
    keypadKeyHandler = null;
    cheerIndex = 0;
    constructor(root, callbacks) {
      this.root = root;
      this.callbacks = callbacks;
      this.buildShell();
    }
    getActiveModal() {
      return this.activeModalName;
    }
    buildShell() {
      this.root.innerHTML = `
      <div class="hud-bar hidden" id="hud-bar">
        <div class="hud-left">
          <div class="hud-pill hud-timer" id="hud-timer" aria-label="Time Remaining">\u23F1 12:00</div>
          <div class="hud-pill hud-progress" id="hud-progress">0/6 Clues</div>
          <div class="hud-clues-strip" id="hud-clues-strip"></div>
        </div>
        <div class="hud-right">
          <div class="hud-pill hud-flashlight hidden" id="hud-flashlight">\u{1F526} Flashlight ON</div>
          <div class="hud-pill hud-honor" id="hud-honor">\u2605 0/6</div>
          <button class="hud-btn" id="hud-audio-btn" type="button" aria-label="Toggle Sound">\u{1F50A} Sound</button>
        </div>
      </div>

      <div class="toast-banner hidden" id="toast-banner"></div>
      <div class="chalk-puff-overlay hidden" id="chalk-puff-overlay"></div>
      <div class="confetti-layer" id="confetti-layer"></div>

      <div class="title-overlay" id="title-overlay">
        <div class="title-plaque">
          <div class="title-badge">VA SOL 6.PFA.3 &amp; 6.PFA.4</div>
          <h1 class="game-title">ALGEBRA LAB ESCAPE</h1>
          <p class="title-sub">
            The lab door locked after class! Solve all 6 chalkboard algebra locks (3 challenges each) in any order to collect the 6-character escape code before the bell rings.
          </p>
          <div class="title-highlights">
            <span>\u{1F4DD} 6 Locks \xD7 3 Questions</span>
            <span>\u{1F4A1} Bonus Math Trivia</span>
            <span>\u{1F526} Power Outage Twist</span>
          </div>
          <button class="primary-btn start-btn" id="start-btn" type="button">ENTER THE LAB</button>
        </div>
      </div>

      <div class="modal-backdrop hidden" id="modal-backdrop">
        <div class="modal-card" id="modal-box" role="dialog" aria-modal="true"></div>
      </div>
    `;
      this.titleOverlay = this.root.querySelector("#title-overlay");
      this.hudBar = this.root.querySelector("#hud-bar");
      this.timerEl = this.root.querySelector("#hud-timer");
      this.progressEl = this.root.querySelector("#hud-progress");
      this.cluesStripEl = this.root.querySelector("#hud-clues-strip");
      this.honorEl = this.root.querySelector("#hud-honor");
      this.audioBtn = this.root.querySelector("#hud-audio-btn");
      this.flashlightBadge = this.root.querySelector("#hud-flashlight");
      this.toastEl = this.root.querySelector("#toast-banner");
      this.modalBackdrop = this.root.querySelector("#modal-backdrop");
      this.modalBox = this.root.querySelector("#modal-box");
      this.chalkFlashEl = this.root.querySelector("#chalk-puff-overlay");
      this.confettiLayerEl = this.root.querySelector("#confetti-layer");
      const startBtn = this.root.querySelector("#start-btn");
      startBtn.addEventListener("click", () => {
        this.callbacks.onStartGame();
      });
      this.audioBtn.addEventListener("click", () => {
        this.callbacks.onToggleAudio();
      });
      this.modalBackdrop.addEventListener("click", (e) => {
        if (e.target === this.modalBackdrop && this.activeModalName !== "victory" && this.activeModalName !== "gameover") {
          this.closeModal();
        }
      });
    }
    showTitle() {
      this.closeModal(true);
      this.titleOverlay.classList.remove("hidden");
      this.hudBar.classList.add("hidden");
    }
    showGameplay() {
      this.titleOverlay.classList.add("hidden");
      this.hudBar.classList.remove("hidden");
    }
    setPowerOutageMode(active) {
      this.powerOutage = active;
      this.root.classList.toggle("power-outage", active);
      this.flashlightBadge.classList.toggle("hidden", !active);
    }
    updateAudioButton(muted) {
      this.audioBtn.textContent = muted ? "\u{1F507} Muted" : "\u{1F50A} Sound";
      this.audioBtn.classList.toggle("muted", muted);
    }
    updateHud(timeRemaining, progress) {
      const mins = Math.floor(Math.max(0, timeRemaining) / 60);
      const secs = Math.floor(Math.max(0, timeRemaining) % 60);
      this.timerEl.textContent = `\u23F1 ${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
      this.timerEl.classList.toggle("warn", timeRemaining <= 120 && timeRemaining > 60);
      this.timerEl.classList.toggle("danger", timeRemaining <= 60);
      const list = Array.from(progress.values()).sort((a, b) => a.id - b.id);
      const solved = list.filter((p) => p.solved).length;
      const honor = list.filter((p) => p.honorRoll).length;
      this.progressEl.textContent = `${solved}/6 Clues`;
      this.honorEl.textContent = `\u2605 ${honor}/6`;
      this.cluesStripEl.innerHTML = list.map(
        (p) => `<span class="clue-slot ${p.solved ? "unlocked" : ""}" title="Lock #${p.id}">${p.solved ? p.codeChar : "\xB7"}</span>`
      ).join("");
    }
    showToast(message, tone = "info", durationMs = 3400) {
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
      }
      this.toastEl.textContent = message;
      this.toastEl.className = `toast-banner toast-${tone}`;
      this.toastEl.classList.remove("hidden");
      this.toastTimer = window.setTimeout(() => {
        this.toastEl.classList.add("hidden");
        this.toastTimer = null;
      }, durationMs);
    }
    triggerChalkMistOverlay() {
      this.chalkFlashEl.classList.remove("hidden");
      this.chalkFlashEl.classList.remove("animate");
      void this.chalkFlashEl.offsetWidth;
      this.chalkFlashEl.classList.add("animate");
      window.setTimeout(() => {
        this.chalkFlashEl.classList.add("hidden");
      }, 780);
    }
    triggerConfettiBurst(count = 32) {
      const colors = ["#ffe566", "#3ce87b", "#ff7ea8", "#6fd0ff", "#ffb347", "#d4a5ff"];
      const shapes = ["rect", "star", "circle"];
      const frag = document.createDocumentFragment();
      const created = [];
      for (let i = 0; i < count; i++) {
        const el = document.createElement("span");
        const shape = shapes[i % shapes.length];
        el.className = `confetti-piece confetti-${shape}`;
        const angle = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.35;
        const dist = 90 + Math.random() * 210;
        const dx = Math.cos(angle) * dist;
        const dy = Math.sin(angle) * dist - 45;
        const rot = Math.round((Math.random() - 0.5) * 540);
        const dur = 680 + Math.round(Math.random() * 440);
        el.style.setProperty("--dx", `${dx.toFixed(1)}px`);
        el.style.setProperty("--dy", `${dy.toFixed(1)}px`);
        el.style.setProperty("--rot", `${rot}deg`);
        el.style.setProperty("--dur", `${dur}ms`);
        el.style.background = colors[i % colors.length];
        if (shape === "star") {
          el.textContent = "\u2605";
          el.style.background = "transparent";
          el.style.color = colors[i % colors.length];
        }
        frag.appendChild(el);
        created.push(el);
      }
      this.confettiLayerEl.appendChild(frag);
      window.setTimeout(() => {
        created.forEach((el) => el.remove());
      }, 1250);
    }
    pulseModalPizzazz() {
      this.modalBox.classList.remove("pizzazz-glow");
      void this.modalBox.offsetWidth;
      this.modalBox.classList.add("pizzazz-glow");
      window.setTimeout(() => {
        this.modalBox.classList.remove("pizzazz-glow");
      }, 750);
    }
    nextCheer() {
      const cheer = PIZZAZZ_CHEERS[this.cheerIndex % PIZZAZZ_CHEERS.length];
      this.cheerIndex++;
      return cheer;
    }
    closeModal(silent = false) {
      if (this.keypadKeyHandler) {
        window.removeEventListener("keydown", this.keypadKeyHandler);
        this.keypadKeyHandler = null;
      }
      const wasOpen = this.activeModalName !== null;
      this.activeModalName = null;
      this.modalBackdrop.classList.add("hidden");
      this.modalBox.innerHTML = "";
      if (wasOpen && !silent) {
        this.callbacks.onCloseModal();
      }
    }
    openModalShell(name, html, extraClass = "") {
      if (this.keypadKeyHandler) {
        window.removeEventListener("keydown", this.keypadKeyHandler);
        this.keypadKeyHandler = null;
      }
      this.activeModalName = name;
      this.modalBox.className = `modal-card ${this.powerOutage ? "dark-lab" : ""} ${extraClass}`.trim();
      this.modalBox.innerHTML = html;
      this.modalBackdrop.classList.remove("hidden");
    }
    openChallengeModal(challenge, progress) {
      const totalQuestions = challenge.questions.length;
      let qIndex = progress.solved ? totalQuestions : Math.min(progress.currentQuestionIndex, totalQuestions - 1);
      let attemptsOnCurrent = 0;
      let revealedOnCurrent = false;
      let answeredCorrectlyOnCurrent = false;
      const renderShell = () => {
        const isCompleteView = progress.solved || qIndex >= totalQuestions;
        const dotsHtml = challenge.questions.map((_, idx) => {
          const done = progress.solved || idx < qIndex;
          const active = !isCompleteView && idx === qIndex;
          return `<span class="q-step-dot ${done ? "done" : ""} ${active ? "active" : ""}">${done ? "\u2713" : idx + 1}</span>`;
        }).join("");
        const stepperHtml = !isCompleteView ? `
          <div class="q-stepper">
            <span class="q-step-label">Question ${qIndex + 1} of ${totalQuestions}</span>
            <div class="q-step-dots">${dotsHtml}</div>
          </div>
        ` : "";
        const headerHtml = `
        <div class="modal-header">
          <div>
            <span class="sol-chip">${challenge.solTag}</span>
            <h2 class="modal-title">${challenge.fullTitle}</h2>
          </div>
          <button class="close-btn" id="modal-close-btn" type="button" aria-label="Close">\u2715</button>
        </div>
        ${stepperHtml}
        <div class="pizzazz-banner hidden" id="pizzazz-banner"></div>
        <div class="modal-body" id="challenge-body"></div>
        <div class="feedback-line hidden" id="challenge-feedback"></div>
      `;
        this.openModalShell(`challenge_${challenge.id}`, headerHtml, "challenge-modal");
        this.modalBox.querySelector("#modal-close-btn")?.addEventListener("click", () => {
          this.callbacks.onPlayClick();
          this.closeModal();
        });
        const bodyEl = this.modalBox.querySelector("#challenge-body");
        const feedbackEl = this.modalBox.querySelector("#challenge-feedback");
        const pizzazzEl = this.modalBox.querySelector("#pizzazz-banner");
        if (isCompleteView) {
          this.renderLockCompleteAndTrivia(bodyEl, challenge, progress);
          return;
        }
        const currentQuestion = challenge.questions[qIndex];
        attemptsOnCurrent = 0;
        revealedOnCurrent = false;
        answeredCorrectlyOnCurrent = false;
        const showFeedback = (htmlMsg, tone) => {
          feedbackEl.innerHTML = htmlMsg;
          feedbackEl.className = `feedback-line ${tone}`;
          feedbackEl.classList.remove("hidden");
        };
        const advanceToNext = () => {
          qIndex++;
          if (qIndex < totalQuestions) {
            renderShell();
          } else {
            this.callbacks.onAttemptSuccess(challenge.id);
            renderShell();
          }
        };
        const handleMistake = (question) => {
          if (answeredCorrectlyOnCurrent || revealedOnCurrent) return;
          attemptsOnCurrent++;
          this.triggerChalkMistOverlay();
          this.callbacks.onAttemptMistake(challenge.id);
          if (attemptsOnCurrent === 1) {
            showFeedback(
              `<strong>Chalk dust! (Attempt 1 of 2)</strong> \u2014 Try again! <em>Hint:</em> ${question.hint}`,
              "err"
            );
          } else {
            revealedOnCurrent = true;
            const nextLabel = qIndex < totalQuestions - 1 ? "Got It \u2014 Next Question \u2192" : "Got It \u2014 Unlock Clue \u2192";
            showFeedback(
              `
              <div class="reveal-box">
                <div class="reveal-tag">\u{1F4A1} Answer Revealed (after 2 attempts)</div>
                <div class="reveal-text">${question.revealAnswer}</div>
                <button type="button" class="primary-btn reveal-continue-btn" id="reveal-continue-btn">${nextLabel}</button>
              </div>
            `,
              "reveal"
            );
            feedbackEl.querySelector("#reveal-continue-btn")?.addEventListener("click", () => {
              this.callbacks.onPlayClick();
              if (qIndex < totalQuestions - 1) {
                this.callbacks.onQuestionProgress(challenge.id, qIndex + 1);
              }
              advanceToNext();
            });
          }
        };
        const handleQuestionSuccess = () => {
          if (answeredCorrectlyOnCurrent || revealedOnCurrent) return;
          answeredCorrectlyOnCurrent = true;
          this.triggerConfettiBurst(qIndex === totalQuestions - 1 ? 42 : 26);
          this.pulseModalPizzazz();
          const cheer = this.nextCheer();
          pizzazzEl.innerHTML = `<span class="pizzazz-badge">${cheer}</span>`;
          pizzazzEl.classList.remove("hidden");
          if (qIndex < totalQuestions - 1) {
            this.callbacks.onQuestionProgress(challenge.id, qIndex + 1);
            showFeedback(
              `
              <div class="ok-next-row">
                <span>Awesome! Ready for Question ${qIndex + 2} of ${totalQuestions}!</span>
                <button type="button" class="primary-btn next-q-btn" id="next-q-btn">Next Question \u2192</button>
              </div>
            `,
              "ok"
            );
            let advanced = false;
            const go = () => {
              if (advanced || this.activeModalName !== `challenge_${challenge.id}`) return;
              advanced = true;
              advanceToNext();
            };
            feedbackEl.querySelector("#next-q-btn")?.addEventListener("click", () => {
              this.callbacks.onPlayClick();
              go();
            });
            window.setTimeout(go, 1250);
          } else {
            showFeedback(
              `<strong>Lock #${challenge.id} Complete!</strong> Unlocking Sticky Note Clue "${challenge.codeChar}"...`,
              "ok"
            );
            window.setTimeout(() => {
              if (this.activeModalName !== `challenge_${challenge.id}`) return;
              advanceToNext();
            }, 900);
          }
        };
        this.renderQuestionPayload(
          bodyEl,
          currentQuestion,
          () => handleQuestionSuccess(),
          () => handleMistake(currentQuestion),
          () => answeredCorrectlyOnCurrent || revealedOnCurrent
        );
      };
      renderShell();
    }
    renderLockCompleteAndTrivia(bodyEl, challenge, progress) {
      const trivia = challenge.bonusTrivia;
      let selectedTriviaId = progress.triviaAnswered ? trivia.correctOptionId : null;
      const renderView = () => {
        const honorHtml = progress.honorRoll ? `<div class="honor-earned-pill">\u2B50 Flawless Solve \u2014 Honor Roll Badge Earned!</div>` : "";
        const triviaOptionsHtml = trivia.options.map((opt) => {
          let stateClass = "";
          if (progress.triviaAnswered) {
            if (opt.id === trivia.correctOptionId) stateClass = "trivia-right";
            else if (opt.id === selectedTriviaId) stateClass = "trivia-wrong";
          }
          return `
            <button type="button" class="trivia-opt-btn ${stateClass}" data-trivia="${opt.id}" ${progress.triviaAnswered ? "disabled" : ""}>
              ${opt.text}
            </button>
          `;
        }).join("");
        const triviaResultHtml = progress.triviaAnswered ? `
          <div class="trivia-fact-box ${progress.triviaCorrect ? "correct" : ""}">
            <div class="trivia-fact-head">
              ${progress.triviaCorrect ? "\u{1F38A} BONUS +25! Trivia Genius!" : "\u{1F4A1} Cool Math Fact!"}
            </div>
            <p>${trivia.funFact}</p>
          </div>
        ` : "";
        bodyEl.innerHTML = `
        <div class="lock-unlocked-hero">
          <div class="sticky-preview-badge" style="background:${challenge.stickyColor}">
            <span class="sticky-preview-num">CLUE #${challenge.id}</span>
            <span class="sticky-preview-char">${challenge.codeChar}</span>
          </div>
          <div class="lock-unlocked-copy">
            <h3>Lock #${challenge.id} Unlocked!</h3>
            <p>Sticky note <strong>"${challenge.codeChar}"</strong> has been added to your desk.</p>
            ${honorHtml}
          </div>
        </div>

        <div class="trivia-card">
          <div class="trivia-header-row">
            <span class="trivia-chip">\u2728 BONUS MATH TRIVIA</span>
            <span class="trivia-sub-tag">${progress.triviaAnswered ? "Completed" : "Optional +25 pts"}</span>
          </div>
          <p class="trivia-question">${trivia.question}</p>
          <div class="trivia-options">${triviaOptionsHtml}</div>
          ${triviaResultHtml}
        </div>

        <div class="modal-actions center">
          <button type="button" class="primary-btn" id="back-to-lab-btn">Back to Lab \u2192</button>
        </div>
      `;
        bodyEl.querySelectorAll(".trivia-opt-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            if (progress.triviaAnswered) return;
            const picked = btn.dataset.trivia || "";
            selectedTriviaId = picked;
            const isCorrect = picked === trivia.correctOptionId;
            this.callbacks.onTriviaResult(challenge.id, isCorrect);
            if (isCorrect) {
              this.triggerConfettiBurst(34);
              this.pulseModalPizzazz();
            }
            renderView();
          });
        });
        bodyEl.querySelector("#back-to-lab-btn")?.addEventListener("click", () => {
          this.callbacks.onPlayClick();
          this.closeModal();
        });
      };
      renderView();
    }
    renderQuestionPayload(bodyEl, payload, onSuccess, onMistake, isLocked) {
      switch (payload.kind) {
        case "vocab":
          this.renderVocabChallenge(bodyEl, payload, onSuccess, onMistake, isLocked);
          break;
        case "tiles":
          this.renderTilesChallenge(bodyEl, payload, onSuccess, onMistake, isLocked);
          break;
        case "onestep":
          this.renderOneStepChallenge(bodyEl, payload, onSuccess, onMistake, isLocked);
          break;
        case "mistake":
          this.renderMistakeChallenge(bodyEl, payload, onSuccess, onMistake, isLocked);
          break;
        case "numberline":
          this.renderNumberLineChallenge(bodyEl, payload, onSuccess, onMistake, isLocked);
          break;
        case "solutionset":
          this.renderSolutionSetChallenge(bodyEl, payload, onSuccess, onMistake, isLocked);
          break;
        case "typein":
          this.renderTypeInChallenge(bodyEl, payload, onSuccess, onMistake, isLocked);
          break;
        case "mcq":
          this.renderMcqChallenge(bodyEl, payload, onSuccess, onMistake, isLocked);
          break;
      }
    }
    evaluateInequalityRule(raw, rule) {
      const cleaned = raw.trim();
      if (!cleaned) return false;
      const val = Number(cleaned);
      if (!Number.isFinite(val)) return false;
      if (rule.integerOnly && !Number.isInteger(val)) return false;
      switch (rule.op) {
        case ">":
          return val > rule.boundary;
        case ">=":
          return val >= rule.boundary;
        case "<":
          return val < rule.boundary;
        case "<=":
          return val <= rule.boundary;
      }
    }
    renderTypeInChallenge(bodyEl, data, onSuccess, onMistake, isLocked) {
      bodyEl.innerHTML = `
      <p class="prompt-text">${data.prompt}</p>
      ${data.displayMath ? `<div class="chalk-display">${data.displayMath}</div>` : ""}
      <div class="typein-card">
        <div class="typein-badge">\u2328\uFE0F TYPE YOUR ANSWER</div>
        <div class="onestep-input-row">
          ${data.inputPrefix ? `<label class="onestep-label" for="typein-input">${data.inputPrefix}</label>` : ""}
          <input
            id="typein-input"
            class="chalk-input typein-input"
            type="text"
            inputmode="${data.inputMode === "numeric" ? "decimal" : "text"}"
            autocomplete="off"
            spellcheck="false"
            placeholder="${data.placeholder ?? "Type answer..."}"
          />
        </div>
        <div class="typein-hint-tip">Press Enter or tap Submit Answer</div>
      </div>
      <div class="modal-actions">
        <button type="button" class="primary-btn" id="typein-submit">Submit Answer</button>
      </div>
    `;
      const inputEl = bodyEl.querySelector("#typein-input");
      window.setTimeout(() => {
        inputEl?.focus();
      }, 40);
      const submit = () => {
        if (isLocked()) return;
        const raw = inputEl.value.trim();
        if (!raw) {
          onMistake();
          return;
        }
        let isRight = false;
        if (data.inequalityRule) {
          isRight = this.evaluateInequalityRule(raw, data.inequalityRule);
        } else if (data.acceptedAnswers && data.acceptedAnswers.length > 0) {
          const normalized = raw.toLowerCase().replace(/\s+/g, "");
          isRight = data.acceptedAnswers.some((ans) => ans.toLowerCase().replace(/\s+/g, "") === normalized);
        }
        if (isRight) {
          inputEl.disabled = true;
          onSuccess();
        } else {
          onMistake();
          inputEl.select();
        }
      };
      bodyEl.querySelector("#typein-submit")?.addEventListener("click", submit);
      inputEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          submit();
        }
      });
    }
    renderMcqChallenge(bodyEl, data, onSuccess, onMistake, isLocked) {
      let selectedId = null;
      const render = () => {
        bodyEl.innerHTML = `
        <p class="prompt-text">${data.prompt}</p>
        ${data.displayMath ? `<div class="chalk-display">${data.displayMath}</div>` : ""}
        <div class="mcq-list">
          ${data.options.map(
          (opt, idx) => `
              <button type="button" class="exp-card mcq-opt ${selectedId === opt.id ? "selected" : ""}" data-opt="${opt.id}">
                <span class="step-tag">${String.fromCharCode(65 + idx)}</span>
                <span>${opt.text}</span>
              </button>
            `
        ).join("")}
        </div>
        <div class="modal-actions">
          <button type="button" class="primary-btn" id="mcq-check">Submit Answer</button>
        </div>
      `;
        bodyEl.querySelectorAll(".mcq-opt").forEach((btn) => {
          btn.addEventListener("click", () => {
            if (isLocked()) return;
            this.callbacks.onPlayClick();
            selectedId = btn.dataset.opt || null;
            render();
          });
        });
        bodyEl.querySelector("#mcq-check")?.addEventListener("click", () => {
          if (isLocked()) return;
          if (selectedId === data.correctOptionId) {
            onSuccess();
          } else {
            onMistake();
          }
        });
      };
      render();
    }
    renderVocabChallenge(bodyEl, data, onSuccess, onMistake, isLocked) {
      const slots = [
        { key: "variable", label: "Variable" },
        { key: "coefficient", label: "Coefficient" },
        { key: "constant", label: "Constant Term" },
        { key: "expression", label: "Expression" }
      ];
      const assigned = {
        variable: null,
        coefficient: null,
        constant: null,
        expression: null
      };
      let selectedChip = null;
      const render = () => {
        const usedChips = new Set(Object.values(assigned).filter(Boolean));
        bodyEl.innerHTML = `
        <p class="prompt-text">${data.prompt}</p>
        <div class="chalk-display">${data.expression}</div>
        <div class="vocab-bank-label">1. Tap a piece below, then tap its matching label:</div>
        <div class="chip-bank">
          ${data.chips.map((chip) => {
          const isUsed = usedChips.has(chip);
          const isSel = selectedChip === chip;
          return `<button type="button" class="math-chip ${isSel ? "selected" : ""} ${isUsed ? "used" : ""}" data-chip="${chip}">${chip}</button>`;
        }).join("")}
        </div>
        <div class="vocab-grid">
          ${slots.map((s) => {
          const val = assigned[s.key];
          return `
                <button type="button" class="vocab-slot ${val ? "filled" : ""}" data-slot="${s.key}">
                  <span class="vocab-slot-label">${s.label}</span>
                  <span class="vocab-slot-val">${val ?? "Tap to place"}</span>
                </button>
              `;
        }).join("")}
        </div>
        <div class="modal-actions">
          <button type="button" class="secondary-btn" id="vocab-clear">Clear</button>
          <button type="button" class="primary-btn" id="vocab-check">Check Answer</button>
        </div>
      `;
        bodyEl.querySelectorAll(".math-chip").forEach((btn) => {
          btn.addEventListener("click", () => {
            if (isLocked()) return;
            this.callbacks.onPlayClick();
            const chip = btn.dataset.chip || "";
            selectedChip = selectedChip === chip ? null : chip;
            render();
          });
        });
        bodyEl.querySelectorAll(".vocab-slot").forEach((btn) => {
          btn.addEventListener("click", () => {
            if (isLocked()) return;
            this.callbacks.onPlayClick();
            const slotKey = btn.dataset.slot || "";
            if (selectedChip) {
              Object.keys(assigned).forEach((k) => {
                if (assigned[k] === selectedChip) assigned[k] = null;
              });
              assigned[slotKey] = selectedChip;
              selectedChip = null;
              render();
            } else if (assigned[slotKey]) {
              assigned[slotKey] = null;
              render();
            }
          });
        });
        bodyEl.querySelector("#vocab-clear")?.addEventListener("click", () => {
          if (isLocked()) return;
          this.callbacks.onPlayClick();
          Object.keys(assigned).forEach((k) => assigned[k] = null);
          selectedChip = null;
          render();
        });
        bodyEl.querySelector("#vocab-check")?.addEventListener("click", () => {
          if (isLocked()) return;
          const ok = assigned.variable === data.answers.variable && assigned.coefficient === data.answers.coefficient && assigned.constant === data.answers.constant && assigned.expression === data.answers.expression;
          if (ok) {
            onSuccess();
          } else {
            onMistake();
          }
        });
      };
      render();
    }
    renderTileSideSvg(side) {
      const rects = [];
      let x = 6;
      for (let i = 0; i < side.posX; i++) {
        rects.push(
          `<rect x="${x}" y="8" width="16" height="44" rx="3" fill="#3bb273" stroke="#185c39" stroke-width="1.5"/>
         <text x="${x + 8}" y="34" text-anchor="middle" fill="#fff" font-size="11" font-family="SpaceMono, monospace">x</text>`
        );
        x += 20;
      }
      for (let i = 0; i < side.negX; i++) {
        rects.push(
          `<rect x="${x}" y="8" width="16" height="44" rx="3" fill="#e05252" stroke="#7d1f1f" stroke-width="1.5"/>
         <text x="${x + 8}" y="34" text-anchor="middle" fill="#fff" font-size="10" font-family="SpaceMono, monospace">-x</text>`
        );
        x += 20;
      }
      const unitStartX = x + (x > 6 ? 4 : 0);
      let idx = 0;
      const drawUnit = (pos) => {
        const col = Math.floor(idx / 3);
        const row = idx % 3;
        const ux = unitStartX + col * 17;
        const uy = 8 + row * 16;
        const fill = pos ? "#f6c844" : "#e05252";
        const stroke = pos ? "#8a6810" : "#7d1f1f";
        const label = pos ? "+1" : "-1";
        rects.push(
          `<rect x="${ux}" y="${uy}" width="14" height="14" rx="2.5" fill="${fill}" stroke="${stroke}" stroke-width="1.3"/>
         <text x="${ux + 7}" y="${uy + 10}" text-anchor="middle" fill="${pos ? "#382905" : "#fff"}" font-size="7.5" font-family="SpaceMono, monospace">${label}</text>`
        );
        idx++;
      };
      for (let i = 0; i < side.posOne; i++) drawUnit(true);
      for (let i = 0; i < side.negOne; i++) drawUnit(false);
      return rects.join("");
    }
    renderTilesChallenge(bodyEl, data, onSuccess, onMistake, isLocked) {
      let selectedId = null;
      const render = () => {
        bodyEl.innerHTML = `
        <p class="prompt-text">${data.prompt}</p>
        <div class="chalk-display">${data.equation}</div>
        <div class="tile-legend">
          <span><i class="swatch swatch-x"></i> Green bar = +x</span>
          <span><i class="swatch swatch-one"></i> Yellow square = +1</span>
          <span><i class="swatch swatch-neg"></i> Red tile = negative (-1)</span>
        </div>
        <div class="tiles-grid">
          ${data.options.map(
          (opt) => `
              <button type="button" class="tile-option-card ${selectedId === opt.id ? "selected" : ""}" data-opt="${opt.id}">
                <div class="tile-option-title">${opt.label}</div>
                <svg viewBox="0 0 250 62" class="tile-mat-svg" aria-label="${opt.label}">
                  <rect x="2" y="2" width="114" height="58" rx="6" fill="#204235" stroke="#85a898" stroke-width="1.5"/>
                  <text x="125" y="37" text-anchor="middle" fill="#ffe566" font-size="20" font-family="SpaceMono, monospace">=</text>
                  <rect x="134" y="2" width="114" height="58" rx="6" fill="#204235" stroke="#85a898" stroke-width="1.5"/>
                  <g transform="translate(2, 0)">${this.renderTileSideSvg(opt.left)}</g>
                  <g transform="translate(134, 0)">${this.renderTileSideSvg(opt.right)}</g>
                </svg>
              </button>
            `
        ).join("")}
        </div>
        <div class="modal-actions">
          <button type="button" class="primary-btn" id="tiles-check">Check Model</button>
        </div>
      `;
        bodyEl.querySelectorAll(".tile-option-card").forEach((btn) => {
          btn.addEventListener("click", () => {
            if (isLocked()) return;
            this.callbacks.onPlayClick();
            selectedId = btn.dataset.opt || null;
            render();
          });
        });
        bodyEl.querySelector("#tiles-check")?.addEventListener("click", () => {
          if (isLocked()) return;
          if (selectedId === data.correctOptionId) {
            onSuccess();
          } else {
            onMistake();
          }
        });
      };
      render();
    }
    renderOneStepChallenge(bodyEl, data, onSuccess, onMistake, isLocked) {
      bodyEl.innerHTML = `
      <div class="story-card">\u{1F3C0} ${data.story}</div>
      <div class="chalk-display">${data.equation}</div>
      <div class="onestep-input-row">
        <label class="onestep-label" for="onestep-input">${data.variable} =</label>
        <input id="onestep-input" class="chalk-input" type="text" inputmode="numeric" autocomplete="off" placeholder="?" />
      </div>
      <div class="quick-pick-label">Type your answer above or tap a quick-pick value:</div>
      <div class="quick-pick-row">
        ${data.quickChoices.map((val) => `<button type="button" class="quick-btn" data-val="${val}">${data.variable} = ${val}</button>`).join("")}
      </div>
      <div class="modal-actions">
        <button type="button" class="primary-btn" id="onestep-check">Check Solution</button>
      </div>
    `;
      const inputEl = bodyEl.querySelector("#onestep-input");
      window.setTimeout(() => inputEl?.focus(), 40);
      bodyEl.querySelectorAll(".quick-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (isLocked()) return;
          this.callbacks.onPlayClick();
          inputEl.value = btn.dataset.val || "";
          bodyEl.querySelectorAll(".quick-btn").forEach((b) => b.classList.remove("selected"));
          btn.classList.add("selected");
        });
      });
      const submit = () => {
        if (isLocked()) return;
        const raw = inputEl.value.trim();
        const parsed = Number(raw);
        if (raw !== "" && Number.isFinite(parsed) && parsed === data.answer) {
          inputEl.disabled = true;
          onSuccess();
        } else {
          onMistake();
        }
      };
      bodyEl.querySelector("#onestep-check")?.addEventListener("click", submit);
      inputEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          submit();
        }
      });
    }
    renderMistakeChallenge(bodyEl, data, onSuccess, onMistake, isLocked) {
      let selectedStep = null;
      let selectedExp = null;
      const render = () => {
        bodyEl.innerHTML = `
        <p class="prompt-text">${data.studentName} tried to solve <strong>${data.equation}</strong>, but made an error. Tap the wrong step AND explain the mistake.</p>
        <div class="mistake-section-label">1. Which step has the mistake?</div>
        <div class="steps-list">
          ${data.steps.map(
          (s) => `
              <button type="button" class="step-card ${selectedStep === s.stepNumber ? "selected" : ""}" data-step="${s.stepNumber}">
                <span class="step-tag">${s.label}</span>
                <span class="step-math">${s.math}</span>
              </button>
            `
        ).join("")}
        </div>
        <div class="mistake-section-label">2. What went wrong?</div>
        <div class="exp-list">
          ${data.explanations.map(
          (exp) => `
              <button type="button" class="exp-card ${selectedExp === exp.id ? "selected" : ""}" data-exp="${exp.id}">
                ${exp.text}
              </button>
            `
        ).join("")}
        </div>
        <div class="modal-actions">
          <button type="button" class="primary-btn" id="mistake-check">Submit Diagnosis</button>
        </div>
      `;
        bodyEl.querySelectorAll(".step-card").forEach((btn) => {
          btn.addEventListener("click", () => {
            if (isLocked()) return;
            this.callbacks.onPlayClick();
            selectedStep = Number(btn.dataset.step);
            render();
          });
        });
        bodyEl.querySelectorAll(".exp-card").forEach((btn) => {
          btn.addEventListener("click", () => {
            if (isLocked()) return;
            this.callbacks.onPlayClick();
            selectedExp = btn.dataset.exp || null;
            render();
          });
        });
        bodyEl.querySelector("#mistake-check")?.addEventListener("click", () => {
          if (isLocked()) return;
          if (selectedStep === data.wrongStepNumber && selectedExp === data.correctExplanationId) {
            onSuccess();
          } else {
            onMistake();
          }
        });
      };
      render();
    }
    renderNumberLineSvg(data) {
      const padX = 28;
      const width = 460;
      const lineY = 44;
      const span = data.max - data.min;
      const toX = (val) => padX + (val - data.min) / span * (width - padX * 2);
      const ticks = [];
      for (let v = data.min; v <= data.max; v++) {
        const tx = toX(v);
        ticks.push(`
        <line x1="${tx}" y1="${lineY - 7}" x2="${tx}" y2="${lineY + 7}" stroke="#dceae3" stroke-width="2"/>
        <text x="${tx}" y="${lineY + 24}" text-anchor="middle" fill="#f2f7f4" font-size="13" font-family="SpaceMono, monospace">${v}</text>
      `);
      }
      const bx = toX(data.boundary);
      const rayEnd = data.direction === "right" ? width - 10 : 10;
      const arrowHead = data.direction === "right" ? `<polygon points="${width - 4},${lineY} ${width - 18},${lineY - 8} ${width - 18},${lineY + 8}" fill="#ffd24c"/>` : `<polygon points="4,${lineY} 18,${lineY - 8} 18,${lineY + 8}" fill="#ffd24c"/>`;
      const circleSvg = data.closedCircle ? `<circle cx="${bx}" cy="${lineY}" r="8" fill="#ffd24c" stroke="#18362a" stroke-width="2.5"/>` : `<circle cx="${bx}" cy="${lineY}" r="8" fill="#18362a" stroke="#ffd24c" stroke-width="3.5"/>`;
      return `
      <svg viewBox="0 0 ${width} 84" class="numberline-svg" aria-label="Inequality number line">
        <line x1="12" y1="${lineY}" x2="${width - 12}" y2="${lineY}" stroke="#9dbab0" stroke-width="3"/>
        ${ticks.join("")}
        <line x1="${bx}" y1="${lineY}" x2="${rayEnd}" y2="${lineY}" stroke="#ffd24c" stroke-width="6" stroke-linecap="round"/>
        ${arrowHead}
        ${circleSvg}
      </svg>
    `;
    }
    renderNumberLineChallenge(bodyEl, data, onSuccess, onMistake, isLocked) {
      let selectedId = null;
      const render = () => {
        bodyEl.innerHTML = `
        <p class="prompt-text">Which inequality matches the number line graph shown on the chalkboard?</p>
        <div class="numberline-frame">
          ${this.renderNumberLineSvg(data)}
        </div>
        <div class="choice-grid-2x2">
          ${data.options.map(
          (opt) => `<button type="button" class="ineq-choice ${selectedId === opt.id ? "selected" : ""}" data-opt="${opt.id}">${opt.text}</button>`
        ).join("")}
        </div>
        <div class="modal-actions">
          <button type="button" class="primary-btn" id="nl-check">Check Graph</button>
        </div>
      `;
        bodyEl.querySelectorAll(".ineq-choice").forEach((btn) => {
          btn.addEventListener("click", () => {
            if (isLocked()) return;
            this.callbacks.onPlayClick();
            selectedId = btn.dataset.opt || null;
            render();
          });
        });
        bodyEl.querySelector("#nl-check")?.addEventListener("click", () => {
          if (isLocked()) return;
          if (selectedId === data.correctOptionId) {
            onSuccess();
          } else {
            onMistake();
          }
        });
      };
      render();
    }
    renderSolutionSetChallenge(bodyEl, data, onSuccess, onMistake, isLocked) {
      const selected = /* @__PURE__ */ new Set();
      const render = () => {
        bodyEl.innerHTML = `
        <p class="prompt-text">${data.prompt}</p>
        <div class="chalk-display">${data.inequality}</div>
        <div class="solset-grid">
          ${data.candidates.map((num) => {
          const checked = selected.has(num);
          return `
                <button type="button" class="solset-tile ${checked ? "checked" : ""}" data-val="${num}">
                  <span class="solset-check">${checked ? "\u2611" : "\u2610"}</span>
                  <span class="solset-num">${num}</span>
                </button>
              `;
        }).join("")}
        </div>
        <div class="modal-actions">
          <button type="button" class="primary-btn" id="solset-check">Check Solution Set</button>
        </div>
      `;
        bodyEl.querySelectorAll(".solset-tile").forEach((btn) => {
          btn.addEventListener("click", () => {
            if (isLocked()) return;
            this.callbacks.onPlayClick();
            const val = Number(btn.dataset.val);
            if (selected.has(val)) selected.delete(val);
            else selected.add(val);
            render();
          });
        });
        bodyEl.querySelector("#solset-check")?.addEventListener("click", () => {
          if (isLocked()) return;
          const chosen = Array.from(selected).sort((a, b) => a - b);
          const expected = [...data.correctValues].sort((a, b) => a - b);
          const match = chosen.length === expected.length && chosen.every((v, i) => v === expected[i]);
          if (match) {
            onSuccess();
          } else {
            onMistake();
          }
        });
      };
      render();
    }
    openNotebookModal(challenges, progress) {
      const honorTotal = Array.from(progress.values()).filter((p) => p.honorRoll).length;
      const triviaTotal = Array.from(progress.values()).filter((p) => p.triviaCorrect).length;
      const rowsHtml = challenges.map((ch) => {
        const p = progress.get(ch.id);
        const solved = Boolean(p?.solved);
        const honor = Boolean(p?.honorRoll);
        const qDone = p?.currentQuestionIndex ?? 0;
        const qTotal = ch.questions.length;
        return `
          <div class="nb-row ${solved ? "solved" : ""}">
            <div class="nb-row-left">
              <span class="nb-lock-num">#${ch.id}</span>
              <div>
                <div class="nb-lock-name">${ch.shortTitle}</div>
                <div class="nb-lock-sol">${ch.solTag} \u2022 ${solved ? "3/3 Done" : `${qDone}/${qTotal} Done`}</div>
              </div>
            </div>
            <div class="nb-row-right">
              <span class="nb-clue-pill" style="background:${solved ? ch.stickyColor : "#e5dfd2"}">
                ${solved ? `Clue: ${ch.codeChar}` : "Locked"}
              </span>
              <span class="nb-star-slot" title="${honor ? "Honor Roll Flawless Solve!" : "Solve all 3 questions with 0 mistakes for a star"}">
                ${honor ? '<img src="assets/sprites/honor_star.png" alt="Honor Roll Star" class="nb-star-img" />' : "\u2606"}
              </span>
            </div>
          </div>
        `;
      }).join("");
      this.openModalShell(
        "notebook",
        `
        <div class="modal-header">
          <div>
            <span class="sol-chip">STUDENT LOGBOOK</span>
            <h2 class="modal-title">Honor Roll Notebook (${honorTotal}/6 Stars \u2022 ${triviaTotal}/6 Trivia)</h2>
          </div>
          <button class="close-btn" id="modal-close-btn" type="button" aria-label="Close">\u2715</button>
        </div>
        <p class="prompt-text">Solve all 3 questions in a lock with zero mistakes to earn a shiny Honor Roll gold star sticker!</p>
        <div class="nb-list">${rowsHtml}</div>
      `,
        "notebook-modal"
      );
      this.modalBox.querySelector("#modal-close-btn")?.addEventListener("click", () => {
        this.callbacks.onPlayClick();
        this.closeModal();
      });
    }
    openKeypadModal(challenges, progress) {
      this.keypadBuffer = "";
      let granted = false;
      const solvedCount = Array.from(progress.values()).filter((p) => p.solved).length;
      const letters = Array.from(
        new Set(
          challenges.map((c) => c.codeChar.toUpperCase()).filter((ch) => /[A-Z]/.test(ch)).concat(["A", "B", "L", "M"])
        )
      ).slice(0, 6);
      const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", ...letters];
      const renderKeypad = (feedbackMsg = "", isErr = false) => {
        const slotsHtml = [0, 1, 2, 3, 4, 5].map(
          (i) => `<span class="kp-slot ${this.keypadBuffer[i] ? "filled" : ""} ${granted ? "granted" : ""}">${this.keypadBuffer[i] ?? "_"}</span>`
        ).join("");
        const notesHtml = challenges.map((ch) => {
          const p = progress.get(ch.id);
          return `
            <span class="kp-note" style="background:${p?.solved ? ch.stickyColor : "#3a4654"}; color:${p?.solved ? "#23180c" : "#9fb0c4"}">
              #${ch.id}: <strong>${p?.solved ? ch.codeChar : "?"}</strong>
            </span>
          `;
        }).join("");
        this.openModalShell(
          "keypad",
          `
          <div class="modal-header">
            <div>
              <span class="sol-chip">LAB EXIT DOOR</span>
              <h2 class="modal-title">Enter 6-Character Escape Code</h2>
            </div>
            <button class="close-btn" id="modal-close-btn" type="button" aria-label="Close">\u2715</button>
          </div>
          <div class="kp-notes-strip">${notesHtml}</div>
          ${solvedCount < 6 ? `<p class="prompt-text">You have ${solvedCount}/6 sticky-note clues. Finish the remaining chalkboard locks or enter the code in order (#1 to #6).</p>` : `<p class="prompt-text">All 6 clues collected! Enter clues #1 through #6 in order to unlock the door.</p>`}
          <div class="kp-screen ${granted ? "granted" : ""}">${slotsHtml}</div>
          <div class="kp-grid">
            ${keys.map((k) => `<button type="button" class="kp-key" data-key="${k}" ${granted ? "disabled" : ""}>${k}</button>`).join("")}
          </div>
          <div class="modal-actions">
            <button type="button" class="secondary-btn" id="kp-clear" ${granted ? "disabled" : ""}>Clear</button>
            <button type="button" class="secondary-btn" id="kp-back" ${granted ? "disabled" : ""}>\u232B Back</button>
            <button type="button" class="primary-btn" id="kp-submit" ${granted ? "disabled" : ""}>${granted ? "UNLOCKING..." : "UNLOCK DOOR"}</button>
          </div>
          <div class="feedback-line ${feedbackMsg ? isErr ? "err" : "ok" : "hidden"}" id="kp-feedback">${feedbackMsg}</div>
        `,
          "keypad-modal"
        );
        this.modalBox.querySelector("#modal-close-btn")?.addEventListener("click", () => {
          if (granted) return;
          this.callbacks.onPlayClick();
          this.closeModal();
        });
        this.modalBox.querySelectorAll(".kp-key").forEach((btn) => {
          btn.addEventListener("click", () => {
            if (granted) return;
            const k = btn.dataset.key || "";
            if (this.keypadBuffer.length < 6) {
              this.keypadBuffer += k;
              this.callbacks.onPlayKeypadBeep();
              renderKeypad();
            }
          });
        });
        this.modalBox.querySelector("#kp-clear")?.addEventListener("click", () => {
          if (granted) return;
          this.callbacks.onPlayClick();
          this.keypadBuffer = "";
          renderKeypad();
        });
        this.modalBox.querySelector("#kp-back")?.addEventListener("click", () => {
          if (granted) return;
          this.callbacks.onPlayClick();
          this.keypadBuffer = this.keypadBuffer.slice(0, -1);
          renderKeypad();
        });
        const attemptUnlock = () => {
          if (granted) return;
          if (this.keypadBuffer.length < 6) {
            renderKeypad("Enter all 6 characters (#1 through #6)!", true);
            return;
          }
          const ok = this.callbacks.onKeypadSubmit(this.keypadBuffer);
          if (ok) {
            granted = true;
            this.triggerConfettiBurst(36);
            renderKeypad("\u{1F513} ACCESS GRANTED! Door latch opening...", false);
          } else {
            this.triggerChalkMistOverlay();
            renderKeypad("Incorrect code! Check your sticky notes from #1 to #6.", true);
          }
        };
        this.modalBox.querySelector("#kp-submit")?.addEventListener("click", attemptUnlock);
        this.keypadKeyHandler = (e) => {
          if (this.activeModalName !== "keypad" || granted) return;
          if (/^[a-zA-Z0-9]$/.test(e.key)) {
            if (this.keypadBuffer.length < 6) {
              this.keypadBuffer += e.key.toUpperCase();
              this.callbacks.onPlayKeypadBeep();
              renderKeypad();
            }
          } else if (e.key === "Backspace") {
            this.keypadBuffer = this.keypadBuffer.slice(0, -1);
            renderKeypad();
          } else if (e.key === "Enter") {
            attemptUnlock();
          }
        };
        window.addEventListener("keydown", this.keypadKeyHandler);
      };
      renderKeypad();
    }
    openVictoryModal(timeRemaining, totalDuration, honorCount, triviaCount, record) {
      const elapsed = Math.max(0, totalDuration - timeRemaining);
      const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
      const starsHtml = Array.from(
        { length: 6 },
        (_, i) => i < honorCount ? `<img src="assets/sprites/honor_star.png" alt="Star" class="victory-star" />` : `<span class="victory-star-empty">\u2606</span>`
      ).join("");
      this.triggerConfettiBurst(48);
      this.openModalShell(
        "victory",
        `
        <div class="victory-header">
          <div class="sol-chip">DOOR UNLOCKED!</div>
          <h2 class="victory-title">YOU ESCAPED THE ALGEBRA LAB!</h2>
          <p class="prompt-text">Brilliant math teamwork! You cracked all 18 algebra challenges and unlocked the door!</p>
        </div>
        <div class="victory-stars-row">${starsHtml}</div>
        <div class="victory-stats">
          <div class="v-stat"><span>Escape Time</span><strong>${fmt(elapsed)}</strong></div>
          <div class="v-stat"><span>Time Left</span><strong>${fmt(timeRemaining)}</strong></div>
          <div class="v-stat"><span>Honor Badges</span><strong>${honorCount} / 6</strong></div>
          <div class="v-stat"><span>Bonus Trivia</span><strong>${triviaCount} / 6</strong></div>
          <div class="v-stat full-span"><span>Total Escapes</span><strong>${Math.max(1, record.escapesCount)}</strong></div>
        </div>
        <div class="modal-actions center">
          <button type="button" class="primary-btn start-btn" id="play-again-btn">PLAY AGAIN</button>
        </div>
      `,
        "victory-modal"
      );
      this.modalBox.querySelector("#play-again-btn")?.addEventListener("click", () => {
        this.callbacks.onRestartGame();
      });
    }
    openGameOverModal(solvedCount, honorCount) {
      this.openModalShell(
        "gameover",
        `
        <div class="victory-header">
          <div class="sol-chip">TIME'S UP</div>
          <h2 class="victory-title">THE SCHOOL BELL RANG!</h2>
          <p class="prompt-text">You solved ${solvedCount} of 6 locks and earned ${honorCount} Honor Roll stars. Ready for another try?</p>
        </div>
        <div class="modal-actions center">
          <button type="button" class="primary-btn start-btn" id="retry-btn">TRY AGAIN</button>
        </div>
      `,
        "victory-modal"
      );
      this.modalBox.querySelector("#retry-btn")?.addEventListener("click", () => {
        this.callbacks.onRestartGame();
      });
    }
  };

  // src/main.ts
  var TOTAL_TIME_SECONDS = 12 * 60;
  var AlgebraLabGame = class {
    phaserGame;
    scene;
    ui;
    audio = new AudioManager();
    challenges = [];
    progress = /* @__PURE__ */ new Map();
    screen = "title";
    timeRemaining = TOTAL_TIME_SECONDS;
    solvedOrderCounter = 0;
    powerOutage = false;
    doorUnlocked = false;
    paused = false;
    sceneReady = false;
    variantCounter = 0;
    saveRecord = { bestTimeRemaining: 0, bestHonorStars: 0, escapesCount: 0 };
    lastFrameTs = 0;
    async boot() {
      loadSaveRecord().then((rec) => {
        this.saveRecord = rec;
      });
      if (document.fonts?.ready) {
        await Promise.race([
          document.fonts.ready,
          new Promise((r) => setTimeout(r, 800))
        ]);
      }
      const uiRoot = document.getElementById("ui-root");
      const gameRoot = document.getElementById("game-root");
      if (!uiRoot || !gameRoot) {
        throw new Error("Missing #game-root or #ui-root container");
      }
      this.initRunData(0);
      this.ui = new GameUI(uiRoot, {
        onStartGame: () => this.startGame(),
        onRestartGame: () => this.restartGame(),
        onToggleAudio: () => this.toggleAudio(),
        onCloseModal: () => this.handleModalClosed(),
        onQuestionProgress: (id, nextIdx) => this.handleQuestionProgress(id, nextIdx),
        onAttemptSuccess: (id) => this.handleChallengeSolved(id),
        onAttemptMistake: (id) => this.handleChallengeMistake(id),
        onTriviaResult: (id, correct) => this.handleTriviaResult(id, correct),
        onKeypadSubmit: (code) => this.handleKeypadSubmit(code),
        onPlayClick: () => this.audio.playClick(),
        onPlayKeypadBeep: () => this.audio.playKeypadBeep()
      });
      this.scene = new ClassroomScene();
      this.scene.configure(this.challenges, this.progress, {
        onSelectChallenge: (id) => this.openChallenge(id),
        onOpenKeypad: () => this.openKeypad(),
        onOpenNotebook: () => this.openNotebook(),
        onToggleRadio: () => this.cycleRadioTrack(),
        onReady: () => {
          this.sceneReady = true;
          const track = this.audio.getCurrentTrack();
          this.scene.setMusicPlaying(this.audio.isMusicPlaying(), track.shortLabel);
          this.scene.refreshVisualState();
        }
      });
      this.phaserGame = new import_phaser2.default.Game({
        type: import_phaser2.default.AUTO,
        parent: gameRoot,
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#25392f",
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          autoCenter: import_phaser2.default.Scale.NO_CENTER
        },
        render: {
          antialias: true,
          mipmapFilter: "LINEAR_MIPMAP_LINEAR"
        },
        scene: [this.scene]
      });
      this.phaserGame.canvas?.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
      });
      this.registerWindowHandle();
      this.ui.showTitle();
      this.ui.updateHud(this.timeRemaining, this.progress);
      this.ui.updateAudioButton(this.audio.isMuted());
      this.lastFrameTs = performance.now();
      requestAnimationFrame((ts) => this.tick(ts));
    }
    initRunData(variantIdx) {
      this.challenges = createRunChallenges(variantIdx);
      this.progress = /* @__PURE__ */ new Map();
      for (const ch of this.challenges) {
        this.progress.set(ch.id, {
          id: ch.id,
          solved: false,
          currentQuestionIndex: 0,
          mistakes: 0,
          honorRoll: false,
          codeChar: ch.codeChar,
          solvedOrder: 0,
          triviaAnswered: false,
          triviaCorrect: false
        });
      }
      this.timeRemaining = TOTAL_TIME_SECONDS;
      this.solvedOrderCounter = 0;
      this.powerOutage = false;
      this.doorUnlocked = false;
      this.paused = false;
    }
    getEscapeCode() {
      return this.challenges.slice().sort((a, b) => a.id - b.id).map((c) => c.codeChar.toUpperCase()).join("");
    }
    getSolvedCount() {
      let count = 0;
      this.progress.forEach((p) => {
        if (p.solved) count++;
      });
      return count;
    }
    getHonorCount() {
      let count = 0;
      this.progress.forEach((p) => {
        if (p.honorRoll) count++;
      });
      return count;
    }
    getTriviaBonusCount() {
      let count = 0;
      this.progress.forEach((p) => {
        if (p.triviaCorrect) count++;
      });
      return count;
    }
    startGame() {
      this.audio.unlockAndStartMusic();
      this.screen = "playing";
      this.ui.showGameplay();
      this.ui.setPowerOutageMode(false);
      this.ui.updateHud(this.timeRemaining, this.progress);
      this.ui.updateAudioButton(this.audio.isMuted());
      if (this.sceneReady) {
        this.scene.resetDoorState();
        this.scene.setModalOpen(false);
        this.scene.setPowerOutage(false, false);
        const track = this.audio.getCurrentTrack();
        this.scene.setMusicPlaying(!this.audio.isMuted() && !track.isOff, track.shortLabel);
        this.scene.refreshVisualState();
      }
      this.audio.playChalk();
      this.ui.showToast("Pick any of the 6 chalkboard locks \u2014 3 quick algebra questions each!", "info", 4e3);
    }
    restartGame() {
      this.audio.playClick();
      this.variantCounter++;
      this.initRunData(this.variantCounter);
      this.screen = "playing";
      this.ui.closeModal(true);
      this.ui.showGameplay();
      this.ui.setPowerOutageMode(false);
      this.ui.updateHud(this.timeRemaining, this.progress);
      if (this.sceneReady) {
        this.scene.resetDoorState();
        this.scene.configure(this.challenges, this.progress, {
          onSelectChallenge: (id) => this.openChallenge(id),
          onOpenKeypad: () => this.openKeypad(),
          onOpenNotebook: () => this.openNotebook(),
          onToggleRadio: () => this.cycleRadioTrack(),
          onReady: () => {
          }
        });
        this.scene.setModalOpen(false);
        this.scene.setPowerOutage(false, false);
        const track = this.audio.getCurrentTrack();
        this.scene.setMusicPlaying(!this.audio.isMuted() && !track.isOff, track.shortLabel);
        this.scene.refreshVisualState();
      }
      this.ui.showToast("New Algebra Lab locks loaded! Good luck!", "info", 3200);
    }
    toggleAudio() {
      const muted = this.audio.toggleMute();
      this.ui.updateAudioButton(muted);
      if (this.sceneReady) {
        const track = this.audio.getCurrentTrack();
        this.scene.setMusicPlaying(!muted && !track.isOff, track.shortLabel);
      }
    }
    cycleRadioTrack() {
      const track = this.audio.cycleRadioTrack();
      this.ui.updateAudioButton(this.audio.isMuted());
      if (this.sceneReady) {
        this.scene.setMusicPlaying(!track.isOff && !this.audio.isMuted(), track.shortLabel);
      }
      if (track.isOff) {
        this.ui.showToast("\u{1F4FB} Desk Radio turned off \u2014 click again for lo-fi study beats!", "info", 2600);
      } else {
        this.ui.showToast(`\u{1F4FB} Now Playing: ${track.label}`, "info", 2800);
      }
    }
    openChallenge(id) {
      if (this.screen !== "playing") return;
      const ch = this.challenges.find((c) => c.id === id);
      const prog = this.progress.get(id);
      if (!ch || !prog) return;
      this.audio.playChalk();
      if (this.sceneReady) this.scene.setModalOpen(true);
      this.ui.openChallengeModal(ch, prog);
    }
    openKeypad() {
      if (this.screen !== "playing") return;
      this.audio.playKeypadBeep(680);
      if (this.sceneReady) this.scene.setModalOpen(true);
      this.ui.openKeypadModal(this.challenges, this.progress);
    }
    openNotebook() {
      if (this.screen !== "playing") return;
      this.audio.playClick();
      if (this.sceneReady) this.scene.setModalOpen(true);
      this.ui.openNotebookModal(this.challenges, this.progress);
    }
    handleModalClosed() {
      if (this.sceneReady) {
        this.scene.setModalOpen(false);
      }
      if (this.screen === "playing" && this.getSolvedCount() >= 3 && !this.powerOutage) {
        window.setTimeout(() => {
          if (this.screen !== "playing" || this.powerOutage) return;
          this.triggerPowerOutage();
        }, 450);
      }
    }
    handleQuestionProgress(id, nextQuestionIndex) {
      const prog = this.progress.get(id);
      if (prog && !prog.solved) {
        prog.currentQuestionIndex = Math.max(prog.currentQuestionIndex, nextQuestionIndex);
      }
      this.audio.playCorrectPizzazz(nextQuestionIndex);
      if (this.sceneReady) {
        this.scene.refreshVisualState();
      }
    }
    handleChallengeMistake(id) {
      const prog = this.progress.get(id);
      if (prog && !prog.solved) {
        prog.mistakes++;
      }
      this.audio.playErrorPuff();
      if (this.sceneReady) {
        this.scene.triggerChalkDust();
      }
      if (navigator.vibrate) {
        try {
          navigator.vibrate(20);
        } catch {
        }
      }
    }
    handleTriviaResult(id, correct) {
      const prog = this.progress.get(id);
      if (prog && !prog.triviaAnswered) {
        prog.triviaAnswered = true;
        prog.triviaCorrect = correct;
      }
      if (correct) {
        this.audio.playTriviaFanfare();
        if (this.sceneReady) {
          this.scene.triggerCelebrationBurst(void 0, void 0, 32);
        }
      } else {
        this.audio.playClick();
      }
      this.ui.updateHud(this.timeRemaining, this.progress);
    }
    handleChallengeSolved(id) {
      const prog = this.progress.get(id);
      const ch = this.challenges.find((c) => c.id === id);
      if (!prog || prog.solved) return;
      this.solvedOrderCounter++;
      prog.solved = true;
      prog.currentQuestionIndex = ch ? ch.questions.length : 3;
      prog.solvedOrder = this.solvedOrderCounter;
      prog.honorRoll = prog.mistakes === 0;
      if (prog.honorRoll) {
        this.audio.playHonorChime();
      } else {
        this.audio.playStickyPop();
      }
      this.ui.updateHud(this.timeRemaining, this.progress);
      if (this.sceneReady) {
        this.scene.refreshVisualState();
        this.scene.triggerCelebrationBurst(void 0, void 0, 46);
      }
      const solvedTotal = this.getSolvedCount();
      if (solvedTotal === 6) {
        this.ui.showToast(
          `All 6 clues collected! Click the Door Keypad to enter code ${this.getEscapeCode()}!`,
          "success",
          5e3
        );
      } else if (prog.honorRoll) {
        this.ui.showToast(
          `Sticky Note #${id} (${prog.codeChar}) added + \u2B50 Honor Roll Star earned!`,
          "success",
          3400
        );
      } else {
        this.ui.showToast(
          `Sticky Note #${id} (${prog.codeChar}) added to your desk!`,
          "success",
          3e3
        );
      }
    }
    triggerPowerOutage() {
      this.powerOutage = true;
      this.audio.playPowerOutage();
      this.ui.setPowerOutageMode(true);
      if (this.sceneReady) {
        this.scene.setPowerOutage(true, true);
      }
      this.ui.showToast(
        "\u26A1 POWER OUTAGE! Move your flashlight beam to finish the remaining locks!",
        "alert",
        5200
      );
    }
    handleKeypadSubmit(code) {
      const expected = this.getEscapeCode();
      if (code.trim().toUpperCase() === expected) {
        this.screen = "victory";
        this.doorUnlocked = true;
        this.audio.playDoorUnlock();
        const honor = this.getHonorCount();
        const triviaCount = this.getTriviaBonusCount();
        this.ui.setPowerOutageMode(false);
        this.ui.showToast("\u{1F513} ACCESS GRANTED! The algebra lab door is unlocking...", "success", 2600);
        const finishVictory = () => {
          this.audio.playVictory();
          saveEscapeRecord(this.timeRemaining, honor).then((rec) => {
            this.saveRecord = rec;
            this.ui.openVictoryModal(this.timeRemaining, TOTAL_TIME_SECONDS, honor, triviaCount, rec);
          });
        };
        window.setTimeout(() => {
          if (this.screen !== "victory") return;
          this.ui.closeModal(true);
          if (this.sceneReady) {
            this.scene.playDoorUnlockAnimation(finishVictory);
          } else {
            finishVictory();
          }
        }, 480);
        return true;
      }
      this.audio.playErrorPuff();
      if (this.sceneReady) {
        this.scene.triggerChalkDust();
      }
      return false;
    }
    stepSimulation(dtSeconds) {
      if (this.screen !== "playing" || this.paused) return;
      if (dtSeconds <= 0) return;
      this.timeRemaining = Math.max(0, this.timeRemaining - dtSeconds);
      this.ui.updateHud(this.timeRemaining, this.progress);
      if (this.timeRemaining <= 0) {
        this.screen = "gameover";
        this.audio.playErrorPuff();
        if (this.sceneReady) this.scene.setModalOpen(true);
        this.ui.openGameOverModal(this.getSolvedCount(), this.getHonorCount());
      }
    }
    tick(ts) {
      const dt = Math.min(0.1, Math.max(0, (ts - this.lastFrameTs) / 1e3));
      this.lastFrameTs = ts;
      this.stepSimulation(dt);
      requestAnimationFrame((nextTs) => this.tick(nextTs));
    }
    buildStateSnapshot() {
      const pos = this.sceneReady ? this.scene.getFlashlightPosition() : { x: 640, y: 360 };
      const solvedCount = this.getSolvedCount();
      const honorCount = this.getHonorCount();
      const triviaBonusCount = this.getTriviaBonusCount();
      return {
        screen: this.screen,
        score: solvedCount * 100 + honorCount * 50 + triviaBonusCount * 25,
        lives: 1,
        timeRemaining: Math.round(this.timeRemaining),
        solvedCount,
        honorCount,
        triviaBonusCount,
        powerOutage: this.powerOutage,
        doorUnlocked: this.doorUnlocked,
        activeModal: this.ui?.getActiveModal() ?? null,
        escapeCode: this.getEscapeCode(),
        player: {
          x: pos.x,
          y: pos.y,
          flashlightActive: this.powerOutage
        }
      };
    }
    registerWindowHandle() {
      const self = this;
      const handle = {
        get state() {
          return self.buildStateSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds / 0.1));
          const stepDt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.stepSimulation(stepDt);
          }
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        openChallenge(id) {
          self.openChallenge(id);
        },
        openKeypad() {
          self.openKeypad();
        },
        openNotebook() {
          self.openNotebook();
        },
        closeModal() {
          self.ui.closeModal();
        }
      };
      window.game = handle;
    }
  };
  var app = new AlgebraLabGame();
  app.boot().catch((err) => {
    console.error("Failed to boot Algebra Lab Escape:", err);
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLVVjVjE5Si9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvQ2xhc3Nyb29tU2NlbmUudHMiLCAiLi4vc3JjL3BsYXRmb3JtLnRzIiwgIi4uL3NyYy9wdXp6bGVzLnRzIiwgIi4uL3NyYy91aS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBBdWRpb01hbmFnZXIgfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IENsYXNzcm9vbVNjZW5lIH0gZnJvbSAnLi9DbGFzc3Jvb21TY2VuZSc7XG5pbXBvcnQgeyBsb2FkU2F2ZVJlY29yZCwgc2F2ZUVzY2FwZVJlY29yZCB9IGZyb20gJy4vcGxhdGZvcm0nO1xuaW1wb3J0IHsgY3JlYXRlUnVuQ2hhbGxlbmdlcyB9IGZyb20gJy4vcHV6emxlcyc7XG5pbXBvcnQge1xuICBDaGFsbGVuZ2VEZWZpbml0aW9uLFxuICBDaGFsbGVuZ2VJZCxcbiAgQ2hhbGxlbmdlUHJvZ3Jlc3MsXG4gIEdhbWVIYW5kbGUsXG4gIEdhbWVIYW5kbGVTdGF0ZSxcbiAgU2F2ZVJlY29yZCxcbiAgU2NyZWVuU3RhdGUsXG59IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgR2FtZVVJIH0gZnJvbSAnLi91aSc7XG5cbmNvbnN0IFRPVEFMX1RJTUVfU0VDT05EUyA9IDEyICogNjA7IC8vIDEyOjAwIGNvdW50ZG93blxuXG5jbGFzcyBBbGdlYnJhTGFiR2FtZSB7XG4gIHByaXZhdGUgcGhhc2VyR2FtZSE6IFBoYXNlci5HYW1lO1xuICBwcml2YXRlIHNjZW5lITogQ2xhc3Nyb29tU2NlbmU7XG4gIHByaXZhdGUgdWkhOiBHYW1lVUk7XG4gIHByaXZhdGUgYXVkaW8gPSBuZXcgQXVkaW9NYW5hZ2VyKCk7XG5cbiAgcHJpdmF0ZSBjaGFsbGVuZ2VzOiBDaGFsbGVuZ2VEZWZpbml0aW9uW10gPSBbXTtcbiAgcHJpdmF0ZSBwcm9ncmVzcyA9IG5ldyBNYXA8Q2hhbGxlbmdlSWQsIENoYWxsZW5nZVByb2dyZXNzPigpO1xuICBwcml2YXRlIHNjcmVlbjogU2NyZWVuU3RhdGUgPSAndGl0bGUnO1xuICBwcml2YXRlIHRpbWVSZW1haW5pbmcgPSBUT1RBTF9USU1FX1NFQ09ORFM7XG4gIHByaXZhdGUgc29sdmVkT3JkZXJDb3VudGVyID0gMDtcbiAgcHJpdmF0ZSBwb3dlck91dGFnZSA9IGZhbHNlO1xuICBwcml2YXRlIGRvb3JVbmxvY2tlZCA9IGZhbHNlO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIHNjZW5lUmVhZHkgPSBmYWxzZTtcbiAgcHJpdmF0ZSB2YXJpYW50Q291bnRlciA9IDA7XG4gIHByaXZhdGUgc2F2ZVJlY29yZDogU2F2ZVJlY29yZCA9IHsgYmVzdFRpbWVSZW1haW5pbmc6IDAsIGJlc3RIb25vclN0YXJzOiAwLCBlc2NhcGVzQ291bnQ6IDAgfTtcblxuICBwcml2YXRlIGxhc3RGcmFtZVRzID0gMDtcblxuICBwdWJsaWMgYXN5bmMgYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICAvLyBIeWRyYXRlIHNhdmVkIHJlY29yZCB3aXRob3V0IGJsb2NraW5nIGJvb3RcbiAgICBsb2FkU2F2ZVJlY29yZCgpLnRoZW4oKHJlYykgPT4ge1xuICAgICAgdGhpcy5zYXZlUmVjb3JkID0gcmVjO1xuICAgIH0pO1xuXG4gICAgaWYgKGRvY3VtZW50LmZvbnRzPy5yZWFkeSkge1xuICAgICAgYXdhaXQgUHJvbWlzZS5yYWNlKFtcbiAgICAgICAgZG9jdW1lbnQuZm9udHMucmVhZHksXG4gICAgICAgIG5ldyBQcm9taXNlPHZvaWQ+KChyKSA9PiBzZXRUaW1lb3V0KHIsIDgwMCkpLFxuICAgICAgXSk7XG4gICAgfVxuXG4gICAgY29uc3QgdWlSb290ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VpLXJvb3QnKTtcbiAgICBjb25zdCBnYW1lUm9vdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lLXJvb3QnKTtcbiAgICBpZiAoIXVpUm9vdCB8fCAhZ2FtZVJvb3QpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcignTWlzc2luZyAjZ2FtZS1yb290IG9yICN1aS1yb290IGNvbnRhaW5lcicpO1xuICAgIH1cblxuICAgIHRoaXMuaW5pdFJ1bkRhdGEoMCk7XG5cbiAgICB0aGlzLnVpID0gbmV3IEdhbWVVSSh1aVJvb3QsIHtcbiAgICAgIG9uU3RhcnRHYW1lOiAoKSA9PiB0aGlzLnN0YXJ0R2FtZSgpLFxuICAgICAgb25SZXN0YXJ0R2FtZTogKCkgPT4gdGhpcy5yZXN0YXJ0R2FtZSgpLFxuICAgICAgb25Ub2dnbGVBdWRpbzogKCkgPT4gdGhpcy50b2dnbGVBdWRpbygpLFxuICAgICAgb25DbG9zZU1vZGFsOiAoKSA9PiB0aGlzLmhhbmRsZU1vZGFsQ2xvc2VkKCksXG4gICAgICBvblF1ZXN0aW9uUHJvZ3Jlc3M6IChpZCwgbmV4dElkeCkgPT4gdGhpcy5oYW5kbGVRdWVzdGlvblByb2dyZXNzKGlkLCBuZXh0SWR4KSxcbiAgICAgIG9uQXR0ZW1wdFN1Y2Nlc3M6IChpZCkgPT4gdGhpcy5oYW5kbGVDaGFsbGVuZ2VTb2x2ZWQoaWQpLFxuICAgICAgb25BdHRlbXB0TWlzdGFrZTogKGlkKSA9PiB0aGlzLmhhbmRsZUNoYWxsZW5nZU1pc3Rha2UoaWQpLFxuICAgICAgb25Ucml2aWFSZXN1bHQ6IChpZCwgY29ycmVjdCkgPT4gdGhpcy5oYW5kbGVUcml2aWFSZXN1bHQoaWQsIGNvcnJlY3QpLFxuICAgICAgb25LZXlwYWRTdWJtaXQ6IChjb2RlKSA9PiB0aGlzLmhhbmRsZUtleXBhZFN1Ym1pdChjb2RlKSxcbiAgICAgIG9uUGxheUNsaWNrOiAoKSA9PiB0aGlzLmF1ZGlvLnBsYXlDbGljaygpLFxuICAgICAgb25QbGF5S2V5cGFkQmVlcDogKCkgPT4gdGhpcy5hdWRpby5wbGF5S2V5cGFkQmVlcCgpLFxuICAgIH0pO1xuXG4gICAgdGhpcy5zY2VuZSA9IG5ldyBDbGFzc3Jvb21TY2VuZSgpO1xuICAgIHRoaXMuc2NlbmUuY29uZmlndXJlKHRoaXMuY2hhbGxlbmdlcywgdGhpcy5wcm9ncmVzcywge1xuICAgICAgb25TZWxlY3RDaGFsbGVuZ2U6IChpZCkgPT4gdGhpcy5vcGVuQ2hhbGxlbmdlKGlkKSxcbiAgICAgIG9uT3BlbktleXBhZDogKCkgPT4gdGhpcy5vcGVuS2V5cGFkKCksXG4gICAgICBvbk9wZW5Ob3RlYm9vazogKCkgPT4gdGhpcy5vcGVuTm90ZWJvb2soKSxcbiAgICAgIG9uVG9nZ2xlUmFkaW86ICgpID0+IHRoaXMuY3ljbGVSYWRpb1RyYWNrKCksXG4gICAgICBvblJlYWR5OiAoKSA9PiB7XG4gICAgICAgIHRoaXMuc2NlbmVSZWFkeSA9IHRydWU7XG4gICAgICAgIGNvbnN0IHRyYWNrID0gdGhpcy5hdWRpby5nZXRDdXJyZW50VHJhY2soKTtcbiAgICAgICAgdGhpcy5zY2VuZS5zZXRNdXNpY1BsYXlpbmcodGhpcy5hdWRpby5pc011c2ljUGxheWluZygpLCB0cmFjay5zaG9ydExhYmVsKTtcbiAgICAgICAgdGhpcy5zY2VuZS5yZWZyZXNoVmlzdWFsU3RhdGUoKTtcbiAgICAgIH0sXG4gICAgfSk7XG5cbiAgICB0aGlzLnBoYXNlckdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgICBwYXJlbnQ6IGdhbWVSb290LFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMjUzOTJmJyxcbiAgICAgIHNjYWxlOiB7XG4gICAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgICB9LFxuICAgICAgcmVuZGVyOiB7XG4gICAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgICAgfSxcbiAgICAgIHNjZW5lOiBbdGhpcy5zY2VuZV0sXG4gICAgfSk7XG5cbiAgICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgICB0aGlzLnBoYXNlckdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMucmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTtcbiAgICB0aGlzLnVpLnNob3dUaXRsZSgpO1xuICAgIHRoaXMudWkudXBkYXRlSHVkKHRoaXMudGltZVJlbWFpbmluZywgdGhpcy5wcm9ncmVzcyk7XG4gICAgdGhpcy51aS51cGRhdGVBdWRpb0J1dHRvbih0aGlzLmF1ZGlvLmlzTXV0ZWQoKSk7XG5cbiAgICB0aGlzLmxhc3RGcmFtZVRzID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCh0cykgPT4gdGhpcy50aWNrKHRzKSk7XG4gIH1cblxuICBwcml2YXRlIGluaXRSdW5EYXRhKHZhcmlhbnRJZHg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuY2hhbGxlbmdlcyA9IGNyZWF0ZVJ1bkNoYWxsZW5nZXModmFyaWFudElkeCk7XG4gICAgdGhpcy5wcm9ncmVzcyA9IG5ldyBNYXA8Q2hhbGxlbmdlSWQsIENoYWxsZW5nZVByb2dyZXNzPigpO1xuICAgIGZvciAoY29uc3QgY2ggb2YgdGhpcy5jaGFsbGVuZ2VzKSB7XG4gICAgICB0aGlzLnByb2dyZXNzLnNldChjaC5pZCwge1xuICAgICAgICBpZDogY2guaWQsXG4gICAgICAgIHNvbHZlZDogZmFsc2UsXG4gICAgICAgIGN1cnJlbnRRdWVzdGlvbkluZGV4OiAwLFxuICAgICAgICBtaXN0YWtlczogMCxcbiAgICAgICAgaG9ub3JSb2xsOiBmYWxzZSxcbiAgICAgICAgY29kZUNoYXI6IGNoLmNvZGVDaGFyLFxuICAgICAgICBzb2x2ZWRPcmRlcjogMCxcbiAgICAgICAgdHJpdmlhQW5zd2VyZWQ6IGZhbHNlLFxuICAgICAgICB0cml2aWFDb3JyZWN0OiBmYWxzZSxcbiAgICAgIH0pO1xuICAgIH1cbiAgICB0aGlzLnRpbWVSZW1haW5pbmcgPSBUT1RBTF9USU1FX1NFQ09ORFM7XG4gICAgdGhpcy5zb2x2ZWRPcmRlckNvdW50ZXIgPSAwO1xuICAgIHRoaXMucG93ZXJPdXRhZ2UgPSBmYWxzZTtcbiAgICB0aGlzLmRvb3JVbmxvY2tlZCA9IGZhbHNlO1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gIH1cblxuICBwcml2YXRlIGdldEVzY2FwZUNvZGUoKTogc3RyaW5nIHtcbiAgICByZXR1cm4gdGhpcy5jaGFsbGVuZ2VzXG4gICAgICAuc2xpY2UoKVxuICAgICAgLnNvcnQoKGEsIGIpID0+IGEuaWQgLSBiLmlkKVxuICAgICAgLm1hcCgoYykgPT4gYy5jb2RlQ2hhci50b1VwcGVyQ2FzZSgpKVxuICAgICAgLmpvaW4oJycpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRTb2x2ZWRDb3VudCgpOiBudW1iZXIge1xuICAgIGxldCBjb3VudCA9IDA7XG4gICAgdGhpcy5wcm9ncmVzcy5mb3JFYWNoKChwKSA9PiB7XG4gICAgICBpZiAocC5zb2x2ZWQpIGNvdW50Kys7XG4gICAgfSk7XG4gICAgcmV0dXJuIGNvdW50O1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRIb25vckNvdW50KCk6IG51bWJlciB7XG4gICAgbGV0IGNvdW50ID0gMDtcbiAgICB0aGlzLnByb2dyZXNzLmZvckVhY2goKHApID0+IHtcbiAgICAgIGlmIChwLmhvbm9yUm9sbCkgY291bnQrKztcbiAgICB9KTtcbiAgICByZXR1cm4gY291bnQ7XG4gIH1cblxuICBwcml2YXRlIGdldFRyaXZpYUJvbnVzQ291bnQoKTogbnVtYmVyIHtcbiAgICBsZXQgY291bnQgPSAwO1xuICAgIHRoaXMucHJvZ3Jlc3MuZm9yRWFjaCgocCkgPT4ge1xuICAgICAgaWYgKHAudHJpdmlhQ29ycmVjdCkgY291bnQrKztcbiAgICB9KTtcbiAgICByZXR1cm4gY291bnQ7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0TXVzaWMoKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnVpLnNob3dHYW1lcGxheSgpO1xuICAgIHRoaXMudWkuc2V0UG93ZXJPdXRhZ2VNb2RlKGZhbHNlKTtcbiAgICB0aGlzLnVpLnVwZGF0ZUh1ZCh0aGlzLnRpbWVSZW1haW5pbmcsIHRoaXMucHJvZ3Jlc3MpO1xuICAgIHRoaXMudWkudXBkYXRlQXVkaW9CdXR0b24odGhpcy5hdWRpby5pc011dGVkKCkpO1xuICAgIGlmICh0aGlzLnNjZW5lUmVhZHkpIHtcbiAgICAgIHRoaXMuc2NlbmUucmVzZXREb29yU3RhdGUoKTtcbiAgICAgIHRoaXMuc2NlbmUuc2V0TW9kYWxPcGVuKGZhbHNlKTtcbiAgICAgIHRoaXMuc2NlbmUuc2V0UG93ZXJPdXRhZ2UoZmFsc2UsIGZhbHNlKTtcbiAgICAgIGNvbnN0IHRyYWNrID0gdGhpcy5hdWRpby5nZXRDdXJyZW50VHJhY2soKTtcbiAgICAgIHRoaXMuc2NlbmUuc2V0TXVzaWNQbGF5aW5nKCF0aGlzLmF1ZGlvLmlzTXV0ZWQoKSAmJiAhdHJhY2suaXNPZmYsIHRyYWNrLnNob3J0TGFiZWwpO1xuICAgICAgdGhpcy5zY2VuZS5yZWZyZXNoVmlzdWFsU3RhdGUoKTtcbiAgICB9XG4gICAgdGhpcy5hdWRpby5wbGF5Q2hhbGsoKTtcbiAgICB0aGlzLnVpLnNob3dUb2FzdCgnUGljayBhbnkgb2YgdGhlIDYgY2hhbGtib2FyZCBsb2NrcyBcdTIwMTQgMyBxdWljayBhbGdlYnJhIHF1ZXN0aW9ucyBlYWNoIScsICdpbmZvJywgNDAwMCk7XG4gIH1cblxuICBwcml2YXRlIHJlc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgdGhpcy52YXJpYW50Q291bnRlcisrO1xuICAgIHRoaXMuaW5pdFJ1bkRhdGEodGhpcy52YXJpYW50Q291bnRlcik7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy51aS5jbG9zZU1vZGFsKHRydWUpO1xuICAgIHRoaXMudWkuc2hvd0dhbWVwbGF5KCk7XG4gICAgdGhpcy51aS5zZXRQb3dlck91dGFnZU1vZGUoZmFsc2UpO1xuICAgIHRoaXMudWkudXBkYXRlSHVkKHRoaXMudGltZVJlbWFpbmluZywgdGhpcy5wcm9ncmVzcyk7XG4gICAgaWYgKHRoaXMuc2NlbmVSZWFkeSkge1xuICAgICAgdGhpcy5zY2VuZS5yZXNldERvb3JTdGF0ZSgpO1xuICAgICAgdGhpcy5zY2VuZS5jb25maWd1cmUodGhpcy5jaGFsbGVuZ2VzLCB0aGlzLnByb2dyZXNzLCB7XG4gICAgICAgIG9uU2VsZWN0Q2hhbGxlbmdlOiAoaWQpID0+IHRoaXMub3BlbkNoYWxsZW5nZShpZCksXG4gICAgICAgIG9uT3BlbktleXBhZDogKCkgPT4gdGhpcy5vcGVuS2V5cGFkKCksXG4gICAgICAgIG9uT3Blbk5vdGVib29rOiAoKSA9PiB0aGlzLm9wZW5Ob3RlYm9vaygpLFxuICAgICAgICBvblRvZ2dsZVJhZGlvOiAoKSA9PiB0aGlzLmN5Y2xlUmFkaW9UcmFjaygpLFxuICAgICAgICBvblJlYWR5OiAoKSA9PiB7fSxcbiAgICAgIH0pO1xuICAgICAgdGhpcy5zY2VuZS5zZXRNb2RhbE9wZW4oZmFsc2UpO1xuICAgICAgdGhpcy5zY2VuZS5zZXRQb3dlck91dGFnZShmYWxzZSwgZmFsc2UpO1xuICAgICAgY29uc3QgdHJhY2sgPSB0aGlzLmF1ZGlvLmdldEN1cnJlbnRUcmFjaygpO1xuICAgICAgdGhpcy5zY2VuZS5zZXRNdXNpY1BsYXlpbmcoIXRoaXMuYXVkaW8uaXNNdXRlZCgpICYmICF0cmFjay5pc09mZiwgdHJhY2suc2hvcnRMYWJlbCk7XG4gICAgICB0aGlzLnNjZW5lLnJlZnJlc2hWaXN1YWxTdGF0ZSgpO1xuICAgIH1cbiAgICB0aGlzLnVpLnNob3dUb2FzdCgnTmV3IEFsZ2VicmEgTGFiIGxvY2tzIGxvYWRlZCEgR29vZCBsdWNrIScsICdpbmZvJywgMzIwMCk7XG4gIH1cblxuICBwcml2YXRlIHRvZ2dsZUF1ZGlvKCk6IHZvaWQge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgdGhpcy51aS51cGRhdGVBdWRpb0J1dHRvbihtdXRlZCk7XG4gICAgaWYgKHRoaXMuc2NlbmVSZWFkeSkge1xuICAgICAgY29uc3QgdHJhY2sgPSB0aGlzLmF1ZGlvLmdldEN1cnJlbnRUcmFjaygpO1xuICAgICAgdGhpcy5zY2VuZS5zZXRNdXNpY1BsYXlpbmcoIW11dGVkICYmICF0cmFjay5pc09mZiwgdHJhY2suc2hvcnRMYWJlbCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjeWNsZVJhZGlvVHJhY2soKTogdm9pZCB7XG4gICAgY29uc3QgdHJhY2sgPSB0aGlzLmF1ZGlvLmN5Y2xlUmFkaW9UcmFjaygpO1xuICAgIHRoaXMudWkudXBkYXRlQXVkaW9CdXR0b24odGhpcy5hdWRpby5pc011dGVkKCkpO1xuICAgIGlmICh0aGlzLnNjZW5lUmVhZHkpIHtcbiAgICAgIHRoaXMuc2NlbmUuc2V0TXVzaWNQbGF5aW5nKCF0cmFjay5pc09mZiAmJiAhdGhpcy5hdWRpby5pc011dGVkKCksIHRyYWNrLnNob3J0TGFiZWwpO1xuICAgIH1cbiAgICBpZiAodHJhY2suaXNPZmYpIHtcbiAgICAgIHRoaXMudWkuc2hvd1RvYXN0KCdcdUQ4M0RcdURDRkIgRGVzayBSYWRpbyB0dXJuZWQgb2ZmIFx1MjAxNCBjbGljayBhZ2FpbiBmb3IgbG8tZmkgc3R1ZHkgYmVhdHMhJywgJ2luZm8nLCAyNjAwKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy51aS5zaG93VG9hc3QoYFx1RDgzRFx1RENGQiBOb3cgUGxheWluZzogJHt0cmFjay5sYWJlbH1gLCAnaW5mbycsIDI4MDApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgb3BlbkNoYWxsZW5nZShpZDogQ2hhbGxlbmdlSWQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGNvbnN0IGNoID0gdGhpcy5jaGFsbGVuZ2VzLmZpbmQoKGMpID0+IGMuaWQgPT09IGlkKTtcbiAgICBjb25zdCBwcm9nID0gdGhpcy5wcm9ncmVzcy5nZXQoaWQpO1xuICAgIGlmICghY2ggfHwgIXByb2cpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDaGFsaygpO1xuICAgIGlmICh0aGlzLnNjZW5lUmVhZHkpIHRoaXMuc2NlbmUuc2V0TW9kYWxPcGVuKHRydWUpO1xuICAgIHRoaXMudWkub3BlbkNoYWxsZW5nZU1vZGFsKGNoLCBwcm9nKTtcbiAgfVxuXG4gIHByaXZhdGUgb3BlbktleXBhZCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheUtleXBhZEJlZXAoNjgwKTtcbiAgICBpZiAodGhpcy5zY2VuZVJlYWR5KSB0aGlzLnNjZW5lLnNldE1vZGFsT3Blbih0cnVlKTtcbiAgICB0aGlzLnVpLm9wZW5LZXlwYWRNb2RhbCh0aGlzLmNoYWxsZW5nZXMsIHRoaXMucHJvZ3Jlc3MpO1xuICB9XG5cbiAgcHJpdmF0ZSBvcGVuTm90ZWJvb2soKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgIGlmICh0aGlzLnNjZW5lUmVhZHkpIHRoaXMuc2NlbmUuc2V0TW9kYWxPcGVuKHRydWUpO1xuICAgIHRoaXMudWkub3Blbk5vdGVib29rTW9kYWwodGhpcy5jaGFsbGVuZ2VzLCB0aGlzLnByb2dyZXNzKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlTW9kYWxDbG9zZWQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NlbmVSZWFkeSkge1xuICAgICAgdGhpcy5zY2VuZS5zZXRNb2RhbE9wZW4oZmFsc2UpO1xuICAgIH1cbiAgICAvLyBDaGVjayBpZiB0aGUgM3JkIGxvY2sgd2FzIGp1c3QgY29tcGxldGVkIGFuZCBwb3dlciBvdXRhZ2Ugc2hvdWxkIHRyaWdnZXIgdXBvbiByZXR1cm5pbmcgdG8gdGhlIHJvb21cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiB0aGlzLmdldFNvbHZlZENvdW50KCkgPj0gMyAmJiAhdGhpcy5wb3dlck91dGFnZSkge1xuICAgICAgd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBvd2VyT3V0YWdlKSByZXR1cm47XG4gICAgICAgIHRoaXMudHJpZ2dlclBvd2VyT3V0YWdlKCk7XG4gICAgICB9LCA0NTApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUXVlc3Rpb25Qcm9ncmVzcyhpZDogQ2hhbGxlbmdlSWQsIG5leHRRdWVzdGlvbkluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBwcm9nID0gdGhpcy5wcm9ncmVzcy5nZXQoaWQpO1xuICAgIGlmIChwcm9nICYmICFwcm9nLnNvbHZlZCkge1xuICAgICAgcHJvZy5jdXJyZW50UXVlc3Rpb25JbmRleCA9IE1hdGgubWF4KHByb2cuY3VycmVudFF1ZXN0aW9uSW5kZXgsIG5leHRRdWVzdGlvbkluZGV4KTtcbiAgICB9XG4gICAgdGhpcy5hdWRpby5wbGF5Q29ycmVjdFBpenphenoobmV4dFF1ZXN0aW9uSW5kZXgpO1xuICAgIGlmICh0aGlzLnNjZW5lUmVhZHkpIHtcbiAgICAgIHRoaXMuc2NlbmUucmVmcmVzaFZpc3VhbFN0YXRlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVDaGFsbGVuZ2VNaXN0YWtlKGlkOiBDaGFsbGVuZ2VJZCk6IHZvaWQge1xuICAgIGNvbnN0IHByb2cgPSB0aGlzLnByb2dyZXNzLmdldChpZCk7XG4gICAgaWYgKHByb2cgJiYgIXByb2cuc29sdmVkKSB7XG4gICAgICBwcm9nLm1pc3Rha2VzKys7XG4gICAgfVxuICAgIHRoaXMuYXVkaW8ucGxheUVycm9yUHVmZigpO1xuICAgIGlmICh0aGlzLnNjZW5lUmVhZHkpIHtcbiAgICAgIHRoaXMuc2NlbmUudHJpZ2dlckNoYWxrRHVzdCgpO1xuICAgIH1cbiAgICBpZiAobmF2aWdhdG9yLnZpYnJhdGUpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIG5hdmlnYXRvci52aWJyYXRlKDIwKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICAvLyBpZ25vcmVcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVRyaXZpYVJlc3VsdChpZDogQ2hhbGxlbmdlSWQsIGNvcnJlY3Q6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBwcm9nID0gdGhpcy5wcm9ncmVzcy5nZXQoaWQpO1xuICAgIGlmIChwcm9nICYmICFwcm9nLnRyaXZpYUFuc3dlcmVkKSB7XG4gICAgICBwcm9nLnRyaXZpYUFuc3dlcmVkID0gdHJ1ZTtcbiAgICAgIHByb2cudHJpdmlhQ29ycmVjdCA9IGNvcnJlY3Q7XG4gICAgfVxuICAgIGlmIChjb3JyZWN0KSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlUcml2aWFGYW5mYXJlKCk7XG4gICAgICBpZiAodGhpcy5zY2VuZVJlYWR5KSB7XG4gICAgICAgIHRoaXMuc2NlbmUudHJpZ2dlckNlbGVicmF0aW9uQnVyc3QodW5kZWZpbmVkLCB1bmRlZmluZWQsIDMyKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICB9XG4gICAgdGhpcy51aS51cGRhdGVIdWQodGhpcy50aW1lUmVtYWluaW5nLCB0aGlzLnByb2dyZXNzKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlQ2hhbGxlbmdlU29sdmVkKGlkOiBDaGFsbGVuZ2VJZCk6IHZvaWQge1xuICAgIGNvbnN0IHByb2cgPSB0aGlzLnByb2dyZXNzLmdldChpZCk7XG4gICAgY29uc3QgY2ggPSB0aGlzLmNoYWxsZW5nZXMuZmluZCgoYykgPT4gYy5pZCA9PT0gaWQpO1xuICAgIGlmICghcHJvZyB8fCBwcm9nLnNvbHZlZCkgcmV0dXJuO1xuXG4gICAgdGhpcy5zb2x2ZWRPcmRlckNvdW50ZXIrKztcbiAgICBwcm9nLnNvbHZlZCA9IHRydWU7XG4gICAgcHJvZy5jdXJyZW50UXVlc3Rpb25JbmRleCA9IGNoID8gY2gucXVlc3Rpb25zLmxlbmd0aCA6IDM7XG4gICAgcHJvZy5zb2x2ZWRPcmRlciA9IHRoaXMuc29sdmVkT3JkZXJDb3VudGVyO1xuICAgIHByb2cuaG9ub3JSb2xsID0gcHJvZy5taXN0YWtlcyA9PT0gMDtcblxuICAgIGlmIChwcm9nLmhvbm9yUm9sbCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5SG9ub3JDaGltZSgpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTdGlja3lQb3AoKTtcbiAgICB9XG5cbiAgICB0aGlzLnVpLnVwZGF0ZUh1ZCh0aGlzLnRpbWVSZW1haW5pbmcsIHRoaXMucHJvZ3Jlc3MpO1xuICAgIGlmICh0aGlzLnNjZW5lUmVhZHkpIHtcbiAgICAgIHRoaXMuc2NlbmUucmVmcmVzaFZpc3VhbFN0YXRlKCk7XG4gICAgICB0aGlzLnNjZW5lLnRyaWdnZXJDZWxlYnJhdGlvbkJ1cnN0KHVuZGVmaW5lZCwgdW5kZWZpbmVkLCA0Nik7XG4gICAgfVxuXG4gICAgY29uc3Qgc29sdmVkVG90YWwgPSB0aGlzLmdldFNvbHZlZENvdW50KCk7XG5cbiAgICBpZiAoc29sdmVkVG90YWwgPT09IDYpIHtcbiAgICAgIHRoaXMudWkuc2hvd1RvYXN0KFxuICAgICAgICBgQWxsIDYgY2x1ZXMgY29sbGVjdGVkISBDbGljayB0aGUgRG9vciBLZXlwYWQgdG8gZW50ZXIgY29kZSAke3RoaXMuZ2V0RXNjYXBlQ29kZSgpfSFgLFxuICAgICAgICAnc3VjY2VzcycsXG4gICAgICAgIDUwMDBcbiAgICAgICk7XG4gICAgfSBlbHNlIGlmIChwcm9nLmhvbm9yUm9sbCkge1xuICAgICAgdGhpcy51aS5zaG93VG9hc3QoXG4gICAgICAgIGBTdGlja3kgTm90ZSAjJHtpZH0gKCR7cHJvZy5jb2RlQ2hhcn0pIGFkZGVkICsgXHUyQjUwIEhvbm9yIFJvbGwgU3RhciBlYXJuZWQhYCxcbiAgICAgICAgJ3N1Y2Nlc3MnLFxuICAgICAgICAzNDAwXG4gICAgICApO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnVpLnNob3dUb2FzdChcbiAgICAgICAgYFN0aWNreSBOb3RlICMke2lkfSAoJHtwcm9nLmNvZGVDaGFyfSkgYWRkZWQgdG8geW91ciBkZXNrIWAsXG4gICAgICAgICdzdWNjZXNzJyxcbiAgICAgICAgMzAwMFxuICAgICAgKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJQb3dlck91dGFnZSgpOiB2b2lkIHtcbiAgICB0aGlzLnBvd2VyT3V0YWdlID0gdHJ1ZTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlQb3dlck91dGFnZSgpO1xuICAgIHRoaXMudWkuc2V0UG93ZXJPdXRhZ2VNb2RlKHRydWUpO1xuICAgIGlmICh0aGlzLnNjZW5lUmVhZHkpIHtcbiAgICAgIHRoaXMuc2NlbmUuc2V0UG93ZXJPdXRhZ2UodHJ1ZSwgdHJ1ZSk7XG4gICAgfVxuICAgIHRoaXMudWkuc2hvd1RvYXN0KFxuICAgICAgJ1x1MjZBMSBQT1dFUiBPVVRBR0UhIE1vdmUgeW91ciBmbGFzaGxpZ2h0IGJlYW0gdG8gZmluaXNoIHRoZSByZW1haW5pbmcgbG9ja3MhJyxcbiAgICAgICdhbGVydCcsXG4gICAgICA1MjAwXG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlS2V5cGFkU3VibWl0KGNvZGU6IHN0cmluZyk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IGV4cGVjdGVkID0gdGhpcy5nZXRFc2NhcGVDb2RlKCk7XG4gICAgaWYgKGNvZGUudHJpbSgpLnRvVXBwZXJDYXNlKCkgPT09IGV4cGVjdGVkKSB7XG4gICAgICB0aGlzLnNjcmVlbiA9ICd2aWN0b3J5JztcbiAgICAgIHRoaXMuZG9vclVubG9ja2VkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheURvb3JVbmxvY2soKTtcbiAgICAgIGNvbnN0IGhvbm9yID0gdGhpcy5nZXRIb25vckNvdW50KCk7XG4gICAgICBjb25zdCB0cml2aWFDb3VudCA9IHRoaXMuZ2V0VHJpdmlhQm9udXNDb3VudCgpO1xuICAgICAgdGhpcy51aS5zZXRQb3dlck91dGFnZU1vZGUoZmFsc2UpO1xuICAgICAgdGhpcy51aS5zaG93VG9hc3QoJ1x1RDgzRFx1REQxMyBBQ0NFU1MgR1JBTlRFRCEgVGhlIGFsZ2VicmEgbGFiIGRvb3IgaXMgdW5sb2NraW5nLi4uJywgJ3N1Y2Nlc3MnLCAyNjAwKTtcblxuICAgICAgY29uc3QgZmluaXNoVmljdG9yeSA9ICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5VmljdG9yeSgpO1xuICAgICAgICBzYXZlRXNjYXBlUmVjb3JkKHRoaXMudGltZVJlbWFpbmluZywgaG9ub3IpLnRoZW4oKHJlYykgPT4ge1xuICAgICAgICAgIHRoaXMuc2F2ZVJlY29yZCA9IHJlYztcbiAgICAgICAgICB0aGlzLnVpLm9wZW5WaWN0b3J5TW9kYWwodGhpcy50aW1lUmVtYWluaW5nLCBUT1RBTF9USU1FX1NFQ09ORFMsIGhvbm9yLCB0cml2aWFDb3VudCwgcmVjKTtcbiAgICAgICAgfSk7XG4gICAgICB9O1xuXG4gICAgICAvLyBMZXQgdGhlIGtleXBhZCBzaG93IEFDQ0VTUyBHUkFOVEVEIGJyaWVmbHksIHRoZW4gY2xvc2UgaXQgYW5kIGFuaW1hdGUgdGhlIGRvb3Igc3dpbmdpbmcgb3BlbiFcbiAgICAgIHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAndmljdG9yeScpIHJldHVybjtcbiAgICAgICAgdGhpcy51aS5jbG9zZU1vZGFsKHRydWUpO1xuICAgICAgICBpZiAodGhpcy5zY2VuZVJlYWR5KSB7XG4gICAgICAgICAgdGhpcy5zY2VuZS5wbGF5RG9vclVubG9ja0FuaW1hdGlvbihmaW5pc2hWaWN0b3J5KTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBmaW5pc2hWaWN0b3J5KCk7XG4gICAgICAgIH1cbiAgICAgIH0sIDQ4MCk7XG5cbiAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIHRoaXMuYXVkaW8ucGxheUVycm9yUHVmZigpO1xuICAgIGlmICh0aGlzLnNjZW5lUmVhZHkpIHtcbiAgICAgIHRoaXMuc2NlbmUudHJpZ2dlckNoYWxrRHVzdCgpO1xuICAgIH1cbiAgICByZXR1cm4gZmFsc2U7XG4gIH1cblxuICBwcml2YXRlIHN0ZXBTaW11bGF0aW9uKGR0U2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICBpZiAoZHRTZWNvbmRzIDw9IDApIHJldHVybjtcblxuICAgIHRoaXMudGltZVJlbWFpbmluZyA9IE1hdGgubWF4KDAsIHRoaXMudGltZVJlbWFpbmluZyAtIGR0U2Vjb25kcyk7XG4gICAgdGhpcy51aS51cGRhdGVIdWQodGhpcy50aW1lUmVtYWluaW5nLCB0aGlzLnByb2dyZXNzKTtcblxuICAgIGlmICh0aGlzLnRpbWVSZW1haW5pbmcgPD0gMCkge1xuICAgICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgdGhpcy5hdWRpby5wbGF5RXJyb3JQdWZmKCk7XG4gICAgICBpZiAodGhpcy5zY2VuZVJlYWR5KSB0aGlzLnNjZW5lLnNldE1vZGFsT3Blbih0cnVlKTtcbiAgICAgIHRoaXMudWkub3BlbkdhbWVPdmVyTW9kYWwodGhpcy5nZXRTb2x2ZWRDb3VudCgpLCB0aGlzLmdldEhvbm9yQ291bnQoKSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0aWNrKHRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMSwgTWF0aC5tYXgoMCwgKHRzIC0gdGhpcy5sYXN0RnJhbWVUcykgLyAxMDAwKSk7XG4gICAgdGhpcy5sYXN0RnJhbWVUcyA9IHRzO1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSgobmV4dFRzKSA9PiB0aGlzLnRpY2sobmV4dFRzKSk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkU3RhdGVTbmFwc2hvdCgpOiBHYW1lSGFuZGxlU3RhdGUge1xuICAgIGNvbnN0IHBvcyA9IHRoaXMuc2NlbmVSZWFkeSA/IHRoaXMuc2NlbmUuZ2V0Rmxhc2hsaWdodFBvc2l0aW9uKCkgOiB7IHg6IDY0MCwgeTogMzYwIH07XG4gICAgY29uc3Qgc29sdmVkQ291bnQgPSB0aGlzLmdldFNvbHZlZENvdW50KCk7XG4gICAgY29uc3QgaG9ub3JDb3VudCA9IHRoaXMuZ2V0SG9ub3JDb3VudCgpO1xuICAgIGNvbnN0IHRyaXZpYUJvbnVzQ291bnQgPSB0aGlzLmdldFRyaXZpYUJvbnVzQ291bnQoKTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiBzb2x2ZWRDb3VudCAqIDEwMCArIGhvbm9yQ291bnQgKiA1MCArIHRyaXZpYUJvbnVzQ291bnQgKiAyNSxcbiAgICAgIGxpdmVzOiAxLFxuICAgICAgdGltZVJlbWFpbmluZzogTWF0aC5yb3VuZCh0aGlzLnRpbWVSZW1haW5pbmcpLFxuICAgICAgc29sdmVkQ291bnQsXG4gICAgICBob25vckNvdW50LFxuICAgICAgdHJpdmlhQm9udXNDb3VudCxcbiAgICAgIHBvd2VyT3V0YWdlOiB0aGlzLnBvd2VyT3V0YWdlLFxuICAgICAgZG9vclVubG9ja2VkOiB0aGlzLmRvb3JVbmxvY2tlZCxcbiAgICAgIGFjdGl2ZU1vZGFsOiB0aGlzLnVpPy5nZXRBY3RpdmVNb2RhbCgpID8/IG51bGwsXG4gICAgICBlc2NhcGVDb2RlOiB0aGlzLmdldEVzY2FwZUNvZGUoKSxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICB4OiBwb3MueCxcbiAgICAgICAgeTogcG9zLnksXG4gICAgICAgIGZsYXNobGlnaHRBY3RpdmU6IHRoaXMucG93ZXJPdXRhZ2UsXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHJlZ2lzdGVyV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IHNlbGYgPSB0aGlzO1xuICAgIGNvbnN0IGhhbmRsZTogR2FtZUhhbmRsZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpOiBHYW1lSGFuZGxlU3RhdGUge1xuICAgICAgICByZXR1cm4gc2VsZi5idWlsZFN0YXRlU25hcHNob3QoKTtcbiAgICAgIH0sXG4gICAgICBzaW0oc2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgLyAwLjEpKTtcbiAgICAgICAgY29uc3Qgc3RlcER0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICBzZWxmLnN0ZXBTaW11bGF0aW9uKHN0ZXBEdCk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBwYXVzZSgpOiB2b2lkIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpOiB2b2lkIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBvcGVuQ2hhbGxlbmdlKGlkOiBDaGFsbGVuZ2VJZCk6IHZvaWQge1xuICAgICAgICBzZWxmLm9wZW5DaGFsbGVuZ2UoaWQpO1xuICAgICAgfSxcbiAgICAgIG9wZW5LZXlwYWQoKTogdm9pZCB7XG4gICAgICAgIHNlbGYub3BlbktleXBhZCgpO1xuICAgICAgfSxcbiAgICAgIG9wZW5Ob3RlYm9vaygpOiB2b2lkIHtcbiAgICAgICAgc2VsZi5vcGVuTm90ZWJvb2soKTtcbiAgICAgIH0sXG4gICAgICBjbG9zZU1vZGFsKCk6IHZvaWQge1xuICAgICAgICBzZWxmLnVpLmNsb3NlTW9kYWwoKTtcbiAgICAgIH0sXG4gICAgfTtcbiAgICB3aW5kb3cuZ2FtZSA9IGhhbmRsZTtcbiAgfVxufVxuXG5jb25zdCBhcHAgPSBuZXcgQWxnZWJyYUxhYkdhbWUoKTtcbmFwcC5ib290KCkuY2F0Y2goKGVycikgPT4ge1xuICBjb25zb2xlLmVycm9yKCdGYWlsZWQgdG8gYm9vdCBBbGdlYnJhIExhYiBFc2NhcGU6JywgZXJyKTtcbn0pO1xuIiwgImV4cG9ydCBpbnRlcmZhY2UgUmFkaW9UcmFja0luZm8ge1xuICBpZDogc3RyaW5nO1xuICBsYWJlbDogc3RyaW5nO1xuICBzaG9ydExhYmVsOiBzdHJpbmc7XG4gIGlzT2ZmOiBib29sZWFuO1xufVxuXG5jb25zdCBSQURJT19UUkFDS1M6IFJhZGlvVHJhY2tJbmZvW10gPSBbXG4gIHsgaWQ6ICdjaGlsbF9zdHVkeScsIGxhYmVsOiAnQ2hpbGwgU3R1ZHkgTG8tRmknLCBzaG9ydExhYmVsOiAnXHUyNjZBIENoaWxsIFN0dWR5JywgaXNPZmY6IGZhbHNlIH0sXG4gIHsgaWQ6ICdyYWlueV93aW5kb3cnLCBsYWJlbDogJ1JhaW55IFdpbmRvdyBMby1GaScsIHNob3J0TGFiZWw6ICdcdTI2NkEgUmFpbnkgV2luZG93JywgaXNPZmY6IGZhbHNlIH0sXG4gIHsgaWQ6ICdtaWRuaWdodF9jaGFsaycsIGxhYmVsOiAnTWlkbmlnaHQgQ2hhbGsgQmVhdHMnLCBzaG9ydExhYmVsOiAnXHUyNjZBIE1pZG5pZ2h0IENoYWxrJywgaXNPZmY6IGZhbHNlIH0sXG4gIHsgaWQ6ICdvZmYnLCBsYWJlbDogJ1JhZGlvIE9mZicsIHNob3J0TGFiZWw6ICdSYWRpbyAoT2ZmKScsIGlzT2ZmOiB0cnVlIH0sXG5dO1xuXG5leHBvcnQgY2xhc3MgQXVkaW9NYW5hZ2VyIHtcbiAgcHJpdmF0ZSBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGJnbUF1ZGlvOiBIVE1MQXVkaW9FbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbXV0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBtdXNpY1BsYXlpbmcgPSBmYWxzZTtcbiAgcHJpdmF0ZSB1bmxvY2tlZCA9IGZhbHNlO1xuICBwcml2YXRlIHRyYWNrSW5kZXggPSAwO1xuXG4gIHByaXZhdGUgc3ludGhUaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc3ludGhTdGVwID0gMDtcbiAgcHJpdmF0ZSByYWluTm9pc2VOb2RlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSByYWluR2Fpbk5vZGU6IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdXNpbmdGYWxsYmFja0ZvclRyYWNrMCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIGlmICh0eXBlb2YgQXVkaW8gIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICBjb25zdCBhdWRpbyA9IG5ldyBBdWRpbygnYXNzZXRzL2F1ZGlvL2xvZmlfc3R1ZHkubXAzJyk7XG4gICAgICBhdWRpby5sb29wID0gdHJ1ZTtcbiAgICAgIGF1ZGlvLnZvbHVtZSA9IDAuMzQ7XG4gICAgICBhdWRpby5wcmVsb2FkID0gJ2F1dG8nO1xuICAgICAgdGhpcy5iZ21BdWRpbyA9IGF1ZGlvO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydE11c2ljKCk6IHZvaWQge1xuICAgIHRoaXMudW5sb2NrZWQgPSB0cnVlO1xuICAgIHRoaXMuZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghdGhpcy5tdXRlZCAmJiAhdGhpcy5nZXRDdXJyZW50VHJhY2soKS5pc09mZikge1xuICAgICAgdGhpcy5zdGFydEN1cnJlbnRUcmFjaygpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm11dGVkO1xuICB9XG5cbiAgcHVibGljIGlzTXVzaWNQbGF5aW5nKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm11c2ljUGxheWluZyAmJiAhdGhpcy5tdXRlZCAmJiAhdGhpcy5nZXRDdXJyZW50VHJhY2soKS5pc09mZjtcbiAgfVxuXG4gIHB1YmxpYyBnZXRDdXJyZW50VHJhY2soKTogUmFkaW9UcmFja0luZm8ge1xuICAgIHJldHVybiBSQURJT19UUkFDS1NbdGhpcy50cmFja0luZGV4XTtcbiAgfVxuXG4gIHB1YmxpYyBjeWNsZVJhZGlvVHJhY2soKTogUmFkaW9UcmFja0luZm8ge1xuICAgIHRoaXMudW5sb2NrZWQgPSB0cnVlO1xuICAgIHRoaXMuZW5zdXJlQ29udGV4dCgpO1xuICAgIHRoaXMudHJhY2tJbmRleCA9ICh0aGlzLnRyYWNrSW5kZXggKyAxKSAlIFJBRElPX1RSQUNLUy5sZW5ndGg7XG4gICAgY29uc3QgdHJhY2sgPSB0aGlzLmdldEN1cnJlbnRUcmFjaygpO1xuXG4gICAgLy8gSWYgdXNlciBjbGlja3MgcmFkaW8gd2hpbGUgZ2xvYmFsbHkgbXV0ZWQgYW5kIHBpY2tzIGEgbXVzaWMgdHJhY2ssIHVubXV0ZSBzbyB0aGV5IGhlYXIgaXRcbiAgICBpZiAodGhpcy5tdXRlZCAmJiAhdHJhY2suaXNPZmYpIHtcbiAgICAgIHRoaXMubXV0ZWQgPSBmYWxzZTtcbiAgICB9XG5cbiAgICB0aGlzLnBsYXlSYWRpb1R1bmVyQ2xpY2soKTtcbiAgICB0aGlzLnN0b3BNdXNpYygpO1xuICAgIGlmICghdHJhY2suaXNPZmYgJiYgIXRoaXMubXV0ZWQpIHtcbiAgICAgIHRoaXMuc3RhcnRDdXJyZW50VHJhY2soKTtcbiAgICB9XG4gICAgcmV0dXJuIHRyYWNrO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5tdXRlZCA9ICF0aGlzLm11dGVkO1xuICAgIGlmICh0aGlzLm11dGVkKSB7XG4gICAgICB0aGlzLnN0b3BNdXNpYygpO1xuICAgIH0gZWxzZSBpZiAodGhpcy51bmxvY2tlZCkge1xuICAgICAgaWYgKHRoaXMuZ2V0Q3VycmVudFRyYWNrKCkuaXNPZmYpIHtcbiAgICAgICAgdGhpcy50cmFja0luZGV4ID0gMDtcbiAgICAgIH1cbiAgICAgIHRoaXMuc3RhcnRDdXJyZW50VHJhY2soKTtcbiAgICAgIHRoaXMucGxheUNsaWNrKCk7XG4gICAgfVxuICAgIHJldHVybiB0aGlzLm11dGVkO1xuICB9XG5cbiAgcHJpdmF0ZSBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmICh0eXBlb2Ygd2luZG93ID09PSAndW5kZWZpbmVkJykgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgQ3R4ID1cbiAgICAgIHdpbmRvdy5BdWRpb0NvbnRleHQgfHxcbiAgICAgICh3aW5kb3cgYXMgdW5rbm93biBhcyB7IHdlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHQgfSkud2Via2l0QXVkaW9Db250ZXh0O1xuICAgIGlmICghQ3R4KSByZXR1cm4gbnVsbDtcbiAgICBpZiAoIXRoaXMuY3R4KSB7XG4gICAgICB0aGlzLmN0eCA9IG5ldyBDdHgoKTtcbiAgICB9XG4gICAgaWYgKHRoaXMuY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdGhpcy5jdHgucmVzdW1lKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH1cbiAgICByZXR1cm4gdGhpcy5jdHg7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0Q3VycmVudFRyYWNrKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLm11dGVkKSByZXR1cm47XG4gICAgY29uc3QgdHJhY2sgPSB0aGlzLmdldEN1cnJlbnRUcmFjaygpO1xuICAgIGlmICh0cmFjay5pc09mZikge1xuICAgICAgdGhpcy5zdG9wTXVzaWMoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLnN0b3BNdXNpYygpO1xuXG4gICAgaWYgKHRyYWNrLmlkID09PSAnY2hpbGxfc3R1ZHknKSB7XG4gICAgICBpZiAodGhpcy5iZ21BdWRpbyAmJiAhdGhpcy51c2luZ0ZhbGxiYWNrRm9yVHJhY2swKSB7XG4gICAgICAgIHRoaXMuYmdtQXVkaW8udm9sdW1lID0gMC4zNDtcbiAgICAgICAgY29uc3QgcCA9IHRoaXMuYmdtQXVkaW8ucGxheSgpO1xuICAgICAgICBpZiAocCkge1xuICAgICAgICAgIHAudGhlbigoKSA9PiB7XG4gICAgICAgICAgICB0aGlzLm11c2ljUGxheWluZyA9IHRydWU7XG4gICAgICAgICAgfSkuY2F0Y2goKCkgPT4ge1xuICAgICAgICAgICAgdGhpcy51c2luZ0ZhbGxiYWNrRm9yVHJhY2swID0gdHJ1ZTtcbiAgICAgICAgICAgIHRoaXMuc3RhcnRTeW50aEdyb292ZSgnY2hpbGxfc3R1ZHknKTtcbiAgICAgICAgICB9KTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLm11c2ljUGxheWluZyA9IHRydWU7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc3RhcnRTeW50aEdyb292ZSgnY2hpbGxfc3R1ZHknKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRyYWNrLmlkID09PSAncmFpbnlfd2luZG93Jykge1xuICAgICAgdGhpcy5zdGFydFN5bnRoR3Jvb3ZlKCdyYWlueV93aW5kb3cnKTtcbiAgICB9IGVsc2UgaWYgKHRyYWNrLmlkID09PSAnbWlkbmlnaHRfY2hhbGsnKSB7XG4gICAgICB0aGlzLnN0YXJ0U3ludGhHcm9vdmUoJ21pZG5pZ2h0X2NoYWxrJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzdG9wTXVzaWMoKTogdm9pZCB7XG4gICAgdGhpcy5tdXNpY1BsYXlpbmcgPSBmYWxzZTtcbiAgICBpZiAodGhpcy5iZ21BdWRpbykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgdGhpcy5iZ21BdWRpby5wYXVzZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIGlnbm9yZVxuICAgICAgfVxuICAgIH1cbiAgICBpZiAodGhpcy5zeW50aFRpbWVyICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJJbnRlcnZhbCh0aGlzLnN5bnRoVGltZXIpO1xuICAgICAgdGhpcy5zeW50aFRpbWVyID0gbnVsbDtcbiAgICB9XG4gICAgaWYgKHRoaXMucmFpbk5vaXNlTm9kZSkge1xuICAgICAgdHJ5IHtcbiAgICAgICAgdGhpcy5yYWluTm9pc2VOb2RlLnN0b3AoKTtcbiAgICAgICAgdGhpcy5yYWluTm9pc2VOb2RlLmRpc2Nvbm5lY3QoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICAvLyBpZ25vcmVcbiAgICAgIH1cbiAgICAgIHRoaXMucmFpbk5vaXNlTm9kZSA9IG51bGw7XG4gICAgfVxuICAgIGlmICh0aGlzLnJhaW5HYWluTm9kZSkge1xuICAgICAgdHJ5IHtcbiAgICAgICAgdGhpcy5yYWluR2Fpbk5vZGUuZGlzY29ubmVjdCgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIGlnbm9yZVxuICAgICAgfVxuICAgICAgdGhpcy5yYWluR2Fpbk5vZGUgPSBudWxsO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRSYWluVGV4dHVyZShjdHg6IEF1ZGlvQ29udGV4dCk6IHZvaWQge1xuICAgIGNvbnN0IGR1ciA9IDIuMDtcbiAgICBjb25zdCBidWZmZXJTaXplID0gTWF0aC5mbG9vcihjdHguc2FtcGxlUmF0ZSAqIGR1cik7XG4gICAgY29uc3QgYnVmZmVyID0gY3R4LmNyZWF0ZUJ1ZmZlcigxLCBidWZmZXJTaXplLCBjdHguc2FtcGxlUmF0ZSk7XG4gICAgY29uc3QgZGF0YSA9IGJ1ZmZlci5nZXRDaGFubmVsRGF0YSgwKTtcbiAgICBsZXQgbGFzdCA9IDA7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBidWZmZXJTaXplOyBpKyspIHtcbiAgICAgIGNvbnN0IHdoaXRlID0gTWF0aC5yYW5kb20oKSAqIDIgLSAxO1xuICAgICAgLy8gV2FybSBwaW5rL2Jyb3duIHJhaW4gaGlzc1xuICAgICAgbGFzdCA9IChsYXN0ICsgMC4wNCAqIHdoaXRlKSAvIDEuMDQ7XG4gICAgICBkYXRhW2ldID0gbGFzdCAqIDEuNDtcbiAgICB9XG4gICAgY29uc3Qgc3JjID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgIHNyYy5idWZmZXIgPSBidWZmZXI7XG4gICAgc3JjLmxvb3AgPSB0cnVlO1xuXG4gICAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgIGZpbHRlci50eXBlID0gJ2JhbmRwYXNzJztcbiAgICBmaWx0ZXIuZnJlcXVlbmN5LnZhbHVlID0gMTE1MDtcbiAgICBmaWx0ZXIuUS52YWx1ZSA9IDAuNztcblxuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IDAuMDMyO1xuXG4gICAgc3JjLmNvbm5lY3QoZmlsdGVyKTtcbiAgICBmaWx0ZXIuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICBzcmMuc3RhcnQoKTtcblxuICAgIHRoaXMucmFpbk5vaXNlTm9kZSA9IHNyYztcbiAgICB0aGlzLnJhaW5HYWluTm9kZSA9IGdhaW47XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0U3ludGhHcm9vdmUocHJlc2V0OiAnY2hpbGxfc3R1ZHknIHwgJ3JhaW55X3dpbmRvdycgfCAnbWlkbmlnaHRfY2hhbGsnKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5lbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFjdHgpIHJldHVybjtcbiAgICB0aGlzLm11c2ljUGxheWluZyA9IHRydWU7XG4gICAgdGhpcy5zeW50aFN0ZXAgPSAwO1xuXG4gICAgaWYgKHByZXNldCA9PT0gJ3JhaW55X3dpbmRvdycpIHtcbiAgICAgIHRoaXMuc3RhcnRSYWluVGV4dHVyZShjdHgpO1xuICAgIH1cblxuICAgIGNvbnN0IGNob3JkU2V0czogUmVjb3JkPHR5cGVvZiBwcmVzZXQsIG51bWJlcltdW10+ID0ge1xuICAgICAgY2hpbGxfc3R1ZHk6IFtcbiAgICAgICAgWzI2MS42MywgMzI5LjYzLCAzOTIuMCwgNDkzLjg4XSwgLy8gQ21hajdcbiAgICAgICAgWzIyMC4wLCAyNjEuNjMsIDMyOS42MywgMzkyLjBdLCAvLyBBbTdcbiAgICAgICAgWzE3NC42MSwgMjIwLjAsIDI2MS42MywgMzI5LjYzXSwgLy8gRm1hajdcbiAgICAgICAgWzE5Ni4wLCAyNDYuOTQsIDI5My42NiwgMzQ5LjIzXSwgLy8gRzdcbiAgICAgIF0sXG4gICAgICByYWlueV93aW5kb3c6IFtcbiAgICAgICAgWzI5My42NiwgMzQ5LjIzLCA0NDAuMCwgNTIzLjI1XSwgLy8gRG03XG4gICAgICAgIFsxOTYuMCwgMjQ2Ljk0LCAzNDkuMjMsIDQ0MC4wXSwgLy8gRzlcbiAgICAgICAgWzI2MS42MywgMzI5LjYzLCAzOTIuMCwgNDkzLjg4XSwgLy8gQ21hajdcbiAgICAgICAgWzIyMC4wLCAyNzcuMTgsIDMyOS42MywgMzkyLjBdLCAvLyBBN1xuICAgICAgXSxcbiAgICAgIG1pZG5pZ2h0X2NoYWxrOiBbXG4gICAgICAgIFsxNzQuNjEsIDIyMC4wLCAyNjEuNjMsIDMyOS42M10sIC8vIEZtYWo3XG4gICAgICAgIFsxNjQuODEsIDE5Ni4wLCAyNDYuOTQsIDI5My42Nl0sIC8vIEVtN1xuICAgICAgICBbMTQ2LjgzLCAxNzQuNjEsIDIyMC4wLCAyNjEuNjNdLCAvLyBEbTdcbiAgICAgICAgWzE5Ni4wLCAyNDYuOTQsIDI5My42NiwgMzkyLjBdLCAvLyBHNlxuICAgICAgXSxcbiAgICB9O1xuXG4gICAgY29uc3QgbWVsb2R5Tm90ZXM6IFJlY29yZDx0eXBlb2YgcHJlc2V0LCBudW1iZXJbXT4gPSB7XG4gICAgICBjaGlsbF9zdHVkeTogWzUyMy4yNSwgNTg3LjMzLCA2NTkuMjUsIDc4My45OSwgNjU5LjI1LCA1ODcuMzMsIDUyMy4yNSwgNDkzLjg4XSxcbiAgICAgIHJhaW55X3dpbmRvdzogWzY1OS4yNSwgNTg3LjMzLCA1MjMuMjUsIDQ0MC4wLCA1MjMuMjUsIDU4Ny4zMywgNjU5LjI1LCA3ODMuOTldLFxuICAgICAgbWlkbmlnaHRfY2hhbGs6IFs0NDAuMCwgNTIzLjI1LCA1ODcuMzMsIDY1OS4yNSwgNTg3LjMzLCA1MjMuMjUsIDQ0MC4wLCAzOTIuMF0sXG4gICAgfTtcblxuICAgIGNvbnN0IHN0ZXBNcyA9IHByZXNldCA9PT0gJ21pZG5pZ2h0X2NoYWxrJyA/IDM2MCA6IHByZXNldCA9PT0gJ3JhaW55X3dpbmRvdycgPyA0MjAgOiAzOTA7XG5cbiAgICBjb25zdCB0aWNrU3RlcCA9ICgpID0+IHtcbiAgICAgIGlmICh0aGlzLm11dGVkIHx8ICF0aGlzLmN0eCB8fCAhdGhpcy5tdXNpY1BsYXlpbmcpIHJldHVybjtcbiAgICAgIGNvbnN0IG5vdyA9IHRoaXMuY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgY29uc3Qgc3RlcCA9IHRoaXMuc3ludGhTdGVwO1xuICAgICAgdGhpcy5zeW50aFN0ZXArKztcblxuICAgICAgLy8gUGxheSB3YXJtIFJob2RlcyBjaG9yZCBldmVyeSA0IGJlYXRzXG4gICAgICBpZiAoc3RlcCAlIDQgPT09IDApIHtcbiAgICAgICAgY29uc3QgY2hvcmRJZHggPSBNYXRoLmZsb29yKHN0ZXAgLyA0KSAlIGNob3JkU2V0c1twcmVzZXRdLmxlbmd0aDtcbiAgICAgICAgY29uc3QgY2hvcmQgPSBjaG9yZFNldHNbcHJlc2V0XVtjaG9yZElkeF07XG4gICAgICAgIGNob3JkLmZvckVhY2goKGZyZXEsIGlkeCkgPT4ge1xuICAgICAgICAgIGlmICghdGhpcy5jdHgpIHJldHVybjtcbiAgICAgICAgICBjb25zdCBvc2MgPSB0aGlzLmN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICAgICAgY29uc3QgZ2FpbiA9IHRoaXMuY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgICBjb25zdCBscCA9IHRoaXMuY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgICAgICAgIG9zYy50eXBlID0gcHJlc2V0ID09PSAnbWlkbmlnaHRfY2hhbGsnID8gJ3NpbmUnIDogJ3RyaWFuZ2xlJztcbiAgICAgICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIG5vdyArIGlkeCAqIDAuMDE1KTtcbiAgICAgICAgICBscC50eXBlID0gJ2xvd3Bhc3MnO1xuICAgICAgICAgIGxwLmZyZXF1ZW5jeS52YWx1ZSA9IHByZXNldCA9PT0gJ3JhaW55X3dpbmRvdycgPyA5MjAgOiAxMjAwO1xuXG4gICAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAwMSwgbm93KTtcbiAgICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4wMzYsIG5vdyArIDAuMDcpO1xuICAgICAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwMSwgbm93ICsgKHN0ZXBNcyAqIDMuOCkgLyAxMDAwKTtcblxuICAgICAgICAgIG9zYy5jb25uZWN0KGxwKTtcbiAgICAgICAgICBscC5jb25uZWN0KGdhaW4pO1xuICAgICAgICAgIGdhaW4uY29ubmVjdCh0aGlzLmN0eC5kZXN0aW5hdGlvbik7XG4gICAgICAgICAgb3NjLnN0YXJ0KG5vdyArIGlkeCAqIDAuMDE1KTtcbiAgICAgICAgICBvc2Muc3RvcChub3cgKyAoc3RlcE1zICogNC4wKSAvIDEwMDApO1xuICAgICAgICB9KTtcbiAgICAgIH1cblxuICAgICAgLy8gU29mdCBsby1maSBraWNrIG9uIGJlYXQgMCAmIDIuNSBmZWVsIChzdGVwcyAwLCAyKVxuICAgICAgaWYgKHN0ZXAgJSA0ID09PSAwIHx8IChwcmVzZXQgPT09ICdtaWRuaWdodF9jaGFsaycgJiYgc3RlcCAlIDQgPT09IDIpKSB7XG4gICAgICAgIGNvbnN0IGtpY2sgPSB0aGlzLmN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICAgIGNvbnN0IGtHYWluID0gdGhpcy5jdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBraWNrLnR5cGUgPSAnc2luZSc7XG4gICAgICAgIGtpY2suZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDExNSwgbm93KTtcbiAgICAgICAga2ljay5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg0Miwgbm93ICsgMC4xMik7XG4gICAgICAgIGtHYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wOSwgbm93KTtcbiAgICAgICAga0dhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjE0KTtcbiAgICAgICAga2ljay5jb25uZWN0KGtHYWluKTtcbiAgICAgICAga0dhaW4uY29ubmVjdCh0aGlzLmN0eC5kZXN0aW5hdGlvbik7XG4gICAgICAgIGtpY2suc3RhcnQobm93KTtcbiAgICAgICAga2ljay5zdG9wKG5vdyArIDAuMTUpO1xuICAgICAgfVxuXG4gICAgICAvLyBTb2Z0IGJydXNoIHNuYXJlIG9uIGJlYXQgMiAoc3RlcCAlIDQgPT09IDIgZm9yIHJhaW55L2NoaWxsLCAxICYgMyBmb3IgbWlkbmlnaHQpXG4gICAgICBpZiAoc3RlcCAlIDQgPT09IDIgfHwgKHByZXNldCA9PT0gJ3JhaW55X3dpbmRvdycgJiYgc3RlcCAlIDggPT09IDYpKSB7XG4gICAgICAgIGNvbnN0IGxlbiA9IE1hdGguZmxvb3IodGhpcy5jdHguc2FtcGxlUmF0ZSAqIDAuMDgpO1xuICAgICAgICBjb25zdCBidWYgPSB0aGlzLmN0eC5jcmVhdGVCdWZmZXIoMSwgbGVuLCB0aGlzLmN0eC5zYW1wbGVSYXRlKTtcbiAgICAgICAgY29uc3QgZCA9IGJ1Zi5nZXRDaGFubmVsRGF0YSgwKTtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBsZW47IGkrKykge1xuICAgICAgICAgIGRbaV0gPSAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqICgxIC0gaSAvIGxlbik7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgblNyYyA9IHRoaXMuY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBuU3JjLmJ1ZmZlciA9IGJ1ZjtcbiAgICAgICAgY29uc3QgYnAgPSB0aGlzLmN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICAgICAgYnAudHlwZSA9ICdiYW5kcGFzcyc7XG4gICAgICAgIGJwLmZyZXF1ZW5jeS52YWx1ZSA9IDE2NTA7XG4gICAgICAgIGNvbnN0IHNHYWluID0gdGhpcy5jdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzR2Fpbi5nYWluLnZhbHVlID0gMC4wMzY7XG4gICAgICAgIG5TcmMuY29ubmVjdChicCk7XG4gICAgICAgIGJwLmNvbm5lY3Qoc0dhaW4pO1xuICAgICAgICBzR2Fpbi5jb25uZWN0KHRoaXMuY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgICAgblNyYy5zdGFydChub3cpO1xuICAgICAgfVxuXG4gICAgICAvLyBHZW50bGUgcGx1Y2tlZCBsby1maSBtZWxvZHkgYWNjZW50IG9uIGFsdGVybmF0aW5nIGJlYXRzXG4gICAgICBpZiAoc3RlcCAlIDIgPT09IDEpIHtcbiAgICAgICAgY29uc3QgbUxpc3QgPSBtZWxvZHlOb3Rlc1twcmVzZXRdO1xuICAgICAgICBjb25zdCBtRnJlcSA9IG1MaXN0W01hdGguZmxvb3Ioc3RlcCAvIDIpICUgbUxpc3QubGVuZ3RoXTtcbiAgICAgICAgY29uc3QgbU9zYyA9IHRoaXMuY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgICAgY29uc3QgbUdhaW4gPSB0aGlzLmN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIG1Pc2MudHlwZSA9ICdzaW5lJztcbiAgICAgICAgbU9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUobUZyZXEsIG5vdyk7XG4gICAgICAgIG1HYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDAxLCBub3cpO1xuICAgICAgICBtR2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMDI2LCBub3cgKyAwLjAyKTtcbiAgICAgICAgbUdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwMSwgbm93ICsgMC4zNCk7XG4gICAgICAgIG1Pc2MuY29ubmVjdChtR2Fpbik7XG4gICAgICAgIG1HYWluLmNvbm5lY3QodGhpcy5jdHguZGVzdGluYXRpb24pO1xuICAgICAgICBtT3NjLnN0YXJ0KG5vdyk7XG4gICAgICAgIG1Pc2Muc3RvcChub3cgKyAwLjM2KTtcbiAgICAgIH1cbiAgICB9O1xuXG4gICAgdGlja1N0ZXAoKTtcbiAgICB0aGlzLnN5bnRoVGltZXIgPSB3aW5kb3cuc2V0SW50ZXJ2YWwodGlja1N0ZXAsIHN0ZXBNcyk7XG4gIH1cblxuICBwdWJsaWMgcGxheVJhZGlvVHVuZXJDbGljaygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5tdXRlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghY3R4KSByZXR1cm47XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIC8vIENyaXNwIGRpYWwgY2xpY2sgKyB0aW55IHN0YXRpYyBibGlwXG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg4NDAsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDQyMCwgbm93ICsgMC4wNCk7XG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMSwgbm93KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4wNDUpO1xuICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMDUpO1xuICB9XG5cbiAgcHVibGljIHBsYXlDbGljaygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5tdXRlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghY3R4KSByZXR1cm47XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg2MjAsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDM0MCwgbm93ICsgMC4wNDUpO1xuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjA5LCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjA1KTtcbiAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjA1NSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUNoYWxrKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLm11dGVkKSByZXR1cm47XG4gICAgY29uc3QgY3R4ID0gdGhpcy5lbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFjdHgpIHJldHVybjtcbiAgICBjb25zdCBkdXJhdGlvbiA9IDAuMDk7XG4gICAgY29uc3QgYnVmZmVyU2l6ZSA9IE1hdGguZmxvb3IoY3R4LnNhbXBsZVJhdGUgKiBkdXJhdGlvbik7XG4gICAgY29uc3QgYnVmZmVyID0gY3R4LmNyZWF0ZUJ1ZmZlcigxLCBidWZmZXJTaXplLCBjdHguc2FtcGxlUmF0ZSk7XG4gICAgY29uc3QgZGF0YSA9IGJ1ZmZlci5nZXRDaGFubmVsRGF0YSgwKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGJ1ZmZlclNpemU7IGkrKykge1xuICAgICAgZGF0YVtpXSA9IChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogKDEgLSBpIC8gYnVmZmVyU2l6ZSkgKiAwLjQ1O1xuICAgIH1cbiAgICBjb25zdCBub2lzZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICBub2lzZS5idWZmZXIgPSBidWZmZXI7XG4gICAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgIGZpbHRlci50eXBlID0gJ2JhbmRwYXNzJztcbiAgICBmaWx0ZXIuZnJlcXVlbmN5LnZhbHVlID0gMTkwMDtcbiAgICBmaWx0ZXIuUS52YWx1ZSA9IDEuODtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBnYWluLmdhaW4udmFsdWUgPSAwLjE0O1xuICAgIG5vaXNlLmNvbm5lY3QoZmlsdGVyKTtcbiAgICBmaWx0ZXIuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICBub2lzZS5zdGFydCgpO1xuICB9XG5cbiAgcHVibGljIHBsYXlTdGlja3lQb3AoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubXV0ZWQpIHJldHVybjtcbiAgICBjb25zdCBjdHggPSB0aGlzLmVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWN0eCkgcmV0dXJuO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBub3RlcyA9IFs1MjMuMjUsIDY1OS4yNSwgNzgzLjk5XTtcbiAgICBub3Rlcy5mb3JFYWNoKChmcmVxLCBpKSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgICBjb25zdCB0ID0gbm93ICsgaSAqIDAuMDY1O1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgdCk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xNCwgdCArIDAuMDE1KTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMC4yMik7XG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgb3NjLnN0YXJ0KHQpO1xuICAgICAgb3NjLnN0b3AodCArIDAuMjQpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlIb25vckNoaW1lKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLm11dGVkKSByZXR1cm47XG4gICAgY29uc3QgY3R4ID0gdGhpcy5lbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFjdHgpIHJldHVybjtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3Qgbm90ZXMgPSBbNTg3LjMzLCA3MzkuOTksIDg4MC4wLCAxMTc0LjY2XTtcbiAgICBub3Rlcy5mb3JFYWNoKChmcmVxLCBpKSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICAgIGNvbnN0IHQgPSBub3cgKyBpICogMC4wNzU7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIHQpO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjExLCB0ICsgMC4wMik7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdCArIDAuMzUpO1xuICAgICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIG9zYy5zdGFydCh0KTtcbiAgICAgIG9zYy5zdG9wKHQgKyAwLjM4KTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5RXJyb3JQdWZmKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLm11dGVkKSByZXR1cm47XG4gICAgY29uc3QgY3R4ID0gdGhpcy5lbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFjdHgpIHJldHVybjtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBvc2NHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICdzYXd0b290aCc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgxOTUsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDEyNSwgbm93ICsgMC4yMik7XG4gICAgb3NjR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDcsIG5vdyk7XG4gICAgb3NjR2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMjQpO1xuICAgIG9zYy5jb25uZWN0KG9zY0dhaW4pO1xuICAgIG9zY0dhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMjUpO1xuXG4gICAgY29uc3QgZHVyID0gMC4yODtcbiAgICBjb25zdCBidWYgPSBjdHguY3JlYXRlQnVmZmVyKDEsIE1hdGguZmxvb3IoY3R4LnNhbXBsZVJhdGUgKiBkdXIpLCBjdHguc2FtcGxlUmF0ZSk7XG4gICAgY29uc3QgZCA9IGJ1Zi5nZXRDaGFubmVsRGF0YSgwKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGQubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGVudiA9IE1hdGguc2luKChpIC8gZC5sZW5ndGgpICogTWF0aC5QSSk7XG4gICAgICBkW2ldID0gKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBlbnYgKiAwLjU7XG4gICAgfVxuICAgIGNvbnN0IHNyYyA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICBzcmMuYnVmZmVyID0gYnVmO1xuICAgIGNvbnN0IGxwID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgIGxwLnR5cGUgPSAnbG93cGFzcyc7XG4gICAgbHAuZnJlcXVlbmN5LnZhbHVlID0gOTUwO1xuICAgIGNvbnN0IG5HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBuR2Fpbi5nYWluLnZhbHVlID0gMC4xNjtcbiAgICBzcmMuY29ubmVjdChscCk7XG4gICAgbHAuY29ubmVjdChuR2Fpbik7XG4gICAgbkdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgIHNyYy5zdGFydChub3cpO1xuICB9XG5cbiAgcHVibGljIHBsYXlQb3dlck91dGFnZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5tdXRlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghY3R4KSByZXR1cm47XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAnc2F3dG9vdGgnO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMjQwLCBub3cpO1xuICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg0Miwgbm93ICsgMC45NSk7XG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTEsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDEuMCk7XG4gICAgY29uc3QgbHAgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgbHAudHlwZSA9ICdsb3dwYXNzJztcbiAgICBscC5mcmVxdWVuY3kudmFsdWUgPSA0MjA7XG4gICAgb3NjLmNvbm5lY3QobHApO1xuICAgIGxwLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgMS4wNSk7XG5cbiAgICBjb25zdCBjbGljayA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgY0dhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIGNsaWNrLnR5cGUgPSAnc3F1YXJlJztcbiAgICBjbGljay5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTEwMCwgbm93KTtcbiAgICBjR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTIsIG5vdyk7XG4gICAgY0dhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjAzNSk7XG4gICAgY2xpY2suY29ubmVjdChjR2Fpbik7XG4gICAgY0dhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgIGNsaWNrLnN0YXJ0KG5vdyk7XG4gICAgY2xpY2suc3RvcChub3cgKyAwLjA0KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5S2V5cGFkQmVlcChwaXRjaCA9IDc0MCk6IHZvaWQge1xuICAgIGlmICh0aGlzLm11dGVkKSByZXR1cm47XG4gICAgY29uc3QgY3R4ID0gdGhpcy5lbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFjdHgpIHJldHVybjtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKHBpdGNoLCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjA4LCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjA3NSk7XG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgMC4wOCk7XG4gIH1cblxuICBwdWJsaWMgcGxheUNvcnJlY3RQaXp6YXp6KHN0ZXBJbmRleCA9IDApOiB2b2lkIHtcbiAgICBpZiAodGhpcy5tdXRlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghY3R4KSByZXR1cm47XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IHBpdGNoTGlmdCA9IDEgKyBNYXRoLm1pbihzdGVwSW5kZXgsIDMpICogMC4wODtcbiAgICBjb25zdCBub3RlcyA9IFs1MjMuMjUsIDY1OS4yNSwgNzgzLjk5LCAxMDQ2LjVdO1xuICAgIG5vdGVzLmZvckVhY2goKGJhc2VGcmVxLCBpKSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9IGkgPT09IG5vdGVzLmxlbmd0aCAtIDEgPyAnc2luZScgOiAndHJpYW5nbGUnO1xuICAgICAgY29uc3QgdCA9IG5vdyArIGkgKiAwLjA1NTtcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoYmFzZUZyZXEgKiBwaXRjaExpZnQsIHQpO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZShpID09PSBub3Rlcy5sZW5ndGggLSAxID8gMC4xNCA6IDAuMTEsIHQgKyAwLjAxNSk7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdCArIDAuMjgpO1xuICAgICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIG9zYy5zdGFydCh0KTtcbiAgICAgIG9zYy5zdG9wKHQgKyAwLjMpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlUcml2aWFGYW5mYXJlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLm11dGVkKSByZXR1cm47XG4gICAgY29uc3QgY3R4ID0gdGhpcy5lbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFjdHgpIHJldHVybjtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3Qgbm90ZXMgPSBbNjU5LjI1LCA4ODAuMCwgMTE3NC42NiwgMTMxOC41MV07XG4gICAgbm90ZXMuZm9yRWFjaCgoZnJlcSwgaSkgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgICBjb25zdCB0ID0gbm93ICsgaSAqIDAuMDY7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIHQpO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjEyLCB0ICsgMC4wMTIpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQgKyAwLjMyKTtcbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBvc2Muc3RhcnQodCk7XG4gICAgICBvc2Muc3RvcCh0ICsgMC4zNCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheURvb3JVbmxvY2soKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubXV0ZWQpIHJldHVybjtcbiAgICBjb25zdCBjdHggPSB0aGlzLmVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWN0eCkgcmV0dXJuO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIFs4ODAsIDExNzQuNjZdLmZvckVhY2goKGZyZXEsIGkpID0+IHtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgICAgY29uc3QgdCA9IG5vdyArIGkgKiAwLjA5NTtcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgdCk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIHQpO1xuICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTIsIHQgKyAwLjAxKTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMC4xMSk7XG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgb3NjLnN0YXJ0KHQpO1xuICAgICAgb3NjLnN0b3AodCArIDAuMTIpO1xuICAgIH0pO1xuXG4gICAgY29uc3QgbGF0Y2hUaW1lID0gbm93ICsgMC4zNDtcbiAgICBjb25zdCBib2x0ID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBib2x0R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgYm9sdC50eXBlID0gJ3NxdWFyZSc7XG4gICAgYm9sdC5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMjIwLCBsYXRjaFRpbWUpO1xuICAgIGJvbHQuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoODgsIGxhdGNoVGltZSArIDAuMDg1KTtcbiAgICBib2x0R2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTMsIGxhdGNoVGltZSk7XG4gICAgYm9sdEdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBsYXRjaFRpbWUgKyAwLjEpO1xuICAgIGJvbHQuY29ubmVjdChib2x0R2Fpbik7XG4gICAgYm9sdEdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgIGJvbHQuc3RhcnQobGF0Y2hUaW1lKTtcbiAgICBib2x0LnN0b3AobGF0Y2hUaW1lICsgMC4xMSk7XG5cbiAgICBjb25zdCBzd2luZ1RpbWUgPSBub3cgKyAwLjU2O1xuICAgIGNvbnN0IGNob3JkID0gWzI2MS42MywgMzI5LjYzLCAzOTIuMCwgNTIzLjI1LCA2NTkuMjVdO1xuICAgIGNob3JkLmZvckVhY2goKGZyZXEsIGlkeCkgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgICAgY29uc3QgdCA9IHN3aW5nVGltZSArIGlkeCAqIDAuMDQ1O1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgdCk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4wOCwgdCArIDAuMTgpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQgKyAwLjk1KTtcbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBvc2Muc3RhcnQodCk7XG4gICAgICBvc2Muc3RvcCh0ICsgMC45OCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVZpY3RvcnkoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubXV0ZWQpIHJldHVybjtcbiAgICBjb25zdCBjdHggPSB0aGlzLmVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWN0eCkgcmV0dXJuO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBmYW5mYXJlID0gWzUyMy4yNSwgNjU5LjI1LCA3ODMuOTksIDEwNDYuNSwgOTg3Ljc3LCAxMDQ2LjVdO1xuICAgIGNvbnN0IHRpbWVzID0gWzAsIDAuMSwgMC4yLCAwLjMyLCAwLjQ4LCAwLjZdO1xuICAgIGZhbmZhcmUuZm9yRWFjaCgoZnJlcSwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgICBjb25zdCB0ID0gbm93ICsgdGltZXNbaWR4XTtcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgdCk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIHQpO1xuICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTUsIHQgKyAwLjAyKTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMC40Mik7XG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgb3NjLnN0YXJ0KHQpO1xuICAgICAgb3NjLnN0b3AodCArIDAuNDUpO1xuICAgIH0pO1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgQ2hhbGxlbmdlRGVmaW5pdGlvbiwgQ2hhbGxlbmdlSWQsIENoYWxsZW5nZVByb2dyZXNzIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgQ2xhc3Nyb29tU2NlbmVDYWxsYmFja3Mge1xuICBvblNlbGVjdENoYWxsZW5nZTogKGlkOiBDaGFsbGVuZ2VJZCkgPT4gdm9pZDtcbiAgb25PcGVuS2V5cGFkOiAoKSA9PiB2b2lkO1xuICBvbk9wZW5Ob3RlYm9vazogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVSYWRpbzogKCkgPT4gdm9pZDtcbiAgb25SZWFkeTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIEJvYXJkQ2FyZFJlZiB7XG4gIGlkOiBDaGFsbGVuZ2VJZDtcbiAgY29udGFpbmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwYXBlckJnOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuICBwaW5Eb3Q6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIGhlYWRlclRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcmV2aWV3VGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHN0YXR1c0JhZGdlOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgc3RhclNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBiYXNlU2NhbGU6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFN0aWNreURlc2tSZWYge1xuICBpZDogQ2hhbGxlbmdlSWQ7XG4gIGNvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbn1cblxuaW50ZXJmYWNlIER1c3RQdWZmIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHJhZGl1czogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIEFtYmllbnRNb3RlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHI6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIE11c2ljTm90ZVBhcnRpY2xlIHtcbiAgdGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgQ29uZmV0dGlQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICB3OiBudW1iZXI7XG4gIGg6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgcm90OiBudW1iZXI7XG4gIHZyb3Q6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG59XG5cbmNvbnN0IEZMQVNITElHSFRfVEVYX0tFWSA9ICdmbGFzaGxpZ2h0X3ZlaWxfdGV4JztcblxuZXhwb3J0IGNsYXNzIENsYXNzcm9vbVNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBjYWxsYmFja3M6IENsYXNzcm9vbVNjZW5lQ2FsbGJhY2tzIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgY2hhbGxlbmdlczogQ2hhbGxlbmdlRGVmaW5pdGlvbltdID0gW107XG4gIHByaXZhdGUgcHJvZ3Jlc3NNYXAgPSBuZXcgTWFwPENoYWxsZW5nZUlkLCBDaGFsbGVuZ2VQcm9ncmVzcz4oKTtcbiAgcHJpdmF0ZSBtdXNpY0FjdGl2ZSA9IHRydWU7XG4gIHByaXZhdGUgcmFkaW9UcmFja0xhYmVsID0gJ1x1MjY2QSBDaGlsbCBTdHVkeSc7XG4gIHByaXZhdGUgcG93ZXJPdXRhZ2UgPSBmYWxzZTtcbiAgcHJpdmF0ZSBtb2RhbE9wZW4gPSBmYWxzZTtcbiAgcHJpdmF0ZSBkb29yVW5sb2NrUHJvZ3Jlc3MgPSAwOyAvLyAwID0gY2xvc2VkLCAwLi4xID0gb3BlbmluZyBhbmltYXRpb25cblxuICAvLyBEaXNwbGF5IG9iamVjdHNcbiAgcHJpdmF0ZSBiZ0ltYWdlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHJhZGlvU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHJhZGlvTGFiZWwhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBub3RlYm9va1Nwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBub3RlYm9va0xhYmVsITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgbm90ZWJvb2tTdGFyczogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlW10gPSBbXTtcbiAgcHJpdmF0ZSBrZXlwYWRTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUga2V5cGFkTGVkITogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgcHJpdmF0ZSBrZXlwYWRMZWRIYWxvITogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgcHJpdmF0ZSBrZXlwYWRMYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGJvYXJkVGl0bGVUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgYm9hcmRDYXJkczogQm9hcmRDYXJkUmVmW10gPSBbXTtcbiAgcHJpdmF0ZSBzdGlja3lEZXNrTm90ZXM6IFN0aWNreURlc2tSZWZbXSA9IFtdO1xuXG4gIC8vIExpZ2h0aW5nLCBEb29yIFVubG9jayAmIFZGWFxuICBwcml2YXRlIGFtYmllbnRHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBkb29yVW5sb2NrR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgY29uZmV0dGlHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBjaGFsa0R1c3RHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmbGFzaGxpZ2h0Q2FudmFzVGV4OiBQaGFzZXIuVGV4dHVyZXMuQ2FudmFzVGV4dHVyZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGZsYXNobGlnaHRPdmVybGF5ITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGJsYWNrb3V0Rmxhc2ghOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuXG4gIHByaXZhdGUgYW1iaWVudE1vdGVzOiBBbWJpZW50TW90ZVtdID0gW107XG4gIHByaXZhdGUgZHVzdFB1ZmZzOiBEdXN0UHVmZltdID0gW107XG4gIHByaXZhdGUgY29uZmV0dGlQYXJ0aWNsZXM6IENvbmZldHRpUGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIG11c2ljTm90ZXM6IE11c2ljTm90ZVBhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBub3RlU3Bhd25UaW1lciA9IDA7XG5cbiAgLy8gUG9pbnRlciB0cmFja2luZyBmb3IgZmxhc2hsaWdodFxuICBwcml2YXRlIHBvaW50ZXJYID0gNjQwO1xuICBwcml2YXRlIHBvaW50ZXJZID0gMzIwO1xuICBwcml2YXRlIHNtb290aExpZ2h0WCA9IDY0MDtcbiAgcHJpdmF0ZSBzbW9vdGhMaWdodFkgPSAzMjA7XG4gIHByaXZhdGUgbGVkUHVsc2VUaW1lID0gMDtcblxuICAvLyBCb3VuZCBsaXN0ZW5lciBmb3IgY2xlYW4gdGVhcmRvd25cbiAgcHJpdmF0ZSByZXNpemVIYW5kbGVyPzogKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB2b2lkO1xuXG4gIC8vIEJhY2tncm91bmQgZ2VvbWV0cnkgY2FjaGVcbiAgcHJpdmF0ZSBiZ0RyYXdYID0gMDtcbiAgcHJpdmF0ZSBiZ0RyYXdZID0gMDtcbiAgcHJpdmF0ZSBiZ0RyYXdXID0gMTI4MDtcbiAgcHJpdmF0ZSBiZ0RyYXdIID0gNzIwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnQ2xhc3Nyb29tU2NlbmUnIH0pO1xuICB9XG5cbiAgcHVibGljIGNvbmZpZ3VyZShcbiAgICBjaGFsbGVuZ2VzOiBDaGFsbGVuZ2VEZWZpbml0aW9uW10sXG4gICAgcHJvZ3Jlc3M6IE1hcDxDaGFsbGVuZ2VJZCwgQ2hhbGxlbmdlUHJvZ3Jlc3M+LFxuICAgIGNhbGxiYWNrczogQ2xhc3Nyb29tU2NlbmVDYWxsYmFja3NcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5jaGFsbGVuZ2VzID0gY2hhbGxlbmdlcztcbiAgICB0aGlzLnByb2dyZXNzTWFwID0gcHJvZ3Jlc3M7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYWxsYmFja3M7XG4gICAgaWYgKHRoaXMuc2NlbmU/LmlzQWN0aXZlPy4oJ0NsYXNzcm9vbVNjZW5lJykgJiYgdGhpcy5ib2FyZENhcmRzLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMucmVmcmVzaFZpc3VhbFN0YXRlKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjbGFzc3Jvb21fYmcnLCAnYXNzZXRzL2JhY2tncm91bmRzL2NsYXNzcm9vbV9iZy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2Rlc2tfcmFkaW8nLCAnYXNzZXRzL3Nwcml0ZXMvZGVza19yYWRpby5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ25vdGVib29rJywgJ2Fzc2V0cy9zcHJpdGVzL25vdGVib29rLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZG9vcl9rZXlwYWQnLCAnYXNzZXRzL3Nwcml0ZXMvZG9vcl9rZXlwYWQucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdob25vcl9zdGFyJywgJ2Fzc2V0cy9zcHJpdGVzL2hvbm9yX3N0YXIucG5nJyk7XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIC8vIFJlc2V0IHBlci1ydW4gY29sbGVjdGlvbnMgb24gc2NlbmUgcmVzdGFydFxuICAgIHRoaXMuYm9hcmRDYXJkcyA9IFtdO1xuICAgIHRoaXMuc3RpY2t5RGVza05vdGVzID0gW107XG4gICAgdGhpcy5ub3RlYm9va1N0YXJzID0gW107XG4gICAgdGhpcy5kdXN0UHVmZnMgPSBbXTtcbiAgICB0aGlzLmNvbmZldHRpUGFydGljbGVzID0gW107XG4gICAgdGhpcy5tdXNpY05vdGVzID0gW107XG4gICAgdGhpcy5ub3RlU3Bhd25UaW1lciA9IDA7XG4gICAgdGhpcy5sZWRQdWxzZVRpbWUgPSAwO1xuICAgIHRoaXMubW9kYWxPcGVuID0gZmFsc2U7XG4gICAgdGhpcy5kb29yVW5sb2NrUHJvZ3Jlc3MgPSAwO1xuXG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuICAgIHRoaXMucG9pbnRlclggPSB3ICogMC41O1xuICAgIHRoaXMucG9pbnRlclkgPSBoICogMC40NTtcbiAgICB0aGlzLnNtb290aExpZ2h0WCA9IHRoaXMucG9pbnRlclg7XG4gICAgdGhpcy5zbW9vdGhMaWdodFkgPSB0aGlzLnBvaW50ZXJZO1xuXG4gICAgLy8gMS4gQmFja2dyb3VuZCBjbGFzc3Jvb21cbiAgICB0aGlzLmJnSW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSh3IC8gMiwgaCAvIDIsICdjbGFzc3Jvb21fYmcnKS5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgLy8gMi4gQW1iaWVudCBkdXN0IG1vdGVzXG4gICAgdGhpcy5hbWJpZW50R3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDUpO1xuICAgIHRoaXMuYW1iaWVudE1vdGVzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyNDsgaSsrKSB7XG4gICAgICB0aGlzLmFtYmllbnRNb3Rlcy5wdXNoKHtcbiAgICAgICAgeDogTWF0aC5yYW5kb20oKSAqIHcsXG4gICAgICAgIHk6IE1hdGgucmFuZG9tKCkgKiBoICogMC44NSxcbiAgICAgICAgdng6IDQgKyBNYXRoLnJhbmRvbSgpICogOCxcbiAgICAgICAgdnk6IC0yICsgTWF0aC5yYW5kb20oKSAqIDYsXG4gICAgICAgIHI6IDEuNSArIE1hdGgucmFuZG9tKCkgKiAyLjIsXG4gICAgICAgIGFscGhhOiAwLjE0ICsgTWF0aC5yYW5kb20oKSAqIDAuMjIsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyAzLiBDaGFsa2JvYXJkIGhlYWRlclxuICAgIHRoaXMuYm9hcmRUaXRsZVRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQodyAqIDAuNDksIGggKiAwLjI1LCAnQUxHRUJSQSBMQUIgXHUyMDE0IDYgTE9DSyBDSEFMTEVOR0VTJywge1xuICAgICAgICBmb250RmFtaWx5OiAnTGlsaXRhT25lLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcyMHB4JyxcbiAgICAgICAgY29sb3I6ICcjZjVmMmRjJyxcbiAgICAgICAgc3Ryb2tlOiAnIzE2MmIyMicsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogMyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDEwKTtcblxuICAgIC8vIDQuIENyZWF0ZSA2IENoYWxrYm9hcmQgQ2hhbGxlbmdlIENhcmRzXG4gICAgdGhpcy5jcmVhdGVCb2FyZENhcmRzKCk7XG5cbiAgICAvLyA1LiBJbnRlcmFjdGl2ZSBEZXNrIFJhZGlvXG4gICAgdGhpcy5yYWRpb1Nwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoMCwgMCwgJ2Rlc2tfcmFkaW8nKVxuICAgICAgLnNldERlcHRoKDIwKVxuICAgICAgLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcbiAgICB0aGlzLnJhZGlvTGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ0xvLUZpIFJhZGlvJywge1xuICAgICAgICBmb250RmFtaWx5OiAnVmFyZWxhUm91bmQsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICBjb2xvcjogJyNmZmY4ZTcnLFxuICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDQyLCAyOCwgMTgsIDAuODIpJyxcbiAgICAgICAgcGFkZGluZzogeyB4OiA4LCB5OiAzIH0sXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgyMik7XG5cbiAgICB0aGlzLnJhZGlvU3ByaXRlLm9uKCdwb2ludGVyb3ZlcicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLm1vZGFsT3BlbikgcmV0dXJuO1xuICAgICAgdGhpcy50d2VlbnMuYWRkKHsgdGFyZ2V0czogdGhpcy5yYWRpb1Nwcml0ZSwgc2NhbGU6IHRoaXMucmFkaW9TcHJpdGUuZ2V0RGF0YSgnYmFzZVNjYWxlJykgKiAxLjA3LCBkdXJhdGlvbjogMTEwIH0pO1xuICAgIH0pO1xuICAgIHRoaXMucmFkaW9TcHJpdGUub24oJ3BvaW50ZXJvdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoeyB0YXJnZXRzOiB0aGlzLnJhZGlvU3ByaXRlLCBzY2FsZTogdGhpcy5yYWRpb1Nwcml0ZS5nZXREYXRhKCdiYXNlU2NhbGUnKSwgZHVyYXRpb246IDExMCB9KTtcbiAgICB9KTtcbiAgICB0aGlzLnJhZGlvU3ByaXRlLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLm1vZGFsT3BlbikgcmV0dXJuO1xuICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uVG9nZ2xlUmFkaW8oKTtcbiAgICB9KTtcblxuICAgIC8vIDYuIEludGVyYWN0aXZlIFN0dWRlbnQgTm90ZWJvb2tcbiAgICB0aGlzLm5vdGVib29rU3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSgwLCAwLCAnbm90ZWJvb2snKVxuICAgICAgLnNldERlcHRoKDIwKVxuICAgICAgLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcbiAgICB0aGlzLm5vdGVib29rTGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ0hvbm9yIE5vdGVib29rJywge1xuICAgICAgICBmb250RmFtaWx5OiAnVmFyZWxhUm91bmQsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICBjb2xvcjogJyNmZmY4ZTcnLFxuICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDQyLCAyOCwgMTgsIDAuODIpJyxcbiAgICAgICAgcGFkZGluZzogeyB4OiA4LCB5OiAzIH0sXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgyMik7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDY7IGkrKykge1xuICAgICAgY29uc3Qgc3RhciA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdob25vcl9zdGFyJykuc2V0RGVwdGgoMjEpLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgdGhpcy5ub3RlYm9va1N0YXJzLnB1c2goc3Rhcik7XG4gICAgfVxuXG4gICAgdGhpcy5ub3RlYm9va1Nwcml0ZS5vbigncG9pbnRlcm92ZXInLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5tb2RhbE9wZW4pIHJldHVybjtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7IHRhcmdldHM6IHRoaXMubm90ZWJvb2tTcHJpdGUsIHNjYWxlOiB0aGlzLm5vdGVib29rU3ByaXRlLmdldERhdGEoJ2Jhc2VTY2FsZScpICogMS4wNywgZHVyYXRpb246IDExMCB9KTtcbiAgICB9KTtcbiAgICB0aGlzLm5vdGVib29rU3ByaXRlLm9uKCdwb2ludGVyb3V0JywgKCkgPT4ge1xuICAgICAgdGhpcy50d2VlbnMuYWRkKHsgdGFyZ2V0czogdGhpcy5ub3RlYm9va1Nwcml0ZSwgc2NhbGU6IHRoaXMubm90ZWJvb2tTcHJpdGUuZ2V0RGF0YSgnYmFzZVNjYWxlJyksIGR1cmF0aW9uOiAxMTAgfSk7XG4gICAgfSk7XG4gICAgdGhpcy5ub3RlYm9va1Nwcml0ZS5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5tb2RhbE9wZW4pIHJldHVybjtcbiAgICAgIHRoaXMuY2FsbGJhY2tzPy5vbk9wZW5Ob3RlYm9vaygpO1xuICAgIH0pO1xuXG4gICAgLy8gNy4gSW50ZXJhY3RpdmUgRG9vciBLZXlwYWRcbiAgICB0aGlzLmtleXBhZFNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoMCwgMCwgJ2Rvb3Jfa2V5cGFkJylcbiAgICAgIC5zZXREZXB0aCgyMClcbiAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG4gICAgdGhpcy5rZXlwYWRMZWRIYWxvID0gdGhpcy5hZGQuY2lyY2xlKDAsIDAsIDE0LCAweDNjZTg3YiwgMCkuc2V0RGVwdGgoMjEpO1xuICAgIHRoaXMua2V5cGFkTGVkID0gdGhpcy5hZGQuY2lyY2xlKDAsIDAsIDUsIDB4ZmY0YjRiLCAxKS5zZXREZXB0aCgyMik7XG4gICAgdGhpcy5rZXlwYWRMYWJlbCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnRG9vciBLZXlwYWQnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZjhlNycsXG4gICAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoMjYsIDM2LCA1MiwgMC44OCknLFxuICAgICAgICBwYWRkaW5nOiB7IHg6IDgsIHk6IDMgfSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDIyKTtcblxuICAgIHRoaXMua2V5cGFkU3ByaXRlLm9uKCdwb2ludGVyb3ZlcicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLm1vZGFsT3BlbikgcmV0dXJuO1xuICAgICAgdGhpcy50d2VlbnMuYWRkKHsgdGFyZ2V0czogdGhpcy5rZXlwYWRTcHJpdGUsIHNjYWxlOiB0aGlzLmtleXBhZFNwcml0ZS5nZXREYXRhKCdiYXNlU2NhbGUnKSAqIDEuMDgsIGR1cmF0aW9uOiAxMTAgfSk7XG4gICAgfSk7XG4gICAgdGhpcy5rZXlwYWRTcHJpdGUub24oJ3BvaW50ZXJvdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoeyB0YXJnZXRzOiB0aGlzLmtleXBhZFNwcml0ZSwgc2NhbGU6IHRoaXMua2V5cGFkU3ByaXRlLmdldERhdGEoJ2Jhc2VTY2FsZScpLCBkdXJhdGlvbjogMTEwIH0pO1xuICAgIH0pO1xuICAgIHRoaXMua2V5cGFkU3ByaXRlLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLm1vZGFsT3BlbikgcmV0dXJuO1xuICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uT3BlbktleXBhZCgpO1xuICAgIH0pO1xuXG4gICAgLy8gN2IuIERvb3IgdW5sb2NrIGFuaW1hdGlvbiAmIGNlbGVicmF0aW9uIGNvbmZldHRpIGxheWVyc1xuICAgIHRoaXMuZG9vclVubG9ja0dyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgzMik7XG4gICAgdGhpcy5jb25mZXR0aUdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg3NCk7XG5cbiAgICAvLyA4LiBGbGFzaGxpZ2h0IGNhbnZhcyB0ZXh0dXJlIChzYWZlIHJlY3JlYXRlIGFjcm9zcyByZXN0YXJ0cylcbiAgICBpZiAodGhpcy50ZXh0dXJlcy5leGlzdHMoRkxBU0hMSUdIVF9URVhfS0VZKSkge1xuICAgICAgdGhpcy50ZXh0dXJlcy5yZW1vdmUoRkxBU0hMSUdIVF9URVhfS0VZKTtcbiAgICB9XG4gICAgdGhpcy5mbGFzaGxpZ2h0Q2FudmFzVGV4ID0gdGhpcy50ZXh0dXJlcy5jcmVhdGVDYW52YXMoRkxBU0hMSUdIVF9URVhfS0VZLCA1MTIsIDI4OCk7XG4gICAgdGhpcy5mbGFzaGxpZ2h0T3ZlcmxheSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UodyAvIDIsIGggLyAyLCBGTEFTSExJR0hUX1RFWF9LRVkpXG4gICAgICAuc2V0RGVwdGgoNjApXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAvLyA5LiBCbGFja291dCBmbGlja2VyIGZsYXNoXG4gICAgdGhpcy5ibGFja291dEZsYXNoID0gdGhpcy5hZGRcbiAgICAgIC5yZWN0YW5nbGUodyAvIDIsIGggLyAyLCB3LCBoLCAweDA1MDgxNCwgMClcbiAgICAgIC5zZXREZXB0aCg2NSk7XG5cbiAgICAvLyAxMC4gQ2hhbGsgZHVzdCBncmFwaGljcyBsYXllciAoYWJvdmUgZXZlcnl0aGluZyBpbiBQaGFzZXIpXG4gICAgdGhpcy5jaGFsa0R1c3RHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNzUpO1xuXG4gICAgLy8gVHJhY2sgcG9pbnRlciBmb3IgZmxhc2hsaWdodFxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJtb3ZlJywgKHA6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICB0aGlzLnBvaW50ZXJYID0gcC54O1xuICAgICAgdGhpcy5wb2ludGVyWSA9IHAueTtcbiAgICB9KTtcbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVyZG93bicsIChwOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgdGhpcy5wb2ludGVyWCA9IHAueDtcbiAgICAgIHRoaXMucG9pbnRlclkgPSBwLnk7XG4gICAgfSk7XG5cbiAgICAvLyBJbml0aWFsIGxheW91dCArIHJlc2l6ZSBzdWJzY3JpcHRpb25cbiAgICB0aGlzLmxheW91dFNjZW5lKHcsIGgpO1xuICAgIHRoaXMucmVmcmVzaFZpc3VhbFN0YXRlKCk7XG5cbiAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMubGF5b3V0U2NlbmUoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMucmVzaXplSGFuZGxlcikge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuY2FsbGJhY2tzPy5vblJlYWR5KCk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZUJvYXJkQ2FyZHMoKTogdm9pZCB7XG4gICAgY29uc3QgaWRzOiBDaGFsbGVuZ2VJZFtdID0gWzEsIDIsIDMsIDQsIDUsIDZdO1xuICAgIGNvbnN0IHJvdGF0aW9ucyA9IFstMC4wMywgMC4wMiwgLTAuMDIsIDAuMDI1LCAtMC4wMjUsIDAuMDNdO1xuXG4gICAgaWRzLmZvckVhY2goKGlkLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGNoYWxsZW5nZSA9IHRoaXMuY2hhbGxlbmdlcy5maW5kKChjKSA9PiBjLmlkID09PSBpZCk7XG4gICAgICBjb25zdCBjb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMTQpLnNldFJvdGF0aW9uKHJvdGF0aW9uc1tpZHhdKTtcblxuICAgICAgY29uc3QgY2FyZFcgPSAxNjY7XG4gICAgICBjb25zdCBjYXJkSCA9IDEwNDtcbiAgICAgIGNvbnN0IHBhcGVyQmcgPSB0aGlzLmFkZFxuICAgICAgICAucmVjdGFuZ2xlKDAsIDAsIGNhcmRXLCBjYXJkSCwgMHhmZmY4ZTIsIDAuOTcpXG4gICAgICAgIC5zZXRTdHJva2VTdHlsZSgyLjUsIDB4M2YyZTFmLCAxKTtcblxuICAgICAgY29uc3QgcGluRG90ID0gdGhpcy5hZGRcbiAgICAgICAgLmNpcmNsZSgwLCAtY2FyZEggLyAyICsgOCwgNSwgMHhkOTQ4M2IsIDEpXG4gICAgICAgIC5zZXRTdHJva2VTdHlsZSgxLjUsIDB4NWMxYTE0LCAxKTtcblxuICAgICAgY29uc3QgaGVhZGVyVGV4dCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIC0yOCwgYCR7aWR9LiAke2NoYWxsZW5nZT8uc2hvcnRUaXRsZSA/PyBgTG9jayAke2lkfWB9YCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdMaWxpdGFPbmUsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICAgICAgY29sb3I6ICcjMmMyNDFiJyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICAgIGNvbnN0IHByZXZpZXdUZXh0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMiwgY2hhbGxlbmdlPy5ib2FyZFByZXZpZXcgPz8gJz8nLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgICAgIGNvbG9yOiAnIzFlNGQzYScsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgICBjb25zdCBzdGF0dXNCYWRnZSA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDMxLCAnVEFQIFRPIFNPTFZFJywge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgICBjb2xvcjogJyM2ZTRlMmEnLFxuICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJyNmM2UzYjQnLFxuICAgICAgICAgIHBhZGRpbmc6IHsgeDogOCwgeTogMiB9LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcblxuICAgICAgY29uc3Qgc3RhclNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAgIC5pbWFnZShjYXJkVyAvIDIgLSAxNCwgLWNhcmRIIC8gMiArIDE2LCAnaG9ub3Jfc3RhcicpXG4gICAgICAgIC5zZXREaXNwbGF5U2l6ZSgyNiwgMjYpXG4gICAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgICAgY29udGFpbmVyLmFkZChbcGFwZXJCZywgcGluRG90LCBoZWFkZXJUZXh0LCBwcmV2aWV3VGV4dCwgc3RhdHVzQmFkZ2UsIHN0YXJTcHJpdGVdKTtcbiAgICAgIGNvbnRhaW5lci5zZXRTaXplKGNhcmRXLCBjYXJkSCk7XG4gICAgICBjb250YWluZXIuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuXG4gICAgICBjb250YWluZXIub24oJ3BvaW50ZXJvdmVyJywgKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5tb2RhbE9wZW4pIHJldHVybjtcbiAgICAgICAgY29uc3QgY2FyZFJlZiA9IHRoaXMuYm9hcmRDYXJkc1tpZHhdO1xuICAgICAgICBpZiAoIWNhcmRSZWYpIHJldHVybjtcbiAgICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgICB0YXJnZXRzOiBjb250YWluZXIsXG4gICAgICAgICAgc2NhbGU6IGNhcmRSZWYuYmFzZVNjYWxlICogMS4wNyxcbiAgICAgICAgICBkdXJhdGlvbjogMTAwLFxuICAgICAgICB9KTtcbiAgICAgIH0pO1xuXG4gICAgICBjb250YWluZXIub24oJ3BvaW50ZXJvdXQnLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IGNhcmRSZWYgPSB0aGlzLmJvYXJkQ2FyZHNbaWR4XTtcbiAgICAgICAgaWYgKCFjYXJkUmVmKSByZXR1cm47XG4gICAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgICAgdGFyZ2V0czogY29udGFpbmVyLFxuICAgICAgICAgIHNjYWxlOiBjYXJkUmVmLmJhc2VTY2FsZSxcbiAgICAgICAgICBkdXJhdGlvbjogMTAwLFxuICAgICAgICB9KTtcbiAgICAgIH0pO1xuXG4gICAgICBjb250YWluZXIub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5tb2RhbE9wZW4pIHJldHVybjtcbiAgICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uU2VsZWN0Q2hhbGxlbmdlKGlkKTtcbiAgICAgIH0pO1xuXG4gICAgICB0aGlzLmJvYXJkQ2FyZHMucHVzaCh7XG4gICAgICAgIGlkLFxuICAgICAgICBjb250YWluZXIsXG4gICAgICAgIHBhcGVyQmcsXG4gICAgICAgIHBpbkRvdCxcbiAgICAgICAgaGVhZGVyVGV4dCxcbiAgICAgICAgcHJldmlld1RleHQsXG4gICAgICAgIHN0YXR1c0JhZGdlLFxuICAgICAgICBzdGFyU3ByaXRlLFxuICAgICAgICBiYXNlU2NhbGU6IDEsXG4gICAgICB9KTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYmdUb1NjcmVlbihueDogbnVtYmVyLCBueTogbnVtYmVyKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICByZXR1cm4ge1xuICAgICAgeDogdGhpcy5iZ0RyYXdYICsgbnggKiB0aGlzLmJnRHJhd1csXG4gICAgICB5OiB0aGlzLmJnRHJhd1kgKyBueSAqIHRoaXMuYmdEcmF3SCxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRTY2VuZSh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHRleFcgPSAyMDQ4O1xuICAgIGNvbnN0IHRleEggPSAxMDI0O1xuICAgIC8vIENvdmVyIHZpZXdwb3J0IHdoaWxlIGVuc3VyaW5nIGNoYWxrYm9hcmQgKyBkZXNrIHN0YXkgZnJhbWVkXG4gICAgY29uc3Qgc2NhbGUgPSBNYXRoLm1heCh3IC8gdGV4VywgaCAvIHRleEgpO1xuICAgIHRoaXMuYmdEcmF3VyA9IHRleFcgKiBzY2FsZTtcbiAgICB0aGlzLmJnRHJhd0ggPSB0ZXhIICogc2NhbGU7XG4gICAgdGhpcy5iZ0RyYXdYID0gKHcgLSB0aGlzLmJnRHJhd1cpICogMC41O1xuICAgIC8vIEFuY2hvciBib3R0b20gc2xpZ2h0bHkgc28gZGVzayBpcyBhbHdheXMgdmlzaWJsZVxuICAgIHRoaXMuYmdEcmF3WSA9IE1hdGgubWluKDAsIGggLSB0aGlzLmJnRHJhd0gpO1xuXG4gICAgdGhpcy5iZ0ltYWdlXG4gICAgICAuc2V0UG9zaXRpb24odGhpcy5iZ0RyYXdYICsgdGhpcy5iZ0RyYXdXICogMC41LCB0aGlzLmJnRHJhd1kgKyB0aGlzLmJnRHJhd0ggKiAwLjUpXG4gICAgICAuc2V0RGlzcGxheVNpemUodGhpcy5iZ0RyYXdXLCB0aGlzLmJnRHJhd0gpO1xuXG4gICAgLy8gQ2hhbGtib2FyZCBhcmVhIGluc2lkZSBiYWNrZ3JvdW5kOiB4IGluIFswLjIyLCAwLjc2XSwgeSBpbiBbMC4yMSwgMC42N11cbiAgICBjb25zdCBib2FyZExlZnQgPSBNYXRoLm1heCgyNCwgdGhpcy5iZ1RvU2NyZWVuKDAuMjI1LCAwLjIyKS54KTtcbiAgICBjb25zdCBib2FyZFJpZ2h0ID0gTWF0aC5taW4odyAtIDExMCwgdGhpcy5iZ1RvU2NyZWVuKDAuNzU1LCAwLjIyKS54KTtcbiAgICBjb25zdCBib2FyZFRvcCA9IE1hdGgubWF4KDYyLCB0aGlzLmJnVG9TY3JlZW4oMC40OSwgMC4yMjUpLnkpO1xuICAgIGNvbnN0IGJvYXJkQm90dG9tID0gTWF0aC5taW4oaCAqIDAuNjksIHRoaXMuYmdUb1NjcmVlbigwLjQ5LCAwLjY2NSkueSk7XG5cbiAgICBjb25zdCBib2FyZENlbnRlclggPSAoYm9hcmRMZWZ0ICsgYm9hcmRSaWdodCkgKiAwLjU7XG4gICAgY29uc3QgYm9hcmRXID0gTWF0aC5tYXgoMjgwLCBib2FyZFJpZ2h0IC0gYm9hcmRMZWZ0KTtcbiAgICBjb25zdCBib2FyZEggPSBNYXRoLm1heCgxODAsIGJvYXJkQm90dG9tIC0gYm9hcmRUb3ApO1xuXG4gICAgdGhpcy5ib2FyZFRpdGxlVGV4dC5zZXRQb3NpdGlvbihib2FyZENlbnRlclgsIGJvYXJkVG9wICsgTWF0aC5taW4oMjAsIGJvYXJkSCAqIDAuMDgpKTtcbiAgICBjb25zdCB0aXRsZUZvbnRTaXplID0gTWF0aC5tYXgoMTMsIE1hdGgubWluKDIyLCBNYXRoLnJvdW5kKGJvYXJkVyAqIDAuMDI4KSkpO1xuICAgIHRoaXMuYm9hcmRUaXRsZVRleHQuc2V0Rm9udFNpemUoYCR7dGl0bGVGb250U2l6ZX1weGApO1xuXG4gICAgLy8gMyBjb2x1bW5zIHggMiByb3dzIG9uIGNoYWxrYm9hcmRcbiAgICBjb25zdCBncmlkVG9wID0gYm9hcmRUb3AgKyBNYXRoLm1heCgzMCwgYm9hcmRIICogMC4xNik7XG4gICAgY29uc3QgZ3JpZEggPSBNYXRoLm1heCgxMzAsIGJvYXJkQm90dG9tIC0gZ3JpZFRvcCAtIDYpO1xuICAgIGNvbnN0IGNlbGxXID0gYm9hcmRXIC8gMztcbiAgICBjb25zdCBjZWxsSCA9IGdyaWRIIC8gMjtcbiAgICBjb25zdCBjYXJkU2NhbGUgPSBNYXRoLm1heCgwLjUsIE1hdGgubWluKDEuMDYsIE1hdGgubWluKChjZWxsVyAtIDE0KSAvIDE2NiwgKGNlbGxIIC0gMTIpIC8gMTA0KSkpO1xuXG4gICAgdGhpcy5ib2FyZENhcmRzLmZvckVhY2goKGNhcmQsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgY29sID0gaWR4ICUgMztcbiAgICAgIGNvbnN0IHJvdyA9IE1hdGguZmxvb3IoaWR4IC8gMyk7XG4gICAgICBjb25zdCBjeCA9IGJvYXJkTGVmdCArIGNlbGxXICogKGNvbCArIDAuNSk7XG4gICAgICBjb25zdCBjeSA9IGdyaWRUb3AgKyBjZWxsSCAqIChyb3cgKyAwLjUpO1xuICAgICAgY2FyZC5iYXNlU2NhbGUgPSBjYXJkU2NhbGU7XG4gICAgICBjYXJkLmNvbnRhaW5lci5zZXRQb3NpdGlvbihjeCwgY3kpLnNldFNjYWxlKGNhcmRTY2FsZSk7XG4gICAgfSk7XG5cbiAgICAvLyBEZXNrIHByb3BzXG4gICAgY29uc3QgZGVza1kgPSBNYXRoLm1pbihoIC0gMzgsIHRoaXMuYmdUb1NjcmVlbigwLjUsIDAuODkpLnkpO1xuICAgIGNvbnN0IHByb3BTY2FsZUJhc2UgPSBNYXRoLm1heCgwLjI4LCBNYXRoLm1pbigwLjU4LCBNYXRoLm1pbih3IC8gMTI4MCwgaCAvIDcyMCkgKiAwLjU0KSk7XG5cbiAgICAvLyBEZXNrIFJhZGlvIChsZWZ0IHNpZGUgb2YgZGVzaylcbiAgICBjb25zdCByYWRpb1ggPSBNYXRoLm1heCg2NiwgTWF0aC5taW4odyAqIDAuMTYsIHRoaXMuYmdUb1NjcmVlbigwLjE2LCAwLjg0KS54KSk7XG4gICAgY29uc3QgcmFkaW9ZID0gZGVza1kgLSBwcm9wU2NhbGVCYXNlICogMjQ7XG4gICAgdGhpcy5yYWRpb1Nwcml0ZS5zZXRQb3NpdGlvbihyYWRpb1gsIHJhZGlvWSkuc2V0U2NhbGUocHJvcFNjYWxlQmFzZSAqIDAuOTIpLnNldERhdGEoJ2Jhc2VTY2FsZScsIHByb3BTY2FsZUJhc2UgKiAwLjkyKTtcbiAgICB0aGlzLnJhZGlvTGFiZWwuc2V0UG9zaXRpb24ocmFkaW9YLCBNYXRoLm1pbihoIC0gMTQsIHJhZGlvWSArIHByb3BTY2FsZUJhc2UgKiAxMjQpKTtcblxuICAgIC8vIFN0dWRlbnQgTm90ZWJvb2sgKGNlbnRlci1sZWZ0IG9mIGRlc2spXG4gICAgY29uc3QgbmJYID0gTWF0aC5tYXgocmFkaW9YICsgMTIwLCBNYXRoLm1pbih3ICogMC40MiwgdGhpcy5iZ1RvU2NyZWVuKDAuMzksIDAuOSkueCkpO1xuICAgIGNvbnN0IG5iWSA9IGRlc2tZICsgcHJvcFNjYWxlQmFzZSAqIDg7XG4gICAgdGhpcy5ub3RlYm9va1Nwcml0ZS5zZXRQb3NpdGlvbihuYlgsIG5iWSkuc2V0U2NhbGUocHJvcFNjYWxlQmFzZSAqIDAuOTgpLnNldERhdGEoJ2Jhc2VTY2FsZScsIHByb3BTY2FsZUJhc2UgKiAwLjk4KTtcbiAgICB0aGlzLm5vdGVib29rTGFiZWwuc2V0UG9zaXRpb24obmJYLCBNYXRoLm1pbihoIC0gMTQsIG5iWSArIHByb3BTY2FsZUJhc2UgKiA5OCkpO1xuXG4gICAgLy8gUG9zaXRpb24gbWluaWF0dXJlIEhvbm9yIFJvbGwgc3RhcnMgb24gbm90ZWJvb2sgcGFnZXNcbiAgICB0aGlzLm5vdGVib29rU3RhcnMuZm9yRWFjaCgoc3RhciwgaSkgPT4ge1xuICAgICAgY29uc3QgY29sID0gaSAlIDM7XG4gICAgICBjb25zdCByb3cgPSBNYXRoLmZsb29yKGkgLyAzKTtcbiAgICAgIGNvbnN0IHN4ID0gbmJYICsgKGNvbCAtIDEpICogKDI0ICogcHJvcFNjYWxlQmFzZSAqIDEuNDUpO1xuICAgICAgY29uc3Qgc3kgPSBuYlkgKyAocm93ID09PSAwID8gLTEyIDogMTIpICogKHByb3BTY2FsZUJhc2UgKiAxLjQ1KTtcbiAgICAgIHN0YXIuc2V0UG9zaXRpb24oc3gsIHN5KS5zZXREaXNwbGF5U2l6ZSgyMiAqIHByb3BTY2FsZUJhc2UgKiAxLjUsIDIyICogcHJvcFNjYWxlQmFzZSAqIDEuNSk7XG4gICAgfSk7XG5cbiAgICAvLyBEb29yIEtleXBhZCAobW91bnRlZCByaWdodCBiZXNpZGUgdGhlIGRvb3Igb24gdGhlIHJpZ2h0IHdhbGwpXG4gICAgY29uc3Qga3BYID0gTWF0aC5taW4odyAtIDU0LCBNYXRoLm1heChib2FyZFJpZ2h0ICsgNDgsIHRoaXMuYmdUb1NjcmVlbigwLjgzNSwgMC41MSkueCkpO1xuICAgIGNvbnN0IGtwWSA9IE1hdGgubWF4KDEyMCwgTWF0aC5taW4oaCAqIDAuNTYsIHRoaXMuYmdUb1NjcmVlbigwLjgzNSwgMC41MSkueSkpO1xuICAgIGNvbnN0IGtwU2NhbGUgPSBwcm9wU2NhbGVCYXNlICogMC43ODtcbiAgICB0aGlzLmtleXBhZFNwcml0ZS5zZXRQb3NpdGlvbihrcFgsIGtwWSkuc2V0U2NhbGUoa3BTY2FsZSkuc2V0RGF0YSgnYmFzZVNjYWxlJywga3BTY2FsZSk7XG4gICAgdGhpcy5rZXlwYWRMZWQuc2V0UG9zaXRpb24oa3BYLCBrcFkgKyBrcFNjYWxlICogODYpO1xuICAgIHRoaXMua2V5cGFkTGVkSGFsby5zZXRQb3NpdGlvbihrcFgsIGtwWSArIGtwU2NhbGUgKiA4Nik7XG4gICAgdGhpcy5rZXlwYWRMYWJlbC5zZXRQb3NpdGlvbihrcFgsIGtwWSArIGtwU2NhbGUgKiAxNDQpO1xuXG4gICAgLy8gU3RpY2t5IG5vdGVzIHBpbGUgb24gcmlnaHQgY29ybmVyIG9mIGRlc2tcbiAgICB0aGlzLmxheW91dFN0aWNreURlc2tOb3Rlcyh3LCBoLCBkZXNrWSwgcHJvcFNjYWxlQmFzZSk7XG5cbiAgICAvLyBGbGFzaGxpZ2h0ICYgYmxhY2tvdXQgb3ZlcmxheXNcbiAgICB0aGlzLmZsYXNobGlnaHRPdmVybGF5LnNldFBvc2l0aW9uKHcgLyAyLCBoIC8gMikuc2V0RGlzcGxheVNpemUodywgaCk7XG4gICAgdGhpcy5ibGFja291dEZsYXNoLnNldFBvc2l0aW9uKHcgLyAyLCBoIC8gMikuc2V0U2l6ZSh3LCBoKTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0U3RpY2t5RGVza05vdGVzKHc6IG51bWJlciwgaDogbnVtYmVyLCBkZXNrWTogbnVtYmVyLCBwcm9wU2NhbGU6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHN0YXJ0WCA9IE1hdGgubWF4KHcgKiAwLjU3LCB0aGlzLmJnVG9TY3JlZW4oMC41OCwgMC44OSkueCk7XG4gICAgY29uc3QgZW5kWCA9IE1hdGgubWluKHcgLSA0MiwgdGhpcy5iZ1RvU2NyZWVuKDAuODgsIDAuODkpLngpO1xuICAgIGNvbnN0IHNwYW4gPSBNYXRoLm1heCgxNTAsIGVuZFggLSBzdGFydFgpO1xuICAgIGNvbnN0IG5vdGVTY2FsZSA9IE1hdGgubWF4KDAuNjIsIE1hdGgubWluKDEuMCwgcHJvcFNjYWxlICogMS44NSkpO1xuXG4gICAgdGhpcy5zdGlja3lEZXNrTm90ZXMuZm9yRWFjaCgobm90ZSwgaWR4KSA9PiB7XG4gICAgICBjb25zdCB0ID0gdGhpcy5zdGlja3lEZXNrTm90ZXMubGVuZ3RoIDw9IDEgPyAwLjUgOiBpZHggLyA1O1xuICAgICAgY29uc3QgbnggPSBzdGFydFggKyB0ICogc3BhbjtcbiAgICAgIGNvbnN0IG55ID0gTWF0aC5taW4oaCAtIDMyLCBkZXNrWSArIChpZHggJSAyID09PSAwID8gLTEyIDogMTQpKTtcbiAgICAgIG5vdGUuY29udGFpbmVyLnNldFBvc2l0aW9uKG54LCBueSkuc2V0U2NhbGUobm90ZVNjYWxlKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyByZWZyZXNoVmlzdWFsU3RhdGUoKTogdm9pZCB7XG4gICAgbGV0IHNvbHZlZENvdW50ID0gMDtcbiAgICBsZXQgaG9ub3JDb3VudCA9IDA7XG5cbiAgICB0aGlzLmJvYXJkQ2FyZHMuZm9yRWFjaCgoY2FyZCkgPT4ge1xuICAgICAgY29uc3QgY2hhbGxlbmdlID0gdGhpcy5jaGFsbGVuZ2VzLmZpbmQoKGMpID0+IGMuaWQgPT09IGNhcmQuaWQpO1xuICAgICAgY29uc3QgcHJvZyA9IHRoaXMucHJvZ3Jlc3NNYXAuZ2V0KGNhcmQuaWQpO1xuICAgICAgaWYgKGNoYWxsZW5nZSkge1xuICAgICAgICBjYXJkLmhlYWRlclRleHQuc2V0VGV4dChgJHtjYXJkLmlkfS4gJHtjaGFsbGVuZ2Uuc2hvcnRUaXRsZX1gKTtcbiAgICAgICAgY2FyZC5wcmV2aWV3VGV4dC5zZXRUZXh0KGNoYWxsZW5nZS5ib2FyZFByZXZpZXcpO1xuICAgICAgfVxuXG4gICAgICBjb25zdCB0b3RhbFEgPSBjaGFsbGVuZ2U/LnF1ZXN0aW9ucy5sZW5ndGggPz8gMztcbiAgICAgIGNvbnN0IGRvbmVRID0gcHJvZz8uY3VycmVudFF1ZXN0aW9uSW5kZXggPz8gMDtcblxuICAgICAgaWYgKHByb2c/LnNvbHZlZCkge1xuICAgICAgICBzb2x2ZWRDb3VudCsrO1xuICAgICAgICBpZiAocHJvZy5ob25vclJvbGwpIGhvbm9yQ291bnQrKztcbiAgICAgICAgY2FyZC5wYXBlckJnLnNldEZpbGxTdHlsZSgweGU4ZjllOCwgMC45OCk7XG4gICAgICAgIGNhcmQucGFwZXJCZy5zZXRTdHJva2VTdHlsZSgyLjUsIDB4MmE3YTQ4LCAxKTtcbiAgICAgICAgY2FyZC5waW5Eb3Quc2V0RmlsbFN0eWxlKDB4MmE5ZDVjLCAxKTtcbiAgICAgICAgY2FyZC5zdGF0dXNCYWRnZVxuICAgICAgICAgIC5zZXRUZXh0KGBDTFVFICMke2NhcmQuaWR9OiAke3Byb2cuY29kZUNoYXJ9YClcbiAgICAgICAgICAuc2V0Q29sb3IoJyNmZmZmZmYnKVxuICAgICAgICAgIC5zZXRCYWNrZ3JvdW5kQ29sb3IoJyMyNDdhNDcnKTtcbiAgICAgICAgY2FyZC5zdGFyU3ByaXRlLnNldFZpc2libGUocHJvZy5ob25vclJvbGwpO1xuICAgICAgfSBlbHNlIGlmIChkb25lUSA+IDApIHtcbiAgICAgICAgY2FyZC5wYXBlckJnLnNldEZpbGxTdHlsZSgweGZmZjRkNCwgMC45OCk7XG4gICAgICAgIGNhcmQucGFwZXJCZy5zZXRTdHJva2VTdHlsZSgyLjUsIDB4Yjg3MzFiLCAxKTtcbiAgICAgICAgY2FyZC5waW5Eb3Quc2V0RmlsbFN0eWxlKDB4ZTg5OTIzLCAxKTtcbiAgICAgICAgY2FyZC5zdGF0dXNCYWRnZVxuICAgICAgICAgIC5zZXRUZXh0KGAke2RvbmVRfS8ke3RvdGFsUX0gRE9ORWApXG4gICAgICAgICAgLnNldENvbG9yKCcjNTQzMzA4JylcbiAgICAgICAgICAuc2V0QmFja2dyb3VuZENvbG9yKCcjZmZkODgwJyk7XG4gICAgICAgIGNhcmQuc3RhclNwcml0ZS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNhcmQucGFwZXJCZy5zZXRGaWxsU3R5bGUoMHhmZmY4ZTIsIDAuOTcpO1xuICAgICAgICBjYXJkLnBhcGVyQmcuc2V0U3Ryb2tlU3R5bGUoMi41LCAweDNmMmUxZiwgMSk7XG4gICAgICAgIGNhcmQucGluRG90LnNldEZpbGxTdHlsZSgweGQ5NDgzYiwgMSk7XG4gICAgICAgIGNhcmQuc3RhdHVzQmFkZ2VcbiAgICAgICAgICAuc2V0VGV4dChgMC8ke3RvdGFsUX0gXHUyMDIyIFRBUGApXG4gICAgICAgICAgLnNldENvbG9yKCcjNmU0ZTJhJylcbiAgICAgICAgICAuc2V0QmFja2dyb3VuZENvbG9yKCcjZjNlM2I0Jyk7XG4gICAgICAgIGNhcmQuc3RhclNwcml0ZS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIFVwZGF0ZSBub3RlYm9vayBzdGFyc1xuICAgIHRoaXMubm90ZWJvb2tTdGFycy5mb3JFYWNoKChzdGFyLCBpZHgpID0+IHtcbiAgICAgIHN0YXIuc2V0VmlzaWJsZShpZHggPCBob25vckNvdW50KTtcbiAgICB9KTtcblxuICAgIC8vIFVwZGF0ZSBrZXlwYWQgc3RhdHVzXG4gICAgaWYgKHRoaXMuZG9vclVubG9ja1Byb2dyZXNzID4gMCkge1xuICAgICAgdGhpcy5rZXlwYWRMZWQuc2V0RmlsbFN0eWxlKDB4M2NlODdiLCAxKTtcbiAgICAgIHRoaXMua2V5cGFkTGVkSGFsby5zZXRGaWxsU3R5bGUoMHgzY2U4N2IsIDAuNDUpO1xuICAgICAgdGhpcy5rZXlwYWRMYWJlbC5zZXRUZXh0KCdET09SIFVOTE9DS0VEIScpO1xuICAgICAgdGhpcy5rZXlwYWRMYWJlbC5zZXRCYWNrZ3JvdW5kQ29sb3IoJ3JnYmEoMjAsIDE0NSwgNzIsIDAuOTgpJyk7XG4gICAgfSBlbHNlIGlmIChzb2x2ZWRDb3VudCA+PSA2KSB7XG4gICAgICB0aGlzLmtleXBhZExlZC5zZXRGaWxsU3R5bGUoMHgzY2U4N2IsIDEpO1xuICAgICAgdGhpcy5rZXlwYWRMZWRIYWxvLnNldEZpbGxTdHlsZSgweDNjZTg3YiwgMC4yMik7XG4gICAgICB0aGlzLmtleXBhZExhYmVsLnNldFRleHQoJ1VOTE9DSyBET09SIScpO1xuICAgICAgdGhpcy5rZXlwYWRMYWJlbC5zZXRCYWNrZ3JvdW5kQ29sb3IoJ3JnYmEoMjQsIDExOCwgNjIsIDAuOTUpJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMua2V5cGFkTGVkLnNldEZpbGxTdHlsZSgweGZmNGI0YiwgMSk7XG4gICAgICB0aGlzLmtleXBhZExlZEhhbG8uc2V0QWxwaGEoMCk7XG4gICAgICB0aGlzLmtleXBhZExhYmVsLnNldFRleHQoYEtleXBhZCAoJHtzb2x2ZWRDb3VudH0vNilgKTtcbiAgICAgIHRoaXMua2V5cGFkTGFiZWwuc2V0QmFja2dyb3VuZENvbG9yKCdyZ2JhKDI2LCAzNiwgNTIsIDAuODgpJyk7XG4gICAgfVxuXG4gICAgLy8gUmVidWlsZCBzdGlja3kgbm90ZXMgb24gcmlnaHQgY29ybmVyIG9mIGRlc2sgZm9yIHNvbHZlZCBjaGFsbGVuZ2VzXG4gICAgdGhpcy5yZWJ1aWxkU3RpY2t5Tm90ZXMoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVidWlsZFN0aWNreU5vdGVzKCk6IHZvaWQge1xuICAgIHRoaXMuc3RpY2t5RGVza05vdGVzLmZvckVhY2goKG4pID0+IG4uY29udGFpbmVyLmRlc3Ryb3koKSk7XG4gICAgdGhpcy5zdGlja3lEZXNrTm90ZXMgPSBbXTtcblxuICAgIGNvbnN0IHNvbHZlZExpc3QgPSBBcnJheS5mcm9tKHRoaXMucHJvZ3Jlc3NNYXAudmFsdWVzKCkpXG4gICAgICAuZmlsdGVyKChwKSA9PiBwLnNvbHZlZClcbiAgICAgIC5zb3J0KChhLCBiKSA9PiBhLnNvbHZlZE9yZGVyIC0gYi5zb2x2ZWRPcmRlcik7XG5cbiAgICBjb25zdCB0aWx0cyA9IFstMC4wOCwgMC4wNiwgLTAuMDUsIDAuMDksIC0wLjA2LCAwLjA1XTtcblxuICAgIHNvbHZlZExpc3QuZm9yRWFjaCgocHJvZywgaWR4KSA9PiB7XG4gICAgICBjb25zdCBkZWYgPSB0aGlzLmNoYWxsZW5nZXMuZmluZCgoYykgPT4gYy5pZCA9PT0gcHJvZy5pZCk7XG4gICAgICBjb25zdCBjb2xvckhleCA9IGRlZj8uc3RpY2t5Q29sb3IgPz8gJyNGRkU1NjYnO1xuICAgICAgY29uc3QgY29sb3JOdW0gPSBQaGFzZXIuRGlzcGxheS5Db2xvci5IZXhTdHJpbmdUb0NvbG9yKGNvbG9ySGV4KS5jb2xvcjtcblxuICAgICAgY29uc3QgY29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDI0ICsgaWR4KS5zZXRSb3RhdGlvbih0aWx0c1tpZHggJSB0aWx0cy5sZW5ndGhdKTtcbiAgICAgIGNvbnN0IHNoYWRvdyA9IHRoaXMuYWRkLnJlY3RhbmdsZSgzLCA0LCA1OCwgNjAsIDB4MmIxZDEyLCAwLjI4KTtcbiAgICAgIGNvbnN0IHNoZWV0ID0gdGhpcy5hZGRcbiAgICAgICAgLnJlY3RhbmdsZSgwLCAwLCA1OCwgNjAsIGNvbG9yTnVtLCAxKVxuICAgICAgICAuc2V0U3Ryb2tlU3R5bGUoMS44LCAweDVjNDMyOCwgMC44NSk7XG4gICAgICBjb25zdCB0b3BTdHJpcCA9IHRoaXMuYWRkLnJlY3RhbmdsZSgwLCAtMjMsIDU2LCAxMiwgMHgwMDAwMDAsIDAuMDgpO1xuICAgICAgY29uc3QgbG9ja1RhZyA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIC0yMSwgYCMke3Byb2cuaWR9YCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgICBjb2xvcjogJyMzYTJiMWEnLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICAgIGNvbnN0IGNoYXJUZXh0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgNiwgcHJvZy5jb2RlQ2hhciwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgICAgZm9udFNpemU6ICcyNnB4JyxcbiAgICAgICAgICBjb2xvcjogJyMxYjE0MGQnLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcblxuICAgICAgY29udGFpbmVyLmFkZChbc2hhZG93LCBzaGVldCwgdG9wU3RyaXAsIGxvY2tUYWcsIGNoYXJUZXh0XSk7XG4gICAgICB0aGlzLnN0aWNreURlc2tOb3Rlcy5wdXNoKHsgaWQ6IHByb2cuaWQsIGNvbnRhaW5lciB9KTtcbiAgICB9KTtcblxuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICBjb25zdCBkZXNrWSA9IE1hdGgubWluKGggLSAzOCwgdGhpcy5iZ1RvU2NyZWVuKDAuNSwgMC44OSkueSk7XG4gICAgY29uc3QgcHJvcFNjYWxlQmFzZSA9IE1hdGgubWF4KDAuMjgsIE1hdGgubWluKDAuNTgsIE1hdGgubWluKHcgLyAxMjgwLCBoIC8gNzIwKSAqIDAuNTQpKTtcbiAgICB0aGlzLmxheW91dFN0aWNreURlc2tOb3Rlcyh3LCBoLCBkZXNrWSwgcHJvcFNjYWxlQmFzZSk7XG4gIH1cblxuICBwdWJsaWMgc2V0TXVzaWNQbGF5aW5nKGFjdGl2ZTogYm9vbGVhbiwgdHJhY2tMYWJlbD86IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMubXVzaWNBY3RpdmUgPSBhY3RpdmU7XG4gICAgaWYgKHRyYWNrTGFiZWwpIHtcbiAgICAgIHRoaXMucmFkaW9UcmFja0xhYmVsID0gdHJhY2tMYWJlbDtcbiAgICB9XG4gICAgaWYgKHRoaXMucmFkaW9MYWJlbCkge1xuICAgICAgdGhpcy5yYWRpb0xhYmVsLnNldFRleHQoYWN0aXZlID8gdGhpcy5yYWRpb1RyYWNrTGFiZWwgOiAnUmFkaW8gKE9mZiknKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0TW9kYWxPcGVuKG9wZW46IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLm1vZGFsT3BlbiA9IG9wZW47XG4gIH1cblxuICBwdWJsaWMgcmVzZXREb29yU3RhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5kb29yVW5sb2NrUHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMuZG9vclVubG9ja0dyYXBoaWNzPy5jbGVhcigpO1xuICAgIHRoaXMuY29uZmV0dGlQYXJ0aWNsZXMgPSBbXTtcbiAgICB0aGlzLmNvbmZldHRpR3JhcGhpY3M/LmNsZWFyKCk7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlckNlbGVicmF0aW9uQnVyc3Qob3JpZ2luWD86IG51bWJlciwgb3JpZ2luWT86IG51bWJlciwgY291bnQgPSA0NCk6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICBjb25zdCBveCA9IG9yaWdpblggPz8gdyAqIDAuNTtcbiAgICBjb25zdCBveSA9IG9yaWdpblkgPz8gaCAqIDAuNDU7XG4gICAgY29uc3QgY29sb3JzID0gWzB4ZmZlNTY2LCAweDNjZTg3YiwgMHhmZjdlYTgsIDB4NmZkMGZmLCAweGZmYjM0NywgMHhkNGE1ZmZdO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHNwZWVkID0gMTEwICsgTWF0aC5yYW5kb20oKSAqIDI5MDtcbiAgICAgIHRoaXMuY29uZmV0dGlQYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHg6IG94ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogNDAsXG4gICAgICAgIHk6IG95ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMzAsXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIHNwZWVkIC0gMTMwLFxuICAgICAgICB3OiA2ICsgTWF0aC5yYW5kb20oKSAqIDYsXG4gICAgICAgIGg6IDQgKyBNYXRoLnJhbmRvbSgpICogNSxcbiAgICAgICAgY29sb3I6IGNvbG9yc1tpICUgY29sb3JzLmxlbmd0aF0sXG4gICAgICAgIHJvdDogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgICB2cm90OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxMCxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMS4wNSArIE1hdGgucmFuZG9tKCkgKiAwLjY1LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHBsYXlEb29yVW5sb2NrQW5pbWF0aW9uKG9uQ29tcGxldGU6ICgpID0+IHZvaWQpOiB2b2lkIHtcbiAgICB0aGlzLmRvb3JVbmxvY2tQcm9ncmVzcyA9IDAuMDE7XG4gICAgdGhpcy5zZXRQb3dlck91dGFnZShmYWxzZSwgZmFsc2UpO1xuICAgIHRoaXMuc2V0TW9kYWxPcGVuKHRydWUpO1xuXG4gICAgLy8gQnJpZ2h0IGdyZWVuIGtleXBhZCBMRUQgKyBwdWxzaW5nIGhhbG9cbiAgICBpZiAodGhpcy5rZXlwYWRMZWQpIHtcbiAgICAgIHRoaXMua2V5cGFkTGVkLnNldEZpbGxTdHlsZSgweDNjZTg3YiwgMSk7XG4gICAgfVxuICAgIGlmICh0aGlzLmtleXBhZExlZEhhbG8pIHtcbiAgICAgIHRoaXMua2V5cGFkTGVkSGFsby5zZXRGaWxsU3R5bGUoMHgzY2U4N2IsIDAuNTUpO1xuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogdGhpcy5rZXlwYWRMZWRIYWxvLFxuICAgICAgICBzY2FsZTogMi4yLFxuICAgICAgICBhbHBoYTogMC4xNSxcbiAgICAgICAgZHVyYXRpb246IDQyMCxcbiAgICAgICAgeW95bzogdHJ1ZSxcbiAgICAgICAgcmVwZWF0OiAyLFxuICAgICAgfSk7XG4gICAgfVxuICAgIGlmICh0aGlzLmtleXBhZExhYmVsKSB7XG4gICAgICB0aGlzLmtleXBhZExhYmVsLnNldFRleHQoJ0FDQ0VTUyBHUkFOVEVEIScpO1xuICAgICAgdGhpcy5rZXlwYWRMYWJlbC5zZXRCYWNrZ3JvdW5kQ29sb3IoJ3JnYmEoMjAsIDE0NSwgNzIsIDAuOTgpJyk7XG4gICAgfVxuXG4gICAgLy8gU3VidGxlIG1lY2hhbmljYWwgbGF0Y2ggYnVtcFxuICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDEyMCwgMC4wMDI1KTtcblxuICAgIGNvbnN0IGRvb3JTdGF0ZSA9IHsgdDogMC4wMiB9O1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiBkb29yU3RhdGUsXG4gICAgICB0OiAxLFxuICAgICAgZHVyYXRpb246IDE0NTAsXG4gICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCcsXG4gICAgICBvblVwZGF0ZTogKCkgPT4ge1xuICAgICAgICB0aGlzLmRvb3JVbmxvY2tQcm9ncmVzcyA9IGRvb3JTdGF0ZS50O1xuICAgICAgfSxcbiAgICAgIG9uQ29tcGxldGU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5kb29yVW5sb2NrUHJvZ3Jlc3MgPSAxO1xuICAgICAgICBjb25zdCBkb29yQ2VudGVyID0gdGhpcy5iZ1RvU2NyZWVuKDAuOTIsIDAuNDgpO1xuICAgICAgICB0aGlzLnRyaWdnZXJDZWxlYnJhdGlvbkJ1cnN0KGRvb3JDZW50ZXIueCAtIDQwLCBkb29yQ2VudGVyLnksIDY1KTtcbiAgICAgICAgdGhpcy50aW1lLmRlbGF5ZWRDYWxsKDM4MCwgKCkgPT4ge1xuICAgICAgICAgIG9uQ29tcGxldGUoKTtcbiAgICAgICAgfSk7XG4gICAgICB9LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHNldFBvd2VyT3V0YWdlKGFjdGl2ZTogYm9vbGVhbiwgYW5pbWF0ZSA9IHRydWUpOiB2b2lkIHtcbiAgICB0aGlzLnBvd2VyT3V0YWdlID0gYWN0aXZlO1xuICAgIGlmICghdGhpcy5mbGFzaGxpZ2h0T3ZlcmxheSkgcmV0dXJuO1xuXG4gICAgaWYgKCFhY3RpdmUpIHtcbiAgICAgIHRoaXMuZmxhc2hsaWdodE92ZXJsYXkuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICB0aGlzLmJsYWNrb3V0Rmxhc2guc2V0QWxwaGEoMCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5mbGFzaGxpZ2h0T3ZlcmxheS5zZXRWaXNpYmxlKHRydWUpO1xuICAgIHRoaXMucmVuZGVyRmxhc2hsaWdodFRleHR1cmUodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuXG4gICAgaWYgKGFuaW1hdGUpIHtcbiAgICAgIHRoaXMudHdlZW5zLmtpbGxUd2VlbnNPZih0aGlzLmJsYWNrb3V0Rmxhc2gpO1xuICAgICAgdGhpcy5ibGFja291dEZsYXNoLnNldEFscGhhKDAuODUpO1xuICAgICAgdGhpcy50d2VlbnMuY2hhaW4oe1xuICAgICAgICB0YXJnZXRzOiB0aGlzLmJsYWNrb3V0Rmxhc2gsXG4gICAgICAgIHR3ZWVuczogW1xuICAgICAgICAgIHsgYWxwaGE6IDAuMTUsIGR1cmF0aW9uOiA3NSB9LFxuICAgICAgICAgIHsgYWxwaGE6IDAuOTIsIGR1cmF0aW9uOiA5NSB9LFxuICAgICAgICAgIHsgYWxwaGE6IDAuMjUsIGR1cmF0aW9uOiA4NSB9LFxuICAgICAgICAgIHsgYWxwaGE6IDAuODgsIGR1cmF0aW9uOiAxMTAgfSxcbiAgICAgICAgICB7IGFscGhhOiAwLCBkdXJhdGlvbjogMjQwIH0sXG4gICAgICAgIF0sXG4gICAgICB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5ibGFja291dEZsYXNoLnNldEFscGhhKDApO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyQ2hhbGtEdXN0KCk6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgxNzAsIDAuMDA0KTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM2OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZ2xlID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3Qgc3BlZWQgPSA0NSArIE1hdGgucmFuZG9tKCkgKiAxOTA7XG4gICAgICB0aGlzLmR1c3RQdWZmcy5wdXNoKHtcbiAgICAgICAgeDogdyAqIDAuNSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIHcgKiAwLjMyLFxuICAgICAgICB5OiBoICogMC40OCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIGggKiAwLjIyLFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BlZWQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmdsZSkgKiBzcGVlZCAtIDI1LFxuICAgICAgICByYWRpdXM6IDE0ICsgTWF0aC5yYW5kb20oKSAqIDM0LFxuICAgICAgICBhbHBoYTogMC43MiArIE1hdGgucmFuZG9tKCkgKiAwLjI0LFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjcgKyBNYXRoLnJhbmRvbSgpICogMC40NSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBnZXRGbGFzaGxpZ2h0UG9zaXRpb24oKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICByZXR1cm4geyB4OiBNYXRoLnJvdW5kKHRoaXMuc21vb3RoTGlnaHRYKSwgeTogTWF0aC5yb3VuZCh0aGlzLnNtb290aExpZ2h0WSkgfTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRG9vclVubG9ja092ZXJsYXkoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmRvb3JVbmxvY2tHcmFwaGljcykgcmV0dXJuO1xuICAgIHRoaXMuZG9vclVubG9ja0dyYXBoaWNzLmNsZWFyKCk7XG4gICAgY29uc3QgdCA9IHRoaXMuZG9vclVubG9ja1Byb2dyZXNzO1xuICAgIGlmICh0IDw9IDApIHJldHVybjtcblxuICAgIC8vIERvb3IgZnJhbWUgY29vcmRpbmF0ZXMgb24gY2xhc3Nyb29tX2JnLnBuZyAocmlnaHQgd2FsbClcbiAgICBjb25zdCB0b3BMID0gdGhpcy5iZ1RvU2NyZWVuKDAuODgyLCAwLjE0NSk7XG4gICAgY29uc3QgdG9wUiA9IHRoaXMuYmdUb1NjcmVlbigwLjk4NSwgMC4wOCk7XG4gICAgY29uc3QgYm90UiA9IHRoaXMuYmdUb1NjcmVlbigwLjk4NSwgMC45MzUpO1xuICAgIGNvbnN0IGJvdEwgPSB0aGlzLmJnVG9TY3JlZW4oMC44ODIsIDAuODY1KTtcblxuICAgIGNvbnN0IG9wZW5BbXQgPSBQaGFzZXIuTWF0aC5DbGFtcCgodCAtIDAuMTUpIC8gMC44NSwgMCwgMSk7XG5cbiAgICAvLyAxLiBMYXRjaCBzcGFyayBmbGFzaCByaWdodCBhdCB0aGUgZG9vciBoYW5kbGUgZHVyaW5nIGVhcmx5IHVubG9ja1xuICAgIGlmICh0IDwgMC40NSkge1xuICAgICAgY29uc3QgaGFuZGxlUG9zID0gdGhpcy5iZ1RvU2NyZWVuKDAuOTU1LCAwLjYwNSk7XG4gICAgICBjb25zdCBzcGFya0FscGhhID0gTWF0aC5zaW4oKHQgLyAwLjQ1KSAqIE1hdGguUEkpO1xuICAgICAgdGhpcy5kb29yVW5sb2NrR3JhcGhpY3MuZmlsbFN0eWxlKDB4N2RmZmIyLCBzcGFya0FscGhhICogMC44NSk7XG4gICAgICB0aGlzLmRvb3JVbmxvY2tHcmFwaGljcy5maWxsQ2lyY2xlKGhhbmRsZVBvcy54LCBoYW5kbGVQb3MueSwgMTIgKyB0ICogNDQpO1xuICAgICAgdGhpcy5kb29yVW5sb2NrR3JhcGhpY3MuZmlsbFN0eWxlKDB4ZmZmZmZmLCBzcGFya0FscGhhICogMC45NSk7XG4gICAgICB0aGlzLmRvb3JVbmxvY2tHcmFwaGljcy5maWxsQ2lyY2xlKGhhbmRsZVBvcy54LCBoYW5kbGVQb3MueSwgNiArIHQgKiAxNCk7XG4gICAgfVxuXG4gICAgaWYgKG9wZW5BbXQgPD0gMCkgcmV0dXJuO1xuXG4gICAgLy8gMi4gUmFkaWFudCBnb2xkZW4gaGFsbHdheSBsaWdodCBmaWxsaW5nIHRoZSBvcGVuZWQgZG9vcndheVxuICAgIGNvbnN0IHNsaXRYVG9wID0gUGhhc2VyLk1hdGguTGluZWFyKHRvcFIueCwgdG9wTC54LCBvcGVuQW10ICogMC43Mik7XG4gICAgY29uc3Qgc2xpdFhCb3QgPSBQaGFzZXIuTWF0aC5MaW5lYXIoYm90Ui54LCBib3RMLngsIG9wZW5BbXQgKiAwLjcyKTtcbiAgICBjb25zdCBzbGl0WVRvcCA9IFBoYXNlci5NYXRoLkxpbmVhcih0b3BSLnksIHRvcEwueSwgb3BlbkFtdCAqIDAuNzIpO1xuICAgIGNvbnN0IHNsaXRZQm90ID0gUGhhc2VyLk1hdGguTGluZWFyKGJvdFIueSwgYm90TC55LCBvcGVuQW10ICogMC43Mik7XG5cbiAgICB0aGlzLmRvb3JVbmxvY2tHcmFwaGljcy5maWxsU3R5bGUoMHhmZmY2Y2YsIE1hdGgubWluKDAuOTYsIG9wZW5BbXQgKiAxLjE1KSk7XG4gICAgdGhpcy5kb29yVW5sb2NrR3JhcGhpY3MuYmVnaW5QYXRoKCk7XG4gICAgdGhpcy5kb29yVW5sb2NrR3JhcGhpY3MubW92ZVRvKHNsaXRYVG9wLCBzbGl0WVRvcCk7XG4gICAgdGhpcy5kb29yVW5sb2NrR3JhcGhpY3MubGluZVRvKHRvcFIueCwgdG9wUi55KTtcbiAgICB0aGlzLmRvb3JVbmxvY2tHcmFwaGljcy5saW5lVG8oYm90Ui54LCBib3RSLnkpO1xuICAgIHRoaXMuZG9vclVubG9ja0dyYXBoaWNzLmxpbmVUbyhzbGl0WEJvdCwgc2xpdFlCb3QpO1xuICAgIHRoaXMuZG9vclVubG9ja0dyYXBoaWNzLmNsb3NlUGF0aCgpO1xuICAgIHRoaXMuZG9vclVubG9ja0dyYXBoaWNzLmZpbGxQYXRoKCk7XG5cbiAgICAvLyAzLiBXYXJtIHN1bmxpZ2h0IGJlYW0gc3RyZWFtaW5nIGRpYWdvbmFsbHkgYWNyb3NzIHRoZSBjbGFzc3Jvb21cbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgY29uc3QgYmVhbVJlYWNoWCA9IFBoYXNlci5NYXRoLkxpbmVhcih0b3BMLngsIHcgKiAwLjI4LCBvcGVuQW10KTtcbiAgICB0aGlzLmRvb3JVbmxvY2tHcmFwaGljcy5maWxsU3R5bGUoMHhmZmU5OWMsIG9wZW5BbXQgKiAwLjI0KTtcbiAgICB0aGlzLmRvb3JVbmxvY2tHcmFwaGljcy5iZWdpblBhdGgoKTtcbiAgICB0aGlzLmRvb3JVbmxvY2tHcmFwaGljcy5tb3ZlVG8oc2xpdFhUb3AsIHNsaXRZVG9wKTtcbiAgICB0aGlzLmRvb3JVbmxvY2tHcmFwaGljcy5saW5lVG8oYmVhbVJlYWNoWCwgaCAqIDAuMzQpO1xuICAgIHRoaXMuZG9vclVubG9ja0dyYXBoaWNzLmxpbmVUbyhiZWFtUmVhY2hYIC0gNjAsIGgpO1xuICAgIHRoaXMuZG9vclVubG9ja0dyYXBoaWNzLmxpbmVUbyhzbGl0WEJvdCwgc2xpdFlCb3QpO1xuICAgIHRoaXMuZG9vclVubG9ja0dyYXBoaWNzLmNsb3NlUGF0aCgpO1xuICAgIHRoaXMuZG9vclVubG9ja0dyYXBoaWNzLmZpbGxQYXRoKCk7XG5cbiAgICAvLyA0LiBJbm5lciBicmlnaHQgY29yZSBlZGdlIGFsb25nIHRoZSBvcGVuaW5nIGRvb3IgamFtYlxuICAgIHRoaXMuZG9vclVubG9ja0dyYXBoaWNzLmxpbmVTdHlsZSg0LCAweGZmZmZmZiwgb3BlbkFtdCAqIDAuOSk7XG4gICAgdGhpcy5kb29yVW5sb2NrR3JhcGhpY3MuYmVnaW5QYXRoKCk7XG4gICAgdGhpcy5kb29yVW5sb2NrR3JhcGhpY3MubW92ZVRvKHNsaXRYVG9wLCBzbGl0WVRvcCk7XG4gICAgdGhpcy5kb29yVW5sb2NrR3JhcGhpY3MubGluZVRvKHNsaXRYQm90LCBzbGl0WUJvdCk7XG4gICAgdGhpcy5kb29yVW5sb2NrR3JhcGhpY3Muc3Ryb2tlUGF0aCgpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMDUpO1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcblxuICAgIC8vIDEuIEFtYmllbnQgc3VubGl0IGR1c3QgbW90ZXNcbiAgICB0aGlzLmFtYmllbnRHcmFwaGljcy5jbGVhcigpO1xuICAgIGNvbnN0IG1vdGVDb2xvciA9IHRoaXMucG93ZXJPdXRhZ2UgPyAweGQ5ZThmZiA6IDB4ZmZmNGM0O1xuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLmFtYmllbnRNb3Rlcykge1xuICAgICAgbS54ICs9IG0udnggKiBkdDtcbiAgICAgIG0ueSArPSBtLnZ5ICogZHQ7XG4gICAgICBpZiAobS54ID4gdyArIDEwKSBtLnggPSAtMTA7XG4gICAgICBpZiAobS55IDwgLTEwKSBtLnkgPSBoICogMC44NTtcbiAgICAgIGlmIChtLnkgPiBoICogMC44OCkgbS55ID0gMDtcbiAgICAgIHRoaXMuYW1iaWVudEdyYXBoaWNzLmZpbGxTdHlsZShtb3RlQ29sb3IsIHRoaXMucG93ZXJPdXRhZ2UgPyBtLmFscGhhICogMC40NSA6IG0uYWxwaGEpO1xuICAgICAgdGhpcy5hbWJpZW50R3JhcGhpY3MuZmlsbENpcmNsZShtLngsIG0ueSwgbS5yKTtcbiAgICB9XG5cbiAgICAvLyAyLiBGbG9hdGluZyBtdXNpYyBub3RlcyBmcm9tIGRlc2sgcmFkaW8gd2hlbiBwbGF5aW5nXG4gICAgaWYgKHRoaXMubXVzaWNBY3RpdmUgJiYgIXRoaXMubW9kYWxPcGVuICYmIHRoaXMucmFkaW9TcHJpdGUpIHtcbiAgICAgIHRoaXMubm90ZVNwYXduVGltZXIgKz0gZHQ7XG4gICAgICBpZiAodGhpcy5ub3RlU3Bhd25UaW1lciA+PSAxLjM1KSB7XG4gICAgICAgIHRoaXMubm90ZVNwYXduVGltZXIgPSAwO1xuICAgICAgICBjb25zdCBzeW1ib2xzID0gWydcdTI2NkEnLCAnXHUyNjZCJywgJ1x1MjY2OSddO1xuICAgICAgICBjb25zdCBzeW0gPSBzeW1ib2xzW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIHN5bWJvbHMubGVuZ3RoKV07XG4gICAgICAgIGNvbnN0IG5vdGVUZXh0ID0gdGhpcy5hZGRcbiAgICAgICAgICAudGV4dCh0aGlzLnJhZGlvU3ByaXRlLnggKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAzMiwgdGhpcy5yYWRpb1Nwcml0ZS55IC0gMzgsIHN5bSwge1xuICAgICAgICAgICAgZm9udEZhbWlseTogJ1ZhcmVsYVJvdW5kLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICAgIGZvbnRTaXplOiAnMThweCcsXG4gICAgICAgICAgICBjb2xvcjogdGhpcy5wb3dlck91dGFnZSA/ICcjZmZlNzllJyA6ICcjM2UyYTE4JyxcbiAgICAgICAgICB9KVxuICAgICAgICAgIC5zZXREZXB0aCgyMylcbiAgICAgICAgICAuc2V0QWxwaGEoMC44NSk7XG4gICAgICAgIHRoaXMubXVzaWNOb3Rlcy5wdXNoKHtcbiAgICAgICAgICB0ZXh0OiBub3RlVGV4dCxcbiAgICAgICAgICB2eDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTgsXG4gICAgICAgICAgdnk6IC0yNiAtIE1hdGgucmFuZG9tKCkgKiAxNCxcbiAgICAgICAgICBsaWZlOiAwLFxuICAgICAgICAgIG1heExpZmU6IDEuNixcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMubXVzaWNOb3Rlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgbiA9IHRoaXMubXVzaWNOb3Rlc1tpXTtcbiAgICAgIG4ubGlmZSArPSBkdDtcbiAgICAgIG4udGV4dC54ICs9IG4udnggKiBkdDtcbiAgICAgIG4udGV4dC55ICs9IG4udnkgKiBkdDtcbiAgICAgIG4udGV4dC5zZXRBbHBoYShNYXRoLm1heCgwLCAxIC0gbi5saWZlIC8gbi5tYXhMaWZlKSk7XG4gICAgICBpZiAobi5saWZlID49IG4ubWF4TGlmZSkge1xuICAgICAgICBuLnRleHQuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLm11c2ljTm90ZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDMuIEtleXBhZCBMRUQgcHVsc2VcbiAgICB0aGlzLmxlZFB1bHNlVGltZSArPSBkdCAqIDQ7XG4gICAgaWYgKHRoaXMua2V5cGFkTGVkKSB7XG4gICAgICBjb25zdCBwdWxzZSA9IDAuNjggKyAwLjMyICogTWF0aC5zaW4odGhpcy5sZWRQdWxzZVRpbWUpO1xuICAgICAgdGhpcy5rZXlwYWRMZWQuc2V0QWxwaGEocHVsc2UpO1xuICAgIH1cblxuICAgIC8vIDNiLiBEb29yIHVubG9jayBnb2xkZW4gbGlnaHQgYmVhbVxuICAgIGlmICh0aGlzLmRvb3JVbmxvY2tQcm9ncmVzcyA+IDApIHtcbiAgICAgIHRoaXMucmVuZGVyRG9vclVubG9ja092ZXJsYXkoKTtcbiAgICB9XG5cbiAgICAvLyA0LiBDaGFsayBkdXN0IGNsb3VkIHB1ZmZzXG4gICAgdGhpcy5jaGFsa0R1c3RHcmFwaGljcy5jbGVhcigpO1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmR1c3RQdWZmcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMuZHVzdFB1ZmZzW2ldO1xuICAgICAgcC5saWZlICs9IGR0O1xuICAgICAgcC54ICs9IHAudnggKiBkdDtcbiAgICAgIHAueSArPSBwLnZ5ICogZHQ7XG4gICAgICBwLnZ4ICo9IDAuOTQ7XG4gICAgICBwLnZ5ICo9IDAuOTQ7XG4gICAgICBwLnJhZGl1cyArPSAyNiAqIGR0O1xuICAgICAgY29uc3QgcmF0aW8gPSAxIC0gcC5saWZlIC8gcC5tYXhMaWZlO1xuICAgICAgaWYgKHJhdGlvIDw9IDApIHtcbiAgICAgICAgdGhpcy5kdXN0UHVmZnMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIHRoaXMuY2hhbGtEdXN0R3JhcGhpY3MuZmlsbFN0eWxlKDB4ZjdmNWViLCBwLmFscGhhICogcmF0aW8pO1xuICAgICAgdGhpcy5jaGFsa0R1c3RHcmFwaGljcy5maWxsQ2lyY2xlKHAueCwgcC55LCBwLnJhZGl1cyk7XG4gICAgfVxuXG4gICAgLy8gNGIuIENlbGVicmF0aW9uIGNvbmZldHRpIHBhcnRpY2xlc1xuICAgIGlmICh0aGlzLmNvbmZldHRpR3JhcGhpY3MpIHtcbiAgICAgIHRoaXMuY29uZmV0dGlHcmFwaGljcy5jbGVhcigpO1xuICAgICAgZm9yIChsZXQgaSA9IHRoaXMuY29uZmV0dGlQYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgICAgY29uc3QgYyA9IHRoaXMuY29uZmV0dGlQYXJ0aWNsZXNbaV07XG4gICAgICAgIGMubGlmZSArPSBkdDtcbiAgICAgICAgYy52eSArPSAzNjAgKiBkdDtcbiAgICAgICAgYy52eCAqPSAwLjk4NTtcbiAgICAgICAgYy54ICs9IGMudnggKiBkdDtcbiAgICAgICAgYy55ICs9IGMudnkgKiBkdDtcbiAgICAgICAgYy5yb3QgKz0gYy52cm90ICogZHQ7XG4gICAgICAgIGNvbnN0IHJhdGlvID0gMSAtIGMubGlmZSAvIGMubWF4TGlmZTtcbiAgICAgICAgaWYgKHJhdGlvIDw9IDApIHtcbiAgICAgICAgICB0aGlzLmNvbmZldHRpUGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmNvbmZldHRpR3JhcGhpY3MuZmlsbFN0eWxlKGMuY29sb3IsIE1hdGgubWluKDEsIHJhdGlvICogMS40KSk7XG4gICAgICAgIHRoaXMuY29uZmV0dGlHcmFwaGljcy5maWxsUmVjdChjLnggLSBjLncgKiAwLjUsIGMueSAtIGMuaCAqIDAuNSwgYy53LCBjLmgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDUuIER5bmFtaWMgRmxhc2hsaWdodCBCZWFtIGR1cmluZyBQb3dlciBPdXRhZ2VcbiAgICBpZiAodGhpcy5wb3dlck91dGFnZSAmJiB0aGlzLmZsYXNobGlnaHRPdmVybGF5LnZpc2libGUgJiYgdGhpcy5mbGFzaGxpZ2h0Q2FudmFzVGV4KSB7XG4gICAgICB0aGlzLnNtb290aExpZ2h0WCArPSAodGhpcy5wb2ludGVyWCAtIHRoaXMuc21vb3RoTGlnaHRYKSAqIE1hdGgubWluKDEsIGR0ICogMTQpO1xuICAgICAgdGhpcy5zbW9vdGhMaWdodFkgKz0gKHRoaXMucG9pbnRlclkgLSB0aGlzLnNtb290aExpZ2h0WSkgKiBNYXRoLm1pbigxLCBkdCAqIDE0KTtcbiAgICAgIHRoaXMucmVuZGVyRmxhc2hsaWdodFRleHR1cmUodywgaCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJGbGFzaGxpZ2h0VGV4dHVyZSh2aWV3VzogbnVtYmVyLCB2aWV3SDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgdGV4ID0gdGhpcy5mbGFzaGxpZ2h0Q2FudmFzVGV4O1xuICAgIGlmICghdGV4KSByZXR1cm47XG4gICAgY29uc3QgY3R4ID0gdGV4LmdldENvbnRleHQoKTtcbiAgICBjb25zdCBjdyA9IHRleC53aWR0aDtcbiAgICBjb25zdCBjaCA9IHRleC5oZWlnaHQ7XG5cbiAgICBjdHguY2xlYXJSZWN0KDAsIDAsIGN3LCBjaCk7XG4gICAgY3R4Lmdsb2JhbENvbXBvc2l0ZU9wZXJhdGlvbiA9ICdzb3VyY2Utb3Zlcic7XG4gICAgLy8gTW9vZHkgZGFyay1yb29tIHZlaWwgKHNsaWdodGx5IHNvZnRlbmVkIHNvIHNpbGhvdWV0dGVzIHJlbWFpbiBzdWJ0bHkgbGVnaWJsZSlcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNywgMTEsIDI0LCAwLjg0KSc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIGN3LCBjaCk7XG5cbiAgICBjb25zdCBseCA9ICh0aGlzLnNtb290aExpZ2h0WCAvIE1hdGgubWF4KDEsIHZpZXdXKSkgKiBjdztcbiAgICBjb25zdCBseSA9ICh0aGlzLnNtb290aExpZ2h0WSAvIE1hdGgubWF4KDEsIHZpZXdIKSkgKiBjaDtcbiAgICAvLyBOb3RpY2VhYmx5IGxhcmdlciBmbGFzaGxpZ2h0IGJlYW0gc28gY2hhbGtib2FyZCAmIGRlc2sgc3RheSBlYXN5IHRvIHJlYWRcbiAgICBjb25zdCBvdXRlclJhZGl1cyA9IE1hdGgubWF4KDE4NSwgTWF0aC5taW4oY3csIGNoKSAqIDAuNjgpO1xuXG4gICAgLy8gQ3V0IG91dCBhIHdpZGUsIGJyaWdodCByYWRpYWwgYmVhbVxuICAgIGN0eC5nbG9iYWxDb21wb3NpdGVPcGVyYXRpb24gPSAnZGVzdGluYXRpb24tb3V0JztcbiAgICBjb25zdCBob2xlR3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChseCwgbHksIG91dGVyUmFkaXVzICogMC4yNCwgbHgsIGx5LCBvdXRlclJhZGl1cyk7XG4gICAgaG9sZUdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDAsIDAsIDAsIDEpJyk7XG4gICAgaG9sZUdyYWQuYWRkQ29sb3JTdG9wKDAuNjgsICdyZ2JhKDAsIDAsIDAsIDAuOTYpJyk7XG4gICAgaG9sZUdyYWQuYWRkQ29sb3JTdG9wKDAuODgsICdyZ2JhKDAsIDAsIDAsIDAuNDUpJyk7XG4gICAgaG9sZUdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDAsIDAsIDAsIDApJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGhvbGVHcmFkO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGx4LCBseSwgb3V0ZXJSYWRpdXMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gQnJpZ2h0ZXIgd2FybSBoYWxvZ2VuIGZsYXNobGlnaHQgZ2xvdyBpbnNpZGUgdGhlIGJlYW1cbiAgICBjdHguZ2xvYmFsQ29tcG9zaXRlT3BlcmF0aW9uID0gJ3NvdXJjZS1vdmVyJztcbiAgICBjb25zdCB3YXJtR3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChseCwgbHksIDYsIGx4LCBseSwgb3V0ZXJSYWRpdXMgKiAwLjk1KTtcbiAgICB3YXJtR3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMjU1LCAyNTAsIDIyNCwgMC4yMiknKTtcbiAgICB3YXJtR3JhZC5hZGRDb2xvclN0b3AoMC41NSwgJ3JnYmEoMjU1LCAyMzYsIDE3OCwgMC4wOSknKTtcbiAgICB3YXJtR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjU1LCAyMjQsIDE1MCwgMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gd2FybUdyYWQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMobHgsIGx5LCBvdXRlclJhZGl1cyAqIDAuOTUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgdGV4LnJlZnJlc2goKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IFNhdmVSZWNvcmQgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU1RPUkFHRV9LRVkgPSAnYWxnZWJyYV9sYWJfZXNjYXBlX3YxJztcbmNvbnN0IG1lbW9yeVN0b3JlID0gbmV3IE1hcDxzdHJpbmcsIHN0cmluZz4oKTtcblxuYXN5bmMgZnVuY3Rpb24gc2FmZUdldChrZXk6IHN0cmluZyk6IFByb21pc2U8c3RyaW5nIHwgbnVsbD4ge1xuICB0cnkge1xuICAgIGNvbnN0IHBmID0gd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2U7XG4gICAgaWYgKHBmPy5nZXRJdGVtKSB7XG4gICAgICBjb25zdCByZXN1bHQgPSBhd2FpdCBQcm9taXNlLnJhY2UoW1xuICAgICAgICBQcm9taXNlLnJlc29sdmUocGYuZ2V0SXRlbShrZXkpKSxcbiAgICAgICAgbmV3IFByb21pc2U8bnVsbD4oKHJlc29sdmUpID0+IHNldFRpbWVvdXQoKCkgPT4gcmVzb2x2ZShudWxsKSwgNjAwKSksXG4gICAgICBdKTtcbiAgICAgIGlmICh0eXBlb2YgcmVzdWx0ID09PSAnc3RyaW5nJykgcmV0dXJuIHJlc3VsdDtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBwbGF0Zm9ybSBzdG9yYWdlIGVycm9yc1xuICB9XG5cbiAgdHJ5IHtcbiAgICByZXR1cm4gd2luZG93LmxvY2FsU3RvcmFnZS5nZXRJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBtZW1vcnlTdG9yZS5nZXQoa2V5KSA/PyBudWxsO1xuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHNhZmVTZXQoa2V5OiBzdHJpbmcsIHZhbHVlOiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgbWVtb3J5U3RvcmUuc2V0KGtleSwgdmFsdWUpO1xuICB0cnkge1xuICAgIGNvbnN0IHBmID0gd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2U7XG4gICAgaWYgKHBmPy5zZXRJdGVtKSB7XG4gICAgICBhd2FpdCBQcm9taXNlLnJlc29sdmUocGYuc2V0SXRlbShrZXksIHZhbHVlKSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrXG4gIH1cblxuICB0cnkge1xuICAgIHdpbmRvdy5sb2NhbFN0b3JhZ2Uuc2V0SXRlbShrZXksIHZhbHVlKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSW4tbWVtb3J5IHN0b3JlIGFscmVhZHkgdXBkYXRlZFxuICB9XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU2F2ZVJlY29yZCgpOiBQcm9taXNlPFNhdmVSZWNvcmQ+IHtcbiAgY29uc3QgcmF3ID0gYXdhaXQgc2FmZUdldChTVE9SQUdFX0tFWSk7XG4gIGlmICghcmF3KSB7XG4gICAgcmV0dXJuIHsgYmVzdFRpbWVSZW1haW5pbmc6IDAsIGJlc3RIb25vclN0YXJzOiAwLCBlc2NhcGVzQ291bnQ6IDAgfTtcbiAgfVxuICB0cnkge1xuICAgIGNvbnN0IHBhcnNlZCA9IEpTT04ucGFyc2UocmF3KSBhcyBQYXJ0aWFsPFNhdmVSZWNvcmQ+O1xuICAgIHJldHVybiB7XG4gICAgICBiZXN0VGltZVJlbWFpbmluZzogdHlwZW9mIHBhcnNlZC5iZXN0VGltZVJlbWFpbmluZyA9PT0gJ251bWJlcicgPyBwYXJzZWQuYmVzdFRpbWVSZW1haW5pbmcgOiAwLFxuICAgICAgYmVzdEhvbm9yU3RhcnM6IHR5cGVvZiBwYXJzZWQuYmVzdEhvbm9yU3RhcnMgPT09ICdudW1iZXInID8gcGFyc2VkLmJlc3RIb25vclN0YXJzIDogMCxcbiAgICAgIGVzY2FwZXNDb3VudDogdHlwZW9mIHBhcnNlZC5lc2NhcGVzQ291bnQgPT09ICdudW1iZXInID8gcGFyc2VkLmVzY2FwZXNDb3VudCA6IDAsXG4gICAgfTtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIHsgYmVzdFRpbWVSZW1haW5pbmc6IDAsIGJlc3RIb25vclN0YXJzOiAwLCBlc2NhcGVzQ291bnQ6IDAgfTtcbiAgfVxufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZUVzY2FwZVJlY29yZCh0aW1lUmVtYWluaW5nOiBudW1iZXIsIGhvbm9yU3RhcnM6IG51bWJlcik6IFByb21pc2U8U2F2ZVJlY29yZD4ge1xuICBjb25zdCBwcmV2ID0gYXdhaXQgbG9hZFNhdmVSZWNvcmQoKTtcbiAgY29uc3QgbmV4dDogU2F2ZVJlY29yZCA9IHtcbiAgICBiZXN0VGltZVJlbWFpbmluZzogTWF0aC5tYXgocHJldi5iZXN0VGltZVJlbWFpbmluZywgTWF0aC5yb3VuZCh0aW1lUmVtYWluaW5nKSksXG4gICAgYmVzdEhvbm9yU3RhcnM6IE1hdGgubWF4KHByZXYuYmVzdEhvbm9yU3RhcnMsIGhvbm9yU3RhcnMpLFxuICAgIGVzY2FwZXNDb3VudDogcHJldi5lc2NhcGVzQ291bnQgKyAxLFxuICB9O1xuICBhd2FpdCBzYWZlU2V0KFNUT1JBR0VfS0VZLCBKU09OLnN0cmluZ2lmeShuZXh0KSk7XG4gIHJldHVybiBuZXh0O1xufVxuIiwgImltcG9ydCB7IENoYWxsZW5nZURlZmluaXRpb24gfSBmcm9tICcuL3R5cGVzJztcblxuaW50ZXJmYWNlIFJ1blZhcmlhbnQge1xuICBjaGFsbGVuZ2VzOiBDaGFsbGVuZ2VEZWZpbml0aW9uW107XG59XG5cbmNvbnN0IFNUSUNLWV9DT0xPUlMgPSBbXG4gICcjRkZFNTY2JywgLy8gc3VubnkgeWVsbG93XG4gICcjRkY5RkIyJywgLy8gcGFzdGVsIHBpbmtcbiAgJyM5QUU1QjUnLCAvLyBtaW50IGdyZWVuXG4gICcjOEZEM0ZFJywgLy8gc2t5IGJsdWVcbiAgJyNGRkM2ODAnLCAvLyB3YXJtIHBlYWNoXG4gICcjRDRCM0ZGJywgLy8gc29mdCBsYXZlbmRlclxuXTtcblxuY29uc3QgVkFSSUFOVFM6IFJ1blZhcmlhbnRbXSA9IFtcbiAge1xuICAgIGNoYWxsZW5nZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6IDEsXG4gICAgICAgIHNob3J0VGl0bGU6ICdWb2NhYnVsYXJ5JyxcbiAgICAgICAgZnVsbFRpdGxlOiAnTG9jayAxOiBBbGdlYnJhIFZvY2FidWxhcnknLFxuICAgICAgICBzb2xUYWc6ICdTT0wgNi5QRkEuM2EnLFxuICAgICAgICBib2FyZFByZXZpZXc6ICc0eCArIDcnLFxuICAgICAgICBjb2RlQ2hhcjogJzQnLFxuICAgICAgICBzdGlja3lDb2xvcjogU1RJQ0tZX0NPTE9SU1swXSxcbiAgICAgICAgcXVlc3Rpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAga2luZDogJ3ZvY2FiJyxcbiAgICAgICAgICAgIGV4cHJlc3Npb246ICc0eCArIDcnLFxuICAgICAgICAgICAgcHJvbXB0OiAnTWF0Y2ggZWFjaCBwYXJ0IG9mIHRoZSBhbGdlYnJhaWMgZXhwcmVzc2lvbiB0byBpdHMgdm9jYWJ1bGFyeSB0ZXJtLicsXG4gICAgICAgICAgICBjaGlwczogWyd4JywgJzQnLCAnNycsICc0eCArIDcnXSxcbiAgICAgICAgICAgIGFuc3dlcnM6IHtcbiAgICAgICAgICAgICAgdmFyaWFibGU6ICd4JyxcbiAgICAgICAgICAgICAgY29lZmZpY2llbnQ6ICc0JyxcbiAgICAgICAgICAgICAgY29uc3RhbnQ6ICc3JyxcbiAgICAgICAgICAgICAgZXhwcmVzc2lvbjogJzR4ICsgNycsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAgaGludDogJ0EgdmFyaWFibGUgaXMgdGhlIGxldHRlciwgYSBjb2VmZmljaWVudCBtdWx0aXBsaWVzIHRoZSB2YXJpYWJsZSwgdGhlIGNvbnN0YW50IHRlcm0gaGFzIG5vIHZhcmlhYmxlLCBhbmQgdGhlIHdob2xlIHBocmFzZSBpcyB0aGUgZXhwcmVzc2lvbi4nLFxuICAgICAgICAgICAgcmV2ZWFsQW5zd2VyOiAnVmFyaWFibGU6IHggXHUyMDIyIENvZWZmaWNpZW50OiA0IFx1MjAyMiBDb25zdGFudCBUZXJtOiA3IFx1MjAyMiBFeHByZXNzaW9uOiA0eCArIDcuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGtpbmQ6ICd0eXBlaW4nLFxuICAgICAgICAgICAgcHJvbXB0OiAnVHlwZSB0aGUgQ09FRkZJQ0lFTlQgaW4gdGhlIGV4cHJlc3Npb24gc2hvd24gYmVsb3cuJyxcbiAgICAgICAgICAgIGRpc3BsYXlNYXRoOiAnOXkgKyAyJyxcbiAgICAgICAgICAgIGlucHV0UHJlZml4OiAnQ29lZmZpY2llbnQgPScsXG4gICAgICAgICAgICBwbGFjZWhvbGRlcjogJ2UuZy4gNScsXG4gICAgICAgICAgICBpbnB1dE1vZGU6ICdudW1lcmljJyxcbiAgICAgICAgICAgIGFjY2VwdGVkQW5zd2VyczogWyc5JywgJys5J10sXG4gICAgICAgICAgICBoaW50OiAnVGhlIGNvZWZmaWNpZW50IGlzIHRoZSBudW1iZXIgbXVsdGlwbGllZCBkaXJlY3RseSBpbiBmcm9udCBvZiB0aGUgdmFyaWFibGUuJyxcbiAgICAgICAgICAgIHJldmVhbEFuc3dlcjogJ0Fuc3dlcjogOSBcdTIwMTQgQmVjYXVzZSA5IGlzIHRoZSBudW1iZXIgbXVsdGlwbHlpbmcgdGhlIHZhcmlhYmxlIHkuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGtpbmQ6ICd0eXBlaW4nLFxuICAgICAgICAgICAgcHJvbXB0OiAnVHlwZSB0aGUgVkFSSUFCTEUgaW4gdGhlIGFsZ2VicmFpYyBleHByZXNzaW9uIHNob3duIGJlbG93LicsXG4gICAgICAgICAgICBkaXNwbGF5TWF0aDogJzVtICsgMTEnLFxuICAgICAgICAgICAgaW5wdXRQcmVmaXg6ICdWYXJpYWJsZSA9JyxcbiAgICAgICAgICAgIHBsYWNlaG9sZGVyOiAnbGV0dGVyJyxcbiAgICAgICAgICAgIGlucHV0TW9kZTogJ3RleHQnLFxuICAgICAgICAgICAgYWNjZXB0ZWRBbnN3ZXJzOiBbJ20nXSxcbiAgICAgICAgICAgIGhpbnQ6ICdMb29rIGZvciB0aGUgbGV0dGVyIHRoYXQgcmVwcmVzZW50cyBhbiB1bmtub3duIHZhbHVlLicsXG4gICAgICAgICAgICByZXZlYWxBbnN3ZXI6ICdBbnN3ZXI6IG0gXHUyMDE0IFRoZSBsZXR0ZXIgbSBpcyB0aGUgdmFyaWFibGUgaW4gNW0gKyAxMS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGJvbnVzVHJpdmlhOiB7XG4gICAgICAgICAgcXVlc3Rpb246ICdUaGUgd29yZCBcImFsZ2VicmFcIiBjb21lcyBmcm9tIHRoZSA5dGgtY2VudHVyeSBBcmFiaWMgYm9vayB0aXRsZSBcImFsLWphYnJcIi4gV2hhdCBkb2VzIFwiYWwtamFiclwiIG1lYW4/JyxcbiAgICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgICB7IGlkOiAndDFfYScsIHRleHQ6ICdSZXVuaW9uIG9mIGJyb2tlbiBwYXJ0cycgfSxcbiAgICAgICAgICAgIHsgaWQ6ICd0MV9iJywgdGV4dDogJ0NvdW50aW5nIHN0YXJzIGF0IG5pZ2h0JyB9LFxuICAgICAgICAgICAgeyBpZDogJ3QxX2MnLCB0ZXh0OiAnU2VjcmV0IGdlb21ldHJ5IGNvZGUnIH0sXG4gICAgICAgICAgXSxcbiAgICAgICAgICBjb3JyZWN0T3B0aW9uSWQ6ICd0MV9hJyxcbiAgICAgICAgICBmdW5GYWN0OiAnTWF0aGVtYXRpY2lhbiBBbC1LaHdhcml6bWkgd3JvdGUgXCJhbC1qYWJyXCIgYXJvdW5kIDgyMCBDRVx1MjAxNHRoZSB3b3JkIGxpdGVyYWxseSBtZWFucyByZXN0b3Jpbmcgb3IgYmFsYW5jaW5nIGJyb2tlbiBwYXJ0cywganVzdCBsaWtlIGJhbGFuY2luZyBhbiBlcXVhdGlvbiEnLFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6IDIsXG4gICAgICAgIHNob3J0VGl0bGU6ICdBbGdlYnJhIFRpbGVzJyxcbiAgICAgICAgZnVsbFRpdGxlOiAnTG9jayAyOiBBbGdlYnJhIFRpbGUgTW9kZWwnLFxuICAgICAgICBzb2xUYWc6ICdTT0wgNi5QRkEuM2InLFxuICAgICAgICBib2FyZFByZXZpZXc6ICcyeCArIDMgPSA5JyxcbiAgICAgICAgY29kZUNoYXI6ICdBJyxcbiAgICAgICAgc3RpY2t5Q29sb3I6IFNUSUNLWV9DT0xPUlNbMV0sXG4gICAgICAgIHF1ZXN0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGtpbmQ6ICd0aWxlcycsXG4gICAgICAgICAgICBlcXVhdGlvbjogJzJ4ICsgMyA9IDknLFxuICAgICAgICAgICAgcHJvbXB0OiAnQ2hvb3NlIHRoZSBBbGdlYnJhIFRpbGUgYmFsYW5jZSBtYXQgdGhhdCBtb2RlbHMgdGhlIGVxdWF0aW9uIDJ4ICsgMyA9IDkuJyxcbiAgICAgICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAgICAge1xuICAgICAgICAgICAgICAgIGlkOiAnb3B0X2EnLFxuICAgICAgICAgICAgICAgIGxhYmVsOiAnTW9kZWwgQScsXG4gICAgICAgICAgICAgICAgbGVmdDogeyBwb3NYOiAyLCBuZWdYOiAwLCBwb3NPbmU6IDMsIG5lZ09uZTogMCB9LFxuICAgICAgICAgICAgICAgIHJpZ2h0OiB7IHBvc1g6IDAsIG5lZ1g6IDAsIHBvc09uZTogOSwgbmVnT25lOiAwIH0sXG4gICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICBpZDogJ29wdF9iJyxcbiAgICAgICAgICAgICAgICBsYWJlbDogJ01vZGVsIEInLFxuICAgICAgICAgICAgICAgIGxlZnQ6IHsgcG9zWDogMywgbmVnWDogMCwgcG9zT25lOiAyLCBuZWdPbmU6IDAgfSxcbiAgICAgICAgICAgICAgICByaWdodDogeyBwb3NYOiAwLCBuZWdYOiAwLCBwb3NPbmU6IDksIG5lZ09uZTogMCB9LFxuICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgaWQ6ICdvcHRfYycsXG4gICAgICAgICAgICAgICAgbGFiZWw6ICdNb2RlbCBDJyxcbiAgICAgICAgICAgICAgICBsZWZ0OiB7IHBvc1g6IDIsIG5lZ1g6IDAsIHBvc09uZTogMCwgbmVnT25lOiAzIH0sXG4gICAgICAgICAgICAgICAgcmlnaHQ6IHsgcG9zWDogMCwgbmVnWDogMCwgcG9zT25lOiA5LCBuZWdPbmU6IDAgfSxcbiAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAge1xuICAgICAgICAgICAgICAgIGlkOiAnb3B0X2QnLFxuICAgICAgICAgICAgICAgIGxhYmVsOiAnTW9kZWwgRCcsXG4gICAgICAgICAgICAgICAgbGVmdDogeyBwb3NYOiAyLCBuZWdYOiAwLCBwb3NPbmU6IDMsIG5lZ09uZTogMCB9LFxuICAgICAgICAgICAgICAgIHJpZ2h0OiB7IHBvc1g6IDAsIG5lZ1g6IDAsIHBvc09uZTogNiwgbmVnT25lOiAwIH0sXG4gICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICBdLFxuICAgICAgICAgICAgY29ycmVjdE9wdGlvbklkOiAnb3B0X2EnLFxuICAgICAgICAgICAgaGludDogJ0NvdW50IHRoZSBncmVlbiAreCBiYXJzIGFuZCB5ZWxsb3cgKzEgc3F1YXJlcyBvbiB0aGUgbGVmdCBzaWRlLCBhbmQgbWFrZSBzdXJlIHRoZSByaWdodCBzaWRlIG1hdGNoZXMgdGhlIHRvdGFsIHBvc2l0aXZlIHVuaXQgc3F1YXJlcy4nLFxuICAgICAgICAgICAgcmV2ZWFsQW5zd2VyOiAnQW5zd2VyOiBNb2RlbCBBIFx1MjAxNCBJdCBoYXMgMiBncmVlbiAreCBiYXJzIGFuZCAzIHllbGxvdyArMSBzcXVhcmVzIG9uIHRoZSBsZWZ0LCBiYWxhbmNlZCB3aXRoIDkgeWVsbG93ICsxIHNxdWFyZXMgb24gdGhlIHJpZ2h0LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBraW5kOiAndHlwZWluJyxcbiAgICAgICAgICAgIHByb21wdDogJ0EgYmFsYW5jZSBtYXQgc2hvd3MgMyBncmVlbiAreCBiYXJzIG9uIHRoZSBsZWZ0IGFuZCAxMiB5ZWxsb3cgKzEgc3F1YXJlcyBvbiB0aGUgcmlnaHQuIFR5cGUgdGhlIHZhbHVlIG9mIHghJyxcbiAgICAgICAgICAgIGRpc3BsYXlNYXRoOiAnM3ggPSAxMicsXG4gICAgICAgICAgICBpbnB1dFByZWZpeDogJ3ggPScsXG4gICAgICAgICAgICBwbGFjZWhvbGRlcjogJz8nLFxuICAgICAgICAgICAgaW5wdXRNb2RlOiAnbnVtZXJpYycsXG4gICAgICAgICAgICBhY2NlcHRlZEFuc3dlcnM6IFsnNCcsICcrNCddLFxuICAgICAgICAgICAgaGludDogJ1NoYXJlIHRoZSAxMiB1bml0IHNxdWFyZXMgZXF1YWxseSBhbW9uZyB0aGUgMyBncmVlbiAreCBiYXJzLicsXG4gICAgICAgICAgICByZXZlYWxBbnN3ZXI6ICdBbnN3ZXI6IHggPSA0IFx1MjAxNCBEaXZpZGluZyAxMiB1bml0IHNxdWFyZXMgaW50byAzIGVxdWFsIGdyb3VwcyBnaXZlcyA0IHBlciB4IGJhci4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAga2luZDogJ21jcScsXG4gICAgICAgICAgICBwcm9tcHQ6ICdZb3UgaGF2ZSAxIGdyZWVuICt4IGJhciBhbmQgNCB5ZWxsb3cgKzEgc3F1YXJlcyBiYWxhbmNlZCB3aXRoIDEwIHllbGxvdyArMSBzcXVhcmVzLiBXaGF0IHNob3VsZCB5b3UgcmVtb3ZlIGZyb20gQk9USCBzaWRlcyB0byBpc29sYXRlIHg/JyxcbiAgICAgICAgICAgIGRpc3BsYXlNYXRoOiAneCArIDQgPSAxMCcsXG4gICAgICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgICAgIHsgaWQ6ICdxMl9hJywgdGV4dDogJ1JlbW92ZSA0IHllbGxvdyArMSBzcXVhcmVzIGZyb20gYm90aCBzaWRlcycgfSxcbiAgICAgICAgICAgICAgeyBpZDogJ3EyX2InLCB0ZXh0OiAnQWRkIDQgeWVsbG93ICsxIHNxdWFyZXMgdG8gYm90aCBzaWRlcycgfSxcbiAgICAgICAgICAgICAgeyBpZDogJ3EyX2MnLCB0ZXh0OiAnUmVtb3ZlIDEwIHllbGxvdyArMSBzcXVhcmVzIGZyb20gdGhlIGxlZnQgb25seScgfSxcbiAgICAgICAgICAgICAgeyBpZDogJ3EyX2QnLCB0ZXh0OiAnUmVtb3ZlIHRoZSBncmVlbiAreCBiYXIgZnJvbSB0aGUgbGVmdCcgfSxcbiAgICAgICAgICAgIF0sXG4gICAgICAgICAgICBjb3JyZWN0T3B0aW9uSWQ6ICdxMl9hJyxcbiAgICAgICAgICAgIGhpbnQ6ICdUbyBrZWVwIHRoZSBzY2FsZSBiYWxhbmNlZCBhbmQgZ2V0IHggYWxvbmUsIHVuZG8gdGhlICs0IHRpbGVzIG9uIGJvdGggc2lkZXMuJyxcbiAgICAgICAgICAgIHJldmVhbEFuc3dlcjogJ0Fuc3dlcjogUmVtb3ZlIDQgeWVsbG93ICsxIHNxdWFyZXMgZnJvbSBib3RoIHNpZGVzIFx1MjAxNCBUaGF0IGxlYXZlcyB4IGFsb25lIG9uIHRoZSBsZWZ0IGFuZCA2IHNxdWFyZXMgb24gdGhlIHJpZ2h0LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgYm9udXNUcml2aWE6IHtcbiAgICAgICAgICBxdWVzdGlvbjogJ1doeSBkaWQgbWF0aGVtYXRpY2lhbiBSb2JlcnQgUmVjb3JkZSBpbnZlbnQgdGhlIGVxdWFscyBzaWduIFwiPVwiIGluIDE1NTcgdXNpbmcgdHdvIHBhcmFsbGVsIGxpbmVzPycsXG4gICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgeyBpZDogJ3QyX2EnLCB0ZXh0OiAnQmVjYXVzZSBubyB0d28gdGhpbmdzIGNhbiBiZSBtb3JlIGVxdWFsJyB9LFxuICAgICAgICAgICAgeyBpZDogJ3QyX2InLCB0ZXh0OiAnQmVjYXVzZSB0aGV5IGxvb2tlZCBsaWtlIHRyYWluIHRyYWNrcycgfSxcbiAgICAgICAgICAgIHsgaWQ6ICd0Ml9jJywgdGV4dDogJ0JlY2F1c2UgaGlzIHF1aWxsIGhhZCB0d28gdGlwcycgfSxcbiAgICAgICAgICBdLFxuICAgICAgICAgIGNvcnJlY3RPcHRpb25JZDogJ3QyX2EnLFxuICAgICAgICAgIGZ1bkZhY3Q6ICdSZWNvcmRlIHdyb3RlIHRoYXQgaGUgY2hvc2UgdHdpbiBwYXJhbGxlbCBsaW5lcyBvZiB0aGUgZXhhY3Qgc2FtZSBsZW5ndGggXCJiZWNhdXNlIG5vIHR3byB0aGluZ3MgY2FuIGJlIG1vcmUgZXF1YWxcIiBcdTIwMTQgYW5kIGhlIHdhcyB0aXJlZCBvZiB3cml0aW5nIG91dCBcImlzIGVxdWFsIHRvXCIhJyxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAzLFxuICAgICAgICBzaG9ydFRpdGxlOiAnU29sdmUgSXQnLFxuICAgICAgICBmdWxsVGl0bGU6ICdMb2NrIDM6IE9uZS1TdGVwIEVxdWF0aW9uJyxcbiAgICAgICAgc29sVGFnOiAnU09MIDYuUEZBLjNjJyxcbiAgICAgICAgYm9hcmRQcmV2aWV3OiAneCArIDggPSAxNScsXG4gICAgICAgIGNvZGVDaGFyOiAnNycsXG4gICAgICAgIHN0aWNreUNvbG9yOiBTVElDS1lfQ09MT1JTWzJdLFxuICAgICAgICBxdWVzdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBraW5kOiAnb25lc3RlcCcsXG4gICAgICAgICAgICBzdG9yeTogJ01heWEgc2NvcmVkIHggcG9pbnRzIGluIHRoZSBmaXJzdCBoYWxmIG9mIHRoZSBiYXNrZXRiYWxsIGdhbWUgYW5kIDggcG9pbnRzIGluIHRoZSBzZWNvbmQgaGFsZiBmb3IgMTUgcG9pbnRzIHRvdGFsLicsXG4gICAgICAgICAgICBlcXVhdGlvbjogJ3ggKyA4ID0gMTUnLFxuICAgICAgICAgICAgdmFyaWFibGU6ICd4JyxcbiAgICAgICAgICAgIGFuc3dlcjogNyxcbiAgICAgICAgICAgIHF1aWNrQ2hvaWNlczogWzUsIDcsIDksIDIzXSxcbiAgICAgICAgICAgIGhpbnQ6ICdVc2UgdGhlIGludmVyc2Ugb3BlcmF0aW9uOiBzdWJ0cmFjdCA4IGZyb20gYm90aCBzaWRlcyBvZiB0aGUgZXF1YXRpb24gdG8gaXNvbGF0ZSB4LicsXG4gICAgICAgICAgICByZXZlYWxBbnN3ZXI6ICdBbnN3ZXI6IHggPSA3IFx1MjAxNCBTdWJ0cmFjdCA4IGZyb20gYm90aCBzaWRlczogMTUgLSA4ID0gNy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAga2luZDogJ3R5cGVpbicsXG4gICAgICAgICAgICBwcm9tcHQ6ICdTb2x2ZSB0aGlzIG9uZS1zdGVwIGVxdWF0aW9uIGFuZCB0eXBlIHRoZSB2YWx1ZSBvZiBtLicsXG4gICAgICAgICAgICBkaXNwbGF5TWF0aDogJ20gLSA5ID0gMTQnLFxuICAgICAgICAgICAgaW5wdXRQcmVmaXg6ICdtID0nLFxuICAgICAgICAgICAgcGxhY2Vob2xkZXI6ICc/JyxcbiAgICAgICAgICAgIGlucHV0TW9kZTogJ251bWVyaWMnLFxuICAgICAgICAgICAgYWNjZXB0ZWRBbnN3ZXJzOiBbJzIzJywgJysyMyddLFxuICAgICAgICAgICAgaGludDogJ1doYXQgaXMgdGhlIG9wcG9zaXRlIChpbnZlcnNlKSBvZiBzdWJ0cmFjdGluZyA5PyBBcHBseSBpdCB0byBib3RoIHNpZGVzIScsXG4gICAgICAgICAgICByZXZlYWxBbnN3ZXI6ICdBbnN3ZXI6IG0gPSAyMyBcdTIwMTQgQWRkIDkgdG8gYm90aCBzaWRlczogMTQgKyA5ID0gMjMuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGtpbmQ6ICd0eXBlaW4nLFxuICAgICAgICAgICAgcHJvbXB0OiAnU29sdmUgZm9yIGsgYnkgdHlwaW5nIHlvdXIgYW5zd2VyIGJlbG93LicsXG4gICAgICAgICAgICBkaXNwbGF5TWF0aDogJzRrID0gMzYnLFxuICAgICAgICAgICAgaW5wdXRQcmVmaXg6ICdrID0nLFxuICAgICAgICAgICAgcGxhY2Vob2xkZXI6ICc/JyxcbiAgICAgICAgICAgIGlucHV0TW9kZTogJ251bWVyaWMnLFxuICAgICAgICAgICAgYWNjZXB0ZWRBbnN3ZXJzOiBbJzknLCAnKzknXSxcbiAgICAgICAgICAgIGhpbnQ6ICdTaW5jZSBrIGlzIG11bHRpcGxpZWQgYnkgNCwgZGl2aWRlIGJvdGggc2lkZXMgYnkgNC4nLFxuICAgICAgICAgICAgcmV2ZWFsQW5zd2VyOiAnQW5zd2VyOiBrID0gOSBcdTIwMTQgRGl2aWRlIGJvdGggc2lkZXMgYnkgNDogMzYgXHUwMEY3IDQgPSA5LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgYm9udXNUcml2aWE6IHtcbiAgICAgICAgICBxdWVzdGlvbjogJ1plcm8gd2Fzblx1MjAxOXQgYWx3YXlzIHRyZWF0ZWQgYXMgYSByZWFsIG51bWJlciEgV2hpY2ggYW5jaWVudCBjaXZpbGl6YXRpb24gZmlyc3QgZGV2ZWxvcGVkIHJ1bGVzIGZvciBhcml0aG1ldGljIHdpdGggemVybz8nLFxuICAgICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAgIHsgaWQ6ICd0M19hJywgdGV4dDogJ0FuY2llbnQgSW5kaWEnIH0sXG4gICAgICAgICAgICB7IGlkOiAndDNfYicsIHRleHQ6ICdBbmNpZW50IFJvbWUnIH0sXG4gICAgICAgICAgICB7IGlkOiAndDNfYycsIHRleHQ6ICdNZWRpZXZhbCBWaWtpbmdzJyB9LFxuICAgICAgICAgIF0sXG4gICAgICAgICAgY29ycmVjdE9wdGlvbklkOiAndDNfYScsXG4gICAgICAgICAgZnVuRmFjdDogJ0luZGlhbiBtYXRoZW1hdGljaWFuIEJyYWhtYWd1cHRhIHdyb3RlIHRoZSBmaXJzdCBmb3JtYWwgcnVsZXMgZm9yIGFkZGluZywgc3VidHJhY3RpbmcsIGFuZCBtdWx0aXBseWluZyB3aXRoIHplcm8gaW4gNjI4IENFIScsXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogNCxcbiAgICAgICAgc2hvcnRUaXRsZTogJ1Nwb3QgTWlzdGFrZScsXG4gICAgICAgIGZ1bGxUaXRsZTogJ0xvY2sgNDogU3BvdCB0aGUgTWlzdGFrZScsXG4gICAgICAgIHNvbFRhZzogJ1NPTCA2LlBGQS4zZCcsXG4gICAgICAgIGJvYXJkUHJldmlldzogJ3ggKyA2ID0gMTQgPycsXG4gICAgICAgIGNvZGVDaGFyOiAnTCcsXG4gICAgICAgIHN0aWNreUNvbG9yOiBTVElDS1lfQ09MT1JTWzNdLFxuICAgICAgICBxdWVzdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBraW5kOiAnbWlzdGFrZScsXG4gICAgICAgICAgICBlcXVhdGlvbjogJ3ggKyA2ID0gMTQnLFxuICAgICAgICAgICAgc3R1ZGVudE5hbWU6ICdKb3JkYW4nLFxuICAgICAgICAgICAgc3RlcHM6IFtcbiAgICAgICAgICAgICAgeyBzdGVwTnVtYmVyOiAxLCBsYWJlbDogJ1N0ZXAgMScsIG1hdGg6ICd4ICsgNiA9IDE0JyB9LFxuICAgICAgICAgICAgICB7IHN0ZXBOdW1iZXI6IDIsIGxhYmVsOiAnU3RlcCAyJywgbWF0aDogJ3ggKyA2ICsgNiA9IDE0ICsgNicgfSxcbiAgICAgICAgICAgICAgeyBzdGVwTnVtYmVyOiAzLCBsYWJlbDogJ1N0ZXAgMycsIG1hdGg6ICd4ID0gMjAnIH0sXG4gICAgICAgICAgICBdLFxuICAgICAgICAgICAgd3JvbmdTdGVwTnVtYmVyOiAyLFxuICAgICAgICAgICAgZXhwbGFuYXRpb25zOiBbXG4gICAgICAgICAgICAgIHsgaWQ6ICdleHBfMScsIHRleHQ6ICdBZGRlZCA2IHRvIGJvdGggc2lkZXMgaW5zdGVhZCBvZiBzdWJ0cmFjdGluZyA2IGZyb20gYm90aCBzaWRlcy4nIH0sXG4gICAgICAgICAgICAgIHsgaWQ6ICdleHBfMicsIHRleHQ6ICdNdWx0aXBsaWVkIGJ5IDYgaW5zdGVhZCBvZiBkaXZpZGluZyBieSA2LicgfSxcbiAgICAgICAgICAgICAgeyBpZDogJ2V4cF8zJywgdGV4dDogJ09ubHkgY2hhbmdlZCB0aGUgbGVmdCBzaWRlIGFuZCBmb3Jnb3QgdGhlIHJpZ2h0IHNpZGUuJyB9LFxuICAgICAgICAgICAgXSxcbiAgICAgICAgICAgIGNvcnJlY3RFeHBsYW5hdGlvbklkOiAnZXhwXzEnLFxuICAgICAgICAgICAgaGludDogJ0xvb2sgY2xvc2VseSBhdCBTdGVwIDI6IHRvIHVuZG8gXCIrIDZcIiwgY2hlY2sgd2hldGhlciBKb3JkYW4gdXNlZCB0aGUgaW52ZXJzZSBvcGVyYXRpb24uJyxcbiAgICAgICAgICAgIHJldmVhbEFuc3dlcjogJ0Fuc3dlcjogU3RlcCAyIFx1MjAxNCBKb3JkYW4gYWRkZWQgNiB0byBib3RoIHNpZGVzIGluc3RlYWQgb2Ygc3VidHJhY3RpbmcgNiBmcm9tIGJvdGggc2lkZXMuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGtpbmQ6ICd0eXBlaW4nLFxuICAgICAgICAgICAgcHJvbXB0OiAnTm93IGZpeCBKb3JkYW5cdTIwMTlzIHdvcmshIFR5cGUgdGhlIFRSVUUgc29sdXRpb24gdG8gdGhlIGVxdWF0aW9uLicsXG4gICAgICAgICAgICBkaXNwbGF5TWF0aDogJ3ggKyA2ID0gMTQnLFxuICAgICAgICAgICAgaW5wdXRQcmVmaXg6ICd4ID0nLFxuICAgICAgICAgICAgcGxhY2Vob2xkZXI6ICc/JyxcbiAgICAgICAgICAgIGlucHV0TW9kZTogJ251bWVyaWMnLFxuICAgICAgICAgICAgYWNjZXB0ZWRBbnN3ZXJzOiBbJzgnLCAnKzgnXSxcbiAgICAgICAgICAgIGhpbnQ6ICdTdWJ0cmFjdCA2IGZyb20gYm90aCBzaWRlcyBvZiB0aGUgb3JpZ2luYWwgZXF1YXRpb24uJyxcbiAgICAgICAgICAgIHJldmVhbEFuc3dlcjogJ0Fuc3dlcjogeCA9IDggXHUyMDE0IFN1YnRyYWN0aW5nIDYgZnJvbSBib3RoIHNpZGVzIGdpdmVzIDE0IC0gNiA9IDguJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGtpbmQ6ICdtY3EnLFxuICAgICAgICAgICAgcHJvbXB0OiAnVGF5bG9yIHNvbHZlZCB4IC0gNSA9IDExIGFuZCBnb3QgeCA9IDYuIFdoYXQgbWlzdGFrZSBkaWQgVGF5bG9yIG1ha2U/JyxcbiAgICAgICAgICAgIGRpc3BsYXlNYXRoOiAneCAtIDUgPSAxMSAgXHUyMTkyICB4ID0gNiA/JyxcbiAgICAgICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAgICAgeyBpZDogJ3E0X2EnLCB0ZXh0OiAnU3VidHJhY3RlZCA1IGZyb20gMTEgaW5zdGVhZCBvZiBhZGRpbmcgNSB0byBib3RoIHNpZGVzJyB9LFxuICAgICAgICAgICAgICB7IGlkOiAncTRfYicsIHRleHQ6ICdNdWx0aXBsaWVkIDExIGJ5IDUgaW5zdGVhZCBvZiBkaXZpZGluZycgfSxcbiAgICAgICAgICAgICAgeyBpZDogJ3E0X2MnLCB0ZXh0OiAnTm8gbWlzdGFrZSBcdTIwMTQgNiBtaW51cyA1IGVxdWFscyAxMScgfSxcbiAgICAgICAgICAgICAgeyBpZDogJ3E0X2QnLCB0ZXh0OiAnQWRkZWQgMTEgdG8gYm90aCBzaWRlcycgfSxcbiAgICAgICAgICAgIF0sXG4gICAgICAgICAgICBjb3JyZWN0T3B0aW9uSWQ6ICdxNF9hJyxcbiAgICAgICAgICAgIGhpbnQ6ICdQbHVnIHggPSA2IGJhY2sgaW50byB4IC0gNSA9IDExLiBXaGF0IG9wZXJhdGlvbiBhY3R1YWxseSB1bmRvZXMgXCItIDVcIj8nLFxuICAgICAgICAgICAgcmV2ZWFsQW5zd2VyOiAnQW5zd2VyOiBTdWJ0cmFjdGVkIDUgZnJvbSAxMSBpbnN0ZWFkIG9mIGFkZGluZyA1IFx1MjAxNCBUaGUgcmVhbCBzb2x1dGlvbiBpcyB4ID0gMTYuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICBib251c1RyaXZpYToge1xuICAgICAgICAgIHF1ZXN0aW9uOiAnV2hhdCBpcyB0aGUgT05MWSBudW1iZXIgaW4gdGhlIEVuZ2xpc2ggbGFuZ3VhZ2Ugd2hvc2UgbGV0dGVycyBhcmUgc3BlbGxlZCBpbiBhbHBoYWJldGljYWwgb3JkZXI/JyxcbiAgICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgICB7IGlkOiAndDRfYScsIHRleHQ6ICdGb3J0eScgfSxcbiAgICAgICAgICAgIHsgaWQ6ICd0NF9iJywgdGV4dDogJ0VpZ2h0JyB9LFxuICAgICAgICAgICAgeyBpZDogJ3Q0X2MnLCB0ZXh0OiAnVHdlbHZlJyB9LFxuICAgICAgICAgIF0sXG4gICAgICAgICAgY29ycmVjdE9wdGlvbklkOiAndDRfYScsXG4gICAgICAgICAgZnVuRmFjdDogJ0YtTy1SLVQtWSBnb2VzIHN0cmFpZ2h0IGluIGFscGhhYmV0aWNhbCBvcmRlciEgQW5kIFwiT05FXCIgaXMgdGhlIG9ubHkgbnVtYmVyIHNwZWxsZWQgaW4gcmV2ZXJzZSBhbHBoYWJldGljYWwgb3JkZXIhJyxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiA1LFxuICAgICAgICBzaG9ydFRpdGxlOiAnTnVtYmVyIExpbmUnLFxuICAgICAgICBmdWxsVGl0bGU6ICdMb2NrIDU6IEluZXF1YWxpdHkgR3JhcGgnLFxuICAgICAgICBzb2xUYWc6ICdTT0wgNi5QRkEuNGEnLFxuICAgICAgICBib2FyZFByZXZpZXc6ICdcdTIxOTBcdTIwMTRcdTI1Q0ZcdTI1MDFcdTI1MDFcdTI1MDFcdTIxOTInLFxuICAgICAgICBjb2RlQ2hhcjogJzInLFxuICAgICAgICBzdGlja3lDb2xvcjogU1RJQ0tZX0NPTE9SU1s0XSxcbiAgICAgICAgcXVlc3Rpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAga2luZDogJ251bWJlcmxpbmUnLFxuICAgICAgICAgICAgbWluOiAtNixcbiAgICAgICAgICAgIG1heDogNixcbiAgICAgICAgICAgIGJvdW5kYXJ5OiAtMixcbiAgICAgICAgICAgIGNsb3NlZENpcmNsZTogdHJ1ZSxcbiAgICAgICAgICAgIGRpcmVjdGlvbjogJ3JpZ2h0JyxcbiAgICAgICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAgICAgeyBpZDogJ25sX2EnLCB0ZXh0OiAneCBcdTIyNjUgLTInIH0sXG4gICAgICAgICAgICAgIHsgaWQ6ICdubF9iJywgdGV4dDogJ3ggPiAtMicgfSxcbiAgICAgICAgICAgICAgeyBpZDogJ25sX2MnLCB0ZXh0OiAneCBcdTIyNjQgLTInIH0sXG4gICAgICAgICAgICAgIHsgaWQ6ICdubF9kJywgdGV4dDogJ3ggPCAtMicgfSxcbiAgICAgICAgICAgIF0sXG4gICAgICAgICAgICBjb3JyZWN0T3B0aW9uSWQ6ICdubF9hJyxcbiAgICAgICAgICAgIGhpbnQ6ICdDaGVjayB3aGV0aGVyIHRoZSBjaXJjbGUgaXMgc29saWQgKGluY2x1ZGVzIHRoZSBib3VuZGFyeSkgb3Igb3BlbiwgYW5kIHdoaWNoIGRpcmVjdGlvbiB0aGUgc2hhZGVkIGFycm93IHBvaW50cy4nLFxuICAgICAgICAgICAgcmV2ZWFsQW5zd2VyOiAnQW5zd2VyOiB4IFx1MjI2NSAtMiBcdTIwMTQgU29saWQgY2lyY2xlIG1lYW5zIFwib3IgZXF1YWwgdG9cIiwgYW5kIHRoZSBhcnJvdyBwb2ludGluZyByaWdodCBtZWFucyBcImdyZWF0ZXIgdGhhblwiLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBraW5kOiAnbWNxJyxcbiAgICAgICAgICAgIHByb21wdDogJ1doZW4gZ3JhcGhpbmcgeCA+IDUgb24gYSBudW1iZXIgbGluZSwgd2hpY2ggY2lyY2xlIGFuZCBhcnJvdyBzaG91bGQgeW91IGRyYXc/JyxcbiAgICAgICAgICAgIGRpc3BsYXlNYXRoOiAneCA+IDUnLFxuICAgICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgICB7IGlkOiAncTVfYScsIHRleHQ6ICdPcGVuIGNpcmNsZSBhdCA1LCBhcnJvdyBwb2ludGluZyByaWdodCcgfSxcbiAgICAgICAgICAgICAgeyBpZDogJ3E1X2InLCB0ZXh0OiAnQ2xvc2VkIGNpcmNsZSBhdCA1LCBhcnJvdyBwb2ludGluZyByaWdodCcgfSxcbiAgICAgICAgICAgICAgeyBpZDogJ3E1X2MnLCB0ZXh0OiAnT3BlbiBjaXJjbGUgYXQgNSwgYXJyb3cgcG9pbnRpbmcgbGVmdCcgfSxcbiAgICAgICAgICAgICAgeyBpZDogJ3E1X2QnLCB0ZXh0OiAnQ2xvc2VkIGNpcmNsZSBhdCA1LCBhcnJvdyBwb2ludGluZyBsZWZ0JyB9LFxuICAgICAgICAgICAgXSxcbiAgICAgICAgICAgIGNvcnJlY3RPcHRpb25JZDogJ3E1X2EnLFxuICAgICAgICAgICAgaGludDogJ05vdGljZSB0aGVyZSBpcyBOTyBcIm9yIGVxdWFsIHRvXCIgYmFyIHVuZGVyIFwiPlwiLCBhbmQgZ3JlYXRlciBudW1iZXJzIHNpdCB0byB0aGUgcmlnaHQuJyxcbiAgICAgICAgICAgIHJldmVhbEFuc3dlcjogJ0Fuc3dlcjogT3BlbiBjaXJjbGUgYXQgNSwgYXJyb3cgcG9pbnRpbmcgcmlnaHQgXHUyMDE0IDUgaXMgbm90IGluY2x1ZGVkLCBhbmQgbnVtYmVycyBncmVhdGVyIHRoYW4gNSBhcmUgdG8gdGhlIHJpZ2h0LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBraW5kOiAndHlwZWluJyxcbiAgICAgICAgICAgIHByb21wdDogJ1R5cGUgQU5ZIG51bWJlciB0aGF0IHNhdGlzZmllcyB0aGUgaW5lcXVhbGl0eSBiZWxvdyEnLFxuICAgICAgICAgICAgZGlzcGxheU1hdGg6ICd4IFx1MjI2NSAtMicsXG4gICAgICAgICAgICBpbnB1dFByZWZpeDogJ3ggPScsXG4gICAgICAgICAgICBwbGFjZWhvbGRlcjogJ2FueSB2YWxpZCAjJyxcbiAgICAgICAgICAgIGlucHV0TW9kZTogJ251bWVyaWMnLFxuICAgICAgICAgICAgaW5lcXVhbGl0eVJ1bGU6IHsgb3A6ICc+PScsIGJvdW5kYXJ5OiAtMiB9LFxuICAgICAgICAgICAgaGludDogJ1BpY2sgLTIgaXRzZWxmIG9yIGFueSBudW1iZXIgdG8gdGhlIHJpZ2h0IG9mIC0yIG9uIHRoZSBudW1iZXIgbGluZS4nLFxuICAgICAgICAgICAgcmV2ZWFsQW5zd2VyOiAnRXhhbXBsZSBBbnN3ZXJzOiAtMiwgMCwgMSwgNSwgb3IgYW55IG51bWJlciBncmVhdGVyIHRoYW4gb3IgZXF1YWwgdG8gLTIhJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICBib251c1RyaXZpYToge1xuICAgICAgICAgIHF1ZXN0aW9uOiAnVGhlIFwiPFwiIGFuZCBcIj5cIiBzeW1ib2xzIHdlcmUgZmlyc3QgcHJpbnRlZCBpbiAxNjMxLiBIb3cgbWFueSBudW1iZXJzIGFyZSBpbiB0aGUgc29sdXRpb24gc2V0IG9mIHggPiAwPycsXG4gICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgeyBpZDogJ3Q1X2EnLCB0ZXh0OiAnSW5maW5pdGVseSBtYW55IScgfSxcbiAgICAgICAgICAgIHsgaWQ6ICd0NV9iJywgdGV4dDogJ0V4YWN0bHkgMTAwJyB9LFxuICAgICAgICAgICAgeyBpZDogJ3Q1X2MnLCB0ZXh0OiAnT25seSA5JyB9LFxuICAgICAgICAgIF0sXG4gICAgICAgICAgY29ycmVjdE9wdGlvbklkOiAndDVfYScsXG4gICAgICAgICAgZnVuRmFjdDogJ0FuIGluZXF1YWxpdHkgYXJyb3cgZ29lcyBvbiBmb3JldmVyISBFdmVuIGJldHdlZW4gMCBhbmQgMSBhbG9uZSwgdGhlcmUgYXJlIGluZmluaXRlbHkgbWFueSBkZWNpbWFscyBhbmQgZnJhY3Rpb25zIScsXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogNixcbiAgICAgICAgc2hvcnRUaXRsZTogJ1NvbHV0aW9uIFNldCcsXG4gICAgICAgIGZ1bGxUaXRsZTogJ0xvY2sgNjogU29sdXRpb24gU2V0JyxcbiAgICAgICAgc29sVGFnOiAnU09MIDYuUEZBLjRlJyxcbiAgICAgICAgYm9hcmRQcmV2aWV3OiAneCA+IDInLFxuICAgICAgICBjb2RlQ2hhcjogJzknLFxuICAgICAgICBzdGlja3lDb2xvcjogU1RJQ0tZX0NPTE9SU1s1XSxcbiAgICAgICAgcXVlc3Rpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAga2luZDogJ3NvbHV0aW9uc2V0JyxcbiAgICAgICAgICAgIGluZXF1YWxpdHk6ICd4ID4gMicsXG4gICAgICAgICAgICBwcm9tcHQ6ICdTZWxlY3QgRVZFUlkgbnVtYmVyIGluIHRoZSBzZXQgYmVsb3cgdGhhdCBtYWtlcyB0aGUgaW5lcXVhbGl0eSB4ID4gMiB0cnVlLicsXG4gICAgICAgICAgICBjYW5kaWRhdGVzOiBbLTMsIDAsIDIsIDUsIDddLFxuICAgICAgICAgICAgY29ycmVjdFZhbHVlczogWzUsIDddLFxuICAgICAgICAgICAgaGludDogJ1Rlc3QgZWFjaCBudW1iZXIgYnkgc3Vic3RpdHV0aW5nIGl0IGZvciB4LiBSZW1lbWJlcjogYSBudW1iZXIgaXMgTk9UIHN0cmljdGx5IGdyZWF0ZXIgdGhhbiBpdHNlbGYhJyxcbiAgICAgICAgICAgIHJldmVhbEFuc3dlcjogJ0Fuc3dlcjogNSBhbmQgNyBcdTIwMTQgT25seSA1IGFuZCA3IGFyZSBzdHJpY3RseSBncmVhdGVyIHRoYW4gMiAoMiA+IDIgaXMgZmFsc2UpLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBraW5kOiAndHlwZWluJyxcbiAgICAgICAgICAgIHByb21wdDogJ1R5cGUgQU5ZIHdob2xlIG51bWJlciB0aGF0IG1ha2VzIHRoZSBpbmVxdWFsaXR5IHggPiAyIHRydWUhJyxcbiAgICAgICAgICAgIGRpc3BsYXlNYXRoOiAneCA+IDInLFxuICAgICAgICAgICAgaW5wdXRQcmVmaXg6ICd4ID0nLFxuICAgICAgICAgICAgcGxhY2Vob2xkZXI6ICdlLmcuIDEwJyxcbiAgICAgICAgICAgIGlucHV0TW9kZTogJ251bWVyaWMnLFxuICAgICAgICAgICAgaW5lcXVhbGl0eVJ1bGU6IHsgb3A6ICc+JywgYm91bmRhcnk6IDIsIGludGVnZXJPbmx5OiB0cnVlIH0sXG4gICAgICAgICAgICBoaW50OiAnVGhpbmsgb2YgYW55IHdob2xlIG51bWJlciBiaWdnZXIgdGhhbiAyIChyZW1lbWJlciwgMiBpdHNlbGYgaXMgbm90IGdyZWF0ZXIgdGhhbiAyKS4nLFxuICAgICAgICAgICAgcmV2ZWFsQW5zd2VyOiAnRXhhbXBsZSBBbnN3ZXJzOiAzLCA0LCA1LCAxMCBcdTIwMTQgQW55IHdob2xlIG51bWJlciBsYXJnZXIgdGhhbiAyIHdvcmtzIScsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBraW5kOiAndHlwZWluJyxcbiAgICAgICAgICAgIHByb21wdDogJ1R5cGUgdGhlIFNNQUxMRVNUIHdob2xlIG51bWJlciB0aGF0IG1ha2VzIHRoZSBpbmVxdWFsaXR5IGJlbG93IHRydWUuJyxcbiAgICAgICAgICAgIGRpc3BsYXlNYXRoOiAneCA+IDcnLFxuICAgICAgICAgICAgaW5wdXRQcmVmaXg6ICdTbWFsbGVzdCB4ID0nLFxuICAgICAgICAgICAgcGxhY2Vob2xkZXI6ICc/JyxcbiAgICAgICAgICAgIGlucHV0TW9kZTogJ251bWVyaWMnLFxuICAgICAgICAgICAgYWNjZXB0ZWRBbnN3ZXJzOiBbJzgnLCAnKzgnXSxcbiAgICAgICAgICAgIGhpbnQ6ICc3IGlzIG5vdCBzdHJpY3RseSBncmVhdGVyIHRoYW4gNywgc28gc3RlcCB1cCB0byB0aGUgdmVyeSBuZXh0IHdob2xlIG51bWJlciEnLFxuICAgICAgICAgICAgcmV2ZWFsQW5zd2VyOiAnQW5zd2VyOiA4IFx1MjAxNCBCZWNhdXNlIDcgPiA3IGlzIGZhbHNlLCA4IGlzIHRoZSBzbWFsbGVzdCB3aG9sZSBudW1iZXIgZ3JlYXRlciB0aGFuIDcuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICBib251c1RyaXZpYToge1xuICAgICAgICAgIHF1ZXN0aW9uOiAnV2hpY2ggZmFtb3VzIG1hdGggc3ltYm9sIGxvb2tzIGxpa2UgYSBzaWRld2F5cyBmaWd1cmUtZWlnaHQgYW5kIHJlcHJlc2VudHMgYSB2YWx1ZSB3aXRob3V0IGFueSBlbmQ/JyxcbiAgICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgICB7IGlkOiAndDZfYScsIHRleHQ6ICdcdTIyMUUgKEluZmluaXR5KScgfSxcbiAgICAgICAgICAgIHsgaWQ6ICd0Nl9iJywgdGV4dDogJ1x1MDNDMCAoUGkpJyB9LFxuICAgICAgICAgICAgeyBpZDogJ3Q2X2MnLCB0ZXh0OiAnXHUyMjExIChTaWdtYSknIH0sXG4gICAgICAgICAgXSxcbiAgICAgICAgICBjb3JyZWN0T3B0aW9uSWQ6ICd0Nl9hJyxcbiAgICAgICAgICBmdW5GYWN0OiAnRW5nbGlzaCBtYXRoZW1hdGljaWFuIEpvaG4gV2FsbGlzIGludHJvZHVjZWQgdGhlIFx1MjIxRSBzeW1ib2wgaW4gMTY1NVx1MjAxNGl0cyBsb29waW5nIGN1cnZlIGhhcyBubyBiZWdpbm5pbmcgYW5kIG5vIGVuZCEnLFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgY2hhbGxlbmdlczogW1xuICAgICAge1xuICAgICAgICBpZDogMSxcbiAgICAgICAgc2hvcnRUaXRsZTogJ1ZvY2FidWxhcnknLFxuICAgICAgICBmdWxsVGl0bGU6ICdMb2NrIDE6IEFsZ2VicmEgVm9jYWJ1bGFyeScsXG4gICAgICAgIHNvbFRhZzogJ1NPTCA2LlBGQS4zYScsXG4gICAgICAgIGJvYXJkUHJldmlldzogJzZuICsgNScsXG4gICAgICAgIGNvZGVDaGFyOiAnNicsXG4gICAgICAgIHN0aWNreUNvbG9yOiBTVElDS1lfQ09MT1JTWzBdLFxuICAgICAgICBxdWVzdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBraW5kOiAndm9jYWInLFxuICAgICAgICAgICAgZXhwcmVzc2lvbjogJzZuICsgNScsXG4gICAgICAgICAgICBwcm9tcHQ6ICdNYXRjaCBlYWNoIHBhcnQgb2YgdGhlIGFsZ2VicmFpYyBleHByZXNzaW9uIHRvIGl0cyB2b2NhYnVsYXJ5IHRlcm0uJyxcbiAgICAgICAgICAgIGNoaXBzOiBbJ24nLCAnNicsICc1JywgJzZuICsgNSddLFxuICAgICAgICAgICAgYW5zd2Vyczoge1xuICAgICAgICAgICAgICB2YXJpYWJsZTogJ24nLFxuICAgICAgICAgICAgICBjb2VmZmljaWVudDogJzYnLFxuICAgICAgICAgICAgICBjb25zdGFudDogJzUnLFxuICAgICAgICAgICAgICBleHByZXNzaW9uOiAnNm4gKyA1JyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICBoaW50OiAnQSB2YXJpYWJsZSBpcyB0aGUgbGV0dGVyLCB0aGUgY29lZmZpY2llbnQgbXVsdGlwbGllcyB0aGF0IGxldHRlciwgdGhlIGNvbnN0YW50IHRlcm0gc3RhbmRzIGFsb25lIHdpdGhvdXQgYSBsZXR0ZXIsIGFuZCB0aGUgZnVsbCBwaHJhc2UgaXMgdGhlIGV4cHJlc3Npb24uJyxcbiAgICAgICAgICAgIHJldmVhbEFuc3dlcjogJ1ZhcmlhYmxlOiBuIFx1MjAyMiBDb2VmZmljaWVudDogNiBcdTIwMjIgQ29uc3RhbnQgVGVybTogNSBcdTIwMjIgRXhwcmVzc2lvbjogNm4gKyA1LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBraW5kOiAndHlwZWluJyxcbiAgICAgICAgICAgIHByb21wdDogJ1R5cGUgdGhlIENPTlNUQU5UIFRFUk0gaW4gdGhlIGV4cHJlc3Npb24gc2hvd24gYmVsb3cuJyxcbiAgICAgICAgICAgIGRpc3BsYXlNYXRoOiAnN2sgKyAxMicsXG4gICAgICAgICAgICBpbnB1dFByZWZpeDogJ0NvbnN0YW50ID0nLFxuICAgICAgICAgICAgcGxhY2Vob2xkZXI6ICc/JyxcbiAgICAgICAgICAgIGlucHV0TW9kZTogJ251bWVyaWMnLFxuICAgICAgICAgICAgYWNjZXB0ZWRBbnN3ZXJzOiBbJzEyJywgJysxMiddLFxuICAgICAgICAgICAgaGludDogJ1RoZSBjb25zdGFudCB0ZXJtIGlzIHRoZSBudW1iZXIgYWxsIGJ5IGl0c2VsZiB3aXRoIG5vIHZhcmlhYmxlIGF0dGFjaGVkLicsXG4gICAgICAgICAgICByZXZlYWxBbnN3ZXI6ICdBbnN3ZXI6IDEyIFx1MjAxNCBCZWNhdXNlIDEyIGhhcyBubyB2YXJpYWJsZSBhdHRhY2hlZCB0byBpdC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAga2luZDogJ3R5cGVpbicsXG4gICAgICAgICAgICBwcm9tcHQ6ICdUeXBlIHRoZSBDT0VGRklDSUVOVCBpbiB0aGUgZXhwcmVzc2lvbiBzaG93biBiZWxvdy4nLFxuICAgICAgICAgICAgZGlzcGxheU1hdGg6ICc4cCArIDQnLFxuICAgICAgICAgICAgaW5wdXRQcmVmaXg6ICdDb2VmZmljaWVudCA9JyxcbiAgICAgICAgICAgIHBsYWNlaG9sZGVyOiAnPycsXG4gICAgICAgICAgICBpbnB1dE1vZGU6ICdudW1lcmljJyxcbiAgICAgICAgICAgIGFjY2VwdGVkQW5zd2VyczogWyc4JywgJys4J10sXG4gICAgICAgICAgICBoaW50OiAnRmluZCB0aGUgbnVtYmVyIG11bHRpcGx5aW5nIHRoZSB2YXJpYWJsZSBwLicsXG4gICAgICAgICAgICByZXZlYWxBbnN3ZXI6ICdBbnN3ZXI6IDggXHUyMDE0IFRoZSBudW1iZXIgOCBtdWx0aXBsaWVzIHRoZSB2YXJpYWJsZSBwLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgYm9udXNUcml2aWE6IHtcbiAgICAgICAgICBxdWVzdGlvbjogJ1doeSBkbyBtYXRoZW1hdGljaWFucyBsb3ZlIHVzaW5nIHRoZSBsZXR0ZXIgXCJ4XCIgZm9yIHVua25vd24gdmFsdWVzPycsXG4gICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgeyBpZDogJ3QxYl9hJywgdGV4dDogJ0Rlc2NhcnRlcyBwb3B1bGFyaXplZCB4LCB5LCB6IGZvciB1bmtub3ducyBpbiAxNjM3JyB9LFxuICAgICAgICAgICAgeyBpZDogJ3QxYl9iJywgdGV4dDogJ0l0IHdhcyB0aGUgb25seSBsZXR0ZXIgbGVmdCBvbiBvbGQgY2hhbGtib2FyZHMnIH0sXG4gICAgICAgICAgICB7IGlkOiAndDFiX2MnLCB0ZXh0OiAnQmVjYXVzZSBwaXJhdGVzIGRyZXcgeCBvbiB0cmVhc3VyZSBtYXBzIGZpcnN0JyB9LFxuICAgICAgICAgIF0sXG4gICAgICAgICAgY29ycmVjdE9wdGlvbklkOiAndDFiX2EnLFxuICAgICAgICAgIGZ1bkZhY3Q6ICdSZW5cdTAwRTkgRGVzY2FydGVzIHVzZWQgYSwgYiwgYyBmb3Iga25vd24gbnVtYmVycyBhbmQgeCwgeSwgeiBmb3IgdW5rbm93bnMgaW4gMTYzNywgYW5kIHByaW50ZXJzIGhhZCBwbGVudHkgb2YgXCJ4XCIgdGlsZXMgaW4gdGhlaXIgbGV0dGVyIHRyYXlzIScsXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogMixcbiAgICAgICAgc2hvcnRUaXRsZTogJ0FsZ2VicmEgVGlsZXMnLFxuICAgICAgICBmdWxsVGl0bGU6ICdMb2NrIDI6IEFsZ2VicmEgVGlsZSBNb2RlbCcsXG4gICAgICAgIHNvbFRhZzogJ1NPTCA2LlBGQS4zYicsXG4gICAgICAgIGJvYXJkUHJldmlldzogJzN4ICsgMiA9IDgnLFxuICAgICAgICBjb2RlQ2hhcjogJ0InLFxuICAgICAgICBzdGlja3lDb2xvcjogU1RJQ0tZX0NPTE9SU1sxXSxcbiAgICAgICAgcXVlc3Rpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAga2luZDogJ3RpbGVzJyxcbiAgICAgICAgICAgIGVxdWF0aW9uOiAnM3ggKyAyID0gOCcsXG4gICAgICAgICAgICBwcm9tcHQ6ICdDaG9vc2UgdGhlIEFsZ2VicmEgVGlsZSBiYWxhbmNlIG1hdCB0aGF0IG1vZGVscyB0aGUgZXF1YXRpb24gM3ggKyAyID0gOC4nLFxuICAgICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgaWQ6ICdvcHRfYScsXG4gICAgICAgICAgICAgICAgbGFiZWw6ICdNb2RlbCBBJyxcbiAgICAgICAgICAgICAgICBsZWZ0OiB7IHBvc1g6IDIsIG5lZ1g6IDAsIHBvc09uZTogMywgbmVnT25lOiAwIH0sXG4gICAgICAgICAgICAgICAgcmlnaHQ6IHsgcG9zWDogMCwgbmVnWDogMCwgcG9zT25lOiA4LCBuZWdPbmU6IDAgfSxcbiAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAge1xuICAgICAgICAgICAgICAgIGlkOiAnb3B0X2InLFxuICAgICAgICAgICAgICAgIGxhYmVsOiAnTW9kZWwgQicsXG4gICAgICAgICAgICAgICAgbGVmdDogeyBwb3NYOiAzLCBuZWdYOiAwLCBwb3NPbmU6IDIsIG5lZ09uZTogMCB9LFxuICAgICAgICAgICAgICAgIHJpZ2h0OiB7IHBvc1g6IDAsIG5lZ1g6IDAsIHBvc09uZTogOCwgbmVnT25lOiAwIH0sXG4gICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICBpZDogJ29wdF9jJyxcbiAgICAgICAgICAgICAgICBsYWJlbDogJ01vZGVsIEMnLFxuICAgICAgICAgICAgICAgIGxlZnQ6IHsgcG9zWDogMywgbmVnWDogMCwgcG9zT25lOiAwLCBuZWdPbmU6IDIgfSxcbiAgICAgICAgICAgICAgICByaWdodDogeyBwb3NYOiAwLCBuZWdYOiAwLCBwb3NPbmU6IDgsIG5lZ09uZTogMCB9LFxuICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgaWQ6ICdvcHRfZCcsXG4gICAgICAgICAgICAgICAgbGFiZWw6ICdNb2RlbCBEJyxcbiAgICAgICAgICAgICAgICBsZWZ0OiB7IHBvc1g6IDMsIG5lZ1g6IDAsIHBvc09uZTogMiwgbmVnT25lOiAwIH0sXG4gICAgICAgICAgICAgICAgcmlnaHQ6IHsgcG9zWDogMCwgbmVnWDogMCwgcG9zT25lOiA2LCBuZWdPbmU6IDAgfSxcbiAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIF0sXG4gICAgICAgICAgICBjb3JyZWN0T3B0aW9uSWQ6ICdvcHRfYicsXG4gICAgICAgICAgICBoaW50OiAnTWF0Y2ggdGhlIG51bWJlciBvZiBncmVlbiAreCBiYXJzIGFuZCB5ZWxsb3cgKzEgc3F1YXJlcyBvbiB0aGUgbGVmdCB3aXRoIHRoZSA4IHllbGxvdyArMSBzcXVhcmVzIG9uIHRoZSByaWdodC4nLFxuICAgICAgICAgICAgcmV2ZWFsQW5zd2VyOiAnQW5zd2VyOiBNb2RlbCBCIFx1MjAxNCBJdCBzaG93cyAzIGdyZWVuICt4IGJhcnMgYW5kIDIgeWVsbG93ICsxIHNxdWFyZXMgYmFsYW5jZWQgd2l0aCA4IHllbGxvdyArMSBzcXVhcmVzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBraW5kOiAndHlwZWluJyxcbiAgICAgICAgICAgIHByb21wdDogJ0EgYmFsYW5jZSBtYXQgaGFzIDIgZ3JlZW4gK3ggYmFycyBvbiB0aGUgbGVmdCBhbmQgMTAgeWVsbG93ICsxIHNxdWFyZXMgb24gdGhlIHJpZ2h0LiBUeXBlIHRoZSB2YWx1ZSBvZiB4IScsXG4gICAgICAgICAgICBkaXNwbGF5TWF0aDogJzJ4ID0gMTAnLFxuICAgICAgICAgICAgaW5wdXRQcmVmaXg6ICd4ID0nLFxuICAgICAgICAgICAgcGxhY2Vob2xkZXI6ICc/JyxcbiAgICAgICAgICAgIGlucHV0TW9kZTogJ251bWVyaWMnLFxuICAgICAgICAgICAgYWNjZXB0ZWRBbnN3ZXJzOiBbJzUnLCAnKzUnXSxcbiAgICAgICAgICAgIGhpbnQ6ICdTcGxpdCB0aGUgMTAgdW5pdCBzcXVhcmVzIGV2ZW5seSBiZXR3ZWVuIHRoZSAyIGdyZWVuICt4IGJhcnMuJyxcbiAgICAgICAgICAgIHJldmVhbEFuc3dlcjogJ0Fuc3dlcjogeCA9IDUgXHUyMDE0IERpdmlkaW5nIDEwIHNxdWFyZXMgaW50byAyIGVxdWFsIGdyb3VwcyBnaXZlcyA1IHBlciB4IGJhci4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAga2luZDogJ21jcScsXG4gICAgICAgICAgICBwcm9tcHQ6ICdPbiBhIGJhbGFuY2UgbWF0IGZvciB4ICsgNSA9IDExLCBob3cgZG8geW91IGlzb2xhdGUgdGhlIGdyZWVuICt4IGJhcj8nLFxuICAgICAgICAgICAgZGlzcGxheU1hdGg6ICd4ICsgNSA9IDExJyxcbiAgICAgICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAgICAgeyBpZDogJ3EyYl9hJywgdGV4dDogJ1JlbW92ZSA1IHllbGxvdyArMSBzcXVhcmVzIGZyb20gYm90aCBzaWRlcycgfSxcbiAgICAgICAgICAgICAgeyBpZDogJ3EyYl9iJywgdGV4dDogJ0FkZCA1IHllbGxvdyArMSBzcXVhcmVzIHRvIHRoZSByaWdodCBzaWRlIG9ubHknIH0sXG4gICAgICAgICAgICAgIHsgaWQ6ICdxMmJfYycsIHRleHQ6ICdSZW1vdmUgMTEgeWVsbG93ICsxIHNxdWFyZXMgZnJvbSBib3RoIHNpZGVzJyB9LFxuICAgICAgICAgICAgICB7IGlkOiAncTJiX2QnLCB0ZXh0OiAnQWRkIGFub3RoZXIgZ3JlZW4gK3ggYmFyIHRvIHRoZSBsZWZ0JyB9LFxuICAgICAgICAgICAgXSxcbiAgICAgICAgICAgIGNvcnJlY3RPcHRpb25JZDogJ3EyYl9hJyxcbiAgICAgICAgICAgIGhpbnQ6ICdXaGF0ZXZlciB5b3UgcmVtb3ZlIGZyb20gdGhlIGxlZnQgc2lkZSB0byBnZXQgeCBhbG9uZSwgcmVtb3ZlIHRoZSBzYW1lIGFtb3VudCBmcm9tIHRoZSByaWdodCEnLFxuICAgICAgICAgICAgcmV2ZWFsQW5zd2VyOiAnQW5zd2VyOiBSZW1vdmUgNSB5ZWxsb3cgKzEgc3F1YXJlcyBmcm9tIGJvdGggc2lkZXMgXHUyMDE0IFRoYXQgbGVhdmVzIHggPSA2LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgYm9udXNUcml2aWE6IHtcbiAgICAgICAgICBxdWVzdGlvbjogJ0EgYmFsYW5jZSBzY2FsZSBzdGF5cyBsZXZlbCB3aGVuIGJvdGggc2lkZXMgaGF2ZSBlcXVhbCB3ZWlnaHQuIFdoaWNoIGFuY2llbnQgR3JlZWsgaW52ZW50b3Igc2hvdXRlZCBcIkV1cmVrYSFcIiBhZnRlciBkaXNjb3ZlcmluZyBob3cgb2JqZWN0cyBmbG9hdD8nLFxuICAgICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAgIHsgaWQ6ICd0MmJfYScsIHRleHQ6ICdBcmNoaW1lZGVzJyB9LFxuICAgICAgICAgICAgeyBpZDogJ3QyYl9iJywgdGV4dDogJ0V1Y2xpZCcgfSxcbiAgICAgICAgICAgIHsgaWQ6ICd0MmJfYycsIHRleHQ6ICdQeXRoYWdvcmFzJyB9LFxuICAgICAgICAgIF0sXG4gICAgICAgICAgY29ycmVjdE9wdGlvbklkOiAndDJiX2EnLFxuICAgICAgICAgIGZ1bkZhY3Q6ICdBcmNoaW1lZGVzIHdhcyBmYW1vdXMgZm9yIGxldmVycywgcHVsbGV5cywgYW5kIGJhbGFuY2Ugc2NhbGVzXHUyMDE0aGUgb25jZSBqb2tlZCwgXCJHaXZlIG1lIGEgcGxhY2UgdG8gc3RhbmQsIGFuZCBJIHdpbGwgbW92ZSB0aGUgRWFydGghXCInLFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6IDMsXG4gICAgICAgIHNob3J0VGl0bGU6ICdTb2x2ZSBJdCcsXG4gICAgICAgIGZ1bGxUaXRsZTogJ0xvY2sgMzogT25lLVN0ZXAgRXF1YXRpb24nLFxuICAgICAgICBzb2xUYWc6ICdTT0wgNi5QRkEuM2MnLFxuICAgICAgICBib2FyZFByZXZpZXc6ICczeCA9IDIxJyxcbiAgICAgICAgY29kZUNoYXI6ICc3JyxcbiAgICAgICAgc3RpY2t5Q29sb3I6IFNUSUNLWV9DT0xPUlNbMl0sXG4gICAgICAgIHF1ZXN0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGtpbmQ6ICdvbmVzdGVwJyxcbiAgICAgICAgICAgIHN0b3J5OiAnQSBiYXNrZXRiYWxsIHRlYW0gbWFkZSAzIGlkZW50aWNhbCBzY29yaW5nIHJ1bnMgdG90YWxpbmcgMjEgcG9pbnRzLiBTb2x2ZSBmb3IgeCBwb2ludHMgcGVyIHJ1bi4nLFxuICAgICAgICAgICAgZXF1YXRpb246ICczeCA9IDIxJyxcbiAgICAgICAgICAgIHZhcmlhYmxlOiAneCcsXG4gICAgICAgICAgICBhbnN3ZXI6IDcsXG4gICAgICAgICAgICBxdWlja0Nob2ljZXM6IFs2LCA3LCAxOCwgMjRdLFxuICAgICAgICAgICAgaGludDogJ1NpbmNlIDMgaXMgbXVsdGlwbGllZCBieSB4LCB1c2UgdGhlIGludmVyc2Ugb3BlcmF0aW9uIG9uIGJvdGggc2lkZXMuJyxcbiAgICAgICAgICAgIHJldmVhbEFuc3dlcjogJ0Fuc3dlcjogeCA9IDcgXHUyMDE0IERpdmlkZSBib3RoIHNpZGVzIGJ5IDM6IDIxIFx1MDBGNyAzID0gNy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAga2luZDogJ3R5cGVpbicsXG4gICAgICAgICAgICBwcm9tcHQ6ICdTb2x2ZSB0aGlzIGVxdWF0aW9uIGFuZCB0eXBlIHRoZSB2YWx1ZSBvZiB5LicsXG4gICAgICAgICAgICBkaXNwbGF5TWF0aDogJ3kgLSA2ID0gMTMnLFxuICAgICAgICAgICAgaW5wdXRQcmVmaXg6ICd5ID0nLFxuICAgICAgICAgICAgcGxhY2Vob2xkZXI6ICc/JyxcbiAgICAgICAgICAgIGlucHV0TW9kZTogJ251bWVyaWMnLFxuICAgICAgICAgICAgYWNjZXB0ZWRBbnN3ZXJzOiBbJzE5JywgJysxOSddLFxuICAgICAgICAgICAgaGludDogJ1VzZSB0aGUgb3Bwb3NpdGUgb2Ygc3VidHJhY3RpbmcgNiBvbiBib3RoIHNpZGVzIG9mIHRoZSBlcXVhdGlvbi4nLFxuICAgICAgICAgICAgcmV2ZWFsQW5zd2VyOiAnQW5zd2VyOiB5ID0gMTkgXHUyMDE0IEFkZCA2IHRvIGJvdGggc2lkZXM6IDEzICsgNiA9IDE5LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBraW5kOiAndHlwZWluJyxcbiAgICAgICAgICAgIHByb21wdDogJ1NvbHZlIGZvciBrIGFuZCB0eXBlIHlvdXIgYW5zd2VyIGJlbG93LicsXG4gICAgICAgICAgICBkaXNwbGF5TWF0aDogJ2sgXHUwMEY3IDUgPSA0JyxcbiAgICAgICAgICAgIGlucHV0UHJlZml4OiAnayA9JyxcbiAgICAgICAgICAgIHBsYWNlaG9sZGVyOiAnPycsXG4gICAgICAgICAgICBpbnB1dE1vZGU6ICdudW1lcmljJyxcbiAgICAgICAgICAgIGFjY2VwdGVkQW5zd2VyczogWycyMCcsICcrMjAnXSxcbiAgICAgICAgICAgIGhpbnQ6ICdUbyB1bmRvIGRpdmlkaW5nIGJ5IDUsIG11bHRpcGx5IGJvdGggc2lkZXMgYnkgNSEnLFxuICAgICAgICAgICAgcmV2ZWFsQW5zd2VyOiAnQW5zd2VyOiBrID0gMjAgXHUyMDE0IE11bHRpcGx5IGJvdGggc2lkZXMgYnkgNTogNCBcdTAwRDcgNSA9IDIwLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgYm9udXNUcml2aWE6IHtcbiAgICAgICAgICBxdWVzdGlvbjogJ0lmIHlvdSBhZGQgdXAgYWxsIHRoZSBudW1iZXJzIG9uIGEgc3RhbmRhcmQgMS10by02IGRpY2UgY3ViZSwgd2hhdCB0b3RhbCBkbyB5b3UgZ2V0PycsXG4gICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgeyBpZDogJ3QzYl9hJywgdGV4dDogJzIxJyB9LFxuICAgICAgICAgICAgeyBpZDogJ3QzYl9iJywgdGV4dDogJzE4JyB9LFxuICAgICAgICAgICAgeyBpZDogJ3QzYl9jJywgdGV4dDogJzI0JyB9LFxuICAgICAgICAgIF0sXG4gICAgICAgICAgY29ycmVjdE9wdGlvbklkOiAndDNiX2EnLFxuICAgICAgICAgIGZ1bkZhY3Q6ICcxICsgMiArIDMgKyA0ICsgNSArIDYgPSAyMSEgUGx1cywgb3Bwb3NpdGUgZmFjZXMgb24gYSBzdGFuZGFyZCBkaWUgYWx3YXlzIGFkZCB1cCB0byA3IScsXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogNCxcbiAgICAgICAgc2hvcnRUaXRsZTogJ1Nwb3QgTWlzdGFrZScsXG4gICAgICAgIGZ1bGxUaXRsZTogJ0xvY2sgNDogU3BvdCB0aGUgTWlzdGFrZScsXG4gICAgICAgIHNvbFRhZzogJ1NPTCA2LlBGQS4zZCcsXG4gICAgICAgIGJvYXJkUHJldmlldzogJzR4ID0gMjggPycsXG4gICAgICAgIGNvZGVDaGFyOiAnTScsXG4gICAgICAgIHN0aWNreUNvbG9yOiBTVElDS1lfQ09MT1JTWzNdLFxuICAgICAgICBxdWVzdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBraW5kOiAnbWlzdGFrZScsXG4gICAgICAgICAgICBlcXVhdGlvbjogJzR4ID0gMjgnLFxuICAgICAgICAgICAgc3R1ZGVudE5hbWU6ICdTYW0nLFxuICAgICAgICAgICAgc3RlcHM6IFtcbiAgICAgICAgICAgICAgeyBzdGVwTnVtYmVyOiAxLCBsYWJlbDogJ1N0ZXAgMScsIG1hdGg6ICc0eCA9IDI4JyB9LFxuICAgICAgICAgICAgICB7IHN0ZXBOdW1iZXI6IDIsIGxhYmVsOiAnU3RlcCAyJywgbWF0aDogJzR4IFx1MDBGNyA0ID0gMjgnIH0sXG4gICAgICAgICAgICAgIHsgc3RlcE51bWJlcjogMywgbGFiZWw6ICdTdGVwIDMnLCBtYXRoOiAneCA9IDI4JyB9LFxuICAgICAgICAgICAgXSxcbiAgICAgICAgICAgIHdyb25nU3RlcE51bWJlcjogMixcbiAgICAgICAgICAgIGV4cGxhbmF0aW9uczogW1xuICAgICAgICAgICAgICB7IGlkOiAnZXhwXzEnLCB0ZXh0OiAnU3VidHJhY3RlZCA0IGluc3RlYWQgb2YgYWRkaW5nIDQuJyB9LFxuICAgICAgICAgICAgICB7IGlkOiAnZXhwXzInLCB0ZXh0OiAnRGl2aWRlZCBvbmx5IHRoZSBsZWZ0IHNpZGUgYnkgNCBpbnN0ZWFkIG9mIGRpdmlkaW5nIGJvdGggc2lkZXMgYnkgNC4nIH0sXG4gICAgICAgICAgICAgIHsgaWQ6ICdleHBfMycsIHRleHQ6ICdNdWx0aXBsaWVkIGJvdGggc2lkZXMgYnkgNCBpbnN0ZWFkIG9mIGRpdmlkaW5nLicgfSxcbiAgICAgICAgICAgIF0sXG4gICAgICAgICAgICBjb3JyZWN0RXhwbGFuYXRpb25JZDogJ2V4cF8yJyxcbiAgICAgICAgICAgIGhpbnQ6ICdUbyBrZWVwIGFuIGVxdWF0aW9uIGJhbGFuY2VkLCBjaGVjayB3aGV0aGVyIFNhbSBhcHBsaWVkIHRoZSBvcGVyYXRpb24gdG8gQk9USCBzaWRlcy4nLFxuICAgICAgICAgICAgcmV2ZWFsQW5zd2VyOiAnQW5zd2VyOiBTdGVwIDIgXHUyMDE0IFNhbSBkaXZpZGVkIG9ubHkgdGhlIGxlZnQgc2lkZSBieSA0IGluc3RlYWQgb2YgZGl2aWRpbmcgYm90aCBzaWRlcyBieSA0LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBraW5kOiAndHlwZWluJyxcbiAgICAgICAgICAgIHByb21wdDogJ0ZpeCBTYW1cdTIwMTlzIHdvcmshIFR5cGUgdGhlIFRSVUUgc29sdXRpb24gdG8gNHggPSAyOC4nLFxuICAgICAgICAgICAgZGlzcGxheU1hdGg6ICc0eCA9IDI4JyxcbiAgICAgICAgICAgIGlucHV0UHJlZml4OiAneCA9JyxcbiAgICAgICAgICAgIHBsYWNlaG9sZGVyOiAnPycsXG4gICAgICAgICAgICBpbnB1dE1vZGU6ICdudW1lcmljJyxcbiAgICAgICAgICAgIGFjY2VwdGVkQW5zd2VyczogWyc3JywgJys3J10sXG4gICAgICAgICAgICBoaW50OiAnRGl2aWRlIEJPVEggc2lkZXMgb2YgdGhlIGVxdWF0aW9uIGJ5IDQuJyxcbiAgICAgICAgICAgIHJldmVhbEFuc3dlcjogJ0Fuc3dlcjogeCA9IDcgXHUyMDE0IERpdmlkaW5nIGJvdGggc2lkZXMgYnkgNCBnaXZlcyAyOCBcdTAwRjcgNCA9IDcuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGtpbmQ6ICdtY3EnLFxuICAgICAgICAgICAgcHJvbXB0OiAnQWxleCBzb2x2ZWQgeCBcdTAwRjcgMyA9IDkgYW5kIGdvdCB4ID0gMy4gV2hhdCB3ZW50IHdyb25nPycsXG4gICAgICAgICAgICBkaXNwbGF5TWF0aDogJ3ggXHUwMEY3IDMgPSA5ICBcdTIxOTIgIHggPSAzID8nLFxuICAgICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgICB7IGlkOiAncTRiX2EnLCB0ZXh0OiAnRGl2aWRlZCA5IGJ5IDMgaW5zdGVhZCBvZiBtdWx0aXBseWluZyBib3RoIHNpZGVzIGJ5IDMnIH0sXG4gICAgICAgICAgICAgIHsgaWQ6ICdxNGJfYicsIHRleHQ6ICdTdWJ0cmFjdGVkIDMgZnJvbSBib3RoIHNpZGVzJyB9LFxuICAgICAgICAgICAgICB7IGlkOiAncTRiX2MnLCB0ZXh0OiAnTm8gbWlzdGFrZSBcdTIwMTQgMyBkaXZpZGVkIGJ5IDMgZXF1YWxzIDknIH0sXG4gICAgICAgICAgICAgIHsgaWQ6ICdxNGJfZCcsIHRleHQ6ICdBZGRlZCA5IHRvIGJvdGggc2lkZXMnIH0sXG4gICAgICAgICAgICBdLFxuICAgICAgICAgICAgY29ycmVjdE9wdGlvbklkOiAncTRiX2EnLFxuICAgICAgICAgICAgaGludDogJ1doYXQgaW52ZXJzZSBvcGVyYXRpb24gdW5kb2VzIGRpdmlzaW9uIGJ5IDM/JyxcbiAgICAgICAgICAgIHJldmVhbEFuc3dlcjogJ0Fuc3dlcjogRGl2aWRlZCA5IGJ5IDMgaW5zdGVhZCBvZiBtdWx0aXBseWluZyBib3RoIHNpZGVzIGJ5IDMgXHUyMDE0IFRoZSByZWFsIHNvbHV0aW9uIGlzIHggPSAyNy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGJvbnVzVHJpdmlhOiB7XG4gICAgICAgICAgcXVlc3Rpb246ICdFdmVyeSBvZGQgbnVtYmVyIGluIEVuZ2xpc2ggY29udGFpbnMgd2hpY2ggbGV0dGVyIGluIGl0cyBzcGVsbGluZz8nLFxuICAgICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAgIHsgaWQ6ICd0NGJfYScsIHRleHQ6ICdUaGUgbGV0dGVyIFwiRVwiJyB9LFxuICAgICAgICAgICAgeyBpZDogJ3Q0Yl9iJywgdGV4dDogJ1RoZSBsZXR0ZXIgXCJBXCInIH0sXG4gICAgICAgICAgICB7IGlkOiAndDRiX2MnLCB0ZXh0OiAnVGhlIGxldHRlciBcIlNcIicgfSxcbiAgICAgICAgICBdLFxuICAgICAgICAgIGNvcnJlY3RPcHRpb25JZDogJ3Q0Yl9hJyxcbiAgICAgICAgICBmdW5GYWN0OiAnT25FLCB0aHJFRSwgZml2RSwgc0V2RW4sIG5pbkUsIEVsRXZFbi4uLiBldmVyeSBzaW5nbGUgb2RkIG51bWJlciBpbiBFbmdsaXNoIGhhcyB0aGUgbGV0dGVyIFwiRVwiIGluIGl0IScsXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogNSxcbiAgICAgICAgc2hvcnRUaXRsZTogJ051bWJlciBMaW5lJyxcbiAgICAgICAgZnVsbFRpdGxlOiAnTG9jayA1OiBJbmVxdWFsaXR5IEdyYXBoJyxcbiAgICAgICAgc29sVGFnOiAnU09MIDYuUEZBLjRhJyxcbiAgICAgICAgYm9hcmRQcmV2aWV3OiAnXHUyMTkwXHUyNTAxXHUyNTAxXHUyNTAxXHUyNUNCXHUyMDE0XHUyMTkyJyxcbiAgICAgICAgY29kZUNoYXI6ICczJyxcbiAgICAgICAgc3RpY2t5Q29sb3I6IFNUSUNLWV9DT0xPUlNbNF0sXG4gICAgICAgIHF1ZXN0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGtpbmQ6ICdudW1iZXJsaW5lJyxcbiAgICAgICAgICAgIG1pbjogLTYsXG4gICAgICAgICAgICBtYXg6IDYsXG4gICAgICAgICAgICBib3VuZGFyeTogMyxcbiAgICAgICAgICAgIGNsb3NlZENpcmNsZTogZmFsc2UsXG4gICAgICAgICAgICBkaXJlY3Rpb246ICdsZWZ0JyxcbiAgICAgICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAgICAgeyBpZDogJ25sX2EnLCB0ZXh0OiAneCBcdTIyNjQgMycgfSxcbiAgICAgICAgICAgICAgeyBpZDogJ25sX2InLCB0ZXh0OiAneCA8IDMnIH0sXG4gICAgICAgICAgICAgIHsgaWQ6ICdubF9jJywgdGV4dDogJ3ggPiAzJyB9LFxuICAgICAgICAgICAgICB7IGlkOiAnbmxfZCcsIHRleHQ6ICd4IFx1MjI2NSAzJyB9LFxuICAgICAgICAgICAgXSxcbiAgICAgICAgICAgIGNvcnJlY3RPcHRpb25JZDogJ25sX2InLFxuICAgICAgICAgICAgaGludDogJ0NoZWNrIHdoZXRoZXIgdGhlIGNpcmNsZSBhdCAzIGlzIG9wZW4gKG5vdCBpbmNsdWRlZCkgb3IgY2xvc2VkLCBhbmQgd2hpY2ggd2F5IHRoZSBhcnJvdyBwb2ludHMuJyxcbiAgICAgICAgICAgIHJldmVhbEFuc3dlcjogJ0Fuc3dlcjogeCA8IDMgXHUyMDE0IE9wZW4gY2lyY2xlIG1lYW5zIDMgaXMgbm90IGluY2x1ZGVkLCBhbmQgdGhlIGFycm93IHBvaW50aW5nIGxlZnQgbWVhbnMgbGVzcyB0aGFuLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBraW5kOiAnbWNxJyxcbiAgICAgICAgICAgIHByb21wdDogJ0hvdyB3b3VsZCB5b3UgZ3JhcGggeCBcdTIyNjQgLTEgb24gYSBudW1iZXIgbGluZT8nLFxuICAgICAgICAgICAgZGlzcGxheU1hdGg6ICd4IFx1MjI2NCAtMScsXG4gICAgICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgICAgIHsgaWQ6ICdxNWJfYScsIHRleHQ6ICdDbG9zZWQgY2lyY2xlIGF0IC0xLCBhcnJvdyBwb2ludGluZyBsZWZ0JyB9LFxuICAgICAgICAgICAgICB7IGlkOiAncTViX2InLCB0ZXh0OiAnT3BlbiBjaXJjbGUgYXQgLTEsIGFycm93IHBvaW50aW5nIGxlZnQnIH0sXG4gICAgICAgICAgICAgIHsgaWQ6ICdxNWJfYycsIHRleHQ6ICdDbG9zZWQgY2lyY2xlIGF0IC0xLCBhcnJvdyBwb2ludGluZyByaWdodCcgfSxcbiAgICAgICAgICAgICAgeyBpZDogJ3E1Yl9kJywgdGV4dDogJ09wZW4gY2lyY2xlIGF0IC0xLCBhcnJvdyBwb2ludGluZyByaWdodCcgfSxcbiAgICAgICAgICAgIF0sXG4gICAgICAgICAgICBjb3JyZWN0T3B0aW9uSWQ6ICdxNWJfYScsXG4gICAgICAgICAgICBoaW50OiAnVGhlIGJhciB1bmRlciBcIlx1MjI2NFwiIG1lYW5zIHRoZSBib3VuZGFyeSBpcyBpbmNsdWRlZCwgYW5kIHNtYWxsZXIgbnVtYmVycyBhcmUgdG8gdGhlIGxlZnQuJyxcbiAgICAgICAgICAgIHJldmVhbEFuc3dlcjogJ0Fuc3dlcjogQ2xvc2VkIGNpcmNsZSBhdCAtMSwgYXJyb3cgcG9pbnRpbmcgbGVmdCBcdTIwMTQgQ2xvc2VkIGNpcmNsZSBpbmNsdWRlcyAtMSwgYW5kIGxlZnQgbWVhbnMgbGVzcyB0aGFuLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBraW5kOiAndHlwZWluJyxcbiAgICAgICAgICAgIHByb21wdDogJ1R5cGUgQU5ZIG51bWJlciB0aGF0IHNhdGlzZmllcyB0aGUgaW5lcXVhbGl0eSB4IDwgMyEnLFxuICAgICAgICAgICAgZGlzcGxheU1hdGg6ICd4IDwgMycsXG4gICAgICAgICAgICBpbnB1dFByZWZpeDogJ3ggPScsXG4gICAgICAgICAgICBwbGFjZWhvbGRlcjogJ2FueSB2YWxpZCAjJyxcbiAgICAgICAgICAgIGlucHV0TW9kZTogJ251bWVyaWMnLFxuICAgICAgICAgICAgaW5lcXVhbGl0eVJ1bGU6IHsgb3A6ICc8JywgYm91bmRhcnk6IDMgfSxcbiAgICAgICAgICAgIGhpbnQ6ICdQaWNrIGFueSBudW1iZXIgdG8gdGhlIGxlZnQgb2YgMyBvbiB0aGUgbnVtYmVyIGxpbmUgKHJlbWVtYmVyLCAzIGl0c2VsZiBpcyBOT1QgaW5jbHVkZWQhKS4nLFxuICAgICAgICAgICAgcmV2ZWFsQW5zd2VyOiAnRXhhbXBsZSBBbnN3ZXJzOiAyLCAwLCAtMSwgLTUgXHUyMDE0IEFueSBudW1iZXIgc3RyaWN0bHkgbGVzcyB0aGFuIDMgd29ya3MhJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICBib251c1RyaXZpYToge1xuICAgICAgICAgIHF1ZXN0aW9uOiAnV2hpY2ggdGVtcGVyYXR1cmUgaXMgdGhlIEVYQUNUIHNhbWUgbnVtYmVyIGluIGJvdGggQ2Vsc2l1cyBhbmQgRmFocmVuaGVpdD8nLFxuICAgICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAgIHsgaWQ6ICd0NWJfYScsIHRleHQ6ICctNDBcdTAwQjAnIH0sXG4gICAgICAgICAgICB7IGlkOiAndDViX2InLCB0ZXh0OiAnMFx1MDBCMCcgfSxcbiAgICAgICAgICAgIHsgaWQ6ICd0NWJfYycsIHRleHQ6ICctMTBcdTAwQjAnIH0sXG4gICAgICAgICAgXSxcbiAgICAgICAgICBjb3JyZWN0T3B0aW9uSWQ6ICd0NWJfYScsXG4gICAgICAgICAgZnVuRmFjdDogJ05lZ2F0aXZlIG51bWJlcnMgY2FuIGRvIGNvb2wgdHJpY2tzOiAtNDBcdTAwQjBDIGVxdWFscyAtNDBcdTAwQjBGIFx1MjAxNCB0aGUgb25lIHBvaW50IHdoZXJlIGJvdGggdGVtcGVyYXR1cmUgc2NhbGVzIGNyb3NzIScsXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogNixcbiAgICAgICAgc2hvcnRUaXRsZTogJ1NvbHV0aW9uIFNldCcsXG4gICAgICAgIGZ1bGxUaXRsZTogJ0xvY2sgNjogU29sdXRpb24gU2V0JyxcbiAgICAgICAgc29sVGFnOiAnU09MIDYuUEZBLjRlJyxcbiAgICAgICAgYm9hcmRQcmV2aWV3OiAneCBcdTIyNjQgMScsXG4gICAgICAgIGNvZGVDaGFyOiAnOCcsXG4gICAgICAgIHN0aWNreUNvbG9yOiBTVElDS1lfQ09MT1JTWzVdLFxuICAgICAgICBxdWVzdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBraW5kOiAnc29sdXRpb25zZXQnLFxuICAgICAgICAgICAgaW5lcXVhbGl0eTogJ3ggXHUyMjY0IDEnLFxuICAgICAgICAgICAgcHJvbXB0OiAnU2VsZWN0IEVWRVJZIG51bWJlciBpbiB0aGUgc2V0IGJlbG93IHRoYXQgbWFrZXMgdGhlIGluZXF1YWxpdHkgeCBcdTIyNjQgMSB0cnVlLicsXG4gICAgICAgICAgICBjYW5kaWRhdGVzOiBbLTQsIDAsIDEsIDMsIDZdLFxuICAgICAgICAgICAgY29ycmVjdFZhbHVlczogWy00LCAwLCAxXSxcbiAgICAgICAgICAgIGhpbnQ6ICdQYXkgY2xvc2UgYXR0ZW50aW9uIHRvIHRoZSBcIlx1MjI2NFwiIHN5bWJvbDogY2hlY2sgd2hldGhlciB0aGUgYm91bmRhcnkgdmFsdWUgaXRzZWxmIG1ha2VzIHRoZSBzdGF0ZW1lbnQgdHJ1ZS4nLFxuICAgICAgICAgICAgcmV2ZWFsQW5zd2VyOiAnQW5zd2VyOiAtNCwgMCwgYW5kIDEgXHUyMDE0IEFsbCB0aHJlZSBhcmUgbGVzcyB0aGFuIG9yIGVxdWFsIHRvIDEuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGtpbmQ6ICd0eXBlaW4nLFxuICAgICAgICAgICAgcHJvbXB0OiAnVHlwZSBBTlkgbnVtYmVyIHRoYXQgbWFrZXMgdGhlIGluZXF1YWxpdHkgeCBcdTIyNjQgMSB0cnVlIScsXG4gICAgICAgICAgICBkaXNwbGF5TWF0aDogJ3ggXHUyMjY0IDEnLFxuICAgICAgICAgICAgaW5wdXRQcmVmaXg6ICd4ID0nLFxuICAgICAgICAgICAgcGxhY2Vob2xkZXI6ICdlLmcuIDAnLFxuICAgICAgICAgICAgaW5wdXRNb2RlOiAnbnVtZXJpYycsXG4gICAgICAgICAgICBpbmVxdWFsaXR5UnVsZTogeyBvcDogJzw9JywgYm91bmRhcnk6IDEgfSxcbiAgICAgICAgICAgIGhpbnQ6ICdQaWNrIDEgb3IgYW55IG51bWJlciBzbWFsbGVyIHRoYW4gMSAoaW5jbHVkaW5nIDAgb3IgbmVnYXRpdmUgbnVtYmVycykuJyxcbiAgICAgICAgICAgIHJldmVhbEFuc3dlcjogJ0V4YW1wbGUgQW5zd2VyczogMSwgMCwgLTIsIC0xMCBcdTIwMTQgQW55IG51bWJlciBsZXNzIHRoYW4gb3IgZXF1YWwgdG8gMSB3b3JrcyEnLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAga2luZDogJ3R5cGVpbicsXG4gICAgICAgICAgICBwcm9tcHQ6ICdUeXBlIHRoZSBMQVJHRVNUIHdob2xlIG51bWJlciB0aGF0IG1ha2VzIHRoZSBpbmVxdWFsaXR5IGJlbG93IHRydWUuJyxcbiAgICAgICAgICAgIGRpc3BsYXlNYXRoOiAneCA8IDEwJyxcbiAgICAgICAgICAgIGlucHV0UHJlZml4OiAnTGFyZ2VzdCB4ID0nLFxuICAgICAgICAgICAgcGxhY2Vob2xkZXI6ICc/JyxcbiAgICAgICAgICAgIGlucHV0TW9kZTogJ251bWVyaWMnLFxuICAgICAgICAgICAgYWNjZXB0ZWRBbnN3ZXJzOiBbJzknLCAnKzknXSxcbiAgICAgICAgICAgIGhpbnQ6ICcxMCBpcyBub3Qgc3RyaWN0bHkgbGVzcyB0aGFuIDEwLCBzbyBzdGVwIGRvd24gdG8gdGhlIHdob2xlIG51bWJlciByaWdodCBiZWxvdyBpdCEnLFxuICAgICAgICAgICAgcmV2ZWFsQW5zd2VyOiAnQW5zd2VyOiA5IFx1MjAxNCBTaW5jZSAxMCA8IDEwIGlzIGZhbHNlLCA5IGlzIHRoZSBsYXJnZXN0IHdob2xlIG51bWJlciBsZXNzIHRoYW4gMTAuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICBib251c1RyaXZpYToge1xuICAgICAgICAgIHF1ZXN0aW9uOiAnQSBcImdvb2dvbFwiIGlzIHRoZSBudW1iZXIgMSBmb2xsb3dlZCBieSBob3cgbWFueSB6ZXJvcz8nLFxuICAgICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAgIHsgaWQ6ICd0NmJfYScsIHRleHQ6ICcxMDAgemVyb3MnIH0sXG4gICAgICAgICAgICB7IGlkOiAndDZiX2InLCB0ZXh0OiAnMTAgemVyb3MnIH0sXG4gICAgICAgICAgICB7IGlkOiAndDZiX2MnLCB0ZXh0OiAnMSwwMDAgemVyb3MnIH0sXG4gICAgICAgICAgXSxcbiAgICAgICAgICBjb3JyZWN0T3B0aW9uSWQ6ICd0NmJfYScsXG4gICAgICAgICAgZnVuRmFjdDogJ0EgOS15ZWFyLW9sZCBib3kgbmFtZWQgTWlsdG9uIFNpcm90dGEgaW52ZW50ZWQgdGhlIG5hbWUgXCJnb29nb2xcIiBpbiAxOTIwIHdoZW4gaGlzIG1hdGhlbWF0aWNpYW4gdW5jbGUgYXNrZWQgd2hhdCB0byBjYWxsIDEwXHUwMEI5XHUyMDcwXHUyMDcwIScsXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlUnVuQ2hhbGxlbmdlcyh2YXJpYW50SW5kZXg/OiBudW1iZXIpOiBDaGFsbGVuZ2VEZWZpbml0aW9uW10ge1xuICBjb25zdCBpZHggPVxuICAgIHR5cGVvZiB2YXJpYW50SW5kZXggPT09ICdudW1iZXInXG4gICAgICA/IE1hdGguYWJzKHZhcmlhbnRJbmRleCkgJSBWQVJJQU5UUy5sZW5ndGhcbiAgICAgIDogTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogVkFSSUFOVFMubGVuZ3RoKTtcbiAgcmV0dXJuIFZBUklBTlRTW2lkeF0uY2hhbGxlbmdlcztcbn1cbiIsICJpbXBvcnQge1xuICBDaGFsbGVuZ2VEZWZpbml0aW9uLFxuICBDaGFsbGVuZ2VJZCxcbiAgQ2hhbGxlbmdlUGF5bG9hZCxcbiAgQ2hhbGxlbmdlUHJvZ3Jlc3MsXG4gIEluZXF1YWxpdHlSdWxlLFxuICBNaXN0YWtlQ2hhbGxlbmdlRGF0YSxcbiAgTXVsdGlwbGVDaG9pY2VDaGFsbGVuZ2VEYXRhLFxuICBOdW1iZXJMaW5lQ2hhbGxlbmdlRGF0YSxcbiAgT25lU3RlcENoYWxsZW5nZURhdGEsXG4gIFNhdmVSZWNvcmQsXG4gIFNvbHV0aW9uU2V0Q2hhbGxlbmdlRGF0YSxcbiAgVGlsZVNpZGUsXG4gIFRpbGVzQ2hhbGxlbmdlRGF0YSxcbiAgVHlwZUluQ2hhbGxlbmdlRGF0YSxcbiAgVm9jYWJDaGFsbGVuZ2VEYXRhLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBVSUNhbGxiYWNrcyB7XG4gIG9uU3RhcnRHYW1lOiAoKSA9PiB2b2lkO1xuICBvblJlc3RhcnRHYW1lOiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZUF1ZGlvOiAoKSA9PiB2b2lkO1xuICBvbkNsb3NlTW9kYWw6ICgpID0+IHZvaWQ7XG4gIG9uUXVlc3Rpb25Qcm9ncmVzczogKGlkOiBDaGFsbGVuZ2VJZCwgbmV4dFF1ZXN0aW9uSW5kZXg6IG51bWJlcikgPT4gdm9pZDtcbiAgb25BdHRlbXB0U3VjY2VzczogKGlkOiBDaGFsbGVuZ2VJZCkgPT4gdm9pZDtcbiAgb25BdHRlbXB0TWlzdGFrZTogKGlkOiBDaGFsbGVuZ2VJZCkgPT4gdm9pZDtcbiAgb25Ucml2aWFSZXN1bHQ6IChpZDogQ2hhbGxlbmdlSWQsIGNvcnJlY3Q6IGJvb2xlYW4pID0+IHZvaWQ7XG4gIG9uS2V5cGFkU3VibWl0OiAoY29kZTogc3RyaW5nKSA9PiBib29sZWFuO1xuICBvblBsYXlDbGljazogKCkgPT4gdm9pZDtcbiAgb25QbGF5S2V5cGFkQmVlcDogKCkgPT4gdm9pZDtcbn1cblxuY29uc3QgUElaWkFaWl9DSEVFUlMgPSBbXG4gICdcdUQ4M0NcdURGODkgQlJJTExJQU5UIScsXG4gICdcdTI2QTEgQUxHRUJSQSBBQ0UhJyxcbiAgJ1x1RDgzQ1x1REYxRiBTUE9UIE9OIScsXG4gICdcdUQ4M0RcdUREMjUgTkFJTEVEIElUIScsXG4gICdcdUQ4M0RcdURFODAgTUFUSCBXSVpBUkQhJyxcbiAgJ1x1MjcyOCBBV0VTT01FIFdPUkshJyxcbl07XG5cbmV4cG9ydCBjbGFzcyBHYW1lVUkge1xuICBwcml2YXRlIHJvb3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNhbGxiYWNrczogVUlDYWxsYmFja3M7XG5cbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRCYXIhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0aW1lckVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcHJvZ3Jlc3NFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNsdWVzU3RyaXBFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGhvbm9yRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBhdWRpb0J0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGZsYXNobGlnaHRCYWRnZSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRvYXN0RWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbEJhY2tkcm9wITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbW9kYWxCb3ghOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjaGFsa0ZsYXNoRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25mZXR0aUxheWVyRWwhOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIHRvYXN0VGltZXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHBvd2VyT3V0YWdlID0gZmFsc2U7XG4gIHByaXZhdGUgYWN0aXZlTW9kYWxOYW1lOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBrZXlwYWRCdWZmZXIgPSAnJztcbiAgcHJpdmF0ZSBrZXlwYWRLZXlIYW5kbGVyOiAoKGU6IEtleWJvYXJkRXZlbnQpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgY2hlZXJJbmRleCA9IDA7XG5cbiAgY29uc3RydWN0b3Iocm9vdDogSFRNTEVsZW1lbnQsIGNhbGxiYWNrczogVUlDYWxsYmFja3MpIHtcbiAgICB0aGlzLnJvb3QgPSByb290O1xuICAgIHRoaXMuY2FsbGJhY2tzID0gY2FsbGJhY2tzO1xuICAgIHRoaXMuYnVpbGRTaGVsbCgpO1xuICB9XG5cbiAgcHVibGljIGdldEFjdGl2ZU1vZGFsKCk6IHN0cmluZyB8IG51bGwge1xuICAgIHJldHVybiB0aGlzLmFjdGl2ZU1vZGFsTmFtZTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRTaGVsbCgpOiB2b2lkIHtcbiAgICB0aGlzLnJvb3QuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cImh1ZC1iYXIgaGlkZGVuXCIgaWQ9XCJodWQtYmFyXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJodWQtbGVmdFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtcGlsbCBodWQtdGltZXJcIiBpZD1cImh1ZC10aW1lclwiIGFyaWEtbGFiZWw9XCJUaW1lIFJlbWFpbmluZ1wiPlx1MjNGMSAxMjowMDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtcGlsbCBodWQtcHJvZ3Jlc3NcIiBpZD1cImh1ZC1wcm9ncmVzc1wiPjAvNiBDbHVlczwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtY2x1ZXMtc3RyaXBcIiBpZD1cImh1ZC1jbHVlcy1zdHJpcFwiPjwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1yaWdodFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtcGlsbCBodWQtZmxhc2hsaWdodCBoaWRkZW5cIiBpZD1cImh1ZC1mbGFzaGxpZ2h0XCI+XHVEODNEXHVERDI2IEZsYXNobGlnaHQgT048L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXBpbGwgaHVkLWhvbm9yXCIgaWQ9XCJodWQtaG9ub3JcIj5cdTI2MDUgMC82PC9kaXY+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImh1ZC1idG5cIiBpZD1cImh1ZC1hdWRpby1idG5cIiB0eXBlPVwiYnV0dG9uXCIgYXJpYS1sYWJlbD1cIlRvZ2dsZSBTb3VuZFwiPlx1RDgzRFx1REQwQSBTb3VuZDwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuXG4gICAgICA8ZGl2IGNsYXNzPVwidG9hc3QtYmFubmVyIGhpZGRlblwiIGlkPVwidG9hc3QtYmFubmVyXCI+PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiY2hhbGstcHVmZi1vdmVybGF5IGhpZGRlblwiIGlkPVwiY2hhbGstcHVmZi1vdmVybGF5XCI+PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiY29uZmV0dGktbGF5ZXJcIiBpZD1cImNvbmZldHRpLWxheWVyXCI+PC9kaXY+XG5cbiAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1vdmVybGF5XCIgaWQ9XCJ0aXRsZS1vdmVybGF5XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1wbGFxdWVcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtYmFkZ2VcIj5WQSBTT0wgNi5QRkEuMyAmYW1wOyA2LlBGQS40PC9kaXY+XG4gICAgICAgICAgPGgxIGNsYXNzPVwiZ2FtZS10aXRsZVwiPkFMR0VCUkEgTEFCIEVTQ0FQRTwvaDE+XG4gICAgICAgICAgPHAgY2xhc3M9XCJ0aXRsZS1zdWJcIj5cbiAgICAgICAgICAgIFRoZSBsYWIgZG9vciBsb2NrZWQgYWZ0ZXIgY2xhc3MhIFNvbHZlIGFsbCA2IGNoYWxrYm9hcmQgYWxnZWJyYSBsb2NrcyAoMyBjaGFsbGVuZ2VzIGVhY2gpIGluIGFueSBvcmRlciB0byBjb2xsZWN0IHRoZSA2LWNoYXJhY3RlciBlc2NhcGUgY29kZSBiZWZvcmUgdGhlIGJlbGwgcmluZ3MuXG4gICAgICAgICAgPC9wPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1oaWdobGlnaHRzXCI+XG4gICAgICAgICAgICA8c3Bhbj5cdUQ4M0RcdURDREQgNiBMb2NrcyBcdTAwRDcgMyBRdWVzdGlvbnM8L3NwYW4+XG4gICAgICAgICAgICA8c3Bhbj5cdUQ4M0RcdURDQTEgQm9udXMgTWF0aCBUcml2aWE8L3NwYW4+XG4gICAgICAgICAgICA8c3Bhbj5cdUQ4M0RcdUREMjYgUG93ZXIgT3V0YWdlIFR3aXN0PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJwcmltYXJ5LWJ0biBzdGFydC1idG5cIiBpZD1cInN0YXJ0LWJ0blwiIHR5cGU9XCJidXR0b25cIj5FTlRFUiBUSEUgTEFCPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcCBoaWRkZW5cIiBpZD1cIm1vZGFsLWJhY2tkcm9wXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkXCIgaWQ9XCJtb2RhbC1ib3hcIiByb2xlPVwiZGlhbG9nXCIgYXJpYS1tb2RhbD1cInRydWVcIj48L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheSA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjdGl0bGUtb3ZlcmxheScpIGFzIEhUTUxFbGVtZW50O1xuICAgIHRoaXMuaHVkQmFyID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNodWQtYmFyJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy50aW1lckVsID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNodWQtdGltZXInKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLnByb2dyZXNzRWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2h1ZC1wcm9ncmVzcycpIGFzIEhUTUxFbGVtZW50O1xuICAgIHRoaXMuY2x1ZXNTdHJpcEVsID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNodWQtY2x1ZXMtc3RyaXAnKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLmhvbm9yRWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2h1ZC1ob25vcicpIGFzIEhUTUxFbGVtZW50O1xuICAgIHRoaXMuYXVkaW9CdG4gPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2h1ZC1hdWRpby1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmZsYXNobGlnaHRCYWRnZSA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjaHVkLWZsYXNobGlnaHQnKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLnRvYXN0RWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI3RvYXN0LWJhbm5lcicpIGFzIEhUTUxFbGVtZW50O1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjbW9kYWwtYmFja2Ryb3AnKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLm1vZGFsQm94ID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNtb2RhbC1ib3gnKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLmNoYWxrRmxhc2hFbCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjY2hhbGstcHVmZi1vdmVybGF5JykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy5jb25mZXR0aUxheWVyRWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2NvbmZldHRpLWxheWVyJykgYXMgSFRNTEVsZW1lbnQ7XG5cbiAgICBjb25zdCBzdGFydEJ0biA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjc3RhcnQtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgc3RhcnRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblN0YXJ0R2FtZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5hdWRpb0J0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uVG9nZ2xlQXVkaW8oKTtcbiAgICB9KTtcblxuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBpZiAoZS50YXJnZXQgPT09IHRoaXMubW9kYWxCYWNrZHJvcCAmJiB0aGlzLmFjdGl2ZU1vZGFsTmFtZSAhPT0gJ3ZpY3RvcnknICYmIHRoaXMuYWN0aXZlTW9kYWxOYW1lICE9PSAnZ2FtZW92ZXInKSB7XG4gICAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHNob3dUaXRsZSgpOiB2b2lkIHtcbiAgICB0aGlzLmNsb3NlTW9kYWwodHJ1ZSk7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5odWRCYXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cblxuICBwdWJsaWMgc2hvd0dhbWVwbGF5KCk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkQmFyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIHNldFBvd2VyT3V0YWdlTW9kZShhY3RpdmU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnBvd2VyT3V0YWdlID0gYWN0aXZlO1xuICAgIHRoaXMucm9vdC5jbGFzc0xpc3QudG9nZ2xlKCdwb3dlci1vdXRhZ2UnLCBhY3RpdmUpO1xuICAgIHRoaXMuZmxhc2hsaWdodEJhZGdlLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFhY3RpdmUpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZUF1ZGlvQnV0dG9uKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpb0J0bi50ZXh0Q29udGVudCA9IG11dGVkID8gJ1x1RDgzRFx1REQwNyBNdXRlZCcgOiAnXHVEODNEXHVERDBBIFNvdW5kJztcbiAgICB0aGlzLmF1ZGlvQnRuLmNsYXNzTGlzdC50b2dnbGUoJ211dGVkJywgbXV0ZWQpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZUh1ZChcbiAgICB0aW1lUmVtYWluaW5nOiBudW1iZXIsXG4gICAgcHJvZ3Jlc3M6IE1hcDxDaGFsbGVuZ2VJZCwgQ2hhbGxlbmdlUHJvZ3Jlc3M+XG4gICk6IHZvaWQge1xuICAgIGNvbnN0IG1pbnMgPSBNYXRoLmZsb29yKE1hdGgubWF4KDAsIHRpbWVSZW1haW5pbmcpIC8gNjApO1xuICAgIGNvbnN0IHNlY3MgPSBNYXRoLmZsb29yKE1hdGgubWF4KDAsIHRpbWVSZW1haW5pbmcpICUgNjApO1xuICAgIHRoaXMudGltZXJFbC50ZXh0Q29udGVudCA9IGBcdTIzRjEgJHtTdHJpbmcobWlucykucGFkU3RhcnQoMiwgJzAnKX06JHtTdHJpbmcoc2VjcykucGFkU3RhcnQoMiwgJzAnKX1gO1xuICAgIHRoaXMudGltZXJFbC5jbGFzc0xpc3QudG9nZ2xlKCd3YXJuJywgdGltZVJlbWFpbmluZyA8PSAxMjAgJiYgdGltZVJlbWFpbmluZyA+IDYwKTtcbiAgICB0aGlzLnRpbWVyRWwuY2xhc3NMaXN0LnRvZ2dsZSgnZGFuZ2VyJywgdGltZVJlbWFpbmluZyA8PSA2MCk7XG5cbiAgICBjb25zdCBsaXN0ID0gQXJyYXkuZnJvbShwcm9ncmVzcy52YWx1ZXMoKSkuc29ydCgoYSwgYikgPT4gYS5pZCAtIGIuaWQpO1xuICAgIGNvbnN0IHNvbHZlZCA9IGxpc3QuZmlsdGVyKChwKSA9PiBwLnNvbHZlZCkubGVuZ3RoO1xuICAgIGNvbnN0IGhvbm9yID0gbGlzdC5maWx0ZXIoKHApID0+IHAuaG9ub3JSb2xsKS5sZW5ndGg7XG5cbiAgICB0aGlzLnByb2dyZXNzRWwudGV4dENvbnRlbnQgPSBgJHtzb2x2ZWR9LzYgQ2x1ZXNgO1xuICAgIHRoaXMuaG9ub3JFbC50ZXh0Q29udGVudCA9IGBcdTI2MDUgJHtob25vcn0vNmA7XG5cbiAgICB0aGlzLmNsdWVzU3RyaXBFbC5pbm5lckhUTUwgPSBsaXN0XG4gICAgICAubWFwKFxuICAgICAgICAocCkgPT5cbiAgICAgICAgICBgPHNwYW4gY2xhc3M9XCJjbHVlLXNsb3QgJHtwLnNvbHZlZCA/ICd1bmxvY2tlZCcgOiAnJ31cIiB0aXRsZT1cIkxvY2sgIyR7cC5pZH1cIj4ke3Auc29sdmVkID8gcC5jb2RlQ2hhciA6ICdcdTAwQjcnfTwvc3Bhbj5gXG4gICAgICApXG4gICAgICAuam9pbignJyk7XG4gIH1cblxuICBwdWJsaWMgc2hvd1RvYXN0KG1lc3NhZ2U6IHN0cmluZywgdG9uZTogJ2luZm8nIHwgJ3N1Y2Nlc3MnIHwgJ2FsZXJ0JyA9ICdpbmZvJywgZHVyYXRpb25NcyA9IDM0MDApOiB2b2lkIHtcbiAgICBpZiAodGhpcy50b2FzdFRpbWVyICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMudG9hc3RUaW1lcik7XG4gICAgfVxuICAgIHRoaXMudG9hc3RFbC50ZXh0Q29udGVudCA9IG1lc3NhZ2U7XG4gICAgdGhpcy50b2FzdEVsLmNsYXNzTmFtZSA9IGB0b2FzdC1iYW5uZXIgdG9hc3QtJHt0b25lfWA7XG4gICAgdGhpcy50b2FzdEVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMudG9hc3RUaW1lciA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMudG9hc3RFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMudG9hc3RUaW1lciA9IG51bGw7XG4gICAgfSwgZHVyYXRpb25Ncyk7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlckNoYWxrTWlzdE92ZXJsYXkoKTogdm9pZCB7XG4gICAgdGhpcy5jaGFsa0ZsYXNoRWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5jaGFsa0ZsYXNoRWwuY2xhc3NMaXN0LnJlbW92ZSgnYW5pbWF0ZScpO1xuICAgIHZvaWQgdGhpcy5jaGFsa0ZsYXNoRWwub2Zmc2V0V2lkdGg7XG4gICAgdGhpcy5jaGFsa0ZsYXNoRWwuY2xhc3NMaXN0LmFkZCgnYW5pbWF0ZScpO1xuICAgIHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMuY2hhbGtGbGFzaEVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0sIDc4MCk7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlckNvbmZldHRpQnVyc3QoY291bnQgPSAzMik6IHZvaWQge1xuICAgIGNvbnN0IGNvbG9ycyA9IFsnI2ZmZTU2NicsICcjM2NlODdiJywgJyNmZjdlYTgnLCAnIzZmZDBmZicsICcjZmZiMzQ3JywgJyNkNGE1ZmYnXTtcbiAgICBjb25zdCBzaGFwZXMgPSBbJ3JlY3QnLCAnc3RhcicsICdjaXJjbGUnXTtcbiAgICBjb25zdCBmcmFnID0gZG9jdW1lbnQuY3JlYXRlRG9jdW1lbnRGcmFnbWVudCgpO1xuICAgIGNvbnN0IGNyZWF0ZWQ6IEhUTUxFbGVtZW50W10gPSBbXTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgZWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICBjb25zdCBzaGFwZSA9IHNoYXBlc1tpICUgc2hhcGVzLmxlbmd0aF07XG4gICAgICBlbC5jbGFzc05hbWUgPSBgY29uZmV0dGktcGllY2UgY29uZmV0dGktJHtzaGFwZX1gO1xuICAgICAgY29uc3QgYW5nbGUgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIGNvdW50ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4zNTtcbiAgICAgIGNvbnN0IGRpc3QgPSA5MCArIE1hdGgucmFuZG9tKCkgKiAyMTA7XG4gICAgICBjb25zdCBkeCA9IE1hdGguY29zKGFuZ2xlKSAqIGRpc3Q7XG4gICAgICBjb25zdCBkeSA9IE1hdGguc2luKGFuZ2xlKSAqIGRpc3QgLSA0NTtcbiAgICAgIGNvbnN0IHJvdCA9IE1hdGgucm91bmQoKE1hdGgucmFuZG9tKCkgLSAwLjUpICogNTQwKTtcbiAgICAgIGNvbnN0IGR1ciA9IDY4MCArIE1hdGgucm91bmQoTWF0aC5yYW5kb20oKSAqIDQ0MCk7XG4gICAgICBlbC5zdHlsZS5zZXRQcm9wZXJ0eSgnLS1keCcsIGAke2R4LnRvRml4ZWQoMSl9cHhgKTtcbiAgICAgIGVsLnN0eWxlLnNldFByb3BlcnR5KCctLWR5JywgYCR7ZHkudG9GaXhlZCgxKX1weGApO1xuICAgICAgZWwuc3R5bGUuc2V0UHJvcGVydHkoJy0tcm90JywgYCR7cm90fWRlZ2ApO1xuICAgICAgZWwuc3R5bGUuc2V0UHJvcGVydHkoJy0tZHVyJywgYCR7ZHVyfW1zYCk7XG4gICAgICBlbC5zdHlsZS5iYWNrZ3JvdW5kID0gY29sb3JzW2kgJSBjb2xvcnMubGVuZ3RoXTtcbiAgICAgIGlmIChzaGFwZSA9PT0gJ3N0YXInKSB7XG4gICAgICAgIGVsLnRleHRDb250ZW50ID0gJ1x1MjYwNSc7XG4gICAgICAgIGVsLnN0eWxlLmJhY2tncm91bmQgPSAndHJhbnNwYXJlbnQnO1xuICAgICAgICBlbC5zdHlsZS5jb2xvciA9IGNvbG9yc1tpICUgY29sb3JzLmxlbmd0aF07XG4gICAgICB9XG4gICAgICBmcmFnLmFwcGVuZENoaWxkKGVsKTtcbiAgICAgIGNyZWF0ZWQucHVzaChlbCk7XG4gICAgfVxuXG4gICAgdGhpcy5jb25mZXR0aUxheWVyRWwuYXBwZW5kQ2hpbGQoZnJhZyk7XG4gICAgd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgY3JlYXRlZC5mb3JFYWNoKChlbCkgPT4gZWwucmVtb3ZlKCkpO1xuICAgIH0sIDEyNTApO1xuICB9XG5cbiAgcHJpdmF0ZSBwdWxzZU1vZGFsUGl6emF6eigpOiB2b2lkIHtcbiAgICB0aGlzLm1vZGFsQm94LmNsYXNzTGlzdC5yZW1vdmUoJ3BpenphenotZ2xvdycpO1xuICAgIHZvaWQgdGhpcy5tb2RhbEJveC5vZmZzZXRXaWR0aDtcbiAgICB0aGlzLm1vZGFsQm94LmNsYXNzTGlzdC5hZGQoJ3BpenphenotZ2xvdycpO1xuICAgIHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMubW9kYWxCb3guY2xhc3NMaXN0LnJlbW92ZSgncGl6emF6ei1nbG93Jyk7XG4gICAgfSwgNzUwKTtcbiAgfVxuXG4gIHByaXZhdGUgbmV4dENoZWVyKCk6IHN0cmluZyB7XG4gICAgY29uc3QgY2hlZXIgPSBQSVpaQVpaX0NIRUVSU1t0aGlzLmNoZWVySW5kZXggJSBQSVpaQVpaX0NIRUVSUy5sZW5ndGhdO1xuICAgIHRoaXMuY2hlZXJJbmRleCsrO1xuICAgIHJldHVybiBjaGVlcjtcbiAgfVxuXG4gIHB1YmxpYyBjbG9zZU1vZGFsKHNpbGVudCA9IGZhbHNlKTogdm9pZCB7XG4gICAgaWYgKHRoaXMua2V5cGFkS2V5SGFuZGxlcikge1xuICAgICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB0aGlzLmtleXBhZEtleUhhbmRsZXIpO1xuICAgICAgdGhpcy5rZXlwYWRLZXlIYW5kbGVyID0gbnVsbDtcbiAgICB9XG4gICAgY29uc3Qgd2FzT3BlbiA9IHRoaXMuYWN0aXZlTW9kYWxOYW1lICE9PSBudWxsO1xuICAgIHRoaXMuYWN0aXZlTW9kYWxOYW1lID0gbnVsbDtcbiAgICB0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5tb2RhbEJveC5pbm5lckhUTUwgPSAnJztcbiAgICBpZiAod2FzT3BlbiAmJiAhc2lsZW50KSB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkNsb3NlTW9kYWwoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIG9wZW5Nb2RhbFNoZWxsKG5hbWU6IHN0cmluZywgaHRtbDogc3RyaW5nLCBleHRyYUNsYXNzID0gJycpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5rZXlwYWRLZXlIYW5kbGVyKSB7XG4gICAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIHRoaXMua2V5cGFkS2V5SGFuZGxlcik7XG4gICAgICB0aGlzLmtleXBhZEtleUhhbmRsZXIgPSBudWxsO1xuICAgIH1cbiAgICB0aGlzLmFjdGl2ZU1vZGFsTmFtZSA9IG5hbWU7XG4gICAgdGhpcy5tb2RhbEJveC5jbGFzc05hbWUgPSBgbW9kYWwtY2FyZCAke3RoaXMucG93ZXJPdXRhZ2UgPyAnZGFyay1sYWInIDogJyd9ICR7ZXh0cmFDbGFzc31gLnRyaW0oKTtcbiAgICB0aGlzLm1vZGFsQm94LmlubmVySFRNTCA9IGh0bWw7XG4gICAgdGhpcy5tb2RhbEJhY2tkcm9wLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIG9wZW5DaGFsbGVuZ2VNb2RhbChjaGFsbGVuZ2U6IENoYWxsZW5nZURlZmluaXRpb24sIHByb2dyZXNzOiBDaGFsbGVuZ2VQcm9ncmVzcyk6IHZvaWQge1xuICAgIGNvbnN0IHRvdGFsUXVlc3Rpb25zID0gY2hhbGxlbmdlLnF1ZXN0aW9ucy5sZW5ndGg7XG4gICAgbGV0IHFJbmRleCA9IHByb2dyZXNzLnNvbHZlZCA/IHRvdGFsUXVlc3Rpb25zIDogTWF0aC5taW4ocHJvZ3Jlc3MuY3VycmVudFF1ZXN0aW9uSW5kZXgsIHRvdGFsUXVlc3Rpb25zIC0gMSk7XG4gICAgbGV0IGF0dGVtcHRzT25DdXJyZW50ID0gMDtcbiAgICBsZXQgcmV2ZWFsZWRPbkN1cnJlbnQgPSBmYWxzZTtcbiAgICBsZXQgYW5zd2VyZWRDb3JyZWN0bHlPbkN1cnJlbnQgPSBmYWxzZTtcblxuICAgIGNvbnN0IHJlbmRlclNoZWxsID0gKCkgPT4ge1xuICAgICAgY29uc3QgaXNDb21wbGV0ZVZpZXcgPSBwcm9ncmVzcy5zb2x2ZWQgfHwgcUluZGV4ID49IHRvdGFsUXVlc3Rpb25zO1xuICAgICAgY29uc3QgZG90c0h0bWwgPSBjaGFsbGVuZ2UucXVlc3Rpb25zXG4gICAgICAgIC5tYXAoKF8sIGlkeCkgPT4ge1xuICAgICAgICAgIGNvbnN0IGRvbmUgPSBwcm9ncmVzcy5zb2x2ZWQgfHwgaWR4IDwgcUluZGV4O1xuICAgICAgICAgIGNvbnN0IGFjdGl2ZSA9ICFpc0NvbXBsZXRlVmlldyAmJiBpZHggPT09IHFJbmRleDtcbiAgICAgICAgICByZXR1cm4gYDxzcGFuIGNsYXNzPVwicS1zdGVwLWRvdCAke2RvbmUgPyAnZG9uZScgOiAnJ30gJHthY3RpdmUgPyAnYWN0aXZlJyA6ICcnfVwiPiR7ZG9uZSA/ICdcdTI3MTMnIDogaWR4ICsgMX08L3NwYW4+YDtcbiAgICAgICAgfSlcbiAgICAgICAgLmpvaW4oJycpO1xuXG4gICAgICBjb25zdCBzdGVwcGVySHRtbCA9ICFpc0NvbXBsZXRlVmlld1xuICAgICAgICA/IGBcbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicS1zdGVwcGVyXCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInEtc3RlcC1sYWJlbFwiPlF1ZXN0aW9uICR7cUluZGV4ICsgMX0gb2YgJHt0b3RhbFF1ZXN0aW9uc308L3NwYW4+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwicS1zdGVwLWRvdHNcIj4ke2RvdHNIdG1sfTwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICBgXG4gICAgICAgIDogJyc7XG5cbiAgICAgIGNvbnN0IGhlYWRlckh0bWwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXJcIj5cbiAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzb2wtY2hpcFwiPiR7Y2hhbGxlbmdlLnNvbFRhZ308L3NwYW4+XG4gICAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPiR7Y2hhbGxlbmdlLmZ1bGxUaXRsZX08L2gyPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjbG9zZS1idG5cIiBpZD1cIm1vZGFsLWNsb3NlLWJ0blwiIHR5cGU9XCJidXR0b25cIiBhcmlhLWxhYmVsPVwiQ2xvc2VcIj5cdTI3MTU8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgICR7c3RlcHBlckh0bWx9XG4gICAgICAgIDxkaXYgY2xhc3M9XCJwaXp6YXp6LWJhbm5lciBoaWRkZW5cIiBpZD1cInBpenphenotYmFubmVyXCI+PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1ib2R5XCIgaWQ9XCJjaGFsbGVuZ2UtYm9keVwiPjwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZmVlZGJhY2stbGluZSBoaWRkZW5cIiBpZD1cImNoYWxsZW5nZS1mZWVkYmFja1wiPjwvZGl2PlxuICAgICAgYDtcblxuICAgICAgdGhpcy5vcGVuTW9kYWxTaGVsbChgY2hhbGxlbmdlXyR7Y2hhbGxlbmdlLmlkfWAsIGhlYWRlckh0bWwsICdjaGFsbGVuZ2UtbW9kYWwnKTtcbiAgICAgIHRoaXMubW9kYWxCb3gucXVlcnlTZWxlY3RvcignI21vZGFsLWNsb3NlLWJ0bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25QbGF5Q2xpY2soKTtcbiAgICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICB9KTtcblxuICAgICAgY29uc3QgYm9keUVsID0gdGhpcy5tb2RhbEJveC5xdWVyeVNlbGVjdG9yKCcjY2hhbGxlbmdlLWJvZHknKSBhcyBIVE1MRWxlbWVudDtcbiAgICAgIGNvbnN0IGZlZWRiYWNrRWwgPSB0aGlzLm1vZGFsQm94LnF1ZXJ5U2VsZWN0b3IoJyNjaGFsbGVuZ2UtZmVlZGJhY2snKSBhcyBIVE1MRWxlbWVudDtcbiAgICAgIGNvbnN0IHBpenphenpFbCA9IHRoaXMubW9kYWxCb3gucXVlcnlTZWxlY3RvcignI3BpenphenotYmFubmVyJykgYXMgSFRNTEVsZW1lbnQ7XG5cbiAgICAgIGlmIChpc0NvbXBsZXRlVmlldykge1xuICAgICAgICB0aGlzLnJlbmRlckxvY2tDb21wbGV0ZUFuZFRyaXZpYShib2R5RWwsIGNoYWxsZW5nZSwgcHJvZ3Jlc3MpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGN1cnJlbnRRdWVzdGlvbiA9IGNoYWxsZW5nZS5xdWVzdGlvbnNbcUluZGV4XTtcbiAgICAgIGF0dGVtcHRzT25DdXJyZW50ID0gMDtcbiAgICAgIHJldmVhbGVkT25DdXJyZW50ID0gZmFsc2U7XG4gICAgICBhbnN3ZXJlZENvcnJlY3RseU9uQ3VycmVudCA9IGZhbHNlO1xuXG4gICAgICBjb25zdCBzaG93RmVlZGJhY2sgPSAoaHRtbE1zZzogc3RyaW5nLCB0b25lOiAnZXJyJyB8ICdvaycgfCAncmV2ZWFsJykgPT4ge1xuICAgICAgICBmZWVkYmFja0VsLmlubmVySFRNTCA9IGh0bWxNc2c7XG4gICAgICAgIGZlZWRiYWNrRWwuY2xhc3NOYW1lID0gYGZlZWRiYWNrLWxpbmUgJHt0b25lfWA7XG4gICAgICAgIGZlZWRiYWNrRWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB9O1xuXG4gICAgICBjb25zdCBhZHZhbmNlVG9OZXh0ID0gKCkgPT4ge1xuICAgICAgICBxSW5kZXgrKztcbiAgICAgICAgaWYgKHFJbmRleCA8IHRvdGFsUXVlc3Rpb25zKSB7XG4gICAgICAgICAgcmVuZGVyU2hlbGwoKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcy5vbkF0dGVtcHRTdWNjZXNzKGNoYWxsZW5nZS5pZCk7XG4gICAgICAgICAgcmVuZGVyU2hlbGwoKTtcbiAgICAgICAgfVxuICAgICAgfTtcblxuICAgICAgY29uc3QgaGFuZGxlTWlzdGFrZSA9IChxdWVzdGlvbjogQ2hhbGxlbmdlUGF5bG9hZCkgPT4ge1xuICAgICAgICBpZiAoYW5zd2VyZWRDb3JyZWN0bHlPbkN1cnJlbnQgfHwgcmV2ZWFsZWRPbkN1cnJlbnQpIHJldHVybjtcbiAgICAgICAgYXR0ZW1wdHNPbkN1cnJlbnQrKztcbiAgICAgICAgdGhpcy50cmlnZ2VyQ2hhbGtNaXN0T3ZlcmxheSgpO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vbkF0dGVtcHRNaXN0YWtlKGNoYWxsZW5nZS5pZCk7XG5cbiAgICAgICAgaWYgKGF0dGVtcHRzT25DdXJyZW50ID09PSAxKSB7XG4gICAgICAgICAgLy8gMXN0IHdyb25nIGF0dGVtcHQ6IHNob3cgaGVscGZ1bCBoaW50IFdJVEhPVVQgZ2l2aW5nIGF3YXkgdGhlIGFuc3dlclxuICAgICAgICAgIHNob3dGZWVkYmFjayhcbiAgICAgICAgICAgIGA8c3Ryb25nPkNoYWxrIGR1c3QhIChBdHRlbXB0IDEgb2YgMik8L3N0cm9uZz4gXHUyMDE0IFRyeSBhZ2FpbiEgPGVtPkhpbnQ6PC9lbT4gJHtxdWVzdGlvbi5oaW50fWAsXG4gICAgICAgICAgICAnZXJyJ1xuICAgICAgICAgICk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgLy8gMm5kIHdyb25nIGF0dGVtcHQ6IG5vdyByZXZlYWwgdGhlIGFuc3dlciB3aXRoIGJyaWVmIGV4cGxhbmF0aW9uICsgQ29udGludWUgYnV0dG9uXG4gICAgICAgICAgcmV2ZWFsZWRPbkN1cnJlbnQgPSB0cnVlO1xuICAgICAgICAgIGNvbnN0IG5leHRMYWJlbCA9IHFJbmRleCA8IHRvdGFsUXVlc3Rpb25zIC0gMSA/ICdHb3QgSXQgXHUyMDE0IE5leHQgUXVlc3Rpb24gXHUyMTkyJyA6ICdHb3QgSXQgXHUyMDE0IFVubG9jayBDbHVlIFx1MjE5Mic7XG4gICAgICAgICAgc2hvd0ZlZWRiYWNrKFxuICAgICAgICAgICAgYFxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwicmV2ZWFsLWJveFwiPlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJyZXZlYWwtdGFnXCI+XHVEODNEXHVEQ0ExIEFuc3dlciBSZXZlYWxlZCAoYWZ0ZXIgMiBhdHRlbXB0cyk8L2Rpdj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwicmV2ZWFsLXRleHRcIj4ke3F1ZXN0aW9uLnJldmVhbEFuc3dlcn08L2Rpdj5cbiAgICAgICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cInByaW1hcnktYnRuIHJldmVhbC1jb250aW51ZS1idG5cIiBpZD1cInJldmVhbC1jb250aW51ZS1idG5cIj4ke25leHRMYWJlbH08L2J1dHRvbj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICBgLFxuICAgICAgICAgICAgJ3JldmVhbCdcbiAgICAgICAgICApO1xuICAgICAgICAgIGZlZWRiYWNrRWwucXVlcnlTZWxlY3RvcignI3JldmVhbC1jb250aW51ZS1idG4nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblBsYXlDbGljaygpO1xuICAgICAgICAgICAgaWYgKHFJbmRleCA8IHRvdGFsUXVlc3Rpb25zIC0gMSkge1xuICAgICAgICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblF1ZXN0aW9uUHJvZ3Jlc3MoY2hhbGxlbmdlLmlkLCBxSW5kZXggKyAxKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGFkdmFuY2VUb05leHQoKTtcbiAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgICAgfTtcblxuICAgICAgY29uc3QgaGFuZGxlUXVlc3Rpb25TdWNjZXNzID0gKCkgPT4ge1xuICAgICAgICBpZiAoYW5zd2VyZWRDb3JyZWN0bHlPbkN1cnJlbnQgfHwgcmV2ZWFsZWRPbkN1cnJlbnQpIHJldHVybjtcbiAgICAgICAgYW5zd2VyZWRDb3JyZWN0bHlPbkN1cnJlbnQgPSB0cnVlO1xuXG4gICAgICAgIHRoaXMudHJpZ2dlckNvbmZldHRpQnVyc3QocUluZGV4ID09PSB0b3RhbFF1ZXN0aW9ucyAtIDEgPyA0MiA6IDI2KTtcbiAgICAgICAgdGhpcy5wdWxzZU1vZGFsUGl6emF6eigpO1xuXG4gICAgICAgIGNvbnN0IGNoZWVyID0gdGhpcy5uZXh0Q2hlZXIoKTtcbiAgICAgICAgcGl6emF6ekVsLmlubmVySFRNTCA9IGA8c3BhbiBjbGFzcz1cInBpenphenotYmFkZ2VcIj4ke2NoZWVyfTwvc3Bhbj5gO1xuICAgICAgICBwaXp6YXp6RWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICAgICAgaWYgKHFJbmRleCA8IHRvdGFsUXVlc3Rpb25zIC0gMSkge1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUXVlc3Rpb25Qcm9ncmVzcyhjaGFsbGVuZ2UuaWQsIHFJbmRleCArIDEpO1xuICAgICAgICAgIHNob3dGZWVkYmFjayhcbiAgICAgICAgICAgIGBcbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm9rLW5leHQtcm93XCI+XG4gICAgICAgICAgICAgICAgPHNwYW4+QXdlc29tZSEgUmVhZHkgZm9yIFF1ZXN0aW9uICR7cUluZGV4ICsgMn0gb2YgJHt0b3RhbFF1ZXN0aW9uc30hPC9zcGFuPlxuICAgICAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwicHJpbWFyeS1idG4gbmV4dC1xLWJ0blwiIGlkPVwibmV4dC1xLWJ0blwiPk5leHQgUXVlc3Rpb24gXHUyMTkyPC9idXR0b24+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgYCxcbiAgICAgICAgICAgICdvaydcbiAgICAgICAgICApO1xuICAgICAgICAgIGxldCBhZHZhbmNlZCA9IGZhbHNlO1xuICAgICAgICAgIGNvbnN0IGdvID0gKCkgPT4ge1xuICAgICAgICAgICAgaWYgKGFkdmFuY2VkIHx8IHRoaXMuYWN0aXZlTW9kYWxOYW1lICE9PSBgY2hhbGxlbmdlXyR7Y2hhbGxlbmdlLmlkfWApIHJldHVybjtcbiAgICAgICAgICAgIGFkdmFuY2VkID0gdHJ1ZTtcbiAgICAgICAgICAgIGFkdmFuY2VUb05leHQoKTtcbiAgICAgICAgICB9O1xuICAgICAgICAgIGZlZWRiYWNrRWwucXVlcnlTZWxlY3RvcignI25leHQtcS1idG4nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblBsYXlDbGljaygpO1xuICAgICAgICAgICAgZ28oKTtcbiAgICAgICAgICB9KTtcbiAgICAgICAgICB3aW5kb3cuc2V0VGltZW91dChnbywgMTI1MCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgc2hvd0ZlZWRiYWNrKFxuICAgICAgICAgICAgYDxzdHJvbmc+TG9jayAjJHtjaGFsbGVuZ2UuaWR9IENvbXBsZXRlITwvc3Ryb25nPiBVbmxvY2tpbmcgU3RpY2t5IE5vdGUgQ2x1ZSBcIiR7Y2hhbGxlbmdlLmNvZGVDaGFyfVwiLi4uYCxcbiAgICAgICAgICAgICdvaydcbiAgICAgICAgICApO1xuICAgICAgICAgIHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgICAgIGlmICh0aGlzLmFjdGl2ZU1vZGFsTmFtZSAhPT0gYGNoYWxsZW5nZV8ke2NoYWxsZW5nZS5pZH1gKSByZXR1cm47XG4gICAgICAgICAgICBhZHZhbmNlVG9OZXh0KCk7XG4gICAgICAgICAgfSwgOTAwKTtcbiAgICAgICAgfVxuICAgICAgfTtcblxuICAgICAgdGhpcy5yZW5kZXJRdWVzdGlvblBheWxvYWQoXG4gICAgICAgIGJvZHlFbCxcbiAgICAgICAgY3VycmVudFF1ZXN0aW9uLFxuICAgICAgICAoKSA9PiBoYW5kbGVRdWVzdGlvblN1Y2Nlc3MoKSxcbiAgICAgICAgKCkgPT4gaGFuZGxlTWlzdGFrZShjdXJyZW50UXVlc3Rpb24pLFxuICAgICAgICAoKSA9PiBhbnN3ZXJlZENvcnJlY3RseU9uQ3VycmVudCB8fCByZXZlYWxlZE9uQ3VycmVudFxuICAgICAgKTtcbiAgICB9O1xuXG4gICAgcmVuZGVyU2hlbGwoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyTG9ja0NvbXBsZXRlQW5kVHJpdmlhKFxuICAgIGJvZHlFbDogSFRNTEVsZW1lbnQsXG4gICAgY2hhbGxlbmdlOiBDaGFsbGVuZ2VEZWZpbml0aW9uLFxuICAgIHByb2dyZXNzOiBDaGFsbGVuZ2VQcm9ncmVzc1xuICApOiB2b2lkIHtcbiAgICBjb25zdCB0cml2aWEgPSBjaGFsbGVuZ2UuYm9udXNUcml2aWE7XG4gICAgbGV0IHNlbGVjdGVkVHJpdmlhSWQ6IHN0cmluZyB8IG51bGwgPSBwcm9ncmVzcy50cml2aWFBbnN3ZXJlZCA/IHRyaXZpYS5jb3JyZWN0T3B0aW9uSWQgOiBudWxsO1xuXG4gICAgY29uc3QgcmVuZGVyVmlldyA9ICgpID0+IHtcbiAgICAgIGNvbnN0IGhvbm9ySHRtbCA9IHByb2dyZXNzLmhvbm9yUm9sbFxuICAgICAgICA/IGA8ZGl2IGNsYXNzPVwiaG9ub3ItZWFybmVkLXBpbGxcIj5cdTJCNTAgRmxhd2xlc3MgU29sdmUgXHUyMDE0IEhvbm9yIFJvbGwgQmFkZ2UgRWFybmVkITwvZGl2PmBcbiAgICAgICAgOiAnJztcblxuICAgICAgY29uc3QgdHJpdmlhT3B0aW9uc0h0bWwgPSB0cml2aWEub3B0aW9uc1xuICAgICAgICAubWFwKChvcHQpID0+IHtcbiAgICAgICAgICBsZXQgc3RhdGVDbGFzcyA9ICcnO1xuICAgICAgICAgIGlmIChwcm9ncmVzcy50cml2aWFBbnN3ZXJlZCkge1xuICAgICAgICAgICAgaWYgKG9wdC5pZCA9PT0gdHJpdmlhLmNvcnJlY3RPcHRpb25JZCkgc3RhdGVDbGFzcyA9ICd0cml2aWEtcmlnaHQnO1xuICAgICAgICAgICAgZWxzZSBpZiAob3B0LmlkID09PSBzZWxlY3RlZFRyaXZpYUlkKSBzdGF0ZUNsYXNzID0gJ3RyaXZpYS13cm9uZyc7XG4gICAgICAgICAgfVxuICAgICAgICAgIHJldHVybiBgXG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cInRyaXZpYS1vcHQtYnRuICR7c3RhdGVDbGFzc31cIiBkYXRhLXRyaXZpYT1cIiR7b3B0LmlkfVwiICR7XG4gICAgICAgICAgICAgIHByb2dyZXNzLnRyaXZpYUFuc3dlcmVkID8gJ2Rpc2FibGVkJyA6ICcnXG4gICAgICAgICAgICB9PlxuICAgICAgICAgICAgICAke29wdC50ZXh0fVxuICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgYDtcbiAgICAgICAgfSlcbiAgICAgICAgLmpvaW4oJycpO1xuXG4gICAgICBjb25zdCB0cml2aWFSZXN1bHRIdG1sID0gcHJvZ3Jlc3MudHJpdmlhQW5zd2VyZWRcbiAgICAgICAgPyBgXG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRyaXZpYS1mYWN0LWJveCAke3Byb2dyZXNzLnRyaXZpYUNvcnJlY3QgPyAnY29ycmVjdCcgOiAnJ31cIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0cml2aWEtZmFjdC1oZWFkXCI+XG4gICAgICAgICAgICAgICR7cHJvZ3Jlc3MudHJpdmlhQ29ycmVjdCA/ICdcdUQ4M0NcdURGOEEgQk9OVVMgKzI1ISBUcml2aWEgR2VuaXVzIScgOiAnXHVEODNEXHVEQ0ExIENvb2wgTWF0aCBGYWN0ISd9XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxwPiR7dHJpdmlhLmZ1bkZhY3R9PC9wPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICBgXG4gICAgICAgIDogJyc7XG5cbiAgICAgIGJvZHlFbC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJsb2NrLXVubG9ja2VkLWhlcm9cIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RpY2t5LXByZXZpZXctYmFkZ2VcIiBzdHlsZT1cImJhY2tncm91bmQ6JHtjaGFsbGVuZ2Uuc3RpY2t5Q29sb3J9XCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInN0aWNreS1wcmV2aWV3LW51bVwiPkNMVUUgIyR7Y2hhbGxlbmdlLmlkfTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RpY2t5LXByZXZpZXctY2hhclwiPiR7Y2hhbGxlbmdlLmNvZGVDaGFyfTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibG9jay11bmxvY2tlZC1jb3B5XCI+XG4gICAgICAgICAgICA8aDM+TG9jayAjJHtjaGFsbGVuZ2UuaWR9IFVubG9ja2VkITwvaDM+XG4gICAgICAgICAgICA8cD5TdGlja3kgbm90ZSA8c3Ryb25nPlwiJHtjaGFsbGVuZ2UuY29kZUNoYXJ9XCI8L3N0cm9uZz4gaGFzIGJlZW4gYWRkZWQgdG8geW91ciBkZXNrLjwvcD5cbiAgICAgICAgICAgICR7aG9ub3JIdG1sfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICA8ZGl2IGNsYXNzPVwidHJpdmlhLWNhcmRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidHJpdmlhLWhlYWRlci1yb3dcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidHJpdmlhLWNoaXBcIj5cdTI3MjggQk9OVVMgTUFUSCBUUklWSUE8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInRyaXZpYS1zdWItdGFnXCI+JHtwcm9ncmVzcy50cml2aWFBbnN3ZXJlZCA/ICdDb21wbGV0ZWQnIDogJ09wdGlvbmFsICsyNSBwdHMnfTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8cCBjbGFzcz1cInRyaXZpYS1xdWVzdGlvblwiPiR7dHJpdmlhLnF1ZXN0aW9ufTwvcD5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidHJpdmlhLW9wdGlvbnNcIj4ke3RyaXZpYU9wdGlvbnNIdG1sfTwvZGl2PlxuICAgICAgICAgICR7dHJpdmlhUmVzdWx0SHRtbH1cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnMgY2VudGVyXCI+XG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJwcmltYXJ5LWJ0blwiIGlkPVwiYmFjay10by1sYWItYnRuXCI+QmFjayB0byBMYWIgXHUyMTkyPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcblxuICAgICAgYm9keUVsLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcudHJpdmlhLW9wdC1idG4nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIGlmIChwcm9ncmVzcy50cml2aWFBbnN3ZXJlZCkgcmV0dXJuO1xuICAgICAgICAgIGNvbnN0IHBpY2tlZCA9IGJ0bi5kYXRhc2V0LnRyaXZpYSB8fCAnJztcbiAgICAgICAgICBzZWxlY3RlZFRyaXZpYUlkID0gcGlja2VkO1xuICAgICAgICAgIGNvbnN0IGlzQ29ycmVjdCA9IHBpY2tlZCA9PT0gdHJpdmlhLmNvcnJlY3RPcHRpb25JZDtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblRyaXZpYVJlc3VsdChjaGFsbGVuZ2UuaWQsIGlzQ29ycmVjdCk7XG4gICAgICAgICAgaWYgKGlzQ29ycmVjdCkge1xuICAgICAgICAgICAgdGhpcy50cmlnZ2VyQ29uZmV0dGlCdXJzdCgzNCk7XG4gICAgICAgICAgICB0aGlzLnB1bHNlTW9kYWxQaXp6YXp6KCk7XG4gICAgICAgICAgfVxuICAgICAgICAgIHJlbmRlclZpZXcoKTtcbiAgICAgICAgfSk7XG4gICAgICB9KTtcblxuICAgICAgYm9keUVsLnF1ZXJ5U2VsZWN0b3IoJyNiYWNrLXRvLWxhYi1idG4nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUGxheUNsaWNrKCk7XG4gICAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgfSk7XG4gICAgfTtcblxuICAgIHJlbmRlclZpZXcoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyUXVlc3Rpb25QYXlsb2FkKFxuICAgIGJvZHlFbDogSFRNTEVsZW1lbnQsXG4gICAgcGF5bG9hZDogQ2hhbGxlbmdlUGF5bG9hZCxcbiAgICBvblN1Y2Nlc3M6ICgpID0+IHZvaWQsXG4gICAgb25NaXN0YWtlOiAoKSA9PiB2b2lkLFxuICAgIGlzTG9ja2VkOiAoKSA9PiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIHN3aXRjaCAocGF5bG9hZC5raW5kKSB7XG4gICAgICBjYXNlICd2b2NhYic6XG4gICAgICAgIHRoaXMucmVuZGVyVm9jYWJDaGFsbGVuZ2UoYm9keUVsLCBwYXlsb2FkLCBvblN1Y2Nlc3MsIG9uTWlzdGFrZSwgaXNMb2NrZWQpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ3RpbGVzJzpcbiAgICAgICAgdGhpcy5yZW5kZXJUaWxlc0NoYWxsZW5nZShib2R5RWwsIHBheWxvYWQsIG9uU3VjY2Vzcywgb25NaXN0YWtlLCBpc0xvY2tlZCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnb25lc3RlcCc6XG4gICAgICAgIHRoaXMucmVuZGVyT25lU3RlcENoYWxsZW5nZShib2R5RWwsIHBheWxvYWQsIG9uU3VjY2Vzcywgb25NaXN0YWtlLCBpc0xvY2tlZCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnbWlzdGFrZSc6XG4gICAgICAgIHRoaXMucmVuZGVyTWlzdGFrZUNoYWxsZW5nZShib2R5RWwsIHBheWxvYWQsIG9uU3VjY2Vzcywgb25NaXN0YWtlLCBpc0xvY2tlZCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnbnVtYmVybGluZSc6XG4gICAgICAgIHRoaXMucmVuZGVyTnVtYmVyTGluZUNoYWxsZW5nZShib2R5RWwsIHBheWxvYWQsIG9uU3VjY2Vzcywgb25NaXN0YWtlLCBpc0xvY2tlZCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnc29sdXRpb25zZXQnOlxuICAgICAgICB0aGlzLnJlbmRlclNvbHV0aW9uU2V0Q2hhbGxlbmdlKGJvZHlFbCwgcGF5bG9hZCwgb25TdWNjZXNzLCBvbk1pc3Rha2UsIGlzTG9ja2VkKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICd0eXBlaW4nOlxuICAgICAgICB0aGlzLnJlbmRlclR5cGVJbkNoYWxsZW5nZShib2R5RWwsIHBheWxvYWQsIG9uU3VjY2Vzcywgb25NaXN0YWtlLCBpc0xvY2tlZCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnbWNxJzpcbiAgICAgICAgdGhpcy5yZW5kZXJNY3FDaGFsbGVuZ2UoYm9keUVsLCBwYXlsb2FkLCBvblN1Y2Nlc3MsIG9uTWlzdGFrZSwgaXNMb2NrZWQpO1xuICAgICAgICBicmVhaztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGV2YWx1YXRlSW5lcXVhbGl0eVJ1bGUocmF3OiBzdHJpbmcsIHJ1bGU6IEluZXF1YWxpdHlSdWxlKTogYm9vbGVhbiB7XG4gICAgY29uc3QgY2xlYW5lZCA9IHJhdy50cmltKCk7XG4gICAgaWYgKCFjbGVhbmVkKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgdmFsID0gTnVtYmVyKGNsZWFuZWQpO1xuICAgIGlmICghTnVtYmVyLmlzRmluaXRlKHZhbCkpIHJldHVybiBmYWxzZTtcbiAgICBpZiAocnVsZS5pbnRlZ2VyT25seSAmJiAhTnVtYmVyLmlzSW50ZWdlcih2YWwpKSByZXR1cm4gZmFsc2U7XG4gICAgc3dpdGNoIChydWxlLm9wKSB7XG4gICAgICBjYXNlICc+JzpcbiAgICAgICAgcmV0dXJuIHZhbCA+IHJ1bGUuYm91bmRhcnk7XG4gICAgICBjYXNlICc+PSc6XG4gICAgICAgIHJldHVybiB2YWwgPj0gcnVsZS5ib3VuZGFyeTtcbiAgICAgIGNhc2UgJzwnOlxuICAgICAgICByZXR1cm4gdmFsIDwgcnVsZS5ib3VuZGFyeTtcbiAgICAgIGNhc2UgJzw9JzpcbiAgICAgICAgcmV0dXJuIHZhbCA8PSBydWxlLmJvdW5kYXJ5O1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVHlwZUluQ2hhbGxlbmdlKFxuICAgIGJvZHlFbDogSFRNTEVsZW1lbnQsXG4gICAgZGF0YTogVHlwZUluQ2hhbGxlbmdlRGF0YSxcbiAgICBvblN1Y2Nlc3M6ICgpID0+IHZvaWQsXG4gICAgb25NaXN0YWtlOiAoKSA9PiB2b2lkLFxuICAgIGlzTG9ja2VkOiAoKSA9PiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGJvZHlFbC5pbm5lckhUTUwgPSBgXG4gICAgICA8cCBjbGFzcz1cInByb21wdC10ZXh0XCI+JHtkYXRhLnByb21wdH08L3A+XG4gICAgICAke2RhdGEuZGlzcGxheU1hdGggPyBgPGRpdiBjbGFzcz1cImNoYWxrLWRpc3BsYXlcIj4ke2RhdGEuZGlzcGxheU1hdGh9PC9kaXY+YCA6ICcnfVxuICAgICAgPGRpdiBjbGFzcz1cInR5cGVpbi1jYXJkXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0eXBlaW4tYmFkZ2VcIj5cdTIzMjhcdUZFMEYgVFlQRSBZT1VSIEFOU1dFUjwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwib25lc3RlcC1pbnB1dC1yb3dcIj5cbiAgICAgICAgICAke2RhdGEuaW5wdXRQcmVmaXggPyBgPGxhYmVsIGNsYXNzPVwib25lc3RlcC1sYWJlbFwiIGZvcj1cInR5cGVpbi1pbnB1dFwiPiR7ZGF0YS5pbnB1dFByZWZpeH08L2xhYmVsPmAgOiAnJ31cbiAgICAgICAgICA8aW5wdXRcbiAgICAgICAgICAgIGlkPVwidHlwZWluLWlucHV0XCJcbiAgICAgICAgICAgIGNsYXNzPVwiY2hhbGstaW5wdXQgdHlwZWluLWlucHV0XCJcbiAgICAgICAgICAgIHR5cGU9XCJ0ZXh0XCJcbiAgICAgICAgICAgIGlucHV0bW9kZT1cIiR7ZGF0YS5pbnB1dE1vZGUgPT09ICdudW1lcmljJyA/ICdkZWNpbWFsJyA6ICd0ZXh0J31cIlxuICAgICAgICAgICAgYXV0b2NvbXBsZXRlPVwib2ZmXCJcbiAgICAgICAgICAgIHNwZWxsY2hlY2s9XCJmYWxzZVwiXG4gICAgICAgICAgICBwbGFjZWhvbGRlcj1cIiR7ZGF0YS5wbGFjZWhvbGRlciA/PyAnVHlwZSBhbnN3ZXIuLi4nfVwiXG4gICAgICAgICAgLz5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0eXBlaW4taGludC10aXBcIj5QcmVzcyBFbnRlciBvciB0YXAgU3VibWl0IEFuc3dlcjwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cInByaW1hcnktYnRuXCIgaWQ9XCJ0eXBlaW4tc3VibWl0XCI+U3VibWl0IEFuc3dlcjwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIGNvbnN0IGlucHV0RWwgPSBib2R5RWwucXVlcnlTZWxlY3RvcignI3R5cGVpbi1pbnB1dCcpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gICAgd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaW5wdXRFbD8uZm9jdXMoKTtcbiAgICB9LCA0MCk7XG5cbiAgICBjb25zdCBzdWJtaXQgPSAoKSA9PiB7XG4gICAgICBpZiAoaXNMb2NrZWQoKSkgcmV0dXJuO1xuICAgICAgY29uc3QgcmF3ID0gaW5wdXRFbC52YWx1ZS50cmltKCk7XG4gICAgICBpZiAoIXJhdykge1xuICAgICAgICBvbk1pc3Rha2UoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBsZXQgaXNSaWdodCA9IGZhbHNlO1xuICAgICAgaWYgKGRhdGEuaW5lcXVhbGl0eVJ1bGUpIHtcbiAgICAgICAgaXNSaWdodCA9IHRoaXMuZXZhbHVhdGVJbmVxdWFsaXR5UnVsZShyYXcsIGRhdGEuaW5lcXVhbGl0eVJ1bGUpO1xuICAgICAgfSBlbHNlIGlmIChkYXRhLmFjY2VwdGVkQW5zd2VycyAmJiBkYXRhLmFjY2VwdGVkQW5zd2Vycy5sZW5ndGggPiAwKSB7XG4gICAgICAgIGNvbnN0IG5vcm1hbGl6ZWQgPSByYXcudG9Mb3dlckNhc2UoKS5yZXBsYWNlKC9cXHMrL2csICcnKTtcbiAgICAgICAgaXNSaWdodCA9IGRhdGEuYWNjZXB0ZWRBbnN3ZXJzLnNvbWUoKGFucykgPT4gYW5zLnRvTG93ZXJDYXNlKCkucmVwbGFjZSgvXFxzKy9nLCAnJykgPT09IG5vcm1hbGl6ZWQpO1xuICAgICAgfVxuXG4gICAgICBpZiAoaXNSaWdodCkge1xuICAgICAgICBpbnB1dEVsLmRpc2FibGVkID0gdHJ1ZTtcbiAgICAgICAgb25TdWNjZXNzKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBvbk1pc3Rha2UoKTtcbiAgICAgICAgaW5wdXRFbC5zZWxlY3QoKTtcbiAgICAgIH1cbiAgICB9O1xuXG4gICAgYm9keUVsLnF1ZXJ5U2VsZWN0b3IoJyN0eXBlaW4tc3VibWl0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgc3VibWl0KTtcbiAgICBpbnB1dEVsLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKGUua2V5ID09PSAnRW50ZXInKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgc3VibWl0KCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlck1jcUNoYWxsZW5nZShcbiAgICBib2R5RWw6IEhUTUxFbGVtZW50LFxuICAgIGRhdGE6IE11bHRpcGxlQ2hvaWNlQ2hhbGxlbmdlRGF0YSxcbiAgICBvblN1Y2Nlc3M6ICgpID0+IHZvaWQsXG4gICAgb25NaXN0YWtlOiAoKSA9PiB2b2lkLFxuICAgIGlzTG9ja2VkOiAoKSA9PiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGxldCBzZWxlY3RlZElkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcblxuICAgIGNvbnN0IHJlbmRlciA9ICgpID0+IHtcbiAgICAgIGJvZHlFbC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxwIGNsYXNzPVwicHJvbXB0LXRleHRcIj4ke2RhdGEucHJvbXB0fTwvcD5cbiAgICAgICAgJHtkYXRhLmRpc3BsYXlNYXRoID8gYDxkaXYgY2xhc3M9XCJjaGFsay1kaXNwbGF5XCI+JHtkYXRhLmRpc3BsYXlNYXRofTwvZGl2PmAgOiAnJ31cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1jcS1saXN0XCI+XG4gICAgICAgICAgJHtkYXRhLm9wdGlvbnNcbiAgICAgICAgICAgIC5tYXAoXG4gICAgICAgICAgICAgIChvcHQsIGlkeCkgPT4gYFxuICAgICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImV4cC1jYXJkIG1jcS1vcHQgJHtzZWxlY3RlZElkID09PSBvcHQuaWQgPyAnc2VsZWN0ZWQnIDogJyd9XCIgZGF0YS1vcHQ9XCIke29wdC5pZH1cIj5cbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInN0ZXAtdGFnXCI+JHtTdHJpbmcuZnJvbUNoYXJDb2RlKDY1ICsgaWR4KX08L3NwYW4+XG4gICAgICAgICAgICAgICAgPHNwYW4+JHtvcHQudGV4dH08L3NwYW4+XG4gICAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgYFxuICAgICAgICAgICAgKVxuICAgICAgICAgICAgLmpvaW4oJycpfVxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cInByaW1hcnktYnRuXCIgaWQ9XCJtY3EtY2hlY2tcIj5TdWJtaXQgQW5zd2VyPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcblxuICAgICAgYm9keUVsLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcubWNxLW9wdCcpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgaWYgKGlzTG9ja2VkKCkpIHJldHVybjtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblBsYXlDbGljaygpO1xuICAgICAgICAgIHNlbGVjdGVkSWQgPSBidG4uZGF0YXNldC5vcHQgfHwgbnVsbDtcbiAgICAgICAgICByZW5kZXIoKTtcbiAgICAgICAgfSk7XG4gICAgICB9KTtcblxuICAgICAgYm9keUVsLnF1ZXJ5U2VsZWN0b3IoJyNtY3EtY2hlY2snKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGlmIChpc0xvY2tlZCgpKSByZXR1cm47XG4gICAgICAgIGlmIChzZWxlY3RlZElkID09PSBkYXRhLmNvcnJlY3RPcHRpb25JZCkge1xuICAgICAgICAgIG9uU3VjY2VzcygpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIG9uTWlzdGFrZSgpO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9O1xuXG4gICAgcmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclZvY2FiQ2hhbGxlbmdlKFxuICAgIGJvZHlFbDogSFRNTEVsZW1lbnQsXG4gICAgZGF0YTogVm9jYWJDaGFsbGVuZ2VEYXRhLFxuICAgIG9uU3VjY2VzczogKCkgPT4gdm9pZCxcbiAgICBvbk1pc3Rha2U6ICgpID0+IHZvaWQsXG4gICAgaXNMb2NrZWQ6ICgpID0+IGJvb2xlYW5cbiAgKTogdm9pZCB7XG4gICAgY29uc3Qgc2xvdHM6IHsga2V5OiBrZXlvZiBWb2NhYkNoYWxsZW5nZURhdGFbJ2Fuc3dlcnMnXTsgbGFiZWw6IHN0cmluZyB9W10gPSBbXG4gICAgICB7IGtleTogJ3ZhcmlhYmxlJywgbGFiZWw6ICdWYXJpYWJsZScgfSxcbiAgICAgIHsga2V5OiAnY29lZmZpY2llbnQnLCBsYWJlbDogJ0NvZWZmaWNpZW50JyB9LFxuICAgICAgeyBrZXk6ICdjb25zdGFudCcsIGxhYmVsOiAnQ29uc3RhbnQgVGVybScgfSxcbiAgICAgIHsga2V5OiAnZXhwcmVzc2lvbicsIGxhYmVsOiAnRXhwcmVzc2lvbicgfSxcbiAgICBdO1xuXG4gICAgY29uc3QgYXNzaWduZWQ6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IG51bGw+ID0ge1xuICAgICAgdmFyaWFibGU6IG51bGwsXG4gICAgICBjb2VmZmljaWVudDogbnVsbCxcbiAgICAgIGNvbnN0YW50OiBudWxsLFxuICAgICAgZXhwcmVzc2lvbjogbnVsbCxcbiAgICB9O1xuICAgIGxldCBzZWxlY3RlZENoaXA6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuXG4gICAgY29uc3QgcmVuZGVyID0gKCkgPT4ge1xuICAgICAgY29uc3QgdXNlZENoaXBzID0gbmV3IFNldChPYmplY3QudmFsdWVzKGFzc2lnbmVkKS5maWx0ZXIoQm9vbGVhbikgYXMgc3RyaW5nW10pO1xuICAgICAgYm9keUVsLmlubmVySFRNTCA9IGBcbiAgICAgICAgPHAgY2xhc3M9XCJwcm9tcHQtdGV4dFwiPiR7ZGF0YS5wcm9tcHR9PC9wPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2hhbGstZGlzcGxheVwiPiR7ZGF0YS5leHByZXNzaW9ufTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwidm9jYWItYmFuay1sYWJlbFwiPjEuIFRhcCBhIHBpZWNlIGJlbG93LCB0aGVuIHRhcCBpdHMgbWF0Y2hpbmcgbGFiZWw6PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjaGlwLWJhbmtcIj5cbiAgICAgICAgICAke2RhdGEuY2hpcHNcbiAgICAgICAgICAgIC5tYXAoKGNoaXApID0+IHtcbiAgICAgICAgICAgICAgY29uc3QgaXNVc2VkID0gdXNlZENoaXBzLmhhcyhjaGlwKTtcbiAgICAgICAgICAgICAgY29uc3QgaXNTZWwgPSBzZWxlY3RlZENoaXAgPT09IGNoaXA7XG4gICAgICAgICAgICAgIHJldHVybiBgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJtYXRoLWNoaXAgJHtpc1NlbCA/ICdzZWxlY3RlZCcgOiAnJ30gJHtpc1VzZWQgPyAndXNlZCcgOiAnJ31cIiBkYXRhLWNoaXA9XCIke2NoaXB9XCI+JHtjaGlwfTwvYnV0dG9uPmA7XG4gICAgICAgICAgICB9KVxuICAgICAgICAgICAgLmpvaW4oJycpfVxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInZvY2FiLWdyaWRcIj5cbiAgICAgICAgICAke3Nsb3RzXG4gICAgICAgICAgICAubWFwKChzKSA9PiB7XG4gICAgICAgICAgICAgIGNvbnN0IHZhbCA9IGFzc2lnbmVkW3Mua2V5XTtcbiAgICAgICAgICAgICAgcmV0dXJuIGBcbiAgICAgICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cInZvY2FiLXNsb3QgJHt2YWwgPyAnZmlsbGVkJyA6ICcnfVwiIGRhdGEtc2xvdD1cIiR7cy5rZXl9XCI+XG4gICAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInZvY2FiLXNsb3QtbGFiZWxcIj4ke3MubGFiZWx9PC9zcGFuPlxuICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ2b2NhYi1zbG90LXZhbFwiPiR7dmFsID8/ICdUYXAgdG8gcGxhY2UnfTwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgICAgYDtcbiAgICAgICAgICAgIH0pXG4gICAgICAgICAgICAuam9pbignJyl9XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwic2Vjb25kYXJ5LWJ0blwiIGlkPVwidm9jYWItY2xlYXJcIj5DbGVhcjwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwicHJpbWFyeS1idG5cIiBpZD1cInZvY2FiLWNoZWNrXCI+Q2hlY2sgQW5zd2VyPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcblxuICAgICAgYm9keUVsLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcubWF0aC1jaGlwJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICBpZiAoaXNMb2NrZWQoKSkgcmV0dXJuO1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUGxheUNsaWNrKCk7XG4gICAgICAgICAgY29uc3QgY2hpcCA9IGJ0bi5kYXRhc2V0LmNoaXAgfHwgJyc7XG4gICAgICAgICAgc2VsZWN0ZWRDaGlwID0gc2VsZWN0ZWRDaGlwID09PSBjaGlwID8gbnVsbCA6IGNoaXA7XG4gICAgICAgICAgcmVuZGVyKCk7XG4gICAgICAgIH0pO1xuICAgICAgfSk7XG5cbiAgICAgIGJvZHlFbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLnZvY2FiLXNsb3QnKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIGlmIChpc0xvY2tlZCgpKSByZXR1cm47XG4gICAgICAgICAgdGhpcy5jYWxsYmFja3Mub25QbGF5Q2xpY2soKTtcbiAgICAgICAgICBjb25zdCBzbG90S2V5ID0gYnRuLmRhdGFzZXQuc2xvdCB8fCAnJztcbiAgICAgICAgICBpZiAoc2VsZWN0ZWRDaGlwKSB7XG4gICAgICAgICAgICBPYmplY3Qua2V5cyhhc3NpZ25lZCkuZm9yRWFjaCgoaykgPT4ge1xuICAgICAgICAgICAgICBpZiAoYXNzaWduZWRba10gPT09IHNlbGVjdGVkQ2hpcCkgYXNzaWduZWRba10gPSBudWxsO1xuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICBhc3NpZ25lZFtzbG90S2V5XSA9IHNlbGVjdGVkQ2hpcDtcbiAgICAgICAgICAgIHNlbGVjdGVkQ2hpcCA9IG51bGw7XG4gICAgICAgICAgICByZW5kZXIoKTtcbiAgICAgICAgICB9IGVsc2UgaWYgKGFzc2lnbmVkW3Nsb3RLZXldKSB7XG4gICAgICAgICAgICBhc3NpZ25lZFtzbG90S2V5XSA9IG51bGw7XG4gICAgICAgICAgICByZW5kZXIoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgfSk7XG5cbiAgICAgIGJvZHlFbC5xdWVyeVNlbGVjdG9yKCcjdm9jYWItY2xlYXInKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGlmIChpc0xvY2tlZCgpKSByZXR1cm47XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUGxheUNsaWNrKCk7XG4gICAgICAgIE9iamVjdC5rZXlzKGFzc2lnbmVkKS5mb3JFYWNoKChrKSA9PiAoYXNzaWduZWRba10gPSBudWxsKSk7XG4gICAgICAgIHNlbGVjdGVkQ2hpcCA9IG51bGw7XG4gICAgICAgIHJlbmRlcigpO1xuICAgICAgfSk7XG5cbiAgICAgIGJvZHlFbC5xdWVyeVNlbGVjdG9yKCcjdm9jYWItY2hlY2snKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGlmIChpc0xvY2tlZCgpKSByZXR1cm47XG4gICAgICAgIGNvbnN0IG9rID1cbiAgICAgICAgICBhc3NpZ25lZC52YXJpYWJsZSA9PT0gZGF0YS5hbnN3ZXJzLnZhcmlhYmxlICYmXG4gICAgICAgICAgYXNzaWduZWQuY29lZmZpY2llbnQgPT09IGRhdGEuYW5zd2Vycy5jb2VmZmljaWVudCAmJlxuICAgICAgICAgIGFzc2lnbmVkLmNvbnN0YW50ID09PSBkYXRhLmFuc3dlcnMuY29uc3RhbnQgJiZcbiAgICAgICAgICBhc3NpZ25lZC5leHByZXNzaW9uID09PSBkYXRhLmFuc3dlcnMuZXhwcmVzc2lvbjtcbiAgICAgICAgaWYgKG9rKSB7XG4gICAgICAgICAgb25TdWNjZXNzKCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgb25NaXN0YWtlKCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH07XG5cbiAgICByZW5kZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVGlsZVNpZGVTdmcoc2lkZTogVGlsZVNpZGUpOiBzdHJpbmcge1xuICAgIGNvbnN0IHJlY3RzOiBzdHJpbmdbXSA9IFtdO1xuICAgIGxldCB4ID0gNjtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNpZGUucG9zWDsgaSsrKSB7XG4gICAgICByZWN0cy5wdXNoKFxuICAgICAgICBgPHJlY3QgeD1cIiR7eH1cIiB5PVwiOFwiIHdpZHRoPVwiMTZcIiBoZWlnaHQ9XCI0NFwiIHJ4PVwiM1wiIGZpbGw9XCIjM2JiMjczXCIgc3Ryb2tlPVwiIzE4NWMzOVwiIHN0cm9rZS13aWR0aD1cIjEuNVwiLz5cbiAgICAgICAgIDx0ZXh0IHg9XCIke3ggKyA4fVwiIHk9XCIzNFwiIHRleHQtYW5jaG9yPVwibWlkZGxlXCIgZmlsbD1cIiNmZmZcIiBmb250LXNpemU9XCIxMVwiIGZvbnQtZmFtaWx5PVwiU3BhY2VNb25vLCBtb25vc3BhY2VcIj54PC90ZXh0PmBcbiAgICAgICk7XG4gICAgICB4ICs9IDIwO1xuICAgIH1cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNpZGUubmVnWDsgaSsrKSB7XG4gICAgICByZWN0cy5wdXNoKFxuICAgICAgICBgPHJlY3QgeD1cIiR7eH1cIiB5PVwiOFwiIHdpZHRoPVwiMTZcIiBoZWlnaHQ9XCI0NFwiIHJ4PVwiM1wiIGZpbGw9XCIjZTA1MjUyXCIgc3Ryb2tlPVwiIzdkMWYxZlwiIHN0cm9rZS13aWR0aD1cIjEuNVwiLz5cbiAgICAgICAgIDx0ZXh0IHg9XCIke3ggKyA4fVwiIHk9XCIzNFwiIHRleHQtYW5jaG9yPVwibWlkZGxlXCIgZmlsbD1cIiNmZmZcIiBmb250LXNpemU9XCIxMFwiIGZvbnQtZmFtaWx5PVwiU3BhY2VNb25vLCBtb25vc3BhY2VcIj4teDwvdGV4dD5gXG4gICAgICApO1xuICAgICAgeCArPSAyMDtcbiAgICB9XG4gICAgY29uc3QgdW5pdFN0YXJ0WCA9IHggKyAoeCA+IDYgPyA0IDogMCk7XG4gICAgbGV0IGlkeCA9IDA7XG4gICAgY29uc3QgZHJhd1VuaXQgPSAocG9zOiBib29sZWFuKSA9PiB7XG4gICAgICBjb25zdCBjb2wgPSBNYXRoLmZsb29yKGlkeCAvIDMpO1xuICAgICAgY29uc3Qgcm93ID0gaWR4ICUgMztcbiAgICAgIGNvbnN0IHV4ID0gdW5pdFN0YXJ0WCArIGNvbCAqIDE3O1xuICAgICAgY29uc3QgdXkgPSA4ICsgcm93ICogMTY7XG4gICAgICBjb25zdCBmaWxsID0gcG9zID8gJyNmNmM4NDQnIDogJyNlMDUyNTInO1xuICAgICAgY29uc3Qgc3Ryb2tlID0gcG9zID8gJyM4YTY4MTAnIDogJyM3ZDFmMWYnO1xuICAgICAgY29uc3QgbGFiZWwgPSBwb3MgPyAnKzEnIDogJy0xJztcbiAgICAgIHJlY3RzLnB1c2goXG4gICAgICAgIGA8cmVjdCB4PVwiJHt1eH1cIiB5PVwiJHt1eX1cIiB3aWR0aD1cIjE0XCIgaGVpZ2h0PVwiMTRcIiByeD1cIjIuNVwiIGZpbGw9XCIke2ZpbGx9XCIgc3Ryb2tlPVwiJHtzdHJva2V9XCIgc3Ryb2tlLXdpZHRoPVwiMS4zXCIvPlxuICAgICAgICAgPHRleHQgeD1cIiR7dXggKyA3fVwiIHk9XCIke3V5ICsgMTB9XCIgdGV4dC1hbmNob3I9XCJtaWRkbGVcIiBmaWxsPVwiJHtwb3MgPyAnIzM4MjkwNScgOiAnI2ZmZid9XCIgZm9udC1zaXplPVwiNy41XCIgZm9udC1mYW1pbHk9XCJTcGFjZU1vbm8sIG1vbm9zcGFjZVwiPiR7bGFiZWx9PC90ZXh0PmBcbiAgICAgICk7XG4gICAgICBpZHgrKztcbiAgICB9O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc2lkZS5wb3NPbmU7IGkrKykgZHJhd1VuaXQodHJ1ZSk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzaWRlLm5lZ09uZTsgaSsrKSBkcmF3VW5pdChmYWxzZSk7XG4gICAgcmV0dXJuIHJlY3RzLmpvaW4oJycpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUaWxlc0NoYWxsZW5nZShcbiAgICBib2R5RWw6IEhUTUxFbGVtZW50LFxuICAgIGRhdGE6IFRpbGVzQ2hhbGxlbmdlRGF0YSxcbiAgICBvblN1Y2Nlc3M6ICgpID0+IHZvaWQsXG4gICAgb25NaXN0YWtlOiAoKSA9PiB2b2lkLFxuICAgIGlzTG9ja2VkOiAoKSA9PiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGxldCBzZWxlY3RlZElkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcblxuICAgIGNvbnN0IHJlbmRlciA9ICgpID0+IHtcbiAgICAgIGJvZHlFbC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxwIGNsYXNzPVwicHJvbXB0LXRleHRcIj4ke2RhdGEucHJvbXB0fTwvcD5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNoYWxrLWRpc3BsYXlcIj4ke2RhdGEuZXF1YXRpb259PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0aWxlLWxlZ2VuZFwiPlxuICAgICAgICAgIDxzcGFuPjxpIGNsYXNzPVwic3dhdGNoIHN3YXRjaC14XCI+PC9pPiBHcmVlbiBiYXIgPSAreDwvc3Bhbj5cbiAgICAgICAgICA8c3Bhbj48aSBjbGFzcz1cInN3YXRjaCBzd2F0Y2gtb25lXCI+PC9pPiBZZWxsb3cgc3F1YXJlID0gKzE8L3NwYW4+XG4gICAgICAgICAgPHNwYW4+PGkgY2xhc3M9XCJzd2F0Y2ggc3dhdGNoLW5lZ1wiPjwvaT4gUmVkIHRpbGUgPSBuZWdhdGl2ZSAoLTEpPC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInRpbGVzLWdyaWRcIj5cbiAgICAgICAgICAke2RhdGEub3B0aW9uc1xuICAgICAgICAgICAgLm1hcChcbiAgICAgICAgICAgICAgKG9wdCkgPT4gYFxuICAgICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cInRpbGUtb3B0aW9uLWNhcmQgJHtzZWxlY3RlZElkID09PSBvcHQuaWQgPyAnc2VsZWN0ZWQnIDogJyd9XCIgZGF0YS1vcHQ9XCIke29wdC5pZH1cIj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwidGlsZS1vcHRpb24tdGl0bGVcIj4ke29wdC5sYWJlbH08L2Rpdj5cbiAgICAgICAgICAgICAgICA8c3ZnIHZpZXdCb3g9XCIwIDAgMjUwIDYyXCIgY2xhc3M9XCJ0aWxlLW1hdC1zdmdcIiBhcmlhLWxhYmVsPVwiJHtvcHQubGFiZWx9XCI+XG4gICAgICAgICAgICAgICAgICA8cmVjdCB4PVwiMlwiIHk9XCIyXCIgd2lkdGg9XCIxMTRcIiBoZWlnaHQ9XCI1OFwiIHJ4PVwiNlwiIGZpbGw9XCIjMjA0MjM1XCIgc3Ryb2tlPVwiIzg1YTg5OFwiIHN0cm9rZS13aWR0aD1cIjEuNVwiLz5cbiAgICAgICAgICAgICAgICAgIDx0ZXh0IHg9XCIxMjVcIiB5PVwiMzdcIiB0ZXh0LWFuY2hvcj1cIm1pZGRsZVwiIGZpbGw9XCIjZmZlNTY2XCIgZm9udC1zaXplPVwiMjBcIiBmb250LWZhbWlseT1cIlNwYWNlTW9ubywgbW9ub3NwYWNlXCI+PTwvdGV4dD5cbiAgICAgICAgICAgICAgICAgIDxyZWN0IHg9XCIxMzRcIiB5PVwiMlwiIHdpZHRoPVwiMTE0XCIgaGVpZ2h0PVwiNThcIiByeD1cIjZcIiBmaWxsPVwiIzIwNDIzNVwiIHN0cm9rZT1cIiM4NWE4OThcIiBzdHJva2Utd2lkdGg9XCIxLjVcIi8+XG4gICAgICAgICAgICAgICAgICA8ZyB0cmFuc2Zvcm09XCJ0cmFuc2xhdGUoMiwgMClcIj4ke3RoaXMucmVuZGVyVGlsZVNpZGVTdmcob3B0LmxlZnQpfTwvZz5cbiAgICAgICAgICAgICAgICAgIDxnIHRyYW5zZm9ybT1cInRyYW5zbGF0ZSgxMzQsIDApXCI+JHt0aGlzLnJlbmRlclRpbGVTaWRlU3ZnKG9wdC5yaWdodCl9PC9nPlxuICAgICAgICAgICAgICAgIDwvc3ZnPlxuICAgICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgIGBcbiAgICAgICAgICAgIClcbiAgICAgICAgICAgIC5qb2luKCcnKX1cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zXCI+XG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJwcmltYXJ5LWJ0blwiIGlkPVwidGlsZXMtY2hlY2tcIj5DaGVjayBNb2RlbDwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG5cbiAgICAgIGJvZHlFbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLnRpbGUtb3B0aW9uLWNhcmQnKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIGlmIChpc0xvY2tlZCgpKSByZXR1cm47XG4gICAgICAgICAgdGhpcy5jYWxsYmFja3Mub25QbGF5Q2xpY2soKTtcbiAgICAgICAgICBzZWxlY3RlZElkID0gYnRuLmRhdGFzZXQub3B0IHx8IG51bGw7XG4gICAgICAgICAgcmVuZGVyKCk7XG4gICAgICAgIH0pO1xuICAgICAgfSk7XG5cbiAgICAgIGJvZHlFbC5xdWVyeVNlbGVjdG9yKCcjdGlsZXMtY2hlY2snKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGlmIChpc0xvY2tlZCgpKSByZXR1cm47XG4gICAgICAgIGlmIChzZWxlY3RlZElkID09PSBkYXRhLmNvcnJlY3RPcHRpb25JZCkge1xuICAgICAgICAgIG9uU3VjY2VzcygpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIG9uTWlzdGFrZSgpO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9O1xuXG4gICAgcmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlck9uZVN0ZXBDaGFsbGVuZ2UoXG4gICAgYm9keUVsOiBIVE1MRWxlbWVudCxcbiAgICBkYXRhOiBPbmVTdGVwQ2hhbGxlbmdlRGF0YSxcbiAgICBvblN1Y2Nlc3M6ICgpID0+IHZvaWQsXG4gICAgb25NaXN0YWtlOiAoKSA9PiB2b2lkLFxuICAgIGlzTG9ja2VkOiAoKSA9PiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGJvZHlFbC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwic3RvcnktY2FyZFwiPlx1RDgzQ1x1REZDMCAke2RhdGEuc3Rvcnl9PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiY2hhbGstZGlzcGxheVwiPiR7ZGF0YS5lcXVhdGlvbn08L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJvbmVzdGVwLWlucHV0LXJvd1wiPlxuICAgICAgICA8bGFiZWwgY2xhc3M9XCJvbmVzdGVwLWxhYmVsXCIgZm9yPVwib25lc3RlcC1pbnB1dFwiPiR7ZGF0YS52YXJpYWJsZX0gPTwvbGFiZWw+XG4gICAgICAgIDxpbnB1dCBpZD1cIm9uZXN0ZXAtaW5wdXRcIiBjbGFzcz1cImNoYWxrLWlucHV0XCIgdHlwZT1cInRleHRcIiBpbnB1dG1vZGU9XCJudW1lcmljXCIgYXV0b2NvbXBsZXRlPVwib2ZmXCIgcGxhY2Vob2xkZXI9XCI/XCIgLz5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cInF1aWNrLXBpY2stbGFiZWxcIj5UeXBlIHlvdXIgYW5zd2VyIGFib3ZlIG9yIHRhcCBhIHF1aWNrLXBpY2sgdmFsdWU6PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwicXVpY2stcGljay1yb3dcIj5cbiAgICAgICAgJHtkYXRhLnF1aWNrQ2hvaWNlc1xuICAgICAgICAgIC5tYXAoKHZhbCkgPT4gYDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwicXVpY2stYnRuXCIgZGF0YS12YWw9XCIke3ZhbH1cIj4ke2RhdGEudmFyaWFibGV9ID0gJHt2YWx9PC9idXR0b24+YClcbiAgICAgICAgICAuam9pbignJyl9XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zXCI+XG4gICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwicHJpbWFyeS1idG5cIiBpZD1cIm9uZXN0ZXAtY2hlY2tcIj5DaGVjayBTb2x1dGlvbjwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIGNvbnN0IGlucHV0RWwgPSBib2R5RWwucXVlcnlTZWxlY3RvcignI29uZXN0ZXAtaW5wdXQnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICAgIHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IGlucHV0RWw/LmZvY3VzKCksIDQwKTtcblxuICAgIGJvZHlFbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLnF1aWNrLWJ0bicpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBpZiAoaXNMb2NrZWQoKSkgcmV0dXJuO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblBsYXlDbGljaygpO1xuICAgICAgICBpbnB1dEVsLnZhbHVlID0gYnRuLmRhdGFzZXQudmFsIHx8ICcnO1xuICAgICAgICBib2R5RWwucXVlcnlTZWxlY3RvckFsbCgnLnF1aWNrLWJ0bicpLmZvckVhY2goKGIpID0+IGIuY2xhc3NMaXN0LnJlbW92ZSgnc2VsZWN0ZWQnKSk7XG4gICAgICAgIGJ0bi5jbGFzc0xpc3QuYWRkKCdzZWxlY3RlZCcpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBzdWJtaXQgPSAoKSA9PiB7XG4gICAgICBpZiAoaXNMb2NrZWQoKSkgcmV0dXJuO1xuICAgICAgY29uc3QgcmF3ID0gaW5wdXRFbC52YWx1ZS50cmltKCk7XG4gICAgICBjb25zdCBwYXJzZWQgPSBOdW1iZXIocmF3KTtcbiAgICAgIGlmIChyYXcgIT09ICcnICYmIE51bWJlci5pc0Zpbml0ZShwYXJzZWQpICYmIHBhcnNlZCA9PT0gZGF0YS5hbnN3ZXIpIHtcbiAgICAgICAgaW5wdXRFbC5kaXNhYmxlZCA9IHRydWU7XG4gICAgICAgIG9uU3VjY2VzcygpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgb25NaXN0YWtlKCk7XG4gICAgICB9XG4gICAgfTtcblxuICAgIGJvZHlFbC5xdWVyeVNlbGVjdG9yKCcjb25lc3RlcC1jaGVjaycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIHN1Ym1pdCk7XG4gICAgaW5wdXRFbC5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmIChlLmtleSA9PT0gJ0VudGVyJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHN1Ym1pdCgpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJNaXN0YWtlQ2hhbGxlbmdlKFxuICAgIGJvZHlFbDogSFRNTEVsZW1lbnQsXG4gICAgZGF0YTogTWlzdGFrZUNoYWxsZW5nZURhdGEsXG4gICAgb25TdWNjZXNzOiAoKSA9PiB2b2lkLFxuICAgIG9uTWlzdGFrZTogKCkgPT4gdm9pZCxcbiAgICBpc0xvY2tlZDogKCkgPT4gYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICBsZXQgc2VsZWN0ZWRTdGVwOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgICBsZXQgc2VsZWN0ZWRFeHA6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuXG4gICAgY29uc3QgcmVuZGVyID0gKCkgPT4ge1xuICAgICAgYm9keUVsLmlubmVySFRNTCA9IGBcbiAgICAgICAgPHAgY2xhc3M9XCJwcm9tcHQtdGV4dFwiPiR7ZGF0YS5zdHVkZW50TmFtZX0gdHJpZWQgdG8gc29sdmUgPHN0cm9uZz4ke2RhdGEuZXF1YXRpb259PC9zdHJvbmc+LCBidXQgbWFkZSBhbiBlcnJvci4gVGFwIHRoZSB3cm9uZyBzdGVwIEFORCBleHBsYWluIHRoZSBtaXN0YWtlLjwvcD5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1pc3Rha2Utc2VjdGlvbi1sYWJlbFwiPjEuIFdoaWNoIHN0ZXAgaGFzIHRoZSBtaXN0YWtlPzwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwic3RlcHMtbGlzdFwiPlxuICAgICAgICAgICR7ZGF0YS5zdGVwc1xuICAgICAgICAgICAgLm1hcChcbiAgICAgICAgICAgICAgKHMpID0+IGBcbiAgICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJzdGVwLWNhcmQgJHtzZWxlY3RlZFN0ZXAgPT09IHMuc3RlcE51bWJlciA/ICdzZWxlY3RlZCcgOiAnJ31cIiBkYXRhLXN0ZXA9XCIke3Muc3RlcE51bWJlcn1cIj5cbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInN0ZXAtdGFnXCI+JHtzLmxhYmVsfTwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInN0ZXAtbWF0aFwiPiR7cy5tYXRofTwvc3Bhbj5cbiAgICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICBgXG4gICAgICAgICAgICApXG4gICAgICAgICAgICAuam9pbignJyl9XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibWlzdGFrZS1zZWN0aW9uLWxhYmVsXCI+Mi4gV2hhdCB3ZW50IHdyb25nPzwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZXhwLWxpc3RcIj5cbiAgICAgICAgICAke2RhdGEuZXhwbGFuYXRpb25zXG4gICAgICAgICAgICAubWFwKFxuICAgICAgICAgICAgICAoZXhwKSA9PiBgXG4gICAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiZXhwLWNhcmQgJHtzZWxlY3RlZEV4cCA9PT0gZXhwLmlkID8gJ3NlbGVjdGVkJyA6ICcnfVwiIGRhdGEtZXhwPVwiJHtleHAuaWR9XCI+XG4gICAgICAgICAgICAgICAgJHtleHAudGV4dH1cbiAgICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICBgXG4gICAgICAgICAgICApXG4gICAgICAgICAgICAuam9pbignJyl9XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwicHJpbWFyeS1idG5cIiBpZD1cIm1pc3Rha2UtY2hlY2tcIj5TdWJtaXQgRGlhZ25vc2lzPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcblxuICAgICAgYm9keUVsLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcuc3RlcC1jYXJkJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICBpZiAoaXNMb2NrZWQoKSkgcmV0dXJuO1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUGxheUNsaWNrKCk7XG4gICAgICAgICAgc2VsZWN0ZWRTdGVwID0gTnVtYmVyKGJ0bi5kYXRhc2V0LnN0ZXApO1xuICAgICAgICAgIHJlbmRlcigpO1xuICAgICAgICB9KTtcbiAgICAgIH0pO1xuXG4gICAgICBib2R5RWwucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5leHAtY2FyZCcpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgaWYgKGlzTG9ja2VkKCkpIHJldHVybjtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblBsYXlDbGljaygpO1xuICAgICAgICAgIHNlbGVjdGVkRXhwID0gYnRuLmRhdGFzZXQuZXhwIHx8IG51bGw7XG4gICAgICAgICAgcmVuZGVyKCk7XG4gICAgICAgIH0pO1xuICAgICAgfSk7XG5cbiAgICAgIGJvZHlFbC5xdWVyeVNlbGVjdG9yKCcjbWlzdGFrZS1jaGVjaycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgaWYgKGlzTG9ja2VkKCkpIHJldHVybjtcbiAgICAgICAgaWYgKHNlbGVjdGVkU3RlcCA9PT0gZGF0YS53cm9uZ1N0ZXBOdW1iZXIgJiYgc2VsZWN0ZWRFeHAgPT09IGRhdGEuY29ycmVjdEV4cGxhbmF0aW9uSWQpIHtcbiAgICAgICAgICBvblN1Y2Nlc3MoKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBvbk1pc3Rha2UoKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfTtcblxuICAgIHJlbmRlcigpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJOdW1iZXJMaW5lU3ZnKGRhdGE6IE51bWJlckxpbmVDaGFsbGVuZ2VEYXRhKTogc3RyaW5nIHtcbiAgICBjb25zdCBwYWRYID0gMjg7XG4gICAgY29uc3Qgd2lkdGggPSA0NjA7XG4gICAgY29uc3QgbGluZVkgPSA0NDtcbiAgICBjb25zdCBzcGFuID0gZGF0YS5tYXggLSBkYXRhLm1pbjtcbiAgICBjb25zdCB0b1ggPSAodmFsOiBudW1iZXIpID0+IHBhZFggKyAoKHZhbCAtIGRhdGEubWluKSAvIHNwYW4pICogKHdpZHRoIC0gcGFkWCAqIDIpO1xuXG4gICAgY29uc3QgdGlja3M6IHN0cmluZ1tdID0gW107XG4gICAgZm9yIChsZXQgdiA9IGRhdGEubWluOyB2IDw9IGRhdGEubWF4OyB2KyspIHtcbiAgICAgIGNvbnN0IHR4ID0gdG9YKHYpO1xuICAgICAgdGlja3MucHVzaChgXG4gICAgICAgIDxsaW5lIHgxPVwiJHt0eH1cIiB5MT1cIiR7bGluZVkgLSA3fVwiIHgyPVwiJHt0eH1cIiB5Mj1cIiR7bGluZVkgKyA3fVwiIHN0cm9rZT1cIiNkY2VhZTNcIiBzdHJva2Utd2lkdGg9XCIyXCIvPlxuICAgICAgICA8dGV4dCB4PVwiJHt0eH1cIiB5PVwiJHtsaW5lWSArIDI0fVwiIHRleHQtYW5jaG9yPVwibWlkZGxlXCIgZmlsbD1cIiNmMmY3ZjRcIiBmb250LXNpemU9XCIxM1wiIGZvbnQtZmFtaWx5PVwiU3BhY2VNb25vLCBtb25vc3BhY2VcIj4ke3Z9PC90ZXh0PlxuICAgICAgYCk7XG4gICAgfVxuXG4gICAgY29uc3QgYnggPSB0b1goZGF0YS5ib3VuZGFyeSk7XG4gICAgY29uc3QgcmF5RW5kID0gZGF0YS5kaXJlY3Rpb24gPT09ICdyaWdodCcgPyB3aWR0aCAtIDEwIDogMTA7XG4gICAgY29uc3QgYXJyb3dIZWFkID1cbiAgICAgIGRhdGEuZGlyZWN0aW9uID09PSAncmlnaHQnXG4gICAgICAgID8gYDxwb2x5Z29uIHBvaW50cz1cIiR7d2lkdGggLSA0fSwke2xpbmVZfSAke3dpZHRoIC0gMTh9LCR7bGluZVkgLSA4fSAke3dpZHRoIC0gMTh9LCR7bGluZVkgKyA4fVwiIGZpbGw9XCIjZmZkMjRjXCIvPmBcbiAgICAgICAgOiBgPHBvbHlnb24gcG9pbnRzPVwiNCwke2xpbmVZfSAxOCwke2xpbmVZIC0gOH0gMTgsJHtsaW5lWSArIDh9XCIgZmlsbD1cIiNmZmQyNGNcIi8+YDtcblxuICAgIGNvbnN0IGNpcmNsZVN2ZyA9IGRhdGEuY2xvc2VkQ2lyY2xlXG4gICAgICA/IGA8Y2lyY2xlIGN4PVwiJHtieH1cIiBjeT1cIiR7bGluZVl9XCIgcj1cIjhcIiBmaWxsPVwiI2ZmZDI0Y1wiIHN0cm9rZT1cIiMxODM2MmFcIiBzdHJva2Utd2lkdGg9XCIyLjVcIi8+YFxuICAgICAgOiBgPGNpcmNsZSBjeD1cIiR7Ynh9XCIgY3k9XCIke2xpbmVZfVwiIHI9XCI4XCIgZmlsbD1cIiMxODM2MmFcIiBzdHJva2U9XCIjZmZkMjRjXCIgc3Ryb2tlLXdpZHRoPVwiMy41XCIvPmA7XG5cbiAgICByZXR1cm4gYFxuICAgICAgPHN2ZyB2aWV3Qm94PVwiMCAwICR7d2lkdGh9IDg0XCIgY2xhc3M9XCJudW1iZXJsaW5lLXN2Z1wiIGFyaWEtbGFiZWw9XCJJbmVxdWFsaXR5IG51bWJlciBsaW5lXCI+XG4gICAgICAgIDxsaW5lIHgxPVwiMTJcIiB5MT1cIiR7bGluZVl9XCIgeDI9XCIke3dpZHRoIC0gMTJ9XCIgeTI9XCIke2xpbmVZfVwiIHN0cm9rZT1cIiM5ZGJhYjBcIiBzdHJva2Utd2lkdGg9XCIzXCIvPlxuICAgICAgICAke3RpY2tzLmpvaW4oJycpfVxuICAgICAgICA8bGluZSB4MT1cIiR7Ynh9XCIgeTE9XCIke2xpbmVZfVwiIHgyPVwiJHtyYXlFbmR9XCIgeTI9XCIke2xpbmVZfVwiIHN0cm9rZT1cIiNmZmQyNGNcIiBzdHJva2Utd2lkdGg9XCI2XCIgc3Ryb2tlLWxpbmVjYXA9XCJyb3VuZFwiLz5cbiAgICAgICAgJHthcnJvd0hlYWR9XG4gICAgICAgICR7Y2lyY2xlU3ZnfVxuICAgICAgPC9zdmc+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyTnVtYmVyTGluZUNoYWxsZW5nZShcbiAgICBib2R5RWw6IEhUTUxFbGVtZW50LFxuICAgIGRhdGE6IE51bWJlckxpbmVDaGFsbGVuZ2VEYXRhLFxuICAgIG9uU3VjY2VzczogKCkgPT4gdm9pZCxcbiAgICBvbk1pc3Rha2U6ICgpID0+IHZvaWQsXG4gICAgaXNMb2NrZWQ6ICgpID0+IGJvb2xlYW5cbiAgKTogdm9pZCB7XG4gICAgbGV0IHNlbGVjdGVkSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuXG4gICAgY29uc3QgcmVuZGVyID0gKCkgPT4ge1xuICAgICAgYm9keUVsLmlubmVySFRNTCA9IGBcbiAgICAgICAgPHAgY2xhc3M9XCJwcm9tcHQtdGV4dFwiPldoaWNoIGluZXF1YWxpdHkgbWF0Y2hlcyB0aGUgbnVtYmVyIGxpbmUgZ3JhcGggc2hvd24gb24gdGhlIGNoYWxrYm9hcmQ/PC9wPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibnVtYmVybGluZS1mcmFtZVwiPlxuICAgICAgICAgICR7dGhpcy5yZW5kZXJOdW1iZXJMaW5lU3ZnKGRhdGEpfVxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNob2ljZS1ncmlkLTJ4MlwiPlxuICAgICAgICAgICR7ZGF0YS5vcHRpb25zXG4gICAgICAgICAgICAubWFwKFxuICAgICAgICAgICAgICAob3B0KSA9PlxuICAgICAgICAgICAgICAgIGA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImluZXEtY2hvaWNlICR7c2VsZWN0ZWRJZCA9PT0gb3B0LmlkID8gJ3NlbGVjdGVkJyA6ICcnfVwiIGRhdGEtb3B0PVwiJHtvcHQuaWR9XCI+JHtvcHQudGV4dH08L2J1dHRvbj5gXG4gICAgICAgICAgICApXG4gICAgICAgICAgICAuam9pbignJyl9XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwicHJpbWFyeS1idG5cIiBpZD1cIm5sLWNoZWNrXCI+Q2hlY2sgR3JhcGg8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuXG4gICAgICBib2R5RWwucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5pbmVxLWNob2ljZScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgaWYgKGlzTG9ja2VkKCkpIHJldHVybjtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblBsYXlDbGljaygpO1xuICAgICAgICAgIHNlbGVjdGVkSWQgPSBidG4uZGF0YXNldC5vcHQgfHwgbnVsbDtcbiAgICAgICAgICByZW5kZXIoKTtcbiAgICAgICAgfSk7XG4gICAgICB9KTtcblxuICAgICAgYm9keUVsLnF1ZXJ5U2VsZWN0b3IoJyNubC1jaGVjaycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgaWYgKGlzTG9ja2VkKCkpIHJldHVybjtcbiAgICAgICAgaWYgKHNlbGVjdGVkSWQgPT09IGRhdGEuY29ycmVjdE9wdGlvbklkKSB7XG4gICAgICAgICAgb25TdWNjZXNzKCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgb25NaXN0YWtlKCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH07XG5cbiAgICByZW5kZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyU29sdXRpb25TZXRDaGFsbGVuZ2UoXG4gICAgYm9keUVsOiBIVE1MRWxlbWVudCxcbiAgICBkYXRhOiBTb2x1dGlvblNldENoYWxsZW5nZURhdGEsXG4gICAgb25TdWNjZXNzOiAoKSA9PiB2b2lkLFxuICAgIG9uTWlzdGFrZTogKCkgPT4gdm9pZCxcbiAgICBpc0xvY2tlZDogKCkgPT4gYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICBjb25zdCBzZWxlY3RlZCA9IG5ldyBTZXQ8bnVtYmVyPigpO1xuXG4gICAgY29uc3QgcmVuZGVyID0gKCkgPT4ge1xuICAgICAgYm9keUVsLmlubmVySFRNTCA9IGBcbiAgICAgICAgPHAgY2xhc3M9XCJwcm9tcHQtdGV4dFwiPiR7ZGF0YS5wcm9tcHR9PC9wPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2hhbGstZGlzcGxheVwiPiR7ZGF0YS5pbmVxdWFsaXR5fTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwic29sc2V0LWdyaWRcIj5cbiAgICAgICAgICAke2RhdGEuY2FuZGlkYXRlc1xuICAgICAgICAgICAgLm1hcCgobnVtKSA9PiB7XG4gICAgICAgICAgICAgIGNvbnN0IGNoZWNrZWQgPSBzZWxlY3RlZC5oYXMobnVtKTtcbiAgICAgICAgICAgICAgcmV0dXJuIGBcbiAgICAgICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cInNvbHNldC10aWxlICR7Y2hlY2tlZCA/ICdjaGVja2VkJyA6ICcnfVwiIGRhdGEtdmFsPVwiJHtudW19XCI+XG4gICAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInNvbHNldC1jaGVja1wiPiR7Y2hlY2tlZCA/ICdcdTI2MTEnIDogJ1x1MjYxMCd9PC9zcGFuPlxuICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzb2xzZXQtbnVtXCI+JHtudW19PC9zcGFuPlxuICAgICAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgICBgO1xuICAgICAgICAgICAgfSlcbiAgICAgICAgICAgIC5qb2luKCcnKX1cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zXCI+XG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJwcmltYXJ5LWJ0blwiIGlkPVwic29sc2V0LWNoZWNrXCI+Q2hlY2sgU29sdXRpb24gU2V0PC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcblxuICAgICAgYm9keUVsLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcuc29sc2V0LXRpbGUnKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIGlmIChpc0xvY2tlZCgpKSByZXR1cm47XG4gICAgICAgICAgdGhpcy5jYWxsYmFja3Mub25QbGF5Q2xpY2soKTtcbiAgICAgICAgICBjb25zdCB2YWwgPSBOdW1iZXIoYnRuLmRhdGFzZXQudmFsKTtcbiAgICAgICAgICBpZiAoc2VsZWN0ZWQuaGFzKHZhbCkpIHNlbGVjdGVkLmRlbGV0ZSh2YWwpO1xuICAgICAgICAgIGVsc2Ugc2VsZWN0ZWQuYWRkKHZhbCk7XG4gICAgICAgICAgcmVuZGVyKCk7XG4gICAgICAgIH0pO1xuICAgICAgfSk7XG5cbiAgICAgIGJvZHlFbC5xdWVyeVNlbGVjdG9yKCcjc29sc2V0LWNoZWNrJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBpZiAoaXNMb2NrZWQoKSkgcmV0dXJuO1xuICAgICAgICBjb25zdCBjaG9zZW4gPSBBcnJheS5mcm9tKHNlbGVjdGVkKS5zb3J0KChhLCBiKSA9PiBhIC0gYik7XG4gICAgICAgIGNvbnN0IGV4cGVjdGVkID0gWy4uLmRhdGEuY29ycmVjdFZhbHVlc10uc29ydCgoYSwgYikgPT4gYSAtIGIpO1xuICAgICAgICBjb25zdCBtYXRjaCA9XG4gICAgICAgICAgY2hvc2VuLmxlbmd0aCA9PT0gZXhwZWN0ZWQubGVuZ3RoICYmIGNob3Nlbi5ldmVyeSgodiwgaSkgPT4gdiA9PT0gZXhwZWN0ZWRbaV0pO1xuICAgICAgICBpZiAobWF0Y2gpIHtcbiAgICAgICAgICBvblN1Y2Nlc3MoKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBvbk1pc3Rha2UoKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfTtcblxuICAgIHJlbmRlcigpO1xuICB9XG5cbiAgcHVibGljIG9wZW5Ob3RlYm9va01vZGFsKFxuICAgIGNoYWxsZW5nZXM6IENoYWxsZW5nZURlZmluaXRpb25bXSxcbiAgICBwcm9ncmVzczogTWFwPENoYWxsZW5nZUlkLCBDaGFsbGVuZ2VQcm9ncmVzcz5cbiAgKTogdm9pZCB7XG4gICAgY29uc3QgaG9ub3JUb3RhbCA9IEFycmF5LmZyb20ocHJvZ3Jlc3MudmFsdWVzKCkpLmZpbHRlcigocCkgPT4gcC5ob25vclJvbGwpLmxlbmd0aDtcbiAgICBjb25zdCB0cml2aWFUb3RhbCA9IEFycmF5LmZyb20ocHJvZ3Jlc3MudmFsdWVzKCkpLmZpbHRlcigocCkgPT4gcC50cml2aWFDb3JyZWN0KS5sZW5ndGg7XG5cbiAgICBjb25zdCByb3dzSHRtbCA9IGNoYWxsZW5nZXNcbiAgICAgIC5tYXAoKGNoKSA9PiB7XG4gICAgICAgIGNvbnN0IHAgPSBwcm9ncmVzcy5nZXQoY2guaWQpO1xuICAgICAgICBjb25zdCBzb2x2ZWQgPSBCb29sZWFuKHA/LnNvbHZlZCk7XG4gICAgICAgIGNvbnN0IGhvbm9yID0gQm9vbGVhbihwPy5ob25vclJvbGwpO1xuICAgICAgICBjb25zdCBxRG9uZSA9IHA/LmN1cnJlbnRRdWVzdGlvbkluZGV4ID8/IDA7XG4gICAgICAgIGNvbnN0IHFUb3RhbCA9IGNoLnF1ZXN0aW9ucy5sZW5ndGg7XG4gICAgICAgIHJldHVybiBgXG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm5iLXJvdyAke3NvbHZlZCA/ICdzb2x2ZWQnIDogJyd9XCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibmItcm93LWxlZnRcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJuYi1sb2NrLW51bVwiPiMke2NoLmlkfTwvc3Bhbj5cbiAgICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwibmItbG9jay1uYW1lXCI+JHtjaC5zaG9ydFRpdGxlfTwvZGl2PlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJuYi1sb2NrLXNvbFwiPiR7Y2guc29sVGFnfSBcdTIwMjIgJHtzb2x2ZWQgPyAnMy8zIERvbmUnIDogYCR7cURvbmV9LyR7cVRvdGFsfSBEb25lYH08L2Rpdj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJuYi1yb3ctcmlnaHRcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJuYi1jbHVlLXBpbGxcIiBzdHlsZT1cImJhY2tncm91bmQ6JHtzb2x2ZWQgPyBjaC5zdGlja3lDb2xvciA6ICcjZTVkZmQyJ31cIj5cbiAgICAgICAgICAgICAgICAke3NvbHZlZCA/IGBDbHVlOiAke2NoLmNvZGVDaGFyfWAgOiAnTG9ja2VkJ31cbiAgICAgICAgICAgICAgPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cIm5iLXN0YXItc2xvdFwiIHRpdGxlPVwiJHtob25vciA/ICdIb25vciBSb2xsIEZsYXdsZXNzIFNvbHZlIScgOiAnU29sdmUgYWxsIDMgcXVlc3Rpb25zIHdpdGggMCBtaXN0YWtlcyBmb3IgYSBzdGFyJ31cIj5cbiAgICAgICAgICAgICAgICAke2hvbm9yID8gJzxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvaG9ub3Jfc3Rhci5wbmdcIiBhbHQ9XCJIb25vciBSb2xsIFN0YXJcIiBjbGFzcz1cIm5iLXN0YXItaW1nXCIgLz4nIDogJ1x1MjYwNid9XG4gICAgICAgICAgICAgIDwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICBgO1xuICAgICAgfSlcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIHRoaXMub3Blbk1vZGFsU2hlbGwoXG4gICAgICAnbm90ZWJvb2snLFxuICAgICAgYFxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZGVyXCI+XG4gICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic29sLWNoaXBcIj5TVFVERU5UIExPR0JPT0s8L3NwYW4+XG4gICAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPkhvbm9yIFJvbGwgTm90ZWJvb2sgKCR7aG9ub3JUb3RhbH0vNiBTdGFycyBcdTIwMjIgJHt0cml2aWFUb3RhbH0vNiBUcml2aWEpPC9oMj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiY2xvc2UtYnRuXCIgaWQ9XCJtb2RhbC1jbG9zZS1idG5cIiB0eXBlPVwiYnV0dG9uXCIgYXJpYS1sYWJlbD1cIkNsb3NlXCI+XHUyNzE1PC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8cCBjbGFzcz1cInByb21wdC10ZXh0XCI+U29sdmUgYWxsIDMgcXVlc3Rpb25zIGluIGEgbG9jayB3aXRoIHplcm8gbWlzdGFrZXMgdG8gZWFybiBhIHNoaW55IEhvbm9yIFJvbGwgZ29sZCBzdGFyIHN0aWNrZXIhPC9wPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibmItbGlzdFwiPiR7cm93c0h0bWx9PC9kaXY+XG4gICAgICBgLFxuICAgICAgJ25vdGVib29rLW1vZGFsJ1xuICAgICk7XG5cbiAgICB0aGlzLm1vZGFsQm94LnF1ZXJ5U2VsZWN0b3IoJyNtb2RhbC1jbG9zZS1idG4nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblBsYXlDbGljaygpO1xuICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgb3BlbktleXBhZE1vZGFsKFxuICAgIGNoYWxsZW5nZXM6IENoYWxsZW5nZURlZmluaXRpb25bXSxcbiAgICBwcm9ncmVzczogTWFwPENoYWxsZW5nZUlkLCBDaGFsbGVuZ2VQcm9ncmVzcz5cbiAgKTogdm9pZCB7XG4gICAgdGhpcy5rZXlwYWRCdWZmZXIgPSAnJztcbiAgICBsZXQgZ3JhbnRlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHNvbHZlZENvdW50ID0gQXJyYXkuZnJvbShwcm9ncmVzcy52YWx1ZXMoKSkuZmlsdGVyKChwKSA9PiBwLnNvbHZlZCkubGVuZ3RoO1xuXG4gICAgY29uc3QgbGV0dGVycyA9IEFycmF5LmZyb20oXG4gICAgICBuZXcgU2V0KFxuICAgICAgICBjaGFsbGVuZ2VzXG4gICAgICAgICAgLm1hcCgoYykgPT4gYy5jb2RlQ2hhci50b1VwcGVyQ2FzZSgpKVxuICAgICAgICAgIC5maWx0ZXIoKGNoKSA9PiAvW0EtWl0vLnRlc3QoY2gpKVxuICAgICAgICAgIC5jb25jYXQoWydBJywgJ0InLCAnTCcsICdNJ10pXG4gICAgICApXG4gICAgKS5zbGljZSgwLCA2KTtcblxuICAgIGNvbnN0IGtleXMgPSBbJzEnLCAnMicsICczJywgJzQnLCAnNScsICc2JywgJzcnLCAnOCcsICc5JywgJzAnLCAuLi5sZXR0ZXJzXTtcblxuICAgIGNvbnN0IHJlbmRlcktleXBhZCA9IChmZWVkYmFja01zZyA9ICcnLCBpc0VyciA9IGZhbHNlKSA9PiB7XG4gICAgICBjb25zdCBzbG90c0h0bWwgPSBbMCwgMSwgMiwgMywgNCwgNV1cbiAgICAgICAgLm1hcChcbiAgICAgICAgICAoaSkgPT5cbiAgICAgICAgICAgIGA8c3BhbiBjbGFzcz1cImtwLXNsb3QgJHt0aGlzLmtleXBhZEJ1ZmZlcltpXSA/ICdmaWxsZWQnIDogJyd9ICR7Z3JhbnRlZCA/ICdncmFudGVkJyA6ICcnfVwiPiR7XG4gICAgICAgICAgICAgIHRoaXMua2V5cGFkQnVmZmVyW2ldID8/ICdfJ1xuICAgICAgICAgICAgfTwvc3Bhbj5gXG4gICAgICAgIClcbiAgICAgICAgLmpvaW4oJycpO1xuXG4gICAgICBjb25zdCBub3Rlc0h0bWwgPSBjaGFsbGVuZ2VzXG4gICAgICAgIC5tYXAoKGNoKSA9PiB7XG4gICAgICAgICAgY29uc3QgcCA9IHByb2dyZXNzLmdldChjaC5pZCk7XG4gICAgICAgICAgcmV0dXJuIGBcbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwia3Atbm90ZVwiIHN0eWxlPVwiYmFja2dyb3VuZDoke3A/LnNvbHZlZCA/IGNoLnN0aWNreUNvbG9yIDogJyMzYTQ2NTQnfTsgY29sb3I6JHtwPy5zb2x2ZWQgPyAnIzIzMTgwYycgOiAnIzlmYjBjNCd9XCI+XG4gICAgICAgICAgICAgICMke2NoLmlkfTogPHN0cm9uZz4ke3A/LnNvbHZlZCA/IGNoLmNvZGVDaGFyIDogJz8nfTwvc3Ryb25nPlxuICAgICAgICAgICAgPC9zcGFuPlxuICAgICAgICAgIGA7XG4gICAgICAgIH0pXG4gICAgICAgIC5qb2luKCcnKTtcblxuICAgICAgdGhpcy5vcGVuTW9kYWxTaGVsbChcbiAgICAgICAgJ2tleXBhZCcsXG4gICAgICAgIGBcbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZGVyXCI+XG4gICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInNvbC1jaGlwXCI+TEFCIEVYSVQgRE9PUjwvc3Bhbj5cbiAgICAgICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5FbnRlciA2LUNoYXJhY3RlciBFc2NhcGUgQ29kZTwvaDI+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjbG9zZS1idG5cIiBpZD1cIm1vZGFsLWNsb3NlLWJ0blwiIHR5cGU9XCJidXR0b25cIiBhcmlhLWxhYmVsPVwiQ2xvc2VcIj5cdTI3MTU8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwia3Atbm90ZXMtc3RyaXBcIj4ke25vdGVzSHRtbH08L2Rpdj5cbiAgICAgICAgICAke1xuICAgICAgICAgICAgc29sdmVkQ291bnQgPCA2XG4gICAgICAgICAgICAgID8gYDxwIGNsYXNzPVwicHJvbXB0LXRleHRcIj5Zb3UgaGF2ZSAke3NvbHZlZENvdW50fS82IHN0aWNreS1ub3RlIGNsdWVzLiBGaW5pc2ggdGhlIHJlbWFpbmluZyBjaGFsa2JvYXJkIGxvY2tzIG9yIGVudGVyIHRoZSBjb2RlIGluIG9yZGVyICgjMSB0byAjNikuPC9wPmBcbiAgICAgICAgICAgICAgOiBgPHAgY2xhc3M9XCJwcm9tcHQtdGV4dFwiPkFsbCA2IGNsdWVzIGNvbGxlY3RlZCEgRW50ZXIgY2x1ZXMgIzEgdGhyb3VnaCAjNiBpbiBvcmRlciB0byB1bmxvY2sgdGhlIGRvb3IuPC9wPmBcbiAgICAgICAgICB9XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImtwLXNjcmVlbiAke2dyYW50ZWQgPyAnZ3JhbnRlZCcgOiAnJ31cIj4ke3Nsb3RzSHRtbH08L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwia3AtZ3JpZFwiPlxuICAgICAgICAgICAgJHtrZXlzXG4gICAgICAgICAgICAgIC5tYXAoKGspID0+IGA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImtwLWtleVwiIGRhdGEta2V5PVwiJHtrfVwiICR7Z3JhbnRlZCA/ICdkaXNhYmxlZCcgOiAnJ30+JHtrfTwvYnV0dG9uPmApXG4gICAgICAgICAgICAgIC5qb2luKCcnKX1cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJzZWNvbmRhcnktYnRuXCIgaWQ9XCJrcC1jbGVhclwiICR7Z3JhbnRlZCA/ICdkaXNhYmxlZCcgOiAnJ30+Q2xlYXI8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwic2Vjb25kYXJ5LWJ0blwiIGlkPVwia3AtYmFja1wiICR7Z3JhbnRlZCA/ICdkaXNhYmxlZCcgOiAnJ30+XHUyMzJCIEJhY2s8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwicHJpbWFyeS1idG5cIiBpZD1cImtwLXN1Ym1pdFwiICR7Z3JhbnRlZCA/ICdkaXNhYmxlZCcgOiAnJ30+JHtcbiAgICAgICAgICAgICAgZ3JhbnRlZCA/ICdVTkxPQ0tJTkcuLi4nIDogJ1VOTE9DSyBET09SJ1xuICAgICAgICAgICAgfTwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJmZWVkYmFjay1saW5lICR7ZmVlZGJhY2tNc2cgPyAoaXNFcnIgPyAnZXJyJyA6ICdvaycpIDogJ2hpZGRlbid9XCIgaWQ9XCJrcC1mZWVkYmFja1wiPiR7ZmVlZGJhY2tNc2d9PC9kaXY+XG4gICAgICAgIGAsXG4gICAgICAgICdrZXlwYWQtbW9kYWwnXG4gICAgICApO1xuXG4gICAgICB0aGlzLm1vZGFsQm94LnF1ZXJ5U2VsZWN0b3IoJyNtb2RhbC1jbG9zZS1idG4nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGlmIChncmFudGVkKSByZXR1cm47XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUGxheUNsaWNrKCk7XG4gICAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgfSk7XG5cbiAgICAgIHRoaXMubW9kYWxCb3gucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5rcC1rZXknKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIGlmIChncmFudGVkKSByZXR1cm47XG4gICAgICAgICAgY29uc3QgayA9IGJ0bi5kYXRhc2V0LmtleSB8fCAnJztcbiAgICAgICAgICBpZiAodGhpcy5rZXlwYWRCdWZmZXIubGVuZ3RoIDwgNikge1xuICAgICAgICAgICAgdGhpcy5rZXlwYWRCdWZmZXIgKz0gaztcbiAgICAgICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUGxheUtleXBhZEJlZXAoKTtcbiAgICAgICAgICAgIHJlbmRlcktleXBhZCgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgICB9KTtcblxuICAgICAgdGhpcy5tb2RhbEJveC5xdWVyeVNlbGVjdG9yKCcja3AtY2xlYXInKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGlmIChncmFudGVkKSByZXR1cm47XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUGxheUNsaWNrKCk7XG4gICAgICAgIHRoaXMua2V5cGFkQnVmZmVyID0gJyc7XG4gICAgICAgIHJlbmRlcktleXBhZCgpO1xuICAgICAgfSk7XG5cbiAgICAgIHRoaXMubW9kYWxCb3gucXVlcnlTZWxlY3RvcignI2twLWJhY2snKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGlmIChncmFudGVkKSByZXR1cm47XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUGxheUNsaWNrKCk7XG4gICAgICAgIHRoaXMua2V5cGFkQnVmZmVyID0gdGhpcy5rZXlwYWRCdWZmZXIuc2xpY2UoMCwgLTEpO1xuICAgICAgICByZW5kZXJLZXlwYWQoKTtcbiAgICAgIH0pO1xuXG4gICAgICBjb25zdCBhdHRlbXB0VW5sb2NrID0gKCkgPT4ge1xuICAgICAgICBpZiAoZ3JhbnRlZCkgcmV0dXJuO1xuICAgICAgICBpZiAodGhpcy5rZXlwYWRCdWZmZXIubGVuZ3RoIDwgNikge1xuICAgICAgICAgIHJlbmRlcktleXBhZCgnRW50ZXIgYWxsIDYgY2hhcmFjdGVycyAoIzEgdGhyb3VnaCAjNikhJywgdHJ1ZSk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IG9rID0gdGhpcy5jYWxsYmFja3Mub25LZXlwYWRTdWJtaXQodGhpcy5rZXlwYWRCdWZmZXIpO1xuICAgICAgICBpZiAob2spIHtcbiAgICAgICAgICBncmFudGVkID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLnRyaWdnZXJDb25mZXR0aUJ1cnN0KDM2KTtcbiAgICAgICAgICByZW5kZXJLZXlwYWQoJ1x1RDgzRFx1REQxMyBBQ0NFU1MgR1JBTlRFRCEgRG9vciBsYXRjaCBvcGVuaW5nLi4uJywgZmFsc2UpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMudHJpZ2dlckNoYWxrTWlzdE92ZXJsYXkoKTtcbiAgICAgICAgICByZW5kZXJLZXlwYWQoJ0luY29ycmVjdCBjb2RlISBDaGVjayB5b3VyIHN0aWNreSBub3RlcyBmcm9tICMxIHRvICM2LicsIHRydWUpO1xuICAgICAgICB9XG4gICAgICB9O1xuXG4gICAgICB0aGlzLm1vZGFsQm94LnF1ZXJ5U2VsZWN0b3IoJyNrcC1zdWJtaXQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBhdHRlbXB0VW5sb2NrKTtcblxuICAgICAgdGhpcy5rZXlwYWRLZXlIYW5kbGVyID0gKGU6IEtleWJvYXJkRXZlbnQpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuYWN0aXZlTW9kYWxOYW1lICE9PSAna2V5cGFkJyB8fCBncmFudGVkKSByZXR1cm47XG4gICAgICAgIGlmICgvXlthLXpBLVowLTldJC8udGVzdChlLmtleSkpIHtcbiAgICAgICAgICBpZiAodGhpcy5rZXlwYWRCdWZmZXIubGVuZ3RoIDwgNikge1xuICAgICAgICAgICAgdGhpcy5rZXlwYWRCdWZmZXIgKz0gZS5rZXkudG9VcHBlckNhc2UoKTtcbiAgICAgICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUGxheUtleXBhZEJlZXAoKTtcbiAgICAgICAgICAgIHJlbmRlcktleXBhZCgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0JhY2tzcGFjZScpIHtcbiAgICAgICAgICB0aGlzLmtleXBhZEJ1ZmZlciA9IHRoaXMua2V5cGFkQnVmZmVyLnNsaWNlKDAsIC0xKTtcbiAgICAgICAgICByZW5kZXJLZXlwYWQoKTtcbiAgICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0VudGVyJykge1xuICAgICAgICAgIGF0dGVtcHRVbmxvY2soKTtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgdGhpcy5rZXlwYWRLZXlIYW5kbGVyKTtcbiAgICB9O1xuXG4gICAgcmVuZGVyS2V5cGFkKCk7XG4gIH1cblxuICBwdWJsaWMgb3BlblZpY3RvcnlNb2RhbChcbiAgICB0aW1lUmVtYWluaW5nOiBudW1iZXIsXG4gICAgdG90YWxEdXJhdGlvbjogbnVtYmVyLFxuICAgIGhvbm9yQ291bnQ6IG51bWJlcixcbiAgICB0cml2aWFDb3VudDogbnVtYmVyLFxuICAgIHJlY29yZDogU2F2ZVJlY29yZFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBlbGFwc2VkID0gTWF0aC5tYXgoMCwgdG90YWxEdXJhdGlvbiAtIHRpbWVSZW1haW5pbmcpO1xuICAgIGNvbnN0IGZtdCA9IChzOiBudW1iZXIpID0+IGAke01hdGguZmxvb3IocyAvIDYwKX06JHtTdHJpbmcoTWF0aC5mbG9vcihzICUgNjApKS5wYWRTdGFydCgyLCAnMCcpfWA7XG5cbiAgICBjb25zdCBzdGFyc0h0bWwgPSBBcnJheS5mcm9tKHsgbGVuZ3RoOiA2IH0sIChfLCBpKSA9PlxuICAgICAgaSA8IGhvbm9yQ291bnRcbiAgICAgICAgPyBgPGltZyBzcmM9XCJhc3NldHMvc3ByaXRlcy9ob25vcl9zdGFyLnBuZ1wiIGFsdD1cIlN0YXJcIiBjbGFzcz1cInZpY3Rvcnktc3RhclwiIC8+YFxuICAgICAgICA6IGA8c3BhbiBjbGFzcz1cInZpY3Rvcnktc3Rhci1lbXB0eVwiPlx1MjYwNjwvc3Bhbj5gXG4gICAgKS5qb2luKCcnKTtcblxuICAgIHRoaXMudHJpZ2dlckNvbmZldHRpQnVyc3QoNDgpO1xuXG4gICAgdGhpcy5vcGVuTW9kYWxTaGVsbChcbiAgICAgICd2aWN0b3J5JyxcbiAgICAgIGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInZpY3RvcnktaGVhZGVyXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInNvbC1jaGlwXCI+RE9PUiBVTkxPQ0tFRCE8L2Rpdj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJ2aWN0b3J5LXRpdGxlXCI+WU9VIEVTQ0FQRUQgVEhFIEFMR0VCUkEgTEFCITwvaDI+XG4gICAgICAgICAgPHAgY2xhc3M9XCJwcm9tcHQtdGV4dFwiPkJyaWxsaWFudCBtYXRoIHRlYW13b3JrISBZb3UgY3JhY2tlZCBhbGwgMTggYWxnZWJyYSBjaGFsbGVuZ2VzIGFuZCB1bmxvY2tlZCB0aGUgZG9vciE8L3A+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwidmljdG9yeS1zdGFycy1yb3dcIj4ke3N0YXJzSHRtbH08L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInZpY3Rvcnktc3RhdHNcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidi1zdGF0XCI+PHNwYW4+RXNjYXBlIFRpbWU8L3NwYW4+PHN0cm9uZz4ke2ZtdChlbGFwc2VkKX08L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidi1zdGF0XCI+PHNwYW4+VGltZSBMZWZ0PC9zcGFuPjxzdHJvbmc+JHtmbXQodGltZVJlbWFpbmluZyl9PC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInYtc3RhdFwiPjxzcGFuPkhvbm9yIEJhZGdlczwvc3Bhbj48c3Ryb25nPiR7aG9ub3JDb3VudH0gLyA2PC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInYtc3RhdFwiPjxzcGFuPkJvbnVzIFRyaXZpYTwvc3Bhbj48c3Ryb25nPiR7dHJpdmlhQ291bnR9IC8gNjwvc3Ryb25nPjwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ2LXN0YXQgZnVsbC1zcGFuXCI+PHNwYW4+VG90YWwgRXNjYXBlczwvc3Bhbj48c3Ryb25nPiR7TWF0aC5tYXgoMSwgcmVjb3JkLmVzY2FwZXNDb3VudCl9PC9zdHJvbmc+PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9ucyBjZW50ZXJcIj5cbiAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cInByaW1hcnktYnRuIHN0YXJ0LWJ0blwiIGlkPVwicGxheS1hZ2Fpbi1idG5cIj5QTEFZIEFHQUlOPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYCxcbiAgICAgICd2aWN0b3J5LW1vZGFsJ1xuICAgICk7XG5cbiAgICB0aGlzLm1vZGFsQm94LnF1ZXJ5U2VsZWN0b3IoJyNwbGF5LWFnYWluLWJ0bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUmVzdGFydEdhbWUoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBvcGVuR2FtZU92ZXJNb2RhbChzb2x2ZWRDb3VudDogbnVtYmVyLCBob25vckNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLm9wZW5Nb2RhbFNoZWxsKFxuICAgICAgJ2dhbWVvdmVyJyxcbiAgICAgIGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInZpY3RvcnktaGVhZGVyXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInNvbC1jaGlwXCI+VElNRSdTIFVQPC9kaXY+XG4gICAgICAgICAgPGgyIGNsYXNzPVwidmljdG9yeS10aXRsZVwiPlRIRSBTQ0hPT0wgQkVMTCBSQU5HITwvaDI+XG4gICAgICAgICAgPHAgY2xhc3M9XCJwcm9tcHQtdGV4dFwiPllvdSBzb2x2ZWQgJHtzb2x2ZWRDb3VudH0gb2YgNiBsb2NrcyBhbmQgZWFybmVkICR7aG9ub3JDb3VudH0gSG9ub3IgUm9sbCBzdGFycy4gUmVhZHkgZm9yIGFub3RoZXIgdHJ5PzwvcD5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zIGNlbnRlclwiPlxuICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwicHJpbWFyeS1idG4gc3RhcnQtYnRuXCIgaWQ9XCJyZXRyeS1idG5cIj5UUlkgQUdBSU48L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgLFxuICAgICAgJ3ZpY3RvcnktbW9kYWwnXG4gICAgKTtcblxuICAgIHRoaXMubW9kYWxCb3gucXVlcnlTZWxlY3RvcignI3JldHJ5LWJ0bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUmVzdGFydEdhbWUoKTtcbiAgICB9KTtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUIsTUFBQUEsaUJBQW1COzs7QUNPbkIsTUFBTSxlQUFpQztBQUFBLElBQ3JDLEVBQUUsSUFBSSxlQUFlLE9BQU8scUJBQXFCLFlBQVksc0JBQWlCLE9BQU8sTUFBTTtBQUFBLElBQzNGLEVBQUUsSUFBSSxnQkFBZ0IsT0FBTyxzQkFBc0IsWUFBWSx1QkFBa0IsT0FBTyxNQUFNO0FBQUEsSUFDOUYsRUFBRSxJQUFJLGtCQUFrQixPQUFPLHdCQUF3QixZQUFZLHlCQUFvQixPQUFPLE1BQU07QUFBQSxJQUNwRyxFQUFFLElBQUksT0FBTyxPQUFPLGFBQWEsWUFBWSxlQUFlLE9BQU8sS0FBSztBQUFBLEVBQzFFO0FBRU8sTUFBTSxlQUFOLE1BQW1CO0FBQUEsSUFDaEIsTUFBMkI7QUFBQSxJQUMzQixXQUFvQztBQUFBLElBQ3BDLFFBQVE7QUFBQSxJQUNSLGVBQWU7QUFBQSxJQUNmLFdBQVc7QUFBQSxJQUNYLGFBQWE7QUFBQSxJQUViLGFBQTRCO0FBQUEsSUFDNUIsWUFBWTtBQUFBLElBQ1osZ0JBQThDO0FBQUEsSUFDOUMsZUFBZ0M7QUFBQSxJQUNoQyx5QkFBeUI7QUFBQSxJQUVqQyxjQUFjO0FBQ1osVUFBSSxPQUFPLFVBQVUsYUFBYTtBQUNoQyxjQUFNLFFBQVEsSUFBSSxNQUFNLDZCQUE2QjtBQUNyRCxjQUFNLE9BQU87QUFDYixjQUFNLFNBQVM7QUFDZixjQUFNLFVBQVU7QUFDaEIsYUFBSyxXQUFXO0FBQUEsTUFDbEI7QUFBQSxJQUNGO0FBQUEsSUFFTyxzQkFBNEI7QUFDakMsV0FBSyxXQUFXO0FBQ2hCLFdBQUssY0FBYztBQUNuQixVQUFJLENBQUMsS0FBSyxTQUFTLENBQUMsS0FBSyxnQkFBZ0IsRUFBRSxPQUFPO0FBQ2hELGFBQUssa0JBQWtCO0FBQUEsTUFDekI7QUFBQSxJQUNGO0FBQUEsSUFFTyxVQUFtQjtBQUN4QixhQUFPLEtBQUs7QUFBQSxJQUNkO0FBQUEsSUFFTyxpQkFBMEI7QUFDL0IsYUFBTyxLQUFLLGdCQUFnQixDQUFDLEtBQUssU0FBUyxDQUFDLEtBQUssZ0JBQWdCLEVBQUU7QUFBQSxJQUNyRTtBQUFBLElBRU8sa0JBQWtDO0FBQ3ZDLGFBQU8sYUFBYSxLQUFLLFVBQVU7QUFBQSxJQUNyQztBQUFBLElBRU8sa0JBQWtDO0FBQ3ZDLFdBQUssV0FBVztBQUNoQixXQUFLLGNBQWM7QUFDbkIsV0FBSyxjQUFjLEtBQUssYUFBYSxLQUFLLGFBQWE7QUFDdkQsWUFBTSxRQUFRLEtBQUssZ0JBQWdCO0FBR25DLFVBQUksS0FBSyxTQUFTLENBQUMsTUFBTSxPQUFPO0FBQzlCLGFBQUssUUFBUTtBQUFBLE1BQ2Y7QUFFQSxXQUFLLG9CQUFvQjtBQUN6QixXQUFLLFVBQVU7QUFDZixVQUFJLENBQUMsTUFBTSxTQUFTLENBQUMsS0FBSyxPQUFPO0FBQy9CLGFBQUssa0JBQWtCO0FBQUEsTUFDekI7QUFDQSxhQUFPO0FBQUEsSUFDVDtBQUFBLElBRU8sYUFBc0I7QUFDM0IsV0FBSyxRQUFRLENBQUMsS0FBSztBQUNuQixVQUFJLEtBQUssT0FBTztBQUNkLGFBQUssVUFBVTtBQUFBLE1BQ2pCLFdBQVcsS0FBSyxVQUFVO0FBQ3hCLFlBQUksS0FBSyxnQkFBZ0IsRUFBRSxPQUFPO0FBQ2hDLGVBQUssYUFBYTtBQUFBLFFBQ3BCO0FBQ0EsYUFBSyxrQkFBa0I7QUFDdkIsYUFBSyxVQUFVO0FBQUEsTUFDakI7QUFDQSxhQUFPLEtBQUs7QUFBQSxJQUNkO0FBQUEsSUFFUSxnQkFBcUM7QUFDM0MsVUFBSSxPQUFPLFdBQVcsWUFBYSxRQUFPO0FBQzFDLFlBQU0sTUFDSixPQUFPLGdCQUNOLE9BQW1FO0FBQ3RFLFVBQUksQ0FBQyxJQUFLLFFBQU87QUFDakIsVUFBSSxDQUFDLEtBQUssS0FBSztBQUNiLGFBQUssTUFBTSxJQUFJLElBQUk7QUFBQSxNQUNyQjtBQUNBLFVBQUksS0FBSyxJQUFJLFVBQVUsYUFBYTtBQUNsQyxhQUFLLElBQUksT0FBTyxFQUFFLE1BQU0sTUFBTTtBQUFBLFFBQUMsQ0FBQztBQUFBLE1BQ2xDO0FBQ0EsYUFBTyxLQUFLO0FBQUEsSUFDZDtBQUFBLElBRVEsb0JBQTBCO0FBQ2hDLFVBQUksS0FBSyxNQUFPO0FBQ2hCLFlBQU0sUUFBUSxLQUFLLGdCQUFnQjtBQUNuQyxVQUFJLE1BQU0sT0FBTztBQUNmLGFBQUssVUFBVTtBQUNmO0FBQUEsTUFDRjtBQUVBLFdBQUssVUFBVTtBQUVmLFVBQUksTUFBTSxPQUFPLGVBQWU7QUFDOUIsWUFBSSxLQUFLLFlBQVksQ0FBQyxLQUFLLHdCQUF3QjtBQUNqRCxlQUFLLFNBQVMsU0FBUztBQUN2QixnQkFBTSxJQUFJLEtBQUssU0FBUyxLQUFLO0FBQzdCLGNBQUksR0FBRztBQUNMLGNBQUUsS0FBSyxNQUFNO0FBQ1gsbUJBQUssZUFBZTtBQUFBLFlBQ3RCLENBQUMsRUFBRSxNQUFNLE1BQU07QUFDYixtQkFBSyx5QkFBeUI7QUFDOUIsbUJBQUssaUJBQWlCLGFBQWE7QUFBQSxZQUNyQyxDQUFDO0FBQUEsVUFDSCxPQUFPO0FBQ0wsaUJBQUssZUFBZTtBQUFBLFVBQ3RCO0FBQUEsUUFDRixPQUFPO0FBQ0wsZUFBSyxpQkFBaUIsYUFBYTtBQUFBLFFBQ3JDO0FBQUEsTUFDRixXQUFXLE1BQU0sT0FBTyxnQkFBZ0I7QUFDdEMsYUFBSyxpQkFBaUIsY0FBYztBQUFBLE1BQ3RDLFdBQVcsTUFBTSxPQUFPLGtCQUFrQjtBQUN4QyxhQUFLLGlCQUFpQixnQkFBZ0I7QUFBQSxNQUN4QztBQUFBLElBQ0Y7QUFBQSxJQUVRLFlBQWtCO0FBQ3hCLFdBQUssZUFBZTtBQUNwQixVQUFJLEtBQUssVUFBVTtBQUNqQixZQUFJO0FBQ0YsZUFBSyxTQUFTLE1BQU07QUFBQSxRQUN0QixRQUFRO0FBQUEsUUFFUjtBQUFBLE1BQ0Y7QUFDQSxVQUFJLEtBQUssZUFBZSxNQUFNO0FBQzVCLGVBQU8sY0FBYyxLQUFLLFVBQVU7QUFDcEMsYUFBSyxhQUFhO0FBQUEsTUFDcEI7QUFDQSxVQUFJLEtBQUssZUFBZTtBQUN0QixZQUFJO0FBQ0YsZUFBSyxjQUFjLEtBQUs7QUFDeEIsZUFBSyxjQUFjLFdBQVc7QUFBQSxRQUNoQyxRQUFRO0FBQUEsUUFFUjtBQUNBLGFBQUssZ0JBQWdCO0FBQUEsTUFDdkI7QUFDQSxVQUFJLEtBQUssY0FBYztBQUNyQixZQUFJO0FBQ0YsZUFBSyxhQUFhLFdBQVc7QUFBQSxRQUMvQixRQUFRO0FBQUEsUUFFUjtBQUNBLGFBQUssZUFBZTtBQUFBLE1BQ3RCO0FBQUEsSUFDRjtBQUFBLElBRVEsaUJBQWlCLEtBQXlCO0FBQ2hELFlBQU0sTUFBTTtBQUNaLFlBQU0sYUFBYSxLQUFLLE1BQU0sSUFBSSxhQUFhLEdBQUc7QUFDbEQsWUFBTSxTQUFTLElBQUksYUFBYSxHQUFHLFlBQVksSUFBSSxVQUFVO0FBQzdELFlBQU0sT0FBTyxPQUFPLGVBQWUsQ0FBQztBQUNwQyxVQUFJLE9BQU87QUFDWCxlQUFTLElBQUksR0FBRyxJQUFJLFlBQVksS0FBSztBQUNuQyxjQUFNLFFBQVEsS0FBSyxPQUFPLElBQUksSUFBSTtBQUVsQyxnQkFBUSxPQUFPLE9BQU8sU0FBUztBQUMvQixhQUFLLENBQUMsSUFBSSxPQUFPO0FBQUEsTUFDbkI7QUFDQSxZQUFNLE1BQU0sSUFBSSxtQkFBbUI7QUFDbkMsVUFBSSxTQUFTO0FBQ2IsVUFBSSxPQUFPO0FBRVgsWUFBTSxTQUFTLElBQUksbUJBQW1CO0FBQ3RDLGFBQU8sT0FBTztBQUNkLGFBQU8sVUFBVSxRQUFRO0FBQ3pCLGFBQU8sRUFBRSxRQUFRO0FBRWpCLFlBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsV0FBSyxLQUFLLFFBQVE7QUFFbEIsVUFBSSxRQUFRLE1BQU07QUFDbEIsYUFBTyxRQUFRLElBQUk7QUFDbkIsV0FBSyxRQUFRLElBQUksV0FBVztBQUM1QixVQUFJLE1BQU07QUFFVixXQUFLLGdCQUFnQjtBQUNyQixXQUFLLGVBQWU7QUFBQSxJQUN0QjtBQUFBLElBRVEsaUJBQWlCLFFBQWlFO0FBQ3hGLFlBQU0sTUFBTSxLQUFLLGNBQWM7QUFDL0IsVUFBSSxDQUFDLElBQUs7QUFDVixXQUFLLGVBQWU7QUFDcEIsV0FBSyxZQUFZO0FBRWpCLFVBQUksV0FBVyxnQkFBZ0I7QUFDN0IsYUFBSyxpQkFBaUIsR0FBRztBQUFBLE1BQzNCO0FBRUEsWUFBTSxZQUErQztBQUFBLFFBQ25ELGFBQWE7QUFBQSxVQUNYLENBQUMsUUFBUSxRQUFRLEtBQU8sTUFBTTtBQUFBO0FBQUEsVUFDOUIsQ0FBQyxLQUFPLFFBQVEsUUFBUSxHQUFLO0FBQUE7QUFBQSxVQUM3QixDQUFDLFFBQVEsS0FBTyxRQUFRLE1BQU07QUFBQTtBQUFBLFVBQzlCLENBQUMsS0FBTyxRQUFRLFFBQVEsTUFBTTtBQUFBO0FBQUEsUUFDaEM7QUFBQSxRQUNBLGNBQWM7QUFBQSxVQUNaLENBQUMsUUFBUSxRQUFRLEtBQU8sTUFBTTtBQUFBO0FBQUEsVUFDOUIsQ0FBQyxLQUFPLFFBQVEsUUFBUSxHQUFLO0FBQUE7QUFBQSxVQUM3QixDQUFDLFFBQVEsUUFBUSxLQUFPLE1BQU07QUFBQTtBQUFBLFVBQzlCLENBQUMsS0FBTyxRQUFRLFFBQVEsR0FBSztBQUFBO0FBQUEsUUFDL0I7QUFBQSxRQUNBLGdCQUFnQjtBQUFBLFVBQ2QsQ0FBQyxRQUFRLEtBQU8sUUFBUSxNQUFNO0FBQUE7QUFBQSxVQUM5QixDQUFDLFFBQVEsS0FBTyxRQUFRLE1BQU07QUFBQTtBQUFBLFVBQzlCLENBQUMsUUFBUSxRQUFRLEtBQU8sTUFBTTtBQUFBO0FBQUEsVUFDOUIsQ0FBQyxLQUFPLFFBQVEsUUFBUSxHQUFLO0FBQUE7QUFBQSxRQUMvQjtBQUFBLE1BQ0Y7QUFFQSxZQUFNLGNBQStDO0FBQUEsUUFDbkQsYUFBYSxDQUFDLFFBQVEsUUFBUSxRQUFRLFFBQVEsUUFBUSxRQUFRLFFBQVEsTUFBTTtBQUFBLFFBQzVFLGNBQWMsQ0FBQyxRQUFRLFFBQVEsUUFBUSxLQUFPLFFBQVEsUUFBUSxRQUFRLE1BQU07QUFBQSxRQUM1RSxnQkFBZ0IsQ0FBQyxLQUFPLFFBQVEsUUFBUSxRQUFRLFFBQVEsUUFBUSxLQUFPLEdBQUs7QUFBQSxNQUM5RTtBQUVBLFlBQU0sU0FBUyxXQUFXLG1CQUFtQixNQUFNLFdBQVcsaUJBQWlCLE1BQU07QUFFckYsWUFBTSxXQUFXLE1BQU07QUFDckIsWUFBSSxLQUFLLFNBQVMsQ0FBQyxLQUFLLE9BQU8sQ0FBQyxLQUFLLGFBQWM7QUFDbkQsY0FBTSxNQUFNLEtBQUssSUFBSTtBQUNyQixjQUFNLE9BQU8sS0FBSztBQUNsQixhQUFLO0FBR0wsWUFBSSxPQUFPLE1BQU0sR0FBRztBQUNsQixnQkFBTSxXQUFXLEtBQUssTUFBTSxPQUFPLENBQUMsSUFBSSxVQUFVLE1BQU0sRUFBRTtBQUMxRCxnQkFBTSxRQUFRLFVBQVUsTUFBTSxFQUFFLFFBQVE7QUFDeEMsZ0JBQU0sUUFBUSxDQUFDLE1BQU0sUUFBUTtBQUMzQixnQkFBSSxDQUFDLEtBQUssSUFBSztBQUNmLGtCQUFNLE1BQU0sS0FBSyxJQUFJLGlCQUFpQjtBQUN0QyxrQkFBTSxPQUFPLEtBQUssSUFBSSxXQUFXO0FBQ2pDLGtCQUFNLEtBQUssS0FBSyxJQUFJLG1CQUFtQjtBQUN2QyxnQkFBSSxPQUFPLFdBQVcsbUJBQW1CLFNBQVM7QUFDbEQsZ0JBQUksVUFBVSxlQUFlLE1BQU0sTUFBTSxNQUFNLEtBQUs7QUFDcEQsZUFBRyxPQUFPO0FBQ1YsZUFBRyxVQUFVLFFBQVEsV0FBVyxpQkFBaUIsTUFBTTtBQUV2RCxpQkFBSyxLQUFLLGVBQWUsTUFBUSxHQUFHO0FBQ3BDLGlCQUFLLEtBQUssd0JBQXdCLE9BQU8sTUFBTSxJQUFJO0FBQ25ELGlCQUFLLEtBQUssNkJBQTZCLE1BQVEsTUFBTyxTQUFTLE1BQU8sR0FBSTtBQUUxRSxnQkFBSSxRQUFRLEVBQUU7QUFDZCxlQUFHLFFBQVEsSUFBSTtBQUNmLGlCQUFLLFFBQVEsS0FBSyxJQUFJLFdBQVc7QUFDakMsZ0JBQUksTUFBTSxNQUFNLE1BQU0sS0FBSztBQUMzQixnQkFBSSxLQUFLLE1BQU8sU0FBUyxJQUFPLEdBQUk7QUFBQSxVQUN0QyxDQUFDO0FBQUEsUUFDSDtBQUdBLFlBQUksT0FBTyxNQUFNLEtBQU0sV0FBVyxvQkFBb0IsT0FBTyxNQUFNLEdBQUk7QUFDckUsZ0JBQU0sT0FBTyxLQUFLLElBQUksaUJBQWlCO0FBQ3ZDLGdCQUFNLFFBQVEsS0FBSyxJQUFJLFdBQVc7QUFDbEMsZUFBSyxPQUFPO0FBQ1osZUFBSyxVQUFVLGVBQWUsS0FBSyxHQUFHO0FBQ3RDLGVBQUssVUFBVSw2QkFBNkIsSUFBSSxNQUFNLElBQUk7QUFDMUQsZ0JBQU0sS0FBSyxlQUFlLE1BQU0sR0FBRztBQUNuQyxnQkFBTSxLQUFLLDZCQUE2QixNQUFPLE1BQU0sSUFBSTtBQUN6RCxlQUFLLFFBQVEsS0FBSztBQUNsQixnQkFBTSxRQUFRLEtBQUssSUFBSSxXQUFXO0FBQ2xDLGVBQUssTUFBTSxHQUFHO0FBQ2QsZUFBSyxLQUFLLE1BQU0sSUFBSTtBQUFBLFFBQ3RCO0FBR0EsWUFBSSxPQUFPLE1BQU0sS0FBTSxXQUFXLGtCQUFrQixPQUFPLE1BQU0sR0FBSTtBQUNuRSxnQkFBTSxNQUFNLEtBQUssTUFBTSxLQUFLLElBQUksYUFBYSxJQUFJO0FBQ2pELGdCQUFNLE1BQU0sS0FBSyxJQUFJLGFBQWEsR0FBRyxLQUFLLEtBQUssSUFBSSxVQUFVO0FBQzdELGdCQUFNLElBQUksSUFBSSxlQUFlLENBQUM7QUFDOUIsbUJBQVMsSUFBSSxHQUFHLElBQUksS0FBSyxLQUFLO0FBQzVCLGNBQUUsQ0FBQyxLQUFLLEtBQUssT0FBTyxJQUFJLElBQUksTUFBTSxJQUFJLElBQUk7QUFBQSxVQUM1QztBQUNBLGdCQUFNLE9BQU8sS0FBSyxJQUFJLG1CQUFtQjtBQUN6QyxlQUFLLFNBQVM7QUFDZCxnQkFBTSxLQUFLLEtBQUssSUFBSSxtQkFBbUI7QUFDdkMsYUFBRyxPQUFPO0FBQ1YsYUFBRyxVQUFVLFFBQVE7QUFDckIsZ0JBQU0sUUFBUSxLQUFLLElBQUksV0FBVztBQUNsQyxnQkFBTSxLQUFLLFFBQVE7QUFDbkIsZUFBSyxRQUFRLEVBQUU7QUFDZixhQUFHLFFBQVEsS0FBSztBQUNoQixnQkFBTSxRQUFRLEtBQUssSUFBSSxXQUFXO0FBQ2xDLGVBQUssTUFBTSxHQUFHO0FBQUEsUUFDaEI7QUFHQSxZQUFJLE9BQU8sTUFBTSxHQUFHO0FBQ2xCLGdCQUFNLFFBQVEsWUFBWSxNQUFNO0FBQ2hDLGdCQUFNLFFBQVEsTUFBTSxLQUFLLE1BQU0sT0FBTyxDQUFDLElBQUksTUFBTSxNQUFNO0FBQ3ZELGdCQUFNLE9BQU8sS0FBSyxJQUFJLGlCQUFpQjtBQUN2QyxnQkFBTSxRQUFRLEtBQUssSUFBSSxXQUFXO0FBQ2xDLGVBQUssT0FBTztBQUNaLGVBQUssVUFBVSxlQUFlLE9BQU8sR0FBRztBQUN4QyxnQkFBTSxLQUFLLGVBQWUsTUFBUSxHQUFHO0FBQ3JDLGdCQUFNLEtBQUssd0JBQXdCLE9BQU8sTUFBTSxJQUFJO0FBQ3BELGdCQUFNLEtBQUssNkJBQTZCLE1BQVEsTUFBTSxJQUFJO0FBQzFELGVBQUssUUFBUSxLQUFLO0FBQ2xCLGdCQUFNLFFBQVEsS0FBSyxJQUFJLFdBQVc7QUFDbEMsZUFBSyxNQUFNLEdBQUc7QUFDZCxlQUFLLEtBQUssTUFBTSxJQUFJO0FBQUEsUUFDdEI7QUFBQSxNQUNGO0FBRUEsZUFBUztBQUNULFdBQUssYUFBYSxPQUFPLFlBQVksVUFBVSxNQUFNO0FBQUEsSUFDdkQ7QUFBQSxJQUVPLHNCQUE0QjtBQUNqQyxVQUFJLEtBQUssTUFBTztBQUNoQixZQUFNLE1BQU0sS0FBSyxjQUFjO0FBQy9CLFVBQUksQ0FBQyxJQUFLO0FBQ1YsWUFBTSxNQUFNLElBQUk7QUFFaEIsWUFBTSxNQUFNLElBQUksaUJBQWlCO0FBQ2pDLFlBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsVUFBSSxPQUFPO0FBQ1gsVUFBSSxVQUFVLGVBQWUsS0FBSyxHQUFHO0FBQ3JDLFVBQUksVUFBVSw2QkFBNkIsS0FBSyxNQUFNLElBQUk7QUFDMUQsV0FBSyxLQUFLLGVBQWUsS0FBSyxHQUFHO0FBQ2pDLFdBQUssS0FBSyw2QkFBNkIsTUFBTyxNQUFNLEtBQUs7QUFDekQsVUFBSSxRQUFRLElBQUk7QUFDaEIsV0FBSyxRQUFRLElBQUksV0FBVztBQUM1QixVQUFJLE1BQU0sR0FBRztBQUNiLFVBQUksS0FBSyxNQUFNLElBQUk7QUFBQSxJQUNyQjtBQUFBLElBRU8sWUFBa0I7QUFDdkIsVUFBSSxLQUFLLE1BQU87QUFDaEIsWUFBTSxNQUFNLEtBQUssY0FBYztBQUMvQixVQUFJLENBQUMsSUFBSztBQUNWLFlBQU0sTUFBTSxJQUFJO0FBQ2hCLFlBQU0sTUFBTSxJQUFJLGlCQUFpQjtBQUNqQyxZQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLFVBQUksT0FBTztBQUNYLFVBQUksVUFBVSxlQUFlLEtBQUssR0FBRztBQUNyQyxVQUFJLFVBQVUsNkJBQTZCLEtBQUssTUFBTSxLQUFLO0FBQzNELFdBQUssS0FBSyxlQUFlLE1BQU0sR0FBRztBQUNsQyxXQUFLLEtBQUssNkJBQTZCLE1BQU8sTUFBTSxJQUFJO0FBQ3hELFVBQUksUUFBUSxJQUFJO0FBQ2hCLFdBQUssUUFBUSxJQUFJLFdBQVc7QUFDNUIsVUFBSSxNQUFNLEdBQUc7QUFDYixVQUFJLEtBQUssTUFBTSxLQUFLO0FBQUEsSUFDdEI7QUFBQSxJQUVPLFlBQWtCO0FBQ3ZCLFVBQUksS0FBSyxNQUFPO0FBQ2hCLFlBQU0sTUFBTSxLQUFLLGNBQWM7QUFDL0IsVUFBSSxDQUFDLElBQUs7QUFDVixZQUFNLFdBQVc7QUFDakIsWUFBTSxhQUFhLEtBQUssTUFBTSxJQUFJLGFBQWEsUUFBUTtBQUN2RCxZQUFNLFNBQVMsSUFBSSxhQUFhLEdBQUcsWUFBWSxJQUFJLFVBQVU7QUFDN0QsWUFBTSxPQUFPLE9BQU8sZUFBZSxDQUFDO0FBQ3BDLGVBQVMsSUFBSSxHQUFHLElBQUksWUFBWSxLQUFLO0FBQ25DLGFBQUssQ0FBQyxLQUFLLEtBQUssT0FBTyxJQUFJLElBQUksTUFBTSxJQUFJLElBQUksY0FBYztBQUFBLE1BQzdEO0FBQ0EsWUFBTSxRQUFRLElBQUksbUJBQW1CO0FBQ3JDLFlBQU0sU0FBUztBQUNmLFlBQU0sU0FBUyxJQUFJLG1CQUFtQjtBQUN0QyxhQUFPLE9BQU87QUFDZCxhQUFPLFVBQVUsUUFBUTtBQUN6QixhQUFPLEVBQUUsUUFBUTtBQUNqQixZQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLFdBQUssS0FBSyxRQUFRO0FBQ2xCLFlBQU0sUUFBUSxNQUFNO0FBQ3BCLGFBQU8sUUFBUSxJQUFJO0FBQ25CLFdBQUssUUFBUSxJQUFJLFdBQVc7QUFDNUIsWUFBTSxNQUFNO0FBQUEsSUFDZDtBQUFBLElBRU8sZ0JBQXNCO0FBQzNCLFVBQUksS0FBSyxNQUFPO0FBQ2hCLFlBQU0sTUFBTSxLQUFLLGNBQWM7QUFDL0IsVUFBSSxDQUFDLElBQUs7QUFDVixZQUFNLE1BQU0sSUFBSTtBQUNoQixZQUFNLFFBQVEsQ0FBQyxRQUFRLFFBQVEsTUFBTTtBQUNyQyxZQUFNLFFBQVEsQ0FBQyxNQUFNLE1BQU07QUFDekIsY0FBTSxNQUFNLElBQUksaUJBQWlCO0FBQ2pDLGNBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsWUFBSSxPQUFPO0FBQ1gsY0FBTSxJQUFJLE1BQU0sSUFBSTtBQUNwQixZQUFJLFVBQVUsZUFBZSxNQUFNLENBQUM7QUFDcEMsYUFBSyxLQUFLLGVBQWUsTUFBTyxDQUFDO0FBQ2pDLGFBQUssS0FBSyx3QkFBd0IsTUFBTSxJQUFJLEtBQUs7QUFDakQsYUFBSyxLQUFLLDZCQUE2QixNQUFPLElBQUksSUFBSTtBQUN0RCxZQUFJLFFBQVEsSUFBSTtBQUNoQixhQUFLLFFBQVEsSUFBSSxXQUFXO0FBQzVCLFlBQUksTUFBTSxDQUFDO0FBQ1gsWUFBSSxLQUFLLElBQUksSUFBSTtBQUFBLE1BQ25CLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFTyxpQkFBdUI7QUFDNUIsVUFBSSxLQUFLLE1BQU87QUFDaEIsWUFBTSxNQUFNLEtBQUssY0FBYztBQUMvQixVQUFJLENBQUMsSUFBSztBQUNWLFlBQU0sTUFBTSxJQUFJO0FBQ2hCLFlBQU0sUUFBUSxDQUFDLFFBQVEsUUFBUSxLQUFPLE9BQU87QUFDN0MsWUFBTSxRQUFRLENBQUMsTUFBTSxNQUFNO0FBQ3pCLGNBQU0sTUFBTSxJQUFJLGlCQUFpQjtBQUNqQyxjQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLFlBQUksT0FBTztBQUNYLGNBQU0sSUFBSSxNQUFNLElBQUk7QUFDcEIsWUFBSSxVQUFVLGVBQWUsTUFBTSxDQUFDO0FBQ3BDLGFBQUssS0FBSyxlQUFlLE1BQU8sQ0FBQztBQUNqQyxhQUFLLEtBQUssd0JBQXdCLE1BQU0sSUFBSSxJQUFJO0FBQ2hELGFBQUssS0FBSyw2QkFBNkIsTUFBTyxJQUFJLElBQUk7QUFDdEQsWUFBSSxRQUFRLElBQUk7QUFDaEIsYUFBSyxRQUFRLElBQUksV0FBVztBQUM1QixZQUFJLE1BQU0sQ0FBQztBQUNYLFlBQUksS0FBSyxJQUFJLElBQUk7QUFBQSxNQUNuQixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRU8sZ0JBQXNCO0FBQzNCLFVBQUksS0FBSyxNQUFPO0FBQ2hCLFlBQU0sTUFBTSxLQUFLLGNBQWM7QUFDL0IsVUFBSSxDQUFDLElBQUs7QUFDVixZQUFNLE1BQU0sSUFBSTtBQUNoQixZQUFNLE1BQU0sSUFBSSxpQkFBaUI7QUFDakMsWUFBTSxVQUFVLElBQUksV0FBVztBQUMvQixVQUFJLE9BQU87QUFDWCxVQUFJLFVBQVUsZUFBZSxLQUFLLEdBQUc7QUFDckMsVUFBSSxVQUFVLDZCQUE2QixLQUFLLE1BQU0sSUFBSTtBQUMxRCxjQUFRLEtBQUssZUFBZSxNQUFNLEdBQUc7QUFDckMsY0FBUSxLQUFLLDZCQUE2QixNQUFPLE1BQU0sSUFBSTtBQUMzRCxVQUFJLFFBQVEsT0FBTztBQUNuQixjQUFRLFFBQVEsSUFBSSxXQUFXO0FBQy9CLFVBQUksTUFBTSxHQUFHO0FBQ2IsVUFBSSxLQUFLLE1BQU0sSUFBSTtBQUVuQixZQUFNLE1BQU07QUFDWixZQUFNLE1BQU0sSUFBSSxhQUFhLEdBQUcsS0FBSyxNQUFNLElBQUksYUFBYSxHQUFHLEdBQUcsSUFBSSxVQUFVO0FBQ2hGLFlBQU0sSUFBSSxJQUFJLGVBQWUsQ0FBQztBQUM5QixlQUFTLElBQUksR0FBRyxJQUFJLEVBQUUsUUFBUSxLQUFLO0FBQ2pDLGNBQU0sTUFBTSxLQUFLLElBQUssSUFBSSxFQUFFLFNBQVUsS0FBSyxFQUFFO0FBQzdDLFVBQUUsQ0FBQyxLQUFLLEtBQUssT0FBTyxJQUFJLElBQUksS0FBSyxNQUFNO0FBQUEsTUFDekM7QUFDQSxZQUFNLE1BQU0sSUFBSSxtQkFBbUI7QUFDbkMsVUFBSSxTQUFTO0FBQ2IsWUFBTSxLQUFLLElBQUksbUJBQW1CO0FBQ2xDLFNBQUcsT0FBTztBQUNWLFNBQUcsVUFBVSxRQUFRO0FBQ3JCLFlBQU0sUUFBUSxJQUFJLFdBQVc7QUFDN0IsWUFBTSxLQUFLLFFBQVE7QUFDbkIsVUFBSSxRQUFRLEVBQUU7QUFDZCxTQUFHLFFBQVEsS0FBSztBQUNoQixZQUFNLFFBQVEsSUFBSSxXQUFXO0FBQzdCLFVBQUksTUFBTSxHQUFHO0FBQUEsSUFDZjtBQUFBLElBRU8sa0JBQXdCO0FBQzdCLFVBQUksS0FBSyxNQUFPO0FBQ2hCLFlBQU0sTUFBTSxLQUFLLGNBQWM7QUFDL0IsVUFBSSxDQUFDLElBQUs7QUFDVixZQUFNLE1BQU0sSUFBSTtBQUNoQixZQUFNLE1BQU0sSUFBSSxpQkFBaUI7QUFDakMsWUFBTSxPQUFPLElBQUksV0FBVztBQUM1QixVQUFJLE9BQU87QUFDWCxVQUFJLFVBQVUsZUFBZSxLQUFLLEdBQUc7QUFDckMsVUFBSSxVQUFVLDZCQUE2QixJQUFJLE1BQU0sSUFBSTtBQUN6RCxXQUFLLEtBQUssZUFBZSxNQUFNLEdBQUc7QUFDbEMsV0FBSyxLQUFLLDZCQUE2QixNQUFPLE1BQU0sQ0FBRztBQUN2RCxZQUFNLEtBQUssSUFBSSxtQkFBbUI7QUFDbEMsU0FBRyxPQUFPO0FBQ1YsU0FBRyxVQUFVLFFBQVE7QUFDckIsVUFBSSxRQUFRLEVBQUU7QUFDZCxTQUFHLFFBQVEsSUFBSTtBQUNmLFdBQUssUUFBUSxJQUFJLFdBQVc7QUFDNUIsVUFBSSxNQUFNLEdBQUc7QUFDYixVQUFJLEtBQUssTUFBTSxJQUFJO0FBRW5CLFlBQU0sUUFBUSxJQUFJLGlCQUFpQjtBQUNuQyxZQUFNLFFBQVEsSUFBSSxXQUFXO0FBQzdCLFlBQU0sT0FBTztBQUNiLFlBQU0sVUFBVSxlQUFlLE1BQU0sR0FBRztBQUN4QyxZQUFNLEtBQUssZUFBZSxNQUFNLEdBQUc7QUFDbkMsWUFBTSxLQUFLLDZCQUE2QixNQUFPLE1BQU0sS0FBSztBQUMxRCxZQUFNLFFBQVEsS0FBSztBQUNuQixZQUFNLFFBQVEsSUFBSSxXQUFXO0FBQzdCLFlBQU0sTUFBTSxHQUFHO0FBQ2YsWUFBTSxLQUFLLE1BQU0sSUFBSTtBQUFBLElBQ3ZCO0FBQUEsSUFFTyxlQUFlLFFBQVEsS0FBVztBQUN2QyxVQUFJLEtBQUssTUFBTztBQUNoQixZQUFNLE1BQU0sS0FBSyxjQUFjO0FBQy9CLFVBQUksQ0FBQyxJQUFLO0FBQ1YsWUFBTSxNQUFNLElBQUk7QUFDaEIsWUFBTSxNQUFNLElBQUksaUJBQWlCO0FBQ2pDLFlBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsVUFBSSxPQUFPO0FBQ1gsVUFBSSxVQUFVLGVBQWUsT0FBTyxHQUFHO0FBQ3ZDLFdBQUssS0FBSyxlQUFlLE1BQU0sR0FBRztBQUNsQyxXQUFLLEtBQUssNkJBQTZCLE1BQU8sTUFBTSxLQUFLO0FBQ3pELFVBQUksUUFBUSxJQUFJO0FBQ2hCLFdBQUssUUFBUSxJQUFJLFdBQVc7QUFDNUIsVUFBSSxNQUFNLEdBQUc7QUFDYixVQUFJLEtBQUssTUFBTSxJQUFJO0FBQUEsSUFDckI7QUFBQSxJQUVPLG1CQUFtQixZQUFZLEdBQVM7QUFDN0MsVUFBSSxLQUFLLE1BQU87QUFDaEIsWUFBTSxNQUFNLEtBQUssY0FBYztBQUMvQixVQUFJLENBQUMsSUFBSztBQUNWLFlBQU0sTUFBTSxJQUFJO0FBQ2hCLFlBQU0sWUFBWSxJQUFJLEtBQUssSUFBSSxXQUFXLENBQUMsSUFBSTtBQUMvQyxZQUFNLFFBQVEsQ0FBQyxRQUFRLFFBQVEsUUFBUSxNQUFNO0FBQzdDLFlBQU0sUUFBUSxDQUFDLFVBQVUsTUFBTTtBQUM3QixjQUFNLE1BQU0sSUFBSSxpQkFBaUI7QUFDakMsY0FBTSxPQUFPLElBQUksV0FBVztBQUM1QixZQUFJLE9BQU8sTUFBTSxNQUFNLFNBQVMsSUFBSSxTQUFTO0FBQzdDLGNBQU0sSUFBSSxNQUFNLElBQUk7QUFDcEIsWUFBSSxVQUFVLGVBQWUsV0FBVyxXQUFXLENBQUM7QUFDcEQsYUFBSyxLQUFLLGVBQWUsTUFBTyxDQUFDO0FBQ2pDLGFBQUssS0FBSyx3QkFBd0IsTUFBTSxNQUFNLFNBQVMsSUFBSSxPQUFPLE1BQU0sSUFBSSxLQUFLO0FBQ2pGLGFBQUssS0FBSyw2QkFBNkIsTUFBTyxJQUFJLElBQUk7QUFDdEQsWUFBSSxRQUFRLElBQUk7QUFDaEIsYUFBSyxRQUFRLElBQUksV0FBVztBQUM1QixZQUFJLE1BQU0sQ0FBQztBQUNYLFlBQUksS0FBSyxJQUFJLEdBQUc7QUFBQSxNQUNsQixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRU8sb0JBQTBCO0FBQy9CLFVBQUksS0FBSyxNQUFPO0FBQ2hCLFlBQU0sTUFBTSxLQUFLLGNBQWM7QUFDL0IsVUFBSSxDQUFDLElBQUs7QUFDVixZQUFNLE1BQU0sSUFBSTtBQUNoQixZQUFNLFFBQVEsQ0FBQyxRQUFRLEtBQU8sU0FBUyxPQUFPO0FBQzlDLFlBQU0sUUFBUSxDQUFDLE1BQU0sTUFBTTtBQUN6QixjQUFNLE1BQU0sSUFBSSxpQkFBaUI7QUFDakMsY0FBTSxPQUFPLElBQUksV0FBVztBQUM1QixZQUFJLE9BQU87QUFDWCxjQUFNLElBQUksTUFBTSxJQUFJO0FBQ3BCLFlBQUksVUFBVSxlQUFlLE1BQU0sQ0FBQztBQUNwQyxhQUFLLEtBQUssZUFBZSxNQUFPLENBQUM7QUFDakMsYUFBSyxLQUFLLHdCQUF3QixNQUFNLElBQUksS0FBSztBQUNqRCxhQUFLLEtBQUssNkJBQTZCLE1BQU8sSUFBSSxJQUFJO0FBQ3RELFlBQUksUUFBUSxJQUFJO0FBQ2hCLGFBQUssUUFBUSxJQUFJLFdBQVc7QUFDNUIsWUFBSSxNQUFNLENBQUM7QUFDWCxZQUFJLEtBQUssSUFBSSxJQUFJO0FBQUEsTUFDbkIsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVPLGlCQUF1QjtBQUM1QixVQUFJLEtBQUssTUFBTztBQUNoQixZQUFNLE1BQU0sS0FBSyxjQUFjO0FBQy9CLFVBQUksQ0FBQyxJQUFLO0FBQ1YsWUFBTSxNQUFNLElBQUk7QUFFaEIsT0FBQyxLQUFLLE9BQU8sRUFBRSxRQUFRLENBQUMsTUFBTSxNQUFNO0FBQ2xDLGNBQU0sTUFBTSxJQUFJLGlCQUFpQjtBQUNqQyxjQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLFlBQUksT0FBTztBQUNYLGNBQU0sSUFBSSxNQUFNLElBQUk7QUFDcEIsWUFBSSxVQUFVLGVBQWUsTUFBTSxDQUFDO0FBQ3BDLGFBQUssS0FBSyxlQUFlLE1BQU8sQ0FBQztBQUNqQyxhQUFLLEtBQUssd0JBQXdCLE1BQU0sSUFBSSxJQUFJO0FBQ2hELGFBQUssS0FBSyw2QkFBNkIsTUFBTyxJQUFJLElBQUk7QUFDdEQsWUFBSSxRQUFRLElBQUk7QUFDaEIsYUFBSyxRQUFRLElBQUksV0FBVztBQUM1QixZQUFJLE1BQU0sQ0FBQztBQUNYLFlBQUksS0FBSyxJQUFJLElBQUk7QUFBQSxNQUNuQixDQUFDO0FBRUQsWUFBTSxZQUFZLE1BQU07QUFDeEIsWUFBTSxPQUFPLElBQUksaUJBQWlCO0FBQ2xDLFlBQU0sV0FBVyxJQUFJLFdBQVc7QUFDaEMsV0FBSyxPQUFPO0FBQ1osV0FBSyxVQUFVLGVBQWUsS0FBSyxTQUFTO0FBQzVDLFdBQUssVUFBVSw2QkFBNkIsSUFBSSxZQUFZLEtBQUs7QUFDakUsZUFBUyxLQUFLLGVBQWUsTUFBTSxTQUFTO0FBQzVDLGVBQVMsS0FBSyw2QkFBNkIsTUFBTyxZQUFZLEdBQUc7QUFDakUsV0FBSyxRQUFRLFFBQVE7QUFDckIsZUFBUyxRQUFRLElBQUksV0FBVztBQUNoQyxXQUFLLE1BQU0sU0FBUztBQUNwQixXQUFLLEtBQUssWUFBWSxJQUFJO0FBRTFCLFlBQU0sWUFBWSxNQUFNO0FBQ3hCLFlBQU0sUUFBUSxDQUFDLFFBQVEsUUFBUSxLQUFPLFFBQVEsTUFBTTtBQUNwRCxZQUFNLFFBQVEsQ0FBQyxNQUFNLFFBQVE7QUFDM0IsY0FBTSxNQUFNLElBQUksaUJBQWlCO0FBQ2pDLGNBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsWUFBSSxPQUFPO0FBQ1gsY0FBTSxJQUFJLFlBQVksTUFBTTtBQUM1QixZQUFJLFVBQVUsZUFBZSxNQUFNLENBQUM7QUFDcEMsYUFBSyxLQUFLLGVBQWUsTUFBTyxDQUFDO0FBQ2pDLGFBQUssS0FBSyx3QkFBd0IsTUFBTSxJQUFJLElBQUk7QUFDaEQsYUFBSyxLQUFLLDZCQUE2QixNQUFPLElBQUksSUFBSTtBQUN0RCxZQUFJLFFBQVEsSUFBSTtBQUNoQixhQUFLLFFBQVEsSUFBSSxXQUFXO0FBQzVCLFlBQUksTUFBTSxDQUFDO0FBQ1gsWUFBSSxLQUFLLElBQUksSUFBSTtBQUFBLE1BQ25CLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFTyxjQUFvQjtBQUN6QixVQUFJLEtBQUssTUFBTztBQUNoQixZQUFNLE1BQU0sS0FBSyxjQUFjO0FBQy9CLFVBQUksQ0FBQyxJQUFLO0FBQ1YsWUFBTSxNQUFNLElBQUk7QUFDaEIsWUFBTSxVQUFVLENBQUMsUUFBUSxRQUFRLFFBQVEsUUFBUSxRQUFRLE1BQU07QUFDL0QsWUFBTSxRQUFRLENBQUMsR0FBRyxLQUFLLEtBQUssTUFBTSxNQUFNLEdBQUc7QUFDM0MsY0FBUSxRQUFRLENBQUMsTUFBTSxRQUFRO0FBQzdCLGNBQU0sTUFBTSxJQUFJLGlCQUFpQjtBQUNqQyxjQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLFlBQUksT0FBTztBQUNYLGNBQU0sSUFBSSxNQUFNLE1BQU0sR0FBRztBQUN6QixZQUFJLFVBQVUsZUFBZSxNQUFNLENBQUM7QUFDcEMsYUFBSyxLQUFLLGVBQWUsTUFBTyxDQUFDO0FBQ2pDLGFBQUssS0FBSyx3QkFBd0IsTUFBTSxJQUFJLElBQUk7QUFDaEQsYUFBSyxLQUFLLDZCQUE2QixNQUFPLElBQUksSUFBSTtBQUN0RCxZQUFJLFFBQVEsSUFBSTtBQUNoQixhQUFLLFFBQVEsSUFBSSxXQUFXO0FBQzVCLFlBQUksTUFBTSxDQUFDO0FBQ1gsWUFBSSxLQUFLLElBQUksSUFBSTtBQUFBLE1BQ25CLENBQUM7QUFBQSxJQUNIO0FBQUEsRUFDRjs7O0FDdG9CQSxzQkFBbUI7QUFzRW5CLE1BQU0scUJBQXFCO0FBRXBCLE1BQU0saUJBQU4sY0FBNkIsY0FBQUMsUUFBTyxNQUFNO0FBQUEsSUFDdkMsWUFBNEM7QUFBQSxJQUM1QyxhQUFvQyxDQUFDO0FBQUEsSUFDckMsY0FBYyxvQkFBSSxJQUFvQztBQUFBLElBQ3RELGNBQWM7QUFBQSxJQUNkLGtCQUFrQjtBQUFBLElBQ2xCLGNBQWM7QUFBQSxJQUNkLFlBQVk7QUFBQSxJQUNaLHFCQUFxQjtBQUFBO0FBQUE7QUFBQSxJQUdyQjtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBLGdCQUE0QyxDQUFDO0FBQUEsSUFDN0M7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQSxhQUE2QixDQUFDO0FBQUEsSUFDOUIsa0JBQW1DLENBQUM7QUFBQTtBQUFBLElBR3BDO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQSxzQkFBNEQ7QUFBQSxJQUM1RDtBQUFBLElBQ0E7QUFBQSxJQUVBLGVBQThCLENBQUM7QUFBQSxJQUMvQixZQUF3QixDQUFDO0FBQUEsSUFDekIsb0JBQXdDLENBQUM7QUFBQSxJQUN6QyxhQUFrQyxDQUFDO0FBQUEsSUFDbkMsaUJBQWlCO0FBQUE7QUFBQSxJQUdqQixXQUFXO0FBQUEsSUFDWCxXQUFXO0FBQUEsSUFDWCxlQUFlO0FBQUEsSUFDZixlQUFlO0FBQUEsSUFDZixlQUFlO0FBQUE7QUFBQSxJQUdmO0FBQUE7QUFBQSxJQUdBLFVBQVU7QUFBQSxJQUNWLFVBQVU7QUFBQSxJQUNWLFVBQVU7QUFBQSxJQUNWLFVBQVU7QUFBQSxJQUVsQixjQUFjO0FBQ1osWUFBTSxFQUFFLEtBQUssaUJBQWlCLENBQUM7QUFBQSxJQUNqQztBQUFBLElBRU8sVUFDTCxZQUNBLFVBQ0EsV0FDTTtBQUNOLFdBQUssYUFBYTtBQUNsQixXQUFLLGNBQWM7QUFDbkIsV0FBSyxZQUFZO0FBQ2pCLFVBQUksS0FBSyxPQUFPLFdBQVcsZ0JBQWdCLEtBQUssS0FBSyxXQUFXLFNBQVMsR0FBRztBQUMxRSxhQUFLLG1CQUFtQjtBQUFBLE1BQzFCO0FBQUEsSUFDRjtBQUFBLElBRU8sVUFBZ0I7QUFDckIsV0FBSyxLQUFLLE1BQU0sZ0JBQWdCLHFDQUFxQztBQUNyRSxXQUFLLEtBQUssTUFBTSxjQUFjLCtCQUErQjtBQUM3RCxXQUFLLEtBQUssTUFBTSxZQUFZLDZCQUE2QjtBQUN6RCxXQUFLLEtBQUssTUFBTSxlQUFlLGdDQUFnQztBQUMvRCxXQUFLLEtBQUssTUFBTSxjQUFjLCtCQUErQjtBQUFBLElBQy9EO0FBQUEsSUFFTyxTQUFlO0FBRXBCLFdBQUssYUFBYSxDQUFDO0FBQ25CLFdBQUssa0JBQWtCLENBQUM7QUFDeEIsV0FBSyxnQkFBZ0IsQ0FBQztBQUN0QixXQUFLLFlBQVksQ0FBQztBQUNsQixXQUFLLG9CQUFvQixDQUFDO0FBQzFCLFdBQUssYUFBYSxDQUFDO0FBQ25CLFdBQUssaUJBQWlCO0FBQ3RCLFdBQUssZUFBZTtBQUNwQixXQUFLLFlBQVk7QUFDakIsV0FBSyxxQkFBcUI7QUFFMUIsWUFBTSxJQUFJLEtBQUssTUFBTTtBQUNyQixZQUFNLElBQUksS0FBSyxNQUFNO0FBQ3JCLFdBQUssV0FBVyxJQUFJO0FBQ3BCLFdBQUssV0FBVyxJQUFJO0FBQ3BCLFdBQUssZUFBZSxLQUFLO0FBQ3pCLFdBQUssZUFBZSxLQUFLO0FBR3pCLFdBQUssVUFBVSxLQUFLLElBQUksTUFBTSxJQUFJLEdBQUcsSUFBSSxHQUFHLGNBQWMsRUFBRSxVQUFVLEtBQUssR0FBRztBQUc5RSxXQUFLLGtCQUFrQixLQUFLLElBQUksU0FBUyxFQUFFLFNBQVMsQ0FBQztBQUNyRCxXQUFLLGVBQWUsQ0FBQztBQUNyQixlQUFTLElBQUksR0FBRyxJQUFJLElBQUksS0FBSztBQUMzQixhQUFLLGFBQWEsS0FBSztBQUFBLFVBQ3JCLEdBQUcsS0FBSyxPQUFPLElBQUk7QUFBQSxVQUNuQixHQUFHLEtBQUssT0FBTyxJQUFJLElBQUk7QUFBQSxVQUN2QixJQUFJLElBQUksS0FBSyxPQUFPLElBQUk7QUFBQSxVQUN4QixJQUFJLEtBQUssS0FBSyxPQUFPLElBQUk7QUFBQSxVQUN6QixHQUFHLE1BQU0sS0FBSyxPQUFPLElBQUk7QUFBQSxVQUN6QixPQUFPLE9BQU8sS0FBSyxPQUFPLElBQUk7QUFBQSxRQUNoQyxDQUFDO0FBQUEsTUFDSDtBQUdBLFdBQUssaUJBQWlCLEtBQUssSUFDeEIsS0FBSyxJQUFJLE1BQU0sSUFBSSxNQUFNLHdDQUFtQztBQUFBLFFBQzNELFlBQVk7QUFBQSxRQUNaLFVBQVU7QUFBQSxRQUNWLE9BQU87QUFBQSxRQUNQLFFBQVE7QUFBQSxRQUNSLGlCQUFpQjtBQUFBLE1BQ25CLENBQUMsRUFDQSxVQUFVLEtBQUssR0FBRyxFQUNsQixTQUFTLEVBQUU7QUFHZCxXQUFLLGlCQUFpQjtBQUd0QixXQUFLLGNBQWMsS0FBSyxJQUNyQixNQUFNLEdBQUcsR0FBRyxZQUFZLEVBQ3hCLFNBQVMsRUFBRSxFQUNYLGVBQWUsRUFBRSxlQUFlLEtBQUssQ0FBQztBQUN6QyxXQUFLLGFBQWEsS0FBSyxJQUNwQixLQUFLLEdBQUcsR0FBRyxlQUFlO0FBQUEsUUFDekIsWUFBWTtBQUFBLFFBQ1osVUFBVTtBQUFBLFFBQ1YsT0FBTztBQUFBLFFBQ1AsaUJBQWlCO0FBQUEsUUFDakIsU0FBUyxFQUFFLEdBQUcsR0FBRyxHQUFHLEVBQUU7QUFBQSxNQUN4QixDQUFDLEVBQ0EsVUFBVSxLQUFLLEdBQUcsRUFDbEIsU0FBUyxFQUFFO0FBRWQsV0FBSyxZQUFZLEdBQUcsZUFBZSxNQUFNO0FBQ3ZDLFlBQUksS0FBSyxVQUFXO0FBQ3BCLGFBQUssT0FBTyxJQUFJLEVBQUUsU0FBUyxLQUFLLGFBQWEsT0FBTyxLQUFLLFlBQVksUUFBUSxXQUFXLElBQUksTUFBTSxVQUFVLElBQUksQ0FBQztBQUFBLE1BQ25ILENBQUM7QUFDRCxXQUFLLFlBQVksR0FBRyxjQUFjLE1BQU07QUFDdEMsYUFBSyxPQUFPLElBQUksRUFBRSxTQUFTLEtBQUssYUFBYSxPQUFPLEtBQUssWUFBWSxRQUFRLFdBQVcsR0FBRyxVQUFVLElBQUksQ0FBQztBQUFBLE1BQzVHLENBQUM7QUFDRCxXQUFLLFlBQVksR0FBRyxlQUFlLE1BQU07QUFDdkMsWUFBSSxLQUFLLFVBQVc7QUFDcEIsYUFBSyxXQUFXLGNBQWM7QUFBQSxNQUNoQyxDQUFDO0FBR0QsV0FBSyxpQkFBaUIsS0FBSyxJQUN4QixNQUFNLEdBQUcsR0FBRyxVQUFVLEVBQ3RCLFNBQVMsRUFBRSxFQUNYLGVBQWUsRUFBRSxlQUFlLEtBQUssQ0FBQztBQUN6QyxXQUFLLGdCQUFnQixLQUFLLElBQ3ZCLEtBQUssR0FBRyxHQUFHLGtCQUFrQjtBQUFBLFFBQzVCLFlBQVk7QUFBQSxRQUNaLFVBQVU7QUFBQSxRQUNWLE9BQU87QUFBQSxRQUNQLGlCQUFpQjtBQUFBLFFBQ2pCLFNBQVMsRUFBRSxHQUFHLEdBQUcsR0FBRyxFQUFFO0FBQUEsTUFDeEIsQ0FBQyxFQUNBLFVBQVUsS0FBSyxHQUFHLEVBQ2xCLFNBQVMsRUFBRTtBQUVkLGVBQVMsSUFBSSxHQUFHLElBQUksR0FBRyxLQUFLO0FBQzFCLGNBQU0sT0FBTyxLQUFLLElBQUksTUFBTSxHQUFHLEdBQUcsWUFBWSxFQUFFLFNBQVMsRUFBRSxFQUFFLFdBQVcsS0FBSztBQUM3RSxhQUFLLGNBQWMsS0FBSyxJQUFJO0FBQUEsTUFDOUI7QUFFQSxXQUFLLGVBQWUsR0FBRyxlQUFlLE1BQU07QUFDMUMsWUFBSSxLQUFLLFVBQVc7QUFDcEIsYUFBSyxPQUFPLElBQUksRUFBRSxTQUFTLEtBQUssZ0JBQWdCLE9BQU8sS0FBSyxlQUFlLFFBQVEsV0FBVyxJQUFJLE1BQU0sVUFBVSxJQUFJLENBQUM7QUFBQSxNQUN6SCxDQUFDO0FBQ0QsV0FBSyxlQUFlLEdBQUcsY0FBYyxNQUFNO0FBQ3pDLGFBQUssT0FBTyxJQUFJLEVBQUUsU0FBUyxLQUFLLGdCQUFnQixPQUFPLEtBQUssZUFBZSxRQUFRLFdBQVcsR0FBRyxVQUFVLElBQUksQ0FBQztBQUFBLE1BQ2xILENBQUM7QUFDRCxXQUFLLGVBQWUsR0FBRyxlQUFlLE1BQU07QUFDMUMsWUFBSSxLQUFLLFVBQVc7QUFDcEIsYUFBSyxXQUFXLGVBQWU7QUFBQSxNQUNqQyxDQUFDO0FBR0QsV0FBSyxlQUFlLEtBQUssSUFDdEIsTUFBTSxHQUFHLEdBQUcsYUFBYSxFQUN6QixTQUFTLEVBQUUsRUFDWCxlQUFlLEVBQUUsZUFBZSxLQUFLLENBQUM7QUFDekMsV0FBSyxnQkFBZ0IsS0FBSyxJQUFJLE9BQU8sR0FBRyxHQUFHLElBQUksU0FBVSxDQUFDLEVBQUUsU0FBUyxFQUFFO0FBQ3ZFLFdBQUssWUFBWSxLQUFLLElBQUksT0FBTyxHQUFHLEdBQUcsR0FBRyxVQUFVLENBQUMsRUFBRSxTQUFTLEVBQUU7QUFDbEUsV0FBSyxjQUFjLEtBQUssSUFDckIsS0FBSyxHQUFHLEdBQUcsZUFBZTtBQUFBLFFBQ3pCLFlBQVk7QUFBQSxRQUNaLFVBQVU7QUFBQSxRQUNWLE9BQU87QUFBQSxRQUNQLGlCQUFpQjtBQUFBLFFBQ2pCLFNBQVMsRUFBRSxHQUFHLEdBQUcsR0FBRyxFQUFFO0FBQUEsTUFDeEIsQ0FBQyxFQUNBLFVBQVUsS0FBSyxHQUFHLEVBQ2xCLFNBQVMsRUFBRTtBQUVkLFdBQUssYUFBYSxHQUFHLGVBQWUsTUFBTTtBQUN4QyxZQUFJLEtBQUssVUFBVztBQUNwQixhQUFLLE9BQU8sSUFBSSxFQUFFLFNBQVMsS0FBSyxjQUFjLE9BQU8sS0FBSyxhQUFhLFFBQVEsV0FBVyxJQUFJLE1BQU0sVUFBVSxJQUFJLENBQUM7QUFBQSxNQUNySCxDQUFDO0FBQ0QsV0FBSyxhQUFhLEdBQUcsY0FBYyxNQUFNO0FBQ3ZDLGFBQUssT0FBTyxJQUFJLEVBQUUsU0FBUyxLQUFLLGNBQWMsT0FBTyxLQUFLLGFBQWEsUUFBUSxXQUFXLEdBQUcsVUFBVSxJQUFJLENBQUM7QUFBQSxNQUM5RyxDQUFDO0FBQ0QsV0FBSyxhQUFhLEdBQUcsZUFBZSxNQUFNO0FBQ3hDLFlBQUksS0FBSyxVQUFXO0FBQ3BCLGFBQUssV0FBVyxhQUFhO0FBQUEsTUFDL0IsQ0FBQztBQUdELFdBQUsscUJBQXFCLEtBQUssSUFBSSxTQUFTLEVBQUUsU0FBUyxFQUFFO0FBQ3pELFdBQUssbUJBQW1CLEtBQUssSUFBSSxTQUFTLEVBQUUsU0FBUyxFQUFFO0FBR3ZELFVBQUksS0FBSyxTQUFTLE9BQU8sa0JBQWtCLEdBQUc7QUFDNUMsYUFBSyxTQUFTLE9BQU8sa0JBQWtCO0FBQUEsTUFDekM7QUFDQSxXQUFLLHNCQUFzQixLQUFLLFNBQVMsYUFBYSxvQkFBb0IsS0FBSyxHQUFHO0FBQ2xGLFdBQUssb0JBQW9CLEtBQUssSUFDM0IsTUFBTSxJQUFJLEdBQUcsSUFBSSxHQUFHLGtCQUFrQixFQUN0QyxTQUFTLEVBQUUsRUFDWCxXQUFXLEtBQUs7QUFHbkIsV0FBSyxnQkFBZ0IsS0FBSyxJQUN2QixVQUFVLElBQUksR0FBRyxJQUFJLEdBQUcsR0FBRyxHQUFHLFFBQVUsQ0FBQyxFQUN6QyxTQUFTLEVBQUU7QUFHZCxXQUFLLG9CQUFvQixLQUFLLElBQUksU0FBUyxFQUFFLFNBQVMsRUFBRTtBQUd4RCxXQUFLLE1BQU0sR0FBRyxlQUFlLENBQUMsTUFBNEI7QUFDeEQsYUFBSyxXQUFXLEVBQUU7QUFDbEIsYUFBSyxXQUFXLEVBQUU7QUFBQSxNQUNwQixDQUFDO0FBQ0QsV0FBSyxNQUFNLEdBQUcsZUFBZSxDQUFDLE1BQTRCO0FBQ3hELGFBQUssV0FBVyxFQUFFO0FBQ2xCLGFBQUssV0FBVyxFQUFFO0FBQUEsTUFDcEIsQ0FBQztBQUdELFdBQUssWUFBWSxHQUFHLENBQUM7QUFDckIsV0FBSyxtQkFBbUI7QUFFeEIsV0FBSyxnQkFBZ0IsQ0FBQyxhQUFrQztBQUN0RCxhQUFLLFlBQVksU0FBUyxPQUFPLFNBQVMsTUFBTTtBQUFBLE1BQ2xEO0FBQ0EsV0FBSyxNQUFNLEdBQUcsVUFBVSxLQUFLLGFBQWE7QUFDMUMsV0FBSyxPQUFPLEtBQUssWUFBWSxNQUFNO0FBQ2pDLFlBQUksS0FBSyxlQUFlO0FBQ3RCLGVBQUssTUFBTSxJQUFJLFVBQVUsS0FBSyxhQUFhO0FBQUEsUUFDN0M7QUFBQSxNQUNGLENBQUM7QUFFRCxXQUFLLFdBQVcsUUFBUTtBQUFBLElBQzFCO0FBQUEsSUFFUSxtQkFBeUI7QUFDL0IsWUFBTSxNQUFxQixDQUFDLEdBQUcsR0FBRyxHQUFHLEdBQUcsR0FBRyxDQUFDO0FBQzVDLFlBQU0sWUFBWSxDQUFDLE9BQU8sTUFBTSxPQUFPLE9BQU8sUUFBUSxJQUFJO0FBRTFELFVBQUksUUFBUSxDQUFDLElBQUksUUFBUTtBQUN2QixjQUFNLFlBQVksS0FBSyxXQUFXLEtBQUssQ0FBQyxNQUFNLEVBQUUsT0FBTyxFQUFFO0FBQ3pELGNBQU0sWUFBWSxLQUFLLElBQUksVUFBVSxHQUFHLENBQUMsRUFBRSxTQUFTLEVBQUUsRUFBRSxZQUFZLFVBQVUsR0FBRyxDQUFDO0FBRWxGLGNBQU0sUUFBUTtBQUNkLGNBQU0sUUFBUTtBQUNkLGNBQU0sVUFBVSxLQUFLLElBQ2xCLFVBQVUsR0FBRyxHQUFHLE9BQU8sT0FBTyxVQUFVLElBQUksRUFDNUMsZUFBZSxLQUFLLFNBQVUsQ0FBQztBQUVsQyxjQUFNLFNBQVMsS0FBSyxJQUNqQixPQUFPLEdBQUcsQ0FBQyxRQUFRLElBQUksR0FBRyxHQUFHLFVBQVUsQ0FBQyxFQUN4QyxlQUFlLEtBQUssU0FBVSxDQUFDO0FBRWxDLGNBQU0sYUFBYSxLQUFLLElBQ3JCLEtBQUssR0FBRyxLQUFLLEdBQUcsRUFBRSxLQUFLLFdBQVcsY0FBYyxRQUFRLEVBQUUsRUFBRSxJQUFJO0FBQUEsVUFDL0QsWUFBWTtBQUFBLFVBQ1osVUFBVTtBQUFBLFVBQ1YsT0FBTztBQUFBLFFBQ1QsQ0FBQyxFQUNBLFVBQVUsS0FBSyxHQUFHO0FBRXJCLGNBQU0sY0FBYyxLQUFLLElBQ3RCLEtBQUssR0FBRyxHQUFHLFdBQVcsZ0JBQWdCLEtBQUs7QUFBQSxVQUMxQyxZQUFZO0FBQUEsVUFDWixVQUFVO0FBQUEsVUFDVixPQUFPO0FBQUEsUUFDVCxDQUFDLEVBQ0EsVUFBVSxLQUFLLEdBQUc7QUFFckIsY0FBTSxjQUFjLEtBQUssSUFDdEIsS0FBSyxHQUFHLElBQUksZ0JBQWdCO0FBQUEsVUFDM0IsWUFBWTtBQUFBLFVBQ1osVUFBVTtBQUFBLFVBQ1YsT0FBTztBQUFBLFVBQ1AsaUJBQWlCO0FBQUEsVUFDakIsU0FBUyxFQUFFLEdBQUcsR0FBRyxHQUFHLEVBQUU7QUFBQSxRQUN4QixDQUFDLEVBQ0EsVUFBVSxLQUFLLEdBQUc7QUFFckIsY0FBTSxhQUFhLEtBQUssSUFDckIsTUFBTSxRQUFRLElBQUksSUFBSSxDQUFDLFFBQVEsSUFBSSxJQUFJLFlBQVksRUFDbkQsZUFBZSxJQUFJLEVBQUUsRUFDckIsV0FBVyxLQUFLO0FBRW5CLGtCQUFVLElBQUksQ0FBQyxTQUFTLFFBQVEsWUFBWSxhQUFhLGFBQWEsVUFBVSxDQUFDO0FBQ2pGLGtCQUFVLFFBQVEsT0FBTyxLQUFLO0FBQzlCLGtCQUFVLGVBQWUsRUFBRSxlQUFlLEtBQUssQ0FBQztBQUVoRCxrQkFBVSxHQUFHLGVBQWUsTUFBTTtBQUNoQyxjQUFJLEtBQUssVUFBVztBQUNwQixnQkFBTSxVQUFVLEtBQUssV0FBVyxHQUFHO0FBQ25DLGNBQUksQ0FBQyxRQUFTO0FBQ2QsZUFBSyxPQUFPLElBQUk7QUFBQSxZQUNkLFNBQVM7QUFBQSxZQUNULE9BQU8sUUFBUSxZQUFZO0FBQUEsWUFDM0IsVUFBVTtBQUFBLFVBQ1osQ0FBQztBQUFBLFFBQ0gsQ0FBQztBQUVELGtCQUFVLEdBQUcsY0FBYyxNQUFNO0FBQy9CLGdCQUFNLFVBQVUsS0FBSyxXQUFXLEdBQUc7QUFDbkMsY0FBSSxDQUFDLFFBQVM7QUFDZCxlQUFLLE9BQU8sSUFBSTtBQUFBLFlBQ2QsU0FBUztBQUFBLFlBQ1QsT0FBTyxRQUFRO0FBQUEsWUFDZixVQUFVO0FBQUEsVUFDWixDQUFDO0FBQUEsUUFDSCxDQUFDO0FBRUQsa0JBQVUsR0FBRyxlQUFlLE1BQU07QUFDaEMsY0FBSSxLQUFLLFVBQVc7QUFDcEIsZUFBSyxXQUFXLGtCQUFrQixFQUFFO0FBQUEsUUFDdEMsQ0FBQztBQUVELGFBQUssV0FBVyxLQUFLO0FBQUEsVUFDbkI7QUFBQSxVQUNBO0FBQUEsVUFDQTtBQUFBLFVBQ0E7QUFBQSxVQUNBO0FBQUEsVUFDQTtBQUFBLFVBQ0E7QUFBQSxVQUNBO0FBQUEsVUFDQSxXQUFXO0FBQUEsUUFDYixDQUFDO0FBQUEsTUFDSCxDQUFDO0FBQUEsSUFDSDtBQUFBLElBRVEsV0FBVyxJQUFZLElBQXNDO0FBQ25FLGFBQU87QUFBQSxRQUNMLEdBQUcsS0FBSyxVQUFVLEtBQUssS0FBSztBQUFBLFFBQzVCLEdBQUcsS0FBSyxVQUFVLEtBQUssS0FBSztBQUFBLE1BQzlCO0FBQUEsSUFDRjtBQUFBLElBRVEsWUFBWSxHQUFXLEdBQWlCO0FBQzlDLFlBQU0sT0FBTztBQUNiLFlBQU0sT0FBTztBQUViLFlBQU0sUUFBUSxLQUFLLElBQUksSUFBSSxNQUFNLElBQUksSUFBSTtBQUN6QyxXQUFLLFVBQVUsT0FBTztBQUN0QixXQUFLLFVBQVUsT0FBTztBQUN0QixXQUFLLFdBQVcsSUFBSSxLQUFLLFdBQVc7QUFFcEMsV0FBSyxVQUFVLEtBQUssSUFBSSxHQUFHLElBQUksS0FBSyxPQUFPO0FBRTNDLFdBQUssUUFDRixZQUFZLEtBQUssVUFBVSxLQUFLLFVBQVUsS0FBSyxLQUFLLFVBQVUsS0FBSyxVQUFVLEdBQUcsRUFDaEYsZUFBZSxLQUFLLFNBQVMsS0FBSyxPQUFPO0FBRzVDLFlBQU0sWUFBWSxLQUFLLElBQUksSUFBSSxLQUFLLFdBQVcsT0FBTyxJQUFJLEVBQUUsQ0FBQztBQUM3RCxZQUFNLGFBQWEsS0FBSyxJQUFJLElBQUksS0FBSyxLQUFLLFdBQVcsT0FBTyxJQUFJLEVBQUUsQ0FBQztBQUNuRSxZQUFNLFdBQVcsS0FBSyxJQUFJLElBQUksS0FBSyxXQUFXLE1BQU0sS0FBSyxFQUFFLENBQUM7QUFDNUQsWUFBTSxjQUFjLEtBQUssSUFBSSxJQUFJLE1BQU0sS0FBSyxXQUFXLE1BQU0sS0FBSyxFQUFFLENBQUM7QUFFckUsWUFBTSxnQkFBZ0IsWUFBWSxjQUFjO0FBQ2hELFlBQU0sU0FBUyxLQUFLLElBQUksS0FBSyxhQUFhLFNBQVM7QUFDbkQsWUFBTSxTQUFTLEtBQUssSUFBSSxLQUFLLGNBQWMsUUFBUTtBQUVuRCxXQUFLLGVBQWUsWUFBWSxjQUFjLFdBQVcsS0FBSyxJQUFJLElBQUksU0FBUyxJQUFJLENBQUM7QUFDcEYsWUFBTSxnQkFBZ0IsS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLElBQUksS0FBSyxNQUFNLFNBQVMsS0FBSyxDQUFDLENBQUM7QUFDM0UsV0FBSyxlQUFlLFlBQVksR0FBRyxhQUFhLElBQUk7QUFHcEQsWUFBTSxVQUFVLFdBQVcsS0FBSyxJQUFJLElBQUksU0FBUyxJQUFJO0FBQ3JELFlBQU0sUUFBUSxLQUFLLElBQUksS0FBSyxjQUFjLFVBQVUsQ0FBQztBQUNyRCxZQUFNLFFBQVEsU0FBUztBQUN2QixZQUFNLFFBQVEsUUFBUTtBQUN0QixZQUFNLFlBQVksS0FBSyxJQUFJLEtBQUssS0FBSyxJQUFJLE1BQU0sS0FBSyxLQUFLLFFBQVEsTUFBTSxNQUFNLFFBQVEsTUFBTSxHQUFHLENBQUMsQ0FBQztBQUVoRyxXQUFLLFdBQVcsUUFBUSxDQUFDLE1BQU0sUUFBUTtBQUNyQyxjQUFNLE1BQU0sTUFBTTtBQUNsQixjQUFNLE1BQU0sS0FBSyxNQUFNLE1BQU0sQ0FBQztBQUM5QixjQUFNLEtBQUssWUFBWSxTQUFTLE1BQU07QUFDdEMsY0FBTSxLQUFLLFVBQVUsU0FBUyxNQUFNO0FBQ3BDLGFBQUssWUFBWTtBQUNqQixhQUFLLFVBQVUsWUFBWSxJQUFJLEVBQUUsRUFBRSxTQUFTLFNBQVM7QUFBQSxNQUN2RCxDQUFDO0FBR0QsWUFBTSxRQUFRLEtBQUssSUFBSSxJQUFJLElBQUksS0FBSyxXQUFXLEtBQUssSUFBSSxFQUFFLENBQUM7QUFDM0QsWUFBTSxnQkFBZ0IsS0FBSyxJQUFJLE1BQU0sS0FBSyxJQUFJLE1BQU0sS0FBSyxJQUFJLElBQUksTUFBTSxJQUFJLEdBQUcsSUFBSSxJQUFJLENBQUM7QUFHdkYsWUFBTSxTQUFTLEtBQUssSUFBSSxJQUFJLEtBQUssSUFBSSxJQUFJLE1BQU0sS0FBSyxXQUFXLE1BQU0sSUFBSSxFQUFFLENBQUMsQ0FBQztBQUM3RSxZQUFNLFNBQVMsUUFBUSxnQkFBZ0I7QUFDdkMsV0FBSyxZQUFZLFlBQVksUUFBUSxNQUFNLEVBQUUsU0FBUyxnQkFBZ0IsSUFBSSxFQUFFLFFBQVEsYUFBYSxnQkFBZ0IsSUFBSTtBQUNySCxXQUFLLFdBQVcsWUFBWSxRQUFRLEtBQUssSUFBSSxJQUFJLElBQUksU0FBUyxnQkFBZ0IsR0FBRyxDQUFDO0FBR2xGLFlBQU0sTUFBTSxLQUFLLElBQUksU0FBUyxLQUFLLEtBQUssSUFBSSxJQUFJLE1BQU0sS0FBSyxXQUFXLE1BQU0sR0FBRyxFQUFFLENBQUMsQ0FBQztBQUNuRixZQUFNLE1BQU0sUUFBUSxnQkFBZ0I7QUFDcEMsV0FBSyxlQUFlLFlBQVksS0FBSyxHQUFHLEVBQUUsU0FBUyxnQkFBZ0IsSUFBSSxFQUFFLFFBQVEsYUFBYSxnQkFBZ0IsSUFBSTtBQUNsSCxXQUFLLGNBQWMsWUFBWSxLQUFLLEtBQUssSUFBSSxJQUFJLElBQUksTUFBTSxnQkFBZ0IsRUFBRSxDQUFDO0FBRzlFLFdBQUssY0FBYyxRQUFRLENBQUMsTUFBTSxNQUFNO0FBQ3RDLGNBQU0sTUFBTSxJQUFJO0FBQ2hCLGNBQU0sTUFBTSxLQUFLLE1BQU0sSUFBSSxDQUFDO0FBQzVCLGNBQU0sS0FBSyxPQUFPLE1BQU0sTUFBTSxLQUFLLGdCQUFnQjtBQUNuRCxjQUFNLEtBQUssT0FBTyxRQUFRLElBQUksTUFBTSxPQUFPLGdCQUFnQjtBQUMzRCxhQUFLLFlBQVksSUFBSSxFQUFFLEVBQUUsZUFBZSxLQUFLLGdCQUFnQixLQUFLLEtBQUssZ0JBQWdCLEdBQUc7QUFBQSxNQUM1RixDQUFDO0FBR0QsWUFBTSxNQUFNLEtBQUssSUFBSSxJQUFJLElBQUksS0FBSyxJQUFJLGFBQWEsSUFBSSxLQUFLLFdBQVcsT0FBTyxJQUFJLEVBQUUsQ0FBQyxDQUFDO0FBQ3RGLFlBQU0sTUFBTSxLQUFLLElBQUksS0FBSyxLQUFLLElBQUksSUFBSSxNQUFNLEtBQUssV0FBVyxPQUFPLElBQUksRUFBRSxDQUFDLENBQUM7QUFDNUUsWUFBTSxVQUFVLGdCQUFnQjtBQUNoQyxXQUFLLGFBQWEsWUFBWSxLQUFLLEdBQUcsRUFBRSxTQUFTLE9BQU8sRUFBRSxRQUFRLGFBQWEsT0FBTztBQUN0RixXQUFLLFVBQVUsWUFBWSxLQUFLLE1BQU0sVUFBVSxFQUFFO0FBQ2xELFdBQUssY0FBYyxZQUFZLEtBQUssTUFBTSxVQUFVLEVBQUU7QUFDdEQsV0FBSyxZQUFZLFlBQVksS0FBSyxNQUFNLFVBQVUsR0FBRztBQUdyRCxXQUFLLHNCQUFzQixHQUFHLEdBQUcsT0FBTyxhQUFhO0FBR3JELFdBQUssa0JBQWtCLFlBQVksSUFBSSxHQUFHLElBQUksQ0FBQyxFQUFFLGVBQWUsR0FBRyxDQUFDO0FBQ3BFLFdBQUssY0FBYyxZQUFZLElBQUksR0FBRyxJQUFJLENBQUMsRUFBRSxRQUFRLEdBQUcsQ0FBQztBQUFBLElBQzNEO0FBQUEsSUFFUSxzQkFBc0IsR0FBVyxHQUFXLE9BQWUsV0FBeUI7QUFDMUYsWUFBTSxTQUFTLEtBQUssSUFBSSxJQUFJLE1BQU0sS0FBSyxXQUFXLE1BQU0sSUFBSSxFQUFFLENBQUM7QUFDL0QsWUFBTSxPQUFPLEtBQUssSUFBSSxJQUFJLElBQUksS0FBSyxXQUFXLE1BQU0sSUFBSSxFQUFFLENBQUM7QUFDM0QsWUFBTSxPQUFPLEtBQUssSUFBSSxLQUFLLE9BQU8sTUFBTTtBQUN4QyxZQUFNLFlBQVksS0FBSyxJQUFJLE1BQU0sS0FBSyxJQUFJLEdBQUssWUFBWSxJQUFJLENBQUM7QUFFaEUsV0FBSyxnQkFBZ0IsUUFBUSxDQUFDLE1BQU0sUUFBUTtBQUMxQyxjQUFNLElBQUksS0FBSyxnQkFBZ0IsVUFBVSxJQUFJLE1BQU0sTUFBTTtBQUN6RCxjQUFNLEtBQUssU0FBUyxJQUFJO0FBQ3hCLGNBQU0sS0FBSyxLQUFLLElBQUksSUFBSSxJQUFJLFNBQVMsTUFBTSxNQUFNLElBQUksTUFBTSxHQUFHO0FBQzlELGFBQUssVUFBVSxZQUFZLElBQUksRUFBRSxFQUFFLFNBQVMsU0FBUztBQUFBLE1BQ3ZELENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFTyxxQkFBMkI7QUFDaEMsVUFBSSxjQUFjO0FBQ2xCLFVBQUksYUFBYTtBQUVqQixXQUFLLFdBQVcsUUFBUSxDQUFDLFNBQVM7QUFDaEMsY0FBTSxZQUFZLEtBQUssV0FBVyxLQUFLLENBQUMsTUFBTSxFQUFFLE9BQU8sS0FBSyxFQUFFO0FBQzlELGNBQU0sT0FBTyxLQUFLLFlBQVksSUFBSSxLQUFLLEVBQUU7QUFDekMsWUFBSSxXQUFXO0FBQ2IsZUFBSyxXQUFXLFFBQVEsR0FBRyxLQUFLLEVBQUUsS0FBSyxVQUFVLFVBQVUsRUFBRTtBQUM3RCxlQUFLLFlBQVksUUFBUSxVQUFVLFlBQVk7QUFBQSxRQUNqRDtBQUVBLGNBQU0sU0FBUyxXQUFXLFVBQVUsVUFBVTtBQUM5QyxjQUFNLFFBQVEsTUFBTSx3QkFBd0I7QUFFNUMsWUFBSSxNQUFNLFFBQVE7QUFDaEI7QUFDQSxjQUFJLEtBQUssVUFBVztBQUNwQixlQUFLLFFBQVEsYUFBYSxVQUFVLElBQUk7QUFDeEMsZUFBSyxRQUFRLGVBQWUsS0FBSyxTQUFVLENBQUM7QUFDNUMsZUFBSyxPQUFPLGFBQWEsU0FBVSxDQUFDO0FBQ3BDLGVBQUssWUFDRixRQUFRLFNBQVMsS0FBSyxFQUFFLEtBQUssS0FBSyxRQUFRLEVBQUUsRUFDNUMsU0FBUyxTQUFTLEVBQ2xCLG1CQUFtQixTQUFTO0FBQy9CLGVBQUssV0FBVyxXQUFXLEtBQUssU0FBUztBQUFBLFFBQzNDLFdBQVcsUUFBUSxHQUFHO0FBQ3BCLGVBQUssUUFBUSxhQUFhLFVBQVUsSUFBSTtBQUN4QyxlQUFLLFFBQVEsZUFBZSxLQUFLLFVBQVUsQ0FBQztBQUM1QyxlQUFLLE9BQU8sYUFBYSxVQUFVLENBQUM7QUFDcEMsZUFBSyxZQUNGLFFBQVEsR0FBRyxLQUFLLElBQUksTUFBTSxPQUFPLEVBQ2pDLFNBQVMsU0FBUyxFQUNsQixtQkFBbUIsU0FBUztBQUMvQixlQUFLLFdBQVcsV0FBVyxLQUFLO0FBQUEsUUFDbEMsT0FBTztBQUNMLGVBQUssUUFBUSxhQUFhLFVBQVUsSUFBSTtBQUN4QyxlQUFLLFFBQVEsZUFBZSxLQUFLLFNBQVUsQ0FBQztBQUM1QyxlQUFLLE9BQU8sYUFBYSxVQUFVLENBQUM7QUFDcEMsZUFBSyxZQUNGLFFBQVEsS0FBSyxNQUFNLGFBQVEsRUFDM0IsU0FBUyxTQUFTLEVBQ2xCLG1CQUFtQixTQUFTO0FBQy9CLGVBQUssV0FBVyxXQUFXLEtBQUs7QUFBQSxRQUNsQztBQUFBLE1BQ0YsQ0FBQztBQUdELFdBQUssY0FBYyxRQUFRLENBQUMsTUFBTSxRQUFRO0FBQ3hDLGFBQUssV0FBVyxNQUFNLFVBQVU7QUFBQSxNQUNsQyxDQUFDO0FBR0QsVUFBSSxLQUFLLHFCQUFxQixHQUFHO0FBQy9CLGFBQUssVUFBVSxhQUFhLFNBQVUsQ0FBQztBQUN2QyxhQUFLLGNBQWMsYUFBYSxTQUFVLElBQUk7QUFDOUMsYUFBSyxZQUFZLFFBQVEsZ0JBQWdCO0FBQ3pDLGFBQUssWUFBWSxtQkFBbUIseUJBQXlCO0FBQUEsTUFDL0QsV0FBVyxlQUFlLEdBQUc7QUFDM0IsYUFBSyxVQUFVLGFBQWEsU0FBVSxDQUFDO0FBQ3ZDLGFBQUssY0FBYyxhQUFhLFNBQVUsSUFBSTtBQUM5QyxhQUFLLFlBQVksUUFBUSxjQUFjO0FBQ3ZDLGFBQUssWUFBWSxtQkFBbUIseUJBQXlCO0FBQUEsTUFDL0QsT0FBTztBQUNMLGFBQUssVUFBVSxhQUFhLFVBQVUsQ0FBQztBQUN2QyxhQUFLLGNBQWMsU0FBUyxDQUFDO0FBQzdCLGFBQUssWUFBWSxRQUFRLFdBQVcsV0FBVyxLQUFLO0FBQ3BELGFBQUssWUFBWSxtQkFBbUIsd0JBQXdCO0FBQUEsTUFDOUQ7QUFHQSxXQUFLLG1CQUFtQjtBQUFBLElBQzFCO0FBQUEsSUFFUSxxQkFBMkI7QUFDakMsV0FBSyxnQkFBZ0IsUUFBUSxDQUFDLE1BQU0sRUFBRSxVQUFVLFFBQVEsQ0FBQztBQUN6RCxXQUFLLGtCQUFrQixDQUFDO0FBRXhCLFlBQU0sYUFBYSxNQUFNLEtBQUssS0FBSyxZQUFZLE9BQU8sQ0FBQyxFQUNwRCxPQUFPLENBQUMsTUFBTSxFQUFFLE1BQU0sRUFDdEIsS0FBSyxDQUFDLEdBQUcsTUFBTSxFQUFFLGNBQWMsRUFBRSxXQUFXO0FBRS9DLFlBQU0sUUFBUSxDQUFDLE9BQU8sTUFBTSxPQUFPLE1BQU0sT0FBTyxJQUFJO0FBRXBELGlCQUFXLFFBQVEsQ0FBQyxNQUFNLFFBQVE7QUFDaEMsY0FBTSxNQUFNLEtBQUssV0FBVyxLQUFLLENBQUMsTUFBTSxFQUFFLE9BQU8sS0FBSyxFQUFFO0FBQ3hELGNBQU0sV0FBVyxLQUFLLGVBQWU7QUFDckMsY0FBTSxXQUFXLGNBQUFBLFFBQU8sUUFBUSxNQUFNLGlCQUFpQixRQUFRLEVBQUU7QUFFakUsY0FBTSxZQUFZLEtBQUssSUFBSSxVQUFVLEdBQUcsQ0FBQyxFQUFFLFNBQVMsS0FBSyxHQUFHLEVBQUUsWUFBWSxNQUFNLE1BQU0sTUFBTSxNQUFNLENBQUM7QUFDbkcsY0FBTSxTQUFTLEtBQUssSUFBSSxVQUFVLEdBQUcsR0FBRyxJQUFJLElBQUksU0FBVSxJQUFJO0FBQzlELGNBQU0sUUFBUSxLQUFLLElBQ2hCLFVBQVUsR0FBRyxHQUFHLElBQUksSUFBSSxVQUFVLENBQUMsRUFDbkMsZUFBZSxLQUFLLFNBQVUsSUFBSTtBQUNyQyxjQUFNLFdBQVcsS0FBSyxJQUFJLFVBQVUsR0FBRyxLQUFLLElBQUksSUFBSSxHQUFVLElBQUk7QUFDbEUsY0FBTSxVQUFVLEtBQUssSUFDbEIsS0FBSyxHQUFHLEtBQUssSUFBSSxLQUFLLEVBQUUsSUFBSTtBQUFBLFVBQzNCLFlBQVk7QUFBQSxVQUNaLFVBQVU7QUFBQSxVQUNWLE9BQU87QUFBQSxRQUNULENBQUMsRUFDQSxVQUFVLEtBQUssR0FBRztBQUNyQixjQUFNLFdBQVcsS0FBSyxJQUNuQixLQUFLLEdBQUcsR0FBRyxLQUFLLFVBQVU7QUFBQSxVQUN6QixZQUFZO0FBQUEsVUFDWixVQUFVO0FBQUEsVUFDVixPQUFPO0FBQUEsUUFDVCxDQUFDLEVBQ0EsVUFBVSxLQUFLLEdBQUc7QUFFckIsa0JBQVUsSUFBSSxDQUFDLFFBQVEsT0FBTyxVQUFVLFNBQVMsUUFBUSxDQUFDO0FBQzFELGFBQUssZ0JBQWdCLEtBQUssRUFBRSxJQUFJLEtBQUssSUFBSSxVQUFVLENBQUM7QUFBQSxNQUN0RCxDQUFDO0FBRUQsWUFBTSxJQUFJLEtBQUssTUFBTTtBQUNyQixZQUFNLElBQUksS0FBSyxNQUFNO0FBQ3JCLFlBQU0sUUFBUSxLQUFLLElBQUksSUFBSSxJQUFJLEtBQUssV0FBVyxLQUFLLElBQUksRUFBRSxDQUFDO0FBQzNELFlBQU0sZ0JBQWdCLEtBQUssSUFBSSxNQUFNLEtBQUssSUFBSSxNQUFNLEtBQUssSUFBSSxJQUFJLE1BQU0sSUFBSSxHQUFHLElBQUksSUFBSSxDQUFDO0FBQ3ZGLFdBQUssc0JBQXNCLEdBQUcsR0FBRyxPQUFPLGFBQWE7QUFBQSxJQUN2RDtBQUFBLElBRU8sZ0JBQWdCLFFBQWlCLFlBQTJCO0FBQ2pFLFdBQUssY0FBYztBQUNuQixVQUFJLFlBQVk7QUFDZCxhQUFLLGtCQUFrQjtBQUFBLE1BQ3pCO0FBQ0EsVUFBSSxLQUFLLFlBQVk7QUFDbkIsYUFBSyxXQUFXLFFBQVEsU0FBUyxLQUFLLGtCQUFrQixhQUFhO0FBQUEsTUFDdkU7QUFBQSxJQUNGO0FBQUEsSUFFTyxhQUFhLE1BQXFCO0FBQ3ZDLFdBQUssWUFBWTtBQUFBLElBQ25CO0FBQUEsSUFFTyxpQkFBdUI7QUFDNUIsV0FBSyxxQkFBcUI7QUFDMUIsV0FBSyxvQkFBb0IsTUFBTTtBQUMvQixXQUFLLG9CQUFvQixDQUFDO0FBQzFCLFdBQUssa0JBQWtCLE1BQU07QUFBQSxJQUMvQjtBQUFBLElBRU8sd0JBQXdCLFNBQWtCLFNBQWtCLFFBQVEsSUFBVTtBQUNuRixZQUFNLElBQUksS0FBSyxNQUFNO0FBQ3JCLFlBQU0sSUFBSSxLQUFLLE1BQU07QUFDckIsWUFBTSxLQUFLLFdBQVcsSUFBSTtBQUMxQixZQUFNLEtBQUssV0FBVyxJQUFJO0FBQzFCLFlBQU0sU0FBUyxDQUFDLFVBQVUsU0FBVSxVQUFVLFNBQVUsVUFBVSxRQUFRO0FBRTFFLGVBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGNBQU0sUUFBUSxLQUFLLE9BQU8sSUFBSSxLQUFLLEtBQUs7QUFDeEMsY0FBTSxRQUFRLE1BQU0sS0FBSyxPQUFPLElBQUk7QUFDcEMsYUFBSyxrQkFBa0IsS0FBSztBQUFBLFVBQzFCLEdBQUcsTUFBTSxLQUFLLE9BQU8sSUFBSSxPQUFPO0FBQUEsVUFDaEMsR0FBRyxNQUFNLEtBQUssT0FBTyxJQUFJLE9BQU87QUFBQSxVQUNoQyxJQUFJLEtBQUssSUFBSSxLQUFLLElBQUk7QUFBQSxVQUN0QixJQUFJLEtBQUssSUFBSSxLQUFLLElBQUksUUFBUTtBQUFBLFVBQzlCLEdBQUcsSUFBSSxLQUFLLE9BQU8sSUFBSTtBQUFBLFVBQ3ZCLEdBQUcsSUFBSSxLQUFLLE9BQU8sSUFBSTtBQUFBLFVBQ3ZCLE9BQU8sT0FBTyxJQUFJLE9BQU8sTUFBTTtBQUFBLFVBQy9CLEtBQUssS0FBSyxPQUFPLElBQUksS0FBSyxLQUFLO0FBQUEsVUFDL0IsT0FBTyxLQUFLLE9BQU8sSUFBSSxPQUFPO0FBQUEsVUFDOUIsTUFBTTtBQUFBLFVBQ04sU0FBUyxPQUFPLEtBQUssT0FBTyxJQUFJO0FBQUEsUUFDbEMsQ0FBQztBQUFBLE1BQ0g7QUFBQSxJQUNGO0FBQUEsSUFFTyx3QkFBd0IsWUFBOEI7QUFDM0QsV0FBSyxxQkFBcUI7QUFDMUIsV0FBSyxlQUFlLE9BQU8sS0FBSztBQUNoQyxXQUFLLGFBQWEsSUFBSTtBQUd0QixVQUFJLEtBQUssV0FBVztBQUNsQixhQUFLLFVBQVUsYUFBYSxTQUFVLENBQUM7QUFBQSxNQUN6QztBQUNBLFVBQUksS0FBSyxlQUFlO0FBQ3RCLGFBQUssY0FBYyxhQUFhLFNBQVUsSUFBSTtBQUM5QyxhQUFLLE9BQU8sSUFBSTtBQUFBLFVBQ2QsU0FBUyxLQUFLO0FBQUEsVUFDZCxPQUFPO0FBQUEsVUFDUCxPQUFPO0FBQUEsVUFDUCxVQUFVO0FBQUEsVUFDVixNQUFNO0FBQUEsVUFDTixRQUFRO0FBQUEsUUFDVixDQUFDO0FBQUEsTUFDSDtBQUNBLFVBQUksS0FBSyxhQUFhO0FBQ3BCLGFBQUssWUFBWSxRQUFRLGlCQUFpQjtBQUMxQyxhQUFLLFlBQVksbUJBQW1CLHlCQUF5QjtBQUFBLE1BQy9EO0FBR0EsV0FBSyxRQUFRLEtBQUssTUFBTSxLQUFLLEtBQU07QUFFbkMsWUFBTSxZQUFZLEVBQUUsR0FBRyxLQUFLO0FBQzVCLFdBQUssT0FBTyxJQUFJO0FBQUEsUUFDZCxTQUFTO0FBQUEsUUFDVCxHQUFHO0FBQUEsUUFDSCxVQUFVO0FBQUEsUUFDVixNQUFNO0FBQUEsUUFDTixVQUFVLE1BQU07QUFDZCxlQUFLLHFCQUFxQixVQUFVO0FBQUEsUUFDdEM7QUFBQSxRQUNBLFlBQVksTUFBTTtBQUNoQixlQUFLLHFCQUFxQjtBQUMxQixnQkFBTSxhQUFhLEtBQUssV0FBVyxNQUFNLElBQUk7QUFDN0MsZUFBSyx3QkFBd0IsV0FBVyxJQUFJLElBQUksV0FBVyxHQUFHLEVBQUU7QUFDaEUsZUFBSyxLQUFLLFlBQVksS0FBSyxNQUFNO0FBQy9CLHVCQUFXO0FBQUEsVUFDYixDQUFDO0FBQUEsUUFDSDtBQUFBLE1BQ0YsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVPLGVBQWUsUUFBaUIsVUFBVSxNQUFZO0FBQzNELFdBQUssY0FBYztBQUNuQixVQUFJLENBQUMsS0FBSyxrQkFBbUI7QUFFN0IsVUFBSSxDQUFDLFFBQVE7QUFDWCxhQUFLLGtCQUFrQixXQUFXLEtBQUs7QUFDdkMsYUFBSyxjQUFjLFNBQVMsQ0FBQztBQUM3QjtBQUFBLE1BQ0Y7QUFFQSxXQUFLLGtCQUFrQixXQUFXLElBQUk7QUFDdEMsV0FBSyx3QkFBd0IsS0FBSyxNQUFNLE9BQU8sS0FBSyxNQUFNLE1BQU07QUFFaEUsVUFBSSxTQUFTO0FBQ1gsYUFBSyxPQUFPLGFBQWEsS0FBSyxhQUFhO0FBQzNDLGFBQUssY0FBYyxTQUFTLElBQUk7QUFDaEMsYUFBSyxPQUFPLE1BQU07QUFBQSxVQUNoQixTQUFTLEtBQUs7QUFBQSxVQUNkLFFBQVE7QUFBQSxZQUNOLEVBQUUsT0FBTyxNQUFNLFVBQVUsR0FBRztBQUFBLFlBQzVCLEVBQUUsT0FBTyxNQUFNLFVBQVUsR0FBRztBQUFBLFlBQzVCLEVBQUUsT0FBTyxNQUFNLFVBQVUsR0FBRztBQUFBLFlBQzVCLEVBQUUsT0FBTyxNQUFNLFVBQVUsSUFBSTtBQUFBLFlBQzdCLEVBQUUsT0FBTyxHQUFHLFVBQVUsSUFBSTtBQUFBLFVBQzVCO0FBQUEsUUFDRixDQUFDO0FBQUEsTUFDSCxPQUFPO0FBQ0wsYUFBSyxjQUFjLFNBQVMsQ0FBQztBQUFBLE1BQy9CO0FBQUEsSUFDRjtBQUFBLElBRU8sbUJBQXlCO0FBQzlCLFlBQU0sSUFBSSxLQUFLLE1BQU07QUFDckIsWUFBTSxJQUFJLEtBQUssTUFBTTtBQUNyQixXQUFLLFFBQVEsS0FBSyxNQUFNLEtBQUssSUFBSztBQUNsQyxlQUFTLElBQUksR0FBRyxJQUFJLElBQUksS0FBSztBQUMzQixjQUFNLFFBQVEsS0FBSyxPQUFPLElBQUksS0FBSyxLQUFLO0FBQ3hDLGNBQU0sUUFBUSxLQUFLLEtBQUssT0FBTyxJQUFJO0FBQ25DLGFBQUssVUFBVSxLQUFLO0FBQUEsVUFDbEIsR0FBRyxJQUFJLE9BQU8sS0FBSyxPQUFPLElBQUksT0FBTyxJQUFJO0FBQUEsVUFDekMsR0FBRyxJQUFJLFFBQVEsS0FBSyxPQUFPLElBQUksT0FBTyxJQUFJO0FBQUEsVUFDMUMsSUFBSSxLQUFLLElBQUksS0FBSyxJQUFJO0FBQUEsVUFDdEIsSUFBSSxLQUFLLElBQUksS0FBSyxJQUFJLFFBQVE7QUFBQSxVQUM5QixRQUFRLEtBQUssS0FBSyxPQUFPLElBQUk7QUFBQSxVQUM3QixPQUFPLE9BQU8sS0FBSyxPQUFPLElBQUk7QUFBQSxVQUM5QixNQUFNO0FBQUEsVUFDTixTQUFTLE1BQU0sS0FBSyxPQUFPLElBQUk7QUFBQSxRQUNqQyxDQUFDO0FBQUEsTUFDSDtBQUFBLElBQ0Y7QUFBQSxJQUVPLHdCQUFrRDtBQUN2RCxhQUFPLEVBQUUsR0FBRyxLQUFLLE1BQU0sS0FBSyxZQUFZLEdBQUcsR0FBRyxLQUFLLE1BQU0sS0FBSyxZQUFZLEVBQUU7QUFBQSxJQUM5RTtBQUFBLElBRVEsMEJBQWdDO0FBQ3RDLFVBQUksQ0FBQyxLQUFLLG1CQUFvQjtBQUM5QixXQUFLLG1CQUFtQixNQUFNO0FBQzlCLFlBQU0sSUFBSSxLQUFLO0FBQ2YsVUFBSSxLQUFLLEVBQUc7QUFHWixZQUFNLE9BQU8sS0FBSyxXQUFXLE9BQU8sS0FBSztBQUN6QyxZQUFNLE9BQU8sS0FBSyxXQUFXLE9BQU8sSUFBSTtBQUN4QyxZQUFNLE9BQU8sS0FBSyxXQUFXLE9BQU8sS0FBSztBQUN6QyxZQUFNLE9BQU8sS0FBSyxXQUFXLE9BQU8sS0FBSztBQUV6QyxZQUFNLFVBQVUsY0FBQUEsUUFBTyxLQUFLLE9BQU8sSUFBSSxRQUFRLE1BQU0sR0FBRyxDQUFDO0FBR3pELFVBQUksSUFBSSxNQUFNO0FBQ1osY0FBTSxZQUFZLEtBQUssV0FBVyxPQUFPLEtBQUs7QUFDOUMsY0FBTSxhQUFhLEtBQUssSUFBSyxJQUFJLE9BQVEsS0FBSyxFQUFFO0FBQ2hELGFBQUssbUJBQW1CLFVBQVUsU0FBVSxhQUFhLElBQUk7QUFDN0QsYUFBSyxtQkFBbUIsV0FBVyxVQUFVLEdBQUcsVUFBVSxHQUFHLEtBQUssSUFBSSxFQUFFO0FBQ3hFLGFBQUssbUJBQW1CLFVBQVUsVUFBVSxhQUFhLElBQUk7QUFDN0QsYUFBSyxtQkFBbUIsV0FBVyxVQUFVLEdBQUcsVUFBVSxHQUFHLElBQUksSUFBSSxFQUFFO0FBQUEsTUFDekU7QUFFQSxVQUFJLFdBQVcsRUFBRztBQUdsQixZQUFNLFdBQVcsY0FBQUEsUUFBTyxLQUFLLE9BQU8sS0FBSyxHQUFHLEtBQUssR0FBRyxVQUFVLElBQUk7QUFDbEUsWUFBTSxXQUFXLGNBQUFBLFFBQU8sS0FBSyxPQUFPLEtBQUssR0FBRyxLQUFLLEdBQUcsVUFBVSxJQUFJO0FBQ2xFLFlBQU0sV0FBVyxjQUFBQSxRQUFPLEtBQUssT0FBTyxLQUFLLEdBQUcsS0FBSyxHQUFHLFVBQVUsSUFBSTtBQUNsRSxZQUFNLFdBQVcsY0FBQUEsUUFBTyxLQUFLLE9BQU8sS0FBSyxHQUFHLEtBQUssR0FBRyxVQUFVLElBQUk7QUFFbEUsV0FBSyxtQkFBbUIsVUFBVSxVQUFVLEtBQUssSUFBSSxNQUFNLFVBQVUsSUFBSSxDQUFDO0FBQzFFLFdBQUssbUJBQW1CLFVBQVU7QUFDbEMsV0FBSyxtQkFBbUIsT0FBTyxVQUFVLFFBQVE7QUFDakQsV0FBSyxtQkFBbUIsT0FBTyxLQUFLLEdBQUcsS0FBSyxDQUFDO0FBQzdDLFdBQUssbUJBQW1CLE9BQU8sS0FBSyxHQUFHLEtBQUssQ0FBQztBQUM3QyxXQUFLLG1CQUFtQixPQUFPLFVBQVUsUUFBUTtBQUNqRCxXQUFLLG1CQUFtQixVQUFVO0FBQ2xDLFdBQUssbUJBQW1CLFNBQVM7QUFHakMsWUFBTSxJQUFJLEtBQUssTUFBTTtBQUNyQixZQUFNLElBQUksS0FBSyxNQUFNO0FBQ3JCLFlBQU0sYUFBYSxjQUFBQSxRQUFPLEtBQUssT0FBTyxLQUFLLEdBQUcsSUFBSSxNQUFNLE9BQU87QUFDL0QsV0FBSyxtQkFBbUIsVUFBVSxVQUFVLFVBQVUsSUFBSTtBQUMxRCxXQUFLLG1CQUFtQixVQUFVO0FBQ2xDLFdBQUssbUJBQW1CLE9BQU8sVUFBVSxRQUFRO0FBQ2pELFdBQUssbUJBQW1CLE9BQU8sWUFBWSxJQUFJLElBQUk7QUFDbkQsV0FBSyxtQkFBbUIsT0FBTyxhQUFhLElBQUksQ0FBQztBQUNqRCxXQUFLLG1CQUFtQixPQUFPLFVBQVUsUUFBUTtBQUNqRCxXQUFLLG1CQUFtQixVQUFVO0FBQ2xDLFdBQUssbUJBQW1CLFNBQVM7QUFHakMsV0FBSyxtQkFBbUIsVUFBVSxHQUFHLFVBQVUsVUFBVSxHQUFHO0FBQzVELFdBQUssbUJBQW1CLFVBQVU7QUFDbEMsV0FBSyxtQkFBbUIsT0FBTyxVQUFVLFFBQVE7QUFDakQsV0FBSyxtQkFBbUIsT0FBTyxVQUFVLFFBQVE7QUFDakQsV0FBSyxtQkFBbUIsV0FBVztBQUFBLElBQ3JDO0FBQUEsSUFFTyxPQUFPLE9BQWUsT0FBcUI7QUFDaEQsWUFBTSxLQUFLLEtBQUssSUFBSSxRQUFRLEtBQU0sSUFBSTtBQUN0QyxZQUFNLElBQUksS0FBSyxNQUFNO0FBQ3JCLFlBQU0sSUFBSSxLQUFLLE1BQU07QUFHckIsV0FBSyxnQkFBZ0IsTUFBTTtBQUMzQixZQUFNLFlBQVksS0FBSyxjQUFjLFdBQVc7QUFDaEQsaUJBQVcsS0FBSyxLQUFLLGNBQWM7QUFDakMsVUFBRSxLQUFLLEVBQUUsS0FBSztBQUNkLFVBQUUsS0FBSyxFQUFFLEtBQUs7QUFDZCxZQUFJLEVBQUUsSUFBSSxJQUFJLEdBQUksR0FBRSxJQUFJO0FBQ3hCLFlBQUksRUFBRSxJQUFJLElBQUssR0FBRSxJQUFJLElBQUk7QUFDekIsWUFBSSxFQUFFLElBQUksSUFBSSxLQUFNLEdBQUUsSUFBSTtBQUMxQixhQUFLLGdCQUFnQixVQUFVLFdBQVcsS0FBSyxjQUFjLEVBQUUsUUFBUSxPQUFPLEVBQUUsS0FBSztBQUNyRixhQUFLLGdCQUFnQixXQUFXLEVBQUUsR0FBRyxFQUFFLEdBQUcsRUFBRSxDQUFDO0FBQUEsTUFDL0M7QUFHQSxVQUFJLEtBQUssZUFBZSxDQUFDLEtBQUssYUFBYSxLQUFLLGFBQWE7QUFDM0QsYUFBSyxrQkFBa0I7QUFDdkIsWUFBSSxLQUFLLGtCQUFrQixNQUFNO0FBQy9CLGVBQUssaUJBQWlCO0FBQ3RCLGdCQUFNLFVBQVUsQ0FBQyxVQUFLLFVBQUssUUFBRztBQUM5QixnQkFBTSxNQUFNLFFBQVEsS0FBSyxNQUFNLEtBQUssT0FBTyxJQUFJLFFBQVEsTUFBTSxDQUFDO0FBQzlELGdCQUFNLFdBQVcsS0FBSyxJQUNuQixLQUFLLEtBQUssWUFBWSxLQUFLLEtBQUssT0FBTyxJQUFJLE9BQU8sSUFBSSxLQUFLLFlBQVksSUFBSSxJQUFJLEtBQUs7QUFBQSxZQUNuRixZQUFZO0FBQUEsWUFDWixVQUFVO0FBQUEsWUFDVixPQUFPLEtBQUssY0FBYyxZQUFZO0FBQUEsVUFDeEMsQ0FBQyxFQUNBLFNBQVMsRUFBRSxFQUNYLFNBQVMsSUFBSTtBQUNoQixlQUFLLFdBQVcsS0FBSztBQUFBLFlBQ25CLE1BQU07QUFBQSxZQUNOLEtBQUssS0FBSyxPQUFPLElBQUksT0FBTztBQUFBLFlBQzVCLElBQUksTUFBTSxLQUFLLE9BQU8sSUFBSTtBQUFBLFlBQzFCLE1BQU07QUFBQSxZQUNOLFNBQVM7QUFBQSxVQUNYLENBQUM7QUFBQSxRQUNIO0FBQUEsTUFDRjtBQUVBLGVBQVMsSUFBSSxLQUFLLFdBQVcsU0FBUyxHQUFHLEtBQUssR0FBRyxLQUFLO0FBQ3BELGNBQU0sSUFBSSxLQUFLLFdBQVcsQ0FBQztBQUMzQixVQUFFLFFBQVE7QUFDVixVQUFFLEtBQUssS0FBSyxFQUFFLEtBQUs7QUFDbkIsVUFBRSxLQUFLLEtBQUssRUFBRSxLQUFLO0FBQ25CLFVBQUUsS0FBSyxTQUFTLEtBQUssSUFBSSxHQUFHLElBQUksRUFBRSxPQUFPLEVBQUUsT0FBTyxDQUFDO0FBQ25ELFlBQUksRUFBRSxRQUFRLEVBQUUsU0FBUztBQUN2QixZQUFFLEtBQUssUUFBUTtBQUNmLGVBQUssV0FBVyxPQUFPLEdBQUcsQ0FBQztBQUFBLFFBQzdCO0FBQUEsTUFDRjtBQUdBLFdBQUssZ0JBQWdCLEtBQUs7QUFDMUIsVUFBSSxLQUFLLFdBQVc7QUFDbEIsY0FBTSxRQUFRLE9BQU8sT0FBTyxLQUFLLElBQUksS0FBSyxZQUFZO0FBQ3RELGFBQUssVUFBVSxTQUFTLEtBQUs7QUFBQSxNQUMvQjtBQUdBLFVBQUksS0FBSyxxQkFBcUIsR0FBRztBQUMvQixhQUFLLHdCQUF3QjtBQUFBLE1BQy9CO0FBR0EsV0FBSyxrQkFBa0IsTUFBTTtBQUM3QixlQUFTLElBQUksS0FBSyxVQUFVLFNBQVMsR0FBRyxLQUFLLEdBQUcsS0FBSztBQUNuRCxjQUFNLElBQUksS0FBSyxVQUFVLENBQUM7QUFDMUIsVUFBRSxRQUFRO0FBQ1YsVUFBRSxLQUFLLEVBQUUsS0FBSztBQUNkLFVBQUUsS0FBSyxFQUFFLEtBQUs7QUFDZCxVQUFFLE1BQU07QUFDUixVQUFFLE1BQU07QUFDUixVQUFFLFVBQVUsS0FBSztBQUNqQixjQUFNLFFBQVEsSUFBSSxFQUFFLE9BQU8sRUFBRTtBQUM3QixZQUFJLFNBQVMsR0FBRztBQUNkLGVBQUssVUFBVSxPQUFPLEdBQUcsQ0FBQztBQUMxQjtBQUFBLFFBQ0Y7QUFDQSxhQUFLLGtCQUFrQixVQUFVLFVBQVUsRUFBRSxRQUFRLEtBQUs7QUFDMUQsYUFBSyxrQkFBa0IsV0FBVyxFQUFFLEdBQUcsRUFBRSxHQUFHLEVBQUUsTUFBTTtBQUFBLE1BQ3REO0FBR0EsVUFBSSxLQUFLLGtCQUFrQjtBQUN6QixhQUFLLGlCQUFpQixNQUFNO0FBQzVCLGlCQUFTLElBQUksS0FBSyxrQkFBa0IsU0FBUyxHQUFHLEtBQUssR0FBRyxLQUFLO0FBQzNELGdCQUFNLElBQUksS0FBSyxrQkFBa0IsQ0FBQztBQUNsQyxZQUFFLFFBQVE7QUFDVixZQUFFLE1BQU0sTUFBTTtBQUNkLFlBQUUsTUFBTTtBQUNSLFlBQUUsS0FBSyxFQUFFLEtBQUs7QUFDZCxZQUFFLEtBQUssRUFBRSxLQUFLO0FBQ2QsWUFBRSxPQUFPLEVBQUUsT0FBTztBQUNsQixnQkFBTSxRQUFRLElBQUksRUFBRSxPQUFPLEVBQUU7QUFDN0IsY0FBSSxTQUFTLEdBQUc7QUFDZCxpQkFBSyxrQkFBa0IsT0FBTyxHQUFHLENBQUM7QUFDbEM7QUFBQSxVQUNGO0FBQ0EsZUFBSyxpQkFBaUIsVUFBVSxFQUFFLE9BQU8sS0FBSyxJQUFJLEdBQUcsUUFBUSxHQUFHLENBQUM7QUFDakUsZUFBSyxpQkFBaUIsU0FBUyxFQUFFLElBQUksRUFBRSxJQUFJLEtBQUssRUFBRSxJQUFJLEVBQUUsSUFBSSxLQUFLLEVBQUUsR0FBRyxFQUFFLENBQUM7QUFBQSxRQUMzRTtBQUFBLE1BQ0Y7QUFHQSxVQUFJLEtBQUssZUFBZSxLQUFLLGtCQUFrQixXQUFXLEtBQUsscUJBQXFCO0FBQ2xGLGFBQUssaUJBQWlCLEtBQUssV0FBVyxLQUFLLGdCQUFnQixLQUFLLElBQUksR0FBRyxLQUFLLEVBQUU7QUFDOUUsYUFBSyxpQkFBaUIsS0FBSyxXQUFXLEtBQUssZ0JBQWdCLEtBQUssSUFBSSxHQUFHLEtBQUssRUFBRTtBQUM5RSxhQUFLLHdCQUF3QixHQUFHLENBQUM7QUFBQSxNQUNuQztBQUFBLElBQ0Y7QUFBQSxJQUVRLHdCQUF3QixPQUFlLE9BQXFCO0FBQ2xFLFlBQU0sTUFBTSxLQUFLO0FBQ2pCLFVBQUksQ0FBQyxJQUFLO0FBQ1YsWUFBTSxNQUFNLElBQUksV0FBVztBQUMzQixZQUFNLEtBQUssSUFBSTtBQUNmLFlBQU0sS0FBSyxJQUFJO0FBRWYsVUFBSSxVQUFVLEdBQUcsR0FBRyxJQUFJLEVBQUU7QUFDMUIsVUFBSSwyQkFBMkI7QUFFL0IsVUFBSSxZQUFZO0FBQ2hCLFVBQUksU0FBUyxHQUFHLEdBQUcsSUFBSSxFQUFFO0FBRXpCLFlBQU0sS0FBTSxLQUFLLGVBQWUsS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFLO0FBQ3RELFlBQU0sS0FBTSxLQUFLLGVBQWUsS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFLO0FBRXRELFlBQU0sY0FBYyxLQUFLLElBQUksS0FBSyxLQUFLLElBQUksSUFBSSxFQUFFLElBQUksSUFBSTtBQUd6RCxVQUFJLDJCQUEyQjtBQUMvQixZQUFNLFdBQVcsSUFBSSxxQkFBcUIsSUFBSSxJQUFJLGNBQWMsTUFBTSxJQUFJLElBQUksV0FBVztBQUN6RixlQUFTLGFBQWEsR0FBRyxrQkFBa0I7QUFDM0MsZUFBUyxhQUFhLE1BQU0scUJBQXFCO0FBQ2pELGVBQVMsYUFBYSxNQUFNLHFCQUFxQjtBQUNqRCxlQUFTLGFBQWEsR0FBRyxrQkFBa0I7QUFDM0MsVUFBSSxZQUFZO0FBQ2hCLFVBQUksVUFBVTtBQUNkLFVBQUksSUFBSSxJQUFJLElBQUksYUFBYSxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQzNDLFVBQUksS0FBSztBQUdULFVBQUksMkJBQTJCO0FBQy9CLFlBQU0sV0FBVyxJQUFJLHFCQUFxQixJQUFJLElBQUksR0FBRyxJQUFJLElBQUksY0FBYyxJQUFJO0FBQy9FLGVBQVMsYUFBYSxHQUFHLDJCQUEyQjtBQUNwRCxlQUFTLGFBQWEsTUFBTSwyQkFBMkI7QUFDdkQsZUFBUyxhQUFhLEdBQUcsd0JBQXdCO0FBQ2pELFVBQUksWUFBWTtBQUNoQixVQUFJLFVBQVU7QUFDZCxVQUFJLElBQUksSUFBSSxJQUFJLGNBQWMsTUFBTSxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ2xELFVBQUksS0FBSztBQUVULFVBQUksUUFBUTtBQUFBLElBQ2Q7QUFBQSxFQUNGOzs7QUMzZ0NBLE1BQU0sY0FBYztBQUNwQixNQUFNLGNBQWMsb0JBQUksSUFBb0I7QUFFNUMsaUJBQWUsUUFBUSxLQUFxQztBQUMxRCxRQUFJO0FBQ0YsWUFBTSxLQUFLLE9BQU8sWUFBWTtBQUM5QixVQUFJLElBQUksU0FBUztBQUNmLGNBQU0sU0FBUyxNQUFNLFFBQVEsS0FBSztBQUFBLFVBQ2hDLFFBQVEsUUFBUSxHQUFHLFFBQVEsR0FBRyxDQUFDO0FBQUEsVUFDL0IsSUFBSSxRQUFjLENBQUMsWUFBWSxXQUFXLE1BQU0sUUFBUSxJQUFJLEdBQUcsR0FBRyxDQUFDO0FBQUEsUUFDckUsQ0FBQztBQUNELFlBQUksT0FBTyxXQUFXLFNBQVUsUUFBTztBQUFBLE1BQ3pDO0FBQUEsSUFDRixRQUFRO0FBQUEsSUFFUjtBQUVBLFFBQUk7QUFDRixhQUFPLE9BQU8sYUFBYSxRQUFRLEdBQUc7QUFBQSxJQUN4QyxRQUFRO0FBQ04sYUFBTyxZQUFZLElBQUksR0FBRyxLQUFLO0FBQUEsSUFDakM7QUFBQSxFQUNGO0FBRUEsaUJBQWUsUUFBUSxLQUFhLE9BQThCO0FBQ2hFLGdCQUFZLElBQUksS0FBSyxLQUFLO0FBQzFCLFFBQUk7QUFDRixZQUFNLEtBQUssT0FBTyxZQUFZO0FBQzlCLFVBQUksSUFBSSxTQUFTO0FBQ2YsY0FBTSxRQUFRLFFBQVEsR0FBRyxRQUFRLEtBQUssS0FBSyxDQUFDO0FBQzVDO0FBQUEsTUFDRjtBQUFBLElBQ0YsUUFBUTtBQUFBLElBRVI7QUFFQSxRQUFJO0FBQ0YsYUFBTyxhQUFhLFFBQVEsS0FBSyxLQUFLO0FBQUEsSUFDeEMsUUFBUTtBQUFBLElBRVI7QUFBQSxFQUNGO0FBRUEsaUJBQXNCLGlCQUFzQztBQUMxRCxVQUFNLE1BQU0sTUFBTSxRQUFRLFdBQVc7QUFDckMsUUFBSSxDQUFDLEtBQUs7QUFDUixhQUFPLEVBQUUsbUJBQW1CLEdBQUcsZ0JBQWdCLEdBQUcsY0FBYyxFQUFFO0FBQUEsSUFDcEU7QUFDQSxRQUFJO0FBQ0YsWUFBTSxTQUFTLEtBQUssTUFBTSxHQUFHO0FBQzdCLGFBQU87QUFBQSxRQUNMLG1CQUFtQixPQUFPLE9BQU8sc0JBQXNCLFdBQVcsT0FBTyxvQkFBb0I7QUFBQSxRQUM3RixnQkFBZ0IsT0FBTyxPQUFPLG1CQUFtQixXQUFXLE9BQU8saUJBQWlCO0FBQUEsUUFDcEYsY0FBYyxPQUFPLE9BQU8saUJBQWlCLFdBQVcsT0FBTyxlQUFlO0FBQUEsTUFDaEY7QUFBQSxJQUNGLFFBQVE7QUFDTixhQUFPLEVBQUUsbUJBQW1CLEdBQUcsZ0JBQWdCLEdBQUcsY0FBYyxFQUFFO0FBQUEsSUFDcEU7QUFBQSxFQUNGO0FBRUEsaUJBQXNCLGlCQUFpQixlQUF1QixZQUF5QztBQUNyRyxVQUFNLE9BQU8sTUFBTSxlQUFlO0FBQ2xDLFVBQU0sT0FBbUI7QUFBQSxNQUN2QixtQkFBbUIsS0FBSyxJQUFJLEtBQUssbUJBQW1CLEtBQUssTUFBTSxhQUFhLENBQUM7QUFBQSxNQUM3RSxnQkFBZ0IsS0FBSyxJQUFJLEtBQUssZ0JBQWdCLFVBQVU7QUFBQSxNQUN4RCxjQUFjLEtBQUssZUFBZTtBQUFBLElBQ3BDO0FBQ0EsVUFBTSxRQUFRLGFBQWEsS0FBSyxVQUFVLElBQUksQ0FBQztBQUMvQyxXQUFPO0FBQUEsRUFDVDs7O0FDakVBLE1BQU0sZ0JBQWdCO0FBQUEsSUFDcEI7QUFBQTtBQUFBLElBQ0E7QUFBQTtBQUFBLElBQ0E7QUFBQTtBQUFBLElBQ0E7QUFBQTtBQUFBLElBQ0E7QUFBQTtBQUFBLElBQ0E7QUFBQTtBQUFBLEVBQ0Y7QUFFQSxNQUFNLFdBQXlCO0FBQUEsSUFDN0I7QUFBQSxNQUNFLFlBQVk7QUFBQSxRQUNWO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixZQUFZO0FBQUEsVUFDWixXQUFXO0FBQUEsVUFDWCxRQUFRO0FBQUEsVUFDUixjQUFjO0FBQUEsVUFDZCxVQUFVO0FBQUEsVUFDVixhQUFhLGNBQWMsQ0FBQztBQUFBLFVBQzVCLFdBQVc7QUFBQSxZQUNUO0FBQUEsY0FDRSxNQUFNO0FBQUEsY0FDTixZQUFZO0FBQUEsY0FDWixRQUFRO0FBQUEsY0FDUixPQUFPLENBQUMsS0FBSyxLQUFLLEtBQUssUUFBUTtBQUFBLGNBQy9CLFNBQVM7QUFBQSxnQkFDUCxVQUFVO0FBQUEsZ0JBQ1YsYUFBYTtBQUFBLGdCQUNiLFVBQVU7QUFBQSxnQkFDVixZQUFZO0FBQUEsY0FDZDtBQUFBLGNBQ0EsTUFBTTtBQUFBLGNBQ04sY0FBYztBQUFBLFlBQ2hCO0FBQUEsWUFDQTtBQUFBLGNBQ0UsTUFBTTtBQUFBLGNBQ04sUUFBUTtBQUFBLGNBQ1IsYUFBYTtBQUFBLGNBQ2IsYUFBYTtBQUFBLGNBQ2IsYUFBYTtBQUFBLGNBQ2IsV0FBVztBQUFBLGNBQ1gsaUJBQWlCLENBQUMsS0FBSyxJQUFJO0FBQUEsY0FDM0IsTUFBTTtBQUFBLGNBQ04sY0FBYztBQUFBLFlBQ2hCO0FBQUEsWUFDQTtBQUFBLGNBQ0UsTUFBTTtBQUFBLGNBQ04sUUFBUTtBQUFBLGNBQ1IsYUFBYTtBQUFBLGNBQ2IsYUFBYTtBQUFBLGNBQ2IsYUFBYTtBQUFBLGNBQ2IsV0FBVztBQUFBLGNBQ1gsaUJBQWlCLENBQUMsR0FBRztBQUFBLGNBQ3JCLE1BQU07QUFBQSxjQUNOLGNBQWM7QUFBQSxZQUNoQjtBQUFBLFVBQ0Y7QUFBQSxVQUNBLGFBQWE7QUFBQSxZQUNYLFVBQVU7QUFBQSxZQUNWLFNBQVM7QUFBQSxjQUNQLEVBQUUsSUFBSSxRQUFRLE1BQU0sMEJBQTBCO0FBQUEsY0FDOUMsRUFBRSxJQUFJLFFBQVEsTUFBTSwwQkFBMEI7QUFBQSxjQUM5QyxFQUFFLElBQUksUUFBUSxNQUFNLHVCQUF1QjtBQUFBLFlBQzdDO0FBQUEsWUFDQSxpQkFBaUI7QUFBQSxZQUNqQixTQUFTO0FBQUEsVUFDWDtBQUFBLFFBQ0Y7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixZQUFZO0FBQUEsVUFDWixXQUFXO0FBQUEsVUFDWCxRQUFRO0FBQUEsVUFDUixjQUFjO0FBQUEsVUFDZCxVQUFVO0FBQUEsVUFDVixhQUFhLGNBQWMsQ0FBQztBQUFBLFVBQzVCLFdBQVc7QUFBQSxZQUNUO0FBQUEsY0FDRSxNQUFNO0FBQUEsY0FDTixVQUFVO0FBQUEsY0FDVixRQUFRO0FBQUEsY0FDUixTQUFTO0FBQUEsZ0JBQ1A7QUFBQSxrQkFDRSxJQUFJO0FBQUEsa0JBQ0osT0FBTztBQUFBLGtCQUNQLE1BQU0sRUFBRSxNQUFNLEdBQUcsTUFBTSxHQUFHLFFBQVEsR0FBRyxRQUFRLEVBQUU7QUFBQSxrQkFDL0MsT0FBTyxFQUFFLE1BQU0sR0FBRyxNQUFNLEdBQUcsUUFBUSxHQUFHLFFBQVEsRUFBRTtBQUFBLGdCQUNsRDtBQUFBLGdCQUNBO0FBQUEsa0JBQ0UsSUFBSTtBQUFBLGtCQUNKLE9BQU87QUFBQSxrQkFDUCxNQUFNLEVBQUUsTUFBTSxHQUFHLE1BQU0sR0FBRyxRQUFRLEdBQUcsUUFBUSxFQUFFO0FBQUEsa0JBQy9DLE9BQU8sRUFBRSxNQUFNLEdBQUcsTUFBTSxHQUFHLFFBQVEsR0FBRyxRQUFRLEVBQUU7QUFBQSxnQkFDbEQ7QUFBQSxnQkFDQTtBQUFBLGtCQUNFLElBQUk7QUFBQSxrQkFDSixPQUFPO0FBQUEsa0JBQ1AsTUFBTSxFQUFFLE1BQU0sR0FBRyxNQUFNLEdBQUcsUUFBUSxHQUFHLFFBQVEsRUFBRTtBQUFBLGtCQUMvQyxPQUFPLEVBQUUsTUFBTSxHQUFHLE1BQU0sR0FBRyxRQUFRLEdBQUcsUUFBUSxFQUFFO0FBQUEsZ0JBQ2xEO0FBQUEsZ0JBQ0E7QUFBQSxrQkFDRSxJQUFJO0FBQUEsa0JBQ0osT0FBTztBQUFBLGtCQUNQLE1BQU0sRUFBRSxNQUFNLEdBQUcsTUFBTSxHQUFHLFFBQVEsR0FBRyxRQUFRLEVBQUU7QUFBQSxrQkFDL0MsT0FBTyxFQUFFLE1BQU0sR0FBRyxNQUFNLEdBQUcsUUFBUSxHQUFHLFFBQVEsRUFBRTtBQUFBLGdCQUNsRDtBQUFBLGNBQ0Y7QUFBQSxjQUNBLGlCQUFpQjtBQUFBLGNBQ2pCLE1BQU07QUFBQSxjQUNOLGNBQWM7QUFBQSxZQUNoQjtBQUFBLFlBQ0E7QUFBQSxjQUNFLE1BQU07QUFBQSxjQUNOLFFBQVE7QUFBQSxjQUNSLGFBQWE7QUFBQSxjQUNiLGFBQWE7QUFBQSxjQUNiLGFBQWE7QUFBQSxjQUNiLFdBQVc7QUFBQSxjQUNYLGlCQUFpQixDQUFDLEtBQUssSUFBSTtBQUFBLGNBQzNCLE1BQU07QUFBQSxjQUNOLGNBQWM7QUFBQSxZQUNoQjtBQUFBLFlBQ0E7QUFBQSxjQUNFLE1BQU07QUFBQSxjQUNOLFFBQVE7QUFBQSxjQUNSLGFBQWE7QUFBQSxjQUNiLFNBQVM7QUFBQSxnQkFDUCxFQUFFLElBQUksUUFBUSxNQUFNLDZDQUE2QztBQUFBLGdCQUNqRSxFQUFFLElBQUksUUFBUSxNQUFNLHdDQUF3QztBQUFBLGdCQUM1RCxFQUFFLElBQUksUUFBUSxNQUFNLGlEQUFpRDtBQUFBLGdCQUNyRSxFQUFFLElBQUksUUFBUSxNQUFNLHdDQUF3QztBQUFBLGNBQzlEO0FBQUEsY0FDQSxpQkFBaUI7QUFBQSxjQUNqQixNQUFNO0FBQUEsY0FDTixjQUFjO0FBQUEsWUFDaEI7QUFBQSxVQUNGO0FBQUEsVUFDQSxhQUFhO0FBQUEsWUFDWCxVQUFVO0FBQUEsWUFDVixTQUFTO0FBQUEsY0FDUCxFQUFFLElBQUksUUFBUSxNQUFNLDBDQUEwQztBQUFBLGNBQzlELEVBQUUsSUFBSSxRQUFRLE1BQU0sd0NBQXdDO0FBQUEsY0FDNUQsRUFBRSxJQUFJLFFBQVEsTUFBTSxpQ0FBaUM7QUFBQSxZQUN2RDtBQUFBLFlBQ0EsaUJBQWlCO0FBQUEsWUFDakIsU0FBUztBQUFBLFVBQ1g7QUFBQSxRQUNGO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osWUFBWTtBQUFBLFVBQ1osV0FBVztBQUFBLFVBQ1gsUUFBUTtBQUFBLFVBQ1IsY0FBYztBQUFBLFVBQ2QsVUFBVTtBQUFBLFVBQ1YsYUFBYSxjQUFjLENBQUM7QUFBQSxVQUM1QixXQUFXO0FBQUEsWUFDVDtBQUFBLGNBQ0UsTUFBTTtBQUFBLGNBQ04sT0FBTztBQUFBLGNBQ1AsVUFBVTtBQUFBLGNBQ1YsVUFBVTtBQUFBLGNBQ1YsUUFBUTtBQUFBLGNBQ1IsY0FBYyxDQUFDLEdBQUcsR0FBRyxHQUFHLEVBQUU7QUFBQSxjQUMxQixNQUFNO0FBQUEsY0FDTixjQUFjO0FBQUEsWUFDaEI7QUFBQSxZQUNBO0FBQUEsY0FDRSxNQUFNO0FBQUEsY0FDTixRQUFRO0FBQUEsY0FDUixhQUFhO0FBQUEsY0FDYixhQUFhO0FBQUEsY0FDYixhQUFhO0FBQUEsY0FDYixXQUFXO0FBQUEsY0FDWCxpQkFBaUIsQ0FBQyxNQUFNLEtBQUs7QUFBQSxjQUM3QixNQUFNO0FBQUEsY0FDTixjQUFjO0FBQUEsWUFDaEI7QUFBQSxZQUNBO0FBQUEsY0FDRSxNQUFNO0FBQUEsY0FDTixRQUFRO0FBQUEsY0FDUixhQUFhO0FBQUEsY0FDYixhQUFhO0FBQUEsY0FDYixhQUFhO0FBQUEsY0FDYixXQUFXO0FBQUEsY0FDWCxpQkFBaUIsQ0FBQyxLQUFLLElBQUk7QUFBQSxjQUMzQixNQUFNO0FBQUEsY0FDTixjQUFjO0FBQUEsWUFDaEI7QUFBQSxVQUNGO0FBQUEsVUFDQSxhQUFhO0FBQUEsWUFDWCxVQUFVO0FBQUEsWUFDVixTQUFTO0FBQUEsY0FDUCxFQUFFLElBQUksUUFBUSxNQUFNLGdCQUFnQjtBQUFBLGNBQ3BDLEVBQUUsSUFBSSxRQUFRLE1BQU0sZUFBZTtBQUFBLGNBQ25DLEVBQUUsSUFBSSxRQUFRLE1BQU0sbUJBQW1CO0FBQUEsWUFDekM7QUFBQSxZQUNBLGlCQUFpQjtBQUFBLFlBQ2pCLFNBQVM7QUFBQSxVQUNYO0FBQUEsUUFDRjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLFlBQVk7QUFBQSxVQUNaLFdBQVc7QUFBQSxVQUNYLFFBQVE7QUFBQSxVQUNSLGNBQWM7QUFBQSxVQUNkLFVBQVU7QUFBQSxVQUNWLGFBQWEsY0FBYyxDQUFDO0FBQUEsVUFDNUIsV0FBVztBQUFBLFlBQ1Q7QUFBQSxjQUNFLE1BQU07QUFBQSxjQUNOLFVBQVU7QUFBQSxjQUNWLGFBQWE7QUFBQSxjQUNiLE9BQU87QUFBQSxnQkFDTCxFQUFFLFlBQVksR0FBRyxPQUFPLFVBQVUsTUFBTSxhQUFhO0FBQUEsZ0JBQ3JELEVBQUUsWUFBWSxHQUFHLE9BQU8sVUFBVSxNQUFNLHFCQUFxQjtBQUFBLGdCQUM3RCxFQUFFLFlBQVksR0FBRyxPQUFPLFVBQVUsTUFBTSxTQUFTO0FBQUEsY0FDbkQ7QUFBQSxjQUNBLGlCQUFpQjtBQUFBLGNBQ2pCLGNBQWM7QUFBQSxnQkFDWixFQUFFLElBQUksU0FBUyxNQUFNLGtFQUFrRTtBQUFBLGdCQUN2RixFQUFFLElBQUksU0FBUyxNQUFNLDRDQUE0QztBQUFBLGdCQUNqRSxFQUFFLElBQUksU0FBUyxNQUFNLHdEQUF3RDtBQUFBLGNBQy9FO0FBQUEsY0FDQSxzQkFBc0I7QUFBQSxjQUN0QixNQUFNO0FBQUEsY0FDTixjQUFjO0FBQUEsWUFDaEI7QUFBQSxZQUNBO0FBQUEsY0FDRSxNQUFNO0FBQUEsY0FDTixRQUFRO0FBQUEsY0FDUixhQUFhO0FBQUEsY0FDYixhQUFhO0FBQUEsY0FDYixhQUFhO0FBQUEsY0FDYixXQUFXO0FBQUEsY0FDWCxpQkFBaUIsQ0FBQyxLQUFLLElBQUk7QUFBQSxjQUMzQixNQUFNO0FBQUEsY0FDTixjQUFjO0FBQUEsWUFDaEI7QUFBQSxZQUNBO0FBQUEsY0FDRSxNQUFNO0FBQUEsY0FDTixRQUFRO0FBQUEsY0FDUixhQUFhO0FBQUEsY0FDYixTQUFTO0FBQUEsZ0JBQ1AsRUFBRSxJQUFJLFFBQVEsTUFBTSx5REFBeUQ7QUFBQSxnQkFDN0UsRUFBRSxJQUFJLFFBQVEsTUFBTSx5Q0FBeUM7QUFBQSxnQkFDN0QsRUFBRSxJQUFJLFFBQVEsTUFBTSx3Q0FBbUM7QUFBQSxnQkFDdkQsRUFBRSxJQUFJLFFBQVEsTUFBTSx5QkFBeUI7QUFBQSxjQUMvQztBQUFBLGNBQ0EsaUJBQWlCO0FBQUEsY0FDakIsTUFBTTtBQUFBLGNBQ04sY0FBYztBQUFBLFlBQ2hCO0FBQUEsVUFDRjtBQUFBLFVBQ0EsYUFBYTtBQUFBLFlBQ1gsVUFBVTtBQUFBLFlBQ1YsU0FBUztBQUFBLGNBQ1AsRUFBRSxJQUFJLFFBQVEsTUFBTSxRQUFRO0FBQUEsY0FDNUIsRUFBRSxJQUFJLFFBQVEsTUFBTSxRQUFRO0FBQUEsY0FDNUIsRUFBRSxJQUFJLFFBQVEsTUFBTSxTQUFTO0FBQUEsWUFDL0I7QUFBQSxZQUNBLGlCQUFpQjtBQUFBLFlBQ2pCLFNBQVM7QUFBQSxVQUNYO0FBQUEsUUFDRjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLFlBQVk7QUFBQSxVQUNaLFdBQVc7QUFBQSxVQUNYLFFBQVE7QUFBQSxVQUNSLGNBQWM7QUFBQSxVQUNkLFVBQVU7QUFBQSxVQUNWLGFBQWEsY0FBYyxDQUFDO0FBQUEsVUFDNUIsV0FBVztBQUFBLFlBQ1Q7QUFBQSxjQUNFLE1BQU07QUFBQSxjQUNOLEtBQUs7QUFBQSxjQUNMLEtBQUs7QUFBQSxjQUNMLFVBQVU7QUFBQSxjQUNWLGNBQWM7QUFBQSxjQUNkLFdBQVc7QUFBQSxjQUNYLFNBQVM7QUFBQSxnQkFDUCxFQUFFLElBQUksUUFBUSxNQUFNLGNBQVM7QUFBQSxnQkFDN0IsRUFBRSxJQUFJLFFBQVEsTUFBTSxTQUFTO0FBQUEsZ0JBQzdCLEVBQUUsSUFBSSxRQUFRLE1BQU0sY0FBUztBQUFBLGdCQUM3QixFQUFFLElBQUksUUFBUSxNQUFNLFNBQVM7QUFBQSxjQUMvQjtBQUFBLGNBQ0EsaUJBQWlCO0FBQUEsY0FDakIsTUFBTTtBQUFBLGNBQ04sY0FBYztBQUFBLFlBQ2hCO0FBQUEsWUFDQTtBQUFBLGNBQ0UsTUFBTTtBQUFBLGNBQ04sUUFBUTtBQUFBLGNBQ1IsYUFBYTtBQUFBLGNBQ2IsU0FBUztBQUFBLGdCQUNQLEVBQUUsSUFBSSxRQUFRLE1BQU0seUNBQXlDO0FBQUEsZ0JBQzdELEVBQUUsSUFBSSxRQUFRLE1BQU0sMkNBQTJDO0FBQUEsZ0JBQy9ELEVBQUUsSUFBSSxRQUFRLE1BQU0sd0NBQXdDO0FBQUEsZ0JBQzVELEVBQUUsSUFBSSxRQUFRLE1BQU0sMENBQTBDO0FBQUEsY0FDaEU7QUFBQSxjQUNBLGlCQUFpQjtBQUFBLGNBQ2pCLE1BQU07QUFBQSxjQUNOLGNBQWM7QUFBQSxZQUNoQjtBQUFBLFlBQ0E7QUFBQSxjQUNFLE1BQU07QUFBQSxjQUNOLFFBQVE7QUFBQSxjQUNSLGFBQWE7QUFBQSxjQUNiLGFBQWE7QUFBQSxjQUNiLGFBQWE7QUFBQSxjQUNiLFdBQVc7QUFBQSxjQUNYLGdCQUFnQixFQUFFLElBQUksTUFBTSxVQUFVLEdBQUc7QUFBQSxjQUN6QyxNQUFNO0FBQUEsY0FDTixjQUFjO0FBQUEsWUFDaEI7QUFBQSxVQUNGO0FBQUEsVUFDQSxhQUFhO0FBQUEsWUFDWCxVQUFVO0FBQUEsWUFDVixTQUFTO0FBQUEsY0FDUCxFQUFFLElBQUksUUFBUSxNQUFNLG1CQUFtQjtBQUFBLGNBQ3ZDLEVBQUUsSUFBSSxRQUFRLE1BQU0sY0FBYztBQUFBLGNBQ2xDLEVBQUUsSUFBSSxRQUFRLE1BQU0sU0FBUztBQUFBLFlBQy9CO0FBQUEsWUFDQSxpQkFBaUI7QUFBQSxZQUNqQixTQUFTO0FBQUEsVUFDWDtBQUFBLFFBQ0Y7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixZQUFZO0FBQUEsVUFDWixXQUFXO0FBQUEsVUFDWCxRQUFRO0FBQUEsVUFDUixjQUFjO0FBQUEsVUFDZCxVQUFVO0FBQUEsVUFDVixhQUFhLGNBQWMsQ0FBQztBQUFBLFVBQzVCLFdBQVc7QUFBQSxZQUNUO0FBQUEsY0FDRSxNQUFNO0FBQUEsY0FDTixZQUFZO0FBQUEsY0FDWixRQUFRO0FBQUEsY0FDUixZQUFZLENBQUMsSUFBSSxHQUFHLEdBQUcsR0FBRyxDQUFDO0FBQUEsY0FDM0IsZUFBZSxDQUFDLEdBQUcsQ0FBQztBQUFBLGNBQ3BCLE1BQU07QUFBQSxjQUNOLGNBQWM7QUFBQSxZQUNoQjtBQUFBLFlBQ0E7QUFBQSxjQUNFLE1BQU07QUFBQSxjQUNOLFFBQVE7QUFBQSxjQUNSLGFBQWE7QUFBQSxjQUNiLGFBQWE7QUFBQSxjQUNiLGFBQWE7QUFBQSxjQUNiLFdBQVc7QUFBQSxjQUNYLGdCQUFnQixFQUFFLElBQUksS0FBSyxVQUFVLEdBQUcsYUFBYSxLQUFLO0FBQUEsY0FDMUQsTUFBTTtBQUFBLGNBQ04sY0FBYztBQUFBLFlBQ2hCO0FBQUEsWUFDQTtBQUFBLGNBQ0UsTUFBTTtBQUFBLGNBQ04sUUFBUTtBQUFBLGNBQ1IsYUFBYTtBQUFBLGNBQ2IsYUFBYTtBQUFBLGNBQ2IsYUFBYTtBQUFBLGNBQ2IsV0FBVztBQUFBLGNBQ1gsaUJBQWlCLENBQUMsS0FBSyxJQUFJO0FBQUEsY0FDM0IsTUFBTTtBQUFBLGNBQ04sY0FBYztBQUFBLFlBQ2hCO0FBQUEsVUFDRjtBQUFBLFVBQ0EsYUFBYTtBQUFBLFlBQ1gsVUFBVTtBQUFBLFlBQ1YsU0FBUztBQUFBLGNBQ1AsRUFBRSxJQUFJLFFBQVEsTUFBTSxvQkFBZTtBQUFBLGNBQ25DLEVBQUUsSUFBSSxRQUFRLE1BQU0sY0FBUztBQUFBLGNBQzdCLEVBQUUsSUFBSSxRQUFRLE1BQU0saUJBQVk7QUFBQSxZQUNsQztBQUFBLFlBQ0EsaUJBQWlCO0FBQUEsWUFDakIsU0FBUztBQUFBLFVBQ1g7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxZQUFZO0FBQUEsUUFDVjtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osWUFBWTtBQUFBLFVBQ1osV0FBVztBQUFBLFVBQ1gsUUFBUTtBQUFBLFVBQ1IsY0FBYztBQUFBLFVBQ2QsVUFBVTtBQUFBLFVBQ1YsYUFBYSxjQUFjLENBQUM7QUFBQSxVQUM1QixXQUFXO0FBQUEsWUFDVDtBQUFBLGNBQ0UsTUFBTTtBQUFBLGNBQ04sWUFBWTtBQUFBLGNBQ1osUUFBUTtBQUFBLGNBQ1IsT0FBTyxDQUFDLEtBQUssS0FBSyxLQUFLLFFBQVE7QUFBQSxjQUMvQixTQUFTO0FBQUEsZ0JBQ1AsVUFBVTtBQUFBLGdCQUNWLGFBQWE7QUFBQSxnQkFDYixVQUFVO0FBQUEsZ0JBQ1YsWUFBWTtBQUFBLGNBQ2Q7QUFBQSxjQUNBLE1BQU07QUFBQSxjQUNOLGNBQWM7QUFBQSxZQUNoQjtBQUFBLFlBQ0E7QUFBQSxjQUNFLE1BQU07QUFBQSxjQUNOLFFBQVE7QUFBQSxjQUNSLGFBQWE7QUFBQSxjQUNiLGFBQWE7QUFBQSxjQUNiLGFBQWE7QUFBQSxjQUNiLFdBQVc7QUFBQSxjQUNYLGlCQUFpQixDQUFDLE1BQU0sS0FBSztBQUFBLGNBQzdCLE1BQU07QUFBQSxjQUNOLGNBQWM7QUFBQSxZQUNoQjtBQUFBLFlBQ0E7QUFBQSxjQUNFLE1BQU07QUFBQSxjQUNOLFFBQVE7QUFBQSxjQUNSLGFBQWE7QUFBQSxjQUNiLGFBQWE7QUFBQSxjQUNiLGFBQWE7QUFBQSxjQUNiLFdBQVc7QUFBQSxjQUNYLGlCQUFpQixDQUFDLEtBQUssSUFBSTtBQUFBLGNBQzNCLE1BQU07QUFBQSxjQUNOLGNBQWM7QUFBQSxZQUNoQjtBQUFBLFVBQ0Y7QUFBQSxVQUNBLGFBQWE7QUFBQSxZQUNYLFVBQVU7QUFBQSxZQUNWLFNBQVM7QUFBQSxjQUNQLEVBQUUsSUFBSSxTQUFTLE1BQU0scURBQXFEO0FBQUEsY0FDMUUsRUFBRSxJQUFJLFNBQVMsTUFBTSxpREFBaUQ7QUFBQSxjQUN0RSxFQUFFLElBQUksU0FBUyxNQUFNLGdEQUFnRDtBQUFBLFlBQ3ZFO0FBQUEsWUFDQSxpQkFBaUI7QUFBQSxZQUNqQixTQUFTO0FBQUEsVUFDWDtBQUFBLFFBQ0Y7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixZQUFZO0FBQUEsVUFDWixXQUFXO0FBQUEsVUFDWCxRQUFRO0FBQUEsVUFDUixjQUFjO0FBQUEsVUFDZCxVQUFVO0FBQUEsVUFDVixhQUFhLGNBQWMsQ0FBQztBQUFBLFVBQzVCLFdBQVc7QUFBQSxZQUNUO0FBQUEsY0FDRSxNQUFNO0FBQUEsY0FDTixVQUFVO0FBQUEsY0FDVixRQUFRO0FBQUEsY0FDUixTQUFTO0FBQUEsZ0JBQ1A7QUFBQSxrQkFDRSxJQUFJO0FBQUEsa0JBQ0osT0FBTztBQUFBLGtCQUNQLE1BQU0sRUFBRSxNQUFNLEdBQUcsTUFBTSxHQUFHLFFBQVEsR0FBRyxRQUFRLEVBQUU7QUFBQSxrQkFDL0MsT0FBTyxFQUFFLE1BQU0sR0FBRyxNQUFNLEdBQUcsUUFBUSxHQUFHLFFBQVEsRUFBRTtBQUFBLGdCQUNsRDtBQUFBLGdCQUNBO0FBQUEsa0JBQ0UsSUFBSTtBQUFBLGtCQUNKLE9BQU87QUFBQSxrQkFDUCxNQUFNLEVBQUUsTUFBTSxHQUFHLE1BQU0sR0FBRyxRQUFRLEdBQUcsUUFBUSxFQUFFO0FBQUEsa0JBQy9DLE9BQU8sRUFBRSxNQUFNLEdBQUcsTUFBTSxHQUFHLFFBQVEsR0FBRyxRQUFRLEVBQUU7QUFBQSxnQkFDbEQ7QUFBQSxnQkFDQTtBQUFBLGtCQUNFLElBQUk7QUFBQSxrQkFDSixPQUFPO0FBQUEsa0JBQ1AsTUFBTSxFQUFFLE1BQU0sR0FBRyxNQUFNLEdBQUcsUUFBUSxHQUFHLFFBQVEsRUFBRTtBQUFBLGtCQUMvQyxPQUFPLEVBQUUsTUFBTSxHQUFHLE1BQU0sR0FBRyxRQUFRLEdBQUcsUUFBUSxFQUFFO0FBQUEsZ0JBQ2xEO0FBQUEsZ0JBQ0E7QUFBQSxrQkFDRSxJQUFJO0FBQUEsa0JBQ0osT0FBTztBQUFBLGtCQUNQLE1BQU0sRUFBRSxNQUFNLEdBQUcsTUFBTSxHQUFHLFFBQVEsR0FBRyxRQUFRLEVBQUU7QUFBQSxrQkFDL0MsT0FBTyxFQUFFLE1BQU0sR0FBRyxNQUFNLEdBQUcsUUFBUSxHQUFHLFFBQVEsRUFBRTtBQUFBLGdCQUNsRDtBQUFBLGNBQ0Y7QUFBQSxjQUNBLGlCQUFpQjtBQUFBLGNBQ2pCLE1BQU07QUFBQSxjQUNOLGNBQWM7QUFBQSxZQUNoQjtBQUFBLFlBQ0E7QUFBQSxjQUNFLE1BQU07QUFBQSxjQUNOLFFBQVE7QUFBQSxjQUNSLGFBQWE7QUFBQSxjQUNiLGFBQWE7QUFBQSxjQUNiLGFBQWE7QUFBQSxjQUNiLFdBQVc7QUFBQSxjQUNYLGlCQUFpQixDQUFDLEtBQUssSUFBSTtBQUFBLGNBQzNCLE1BQU07QUFBQSxjQUNOLGNBQWM7QUFBQSxZQUNoQjtBQUFBLFlBQ0E7QUFBQSxjQUNFLE1BQU07QUFBQSxjQUNOLFFBQVE7QUFBQSxjQUNSLGFBQWE7QUFBQSxjQUNiLFNBQVM7QUFBQSxnQkFDUCxFQUFFLElBQUksU0FBUyxNQUFNLDZDQUE2QztBQUFBLGdCQUNsRSxFQUFFLElBQUksU0FBUyxNQUFNLGlEQUFpRDtBQUFBLGdCQUN0RSxFQUFFLElBQUksU0FBUyxNQUFNLDhDQUE4QztBQUFBLGdCQUNuRSxFQUFFLElBQUksU0FBUyxNQUFNLHVDQUF1QztBQUFBLGNBQzlEO0FBQUEsY0FDQSxpQkFBaUI7QUFBQSxjQUNqQixNQUFNO0FBQUEsY0FDTixjQUFjO0FBQUEsWUFDaEI7QUFBQSxVQUNGO0FBQUEsVUFDQSxhQUFhO0FBQUEsWUFDWCxVQUFVO0FBQUEsWUFDVixTQUFTO0FBQUEsY0FDUCxFQUFFLElBQUksU0FBUyxNQUFNLGFBQWE7QUFBQSxjQUNsQyxFQUFFLElBQUksU0FBUyxNQUFNLFNBQVM7QUFBQSxjQUM5QixFQUFFLElBQUksU0FBUyxNQUFNLGFBQWE7QUFBQSxZQUNwQztBQUFBLFlBQ0EsaUJBQWlCO0FBQUEsWUFDakIsU0FBUztBQUFBLFVBQ1g7QUFBQSxRQUNGO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osWUFBWTtBQUFBLFVBQ1osV0FBVztBQUFBLFVBQ1gsUUFBUTtBQUFBLFVBQ1IsY0FBYztBQUFBLFVBQ2QsVUFBVTtBQUFBLFVBQ1YsYUFBYSxjQUFjLENBQUM7QUFBQSxVQUM1QixXQUFXO0FBQUEsWUFDVDtBQUFBLGNBQ0UsTUFBTTtBQUFBLGNBQ04sT0FBTztBQUFBLGNBQ1AsVUFBVTtBQUFBLGNBQ1YsVUFBVTtBQUFBLGNBQ1YsUUFBUTtBQUFBLGNBQ1IsY0FBYyxDQUFDLEdBQUcsR0FBRyxJQUFJLEVBQUU7QUFBQSxjQUMzQixNQUFNO0FBQUEsY0FDTixjQUFjO0FBQUEsWUFDaEI7QUFBQSxZQUNBO0FBQUEsY0FDRSxNQUFNO0FBQUEsY0FDTixRQUFRO0FBQUEsY0FDUixhQUFhO0FBQUEsY0FDYixhQUFhO0FBQUEsY0FDYixhQUFhO0FBQUEsY0FDYixXQUFXO0FBQUEsY0FDWCxpQkFBaUIsQ0FBQyxNQUFNLEtBQUs7QUFBQSxjQUM3QixNQUFNO0FBQUEsY0FDTixjQUFjO0FBQUEsWUFDaEI7QUFBQSxZQUNBO0FBQUEsY0FDRSxNQUFNO0FBQUEsY0FDTixRQUFRO0FBQUEsY0FDUixhQUFhO0FBQUEsY0FDYixhQUFhO0FBQUEsY0FDYixhQUFhO0FBQUEsY0FDYixXQUFXO0FBQUEsY0FDWCxpQkFBaUIsQ0FBQyxNQUFNLEtBQUs7QUFBQSxjQUM3QixNQUFNO0FBQUEsY0FDTixjQUFjO0FBQUEsWUFDaEI7QUFBQSxVQUNGO0FBQUEsVUFDQSxhQUFhO0FBQUEsWUFDWCxVQUFVO0FBQUEsWUFDVixTQUFTO0FBQUEsY0FDUCxFQUFFLElBQUksU0FBUyxNQUFNLEtBQUs7QUFBQSxjQUMxQixFQUFFLElBQUksU0FBUyxNQUFNLEtBQUs7QUFBQSxjQUMxQixFQUFFLElBQUksU0FBUyxNQUFNLEtBQUs7QUFBQSxZQUM1QjtBQUFBLFlBQ0EsaUJBQWlCO0FBQUEsWUFDakIsU0FBUztBQUFBLFVBQ1g7QUFBQSxRQUNGO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osWUFBWTtBQUFBLFVBQ1osV0FBVztBQUFBLFVBQ1gsUUFBUTtBQUFBLFVBQ1IsY0FBYztBQUFBLFVBQ2QsVUFBVTtBQUFBLFVBQ1YsYUFBYSxjQUFjLENBQUM7QUFBQSxVQUM1QixXQUFXO0FBQUEsWUFDVDtBQUFBLGNBQ0UsTUFBTTtBQUFBLGNBQ04sVUFBVTtBQUFBLGNBQ1YsYUFBYTtBQUFBLGNBQ2IsT0FBTztBQUFBLGdCQUNMLEVBQUUsWUFBWSxHQUFHLE9BQU8sVUFBVSxNQUFNLFVBQVU7QUFBQSxnQkFDbEQsRUFBRSxZQUFZLEdBQUcsT0FBTyxVQUFVLE1BQU0saUJBQWM7QUFBQSxnQkFDdEQsRUFBRSxZQUFZLEdBQUcsT0FBTyxVQUFVLE1BQU0sU0FBUztBQUFBLGNBQ25EO0FBQUEsY0FDQSxpQkFBaUI7QUFBQSxjQUNqQixjQUFjO0FBQUEsZ0JBQ1osRUFBRSxJQUFJLFNBQVMsTUFBTSxvQ0FBb0M7QUFBQSxnQkFDekQsRUFBRSxJQUFJLFNBQVMsTUFBTSx1RUFBdUU7QUFBQSxnQkFDNUYsRUFBRSxJQUFJLFNBQVMsTUFBTSxrREFBa0Q7QUFBQSxjQUN6RTtBQUFBLGNBQ0Esc0JBQXNCO0FBQUEsY0FDdEIsTUFBTTtBQUFBLGNBQ04sY0FBYztBQUFBLFlBQ2hCO0FBQUEsWUFDQTtBQUFBLGNBQ0UsTUFBTTtBQUFBLGNBQ04sUUFBUTtBQUFBLGNBQ1IsYUFBYTtBQUFBLGNBQ2IsYUFBYTtBQUFBLGNBQ2IsYUFBYTtBQUFBLGNBQ2IsV0FBVztBQUFBLGNBQ1gsaUJBQWlCLENBQUMsS0FBSyxJQUFJO0FBQUEsY0FDM0IsTUFBTTtBQUFBLGNBQ04sY0FBYztBQUFBLFlBQ2hCO0FBQUEsWUFDQTtBQUFBLGNBQ0UsTUFBTTtBQUFBLGNBQ04sUUFBUTtBQUFBLGNBQ1IsYUFBYTtBQUFBLGNBQ2IsU0FBUztBQUFBLGdCQUNQLEVBQUUsSUFBSSxTQUFTLE1BQU0sd0RBQXdEO0FBQUEsZ0JBQzdFLEVBQUUsSUFBSSxTQUFTLE1BQU0sK0JBQStCO0FBQUEsZ0JBQ3BELEVBQUUsSUFBSSxTQUFTLE1BQU0sNENBQXVDO0FBQUEsZ0JBQzVELEVBQUUsSUFBSSxTQUFTLE1BQU0sd0JBQXdCO0FBQUEsY0FDL0M7QUFBQSxjQUNBLGlCQUFpQjtBQUFBLGNBQ2pCLE1BQU07QUFBQSxjQUNOLGNBQWM7QUFBQSxZQUNoQjtBQUFBLFVBQ0Y7QUFBQSxVQUNBLGFBQWE7QUFBQSxZQUNYLFVBQVU7QUFBQSxZQUNWLFNBQVM7QUFBQSxjQUNQLEVBQUUsSUFBSSxTQUFTLE1BQU0saUJBQWlCO0FBQUEsY0FDdEMsRUFBRSxJQUFJLFNBQVMsTUFBTSxpQkFBaUI7QUFBQSxjQUN0QyxFQUFFLElBQUksU0FBUyxNQUFNLGlCQUFpQjtBQUFBLFlBQ3hDO0FBQUEsWUFDQSxpQkFBaUI7QUFBQSxZQUNqQixTQUFTO0FBQUEsVUFDWDtBQUFBLFFBQ0Y7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixZQUFZO0FBQUEsVUFDWixXQUFXO0FBQUEsVUFDWCxRQUFRO0FBQUEsVUFDUixjQUFjO0FBQUEsVUFDZCxVQUFVO0FBQUEsVUFDVixhQUFhLGNBQWMsQ0FBQztBQUFBLFVBQzVCLFdBQVc7QUFBQSxZQUNUO0FBQUEsY0FDRSxNQUFNO0FBQUEsY0FDTixLQUFLO0FBQUEsY0FDTCxLQUFLO0FBQUEsY0FDTCxVQUFVO0FBQUEsY0FDVixjQUFjO0FBQUEsY0FDZCxXQUFXO0FBQUEsY0FDWCxTQUFTO0FBQUEsZ0JBQ1AsRUFBRSxJQUFJLFFBQVEsTUFBTSxhQUFRO0FBQUEsZ0JBQzVCLEVBQUUsSUFBSSxRQUFRLE1BQU0sUUFBUTtBQUFBLGdCQUM1QixFQUFFLElBQUksUUFBUSxNQUFNLFFBQVE7QUFBQSxnQkFDNUIsRUFBRSxJQUFJLFFBQVEsTUFBTSxhQUFRO0FBQUEsY0FDOUI7QUFBQSxjQUNBLGlCQUFpQjtBQUFBLGNBQ2pCLE1BQU07QUFBQSxjQUNOLGNBQWM7QUFBQSxZQUNoQjtBQUFBLFlBQ0E7QUFBQSxjQUNFLE1BQU07QUFBQSxjQUNOLFFBQVE7QUFBQSxjQUNSLGFBQWE7QUFBQSxjQUNiLFNBQVM7QUFBQSxnQkFDUCxFQUFFLElBQUksU0FBUyxNQUFNLDJDQUEyQztBQUFBLGdCQUNoRSxFQUFFLElBQUksU0FBUyxNQUFNLHlDQUF5QztBQUFBLGdCQUM5RCxFQUFFLElBQUksU0FBUyxNQUFNLDRDQUE0QztBQUFBLGdCQUNqRSxFQUFFLElBQUksU0FBUyxNQUFNLDBDQUEwQztBQUFBLGNBQ2pFO0FBQUEsY0FDQSxpQkFBaUI7QUFBQSxjQUNqQixNQUFNO0FBQUEsY0FDTixjQUFjO0FBQUEsWUFDaEI7QUFBQSxZQUNBO0FBQUEsY0FDRSxNQUFNO0FBQUEsY0FDTixRQUFRO0FBQUEsY0FDUixhQUFhO0FBQUEsY0FDYixhQUFhO0FBQUEsY0FDYixhQUFhO0FBQUEsY0FDYixXQUFXO0FBQUEsY0FDWCxnQkFBZ0IsRUFBRSxJQUFJLEtBQUssVUFBVSxFQUFFO0FBQUEsY0FDdkMsTUFBTTtBQUFBLGNBQ04sY0FBYztBQUFBLFlBQ2hCO0FBQUEsVUFDRjtBQUFBLFVBQ0EsYUFBYTtBQUFBLFlBQ1gsVUFBVTtBQUFBLFlBQ1YsU0FBUztBQUFBLGNBQ1AsRUFBRSxJQUFJLFNBQVMsTUFBTSxVQUFPO0FBQUEsY0FDNUIsRUFBRSxJQUFJLFNBQVMsTUFBTSxRQUFLO0FBQUEsY0FDMUIsRUFBRSxJQUFJLFNBQVMsTUFBTSxVQUFPO0FBQUEsWUFDOUI7QUFBQSxZQUNBLGlCQUFpQjtBQUFBLFlBQ2pCLFNBQVM7QUFBQSxVQUNYO0FBQUEsUUFDRjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLFlBQVk7QUFBQSxVQUNaLFdBQVc7QUFBQSxVQUNYLFFBQVE7QUFBQSxVQUNSLGNBQWM7QUFBQSxVQUNkLFVBQVU7QUFBQSxVQUNWLGFBQWEsY0FBYyxDQUFDO0FBQUEsVUFDNUIsV0FBVztBQUFBLFlBQ1Q7QUFBQSxjQUNFLE1BQU07QUFBQSxjQUNOLFlBQVk7QUFBQSxjQUNaLFFBQVE7QUFBQSxjQUNSLFlBQVksQ0FBQyxJQUFJLEdBQUcsR0FBRyxHQUFHLENBQUM7QUFBQSxjQUMzQixlQUFlLENBQUMsSUFBSSxHQUFHLENBQUM7QUFBQSxjQUN4QixNQUFNO0FBQUEsY0FDTixjQUFjO0FBQUEsWUFDaEI7QUFBQSxZQUNBO0FBQUEsY0FDRSxNQUFNO0FBQUEsY0FDTixRQUFRO0FBQUEsY0FDUixhQUFhO0FBQUEsY0FDYixhQUFhO0FBQUEsY0FDYixhQUFhO0FBQUEsY0FDYixXQUFXO0FBQUEsY0FDWCxnQkFBZ0IsRUFBRSxJQUFJLE1BQU0sVUFBVSxFQUFFO0FBQUEsY0FDeEMsTUFBTTtBQUFBLGNBQ04sY0FBYztBQUFBLFlBQ2hCO0FBQUEsWUFDQTtBQUFBLGNBQ0UsTUFBTTtBQUFBLGNBQ04sUUFBUTtBQUFBLGNBQ1IsYUFBYTtBQUFBLGNBQ2IsYUFBYTtBQUFBLGNBQ2IsYUFBYTtBQUFBLGNBQ2IsV0FBVztBQUFBLGNBQ1gsaUJBQWlCLENBQUMsS0FBSyxJQUFJO0FBQUEsY0FDM0IsTUFBTTtBQUFBLGNBQ04sY0FBYztBQUFBLFlBQ2hCO0FBQUEsVUFDRjtBQUFBLFVBQ0EsYUFBYTtBQUFBLFlBQ1gsVUFBVTtBQUFBLFlBQ1YsU0FBUztBQUFBLGNBQ1AsRUFBRSxJQUFJLFNBQVMsTUFBTSxZQUFZO0FBQUEsY0FDakMsRUFBRSxJQUFJLFNBQVMsTUFBTSxXQUFXO0FBQUEsY0FDaEMsRUFBRSxJQUFJLFNBQVMsTUFBTSxjQUFjO0FBQUEsWUFDckM7QUFBQSxZQUNBLGlCQUFpQjtBQUFBLFlBQ2pCLFNBQVM7QUFBQSxVQUNYO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVPLFdBQVMsb0JBQW9CLGNBQThDO0FBQ2hGLFVBQU0sTUFDSixPQUFPLGlCQUFpQixXQUNwQixLQUFLLElBQUksWUFBWSxJQUFJLFNBQVMsU0FDbEMsS0FBSyxNQUFNLEtBQUssT0FBTyxJQUFJLFNBQVMsTUFBTTtBQUNoRCxXQUFPLFNBQVMsR0FBRyxFQUFFO0FBQUEsRUFDdkI7OztBQ3B1QkEsTUFBTSxpQkFBaUI7QUFBQSxJQUNyQjtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsRUFDRjtBQUVPLE1BQU0sU0FBTixNQUFhO0FBQUEsSUFDVjtBQUFBLElBQ0E7QUFBQSxJQUVBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFFQSxhQUE0QjtBQUFBLElBQzVCLGNBQWM7QUFBQSxJQUNkLGtCQUFpQztBQUFBLElBQ2pDLGVBQWU7QUFBQSxJQUNmLG1CQUF3RDtBQUFBLElBQ3hELGFBQWE7QUFBQSxJQUVyQixZQUFZLE1BQW1CLFdBQXdCO0FBQ3JELFdBQUssT0FBTztBQUNaLFdBQUssWUFBWTtBQUNqQixXQUFLLFdBQVc7QUFBQSxJQUNsQjtBQUFBLElBRU8saUJBQWdDO0FBQ3JDLGFBQU8sS0FBSztBQUFBLElBQ2Q7QUFBQSxJQUVRLGFBQW1CO0FBQ3pCLFdBQUssS0FBSyxZQUFZO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUF1Q3RCLFdBQUssZUFBZSxLQUFLLEtBQUssY0FBYyxnQkFBZ0I7QUFDNUQsV0FBSyxTQUFTLEtBQUssS0FBSyxjQUFjLFVBQVU7QUFDaEQsV0FBSyxVQUFVLEtBQUssS0FBSyxjQUFjLFlBQVk7QUFDbkQsV0FBSyxhQUFhLEtBQUssS0FBSyxjQUFjLGVBQWU7QUFDekQsV0FBSyxlQUFlLEtBQUssS0FBSyxjQUFjLGtCQUFrQjtBQUM5RCxXQUFLLFVBQVUsS0FBSyxLQUFLLGNBQWMsWUFBWTtBQUNuRCxXQUFLLFdBQVcsS0FBSyxLQUFLLGNBQWMsZ0JBQWdCO0FBQ3hELFdBQUssa0JBQWtCLEtBQUssS0FBSyxjQUFjLGlCQUFpQjtBQUNoRSxXQUFLLFVBQVUsS0FBSyxLQUFLLGNBQWMsZUFBZTtBQUN0RCxXQUFLLGdCQUFnQixLQUFLLEtBQUssY0FBYyxpQkFBaUI7QUFDOUQsV0FBSyxXQUFXLEtBQUssS0FBSyxjQUFjLFlBQVk7QUFDcEQsV0FBSyxlQUFlLEtBQUssS0FBSyxjQUFjLHFCQUFxQjtBQUNqRSxXQUFLLGtCQUFrQixLQUFLLEtBQUssY0FBYyxpQkFBaUI7QUFFaEUsWUFBTSxXQUFXLEtBQUssS0FBSyxjQUFjLFlBQVk7QUFDckQsZUFBUyxpQkFBaUIsU0FBUyxNQUFNO0FBQ3ZDLGFBQUssVUFBVSxZQUFZO0FBQUEsTUFDN0IsQ0FBQztBQUVELFdBQUssU0FBUyxpQkFBaUIsU0FBUyxNQUFNO0FBQzVDLGFBQUssVUFBVSxjQUFjO0FBQUEsTUFDL0IsQ0FBQztBQUVELFdBQUssY0FBYyxpQkFBaUIsU0FBUyxDQUFDLE1BQU07QUFDbEQsWUFBSSxFQUFFLFdBQVcsS0FBSyxpQkFBaUIsS0FBSyxvQkFBb0IsYUFBYSxLQUFLLG9CQUFvQixZQUFZO0FBQ2hILGVBQUssV0FBVztBQUFBLFFBQ2xCO0FBQUEsTUFDRixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRU8sWUFBa0I7QUFDdkIsV0FBSyxXQUFXLElBQUk7QUFDcEIsV0FBSyxhQUFhLFVBQVUsT0FBTyxRQUFRO0FBQzNDLFdBQUssT0FBTyxVQUFVLElBQUksUUFBUTtBQUFBLElBQ3BDO0FBQUEsSUFFTyxlQUFxQjtBQUMxQixXQUFLLGFBQWEsVUFBVSxJQUFJLFFBQVE7QUFDeEMsV0FBSyxPQUFPLFVBQVUsT0FBTyxRQUFRO0FBQUEsSUFDdkM7QUFBQSxJQUVPLG1CQUFtQixRQUF1QjtBQUMvQyxXQUFLLGNBQWM7QUFDbkIsV0FBSyxLQUFLLFVBQVUsT0FBTyxnQkFBZ0IsTUFBTTtBQUNqRCxXQUFLLGdCQUFnQixVQUFVLE9BQU8sVUFBVSxDQUFDLE1BQU07QUFBQSxJQUN6RDtBQUFBLElBRU8sa0JBQWtCLE9BQXNCO0FBQzdDLFdBQUssU0FBUyxjQUFjLFFBQVEsb0JBQWE7QUFDakQsV0FBSyxTQUFTLFVBQVUsT0FBTyxTQUFTLEtBQUs7QUFBQSxJQUMvQztBQUFBLElBRU8sVUFDTCxlQUNBLFVBQ007QUFDTixZQUFNLE9BQU8sS0FBSyxNQUFNLEtBQUssSUFBSSxHQUFHLGFBQWEsSUFBSSxFQUFFO0FBQ3ZELFlBQU0sT0FBTyxLQUFLLE1BQU0sS0FBSyxJQUFJLEdBQUcsYUFBYSxJQUFJLEVBQUU7QUFDdkQsV0FBSyxRQUFRLGNBQWMsVUFBSyxPQUFPLElBQUksRUFBRSxTQUFTLEdBQUcsR0FBRyxDQUFDLElBQUksT0FBTyxJQUFJLEVBQUUsU0FBUyxHQUFHLEdBQUcsQ0FBQztBQUM5RixXQUFLLFFBQVEsVUFBVSxPQUFPLFFBQVEsaUJBQWlCLE9BQU8sZ0JBQWdCLEVBQUU7QUFDaEYsV0FBSyxRQUFRLFVBQVUsT0FBTyxVQUFVLGlCQUFpQixFQUFFO0FBRTNELFlBQU0sT0FBTyxNQUFNLEtBQUssU0FBUyxPQUFPLENBQUMsRUFBRSxLQUFLLENBQUMsR0FBRyxNQUFNLEVBQUUsS0FBSyxFQUFFLEVBQUU7QUFDckUsWUFBTSxTQUFTLEtBQUssT0FBTyxDQUFDLE1BQU0sRUFBRSxNQUFNLEVBQUU7QUFDNUMsWUFBTSxRQUFRLEtBQUssT0FBTyxDQUFDLE1BQU0sRUFBRSxTQUFTLEVBQUU7QUFFOUMsV0FBSyxXQUFXLGNBQWMsR0FBRyxNQUFNO0FBQ3ZDLFdBQUssUUFBUSxjQUFjLFVBQUssS0FBSztBQUVyQyxXQUFLLGFBQWEsWUFBWSxLQUMzQjtBQUFBLFFBQ0MsQ0FBQyxNQUNDLDBCQUEwQixFQUFFLFNBQVMsYUFBYSxFQUFFLGtCQUFrQixFQUFFLEVBQUUsS0FBSyxFQUFFLFNBQVMsRUFBRSxXQUFXLE1BQUc7QUFBQSxNQUM5RyxFQUNDLEtBQUssRUFBRTtBQUFBLElBQ1o7QUFBQSxJQUVPLFVBQVUsU0FBaUIsT0FBcUMsUUFBUSxhQUFhLE1BQVk7QUFDdEcsVUFBSSxLQUFLLGVBQWUsTUFBTTtBQUM1QixlQUFPLGFBQWEsS0FBSyxVQUFVO0FBQUEsTUFDckM7QUFDQSxXQUFLLFFBQVEsY0FBYztBQUMzQixXQUFLLFFBQVEsWUFBWSxzQkFBc0IsSUFBSTtBQUNuRCxXQUFLLFFBQVEsVUFBVSxPQUFPLFFBQVE7QUFDdEMsV0FBSyxhQUFhLE9BQU8sV0FBVyxNQUFNO0FBQ3hDLGFBQUssUUFBUSxVQUFVLElBQUksUUFBUTtBQUNuQyxhQUFLLGFBQWE7QUFBQSxNQUNwQixHQUFHLFVBQVU7QUFBQSxJQUNmO0FBQUEsSUFFTywwQkFBZ0M7QUFDckMsV0FBSyxhQUFhLFVBQVUsT0FBTyxRQUFRO0FBQzNDLFdBQUssYUFBYSxVQUFVLE9BQU8sU0FBUztBQUM1QyxXQUFLLEtBQUssYUFBYTtBQUN2QixXQUFLLGFBQWEsVUFBVSxJQUFJLFNBQVM7QUFDekMsYUFBTyxXQUFXLE1BQU07QUFDdEIsYUFBSyxhQUFhLFVBQVUsSUFBSSxRQUFRO0FBQUEsTUFDMUMsR0FBRyxHQUFHO0FBQUEsSUFDUjtBQUFBLElBRU8scUJBQXFCLFFBQVEsSUFBVTtBQUM1QyxZQUFNLFNBQVMsQ0FBQyxXQUFXLFdBQVcsV0FBVyxXQUFXLFdBQVcsU0FBUztBQUNoRixZQUFNLFNBQVMsQ0FBQyxRQUFRLFFBQVEsUUFBUTtBQUN4QyxZQUFNLE9BQU8sU0FBUyx1QkFBdUI7QUFDN0MsWUFBTSxVQUF5QixDQUFDO0FBRWhDLGVBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGNBQU0sS0FBSyxTQUFTLGNBQWMsTUFBTTtBQUN4QyxjQUFNLFFBQVEsT0FBTyxJQUFJLE9BQU8sTUFBTTtBQUN0QyxXQUFHLFlBQVksMkJBQTJCLEtBQUs7QUFDL0MsY0FBTSxRQUFTLEtBQUssS0FBSyxJQUFJLElBQUssU0FBUyxLQUFLLE9BQU8sSUFBSSxPQUFPO0FBQ2xFLGNBQU0sT0FBTyxLQUFLLEtBQUssT0FBTyxJQUFJO0FBQ2xDLGNBQU0sS0FBSyxLQUFLLElBQUksS0FBSyxJQUFJO0FBQzdCLGNBQU0sS0FBSyxLQUFLLElBQUksS0FBSyxJQUFJLE9BQU87QUFDcEMsY0FBTSxNQUFNLEtBQUssT0FBTyxLQUFLLE9BQU8sSUFBSSxPQUFPLEdBQUc7QUFDbEQsY0FBTSxNQUFNLE1BQU0sS0FBSyxNQUFNLEtBQUssT0FBTyxJQUFJLEdBQUc7QUFDaEQsV0FBRyxNQUFNLFlBQVksUUFBUSxHQUFHLEdBQUcsUUFBUSxDQUFDLENBQUMsSUFBSTtBQUNqRCxXQUFHLE1BQU0sWUFBWSxRQUFRLEdBQUcsR0FBRyxRQUFRLENBQUMsQ0FBQyxJQUFJO0FBQ2pELFdBQUcsTUFBTSxZQUFZLFNBQVMsR0FBRyxHQUFHLEtBQUs7QUFDekMsV0FBRyxNQUFNLFlBQVksU0FBUyxHQUFHLEdBQUcsSUFBSTtBQUN4QyxXQUFHLE1BQU0sYUFBYSxPQUFPLElBQUksT0FBTyxNQUFNO0FBQzlDLFlBQUksVUFBVSxRQUFRO0FBQ3BCLGFBQUcsY0FBYztBQUNqQixhQUFHLE1BQU0sYUFBYTtBQUN0QixhQUFHLE1BQU0sUUFBUSxPQUFPLElBQUksT0FBTyxNQUFNO0FBQUEsUUFDM0M7QUFDQSxhQUFLLFlBQVksRUFBRTtBQUNuQixnQkFBUSxLQUFLLEVBQUU7QUFBQSxNQUNqQjtBQUVBLFdBQUssZ0JBQWdCLFlBQVksSUFBSTtBQUNyQyxhQUFPLFdBQVcsTUFBTTtBQUN0QixnQkFBUSxRQUFRLENBQUMsT0FBTyxHQUFHLE9BQU8sQ0FBQztBQUFBLE1BQ3JDLEdBQUcsSUFBSTtBQUFBLElBQ1Q7QUFBQSxJQUVRLG9CQUEwQjtBQUNoQyxXQUFLLFNBQVMsVUFBVSxPQUFPLGNBQWM7QUFDN0MsV0FBSyxLQUFLLFNBQVM7QUFDbkIsV0FBSyxTQUFTLFVBQVUsSUFBSSxjQUFjO0FBQzFDLGFBQU8sV0FBVyxNQUFNO0FBQ3RCLGFBQUssU0FBUyxVQUFVLE9BQU8sY0FBYztBQUFBLE1BQy9DLEdBQUcsR0FBRztBQUFBLElBQ1I7QUFBQSxJQUVRLFlBQW9CO0FBQzFCLFlBQU0sUUFBUSxlQUFlLEtBQUssYUFBYSxlQUFlLE1BQU07QUFDcEUsV0FBSztBQUNMLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFTyxXQUFXLFNBQVMsT0FBYTtBQUN0QyxVQUFJLEtBQUssa0JBQWtCO0FBQ3pCLGVBQU8sb0JBQW9CLFdBQVcsS0FBSyxnQkFBZ0I7QUFDM0QsYUFBSyxtQkFBbUI7QUFBQSxNQUMxQjtBQUNBLFlBQU0sVUFBVSxLQUFLLG9CQUFvQjtBQUN6QyxXQUFLLGtCQUFrQjtBQUN2QixXQUFLLGNBQWMsVUFBVSxJQUFJLFFBQVE7QUFDekMsV0FBSyxTQUFTLFlBQVk7QUFDMUIsVUFBSSxXQUFXLENBQUMsUUFBUTtBQUN0QixhQUFLLFVBQVUsYUFBYTtBQUFBLE1BQzlCO0FBQUEsSUFDRjtBQUFBLElBRVEsZUFBZSxNQUFjLE1BQWMsYUFBYSxJQUFVO0FBQ3hFLFVBQUksS0FBSyxrQkFBa0I7QUFDekIsZUFBTyxvQkFBb0IsV0FBVyxLQUFLLGdCQUFnQjtBQUMzRCxhQUFLLG1CQUFtQjtBQUFBLE1BQzFCO0FBQ0EsV0FBSyxrQkFBa0I7QUFDdkIsV0FBSyxTQUFTLFlBQVksY0FBYyxLQUFLLGNBQWMsYUFBYSxFQUFFLElBQUksVUFBVSxHQUFHLEtBQUs7QUFDaEcsV0FBSyxTQUFTLFlBQVk7QUFDMUIsV0FBSyxjQUFjLFVBQVUsT0FBTyxRQUFRO0FBQUEsSUFDOUM7QUFBQSxJQUVPLG1CQUFtQixXQUFnQyxVQUFtQztBQUMzRixZQUFNLGlCQUFpQixVQUFVLFVBQVU7QUFDM0MsVUFBSSxTQUFTLFNBQVMsU0FBUyxpQkFBaUIsS0FBSyxJQUFJLFNBQVMsc0JBQXNCLGlCQUFpQixDQUFDO0FBQzFHLFVBQUksb0JBQW9CO0FBQ3hCLFVBQUksb0JBQW9CO0FBQ3hCLFVBQUksNkJBQTZCO0FBRWpDLFlBQU0sY0FBYyxNQUFNO0FBQ3hCLGNBQU0saUJBQWlCLFNBQVMsVUFBVSxVQUFVO0FBQ3BELGNBQU0sV0FBVyxVQUFVLFVBQ3hCLElBQUksQ0FBQyxHQUFHLFFBQVE7QUFDZixnQkFBTSxPQUFPLFNBQVMsVUFBVSxNQUFNO0FBQ3RDLGdCQUFNLFNBQVMsQ0FBQyxrQkFBa0IsUUFBUTtBQUMxQyxpQkFBTywyQkFBMkIsT0FBTyxTQUFTLEVBQUUsSUFBSSxTQUFTLFdBQVcsRUFBRSxLQUFLLE9BQU8sV0FBTSxNQUFNLENBQUM7QUFBQSxRQUN6RyxDQUFDLEVBQ0EsS0FBSyxFQUFFO0FBRVYsY0FBTSxjQUFjLENBQUMsaUJBQ2pCO0FBQUE7QUFBQSxrREFFd0MsU0FBUyxDQUFDLE9BQU8sY0FBYztBQUFBLHVDQUMxQyxRQUFRO0FBQUE7QUFBQSxZQUdyQztBQUVKLGNBQU0sYUFBYTtBQUFBO0FBQUE7QUFBQSxxQ0FHWSxVQUFVLE1BQU07QUFBQSxzQ0FDZixVQUFVLFNBQVM7QUFBQTtBQUFBO0FBQUE7QUFBQSxVQUkvQyxXQUFXO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFNZixhQUFLLGVBQWUsYUFBYSxVQUFVLEVBQUUsSUFBSSxZQUFZLGlCQUFpQjtBQUM5RSxhQUFLLFNBQVMsY0FBYyxrQkFBa0IsR0FBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQy9FLGVBQUssVUFBVSxZQUFZO0FBQzNCLGVBQUssV0FBVztBQUFBLFFBQ2xCLENBQUM7QUFFRCxjQUFNLFNBQVMsS0FBSyxTQUFTLGNBQWMsaUJBQWlCO0FBQzVELGNBQU0sYUFBYSxLQUFLLFNBQVMsY0FBYyxxQkFBcUI7QUFDcEUsY0FBTSxZQUFZLEtBQUssU0FBUyxjQUFjLGlCQUFpQjtBQUUvRCxZQUFJLGdCQUFnQjtBQUNsQixlQUFLLDRCQUE0QixRQUFRLFdBQVcsUUFBUTtBQUM1RDtBQUFBLFFBQ0Y7QUFFQSxjQUFNLGtCQUFrQixVQUFVLFVBQVUsTUFBTTtBQUNsRCw0QkFBb0I7QUFDcEIsNEJBQW9CO0FBQ3BCLHFDQUE2QjtBQUU3QixjQUFNLGVBQWUsQ0FBQyxTQUFpQixTQUFrQztBQUN2RSxxQkFBVyxZQUFZO0FBQ3ZCLHFCQUFXLFlBQVksaUJBQWlCLElBQUk7QUFDNUMscUJBQVcsVUFBVSxPQUFPLFFBQVE7QUFBQSxRQUN0QztBQUVBLGNBQU0sZ0JBQWdCLE1BQU07QUFDMUI7QUFDQSxjQUFJLFNBQVMsZ0JBQWdCO0FBQzNCLHdCQUFZO0FBQUEsVUFDZCxPQUFPO0FBQ0wsaUJBQUssVUFBVSxpQkFBaUIsVUFBVSxFQUFFO0FBQzVDLHdCQUFZO0FBQUEsVUFDZDtBQUFBLFFBQ0Y7QUFFQSxjQUFNLGdCQUFnQixDQUFDLGFBQStCO0FBQ3BELGNBQUksOEJBQThCLGtCQUFtQjtBQUNyRDtBQUNBLGVBQUssd0JBQXdCO0FBQzdCLGVBQUssVUFBVSxpQkFBaUIsVUFBVSxFQUFFO0FBRTVDLGNBQUksc0JBQXNCLEdBQUc7QUFFM0I7QUFBQSxjQUNFLGtGQUE2RSxTQUFTLElBQUk7QUFBQSxjQUMxRjtBQUFBLFlBQ0Y7QUFBQSxVQUNGLE9BQU87QUFFTCxnQ0FBb0I7QUFDcEIsa0JBQU0sWUFBWSxTQUFTLGlCQUFpQixJQUFJLHVDQUE2QjtBQUM3RTtBQUFBLGNBQ0U7QUFBQTtBQUFBO0FBQUEsMkNBRytCLFNBQVMsWUFBWTtBQUFBLHlHQUN5QyxTQUFTO0FBQUE7QUFBQTtBQUFBLGNBR3RHO0FBQUEsWUFDRjtBQUNBLHVCQUFXLGNBQWMsc0JBQXNCLEdBQUcsaUJBQWlCLFNBQVMsTUFBTTtBQUNoRixtQkFBSyxVQUFVLFlBQVk7QUFDM0Isa0JBQUksU0FBUyxpQkFBaUIsR0FBRztBQUMvQixxQkFBSyxVQUFVLG1CQUFtQixVQUFVLElBQUksU0FBUyxDQUFDO0FBQUEsY0FDNUQ7QUFDQSw0QkFBYztBQUFBLFlBQ2hCLENBQUM7QUFBQSxVQUNIO0FBQUEsUUFDRjtBQUVBLGNBQU0sd0JBQXdCLE1BQU07QUFDbEMsY0FBSSw4QkFBOEIsa0JBQW1CO0FBQ3JELHVDQUE2QjtBQUU3QixlQUFLLHFCQUFxQixXQUFXLGlCQUFpQixJQUFJLEtBQUssRUFBRTtBQUNqRSxlQUFLLGtCQUFrQjtBQUV2QixnQkFBTSxRQUFRLEtBQUssVUFBVTtBQUM3QixvQkFBVSxZQUFZLCtCQUErQixLQUFLO0FBQzFELG9CQUFVLFVBQVUsT0FBTyxRQUFRO0FBRW5DLGNBQUksU0FBUyxpQkFBaUIsR0FBRztBQUMvQixpQkFBSyxVQUFVLG1CQUFtQixVQUFVLElBQUksU0FBUyxDQUFDO0FBQzFEO0FBQUEsY0FDRTtBQUFBO0FBQUEsb0RBRXdDLFNBQVMsQ0FBQyxPQUFPLGNBQWM7QUFBQTtBQUFBO0FBQUE7QUFBQSxjQUl2RTtBQUFBLFlBQ0Y7QUFDQSxnQkFBSSxXQUFXO0FBQ2Ysa0JBQU0sS0FBSyxNQUFNO0FBQ2Ysa0JBQUksWUFBWSxLQUFLLG9CQUFvQixhQUFhLFVBQVUsRUFBRSxHQUFJO0FBQ3RFLHlCQUFXO0FBQ1gsNEJBQWM7QUFBQSxZQUNoQjtBQUNBLHVCQUFXLGNBQWMsYUFBYSxHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDdkUsbUJBQUssVUFBVSxZQUFZO0FBQzNCLGlCQUFHO0FBQUEsWUFDTCxDQUFDO0FBQ0QsbUJBQU8sV0FBVyxJQUFJLElBQUk7QUFBQSxVQUM1QixPQUFPO0FBQ0w7QUFBQSxjQUNFLGlCQUFpQixVQUFVLEVBQUUsbURBQW1ELFVBQVUsUUFBUTtBQUFBLGNBQ2xHO0FBQUEsWUFDRjtBQUNBLG1CQUFPLFdBQVcsTUFBTTtBQUN0QixrQkFBSSxLQUFLLG9CQUFvQixhQUFhLFVBQVUsRUFBRSxHQUFJO0FBQzFELDRCQUFjO0FBQUEsWUFDaEIsR0FBRyxHQUFHO0FBQUEsVUFDUjtBQUFBLFFBQ0Y7QUFFQSxhQUFLO0FBQUEsVUFDSDtBQUFBLFVBQ0E7QUFBQSxVQUNBLE1BQU0sc0JBQXNCO0FBQUEsVUFDNUIsTUFBTSxjQUFjLGVBQWU7QUFBQSxVQUNuQyxNQUFNLDhCQUE4QjtBQUFBLFFBQ3RDO0FBQUEsTUFDRjtBQUVBLGtCQUFZO0FBQUEsSUFDZDtBQUFBLElBRVEsNEJBQ04sUUFDQSxXQUNBLFVBQ007QUFDTixZQUFNLFNBQVMsVUFBVTtBQUN6QixVQUFJLG1CQUFrQyxTQUFTLGlCQUFpQixPQUFPLGtCQUFrQjtBQUV6RixZQUFNLGFBQWEsTUFBTTtBQUN2QixjQUFNLFlBQVksU0FBUyxZQUN2QiwrRkFDQTtBQUVKLGNBQU0sb0JBQW9CLE9BQU8sUUFDOUIsSUFBSSxDQUFDLFFBQVE7QUFDWixjQUFJLGFBQWE7QUFDakIsY0FBSSxTQUFTLGdCQUFnQjtBQUMzQixnQkFBSSxJQUFJLE9BQU8sT0FBTyxnQkFBaUIsY0FBYTtBQUFBLHFCQUMzQyxJQUFJLE9BQU8saUJBQWtCLGNBQWE7QUFBQSxVQUNyRDtBQUNBLGlCQUFPO0FBQUEsMERBQ3lDLFVBQVUsa0JBQWtCLElBQUksRUFBRSxLQUM5RSxTQUFTLGlCQUFpQixhQUFhLEVBQ3pDO0FBQUEsZ0JBQ0ksSUFBSSxJQUFJO0FBQUE7QUFBQTtBQUFBLFFBR2hCLENBQUMsRUFDQSxLQUFLLEVBQUU7QUFFVixjQUFNLG1CQUFtQixTQUFTLGlCQUM5QjtBQUFBLHdDQUM4QixTQUFTLGdCQUFnQixZQUFZLEVBQUU7QUFBQTtBQUFBLGdCQUUvRCxTQUFTLGdCQUFnQix3Q0FBaUMsMkJBQW9CO0FBQUE7QUFBQSxpQkFFN0UsT0FBTyxPQUFPO0FBQUE7QUFBQSxZQUdyQjtBQUVKLGVBQU8sWUFBWTtBQUFBO0FBQUEsZ0VBRXVDLFVBQVUsV0FBVztBQUFBLHFEQUNoQyxVQUFVLEVBQUU7QUFBQSxnREFDakIsVUFBVSxRQUFRO0FBQUE7QUFBQTtBQUFBLHdCQUcxQyxVQUFVLEVBQUU7QUFBQSxzQ0FDRSxVQUFVLFFBQVE7QUFBQSxjQUMxQyxTQUFTO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsMkNBT29CLFNBQVMsaUJBQWlCLGNBQWMsa0JBQWtCO0FBQUE7QUFBQSx1Q0FFOUQsT0FBTyxRQUFRO0FBQUEsd0NBQ2QsaUJBQWlCO0FBQUEsWUFDN0MsZ0JBQWdCO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBUXRCLGVBQU8saUJBQW9DLGlCQUFpQixFQUFFLFFBQVEsQ0FBQyxRQUFRO0FBQzdFLGNBQUksaUJBQWlCLFNBQVMsTUFBTTtBQUNsQyxnQkFBSSxTQUFTLGVBQWdCO0FBQzdCLGtCQUFNLFNBQVMsSUFBSSxRQUFRLFVBQVU7QUFDckMsK0JBQW1CO0FBQ25CLGtCQUFNLFlBQVksV0FBVyxPQUFPO0FBQ3BDLGlCQUFLLFVBQVUsZUFBZSxVQUFVLElBQUksU0FBUztBQUNyRCxnQkFBSSxXQUFXO0FBQ2IsbUJBQUsscUJBQXFCLEVBQUU7QUFDNUIsbUJBQUssa0JBQWtCO0FBQUEsWUFDekI7QUFDQSx1QkFBVztBQUFBLFVBQ2IsQ0FBQztBQUFBLFFBQ0gsQ0FBQztBQUVELGVBQU8sY0FBYyxrQkFBa0IsR0FBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQ3hFLGVBQUssVUFBVSxZQUFZO0FBQzNCLGVBQUssV0FBVztBQUFBLFFBQ2xCLENBQUM7QUFBQSxNQUNIO0FBRUEsaUJBQVc7QUFBQSxJQUNiO0FBQUEsSUFFUSxzQkFDTixRQUNBLFNBQ0EsV0FDQSxXQUNBLFVBQ007QUFDTixjQUFRLFFBQVEsTUFBTTtBQUFBLFFBQ3BCLEtBQUs7QUFDSCxlQUFLLHFCQUFxQixRQUFRLFNBQVMsV0FBVyxXQUFXLFFBQVE7QUFDekU7QUFBQSxRQUNGLEtBQUs7QUFDSCxlQUFLLHFCQUFxQixRQUFRLFNBQVMsV0FBVyxXQUFXLFFBQVE7QUFDekU7QUFBQSxRQUNGLEtBQUs7QUFDSCxlQUFLLHVCQUF1QixRQUFRLFNBQVMsV0FBVyxXQUFXLFFBQVE7QUFDM0U7QUFBQSxRQUNGLEtBQUs7QUFDSCxlQUFLLHVCQUF1QixRQUFRLFNBQVMsV0FBVyxXQUFXLFFBQVE7QUFDM0U7QUFBQSxRQUNGLEtBQUs7QUFDSCxlQUFLLDBCQUEwQixRQUFRLFNBQVMsV0FBVyxXQUFXLFFBQVE7QUFDOUU7QUFBQSxRQUNGLEtBQUs7QUFDSCxlQUFLLDJCQUEyQixRQUFRLFNBQVMsV0FBVyxXQUFXLFFBQVE7QUFDL0U7QUFBQSxRQUNGLEtBQUs7QUFDSCxlQUFLLHNCQUFzQixRQUFRLFNBQVMsV0FBVyxXQUFXLFFBQVE7QUFDMUU7QUFBQSxRQUNGLEtBQUs7QUFDSCxlQUFLLG1CQUFtQixRQUFRLFNBQVMsV0FBVyxXQUFXLFFBQVE7QUFDdkU7QUFBQSxNQUNKO0FBQUEsSUFDRjtBQUFBLElBRVEsdUJBQXVCLEtBQWEsTUFBK0I7QUFDekUsWUFBTSxVQUFVLElBQUksS0FBSztBQUN6QixVQUFJLENBQUMsUUFBUyxRQUFPO0FBQ3JCLFlBQU0sTUFBTSxPQUFPLE9BQU87QUFDMUIsVUFBSSxDQUFDLE9BQU8sU0FBUyxHQUFHLEVBQUcsUUFBTztBQUNsQyxVQUFJLEtBQUssZUFBZSxDQUFDLE9BQU8sVUFBVSxHQUFHLEVBQUcsUUFBTztBQUN2RCxjQUFRLEtBQUssSUFBSTtBQUFBLFFBQ2YsS0FBSztBQUNILGlCQUFPLE1BQU0sS0FBSztBQUFBLFFBQ3BCLEtBQUs7QUFDSCxpQkFBTyxPQUFPLEtBQUs7QUFBQSxRQUNyQixLQUFLO0FBQ0gsaUJBQU8sTUFBTSxLQUFLO0FBQUEsUUFDcEIsS0FBSztBQUNILGlCQUFPLE9BQU8sS0FBSztBQUFBLE1BQ3ZCO0FBQUEsSUFDRjtBQUFBLElBRVEsc0JBQ04sUUFDQSxNQUNBLFdBQ0EsV0FDQSxVQUNNO0FBQ04sYUFBTyxZQUFZO0FBQUEsK0JBQ1EsS0FBSyxNQUFNO0FBQUEsUUFDbEMsS0FBSyxjQUFjLDhCQUE4QixLQUFLLFdBQVcsV0FBVyxFQUFFO0FBQUE7QUFBQTtBQUFBO0FBQUEsWUFJMUUsS0FBSyxjQUFjLG1EQUFtRCxLQUFLLFdBQVcsYUFBYSxFQUFFO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSx5QkFLeEYsS0FBSyxjQUFjLFlBQVksWUFBWSxNQUFNO0FBQUE7QUFBQTtBQUFBLDJCQUcvQyxLQUFLLGVBQWUsZ0JBQWdCO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQVUzRCxZQUFNLFVBQVUsT0FBTyxjQUFjLGVBQWU7QUFDcEQsYUFBTyxXQUFXLE1BQU07QUFDdEIsaUJBQVMsTUFBTTtBQUFBLE1BQ2pCLEdBQUcsRUFBRTtBQUVMLFlBQU0sU0FBUyxNQUFNO0FBQ25CLFlBQUksU0FBUyxFQUFHO0FBQ2hCLGNBQU0sTUFBTSxRQUFRLE1BQU0sS0FBSztBQUMvQixZQUFJLENBQUMsS0FBSztBQUNSLG9CQUFVO0FBQ1Y7QUFBQSxRQUNGO0FBRUEsWUFBSSxVQUFVO0FBQ2QsWUFBSSxLQUFLLGdCQUFnQjtBQUN2QixvQkFBVSxLQUFLLHVCQUF1QixLQUFLLEtBQUssY0FBYztBQUFBLFFBQ2hFLFdBQVcsS0FBSyxtQkFBbUIsS0FBSyxnQkFBZ0IsU0FBUyxHQUFHO0FBQ2xFLGdCQUFNLGFBQWEsSUFBSSxZQUFZLEVBQUUsUUFBUSxRQUFRLEVBQUU7QUFDdkQsb0JBQVUsS0FBSyxnQkFBZ0IsS0FBSyxDQUFDLFFBQVEsSUFBSSxZQUFZLEVBQUUsUUFBUSxRQUFRLEVBQUUsTUFBTSxVQUFVO0FBQUEsUUFDbkc7QUFFQSxZQUFJLFNBQVM7QUFDWCxrQkFBUSxXQUFXO0FBQ25CLG9CQUFVO0FBQUEsUUFDWixPQUFPO0FBQ0wsb0JBQVU7QUFDVixrQkFBUSxPQUFPO0FBQUEsUUFDakI7QUFBQSxNQUNGO0FBRUEsYUFBTyxjQUFjLGdCQUFnQixHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDeEUsY0FBUSxpQkFBaUIsV0FBVyxDQUFDLE1BQU07QUFDekMsWUFBSSxFQUFFLFFBQVEsU0FBUztBQUNyQixZQUFFLGVBQWU7QUFDakIsaUJBQU87QUFBQSxRQUNUO0FBQUEsTUFDRixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRVEsbUJBQ04sUUFDQSxNQUNBLFdBQ0EsV0FDQSxVQUNNO0FBQ04sVUFBSSxhQUE0QjtBQUVoQyxZQUFNLFNBQVMsTUFBTTtBQUNuQixlQUFPLFlBQVk7QUFBQSxpQ0FDUSxLQUFLLE1BQU07QUFBQSxVQUNsQyxLQUFLLGNBQWMsOEJBQThCLEtBQUssV0FBVyxXQUFXLEVBQUU7QUFBQTtBQUFBLFlBRTVFLEtBQUssUUFDSjtBQUFBLFVBQ0MsQ0FBQyxLQUFLLFFBQVE7QUFBQSw4REFDa0MsZUFBZSxJQUFJLEtBQUssYUFBYSxFQUFFLGVBQWUsSUFBSSxFQUFFO0FBQUEseUNBQ2pGLE9BQU8sYUFBYSxLQUFLLEdBQUcsQ0FBQztBQUFBLHdCQUM5QyxJQUFJLElBQUk7QUFBQTtBQUFBO0FBQUEsUUFHcEIsRUFDQyxLQUFLLEVBQUUsQ0FBQztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFPZixlQUFPLGlCQUFvQyxVQUFVLEVBQUUsUUFBUSxDQUFDLFFBQVE7QUFDdEUsY0FBSSxpQkFBaUIsU0FBUyxNQUFNO0FBQ2xDLGdCQUFJLFNBQVMsRUFBRztBQUNoQixpQkFBSyxVQUFVLFlBQVk7QUFDM0IseUJBQWEsSUFBSSxRQUFRLE9BQU87QUFDaEMsbUJBQU87QUFBQSxVQUNULENBQUM7QUFBQSxRQUNILENBQUM7QUFFRCxlQUFPLGNBQWMsWUFBWSxHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDbEUsY0FBSSxTQUFTLEVBQUc7QUFDaEIsY0FBSSxlQUFlLEtBQUssaUJBQWlCO0FBQ3ZDLHNCQUFVO0FBQUEsVUFDWixPQUFPO0FBQ0wsc0JBQVU7QUFBQSxVQUNaO0FBQUEsUUFDRixDQUFDO0FBQUEsTUFDSDtBQUVBLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFUSxxQkFDTixRQUNBLE1BQ0EsV0FDQSxXQUNBLFVBQ007QUFDTixZQUFNLFFBQXVFO0FBQUEsUUFDM0UsRUFBRSxLQUFLLFlBQVksT0FBTyxXQUFXO0FBQUEsUUFDckMsRUFBRSxLQUFLLGVBQWUsT0FBTyxjQUFjO0FBQUEsUUFDM0MsRUFBRSxLQUFLLFlBQVksT0FBTyxnQkFBZ0I7QUFBQSxRQUMxQyxFQUFFLEtBQUssY0FBYyxPQUFPLGFBQWE7QUFBQSxNQUMzQztBQUVBLFlBQU0sV0FBMEM7QUFBQSxRQUM5QyxVQUFVO0FBQUEsUUFDVixhQUFhO0FBQUEsUUFDYixVQUFVO0FBQUEsUUFDVixZQUFZO0FBQUEsTUFDZDtBQUNBLFVBQUksZUFBOEI7QUFFbEMsWUFBTSxTQUFTLE1BQU07QUFDbkIsY0FBTSxZQUFZLElBQUksSUFBSSxPQUFPLE9BQU8sUUFBUSxFQUFFLE9BQU8sT0FBTyxDQUFhO0FBQzdFLGVBQU8sWUFBWTtBQUFBLGlDQUNRLEtBQUssTUFBTTtBQUFBLHFDQUNQLEtBQUssVUFBVTtBQUFBO0FBQUE7QUFBQSxZQUd4QyxLQUFLLE1BQ0osSUFBSSxDQUFDLFNBQVM7QUFDYixnQkFBTSxTQUFTLFVBQVUsSUFBSSxJQUFJO0FBQ2pDLGdCQUFNLFFBQVEsaUJBQWlCO0FBQy9CLGlCQUFPLDBDQUEwQyxRQUFRLGFBQWEsRUFBRSxJQUFJLFNBQVMsU0FBUyxFQUFFLGdCQUFnQixJQUFJLEtBQUssSUFBSTtBQUFBLFFBQy9ILENBQUMsRUFDQSxLQUFLLEVBQUUsQ0FBQztBQUFBO0FBQUE7QUFBQSxZQUdULE1BQ0MsSUFBSSxDQUFDLE1BQU07QUFDVixnQkFBTSxNQUFNLFNBQVMsRUFBRSxHQUFHO0FBQzFCLGlCQUFPO0FBQUEsMERBQ3FDLE1BQU0sV0FBVyxFQUFFLGdCQUFnQixFQUFFLEdBQUc7QUFBQSxtREFDL0MsRUFBRSxLQUFLO0FBQUEsaURBQ1QsT0FBTyxjQUFjO0FBQUE7QUFBQTtBQUFBLFFBRzFELENBQUMsRUFDQSxLQUFLLEVBQUUsQ0FBQztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQVFmLGVBQU8saUJBQW9DLFlBQVksRUFBRSxRQUFRLENBQUMsUUFBUTtBQUN4RSxjQUFJLGlCQUFpQixTQUFTLE1BQU07QUFDbEMsZ0JBQUksU0FBUyxFQUFHO0FBQ2hCLGlCQUFLLFVBQVUsWUFBWTtBQUMzQixrQkFBTSxPQUFPLElBQUksUUFBUSxRQUFRO0FBQ2pDLDJCQUFlLGlCQUFpQixPQUFPLE9BQU87QUFDOUMsbUJBQU87QUFBQSxVQUNULENBQUM7QUFBQSxRQUNILENBQUM7QUFFRCxlQUFPLGlCQUFvQyxhQUFhLEVBQUUsUUFBUSxDQUFDLFFBQVE7QUFDekUsY0FBSSxpQkFBaUIsU0FBUyxNQUFNO0FBQ2xDLGdCQUFJLFNBQVMsRUFBRztBQUNoQixpQkFBSyxVQUFVLFlBQVk7QUFDM0Isa0JBQU0sVUFBVSxJQUFJLFFBQVEsUUFBUTtBQUNwQyxnQkFBSSxjQUFjO0FBQ2hCLHFCQUFPLEtBQUssUUFBUSxFQUFFLFFBQVEsQ0FBQyxNQUFNO0FBQ25DLG9CQUFJLFNBQVMsQ0FBQyxNQUFNLGFBQWMsVUFBUyxDQUFDLElBQUk7QUFBQSxjQUNsRCxDQUFDO0FBQ0QsdUJBQVMsT0FBTyxJQUFJO0FBQ3BCLDZCQUFlO0FBQ2YscUJBQU87QUFBQSxZQUNULFdBQVcsU0FBUyxPQUFPLEdBQUc7QUFDNUIsdUJBQVMsT0FBTyxJQUFJO0FBQ3BCLHFCQUFPO0FBQUEsWUFDVDtBQUFBLFVBQ0YsQ0FBQztBQUFBLFFBQ0gsQ0FBQztBQUVELGVBQU8sY0FBYyxjQUFjLEdBQUcsaUJBQWlCLFNBQVMsTUFBTTtBQUNwRSxjQUFJLFNBQVMsRUFBRztBQUNoQixlQUFLLFVBQVUsWUFBWTtBQUMzQixpQkFBTyxLQUFLLFFBQVEsRUFBRSxRQUFRLENBQUMsTUFBTyxTQUFTLENBQUMsSUFBSSxJQUFLO0FBQ3pELHlCQUFlO0FBQ2YsaUJBQU87QUFBQSxRQUNULENBQUM7QUFFRCxlQUFPLGNBQWMsY0FBYyxHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDcEUsY0FBSSxTQUFTLEVBQUc7QUFDaEIsZ0JBQU0sS0FDSixTQUFTLGFBQWEsS0FBSyxRQUFRLFlBQ25DLFNBQVMsZ0JBQWdCLEtBQUssUUFBUSxlQUN0QyxTQUFTLGFBQWEsS0FBSyxRQUFRLFlBQ25DLFNBQVMsZUFBZSxLQUFLLFFBQVE7QUFDdkMsY0FBSSxJQUFJO0FBQ04sc0JBQVU7QUFBQSxVQUNaLE9BQU87QUFDTCxzQkFBVTtBQUFBLFVBQ1o7QUFBQSxRQUNGLENBQUM7QUFBQSxNQUNIO0FBRUEsYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUVRLGtCQUFrQixNQUF3QjtBQUNoRCxZQUFNLFFBQWtCLENBQUM7QUFDekIsVUFBSSxJQUFJO0FBQ1IsZUFBUyxJQUFJLEdBQUcsSUFBSSxLQUFLLE1BQU0sS0FBSztBQUNsQyxjQUFNO0FBQUEsVUFDSixZQUFZLENBQUM7QUFBQSxvQkFDRCxJQUFJLENBQUM7QUFBQSxRQUNuQjtBQUNBLGFBQUs7QUFBQSxNQUNQO0FBQ0EsZUFBUyxJQUFJLEdBQUcsSUFBSSxLQUFLLE1BQU0sS0FBSztBQUNsQyxjQUFNO0FBQUEsVUFDSixZQUFZLENBQUM7QUFBQSxvQkFDRCxJQUFJLENBQUM7QUFBQSxRQUNuQjtBQUNBLGFBQUs7QUFBQSxNQUNQO0FBQ0EsWUFBTSxhQUFhLEtBQUssSUFBSSxJQUFJLElBQUk7QUFDcEMsVUFBSSxNQUFNO0FBQ1YsWUFBTSxXQUFXLENBQUMsUUFBaUI7QUFDakMsY0FBTSxNQUFNLEtBQUssTUFBTSxNQUFNLENBQUM7QUFDOUIsY0FBTSxNQUFNLE1BQU07QUFDbEIsY0FBTSxLQUFLLGFBQWEsTUFBTTtBQUM5QixjQUFNLEtBQUssSUFBSSxNQUFNO0FBQ3JCLGNBQU0sT0FBTyxNQUFNLFlBQVk7QUFDL0IsY0FBTSxTQUFTLE1BQU0sWUFBWTtBQUNqQyxjQUFNLFFBQVEsTUFBTSxPQUFPO0FBQzNCLGNBQU07QUFBQSxVQUNKLFlBQVksRUFBRSxRQUFRLEVBQUUsMkNBQTJDLElBQUksYUFBYSxNQUFNO0FBQUEsb0JBQzlFLEtBQUssQ0FBQyxRQUFRLEtBQUssRUFBRSxnQ0FBZ0MsTUFBTSxZQUFZLE1BQU0sd0RBQXdELEtBQUs7QUFBQSxRQUN4SjtBQUNBO0FBQUEsTUFDRjtBQUNBLGVBQVMsSUFBSSxHQUFHLElBQUksS0FBSyxRQUFRLElBQUssVUFBUyxJQUFJO0FBQ25ELGVBQVMsSUFBSSxHQUFHLElBQUksS0FBSyxRQUFRLElBQUssVUFBUyxLQUFLO0FBQ3BELGFBQU8sTUFBTSxLQUFLLEVBQUU7QUFBQSxJQUN0QjtBQUFBLElBRVEscUJBQ04sUUFDQSxNQUNBLFdBQ0EsV0FDQSxVQUNNO0FBQ04sVUFBSSxhQUE0QjtBQUVoQyxZQUFNLFNBQVMsTUFBTTtBQUNuQixlQUFPLFlBQVk7QUFBQSxpQ0FDUSxLQUFLLE1BQU07QUFBQSxxQ0FDUCxLQUFLLFFBQVE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxZQU90QyxLQUFLLFFBQ0o7QUFBQSxVQUNDLENBQUMsUUFBUTtBQUFBLDhEQUN1QyxlQUFlLElBQUksS0FBSyxhQUFhLEVBQUUsZUFBZSxJQUFJLEVBQUU7QUFBQSxpREFDekUsSUFBSSxLQUFLO0FBQUEsNkVBQ21CLElBQUksS0FBSztBQUFBO0FBQUE7QUFBQTtBQUFBLG1EQUluQyxLQUFLLGtCQUFrQixJQUFJLElBQUksQ0FBQztBQUFBLHFEQUM5QixLQUFLLGtCQUFrQixJQUFJLEtBQUssQ0FBQztBQUFBO0FBQUE7QUFBQTtBQUFBLFFBSTFFLEVBQ0MsS0FBSyxFQUFFLENBQUM7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBT2YsZUFBTyxpQkFBb0MsbUJBQW1CLEVBQUUsUUFBUSxDQUFDLFFBQVE7QUFDL0UsY0FBSSxpQkFBaUIsU0FBUyxNQUFNO0FBQ2xDLGdCQUFJLFNBQVMsRUFBRztBQUNoQixpQkFBSyxVQUFVLFlBQVk7QUFDM0IseUJBQWEsSUFBSSxRQUFRLE9BQU87QUFDaEMsbUJBQU87QUFBQSxVQUNULENBQUM7QUFBQSxRQUNILENBQUM7QUFFRCxlQUFPLGNBQWMsY0FBYyxHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDcEUsY0FBSSxTQUFTLEVBQUc7QUFDaEIsY0FBSSxlQUFlLEtBQUssaUJBQWlCO0FBQ3ZDLHNCQUFVO0FBQUEsVUFDWixPQUFPO0FBQ0wsc0JBQVU7QUFBQSxVQUNaO0FBQUEsUUFDRixDQUFDO0FBQUEsTUFDSDtBQUVBLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFUSx1QkFDTixRQUNBLE1BQ0EsV0FDQSxXQUNBLFVBQ007QUFDTixhQUFPLFlBQVk7QUFBQSwwQ0FDWSxLQUFLLEtBQUs7QUFBQSxtQ0FDVixLQUFLLFFBQVE7QUFBQTtBQUFBLDJEQUVXLEtBQUssUUFBUTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsVUFLOUQsS0FBSyxhQUNKLElBQUksQ0FBQyxRQUFRLHFEQUFxRCxHQUFHLEtBQUssS0FBSyxRQUFRLE1BQU0sR0FBRyxXQUFXLEVBQzNHLEtBQUssRUFBRSxDQUFDO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQU9mLFlBQU0sVUFBVSxPQUFPLGNBQWMsZ0JBQWdCO0FBQ3JELGFBQU8sV0FBVyxNQUFNLFNBQVMsTUFBTSxHQUFHLEVBQUU7QUFFNUMsYUFBTyxpQkFBb0MsWUFBWSxFQUFFLFFBQVEsQ0FBQyxRQUFRO0FBQ3hFLFlBQUksaUJBQWlCLFNBQVMsTUFBTTtBQUNsQyxjQUFJLFNBQVMsRUFBRztBQUNoQixlQUFLLFVBQVUsWUFBWTtBQUMzQixrQkFBUSxRQUFRLElBQUksUUFBUSxPQUFPO0FBQ25DLGlCQUFPLGlCQUFpQixZQUFZLEVBQUUsUUFBUSxDQUFDLE1BQU0sRUFBRSxVQUFVLE9BQU8sVUFBVSxDQUFDO0FBQ25GLGNBQUksVUFBVSxJQUFJLFVBQVU7QUFBQSxRQUM5QixDQUFDO0FBQUEsTUFDSCxDQUFDO0FBRUQsWUFBTSxTQUFTLE1BQU07QUFDbkIsWUFBSSxTQUFTLEVBQUc7QUFDaEIsY0FBTSxNQUFNLFFBQVEsTUFBTSxLQUFLO0FBQy9CLGNBQU0sU0FBUyxPQUFPLEdBQUc7QUFDekIsWUFBSSxRQUFRLE1BQU0sT0FBTyxTQUFTLE1BQU0sS0FBSyxXQUFXLEtBQUssUUFBUTtBQUNuRSxrQkFBUSxXQUFXO0FBQ25CLG9CQUFVO0FBQUEsUUFDWixPQUFPO0FBQ0wsb0JBQVU7QUFBQSxRQUNaO0FBQUEsTUFDRjtBQUVBLGFBQU8sY0FBYyxnQkFBZ0IsR0FBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQ3hFLGNBQVEsaUJBQWlCLFdBQVcsQ0FBQyxNQUFNO0FBQ3pDLFlBQUksRUFBRSxRQUFRLFNBQVM7QUFDckIsWUFBRSxlQUFlO0FBQ2pCLGlCQUFPO0FBQUEsUUFDVDtBQUFBLE1BQ0YsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVRLHVCQUNOLFFBQ0EsTUFDQSxXQUNBLFdBQ0EsVUFDTTtBQUNOLFVBQUksZUFBOEI7QUFDbEMsVUFBSSxjQUE2QjtBQUVqQyxZQUFNLFNBQVMsTUFBTTtBQUNuQixlQUFPLFlBQVk7QUFBQSxpQ0FDUSxLQUFLLFdBQVcsMkJBQTJCLEtBQUssUUFBUTtBQUFBO0FBQUE7QUFBQSxZQUc3RSxLQUFLLE1BQ0o7QUFBQSxVQUNDLENBQUMsTUFBTTtBQUFBLHVEQUNrQyxpQkFBaUIsRUFBRSxhQUFhLGFBQWEsRUFBRSxnQkFBZ0IsRUFBRSxVQUFVO0FBQUEseUNBQ3pGLEVBQUUsS0FBSztBQUFBLDBDQUNOLEVBQUUsSUFBSTtBQUFBO0FBQUE7QUFBQSxRQUdwQyxFQUNDLEtBQUssRUFBRSxDQUFDO0FBQUE7QUFBQTtBQUFBO0FBQUEsWUFJVCxLQUFLLGFBQ0o7QUFBQSxVQUNDLENBQUMsUUFBUTtBQUFBLHNEQUMrQixnQkFBZ0IsSUFBSSxLQUFLLGFBQWEsRUFBRSxlQUFlLElBQUksRUFBRTtBQUFBLGtCQUNqRyxJQUFJLElBQUk7QUFBQTtBQUFBO0FBQUEsUUFHZCxFQUNDLEtBQUssRUFBRSxDQUFDO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQU9mLGVBQU8saUJBQW9DLFlBQVksRUFBRSxRQUFRLENBQUMsUUFBUTtBQUN4RSxjQUFJLGlCQUFpQixTQUFTLE1BQU07QUFDbEMsZ0JBQUksU0FBUyxFQUFHO0FBQ2hCLGlCQUFLLFVBQVUsWUFBWTtBQUMzQiwyQkFBZSxPQUFPLElBQUksUUFBUSxJQUFJO0FBQ3RDLG1CQUFPO0FBQUEsVUFDVCxDQUFDO0FBQUEsUUFDSCxDQUFDO0FBRUQsZUFBTyxpQkFBb0MsV0FBVyxFQUFFLFFBQVEsQ0FBQyxRQUFRO0FBQ3ZFLGNBQUksaUJBQWlCLFNBQVMsTUFBTTtBQUNsQyxnQkFBSSxTQUFTLEVBQUc7QUFDaEIsaUJBQUssVUFBVSxZQUFZO0FBQzNCLDBCQUFjLElBQUksUUFBUSxPQUFPO0FBQ2pDLG1CQUFPO0FBQUEsVUFDVCxDQUFDO0FBQUEsUUFDSCxDQUFDO0FBRUQsZUFBTyxjQUFjLGdCQUFnQixHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDdEUsY0FBSSxTQUFTLEVBQUc7QUFDaEIsY0FBSSxpQkFBaUIsS0FBSyxtQkFBbUIsZ0JBQWdCLEtBQUssc0JBQXNCO0FBQ3RGLHNCQUFVO0FBQUEsVUFDWixPQUFPO0FBQ0wsc0JBQVU7QUFBQSxVQUNaO0FBQUEsUUFDRixDQUFDO0FBQUEsTUFDSDtBQUVBLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFUSxvQkFBb0IsTUFBdUM7QUFDakUsWUFBTSxPQUFPO0FBQ2IsWUFBTSxRQUFRO0FBQ2QsWUFBTSxRQUFRO0FBQ2QsWUFBTSxPQUFPLEtBQUssTUFBTSxLQUFLO0FBQzdCLFlBQU0sTUFBTSxDQUFDLFFBQWdCLFFBQVMsTUFBTSxLQUFLLE9BQU8sUUFBUyxRQUFRLE9BQU87QUFFaEYsWUFBTSxRQUFrQixDQUFDO0FBQ3pCLGVBQVMsSUFBSSxLQUFLLEtBQUssS0FBSyxLQUFLLEtBQUssS0FBSztBQUN6QyxjQUFNLEtBQUssSUFBSSxDQUFDO0FBQ2hCLGNBQU0sS0FBSztBQUFBLG9CQUNHLEVBQUUsU0FBUyxRQUFRLENBQUMsU0FBUyxFQUFFLFNBQVMsUUFBUSxDQUFDO0FBQUEsbUJBQ2xELEVBQUUsUUFBUSxRQUFRLEVBQUUsMkZBQTJGLENBQUM7QUFBQSxPQUM1SDtBQUFBLE1BQ0g7QUFFQSxZQUFNLEtBQUssSUFBSSxLQUFLLFFBQVE7QUFDNUIsWUFBTSxTQUFTLEtBQUssY0FBYyxVQUFVLFFBQVEsS0FBSztBQUN6RCxZQUFNLFlBQ0osS0FBSyxjQUFjLFVBQ2Ysb0JBQW9CLFFBQVEsQ0FBQyxJQUFJLEtBQUssSUFBSSxRQUFRLEVBQUUsSUFBSSxRQUFRLENBQUMsSUFBSSxRQUFRLEVBQUUsSUFBSSxRQUFRLENBQUMsdUJBQzVGLHNCQUFzQixLQUFLLE9BQU8sUUFBUSxDQUFDLE9BQU8sUUFBUSxDQUFDO0FBRWpFLFlBQU0sWUFBWSxLQUFLLGVBQ25CLGVBQWUsRUFBRSxTQUFTLEtBQUssaUVBQy9CLGVBQWUsRUFBRSxTQUFTLEtBQUs7QUFFbkMsYUFBTztBQUFBLDBCQUNlLEtBQUs7QUFBQSw0QkFDSCxLQUFLLFNBQVMsUUFBUSxFQUFFLFNBQVMsS0FBSztBQUFBLFVBQ3hELE1BQU0sS0FBSyxFQUFFLENBQUM7QUFBQSxvQkFDSixFQUFFLFNBQVMsS0FBSyxTQUFTLE1BQU0sU0FBUyxLQUFLO0FBQUEsVUFDdkQsU0FBUztBQUFBLFVBQ1QsU0FBUztBQUFBO0FBQUE7QUFBQSxJQUdqQjtBQUFBLElBRVEsMEJBQ04sUUFDQSxNQUNBLFdBQ0EsV0FDQSxVQUNNO0FBQ04sVUFBSSxhQUE0QjtBQUVoQyxZQUFNLFNBQVMsTUFBTTtBQUNuQixlQUFPLFlBQVk7QUFBQTtBQUFBO0FBQUEsWUFHYixLQUFLLG9CQUFvQixJQUFJLENBQUM7QUFBQTtBQUFBO0FBQUEsWUFHOUIsS0FBSyxRQUNKO0FBQUEsVUFDQyxDQUFDLFFBQ0MsNENBQTRDLGVBQWUsSUFBSSxLQUFLLGFBQWEsRUFBRSxlQUFlLElBQUksRUFBRSxLQUFLLElBQUksSUFBSTtBQUFBLFFBQ3pILEVBQ0MsS0FBSyxFQUFFLENBQUM7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBT2YsZUFBTyxpQkFBb0MsY0FBYyxFQUFFLFFBQVEsQ0FBQyxRQUFRO0FBQzFFLGNBQUksaUJBQWlCLFNBQVMsTUFBTTtBQUNsQyxnQkFBSSxTQUFTLEVBQUc7QUFDaEIsaUJBQUssVUFBVSxZQUFZO0FBQzNCLHlCQUFhLElBQUksUUFBUSxPQUFPO0FBQ2hDLG1CQUFPO0FBQUEsVUFDVCxDQUFDO0FBQUEsUUFDSCxDQUFDO0FBRUQsZUFBTyxjQUFjLFdBQVcsR0FBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQ2pFLGNBQUksU0FBUyxFQUFHO0FBQ2hCLGNBQUksZUFBZSxLQUFLLGlCQUFpQjtBQUN2QyxzQkFBVTtBQUFBLFVBQ1osT0FBTztBQUNMLHNCQUFVO0FBQUEsVUFDWjtBQUFBLFFBQ0YsQ0FBQztBQUFBLE1BQ0g7QUFFQSxhQUFPO0FBQUEsSUFDVDtBQUFBLElBRVEsMkJBQ04sUUFDQSxNQUNBLFdBQ0EsV0FDQSxVQUNNO0FBQ04sWUFBTSxXQUFXLG9CQUFJLElBQVk7QUFFakMsWUFBTSxTQUFTLE1BQU07QUFDbkIsZUFBTyxZQUFZO0FBQUEsaUNBQ1EsS0FBSyxNQUFNO0FBQUEscUNBQ1AsS0FBSyxVQUFVO0FBQUE7QUFBQSxZQUV4QyxLQUFLLFdBQ0osSUFBSSxDQUFDLFFBQVE7QUFDWixnQkFBTSxVQUFVLFNBQVMsSUFBSSxHQUFHO0FBQ2hDLGlCQUFPO0FBQUEsMkRBQ3NDLFVBQVUsWUFBWSxFQUFFLGVBQWUsR0FBRztBQUFBLCtDQUN0RCxVQUFVLFdBQU0sUUFBRztBQUFBLDZDQUNyQixHQUFHO0FBQUE7QUFBQTtBQUFBLFFBR3BDLENBQUMsRUFDQSxLQUFLLEVBQUUsQ0FBQztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFPZixlQUFPLGlCQUFvQyxjQUFjLEVBQUUsUUFBUSxDQUFDLFFBQVE7QUFDMUUsY0FBSSxpQkFBaUIsU0FBUyxNQUFNO0FBQ2xDLGdCQUFJLFNBQVMsRUFBRztBQUNoQixpQkFBSyxVQUFVLFlBQVk7QUFDM0Isa0JBQU0sTUFBTSxPQUFPLElBQUksUUFBUSxHQUFHO0FBQ2xDLGdCQUFJLFNBQVMsSUFBSSxHQUFHLEVBQUcsVUFBUyxPQUFPLEdBQUc7QUFBQSxnQkFDckMsVUFBUyxJQUFJLEdBQUc7QUFDckIsbUJBQU87QUFBQSxVQUNULENBQUM7QUFBQSxRQUNILENBQUM7QUFFRCxlQUFPLGNBQWMsZUFBZSxHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDckUsY0FBSSxTQUFTLEVBQUc7QUFDaEIsZ0JBQU0sU0FBUyxNQUFNLEtBQUssUUFBUSxFQUFFLEtBQUssQ0FBQyxHQUFHLE1BQU0sSUFBSSxDQUFDO0FBQ3hELGdCQUFNLFdBQVcsQ0FBQyxHQUFHLEtBQUssYUFBYSxFQUFFLEtBQUssQ0FBQyxHQUFHLE1BQU0sSUFBSSxDQUFDO0FBQzdELGdCQUFNLFFBQ0osT0FBTyxXQUFXLFNBQVMsVUFBVSxPQUFPLE1BQU0sQ0FBQyxHQUFHLE1BQU0sTUFBTSxTQUFTLENBQUMsQ0FBQztBQUMvRSxjQUFJLE9BQU87QUFDVCxzQkFBVTtBQUFBLFVBQ1osT0FBTztBQUNMLHNCQUFVO0FBQUEsVUFDWjtBQUFBLFFBQ0YsQ0FBQztBQUFBLE1BQ0g7QUFFQSxhQUFPO0FBQUEsSUFDVDtBQUFBLElBRU8sa0JBQ0wsWUFDQSxVQUNNO0FBQ04sWUFBTSxhQUFhLE1BQU0sS0FBSyxTQUFTLE9BQU8sQ0FBQyxFQUFFLE9BQU8sQ0FBQyxNQUFNLEVBQUUsU0FBUyxFQUFFO0FBQzVFLFlBQU0sY0FBYyxNQUFNLEtBQUssU0FBUyxPQUFPLENBQUMsRUFBRSxPQUFPLENBQUMsTUFBTSxFQUFFLGFBQWEsRUFBRTtBQUVqRixZQUFNLFdBQVcsV0FDZCxJQUFJLENBQUMsT0FBTztBQUNYLGNBQU0sSUFBSSxTQUFTLElBQUksR0FBRyxFQUFFO0FBQzVCLGNBQU0sU0FBUyxRQUFRLEdBQUcsTUFBTTtBQUNoQyxjQUFNLFFBQVEsUUFBUSxHQUFHLFNBQVM7QUFDbEMsY0FBTSxRQUFRLEdBQUcsd0JBQXdCO0FBQ3pDLGNBQU0sU0FBUyxHQUFHLFVBQVU7QUFDNUIsZUFBTztBQUFBLCtCQUNnQixTQUFTLFdBQVcsRUFBRTtBQUFBO0FBQUEsMkNBRVYsR0FBRyxFQUFFO0FBQUE7QUFBQSw0Q0FFSixHQUFHLFVBQVU7QUFBQSwyQ0FDZCxHQUFHLE1BQU0sV0FBTSxTQUFTLGFBQWEsR0FBRyxLQUFLLElBQUksTUFBTSxPQUFPO0FBQUE7QUFBQTtBQUFBO0FBQUEsNkRBSTVDLFNBQVMsR0FBRyxjQUFjLFNBQVM7QUFBQSxrQkFDOUUsU0FBUyxTQUFTLEdBQUcsUUFBUSxLQUFLLFFBQVE7QUFBQTtBQUFBLGtEQUVWLFFBQVEsK0JBQStCLGtEQUFrRDtBQUFBLGtCQUN6SCxRQUFRLDBGQUEwRixRQUFHO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxNQUtqSCxDQUFDLEVBQ0EsS0FBSyxFQUFFO0FBRVYsV0FBSztBQUFBLFFBQ0g7QUFBQSxRQUNBO0FBQUE7QUFBQTtBQUFBO0FBQUEsMkRBSXFELFVBQVUsbUJBQWMsV0FBVztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsK0JBSy9ELFFBQVE7QUFBQTtBQUFBLFFBRWpDO0FBQUEsTUFDRjtBQUVBLFdBQUssU0FBUyxjQUFjLGtCQUFrQixHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDL0UsYUFBSyxVQUFVLFlBQVk7QUFDM0IsYUFBSyxXQUFXO0FBQUEsTUFDbEIsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVPLGdCQUNMLFlBQ0EsVUFDTTtBQUNOLFdBQUssZUFBZTtBQUNwQixVQUFJLFVBQVU7QUFDZCxZQUFNLGNBQWMsTUFBTSxLQUFLLFNBQVMsT0FBTyxDQUFDLEVBQUUsT0FBTyxDQUFDLE1BQU0sRUFBRSxNQUFNLEVBQUU7QUFFMUUsWUFBTSxVQUFVLE1BQU07QUFBQSxRQUNwQixJQUFJO0FBQUEsVUFDRixXQUNHLElBQUksQ0FBQyxNQUFNLEVBQUUsU0FBUyxZQUFZLENBQUMsRUFDbkMsT0FBTyxDQUFDLE9BQU8sUUFBUSxLQUFLLEVBQUUsQ0FBQyxFQUMvQixPQUFPLENBQUMsS0FBSyxLQUFLLEtBQUssR0FBRyxDQUFDO0FBQUEsUUFDaEM7QUFBQSxNQUNGLEVBQUUsTUFBTSxHQUFHLENBQUM7QUFFWixZQUFNLE9BQU8sQ0FBQyxLQUFLLEtBQUssS0FBSyxLQUFLLEtBQUssS0FBSyxLQUFLLEtBQUssS0FBSyxLQUFLLEdBQUcsT0FBTztBQUUxRSxZQUFNLGVBQWUsQ0FBQyxjQUFjLElBQUksUUFBUSxVQUFVO0FBQ3hELGNBQU0sWUFBWSxDQUFDLEdBQUcsR0FBRyxHQUFHLEdBQUcsR0FBRyxDQUFDLEVBQ2hDO0FBQUEsVUFDQyxDQUFDLE1BQ0Msd0JBQXdCLEtBQUssYUFBYSxDQUFDLElBQUksV0FBVyxFQUFFLElBQUksVUFBVSxZQUFZLEVBQUUsS0FDdEYsS0FBSyxhQUFhLENBQUMsS0FBSyxHQUMxQjtBQUFBLFFBQ0osRUFDQyxLQUFLLEVBQUU7QUFFVixjQUFNLFlBQVksV0FDZixJQUFJLENBQUMsT0FBTztBQUNYLGdCQUFNLElBQUksU0FBUyxJQUFJLEdBQUcsRUFBRTtBQUM1QixpQkFBTztBQUFBLHNEQUNxQyxHQUFHLFNBQVMsR0FBRyxjQUFjLFNBQVMsV0FBVyxHQUFHLFNBQVMsWUFBWSxTQUFTO0FBQUEsaUJBQ3ZILEdBQUcsRUFBRSxhQUFhLEdBQUcsU0FBUyxHQUFHLFdBQVcsR0FBRztBQUFBO0FBQUE7QUFBQSxRQUd4RCxDQUFDLEVBQ0EsS0FBSyxFQUFFO0FBRVYsYUFBSztBQUFBLFVBQ0g7QUFBQSxVQUNBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSx3Q0FRZ0MsU0FBUztBQUFBLFlBRXJDLGNBQWMsSUFDVixtQ0FBbUMsV0FBVywyR0FDOUMsMEdBQ047QUFBQSxrQ0FDd0IsVUFBVSxZQUFZLEVBQUUsS0FBSyxTQUFTO0FBQUE7QUFBQSxjQUUxRCxLQUNDLElBQUksQ0FBQyxNQUFNLGtEQUFrRCxDQUFDLEtBQUssVUFBVSxhQUFhLEVBQUUsSUFBSSxDQUFDLFdBQVcsRUFDNUcsS0FBSyxFQUFFLENBQUM7QUFBQTtBQUFBO0FBQUEsd0VBR2lELFVBQVUsYUFBYSxFQUFFO0FBQUEsdUVBQzFCLFVBQVUsYUFBYSxFQUFFO0FBQUEsdUVBQ3pCLFVBQVUsYUFBYSxFQUFFLElBQ2xGLFVBQVUsaUJBQWlCLGFBQzdCO0FBQUE7QUFBQSxzQ0FFMEIsY0FBZSxRQUFRLFFBQVEsT0FBUSxRQUFRLHNCQUFzQixXQUFXO0FBQUE7QUFBQSxVQUU5RztBQUFBLFFBQ0Y7QUFFQSxhQUFLLFNBQVMsY0FBYyxrQkFBa0IsR0FBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQy9FLGNBQUksUUFBUztBQUNiLGVBQUssVUFBVSxZQUFZO0FBQzNCLGVBQUssV0FBVztBQUFBLFFBQ2xCLENBQUM7QUFFRCxhQUFLLFNBQVMsaUJBQW9DLFNBQVMsRUFBRSxRQUFRLENBQUMsUUFBUTtBQUM1RSxjQUFJLGlCQUFpQixTQUFTLE1BQU07QUFDbEMsZ0JBQUksUUFBUztBQUNiLGtCQUFNLElBQUksSUFBSSxRQUFRLE9BQU87QUFDN0IsZ0JBQUksS0FBSyxhQUFhLFNBQVMsR0FBRztBQUNoQyxtQkFBSyxnQkFBZ0I7QUFDckIsbUJBQUssVUFBVSxpQkFBaUI7QUFDaEMsMkJBQWE7QUFBQSxZQUNmO0FBQUEsVUFDRixDQUFDO0FBQUEsUUFDSCxDQUFDO0FBRUQsYUFBSyxTQUFTLGNBQWMsV0FBVyxHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDeEUsY0FBSSxRQUFTO0FBQ2IsZUFBSyxVQUFVLFlBQVk7QUFDM0IsZUFBSyxlQUFlO0FBQ3BCLHVCQUFhO0FBQUEsUUFDZixDQUFDO0FBRUQsYUFBSyxTQUFTLGNBQWMsVUFBVSxHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDdkUsY0FBSSxRQUFTO0FBQ2IsZUFBSyxVQUFVLFlBQVk7QUFDM0IsZUFBSyxlQUFlLEtBQUssYUFBYSxNQUFNLEdBQUcsRUFBRTtBQUNqRCx1QkFBYTtBQUFBLFFBQ2YsQ0FBQztBQUVELGNBQU0sZ0JBQWdCLE1BQU07QUFDMUIsY0FBSSxRQUFTO0FBQ2IsY0FBSSxLQUFLLGFBQWEsU0FBUyxHQUFHO0FBQ2hDLHlCQUFhLDJDQUEyQyxJQUFJO0FBQzVEO0FBQUEsVUFDRjtBQUNBLGdCQUFNLEtBQUssS0FBSyxVQUFVLGVBQWUsS0FBSyxZQUFZO0FBQzFELGNBQUksSUFBSTtBQUNOLHNCQUFVO0FBQ1YsaUJBQUsscUJBQXFCLEVBQUU7QUFDNUIseUJBQWEsbURBQTRDLEtBQUs7QUFBQSxVQUNoRSxPQUFPO0FBQ0wsaUJBQUssd0JBQXdCO0FBQzdCLHlCQUFhLDBEQUEwRCxJQUFJO0FBQUEsVUFDN0U7QUFBQSxRQUNGO0FBRUEsYUFBSyxTQUFTLGNBQWMsWUFBWSxHQUFHLGlCQUFpQixTQUFTLGFBQWE7QUFFbEYsYUFBSyxtQkFBbUIsQ0FBQyxNQUFxQjtBQUM1QyxjQUFJLEtBQUssb0JBQW9CLFlBQVksUUFBUztBQUNsRCxjQUFJLGdCQUFnQixLQUFLLEVBQUUsR0FBRyxHQUFHO0FBQy9CLGdCQUFJLEtBQUssYUFBYSxTQUFTLEdBQUc7QUFDaEMsbUJBQUssZ0JBQWdCLEVBQUUsSUFBSSxZQUFZO0FBQ3ZDLG1CQUFLLFVBQVUsaUJBQWlCO0FBQ2hDLDJCQUFhO0FBQUEsWUFDZjtBQUFBLFVBQ0YsV0FBVyxFQUFFLFFBQVEsYUFBYTtBQUNoQyxpQkFBSyxlQUFlLEtBQUssYUFBYSxNQUFNLEdBQUcsRUFBRTtBQUNqRCx5QkFBYTtBQUFBLFVBQ2YsV0FBVyxFQUFFLFFBQVEsU0FBUztBQUM1QiwwQkFBYztBQUFBLFVBQ2hCO0FBQUEsUUFDRjtBQUNBLGVBQU8saUJBQWlCLFdBQVcsS0FBSyxnQkFBZ0I7QUFBQSxNQUMxRDtBQUVBLG1CQUFhO0FBQUEsSUFDZjtBQUFBLElBRU8saUJBQ0wsZUFDQSxlQUNBLFlBQ0EsYUFDQSxRQUNNO0FBQ04sWUFBTSxVQUFVLEtBQUssSUFBSSxHQUFHLGdCQUFnQixhQUFhO0FBQ3pELFlBQU0sTUFBTSxDQUFDLE1BQWMsR0FBRyxLQUFLLE1BQU0sSUFBSSxFQUFFLENBQUMsSUFBSSxPQUFPLEtBQUssTUFBTSxJQUFJLEVBQUUsQ0FBQyxFQUFFLFNBQVMsR0FBRyxHQUFHLENBQUM7QUFFL0YsWUFBTSxZQUFZLE1BQU07QUFBQSxRQUFLLEVBQUUsUUFBUSxFQUFFO0FBQUEsUUFBRyxDQUFDLEdBQUcsTUFDOUMsSUFBSSxhQUNBLGdGQUNBO0FBQUEsTUFDTixFQUFFLEtBQUssRUFBRTtBQUVULFdBQUsscUJBQXFCLEVBQUU7QUFFNUIsV0FBSztBQUFBLFFBQ0g7QUFBQSxRQUNBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLHlDQU1tQyxTQUFTO0FBQUE7QUFBQSxnRUFFYyxJQUFJLE9BQU8sQ0FBQztBQUFBLDhEQUNkLElBQUksYUFBYSxDQUFDO0FBQUEsaUVBQ2YsVUFBVTtBQUFBLGlFQUNWLFdBQVc7QUFBQSw0RUFDQSxLQUFLLElBQUksR0FBRyxPQUFPLFlBQVksQ0FBQztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxRQU10RztBQUFBLE1BQ0Y7QUFFQSxXQUFLLFNBQVMsY0FBYyxpQkFBaUIsR0FBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQzlFLGFBQUssVUFBVSxjQUFjO0FBQUEsTUFDL0IsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVPLGtCQUFrQixhQUFxQixZQUEwQjtBQUN0RSxXQUFLO0FBQUEsUUFDSDtBQUFBLFFBQ0E7QUFBQTtBQUFBO0FBQUE7QUFBQSw4Q0FJd0MsV0FBVywwQkFBMEIsVUFBVTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxRQU12RjtBQUFBLE1BQ0Y7QUFFQSxXQUFLLFNBQVMsY0FBYyxZQUFZLEdBQUcsaUJBQWlCLFNBQVMsTUFBTTtBQUN6RSxhQUFLLFVBQVUsY0FBYztBQUFBLE1BQy9CLENBQUM7QUFBQSxJQUNIO0FBQUEsRUFDRjs7O0FMbjhDQSxNQUFNLHFCQUFxQixLQUFLO0FBRWhDLE1BQU0saUJBQU4sTUFBcUI7QUFBQSxJQUNYO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBLFFBQVEsSUFBSSxhQUFhO0FBQUEsSUFFekIsYUFBb0MsQ0FBQztBQUFBLElBQ3JDLFdBQVcsb0JBQUksSUFBb0M7QUFBQSxJQUNuRCxTQUFzQjtBQUFBLElBQ3RCLGdCQUFnQjtBQUFBLElBQ2hCLHFCQUFxQjtBQUFBLElBQ3JCLGNBQWM7QUFBQSxJQUNkLGVBQWU7QUFBQSxJQUNmLFNBQVM7QUFBQSxJQUNULGFBQWE7QUFBQSxJQUNiLGlCQUFpQjtBQUFBLElBQ2pCLGFBQXlCLEVBQUUsbUJBQW1CLEdBQUcsZ0JBQWdCLEdBQUcsY0FBYyxFQUFFO0FBQUEsSUFFcEYsY0FBYztBQUFBLElBRXRCLE1BQWEsT0FBc0I7QUFFakMscUJBQWUsRUFBRSxLQUFLLENBQUMsUUFBUTtBQUM3QixhQUFLLGFBQWE7QUFBQSxNQUNwQixDQUFDO0FBRUQsVUFBSSxTQUFTLE9BQU8sT0FBTztBQUN6QixjQUFNLFFBQVEsS0FBSztBQUFBLFVBQ2pCLFNBQVMsTUFBTTtBQUFBLFVBQ2YsSUFBSSxRQUFjLENBQUMsTUFBTSxXQUFXLEdBQUcsR0FBRyxDQUFDO0FBQUEsUUFDN0MsQ0FBQztBQUFBLE1BQ0g7QUFFQSxZQUFNLFNBQVMsU0FBUyxlQUFlLFNBQVM7QUFDaEQsWUFBTSxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQ3BELFVBQUksQ0FBQyxVQUFVLENBQUMsVUFBVTtBQUN4QixjQUFNLElBQUksTUFBTSwwQ0FBMEM7QUFBQSxNQUM1RDtBQUVBLFdBQUssWUFBWSxDQUFDO0FBRWxCLFdBQUssS0FBSyxJQUFJLE9BQU8sUUFBUTtBQUFBLFFBQzNCLGFBQWEsTUFBTSxLQUFLLFVBQVU7QUFBQSxRQUNsQyxlQUFlLE1BQU0sS0FBSyxZQUFZO0FBQUEsUUFDdEMsZUFBZSxNQUFNLEtBQUssWUFBWTtBQUFBLFFBQ3RDLGNBQWMsTUFBTSxLQUFLLGtCQUFrQjtBQUFBLFFBQzNDLG9CQUFvQixDQUFDLElBQUksWUFBWSxLQUFLLHVCQUF1QixJQUFJLE9BQU87QUFBQSxRQUM1RSxrQkFBa0IsQ0FBQyxPQUFPLEtBQUssc0JBQXNCLEVBQUU7QUFBQSxRQUN2RCxrQkFBa0IsQ0FBQyxPQUFPLEtBQUssdUJBQXVCLEVBQUU7QUFBQSxRQUN4RCxnQkFBZ0IsQ0FBQyxJQUFJLFlBQVksS0FBSyxtQkFBbUIsSUFBSSxPQUFPO0FBQUEsUUFDcEUsZ0JBQWdCLENBQUMsU0FBUyxLQUFLLG1CQUFtQixJQUFJO0FBQUEsUUFDdEQsYUFBYSxNQUFNLEtBQUssTUFBTSxVQUFVO0FBQUEsUUFDeEMsa0JBQWtCLE1BQU0sS0FBSyxNQUFNLGVBQWU7QUFBQSxNQUNwRCxDQUFDO0FBRUQsV0FBSyxRQUFRLElBQUksZUFBZTtBQUNoQyxXQUFLLE1BQU0sVUFBVSxLQUFLLFlBQVksS0FBSyxVQUFVO0FBQUEsUUFDbkQsbUJBQW1CLENBQUMsT0FBTyxLQUFLLGNBQWMsRUFBRTtBQUFBLFFBQ2hELGNBQWMsTUFBTSxLQUFLLFdBQVc7QUFBQSxRQUNwQyxnQkFBZ0IsTUFBTSxLQUFLLGFBQWE7QUFBQSxRQUN4QyxlQUFlLE1BQU0sS0FBSyxnQkFBZ0I7QUFBQSxRQUMxQyxTQUFTLE1BQU07QUFDYixlQUFLLGFBQWE7QUFDbEIsZ0JBQU0sUUFBUSxLQUFLLE1BQU0sZ0JBQWdCO0FBQ3pDLGVBQUssTUFBTSxnQkFBZ0IsS0FBSyxNQUFNLGVBQWUsR0FBRyxNQUFNLFVBQVU7QUFDeEUsZUFBSyxNQUFNLG1CQUFtQjtBQUFBLFFBQ2hDO0FBQUEsTUFDRixDQUFDO0FBRUQsV0FBSyxhQUFhLElBQUksZUFBQUMsUUFBTyxLQUFLO0FBQUEsUUFDaEMsTUFBTSxlQUFBQSxRQUFPO0FBQUEsUUFDYixRQUFRO0FBQUEsUUFDUixPQUFPLE9BQU87QUFBQSxRQUNkLFFBQVEsT0FBTztBQUFBLFFBQ2YsaUJBQWlCO0FBQUEsUUFDakIsT0FBTztBQUFBLFVBQ0wsTUFBTSxlQUFBQSxRQUFPLE1BQU07QUFBQSxVQUNuQixZQUFZLGVBQUFBLFFBQU8sTUFBTTtBQUFBLFFBQzNCO0FBQUEsUUFDQSxRQUFRO0FBQUEsVUFDTixXQUFXO0FBQUEsVUFDWCxjQUFjO0FBQUEsUUFDaEI7QUFBQSxRQUNBLE9BQU8sQ0FBQyxLQUFLLEtBQUs7QUFBQSxNQUNwQixDQUFDO0FBR0QsV0FBSyxXQUFXLFFBQVEsaUJBQWlCLG9CQUFvQixDQUFDLE1BQU07QUFDbEUsVUFBRSxlQUFlO0FBQUEsTUFDbkIsQ0FBQztBQUVELFdBQUsscUJBQXFCO0FBQzFCLFdBQUssR0FBRyxVQUFVO0FBQ2xCLFdBQUssR0FBRyxVQUFVLEtBQUssZUFBZSxLQUFLLFFBQVE7QUFDbkQsV0FBSyxHQUFHLGtCQUFrQixLQUFLLE1BQU0sUUFBUSxDQUFDO0FBRTlDLFdBQUssY0FBYyxZQUFZLElBQUk7QUFDbkMsNEJBQXNCLENBQUMsT0FBTyxLQUFLLEtBQUssRUFBRSxDQUFDO0FBQUEsSUFDN0M7QUFBQSxJQUVRLFlBQVksWUFBMEI7QUFDNUMsV0FBSyxhQUFhLG9CQUFvQixVQUFVO0FBQ2hELFdBQUssV0FBVyxvQkFBSSxJQUFvQztBQUN4RCxpQkFBVyxNQUFNLEtBQUssWUFBWTtBQUNoQyxhQUFLLFNBQVMsSUFBSSxHQUFHLElBQUk7QUFBQSxVQUN2QixJQUFJLEdBQUc7QUFBQSxVQUNQLFFBQVE7QUFBQSxVQUNSLHNCQUFzQjtBQUFBLFVBQ3RCLFVBQVU7QUFBQSxVQUNWLFdBQVc7QUFBQSxVQUNYLFVBQVUsR0FBRztBQUFBLFVBQ2IsYUFBYTtBQUFBLFVBQ2IsZ0JBQWdCO0FBQUEsVUFDaEIsZUFBZTtBQUFBLFFBQ2pCLENBQUM7QUFBQSxNQUNIO0FBQ0EsV0FBSyxnQkFBZ0I7QUFDckIsV0FBSyxxQkFBcUI7QUFDMUIsV0FBSyxjQUFjO0FBQ25CLFdBQUssZUFBZTtBQUNwQixXQUFLLFNBQVM7QUFBQSxJQUNoQjtBQUFBLElBRVEsZ0JBQXdCO0FBQzlCLGFBQU8sS0FBSyxXQUNULE1BQU0sRUFDTixLQUFLLENBQUMsR0FBRyxNQUFNLEVBQUUsS0FBSyxFQUFFLEVBQUUsRUFDMUIsSUFBSSxDQUFDLE1BQU0sRUFBRSxTQUFTLFlBQVksQ0FBQyxFQUNuQyxLQUFLLEVBQUU7QUFBQSxJQUNaO0FBQUEsSUFFUSxpQkFBeUI7QUFDL0IsVUFBSSxRQUFRO0FBQ1osV0FBSyxTQUFTLFFBQVEsQ0FBQyxNQUFNO0FBQzNCLFlBQUksRUFBRSxPQUFRO0FBQUEsTUFDaEIsQ0FBQztBQUNELGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFUSxnQkFBd0I7QUFDOUIsVUFBSSxRQUFRO0FBQ1osV0FBSyxTQUFTLFFBQVEsQ0FBQyxNQUFNO0FBQzNCLFlBQUksRUFBRSxVQUFXO0FBQUEsTUFDbkIsQ0FBQztBQUNELGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFUSxzQkFBOEI7QUFDcEMsVUFBSSxRQUFRO0FBQ1osV0FBSyxTQUFTLFFBQVEsQ0FBQyxNQUFNO0FBQzNCLFlBQUksRUFBRSxjQUFlO0FBQUEsTUFDdkIsQ0FBQztBQUNELGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFUSxZQUFrQjtBQUN4QixXQUFLLE1BQU0sb0JBQW9CO0FBQy9CLFdBQUssU0FBUztBQUNkLFdBQUssR0FBRyxhQUFhO0FBQ3JCLFdBQUssR0FBRyxtQkFBbUIsS0FBSztBQUNoQyxXQUFLLEdBQUcsVUFBVSxLQUFLLGVBQWUsS0FBSyxRQUFRO0FBQ25ELFdBQUssR0FBRyxrQkFBa0IsS0FBSyxNQUFNLFFBQVEsQ0FBQztBQUM5QyxVQUFJLEtBQUssWUFBWTtBQUNuQixhQUFLLE1BQU0sZUFBZTtBQUMxQixhQUFLLE1BQU0sYUFBYSxLQUFLO0FBQzdCLGFBQUssTUFBTSxlQUFlLE9BQU8sS0FBSztBQUN0QyxjQUFNLFFBQVEsS0FBSyxNQUFNLGdCQUFnQjtBQUN6QyxhQUFLLE1BQU0sZ0JBQWdCLENBQUMsS0FBSyxNQUFNLFFBQVEsS0FBSyxDQUFDLE1BQU0sT0FBTyxNQUFNLFVBQVU7QUFDbEYsYUFBSyxNQUFNLG1CQUFtQjtBQUFBLE1BQ2hDO0FBQ0EsV0FBSyxNQUFNLFVBQVU7QUFDckIsV0FBSyxHQUFHLFVBQVUsNkVBQXdFLFFBQVEsR0FBSTtBQUFBLElBQ3hHO0FBQUEsSUFFUSxjQUFvQjtBQUMxQixXQUFLLE1BQU0sVUFBVTtBQUNyQixXQUFLO0FBQ0wsV0FBSyxZQUFZLEtBQUssY0FBYztBQUNwQyxXQUFLLFNBQVM7QUFDZCxXQUFLLEdBQUcsV0FBVyxJQUFJO0FBQ3ZCLFdBQUssR0FBRyxhQUFhO0FBQ3JCLFdBQUssR0FBRyxtQkFBbUIsS0FBSztBQUNoQyxXQUFLLEdBQUcsVUFBVSxLQUFLLGVBQWUsS0FBSyxRQUFRO0FBQ25ELFVBQUksS0FBSyxZQUFZO0FBQ25CLGFBQUssTUFBTSxlQUFlO0FBQzFCLGFBQUssTUFBTSxVQUFVLEtBQUssWUFBWSxLQUFLLFVBQVU7QUFBQSxVQUNuRCxtQkFBbUIsQ0FBQyxPQUFPLEtBQUssY0FBYyxFQUFFO0FBQUEsVUFDaEQsY0FBYyxNQUFNLEtBQUssV0FBVztBQUFBLFVBQ3BDLGdCQUFnQixNQUFNLEtBQUssYUFBYTtBQUFBLFVBQ3hDLGVBQWUsTUFBTSxLQUFLLGdCQUFnQjtBQUFBLFVBQzFDLFNBQVMsTUFBTTtBQUFBLFVBQUM7QUFBQSxRQUNsQixDQUFDO0FBQ0QsYUFBSyxNQUFNLGFBQWEsS0FBSztBQUM3QixhQUFLLE1BQU0sZUFBZSxPQUFPLEtBQUs7QUFDdEMsY0FBTSxRQUFRLEtBQUssTUFBTSxnQkFBZ0I7QUFDekMsYUFBSyxNQUFNLGdCQUFnQixDQUFDLEtBQUssTUFBTSxRQUFRLEtBQUssQ0FBQyxNQUFNLE9BQU8sTUFBTSxVQUFVO0FBQ2xGLGFBQUssTUFBTSxtQkFBbUI7QUFBQSxNQUNoQztBQUNBLFdBQUssR0FBRyxVQUFVLDRDQUE0QyxRQUFRLElBQUk7QUFBQSxJQUM1RTtBQUFBLElBRVEsY0FBb0I7QUFDMUIsWUFBTSxRQUFRLEtBQUssTUFBTSxXQUFXO0FBQ3BDLFdBQUssR0FBRyxrQkFBa0IsS0FBSztBQUMvQixVQUFJLEtBQUssWUFBWTtBQUNuQixjQUFNLFFBQVEsS0FBSyxNQUFNLGdCQUFnQjtBQUN6QyxhQUFLLE1BQU0sZ0JBQWdCLENBQUMsU0FBUyxDQUFDLE1BQU0sT0FBTyxNQUFNLFVBQVU7QUFBQSxNQUNyRTtBQUFBLElBQ0Y7QUFBQSxJQUVRLGtCQUF3QjtBQUM5QixZQUFNLFFBQVEsS0FBSyxNQUFNLGdCQUFnQjtBQUN6QyxXQUFLLEdBQUcsa0JBQWtCLEtBQUssTUFBTSxRQUFRLENBQUM7QUFDOUMsVUFBSSxLQUFLLFlBQVk7QUFDbkIsYUFBSyxNQUFNLGdCQUFnQixDQUFDLE1BQU0sU0FBUyxDQUFDLEtBQUssTUFBTSxRQUFRLEdBQUcsTUFBTSxVQUFVO0FBQUEsTUFDcEY7QUFDQSxVQUFJLE1BQU0sT0FBTztBQUNmLGFBQUssR0FBRyxVQUFVLDZFQUFpRSxRQUFRLElBQUk7QUFBQSxNQUNqRyxPQUFPO0FBQ0wsYUFBSyxHQUFHLFVBQVUsMEJBQW1CLE1BQU0sS0FBSyxJQUFJLFFBQVEsSUFBSTtBQUFBLE1BQ2xFO0FBQUEsSUFDRjtBQUFBLElBRVEsY0FBYyxJQUF1QjtBQUMzQyxVQUFJLEtBQUssV0FBVyxVQUFXO0FBQy9CLFlBQU0sS0FBSyxLQUFLLFdBQVcsS0FBSyxDQUFDLE1BQU0sRUFBRSxPQUFPLEVBQUU7QUFDbEQsWUFBTSxPQUFPLEtBQUssU0FBUyxJQUFJLEVBQUU7QUFDakMsVUFBSSxDQUFDLE1BQU0sQ0FBQyxLQUFNO0FBQ2xCLFdBQUssTUFBTSxVQUFVO0FBQ3JCLFVBQUksS0FBSyxXQUFZLE1BQUssTUFBTSxhQUFhLElBQUk7QUFDakQsV0FBSyxHQUFHLG1CQUFtQixJQUFJLElBQUk7QUFBQSxJQUNyQztBQUFBLElBRVEsYUFBbUI7QUFDekIsVUFBSSxLQUFLLFdBQVcsVUFBVztBQUMvQixXQUFLLE1BQU0sZUFBZSxHQUFHO0FBQzdCLFVBQUksS0FBSyxXQUFZLE1BQUssTUFBTSxhQUFhLElBQUk7QUFDakQsV0FBSyxHQUFHLGdCQUFnQixLQUFLLFlBQVksS0FBSyxRQUFRO0FBQUEsSUFDeEQ7QUFBQSxJQUVRLGVBQXFCO0FBQzNCLFVBQUksS0FBSyxXQUFXLFVBQVc7QUFDL0IsV0FBSyxNQUFNLFVBQVU7QUFDckIsVUFBSSxLQUFLLFdBQVksTUFBSyxNQUFNLGFBQWEsSUFBSTtBQUNqRCxXQUFLLEdBQUcsa0JBQWtCLEtBQUssWUFBWSxLQUFLLFFBQVE7QUFBQSxJQUMxRDtBQUFBLElBRVEsb0JBQTBCO0FBQ2hDLFVBQUksS0FBSyxZQUFZO0FBQ25CLGFBQUssTUFBTSxhQUFhLEtBQUs7QUFBQSxNQUMvQjtBQUVBLFVBQUksS0FBSyxXQUFXLGFBQWEsS0FBSyxlQUFlLEtBQUssS0FBSyxDQUFDLEtBQUssYUFBYTtBQUNoRixlQUFPLFdBQVcsTUFBTTtBQUN0QixjQUFJLEtBQUssV0FBVyxhQUFhLEtBQUssWUFBYTtBQUNuRCxlQUFLLG1CQUFtQjtBQUFBLFFBQzFCLEdBQUcsR0FBRztBQUFBLE1BQ1I7QUFBQSxJQUNGO0FBQUEsSUFFUSx1QkFBdUIsSUFBaUIsbUJBQWlDO0FBQy9FLFlBQU0sT0FBTyxLQUFLLFNBQVMsSUFBSSxFQUFFO0FBQ2pDLFVBQUksUUFBUSxDQUFDLEtBQUssUUFBUTtBQUN4QixhQUFLLHVCQUF1QixLQUFLLElBQUksS0FBSyxzQkFBc0IsaUJBQWlCO0FBQUEsTUFDbkY7QUFDQSxXQUFLLE1BQU0sbUJBQW1CLGlCQUFpQjtBQUMvQyxVQUFJLEtBQUssWUFBWTtBQUNuQixhQUFLLE1BQU0sbUJBQW1CO0FBQUEsTUFDaEM7QUFBQSxJQUNGO0FBQUEsSUFFUSx1QkFBdUIsSUFBdUI7QUFDcEQsWUFBTSxPQUFPLEtBQUssU0FBUyxJQUFJLEVBQUU7QUFDakMsVUFBSSxRQUFRLENBQUMsS0FBSyxRQUFRO0FBQ3hCLGFBQUs7QUFBQSxNQUNQO0FBQ0EsV0FBSyxNQUFNLGNBQWM7QUFDekIsVUFBSSxLQUFLLFlBQVk7QUFDbkIsYUFBSyxNQUFNLGlCQUFpQjtBQUFBLE1BQzlCO0FBQ0EsVUFBSSxVQUFVLFNBQVM7QUFDckIsWUFBSTtBQUNGLG9CQUFVLFFBQVEsRUFBRTtBQUFBLFFBQ3RCLFFBQVE7QUFBQSxRQUVSO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVRLG1CQUFtQixJQUFpQixTQUF3QjtBQUNsRSxZQUFNLE9BQU8sS0FBSyxTQUFTLElBQUksRUFBRTtBQUNqQyxVQUFJLFFBQVEsQ0FBQyxLQUFLLGdCQUFnQjtBQUNoQyxhQUFLLGlCQUFpQjtBQUN0QixhQUFLLGdCQUFnQjtBQUFBLE1BQ3ZCO0FBQ0EsVUFBSSxTQUFTO0FBQ1gsYUFBSyxNQUFNLGtCQUFrQjtBQUM3QixZQUFJLEtBQUssWUFBWTtBQUNuQixlQUFLLE1BQU0sd0JBQXdCLFFBQVcsUUFBVyxFQUFFO0FBQUEsUUFDN0Q7QUFBQSxNQUNGLE9BQU87QUFDTCxhQUFLLE1BQU0sVUFBVTtBQUFBLE1BQ3ZCO0FBQ0EsV0FBSyxHQUFHLFVBQVUsS0FBSyxlQUFlLEtBQUssUUFBUTtBQUFBLElBQ3JEO0FBQUEsSUFFUSxzQkFBc0IsSUFBdUI7QUFDbkQsWUFBTSxPQUFPLEtBQUssU0FBUyxJQUFJLEVBQUU7QUFDakMsWUFBTSxLQUFLLEtBQUssV0FBVyxLQUFLLENBQUMsTUFBTSxFQUFFLE9BQU8sRUFBRTtBQUNsRCxVQUFJLENBQUMsUUFBUSxLQUFLLE9BQVE7QUFFMUIsV0FBSztBQUNMLFdBQUssU0FBUztBQUNkLFdBQUssdUJBQXVCLEtBQUssR0FBRyxVQUFVLFNBQVM7QUFDdkQsV0FBSyxjQUFjLEtBQUs7QUFDeEIsV0FBSyxZQUFZLEtBQUssYUFBYTtBQUVuQyxVQUFJLEtBQUssV0FBVztBQUNsQixhQUFLLE1BQU0sZUFBZTtBQUFBLE1BQzVCLE9BQU87QUFDTCxhQUFLLE1BQU0sY0FBYztBQUFBLE1BQzNCO0FBRUEsV0FBSyxHQUFHLFVBQVUsS0FBSyxlQUFlLEtBQUssUUFBUTtBQUNuRCxVQUFJLEtBQUssWUFBWTtBQUNuQixhQUFLLE1BQU0sbUJBQW1CO0FBQzlCLGFBQUssTUFBTSx3QkFBd0IsUUFBVyxRQUFXLEVBQUU7QUFBQSxNQUM3RDtBQUVBLFlBQU0sY0FBYyxLQUFLLGVBQWU7QUFFeEMsVUFBSSxnQkFBZ0IsR0FBRztBQUNyQixhQUFLLEdBQUc7QUFBQSxVQUNOLDhEQUE4RCxLQUFLLGNBQWMsQ0FBQztBQUFBLFVBQ2xGO0FBQUEsVUFDQTtBQUFBLFFBQ0Y7QUFBQSxNQUNGLFdBQVcsS0FBSyxXQUFXO0FBQ3pCLGFBQUssR0FBRztBQUFBLFVBQ04sZ0JBQWdCLEVBQUUsS0FBSyxLQUFLLFFBQVE7QUFBQSxVQUNwQztBQUFBLFVBQ0E7QUFBQSxRQUNGO0FBQUEsTUFDRixPQUFPO0FBQ0wsYUFBSyxHQUFHO0FBQUEsVUFDTixnQkFBZ0IsRUFBRSxLQUFLLEtBQUssUUFBUTtBQUFBLFVBQ3BDO0FBQUEsVUFDQTtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRVEscUJBQTJCO0FBQ2pDLFdBQUssY0FBYztBQUNuQixXQUFLLE1BQU0sZ0JBQWdCO0FBQzNCLFdBQUssR0FBRyxtQkFBbUIsSUFBSTtBQUMvQixVQUFJLEtBQUssWUFBWTtBQUNuQixhQUFLLE1BQU0sZUFBZSxNQUFNLElBQUk7QUFBQSxNQUN0QztBQUNBLFdBQUssR0FBRztBQUFBLFFBQ047QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFFUSxtQkFBbUIsTUFBdUI7QUFDaEQsWUFBTSxXQUFXLEtBQUssY0FBYztBQUNwQyxVQUFJLEtBQUssS0FBSyxFQUFFLFlBQVksTUFBTSxVQUFVO0FBQzFDLGFBQUssU0FBUztBQUNkLGFBQUssZUFBZTtBQUNwQixhQUFLLE1BQU0sZUFBZTtBQUMxQixjQUFNLFFBQVEsS0FBSyxjQUFjO0FBQ2pDLGNBQU0sY0FBYyxLQUFLLG9CQUFvQjtBQUM3QyxhQUFLLEdBQUcsbUJBQW1CLEtBQUs7QUFDaEMsYUFBSyxHQUFHLFVBQVUsa0VBQTJELFdBQVcsSUFBSTtBQUU1RixjQUFNLGdCQUFnQixNQUFNO0FBQzFCLGVBQUssTUFBTSxZQUFZO0FBQ3ZCLDJCQUFpQixLQUFLLGVBQWUsS0FBSyxFQUFFLEtBQUssQ0FBQyxRQUFRO0FBQ3hELGlCQUFLLGFBQWE7QUFDbEIsaUJBQUssR0FBRyxpQkFBaUIsS0FBSyxlQUFlLG9CQUFvQixPQUFPLGFBQWEsR0FBRztBQUFBLFVBQzFGLENBQUM7QUFBQSxRQUNIO0FBR0EsZUFBTyxXQUFXLE1BQU07QUFDdEIsY0FBSSxLQUFLLFdBQVcsVUFBVztBQUMvQixlQUFLLEdBQUcsV0FBVyxJQUFJO0FBQ3ZCLGNBQUksS0FBSyxZQUFZO0FBQ25CLGlCQUFLLE1BQU0sd0JBQXdCLGFBQWE7QUFBQSxVQUNsRCxPQUFPO0FBQ0wsMEJBQWM7QUFBQSxVQUNoQjtBQUFBLFFBQ0YsR0FBRyxHQUFHO0FBRU4sZUFBTztBQUFBLE1BQ1Q7QUFFQSxXQUFLLE1BQU0sY0FBYztBQUN6QixVQUFJLEtBQUssWUFBWTtBQUNuQixhQUFLLE1BQU0saUJBQWlCO0FBQUEsTUFDOUI7QUFDQSxhQUFPO0FBQUEsSUFDVDtBQUFBLElBRVEsZUFBZSxXQUF5QjtBQUM5QyxVQUFJLEtBQUssV0FBVyxhQUFhLEtBQUssT0FBUTtBQUM5QyxVQUFJLGFBQWEsRUFBRztBQUVwQixXQUFLLGdCQUFnQixLQUFLLElBQUksR0FBRyxLQUFLLGdCQUFnQixTQUFTO0FBQy9ELFdBQUssR0FBRyxVQUFVLEtBQUssZUFBZSxLQUFLLFFBQVE7QUFFbkQsVUFBSSxLQUFLLGlCQUFpQixHQUFHO0FBQzNCLGFBQUssU0FBUztBQUNkLGFBQUssTUFBTSxjQUFjO0FBQ3pCLFlBQUksS0FBSyxXQUFZLE1BQUssTUFBTSxhQUFhLElBQUk7QUFDakQsYUFBSyxHQUFHLGtCQUFrQixLQUFLLGVBQWUsR0FBRyxLQUFLLGNBQWMsQ0FBQztBQUFBLE1BQ3ZFO0FBQUEsSUFDRjtBQUFBLElBRVEsS0FBSyxJQUFrQjtBQUM3QixZQUFNLEtBQUssS0FBSyxJQUFJLEtBQUssS0FBSyxJQUFJLElBQUksS0FBSyxLQUFLLGVBQWUsR0FBSSxDQUFDO0FBQ3BFLFdBQUssY0FBYztBQUNuQixXQUFLLGVBQWUsRUFBRTtBQUN0Qiw0QkFBc0IsQ0FBQyxXQUFXLEtBQUssS0FBSyxNQUFNLENBQUM7QUFBQSxJQUNyRDtBQUFBLElBRVEscUJBQXNDO0FBQzVDLFlBQU0sTUFBTSxLQUFLLGFBQWEsS0FBSyxNQUFNLHNCQUFzQixJQUFJLEVBQUUsR0FBRyxLQUFLLEdBQUcsSUFBSTtBQUNwRixZQUFNLGNBQWMsS0FBSyxlQUFlO0FBQ3hDLFlBQU0sYUFBYSxLQUFLLGNBQWM7QUFDdEMsWUFBTSxtQkFBbUIsS0FBSyxvQkFBb0I7QUFDbEQsYUFBTztBQUFBLFFBQ0wsUUFBUSxLQUFLO0FBQUEsUUFDYixPQUFPLGNBQWMsTUFBTSxhQUFhLEtBQUssbUJBQW1CO0FBQUEsUUFDaEUsT0FBTztBQUFBLFFBQ1AsZUFBZSxLQUFLLE1BQU0sS0FBSyxhQUFhO0FBQUEsUUFDNUM7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0EsYUFBYSxLQUFLO0FBQUEsUUFDbEIsY0FBYyxLQUFLO0FBQUEsUUFDbkIsYUFBYSxLQUFLLElBQUksZUFBZSxLQUFLO0FBQUEsUUFDMUMsWUFBWSxLQUFLLGNBQWM7QUFBQSxRQUMvQixRQUFRO0FBQUEsVUFDTixHQUFHLElBQUk7QUFBQSxVQUNQLEdBQUcsSUFBSTtBQUFBLFVBQ1Asa0JBQWtCLEtBQUs7QUFBQSxRQUN6QjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFFUSx1QkFBNkI7QUFDbkMsWUFBTSxPQUFPO0FBQ2IsWUFBTSxTQUFxQjtBQUFBLFFBQ3pCLElBQUksUUFBeUI7QUFDM0IsaUJBQU8sS0FBSyxtQkFBbUI7QUFBQSxRQUNqQztBQUFBLFFBQ0EsSUFBSSxTQUF1QjtBQUN6QixnQkFBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssS0FBSyxVQUFVLEdBQUcsQ0FBQztBQUNsRCxnQkFBTSxTQUFTLFVBQVU7QUFDekIsbUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGlCQUFLLGVBQWUsTUFBTTtBQUFBLFVBQzVCO0FBQUEsUUFDRjtBQUFBLFFBQ0EsUUFBYztBQUNaLGVBQUssU0FBUztBQUFBLFFBQ2hCO0FBQUEsUUFDQSxTQUFlO0FBQ2IsZUFBSyxTQUFTO0FBQUEsUUFDaEI7QUFBQSxRQUNBLGNBQWMsSUFBdUI7QUFDbkMsZUFBSyxjQUFjLEVBQUU7QUFBQSxRQUN2QjtBQUFBLFFBQ0EsYUFBbUI7QUFDakIsZUFBSyxXQUFXO0FBQUEsUUFDbEI7QUFBQSxRQUNBLGVBQXFCO0FBQ25CLGVBQUssYUFBYTtBQUFBLFFBQ3BCO0FBQUEsUUFDQSxhQUFtQjtBQUNqQixlQUFLLEdBQUcsV0FBVztBQUFBLFFBQ3JCO0FBQUEsTUFDRjtBQUNBLGFBQU8sT0FBTztBQUFBLElBQ2hCO0FBQUEsRUFDRjtBQUVBLE1BQU0sTUFBTSxJQUFJLGVBQWU7QUFDL0IsTUFBSSxLQUFLLEVBQUUsTUFBTSxDQUFDLFFBQVE7QUFDeEIsWUFBUSxNQUFNLHNDQUFzQyxHQUFHO0FBQUEsRUFDekQsQ0FBQzsiLAogICJuYW1lcyI6IFsiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=
