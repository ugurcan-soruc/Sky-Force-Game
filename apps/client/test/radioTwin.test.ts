import { MAPS, enemyById, storyFor, type WorldEvent } from '@gokpence/shared';
import { describe, expect, it } from 'vitest';
import { RadioDirector } from '../src/game/radio';

/** boss ölümlerini sırayla verir; her ölümden sonra telsizde çıkan metinler */
function downLines(mapId: string): string[][] {
  const map = MAPS.find((m) => m.id === mapId)!;
  const twin = map.spawns.find((s) => enemyById(s.enemy).boss && s.count === 2)!;
  let out: string[] = [];
  const radio = new RadioDirector(storyFor(mapId)!, (l) => l && out.push(l.text));
  return [1, 2].map(() => {
    out = [];
    radio.onEvent({ type: 'kill', enemy: twin.enemy } as WorldEvent);
    for (let i = 0; i < 300; i++) radio.update(0.1);
    return out;
  });
}

describe('ikiz boss telsizi', () => {
  it('"ikisi de düştü" satırı ilk ölümde değil ikincisinde çalar', () => {
    for (const [id, last] of [['3-4', 'İki biçer de sustu'], ['3-7', 'İki yük helikopteri de düştü'], ['4-7', 'İki biçer de durdu']] as const) {
      const [first, second] = downLines(id);
      expect(first!.join(' '), id).not.toContain(last);
      expect(second!.join(' '), id).toContain(last);
    }
  });

  it('4-7: "Biri düştü" satırı ilk biçer düşünce çalar, yarı canda değil', () => {
    expect(downLines('4-7')[0]!.join(' ')).toContain('Biri düştü');
    expect(storyFor('4-7')!.radio.some((c) => c.on === 'bossHalf')).toBe(false);
  });
});
