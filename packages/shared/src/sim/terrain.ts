/**
 * Biyom geometrisi: render ve simülasyon aynı fonksiyonu kullanır
 * (ör. hücumbot yalnızca denizde doğar, arazi yalnızca karada yükselir).
 */

import type { MapTerrain } from '../types';

/**
 * Harita bölümleri: kıyı çizgisi harita boyunca kayar (açık deniz → sahil → ada → kasaba ...).
 * Profil dünya z'sinde tutulur (harita başı + `at`). Simülasyon ve render aynı profili kullanır;
 * World kurulurken `setTerrain` çağrılır, menüde profil boştur (düz sahil).
 */
export interface CoastKey {
  z: number;
  /** kıyı çizgisinin kayması: + sağa (daha çok deniz), − sola (daha çok kara) */
  shift: number;
  /** 0..1 kasaba yoğunluğu (köy evleri sıklaşır) */
  town: number;
}
export interface Island {
  x: number;
  z: number;
  r: number;
}
let keys: CoastKey[] = [];
let islands: Island[] = [];
let version = 0;

/** Harita arazisini kurar (`origin`: haritanın başladığı dünya z'si). `null` → varsayılan sahil. */
export function setTerrain(t: MapTerrain | null | undefined, origin = 0): void {
  keys = (t?.coast ?? []).map((k) => ({ z: origin + k.at, shift: k.shift, town: k.town ?? 0 })).sort((a, b) => a.z - b.z);
  islands = (t?.islands ?? []).map((i) => ({ x: i.x, z: origin + i.at, r: i.r }));
  version++;
}
/** Arazi her değiştiğinde artar (render pişmiş parçaları yeniden kurar). */
export function terrainVersion(): number {
  return version;
}
export function terrainKeys(): readonly CoastKey[] {
  return keys;
}
export function terrainIslands(): readonly Island[] {
  return islands;
}

function profileAt(z: number, f: (k: CoastKey) => number): number {
  if (!keys.length) return 0;
  if (z <= keys[0]!.z) return f(keys[0]!);
  for (let i = 1; i < keys.length; i++) {
    const b = keys[i]!;
    if (z < b.z) {
      const a = keys[i - 1]!;
      const t = smooth((z - a.z) / Math.max(1e-3, b.z - a.z));
      return f(a) + (f(b) - f(a)) * t;
    }
  }
  return f(keys[keys.length - 1]!);
}

/** z'deki kasaba yoğunluğu (0..1) */
export function townAt(z: number): number {
  return profileAt(z, (k) => k.town);
}

/** Kıyı çizgisi: bu x değerinin solu deniz, sağı kara (adalar hariç; bkz. `landDist`). */
export function coastX(z: number): number {
  return -1.5 + 5.5 * Math.sin(z * 0.018) + 2.6 * Math.sin(z * 0.047 + 1.3) + 1.2 * Math.sin(z * 0.11 + 0.4) + profileAt(z, (k) => k.shift);
}

/** Adalar yatayda biraz uzun (z'de) görünür. */
const ISLAND_STRETCH = 0.75;
/** İşaretli kara uzaklığı: karada +, denizde −. Ana kara ve adaların birleşimi. */
export function landDist(x: number, z: number): number {
  let d = x - coastX(z);
  for (const i of islands) {
    const dz = (z - i.z) * ISLAND_STRETCH;
    if (Math.abs(dz) > i.r + 20) continue;
    // kıyı hafif dalgalı
    const wob = 1.2 * Math.sin(Math.atan2(dz, x - i.x) * 3 + i.z) + 0.8 * Math.sin(Math.atan2(dz, x - i.x) * 5);
    d = Math.max(d, i.r + wob - Math.hypot(x - i.x, dz));
  }
  return d;
}

/** Basit, deterministik değer gürültüsü (0..1). */
function hash(x: number, z: number): number {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function smooth(t: number): number {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
}

export function valueNoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = smooth(x - ix);
  const fz = smooth(z - iz);
  const a = hash(ix, iz);
  const b = hash(ix + 1, iz);
  const c = hash(ix, iz + 1);
  const d = hash(ix + 1, iz + 1);
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
}

export function fbm(x: number, z: number): number {
  let v = 0;
  let amp = 0.5;
  let f = 1;
  for (let i = 0; i < 4; i++) {
    v += amp * valueNoise(x * f, z * f);
    f *= 2.03;
    amp *= 0.5;
  }
  return v;
}

/** Kıyı biyomunda yükseklik: deniz tabanı < 0, kumsal ~0, iç kesim tepeler. */
export function coastHeight(x: number, z: number): number {
  const d = landDist(x, z); // karaya doğru pozitif
  if (d < 0) return Math.max(-3, d * 0.35) - 0.4;
  const beach = Math.min(1, d / 2.5);
  const hills = fbm(x * 0.09, z * 0.09) * 6 * smooth(Math.min(1, Math.max(0, (d - 2) / 10)));
  return beach * 0.35 + hills;
}
