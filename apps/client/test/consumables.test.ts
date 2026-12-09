import { describe, expect, it } from 'vitest';
import { shieldAlpha } from '../src/render/consumables';

describe('kalkan görünürlüğü', () => {
  it('süre bitince 0, normalde 1, son saniyede yanıp söner', () => {
    expect(shieldAlpha(0, 1)).toBe(0);
    expect(shieldAlpha(3, 1)).toBe(1);
    const vals = new Set<number>();
    for (let i = 0; i < 40; i++) vals.add(shieldAlpha(0.5, i * 0.05));
    expect(vals.has(0.25) && vals.has(1)).toBe(true);
  });
});
