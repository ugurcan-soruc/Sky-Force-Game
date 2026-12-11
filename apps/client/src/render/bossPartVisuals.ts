import { Constants } from '@babylonjs/core/Engines/constants';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import { partRingColor, type PartView } from './bossParts';

const PART_OUTLINE_COLOR = new Color3(0.08, 0.02, 0.03);
const PART_OUTLINE_WIDTH = 0.06;

let craterMat: StandardMaterial | null = null;
let housingMat: StandardMaterial | null = null;
let darkSteelMat: StandardMaterial | null = null;
let accentMat: StandardMaterial | null = null;

function ensureSharedMats(scene: Scene): {
  crater: StandardMaterial;
  housing: StandardMaterial;
  steel: StandardMaterial;
  accent: StandardMaterial;
} {
  if (!craterMat || craterMat.getScene() !== scene) {
    craterMat = new StandardMaterial('bossPartCraterMat', scene);
    craterMat.diffuseColor = new Color3(0.08, 0.07, 0.07);
    craterMat.specularColor = new Color3(0.04, 0.04, 0.04);
    craterMat.emissiveColor = new Color3(0.18, 0.04, 0.01);
  }
  if (!housingMat || housingMat.getScene() !== scene) {
    housingMat = new StandardMaterial('bossPartHousingMat', scene);
    housingMat.diffuseColor = new Color3(0.32, 0.34, 0.38);
    housingMat.specularColor = new Color3(0.25, 0.25, 0.28);
    housingMat.emissiveColor = new Color3(0.04, 0.04, 0.05);
  }
  if (!darkSteelMat || darkSteelMat.getScene() !== scene) {
    darkSteelMat = new StandardMaterial('bossPartSteelMat', scene);
    darkSteelMat.diffuseColor = new Color3(0.14, 0.15, 0.18);
    darkSteelMat.specularColor = new Color3(0.3, 0.3, 0.32);
  }
  if (!accentMat || accentMat.getScene() !== scene) {
    accentMat = new StandardMaterial('bossPartAccentMat', scene);
    accentMat.diffuseColor = Color3.Black();
    accentMat.emissiveColor = new Color3(1, 0.42, 0.12);
    accentMat.disableLighting = true;
  }
  return { crater: craterMat, housing: housingMat, steel: darkSteelMat, accent: accentMat };
}

/** GLB içinde karşılık gelen `taret_*` düğümü olmayan parçalar (bomb_bay, tubes, vls) için zırhlı 3B modül kurar. */
function buildSyntheticModule(scene: Scene, root: TransformNode, p: PartView, baseScale: number, kind: string): TransformNode {
  const mats = ensureSharedMats(scene);
  const k = 1 / baseScale;
  const r = Math.max(0.55, p.radius * 0.72) * k;
  const holder = new TransformNode(`partMod_${kind}_${p.id}`, scene);
  holder.parent = root;
  holder.position.set(p.lx, Math.max(0.14, p.ly - 0.18), p.lz);

  const addBox = (name: string, w: number, h: number, d: number, x: number, y: number, z: number, mat: StandardMaterial) => {
    const m = MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene);
    m.position.set(x, y, z);
    m.material = mat;
    m.parent = holder;
    m.isPickable = false;
    m.alwaysSelectAsActiveMesh = true;
    return m;
  };

  if (p.id === 'tubes') {
    // ikiz torpido yuvası
    addBox('tubes_base', r * 1.45, r * 0.42, r * 1.5, 0, r * 0.2, 0, mats.housing);
    for (const sx of [-0.36, 0.36]) {
      const c = MeshBuilder.CreateCylinder('tube', { height: r * 1.55, diameter: r * 0.36, tessellation: 10 }, scene);
      c.rotation.x = Math.PI / 2;
      c.position.set(sx * r, r * 0.44, 0.1 * r);
      c.material = mats.steel;
      c.parent = holder;
      c.isPickable = false;
      c.alwaysSelectAsActiveMesh = true;
    }
    addBox('tubes_glow', r * 0.65, r * 0.1, r * 0.5, 0, r * 0.45, -r * 0.15, mats.accent);
  } else if (p.id === 'vls') {
    // çok hücreli dikey füze bataryası
    addBox('vls_frame', r * 1.55, r * 0.46, r * 1.55, 0, r * 0.22, 0, mats.housing);
    for (const sx of [-0.36, 0.36]) {
      for (const sz of [-0.36, 0.36]) {
        addBox('vls_cell', r * 0.42, r * 0.18, r * 0.42, sx * r, r * 0.5, sz * r, mats.steel);
      }
    }
    addBox('vls_core', r * 0.28, r * 0.2, r * 0.28, 0, r * 0.52, 0, mats.accent);
  } else {
    // bomb_bay / genel zırhlı pod
    addBox('bay_hull', r * 1.65, r * 0.42, r * 1.75, 0, r * 0.2, 0, mats.housing);
    addBox('bay_door_l', r * 0.72, r * 0.16, r * 1.3, -r * 0.42, r * 0.44, 0, mats.steel);
    addBox('bay_door_r', r * 0.72, r * 0.16, r * 1.3, r * 0.42, r * 0.44, 0, mats.steel);
    addBox('bay_core', r * 0.42, r * 0.18, r * 0.9, 0, r * 0.46, 0, mats.accent);
  }

  return holder;
}

/**
 * Her boss parçası için:
 * - düğümü olmayan parçalara prosedürel 3B modül ekler,
 * - parça mesh'lerine net kontur uygular (gövdeden ayrılsın),
 * - canlı parça hedef halkası (p.ring) ve koptuktan sonra kalan yanık krater yuvası (p.crater) oluşturur.
 */
export function decoratePartViews(
  scene: Scene,
  root: TransformNode,
  parts: PartView[],
  baseScale: number,
  kind: string,
): void {
  const mats = ensureSharedMats(scene);
  const invScale = 1 / baseScale;
  const [cr, cg, cb] = partRingColor(1);

  for (const p of parts) {
    if (p.nodes.length === 0) {
      p.nodes.push(buildSyntheticModule(scene, root, p, baseScale, kind));
    }

    const meshSet = new Set<AbstractMesh>();
    for (const n of p.nodes) {
      if (n instanceof Mesh && n.getTotalVertices() > 0) meshSet.add(n);
      for (const child of n.getChildMeshes()) meshSet.add(child);
    }
    p.partMeshes = [...meshSet];

    for (const m of p.partMeshes) {
      if (!(m instanceof Mesh) || m.getTotalVertices() < 8) continue;
      m.computeWorldMatrix(true);
      const wm = m.getWorldMatrix();
      const sc = Math.hypot(wm.m[0]!, wm.m[1]!, wm.m[2]!) || baseScale;
      m.outlineWidth = PART_OUTLINE_WIDTH / sc;
      m.outlineColor = PART_OUTLINE_COLOR;
      m.renderOutline = true;
      m.alwaysSelectAsActiveMesh = true;
    }

    // canlı parça hedef halkası: gövdeden ayrışan parlak halka
    const rLocal = Math.max(0.6, p.radius * 0.92) * invScale;
    const ringMat = new StandardMaterial(`partRingMat_${kind}_${p.id}`, scene);
    ringMat.diffuseColor = Color3.Black();
    ringMat.specularColor = Color3.Black();
    ringMat.emissiveColor = new Color3(cr, cg, cb);
    ringMat.disableLighting = true;
    ringMat.alpha = 0.72;
    ringMat.alphaMode = Constants.ALPHA_ADD;

    const ring = MeshBuilder.CreateTorus(
      `partRing_${kind}_${p.id}`,
      { diameter: rLocal * 2, thickness: Math.max(0.06, 0.1 * invScale), tessellation: 24 },
      scene,
    );
    ring.parent = root;
    ring.position.set(p.lx, Math.max(0.12, p.ly - 0.18), p.lz);
    ring.material = ringMat;
    ring.isPickable = false;
    ring.alwaysSelectAsActiveMesh = true;
    p.ring = ring;
    p.ringMat = ringMat;

    // kopunca görünür olan kömürleşmiş krater yuvası
    const crater = MeshBuilder.CreateCylinder(
      `partCrater_${kind}_${p.id}`,
      { diameterTop: rLocal * 1.55, diameterBottom: rLocal * 1.7, height: 0.16 * invScale, tessellation: 12 },
      scene,
    );
    crater.parent = root;
    crater.position.set(p.lx, Math.max(0.08, p.ly - 0.28), p.lz);
    crater.material = mats.crater;
    crater.isPickable = false;
    crater.alwaysSelectAsActiveMesh = true;
    crater.setEnabled(false);
    p.crater = crater;
  }
}

/** Çekirdek fazı açıldığında (e.core === true) zayıf noktayı belirginleştiren hedef halkası kurar. */
export function buildBossCoreRing(
  scene: Scene,
  root: TransformNode,
  atLocal: Vector3,
  radius: number,
  baseScale: number,
  kind: string,
): { mesh: Mesh; mat: StandardMaterial } {
  const k = 1 / baseScale;
  const rLocal = Math.max(0.75, radius * 0.95) * k;
  const mat = new StandardMaterial(`bossCoreRingMat_${kind}`, scene);
  mat.diffuseColor = Color3.Black();
  mat.specularColor = Color3.Black();
  mat.emissiveColor = new Color3(1, 0.32, 0.12);
  mat.disableLighting = true;
  mat.alpha = 0.85;
  mat.alphaMode = Constants.ALPHA_ADD;

  const mesh = MeshBuilder.CreateTorus(
    `bossCoreRing_${kind}`,
    { diameter: rLocal * 2, thickness: Math.max(0.08, 0.14 * k), tessellation: 28 },
    scene,
  );
  mesh.parent = root;
  mesh.position.set(atLocal.x, atLocal.y + 0.25 * k, atLocal.z);
  mesh.material = mat;
  mesh.isPickable = false;
  mesh.alwaysSelectAsActiveMesh = true;
  mesh.setEnabled(false);
  return { mesh, mat };
}

/** Dış dünya uzayından koparılmış kök düğümün içine parça mesh'lerinin görsel klonlarını yerleştirir. */
export function clonePartMeshesIntoDetached(
  scene: Scene,
  part: PartView,
  detachedRoot: TransformNode,
  overlayColor: Color3,
): number {
  detachedRoot.computeWorldMatrix(true);
  const invDetached = Matrix.Invert(detachedRoot.getWorldMatrix());
  const tmpS = new Vector3();
  const tmpQ = detachedRoot.rotationQuaternion ?? undefined;
  const tmpP = new Vector3();
  let cloned = 0;

  for (const src of part.partMeshes) {
    if (!(src instanceof Mesh) || src.getTotalVertices() === 0) continue;
    src.computeWorldMatrix(true);
    const localM = src.getWorldMatrix().multiply(invDetached);
    const c = src.clone(`detached_${part.id}_${cloned}`, detachedRoot, true);
    if (!c) continue;
    const q = c.rotationQuaternion ?? (tmpQ ? tmpQ.clone() : undefined);
    const rotQ = q ?? c.rotation.toQuaternion();
    localM.decompose(tmpS, rotQ, tmpP);
    c.position.copyFrom(tmpP);
    c.rotationQuaternion = rotQ;
    c.scaling.copyFrom(tmpS);
    c.setEnabled(true);
    c.isVisible = true;
    c.isPickable = false;
    c.renderOutline = false;
    c.alwaysSelectAsActiveMesh = true;
    c.renderOverlay = true;
    c.overlayColor = overlayColor;
    c.overlayAlpha = 0.35;
    cloned++;
  }

  if (cloned === 0) {
    const mats = ensureSharedMats(scene);
    const chunk = MeshBuilder.CreateBox(`detached_chunk_${part.id}`, { size: Math.max(0.6, part.radius * 0.75) }, scene);
    chunk.parent = detachedRoot;
    chunk.material = mats.housing;
    chunk.isPickable = false;
    chunk.renderOverlay = true;
    chunk.overlayColor = overlayColor;
    chunk.overlayAlpha = 0.45;
    cloned = 1;
  }

  return cloned;
}
