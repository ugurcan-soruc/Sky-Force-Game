import { Rng } from '../rng';
import { coastHeight, fbm, landDist, townAt, type TerrainProfile } from './terrain';

/**
 * Köy alanı (evlerin dizildiği bölge) ve köy evi ADAYLARI. Evler yalnız render'da çizilir ama yerleri deterministiktir.
 * Adaylardan tarla/yol/yapı çakışmasını eleyip katı yapı listesini üreten tek yer `landmarks.ts` (`chunkLayout`):
 * render yerleşimi ve sim engeli (tanklar yapıların içinden geçmez, içinde doğmaz) o listeyi kullanır.
 */

/** kumsal genişliği: kıyı çizgisinden kara içine (birim) */
export const BEACH_W = 3.6;

/**
 * Köy yoğunluğu çarpanı (harita teması `decor.village`; 1 = varsayılan). Köy maskesinin eşiğini kaydırır:
 * > 1 köy alanı genişler, < 1 daralır, 0 = köy yok. Zemin dokusu, dekor yerleşimi ve sim aynı değeri kullanır.
 */
let villageDensity = 1;
let villageShift = 0;
export function setVillageDensity(m: number): void {
  villageDensity = m;
  villageShift = m > 0 ? Math.max(-0.45, Math.min(0.45, 0.3 * Math.log(m))) : 0;
}

/** etkin köy yoğunluğu çarpanı (yerleşim önbellekleri değişimi buradan fark eder) */
export function getVillageDensity(): number {
  return villageDensity;
}

/** ortak köy maskesi (0..1) */
export function villageField(x: number, z: number): number {
  const v = fbm(x * 0.045 + 50, z * 0.045);
  if (villageDensity === 1) return v;
  return villageDensity > 0 ? Math.max(0, Math.min(1, v + villageShift)) : 0;
}

/** (x, z) köy içinde mi (evler yalnız buraya konur). `d`, `h` verilmezse hesaplanır. */
export function isVillageAt(x: number, z: number, p?: TerrainProfile, d?: number, h?: number): boolean {
  const town = townAt(z);
  const dd = d ?? landDist(x, z, p);
  if (dd <= BEACH_W + 0.4 || dd >= 16 + town * 34) return false;
  const hh = h ?? coastHeight(x, z, p);
  return hh < 3 + town * 1.5 && villageField(x, z) > 0.5 - town * 0.18;
}

/** dekor parçası boyu (z) ve dekor x aralığı: render zemini/dekoru ve sim ev yerleşimi aynı ızgarayı kullanır */
export const DECOR_CHUNK_L = 40;
export const DECOR_X_MIN = -30;
export const DECOR_X_MAX = 40;
/** büyük dekorun (ev, kaya) varsayılan ölçeği (render `bigScale`) */
export const DECOR_BIG_SCALE = 1.3;
/** ev modelinin taban yarıçapı (ölçek 1; render ayak izi) */
export const HOUSE_FOOT = 1.2;

/** evin taban yarıçapı (render ayak izi × ölçek × bigScale) */
export function houseRadius(s: number, S = DECOR_BIG_SCALE): number {
  return HOUSE_FOOT * s * S;
}

/** Köy evi adayı. Render bunlardan tarla parseline ve başka dekora çakışanları atar; sim hepsinden kaçınır. */
export interface HouseSpot {
  x: number;
  z: number;
  /** zemin yüksekliği */
  h: number;
  /** ev ölçeği (bigScale hariç) */
  s: number;
  /** kubbeli ev */
  dome: boolean;
  rotY: number;
}

/**
 * Mahalle çarpanı: evler köy alanına düz serpilmez, küçük öbekler (mahalle) halinde toplanır; öbek aralarında seyrek
 * tek ev kalır. Hem ev sayısını düşürür hem köy hissini okunur tutar. Ortalama ~0,5 (HOUSE_THIN × öbek payı).
 */
const HOUSE_THIN = 0.8;
function hamletMul(x: number, z: number): number {
  const t = Math.max(0, Math.min(1, (fbm(x * 0.11 + 11, z * 0.11 - 7) - 0.44) / 0.16));
  return HOUSE_THIN * (0.12 + 0.88 * t * t * (3 - 2 * t));
}

/**
 * `index`. dekor parçasındaki köy evi adayları (deterministik: parça indeksi, köy maskesi, kasaba yoğunluğu).
 * Seyrek ve aralıklı: köyde %30, kasaba merkezinde %38 hücre.
 */
export function houseSpots(index: number, village: number, S = DECOR_BIG_SCALE): HouseSpot[] {
  const out: HouseSpot[] = [];
  if (village <= 0) return out;
  const z0 = index * DECOR_CHUNK_L;
  const rng = new Rng(31337 + index * 6151);
  const step = 2.2 * Math.max(1, S * 0.9);
  // yerleşim yoğunluğu: ev olasılığı (varsayılan 0,55)
  const houseP = Math.min(0.92, 0.55 * Math.pow(village, 0.6));
  for (let z = z0; z < z0 + DECOR_CHUNK_L; z += step) {
    for (let x = DECOR_X_MIN + 1; x < DECOR_X_MAX; x += step) {
      const jx = x + (rng.next() - 0.5) * step * 0.8;
      const jz = z + (rng.next() - 0.5) * step * 0.8;
      const d = landDist(jx, jz);
      const h = coastHeight(jx, jz);
      if (!isVillageAt(jx, jz, undefined, d, h) || rng.next() >= (houseP * (0.3 + townAt(jz) * 0.08) * hamletMul(jx, jz)) / 0.55) continue;
      const dome = rng.next() >= 0.6;
      const s = 1.3 + rng.next() * 0.4;
      // köşesi kameraya bakar (45° + k·90°): iki cephe birden görünür
      const rotY = Math.PI / 4 + Math.round(rng.next() * 4) * (Math.PI / 2) + (rng.next() - 0.5) * 0.25;
      // evler birbirine girmez; çakışma yarıçapı ev boyundan büyük: aralarında sokak kalır
      const r = houseRadius(s, S) * 1.15;
      if (out.some((o) => (o.x - jx) ** 2 + (o.z - jz) ** 2 < (r + houseRadius(o.s, S) * 1.15) ** 2)) continue;
      out.push({ x: jx, z: jz, h, s, dome, rotY });
    }
  }
  return out;
}
