/**
 * Biyom geometrisi: render ve simülasyon aynı fonksiyonu kullanır
 * (ör. hücumbot yalnızca denizde doğar, arazi yalnızca karada yükselir).
 */

import type { CoastTheme, MapTerrain } from '../types';

/**
 * Kıyı profili: haritaya göre değişen kıyı biçimi (bkz. MapDef.theme.coast).
 * Varsayılan (offset 0, amp 1, freq 1, phase 0) bugünkü formülü BİREBİR verir.
 */
export interface TerrainProfile {
  /** kıyı çizgisinin x kayması (+ = kara daralır) */
  offset: number;
  /** girinti genliği çarpanı */
  amp: number;
  /** girinti sıklığı çarpanı */
  freq: number;
  /** z kayması */
  phase: number;
}

export const DEFAULT_TERRAIN_PROFILE: Readonly<TerrainProfile> = Object.freeze({ offset: 0, amp: 1, freq: 1, phase: 0 });

/** Tema alanından tam profil (eksik alanlar varsayılan). */
export function resolveTerrainProfile(coast?: CoastTheme | null): TerrainProfile {
  return {
    offset: coast?.offset ?? 0,
    amp: coast?.amp ?? 1,
    freq: coast?.freq ?? 1,
    phase: coast?.phase ?? 0,
  };
}

let activeProfile: TerrainProfile = { ...DEFAULT_TERRAIN_PROFILE };

/**
 * Etkin (küresel) profili değiştirir. Render (arazi, su) ve parametresiz coastX/coastHeight çağrıları bunu kullanır.
 * Simülasyon küresel duruma bağlı DEĞİL: World kendi profilini taşır ve coastX'e açıkça verir.
 */
export function setTerrainProfile(coast?: CoastTheme | null): TerrainProfile {
  activeProfile = resolveTerrainProfile(coast);
  return activeProfile;
}

/**
 * Harita bölümleri: kıyı çizgisi harita boyunca kayar (açık deniz → sahil → ada → kasaba ...).
 * Profil dünya z'sinde tutulur (harita başı + `at`). Simülasyon ve render aynı profili kullanır;
 * World kurulurken `setTerrain` çağrılır, menüde profil boştur (düz sahil).
 * Tema profiliyle (`TerrainProfile`) birleşir: bölüm kayması profilin formülüne eklenir.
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
/** Düşman üssü (dünya z'si): x merkez, w genişlik, z0..z1 */
export interface BaseArea {
  x: number;
  w: number;
  z0: number;
  z1: number;
  /** hangarların kenarı: −1 sol, 1 sağ */
  side: -1 | 1;
  /** en çok hangar sayısı */
  hangars: number;
}
let bases: BaseArea[] = [];
let version = 0;

/** Harita arazisini kurar (`origin`: haritanın başladığı dünya z'si). `null` → varsayılan sahil. */
export function setTerrain(t: MapTerrain | null | undefined, origin = 0): void {
  keys = (t?.coast ?? []).map((k) => ({ z: origin + k.at, shift: k.shift, town: k.town ?? 0 })).sort((a, b) => a.z - b.z);
  islands = (t?.islands ?? []).map((i) => ({ x: i.x, z: origin + i.at, r: i.r }));
  bases = (t?.bases ?? []).map((b) => ({ x: b.x, w: b.w, z0: origin + b.at, z1: origin + b.at + b.l, side: b.side ?? -1, hangars: b.hangars ?? 99 }));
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
export function terrainBases(): readonly BaseArea[] {
  return bases;
}
/** Üssün düzleştirme kenarı (birim): üssün dışında bu mesafede tepeler yeniden yükselir */
export const BASE_FLAT_EDGE = 4;
/** (x, z) üs alanının içinde mi (pad: dışa doğru pay) */
export function inBase(x: number, z: number, pad = 0): BaseArea | null {
  for (const b of bases) {
    if (z > b.z0 - pad && z < b.z1 + pad && Math.abs(x - b.x) < b.w / 2 + pad) return b;
  }
  return null;
}
/** Üs ağırlığı: içinde 1, kenardan BASE_FLAT_EDGE uzakta 0 (tepeler bu oranla düzleşir) */
export function baseWeight(x: number, z: number): number {
  let w = 0;
  for (const b of bases) {
    const dx = Math.max(0, Math.abs(x - b.x) - b.w / 2);
    const dz = z < b.z0 ? b.z0 - z : z > b.z1 ? z - b.z1 : 0;
    const d = Math.hypot(dx, dz);
    if (d < BASE_FLAT_EDGE) w = Math.max(w, 1 - smooth(d / BASE_FLAT_EDGE));
  }
  return w;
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

/** Adalar yatayda biraz uzun (z'de) görünür. (Su ve zemin shader'ları aynı değeri kullanır.) */
export const ISLAND_STRETCH = 0.75;
/** Üs zemininin yüksekliği (kumsal üstü) */
export const BASE_FLAT_Y = 0.25;
/** İşaretli kara uzaklığı: karada +, denizde −. Ana kara ve adaların birleşimi. */
export function landDist(x: number, z: number, p: TerrainProfile = activeProfile): number {
  let d = x - coastX(z, p);
  for (const i of islands) {
    const dz = (z - i.z) * ISLAND_STRETCH;
    if (Math.abs(dz) > i.r + 20) continue;
    // kıyı hafif dalgalı
    const wob = 1.2 * Math.sin(Math.atan2(dz, x - i.x) * 3 + i.z) + 0.8 * Math.sin(Math.atan2(dz, x - i.x) * 5);
    d = Math.max(d, i.r + wob - Math.hypot(x - i.x, dz));
  }
  return d;
}

export function terrainProfile(): TerrainProfile {
  return activeProfile;
}

export function sameTerrainProfile(a: TerrainProfile, b: TerrainProfile): boolean {
  return a.offset === b.offset && a.amp === b.amp && a.freq === b.freq && a.phase === b.phase;
}

/**
 * Kıyı çizgisi: bu x değerinin solu deniz, sağı kara (adalar hariç; bkz. `landDist`).
 * `p` verilmezse etkin profil; harita bölüm kayması (`setTerrain`) her zaman eklenir.
 */
export function coastX(z: number, p: TerrainProfile = activeProfile): number {
  const k = p.freq;
  const zz = z + p.phase;
  return (
    1.5 +
    p.offset +
    p.amp * 2.8 * Math.sin(zz * (0.018 * k)) +
    p.amp * 1.3 * Math.sin(zz * (0.047 * k) + 1.3) +
    p.amp * 0.6 * Math.sin(zz * (0.11 * k) + 0.4) +
    profileAt(z, (key) => key.shift)
  );
}

/** Kıyıdan denize doğru bu şerit sabit deniz dekoruna (iskele, kayık) ayrılmıştır; canlı gemi girmez. */
export const SEA_DECOR_REACH = 3.8;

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
export function coastHeight(x: number, z: number, p: TerrainProfile = activeProfile): number {
  const d = landDist(x, z, p); // karaya doğru pozitif
  if (d < 0) return Math.max(-3, d * 0.35) - 0.4;
  const beach = Math.min(1, d / 2.5);
  const hills = fbm(x * 0.09, z * 0.09) * 6 * smooth(Math.min(1, Math.max(0, (d - 2) / 10)));
  // düşman üssü: beton alan düz (tepeler kenara doğru yumuşakça iner)
  const flat = bases.length ? baseWeight(x, z) : 0;
  return beach * 0.35 + hills * (1 - flat) + BASE_FLAT_Y * flat * beach;
}
