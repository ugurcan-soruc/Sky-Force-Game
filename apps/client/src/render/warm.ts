/**
 * Düşman görüntüsü ön ısıtması (saf hesap, birim testlenir): görev başında her düşman türünden kaç hazır kopya
 * kurulacağı. Havuz boşken doğan düşman o karede kurulup 40-100 ms takılma yapıyordu (Galaxy A54 ölçümü).
 * Hedef: bir türün ekranda AYNI ANDA bulunabileceği en çok tepe sayısı (kayan mesafe penceresi), ve en erken
 * gereken tür önce ısıtılır (kuyruk 1 kopya/kare ilerlediği için sıra, ilk doğumdan önce bitmeyi belirler).
 */

/** tür başına en çok hazır kopya (bellek sınırı) */
export const WARM_MAX = 16;

/** bir grubun ekranda kalabileceği harita mesafesi (hava: hızlı geçer; kara/deniz: ekranı boydan boya kat eder) */
export const WARM_WINDOW_AIR = 40;
export const WARM_WINDOW_SLOW = 82;

export interface WarmSpawn {
  enemy: string;
  count: number;
  /** doğma mesafesi (harita `at`); yoksa pencere hesabı yapılmaz, yalnız en büyük grup sayılır */
  at?: number;
}

/**
 * @param spawns haritanın doğum olayları
 * @param mentioned haritada başka yoldan geçen türler (boss'un çağırdığı, eskort...): en az 1 kopya
 * @param windowOf tür -> ekranda kalma mesafesi (varsayılan WARM_WINDOW_AIR)
 */
export function warmCounts(
  spawns: readonly WarmSpawn[],
  mentioned: Iterable<string> = [],
  windowOf: (id: string) => number = () => WARM_WINDOW_AIR,
): Map<string, number> {
  const need = new Map<string, number>();
  for (const id of mentioned) need.set(id, 1);
  const byKind = new Map<string, WarmSpawn[]>();
  for (const s of spawns) {
    let a = byKind.get(s.enemy);
    if (!a) byKind.set(s.enemy, (a = []));
    a.push(s);
  }
  for (const [id, evs] of byKind) {
    const w = windowOf(id);
    evs.sort((a, b) => (a.at ?? 0) - (b.at ?? 0));
    let best = 1;
    for (let i = 0; i < evs.length; i++) {
      // olay i'de canlı olabilecek tepe sayısı: (at_i - w, at_i] içindeki olaylar (at yoksa yalnız kendi grubu)
      let sum = 0;
      for (let j = i; j >= 0; j--) {
        if (evs[i]!.at !== undefined && evs[j]!.at !== undefined && evs[i]!.at! - evs[j]!.at! >= w) break;
        sum += Math.max(1, Math.round(evs[j]!.count));
        if (evs[i]!.at === undefined || evs[j]!.at === undefined) break;
      }
      best = Math.max(best, sum);
    }
    need.set(id, Math.min(WARM_MAX, best));
  }
  return need;
}

/** türleri ilk doğum mesafesine göre sıralar (erken gereken önce); yalnız anılan türler en sonda */
export function warmOrder(spawns: readonly WarmSpawn[], ids: Iterable<string>): string[] {
  const first = new Map<string, number>();
  for (const s of spawns) first.set(s.enemy, Math.min(first.get(s.enemy) ?? Infinity, s.at ?? 0));
  return [...ids].sort((a, b) => (first.get(a) ?? Infinity) - (first.get(b) ?? Infinity));
}
