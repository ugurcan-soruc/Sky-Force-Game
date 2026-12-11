import { describe, expect, it } from 'vitest';
import {
  DETACH_MAX_AGE,
  PART_NODE_REACH,
  assignPartNodes,
  createDetachedPart,
  partRingColor,
  stepDetachedPart,
} from '../src/render/bossParts';
import { hazardPhase, warnProgress } from '../src/render/hazards';

describe('boss parça eşleme', () => {
  const parts = [
    { at: [0, 4.88] as const, radius: 1.4 },
    { at: [2.3, 1.14] as const, radius: 1.1 },
    { at: [0, -6.89] as const, radius: 1.4 },
  ];

  it('düğüm radius x erişim içindeki en yakın parçaya gider', () => {
    const out = assignPartNodes(parts, [
      { x: 0.1, z: 4.7 },
      { x: 2.2, z: 1.3 },
      { x: 0, z: -6.5 },
    ]);
    expect(out).toEqual([0, 1, 2]);
  });

  it('hiçbirine yetmeyen düğüm -1 (yalnız patlama + duman parçaları için)', () => {
    expect(assignPartNodes(parts, [{ x: 8, z: 8 }])).toEqual([-1]);
    // sınır: tam radius x PART_NODE_REACH dışında
    expect(assignPartNodes(parts, [{ x: 0, z: 4.88 + 1.4 * PART_NODE_REACH + 0.01 }])).toEqual([-1]);
    expect(assignPartNodes(parts, [{ x: 0, z: 4.88 + 1.4 * PART_NODE_REACH - 0.01 }])).toEqual([0]);
  });

  it('iki parçanın erişiminde kalan düğüm yalnız en yakınına verilir', () => {
    const two = [
      { at: [0, 0] as const, radius: 2 },
      { at: [2, 0] as const, radius: 2 },
    ];
    expect(assignPartNodes(two, [{ x: 1.4, z: 0 }])).toEqual([1]);
    expect(assignPartNodes(two, [{ x: 0.4, z: 0 }])).toEqual([0]);
  });

  it('parçasız model (düğüm yok) boş döner', () => {
    expect(assignPartNodes(parts, [])).toEqual([]);
  });
});

describe('tehlike evresi ve uyarı ilerlemesi', () => {
  it('uyarı [warnAt, onAt), etkin [onAt, offAt] kapsayıcı', () => {
    expect(hazardPhase(99, 100, 130)).toBe(0);
    expect(hazardPhase(100, 100, 130)).toBe(1);
    expect(hazardPhase(130, 100, 130)).toBe(1);
    expect(hazardPhase(131, 100, 130)).toBe(2);
  });

  it('uyarı ilerlemesi 0..1 arası sınırlı', () => {
    expect(warnProgress(10, 10, 70)).toBe(0);
    expect(warnProgress(40, 10, 70)).toBeCloseTo(0.5, 6);
    expect(warnProgress(70, 10, 70)).toBe(1);
    expect(warnProgress(500, 10, 70)).toBe(1);
    expect(warnProgress(0, 10, 70)).toBe(0);
    // onAt == warnAt: bölme sıfır olmaz
    expect(warnProgress(5, 5, 5)).toBe(0);
  });
});

describe('kopan boss parçası fiziği ve görsel renk', () => {
  it('parça boss merkezinden dışa doğru ve yukarı ivmeyle fırlar, 3 eksende döner', () => {
    const s = createDetachedPart(
      { x: 2.3, y: 1.5, z: 22 },
      { x: 0, y: 0, z: 20 },
      { vx: 1, vz: -0.5 },
      1.2,
      42,
    );
    expect(s.vx).toBeGreaterThan(2);
    expect(s.vy).toBeGreaterThan(5);
    expect(Math.abs(s.avx)).toBeGreaterThan(0);
    expect(Math.abs(s.avy)).toBeGreaterThan(0);
    expect(Math.abs(s.avz)).toBeGreaterThan(0);
    expect(s.impacted).toBe(false);
  });

  it('yerçekimiyle aşağı düşer, havadayken false, su/yere değdiğinde true ve impacted=true döner', () => {
    const s = createDetachedPart({ x: -2, y: 2, z: 18 }, { x: 0, y: 0, z: 18 }, { vx: 0, vz: 0 }, 1, 7);
    let hit = false;
    let steps = 0;
    while (!hit && steps < 300) {
      hit = stepDetachedPart(s, 1 / 60, 0);
      steps++;
    }
    expect(hit).toBe(true);
    expect(s.impacted).toBe(true);
    expect(s.y).toBe(0);
    expect(steps).toBeGreaterThan(10);
    // ikinci çağrı tekrar impacted döner
    expect(stepDetachedPart(s, 1 / 60, 0)).toBe(true);
  });

  it('çok yüksekte kalsa bile DETACH_MAX_AGE süresinde temizlenir', () => {
    const s = createDetachedPart({ x: 0, y: 90, z: 10 }, { x: 0, y: 90, z: 10 }, { vx: 0, vz: 0 }, 1, 1);
    let hit = false;
    for (let t = 0; t < DETACH_MAX_AGE + 0.2; t += 0.1) {
      hit = stepDetachedPart(s, 0.1, -100);
      if (hit) break;
    }
    expect(hit).toBe(true);
    expect(s.impacted).toBe(true);
  });

  it('partRingColor can oranına göre kehribar -> turuncu -> kırmızı döner', () => {
    expect(partRingColor(1)[1]).toBeGreaterThan(0.6);
    expect(partRingColor(0.5)[1]).toBeLessThan(0.55);
    expect(partRingColor(0.2)[1]).toBeLessThan(0.25);
  });
});
