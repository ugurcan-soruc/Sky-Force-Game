import { describe, expect, it } from 'vitest';
import { AIRCRAFT, DROP_TABLE_BIG, DROP_TABLE_BOSS, DROP_TABLE_SMALL, Rng, World, dropChance, mapById, randomPickupKind, type InputFrame, type MapDef, type WorldEvent } from '../src';

const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const emptyMap = (): MapDef => ({ ...mapById('1-1'), length: 5000, spawns: [] });
type FireEv = Extract<WorldEvent, { type: 'fire' }>;

describe('rastgele pickup türü payları', () => {
  it('tablolar: küçük 2/1,5/3,5 + yeni türler 1, büyük 9/5,5/10 + 3, boss 3,4/3/72 + 2 (yüzde)', () => {
    expect(DROP_TABLE_SMALL).toEqual({ weapon: 0.02, overdrive: 0.015, heal: 0.035, power: 0.01, pierce: 0.01, magnet: 0.01 });
    expect(DROP_TABLE_BIG).toEqual({ weapon: 0.09, overdrive: 0.055, heal: 0.1, power: 0.03, pierce: 0.03, magnet: 0.03 });
    expect(DROP_TABLE_BOSS).toEqual({ weapon: 0.034, overdrive: 0.03, heal: 0.72, power: 0.02, pierce: 0.02, magnet: 0.02 });
  });

  for (const [name, t] of [['küçük', DROP_TABLE_SMALL], ['büyük', DROP_TABLE_BIG], ['boss', DROP_TABLE_BOSS]] as const) {
    it(`${name}: tür payları tablo oranında (deterministik rng)`, () => {
      const rng = new Rng(12345);
      const n = 200000;
      const kinds = ['weapon', 'overdrive', 'heal', 'power', 'pierce', 'magnet'] as const;
      const c: Record<string, number> = {};
      for (const k of kinds) c[k] = 0;
      for (let i = 0; i < n; i++) c[randomPickupKind(rng.next(), t)]!++;
      const total = dropChance(t);
      for (const k of kinds) expect(c[k]! / n).toBeCloseTo(t[k] / total, 2);
    });
  }
});

describe('tek tip roket', () => {
  for (const ac of AIRCRAFT) {
    for (const salvo of [0, 1, 2, 3]) {
      for (const overdrive of [false, true]) {
        it(`${ac.id} salvo ${salvo}${overdrive ? ' overdrive' : ''}: bir atıştaki tüm roketler aynı kind/style`, () => {
          const w = new World(emptyMap(), ac.id, { god: true });
          w.player.tempSalvo = salvo;
          if (overdrive) {
            w.player.overdriveTimer = 1000;
            w.player.boostOn.overdrive = true;
          }
          let shots = 0;
          for (let i = 0; i < 60 * 6; i++) {
            w.step(idle);
            const ev = w.events.find((e): e is FireEv => e.type === 'fire');
            if (!ev) continue;
            shots++;
            const fresh = w.bullets.slice(-ev.offs.length);
            expect(new Set(ev.styles).size).toBe(1);
            expect(new Set(fresh.map((b) => b.style)).size).toBe(1);
            expect(new Set(fresh.map((b) => b.kind)).size).toBe(1);
            expect(new Set(fresh.map((b) => b.dmg)).size).toBe(1);
            expect(fresh[0]!.style).toBe(ev.styles[0]);
          }
          expect(shots).toBeGreaterThan(3);
        });
      }
    }
  }
});
