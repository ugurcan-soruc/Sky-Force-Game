import { describe, expect, it, vi } from 'vitest';
import { Input, SHIP_HIT_PX, TOUCH_OFFSET_PX, TOUCH_SETTLE_MS, bindWebViewPause, pressAction } from '../src/input/input';

/** Ekran (px) -> sahte dünya: x = px/10, z = -py/10 (yukarı = ileri) */
const fakeWorld = (px: number, py: number) => ({ x: px / 10, z: -py / 10 });
const SHIP = { x: 200, y: 600 };

function createHarness() {
  const target = new EventTarget();
  const el = Object.assign(target, {
    setPointerCapture: vi.fn(),
    getBoundingClientRect: () => ({ left: 0, top: 0 }),
  }) as unknown as HTMLElement;
  const win = new EventTarget();
  vi.stubGlobal('window', win);
  const onStart = vi.fn();
  const toWorld = vi.fn(fakeWorld);
  const input = new Input(el, {
    toWorld,
    shipHit: (px, py) => Math.hypot(px - SHIP.x, py - SHIP.y) <= SHIP_HIT_PX,
    onStart: () => {
      onStart();
      input.gate = false;
    },
  });
  input.enabled = true;
  return { el: target, input, onStart, toWorld };
}

function key(type: 'keydown' | 'keyup', code: string): void {
  const k = new Event(type) as Event & { code: string; repeat: boolean };
  k.code = code;
  k.repeat = false;
  window.dispatchEvent(k);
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

describe('Input (mutlak takip + ofset)', () => {
  it('basılı sürükleme: hedef = parmak konumunun TOUCH_OFFSET_PX yukarısı (dünya koordinatı)', () => {
    const { el, input, toWorld } = createHarness();
    el.dispatchEvent(pointerEvent('pointerdown', 1, 100, 500));
    el.dispatchEvent(pointerEvent('pointermove', 1, 150, 420));
    const f = input.frame();
    expect(toWorld).toHaveBeenLastCalledWith(150, 420 - TOUCH_OFFSET_PX);
    expect(f.targetX).toBeCloseTo(15, 5);
    expect(f.targetZ).toBeCloseTo(-(420 - TOUCH_OFFSET_PX) / 10, 5);
    expect(f.dragX).toBe(0);
    expect(f.dragZ).toBe(0);
    expect(f.axisX).toBe(0);
    expect(f.axisZ).toBe(0);
  });

  it('parmak hareketsizken hedef korunur (her karede yeniden çevrilir), bırakınca kalkar', () => {
    const { el, input, toWorld } = createHarness();
    el.dispatchEvent(pointerEvent('pointerdown', 1, 100, 500));
    expect(input.frame().targetX).toBeDefined();
    const n = toWorld.mock.calls.length;
    expect(input.frame().targetX).toBeDefined();
    expect(input.frame().targetZ).toBeDefined();
    expect(toWorld.mock.calls.length).toBe(n + 2);
    el.dispatchEvent(pointerEvent('pointerup', 1, 100, 500));
    const f = input.frame();
    expect(f.targetX).toBeUndefined();
    expect(f.targetZ).toBeUndefined();
  });

  it('toWorld null dönerse hedef gönderilmez', () => {
    const { el, input, toWorld } = createHarness();
    toWorld.mockReturnValue(null as never);
    el.dispatchEvent(pointerEvent('pointerdown', 1, 100, 500));
    expect(input.frame().targetX).toBeUndefined();
  });

  it('ikinci parmak yok sayılır; ilk parmak hedefi sürer', () => {
    const { el, input } = createHarness();
    el.dispatchEvent(pointerEvent('pointerdown', 1, 100, 500));
    el.dispatchEvent(pointerEvent('pointerdown', 2, 300, 400));
    el.dispatchEvent(pointerEvent('pointermove', 2, 350, 450));
    el.dispatchEvent(pointerEvent('pointermove', 1, 120, 480));
    expect(input.frame().targetX).toBeCloseTo(12, 5);
    // ikinci parmağın bırakılması ilk parmağı etkilemez
    el.dispatchEvent(pointerEvent('pointerup', 2, 350, 450));
    expect(input.frame().targetX).toBeCloseTo(12, 5);
  });

  it('ilk parmak sürerken düğmeye ikinci parmakla basmak sürüklemeyi kesmez', () => {
    const { el, input } = createHarness();
    el.dispatchEvent(pointerEvent('pointerdown', 1, 100, 500));
    el.dispatchEvent(pointerEvent('pointermove', 1, 120, 480));
    const onButton = (e: Event): Event => {
      Object.defineProperty(e, 'target', { value: { closest: () => ({}) } });
      return e;
    };
    el.dispatchEvent(onButton(pointerEvent('pointerdown', 2, 330, 700)));
    el.dispatchEvent(onButton(pointerEvent('pointerup', 2, 330, 700)));
    el.dispatchEvent(onButton(pointerEvent('pointercancel', 2, 330, 700)));
    expect(input.frame().targetX).toBeCloseTo(12, 5);
    el.dispatchEvent(pointerEvent('pointermove', 1, 160, 470));
    expect(input.frame().targetX).toBeCloseTo(16, 5);
    expect(input.frame().ability).toBe(false);
  });

  it('klavye ekseni hedefle birlikte çalışır', () => {
    const { input } = createHarness();
    key('keydown', 'KeyD');
    key('keydown', 'KeyW');
    const f = input.frame();
    expect(f.axisX).toBe(1);
    expect(f.axisZ).toBe(1);
    expect(f.targetX).toBeUndefined();
    key('keyup', 'KeyD');
    key('keyup', 'KeyW');
  });

  it('reset() hedefi, pointerId ve bekleyen komutları sıfırlar', () => {
    const { el, input } = createHarness();
    el.dispatchEvent(pointerEvent('pointerdown', 1, 100, 500));
    el.dispatchEvent(pointerEvent('pointerdown', 2, 300, 400));
    input.useConsumable('shield');

    input.reset();
    const afterReset = input.frame();
    expect(afterReset.targetX).toBeUndefined();
    expect(afterReset.shield).toBe(false);

    // Arka plandan döndükten sonra yeni dokunma sorunsuz çalışır
    el.dispatchEvent(pointerEvent('pointerdown', 3, 50, 300));
    expect(input.frame().targetX).toBeCloseTo(5, 5);
  });

  it('düğme hedefine dokunuş yok sayılır', () => {
    const { el, input } = createHarness();
    const e = pointerEvent('pointerdown', 1, 100, 500) as Event & { target: unknown };
    Object.defineProperty(e, 'target', { value: { closest: () => ({}) } });
    el.dispatchEvent(e);
    expect(input.frame().targetX).toBeUndefined();
  });

  it('enabled=false iken dokunuş hedef üretmez', () => {
    const { el, input } = createHarness();
    input.enabled = false;
    el.dispatchEvent(pointerEvent('pointerdown', 1, 100, 500));
    expect(input.frame().targetX).toBeUndefined();
  });
});

describe('Input (göreli sürükleme: parmak geminin arkasında)', () => {
  function relHarness(ship: { x: number; y: number }) {
    const target = new EventTarget();
    const el = Object.assign(target, {
      setPointerCapture: vi.fn(),
      getBoundingClientRect: () => ({ left: 0, top: 0 }),
    }) as unknown as HTMLElement;
    vi.stubGlobal('window', new EventTarget());
    const input = new Input(el, { toWorld: fakeWorld, shipScreen: () => ship });
    input.enabled = true;
    return { el: target, input };
  }

  it('gemiye dokununca gemi sıçramaz; ofset TOUCH_SETTLE_MS içinde yumuşakça TOUCH_OFFSET_PX öne açılır', () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(1000);
    const { el, input } = relHarness(SHIP);
    el.dispatchEvent(pointerEvent('pointerdown', 1, SHIP.x, SHIP.y));
    let f = input.frame();
    expect(f.targetX).toBeCloseTo(SHIP.x / 10, 5);
    expect(f.targetZ).toBeCloseTo(-SHIP.y / 10, 5);
    now.mockReturnValue(1000 + TOUCH_SETTLE_MS / 2);
    f = input.frame();
    expect(f.targetZ!).toBeGreaterThan(-SHIP.y / 10);
    expect(f.targetZ!).toBeLessThan(-(SHIP.y - TOUCH_OFFSET_PX) / 10);
    now.mockReturnValue(1000 + TOUCH_SETTLE_MS + 50);
    f = input.frame();
    expect(f.targetZ).toBeCloseTo(-(SHIP.y - TOUCH_OFFSET_PX) / 10, 5);
    now.mockRestore();
  });

  it('geminin uzak arkasından dokunuş: ofset korunur, gemi parmakla aynı miktar gider', () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(1000);
    const { el, input } = relHarness(SHIP);
    el.dispatchEvent(pointerEvent('pointerdown', 1, SHIP.x - 40, SHIP.y + 200));
    let f = input.frame();
    expect(f.targetX).toBeCloseTo(SHIP.x / 10, 5);
    expect(f.targetZ).toBeCloseTo(-SHIP.y / 10, 5);
    now.mockReturnValue(5000);
    el.dispatchEvent(pointerEvent('pointermove', 1, SHIP.x - 40 + 30, SHIP.y + 200 - 50));
    f = input.frame();
    expect(f.targetX).toBeCloseTo((SHIP.x + 30) / 10, 5);
    expect(f.targetZ).toBeCloseTo(-(SHIP.y - 50) / 10, 5);
    now.mockRestore();
  });
});

describe('Input (başlama kapısı)', () => {
  it('gemi dışı dokunuş başlatmaz ve hedef üretmez', () => {
    const { el, input, onStart } = createHarness();
    input.gate = true;
    el.dispatchEvent(pointerEvent('pointerdown', 1, SHIP.x + SHIP_HIT_PX + 30, SHIP.y));
    expect(onStart).not.toHaveBeenCalled();
    expect(input.gate).toBe(true);
    expect(input.frame().targetX).toBeUndefined();
  });

  it('gemi üstüne dokunuş başlatır ve aynı dokunuş sürüklemeye döner', () => {
    const { el, input, onStart } = createHarness();
    input.gate = true;
    el.dispatchEvent(pointerEvent('pointerdown', 1, SHIP.x + 10, SHIP.y - 10));
    expect(onStart).toHaveBeenCalledTimes(1);
    expect(input.gate).toBe(false);
    expect(input.frame().targetX).toBeCloseTo((SHIP.x + 10) / 10, 5);
    el.dispatchEvent(pointerEvent('pointermove', 1, SHIP.x + 60, SHIP.y - 100));
    expect(input.frame().targetX).toBeCloseTo((SHIP.x + 60) / 10, 5);
  });

  it('başlatan dokunuş çift dokunuş yeteneğine sayılmaz', () => {
    const { el, input } = createHarness();
    input.gate = true;
    el.dispatchEvent(pointerEvent('pointerdown', 1, SHIP.x, SHIP.y));
    el.dispatchEvent(pointerEvent('pointerup', 1, SHIP.x, SHIP.y));
    el.dispatchEvent(pointerEvent('pointerdown', 1, SHIP.x, SHIP.y));
    el.dispatchEvent(pointerEvent('pointerup', 1, SHIP.x, SHIP.y));
    expect(input.frame().ability).toBe(false);
  });

  it('hareket tuşu başlatır; Boşluk ve kalkan kapı açıkken yok sayılır', () => {
    const { input, onStart } = createHarness();
    input.gate = true;
    key('keydown', 'Space');
    key('keydown', 'KeyB');
    expect(onStart).not.toHaveBeenCalled();
    expect(input.frame().ability).toBe(false);
    expect(input.frame().shield).toBe(false);
    key('keydown', 'ArrowLeft');
    expect(onStart).toHaveBeenCalledTimes(1);
    expect(input.gate).toBe(false);
    expect(input.frame().axisX).toBe(-1);
    key('keyup', 'ArrowLeft');
  });
});

describe('Input (yetenek ve komutlar)', () => {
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

describe('Input (sarf malzemeleri)', () => {
  const press = (code: string) => key('keydown', code);

  it('B = kalkan; tek karelik; V/Enter/Q/E kalkan ve yetenek açmaz', () => {
    const { input } = createHarness();
    press('KeyB');
    expect(input.frame().shield).toBe(true);
    expect(input.frame().shield).toBe(false);
    for (const code of ['KeyV', 'Enter', 'KeyQ', 'KeyE']) press(code);
    const f = input.frame();
    expect(f.shield).toBe(false);
    expect(f.ability).toBe(false);
  });

  it('useConsumable(kind) ekran düğmesi: kalkanı bir kare açar; enabled=false iken yok sayılır', () => {
    const { input } = createHarness();
    input.useConsumable('shield');
    expect(input.frame().shield).toBe(true);
    expect(input.frame().shield).toBe(false);
    input.enabled = false;
    input.useConsumable('shield');
    input.enabled = true;
    expect(input.frame().shield).toBe(false);
  });

  it('1/2/3 ve ekran düğmesi güçlendirmeyi bir kare için aç/kapa ister', () => {
    const { input } = createHarness();
    expect(input.frame().boosts).toBeUndefined();
    for (const code of ['Digit1', 'Digit2', 'Numpad3']) press(code);
    expect(input.frame().boosts).toEqual(['overdrive', 'power', 'pierce']);
    expect(input.frame().boosts).toBeUndefined();
    input.toggleBoost('pierce');
    expect(input.frame().boosts).toEqual(['pierce']);
  });

  it('başlama kapısı açıkken B yok sayılır', () => {
    const { input } = createHarness();
    input.gate = true;
    press('KeyB');
    input.gate = false;
    expect(input.frame().shield).toBe(false);
  });
});

describe('pressAction (ekran eylem düğmeleri)', () => {
  const blur = vi.fn();
  const down = (button = 0) => ({ button, stopPropagation: vi.fn() });
  const click = (detail: number) => ({ detail, currentTarget: { blur } });

  it('eylem pointerdown\'da bir kez tetiklenir; aynı basışın click\'i ikinci kez tetiklemez', () => {
    const action = vi.fn();
    const h = pressAction(action);
    const d = down();
    h.onPointerDown(d);
    expect(action).toHaveBeenCalledTimes(1);
    expect(d.stopPropagation).toHaveBeenCalled();
    h.onClick(click(1));
    expect(action).toHaveBeenCalledTimes(1);
  });

  it('click gelmese de (çoklu dokunuş) eylem tetiklenmiş olur; klavye click\'i (detail 0) tetikler', () => {
    const action = vi.fn();
    const h = pressAction(action);
    h.onPointerDown(down());
    expect(action).toHaveBeenCalledTimes(1);
    h.onClick(click(0));
    expect(action).toHaveBeenCalledTimes(2);
  });

  it('farenin sağ/orta tuşu tetiklemez', () => {
    const action = vi.fn();
    pressAction(action).onPointerDown(down(2));
    expect(action).not.toHaveBeenCalled();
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
