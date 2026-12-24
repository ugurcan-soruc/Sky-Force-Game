import { UPGRADES, World, botInput, screenPoint, type MapDef, type Tier, type UpgradeKey } from '../src';

/** Ekranda canlı düşman görülmeyen en uzun süre (sn; kullanıcı: "ekranda düşman görmeme süresi maksimum 5 saniye olmalı") */
export const MAX_EMPTY = 5;

const FULL = Object.fromEntries(UPGRADES.map((u) => [u.key, u.costs.length])) as Partial<Record<UpgradeKey, number>>;
/**
 * tb2: geliştirmesiz; tb2+: tam geliştirme; elma / elma0: tam geliştirmeli / geliştirmesiz Kızılelma, yetenek hazır oldukça;
 * anlik: en kötü durum, vurulabilir hale gelen her düşman o anda ölür (boss, girişi bitince); pasif: kıpırdamayan oyuncu
 * (düşman ekranı kendi terk eder; boss, girişi bitince ölür).
 */
export const PILOTS = { tb2: ['tb2', {}], 'tb2+': ['tb2', FULL], elma: ['kizilelma', FULL], elma0: ['kizilelma', {}], anlik: ['tb2', {}], pasif: ['tb2', {}] } as const;
export type Pilot = keyof typeof PILOTS;

/** ekranda (gövde merkezi görünür alanda) canlı düşman var mı; yapı ve boss dahil */
const enemySeen = (w: World): boolean =>
  w.enemies.some((e) => {
    if (e.hp <= 0) return false;
    const { sx, sy } = screenPoint(e.x, e.y, e.z - w.scroll);
    return Math.abs(sx) <= 1 && sy >= -1 && sy <= w.viewTop;
  });

/**
 * Bot haritayı ölümsüz uçar; ekranda canlı düşman olmayan en uzun kesintisiz süre ve `limit`i aşan aralıklar. Süre harita
 * başından sayılır; son boss ölünce (bitiş sırası, oynanmaz) sayım biter.
 */
export function emptySpans(map: MapDef, pilot: Pilot, tier: Tier = 'normal', viewTop = 1, limit = MAX_EMPTY): { max: number; gaps: { from: number; to: number; s: number }[] } {
  const [ac, upgrades] = PILOTS[pilot];
  const w = new World(map, ac, { god: true, upgrades, tier });
  w.viewTop = viewTop;
  const gaps: { from: number; to: number; s: number }[] = [];
  let max = 0;
  let last = 0;
  let from = 0;
  while (!w.finished && w.time < 900) {
    w.step(pilot === 'pasif' ? { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 } : { ...botInput(w), ability: ac === 'kizilelma' });
    if (pilot === 'anlik' || pilot === 'pasif') {
      for (const e of w.enemies) if (e.def.boss ? e.bossState === 'hold' && !e.introT : pilot === 'anlik' && e.shown) e.hp = 0;
    }
    const s = w.time - last;
    max = Math.max(max, s);
    const won = (w as unknown as { bossClearedT: number }).bossClearedT > 0;
    if (!won && !enemySeen(w)) continue;
    if (s > limit) gaps.push({ from, to: w.scroll, s });
    if (won) break;
    last = w.time;
    from = w.scroll;
  }
  return { max, gaps };
}
