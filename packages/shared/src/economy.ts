import { CHAPTERS, ECONOMY } from './data';
import type { Profile, Tier } from './profile';
import type { RunResult } from './sim/world';

/** Haritanın kampanyadaki sırası (1-1 → 0). Bilinmeyen harita 0 sayılır. */
export function mapIndex(mapId: string): number {
  const all = CHAPTERS.flatMap((c) => c.maps);
  return Math.max(0, all.indexOf(mapId));
}

/** Bir görevde kazanılması beklenen Öz (data/economy.json missionOz): bölüm, haritanın sırası ve kademeye göre. */
export function missionOz(mapId: string, tier: Tier = 'normal'): number {
  const m = ECONOMY.missionOz;
  const i = mapIndex(mapId);
  return m.first + ((m.last - m.first) * (i % 10)) / 9 + Math.floor(i / 10) * m.perChapter + m.tierBonus[tier];
}

/** Düşman puanı başına Öz: görev hedefi haritadaki toplam düşman puanına bölünür, düşman sayısı kazancı değiştirmez. */
export function ozPerScore(mapId: string, tier: Tier, totalScore: number): number {
  return totalScore > 0 ? (missionOz(mapId, tier) * ECONOMY.missionOz.dropMargin) / totalScore : 0;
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
