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

/** maske, tuvalin bu katı çözünürlükte boyanır; küçültülürken kenarlar yumuşar */
const SS = 2;

/**
 * Modelin üstten görünüş siluetini (x/z düzlemi) bir kez tuvale çizer. Üçgenler tek renk doldurulur,
 * üst üste binen yüzeyler koyulaşmaz. Kök orijinde ve dönüşsüz olmalı (ölçek dahil edilir).
 *
 * Üçgenler tuval yoluyla değil, küçük bir maskeye doğrudan boyanır: binlerce alt yolu olan tek bir tuval
 * yolu (yeni, 10-20 bin köşeli modeller) tarayıcıda yüzlerce ms sürüyordu (ilk görünüşte takılma).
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
      tris.push(xs[a]!, zs[a]!, xs[b]!, zs[b]!, xs[c]!, zs[c]!);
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
  // maske: SS kat çözünürlükte, piksel merkezi üçgenin içindeyse dolu (sarım yönünden bağımsız birleşim)
  const mw = cw * SS;
  const mh = ch * SS;
  const img = new ImageData(mw, mh);
  const px = img.data;
  const ks = k * SS;
  const padS = PAD * SS;
  for (let i = 0; i < tris.length; i += 6) {
    // tuval üst satırı = +z (burun yukarı); DynamicTexture invertY ile v=1 üst satıra denk gelir
    const ax = padS + (tris[i]! - minX) * ks, ay = mh - padS - (tris[i + 1]! - minZ) * ks;
    const bx = padS + (tris[i + 2]! - minX) * ks, by = mh - padS - (tris[i + 3]! - minZ) * ks;
    const cx = padS + (tris[i + 4]! - minX) * ks, cy = mh - padS - (tris[i + 5]! - minZ) * ks;
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (area === 0) continue;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(mw - 1, Math.ceil(Math.max(ax, bx, cx)));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(mh - 1, Math.ceil(Math.max(ay, by, cy)));
    const sg = area > 0 ? 1 : -1;
    for (let y = y0; y <= y1; y++) {
      const py = y + 0.5;
      for (let x = x0; x <= x1; x++) {
        const qx = x + 0.5;
        const w0 = ((bx - ax) * (py - ay) - (by - ay) * (qx - ax)) * sg;
        if (w0 < 0) continue;
        const w1 = ((cx - bx) * (py - by) - (cy - by) * (qx - bx)) * sg;
        if (w1 < 0) continue;
        const w2 = ((ax - cx) * (py - cy) - (ay - cy) * (qx - cx)) * sg;
        if (w2 < 0) continue;
        px[(y * mw + x) * 4 + 3] = 255;
      }
    }
  }
  const mask = document.createElement('canvas');
  mask.width = mw;
  mask.height = mh;
  mask.getContext('2d')!.putImageData(img, 0, 0);
  const ctx = tex.getContext() as unknown as CanvasRenderingContext2D;
  ctx.clearRect(0, 0, cw, ch);
  ctx.filter = 'blur(2.2px)';
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(mask, 0, 0, cw, ch);
  ctx.filter = 'none';
  tex.update();
  const pad = PAD / k;
  const s: Silhouette = { tex, minX: minX - pad, maxX: maxX + pad, minZ: minZ - pad, maxZ: maxZ + pad };
  cache.set(key, s);
  return s;
}

/** Yatay ağı kameraya doğru `h` birim yükseltir ve aynı oranda küçültür: ekrandaki yeri ve boyu değişmez. */
export function liftToCamera(mesh: TransformNode, cam: Vector3, h: number): void {
  const f = h / (cam.y - mesh.position.y);
  Vector3.LerpToRef(mesh.position, cam, f, mesh.position);
  mesh.scaling.scaleInPlace(1 - f);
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
