import * as shared from '@gokpence/shared';
import { describe, expect, it } from 'vitest';
import * as layout from '../src/render/groundLayout';
import terrainSrc from '../src/render/terrain.ts?raw';

/** render yerleşimi ile sim engel listesi aynı fonksiyondan gelir (shared/sim/landmarks.ts, layout.ts) */
describe('arazi dekoru: yapı yerleşimi sim ile ortak', () => {
  it('terrain.ts büyük yapıları ve evleri shared chunkLayout listesinden alır, kendi yerleşimi yok', () => {
    expect(terrainSrc).toContain('chunkLayout(');
    expect(terrainSrc).not.toContain('houseSpots(');
    expect(terrainSrc).not.toMatch(/push\('(mosque|tower|house|houseDome)'/);
  });

  it('yol/parsel geometrisi shared ile aynı fonksiyonlar (groundLayout yeniden dışa aktarır)', () => {
    expect(layout.fieldTypeAt).toBe(shared.fieldTypeAt);
    expect(layout.pathCircles).toBe(shared.pathCircles);
    expect(layout.roadX).toBe(shared.roadX);
    expect(layout.parcelCell).toBe(shared.parcelCell);
  });

  it('terrain.ts ağaçları (zeytinlik, palmiye, orman) shared chunkLayout listesinden çizer; kendi ağaç yerleşimi ve rastgelesi yok', () => {
    expect(terrainSrc).toMatch(/const \{ list: landmarks, occ, trees \} = this\.layoutOf\(index\)/);
    expect(terrainSrc).toMatch(/for \(const t of trees\)/);
    expect(terrainSrc).toContain('push(kind, t.x, t.y, t.z, t.rotY, t.s)');
    // eski yerleşimin izi kalmadı: zeytinlik noktaları, orman yoğunluğu, ağaç türü seçimi
    expect(terrainSrc).not.toContain('orchardPoints');
    expect(terrainSrc).not.toContain('pointHash');
    expect(terrainSrc).not.toMatch(/push\('(olive|cypress|palm)'/);
    expect(terrainSrc).not.toMatch(/occ\.claim\([^)]*rad\('(olive|cypress|palm)'/);
    expect(terrainSrc).not.toContain('hasCustomDecor');
  });

  it('ağaçsız alanlar sim World.clearings ile aynı liste: render bunu shared chunkLayout çağrısına iletir, eğiklik sabiti shared kaynaklı', () => {
    expect(terrainSrc).toMatch(/chunkLayout\([^)]*clearings: this\.clearings/);
    expect(terrainSrc).toMatch(/const BAKE_LEAN = GROUND_BAKE_LEAN/);
    expect(shared.GROUND_BAKE_LEAN).toBe(0.55);
  });
});
