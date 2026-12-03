import { describe, expect, it, vi } from 'vitest';
import { Input, bindWebViewPause } from '../src/input/input';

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

  it('triggerAbility() ve Space tuşu tek karelik ability: true üretir', () => {
    const { input } = createHarness();
    input.triggerAbility();
    expect(input.frame().ability).toBe(true);
    expect(input.frame().ability).toBe(false);

    const key = new Event('keydown') as Event & { code: string; repeat: boolean };
    key.code = 'Space';
    key.repeat = false;
    window.dispatchEvent(key);
    expect(input.frame().ability).toBe(true);
    expect(input.frame().ability).toBe(false);
  });

  it('kısa çift dokunma ability: true üretir, sürükleme sonrası dokunma üretmez', () => {
    const { el, input } = createHarness();
    // 1. kısa dokunuş
    el.dispatchEvent(pointerEvent('pointerdown', 1, 100, 200));
    el.dispatchEvent(pointerEvent('pointerup', 1, 104, 202));
    expect(input.frame().ability).toBe(false);

    // 2. kısa dokunuş -> çift dokunma tetiklenir
    el.dispatchEvent(pointerEvent('pointerdown', 1, 105, 203));
    el.dispatchEvent(pointerEvent('pointerup', 1, 106, 204));
    expect(input.frame().ability).toBe(true);

    // sürükleme (> 20px) + ardından tek dokunuş çift dokunma sayılmaz
    el.dispatchEvent(pointerEvent('pointerdown', 2, 100, 200));
    el.dispatchEvent(pointerEvent('pointerup', 2, 140, 200));
    el.dispatchEvent(pointerEvent('pointerdown', 2, 140, 200));
    el.dispatchEvent(pointerEvent('pointerup', 2, 142, 201));
    expect(input.frame().ability).toBe(false);

    // gidip geri dönen hızlı sürükleme (başlangıç noktasına dönse bile) çift dokunma sayılmaz
    el.dispatchEvent(pointerEvent('pointerdown', 4, 100, 200));
    el.dispatchEvent(pointerEvent('pointermove', 4, 130, 200));
    el.dispatchEvent(pointerEvent('pointermove', 4, 101, 200));
    el.dispatchEvent(pointerEvent('pointerup', 4, 101, 200));
    el.dispatchEvent(pointerEvent('pointerdown', 4, 101, 200));
    el.dispatchEvent(pointerEvent('pointerup', 4, 102, 201));
    expect(input.frame().ability).toBe(false);
  });
});

describe('bindWebViewPause (WebView arka plan koruması)', () => {
  it('pagehide, blur ve hidden visibilitychange olaylarında oyunu duraklatır', () => {
    const win = new EventTarget() as unknown as Window;
    const doc = new EventTarget() as unknown as Document & { hidden: boolean };
    doc.hidden = false;
    const onPause = vi.fn();

    bindWebViewPause(win, doc, onPause);

    doc.dispatchEvent(new Event('visibilitychange'));
    expect(onPause).toHaveBeenCalledTimes(0);

    doc.hidden = true;
    doc.dispatchEvent(new Event('visibilitychange'));
    expect(onPause).toHaveBeenCalledTimes(1);

    win.dispatchEvent(new Event('pagehide'));
    expect(onPause).toHaveBeenCalledTimes(2);

    win.dispatchEvent(new Event('blur'));
    expect(onPause).toHaveBeenCalledTimes(3);
  });
});
