import { enemyById, mapById } from './data';
import { missionId } from './missions';
import { isMapUnlocked, TIER_IDS, type Profile, type Tier } from './profile';
import type { MapTuning, SpawnEvent } from './types';

export type { Tier } from './profile';

/** Kademe sırası (kolaydan zora). */
export const TIERS: readonly Tier[] = TIER_IDS;

export const TIER_NAMES: Record<Tier, string> = { normal: 'Normal', hard: 'Zor', nightmare: 'Kâbus' };

export interface TierScale {
  hp: number;
  /** boss ve boss parçası can çarpanı (`hp` üstüne; tuning.bossHp ile çarpılır) */
  bossHp: number;
  /** küçük = daha sık atış */
  fireInterval: number;
  bulletSpeed: number;
  /** hava sürüsü kalabalığı çarpanı (tuning.density üstüne) */
  density: number;
  /** kamikaze dronun oyuncuya dönme hızı (rad/sn); küçük = yana kayarak kolay kaçılır */
  droneTurn: number;
  /** jet, oyuncunun bu kadar (birim) önünde yana kıvrılıp çıkar; büyük = oyuncunun hattına girmeden döner */
  jetExitAt: number;
  /** jet geçiş başına en çok salvo (fazlası oyuncuya giderek yakından, tepki süresi bırakmadan gelir) */
  jetSalvos: number;
  /** puan çarpanının bir kademesi için gereken art arda öldürme (Normal'de düşman az olduğu için daha kısa) */
  chainPerStep: number;
}

const SCALES: Record<Tier, TierScale> = {
  normal: { hp: 1, bossHp: 1, fireInterval: 1, bulletSpeed: 1, density: 1, droneTurn: 0.5, jetExitAt: 14, jetSalvos: 1, chainPerStep: 4 },
  hard: { hp: 1.25, bossHp: 1.35, fireInterval: 0.85, bulletSpeed: 1.12, density: 1.2, droneTurn: 0.7, jetExitAt: 10, jetSalvos: 1, chainPerStep: 7 },
  nightmare: { hp: 1.5, bossHp: 1.5, fireInterval: 0.72, bulletSpeed: 1.25, density: 1.4, droneTurn: 0.85, jetExitAt: 6, jetSalvos: 2, chainPerStep: 8 },
};

export function tierScale(tier: Tier): TierScale {
  return { ...SCALES[tier] };
}

/** Harita ayarına kademe çarpanlarını uygular (saf; girdiyi değiştirmez). */
export function applyTier(tuning: Required<MapTuning>, tier: Tier): Required<MapTuning> {
  const s = SCALES[tier];
  return {
    ...tuning,
    hp: tuning.hp * s.hp,
    bossHp: tuning.bossHp * s.bossHp,
    fireInterval: tuning.fireInterval * s.fireInterval,
    bulletSpeed: tuning.bulletSpeed * s.bulletSpeed,
    density: tuning.density * s.density,
  };
}

/**
 * Uçağa göre düşman gücü. Haritalar TB2'ye göre ayarlı; roket hasarı TB3'te 4,6, Akıncı'da 8,5, Kızılelma'da 17 kat olduğu için
 * bu uçaklarda her düşman tek isabette düşüyor, zorluk kalmıyordu. Hedef (Normal, geliştirmesiz uçak): jet 2-4 isabette düşer,
 * oyuncu bölümleri tehdit altında bitirir. Uçak yine de TB2'den güçlüdür. Değerler ölçümle seçildi (docs/ZORLUK_RAPORU.md, "Uçak dengesi").
 */
export interface AircraftScale {
  /** düşman ve boss can çarpanı; kanat topu hasarı da bununla çarpılır (mutlak hasarlı, yoksa ağır uçakta etkisiz kalır) */
  hp: number;
  /** düşman mermisinin hasar çarpanı (uçağın büyük canını dengeler) */
  damage: number;
}

const AIRCRAFT_SCALES: Record<string, AircraftScale> = {
  tb3: { hp: 2.4, damage: 1.2 },
  akinci: { hp: 5, damage: 2.4 },
  kizilelma: { hp: 8, damage: 1.15 },
};

export function aircraftScale(aircraftId: string): AircraftScale {
  return { ...(AIRCRAFT_SCALES[aircraftId] ?? { hp: 1, damage: 1 }) };
}

/** Harita ayarına uçağın düşman gücü çarpanlarını uygular (saf; girdiyi değiştirmez). */
export function applyAircraft(tuning: Required<MapTuning>, aircraftId: string): Required<MapTuning> {
  const s = aircraftScale(aircraftId);
  return { ...tuning, hp: tuning.hp * s.hp, damage: tuning.damage * s.damage };
}

/** Hava sürüsü grubunun yoğunluk çarpılmış sayısı. Tekil düşmanlar, jetler (en çok üçlü), gemiler, yapılar ve boss'lar değişmez. */
export function scaledCount(s: SpawnEvent, density: number): number {
  const def = enemyById(s.enemy);
  if (s.count < 3 || def.layer !== 'air' || def.behavior === 'pass' || def.boss || def.structure) return s.count;
  return Math.round(s.count * density);
}

/** Haritanın `tier` kademesinde doğan grupları: üst kademeye ayrılmış gruplar çıkar, sürüler `density` ile büyür. */
export function tierSpawns(spawns: readonly SpawnEvent[], density: number, tier: Tier): SpawnEvent[] {
  const rank = TIERS.indexOf(tier);
  return spawns.filter((s) => !s.tier || TIERS.indexOf(s.tier) <= rank).map((s) => ({ ...s, count: scaledCount(s, density) }));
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
