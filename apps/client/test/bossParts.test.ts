import { describe, expect, it } from 'vitest';
import { PART_NODE_REACH, assignPartNodes } from '../src/render/bossParts';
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
