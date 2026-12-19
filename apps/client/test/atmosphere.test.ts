import { describe, expect, it } from 'vitest';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { FIELD, mapById } from '@gokpence/shared';
import { MIST_FADE, MIST_HAZE, SKY_PRESETS, hazeAlpha, skyPreset } from '../src/render/atmosphere';

const LAG = FIELD.spawnDz - FIELD.maxDz;

describe('sis teması', () => {
  it('soluk gri-beyaz, düşük doygunluk; pus düşmanı örtmeyecek kadar hafif; kontur kırmızıya dönmez', () => {
    const p = SKY_PRESETS.fog;
    const c = Color3.FromHexString(p.fog);
    expect(Math.min(c.r, c.g, c.b)).toBeGreaterThan(0.7);
    expect(Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b)).toBeLessThan(0.08);
    expect(p.haze).toBeGreaterThan(0.2);
    expect(p.haze).toBeLessThan(0.45);
    expect(p.enemyOutline).toBeUndefined();
    expect(p.enemyGain).toBeGreaterThanOrEqual(SKY_PRESETS.overcast.enemyGain);
    expect(p.rain || p.lightning).toBe(false);
  });

  it('pus yalnız sis temasında; diğer temalar değişmedi', () => {
    for (const k of ['day', 'morning', 'dusk', 'overcast', 'storm'] as const) expect(skyPreset(k).haze).toBeUndefined();
  });

  it('1-8 baştan sona sisli', () => {
    const m = mapById('1-8');
    const p = skyPreset(m.theme?.sky);
    for (const d of [0, m.length / 2, m.length]) expect(hazeAlpha(p, m, d, LAG)).toBe(p.haze);
  });

  it('2-1 açılış pusu ikinci bölümün başlığında dağılmaya başlar, MIST_FADE sonra biter', () => {
    const m = mapById('2-1');
    const p = skyPreset(m.theme?.sky);
    const end = m.sections![1]!.at + LAG;
    expect(hazeAlpha(p, m, 0, LAG)).toBe(MIST_HAZE);
    expect(hazeAlpha(p, m, end, LAG)).toBe(MIST_HAZE);
    expect(hazeAlpha(p, m, end + MIST_FADE / 2, LAG)).toBeCloseTo(MIST_HAZE / 2, 9);
    expect(hazeAlpha(p, m, end + MIST_FADE, LAG)).toBe(0);
    expect(hazeAlpha(p, m, m.length, LAG)).toBe(0);
  });

  it('açılış pusu olmayan harita pussuz', () => {
    const m = mapById('2-2');
    expect(hazeAlpha(skyPreset(m.theme?.sky), m, 0, LAG)).toBe(0);
  });
});
