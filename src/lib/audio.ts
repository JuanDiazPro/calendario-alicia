/**
 * Efectos de sonido sintetizados con WebAudio (sin archivos ni licencias)
 * y música ambiental de fondo con fundidos.
 */

const base = import.meta.env.BASE_URL;

const rand = (min: number, max: number) => min + Math.random() * (max - min);

function makeNoise(ctx: AudioContext, seconds: number): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function makeImpulse(ctx: AudioContext, seconds: number): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) {
      const t = i / length;
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.6);
    }
  }
  return buffer;
}

class SoundEngine {
  enabled = true;

  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private reverb: ConvolverNode | null = null;
  private noise: AudioBuffer | null = null;

  /** Debe llamarse dentro de un gesto del usuario. */
  init(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      const ctx = new Ctor();
      const master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);

      const reverb = ctx.createConvolver();
      reverb.buffer = makeImpulse(ctx, 2.2);
      const wet = ctx.createGain();
      wet.gain.value = 0.5;
      reverb.connect(wet);
      wet.connect(master);

      this.ctx = ctx;
      this.master = master;
      this.reverb = reverb;
      this.noise = makeNoise(ctx, 2);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  setEnabled(value: boolean): void {
    this.enabled = value;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(
        value ? 0.9 : 0.0001,
        this.ctx.currentTime,
        0.02,
      );
    }
  }

  private ready(): AudioContext | null {
    if (!this.enabled) return null;
    return this.init();
  }

  private tone(
    ctx: AudioContext,
    opts: {
      type?: OscillatorType;
      freq: number;
      endFreq?: number;
      at?: number;
      duration: number;
      peak: number;
      attack?: number;
      pan?: number;
      glideSeconds?: number;
    },
  ): void {
    if (!this.master) return;
    const t0 = ctx.currentTime + (opts.at ?? 0);
    const attack = opts.attack ?? 0.005;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = opts.type ?? "sine";
    osc.frequency.setValueAtTime(Math.max(20, opts.freq), t0);
    if (opts.endFreq) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, opts.endFreq),
        t0 + (opts.glideSeconds ?? opts.duration),
      );
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(
      Math.max(0.0002, opts.peak),
      t0 + attack,
    );
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      t0 + attack + opts.duration,
    );

    let tail: AudioNode = gain;
    if (opts.pan !== undefined) {
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, opts.pan));
      gain.connect(panner);
      tail = panner;
    }
    tail.connect(this.master);
    osc.connect(gain);
    osc.start(t0);
    osc.stop(t0 + attack + opts.duration + 0.05);
  }

  private burst(
    ctx: AudioContext,
    opts: {
      at?: number;
      duration: number;
      peak: number;
      filter: "lowpass" | "highpass" | "bandpass";
      freq: number;
      endFreq?: number;
      q?: number;
      pan?: number;
      reverb?: boolean;
    },
  ): void {
    if (!this.master || !this.noise) return;
    const t0 = ctx.currentTime + (opts.at ?? 0);
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = opts.filter;
    filter.Q.value = opts.q ?? 0.8;
    filter.frequency.setValueAtTime(Math.max(40, opts.freq), t0);
    if (opts.endFreq) {
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(40, opts.endFreq),
        t0 + opts.duration,
      );
    }
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(
      Math.max(0.0002, opts.peak),
      t0 + 0.006,
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.duration);

    let tail: AudioNode = gain;
    if (opts.pan !== undefined) {
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, opts.pan));
      gain.connect(panner);
      tail = panner;
    }
    tail.connect(this.master);
    if (opts.reverb && this.reverb) gain.connect(this.reverb);
    src.connect(filter);
    filter.connect(gain);
    src.start(t0, rand(0, 1.2));
    src.stop(t0 + opts.duration + 0.05);
  }

  private heartbeat(ctx: AudioContext, at: number, strength: number): void {
    this.tone(ctx, {
      freq: 64,
      endFreq: 38,
      at,
      duration: 0.16,
      peak: 0.24 * strength,
      attack: 0.012,
    });
    this.tone(ctx, {
      freq: 52,
      endFreq: 34,
      at: at + 0.16,
      duration: 0.2,
      peak: 0.18 * strength,
      attack: 0.012,
    });
  }

  playTap(): void {
    const ctx = this.ready();
    if (!ctx) return;
    this.burst(ctx, {
      duration: 0.04,
      peak: 0.035,
      filter: "bandpass",
      freq: 1800,
      q: 1.2,
    });
    this.tone(ctx, { freq: 320, endFreq: 240, duration: 0.06, peak: 0.04 });
  }

  playOpen(): void {
    const ctx = this.ready();
    if (!ctx) return;
    this.tone(ctx, { freq: 150, endFreq: 82, duration: 0.2, peak: 0.2 });
    this.burst(ctx, {
      duration: 0.09,
      peak: 0.12,
      filter: "lowpass",
      freq: 1400,
      endFreq: 500,
    });
    this.tone(ctx, {
      type: "triangle",
      freq: 880,
      at: 0.05,
      duration: 0.18,
      peak: 0.05,
      pan: 0.2,
    });
  }

  playLocked(): void {
    const ctx = this.ready();
    if (!ctx) return;
    this.tone(ctx, { freq: 118, endFreq: 72, duration: 0.25, peak: 0.22 });
    this.burst(ctx, {
      duration: 0.08,
      peak: 0.07,
      filter: "lowpass",
      freq: 600,
    });
    this.tone(ctx, {
      type: "triangle",
      freq: 196,
      endFreq: 185,
      at: 0.13,
      duration: 0.18,
      peak: 0.05,
    });
    this.tone(ctx, {
      type: "triangle",
      freq: 147,
      endFreq: 138,
      at: 0.28,
      duration: 0.24,
      peak: 0.05,
    });
  }

  /** Riser de tensión + latido acelerado durante la "carga". */
  startCharge(durationMs = 1800): void {
    const ctx = this.ready();
    if (!ctx) return;
    const d = durationMs / 1000;

    this.tone(ctx, {
      type: "sawtooth",
      freq: 82,
      endFreq: 540,
      duration: d,
      peak: 0.055,
      attack: d * 0.6,
      glideSeconds: d,
    });
    this.burst(ctx, {
      duration: d,
      peak: 0.05,
      filter: "bandpass",
      freq: 380,
      endFreq: 4200,
      q: 2.5,
    });

    const beats = [0.04, 0.21, 0.37, 0.52, 0.66, 0.79, 0.9];
    beats.forEach((fraction, index) => {
      this.heartbeat(ctx, d * fraction, 0.5 + index * 0.11);
    });
  }

  playExplosion(): void {
    const ctx = this.ready();
    if (!ctx) return;
    // Impacto grave
    this.tone(ctx, {
      freq: 150,
      endFreq: 26,
      duration: 1.25,
      peak: 0.5,
      attack: 0.004,
      glideSeconds: 0.9,
    });
    // Cuerpo del estruendo
    this.burst(ctx, {
      duration: 0.9,
      peak: 0.42,
      filter: "lowpass",
      freq: 3200,
      endFreq: 160,
      reverb: true,
    });
    // Chasquido inicial
    this.burst(ctx, {
      duration: 0.10,
      peak: 0.2,
      filter: "highpass",
      freq: 1800,
      reverb: true,
    });
    // Cascada de monedas
    for (let i = 0; i < 22; i++) {
      const at = 0.06 + Math.random() * 0.85;
      const freq = rand(1500, 3900);
      this.tone(ctx, {
        type: "triangle",
        freq,
        endFreq: freq * rand(0.92, 1.06),
        at,
        duration: rand(0.05, 0.13),
        peak: rand(0.03, 0.075),
        pan: rand(-0.85, 0.85),
      });
    }
    // Destellos agudos
    for (let i = 0; i < 12; i++) {
      this.tone(ctx, {
        freq: rand(4200, 9200),
        at: rand(0.05, 0.7),
        duration: rand(0.18, 0.5),
        peak: rand(0.012, 0.028),
        pan: rand(-1, 1),
      });
    }
  }

  playReveal(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, index) => {
      this.tone(ctx, {
        freq,
        at: index * 0.07,
        duration: 1.5,
        peak: 0.1,
        attack: 0.02,
        pan: (index - 1.5) * 0.25,
      });
      this.tone(ctx, {
        freq: freq * 2.01,
        at: index * 0.07,
        duration: 1.1,
        peak: 0.03,
        attack: 0.02,
      });
      this.tone(ctx, {
        freq: freq * 2.99,
        at: index * 0.07,
        duration: 0.7,
        peak: 0.012,
      });
    });
    [1568, 2093, 2637, 3136].forEach((freq, index) => {
      this.tone(ctx, {
        freq,
        at: 0.18 + index * 0.09,
        duration: 0.45,
        peak: 0.018,
        pan: index % 2 ? 0.4 : -0.4,
      });
    });
  }

  playStamp(): void {
    const ctx = this.ready();
    if (!ctx) return;
    this.tone(ctx, { freq: 130, endFreq: 58, duration: 0.2, peak: 0.3 });
    this.burst(ctx, {
      duration: 0.12,
      peak: 0.16,
      filter: "lowpass",
      freq: 900,
      reverb: true,
    });
    this.burst(ctx, {
      at: 0.05,
      duration: 0.16,
      peak: 0.05,
      filter: "highpass",
      freq: 2200,
    });
  }

  playSuccess(): void {
    const ctx = this.ready();
    if (!ctx) return;
    [660, 880, 1320].forEach((freq, index) => {
      this.tone(ctx, {
        freq,
        at: index * 0.09,
        duration: 0.6,
        peak: 0.07,
        attack: 0.02,
      });
    });
  }

  playTick(): void {
    const ctx = this.ready();
    if (!ctx) return;
    this.tone(ctx, { freq: 920, endFreq: 700, duration: 0.12, peak: 0.06, attack: 0.004 });
    this.tone(ctx, { freq: 1840, endFreq: 1400, duration: 0.08, peak: 0.018, at: 0.01 });
    this.burst(ctx, { duration: 0.03, peak: 0.02, filter: "bandpass", freq: 2600, q: 2 });
  }

  playFirework(): void {
    const ctx = this.ready();
    if (!ctx) return;
    this.tone(ctx, { freq: 170, endFreq: 48, duration: 0.5, peak: 0.2, attack: 0.005 });
    this.burst(ctx, { duration: 0.4, peak: 0.14, filter: "lowpass", freq: 2800, endFreq: 350, reverb: true });
    this.burst(ctx, { at: 0.04, duration: 0.55, peak: 0.055, filter: "highpass", freq: 3200, reverb: true });
    for (let i = 0; i < 12; i++) {
      this.tone(ctx, {
        freq: rand(2600, 6200),
        at: 0.05 + Math.random() * 0.4,
        duration: rand(0.04, 0.12),
        peak: rand(0.012, 0.028),
        pan: rand(-0.8, 0.8),
      });
    }
  }

  playWow(): void {
    const ctx = this.ready();
    if (!ctx) return;
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((freq, index) => {
      this.tone(ctx, {
        freq,
        at: index * 0.09,
        duration: 1.3,
        peak: 0.075,
        attack: 0.02,
        pan: (index - 2) * 0.18,
      });
      this.tone(ctx, {
        freq: freq * 2.01,
        at: index * 0.09,
        duration: 0.9,
        peak: 0.02,
        attack: 0.02,
      });
    });
    for (let i = 0; i < 20; i++) {
      this.tone(ctx, {
        freq: rand(2800, 5600),
        at: 0.12 + i * 0.065,
        duration: 0.09,
        peak: 0.022,
        pan: rand(-0.75, 0.75),
      });
    }
    this.playFirework();
  }
}

class AmbientMusic {
  enabled = true;

  private el: HTMLAudioElement | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private desired = false;
  private readonly target = 0.2;

  ensure(): void {
    if (this.el || typeof Audio === "undefined") return;
    const el = new Audio(`${base}audio/theme.mp3`);
    el.loop = true;
    el.preload = "auto";
    el.volume = 0;
    el.setAttribute("aria-hidden", "true");
    el.style.position = "fixed";
    el.style.width = "1px";
    el.style.height = "1px";
    el.style.opacity = "0";
    el.style.pointerEvents = "none";
    document.body.appendChild(el);
    this.el = el;
  }

  async start(): Promise<boolean> {
    this.ensure();
    if (!this.el || !this.enabled) return false;
    this.desired = true;
    try {
      this.el.volume = 0;
      await this.el.play();
      this.fadeTo(this.target, 2800);
      return true;
    } catch {
      this.desired = false;
      return false;
    }
  }

  stop(fadeMs = 500): void {
    this.desired = false;
    this.fadeTo(0, fadeMs, () => this.el?.pause());
  }

  setEnabled(on: boolean): void {
    this.enabled = on;
    if (on) void this.start();
    else this.stop();
  }

  duck(ms = 2600): void {
    if (!this.enabled || !this.desired) return;
    this.fadeTo(0.04, 160);
    setTimeout(() => {
      if (this.enabled && this.desired) this.fadeTo(this.target, 1400);
    }, ms);
  }

  /** Baja casi del todo la música mientras se reproduce una nota de voz. */
  hold(): void {
    if (!this.enabled || !this.desired) return;
    this.fadeTo(0.012, 220);
  }

  release(): void {
    if (!this.enabled || !this.desired) return;
    this.fadeTo(this.target, 900);
  }

  handleVisibility(hidden: boolean): void {
    if (!this.el) return;
    if (hidden) {
      this.el.pause();
    } else if (this.enabled && this.desired) {
      void this.el.play().catch(() => undefined);
    }
  }

  private fadeTo(
    value: number,
    durationMs: number,
    done?: () => void,
  ): void {
    if (!this.el) return;
    if (this.timer) clearInterval(this.timer);
    const el = this.el;
    const from = el.volume;
    const start = performance.now();
    this.timer = setInterval(() => {
      const progress = Math.min(1, (performance.now() - start) / durationMs);
      el.volume = Math.max(0, Math.min(1, from + (value - from) * progress));
      if (progress >= 1) {
        if (this.timer) clearInterval(this.timer);
        this.timer = null;
        el.volume = value;
        done?.();
      }
    }, 30);
  }
}

export const sfx = new SoundEngine();
export const music = new AmbientMusic();
