import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import { Constants } from '@babylonjs/core/Engines/constants';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import type { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import { OZ_MAX_DROPS, type OzCrystal } from '@gokpence/shared';
import type { FxTextures } from './textures';

/**
 * Öz parçaları: tek thin-instance ağ (en çok OZ_MAX_DROPS örnek), yeşil-turkuaz uzun oktahedron kristal.
 * Kare başına yeni Mesh/Malzeme yok: matris ve renk tamponları yerinde doldurulur.
 * Toplama parıltısı: küçük billboard havuzu (GLINT_POOL), saniyede en çok GLINT_RATE tetiklenir.
 */

const HALF_H = 0.75;
const RADIUS = 0.58;
const GLINT_POOL = 6;
/** toplama parıltısı üst hızı (sn^-1) ve ömrü (sn) */
const GLINT_RATE = 12;
const GLINT_LIFE = 0.28;

/** Kristal gövdesi: 8 yüz, yüz başına ayrı köşe (düz gölgeli görünüm köşe renginden gelir). */
function buildCrystalMesh(scene: Scene): Mesh {
  const top: [number, number, number] = [0, HALF_H, 0];
  const bot: [number, number, number] = [0, -HALF_H, 0];
  const eq: [number, number, number][] = [
    [RADIUS, 0, 0],
    [0, 0, RADIUS],
    [-RADIUS, 0, 0],
    [0, 0, -RADIUS],
  ];
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  // ışık yönü (köşe rengine pişirilir): üst yüzler açık nane, alt yüzler koyu turkuaz
  const L = [-0.4, 0.8, -0.5];
  const ll = Math.hypot(L[0]!, L[1]!, L[2]!);
  const face = (a: number[], b: number[], c: number[]): void => {
    const ux = b[0]! - a[0]!;
    const uy = b[1]! - a[1]!;
    const uz = b[2]! - a[2]!;
    const vx = c[0]! - a[0]!;
    const vy = c[1]! - a[1]!;
    const vz = c[2]! - a[2]!;
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl;
    ny /= nl;
    nz /= nl;
    const k = Math.max(0, Math.min(1, 0.5 + 0.5 * ((nx * L[0]! + ny * L[1]! + nz * L[2]!) / ll)));
    // koyu turkuaz (0.05, 0.5, 0.45) -> açık nane (0.8, 1, 0.9)
    const r = 0.05 + 0.75 * k * k;
    const g = 0.5 + 0.5 * k;
    const bl = 0.45 + 0.45 * k;
    const base = pos.length / 3;
    for (const p of [a, b, c]) {
      pos.push(p[0]!, p[1]!, p[2]!);
      nor.push(nx, ny, nz);
      col.push(r, g, bl, 1);
    }
    idx.push(base, base + 1, base + 2);
  };
  for (let i = 0; i < 4; i++) {
    const a = eq[i]!;
    const b = eq[(i + 1) % 4]!;
    face(top, b, a);
    face(bot, a, b);
  }
  const m = new Mesh('ozCrystal', scene);
  m.setVerticesData(VertexBuffer.PositionKind, pos);
  m.setVerticesData(VertexBuffer.NormalKind, nor);
  m.setVerticesData(VertexBuffer.ColorKind, col);
  m.setIndices(idx);
  return m;
}

interface Glint {
  mesh: Mesh;
  t: number;
  on: boolean;
  dx: number;
  dz: number;
}

export class OzCrystals {
  private readonly mesh: Mesh;
  private readonly mtx = new Float32Array(16 * OZ_MAX_DROPS);
  private readonly cols = new Float32Array(4 * OZ_MAX_DROPS);
  private readonly glints: Glint[] = [];
  private glintIdx = 0;
  private lastGlint = -1;

  constructor(scene: Scene, tx: FxTextures) {
    const mesh = buildCrystalMesh(scene);
    const mat = new StandardMaterial('ozMat', scene);
    mat.diffuseColor = Color3.Black();
    mat.specularColor = Color3.Black();
    mat.emissiveColor = Color3.White();
    mat.disableLighting = true;
    mat.fogEnabled = false;
    mat.backFaceCulling = false;
    mesh.material = mat;
    mesh.thinInstanceSetBuffer('matrix', this.mtx, 16, false);
    mesh.thinInstanceSetBuffer('instanceColor', this.cols, 4, false);
    mesh.thinInstanceCount = 0;
    // örnek yokken çizilmez: Babylon onu örneksiz ağ sayıp instanceColor'lu shader'ı derleyemiyordu (konsol hatası)
    mesh.isVisible = false;
    mesh.alwaysSelectAsActiveMesh = true;
    mesh.isPickable = false;
    this.mesh = mesh;

    const gm = new StandardMaterial('ozGlintMat', scene);
    gm.diffuseTexture = tx.pickupGlow;
    gm.useAlphaFromDiffuseTexture = true;
    gm.diffuseColor = Color3.Black();
    gm.specularColor = Color3.Black();
    gm.emissiveColor = new Color3(0.4, 1, 0.75);
    gm.disableLighting = true;
    gm.backFaceCulling = false;
    gm.fogEnabled = false;
    gm.alphaMode = Constants.ALPHA_ADD;
    for (let i = 0; i < GLINT_POOL; i++) {
      const g = MeshBuilder.CreatePlane(`ozGlint${i}`, { size: 1.6 }, scene);
      g.billboardMode = TransformNode.BILLBOARDMODE_ALL;
      g.material = gm;
      g.alphaIndex = 1003;
      g.isPickable = false;
      g.isVisible = false;
      this.glints.push({ mesh: g, t: 1, on: false, dx: 0, dz: 0 });
    }
  }

  /** Düşen kristalleri (World.crystals) örneklere yazar; mıknatısa yakalanınca (pulled) uzar ve parlar. */
  sync(drops: readonly OzCrystal[], time: number): void {
    const n = Math.min(drops.length, OZ_MAX_DROPS);
    const m = this.mtx;
    const c = this.cols;
    for (let i = 0; i < n; i++) {
      const d = drops[i]!;
      const o = i * 16;
      // saçılırken (hız sönümlenene dek) küçükten büyür
      const pop = Math.min(1, 1.05 - Math.hypot(d.vx, d.vz) * 0.12);
      const pulse = 1 + 0.12 * Math.sin(time * 7 + d.uid * 1.7);
      const pulled = !!d.pulled;
      const sx = pop * pulse * (pulled ? 0.85 : 1);
      const sy = pop * pulse * (pulled ? 1.5 : 1);
      const yaw = time * 2.4 + d.uid * 0.9;
      const cs = Math.cos(yaw);
      const sn = Math.sin(yaw);
      // S x RotationY(yaw) x T (satır vektör düzeni): satır i, i. ölçekle çarpılır
      m[o] = cs * sx;
      m[o + 1] = 0;
      m[o + 2] = -sn * sx;
      m[o + 3] = 0;
      m[o + 4] = 0;
      m[o + 5] = sy;
      m[o + 6] = 0;
      m[o + 7] = 0;
      m[o + 8] = sn * sx;
      m[o + 9] = 0;
      m[o + 10] = cs * sx;
      m[o + 11] = 0;
      m[o + 12] = d.x;
      m[o + 13] = d.y + Math.sin(time * 3 + d.uid) * 0.12;
      m[o + 14] = d.z;
      m[o + 15] = 1;
      const b = (pulled ? 1.6 : 1.05) * (0.9 + 0.2 * Math.sin(time * 6 + d.uid * 2.3));
      const q = i * 4;
      c[q] = b;
      c[q + 1] = b;
      c[q + 2] = b;
      c[q + 3] = 1;
    }
    this.mesh.thinInstanceCount = n;
    this.mesh.isVisible = n > 0;
    this.mesh.thinInstanceBufferUpdated('matrix');
    this.mesh.thinInstanceBufferUpdated('instanceColor');
  }

  /** Toplama parıltısı: `at` oyuncunun konumu; üst hız GLINT_RATE (art arda toplamada parıltı sürekli yanmaz). */
  glint(at: Vector3, time: number): void {
    if (time - this.lastGlint < 1 / GLINT_RATE) return;
    this.lastGlint = time;
    const g = this.glints[this.glintIdx++ % this.glints.length]!;
    g.on = true;
    g.t = 0;
    g.dx = (Math.random() - 0.5) * 0.9;
    g.dz = (Math.random() - 0.5) * 0.9;
    g.mesh.position.set(at.x + g.dx, at.y + 0.2, at.z + g.dz);
    g.mesh.scaling.setAll(0.4);
    g.mesh.visibility = 1;
    g.mesh.isVisible = true;
  }

  /** Parıltıları ilerletir; oyuncuyu izler (dx/dz sabit ofset). */
  update(dt: number, at: Vector3): void {
    for (const g of this.glints) {
      if (!g.on) continue;
      g.t += dt;
      const f = g.t / GLINT_LIFE;
      if (f >= 1) {
        g.on = false;
        g.mesh.isVisible = false;
        continue;
      }
      g.mesh.position.set(at.x + g.dx, at.y + 0.2 + f * 0.5, at.z + g.dz);
      g.mesh.scaling.setAll(0.4 + f * 1.1);
      g.mesh.visibility = 1 - f * f;
    }
  }

  clear(): void {
    this.mesh.thinInstanceCount = 0;
    this.mesh.isVisible = false;
    for (const g of this.glints) {
      g.on = false;
      g.mesh.isVisible = false;
    }
  }
}
