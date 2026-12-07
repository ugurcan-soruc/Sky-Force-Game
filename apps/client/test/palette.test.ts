import { describe, expect, it } from 'vitest';
import chapters from '../../../data/chapters.json';
import { rageCoreColor, rageVeinColor } from '../src/render/bossCore';
import { DEFAULT_PALETTE, hexToRgb, hullTintAmount, luma, paletteForChapter, tintHull } from '../src/render/palette';

describe('bölüm paleti', () => {
  it('bölüm numarasından palet; yoksa Bölüm 1 varsayılanı', () => {
    const list = [{ id: 1 }, { id: 2, palette: { hull: '#1f6f7d', vein: '#ff8a1f', core: '#ff2a2a' } }];
    expect(paletteForChapter(2, list).vein).toBe('#ff8a1f');
    expect(paletteForChapter(1, list)).toEqual(DEFAULT_PALETTE);
    expect(paletteForChapter(undefined, list)).toEqual(DEFAULT_PALETTE);
    expect(paletteForChapter(99, list)).toEqual(DEFAULT_PALETTE);
  });

  it('chapters.json: 10 bölümün hepsinde geçerli hex palet; Bölüm 1 varsayılanla aynı', () => {
    expect(chapters).toHaveLength(10);
    for (const c of chapters as { id: number; palette?: Record<string, string> }[]) {
      for (const k of ['hull', 'vein', 'core']) expect(c.palette?.[k]).toMatch(/^#[0-9a-f]{6}$/i);
    }
    expect(paletteForChapter(1, chapters as never)).toEqual(DEFAULT_PALETTE);
  });

  it('hexToRgb', () => {
    expect(hexToRgb('#ff8000')).toEqual([1, 128 / 255, 0]);
    expect(hexToRgb('#fff')).toEqual([1, 1, 1]);
  });
});

describe('gövde tonlama', () => {
  const teal = hexToRgb('#1f6f7d');

  it('Bölüm 1 gövdesi tonlanmaz (miktar 0, özgün renk aynen)', () => {
    expect(hullTintAmount(DEFAULT_PALETTE)).toBe(0);
    expect(tintHull([0.3, 0.2, 0.1], hexToRgb(DEFAULT_PALETTE.hull), 0)).toEqual([0.3, 0.2, 0.1]);
  });

  it('dokusuz: özgünden palete yaklaşır, aralık 0..1, deterministik (üst üste binmez)', () => {
    const orig: [number, number, number] = [0.3, 0.3, 0.3];
    const a = tintHull(orig, teal, 0.7);
    expect(a[2]).toBeGreaterThan(a[0]); // mavimsi
    for (const c of a) expect(c >= 0 && c <= 1).toBe(true);
    expect(tintHull(orig, teal, 0.7)).toEqual(a); // aynı özgünden aynı sonuç
    // k=1 tam palete (parlaklık çekimiyle) gider, k=0 özgün
    expect(tintHull(orig, teal, 0)).toEqual(orig);
  });

  it('dokulu: renk dokuyla çarpılacağı için parlaklığı korur, tonu palete kaydırır', () => {
    const a = tintHull([1, 1, 1], teal, 0.7, true);
    expect(a[2]).toBeGreaterThan(a[0]);
    expect(Math.abs(luma(a) - 1)).toBeLessThan(0.35);
  });
});

describe('boss öfke rengi paletten türer', () => {
  it('Bölüm 1 (yeşil çekirdek, mor damar): eski sabitlere eşit', () => {
    const r = rageCoreColor(hexToRgb(DEFAULT_PALETTE.core));
    expect(r[0]).toBeCloseTo(1, 5);
    expect(r[1]).toBeCloseTo(0.3, 5);
    expect(r[2]).toBeCloseTo(0.06, 5);
    const v = rageVeinColor(hexToRgb(DEFAULT_PALETTE.vein));
    expect(v[0]).toBeCloseTo(1, 2);
    expect(v[1]).toBeCloseTo(0.3, 2);
    expect(v[2]).toBeCloseTo(0.85, 2);
  });

  it('kırmızı çekirdek sakin evreden ayırt edilir (beyaz-sıcağa açılır)', () => {
    const calm = hexToRgb('#ff2a2a');
    const r = rageCoreColor(calm);
    expect(r[1]).toBeGreaterThan(calm[1] + 0.2);
  });
});
