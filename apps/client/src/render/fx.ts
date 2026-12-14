import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import { PointLight } from '@babylonjs/core/Lights/pointLight';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { ParticleSystem } from '@babylonjs/core/Particles/particleSystem';
import type { Scene } from '@babylonjs/core/scene';
import { ENEMY_BULLET_LIFE, type Bullet } from '@gokpence/shared';
import { DEFAULT_PALETTE, hexToRgb, shotHalo, type RGB } from './palette';
import type { FxTextures } from './textures';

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

function outlineShot(m: Mesh): void {
  m.outlineColor = PLAYER_SHOT_OUTLINE_COLOR;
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

type Rgb = [number, number, number];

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
    this.mesh.thinInstanceCount = this.n;
    this.mesh.thinInstanceBufferUpdated('matrix');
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

/** İz dokusu: üst uç (v=1, füze ucu) sıcak turuncu kor, hemen koyu gri-kahve dumana döner ve sönerken genişler; yanlarda yumuşak kenar. */
function missileTrailTexture(scene: Scene): DynamicTexture {
  const t = new DynamicTexture('tx_mtrail', { width: 32, height: 128 }, scene, true);
  const ctx = t.getContext() as CanvasRenderingContext2D;
  ctx.clearRect(0, 0, 32, 128);
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, 'rgba(255,196,120,0.9)');
  g.addColorStop(0.1, 'rgba(228,150,96,0.72)');
  g.addColorStop(0.3, 'rgba(120,108,104,0.62)');
  g.addColorStop(0.65, 'rgba(92,86,86,0.34)');
  g.addColorStop(1, 'rgba(84,80,82,0)');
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

  constructor(scene: Scene) {
    const plane = MeshBuilder.CreatePlane('eMissileTrail', { size: 1 }, scene);
    plane.rotation.x = Math.PI / 2;
    plane.bakeCurrentTransformIntoVertices();
    const tex = missileTrailTexture(scene);
    const mat = new StandardMaterial('eMissileTrailMat', scene);
    mat.diffuseColor = Color3.Black();
    mat.specularColor = Color3.Black();
    mat.emissiveColor = new Color3(0.9, 0.9, 0.9);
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
    const o = this.n * 16;
    const m = this.buf;
    // RotationY(yaw) x Scale(en, 1, boy) + öteleme: şeridin ucu füzede, gövdesi arkada
    m[o] = c * MTRAIL_WID;
    m[o + 1] = 0;
    m[o + 2] = -s * MTRAIL_WID;
    m[o + 3] = 0;
    m[o + 4] = 0;
    m[o + 5] = 1;
    m[o + 6] = 0;
    m[o + 7] = 0;
    m[o + 8] = s * MTRAIL_LEN;
    m[o + 9] = 0;
    m[o + 10] = c * MTRAIL_LEN;
    m[o + 11] = 0;
    m[o + 12] = b.x + dx - s * MTRAIL_LEN * 0.5;
    m[o + 13] = b.y + dy - 0.05;
    m[o + 14] = b.z + dz - c * MTRAIL_LEN * 0.5;
    m[o + 15] = 1;
    this.n++;
  }

  end(): void {
    this.mesh.thinInstanceCount = this.n;
    this.mesh.thinInstanceBufferUpdated('matrix');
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

/** Düşman mermileri: her `shot` türü kendi ağında (tracer/shell/missile/flak). */
class EnemyBullets {
  private readonly tracer: InstancedBullets;
  private readonly shell: InstancedBullets;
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
  private t = 0;

  constructor(scene: Scene) {
    shotMats.length = 0;
    recolors.length = 0;
    this.trails = new MissileTrails(scene);
    this.tracer = new InstancedBullets(buildTracerMesh(scene));
    this.shell = new InstancedBullets(buildShellMesh(scene));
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
  }

  /** hale renginde dış çizgisi olan mermi ağları (kuyruk lambası hariç) */
  private outlined(): InstancedBullets[] {
    return [this.tracer, this.shell, this.missile, this.flak];
  }

  /** dış çizgi kalınlığı (dünya birimi); renderer ekranda sabit piksel tutmak için verir */
  setOutlineWidth(w: number): void {
    for (const b of this.outlined()) b.mesh.outlineWidth = w;
  }

  /** bölüm rengine göre hale rengini (ve dış çizgiyi) yeniden boyar (harita başında bir kez; kare başına iş yok) */
  setTint(halo: RGB): void {
    shotHaloNow = [halo[0], halo[1], halo[2]];
    for (const r of recolors) paintShot(r, shotHaloNow);
    for (const b of this.outlined()) b.mesh.outlineColor.set(shotHaloNow[0], shotHaloNow[1], shotHaloNow[2]);
  }

  /** nabız (tüm mermiler) ve füze lambası: ~2,6 Hz keskin yanıp sönme */
  tick(dt: number): void {
    this.t += dt;
    const k = 1 + PULSE_AMP * Math.sin(this.t * PULSE_HZ * Math.PI * 2);
    for (const m of shotMats) m.emissiveColor.set(k, k, k);
    const ph = (this.t * LAMP_HZ) % 1;
    const on = ph < 0.35 ? 1 : 0.12;
    this.lampMat.emissiveColor.set(on, on, on);
  }

  /** onExpire: ömrü bitmek üzere olan mermi için (x, y, z) — yalnız görsel sönme kıvılcımı; kare başına en çok EXPIRE_MAX */
  sync(list: readonly Bullet[], onExpire?: (x: number, y: number, z: number) => void, lookupTip?: (b: Bullet, out: Vector3) => boolean): void {
    this.tracer.begin();
    this.shell.begin();
    this.missile.begin();
    this.flak.begin();
    this.lamp.begin();
    this.trails.begin();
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
      const age = ENEMY_BULLET_LIFE - b.life;
      let dx = 0;
      let dy = 0;
      let dz = 0;
      if (age < ENEMY_RISE_T) {
        const k = Math.max(0, age) / ENEMY_RISE_T;
        const smooth = 1 - k * k * (3 - 2 * k);
        if (off) {
          dx = off[0] * smooth;
          dy = (off[1] - b.y) * smooth;
          dz = off[2] * smooth;
        } else if (b.y0 !== undefined) {
          dy = (b.y0 - b.y) * smooth;
        }
      }
      if (onExpire && b.life < EXPIRE_LIFE && expired < EXPIRE_MAX) {
        expired++;
        onExpire(b.x + dx, b.y + dy, b.z + dz);
      }
      switch (b.shot) {
        case 'tracer':
          this.tracer.push(b, undefined, dy, 0, dx, dz);
          break;
        case 'missile':
          this.missile.push(b, undefined, dy, 0, dx, dz);
          this.lamp.push(b, undefined, dy, 0, dx, dz);
          if (b.homing) this.trails.push(b, dy, dx, dz);
          break;
        case 'flak':
          this.flak.push(b, this.t * 2.4 + b.x * 1.7 + b.z * 0.9, dy, 0, dx, dz);
          break;
        default:
          // shot tanımsızsa 'shell'
          this.shell.push(b, undefined, dy, 0, dx, dz);
      }
    }
    this.tracer.end();
    this.shell.end();
    this.missile.end();
    this.flak.end();
    this.lamp.end();
    this.trails.end();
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
  private readonly wing: InstancedBullets;

  constructor(scene: Scene) {
    this.glide = new InstancedBullets(buildGlideMesh(scene));
    this.missile = new InstancedBullets(buildRocketMesh(scene));
    this.wing = new InstancedBullets(buildWingGunMesh(scene));
  }

  /** roket/füze konturu kalınlığı (dünya birimi); renderer ekranda sabit piksel tutmak için her karede verir */
  setOutlineWidth(w: number): void {
    this.glide.mesh.outlineWidth = w;
    this.missile.mesh.outlineWidth = w;
  }

  sync(list: readonly Bullet[]): void {
    this.glide.begin();
    this.missile.begin();
    this.wing.begin();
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
      } else if (b.wingGun) {
        this.wing.push(b);
      } else {
        this.missile.push(b);
      }
    }
    this.glide.end();
    this.missile.end();
    this.wing.end();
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
const METAL_COUNT = 4;
const FLARE_COUNT = 6;
const PUFF_COUNT = 6;
const SPLASH_COUNT = 3;
const DEBRIS_COUNT = 4;
// boss parçaları (en çok 7) kopunca birer duman + alev izi bırakır: havuz o kadar genişletildi
const SMOKE_TRAILS = 16;
const FIRE_TRAILS = 10;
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

  constructor(private scene: Scene, private tx: FxTextures) {
    this.playerBullets = new PlayerBullets(scene);
    this.enemyBullets = new EnemyBullets(scene);

    for (let i = 0; i < BURST_COUNT; i++) this.bursts.push(this.makeBurst(i));
    for (let i = 0; i < HIT_COUNT; i++) this.hits.push(this.makeHit(i));
    for (let i = 0; i < METAL_COUNT; i++) this.metals.push(this.makeMetal(i));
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
