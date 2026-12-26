import { describe, expect, it } from 'vitest';
import { reapBosses } from './boss.helpers';
import {
  DECOR_BIG_SCALE,
  DECOR_CHUNK_L,
  DECOR_EDGE_MARGIN,
  MAPS,
  PARCEL_COLS,
  PARCEL_IX0,
  PARCEL_L,
  PLACE_FOOT,
  TREE_MAX_R,
  LANDMARK_SPILL,
  World,
  chunkLayout,
  clearingHit,
  enemyById,
  fieldTypeAt,
  groundBodyRadius,
  isVillageAt,
  mapById,
  parcelCell,
  pathCircles,
  terrainFeatures,
  treeCircle,
  type Clearing,
  type InputFrame,
  type LandmarkMap,
  type LandmarkTheme,
  type LandmarkKind,
  type MapDef,
  type Tree,
  tierSpawns,
} from '../src';
import { setTerrain } from '../src/sim/terrain';

/**
 * Ağaçlar kara birimleri için engeldir: taç dairesi (`Tree.r`) hiçbir kara biriminin gövdesine değmez; kara araçları
 * ve mevziler için haritadan statik hesaplanan açıklıklar ağaçsızdır, böylece ormanlık arazide de yürüyebilirler.
 */
const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const BIG: ReadonlySet<LandmarkKind> = new Set<LandmarkKind>(['house', 'houseDome', 'mosque', 'tower']);
/** yapı çakışma ızgarasındaki en küçük çarpan (cliff 0,6): ağaç taban noktası bu daireye girmez */
const PLACE_K: Record<LandmarkKind, number> = { house: 1.15, houseDome: 1.15, mosque: 0.8, tower: 0.9, cliff: 0.6, wreck: 0.7, hangar: 1, chimney: 1, caravanserai: 1,
  ruinCoast: 1, ruinIslands: 1, ruinSteppe: 1, ruinForest: 1, outpostCoast: 1, outpostIslands: 1, outpostSteppe: 1, outpostForest: 1 };

const themeOf = (map: MapDef, clearings?: readonly Clearing[]): LandmarkTheme => ({
  village: map.theme?.decor?.village ?? 1,
  rocks: map.theme?.decor?.rocks ?? 1,
  trees: map.theme?.decor?.trees ?? 1,
  conifer: map.theme?.decor?.conifer,
  biome: map.biome,
  clearings,
});

describe('ağaç yerleşimi (shared): deterministik, kurallara uyar, açıklıklara girmez', () => {
  it('1-2: aynı parça aynı ağaçları verir; sim LandmarkMap ile render chunkLayout aynı liste', () => {
    const map = mapById('1-2');
    const w = new World(map, 'tb2', { god: true });
    const th = themeOf(map, w.clearings);
    let n = 0;
    for (let i = 3; i < 16; i++) {
      const a = chunkLayout(i, th).trees;
      expect(chunkLayout(i, th).trees).toEqual(a);
      expect(w.landmarks.trees(i)).toEqual(a);
      n += a.length;
    }
    // decor.trees seyrek (1-2 ≈0,3): yine de 13 parçada yüzlerce ağaç
    expect(n).toBeGreaterThan(100);
  });

  it('hiçbir ağaç yapı ayak izinde, yolda, tarlada, köyde ya da açıklıkta değil; tür/boyut tutarlı', () => {
    for (const id of ['1-2', '1-3', '2-4']) {
      const map = mapById(id);
      const w = new World(map, 'tb2', { god: true });
      const th = themeOf(map, w.clearings);
      for (let i = 2; i < 24; i++) {
        const { list, trees } = chunkLayout(i, th);
        const paths = pathCircles(i * DECOR_CHUNK_L - DECOR_EDGE_MARGIN, (i + 1) * DECOR_CHUNK_L + DECOR_EDGE_MARGIN);
        for (const t of trees) {
          const tag = `${id} #${i} ${t.kind} (${t.x.toFixed(1)}, ${t.z.toFixed(1)})`;
          for (const lm of list) {
            const rr = PLACE_FOOT[lm.kind] * lm.s * (BIG.has(lm.kind) ? DECOR_BIG_SCALE : 1) * PLACE_K[lm.kind];
            expect(Math.hypot(lm.x - t.x, lm.z - t.z), `${tag} yapı ${lm.kind}`).toBeGreaterThanOrEqual(rr - 1e-9);
          }
          for (const [px, pz, pr] of paths) expect(Math.hypot(px - t.x, pz - t.z), `${tag} yol`).toBeGreaterThanOrEqual(pr - 1e-9);
          // zeytinlik parseli (tür 4) dışındaki tarla türlerinde ağaç yok; köyde yalnız zeytinlik sırası olabilir
          const ft = fieldTypeAt(t.x, t.z, 0);
          expect(ft === 0 || ft === 4, `${tag} tarla`).toBe(true);
          if (t.kind !== 'olive') expect(isVillageAt(t.x, t.z), `${tag} köy`).toBe(false);
          for (const c of w.clearings) expect(clearingHit(c, t.cx, t.cz, t.r), `${tag} açıklık`).toBe(false);
          // engel dairesi: formülle aynı, taban noktasını ve taç dairesini sarar
          expect(t).toMatchObject({ ...treeCircle(t.kind, t.x, t.z, t.s) });
          expect(t.r).toBeGreaterThan(0.5);
          expect(t.r).toBeLessThanOrEqual(TREE_MAX_R);
          expect(Math.hypot(t.cx - t.x, t.cz - t.z)).toBeLessThanOrEqual(t.r);
        }
      }
    }
  });

  it('decor.trees çarpanı ağaç sayısını ölçekler (0 = yok)', () => {
    const base: LandmarkTheme = { village: 1, rocks: 1 };
    const count = (trees: number) => {
      let n = 0;
      for (let i = 4; i < 12; i++) n += chunkLayout(i, { ...base, trees }).trees.length;
      return n;
    };
    new World(mapById('1-2'), 'tb2', { god: true }); // arazi profili/haritası kurulur
    const full = count(1);
    expect(count(0)).toBe(0);
    expect(count(0.5) / full).toBeGreaterThan(0.35);
    expect(count(0.5) / full).toBeLessThan(0.65);
    expect(count(2)).toBeGreaterThan(full);
  });

  it('açıklık verildiğinde yalnız ona değen ağaçlar kalkar (diğerleri aynı yerde)', () => {
    const map = mapById('1-2');
    const w = new World(map, 'tb2', { god: true });
    // açıklık kuralı yoğunluktan bağımsız: tam yoğunlukta sınanır (harita değeri seyrek olabilir)
    const free = { ...themeOf(map), trees: 1 };
    // arazi öğeleri (1-2 tuzlası) ağaçları zaten kaldırır: kural öğesiz arazide sınanır
    setTerrain(map.terrain && { ...map.terrain, features: [] });
    const lane: Clearing = { shape: 'rect', x0: 2, x1: 9, z0: 200, z1: 230 };
    const key = (t: Tree) => `${t.kind}:${t.x.toFixed(3)},${t.z.toFixed(3)}`;
    let removed = 0;
    for (let i = 4; i < 7; i++) {
      const a: Tree[] = chunkLayout(i, free).trees;
      const b: Tree[] = chunkLayout(i, { ...free, clearings: [lane] }).trees;
      const kept = new Set(b.map(key));
      const was = new Set(a.map(key));
      // açıklığa değen ağaçlar kalkar; açıklıktan 5+ birim uzaktakiler iki yönde de aynen kalır (rastgele akışı kaymaz)
      for (const t of a) if (!kept.has(key(t)) && !clearingHit(lane, t.cx, t.cz, t.r + 5)) expect.fail(`kayboldu: ${key(t)}`);
      for (const t of b) if (!was.has(key(t)) && !clearingHit(lane, t.cx, t.cz, t.r + 5)) expect.fail(`türedi: ${key(t)}`);
      expect(b.some((t) => clearingHit(lane, t.cx, t.cz, t.r))).toBe(false);
      removed += a.filter((t) => clearingHit(lane, t.cx, t.cz, t.r)).length;
    }
    expect(removed).toBeGreaterThan(5);
    expect(w.clearings.length).toBeGreaterThan(0);
  });
});

describe('Bozkır bitki örtüsü (İç Anadolu)', () => {
  const MEDITERRANEAN = ['olive', 'cypress', 'palm'];
  const BLACK_SEA = ['spruce', 'beech', 'alder', 'hazel'];
  const chunks = (m: MapDef) => Array.from({ length: Math.ceil((m.length + 130) / DECOR_CHUNK_L) + 2 }, (_, i) => i - 1);

  it('her bölge kendi ağacını taşır: Bozkır İç Anadolu, Orman-Dağ Karadeniz, diğerleri Akdeniz', () => {
    for (const map of MAPS) {
      const w = new World(map, 'tb2', { god: true });
      expect(!!map.terrain?.flora, `${map.id} flora`).toBe(map.biome === 'steppe' || map.biome === 'forest');
      const kinds = new Set(chunks(map).flatMap((i) => w.landmarks.trees(i).map((t) => t.kind)));
      const zone = (k: string) => (MEDITERRANEAN.includes(k) ? 'akdeniz' : BLACK_SEA.includes(k) ? 'forest' : 'steppe');
      for (const k of kinds) expect(zone(k), `${map.id} ${k}`).toBe(map.biome === 'steppe' || map.biome === 'forest' ? map.biome : 'akdeniz');
    }
  });

  it('bağ parseli yalnız 3-4, yeşil ekin yalnız 3-5 ve nehir boyu; Konya ovası ağaçsız', () => {
    for (const map of MAPS.filter((m) => m.biome === 'steppe')) {
      const w = new World(map, 'tb2', { god: true });
      const n = [0, 0, 0, 0, 0, 0];
      for (let iz = 0; iz < map.length / PARCEL_L; iz++) for (let ix = PARCEL_IX0; ix < PARCEL_IX0 + PARCEL_COLS; ix++) n[parcelCell(ix, iz)?.type ?? 0]!++;
      expect(n[4]! > 0, `${map.id} bağ`).toBe(map.id === '3-4');
      expect(n[3]! > 0, `${map.id} yeşil ekin`).toBe(['3-5', '3-6', '3-9', '3-10'].includes(map.id));
      expect(n[1]! + n[5]!, `${map.id} buğday + nadas`).toBeGreaterThan(n[2]! + n[3]! + n[4]!);
      if (map.id === '3-5') expect(chunks(map).reduce((s, i) => s + w.landmarks.trees(i).length, 0)).toBe(0);
    }
  });

  it('3-5 obrukları kara birimi güzergâhı, mevzi ve onarım bölgesine değmez', () => {
    const w = new World(mapById('3-5'), 'tb2', { god: true });
    const holes = terrainFeatures().filter((f) => f.kind === 'sinkhole');
    expect(holes.length).toBeGreaterThan(2);
    for (const f of holes) for (const c of w.clearings) expect(clearingHit(c, f.x, (f.z0 + f.z1) / 2, f.w / 2 + 0.6)).toBe(false);
  });
});

describe('açıklıklar: harita verisinden statik, sim doğumları ve onarım bölgeleri içine oturur', () => {
  it('her haritada: her kara doğumu bir açıklığın içinde, her onarım bölgesi açıklık dairesinde', () => {
    for (const map of MAPS) {
      const w = new World(map, 'tb2', { god: true });
      const bad: string[] = [];
      const seen = new Set<number>();
      const zoneSeen = new Set<number>();
      for (let i = 0; i < 60 * 600 && !w.finished; i++) {
        w.step(idle);
        for (const e of w.enemies) {
          if (e.def.layer !== 'ground' || seen.has(e.uid)) continue;
          seen.add(e.uid);
          if (!w.clearings.some((c) => clearingHit(c, e.x, e.z, 0.01))) bad.push(`${e.def.id} (${e.x.toFixed(1)}, ${(e.z - w.scroll).toFixed(1)})`);
        }
        for (const z of w.zones) {
          if (zoneSeen.has(z.id)) continue;
          zoneSeen.add(z.id);
          if (!w.clearings.some((c) => c.shape === 'disc' && clearingHit(c, z.x, z.z, 0.01))) bad.push(`zone (${z.x.toFixed(1)})`);
        }
      }
      expect(bad, `${map.id} açıklık dışında doğan: ${bad[0]}`).toEqual([]);
      const planned = tierSpawns(map.spawns, 1, 'normal').filter((s) => enemyById(s.enemy).layer === 'ground').reduce((n, s) => n + s.count, 0);
      expect(seen.size, `${map.id} doğan kara birimi`).toBe(planned);
    }
  }, 600000);
});

describe('kara birimi ağaç tacına girmez', () => {
  it('10 haritada pasif god koşusunda HER KAREDE canlı her kara biriminin gövde dairesi hiçbir ağaç tacıyla kesişmez', () => {
    for (const map of MAPS) {
      const w = new World(map, 'tb2', { god: true });
      const th = themeOf(map, w.clearings);
      // sim'den bağımsız ikinci hesap: render ile aynı chunkLayout, parça önbelleği
      const trees = new Map<number, Tree[]>();
      const treesOf = (i: number) => trees.get(i) ?? (trees.set(i, chunkLayout(i, th).trees), trees.get(i)!);
      const bad: string[] = [];
      let frames = 0;
      let unitFrames = 0;
      let nearest = Infinity;
      for (let i = 0; i < 60 * 600 && !w.finished; i++) {
        w.step(idle);
        frames++;
        for (const e of w.enemies) {
          if (e.def.layer !== 'ground') continue;
          e.hp = Math.max(e.hp, e.maxHp); // ölümsüz: her birim tüm yolunu kat eder
          unitFrames++;
          const body = groundBodyRadius(e.def.radius);
          const reach = body + TREE_MAX_R + LANDMARK_SPILL;
          for (let c = Math.floor((e.z - reach) / DECOR_CHUNK_L); c <= Math.floor((e.z + reach) / DECOR_CHUNK_L); c++) {
            for (const t of treesOf(c)) {
              const d = Math.hypot(t.cx - e.x, t.cz - e.z) - t.r - body;
              if (d < nearest) nearest = d;
              if (d < -1e-6) bad.push(`${e.def.id} t=${w.time.toFixed(1)} ${t.kind} d=${d.toFixed(2)}`);
            }
          }
        }
        reapBosses(w); // boss süreyle çıkmaz: holdTime bekledikten sonra yenilmiş sayılır
      }
      expect(w.finished, `${map.id} biter`).toBe(true);
      expect(unitFrames, `${map.id}: kara birimi karesi`).toBeGreaterThan(1000);
      expect(bad.length, `${map.id} ağaç: ${bad[0]}`).toBe(0);
      expect(nearest).toBeGreaterThanOrEqual(0);
      expect(frames).toBeGreaterThan(0);
    }
  }, 600000);

  it('ağaç yalnız kara birimlerini engeller: LandmarkMap.hit (yapı) ağaçlardan etkilenmez, blocked ağaç taçlarını da sayar', () => {
    const map = mapById('1-2');
    const w = new World(map, 'tb2', { god: true });
    const lm: LandmarkMap = w.landmarks;
    let seen = 0;
    for (let i = 4; i < 10 && seen < 5; i++) {
      for (const t of lm.trees(i)) {
        if (lm.hit(t.cx, t.cz, 0.1)) continue; // yapının üstüne denk geleni atla
        expect(lm.treeHit(t.cx, t.cz, 0.1)).toBe(true);
        expect(lm.blocked(t.cx, t.cz, 0.1)).toBe(true);
        expect(lm.hit(t.cx, t.cz, 0.1)).toBe(false);
        seen++;
        if (seen >= 5) break;
      }
    }
    expect(seen).toBe(5);
  });

  it('kara araçları ormanlık arazide de yürür: 1-1..1-5 yürüyüşü ve kuşatma tankının yana süzülmesi ağaçsız haritayla aynı', () => {
    for (const id of ['1-1', '1-2', '1-3', '1-4', '1-5']) {
      const src = mapById(id);
      const noTrees: MapDef = { ...src, theme: { ...src.theme, decor: { ...src.theme?.decor, trees: 0 } } };
      const play = (map: MapDef) => {
        const w = new World(map, 'tb2', { god: true });
        const walk = new Map<number, { id: string; z0: number; zl: number; x0: number }>();
        let weaveMin = Infinity;
        let weaveMax = -Infinity;
        for (let i = 0; i < 60 * 600 && !w.finished; i++) {
          w.step(idle);
          for (const e of w.enemies) {
            if (e.def.behavior !== 'ground') continue;
            const t = walk.get(e.uid) ?? { id: e.def.id, z0: e.z, zl: e.z, x0: e.x };
            walk.set(e.uid, t);
            t.zl = e.z;
            e.hp = Math.max(e.hp, e.def.boss ? e.maxHp : 1);
            if (e.def.boss && e.bossState === 'hold') {
              weaveMin = Math.min(weaveMin, e.x);
              weaveMax = Math.max(weaveMax, e.x);
            }
          }
          reapBosses(w); // boss süreyle çıkmaz: holdTime bekledikten sonra yenilmiş sayılır
        }
        return { walk: [...walk.values()], weave: weaveMax - weaveMin };
      };
      const a = play(noTrees);
      const b = play(src);
      expect(b.walk.length, `${id} doğan araç`).toBe(a.walk.length);
      for (let i = 0; i < a.walk.length; i++) {
        const [u, v] = [a.walk[i]!, b.walk[i]!];
        expect(v.id).toBe(u.id);
        expect(v.x0, `${id} ${v.id} doğum x`).toBeCloseTo(u.x0, 6);
        // ağaç yüzünden kısalmaz (yapı/kıyı yüzünden olan duruşlar iki koşuda da aynı)
        expect(v.z0 - v.zl, `${id} ${v.id} yürüyüş`).toBeGreaterThanOrEqual(u.z0 - u.zl - 0.5);
      }
      if (Number.isFinite(a.weave)) expect(b.weave, `${id} yana süzülme`).toBeGreaterThanOrEqual(a.weave - 0.5);
    }
  }, 600000);
});
