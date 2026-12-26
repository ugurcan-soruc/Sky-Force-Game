/**
 * Bölüm düşman paleti (ChapterDef.palette): gövde tonu, damar ve çekirdek rengi.
 * Yalnız sayı hesabı (Babylon'a bağlı değil): models.ts sonucu ortak malzemelere uygular.
 */

export interface EnemyPalette {
  hull: string;
  vein: string;
  core: string;
}

export type RGB = [number, number, number];

/** Bölüm 1 (bugünkü görünüm): lacivert gövde, mor damar, yeşil çekirdek. Gövde tonu bu palette UYGULANMAZ (özgün renkler). */
export const DEFAULT_PALETTE: EnemyPalette = { hull: '#2e3a5c', vein: '#d940ff', core: '#8cff40' };

/** gövde tonlamasının asıl rengi ne kadar etkilediği (0..1). Düşmanlar gerçekçi askerî renklere (haki, gri) geçti;
 *  bölüm paleti artık gövdeyi boyamaz, yalnız hafif bir renk havası verir (bölüm kimliği damar/çekirdek renginde). */
export const HULL_TINT_AMOUNT = 0.15;
/** gövde parlaklığının palet gövde parlaklığına çekilme payı (okunurluk: koyu modeller palet renginde seçilsin) */
const HULL_LUMA_PULL = 0.35;

/** Bölüm numarasından palet; bölüm ya da paleti yoksa Bölüm 1 varsayılanı. */
export function paletteForChapter(chapter: number | undefined, chapters: readonly { id: number; palette?: EnemyPalette }[]): EnemyPalette {
  const p = chapters.find((c) => c.id === chapter)?.palette;
  return p ? { hull: p.hull, vein: p.vein, core: p.core } : DEFAULT_PALETTE;
}

export function hexToRgb(h: string): RGB {
  const s = h.replace('#', '');
  const n = parseInt(s.length === 3 ? s.replace(/./g, '$&$&') : s, 16);
  if (!Number.isFinite(n)) return [1, 1, 1];
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/** Gövde tonlaması bu palette etkin mi (Bölüm 1 gövde rengi özgün kalır). */
export function hullTintAmount(p: EnemyPalette): number {
  return p.hull.toLowerCase() === DEFAULT_PALETTE.hull ? 0 : HULL_TINT_AMOUNT;
}

/** düşman mermisinin temel hale rengi (sıcak kırmızı-turuncu; emissive > 1: bloom'a girer) */
const SHOT_BASE: RGB = [1.9, 0.42, 0.08];
/** bölüm damar renginin hale rengine karışma payı: tehlike hep sıcak okunur, bölüm yalnız tonu kaydırır */
const SHOT_VEIN_MIX = 0.22;

/**
 * Bölüm paletinin damar renginden düşman mermisi hale rengi. Her bölümde kırmızı kanalı baskın kalır
 * (oyuncu mermisinin beyaz-gri/mavi tonundan ve zeminden ayrışır); bölüm yalnız hafif ton kayması verir.
 */
export function shotHalo(vein: RGB): RGB {
  const peak = Math.max(0.2, vein[0], vein[1], vein[2]);
  const out: RGB = [0, 0, 0];
  for (let i = 0; i < 3; i++) out[i] = SHOT_BASE[i]! * (1 - SHOT_VEIN_MIX) + (vein[i]! / peak) * SHOT_BASE[0]! * SHOT_VEIN_MIX;
  // yeşil kanal tabanı aşmaz: LDR'de (mobil) kırmızı 1'e kırpılınca ton yeşile, yani sarıya kayar; sarı damarda (Bozkır)
  // hale sarı-kahve zeminle aynı tona (~40°) düşüyordu
  out[1] = Math.min(out[1], SHOT_BASE[1]);
  return out;
}

/** açık zeminli bölümde (Bozkır) düşman mermisinin dış çizgisi: koyu kırmızı-kahve kenar, sıcak hale açık zeminden ayrışsın */
export const SHOT_EDGE_DARK: RGB = [0.14, 0.02, 0];

export const luma = (c: RGB): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/**
 * Gövde malzemesinin özgün albedo'sundan tonlanmış albedo (her zaman ÖZGÜNDEN hesaplanır; üst üste binmez).
 * - dokusuz: hedef = palet gövde rengi, parlaklığı özgün parlaklıktan palet parlaklığına HULL_LUMA_PULL kadar çekilmiş;
 *   sonuç = lerp(özgün, hedef, k)
 * - dokulu (albedoColor doku ile çarpılır): özgün renk, palet renginin parlaklık-normalleştirilmiş tonuyla çarpılır:
 *   sonuç = özgün * lerp(1, hull / luma(hull), k) (kanal başına 0..2)
 */
export function tintHull(orig: RGB, hull: RGB, k: number, textured = false): RGB {
  if (k <= 0) return [orig[0], orig[1], orig[2]];
  const lt = Math.max(0.02, luma(hull));
  if (textured) {
    return orig.map((o, i) => o * (1 + (Math.min(2, hull[i]! / lt) - 1) * k)) as RGB;
  }
  const l = luma(orig);
  const want = l + (lt - l) * HULL_LUMA_PULL;
  const f = want / lt;
  return orig.map((o, i) => clamp01(o + (clamp01(hull[i]! * f) - o) * k)) as RGB;
}
