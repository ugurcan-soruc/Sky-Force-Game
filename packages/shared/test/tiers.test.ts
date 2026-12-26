import { describe, expect, it } from 'vitest';
import { applyRunRewards, applyTier, createProfile, ECONOMY, isTierUnlocked, mapById, markCleared, migrateProfile, missionId, PROFILE_VERSION, stageTotal, tierScale, TIERS, type RunResult, type TierScale, World } from '../src';

const order = ['1-1', '1-2', '1-3'];
const ids = (mapId: string) => mapById(mapId).missions.map(missionId);

describe('kademe çarpanları', () => {
  it('sıra ve değerler', () => {
    expect(TIERS).toEqual(['normal', 'hard', 'nightmare']);
    expect(tierScale('normal')).toMatchObject({ hp: 1, bossHp: 0.8, fireInterval: 1, bulletSpeed: 1, damage: 1, extraShots: 0, extraBullets: 0, reinforce: 0, density: 1 });
    expect(tierScale('hard')).toMatchObject({ hp: 1.25, bossHp: 1.0125, fireInterval: 0.82, bulletSpeed: 1.16, damage: 1.25, extraShots: 1, extraBullets: 3, reinforce: 0.35, density: 1.2 });
    expect(tierScale('nightmare')).toMatchObject({ hp: 1.6, bossHp: 1.425, fireInterval: 0.68, bulletSpeed: 1.3, damage: 2, extraShots: 2, extraBullets: 9, reinforce: 0.5, density: 1.4 });
  });
  it('düşman hareketi kademeyle sertleşir: dron daha keskin döner, jet daha geç kıvrılır, salvo artar', () => {
    const [n, h, k] = TIERS.map((t) => tierScale(t)) as [TierScale, TierScale, TierScale];
    // Bölüm 1: Kâbus her yönden Zor'dan sert (Zor'un sayısı, canı, mermisi ve hasarı kullanıcı isteğiyle düştü)
    const [, h1, k1] = TIERS.map((t) => tierScale(t, 1)) as [TierScale, TierScale, TierScale];
    for (const [a, b] of [[h, h1], [h1, k1]] as const) {
      expect(b.bossHp).toBeGreaterThan(a.bossHp);
      expect(b.damage).toBeGreaterThan(a.damage);
      expect(b.bulletSpeed).toBeGreaterThan(a.bulletSpeed);
      expect(b.fireInterval).toBeLessThan(a.fireInterval);
    }
    expect(k1.hp).toBeGreaterThan(h1.hp);
    expect(k1.density).toBeGreaterThan(h1.density);
    expect(tierScale('hard', 2)).toEqual(h);
    for (const [a, b] of [[n, h], [h, k]] as const) {
      expect(b.droneTurn).toBeGreaterThan(a.droneTurn);
      expect(b.jetExitAt).toBeLessThan(a.jetExitAt);
      expect(b.jetSalvos).toBeGreaterThanOrEqual(a.jetSalvos);
    }
  });
  it('salvodaki mermi sayısı kademeyle artar (4-1 tomruk kamyonu salvosu)', () => {
    const burst = (tier: (typeof TIERS)[number]): number => {
      const w = new World({ ...mapById('4-1'), spawns: [{ at: 1, enemy: 'logging_truck', pattern: 'land', count: 1, x: 0 }], tuning: { hp: 1000, easeIn: 1, easeLen: 1 } }, 'tb2', { tier, god: true, noEscapeCheck: true });
      const seen = new Set<unknown>();
      const born: number[] = [];
      for (let i = 0; i < 60 * 20; i++) {
        w.step({ dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 });
        for (const b of w.enemyBullets) {
          if (seen.has(b)) continue;
          seen.add(b);
          born.push(w.time);
        }
      }
      // en kalabalık salvo: 0,7 sn içinde doğan mermiler
      return Math.max(...born.map((t0) => born.filter((x) => x >= t0 && x < t0 + 0.7).length));
    };
    // Normal'de yavaş serinin bir mermisi üst üste binme kuralıyla elenebilir: sayı değil artış denetlenir
    const [n, h, k] = TIERS.map(burst) as [number, number, number];
    expect(h).toBeGreaterThan(n);
    expect(k).toBeGreaterThan(h);
  });
  it("Zor'da aynı anda en çok 3 helikopter, jetle birlikte en çok 2; düşürme taşıyan grup yine gelir", () => {
    const at = (enemy: string, count: number, drop?: 'heal') => ({ at: 1, enemy, pattern: 'line' as const, count, x: 0, ...(drop ? { drop } : {}) });
    const say = (spawns: ReturnType<typeof at>[], tier: (typeof TIERS)[number]): number[] => {
      const w = new World({ ...mapById('1-1'), spawns }, 'tb2', { tier, god: true });
      for (let i = 0; i < 60; i++) w.step({ dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 });
      return ['helicopter', 'jet'].map((e) => w.enemies.filter((x) => x.def.id === e).length);
    };
    expect(say([at('helicopter', 5)], 'hard')).toEqual([3, 0]);
    expect(say([at('jet', 2), at('helicopter', 4)], 'hard')).toEqual([2, 2]);
    expect(say([at('helicopter', 3), at('jet', 2, 'heal')], 'hard')).toEqual([3, 1]);
    expect(say([at('helicopter', 5)], 'normal')).toEqual([5, 0]);
    // Normal: aynı anda en çok 5 jet
    expect(say([at('jet', 3), at('jet', 3)], 'normal')).toEqual([0, 5]);
  });
  it('applyTier saf; easeIn/easeLen değişmez', () => {
    const t = { hp: 2, fireInterval: 1, bulletSpeed: 1.5, easeIn: 1.3, easeLen: 400, density: 1, unitHp: 1, normalUnitHp: 1, damage: 1, bossAggro: 0, bossHp: 1 };
    const o = applyTier(t, 'nightmare');
    expect(o.hp).toBeCloseTo(3.2);
    expect(o.bossHp).toBeCloseTo(1.425);
    expect(o.damage).toBeCloseTo(2);
    expect(o.density).toBeCloseTo(1.4);
    expect(o.fireInterval).toBeCloseTo(0.68);
    expect(o.bulletSpeed).toBeCloseTo(1.95);
    expect(o.easeIn).toBe(1.3);
    expect(t.hp).toBe(2);
    expect(applyTier(t, 'normal')).toEqual({ ...t, bossHp: 0.8 });
  });
});

describe('kademe kilidi', () => {
  it('normal = harita kilidi', () => {
    const p = createProfile('a', 0);
    expect(isTierUnlocked(p, '1-1', 'normal', order)).toBe(true);
    expect(isTierUnlocked(p, '1-2', 'normal', order)).toBe(false);
  });
  it('zor: 3/4 kapalı, 4/4 açık; kâbus zor 4/4 ister; kademeler karışmaz', () => {
    const p = createProfile('a', 0);
    const all = ids('1-1');
    expect(all.length).toBeGreaterThan(0);
    p.medals.normal['1-1'] = all.slice(0, -1);
    expect(isTierUnlocked(p, '1-1', 'hard', order)).toBe(false);
    p.medals.normal['1-1'] = [...all];
    expect(isTierUnlocked(p, '1-1', 'hard', order)).toBe(true);
    expect(isTierUnlocked(p, '1-1', 'nightmare', order)).toBe(false);
    p.medals.hard['1-1'] = [...all];
    expect(isTierUnlocked(p, '1-1', 'nightmare', order)).toBe(true);
    // normal 4/4 başka haritayı açmaz; kilitli harita kademesi de kapalı
    expect(isTierUnlocked(p, '1-2', 'hard', order)).toBe(false);
    p.medals.hard['1-1'] = [];
    p.medals.nightmare['1-1'] = [...all];
    expect(isTierUnlocked(p, '1-1', 'nightmare', order)).toBe(false);
  });
});

describe('profil v2 göçü', () => {
  it('kademe bitirme listesi: eski kayıtta madalyadan çıkarılır, yenisinde korunur', () => {
    const old = migrateProfile({ version: 2, bestScore: { normal: {}, hard: { '1-1': 5, '1-2': 5 }, nightmare: {} }, medals: { normal: {}, hard: { '1-1': ['killPct:1'], '1-2': [] }, nightmare: {} } }, 'x', 1);
    expect(old.tierCleared).toEqual({ normal: [], hard: ['1-1'], nightmare: [] });
    markCleared(old, '1-2', 'hard');
    expect(migrateProfile(JSON.parse(JSON.stringify(old)), 'x', 1).tierCleared).toEqual({ normal: [], hard: ['1-1', '1-2'], nightmare: [] });
  });
  it('kademe bitirme listesi: yalnız Zor/Kâbus tutan kayıtta Normal `cleared`den gelir, öbürleri korunur', () => {
    const p = migrateProfile({ version: 2, cleared: ['1-1', '1-2'], tierCleared: { hard: ['1-1'], nightmare: ['1-1'] }, medals: { normal: {}, hard: {}, nightmare: {} } }, 'x', 1);
    expect(p.tierCleared).toEqual({ normal: ['1-1', '1-2'], hard: ['1-1'], nightmare: ['1-1'] });
  });
  it('1-4 ve 3-7: kazanılmış zincir ×4 madalyası ×3 sayılır, Zor geri kilitlenmez', () => {
    const p = migrateProfile({ version: 2, cleared: ['1-4'], medals: { normal: { '1-4': ids('1-4').map((m) => m.replace('chain:3', 'chain:4')), '1-9': ['chain:4'] }, hard: {}, nightmare: {} } }, 'x', 1);
    expect(isTierUnlocked(p, '1-4', 'hard', ['1-4'])).toBe(true);
    expect(p.medals.normal['1-9']).toEqual(['chain:4']);
  });
  it('v1 düz medals/bestScore normal altına taşınır', () => {
    const p = migrateProfile({ version: 1, medals: { '1-1': ['a'] }, bestScore: { '1-1': 500 }, oz: 7 }, 'x', 1);
    expect(p.version).toBe(PROFILE_VERSION);
    expect(p.medals).toEqual({ normal: { '1-1': ['a'] }, hard: {}, nightmare: {} });
    expect(p.bestScore).toEqual({ normal: { '1-1': 500 }, hard: {}, nightmare: {} });
    expect(p.oz).toBe(7);
  });
  it('v2 korunur; gidiş-dönüş JSON', () => {
    const p = createProfile('a', 0);
    p.medals.hard['1-1'] = ['m'];
    p.bestScore.nightmare['1-2'] = 9;
    const q = migrateProfile(JSON.parse(JSON.stringify(p)), 'a', 1);
    expect(q).toEqual(p);
  });
  it('bozuk alanlar boş kademelerle dolar', () => {
    const p = migrateProfile({ version: 2, medals: 'x', bestScore: { normal: [1], hard: { a: 'z', b: 3 } } }, 'a', 1);
    expect(p.medals).toEqual({ normal: {}, hard: {}, nightmare: {} });
    expect(p.bestScore.normal).toEqual({});
    expect(p.bestScore.hard).toEqual({ b: 3 });
    expect(migrateProfile(null, 'a', 1).medals.nightmare).toEqual({});
  });
});

describe('etap çarpanı', () => {
  it('stageTotal', () => {
    const b = [{ label: 'a', points: 100 }, { label: 'b', points: 50 }];
    expect(stageTotal(b, 0)).toEqual({ subtotal: 150, multiplier: 1, total: 150 });
    expect(stageTotal(b, 4)).toEqual({ subtotal: 150, multiplier: 5, total: 750 });
  });
});

describe('kademe başına ilk madalya ödülü', () => {
  it('her kademede madalya Öz bir kez verilir', () => {
    const res = { mapId: '1-1', score: 0, oz: 0, ozMissed: 0, medals: [{ id: 'a', done: true }] } as unknown as RunResult;
    const p = createProfile('a', 0);
    const normalPrev = ['a'];
    expect(applyRunRewards(p, res, normalPrev).medalOz).toBe(0);
    expect(applyRunRewards(p, res, p.medals.hard['1-1'] ?? []).medalOz).toBe(ECONOMY.medalOz);
  });
});
