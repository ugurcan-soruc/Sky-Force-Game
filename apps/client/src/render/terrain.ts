import { Camera } from '@babylonjs/core/Cameras/camera';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import type { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import type { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import type { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { BaseTexture } from '@babylonjs/core/Materials/Textures/baseTexture';
import { RenderTargetTexture } from '@babylonjs/core/Materials/Textures/renderTargetTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import type { Scene } from '@babylonjs/core/scene';
import { inClearing, type GroundKind, ALT_HIGH, DECOR_BIG_SCALE, GROUND_BAKE_LEAN, Rng, SEA_DECOR_REACH, chunkLayout, featureAt, featureCenterX, featureKindDist, inBase, propBlocks, isVillageAt, coastHeight, coastX, terrainBases, terrainFeatures, terrainFlora, terrainProps, fbm, keepTwoThirds, landDist, resolveTerrainProfile, setTerrainProfile, terrainVersion, townAt, type Biome, type ChunkLayout, type Clearing, type Landmark, type DecorTheme, type FloraKind, type SteppeTreeKind, type TerrainProfile } from '@gokpence/shared';
import { PERF_ON, perf } from '../perf/perf';
import { decorLookOf } from './groundLook';
import { setBridgeDeck } from './groundShader';
import { GroundAlbedo, flattenVignette } from './groundTextures';
import {
  BEACH_W,
  GROUND_CHUNK_L,
  GROUND_HW,
  GROUND_L,
  GROUND_MARGIN,
  GROUND_W,
  buildLayoutData,
  buildTerrainBytes,
  buildZoneBytes,
  fieldTypeAt,
  resetLayoutCaches,
  setVillageDensity,
  villageField,
  type GroundData,
} from './groundLayout';
import { COAST_SINK, seatBase, seatOnGround, shearToSeat, type SeatBase } from './groundSeat';
import { setDecorLook, BRIDGE_ARCH_LEN, PLACEHOLDER_KINDS, buildDecorBase, hex, loadDecorVariants, vertexColorMat, type DecorKind, type DecorVariant } from './models';
import { TUNE } from './tune';
import type { WarmDraw } from './warmDraw';
import { tierSettings } from './quality';

/**
 * Kıyı biyomu: kaydırmayla ileride üretilen, geride kalınca atılan arazi parçaları.
 *
 * "Pişirme" (bake): her parçanın zemini ve üstündeki tüm dekor (ağaç, ev, kaya...) 3B modellerle,
 * yüksek kaliteli gölgeyle BİR KEZ tepeden bir dokuya çizilir; sonra 3B dekor silinir ve zemin bu
 * dokuyla gösterilir. Böylece ekranda binlerce ağaç yerine parça başına tek bir yüzey kalır:
 * modeller ne kadar detaylı olursa olsun oyun hızını etkilemez ("3B görünümlü 2B" zemin).
 * Uçaklar, düşmanlar, patlamalar ve deniz gerçek 3B kalır.
 *
 * Zeminin kendisi prosedürel (dış doku dosyası yok): her parça için önce tepeden düz bir "albedo"
 * dokusu çizilir (groundTextures.ts: kıyı, kumsal, maki, tarla, yol, kaya, hillshade), sonra bu doku
 * zemin ağına boyanır ve dekor/ışık/gölge onun üstüne pişirilir. Yerleşim kuralları groundLayout.ts'te.
 */

const CHUNK_L = GROUND_CHUNK_L;
const X_MIN = -30;
const X_MAX = 40;
/** pişirilen bölge: x ∈ [-BAKE_HW, BAKE_HW]. Dışı oyunda görünmez; düz renkli zemin kalır. */
const BAKE_HW = GROUND_HW;
/** menü uzatması (yandan bakan kamera) bu |x|'e kadar sürer; WIDE_FADE'den sonra arka plan rengine karışır */
const WIDE_X = 170;
const WIDE_FADE = 60;
/** pişirme çözünürlüğü (dünya birimi başına piksel): kalite katmanından (masaüstü 28, telefon 20) */
const BAKE_PX = tierSettings().bakePx;
/** 8 bitlik dokuda parlak kum/çatı patlamasın diye ışık pişirmede bu oranda kısılır, gösterimde geri açılır */
const BAKE_LIGHT_SCALE = 0.4;
/** parça sınırında kesilmesin diye komşu parçanın kenara bu kadar yakın dekoru da çizilir */
const EDGE_MARGIN = GROUND_MARGIN;
/** art arda dizilen uzun yapılar: yarı boyları ve eğik pişirmedeki uzamaları EDGE_MARGIN'i aşar, komşu parçada kesilmesin */
const LONG_KINDS: ReadonlySet<DecorKind> = new Set<DecorKind>(['viaduct', 'tunnel_portal', 'tunnel_ridge', 'tunnel_ridge_end', 'road_cut', 'mine_adit', 'caravanserai']);
const LONG_MARGIN = 18;
/** iskele modelinin ölçek 1'deki boyu (models.ts DECOR_FIT.pier.length ile aynı) */
const PIER_LEN = 5;
const STEP_X = 1.25;
/**
 * Eğik pişirme: yüksekliği h olan nokta dokuda h × BAKE_LEAN kadar ileri (ekranda yukarı) kayar.
 * Ağaç gövdeleri ve bina duvarları tam tepeden değil, çapraz yükseliyormuş gibi görünür
 * (oyun kamerasının bakış açısıyla uyumlu). Zemin UV'leri de aynı kaydırmayla eşlenir.
 */
const BAKE_LEAN = GROUND_BAKE_LEAN; // shared: ağaç taç engel dairesi aynı eğikliği kullanır (landmarks.ts)
const BAKE_CAM_Y = 120;
/** eğiklik yüzünden yüksek zemin parçanın üst kenarını aşar: pişirme alanı z0 - ALT … z0 + CHUNK_L + ÜST */
const BAKE_PAD_LO = 0.5;
const BAKE_SPAN = CHUNK_L + BAKE_PAD_LO + 3;
const BAKE_MID = (CHUNK_L + 3 - BAKE_PAD_LO) / 2;
const STEP_Z = 1;
const BEHIND = 40;
/** oyunda parça kurulumuna kare başına ayrılan süre (ms); en az bir adım her zaman ilerler */
const BUILD_BUDGET_MS = 4;
const AHEAD = 130;
/**
 * Pişirme dokusu havuzu tavanı: aynı anda canlı en fazla ceil((BEHIND+AHEAD)/CHUNK_L)+1 parça olur (pencere
 * parça sınırına denk gelmezse +1); biri silinip yenisi pişerken bir yedek daha bekleyebilir (+1). Fazlası dispose edilir.
 */
const RTT_POOL_MAX = Math.ceil((BEHIND + AHEAD) / CHUNK_L) + 2;
/** pişirilecek nesneler yalnızca pişirme kamerasına görünür */
export const BAKE_LAYER = 0x10000000;
const MAIN_LAYER = 0x0fffffff;

/** zemine yatık dekor: gölge vermez (bkz. prepareBases) */
const FLAT_KINDS = new Set<DecorKind>(['baseTile', 'helipad']);
/** düşman üssü parçaları (kodla çizilir, ışıksız köşe rengi) */
const BASE_KINDS = new Set<DecorKind>(['hangar', 'baseWall', 'baseTile', 'helipad']);
const DECOR_KINDS: DecorKind[] = ['cypress', 'olive', 'palm', 'house', 'houseDome', 'mosque', 'tower', 'rock', 'cliff', 'bush', 'pier', 'fishingBoat', 'wreck', 'hangar', 'baseWall', 'baseTile', 'helipad', 'chimney', 'caravanserai', 'bridge_arch', 'poplar', 'balloon', 'wind_turbine', 'lighthouse', 'castle', 'willow', 'oleaster', 'oak', 'juniper', 'fruitTree', 'tamarisk', 'steppeShrub', 'spruce', 'beech', 'alder', 'hazel', 'rhododendron', 'yayla_house', 'serender', 'monastery', 'dam_wall', 'cable_pylon', 'mine_tower', 'tea_factory', 'mine_adit', 'coal_cart', 'coal_pier', 'tea_hill', 'tea_harvest', 'tea_cableway', 'tunnel_portal', 'viaduct', 'hazel_harvest', 'paraglider', 'twin_mosque', 'lake_pier', 'aqueduct', 'log_pile', 'fire_tower', 'switchyard', 'dam_rockfill', 'dam_arch', 'cable_wreck', 'yayla_herd', 'tunnel_ridge', 'tunnel_ridge_end', 'road_cut', 'ruinCoast', 'ruinIslands', 'ruinSteppe', 'ruinForest', 'outpostCoast', 'outpostIslands', 'outpostSteppe', 'outpostForest'];
/** Bozkır'da modeli yüklenmemiş ağacın yedekleri (sırayla ilk yüklü olan); zeytin, servi ve palmiyeye asla düşmez */
const STEPPE_TREE_FALLBACK: readonly SteppeTreeKind[] = ['oak', 'juniper', 'oleaster', 'fruitTree', 'willow', 'poplar'];
/** Orman-Dağ'da modeli yüklenmemiş ağacın yedekleri: önce Karadeniz ağaçları, hiçbiri yoksa servi */
const FOREST_TREE_FALLBACK: readonly DecorKind[] = ['spruce', 'beech', 'alder', 'hazel', 'cypress'];
const FOREST_FLORA: ReadonlySet<FloraKind | null> = new Set<FloraKind>(['blacksea', 'hazelnut', 'tea', 'yayla', 'gorge']);
/**
 * Havada süzülen sıcak hava balonu ve uzun rüzgâr türbini pişirilmez: her zaman gerçek 3B (asıl modelle) çizilir.
 * Balonun pişmiş gölgesi de yok (yerden yüksekte, eğik pişirmede gölgesi yanlış yere düşerdi).
 */
const PROP_LIVE_KINDS = new Set<DecorKind>(['balloon', 'paraglider', 'wind_turbine']);
/** havada süzülen görünüm dekoru: yavaşça sürüklenir, zemine gölgesi pişmez */
const FLOAT_KINDS = new Set<DecorKind>(['balloon', 'paraglider']);
/** türbin rotorunun dönme hızı (rad/sn; ~14 dev/dk) */
const ROTOR_RATE = 1.5;
const spinM = new Matrix();
const spinR = new Matrix();
const spinT = new Matrix();
/** bölge → üs parçası renk çarpanı (bozkır modelin kendi rengi) */
const BASE_TINT: Partial<Record<Biome, readonly [number, number, number]>> = {
  coast: [0.94, 0.98, 1.08],
  islands: [1.1, 1.0, 0.84],
  steppe: [1, 1, 1],
  forest: [0.74, 0.9, 0.74],
};
/** denizdekiler pişirilmez: su yüzeyi onları örterdi. Az ve hafif oldukları için gerçek 3B kalırlar. */
const SEA_LIVE_KINDS = new Set<DecorKind>(['pier', 'fishingBoat']);
/**
 * Melez zemin (`DecorOptions.live3d`): uzun nesneler pişirilmez, sadeleştirilmiş LOD modelleriyle gerçek 3B çizilir
 * (kamera açısına göre doğru görünür, yan yüzleri değişir). Gölgeleri ve taban lekeleri yine zemine pişirilir.
 * Zemin, çimen, kaya, çalı, kayalık pişmiş kalır.
 */
export const TALL_KINDS: readonly DecorKind[] = ['olive', 'cypress', 'palm', 'house', 'houseDome', 'mosque', 'tower'];
/**
 * Binalar `live3d` kapalıyken de canlı 3B çizilir (LOD dosyaları varsa, `npm run lod`): tepeden pişirilince ekranda
 * küçük, karışık lekeler gibi görünüyor, ev oldukları anlaşılmıyordu. Ağaçlar pişmiş kalır (sayıca çoklar, FPS).
 * LOD dokuyu köşe rengine çevirir: düz renkli low-poly evler aynen kalır, karışık dokulu (yapay zekâ / tarama)
 * evler alaca görünür. Dokulu asıl modelle canlı çizim denendi: ~890 bin üçgen ve tepeden yine moloz gibi.
 */
const BUILDING_LIVE_KINDS = new Set<DecorKind>(['house', 'houseDome', 'mosque', 'tower']);
/** Cephesi kameraya eğik gösterilen evler (bkz. placeDecor push) ve eğim miktarı (yükseklik başına z kayması). */
const FACADE_KINDS = new Set<DecorKind>(['house', 'houseDome']);
const FACADE_SHEAR = 0.45;
/** geniş tabanlı dekor: tabanı ayak izinin altındaki yamaca yatar (bkz. groundSeat); ağaç dik kalır, gövde tabanından oturur */
const SEAT_KINDS = new Set<DecorKind>(['house', 'houseDome', 'mosque', 'tower', 'rock', 'cliff', 'bush', 'wreck', 'hangar', 'baseWall', 'baseTile', 'helipad', 'chimney', 'caravanserai', 'lighthouse', 'castle', 'tamarisk', 'steppeShrub', 'yayla_house', 'serender', 'tea_factory']);
/** kıyıdaki kaya, kayalık ve fener: zemine pişer, su onu örter; suya uzanan yarısı batmış görünüyordu (bkz. placeDecor push) */
const SHORE_KINDS = new Set<DecorKind>(['rock', 'cliff', 'lighthouse']);
/** suyun karaya uzandığı pay (waterShader: d < -0.6 atılır) */
const SHORE_WET = 0.6;
const SHORE_STEPS = 3;
/** kıyı haritalarında kayanın yatay yarıçap tavanı (ölçek 1): 8,6 birimlik yassı kaya kumsalı kaplamasın, tepeye asılı kalmasın */
const SHORE_ROCK_R = 1.6;
/**
 * Zemine oturtulmayanlar: suda yüzen, havada duran ve nehri aşan dekor; bir de eteği toprağa gömülü modellenmiş Karadeniz
 * yapıları (yol parçaları birbirine aynı yükseklikte bağlanır, etekler zemine karışır: çağıranın verdiği yükseklik korunur).
 */
const OFF_GROUND_KINDS = new Set<DecorKind>([
  'pier', 'fishingBoat', 'balloon', 'bridge_arch', 'paraglider', 'coal_pier', 'lake_pier',
  'viaduct', 'aqueduct', 'tunnel_portal', 'tunnel_ridge', 'tunnel_ridge_end', 'road_cut', 'mine_adit', 'monastery',
  'dam_wall', 'dam_rockfill', 'dam_arch', 'cable_wreck', 'tea_hill', 'tea_harvest', 'hazel_harvest', 'yayla_herd',
]);
const seat = { x: 0, y: 0, z: 0, slopeX: 0, slopeZ: 0 };
/** Bozkır biyomu: kıyı tamamen ekran dışında (renderer da su ağını bu eşikle kapatır) */
const STEPPE_OFFSET = -100;
/**
 * Bozkır kayaları: yatay yarı genişlik tavanı (ölçek 1). Kaya modelleri boyuna (0,9) oturtuluyor; yassı rock_2 (1,9 × 0,2)
 * böylece ~8,6 birim, en büyük ölçekte ~15 birim genişliğe çıkıp ekranın üçte birini kaplayan gri levha oluyordu.
 */
const STEPPE_ROCK_R = 0.8;
/** yapıya sığmak için küçülen kayanın en küçük yarıçapı; altı konmaz (rockFit) */
const ROCK_MIN_R = 0.7;
/** Bozkır peri bacası dikey uzatması: eğik pişirmede koni yan yüzü ve koyu şapkası seçilsin (ayak izi aynı) */
const STEPPE_CHIMNEY_TALL = 1.3;
/**
 * Bozkır pişirmesinde güneşin en az eğimi (yükselme açısı tanjantı). Alacakaranlıkta (3-4, 3-5; tan ≈ 0,32) ağaç ve
 * bacaların pişmiş gölgesi boylarının ~3 katı uzayıp haritayı çapraz kesen koyu şeritlere dönüyordu; 0,75 → en çok ~1,3 boy.
 */
const STEPPE_SUN_TAN = 0.75;

export interface BakeLights {
  sun: DirectionalLight;
  hemi: HemisphericLight;
  shadows: ShadowGenerator;
}

/** Pişirilen dekorun görünüm seçenekleri (geliştirici panelinden de değiştirilebilir). */
export interface DecorOptions {
  /** gölgede kalan ışık oranı (Babylon `darkness`: 0 = simsiyah gölge, 1 = gölge yok) */
  shadowDarkness: number;
  /** dekorun altına yumuşak taban gölgesi (blob) */
  blob: boolean;
  /** büyük dekorun (ağaç, palmiye, ev, cami, kule) boyut çarpanı; 1 = DECOR_FIT boyutları */
  bigScale: number;
  /**
   * Zemin detay şiddetleri (prosedürel zemin, groundTextures.ts); varsayılan değerde detay "1×" olur,
   * 0 = kapalı, 1 ≈ 1,8×.
   *  - grass: ot/maki/kumul otu kümeleri ve ot benekleri
   *  - sand: kum dalgacıkları, tanecik, deniz tabanı dalgacıkları ve gelgit (yosun) çizgisi
   *  - pebbles: su kenarındaki çakıl yamalarının kapladığı oran
   */
  grass: number;
  sand: number;
  pebbles: number;
  /** melez zemin: uzun nesneler canlı 3B (LOD dosyaları varsa) */
  live3d: boolean;
}

export const DECOR_DEFAULTS: DecorOptions = { shadowDarkness: 0.7, blob: true, bigScale: DECOR_BIG_SCALE, grass: 0.55, sand: 0.75, pebbles: 0.45, live3d: false };

/** boyutu `bigScale` ile büyüyen türler (uzak kamerada seçilsin diye) */
const BIG_KINDS = new Set<DecorKind>(['olive', 'cypress', 'palm', 'house', 'houseDome', 'mosque', 'tower']);
/** taban gölgesi alan türler (denizdekiler ve yassı kayalıklar hariç) */
const BLOB_KINDS = new Set<DecorKind>(['olive', 'cypress', 'palm', 'house', 'houseDome', 'mosque', 'tower', 'bush', 'rock', 'willow', 'oleaster', 'oak', 'juniper', 'fruitTree', 'tamarisk', 'steppeShrub', 'spruce', 'beech', 'alder', 'hazel', 'rhododendron']);
/** taban gölgesinin model ayak izine oranı ve koyuluğu */
const BLOB_SIZE = 1.35;
const BLOB_ALPHA = 0.75;

/** Bir parçadaki bir ev varyantının canlı örnekleri (bkz. CoastTerrain.crushAt). */
interface CrushGroup {
  kind: DecorKind;
  data: Float32Array;
  meshes: Mesh[];
  crushed: Set<number>;
}

interface Chunk {
  index: number;
  /** oyunda pişirme adımı: 0 = hazırlık denetimi, 1 = albedo çizimi, 2 = gölge+doku çizimi, 3 = bitiş bekliyor */
  bakeStep: 0 | 1 | 2 | 3;
  /** adım 1'de çizilmiş albedo şeritleri (TUNE.albedoStrips); toplam ilk şeritte sabitlenir */
  strip: number;
  strips: number;
  /** pişirilen orta şerit */
  ground: Mesh;
  /** kenar şeritleri (pişirilmez, düz renk) */
  sides: Mesh[];
  /** pişmiş dokuyu yanlara aynalayan uzatma; yalnız menü kamerasında var (setWide) */
  wide: Mesh | null;
  /**
   * Yalnızca pişirmede çizilen, parçanın hemen altındaki ve üstündeki zemin şeritleri. Yoksa dokunun
   * kenarı (eğiklik yüzünden zeminin örtmediği bölge) siyah kalıyor, parça sınırında ince siyah çizgi görünüyordu.
   */
  skirts: Mesh[];
  /** pişirme öncesi CPU hazırlık adımları (zemin verisi); oyun sırasında kare başına bir adım */
  prep: (() => void)[];
  /** shader'a giden zemin verisi (hazırlık bitince dolar, pişince null) */
  data: Partial<GroundData> | null;
  /** pişirmeyi bekleyen dekor yerleşimi: tür → varyant → örnek matrisleri (pişince null) */
  decor: Record<DecorKind, Float32Array[]> | null;
  /** canlı çizilen uzun nesneler: dokuya çizilmez, yalnızca gölgeleri (ve taban lekeleri) pişer */
  shadowOnly: Record<DecorKind, Float32Array[]> | null;
  /** pişirilmeyen (denizdeki) 3B dekor */
  live: Mesh[];
  /** tankların ezebileceği canlı evler: varyant başına örnek matrisleri ve o varyantın parça mesh'leri */
  crushable: CrushGroup[];
  tex: RenderTargetTexture | null;
  mat: StandardMaterial | null;
  baked: boolean;
  /** pişirme sahnelemesi: ortak tabanlara tampon yükleme adımları (oyunda kareye yayılır); pişince null */
  stage: BakeStage | null;
}

/** oyunda bir karede sahneleme adımlarına ayrılan en fazla süre (ms); en az bir adım her zaman yapılır */
const STAGE_BUDGET_MS = 3;
/** oyunda bir karede dokuya pişirilen en çok ağ (çizim çağrısı): 40 ağlık dilim telefonda 12-20 ms JS idi, bir kare kaçırıyordu */
const BAKE_SLICE = 20;
/** ekranın üst kenarının ötesi (çapadan ileri, birim; uzun telefonda ~64): parça buraya girmeden pişmiş olmalı */
const BAKE_VISIBLE_DZ = 72;
/** albedo bittikten sonra gölge, doku dilimleri ve bitiş için ayrılan kare */
const BAKE_TAIL_FRAMES = 12;

/**
 * Pişirme dokusunun hazırlık denetimi: tam denetim yalnız ön kontrolde (preWarm: isReadyForRendering, aynı karede çizimden
 * hemen önce). Çizim sırasında tekrarlanmaz (gölge üreteci de böyle yapar): telefonda pişirme karesi ~25 ms JS'in yarısı
 * bu iki tam denetimdi.
 */
const bakeMeshReady = (mesh: { isReady(completeCheck?: boolean): boolean }, _refreshRate: number, preWarm?: boolean): boolean =>
  !preWarm || mesh.isReady(true);

/** Bir parçanın ortak taban mesh'lerine yükleme planı (tampon + sınır kutusu); tabanlar render karesine kadar kapalı kalır. */
interface BakeStage {
  /** oyunda çizim kareleri: ilki boş liste (gölge haritası), sonrakiler dokuya girecek ağ dilimleri */
  passes?: AbstractMesh[][];
  /** kalan yükleme adımları (her biri bir tür/varyant) */
  steps: ((tm: { buf: number; bnd: number }) => void)[];
  /** gölge haritası + dokuya giren varyant mesh'leri */
  active: Mesh[];
  /** yalnızca gölge düşüren (canlı çizilen) mesh'ler */
  casters: Mesh[];
  /** taban lekeleri */
  blobs: Mesh[];
}

const C = {
  seabedDeep: hex('#1f5a63'),
  seabed: hex('#c8b58a'),
  sand: hex('#ead7a6'),
  dryGrass: hex('#b3a463'),
  green: hex('#6e8a3c'),
  darkGreen: hex('#4f6e33'),
  rock: hex('#958a7a'),
};

function mixC(a: { r: number; g: number; b: number }, b: { r: number; g: number; b: number }, t: number): [number, number, number] {
  t = Math.max(0, Math.min(1, t));
  return [a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t];
}

function groundColor(x: number, z: number, h: number): [number, number, number] {
  const d = landDist(x, z);
  const n = fbm(x * 0.15 + 20, z * 0.15);
  let col: [number, number, number];
  if (d < 0) col = mixC(C.seabed, C.seabedDeep, -d / 9);
  else if (d < BEACH_W) col = mixC(C.sand, C.dryGrass, Math.max(0, (d - BEACH_W + 0.8) / 0.8));
  else if (h > 4.2) col = mixC(C.green, C.rock, (h - 4.2) / 1.2);
  else {
    const g = mixC(C.dryGrass, C.green, n * 1.6 - 0.3);
    col = mixC({ r: g[0], g: g[1], b: g[2] }, C.darkGreen, (fbm(x * 0.05, z * 0.05 + 9) - 0.5) * 2);
  }
  const v = 0.93 + fbm(x * 0.7, z * 0.7) * 0.14;
  return [col[0] * v, col[1] * v, col[2] * v];
}

/** Harita teması: arazi parçalarını etkileyen kısım (kıyı profili, dekor yoğunluğu, zemin tonu). */
export interface TerrainTheme {
  profile: TerrainProfile;
  /** harita bölgesi: üs çevresi yapı türü ve üs parçalarının renk tonu */
  biome?: Biome;
  decor?: DecorTheme;
  /** zemin hava tonu: rgb çarpanı + doygunluk */
  grade?: readonly [number, number, number, number];
  /** harita zemini (Orman-Dağ) */
  ground?: GroundKind;
}

/** Dekor yoğunluk çarpanları (eksik = 1) */
interface DecorMul {
  village: number;
  trees: number;
  rocks: number;
  piers: number;
  conifer?: number;
}

/** Parça kurulup silinince haber alan dinleyici (savaş ortamı, render/warAmbience.ts). `decor`: tür → varyant → matris dizisi (16'lık adımlar), salt okunur. */
export interface ChunkListener {
  onChunkBuilt(index: number, decor: Readonly<Record<string, readonly (readonly number[])[] | undefined>>): void;
  onChunkDisposed(index: number): void;
}

export class CoastTerrain {
  /** silinen parçalardan dönen, yeniden kullanılabilir pişirme dokuları (boyut sabit; mipmap gözlemcisi bir kez eklenmiş) */
  private rttPool: RenderTargetTexture[] = [];
  /** parça kurulum/silinme kancası (isteğe bağlı) */
  chunkListener: ChunkListener | null = null;
  private chunks = new Map<number, Chunk>();
  /** her tür için varyantlar; varsayılan: kodla çizilen tek varyant */
  private bases: Record<DecorKind, DecorVariant[]>;
  private bakeCam: FreeCamera;
  /** parça indeksi → dekor yerleşimi (komşu parçalar kenar için tekrar kullanır) */
  private decorCache = new Map<number, Record<DecorKind, number[][]>>();
  /** parça → ortak yerleşim (kaya sığdırma komşu parçaların yapılarına da bakar); decorCache ile birlikte temizlenir */
  private layoutCache = new Map<number, ChunkLayout>();
  /** tür → model ayak izi yarıçapı (ölçek 1'de, varyantların en büyüğü) */
  private footprint = {} as Record<DecorKind, number>;
  /** varyant başına yatay yarı en/boy (zemine oturtma; prepareBases) */
  private halfSize = {} as Record<DecorKind, [number, number][]>;
  /** varyant başına yere değen noktalar (zemine oturtma; prepareBases) */
  private seatBases = {} as Record<DecorKind, SeatBase[]>;
  private baseMat: StandardMaterial | null = null;
  /** tür → varyant başına taban gölgesi (yalnızca pişirmede çizilir) */
  private blobs = {} as Record<DecorKind, (Mesh | null)[]>;
  private blobMat: StandardMaterial | null = null;
  /** prosedürel zemin albedo geçişi (parçalar arasında paylaşılır) */
  private albedo: GroundAlbedo;
  /** pişirmede zemin ve etek şeritleri: albedo dokusu (uv2 = düz tepe izdüşümü), hafif aydınlık */
  private bakeMat: StandardMaterial;
  private opts: DecorOptions = { ...DECOR_DEFAULTS };
  /** etkin harita teması (imza + çarpanlar); değişirse arazi baştan kurulup pişirilir */
  private themeKey = '';
  private mul: DecorMul = { village: 1, trees: 1, rocks: 1, piers: 1 };
  /** harita bölgesi: üs çevresi türü (shared BASE_RING) ve üs parçalarının tonu (BASE_TINT) */
  private biome: Biome = 'coast';
  /** üs GLB malzemelerinin özgün rengi (ton her bölgede bundan hesaplanır) */
  private readonly baseOrig = new WeakMap<object, Color3>();
  /** ağaçsız alanlar (kara birimi şeritleri, mevziler, onarım bölgeleri; World.clearings): ağaç yerleşimi bunlardan kaçınır */
  private clearings: readonly Clearing[] = [];
  private clearKey = '[]';
  private grade: readonly [number, number, number, number] = [1, 1, 1, 1];
  /** Bozkır biyomu (kıyı profili ekran dışında): zemin shader'ı, kaya boyu, pişirme güneşi buna göre */
  private steppe = false;
  /** Orman-Dağ biyomu: zemin nemli yeşil çayır (shader uDetail.w = 2) */
  private forest = false;
  /** kaya varyantı başına yatay ölçek düzeltmesi: [kıyı, bozkır] (SHORE_ROCK_R, STEPPE_ROCK_R; prepareBases) */
  private rockFit: [number, number][] = [];
  /** canlı 3B için LOD varyantları (tür → varyant; varyant sırası `bases` ile aynı olmayabilir, yerleşim ona göre eşlenir) */
  private lods: Partial<Record<DecorKind, DecorVariant[]>> = {};
  /** canlı balon kopyaları: update'te yavaşça süzülür (parça silinince atılır) */
  private floaters = new Set<Mesh>();
  /** dönen türbin rotorları: göbek, eksen, örnek matrislerinin dönmemiş hâli ve çizilen tampon */
  private spinners = new Map<Mesh, { hub: Vector3; axis: Vector3; base: Float32Array; buf: Float32Array }>();

  /** bu tür canlı 3B mi çiziliyor */
  private isLive(k: DecorKind): boolean {
    if (SEA_LIVE_KINDS.has(k) || PROP_LIVE_KINDS.has(k)) return true;
    const lodReady = !!this.lods[k]?.length && this.lods[k]!.length === this.bases[k].length;
    return lodReady && (this.opts.live3d || BUILDING_LIVE_KINDS.has(k));
  }

  constructor(
    private scene: Scene,
    private lights: BakeLights,
    /** pişmiş zemin kendi ışığıyla çizilir; parlama katmanı onu dışarıda bırakmalı */
    private onGroundCreated: (m: Mesh) => void = () => {},
    /** taban gölgesi dokusu (yumuşak yuvarlak leke) */
    private blobTexture: BaseTexture | null = null,
  ) {
    this.bases = Object.fromEntries(DECOR_KINDS.map((k) => [k, PLACEHOLDER_KINDS.includes(k) ? [[buildDecorBase(scene, k)]] : []])) as Record<DecorKind, DecorVariant[]>;
    this.prepareBases();
    this.tintBases();
    const cam = new FreeCamera('bakeCam', new Vector3(0, BAKE_CAM_Y, 0), scene, false);
    cam.mode = Camera.ORTHOGRAPHIC_CAMERA;
    // tepeden bakış: ekranda sağ = +x, yukarı = +z
    cam.upVector = new Vector3(0, 0, 1);
    cam.orthoLeft = -BAKE_HW;
    cam.orthoRight = BAKE_HW;
    cam.orthoTop = BAKE_SPAN / 2;
    cam.orthoBottom = -BAKE_SPAN / 2;
    cam.minZ = 1;
    cam.maxZ = 200;
    cam.layerMask = BAKE_LAYER;
    // eğik izdüşüm: görünüm uzayında derinlik (120 - y) arttıkça ekran y'si azalır → vy' = vy + LEAN·y
    const shear = Matrix.Identity();
    shear.setRowFromFloats(2, 0, -BAKE_LEAN, 1, 0);
    shear.setRowFromFloats(3, 0, BAKE_CAM_Y * BAKE_LEAN, 0, 1);
    cam.freezeProjectionMatrix(shear.multiply(cam.getProjectionMatrix(true)));
    this.bakeCam = cam;
    lights.shadows.darkness = this.opts.shadowDarkness;
    this.albedo = new GroundAlbedo(scene, cam, BAKE_LAYER);
    const gm = new StandardMaterial('bakeGroundMat', scene);
    gm.diffuseTexture = this.albedo.rt;
    // albedo düz tepe izdüşümünde (x, z) ile eşlenir; eğik pişirme UV'si (uv) ekran gösterimi içindir
    this.albedo.rt.coordinatesIndex = 1;
    gm.diffuseColor = Color3.White();
    gm.specularColor = Color3.Black();
    this.bakeMat = gm;
    // gölge haritası yalnızca pişirmede elle çizilir
    const sm = lights.shadows.getShadowMap();
    if (sm) {
      sm.refreshRate = RenderTargetTexture.REFRESHRATE_RENDER_ONCE;
      sm.renderList = [];
    }
  }

  /**
   * Görünüm seçeneklerini uygular. Değişen bir şey varsa görünen parçalar yeniden pişirilir
   * (geliştirici panelinden karşılaştırma için; oyunda bir kez, açılışta çağrılır).
   */
  setOptions(o: Partial<DecorOptions>): void {
    const next = { ...this.opts, ...o };
    const changed =
      next.shadowDarkness !== this.opts.shadowDarkness ||
      next.blob !== this.opts.blob ||
      next.bigScale !== this.opts.bigScale ||
      next.grass !== this.opts.grass ||
      next.sand !== this.opts.sand ||
      next.pebbles !== this.opts.pebbles ||
      next.live3d !== this.opts.live3d;
    if (!changed) return;
    const relayout = next.bigScale !== this.opts.bigScale;
    this.opts = next;
    this.lights.shadows.darkness = next.shadowDarkness;
    if (relayout) this.clearDecorCache();
    if (this.chunks.size || this.building) this.reset();
  }

  /**
   * Harita temasını uygular: kıyı profili (küresel etkin profil de buna ayarlanır), dekor yoğunluğu, zemin tonu.
   * Tema ya da ışıklar (gökyüzü) değiştiyse parçalar yeniden kurulup pişirilir; aynıysa hiçbir şey yapılmaz
   * (görev başında arazi gereksiz yere sıfırlanmaz). Işıklar çağrıdan ÖNCE ayarlanmış olmalı.
   * @param lightKey ışık/gökyüzü imzası (pişmiş zemin ışığı değişince yeniden pişirme için)
   * @returns arazi yeniden kuruldu mu
   */
  setTheme(t: TerrainTheme, lightKey = ''): boolean {
    const d = t.decor ?? {};
    const grade = t.grade ?? [1, 1, 1, 1];
    const key = JSON.stringify([t.profile, d.village ?? 1, d.trees ?? 1, d.rocks ?? 1, d.piers ?? 1, d.conifer ?? -1, t.biome ?? 'coast', grade, t.ground ?? '', lightKey]);
    if (key === this.themeKey) return false;
    this.themeKey = key;
    const profile = resolveTerrainProfile(t.profile);
    setTerrainProfile(profile);
    this.biome = t.biome ?? 'coast';
    this.forest = t.biome === 'forest';
    this.steppe = t.biome ? t.biome === 'steppe' : profile.offset <= STEPPE_OFFSET;
    this.mul = { village: d.village ?? 1, trees: d.trees ?? 1, rocks: d.rocks ?? 1, piers: d.piers ?? 1, conifer: d.conifer };
    this.tintBases();
    this.grade = grade;
    this.groundKind = t.ground;
    setDecorLook(decorLookOf(t.ground));
    setVillageDensity(this.mul.village);
    resetLayoutCaches();
    this.clearDecorCache();
    this.reset();
    return true;
  }

  /**
   * Ağaçsız alanları uygular (görev başında World oluşturulduktan sonra; menüde boş). Değiştiyse dekor yerleşimi
   * yeniden hesaplanır ve parçalar baştan kurulur (görev girişinde `setTerrain` zaten aynısını yaptırır); aynıysa hiçbir şey yapılmaz.
   */
  setClearings(c: readonly Clearing[]): void {
    const key = JSON.stringify(c);
    if (key === this.clearKey) return;
    this.clearKey = key;
    this.clearings = c;
    this.clearDecorCache();
    this.stale = true;
  }

  /** Hazır doğa modellerini yükler; yüklenen türler yer tutucuların yerini alır. */
  async loadAssets(): Promise<void> {
    const v = await loadDecorVariants(this.scene);
    for (const [k, list] of Object.entries(v) as [DecorKind, DecorVariant[]][]) {
      for (const variant of this.bases[k]) for (const m of variant) m.setEnabled(false);
      this.bases[k] = list;
    }
    this.prepareBases();
    // taş kemer köprü modeli varsa zemindeki beton tabliye çizilmez (model onun yerini alır)
    setBridgeDeck(!this.bases.bridge_arch.length);
    this.tintBases();
    perf.mark('bootDecorMain');
    // melez zemin: uzun nesnelerin LOD'ları (canlı çizim kopyaları bunlardan alınır)
    this.lods = await loadDecorVariants(this.scene, [...TALL_KINDS, ...SEA_LIVE_KINDS]);
    for (const vs of Object.values(this.lods)) for (const v of vs ?? []) for (const m of v) m.setEnabled(false);
    this.clearDecorCache();
    this.reset();
  }

  /**
   * Kara hedefi (bunker, radar...) doğduğu yerdeki canlı binaları sessizce kaldırır: yapı başka bir binanın
   * içine gömülü görünmesin. Sim dekoru bilmez; yalnız canlı çizilen binalar kaldırılabilir (pişmiş dekor kalır).
   */
  clearAt(x: number, z: number, r: number): number {
    return this.crushAt(x, z, r, BUILDING_LIVE_KINDS).length;
  }

  /**
   * Tank ezmesi: (x, z) çevresinde r yarıçapına giren canlı evleri (kinds: varsayılan evler) gizler (ölçeği sıfırlanır) ve ezilenlerin
   * taban konumlarını döndürür (toz/patlama efekti için). Sim evleri bilmez, tank düz aşağı iner; evlerin
   * içinden geçmek yerine üstünden ezerek geçer. Zemine pişmiş gölgesi yerinde kalır (enkaz izi gibi).
   */
  crushAt(x: number, z: number, r: number, kinds: ReadonlySet<DecorKind> = FACADE_KINDS): Vector3[] {
    const out: Vector3[] = [];
    const ci = Math.floor(z / CHUNK_L);
    for (let i = ci - 1; i <= ci + 1; i++) {
      const c = this.chunks.get(i);
      if (!c) continue;
      for (const g of c.crushable) {
        if (!kinds.has(g.kind)) continue;
        const d = g.data;
        let hit = false;
        for (let j = 0; j < d.length; j += 16) {
          if (g.crushed.has(j)) continue;
          const hx = d[j + 12]!;
          const hz = d[j + 14]!;
          // ölçek: ilk satırın uzunluğu (yalnızca dönüş + ölçek; cephe eğimi y satırındadır)
          const s = Math.hypot(d[j]!, d[j + 1]!, d[j + 2]!);
          const reach = r + this.footprint[g.kind] * s * 0.55;
          if ((hx - x) ** 2 + (hz - z) ** 2 > reach * reach) continue;
          g.crushed.add(j);
          out.push(new Vector3(hx, d[j + 13]!, hz));
          for (let q = 0; q < 12; q++) d[j + q] = 0;
          hit = true;
        }
        if (hit) for (const m of g.meshes) m.thinInstanceBufferUpdated('matrix');
      }
    }
    return out;
  }

  /** Canlı çizim istatistiği (geliştirici: FPS karşılaştırması için) */
  liveStats(): { meshes: number; instances: number; triangles: number } {
    let meshes = 0;
    let instances = 0;
    let triangles = 0;
    for (const c of this.chunks.values()) {
      for (const m of c.live) {
        meshes++;
        const n = m.thinInstanceCount;
        instances += n;
        triangles += (m.getTotalIndices() / 3) * n;
      }
    }
    return { meshes, instances, triangles: Math.round(triangles) };
  }

  /**
   * Dekor modelleri kopyalanmaz: her pişirmede aynı model, o parçanın örnek matrisleriyle
   * (thin instance) bir kez çizilir. Pişirme dışında kapalıdır ve yalnızca pişirme kamerasına görünür.
   */
  /**
   * Üs parçalarını (hangar, duvar, döşeme, pist) bölgeye göre tonlar: modeller bozkır betonu için boyandı; kıyıda soğuk
   * gri-mavi, takımadada kum, ormanda yeşilimsi kamuflaj. Dekor pişirildiği için kare başına iş yok (tema değişince bir kez).
   */
  /** harita zemini (MapTheme.ground) */
  private groundKind: GroundKind | undefined;

  private tintBases(): void {
    const t = BASE_TINT[this.biome] ?? [1, 1, 1];
    for (const k of PLACEHOLDER_KINDS) {
      for (const variant of this.bases[k] ?? []) {
        for (const m of variant) {
          const mat = m.material as unknown as { albedoColor?: Color3 } | null;
          if (!mat?.albedoColor) continue;
          let o = this.baseOrig.get(mat);
          if (!o) {
            o = mat.albedoColor.clone();
            this.baseOrig.set(mat, o);
          }
          mat.albedoColor.set(o.r * t[0], o.g * t[1], o.b * t[2]);
        }
      }
    }
  }

  private prepareBases(): void {
    // Üs parçaları kodla çizilir (köşe rengi); pişirme ışıkları StandardMaterial'e ulaşmadığı için kapkara çıkıyorlardı.
    // Işıksız köşe rengi: renkler (çatı, kapı, derz) doğrudan görünür, gölgeyi pişirme gölge haritası verir.
    if (!this.baseMat) {
      this.baseMat = new StandardMaterial('decorBaseMat', this.scene);
      this.baseMat.disableLighting = true;
      this.baseMat.emissiveColor = new Color3(1, 1, 1);
    }
    for (const k of DECOR_KINDS) {
      this.halfSize[k] = this.bases[k].map((variant) => this.variantHalf(variant));
      this.seatBases[k] = this.bases[k].map((v) => seatBase(v));
      let fp = 0;
      for (const variant of this.bases[k]) {
        for (const m of variant) {
          m.isVisible = true;
          m.isPickable = false;
          m.receiveShadows = true;
          m.alwaysSelectAsActiveMesh = true;
          m.layerMask = BAKE_LAYER;
          m.setEnabled(false);
          // zemine yatık türler (üs betonu, pist) gölge düşürmez: kendi üstüne gölge (acne) basıp kararıyordu
          if (FLAT_KINDS.has(k)) m.metadata = { ...(m.metadata ?? {}), flat: true };
          // yalnız kodla çizilen yer tutucu (köşe rengi taşır); Blender GLB'si (dekor_us.py) evler gibi kendi malzemesini korur,
          // köşe rengi olmadan bu ışıksız beyaz malzeme onu bembeyaz gösteriyordu
          if (BASE_KINDS.has(k) && m.isVerticesDataPresent('color')) m.material = this.baseMat;
        }
        fp = Math.max(fp, this.variantRadius(variant));
      }
      this.footprint[k] = fp || 0.5;
      if (k === 'rock') {
        const fit = (v: DecorVariant, r: number) => Math.min(1, r / Math.max(0.01, this.variantRadius(v)));
        this.rockFit = this.bases.rock.map((v) => [fit(v, SHORE_ROCK_R), fit(v, STEPPE_ROCK_R)]);
      }
      for (const b of this.blobs[k] ?? []) b?.dispose();
      this.blobs[k] = this.bases[k].map((variant) => (BLOB_KINDS.has(k) ? this.makeBlob(k, this.variantRadius(variant)) : null));
    }
  }

  /** varyantın yatay yarı en/boyu (tabanı merkezde, köşeleri pişirilmiş modelden) */
  private variantHalf(variant: DecorVariant): [number, number] {
    let x = 0;
    let z = 0;
    for (const m of variant) {
      const p = m.getVerticesData('position');
      if (!p) continue;
      for (let i = 0; i < p.length; i += 3) {
        x = Math.max(x, Math.abs(p[i]!));
        z = Math.max(z, Math.abs(p[i + 2]!));
      }
    }
    return [x, z];
  }

  private variantRadius(variant: DecorVariant): number {
    return Math.max(...this.variantHalf(variant));
  }

  /** Yumuşak taban gölgesi: varyantla aynı örnek matrisleriyle (thin instance) zemine yatık çizilir. */
  private makeBlob(kind: DecorKind, radius: number): Mesh | null {
    if (!this.blobTexture || radius <= 0) return null;
    if (!this.blobMat) {
      const mat = new StandardMaterial('decorBlobMat', this.scene);
      mat.diffuseTexture = this.blobTexture;
      mat.opacityTexture = this.blobTexture;
      mat.diffuseColor = Color3.Black();
      mat.specularColor = Color3.Black();
      mat.emissiveColor = Color3.Black();
      mat.disableLighting = true;
      mat.alpha = BLOB_ALPHA;
      // zemine gömülmesin
      mat.zOffset = -2;
      mat.backFaceCulling = false;
      this.blobMat = mat;
    }
    const d = radius * 2 * BLOB_SIZE;
    const m = MeshBuilder.CreateGround(`decorBlob_${kind}`, { width: d, height: d }, this.scene);
    m.position.y = 0.12;
    m.bakeCurrentTransformIntoVertices();
    m.material = this.blobMat;
    m.alphaIndex = 1;
    m.isPickable = false;
    m.alwaysSelectAsActiveMesh = true;
    m.layerMask = BAKE_LAYER;
    m.setEnabled(false);
    return m;
  }

  private terrainVer = terrainVersion();
  /** adım adım kurulmakta olan parça (bkz. chunkSteps) */
  private building: { index: number; gen: Generator<void, Chunk> } | null = null;
  /** son update'teki orta parça indeksi (ready yalnızca görünür [lastCur-1..lastCur+1] bandını bekler) */
  private lastCur = 0;

  /** son update'in çapası ve kare başına ilerlemesi (albedo şeritlerinin hızı bunlardan) */
  private anchor = 0;
  private anchorStep = 0;

  /** yerleşim/harita arazisi değişti: parçalar sonraki update'te yeniden kurulur */
  private stale = false;
  /** menüde yumuşak değişim sürüyor: eski parçalar (old) ekranda kalır, yeniler gizli (katman 0) kurulup pişer */
  swapping = false;
  private old: Chunk[] = [];
  /** değişimden sonra kare başına bir tane atılan eski parçalar */
  private trash: Chunk[] = [];
  /** değişim bitince chunkListener'a haber verilecek yeni parçalar: indeks → dekor */
  private late = new Map<number, Record<DecorKind, number[][]>>();
  private wideOn = false;

  /**
   * @param soft menü: arazi değiştiyse yenisi karelere bölünerek görünmeden pişer, hepsi bitince tek karede yerine geçer
   * (telefonda görevden menüye dönüşte tek karede kurulum + pişirme 290-430 ms donduruyordu). Kapalıysa hepsi aynı karede (perde altı).
   */
  update(anchorZ: number, soft = false): void {
    this.anchorStep = Math.max(0, anchorZ - this.anchor);
    this.anchor = anchorZ;
    // harita arazisi değişti (yeni görev/menü): pişmiş parçalar ve dekor yeniden kurulur
    if (this.terrainVer !== terrainVersion()) {
      this.terrainVer = terrainVersion();
      this.clearDecorCache();
      this.stale = true;
    }
    if (this.stale) {
      // yan uzatması olmayan parça menü kamerasında yarım görünür (görev duraklatmadan bırakıldı): o zaman hepsi aynı karede
      const shown = this.swapping ? this.old : [...this.chunks.values()].filter((c) => c.baked);
      if (soft && shown.length && shown.every((c) => c.wide)) this.softReset(shown);
      else this.reset();
    }
    // sıcak hava balonları: parça kopyası bütün olarak yavaşça sürüklenir ve hafifçe iner-çıkar
    if (this.floaters.size) {
      const t = performance.now() / 1000;
      for (const m of this.floaters) {
        if (m.isDisposed()) {
          this.floaters.delete(m);
          continue;
        }
        const ph = (m.metadata?.floatPh as number | undefined) ?? 0;
        m.position.set(0.8 * Math.sin(t * 0.11 + ph), 0.3 * Math.sin(t * 0.5 + ph * 2), 0);
      }
    }
    // rüzgâr türbini rotorları: her örnek kendi göbek ekseni etrafında sabit hızla döner (açı zamandan; kare hızından bağımsız)
    if (this.spinners.size) {
      const a = (performance.now() / 1000) * ROTOR_RATE;
      for (const [m, s] of this.spinners) {
        if (m.isDisposed()) {
          this.spinners.delete(m);
          continue;
        }
        Matrix.TranslationToRef(-s.hub.x, -s.hub.y, -s.hub.z, spinM);
        Matrix.RotationAxisToRef(s.axis, a, spinR);
        spinM.multiplyToRef(spinR, spinT);
        Matrix.TranslationToRef(s.hub.x, s.hub.y, s.hub.z, spinR);
        spinT.multiplyToRef(spinR, spinM);
        for (let o = 0; o < s.base.length; o += 16) {
          Matrix.FromArrayToRef(s.base, o, spinR);
          spinM.multiplyToArray(spinR, s.buf, o);
        }
        m.thinInstanceBufferUpdated('matrix');
      }
    }
    const first = Math.floor((anchorZ - BEHIND) / CHUNK_L);
    const last = Math.floor((anchorZ + AHEAD) / CHUNK_L);
    for (const [i, c] of this.chunks) {
      if (i < first || i > last) {
        const tD = PERF_ON ? performance.now() : 0;
        this.disposeChunk(c);
        if (PERF_ON) perf.section('terrain.dispose', performance.now() - tD);
        this.chunks.delete(i);
      }
    }
    for (const c of this.old.filter((x) => x.index < first)) {
      this.old.splice(this.old.indexOf(c), 1);
      this.chunkListener?.onChunkDisposed(c.index);
      this.trash.push(c);
    }
    const dead = this.trash.pop();
    if (dead) this.disposeChunk(dead, false);
    for (const i of this.decorCache.keys()) if (i < first - 1 || i > last + 2) this.decorCache.delete(i);
    for (const i of this.layoutCache.keys()) if (i < first - 2 || i > last + 3) this.layoutCache.delete(i);
    // baştan kurulumda hepsi birden; oyunda bir parça adım adım, kare başına bütçe kadar (takılma olmasın)
    const burst = !this.initialized;
    let built = false;
    if (burst) {
      for (let i = first; i <= last; i++) {
        if (!this.chunks.has(i)) {
          this.chunks.set(i, this.buildChunk(i));
          built = true;
        }
      }
    } else {
      if (!this.building) {
        for (let i = first; i <= last; i++) {
          if (!this.chunks.has(i)) {
            this.building = { index: i, gen: this.chunkSteps(i) };
            break;
          }
        }
      }
      if (this.building) {
        const tB = performance.now();
        let r = this.building.gen.next();
        while (!r.done && performance.now() - tB < BUILD_BUDGET_MS) r = this.building.gen.next();
        if (PERF_ON) perf.section('terrain.build', performance.now() - tB);
        built = true;
        if (r.done) {
          this.chunks.set(this.building.index, r.value);
          this.building = null;
        }
      }
    }
    this.initialized = true;
    // her karede en fazla bir parça pişir (takılma olmasın); açılış/reset'te yalnızca geçerli parça çevresi pişer
    // kurma ve pişirme aynı karede olmasın
    const cur = Math.floor(anchorZ / CHUNK_L);
    this.lastCur = cur;
    let baked = false;
    if (!built || burst) {
      const pending = [...this.chunks.values()].filter((c) => !c.baked).sort((a, b) => a.index - b.index);
      for (const c of pending) {
        if (burst && (c.index < cur - 1 || c.index > cur + 1)) continue;
        if (this.tryBake(c, burst) && !burst) {
          baked = true;
          break;
        }
      }
    }
    // boş karede sonraki parçanın komşu dekorunu önceden yerleştir: parça kurulurken (last+1 kurulunca last+2 gerekir)
    // aynı karede hesaplanmasın (telefonda kurulum karesi 22-27 ms)
    if (!built && !baked && !burst && !this.decorCache.has(last + 2)) {
      const tA = PERF_ON ? performance.now() : 0;
      this.decorMatrices(last + 2);
      if (PERF_ON) perf.section('terrain.decorAhead', performance.now() - tA);
    }
    if (this.swapping && !this.building && [...this.chunks.values()].every((c) => c.baked && (c.wide || !this.wideOn))) this.swap();
  }

  /** Yumuşak değişimi başlatır: pişmiş parçalar yenileri hazır olana dek ekranda kalır. */
  private softReset(keep: Chunk[]): void {
    this.old = [];
    for (const c of keep) this.chunks.delete(c.index);
    this.reset();
    this.old = keep;
    this.swapping = true;
    this.initialized = true;
  }

  /** Yeni parçalar hazır: aynı karede eskilerin yerine geçer; eskiler sonraki karelerde birer birer atılır. */
  private swap(): void {
    this.swapping = false;
    for (const c of this.old) {
      this.chunkListener?.onChunkDisposed(c.index);
      for (const m of [c.ground, ...c.sides, ...c.live, ...(c.wide ? [c.wide] : [])]) m.setEnabled(false);
    }
    this.trash.push(...this.old);
    this.old = [];
    for (const c of this.chunks.values()) for (const m of [c.ground, ...c.sides, ...c.live, ...(c.wide ? [c.wide] : [])]) m.layerMask = MAIN_LAYER;
    for (const [i, decor] of this.late) this.chunkListener?.onChunkBuilt(i, decor);
    this.late.clear();
  }

  /** Görünen penceredeki parçalar ([lastCur-1..lastCur+1]) pişti mi; 80-130 birim ilerideki parçalar perdeyi bekletmez */
  get ready(): boolean {
    if (!this.initialized || this.stale || this.swapping) return false;
    for (let i = this.lastCur - 1; i <= this.lastCur + 1; i++) {
      const c = this.chunks.get(i);
      if (c && !c.baked) return false;
    }
    return true;
  }

  /** Tüm parçalar pişene kadar bekler (yükleme ekranında). */
  private initialized = false;

  get allBaked(): boolean {
    for (const c of this.chunks.values()) if (!c.baked) return false;
    return true;
  }

  reset(): void {
    // yarım kalmış kurulum: bitirilip atılır (oluşturduğu ağlar sızmasın)
    if (this.building) {
      let r = this.building.gen.next();
      while (!r.done) r = this.building.gen.next();
      this.disposeChunk(r.value);
      this.building = null;
    }
    for (const c of this.chunks.values()) this.disposeChunk(c);
    for (const c of this.old) this.disposeChunk(c);
    this.old = [];
    this.stale = false;
    this.swapping = false;
    this.chunks.clear();
    this.readyOk = new WeakMap();
    // baştan kurulumda görünen tüm parçalar aynı karede kurulur
    this.initialized = false;
  }

  /** @param live false: değişimden kalan eski parça (haberi verildi; dokusu havuzda birikmesin diye atılır) */
  private disposeChunk(c: Chunk, live = true): void {
    // dinleyicinin henüz bilmediği yeni parça silinirse aynı indeksteki eskisinin kaydı kalır
    if (live && !this.late.delete(c.index)) this.chunkListener?.onChunkDisposed(c.index);
    if (this.stagedFor === c) this.stagedFor = null;
    c.stage = null;
    c.decor = null;
    c.shadowOnly = null;
    for (const m of c.live) m.dispose(false, false);
    c.ground.dispose();
    for (const s of c.sides) s.dispose();
    c.wide?.dispose();
    for (const k of c.skirts) k.dispose();
    c.data = null;
    c.mat?.dispose();
    // doku atılmaz, havuza döner (materyal dispose'u dokuyu atmaz: forceDisposeTextures varsayılan false); tavan aşılırsa atılır
    const t = c.tex;
    c.tex = null;
    if (t) {
      t.renderList = [];
      if (live && this.rttPool.length < RTT_POOL_MAX) this.rttPool.push(t);
      else t.dispose();
    }
  }

  /** Havuzdaki dokuları atar (sınıf kaldırılırken; önce reset() ile parçalar havuza döner). */
  disposeRttPool(): void {
    for (const t of this.rttPool) t.dispose();
    this.rttPool.length = 0;
  }

  // ------------------------------------------------------------ zemin

  /**
   * Zemin ağı. Türler:
   *  - 'ground': pişirilen orta şerit. uv = ekran gösterimi (eğik izdüşüm), uv2 = albedo (düz tepe izdüşümü).
   *    Normaller yukarı: arazi gölgelendirmesi (hillshade) albedo dokusunda, ince çözünürlükte pişer.
   *  - 'skirt': yalnızca pişirmede (parça altı/üstü şeritleri); uv2 ile albedo.
   *  - 'side': pişirilmeyen kenar şeritleri; köşe renkli düz zemin.
   * @param zAlb albedo düzleminin başlangıç z'si (parça z0 - EDGE_MARGIN)
   */
  private groundMesh(name: string, z0: number, xa: number, xb: number, kind: 'ground' | 'skirt' | 'side', len = CHUNK_L, zAlb = z0): Mesh {
    // kenar şeritleri (side) oyun kamerasının dışında kalır: seyrek ızgara ile ~12 kat daha az üçgen
    const sx = kind === 'side' ? 4 : STEP_X;
    const sz = kind === 'side' ? 4 : STEP_Z;
    const cols = Math.max(2, Math.round((xb - xa) / sx) + 1);
    const rows = Math.max(2, Math.round(len / sz) + 1);
    const dx = (xb - xa) / (cols - 1);
    const dz = len / (rows - 1);
    const flat = kind !== 'side';
    const positions: number[] = [];
    const colors: number[] = [];
    const uvs: number[] = [];
    const uvs2: number[] = [];
    const normals: number[] = [];
    const indices: number[] = [];
    for (let r = 0; r < rows; r++) {
      const z = z0 + r * dz;
      for (let c = 0; c < cols; c++) {
        const x = xa + c * dx;
        const h = coastHeight(x, z);
        // Kıyı şeridi suyun hafif altında: görünen kıyı çizgisi suyun piksel bazlı yumuşak kenarı olur
        // (yoksa zeminin sudan çıktığı çizgi ızgara adımlarıyla tırtıklı görünüyordu).
        const y = landDist(x, z) < COAST_SINK ? Math.min(h, -0.04) : h;
        positions.push(x, y, z);
        if (flat) {
          normals.push(0, 1, 0);
          uvs2.push((x + BAKE_HW) / GROUND_W, (z - zAlb) / GROUND_L);
        } else {
          const col = groundColor(x, z, h);
          colors.push(col[0], col[1], col[2], 1);
        }
        if (kind === 'ground') uvs.push((x + BAKE_HW) / (2 * BAKE_HW), (z + y * BAKE_LEAN - z0 + BAKE_PAD_LO) / BAKE_SPAN);
      }
    }
    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < cols - 1; c++) {
        const a = r * cols + c;
        const b = a + 1;
        const d = a + cols;
        const e = d + 1;
        indices.push(a, b, d, b, e, d);
      }
    }
    const vd = new VertexData();
    vd.positions = positions;
    vd.indices = indices;
    if (flat) {
      vd.uvs2 = uvs2;
      vd.normals = normals;
    } else {
      vd.colors = colors;
      VertexData.ComputeNormals(positions, indices, normals);
      vd.normals = normals;
    }
    if (kind === 'ground') vd.uvs = uvs;
    const m = new Mesh(name, this.scene);
    vd.applyToMesh(m);
    m.material = flat ? this.bakeMat : vertexColorMat(this.scene, 0.04, 8);
    m.isPickable = false;
    return m;
  }

  /**
   * Menü kamerası zemine yandan bakar ve pişen şeridin dışını görür (Water.setWide ile aynı sorun). Açıkken pişmiş her parçaya
   * uzatma kurulur (kare başına en çok bir), kapanınca silinir: oyunda çizim ve bellek yükü yok.
   */
  setWide(on: boolean): void {
    this.wideOn = on;
    for (const c of this.chunks.values()) {
      if (on && c.baked && !c.wide) {
        c.wide = this.wideMesh(c);
        return;
      }
      if (!on && c.wide) {
        c.wide.dispose();
        c.wide = null;
        for (const s of c.sides) s.setEnabled(true);
      }
    }
  }

  /** Parçanın kara tarafındaki kenarlarından dışarı doğru pişmiş dokuyu ileri geri aynalar: ek yeri ve renk farkı olmaz. */
  private wideMesh(c: Chunk): Mesh {
    const z0 = c.index * CHUNK_L;
    const rows = Math.round(CHUNK_L / STEP_Z) + 1;
    const vd = new VertexData();
    const positions: number[] = [];
    const colors: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    for (const [i, side] of [-1, 1].entries()) {
      const base = positions.length / 3;
      const strip = c.sides[i]!;
      const pos = strip.getVerticesData('position')!;
      const sea = coastX(z0) > side * BAKE_HW;
      // bu kenar açık deniz: uzatmayı su yapar
      if (sea && !pos.some((x, k) => k % 3 === 0 && landDist(x, pos[k + 2]!) > 0)) continue;
      strip.setEnabled(false);
      if (sea) {
        // kenarı aşan ada: şeridin kendi biçimi kalır, üstüne doku aynalanır
        for (let k = 0; k < pos.length; k += 3) {
          const z = pos[k + 2]!;
          const x = side * 2 * BAKE_HW - pos[k]!;
          positions.push(pos[k]!, pos[k + 1]!, z);
          colors.push(1, 1, 1, 1);
          uvs.push((x + BAKE_HW) / (2 * BAKE_HW), (z + coastHeight(x, z) * BAKE_LEAN - z0 + BAKE_PAD_LO) / BAKE_SPAN);
        }
        for (const v of strip.getIndices()!) indices.push(base + v);
        continue;
      }
      // aynalanan bant: kumsaldan (yoksa karşı kenardan) bu kenara kadar
      const band = (z: number) => Math.min(2 * BAKE_HW, Math.max(8, BAKE_HW - coastX(z) - BEACH_W - COAST_SINK));
      const n = Math.ceil(band(z0) / 4);
      const cols = n * Math.ceil((WIDE_X - BAKE_HW) / band(z0)) + 1;
      for (let r = 0; r < rows; r++) {
        const z = z0 + (r * CHUNK_L) / (rows - 1);
        const w = band(z);
        for (let k = 0; k < cols; k++) {
          const t = (k / n) % 2;
          const x = side * (BAKE_HW - w * (t > 1 ? 2 - t : t));
          const y = coastHeight(x, z);
          const out = BAKE_HW + (w * k) / n;
          const f = Math.max(0, Math.min(1, (WIDE_X - out) / (WIDE_X - WIDE_FADE)));
          positions.push(side * out, y, z);
          colors.push(1, 1, 1, f * f * (3 - 2 * f));
          uvs.push((x + BAKE_HW) / (2 * BAKE_HW), (z + y * BAKE_LEAN - z0 + BAKE_PAD_LO) / BAKE_SPAN);
          if (r && k) {
            const e = base + r * cols + k;
            const [a, b] = side > 0 ? [e - 1, e] : [e, e - 1];
            indices.push(a - cols, b - cols, a, b - cols, b, a);
          }
        }
      }
    }
    vd.positions = positions;
    vd.colors = colors;
    vd.uvs = uvs;
    vd.indices = indices;
    const m = new Mesh(`groundWide_${c.index}`, this.scene);
    if (indices.length) vd.applyToMesh(m);
    m.material = c.mat;
    m.hasVertexAlpha = true;
    // saydam katmanda ilk: su ve efektler üstüne çizilir
    m.alphaIndex = 0;
    m.isPickable = false;
    m.freezeWorldMatrix();
    m.layerMask = this.swapping ? 0 : MAIN_LAYER;
    this.onGroundCreated(m);
    return m;
  }

  /** Parçayı tek seferde kurar (açılış/reset: yükleme ekranı varken). */
  private buildChunk(index: number): Chunk {
    const gen = this.chunkSteps(index);
    let r = gen.next();
    while (!r.done) r = gen.next();
    return r.value;
  }

  /**
   * Parça kurulumu adım adım: her `yield` bir kare bölme noktasıdır. Oyunda update() kare başına ~BUILD_BUDGET_MS
   * kadar adım ilerletir; telefonda tek karede kurulum 40 ms sürüyordu (5 zemin ağı ~19 ms + canlı dekor kopyaları ~21 ms).
   */
  private *chunkSteps(index: number): Generator<void, Chunk> {
    const z0 = index * CHUNK_L;
    const zAlb = z0 - EDGE_MARGIN;
    const ground = this.groundMesh(`ground_${index}`, z0, -BAKE_HW, BAKE_HW, 'ground', CHUNK_L, zAlb);
    ground.receiveShadows = true;
    // pişene kadar ana kamerada görünmez
    ground.layerMask = BAKE_LAYER;
    yield;
    const sides = [
      this.groundMesh(`groundL_${index}`, z0, X_MIN, -BAKE_HW, 'side'),
      this.groundMesh(`groundR_${index}`, z0, BAKE_HW, X_MAX, 'side'),
    ];
    for (const s of sides) {
      s.freezeWorldMatrix();
      s.layerMask = this.swapping ? 0 : MAIN_LAYER;
    }
    ground.freezeWorldMatrix();
    yield;
    const skirts = [
      this.groundMesh(`skirtLo_${index}`, z0 - EDGE_MARGIN, -BAKE_HW, BAKE_HW, 'skirt', EDGE_MARGIN, zAlb),
      this.groundMesh(`skirtHi_${index}`, z0 + CHUNK_L, -BAKE_HW, BAKE_HW, 'skirt', EDGE_MARGIN, zAlb),
    ];
    for (const k of skirts) {
      k.layerMask = BAKE_LAYER;
      k.receiveShadows = true;
      k.freezeWorldMatrix();
    }
    yield;
    // zemin verisi: birkaç ms'lik iki CPU adımı (oyunda kare başına bir adım, açılışta hepsi birden)
    const data: Partial<GroundData> = { index };
    const prep = [
      () => {
        data.terr = buildTerrainBytes(index, this.lights.sun.direction);
      },
      () => {
        data.zone = buildZoneBytes(index);
        Object.assign(data, buildLayoutData(index));
      },
    ];

    // komşu parçaların kenara taşan dekoru da çizilsin (ağaç tepeleri sınırda kesilmesin)
    const tDec = PERF_ON ? performance.now() : 0;
    const own = this.decorMatrices(index);
    const prev = this.decorMatrices(index - 1);
    const next = this.decorMatrices(index + 1);
    const lo = z0 - EDGE_MARGIN;
    const hi = z0 + CHUNK_L + EDGE_MARGIN;
    const decor = {} as Record<DecorKind, Float32Array[]>;
    for (const k of DECOR_KINDS) {
      const far = LONG_KINDS.has(k) ? LONG_MARGIN - EDGE_MARGIN : 0;
      decor[k] = own[k].map((list, vi) => {
        const out = list.slice();
        for (const src of [prev[k][vi]!, next[k][vi]!]) {
          for (let i = 0; i < src.length; i += 16) {
            const z = src[i + 14]!;
            if (z > lo - far && z < hi + far) for (let j = 0; j < 16; j++) out.push(src[i + j]!);
          }
        }
        return new Float32Array(out);
      });
    }
    if (PERF_ON) perf.section('terrain.build.decor', performance.now() - tDec);
    yield;
    const tLive = PERF_ON ? performance.now() : 0;
    // canlı dekor: denizdekiler ve (melez zeminde) uzun nesneler; her parça kendi kopyasıyla çizilir
    // (parça dışı kalınca bütün olarak ekrandan elenir)
    const live: Mesh[] = [];
    const crushable: CrushGroup[] = [];
    const shadowOnly = {} as Record<DecorKind, Float32Array[]>;
    for (const k of DECOR_KINDS) {
      if (!this.isLive(k)) continue;
      // denizdekiler: LOD varsa onu, yoksa asıl modeli kullan (her zaman canlı)
      const lod = this.lods[k];
      const src = lod?.length === this.bases[k].length ? lod : this.bases[k];
      for (let vi = 0; vi < src.length; vi++) {
        const variant = src[vi]!;
        // yalnızca bu parçanın kendi nesneleri (komşudan taşanlar o parçada çizilir)
        const data = new Float32Array(own[k][vi] ?? []);
        if (!data.length) continue;
        // evler tank ezince, binalar üstüne kara hedefi doğunca tek tek gizlenir: tamponu güncellenebilir tutulur
        const crush = FACADE_KINDS.has(k) || BUILDING_LIVE_KINDS.has(k) ? { kind: k, data, meshes: [] as Mesh[], crushed: new Set<number>() } : null;
        if (crush) crushable.push(crush);
        for (const base of variant) {
          const m = base.clone(`${base.name}_live_${index}`) as Mesh;
          // thin instance tamponu geometriye yazılır: klon geometriyi paylaşmasın
          m.makeGeometryUnique();
          m.setEnabled(true);
          m.isVisible = true;
          m.layerMask = this.swapping ? 0 : MAIN_LAYER;
          // Canlı binalar/iskeleler ortak gölge haritasını örneklemez: gölge haritası yalnızca arazi pişirmede kullanılır.
          // (Zemine düşen bina gölgeleri zaten tam detaylı modelden zemine pişmiştir; canlı receiveShadows parça eklenip
          // silindikçe 170 birimlik ışık çerçevesi zıpladığı için ev/iskele yüzeylerinde periyodik kararma-aydınlanma yapıyordu.)
          m.receiveShadows = false;
          // türbin rotoru: kendi tamponu (gövdeyle paylaşılmaz), her kare döndürülerek güncellenir
          const hub = base.metadata?.spinHub as Vector3 | undefined;
          const spin = hub ? { hub, axis: base.metadata.spinAxis as Vector3, base: data, buf: data.slice() } : null;
          if (spin) this.spinners.set(m, spin);
          m.thinInstanceSetBuffer('matrix', spin ? spin.buf : data, 16, !crush && !spin);
          m.thinInstanceRefreshBoundingInfo();
          if (FLOAT_KINDS.has(k)) {
            m.metadata = { ...(m.metadata ?? {}), floatPh: index * 1.7 };
            this.floaters.add(m);
          } else m.freezeWorldMatrix();
          crush?.meshes.push(m);
          // dekor malzemesinin emissive'i (pişirme ışığı için) parlama katmanında evleri beyaza boğuyordu
          this.onGroundCreated(m);
          live.push(m);
          // her kopya (makeGeometryUnique tamponları kopyalar) ayrı bir adım
          yield;
        }
      }
      if (!SEA_LIVE_KINDS.has(k) && !FLOAT_KINDS.has(k)) shadowOnly[k] = decor[k];
      decor[k] = decor[k].map(() => new Float32Array(0));
    }
    if (PERF_ON) perf.section('terrain.build.live', performance.now() - tLive);
    const tLis = PERF_ON ? performance.now() : 0;
    if (this.swapping) this.late.set(index, own);
    else this.chunkListener?.onChunkBuilt(index, own);
    if (PERF_ON) perf.section('terrain.build.listener', performance.now() - tLis);
    return { index, ground, sides, skirts, prep, data, decor, shadowOnly, live, crushable, wide: null, tex: null, mat: null, baked: false, stage: null, bakeStep: 0, strip: 0, strips: 1 };
  }

  // ------------------------------------------------------------ pişirme

  /**
   * Düz yukarı bakan zemine düşen toplam ışık (güneş + hemisferik), doğrusal RGB. Albedo bununla bölünür:
   * albedo gama uzayında üretilir (shader sonu); pişirme ışıkları S ile kısıp 1/S ile açar, MATERYAL çıkışı doğrusala çevirir.
   */
  private groundLight(): [number, number, number] {
    const { sun, hemi } = this.lights;
    const ndl = Math.max(0, -sun.direction.normalizeToNew().y);
    const t = 0.5 + 0.5 * hemi.direction.normalizeToNew().y;
    const ch = (s: number, hd: number, hg: number) => sun.intensity * ndl * s + hemi.intensity * (hd * t + hg * (1 - t));
    return [
      ch(sun.diffuse.r, hemi.diffuse.r, hemi.groundColor.r),
      ch(sun.diffuse.g, hemi.diffuse.g, hemi.groundColor.g),
      ch(sun.diffuse.b, hemi.diffuse.b, hemi.groundColor.b),
    ];
  }

  /**
   * Pişirme güneşi: Bozkır'da yükselme açısı STEPPE_SUN_TAN'ın altındaysa güneş aynı yönden dikleştirilir (yalnız pişirmede;
   * canlı düşman ve dekor gerçek güneşle aydınlanır). Önceki yönü döndürür: çağıran pişirme bitince geri yükler.
   */
  private bakeSun(): Vector3 {
    const sun = this.lights.sun;
    const prev = sun.direction;
    if (!this.steppe) return prev;
    const d = prev.normalizeToNew();
    const hor = Math.hypot(d.x, d.z);
    if (-d.y >= STEPPE_SUN_TAN * hor) return prev;
    sun.direction = new Vector3(d.x, -STEPPE_SUN_TAN * hor, d.z);
    return prev;
  }

  /** ortak taban tamponlarının şu an kendisine yüklendiği parça (aynı anda tek parça sahnelenir) */
  private stagedFor: Chunk | null = null;

  /**
   * Parçanın taban yükleme planı: etkin/gölge/leke listeleri (eski sırayla) ve tür/varyant başına yükleme adımları.
   * Sınır kutusu yalnızca gölge haritasına giren meshlerde yenilenir (ışık çerçevesi renderList sınırlarından hesaplanır);
   * leke tabanları ve dokuya çizim sınır kutusuna bakmaz (RTT renderList'inde frustum elemesi yok, ayrıca alwaysSelectAsActiveMesh açık).
   */
  private planStage(c: Chunk): BakeStage {
    const stage: BakeStage = { steps: [], active: [], casters: [], blobs: [] };
    const load = (meshes: Mesh[], blob: Mesh | null | undefined, data: Float32Array, into: Mesh[]) => {
      stage.steps.push((tm) => {
        const t0 = PERF_ON ? performance.now() : 0;
        for (const m of meshes) m.thinInstanceSetBuffer('matrix', data, 16, false);
        blob?.thinInstanceSetBuffer('matrix', data, 16, false);
        const t1 = PERF_ON ? performance.now() : 0;
        for (const m of meshes) m.thinInstanceRefreshBoundingInfo();
        if (PERF_ON) {
          tm.buf += t1 - t0;
          tm.bnd += performance.now() - t1;
        }
      });
      for (const m of meshes) into.push(m);
    };
    for (const k of DECOR_KINDS) {
      this.bases[k].forEach((variant, vi) => {
        const data = c.decor?.[k][vi];
        if (!data || !data.length) return;
        const blob = this.blobs[k]?.[vi];
        const useBlob = blob && this.opts.blob ? blob : null;
        load(variant, useBlob, data, stage.active);
        if (useBlob) stage.blobs.push(useBlob);
      });
    }
    // canlı çizilen uzun nesneler: dokuya girmez, ama gölgeleri ve taban lekeleri zemine pişer
    for (const [k, lists] of Object.entries(c.shadowOnly ?? {}) as [DecorKind, Float32Array[]][]) {
      this.bases[k].forEach((variant, vi) => {
        const data = lists[vi];
        if (!data?.length) return;
        const blob = this.blobs[k]?.[vi];
        const useBlob = blob && this.opts.blob ? blob : null;
        load(variant, useBlob, data, stage.casters);
        if (useBlob) stage.blobs.push(useBlob);
      });
    }
    return stage;
  }

  /**
   * Hazırsa parçayı pişirir. Dönüş: bu çağrıda kare bütçesi harcandı mı (hazırlık adımı ya da pişirme).
   * Shader'lar derlenmemişse false döner, sonraki karede yeniden denenir.
   * @param burst açılış/reset: tüm hazırlık adımları aynı çağrıda biter; oyunda kare başına tek adım.
   */
  private tryBake(c: Chunk, burst: boolean): boolean {
    if (c.prep.length) {
      const tP = PERF_ON ? performance.now() : 0;
      if (!burst) {
        c.prep.shift()!();
        if (PERF_ON) perf.section('bake.prep', performance.now() - tP);
        return true;
      }
      while (c.prep.length) c.prep.shift()!();
      if (PERF_ON) perf.section('bake.prep', performance.now() - tP);
    }
    // ortak modellere tampon yükleme (oyunda kareye yayılır, açılışta hepsi birden); tabanlar hâlâ kapalı
    if (!burst && this.stagedFor && this.stagedFor !== c) return false; // aynı anda tek parça sahnelenir
    if (this.stagedFor !== c || !c.stage) {
      c.stage = this.planStage(c);
      this.stagedFor = c;
    }
    if (c.stage.steps.length) {
      const tS0 = PERF_ON ? performance.now() : 0;
      const t0 = performance.now();
      const tm = { buf: 0, bnd: 0 };
      while (c.stage.steps.length) {
        c.stage.steps.shift()!(tm);
        if (!burst && performance.now() - t0 >= STAGE_BUDGET_MS) break;
      }
      if (PERF_ON) {
        perf.section('bake.buffers', tm.buf);
        perf.section('bake.bounds', tm.bnd);
        perf.section('bake.setup', performance.now() - tS0);
      }
      if (!burst) return true;
    }
    // son kare: yalnız bitiş (malzeme, temizlik); çizim önceki karede yapıldı
    if (c.bakeStep === 3) {
      const tF = PERF_ON ? performance.now() : 0;
      this.finishBake(c);
      if (PERF_ON) perf.section('bake.finish', performance.now() - tF);
      return true;
    }
    if (!this.albedo.isReady()) return false;
    const L = this.lights;
    const sm = L.shadows.getShadowMap();
    const z0 = c.index * CHUNK_L;
    if (!c.tex) {
      const pooled = this.rttPool.pop();
      if (pooled) {
        // havuzdan: boyut/ayar hazır; renderList parça kurulurken aşağıda atanır
        pooled.renderList = [];
        c.tex = pooled;
        if (PERF_ON) perf.count('bake.rttReuse');
      }
    }
    if (!c.tex) {
      const tR = PERF_ON ? performance.now() : 0;
      const tex = new RenderTargetTexture(
        `bake_${c.index}`,
        { width: Math.round(BAKE_HW * 2 * BAKE_PX), height: Math.round(BAKE_SPAN * BAKE_PX) },
        this.scene,
        { generateMipMaps: true, doNotChangeAspectRatio: true },
      );
      tex.wrapU = Texture.CLAMP_ADDRESSMODE;
      tex.wrapV = Texture.CLAMP_ADDRESSMODE;
      tex.anisotropicFilteringLevel = 8;
      tex.refreshRate = RenderTargetTexture.REFRESHRATE_RENDER_ONCE;
      tex.clearColor = new Color4(0, 0, 0, 1);
      // alt seviyeleri (mipmap) Babylon hedef çözülürken üretir; onAfterRender'da ayrıca üretilmez: o gözlem hazırlık denetiminde de
      // çalışıyor, denetlenen her ağ için dokunun tüm seviyelerini yeniden üretip GPU'yu yığıyordu (parça başına 6-20 kez)
      tex.activeCamera = this.bakeCam;
      tex.customIsReadyFunction = bakeMeshReady;
      c.tex = tex;
      if (PERF_ON) perf.section('bake.rttCreate', performance.now() - tR);
    }
    // adım 1 (oyunda): zemin albedo geçişi ayrı karede çizilir; gölge haritası + pişirme RTT + mipmap sonraki kareye kalır
    if (!burst && c.bakeStep === 1) {
      const tA = PERF_ON ? performance.now() : 0;
      if (c.strip === 0) {
        c.strips = Math.max(1, TUNE.albedoStrips);
        const sunDir = this.bakeSun();
        const lf = this.groundLight();
        L.sun.direction = sunDir;
        const D = DECOR_DEFAULTS;
        this.albedo.render(
          c.data as GroundData,
          [1 / Math.max(0.2, lf[0]), 1 / Math.max(0.2, lf[1]), 1 / Math.max(0.2, lf[2])],
          [this.opts.grass / D.grass, this.opts.sand / D.sand, this.opts.pebbles / D.pebbles],
          BAKE_LIGHT_SCALE,
          this.grade,
          this.steppe ? 1 : this.forest ? 2 : 0,
          c.strips,
          this.groundKind,
        );
      }
      // kare başına bir şerit; parça ekrana girene kadar kalan kare yetmiyorsa daha çok, ekrandaysa hepsi
      const frames = (z0 - this.anchor - BAKE_VISIBLE_DZ) / Math.max(1e-3, this.anchorStep) - BAKE_TAIL_FRAMES;
      const left = c.strips - c.strip;
      const n = c.strips === 1 ? 0 : this.swapping ? 1 : frames < 1 ? left : Math.ceil(left / frames);
      for (let i = 0; i < n; i++) this.albedo.strip(c.strip++, c.strips);
      if (PERF_ON) perf.section('bake.albedo', performance.now() - tA);
      if (n === left || c.strips === 1) c.bakeStep = 2;
      return true;
    }
    const tS = PERF_ON ? performance.now() : 0;
    const st = c.stage!;
    const { active, casters, blobs } = st;
    // ortak tabanlar yalnızca bu karede etkinleşir (tamponlar sahneleme adımlarında yüklendi), pişince kapanır
    this.bakeCam.position.set(0, BAKE_CAM_Y, z0 + BAKE_MID);
    this.bakeCam.setTarget(new Vector3(0, 0, z0 + BAKE_MID));
    this.bakeCam.computeWorldMatrix();
    for (const m of active) m.setEnabled(true);
    for (const m of casters) m.setEnabled(true);
    for (const m of blobs) m.setEnabled(true);
    const disableBases = () => {
      for (const m of active) m.setEnabled(false);
      for (const m of casters) m.setEnabled(false);
      for (const m of blobs) m.setEnabled(false);
    };
    // taban gölgeleri gölge haritasına girmez (yalnızca dokuya çizilir)
    c.tex.renderList = [c.ground, ...c.skirts, ...blobs, ...active];
    if (sm) sm.renderList = [...active.filter((m) => !m.metadata?.flat), ...casters];
    const tRd = PERF_ON ? performance.now() : 0;
    // hazırlık denetimi bir kez geçince sonraki karede tekrarlanmaz (aynı ağlar, aynı malzemeler)
    const ready = c.bakeStep === 2 || (this.freshReady(c.tex, burst) && !(sm && !this.freshReady(sm, burst)));
    if (PERF_ON) perf.section('bake.ready', performance.now() - tRd);
    if (!ready) {
      if (sm) sm.renderList = [];
      disableBases();
      if (PERF_ON) {
        perf.section('bake.setup', performance.now() - tS);
        perf.count('bake.notReady');
      }
      // oyunda denetim kareye yayılır: bu karenin bütçesi harcandı
      return !burst;
    }
    if (PERF_ON) perf.section('bake.setup', performance.now() - tS);
    // oyunda: denetim, albedo, gölge+pişirme ve bitiş ayrı karelerde (tek karede GPU yığılması olmasın)
    if (!burst && c.bakeStep === 0) {
      c.bakeStep = 1;
      if (sm) sm.renderList = [];
      disableBases();
      return true;
    }

    // oyunda çizim karelere bölünür: gölge haritası, sonra dokuya BAKE_SLICE'lık dilimler; saydamlar (taban lekeleri) en sonda
    let pass: AbstractMesh[] | undefined;
    if (!burst) {
      if (!st.passes) {
        const all = c.tex.renderList as AbstractMesh[];
        const clear = (m: AbstractMesh): boolean => !!m.material?.needAlphaBlendingForMesh(m);
        const order = [...all.filter((m) => !clear(m)), ...all.filter(clear)];
        st.passes = [[]];
        for (let i = 0; i < order.length; i += BAKE_SLICE) st.passes.push(order.slice(i, i + BAKE_SLICE));
      }
      pass = st.passes.shift()!;
    }

    const s = this.scene;
    const sunI = L.sun.intensity;
    const hemiI = L.hemi.intensity;
    const fogD = s.fogDensity;
    // pişirme güneşi (Bozkır'da dikleştirilmiş) albedo, gölge haritası ve doku çiziminde aynı; sonunda geri yüklenir
    const sunDir = this.bakeSun();
    // burst (açılış/perde): albedo aynı çağrıda çizilir; oyunda adım 1'de çizildi
    if (burst) {
      const lf = this.groundLight();
      const D = DECOR_DEFAULTS;
      const tA = PERF_ON ? performance.now() : 0;
      this.albedo.render(
        c.data as GroundData,
        [1 / Math.max(0.2, lf[0]), 1 / Math.max(0.2, lf[1]), 1 / Math.max(0.2, lf[2])],
        [this.opts.grass / D.grass, this.opts.sand / D.sand, this.opts.pebbles / D.pebbles],
        BAKE_LIGHT_SCALE,
        this.grade,
        this.steppe ? 1 : this.forest ? 2 : 0,
        1,
        this.groundKind,
      );
      if (PERF_ON) perf.section('bake.albedo', performance.now() - tA);
    }
    s.fogDensity = 0;
    L.sun.intensity = sunI * BAKE_LIGHT_SCALE;
    L.hemi.intensity = hemiI * BAKE_LIGHT_SCALE;
    if (sm) {
      // gölge ışığının çerçevesi bu parçanın dekoruna otursun (önbellekteki matrisi geçersiz kıl)
      (L.shadows as unknown as { _currentRenderId: number })._currentRenderId = -1;
      if (!pass?.length) {
        const tSm = PERF_ON ? performance.now() : 0;
        sm.render();
        if (PERF_ON) perf.section('bake.shadow', performance.now() - tSm);
      }
    }
    const left = st.passes?.length ?? 0;
    if (!pass || pass.length) {
      const tT = PERF_ON ? performance.now() : 0;
      if (pass) {
        // dilimler aynı dokuya üst üste çizilir: yalnız ilki temizler, mipmap'i yalnız sonuncu üretir
        c.tex.skipInitialClear = !pass.includes(c.ground);
        c.tex.renderList = pass;
      }
      // havuzdan gelen doku yarıda kalmış dilimden kapalı dönebilir: tek seferlik pişirmede hep açık
      c.tex.getInternalTexture()!.generateMipMaps = !pass || left === 0;
      const restoreVignette = flattenVignette(s.imageProcessingConfiguration);
      c.tex.render();
      restoreVignette();
      c.tex.skipInitialClear = false;
      if (PERF_ON) perf.section('bake.tex', performance.now() - tT);
    }
    const tF = PERF_ON ? performance.now() : 0;
    s.fogDensity = fogD;
    L.sun.intensity = sunI;
    L.hemi.intensity = hemiI;
    L.sun.direction = sunDir;
    if (sm) sm.renderList = [];
    disableBases();
    if (PERF_ON) perf.section('bake.finish', performance.now() - tF);
    if (!burst) {
      if (!left) c.bakeStep = 3;
      return true;
    }
    this.finishBake(c);
    return true;
  }

  /**
   * Hazırlık denetimini yalnız bu hedefte henüz geçmemiş mesh'lerle yapar. Ortak dekor tabanları her parçada aynı
   * (malzeme durumu render geçişi = hedef başına tutulur, derlenen shader'lar PersistentMode ile kalır): telefonda her
   * parçanın denetim karesi ~10 ms (bake.ready) ile kare kaçırıyordu; artık yalnız yeni zemin/etek ağları denetlenir.
   * Yeni hedefte hepsi yeni sayılır (tek karede ~22 ms): oyunda kare başına STAGE_BUDGET_MS kadarı denetlenir, kalan sonraki karede.
   */
  private freshReady(rt: RenderTargetTexture, burst: boolean): boolean {
    let ok = this.readyOk.get(rt);
    if (!ok) this.readyOk.set(rt, (ok = new WeakSet()));
    const all = rt.renderList ?? [];
    const fresh = all.filter((m) => !ok.has(m));
    if (!fresh.length) return true;
    let ready = true;
    const t0 = performance.now();
    for (const m of fresh) {
      if (!burst && performance.now() - t0 >= STAGE_BUDGET_MS) {
        ready = false;
        break;
      }
      rt.renderList = [m];
      if (rt.isReadyForRendering()) ok.add(m);
      else ready = false;
    }
    rt.renderList = all;
    return ready;
  }

  /**
   * Gölgeli pişirme ve canlı dekor shader'larını açılışta derlemeye verir (update'ten sonra, pişmemiş parça varken). Gölge
   * düşüren ya da dokulu ilk dekor harita ortasında gelince (3-3'te d387, 2-7'de d187) bu varyantlar oyunda derleniyordu;
   * gölge düşüreni hiç olmayan deniz parçasının gölgesiz zemini de (2-10, d81).
   */
  precompile(): void {
    const sm = this.lights.shadows.getShadowMap();
    const c = [...this.chunks.values()].find((x) => !x.baked && x.skirts.length);
    if (!sm || !c) return;
    // modellerin malzemeleri yalnız dokulu / dokusuz ayrılır: birer temsilci yeter
    const reps = new Map<boolean, Mesh>();
    for (const k of DECOR_KINDS) {
      if (FLAT_KINDS.has(k)) continue;
      for (const m of this.bases[k].flat()) if (m.material !== this.baseMat) reps.set(!!m.material?.getActiveTextures().length, m);
    }
    const one = new Float32Array(Matrix.Identity().asArray());
    // malzeme durumu hedef başına önbellekte: gölgesiz ve gölgeli denetim ayrı hedefte
    const [bare, shaded] = [0, 1].map((i) => {
      const rt = new RenderTargetTexture(`bakeWarm${i}`, 16, this.scene);
      rt.activeCamera = this.bakeCam;
      rt.customIsReadyFunction = bakeMeshReady;
      return rt;
    }) as [RenderTargetTexture, RenderTargetTexture];
    const check = (rt: RenderTargetTexture, list: AbstractMesh[]): void => {
      for (const x of list) {
        rt.renderList = [x];
        rt.isReadyForRendering();
      }
    };
    sm.renderList = [];
    check(bare, [c.ground, ...c.skirts]);
    for (const m of reps.values()) {
      m.thinInstanceSetBuffer('matrix', one, 16, false);
      m.setEnabled(true);
      sm.renderList = [m];
      sm.isReadyForRendering();
      check(shaded, [m, c.ground, ...c.skirts]);
      m.setEnabled(false);
      const live = m.clone('liveWarm');
      live.makeGeometryUnique();
      live.layerMask = MAIN_LAYER;
      live.receiveShadows = false;
      live.thinInstanceSetBuffer('matrix', one, 16, true);
      void live.material!
        .forceCompilationAsync(live, { useInstances: true })
        .catch(() => undefined)
        .finally(() => live.dispose());
    }
    sm.renderList = [];
    bare.dispose();
    shaded.dispose();
  }

  /** hedef → hazırlık denetimini geçmiş mesh'ler (reset'te temizlenir: tema/ayar değişince yeniden denetlenir) */
  private readyOk = new WeakMap<RenderTargetTexture, WeakSet<AbstractMesh>>();

  /**
   * Perde altı ilk çizim: açılıştaki parçalarda olmayabilen çizimler. Yan zemin uzatması (groundWide) köşe saydamlığıyla
   * ayrı varyanttır; canlı dekor harita ortasında gelebilir (2-7'de türbin, d503).
   */
  warm(w: WarmDraw): void {
    const c = [...this.chunks.values()].find((x) => x.mat);
    if (!c) return;
    const m = MeshBuilder.CreateGround('wideWarm', { width: 1, height: 1 }, this.scene);
    m.setVerticesData('color', new Float32Array(16).fill(1));
    m.hasVertexAlpha = true;
    m.material = c.mat;
    w.show(m);
    w.after(() => m.dispose());
    // canlı dekor (ev, iskele, türbin): dokulu ve dokusuz malzemeden birer temsilci
    const reps = new Map<boolean, Mesh>();
    for (const k of DECOR_KINDS) if (this.isLive(k)) for (const b of (this.lods[k] ?? this.bases[k]).flat()) reps.set(!!b.material?.getActiveTextures().length, b);
    for (const b of reps.values()) {
      const live = b.clone('liveWarm') as Mesh;
      live.makeGeometryUnique();
      live.setEnabled(true);
      live.layerMask = MAIN_LAYER;
      live.receiveShadows = false;
      live.thinInstanceSetBuffer('matrix', new Float32Array(w.matrix().asArray()), 16, true);
      w.show(live);
      w.after(() => live.dispose());
    }
  }

  /** Pişmiş dokuyu zemine bağlar, pişirme artıklarını temizler. */
  private finishBake(c: Chunk): void {
    const s = this.scene;
    c.stage = null;
    this.stagedFor = null;
    c.decor = null;
    c.shadowOnly = null;
    c.tex!.renderList = [];
    for (const k of c.skirts) k.dispose();
    c.skirts = [];
    c.data = null;

    // Işıksız gösterim. StandardMaterial ışıksızken renk = clamp(emissive) × diffuse doku × level;
    // emissive beyaz, doku seviyesi pişirmedeki kısmayı geri açar (1'in üstüne çıkabilir, ton eşleme sonra yapılır).
    const mat = new StandardMaterial(`baked_${c.index}`, s);
    mat.disableLighting = true;
    mat.diffuseColor = Color3.White();
    mat.specularColor = Color3.Black();
    mat.emissiveColor = Color3.White();
    mat.diffuseTexture = c.tex;
    c.mat = mat;
    c.ground.material = mat;
    c.ground.receiveShadows = false;
    c.ground.layerMask = this.swapping ? 0 : MAIN_LAYER;
    this.onGroundCreated(c.ground);
    c.tex!.level = 1 / BAKE_LIGHT_SCALE;
    c.baked = true;
    c.bakeStep = 0;
  }

  // ------------------------------------------------------------ dekor

  /** Parçanın dekor yerleşimi: tür → varyant → örnek matrisleri. Deterministik (parça indeksine bağlı). */
  private decorMatrices(index: number): Record<DecorKind, number[][]> {
    const hit = this.decorCache.get(index);
    if (hit) return hit;
    const mats = this.placeDecor(index);
    this.decorCache.set(index, mats);
    return mats;
  }

  private clearDecorCache(): void {
    this.decorCache.clear();
    this.layoutCache.clear();
  }

  /** parçanın ortak yerleşimi (yapılar, ağaçlar); çakışma ızgarasını placeDecor sürdürdüğü için parça başına bir kez kullanılır */
  private layoutOf(index: number): ChunkLayout {
    let l = this.layoutCache.get(index);
    if (!l) {
      const M = this.mul;
      l = chunkLayout(index, { village: M.village, rocks: M.rocks, trees: M.trees, conifer: M.conifer, biome: this.biome, clearings: this.clearings }, this.opts.bigScale);
      this.layoutCache.set(index, l);
    }
    return l;
  }

  private placeDecor(index: number): Record<DecorKind, number[][]> {
    const z0 = index * CHUNK_L;
    // çalı/kaya/kayık akışı; ağaçlar shared'da (landmarks.ts placeTrees, ayrı rastgele akış)
    const rng = new Rng(7001 + index * 7919);
    const mats = Object.fromEntries(DECOR_KINDS.map((k) => [k, this.bases[k].map(() => [] as number[])])) as Record<DecorKind, number[][]>;
    const S = this.opts.bigScale;
    const M = this.mul;
    let solids: Landmark[] = [];
    /**
     * Kaya modelleri yassıdır: yüksekliğe ölçeklenince yarıçapları 8 birimi bulur. Ev, yapı, üs, tarla, ray ya da nehrin
     * üstüne taşan kaya sığana kadar küçülür; çok küçülecekse konmaz (0 döner).
     */
    const rockFit = (x: number, z: number, s: number, r1: number): number => {
      for (const k of [1, 0.8, 0.6, 0.45, 0.3, 0.2]) {
        const r = r1 * s * k;
        if (r < ROCK_MIN_R) return k === 1 ? s : 0;
        if (solids.some((l) => (l.cx - x) ** 2 + (l.cz - z) ** 2 < (l.r + r) ** 2)) continue;
        if (propBlocks(x, z, r) || inBase(x, z, r) || featureAt(x, z, r) || fieldTypeAt(x, z, r)) continue;
        return s * k;
      }
      return 0;
    };
    const push = (k: DecorKind, x: number, y: number, z: number, rotY: number, s: number) => {
      if (BIG_KINDS.has(k)) s *= S;
      // varyant seçimi önce (rastgele akış eskisiyle aynı sırada): Bozkırda kaya boyu varyanta göre sınırlanır
      const list = mats[k];
      const r = rng.next();
      // modeli olmayan tür (ör. henüz cami eklenmemiş): yerleştirme yapılmaz
      if (!list.length) return false;
      const pick = Math.floor(r * list.length) % list.length;
      // yassı kaya (rock_2: 8,6 × 0,2) yalnız yatayda daralır; boyu da küçülünce toprakta kayboluyordu
      let r1 = k === 'rock' ? s * this.rockFit[pick]![this.steppe ? 1 : 0] : s;
      if (SHORE_KINDS.has(k)) {
        const [hx, hz] = this.halfSize[k][pick]!;
        const c = Math.cos(rotY);
        const n = Math.sin(rotY);
        // karaya doğru (landDist gradyanı) kaydır: deniz tarafındaki ucu su hattının gerisinde kalsın (kıvrımlı ada kıyısında birkaç adım)
        for (let i = 0; i < SHORE_STEPS; i++) {
          const dx = landDist(x + 0.5, z) - landDist(x - 0.5, z);
          const dz = landDist(x, z + 0.5) - landDist(x, z - 0.5);
          const l = Math.max(0.5, Math.hypot(dx, dz));
          const gx = dx / l;
          const gz = dz / l;
          // modelin kıyıya dik yöndeki yarı boyu
          const reach = (Math.abs(gx * c - gz * n) * hx + Math.abs(gx * n + gz * c) * hz) * r1;
          const need = SHORE_WET + reach - landDist(x, z);
          if (need <= 0) break;
          x += gx * need;
          z += gz * need;
        }
      }
      if (k === 'rock') {
        // yapıya, yola, tarlaya taşan kaya sığana kadar küçülür (boyu da aynı oranda) ya da konmaz
        const f = rockFit(x, z, r1, this.variantRadius(this.bases.rock[pick]!));
        if (f <= 0) return false;
        s *= f / r1;
        r1 = f;
      }
      const sy = k === 'chimney' && this.steppe ? s * STEPPE_CHIMNEY_TALL : s;
      const m = Matrix.Compose(new Vector3(r1, sy, r1), Quaternion.FromEulerAngles(0, rotY, 0), new Vector3(x, y, z));
      if (FACADE_KINDS.has(k)) {
        // Cephe eğimi: tabanı yerinde bırakıp çatıyı kameradan uzağa (+z) kaydırır (y → z kayması).
        // Kamera neredeyse tepeden (~70°) baktığı için evler yalnızca çatı görünüyordu; böylece ön duvarlar,
        // kapı ve pencereler ~50°'lik izometrik bakıştaki gibi görünür. Satır vektörü düzeni: her satırın z'sine k·y eklenir.
        const a = m.m;
        for (let row = 0; row < 3; row++) m.setRowFromFloats(row, a[row * 4]!, a[row * 4 + 1]!, a[row * 4 + 2]! + FACADE_SHEAR * a[row * 4 + 1]!, a[row * 4 + 3]!);
      }
      if (!OFF_GROUND_KINDS.has(k)) {
        // döşeme ve pist birbirinin üstüne biner: çağıranın verdiği yükseklik farkı (y) korunur
        seatOnGround(x, z, rotY, this.seatBases[k][pick]!, r1, seat, SEAT_KINDS.has(k), FLAT_KINDS.has(k) ? coastHeight(x, z) - y : undefined);
        shearToSeat(m, seat, FACADE_KINDS.has(k) ? FACADE_SHEAR : 0);
        m.setRowFromFloats(3, x, seat.y, z, 1);
      }
      // pişirme alanının dışındakiler hiç görünmez
      if (Math.abs(x) < BAKE_HW + 3) list[pick]!.push(...m.asArray());
      return true;
    };
    const has = (k: DecorKind) => mats[k].length > 0;
    /** tür ve ölçek için çakışma yarıçapı (k < 1: kenarlar biraz üst üste gelebilir) */
    const rad = (kind: DecorKind, s: number, k: number) => this.footprint[kind] * s * (BIG_KINDS.has(kind) ? S : 1) * k;
    /**
     * Yol, patika ve meydan + büyük yapılar (cami, kule, kayalık, batık) + köy evleri + AĞAÇLAR: shared/sim/landmarks.ts.
     * Sim kara birimlerinin engeli de AYNI listedir (tanklar yapı ayak izine ve ağaç tacına girmez); üst üste binme
     * ızgarası (`occ`, ağaçlar dahil) çalı/kaya için burada devam eder. Komşu parçanın kenara yakın nesneleri bilinmediği
     * için sınırda nadiren çakışma olabilir; parça içinde olmaz.
     */
    const { list: landmarks, occ, trees } = this.layoutOf(index);
    solids = [index - 1, index, index + 1].flatMap((i) => this.layoutOf(i).list).filter((l) => l.r > 0);
    for (const lm of landmarks) {
      // kubbeli ev modeli yoksa düz ev çizilir (ayak izi aynı kalır)
      const kind: DecorKind = lm.kind === 'houseDome' && !has('houseDome') ? 'house' : lm.kind;
      // kayalığın uzun kenarı kıyı boyunca (z) yatar: karaya kayınca sim engel dairesinden taşmaz
      push(kind, lm.x, lm.y, lm.z, kind === 'cliff' ? Math.PI / 2 + 0.25 * Math.sin(lm.rotY) : lm.rotY, lm.s);
    }
    // Düşman üsleri: beton döşeme, çevre duvarı (altta giriş), hangarların karşısında helikopter pisti.
    // Hangarlar yukarıdaki landmark listesinde (sim engeli).
    for (const b of terrainBases()) {
      if (b.z1 + 2 < z0 || b.z0 - 2 >= z0 + CHUNK_L) continue;
      const xa = b.x - b.w / 2;
      const nx = Math.max(1, Math.round(b.w / 4));
      const nz = Math.max(1, Math.round((b.z1 - b.z0) / 4));
      const tw = b.w / nx;
      const tl = (b.z1 - b.z0) / nz;
      for (let i = 0; i < nx; i++) {
        for (let j = 0; j < nz; j++) {
          const tx = xa + (i + 0.5) * tw;
          const tz = b.z0 + (j + 0.5) * tl;
          if (tz < z0 || tz >= z0 + CHUNK_L) continue;
          push('baseTile', tx, coastHeight(tx, tz) - 0.01, tz, 0, Math.max(tw, tl) / 4);
        }
      }
      // helikopter pisti: hangar sütununun karşısındaki kenara yakın, üssün ortasında
      const hz = (b.z0 + b.z1) / 2;
      const hx = b.x - b.side * (b.w / 2 - 4);
      if (hz >= z0 && hz < z0 + CHUNK_L) push('helipad', hx, coastHeight(hx, hz) + 0.02, hz, 0, 1);
      // duvar: yan kenarlar boydan boya, üst kenar tam, alt kenarda ortada 8 birimlik giriş
      const wall = (x: number, z: number, rot: number) => {
        if (z >= z0 && z < z0 + CHUNK_L) push('baseWall', x, coastHeight(x, z) - 0.02, z, rot, 1);
      };
      for (let z = b.z0 + 2; z < b.z1; z += 4) {
        wall(xa - 0.3, z, Math.PI / 2);
        wall(xa + b.w + 0.3, z, Math.PI / 2);
      }
      for (let x = xa + 2; x < xa + b.w; x += 4) {
        wall(x, b.z1 + 0.3, 0);
        if (Math.abs(x - b.x) > 4) wall(x, b.z0 - 0.3, 0);
      }
    }
    // Ağaçlar (zeytinlik sıraları, sahil palmiyesi, orman) da shared listeden: sim kara birimleri için taç dairesini engel sayar.
    // Tür shared'da seçilir; modeli yüklenmemiş tür yedeğe düşer (palmiye/servi yoksa zeytin, zeytin yoksa servi).
    // Bozkır (`flora`): yedek yalnız İç Anadolu ağaçlarından; hiçbiri yoksa ağaç çizilmez.
    const flora = terrainFlora();
    const forestFlora = FOREST_FLORA.has(flora);
    for (const t of trees) {
      const kind: DecorKind | undefined = has(t.kind) ? t.kind : forestFlora ? FOREST_TREE_FALLBACK.find(has) : flora ? STEPPE_TREE_FALLBACK.find(has) : has('olive') ? 'olive' : 'cypress';
      if (!kind) continue;
      push(kind, t.x, t.y, t.z, t.rotY, t.s);
    }

    // kasaba bölümünde köyler sıklaşır, birleşir ve kıyıdan daha içeriye yayılır
    // köy maskesi sim ile ortak (tanklar köye girmez)
    const isVillage = (x: number, z: number, d: number, h: number) => isVillageAt(x, z, undefined, d, h);

    // Bozkır çalısı: nehir boyunda ılgın, gerisinde alçak bozkır çalısı (modeli yoksa çalı); öbek öbek, tuz gölü kıyısında sık
    const shrubKind = (x: number, z: number): DecorKind => {
      const k: DecorKind = !flora ? 'bush' : forestFlora ? 'rhododendron' : featureKindDist('river', x, z) < 5 ? 'tamarisk' : 'steppeShrub';
      return has(k) ? k : 'bush';
    };
    const shrubP = (x: number, z: number): number => {
      if (!flora) return 0.12;
      if (forestFlora) return 0.05 + 0.22 * Math.min(1, Math.max(0, (fbm(x * 0.09 + 23, z * 0.09 + 57) - 0.48) / 0.12));
      if (flora === 'salt' && featureKindDist('salt', x, z) < 6) return 0.4;
      return 0.05 + 0.35 * Math.min(1, Math.max(0, (fbm(x * 0.09 + 23, z * 0.09 + 57) - 0.48) / 0.12));
    };

    // çalı, küçük kaya, kayık: katı değil, yalnız render'da; ağaçlar ve yapılarla (occ) çakışmaz
    for (let z = z0; z < z0 + CHUNK_L; z += 2.2) {
      for (let x = X_MIN + 1; x < X_MAX; x += 2.2) {
        const jx = x + (rng.next() - 0.5) * 1.9;
        const jz = z + (rng.next() - 0.5) * 1.9;
        const d = landDist(jx, jz);
        const h = coastHeight(jx, jz);
        const village = isVillage(jx, jz, d, h);
        // tarlalar ekin/nadas/sürülmüş toprak: çalı ve kaya yok; üs betonunda da yok
        if (!occ.free(jx, jz, 0.5) || fieldTypeAt(jx, jz, 0.3) || inBase(jx, jz, 1.5) || featureAt(jx, jz, 1)) continue;
        if (d > BEACH_W + 0.2) {
          if (village) {
            // köy içinde arada bir çalı (evler ayrı geçişte yerleşti)
            const bs = 0.6 + rng.next() * 0.4;
            const bk = shrubKind(jx, jz);
            if (rng.next() < 0.08 && occ.claim(jx, jz, rad(bk, bs, 0.5))) push(bk, jx, h - 0.03, jz, rng.next() * 6.28, bs);
          } else if (forestFlora && inClearing(jx, jz)) {
            // boss alanı: çalı ve küçük kaya boss'un içinden çıkmasın
            continue;
          } else if (rng.next() < 0.02 * M.rocks) {
            if (has('rock')) push('rock', jx, h, jz, rng.next() * 6.28, 0.7 + rng.next() * 1.1);
            else push('cliff', jx, h - 0.05, jz, rng.next() * 6.28, 0.25 + rng.next() * 0.3);
          } else if (rng.next() < shrubP(jx, jz)) {
            const bs = 0.8 + rng.next() * 0.6;
            const bk = shrubKind(jx, jz);
            if (occ.claim(jx, jz, rad(bk, bs, 0.5))) push(bk, jx, h - 0.03, jz, rng.next() * 6.28, bs);
          }
        } else if (d > -1.2 && d < 1 && rng.next() < 0.05 * M.rocks) {
          push(has('rock') ? 'rock' : 'cliff', jx, coastHeight(jx, jz) - 0.05, jz, rng.next() * 6.28, has('rock') ? 0.6 + rng.next() * 0.8 : 0.22 + rng.next() * 0.25);
        } else if (d < -1.6 && d > -(SEA_DECOR_REACH - 0.9) && rng.next() < 0.03 * M.piers) {
          // kayıklar yalnız kıyı şeridinde (SEA_DECOR_REACH): açık deniz düşman gemilerinin yolu, sim onları bu şeride sokmaz
          // kullanıcı: küçük tekne çok; üçte biri konuma bağlı atlanır (rng tüketimi aynı: diğer dekor kaymaz)
          const rot = rng.next() * 6.28;
          if (keepTwoThirds(jx, jz)) push('fishingBoat', jx, -0.02, jz, rot, 1.5);
        }
      }
    }
    // köy kıyısındaki iskeleler: kumsaldan (kıyının 0.5 içi) kıyı şeridinin ucuna kadar; gemi yoluna taşmaz
    const pierTip = SEA_DECOR_REACH - 0.2;
    const pierScale = (pierTip + 0.5) / PIER_LEN;
    // iskele sıklığı: piers çarpanı hem aralığı daraltır (en çok 2 kat) hem olasılığı artırır; 0 = iskele yok
    const pierStep = 14 / Math.max(1, Math.min(2, M.piers));
    const pierP = Math.min(1, 0.7 * M.piers);
    for (let z = z0 + 6; z < z0 + CHUNK_L; z += pierStep) {
      const cx = coastX(z);
      if (villageField(cx + 6, z) > 0.5 && rng.next() < pierP) {
        push('pier', cx - (pierTip - 0.5) / 2, 0, z, Math.PI / 2, pierScale);
        if (keepTwoThirds(cx, z)) push('fishingBoat', cx - pierTip * 0.6, -0.02, z + 0.8, Math.PI / 2 + 0.15, 1.3);
      }
    }
    // Gerçek yer haritaları (yalnız görünüm; sim'e girmez). Diğer dekorun rastgele akışı kaymasın diye en sonda.
    this.placeLandmarkDecor(z0, occ, push, has);
    return mats;
  }

  /**
   * Arazi öğelerine bağlı dekor ve harita görünüm dekoru (shared `terrainProps`): taş kemer köprü (bridge öğesi),
   * Kızılırmak kıyısında kavak sıraları (river çeşit 1), rüzgâr türbini, deniz feneri, kale, sıcak hava balonu.
   * Modeli yüklenmemiş tür atlanır. Deterministik; engel değildir.
   */
  private placeLandmarkDecor(
    z0: number,
    occ: { free(x: number, z: number, r: number): boolean; add(x: number, z: number, r: number): void },
    push: (k: DecorKind, x: number, y: number, z: number, rotY: number, s: number) => boolean,
    has: (k: DecorKind) => boolean,
  ): void {
    const z1 = z0 + CHUNK_L;
    for (const f of terrainFeatures()) {
      if (f.z1 + 2 < z0 || f.z0 - 2 >= z1) continue;
      if (f.kind === 'bridge' && has('bridge_arch')) {
        // köprü nehri enine (x boyunca) geçer: modelin uzun kenarı z'deyse 90° döndürülür
        const bz = (f.z0 + f.z1) / 2;
        if (bz < z0 || bz >= z1) continue;
        let ex = 0;
        let ez = 0;
        for (const m of this.bases.bridge_arch[0] ?? []) {
          const e = m.getBoundingInfo().boundingBox.extendSize;
          ex = Math.max(ex, e.x);
          ez = Math.max(ez, e.z);
        }
        push('bridge_arch', f.x, coastHeight(f.x, bz) - 0.05, bz, ex >= ez ? 0 : Math.PI / 2, f.w / BRIDGE_ARCH_LEN);
      }
      if (f.kind === 'river' && f.style === 1 && has('poplar')) {
        // kavak sıraları: iki kıyıda 2,4 birim aralıkla; 24 birimlik kesimlerin ~%55'inde (yaka başına ayrı), köprü/geniş yatak/üs dışında
        const step = 2.4;
        const zs = f.oz + Math.ceil((Math.max(f.z0, z0) - f.oz) / step) * step;
        for (let z = zs; z < Math.min(f.z1, z1); z += step) {
          for (const side of [-1, 1]) {
            const seg = Math.floor((z - f.oz) / 24) * 2 + (side > 0 ? 1 : 0);
            const hsh = Math.sin(seg * 127.1 + f.x * 311.7) * 43758.5453;
            if (hsh - Math.floor(hsh) < 0.45) continue;
            const x = featureCenterX(f, z) + side * (f.w / 2 + 2.3);
            const other = featureAt(x, z, 1.5);
            if ((other && other !== f) || inBase(x, z, 1) || !occ.free(x, z, 0.6)) continue;
            occ.add(x, z, 0.6);
            const r = Math.sin(z * 12.9898 + x * 78.233) * 43758.5453;
            const u = r - Math.floor(r);
            push('poplar', x, coastHeight(x, z) - 0.05, z, u * 6.28, 0.85 + u * 0.3);
          }
        }
      }
    }
    for (const p of terrainProps()) {
      if (p.z < z0 || p.z >= z1 || !has(p.kind)) continue;
      const h = coastHeight(p.x, p.z);
      // balon: zeminden ~4,5 birim yukarıda, tepesi uçuş irtifasının (ALT_HIGH) altında kalır
      const y = FLOAT_KINDS.has(p.kind) ? Math.min(Math.max(h, 0) + 4.5, ALT_HIGH - 4) : h - 0.05;
      push(p.kind, p.x, y, p.z, p.rot, 1);
    }
  }
}
