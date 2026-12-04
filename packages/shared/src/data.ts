import aircraftJson from '../../../data/aircraft.json';
import chaptersJson from '../../../data/chapters.json';
import economyJson from '../../../data/economy.json';
import enemiesJson from '../../../data/enemies.json';
import scoringJson from '../../../data/scoring.json';
import map11 from '../../../data/maps/1-1.json';
import map12 from '../../../data/maps/1-2.json';
import map13 from '../../../data/maps/1-3.json';
import map14 from '../../../data/maps/1-4.json';
import map15 from '../../../data/maps/1-5.json';
import type { AircraftDef, ChapterDef, EconomyConfig, EnemyDef, MapDef, ScoringConfig } from './types';

export const AIRCRAFT: readonly AircraftDef[] = aircraftJson as AircraftDef[];
export const ENEMIES: readonly EnemyDef[] = enemiesJson as EnemyDef[];
export const CHAPTERS: readonly ChapterDef[] = chaptersJson as ChapterDef[];
export const SCORING: ScoringConfig = scoringJson as ScoringConfig;
export const ECONOMY: EconomyConfig = economyJson as EconomyConfig;
/** Yapılmış haritalar. Yeni harita: data/maps/<id>.json + buraya bir satır. */
export const MAPS: readonly MapDef[] = [map11, map12, map13, map14, map15] as MapDef[];

function byId<T extends { id: string }>(list: readonly T[], id: string, what: string): T {
  const x = list.find((i) => i.id === id);
  if (!x) throw new Error(`Bilinmeyen ${what}: ${id}`);
  return x;
}
export const aircraftById = (id: string) => byId(AIRCRAFT, id, 'uçak');
export const enemyById = (id: string) => byId(ENEMIES, id, 'düşman');
export const mapById = (id: string) => byId(MAPS, id, 'harita');
