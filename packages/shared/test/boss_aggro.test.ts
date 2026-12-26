import { describe, expect, it } from 'vitest';
import { refill } from './boss.helpers';
import { FIELD, World, enemyById, mapById, resolveTuning, type Enemy, type InputFrame, type MapDef, type MapTuning, type WorldEvent } from '../src';

/**
 * Boss saldırganlığı (tuning.bossAggro, a = clamp((p - 3) / 27, 0, 1)): ilk haritalarda 0 (eski davranış, ek rastgele sayı yok),
 * ilerledikçe dinlenme kısalır, ateş sıklaşır, manevralar sıklaşır, a >= 0,5'te sonraki evrenin desenleri bir evre erken gelir.
 */
const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const DT = 1 / 60;

function bossMap(id: string, bossAggro: number): MapDef {
  const ground = enemyById(id).behavior === 'ground';
  const m = mapById(ground ? '2-1' : '1-3');
  const theme = ground ? { ...m.theme, coast: { offset: -16, amp: 0.3, freq: 1, phase: 0 } } : m.theme;
  const tuning: MapTuning = { hp: 1, fireInterval: 1, bulletSpeed: 1, easeIn: 1, easeLen: 1, bossAggro };
  return { ...m, theme, terrain: ground ? undefined : m.terrain, length: 10, spawns: [{ at: 0, enemy: id, pattern: 'line', count: 1, x: 0 }], tuning };
}

/** boss bekleme evresine gelene dek koşar; boss tam canlı, evre 1 (oyuncu alan kenarında, ölümsüz) */
function holdWorld(id: string, bossAggro: number): { w: World; e: Enemy } {
  const w = new World(bossMap(id, bossAggro), 'tb2', { god: true });
  for (let i = 0; i < 60 * 90; i++) {
    w.step(idle);
    const e = w.enemies.find((x) => x.def.id === id);
    if (e?.bossState === 'hold') {
      refill(e);
      w.player.x = FIELD.halfW - 1;
      return { w, e };
    }
  }
  throw new Error(`${id}: hold evresine gelmedi`);
}

/** evre 1'de tutarak `sec` saniye koşar; her kare `each` çağrılır */
function hold(w: World, e: Enemy, sec: number, each: (ev: WorldEvent[]) => void): void {
  for (let i = 0; i < sec / DT; i++) {
    refill(e);
    w.player.x = FIELD.halfW - 1;
    w.step(idle);
    each(w.events);
  }
}

describe('boss saldırganlığı: varsayılan eğri', () => {
  it('1-1..1-3 = 0; 2-1 ~0,30; 2-10 ~0,63; 3-10 ve sonrası 1; kademe değiştirmez', () => {
    const a = (id: string): number => resolveTuning({ ...mapById('1-1'), id, tuning: undefined }).bossAggro;
    for (const id of ['1-1', '1-2', '1-3']) expect(a(id), id).toBe(0);
    expect(a('1-5')).toBeCloseTo(2 / 27, 9);
    expect(a('2-1')).toBeCloseTo(8 / 27, 9);
    expect(a('2-10')).toBeCloseTo(17 / 27, 9);
    expect(a('3-10')).toBe(1);
    expect(a('9-5')).toBe(1);
    const m = { ...mapById('1-1'), id: '2-5', tuning: undefined };
    expect(new World(m, 'tb2', { tier: 'nightmare' }).tuning.bossAggro).toBeCloseTo(12 / 27, 9);
  });
});

describe('boss saldırganlığı: davranış', () => {
  it('a = 0: dalış hamlesi yalnız tür seçimi için bir sayı çeker (ek rastgele sayı yok); a > 0: atılma tercihi için en az bir fazla', () => {
    const draws = (aggro: number): number[] => {
      const { w, e } = holdWorld('gunship', aggro);
      const pw = w as unknown as { bossRng: { next(): number }; startBossMove(...a: unknown[]): void };
      let n = 0;
      const next = pw.bossRng.next.bind(pw.bossRng);
      pw.bossRng.next = () => (n++, next());
      const start = pw.startBossMove.bind(w);
      const out: number[] = [];
      pw.startBossMove = (...a: unknown[]) => {
        const prefer = e.mv!.prefer;
        const n0 = n;
        start(...a);
        if (!prefer && e.mv!.kind === 'dive') out.push(n - n0);
      };
      hold(w, e, 60, () => {});
      return out;
    };
    const d0 = draws(0);
    const d1 = draws(1);
    expect(d0.length).toBeGreaterThan(0);
    expect(d1.length).toBeGreaterThan(0);
    for (const k of d0) expect(k).toBe(1);
    for (const k of d1) expect(k).toBeGreaterThanOrEqual(2);
  });

  it('ritimli ateşin sessiz fazı a = 1\'de x0,6 (uyarı süreleri değişmez)', () => {
    const period = (aggro: number): number => {
      const { w, e } = holdWorld('gunship', aggro);
      const wraps: number[] = [];
      let prev = e.volleyT ?? 0;
      let quiet = 0; // dalışta boss susar, ritim sayacı donar: donuk süre düşülür
      hold(w, e, 40, () => {
        const v = e.volleyT ?? 0;
        if (v === prev) quiet += DT;
        if (v < prev) wraps.push(w.time - quiet);
        prev = v;
      });
      expect(wraps.length).toBeGreaterThanOrEqual(3);
      return (wraps[wraps.length - 1]! - wraps[0]!) / (wraps.length - 1);
    };
    const v = enemyById('gunship').volley!;
    expect(period(0)).toBeCloseTo(v.on + v.off, 1);
    expect(period(1)).toBeCloseTo(v.on + v.off * 0.6, 1);
  });

  it('a >= 0,5: evre 2 deseni evre 1\'de ateşler; a < 0,5 ve evre 3 deseni evre 1\'de susar', () => {
    const def = enemyById('gunship');
    const from2 = def.weapons!.flatMap((x, i) => (x.from === 2 ? [i] : []));
    const from3 = def.weapons!.flatMap((x, i) => (x.from === 3 ? [i] : []));
    expect(from2.length).toBeGreaterThan(0);
    expect(from3.length).toBeGreaterThan(0);
    const fired = (aggro: number): Set<number> => {
      const { w, e } = holdWorld('gunship', aggro);
      const s = new Set<number>();
      hold(w, e, 40, (evs) => {
        for (const ev of evs) if (ev.type === 'enemyFire') s.add(ev.weapon);
      });
      return s;
    };
    const lo = fired(0.49);
    const hi = fired(1);
    for (const i of from2) expect(lo.has(i), `a 0,49 w${i}`).toBe(false);
    expect(from2.some((i) => hi.has(i)), 'a 1 evre 2 deseni').toBe(true);
    for (const i of from3) expect(hi.has(i), `a 1 evre 3 w${i}`).toBe(false);
  });

  it('manevralar arası bekleme a = 1\'de x0,65', () => {
    const gaps = (id: string, aggro: number): number[] => {
      const { w, e } = holdWorld(id, aggro);
      const out: number[] = [];
      let prev = e.mv!.kind;
      hold(w, e, 90, () => {
        if (prev !== 'idle' && e.mv!.kind === 'idle') out.push(e.mv!.next);
        prev = e.mv!.kind;
      });
      return out;
    };
    for (const id of ['gunship', 'frigate']) {
      const gap = enemyById(id).maneuver!.gap;
      const g0 = gaps(id, 0);
      const g1 = gaps(id, 1);
      expect(g0.length, id).toBeGreaterThan(0);
      expect(g1.length, id).toBeGreaterThan(g0.length);
      for (const g of g0) expect(g, id).toBeGreaterThanOrEqual(gap * 0.8 - 1e-9);
      for (const g of g1) {
        expect(g, id).toBeGreaterThanOrEqual(gap * 0.8 * 0.65 - 1e-9);
        expect(g, id).toBeLessThanOrEqual(gap * 1.2 * 0.65 + 1e-9);
      }
    }
  });
});
