import { describe, expect, it, vi } from 'vitest';
import { Input, bindWebViewPause } from '../src/input/input';

function fakeDiv() {
  return {
    className: '',
    style: {} as Record<string, string>,
    appendChild: vi.fn(),
  };
}

function createHarness() {
  const divs: ReturnType<typeof fakeDiv>[] = [];
  vi.stubGlobal('document', {
    createElement: vi.fn(() => {
      const d = fakeDiv();
      divs.push(d);
      return d;
    }),
  });
  const target = new EventTarget();
  const el = Object.assign(target, {
    setPointerCapture: vi.fn(),
    appendChild: vi.fn(),
    getBoundingClientRect: () => ({ left: 0, top: 0 }),
  }) as unknown as HTMLElement;
  const win = new EventTarget();
  vi.stubGlobal('window', win);
  const input = new Input(el, () => 0.1);
  input.enabled = true;
  return { el: target, input, joyEl: divs[0]! };
}

function pointerEvent(
  type: string,
  pointerId: number,
  clientX: number,
  clientY: number,
  pointerType = 'touch',
): Event {
  const e = new Event(type) as Event & {
    pointerId: number;
    clientX: number;
    clientY: number;
    pointerType: string;
  };
  e.pointerId = pointerId;
  e.clientX = clientX;
  e.clientY = clientY;
  e.pointerType = pointerType;
  return e;
}

describe('Input (mobil dokunmatik joystick)', () => {
  it('ilk parmakla joystick ekseni üretir, ikinci dokunma irtifa değiştirir ama joystiği bozmaz', () => {
    const { el, input } = createHarness();
    el.dispatchEvent(pointerEvent('pointerdown', 1, 100, 200));
    el.dispatchEvent(pointerEvent('pointerdown', 2, 300, 400));
    el.dispatchEvent(pointerEvent('pointermove', 2, 350, 450));
    // ilk parmağı sağa ve yukarı tam itiş (JOY_RADIUS = 56)
    el.dispatchEvent(pointerEvent('pointermove', 1, 156, 200));

    const f = input.frame();
    expect(f.axisX).toBeCloseTo(1, 5);
    expect(f.axisZ).toBeCloseTo(0, 5);
    expect(f.altToggle).toBe(true);

    // tek seferlik irtifa komutu bir sonraki karede tüketilir, joystick ekseni sürer
    const f2 = input.frame();
    expect(f2.altToggle).toBe(false);
    expect(f2.axisX).toBeCloseTo(1, 5);
  });

  it('reset() aktif joystiği, pointerId ve bekleyen komutları sıfırlar', () => {
    const { el, input, joyEl } = createHarness();
    el.dispatchEvent(pointerEvent('pointerdown', 1, 100, 200));
    el.dispatchEvent(pointerEvent('pointermove', 1, 156, 200));
    el.dispatchEvent(pointerEvent('pointerdown', 2, 300, 400));
    input.dropBomb();

    input.reset();
    expect(joyEl.style.display).toBe('none');
    const afterReset = input.frame();
    expect(afterReset.axisX).toBe(0);
    expect(afterReset.axisZ).toBe(0);
    expect(afterReset.altToggle).toBe(false);
    expect(afterReset.bomb).toBe(false);

    // Arka plandan döndükten sonra yeni dokunma sorunsuz çalışır
    el.dispatchEvent(pointerEvent('pointerdown', 3, 50, 100));
    el.dispatchEvent(pointerEvent('pointermove', 3, 50, 44));
    const f = input.frame();
    expect(f.axisX).toBeCloseTo(0, 5);
    expect(f.axisZ).toBeCloseTo(1, 5);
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
