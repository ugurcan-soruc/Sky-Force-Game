/**
 * Biyom geometrisi: render ve simülasyon aynı fonksiyonu kullanır
 * (ör. hücumbot yalnızca denizde doğar, arazi yalnızca karada yükselir).
 */

import type { CoastTheme, FloraKind, MapTerrain, TerrainFeatureKind, TerrainPropKind } from '../types';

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
let clearings: { z0: number; z1: number }[] = [];
/** Arazi öğesi (dünya z'si): nehir, tuz gölü, pist, demiryolu, tarla... (bkz. `TerrainFeature`) */
export interface Feature {
  kind: TerrainFeatureKind;
  x: number;
  w: number;
  z0: number;
  z1: number;
  amp: number;
  ph: number;
  /** haritanın başladığı dünya z'si: kıvrım harita başına göre hesaplanır (her oyunda aynı biçim) */
  oz: number;
  /** görünüm çeşidi (yalnız render; bkz. `TerrainFeature.style`) */
  style: number;
}
let features: Feature[] = [];
/** Görünüm dekoru (dünya z'si; yalnız render okur, sim'e girmez). Bkz. `TerrainProp`. */
export interface Prop {
  kind: TerrainPropKind;
  x: number;
  z: number;
  rot: number;
}
let props: Prop[] = [];
/** otoyol, tünel sırtı ve maden ağzı altındaki düz şeritler (art arda parçalar birleşik): yol parçaları aynı yükseklikte oturur, ek yerinde basamak kalmaz */
let roads: { x: number; hw: number; z0: number; z1: number }[] = [];
const ROAD_KINDS: ReadonlySet<TerrainPropKind> = new Set<TerrainPropKind>(['viaduct', 'road_cut', 'tunnel_portal', 'tunnel_ridge', 'tunnel_ridge_end', 'mine_adit']);
const ROAD_Y = 0.45;
const ROAD_EDGE = 9;
let flora: FloraKind | null = null;
let version = 0;

/** Harita arazisini kurar (`origin`: haritanın başladığı dünya z'si). `null` → varsayılan sahil. */
export function setTerrain(t: MapTerrain | null | undefined, origin = 0): void {
  keys = (t?.coast ?? []).map((k) => ({ z: origin + k.at, shift: k.shift, town: k.town ?? 0 })).sort((a, b) => a.z - b.z);
  islands = (t?.islands ?? []).map((i) => ({ x: i.x, z: origin + i.at, r: i.r }));
  bases = (t?.bases ?? []).map((b) => ({ x: b.x, w: b.w, z0: origin + b.at, z1: origin + b.at + b.l, side: b.side ?? -1, hangars: b.hangars ?? 99 }));
  clearings = (t?.clearings ?? []).map((c) => ({ z0: origin + c.at, z1: origin + c.at + c.l }));
  features = (t?.features ?? []).map((f) => ({ kind: f.kind, x: f.x, w: f.w, z0: origin + f.at, z1: origin + f.at + f.l, amp: f.amp ?? 0, ph: f.ph ?? 0, oz: origin, style: f.style ?? 0 }));
  props = (t?.props ?? []).map((p) => ({ kind: p.kind, x: p.x, z: origin + p.at, rot: p.rot ?? 0 }));
  roads = [];
  for (const p of props.filter((q) => ROAD_KINDS.has(q.kind)).sort((a, b) => a.z - b.z)) {
    const [hw, hl] = PROP_HALF[p.kind]!;
    const r = roads.find((q) => q.x === p.x && p.z - hl < q.z1 + ROAD_EDGE);
    if (r) {
      r.z1 = Math.max(r.z1, p.z + hl);
      r.hw = Math.max(r.hw, hw);
    } else roads.push({ x: p.x, hw, z0: p.z - hl, z1: p.z + hl });
  }
  flora = t?.flora ?? null;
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
export function terrainFeatures(): readonly Feature[] {
  return features;
}
export function terrainProps(): readonly Prop[] {
  return props;
}
/** haritanın İç Anadolu bitki örtüsü (null: Akdeniz örtüsü) */
export function terrainFlora(): FloraKind | null {
  return flora;
}

/** Kıvrımlı öğelerin (nehir, demiryolu) iki dalga frekansı; zemin shader'ı aynı değerleri kullanır */
export const FEAT_K1 = 0.031;
export const FEAT_K2 = 0.087;
/** ikinci dalganın faz çarpanı ve genliği (birinci dalganın genliğine oranla) */
export const FEAT_PH2 = 2.1;
export const FEAT_A2 = 0.35;

/** Uzun nehirler başta ve sonda görünür alanın dışına kıvrılır (kenardan girip kenardan çıkar, ortada birden başlamaz) */
export const RIVER_BEND_MIN = 200;
/** kıvrımın uzunluğu ve uçtaki yanal kayma (dünya birimi) */
export const RIVER_BEND_L = 55;
export const RIVER_BEND_D = 26;

/** Nehrin ucuna yakınlığa göre yanal kayma; yön nehrin durduğu yana (x ≥ 0 sağ) */
export function riverBend(f: Feature, z: number): number {
  if (f.kind !== 'river' || f.style === 3 || f.z1 - f.z0 < RIVER_BEND_MIN) return 0;
  const sm = (t: number) => {
    const u = Math.min(Math.max(t, 0), 1);
    return u * u * (3 - 2 * u);
  };
  const e0 = 1 - sm((z - f.z0) / RIVER_BEND_L);
  const e1 = 1 - sm((f.z1 - z) / RIVER_BEND_L);
  return (f.x >= 0 ? 1 : -1) * RIVER_BEND_D * (e0 * e0 + e1 * e1);
}

/** Kıvrımlı öğenin z'deki orta çizgisi */
export function featureCenterX(f: Feature, z: number): number {
  const y = z - f.oz;
  return f.x + f.amp * (Math.sin(y * FEAT_K1 + f.ph) + FEAT_A2 * Math.sin(y * FEAT_K2 + f.ph * FEAT_PH2)) + riverBend(f, z);
}

/** Kıvrımlı öğe mi (orta çizgisi z ile salınan şerit) */
export function featureIsBand(kind: TerrainFeatureKind): boolean {
  return kind === 'river' || kind === 'rail';
}

/**
 * Öğeye işaretli mesafe: içinde −, dışında + (yaklaşık dünya birimi). Zemin shader'ı (groundShader `featDist`) aynı formülü kullanır.
 */
export function featureDist(f: Feature, x: number, z: number): number {
  const zOut = Math.max(f.z0 - z, z - f.z1);
  if (f.kind === 'river' && f.style === 3) return riverTaperDist(f, x, z);
  if (featureIsBand(f.kind)) return Math.max(Math.abs(x - featureCenterX(f, z)) - f.w / 2, zOut);
  if (f.kind === 'salt') {
    const rx = f.w / 2;
    const rz = (f.z1 - f.z0) / 2;
    const dx = (x - f.x) / rx;
    const dz = (z - (f.z0 + rz)) / rz;
    const a = Math.atan2(dz, dx);
    const wob = 0.07 * Math.sin(a * 3 + f.ph) + 0.04 * Math.sin(a * 7 + f.ph * 2);
    return (Math.hypot(dx, dz) - 1 - wob) * Math.min(rx, rz);
  }
  if (f.kind === 'pivot' || f.kind === 'sinkhole') return Math.hypot(x - f.x, z - (f.z0 + f.z1) / 2) - f.w / 2;
  return Math.max(Math.abs(x - f.x) - f.w / 2, zOut);
}

/** (x, z) bir orman açıklığında mı (kenar gürültüyle dalgalı: düz çizgi görünmez) */
export function inClearing(x: number, z: number): boolean {
  if (!clearings.length) return false;
  const e = fbm(x * 0.21 + 11, z * 0.21 + 5) * 3;
  return Math.abs(x) < 10.5 + e && clearings.some((c) => z > c.z0 - e && z < c.z1 + e);
}

/** (x, z) bir arazi öğesinin içinde mi (`pad`: dışa doğru pay); öğe ya da null */
export function featureAt(x: number, z: number, pad = 0): Feature | null {
  for (const f of features) {
    if (z < f.z0 - pad - 4 || z > f.z1 + pad + 4) continue;
    if (featureDist(f, x, z) < pad) return f;
  }
  return null;
}

/** (x, z)'nin `kind` türündeki en yakın öğeye işaretli mesafesi (öğe yoksa Infinity) */
export function featureKindDist(kind: TerrainFeatureKind, x: number, z: number): number {
  let d = Infinity;
  for (const f of features) if (f.kind === kind) d = Math.min(d, featureDist(f, x, z));
  return d;
}

/** Kara birimleri bu öğelerin içinde doğmaz (nehir suyu, kervansaray avlusu, obruk) */
export function featureBlocksGround(x: number, z: number, r: number, structure = false): boolean {
  for (const f of features) {
    // tuz (Tuz Gölü kabuğu ve kuru adaları) sağlam zemindir: her şey üstünde durur
    if (f.kind === 'salt') continue;
    // sabit yapı (uçaksavar, sığınak, radar, depo...) hiçbir öğenin üstüne kurulmaz; araç yalnız nehirden, kervansaraydan ve obruktan geçemez
    if (!structure && f.kind !== 'river' && f.kind !== 'caravanserai' && f.kind !== 'sinkhole') continue;
    if (z < f.z0 - r - 4 || z > f.z1 + r + 4) continue;
    if (featureDist(f, x, z) < r + 0.6) return true;
  }
  return propBlocks(x, z, r + 0.3);
}

/**
 * Karadeniz yapılarının taban dikdörtgeni [yarı en (x), yarı boy (z)] (birim; models.ts DECOR_FIT ölçüsünde, rot 0 ya da π).
 * Yalnız burada geçen görünüm dekoru engeldir: ağaç, ev ve kara birimi üstüne gelmez (eski türler yalnız görünüm).
 */
const PROP_HALF: Partial<Record<TerrainPropKind, readonly [number, number]>> = {
  yayla_house: [1.7, 1.4],
  serender: [1.1, 1.2],
  monastery: [6.5, 3],
  dam_wall: [9, 2.7],
  cable_pylon: [0.9, 0.9],
  mine_tower: [3.6, 4],
  tea_factory: [4, 3.1],
  mine_adit: [7, 5.3],
  coal_cart: [0.6, 3.3],
  coal_pier: [6, 2.3],
  tea_hill: [6.5, 5.6],
  tea_harvest: [2.2, 1.7],
  tea_cableway: [4.5, 0.9],
  tunnel_portal: [7, 4.6],
  viaduct: [3.4, 6],
  hazel_harvest: [3, 2.4],
  twin_mosque: [3.3, 2.8],
  lake_pier: [2.8, 1.2],
  aqueduct: [6.5, 2.6],
  log_pile: [2, 1.8],
  fire_tower: [2, 1.3],
  switchyard: [3.5, 2.8],
  // etek zemine saydamlaşarak karışır: ağaçlar dış kenarına kadar sokulabilir
  tunnel_ridge: [7.2, 6],
  tunnel_ridge_end: [6.8, 4.5],
  road_cut: [7.8, 6],
  dam_rockfill: [10, 5.2],
  dam_arch: [11, 4],
  cable_wreck: [5, 2.6],
  yayla_herd: [2.8, 1.9],
};
/** (x, z) çevresindeki r yarıçaplı daire bir yapının tabanına değiyor mu */
export function propBlocks(x: number, z: number, r: number): boolean {
  for (const p of props) {
    const h = PROP_HALF[p.kind];
    if (!h) continue;
    const dx = Math.max(0, Math.abs(x - p.x) - h[0]);
    const dz = Math.max(0, Math.abs(z - p.z) - h[1]);
    if (dx * dx + dz * dz < r * r) return true;
  }
  return false;
}

/** öğenin düzleştirme hedefi: [hedef yükseklik, kenar bandı genişliği, ağırlık] (null = düzleştirmez) */
function featureFlat(kind: TerrainFeatureKind): [number, number, number] | null {
  switch (kind) {
    case 'river':
      return [-0.1, 3.5, 1];
    case 'salt':
      return [0.2, 6, 1];
    case 'runway':
      return [0.25, 3, 1];
    case 'rail':
      return [0.4, 2.5, 1];
    case 'field':
      return [0.45, 4, 0.75];
    case 'saltpans':
      return [0.15, 3, 1];
    case 'caravanserai':
      return [0.3, 3, 1];
    case 'pivot':
      return [0.4, 4, 0.8];
    case 'sinkhole':
      return [-1.6, 1.2, 1];
    default:
      return null;
  }
}

/**
 * Çeşitli nehrin (style > 0) z'deki yarı genişliği: uçlardan min(2,5·w, boy·0,3) içeride sıfırdan tam genişliğe yumuşakça açılır
 * (geniş yatak dar nehre düz kesik yerine sivrilerek bağlanır). Göl (style 3) yuvarlak uçludur, kıyısı koylar ve burunlarla girintilidir;
 * geniş gölde (w 14 → 22) koylar derinleşir.
 * Zemin shader'ı (`riverHW`) aynı formülü kullanır.
 */
function riverTaperHalfW(f: Feature, z: number): number {
  if (f.style === 3) {
    const s = z - f.z0;
    const t = 1 - Math.min(Math.max(Math.min(s, f.z1 - z) / Math.min(f.w * 0.9, (f.z1 - f.z0) * 0.35), 0), 1);
    const bay = 0.06 + 0.16 * Math.min(Math.max((f.w - 14) / 8, 0), 1);
    return (f.w / 2) * Math.sqrt(1 - t * t) * (1 - bay * (1 + 0.7 * Math.sin(s * 0.058 + 1) + 0.3 * Math.sin(s * 0.137)));
  }
  return (f.w / 2) * smooth(Math.min(z - f.z0, f.z1 - z) / Math.min(f.w * 2.5, (f.z1 - f.z0) * 0.3));
}
/** çeşitli nehrin yükseklik için işaretli mesafesi: daralan yatak, uçlarda yuvarlak (shader `featDist` ile aynı) */
function riverTaperDist(f: Feature, x: number, z: number): number {
  const dx = Math.abs(x - featureCenterX(f, z));
  const out = Math.max(f.z0 - z, z - f.z1);
  return out > 0 ? Math.hypot(dx, out) : dx - riverTaperHalfW(f, z);
}

/** Öğelerin yüksekliğe etkisi: düzleşmiş yükseklik (öğe yoksa `h` aynen) */
function applyFeatures(x: number, z: number, h: number): number {
  for (const f of features) {
    const fl = featureFlat(f.kind);
    if (!fl) continue;
    const [y, edge, k] = fl;
    if (z < f.z0 - edge - 4 || z > f.z1 + edge + 4) continue;
    // Kızılırmak (çeşitli nehir): yatak uçlara doğru incelir, uç yuvarlak; üst üste binen yatak derin olanı sığlaştırmaz
    const styled = f.kind === 'river' && f.style > 0;
    const d = styled ? riverTaperDist(f, x, z) : featureDist(f, x, z);
    if (d > edge) continue;
    let target = y;
    // nehir yatağı: ortada derin, kıyıya doğru sığ (zemin gölgelemesi kıyıyı çıkarır)
    if (f.kind === 'river' && d < 0) target = y - 0.35 * smooth(-d / (styled ? riverTaperHalfW(f, z) : f.w / 2));
    if (styled) target = Math.min(target, h);
    const wgt = (d <= 0 ? 1 : 1 - smooth(d / edge)) * k;
    h = h + (target - h) * wgt;
  }
  return h;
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
  let h = beach * 0.35 + hills * (1 - flat) + BASE_FLAT_Y * flat * beach;
  for (const r of roads) {
    const dx = Math.max(0, Math.abs(x - r.x) - r.hw);
    const dz = Math.max(0, r.z0 - z, z - r.z1);
    if (dx < ROAD_EDGE && dz < ROAD_EDGE) h += (ROAD_Y * beach - h) * (1 - smooth(Math.min(1, Math.hypot(dx, dz) / ROAD_EDGE)));
  }
  return features.length ? applyFeatures(x, z, h) : h;
}
