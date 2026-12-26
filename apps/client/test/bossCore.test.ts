import { describe, expect, it } from 'vitest';
import { DEFAULT_RAGE_AT, coreLevels, pulseRate, rageAmount, rageThreshold } from '../src/render/bossCore';

describe('boss çekirdeği: öfke eşiği ve geçiş', () => {
  it('eşik silahlardaki en yüksek enraged; yoksa varsayılan 0,5', () => {
    expect(rageThreshold([{ enraged: 0.5 }, {}, { enraged: 0.4 }])).toBe(0.5);
    expect(rageThreshold([{}, {}])).toBe(DEFAULT_RAGE_AT);
    expect(rageThreshold(undefined)).toBe(DEFAULT_RAGE_AT);
  });

  it('rageAmount: eşiğin üstünde 0, altında yumuşakça 1', () => {
    expect(rageAmount(1, 0.5)).toBe(0);
    expect(rageAmount(0.5, 0.5)).toBe(0);
    const mid = rageAmount(0.44, 0.5);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(1);
    expect(rageAmount(0.3, 0.5)).toBe(1);
    expect(rageAmount(0, 0.5)).toBe(1);
  });

  it('nabız hızı can azaldıkça artar; öfkede ek ivme', () => {
    let prev = 0;
    for (const f of [1, 0.8, 0.6, 0.5, 0.4, 0.2, 0]) {
      const r = pulseRate(f, 0.5);
      expect(r).toBeGreaterThan(prev);
      prev = r;
    }
    // eşiğin hemen üstü ile altı arasında sıçrama değil, süreklilik
    expect(pulseRate(0.49, 0.5) - pulseRate(0.51, 0.5)).toBeLessThan(0.6);
  });

  it('çekirdek ve damar parlaklığı sinüsle atar; öfkede ikisi de daha parlak (damar oransal daha çok)', () => {
    const range = (rage: number) => {
      let lo = Infinity;
      let hi = -Infinity;
      let vlo = Infinity;
      let vhi = -Infinity;
      for (let i = 0; i < 200; i++) {
        const l = coreLevels((i / 200) * Math.PI * 2, rage);
        lo = Math.min(lo, l.core);
        hi = Math.max(hi, l.core);
        vlo = Math.min(vlo, l.veins);
        vhi = Math.max(vhi, l.veins);
      }
      return { lo, hi, vlo, vhi };
    };
    const calm = range(0);
    const rage = range(1);
    expect(calm.hi).toBeGreaterThan(calm.lo * 2); // belirgin atış
    expect(calm.vhi).toBeGreaterThan(calm.vlo);
    expect(rage.hi).toBeGreaterThan(calm.hi);
    expect(rage.vhi / calm.vhi).toBeGreaterThan(rage.hi / calm.hi); // damar daha çok açılır
    // parlama (öfke eşiği aşıldığı an) ek ışık verir
    expect(coreLevels(0, 1, 1).core).toBeGreaterThan(coreLevels(0, 1, 0).core);
  });
});
