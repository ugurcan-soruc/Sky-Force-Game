import { describe, expect, it } from 'vitest';
import { reapBosses } from './boss.helpers';
import {
  DECOR_CHUNK_L,
  enemyById,
  GROUND_PAIR_PAD,
  GROUND_SHORE_PAD,
  GROUND_STRUCT_PAD,
  LANDMARK_MAX_R,
  LANDMARK_SPILL,
  MAPS,
  World,
  botInput,
  chunkLandmarks,
  groundBodyRadius,
  landDist,
  type Landmark,
  tierSpawns,
} from '../src';

const TOL = 1e-6;
/** harita başına doğması gereken kara birimi sayısı: harita verisindeki kara katmanı (layer ground) grupları toplamı (kara araçları + sabit mevziler + yapılar) */
const planned = (map: (typeof MAPS)[number]) => tierSpawns(map.spawns, 1, 'normal').filter((s) => enemyById(s.enemy).layer === 'ground').reduce((n, s) => n + s.count, 0);

describe('kara birimleri: birbirine, yapılara ve kıyıya taşmaz', () => {
  it('tüm haritalarda her karede: çift mesafesi, yapı payı ve kıyı payı korunur; planlanan birimlerin hepsi doğar', () => {
    for (const map of MAPS) {
      const w = new World(map, 'tb2', { god: true });
      const mul = { village: map.theme?.decor?.village ?? 1, rocks: map.theme?.decor?.rocks ?? 1 };
      const cache = new Map<number, Landmark[]>();
      const lists = (i: number) => cache.get(i) ?? (cache.set(i, chunkLandmarks(i, mul)), cache.get(i)!);
      const seen = new Set<number>();
      const bad = { pair: [] as string[], shore: [] as string[], struct: [] as string[] };
      for (let i = 0; i < 60 * 600 && !w.finished; i++) {
        w.step(botInput(w));
        const g = w.enemies.filter((e) => e.def.layer === 'ground');
        for (const e of g) {
          e.hp = e.maxHp; // ölümsüz: her birim tüm yolunu kat eder
          seen.add(e.uid);
          const body = groundBodyRadius(e.def.radius);
          const ld = landDist(e.x, e.z, w.terrain);
          if (ld < body + GROUND_SHORE_PAD - TOL) bad.shore.push(`${e.def.id} t=${w.time.toFixed(1)} ld=${ld.toFixed(2)} < ${(body + GROUND_SHORE_PAD).toFixed(2)}`);
          const reach = body + LANDMARK_MAX_R + LANDMARK_SPILL;
          for (let c = Math.floor((e.z - reach) / DECOR_CHUNK_L); c <= Math.floor((e.z + reach) / DECOR_CHUNK_L); c++) {
            for (const lm of lists(c)) {
              if (lm.r <= 0) continue;
              const d = Math.hypot(lm.cx - e.x, lm.cz - e.z);
              if (d < lm.r + body + GROUND_STRUCT_PAD - TOL) bad.struct.push(`${e.def.id} t=${w.time.toFixed(1)} ${lm.kind} d=${d.toFixed(2)} < ${(lm.r + body + GROUND_STRUCT_PAD).toFixed(2)}`);
            }
          }
        }
        reapBosses(w); // boss süreyle çıkmaz: holdTime bekledikten sonra yenilmiş sayılır
        for (let a = 0; a < g.length; a++) {
          for (let b = a + 1; b < g.length; b++) {
            const A = g[a]!;
            const B = g[b]!;
            const need = groundBodyRadius(A.def.radius) + groundBodyRadius(B.def.radius) + GROUND_PAIR_PAD;
            const d = Math.hypot(A.x - B.x, A.z - B.z);
            if (d < need - TOL) bad.pair.push(`${A.def.id}#${A.uid}/${B.def.id}#${B.uid} t=${w.time.toFixed(1)} d=${d.toFixed(2)} < ${need.toFixed(2)}`);
          }
        }
      }
      expect(w.finished, `${map.id} biter`).toBe(true);
      expect(bad.pair.length, `${map.id} çift: ${bad.pair[0]}`).toBe(0);
      expect(bad.shore.length, `${map.id} kıyı: ${bad.shore[0]}`).toBe(0);
      expect(bad.struct.length, `${map.id} yapı: ${bad.struct[0]}`).toBe(0);
      expect(seen.size, `${map.id}: doğan kara birimi`).toBe(planned(map));
    }
  }, 900000);
});
