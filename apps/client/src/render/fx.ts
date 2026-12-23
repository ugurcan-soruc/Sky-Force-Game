import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import { Constants } from '@babylonjs/core/Engines/constants';
import { PointLight } from '@babylonjs/core/Lights/pointLight';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { ParticleSystem } from '@babylonjs/core/Particles/particleSystem';
import type { Scene } from '@babylonjs/core/scene';
import { ENEMY_BULLET_LIFE, type AbilityMunition, type Bullet } from '@gokpence/shared';
import { buildMergedGlb } from './models';
import { DEFAULT_PALETTE, hexToRgb, shotHalo, type RGB } from './palette';
import { BAKE_LAYER } from './terrain';
import { radialTexture, type FxTextures } from './textures';

/** Mermiler (thin instance), patlamalar, kıvılcımlar, şok halkası, anlık ışık. */

function colorMesh(m: Mesh, r: number, g: number, b: number): Mesh {
  const n = m.getTotalVertices();
  const cols = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    cols[i * 4] = r;
    cols[i * 4 + 1] = g;
    cols[i * 4 + 2] = b;
    cols[i * 4 + 3] = 1;
  }
  m.setVerticesData(VertexBuffer.ColorKind, cols);
  return m;
}

/**
 * Oyuncu roket/füze konturu: yeşil, ekranda sabit piksel kalınlıkta. Dünya birimi kalınlık her karede kameradan
 * hesaplanır (renderer → PlayerBullets.setOutlineWidth); buradaki değer yalnız ilk kare içindir.
 * Thin instance ağında tek ek çizim çağrısı (OutlineRenderer THIN_INSTANCES destekler).
 */
const PLAYER_SHOT_OUTLINE_COLOR = new Color3(0.25, 1, 0.4);
const PLAYER_SHOT_OUTLINE_W0 = 0.12;

/** yetenek mühimmatı konturu: koyu; beyaz tuz üstünde açık gri gövde kontursuz kayboluyordu */
const ABIL_OUTLINE_COLOR = new Color3(0.05, 0.06, 0.09);

function outlineShot(m: Mesh, color = PLAYER_SHOT_OUTLINE_COLOR): void {
  m.outlineColor = color;
  m.outlineWidth = PLAYER_SHOT_OUTLINE_W0;
  m.renderOutline = true;
}

function buildRocketMesh(scene: Scene): Mesh {
  const parts: Mesh[] = [];
  const body = MeshBuilder.CreateCylinder('rBody', { diameter: 0.16, height: 0.9, tessellation: 8 }, scene);
  body.rotation.x = Math.PI / 2;
  body.bakeCurrentTransformIntoVertices();
  parts.push(colorMesh(body, 0.92, 0.94, 0.97));

  const nose = MeshBuilder.CreateCylinder('rNose', { diameterTop: 0, diameterBottom: 0.16, height: 0.34, tessellation: 8 }, scene);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 0.62;
  nose.bakeCurrentTransformIntoVertices();
  parts.push(colorMesh(nose, 0.22, 0.26, 0.32));

  const finH = MeshBuilder.CreateBox('rFinH', { width: 0.34, height: 0.04, depth: 0.22 }, scene);
  finH.position.z = -0.35;
  finH.bakeCurrentTransformIntoVertices();
  parts.push(colorMesh(finH, 0.22, 0.26, 0.32));

  const finV = MeshBuilder.CreateBox('rFinV', { width: 0.04, height: 0.34, depth: 0.22 }, scene);
  finV.position.z = -0.35;
  finV.bakeCurrentTransformIntoVertices();
  parts.push(colorMesh(finV, 0.22, 0.26, 0.32));

  const flame = MeshBuilder.CreateCylinder('rFlame', { diameterTop: 0.16, diameterBottom: 0, height: 0.55, tessellation: 8 }, scene);
  flame.rotation.x = Math.PI / 2;
  flame.position.z = -0.72;
  flame.bakeCurrentTransformIntoVertices();
  parts.push(colorMesh(flame, 1, 0.62, 0.15));

  const merged = Mesh.MergeMeshes(parts, true, true)!;
  merged.name = 'pRocket';
  const mat = new StandardMaterial('pRocketMat', scene);
  mat.diffuseColor = Color3.White();
  mat.emissiveColor = new Color3(0.55, 0.48, 0.38);
  mat.disableLighting = true;
  merged.material = mat;
  outlineShot(merged);
  return merged;
}

/** Güçlendirilmiş mermi: roketi saran kalın, toplamalı kırmızı ışıma (+z'ye bakar, boy 1,5); tek ek çizim çağrısı */
function buildPowerGlowMesh(scene: Scene): Mesh {
  const m = MeshBuilder.CreateCylinder('pPowerGlow', { diameterTop: 0.3, diameterBottom: 0.46, height: 1.5, tessellation: 8 }, scene);
  m.rotation.x = Math.PI / 2;
  m.position.z = -0.1;
  m.bakeCurrentTransformIntoVertices();
  const mat = new StandardMaterial('pPowerGlowMat', scene);
  mat.diffuseColor = Color3.Black();
  mat.specularColor = Color3.Black();
  mat.emissiveColor = new Color3(1, 0.22, 0.18);
  mat.disableLighting = true;
  mat.backFaceCulling = false;
  mat.alpha = 0.6;
  mat.alphaMode = Constants.ALPHA_ADD;
  m.material = mat;
  return m;
}

/** Kanat topu mermisi: küçük, ince, soluk mavi-gri kurşun (ana mermiden ayırt edilsin). +z'ye bakar, boy ~0.42. */
function buildWingGunMesh(scene: Scene): Mesh {
  const body = MeshBuilder.CreateCylinder('wgBody', { diameter: 0.05, height: 0.42, tessellation: 6 }, scene);
  body.rotation.x = Math.PI / 2;
  body.bakeCurrentTransformIntoVertices();
  const merged = colorMesh(body, 0.62, 0.7, 0.8);
  merged.name = 'pWingGun';
  const mat = new StandardMaterial('pWingGunMat', scene);
  mat.diffuseColor = Color3.White();
  mat.emissiveColor = new Color3(0.3, 0.34, 0.4);
  mat.disableLighting = true;
  mat.alpha = 0.75;
  merged.material = mat;
  return merged;
}

/**
 * Süzülme bombası (MAM-L/C/T): motorsuz, lazer güdümlü. Gri gövde, pembe-mor arayıcı burun, ortada 4 dar kanat
 * (artı biçimli), kuyrukta küçük kanatçıklar. Alev YOK. +z'ye bakar, boy ~0.95.
 */
function buildGlideMesh(scene: Scene): Mesh {
  const parts: Mesh[] = [];
  const body = MeshBuilder.CreateCylinder('gBody', { diameter: 0.24, height: 0.8, tessellation: 8 }, scene);
  body.rotation.x = Math.PI / 2;
  body.position.z = -0.05;
  body.bakeCurrentTransformIntoVertices();
  parts.push(colorMesh(body, 0.66, 0.69, 0.73));

  const seeker = MeshBuilder.CreateCylinder('gSeeker', { diameterTop: 0.06, diameterBottom: 0.24, height: 0.3, tessellation: 8 }, scene);
  seeker.rotation.x = Math.PI / 2;
  seeker.position.z = 0.5;
  seeker.bakeCurrentTransformIntoVertices();
  parts.push(colorMesh(seeker, 0.82, 0.38, 0.72));

  const tailCone = MeshBuilder.CreateCylinder('gTail', { diameterTop: 0.24, diameterBottom: 0.12, height: 0.18, tessellation: 8 }, scene);
  tailCone.rotation.x = Math.PI / 2;
  tailCone.position.z = -0.54;
  tailCone.bakeCurrentTransformIntoVertices();
  parts.push(colorMesh(tailCone, 0.5, 0.53, 0.57));

  // ortada 4 dar kanat (artı)
  const wingH = MeshBuilder.CreateBox('gWingH', { width: 0.4, height: 0.025, depth: 0.1 }, scene);
  wingH.position.z = 0.08;
  wingH.bakeCurrentTransformIntoVertices();
  parts.push(colorMesh(wingH, 0.5, 0.53, 0.58));
  const wingV = MeshBuilder.CreateBox('gWingV', { width: 0.025, height: 0.4, depth: 0.1 }, scene);
  wingV.position.z = 0.08;
  wingV.bakeCurrentTransformIntoVertices();
  parts.push(colorMesh(wingV, 0.5, 0.53, 0.58));

  // kuyruk kanatçıkları
  const tailH = MeshBuilder.CreateBox('gTailH', { width: 0.36, height: 0.022, depth: 0.14 }, scene);
  tailH.position.z = -0.52;
  tailH.bakeCurrentTransformIntoVertices();
  parts.push(colorMesh(tailH, 0.36, 0.39, 0.44));
  const tailV = MeshBuilder.CreateBox('gTailV', { width: 0.022, height: 0.36, depth: 0.14 }, scene);
  tailV.position.z = -0.52;
  tailV.bakeCurrentTransformIntoVertices();
  parts.push(colorMesh(tailV, 0.36, 0.39, 0.44));

  const merged = Mesh.MergeMeshes(parts, true, true)!;
  merged.name = 'pGlide';
  const mat = new StandardMaterial('pGlideMat', scene);
  mat.diffuseColor = Color3.White();
  mat.emissiveColor = new Color3(0.55, 0.5, 0.45);
  mat.disableLighting = true;
  merged.material = mat;
  outlineShot(merged);
  return merged;
}

// ---- düşman mermi ağları (hepsi +z yönüne bakar; köşe renkli, tek parça)

type Rgb = readonly [number, number, number];

/** z ekseninde uzanan silindir/koni: top = +z ucu çapı, bottom = -z ucu çapı; zc = orta nokta */
function axial(scene: Scene, dTop: number, dBottom: number, h: number, zc: number, tess = 8): Mesh {
  const m = MeshBuilder.CreateCylinder('eb', { diameterTop: dTop, diameterBottom: dBottom, height: h, tessellation: tess }, scene);
  m.rotation.x = Math.PI / 2;
  m.position.z = zc;
  m.bakeCurrentTransformIntoVertices();
  return m;
}

/** Düşman mermisi malzemesi: ışıksız, köşe rengi × emissive; sis kapalı (tehlike uzaktan da okunur). */
function enemyShotMat(scene: Scene, name: string, level: number): StandardMaterial {
  const mat = new StandardMaterial(name, scene);
  mat.diffuseColor = Color3.Black();
  mat.specularColor = Color3.Black();
  mat.emissiveColor = new Color3(level, level, level);
  mat.disableLighting = true;
  mat.fogEnabled = false;
  return mat;
}

/**
 * Düşman mermi paleti: sarı-beyaz sıcak çekirdek + bölüm rengine kayan kırmızı-turuncu hale (palette.ts `shotHalo`) +
 * hale renginde ince dış çizgi (OutlineRenderer, ekranda sabit piksel; bkz. EnemyBullets.setOutlineWidth).
 */
const HOT: Rgb = [2.4, 2.1, 1.3];
const HOT_WHITE: Rgb = [2.3, 2.2, 1.9];
const BODY: Rgb = [0.95, 0.95, 1.0];

/** nabız: ~3 Hz, emissive ±%16 (tek materyal; mermi başına maliyet yok) */
const PULSE_HZ = 3;
const PULSE_AMP = 0.16;
const shotMats: StandardMaterial[] = [];

/** Bölüm rengiyle yeniden boyanabilen mermi ağı: köşe rengi = sabit + hale ağırlığı x hale rengi */
interface Recolor {
  mesh: Mesh;
  fixed: Float32Array;
  weight: Float32Array;
  cols: Float32Array;
}
const recolors: Recolor[] = [];

/** Parça listesi: her parça sabit renk + hale ağırlığı alır; isteğe bağlı z boyunca arka -> ön geçiş (iz/alev konileri). */
class ShotParts {
  readonly meshes: Mesh[] = [];
  private fixed: number[] = [];
  private weight: number[] = [];

  /** tek renk: fixed + w x hale */
  add(m: Mesh, fixed: Rgb, w = 0): Mesh {
    return this.grad(m, fixed, w, fixed, w);
  }

  /** z boyunca arka -> ön geçiş */
  grad(m: Mesh, backFixed: Rgb, backW: number, frontFixed: Rgb, frontW: number): Mesh {
    const pos = m.getVerticesData(VertexBuffer.PositionKind)!;
    const n = pos.length / 3;
    let zMin = Infinity;
    let zMax = -Infinity;
    for (let i = 0; i < n; i++) {
      const z = pos[i * 3 + 2]!;
      if (z < zMin) zMin = z;
      if (z > zMax) zMax = z;
    }
    const span = Math.max(1e-4, zMax - zMin);
    for (let i = 0; i < n; i++) {
      const k = (pos[i * 3 + 2]! - zMin) / span;
      for (let c = 0; c < 3; c++) this.fixed.push(backFixed[c]! + (frontFixed[c]! - backFixed[c]!) * k);
      this.weight.push(backW + (frontW - backW) * k);
    }
    this.meshes.push(m);
    return m;
  }

  /** birleştirir; köşe sırası parça sırasıdır (MergeMeshes sıra korur) */
  finish(name: string, scene: Scene, level: number): Mesh {
    const merged = Mesh.MergeMeshes(this.meshes, true, true)!;
    merged.name = name;
    const mat = enemyShotMat(scene, `${name}Mat`, level);
    merged.material = mat;
    shotMats.push(mat);
    const n = merged.getTotalVertices();
    if (n * 3 === this.fixed.length) {
      const r: Recolor = { mesh: merged, fixed: Float32Array.from(this.fixed), weight: Float32Array.from(this.weight), cols: new Float32Array(n * 4) };
      recolors.push(r);
      paintShot(r, shotHaloNow);
    }
    return merged;
  }
}

/** güncel hale rengi (yeni kurulan ağlar da bunu alır) */
let shotHaloNow: Rgb = shotHalo(hexToRgb(DEFAULT_PALETTE.vein));

function paintShot(r: Recolor, halo: Rgb): void {
  const n = r.weight.length;
  for (let i = 0; i < n; i++) {
    const w = r.weight[i]!;
    r.cols[i * 4] = r.fixed[i * 3]! + w * halo[0];
    r.cols[i * 4 + 1] = r.fixed[i * 3 + 1]! + w * halo[1];
    r.cols[i * 4 + 2] = r.fixed[i * 3 + 2]! + w * halo[2];
    r.cols[i * 4 + 3] = 1;
  }
  r.mesh.setVerticesData(VertexBuffer.ColorKind, r.cols, true);
}

/** Makineli top izli mermisi (burst): uzun form, sarı-beyaz çekirdek (çap 0.2, boy ~1.7) + hale kılıf + kısa iz. */
function buildTracerMesh(scene: Scene): Mesh {
  const p = new ShotParts();
  p.add(axial(scene, 0, 0.2, 0.3, 0.78), HOT);
  p.add(axial(scene, 0.2, 0.2, 0.9, 0.18), HOT_WHITE);
  p.add(axial(scene, 0.34, 0.34, 1.05, 0.18, 10), [0, 0, 0], 1);
  p.grad(axial(scene, 0.34, 0, 1.1, -0.9), [0, 0, 0], 0.45, [0.9, 0.6, 0.3], 0.75);
  return p.finish('eTracer', scene, 1);
}

/** Top mermisi (aimed/fan): yuvarlak küre — sarı-beyaz çekirdek (çap 0.46) + hale küre kabuğu (0.72) + yatık halka. */
function buildShellMesh(scene: Scene): Mesh {
  const p = new ShotParts();
  const core = MeshBuilder.CreateSphere('eShellCore', { diameter: 0.46, segments: 8 }, scene);
  p.add(core, HOT_WHITE);
  const shell = MeshBuilder.CreateSphere('eShellHalo', { diameter: 0.72, segments: 8 }, scene);
  p.add(shell, [0.1, 0.03, 0], 0.78);
  const ring = MeshBuilder.CreateTorus('eShellRing', { diameter: 0.9, thickness: 0.09, tessellation: 18 }, scene);
  p.add(ring, [0.2, 0.08, 0], 1);
  return p.finish('eShell', scene, 1);
}

/** düşman füzesi (jet/helikopter/roketatar) görsel ölçeği: gövde, kuyruk lambası ve iz eni birlikte küçülür (çarpışma yarıçapı sim'de, değişmez) */
const ENEMY_MISSILE_SCALE = 0.85;

/** Jet/helikopter füzesi: açık gövde, sarı-beyaz burun + hale bant, kanatçık, hale-beyaz alev, hale zemin diski (boy ~1.6). */
function buildEnemyMissileMesh(scene: Scene): Mesh {
  const p = new ShotParts();
  p.add(axial(scene, 0.22, 0.22, 0.8, 0, 8), BODY);
  p.add(axial(scene, 0, 0.22, 0.3, 0.55, 8), HOT);
  p.add(axial(scene, 0.25, 0.25, 0.1, 0.3, 8), [0.1, 0.02, 0], 1);
  const finH = MeshBuilder.CreateBox('eFinH', { width: 0.6, height: 0.05, depth: 0.3 }, scene);
  finH.position.z = -0.3;
  finH.bakeCurrentTransformIntoVertices();
  p.add(finH, [0.1, 0.05, 0.04], 0.7);
  const finV = MeshBuilder.CreateBox('eFinV', { width: 0.05, height: 0.6, depth: 0.3 }, scene);
  finV.position.z = -0.3;
  finV.bakeCurrentTransformIntoVertices();
  p.add(finV, [0.1, 0.05, 0.04], 0.7);
  p.grad(axial(scene, 0.22, 0, 0.7, -0.75, 8), [0, 0, 0], 0.7, [2.2, 1.6, 0.9], 0.3);
  const merged = p.finish('eMissile', scene, 0.95);
  merged.scaling.setAll(ENEMY_MISSILE_SCALE);
  merged.bakeCurrentTransformIntoVertices();
  return merged;
}

/** Halka/spiral mermisi (flak): küçük yuvarlak küre + iki dik hale halkası (dönüşüyle titreşir) + zemin halesi. */
function buildFlakMesh(scene: Scene): Mesh {
  const p = new ShotParts();
  p.add(MeshBuilder.CreateSphere('eFlakCore', { diameter: 0.38, segments: 8 }, scene), HOT_WHITE);
  p.add(MeshBuilder.CreateSphere('eFlakHalo', { diameter: 0.58, segments: 8 }, scene), [0.1, 0.03, 0], 0.8);
  p.add(MeshBuilder.CreateTorus('eFlakRingA', { diameter: 0.78, thickness: 0.1, tessellation: 16 }, scene), [0.2, 0.08, 0], 1);
  const ringB = MeshBuilder.CreateTorus('eFlakRingB', { diameter: 0.78, thickness: 0.1, tessellation: 16 }, scene);
  ringB.rotation.x = Math.PI / 2;
  ringB.bakeCurrentTransformIntoVertices();
  p.add(ringB, [0.2, 0.08, 0], 1);
  return p.finish('eFlak', scene, 1);
}

/** Güdümlü füzenin kuyruk lambası: yanıp sönen beyaz-kırmızı küre (kuyruk ucunda, mermi yönüyle döner). */
function buildMissileLampMesh(scene: Scene): Mesh {
  const m = MeshBuilder.CreateSphere('eLamp', { diameter: 0.42 * ENEMY_MISSILE_SCALE, segments: 6 }, scene);
  m.position.z = -1.0 * ENEMY_MISSILE_SCALE;
  m.position.y = 0.12 * ENEMY_MISSILE_SCALE;
  m.bakeCurrentTransformIntoVertices();
  const p = new ShotParts();
  p.add(m, [1.0, 0.75, 0.6], 0.5);
  const merged = p.finish('eLampMesh', scene, 1);
  // kendi nabzı var: ortak nabız listesinden çıkar
  const mat = merged.material as StandardMaterial;
  const i = shotMats.indexOf(mat);
  if (i >= 0) shotMats.splice(i, 1);
  return merged;
}

/** Yelpaze (fan) plazma mermisi: sivri çift koni, beyaz-pembe çekirdekten macenta kuyruğa (boy ~0.9, çap ~0.3). */
function buildPlasmaMesh(scene: Scene): Mesh {
  const p = new ShotParts();
  p.grad(axial(scene, 0, 0.3, 0.3, 0.2, 6), [1.3, 0.55, 1.1], 0, [1.5, 1.3, 1.45], 0);
  p.grad(axial(scene, 0.3, 0, 0.6, -0.25, 6), [0.7, 0.05, 0.55], 0, [1.3, 0.45, 1.05], 0);
  return p.finish('ePlasma', scene, 1);
}

/**
 * Thin instance ağının kare sonu. Örnek yokken Babylon ağı örneksiz (tek kopya, orijinde) çizer: boş mermi ağları her karede
 * ~110 çizim çağrısı ediyordu (çok malzemeli yetenek mühimmatı x kontur). Boş ağ gizlenir, tamponu da yüklenmez.
 */
function endInstances(mesh: Mesh, n: number): void {
  mesh.isVisible = n > 0;
  mesh.thinInstanceCount = n;
  if (n > 0) mesh.thinInstanceBufferUpdated('matrix');
}

/**
 * Thin instance mermi ağı: ağ +z yönüne bakar, her örnek mermi yönüne (yaw) döner.
 * begin/push/end ile kare başına dizi tahsis etmeden doldurulur; tampon yalnız büyürken yenilenir.
 */
class InstancedBullets {
  private buf = new Float32Array(16 * 64);
  private n = 0;

  constructor(readonly mesh: Mesh) {
    mesh.thinInstanceSetBuffer('matrix', this.buf, 16, false);
    mesh.thinInstanceCount = 0;
    mesh.isVisible = false;
    mesh.alwaysSelectAsActiveMesh = true;
    mesh.isPickable = false;
  }

  begin(): void {
    this.n = 0;
  }

  /**
   * yaw verilmezse merminin (vx, vz) yönü kullanılır; dy: yalnız görsel y ofseti, pitch: burun aşağı eğim (rad, + = aşağı),
   * dx/dz: ilk karelerde namlu ucu hizası için geçici yatay ofset.
   * Dönüş = RotationX(pitch) x RotationY(yaw) (satır vektör düzeni).
   */
  push(b: Bullet, yaw = Math.atan2(b.vx, b.vz), dy = 0, pitch = 0, dx = 0, dz = 0): void {
    if ((this.n + 1) * 16 > this.buf.length) {
      const nb = new Float32Array(this.buf.length * 2);
      nb.set(this.buf);
      this.buf = nb;
      this.mesh.thinInstanceSetBuffer('matrix', this.buf, 16, false);
    }
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const cx = pitch === 0 ? 1 : Math.cos(pitch);
    const sx = pitch === 0 ? 0 : Math.sin(pitch);
    const o = this.n * 16;
    const m = this.buf;
    // RotationX(pitch) x RotationY(yaw) + öteleme (pitch = 0 iken Matrix.RotationY ile aynı)
    m[o] = c;
    m[o + 1] = 0;
    m[o + 2] = -s;
    m[o + 3] = 0;
    m[o + 4] = sx * s;
    m[o + 5] = cx;
    m[o + 6] = sx * c;
    m[o + 7] = 0;
    m[o + 8] = cx * s;
    m[o + 9] = -sx;
    m[o + 10] = cx * c;
    m[o + 11] = 0;
    m[o + 12] = b.x + dx;
    m[o + 13] = b.y + dy;
    m[o + 14] = b.z + dz;
    m[o + 15] = 1;
    this.n++;
  }

  end(): void {
    endInstances(this.mesh, this.n);
  }

  sync(list: readonly Bullet[]): void {
    this.begin();
    for (let i = 0; i < list.length; i++) this.push(list[i]!);
    this.end();
  }
}

/** güdümlü füzenin duman izi: boy, en (dünya birimi) */
const MTRAIL_LEN = 4.4;
const MTRAIL_WID = 0.55 * ENEMY_MISSILE_SCALE;

/** iz dokusu renk durakları: [konum (0 = füze ucu), css rengi] */
type TrailStops = readonly (readonly [number, string])[];
const MTRAIL_STOPS: TrailStops = [
  [0, 'rgba(255,196,120,0.9)'],
  [0.1, 'rgba(228,150,96,0.72)'],
  [0.3, 'rgba(120,108,104,0.62)'],
  [0.65, 'rgba(92,86,86,0.34)'],
  [1, 'rgba(84,80,82,0)'],
];

/** İz dokusu: üst uç (v=1, füze ucu) sıcak turuncu kor, hemen koyu gri-kahve dumana döner ve sönerken genişler; yanlarda yumuşak kenar. */
function missileTrailTexture(scene: Scene, name = 'tx_mtrail', stops: TrailStops = MTRAIL_STOPS, core?: TrailStops): DynamicTexture {
  const t = new DynamicTexture(name, { width: 32, height: 128 }, scene, true);
  const ctx = t.getContext() as CanvasRenderingContext2D;
  ctx.clearRect(0, 0, 32, 128);
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  for (const [k, c] of stops) g.addColorStop(k, c);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 128);
  ctx.globalCompositeOperation = 'destination-in';
  const h = ctx.createLinearGradient(0, 0, 32, 0);
  h.addColorStop(0, 'rgba(0,0,0,0)');
  h.addColorStop(0.5, 'rgba(0,0,0,1)');
  h.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = h;
  ctx.fillRect(0, 0, 32, 128);
  ctx.globalCompositeOperation = 'source-over';
  if (core) {
    const cg = ctx.createLinearGradient(0, 0, 0, 128);
    for (const [k, c] of core) cg.addColorStop(k, c);
    ctx.fillStyle = cg;
    ctx.fillRect(11, 0, 10, 128);
  }
  t.hasAlpha = true;
  t.update();
  t.wrapU = Texture.CLAMP_ADDRESSMODE;
  t.wrapV = Texture.CLAMP_ADDRESSMODE;
  return t;
}

/**
 * Güdümlü düşman füzelerinin ince duman izi: füzenin arkasına uzanan tek yassı şerit (thin instance, mermi başına tek örnek).
 * Şerit +z'ye uzar; dokuda üst uç füzeye bakar. Tampon yalnız büyürken yenilenir (kare başına ayırma yok).
 */
class MissileTrails {
  private buf = new Float32Array(16 * 8);
  private n = 0;
  private readonly mesh: Mesh;

  /** name/stops/len/wid/glow/core: yetenek mühimmatı izleri için (varsayılan: düşman füzesi izi); core = şeridin ortasındaki dar parlak çekirdek */
  constructor(
    scene: Scene,
    name = 'eMissileTrail',
    stops: TrailStops = MTRAIL_STOPS,
    private readonly len = MTRAIL_LEN,
    private readonly wid = MTRAIL_WID,
    glow = 0.9,
    core?: TrailStops,
  ) {
    const plane = MeshBuilder.CreatePlane(name, { size: 1 }, scene);
    plane.rotation.x = Math.PI / 2;
    plane.bakeCurrentTransformIntoVertices();
    const tex = missileTrailTexture(scene, `tx_${name}`, stops, core);
    const mat = new StandardMaterial(`${name}Mat`, scene);
    mat.diffuseColor = Color3.Black();
    mat.specularColor = Color3.Black();
    mat.emissiveColor = new Color3(glow, glow, glow);
    mat.diffuseTexture = tex;
    mat.opacityTexture = tex;
    mat.disableLighting = true;
    mat.backFaceCulling = false;
    mat.fogEnabled = false;
    plane.material = mat;
    plane.isPickable = false;
    plane.alwaysSelectAsActiveMesh = true;
    plane.thinInstanceSetBuffer('matrix', this.buf, 16, false);
    plane.thinInstanceCount = 0;
    plane.isVisible = false;
    this.mesh = plane;
  }

  begin(): void {
    this.n = 0;
  }

  /** füze b; dx/dy/dz: mermi ağıyla aynı görsel namlu ofseti */
  push(b: Bullet, dy: number, dx = 0, dz = 0): void {
    const sp = Math.hypot(b.vx, b.vz);
    if (sp < 1e-4) return;
    if ((this.n + 1) * 16 > this.buf.length) {
      const nb = new Float32Array(this.buf.length * 2);
      nb.set(this.buf);
      this.buf = nb;
      this.mesh.thinInstanceSetBuffer('matrix', this.buf, 16, false);
    }
    const s = b.vx / sp;
    const c = b.vz / sp;
    const L = this.len;
    const W = this.wid;
    const o = this.n * 16;
    const m = this.buf;
    // RotationY(yaw) x Scale(en, 1, boy) + öteleme: şeridin ucu füzede, gövdesi arkada
    m[o] = c * W;
    m[o + 1] = 0;
    m[o + 2] = -s * W;
    m[o + 3] = 0;
    m[o + 4] = 0;
    m[o + 5] = 1;
    m[o + 6] = 0;
    m[o + 7] = 0;
    m[o + 8] = s * L;
    m[o + 9] = 0;
    m[o + 10] = c * L;
    m[o + 11] = 0;
    m[o + 12] = b.x + dx - s * L * 0.5;
    m[o + 13] = b.y + dy - 0.05;
    m[o + 14] = b.z + dz - c * L * 0.5;
    m[o + 15] = 1;
    this.n++;
  }

  end(): void {
    endInstances(this.mesh, this.n);
  }
}

/** düşman mermisinin gerçek 3B namlu ucundan uçuş yoluna oturma süresi (sn; yalnız görsel) */
const ENEMY_RISE_T = 0.28;
/** füze kuyruk lambası yanıp sönme hızı (Hz) */
const LAMP_HZ = 2.6;
/**
 * ömrü bu değerin altına inen mermi sönme kıvılcımı verir (sim adımı ~1/60 sn: son kare); kare başına üst sınır.
 * Sim mermiyi yalnız oyun alanından çıkınca siler (ömre dokunmaz: kıvılcım yok); kıvılcım yalnız ömür TAVANI (ENEMY_BULLET_LIFE) dolan mermide çıkar.
 */
const EXPIRE_LIFE = 0.02;
const EXPIRE_MAX = 4;

/** görünüm anahtarı: shot türü; 'shell' yelpaze (fan) deseninden geliyorsa ayrıca 'fan' (plazma) */
export type LookKey = 'tracer' | 'shell' | 'fan' | 'missile' | 'flak';

/**
 * Atış türü başına parıltı ayarı (hepsi tek thin-instance parıltı ağıyla çizilir):
 * halo = mermi çevresindeki nabız atan hale, tail = arkadaki uzun iz, flash = namlu parlaması, impact = çarpma.
 * haloBack/tailBack: merkezden geriye ofset (füzede hale lüle alevidir).
 */
interface ShotLook {
  halo: Rgb;
  core: Rgb;
  haloSize: number;
  haloBack: number;
  pulse: number;
  pulseHz: number;
  /** 0..1: hale boyutunda kare başı rastgele titreme (alev/izli mermi) */
  flicker: number;
  tail: Rgb;
  tailLen: number;
  tailW: number;
  tailBack: number;
  flash: Rgb;
  flashSize: number;
  flashDur: number;
  impact: Rgb;
  impactSize: number;
}

function look(o: Omit<ShotLook, 'core'>): ShotLook {
  const [r, g, b] = o.halo;
  return { ...o, core: [r + (1 - r) * 0.65, g + (1 - g) * 0.65, b + (1 - b) * 0.65] };
}

const LOOKS: Record<LookKey, ShotLook> = {
  // burst: amber izli mermi, uzun ince iz, hızlı titreme
  tracer: look({ halo: [1, 0.7, 0.22], haloSize: 0.95, haloBack: 0, pulse: 0.2, pulseHz: 25, flicker: 0.35, tail: [1, 0.55, 0.12], tailLen: 2.8, tailW: 0.34, tailBack: 0.75, flash: [1, 0.78, 0.32], flashSize: 1.5, flashDur: 0.08, impact: [1, 0.85, 0.5], impactSize: 1.7 }),
  // aimed: kızıl-turuncu akkor top, yavaş nabız, kısa kalın iz
  shell: look({ halo: [1, 0.3, 0.1], haloSize: 1.35, haloBack: 0, pulse: 0.28, pulseHz: 9, flicker: 0, tail: [1, 0.36, 0.08], tailLen: 1.4, tailW: 0.6, tailBack: 0.45, flash: [1, 0.5, 0.18], flashSize: 2.1, flashDur: 0.12, impact: [1, 0.6, 0.3], impactSize: 2.3 }),
  // fan: macenta plazma
  fan: look({ halo: [1, 0.2, 0.78], haloSize: 1.3, haloBack: 0, pulse: 0.32, pulseHz: 13, flicker: 0, tail: [0.8, 0.14, 1], tailLen: 1.7, tailW: 0.52, tailBack: 0.5, flash: [1, 0.32, 0.86], flashSize: 2.2, flashDur: 0.12, impact: [1, 0.5, 0.92], impactSize: 2.3 }),
  // missile: lülede titreyen alev, alev izi + duman (ayrı partikül sistemi)
  missile: look({ halo: [1, 0.55, 0.14], haloSize: 1.05, haloBack: 0.72, pulse: 0.15, pulseHz: 30, flicker: 0.5, tail: [1, 0.42, 0.06], tailLen: 1.9, tailW: 0.44, tailBack: 0.95, flash: [1, 0.6, 0.25], flashSize: 1.8, flashDur: 0.12, impact: [1, 0.55, 0.2], impactSize: 3 }),
  // ring: yavaş, büyük nabız; ömrü bitince havada patlar
  flak: look({ halo: [1, 0.35, 0.1], haloSize: 1.8, haloBack: 0, pulse: 0.32, pulseHz: 5.5, flicker: 0, tail: [1, 0.3, 0.08], tailLen: 0, tailW: 0, tailBack: 0, flash: [1, 0.5, 0.18], flashSize: 2.8, flashDur: 0.18, impact: [1, 0.6, 0.3], impactSize: 2.6 }),
};

const WHITE: Rgb = [1, 1, 1];
const FLAK_RING = new Color3(1, 0.45, 0.15);
/** iz/hale doğuşta bu sürede büyür (sn) */
const GLOW_GROW_T = 0.12;
/** eş zamanlı geçici parıltı (namlu/çarpma/hava patlaması) üst sınırı; dolunca en eskisi ezilir */
const FLASH_MAX = 96;
/** füze duman partikülü / sn ve paylaşılan sistem kapasitesi */
const SMOKE_RATE = 32;
const SMOKE_CAP = 360;
/** yaşı bundan küçük yeni mermi namlu parlaması verir (sn) */
const MUZZLE_AGE = 0.15;
/** oyuncuya bu mesafe içinde kaybolan (ömrü bitmemiş) mermi çarpma sayılır */
const IMPACT_R2 = 3 * 3;

/**
 * Yatay (xz) birim kare parıltı ağı: thin instance başına matris + renk; toplamalı karışım, derinlik yazmaz.
 * Tüm düşman mermisi haleleri, izleri, namlu/çarpma parıltıları tek çizim çağrısındadır.
 */
class GlowBatch {
  private mat = new Float32Array(16 * 256);
  private col = new Float32Array(4 * 256);
  private n = 0;
  readonly mesh: Mesh;

  constructor(scene: Scene, tex: Texture) {
    const m = new Mesh('eGlow', scene);
    const vd = new VertexData();
    vd.positions = [-0.5, 0, -0.5, 0.5, 0, -0.5, 0.5, 0, 0.5, -0.5, 0, 0.5];
    vd.uvs = [0, 0, 1, 0, 1, 1, 0, 1];
    vd.indices = [0, 2, 1, 0, 3, 2];
    vd.normals = [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0];
    vd.applyToMesh(m);
    const mat = new StandardMaterial('eGlowMat', scene);
    mat.diffuseTexture = tex;
    mat.useAlphaFromDiffuseTexture = true;
    mat.diffuseColor = Color3.White();
    mat.specularColor = Color3.Black();
    mat.emissiveColor = Color3.Black();
    mat.disableLighting = true;
    mat.backFaceCulling = false;
    mat.fogEnabled = false;
    mat.disableDepthWrite = true;
    mat.alphaMode = Constants.ALPHA_ADD;
    m.material = mat;
    m.isPickable = false;
    m.alwaysSelectAsActiveMesh = true;
    // sınır kutusu örneklerle izlenmez (orijinde kalır): saydam sıralamada su/zeminden sonra çizilsin diye sabit sıra
    m.alphaIndex = 1001;
    this.mesh = m;
    this.bind();
    // sayı hiç 0 olmaz (bkz. end): ilk derlemede örnek yoksa shader INSTANCESCOLOR'suz kalır ve renk tamponu yok sayılır
    m.thinInstanceCount = 1;
  }

  private bind(): void {
    this.mesh.thinInstanceSetBuffer('matrix', this.mat, 16, false);
    this.mesh.thinInstanceSetBuffer('color', this.col, 4, false);
  }

  begin(): void {
    this.n = 0;
  }

  /** w: en (yerel x), l: boy (yerel z, yaw yönünde); renk a ile önceden çarpılır (toplamalı karışım) */
  push(x: number, y: number, z: number, yaw: number, w: number, l: number, c: Rgb, a: number): void {
    if (a <= 0.004 || w <= 0 || l <= 0) return;
    if ((this.n + 1) * 16 > this.mat.length) {
      const nm = new Float32Array(this.mat.length * 2);
      nm.set(this.mat);
      this.mat = nm;
      const nc = new Float32Array(this.col.length * 2);
      nc.set(this.col);
      this.col = nc;
      this.bind();
    }
    const cs = Math.cos(yaw);
    const sn = Math.sin(yaw);
    const o = this.n * 16;
    const m = this.mat;
    m[o] = cs * w;
    m[o + 1] = 0;
    m[o + 2] = -sn * w;
    m[o + 3] = 0;
    m[o + 4] = 0;
    m[o + 5] = 1;
    m[o + 6] = 0;
    m[o + 7] = 0;
    m[o + 8] = sn * l;
    m[o + 9] = 0;
    m[o + 10] = cs * l;
    m[o + 11] = 0;
    m[o + 12] = x;
    m[o + 13] = y;
    m[o + 14] = z;
    m[o + 15] = 1;
    const k = this.n * 4;
    this.col[k] = c[0] * a;
    this.col[k + 1] = c[1] * a;
    this.col[k + 2] = c[2] * a;
    this.col[k + 3] = a;
    this.n++;
  }

  end(): void {
    if (this.n === 0) {
      // boş kare: tek sıfır ölçekli (görünmez) örnek
      this.mat.fill(0, 0, 16);
      this.mat[15] = 1;
      this.col.fill(0, 0, 4);
    }
    this.mesh.thinInstanceCount = Math.max(1, this.n);
    this.mesh.thinInstanceBufferUpdated('matrix');
    this.mesh.thinInstanceBufferUpdated('color');
  }
}

/** geçici parıltı (namlu, çarpma, flak hava patlaması): boyut büyür, parlaklık karesel söner */
interface GlowFlash {
  x: number;
  y: number;
  z: number;
  yaw: number;
  w: number;
  l: number;
  c: Rgb;
  t: number;
  dur: number;
  grow: number;
}

/** merminin görsel durumu (sim nesnesine kimlikle bağlı; kaybolunca çarpma/patlama kararı buradan) */
interface ShotState {
  look: LookKey;
  seed: number;
  x: number;
  y: number;
  z: number;
  life: number;
  stamp: number;
  smokeAcc: number;
}

/** çarpma/halka efektleri Fx havuzlarına yönlendirilir */
export interface EnemyShotHooks {
  impact(pos: Vector3, look: LookKey): void;
  ring(pos: Vector3, size: number, color: Color3): void;
}

/** sync'e verilen oyuncu bağlamı (çarpma tespiti için); yoksa çarpma efekti üretilmez (menü, sıfırlama) */
export interface EnemyShotCtx {
  x: number;
  z: number;
  /** fıçı tonosu: mermiler savrulur ('deflect' olayı kendi efektini verir) */
  rolling: boolean;
}

function lookOf(b: Bullet): LookKey {
  switch (b.shot) {
    case 'tracer':
    case 'missile':
    case 'flak':
      return b.shot;
    default:
      return b.pat === 'fan' ? 'fan' : 'shell';
  }
}

/**
 * Düşman mermileri: her görünüm kendi ağında (tracer/shell/plasma/missile/flak) + tek ortak parıltı ağı
 * (hale, iz, namlu parlaması, çarpma) + füzeler için tek paylaşılan duman partikül sistemi.
 */
class EnemyBullets {
  private readonly tracer: InstancedBullets;
  private readonly shell: InstancedBullets;
  private readonly plasma: InstancedBullets;
  private readonly missile: InstancedBullets;
  private readonly flak: InstancedBullets;
  /** füzelerin kuyruk lambası (yanıp söner) */
  private readonly lamp: InstancedBullets;
  private readonly lampMat: StandardMaterial;
  /** güdümlü füzelerin (homing) duman izi */
  private readonly trails: MissileTrails;
  /** ilk karede yakalanan 3B namlu ucu farkı: [offX, tipY, offZ] */
  private readonly spawnOff = new WeakMap<Bullet, readonly [number, number, number] | null>();
  private readonly tipTmp = new Vector3();
  private readonly glow: GlowBatch;
  private readonly smoke: ParticleSystem;
  private smokeQ = new Float32Array(3 * 64);
  private smokeN = 0;
  private smokeRead = 0;
  private readonly states = new Map<Bullet, ShotState>();
  private readonly free: ShotState[] = [];
  private readonly flashes: GlowFlash[] = [];
  private flashIdx = 0;
  private stamp = 0;
  private t = 0;
  private dt = 0;
  private lastMuzzleStamp = -1;
  private lastMuzzleX = 0;
  private lastMuzzleZ = 0;
  private lastRingStamp = -1;
  private ctx: EnemyShotCtx | undefined;
  private readonly tmp = new Vector3();

  constructor(scene: Scene, tx: FxTextures, private readonly hooks: EnemyShotHooks) {
    shotMats.length = 0;
    recolors.length = 0;
    this.trails = new MissileTrails(scene);
    this.tracer = new InstancedBullets(buildTracerMesh(scene));
    this.shell = new InstancedBullets(buildShellMesh(scene));
    this.plasma = new InstancedBullets(buildPlasmaMesh(scene));
    this.missile = new InstancedBullets(buildEnemyMissileMesh(scene));
    this.flak = new InstancedBullets(buildFlakMesh(scene));
    const lampMesh = buildMissileLampMesh(scene);
    this.lampMat = lampMesh.material as StandardMaterial;
    this.lamp = new InstancedBullets(lampMesh);
    for (const b of this.outlined()) {
      b.mesh.outlineColor = new Color3(shotHaloNow[0], shotHaloNow[1], shotHaloNow[2]);
      b.mesh.outlineWidth = PLAYER_SHOT_OUTLINE_W0;
      b.mesh.renderOutline = true;
    }
    this.glow = new GlowBatch(
      scene,
      radialTexture(scene, 'tx_eglow', [
        [0, 'rgba(255,255,255,1)'],
        [0.16, 'rgba(255,255,255,0.85)'],
        [0.42, 'rgba(255,255,255,0.3)'],
        [1, 'rgba(255,255,255,0)'],
      ]),
    );
    for (let i = 0; i < FLASH_MAX; i++) this.flashes.push({ x: 0, y: 0, z: 0, yaw: 0, w: 0, l: 0, c: WHITE, t: 1, dur: 1, grow: 0 });

    const ps = new ParticleSystem('eMslSmoke', SMOKE_CAP, scene);
    ps.particleTexture = tx.smoke;
    ps.blendMode = ParticleSystem.BLENDMODE_STANDARD;
    ps.color1 = new Color4(0.62, 0.58, 0.66, 0.55);
    ps.color2 = new Color4(0.78, 0.74, 0.8, 0.42);
    ps.colorDead = new Color4(0.7, 0.68, 0.74, 0);
    ps.minLifeTime = 0.4;
    ps.maxLifeTime = 0.75;
    ps.minEmitPower = 0.1;
    ps.maxEmitPower = 0.45;
    ps.minAngularSpeed = -1.2;
    ps.maxAngularSpeed = 1.2;
    ps.addSizeGradient(0, 0.28);
    ps.addSizeGradient(1, 1.05);
    ps.gravity = new Vector3(0, 0.8, 0);
    ps.createPointEmitter(new Vector3(-0.3, 0.4, -0.3), new Vector3(0.3, 1, 0.3));
    ps.emitter = new Vector3();
    ps.emitRate = 0;
    ps.manualEmitCount = 0;
    ps.updateSpeed = 1 / 60;
    // tek sistem, çok kaynak: her parçacık kuyruktaki sıradaki füze lülesinde doğar
    ps.startPositionFunction = (_w, pos) => {
      const i = this.smokeRead++;
      if (i < this.smokeN) pos.set(this.smokeQ[i * 3]!, this.smokeQ[i * 3 + 1]!, this.smokeQ[i * 3 + 2]!);
      else pos.set(0, -999, 0);
    };
    ps.start();
    this.smoke = ps;
  }

  /** hale renginde dış çizgisi olan mermi ağları (kuyruk lambası hariç) */
  private outlined(): InstancedBullets[] {
    return [this.tracer, this.shell, this.plasma, this.missile, this.flak];
  }

  /** dış çizgi kalınlığı (dünya birimi); renderer ekranda sabit piksel tutmak için verir */
  setOutlineWidth(w: number): void {
    for (const b of this.outlined()) b.mesh.outlineWidth = w;
  }

  /** bölüm rengine göre hale rengini ve dış çizgiyi (verilmezse hale renginde) yeniden boyar (harita başında bir kez; kare başına iş yok) */
  setTint(halo: RGB, edge: RGB = halo): void {
    shotHaloNow = [halo[0], halo[1], halo[2]];
    for (const r of recolors) paintShot(r, shotHaloNow);
    for (const b of this.outlined()) b.mesh.outlineColor.set(edge[0], edge[1], edge[2]);
  }

  /** nabız (tüm mermiler) ve füze lambası: ~2,6 Hz keskin yanıp sönme; parıltı ağı zamanlayıcıları */
  tick(dt: number): void {
    this.t += dt;
    this.dt = dt;
    const k = 1 + PULSE_AMP * Math.sin(this.t * PULSE_HZ * Math.PI * 2);
    for (const m of shotMats) m.emissiveColor.set(k, k, k);
    const ph = (this.t * LAMP_HZ) % 1;
    const on = ph < 0.35 ? 1 : 0.12;
    this.lampMat.emissiveColor.set(on, on, on);
    for (const f of this.flashes) if (f.t < f.dur) f.t += dt;
  }

  private flash(x: number, y: number, z: number, c: Rgb, size: number, dur: number, grow: number, yaw = 0, stretch = 1): void {
    const f = this.flashes[this.flashIdx++ % FLASH_MAX]!;
    f.x = x;
    f.y = y;
    f.z = z;
    f.c = c;
    f.w = size;
    f.l = size * stretch;
    f.yaw = yaw;
    f.t = 0;
    f.dur = dur;
    f.grow = grow;
  }

  private queueSmoke(x: number, y: number, z: number): void {
    if ((this.smokeN + 1) * 3 > this.smokeQ.length) {
      const nq = new Float32Array(this.smokeQ.length * 2);
      nq.set(this.smokeQ);
      this.smokeQ = nq;
    }
    const o = this.smokeN * 3;
    this.smokeQ[o] = x;
    this.smokeQ[o + 1] = y;
    this.smokeQ[o + 2] = z;
    this.smokeN++;
  }

  /** yeni merminin namlu parlaması (aynı karede aynı namludan çıkan salvo tek parlama verir) */
  private muzzle(x: number, y: number, z: number, yaw: number, key: LookKey): void {
    const L = LOOKS[key];
    const dup = this.lastMuzzleStamp === this.stamp && (x - this.lastMuzzleX) ** 2 + (z - this.lastMuzzleZ) ** 2 < 0.8;
    if (key === 'flak' && this.lastRingStamp !== this.stamp) {
      // halka salvosu: namludan açılan şok halkası (salvo başına bir)
      this.lastRingStamp = this.stamp;
      this.hooks.ring(this.tmp.set(x, y - 0.2, z), 3.4, FLAK_RING);
    }
    if (dup) return;
    this.lastMuzzleStamp = this.stamp;
    this.lastMuzzleX = x;
    this.lastMuzzleZ = z;
    this.flash(x, y, z, L.flash, L.flashSize, L.flashDur, 0.5);
    this.flash(x, y, z, WHITE, L.flashSize * 0.45, L.flashDur * 0.7, 0.2);
    if (key !== 'flak') {
      // yönlü namlu ağzı alevi: atış yönünde uzun
      const f = L.flashSize * 0.5;
      this.flash(x + Math.sin(yaw) * f, y, z + Math.cos(yaw) * f, L.flash, L.flashSize * 0.42, L.flashDur, 0.3, yaw, 3);
    }
  }

  /** kaybolan mermi: ömür bitti (flak havada patlar) ya da oyuncuya çarptı */
  private removed(st: ShotState): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const L = LOOKS[st.look];
    if (st.life <= 0.12) {
      if (st.look === 'flak') {
        this.flash(st.x, st.y, st.z, L.impact, 2.4, 0.32, 1.3);
        this.flash(st.x, st.y, st.z, WHITE, 1, 0.12, 0.5);
      }
      return;
    }
    if (ctx.rolling) return;
    const dx = st.x - ctx.x;
    const dz = st.z - ctx.z;
    if (dx * dx + dz * dz > IMPACT_R2) return;
    this.flash(st.x, st.y, st.z, L.impact, L.impactSize, 0.22, 0.9);
    this.flash(st.x, st.y, st.z, WHITE, L.impactSize * 0.45, 0.1, 0.4);
    this.hooks.impact(this.tmp.set(st.x, st.y, st.z), st.look);
  }

  private readonly sweep = (st: ShotState, b: Bullet): void => {
    if (st.stamp === this.stamp) return;
    this.removed(st);
    this.states.delete(b);
    this.free.push(st);
  };

  /**
   * ctx: oyuncu bağlamı (çarpma efekti; yoksa üretilmez). onExpire: ömrü bitmek üzere olan mermi için (x, y, z) — yalnız görsel
   * sönme kıvılcımı; kare başına en çok EXPIRE_MAX. lookupTip: gerçek 3B namlu ucu (yoksa mermi yüksekliğinden yükselir).
   */
  sync(
    list: readonly Bullet[],
    ctx?: EnemyShotCtx,
    onExpire?: (x: number, y: number, z: number) => void,
    lookupTip?: (b: Bullet, out: Vector3) => boolean,
  ): void {
    this.ctx = ctx;
    this.stamp++;
    this.smokeN = 0;
    this.smokeRead = 0;
    this.tracer.begin();
    this.shell.begin();
    this.plasma.begin();
    this.missile.begin();
    this.flak.begin();
    this.lamp.begin();
    this.trails.begin();
    this.glow.begin();
    const g = this.glow;
    let expired = 0;
    for (let i = 0; i < list.length; i++) {
      const b = list[i]!;
      let off = this.spawnOff.get(b);
      if (off === undefined) {
        if (lookupTip && lookupTip(b, this.tipTmp)) {
          off = [this.tipTmp.x - b.x, this.tipTmp.y, this.tipTmp.z - b.z] as const;
        } else {
          off = null;
        }
        this.spawnOff.set(b, off);
      }
      // sim'de mermi uçuş düzleminde ilerler; ilk anlarda gerçek 3B namlu ucundan yumuşakça uçuş yoluna oturur
      // sim her düşman mermisini life = ENEMY_BULLET_LIFE (tavan) ile doğurur: yaş = tavan - kalan
      const age = Math.max(0, ENEMY_BULLET_LIFE - b.life);
      let dx = 0;
      let dy = 0;
      let dz = 0;
      if (age < ENEMY_RISE_T) {
        const k = age / ENEMY_RISE_T;
        const smooth = 1 - k * k * (3 - 2 * k);
        if (off) {
          dx = off[0] * smooth;
          dy = (off[1] - b.y) * smooth;
          dz = off[2] * smooth;
        } else if (b.y0 !== undefined) {
          dy = (b.y0 - b.y) * smooth;
        }
      }
      const bx = b.x + dx;
      const bz = b.z + dz;
      if (onExpire && b.life < EXPIRE_LIFE && expired < EXPIRE_MAX) {
        expired++;
        onExpire(bx, b.y + dy, bz);
      }
      const yaw = Math.atan2(b.vx, b.vz);
      const y = b.y + dy;
      let st = this.states.get(b);
      if (!st) {
        st = this.free.pop() ?? { look: 'shell', seed: 0, x: 0, y: 0, z: 0, life: 0, stamp: 0, smokeAcc: 0 };
        st.look = lookOf(b);
        st.seed = Math.random() * 10;
        st.smokeAcc = 0;
        this.states.set(b, st);
        if (age < MUZZLE_AGE && ctx) this.muzzle(bx, y, bz, yaw, st.look);
      }
      st.stamp = this.stamp;
      st.x = bx;
      st.y = y;
      st.z = bz;
      st.life = b.life;
      const key = st.look;
      switch (key) {
        case 'tracer':
          this.tracer.push(b, yaw, dy, 0, dx, dz);
          break;
        case 'missile':
          this.missile.push(b, yaw, dy, 0, dx, dz);
          this.lamp.push(b, yaw, dy, 0, dx, dz);
          if (b.homing) this.trails.push(b, dy, dx, dz);
          break;
        case 'flak':
          this.flak.push(b, this.t * 2.4 + b.x * 1.7 + b.z * 0.9, dy, 0, dx, dz);
          break;
        case 'fan':
          this.plasma.push(b, yaw, dy, 0, dx, dz);
          break;
        default:
          this.shell.push(b, yaw, dy, 0, dx, dz);
      }

      // parıltı: hale + sıcak çekirdek + iz (doğuşta büyür)
      const L = LOOKS[key];
      const grow = Math.min(1, age / GLOW_GROW_T);
      const ph = this.t + st.seed;
      let hs = L.haloSize * (1 + L.pulse * Math.sin(ph * L.pulseHz)) * (0.35 + 0.65 * grow);
      if (L.flicker > 0) hs *= 1 - L.flicker * 0.5 + Math.random() * L.flicker;
      const sn = Math.sin(yaw);
      const cs = Math.cos(yaw);
      const hx = bx - sn * L.haloBack;
      const hz = bz - cs * L.haloBack;
      g.push(hx, y - 0.04, hz, 0, hs, hs, L.halo, 0.8);
      g.push(hx, y - 0.02, hz, 0, hs * 0.42, hs * 0.42, L.core, 0.85);
      if (L.tailLen > 0) {
        const len = L.tailLen * grow;
        const back = L.tailBack + len * 0.32;
        g.push(bx - sn * back, y - 0.05, bz - cs * back, yaw, L.tailW, len, L.tail, 0.7);
      }
      if (key === 'flak') {
        // dönen halka parıltısı: iki dik uzun parıltı (yıldız/artı) yavaşça döner
        const r = this.t * 2.4 + st.seed;
        g.push(bx, y - 0.03, bz, r, 0.28, hs * 1.25, L.halo, 0.55);
        g.push(bx, y - 0.03, bz, r + Math.PI / 2, 0.28, hs * 1.25, L.halo, 0.55);
        // ömrünün son ~0.6 sn'si: patlamadan önce hızlanan uyarı yanıp sönmesi
        if (b.life < 0.6) g.push(bx, y, bz, 0, hs * 0.9, hs * 0.9, WHITE, 0.5 * (0.5 + 0.5 * Math.sin(this.t * 40)));
      } else if (key === 'missile' && !b.homing && age > 0.04) {
        // güdümlü füzenin kendi iz şeridi var (MissileTrails); yalnız güdümsüzler duman partikülü bırakır
        st.smokeAcc += this.dt * SMOKE_RATE;
        while (st.smokeAcc >= 1) {
          st.smokeAcc -= 1;
          this.queueSmoke(bx - sn * 0.85 + (Math.random() - 0.5) * 0.12, y, bz - cs * 0.85 + (Math.random() - 0.5) * 0.12);
        }
      }
    }
    this.states.forEach(this.sweep);

    for (const f of this.flashes) {
      if (f.t >= f.dur) continue;
      const k = f.t / f.dur;
      const s = 1 + f.grow * k;
      const a = (1 - k) * (1 - k);
      g.push(f.x, f.y, f.z, f.yaw, f.w * s, f.l * s, f.c, a);
    }

    this.smoke.manualEmitCount = Math.min(this.smokeN, 48);
    this.tracer.end();
    this.shell.end();
    this.plasma.end();
    this.missile.end();
    this.flak.end();
    this.lamp.end();
    this.trails.end();
    this.glow.end();
  }
}

/** süzülme bombasının bırakılış animasyonu (yalnız görsel): kanat/gövde altından aşağı süzülme, hafif burun aşağı eğim */
const GLIDE_DROP_T = 0.25;
const GLIDE_DROP_WING = 0.9;
const GLIDE_DROP_BAY = 1.5;
/** düşüşten sonra ofset bu değere (oranla) geri yaklaşır ki sim yüksekliğinden (isabet izdüşümü) fazla kopmasın */
const GLIDE_SETTLE = 0.35;
const GLIDE_SETTLE_T = 0.6;
const GLIDE_PITCH = 0.3;
const GLIDE_PITCH_T = 0.4;

/** yetenek mühimmatı GLB adları (manifest'te Bullet.abil ile aynı) */
const ABIL_MUNITIONS: readonly AbilityMunition[] = ['mam_l', 'iha122', 'tolun', 'iha300', 'gokdogan', 'teber'];
/**
 * Yetenek mühimmatı görsel ölçeği (yalnız çizim; sim yarıçapı değişmez): gövdeler ekranda ~3 piksel kalınlıktaydı,
 * enine daha çok büyütülür. İHA-300 zaten iri, dokunulmaz.
 */
const ABIL_FAT = 2.2;
const ABIL_LONG = 1.35;
/**
 * Yetenek izleri iki tonludur: koyu duman kenarı beyaz tuzda (3-3), parlak çekirdek koyu zeminde ve gecede (3-8) okunur.
 * Duman: motorlu ve motorsuz mühimmatın ortak dış şeridi.
 */
const ABIL_SMOKE_STOPS: TrailStops = [
  [0, 'rgba(62,66,76,0.95)'],
  [0.4, 'rgba(82,86,96,0.75)'],
  [0.7, 'rgba(110,114,122,0.4)'],
  [1, 'rgba(130,134,142,0)'],
];
/** TOLUN-P / TEBER / MAM-L çekirdeği: beyaz hava izi (motorsuz, alev yok) */
const GLIDE_CORE_STOPS: TrailStops = [
  [0, 'rgba(255,255,255,0.95)'],
  [0.5, 'rgba(235,240,248,0.6)'],
  [1, 'rgba(220,225,235,0)'],
];
/** İHA-122 / GÖKDOĞAN çekirdeği: motor alevi (sarı-beyaz → turuncu), sonra soluk duman */
const MOTOR_CORE_STOPS: TrailStops = [
  [0, 'rgba(255,246,205,1)'],
  [0.24, 'rgba(255,205,95,1)'],
  [0.4, 'rgba(255,120,35,0.95)'],
  [0.58, 'rgba(200,190,185,0.45)'],
  [1, 'rgba(210,214,222,0)'],
];

/** Oyuncu mermileri: 'glide' (motorsuz süzülme bombası, alevsiz) ve 'missile' (motorlu füze, alevli) ayrı ağlarda. */
class PlayerBullets {
  private readonly glide: InstancedBullets;
  private readonly missile: InstancedBullets;
  private readonly wing: InstancedBullets;
  /** güçlendirilmiş mermi ışıması (roketle aynı konum/yön) */
  private readonly power: InstancedBullets;
  /** Kızılelma'nın K2 kamikaze İHA'ları (GLB modeli yoksa füze ağıyla çizilir) */
  private readonly k2: InstancedBullets | null;
  /** yetenek mühimmatları (GLB yoksa ya da yüklenemediyse style'a göre füze/süzülme ağıyla çizilir) */
  private readonly abil: Partial<Record<AbilityMunition, InstancedBullets>> = {};
  /** yetenek mühimmatı izleri: İHA-122 ve GÖKDOĞAN alev çekirdekli koyu duman, MAM-L/TOLUN/TEBER beyaz çekirdekli süzülme izi, İHA-300 ateşli */
  private readonly abilTrails: Partial<Record<AbilityMunition, MissileTrails>>;

  constructor(scene: Scene) {
    this.glide = new InstancedBullets(buildGlideMesh(scene));
    this.missile = new InstancedBullets(buildRocketMesh(scene));
    this.wing = new InstancedBullets(buildWingGunMesh(scene));
    this.power = new InstancedBullets(buildPowerGlowMesh(scene));
    const k2 = buildMergedGlb(scene, 'k2');
    this.k2 = k2 ? new InstancedBullets(k2) : null;
    for (const a of ABIL_MUNITIONS) {
      const m = buildMergedGlb(scene, a);
      if (!m) continue;
      if (a !== 'iha300') {
        m.scaling.set(ABIL_FAT, ABIL_FAT, ABIL_LONG);
        m.bakeCurrentTransformIntoVertices();
        outlineShot(m, ABIL_OUTLINE_COLOR);
      }
      this.abil[a] = new InstancedBullets(m);
    }
    this.abilTrails = {
      mam_l: new MissileTrails(scene, 'pMamlTrail', ABIL_SMOKE_STOPS, 3.4, 0.55, 1, GLIDE_CORE_STOPS),
      iha122: new MissileTrails(scene, 'pIha122Trail', ABIL_SMOKE_STOPS, 8, 0.75, 1, MOTOR_CORE_STOPS),
      gokdogan: new MissileTrails(scene, 'pGokdoganTrail', ABIL_SMOKE_STOPS, 6, 0.75, 1, MOTOR_CORE_STOPS),
      iha300: new MissileTrails(
        scene,
        'pIha300Trail',
        [
          [0, 'rgba(255,250,210,1)'],
          [0.12, 'rgba(255,190,80,0.95)'],
          [0.35, 'rgba(230,90,30,0.75)'],
          [0.7, 'rgba(90,70,65,0.4)'],
          [1, 'rgba(70,65,65,0)'],
        ],
        9,
        0.9,
        1.3,
      ),
      tolun: new MissileTrails(scene, 'pTolunTrail', ABIL_SMOKE_STOPS, 4, 0.6, 1, GLIDE_CORE_STOPS),
      teber: new MissileTrails(scene, 'pTeberTrail', ABIL_SMOKE_STOPS, 4, 0.6, 1, GLIDE_CORE_STOPS),
    };
  }

  /** roket/füze konturu kalınlığı (dünya birimi); renderer ekranda sabit piksel tutmak için her karede verir */
  setOutlineWidth(w: number): void {
    this.glide.mesh.outlineWidth = w;
    this.missile.mesh.outlineWidth = w;
    for (const a of ABIL_MUNITIONS) if (this.abil[a]) this.abil[a].mesh.outlineWidth = w;
  }

  sync(list: readonly Bullet[]): void {
    this.glide.begin();
    this.missile.begin();
    this.wing.begin();
    this.power.begin();
    this.k2?.begin();
    for (const a of ABIL_MUNITIONS) {
      this.abil[a]?.begin();
      this.abilTrails[a]?.begin();
    }
    for (let i = 0; i < list.length; i++) {
      const b = list[i]!;
      if (b.style === 'glide') {
        const a = b.age ?? 1;
        const depth = b.bay ? GLIDE_DROP_BAY : GLIDE_DROP_WING;
        let dy: number;
        if (a < GLIDE_DROP_T) {
          const k = a / GLIDE_DROP_T;
          dy = -depth * k * k * (3 - 2 * k);
        } else {
          const k = Math.min(1, (a - GLIDE_DROP_T) / GLIDE_SETTLE_T);
          dy = -depth * (1 - (1 - GLIDE_SETTLE) * k);
        }
        const pk = Math.max(0, 1 - a / GLIDE_PITCH_T);
        // TOLUN/TEBER: kendi modeliyle aynı süzülme, soluk izli
        ((b.abil && this.abil[b.abil]) || this.glide).push(b, undefined, dy, GLIDE_PITCH * pk * (b.bay ? 1.4 : 1));
        if (b.abil) this.abilTrails[b.abil]?.push(b, dy);
        if (b.power) this.power.push(b, undefined, dy, GLIDE_PITCH * pk * (b.bay ? 1.4 : 1));
      } else if (b.wingGun) {
        this.wing.push(b);
      } else if (b.k2 && this.k2) {
        this.k2.push(b);
      } else if (b.abil) {
        (this.abil[b.abil] ?? this.missile).push(b);
        this.abilTrails[b.abil]?.push(b, 0);
      } else {
        this.missile.push(b);
        if (b.power) this.power.push(b);
      }
    }
    this.glide.end();
    this.missile.end();
    this.wing.end();
    this.power.end();
    this.k2?.end();
    for (const a of ABIL_MUNITIONS) {
      this.abil[a]?.end();
      this.abilTrails[a]?.end();
    }
  }
}

interface Burst {
  fire: ParticleSystem;
  smoke: ParticleSystem;
  sparks: ParticleSystem;
  at: Vector3;
}

interface Ring {
  mesh: Mesh;
  mat: StandardMaterial;
  on: boolean;
  t: number;
  dur: number;
  size: number;
}

/** Havuzlu tek seferlik partikül sistemi (emitter konumu yerinde güncellenir, kare başına yeni nesne yok). */
interface Puff {
  ps: ParticleSystem;
  at: Vector3;
}

/** Kalıcı duman/yangın izi: bir düşmana takılır, bırakılınca emitRate 0 olur (havuza döner). */
export interface Trail {
  ps: ParticleSystem;
  at: Vector3;
  busy: boolean;
  fire: boolean;
}

export type TrailTone = 'gray' | 'black';

// ---- ayarlanabilir sabitler (mobil bütçe)
const BURST_COUNT = 12;
const HIT_COUNT = 10;
const METAL_COUNT = 4;
const FLARE_COUNT = 6;
const PUFF_COUNT = 6;
const SPLASH_COUNT = 3;
const DEBRIS_COUNT = 4;
// boss parçaları (en çok 7) kopunca birer duman + alev izi bırakır: havuz o kadar genişletildi
const SMOKE_TRAILS = 16;
const FIRE_TRAILS = 10;
const MAX_RINGS = 24;
const RING_WARM = 6;

export interface ExplodeOpts {
  /** duman (varsayılan true) */
  smoke?: boolean;
  /** size>=3'te halka + gecikmeli alt patlamalar (varsayılan true); gemi ölümünde çağıran kendi zincirini kurar */
  chain?: boolean;
}

interface Delayed {
  at: number;
  fn: () => void;
}

export class Fx {
  readonly playerBullets: PlayerBullets;
  readonly enemyBullets: EnemyBullets;
  private bursts: Burst[] = [];
  private burstIdx = 0;
  private hits: ParticleSystem[] = [];
  private hitIdx = 0;
  /** zırhlı gövde isabeti: soğuk beyaz-mavi, sekmeli kıvılcım */
  private metals: ParticleSystem[] = [];
  private metalIdx = 0;
  private flares: Puff[] = [];
  private flareIdx = 0;
  private puffs: Puff[] = [];
  private puffIdx = 0;
  private splashes: Puff[] = [];
  private splashIdx = 0;
  private debrisPool: Puff[] = [];
  private debrisIdx = 0;
  private smokeTrails: Trail[] = [];
  private fireTrails: Trail[] = [];
  private rings: Ring[] = [];
  private lights: { light: PointLight; t: number }[] = [];
  private lightIdx = 0;
  private delayed: Delayed[] = [];
  private time = 0;

  constructor(private scene: Scene, private tx: FxTextures, lite = false) {
    this.playerBullets = new PlayerBullets(scene);
    this.enemyBullets = new EnemyBullets(scene, tx, {
      impact: (pos, look) => {
        if (look === 'missile') this.explode(pos.clone(), 0.8, { smoke: false, chain: false });
        else this.hit(pos, look === 'tracer' ? 6 : 9);
      },
      ring: (pos, size, color) => this.ring(pos, size, color, 0.4),
    });

    const nBurst = lite ? 6 : 8;
    const nHit = lite ? 6 : 8;
    const nSmokeT = lite ? 10 : 12;
    const nFireT = lite ? 6 : 8;
    for (let i = 0; i < nBurst; i++) this.bursts.push(this.makeBurst(i));
    for (let i = 0; i < nHit; i++) this.hits.push(this.makeHit(i));
    for (let i = 0; i < METAL_COUNT; i++) this.metals.push(this.makeMetal(i));
    for (let i = 0; i < FLARE_COUNT; i++) this.flares.push(this.makeFlare(i));
    for (let i = 0; i < PUFF_COUNT; i++) this.puffs.push(this.makePuff(i));
    for (let i = 0; i < SPLASH_COUNT; i++) this.splashes.push(this.makeSplash(i));
    for (let i = 0; i < DEBRIS_COUNT; i++) this.debrisPool.push(this.makeDebris(i));
    for (let i = 0; i < nSmokeT; i++) this.smokeTrails.push(this.makeTrail(i, false));
    for (let i = 0; i < nFireT; i++) this.fireTrails.push(this.makeTrail(i, true));
    // halkaların ilk birkaçı açılışta kurulur: oyunda her yeni malzeme bütün ağları kirletip kare kaçırtıyordu
    for (let i = 0; i < RING_WARM; i++) this.makeRing();
    // tek patlama ışığı: her ek PointLight tüm sahnedeki PBR gölgelendiricilerinde piksel başına ışık hesabını artırır
    const l = new PointLight('fxLight0', Vector3.Zero(), scene);
    l.diffuse = new Color3(1, 0.6, 0.25);
    l.specular = new Color3(1, 0.6, 0.25);
    l.range = 18;
    l.intensity = 0;
    // pişirmeye girmez: parça pişerken yakındaki patlamanın ışığı zemine kalıcı işleniyordu (aşırı aydınlık parça)
    l.excludeWithLayerMask = BAKE_LAYER;
    this.lights.push({ light: l, t: 99 });
  }

  private makeBurst(i: number): Burst {
    const s = this.scene;
    const fire = new ParticleSystem(`fire${i}`, 120, s);
    fire.particleTexture = this.tx.fire;
    fire.blendMode = ParticleSystem.BLENDMODE_ADD;
    fire.color1 = new Color4(1, 0.85, 0.5, 1);
    fire.color2 = new Color4(1, 0.5, 0.15, 1);
    fire.colorDead = new Color4(0.3, 0.05, 0, 0);
    fire.minLifeTime = 0.25;
    fire.maxLifeTime = 0.6;
    fire.minEmitPower = 1;
    fire.maxEmitPower = 4;
    fire.minAngularSpeed = -2;
    fire.maxAngularSpeed = 2;
    fire.addSizeGradient(0, 0.9);
    fire.addSizeGradient(0.3, 2.4);
    fire.addSizeGradient(1, 3.2);
    fire.createSphereEmitter(0.5);
    fire.emitRate = 0;
    fire.manualEmitCount = 0;
    fire.updateSpeed = 1 / 60;
    fire.start();

    const smoke = new ParticleSystem(`smoke${i}`, 80, s);
    smoke.particleTexture = this.tx.smoke;
    smoke.blendMode = ParticleSystem.BLENDMODE_STANDARD;
    smoke.color1 = new Color4(0.28, 0.26, 0.25, 0.75);
    smoke.color2 = new Color4(0.45, 0.42, 0.4, 0.6);
    smoke.colorDead = new Color4(0.5, 0.5, 0.5, 0);
    smoke.minLifeTime = 0.8;
    smoke.maxLifeTime = 1.7;
    smoke.minEmitPower = 0.5;
    smoke.maxEmitPower = 1.6;
    smoke.minAngularSpeed = -0.6;
    smoke.maxAngularSpeed = 0.6;
    smoke.addSizeGradient(0, 1.2);
    smoke.addSizeGradient(1, 4.6);
    smoke.gravity = new Vector3(0, 1.2, 0);
    smoke.createSphereEmitter(0.6);
    smoke.emitRate = 0;
    smoke.manualEmitCount = 0;
    smoke.updateSpeed = 1 / 60;
    smoke.start();

    const sparks = new ParticleSystem(`sparks${i}`, 120, s);
    sparks.particleTexture = this.tx.spark;
    sparks.blendMode = ParticleSystem.BLENDMODE_ADD;
    sparks.billboardMode = ParticleSystem.BILLBOARDMODE_STRETCHED;
    sparks.color1 = new Color4(1, 0.9, 0.6, 1);
    sparks.color2 = new Color4(1, 0.65, 0.3, 1);
    sparks.colorDead = new Color4(1, 0.3, 0, 0);
    sparks.minLifeTime = 0.25;
    sparks.maxLifeTime = 0.7;
    sparks.minEmitPower = 6;
    sparks.maxEmitPower = 15;
    sparks.minSize = 0.08;
    sparks.maxSize = 0.18;
    sparks.minScaleY = 3;
    sparks.maxScaleY = 6;
    sparks.gravity = new Vector3(0, -14, 0);
    sparks.createSphereEmitter(0.3);
    sparks.emitRate = 0;
    sparks.manualEmitCount = 0;
    sparks.updateSpeed = 1 / 60;
    sparks.start();
    const at = new Vector3();
    fire.emitter = at;
    smoke.emitter = at;
    sparks.emitter = at;
    return { fire, smoke, sparks, at };
  }

  private makeHit(i: number): ParticleSystem {
    const p = new ParticleSystem(`hit${i}`, 40, this.scene);
    p.particleTexture = this.tx.spark;
    p.blendMode = ParticleSystem.BLENDMODE_ADD;
    p.billboardMode = ParticleSystem.BILLBOARDMODE_STRETCHED;
    p.color1 = new Color4(1, 0.95, 0.7, 1);
    p.color2 = new Color4(1, 0.7, 0.3, 1);
    p.colorDead = new Color4(1, 0.4, 0.1, 0);
    p.minLifeTime = 0.08;
    p.maxLifeTime = 0.2;
    p.minEmitPower = 4;
    p.maxEmitPower = 9;
    p.minSize = 0.06;
    p.maxSize = 0.12;
    p.minScaleY = 2;
    p.maxScaleY = 4;
    p.createHemisphericEmitter(0.1);
    p.emitter = new Vector3();
    p.emitRate = 0;
    p.manualEmitCount = 0;
    p.updateSpeed = 1 / 60;
    p.start();
    return p;
  }

  private makeMetal(i: number): ParticleSystem {
    const p = new ParticleSystem(`metal${i}`, 24, this.scene);
    p.particleTexture = this.tx.spark;
    p.blendMode = ParticleSystem.BLENDMODE_ADD;
    p.billboardMode = ParticleSystem.BILLBOARDMODE_STRETCHED;
    p.color1 = new Color4(0.85, 0.95, 1, 1);
    p.color2 = new Color4(0.55, 0.75, 1, 1);
    p.colorDead = new Color4(0.3, 0.45, 0.8, 0);
    p.minLifeTime = 0.18;
    p.maxLifeTime = 0.42;
    p.minEmitPower = 7;
    p.maxEmitPower = 15;
    p.minSize = 0.05;
    p.maxSize = 0.1;
    p.minScaleY = 3;
    p.maxScaleY = 6;
    // yukarı-yana fırlar, yerçekimiyle geri düşer (sekme)
    p.gravity = new Vector3(0, -22, 0);
    p.createHemisphericEmitter(0.15);
    p.emitter = new Vector3();
    p.emitRate = 0;
    p.manualEmitCount = 0;
    p.updateSpeed = 1 / 60;
    p.start();
    return p;
  }

  /** Havuz öğesi: emitter yerinde güncellenen Vector3'tür. */
  private puffOf(ps: ParticleSystem): Puff {
    const at = new Vector3();
    ps.emitter = at;
    ps.emitRate = 0;
    ps.manualEmitCount = 0;
    ps.updateSpeed = 1 / 60;
    ps.start();
    return { ps, at };
  }

  private makeFlare(i: number): Puff {
    const p = new ParticleSystem(`hflare${i}`, 6, this.scene);
    p.particleTexture = this.tx.flare;
    p.blendMode = ParticleSystem.BLENDMODE_ADD;
    p.color1 = new Color4(1, 0.95, 0.75, 1);
    p.color2 = new Color4(1, 0.75, 0.35, 1);
    p.colorDead = new Color4(1, 0.5, 0.15, 0);
    p.minLifeTime = 0.06;
    p.maxLifeTime = 0.11;
    p.minEmitPower = 0;
    p.maxEmitPower = 0;
    p.createPointEmitter(Vector3.Zero(), Vector3.Zero());
    return this.puffOf(p);
  }

  private makePuff(i: number): Puff {
    const p = new ParticleSystem(`spuff${i}`, 24, this.scene);
    p.particleTexture = this.tx.smoke;
    p.blendMode = ParticleSystem.BLENDMODE_STANDARD;
    p.color1 = new Color4(0.4, 0.4, 0.42, 0.7);
    p.color2 = new Color4(0.6, 0.58, 0.56, 0.55);
    p.colorDead = new Color4(0.6, 0.6, 0.6, 0);
    p.minLifeTime = 0.35;
    p.maxLifeTime = 0.8;
    p.minEmitPower = 0.6;
    p.maxEmitPower = 1.8;
    p.minAngularSpeed = -1;
    p.maxAngularSpeed = 1;
    p.addSizeGradient(0, 0.5);
    p.addSizeGradient(1, 1.6);
    p.gravity = new Vector3(0, 1.4, 0);
    p.createSphereEmitter(0.25);
    return this.puffOf(p);
  }

  private makeSplash(i: number): Puff {
    const p = new ParticleSystem(`splash${i}`, 40, this.scene);
    p.particleTexture = this.tx.smoke;
    p.blendMode = ParticleSystem.BLENDMODE_STANDARD;
    p.color1 = new Color4(0.92, 0.97, 1, 0.9);
    p.color2 = new Color4(0.75, 0.88, 0.95, 0.8);
    p.colorDead = new Color4(0.8, 0.9, 1, 0);
    p.minLifeTime = 0.6;
    p.maxLifeTime = 1.1;
    p.minEmitPower = 4;
    p.maxEmitPower = 9;
    p.minAngularSpeed = -1.5;
    p.maxAngularSpeed = 1.5;
    p.addSizeGradient(0, 0.5);
    p.addSizeGradient(0.4, 1.3);
    p.addSizeGradient(1, 2);
    p.gravity = new Vector3(0, -10, 0);
    p.createConeEmitter(0.6, Math.PI / 6);
    return this.puffOf(p);
  }

  private makeDebris(i: number): Puff {
    const p = new ParticleSystem(`debris${i}`, 30, this.scene);
    p.particleTexture = this.tx.debris;
    p.blendMode = ParticleSystem.BLENDMODE_STANDARD;
    p.color1 = new Color4(0.5, 0.46, 0.44, 1);
    p.color2 = new Color4(0.25, 0.23, 0.23, 1);
    p.colorDead = new Color4(0.1, 0.1, 0.1, 0);
    p.minLifeTime = 0.5;
    p.maxLifeTime = 1.1;
    p.minEmitPower = 4;
    p.maxEmitPower = 11;
    p.minSize = 0.18;
    p.maxSize = 0.42;
    p.minAngularSpeed = -6;
    p.maxAngularSpeed = 6;
    p.gravity = new Vector3(0, -16, 0);
    p.createSphereEmitter(0.4);
    return this.puffOf(p);
  }

  private makeTrail(i: number, fire: boolean): Trail {
    const p = new ParticleSystem(fire ? `tfire${i}` : `tsmoke${i}`, fire ? 40 : 70, this.scene);
    if (fire) {
      p.particleTexture = this.tx.fire;
      p.blendMode = ParticleSystem.BLENDMODE_ADD;
      p.color1 = new Color4(1, 0.8, 0.4, 1);
      p.color2 = new Color4(1, 0.45, 0.12, 1);
      p.colorDead = new Color4(0.3, 0.05, 0, 0);
      p.minLifeTime = 0.25;
      p.maxLifeTime = 0.5;
      p.minEmitPower = 0.4;
      p.maxEmitPower = 1.2;
      p.addSizeGradient(0, 0.9);
      p.addSizeGradient(1, 0.2);
      p.gravity = new Vector3(0, 2, 0);
    } else {
      p.particleTexture = this.tx.smoke;
      p.blendMode = ParticleSystem.BLENDMODE_STANDARD;
      p.color1 = new Color4(0.55, 0.55, 0.56, 0.45);
      p.color2 = new Color4(0.7, 0.7, 0.7, 0.35);
      p.colorDead = new Color4(0.6, 0.6, 0.6, 0);
      p.minLifeTime = 0.9;
      p.maxLifeTime = 1.6;
      p.minEmitPower = 0.5;
      p.maxEmitPower = 1.3;
      p.addSizeGradient(0, 0.6);
      p.addSizeGradient(1, 2.4);
      p.gravity = new Vector3(0, 1.1, 0);
    }
    p.minAngularSpeed = -0.8;
    p.maxAngularSpeed = 0.8;
    p.createPointEmitter(new Vector3(-0.2, 1, -0.2), new Vector3(0.2, 1, 0.2));
    const { at } = this.puffOf(p);
    return { ps: p, at, busy: false, fire };
  }

  /** Düşmana takılacak duman/yangın izi; havuz doluysa null (sonraki karede yeniden denenir). */
  acquireTrail(fire: boolean): Trail | null {
    const t = (fire ? this.fireTrails : this.smokeTrails).find((x) => !x.busy);
    if (!t) return null;
    t.busy = true;
    return t;
  }

  /** Emisyonu durdurur; havada kalan partiküller doğal olarak söner. */
  releaseTrail(t: Trail): void {
    t.busy = false;
    t.ps.emitRate = 0;
  }

  /** rate: parçacık/sn; scale: boyut çarpanı; tone yalnız duman için. */
  setTrail(t: Trail, pos: Vector3, rate: number, scale: number, tone: TrailTone = 'gray'): void {
    const ps = t.ps;
    t.at.copyFrom(pos);
    ps.emitRate = rate;
    ps.minScaleX = ps.minScaleY = 0.8 * scale;
    ps.maxScaleX = ps.maxScaleY = 1.2 * scale;
    if (!t.fire) {
      if (tone === 'black') {
        ps.color1.set(0.05, 0.05, 0.06, 0.85);
        ps.color2.set(0.15, 0.14, 0.14, 0.75);
        ps.colorDead.set(0.2, 0.2, 0.2, 0);
      } else {
        ps.color1.set(0.55, 0.55, 0.56, 0.45);
        ps.color2.set(0.7, 0.7, 0.7, 0.35);
        ps.colorDead.set(0.6, 0.6, 0.6, 0);
      }
    }
  }

  /** Küçük parlama (isabet, namlu): ışık havuzunu harcamaz. */
  flare(pos: Vector3, size = 1): void {
    const f = this.flares[this.flareIdx++ % this.flares.length]!;
    f.at.copyFrom(pos);
    f.ps.minSize = 0.7 * size;
    f.ps.maxSize = 1.1 * size;
    f.ps.manualEmitCount = 1;
  }

  /** Minik duman pofu (isabet, namlu). */
  puff(pos: Vector3, scale = 1, count = 3): void {
    const p = this.puffs[this.puffIdx++ % this.puffs.length]!;
    p.at.copyFrom(pos);
    p.ps.minScaleX = p.ps.minScaleY = 0.7 * scale;
    p.ps.maxScaleX = p.ps.maxScaleY = 1.2 * scale;
    p.ps.manualEmitCount = count;
  }

  /** Su sütunu: beyaz yukarı fışkıran sıçrama. */
  splash(pos: Vector3, scale = 1): void {
    const p = this.splashes[this.splashIdx++ % this.splashes.length]!;
    p.at.copyFrom(pos);
    p.ps.minEmitPower = 4 * Math.sqrt(scale);
    p.ps.maxEmitPower = 9 * Math.sqrt(scale);
    p.ps.minScaleX = p.ps.minScaleY = 0.7 * scale;
    p.ps.maxScaleX = p.ps.maxScaleY = 1.1 * scale;
    p.ps.manualEmitCount = Math.min(36, Math.round(12 * scale));
  }

  /** Enkaz parçaları: koyu, yerçekimiyle düşen parçalar. */
  debris(pos: Vector3, scale = 1, count = 10): void {
    const p = this.debrisPool[this.debrisIdx++ % this.debrisPool.length]!;
    p.at.copyFrom(pos);
    p.ps.minEmitPower = 4 * Math.sqrt(scale);
    p.ps.maxEmitPower = 11 * Math.sqrt(scale);
    p.ps.manualEmitCount = Math.min(28, count);
  }

  /** size: 1 = dron, 2 = jet, 4 = gemi. Parçacık sayıları sistem kapasitesiyle sınırlıdır. */
  explode(pos: Vector3, size = 1, opts: ExplodeOpts = {}): void {
    const b = this.bursts[this.burstIdx++ % this.bursts.length]!;
    b.at.copyFrom(pos);
    const k = Math.sqrt(size);
    b.fire.minEmitPower = 1 * k;
    b.fire.maxEmitPower = 4 * k;
    b.fire.manualEmitCount = Math.min(100, Math.round(18 * size));
    b.smoke.manualEmitCount = opts.smoke === false ? 0 : Math.min(60, Math.round(8 * size));
    b.sparks.manualEmitCount = Math.min(100, Math.round(14 * size));
    b.fire.minScaleX = b.fire.minScaleY = 0.8 * k;
    b.fire.maxScaleX = b.fire.maxScaleY = 1.3 * k;
    b.smoke.minScaleX = b.smoke.minScaleY = 0.8 * k;
    b.smoke.maxScaleX = b.smoke.maxScaleY = 1.2 * k;
    if (size >= 2) this.flash(pos, 2 + size);
    if (size >= 3 && opts.chain !== false) {
      this.ring(pos, 4 + size * 1.5);
      // ikincil patlamalar
      for (let i = 1; i <= 3; i++) {
        const off = new Vector3((Math.random() - 0.5) * 2.5, 0.3, (Math.random() - 0.5) * 3);
        this.later(0.18 * i, () => this.explode(pos.add(off), 1.3));
      }
    }
  }

  /** İsabet kıvılcımı; count: kıvılcım sayısı (varsayılan 5). */
  hit(pos: Vector3, count = 5): void {
    const p = this.hits[this.hitIdx++ % this.hits.length]!;
    (p.emitter as Vector3).copyFrom(pos);
    p.manualEmitCount = count;
  }

  /** Zırhlı gövdeye isabet: soğuk metalik kıvılcım (sekme) + küçük mavi-beyaz parlama. */
  metalHit(pos: Vector3, count = 7): void {
    const p = this.metals[this.metalIdx++ % this.metals.length]!;
    (p.emitter as Vector3).copyFrom(pos);
    p.manualEmitCount = count;
  }

  flash(pos: Vector3, intensity: number): void {
    const l = this.lights[this.lightIdx++ % this.lights.length]!;
    l.light.position.copyFrom(pos);
    l.light.position.y += 2;
    l.light.intensity = intensity;
    l.t = 0;
  }

  private makeRing(): Ring {
    const mesh = MeshBuilder.CreatePlane('ring', { size: 1 }, this.scene);
    mesh.rotation.x = Math.PI / 2;
    mesh.isPickable = false;
    const mat = new StandardMaterial('ringMat', this.scene);
    mat.diffuseTexture = this.tx.ring;
    mat.opacityTexture = this.tx.ring;
    mat.disableLighting = true;
    mat.backFaceCulling = false;
    mesh.material = mat;
    mesh.isVisible = false;
    const r: Ring = { mesh, mat, on: false, t: 0, dur: 1, size: 1 };
    this.rings.push(r);
    return r;
  }

  /** Havuzlu yatay şok/köpük halkası; havuz doluysa en eskisi yeniden kullanılır. */
  ring(pos: Vector3, size: number, color = new Color3(1, 0.85, 0.6), dur = 0.55): void {
    let r = this.rings.find((x) => !x.on);
    if (!r) {
      if (this.rings.length < MAX_RINGS) {
        r = this.makeRing();
      } else {
        r = this.rings.reduce((a, c) => (c.t / c.dur > a.t / a.dur ? c : a));
      }
    }
    r.on = true;
    r.t = 0;
    r.dur = dur;
    r.size = size;
    r.mat.emissiveColor.copyFrom(color);
    r.mat.alpha = 1;
    r.mesh.position.copyFrom(pos);
    r.mesh.position.y += 0.2;
    r.mesh.scaling.setAll(0.5);
    r.mesh.isVisible = true;
  }

  later(delay: number, fn: () => void): void {
    this.delayed.push({ at: this.time + delay, fn });
  }

  update(dt: number): void {
    this.time += dt;
    this.enemyBullets.tick(dt);
    for (let i = this.delayed.length - 1; i >= 0; i--) {
      if (this.delayed[i]!.at <= this.time) {
        const d = this.delayed.splice(i, 1)[0]!;
        d.fn();
      }
    }
    for (const r of this.rings) {
      if (!r.on) continue;
      r.t += dt;
      const f = r.t / r.dur;
      if (f >= 1) {
        r.on = false;
        r.mesh.isVisible = false;
        continue;
      }
      r.mesh.scaling.setAll(0.5 + f * r.size);
      r.mat.alpha = 1 - f;
    }
    for (const l of this.lights) {
      if (l.t > 1) continue;
      l.t += dt;
      l.light.intensity *= Math.exp(-dt * 9);
      if (l.t > 0.6) l.light.intensity = 0;
    }
  }
}
