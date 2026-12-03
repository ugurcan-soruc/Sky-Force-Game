import { describe, expect, it, vi } from 'vitest';
import { Input } from '../src/input/input';

function createHarness() {
  const el = new EventTarget() as unknown as HTMLElement & { setPointerCapture?: (id: number) => void };
  el.setPointerCapture = vi.fn();
  const win = new EventTarget();
  vi.stubGlobal('window', win);
  const input = new Input(el, () => 0.1);
  input.enabled = true;
  return { el: el as unknown as EventTarget, input };
}

function pointerEvent(type: string, pointerId: number, clientX: number, clientY: number): Event {
  const e = new Event(type) as Event & { pointerId: number; clientX: number; clientY: number };
  e.pointerId = pointerId;
  e.clientX = clientX;
  e.clientY = clientY;
  return e;
}

describe('Input (mobil dokunmatik)', () => {
  it('çoklu dokunmada ikinci parmağı yoksayar ve yalnızca aktif pointerId sürüklemesini izler', () => {
    const { el, input } = createHarness();
    el.dispatchEvent(pointerEvent('pointerdown', 1, 100, 200));
    el.dispatchEvent(pointerEvent('pointerdown', 2, 300, 400));
    el.dispatchEvent(pointerEvent('pointermove', 2, 350, 450));
    el.dispatchEvent(pointerEvent('pointermove', 1, 120, 190));

    const f = input.frame();
    expect(f.dragX).toBeCloseTo(20 * 0.1 * input.sensitivity, 5);
    expect(f.dragZ).toBeCloseTo(10 * 0.1 * input.sensitivity * 1.25, 5);
  });

  it('reset() biriken sürüklemeyi ve aktif pointerId durumunu sıfırlar', () => {
    const { el, input } = createHarness();
    el.dispatchEvent(pointerEvent('pointerdown', 1, 100, 200));
    el.dispatchEvent(pointerEvent('pointermove', 1, 150, 200));

    input.reset();
    const afterReset = input.frame();
    expect(afterReset.dragX).toBe(0);
    expect(afterReset.dragZ).toBe(0);

    // Arka plandan döndükten sonra yeni dokunma sorunsuz çalışır
    el.dispatchEvent(pointerEvent('pointerdown', 3, 50, 100));
    el.dispatchEvent(pointerEvent('pointermove', 3, 60, 100));
    const f = input.frame();
    expect(f.dragX).toBeCloseTo(10 * 0.1 * input.sensitivity, 5);
  });
});
