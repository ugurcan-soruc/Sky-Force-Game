import { describe, expect, it } from 'vitest';
import { AIRCRAFT, RANDOM_DROP_OVERDRIVE_SHARE, RANDOM_DROP_WEAPON_SHARE, Rng, World, mapById, randomPickupKind, type InputFrame, type MapDef, type WorldEvent } from '../src';

const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const emptyMap = (): MapDef => ({ ...mapById('1-1'), length: 5000, spawns: [] });
type FireEv = Extract<WorldEvent, { type: 'fire' }>;

describe('rastgele pickup türü payları', () => {
  it('weapon ~%25, overdrive ~%15, heal ~%60 (deterministik rng)', () => {
    const rng = new Rng(12345);
    const n = 200000;
    const c = { weapon: 0, overdrive: 0, heal: 0 } as Record<string, number>;
    for (let i = 0; i < n; i++) c[randomPickupKind(rng.next())]!++;
    expect(RANDOM_DROP_WEAPON_SHARE).toBe(0.25);
    expect(c.weapon! / n).toBeGreaterThan(0.24);
    expect(c.weapon! / n).toBeLessThan(0.26);
    expect(c.overdrive! / n).toBeCloseTo(RANDOM_DROP_OVERDRIVE_SHARE, 2);
    expect(c.heal! / n).toBeCloseTo(0.6, 2);
  });
});

describe('tek tip roket', () => {
  for (const ac of AIRCRAFT) {
    for (const salvo of [0, 1, 2, 3]) {
      for (const overdrive of [false, true]) {
        it(`${ac.id} salvo ${salvo}${overdrive ? ' overdrive' : ''}: bir atıştaki tüm roketler aynı kind/style`, () => {
          const w = new World(emptyMap(), ac.id, { god: true });
          w.player.tempSalvo = salvo;
          if (overdrive) w.player.overdriveTimer = 1000;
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
