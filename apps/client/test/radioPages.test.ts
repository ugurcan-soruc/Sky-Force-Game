import { MAPS, storyFor } from '@gokpence/shared';
import { describe, expect, it } from 'vitest';
import { lineTime } from '../src/game/radio';
import { radioPages } from '../src/game/uiStore';

const texts = MAPS.flatMap((m) => (storyFor(m.id)?.radio ?? []).filter((c) => c.on !== 'mapClear').flatMap((c) => c.lines.map((l) => l.text)));

describe('telsiz sayfaları', () => {
  it('bütün telsiz metinleri eksiksiz sayfalanır, sayfa iki satırı aşmaz', () => {
    expect(texts.length).toBeGreaterThan(100);
    for (const t of texts) {
      const pages = radioPages(t);
      expect(pages.join(' ')).toBe(t);
      for (const p of pages) expect(p.length).toBeLessThanOrEqual(44);
    }
  });

  it('kısa metin tek sayfa; son sayfada tek kelime kalmaz; vurgu bölünmez', () => {
    expect(radioPages('Anlaşıldı.')).toEqual(['Anlaşıldı.']);
    expect(radioPages('aaaa bbbb cccc dddd eeee ffff gggg hhhh iiii jj')).toEqual(['aaaa bbbb cccc dddd eeee', 'ffff gggg hhhh iiii jj']);
    expect(radioPages(`${'a'.repeat(40)} *Kara Yel*'in`)[1]).toBe("*Kara Yel*'in");
  });

  it('sayfa okunacak kadar kalır (en çok 17 harf/sn)', () => {
    for (const p of texts.flatMap(radioPages)) expect(p.length / lineTime(p)).toBeLessThanOrEqual(17);
  });
});
