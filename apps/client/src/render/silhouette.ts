import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { Scene } from '@babylonjs/core/scene';
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';

/** gölge dokusunun uzun kenarı (piksel) */
const TEX = 160;
/** kenar yumuşatma payı (piksel) */
const PAD = 10;
const ALPHA = 0.52;

interface Silhouette {
  tex: DynamicTexture;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

const cache = new Map<string, Silhouette>();

/**
 * Modelin üstten görünüş siluetini (x/z düzlemi) bir kez tuvale çizer. Üçgenler tek renk doldurulur,
 * üst üste binen yüzeyler koyulaşmaz. Kök orijinde ve dönüşsüz olmalı (ölçek dahil edilir).
 */
function bake(scene: Scene, key: string, root: TransformNode): Silhouette | null {
  const hit = cache.get(key);
  if (hit) return hit;
  root.computeWorldMatrix(true);
  // ara düğümlerin (GLB ölçek/dönüş düğümleri) dünya matrisi bayat kalmasın: ebeveynden çocuğa sırayla zorla
  for (const n of root.getDescendants(false)) n.computeWorldMatrix(true);
  const tris: number[] = [];
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  const p = new Vector3();
  for (const m of root.getChildMeshes()) {
    if (!m.isEnabled() || m.visibility < 0.5) continue;
    if (m.material && m.material.alpha < 0.9) continue;
    const pos = m.getVerticesData(VertexBuffer.PositionKind);
    const idx = m.getIndices();
    if (!pos || !idx || idx.length < 3) continue;
    const wm: Matrix = m.computeWorldMatrix(true);
    const xs = new Float32Array(pos.length / 3);
    const zs = new Float32Array(pos.length / 3);
    for (let i = 0; i < xs.length; i++) {
      Vector3.TransformCoordinatesFromFloatsToRef(pos[i * 3]!, pos[i * 3 + 1]!, pos[i * 3 + 2]!, wm, p);
      xs[i] = p.x;
      zs[i] = p.z;
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.z < minZ) minZ = p.z;
      if (p.z > maxZ) maxZ = p.z;
    }
    for (let i = 0; i + 2 < idx.length; i += 3) {
      const a = idx[i]!, b = idx[i + 1]!, c = idx[i + 2]!;
      // üst ve alt yüzeyler izdüşümde ters sarımlı: 'nonzero' dolguda birbirini götürmesin diye tek yöne çevir
      const cross = (xs[b]! - xs[a]!) * (zs[c]! - zs[a]!) - (zs[b]! - zs[a]!) * (xs[c]! - xs[a]!);
      if (cross >= 0) tris.push(xs[a]!, zs[a]!, xs[b]!, zs[b]!, xs[c]!, zs[c]!);
      else tris.push(xs[a]!, zs[a]!, xs[c]!, zs[c]!, xs[b]!, zs[b]!);
    }
  }
  if (!tris.length || !Number.isFinite(minX)) return null;
  const w = maxX - minX;
  const d = maxZ - minZ;
  const k = (TEX - PAD * 2) / Math.max(w, d, 0.01);
  const cw = Math.max(8, Math.ceil(w * k) + PAD * 2);
  const ch = Math.max(8, Math.ceil(d * k) + PAD * 2);
  const tex = new DynamicTexture(`sil_${key}`, { width: cw, height: ch }, scene, true);
  tex.hasAlpha = true;
  const ctx = tex.getContext() as unknown as CanvasRenderingContext2D;
  ctx.clearRect(0, 0, cw, ch);
  ctx.filter = 'blur(2.2px)';
  ctx.fillStyle = '#000';
  ctx.beginPath();
  for (let i = 0; i < tris.length; i += 6) {
    // tuval üst satırı = +z (burun yukarı); DynamicTexture invertY ile v=1 üst satıra denk gelir
    ctx.moveTo(PAD + (tris[i]! - minX) * k, ch - PAD - (tris[i + 1]! - minZ) * k);
    ctx.lineTo(PAD + (tris[i + 2]! - minX) * k, ch - PAD - (tris[i + 3]! - minZ) * k);
    ctx.lineTo(PAD + (tris[i + 4]! - minX) * k, ch - PAD - (tris[i + 5]! - minZ) * k);
    ctx.closePath();
  }
  ctx.fill('nonzero');
  ctx.filter = 'none';
  tex.update();
  const pad = PAD / k;
  const s: Silhouette = { tex, minX: minX - pad, maxX: maxX + pad, minZ: minZ - pad, maxZ: maxZ + pad };
  cache.set(key, s);
  return s;
}

/**
 * Modelin siluetinden yere serilen gölge ağı. Model kökü orijinde ve dönüşsüzken çağrılmalı.
 * Siluet çıkarılamazsa null döner (çağıran leke gölgeye düşer).
 */
export function makeSilhouetteShadow(scene: Scene, key: string, root: TransformNode, alpha = ALPHA): Mesh | null {
  const s = bake(scene, key, root);
  if (!s) return null;
  const mesh = new Mesh(`shadow_${key}`, scene);
  const vd = new VertexData();
  vd.positions = [s.minX, 0, s.minZ, s.maxX, 0, s.minZ, s.maxX, 0, s.maxZ, s.minX, 0, s.maxZ];
  vd.indices = [0, 2, 1, 0, 3, 2];
  vd.normals = [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0];
  vd.uvs = [0, 0, 1, 0, 1, 1, 0, 1];
  vd.applyToMesh(mesh);
  const mat = new StandardMaterial(`shadowMat_${key}`, scene);
  mat.diffuseTexture = s.tex;
  mat.opacityTexture = s.tex;
  mat.useAlphaFromDiffuseTexture = true;
  mat.diffuseColor = Color3.Black();
  mat.specularColor = Color3.Black();
  mat.emissiveColor = Color3.Black();
  mat.disableLighting = true;
  mat.backFaceCulling = false;
  mat.alpha = alpha;
  mat.zOffset = -2;
  mesh.material = mat;
  mesh.isPickable = false;
  mesh.alwaysSelectAsActiveMesh = true;
  return mesh;
}
