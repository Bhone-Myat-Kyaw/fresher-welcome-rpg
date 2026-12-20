interface ToneOptions {
  type?: OscillatorType;
  gain?: number;
  slide?: number | null;
  delay?: number;
  destination?: AudioNode | null;
}

interface NoiseOptions {
  gain?: number;
  filter?: number;
  delay?: number;
  destination?: AudioNode | null;
}

type WebkitAudioWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
};





export class SynthSound {
  ctx: AudioContext | null = null;
  master: GainNode | null = null;
  musicGain: GainNode | null = null;
  musicTimer: number | null = null;
  musicStep = 0;
  musicPlaying = false;
  muted = false;

  unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as WebkitAudioWindow).webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
    }

    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(
        this.muted ? 0 : 0.5,
        this.ctx.currentTime,
        0.02,
      );
    }
    return this.muted;
  }

  tone(freq: number, duration: number, options: ToneOptions = {}): void {
    if (!this.ctx) return;

    const {
      type = "square",
      gain = 0.06,
      slide = null,
      delay = 0,
      destination = null,
    } = options;

    const target = destination ?? this.master;
    if (!target) return;

    const start = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const envelope = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slide) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, slide),
        start + duration,
      );
    }

    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(gain, start + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(envelope);
    envelope.connect(target);
    osc.start(start);
    osc.stop(start + duration + 0.03);
  }

  noise(duration = 0.12, options: NoiseOptions = {}): void {
    if (!this.ctx) return;

    const {
      gain = 0.05,
      filter = 1400,
      delay = 0,
      destination = null,
    } = options;

    const target = destination ?? this.master;
    if (!target) return;

    const start = this.ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }

    const source = this.ctx.createBufferSource();
    const filterNode = this.ctx.createBiquadFilter();
    const envelope = this.ctx.createGain();

    source.buffer = buffer;
    filterNode.type = "lowpass";
    filterNode.frequency.value = filter;

    envelope.gain.setValueAtTime(gain, start);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    source.connect(filterNode);
    filterNode.connect(envelope);
    envelope.connect(target);
    source.start(start);
    source.stop(start + duration);
  }

  slash(): void {
    this.noise(0.08, { gain: 0.045, filter: 3600 });
    this.tone(920, 0.12, { type: "sawtooth", gain: 0.035, slide: 240 });
  }

  whiff(): void {
    this.noise(0.07, { gain: 0.025, filter: 1800 });
  }

  hit(): void {
    this.tone(130, 0.16, { type: "square", gain: 0.08, slide: 46 });
    this.noise(0.1, { gain: 0.06, filter: 900 });
  }

  arcSlash(): void {
    this.tone(360, 0.18, { type: "square", gain: 0.04, slide: 980 });
  }

  power(): void {

    [220, 330, 440, 660].forEach((note, index) => {
      this.tone(note, 0.12, {
        type: "square",
        gain: 0.05,
        delay: index * 0.06,
      });
    });
    this.tone(96, 0.42, {
      type: "sawtooth",
      gain: 0.12,
      slide: 38,
      delay: 0.26,
    });
    this.noise(0.36, { gain: 0.08, filter: 520, delay: 0.26 });
  }

  perfectDodge(): void {
    this.tone(880, 0.12, { type: "sine", gain: 0.05 });
    this.tone(1320, 0.18, { type: "sine", gain: 0.045, delay: 0.08 });
    this.tone(1760, 0.2, { type: "sine", gain: 0.03, delay: 0.16 });
  }

  powerDenied(): void {
    this.tone(150, 0.16, { type: "square", gain: 0.045, slide: 92 });
    this.tone(110, 0.18, { type: "sawtooth", gain: 0.03, delay: 0.05 });
  }

  jump(): void {
    this.tone(220, 0.12, { type: "square", gain: 0.03, slide: 540 });
  }

  dash(): void {
    this.noise(0.14, { gain: 0.045, filter: 2600 });
    this.tone(180, 0.12, { type: "sawtooth", gain: 0.025, slide: 80 });
  }

  slam(): void {
    this.tone(64, 0.34, { type: "sawtooth", gain: 0.11, slide: 32 });
    this.noise(0.28, { gain: 0.09, filter: 420 });
  }

  orb(): void {
    this.tone(300, 0.22, { type: "sine", gain: 0.045, slide: 760 });
  }

  roar(): void {
    this.tone(82, 0.7, { type: "sawtooth", gain: 0.09, slide: 42 });
    this.tone(128, 0.55, { type: "square", gain: 0.045, slide: 58, delay: 0.04 });
    this.noise(0.5, { gain: 0.05, filter: 520 });
  }

  fight(): void {
    this.tone(392, 0.1, { type: "square", gain: 0.05 });
    this.tone(523, 0.12, { type: "square", gain: 0.05, delay: 0.11 });
    this.tone(784, 0.18, { type: "square", gain: 0.05, delay: 0.22 });
  }

  victory(): void {
    [523, 659, 784, 1047].forEach((note, index) => {
      this.tone(note, 0.24, {
        type: "square",
        gain: 0.05,
        delay: index * 0.14,
      });
    });
  }

  defeat(): void {
    [392, 330, 262, 196].forEach((note, index) => {
      this.tone(note, 0.28, {
        type: "sawtooth",
        gain: 0.05,
        delay: index * 0.18,
      });
    });
  }

  startMusic(): void {
    if (!this.ctx || this.musicPlaying) return;

    const master = this.master;
    if (!master) return;

    this.musicPlaying = true;
    this.musicStep = 0;
    const musicGain = this.ctx.createGain();
    musicGain.gain.value = 0.55;
    musicGain.connect(master);
    this.musicGain = musicGain;

    const bass = [
      55, 0, 55, 82.41, 0, 55, 73.42, 0, 65.41, 0, 65.41, 98, 0, 73.42, 82.41,
      0,
    ];
    const lead = [
      0, 0, 220, 0, 0, 246.94, 0, 0, 0, 0, 196, 0, 0, 246.94, 0, 293.66,
    ];

    const tick = () => {
      if (!this.musicPlaying || !this.ctx) return;

      const step = this.musicStep % 16;
      const note = bass[step];
      const high = lead[step];

      if (note) {
        this.tone(note, 0.16, {
          type: "sawtooth",
          gain: 0.05,
          destination: musicGain,
        });
      }
      if (high) {
        this.tone(high, 0.1, {
          type: "square",
          gain: 0.018,
          destination: musicGain,
        });
      }
      if (step % 4 === 0) {
        this.tone(110, 0.09, {
          type: "sine",
          gain: 0.075,
          destination: musicGain,
        });
      }
      if (step % 2 === 1) {
        this.noise(0.025, {
          gain: 0.016,
          filter: 7000,
          destination: musicGain,
        });
      }

      this.musicStep += 1;
    };

    tick();
    this.musicTimer = window.setInterval(tick, 150);
  }

  stopMusic(): void {
    this.musicPlaying = false;

    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }

    if (this.musicGain) {
      this.musicGain.disconnect();
      this.musicGain = null;
    }
  }

  close(): void {
    this.stopMusic();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
