import { MUSIC, type Playlist } from './bank';
import { MUSIC_LEVEL } from './tuning';

/**
 * Müzik: üç çalma listesi (menü / görev / boss), karışık sırada ve art arda (tek parçalı listede kesintisiz döngü).
 * Parçalar <audio> ile akış hâlinde çalınır (çözülmüş tampon belleği şişirmesin), ses WebAudio
 * GainNode'undan geçer (iOS'ta audio.volume çalışmaz). Liste değişince yumuşak çapraz geçiş (crossfade) yapılır.
 */

const FADE = 1.6;

/** Android medya bildiriminin düğmeleri: Chrome'un kendiliğinden gösterdikleri boş işleyiciye bağlanır (basınca bir şey olmaz). */
const LOCKED_ACTIONS = ['play', 'pause', 'stop', 'seekto'] as const;
/** İşleyici bağlanınca Chrome bunları bildirime yeni düğme olarak ekliyordu: boş bırakılır ki görünmesinler. */
const HIDDEN_ACTIONS = ['previoustrack', 'nexttrack', 'seekbackward', 'seekforward'] as const;

/**
 * Telefonda Chrome, <audio> çalarken bir medya bildirimi gösterir; düğmeleri müziği duraklatıp
 * sarabiliyordu. Bildirim kalır ama düğmeleri etkisizdir: müzik oyunun elinde kalır.
 */
function lockMediaSession(): void {
  const ms = typeof navigator !== 'undefined' ? navigator.mediaSession : undefined;
  if (!ms) return;
  const set = (a: string, h: MediaSessionActionHandler | null) => {
    try {
      ms.setActionHandler(a as MediaSessionAction, h);
    } catch {
      /* bu tarayıcı o eylemi tanımıyor */
    }
  };
  for (const a of LOCKED_ACTIONS) set(a, () => {});
  for (const a of HIDDEN_ACTIONS) set(a, null);
}

/** parçanın düzey çarpanı (tuning.ts MUSIC_LEVEL) */
const levelOf = (url: string): number => Object.entries(MUSIC_LEVEL).find(([frag]) => url.includes(frag))?.[1] ?? 1;

interface Deck {
  el: HTMLAudioElement;
  gain: GainNode;
  level: number;
  fadeTimer?: ReturnType<typeof setTimeout>;
}

/** Ses parametresini zıplatmadan geçerli değerinden hedefe yumuşakça çeker (crossfade / duck). */
function rampGain(param: AudioParam, now: number, target: number, dur: number): void {
  const cur = param.value;
  param.cancelScheduledValues(now);
  param.setValueAtTime(cur, now);
  param.linearRampToValueAtTime(target, now + Math.max(0.02, dur));
}

export class Music {
  private want: Playlist | null = null;
  private cur: { list: Playlist; deck: Deck } | null = null;
  /** sönmekte olan eski parçalar: arka plana geçilince hemen boşaltılır */
  private fading = new Set<Deck>();
  /** liste başına karışık sıra ve sıradaki indeks */
  private order: Record<Playlist, string[]> = { menu: [], game: [], boss: [] };
  private pos: Record<Playlist, number> = { menu: 0, game: 0, boss: 0 };
  private duck = 1;
  private timer: ReturnType<typeof setTimeout> | null = null;
  /** sayfa arka planda: müzik tamamen boşaltılır (ses ve Android medya bildirimi kalmasın) */
  private hidden = false;
  /** arka plana alınırken çalan parça ve saniyesi: geri gelince oradan sürer */
  private resumeAt: { list: Playlist; url: string; t: number } | null = null;

  constructor(
    private ctx: () => AudioContext | null,
    private bus: () => AudioNode | null,
  ) {}

  /**
   * Hangi listenin çalması gerektiği (null = sus). Aynı liste sürüyorsa dokunulmaz.
   * delay > 0: önce susar, liste bu kadar sn sonra başlar (zafer/yenilgi sesi duyulsun diye).
   */
  play(list: Playlist | null, delay = 0): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    if (delay > 0 && list && this.cur?.list !== list) {
      this.want = null;
      this.sync();
      this.timer = setTimeout(() => {
        this.timer = null;
        this.play(list);
      }, delay * 1000);
      return;
    }
    this.want = list;
    this.sync();
  }

  /** Duraklatmada müzik kısılır (0..1). */
  setDuck(k: number): void {
    this.duck = k;
    const ctx = this.ctx();
    if (ctx && this.cur) rampGain(this.cur.deck.gain.gain, ctx.currentTime, k * this.cur.deck.level, 0.25);
  }

  /**
   * Sayfa arka plana alındı / geri geldi. Gizlenince <audio> durdurulup kaynağı boşaltılır:
   * yalnız duraklatmak Chrome'un medya bildirimini (ileri-geri düğmeleriyle) bırakır.
   */
  setHidden(h: boolean): void {
    if (h === this.hidden) return;
    this.hidden = h;
    if (h) {
      for (const d of this.fading) this.unload(d);
      this.fading.clear();
      if (this.cur) {
        const { list, deck } = this.cur;
        if (deck.el.src) this.resumeAt = { list, url: deck.el.src, t: deck.el.currentTime };
        this.unload(deck);
        this.cur = null;
      }
      return;
    }
    this.sync();
  }

  /** Ses bağlamı açılınca (ilk jest) bekleyen listeyi başlatır. */
  sync(): void {
    const ctx = this.ctx();
    const bus = this.bus();
    if (this.hidden || !ctx || !bus || ctx.state !== 'running') return;
    // boss listesi boşsa (ses dosyası yoksa) normal görev müziğini kesmeden sürdür
    const target: Playlist | null = this.want === 'boss' && !MUSIC.boss.length ? 'game' : this.want;
    if (this.cur?.list === target && target) return;
    if (this.cur) this.fadeOut(this.cur.deck);
    this.cur = null;
    const r = this.resumeAt;
    this.resumeAt = null;
    if (target && MUSIC[target].length) {
      if (r && r.list === target) this.start(target, r.url, r.t);
      else this.start(target);
    }
  }

  private nextUrl(list: Playlist): string {
    const src = MUSIC[list];
    if (this.pos[list] >= this.order[list].length) {
      const last = this.order[list][this.order[list].length - 1];
      const o = [...src];
      for (let i = o.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [o[i], o[j]] = [o[j]!, o[i]!];
      }
      // yeni turun ilk parçası bir öncekinin son parçası olmasın
      if (o.length > 1 && o[0] === last) [o[0], o[1]] = [o[1]!, o[0]!];
      this.order[list] = o;
      this.pos[list] = 0;
    }
    return this.order[list][this.pos[list]++]!;
  }

  private start(list: Playlist, url?: string, offset = 0): void {
    const ctx = this.ctx()!;
    const src = url ?? this.nextUrl(list);
    const el = new Audio(src);
    el.preload = 'auto';
    // tek parçalı listeler (ör. boss savaşı müziği) yeniden yükleme boşluğu olmadan kesintisiz döner
    el.loop = MUSIC[list].length === 1;
    if (offset > 0) el.currentTime = offset;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, ctx.currentTime);
    ctx.createMediaElementSource(el).connect(gain);
    gain.connect(this.bus()!);
    const deck: Deck = { el, gain, level: levelOf(src) };
    this.cur = { list, deck };
    el.addEventListener('ended', () => {
      if (this.cur?.deck !== deck) return;
      gain.disconnect();
      this.cur = null;
      this.sync();
    });
    el.addEventListener('error', () => {
      if (this.cur?.deck === deck) this.cur = null;
    });
    void el.play().then(
      () => {
        if (this.cur?.deck !== deck) return;
        lockMediaSession();
        rampGain(gain.gain, ctx.currentTime, this.duck * deck.level, FADE);
      },
      () => {
        // tarayıcı engelledi: bir sonraki jestte yeniden denenir
        if (this.cur?.deck === deck) this.cur = null;
      },
    );
  }

  private fadeOut(d: Deck): void {
    const ctx = this.ctx();
    if (!ctx) {
      this.unload(d);
      return;
    }
    this.fading.add(d);
    rampGain(d.gain.gain, ctx.currentTime, 0, FADE);
    d.fadeTimer = setTimeout(() => {
      this.fading.delete(d);
      this.unload(d);
    }, FADE * 1000 + 150);
  }

  private unload(d: Deck): void {
    if (d.fadeTimer) {
      clearTimeout(d.fadeTimer);
      d.fadeTimer = undefined;
    }
    d.el.pause();
    d.el.removeAttribute('src');
    d.el.load();
    d.gain.disconnect();
  }
}
