import { describe, expect, it } from 'vitest';
import { AIRCRAFT, enemyById, upgradeCost, ABILITY_CD_CUT, HULL_STEP, ECONOMY, PLAYER_VISUAL_SCALE, SCROLL_SPEED, World, effectiveCombatStats, aircraftById, applyRunRewards, createProfile, mapById, missionOz, xpToNext, type InputFrame, type RunResult } from '../src';

const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };

describe('Öz kristalleri', () => {
  it('düşman ölünce oynak miktarda, dağınık Öz saçar', () => {
    const map = { ...mapById('1-1'), length: 200, terrain: undefined, spawns: [{ at: 1, enemy: 'bunker', pattern: 'land' as const, count: 1, x: 6 }], zones: [], sections: [] };
    const w = new World(map, 'tb2', { god: true });
    for (let i = 0; i < 600 && w.enemies.length === 0; i++) w.step(idle);
    const e = w.enemies[0]!;
    w.devKillAll();
    const total = w.crystals.reduce((n, c) => n + c.value, 0);
    const mean = e.def.score * w.ozRate;
    expect(total).toBeGreaterThanOrEqual(Math.floor(mean * (1 - ECONOMY.dropSpread)));
    expect(total).toBeLessThanOrEqual(Math.ceil(mean * (1 + ECONOMY.dropSpread)));
    // dağılır: kristaller aynı noktada değil
    if (w.crystals.length > 1) { w.step(idle); expect(new Set(w.crystals.map((c) => c.x.toFixed(2))).size).toBeGreaterThan(1); }
    expect(w.crystals.length).toBeLessThanOrEqual(ECONOMY.maxCrystalsPerKill);
  });

  it('kısa mıknatıs: uzaktaki kristal çekilmez, yaklaşınca çekilip toplanır', () => {
    const w = new World(mapById('1-1'), 'tb2', { god: true });
    w.step(idle);
    // oyuncunun mıknatıs yarıçapına bir kristal koy
    w.crystals.push({ uid: 99999, x: w.player.x + w.magnetRadius + 1.2, y: w.player.y, z: w.player.z + 1, vx: 0, vz: 0, value: 7 });
    w.step(idle);
    expect(w.ozCollected).toBe(0);
    expect(w.crystals.find((c) => c.uid === 99999)!.x).toBeCloseTo(w.player.x + w.magnetRadius + 1.2);
    w.crystals.push({ uid: 99997, x: w.player.x + w.magnetRadius * 0.9, y: w.player.y, z: w.player.z, vx: 0, vz: 0, value: 7 });
    for (let i = 0; i < 30; i++) w.step(idle);
    expect(w.ozCollected).toBe(7);
  });

  it('kristal oyuncuyla birlikte ilerlemez: saçılma sönünce dünyada sabit, ekrana göre geride kalır', () => {
    const map = { ...mapById('1-1'), length: 400, terrain: undefined, spawns: [{ at: 1, enemy: 'bunker', pattern: 'land' as const, count: 1, x: 6 }], zones: [], sections: [] };
    const w = new World(map, 'tb2', { god: true });
    for (let i = 0; i < 600 && w.enemies.length === 0; i++) w.step(idle);
    w.devKillAll();
    expect(w.crystals.length).toBeGreaterThan(0);
    // saçılma hızı ~3 sn'de söner (e^-2,5t); oyuncu sabit dz'de, idle, kristallerden uzakta
    for (let i = 0; i < 180; i++) w.step(idle);
    const before = w.crystals.map((c) => ({ uid: c.uid, z: c.z, rel: c.z - w.scroll }));
    expect(before.length).toBeGreaterThan(0);
    const dzPlayer = w.player.z - w.scroll;
    const scroll0 = w.scroll;
    for (let i = 0; i < 120; i++) w.step(idle);
    expect(w.player.z - w.scroll).toBeCloseTo(dzPlayer, 6);
    const moved = w.scroll - scroll0;
    expect(moved).toBeGreaterThan(SCROLL_SPEED * 2 - 0.1);
    for (const b of before) {
      const c = w.crystals.find((k) => k.uid === b.uid)!;
      expect(c.z, 'dünya z sabit').toBeCloseTo(b.z, 1);
      expect(c.z - w.scroll, 'ekrana göre geride kalır').toBeCloseTo(b.rel - moved, 1);
    }
  });

  it('kristal yarıçapa girince toplanır; girene dek dünyada durur', () => {
    const w = new World(mapById('1-1'), 'tb2', { god: true });
    for (let i = 0; i < 30; i++) w.step(idle);
    const z0 = w.player.z + 8;
    w.crystals.push({ uid: 99950, x: w.player.x, y: w.player.y, z: z0, vx: 0, vz: 0, value: 9 });
    let f = 0;
    for (; f < 240 && w.ozCollected === 0; f++) {
      const c = w.crystals.find((k) => k.uid === 99950);
      if (c && Math.hypot(c.x - w.player.x, c.z - w.player.z) > w.magnetRadius + w.pickupHit.length + 1.5) expect(c.z).toBe(z0);
      w.step(idle);
    }
    expect(w.ozCollected).toBe(9);
    expect(f).toBeGreaterThan(30); // oyuncu ~8 birim uzaktaki sabit kristale ~4 birim/sn ile yetişir
    expect(w.crystals.some((k) => k.uid === 99950)).toBe(false);
  });

  it('mıknatıs çemberinin çapı uçağın ekranda görünen kanat açıklığı; Öz Mıknatısı yükseltmesi büyütür', () => {
    for (const id of ['tb2', 'tb3', 'akinci', 'kizilelma']) {
      const w = new World(mapById('1-1'), id, { god: true });
      expect(w.magnetRadius).toBeCloseTo((aircraftById(id).stats.hit.span * PLAYER_VISUAL_SCALE) / 2, 9);
    }
    const up = new World(mapById('1-1'), 'tb2', { god: true, upgrades: { magnet: 2 } });
    expect(up.magnetRadius).toBeCloseTo(((aircraftById('tb2').stats.hit.span * PLAYER_VISUAL_SCALE) / 2) * 1.5, 9);
    // çember kanadın ortasında; kristal gövdesiyle (yarıçap ~0,6) çembere değince çekilir, uzaktaki çekilmez
    const w = new World(mapById('1-1'), 'kizilelma', { god: true });
    w.step(idle);
    const r = w.magnetRadius;
    const wz = w.player.z + aircraftById('kizilelma').stats.hit.wingZ * PLAYER_VISUAL_SCALE;
    w.crystals.push({ uid: 99990, x: w.player.x + r + 1.2, y: w.player.y, z: wz, vx: 0, vz: 0, value: 3 });
    w.crystals.push({ uid: 99991, x: w.player.x - (r + 0.45), y: w.player.y, z: wz, vx: 0, vz: 0, value: 4 });
    for (let i = 0; i < 30; i++) w.step(idle);
    expect(w.ozCollected).toBe(4);
  });

  it('uçağın gövdesine (burun, kuyruk) değen kristal çember dışında da toplanır (Kızılelma: boy > kanat açıklığı)', () => {
    const w = new World(mapById('1-1'), 'kizilelma', { god: true });
    w.step(idle);
    const hit = w.pickupHit;
    expect(hit.length).toBeGreaterThan(hit.span);
    // kuyruk kanadının arka köşesine değen ve buruna değen kristal: ikisi de çemberin dışında
    w.crystals.push({ uid: 99980, x: w.player.x + 1.3, y: w.player.y, z: w.player.z - hit.length / 2 - 0.45, vx: 0, vz: 0, value: 5 });
    w.crystals.push({ uid: 99981, x: w.player.x, y: w.player.y, z: w.player.z + hit.length / 2 + 0.4, vx: 0, vz: 0, value: 6 });
    // uçaktan uzak kristal toplanmaz
    w.crystals.push({ uid: 99982, x: w.player.x + 4, y: w.player.y, z: w.player.z - 3, vx: 0, vz: 0, value: 100 });
    for (let i = 0; i < 30; i++) w.step(idle);
    expect(w.ozCollected).toBe(11);
  });

  it('kaçan kristal kayıp sayılır', () => {
    const w = new World(mapById('1-1'), 'tb2', { god: true });
    w.step(idle);
    w.crystals.push({ uid: 99998, x: w.field.halfW - 0.5, y: w.player.y, z: w.scroll + w.field.despawnDz + 0.5, vx: 0, vz: 0, value: 5 });
    w.player.x = -w.field.halfW + 1;
    for (let i = 0; i < 120; i++) w.step(idle);
    expect(w.ozMissed).toBe(5);
    expect(w.ozCollected).toBe(0);
  });

  it('görev başına Öz hedefi: Normal 500-1000, bölüm başına +500, Zor +1000, Kâbus +2000', () => {
    expect([missionOz('1-1'), missionOz('1-10')]).toEqual([500, 1000]);
    expect([missionOz('2-1'), missionOz('2-10')]).toEqual([1000, 1500]);
    expect([missionOz('4-1'), missionOz('4-10')]).toEqual([2000, 2500]);
    expect(missionOz('4-10', 'hard')).toBe(3500);
    expect(missionOz('4-10', 'nightmare')).toBe(4500);
  });

  it('haritada düşen toplam Öz, düşman sayısından bağımsız olarak hedefe bağlıdır', () => {
    for (const tier of ['normal', 'hard', 'nightmare'] as const) {
      const w = new World(mapById('2-10'), 'tb3', { tier });
      const toplam = w.map.spawns.reduce((n, s) => n + s.count * enemyById(s.enemy).score * (enemyById(s.enemy).boss ? 1.5 : 1), 0);
      expect(toplam * w.ozRate).toBeCloseTo(missionOz('2-10', tier) * ECONOMY.missionOz.dropMargin, 3);
    }
  });

  it('geliştirme fiyatları pahalı uçakta artar', () => {
    expect(AIRCRAFT.map((a) => a.upgradeSetCost)).toEqual([34500, 11475, 27000, 40500]);
    const tb2 = aircraftById('tb2');
    expect(Object.values(tb2.upgradeCosts!).flat().reduce((a, b) => a + b, 0)).toBe(tb2.upgradeSetCost);
    // kullanıcı: ilk üç görevin ~3000 Öz'ü 2 hız + 1 roket + 1 ek ya da 1 hız + 2 roket + 1 ek alsın
    const c = (key: 'fireRate' | 'damage' | 'hull' | 'magnet', lv: number) => upgradeCost(key, lv, 'tb2')!;
    for (const s of [c('fireRate', 0) + c('fireRate', 1) + c('damage', 0) + c('hull', 0), c('fireRate', 0) + c('damage', 0) + c('damage', 1) + c('magnet', 0)]) {
      expect(s).toBeGreaterThanOrEqual(2700);
      expect(s).toBeLessThanOrEqual(3100);
    }
    for (const a of AIRCRAFT) if (!a.upgradeCosts) expect(upgradeCost('munition', 1, a.id), a.id).toBe(Math.round((3000 * a.upgradeSetCost!) / 34900 / 10) * 10);
  });

  it('tam görev Öz kazandırır ve sonuçla tutarlı', () => {
    const w = new World(mapById('1-1'), 'tb2', { god: true, oneShot: true });
    for (let i = 0; i < 60 * 300 && !w.finished; i++) w.step(idle);
    const r = w.result!;
    expect(r.oz).toBe(w.ozCollected);
    expect(r.oz).toBeGreaterThan(0);
  });
});

describe('görev sonu ödülleri', () => {
  const res = (patch: Partial<RunResult>): RunResult =>
    ({ mapId: '1-1', score: 10000, oz: 120, ozMissed: 0, medals: [{ id: 'a', done: true }, { id: 'b', done: false }], ...patch }) as unknown as RunResult;

  it('Öz, XP ve yeni madalya ödülü', () => {
    const p = createProfile('t', 0);
    const oz0 = p.oz;
    const r = applyRunRewards(p, res({}), []);
    expect(r.newMedals).toBe(1);
    expect(r.medalOz).toBe(ECONOMY.medalOz);
    expect(p.oz).toBe(oz0 + 120 + ECONOMY.medalOz);
    expect(r.xp).toBe(Math.round(10000 * ECONOMY.xpPerPoint) + ECONOMY.medalXp);
  });

  it('daha önce alınan madalya tekrar ödül vermez', () => {
    const p = createProfile('t', 0);
    const r = applyRunRewards(p, res({}), ['a']);
    expect(r.newMedals).toBe(0);
    expect(r.medalOz).toBe(0);
  });

  it('XP dolunca seviye atlar', () => {
    const p = createProfile('t', 0);
    const lv = p.pilotLevel;
    const r = applyRunRewards(p, res({ score: Math.ceil((xpToNext(lv) / ECONOMY.xpPerPoint) * 1.01), medals: [] }), []);
    expect(r.levelAfter).toBe(lv + 1);
    expect(p.pilotXp).toBeLessThan(xpToNext(lv + 1));
  });
});

describe('yeni yükseltme kategorileri', () => {
  it('gövde, mıknatıs ve yetenek yükseltmeleri dünyaya yansır', () => {
    const base = new World(mapById('1-1'), 'tb2');
    const up = new World(mapById('1-1'), 'tb2', { upgrades: { hull: 3, magnet: 3, abilityCd: 3 } });
    expect(up.player.maxHp).toBe(Math.round(base.player.maxHp * (1 + 3 * HULL_STEP)));
    expect(up.player.hp).toBe(up.player.maxHp);
    expect(up.player.abilityMaxCd).toBeCloseTo(base.player.abilityMaxCd - 3 * ABILITY_CD_CUT);
    expect(effectiveCombatStats(aircraftById('tb2').stats, { magnet: 3 }).magnetMul).toBeCloseTo(1.75);
  });
});
