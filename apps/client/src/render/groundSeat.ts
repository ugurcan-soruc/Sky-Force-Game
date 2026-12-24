import type { Matrix } from '@babylonjs/core/Maths/math.vector';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { coastHeight, landDist, terrainProfile, terrainVersion } from '@gokpence/shared';
import { GROUND_HW } from './groundLayout';

/** kıyıdan karaya bu mesafeye kadar zemin suyun altında tutulur (su kenarı d = 0,6'da biter) */
export const COAST_SINK = 2.2;

/** Zemine oturma düzlemi: (x, z)'de yükseklik y, dünya eksenlerinde eğim (birim başına yükselme) */
export interface GroundSeat {
  x: number;
  y: number;
  z: number;
  slopeX: number;
  slopeZ: number;
}

/** pişen zemin ağının x adımı (terrain.ts groundMesh: 1,25'e en yakın tam bölme); z adımı 1 */
const GRID_X = (2 * GROUND_HW) / Math.round((2 * GROUND_HW) / 1.25);
/** ağ düğümü yükseklikleri (komşu modeller aynı düğümleri kullanır); arazi değişince boşalır */
const nodes = new Map<number, number>();
let nodesOf: unknown = null;
let nodesVer = -1;

function nodeY(i: number, j: number): number {
  const key = j * 1024 + i;
  let y = nodes.get(key);
  if (y === undefined) {
    const x = i * GRID_X - GROUND_HW;
    y = coastHeight(x, j);
    if (landDist(x, j) < COAST_SINK) y = Math.min(y, -0.04);
    if (nodes.size > 8000) nodes.clear();
    nodes.set(key, y);
  }
  return y;
}

/** Ekrandaki zemin: ağ üçgeninin (x, z)'deki yüksekliği. coastHeight'tan farkı engebede 0,5 birimi buluyor; suda su yüzü (0). */
export function meshY(x: number, z: number): number {
  if (nodesVer !== terrainVersion() || nodesOf !== terrainProfile()) {
    nodes.clear();
    nodesVer = terrainVersion();
    nodesOf = terrainProfile();
  }
  const gx = (x + GROUND_HW) / GRID_X;
  const i = Math.floor(gx);
  const j = Math.floor(z);
  const fx = gx - i;
  const fz = z - j;
  const b = nodeY(i + 1, j);
  const d = nodeY(i, j + 1);
  let y: number;
  if (fx + fz <= 1) {
    const a = nodeY(i, j);
    y = a + (b - a) * fx + (d - a) * fz;
  } else {
    const e = nodeY(i + 1, j + 1);
    y = e + (d - e) * (1 - fx) + (b - e) * (1 - fz);
  }
  return Math.max(0, y);
}

/** modelin yere değen köşeleri: boyunun bu alt payındakiler */
const BASE_BAND = 0.045;
/** alçak modelde (batık, çalı, kaya) bu pay: dar omurganın ölçtüğü eğim güvenilmez, yanlara taşan gövde de toprağa değer */
const LOW_BAND = 0.25;
const SECTORS = 32;
/** içerideki taban köşeleri (iç teker, ayak) bu aralıkta seyreltilir */
const INNER_CELL = 0.6;
const MAX_PTS = 80;
/** bundan alçak modelde (yassı kaya, döşeme) ayak izinin ortasındaki tümsek üst yüzü de örter: orta da örneklenir */
const LOW_H = 1;
/** temas noktaları zemine en çok bu kadar girer (alçak modelde boyunun beşte biri) */
const SEAT_SINK = 0.15;

const ps = new Float64Array(MAX_PTS * 3);

/** Modelin yere değdiği noktalar (`pts`: x, z çiftleri) ve boyu; model kökü orijinde, dönüşsüzken bir kez çıkarılır. */
export interface SeatBase {
  pts: Float32Array;
  h: number;
}

/** `wide`: taban noktaları gövde açıklığının en az bu payını kaplayana dek alt pay büyür (WIDE_BANDS) */
const WIDE_SPAN = 0.65;
const WIDE_BANDS = [0.08, 0.13, 0.2, 0.28, 0.38, 0.5];

/** Dış hat (her yön diliminde merkeze en uzak taban köşesi ya da taban kenarı noktası) + seyreltilmiş iç taban köşeleri.
 * `wide` (kara düşmanı): en alçak yeri küçük bir çıkıntı olan modelde (Tünel Delici'nin arka ayağı) eğim o çıkıntıdan ölçülüyor, gövde toprağa
 * batıyordu; taban, gövdenin çoğunu kaplayana dek yukarı doğru genişler.
 */
export function seatBase(meshes: readonly AbstractMesh[], wide = false): SeatBase {
  const geo = meshes.map((m) => ({ p: m.getVerticesData('position'), ix: m.getIndices(), w: m.computeWorldMatrix(true).m }));
  const verts = geo.map(({ p, w }) => {
    const v = new Float32Array(p?.length ?? 0);
    for (let i = 0; i < v.length; i += 3) for (let a = 0; a < 3; a++) v[i + a] = p![i]! * w[a]! + p![i + 1]! * w[4 + a]! + p![i + 2]! * w[8 + a]! + w[12 + a]!;
    return v;
  });
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of verts) {
    for (let i = 1; i < v.length; i += 3) {
      lo = Math.min(lo, v[i]!);
      hi = Math.max(hi, v[i]!);
    }
  }
  const h = Math.max(0, hi - lo);
  const band = h < LOW_H ? LOW_BAND : BASE_BAND;
  let base = contactPoints(geo, verts, lo + h * band, h);
  if (!wide) return base;
  const full = span(contactPoints(geo, verts, hi, h).pts);
  for (const b of WIDE_BANDS) {
    const s = span(base.pts);
    if (s[0] >= full[0] * WIDE_SPAN && s[1] >= full[1] * WIDE_SPAN) break;
    if (b > band) base = contactPoints(geo, verts, lo + h * b, h);
  }
  return base;
}

/** temas noktalarının x ve z açıklığı */
function span(pts: Float32Array): [number, number] {
  const r = [Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < pts.length; i++) {
    const k = (i % 2) * 2;
    r[k] = Math.min(r[k]!, pts[i]!);
    r[k + 1] = Math.max(r[k + 1]!, pts[i]!);
  }
  return [r[1]! - r[0]!, r[3]! - r[2]!];
}

function contactPoints(geo: readonly { ix: ArrayLike<number> | null }[], verts: readonly Float32Array[], lim: number, h: number): SeatBase {
  const far = new Float64Array(SECTORS).fill(-1);
  const at = new Float64Array(SECTORS * 2);
  const add = (x: number, z: number): void => {
    const k = Math.floor(((Math.atan2(z, x) / Math.PI + 1) / 2) * SECTORS) % SECTORS;
    const r = Math.hypot(x, z);
    if (r <= far[k]!) return;
    far[k] = r;
    at[k * 2] = x;
    at[k * 2 + 1] = z;
  };
  const inner = new Map<string, [number, number]>();
  const addInner = (x: number, z: number): void => {
    const cell = `${Math.round(x / INNER_CELL)},${Math.round(z / INNER_CELL)}`;
    if (!inner.has(cell)) inner.set(cell, [x, z]);
  };
  verts.forEach((v, g) => {
    const ix = geo[g]!.ix ?? [];
    for (let i = 0; i < ix.length; i++) {
      const a = ix[i]! * 3;
      const b = ix[i % 3 === 2 ? i - 2 : i + 1]! * 3;
      if (v[a + 1]! > lim) continue;
      add(v[a]!, v[a + 2]!);
      addInner(v[a]!, v[a + 2]!);
      if (v[b + 1]! > lim) continue;
      const n = Math.ceil(Math.hypot(v[a]! - v[b]!, v[a + 2]! - v[b + 2]!) / 0.3);
      for (let j = 1; j < n; j++) {
        const x = v[a]! + ((v[b]! - v[a]!) * j) / n;
        const z = v[a + 2]! + ((v[b + 2]! - v[a + 2]!) * j) / n;
        add(x, z);
        if (h < LOW_H) addInner(x, z);
      }
    }
  });
  const pts: number[] = [];
  for (let k = 0; k < SECTORS; k++) {
    if (far[k]! < 0) continue;
    pts.push(at[k * 2]!, at[k * 2 + 1]!);
  }
  for (const [x, z] of inner.values()) if (pts.length < MAX_PTS * 2) pts.push(x, z);
  return { pts: Float32Array.from(pts.length ? pts : [0, 0]), h };
}

/**
 * Modeli (açı `yaw`, ölçek `s`) temas noktalarının altındaki zemine oturtur: düzlem en küçük karelerle, yükseklik en çok gömülen
 * noktaya göre. Böylece zemin ne kadar engebeli olursa olsun gömülme `sink`i geçmez ve model havada kalmaz.
 * `tilt` false: düzlem yatay (ağaç).
 */
export function seatOnGround(x: number, z: number, yaw: number, base: SeatBase, s: number, out: GroundSeat, tilt = true, sink = Math.min(SEAT_SINK, base.h * s * 0.2)): GroundSeat {
  const c = Math.cos(yaw) * s;
  const d = Math.sin(yaw) * s;
  const { pts } = base;
  const n = pts.length / 2;
  let mx = 0;
  let mz = 0;
  let mh = 0;
  for (let i = 0; i < n; i++) {
    const u = pts[i * 2]!;
    const v = pts[i * 2 + 1]!;
    const px = u * c + v * d;
    const pz = v * c - u * d;
    ps[i * 3] = px;
    ps[i * 3 + 1] = pz;
    mx += px / n;
    mz += pz / n;
    mh += (ps[i * 3 + 2] = meshY(x + px, z + pz)) / n;
  }
  let xx = 0;
  let zz = 0;
  let xz = 0;
  let xh = 0;
  let zh = 0;
  for (let i = 0; i < n; i++) {
    const px = ps[i * 3]! - mx;
    const pz = ps[i * 3 + 1]! - mz;
    const h = ps[i * 3 + 2]! - mh;
    xx += px * px;
    zz += pz * pz;
    xz += px * pz;
    xh += px * h;
    zh += pz * h;
  }
  const det = xx * zz - xz * xz;
  const flat = !tilt || det < 1e-6;
  out.x = x;
  out.z = z;
  out.slopeX = flat ? 0 : (xh * zz - zh * xz) / det;
  out.slopeZ = flat ? 0 : (zh * xx - xh * xz) / det;
  let y = -Infinity;
  for (let i = 0; i < n; i++) y = Math.max(y, ps[i * 3 + 2]! - out.slopeX * ps[i * 3]! - out.slopeZ * ps[i * 3 + 1]!);
  out.y = y - sink;
  return out;
}

/** Verilen eğime yatmış gövdenin yüksekliği: eğim yumuşatılırken (hızlı hareket) düzlem gerisinde kalan köşe toprağa girmesin. */
export function seatHeight(x: number, z: number, yaw: number, base: SeatBase, slopeX: number, slopeZ: number, sink = Math.min(SEAT_SINK, base.h * 0.2)): number {
  const c = Math.cos(yaw);
  const d = Math.sin(yaw);
  let y = -Infinity;
  for (let i = 0; i < base.pts.length; i += 2) {
    const px = base.pts[i]! * c + base.pts[i + 1]! * d;
    const pz = base.pts[i + 1]! * c - base.pts[i]! * d;
    y = Math.max(y, meshY(x + px, z + pz) - slopeX * px - slopeZ * pz);
  }
  return y - sink;
}

/** Eğime yatan gövdenin [rotation.x, rotation.z] açıları (rotation.y = yaw iken): modelin +y'si zemin normaline gelir. */
export function seatTilt(slopeX: number, slopeZ: number, yaw: number): [number, number] {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const pitch = -Math.atan(slopeX * s + slopeZ * c);
  return [pitch, Math.atan((slopeX * c - slopeZ * s) * Math.cos(pitch))];
}

/**
 * Dekor örnek matrisi: taban zemin düzlemine yatar, duvarlar dik kalır (dönme değil, y'ye eğim · (x, z) eklenen dikey kayma).
 * `facade`: matrise önceden işlenmiş cephe eğimi (y → z); eğime sayılmaz, çatı yükselip alçalmasın.
 */
export function shearToSeat(m: Matrix, g: GroundSeat, facade: number): void {
  const a = m.m;
  for (let r = 0; r < 12; r += 4) m.setRowFromFloats(r / 4, a[r]!, a[r + 1]! + g.slopeX * a[r]! + g.slopeZ * (a[r + 2]! - facade * a[r + 1]!), a[r + 2]!, a[r + 3]!);
}
