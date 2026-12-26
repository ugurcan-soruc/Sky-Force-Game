import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { CreateBoxVertexData } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { ENEMIES, chunkLayout, coastHeight, landDist, setTerrain, setTerrainProfile, type MapDef } from '@gokpence/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import map11 from '../../../data/maps/1-1.json';
import map17 from '../../../data/maps/1-7.json';
import map210 from '../../../data/maps/2-10.json';
import map36 from '../../../data/maps/3-6.json';
import { meshY, seatBase, seatOnGround, seatTilt, shearToSeat, type GroundSeat } from '../src/render/groundSeat';
import modelsSrc from '../src/render/models.ts?raw';

const seat: GroundSeat = { x: 0, y: 0, z: 0, slopeX: 0, slopeZ: 0 };
const ring = [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => [i, j] as const));

/** 1-1'deki kara noktaları: kıyıdan yeterince içeride, 6 birim arayla */
function landPoints(): [number, number][] {
  const out: [number, number][] = [];
  for (let z = 0; z < 900; z += 6) for (let x = -20; x < 20; x += 3) if (landDist(x, z) > 5) out.push([x, z]);
  return out;
}

describe('modeller zemine oturur (1-1)', () => {
  beforeAll(() => setTerrain((map11 as unknown as MapDef).terrain, 0));
  afterAll(() => setTerrain(null));

  it('kara düşmanı: gövdenin köşeleri toprağa gömülmez (tek noktadan yükseklik alınca gömülüyordu)', () => {
    const base = seatBase([box(2.8, 1, 2.8)]);
    let flat = 0;
    let tilted = 0;
    for (const [x, z] of landPoints()) {
      const yaw = (x * 7 + z) % 6.28;
      seatOnGround(x, z, yaw, base, 1, seat);
      const [pitch, roll] = seatTilt(seat.slopeX, seat.slopeZ, yaw);
      const m = Matrix.Compose(Vector3.One(), Quaternion.FromEulerAngles(pitch, yaw, roll), new Vector3(x, seat.y, z));
      for (const [i, j] of ring) {
        const p = Vector3.TransformCoordinates(new Vector3(i * 1.4, 0, j * 1.4), m);
        const h = meshY(p.x, p.z);
        flat = Math.max(flat, h - coastHeight(x, z));
        tilted = Math.max(tilted, h - p.y);
      }
    }
    expect(flat).toBeGreaterThan(1);
    // taban bilerek 0,15 batırılır (havada kalmasın); sivri tümsekte en kötü köşe
    expect(tilted).toBeLessThan(0.5);
  });

  it('en alçak yeri küçük çıkıntı olan gövde (Tünel Delici) tabanının tamamından oturur', () => {
    const at = (b: AbstractMesh, y: number, z: number): AbstractMesh => ({ ...b, computeWorldMatrix: () => b.computeWorldMatrix(true).multiply(Matrix.Translation(0, y, z)) }) as unknown as AbstractMesh;
    const parts = [at(box(3, 3.2, 8), 0.4, 0), at(box(0.8, 0.5, 0.4), 0, 4)];
    const length = (b: { pts: Float32Array }) => Math.max(...b.pts.filter((_, i) => i % 2)) - Math.min(...b.pts.filter((_, i) => i % 2));
    expect(length(seatBase(parts))).toBeLessThan(1);
    expect(length(seatBase(parts, true))).toBeGreaterThan(7);
  });

  it('yapılar: dikey kayma tabanı yamaca yatırır, yüksekliği (duvar, minare) değiştirmez', () => {
    const base = seatBase([box(2, 3, 2)]);
    let worst = 0;
    let n = 0;
    for (let c = 0; c < 23; c++) {
      for (const l of chunkLayout(c, { village: 1, rocks: 1 }).list) {
        if (landDist(l.x, l.z) < 5) continue;
        n++;
        seatOnGround(l.x, l.z, l.rotY, base, 1, seat);
        const m = Matrix.Compose(Vector3.One(), Quaternion.FromEulerAngles(0, l.rotY, 0), new Vector3(l.x, seat.y, l.z));
        shearToSeat(m, seat, 0);
        for (const [i, j] of ring) {
          const p = Vector3.TransformCoordinates(new Vector3(i, 0, j), m);
          worst = Math.max(worst, meshY(p.x, p.z) - p.y);
          const top = Vector3.TransformCoordinates(new Vector3(i, 3, j), m);
          expect(top.y - p.y).toBeCloseTo(3);
          expect(top.x).toBeCloseTo(p.x);
        }
      }
    }
    expect(n).toBeGreaterThan(20);
    expect(worst).toBeLessThan(0.3);
  });

  it('her kara düşmanının modeli tabanından oturur (GROUND_IDS)', () => {
    const list = /const GROUND_IDS = new Set\(\[([\s\S]*?)\]\)/.exec(modelsSrc)![1]!;
    for (const e of ENEMIES) if (e.layer === 'ground') expect(list, e.id).toContain(`'${e.id}'`);
  });
});

/** w × h × d kutu, tabanı y = 0'da (motor kurmadan: seatBase yalnız köşe, dizin ve dünya matrisi okur) */
function box(width: number, height: number, depth: number): AbstractMesh {
  const vd = CreateBoxVertexData({ width, height, depth });
  const m = Matrix.Translation(0, height / 2, 0);
  return { getVerticesData: () => vd.positions, getIndices: () => vd.indices, computeWorldMatrix: () => m } as unknown as AbstractMesh;
}

describe.each([map11, map17, map210, map36].map((m) => [m.id, m as unknown as MapDef] as const))('temas noktalarından oturma (%s)', (_id, map) => {
  beforeAll(() => {
    setTerrainProfile(map.theme?.coast);
    setTerrain(map.terrain, 0);
  });
  afterAll(() => {
    setTerrainProfile(null);
    setTerrain(null);
  });

  // [en, boy, derinlik]: tank, biçerdöver, ev, çalı, yassı kaya
  it.each([[1.9, 1.3, 3.5], [5, 3.6, 5.2], [3.6, 3, 3.6], [1.5, 0.6, 1.5], [3.2, 0.2, 2.2]])('%f × %f × %f gövde: gömülme ≤ 0,3 (yerlerin en az yüzde 99’unda), havada kalmaz', (w, h, d) => {
    const base = seatBase([box(w, h, d)]);
    let bury = 0;
    let deep = 0;
    let hover = -Infinity;
    let top = -Infinity;
    let n = 0;
    for (let z = 0; z < map.length; z += 9) {
      for (let x = -20; x <= 20; x += 4) {
        if (landDist(x, z) < 4) continue;
        n++;
        const yaw = (x * 7 + z) % 6.28;
        seatOnGround(x, z, yaw, base, 1, seat);
        let gap = Infinity;
        let low = 0;
        for (let i = -4; i <= 4; i++) {
          for (let j = -4; j <= 4; j++) {
            const px = (i / 8) * w * Math.cos(yaw) + (j / 8) * d * Math.sin(yaw);
            const pz = (j / 8) * d * Math.cos(yaw) - (i / 8) * w * Math.sin(yaw);
            const g = seat.y + seat.slopeX * px + seat.slopeZ * pz - meshY(x + px, z + pz);
            top = Math.max(top, -g - h);
            if (Math.abs(i) < 4 && Math.abs(j) < 4) continue;
            low = Math.max(low, -g);
            gap = Math.min(gap, g);
          }
        }
        hover = Math.max(hover, gap);
        bury = Math.max(bury, low);
        if (low > 0.3) deep++;
      }
    }
    expect(n).toBeGreaterThan(50);
    // örnek noktalarının arasına düşen sivri tümsek: nadir ve sınırlı
    expect(deep / n).toBeLessThan(0.01);
    expect(bury).toBeLessThan(0.5);
    expect(hover).toBeLessThan(0.2);
    // gövdenin ortasındaki tümsek üst yüzünü örtmez
    expect(top).toBeLessThan(0);
  });
});
