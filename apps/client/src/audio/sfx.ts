/**
 * Prosedürel ses efektleri: dış dosya yok, tamamı WebAudio ile sentezlenir
 * (osilatör + gürültü tamponu + filtre + zarf).
 *
 * - AudioContext ilk kullanıcı jestinde (pointerdown / keydown / touchstart) oluşur ve resume edilir.
 * - Ana ses düşük (MASTER), eşzamanlı ses sayısı ve aynı türden ses aralığı sınırlı.
 * - Sessize alma: localStorage 'gp.mute' ('1' = sessiz).
 * - Simülasyona dokunmaz; yalnız istemci tarafı geri bildirimdir.
 */

const MASTER = 0.35;
const MAX_VOICES = 16;
const MUTE_KEY = 'gp.mute';

/** Ses türü başına asgari aralık (sn) */
const MIN_GAP = {
  shot: 0.07,
  hit: 0.04,
  enemyShot: 0.09,
  boom: 0.035,
  hurt: 0.15,
  warn: 1.5,
  bossDeath: 1,
  oz: 0.08,
} as const;

type Kind = keyof typeof MIN_GAP;
export type BoomSize = 0 | 1 | 2;

type Ctor = typeof AudioContext;

class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private voices = 0;
  private last: Partial<Record<Kind, number>> = {};
  private muted = false;
  private bound = false;

  constructor() {
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      /* depolama kapalı: sesli kal */
    }
  }

  /** Jest dinleyicilerini bağlar (birden çok çağrı güvenli). */
  init(): void {
    if (this.bound || typeof window === 'undefined') return;
    this.bound = true;
    const unlock = () => {
      this.ensure();
      if (this.ctx?.state === 'running') {
        for (const t of ['pointerdown', 'keydown', 'touchstart'] as const) window.removeEventListener(t, unlock, true);
        this.bound = false;
      }
    };
    for (const t of ['pointerdown', 'keydown', 'touchstart'] as const) window.addEventListener(t, unlock, true);
  }

  private ensure(): void {
    if (!this.ctx) {
      const C: Ctor | undefined = window.AudioContext ?? (window as unknown as { webkitAudioContext?: Ctor }).webkitAudioContext;
      if (!C) return;
      const ctx = new C();
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : MASTER;
      master.connect(ctx.destination);
      // 1 sn beyaz gürültü; tüm gürültü sesleri bunu döngüsüz/ofsetli çalar
      const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.ctx = ctx;
      this.master = master;
      this.noiseBuf = buf;
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  // ------------------------------------------------------------ sessize alma

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(m: boolean): void {
    this.muted = m;
    try {
      localStorage.setItem(MUTE_KEY, m ? '1' : '0');
    } catch {
      /* yoksay */
    }
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : MASTER, this.ctx.currentTime, 0.02);
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  // ------------------------------------------------------------ olaylar

  /** pan: -1..1 (sol..sağ) */
  playerShot(pan = 0): void {
    this.voice('shot', 0.09, pan, (t, out) => [
      this.osc('triangle', 720, 330, t, 0.06, out),
      this.noise(t, 0.03, 'highpass', 3500, 3500, 0.7, out, 0.25),
    ]);
  }

  enemyHit(pan = 0): void {
    this.voice('hit', 0.16, pan, (t, out) => [
      this.osc('square', 1500, 850, t, 0.035, out, 0.5),
      this.noise(t, 0.03, 'bandpass', 3200, 2400, 1.2, out, 0.6),
    ]);
  }

  enemyShot(pan = 0): void {
    this.voice('enemyShot', 0.16, pan, (t, out) => [
      this.osc('sine', 150, 70, t, 0.13, out, 0.8),
      this.noise(t, 0.12, 'lowpass', 700, 250, 0.8, out, 0.7),
    ]);
  }

  /** size: 0 küçük, 1 orta, 2 büyük */
  explosion(size: BoomSize, pan = 0): void {
    if (size === 0) {
      this.voice('boom', 0.42, pan, (t, out) => [this.noise(t, 0.26, 'lowpass', 2400, 320, 0.8, out)]);
    } else if (size === 1) {
      this.voice('boom', 0.6, pan, (t, out) => [
        this.noise(t, 0.5, 'lowpass', 1700, 160, 0.8, out),
        this.osc('sine', 120, 42, t, 0.4, out, 0.7),
      ]);
    } else {
      this.voice('boom', 0.85, pan, (t, out) => [
        this.noise(t, 1.1, 'lowpass', 1300, 70, 0.9, out),
        this.osc('sine', 72, 26, t, 0.95, out, 1),
        this.noise(t + 0.09, 0.45, 'bandpass', 900, 220, 0.7, out, 0.5),
      ]);
    }
  }

  playerHurt(): void {
    this.voice('hurt', 0.55, 0, (t, out) => [
      this.osc('sawtooth', 240, 70, t, 0.32, out, 0.7, 900),
      this.noise(t, 0.2, 'lowpass', 1800, 300, 0.9, out, 0.8),
    ]);
  }

  /** Siren benzeri iki ton (üç tur). */
  bossWarning(): void {
    this.voice('warn', 0.24, 0, (t, out) => {
      const o = this.osc('square', 440, 440, t, 2.2, out, 1, 1700, true);
      if (!o) return [];
      const f = o.frequency;
      f.cancelScheduledValues(t);
      for (let i = 0; i < 6; i++) f.setValueAtTime(i % 2 ? 587 : 440, t + i * 0.36);
      return [o];
    });
  }

  /** Öz parçası toplama: kısık, tiz küçük zil. step: art arda toplama sırası (0..7), perde yükselir. */
  oz(pan = 0, step = 0): void {
    const k = 1 + Math.min(7, Math.max(0, step)) * 0.06;
    this.voice('oz', 0.06, pan, (t, out) => [
      this.osc('sine', 1900 * k, 2500 * k, t, 0.07, out, 0.8),
      this.osc('triangle', 3800 * k, 4400 * k, t, 0.04, out, 0.22),
    ]);
  }

  bossDeath(pan = 0): void {
    this.voice('bossDeath', 0.9, pan, (t, out) => [
      this.noise(t, 2.2, 'lowpass', 1400, 60, 0.9, out),
      this.osc('sine', 80, 20, t, 1.8, out, 1),
      this.noise(t + 0.25, 0.5, 'bandpass', 800, 200, 0.7, out, 0.6),
      this.noise(t + 0.6, 0.6, 'bandpass', 700, 150, 0.7, out, 0.5),
    ]);
  }

  // ------------------------------------------------------------ sentez yardımcıları

  /**
   * Bir ses başlatır: zarf + pan + ses sayısı/aralık sınırı. build kaynak düğümlerini döner
   * (hepsi bitince ses serbest kalır). Yeni oluşturulan düğümler `out`a bağlanır.
   */
  private voice(kind: Kind, vol: number, pan: number, build: (t: number, out: AudioNode) => (AudioScheduledSourceNode | null)[]): void {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master || this.muted || ctx.state !== 'running') return;
    if (this.voices >= MAX_VOICES) return;
    const t = ctx.currentTime;
    const prev = this.last[kind];
    if (prev !== undefined && t - prev < MIN_GAP[kind]) return;
    this.last[kind] = t;

    const env = ctx.createGain();
    env.gain.value = vol;
    let tail: AudioNode = env;
    let panner: StereoPannerNode | null = null;
    if (ctx.createStereoPanner) {
      panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      env.connect(panner);
      panner.connect(master);
      tail = panner;
    } else {
      env.connect(master);
    }
    const srcs = build(t, env).filter((s): s is AudioScheduledSourceNode => !!s);
    if (srcs.length === 0) {
      env.disconnect();
      panner?.disconnect();
      return;
    }
    this.voices++;
    let left = srcs.length;
    for (const s of srcs) {
      s.onended = () => {
        if (--left > 0) return;
        this.voices--;
        env.disconnect();
        if (tail !== env) tail.disconnect();
      };
    }
  }

  /** Osilatör: f0'dan f1'e üstel kayar, kendi zarfı ile söner. cutoff verilirse alçak geçiren süzgeçten geçer. */
  private osc(type: OscillatorType, f0: number, f1: number, t: number, dur: number, out: AudioNode, gain = 1, cutoff = 0, hold = false): OscillatorNode | null {
    const ctx = this.ctx;
    if (!ctx) return null;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    const g = this.envelope(t, dur, gain, hold);
    if (cutoff > 0) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = cutoff;
      o.connect(f);
      f.connect(g);
    } else {
      o.connect(g);
    }
    g.connect(out);
    o.start(t);
    o.stop(t + dur + 0.02);
    return o;
  }

  /** Gürültü: süzgeç kesim frekansı f0'dan f1'e kayar. */
  private noise(t: number, dur: number, type: BiquadFilterType, f0: number, f1: number, q: number, out: AudioNode, gain = 1): AudioBufferSourceNode | null {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuf) return null;
    const s = ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    s.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = this.envelope(t, dur, gain);
    s.connect(f);
    f.connect(g);
    g.connect(out);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.02);
    return s;
  }

  /** Hızlı atak + üstel sönüm (hold: sürekli tutup sonda söner). */
  private envelope(t: number, dur: number, peak: number, hold = false): GainNode {
    const g = this.ctx!.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.004);
    if (hold) g.gain.setValueAtTime(peak, t + dur - 0.1);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    return g;
  }
}

export const sfx = new Sfx();
