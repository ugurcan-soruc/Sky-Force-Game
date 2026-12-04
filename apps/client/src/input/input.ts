import type { InputFrame } from '@gokpence/shared';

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

/**
 * Girdi: yüzen joystick (dokunmatik ve fare) + klavye (WASD/oklar, Boşluk/Shift, B/E/Enter, Esc).
 * - Joystick: parmağın/farenin basıldığı yerde taban belirir; tabandan ne kadar uzaklaşılırsa uçak o hızla
 *   o yöne gider (tam itişte klavye hızı). Çok uzaklaşınca taban peşinden gelir. Bırakınca uçak durur.
 * - İkinci parmak (düğmeler dışında bir yere dokunma): irtifa değiştirir.
 * (Eski göreli sürükleme `dragX/dragZ` simülasyonda duruyor; girdi artık yalnızca eksen gönderiyor.)
 */
/** joystick yarıçapı (px) ve ölü bölge (0..1) */
const JOY_RADIUS = 56;
const JOY_DEAD = 0.12;
export class Input {
  private dragX = 0;
  private dragZ = 0;
  private keys = new Set<string>();
  private pointerId: number | null = null;
  private last = { x: 0, y: 0 };
  /** tek seferlik komutlar: bir sonraki adımda tüketilir */
  private altPending = false;
  private bombPending = false;
  private abilityQueued = false;
  private tapStart = { x: 0, y: 0, t: 0 };
  private tapMaxDist = 0;
  private lastTapAt = 0;
  enabled = false;
  sensitivity = 1.15;
  /** joystick (dokunmatik): taban merkezi ve -1..1 eksen */
  private joy: { base: { x: number; y: number }; ax: number; az: number } | null = null;
  private joyEl: HTMLDivElement;
  private knobEl: HTMLDivElement;

  constructor(private el: HTMLElement, private unitsPerPx: () => number) {
    this.joyEl = document.createElement('div');
    this.joyEl.className = 'joy';
    this.knobEl = document.createElement('div');
    this.knobEl.className = 'joy-knob';
    this.joyEl.appendChild(this.knobEl);
    el.appendChild(this.joyEl);

    el.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return;
      // arayüz düğmeleri: işaretçi yakalanırsa tıklama düğmeye ulaşmıyordu (duraklat tuşu çalışmıyordu)
      if ((e.target as Element | null)?.closest?.('button, a, input, .interactive, .pause')) return;
      // ikinci parmak: irtifa değiştir (hareket ilk parmakla sürer)
      if (this.pointerId !== null) {
        if (e.pointerType === 'touch' && e.pointerId !== this.pointerId) this.altPending = true;
        return;
      }
      this.pointerId = e.pointerId;
      this.last = { x: e.clientX, y: e.clientY };
      this.tapStart = { x: e.clientX, y: e.clientY, t: performance.now() };
      this.tapMaxDist = 0;
      this.joy = { base: { x: e.clientX, y: e.clientY }, ax: 0, az: 0 };
      this.showJoy();
      try {
        el.setPointerCapture?.(e.pointerId);
      } catch {
        // işaretçi çoktan bırakılmış (ör. çok kısa dokunuş): yakalama gerekmez
      }
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.pointerId) return;
      if (this.joy) this.moveJoy(e.clientX, e.clientY);
      this.tapMaxDist = Math.max(this.tapMaxDist, Math.hypot(e.clientX - this.tapStart.x, e.clientY - this.tapStart.y));
    });
    const up = (e: PointerEvent) => {
      if (e.pointerId !== this.pointerId) return;
      this.pointerId = null;
      this.endJoy();
      if (!this.enabled || e.type !== 'pointerup') return;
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
      // Boşluk: özel yetenek (fıçı tonosu); Shift: irtifa
      if (e.code === 'Space') {
        this.triggerAbility();
        e.preventDefault();
      }
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        this.altPending = true;
        e.preventDefault();
      }
      if (e.code === 'KeyB' || e.code === 'KeyE' || e.code === 'Enter') this.bombPending = true;
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
  }

  private moveJoy(x: number, y: number): void {
    const j = this.joy!;
    let dx = x - j.base.x;
    let dy = y - j.base.y;
    const d = Math.hypot(dx, dy);
    // parmak tabandan çok uzaklaşırsa taban peşinden gelir (yön değişimi hep hızlı kalır)
    if (d > JOY_RADIUS) {
      j.base.x = x - (dx / d) * JOY_RADIUS;
      j.base.y = y - (dy / d) * JOY_RADIUS;
      dx = x - j.base.x;
      dy = y - j.base.y;
    }
    const m = Math.min(1, Math.hypot(dx, dy) / JOY_RADIUS);
    const k = m < JOY_DEAD ? 0 : (m - JOY_DEAD) / (1 - JOY_DEAD) / Math.max(1e-6, m);
    j.ax = (dx / JOY_RADIUS) * k;
    j.az = (-dy / JOY_RADIUS) * k;
    this.showJoy(dx, dy);
  }

  private showJoy(dx = 0, dy = 0): void {
    const j = this.joy;
    if (!j) return;
    const r = this.el.getBoundingClientRect();
    this.joyEl.style.display = 'block';
    this.joyEl.style.left = `${j.base.x - r.left}px`;
    this.joyEl.style.top = `${j.base.y - r.top}px`;
    this.knobEl.style.transform = `translate(${dx}px, ${dy}px)`;
  }

  private endJoy(): void {
    this.joy = null;
    this.joyEl.style.display = 'none';
  }

  /** Özel yeteneği bir sonraki simülasyon karesi için sıraya alır. */
  triggerAbility(): void {
    if (this.enabled) this.abilityQueued = true;
  }

  private axis(neg: string[], pos: string[]): number {
    return (pos.some((k) => this.keys.has(k)) ? 1 : 0) - (neg.some((k) => this.keys.has(k)) ? 1 : 0);
  }

  /** Bu adımın girişi. Sürükleme birikimi ve yetenek tetiklemesi tüketilir. */
  frame(): InputFrame {
    const f: InputFrame = {
      dragX: this.dragX,
      dragZ: this.dragZ,
      axisX: clamp1(this.axis(['KeyA', 'ArrowLeft'], ['KeyD', 'ArrowRight']) + (this.joy?.ax ?? 0)),
      axisZ: clamp1(this.axis(['KeyS', 'ArrowDown'], ['KeyW', 'ArrowUp']) + (this.joy?.az ?? 0)),
      altToggle: this.altPending,
      bomb: this.bombPending,
      ability: this.abilityQueued,
    };
    this.dragX = 0;
    this.dragZ = 0;
    this.altPending = false;
    this.bombPending = false;
    this.abilityQueued = false;
    return f;
  }

  /** Ekrandaki ▲/▼ düğmesi */
  toggleAltitude(): void {
    if (this.enabled) this.altPending = true;
  }

  /** Ekrandaki bomba düğmesi */
  dropBomb(): void {
    if (this.enabled) this.bombPending = true;
  }

  reset(): void {
    this.dragX = this.dragZ = 0;
    this.pointerId = null;
    this.endJoy();
    this.altPending = this.bombPending = false;
    this.abilityQueued = false;
    this.lastTapAt = 0;
    this.keys.clear();
  }
}

function clamp1(v: number): number {
  return v < -1 ? -1 : v > 1 ? 1 : v;
}
