import { ImageProcessingConfiguration } from '@babylonjs/core/Materials/imageProcessingConfiguration';
import { Color4 } from '@babylonjs/core/Maths/math.color';
import { describe, expect, it } from 'vitest';
import { GROUND_CHUNK_L } from '../src/render/groundLayout';
import { GROUND_FRAGMENT } from '../src/render/groundShader';
import { flattenVignette } from '../src/render/groundTextures';

/** Babylon vinyetinin pişirme dokusundaki (960 x 870) çarpanı; ny: -1 alt kenar, 1 üst kenar (imageProcessingFunctions ile aynı formül) */
function vignetteAt(ip: ImageProcessingConfiguration, ny: number): number {
  const u: Record<string, number[]> = {};
  const set = (n: string, ...v: number[]) => (u[n] = v);
  ip.bind({ setFloat: set, setFloat2: set, setFloat4: set, getEngine: () => ({ getRenderWidth: () => 960, getRenderHeight: () => 870 }) } as never);
  const [, sy, ox, oy] = u.vignetteSettings1!;
  const [r, , , pow] = u.vignetteSettings2!;
  const k = Math.pow(1 + ox! ** 2 + (ny * sy! + oy!) ** 2, pow!);
  return r! + (1 - r!) * k;
}

describe('zemin parçası ek yeri', () => {
  it('pişirmede vinyet parçanın iki ucunda aynıdır, sonra ekran vinyeti geri gelir', () => {
    const ip = new ImageProcessingConfiguration();
    ip.vignetteEnabled = true;
    ip.vignetteWeight = 3.1;
    ip.vignetteStretch = 0.45;
    ip.vignetteColor = new Color4(0.03, 0.03, 0.045, 0);
    // parça başı (z0) ve sonu (z0 + 40): doku 43,5 birim, altta 0,5 pay
    const lo = (0.5 / 43.5) * 2 - 1;
    const hi = (40.5 / 43.5) * 2 - 1;
    const before = vignetteAt(ip, lo);
    expect(vignetteAt(ip, hi) - before).toBeGreaterThan(0.04); // hatanın kendisi
    const restore = flattenVignette(ip);
    expect(vignetteAt(ip, lo)).toBeCloseTo(vignetteAt(ip, hi), 6);
    expect(vignetteAt(ip, 0)).toBeCloseTo(vignetteAt(ip, lo), 6);
    restore();
    expect(vignetteAt(ip, lo)).toBe(before);
  });

  it('yerel y ile tekrar eden desenler parça boyunu tam böler', () => {
    const src = GROUND_FRAGMENT.replace(/\/\/[^\n]*/g, '');
    // sin(... p.y * sabit ...): ham sabit yasak, YK'nin tam katı olmalı
    expect(src.match(/p\.y \* (?!\d+\.0 \/ GCL)\d/g)).toBeNull();
    for (const m of src.matchAll(/p\.y \* YK \* ([\d.]+)/g)) expect(Number(m[1]) % 1).toBe(0);
    for (const m of src.matchAll(/fract\(p\.y \/ ([\d.]+)/g)) expect((GROUND_CHUNK_L / Number(m[1])) % 1).toBeCloseTo(0, 6);
    for (const m of src.matchAll(/saltPlates\(.*?, ([\d.]+) \* GCL, kk\)/g)) expect((Number(m[1]) * GROUND_CHUNK_L) % 1).toBeCloseTo(0, 6);
  });

  it('kod satırı sonundaki GLSL yorumunda noktalı virgül yok (Babylon satırı oradan böler, derleme bozulur)', () => {
    expect(GROUND_FRAGMENT.match(/^[ \t]*[^\s/][^\n]*\/\/[^\n]*;/gm)).toBeNull();
  });
});
