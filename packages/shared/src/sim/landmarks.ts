import { coastHeight, coastX, FEAT_A2, fbm, featureBlocksGround, featureDist, featureKindDist, inClearing, landDist, propBlocks, terrainBases, terrainFeatures, terrainFlora, terrainProps, type BaseArea, type Feature } from './terrain';
import { DECOR_EDGE_MARGIN, fieldTypeAt, orchardPoints, pathCircles } from './layout';
import { BEACH_W, DECOR_BIG_SCALE, DECOR_CHUNK_L, DECOR_X_MAX, DECOR_X_MIN, houseSpots, isVillageAt, villageField } from './village';
import { Rng } from '../rng';
import type { Biome, FloraKind, ForestFloraKind } from '../types';

/**
 * Karadaki katı yapılar (ev, kubbeli ev, cami, kule, kayalık/uçurum): konum + ayak izi daireleri.
 * TEK DOĞRULUK KAYNAĞI: render (istemci terrain.ts) dekoru bu listeden yerleştirir, sim kara birimlerinin
 * (tank, uçaksavar, sığınak...) doğum ve yürüyüş engelini aynı listeden alır. Çalı ve küçük kaya katı sayılmaz.
 * AĞAÇLAR da aynı yerden gelir (`Tree`, `chunkLayout().trees`): kara birimleri için taç dairesi engeldir; haritadaki
 * kara birimi güzergâhları ve mevzileri "açıklık" (`Clearing`, bkz. clearings.ts) ile ağaçsız bırakılır.
 * Deterministik: dekor parçası indeksi, harita teması (köy/ağaç/kaya yoğunluğu), açıklıklar ve arazi.
 */

export type LandmarkKind =
  | 'house'
  | 'houseDome'
  | 'mosque'
  | 'tower'
  | 'cliff'
  | 'wreck'
  | 'hangar'
  | 'chimney'
  | 'caravanserai'
  // üs çevresi (dekor_cevre.py): bölgeye göre yıkık bina ve düşman karakolu
  | 'ruinCoast'
  | 'ruinIslands'
  | 'ruinSteppe'
  | 'ruinForest'
  | 'outpostCoast'
  | 'outpostIslands'
  | 'outpostSteppe'
  | 'outpostForest';

/** bölge → üs çevresinin yıkık bina / karakol türü (yoksa kıyınınki) */
export const BASE_RING: Readonly<Record<string, { ruin: LandmarkKind; outpost: LandmarkKind }>> = {
  coast: { ruin: 'ruinCoast', outpost: 'outpostCoast' },
  islands: { ruin: 'ruinIslands', outpost: 'outpostIslands' },
  steppe: { ruin: 'ruinSteppe', outpost: 'outpostSteppe' },
  forest: { ruin: 'ruinForest', outpost: 'outpostForest' },
};
/** yıkık bina (5 × ~4) ve karakol (4,5 × 4,5) yarı köşegeni */
const RING_FOOT = 3.1;

/** Yerleşim çarpanları (harita teması `decor.village` ve `decor.rocks`; varsayılan 1). */
export interface LandmarkTheme {
  village: number;
  rocks: number;
  /** ağaç yoğunluğu (`decor.trees`; varsayılan 1, 0 = ağaç yok) */
  trees?: number;
  /** iğne yapraklı payı (`decor.conifer`; verilirse palmiye yok, servi bu oranda) */
  conifer?: number;
  /** harita bölgesi: üs çevresindeki yıkık bina / karakol türünü seçer (yoksa kıyı) */
  biome?: Biome;
  /** ağaçsız bırakılan alanlar (kara birimi güzergâhı, mevzi, onarım bölgesi; bkz. clearings.ts) */
  clearings?: readonly Clearing[];
}

/** Ağaçsız alan: eksen hizalı dikdörtgen (şerit) ya da daire. Ağaç tacı dairesi bunlara değemez. */
export type Clearing =
  | { shape: 'rect'; x0: number; x1: number; z0: number; z1: number }
  | { shape: 'disc'; x: number; z: number; r: number };

/** (x, z) merkezli r yarıçaplı daire açıklığa değiyor mu */
export function clearingHit(c: Clearing, x: number, z: number, r: number): boolean {
  if (c.shape === 'disc') return (c.x - x) ** 2 + (c.z - z) ** 2 < (c.r + r) ** 2;
  const dx = x < c.x0 ? c.x0 - x : x > c.x1 ? x - c.x1 : 0;
  const dz = z < c.z0 ? c.z0 - z : z > c.z1 ? z - c.z1 : 0;
  return dx * dx + dz * dz < r * r;
}

export interface Landmark {
  kind: LandmarkKind;
  /** modelin konumu (render yerleşimi) */
  x: number;
  y: number;
  z: number;
  rotY: number;
  /** model ölçeği (büyük türlerde render ayrıca bigScale ile çarpar) */
  s: number;
  /** engel dairesi: merkez (cx, cz) ve ayak izi yarıçapı r (dünya birimi; 0 = katı değil) */
  cx: number;
  cz: number;
  r: number;
}

/** değirmen/kule zarı eşiği (eskiden 0,75): seyrek yerleşim için ~%55 az kule */
const TOWER_ROLL = 0.4;

/** boyu bigScale ile büyüyen türler (render `BIG_KINDS` ile aynı) */
const BIG: ReadonlySet<LandmarkKind> = new Set<LandmarkKind>(['house', 'houseDome', 'mosque', 'tower']);

/**
 * Yerleşim çakışma yarıçapı: modelin yataydaki yarı genişliği (ölçek 1, pişmiş boyut). Eski `footprint[kind]`
 * (modelden ölçülen yarı genişlik) ile aynı; ağaçların yapılardan kaçınması bunu kullanır.
 */
export const PLACE_FOOT: Readonly<Record<LandmarkKind, number>> = {
  house: 1.2,
  houseDome: 1.05,
  mosque: 2.1,
  tower: 1.31,
  cliff: 1.8,
  wreck: 0.75,
  hangar: 4.2,
  // peri bacası (dekor_peri.py): taban çapı ~2,4
  chimney: 1.2,
  // kervansaray 14 × 20 avlulu yapı: yarı boy
  caravanserai: 10,
  ruinCoast: 2.6,
  ruinIslands: 2.6,
  ruinSteppe: 2.6,
  ruinForest: 2.6,
  outpostCoast: 2.4,
  outpostIslands: 2.4,
  outpostSteppe: 2.4,
  outpostForest: 2.4,
};

/**
 * Katı ayak izi yarıçapı (ölçek 1): modelin dönmüş hâlde yatayda kapladığı en uzak köşe (yarı köşegen).
 * Modeller `models.ts DECOR_FIT` boyutuna ölçeklenmiş GLB sınır kutularından ölçüldü (en büyük varyant):
 *  ev 2,4 × ≤2,07 → 1,59; kubbeli ev ≤2,1 × 2,1 → 1,5; cami 3,43 × 4,2 → 2,73;
 *  kule ≤2,63 × 2,57 → 1,75; kayalık 3,6 × 2,25 → 2,12.
 * Evler kutu olduğundan ve rotY (45° civarı) köşeyi kameraya çevirdiğinden en uzak köşe esas alınır.
 */
export const SOLID_FOOT: Readonly<Record<LandmarkKind, number>> = {
  house: 1.6,
  houseDome: 1.5,
  mosque: 2.75,
  tower: 1.75,
  cliff: 2.15,
  // batık kıyıda/suda; kara birimi zaten kıyıdan uzak durur
  wreck: 0,
  // üs hangarı 5 × 7 (render `buildDecorBase('hangar')`): yarı köşegen
  hangar: 4.3,
  chimney: 1.25,
  // LANDMARK_MAX_R'den büyük: engel dairesi yerine arazi öğesi engeli (featureBlocksGround) kullanılır
  caravanserai: 0,
  ruinCoast: RING_FOOT,
  ruinIslands: RING_FOOT,
  ruinSteppe: RING_FOOT,
  ruinForest: RING_FOOT,
  outpostCoast: RING_FOOT,
  outpostIslands: RING_FOOT,
  outpostSteppe: RING_FOOT,
  outpostForest: RING_FOOT,
};

/**
 * Cephe eğimi payı: render evlerin çatısını kameradan uzağa (+z) kaydırır (yükseklik başına 0,45).
 * Çatının kapladığı alan yere göre +z'ye taşar; engel dairesi merkezi bu kadar (× ölçek) +z'ye kayar ve aynı kadar büyür
 * (tabanın dairesi hâlâ içindedir).
 */
export const FACADE_PAD: Readonly<Partial<Record<LandmarkKind, number>>> = { house: 0.25, houseDome: 0.25 };

/** Akdeniz (Kıyı, Takımada) ve İç Anadolu (Bozkır, `terrain.flora`) ağaçları; iki küme karışmaz */
export type TreeKind = 'olive' | 'cypress' | 'palm' | SteppeTreeKind | ForestTreeKind;
export type SteppeTreeKind = 'poplar' | 'willow' | 'oleaster' | 'oak' | 'juniper' | 'fruitTree';
/** Karadeniz: doğu ladini, kayın, kızılağaç, fındık ocağı */
export type ForestTreeKind = 'spruce' | 'beech' | 'alder' | 'hazel';

/**
 * Ağaç yerleşim ayak izi (ölçek 1): modelin yataydaki yarı genişliği. Render'ın eski `footprint[kind]` ölçümüyle aynı
 * (pişmiş model köşelerinin en büyük |x|, |z|; varyantların en büyüğü). Ağaçlar arası aralık bunun 0,55 katıdır
 * (tepeler birbirine biraz girer: orman dokusu).
 */
export const TREE_PLACE_FOOT: Readonly<Record<TreeKind, number>> = {
  olive: 1.78,
  cypress: 0.65,
  palm: 1.06,
  // İç Anadolu ağaçları render'da bigScale almaz: yarı genişlik = taç yarıçapı
  poplar: 0.7,
  willow: 1.3,
  oleaster: 0.8,
  oak: 0.9,
  juniper: 0.6,
  fruitTree: 0.75,
  spruce: 0.8,
  beech: 1.15,
  alder: 0.8,
  hazel: 0.8,
};
/**
 * Taç yarıçapı (ölçek 1): tepeden görünen yaprak dairesi. `apps/client/public/models/decor/{olive,cypress,palm}_*.glb`
 * köşelerinden ölçüldü; modeller `models.ts DECOR_FIT` yüksekliğine (olive 2,9; cypress 3,6; palm 3,2) ölçeklenip
 * bbox merkezine oturtulur. Taç = gövde eksenin üstündeki köşelerin (yüksekliğin %30'u üstü) merkezden yatay
 * uzaklığının %98'i (uçtaki tek tük dal hariç); varyantların en büyüğü:
 * olive 1,39 / 1,45 / 1,61; cypress 0,65 / 0,42; palm 1,06 / 1,00. poplar GLB sınır kutusundan (4,2 boyda ≤ 0,69);
 * willow 1,30; oleaster 0,80; oak 0,90; juniper 0,60; fruitTree 0,75 (bunların taç yüksekliği: taç tabanı ile tepenin ortası).
 */
export const TREE_CROWN: Readonly<Record<TreeKind, number>> = { olive: 1.65, cypress: 0.66, palm: 1.08, poplar: 0.7, willow: 1.3, oleaster: 0.8, oak: 0.9, juniper: 0.6, fruitTree: 0.75, spruce: 0.8, beech: 1.15, alder: 0.8, hazel: 0.8 };
/** taç yaprağının ağırlık merkezi yüksekliği (ölçek 1; aynı ölçüm: yüksekliğin %30'u üstü köşelerin ortalaması) */
export const TREE_CROWN_H: Readonly<Record<TreeKind, number>> = { olive: 2.2, cypress: 2.3, palm: 2.3, poplar: 2.6, willow: 2, oleaster: 1.73, oak: 1.71, juniper: 1, fruitTree: 1.3, spruce: 1.9, beech: 2, alder: 1.8, hazel: 1 };
/** gövde tabanı yarıçapı (ölçek 1): taban noktası da engel dairesinin içinde kalsın */
export const TREE_TRUNK = 0.25;
/**
 * Pişirme eğikliği (render terrain.ts BAKE_LEAN ile aynı sayı; render bunu buradan alır): h yüksekliğindeki nokta zemin
 * dokusunda h × TREE_LEAN kadar +z'ye kayar. Taç tabanın değil, +z'ye kaymış yerde görünür; engel dairesi de oraya oturur.
 */
export const GROUND_BAKE_LEAN = 0.55;
/** ağaç engel yarıçapının üst sınırı (olive × en büyük ölçek 1,2 + kayma payı; sorgu menzili için) */
export const TREE_MAX_R = 3;

export interface Tree {
  kind: TreeKind;
  /** modelin konumu (render yerleşimi) */
  x: number;
  y: number;
  z: number;
  rotY: number;
  s: number;
  /** engel dairesi: taç merkezi (cx, cz; eğiklik payıyla +z'ye kaymış) ve yarıçap r (taç + gövde tabanını sarar) */
  cx: number;
  cz: number;
  r: number;
}

/** ağacın engel dairesi: taç dairesi (+z'ye eğiklik kadar kaymış) ve gövde tabanını saran en küçük daire */
export function treeCircle(kind: TreeKind, x: number, z: number, s: number): { cx: number; cz: number; r: number } {
  const lean = GROUND_BAKE_LEAN * TREE_CROWN_H[kind] * s;
  const rc = TREE_CROWN[kind] * s;
  const r0 = TREE_TRUNK * s;
  // taç tabanı içeriyorsa taç dairesi; değilse (ince uzun servi) iki dairenin en küçük çevre çemberi
  if (rc >= lean + r0) return { cx: x, cz: z + lean, r: rc };
  return { cx: x, cz: z + (lean + rc - r0) / 2, r: (lean + rc + r0) / 2 };
}

/** öbek alanı 0..1: gürültü `lo`nun altında 0 (açık bozkır), 0,1 üstünde 1 */
function groveAt(x: number, z: number, lo: number): number {
  return Math.min(1, Math.max(0, (fbm(x * 0.07 + 41, z * 0.07 + 19) - lo) / 0.1));
}

/**
 * İç Anadolu örtüsünde (x, z) hücresinin ağaç türü ve olasılığı (`decor.trees` ile çarpılır). Ağaçlar öbek öbek; öbeklerin
 * arası açık bozkır. `h`: zemin yüksekliği, `u`: 0..1 tür zarı.
 */
function floraTree(flora: FloraKind, x: number, z: number, h: number, u: number): [SteppeTreeKind | ForestTreeKind, number] {
  switch (flora) {
    case 'blacksea':
    case 'hazelnut':
    case 'tea':
    case 'yayla':
    case 'gorge':
      return forestTree(flora, x, z, h, u);
    default:
      return steppeTree(flora, x, z, h, u);
  }
}

/** Karadeniz örtüsü: dere boyunda kızılağaç, yüksekte ladin; bahçe ve yaylada açıklıklar kalır */
function forestTree(flora: ForestFloraKind, x: number, z: number, h: number, u: number): [ForestTreeKind, number] {
  if (featureKindDist('river', x, z) < 4.5) return ['alder', 0.25 + 0.6 * groveAt(x, z, 0.42)];
  const mix: ForestTreeKind = h > 2.8 || u < 0.6 ? 'spruce' : 'beech';
  switch (flora) {
    case 'hazelnut': {
      const g = groveAt(x, z, 0.42);
      return g > 0.2 ? ['hazel', 0.85] : [mix, 0.3];
    }
    case 'tea':
      return [mix, 0.06 + 0.6 * groveAt(x, z, 0.52)];
    case 'yayla':
      return ['spruce', 0.03 + 0.8 * groveAt(x, z, 0.5)];
    case 'gorge':
      return [mix, 0.08 + 0.55 * groveAt(x, z, 0.48)];
    default:
      return [mix, 0.3 + 0.55 * groveAt(x, z, 0.42)];
  }
}

function steppeTree(flora: FloraKind, x: number, z: number, h: number, u: number): [SteppeTreeKind, number] {
  if (flora === 'plain') return ['poplar', 0];
  if (flora === 'salt') return ['oleaster', 0.12 * groveAt(x, z, 0.55)];
  if (flora === 'river' && featureKindDist('river', x, z) < 6) return [u < 0.4 ? 'poplar' : u < 0.7 ? 'willow' : 'oleaster', 1.6 * groveAt(x, z, 0.42)];
  if (flora === 'caravan' && featureKindDist('caravanserai', x, z) < 9) return ['poplar', 0.6];
  // Kapadokya vadileri (alçak yer): bahçe öbekleri
  if (flora === 'vineyard' && h < 2) return ['fruitTree', 1.3 * groveAt(x, z, 0.5)];
  return [h > 3.4 || u < 0.35 ? 'juniper' : 'oak', 0.015 + groveAt(x, z, 0.64)];
}

/** koordinata bağlı, rng tüketmeyen 0..1 sayı (yerleşim ritmini bozmadan seyreltme için) */
function pointHash(x: number, z: number): number {
  const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

/** konuma bağlı, rng tüketmeyen seyreltme: noktaların ~2/3'ü kalır (küçük tekne / yıkık yapı sayısı üçte bir azaltıldı) */
export function keepTwoThirds(x: number, z: number): boolean {
  return pointHash(x + 0.37, z - 1.91) >= 1 / 3;
}

/** katı ayak izi yarıçapının üst sınırı (en büyük tür × en büyük ölçek × bigScale; sorgu menzili için) */
export const LANDMARK_MAX_R = 6;
/** bir parçanın nesneleri parça sınırının bu kadar dışına taşabilir (kayalık/batık z kayması, ev jitter'ı) */
export const LANDMARK_SPILL = 8;

/** kara birimi render ölçeği (renderer.ts baseScale): görünür gövde sim yarıçapının bu katı */
export const GROUND_RENDER_SCALE = 1.3;
/** kara biriminin yapılara karşı gövde yarıçapı (görünen gövde; sim çarpışma yarıçapı `radius` değil) */
export function groundBodyRadius(radius: number): number {
  return radius * GROUND_RENDER_SCALE;
}

/**
 * Kara birimi ile yapı arası ek boşluk: çizilen gövde daire değil dikdörtgen (tank paleti 2,5 × 1,9 + namlu, ×1,3);
 * köşeleri ve namlusu `groundBodyRadius` dairesinin ~0,36 dışına taşar. Yapının ayak izi + gövde + bu pay (0,36 + görsel tolerans).
 */
export const GROUND_STRUCT_PAD = 0.42;
/**
 * iki kara birimi arası ek boşluk (gövde yarıçapları toplamına eklenir). 0,3'tü; ENEMY_SCALE ile büyüyen gövde bu boşluğu kullanır:
 * merkez aralıkları eskisi gibi kalır, 1-1'de tanklar depoların yanında takılmaz, 1-8'de uçaksavara yer kalır.
 */
export const GROUND_PAIR_PAD = 0;
/**
 * Kıyı payı: gövde merkezi `landDist >= gövde yarıçapı + bu` olmalı. Render kara ağını `landDist < 2,2`
 * (terrain.ts COAST_SINK) için suyun altına gömer; kuru kara 2,2'de başlar, kalan 0,3 köpük/swash payı.
 */
export const GROUND_SHORE_PAD = 2.5;

/** iki kara birimi merkezi arası asgari uzaklık */
export function groundPairDist(ra: number, rb: number): number {
  return groundBodyRadius(ra) + groundBodyRadius(rb) + GROUND_PAIR_PAD;
}
/** kara biriminin kıyıdan (landDist) asgari uzaklığı */
export function groundShoreDist(radius: number): number {
  return groundBodyRadius(radius) + GROUND_SHORE_PAD;
}
/** kara biriminin yapı ayak izine karşı yarıçapı (gövde + dikdörtgen taşma payı) */
export function groundStructRadius(radius: number): number {
  return groundBodyRadius(radius) + GROUND_STRUCT_PAD;
}

/**
 * Yerleşim çakışma ızgarası: nesneler daire (x, z, r) olarak kaydedilir, yalnızca yakın hücrelere bakılır.
 */
export class Occupancy {
  private static readonly CELL = 4;
  private cells = new Map<number, number[]>();
  private maxR = 0;
  private key(cx: number, cz: number): number {
    return cx * 1_000_003 + cz;
  }
  free(x: number, z: number, r: number): boolean {
    const C = Occupancy.CELL;
    const reach = Math.ceil((r + this.maxR) / C);
    const cx0 = Math.floor(x / C);
    const cz0 = Math.floor(z / C);
    for (let cx = cx0 - reach; cx <= cx0 + reach; cx++) {
      for (let cz = cz0 - reach; cz <= cz0 + reach; cz++) {
        const list = this.cells.get(this.key(cx, cz));
        if (!list) continue;
        for (let i = 0; i < list.length; i += 3) {
          const rr = list[i + 2]! + r;
          if ((list[i]! - x) ** 2 + (list[i + 1]! - z) ** 2 < rr * rr) return false;
        }
      }
    }
    return true;
  }
  add(x: number, z: number, r: number): void {
    const k = this.key(Math.floor(x / Occupancy.CELL), Math.floor(z / Occupancy.CELL));
    const list = this.cells.get(k);
    if (list) list.push(x, z, r);
    else this.cells.set(k, [x, z, r]);
    this.maxR = Math.max(this.maxR, r);
  }
  /** boşsa kaydeder */
  claim(x: number, z: number, r: number): boolean {
    if (!this.free(x, z, r)) return false;
    this.add(x, z, r);
    return true;
  }
}

export interface ChunkLayout {
  /** yerleşim sırası (render bu sırayla çizer: önce büyük yapılar, sonra evler) */
  list: Landmark[];
  /** yol/patika/meydan, yapılar ve ağaçlar kayıtlı çakışma ızgarası (render çalı/kayayı bunun üstüne yerleştirir) */
  occ: Occupancy;
  /** ağaçlar (zeytinlik sıraları, sahil palmiyesi, orman); yapılardan SONRA yerleşir, açıklıklara girmez */
  trees: Tree[];
}

/** Üssün hangarları: `side` kenarı boyunca, girişten (alt kenar) 8 birim içeride başlayıp 11 birim arayla */
export function baseHangars(b: BaseArea): { x: number; z: number }[] {
  const out: { x: number; z: number }[] = [];
  const x = b.x + b.side * (b.w / 2 - 3.4);
  for (let z = b.z0 + 8; z < b.z1 - 5 && out.length < b.hangars; z += 11) out.push({ x, z });
  return out;
}

function makeLandmark(kind: LandmarkKind, x: number, y: number, z: number, rotY: number, s: number, S: number): Landmark {
  const u = s * (BIG.has(kind) ? S : 1);
  const pad = (FACADE_PAD[kind] ?? 0) * u;
  const base = SOLID_FOOT[kind] * u;
  return { kind, x, y, z, rotY, s, cx: x, cz: z + pad, r: base > 0 ? base + pad : 0 };
}

/**
 * `index`. dekor parçasının büyük yapıları ve köy evleri. Önce cami/kule/kayalık/batık (parça başına ~3 dilim),
 * sonra köy evleri; her biri yol, tarla parseli ve önceki yapılarla çakışmıyorsa listeye girer.
 * Sonuç parça başına bir kez hesaplanmalıdır (render `decorCache`, sim `LandmarkMap`).
 */
export function chunkLayout(index: number, mul: LandmarkTheme, S = DECOR_BIG_SCALE): ChunkLayout {
  const z0 = index * DECOR_CHUNK_L;
  const rad = (kind: LandmarkKind, s: number, k: number) => PLACE_FOOT[kind] * s * (BIG.has(kind) ? S : 1) * k;
  const occ = new Occupancy();
  const list: Landmark[] = [];
  const put = (kind: LandmarkKind, x: number, y: number, z: number, rotY: number, s: number) => {
    list.push(makeLandmark(kind, x, y, z, rotY, s, S));
  };
  // Yol, patika ve meydan (zeminde ile aynı geometri) yapılara ve ağaçlara kapalı
  for (const [cx, cz, cr] of pathCircles(z0 - DECOR_EDGE_MARGIN, z0 + DECOR_CHUNK_L + DECOR_EDGE_MARGIN)) occ.add(cx, cz, cr);
  // Düşman üsleri: alanın tamamı (duvar payıyla) başka yapıya ve ağaca kapalı; hangarlar üssün sol kenarında
  for (const b of terrainBases()) {
    if (b.z1 + 3 < z0 - DECOR_EDGE_MARGIN || b.z0 - 3 > z0 + DECOR_CHUNK_L + DECOR_EDGE_MARGIN) continue;
    for (let z = b.z0 - 1; z <= b.z1 + 1; z += 2) for (let x = b.x - b.w / 2 - 1; x <= b.x + b.w / 2 + 1; x += 2) occ.add(x, z, 1.6);
    for (const h of baseHangars(b)) {
      if (h.z < z0 || h.z >= z0 + DECOR_CHUNK_L) continue;
      put('hangar', h.x, coastHeight(h.x, h.z) - 0.02, h.z, 0, 1);
    }
  }

  // Arazi öğeleri (nehir, tuz gölü, pist, tarla...): içi ev ve ağaca kapalı; peri bacaları ve kervansaray burada konur
  for (const f of terrainFeatures()) {
    const lo = z0 - DECOR_EDGE_MARGIN;
    const hi = z0 + DECOR_CHUNK_L + DECOR_EDGE_MARGIN;
    if (f.z1 + 3 < lo || f.z0 - 3 > hi) continue;
    const reach = f.w / 2 + Math.abs(f.amp) * (1 + FEAT_A2) + 2;
    for (let z = Math.max(f.z0 - 2, lo); z <= Math.min(f.z1 + 2, hi); z += 2) {
      for (let x = f.x - reach; x <= f.x + reach; x += 2) if (featureDist(f, x, z) < 1.2) occ.add(x, z, 1.6);
    }
    if (f.kind === 'chimneys') placeChimneys(f, index, put);
    if (f.kind === 'caravanserai') {
      const cz = (f.z0 + f.z1) / 2;
      if (cz >= z0 && cz < z0 + DECOR_CHUNK_L) put('caravanserai', f.x, coastHeight(f.x, cz) - 0.05, cz, Math.PI, 1); // taç kapı oyuncuya bakar
    }
  }
  // Karadeniz yapıları (manastır, baraj, teleferik direği...): tabanı eve, ağaca ve çalıya kapalı
  if (terrainProps().length) {
    for (let z = z0 - DECOR_EDGE_MARGIN; z <= z0 + DECOR_CHUNK_L + DECOR_EDGE_MARGIN; z += 1.5) {
      for (let x = DECOR_X_MIN; x <= DECOR_X_MAX; x += 1.5) if (propBlocks(x, z, 0.8)) occ.add(x, z, 1.2);
    }
  }
  placeBaseRing(z0, mul, occ, put);

  // önce büyük yapılar: her köyde en fazla bir cami, arada bir kule/değirmen; kıyıda kayalık ve batık
  const rngBig = new Rng(4242 + index * 104729);
  for (let z = z0 + 4; z < z0 + DECOR_CHUNK_L; z += 12) {
    const jz = z + (rngBig.next() - 0.5) * 6;
    const cx = coastX(jz);
    const vx = cx + 6 + rngBig.next() * 9;
    const inVillage = villageField(vx, jz) > 0.5 && coastHeight(vx, jz) < 3;
    const roll = rngBig.next();
    if (inVillage && roll < 0.45 && occ.free(vx, jz, rad('mosque', 1, 0.8))) {
      put('mosque', vx, coastHeight(vx, jz) - 0.05, jz, Math.round(rngBig.next() * 4) * (Math.PI / 2), 1);
      occ.add(vx, jz, rad('mosque', 1, 0.8));
    } else if (roll < 0.75) {
      // değirmen/kule: köy kenarında veya tepede
      // rastgele akış korunsun diye tx/ts her durumda çekilir; yalnız zarın TOWER_ROLL altındaki kısmı kule koyar (seyrek yerleşim)
      const tx = cx + 4 + rngBig.next() * 22;
      const ts = 0.9 + rngBig.next() * 0.3;
      if (roll < TOWER_ROLL && occ.free(tx, jz, rad('tower', ts, 0.9))) {
        put('tower', tx, coastHeight(tx, jz) - 0.05, jz, rngBig.next() * 6.28, ts);
        occ.add(tx, jz, rad('tower', ts, 0.9));
      }
    }
    // kıyı kayalıkları (su kenarı ve kara içi tepeler)
    if (rngBig.next() < Math.min(0.95, 0.6 * mul.rocks)) {
      const kx = cx + 0.4 + rngBig.next() * 1.4;
      const ks = 0.8 + rngBig.next() * 0.6;
      if (occ.free(kx, jz + 3, rad('cliff', ks, 0.6))) {
        put('cliff', kx, coastHeight(kx, jz + 3) - 0.15, jz + 3, rngBig.next() * 6.28, ks);
        occ.add(kx, jz + 3, rad('cliff', ks, 0.6));
      }
    }
    // sarp kıyı (rocks > 1): kıyıda ikinci bir kayalık daha (varsayılanda rng tüketmez)
    if (mul.rocks > 1 && rngBig.next() < Math.min(0.9, (mul.rocks - 1) * 0.5)) {
      const kx = cx + 0.2 + rngBig.next() * 2;
      const kz = jz - 4 - rngBig.next() * 2;
      const ks = 0.7 + rngBig.next() * 0.6;
      if (occ.free(kx, kz, rad('cliff', ks, 0.6))) {
        put('cliff', kx, coastHeight(kx, kz) - 0.15, kz, rngBig.next() * 6.28, ks);
        occ.add(kx, kz, rad('cliff', ks, 0.6));
      }
    }
    if (rngBig.next() < Math.min(0.3, 0.12 * mul.rocks)) {
      const wx = cx + 1.1 + rngBig.next() * 0.8;
      if (occ.claim(wx, jz - 3, rad('wreck', 1, 0.7))) {
        const rot = rngBig.next() * 6.28;
        // kullanıcı: yıkık yapı çok; üçte biri konuma bağlı atlanır (rng tüketimi aynı: diğer yerleşim kaymaz, yer boş kalır)
        if (keepTwoThirds(wx, jz)) put('wreck', wx, coastHeight(wx, jz - 3) - 0.08, jz - 3, rot, 1);
      }
    }
  }

  // sonra köy evleri (ağaçlardan önce: evlerin yeri ağaçlara kaptırılmasın). Adaylar `houseSpots`;
  // tarla parseline ve yapılara çakışanlar atılır.
  for (const hp of houseSpots(index, mul.village, S)) {
    if (fieldTypeAt(hp.x, hp.z, 1.2)) continue;
    const kind: LandmarkKind = hp.dome ? 'houseDome' : 'house';
    // kayalık seyrek yarıçapla yerleşir (kenarı taşar): ev, kayalığın görünen gövdesine binmesin
    const hr = SOLID_FOOT[kind] * hp.s * S;
    if (list.some((l) => l.kind === 'cliff' && (l.x - hp.x) ** 2 + (l.z - hp.z) ** 2 < (l.r + hr) ** 2)) continue;
    // çakışma yarıçapı ev boyundan büyük: evlerin arasında sokak kalır
    if (!occ.claim(hp.x, hp.z, rad(kind, hp.s, 1.15))) continue;
    put(kind, hp.x, hp.h - 0.05, hp.z, hp.rotY, hp.s);
  }
  const trees = placeTrees(index, mul, occ);
  return { list, occ, trees };
}

/**
 * Peri bacası kümeleri: öğe alanında, bu parçanın z aralığında. Gürültü eşiğiyle kümelenir (aralarında açık vadi),
 * bacalar birbirine girmez; boy ve dönüş rastgele (parça indeksiyle deterministik).
 */
function placeChimneys(f: Feature, index: number, put: (kind: LandmarkKind, x: number, y: number, z: number, rotY: number, s: number) => void): void {
  const z0 = index * DECOR_CHUNK_L;
  const rng = new Rng(7331 + index * 6151);
  const own: [number, number, number][] = [];
  for (let z = z0 + 1; z < z0 + DECOR_CHUNK_L; z += 2.6) {
    for (let x = f.x - f.w / 2 + 1; x < f.x + f.w / 2 - 1; x += 2.6) {
      const jx = x + (rng.next() - 0.5) * 2.2;
      const jz = z + (rng.next() - 0.5) * 2.2;
      const s = 0.7 + rng.next() * 0.75;
      const rot = rng.next() * 6.28;
      const keep = rng.next();
      if (jz < f.z0 || jz > f.z1 || Math.abs(jx - f.x) > f.w / 2 - 1) continue;
      // kümeler: gürültü yüksekse sık, kenarda seyrek
      const cl = fbm(jx * 0.07 + 11, jz * 0.07 + 5);
      if (keep > (cl - 0.32) * 2.4) continue;
      const r = PLACE_FOOT.chimney * s;
      if (own.some(([ox, oz, or]) => (ox - jx) ** 2 + (oz - jz) ** 2 < (or + r) ** 2)) continue;
      own.push([jx, jz, r]);
      put('chimney', jx, coastHeight(jx, jz) - 0.1, jz, rot, s);
    }
  }
}

/**
 * Üs çevresi: duvarın dışında, girişin iki yanında ve arka köşelerde, yanlarda aralıklı yıkık binalar ve düşman
 * karakolları (bölgeye göre tür). Yerleşim sabit adaylardan seçilir; arazi öğesine, kıyıya, başka yapıya değen aday atlanır.
 * Aday parça sınırına göre değil kendi z'sine göre o parçaya düşer (komşu parçada iki kez konmaz).
 */
function placeBaseRing(z0: number, mul: LandmarkTheme, occ: Occupancy, put: (kind: LandmarkKind, x: number, y: number, z: number, rotY: number, s: number) => void): void {
  const ring = BASE_RING[mul.biome ?? 'coast'] ?? BASE_RING.coast!;
  for (const b of terrainBases()) {
    if (b.z1 + 12 < z0 || b.z0 - 12 > z0 + DECOR_CHUNK_L) continue;
    const xa = b.x - b.w / 2;
    const xb = b.x + b.w / 2;
    // üs alanı (duvar payıyla) yapılara kapalı: aday dairesi o kapalı şeride değmesin
    const gap = RING_FOOT + 2.9;
    const cand: [number, number, 'ruin' | 'outpost'][] = [
      // girişin iki yanı (alt kenar), arka köşeler
      [b.x - 6.5, b.z0 - gap, 'outpost'],
      [b.x + 6.5, b.z0 - gap, 'ruin'],
      [xa - 1, b.z1 + gap, 'ruin'],
      [xb + 1, b.z1 + gap, 'outpost'],
    ];
    // yanlar: duvar boyunca ~11 birimde bir, sırayla yıkık / karakol
    let k = 0;
    for (let z = b.z0 + 4; z < b.z1 - 2; z += 11) {
      cand.push([xa - gap, z, k % 2 ? 'outpost' : 'ruin']);
      cand.push([xb + gap, z + 5, k % 2 ? 'ruin' : 'outpost']);
      k++;
    }
    for (const [x, z, t] of cand) {
      if (z < z0 || z >= z0 + DECOR_CHUNK_L) continue;
      if (x < DECOR_X_MIN + RING_FOOT || x > DECOR_X_MAX - RING_FOOT) continue;
      if (landDist(x, z) < RING_FOOT + BEACH_W + 0.5) continue;
      if (featureBlocksGround(x, z, RING_FOOT, true)) continue;
      if (!occ.claim(x, z, RING_FOOT)) continue;
      const rot = ((Math.round(pointHash(x, z) * 4) % 4) * Math.PI) / 2;
      put(t === 'ruin' ? ring.ruin : ring.outpost, x, coastHeight(x, z) - 0.03, z, rot, 1);
    }
  }
}

/**
 * Parçanın ağaçları (yapılardan sonra, kalan boşluğa). Kurallar eski render yerleşimiyle aynı: zeytinlik parselinde sıra
 * sıra zeytin, kumsal şeridinde palmiye, kalan karada `fbm` yoğunluklu orman (servi / zeytin); köy, tarla, yol/patika/meydan
 * ve yapı ayak izinde ağaç yok. Ek kural: `mul.clearings` içindeki (kara birimi güzergâhı/mevzi/onarım bölgesi) ağaç yok.
 * Bozkır haritalarında (`terrain.flora`) zeytinlik/palmiye/orman kuralı yerine `steppeTree` geçer.
 * Tür seçimi burada (model yüklü mü bilinmez; render modeli olmayan türü yedeğe düşürür).
 */
function placeTrees(index: number, mul: LandmarkTheme, occ: Occupancy): Tree[] {
  const T = mul.trees ?? 1;
  const out: Tree[] = [];
  if (T <= 0) return out;
  const z0 = index * DECOR_CHUNK_L;
  const rng = new Rng(9001 + index * 7919);
  // bu parçaya değebilecek açıklıklar (ağaç dairesi kayması ve taşma payı)
  const clr = (mul.clearings ?? []).filter((c) => (c.shape === 'disc' ? c.z + c.r > z0 - 8 && c.z - c.r < z0 + DECOR_CHUNK_L + 8 : c.z1 > z0 - 8 && c.z0 < z0 + DECOR_CHUNK_L + 8));
  /** rotY, parça içi rastgele akışın payıdır: açıklık/çakışma yüzünden atılan ağaç komşuların rastgelesini kaydırmaz */
  const put = (kind: TreeKind, x: number, z: number, s: number, rotY: number): boolean => {
    const c = treeCircle(kind, x, z, s);
    for (const k of clr) if (clearingHit(k, c.cx, c.cz, c.r)) return false;
    // aralık: tepeler birbirine biraz girebilir (orman dokusu), gövdeler/evler/yollar çakışmaz
    if (!occ.claim(x, z, TREE_PLACE_FOOT[kind] * s * 0.55)) return false;
    out.push({ kind, x, y: coastHeight(x, z) - 0.05, z, rotY, s, ...c });
    return true;
  };
  const flora = terrainFlora();
  if (flora) {
    // Bozkır: hücre başına sabit sayıda rastgele; köy, tarla, yol, yapı ve öğe kuralları aşağıdakiyle aynı
    for (let z = z0; z < z0 + DECOR_CHUNK_L; z += 2.2) {
      for (let x = DECOR_X_MIN + 1; x < DECOR_X_MAX; x += 2.2) {
        const jx = x + (rng.next() - 0.5) * 1.9;
        const jz = z + (rng.next() - 0.5) * 1.9;
        const roll = rng.next();
        const u = rng.next();
        const s = 0.85 + rng.next() * 0.3;
        const rot = rng.next() * 6.28;
        const h = coastHeight(jx, jz);
        const [kind, p] = floraTree(flora, jx, jz, h, u);
        if (roll >= p * T || inClearing(jx, jz) || isVillageAt(jx, jz, undefined, undefined, h) || !occ.free(jx, jz, 0.5) || fieldTypeAt(jx, jz, 0.3)) continue;
        put(kind, jx, jz, s, rot);
      }
    }
    return out;
  }
  // zeytinlik parselleri: ağaçlar zemindeki gölge lekeleriyle aynı ızgarada, sıra sıra
  for (const [ox, oz] of orchardPoints(z0, z0 + DECOR_CHUNK_L)) {
    const ts = 0.8 + rng.next() * 0.3;
    const rot = rng.next() * 6.28;
    if (T < 1 && pointHash(ox, oz) >= T) continue;
    put('olive', ox, oz, ts, rot);
  }
  for (let z = z0; z < z0 + DECOR_CHUNK_L; z += 2.2) {
    for (let x = DECOR_X_MIN + 1; x < DECOR_X_MAX; x += 2.2) {
      // her hücre aynı sayıda rastgele tüketir (yerleşim koşullarından bağımsız)
      const jx = x + (rng.next() - 0.5) * 1.9;
      const jz = z + (rng.next() - 0.5) * 1.9;
      const rPalm = rng.next();
      const rForest = rng.next();
      const rCyp = rng.next();
      const rSize = rng.next();
      const rot = rng.next() * 6.28;
      const d = landDist(jx, jz);
      const h = coastHeight(jx, jz);
      const forest = fbm(jx * 0.08 + 3, jz * 0.08 + 7);
      // tarlalar ekin/nadas/sürülmüş toprak: ağaç yok; yol, patika, yapı ve kıyı da yok
      if (d <= BEACH_W + 0.2 || isVillageAt(jx, jz, undefined, d, h) || !occ.free(jx, jz, 0.5) || fieldTypeAt(jx, jz, 0.3)) continue;
      const con = mul.conifer;
      if (con === undefined && d < BEACH_W + 4 && rPalm < 0.16 * T) {
        put('palm', jx, jz, 0.8 + rSize * 0.4, rot);
      } else if (rForest < (0.2 + forest * forest * 0.8) * T) {
        // eski doğa paketinin çamları tepeden yıldız/çarpı gibi görünüyordu: servi (yüksekte çoğunlukla) ya da zeytin
        const cypress = con === undefined ? h > 2 || rCyp < 0.35 : rCyp < con;
        put(cypress ? 'cypress' : 'olive', jx, jz, cypress ? 0.8 + rSize * 0.45 : 0.75 + rSize * 0.45, rot);
      }
    }
  }
  return out;
}

/** parçanın yapı listesi (occ olmadan) */
export function chunkLandmarks(index: number, mul: LandmarkTheme, S = DECOR_BIG_SCALE): Landmark[] {
  return chunkLayout(index, mul, S).list;
}

/**
 * Sim tarafı: parça başına bir kez hesaplanan yapı ve ağaç listeleri ile engel sorguları.
 * Çevresindeki arazi (profil, harita bölümleri, köy yoğunluğu) kurulduktan sonra kullanılmalı;
 * arazi değişirse yeni örnek oluşturulur (World her harita için kendi örneğini taşır).
 * `hit`/`near` yalnız katı yapılara bakar; kara birimleri için `blocked` ağaç taçlarını da sayar (hava/deniz birimleri bunları kullanmaz).
 */
export class LandmarkMap {
  private readonly cache = new Map<number, ChunkLayout>();
  /** tüm hesaplanmış parçaların ağaç daireleri (cx, cz, r): kare başına sorgu ızgaradan, parça listesi taranmaz */
  private readonly treeGrid = new Occupancy();
  constructor(
    readonly mul: LandmarkTheme,
    readonly S = DECOR_BIG_SCALE,
  ) {}

  private layout(index: number): ChunkLayout {
    let l = this.cache.get(index);
    if (!l) {
      l = chunkLayout(index, this.mul, this.S);
      this.cache.set(index, l);
      for (const t of l.trees) this.treeGrid.add(t.cx, t.cz, t.r);
    }
    return l;
  }

  chunk(index: number): Landmark[] {
    return this.layout(index).list;
  }

  /** parçanın ağaçları (render ile aynı liste) */
  trees(index: number): Tree[] {
    return this.layout(index).trees;
  }

  /** (x, z) çevresinde `r` yarıçaplı bir daireye değebilecek yapılar (yalnız katı olanlar) */
  near(x: number, z: number, r: number, out: Landmark[] = []): Landmark[] {
    const reach = r + LANDMARK_MAX_R + LANDMARK_SPILL;
    const i0 = Math.floor((z - reach) / DECOR_CHUNK_L);
    const i1 = Math.floor((z + reach) / DECOR_CHUNK_L);
    for (let i = i0; i <= i1; i++) {
      for (const l of this.chunk(i)) {
        if (l.r <= 0) continue;
        const rr = r + l.r;
        if ((l.cx - x) ** 2 + (l.cz - z) ** 2 < rr * rr) out.push(l);
      }
    }
    return out;
  }

  /** `r` yarıçaplı daire (x, z)'de bir yapının ayak izine değiyor mu (ağaçlar hariç) */
  hit(x: number, z: number, r: number): boolean {
    const reach = r + LANDMARK_MAX_R + LANDMARK_SPILL;
    const i0 = Math.floor((z - reach) / DECOR_CHUNK_L);
    const i1 = Math.floor((z + reach) / DECOR_CHUNK_L);
    for (let i = i0; i <= i1; i++) {
      for (const l of this.chunk(i)) {
        if (l.r <= 0) continue;
        const rr = r + l.r;
        if ((l.cx - x) ** 2 + (l.cz - z) ** 2 < rr * rr) return true;
      }
    }
    return false;
  }

  /** `r` yarıçaplı daire (x, z)'de bir ağaç tacına değiyor mu */
  treeHit(x: number, z: number, r: number): boolean {
    const reach = r + TREE_MAX_R + LANDMARK_SPILL;
    const i0 = Math.floor((z - reach) / DECOR_CHUNK_L);
    const i1 = Math.floor((z + reach) / DECOR_CHUNK_L);
    for (let i = i0; i <= i1; i++) this.layout(i);
    return !this.treeGrid.free(x, z, r);
  }

  /** kara biriminin gövdesi (yarıçap `r`) (x, z)'de yapıya ya da ağaç tacına değiyor mu */
  blocked(x: number, z: number, r: number): boolean {
    return this.hit(x, z, r) || this.treeHit(x, z, r);
  }
}
