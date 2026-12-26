import { describe, expect, it } from 'vitest';
import { DECOR_CHUNK_L, World, houseRadius, houseSpots, mapById } from '../src';

describe('köy evleri ve kara birlikleri', () => {
  it('ev adayları deterministik ve birbirine girmiyor', () => {
    const w = new World(mapById('1-1'), 'tb2', { god: true });
    // determinizm ve çakışmazlık tam yoğunlukta sınanır (harita değeri seyrek olabilir: 1-1 ≈0,12)
    const village = 1;
    let total = 0;
    for (let i = Math.floor(w.scroll / DECOR_CHUNK_L); i < Math.floor(w.scroll / DECOR_CHUNK_L) + 120; i++) {
      const a = houseSpots(i, village);
      expect(houseSpots(i, village)).toEqual(a);
      for (let j = 0; j < a.length; j++)
        for (let k = j + 1; k < a.length; k++) {
          const d = Math.hypot(a[j]!.x - a[k]!.x, a[j]!.z - a[k]!.z);
          expect(d).toBeGreaterThanOrEqual((houseRadius(a[j]!.s) + houseRadius(a[k]!.s)) * 1.15 - 1e-9);
        }
      total += a.length;
    }
    expect(total).toBeGreaterThan(0);
    // seyrek tema daha az ev üretir
    const sparse = mapById('1-1').theme?.decor?.village ?? 1;
    let few = 0;
    for (let i = 0; i < 60; i++) few += houseSpots(i, sparse).length;
    let full = 0;
    for (let i = 0; i < 60; i++) full += houseSpots(i, 1).length;
    expect(few).toBeLessThanOrEqual(full);
  });
  // kara birimlerinin yapılardan (evler dahil) uzak durması: landmarks.test.ts
});
