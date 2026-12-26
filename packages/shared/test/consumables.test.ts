import { describe, expect, it } from 'vitest';
import {
  UPGRADES,
  UPGRADES_UNLOCK_MAP,
  buyUpgrade,
  consumableCaps,
  createProfile,
  effectiveCombatStats,
  upgradeCost,
  SHIELD_DURATION,
  CONSUMABLE_DROP_CHANCE,
  aircraftById,
} from '../src';

const base = aircraftById('tb2')!.stats;

describe('sarf kapasiteleri', () => {
  it('varsayılan: kalkan 0', () => {
    expect(consumableCaps()).toEqual({ shield: 0 });
    expect(consumableCaps({})).toEqual({ shield: 0 });
  });
  it('seviyeyle artar ve sınırda kalır', () => {
    expect(consumableCaps({ shield: 2 })).toEqual({ shield: 2 });
    expect(consumableCaps({ shield: 99 })).toEqual({ shield: 3 });
    expect(consumableCaps({ shield: -4 })).toEqual({ shield: 0 });
  });
  it('maliyetler', () => {
    const costs = (k: Parameters<typeof upgradeCost>[0]) => UPGRADES.find((u) => u.key === k)!.costs;
    expect(costs('shield')).toEqual([750, 1500, 3000]);
    expect(UPGRADES.find((u) => u.key === 'shield')!.category).toBe('consumable');
  });
  it('buyUpgrade ile açma ve kapasite artışı', () => {
    const p = createProfile('u1', 0);
    p.cleared.push(UPGRADES_UNLOCK_MAP); // geliştirmeler 1-3 temizlenince açılır
    p.oz = upgradeCost('shield', 0, 'tb2')! + upgradeCost('shield', 1, 'tb2')!;
    expect(buyUpgrade(p, 'tb2', 'shield')).toBe(true);
    expect(buyUpgrade(p, 'tb2', 'shield')).toBe(true);
    expect(buyUpgrade(p, 'tb2', 'shield')).toBe(false);
    expect(p.oz).toBe(0);
    expect(consumableCaps(p.upgrades.tb2)).toEqual({ shield: 2 });
  });
});

describe('uçak değerleri', () => {
  it('effectiveCombatStats yeni alanlar ve geriye uyum', () => {
    const plain = effectiveCombatStats(base);
    expect(plain.caps).toEqual({ shield: 0 });
    expect(plain.fireInterval).toBe(base.fireInterval);
    expect(plain.damageMul).toBe(1);
    expect(plain.munition).toBe('mam_c');
    expect(plain.hpMul).toBe(1);
    const up = effectiveCombatStats(base, { shield: 1 });
    expect(up.caps).toEqual({ shield: 1 });
  });
  it('sabitler', () => {
    expect(SHIELD_DURATION).toBe(5);
    expect(CONSUMABLE_DROP_CHANCE).toBe(0.02);
  });
});
