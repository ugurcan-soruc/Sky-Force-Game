import { describe, expect, it } from 'vitest';
import { ARMOR_BROKEN_TEXT, BOSS_STAGE_MARKS, shieldAlpha, stageMarkPercents, stageToastText, warnFrac, warnGlowScale } from '../src/ui/bossFx';

describe('boss evre / uyarı yardımcıları', () => {
  it('evre çentikleri %66.7 ve %33.3', () => {
    expect(BOSS_STAGE_MARKS).toHaveLength(2);
    expect(stageMarkPercents()).toEqual([66.7, 33.3]);
  });
  it('evre toast metni', () => {
    expect(stageToastText(2)).toBe('EVRE 2');
    expect(stageToastText(3)).toBe('EVRE 3');
    expect(stageToastText(9)).toBe('EVRE 3');
    expect(ARMOR_BROKEN_TEXT).toBe('ZIRH DELİNDİ');
  });
  it('uyarı ilerlemesi sınırlanır', () => {
    expect(warnFrac(0.5, 1)).toBe(0.5);
    expect(warnFrac(2, 1)).toBe(1);
    expect(warnFrac(-1, 1)).toBe(0);
    expect(warnFrac(0.3, 0)).toBe(1);
  });
  it('ön ışıma büyür', () => {
    expect(warnGlowScale(0, 4)).toBeCloseTo(1);
    expect(warnGlowScale(1, 4)).toBeCloseTo(4);
    expect(warnGlowScale(0.5, 4)).toBeGreaterThan(warnGlowScale(0.2, 4));
  });
  it('kalkan opaklığı süre bitince sıfır, sonlara doğru söner', () => {
    expect(shieldAlpha(1, 0, 1.8)).toBe(0);
    expect(shieldAlpha(1, 1.8, 0)).toBe(0);
    const a = shieldAlpha(0.3, 1.8, 1.8);
    expect(a).toBeGreaterThan(0);
    expect(a).toBeLessThanOrEqual(0.35);
    expect(shieldAlpha(0.3, 0.05, 1.8)).toBeLessThan(a);
  });
});
