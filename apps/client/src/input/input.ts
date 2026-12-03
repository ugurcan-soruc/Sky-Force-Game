import type { InputFrame } from '@gokkubbe/shared';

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
  enabled = false;
  sensitivity = 1.15;

  constructor(private el: HTMLElement, private unitsPerPx: () => number) {
    el.addEventListener('pointerdown', (e) => {
      if (!this.enabled || this.pointerId !== null) return;
      // arayüz düğmeleri: işaretçi yakalanırsa tıklama düğmeye ulaşmıyordu (duraklat tuşu çalışmıyordu)
      if ((e.target as Element | null)?.closest?.('button, a, input, .interactive, .pause')) return;
      this.pointerId = e.pointerId;
      this.last = { x: e.clientX, y: e.clientY };
      el.setPointerCapture?.(e.pointerId);
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.pointerId) return;
      const k = this.unitsPerPx() * this.sensitivity;
      this.dragX += (e.clientX - this.last.x) * k;
      this.dragZ += -(e.clientY - this.last.y) * k * 1.25;
      this.last = { x: e.clientX, y: e.clientY };
    });
    const up = (e: PointerEvent) => {
      if (e.pointerId === this.pointerId) this.pointerId = null;
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    window.addEventListener('keydown', (e) => this.keys.add(e.code));
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
  }

  private axis(neg: string[], pos: string[]): number {
    return (pos.some((k) => this.keys.has(k)) ? 1 : 0) - (neg.some((k) => this.keys.has(k)) ? 1 : 0);
  }

  /** Bu adımın girişi. Sürükleme birikimi tüketilir. */
  frame(): InputFrame {
    const f: InputFrame = {
      dragX: this.dragX,
      dragZ: this.dragZ,
      axisX: this.axis(['KeyA', 'ArrowLeft'], ['KeyD', 'ArrowRight']),
      axisZ: this.axis(['KeyS', 'ArrowDown'], ['KeyW', 'ArrowUp']),
    };
    this.dragX = 0;
    this.dragZ = 0;
    return f;
  }

  reset(): void {
    this.dragX = this.dragZ = 0;
    this.pointerId = null;
    this.keys.clear();
  }
}
