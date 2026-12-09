import { describe, expect, it } from 'vitest';
import { entryHeading } from '../src/render/entryHeading';

const p = { x0: -10, z0: 30, x1: 0, z1: 20, x2: 10, z2: 5, dur: 2 };

describe('entryHeading', () => {
  it('yay yok ise null', () => {
    expect(entryHeading(undefined, 0, 1)).toBeNull();
  });
  it('başta kontrol noktasına, sonda bitişe doğru; birim vektör', () => {
    const a = entryHeading(p, 0, 0)!;
    expect(Math.hypot(a.hx, a.hz)).toBeCloseTo(1);
    expect(a.hx).toBeGreaterThan(0); // sağa
    expect(a.hz).toBeLessThan(0); // oyuncuya doğru
    const b = entryHeading(p, 2, 0)!;
    expect(b.hz).toBeLessThan(a.hz); // sonda daha dik iniş
  });
  it('gecikmede ilk teğetle kalır', () => {
    const d = { ...p, delay: 1 };
    expect(entryHeading(d, 0.5, 0)).toEqual(entryHeading(d, 1, 0));
  });
});
