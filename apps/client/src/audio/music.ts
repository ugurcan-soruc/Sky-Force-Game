import { MUSIC, type Playlist } from './bank';

/**
 * Müzik: iki çalma listesi (menü / görev), karışık sırada ve art arda.
 * Parçalar <audio> ile akış hâlinde çalınır (çözülmüş tampon belleği şişirmesin), ses WebAudio
 * GainNode'undan geçer (iOS'ta audio.volume çalışmaz). Liste değişince kısa çapraz geçiş yapılır.
 */

const FADE = 1.2;

interface Deck {
  el: HTMLAudioElement;
  gain: GainNode;
}

export class Music {
  private want: Playlist | null = null;
  private cur: { list: Playlist; deck: Deck } | null = null;
  /** liste başına karışık sıra ve sıradaki indeks */
  private order: Record<Playlist, string[]> = { menu: [], game: [] };
  private pos: Record<Playlist, number> = { menu: 0, game: 0 };
  private duck = 1;
  private timer: ReturnType<typeof setTimeout> | null = null;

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
    if (ctx && this.cur) this.cur.deck.gain.gain.setTargetAtTime(k, ctx.currentTime, 0.15);
  }

  /** Ses bağlamı açılınca (ilk jest) bekleyen listeyi başlatır. */
  sync(): void {
    const ctx = this.ctx();
    const bus = this.bus();
    if (!ctx || !bus || ctx.state !== 'running') return;
    if (this.cur?.list === this.want && this.want) return;
    if (this.cur) this.fadeOut(this.cur.deck);
    this.cur = null;
    if (this.want && MUSIC[this.want].length) this.start(this.want);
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

  private start(list: Playlist): void {
    const ctx = this.ctx()!;
    const el = new Audio(this.nextUrl(list));
    el.preload = 'auto';
    const gain = ctx.createGain();
    gain.gain.value = 0;
    ctx.createMediaElementSource(el).connect(gain);
    gain.connect(this.bus()!);
    const deck: Deck = { el, gain };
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
      () => gain.gain.setTargetAtTime(this.duck, ctx.currentTime, FADE / 3),
      () => {
        // tarayıcı engelledi: bir sonraki jestte yeniden denenir
        if (this.cur?.deck === deck) this.cur = null;
      },
    );
  }

  private fadeOut(d: Deck): void {
    const ctx = this.ctx();
    if (!ctx) return;
    d.gain.gain.cancelScheduledValues(ctx.currentTime);
    d.gain.gain.setTargetAtTime(0, ctx.currentTime, FADE / 4);
    setTimeout(() => {
      d.el.pause();
      d.el.removeAttribute('src');
      d.el.load();
      d.gain.disconnect();
    }, FADE * 1000 + 200);
  }
}
