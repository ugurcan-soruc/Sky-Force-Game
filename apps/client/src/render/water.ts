import { terrainIslands, terrainKeys, terrainVersion } from '@gokpence/shared';
import { Effect } from '@babylonjs/core/Materials/effect';
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import type { Color3 } from '@babylonjs/core/Maths/math.color';
import type { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import type { Scene } from '@babylonjs/core/scene';

/**
 * Stilize Ege denizi: kıyıya yaklaştıkça turkuaz, kıyıda köpük ve dalga çizgileri,
 * güneş parıltısı. Kıyı çizgisi `coastX` (shared/sim/terrain.ts) ile aynı formül.
 */

Effect.ShadersStore['gkWaterVertexShader'] = /* glsl */ `
precision highp float;
attribute vec3 position;
uniform mat4 world;
uniform mat4 viewProjection;
varying vec3 vPos;
void main() {
  vec4 wp = world * vec4(position, 1.0);
  vPos = wp.xyz;
  gl_Position = viewProjection * wp;
}`;

Effect.ShadersStore['gkWaterFragmentShader'] = /* glsl */ `
precision highp float;
varying vec3 vPos;
uniform float time;
uniform vec3 camPos;
uniform vec3 sunDir;
uniform vec3 fogColor;
uniform float fogDensity;

// harita bölüm profili (z, kayma) ve adalar (x, z, r) — shared/sim/terrain.ts ile aynı hesap
uniform vec2 prof[16];
uniform float profN;
uniform vec3 isl[8];
uniform float islN;
float coastShift(float z) {
  if (profN < 0.5) return 0.0;
  float s = prof[0].y;
  for (int i = 1; i < 16; i++) {
    if (float(i) >= profN) break;
    vec2 a = prof[i - 1];
    vec2 b = prof[i];
    if (z > a.x) {
      float t = clamp((z - a.x) / max(b.x - a.x, 0.001), 0.0, 1.0);
      s = mix(a.y, b.y, t * t * (3.0 - 2.0 * t));
    }
  }
  return s;
}
float coastX(float z) {
  return 1.5 + 2.8 * sin(z * 0.018) + 1.3 * sin(z * 0.047 + 1.3) + 0.6 * sin(z * 0.11 + 0.4) + coastShift(z);
}
float landDist(vec2 p) {
  float d = p.x - coastX(p.y);
  for (int i = 0; i < 8; i++) {
    if (float(i) >= islN) break;
    vec3 c = isl[i];
    float dz = (p.y - c.y) * 0.75;
    float a = atan(dz, p.x - c.x);
    float wob = 1.2 * sin(a * 3.0 + c.y) + 0.8 * sin(a * 5.0);
    d = max(d, c.z + wob - length(vec2(p.x - c.x, dz)));
  }
  return d;
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float waves(vec2 p) {
  float t = time;
  return noise(p * 0.4 + vec2(t * 0.12, t * 0.22)) * 0.65
       + noise(p * 1.15 - vec2(t * 0.28, t * 0.08)) * 0.35;
}

void main() {
  float d = -landDist(vPos.xz);      // kıyıya uzaklık (denizde pozitif)
  if (d < -0.6) discard;
  vec2 p = vPos.xz;
  float e = 0.12;
  float h = waves(p);
  float hx = waves(p + vec2(e, 0.0));
  float hz = waves(p + vec2(0.0, e));
  vec3 n = normalize(vec3(-(hx - h) / e * 0.35, 1.0, -(hz - h) / e * 0.35));

  vec3 deep = vec3(0.03, 0.22, 0.42);
  vec3 mid = vec3(0.05, 0.42, 0.62);
  vec3 shallow = vec3(0.16, 0.76, 0.78);
  float sh = 1.0 - smoothstep(0.0, 9.0, d);
  vec3 col = mix(deep, mid, smoothstep(30.0, 6.0, d));
  col = mix(col, shallow, sh * sh);
  col *= 0.9 + h * 0.25;

  vec3 V = normalize(camPos - vPos);
  vec3 L = normalize(-sunDir);
  float fres = pow(1.0 - max(dot(n, V), 0.0), 3.0);
  col = mix(col, vec3(0.72, 0.86, 0.95), fres * 0.45);
  float spec = pow(max(dot(reflect(-L, n), V), 0.0), 90.0);
  col += vec3(1.0, 0.95, 0.85) * spec * 1.6;

  // kıyı köpüğü + kıyıya koşan dalga çizgileri (mevcut h gürültüsünü yeniden kullan)
  float shore = smoothstep(1.1, 0.0, d) * (0.55 + 0.45 * h);
  float band = smoothstep(0.82, 0.98, sin(d * 2.1 - time * 1.7) * 0.5 + 0.5) * smoothstep(4.5, 0.6, d) * (0.4 + 0.6 * h);
  float caps = smoothstep(0.8, 0.92, h) * 0.35 * smoothstep(3.0, 10.0, d);
  float foam = clamp(shore + band * 0.8 + caps, 0.0, 1.0);
  col = mix(col, vec3(0.97, 0.99, 1.0), foam);

  float alpha = mix(0.5, 0.97, smoothstep(0.0, 6.0, d));
  alpha = max(alpha, foam);

  float dist = length(camPos - vPos);
  float fog = exp(-pow(dist * fogDensity, 2.0));
  col = mix(fogColor, col, fog);
  gl_FragColor = vec4(col, alpha);
}`;

export class Water {
  readonly mesh: Mesh;
  private mat: ShaderMaterial;

  constructor(scene: Scene, sunDir: Vector3) {
    this.mesh = MeshBuilder.CreateGround('water', { width: 110, height: 180, subdivisions: 1 }, scene);
    this.mesh.isPickable = false;
    this.mat = new ShaderMaterial('waterMat', scene, { vertex: 'gkWater', fragment: 'gkWater' }, {
      attributes: ['position'],
      uniforms: ['world', 'viewProjection', 'time', 'camPos', 'sunDir', 'fogColor', 'fogDensity', 'prof', 'profN', 'isl', 'islN'],
      needAlphaBlending: true,
    });
    this.mat.backFaceCulling = false;
    this.mat.setVector3('sunDir', sunDir);
    this.mesh.material = this.mat;
    this.mesh.alphaIndex = 1;
  }

  private terrainVer = -1;

  update(anchorZ: number, time: number, camPos: Vector3, fogColor: Color3, fogDensity: number): void {
    if (this.terrainVer !== terrainVersion()) {
      this.terrainVer = terrainVersion();
      const keys = terrainKeys().slice(0, 16);
      const isl = terrainIslands().slice(0, 8);
      const prof: number[] = [];
      for (let i = 0; i < 16; i++) prof.push(keys[i]?.z ?? 0, keys[i]?.shift ?? 0);
      const il: number[] = [];
      for (let i = 0; i < 8; i++) il.push(isl[i]?.x ?? 0, isl[i]?.z ?? 0, isl[i]?.r ?? 0);
      this.mat.setArray2('prof', prof);
      this.mat.setFloat('profN', keys.length);
      this.mat.setArray3('isl', il);
      this.mat.setFloat('islN', isl.length);
    }
    this.mesh.position.z = anchorZ + 60;
    this.mat.setFloat('time', time);
    this.mat.setVector3('camPos', camPos);
    this.mat.setColor3('fogColor', fogColor);
    this.mat.setFloat('fogDensity', fogDensity);
  }
}
