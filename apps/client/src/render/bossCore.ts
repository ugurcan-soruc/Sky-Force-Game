/**
 * Boss Kovan çekirdeği: nabız hızı/şiddeti ve öfke (silahlardaki `enraged`) geçişi.
 * Yalnız sayı hesabı (Babylon'a bağlı değil): renderer sonucu boss'a özel malzeme klonlarına uygular.
 */

/** öfke eşiği: silahlarda `enraged` verilmemişse (sim varsayılanı gibi) hp oranı bunun altında öfkelidir */
export const DEFAULT_RAGE_AT = 0.5;
/** eşiğin altında bu kadar can oranı inince renk geçişi tamamlanır (eşikte ani renk sıçraması olmasın) */
const RAGE_BLEND = 0.12;
/** nabız hızı (rad/sn): tam canda yavaş, canı bitince hızlı; öfke evresinde ek ivme */
const RATE_CALM = 2.6;
const RATE_DYING = 8.5;
const RATE_RAGE_BONUS = 1.4;
/** damar nabzı çekirdekten bu kadar radyan geriden gelir ("hafifçe eşlik eder") */
const VEIN_LAG = 0.9;
/** öfke parlaması (tek seferlik) sönme hızı (1/sn) */
export const RAGE_FLASH_DECAY = 1.25;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

type RGB = readonly [number, number, number];
/** sıcak öfke rengi (turuncu-kırmızı) ve beyaz-sıcak ton (çekirdek zaten sıcaksa) */
const HOT: RGB = [1, 0.3, 0.06];
const WHITE_HOT: RGB = [1, 0.9, 0.6];

function hue(c: RGB): number {
  const mx = Math.max(...c);
  const d = mx - Math.min(...c);
  if (d < 1e-6) return 0;
  const h = mx === c[0] ? ((c[1] - c[2]) / d) % 6 : mx === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4;
  return ((h * 60) + 360) % 360;
}

/**
 * Palet çekirdek renginden öfke rengi: yeşil gibi soğuk çekirdek tam sıcak turuncu-kırmızıya (Bölüm 1 aynen CORE_RAGE),
 * zaten turuncu/kırmızı olan çekirdek (Bölüm 2...) beyaz-sıcağa doğru açılır ki sakin evreden ayırt edilsin.
 */
export function rageCoreColor(core: RGB): [number, number, number] {
  let d = Math.abs(hue(core) - hue(HOT));
  if (d > 180) d = 360 - d;
  const t = clamp01((d / 180) * 3);
  const w = (1 - t) * 0.6;
  return [0, 1, 2].map((i) => {
    const hot = core[i]! + (HOT[i]! - core[i]!) * t;
    return clamp01(hot + (WHITE_HOT[i]! - hot) * w);
  }) as [number, number, number];
}

/** Öfkede damar rengi sıcağa kayar (mor -> sıcak eflatun: Bölüm 1 aynen VEIN_RAGE). */
export function rageVeinColor(vein: RGB): [number, number, number] {
  return [clamp01(vein[0] + 0.15), clamp01(vein[1] + 0.05), clamp01(vein[2] - 0.15)];
}

/** Silah tanımlarından boss'un öfke eşiği (en yüksek `enraged`); hiçbirinde yoksa varsayılan. */
export function rageThreshold(weapons: readonly { enraged?: number }[] | undefined): number {
  let at = 0;
  for (const w of weapons ?? []) if (w.enraged !== undefined && w.enraged > at) at = w.enraged;
  return at > 0 ? at : DEFAULT_RAGE_AT;
}

/** Öfke karışımı 0..1: eşiğin üstünde 0, `RAGE_BLEND` kadar altında 1 (yeşil -> turuncu-kırmızı). */
export function rageAmount(frac: number, rageAt: number): number {
  return clamp01((rageAt - frac) / RAGE_BLEND);
}

/** Nabız açısal hızı (rad/sn): can azaldıkça artar, öfke evresinde bir miktar daha hızlanır. */
export function pulseRate(frac: number, rageAt: number): number {
  const f = clamp01(frac);
  return RATE_CALM + (RATE_DYING - RATE_CALM) * (1 - f) + RATE_RAGE_BONUS * rageAmount(f, rageAt);
}

/**
 * Faz (rad) ve öfke karışımından emissive çarpanları. core: çekirdek (kalp atışı gibi keskin tepe),
 * veins: damar (gecikmeli, daha yumuşak); öfkede ikisi de parlar, damar daha çok.
 * flash: öfke eşiğinin ilk aşılışındaki parlama (0..1, zamanla söner).
 */
export function coreLevels(phase: number, rage: number, flash = 0): { core: number; veins: number } {
  const p = 0.5 + 0.5 * Math.sin(phase);
  const beat = p * p * (1.6 - 0.6 * p); // tepe keskin, dip geniş
  const pv = 0.5 + 0.5 * Math.sin(phase - VEIN_LAG);
  return {
    core: (0.55 + 1.6 * beat) * (1 + 0.35 * rage) + 2.2 * flash,
    veins: (0.5 + 0.7 * pv) * (1 + 0.9 * rage) + 0.8 * flash,
  };
}
