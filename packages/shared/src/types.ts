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

export type EnemyBehavior = 'swarm' | 'pass' | 'boat' | 'hover';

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
}

export type SpawnPattern = 'line' | 'v' | 'snake' | 'pair' | 'sea';

export interface SpawnEvent {
  /** kaydırma mesafesi (birim) */
  at: number;
  enemy: string;
  pattern: SpawnPattern;
  count: number;
  x?: number;
  width?: number;
}

export type Biome = 'coast' | 'islands' | 'steppe' | 'forest' | 'city' | 'canyon' | 'snow' | 'spore' | 'crater' | 'hive';

export interface MapDef {
  id: string;
  chapter: number;
  name: string;
  biome: Biome;
  /** haritanın toplam kaydırma mesafesi */
  length: number;
  seed: number;
  spawns: SpawnEvent[];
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
}
