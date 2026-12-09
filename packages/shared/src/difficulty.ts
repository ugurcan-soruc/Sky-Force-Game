import { mapById } from './data';
import { missionId } from './missions';
import { isMapUnlocked, TIER_IDS, type Profile, type Tier } from './profile';
import type { MapTuning } from './types';

export type { Tier } from './profile';

/** Kademe sırası (kolaydan zora). */
export const TIERS: readonly Tier[] = TIER_IDS;

export const TIER_NAMES: Record<Tier, string> = { normal: 'Normal', hard: 'Zor', nightmare: 'Kâbus' };

export interface TierScale {
  hp: number;
  /** küçük = daha sık atış */
  fireInterval: number;
  bulletSpeed: number;
}

const SCALES: Record<Tier, TierScale> = {
  normal: { hp: 1, fireInterval: 1, bulletSpeed: 1 },
  hard: { hp: 1.35, fireInterval: 0.85, bulletSpeed: 1.12 },
  nightmare: { hp: 1.8, fireInterval: 0.72, bulletSpeed: 1.25 },
};

export function tierScale(tier: Tier): TierScale {
  return { ...SCALES[tier] };
}

/** Harita ayarına kademe çarpanlarını uygular (saf; girdiyi değiştirmez). */
export function applyTier(tuning: Required<MapTuning>, tier: Tier): Required<MapTuning> {
  const s = SCALES[tier];
  return { ...tuning, hp: tuning.hp * s.hp, fireInterval: tuning.fireInterval * s.fireInterval, bulletSpeed: tuning.bulletSpeed * s.bulletSpeed };
}

/** Bir kademenin açılması için önceki kademe (normal için yok). */
export function previousTier(tier: Tier): Tier | null {
  const i = TIERS.indexOf(tier);
  return i > 0 ? TIERS[i - 1]! : null;
}

/** Haritanın tüm madalyaları `tier` kademesinde kazanıldı mı. */
export function allMedalsWon(profile: Pick<Profile, 'medals'>, mapId: string, tier: Tier): boolean {
  const map = mapById(mapId);
  const won = profile.medals[tier]?.[mapId] ?? [];
  return map.missions.length > 0 && map.missions.every((m) => won.includes(missionId(m)));
}

/**
 * Kademe kilidi: normal = harita kilidi; zor/kâbus = harita açık VE bir önceki kademede (hard→normal, nightmare→hard)
 * haritanın tüm madalyaları kazanılmış.
 */
export function isTierUnlocked(profile: Pick<Profile, 'cleared' | 'medals'>, mapId: string, tier: Tier, mapOrder: readonly string[]): boolean {
  if (!isMapUnlocked(profile, mapId, mapOrder)) return false;
  const prev = previousTier(tier);
  return prev === null || allMedalsWon(profile, mapId, prev);
}
