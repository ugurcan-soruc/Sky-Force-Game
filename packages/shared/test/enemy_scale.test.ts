import { describe, expect, it } from 'vitest';
import enemiesJson from '../../../data/enemies.json';
import { BOSS_SCALE, ENEMIES, ENEMY_SCALE, type EnemyDef } from '../src';

/** Vurulan gövde, silah ve namlu yerleri enemies.json'daki büyütmesiz ölçünün tek bir çarpanla büyümüşüdür; can, hız, hasar aynı kalır. Çizilen modelin aynı çarpanla büyüdüğü: apps/client/test/enemyScale.test.ts */
const raw = enemiesJson as EnemyDef[];
/** gövdenin tam eni ve boyu (daire/hull ile isabet kutularının birleşimi) */
const size = (d: EnemyDef): [number, number] => {
  let w = d.hull?.halfWid ?? d.radius;
  let l = d.hull?.halfLen ?? d.radius;
  for (const b of d.hitBox ?? []) {
    w = Math.max(w, Math.abs(b.at?.[0] ?? 0) + b.halfWid);
    l = Math.max(l, Math.abs(b.at?.[1] ?? 0) + b.halfLen);
  }
  return [w * 2, l * 2];
};
/** ölçü alanları çıkarılmış tanım */
const rest = (d: EnemyDef) =>
  JSON.parse(JSON.stringify({ ...d, radius: 0, hitBox: 0, hull: 0, core: 0, fire: d.fire && { ...d.fire, muzzle: 0 }, weapons: d.weapons?.map((w) => ({ ...w, at: 0, muzzle: 0 })), parts: d.parts?.map((p) => ({ ...p, at: 0, radius: 0 })) }));

describe('düşman boyu tek çarpandan', () => {
  for (const r of raw) {
    it(`${r.id}: gövde, parça ve silah yerleri aynı oranda; diğer değerler değişmez`, () => {
      const d = ENEMIES.find((x) => x.id === r.id)!;
      const k = r.boss ? BOSS_SCALE : ENEMY_SCALE;
      const [w0, l0] = size(r);
      const [w1, l1] = size(d);
      expect(w1 / w0).toBeCloseTo(k, 9);
      expect(l1 / l0).toBeCloseTo(k, 9);
      (r.hitBox ?? []).forEach((b, i) => {
        expect(d.hitBox![i]!.halfLen).toBeCloseTo(b.halfLen * k, 9);
        expect(d.hitBox![i]!.halfWid).toBeCloseTo(b.halfWid * k, 9);
      });
      (r.weapons ?? []).forEach((x, i) => {
        expect(d.weapons![i]!.at[1]).toBeCloseTo(x.at[1] * k, 9);
        expect(d.weapons![i]!.muzzle ?? 0).toBeCloseTo((x.muzzle ?? 0) * k, 9);
      });
      (r.parts ?? []).forEach((x, i) => expect(d.parts![i]!.radius).toBeCloseTo(x.radius * k, 9));
      expect(d.fire?.muzzle ?? 0).toBeCloseTo((r.fire?.muzzle ?? 0) * k, 9);
      expect(rest(d)).toEqual(rest(r));
    });
  }

  it('hiçbir tür büyütmeyle "uzun gövde" kuralına (5 birim) geçmez: ekrana girince vurulma kuralı aynı kalır', () => {
    for (const r of raw) {
      const d = ENEMIES.find((x) => x.id === r.id)!;
      expect(size(d).map((v) => v > 5), r.id).toEqual(size(r).map((v) => v > 5));
    }
  });
});
