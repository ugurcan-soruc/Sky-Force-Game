/**
 * Biyom geometrisi: render ve simülasyon aynı fonksiyonu kullanır
 * (ör. hücumbot yalnızca denizde doğar, arazi yalnızca karada yükselir).
 */

import type { CoastTheme } from '../types';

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

export function terrainProfile(): TerrainProfile {
  return activeProfile;
}

export function sameTerrainProfile(a: TerrainProfile, b: TerrainProfile): boolean {
  return a.offset === b.offset && a.amp === b.amp && a.freq === b.freq && a.phase === b.phase;
}

/** Kıyı çizgisi: bu x değerinin solu deniz, sağı kara. `p` verilmezse etkin profil. */
export function coastX(z: number, p: TerrainProfile = activeProfile): number {
  const k = p.freq;
  const zz = z + p.phase;
  return (
    1.5 +
    p.offset +
    p.amp * 2.8 * Math.sin(zz * (0.018 * k)) +
    p.amp * 1.3 * Math.sin(zz * (0.047 * k) + 1.3) +
    p.amp * 0.6 * Math.sin(zz * (0.11 * k) + 0.4)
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
  const d = x - coastX(z, p); // karaya doğru pozitif
  if (d < 0) return Math.max(-3, d * 0.35) - 0.4;
  const beach = Math.min(1, d / 2.5);
  const hills = fbm(x * 0.09, z * 0.09) * 6 * smooth(Math.min(1, Math.max(0, (d - 2) / 10)));
  return beach * 0.35 + hills;
}
