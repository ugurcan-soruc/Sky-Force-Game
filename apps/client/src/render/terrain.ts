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
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import type { Scene } from '@babylonjs/core/scene';
import { Rng, coastHeight, coastX, fbm, landDist, terrainVersion, townAt } from '@gokpence/shared';
import { PLACEHOLDER_KINDS, buildDecorBase, hasCustomDecor, hex, loadDecorVariants, vertexColorMat, type DecorKind, type DecorVariant } from './models';

/**
 * Kıyı biyomu: kaydırmayla ileride üretilen, geride kalınca atılan arazi parçaları.
 *
 * "Pişirme" (bake): her parçanın zemini ve üstündeki tüm dekor (ağaç, ev, kaya...) 3B modellerle,
 * yüksek kaliteli gölgeyle BİR KEZ tepeden bir dokuya çizilir; sonra 3B dekor silinir ve zemin bu
 * dokuyla gösterilir. Böylece ekranda binlerce ağaç yerine parça başına tek bir yüzey kalır:
 * modeller ne kadar detaylı olursa olsun oyun hızını etkilemez ("3B görünümlü 2B" zemin).
 * Uçaklar, düşmanlar, patlamalar ve deniz gerçek 3B kalır.
 */

const CHUNK_L = 40;
const X_MIN = -30;
const X_MAX = 40;
/** pişirilen bölge: x ∈ [-BAKE_HW, BAKE_HW]. Dışı oyunda görünmez; düz renkli zemin kalır. */
const BAKE_HW = 24;
/** pişirme çözünürlüğü (dünya birimi başına piksel). Dikey mobil VRAM bütçesi için optimize. */
const BAKE_PX = 28;
/** 8 bitlik dokuda parlak kum/çatı patlamasın diye ışık pişirmede bu oranda kısılır, gösterimde geri açılır */
const BAKE_LIGHT_SCALE = 0.4;
/** parça sınırında kesilmesin diye komşu parçanın kenara bu kadar yakın dekoru da çizilir */
const EDGE_MARGIN = 4;
const STEP_X = 1.25;
/** kıyıdan karaya bu mesafeye kadar zemin suyun altında tutulur (su kenarı d = 0,6'da biter) */
const COAST_SINK = 2.2;
/**
 * Eğik pişirme: yüksekliği h olan nokta dokuda h × BAKE_LEAN kadar ileri (ekranda yukarı) kayar.
 * Ağaç gövdeleri ve bina duvarları tam tepeden değil, çapraz yükseliyormuş gibi görünür
 * (oyun kamerasının bakış açısıyla uyumlu). Zemin UV'leri de aynı kaydırmayla eşlenir.
 */
const BAKE_LEAN = 0.55;
const BAKE_CAM_Y = 120;
/** eğiklik yüzünden yüksek zemin parçanın üst kenarını aşar: pişirme alanı z0 - ALT … z0 + CHUNK_L + ÜST */
const BAKE_PAD_LO = 0.5;
const BAKE_SPAN = CHUNK_L + BAKE_PAD_LO + 3;
const BAKE_MID = (CHUNK_L + 3 - BAKE_PAD_LO) / 2;
const STEP_Z = 1;
const BEHIND = 40;
const AHEAD = 130;
/** pişirilecek nesneler yalnızca pişirme kamerasına görünür */
const BAKE_LAYER = 0x10000000;
const MAIN_LAYER = 0x0fffffff;

const DECOR_KINDS: DecorKind[] = ['cypress', 'olive', 'palm', 'house', 'houseDome', 'mosque', 'tower', 'rock', 'cliff', 'bush', 'pier', 'fishingBoat', 'wreck'];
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
  /** zemin dokularının yoğunluğu (0 = kapalı, 1 = dokunun tam karşıtlığı) */
  grass: number;
  sand: number;
  pebbles: number;
  /** melez zemin: uzun nesneler canlı 3B (LOD dosyaları varsa) */
  live3d: boolean;
}

export const DECOR_DEFAULTS: DecorOptions = { shadowDarkness: 0.7, blob: true, bigScale: 1.3, grass: 0.55, sand: 0.75, pebbles: 0.45, live3d: false };

/** boyutu `bigScale` ile büyüyen türler (uzak kamerada seçilsin diye) */
const BIG_KINDS = new Set<DecorKind>(['olive', 'cypress', 'palm', 'house', 'houseDome', 'mosque', 'tower']);
/** taban gölgesi alan türler (denizdekiler ve yassı kayalıklar hariç) */
const BLOB_KINDS = new Set<DecorKind>(['olive', 'cypress', 'palm', 'house', 'houseDome', 'mosque', 'tower', 'bush', 'rock']);
/** taban gölgesinin model ayak izine oranı ve koyuluğu */
const BLOB_SIZE = 1.35;
const BLOB_ALPHA = 0.75;

/**
 * Zemin doku katmanları (`npm run doku`). Pişirmede zeminin üstüne ek katmanlar olarak, köşe alfasıyla
 * yalnızca kendi bölgesinde (kum: sahil şeridi, çimen: kara içi) karıştırılarak çizilir.
 * Köşe rengi = zemin bölge rengi / doku ortalaması: renk bölgeleri korunur, doku yalnızca detay ekler.
 * Işık ve gölge normal zemin gibi çalışır; oyun sırasında maliyeti yoktur (yalnızca pişirmede).
 */
interface GroundLayer {
  key: 'sand' | 'pebbles' | 'grass';
  url: string;
  /** dokunun ortalama rengi (sRGB 0–1; `npm run doku` çıktısından) */
  mean: [number, number, number];
  /** bir doku tekrarının dünya boyu (birim) */
  tile: number;
  /** 1 = bölge rengine tam uydur, 0 = dokunun kendi rengi */
  tint: number;
  /** doku karşıtlığı zemini koyulaştırmasın diye hafif aydınlatma */
  gain: number;
  /** katmanın ağırlığı (0–1): d = kıyıdan uzaklık (karada pozitif), h = yükseklik */
  weight: (d: number, h: number) => number;
}

/** kumsal genişliği: kıyı çizgisinden kara içine (birim). Eskiden 2,2 idi. */
const BEACH_W = 3.6;

const ramp = (v: number, a: number, b: number) => Math.max(0, Math.min(1, (v - a) / (b - a)));

/** çizim sırası önemli: kum, ıslak çakıl şeridi, en üstte çimen (geçişte çimen kumun üstüne biner) */
const GROUND_LAYERS: GroundLayer[] = [
  {
    // Megascans "Beach Sand" yüzeyi (beach_sand_vletdha_2k, döşenebilir; tarama alanı 2×2 m).
    // Gerçek ölçekte (≈0,7 birim) taneler pişirmede kaybolur: biraz büyütülerek döşenir.
    key: 'sand',
    url: 'textures/ground/sand.jpg',
    mean: [143 / 255, 135 / 255, 122 / 255],
    tile: 2.5,
    tint: 1,
    gain: 1.05,
    // su kenarından kara içine: suyun altında başlar, çimene geçişte söner
    weight: (d) => ramp(d, -0.8, -0.2) * (1 - ramp(d, BEACH_W - 0.2, BEACH_W + 0.8)),
  },
  {
    // beach_sand_with_pebbles (Megascans 3B parça): kenarları kırpılıp aynalanarak döşenebilir yapıldı.
    // Yalnızca su kenarındaki ince ıslak şeritte: çakıl ve koyu ıslak kum.
    key: 'pebbles',
    url: 'textures/ground/pebbles.jpg',
    mean: [66 / 255, 59 / 255, 52 / 255],
    tile: 4,
    tint: 0.8,
    gain: 1,
    weight: (d) => ramp(d, -0.9, -0.3) * (1 - ramp(d, 0.4, 1.2)),
  },
  {
    // realtime_grass (çimen zemin dokusu)
    key: 'grass',
    url: 'textures/ground/grass.jpg',
    mean: [70 / 255, 67 / 255, 34 / 255],
    tile: 6,
    tint: 0.85,
    gain: 1.1,
    // kayalık tepelerde çimen azalır
    weight: (d, h) => ramp(d, BEACH_W - 0.4, BEACH_W + 1) * (h > 4.2 ? 1 - Math.min(1, (h - 4.2) / 1.2) : 1),
  },
];

/**
 * Yerleşim çakışma ızgarası: nesneler daire (x, z, r) olarak kaydedilir, yalnızca yakın hücrelere bakılır.
 * Eski düz liste yalnızca birkaç büyük yapı içindi; artık evler ve ağaçlar da kayıtlı.
 */
class Occupancy {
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

/** Bir parçadaki bir ev varyantının canlı örnekleri (bkz. CoastTerrain.crushAt). */
interface CrushGroup {
  kind: DecorKind;
  data: Float32Array;
  meshes: Mesh[];
  crushed: Set<number>;
}

interface Chunk {
  index: number;
  /** pişirilen orta şerit */
  ground: Mesh;
  /** kenar şeritleri (pişirilmez, düz renk) */
  sides: Mesh[];
  /**
   * Yalnızca pişirmede çizilen, parçanın hemen altındaki ve üstündeki zemin şeritleri. Yoksa dokunun
   * kenarı (eğiklik yüzünden zeminin örtmediği bölge) siyah kalıyor, parça sınırında ince siyah çizgi görünüyordu.
   */
  skirts: Mesh[];
  /** yalnızca pişirmede çizilen zemin doku katmanları (pişince silinir) */
  layers: Mesh[];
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

export class CoastTerrain {
  private chunks = new Map<number, Chunk>();
  /** her tür için varyantlar; varsayılan: kodla çizilen tek varyant */
  private bases: Record<DecorKind, DecorVariant[]>;
  private bakeCam: FreeCamera;
  /** parça indeksi → dekor yerleşimi (komşu parçalar kenar için tekrar kullanır) */
  private decorCache = new Map<number, Record<DecorKind, number[][]>>();
  /** tür → model ayak izi yarıçapı (ölçek 1'de, varyantların en büyüğü) */
  private footprint = {} as Record<DecorKind, number>;
  /** tür → varyant başına taban gölgesi (yalnızca pişirmede çizilir) */
  private blobs = {} as Record<DecorKind, (Mesh | null)[]>;
  private blobMat: StandardMaterial | null = null;
  private layerMats = new Map<GroundLayer['key'], StandardMaterial>();
  /** dosyası bulunamayan zemin dokuları (çizilmez) */
  private missingLayers = new Set<GroundLayer['key']>();
  private opts: DecorOptions = { ...DECOR_DEFAULTS };
  /** canlı 3B için LOD varyantları (tür → varyant; varyant sırası `bases` ile aynı olmayabilir, yerleşim ona göre eşlenir) */
  private lods: Partial<Record<DecorKind, DecorVariant[]>> = {};

  /** bu tür canlı 3B mi çiziliyor */
  private isLive(k: DecorKind): boolean {
    if (SEA_LIVE_KINDS.has(k)) return true;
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
    for (const L of GROUND_LAYERS) {
      // dokular git'te değil (lisans): dosya yoksa katman atlanır, yoksa Babylon kırmızı damalı "eksik doku" çizer
      const t = new Texture(L.url, scene, {
        samplingMode: Texture.TRILINEAR_SAMPLINGMODE,
        onError: () => {
          console.warn(`Zemin dokusu yok, katman atlanıyor: ${L.url}`);
          this.missingLayers.add(L.key);
          if (this.chunks.size) this.reset();
        },
      });
      t.anisotropicFilteringLevel = 8;
      const m = new StandardMaterial(`groundLayer_${L.key}`, scene);
      m.diffuseTexture = t;
      m.diffuseColor.set(L.gain, L.gain, L.gain);
      m.alpha = this.opts[L.key];
      m.specularColor.set(0.04, 0.04, 0.04);
      m.specularPower = 8;
      // aynı yüzeyin üstünde: derinlik çakışması olmasın
      m.zOffset = -1;
      this.layerMats.set(L.key, m);
    }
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
    for (const [k, m] of this.layerMats) m.alpha = next[k];
    if (relayout) this.decorCache.clear();
    if (this.chunks.size) this.reset();
  }

  /** Hazır doğa modellerini yükler; yüklenen türler yer tutucuların yerini alır. */
  async loadAssets(): Promise<void> {
    const v = await loadDecorVariants(this.scene);
    for (const [k, list] of Object.entries(v) as [DecorKind, DecorVariant[]][]) {
      for (const variant of this.bases[k]) for (const m of variant) m.setEnabled(false);
      this.bases[k] = list;
    }
    this.prepareBases();
    // melez zemin: uzun nesnelerin LOD'ları (canlı çizim kopyaları bunlardan alınır)
    this.lods = await loadDecorVariants(this.scene, [...TALL_KINDS, ...SEA_LIVE_KINDS]);
    for (const vs of Object.values(this.lods)) for (const v of vs ?? []) for (const m of v) m.setEnabled(false);
    this.decorCache.clear();
    this.reset();
  }

  /**
   * Tank ezmesi: (x, z) çevresinde r yarıçapına giren canlı evleri gizler (ölçeği sıfırlanır) ve ezilenlerin
   * taban konumlarını döndürür (toz/patlama efekti için). Sim evleri bilmez, tank düz aşağı iner; evlerin
   * içinden geçmek yerine üstünden ezerek geçer. Zemine pişmiş gölgesi yerinde kalır (enkaz izi gibi).
   */
  crushAt(x: number, z: number, r: number): Vector3[] {
    const out: Vector3[] = [];
    const ci = Math.floor(z / CHUNK_L);
    for (let i = ci - 1; i <= ci + 1; i++) {
      const c = this.chunks.get(i);
      if (!c) continue;
      for (const g of c.crushable) {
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
    if (out.length) this.liveShadowDirty = true;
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
  private prepareBases(): void {
    for (const k of DECOR_KINDS) {
      let fp = 0;
      for (const variant of this.bases[k]) {
        for (const m of variant) {
          m.isVisible = true;
          m.isPickable = false;
          m.receiveShadows = true;
          m.alwaysSelectAsActiveMesh = true;
          m.layerMask = BAKE_LAYER;
          m.setEnabled(false);
        }
        fp = Math.max(fp, this.variantRadius(variant));
      }
      this.footprint[k] = fp || 0.5;
      for (const b of this.blobs[k] ?? []) b?.dispose();
      this.blobs[k] = this.bases[k].map((variant) => (BLOB_KINDS.has(k) ? this.makeBlob(k, this.variantRadius(variant)) : null));
    }
  }

  /** varyantın yataydaki yarı genişliği (tabanı merkezde, köşeleri pişirilmiş modelden) */
  private variantRadius(variant: DecorVariant): number {
    let r = 0;
    for (const m of variant) {
      const p = m.getVerticesData('position');
      if (!p) continue;
      for (let i = 0; i < p.length; i += 3) r = Math.max(r, Math.abs(p[i]!), Math.abs(p[i + 2]!));
    }
    return r;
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
    m.alphaIndex = GROUND_LAYERS.length;
    m.isPickable = false;
    m.alwaysSelectAsActiveMesh = true;
    m.layerMask = BAKE_LAYER;
    m.setEnabled(false);
    return m;
  }

  private terrainVer = terrainVersion();
  /** canlı nesneler değişti (parça kuruldu/silindi ya da pişirme gölge haritasını ezdi): gölge haritası yeniden çizilmeli */
  private liveShadowDirty = true;

  /**
   * Canlı (3B) dekorun gölge haritası. Nesneler sabit olduğundan her karede değil, canlı nesne kümesi
   * değişince bir kez çizilir; canlı nesneler hem birbirine hem kendilerine gölge düşürür.
   * Zemine düşen gölgeler zaten pişmiş dokuda (tam detaylı modelden). Hazır değilse false.
   */
  private renderLiveShadows(): boolean {
    const sm = this.lights.shadows.getShadowMap();
    if (!sm) return true;
    const casters: Mesh[] = [];
    for (const c of this.chunks.values()) for (const m of c.live) casters.push(m);
    sm.renderList = casters;
    if (!casters.length) return true;
    if (!sm.isReadyForRendering()) return false;
    (this.lights.shadows as unknown as { _currentRenderId: number })._currentRenderId = -1;
    sm.render();
    return true;
  }

  update(anchorZ: number): void {
    // harita arazisi değişti (yeni görev/menü): pişmiş parçalar ve dekor yeniden kurulur
    if (this.terrainVer !== terrainVersion()) {
      this.terrainVer = terrainVersion();
      this.decorCache.clear();
      this.reset();
    }
    const first = Math.floor((anchorZ - BEHIND) / CHUNK_L);
    const last = Math.floor((anchorZ + AHEAD) / CHUNK_L);
    for (const [i, c] of this.chunks) {
      if (i < first || i > last) {
        this.disposeChunk(c);
        this.chunks.delete(i);
        this.liveShadowDirty = true;
      }
    }
    for (const i of this.decorCache.keys()) if (i < first - 1 || i > last + 1) this.decorCache.delete(i);
    // her karede en fazla bir yeni parça kur (takılma olmasın); baştan kurulumda hepsi birden
    const burst = !this.initialized;
    let built = false;
    for (let i = first; i <= last; i++) {
      if (!this.chunks.has(i)) {
        this.chunks.set(i, this.buildChunk(i));
        built = true;
        this.liveShadowDirty = true;
        if (this.initialized) break;
      }
    }
    this.initialized = true;
    // her karede en fazla bir parça pişir (takılma olmasın); açılış/reset'te yalnızca geçerli parça çevresi pişer
    // kurma ve pişirme aynı karede olmasın
    if (!built || burst) {
      const cur = Math.floor(anchorZ / CHUNK_L);
      const pending = [...this.chunks.values()].filter((c) => !c.baked).sort((a, b) => a.index - b.index);
      for (const c of pending) {
        if (burst && (c.index < cur - 1 || c.index > cur + 1)) continue;
        if (this.tryBake(c) && !burst) break;
      }
    }
    // çizimden önce: canlı nesnelerin gölge haritası güncel olsun
    if (this.liveShadowDirty) this.liveShadowDirty = !this.renderLiveShadows();
  }

  /** Tüm parçalar pişene kadar bekler (yükleme ekranında). */
  private initialized = false;

  get allBaked(): boolean {
    for (const c of this.chunks.values()) if (!c.baked) return false;
    return true;
  }

  reset(): void {
    for (const c of this.chunks.values()) this.disposeChunk(c);
    this.chunks.clear();
    this.liveShadowDirty = true;
    // baştan kurulumda görünen tüm parçalar aynı karede kurulur
    this.initialized = false;
  }

  private disposeChunk(c: Chunk): void {
    c.decor = null;
    c.shadowOnly = null;
    for (const m of c.live) m.dispose(false, false);
    c.ground.dispose();
    for (const s of c.sides) s.dispose();
    for (const k of c.skirts) k.dispose();
    for (const l of c.layers) l.dispose();
    c.mat?.dispose();
    c.tex?.dispose();
  }

  // ------------------------------------------------------------ zemin

  private groundMesh(name: string, z0: number, xa: number, xb: number, uv: boolean, len = CHUNK_L): Mesh {
    const cols = Math.round((xb - xa) / STEP_X) + 1;
    const rows = Math.round(len / STEP_Z) + 1;
    const positions: number[] = [];
    const colors: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    for (let r = 0; r < rows; r++) {
      const z = z0 + r * STEP_Z;
      for (let c = 0; c < cols; c++) {
        const x = xa + c * STEP_X;
        const h = coastHeight(x, z);
        // Kıyı şeridi suyun hafif altında: görünen kıyı çizgisi suyun piksel bazlı yumuşak kenarı olur
        // (yoksa zeminin sudan çıktığı çizgi ızgara adımlarıyla tırtıklı görünüyordu).
        const y = landDist(x, z) < COAST_SINK ? Math.min(h, -0.04) : h;
        positions.push(x, y, z);
        const col = groundColor(x, z, h);
        colors.push(col[0], col[1], col[2], 1);
        if (uv) uvs.push((x + BAKE_HW) / (2 * BAKE_HW), (z + y * BAKE_LEAN - z0 + BAKE_PAD_LO) / BAKE_SPAN);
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
    vd.colors = colors;
    if (uv) vd.uvs = uvs;
    const normals: number[] = [];
    VertexData.ComputeNormals(positions, indices, normals);
    vd.normals = normals;
    const m = new Mesh(name, this.scene);
    vd.applyToMesh(m);
    m.material = vertexColorMat(this.scene, 0.04, 8);
    m.isPickable = false;
    return m;
  }

  /** Zemin doku katmanı: zeminle aynı köşeler, dünya koordinatında döşenen UV, alfa = katman ağırlığı. */
  private layerMesh(L: GroundLayer, order: number, name: string, z0: number, len: number): Mesh | null {
    if (this.opts[L.key] <= 0 || this.missingLayers.has(L.key)) return null;
    const cols = Math.round((2 * BAKE_HW) / STEP_X) + 1;
    const rows = Math.round(len / STEP_Z) + 1;
    const positions: number[] = [];
    const colors: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    let any = false;
    for (let r = 0; r < rows; r++) {
      const z = z0 + r * STEP_Z;
      for (let c = 0; c < cols; c++) {
        const x = -BAKE_HW + c * STEP_X;
        const h = coastHeight(x, z);
        const d = landDist(x, z);
        const y = d < COAST_SINK ? Math.min(h, -0.04) : h;
        positions.push(x, y, z);
        uvs.push(x / L.tile, z / L.tile);
        const w = L.weight(d, h);
        if (w > 0) any = true;
        const col = groundColor(x, z, h);
        for (let i = 0; i < 3; i++) colors.push(1 + (col[i]! / L.mean[i]! - 1) * L.tint);
        colors.push(w);
      }
    }
    if (!any) return null;
    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < cols - 1; c++) {
        const a = r * cols + c;
        indices.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols);
      }
    }
    const vd = new VertexData();
    vd.positions = positions;
    vd.indices = indices;
    vd.colors = colors;
    vd.uvs = uvs;
    const normals: number[] = [];
    VertexData.ComputeNormals(positions, indices, normals);
    vd.normals = normals;
    const m = new Mesh(name, this.scene);
    vd.applyToMesh(m);
    m.hasVertexAlpha = true;
    m.material = this.layerMats.get(L.key)!;
    m.isPickable = false;
    m.receiveShadows = true;
    m.layerMask = BAKE_LAYER;
    // saydam katmanlar sırayla: kum, çimen, sonra taban gölgeleri
    m.alphaIndex = order;
    m.freezeWorldMatrix();
    return m;
  }

  private buildChunk(index: number): Chunk {
    const z0 = index * CHUNK_L;
    const ground = this.groundMesh(`ground_${index}`, z0, -BAKE_HW, BAKE_HW, true);
    ground.receiveShadows = true;
    // pişene kadar ana kamerada görünmez
    ground.layerMask = BAKE_LAYER;
    const sides = [
      this.groundMesh(`groundL_${index}`, z0, X_MIN, -BAKE_HW, false),
      this.groundMesh(`groundR_${index}`, z0, BAKE_HW, X_MAX, false),
    ];
    for (const s of sides) s.freezeWorldMatrix();
    ground.freezeWorldMatrix();
    const skirts = [
      this.groundMesh(`skirtLo_${index}`, z0 - EDGE_MARGIN, -BAKE_HW, BAKE_HW, false, EDGE_MARGIN),
      this.groundMesh(`skirtHi_${index}`, z0 + CHUNK_L, -BAKE_HW, BAKE_HW, false, EDGE_MARGIN),
    ];
    for (const k of skirts) {
      k.layerMask = BAKE_LAYER;
      k.receiveShadows = true;
      k.freezeWorldMatrix();
    }
    const layers: Mesh[] = [];
    GROUND_LAYERS.forEach((L, i) => {
      const m = this.layerMesh(L, i, `${L.key}_${index}`, z0 - EDGE_MARGIN, CHUNK_L + 2 * EDGE_MARGIN);
      if (m) layers.push(m);
    });

    // komşu parçaların kenara taşan dekoru da çizilsin (ağaç tepeleri sınırda kesilmesin)
    const own = this.decorMatrices(index);
    const prev = this.decorMatrices(index - 1);
    const next = this.decorMatrices(index + 1);
    const lo = z0 - EDGE_MARGIN;
    const hi = z0 + CHUNK_L + EDGE_MARGIN;
    const decor = {} as Record<DecorKind, Float32Array[]>;
    for (const k of DECOR_KINDS) {
      decor[k] = own[k].map((list, vi) => {
        const out = list.slice();
        for (const src of [prev[k][vi]!, next[k][vi]!]) {
          for (let i = 0; i < src.length; i += 16) {
            const z = src[i + 14]!;
            if (z > lo && z < hi) for (let j = 0; j < 16; j++) out.push(src[i + j]!);
          }
        }
        return new Float32Array(out);
      });
    }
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
      src.forEach((variant, vi) => {
        // yalnızca bu parçanın kendi nesneleri (komşudan taşanlar o parçada çizilir)
        const data = new Float32Array(own[k][vi] ?? []);
        if (!data.length) return;
        // evler tank ezince tek tek gizlenir: tamponu güncellenebilir tutulur
        const crush = FACADE_KINDS.has(k) ? { kind: k, data, meshes: [] as Mesh[], crushed: new Set<number>() } : null;
        if (crush) crushable.push(crush);
        for (const base of variant) {
          const m = base.clone(`${base.name}_live_${index}`) as Mesh;
          // thin instance tamponu geometriye yazılır: klon geometriyi paylaşmasın
          m.makeGeometryUnique();
          m.setEnabled(true);
          m.isVisible = true;
          m.layerMask = MAIN_LAYER;
          // kendi ve komşu canlı nesnelerin gölgesini alır (bkz. renderLiveShadows); zemine düşen gölgeler pişmiştir
          m.receiveShadows = true;
          m.thinInstanceSetBuffer('matrix', data, 16, !crush);
          m.thinInstanceRefreshBoundingInfo();
          m.freezeWorldMatrix();
          crush?.meshes.push(m);
          // dekor malzemesinin emissive'i (pişirme ışığı için) parlama katmanında evleri beyaza boğuyordu
          this.onGroundCreated(m);
          live.push(m);
        }
      });
      if (!SEA_LIVE_KINDS.has(k)) shadowOnly[k] = decor[k];
      decor[k] = decor[k].map(() => new Float32Array(0));
    }
    return { index, ground, sides, skirts, layers, decor, shadowOnly, live, crushable, tex: null, mat: null, baked: false };
  }

  // ------------------------------------------------------------ pişirme

  /** Hazırsa parçayı pişirir. Shader'lar derlenmemişse false döner, sonraki karede yeniden denenir. */
  private tryBake(c: Chunk): boolean {
    const L = this.lights;
    const sm = L.shadows.getShadowMap();
    const z0 = c.index * CHUNK_L;
    if (!c.tex) {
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
      // pişirme bitince alt seviyeler (uzaktan bakış) kesin üretilsin
      tex.onAfterRenderObservable.add(() => this.scene.getEngine().generateMipmaps(tex.getInternalTexture()!));
      tex.activeCamera = this.bakeCam;
      c.tex = tex;
    }
    this.bakeCam.position.set(0, BAKE_CAM_Y, z0 + BAKE_MID);
    this.bakeCam.setTarget(new Vector3(0, 0, z0 + BAKE_MID));
    this.bakeCam.computeWorldMatrix();
    // bu parçanın yerleşimini ortak modellere yükle
    const active: Mesh[] = [];
    const blobs: Mesh[] = [];
    for (const k of DECOR_KINDS) {
      this.bases[k].forEach((variant, vi) => {
        const data = c.decor?.[k][vi];
        const has = !!data && data.length > 0;
        for (const m of variant) {
          if (has) {
            m.thinInstanceSetBuffer('matrix', data, 16, false);
            m.thinInstanceRefreshBoundingInfo();
            m.setEnabled(true);
            active.push(m);
          } else {
            m.setEnabled(false);
          }
        }
        const blob = this.blobs[k]?.[vi];
        if (blob && has && this.opts.blob) {
          blob.thinInstanceSetBuffer('matrix', data, 16, false);
          blob.thinInstanceRefreshBoundingInfo();
          blob.setEnabled(true);
          blobs.push(blob);
        }
      });
    }
    // canlı çizilen uzun nesneler: dokuya girmez, ama gölgeleri ve taban lekeleri zemine pişer
    const casters: Mesh[] = [];
    for (const [k, lists] of Object.entries(c.shadowOnly ?? {}) as [DecorKind, Float32Array[]][]) {
      this.bases[k].forEach((variant, vi) => {
        const data = lists[vi];
        if (!data?.length) return;
        for (const m of variant) {
          m.thinInstanceSetBuffer('matrix', data, 16, false);
          m.thinInstanceRefreshBoundingInfo();
          m.setEnabled(true);
          casters.push(m);
        }
        const blob = this.blobs[k]?.[vi];
        if (blob && this.opts.blob) {
          blob.thinInstanceSetBuffer('matrix', data, 16, false);
          blob.thinInstanceRefreshBoundingInfo();
          blob.setEnabled(true);
          blobs.push(blob);
        }
      });
    }
    const disableBases = () => {
      for (const m of active) m.setEnabled(false);
      for (const m of casters) m.setEnabled(false);
      for (const m of blobs) m.setEnabled(false);
    };
    // taban gölgeleri gölge haritasına girmez (yalnızca dokuya çizilir)
    c.tex.renderList = [c.ground, ...c.skirts, ...c.layers, ...blobs, ...active];
    if (sm) sm.renderList = [...active, ...casters];
    // pişirme gölge haritasını kullanır: ardından canlı nesnelerinki yeniden çizilir
    this.liveShadowDirty = true;
    if (!c.tex.isReadyForRendering() || (sm && !sm.isReadyForRendering())) {
      if (sm) sm.renderList = [];
      disableBases();
      return false;
    }

    const s = this.scene;
    const sunI = L.sun.intensity;
    const hemiI = L.hemi.intensity;
    L.sun.intensity = sunI * BAKE_LIGHT_SCALE;
    L.hemi.intensity = hemiI * BAKE_LIGHT_SCALE;
    if (sm) {
      // gölge ışığının çerçevesi bu parçanın dekoruna otursun (önbellekteki matrisi geçersiz kıl)
      (L.shadows as unknown as { _currentRenderId: number })._currentRenderId = -1;
      sm.render();
    }
    c.tex.render();
    L.sun.intensity = sunI;
    L.hemi.intensity = hemiI;
    if (sm) sm.renderList = [];

    disableBases();
    c.decor = null;
    c.shadowOnly = null;
    c.tex.renderList = [];
    for (const k of c.skirts) k.dispose();
    c.skirts = [];
    for (const l of c.layers) l.dispose();
    c.layers = [];

    // Işıksız gösterim. StandardMaterial ışıksızken renk = clamp(emissive) × diffuse doku × level;
    // emissive beyaz, doku seviyesi pişirmedeki kısmayı geri açar (1'in üstüne çıkabilir, ton eşleme sonra yapılır).
    const mat = new StandardMaterial(`baked_${c.index}`, s);
    mat.disableLighting = true;
    mat.diffuseColor = Color3.White();
    mat.specularColor = Color3.Black();
    mat.emissiveColor = Color3.White();
    mat.diffuseTexture = c.tex;
    c.tex.level = 1 / BAKE_LIGHT_SCALE;
    c.mat = mat;
    // köşe renkleri pişmiş dokuyla çarpılmasın
    c.ground.removeVerticesData('color');
    c.ground.material = mat;
    c.ground.receiveShadows = false;
    c.ground.layerMask = MAIN_LAYER;
    this.onGroundCreated(c.ground);
    c.baked = true;
    return true;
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

  private placeDecor(index: number): Record<DecorKind, number[][]> {
    const z0 = index * CHUNK_L;
    const rng = new Rng(9001 + index * 7919);
    const mats = Object.fromEntries(DECOR_KINDS.map((k) => [k, this.bases[k].map(() => [] as number[])])) as Record<DecorKind, number[][]>;
    const S = this.opts.bigScale;
    const push = (k: DecorKind, x: number, y: number, z: number, rotY: number, s: number) => {
      if (BIG_KINDS.has(k)) s *= S;
      const m = Matrix.Compose(new Vector3(s, s, s), Quaternion.FromEulerAngles(0, rotY, 0), new Vector3(x, y, z));
      if (FACADE_KINDS.has(k)) {
        // Cephe eğimi: tabanı yerinde bırakıp çatıyı kameradan uzağa (+z) kaydırır (y → z kayması).
        // Kamera neredeyse tepeden (~70°) baktığı için evler yalnızca çatı görünüyordu; böylece ön duvarlar,
        // kapı ve pencereler ~50°'lik izometrik bakıştaki gibi görünür. Satır vektörü düzeni: her satırın z'sine k·y eklenir.
        const a = m.m;
        for (let r = 0; r < 3; r++) m.setRowFromFloats(r, a[r * 4]!, a[r * 4 + 1]!, a[r * 4 + 2]! + FACADE_SHEAR * a[r * 4 + 1]!, a[r * 4 + 3]!);
      }
      const list = mats[k];
      const r = rng.next();
      // modeli olmayan tür (ör. henüz cami eklenmemiş): yerleştirme yapılmaz
      if (!list.length) return false;
      const pick = Math.floor(r * list.length) % list.length;
      // pişirme alanının dışındakiler hiç görünmez
      if (Math.abs(x) < BAKE_HW + 3) list[pick]!.push(...m.asArray());
      return true;
    };
    const has = (k: DecorKind) => mats[k].length > 0;
    /** tür ve ölçek için çakışma yarıçapı (k < 1: kenarlar biraz üst üste gelebilir) */
    const rad = (kind: DecorKind, s: number, k: number) => this.footprint[kind] * s * (BIG_KINDS.has(kind) ? S : 1) * k;
    /**
     * Üst üste binme kontrolü. Komşu parçanın kenara yakın nesneleri bilinmediği için sınırda
     * nadiren çakışma olabilir; parça içinde olmaz.
     */
    const occ = new Occupancy();

    // önce büyük yapılar: her köyde en fazla bir cami, arada bir kule/değirmen; kıyıda kayalık ve batık
    const rngBig = new Rng(4242 + index * 104729);
    for (let z = z0 + 4; z < z0 + CHUNK_L; z += 12) {
      const jz = z + (rngBig.next() - 0.5) * 6;
      const cx = coastX(jz);
      const vx = cx + 6 + rngBig.next() * 9;
      const inVillage = fbm(vx * 0.045 + 50, jz * 0.045) > 0.5 && coastHeight(vx, jz) < 3;
      const roll = rngBig.next();
      if (inVillage && has('mosque') && roll < 0.45 && occ.free(vx, jz, rad('mosque', 1, 0.8))) {
        push('mosque', vx, coastHeight(vx, jz) - 0.05, jz, Math.round(rngBig.next() * 4) * (Math.PI / 2), 1);
        occ.add(vx, jz, rad('mosque', 1, 0.8));
      } else if (has('tower') && roll < 0.75) {
        // değirmen/kule: köy kenarında veya tepede
        const tx = cx + 4 + rngBig.next() * 22;
        const ts = 0.9 + rngBig.next() * 0.3;
        if (occ.free(tx, jz, rad('tower', ts, 0.9))) {
          push('tower', tx, coastHeight(tx, jz) - 0.05, jz, rngBig.next() * 6.28, ts);
          occ.add(tx, jz, rad('tower', ts, 0.9));
        }
      }
      // kıyı kayalıkları (su kenarı ve kara içi tepeler)
      if (has('cliff') && rngBig.next() < 0.6) {
        const kx = cx + 0.4 + rngBig.next() * 1.4;
        const ks = 0.8 + rngBig.next() * 0.6;
        if (occ.free(kx, jz + 3, rad('cliff', ks, 0.6))) {
          push('cliff', kx, coastHeight(kx, jz + 3) - 0.15, jz + 3, rngBig.next() * 6.28, ks);
          occ.add(kx, jz + 3, rad('cliff', ks, 0.6));
        }
      }
      if (has('wreck') && rngBig.next() < 0.12) {
        const wx = cx + 1.1 + rngBig.next() * 0.8;
        if (occ.claim(wx, jz - 3, rad('wreck', 1, 0.7))) push('wreck', wx, coastHeight(wx, jz - 3) - 0.08, jz - 3, rngBig.next() * 6.28, 1);
      }
    }

    // kasaba bölümünde köyler sıklaşır, birleşir ve kıyıdan daha içeriye yayılır
    const isVillage = (x: number, z: number, d: number, h: number) => {
      const town = townAt(z);
      return fbm(x * 0.045 + 50, z * 0.045) > 0.5 - town * 0.18 && d > BEACH_W + 0.4 && d < 16 + town * 34 && h < 3 + town * 1.5;
    };

    // sonra köy evleri (ağaçlardan önce: evlerin yeri ağaçlara kaptırılmasın)
    if (has('house') || has('houseDome')) {
      const rngV = new Rng(31337 + index * 6151);
      const step = 2.2 * Math.max(1, S * 0.9);
      for (let z = z0; z < z0 + CHUNK_L; z += step) {
        for (let x = X_MIN + 1; x < X_MAX; x += step) {
          const jx = x + (rngV.next() - 0.5) * step * 0.8;
          const jz = z + (rngV.next() - 0.5) * step * 0.8;
          const d = landDist(jx, jz);
          const h = coastHeight(jx, jz);
          // Seyrek ve aralıklı: köyde %30, kasaba merkezinde %38. Evler büyük ve canlı 3B; sık dizilince kara tankları
          // (sim evleri bilmez, düz aşağı iner) evlerin içinden geçiyordu. Çakışma yarıçapı da ev boyundan büyük:
          // evlerin arasında sokak kalır.
          if (!isVillage(jx, jz, d, h) || rngV.next() >= 0.3 + townAt(jz) * 0.08) continue;
          const kind: DecorKind = rngV.next() < 0.6 || !has('houseDome') ? 'house' : 'houseDome';
          const hs = 1.3 + rngV.next() * 0.4;
          const r = rad(kind, hs, 1.15);
          if (!occ.claim(jx, jz, r)) continue;
          // köşesi kameraya bakar (45° + k·90°): iki cephe birden görünür, ev olduğu belli olur
          push(kind, jx, h - 0.05, jz, Math.PI / 4 + Math.round(rngV.next() * 4) * (Math.PI / 2) + (rngV.next() - 0.5) * 0.25, hs);
        }
      }
    }

    for (let z = z0; z < z0 + CHUNK_L; z += 2.2) {
      for (let x = X_MIN + 1; x < X_MAX; x += 2.2) {
        const jx = x + (rng.next() - 0.5) * 1.9;
        const jz = z + (rng.next() - 0.5) * 1.9;
        const d = landDist(jx, jz);
        const h = coastHeight(jx, jz);
        const village = isVillage(jx, jz, d, h);
        const forest = fbm(jx * 0.08 + 3, jz * 0.08 + 7);
        if (!occ.free(jx, jz, 0.5)) continue;
        if (d > BEACH_W + 0.2) {
          if (village) {
            // köy içinde arada bir çalı (evler ayrı geçişte yerleşti)
            const bs = 0.6 + rng.next() * 0.4;
            if (rng.next() < 0.08 && occ.claim(jx, jz, rad('bush', bs, 0.5))) push('bush', jx, h - 0.03, jz, rng.next() * 6.28, bs);
          } else if (d < BEACH_W + 4 && has('palm') && rng.next() < 0.16) {
            // sahil şeridinde palmiye
            const ps = 0.8 + rng.next() * 0.4;
            if (occ.claim(jx, jz, rad('palm', ps, 0.55))) push('palm', jx, h - 0.05, jz, rng.next() * 6.28, ps);
          } else if (rng.next() < 0.2 + forest * forest * 0.8) {
            // eski doğa paketinin çamları tepeden yıldız/çarpı gibi görünüyor: servi modeli yoksa yeni ağaçları kullan
            const cypress = (h > 2 || rng.next() < 0.35) && (hasCustomDecor('cypress') || !hasCustomDecor('olive'));
            const kind: DecorKind = cypress ? 'cypress' : 'olive';
            const ts = cypress ? 0.8 + rng.next() * 0.45 : 0.75 + rng.next() * 0.45;
            // ağaç tepeleri birbirine biraz girebilir (orman dokusu), gövdeler ve evler çakışmaz
            if (occ.claim(jx, jz, rad(kind, ts, 0.55))) push(kind, jx, h - 0.05, jz, rng.next() * 6.28, ts);
          } else if (rng.next() < 0.02) {
            if (has('rock')) push('rock', jx, h, jz, rng.next() * 6.28, 0.7 + rng.next() * 1.1);
            else push('cliff', jx, h - 0.05, jz, rng.next() * 6.28, 0.25 + rng.next() * 0.3);
          } else if (rng.next() < 0.12) {
            const bs = 0.8 + rng.next() * 0.6;
            if (occ.claim(jx, jz, rad('bush', bs, 0.5))) push('bush', jx, h - 0.03, jz, rng.next() * 6.28, bs);
          }
        } else if (d > -1.2 && d < 1 && rng.next() < 0.05) {
          push(has('rock') ? 'rock' : 'cliff', jx, coastHeight(jx, jz) - 0.05, jz, rng.next() * 6.28, has('rock') ? 0.6 + rng.next() * 0.8 : 0.22 + rng.next() * 0.25);
        } else if (d < -3 && d > -14 && rng.next() < 0.004) {
          push('fishingBoat', jx, -0.02, jz, rng.next() * 6.28, 1.6);
        }
      }
    }
    // köy kıyısındaki iskeleler
    for (let z = z0 + 6; z < z0 + CHUNK_L; z += 14) {
      const cx = coastX(z);
      if (fbm((cx + 6) * 0.045 + 50, z * 0.045) > 0.5 && rng.next() < 0.7) {
        push('pier', cx - 3.5, 0, z, Math.PI / 2, 1.6);
        push('fishingBoat', cx - 5, -0.02, z + 1.4, Math.PI / 2 + 0.2, 1.6);
      }
    }
    return mats;
  }
}
