import type { Profile } from './profile';
import type { AircraftStats } from './types';

export type UpgradeKey = 'fireRate' | 'salvo' | 'munition';
export type MunitionKind = 'mam_c' | 'mam_l' | 'mam_t';

export interface UpgradeDef {
  key: UpgradeKey;
  name: string;
  desc: string;
  costs: readonly number[];
}

export const UPGRADES: readonly UpgradeDef[] = [
  { key: 'fireRate', name: 'Atış Hızı', desc: 'Roket atış aralığını %15 kısaltır', costs: [500, 1200, 2500, 5000] },
  { key: 'salvo', name: 'Roket Sayısı', desc: 'Tekli → Çift → Üçlü → Dörtlü kanat salvosu', costs: [800, 2000, 4500] },
  { key: 'munition', name: 'Mühimmat Tipi', desc: 'MAM-C → Güdümlü MAM-L → Alan Hasarlı MAM-T', costs: [1500, 4000] },
];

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
}

export function effectiveCombatStats(
  base: AircraftStats,
  upgrades?: Partial<Record<UpgradeKey, number>>,
): EffectiveCombatStats {
  const rateLv = Math.max(0, Math.min(upgradeDef('fireRate').costs.length, upgrades?.fireRate ?? 0));
  const salvoLv = Math.max(0, Math.min(upgradeDef('salvo').costs.length, upgrades?.salvo ?? 0));
  const munLv = Math.max(0, Math.min(upgradeDef('munition').costs.length, upgrades?.munition ?? 0));
  const munition: MunitionKind = munLv === 0 ? 'mam_c' : munLv === 1 ? 'mam_l' : 'mam_t';
  return {
    fireInterval: base.fireInterval * 0.85 ** rateLv,
    salvo: salvoLv,
    munition,
  };
}
