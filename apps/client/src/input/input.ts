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
 * Sürükleme (dokunmatik/fare) + klavye. Sürükleme göreli: parmağın kaydığı kadar uçak kayar.
 * `unitsPerPx`: ekrandaki 1 pikselin oyun alanında kaç birim olduğu (sahne genişliğine göre).
 */
export class Input {
  private dragX = 0;
  private dragZ = 0;
  private keys = new Set<string>();
  private pointerId: number | null = null;
  private last = { x: 0, y: 0 };
  private abilityQueued = false;
  private tapStart = { x: 0, y: 0, t: 0 };
  private tapMaxDist = 0;
  private lastTapAt = 0;
  enabled = false;
  sensitivity = 1.15;

  constructor(private el: HTMLElement, private unitsPerPx: () => number) {
    el.addEventListener('pointerdown', (e) => {
      if (!this.enabled || this.pointerId !== null) return;
      // arayüz düğmeleri: işaretçi yakalanırsa tıklama düğmeye ulaşmıyordu (duraklat tuşu çalışmıyordu)
      if ((e.target as Element | null)?.closest?.('button, a, input, .interactive, .pause')) return;
      this.pointerId = e.pointerId;
      this.last = { x: e.clientX, y: e.clientY };
      this.tapStart = { x: e.clientX, y: e.clientY, t: performance.now() };
      this.tapMaxDist = 0;
      el.setPointerCapture?.(e.pointerId);
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.pointerId) return;
      const k = this.unitsPerPx() * this.sensitivity;
      this.dragX += (e.clientX - this.last.x) * k;
      this.dragZ += -(e.clientY - this.last.y) * k * 1.25;
      this.last = { x: e.clientX, y: e.clientY };
      this.tapMaxDist = Math.max(this.tapMaxDist, Math.hypot(e.clientX - this.tapStart.x, e.clientY - this.tapStart.y));
    });
    const up = (e: PointerEvent) => {
      if (e.pointerId !== this.pointerId) return;
      this.pointerId = null;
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
      if (this.enabled && !e.repeat && (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight')) {
        this.triggerAbility();
      }
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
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
      axisX: this.axis(['KeyA', 'ArrowLeft'], ['KeyD', 'ArrowRight']),
      axisZ: this.axis(['KeyS', 'ArrowDown'], ['KeyW', 'ArrowUp']),
      ability: this.abilityQueued,
    };
    this.dragX = 0;
    this.dragZ = 0;
    this.abilityQueued = false;
    return f;
  }

  reset(): void {
    this.dragX = this.dragZ = 0;
    this.pointerId = null;
    this.abilityQueued = false;
    this.lastTapAt = 0;
    this.keys.clear();
  }
}
