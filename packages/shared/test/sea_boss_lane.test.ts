import { describe, expect, it } from 'vitest';
import { FIELD, MAPS, World, enemyById, hullHalfWid, laneMaxX, laneMinX } from '../src';

/**
 * Deniz boss'u yerleşimi: birden çok deniz boss'u birlikte geliyorsa (ikiz fırkateyn), bekleme bölgesindeki deniz şeridi
 * hepsini yan yana alacak kadar geniş olmalı. Dar şeritte biri öbürünün arkasına sıkışır, girişi uzar (1-5'te kıyı sonradan açıldı).
 * Bekleme bölgesi: boss doğduğu mesafeden (at) sonra yaklaşırken kaydırma ~8 sn sürer (SCROLL_SPEED 4: ~32 birim), boss ekranda
 * maxDz + hold'da durur. Ölçüm bu aralığın iki yanını da kapsayan dünya z bandında yapılır.
 */
const SEP_PAD = 0.6; // world.ts BOAT_SEP_PAD
const MARGIN = 0.5;

describe('deniz boss\'u şeridi', () => {
  it('birlikte gelen deniz boss\'ları bekleme bölgesinde yan yana sığar', () => {
    const bad: string[] = [];
    let checked = 0;
    for (const map of MAPS) {
      const groups = map.spawns.filter((s) => {
        const d = enemyById(s.enemy);
        return d.boss !== undefined && d.behavior === 'boat' && s.count >= 2;
      });
      if (groups.length === 0) continue;
      const w = new World(map, 'tb2'); // arazi + tema profili etkin olur
      for (const g of groups) {
        const def = enemyById(g.enemy);
        const hw = hullHalfWid(def);
        const need = (g.count - 1) * (2 * hw + SEP_PAD) + MARGIN;
        const hold = FIELD.maxDz + (def.hold ?? 5);
        let minSpan = Infinity;
        for (let dz = hold; dz <= hold + 36; dz += 2) {
          const z = w.origin + g.at + dz;
          const hi = laneMaxX(z, def, w.field.halfW, w.terrain);
          const span = hi - laneMinX(def, w.field.halfW, hi, z);
          minSpan = Math.min(minSpan, span);
        }
        checked++;
        if (minSpan < need) bad.push(`${map.id} @${g.at} ${g.enemy}×${g.count}: şerit ${minSpan.toFixed(1)} < ${need.toFixed(1)}`);
      }
    }
    expect(checked).toBeGreaterThan(0);
    expect(bad).toEqual([]);
  });
});
