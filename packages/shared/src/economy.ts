import { CHAPTERS, ECONOMY } from './data';
import type { Profile } from './profile';
import type { RunResult } from './sim/world';

/** Haritanın kampanyadaki sırası (1-1 → 0). Bilinmeyen harita 0 sayılır. */
export function mapIndex(mapId: string): number {
  const all = CHAPTERS.flatMap((c) => c.maps);
  return Math.max(0, all.indexOf(mapId));
}

/** Haritaya göre Öz düşüş çarpanı: her harita tabana %12 ekler (doğrusal; docs/ILERLEME_RAPORU.md). */
export function dropMultiplier(mapId: string): number {
  return 1 + mapIndex(mapId) * ECONOMY.dropGrowthPerMap;
}

/** Bir düşmanın düşürdüğü toplam Öz (puanıyla orantılı, en az 1). */
export function ozDropValue(enemyScore: number, mapId: string): number {
  return Math.max(1, Math.round(enemyScore * ECONOMY.ozPerPoint * dropMultiplier(mapId)));
}

/** `level` → `level + 1` için gereken XP. */
export function xpToNext(level: number): number {
  return Math.round(ECONOMY.xpBase * ECONOMY.xpGrowth ** (Math.max(1, level) - 1));
}

export interface RunRewards {
  /** görevde toplanan Öz */
  oz: number;
  /** ilk kez kazanılan madalyaların tek seferlik Öz'ü */
  medalOz: number;
  xp: number;
  newMedals: number;
  levelBefore: number;
  levelAfter: number;
}

/**
 * Görev ödüllerini profile işler: toplanan Öz, yeni madalyaların Öz'ü, puan ve madalyalardan XP, seviye atlama.
 * `prevMedals`: bu haritada ve bu kademede (profile.medals[tier][mapId]) görevden önce kazanılmış madalyalar (madalya Öz'ü/XP'si yalnızca ilk kez verilir).
 */
export function applyRunRewards(p: Profile, res: RunResult, prevMedals: readonly string[]): RunRewards {
  const had = new Set(prevMedals);
  const newMedals = res.medals.filter((m) => m.done && !had.has(m.id)).length;
  const oz = Math.max(0, Math.floor(res.oz));
  const medalOz = newMedals * ECONOMY.medalOz;
  const xp = Math.round(res.score * ECONOMY.xpPerPoint) + newMedals * ECONOMY.medalXp;
  const levelBefore = p.pilotLevel;
  p.oz += oz + medalOz;
  p.pilotXp += xp;
  while (p.pilotXp >= xpToNext(p.pilotLevel)) {
    p.pilotXp -= xpToNext(p.pilotLevel);
    p.pilotLevel++;
  }
  return { oz, medalOz, xp, newMedals, levelBefore, levelAfter: p.pilotLevel };
}
