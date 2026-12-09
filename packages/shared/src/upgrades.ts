import type { Profile } from './profile';
import type { AircraftStats } from './types';

export type UpgradeKey =
  | 'fireRate'
  | 'salvo'
  | 'wingGun'
  | 'munition'
  | 'hull'
  | 'magnet'
  | 'abilityCd'
  | 'shield';
/** hangardaki 6 kategori (Ana Silah, Gövde, Mühimmat, Destek, Yetenek, Sarf) */
export type UpgradeCategory = 'weapon' | 'hull' | 'munition' | 'support' | 'ability' | 'consumable';
export type MunitionKind = 'mam_c' | 'mam_l' | 'mam_t';

export interface UpgradeDef {
  key: UpgradeKey;
  category: UpgradeCategory;
  name: string;
  desc: string;
  costs: readonly number[];
}

export const UPGRADES: readonly UpgradeDef[] = [
  { key: 'fireRate', category: 'weapon', name: 'Atış Hızı', desc: 'Roket atış aralığını %15 kısaltır', costs: [500, 1200, 2500, 5000] },
  { key: 'salvo', category: 'weapon', name: 'Roket Sayısı', desc: 'Tekli → Çift → Üçlü → Dörtlü kanat salvosu', costs: [800, 2000, 4500] },
  { key: 'wingGun', category: 'weapon', name: 'Kanat Topları', desc: 'İki kanat topu → atış hızı +%30 → hasar +%40 ve hafif yelpaze', costs: [900, 2200, 4800] },
  { key: 'hull', category: 'hull', name: 'Gövde Zırhı', desc: 'Azami gövde dayanımı her seviyede +%20', costs: [600, 1500, 3500] },
  { key: 'munition', category: 'munition', name: 'Mühimmat Tipi', desc: 'MAM-C → Güdümlü MAM-L → Alan Hasarlı MAM-T', costs: [1500, 4000] },
  { key: 'magnet', category: 'support', name: 'Öz Mıknatısı', desc: 'Kristal çekme menzili her seviyede +%25', costs: [400, 1000, 2400] },
  { key: 'abilityCd', category: 'ability', name: 'Yetenek Bekleme', desc: 'Yetenek bekleme süresi her seviyede %15 kısalır', costs: [1000, 2500, 5000] },
  { key: 'shield', category: 'consumable', name: 'Kalkan', desc: 'Kısa süre hasar almazsın, değen mermiler silinir', costs: [1500, 3000, 6000] },
];

export const UPGRADE_CATEGORY_NAMES: Record<UpgradeCategory, string> = {
  weapon: 'Ana Silah',
  hull: 'Gövde',
  munition: 'Mühimmat',
  support: 'Destek',
  ability: 'Yetenek',
  consumable: 'Sarf',
};

export function upgradeDef(key: UpgradeKey): UpgradeDef {
  return UPGRADES.find((u) => u.key === key)!;
}

export function upgradeLevel(p: Profile, aircraftId: string, key: UpgradeKey): number {
  const max = upgradeDef(key).costs.length;
  const raw = p.upgrades[aircraftId]?.[key] ?? 0;
  return Math.max(0, Math.min(max, Math.floor(raw)));
}

export function upgradeCost(key: UpgradeKey, level: number): number | null {
  const costs = upgradeDef(key).costs;
  return level >= 0 && level < costs.length ? costs[level]! : null;
}

export function buyUpgrade(p: Profile, aircraftId: string, key: UpgradeKey): boolean {
  if (!p.unlocked.includes(aircraftId)) return false;
  const lv = upgradeLevel(p, aircraftId, key);
  const cost = upgradeCost(key, lv);
  if (cost === null || p.oz < cost) return false;
  p.oz -= cost;
  if (!p.upgrades[aircraftId]) p.upgrades[aircraftId] = {};
  p.upgrades[aircraftId]![key] = lv + 1;
  return true;
}

export interface EffectiveCombatStats {
  fireInterval: number;
  salvo: number;
  munition: MunitionKind;
  /** azami can çarpanı (Gövde) */
  hpMul: number;
  /** Öz mıknatısı yarıçap çarpanı (Destek) */
  magnetMul: number;
  /** yetenek bekleme süresi çarpanı (Yetenek) */
  abilityCdMul: number;
  /** görev başına taşınan en çok sarf adedi */
  caps: ConsumableCaps;
  /** kanat topları; yoksa null */
  wingGun: WingGunStats | null;
}

export interface ConsumableCaps {
  shield: number;
}

export interface WingGunStats {
  count: 2;
  /** atış aralığı (sn) */
  interval: number;
  /** mermi başına mutlak hasar */
  damage: number;
  /** yelpaze açısı (radyan) */
  spread: number;
}

const clampLv = (k: UpgradeKey, v: number | undefined): number =>
  Math.max(0, Math.min(upgradeDef(k).costs.length, Math.floor(v ?? 0)));

/** Sarf kapasiteleri: kalkan 0 (kilitli) .. 3 */
export function consumableCaps(upgrades?: Partial<Record<UpgradeKey, number>>): ConsumableCaps {
  return {
    shield: clampLv('shield', upgrades?.shield),
  };
}

export function wingGunStats(level: number): WingGunStats | null {
  const lv = Math.max(0, Math.min(3, Math.floor(level)));
  if (lv === 0) return null;
  return {
    count: 2,
    interval: lv >= 2 ? 0.246 : 0.32,
    damage: lv >= 3 ? 0.7 : 0.5,
    spread: lv >= 3 ? 0.08 : 0,
  };
}

export function effectiveCombatStats(
  base: AircraftStats,
  upgrades?: Partial<Record<UpgradeKey, number>>,
): EffectiveCombatStats {
  const lv = (k: UpgradeKey) => Math.max(0, Math.min(upgradeDef(k).costs.length, Math.floor(upgrades?.[k] ?? 0)));
  const rateLv = lv('fireRate');
  const salvoLv = lv('salvo');
  const munLv = lv('munition');
  const munition: MunitionKind = munLv === 0 ? 'mam_c' : munLv === 1 ? 'mam_l' : 'mam_t';
  return {
    fireInterval: base.fireInterval * 0.85 ** rateLv,
    salvo: salvoLv,
    munition,
    hpMul: 1 + 0.2 * lv('hull'),
    magnetMul: 1 + 0.25 * lv('magnet'),
    abilityCdMul: 0.85 ** lv('abilityCd'),
    caps: consumableCaps(upgrades),
    wingGun: wingGunStats(lv('wingGun')),
  };
}
