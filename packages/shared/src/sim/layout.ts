import { coastHeight, coastX, fbm, featureKindDist, terrainFlora, terrainProfile, terrainVersion, type TerrainProfile } from './terrain';
import { BEACH_W, getVillageDensity, villageField } from './village';
import type { FloraKind } from '../types';

/**
 * Yol, patika, meydan ve tarla parselleri: DETERMINISTIK ve dünya koordinatına bağlı, Babylon'dan bağımsız.
 * Hem zemin shader'ı (istemci groundTextures.ts) hem dekor yerleşimi (landmarks.ts: render ve sim) aynı
 * fonksiyonları kullanır; böylece yapılar yolun ortasına ya da ekin tarlasının içine düşmez ve
 * render ile sim aynı yapı listesini görür.
 */

/** komşu parçanın kenara bu kadar yakın nesneleri de hesaba katılır (parça kenarı payı) */
export const DECOR_EDGE_MARGIN = 4;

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

const laneCache = new Map<number, Lane | null>();
const plazaCache = new Map<number, Plaza | null>();
const parcelCache = new Map<number, Parcel | null>();

/** Yerleşim önbelleklerini boşaltır (kıyı profili, arazi ya da köy yoğunluğu değişince). */
export function resetLayoutCaches(): void {
  laneCache.clear();
  plazaCache.clear();
  parcelCache.clear();
}

/**
 * Önbellekler kıyıya (profil, harita bölümleri) ve köy yoğunluğuna bağlı: bunlar değişince kendiliğinden boşalır
 * (sim World kurulurken arazi/yoğunluk ayarlar, render kendi temasını; ikisi de aynı modülü kullanır).
 */
let syncProfile: TerrainProfile | null = null;
let syncVersion = -1;
let syncDensity = Number.NaN;
function sync(): void {
  const p = terrainProfile();
  const v = terrainVersion();
  const d = getVillageDensity();
  if (p === syncProfile && v === syncVersion && d === syncDensity) return;
  syncProfile = p;
  syncVersion = v;
  syncDensity = d;
  resetLayoutCaches();
}

function laneFor(j: number): Lane | null {
  sync();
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

function plazaFor(j: number): Plaza | null {
  sync();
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

/** parsel türleri: 1 buğday/arpa, 2 sürülmüş toprak, 3 yeşil ekin sırası, 4 zeytinlik (Bozkır'da bağ), 5 nadas */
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

export function parcelCell(ix: number, iz: number): Parcel | null {
  sync();
  const key = ix * 1_000_003 + iz;
  const hit = parcelCache.get(key);
  if (hit !== undefined) return hit;
  const parcel = makeParcel(ix, iz);
  if (parcelCache.size > 6000) parcelCache.clear();
  parcelCache.set(key, parcel);
  return parcel;
}

/**
 * İç Anadolu parsel türü: buğday ve nadas ağırlıklı kuru tarım. Yeşil ekin yalnız nehir boyunda (8 birim) ve sulanan
 * Konya ovasında, bağ yalnız Kapadokya'da; zeytinlik yok.
 */
/** Karadeniz örtüsünde ekili parsel payı (mısır, çay); kalanı orman ve çayır */
const FOREST_PARCEL: Partial<Record<FloraKind, number>> = { blacksea: 0.15, hazelnut: 0.1, tea: 0.55, yayla: 0.12, gorge: 0.1 };

function floraParcelType(flora: FloraKind, roll: number, x: number, z: number): ParcelType {
  if (flora === 'vineyard' && roll > 0.7) return 4;
  if (flora === 'plain' && roll > 0.8) return 3;
  if (flora === 'river' && roll > 0.4 && featureKindDist('river', x, z) < 8) return 3;
  return roll < 0.38 ? 1 : roll < 0.48 ? 2 : 5;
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
  // Konya ovası: 2 × 2 hücre tek büyük tarla (aynı tür, ton ve yön; aralarında sınır payı yok)
  const flora = terrainFlora();
  const big = flora === 'plain';
  const gx = big ? ix >> 1 : ix;
  const gz = big ? iz >> 1 : iz;
  if (hash32(gx, gz, 3) > 0.9) return null;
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
  const roll = hash32(gx, gz, 1);
  const forestShare = flora ? FOREST_PARCEL[flora] : undefined;
  if (forestShare !== undefined && roll >= forestShare) return null;
  const type: ParcelType = forestShare !== undefined ? 3 : flora ? floraParcelType(flora, roll, mx, mz) : roll < 0.28 ? 1 : roll < 0.48 ? 2 : roll < 0.64 ? 3 : roll < 0.84 ? 4 : 5;
  return {
    ix,
    iz,
    type,
    tone: hash32(gx, gz, 2),
    alongX: hash32(gx, gz, 5) < 0.5,
    mL: big && ix & 1 ? 0 : qm(0.3 + hash32(gx, gz, 6) * 0.9),
    mR: big && !(ix & 1) ? 0 : qm(0.3 + hash32(gx, gz, 7) * 0.9),
    mB: big && iz & 1 ? 0 : qm(0.35 + hash32(gx, gz, 8) * 1.0),
    mT: big && !(iz & 1) ? 0 : qm(0.35 + hash32(gx, gz, 9) * 1.0),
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
