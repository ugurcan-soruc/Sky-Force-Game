/** Sarf malzemeleri: sim (world.ts) tarafından kullanılan sabit parametreler. */
export type ConsumableKind = 'shield';

export const CONSUMABLE_KINDS: readonly ConsumableKind[] = ['shield'];

export const CONSUMABLE_NAMES: Record<ConsumableKind, string> = {
  shield: 'Kalkan',
};

/** kalkan süresi (sn); 4 sn çok kısa geliyordu */
export const SHIELD_DURATION = 8;
/** düşman ölümünde sarf düşme olasılığı (dron sürülerinde çok sık düşüyordu: 0,06 → 0,02) */
export const CONSUMABLE_DROP_CHANCE = 0.02;
/** iki sarf düşüşü arası en az süre (sn) */
export const CONSUMABLE_DROP_COOLDOWN = 15;
