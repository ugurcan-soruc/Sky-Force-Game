import { describe, expect, it } from 'vitest';
import { AIRCRAFT, aircraftById, aircraftScale, applyAircraft, mapById, resolveTuning, TIERS, unitHpMul, World } from '../src';
import { enemyById } from '../src/data';

/** Uçağa göre düşman gücü (difficulty.ts AIRCRAFT_SCALES): harita TB2'ye göre ayarlı, güçlü uçakta düşman da güçlenir */
describe('uçak dengesi', () => {
  it('TB2 haritanın kendi ayarıyla oynar', () => {
    const t = resolveTuning(mapById('3-3'));
    expect(aircraftScale('tb2')).toEqual({ hp: 1, damage: 1 });
    expect(applyAircraft(t, 'tb2')).toEqual(t);
    expect(new World(mapById('3-3'), 'tb2').tuning).toEqual(t);
  });

  it('applyAircraft saf; yalnız can ve hasar değişir, kademe çarpanıyla birlikte uygulanır', () => {
    const t = resolveTuning(mapById('3-3'));
    const before = { ...t };
    const s = aircraftScale('akinci');
    expect(applyAircraft(t, 'akinci')).toEqual({ ...t, hp: t.hp * s.hp, damage: t.damage * s.damage });
    expect(t).toEqual(before);
    for (const tier of TIERS) {
      const a = new World(mapById('3-3'), 'tb2', { tier }).tuning;
      const b = new World(mapById('3-3'), 'akinci', { tier }).tuning;
      expect(b.hp / a.hp).toBeCloseTo(s.hp, 9);
      expect(b.damage / a.damage).toBeCloseTo(s.tierDamage?.[tier] ?? s.damage, 9);
      expect(b.density).toBe(a.density);
    }
  });

  it('geliştirmesiz TB3, Akıncı ve Kızılelma Normal’de jeti tek isabette düşürmez, ama TB2’den az isabet ister', () => {
    const hits = (ac: string, mapId: string, jet: string) => {
      const map = mapById(mapId);
      const n = (Number(mapId[0]) - 1) * 10 + Number(mapId.slice(2)) - 1;
      const hp = enemyById(jet).hp * new World(map, ac).tuning.hp * unitHpMul(n);
      return Math.ceil(hp / aircraftById(ac).stats.bulletDamage - 1e-9);
    };
    for (const [mapId, jet] of [['2-5', 'interceptor'], ['3-3', 'old_fighter'], ['3-10', 'old_fighter']] as const) {
      const tb2 = hits('tb2', mapId, jet);
      for (const ac of AIRCRAFT.filter((a) => a.id !== 'tb2')) {
        expect(hits(ac.id, mapId, jet), `${ac.id} ${mapId}`).toBeGreaterThanOrEqual(2);
        expect(hits(ac.id, mapId, jet), `${ac.id} ${mapId}`).toBeLessThan(tb2);
      }
    }
  });
});
