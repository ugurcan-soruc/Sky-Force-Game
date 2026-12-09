import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { BossPartDef } from '@gokpence/shared';
import type { Trail } from './fx';

/**
 * Boss parça görselleri: modelde `part_<id>` düğümü yok; parçanın `at` noktasına (sim silah ofsetiyle aynı yerel çerçeve,
 * +z pruva) yeterince yakın `taret_*` düğümleri o parçaya bağlanır. Parça kopunca düğümler gizlenir, noktada duman/alev kalır.
 */

/** düğüm, parça `at` noktasına radius x bu çarpan içindeyse parçaya aittir */
export const PART_NODE_REACH = 1.25;

export interface PartView {
  id: string;
  /** parçaya bağlanan `taret_*` düğümleri (yoksa boş: yalnız patlama + duman/alev) */
  nodes: TransformNode[];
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
    // duman/patlama görünen taretin üstünden çıkar (sim `at`'ı namlu ucu olabilir ya da modelden kayık olabilir:
    // kuşatma tankı ana tareti 1,46 birim gerideydi, duman boşlukta çıkıyordu); taretsiz parça `at` noktasında kalır
    const lx = n > 0 ? (sx / n) * k : d.at[0] * k;
    const lz = n > 0 ? (sz / n) * k : d.at[1] * k;
    return { id: d.id, nodes, lx, ly, lz, radius: d.radius, hidden: false, boomed: false, smoke: null, fire: null };
  });
}
