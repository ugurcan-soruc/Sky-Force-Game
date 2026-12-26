import type { Texture } from '@babylonjs/core/Materials/Textures/texture';
import type { Scene } from '@babylonjs/core/scene';
import { ROAD_HW, Rng, coastHeight, featureKindDist, landDist, propBlocks, roadX } from '@gokpence/shared';
import { seatOnGround, type GroundSeat, type SeatBase } from './groundSeat';
import { blobTexture, dyn, finish, flush, fract, makeLayer, smooth, type ChunkListener, type Layer } from './warAmbience';

/**
 * Savaş arka planı (yalnız görsel, deterministik: tohumsuz rastgele çağrısı yok): karada kömürleşmiş krater lekeleri, denizde koyu yağ
 * lekesi, havada kıvılcım/kül, uzakta flak patlamaları ve zeminden göğe tırmanan iz mermisi yayları.
 * Çizim: 4 thin-instance katmanı (leke, duman, parıltı, kül), tamponlar kurucuda ayrılır; kare başına tahsis yok.
 * Konumlar kapalı formdur (zaman + çapa); durum tutulmaz. Zemin kaynaklı yangın/duman: bkz. warAmbience.ts.
 */

// ------------------------------------------------------------ ayar sabitleri

/** parça başına en çok leke (krater / yağ), tavanlar kare başına örnek sayısı */
export const SCORCH_PER_CHUNK = 5;
export const SCORCH_MAX = 72;
export const PUFF_MAX = 28;
export const GLOW_MAX = 150;
export const ASH_MAX = 48;
/** havada uçuşan kıvılcım ve kül sayısı */
// kullanıcı: havadaki kıvılcım, kül ve uzak flak lekeleri gereksiz (alakasız yerde duman/ateş): kapalı
export const EMBER_N = 0;
export const ASH_N = 0;
/** uzak flak patlaması yuvaları ve iz mermisi yayları */
export const FLAK_N = 0;
export const TRACE_STREAMS = 4;
export const TRACE_DOTS = 4;
const TRACE_TAIL = 3;

const CHUNK_L = 40;
const WIN_BACK = 12;
const WIN_AHEAD = 46;
/** kıvılcım/kül penceresi (çapaya göre z) ve yarı genişlik */
const Z_LO = -10;
const Z_SPAN = 56;
const X_HALF = 17;
/** rüzgâr (savaş ortamıyla aynı yön) */
const WIND_X = 0.62;
const WIND_Z = -0.78;
const SHEEN_Y = 0.12;
const CRATER_LIFT = 0.07;

// ------------------------------------------------------------ saf yerleşim

export type ScorchType = 'crater' | 'sheen';

export interface ScorchSpot {
  type: ScorchType;
  x: number;
  y: number;
  z: number;
  /** yarıçap (dünya birimi) */
  r: number;
  /** 0..1 tohum: yön, kor parıltısı */
  seed: number;
  /** zemin eğimi (seatScorch doldurur; yoksa yatay) */
  slopeX?: number;
  slopeZ?: number;
}

export interface ScorchEnv {
  land: (x: number, z: number) => number;
  height: (x: number, z: number) => number;
}

/** kül halesinin yarıçapı (s.r katı) ve en büyük lekedeki hali */
const HALO_R = 1.45;
const HALO_MAX = 2.6 * HALO_R;
/** halenin gözle görülen kısmı: bunun dışında doku neredeyse saydam */
const HALO_SEEN = 0.8;
/** koyu çekirdeğin en büyük yarıçapı */
const CORE_MAX = 2.6 * 0.9;
/** iz bu öğelere (su, köprü, ray) ve yapılara, koyu çekirdeği de toprak yola değmez */
const KEEP_OFF = ['river', 'salt', 'bridge', 'rail'] as const;
const keepOff = (x: number, z: number): boolean =>
  KEEP_OFF.some((k) => featureKindDist(k, x, z) < HALO_MAX) || Math.abs(x - roadX(z)) < CORE_MAX + ROAD_HW || propBlocks(x, z, HALO_MAX);

// iz konmayan yer ne kara ne açık deniz sayılır: 0 döner, üstüne krater ya da yağ lekesi gelmez
const DEFAULT_ENV: ScorchEnv = { land: (x, z) => (keepOff(x, z) ? 0 : landDist(x, z)), height: (x, z) => coastHeight(x, z) };

/**
 * Parçanın leke planı: karada 2-4 krater, denizde 0-1 yağ lekesi. Aynı indeks = aynı liste; z parça aralığında,
 * z'ye göre artan sıralı.
 */
export function planScorch(index: number, env: ScorchEnv = DEFAULT_ENV): ScorchSpot[] {
  const rng = new Rng((Math.imul(index, 2246822519) + 0x7f4a7c15) >>> 0);
  const z0 = index * CHUNK_L;
  const out: ScorchSpot[] = [];
  const nCrater = 2 + Math.floor(rng.next() * 3);
  for (let n = 0; n < nCrater; n++) {
    for (let t = 0; t < 30; t++) {
      const x = -20 + rng.next() * 42;
      const z = z0 + rng.next() * CHUNK_L;
      if (env.land(x, z) < 3) continue;
      const h = env.height(x, z);
      if (h > 3) continue;
      out.push({ type: 'crater', x, y: h + CRATER_LIFT, z, r: 1 + rng.next() * 1.6, seed: rng.next() });
      break;
    }
  }
  if (rng.next() < 0.55) {
    for (let t = 0; t < 10; t++) {
      const x = -22 + rng.next() * 30;
      const z = z0 + rng.next() * CHUNK_L;
      if (env.land(x, z) > -3) continue;
      out.push({ type: 'sheen', x, y: SHEEN_Y, z, r: 2 + rng.next() * 2, seed: rng.next() });
      break;
    }
  }
  out.sort((a, b) => a.z - b.z);
  return out;
}

/** birim daire: merkez ve dört halka (zemin ağı ~1 birimlik; leke altındaki tepecikler kaçmasın) */
const DISC: SeatBase = { h: 0, pts: Float32Array.from([0, 0, ...[8, 14, 20, 26].flatMap((n, k) => Array.from({ length: n }, (_, i) => ((i + k / 4) / n) * Math.PI * 2).flatMap((a) => [(Math.cos(a) * (k + 1)) / 4, (Math.sin(a) * (k + 1)) / 4]))]) };
const seat: GroundSeat = { x: 0, y: 0, z: 0, slopeX: 0, slopeZ: 0 };

/** Krateri ekrandaki zeminin eğimine yatırır; en yüksek noktanın üstünde kalır (yamaç lekeyi keskin kenarla kesmesin). */
export function seatScorch(s: ScorchSpot): void {
  if (s.type !== 'crater') return;
  seatOnGround(s.x, s.z, 0, DISC, s.r * HALO_R * HALO_SEEN, seat, true, 0);
  s.y = seat.y + CRATER_LIFT;
  s.slopeX = seat.slopeX;
  s.slopeZ = seat.slopeZ;
}

/** Konum karması [0,1): uzak flak patlamasının her turdaki rastgeleliği (çevrim indeksine bağlı). */
export function hash01(a: number, b: number): number {
  let h = Math.imul(Math.round(a * 64) | 0, 0x27d4eb2d) ^ Math.imul(Math.round(b * 64) | 0, 0x165667b1);
  h ^= h >>> 15;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/**
 * Uzak flak yuvası s, zaman t: çevrim evresi u (0..1) ve konum (x yanlarda, çapaya göre z ileride, y yüksekte).
 * Merkez şeridi boş bırakılır (düşman/mermi okunurluğu): |x| >= 7.
 */
export function flakSlot(s: number, time: number): { u: number; x: number; zr: number; y: number } {
  const period = 2.6 + hash01(s, 11) * 1.8;
  const ph = time / period + hash01(s, 17);
  const c = Math.floor(ph);
  const side = s % 2 === 0 ? 1 : -1;
  return {
    u: ph - c,
    x: side * (7 + hash01(c + s * 31, 3) * 12),
    zr: 16 + hash01(c + s * 31, 5) * 26,
    y: 8 + hash01(c + s * 31, 7) * 5,
  };
}

// ------------------------------------------------------------ sınıf

function dotTexture(scene: Scene): Texture {
  const { t, ctx } = dyn(scene, 'bdDotTex', 64, 64);
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,255,255,0.6)');
  g.addColorStop(0.6, 'rgba(255,255,255,0.14)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return finish(t);
}

interface Mote {
  x0: number;
  z0: number;
  life: number;
  rise: number;
  size: number;
  phase: number;
  sway: number;
}

export class BattleBackdrop implements ChunkListener {
  private readonly scorch: Layer;
  private readonly puffs: Layer;
  private readonly glow: Layer;
  private readonly ash: Layer;
  private readonly textures: Texture[] = [];
  private readonly plans = new Map<number, ScorchSpot[]>();
  private readonly embers: Mote[] = [];
  private readonly flakes: Mote[] = [];
  private rx = 1;
  private ry = 0;
  private rz = 0;
  private ux = 0;
  private uy = 1;
  private uz = 0;
  private fx = 0;
  private fy = 0;
  private fz = 1;

  constructor(scene: Scene) {
    const dot = dotTexture(scene);
    const puff = blobTexture(scene, 'bdPuffTex', 53, 128, 18, 0.18, 0.16, 0.14, 0.55);
    const scorchTex = blobTexture(scene, 'bdScorchTex', 71, 128, 22, 0.28, 0.12, 0.2, 0.85);
    this.textures.push(dot, puff, scorchTex);
    // sıra: leke (zemin/su üstü) < kül < duman < parıltı (ekleme)
    this.scorch = makeLayer(scene, 'bdScorch', scorchTex, SCORCH_MAX, false, 2);
    this.ash = makeLayer(scene, 'bdAsh', dot, ASH_MAX, false, 3);
    this.puffs = makeLayer(scene, 'bdPuffs', puff, PUFF_MAX, false, 3);
    this.glow = makeLayer(scene, 'bdGlow', dot, GLOW_MAX, true, 4);
    const rng = new Rng(0x5eed1);
    for (let i = 0; i < EMBER_N; i++) {
      this.embers.push({ x0: (rng.next() * 2 - 1) * X_HALF, z0: rng.next() * Z_SPAN, life: 2.5 + rng.next() * 3, rise: 5 + rng.next() * 4, size: 0.16 + rng.next() * 0.16, phase: rng.next(), sway: 0.3 + rng.next() * 0.6 });
    }
    for (let i = 0; i < ASH_N; i++) {
      this.flakes.push({ x0: (rng.next() * 2 - 1) * X_HALF, z0: rng.next() * Z_SPAN, life: 5 + rng.next() * 4, rise: 5 + rng.next() * 3, size: 0.12 + rng.next() * 0.12, phase: rng.next(), sway: 0.5 + rng.next() });
    }
  }

  onChunkBuilt(index: number, _decor: unknown): void {
    const plan = planScorch(index);
    plan.forEach(seatScorch);
    this.plans.set(index, plan);
  }

  onChunkDisposed(index: number): void {
    this.plans.delete(index);
  }

  clear(): void {
    for (const l of [this.scorch, this.puffs, this.glow, this.ash]) {
      l.n = 0;
      flush(l);
    }
  }

  get counts(): { scorch: number; puffs: number; glow: number; ash: number } {
    return { scorch: this.scorch.n, puffs: this.puffs.n, glow: this.glow.n, ash: this.ash.n };
  }

  /** Her kare: görünür örnekleri tamponlara yazar. viewM: kamera görünüm matrisi (billboard tabanı). */
  sync(anchorZ: number, time: number, viewM: ArrayLike<number>): void {
    this.rx = viewM[0]!;
    this.ry = viewM[4]!;
    this.rz = viewM[8]!;
    this.ux = viewM[1]!;
    this.uy = viewM[5]!;
    this.uz = viewM[9]!;
    this.fx = viewM[2]!;
    this.fy = viewM[6]!;
    this.fz = viewM[10]!;
    this.scorch.n = 0;
    this.puffs.n = 0;
    this.glow.n = 0;
    this.ash.n = 0;

    this.writeScorch(anchorZ, time);
    this.writeEmbers(anchorZ, time);
    this.writeAsh(anchorZ, time);
    this.writeFlak(anchorZ, time);
    this.writeTracers(anchorZ, time);

    flush(this.scorch);
    flush(this.ash);
    flush(this.puffs);
    flush(this.glow);
  }

  // ---------------------------------------------------------------- leke

  private writeScorch(anchorZ: number, time: number): void {
    const zLo = anchorZ - WIN_BACK;
    const zHi = anchorZ + WIN_AHEAD;
    for (let ci = Math.floor(zLo / CHUNK_L); ci <= Math.floor(zHi / CHUNK_L); ci++) {
      const plan = this.plans.get(ci);
      if (!plan) continue;
      for (let k = 0; k < plan.length; k++) {
        const s = plan[k]!;
        if (s.z < zLo || s.z > zHi) continue;
        const yaw = s.seed * 6.28;
        if (s.type === 'crater') {
          // geniş kül halesi + koyu yanık çekirdek; bazı kraterde yanıp sönen sönmekte olan kor
          this.writeFlat(this.scorch, s.x, s.y, s.z, s.r * 2.9, s.r * 2.5, yaw, 0.17, 0.13, 0.1, 0.3, s.slopeX, s.slopeZ);
          this.writeFlat(this.scorch, s.x, s.y + 0.01, s.z, s.r * 1.8, s.r * 1.55, yaw + 1.1, 0.025, 0.02, 0.018, 0.78, s.slopeX, s.slopeZ);
          if (s.seed > 0.55) {
            const pulse = 0.5 + 0.5 * Math.sin(time * 2.1 + s.seed * 40);
            this.writeBillboard(this.glow, s.x + (s.seed - 0.7) * s.r, s.y + 0.25, s.z + (0.5 - s.seed) * s.r, 0.7, 0.7, 0, 1, 0.38, 0.1, 0.25 + 0.35 * pulse, 1.2);
          }
        } else {
          // yağ lekesi: koyu mavi-siyah, kenarda daha açık ince hale (denizde abartısız kalsın)
          this.writeFlat(this.scorch, s.x, s.y, s.z, s.r * 2.4, s.r * 1.9, yaw, 0.04, 0.07, 0.11, 0.18);
          this.writeFlat(this.scorch, s.x, s.y + 0.01, s.z, s.r * 1.5, s.r * 1.2, yaw + 0.7, 0.02, 0.03, 0.045, 0.38);
        }
      }
    }
  }

  // ---------------------------------------------------------------- kıvılcım ve kül

  /** çapaya göre sarılan (rüzgârla süzülen) konum: z, çapa penceresi [Z_LO, Z_LO + Z_SPAN) */
  private wrapZ(z0: number, drift: number, time: number, anchorZ: number): number {
    let zr = (z0 + WIND_Z * drift * time - anchorZ - Z_LO) % Z_SPAN;
    if (zr < 0) zr += Z_SPAN;
    return zr + Z_LO;
  }

  private wrapX(x0: number, drift: number, time: number): number {
    let xr = (x0 + WIND_X * drift * time + X_HALF) % (2 * X_HALF);
    if (xr < 0) xr += 2 * X_HALF;
    return xr - X_HALF;
  }

  private writeEmbers(anchorZ: number, time: number): void {
    for (let i = 0; i < this.embers.length; i++) {
      const e = this.embers[i]!;
      const u = fract(time / e.life + e.phase);
      const zr = this.wrapZ(e.z0, 0.9, time, anchorZ);
      const xr = this.wrapX(e.x0, 1.2, time) + Math.sin(time * 1.7 + i * 2.3) * e.sway * u;
      const z = anchorZ + zr;
      // kıvılcımlar yalnızca kara şeridi üstünde görünür (açık denizde ateş böceği gibi ışıldamasın)
      const landMask = smooth(1.5, 5.5, landDist(xr, z));
      if (landMask < 0.02) continue;
      const edge = smooth(Z_LO, Z_LO + 8, zr) * (1 - smooth(Z_LO + Z_SPAN - 10, Z_LO + Z_SPAN, zr)) * (1 - smooth(X_HALF - 5, X_HALF, Math.abs(xr)));
      const flicker = 0.65 + 0.35 * Math.sin(time * 19 + i * 5.1);
      const a = smooth(0, 0.08, u) * (1 - smooth(0.55, 1, u)) * flicker * edge * landMask * 0.65;
      if (a < 0.02) continue;
      const y = 0.5 + e.rise * u;
      const sz = e.size * (1.1 - 0.6 * u);
      this.writeBillboard(this.glow, xr, y, z, sz, sz, 0, 1, 0.42 + 0.35 * (1 - u), 0.1, a, 1.15);
    }
  }

  private writeAsh(anchorZ: number, time: number): void {
    for (let i = 0; i < this.flakes.length; i++) {
      const f = this.flakes[i]!;
      const u = fract(time / f.life + f.phase);
      const zr = this.wrapZ(f.z0, 1.6, time, anchorZ);
      const xr = this.wrapX(f.x0, 1.9, time) + Math.sin(time * 0.9 + i * 1.7) * f.sway;
      const edge = smooth(Z_LO, Z_LO + 8, zr) * (1 - smooth(Z_LO + Z_SPAN - 10, Z_LO + Z_SPAN, zr)) * (1 - smooth(X_HALF - 5, X_HALF, Math.abs(xr)));
      const a = 0.55 * smooth(0, 0.1, u) * (1 - smooth(0.85, 1, u)) * edge;
      if (a < 0.02) continue;
      const y = 1 + f.rise * (1 - u) + Math.sin(time * 1.3 + i) * 0.2;
      // yarısı koyu (açık zeminde), yarısı açık gri (koyu denizde) okunur
      const dark = i % 2 === 0;
      const c = dark ? 0.07 : 0.62;
      this.writeBillboard(this.ash, xr, y, anchorZ + zr, f.size, f.size, 0, c, c * 0.97, c * 0.94, a, 1);
    }
  }

  // ---------------------------------------------------------------- uzak flak ve iz mermisi

  private writeFlak(anchorZ: number, time: number): void {
    for (let s = 0; s < FLAK_N; s++) {
      const f = flakSlot(s, time);
      const u = f.u;
      const z = anchorZ + f.zr - 2 * u;
      const x = f.x + WIND_X * u;
      const y = f.y + 0.8 * u;
      if (u < 0.12) {
        // kısa turuncu-beyaz parlama (küçük ve sönük: oyun alanındaki namlu/mermi ışığıyla karışmasın)
        const k = u / 0.12;
        const sz = 1.2 + 2.2 * k;
        this.writeBillboard(this.glow, x, y, z, sz, sz, 0, 1, 0.62, 0.25, 0.8 * (1 - k), 1.1);
      }
      const grow = 1.6 + 3.4 * Math.sqrt(u);
      const a = 0.48 * smooth(0, 0.05, u) * (1 - smooth(0.25, 1, u));
      if (a < 0.01) continue;
      const roll = s * 1.9;
      this.writeBillboard(this.puffs, x, y, z, grow, grow, roll, 0.15, 0.135, 0.125, a, 1);
      this.writeBillboard(this.puffs, x + 0.9 * grow * 0.3, y - 0.3, z + 0.4, grow * 0.7, grow * 0.7, roll + 1.3, 0.2, 0.17, 0.15, a * 0.8, 1);
      this.writeBillboard(this.puffs, x - 0.8 * grow * 0.3, y + 0.2, z - 0.3, grow * 0.6, grow * 0.6, roll + 2.4, 0.12, 0.11, 0.1, a * 0.7, 1);
    }
  }

  private writeTracers(anchorZ: number, time: number): void {
    const vy = 8.5;
    const g = 7.2;
    const T = (2 * vy) / g;
    for (let s = 0; s < TRACE_STREAMS; s++) {
      // yaylım ateşi: dönüşümlü aktif pencereler (hep açık değil)
      if (fract(time / 9 + s * 0.27) > 0.55) continue;
      const x0 = 10.5 + s * 1.9;
      const zr0 = 18 + s * 5.5;
      // yalnızca kara üstündeki uzak iz mermisi yayları (denizden ışık fışkırmasın)
      if (landDist(x0, anchorZ + zr0) < 2.5) continue;
      const vx = -(1.1 + 0.45 * s);
      const vz = 2 + s * 0.4;
      for (let j = 0; j < TRACE_DOTS; j++) {
        const u = fract(time / T + j / TRACE_DOTS + s * 0.31);
        for (let k = 0; k < TRACE_TAIL; k++) {
          const t = u * T - k * 0.07;
          if (t < 0) continue;
          const px = x0 + vx * t;
          const pz = anchorZ + zr0 + vz * t;
          if (landDist(px, pz) < 1) continue;
          const uu = t / T;
          const a = 0.45 * smooth(0, 0.08, uu) * (1 - smooth(0.82, 1, uu)) * (1 - 0.32 * k);
          if (a < 0.02) continue;
          const sz = 0.2 * (1 - 0.22 * k);
          this.writeBillboard(this.glow, px, 0.3 + vy * t - 0.5 * g * t * t, pz, sz, sz, 0, 1, 0.78, 0.36, a, 0.85);
        }
      }
    }
  }

  // ---------------------------------------------------------------- yazıcılar (warAmbience.ts ile aynı matris düzeni)

  private writeBillboard(l: Layer, x: number, y: number, z: number, w: number, h: number, roll: number, r: number, g: number, b: number, a: number, gain: number): void {
    if (l.n >= l.cap) return;
    const c = Math.cos(roll);
    const s = Math.sin(roll);
    const o = l.n * 16;
    const m = l.mtx;
    m[o] = (this.rx * c + this.ux * s) * w;
    m[o + 1] = (this.ry * c + this.uy * s) * w;
    m[o + 2] = (this.rz * c + this.uz * s) * w;
    m[o + 3] = 0;
    m[o + 4] = (this.ux * c - this.rx * s) * h;
    m[o + 5] = (this.uy * c - this.ry * s) * h;
    m[o + 6] = (this.uz * c - this.rz * s) * h;
    m[o + 7] = 0;
    m[o + 8] = this.fx;
    m[o + 9] = this.fy;
    m[o + 10] = this.fz;
    m[o + 11] = 0;
    m[o + 12] = x;
    m[o + 13] = y;
    m[o + 14] = z;
    m[o + 15] = 1;
    const q = l.n * 4;
    l.col[q] = r * gain;
    l.col[q + 1] = g * gain;
    l.col[q + 2] = b * gain;
    l.col[q + 3] = a;
    l.n++;
  }

  private writeFlat(l: Layer, x: number, y: number, z: number, w: number, d: number, yaw: number, r: number, g: number, b: number, a: number, slopeX = 0, slopeZ = 0): void {
    if (l.n >= l.cap) return;
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const o = l.n * 16;
    const m = l.mtx;
    m[o] = c * w;
    m[o + 1] = (slopeX * c - slopeZ * s) * w;
    m[o + 2] = -s * w;
    m[o + 3] = 0;
    m[o + 4] = s * d;
    m[o + 5] = (slopeX * s + slopeZ * c) * d;
    m[o + 6] = c * d;
    m[o + 7] = 0;
    m[o + 8] = 0;
    m[o + 9] = 1;
    m[o + 10] = 0;
    m[o + 11] = 0;
    m[o + 12] = x;
    m[o + 13] = y;
    m[o + 14] = z;
    m[o + 15] = 1;
    const q = l.n * 4;
    l.col[q] = r;
    l.col[q + 1] = g;
    l.col[q + 2] = b;
    l.col[q + 3] = a;
    l.n++;
  }

  dispose(): void {
    for (const l of [this.scorch, this.puffs, this.glow, this.ash]) {
      l.mesh.material?.dispose();
      l.mesh.dispose();
    }
    for (const t of this.textures) t.dispose();
    this.plans.clear();
  }
}
