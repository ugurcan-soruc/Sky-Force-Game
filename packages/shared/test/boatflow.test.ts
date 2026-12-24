import { describe, expect, it } from 'vitest';
import { reapBosses } from './boss.helpers';
import { BOAT_HULL_PAD, BOAT_YAW_DOWN, ENEMY_SCALE, MAPS, World, botInput, enemyById, hullHalfLen, hullHalfWid, type Enemy } from '../src';

/** gemiler oyuncuya doğru (ekranda yukarıdan aşağıya) seyreder, pruva oyuncuya dönüktür, birbirine binmez */
const MAX_DEV = 0.35; // düz aşağıdan en büyük pruva sapması (rad)
const EPS = 1e-6;
const boatsOf = (w: World): Enemy[] => w.enemies.filter((e) => e.def.behavior === 'boat' && e.hp > 0);

describe('gemi akışı: pruva oyuncuya, yukarıdan aşağıya, üst üste binmez', () => {
  it('tüm haritalarda botla (hasarsız, ölümsüz gemi) her karede üç kural da sağlanır', () => {
    let frames = 0;
    let multi = 0;
    for (const map of MAPS) {
      const w = new World(map, 'tb2', { god: true });
      const prev = new Map<number, { rel: number; hold: boolean }>();
      for (let i = 0; i < 60 * 600 && !w.finished; i++) {
        w.step(botInput(w));
        // ölümsüz gemi: en sıkı durum (her gemi tüm yolunu kat eder)
        for (const e of w.enemies) if (e.def.behavior === 'boat') e.hp = e.maxHp;
        reapBosses(w); // boss süreyle çıkmaz: holdTime bekledikten sonra yenilmiş sayılır
        const b = boatsOf(w);
        if (b.length >= 2) multi++;
        const seen = new Set<number>();
        for (const e of b) {
          seen.add(e.uid);
          // (a) pruva düz aşağıdan (oyuncu tarafı) en çok MAX_DEV sapar
          // (boss bekleme evresinde dönüşlü manevra: velocity yatışına ek en çok maneuver.yaw)
          const dev = Math.abs((e.yaw ?? 0) - BOAT_YAW_DOWN);
          const maxDev = MAX_DEV + (e.bossState === 'hold' ? (e.def.maneuver?.yaw ?? 0) + 0.12 : 0);
          if (dev > maxDev) throw new Error(`${map.id} ${e.def.id} t=${w.time.toFixed(2)}: pruva sapması ${dev.toFixed(3)} > ${maxDev}`);
          // (b) ekrana göre z (z - scroll) bekleme (hold) dışında hiçbir karede artmaz
          const rel = e.z - w.scroll;
          const hold = e.bossState === 'hold';
          const p = prev.get(e.uid);
          if (p && !hold && !p.hold && rel > p.rel + EPS) {
            throw new Error(`${map.id} ${e.def.id} t=${w.time.toFixed(2)}: ekranda yukarı çıktı ${(rel - p.rel).toFixed(5)}`);
          }
          prev.set(e.uid, { rel, hold });
        }
        for (const uid of prev.keys()) if (!seen.has(uid)) prev.delete(uid);
        // (c) hiçbir gemi çifti gövde kutusu BOAT_HULL_PAD payla kesişmez
        for (let a = 0; a < b.length; a++) {
          for (let c = a + 1; c < b.length; c++) {
            const A = b[a]!;
            const B = b[c]!;
            const dx = Math.abs(A.x - B.x);
            const dz = Math.abs(A.z - B.z);
            const needX = hullHalfWid(A.def) + hullHalfWid(B.def) + BOAT_HULL_PAD;
            const needZ = hullHalfLen(A.def) + hullHalfLen(B.def) + BOAT_HULL_PAD;
            if (dx < needX - EPS && dz < needZ - EPS) {
              throw new Error(`${map.id} ${A.def.id}/${B.def.id} t=${w.time.toFixed(2)}: kutular kesişiyor dx=${dx.toFixed(5)}/${needX.toFixed(2)} dz=${dz.toFixed(2)}/${needZ.toFixed(2)}`);
            }
          }
        }
        frames++;
      }
      expect(w.finished, `${map.id} biter`).toBe(true);
    }
    expect(frames).toBeGreaterThan(60 * 60);
    expect(multi, 'çok gemili kareler görüldü').toBeGreaterThan(60);
  }, 300000);

  it('gemi tanımları: yeni boyutlar ve silah ofseti oranı', () => {
    expect(enemyById('patrol_boat').radius).toBeCloseTo(2.1 * ENEMY_SCALE, 9);
    expect(enemyById('patrol_boat').weapons![0]!.at).toEqual([0, 1.49 * ENEMY_SCALE]);
    expect(enemyById('gunboat').radius).toBeCloseTo(2.8 * ENEMY_SCALE, 9);
    expect(enemyById('gunboat').weapons![0]!.at).toEqual([0, 2.11 * ENEMY_SCALE]);
    expect(enemyById('jet').radius).toBeCloseTo(1.4 * ENEMY_SCALE, 9);
  });
});
