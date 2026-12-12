import { describe, expect, it } from 'vitest';
import { ECONOMY, World, effectiveCombatStats, aircraftById, applyRunRewards, createProfile, dropMultiplier, mapById, ozDropValue, xpToNext, type InputFrame, type RunResult } from '../src';

const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };

describe('Öz kristalleri', () => {
  it('düşman ölünce oynak miktarda, dağınık Öz saçar', () => {
    const map = { ...mapById('1-1'), length: 200, terrain: undefined, spawns: [{ at: 1, enemy: 'bunker', pattern: 'land' as const, count: 1, x: 6 }], zones: [], sections: [] };
    const w = new World(map, 'tb2', { god: true });
    for (let i = 0; i < 600 && w.enemies.length === 0; i++) w.step(idle);
    const e = w.enemies[0]!;
    w.devKillAll();
    const total = w.crystals.reduce((n, c) => n + c.value, 0);
    const mean = ozDropValue(e.def.score, '1-1');
    expect(total).toBeGreaterThanOrEqual(Math.floor(mean * (1 - ECONOMY.dropSpread)));
    expect(total).toBeLessThanOrEqual(Math.ceil(mean * (1 + ECONOMY.dropSpread)));
    // dağılır: kristaller aynı noktada değil
    if (w.crystals.length > 1) { w.step(idle); expect(new Set(w.crystals.map((c) => c.x.toFixed(2))).size).toBeGreaterThan(1); }
    expect(w.crystals.length).toBeLessThanOrEqual(ECONOMY.maxCrystalsPerKill);
  });

  it('boss bol ve yüksek değerli kristal bırakır', () => {
    for (const [id, kind] of [['frigate', 'mini'], ['destroyer', 'final']] as const) {
      const map = { ...mapById('1-1'), length: 200, terrain: undefined, spawns: [{ at: 1, enemy: id, pattern: 'sea' as const, count: 1, x: 0 }], zones: [], sections: [] };
      const w = new World(map, 'tb2', { god: true });
      for (let i = 0; i < 600 && w.enemies.length === 0; i++) w.step(idle);
      const e = w.enemies[0]!;
      w.devKillAll();
      const total = w.crystals.reduce((n, c) => n + c.value, 0);
      const mean = ozDropValue(e.def.score, '1-1') * ECONOMY.bossOzMultiplier;
      expect(w.crystals.length).toBe(ECONOMY.bossCrystals[kind]);
      expect(total).toBeGreaterThanOrEqual(Math.floor(mean * (1 - ECONOMY.bossDropSpread)));
      expect(total).toBeLessThanOrEqual(Math.ceil(mean * (1 + ECONOMY.bossDropSpread)));
    }
  });

  it('kısa mıknatıs: uzaktaki kristal çekilmez, yaklaşınca çekilip toplanır', () => {
    const w = new World(mapById('1-1'), 'tb2', { god: true });
    w.step(idle);
    // oyuncunun mıknatıs yarıçapına bir kristal koy
    w.crystals.push({ uid: 99999, x: w.player.x + 2.5, y: w.player.y, z: w.player.z + 1, vx: 0, vz: 0, value: 7 });
    w.step(idle);
    expect(w.ozCollected).toBe(0);
    expect(w.crystals.find((c) => c.uid === 99999)!.x).toBeCloseTo(w.player.x + 2.5);
    w.crystals.push({ uid: 99997, x: w.player.x + ECONOMY.magnetRadius * 0.9, y: w.player.y, z: w.player.z, vx: 0, vz: 0, value: 7 });
    for (let i = 0; i < 30; i++) w.step(idle);
    expect(w.ozCollected).toBe(7);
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

  it('düşüş haritayla artar', () => {
    expect(dropMultiplier('1-1')).toBe(1);
    expect(ozDropValue(1000, '1-1')).toBe(Math.round(1000 * ECONOMY.ozPerPoint));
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
    expect(up.player.maxHp).toBe(Math.round(base.player.maxHp * 1.6));
    expect(up.player.hp).toBe(up.player.maxHp);
    expect(up.player.abilityMaxCd).toBeCloseTo(base.player.abilityMaxCd * 0.85 ** 3);
    expect(effectiveCombatStats(aircraftById('tb2').stats, { magnet: 3 }).magnetMul).toBeCloseTo(1.75);
  });
});
