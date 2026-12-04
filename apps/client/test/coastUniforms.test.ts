import { coastX, resolveTerrainProfile } from '@gokpence/shared';
import { describe, expect, it } from 'vitest';
import { GROUND_CHUNK_L } from '../src/render/groundLayout';
import { groundUniforms } from '../src/render/groundShader';

/** groundShader.ts'teki GLSL coastX'in TS karşılığı (uniform'lar groundUniforms'tan); yerel y = z - z0 */
function shaderCoast(y: number, u: ReturnType<typeof groundUniforms>): number {
  const k = u.uCoast.z;
  const t = (a: { x: number; y: number }, f: number) => a.x * Math.cos(f * k * y) + a.y * Math.sin(f * k * y);
  return 1.5 + u.uCoast.x + u.uCoast.y * (2.8 * t(u.uC0, 0.018) + 1.3 * t(u.uC1, 0.047) + 0.6 * t(u.uC2, 0.11));
}

describe('zemin shader kıyı uniform\'ları', () => {
  const profiles = [
    undefined,
    { offset: 3.4, amp: 1.25, freq: 0.8, phase: 700 },
    { offset: 2.5, amp: 1, freq: 1.5, phase: 300 },
    { offset: 6, amp: 0.9, freq: 1, phase: 1800 },
  ];
  it('GLSL formülü TS coastX ile aynı kıyıyı verir (her parça indeksi)', () => {
    for (const c of profiles) {
      const p = resolveTerrainProfile(c);
      for (const index of [0, 1, 7, 55, 140]) {
        const u = groundUniforms({ index } as never, p);
        const z0 = index * GROUND_CHUNK_L;
        for (let y = -4; y <= GROUND_CHUNK_L + 4; y += 1.7) {
          expect(shaderCoast(y, u)).toBeCloseTo(coastX(z0 + y, p), 9);
        }
      }
    }
  });
});
