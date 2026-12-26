import { BOOST_KINDS, type BoostKind } from '../consumables';
import type { World } from './world';

/** Bot girdisi: World.step'e verilen giriş (dragX/dragZ kullanılmaz, yalnız yatay eksen). */
export interface BotInput {
  dragX: number;
  dragZ: number;
  axisX: number;
  axisZ: number;
  boosts?: readonly BoostKind[];
}

/**
 * Bot: ekrandaki en yakın (önündeki) düşmanın hizasına gider; düşman yoksa en yakın Öz kristaline,
 * ikisi de yoksa merkeze döner. Ateş otomatik. Denge raporu (tools/balans) ve oyun içi ölçüm turu aynı mantığı kullanır.
 */
export function botInput(w: World): BotInput {
  // güçlendirmeyi alır almaz açar (deposu dolu, kapalı olanlar)
  const { overdriveTimer, powerTimer, pierceTimer, boostOn } = w.player;
  const stock = { overdrive: overdriveTimer, power: powerTimer, pierce: pierceTimer };
  const boosts = BOOST_KINDS.filter((k) => stock[k] > 0 && !boostOn[k]);
  return boosts.length ? { ...steer(w), boosts } : steer(w);
}

function steer(w: World): BotInput {
  const p = w.player;
  // hava boss'u dalıyorsa kilitlediği şeritten çıkar (uyarının amacı bu); geniş kalan yana kaçar
  for (const e of w.enemies) {
    const mv = e.mv;
    if (e.hp <= 0 || !mv || e.def.behavior !== 'hover' || (mv.kind !== 'dive' && mv.kind !== 'charge') || mv.toX === undefined) continue;
    const at = (mv.wind ?? 0) + (mv.lunge ?? 0);
    // son 1,5 sn'ye kadar ateşe devam eder; boss geri çekilmeye başlayınca yeniden hizaya girer
    if (mv.t < at - 1.5 || mv.t > at + (mv.stay ?? 0) + (mv.back ?? 0) * 0.25) continue;
    if (Math.abs(p.x - mv.toX) < e.def.radius * 0.6 + 2.6) return { dragX: 0, dragZ: 0, axisX: mv.toX > 0 ? -1 : 1, axisZ: 0 };
    return { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
  }
  let tx: number | null = null;
  let best = Infinity;
  for (const e of w.enemies) {
    if (e.hp <= 0 || e.z < p.z) continue;
    const d = e.z - p.z;
    if (d < best) {
      best = d;
      // parçalı boss'un gövdesi mermiyi yutmaz: canlı parçanın x'ine hizalanır (parçasızda e.x)
      tx = e.parts ? w.bossAimX(e) : e.x;
    }
  }
  if (tx === null) {
    for (const c of w.crystals) {
      const d = Math.abs(c.z - p.z) + Math.abs(c.x - p.x);
      if (d < best) {
        best = d;
        tx = c.x;
      }
    }
  }
  const dx = tx === null ? -p.x : tx - p.x;
  return { dragX: 0, dragZ: 0, axisX: Math.max(-1, Math.min(1, dx * 0.8)), axisZ: 0 };
}
