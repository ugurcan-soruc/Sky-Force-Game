import { EndlessRun, SIM_DT, createProfile, type Profile, type World } from '@gokpence/shared';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Controller } from '../src/game/controller';
import { basicCards } from '../src/game/tutorial';
import { ui } from '../src/game/uiStore';
import { Input } from '../src/input/input';
import { store } from '../src/state';
import { EndlessResult } from '../src/ui/Screens';

// modüller yüklenirken sayfa adresi okunur
vi.hoisted(() => {
  Object.assign(globalThis, { location: { search: '', hostname: 'localhost' }, window: globalThis, addEventListener: () => {} });
});
// sunucu çiziminde de güncel ui durumu okunsun
vi.mock('react', async (orig) => ({ ...(await orig<typeof import('react')>()), useSyncExternalStore: (_: unknown, get: () => unknown) => get() }));

type Priv = { run: EndlessRun | null; saveRecord(): void; beginOutro(): void; showEndlessEnd(r: EndlessRun): void };

/** kurucusuz controller (sahne, ses ve girdi yok) */
function ctrl(run: EndlessRun, best: number): Priv {
  const o = Object.create(Controller.prototype) as Record<string, unknown>;
  Object.assign(o, {
    run,
    runBest: best,
    world: run.world,
    input: {},
    r: { clearEnemies: () => {}, setCameraMode: () => {}, playerPos: { clone: () => ({}) }, fx: { explode: () => {} }, addShake: () => {} },
    floaters: { clear: () => {} },
    toastQueue: [],
    setPhase: () => {},
    resetFeedback: () => {},
  });
  return o as unknown as Priv;
}

const idle = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
/** bir etap geçer, ikinci etapta düşer */
function played(): EndlessRun {
  const run = new EndlessRun(4, 'tb2', {});
  run.start(0);
  for (let i = 0; i < 300; i++) run.world.step(idle);
  run.world.devFinish();
  run.next();
  run.enter();
  (run.world as unknown as { finish(c: boolean): void }).finish(false);
  return run;
}

beforeEach(() => {
  store.profile = createProfile('t', 0);
  ui.set({ endlessEnd: null, newBest: false, result: null });
});

describe('sonsuz mod: kayıt', () => {
  it('koşu yalnız rekoru yazar: Öz, XP, madalya, temizlenen harita, en iyi puan ve istatistik değişmez', () => {
    const before = structuredClone(store.profile);
    const run = played();
    const c = ctrl(run, 0);
    c.beginOutro();
    c.showEndlessEnd(run);
    const { endless, ...rest } = store.profile;
    const { endless: _, ...old } = before as Profile;
    expect(rest).toEqual(old);
    expect(endless).toEqual({ best: run.score, stage: 2 });
    expect(run.score).toBeGreaterThan(0);
    expect(ui.get()).toMatchObject({ screen: 'result', newBest: true, result: null, rewards: null, endlessEnd: { score: run.score, stage: 2, prevBest: 0 } });
  });

  it('düşük skor rekoru ezmez', () => {
    store.profile.endless = { best: 9_999_999, stage: 40 };
    const run = played();
    const c = ctrl(run, 9_999_999);
    c.beginOutro();
    c.showEndlessEnd(run);
    expect(store.profile.endless).toEqual({ best: 9_999_999, stage: 40 });
    expect(ui.get().newBest).toBe(false);
    expect(ui.get().endlessEnd!.prevBest).toBe(9_999_999);
  });
});

describe('sonsuz mod: rastgele kutular', () => {
  /** controller'dan başlatılan koşunun ilk iki etabının kutu zarları */
  function drops(perfTour: boolean): { own: boolean; state: number }[] {
    const o = Object.create(Controller.prototype) as Record<string, unknown>;
    Object.assign(o, { phase: 'menu', perfTour, r: { anchorZ: 0, playerPos: { x: 0 }, setClearings: () => {} }, dressScene: () => {}, enterIntro: () => {} });
    (o as unknown as { launchEndless(): void }).launchEndless();
    const run = o.run as EndlessRun;
    const read = (w: World) => {
      const { dropRng, rng } = w as unknown as Record<'dropRng' | 'rng', { state: number }>;
      return { own: dropRng !== rng, state: dropRng.state };
    };
    const first = read(run.world);
    run.next();
    return [first, read(run.enter())];
  }

  it('her koşuda ve etapta ayrı tohum; ölçüm turunda haritanın sabit dizisi', () => {
    ui.set({ aircraft: 'tb2' });
    store.profile = createProfile('t', 0);
    const all = [...drops(false), ...drops(false)];
    expect(all.every((d) => d.own)).toBe(true);
    expect(new Set(all.map((d) => d.state)).size).toBe(4);
    expect(drops(true)).toEqual(drops(true));
    expect(drops(true).some((d) => d.own)).toBe(false);
  });
});

describe('sonsuz mod: etap geçişi', () => {
  type Flow = Priv & { world: World | null; phase: string; phaseT: number; acc: number; runSteps(w: World, dt: number, input: boolean): void; nextStage(r: EndlessRun): void; quitMission(): void; setPaused(p: boolean): void };
  /** fazları ve zamanlayıcıları gerçek, sahnesi boş controller; ilk etap bir dakikadır sürüyor */
  function flying(): { c: Flow; run: EndlessRun } {
    const run = new EndlessRun(4, 'tb2', { god: true });
    run.start(0);
    for (let i = 0; i < 300; i++) run.world.step(idle);
    const c = ctrl(run, 0) as Flow & Record<string, unknown>;
    delete c.setPhase;
    delete c.resetFeedback;
    const noop = new Proxy({}, { get: () => () => undefined });
    Object.assign(c, { r: noop, input: { ...idle, reset: () => {}, frame: () => idle }, shipOverlay: noop, partTags: new Set(), phase: 'playing', phaseT: 60, acc: 0, curtainPending: false, handleEvents: () => {} });
    return { c, run };
  }
  beforeEach(() => {
    vi.useFakeTimers();
    ui.set({ paused: false, screen: 'game' });
  });
  afterEach(() => vi.useRealTimers());

  it('30 kare/sn: etap karenin ilk adımında biterse uçağın ekrandaki yeri değişmez ve sonraki etaba aynen taşınır', () => {
    const { c, run } = flying();
    const w = run.world;
    const step = w.step.bind(w);
    w.step = (input) => {
      step(input);
      (w as unknown as { finish(c: boolean): void }).finish(true);
    };
    const dz = w.player.z - w.scroll;
    c.runSteps(w, 2 * SIM_DT + 1e-9, true);
    expect(w.finished).toBe(true);
    expect(w.player.z - w.scroll).toBeCloseTo(dz, 6);
    run.next();
    const n = run.enter();
    expect(n.player.z - n.scroll).toBeCloseTo(dz, 6);
  });

  it('geçiş perdesinde duraklatılınca koşu bitirilebilir ve rekor yazılır', () => {
    const { c, run } = flying();
    run.world.devFinish();
    c.nextStage(run);
    vi.advanceTimersByTime(1000);
    expect(c.phase).toBe('swap');
    c.setPaused(true);
    store.profile.endless = { best: 0, stage: 0 };
    c.quitMission();
    vi.advanceTimersByTime(1000);
    expect([c.phase, c.world, c.run, ui.get().screen, ui.get().paused]).toEqual(['menu', null, null, 'menu', false]);
    expect(store.profile.endless).toEqual({ best: run.score, stage: 2 });
  });

  it('perde kararırken gelen duraklatma kaybolmaz; bir sonraki geçişe sarkmaz', () => {
    const { c, run } = flying();
    run.world.devFinish();
    c.nextStage(run);
    c.setPaused(true);
    expect(ui.get().paused).toBe(false);
    vi.advanceTimersByTime(1000);
    expect([c.phase, ui.get().paused]).toEqual(['swap', true]);
    c.setPaused(false);
    c.phase = 'playing';
    run.world.devFinish();
    c.nextStage(run);
    vi.advanceTimersByTime(1000);
    expect([c.phase, ui.get().paused]).toEqual(['swap', false]);
  });
});

describe('sonsuz mod: arayüz', () => {
  it('sonuç ekranı skor koşusunun dilini konuşur', () => {
    ui.set({ endlessEnd: { score: 48250, stage: 6, map: 'Tuz Gölü', bestMultiplier: 4, prevBest: 30140 }, newBest: true });
    const html = renderToStaticMarkup(createElement(EndlessResult, { c: {} as Controller }));
    for (const t of ['TEKRAR OYNA', 'ÜSSE DÖN', 'Tuz Gölü', '×4', 'Önceki rekor', '30.140']) expect(html).toContain(t);
    expect(html).not.toMatch(/BAŞARISIZ|İmha|Madalya|Öz/);
  });

  it('sonsuz moddaki temel ders Öz, madalya ve görev anlatmaz; kampanya dersi aynı kalır', () => {
    const text = (e: boolean) => basicCards('touch', null, e).map((c) => `${c.title} ${c.text}`).join(' ');
    expect(text(true)).not.toMatch(/ÖZ|madalya|görev/i);
    expect(basicCards('touch', null).map((c) => c.title)).toEqual(['UÇUŞ', 'ATEŞ', 'GÖVDE', 'ÖZ', 'HEDEFLER', 'AYARLAR']);
    expect(text(false)).toMatch(/görev başarısız olur/);
  });
});

describe('etap geçişinde basılı parmak', () => {
  it('gemi yerinden oynatılınca parmak bırakılmadan hedef geminin yeni yeri olur', () => {
    const on: Record<string, (e: unknown) => void> = {};
    let ship = { x: 100, y: 300 };
    const input = new Input(
      { addEventListener: (t: string, f: (e: unknown) => void) => (on[t] = f), getBoundingClientRect: () => ({ left: 0, top: 0 }) } as unknown as HTMLElement,
      { toWorld: (x, z) => ({ x, z }), shipScreen: () => ship },
    );
    input.enabled = true;
    on.pointerdown!({ clientX: 100, clientY: 400, pointerId: 1, target: null });
    expect(input.frame()).toMatchObject({ targetX: 100, targetZ: 300 });
    ship = { x: 160, y: 250 };
    input.triggerAbility();
    input.reanchor();
    expect(input.frame()).toMatchObject({ targetX: 160, targetZ: 250, ability: false });
    on.pointermove!({ clientX: 110, clientY: 400, pointerId: 1 });
    expect(input.frame()).toMatchObject({ targetX: 170, targetZ: 250 });
  });
});
