import { afterEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_TERRAIN_PROFILE,
  FIELD,
  MAPS,
  SEA_DECOR_REACH,
  World,
  coastHeight,
  coastX,
  enemyById,
  featureBlocksGround,
  groundBodyRadius,
  hullHalfWid,
  mapById,
  resolveTerrainProfile,
  setTerrainProfile,
  terrainProfile,
  type InputFrame,
  type MapDef,
  type MapTuning,
} from '../src';

const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const NEUTRAL: MapTuning = { hp: 1, fireInterval: 1, bulletSpeed: 1, easeIn: 1, easeLen: 1 };

/** profil eklenmeden önceki kıyı formülü */
const legacyCoastX = (z: number) => 1.5 + 2.8 * Math.sin(z * 0.018) + 1.3 * Math.sin(z * 0.047 + 1.3) + 0.6 * Math.sin(z * 0.11 + 0.4);

afterEach(() => {
  setTerrainProfile(null);
});

describe('arazi profili', () => {
  it('varsayılan profil eski formülle birebir aynı', () => {
    setTerrainProfile(null);
    expect(terrainProfile()).toEqual(DEFAULT_TERRAIN_PROFILE);
    for (let z = -500; z < 6000; z += 3.7) {
      expect(coastX(z)).toBe(legacyCoastX(z));
      expect(coastX(z, DEFAULT_TERRAIN_PROFILE)).toBe(legacyCoastX(z));
    }
    // coastHeight de aynı kıyıyı kullanır
    expect(coastHeight(8, 100)).toBe(coastHeight(8, 100, resolveTerrainProfile(undefined)));
  });

  it('offset/amp/freq/phase kıyıyı beklenen yönde değiştirir', () => {
    const base = resolveTerrainProfile(undefined);
    const shifted = resolveTerrainProfile({ offset: 3 });
    expect(coastX(120, shifted) - coastX(120, base)).toBeCloseTo(3, 12);
    const phased = resolveTerrainProfile({ phase: 250 });
    expect(coastX(100, phased)).toBeCloseTo(legacyCoastX(350), 12);
    const wide = resolveTerrainProfile({ amp: 2 });
    expect(coastX(77, wide) - 1.5).toBeCloseTo(2 * (legacyCoastX(77) - 1.5), 12);
    const fast = resolveTerrainProfile({ freq: 1.5 });
    expect(coastX(40, fast)).toBeCloseTo(legacyCoastX(60), 12);
  });

  it('her haritada kıyı gemi şeridine yer bırakır (coastX - SEA_DECOR_REACH - 0.5 > -5.5)', () => {
    const lo = -FIELD.halfW + 0.5; // gemi alt sınırı -9.5
    for (const map of MAPS) {
      const p = resolveTerrainProfile(map.theme?.coast);
      // ofset/genlik tanımsız kıyı = ilk tasarımın varsayılan kıyısı (harita uzatılınca yalnız dalga boyu esnetildi): bu sınırdan muaf
      if (map.theme?.coast?.offset === undefined) continue;
      let min = Infinity;
      let max = -Infinity;
      for (let z = 0; z <= map.length + 3000; z += 0.5) {
        const c = coastX(z, p);
        min = Math.min(min, c);
        max = Math.max(max, c);
      }
      if (map.biome === 'steppe' || map.biome === 'forest') {
        // bozkır (Bölüm 3) ve orman-dağ (Bölüm 4): deniz yok, kıyı ekranın çok solunda (saf kara; su dereler/göller)
        expect(max, `${map.id} iç kara`).toBeLessThan(-20);
        continue;
      }
      expect(min - SEA_DECOR_REACH - 0.5, `${map.id} en dar deniz`).toBeGreaterThan(lo + 4);
      // su ağı (water.ts MESH_X_MAX = 14) kıyıyı kapsar; takımadada ana kıyı görünen alanın (x <= 14) tamamen dışında
      if (map.biome === 'islands') expect(min, `${map.id} takımada kıyısı ekran dışında`).toBeGreaterThan(20);
      else expect(max, `${map.id} en uzak kıyı`).toBeLessThan(14);
    }
  });

  it('her haritanın teması yalnız bilinen gökyüzü değerleri kullanır', () => {
    const skies = new Set(['day', 'morning', 'dusk', 'overcast', 'storm', 'fog', 'snow', 'rain', 'night', 'dawn']);
    for (const m of MAPS) if (m.theme?.sky) expect(skies.has(m.theme.sky)).toBe(true);
  });
});

describe('profil World\'e bağlı', () => {
  const themed = (coast: NonNullable<MapDef['theme']>['coast']): MapDef => ({
    ...mapById('1-1'),
    length: 3000,
    tuning: NEUTRAL,
    spawns: [{ at: 0, enemy: 'patrol_boat', pattern: 'sea', count: 3 }],
    theme: { coast },
  });

  it('art arda kurulan iki World kendi haritasının kıyısını kullanır', () => {
    const a = new World(themed({ offset: 0 }), 'tb2', { god: true });
    const b = new World(themed({ offset: 6, phase: 900 }), 'tb2', { god: true });
    expect(a.terrain.offset).toBe(0);
    expect(b.terrain.offset).toBe(6);
    // küresel etkin profil son kurulan World'ünki
    expect(terrainProfile()).toEqual(b.terrain);
    let maxA = -Infinity;
    let maxB = -Infinity;
    let seen = 0;
    for (let i = 0; i < 60 * 40; i++) {
      a.step(idle);
      b.step(idle);
      // b kuruldu diye a'nın şeridi b'nin kıyısına kaymaz
      for (const e of a.enemies) {
        if (e.def.layer !== 'sea' || e.hp <= 0) continue;
        const hw = hullHalfWid(enemyById(e.def.id));
        // alt sınıra dayanan dar deniz hariç
        if (e.x > -FIELD.halfW + 0.5 + 1e-6) expect(e.x + hw).toBeLessThanOrEqual(coastX(e.z, a.terrain) - SEA_DECOR_REACH + 1e-9);
        maxA = Math.max(maxA, e.x);
        seen++;
      }
      for (const e of b.enemies) if (e.def.layer === 'sea' && e.hp > 0) maxB = Math.max(maxB, e.x);
    }
    expect(seen).toBeGreaterThan(0);
    // b'nin kıyısı daha içeride (deniz geniş): gemileri a'nın sınırını aşabilir
    expect(maxB).toBeGreaterThan(maxA);
  });

  it('World kurucusu etkin küresel profili haritanınkine ayarlar', () => {
    new World(mapById('1-4'), 'tb2');
    expect(terrainProfile()).toEqual(resolveTerrainProfile(mapById('1-4').theme?.coast));
    new World(mapById('1-2'), 'tb2');
    expect(terrainProfile()).toEqual(resolveTerrainProfile(mapById('1-2').theme?.coast));
  });

  it('nehirli haritalarda kara bossları (3-6, 4-8, 4-9) yaklaşma ve bekleme boyunca nehrin içine girmez', () => {
    for (const id of ['3-6', '4-8', '4-9']) {
      const m = mapById(id);
      const bossEv = m.spawns.find((s) => {
        const d = enemyById(s.enemy);
        return d.boss !== undefined && d.layer === 'ground';
      })!;
      expect(bossEv, `${id} kara boss`).toBeDefined();
      // yalnız boss doğuşunu al; arazi aynı kalır (nehir + kıyı)
      const solo: MapDef = { ...m, spawns: [bossEv] };
      const w = new World(solo, 'tb2', { god: true });
      let sawHold = false;
      let holdFrames = 0;
      for (let i = 0; i < 60 * 380 && holdFrames < 60 * 20; i++) {
        w.step(idle);
        const boss = w.enemies.find((e) => e.def.boss !== undefined && e.hp > 0);
        if (!boss) continue;
        // boss ölümsüz kalsın ki tüm manevra/salınım boyunca test edilsin
        boss.hp = boss.def.hp * 10;
        expect(featureBlocksGround(boss.x, boss.z, groundBodyRadius(boss.def.radius)), `${id} ${boss.def.id} nehire girdi (x=${boss.x.toFixed(2)}, z=${boss.z.toFixed(2)})`).toBe(false);
        if (boss.bossState === 'hold') {
          sawHold = true;
          holdFrames++;
        }
      }
      expect(sawHold, `${id} boss hold evresine geçmedi`).toBe(true);
    }
  });
});
