import { describe, expect, it } from 'vitest';
import { CHAPTERS, MAPS, World, createProfile, enemyById, isMapUnlocked, mapById, migrateProfile, resolveTuning, type InputFrame } from '../src';

const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const IDS = ['1-1', '1-2', '1-3', '1-4', '1-5'];
const THREAT: Record<string, number> = { swarm_drone: 1, jet: 2, patrol_boat: 2, helicopter: 4, gunboat: 5, corvette: 9, frigate: 20, destroyer: 30, tank: 3, aa_gun: 3, bunker: 1, radar: 1, depot: 1 };
const threat = (id: string) => mapById(id).spawns.reduce((s, e) => s + THREAT[e.enemy]! * e.count, 0);

describe('Bölüm 1 haritaları', () => {
  it('MAPS 5 harita, sırayla 1-1 … 1-5; chapters.json ile aynı sıra', () => {
    expect(MAPS.map((m) => m.id)).toEqual(IDS);
    expect(CHAPTERS.find((c) => c.id === 1)!.maps).toEqual(IDS);
    IDS.forEach((id, i) => {
      const m = mapById(id);
      expect(m.chapter).toBe(1);
      expect(m.biome).toBe('coast');
      expect(m.seed).toBe(1101 + i);
    });
  });

  // 1-1 PR #2'nin uzun tanıtım haritası (kendi kuralları map.test.ts'te); artış 1-2'den itibaren
  it('uzunluk ve toplam tehdit 1-2 den itibaren her haritada öncekinden fazla; tehdit yoğunluğu (tehdit / uzunluk) artar', () => {
    for (let i = 2; i < IDS.length; i++) {
      expect(mapById(IDS[i]!).length).toBeGreaterThan(mapById(IDS[i - 1]!).length);
      expect(threat(IDS[i]!)).toBeGreaterThan(threat(IDS[i - 1]!));
    }
    for (let i = 3; i < IDS.length; i++) {
      expect(threat(IDS[i]!) / mapById(IDS[i]!).length).toBeGreaterThan(threat(IDS[i - 1]!) / mapById(IDS[i - 1]!).length);
    }
  });

  it('boss düzeni: 1-2 boss yok; 1-3 bir, 1-4 iki fırkateyn; 1-5 fırkateyn + son muhrip', () => {
    const bosses = (id: string) => mapById(id).spawns.filter((s) => enemyById(s.enemy).boss).map((s) => s.enemy);
    expect(bosses('1-2')).toEqual([]);
    expect(bosses('1-3')).toEqual(['frigate']);
    expect(bosses('1-4')).toEqual(['frigate', 'frigate']);
    const b5 = bosses('1-5');
    expect(b5.at(-1)).toBe('destroyer');
    expect(b5.filter((b) => b === 'frigate').length).toBeGreaterThanOrEqual(1);
    const s5 = mapById('1-5').spawns;
    expect(s5.filter((s) => s.enemy === 'frigate').reduce((n, s) => n + s.count, 0)).toBe(2);
    // eşlik: muhripten sonra devriye botları gelir
    const di = s5.findIndex((s) => s.enemy === 'destroyer');
    expect(s5.slice(di + 1).some((s) => s.enemy === 'patrol_boat')).toBe(true);
  });

  it('her yeni haritada 1-2 garantili drop; en az biri weapon, 1-3 ve sonrasında biri heal', () => {
    for (const id of IDS.slice(1)) {
      const drops = mapById(id).spawns.filter((s) => s.drop);
      expect(drops.length, id).toBeGreaterThanOrEqual(1);
      expect(drops.length, id).toBeLessThanOrEqual(2);
      expect(drops.some((s) => s.drop === 'weapon'), id).toBe(true);
      if (id >= '1-3') expect(drops.some((s) => s.drop === 'heal'), id).toBe(true);
    }
  });

  it('1-1 den 1-5 e tuning artar', () => {
    for (let i = 1; i < IDS.length; i++) {
      expect(resolveTuning(mapById(IDS[i]!)).hp).toBeGreaterThan(resolveTuning(mapById(IDS[i - 1]!)).hp);
    }
  });

  for (const id of IDS) {
    it(`${id}: ölümsüz ve hareketsiz oyuncuyla sonuna kadar oynanır (boss lar çekilir/kayar) ve bitişte tamamlanmış sayılır`, () => {
      const w = new World(mapById(id), 'tb2', { god: true });
      for (let i = 0; i < 60 * 600 && !w.finished; i++) w.step(idle);
      expect(w.finished).toBe(true);
      expect(w.result!.cleared).toBe(true);
      // yapılar ayrı sayılır (structuresTotal); kara bulunamayan kara grubu atlanabilir (yalnız 1-1'de kara hedefi var)
      const total = mapById(id).spawns.reduce((n, s) => n + s.count, 0);
      if (id === '1-1') expect(w.spawned + w.structuresTotal).toBeLessThanOrEqual(total);
      else expect(w.spawned + w.structuresTotal).toBe(total);
    });
  }
});

describe('harita kilidi', () => {
  const order = IDS;

  it('createProfile / migrateProfile: cleared boş başlar; eski kayıttaki bestScore haritaları cleared sayılmaz', () => {
    expect(createProfile('a', 0).cleared).toEqual([]);
    const old = migrateProfile({ bestScore: { '1-1': 5000, '1-2': 100 } }, 'a', 1);
    expect(old.cleared).toEqual([]);
    expect(old.bestScore['1-1']).toBe(5000);
    expect(migrateProfile({ cleared: ['1-1', 3, 'x'] }, 'a', 1).cleared).toEqual(['1-1', 'x']);
    expect(migrateProfile(null, 'a', 1).cleared).toEqual([]);
  });

  it('sıradaki ilk harita hep açık; diğerleri bir önceki cleared ise açık', () => {
    const p = createProfile('a', 0);
    expect(isMapUnlocked(p, '1-1', order)).toBe(true);
    expect(isMapUnlocked(p, '1-2', order)).toBe(false);
    p.cleared.push('1-1');
    expect(isMapUnlocked(p, '1-2', order)).toBe(true);
    expect(isMapUnlocked(p, '1-3', order)).toBe(false);
    // atlama yok: yalnız 1-3 cleared iken 1-4 açılır ama 1-2 hâlâ kilitli
    p.cleared.push('1-3');
    expect(isMapUnlocked(p, '1-2', order)).toBe(true);
    expect(isMapUnlocked(p, '1-4', order)).toBe(true);
    expect(isMapUnlocked(p, '1-5', order)).toBe(false);
  });

  it('sırada olmayan kimlik kapalı; bestScore tek başına kilit açmaz; fonksiyon profili değiştirmez', () => {
    const p = createProfile('a', 0);
    p.bestScore['1-1'] = 9999;
    const snapshot = JSON.stringify(p);
    expect(isMapUnlocked(p, '1-2', order)).toBe(false);
    expect(isMapUnlocked(p, '9-9', order)).toBe(false);
    expect(isMapUnlocked(p, '1-1', [])).toBe(false);
    expect(JSON.stringify(p)).toBe(snapshot);
  });
});
