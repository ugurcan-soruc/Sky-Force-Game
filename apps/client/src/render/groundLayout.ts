import {
  BEACH_W,
  DECOR_CHUNK_L,
  DECOR_EDGE_MARGIN,
  MAX_LANES,
  MAX_PLAZAS,
  PARCEL_COLS,
  PARCEL_IX0,
  PARCEL_L,
  PARCEL_ROWS,
  Rng,
  coastHeight,
  fbm,
  landDist,
  lanesIn,
  parcelCell,
  plazasIn,
  villageField,
} from '@gokpence/shared';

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
/** dekor parçası boyu sim ile ortak (ev yerleşimi) */
export const GROUND_CHUNK_L = DECOR_CHUNK_L;
export const GROUND_MARGIN = DECOR_EDGE_MARGIN;
/** albedo düzleminin x eni ve z boyu (birim): x ∈ [-HW, HW], z ∈ [z0 - MARGIN, z0 + CHUNK_L + MARGIN] */
export const GROUND_W = 2 * GROUND_HW;
export const GROUND_L = GROUND_CHUNK_L + 2 * GROUND_MARGIN;

/** kumsal genişliği ve köy maskesi sim ile ortak (shared/sim/village.ts) */
export { BEACH_W, setVillageDensity, villageField } from '@gokpence/shared';
/** yükseklik dokusunda 1.0'a karşılık gelen yükseklik */
export const HMAX = 8;

// ------------------------------------------------------------ yol, patika, meydan, tarla parselleri
// Geometri sim ile ortak (shared/sim/layout.ts): render ve sim aynı yapı listesini görsün diye oraya taşındı.
export {
  LANE_DZ,
  LANE_HW,
  MAX_LANES,
  MAX_PLAZAS,
  ORCH,
  PARCEL_COLS,
  PARCEL_IX0,
  PARCEL_L,
  PARCEL_ROWS,
  PARCEL_W,
  PLAZA_DZ,
  ROAD_D,
  ROAD_HW,
  ROAD_WOBBLE,
  ROW_P,
  fieldTypeAt,
  laneZ,
  lanesIn,
  orchardPoints,
  parcelCell,
  pathCircles,
  plazasIn,
  resetLayoutCaches,
  roadX,
  type Lane,
  type Parcel,
  type ParcelType,
  type Plaza,
} from '@gokpence/shared';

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
      // ana kara + adalar (shared landDist, coastHeight ile aynı kaynak); eskiden yalnız ana kıyı sayılıyordu: adalarda gölgelendirme hiç yoktu
      const d = landDist(x, z);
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
