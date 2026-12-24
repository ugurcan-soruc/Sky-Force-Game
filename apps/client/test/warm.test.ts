import { describe, expect, it } from 'vitest';
import enemiesJson from '../../../data/enemies.json';
import map11 from '../../../data/maps/1-1.json';
import { WARM_MAX, WARM_WINDOW_AIR, WARM_WINDOW_SLOW, warmCounts, warmOrder } from '../src/render/warm';

const layerOf = new Map((enemiesJson as { id: string; layer: string }[]).map((d) => [d.id, d.layer]));
const windowOf = (id: string): number => (layerOf.get(id) === 'air' ? WARM_WINDOW_AIR : WARM_WINDOW_SLOW);

describe('warmCounts (düşman ön ısıtma)', () => {
  it('at yoksa tür başına en büyük grup kadar kopya', () => {
    const need = warmCounts([
      { enemy: 'swarm_drone', count: 4 },
      { enemy: 'swarm_drone', count: 8 },
      { enemy: 'jet', count: 2 },
    ]);
    expect(need.get('swarm_drone')).toBe(8);
    expect(need.get('jet')).toBe(2);
  });

  it('üst sınır WARM_MAX; sayı en az 1', () => {
    const need = warmCounts([
      { enemy: 'a', count: 40 },
      { enemy: 'b', count: 0 },
    ]);
    expect(need.get('a')).toBe(WARM_MAX);
    expect(need.get('b')).toBe(1);
  });

  it('başka yoldan geçen türler en az 1 kopya alır', () => {
    const need = warmCounts([{ enemy: 'jet', count: 3 }], ['jet', 'escort']);
    expect(need.get('escort')).toBe(1);
    expect(need.get('jet')).toBe(3);
  });

  it('pencere içindeki gruplar toplanır, dışındakiler toplanmaz', () => {
    const w = () => 40;
    const a = warmCounts([{ enemy: 'x', count: 3, at: 0 }, { enemy: 'x', count: 4, at: 39 }], [], w);
    expect(a.get('x')).toBe(7);
    const b = warmCounts([{ enemy: 'x', count: 3, at: 0 }, { enemy: 'x', count: 4, at: 40 }], [], w);
    expect(b.get('x')).toBe(4);
  });

  it('warmOrder: ilk doğan tür önce', () => {
    const sp = [{ enemy: 'b', count: 1, at: 50 }, { enemy: 'a', count: 1, at: 10 }];
    expect(warmOrder(sp, ['b', 'c', 'a'])).toEqual(['a', 'b', 'c']);
  });

  it('1-1: swarm_drone ve gunboat eşzamanlı tepe kadar ısınır', () => {
    const need = warmCounts(map11.spawns as { enemy: string; count: number; at: number }[], [], windowOf);
    // swarm: 39(3)+43(3)+54(4)+58(4) pencere 40 içinde = 14; gunboat (deniz, pencere 82): 109+125+134 = 3
    expect(need.get('swarm_drone')).toBeGreaterThanOrEqual(14);
    expect(need.get('gunboat')).toBeGreaterThanOrEqual(3);
    expect(need.get('swarm_drone')).toBeLessThanOrEqual(WARM_MAX);
  });
});
