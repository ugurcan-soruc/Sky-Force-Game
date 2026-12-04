import { Rng, coastHeight, coastX, fbm } from '@gokpence/shared';

/**
 * Zemin yerleşimi ve CPU tarafı verisi (Babylon'dan bağımsız, saf TS).
 *
 * - Yol, patika, meydan ve tarla parselleri DETERMINISTIK ve dünya koordinatına bağlıdır: hem zemin
 *   shader'ı (groundTextures.ts) hem dekor yerleşimi (terrain.ts) aynı fonksiyonları kullanır; böylece
 *   ağaçlar yolun ortasına, ekin tarlasının içine düşmez, zeytinlik sıraları zemin desenine oturur.
 * - Parça başına küçük veri dokuları üretir (hillshade/AO, bölge alanları, parsel tablosu).
 */

/** Ortak boyutlar (terrain.ts bunları kullanır). */
export const GROUND_HW = 24;
export const GROUND_CHUNK_L = 40;
export const GROUND_MARGIN = 4;
/** albedo düzleminin x eni ve z boyu (birim): x ∈ [-HW, HW], z ∈ [z0 - MARGIN, z0 + CHUNK_L + MARGIN] */
export const GROUND_W = 2 * GROUND_HW;
export const GROUND_L = GROUND_CHUNK_L + 2 * GROUND_MARGIN;

/** kumsal genişliği: kıyı çizgisinden kara içine (birim). */
export const BEACH_W = 3.6;
/** yükseklik dokusunda 1.0'a karşılık gelen yükseklik */
export const HMAX = 8;

// ------------------------------------------------------------ yol, patika, meydan

/** ana toprak yol: kıyıya paralel, kıvrımlı (merkezin kıyıdan uzaklığı ve yarı genişliği) */
export const ROAD_D = 8.6;
export const ROAD_HW = 0.5;
export const ROAD_WOBBLE: readonly [number, number, number, number, number, number] = [1.5, 0.043, 0.7, 0.8, 0.117, 2.1];

export function roadX(z: number): number {
  const [a1, f1, p1, a2, f2, p2] = ROAD_WOBBLE;
  return coastX(z) + ROAD_D + a1 * Math.sin(z * f1 + p1) + a2 * Math.sin(z * f2 + p2);
}

function hash32(a: number, b: number, c: number): number {
  let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul((c | 0) + 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

/** köy patikası: kumsal kenarından ana yola uzanan hafif dalgalı şerit */
export interface Lane {
  z: number;
  x0: number;
  x1: number;
  hw: number;
}
export const LANE_DZ = 11;
export const LANE_HW = 0.2;
export const MAX_LANES = 6;
/** patika ekseninin (x'e bağlı) z kayması; shader'daki ifadeyle aynı */
export function laneZ(l: Lane, x: number): number {
  return l.z + 0.35 * Math.sin(x * 0.5 + l.x0 * 1.7);
}

/** köy meydanı: ana yolun kıyı tarafında yuvarlak taş zemin */
export interface Plaza {
  x: number;
  z: number;
  r: number;
}
export const PLAZA_DZ = 26;
export const MAX_PLAZAS = 3;

/**
 * Köy yoğunluğu çarpanı (harita teması; 1 = varsayılan). Köy maskesinin eşiğini kaydırır: > 1 köy alanı genişler,
 * < 1 daralır, 0 = köy yok. Hem zemin dokusu (bölge alanı) hem dekor yerleşimi aynı maskeyi kullanır.
 */
let villageDensity = 1;
let villageShift = 0;
export function setVillageDensity(m: number): void {
  villageDensity = m;
  villageShift = m > 0 ? Math.max(-0.45, Math.min(0.45, 0.3 * Math.log(m))) : 0;
}

/** Yerleşim önbelleklerini boşaltır (kıyı profili ya da köy yoğunluğu değişince). */
export function resetLayoutCaches(): void {
  laneCache.clear();
  plazaCache.clear();
  parcelCache.clear();
}

/** ortak köy maskesi (terrain.ts isVillage ile aynı fbm eşiği) */
export function villageField(x: number, z: number): number {
  const v = fbm(x * 0.045 + 50, z * 0.045);
  if (villageDensity === 1) return v;
  return villageDensity > 0 ? Math.max(0, Math.min(1, v + villageShift)) : 0;
}

const laneCache = new Map<number, Lane | null>();
function laneFor(j: number): Lane | null {
  const hit = laneCache.get(j);
  if (hit !== undefined) return hit;
  let lane: Lane | null = null;
  const zc = j * LANE_DZ + 1.5 + hash32(j, 0, 21) * 8;
  if (hash32(j, 0, 22) < 0.8) {
    const x0 = coastX(zc) + BEACH_W + 0.5;
    const x1 = roadX(zc);
    const xm = (x0 + x1) / 2;
    if (x1 - x0 > 3 && villageField(xm, zc) > 0.5 && coastHeight(xm, zc) < 3.2) lane = { z: zc, x0, x1, hw: LANE_HW };
  }
  if (laneCache.size > 4000) laneCache.clear();
  laneCache.set(j, lane);
  return lane;
}

const plazaCache = new Map<number, Plaza | null>();
function plazaFor(j: number): Plaza | null {
  const hit = plazaCache.get(j);
  if (hit !== undefined) return hit;
  let plaza: Plaza | null = null;
  const zc = j * PLAZA_DZ + 4 + hash32(j, 0, 31) * 18;
  const cx = roadX(zc) - 2.1;
  if (villageField(cx, zc) > 0.54 && coastHeight(cx, zc) < 3 && cx - coastX(zc) > BEACH_W + 2) {
    plaza = { x: cx, z: zc, r: 1.1 + hash32(j, 0, 32) * 0.5 };
  }
  if (plazaCache.size > 2000) plazaCache.clear();
  plazaCache.set(j, plaza);
  return plaza;
}

export function lanesIn(zLo: number, zHi: number): Lane[] {
  const out: Lane[] = [];
  for (let j = Math.floor((zLo - 1) / LANE_DZ); j <= Math.floor((zHi + 1) / LANE_DZ); j++) {
    const l = laneFor(j);
    if (l && l.z > zLo - 1 && l.z < zHi + 1) out.push(l);
  }
  return out;
}

export function plazasIn(zLo: number, zHi: number): Plaza[] {
  const out: Plaza[] = [];
  for (let j = Math.floor((zLo - 3) / PLAZA_DZ); j <= Math.floor((zHi + 3) / PLAZA_DZ); j++) {
    const p = plazaFor(j);
    if (p && p.z > zLo - 3 && p.z < zHi + 3) out.push(p);
  }
  return out;
}

/** Yol/patika/meydanı kaplayan daireler (x, z, r): dekor çakışma ızgarasına eklenir. */
export function pathCircles(zLo: number, zHi: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let z = zLo; z < zHi; z += 0.8) out.push([roadX(z), z, ROAD_HW + 0.12]);
  for (const l of lanesIn(zLo, zHi)) {
    for (let x = l.x0; x < l.x1; x += 0.7) out.push([x, laneZ(l, x), l.hw + 0.14]);
  }
  for (const p of plazasIn(zLo, zHi)) out.push([p.x, p.z, p.r + 0.3]);
  return out;
}

// ------------------------------------------------------------ tarla parselleri

/** hücre ızgarası: her hücrede en çok bir dikdörtgen parsel (kenarlarda çit/sınır payı bırakılır) */
export const PARCEL_W = 6.5;
export const PARCEL_L = 8;
export const PARCEL_IX0 = -4;
export const PARCEL_COLS = 8;
export const PARCEL_ROWS = 8;
/** zeytinlik ağaç aralığı ve sürülmüş sıra periyodu (birim) */
export const ORCH = 2.2;
export const ROW_P = 0.5;

/** parsel türleri: 1 buğday/arpa, 2 sürülmüş toprak, 3 yeşil ekin sırası, 4 zeytinlik, 5 nadas */
export type ParcelType = 1 | 2 | 3 | 4 | 5;
export interface Parcel {
  ix: number;
  iz: number;
  type: ParcelType;
  tone: number;
  /** true: sıralar x boyunca uzanır */
  alongX: boolean;
  mL: number;
  mR: number;
  mB: number;
  mT: number;
}

/** kenar payı bayta (0..2 birim) yuvarlanır: shader ve dekor aynı değeri görsün */
const qm = (v: number) => (Math.round((v / 2) * 255) / 255) * 2;

const parcelCache = new Map<number, Parcel | null>();
export function parcelCell(ix: number, iz: number): Parcel | null {
  const key = ix * 1_000_003 + iz;
  const hit = parcelCache.get(key);
  if (hit !== undefined) return hit;
  const parcel = makeParcel(ix, iz);
  if (parcelCache.size > 6000) parcelCache.clear();
  parcelCache.set(key, parcel);
  return parcel;
}

function makeParcel(ix: number, iz: number): Parcel | null {
  const x0 = ix * PARCEL_W;
  const z0 = iz * PARCEL_L;
  const x1 = x0 + PARCEL_W;
  const z1 = z0 + PARCEL_L;
  // tamamen karada, kumsaldan ve yoldan biraz içeride
  if (Math.min(x0 - coastX(z0), x0 - coastX(z1)) < BEACH_W + 1.8) return null;
  const mx = (x0 + x1) / 2;
  const mz = (z0 + z1) / 2;
  if (fbm(mx * 0.035 + 300, mz * 0.035) < 0.34) return null;
  if (hash32(ix, iz, 3) > 0.9) return null;
  // köyün göbeğinde değil (kenarına değebilir; evler parsellere girmez) ve düz: dört köşe + merkez
  let hMin = Infinity;
  let hMax = -Infinity;
  let villageCorners = 0;
  for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]] as const) {
    if (villageField(x, z) > 0.5) villageCorners++;
    const h = coastHeight(x, z);
    hMin = Math.min(hMin, h);
    hMax = Math.max(hMax, h);
  }
  if (villageCorners >= 2 || villageField(mx, mz) > 0.47) return null;
  const hc = coastHeight(mx, mz);
  hMin = Math.min(hMin, hc);
  hMax = Math.max(hMax, hc);
  if (hMax - hMin > 2.8 || hMax > 4.3) return null;
  // ana yol parselin içinden geçmesin
  for (let k = 0; k <= 4; k++) {
    const rx = roadX(z0 + (k / 4) * PARCEL_L);
    if (rx > x0 - 0.8 && rx < x1 + 0.8) return null;
  }
  const roll = hash32(ix, iz, 1);
  const type: ParcelType = roll < 0.28 ? 1 : roll < 0.48 ? 2 : roll < 0.64 ? 3 : roll < 0.84 ? 4 : 5;
  return {
    ix,
    iz,
    type,
    tone: hash32(ix, iz, 2),
    alongX: hash32(ix, iz, 5) < 0.5,
    mL: qm(0.3 + hash32(ix, iz, 6) * 0.9),
    mR: qm(0.3 + hash32(ix, iz, 7) * 0.9),
    mB: qm(0.35 + hash32(ix, iz, 8) * 1.0),
    mT: qm(0.35 + hash32(ix, iz, 9) * 1.0),
  };
}

/** (x, z) noktasındaki parsel türü (0: yok); margin > 0 dikdörtgeni o kadar genişletir. */
export function fieldTypeAt(x: number, z: number, margin = 0): number {
  const ix = Math.floor(x / PARCEL_W);
  const iz = Math.floor(z / PARCEL_L);
  const p = parcelCell(ix, iz);
  if (!p) return 0;
  const u = x - ix * PARCEL_W;
  const v = z - iz * PARCEL_L;
  return u > p.mL - margin && u < PARCEL_W - p.mR + margin && v > p.mB - margin && v < PARCEL_L - p.mT + margin ? p.type : 0;
}

/** Zeytinlik parsellerindeki ağaç noktaları (zemin gölge lekeleriyle aynı ızgara); z ∈ [zLo, zHi). */
export function orchardPoints(zLo: number, zHi: number): [number, number][] {
  const out: [number, number][] = [];
  for (let iz = Math.floor(zLo / PARCEL_L); iz <= Math.floor(zHi / PARCEL_L); iz++) {
    for (let ix = PARCEL_IX0; ix < PARCEL_IX0 + PARCEL_COLS; ix++) {
      const p = parcelCell(ix, iz);
      if (!p || p.type !== 4) continue;
      for (let u = p.mL + ORCH / 2; u < PARCEL_W - p.mR - 0.3; u += ORCH) {
        for (let v = p.mB + ORCH / 2; v < PARCEL_L - p.mT - 0.3; v += ORCH) {
          const z = iz * PARCEL_L + v;
          if (z >= zLo && z < zHi) out.push([ix * PARCEL_W + u, z]);
        }
      }
    }
  }
  return out;
}

// ------------------------------------------------------------ parça verisi (CPU → küçük dokular)

/** parçanın shader'a giden verisi */
export interface GroundData {
  index: number;
  /** hillshade/AO/eğim/yükseklik: GROUND_W × GROUND_L, 1 texel/birim, RGBA8 */
  terr: Uint8Array;
  /** bölge alanları (köy, maki, toprak, ton): 24 × 24, 2 birim/texel, RGBA8 */
  zone: Uint8Array;
  /** parsel tablosu: (2·PARCEL_COLS) × PARCEL_ROWS, RGBA8 (her hücre 2 texel) */
  parcel: Uint8Array;
  /** parsel tablosunun z kayması: z0 - iz0·PARCEL_L */
  zoff: number;
  /** patika dizisi (MAX_LANES × [z - z0, x0, x1, hw]) */
  lanes: number[];
  /** meydan dizisi (MAX_PLAZAS × [x, z - z0, r, 1]) */
  plazas: number[];
}

/** Hillshade: eğimler bu kadar abartılır (zemin eğimleri küçük; yassı görünmesin). */
export const HILL_EXAG = 2.6;
/** hillshade oranı bu aralığa kırpılır (1 = düz zemin parlaklığı) */
export const HILL_MIN = 0.58;
export const HILL_MAX = 1.38;
/** vadi ortam kapanması: (çevre ortalaması - yükseklik) × AO_K, en çok AO_MAX kadar koyulaşır */
export const AO_K = 0.32;
export const AO_MAX = 0.3;
const HS_M = 4;
const AO_R = 3;

const clamp255 = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v));
const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Hillshade + vadi AO + eğim + yükseklik dokusu. Güneş yönü (ışığın gittiği yön) ile arazi normali
 * (coastHeight gradyanı) karşılaştırılır; kıyı yakınında etki söner.
 */
export function buildTerrainBytes(index: number, sun: { x: number; y: number; z: number }): Uint8Array {
  const zA = index * GROUND_CHUNK_L - GROUND_MARGIN;
  const gx = GROUND_W + 2 * HS_M;
  const gz = GROUND_L + 2 * HS_M;
  const h = new Float32Array(gx * gz);
  for (let j = 0; j < gz; j++) {
    const z = zA + (j - HS_M + 0.5);
    for (let i = 0; i < gx; i++) h[j * gx + i] = coastHeight(-GROUND_HW + (i - HS_M + 0.5), z);
  }
  // kutu bulanıklık (ayrılabilir): çevre ortalaması
  const tmp = new Float32Array(gx * gz);
  const blur = new Float32Array(gx * gz);
  for (let j = 0; j < gz; j++) {
    for (let i = 0; i < gx; i++) {
      let s = 0;
      let n = 0;
      for (let k = Math.max(0, i - AO_R); k <= Math.min(gx - 1, i + AO_R); k++) {
        s += h[j * gx + k]!;
        n++;
      }
      tmp[j * gx + i] = s / n;
    }
  }
  for (let j = 0; j < gz; j++) {
    for (let i = 0; i < gx; i++) {
      let s = 0;
      let n = 0;
      for (let k = Math.max(0, j - AO_R); k <= Math.min(gz - 1, j + AO_R); k++) {
        s += tmp[k * gx + i]!;
        n++;
      }
      blur[j * gx + i] = s / n;
    }
  }
  const sl = Math.hypot(sun.x, sun.y, sun.z) || 1;
  const Lx = -sun.x / sl;
  const Ly = -sun.y / sl;
  const Lz = -sun.z / sl;
  const out = new Uint8Array(GROUND_W * GROUND_L * 4);
  for (let j = 0; j < GROUND_L; j++) {
    const z = zA + j + 0.5;
    for (let i = 0; i < GROUND_W; i++) {
      const x = -GROUND_HW + i + 0.5;
      const k = (j + HS_M) * gx + (i + HS_M);
      const hh = h[k]!;
      const hx = (h[k + 1]! - h[k - 1]!) * 0.5;
      const hz = (h[k + gx]! - h[k - gx]!) * 0.5;
      const ex = hx * HILL_EXAG;
      const ez = hz * HILL_EXAG;
      let ratio = (1 - (ex * Lx) / Ly - (ez * Lz) / Ly) / Math.sqrt(1 + ex * ex + ez * ez);
      ratio = Math.max(HILL_MIN, Math.min(HILL_MAX, ratio));
      const d = x - coastX(z);
      const w = smooth(1.2, 3.8, d);
      const shade = 1 + (ratio - 1) * w;
      const ao = 1 - Math.max(0, Math.min(AO_MAX, (blur[k]! - hh) * AO_K)) * w;
      const grad = Math.hypot(hx, hz) * (d > 2 ? 1 : 0);
      const o = (j * GROUND_W + i) * 4;
      out[o] = clamp255(shade * 127.5);
      out[o + 1] = clamp255(ao * 255);
      out[o + 2] = clamp255(grad * 255);
      out[o + 3] = clamp255((Math.max(0, hh) / HMAX) * 255);
    }
  }
  return out;
}

/** bölge alanları (fbm, 0..1 ham değer): R köy, G maki, B toprak, A genel ton. 2 birim/texel. */
export const ZONE_N = 24;
export function buildZoneBytes(index: number): Uint8Array {
  const zA = index * GROUND_CHUNK_L - GROUND_MARGIN;
  const out = new Uint8Array(ZONE_N * ZONE_N * 4);
  const step = GROUND_W / ZONE_N;
  for (let j = 0; j < ZONE_N; j++) {
    const z = zA + (j + 0.5) * step;
    for (let i = 0; i < ZONE_N; i++) {
      const x = -GROUND_HW + (i + 0.5) * step;
      const o = (j * ZONE_N + i) * 4;
      out[o] = clamp255(villageField(x, z) * 255);
      out[o + 1] = clamp255(fbm(x * 0.06 + 120, z * 0.06 - 40) * 255);
      out[o + 2] = clamp255(fbm(x * 0.05 - 77, z * 0.05 + 31) * 255);
      out[o + 3] = clamp255(fbm(x * 0.03 + 9, z * 0.03 + 500) * 255);
    }
  }
  return out;
}

/** Parsel tablosu + patika/meydan dizileri. */
export function buildLayoutData(index: number): Pick<GroundData, 'parcel' | 'zoff' | 'lanes' | 'plazas'> {
  const z0 = index * GROUND_CHUNK_L;
  const zA = z0 - GROUND_MARGIN;
  const iz0 = Math.floor(zA / PARCEL_L);
  const parcel = new Uint8Array(2 * PARCEL_COLS * PARCEL_ROWS * 4);
  for (let r = 0; r < PARCEL_ROWS; r++) {
    for (let c = 0; c < PARCEL_COLS; c++) {
      const p = parcelCell(PARCEL_IX0 + c, iz0 + r);
      if (!p) continue;
      const o = (r * PARCEL_COLS * 2 + c * 2) * 4;
      parcel[o] = p.type;
      parcel[o + 1] = clamp255(p.tone * 255);
      parcel[o + 2] = p.alongX ? 255 : 0;
      parcel[o + 4] = clamp255((p.mL / 2) * 255);
      parcel[o + 5] = clamp255((p.mR / 2) * 255);
      parcel[o + 6] = clamp255((p.mB / 2) * 255);
      parcel[o + 7] = clamp255((p.mT / 2) * 255);
    }
  }
  const lanes = new Array<number>(MAX_LANES * 4).fill(0);
  lanesIn(zA, zA + GROUND_L)
    .slice(0, MAX_LANES)
    .forEach((l, i) => lanes.splice(i * 4, 4, l.z - z0, l.x0, l.x1, l.hw));
  const plazas = new Array<number>(MAX_PLAZAS * 4).fill(0);
  plazasIn(zA, zA + GROUND_L)
    .slice(0, MAX_PLAZAS)
    .forEach((p, i) => plazas.splice(i * 4, 4, p.x, p.z - z0, p.r, 1));
  return { parcel, zoff: z0 - iz0 * PARCEL_L, lanes, plazas };
}

// ------------------------------------------------------------ döşenebilir gürültü paketi

export const NOISE_N = 128;

/**
 * Tek döşenebilir RGBA doku, çalışma anında üretilir (dış dosya yok):
 *  R = fbm (5 oktav), G = bağımsız fbm (4 oktav), B = hücresel (Worley) merkez parlaklığı, A = en yakın hücrenin rastgele kimliği.
 * Zemin shader'ı bunu farklı ölçek/dönüşle örnekleyerek kum, ıslak kum, çakıl, ot/maki, toprak ve kaya desenini kurar.
 * Maliyet: 128² px × ~13 değer gürültüsü + 9 komşu Worley ≈ 6–10 ms (masaüstü), mobilde ≈ 20–40 ms; bellek 64 KB (+mip).
 */
export function generateNoisePack(): Uint8Array {
  const N = NOISE_N;
  const rng = new Rng(777);
  const lattice = (L: number) => {
    const a = new Float32Array(L * L);
    for (let i = 0; i < a.length; i++) a[i] = rng.next();
    return a;
  };
  const tile = (lat: Float32Array, L: number, u: number, v: number) => {
    const fx = u * L;
    const fy = v * L;
    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    let tx = fx - ix;
    let ty = fy - iy;
    tx = tx * tx * (3 - 2 * tx);
    ty = ty * ty * (3 - 2 * ty);
    const x0 = ix % L;
    const y0 = iy % L;
    const x1 = (x0 + 1) % L;
    const y1 = (y0 + 1) % L;
    const a = lat[y0 * L + x0]!;
    const b = lat[y0 * L + x1]!;
    const c = lat[y1 * L + x0]!;
    const d = lat[y1 * L + x1]!;
    return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
  };
  const octR = [4, 8, 16, 32, 64].map((L) => ({ L, lat: lattice(L) }));
  const octG = [6, 12, 24, 48].map((L) => ({ L, lat: lattice(L) }));
  // Worley: periyodik hücre ızgarası, her hücrede bir nokta
  const WN = 12;
  const wx = new Float32Array(WN * WN);
  const wy = new Float32Array(WN * WN);
  const wid = new Float32Array(WN * WN);
  for (let i = 0; i < WN * WN; i++) {
    wx[i] = 0.15 + rng.next() * 0.7;
    wy[i] = 0.15 + rng.next() * 0.7;
    wid[i] = rng.next();
  }
  const R = new Float32Array(N * N);
  const G = new Float32Array(N * N);
  const out = new Uint8Array(N * N * 4);
  let rMin = Infinity;
  let rMax = -Infinity;
  let gMin = Infinity;
  let gMax = -Infinity;
  for (let y = 0; y < N; y++) {
    const v = (y + 0.5) / N;
    for (let x = 0; x < N; x++) {
      const u = (x + 0.5) / N;
      let r = 0;
      let amp = 0.5;
      for (const o of octR) {
        r += amp * tile(o.lat, o.L, u, v);
        amp *= 0.55;
      }
      let g = 0;
      amp = 0.5;
      for (const o of octG) {
        g += amp * tile(o.lat, o.L, u, v);
        amp *= 0.5;
      }
      const k = y * N + x;
      R[k] = r;
      G[k] = g;
      rMin = Math.min(rMin, r);
      rMax = Math.max(rMax, r);
      gMin = Math.min(gMin, g);
      gMax = Math.max(gMax, g);
      // Worley F1 + kimlik
      const fx = u * WN;
      const fy = v * WN;
      const cx = Math.floor(fx);
      const cy = Math.floor(fy);
      let best = 9;
      let bid = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const ci = (((cy + dy) % WN) + WN) % WN;
          const cj = (((cx + dx) % WN) + WN) % WN;
          const idx = ci * WN + cj;
          const px = cx + dx + wx[idx]! - fx;
          const py = cy + dy + wy[idx]! - fy;
          const dd = px * px + py * py;
          if (dd < best) {
            best = dd;
            bid = wid[idx]!;
          }
        }
      }
      const f1 = Math.sqrt(best);
      const o = k * 4;
      out[o + 2] = clamp255((1 - Math.min(1, f1 / 0.8)) * 255);
      out[o + 3] = clamp255(bid * 255);
    }
  }
  // fbm kanallarını 0..1'e genişlet (eşikler dağılımdan bağımsız kalsın)
  const rs = 255 / (rMax - rMin || 1);
  const gs = 255 / (gMax - gMin || 1);
  for (let k = 0; k < N * N; k++) {
    out[k * 4] = clamp255((R[k]! - rMin) * rs);
    out[k * 4 + 1] = clamp255((G[k]! - gMin) * gs);
  }
  return out;
}
