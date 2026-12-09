/** Sarf malzemeleri: sim (world.ts) tarafından kullanılan sabit parametreler. */
export type ConsumableKind = 'shield';

export const CONSUMABLE_KINDS: readonly ConsumableKind[] = ['shield'];

export const CONSUMABLE_NAMES: Record<ConsumableKind, string> = {
  shield: 'Kalkan',
};

/** kalkan süresi (sn) */
export const SHIELD_DURATION = 4;
/** düşman ölümünde sarf düşme olasılığı */
export const CONSUMABLE_DROP_CHANCE = 0.06;
