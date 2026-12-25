import { ECONOMY, aircraftById } from './data';
import type { Profile } from './profile';
import type { AircraftStats } from './types';

export type UpgradeKey =
  | 'fireRate'
  | 'damage'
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
  { key: 'fireRate', category: 'weapon', name: 'Atış Hızı', desc: 'Roket atış hızını artırır', costs: [250, 600, 1250, 2500] },
  { key: 'damage', category: 'weapon', name: 'Roket Hasarı', desc: 'Roket hasarını artırır', costs: [400, 1000, 2250] },
  { key: 'wingGun', category: 'weapon', name: 'Kanat Topları', desc: 'Kanatlara iki top ekler; sonraki seviyeler topları güçlendirir', costs: [450, 1100, 2400] },
  { key: 'hull', category: 'hull', name: 'Gövde Zırhı', desc: 'Gövde canını artırır', costs: [300, 750, 1750] },
  { key: 'munition', category: 'munition', name: 'Mühimmat Tipi', desc: 'Roketlere alan hasarı verir; son seviye güdümlü füze rampası ekler', costs: [1500, 3000] },
  { key: 'magnet', category: 'support', name: 'Öz Mıknatısı', desc: 'Kristal çekme menzilini artırır', costs: [200, 500, 1200] },
  { key: 'abilityCd', category: 'ability', name: 'Yetenek Bekleme', desc: 'Yetenek beklemesini seviye başına 2,5 sn kısaltır', costs: [500, 1250, 2500, 4000] },
  { key: 'shield', category: 'consumable', name: 'Kalkan', desc: 'Kısa süre hasar almazsın, değen mermiler silinir', costs: [750, 1500, 3000] },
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

/** UPGRADES fiyatlarının toplamı: uçağa göre fiyat bu tabloyla orantılı dağıtılır */
const BASE_SET = UPGRADES.reduce((n, u) => n + u.costs.reduce((a, b) => a + b, 0), 0);

/** Uçağın geliştirme fiyat çarpanı: bütün set, uçağın açılış fiyatıyla orantılı. */
export function upgradeCostMul(aircraftId: string): number {
  const ac = aircraftById(aircraftId);
  return (ac.upgradeSetCost ?? ac.unlock.cost * ECONOMY.upgradeSetRatio) / BASE_SET;
}

/** Sonraki seviyenin fiyatı; uçak verilirse o uçağın fiyatı (10'a yuvarlı). */
export function upgradeCost(key: UpgradeKey, level: number, aircraftId?: string): number | null {
  const costs = upgradeDef(key).costs;
  if (level < 0 || level >= costs.length) return null;
  const own = aircraftId === undefined ? undefined : aircraftById(aircraftId).upgradeCosts?.[key]?.[level];
  if (own !== undefined) return own;
  return aircraftId === undefined ? costs[level]! : Math.round((costs[level]! * upgradeCostMul(aircraftId)) / 10) * 10;
}

/** Geliştirmeler Ece filoya katılınca açılır: 1-3'te filoya katılır, kristal işini o düzene sokar (hikâye) */
export const UPGRADES_UNLOCK_MAP = '1-3';

export function upgradesUnlocked(p: Profile): boolean {
  return p.cleared.includes(UPGRADES_UNLOCK_MAP);
}

export function buyUpgrade(p: Profile, aircraftId: string, key: UpgradeKey): boolean {
  if (!upgradesUnlocked(p)) return false;
  if (!p.unlocked.includes(aircraftId)) return false;
  const lv = upgradeLevel(p, aircraftId, key);
  const cost = upgradeCost(key, lv, aircraftId);
  if (cost === null || p.oz < cost) return false;
  p.oz -= cost;
  if (!p.upgrades[aircraftId]) p.upgrades[aircraftId] = {};
  p.upgrades[aircraftId]![key] = lv + 1;
  return true;
}

/** Atış Hızı seviyesi başına atış aralığı çarpanı; Roket Hasarı seviyesi başına hasar artışı */
export const FIRE_RATE_STEP = 0.95;
export const DAMAGE_STEP = 0.12;
/**
 * Gövde seviyesi başına can artışı; Yetenek Bekleme seviyesi başına başlangıç şarjı çarpanı (ABILITY_CD_STEP) ve
 * yetenek beklemesinden düşülen süre (ABILITY_CD_CUT sn; 30 → 27,5/25/22,5/20).
 * Geliştirmeler bir uçağı ~2-2,5 kat güçlendirir: tam geliştirmeli uçak, geliştirmesiz bir üst uçağın biraz önünde kalır
 * (uçak açmak geliştirmekten değerli olsun; eskiden ~5-6 kattı, zincir uçuk değerler istiyordu).
 */
export const HULL_STEP = 0.1;
export const ABILITY_CD_STEP = 0.9;
export const ABILITY_CD_CUT = 2.5;
/**
 * Bölüm içi hızlanma: roket sayısı tavana (4) ulaştıktan sonra alınan her güçlendirme atış aralığını bu kadar kısaltır.
 * Kademe tavanı hangardaki Atış Hızı seviyesine bağlı: 1 + seviye/2 (Sv0-1: 1, Sv2-3: 2, Sv4: 3).
 */
export const RATE_BOOST_STEP = 0.9;
export function rateBoostMax(rateLv: number): number {
  return 1 + Math.floor(rateLv / 2);
}

export interface EffectiveCombatStats {
  fireInterval: number;
  /** bölüm içi hızlanma güçlendirmesinin kademe tavanı (Atış Hızı seviyesine bağlı) */
  rateBoostMax: number;
  /** roket hasarı çarpanı (Roket Hasarı) */
  damageMul: number;
  munition: MunitionKind;
  /** azami can çarpanı (Gövde) */
  hpMul: number;
  /** Öz mıknatısı yarıçap çarpanı (Destek) */
  magnetMul: number;
  /** bölüm başı yetenek şarjı çarpanı (Yetenek) */
  abilityCdMul: number;
  /** yetenek beklemesinden düşülen süre (sn; Yetenek) */
  abilityCdCut: number;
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
  const munLv = lv('munition');
  const munition: MunitionKind = munLv === 0 ? 'mam_c' : munLv === 1 ? 'mam_t' : 'mam_l';
  return {
    // uçağın kendi adımı varsa o (TB3 hızlı başladığı için daha yavaş artar)
    fireInterval: base.fireInterval * (base.fireRateStep ?? FIRE_RATE_STEP) ** rateLv,
    rateBoostMax: rateBoostMax(rateLv),
    damageMul: 1 + DAMAGE_STEP * lv('damage'),
    munition,
    hpMul: 1 + HULL_STEP * lv('hull'),
    magnetMul: 1 + 0.25 * lv('magnet'),
    abilityCdMul: ABILITY_CD_STEP ** lv('abilityCd'),
    abilityCdCut: ABILITY_CD_CUT * lv('abilityCd'),
    caps: consumableCaps(upgrades),
    wingGun: wingGunStats(lv('wingGun')),
  };
}
