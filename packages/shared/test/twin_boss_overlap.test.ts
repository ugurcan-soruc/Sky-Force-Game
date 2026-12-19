import { describe, expect, it } from 'vitest';
import { BOAT_YAW_DOWN, World, botInput, hullHalfLen, hullHalfWid, mapById, type Enemy, type InputFrame } from '../src';

/**
 * İkiz fırkateyn (1-5, 1-9, 2-10): savaş boyunca iki gövde hiçbir karede üst üste binmez. Gövde, render'daki gibi pruva açısıyla
 * (e.yaw; BOAT_YAW_DOWN = düz aşağı) dönmüş yarı en x yarı boy dikdörtgendir; eksen hizalı kutu dönüşte burun/kıçın yana taşmasını görmez.
 */
const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const EPS = 1e-6;

/** dönük gövde dikdörtgenleri kesişiyor mu (ayırıcı eksen sınaması) */
function hullsOverlap(A: Enemy, B: Enemy): boolean {
  const box = (e: Enemy) => {
    const a = (e.yaw ?? BOAT_YAW_DOWN) - BOAT_YAW_DOWN;
    return { x: e.x, z: e.z, w: hullHalfWid(e.def), l: hullHalfLen(e.def), ax: [Math.cos(a), -Math.sin(a)], az: [Math.sin(a), Math.cos(a)] };
  };
  const p = box(A);
  const q = box(B);
  for (const ax of [p.ax, p.az, q.ax, q.az]) {
    const proj = (b: typeof p): number => b.w * Math.abs(b.ax[0]! * ax[0]! + b.ax[1]! * ax[1]!) + b.l * Math.abs(b.az[0]! * ax[0]! + b.az[1]! * ax[1]!);
    if (Math.abs((q.x - p.x) * ax[0]! + (q.z - p.z) * ax[1]!) >= proj(p) + proj(q) - EPS) return false;
  }
  return true;
}

describe('ikiz ara boss gövdeleri savaşta üst üste binmez', () => {
  for (const id of ['1-5', '1-9', '2-10']) {
    for (const [name, input] of [
      ['boşta (otomatik ateş)', () => idle],
      ['bot', (w: World) => botInput(w)],
    ] as const) {
      it(`${id} ${name}: dönük gövdeler hiçbir karede kesişmez`, () => {
        const w = new World(mapById(id), 'tb2', { god: true });
        let together = 0;
        const bad: string[] = [];
        for (let i = 0; i < 60 * 600 && !w.finished && bad.length === 0; i++) {
          w.step(input(w));
          const b = w.enemies.filter((e) => e.def.boss && e.def.behavior === 'boat' && e.hp > 0);
          if (b.length < 2) continue;
          together++;
          const [A, B] = b as [Enemy, Enemy];
          if (hullsOverlap(A, B)) {
            bad.push(`t=${w.time.toFixed(2)} dx=${Math.abs(A.x - B.x).toFixed(2)} dz=${Math.abs(A.z - B.z).toFixed(2)} yaw=${((A.yaw ?? 0) - BOAT_YAW_DOWN).toFixed(2)}/${((B.yaw ?? 0) - BOAT_YAW_DOWN).toFixed(2)}`);
          }
        }
        expect(together, 'iki boss birlikte görüldü').toBeGreaterThan(60);
        expect(bad).toEqual([]);
      }, 120000);
    }
  }
});
