import { Constants } from '@babylonjs/core/Engines/constants';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { FresnelParameters } from '@babylonjs/core/Materials/fresnelParameters';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import { shieldAlpha, warnFrac, warnGlowScale } from '../ui/bossFx';
import type { FxTextures } from './textures';

/**
 * Boss uyarı işaretleri (havuzlu, kare başına tahsis yok): namlu ön ışıması (billboard ışıma), atılma/dalış yön oku
 * (zemine yatık şerit) ve evre geçişi kalkanı (yarı saydam, nabız atan küre). Yeni post-process yok.
 */

const GLOW_CAP = 8;
const ARROW_CAP = 2;
/** namlu ışıması en büyük boyutu (dünya birimi) */
const GLOW_MAX = 3.4;
/** yön okunun eni ve boyu */
const ARROW_W = 3.2;
const ARROW_L = 16;
const GLOW_COLOR = new Color3(1, 0.35, 0.6);
const ARROW_COLOR = new Color3(1, 0.5, 0.2);
const SHIELD_COLOR = new Color3(0.4, 0.85, 1);
/** kalkan toplam alfa tavanı (kenarda fresnel ile çarpılır, merkez ~saydam) */
const SHIELD_MAX_ALPHA = 0.55;

export type CueLookup = (uid: number) => { x: number; y: number; z: number; radius: number } | undefined;

interface GlowCue {
  mesh: Mesh;
  mat: StandardMaterial;
  on: boolean;
  t: number;
  dur: number;
  uid: number;
  /** boss konumuna göre sabit ofset (namlu); boss yoksa mutlak konum */
  ox: number;
  oy: number;
  oz: number;
  follow: boolean;
}

interface ArrowCue {
  mesh: Mesh;
  mat: StandardMaterial;
  on: boolean;
  t: number;
  dur: number;
  uid: number;
}

/** Aşağı (oyuncuya, -z) bakan şevron deseni; doku üstü = +z olduğundan şevronlar tuvalde aşağı bakar. */
function arrowTexture(scene: Scene): DynamicTexture {
  const t = new DynamicTexture('tx_boss_arrow', { width: 64, height: 128 }, scene, true);
  const ctx = t.getContext() as CanvasRenderingContext2D;
  ctx.clearRect(0, 0, 64, 128);
  ctx.fillStyle = 'rgba(255,90,40,0.14)';
  ctx.fillRect(0, 0, 64, 128);
  ctx.fillStyle = 'rgba(255,60,40,0.9)';
  ctx.fillRect(0, 0, 4, 128);
  ctx.fillRect(60, 0, 4, 128);
  ctx.strokeStyle = 'rgba(255,200,120,0.95)';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const y = 20 + i * 38;
    ctx.beginPath();
    ctx.moveTo(10, y);
    ctx.lineTo(32, y + 20);
    ctx.lineTo(54, y);
    ctx.stroke();
  }
  t.hasAlpha = true;
  t.update();
  t.wrapU = Texture.CLAMP_ADDRESSMODE;
  t.wrapV = Texture.CLAMP_ADDRESSMODE;
  return t;
}

function addMat(scene: Scene, name: string, tex: Texture, color: Color3): StandardMaterial {
  const m = new StandardMaterial(name, scene);
  m.diffuseTexture = tex;
  m.useAlphaFromDiffuseTexture = true;
  m.diffuseColor = Color3.Black();
  m.specularColor = Color3.Black();
  m.emissiveColor = color;
  m.disableLighting = true;
  m.backFaceCulling = false;
  m.fogEnabled = false;
  m.alphaMode = Constants.ALPHA_ADD;
  return m;
}

export class BossCues {
  private glows: GlowCue[] = [];
  private arrows: ArrowCue[] = [];
  private shieldMesh: Mesh;
  private shieldMat: StandardMaterial;
  private shieldSeen = false;

  constructor(scene: Scene, tx: FxTextures) {
    for (let i = 0; i < GLOW_CAP; i++) {
      const mesh = MeshBuilder.CreatePlane(`bossGlow${i}`, { size: 1 }, scene);
      mesh.billboardMode = TransformNode.BILLBOARDMODE_ALL;
      mesh.isPickable = false;
      mesh.isVisible = false;
      mesh.alphaIndex = 1100;
      const mat = addMat(scene, `bossGlowMat${i}`, tx.pickupGlow, GLOW_COLOR);
      mesh.material = mat;
      this.glows.push({ mesh, mat, on: false, t: 0, dur: 1, uid: 0, ox: 0, oy: 0, oz: 0, follow: false });
    }
    const atx = arrowTexture(scene);
    for (let i = 0; i < ARROW_CAP; i++) {
      const mesh = MeshBuilder.CreatePlane(`bossArrow${i}`, { size: 1 }, scene);
      mesh.rotation.x = Math.PI / 2;
      mesh.scaling.set(ARROW_W, ARROW_L, 1);
      mesh.isPickable = false;
      mesh.isVisible = false;
      mesh.alphaIndex = 1101;
      const mat = addMat(scene, `bossArrowMat${i}`, atx, ARROW_COLOR);
      mesh.material = mat;
      this.arrows.push({ mesh, mat, on: false, t: 0, dur: 1, uid: 0 });
    }
    this.shieldMesh = MeshBuilder.CreateSphere('bossShield', { diameter: 2, segments: 12 }, scene);
    this.shieldMesh.isPickable = false;
    this.shieldMesh.isVisible = false;
    this.shieldMesh.alphaIndex = 1102;
    this.shieldMat = new StandardMaterial('bossShieldMat', scene);
    this.shieldMat.diffuseColor = Color3.Black();
    this.shieldMat.specularColor = Color3.Black();
    this.shieldMat.emissiveColor = SHIELD_COLOR;
    this.shieldMat.disableLighting = true;
    this.shieldMat.backFaceCulling = true;
    this.shieldMat.fogEnabled = false;
    // balon: merkez saydam, kenar parlak (fresnel); düz ADD küre boss'u tamamen örtüyordu
    this.shieldMat.alphaMode = Constants.ALPHA_COMBINE;
    const edge = new FresnelParameters();
    edge.bias = 0.05;
    edge.power = 2.5;
    edge.leftColor = Color3.Black();
    edge.rightColor = Color3.White();
    this.shieldMat.opacityFresnelParameters = edge;
    const glow = new FresnelParameters();
    glow.bias = 0.1;
    glow.power = 2;
    glow.leftColor = SHIELD_COLOR.scale(0.25);
    glow.rightColor = SHIELD_COLOR;
    this.shieldMat.emissiveFresnelParameters = glow;
    this.shieldMesh.material = this.shieldMat;
  }

  /** Büyük saldırı ön ışıması: namlu konumunda `warn` sn boyunca büyür (boss varsa onunla birlikte taşınır). */
  weapon(uid: number, x: number, y: number, z: number, warn: number, boss?: { x: number; y: number; z: number }): void {
    const g = this.glows.find((c) => !c.on) ?? this.glows.reduce((a, c) => (c.t / c.dur > a.t / a.dur ? c : a));
    g.on = true;
    g.t = 0;
    g.dur = Math.max(0.2, warn);
    g.uid = uid;
    g.follow = !!boss;
    g.ox = boss ? x - boss.x : x;
    g.oy = boss ? y - boss.y : y;
    g.oz = boss ? z - boss.z : z;
    g.mesh.isVisible = true;
  }

  /** Atılma / dalış işareti: boss önünde oyuncuya doğru uzanan yön oku. */
  move(uid: number, warn: number): void {
    const a = this.arrows.find((c) => !c.on) ?? this.arrows[0]!;
    a.on = true;
    a.t = 0;
    a.dur = Math.max(0.3, warn);
    a.uid = uid;
    a.mesh.isVisible = true;
  }

  /** Kare başında çağrılır; `shield()` çağrılmayan karede kalkan gizlenir. */
  beginFrame(): void {
    this.shieldSeen = false;
  }

  /** Evre geçişi dokunulmazlığı: boss üstünde yarı saydam nabız atan kalkan. */
  shield(x: number, y: number, z: number, radius: number, time: number, remain: number, total: number): void {
    const a = shieldAlpha(time, remain, total);
    if (a <= 0) return;
    this.shieldSeen = true;
    this.shieldMesh.position.set(x, y + 0.3, z);
    const k = radius * (1.08 + 0.04 * Math.sin(time * 9));
    this.shieldMesh.scaling.setAll(k);
    this.shieldMat.alpha = Math.min(SHIELD_MAX_ALPHA, a);
    this.shieldMesh.isVisible = true;
  }

  endFrame(): void {
    if (!this.shieldSeen) this.shieldMesh.isVisible = false;
  }

  update(dt: number, time: number, lookup: CueLookup): void {
    for (const g of this.glows) {
      if (!g.on) continue;
      g.t += dt;
      const u = warnFrac(g.t, g.dur);
      if (g.t >= g.dur) {
        g.on = false;
        g.mesh.isVisible = false;
        continue;
      }
      const b = lookup(g.uid);
      if (g.follow && !b) {
        g.on = false;
        g.mesh.isVisible = false;
        continue;
      }
      if (b) g.mesh.position.set(b.x + g.ox, b.y + g.oy + 0.3, b.z + g.oz);
      else g.mesh.position.set(g.ox, g.oy + 0.3, g.oz);
      g.mesh.scaling.setAll(warnGlowScale(u, GLOW_MAX));
      // sona doğru hızlanan titreşim: saldırı anı yaklaştıkça göz çarpar
      g.mat.alpha = Math.min(1, 0.35 + 0.65 * u) * (0.8 + 0.2 * Math.sin(time * (10 + 26 * u)));
    }
    for (const a of this.arrows) {
      if (!a.on) continue;
      a.t += dt;
      const u = warnFrac(a.t, a.dur);
      const b = lookup(a.uid);
      if (a.t >= a.dur || !b) {
        a.on = false;
        a.mesh.isVisible = false;
        continue;
      }
      // şerit boss'un önünden (oyuncu tarafı, -z) başlar
      a.mesh.position.set(b.x, b.y - 0.4, b.z - b.radius * 0.6 - ARROW_L / 2);
      a.mat.alpha = (0.45 + 0.55 * u) * (0.75 + 0.25 * Math.sin(time * (12 + 24 * u)));
    }
  }

  clear(): void {
    for (const g of this.glows) {
      g.on = false;
      g.mesh.isVisible = false;
    }
    for (const a of this.arrows) {
      a.on = false;
      a.mesh.isVisible = false;
    }
    this.shieldMesh.isVisible = false;
  }
}
