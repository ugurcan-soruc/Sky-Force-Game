export type Layer = 'air' | 'ground' | 'sea';

export interface AircraftStats {
  hp: number;
  /** birim/sn */
  speed: number;
  /** iki atış arası sn */
  fireInterval: number;
  bulletDamage: number;
  barrels: number;
  /** namlular arası yatay açıklık */
  barrelSpread: number;
}

export interface AircraftDef {
  id: string;
  name: string;
  role: string;
  unlock: { pilotLevel: number; cost: number };
  stats: AircraftStats;
  ability: { id: string; name: string; desc: string };
  model: string;
}

/** ground: karada yavaş giden araç (tank), static: yerinde duran (uçaksavar, yapılar) */
export type EnemyBehavior = 'swarm' | 'pass' | 'boat' | 'hover' | 'ground' | 'static';

export interface EnemyDef {
  id: string;
  name: string;
  layer: Layer;
  hp: number;
  radius: number;
  speed: number;
  score: number;
  behavior: EnemyBehavior;
  /** shots: bir atıştaki mermi sayısı (varsayılan 1), spread: mermiler arası açı (radyan) */
  fire: { interval: number; speed: number; damage: number; shots?: number; spread?: number } | null;
  /** uçaksavar: oyuncu alçaktayken hasarı artar, yüksekteyken azalır */
  antiAir?: boolean;
  /** yapı: imha oranı ayrı sayılır (görev "yapıların %X'ini yık"), düşman imha oranına girmez */
  structure?: boolean;
}

export type SpawnPattern = 'line' | 'v' | 'snake' | 'pair' | 'sea' | 'land';

export interface SpawnEvent {
  /** kaydırma mesafesi (birim) */
  at: number;
  enemy: string;
  pattern: SpawnPattern;
  count: number;
  x?: number;
  width?: number;
}

/** Bekleme bölgesi: alçak irtifada üstünde durulunca çalışır. */
export type ZoneType = 'repair' | 'civilians';

export interface ZoneEvent {
  /** kaydırma mesafesi (birim) */
  at: number;
  type: ZoneType;
  /** kıyıdan karaya doğru uzaklık (harita birimi, ölçeklenir); verilmezse en düz yer seçilir */
  inland?: number;
}

/**
 * Görev (madalya) koşulu. Her haritada 4 tane: ilk ikisi sabit (killPct, noDamage), ikisi havuzdan.
 * Madalya yalnızca harita bitirilince kazanılır.
 */
export type MissionDef =
  | { type: 'killPct'; value: number }
  | { type: 'noDamage' }
  | { type: 'structuresPct'; value: number }
  | { type: 'destroyAll'; enemy: string }
  | { type: 'rescueAll' }
  | { type: 'heliSafe' }
  | { type: 'noRepair' }
  | { type: 'highOnly' }
  | { type: 'noBomb' }
  | { type: 'chain'; value: number };

export type Biome = 'coast' | 'islands' | 'steppe' | 'forest' | 'city' | 'canyon' | 'snow' | 'spore' | 'crater' | 'hive';

/** Harita bölüm arazisi (bkz. sim/terrain.ts). `at`: harita başından mesafe (dünya z'si). */
export interface MapTerrain {
  coast: { at: number; shift: number; town?: number }[];
  islands?: { at: number; x: number; r: number }[];
}

/** Bölüm başlığı: ekrana girerken adı (ve varsa ipucu) gösterilir. */
export interface MapSection {
  at: number;
  name: string;
  hint?: string;
}

export interface MapDef {
  id: string;
  chapter: number;
  name: string;
  biome: Biome;
  /** haritanın toplam kaydırma mesafesi */
  length: number;
  seed: number;
  spawns: SpawnEvent[];
  zones?: ZoneEvent[];
  missions: MissionDef[];
  terrain?: MapTerrain;
  sections?: MapSection[];
}

export interface ChapterDef {
  id: number;
  name: string;
  biome: Biome;
  maps: string[];
}

export interface ScoringConfig {
  chainWindow: number;
  chainPerStep: number;
  maxMultiplier: number;
  mapClearBonus: number;
  noDamageBonus: number;
  /** madalya başına puan */
  medalBonus: number;
  /** kurtarılan sivil grubu başına puan */
  rescueBonus: number;
}
