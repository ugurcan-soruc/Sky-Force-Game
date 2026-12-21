import { describe, expect, it } from 'vitest';
import { World, botInput, mapById, type MapDef } from '../src';

/**
 * İkiz hava boss'u (3-7: aynı anda doğan iki "Yük helikopteri"): kayma/dalış hedefleri birbirinin içinden geçmemeli.
 * Ölümsüz bot ateş eder; boss'lar ölmesin diye can yüksek tutulur. Bekleme boyunca merkezler arası (x, z) aralık gövde
 * yarıçapları toplamının altına inmemeli (önceden 65 sn boyunca defalarca aynı noktadaydılar).
 */
function twinMap(): MapDef {
  const m = mapById('3-7');
  return { ...m, length: 10, spawns: [{ at: 0, enemy: 'heavy_lifter', pattern: 'line', count: 2, x: 0, width: 8 }] };
}

describe('ikiz hava boss\'u', () => {
  it('iki hover boss bekleme boyunca birbirinin içine girmez', () => {
    const w = new World(twinMap(), 'tb2', { god: true });
    let min = Infinity;
    let holdT = 0;
    for (let i = 0; i < 60 * 90; i++) {
      w.step(botInput(w));
      w.events.length = 0;
      const es = w.enemies.filter((e) => e.def.id === 'heavy_lifter');
      for (const e of es) e.hp = e.maxHp;
      if (es.length === 2 && es.every((e) => e.bossState === 'hold')) {
        holdT += 1 / 60;
        min = Math.min(min, Math.hypot(es[0]!.x - es[1]!.x, es[0]!.z - es[1]!.z));
      }
    }
    expect(holdT).toBeGreaterThan(60);
    const r = w.enemies.find((e) => e.def.id === 'heavy_lifter')!.def.radius;
    expect(min).toBeGreaterThanOrEqual(2 * r);
  });
});
