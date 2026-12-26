import { BOOT_SPAN, bootSpan } from '../game/bootProgress';
import type { AssetContainer } from '@babylonjs/core/assetContainer';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import { LoadAssetContainerAsync } from '@babylonjs/core/Loading/sceneLoader';
import type { Material } from '@babylonjs/core/Materials/material';
import type { UniformBuffer } from '@babylonjs/core/Materials/uniformBuffer';
import { MaterialPluginBase } from '@babylonjs/core/Materials/materialPluginBase';
import { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { BaseTexture } from '@babylonjs/core/Materials/Textures/baseTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import { ENEMIES, enemyScale } from '@gokpence/shared';
import { setPartOutlines } from './bossPartVisuals';
import { installNetRetry, withRetry } from './netRetry';
import { DEFAULT_PALETTE, hexToRgb, hullTintAmount, tintHull, type EnemyPalette, type RGB } from './palette';
import { outlinesEnabled, setOutlineBiome } from './quality';
import { propBlurTexture } from './textures';

/**
 * Modeller. `public/models/manifest.json` içinde kaydı olan model GLB'den yüklenir,
 * olmayanlar için aşağıdaki kodla üretilen yer tutucular kullanılır (ölçek ve yön aynı:
 * burun +Z, yukarı +Y, 1 birim ≈ 3 m).
 */

export interface ManifestEntry {
  file: string;
  /** hedef boy (en uzun kenar, birim) */
  size: number;
  rotY?: number;
  y?: number;
}

let manifest: Record<string, ManifestEntry> = {};
/** zemin dekoru (ağaç, ev, kaya...): tür → GLB dosyaları. Varsa hazır doğa paketinin yerine geçer. */
/** light: modele özel parlaklık çarpanı (otomatik parlatmanın üstüne; ör. mosque_1: tepeden düz çatısı tam güneş alıp parlıyordu) */
/**
 * light: parlaklık çarpanı, scale: türün standart boyuna göre ölçek (ör. tıknaz değirmen kule boyuna çekilince fazla geniş kalıyordu),
 * rotY: modelin dönüşü (derece; ör. iskele yerleşimi x boyunca uzun model bekler)
 */
let decorManifest: Partial<Record<DecorKind, { file: string; light?: number; scale?: number; rotY?: number }[]>> = {};
const containers = new Map<string, AssetContainer>();
/** oyuncu uçağı ve dost mühimmat modelleri (parlaması korunur) */
const PLAYER_MODELS = new Set(['tb2', 'tb3', 'akinci', 'kizilelma', 'k2', 'mam_l', 'iha122', 'tolun', 'iha300', 'gokdogan', 'teber']);
/** düşman GLB'lerinde güneş yansıması payı (PBR varsayılanı 1) */
const ENEMY_SPECULAR = 0.3;

export async function loadModelManifest(scene: Scene): Promise<void> {
  installNetRetry();
  try {
    const json = await withRetry(async () => {
      const res = await fetch('models/manifest.json', { cache: 'no-cache' });
      if (!res.ok || !(res.headers.get('content-type') ?? '').includes('json')) return null;
      return (await res.json()) as { models?: Record<string, ManifestEntry>; decor?: typeof decorManifest };
    });
    if (!json) return;
    manifest = json.models ?? {};
    decorManifest = json.decor ?? {};
  } catch {
    manifest = {};
  }
  const load = async ([name, m]: [string, ManifestEntry]): Promise<void> => {
    try {
      const c = await LoadAssetContainerAsync(`models/${m.file}`, scene);
      // Düşman modellerinde güneş parlaması kısılır: ortam yansıması (IBL) olmadan pürüzlü PBR yüzeydeki beyaz
      // parlama tepeden bakan kamerada modeli gri-soluk gösteriyordu (hücumbot). Oyuncu uçakları parlak kalır.
      if (!PLAYER_MODELS.has(name)) {
        for (const mat of c.materials) {
          if (!(mat instanceof PBRMaterial)) continue;
          mat.specularIntensity = ENEMY_SPECULAR;
          // palet gövde tonu: damar/çekirdek (ortak malzemeyle değişir) ve kendiliğinden ışıyan parçalar hariç
          const em = mat.emissiveColor;
          // (gövde malzemeleri de `gp_kovan_govde` gibi "kovan_" taşır; yalnız damar ve çekirdek ayıklanır)
          if (/kovan_(damar|cekirdek)/i.test(mat.name) || mat.emissiveTexture || em.r + em.g + em.b > 0.15) continue;
          const h = { mat, orig: [mat.albedoColor.r, mat.albedoColor.g, mat.albedoColor.b] as RGB, textured: !!mat.albedoTexture };
          hullMats.push(h);
          tintHullMat(h);
        }
      }
      if (!PLAYER_MODELS.has(name)) mergeContainerSiblings(c, scene);
      containers.set(name, c);
    } catch (e) {
      console.warn(`Model yüklenemedi: ${m.file}`, e);
    }
  };
  const all = Object.entries(manifest);
  let done = 0;
  await Promise.all(all.map((e) => load(e).then(() => bootSpan(BOOT_SPAN.models, ++done, all.length))));
}

/** birleştirmeye girmeyen düğümler: dönen/bağlı/kopan parçalar ve alev çıkış noktası */
const UNMERGEABLE = /(^|_)(rotorx?|taret|parca|nozul)(_|$)/i;
/** dekor modelinde göbeği etrafında dönen rotor düğümü (rüzgâr türbini `TURBIN_1_rotor`; çok malzemeli düğümün `_primitiveN` parçaları dahil) */
const ROTOR_DECOR = /(^|_)rotor(_|$)/i;

/**
 * GLB örneklenmeden önce (şablonda bir kez): aynı ebeveyn altındaki, aynı malzemeli yaprak parçaları (glTF primitive'leri)
 * tek modelde birleştirir. Düşman başına çizim çağrısı parça sayısından malzeme sayısına iner (sürü dronu 9 → 4, jet 13 → 5);
 * konturlu modelde kazanç iki katıdır. Parçalar ebeveyn uzayında birleştiği için görünüm aynı kalır.
 * Dokunulmayanlar: rotor_/taret_/parca_/nozul düğümleri, animasyon hedefleri, çocuklu mesh'ler, iskelet/morf taşıyanlar.
 */
function mergeContainerSiblings(c: AssetContainer, scene: Scene): void {
  const animated = new Set<unknown>();
  for (const g of c.animationGroups) for (const ta of g.targetedAnimations) animated.add(ta.target);
  const groups = new Map<string, Mesh[]>();
  for (const m of c.meshes) {
    if (!(m instanceof Mesh) || m.getTotalVertices() === 0 || !m.parent || !m.material) continue;
    if (animated.has(m) || UNMERGEABLE.test(m.name) || m.getChildren().length > 0 || m.skeleton || m.morphTargetManager) continue;
    const k = `${m.parent.uniqueId}:${m.material.uniqueId}`;
    const g = groups.get(k);
    if (g) g.push(m);
    else groups.set(k, [m]);
  }
  for (const g of groups.values()) {
    if (g.length < 2) continue;
    const first = g[0]!;
    const parent = first.parent as TransformNode;
    // ebeveynden ayrılınca yerel dönüşüm dünya dönüşümü olur: birleşik köşeler ebeveyn uzayında kalır
    for (const m of g) m.parent = null;
    let merged: Mesh | null = null;
    try {
      merged = Mesh.MergeMeshes(g, false, true);
    } catch {
      merged = null;
    }
    if (!merged) {
      for (const m of g) m.parent = parent;
      continue;
    }
    // MergeMeshes sahneye ekler: şablon sahnede çizilmesin, kapsayıcıya taşınır
    scene.removeMesh(merged);
    if (merged.geometry) {
      scene.removeGeometry(merged.geometry);
      c.geometries.push(merged.geometry);
    }
    merged.name = first.name;
    merged.parent = parent;
    merged.isPickable = first.isPickable;
    merged.receiveShadows = first.receiveShadows;
    for (const m of g) {
      const i = c.meshes.indexOf(m);
      if (i >= 0) c.meshes.splice(i, 1);
      const gi = m.geometry ? c.geometries.indexOf(m.geometry) : -1;
      if (gi >= 0) c.geometries.splice(gi, 1);
      m.dispose(false, false);
    }
    c.meshes.push(merged);
  }
}

/**
 * Manifest'teki bir GLB'yi (ör. 'k2': Kızılelma'nın kamikaze İHA'sı) manifest boyunda, burun +Z, tek bir
 * çok malzemeli ağa birleştirir: mermi gibi binlerce kopyası ince örnekle (thin instance) çizilecek modeller için.
 * Model yoksa null (çağıran yer tutucu ağı kullanır).
 */
export function buildMergedGlb(scene: Scene, name: string): Mesh | null {
  const root = new TransformNode(`${name}_merge`, scene);
  if (!instantiateGlb(name, root)) {
    root.dispose();
    return null;
  }
  const parts: Mesh[] = [];
  for (const m of root.getChildMeshes(false)) {
    if (!(m instanceof Mesh) || m.getTotalVertices() === 0) continue;
    m.computeWorldMatrix(true);
    parts.push(m);
  }
  let merged: Mesh | null = null;
  try {
    // dünya dönüşümü (ölçek, ortalama, rotY) köşelere işlenir; kök orijinde olduğu için sonuç model uzayında kalır
    merged = parts.length ? Mesh.MergeMeshes(parts, false, true, undefined, false, true) : null;
  } catch {
    merged = null;
  }
  if (merged) {
    merged.name = `${name}_birlesik`;
    merged.parent = null;
  }
  root.dispose();
  return merged;
}

/** GLB modeli varsa örnekler, boyutunu ve yönünü manifest kaydına göre ayarlar. */
function instantiateGlb(name: string, parent: TransformNode): boolean {
  const c = containers.get(name);
  const m = manifest[name];
  if (!c || !m) return false;
  const inst = c.instantiateModelsToScene((n) => `${name}_${n}`, false, { doNotInstantiate: true });
  const holder = new TransformNode(`${name}_glb`, parent.getScene());
  holder.parent = parent;
  for (const r of inst.rootNodes) (r as TransformNode).parent = holder;
  const meshes = holder.getChildMeshes();
  let min = new Vector3(Infinity, Infinity, Infinity);
  let max = new Vector3(-Infinity, -Infinity, -Infinity);
  for (const me of meshes) {
    me.computeWorldMatrix(true);
    const b = me.getBoundingInfo().boundingBox;
    min = Vector3.Minimize(min, b.minimumWorld);
    max = Vector3.Maximize(max, b.maximumWorld);
  }
  const ext = max.subtract(min);
  const longest = Math.max(ext.x, ext.y, ext.z) || 1;
  const s = m.size / longest;
  holder.scaling.setAll(s);
  const center = min.add(max).scale(0.5);
  // Kara hedefleri (tank vb.) tabanından zemine oturur; ortalanınca alt yarısı yerin içinde kalıyordu.
  // Uçan ve yüzen modeller dikeyde ortalanır (gemide su çizgisi manifest y ile ayarlanır).
  const baseY = GROUND_IDS.has(name) ? -min.y * s : -center.y * s;
  holder.position.set(-center.x * s, baseY + (m.y ?? 0), -center.z * s);
  holder.rotation.y = m.rotY ?? 0;
  // GLB'deki animasyonlar (TB3 pervanesi, hücumbot tareti...) döngüde oynar.
  // Süresi 0 olanlar (tek karelik poz) atlanır; her örnek farklı karede başlar ki aynı türler senkron dönmesin.
  for (const g of inst.animationGroups) {
    if (g.to - g.from <= 0) {
      g.dispose();
      continue;
    }
    g.start(true, 1, g.from, g.to);
    g.goToFrame(g.from + Math.random() * (g.to - g.from));
  }
  holder.onDisposeObservable.addOnce(() => {
    for (const g of inst.animationGroups) g.dispose();
  });
  return true;
}

/** su hattı köpüğü düz çokgenlerinin GLB yüksekliği (Blender betikleri zw=0.05-0.10, parlak kat +0.03): bu aralıktaki köşeler sayılmaz */
const FOAM_Y0 = 0.04;
const FOAM_Y1 = 0.14;
const beamCache = new Map<string, readonly [number, number]>();

/**
 * Gemi GLB'sinin köpük (dalga) hariç yatay sınırı: [min x, max x], kök uzayında (kökün ölçeği dahil, kök orijinde).
 * Köpük gövdeye birleştirilmiş düz çokgenler olduğundan ada göre ayrılamaz; GLB'nin su hattına yakın dar yükseklik
 * bandındaki köşeler atlanır. Dümen suyu genişliği ve duman konumu bu sınırdan hesaplanır (köpükle korvet 6.6 yerine 9.5 çıkıyordu).
 * Yerleştirilmiş GLB yoksa null. Tür başına bir kez hesaplanır.
 */
export function glbHullBeam(root: TransformNode, kind: string): readonly [number, number] | null {
  const cached = beamCache.get(kind);
  if (cached) return cached;
  const holder = root.getChildTransformNodes(true).find((n) => n.name === `${kind}_glb`);
  if (!holder) return null;
  root.computeWorldMatrix(true);
  holder.computeWorldMatrix(true);
  const invHolder = holder.getWorldMatrix().clone().invert();
  const m = new Matrix();
  let lo = Infinity;
  let hi = -Infinity;
  for (const me of holder.getChildMeshes()) {
    const pos = me.getVerticesData(VertexBuffer.PositionKind);
    if (!pos) continue;
    me.computeWorldMatrix(true);
    const w = me.getWorldMatrix();
    w.multiplyToRef(invHolder, m);
    const mw = w.m;
    const mh = m.m;
    for (let i = 0; i < pos.length; i += 3) {
      const x = pos[i]!;
      const y = pos[i + 1]!;
      const z = pos[i + 2]!;
      const ly = x * mh[1]! + y * mh[5]! + z * mh[9]! + mh[13]!;
      if (ly > FOAM_Y0 && ly < FOAM_Y1) continue;
      const wx = x * mw[0]! + y * mw[4]! + z * mw[8]! + mw[12]!;
      if (wx < lo) lo = wx;
      if (wx > hi) hi = wx;
    }
  }
  if (!(hi - lo > 0.2)) return null;
  const beam = [lo, hi] as const;
  beamCache.set(kind, beam);
  return beam;
}

// ---------------------------------------------------------------- yardımcılar

const matCache = new Map<string, StandardMaterial>();

/** Köşe renkleri kullanan, hafif parlak ortak malzeme */
export function vertexColorMat(scene: Scene, spec = 0.25, gloss = 24): StandardMaterial {
  const key = `vc_${spec}_${gloss}`;
  let m = matCache.get(key);
  if (!m) {
    m = new StandardMaterial(key, scene);
    m.diffuseColor = Color3.White();
    m.specularColor = new Color3(spec, spec, spec);
    m.specularPower = gloss;
    matCache.set(key, m);
  }
  return m;
}

export function emissiveMat(scene: Scene, name: string, color: Color3, intensity = 1): StandardMaterial {
  const key = `em_${name}`;
  let m = matCache.get(key);
  if (!m) {
    m = new StandardMaterial(key, scene);
    m.diffuseColor = Color3.Black();
    m.specularColor = Color3.Black();
    m.emissiveColor = color.scale(intensity);
    m.disableLighting = true;
    matCache.set(key, m);
  }
  return m;
}

const palRgb = (h: string) => {
  const c = hexToRgb(h);
  return new Color3(c[0], c[1], c[2]);
};

/** Kovan enfeksiyonu: tüm düşmanlarda ortak, nabız gibi atan parıltı. Renkler bölüm paletinden (applyEnemyPalette). */
export const infection = {
  veins: null as StandardMaterial | null,
  core: null as StandardMaterial | null,
  /** güncel bölüm paletinin damar/çekirdek rengi (boss klonları da bunu izler) */
  veinColor: palRgb(DEFAULT_PALETTE.vein),
  coreColor: palRgb(DEFAULT_PALETTE.core),
  update(t: number) {
    const p = 0.65 + 0.35 * Math.sin(t * 4.2);
    if (this.veins) this.veins.emissiveColor = this.veinColor.scale(0.6 + p * 0.9);
    if (this.core) this.core.emissiveColor = this.coreColor.scale(0.8 + p * 1.2);
  },
};

function infectionMats(scene: Scene): { veins: StandardMaterial; core: StandardMaterial } {
  if (!infection.veins) infection.veins = emissiveMat(scene, 'kovan_veins', infection.veinColor);
  if (!infection.core) infection.core = emissiveMat(scene, 'kovan_core', infection.coreColor);
  return { veins: infection.veins, core: infection.core! };
}

/** düşman GLB gövde malzemeleri (konteyner başına paylaşılır) ve özgün albedo'ları; palet değişince özgünden yeniden tonlanır */
const hullMats: { mat: PBRMaterial; orig: RGB; textured: boolean }[] = [];
let curPalette: EnemyPalette = DEFAULT_PALETTE;

function tintHullMat(h: (typeof hullMats)[number]): void {
  const t = tintHull(h.orig, hexToRgb(curPalette.hull), hullTintAmount(curPalette), h.textured);
  h.mat.albedoColor.copyFromFloats(t[0], t[1], t[2]);
  h.mat.directIntensity = hullGain(h.mat);
}

/** düşman gövdelerinin doğrudan ışık kazancı (gökyüzü temasına göre: kapalı/fırtına/alacakaranlıkta düşman soluk kalmasın) */
let enemyLightGain = 1;
export function setEnemyLightGain(g: number): void {
  enemyLightGain = g;
  for (const h of hullMats) h.mat.directIntensity = hullGain(h.mat);
}

/** kara düşmanı gövdeleri: zemin dokusuyla karışmasın diye ışık kazancı ve kontur kalınlığı bu çarpanlarla artar */
const GROUND_LIGHT_MUL = 1.3;
const GROUND_OUTLINE_MUL = 1.6;
const groundHullMats = new Set<Material>();
const hullGain = (m: Material): number => enemyLightGain * (groundHullMats.has(m) ? GROUND_LIGHT_MUL : 1);

/** kara düşmanının GLB gövde malzemelerini aydınlatır (modelin ilk kurulumunda bir kez; kalite katmanından bağımsız) */
export function brightenGroundHulls(meshes: readonly AbstractMesh[]): void {
  for (const m of meshes) {
    const mat = m.material;
    if (!mat || groundHullMats.has(mat)) continue;
    const h = hullMats.find((x) => x.mat === mat);
    if (!h) continue;
    groundHullMats.add(mat);
    h.mat.directIntensity = hullGain(mat);
  }
}

/** düşman kontur kalınlığı (dünya birimi; ~2-3 piksel), rengi ve konturlanacak en küçük ağ boyu */
export const ENEMY_OUTLINE_WIDTH = 0.06;
const ENEMY_OUTLINE_DARK: RGB = [0.015, 0.02, 0.035];
/** tüm düşman ağları bu nesneyi paylaşır: yerinde değişince konturlar hemen yeni rengi alır */
const ENEMY_OUTLINE_COLOR = new Color3(...ENEMY_OUTLINE_DARK);
const ENEMY_OUTLINE_MIN = 0.5;

/** gökyüzü temasına göre kontur rengi (loş gökte açık kontur koyu zeminde siluet verir; yoksa varsayılan koyu) */
export function setEnemyOutlineColor(c: readonly [number, number, number] | undefined): void {
  const [r, g, b] = c ?? ENEMY_OUTLINE_DARK;
  ENEMY_OUTLINE_COLOR.set(r, g, b);
}

/** konturlu düşman ağları → kalınlık çarpanı / dünya ölçeği (kalınlık sonradan değişince ağlar güncellensin) */
const outlinedEnemy = new Map<Mesh, number>();
let enemyOutlineW = ENEMY_OUTLINE_WIDTH;

/** düşman kontur kalınlığı (dünya birimi): konturlu tüm ağlara ve sonra konturlanacaklara uygulanır */
export function setEnemyOutlineWidth(w: number): void {
  if (Math.abs(w - enemyOutlineW) < enemyOutlineW * 0.02) return;
  enemyOutlineW = w;
  for (const [m, inv] of outlinedEnemy) m.outlineWidth = w * inv;
}

/**
 * Düşman ağlarına ince koyu kontur (OutlineRenderer): açık kum/kasaba üstünde açık gri gövde zeminden ayrılır.
 * Genişlik yerel uzayda uygulandığı için ağın dünya ölçeğine bölünür. Küçük parçalar, saydam (pervane bulanıklığı) ve
 * normalsiz ağlar atlanır. Çağrıdan önce kök dünya matrisi güncel olmalı (acquire'da kök orijinde). Kara düşmanında kontur
 * GROUND_OUTLINE_MUL kat kalındır. Ağlar kontur kapalıyken de kaydedilir: kontur kuralı biyoma bağlı (setEnemyOutlineBiome),
 * önceden hazırlanmış/havuzdaki kopyalar bölüm değişince açılıp kapanır.
 */
export function outlineEnemyMeshes(meshes: readonly AbstractMesh[], ground = false): void {
  const on = outlinesEnabled(); // kapalı katmanda kontur mesh'i ikinci kez çizdirmez
  const mul = ground ? GROUND_OUTLINE_MUL : 1;
  for (const m of meshes) {
    if (!(m instanceof Mesh) || m.getTotalVertices() < 12) continue;
    if (m.material && m.material.alpha < 0.9) continue;
    if (!m.isVerticesDataPresent(VertexBuffer.NormalKind)) continue;
    const wm = m.computeWorldMatrix(true);
    const ext = m.getBoundingInfo().boundingBox.extendSizeWorld;
    if (Math.max(ext.x, ext.y, ext.z) * 2 < ENEMY_OUTLINE_MIN) continue;
    const sc = Math.hypot(wm.m[0]!, wm.m[1]!, wm.m[2]!);
    if (!(sc > 1e-4)) continue;
    m.outlineWidth = (enemyOutlineW * mul) / sc;
    m.outlineColor = ENEMY_OUTLINE_COLOR;
    m.renderOutline = on;
    outlinedEnemy.set(m, mul / sc);
    m.onDisposeObservable.addOnce(() => outlinedEnemy.delete(m));
  }
}

/** harita biyomunu kontur kuralına verir (quality.outlinesFor) ve kayıtlı tüm düşman/boss parça ağlarında konturu açar/kapatır */
export function setEnemyOutlineBiome(biome: string | undefined): void {
  setOutlineBiome(biome);
  const on = outlinesEnabled();
  for (const m of outlinedEnemy.keys()) m.renderOutline = on;
  setPartOutlines(on);
}

/**
 * Bölüm paletini uygular (harita başında bir kez): paylaşılan damar/çekirdek rengi, GLB gövde tonu.
 * Gövde her seferinde ÖZGÜN albedo'dan hesaplanır; oyuncu uçağı, dekor ve mermi malzemeleri kayıtlı değildir.
 */
export function applyEnemyPalette(p: EnemyPalette): void {
  curPalette = p;
  infection.veinColor = palRgb(p.vein);
  infection.coreColor = palRgb(p.core);
  // yeni palet hemen görünsün (update bir sonraki karede nabızla yazar)
  infection.update(0);
  for (const h of hullMats) tintHullMat(h);
}

export const currentEnemyPalette = (): EnemyPalette => curPalette;

export function hex(h: string): Color4 {
  const c = Color3.FromHexString(h);
  return new Color4(c.r, c.g, c.b, 1);
}

/** Meshin tüm köşelerini tek renge boyar */
export function paint(mesh: Mesh, color: string | Color4): Mesh {
  const c = typeof color === 'string' ? hex(color) : color;
  const n = mesh.getTotalVertices();
  const arr = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) arr.set([c.r, c.g, c.b, c.a], i * 4);
  mesh.setVerticesData(VertexBuffer.ColorKind, arr);
  return mesh;
}

/** Konum/dönüş/ölçeği köşelere işler (birleştirmeden önce) */
function bake(mesh: Mesh, pos?: [number, number, number], rot?: [number, number, number], scale?: [number, number, number]): Mesh {
  if (scale) mesh.scaling.set(...scale);
  if (rot) mesh.rotation.set(...rot);
  if (pos) mesh.position.set(...pos);
  mesh.bakeCurrentTransformIntoVertices();
  return mesh;
}

function merge(name: string, parts: Mesh[], scene: Scene, spec = 0.25): Mesh {
  const m = Mesh.MergeMeshes(parts, true, true)!;
  m.name = name;
  m.material = vertexColorMat(scene, spec);
  return m;
}

/** Burun +Z yönünde gövde (lathe ile) */
function fuselage(name: string, scene: Scene, profile: [z: number, r: number][], tess = 12): Mesh {
  const shape = profile.map(([z, r]) => new Vector3(r, z, 0));
  const m = MeshBuilder.CreateLathe(name, { shape, tessellation: tess, cap: Mesh.CAP_ALL }, scene);
  return bake(m, undefined, [Math.PI / 2, 0, 0]);
}

/** İnce üçgen plaka (delta kanat, dümen): taban ön kenar boyunca */
/**
 * Simetrik üçgen plaka (delta kanat): uç ileri (+z, d/2), taban arkada (z = -d/2, x = ±w/2).
 * Üç kenarlı silindirin köşeleri açıya göre hedef köşelere taşınır; sıra korunduğu için yüz yönleri bozulmaz.
 */
function triPlate(name: string, scene: Scene, w: number, d: number, t: number): Mesh {
  const m = MeshBuilder.CreateCylinder(name, { tessellation: 3, height: t, diameter: 1 }, scene);
  const pos = m.getVerticesData(VertexBuffer.PositionKind)!;
  // atan2(z, x) artan sırada: sağ arka → uç → sol arka
  const corners: [number, number][] = [[w / 2, -d / 2], [0, d / 2], [-w / 2, -d / 2]];
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i]!, z = pos[i + 2]!;
    if (Math.hypot(x, z) < 0.1) {
      pos[i] = 0;
      pos[i + 2] = -d / 6;
      continue;
    }
    let a = Math.atan2(z, x);
    if (a < 0) a += Math.PI * 2;
    const c = corners[Math.round(a / ((Math.PI * 2) / 3)) % 3]!;
    pos[i] = c[0];
    pos[i + 2] = c[1];
  }
  const normals: number[] = [];
  VertexData.ComputeNormals(pos, m.getIndices()!, normals);
  m.setVerticesData(VertexBuffer.PositionKind, pos);
  m.setVerticesData(VertexBuffer.NormalKind, normals);
  return m;
}

function box(name: string, scene: Scene, w: number, h: number, d: number): Mesh {
  return MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene);
}

// ---------------------------------------------------------------- oyuncu uçakları

export interface AircraftModel {
  root: TransformNode;
  /** dönen pervaneler (yerel z ekseni etrafında) */
  props: AbstractMesh[];
  /** iz (trail) çıkış noktaları, yerel koordinat */
  trailPoints: Vector3[];
}

interface AircraftSpec {
  body: string;
  dark: string;
  span: number;
  chord: number;
  wingZ: number;
  length: number;
  radius: number;
  booms: boolean;
  pusher: boolean;
  tractorEngines: boolean;
  jet: boolean;
  missiles: number;
}

const SPECS: Record<string, AircraftSpec> = {
  tb2: { body: '#c9cfd6', dark: '#3b424b', span: 4.4, chord: 0.42, wingZ: 0.15, length: 2.4, radius: 0.25, booms: true, pusher: true, tractorEngines: false, jet: false, missiles: 2 },
  tb3: { body: '#b8c0c8', dark: '#2f353c', span: 3.9, chord: 0.5, wingZ: 0.1, length: 2.6, radius: 0.27, booms: false, pusher: true, tractorEngines: false, jet: false, missiles: 2 },
  akinci: { body: '#d3d8dd', dark: '#353b42', span: 5.6, chord: 0.6, wingZ: 0.2, length: 3.2, radius: 0.33, booms: false, pusher: false, tractorEngines: true, jet: false, missiles: 4 },
  kizilelma: { body: '#6f7a86', dark: '#2c333b', span: 3.2, chord: 1.4, wingZ: -0.3, length: 3.3, radius: 0.3, booms: false, pusher: false, tractorEngines: false, jet: true, missiles: 0 },
};

/** Tek parça GLB'nin (ilk) ağı; geometrisi bu klona özel kopyalanır. */
function singleMesh(root: TransformNode): Mesh | null {
  const mesh = root.getChildMeshes().find((m) => m.getIndices()?.length && m.getVerticesData(VertexBuffer.PositionKind));
  if (!(mesh instanceof Mesh)) return null;
  // GLB klonları geometriyi kaynakla paylaşır: setIndices paylaşılan geometriden pervaneyi silerse
  // sonraki örneklerde (uçak değiştirip geri gelince) pervane bulunamaz. Önce bu klona özel kopya al.
  mesh.makeGeometryUnique();
  return mesh;
}

/**
 * Ağın pick(a, b, c) ile seçilen üçgenlerini gövdeden ayırıp pivot etrafında döndürülebilir alt ağa çevirir.
 * Pivot ve koordinatlar ağın yerel uzayında (GLB koordinatları).
 */
function splitOff(
  mesh: Mesh,
  scene: Scene,
  name: string,
  pick: (a: number, b: number, c: number, pos: ArrayLike<number>) => boolean,
  pivot: (pos: ArrayLike<number>, picked: number[]) => [number, number, number],
): Mesh | null {
  const pos = mesh.getVerticesData(VertexBuffer.PositionKind);
  const norm = mesh.getVerticesData(VertexBuffer.NormalKind);
  const uv = mesh.getVerticesData(VertexBuffer.UVKind);
  const idx = mesh.getIndices();
  if (!pos || !idx) return null;

  const bodyIdx: number[] = [];
  const propIdx: number[] = [];
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i]!;
    const b = idx[i + 1]!;
    const c = idx[i + 2]!;
    if (pick(a, b, c, pos)) propIdx.push(a, b, c);
    else bodyIdx.push(a, b, c);
  }
  if (propIdx.length === 0) return null;

  mesh.setIndices(bodyIdx, null);

  const [pivotX, pivotY, pivotZ] = pivot(pos, propIdx);
  const remap = new Map<number, number>();
  const pPos: number[] = [];
  const pNorm: number[] = [];
  const pUv: number[] = [];
  const pIdx: number[] = [];

  for (const oldI of propIdx) {
    let newI = remap.get(oldI);
    if (newI === undefined) {
      newI = pPos.length / 3;
      remap.set(oldI, newI);
      pPos.push(pos[oldI * 3]! - pivotX, pos[oldI * 3 + 1]! - pivotY, pos[oldI * 3 + 2]! - pivotZ);
      if (norm) pNorm.push(norm[oldI * 3]!, norm[oldI * 3 + 1]!, norm[oldI * 3 + 2]!);
      if (uv) pUv.push(uv[oldI * 2]!, uv[oldI * 2 + 1]!);
    }
    pIdx.push(newI);
  }

  const prop = new Mesh(name, scene);
  const vd = new VertexData();
  vd.positions = pPos;
  if (norm) vd.normals = pNorm;
  if (uv) vd.uvs = pUv;
  vd.indices = pIdx;
  vd.applyToMesh(prop);
  prop.material = mesh.material;
  prop.parent = mesh;
  prop.position.set(pivotX, pivotY, pivotZ);
  return prop;
}

/**
 * Blender'da üretilen uçak GLB'lerinin (tools/blender) oyun birimindeki noktaları: kanat ucu izi.
 * Namlu ışığı/roket çıkışı modelden değil, shared'daki kanat altı istasyonlarından gelir. Değerler `size` boyunda ölçüldü; model merkezlenip ölçeklendiği için
 * manifest boyu değişince aynı oranda ölçeklenir.
 */
const GLB_POINTS: Record<string, { size: number; trail: [number, number, number] }> = {
  tb2: { size: 4.4, trail: [2.2, 0.112, -0.178] },
  tb3: { size: 5.1, trail: [2.547, 0.056, 0.011] },
  akinci: { size: 6.4, trail: [3.199, 0.045, -0.31] },
  kizilelma: { size: 4.4, trail: [1.475, -0.26, -1.286] },
};

/** pervane kanatlarının kare başına en fazla dönüşü: kanat simetrisinin yarısını aşarsa göz geriye döner sanar */
export const PROP_RATE = 38;
export const PROP_MAX_STEP = 0.7;

let propBlurMat: StandardMaterial | null = null;

/**
 * GLB içindeki `prop_*` düğümlerini döndürülebilir pervaneye çevirir: Euler dönüşe geçirir, kanatları yarı
 * saydam yapar, üstüne hareket bulanıklığı diski koyar. `prop_sol` ters yönde döner (ikiz motorda simetrik).
 */
function setupGlbProps(root: TransformNode, scene: Scene): AbstractMesh[] {
  const isProp = (n: { name: string } | null) => !!n && /(^|_)prop_/i.test(n.name);
  const nodes = root.getDescendants(false).filter((n) => isProp(n) && !isProp(n.parent)) as TransformNode[];
  const out: AbstractMesh[] = [];
  for (const n of nodes) {
    const mesh = (n instanceof Mesh ? n : n.getChildMeshes(false)[0]) as AbstractMesh | undefined;
    if (!mesh) continue;
    if (n.rotationQuaternion) {
      n.rotation.copyFrom(n.rotationQuaternion.toEulerAngles());
      n.rotationQuaternion = null;
    }
    const bladeMat = mesh.material;
    if (bladeMat) {
      bladeMat.alpha = 0.55;
      bladeMat.transparencyMode = 2; // ALPHABLEND
    }
    const ext = mesh.getBoundingInfo().boundingBox.extendSize;
    const r = Math.max(ext.x, ext.y);
    if (!propBlurMat) {
      propBlurMat = new StandardMaterial('propBlur', scene);
      propBlurMat.diffuseTexture = propBlurTexture(scene, 3);
      propBlurMat.useAlphaFromDiffuseTexture = true;
      propBlurMat.disableLighting = true;
      propBlurMat.emissiveColor = new Color3(0.55, 0.6, 0.66);
      propBlurMat.backFaceCulling = false;
      propBlurMat.alpha = 0.9;
    }
    const disc = MeshBuilder.CreateDisc(`${n.name}_blur`, { radius: r, tessellation: 32 }, scene);
    disc.material = propBlurMat;
    disc.parent = n;
    disc.isPickable = false;
    const p = n as unknown as AbstractMesh;
    p.metadata = { ...(p.metadata ?? {}), spin: /prop_sol/i.test(n.name) ? -1 : 1 };
    out.push(p);
  }
  return out;
}

/** TB2 GLB tek parça geldiği için gövdedeki arka pervane üçgenlerini ayırıp kendi ekseni etrafında döndürülebilir alt ağa çevirir. */
function extractTb2Propeller(root: TransformNode, scene: Scene): AbstractMesh | null {
  const mesh = singleMesh(root);
  if (!mesh) return null;
  const prop = splitOff(
    mesh,
    scene,
    'tb2_prop',
    (a, b, c, pos) => {
      const cx = (pos[a * 3]! + pos[b * 3]! + pos[c * 3]!) / 3;
      const cz = (pos[a * 3 + 2]! + pos[b * 3 + 2]! + pos[c * 3 + 2]!) / 3;
      return cx >= 0.185 && cx <= 0.3 && Math.abs(cz) <= 0.16;
    },
    () => [0.21, -0.034, 0],
  );
  if (prop) prop.metadata = { axis: 'x' };
  return prop;
}

export function buildAircraft(scene: Scene, id: string): AircraftModel {
  const root = new TransformNode(`ac_${id}`, scene);
  const sp = SPECS[id] ?? SPECS.tb2!;
  const half = sp.span / 2;
  let trailPoints = [new Vector3(-half, 0.1, sp.wingZ - sp.chord / 2), new Vector3(half, 0.1, sp.wingZ - sp.chord / 2)];
  const props: AbstractMesh[] = [];
  if (instantiateGlb(id, root)) {
    const named = setupGlbProps(root, scene);
    props.push(...named);
    if (named.length === 0 && id === 'tb2') {
      // eski tek parça TB2 GLB'si: pervaneyi geometriden ayır
      const prop = extractTb2Propeller(root, scene);
      if (prop) props.push(prop);
    }
    // tools/blender çıktısı: gövde '<AD>_govde' adıyla birleşir; jette (Kızılelma) pervane yok, ona bakılamaz
    const fromBlender = named.length > 0 || root.getChildMeshes().some((m) => /_govde/i.test(m.name));
    const gp = fromBlender ? GLB_POINTS[id] : undefined;
    if (gp) {
      const k = (manifest[id]?.size ?? gp.size) / gp.size;
      const [tx, ty, tz] = gp.trail.map((v) => v * k) as [number, number, number];
      trailPoints = [new Vector3(-tx, ty, tz), new Vector3(tx, ty, tz)];
    }
    return { root, props, trailPoints };
  }

  const propMat = vertexColorMat(scene, 0.1);
  const mkProp = (pos: Vector3, size: number) => {
    const hub = new TransformNode('prop', scene);
    hub.parent = root;
    hub.position.copyFrom(pos);
    const blades = paint(bake(box('blade', scene, size, 0.03, 0.06)), sp.dark);
    const spinner = paint(MeshBuilder.CreateSphere('spinner', { diameter: 0.12, segments: 8 }, scene), sp.dark);
    const disc = paint(MeshBuilder.CreateDisc('disc', { radius: size / 2, tessellation: 20 }, scene), new Color4(0.1, 0.1, 0.12, 1));
    const discMat = new StandardMaterial('propdisc', scene);
    discMat.diffuseColor = new Color3(0.2, 0.22, 0.25);
    discMat.alpha = 0.22;
    discMat.backFaceCulling = false;
    disc.material = discMat;
    blades.material = propMat;
    spinner.material = propMat;
    blades.parent = hub;
    spinner.parent = hub;
    disc.parent = hub;
    props.push(blades);
  };

  const L = sp.length / 2;
  const parts: Mesh[] = [];
  parts.push(
    paint(
      fuselage('fus', scene, sp.jet
        ? [[L, 0], [L * 0.7, sp.radius * 0.6], [L * 0.2, sp.radius], [-L * 0.6, sp.radius * 1.1], [-L, sp.radius * 0.8]]
        : [[L, 0], [L * 0.85, sp.radius * 0.7], [L * 0.45, sp.radius], [-L * 0.3, sp.radius * 0.95], [-L * 0.85, sp.radius * 0.45], [-L, 0.06]]),
      sp.body,
    ),
  );

  if (sp.jet) {
    // KIZILELMA: delta kanat, kanard, iki eğik dikey dümen
    parts.push(paint(bake(triPlate('wing', scene, sp.span, sp.chord * 1.6, 0.06), [0, 0, sp.wingZ]), sp.body));
    parts.push(paint(bake(triPlate('canard', scene, 1.3, 0.5, 0.04), [0, 0.05, L * 0.45]), sp.dark));
    for (const s of [-1, 1]) {
      parts.push(paint(bake(box('fin', scene, 0.04, 0.55, 0.6), [s * 0.4, 0.3, -L * 0.7], [0, 0, s * -0.45]), sp.dark));
    }
    parts.push(paint(bake(box('canopy', scene, 0.22, 0.14, 0.6), [0, sp.radius * 0.8, L * 0.4]), '#1d2a36'));
  } else {
    parts.push(paint(bake(box('wing', scene, sp.span, 0.05, sp.chord), [0, 0.12, sp.wingZ]), sp.body));
    // kanat ucu eğimi
    for (const s of [-1, 1]) parts.push(paint(bake(box('wl', scene, 0.05, 0.25, sp.chord * 0.8), [s * half, 0.22, sp.wingZ], [0, 0, s * 0.25]), sp.dark));
  }

  if (sp.booms) {
    // TB2: iki kuyruk kirişi + ters V kuyruk
    for (const s of [-1, 1]) {
      const bx = s * 0.8;
      const boom = MeshBuilder.CreateCylinder('boom', { height: 1.55, diameter: 0.08, tessellation: 8 }, scene);
      parts.push(paint(bake(boom, [bx, 0.12, -0.6], [Math.PI / 2, 0, 0]), sp.body));
      parts.push(paint(bake(box('tail', scene, 0.6, 0.035, 0.3), [bx - s * 0.22, -0.02, -1.32], [0, 0, s * 0.62]), sp.body));
    }
  } else if (!sp.jet) {
    // V kuyruk gövdede
    for (const s of [-1, 1]) parts.push(paint(bake(box('vtail', scene, 0.75, 0.04, 0.38), [s * 0.28, 0.22, -L * 0.85], [0, 0, s * -0.55]), sp.body));
  }

  // EO/IR kamera topu
  if (!sp.jet) parts.push(paint(bake(MeshBuilder.CreateSphere('eo', { diameter: 0.2, segments: 8 }, scene), [0, -sp.radius * 0.9, L * 0.55]), sp.dark));

  // mühimmat (kanat altı)
  for (let i = 0; i < sp.missiles; i++) {
    const s = i % 2 === 0 ? -1 : 1;
    const x = s * (0.9 + Math.floor(i / 2) * 0.55);
    const msl = MeshBuilder.CreateCylinder('msl', { height: 0.6, diameter: 0.07, tessellation: 8 }, scene);
    parts.push(paint(bake(msl, [x, 0.02, sp.wingZ], [Math.PI / 2, 0, 0]), '#e9ecef'));
  }

  const body = merge(`ac_${id}_body`, parts, scene, 0.45);
  body.parent = root;

  // pervaneler
  if (sp.pusher) mkProp(new Vector3(0, 0, -L - 0.02), 0.85);
  if (sp.tractorEngines) {
    for (const s of [-1, 1]) {
      const nac = paint(bake(MeshBuilder.CreateCylinder('nac', { height: 0.7, diameter: 0.2, tessellation: 10 }, scene), [s * 1.1, 0.12, sp.wingZ + 0.25], [Math.PI / 2, 0, 0]), sp.body);
      nac.material = vertexColorMat(scene, 0.45);
      nac.parent = root;
      mkProp(new Vector3(s * 1.1, 0.12, sp.wingZ + 0.62), 0.9);
    }
  }

  // seyir ışıkları ve motor parıltısı (GlowLayer ile parlar)
  const red = MeshBuilder.CreateSphere('navR', { diameter: 0.09 }, scene);
  red.material = emissiveMat(scene, 'navR', new Color3(1, 0.15, 0.1), 2);
  red.position.set(-half, 0.15, sp.wingZ);
  red.parent = root;
  const green = MeshBuilder.CreateSphere('navG', { diameter: 0.09 }, scene);
  green.material = emissiveMat(scene, 'navG', new Color3(0.2, 1, 0.3), 2);
  green.position.set(half, 0.15, sp.wingZ);
  green.parent = root;
  if (sp.jet) {
    const glow = MeshBuilder.CreateCylinder('exhaust', { height: 0.1, diameter: 0.34, tessellation: 12 }, scene);
    glow.rotation.x = Math.PI / 2;
    glow.position.set(0, 0, -L - 0.02);
    glow.material = emissiveMat(scene, 'exhaust', new Color3(1, 0.55, 0.2), 2.5);
    glow.parent = root;
  }
  return { root, props, trailPoints };
}

// ---------------------------------------------------------------- düşmanlar

const GROUND_IDS = new Set([
  'tank', 'aa_gun', 'bunker', 'radar', 'depot', 'siege_tank', 'sam_site', 'rocket_truck',
  // Bölüm 3 ve ek kara hedefleri (data/enemies.json layer: ground)
  'apc', 'artillery', 'spaa', 'pylon', 'transformer', 'harvester', 'howitzer_base', 'substation', 'walker_fortress',
  // Bölüm 4 kara hedefleri (data/enemies.json layer: ground)
  'logging_truck', 'excavator', 'tunnel_gun', 'turbine_house', 'tunnel_borer', 'feller', 'cable_station', 'dam_keeper',
]);

export interface EnemyModel {
  root: TransformNode;
  spinners: AbstractMesh[];
  afterburner?: AbstractMesh;
  /** `taret_*` düğümleri (GLB): renderer her kare oyuncuya çevirir; yoksa boş */
  turrets: TransformNode[];
  /** `parca_*` düğümleri (GLB): dönmeyen kopabilir boss modülleri (bomba bölmesi, VLS, torpido kovanı...) */
  partNodes?: TransformNode[];
  /** dönen taret (kara hedefleri): nişan açısıyla döndürülür */
  turret?: TransformNode;
}

/** jet art yakıcı alevi: kökte uzanan, titreşen turuncu koni (oyun scaling.z ile titretir) */
export function makeAfterburner(scene: Scene, root: TransformNode, at: Vector3): Mesh {
  const ab = bake(
    MeshBuilder.CreateCylinder('afterburner', { diameterTop: 0.28, diameterBottom: 0, height: 1.1, tessellation: 8 }, scene),
    [0, 0, -0.55],
    [Math.PI / 2, 0, 0],
  );
  ab.material = emissiveMat(scene, 'jet_ab', new Color3(1, 0.55, 0.18), 2.2);
  ab.parent = root;
  ab.position.copyFrom(at);
  // ışıksız alev yalnız z'de titrer: NONUNIFORMSCALING varyantı açmasın (ilk jette oyunda shader derlemesi)
  ab.ignoreNonUniformScaling = true;
  return ab;
}

let rotorBlurMat: StandardMaterial | null = null;

/**
 * Blender düşman GLB'sini (tools/blender/dusman_*.py) oyuna bağlar: `rotor_*` (dikey eksen) ve `rotorx_*`
 * (yan eksen, kuyruk rotoru) düğümlerini dönen parçaya çevirir, `kovan_damar` / `kovan_cekirdek` malzemelerini
 * ortak nabız malzemesiyle değiştirir, `nozul` düğümü varsa art yakıcı alevini oraya takar.
 */
function setupGlbEnemy(root: TransformNode, scene: Scene): { spinners: AbstractMesh[]; afterburner?: AbstractMesh; turrets: TransformNode[]; partNodes: TransformNode[] } {
  const { veins, core } = infectionMats(scene);
  for (const m of root.getChildMeshes()) {
    const n = m.material?.name ?? '';
    if (/kovan_damar/i.test(n)) m.material = veins;
    else if (/kovan_cekirdek/i.test(n)) m.material = core;
  }
  const isRotor = (n: { name: string } | null) => !!n && /(^|_)rotorx?_/i.test(n.name);
  const nodes = root.getDescendants(false).filter((n) => isRotor(n) && !isRotor(n.parent)) as TransformNode[];
  const spinners: AbstractMesh[] = [];
  for (const n of nodes) {
    if (n.rotationQuaternion) {
      n.rotation.copyFrom(n.rotationQuaternion.toEulerAngles());
      n.rotationQuaternion = null;
    }
    const p = n as unknown as AbstractMesh;
    // radar yavaş döner; pervane/rotorlar hızlı
    p.metadata = { ...(p.metadata ?? {}), axis: /(^|_)rotorx_/i.test(n.name) ? 'x' : 'y', rate: /radar/i.test(n.name) ? 1.6 : 28 };
    if (/rotor_ana/i.test(n.name)) {
      // helikopter ana rotoru: tepeden bakan oyuncu için hareket bulanıklığı diski
      const mesh = (n instanceof Mesh ? n : n.getChildMeshes(false)[0]) as AbstractMesh | undefined;
      if (mesh) {
        const ext = mesh.getBoundingInfo().boundingBox.extendSize;
        if (!rotorBlurMat) {
          rotorBlurMat = new StandardMaterial('rotorBlur', scene);
          rotorBlurMat.diffuseTexture = propBlurTexture(scene, 4);
          rotorBlurMat.useAlphaFromDiffuseTexture = true;
          rotorBlurMat.disableLighting = true;
          rotorBlurMat.emissiveColor = new Color3(0.42, 0.4, 0.46);
          rotorBlurMat.backFaceCulling = false;
          rotorBlurMat.alpha = 0.85;
        }
        const disc = MeshBuilder.CreateDisc(`${n.name}_blur`, { radius: Math.max(ext.x, ext.z), tessellation: 32 }, scene);
        disc.rotation.x = Math.PI / 2;
        disc.material = rotorBlurMat;
        disc.parent = n;
        disc.isPickable = false;
      }
    }
    spinners.push(p);
  }
  let afterburner: AbstractMesh | undefined;
  const nozzles = root.getDescendants(false).filter((n) => /(^|_)nozul$/i.test(n.name)) as TransformNode[];
  for (const noz of nozzles) {
    // kök henüz orijinde: lülenin dünya konumu = kök uzayındaki konumu (zinciri tepeden hesapla)
    const chain: TransformNode[] = [];
    for (let a: TransformNode | null = noz; a; a = a.parent as TransformNode | null) chain.unshift(a);
    for (const c of chain) c.computeWorldMatrix(true);
    const at = noz.getAbsolutePosition().clone();
    if (!afterburner) {
      afterburner = makeAfterburner(scene, root, at);
    } else {
      // ikinci lüle (çift motor): ilk alevin çocuğu, titreme (scaling.z) ondan miras kalır
      const extra = makeAfterburner(scene, root, at);
      extra.parent = afterburner;
      extra.position.copyFrom(at.subtract(afterburner.position));
    }
  }
  // taret_*: Blender'da ayrı obje, orijin dikey dönme ekseninde, dinlenmede namlu geminin ileri (+z) yönünde.
  // Renderer yalnız rotation.y'yi sürer; bu yüzden kuaterniyon Euler'e çevrilip kapatılır.
  const isTurret = (n: { name: string } | null) => !!n && /(^|_)taret_/i.test(n.name);
  const turrets = root.getDescendants(false).filter((n) => isTurret(n) && !isTurret(n.parent)) as TransformNode[];
  for (const t of turrets) {
    if (t.rotationQuaternion) {
      t.rotation.copyFrom(t.rotationQuaternion.toEulerAngles());
      t.rotationQuaternion = null;
    }
  }
  // parca_*: dönmeyen ama boss parçasına bağlı ayrılabilir modüller (bomba bölmesi, torpido kovanı, VLS...)
  const isPartNode = (n: { name: string } | null) => !!n && /(^|_)parca_/i.test(n.name);
  const partNodes = root.getDescendants(false).filter((n) => isPartNode(n) && !isPartNode(n.parent)) as TransformNode[];
  return { spinners, afterburner, turrets, partNodes };
}

/** Kara hedefleri ve yapılar: Kovan'ın ele geçirdiği askerî araç ve tesisler (yer tutucu). */
function buildGround(scene: Scene, id: string, root: TransformNode): TransformNode | undefined {
  const { veins, core } = infectionMats(scene);
  const add = (m: Mesh, mat?: StandardMaterial, parent: TransformNode = root) => {
    if (mat) m.material = mat;
    m.parent = parent;
    return m;
  };
  const growths = (list: readonly (readonly [number, number, number, number])[]) =>
    list.map(([x, y, z, r]) => paint(bake(MeshBuilder.CreateIcoSphere('growth', { radius: r, subdivisions: 1 }, scene), [x, y, z]), '#4a2a5c'));
  let turret: TransformNode | undefined;
  if (id === 'tank') {
    add(
      merge(
        'tank_hull',
        [
          paint(bake(box('hull', scene, 1.5, 0.45, 2.3), [0, 0.35, 0]), '#4a4a3c'),
          paint(bake(box('trackL', scene, 0.36, 0.42, 2.5), [0.78, 0.22, 0]), '#24241f'),
          paint(bake(box('trackR', scene, 0.36, 0.42, 2.5), [-0.78, 0.22, 0]), '#24241f'),
          ...growths([[0.45, 0.62, -0.8, 0.26], [-0.5, 0.6, 0.7, 0.2]]),
        ],
        scene,
        0.3,
      ),
    );
    turret = new TransformNode('turret', scene);
    turret.parent = root;
    turret.position.set(0, 0.6, -0.1);
    add(merge('tank_turret', [paint(bake(MeshBuilder.CreateCylinder('t', { height: 0.38, diameter: 1, tessellation: 10 }, scene), [0, 0.15, 0]), '#55553f'), paint(bake(box('gun', scene, 0.14, 0.14, 1.4), [0, 0.2, 0.85]), '#2a2a22')], scene, 0.3), undefined, turret);
    add(bake(MeshBuilder.CreateSphere('eye', { diameter: 0.26, segments: 8 }, scene), [0, 0.4, -0.2]), core, turret);
    add(bake(box('v', scene, 0.04, 0.04, 1.8), [0, 0.6, 0]), veins);
  } else if (id === 'aa_gun') {
    // kum torbası halkası içinde çift namlulu uçaksavar
    const parts: Mesh[] = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      parts.push(paint(bake(box('bag', scene, 0.55, 0.3, 0.3), [Math.cos(a) * 1.05, 0.15, Math.sin(a) * 1.05], [0, -a + Math.PI / 2, 0]), '#8a7a56'));
    }
    parts.push(paint(bake(MeshBuilder.CreateCylinder('base', { height: 0.3, diameter: 0.9, tessellation: 10 }, scene), [0, 0.15, 0]), '#3c3f38'));
    add(merge('aa_base', parts, scene, 0.2));
    turret = new TransformNode('turret', scene);
    turret.parent = root;
    turret.position.set(0, 0.4, 0);
    add(
      merge(
        'aa_guns',
        [
          paint(bake(box('mount', scene, 0.6, 0.35, 0.5), [0, 0.15, 0]), '#45493f'),
          paint(bake(box('b1', scene, 0.08, 0.08, 1.2), [0.16, 0.42, 0.5], [-0.5, 0, 0]), '#1f201c'),
          paint(bake(box('b2', scene, 0.08, 0.08, 1.2), [-0.16, 0.42, 0.5], [-0.5, 0, 0]), '#1f201c'),
        ],
        scene,
        0.3,
      ),
      undefined,
      turret,
    );
    add(bake(MeshBuilder.CreateSphere('eye', { diameter: 0.24, segments: 8 }, scene), [0, 0.38, -0.2]), core, turret);
  } else if (id === 'bunker') {
    add(
      merge(
        'bunker',
        [
          paint(bake(box('body', scene, 2.6, 0.9, 2), [0, 0.45, 0]), '#76705f'),
          paint(bake(box('roof', scene, 2.8, 0.18, 2.2), [0, 0.95, 0]), '#5d584b'),
          paint(bake(box('slit', scene, 1.6, 0.14, 0.06), [0, 0.6, 1.01]), '#141412'),
          ...growths([[0.9, 1.1, -0.5, 0.35], [-0.8, 1.05, 0.4, 0.28], [0.1, 1.1, 0.6, 0.22]]),
        ],
        scene,
        0.15,
      ),
    );
    add(bake(box('v', scene, 2.2, 0.04, 0.04), [0, 1.06, -0.1]), veins);
    add(bake(MeshBuilder.CreateSphere('eye', { diameter: 0.34, segments: 8 }, scene), [0, 1.15, 0]), core);
  } else if (id === 'radar') {
    add(
      merge(
        'radar_base',
        [
          paint(bake(box('pad', scene, 1.8, 0.2, 1.8), [0, 0.1, 0]), '#5f6266'),
          paint(bake(MeshBuilder.CreateCylinder('mast', { height: 1.4, diameter: 0.22, tessellation: 8 }, scene), [0, 0.9, 0]), '#3b3e43'),
          paint(bake(box('cabin', scene, 0.8, 0.5, 0.6), [0.55, 0.45, -0.45]), '#4a4e54'),
          ...growths([[-0.6, 0.3, 0.5, 0.25]]),
        ],
        scene,
        0.3,
      ),
    );
    // dönen çanak: dönüş "spinner" ile
    turret = new TransformNode('turret', scene);
    turret.parent = root;
    turret.position.set(0, 1.65, 0);
    add(merge('dish', [paint(bake(box('dish', scene, 1.8, 0.7, 0.08), [0, 0.2, 0], [-0.3, 0, 0]), '#b8bcc2'), paint(bake(box('arm', scene, 0.08, 0.08, 0.5), [0, 0.1, -0.2]), '#2d2f33')], scene, 0.5), undefined, turret);
    add(bake(box('v', scene, 1.6, 0.04, 0.04), [0, 0.25, 0.06], [-0.3, 0, 0]), veins, turret);
    add(bake(MeshBuilder.CreateSphere('eye', { diameter: 0.26, segments: 8 }, scene), [0, 0.2, 0.1]), core, turret);
  } else if (id === 'depot') {
    const parts: Mesh[] = [paint(bake(box('pad', scene, 2.6, 0.12, 1.8), [0, 0.06, 0]), '#6b665a')];
    for (const x of [-0.65, 0.65]) parts.push(paint(bake(MeshBuilder.CreateCylinder('tank', { height: 0.9, diameter: 1.1, tessellation: 14 }, scene), [x, 0.55, 0]), '#a7a08a'));
    parts.push(...growths([[0.65, 1.05, 0.1, 0.22], [-0.7, 1.02, -0.2, 0.18]]));
    add(merge('depot', parts, scene, 0.4));
    add(bake(MeshBuilder.CreateSphere('eye', { diameter: 0.22, segments: 8 }, scene), [-0.65, 1.05, 0.25]), core);
  } else {
    // GLB'si olmayan kara kimliği (manifest kaydı yoksa yedek): genel zırhlı gövde + taret, görünür kalsın
    add(
      merge(
        'ground_generic',
        [
          paint(bake(box('hull', scene, 1.6, 0.5, 2.6), [0, 0.35, 0]), '#4a4a3c'),
          paint(bake(box('trackL', scene, 0.4, 0.45, 2.8), [0.9, 0.23, 0]), '#24241f'),
          paint(bake(box('trackR', scene, 0.4, 0.45, 2.8), [-0.9, 0.23, 0]), '#24241f'),
          ...growths([[0.5, 0.65, -0.9, 0.28], [-0.55, 0.62, 0.8, 0.22]]),
        ],
        scene,
        0.3,
      ),
    );
    turret = new TransformNode('turret', scene);
    turret.parent = root;
    turret.position.set(0, 0.65, 0);
    add(merge('ground_turret', [paint(bake(MeshBuilder.CreateCylinder('t', { height: 0.4, diameter: 1.1, tessellation: 10 }, scene), [0, 0.15, 0]), '#55553f'), paint(bake(box('gun', scene, 0.16, 0.16, 1.5), [0, 0.2, 0.9]), '#2a2a22')], scene, 0.3), undefined, turret);
    add(bake(MeshBuilder.CreateSphere('eye', { diameter: 0.28, segments: 8 }, scene), [0, 0.42, -0.2]), core, turret);
    add(bake(box('v', scene, 0.04, 0.04, 2), [0, 0.62, 0]), veins);
  }
  return turret;
}

/**
 * Düşman modeli, sim gövdesiyle aynı oranda (enemyScale) büyütülmüş. Ölçek kökte değil kökün çocuklarında: kök ölçeğini renderer sürer
 * (katman ölçeği, isabet sıçraması); boy, en, gölge, namlu ucu ve zemine oturma kökün altındaki ağdan ölçüldüğü için kendiliğinden uyar.
 * Kök orijini zemin/su çizgisi: konum da çarpılır, tekerlek yerde, su hattı suda kalır.
 */
export function buildEnemy(scene: Scene, id: string): EnemyModel {
  const model = buildEnemyModel(scene, id);
  const def = ENEMIES.find((d) => d.id === id);
  const k = def ? enemyScale(def) : 1;
  if (k === 1) return model;
  for (const n of model.root.getChildren() as TransformNode[]) {
    n.position.scaleInPlace(k);
    n.scaling.scaleInPlace(k);
  }
  const ab = model.afterburner;
  if (ab) {
    // renderer alevin scaling.z'sini doğrudan yazar: ölçek ara düğümde durur
    const g = new TransformNode('afterburner_k', scene);
    g.parent = model.root;
    g.position.copyFrom(ab.position);
    g.scaling.setAll(k);
    ab.parent = g;
    ab.position.setAll(0);
    ab.scaling.setAll(1);
  }
  return model;
}

/** büyütmesiz model */
export function buildEnemyModel(scene: Scene, id: string): EnemyModel {
  const root = new TransformNode(`en_${id}`, scene);
  const spinners: AbstractMesh[] = [];
  let afterburner: AbstractMesh | undefined;
  if (instantiateGlb(id, root)) {
    return { root, ...setupGlbEnemy(root, scene) };
  }
  if (GROUND_IDS.has(id)) return { root, spinners, turrets: [], turret: buildGround(scene, id, root) };
  const { veins, core } = infectionMats(scene);
  const add = (m: Mesh, mat?: StandardMaterial) => {
    if (mat) m.material = mat;
    m.parent = root;
    return m;
  };

  if (id === 'swarm_drone') {
    const parts: Mesh[] = [
      paint(bake(MeshBuilder.CreateSphere('b', { diameter: 0.8, segments: 8 }, scene), undefined, undefined, [1, 0.45, 1.2]), '#2b2433'),
    ];
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      parts.push(paint(bake(box('arm', scene, 0.9, 0.06, 0.1), [Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45], [0, -a, 0]), '#3a3145'));
      parts.push(paint(bake(MeshBuilder.CreateCylinder('mot', { height: 0.14, diameter: 0.16, tessellation: 8 }, scene), [Math.cos(a) * 0.85, 0.05, Math.sin(a) * 0.85]), '#1c1822'));
    }
    add(merge('drone_body', parts, scene, 0.3));
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      const r = MeshBuilder.CreateBox('rotor', { width: 0.6, height: 0.02, depth: 0.05 }, scene);
      r.position.set(Math.cos(a) * 0.85, 0.14, Math.sin(a) * 0.85);
      r.material = vertexColorMat(scene, 0.1);
      paint(r, '#15121a');
      add(r);
      spinners.push(r);
    }
    add(bake(MeshBuilder.CreateSphere('core', { diameter: 0.34, segments: 8 }, scene), [0, 0.12, 0.1]), core);
    add(bake(box('vein', scene, 0.05, 0.05, 0.9), [0, 0.2, 0]), veins);
  } else if (id === 'jet') {
    const parts: Mesh[] = [
      paint(fuselage('f', scene, [[1.3, 0], [0.9, 0.17], [0, 0.26], [-1.1, 0.24], [-1.3, 0.15]]), '#2e2a36'),
      paint(bake(triPlate('w', scene, 2.6, 1.7, 0.06), [0, 0, -0.25]), '#3b3446'),
    ];
    for (const s of [-1, 1]) parts.push(paint(bake(box('fin', scene, 0.04, 0.5, 0.55), [s * 0.3, 0.28, -0.95], [0, 0, s * -0.35]), '#2a2531'));
    add(merge('jet_body', parts, scene, 0.5));
    for (const s of [-1, 1]) add(bake(box('v', scene, 0.9, 0.03, 0.06), [s * 0.6, 0.05, -0.35], [0, s * 0.55, 0]), veins);
    add(bake(MeshBuilder.CreateCylinder('eng', { height: 0.1, diameter: 0.3, tessellation: 10 }, scene), [0, 0, -1.32], [Math.PI / 2, 0, 0]), core);
    add(bake(box('cockpit', scene, 0.18, 0.1, 0.5), [0, 0.2, 0.55]), veins);
    afterburner = makeAfterburner(scene, root, new Vector3(0, 0, -1.32));
  } else if (id === 'helicopter') {
    // saldırı helikopteri: ince gövde, kuyruk, yan silah kanatçıkları; üstte ana rotor
    const parts: Mesh[] = [
      paint(fuselage('f', scene, [[1.1, 0], [0.8, 0.3], [0.1, 0.42], [-0.5, 0.32], [-0.8, 0.16], [-2.1, 0.08]]), '#33303a'),
      paint(bake(box('stub', scene, 1.6, 0.06, 0.3), [0, -0.05, 0.05]), '#2a2731'),
      paint(bake(box('tailFin', scene, 0.05, 0.5, 0.35), [0, 0.25, -2]), '#2a2731'),
      paint(bake(box('mast', scene, 0.12, 0.3, 0.12), [0, 0.45, 0]), '#1c1a20'),
    ];
    for (const sx of [-1, 1]) parts.push(paint(bake(MeshBuilder.CreateCylinder('pod', { height: 0.5, diameter: 0.16, tessellation: 8 }, scene), [sx * 0.75, -0.12, 0.15], [Math.PI / 2, 0, 0]), '#1f1d24'));
    add(merge('heli_body', parts, scene, 0.4));
    const rotor = MeshBuilder.CreateBox('rotor', { width: 3.6, height: 0.02, depth: 0.14 }, scene);
    rotor.position.set(0, 0.62, 0);
    rotor.material = vertexColorMat(scene, 0.1);
    paint(rotor, '#16141a');
    add(rotor);
    spinners.push(rotor);
    const rotor2 = MeshBuilder.CreateBox('rotor2', { width: 0.14, height: 0.02, depth: 3.6 }, scene);
    rotor2.parent = rotor;
    rotor2.material = rotor.material;
    paint(rotor2, '#16141a');
    add(bake(box('v', scene, 0.04, 0.04, 1.6), [0, 0.38, -0.4]), veins);
    add(bake(MeshBuilder.CreateSphere('eye', { diameter: 0.3, segments: 8 }, scene), [0, 0.12, 0.9]), core);
  } else if (id === 'corvette') {
    // korvet: hücumbottan ~1,8 kat uzun, iki taret, köprü üstü, Kovan büyümeleri
    const parts: Mesh[] = [
      paint(bake(box('hull', scene, 1.7, 0.6, 5), [0, 0.1, -0.3]), '#3b3f47'),
      paint(bake(MeshBuilder.CreateCylinder('bow', { tessellation: 3, height: 0.6, diameter: 1.95 }, scene), [0, 0.1, 2.35], [0, Math.PI / 2, 0], [1, 1, 1.1]), '#3b3f47'),
      paint(bake(box('deck', scene, 1.5, 0.06, 5.8), [0, 0.42, 0]), '#5b5f68'),
      paint(bake(box('bridge', scene, 1.1, 0.6, 1.3), [0, 0.75, -0.6]), '#4d515a'),
      paint(bake(box('bridgeTop', scene, 0.8, 0.35, 0.7), [0, 1.2, -0.7]), '#454951'),
      paint(bake(MeshBuilder.CreateCylinder('mast', { height: 1.1, diameter: 0.1, tessellation: 6 }, scene), [0, 1.85, -0.8]), '#2a2d33'),
      paint(bake(box('stack', scene, 0.5, 0.5, 0.6), [0, 0.7, -1.9]), '#33363d'),
    ];
    for (const z of [1.5, -2.8]) {
      parts.push(paint(bake(MeshBuilder.CreateCylinder('turret', { height: 0.28, diameter: 0.6, tessellation: 10 }, scene), [0, 0.58, z]), '#2c2f35'));
      parts.push(paint(bake(box('gun', scene, 0.09, 0.09, 0.8), [0, 0.66, z + (z > 0 ? 0.42 : -0.42)]), '#1f2126'));
    }
    for (const [x, z, r] of [[0.55, -1.4, 0.4], [-0.5, 0.4, 0.33], [0.45, 2, 0.26], [-0.45, -2.2, 0.36], [0.5, 0.6, 0.22]] as const) {
      parts.push(paint(bake(MeshBuilder.CreateIcoSphere('growth', { radius: r, subdivisions: 1 }, scene), [x, 0.5, z]), '#4a2a5c'));
    }
    add(merge('corvette_body', parts, scene, 0.35));
    add(bake(box('v1', scene, 0.04, 0.04, 4.4), [0.72, 0.47, -0.3]), veins);
    add(bake(box('v2', scene, 0.04, 0.04, 4.4), [-0.72, 0.47, -0.3]), veins);
    add(bake(MeshBuilder.CreateSphere('eye', { diameter: 0.36, segments: 8 }, scene), [0, 1.45, -0.7]), core);
  } else {
    // gunboat
    const parts: Mesh[] = [
      paint(bake(box('hull', scene, 1.3, 0.5, 2.8), [0, 0.1, -0.2]), '#3a3d44'),
      paint(bake(MeshBuilder.CreateCylinder('bow', { tessellation: 3, height: 0.5, diameter: 1.5 }, scene), [0, 0.1, 1.35], [0, Math.PI / 2, 0], [1, 1, 0.9]), '#3a3d44'),
      paint(bake(box('deck', scene, 1.1, 0.06, 3.4), [0, 0.37, 0]), '#5a5e66'),
      paint(bake(box('cabin', scene, 0.8, 0.5, 0.9), [0, 0.65, -0.5]), '#4c5058'),
      paint(bake(MeshBuilder.CreateCylinder('turret', { height: 0.25, diameter: 0.5, tessellation: 10 }, scene), [0, 0.52, 0.6]), '#2c2f35'),
      paint(bake(box('gun', scene, 0.08, 0.08, 0.7), [0, 0.6, 0.95]), '#1f2126'),
    ];
    // Kovan büyümesi: mor şişkinlikler
    for (const [x, z, r] of [[0.45, -1.2, 0.35], [-0.4, 0.1, 0.28], [0.3, 0.9, 0.22], [-0.3, -0.9, 0.3]] as const) {
      parts.push(paint(bake(MeshBuilder.CreateIcoSphere('growth', { radius: r, subdivisions: 1 }, scene), [x, 0.45, z]), '#4a2a5c'));
    }
    add(merge('boat_body', parts, scene, 0.35));
    add(bake(box('v1', scene, 0.04, 0.04, 2.2), [0.55, 0.42, -0.2]), veins);
    add(bake(box('v2', scene, 0.04, 0.04, 2.2), [-0.55, 0.42, -0.2]), veins);
    add(bake(MeshBuilder.CreateSphere('eye', { diameter: 0.28, segments: 8 }, scene), [0, 0.95, -0.5]), core);
  }
  return { root, spinners, afterburner, turrets: [] };
}

// ---------------------------------------------------------------- dekor (thin instance tabanları)

export type DecorKind =
  | 'cypress'
  | 'olive'
  | 'palm'
  | 'house'
  | 'houseDome'
  | 'mosque'
  | 'tower'
  | 'rock'
  | 'cliff'
  | 'bush'
  | 'pier'
  | 'fishingBoat'
  | 'wreck'
  // düşman üssü (kodla çizilir; bkz. terrain `bases`)
  | 'hangar'
  | 'baseWall'
  | 'baseTile'
  | 'helipad'
  // bozkır yer işaretleri (bkz. shared TerrainFeature: chimneys, caravanserai)
  | 'chimney'
  | 'caravanserai'
  // gerçek yer haritaları: taş kemer köprü (bridge öğesi), kavak (Kızılırmak kıyısı), görünüm dekoru (shared TerrainProp)
  | 'bridge_arch'
  | 'poplar'
  | 'balloon'
  | 'wind_turbine'
  | 'lighthouse'
  | 'castle'
  // bozkır bitkileri (İç Anadolu): söğüt, iğde, meşe, ardıç, kayısı/badem, ılgın, geven/yavşan
  | 'willow'
  | 'oleaster'
  | 'oak'
  | 'juniper'
  | 'fruitTree'
  | 'tamarisk'
  | 'steppeShrub'
  // Karadeniz (Bölüm 4; dekor_karadeniz.py): ladin, kayın, kızılağaç, fındık, ormangülü ve yer yapıları (shared ForestPropKind)
  | 'spruce'
  | 'beech'
  | 'alder'
  | 'hazel'
  | 'rhododendron'
  | 'yayla_house'
  | 'serender'
  | 'monastery'
  | 'dam_wall'
  | 'cable_pylon'
  | 'mine_tower'
  | 'tea_factory'
  // Bölüm 4 gerçek yer işaretleri (dekor_karadeniz_yer.py; shared ForestLandmarkKind)
  | 'mine_adit'
  | 'coal_cart'
  | 'coal_pier'
  | 'tea_hill'
  | 'tea_harvest'
  | 'tea_cableway'
  | 'tunnel_portal'
  | 'viaduct'
  | 'hazel_harvest'
  | 'paraglider'
  | 'twin_mosque'
  | 'lake_pier'
  | 'aqueduct'
  | 'log_pile'
  | 'fire_tower'
  | 'switchyard'
  | 'tunnel_ridge'
  | 'tunnel_ridge_end'
  | 'road_cut'
  | 'dam_rockfill'
  | 'dam_arch'
  | 'cable_wreck'
  | 'yayla_herd'
  // üs çevresi (dekor_cevre.py; bkz. shared BASE_RING)
  | 'ruinCoast'
  | 'ruinIslands'
  | 'ruinSteppe'
  | 'ruinForest'
  | 'outpostCoast'
  | 'outpostIslands'
  | 'outpostSteppe'
  | 'outpostForest';
/** Kodla çizilen yer tutucusu olan türler. Diğerleri yalnızca modeli eklenince haritada görünür. */
/** Bu türe manifest'ten (kullanıcının eklediği) model var mı */
export const hasCustomDecor = (kind: DecorKind): boolean => (decorManifest[kind]?.length ?? 0) > 0;
/** Model yoksa kodla çizilen yer tutucu (yalnızca modeli eksik türler; eski kutu evler vb. artık kullanılmaz) */
export const PLACEHOLDER_KINDS: DecorKind[] = ['hangar', 'baseWall', 'baseTile', 'helipad'];

/**
 * Hazır doğa modelleri (Quaternius – Stylized Nature MegaKit, CC0): `public/models/nature/`.
 * Her tür birkaç varyanttan oluşur; her varyant birden çok mesh içerebilir (gövde + yaprak).
 * Yüklenemezse arazi kodla çizilen yer tutucuları kullanır.
 */
// Eski hazır doğa paketi (Quaternius) devre dışı: yalnızca kullanıcının eklediği modeller (manifest.decor) kullanılır.
const NATURE: Partial<Record<DecorKind, { files: string[]; height: number }>> = {};

/** taş kemer köprü modelinin standart boyu (en uzun yatay kenar, birim) */
export const BRIDGE_ARCH_LEN = 12;
/**
 * Dekor türlerinin oyundaki ölçüsü: ağaç/kaya/çalı boyuna (height), ev/iskele/tekne yataydaki
 * en uzun kenarına (length) göre ölçeklenir. Yer tutucu modellerle aynı boyutlar.
 */
const DECOR_FIT: Record<DecorKind, { height?: number; length?: number }> = {
  olive: { height: 2.9 },
  cypress: { height: 3.6 },
  bush: { height: 0.85 },
  rock: { height: 0.9 },
  // canlı 3B evler: ekranda okunsun diye pişmiş hâlden (1,95 / 1,7) biraz büyük
  house: { length: 2.4 },
  houseDome: { length: 2.1 },
  pier: { length: 5 },
  fishingBoat: { length: 1.15 },
  palm: { height: 3.2 },
  mosque: { length: 4.2 },
  tower: { height: 4.8 },
  cliff: { length: 3.6 },
  wreck: { length: 1.5 },
  hangar: { length: 7 },
  baseWall: { length: 4 },
  baseTile: { length: 4 },
  helipad: { length: 4.4 },
  chimney: { height: 3.6 },
  caravanserai: { length: 20 },
  // köprü: en uzun yatay kenar bridge öğesinin boyuna (w) ölçeklenir (yerleşimde s = w / BRIDGE_ARCH_LEN)
  bridge_arch: { length: BRIDGE_ARCH_LEN },
  poplar: { height: 4.2 },
  // görünüm dekoru: oyun kamerasından (~58 birim yukarıdan) siluet okunsun diye gerçek orandan büyük
  balloon: { height: 2.6 },
  // türbin tepesi (ada yamacında, zemin ≤ 2,3) uçuş irtifasının (ALT_HIGH) altında kalsın
  wind_turbine: { height: 8.5 },
  lighthouse: { height: 6 },
  castle: { length: 9 },
  willow: { height: 3.2 },
  oleaster: { height: 2.2 },
  oak: { height: 2.2 },
  juniper: { height: 2 },
  fruitTree: { height: 1.9 },
  tamarisk: { height: 1.1 },
  steppeShrub: { height: 0.35 },
  spruce: { height: 3.8 },
  beech: { height: 2.9 },
  alder: { height: 2.6 },
  hazel: { height: 1.4 },
  rhododendron: { height: 0.6 },
  // taban ölçüleri shared terrain.ts PROP_HALF ile aynı
  yayla_house: { length: 3.4 },
  serender: { length: 2.4 },
  monastery: { length: 13 },
  dam_wall: { length: 18 },
  // teleferik: kablo boyu direk aralığıdır (haritada 12 birimde bir), hat kesintisiz görünür
  cable_pylon: { length: 12 },
  mine_tower: { length: 8 },
  tea_factory: { length: 8 },
  mine_adit: { length: 14 },
  coal_cart: { length: 6.5 },
  coal_pier: { length: 12 },
  tea_hill: { length: 13 },
  tea_harvest: { length: 4.2 },
  tea_cableway: { length: 9 },
  tunnel_portal: { length: 13 },
  viaduct: { length: 12.1 },
  hazel_harvest: { length: 6 },
  paraglider: { length: 2.8 },
  twin_mosque: { length: 6.5 },
  lake_pier: { length: 5.5 },
  aqueduct: { length: 13 },
  log_pile: { length: 4 },
  fire_tower: { length: 4 },
  switchyard: { length: 7 },
  // 36 m = 12 birim: viyadükle aynı ölçek, 12 birimde bir dizilir
  tunnel_ridge: { length: 52 / 3 },
  tunnel_ridge_end: { length: 52 / 3 },
  road_cut: { length: 16 },
  dam_rockfill: { length: 20 },
  dam_arch: { length: 22 },
  cable_wreck: { length: 10 },
  yayla_herd: { length: 5.5 },
  ruinCoast: { length: 5 },
  ruinIslands: { length: 5 },
  ruinSteppe: { length: 5 },
  ruinForest: { length: 5 },
  outpostCoast: { length: 4.5 },
  outpostIslands: { length: 4.5 },
  outpostSteppe: { length: 4.5 },
  outpostForest: { length: 4.5 },
};

const natureMats = new Map<number, StandardMaterial>();

/**
 * glTF PBR malzemesini sahnenin ışık düzenine uyan StandardMaterial'a çevirir
 * (ortam dokusu olmadan PBR çok karanlık kalıyor). Yapraklar: alfa kesme + iki yüzlü ışık.
 */
function natureMaterial(scene: Scene, src: Material): StandardMaterial {
  const cached = natureMats.get(src.uniqueId);
  if (cached) return cached;
  const pbr = src as unknown as { albedoTexture?: BaseTexture | null; albedoColor?: Color3; transparencyMode?: number | null };
  let tex = pbr.albedoTexture ?? null;
  // glTF yükleyicisi renk dokusunu sRGB (doğrusal) formatta yükler; StandardMaterial bunu çok koyu,
  // pişirme hedefinde neredeyse siyah çiziyordu. Aynı dosyayı düz doku olarak yeniden yükle.
  const url = (tex as Texture | null)?.url?.replace(/^data:/, '');
  if (tex && url && !url.startsWith('data:')) {
    tex = new Texture(url, scene, { invertY: (tex as Texture).invertY, samplingMode: Texture.TRILINEAR_SAMPLINGMODE });
  }
  const leafy = /leaf|leaves|flower|grass|bush/i.test(src.name);
  const m = new StandardMaterial(`nature_${src.name}`, scene);
  m.diffuseTexture = tex;
  if (tex && (leafy || pbr.transparencyMode === 1)) {
    tex.hasAlpha = true;
    m.useAlphaFromDiffuseTexture = false;
    m.backFaceCulling = false;
    m.twoSidedLighting = true;
  }
  m.specularColor.set(0.04, 0.04, 0.04);
  // yukarıdan bakışta tepe gölgede kalmasın: hafif kendi rengiyle aydınlanma
  if (leafy) {
    // yapraklar: biraz daha doygun ve canlı yeşil
    // Yaprak kartları çoğunlukla dik durur; tepeden bakışta güneşi az alıp kararıyorlardı.
    // emissive burada dokuyla çarpılan sabit bir ek ışık gibi davranır: yaprakları içten aydınlatır.
    m.diffuseColor.set(0.95, 1.15, 0.8);
    m.emissiveColor.set(0.32, 0.36, 0.28);
  } else {
    m.emissiveColor.set(0.1, 0.1, 0.09);
  }
  if (tex) m.emissiveTexture = null;
  // dokusuz malzeme: glTF temel rengini kullan
  if (!tex && pbr.albedoColor) m.diffuseColor = pbr.albedoColor.clone();
  natureMats.set(src.uniqueId, m);
  return m;
}

/**
 * Dekor parlaklık ayarı. GLB'lerin dokuları çok farklı parlaklıkta geliyor (koyu ahşap çatılı ev,
 * koyu yaşlı ağaç, buna karşın çok parlak çalı). Sabit bir çarpan bazılarını karartıp bazılarını
 * neon yapıyordu. Artık her modelin dokusunun ortalama parlaklığı ölçülüp hedefe çekiliyor
 * (model içindeki pencere/duvar gibi karşıtlık korunur: kazanç model başına tektir).
 */
export const DECOR_LIGHT = {
  /** hedef ortalama doğrusal parlaklık (≈ sRGB 0,55 yaprak / 0,53 yapı) */
  leafTarget: 0.26,
  solidTarget: 0.24,
  /** kazanç sınırları (dokuyu en fazla bu kadar açar / kısar) */
  leafMax: 4.2,
  solidMax: 2.2,
  /** açık renkli modeller (ör. mosque_2, doku ort. ~155) kısılabilsin */
  min: 0.45,
  /** yapraklar hafif sıcak-yeşil */
  leafTint: [1, 1.05, 0.88] as [number, number, number],
  /**
   * Öz ışık (emissive) payı: yön ışığını az alan dik yaprak kartları ve duvarlar kararmasın.
   * Pişirmede ışık 0,4'e kısılıp gösterimde 2,5 kat açıldığı için emissive de 2,5 kat görünür.
   */
  leafEmissive: 0.45,
  solidEmissive: 0.3,
  /** canlı (LOD) dekor: güneş yansıması payı (PBR varsayılanı 1) */
  liveSpecular: 0.25,
  /** canlı LOD'da köşe renkli (dokusuz) malzemenin ek kazancı: pişmişteki emissive katkısının yerini tutar (1,6 canlı evlerde fazla parlaktı) */
  liveVcolBoost: 1.15,
  /** canlı (dokulu) dekorda öz ışık payı çarpanı */
  liveEmissive: 0.35,
};

const LEAFY = /leaf|leaves|flower|grass|bush|foliage|palm|cap|treetop|canopy/i;

const srgbToLin = (v: number) => {
  v /= 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};

let lumCanvas: HTMLCanvasElement | null = null;
let lumCtx: CanvasRenderingContext2D | null = null;

/** GPU->CPU readPixels takılması olmadan 16×16 2B tuval üzerinden doğrusal parlaklık ölçer; okunamazsa 0.26 (sRGB 0.55) döner. */
async function textureLuminance(tex: BaseTexture): Promise<number | null> {
  try {
    await new Promise<void>((r) => BaseTexture.WhenAllReady([tex], r));
    const it = tex.getInternalTexture() as { _workingCanvas?: CanvasImageSource; _source?: CanvasImageSource } | null;
    const src = it?._workingCanvas ?? it?._source;
    if (!src || typeof document === 'undefined') return 0.26;
    if (!lumCanvas) {
      lumCanvas = document.createElement('canvas');
      lumCanvas.width = 16;
      lumCanvas.height = 16;
      lumCtx = lumCanvas.getContext('2d', { willReadFrequently: true });
    }
    if (!lumCtx) return 0.26;
    lumCtx.clearRect(0, 0, 16, 16);
    lumCtx.drawImage(src, 0, 0, 16, 16);
    const px = lumCtx.getImageData(0, 0, 16, 16).data;
    let sum = 0;
    let n = 0;
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3]! < 128) continue;
      sum += 0.2126 * srgbToLin(px[i]!) + 0.7152 * srgbToLin(px[i + 1]!) + 0.0722 * srgbToLin(px[i + 2]!);
      n++;
    }
    return n ? sum / n : 0.26;
  } catch {
    return 0.26;
  }
}

/** Pişirilen köşe renkli dekorun (kaya, dağ) öz ışığı: emissive köşe rengiyle çarpılır, gölgeli yanlar kararmaz ama tek renge de boyanmaz. */
class VertexGlowPlugin extends MaterialPluginBase {
  constructor(material: PBRMaterial) {
    // katsayı malzemenin metadata'sında: taban kurucu `getCustomCode`u alt sınıf alanları atanmadan çağırır
    super(material, 'VertexGlow', 210, undefined, true, true);
  }
  override getClassName(): string {
    return 'VertexGlowPlugin';
  }
  override getCustomCode(type: string): Record<string, string> | null {
    if (type !== 'fragment') return null;
    return { CUSTOM_FRAGMENT_BEFORE_FINALCOLORCOMPOSITION: `#if defined(VERTEXCOLOR) || defined(INSTANCESCOLOR)\nfinalEmissive += vColor.rgb * ${Number(this._material.metadata?.vertexGlow ?? 0).toFixed(4)};\n#endif` };
  }
}

/** Haritanın dekor görünümü (setDecorLook): yaprak rengi ve yukarı bakan yüzeylere kar. Uniform olduğu için harita değişince malzeme yeniden derlenmez. */
const decorLook = { snow: 0, leaf: [1, 1, 1] as readonly number[], hill: [0, 0, 0, 0] as readonly number[] };
/** `hill`: tepe ve dağ modellerinin otu haritanın ot rengine döner (doğrusal rgb, w = pay) */
export function setDecorLook(l: { snow: number; leaf: readonly number[]; hill: readonly number[] }): void {
  Object.assign(decorLook, { snow: l.snow, leaf: l.leaf, hill: l.hill });
}
/** yaprağını renklendirme payı: geniş yapraklı ağaç tam, ladin (her mevsim yeşil) az */
const leafShare = (name: string): number => (/_(kizilagac|kayin|findik|ormangulu)_(koyu|acik)/.test(name) ? 1 : /_ladin_(koyu|acik)/.test(name) ? 0.3 : 0);

/**
 * Otoyol modellerinde asfaltı işaretler (köşe rengi alfası 0): karda araç geçen şerit temiz kalır, kar banket ve refüjde birikir.
 * Şeritler dekor_karadeniz_yer.py `_yolserit`: iki yönde x = ±(1,9..9,3), yukarı bakan ve gri köşeler.
 */
function markAsphalt(m: Mesh): void {
  if (!m.material || /etek/.test(m.material.name)) return;
  const p = m.getVerticesData('position');
  const n = m.getVerticesData('normal');
  const c = m.getVerticesData('color');
  if (!p || !n || !c) return;
  const count = p.length / 3;
  const st = c.length / count;
  const out = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const r = c[i * st]!;
    const g = c[i * st + 1]!;
    const b = c[i * st + 2]!;
    const x = Math.abs(p[i * 3]!);
    const road = x > 1.85 && x < 9.35 && n[i * 3 + 1]! > 0.9 && Math.max(r, g, b) - Math.min(r, g, b) < 0.3;
    out.set([r, g, b, road ? 0 : 1], i * 4);
  }
  m.setVerticesData('color', out, false, 4);
  m.hasVertexAlpha = false;
}

class DecorLookPlugin extends MaterialPluginBase {
  constructor(material: PBRMaterial) {
    super(material, 'DecorLook', 220, undefined, true, true);
  }
  override getClassName(): string {
    return 'DecorLookPlugin';
  }
  override getUniforms(): { ubo: { name: string; size: number; type: string }[]; fragment: string } {
    return { ubo: [{ name: 'gkLook', size: 4, type: 'vec4' }, { name: 'gkHill', size: 4, type: 'vec4' }], fragment: 'uniform vec4 gkLook;\nuniform vec4 gkHill;' };
  }
  override bindForSubMesh(ubo: UniformBuffer): void {
    const k = Number(this._material.metadata?.leafShare ?? 0);
    // kışın orman gülü çiçek açmaz: mor çiçek koyu yeşile döner
    const l = decorLook.snow > 0 && /ormangulu_acik/.test(this._material.name) ? [0.22, 1.1, 0.25] : decorLook.leaf;
    const h = decorLook.hill;
    ubo.updateFloat4('gkLook', 1 + (l[0]! - 1) * k, 1 + (l[1]! - 1) * k, 1 + (l[2]! - 1) * k, decorLook.snow);
    ubo.updateFloat4('gkHill', h[0]!, h[1]!, h[2]!, /dk_dogal/.test(this._material.name) ? h[3]! : 0);
  }
  override getCustomCode(type: string): Record<string, string> | null {
    // opak malzemede Babylon köşe alfasını geçirmez; asfalt işareti (markAsphalt) için elle geçirilir
    if (type === 'vertex') return { CUSTOM_VERTEX_MAIN_END: '#if defined(VERTEXCOLOR) && !defined(VERTEXALPHA) && !defined(INSTANCESCOLOR)\nvColor.a = color.a;\n#endif' };
    if (type !== 'fragment') return null;
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: `#ifndef GK_SNOW
#define GK_SNOW
float gkSnow(vec3 n, vec3 p) {
  float w = sin(p.x * 3.1 + sin(p.z * 2.3) * 1.7) * sin(p.z * 3.7 + sin(p.x * 1.9) * 1.3);
  return smoothstep(0.35, 0.8, abs(n.y) + w * 0.16);
}
#endif`,
      CUSTOM_FRAGMENT_BEFORE_FINALCOLORCOMPOSITION: `float gkS = gkLook.w * gkSnow(vNormalW, vPositionW) * 0.88;
#if defined(VERTEXCOLOR) && !defined(VERTEXALPHA) && !defined(INSTANCESCOLOR)
gkS *= smoothstep(0.3, 0.9, vColor.a);
#endif
vec3 gkA = max(surfaceAlbedo, vec3(0.02));
float gkG = gkHill.w * smoothstep(0.02, 0.25, (gkA.g - max(gkA.r, gkA.b)) / gkA.g);
vec3 gkT = mix(vec3(1.0), gkHill.rgb * (dot(gkA, vec3(0.3, 0.59, 0.11)) / max(dot(gkHill.rgb, vec3(0.3, 0.59, 0.11)), 0.01)) / gkA, gkG);
finalDiffuse *= gkT;
finalEmissive *= gkT;
gkA = max(gkA * gkT, vec3(0.02));
finalDiffuse = mix(finalDiffuse * gkLook.rgb, finalDiffuse / gkA * vec3(0.7, 0.75, 0.82), gkS);
finalEmissive = mix(finalEmissive * gkLook.rgb, vec3(0.2, 0.22, 0.25), gkS);`,
    };
  }
}

/**
 * GLB dekorun kendi PBR malzemesi ortam dokusu olmadan (yalnızca güneş + gök ışığı) tepeden çok koyu
 * pişiyordu. Metalikliği kapat, dokuyu ölçüp model başına tek kazançla hedef parlaklığa çek ve
 * temel rengi hafif öz ışık olarak ekle.
 */
async function brightenDecorVariant(meshes: Mesh[], light = 1, live = false): Promise<void> {
  const mats = new Map<PBRMaterial, number>();
  for (const m of meshes) {
    if (m.material instanceof PBRMaterial && !m.material.metadata?.decorLit) mats.set(m.material, (mats.get(m.material) ?? 0) + m.getTotalVertices());
  }
  // model başına ağırlıklı ortalama (köşe sayısı ≈ yüzey payı)
  const acc = { leaf: [0, 0], solid: [0, 0] };
  const lum = new Map<PBRMaterial, number>();
  // LOD'larda doku rengi köşe rengine işlenmiş (tools/assets/lod.mjs): parlaklık köşe renklerinden ölçülür
  const vcol = new Set<PBRMaterial>();
  const vcolLum = (mat: PBRMaterial): number => {
    let sum = 0;
    let n = 0;
    for (const m of meshes) {
      if (m.material !== mat) continue;
      const c = m.getVerticesData('color');
      if (!c) continue;
      const st = c.length / m.getTotalVertices();
      for (let i = 0; i < c.length; i += st) {
        sum += 0.2126 * c[i]! + 0.7152 * c[i + 1]! + 0.0722 * c[i + 2]!;
        n++;
      }
    }
    return n ? sum / n : 1;
  };
  for (const [mat, w] of mats) {
    // glTF temel rengi doğrusal; pişirilmiş doku ise gösterimde gama rengi sayılır (PBR çıktısı olduğu gibi yazılır).
    // Doğrusal kalırsa ton karesi alınmış gibi koyulaşıp aşırı doyuyordu (kiremit → saf kırmızı, kurşun gri → lacivert).
    // Parlaklık aşağıdaki kazançla yine hedefe çekilir.
    const base = mat.albedoColor.toGammaSpace();
    mat.albedoColor = base;
    const hasVcol = !mat.albedoTexture && meshes.some((m) => m.material === mat && m.isVerticesDataPresent('color'));
    if (hasVcol) vcol.add(mat);
    const t = mat.albedoTexture ? await textureLuminance(mat.albedoTexture) : hasVcol ? vcolLum(mat) : 1;
    if (t === null) continue;
    const l = t * (0.2126 * base.r + 0.7152 * base.g + 0.0722 * base.b);
    lum.set(mat, l);
    const a = LEAFY.test(mat.name) ? acc.leaf : acc.solid;
    a[0] += l * w;
    a[1] += w;
  }
  const L = DECOR_LIGHT;
  const gain = (a: number[], target: number, max: number) => (a[1]! > 0 ? Math.min(max, Math.max(L.min, target / Math.max(0.01, a[0]! / a[1]!))) : 1);
  const gLeaf = gain(acc.leaf, L.leafTarget, L.leafMax);
  const gSolid = gain(acc.solid, L.solidTarget, L.solidMax);
  for (const mat of mats.keys()) {
    mat.metadata = { ...(mat.metadata ?? {}), decorLit: true };
    mat.metallic = 0;
    // specular-glossiness dönüşümü IOR'u 1000 yapıyor: yüzey ayna gibi olup ortam ışığı olmadan siyah çıkıyordu
    mat.indexOfRefraction = 1.5;
    mat.roughness = Math.max(mat.roughness ?? 1, 0.75);
    const leafy = LEAFY.test(mat.name);
    mat.metadata.leafShare = leafShare(mat.name);
    new DecorLookPlugin(mat);
    // canlı LOD'da köşe renkli malzemenin emissive'i yok: pişmiş hâldeki emissive payı kadar açılır
    const g = (leafy ? gLeaf : gSolid) * light * (vcol.has(mat) && live ? DECOR_LIGHT.liveVcolBoost : 1);
    if (vcol.has(mat) && !live) {
      // eteği saydamlaşan kaya/dağ: kendi arka yüzleri öne çıkmasın diye derinlik de yazılır
      if (mat.needAlphaBlending() || /etek/.test(mat.name)) {
        mat.transparencyMode = PBRMaterial.PBRMATERIAL_ALPHABLEND;
        mat.forceDepthWrite = true;
        for (const m of meshes) if (m.material === mat) m.hasVertexAlpha = true;
      }
      mat.metadata.vertexGlow = L.solidEmissive * g;
      new VertexGlowPlugin(mat);
    }
    const tint = leafy ? L.leafTint : [1, 1, 1];
    const c = new Color3(mat.albedoColor.r * tint[0]! * g, mat.albedoColor.g * tint[1]! * g, mat.albedoColor.b * tint[2]! * g);
    mat.albedoColor = c;
    if (mat.albedoTexture) mat.emissiveTexture = mat.albedoTexture;
    // köşe renkli malzemede emissive düz tek renk olurdu (köşe rengiyle çarpılmaz): her yeri aynı açık tona boyuyordu
    // canlı çizimde ışık kısılmıyor: pişirmeye göre ayarlı öz ışık evleri soldurup beyazlatıyordu
    mat.emissiveColor = vcol.has(mat) ? Color3.Black() : c.scale((leafy ? L.leafEmissive : L.solidEmissive) * (live ? L.liveEmissive : 1));
    if (live) {
      // Canlı çizimde tepeden bakan kamera güneşin yansımasını görüyor: PBR parlaması evleri gri-beyaza boğuyordu.
      // (Pişirmede bakış açısı farklı ve ışık kısık olduğu için görünmüyordu.)
      mat.specularIntensity = DECOR_LIGHT.liveSpecular;
      mat.environmentIntensity = 0;
    }
  }
}

/** Bir varyant: dünya dönüşümü pişirilmiş, gizli, tabanı y=0'da ve merkezi x=z=0'da olan mesh'ler. */
export type DecorVariant = Mesh[];

/**
 * Dekor modellerini yükler. `lod`: yalnızca verilen türlerin düşük üçgenli sürümleri (models/decor/lod/, `npm run lod`);
 * canlı 3B çizilen dekor için. Dosyası olmayan varyant atlanır.
 */
/**
 * Aynı malzemeyi paylaşan dekor parçalarını tek modelde birleştirir. Parçaların dönüşümü zaten köşelere pişmiş ve
 * ebeveynsiz olduğundan görünüm birebir aynı kalır; çizim çağrısı parça başına değil malzeme başına olur
 * (iskele 7-10, tekne 5-7 parça → 1). Birleştirilemeyen grup (farklı köşe öznitelikleri) olduğu gibi kalır.
 */
export function mergeDecorParts(meshes: Mesh[]): Mesh[] {
  const groups = new Map<Material | null, Mesh[]>();
  const out: Mesh[] = [];
  for (const m of meshes) {
    // dönen rotor ayrı kalır (bkz. loadDecorVariants spinHub)
    if (m.metadata?.spinHub) {
      out.push(m);
      continue;
    }
    const k = m.material ?? null;
    const g = groups.get(k);
    if (g) g.push(m);
    else groups.set(k, [m]);
  }
  for (const g of groups.values()) {
    if (g.length < 2) {
      out.push(...g);
      continue;
    }
    const first = g[0]!;
    let merged: Mesh | null = null;
    try {
      merged = Mesh.MergeMeshes(g, false, true);
    } catch {
      merged = null;
    }
    if (!merged) {
      out.push(...g);
      continue;
    }
    merged.name = first.name;
    merged.isVisible = first.isVisible;
    merged.isPickable = false;
    for (const m of g) m.dispose(false, false);
    out.push(merged);
  }
  return out;
}

export async function loadDecorVariants(scene: Scene, lod?: readonly DecorKind[]): Promise<Partial<Record<DecorKind, DecorVariant[]>>> {
  const out: Partial<Record<DecorKind, DecorVariant[]>> = {};
  const kinds = lod
    ? new Set<DecorKind>(lod.filter((k) => decorManifest[k]?.length))
    : new Set<DecorKind>([...(Object.keys(NATURE) as DecorKind[]), ...(Object.keys(decorManifest) as DecorKind[])]);
  const span = lod ? BOOT_SPAN.lod : BOOT_SPAN.decor;
  let kindsDone = 0;
  await Promise.all(
    [...kinds].map(async (kind) => {
      // manifest'teki (yapay zekâ / Meshy) modeller hazır doğa paketinin yerine geçer
      const custom = decorManifest[kind] ?? [];
      const sources = custom.length
        ? custom.map((d) => ({ url: `models/${lod ? d.file.replace(/^decor\//, 'decor/lod/') : d.file}`, name: d.file, keepPbr: true, light: lod ? 1 : (d.light ?? 1), scale: d.scale ?? 1, rotY: d.rotY ?? 0 }))
        : (NATURE[kind]?.files ?? []).map((f) => ({ url: `models/nature/${f}.gltf`, name: f, keepPbr: false, light: 1, scale: 1, rotY: 0 }));
      const fit = DECOR_FIT[kind];
      const variants = (
        await Promise.all(
          sources.map(async (src) => {
            try {
              const c = await LoadAssetContainerAsync(src.url, scene);
              c.addAllToScene();
              const meshes = c.meshes.filter((m): m is Mesh => m instanceof Mesh && m.getTotalVertices() > 0);
              // rotor (ör. TURBIN_1_rotor): göbek konumu ve dönme ekseni (düğümün yerel z'si) pişirmeden önce alınır
              const spin = new Map<Mesh, { hub: Vector3; axis: Vector3 }>();
              const rotY = Matrix.RotationY((src.rotY * Math.PI) / 180);
              // glTF kök düğümünün (sağ el → sol el) dönüşümü dahil dünya dönüşümünü köşelere pişir
              for (const m of meshes) {
                m.computeWorldMatrix(true);
                if (ROTOR_DECOR.test(m.name)) {
                  const w = m.getWorldMatrix();
                  spin.set(m, { hub: Vector3.TransformCoordinates(Vector3.TransformCoordinates(Vector3.Zero(), w), rotY), axis: Vector3.TransformNormal(Vector3.TransformNormal(new Vector3(0, 0, 1), w), rotY).normalize() });
                }
                m.setParent(null);
                m.bakeCurrentTransformIntoVertices();
                if (src.rotY) {
                  m.rotation.y = (src.rotY * Math.PI) / 180;
                  m.bakeCurrentTransformIntoVertices();
                }
              }
              for (const n of c.transformNodes) n.dispose();
              for (const m of c.meshes) if (!meshes.includes(m as Mesh)) m.dispose();
              if (/road_cut|viaduct|tunnel_portal/.test(src.url)) for (const m of meshes) markAsphalt(m);
              // boyutla ve tabana oturt
              let min = new Vector3(Infinity, Infinity, Infinity);
              let max = new Vector3(-Infinity, -Infinity, -Infinity);
              for (const m of meshes) {
                m.refreshBoundingInfo();
                const bb = m.getBoundingInfo().boundingBox;
                min = Vector3.Minimize(min, bb.minimumWorld);
                max = Vector3.Maximize(max, bb.maximumWorld);
              }
              const k =
                (fit.height
                  ? fit.height / Math.max(0.001, max.y - min.y)
                  : (fit.length ?? 1) / Math.max(0.001, max.x - min.x, max.z - min.z)) * src.scale;
              const cx = (min.x + max.x) / 2;
              const cz = (min.z + max.z) / 2;
              for (const m of meshes) {
                m.position.set(-cx * k, -min.y * k, -cz * k);
                m.scaling.setAll(k);
                m.bakeCurrentTransformIntoVertices();
                const sp = spin.get(m);
                if (sp) m.metadata = { ...(m.metadata ?? {}), spinHub: sp.hub.scale(k).addInPlaceFromFloats(-cx * k, -min.y * k, -cz * k), spinAxis: sp.axis };
                m.isVisible = false;
                m.isPickable = false;
                m.name = `${src.name}_${m.name}`;
                // Meshy/Hunyuan GLB'leri kendi PBR malzemesiyle (oyuncu uçağı gibi); doğa paketi StandardMaterial'a çevrilir
                if (m.material && !src.keepPbr) m.material = natureMaterial(scene, m.material);
              }
              if (src.keepPbr) await brightenDecorVariant(meshes, src.light, !!lod);
              const parts = mergeDecorParts(meshes);
              return parts.length ? parts : null;
            } catch (e) {
              if (lod) return null; // LOD üretilmemiş: o varyant canlı çizilmez
              console.warn(`Dekor modeli yüklenemedi: ${src.url}`, e);
              return null;
            }
          }),
        )
      ).filter((v): v is DecorVariant => v !== null);
      if (variants.length) out[kind] = variants;
      bootSpan(span, ++kindsDone, kinds.size);
    }),
  );
  return out;
}

export function buildDecorBase(scene: Scene, kind: DecorKind): Mesh {
  let parts: Mesh[] = [];
  switch (kind) {
    case 'cypress':
      parts = [
        paint(bake(MeshBuilder.CreateCylinder('t', { height: 0.5, diameter: 0.14, tessellation: 5 }, scene), [0, 0.25, 0]), '#5a4330'),
        paint(bake(MeshBuilder.CreateCylinder('c', { height: 2.4, diameterTop: 0.05, diameterBottom: 0.75, tessellation: 7 }, scene), [0, 1.6, 0]), '#2f5a2c'),
      ];
      break;
    case 'olive':
      parts = [
        paint(bake(MeshBuilder.CreateCylinder('t', { height: 0.6, diameter: 0.16, tessellation: 5 }, scene), [0, 0.3, 0]), '#6b5440'),
        paint(bake(MeshBuilder.CreateIcoSphere('c', { radius: 0.75, subdivisions: 1 }, scene), [0, 0.95, 0], undefined, [1, 0.75, 1]), '#7d9346'),
      ];
      break;
    case 'house':
      parts = [
        paint(bake(box('w', scene, 1.5, 1, 1.2), [0, 0.5, 0]), '#f1ede4'),
        paint(bake(MeshBuilder.CreateCylinder('r', { tessellation: 3, height: 1.6, diameter: 0.95 }, scene), [0, 1.22, 0], [0, 0, Math.PI / 2], [1, 1, 1.45]), '#c25a3a'),
        paint(bake(box('d', scene, 0.3, 0.5, 0.04), [0.3, 0.25, 0.61]), '#2a6fb0'),
      ];
      break;
    case 'houseDome':
      parts = [
        paint(bake(box('w', scene, 1.3, 1.2, 1.3), [0, 0.6, 0]), '#f5f2ea'),
        paint(bake(MeshBuilder.CreateSphere('dome', { diameter: 0.9, segments: 8, slice: 0.5 }, scene), [0, 1.2, 0]), '#2b6cc4'),
      ];
      break;
    case 'bush':
      parts = [paint(bake(MeshBuilder.CreateIcoSphere('b', { radius: 0.45, subdivisions: 1 }, scene), [0, 0.3, 0], undefined, [1, 0.7, 1]), '#5f7a36')];
      break;
    case 'rock':
      parts = [paint(bake(MeshBuilder.CreateIcoSphere('r', { radius: 0.6, subdivisions: 1 }, scene), [0, 0.15, 0], undefined, [1.2, 0.6, 1]), '#9c9384')];
      break;
    case 'pier':
      parts = [
        paint(bake(box('p', scene, 0.6, 0.12, 5), [0, 0.35, 0]), '#8a6a48'),
        ...[-2, -0.5, 1, 2.4].map((z) => paint(bake(MeshBuilder.CreateCylinder('post', { height: 1.2, diameter: 0.1, tessellation: 5 }, scene), [0.28, -0.2, z]), '#5b4532')),
      ];
      break;
    case 'hangar': {
      // 5 × 7 beton kaide + yarım silindir oluklu çatı; önde koyu kapı, çatıda Öz damarı
      const roof = MeshBuilder.CreateCylinder('roof', { height: 7, diameter: 5, tessellation: 14, arc: 0.5, enclose: true }, scene);
      parts = [
        paint(bake(box('base', scene, 5.2, 0.25, 7.2), [0, 0.12, 0]), '#8d8b84'),
        paint(bake(roof, [0, 0.25, 0], [Math.PI / 2, 0, Math.PI / 2]), '#6f7a6c'),
        paint(bake(box('door', scene, 3.4, 1.9, 0.12), [0, 1.05, -3.52]), '#2b2f31'),
        paint(bake(box('rib1', scene, 5.1, 0.08, 0.18), [0, 2.45, -1.6]), '#566053'),
        paint(bake(box('rib2', scene, 5.1, 0.08, 0.18), [0, 2.45, 1.6]), '#566053'),
        paint(bake(box('vein', scene, 0.22, 0.06, 5.8), [0.6, 2.52, 0.2]), '#b23ad6'),
      ];
      break;
    }
    case 'baseWall':
      // 4 birimlik beton duvar parçası, uçlarında direk; üstünde tel
      parts = [
        paint(bake(box('w', scene, 4, 0.9, 0.35), [0, 0.45, 0]), '#a3a097'),
        paint(bake(box('cap', scene, 4.05, 0.08, 0.45), [0, 0.92, 0]), '#86837b'),
        ...[-1.95, 1.95].map((x) => paint(bake(box('p', scene, 0.4, 1.3, 0.45), [x, 0.65, 0]), '#8b887f')),
        paint(bake(box('wire', scene, 4, 0.05, 0.05), [0, 1.2, 0]), '#3b3b3b'),
      ];
      break;
    case 'baseTile':
      // 4 × 4 beton döşeme: açık ve koyu iki yarım, kenarda derz
      parts = [
        paint(bake(box('t', scene, 3.96, 0.06, 3.96), [0, 0.03, 0]), '#7f7c74'),
        paint(bake(box('t2', scene, 1.9, 0.065, 1.9), [-0.98, 0.031, 0.98]), '#78756e'),
        paint(bake(box('t3', scene, 1.9, 0.065, 1.9), [0.98, 0.031, -0.98]), '#837f77'),
      ];
      break;
    case 'helipad': {
      // koyu daire, beyaz halka ve H
      const disc = MeshBuilder.CreateCylinder('pad', { height: 0.07, diameter: 4.4, tessellation: 24 }, scene);
      const ring = MeshBuilder.CreateTorus('ring', { diameter: 3.7, thickness: 0.16, tessellation: 24 }, scene);
      parts = [
        paint(bake(disc, [0, 0.04, 0]), '#4a4d4f'),
        paint(bake(ring, [0, 0.09, 0], undefined, [1, 0.2, 1]), '#e8e4d8'),
        paint(bake(box('h1', scene, 0.28, 0.04, 1.6), [-0.5, 0.1, 0]), '#e8e4d8'),
        paint(bake(box('h2', scene, 0.28, 0.04, 1.6), [0.5, 0.1, 0]), '#e8e4d8'),
        paint(bake(box('h3', scene, 1, 0.04, 0.26), [0, 0.1, 0]), '#e8e4d8'),
      ];
      break;
    }
    case 'fishingBoat':
      parts = [
        paint(bake(box('h', scene, 0.45, 0.22, 1.1), [0, 0.08, 0]), '#f2f2f0'),
        paint(bake(box('s', scene, 0.47, 0.06, 1.12), [0, 0.2, 0]), '#2a6fb0'),
        paint(bake(box('c', scene, 0.3, 0.25, 0.3), [0, 0.32, -0.15]), '#e0ddd5'),
      ];
      break;
  }
  const m = merge(`decor_${kind}`, parts, scene, kind.startsWith('house') ? 0.15 : 0.05);
  m.isVisible = false;
  return m;
}
