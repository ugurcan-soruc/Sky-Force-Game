import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import { Constants } from '@babylonjs/core/Engines/constants';
import { PointLight } from '@babylonjs/core/Lights/pointLight';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { ParticleSystem } from '@babylonjs/core/Particles/particleSystem';
import type { Scene } from '@babylonjs/core/scene';
import { ENEMY_BULLET_LIFE, type Bullet } from '@gokpence/shared';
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
  return merged;
}

// ---- düşman mermi ağları (hepsi +z yönüne bakar; köşe renkli, tek parça)

/** z ekseninde uzanan silindir/koni: top = +z ucu çapı, bottom = -z ucu çapı; zc = orta nokta */
function axial(scene: Scene, dTop: number, dBottom: number, h: number, zc: number, tess = 8): Mesh {
  const m = MeshBuilder.CreateCylinder('eb', { diameterTop: dTop, diameterBottom: dBottom, height: h, tessellation: tess }, scene);
  m.rotation.x = Math.PI / 2;
  m.position.z = zc;
  m.bakeCurrentTransformIntoVertices();
  return m;
}

/** köşe rengini z boyunca [arka → ön] doğrusal geçişle boyar (alev/parıltı konileri için) */
function gradMesh(m: Mesh, back: [number, number, number], front: [number, number, number]): Mesh {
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
  const cols = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const k = (pos[i * 3 + 2]! - zMin) / span;
    for (let c = 0; c < 3; c++) cols[i * 4 + c] = back[c]! + (front[c]! - back[c]!) * k;
    cols[i * 4 + 3] = 1;
  }
  m.setVerticesData(VertexBuffer.ColorKind, cols);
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

function finishShot(parts: Mesh[], name: string, scene: Scene, level: number): Mesh {
  const merged = Mesh.MergeMeshes(parts, true, true)!;
  merged.name = name;
  merged.material = enemyShotMat(scene, `${name}Mat`, level);
  return merged;
}

/** Makineli top izli mermisi: ince, uzun, sarı-turuncu sıcak çekirdek (boy ~1.1, çap ~0.14). */
function buildTracerMesh(scene: Scene): Mesh {
  const parts: Mesh[] = [];
  parts.push(colorMesh(axial(scene, 0, 0.16, 0.2, 0.4), 1.4, 1.3, 0.8));
  parts.push(colorMesh(axial(scene, 0.16, 0.16, 0.4, 0.1), 1.3, 0.85, 0.2));
  parts.push(gradMesh(axial(scene, 0.16, 0, 0.5, -0.35), [0.9, 0.18, 0.04], [1.2, 0.55, 0.1]));
  return finishShot(parts, 'eTracer', scene, 1);
}

/** Gemi topu: kısa kalın akkor mermi + arkada kısa parıltı konisi (boy ~0.75, çap ~0.3). */
function buildShellMesh(scene: Scene): Mesh {
  const parts: Mesh[] = [];
  parts.push(colorMesh(axial(scene, 0, 0.3, 0.18, 0.2, 10), 1.4, 1.1, 0.55));
  parts.push(colorMesh(axial(scene, 0.3, 0.3, 0.2, 0.01, 10), 1.3, 0.5, 0.1));
  parts.push(gradMesh(axial(scene, 0.3, 0, 0.35, -0.28, 10), [0.7, 0.08, 0.02], [1.2, 0.45, 0.08]));
  return finishShot(parts, 'eShell', scene, 1);
}

/** Jet/helikopter füzesi: gri gövde, koyu burun + kırmızı bant, kanatçık, turuncu alev (boy ~1.1). */
function buildEnemyMissileMesh(scene: Scene): Mesh {
  const parts: Mesh[] = [];
  parts.push(colorMesh(axial(scene, 0.16, 0.16, 0.55, 0, 8), 0.5, 0.52, 0.56));
  parts.push(colorMesh(axial(scene, 0, 0.16, 0.2, 0.375, 8), 0.12, 0.13, 0.15));
  parts.push(colorMesh(axial(scene, 0.18, 0.18, 0.07, 0.22, 8), 1.2, 0.1, 0.06));
  const finH = MeshBuilder.CreateBox('eFinH', { width: 0.4, height: 0.04, depth: 0.2 }, scene);
  finH.position.z = -0.2;
  finH.bakeCurrentTransformIntoVertices();
  parts.push(colorMesh(finH, 0.16, 0.17, 0.2));
  const finV = MeshBuilder.CreateBox('eFinV', { width: 0.04, height: 0.4, depth: 0.2 }, scene);
  finV.position.z = -0.2;
  finV.bakeCurrentTransformIntoVertices();
  parts.push(colorMesh(finV, 0.16, 0.17, 0.2));
  parts.push(gradMesh(axial(scene, 0.15, 0, 0.42, -0.49, 8), [0.9, 0.2, 0.04], [1.3, 0.7, 0.15]));
  return finishShot(parts, 'eMissile', scene, 0.9);
}

/** Flak mayını: koyu çekirdek, parlayan pembe-mor halka ve dikenler (çap ~0.5, düşük poligon; synthwave tehlike rengi). */
function buildFlakMesh(scene: Scene): Mesh {
  const parts: Mesh[] = [];
  const core = MeshBuilder.CreateSphere('eFlakCore', { diameter: 0.34, segments: 6 }, scene);
  parts.push(colorMesh(core, 0.16, 0.04, 0.12));
  const ring = MeshBuilder.CreateTorus('eFlakRing', { diameter: 0.5, thickness: 0.09, tessellation: 12 }, scene);
  parts.push(colorMesh(ring, 1.4, 0.3, 1.1));
  const spikeX = MeshBuilder.CreateBox('eFlakX', { width: 0.56, height: 0.07, depth: 0.07 }, scene);
  parts.push(colorMesh(spikeX, 1.1, 0.22, 0.85));
  const spikeZ = MeshBuilder.CreateBox('eFlakZ', { width: 0.07, height: 0.07, depth: 0.56 }, scene);
  parts.push(colorMesh(spikeZ, 1.1, 0.22, 0.85));
  const spikeY = MeshBuilder.CreateBox('eFlakY', { width: 0.07, height: 0.56, depth: 0.07 }, scene);
  parts.push(colorMesh(spikeY, 1.4, 0.6, 1.2));
  return finishShot(parts, 'eFlak', scene, 1);
}

/** Yelpaze (fan) plazma mermisi: sivri çift koni, beyaz-pembe çekirdekten macenta kuyruğa (boy ~0.9, çap ~0.3). */
function buildPlasmaMesh(scene: Scene): Mesh {
  const parts: Mesh[] = [];
  parts.push(gradMesh(axial(scene, 0, 0.3, 0.3, 0.2, 6), [1.3, 0.55, 1.1], [1.5, 1.3, 1.45]));
  parts.push(gradMesh(axial(scene, 0.3, 0, 0.6, -0.25, 6), [0.7, 0.05, 0.55], [1.3, 0.45, 1.05]));
  return finishShot(parts, 'ePlasma', scene, 1);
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
    mesh.alwaysSelectAsActiveMesh = true;
    mesh.isPickable = false;
  }

  begin(): void {
    this.n = 0;
  }

  /**
   * yaw verilmezse merminin (vx, vz) yönü kullanılır; dy: yalnız görsel y ofseti, pitch: burun aşağı eğim (rad, + = aşağı).
   * Dönüş = RotationX(pitch) x RotationY(yaw) (satır vektör düzeni).
   */
  push(b: Bullet, yaw = Math.atan2(b.vx, b.vz), dy = 0, pitch = 0): void {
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
    m[o + 12] = b.x;
    m[o + 13] = b.y + dy;
    m[o + 14] = b.z;
    m[o + 15] = 1;
    this.n++;
  }

  end(): void {
    this.mesh.thinInstanceCount = this.n;
    this.mesh.thinInstanceBufferUpdated('matrix');
  }

  sync(list: readonly Bullet[]): void {
    this.begin();
    for (let i = 0; i < list.length; i++) this.push(list[i]!);
    this.end();
  }
}

/** düşman mermisinin namlu yüksekliğinden uçuş irtifasına yükselme süresi (sn; yalnız görsel) */
const ENEMY_RISE_T = 0.35;

type Rgb = readonly [number, number, number];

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
  // ring: yavaş, büyük mor-pembe nabız; ömrü bitince havada patlar
  flak: look({ halo: [0.78, 0.22, 1], haloSize: 1.8, haloBack: 0, pulse: 0.32, pulseHz: 5.5, flicker: 0, tail: [0.7, 0.2, 1], tailLen: 0, tailW: 0, tailBack: 0, flash: [0.85, 0.35, 1], flashSize: 2.8, flashDur: 0.18, impact: [0.9, 0.5, 1], impactSize: 2.6 }),
};

const WHITE: Rgb = [1, 1, 1];
const FLAK_RING = new Color3(0.8, 0.35, 1);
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
    this.tracer = new InstancedBullets(buildTracerMesh(scene));
    this.shell = new InstancedBullets(buildShellMesh(scene));
    this.plasma = new InstancedBullets(buildPlasmaMesh(scene));
    this.missile = new InstancedBullets(buildEnemyMissileMesh(scene));
    this.flak = new InstancedBullets(buildFlakMesh(scene));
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

  tick(dt: number): void {
    this.t += dt;
    this.dt = dt;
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
      // halka salvosu: namludan açılan mor şok halkası (salvo başına bir)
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

  sync(list: readonly Bullet[], ctx?: EnemyShotCtx): void {
    this.ctx = ctx;
    this.stamp++;
    this.smokeN = 0;
    this.smokeRead = 0;
    this.tracer.begin();
    this.shell.begin();
    this.plasma.begin();
    this.missile.begin();
    this.flak.begin();
    this.glow.begin();
    const g = this.glow;
    for (let i = 0; i < list.length; i++) {
      const b = list[i]!;
      // sim'de mermi oyuncu irtifasında doğar; görselde ilk anlarda namlu yüksekliğinden yumuşakça yükselir
      // (gemiden çıkan mermi ekranda geminin ~4 birim üstünde belirmesin)
      const age = Math.max(0, ENEMY_BULLET_LIFE - b.life);
      let dy = 0;
      if (b.y0 !== undefined && age < ENEMY_RISE_T) {
        const k = age / ENEMY_RISE_T;
        dy = (b.y0 - b.y) * (1 - k * k * (3 - 2 * k));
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
        if (age < MUZZLE_AGE && ctx) this.muzzle(b.x, y, b.z, yaw, st.look);
      }
      st.stamp = this.stamp;
      st.x = b.x;
      st.y = y;
      st.z = b.z;
      st.life = b.life;
      const key = st.look;
      switch (key) {
        case 'tracer':
          this.tracer.push(b, yaw, dy);
          break;
        case 'missile':
          this.missile.push(b, yaw, dy);
          break;
        case 'flak':
          this.flak.push(b, this.t * 2.4 + b.x * 1.7 + b.z * 0.9, dy);
          break;
        case 'fan':
          this.plasma.push(b, yaw, dy);
          break;
        default:
          this.shell.push(b, yaw, dy);
      }

      // parıltı: hale + sıcak çekirdek + iz (doğuşta büyür)
      const L = LOOKS[key];
      const grow = Math.min(1, age / GLOW_GROW_T);
      const ph = this.t + st.seed;
      let hs = L.haloSize * (1 + L.pulse * Math.sin(ph * L.pulseHz)) * (0.35 + 0.65 * grow);
      if (L.flicker > 0) hs *= 1 - L.flicker * 0.5 + Math.random() * L.flicker;
      const sn = Math.sin(yaw);
      const cs = Math.cos(yaw);
      const hx = b.x - sn * L.haloBack;
      const hz = b.z - cs * L.haloBack;
      g.push(hx, y - 0.04, hz, 0, hs, hs, L.halo, 0.8);
      g.push(hx, y - 0.02, hz, 0, hs * 0.42, hs * 0.42, L.core, 0.85);
      if (L.tailLen > 0) {
        const len = L.tailLen * grow;
        const back = L.tailBack + len * 0.32;
        g.push(b.x - sn * back, y - 0.05, b.z - cs * back, yaw, L.tailW, len, L.tail, 0.7);
      }
      if (key === 'flak') {
        // dönen halka parıltısı: iki dik uzun parıltı (yıldız/artı) yavaşça döner
        const r = this.t * 2.4 + st.seed;
        g.push(b.x, y - 0.03, b.z, r, 0.28, hs * 1.25, L.halo, 0.55);
        g.push(b.x, y - 0.03, b.z, r + Math.PI / 2, 0.28, hs * 1.25, L.halo, 0.55);
        // ömrünün son ~0.6 sn'si: patlamadan önce hızlanan uyarı yanıp sönmesi
        if (b.life < 0.6) g.push(b.x, y, b.z, 0, hs * 0.9, hs * 0.9, WHITE, 0.5 * (0.5 + 0.5 * Math.sin(this.t * 40)));
      } else if (key === 'missile' && age > 0.04) {
        st.smokeAcc += this.dt * SMOKE_RATE;
        while (st.smokeAcc >= 1) {
          st.smokeAcc -= 1;
          this.queueSmoke(b.x - sn * 0.85 + (Math.random() - 0.5) * 0.12, y, b.z - cs * 0.85 + (Math.random() - 0.5) * 0.12);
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

/** Oyuncu mermileri: 'glide' (motorsuz süzülme bombası, alevsiz) ve 'missile' (motorlu füze, alevli) ayrı ağlarda. */
class PlayerBullets {
  private readonly glide: InstancedBullets;
  private readonly missile: InstancedBullets;

  constructor(scene: Scene) {
    this.glide = new InstancedBullets(buildGlideMesh(scene));
    this.missile = new InstancedBullets(buildRocketMesh(scene));
  }

  sync(list: readonly Bullet[]): void {
    this.glide.begin();
    this.missile.begin();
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
        this.glide.push(b, undefined, dy, GLIDE_PITCH * pk * (b.bay ? 1.4 : 1));
      } else {
        this.missile.push(b);
      }
    }
    this.glide.end();
    this.missile.end();
  }
}

interface Burst {
  fire: ParticleSystem;
  smoke: ParticleSystem;
  sparks: ParticleSystem;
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
const FLARE_COUNT = 6;
const PUFF_COUNT = 6;
const SPLASH_COUNT = 3;
const DEBRIS_COUNT = 4;
const SMOKE_TRAILS = 10;
const FIRE_TRAILS = 5;
const MAX_RINGS = 24;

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

  constructor(private scene: Scene, private tx: FxTextures) {
    this.playerBullets = new PlayerBullets(scene);
    this.enemyBullets = new EnemyBullets(scene, tx, {
      impact: (pos, look) => {
        if (look === 'missile') this.explode(pos.clone(), 0.8, { smoke: false, chain: false });
        else this.hit(pos, look === 'tracer' ? 6 : 9);
      },
      ring: (pos, size, color) => this.ring(pos, size, color, 0.4),
    });

    for (let i = 0; i < BURST_COUNT; i++) this.bursts.push(this.makeBurst(i));
    for (let i = 0; i < HIT_COUNT; i++) this.hits.push(this.makeHit(i));
    for (let i = 0; i < FLARE_COUNT; i++) this.flares.push(this.makeFlare(i));
    for (let i = 0; i < PUFF_COUNT; i++) this.puffs.push(this.makePuff(i));
    for (let i = 0; i < SPLASH_COUNT; i++) this.splashes.push(this.makeSplash(i));
    for (let i = 0; i < DEBRIS_COUNT; i++) this.debrisPool.push(this.makeDebris(i));
    for (let i = 0; i < SMOKE_TRAILS; i++) this.smokeTrails.push(this.makeTrail(i, false));
    for (let i = 0; i < FIRE_TRAILS; i++) this.fireTrails.push(this.makeTrail(i, true));
    for (let i = 0; i < 3; i++) {
      const l = new PointLight(`fxLight${i}`, Vector3.Zero(), scene);
      l.diffuse = new Color3(1, 0.6, 0.25);
      l.specular = new Color3(1, 0.6, 0.25);
      l.range = 18;
      l.intensity = 0;
      this.lights.push({ light: l, t: 99 });
    }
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
    return { fire, smoke, sparks };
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
    for (const ps of [b.fire, b.smoke, b.sparks]) {
      ps.emitter = pos.clone();
    }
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

  flash(pos: Vector3, intensity: number): void {
    const l = this.lights[this.lightIdx++ % this.lights.length]!;
    l.light.position.copyFrom(pos);
    l.light.position.y += 2;
    l.light.intensity = intensity;
    l.t = 0;
  }

  /** Havuzlu yatay şok/köpük halkası; havuz doluysa en eskisi yeniden kullanılır. */
  ring(pos: Vector3, size: number, color = new Color3(1, 0.85, 0.6), dur = 0.55): void {
    let r = this.rings.find((x) => !x.on);
    if (!r) {
      if (this.rings.length < MAX_RINGS) {
        const mesh = MeshBuilder.CreatePlane('ring', { size: 1 }, this.scene);
        mesh.rotation.x = Math.PI / 2;
        mesh.isPickable = false;
        const mat = new StandardMaterial('ringMat', this.scene);
        mat.diffuseTexture = this.tx.ring;
        mat.opacityTexture = this.tx.ring;
        mat.disableLighting = true;
        mat.backFaceCulling = false;
        mesh.material = mat;
        r = { mesh, mat, on: false, t: 0, dur: 1, size: 1 };
        this.rings.push(r);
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
