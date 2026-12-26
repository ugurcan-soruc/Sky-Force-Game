import { describe, expect, it } from 'vitest';
import { PartTagBook, bossBandName, bossBandSub, partPctText, partTagKey, slowMoScale, SLOWMO_MIN, SLOWMO_TIME, PART_TAG_BREAK_LIFE, partBrokenText } from '../src/ui/bossFx';

describe('bossFx', () => {
  it('yüzde metni yukarı yuvarlar ve sınırlar', () => {
    expect(partPctText(0.621)).toBe('%63');
    expect(partPctText(1)).toBe('%100');
    expect(partPctText(0.001)).toBe('%1');
    expect(partPctText(-1)).toBe('%0');
    expect(partPctText(2)).toBe('%100');
    expect(partPctText(NaN)).toBe('%0');
  });

  it('ad bandı metinleri', () => {
    expect(bossBandSub('mini')).toBe('ARA ANA DÜŞMAN');
    expect(bossBandSub('final')).toBe('BÖLÜM SONU DÜŞMANI');
    expect(bossBandName('ağır helikopter')).toBe('AĞIR HELİKOPTER');
    expect(bossBandName('ışık')).toBe('IŞIK');
  });

  it('parça başına tek etiket, vuruşta yenilenir', () => {
    const b = new PartTagBook();
    b.hit(7, 'gun', 0.8);
    b.tick(0.7);
    b.hit(7, 'gun', 0.6);
    expect(b.tags.size).toBe(1);
    expect(b.tags.get(partTagKey(7, 'gun'))).toMatchObject({ text: '%60', life: 1 });
    b.hit(7, 'wing', 0.5);
    b.hit(8, 'gun', 0.5);
    expect(b.tags.size).toBe(3);
  });

  it('etiket 1 sn sonra düşer', () => {
    const b = new PartTagBook();
    b.hit(1, 'a', 0.5);
    expect(b.tick(0.5)).toEqual([]);
    expect(b.tick(0.6)).toEqual([partTagKey(1, 'a')]);
    expect(b.tags.size).toBe(0);
  });

  it('kopan parça KOPTU yazar, sonraki vuruş yüzdeyi geri getirmez', () => {
    const b = new PartTagBook();
    b.hit(1, 'a', 0.1);
    b.destroyed(1, 'a');
    expect(b.tags.get(partTagKey(1, 'a'))).toMatchObject({ text: 'KOPTU', broken: true });
    b.hit(1, 'a', 0.0);
    expect(b.tags.get(partTagKey(1, 'a'))!.text).toBe('KOPTU');
    expect(b.tick(PART_TAG_BREAK_LIFE)).toEqual([partTagKey(1, 'a')]);
  });

  it('bilinen parça adıyla kopar: "SOL ROKET KAPSÜLÜ KOPTU"', () => {
    const b = new PartTagBook();
    b.destroyed(7, 'pod_l');
    expect(b.tags.get(partTagKey(7, 'pod_l'))!.text).toBe('SOL ROKET KAPSÜLÜ KOPTU');
    expect(partBrokenText('bilinmeyen')).toBe('KOPTU');
  });

  it('yavaş çekim eğrisi: dipte tutar, 1e döner, süre dışı 1', () => {
    expect(slowMoScale(-1)).toBe(1);
    expect(slowMoScale(0)).toBe(SLOWMO_MIN);
    expect(slowMoScale(SLOWMO_TIME * 0.2)).toBe(SLOWMO_MIN);
    expect(slowMoScale(SLOWMO_TIME)).toBe(1);
    expect(slowMoScale(5)).toBe(1);
    let prev = 0;
    for (let t = 0; t < SLOWMO_TIME; t += 0.02) {
      const s = slowMoScale(t);
      expect(s).toBeGreaterThanOrEqual(SLOWMO_MIN);
      expect(s).toBeLessThanOrEqual(1);
      expect(s).toBeGreaterThanOrEqual(prev);
      prev = s;
    }
  });
});
