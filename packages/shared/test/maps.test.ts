import { describe, expect, it } from 'vitest';
import { CHAPTERS, MAPS, World, createProfile, enemyById, isMapUnlocked, mapById, migrateProfile, resolveTuning,
  scaledCount, type InputFrame } from '../src';

const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const IDS = ['1-1', '1-2', '1-3', '1-4', '1-5', '1-6', '1-7', '1-8', '1-9', '1-10'];
/** ilk yarı (1-1…1-5) ve ikinci yarı (1-6…1-10): ikinci yarı 1-5 sonrası bir nefeslikle yeniden tırmanır */
const FIRST = IDS.slice(0, 5);
const SECOND = IDS.slice(5);
const THREAT: Record<string, number> = { swarm_drone: 1, jet: 2, patrol_boat: 2, helicopter: 4, gunboat: 5, corvette: 9, frigate: 20, destroyer: 30, tank: 3, aa_gun: 3, bunker: 1, radar: 1, depot: 1 };
const threat = (id: string) => mapById(id).spawns.reduce((s, e) => s + THREAT[e.enemy]! * e.count, 0);

describe('Bölüm 1 haritaları', () => {
  it('MAPS 10 harita, sırayla 1-1 … 1-10; chapters.json ile aynı sıra', () => {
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
  it('uzunluk ve toplam tehdit her yarıda (1-2…1-5, 1-6…1-10) öncekinden fazla; tehdit yoğunluğu (tehdit / uzunluk) artar', () => {
    for (const [ids, from] of [[FIRST, 2], [SECOND, 1]] as const) {
      for (let i = from; i < ids.length; i++) {
        expect(mapById(ids[i]!).length, ids[i]).toBeGreaterThan(mapById(ids[i - 1]!).length);
        expect(threat(ids[i]!), ids[i]).toBeGreaterThan(threat(ids[i - 1]!));
        if (ids === SECOND || i >= 3) expect(threat(ids[i]!) / mapById(ids[i]!).length, ids[i]).toBeGreaterThan(threat(ids[i - 1]!) / mapById(ids[i - 1]!).length);
      }
    }
    // ikinci yarı 1-5'in yoğunluğunun en az %90'ıyla başlar (birden kolaylaşmaz; 1-5'in yoğunluğunu üç boss şişirir)
    // ve 1-10, 1-5'ten yoğundur
    const dens = (id: string) => threat(id) / mapById(id).length;
    expect(dens('1-6')).toBeGreaterThanOrEqual(dens('1-5') * 0.9);
    expect(dens('1-10')).toBeGreaterThan(dens('1-5'));
    expect(mapById('1-10').length).toBeGreaterThan(mapById('1-5').length);
  });

  it('1-1 dışında her haritada kara hedefi (yapı) ve sivil bölgesi var', () => {
    for (const id of IDS.slice(1)) {
      const m = mapById(id);
      expect(m.spawns.some((s) => enemyById(s.enemy).structure), id).toBe(true);
      expect((m.zones ?? []).some((z) => z.type === 'civilians'), id).toBe(true);
      expect(m.terrain, id).toBeDefined();
    }
  });

  it('boss düzeni: 1-2 boss yok; 1-3 bir, 1-4 iki fırkateyn; 1-5 fırkateyn + son muhrip; 1-6 yok, 1-7/1-8 bir, 1-9 iki fırkateyn, 1-10 fırkateyn + son muhrip', () => {
    const bosses = (id: string) => mapById(id).spawns.filter((s) => enemyById(s.enemy).boss).map((s) => s.enemy);
    expect(bosses('1-2')).toEqual([]);
    expect(bosses('1-3')).toEqual(['frigate']);
    expect(bosses('1-4')).toEqual(['frigate', 'frigate']);
    const b5 = bosses('1-5');
    expect(b5.at(-1)).toBe('destroyer');
    expect(b5.filter((b) => b === 'frigate').length).toBeGreaterThanOrEqual(1);
    const s5 = mapById('1-5').spawns;
    expect(s5.filter((s) => s.enemy === 'frigate').reduce((n, s) => n + s.count, 0)).toBe(2);
    // muhrip final: haritanın son doğuşu; önündeki dalgada devriye botları var
    const di = s5.findIndex((s) => s.enemy === 'destroyer');
    expect(di).toBe(s5.length - 1);
    expect(s5.slice(di - 4, di).some((s) => s.enemy === 'patrol_boat')).toBe(true);
    expect(bosses('1-6')).toEqual([]);
    expect(bosses('1-7')).toEqual(['frigate']);
    expect(bosses('1-8')).toEqual(['frigate']);
    expect(bosses('1-9')).toEqual(['frigate', 'frigate']);
    expect(bosses('1-10')).toEqual(['frigate', 'destroyer']);
  });

  it('her yeni haritada 1-2 garantili drop; en az biri weapon, 1-3 ve sonrasında biri heal', () => {
    for (const id of IDS.slice(1)) {
      const drops = mapById(id).spawns.filter((s) => s.drop);
      expect(drops.length, id).toBeGreaterThanOrEqual(1);
      expect(drops.length, id).toBeLessThanOrEqual(2);
      expect(drops.some((s) => s.drop === 'weapon'), id).toBe(true);
      if (IDS.indexOf(id) >= 2) expect(drops.some((s) => s.drop === 'heal'), id).toBe(true);
    }
  });

  it('1-1 den 1-10 a tuning artar; geliştirmeler açıldıktan sonra (1-4+) can daha hızlı büyür', () => {
    expect(resolveTuning(mapById('1-3')).hp).toBeCloseTo(0.99, 6);
    expect(resolveTuning(mapById('1-5')).hp).toBeCloseTo(1.2, 6);
    expect(resolveTuning(mapById('1-10')).hp).toBeCloseTo(1.9, 6);
    for (let i = 1; i < IDS.length; i++) {
      expect(resolveTuning(mapById(IDS[i]!)).hp).toBeGreaterThan(resolveTuning(mapById(IDS[i - 1]!)).hp);
    }
  });

  for (const id of IDS) {
    it(`${id}: ölümsüz ve hareketsiz oyuncuyla sonuna kadar oynanır (boss lar çekilir/kayar) ve bitişte tamamlanmış sayılır`, () => {
      const w = new World(mapById(id), 'tb2', { god: true });
      // sivil bölgesi oyuncunun erişimindeyken (ekranın alt yarısı) ekranda en fazla 1 ateş eden düşman olur:
      // beklemek bir nefeslik olmalı, çatışmanın ortasında değil
      let calmMax = 0;
      for (let i = 0; i < 60 * 600 && !w.finished; i++) {
        w.step(idle);
        for (const zn of w.zones) {
          const dz = zn.z - w.scroll;
          if (zn.type !== 'civilians' || zn.state !== 'idle' || dz > 16 || dz < -6) continue;
          const shooters = w.enemies.filter((e) => e.hp > 0 && (e.def.fire || e.def.weapons?.length) && e.z - w.scroll < 22 && e.z - w.scroll > -12).length;
          calmMax = Math.max(calmMax, shooters);
        }
      }
      expect(calmMax, 'sivil bölgesinin çevresi').toBeLessThanOrEqual(1);
      expect(w.finished).toBe(true);
      expect(w.result!.cleared).toBe(true);
      // yapılar ayrı sayılır (structuresTotal); 1-1'de kara bulunamayan kara grubu atlanabilir, diğer haritalarda her kara hedefi karaya oturur
      const density = resolveTuning(mapById(id)).density;
      const total = mapById(id).spawns.reduce((n, s) => n + scaledCount(s, density), 0);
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

describe('boss finali', () => {
  it('boss lu her haritada son boss haritanın son doğuşudur (boss öldürülen son düşman olur)', () => {
    for (const m of MAPS) {
      const idx = m.spawns.map((s, i) => (enemyById(s.enemy).boss ? i : -1)).filter((i) => i >= 0);
      if (!idx.length) continue;
      expect(idx.at(-1), m.id).toBe(m.spawns.length - 1);
    }
  });
});
