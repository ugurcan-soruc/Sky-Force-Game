import type { GroundKind } from '@gokpence/shared';

/**
 * Orman-Dağ (Bölüm 4) haritalarının zemini (MapTheme.ground): her harita adına uygun ayrı bir toprak, ot ve kaya.
 * Renkler sRGB hex; groundShader `uGnd` dizisine doğrusal gider. Verilmeyen tür Karadeniz çayırıdır (`DEFAULT_GROUND`).
 */
export interface GroundLook {
  /** açık ve koyu ot */
  grassA: string;
  grassB: string;
  /** ağaç altı yamaları */
  under: string;
  soil: string;
  rock: string;
  /** serpme yamalar: kömür tozu, dökülmüş yaprak, çiçek, yosun, çakıl */
  accent: string;
  /** kar örtüsü 0..1 */
  snow: number;
  /** çıplak toprağın payı 0..1 */
  bare: number;
  /** serpme yamaların kapladığı pay 0..1 ve ince benek (çiçek, yaprak) payı 0..1 */
  patch: number;
  speck: number;
  /** tarla ekininin yeşilinin ot rengine dönme payı 0..1 */
  crop: number;
  /** ağaç yaprağının rengi (çarpan) */
  leaf: readonly [number, number, number];
}

export const DEFAULT_GROUND: GroundLook = {
  grassA: '#7f9650', grassB: '#58753f', under: '#3a5030', soil: '#7f5439', rock: '#b29d7c', accent: '#58753f',
  snow: 0, bare: 0, patch: 0, speck: 0, crop: 0, leaf: [1, 1, 1],
};

export const GROUND_LOOKS: Record<GroundKind, GroundLook> = {
  // Bolu Dağı: kar örtüsü, dik yamaçta koyu kaya
  snow: { grassA: '#8d9080', grassB: '#6d7363', under: '#4d5548', soil: '#6a5a4c', rock: '#75797d', accent: '#8d9080', snow: 1, bare: 0, patch: 0, speck: 0, crop: 0.6, leaf: [0.8, 0.92, 0.95] },
  // Kömür Limanı: kömür tozu, kül ve cüruf
  coal: { grassA: '#66645a', grassB: '#4a4a44', under: '#33342f', soil: '#3d3a37', rock: '#5c5a58', accent: '#1f1f21', snow: 0, bare: 0.65, patch: 0.75, speck: 0, crop: 0.9, leaf: [0.72, 0.68, 0.62] },
  // Altınkaya: sonbahar, altın sarısı ot ve okra kaya
  gold: { grassA: '#c9a13f', grassB: '#a37a2c', under: '#7d4f22', soil: '#94602f', rock: '#d0a052', accent: '#c4641f', snow: 0, bare: 0.1, patch: 0.4, speck: 0.55, crop: 0.75, leaf: [2.1, 1.02, 0.4] },
  // Boztepe: boz, güneşte kurumuş tepe; fındık ocakları yeşil kalır
  dun: { grassA: '#c3b78c', grassB: '#a09a6a', under: '#66753f', soil: '#ab8f68', rock: '#cfc3a8', accent: '#7f9446', snow: 0, bare: 0.4, patch: 0.45, speck: 0, crop: 0.5, leaf: [1.15, 1.12, 0.8] },
  // Çay Bahçeleri: parlak, ıslak yeşil ve kızıl toprak
  tea: { grassA: '#6fae3a', grassB: '#3f8530', under: '#225c28', soil: '#96452a', rock: '#7c7364', accent: '#93c545', snow: 0, bare: 0.15, patch: 0.4, speck: 0, crop: 0, leaf: [0.85, 1.15, 0.7] },
  // Altındere: yosunlu, gölgeli orman tabanı
  moss: { grassA: '#4f6b4c', grassB: '#34503f', under: '#1f3a30', soil: '#46402f', rock: '#6d7a70', accent: '#7a8f42', snow: 0, bare: 0, patch: 0.35, speck: 0, crop: 0.3, leaf: [0.6, 0.86, 0.85] },
  // Uzungöl: çiçekli yayla çayırı
  meadow: { grassA: '#94a748', grassB: '#6d8c3d', under: '#46683a', soil: '#8a6240', rock: '#a89c8c', accent: '#d98bb4', snow: 0, bare: 0, patch: 0, speck: 0.85, crop: 0.2, leaf: [1, 1, 0.9] },
  // Borçka: gece, ıslak koyu taş ve kara toprak
  slate: { grassA: '#5c7268', grassB: '#40574f', under: '#2b3d3a', soil: '#43474a', rock: '#7f8b96', accent: '#5b6770', snow: 0, bare: 0.3, patch: 0.4, speck: 0, crop: 0.5, leaf: [0.75, 0.92, 1.1] },
  // Çoruh Kapısı: kızıl kanyon toprağı
  canyon: { grassA: '#a57850', grassB: '#875a3b', under: '#5d4a33', soil: '#a14d30', rock: '#bd6c46', accent: '#803a26', snow: 0, bare: 0.75, patch: 0.5, speck: 0, crop: 0.85, leaf: [1.1, 0.88, 0.62] },
  // Deriner: açık gri kireçtaşı ve beton tozu
  limestone: { grassA: '#a9ab98', grassB: '#868b78', under: '#5c6a55', soil: '#b5ada0', rock: '#d8d3ca', accent: '#cfcac0', snow: 0, bare: 0.7, patch: 0.6, speck: 0, crop: 0.7, leaf: [0.95, 1, 0.95] },
};

export function groundLook(kind: GroundKind | undefined): GroundLook {
  return kind ? GROUND_LOOKS[kind] : DEFAULT_GROUND;
}

/** groundShader `uGnd[6]`: rgb doğrusal renk (GROUND_PALETTE ile aynı 2,2 eğrisi), w = kar, çıplak toprak, yama, benek, açık (1 = harita zemini var), ekin */
export function groundLookUniform(kind: GroundKind | undefined): number[] {
  const g = groundLook(kind);
  const row = (hex: string, w: number) => {
    const n = parseInt(hex.slice(1), 16);
    return [...[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => (v / 255) ** 2.2), w];
  };
  return [row(g.grassA, g.snow), row(g.grassB, g.bare), row(g.under, g.patch), row(g.soil, g.speck), row(g.rock, kind ? 1 : 0), row(g.accent, g.crop)].flat();
}

/** dekor malzemelerine giden görünüm (models.ts setDecorLook) */
export function decorLookOf(kind: GroundKind | undefined): { snow: number; leaf: readonly number[]; hill: number[] } {
  const g = groundLook(kind);
  const u = groundLookUniform(kind);
  // iki ot tonunun ortası
  return { snow: g.snow, leaf: g.leaf, hill: [0, 1, 2].map((i) => (u[i]! + u[4 + i]!) / 2).concat(kind ? 0.9 : 0) };
}
