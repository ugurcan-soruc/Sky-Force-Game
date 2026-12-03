import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import type { Scene } from '@babylonjs/core/scene';

/** Kodla üretilen yardımcı dokular (partikül, gölge, bulut). Görsel assetler GLB/PNG olarak ayrıca gelir. */

type Stop = [offset: number, color: string];

export function radialTexture(scene: Scene, name: string, stops: Stop[], size = 128): Texture {
  const t = new DynamicTexture(name, { width: size, height: size }, scene, true);
  const ctx = t.getContext() as CanvasRenderingContext2D;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, c] of stops) g.addColorStop(o, c);
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  t.hasAlpha = true;
  t.update();
  t.wrapU = Texture.CLAMP_ADDRESSMODE;
  t.wrapV = Texture.CLAMP_ADDRESSMODE;
  return t;
}

/** Yumuşak, düzensiz bulut/duman lekesi */
export function puffTexture(scene: Scene, name: string, seed: number, size = 256): Texture {
  const t = new DynamicTexture(name, { width: size, height: size }, scene, true);
  const ctx = t.getContext() as CanvasRenderingContext2D;
  ctx.clearRect(0, 0, size, size);
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 26; i++) {
    const a = rnd() * Math.PI * 2;
    const d = rnd() * size * 0.22;
    const x = size / 2 + Math.cos(a) * d;
    const y = size / 2 + Math.sin(a) * d * 0.7;
    const r = size * (0.12 + rnd() * 0.16);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  t.hasAlpha = true;
  t.update();
  return t;
}

export interface FxTextures {
  flare: Texture;
  fire: Texture;
  smoke: Texture;
  spark: Texture;
  blob: Texture;
  ring: Texture;
}

export function createFxTextures(scene: Scene): FxTextures {
  return {
    flare: radialTexture(scene, 'tx_flare', [
      [0, 'rgba(255,255,255,1)'],
      [0.25, 'rgba(255,240,200,0.9)'],
      [1, 'rgba(255,200,120,0)'],
    ]),
    fire: radialTexture(scene, 'tx_fire', [
      [0, 'rgba(255,250,220,1)'],
      [0.3, 'rgba(255,170,60,0.9)'],
      [0.65, 'rgba(200,60,20,0.45)'],
      [1, 'rgba(80,20,10,0)'],
    ]),
    smoke: puffTexture(scene, 'tx_smoke', 7, 128),
    spark: radialTexture(scene, 'tx_spark', [
      [0, 'rgba(255,255,255,1)'],
      [0.4, 'rgba(255,220,120,0.8)'],
      [1, 'rgba(255,160,40,0)'],
    ], 64),
    blob: radialTexture(scene, 'tx_blob', [
      [0, 'rgba(0,0,0,0.55)'],
      [0.55, 'rgba(0,0,0,0.3)'],
      [1, 'rgba(0,0,0,0)'],
    ]),
    ring: radialTexture(scene, 'tx_ring', [
      [0, 'rgba(255,255,255,0)'],
      [0.72, 'rgba(255,255,255,0)'],
      [0.86, 'rgba(255,230,190,0.9)'],
      [1, 'rgba(255,255,255,0)'],
    ]),
  };
}
