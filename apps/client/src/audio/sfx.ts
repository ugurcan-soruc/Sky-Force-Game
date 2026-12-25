/**
 * Oyun sesi: dosyadan örnekler (assets/audio/sound_effects), dosyası olmayan sesler için WebAudio sentezi
 * (oyuncu ve düşman atışı) ve müzik (Music).
 *
 * - AudioContext ilk kullanıcı jestinde (pointerdown / keydown / touchstart) oluşur ve resume edilir.
 * - Zincir: sentez → synthBus ─┐
 *           örnekler ─────────→ sfxBus ─→ master → hoparlör
 *           müzik ────────────→ musicBus ─┘
 * - Ses düzeyleri (ana / müzik / efekt) ve sessize alma localStorage'da kalır.
 * - Eşzamanlı ses sayısı ve aynı türden ses aralığı sınırlı.
 * - Simülasyona dokunmaz; yalnız istemci tarafı geri bildirimdir.
 */

import { weaponShotKind, type AbilityMunition, type EnemyDef, type EnemyShotKind } from '@gokpence/shared';
import { SAMPLE_URLS, type Playlist, type SampleName } from './bank';
import { Music } from './music';
import { DEFAULT_VOLUMES, PAUSE_MUSIC, TUNE, type Tune, type TuneKey } from './tuning';

/** sentez seslerinin örneklere göre düzeyi */
const SYNTH_TRIM = 0.4;
const MAX_VOICES = 24;
const MUTE_KEY = 'gp.mute';
const VOL_KEY = 'gp.vol';
const CHMUTE_KEY = 'gp.chmute';

export interface Volumes {
  master: number;
  music: number;
  sfx: number;
}
const DEFAULT_VOL: Volumes = DEFAULT_VOLUMES;

/** Ses türü başına asgari aralık (sn) */
const MIN_GAP = {
  shot: 0.07,
  hit: 0.05,
  clang: 0.08,
  enemyShot: 0.09,
  rocket: 0.07,
  missile: 0.12,
  heavyMissile: 0.25,
  bombDrop: 0.1,
  wingGun: 0.1,
  enemyMg: 0.12,
  enemyCannon: 0.15,
  enemyMissile: 0.15,
  enemyFlak: 0.12,
  enemyBeam: 0.3,
  enemyMine: 0.2,
  boom: 0.04,
  bigBoom: 0.12,
  hurt: 0.15,
  warn: 1.5,
  bossDeath: 1,
  oz: 0.06,
  pickup: 0.1,
  ui: 0.05,
  misc: 0.1,
  radio: 0.08,
} as const;

type Kind = keyof typeof MIN_GAP;
export type BoomSize = 0 | 1 | 2;

/** yeni ana roket çalınca bir önceki roketin düzeyi bu orana kısılır (seri ateş uğultuya dönmesin); son atış tam söner */
const ROCKET_TAIL = 0.3;

/** oyuncu mühimmatı → ses; mühimmatı belirtilmeyen atış ana rokettir */
const MUNITION_SOUND = {
  mam_l: 'missile',
  gokdogan: 'missile',
  iha122: 'heavyMissile',
  iha300: 'heavyMissile',
  teber: 'bombDrop',
  tolun: 'bombDrop',
} as const satisfies Record<AbilityMunition, Kind>;

const ENEMY_SHOT_SOUND = {
  tracer: 'enemyMg',
  shell: 'enemyCannon',
  missile: 'enemyMissile',
  flak: 'enemyFlak',
} as const satisfies Record<EnemyShotKind, Kind>;

export type EnemySound = (typeof ENEMY_SHOT_SOUND)[EnemyShotKind] | 'enemyBeam' | 'enemyMine';

/** Düşman silahının atış sesi. Işın ve yer patlaması atışta (uyarı başlarken) susar: sesleri etkin olunca çalar (null). */
export function enemySound(def: Pick<EnemyDef, 'fire' | 'weapons'> | undefined, weapon: number): EnemySound | null {
  const w = def?.weapons?.[weapon];
  if (!w) return ENEMY_SHOT_SOUND[def?.fire?.shot ?? 'shell'];
  if (w.pattern === 'beam' || w.pattern === 'blast') return null;
  return w.pattern === 'mine' ? 'enemyMine' : ENEMY_SHOT_SOUND[weaponShotKind(w)];
}

interface PlayOpts {
  vol?: number;
  pan?: number;
  /** çalma hızı (perde): >1 tiz ve kısa */
  rate?: number;
  /** başlangıç gecikmesi (sn) */
  delay?: number;
  /** en fazla bu kadar çalar, sonunda söner (sn) */
  dur?: number;
  /** dosya içinde başlangıç (sn) */
  offset?: number;
}

type Ctor = typeof AudioContext;

class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private synthBus: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private buffers: Partial<Record<SampleName, AudioBuffer>> = {};
  private voices = 0;
  private last: Partial<Record<Kind, number>> = {};
  /** çeşitli seslerde sıradaki dosya */
  private turn: Partial<Record<Kind, number>> = {};
  /** son çalan ana roket (kuyruğu yeni rokette kısılır) */
  private rocket: { gain: AudioParam; release: () => void } | null = null;
  private muted = false;
  private vol: Volumes = { ...DEFAULT_VOL };
  /** müzik / efekt kanalı sessiz (ana ses sessizliği = muted) */
  private chMute = { music: false, sfx: false };
  private bound = false;
  private loops = new Map<TuneKey, { src: AudioBufferSourceNode; gain: GainNode }>();
  readonly music = new Music(
    () => this.ctx,
    () => this.musicBus,
  );

  constructor() {
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === '1';
      const v = JSON.parse(localStorage.getItem(VOL_KEY) ?? 'null') as Partial<Volumes> | null;
      if (v) for (const k of ['master', 'music', 'sfx'] as const) if (typeof v[k] === 'number') this.vol[k] = clamp01(v[k]);
      const cm = JSON.parse(localStorage.getItem(CHMUTE_KEY) ?? 'null') as { music?: boolean; sfx?: boolean } | null;
      if (cm) this.chMute = { music: !!cm.music, sfx: !!cm.sfx };
    } catch {
      /* depolama kapalı: varsayılanlar */
    }
  }

  /** Jest dinleyicilerini bağlar (birden çok çağrı güvenli). */
  init(): void {
    if (this.bound || typeof window === 'undefined') return;
    this.bound = true;
    // dinleyici kalıcı: müzik tarayıcı tarafından engellenirse sonraki jestte yeniden denenir
    const unlock = () => {
      this.ensure();
      this.music.sync();
    };
    // dokunmatikte tarayıcı ses iznini parmak kalkınca verir (pointerup/touchend); yalnız basışta ilk dokunuş boşa gidiyordu
    for (const t of ['pointerdown', 'pointerup', 'keydown', 'touchstart', 'touchend'] as const) window.addEventListener(t, unlock, true);
    // sekme/uygulama arka plana alınınca bütün ses susar (telefonda Chrome alta alınınca çalmaya devam ediyordu)
    const onVis = () => this.setBackground(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', () => this.setBackground(true));
    window.addEventListener('pageshow', onVis);
    // arayüz düğmelerinin tıklama sesi (tek yerden; her düğmeye ayrı ayrı bağlamak gerekmez)
    window.addEventListener(
      'click',
      (e) => {
        const b = (e.target as Element | null)?.closest?.('button');
        if (b && !(b as HTMLButtonElement).disabled) this.click();
      },
      true,
    );
  }

  private background = false;

  /** Arka planda müzik boşaltılır ve ses bağlamı askıya alınır; öne gelince ikisi de sürer. */
  private setBackground(h: boolean): void {
    if (h === this.background) return;
    this.background = h;
    this.music.setHidden(h);
    const ctx = this.ctx;
    if (!ctx) return;
    if (h) {
      if (ctx.state === 'running') void ctx.suspend();
    } else if (ctx.state === 'suspended') {
      void ctx.resume().then(() => this.music.sync());
    }
  }

  private ensure(): void {
    if (this.background) return;
    if (!this.ctx) {
      const C: Ctor | undefined = window.AudioContext ?? (window as unknown as { webkitAudioContext?: Ctor }).webkitAudioContext;
      if (!C) return;
      const ctx = new C();
      const master = ctx.createGain();
      // birçok ses üst üste binince (ve 1'den büyük düzeylerle) kırpılmasın
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -10;
      limiter.knee.value = 6;
      limiter.ratio.value = 12;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.2;
      master.connect(limiter);
      limiter.connect(ctx.destination);
      const sfxBus = ctx.createGain();
      sfxBus.connect(master);
      const musicBus = ctx.createGain();
      musicBus.connect(master);
      const synthBus = ctx.createGain();
      synthBus.gain.value = SYNTH_TRIM;
      synthBus.connect(sfxBus);
      // 1 sn beyaz gürültü; tüm gürültü sesleri bunu döngüsüz/ofsetli çalar
      const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.ctx = ctx;
      this.master = master;
      this.sfxBus = sfxBus;
      this.musicBus = musicBus;
      this.synthBus = synthBus;
      this.noiseBuf = buf;
      this.applyVolumes(true);
      this.loadSamples();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume().then(() => this.music.sync());
  }

  private loadSamples(): void {
    const ctx = this.ctx!;
    for (const [name, url] of Object.entries(SAMPLE_URLS) as [SampleName, string][]) {
      fetch(url)
        .then((r) => r.arrayBuffer())
        .then((ab) => ctx.decodeAudioData(ab))
        .then((b) => {
          this.buffers[name] = b;
        })
        .catch(() => {
          /* dosya yok/bozuk: o ses çalmaz */
        });
    }
  }

  // ------------------------------------------------------------ ayarlar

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
    this.applyVolumes();
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  /** kanal sessiz mi: master = genel sessizlik */
  channelMuted(k: keyof Volumes): boolean {
    return k === 'master' ? this.muted : this.chMute[k];
  }

  /** kanalı sessize al / aç; yeni durumu döner */
  toggleChannel(k: keyof Volumes): boolean {
    if (k === 'master') return this.toggleMute();
    this.chMute[k] = !this.chMute[k];
    try {
      localStorage.setItem(CHMUTE_KEY, JSON.stringify(this.chMute));
    } catch {
      /* yoksay */
    }
    this.applyVolumes();
    return this.chMute[k];
  }

  volumes(): Volumes {
    return { ...this.vol };
  }

  setVolume(k: keyof Volumes, v: number): void {
    this.vol[k] = clamp01(v);
    try {
      localStorage.setItem(VOL_KEY, JSON.stringify(this.vol));
    } catch {
      /* yoksay */
    }
    this.applyVolumes();
  }

  private applyVolumes(now = false): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.sfxBus || !this.musicBus) return;
    // algılanan ses düzeyi doğrusal değil: kaydırıcı değerinin karesi daha doğal hissettirir
    const set = (g: GainNode, v: number) => (now ? (g.gain.value = v) : g.gain.setTargetAtTime(v, ctx.currentTime, 0.03));
    set(this.master, this.muted ? 0 : this.vol.master ** 2);
    set(this.sfxBus, this.chMute.sfx ? 0 : this.vol.sfx ** 2);
    set(this.musicBus, this.chMute.music ? 0 : this.vol.music ** 2);
  }

  // ------------------------------------------------------------ müzik

  /** delay: listeye geçmeden önce bekleme (sn); bu arada önceki liste söner (zafer sesi duyulsun diye) */
  playMusic(list: Playlist | null, delay = 0): void {
    this.music.play(list, delay);
  }

  duckMusic(on: boolean): void {
    this.music.setDuck(on ? PAUSE_MUSIC : 1);
  }

  // ------------------------------------------------------------ olaylar

  /** pan: -1..1 (sol..sağ) */
  playerShot(pan = 0, abil?: AbilityMunition): void {
    const key = abil ? MUNITION_SOUND[abil] : 'rocket';
    if (this.fx(key, key, { pan, rate: jitter(key === 'heavyMissile' || key === 'bombDrop' ? 0.03 : 0.04) })) return;
    if (!this.fx('shot', 'playerShot', { pan, rate: 0.93 + Math.random() * 0.14 }))
      this.voice('shot', 0.09, pan, (t, out) => [
        this.osc('triangle', 720, 330, t, 0.06, out),
        this.noise(t, 0.03, 'highpass', 3500, 3500, 0.7, out, 0.25),
      ]);
  }

  wingGun(pan = 0): void {
    this.fx('wingGun', 'wingGun', { pan, rate: jitter(0.04) });
  }

  click(): void {
    this.fx('ui', 'click');
  }

  enemyHit(pan = 0): void {
    if (!this.fx('hit', Math.random() < 0.5 ? 'hitA' : 'hitB', { pan, rate: 0.9 + Math.random() * 0.25 }))
      this.voice('hit', 0.16, pan, (t, out) => [
        this.osc('square', 1500, 850, t, 0.035, out, 0.5),
        this.noise(t, 0.03, 'bandpass', 3200, 2400, 1.2, out, 0.6),
      ]);
  }

  /** mermi sekmesi (fıçı tonosu / zırh) */
  deflect(pan = 0): void {
    this.fx('clang', 'deflect', { pan, rate: 0.9 + Math.random() * 0.3 });
  }

  enemyShot(key: EnemySound, pan = 0): void {
    if (this.fx(key, key, { pan, rate: jitter(0.08) })) return;
    if (!this.fx('enemyShot', 'enemyShot', { pan, rate: 0.9 + Math.random() * 0.2 }))
      this.voice('enemyShot', 0.16, pan, (t, out) => [
        this.osc('sine', 150, 70, t, 0.13, out, 0.8),
        this.noise(t, 0.12, 'lowpass', 700, 250, 0.8, out, 0.7),
      ]);
  }

  /** size: 0 küçük, 1 orta, 2 büyük; drone: dron patlaması (boomSmall). Dron dışındaki küçük ve orta: boomMid */
  explosion(size: BoomSize, pan = 0, drone = false): void {
    const rate = 0.92 + Math.random() * 0.16;
    const key: TuneKey = drone ? 'boomSmall' : size === 2 ? 'boomBig' : 'boomMid';
    if (!this.fx(size === 2 ? 'bigBoom' : 'boom', key, { pan, rate })) this.synthBoom(size, pan);
  }

  /** dosyası olmayan kurulumlar için sentez patlama */
  private synthBoom(size: BoomSize, pan: number): void {
    const len = [0.26, 0.5, 1.1][size];
    const cut = [2400, 1700, 1300][size];
    this.voice('boom', [0.42, 0.6, 0.85][size], pan, (t, out) => [
      this.noise(t, len, 'lowpass', cut, 70 + 250 / (size + 1), 0.8, out),
      size > 0 ? this.osc('sine', 120 - size * 30, 30, t, len * 0.85, out, 0.8) : null,
    ]);
  }

  bombHit(pan = 0): void {
    this.fx('bigBoom', 'bombHit', { pan });
  }

  playerHurt(lostPower = false): void {
    this.fx('hurt', 'hurt');
    if (lostPower) this.fx('misc', 'powerLost', { delay: 0.08 });
  }

  bossWarning(): void {
    this.fx('warn', 'bossWarning');
  }

  lowHp(): void {
    this.fx('misc', 'lowHp');
  }

  /** Öz parçası toplama. step: art arda toplama sırası (0..7), perde yükselir. */
  oz(pan = 0, step = 0): void {
    this.fx('oz', 'oz', { pan, rate: 1 + Math.min(7, Math.max(0, step)) * 0.06 });
  }

  pickup(kind: 'weapon' | 'overdrive' | 'heal', pan = 0): void {
    if (kind === 'overdrive') this.fx('pickup', 'overdrive', { pan });
    else this.fx('pickup', 'pickup', { pan, rate: kind === 'heal' ? 0.9 : 1.1 });
  }

  barrelRoll(pan = 0): void {
    this.fx('misc', 'roll', { pan });
  }

  missionTarget(): void {
    this.fx('misc', 'missionTarget');
  }

  civiliansMarked(): void {
    this.fx('misc', 'civiliansMarked');
  }

  success(): void {
    this.fx('misc', 'success');
  }

  /** Telsiz: konuşma başlarken cızırtı, her satırda kısa sinyal, bitince kapanış cızırtısı */
  radioOpen(): void {
    this.fx('radio', 'radioOpen');
  }

  radioLine(): void {
    this.fx('radio', 'radioLine');
  }

  radioClose(): void {
    this.fx('radio', 'radioClose');
  }

  takeoff(): void {
    this.fx('misc', 'takeoff');
  }

  victory(): void {
    this.fx('misc', 'victory');
  }

  gameOver(): void {
    this.fx('misc', 'gameOver');
  }

  heliArrive(pan = 0): void {
    this.fx('misc', 'heliArrive', { pan });
  }

  bossDeath(pan = 0): void {
    if (!this.fx('bossDeath', 'bossDeath1', { pan })) return this.synthBoom(2, pan);
    this.fx('bigBoom', 'bossDeath2', { pan: -pan, delay: 0.35 });
    this.fx('boom', 'bossDeath3', { pan, delay: 0.8 });
  }

  /** Döngü sesini açar/kapatır (kurtarma helikopteri gibi); düzey TUNE'dan. */
  loop(key: TuneKey, on: boolean): void {
    const ctx = this.ctx;
    const cur = this.loops.get(key);
    if (!ctx || !this.sfxBus) return;
    const vol = TUNE[key].vol;
    if (!on || this.muted) {
      if (!cur) return;
      this.loops.delete(key);
      cur.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
      cur.src.stop(ctx.currentTime + 1.2);
      return;
    }
    if (cur) {
      cur.gain.gain.setTargetAtTime(vol, ctx.currentTime, 0.25);
      return;
    }
    const buf = this.buffers[TUNE[key].sample];
    if (!buf || ctx.state !== 'running') return;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(vol, ctx.currentTime, 0.4);
    src.connect(gain);
    gain.connect(this.sfxBus);
    src.start(ctx.currentTime, Math.random() * buf.duration);
    src.onended = () => gain.disconnect();
    this.loops.set(key, { src, gain });
  }

  stopLoops(): void {
    for (const k of [...this.loops.keys()]) this.loop(k, false);
  }

  /** TUNE kaydını çalar; rate TUNE'daki hızla çarpılır. */
  private fx(kind: Kind, key: TuneKey, o: { pan?: number; rate?: number; delay?: number } = {}): boolean {
    const t: Tune = TUNE[key];
    return this.sample(kind, t.also ? [t.sample, ...t.also] : [t.sample], { vol: t.vol, offset: t.offset, dur: t.dur, rate: (t.rate ?? 1) * (o.rate ?? 1), pan: o.pan, delay: o.delay });
  }

  // ------------------------------------------------------------ örnek çalma

  /** Bir örneği çalar (birden çok ad verilirse yüklü olanlar sırayla); dosya yüklenmemişse false (çağıran sentez yedeğine düşebilir). */
  private sample(kind: Kind, names: SampleName[], o: PlayOpts = {}): boolean {
    const ctx = this.ctx;
    const bus = this.sfxBus;
    const bufs = names.flatMap((n) => this.buffers[n] ?? []);
    const turn = this.turn[kind] ?? 0;
    const buf = bufs[turn % bufs.length];
    if (!ctx || !bus || !buf) return false;
    if (this.muted || ctx.state !== 'running') return true;
    if (this.voices >= MAX_VOICES) return true;
    const t = ctx.currentTime + (o.delay ?? 0);
    if (!o.delay) {
      const prev = this.last[kind];
      if (prev !== undefined && t - prev < MIN_GAP[kind]) return true;
      this.last[kind] = t;
    }
    this.turn[kind] = turn + 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = o.rate ?? 1;
    const g = ctx.createGain();
    const vol = o.vol ?? 1;
    g.gain.setValueAtTime(vol, t);
    let counted = true;
    const release = () => {
      if (counted) this.voices--;
      counted = false;
    };
    if (kind === 'rocket') {
      // kısılan kuyruk ses sınırından düşer: seri ateşte 9 kuyruk birikip patlama ve uyarıları susturuyordu
      this.rocket?.gain.setTargetAtTime(vol * ROCKET_TAIL, t, 0.05);
      this.rocket?.release();
      this.rocket = { gain: g.gain, release };
    }
    const offset = o.offset ?? 0;
    const full = (buf.duration - offset) / (o.rate ?? 1);
    if (o.dur !== undefined && o.dur < full) {
      const fade = Math.min(0.25, o.dur * 0.4);
      g.gain.setValueAtTime(vol, t + o.dur - fade);
      g.gain.linearRampToValueAtTime(0.0001, t + o.dur);
    }
    src.connect(g);
    let tail: AudioNode = g;
    if (o.pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, o.pan));
      g.connect(p);
      tail = p;
    }
    tail.connect(bus);
    src.start(t, offset);
    if (o.dur !== undefined && o.dur < full) src.stop(t + o.dur + 0.02);
    this.voices++;
    src.onended = () => {
      release();
      g.disconnect();
      if (tail !== g) tail.disconnect();
    };
    return true;
  }

  // ------------------------------------------------------------ sentez yardımcıları

  /**
   * Bir sentez sesi başlatır: zarf + pan + ses sayısı/aralık sınırı. build kaynak düğümlerini döner
   * (hepsi bitince ses serbest kalır). Yeni oluşturulan düğümler `out`a bağlanır.
   */
  private voice(kind: Kind, vol: number, pan: number, build: (t: number, out: AudioNode) => (AudioScheduledSourceNode | null)[]): void {
    const ctx = this.ctx;
    const bus = this.synthBus;
    if (!ctx || !bus || this.muted || ctx.state !== 'running') return;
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
      panner.connect(bus);
      tail = panner;
    } else {
      env.connect(bus);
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
  private osc(type: OscillatorType, f0: number, f1: number, t: number, dur: number, out: AudioNode, gain = 1, cutoff = 0): OscillatorNode | null {
    const ctx = this.ctx;
    if (!ctx) return null;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    const g = this.envelope(t, dur, gain);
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

  /** Hızlı atak + üstel sönüm. */
  private envelope(t: number, dur: number, peak: number): GainNode {
    const g = this.ctx!.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    return g;
  }
}

/** rastgele perde: 1 ± r */
function jitter(r: number): number {
  return 1 - r + Math.random() * 2 * r;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
}

export const sfx = new Sfx();
