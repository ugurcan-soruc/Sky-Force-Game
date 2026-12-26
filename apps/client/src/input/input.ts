import type { BoostKind, ConsumableKind, InputFrame } from '@gokpence/shared';

/** WebView/sekme arka plana geçtiğinde veya odak kaybında oyunu duraklatır. */
export function bindWebViewPause(
  win: { addEventListener: Window['addEventListener'] },
  doc: { hidden: boolean; addEventListener: Document['addEventListener'] },
  onPause: () => void,
): void {
  doc.addEventListener('visibilitychange', () => {
    if (doc.hidden) onPause();
  });
  win.addEventListener('pagehide', onPause);
  win.addEventListener('blur', onPause);
}

/** Gemi parmağın en az bu kadar px YUKARISINDA durur: parmak geminin arkasında kalır, gemiyi örtmez. */
export const TOUCH_OFFSET_PX = 70;
/** Dokunuş anındaki parmak-gemi ofseti hedef ofsete bu sürede (ms) yumuşakça geçer: gemi ileri ışınlanmaz. */
export const TOUCH_SETTLE_MS = 280;
/** Gemiye başlama dokunuşunun kabul edildiği yarıçap (px) */
export const SHIP_HIT_PX = 50;

/**
 * Ekran eylem düğmesi (yetenek, kalkan) işleyicileri. Eylem pointerdown'da tetiklenir: mobil tarayıcılar ekranda başka
 * parmak varken (gemi sürülürken) ikinci parmağın dokunuşuna click üretmez. Dokunuş/farenin ardından gelen click (detail >= 1)
 * yok sayılır; klavyeyle (odaklı düğmede Enter/Boşluk) gelen click (detail 0) eylemi tetikler.
 */
export function pressAction(action: () => void) {
  return {
    onPointerDown: (e: { button: number; stopPropagation(): void }) => {
      e.stopPropagation();
      if (e.button === 0) action();
    },
    onClick: (e: { detail: number; currentTarget: { blur(): void } }) => {
      e.currentTarget.blur();
      if (e.detail === 0) action();
    },
  };
}

/** güçlendirme aç/kapa tuşları (üst sıra ve sayı takımı) */
const BOOST_KEYS: Record<string, BoostKind> = { Digit1: 'overdrive', Digit2: 'power', Digit3: 'pierce', Numpad1: 'overdrive', Numpad2: 'power', Numpad3: 'pierce' };

const MOVE_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

/** Denetleyicinin sağladığı geri çağırımlar (koordinatlar sahne öğesine göre px) */
export interface InputHooks {
  /** ekran noktası -> dünya (x, z); sahne hazır değilse null */
  toWorld: (px: number, py: number) => { x: number; z: number } | null;
  /** nokta geminin ekran konumuna yeterince yakın mı (başlama kapısı) */
  shipHit?: (px: number, py: number) => boolean;
  /** başlama kapısı açıkken gemiye dokunuldu ya da hareket tuşuna basıldı */
  onStart?: () => void;
  /** geminin ekran konumu (px); yoksa ofset doğrudan TOUCH_OFFSET_PX yukarısı olur */
  shipScreen?: () => { x: number; y: number } | null;
}

/**
 * Girdi: göreli takip (dokunmatik ve fare) + klavye (WASD/oklar, Boşluk, B = kalkan, 1/2/3 = güçlendirme aç/kapa, Esc).
 * - Dokunuş anında parmak-gemi ekran ofseti alınır; hedef = parmak + ofset (dünya koordinatına çevrilmiş). Gemi dokunuşla
 *   yerinden sıçramaz, parmak ne kadar giderse o kadar gider. Parmak gemiye TOUCH_OFFSET_PX'ten yakın ya da önündeyse ofsetin
 *   dikey payı TOUCH_SETTLE_MS içinde yumuşakça TOUCH_OFFSET_PX'e açılır: parmak geminin arkasında kalır.
 *   Parmak durunca hedef korunur (ekran konumu sabit; harita kaydıkça dünya hedefi de kayar). Bırakınca hedef kalkar, gemi durur.
 * - Başlama kapısı (`gate`): açıkken yalnız gemiye dokunuş (ya da hareket tuşu) görevi başlatır; o dokunuş sürüklemeye döner.
 * (Eski göreli sürükleme `dragX/dragZ` simülasyonda duruyor; girdi bunları 0 gönderir.)
 */
export class Input {
  private keys = new Set<string>();
  private pointerId: number | null = null;
  /** parmağın sahne içindeki son konumu (hedef her kare buradan yeniden hesaplanır) */
  private finger: { x: number; y: number } | null = null;
  /** dokunuş anındaki parmak -> gemi ekran ofseti ve yerleşeceği ofset (px) */
  private offset0 = { x: 0, y: -TOUCH_OFFSET_PX };
  private offsetY1 = -TOUCH_OFFSET_PX;
  private touchAt = 0;
  /** tek seferlik komutlar: bir sonraki adımda tüketilir */
  /** sıradaki sarf kullanımları (kalkan) */
  private consumablePending = new Set<ConsumableKind>();
  private boostPending = new Set<BoostKind>();
  private abilityQueued = false;
  private tapStart = { x: 0, y: 0, t: 0 };
  private tapMaxDist = 0;
  private lastTapAt = 0;
  /** bu dokunuş görevi başlattı: çift dokunuş sayımına girmez */
  private startedTap = false;
  enabled = false;
  /** başlama kapısı: true iken dokunuş yalnız gemiye isabet ederse kabul edilir */
  gate = false;
  sensitivity = 1.15;

  constructor(private el: HTMLElement, private hooks: InputHooks) {
    el.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return;
      // arayüz düğmeleri: işaretçi yakalanırsa tıklama düğmeye ulaşmıyordu (duraklat tuşu çalışmıyordu)
      if ((e.target as Element | null)?.closest?.('button, a, input, .interactive, .pause')) return;
      // ikinci parmak yok sayılır (hareket ilk parmakla sürer)
      if (this.pointerId !== null) return;
      const pt = this.local(e.clientX, e.clientY);
      const wasGated = this.gate;
      if (wasGated && !this.hooks.shipHit?.(pt.x, pt.y)) return;
      this.pointerId = e.pointerId;
      this.finger = pt;
      const ship = this.hooks.shipScreen?.() ?? null;
      this.offset0 = ship ? { x: ship.x - pt.x, y: ship.y - pt.y } : { x: 0, y: -TOUCH_OFFSET_PX };
      this.offsetY1 = Math.min(this.offset0.y, -TOUCH_OFFSET_PX);
      this.touchAt = performance.now();
      this.tapStart = { x: e.clientX, y: e.clientY, t: performance.now() };
      this.tapMaxDist = 0;
      this.startedTap = wasGated;
      try {
        el.setPointerCapture?.(e.pointerId);
      } catch {
        // işaretçi çoktan bırakılmış (ör. çok kısa dokunuş): yakalama gerekmez
      }
      if (wasGated) this.start();
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.pointerId) return;
      this.finger = this.local(e.clientX, e.clientY);
      this.tapMaxDist = Math.max(this.tapMaxDist, Math.hypot(e.clientX - this.tapStart.x, e.clientY - this.tapStart.y));
    });
    const up = (e: PointerEvent) => {
      if (e.pointerId !== this.pointerId) return;
      this.pointerId = null;
      this.finger = null;
      if (!this.enabled || e.type !== 'pointerup') return;
      if (this.startedTap) {
        this.startedTap = false;
        this.lastTapAt = 0;
        return;
      }
      const now = performance.now();
      const dist = Math.max(this.tapMaxDist, Math.hypot(e.clientX - this.tapStart.x, e.clientY - this.tapStart.y));
      if (dist < 14 && now - this.tapStart.t < 240) {
        if (this.lastTapAt > 0 && now - this.lastTapAt <= 260) {
          this.triggerAbility();
          this.lastTapAt = 0;
        } else {
          this.lastTapAt = now;
        }
      } else {
        this.lastTapAt = 0;
      }
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code);
      if (!this.enabled || e.repeat) return;
      // başlama kapısı: hareket tuşu görevi başlatır; Boşluk/B kapı açılana dek yok sayılır
      if (this.gate) {
        if (MOVE_KEYS.includes(e.code)) this.start();
        return;
      }
      // Boşluk: özel yetenek (fıçı tonosu)
      if (e.code === 'Space') {
        this.triggerAbility();
        e.preventDefault();
      }
      if (e.code === 'KeyB') this.consumablePending.add('shield');
      const boost = BOOST_KEYS[e.code];
      if (boost) this.boostPending.add(boost);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
  }

  private start(): void {
    this.gate = false;
    this.hooks.onStart?.();
  }

  /** istemci koordinatı -> sahne öğesine göre px */
  private local(cx: number, cy: number): { x: number; y: number } {
    const r = this.el.getBoundingClientRect();
    return { x: cx - r.left, y: cy - r.top };
  }

  /** Özel yeteneği bir sonraki simülasyon karesi için sıraya alır. */
  triggerAbility(): void {
    if (this.enabled) this.abilityQueued = true;
  }

  private axis(neg: string[], pos: string[]): number {
    return (pos.some((k) => this.keys.has(k)) ? 1 : 0) - (neg.some((k) => this.keys.has(k)) ? 1 : 0);
  }

  /** Bu adımın girişi. Hedef parmağın o anki ekran konumu + dokunuş ofsetinden türetilir; yetenek tüketilir. */
  frame(): InputFrame {
    const f: InputFrame = {
      dragX: 0,
      dragZ: 0,
      axisX: this.axis(['KeyA', 'ArrowLeft'], ['KeyD', 'ArrowRight']),
      axisZ: this.axis(['KeyS', 'ArrowDown'], ['KeyW', 'ArrowUp']),
      shield: this.consumablePending.has('shield'),
      ability: this.abilityQueued,
    };
    if (this.boostPending.size) f.boosts = [...this.boostPending];
    if (this.finger) {
      const k = Math.min(1, Math.max(0, (performance.now() - this.touchAt) / TOUCH_SETTLE_MS));
      const ease = k * k * (3 - 2 * k);
      const oy = this.offset0.y + (this.offsetY1 - this.offset0.y) * ease;
      const t = this.hooks.toWorld(this.finger.x + this.offset0.x, this.finger.y + oy);
      if (t) {
        f.targetX = t.x;
        f.targetZ = t.z;
      }
    }
    this.consumablePending.clear();
    this.boostPending.clear();
    this.abilityQueued = false;
    return f;
  }

  /** Ekrandaki sarf düğmeleri: kalkanı bir sonraki simülasyon karesi için sıraya alır. */
  useConsumable(kind: ConsumableKind): void {
    if (this.enabled) this.consumablePending.add(kind);
  }

  /** Ekrandaki güçlendirme düğmeleri: bir sonraki simülasyon karesinde açar ya da kapatır. */
  toggleBoost(kind: BoostKind): void {
    if (this.enabled) this.boostPending.add(kind);
  }

  /** Gemi yerinden oynatıldı (etap geçişi): basılı parmak bırakılmadan sürükleme geminin yeni yerinden sürer, sıradaki komutlar silinir */
  reanchor(): void {
    this.consumablePending.clear();
    this.boostPending.clear();
    this.abilityQueued = false;
    const ship = this.finger && this.hooks.shipScreen?.();
    if (!this.finger || !ship) return;
    this.offset0 = { x: ship.x - this.finger.x, y: ship.y - this.finger.y };
    this.offsetY1 = Math.min(this.offset0.y, -TOUCH_OFFSET_PX);
    this.touchAt = performance.now();
  }

  reset(): void {
    this.pointerId = null;
    this.finger = null;
    this.startedTap = false;
    this.consumablePending.clear();
    this.boostPending.clear();
    this.abilityQueued = false;
    this.lastTapAt = 0;
    this.keys.clear();
  }
}
