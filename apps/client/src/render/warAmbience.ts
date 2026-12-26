import { Constants } from '@babylonjs/core/Engines/constants';
import { Effect } from '@babylonjs/core/Materials/effect';
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import type { Scene } from '@babylonjs/core/scene';
import { Rng, coastHeight, featureKindDist, landDist } from '@gokpence/shared';

/**
 * Savaş bölgesi ortamı: yanan enkaz/ev/kule/tekne üstünde alev + yükselen duman sütunu, karada yer ateşleri,
 * denizde yanan yakıt lekeleri ve zemin ile uçaklar arasında sürüklenen çok düşük alfalı duman tabakası.
 *
 * Yerleşim saf ve deterministiktir (parça indeksine ve dekor matrislerine bağlı; tohumsuz rastgele çağrısı yok): `planWarChunk`.
 * Çizim: 3 draw call (duman+tabaka, alev, yakıt lekesi), hepsi thin-instance düzlem; tamponlar kurucuda ayrılır,
 * kare başına tahsis yok. Animasyon zamanı renderer'ın `time`'ından; duman/alev konumları kapalı formdur (durumsuz).
 * Terrain her parça kurulup silindiğinde `onChunkBuilt` / `onChunkDisposed` ile haber verir (bkz. terrain.ts `chunkListener`).
 */

// ------------------------------------------------------------ ayar sabitleri (gözle ayarlanır)

/** genel yoğunluk çarpanı: 0 = kapalı, 1 = varsayılan, 2 = iki kat (haritadan `setTheme` ile de çarpılır) */
export const WAR_DENSITY = 1;
/**
 * enkaz dışı dekorun (ev, kule, kayık) tütme olasılığı. Kullanıcı: tekne/bina üstündeki alevler geç beliriyor ve kalabalık;
 * alev yok, yalnız bazılarından ince duman.
 */
export const WAR_BURN_CHANCE = 0.4;
/** tüten çapaların ince alevli olanlarının payı (kalanı yalnız ince duman); enkazda daha sık */
export const WAR_FIRE_SHARE = 0.35;
const WAR_FIRE_SHARE_WRECK = 0.6;
/** enkazın tüten payı; kalanı (~%40) ne alev ne duman: sessiz harabe */
export const WAR_WRECK_SMOKE = 0.6;
/** parça başına üst sınırlar (yoğunluk 1'de); yer ateşi kapalı (alevsiz yer dumanı anlamsız) */
export const WAR_MAX_ANCHORS = 4;
export const WAR_MAX_GROUND = 0;
export const WAR_MAX_SLICK = 0; // kullanıcı: denizin ortasında alev anlamsız; yalnız enkaz/tekne yanar
/** duman: en koyu puf alfası ve yükselirken en büyük puf boyutu çarpanı */
/** ince sürekli duman: çok sayıda küçük, üst üste binen puf (tek puf alfası düşük; sütun kesintisiz görünür) */
export const WAR_SMOKE_ALPHA = 0.85;
export const WAR_SMOKE_SIZE = 1.1;
/** kaynak belirme süresi (sn; parça kurulunca) ve pencerenin üst kenarındaki solma mesafesi: duman birden belirmesin */
const WAR_FADE_IN = 1.2;
const WAR_EDGE_FADE = 8;
/** duman en çok bu irtifaya kadar çıkar (uçuş irtifası ALT_HIGH = 11'in altında: uçak/mermi üstte kalır) */
export const WAR_SMOKE_CEIL = 6;
/** alev boyut ve parlaklık çarpanı */
export const WAR_FLAME_SIZE = 1.5;
export const WAR_FLAME_GAIN = 1.25;
/** sürüklenen duman tabakası: adet, irtifa, en yüksek alfa (<= 0.18), boyut aralığı, rüzgâr hızı (dünya birimi/sn) */
// kullanıcı: alakasız yerde süzülen duman lekeleri gereksiz: tabaka kapalı
export const WAR_HAZE_COUNT = 0;
export const WAR_HAZE_Y = 3.4;
export const WAR_HAZE_ALPHA = 0.13;
export const WAR_HAZE_SIZE: readonly [number, number] = [16, 30];
export const WAR_HAZE_SPEED = 0.9;
/** rüzgâr yönü (birim vektör; +x sağ, -z ekranda aşağı) ve duman sütununun ömrü boyunca sürüklendiği mesafe */
const WIND_X = 0.62;
const WIND_Z = -0.78;
const DRIFT = 4.5;
/** ince duman sütununun rüzgârla uzanma mesafesi: kamera tepeden baktığı için sütun en çok bu izle okunur */
const SMOKE_DRIFT = 7;

/** kare başına ekran bütçesi (en kötü durum; aşılırsa uzaktaki kaynaklar atlanır) */
const MAX_SMOKE = 260;
const MAX_FLAME = 100;
const MAX_SLICK = 16;
const HAZE_N = WAR_HAZE_COUNT;
/** çizilen z penceresi (çapaya göre): geride kalan, görünüş ve ilerisi */
const WIN_BACK = 12;
const WIN_AHEAD = 46;
/** sürüklenen tabakanın z sarma aralığı (çapaya göre) ve kenar solma payı; x sarma yarı genişliği */
const HAZE_Z_LO = -24;
const HAZE_Z_SPAN = 80;
const HAZE_FADE = 10;
const HAZE_X_HALF = 22;

const CHUNK_L = 40;
/** terrain.ts FACADE_SHEAR ile aynı: evlerin çatısı yükseklik başına bu kadar +z kayar */
const FACADE_SHEAR = 0.45;
const SLICK_Y = 0.12;

// ------------------------------------------------------------ saf yerleşim

export type WarType = 'anchor' | 'ground' | 'slick';

export interface WarSource {
  type: WarType;
  x: number;
  /** alevin tabanı (çapada çatı/gövde yüksekliği dahil) */
  y: number;
  z: number;
  /** boyut çarpanı (1 = orta) */
  size: number;
  /** 0..1 tohum: faz, yön, sapma */
  seed: number;
  /** çapa: ince alev de var (yoksa yalnız duman) */
  fire?: boolean;
}

export interface WarAnchor {
  kind: string;
  x: number;
  y: number;
  z: number;
  s: number;
}

/** yanabilen dekor türleri: yanma olasılığı (1 = hepsi, enkaz), alev yüksekliği (ölçek başına), boyut */
const ANCHOR_KINDS: Record<string, { p: number; h: number; size: number; prio: number }> = {
  wreck: { p: WAR_WRECK_SMOKE, h: 0.5, size: 1.15, prio: 0 },
  house: { p: WAR_BURN_CHANCE, h: 1.0, size: 0.9, prio: 1 },
  houseDome: { p: WAR_BURN_CHANCE, h: 1.0, size: 0.9, prio: 1 },
  tower: { p: WAR_BURN_CHANCE, h: 2.2, size: 0.9, prio: 1 },
  fishingBoat: { p: WAR_BURN_CHANCE, h: 0.4, size: 0.8, prio: 1 },
};
const ANCHOR_ORDER = ['wreck', 'house', 'houseDome', 'tower', 'fishingBoat'];

type DecorLists = Readonly<Record<string, readonly (readonly number[])[] | undefined>>;

/** Dekor matrislerinden (16'lık adımlar, satır-düzen: öteleme 12..14, y ölçeği 5) yanabilir çapaları çıkarır. */
export function extractAnchors(decor: DecorLists): WarAnchor[] {
  const out: WarAnchor[] = [];
  for (const kind of ANCHOR_ORDER) {
    const variants = decor[kind];
    if (!variants) continue;
    for (const list of variants) {
      for (let i = 0; i + 15 < list.length; i += 16) {
        out.push({ kind, x: list[i + 12]!, y: list[i + 13]!, z: list[i + 14]!, s: list[i + 5]! });
      }
    }
  }
  return out;
}

/** Konum karması [0,1): çapa seçimi dekor sırasından bağımsız, yalnız konuma bağlı. */
function hash01(a: number, b: number): number {
  let h = Math.imul(Math.round(a * 64) | 0, 0x27d4eb2d) ^ Math.imul(Math.round(b * 64) | 0, 0x165667b1);
  h ^= h >>> 15;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export interface WarEnv {
  /** kıyıya uzaklık: karaya doğru pozitif (shared landDist) */
  land: (x: number, z: number) => number;
  /** zemin yüksekliği (shared coastHeight) */
  height: (x: number, z: number) => number;
}

// Tuz Gölü'nün suyu (3-3) ne kara ne açık deniz sayılır: 0 döner, üstüne krater, yer ateşi ya da yağ lekesi konmaz
const DEFAULT_ENV: WarEnv = { land: (x, z) => (featureKindDist('salt', x, z) < 0 ? 0 : landDist(x, z)), height: (x, z) => coastHeight(x, z) };

/** Bir parçanın en çok kaç kaynak üretebileceği (yoğunluğa göre). */
export function warChunkCap(density: number): number {
  const d = Math.max(0, density);
  return Math.ceil(WAR_MAX_ANCHORS * d) + Math.ceil(WAR_MAX_GROUND * d) + Math.ceil(WAR_MAX_SLICK * d);
}

/**
 * Parça için savaş kaynakları. Deterministik: aynı indeks + aynı çapalar + aynı yoğunluk = aynı liste.
 * Sıra z'ye göre artandır (çizimde pencereye girenleri bulmak için).
 */
export function planWarChunk(index: number, anchors: readonly WarAnchor[], density = WAR_DENSITY, env: WarEnv = DEFAULT_ENV): WarSource[] {
  const d = Math.max(0, density);
  const out: WarSource[] = [];
  if (d <= 0) return out;
  const z0 = index * CHUNK_L;

  // a) dekor çapaları: enkazın tamamı, diğerlerinin ~%40'ı; üst sınır aşılırsa enkaz önce, sonra karma sırası
  const cand: { a: WarAnchor; k: { h: number; size: number; prio: number }; r: number }[] = [];
  for (const a of anchors) {
    const k = ANCHOR_KINDS[a.kind];
    if (!k) continue;
    const r = hash01(a.x, a.z);
    if (r < Math.min(1, k.p * d)) cand.push({ a, k, r });
  }
  cand.sort((p, q) => p.k.prio - q.k.prio || p.r - q.r);
  const maxA = Math.ceil(WAR_MAX_ANCHORS * d);
  for (let i = 0; i < cand.length && i < maxA; i++) {
    const { a, k, r } = cand[i]!;
    const roof = k.h * Math.max(0.5, a.s);
    const facade = a.kind === 'house' || a.kind === 'houseDome' ? FACADE_SHEAR * roof : 0;
    const fire = (r * 13.7) % 1 < (a.kind === 'wreck' ? WAR_FIRE_SHARE_WRECK : WAR_FIRE_SHARE);
    out.push({ type: 'anchor', x: a.x, y: a.y + roof, z: a.z + facade, size: k.size * (0.85 + 0.3 * Math.min(1.5, a.s) / 1.5), seed: (r * 7.31) % 1, fire });
  }

  // b) serbest noktalar: karada 1-3 yer ateşi, denizde 0-2 yakıt lekesi (yoğunlukla ölçeklenir)
  const rng = new Rng((Math.imul(index, 2654435761) + 0x9e3779b9) >>> 0);
  const nGround = Math.min(Math.ceil(WAR_MAX_GROUND * d), Math.round((1 + Math.floor(rng.next() * 3)) * d));
  const nSlick = Math.min(Math.ceil(WAR_MAX_SLICK * d), Math.round(Math.floor(rng.next() * 3) * d));
  for (let n = 0; n < nGround; n++) {
    for (let t = 0; t < 10; t++) {
      const x = -20 + rng.next() * 42;
      const z = z0 + rng.next() * CHUNK_L;
      if (env.land(x, z) < 4) continue;
      const h = env.height(x, z);
      if (h > 3) continue;
      out.push({ type: 'ground', x, y: h, z, size: 0.8 + rng.next() * 0.5, seed: rng.next() });
      break;
    }
  }
  for (let n = 0; n < nSlick; n++) {
    for (let t = 0; t < 10; t++) {
      const x = -22 + rng.next() * 30;
      const z = z0 + rng.next() * CHUNK_L;
      if (env.land(x, z) > -3) continue;
      out.push({ type: 'slick', x, y: SLICK_Y, z, size: 1.1 + rng.next() * 0.9, seed: rng.next() });
      break;
    }
  }
  out.sort((p, q) => p.z - q.z);
  return out;
}

// ------------------------------------------------------------ sprite profilleri

interface Profile {
  flames: number;
  puffs: number;
  /** duman ömrü (sn), yükselme yüksekliği ve puf boyutu (dünya birimi, size ile çarpılır) */
  life: number;
  rise: number;
  puff: number;
}
const PROFILE: Record<WarType, Profile> = {
  // alev yok: ince, açık duman sütunu
  // anchor: ince alev (yalnız fire: true) + kesintisiz ince duman sütunu
  anchor: { flames: 1, puffs: 20, life: 6, rise: 4.5, puff: 0.7 },
  ground: { flames: 0, puffs: 10, life: 4.5, rise: 4, puff: 0.6 },
  slick: { flames: 2, puffs: 3, life: 3.5, rise: 2.5, puff: 1.2 },
};

// ------------------------------------------------------------ doku ve gölgelendirici

const VERT = `
precision highp float;
attribute vec3 position;
attribute vec2 uv;
#ifdef INSTANCES
attribute vec4 world0;
attribute vec4 world1;
attribute vec4 world2;
attribute vec4 world3;
#else
uniform mat4 world;
#endif
#ifdef INSTANCESCOLOR
attribute vec4 instanceColor;
#endif
uniform mat4 viewProjection;
varying vec2 vUV;
varying vec4 vCol;
void main() {
#ifdef INSTANCES
  mat4 w = mat4(world0, world1, world2, world3);
#else
  mat4 w = world;
#endif
  gl_Position = viewProjection * w * vec4(position, 1.0);
  vUV = uv;
#ifdef INSTANCESCOLOR
  vCol = instanceColor;
#else
  vCol = vec4(1.0);
#endif
}`;
const FRAG = `
precision highp float;
varying vec2 vUV;
varying vec4 vCol;
uniform sampler2D tex;
void main() {
  vec4 t = texture2D(tex, vUV);
  gl_FragColor = vec4(t.rgb * vCol.rgb, t.a * vCol.a);
}`;
Effect.ShadersStore['gkWarVertexShader'] = VERT;
Effect.ShadersStore['gkWarFragmentShader'] = FRAG;

export function dyn(scene: Scene, name: string, w: number, h: number): { t: DynamicTexture; ctx: CanvasRenderingContext2D } {
  const t = new DynamicTexture(name, { width: w, height: h }, scene, true);
  const ctx = t.getContext() as CanvasRenderingContext2D;
  ctx.clearRect(0, 0, w, h);
  return { t, ctx };
}

export function finish(t: DynamicTexture): DynamicTexture {
  t.hasAlpha = true;
  t.update();
  t.wrapU = Texture.CLAMP_ADDRESSMODE;
  t.wrapV = Texture.CLAMP_ADDRESSMODE;
  return t;
}

/** kümeli yumuşak lekeler (beyaz; rengi örnek rengi verir). Tohumlu LCG: görünüm her çalıştırmada aynı. */
export function blobTexture(scene: Scene, name: string, seed: number, size: number, blobs: number, spread: number, rMin: number, rVar: number, peak: number): DynamicTexture {
  const { t, ctx } = dyn(scene, name, size, size);
  let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < blobs; i++) {
    const a = rnd() * Math.PI * 2;
    const dd = rnd() * size * spread;
    const x = size / 2 + Math.cos(a) * dd;
    const y = size / 2 + Math.sin(a) * dd;
    const r = size * (rMin + rnd() * rVar);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,255,255,${peak})`);
    g.addColorStop(0.55, `rgba(255,255,255,${peak * 0.45})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  // kenarlar kesin sönsün (kare kenarı görünmesin)
  ctx.globalCompositeOperation = 'destination-in';
  const m = ctx.createRadialGradient(size / 2, size / 2, size * 0.18, size / 2, size / 2, size / 2);
  m.addColorStop(0, 'rgba(0,0,0,1)');
  m.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = m;
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = 'source-over';
  return finish(t);
}

/** alev dili: dikey uzamış; beyaz-sarı çekirdek, turuncu gövde, kırmızı sönen uç. Alt kenar sert, uç yumuşak. */
function flameTexture(scene: Scene): DynamicTexture {
  const w = 64;
  const h = 128;
  const { t, ctx } = dyn(scene, 'warFlameTex', w, h);
  ctx.save();
  ctx.translate(w / 2, h * 0.62);
  ctx.scale(1, 1.55);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.5);
  g.addColorStop(0, 'rgba(255,248,215,1)');
  g.addColorStop(0.25, 'rgba(255,205,90,0.95)');
  g.addColorStop(0.6, 'rgba(255,110,25,0.6)');
  g.addColorStop(1, 'rgba(160,30,8,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-w / 2, -h, w, h * 2);
  ctx.restore();
  // alt yarıyı tabana doğru kıs, uç yukarı doğru incelsin
  ctx.globalCompositeOperation = 'destination-in';
  const v = ctx.createLinearGradient(0, 0, 0, h);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(0.2, 'rgba(0,0,0,0.85)');
  v.addColorStop(0.75, 'rgba(0,0,0,1)');
  v.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';
  return finish(t);
}

/** Çizimde kullanılan örnek tamponu: matris (16) + renk (4), tek mesh. */
export interface Layer {
  mesh: Mesh;
  mtx: Float32Array;
  col: Float32Array;
  n: number;
  cap: number;
}

export function makeLayer(scene: Scene, name: string, tex: Texture, cap: number, add: boolean, alphaIndex: number): Layer {
  const mesh = MeshBuilder.CreatePlane(name, { size: 1 }, scene);
  const mat = new ShaderMaterial(`${name}Mat`, scene, { vertex: 'gkWar', fragment: 'gkWar' }, {
    attributes: ['position', 'uv'],
    uniforms: ['world', 'viewProjection'],
    samplers: ['tex'],
    needAlphaBlending: true,
  });
  mat.setTexture('tex', tex);
  mat.backFaceCulling = false;
  mat.disableDepthWrite = true;
  mat.alphaMode = add ? Constants.ALPHA_ADD : Constants.ALPHA_COMBINE;
  mesh.material = mat;
  mesh.alphaIndex = alphaIndex;
  mesh.isPickable = false;
  mesh.alwaysSelectAsActiveMesh = true;
  mesh.doNotSyncBoundingInfo = true;
  const mtx = new Float32Array(16 * cap);
  const col = new Float32Array(4 * cap);
  mesh.thinInstanceSetBuffer('matrix', mtx, 16, false);
  mesh.thinInstanceSetBuffer('instanceColor', col, 4, false);
  mesh.thinInstanceCount = 0;
  mesh.isVisible = false;
  return { mesh, mtx, col, n: 0, cap };
}

export function flush(l: Layer): void {
  l.mesh.thinInstanceCount = l.n;
  l.mesh.isVisible = l.n > 0;
  if (l.n > 0) {
    l.mesh.thinInstanceBufferUpdated('matrix');
    l.mesh.thinInstanceBufferUpdated('instanceColor');
  }
}

export const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const fract = (x: number): number => x - Math.floor(x);

/** Terrain dinleyicisi (terrain.ts `chunkListener`): parça kurulup silinince haber verir. */
export interface ChunkListener {
  onChunkBuilt(index: number, decor: DecorLists): void;
  onChunkDisposed(index: number): void;
}

interface HazeDef {
  x0: number;
  z0: number;
  w: number;
  h: number;
  rot: number;
  speed: number;
  alpha: number;
}

export class WarAmbience implements ChunkListener {
  private readonly smoke: Layer;
  private readonly flame: Layer;
  private readonly slick: Layer;
  private readonly textures: Texture[] = [];
  private readonly anchors = new Map<number, WarAnchor[]>();
  private readonly plans = new Map<number, WarSource[]>();
  private readonly haze: HazeDef[] = [];
  private density = WAR_DENSITY;
  /** parça indeksi -> kurulduğu an (sync zamanı): kaynaklar WAR_FADE_IN içinde belirir */
  private readonly born = new Map<number, number>();
  private now = 0;
  private themeMul = 1;
  // kamera tabanı (sync başında view matrisinden)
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
    const smokeTex = blobTexture(scene, 'warSmokeTex', 11, 128, 30, 0.2, 0.14, 0.14, 0.5);
    const slickTex = blobTexture(scene, 'warSlickTex', 29, 128, 16, 0.26, 0.1, 0.16, 0.7);
    const flameTex = flameTexture(scene);
    this.textures.push(smokeTex, slickTex, flameTex);
    // çizim sırası: yakıt lekesi (su üstü) < duman/tabaka < alev; hepsi su ve mermi/efektlerden önce/sonra güvenli (alphaIndex 1 = su)
    this.slick = makeLayer(scene, 'warSlick', slickTex, MAX_SLICK, false, 2);
    this.smoke = makeLayer(scene, 'warSmoke', smokeTex, MAX_SMOKE + HAZE_N, false, 3);
    this.flame = makeLayer(scene, 'warFlame', flameTex, MAX_FLAME, true, 4);
    const rng = new Rng(0x4a2f);
    for (let i = 0; i < HAZE_N; i++) {
      const w = WAR_HAZE_SIZE[0] + rng.next() * (WAR_HAZE_SIZE[1] - WAR_HAZE_SIZE[0]);
      this.haze.push({
        x0: (rng.next() * 2 - 1) * HAZE_X_HALF,
        z0: HAZE_Z_LO + rng.next() * HAZE_Z_SPAN,
        w,
        h: w * (0.6 + rng.next() * 0.3),
        rot: rng.next() * Math.PI * 2,
        speed: 0.7 + rng.next() * 0.6,
        alpha: 0.7 + rng.next() * 0.3,
      });
    }
  }

  /**
   * Harita temasından yoğunluk çarpanı. Veri şeması değişmedi: temada `warDensity` (sayı) varsa okunur, yoksa 1.
   * Değişirse bekleyen parçalar yeniden planlanır.
   */
  setTheme(theme?: object): void {
    const v = (theme as { warDensity?: unknown } | undefined)?.warDensity;
    const mul = typeof v === 'number' && Number.isFinite(v) ? Math.max(0, v) : 1;
    this.setMultiplier(mul);
  }

  /** Doğrudan çarpan (geliştirici paneli vb.). */
  setMultiplier(mul: number): void {
    if (mul === this.themeMul) return;
    this.themeMul = mul;
    this.replanAll();
  }

  get effectiveDensity(): number {
    return this.density * this.themeMul;
  }

  onChunkBuilt(index: number, decor: DecorLists): void {
    const a = extractAnchors(decor);
    this.anchors.set(index, a);
    this.plans.set(index, planWarChunk(index, a, this.effectiveDensity));
    this.born.set(index, this.now);
  }

  onChunkDisposed(index: number): void {
    this.anchors.delete(index);
    this.plans.delete(index);
    this.born.delete(index);
  }

  private replanAll(): void {
    for (const [i, a] of this.anchors) this.plans.set(i, planWarChunk(i, a, this.effectiveDensity));
  }

  /** Görünür örnekleri gizler (parça planları kalır; terrain parçaları silince onChunkDisposed ile gider). */
  clear(): void {
    this.smoke.n = 0;
    this.flame.n = 0;
    this.slick.n = 0;
    flush(this.smoke);
    flush(this.flame);
    flush(this.slick);
  }

  /** Çizim durumunu dışarıdan sorgulama (test/gözlem). */
  get counts(): { smoke: number; flame: number; slick: number } {
    return { smoke: this.smoke.n, flame: this.flame.n, slick: this.slick.n };
  }

  // ------------------------------------------------------------ kare

  /**
   * Her kare: pencere içindeki kaynakları ve tabakayı örnek tamponlarına yazar.
   * @param viewM kamera görünüm matrisi (Babylon `getViewMatrix().m`, satır düzeni): billboard tabanı buradan
   */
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
    this.now = time;
    this.smoke.n = 0;
    this.flame.n = 0;
    this.slick.n = 0;

    this.writeHaze(anchorZ, time);

    const zLo = anchorZ - WIN_BACK;
    const zHi = anchorZ + WIN_AHEAD;
    const iLo = Math.floor(zLo / CHUNK_L);
    const iHi = Math.floor(zHi / CHUNK_L);
    for (let ci = iLo; ci <= iHi; ci++) {
      const plan = this.plans.get(ci);
      if (!plan) continue;
      const fadeIn = Math.min(1, (time - (this.born.get(ci) ?? -1e9)) / WAR_FADE_IN);
      for (let k = 0; k < plan.length; k++) {
        const s = plan[k]!;
        if (s.z < zLo || s.z > zHi) continue;
        this.writeSource(s, time, fadeIn * Math.min(1, (zHi - s.z) / WAR_EDGE_FADE));
      }
    }
    flush(this.slick);
    flush(this.smoke);
    flush(this.flame);
  }

  private writeSource(s: WarSource, time: number, fade: number): void {
    if (fade <= 0) return;
    const p = PROFILE[s.type];
    if (this.flame.n + p.flames > MAX_FLAME || this.smoke.n + p.puffs > MAX_SMOKE + HAZE_N) return;
    const seed = s.seed;
    if (s.type === 'slick') {
      if (this.slick.n >= MAX_SLICK) return;
      this.writeSlick(s, time);
    }
    // alevler
    const nFlames = s.type === 'anchor' && !s.fire ? 0 : p.flames;
    for (let k = 0; k < nFlames; k++) {
      const flick = 0.85 + 0.15 * Math.sin(time * 17 + seed * 40 + k * 2.3) + 0.08 * Math.sin(time * 29 + seed * 13 + k * 5.1);
      let ox = 0;
      let oz = 0;
      // ince alev dili (eski geniş alev yerine)
      let w = (s.type === 'anchor' ? 0.42 : 1.1) * s.size;
      let h = (s.type === 'anchor' ? 1.05 : 1.7) * s.size;
      if (s.type === 'ground') {
        const a = seed * 6.28 + k * 2.1;
        ox = Math.cos(a) * 0.45 * s.size;
        oz = Math.sin(a) * 0.45 * s.size;
        w *= 0.55;
        h *= 0.6 + 0.12 * k;
      } else if (s.type === 'slick') {
        const a = seed * 6.28 + k * 3.1;
        ox = Math.cos(a) * 0.7 * s.size;
        oz = Math.sin(a) * 0.7 * s.size;
        w *= 0.6;
        h *= 0.5;
      } else if (k === 1) {
        ox = (seed - 0.5) * 1.1 * s.size;
        oz = -0.3 * s.size;
        w *= 0.7;
        h *= 0.75;
      }
      w *= WAR_FLAME_SIZE * (0.9 + 0.2 * flick);
      h *= WAR_FLAME_SIZE * (0.75 + 0.45 * flick);
      this.writeBillboard(this.flame, s.x + ox, s.y, s.z + oz, w, h, 0, 1, 0.55 + 0.3 * flick, 0.18, 0.92 * fade, 1, WAR_FLAME_GAIN);
    }
    // duman sütunu: rüzgârla eğik, yükseldikçe büyür, açılır ve solar
    const rise = Math.min(p.rise * s.size, Math.max(1.2, WAR_SMOKE_CEIL - s.y));
    const base = s.y + 0.2;
    for (let j = 0; j < p.puffs; j++) {
      const u = fract(time / p.life + seed + j / p.puffs);
      const sway = Math.sin(time * 0.9 + seed * 20 + u * 5) * 0.22 * u;
      const px = s.x + WIND_X * SMOKE_DRIFT * u + sway;
      const pz = s.z + WIND_Z * SMOKE_DRIFT * u;
      const py = base + rise * u;
      // dar başlar, yükseldikçe hafif açılır; tabanda yumuşak belirir, tepede solar
      const sz = p.puff * s.size * WAR_SMOKE_SIZE * (0.6 + 1.0 * u);
      const alpha = WAR_SMOKE_ALPHA * fade * Math.min(1, u * 10) * Math.pow(1 - u, 1.3);
      // açık gri ince duman (eski koyu yangın sütunu yerine)
      const shade = 0.18 + 0.26 * u;
      const roll = seed * 6.28 + j * 1.7 + u * 0.9;
      this.writeBillboard(this.smoke, px, py, pz, sz, sz, roll, shade * 1.03, shade, shade * 0.95, alpha, 0, 1);
    }
  }

  /**
   * Kameraya dönük düzlem. center = (x,y,z); w/h boyut; roll = düzlem içi dönüş; `lift` > 0: yükseklik boyunca
   * kamera "yukarı" yönünde taban noktası sabit kalacak şekilde kaydırılır (alev dili tabanından uzar).
   * Renk (r,g,b) ve alfa: örnek rengi; gain: rgb çarpanı (ekleme için parlaklık).
   */
  private writeBillboard(
    l: Layer, x: number, y: number, z: number, w: number, h: number, roll: number,
    r: number, g: number, b: number, a: number, lift: number, gain: number,
  ): void {
    if (l.n >= l.cap) return;
    const c = Math.cos(roll);
    const s = Math.sin(roll);
    const o = l.n * 16;
    const m = l.mtx;
    // alev (lift != 0): taban sabit, düzlem merkezi yarım boy yukarıda
    const cy = lift ? h * 0.5 : 0;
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
    m[o + 12] = x + this.ux * cy;
    m[o + 13] = y + this.uy * cy;
    m[o + 14] = z + this.uz * cy;
    m[o + 15] = 1;
    const q = l.n * 4;
    l.col[q] = r * gain;
    l.col[q + 1] = g * gain;
    l.col[q + 2] = b * gain;
    l.col[q + 3] = a;
    l.n++;
  }

  /** yere paralel düzlem (yakıt lekesi, duman tabakası): yaw ile döner, w x d boyutunda */
  private writeFlat(l: Layer, x: number, y: number, z: number, w: number, d: number, yaw: number, r: number, g: number, b: number, a: number): void {
    if (l.n >= l.cap) return;
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const o = l.n * 16;
    const m = l.mtx;
    m[o] = c * w;
    m[o + 1] = 0;
    m[o + 2] = -s * w;
    m[o + 3] = 0;
    m[o + 4] = s * d;
    m[o + 5] = 0;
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

  private writeSlick(s: WarSource, time: number): void {
    const pulse = 0.9 + 0.1 * Math.sin(time * 1.3 + s.seed * 20);
    const r = 2.4 * s.size;
    this.writeFlat(this.slick, s.x, s.y, s.z, r * 1.25, r, s.seed * 6.28, 0.04, 0.035, 0.03, 0.62 * pulse);
  }

  /** Sürüklenen duman tabakası: konumlar kapalı formda (rüzgâr x zaman), çapaya göre sarılır; kenarlarda solar. */
  private writeHaze(anchorZ: number, time: number): void {
    const wx = WIND_X * WAR_HAZE_SPEED;
    const wz = WIND_Z * WAR_HAZE_SPEED;
    for (let i = 0; i < this.haze.length; i++) {
      const h = this.haze[i]!;
      // dünyada sabit nokta + rüzgâr; çapaya göre bağıl z [HAZE_Z_LO, HAZE_Z_LO + SPAN) aralığına sarılır
      const zw = h.z0 + wz * h.speed * time;
      let zr = (zw - anchorZ - HAZE_Z_LO) % HAZE_Z_SPAN;
      if (zr < 0) zr += HAZE_Z_SPAN;
      zr += HAZE_Z_LO;
      let xr = (h.x0 + wx * h.speed * time + HAZE_X_HALF) % (2 * HAZE_X_HALF);
      if (xr < 0) xr += 2 * HAZE_X_HALF;
      xr -= HAZE_X_HALF;
      const fz = smooth(HAZE_Z_LO, HAZE_Z_LO + HAZE_FADE, zr) * (1 - smooth(HAZE_Z_LO + HAZE_Z_SPAN - HAZE_FADE, HAZE_Z_LO + HAZE_Z_SPAN, zr));
      const fxm = 1 - smooth(HAZE_X_HALF - 8, HAZE_X_HALF, Math.abs(xr));
      const breathe = 0.85 + 0.15 * Math.sin(time * 0.25 + i * 1.7);
      const a = WAR_HAZE_ALPHA * h.alpha * fz * fxm * breathe;
      if (a < 0.003) continue;
      this.writeFlat(this.smoke, xr, WAR_HAZE_Y + (i % 3) * 0.25, anchorZ + zr, h.w, h.h, h.rot + time * 0.01, 0.42, 0.37, 0.32, a);
    }
  }

  dispose(): void {
    for (const l of [this.smoke, this.flame, this.slick]) {
      l.mesh.material?.dispose();
      l.mesh.dispose();
    }
    for (const t of this.textures) t.dispose();
    this.anchors.clear();
    this.plans.clear();
  }
}
