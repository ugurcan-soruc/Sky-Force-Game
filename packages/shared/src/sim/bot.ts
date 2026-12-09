import type { World } from './world';

/** Bot girdisi: World.step'e verilen giriş (dragX/dragZ kullanılmaz, yalnız yatay eksen). */
export interface BotInput {
  dragX: number;
  dragZ: number;
  axisX: number;
  axisZ: number;
}

/**
 * Bot: ekrandaki en yakın (önündeki) düşmanın hizasına gider; düşman yoksa en yakın Öz kristaline,
 * ikisi de yoksa merkeze döner. Ateş otomatik. Denge raporu (tools/balans) ve oyun içi ölçüm turu aynı mantığı kullanır.
 */
export function botInput(w: World): BotInput {
  const p = w.player;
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
