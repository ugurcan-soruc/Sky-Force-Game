import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { BossPartDef } from '@gokpence/shared';
import type { Trail } from './fx';

/**
 * Boss parça görselleri: modelde `part_<id>` düğümü yok; parçanın `at` noktasına (sim silah ofsetiyle aynı yerel çerçeve,
 * +z pruva) yeterince yakın `taret_*` düğümleri o parçaya bağlanır. Parça kopunca fiziksel olarak savrulur,
 * duman/alev bırakır ve geride yanık krater yuvası kalır.
 */

/** düğüm, parça `at` noktasına radius x bu çarpan içindeyse parçaya aittir */
export const PART_NODE_REACH = 1.25;
/** kopan parça yerçekimi: düşüş okunsun diye yumuşak (eskiden 20: parça bir anda ekrandan çıkıyordu) */
export const DETACH_GRAVITY = 13;
export const DETACH_MAX_AGE = 3.2;

export interface PartView {
  id: string;
  /** parçaya bağlanan `taret_*` düğümleri (yoksa prosedürel zırh modülü üretilir) */
  nodes: TransformNode[];
  /** parçaya ait tüm alt mesh'ler (vuruş/kontur/kopma klonu için) */
  partMeshes: AbstractMesh[];
  /** parça noktası, kök-yerel (kök ölçeği hariç): dünya = kök dünya matrisi x (lx, ly, lz) */
  lx: number;
  ly: number;
  lz: number;
  radius: number;
  /** düğümler gizli, duman/alev sürüyor (durumdan türer: parça artık canlı değil) */
  hidden: boolean;
  /** kopma patlaması oynadı (olaydan; olay kaçsa da gizleme durumdan gelir) */
  boomed: boolean;
  smoke: Trail | null;
  fire: Trail | null;
  /** canlı parça hedef halkası ve malzemesi */
  ring?: Mesh;
  ringMat?: StandardMaterial;
  /** parça koptuktan sonra boss üzerinde kalan yanık krater yuvası */
  crater?: Mesh;
  /** son bilinen can oranı (0..1) ve hasar kıvılcım sayacı */
  hpFrac: number;
  sparkCd: number;
}

export interface DetachedPartState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  avx: number;
  avy: number;
  avz: number;
  age: number;
  maxAge: number;
  radius: number;
  impacted: boolean;
}

/** Can oranına göre parça hedef halkası rengi [r, g, b]: sağlam kehribar -> hasarlı turuncu -> kritik kırmızı. */
export function partRingColor(hpFrac: number): [number, number, number] {
  const f = Math.max(0, Math.min(1, hpFrac));
  if (f > 0.65) return [1, 0.74, 0.18];
  if (f > 0.35) return [1, 0.44, 0.08];
  return [1, 0.16, 0.1];
}

/** Kopan boss parçasının başlangıç fizik durumu (saf hesap): boss merkezinden dışa ve yukarı savrulur. */
export function createDetachedPart(
  pos: { x: number; y: number; z: number },
  bossPos: { x: number; y: number; z: number },
  bossVel: { vx: number; vz: number },
  radius: number,
  seed: number,
): DetachedPartState {
  const dx = pos.x - bossPos.x;
  const dz = pos.z - bossPos.z;
  const dist = Math.hypot(dx, dz);
  const s = ((seed % 1000) + 1000) % 1000;
  const sideFallback = s % 2 === 0 ? 1 : -1;
  const baseAng = dist > 0.15 ? Math.atan2(dx, dz) : sideFallback * (Math.PI * 0.5);
  const jitter = ((s % 37) / 36 - 0.5) * 0.55;
  const ang = baseAng + jitter;
  // dışa daha az, yukarı daha çok: parça boss'un yanında havalanıp görünür biçimde döne döne düşer
  const outward = 2.6 + Math.min(2.6, radius * 1.0);
  const up = 6.4 + Math.min(3.2, radius * 1.2) + (pos.y > 2 ? 1.4 : 0);
  const sign = s % 2 === 0 ? 1 : -1;
  return {
    x: pos.x,
    y: pos.y,
    z: pos.z,
    vx: Math.sin(ang) * outward + bossVel.vx * 0.45,
    vy: up,
    vz: Math.cos(ang) * outward + bossVel.vz * 0.35,
    rx: 0,
    ry: 0,
    rz: 0,
    avx: sign * (3.2 + (s % 13) * 0.25),
    avy: -sign * (4.1 + (s % 11) * 0.28),
    avz: sign * (2.6 + (s % 17) * 0.2),
    age: 0,
    maxAge: DETACH_MAX_AGE,
    radius,
    impacted: false,
  };
}

/** Kopmuş parçayı dt kadar ilerletir; su/kara yüzeyine çarptığında veya süresi dolduğunda true döner. */
export function stepDetachedPart(s: DetachedPartState, dt: number, surfaceY: number): boolean {
  if (s.impacted) return true;
  s.age += dt;
  s.vy -= DETACH_GRAVITY * dt;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.z += s.vz * dt;
  s.rx += s.avx * dt;
  s.ry += s.avy * dt;
  s.rz += s.avz * dt;
  if (s.y <= surfaceY || s.age >= s.maxAge) {
    if (s.y < surfaceY) s.y = surfaceY;
    s.impacted = true;
    return true;
  }
  return false;
}

/**
 * Düğümleri parçalara dağıtır (saf hesap): her düğüm, `at`'ı en yakın olan ve radius x REACH içinde kalan parçaya gider.
 * Dönen dizi düğümle aynı sırada parça indeksi verir; hiçbirine uymayan -1.
 */
export function assignPartNodes(
  parts: readonly { at: readonly [number, number]; radius: number }[],
  nodes: readonly { x: number; z: number }[],
): number[] {
  const out: number[] = [];
  for (const n of nodes) {
    let best = -1;
    let bd = Infinity;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i]!;
      const d = Math.hypot(n.x - p.at[0], n.z - p.at[1]);
      if (d <= p.radius * PART_NODE_REACH && d < bd) {
        bd = d;
        best = i;
      }
    }
    out.push(best);
  }
  return out;
}

/**
 * `parca_X` düğümü X kimlikli parçaya değil, ikiye bölünmüş `X_*` parçalarına (ör. `tubes` -> `tubes_l`/`tubes_r`) denk
 * geliyorsa true: tek GLB düğümü iki ayrı kopan parçayı gösteremez; gizlenir, iki taraf da prosedürel modül alır.
 */
export function isSplitPartNode(name: string, partIds: readonly string[]): boolean {
  const m = /(?:^|_)parca_(.+)$/i.exec(name);
  if (!m) return false;
  const base = m[1]!.replace(/\.\d+$/, '').toLowerCase();
  if (partIds.includes(base)) return false;
  return partIds.filter((id) => id.startsWith(`${base}_`)).length > 1;
}

/** Düğüm zincirinin dünya matrislerini kökten aşağı tazeler. */
function refreshChain(n: TransformNode): void {
  const p = n.parent as TransformNode | null;
  if (p) refreshChain(p);
  n.computeWorldMatrix(true);
}

/**
 * Boss örneği kurulurken çağrılır (kök orijinde, dönüşsüz, ölçek = baseScale). Parça noktaları kök-yerele (ölçeksiz) çevrilir;
 * `at` dünya biriminde olduğundan baseScale'e bölünür (deniz gemisi SEA_SCALE). `fallbackY`: eşleşen düğüm yoksa kök-yerel yükseklik.
 */
export function buildPartViews(
  defs: readonly BossPartDef[],
  root: TransformNode,
  turrets: readonly TransformNode[],
  baseScale: number,
  fallbackY: number,
): PartView[] {
  const k = 1 / baseScale;
  refreshChain(root);
  const ro = root.getAbsolutePosition();
  const pos: { x: number; y: number; z: number }[] = [];
  for (const t of turrets) {
    refreshChain(t);
    const a = t.getAbsolutePosition();
    pos.push({ x: a.x - ro.x, y: a.y - ro.y, z: a.z - ro.z });
  }
  const owner = assignPartNodes(defs, pos);
  return defs.map((d, i) => {
    const nodes: TransformNode[] = [];
    let sx = 0;
    let sy = 0;
    let sz = 0;
    for (let j = 0; j < turrets.length; j++) {
      if (owner[j] !== i) continue;
      nodes.push(turrets[j]!);
      sx += pos[j]!.x;
      sy += pos[j]!.y;
      sz += pos[j]!.z;
    }
    const n = nodes.length;
    // eşleşen taretin kökü tabanda durur: duman biraz üstünden çıksın
    const ly = n > 0 ? (sy / n) * k + 0.4 : fallbackY;
    // duman/patlama görünen taretin üstünden çıkar; taretsiz parça `at` noktasında kalır
    const lx = n > 0 ? (sx / n) * k : d.at[0] * k;
    const lz = n > 0 ? (sz / n) * k : d.at[1] * k;
    return { id: d.id, nodes, partMeshes: [], lx, ly, lz, radius: d.radius, hidden: false, boomed: false, smoke: null, fire: null, hpFrac: 1, sparkCd: 0 };
  });
}
