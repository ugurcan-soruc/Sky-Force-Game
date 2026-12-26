import { describe, expect, it } from 'vitest';
import { MAPS, World, enemyScale, type InputFrame } from '../src';
import { LAND_CLEARANCE } from '../src/sim/world';

const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };

/**
 * Kara hedefleri (bunker, radar, uçaksavar, depo, tank) doğduğu anda sahadaki başka bir kara hedefine
 * büyütmesiz yarıçaplar + LAND_CLEARANCE'tan yakın düşmemeli (düşman boyu çarpanı yerleşimi değiştirmez; büyümüş gövdelerin değmediği:
 * ground_spacing.test.ts): adada yer darken aynı noktaya yığılıyorlardı (1-1 adası).
 */
describe('kara hedefi yerleşimi', () => {
  for (const map of MAPS) {
    it(`${map.id}: doğan kara hedefi canlı kara hedefleriyle iç içe geçmez`, () => {
      const w = new World(map, 'tb2', { god: true });
      const seen = new Set<number>();
      const overlaps: string[] = [];
      let spawned = 0;
      for (let i = 0; i < 60 * 60 * 8 && !w.finished; i++) {
        w.step(idle);
        for (const e of w.enemies) {
          if (e.def.layer !== 'ground' || seen.has(e.uid)) continue;
          seen.add(e.uid);
          spawned++;
          for (const o of w.enemies) {
            if (o === e || o.def.layer !== 'ground' || o.hp <= 0) continue;
            const d = Math.hypot(o.x - e.x, o.z - e.z);
            if (d < e.def.radius / enemyScale(e.def) + o.def.radius / enemyScale(o.def) + LAND_CLEARANCE - 1e-6) overlaps.push(`${e.def.id}@(${e.x.toFixed(1)},${e.z.toFixed(1)}) ~ ${o.def.id} d=${d.toFixed(2)}`);
          }
        }
        // oyuncu hiç ateş etmez ve hasar almaz: hedefler ekrandan çıkana dek yaşar
        w.player.fireCd = 99;
      }
      expect(spawned).toBeGreaterThan(0);
      expect(overlaps).toEqual([]);
    });
  }
});
