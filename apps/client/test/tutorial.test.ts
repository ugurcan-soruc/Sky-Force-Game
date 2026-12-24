import { AIRCRAFT, type PickupKind } from '@gokpence/shared';
import { describe, expect, it } from 'vitest';
import { abilityIntro, abilityReady, basicCards, pickupCard, shieldCard, tierCard } from '../src/game/tutorial';

const all = (cards: { text: string; keys?: string[] }[]) => cards.map((c) => `${c.text} ${(c.keys ?? []).join(' ')}`).join(' ');

describe('eğitim kartları', () => {
  it('kumanda anlatımı cihaza göre değişir: telefonda klavye, bilgisayarda parmak geçmez', () => {
    const touch = all([...basicCards('touch', null), shieldCard('touch'), abilityReady('touch', 'X')]);
    const desk = all([...basicCards('desktop', null), shieldCard('desktop'), abilityReady('desktop', 'X')]);
    expect(touch).not.toMatch(/WASD|BOŞLUK|Boşluk|tuş|fare/i);
    expect(touch).toMatch(/Parmağını/);
    expect(desk).not.toMatch(/parmağ|dokun/i);
    expect(desk).toMatch(/WASD/);
    expect(desk).toMatch(/BOŞLUK/);
  });

  it('her uçağın yeteneği için ne zaman kullanılacağını söyleyen özel anlatım var', () => {
    const texts = AIRCRAFT.map((a) => abilityIntro('touch', a.ability.id, a.ability.name, a.ability.desc).text);
    expect(new Set(texts).size).toBe(AIRCRAFT.length);
    for (const [i, a] of AIRCRAFT.entries()) expect(texts[i], a.id).not.toContain(`${a.ability.desc}.`);
  });

  it('her güçlendirme anlatılır; uyarı kartı yalnız Zor ve Kâbus içindir', () => {
    const kinds: PickupKind[] = ['weapon', 'overdrive', 'heal', 'power', 'pierce', 'magnet', 'shield'];
    for (const k of kinds) expect(pickupCard(k, null).text.length).toBeGreaterThan(20);
    expect(tierCard('normal')).toBeNull();
    expect(tierCard('hard')?.title).toBe('ZOR');
    expect(tierCard('nightmare')?.title).toBe('KÂBUS');
  });
});
