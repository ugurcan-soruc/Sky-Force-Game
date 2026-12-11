import { describe, expect, it } from 'vitest';
import { HANGAR_TUTORIAL, MAPS, STORIES, enemyById, mapById, storyFor, validateStory } from '../src';

describe('hikâye verisi', () => {
  it('her haritanın hikâyesi var', () => {
    for (const m of MAPS.filter((x) => x.id.startsWith('1-'))) expect(storyFor(m.id), m.id).not.toBeNull(); // Bölüm 2'nin hikâyesi yok (storyFor null döner)
  });

  for (const s of STORIES) {
    it(`${s.map}: telsiz tetikleyicileri haritayla uyumlu`, () => {
      expect(validateStory(s, mapById(s.map), (id) => !!enemyById(id).boss)).toEqual([]);
    });
  }

  it('bossDown: haritada olmayan boss/sıra reddedilir, olan kabul edilir; rescued bilinmeyen', () => {
    const isBoss = (id: string) => !!enemyById(id).boss;
    const map = MAPS.find((m) => m.spawns.some((s) => isBoss(s.enemy)));
    expect(map).toBeDefined();
    const boss = map!.spawns.find((s) => isBoss(s.enemy))!.enemy;
    const base = STORIES.find((s) => s.map === map!.id) ?? STORIES[0]!;
    const run = (cue: { on: string; enemy?: string; nth?: number }) =>
      validateStory({ ...base, radio: [{ ...cue, lines: [{ who: 'kontrol', text: 'x' }] }, ...base.radio.filter((c) => c.on === 'mapStart' || c.on === 'mapClear')] }, map!, isBoss);
    expect(run({ on: 'bossDown', enemy: boss })).toEqual([]);
    expect(run({ on: 'bossDown', enemy: boss, nth: 99 })).toHaveLength(1);
    expect(run({ on: 'bossDown', enemy: 'yok-boyle-dusman' })).toHaveLength(1);
    expect(run({ on: 'rescued' })).toEqual(['rescued: bilinmeyen tetikleyici']);
  });

  it('önsöz yalnız ilk haritada', () => {
    expect(STORIES.filter((s) => s.prologue?.length).map((s) => s.map)).toEqual(['1-1']);
  });

  it('metinlerde uzun tire yok (üslup kuralı)', () => {
    const all = JSON.stringify(STORIES);
    expect(all.includes('—')).toBe(false);
  });
});

describe('hangar tanıtımı', () => {
  it('Ece anlatır, Çaylak takar; bütün geliştirmeler anılır, uzun çizgi yok', () => {
    expect(HANGAR_TUTORIAL.length).toBeGreaterThan(5);
    const who = new Set(HANGAR_TUTORIAL.map((l) => l.who).filter(Boolean));
    expect(who.has('ece')).toBe(true);
    expect(who.has('caylak')).toBe(true);
    const all = HANGAR_TUTORIAL.map((l) => l.text).join(' ');
    for (const w of ['yüzde on beş', 'yüzde yirmi', 'yüzde yirmi beş', 'Mühimmat', 'batarya']) expect(all).toContain(w);
    expect(all).not.toMatch(/[—–]/);
  });
});
