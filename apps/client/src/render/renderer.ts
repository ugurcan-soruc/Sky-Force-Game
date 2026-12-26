import './babylonSideEffects';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { Layer } from '@babylonjs/core/Layers/layer';
import { Constants } from '@babylonjs/core/Engines/constants';
import { Engine } from '@babylonjs/core/Engines/engine';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator';
import { PERF_ON, perf } from '../perf/perf';
import { liftToCamera, makeSilhouetteShadow } from './silhouette';
import { ColorCurves } from '@babylonjs/core/Materials/colorCurves';
import { Effect } from '@babylonjs/core/Materials/effect';
import { ImageProcessingConfiguration } from '@babylonjs/core/Materials/imageProcessingConfiguration';
import { Material } from '@babylonjs/core/Materials/material';
import { MultiMaterial } from '@babylonjs/core/Materials/multiMaterial';
import { SmartArray } from '@babylonjs/core/Misc/smartArray';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Viewport } from '@babylonjs/core/Maths/math.viewport';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { TrailMesh } from '@babylonjs/core/Meshes/trailMesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { ParticleSystem } from '@babylonjs/core/Particles/particleSystem';
import { DefaultRenderingPipeline } from '@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/defaultRenderingPipeline';
import { Scene } from '@babylonjs/core/scene';
import { ALT_HIGH, K2_SPLASH_R, screenEdgeDz, screenHalfW, BEAM_PLANE_Y, BARREL_ROLL_DURATION, PLAYER_VISUAL_SCALE, SCREEN_ASPECT, BOMB_FALL, LAND_CLEARANCE, aircraftById, VIEW_CENTER_DZ, SCROLL_SPEED, VIEW_ZOOM, ZONE_RADIUS, coastHeight, coastX, landDist, type Bomb, type Bullet, type Enemy, type EnemyDef, type Pickup, type PickupKind, type World, type WorldEvent, type Zone } from '@gokpence/shared';
import { devFlags } from '../dev/dev';
import { VISIBLE_WIDTH } from '../game/layout';
import { CHAPTERS, ENEMIES, resolveTerrainProfile, type Biome, type Clearing, type MapTheme } from '@gokpence/shared';
import { hazeAlpha, skyPreset, type SkyPreset } from './atmosphere';
import { DEFAULT_RAGE_AT, RAGE_FLASH_DECAY, coreLevels, pulseRate, rageAmount, rageCoreColor, rageThreshold, rageVeinColor } from './bossCore';
import { paletteForChapter, hexToRgb, shotHalo, SHOT_EDGE_DARK } from './palette';
import { Clouds } from './clouds';
import { HAZE_HOLES, Haze } from './haze';
import { buildPartViews, createDetachedPart, isSplitPartNode, partRingColor, stepDetachedPart, type DetachedPartState, type PartView } from './bossParts';
import { buildBossCoreRing, clonePartMeshesIntoDetached, decoratePartViews } from './bossPartVisuals';
import { Fx, type EnemyShotCtx, type Trail } from './fx';
import { HazardFx } from './hazards';
import { BossCues } from './bossCues';
import { entryHeading } from './entryHeading';
import { ConsumableFx } from './consumables';
import { WarAmbience } from './warAmbience';
import { BattleBackdrop } from './battleBackdrop';
import { ENEMY_OUTLINE_WIDTH, PROP_MAX_STEP, PROP_RATE, applyEnemyPalette, brightenGroundHulls, buildAircraft, buildEnemy, glbHullBeam, infection, loadModelManifest, makeAfterburner, outlineEnemyMeshes, setEnemyLightGain, setEnemyOutlineBiome, setEnemyOutlineColor, setEnemyOutlineWidth, type AircraftModel, type EnemyModel } from './models';
import { OzCrystals } from './oz';
import { WARM_WINDOW_AIR, WARM_WINDOW_SLOW, warmCounts, warmOrder } from './warm';
import { WarmDraw } from './warmDraw';
import { TUNE } from './tune';
import { FillGuard, ResolutionGovernor, TIER_SETTINGS, qualityTier, scaleRange, type QualityTier, type TierSettings } from './quality';
import { seatBase, seatHeight, seatOnGround, seatTilt, type GroundSeat, type SeatBase } from './groundSeat';
import { BAKE_LAYER, CoastTerrain } from './terrain';
import { PICKUP_STYLE, createFxTextures, type FxTextures } from './textures';
import { Water, type WakeSource } from './water';
import { MAX_WAKES } from './waterShader';

const SUN_DIR = new Vector3(-0.5, -1, 0.28).normalize();
/** sis rengi ve yoğunluğu gökyüzü temasına göre yerinde değişir (setTheme); sahne/su aynı nesneyi kullanır */
const FOG = Color3.FromHexString('#a9c8da');
/** oyuncu roket (yeşil), bomba (altın sarısı) ve düşman mühimmatı (hale rengi) konturu: ekranda CSS pikseli */
const SHOT_OUTLINE_PX = 2;
/** tamir alanı işaretinin zeminden kaldırıldığı yükseklik (dekorun en yükseğinin üstü, uçuş irtifasının altı; bkz. syncZones) */
const ZONE_LIFT = 6;
const BOMB_OUTLINE_COLOR = new Color3(1, 0.78, 0.16);
let FOG_DENSITY = 0.0055;

type CamMode = 'menu' | 'game' | 'hangar';
/** hangar ekranı: kamera yalnız bu bitteki ağları (uçak, gölgesi) ve hangar arka planını çizer */
/** vinyet rengi (çarpma kipi): normalde koyu lacivert, hasarda kırmızı */
const VIGNETTE_BASE = { r: 0.03, g: 0.03, b: 0.045 };
const HURT_TINT = { r: 1, g: 0.05, b: 0.08 };
const VIGNETTE_WEIGHT = 3.1;
const HURT_WEIGHT = 13;
const HANGAR_MASK = 0x10000000;
/** hangar arka planı (Blender'da render edilmiş hangar içi, tools/blender/hangar_sahne.py) */
const HANGAR_BG_URL = 'ui/hangar.jpg';
/** hangarda uçağın ekran dikey konumu (NDC, -1 alt); hg-arrow okları aynı orana --hg-plane-y ile bağlanır */
const HANGAR_NDC_Y = -0.24;
const NORMAL_MASK = 0x0fffffff;

type BossKind = 'mini' | 'final' | null;

interface TurretTip {
  node: TransformNode;
  tipLocal: Vector3;
  px: number;
  pz: number;
}

interface EnemyView {
  model: EnemyModel;
  shadow: Mesh;
  meshes: AbstractMesh[];
  kind: string;
  radius: number;
  sea: boolean;
  /** kara düşmanı (layer 'ground') */
  ground: boolean;
  boss: BossKind;
  /** kök ölçeği (deniz gemileri SEA_SCALE) */
  baseScale: number;
  /** görsel boy/en (ölçek dahil) ve gövde sınırlarının merkezi (kök uzayında) */
  len: number;
  width: number;
  cx: number;
  cz: number;
  /** güverte yüksekliği (kök y'sinden; yalnız deniz) */
  deckY: number;
  /** son senkronda gemi pruva açısı (sim e.yaw; PI = pruva −z/oyuncu): cx/cz/along/side kök yerel ofsetlerini dünyaya çevirir */
  yaw: number;
  /** son senkronda dünya konumu/hızı (olay eşleme, dümen suyu) */
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  punchT: number;
  /** 0 yok, 1 beyaz, 2 sıcak ton (renderOverlay rengi) */
  flashState: number;
  /** boss flaş kısıtı: son flaşın açıldığı zaman (renderer saati) */
  flashAt: number;
  smoke: Trail | null;
  fire: Trail | null;
  /** duman noktasının gövde boyunca/yanal kayması (-0.5..0.5 oranı) */
  along: number;
  side: number;
  /** görev hedefi işareti (sarı halka + aşağı bakan ok); gerektiğinde kurulur */
  marker?: TransformNode;
  /** boss: Kovan çekirdek/damar malzemesinin boss'a özel klonları (paylaşılan malzeme diğer gemileri etkilemesin) */
  bossCore?: BossCore;
  /** boss çekirdek nabız fazı (rad), öfke eşiği aşıldı mı, öfke parlaması (1 -> 0) */
  pulse: number;
  enraged: boolean;
  rageFlash: number;
  /** parçalı boss: parça görselleri (def.parts sırasıyla); parçasız düşmanda undefined */
  parts?: PartView[];
  /** parçalı boss: çekirdek fazı karışımı 0..1 (e.core bayrağına yumuşak geçiş); 'core' parlamasının oynayıp oynamadığı */
  coreMix: number;
  coreBurst: boolean;
  /** çekirdek fazında açılan hedef halkası */
  coreRing?: Mesh;
  coreRingMat?: StandardMaterial;
  /** taret namlu ucu bilgileri (render: gerçek 3B namlu ucundan ateş) */
  turretTips: TurretTip[];
  /** def.weapons sırasıyla (veya def.fire[0]) eşleşen taret namlu ucu */
  weaponTips: (TurretTip | null)[];
  /** def.parts sırasıyla parçaya bağlı taret namlu ucu (çok namlulu `parts` silahı: ateş eden parçanın ucu); yoksa null */
  partTips: (TurretTip | null)[];
  /** kara: gövdenin altındaki zemin düzlemi (SEAT_STEP kadar yol alınınca yenilenir) ve yumuşatılmış eğim */
  seat: GroundSeat;
  /** kara: modelin yere değen noktaları */
  seatOn: SeatBase | null;
  slopeX: number;
  slopeZ: number;
}

interface DetachedPartView {
  state: DetachedPartState;
  root: TransformNode;
  smoke: Trail | null;
  fire: Trail | null;
  seed: number;
}

/** Boss'un çekirdek görünümü: klon malzemeler, çekirdek merkezi (kök yerel uzayı, ölçeksiz), öfke eşiği (hp oranı). */
interface BossCore {
  core: StandardMaterial | null;
  veins: StandardMaterial | null;
  at: Vector3;
  rageAt: number;
}

interface ZoneView {
  root: TransformNode;
  ring: Mesh;
  fill: Mesh;
  mat: StandardMaterial;
  fillMat: StandardMaterial;
}

interface Sinking {
  view: EnemyView;
  t: number;
  dur: number;
  boss: BossKind;
  chain: number;
  done: boolean;
  rollSign: number;
  pitchSign: number;
  rollMax: number;
  pitchMax: number;
  drop: number;
  y0: number;
  baseRx: number;
  baseRz: number;
  foamT: number;
  /** gemi: batış (varsayılan); air/ground: gemi olmayan boss ölümü (wreckDeath) */
  mode?: 'air' | 'ground';
}

/** Havuzlu drop görseli: kameraya dönük rozet + ışıma (billboard) ve yatay dönen halka. */
interface PickupSlot {
  badge: Mesh;
  glow: Mesh;
  ring: Mesh;
  /** son senkron karesi (görünmeyen drop'u serbest bırakmak için) */
  stamp: number;
  t0: number;
}

/** Namlu ışığı havuz öğesi: istasyonun uçak merkezine göre x ofseti, geçen süre */
interface MuzzleFlash {
  mesh: Mesh;
  off: number;
  t: number;
}

/** Kanat Eri: oyuncu modelinin %70 ölçekli kopyası; k = belirme ilerlemesi (0..1) */
interface Wingman {
  model: AircraftModel;
  meshes: AbstractMesh[];
  node: TransformNode;
  trail: TrailMesh;
  k: number;
}

const EB_SNAP = 64;
/** bulut örtü kaçınması için izlenen en çok konum (düşmanlar + oyuncu) */
const OCC_MAX = 64;
/** kara birimlerinin yer gölgesinde varsayılan gövde yüksekliği (güneş yönünde kayma payı) */
const GROUND_SHADOW_H = 0.9;
/** kara düşmanının altındaki zemin düzlemi bu kadar yol alınınca yeniden ölçülür (her kare değil) */
const SEAT_STEP = 0.3;
const WING_SCALE = 0.7;
const WING_FADE = 0.3;
const BOOM_DUR = 0.4;
const STREAK_COUNT = 6;
/** lazer işaretleme (TB2/TB3/Akıncı; kırmızı) ve MURAD AESA kilidi (camgöbeği-yeşil); işaret havuzu boyu (Akıncı çok hedef işaretler) */
const LASER_RED = new Color3(1, 0.12, 0.1);
const RADAR_GREEN = new Color3(0.3, 1, 0.75);
const MARK_POOL = 10;

interface KindInfo {
  radius: number;
  sea: boolean;
  boss: BossKind;
}

// ---- ayarlanabilir sabitler (vuruş / ölüm hissi)
/** deniz katmanı gemilerinin görsel ölçeği */
const SEA_SCALE = 1.6;
/** isabet "punch": süre (sn) ve ölçek artışı (hava / gemi / boss) */
const PUNCH_T = 0.08;
/** kopan boss parçası klonunun büyütmesi (okunurluk) */
const DETACH_SCALE = 1.3;
/** boss evre geçişi dokunulmazlık süresi (sim BOSS_PHASE_INVULN ile aynı, sn): kalkan sönme oranı için */
const BOSS_INVULN_TOTAL = 1.8;
const PUNCH_AIR = 0.07;
const PUNCH_SEA = 0.025;
const PUNCH_BOSS = 0.012;
/** taret dönüş hızı (rad/sn) */
const TURRET_RATE = 2.5;
/** batış süresi: r=1.5 -> 1.5 sn, r=5.2 -> ~5 sn */
const SINK_MIN = 1.5;
const SINK_PER_R = 0.946;
/** boss zinciri: süre (sn) ve patlama sayısı */
const BOSS_CHAIN: Record<'mini' | 'final', { dur: number; count: number }> = {
  mini: { dur: 2.5, count: 6 },
  final: { dur: 3.0, count: 10 },
};
/** kara boss enkazı: en uzun kalış (sn) ve ekran dışı sayılma eşiği (çapa z'sine göre; sim despawnDz -22'nin biraz üstü) */
const GROUND_WRECK_MAX = 16;
const GROUND_WRECK_OFFSCREEN_DZ = -14;
/** ilk çizim karesi, shader'lar hazır değilse en çok bu kadar kare ertelenir */
const WARM_TRIES = 40;
/** boss ölümü boyunca sürekli sarsıntı seviyesi (addShake tavanı 1.2) */
const BOSS_SHAKE: Record<'mini' | 'final', number> = { mini: 0.3, final: 0.4 };
const FOAM = new Color3(0.85, 0.95, 1);
const WARM = new Color3(1, 0.78, 0.45);
/** boss çekirdeği: sakin renkler bölüm paletinden (infection.coreColor/veinColor), öfke renkleri paletten türer (setChapter) */
const STAGE_RING = new Color3(0.45, 0.9, 1);
const RAGE_RING = new Color3(1, 0.5, 0.18);
const FLASH_WHITE = new Color3(1, 1, 1);
const FLASH_WARM = new Color3(1, 0.72, 0.4);
/** parçalı boss: çekirdek fazına renk/nabız geçiş hızı (1/sn) */
const CORE_MIX_RATE = 3.5;
/** boss isabet flaşının opaklığı (diğer düşmanlarda 0,6) */
const BOSS_FLASH_ALPHA = 0.14;
/** boss isabet flaşı süresi ve iki flaş arası en az süre (sn) */
const BOSS_FLASH_DUR = 0.04;
const BOSS_FLASH_GAP = 0.18;
/** hava düşmanı gölge alfası (oyuncu ve kara için silhouette.ts varsayılanı) */
const AIR_SHADOW_ALPHA = 0.3;
/** oyuncu gölgesi biraz daha koyu: ağaç gölgelerinin arasında kaybolmasın */
const PLAYER_SHADOW_ALPHA = 0.7;
/** uçan birimin gölgesi zeminin bu kadar üstünde durur (ağaç tepeleri gölgeyi kesmesin) */
const AIR_SHADOW_LIFT = 1.4;
/** teleferik halatı: kabin kökünün üstündeki yükseklik (askı kıskacı), kalınlık ve ekranın iki yanına taşan boy (birim) */
const ROPE_UP = 1.55;
const ROPE_D = 0.13;
const ROPE_LEN = 90;

/** namlu ışığı ve drop havuz boyları */
const MUZZLE_POOL = 8;
const PICKUP_POOL = 4;
/** drop rozet düzlemi kenarı (dünya birimi): rozet çapı ≈ 1.7 (dokuda 232/512 px) */
const PICKUP_PLANE = 3.75;
/** rozet mermi irtifasının bu kadar altında çizilir: düşman mermisi rozetin arkasında kaybolmasın */
const PICKUP_DROP = 1.2;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** Babylon sahnesi: arazi, deniz, uçaklar, efektler, kamera ve post-processing. */
export class Renderer {
  readonly engine: Engine;
  readonly scene: Scene;
  readonly camera: FreeCamera;
  private pipeline!: DefaultRenderingPipeline;
  /** cihaz kalite katmanı ve ayarları (quality.ts); high = masaüstü, değerler bugünküyle aynı */
  private readonly tier: QualityTier;
  private readonly qs: TierSettings;
  private governor: ResolutionGovernor | null = null;
  private curScale = 1;
  private terrain!: CoastTerrain;
  private water!: Water;
  private clouds!: Clouds;
  /** alçak pus (sis teması / açılış pusu); alfası her senkronda haritadan hesaplanır */
  private haze!: Haze;
  private hazeK = 0;
  /** gökyüzü teması: ışıklar, güncel ön ayar, yağmur ve şimşek durumu (bkz. setTheme) */
  private sunLight!: DirectionalLight;
  private hemiLight!: HemisphericLight;
  private sky: SkyPreset = skyPreset('day');
  private rain: ParticleSystem | null = null;
  private snow: ParticleSystem | null = null;
  /** açık renkli zemin (kar, kireçtaşı, boz tepe): düşman mermisine koyu kenar verilir */
  private paleGround = false;
  private rainAt = new Vector3(0, 36, 0);
  private bolt = -1;
  private boltClock = 0;
  private nextBolt = 5;
  fx!: Fx;
  private hazardFx!: HazardFx;
  private bossCues!: BossCues;
  private consumableFx!: ConsumableFx;
  private war!: WarAmbience;
  private backdrop!: BattleBackdrop;
  private tx!: FxTextures;
  private oz!: OzCrystals;
  private shadows!: ShadowGenerator;

  private player: AircraftModel | null = null;
  private playerId = '';
  private playerShadow!: Mesh;
  /** teleferik halatları (halatın dünya z'si → ağ); kabin düşse de ekrandan çıkana dek kalır */
  private ropes = new Map<number, Mesh>();
  private trails: TrailMesh[] = [];
  private trailNodes: TransformNode[] = [];
  /** namlu ışığı havuzu (kanat altı istasyonları); hardpointZ uçak seçilince güncellenir */
  private flashes: MuzzleFlash[] = [];
  private flashIdx = 0;
  private lastMuzzlePuff = -1;
  private hardpointZ = 0;
  private flashV = new Vector3();

  private views = new Map<number, EnemyView>();
  private pools = new Map<string, EnemyView[]>();
  /**
   * ön ısıtma kuyruğu: haritadaki her düşman türünden aynı anda doğan en büyük grup kadar kopya (warm.ts), görev başında
   * kare başına bir tane kurulur; kuyruk bitince hepsi havuza konur. Türün ilk kopyasında gölgelendiriciler derlenir.
   */
  private warmQ: EnemyDef[] = [];
  private warmMap: unknown = null;
  /** ısınma sürerken kurulmuş, gizli tutulan kopyalar (havuza dönerse acquire onları geri verir, yeni kopya kurulmaz) */
  private warmHeld: EnemyView[] = [];
  /** sürmekte olan önceden derleme sayısı (forceCompilationAsync) */
  private warmCompiling = 0;
  /**
   * Isındırma bütçesi (ms/kare). 0: kare başına bir kopya (oyunda). Görev başı perdesi kapalıyken controller açar:
   * kuyruk perde altında biter, giriş animasyonu sırasında model kurma/derleme takılması kalmaz.
   */
  warmBudgetMs = 0;
  /** dinamik çözünürlük donuk (açılış/görev perdesi: controller her karede ayarlar) */
  scaleHold = false;
  private fillGuard: FillGuard | null = null;
  private gpuLow = false;

  /** haritanın ilk çizimleri (WarmDraw) perde altında yapılmayı bekliyor; tries: shader'ı hazır olmayan kare sayısı */
  private warmDue = false;
  private warmTries = 0;
  /** kuyrukta her türün ilk kopyasından sonra kalan ek kopya sayısı: kuyruk buna inince her tür çizilebilir */
  private warmExtra = 0;
  /** ilk çizim karesinin GPU'da bittiği an (perde o zamana dek açılmaz) */
  private warmFence: WebGLSync | null = null;
  private warmWorld: World | null = null;

  /** Bu haritanın ısındırması sürüyor mu (kuyruk, derleme ya da ilk çizim) */
  get warmPending(): boolean {
    return this.warmQ.length > 0 || this.warmCompiling > 0 || this.warmDue || !this.warmDrawn();
  }
  private sinking: Sinking[] = [];
  private detachedParts: DetachedPartView[] = [];
  /** bölüm paletinden türeyen boss öfke renkleri (setChapter) */
  private coreRage = new Color3(1, 0.3, 0.06);
  private veinRage = new Color3(1, 0.3, 0.85);
  private kinds = new Map<string, KindInfo>();
  private playerAlive = true;
  private lastHitPuff = 0;
  private tmpM = Matrix.Identity();
  private tmpV = new Vector3();
  private tmpP = new Vector3();
  private tmpC = new Color3();
  /** project() ön-ayırmaları ve önbellekli tuval boyutu (her çağrıda clientWidth/clientHeight reflow'u olmasın) */
  private projIn = new Vector3();
  private projOut = new Vector3();
  private projVp = new Viewport(0, 0, 1, 1);
  private canvasW = 0;
  private canvasH = 0;
  private lastOutlineW = 0;
  private lastOutlineH = 0;
  private lastOutlineFov = 0;
  private lastOutlineMode: CamMode | '' = '';
  /** düşman mermisi çarpma tespiti için oyuncu bağlamı (kare başı yerinde güncellenir) */
  private readonly shotCtx: EnemyShotCtx = { x: 0, z: 0, rolling: false };
  private wakePool: WakeSource[] = Array.from({ length: MAX_WAKES }, () => ({ x: 0, z: 0, len: 0, width: 0, speed: 0, fx: 0, fz: 1 }));
  private wakeList: WakeSource[] = [];
  private pickupViews = new Map<number, PickupSlot>();
  private pickupFree: PickupSlot[] = [];
  private pickupStamp = 0;
  private pickupMats!: Record<PickupKind, { badge: StandardMaterial; ring: StandardMaterial; glow: StandardMaterial }>;
  private zoneViews = new Map<number, ZoneView>();
  private bombViews = new Map<number, Mesh>();
  private bombPool: Mesh[] = [];
  /** oyuncu roket/bomba ve düşman mühimmatı konturu kalınlığı (dünya birimi): ekranda SHOT_OUTLINE_PX kalsın diye kameradan hesaplanır */
  private shotOutlineW = 0.12;

  private camMode: CamMode = 'menu';
  /** menü kamerasının uzaklık çarpanı: geniş uçak (Akıncı) vitrinde ekrana sığsın */
  private menuZoom = 1;
  private blend = 0;
  private blendFrom: { pos: Vector3; target: Vector3; fov: number } | null = null;
  private shake = 0;
  /** hasar kızarması 1 → 0 (bkz. updateHurt) */
  private hurt = 0;
  private hurtDirty = false;
  /** LDR'de son yazılan kızarma kademesi */
  private hurtK = -1;
  private time = 0;
  /** menüde sahnenin kendi kaydırması */
  private showcaseZ = 0;
  /** hangar ekranı: arka plan katmanı, açık mı, uçak değişiminde yandan kayma (-1..1), kilitli siluet */
  private hangarBg: Layer | null = null;
  private hangarOn = false;
  private hangarSlide = 0;
  /** hangar çerçevesi: model sınır kutusunun merkezi (kök yerel, yaw=0) ve yatay yarıçapı (köşegen/2); manifest boyundan bağımsız ölçülür */
  private hangarC = new Vector3(0, 0, 0);
  private hangarR = 2.5;
  private playerLocked = false;
  anchorZ = 0;
  playerPos = new Vector3(0, ALT_HIGH, 2);
  /** Kazanma çıkış uçuşu: uçağın görsel ileri ofseti (dünya birimi); 0 = normal */
  private exitZ = 0;
  /** Kızılelma art yakıcı alevi (yalnız Kızılelma) ve Ses Duvarı güçlenmesi 0..1 */
  private jetFlame: Mesh | null = null;
  private jetBoost = 0;
  private playerVx = 0;
  private playerDz = 0;
  private rollTimer = 0;
  private rollDir: -1 | 1 = 1;
  private wasRolling = false;

  // ---- yetenek görselleri (Kanat Eri, Ses Duvarı); hepsi havuzlu, kare başına yeni nesne yok
  private wings: Wingman[] = [];
  private wingPos = [new Vector3(), new Vector3()];
  private wingActive = false;
  private wingTrailMat: StandardMaterial | null = null;
  private boom: { mesh: Mesh; mat: StandardMaterial; t: number } | null = null;
  private streaks: Mesh[] = [];
  private streakMat: StandardMaterial | null = null;
  // MAM-L lazer işaretleme / MURAD AESA radar kilidi: World.abilityMarks dolu ve markT > 0 iken çizilir (havuz ilk işarette kurulur)
  private abilMarks: World['abilityMarks'] = [];
  private markT = 0;
  private markDur = 1;
  private markFx: { lasers: Mesh[]; reticles: Mesh[]; locks: Mesh[]; laserMat: StandardMaterial; reticleMat: StandardMaterial; lockMat: StandardMaterial } | null = null;
  private sonicOn = false;
  private sonicFade = 0;
  /** önceki senkron karesinin düşman mermi konumları (Ses Duvarı'nda silinenlere sönme kıvılcımı) */
  private prevEb = new Float32Array(EB_SNAP * 3);
  private prevEbN = 0;
  private readonly occ = new Float32Array(OCC_MAX * 2);
  private occN = 0;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.tier = qualityTier();
    this.qs = TIER_SETTINGS[this.tier];
    // Babylon 9 shader'ları referans sayacıyla tutar: son kullanıcı (ör. silinen arazi parçasının pişirme RTT'si)
    // gidince program silinir, sonraki parçada yeniden derlenir (Mali'de parça başına ~65 ms). Derlenen her
    // varyant motor ömrü boyunca önbellekte kalsın (varyant sayısı sınırlı).
    Effect.PersistentMode = true;
    this.engine = new Engine(canvas, true, { stencil: true, preserveDrawingBuffer: false, antialias: this.qs.canvasAntialias }, true);
    this.canvasW = canvas.clientWidth;
    this.canvasH = canvas.clientHeight;
    if (this.qs.dynamicResolution) this.governor = new ResolutionGovernor(scaleRange(this.qs, window.devicePixelRatio || 1));
    if (this.qs.gpuFloor !== undefined) this.fillGuard = new FillGuard();
    this.applyDprCap();
    perf.mark('bootEngine');
    this.scene = new Scene(this.engine);
    // oyun Babylon seçimini (pick) kullanmıyor: parmak sürüklerken her olayda sahneye ışın testi yapılmasın (mobil CPU)
    this.scene.skipPointerMovePicking = true;
    this.scene.skipPointerDownPicking = true;
    this.scene.skipPointerUpPicking = true;
    // Kapalı ağlar (havuzdaki düşmanlar, pişirme tabanları: ~680 ağın ~510'u) görünürlük taramasına hiç girmesin: Babylon
    // kapalı olduğuna bakmadan önce her birinde isReady (malzeme + doku denetimi) çalıştırıyordu, karenin ~%13'ü.
    const open = new SmartArray<AbstractMesh>(256);
    this.scene.getActiveMeshCandidates = () => {
      open.reset();
      for (const m of this.scene.meshes) if (m.isEnabled()) open.push(m);
      return open;
    };
    this.camera = new FreeCamera('cam', new Vector3(0, 30, -17), this.scene);
    this.camera.minZ = 0.5;
    this.camera.maxZ = 600;
    // geliştirme: tarayıcı konsolundan sahne incelemesi için
    if (import.meta.env.DEV || import.meta.env.VITE_ALLOW_DEV === '1') (window as unknown as { __renderer: Renderer }).__renderer = this;
  }

  /** çizim ölçeğini uygular: governor varsa (high/low) onun güncel ölçeği (DPR değişince aralığı yenilenir); yoksa (mid) min(DPR, maxScale) sabit, GPU yetişmediyse gpuFloor */
  private applyDprCap(): void {
    const range = scaleRange(this.qs, window.devicePixelRatio || 1);
    this.governor?.setRange(range);
    this.curScale = this.governor ? this.governor.scale : this.gpuLow ? Math.min(range.max, this.qs.gpuFloor!) : range.max;
    this.engine.setHardwareScalingLevel(1 / this.curScale);
  }

  /** görünen arazi pişti mi (açılışta yükleme ekranı bunu ve akıcı kareleri bekler) */
  get terrainReady(): boolean {
    return this.terrain.ready;
  }

  /** ölçüm raporu için: etkin katman, güncel çizim ölçeği, bloom ve kontur durumu */
  qualityInfo(): { tier: string; scale: number; bloom: boolean; outlines: boolean } {
    return { tier: this.tier, scale: this.curScale, bloom: this.qs.bloom !== null, outlines: this.qs.outlines };
  }

  async init(): Promise<void> {
    const s = this.scene;
    s.clearColor = new Color4(FOG.r, FOG.g, FOG.b, 1);
    // sis yok (PR #2): PBR sisi GLB renklerini soldurup beyazlatıyordu; tema yalnız arka plan rengini ve deniz paletini verir
    s.fogMode = Scene.FOGMODE_NONE;
    s.ambientColor = new Color3(0.25, 0.27, 0.3);

    const hemi = new HemisphericLight('hemi', new Vector3(0.2, 1, -0.1), s);
    hemi.intensity = 0.62;
    hemi.diffuse = new Color3(0.78, 0.87, 1);
    hemi.groundColor = new Color3(0.42, 0.36, 0.3);
    hemi.specular = Color3.Black();
    // ışık yönü kopya: tema değişince yerinde güncellenir; SUN_DIR (uçak blob gölgesi) sabit kalır
    const sun = new DirectionalLight('sun', SUN_DIR.clone(), s);
    sun.intensity = 1.75;
    sun.diffuse = new Color3(1, 0.94, 0.84);
    sun.position = new Vector3(40, 80, -20);
    this.sunLight = sun;
    this.hemiLight = hemi;
    // Gölge haritası yalnızca arazi pişirilirken kullanılır (bkz. terrain.ts): mobil WebView için 2048.
    // Uçak ve düşmanların gölgesi yere düşen yumuşak lekeler (blob).
    // boyut/kalite katmandan (high: 2048 + yüksek PCF; telefonda 1024: her arazi parçası pişirmesinde bir kez çizilir)
    this.shadows = new ShadowGenerator(this.qs.shadowMapSize, sun);
    this.shadows.usePercentageCloserFiltering = true;
    this.shadows.filteringQuality =
      this.qs.shadowQuality === 'high' ? ShadowGenerator.QUALITY_HIGH : this.qs.shadowQuality === 'medium' ? ShadowGenerator.QUALITY_MEDIUM : ShadowGenerator.QUALITY_LOW;
    this.shadows.bias = 0.0015;
    // gölgede kalan ışık oranı (0 = simsiyah); asıl değer CoastTerrain/DecorOptions'tan gelir
    this.shadows.darkness = 0.7;
    sun.autoUpdateExtends = true;
    sun.autoCalcShadowZBounds = true;

    perf.mark('bootSceneSetup');
    this.tx = createFxTextures(s);
    perf.mark('bootFxTextures');
    await loadModelManifest(s);
    perf.mark('bootModels');
    this.terrain = new CoastTerrain(s, { sun, hemi, shadows: this.shadows }, () => {}, this.tx.blob);
    await this.terrain.loadAssets();
    perf.mark('bootDecor');
    this.water = new Water(s, SUN_DIR, this.tier !== 'high');
    this.clouds = new Clouds(s);
    this.haze = new Haze(s);
    this.fx = new Fx(s, this.tx, this.tier !== 'high');
    this.hazardFx = new HazardFx(s, this.fx, (a) => this.kick(a, 0.5));
    this.bossCues = new BossCues(s, this.tx);
    this.consumableFx = new ConsumableFx(s);
    // savaş ortamı: parça kurulup silinince terrain haber verir; her kare frame() içinde senkronlanır
    this.war = new WarAmbience(s);
    this.backdrop = new BattleBackdrop(s);
    this.terrain.chunkListener = {
      onChunkBuilt: (i, decor) => {
        this.war.onChunkBuilt(i, decor);
        this.backdrop.onChunkBuilt(i, decor);
      },
      onChunkDisposed: (i) => {
        this.war.onChunkDisposed(i);
        this.backdrop.onChunkDisposed(i);
      },
    };

    this.pipeline = new DefaultRenderingPipeline('pipe', this.qs.hdr, s, [this.camera]);
    const p = this.pipeline;
    // Son işleme kendi ayarını kullanır. Sahnenin ortak ayarına her malzeme (~380) abone; şimşekte her karede pozlama
    // değişince hepsi kirlenip yeniden değerlendiriliyordu (render ~0.8 ms → ~9.6 ms). Pipeline her yeniden kurulduğunda
    // sonişlemeyi sahne ayarıyla baştan yarattığı için ayar her kurulumda yeniden bağlanır.
    // Yalnız HDR'de: LDR'de (mid/low) Babylon ton eşlemeyi malzemelerde sahne ayarıyla yapar (applyByPostProcess=false);
    // ayrı ayar bağlanırsa malzemeler ton eşlemesiz kalır ve açık renkli kara beyaza patlar.
    if (this.qs.hdr) {
      const ppConfig = new ImageProcessingConfiguration();
      const bindPP = () => {
        if (p.imageProcessing && p.imageProcessing.imageProcessingConfiguration !== ppConfig) p.imageProcessing.imageProcessingConfiguration = ppConfig;
      };
      bindPP();
      p.onBuildObservable.add(bindPP);
    }
    p.samples = this.qs.samples;
    // kenar yumuşatma: masaüstünde MSAA (samples = 2), telefonda FXAA (katman ayarı); sharpen, chromaticAberration ve grain kapalı
    p.fxaaEnabled = this.qs.fxaa;
    const bloom = this.qs.bloom;
    p.bloomEnabled = bloom !== null;
    p.bloomThreshold = 0.78;
    if (bloom) {
      p.bloomKernel = bloom.kernel;
      p.bloomScale = bloom.scale;
    }
    p.imageProcessingEnabled = true;
    const ip = p.imageProcessing;
    ip.toneMappingEnabled = true;
    ip.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
    ip.exposure = 1.05;
    // savaş havası: daha derin kontrast, hafif kısık doygunluk, kenarlarda koyu duman vinyeti
    ip.contrast = 1.28;
    ip.vignetteEnabled = true;
    ip.vignetteWeight = 3.1;
    ip.vignetteStretch = 0.45;
    ip.vignetteColor = new Color4(0.03, 0.03, 0.045, 0);
    ip.colorCurvesEnabled = true;
    const curves = new ColorCurves();
    curves.globalSaturation = 4;
    // sıcak ateş vurguları (turuncu parlaklık), soğuk çelik-mavi gölgeler
    curves.highlightsHue = 32;
    curves.highlightsDensity = 26;
    curves.highlightsSaturation = 12;
    curves.shadowsHue = 215;
    curves.shadowsDensity = 24;
    ip.colorCurves = curves;
    p.sharpenEnabled = false;
    p.chromaticAberrationEnabled = false;
    p.grainEnabled = false;
    this.applyFlags();
    perf.mark('bootPipeline');

    // oyuncu gölgesi ve namlu ışığı
    this.playerShadow = this.makeBlob(3.6);
    const mm = new StandardMaterial('muzzleMat', s);
    mm.diffuseTexture = this.tx.flare;
    mm.opacityTexture = this.tx.flare;
    mm.emissiveColor = new Color3(1, 0.8, 0.4);
    mm.disableLighting = true;
    for (let i = 0; i < MUZZLE_POOL; i++) {
      const mesh = MeshBuilder.CreatePlane(`muzzle${i}`, { size: 0.9 }, s);
      mesh.rotation.x = Math.PI / 2;
      mesh.material = mm;
      mesh.isPickable = false;
      mesh.isVisible = false;
      this.flashes.push({ mesh, off: 0, t: 1 });
    }
    this.initPickups();
    this.oz = new OzCrystals(s, this.tx);

    this.setAircraft('tb2');
    perf.mark('bootPlayerModel');
    this.setTheme(undefined);
    // görüntü hattından ve tüm efekt/mermi/Öz ağları kurulduktan sonra (thin instance taraması hepsini görsün)
    this.precompileLateShaders();
    this.terrain.update(0);
    this.terrain.precompile();
    perf.mark('bootTerrainBake');
    window.addEventListener('resize', () => {
      this.canvasW = this.canvas.clientWidth;
      this.canvasH = this.canvas.clientHeight;
      this.applyDprCap();
      this.engine.resize();
    });
  }

  applyFlags(): void {
    // bloom kapalı katmanda (low) ağırlık verilmez; bloomEnabled açılmaz
    if (this.qs.bloom) this.pipeline.bloomWeight = 0.45 * devFlags.bloom;
    this.terrain.setOptions({ shadowDarkness: devFlags.decorShadow, blob: devFlags.decorBlob, bigScale: devFlags.decorScale, grass: devFlags.decorGrass, sand: devFlags.decorSand, pebbles: devFlags.decorPebbles, live3d: devFlags.decorHybrid });
  }

  private makeBlob(size: number): Mesh {
    const m = MeshBuilder.CreatePlane('blob', { size }, this.scene);
    m.rotation.x = Math.PI / 2;
    const mat = new StandardMaterial('blobMat', this.scene);
    mat.diffuseTexture = this.tx.blob;
    mat.opacityTexture = this.tx.blob;
    mat.diffuseColor = Color3.Black();
    mat.specularColor = Color3.Black();
    mat.disableLighting = true;
    mat.zOffset = -2;
    m.material = mat;
    m.isPickable = false;
    return m;
  }

  setAircraft(id: string): void {
    if (this.playerId === id) return;
    this.playerId = id;
    this.hardpointZ = aircraftById(id).stats.hardpointZ;
    for (const t of this.trails) t.dispose();
    for (const n of this.trailNodes) n.dispose();
    this.trails = [];
    this.trailNodes = [];
    if (this.player) this.player.root.dispose();
    this.player = buildAircraft(this.scene, id);
    // oyuncu modelinde de aynı sebeple frustum culling'i kapat (bkz. acquire); hangar kamerası da çizsin
    for (const m of this.player.root.getChildMeshes()) {
      m.alwaysSelectAsActiveMesh = true;
      m.layerMask = NORMAL_MASK | HANGAR_MASK;
    }
    // gölge: yuvarlak leke yerine uçağın üstten silueti
    const sil = makeSilhouetteShadow(this.scene, `p_${id}`, this.player.root, PLAYER_SHADOW_ALPHA);
    if (sil) {
      this.playerShadow.dispose();
      this.playerShadow = sil;
    }
    // 5.1 birimden (TB3) büyük uçakta kamera kısmen geri çekilir: sığar ama vitrinde de daha iri görünür
    const { min, max } = this.player.root.getHierarchyBoundingVectors(true);
    const size = Math.max(max.x - min.x, max.z - min.z);
    this.menuZoom = Math.pow(Math.max(1, size / 5.1), 0.6);
    this.hangarC.set((min.x + max.x) / 2 - this.player.root.position.x, (min.y + max.y) / 2 - this.player.root.position.y, (min.z + max.z) / 2 - this.player.root.position.z);
    this.hangarR = Math.max(1, 0.5 * Math.hypot(max.x - min.x, max.z - min.z));
    const trailMat = new StandardMaterial('trailMat', this.scene);
    trailMat.emissiveColor = new Color3(1, 1, 1);
    trailMat.diffuseColor = Color3.Black();
    trailMat.disableLighting = true;
    trailMat.alpha = 0.18;
    trailMat.backFaceCulling = false;
    for (const p of this.player.trailPoints) {
      const node = new TransformNode('trailNode', this.scene);
      node.parent = this.player.root;
      node.position.copyFrom(p);
      const t = new TrailMesh('trail', node, this.scene, 0.035, 14, true);
      t.material = trailMat;
      this.trails.push(t);
      this.trailNodes.push(node);
    }
    this.playerShadow.layerMask = NORMAL_MASK | HANGAR_MASK;
    this.applyLocked();
    this.buildWings(id);
    this.buildJetFlame(id);
  }

  // ------------------------------------------------------------ hangar

  /**
   * Hangar ekranı: kamera yalnızca uçağı, gölgesini ve render edilmiş hangar içini (arka plan katmanı) çizer;
   * arazi, deniz, bulut gizli kalır (ağ maskesi). Kapanınca menü vitrinine döner.
   */
  setHangar(on: boolean): void {
    if (on === this.hangarOn) return;
    this.hangarOn = on;
    // birimsiz oran (0 üst, 1 alt): CSS sahne (#stage) yüksekliğiyle çarpar
    document.documentElement.style.setProperty('--hg-plane-y', ((1 - HANGAR_NDC_Y) / 2).toFixed(4));
    if (on && !this.hangarBg) {
      const bg = new Layer('hangarBg', null, this.scene, true);
      bg.layerMask = HANGAR_MASK;
      // resim zaten render edilmiş (ışıklı): pozlama + ACES + bloom onu patlatmasın diye kısılır
      bg.color = new Color4(0.42, 0.42, 0.42, 1);
      // resim gelene dek kapalı: yüklenemeyen doku Babylon'da kırmızı-siyah dama çizer
      bg.isEnabled = false;
      this.hangarBg = bg;
      this.loadHangarBg(0);
    }
    this.camera.layerMask = on ? HANGAR_MASK : NORMAL_MASK;
    if (on) {
      // bazı arazi ağları her bit açık maskeyle (0xffffffff) gelir: hangarda görünmesinler
      const own = new Set<AbstractMesh>(this.player?.root.getChildMeshes() ?? []);
      own.add(this.playerShadow);
      for (const m of this.scene.meshes) if (!own.has(m) && m.layerMask & HANGAR_MASK) m.layerMask = (m.layerMask & ~HANGAR_MASK) >>> 0;
    }
    this.hangarSlide = 0;
    if (!on) {
      this.setPlayerLocked(false);
      if (this.player) this.player.root.rotation.y = 0;
    }
    this.setCameraMode(on ? 'hangar' : 'menu', true);
  }

  /**
   * Hangar arka plan resmini yükler; başarılıysa katmana bağlayıp açar. Yüklenemezse (ör. dev sunucusu o an yeniden başlıyor)
   * artan aralıkla (1, 2, 4, 8, en çok 10 sn) yeniden dener; o sürede katman kapalı kalır, dama deseni hiç görünmez.
   */
  private loadHangarBg(attempt: number): void {
    const bg = this.hangarBg;
    if (!bg) return;
    const tex: Texture = new Texture(
      HANGAR_BG_URL,
      this.scene,
      true,
      true,
      Texture.TRILINEAR_SAMPLINGMODE,
      () => {
        if (this.hangarBg !== bg) return tex.dispose();
        bg.texture?.dispose();
        bg.texture = tex;
        bg.isEnabled = true;
      },
      () => {
        tex.dispose();
        if (this.hangarBg !== bg) return;
        window.setTimeout(() => this.loadHangarBg(attempt + 1), Math.min(10_000, 1000 * 2 ** attempt));
      },
    );
  }

  /** Oklarla uçak değişimi: yeni uçak dir yönünden kayarak gelir (setAircraft'tan hemen sonra çağrılır). */
  hangarSwap(dir: -1 | 1): void {
    this.hangarSlide = dir;
  }

  /** Kilitli uçak hangarda karanlık siluet görünür. */
  setPlayerLocked(locked: boolean): void {
    if (locked === this.playerLocked) return;
    this.playerLocked = locked;
    this.applyLocked();
  }

  private applyLocked(): void {
    if (!this.player) return;
    for (const m of this.player.root.getChildMeshes()) {
      m.renderOverlay = this.playerLocked;
      if (this.playerLocked) {
        m.overlayColor = new Color3(0.03, 0.05, 0.09);
        // 0.86'da alttaki doku %14 sızıyordu: Kızılelma kuyruğundaki beyaz kanat tüyleri koyu siluette tırtıklı açık çizgi gibi görünüyordu
        m.overlayAlpha = 0.97;
      }
    }
  }

  /** Hangar karesi: uçak sabit park yerinde, hafifçe süzülür; değişimde yandan kayarak gelir. */
  hangar(dt: number): void {
    this.rollTimer = 0;
    this.hangarSlide += (0 - this.hangarSlide) * Math.min(1, dt * 6);
    if (Math.abs(this.hangarSlide) < 0.002) this.hangarSlide = 0;
    const x = this.hangarSlide * 16;
    this.playerVx = this.hangarSlide * 25;
    this.playerDz = 0;
    this.playerPos.set(x, ALT_HIGH + Math.sin(this.time * 0.9) * 0.12, this.anchorZ + 2);
    if (this.player && !this.player.root.isEnabled()) this.player.root.setEnabled(true);
    this.fx.playerBullets.sync([]);
    this.fx.enemyBullets.sync([]);
    this.frame(dt);
    // vitrin duruşu: burun kameraya dönük, ¾ açı, yavaşça sağa sola; gölge resimdeki zeminde olmadığı için gizli
    if (this.player) {
      const root = this.player.root;
      const yaw = Math.PI - 0.55 + Math.sin(this.time * 0.35) * 0.25;
      root.rotation.y = yaw;
      // kök noktası modelin ortasında olmayabilir: sınır kutusu merkezi yaw'dan bağımsız park noktasında kalsın
      const c = this.hangarC;
      const cs = Math.cos(yaw);
      const sn = Math.sin(yaw);
      root.position.x = this.playerPos.x - (c.x * cs + c.z * sn);
      root.position.y = this.playerPos.y - c.y;
      root.position.z = this.playerPos.z - (-c.x * sn + c.z * cs);
    }
    this.playerShadow.isVisible = false;
  }

  /** Kızılelma jet motoru: nozuldan uzanan titreşen art yakıcı alevi (Ses Duvarı'nda büyür). Diğer uçaklarda yok. */
  private buildJetFlame(id: string): void {
    this.jetFlame?.dispose();
    this.jetFlame = null;
    if (id !== 'kizilelma' || !this.player) return;
    const root = this.player.root;
    root.computeWorldMatrix(true);
    const { min, max } = root.getHierarchyBoundingVectors(true);
    // nozul: modelin en arka noktası, gövde yüksekliğinin ortası (kök yerel koordinatı)
    const at = new Vector3(0, (min.y + max.y) / 2 - root.position.y, min.z - root.position.z + 0.08);
    const flame = makeAfterburner(this.scene, root, at);
    // malzeme düşman jetleriyle paylaşılmasın: parlaklık burada değişiyor
    if (flame.material) flame.material = flame.material.clone('kz_ab');
    flame.alwaysSelectAsActiveMesh = true;
    this.jetFlame = flame;
    this.jetBoost = 0;
  }

  /** alev boyu: normal uçuşta orta, Ses Duvarı'nda ~3,5 kat uzun, 2 kat geniş ve beyaza yakın; hızlı titreşim */
  private updateJetFlame(dt: number): void {
    const f = this.jetFlame;
    if (!f) return;
    const want = this.sonicOn ? 1 : 0;
    this.jetBoost += (want - this.jetBoost) * Math.min(1, dt * (want > this.jetBoost ? 14 : 4));
    const b = this.jetBoost;
    const flicker = 0.85 + Math.sin(this.time * 31) * 0.12 + Math.sin(this.time * 53) * 0.08;
    f.scaling.set(1.15 + 1.15 * b, 1.15 + 1.15 * b, (1.6 + 4.2 * b) * flicker);
    const m = f.material as StandardMaterial | null;
    // Ses Duvarı'nda turuncudan beyaza yakın, daha parlak
    if (m) m.emissiveColor.set(1 + 0.6 * b, 0.55 + 0.75 * b, 0.18 + 1.0 * b);
  }

  /** Kanat erleri: seçili uçağın iki küçük kopyası (uçak değişince yeniden kurulur), başta gizli. */
  private buildWings(id: string): void {
    for (const w of this.wings) {
      w.trail.dispose();
      w.node.dispose();
      w.model.root.dispose();
    }
    this.wings = [];
    if (!this.wingTrailMat) {
      const m = new StandardMaterial('wingTrailMat', this.scene);
      m.emissiveColor = new Color3(0.37, 0.95, 1);
      m.diffuseColor = Color3.Black();
      m.disableLighting = true;
      m.alpha = 0.3;
      m.backFaceCulling = false;
      this.wingTrailMat = m;
    }
    for (let i = 0; i < 2; i++) {
      const model = buildAircraft(this.scene, id);
      const meshes = model.root.getChildMeshes();
      for (const m of meshes) {
        m.alwaysSelectAsActiveMesh = true;
        m.isPickable = false;
      }
      const node = new TransformNode('wingTrailNode', this.scene);
      node.parent = model.root;
      const tp = model.trailPoints;
      node.position.set(0, tp[0]?.y ?? 0.1, Math.min(...tp.map((p) => p.z)));
      const trail = new TrailMesh('wingTrail', node, this.scene, 0.05, 12, true);
      trail.material = this.wingTrailMat;
      model.root.setEnabled(false);
      trail.setEnabled(false);
      this.wings.push({ model, meshes, node, trail, k: 0 });
    }
  }

  private setWingVisible(w: Wingman, on: boolean): void {
    if (w.model.root.isEnabled() === on) return;
    w.model.root.setEnabled(on);
    w.trail.setEnabled(on);
    if (on) w.trail.reset();
  }

  /** Kanat erlerini oyuncunun yatış/yunuslamasıyla hizalar; belirme/kaybolma: ölçek + saydamlık. */
  private updateWings(dt: number): void {
    const r = this.player?.root;
    if (!r) return;
    const target = this.wingActive && this.camMode === 'game' ? 1 : 0;
    const propStep = Math.min(dt * PROP_RATE, PROP_MAX_STEP);
    for (let i = 0; i < this.wings.length; i++) {
      const w = this.wings[i]!;
      w.k += Math.max(-1, Math.min(1, (target - w.k) / Math.max(1e-4, WING_FADE) * dt));
      if (w.k <= 0.001 && target === 0) {
        w.k = 0;
        this.setWingVisible(w, false);
        continue;
      }
      w.k = Math.max(0, Math.min(1, w.k));
      this.setWingVisible(w, true);
      const wr = w.model.root;
      const e = ease(w.k);
      if (target === 1) wr.position.copyFrom(this.wingPos[i]!);
      wr.scaling.setAll(r.scaling.x * WING_SCALE * (0.3 + 0.7 * e));
      wr.rotation.x = r.rotation.x;
      wr.rotation.z = r.rotation.z;
      const vis = w.k >= 0.999 ? 1 : 0.15 + 0.85 * e;
      for (const m of w.meshes) m.visibility = vis;
      for (const pr of w.model.props) {
        const step = propStep * ((pr.metadata?.spin as number | undefined) ?? 1);
        if (pr.metadata?.axis === 'x') pr.rotation.x += step;
        else pr.rotation.z += step;
      }
    }
  }

  /** Ses Duvarı: buhar konisi + etkin süre boyunca arkada hız çizgileri. */
  private updateSonic(dt: number): void {
    this.updateJetFlame(dt);
    const p = this.playerPos;
    if (this.boom && this.boom.t < BOOM_DUR) {
      const b = this.boom;
      b.t += dt;
      const f = Math.min(1, b.t / BOOM_DUR);
      if (f >= 1) {
        b.mesh.isVisible = false;
      } else {
        const d = 1.5 + 6.5 * f;
        b.mesh.position.set(p.x, p.y, p.z - 0.4 + f * 1.2);
        b.mesh.scaling.set(d, 2.2 + 3 * f, d);
        b.mat.alpha = 0.55 * (1 - f) * (1 - f);
      }
    }
    this.sonicFade += ((this.sonicOn ? 1 : 0) - this.sonicFade) * Math.min(1, dt * 10);
    if (this.sonicFade < 0.02) {
      if (this.streaks.length && this.streaks[0]!.isVisible) for (const s of this.streaks) s.isVisible = false;
      return;
    }
    if (!this.streaks.length) {
      const mat = new StandardMaterial('streakMat', this.scene);
      mat.emissiveColor = new Color3(0.85, 0.97, 1);
      mat.diffuseColor = Color3.Black();
      mat.disableLighting = true;
      mat.backFaceCulling = false;
      this.streakMat = mat;
      for (let i = 0; i < STREAK_COUNT; i++) {
        const m = MeshBuilder.CreatePlane(`streak${i}`, { size: 1 }, this.scene);
        m.rotation.x = Math.PI / 2;
        m.material = mat;
        m.isPickable = false;
        m.alwaysSelectAsActiveMesh = true;
        this.streaks.push(m);
      }
    }
    this.streakMat!.alpha = 0.55 * this.sonicFade;
    for (let i = 0; i < this.streaks.length; i++) {
      const s = this.streaks[i]!;
      s.isVisible = true;
      const lane = (i - (STREAK_COUNT - 1) / 2) * 0.9;
      const phase = (this.time * 2.4 + i * 0.37) % 1;
      s.position.set(p.x + lane, p.y - 0.1, p.z - 2 - phase * 6);
      s.scaling.set(0.06, 2 + 3 * (1 - phase), 1);
    }
  }

  private spawnBoom(): void {
    if (!this.boom) {
      const mesh = MeshBuilder.CreateCylinder('sonicBoom', { diameterTop: 0, diameterBottom: 1, height: 1, tessellation: 20, cap: 0 }, this.scene);
      // tepe +z (ileri) yönüne bakar
      mesh.rotation.x = Math.PI / 2;
      const mat = new StandardMaterial('sonicBoomMat', this.scene);
      mat.emissiveColor = new Color3(0.92, 0.97, 1);
      mat.diffuseColor = Color3.Black();
      mat.disableLighting = true;
      mat.backFaceCulling = false;
      mesh.material = mat;
      mesh.isPickable = false;
      mesh.alwaysSelectAsActiveMesh = true;
      this.boom = { mesh, mat, t: BOOM_DUR };
    }
    this.boom.t = 0;
    this.boom.mesh.isVisible = true;
  }

  /** Yetenek tetik görselleri (Fıçı Tonosu `barrelRoll` olayıyla ayrı çalışır). */
  private onAbility(ev: Extract<WorldEvent, { type: 'ability' }>): void {
    const pos = new Vector3(ev.x, ev.y, ev.z);
    switch (ev.id) {
      case 'kanat_eri':
        this.fx.ring(pos, 3.4, new Color3(0.37, 0.95, 1), 0.45);
        for (const w of this.wingPos) this.fx.flare(w, 1.1);
        this.addShake(0.1);
        break;
      case 'hali_bombardimani':
        // bırakma istasyonları: uçağın altında kısa parlamalar
        for (const dx of [-3.2, -1.6, 0, 1.6, 3.2]) this.fx.flare(this.tmpP.set(ev.x + dx, ev.y - 0.5, ev.z), 1);
        this.fx.ring(pos, 4, new Color3(1, 0.65, 0.2), 0.5);
        this.addShake(0.15);
        break;
      case 'elektronik_harp':
        // elektronik darbe: geniş camgöbeği halka (silinen mermiler ayrıca shockwave/shotClear ile söner)
        this.fx.ring(pos, 6, new Color3(0.55, 1, 0.95), 0.6);
        this.fx.flash(pos, 1.2);
        this.addShake(0.2);
        break;
      case 'hedef_isaretleme':
        // hedef kilidi: kırmızı halka ve uçağın altında parlama
        this.fx.ring(pos, 4.2, new Color3(1, 0.3, 0.25), 0.55);
        this.fx.flare(this.tmpP.set(ev.x, ev.y - 0.4, ev.z), 1.3);
        this.addShake(0.1);
        break;
      case 'k2_kamikaze':
        // fırlatma: iki yanda parlamalar (İHA'lar mermi olarak çizilir)
        for (const dx of [-2.6, -0.8, 0.8, 2.6]) this.fx.flare(this.tmpP.set(ev.x + dx, ev.y - 0.3, ev.z), 1.1);
        this.fx.ring(pos, 3.6, new Color3(1, 0.75, 0.3), 0.45);
        this.addShake(0.15);
        break;
      case 'ses_duvari':
        this.spawnBoom();
        this.fx.ring(pos, 5, new Color3(0.95, 0.98, 1), BOOM_DUR);
        this.addShake(0.4);
        break;
      case 'mam_l_lazer':
        // lazer işaretleyici açılır: burun altında kırmızı parlama (çizgiler abilityMark ile)
        this.fx.flare(this.tmpP.set(ev.x, ev.y - 0.4, ev.z + 0.6), 1);
        this.fx.ring(pos, 2.6, LASER_RED, 0.4);
        break;
      case 'iha_122':
      case 'tolun_iha300':
        // TB3 küme merkezlerini, Akıncı bütün kara/deniz hedeflerini lazerle işaretler (çizgiler abilityMark ile; fırlatış 'fire' olayıyla)
        this.fx.flare(this.tmpP.set(ev.x, ev.y - 0.4, ev.z + 0.6), 1);
        this.fx.ring(pos, 2.6, LASER_RED, 0.4);
        break;
      case 'gokdogan_bvr':
        // MURAD AESA: oyuncudan yayılan iki dalga radar süpürme halkası
        this.fx.ring(pos, 16, RADAR_GREEN, 0.6);
        this.fx.later(0.18, () => this.fx.ring(pos, 22, RADAR_GREEN, 0.7));
        this.fx.flare(this.tmpP.set(ev.x, ev.y, ev.z + 1), 1.2);
        break;
    }
  }

  /** MAM-L lazer işaretleme / MURAD AESA kilidi başladı: işaretler updateMarks'ta `dur` boyunca (ya da abilityMarks boşalana dek) çizilir. */
  private onAbilityMark(ev: Extract<WorldEvent, { type: 'abilityMark' }>): void {
    this.markT = this.markDur = ev.dur;
    this.ensureMarkFx();
    for (const uid of ev.uids) {
      const v = this.views.get(uid);
      if (v) this.fx.ring(this.tmpP.set(v.x, v.y, v.z), Math.max(2, v.radius * 2.6), ev.kind === 'laser' ? LASER_RED : RADAR_GREEN, 0.35);
    }
  }

  /** İşaret havuzu (ilk işarette ya da görev perdesi altında kurulur) */
  private ensureMarkFx(): void {
    if (this.markFx) return;
    const s = this.scene;
    const mat = (name: string, c: Color3, a: number): StandardMaterial => {
      const m = new StandardMaterial(name, s);
      m.diffuseColor = Color3.Black();
      m.specularColor = Color3.Black();
      m.emissiveColor = c;
      m.disableLighting = true;
      m.backFaceCulling = false;
      m.fogEnabled = false;
      m.alpha = a;
      return m;
    };
    const laserMat = mat('abilLaserMat', LASER_RED, 0.85);
    const reticleMat = mat('abilReticleMat', LASER_RED, 0.9);
    const lockMat = mat('abilLockMat', RADAR_GREEN, 0.9);
    const prep = (m: Mesh, material: StandardMaterial): Mesh => {
      m.material = material;
      m.isPickable = false;
      m.isVisible = false;
      m.alwaysSelectAsActiveMesh = true;
      return m;
    };
    const lasers: Mesh[] = [];
    const reticles: Mesh[] = [];
    const locks: Mesh[] = [];
    for (let i = 0; i < MARK_POOL; i++) {
      // ışın: +z boyunca 0..1 (konum = çıkış noktası, lookAt hedefe, scaling.z = boy)
      const l = MeshBuilder.CreateCylinder(`abilLaser${i}`, { height: 1, diameter: 0.07, tessellation: 6 }, s);
      l.rotation.x = Math.PI / 2;
      l.position.z = 0.5;
      l.bakeCurrentTransformIntoVertices();
      lasers.push(prep(l, laserMat));
      reticles.push(prep(MeshBuilder.CreateTorus(`abilReticle${i}`, { diameter: 1, thickness: 0.07, tessellation: 20 }, s), reticleMat));
      // 4 dilimli simit: köşeleri eksenlerde duran kilit karosu
      locks.push(prep(MeshBuilder.CreateTorus(`abilLock${i}`, { diameter: 1, thickness: 0.08, tessellation: 4 }, s), lockMat));
    }
    this.markFx = { lasers, reticles, locks, laserMat, reticleMat, lockMat };
  }

  /** İşaretler: lazerde oyuncudan hedefe kırmızı ışın + nabız atan nişangâh, radarda daralarak oturan yeşil kilit karosu. */
  private updateMarks(dt: number): void {
    this.markT = Math.max(0, this.markT - dt);
    const mf = this.markFx;
    if (!mf) return;
    let nl = 0;
    let nk = 0;
    if (this.markT > 0 && this.playerAlive) {
      const pulse = 1 + 0.18 * Math.sin(this.time * 18);
      const close = this.markT / Math.max(1e-3, this.markDur);
      for (const m of this.abilMarks) {
        const v = this.views.get(m.uid);
        if (!v) continue;
        if (m.kind === 'laser') {
          if (nl >= MARK_POOL) continue;
          const l = mf.lasers[nl]!;
          const r = mf.reticles[nl]!;
          nl++;
          this.tmpV.set(v.x, v.y + 0.3, v.z);
          l.position.set(this.playerPos.x, this.playerPos.y - 0.4, this.playerPos.z + 0.6);
          l.scaling.z = Vector3.Distance(l.position, this.tmpV);
          l.lookAt(this.tmpV);
          r.position.copyFrom(this.tmpV);
          r.scaling.setAll(Math.max(1.6, v.radius * 2.2) * pulse);
        } else {
          if (nk >= MARK_POOL) continue;
          const k = mf.locks[nk++]!;
          k.position.set(v.x, v.y + 0.2, v.z);
          k.scaling.setAll(Math.max(1.8, v.radius * 2.4) * (1 + 1.4 * close));
        }
      }
      mf.reticleMat.alpha = 0.6 + 0.3 * Math.sin(this.time * 18);
    }
    for (let i = 0; i < MARK_POOL; i++) {
      mf.lasers[i]!.isVisible = i < nl;
      mf.reticles[i]!.isVisible = i < nl;
      mf.locks[i]!.isVisible = i < nk;
    }
  }

  /** Yetenek mühimmatı çarptı: mühimmata göre patlama (r: İHA-122 alanı / İHA-300 görsel yarıçapı). */
  private onAbilityHit(ev: Extract<WorldEvent, { type: 'abilityHit' }>): void {
    const pos = new Vector3(ev.x, ev.y + 0.3, ev.z);
    switch (ev.abil) {
      case 'mam_l':
        this.fx.explode(pos, 1.4, { chain: false });
        this.fx.metalHit(pos, 8);
        this.addShake(0.1);
        break;
      case 'teber':
        this.fx.explode(pos, 2.2, { chain: false });
        this.fx.ring(pos, 4, new Color3(1, 0.6, 0.2), 0.45);
        this.fx.debris(pos, 0.8, 10);
        this.addShake(0.2);
        break;
      case 'gokdogan':
        // havada yakınlık tapası: dumansız ateş topu + kıvılcım
        this.fx.explode(pos, 1.6, { smoke: false, chain: false });
        this.fx.flare(pos, 2);
        this.fx.hit(pos, 10);
        this.addShake(0.08);
        break;
      case 'iha122': {
        // geniş alan: hasar yarıçapına açılan halka (çap 2r, bkz. 'splash'), merkez patlaması + alana dağılmış ikincil patlamalar
        this.fx.explode(pos, 3, { chain: false });
        this.fx.flash(pos, 9);
        this.fx.ring(pos, ev.r * 2 - 0.5, new Color3(1, 0.92, 0.75), 0.5);
        this.fx.debris(pos, 1.2, 16);
        for (let i = 1; i <= 3; i++) {
          const a = Math.random() * Math.PI * 2;
          const d = ev.r * (0.4 + Math.random() * 0.5);
          const at = new Vector3(ev.x + Math.cos(a) * d, pos.y, ev.z + Math.sin(a) * d);
          this.fx.later(0.08 * i, () => this.fx.explode(at, 1.5, { chain: false }));
        }
        this.addShake(0.35);
        break;
      }
      case 'tolun': {
        // sığınak delici: önce delme tozu, kısa gecikmeyle yer altında derin patlama ve yükselen toz sütunu
        this.fx.hit(pos, 8);
        this.fx.puff(pos, 0.8, 3);
        this.fx.later(0.22, () => {
          this.fx.explode(pos, 3, { chain: false });
          this.fx.flash(pos, 8);
          this.fx.debris(pos, 1.2, 18);
          this.fx.ring(pos, 5, new Color3(0.75, 0.6, 0.42), 0.6);
          this.addShake(0.3);
        });
        for (let i = 0; i < 3; i++) {
          const at = new Vector3(ev.x, pos.y + 0.6 + i * 1.3, ev.z);
          this.fx.later(0.28 + i * 0.09, () => this.fx.puff(at, 1.5 + i * 0.6, 4));
        }
        break;
      }
      case 'iha300': {
        // seyir füzesi çarpması: ağır patlama, kümesini kapsayan şok halkası (r), kümedeki hedefler kendi ölüm patlamalarıyla söner
        this.fx.explode(pos, 3.2, { chain: false });
        this.fx.flash(pos, 9);
        this.fx.ring(pos, ev.r * 2, new Color3(1, 0.85, 0.6), 0.55);
        this.fx.debris(pos, 1.4, 16);
        this.addShake(0.3);
        break;
      }
    }
  }

  /** GÖKDOĞAN ekran dışındaki hava hedefini düşürdü: hedefin yönünde ekran kenarında kısa parlama. */
  private onBvrKill(ev: Extract<WorldEvent, { type: 'bvrKill' }>): void {
    const a = screenEdgeDz(-0.9, ev.y);
    const b = screenEdgeDz(0.9, ev.y);
    const dz = Math.max(Math.min(a, b), Math.min(Math.max(a, b), ev.z - this.anchorZ));
    const hw = screenHalfW(dz, ev.y) * 0.9;
    const at = this.tmpP.set(Math.max(-hw, Math.min(hw, ev.x)), ev.y, this.anchorZ + dz);
    this.fx.flare(at, 2.2);
    this.fx.ring(at, 2.6, new Color3(1, 0.9, 0.5), 0.45);
  }

  private onShockwave(ev: Extract<WorldEvent, { type: 'shockwave' }>): void {
    this.fx.ring(new Vector3(ev.x, ev.y, ev.z), ev.r * 2, new Color3(0.6, 0.97, 1), 0.35);
    this.addShake(0.2);
    // silinen düşman mermileri: önceki karedeki konumlardan az sayıda sönme kıvılcımı
    const r2 = ev.r * ev.r;
    let n = 0;
    for (let i = 0; i < this.prevEbN && n < 8; i++) {
      const x = this.prevEb[i * 3]!;
      const z = this.prevEb[i * 3 + 2]!;
      if ((x - ev.x) ** 2 + (z - ev.z) ** 2 > r2) continue;
      this.fx.hit(this.tmpP.set(x, this.prevEb[i * 3 + 1]!, z), 2);
      n++;
    }
  }

  // ------------------------------------------------------------ kamera

  setCameraMode(mode: CamMode, instant = false): void {
    if (mode === this.camMode && !instant) return;
    this.blendFrom = instant ? null : { pos: this.camera.position.clone(), target: this.camera.getTarget().clone(), fov: this.camera.fov };
    this.camMode = mode;
    this.blend = instant ? 1 : 0;
  }

  addShake(a: number): void {
    this.shake = Math.min(1.2, this.shake + a);
  }

  /** Üst sınırlı sarsıntı: toplam seviye cap'i aşmaz (art arda patlamalar kamerayı uçurmasın). */
  private kick(a: number, cap: number): void {
    const room = cap - this.shake;
    if (room > 0) this.addShake(Math.min(a, room));
  }

  private desiredCamera(): { pos: Vector3; target: Vector3; fov: number } {
    const aspect = this.engine.getRenderWidth() / Math.max(1, this.engine.getRenderHeight());
    if (this.camMode === 'game') {
      // Kamera yatayda sabit; uçuş irtifasında (ALT_HIGH) VISIBLE_WIDTH tüm dikey oranlarda (9:16..9:20) görünür kalır.
      const cz = this.anchorZ + VIEW_CENTER_DZ;
      const h = devFlags.camHeight * VIEW_ZOOM;
      const back = (devFlags.camBack - 4 + VIEW_CENTER_DZ) * VIEW_ZOOM;
      const dist = Math.hypot(h - ALT_HIGH, back);
      const fov = Math.min(1.25, Math.max(0.45, 2 * Math.atan(VISIBLE_WIDTH / 2 / (dist * Math.max(0.35, aspect)))));
      return {
        // oyuncu ekranın alt kısmında kalsın diye kamera biraz ileride
        pos: new Vector3(0, h, cz - back),
        target: new Vector3(0, 0, cz),
        fov,
      };
    }
    const p = this.playerPos;
    const k = this.menuZoom;
    if (this.camMode === 'hangar') {
      // park yeri sabit (kayma uçağı hareket ettirir, kamerayı değil): önden, hafif üstten.
      // Uzaklık modelin ölçülen yarıçapından türer: her uçak ekran genişliğinin ~%76'sını doldurur (oklara pay kalır),
      // merkezi zemindeki dairenin biraz üstünde (ekranın ~%62'sı) durur.
      const fov = aspect < 1 ? 0.95 : 0.75;
      const tanV = Math.tan(fov / 2);
      const tanH = tanV * aspect;
      const R = this.hangarR;
      const D = Math.max(R / (0.76 * tanH), R / (0.6 * tanV));
      const elev = 0.42;
      const cz = this.anchorZ + 2;
      const ndcY = HANGAR_NDC_Y;
      const s = -ndcY * D * tanV;
      return {
        pos: new Vector3(0, p.y + D * Math.sin(elev), cz - D * Math.cos(elev)),
        target: new Vector3(0, p.y + s * Math.cos(elev), cz + s * Math.sin(elev)),
        fov,
      };
    }
    const a = Math.sin(this.time * 0.09) * 0.75 + 0.35;
    const side = Math.sin(a) * 7 * k;
    const fwd = Math.cos(a) * 8 * k;
    const ahead = 3 * k;
    return {
      // Zemin tepeden pişirildiği için (bkz. terrain.ts) alçak açıda evler/ağaçlar yassı görünür:
      // menü kamerası da yukarıdan, ~45° bakar.
      pos: new Vector3(p.x + side, p.y + (8 + Math.sin(this.time * 0.13) * 0.6) * k, p.z - fwd),
      // hedef uçağın altında ve önünde: uçak ekranda başlık ile alt panel arasında kalır. Hedef yatayda
      // kamera→uçak doğrultusuna kaydırılır; yoksa yandan bakarken uçak sola kayar, geniş kanat (Akıncı) taşar.
      target: new Vector3(p.x - (side * ahead) / fwd, p.y - 2.2 * k, p.z + ahead),
      fov: aspect < 1 ? 1.05 : 0.8,
    };
  }

  private updateCamera(dt: number): void {
    const want = this.desiredCamera();
    let pos = want.pos;
    let target = want.target;
    let fov = want.fov;
    if (this.blend < 1 && this.blendFrom) {
      this.blend = Math.min(1, this.blend + dt / 1.5);
      const e = ease(this.blend);
      pos = Vector3.Lerp(this.blendFrom.pos, want.pos, e);
      target = Vector3.Lerp(this.blendFrom.target, want.target, e);
      fov = this.blendFrom.fov + (want.fov - this.blendFrom.fov) * e;
      // yay şeklinde geçiş: ortada biraz yüksel
      pos.y += Math.sin(e * Math.PI) * 6;
    }
    if (this.shake > 0.001) {
      const k = this.shake * this.shake * 0.9;
      pos = pos.add(new Vector3((Math.random() - 0.5) * k, (Math.random() - 0.5) * k, (Math.random() - 0.5) * k));
      this.shake *= Math.exp(-dt * 7);
    }
    this.camera.position.copyFrom(pos);
    this.camera.setTarget(target);
    this.camera.fov = fov;
  }

  // ------------------------------------------------------------ kare güncellemesi

  /** Menü: oyun dünyası yokken uçak kıyı boyunca süzülür. */
  showcase(dt: number): void {
    this.rollTimer = 0;
    this.wingActive = false;
    this.sonicOn = false;
    this.showcaseZ +=SCROLL_SPEED * 0.9 * dt;
    this.anchorZ = this.showcaseZ;
    const t = this.time;
    // menüde uçak kıyı boyunca denizin üstünde süzülür (kara yakın plandan kalabalık görünür)
    // kıyı ekran dışındaysa (takımada: ana kıyı x = 400) ekranın içinde kalır; yoksa uçak haritanın dışına uçuyordu
    // denizsiz harita (bozkır: kıyı x = -400'e itilir, su kapalı): uçak arazinin ortasında süzülür; yoksa boşlukta uçuyordu
    const base = this.water.mesh.isEnabled() ? Math.min(coastX(this.anchorZ + 2) - 7, 3) : 0;
    const tx = base + Math.sin(t * 0.5) * 2.5;
    const nx = this.playerPos.x + (tx - this.playerPos.x) * Math.min(1, dt * 0.8);
    this.playerVx = (nx - this.playerPos.x) / Math.max(dt, 1e-4);
    this.playerDz = 0;
    this.playerPos.set(nx, ALT_HIGH + Math.sin(t * 0.8) * 0.25, this.anchorZ + 2);
    // görevde düşürülünce uçak gizlenir; sonuç ekranı ve menüde yeniden görünmeli
    if (this.player && !this.player.root.isEnabled()) this.player.root.setEnabled(true);
    this.playerShadow.isVisible = true;
    this.occN = 0;
    this.fx.playerBullets.sync([]);
    this.fx.enemyBullets.sync([]);
    this.hazardFx.clear();
    this.bossCues.clear();
    this.consumableFx.clear();
    this.frame(dt);
  }

  /** Oyun dünyasını çizer. */
  sync(world: World, dt: number): void {
    if (this.warmMap !== world.map) {
      this.warmMap = world.map;
      this.warmDue = TUNE.warmDraw;
      this.warmTries = 0;
      for (const h of this.warmHeld) this.release(h);
      this.warmHeld = [];
      const src = JSON.stringify(world.map);
      const need = warmCounts(
        world.map.spawns,
        ENEMIES.filter((d) => src.includes(`"${d.id}"`)).map((d) => d.id),
        (id) => (ENEMIES.find((d) => d.id === id)?.layer === 'air' ? WARM_WINDOW_AIR : WARM_WINDOW_SLOW),
      );
      this.warmQ = [];
      // kuyruk sondan tüketilir: en geç gereken tür başa yazılır, ilk doğan tür en son itilir (önce ısınır)
      const order = warmOrder(world.map.spawns, need.keys()).reverse();
      // her türün ilk kopyası ek kopyalardan önce kurulur: perde altındaki ilk çizim hepsini görsün
      const firsts: EnemyDef[] = [];
      for (const id of order) {
        const d = ENEMIES.find((x) => x.id === id);
        const n = need.get(id) ?? 0;
        // havuzdakiler önce geri alınır (acquire), eksik kalan kadar yeni kopya kurulur
        if (d && n > (this.pools.get(id)?.length ?? 0)) for (let i = 0; i < n; i++) (i ? this.warmQ : firsts).push(d);
      }
      this.warmExtra = this.warmQ.length;
      this.warmQ.push(...firsts);
    }
    if (this.warmDue) this.warmWorld = world;
    const tW0 = performance.now();
    for (let wd = this.warmQ.pop(); wd; wd = this.warmBudgetMs > 0 && performance.now() - tW0 < this.warmBudgetMs ? this.warmQ.pop() : undefined) {
      const tW = PERF_ON ? performance.now() : 0;
      const v = this.acquire(wd);
      v.model.root.setEnabled(false);
      v.shadow.isVisible = false;
      if (!this.warmHeld.some((h) => h.kind === v.kind)) {
        const tCv = PERF_ON ? performance.now() : 0;
        this.compileView(v);
        if (PERF_ON) perf.section('sync.compileView', performance.now() - tCv);
      }
      this.warmHeld.push(v);
      if (!this.warmQ.length) {
        for (const h of this.warmHeld) this.release(h);
        this.warmHeld = [];
      }
      if (PERF_ON) perf.section('sync.warm', performance.now() - tW);
    }
    this.anchorZ = world.scroll;
    this.showcaseZ = world.scroll;
    this.hazeK = hazeAlpha(this.sky, world.map, world.distance, world.field.spawnDz - world.field.maxDz);
    const p = world.player;
    this.playerDz = (p.z + this.exitZ - this.playerPos.z) / Math.max(dt, 1e-4) - world.scrollSpeed;
    // çıkış uçuşu: dünya durur, yalnız görsel uçak ileri kayar (kamera sabit)
    this.playerPos.set(p.x, p.y, p.z + this.exitZ);
    this.playerAlive = p.alive;
    this.playerVx = p.vx;
    this.rollTimer = p.rollTimer;
    this.rollDir = p.rollDir;
    this.wingActive = p.alive && world.wingmen.length >= 2;
    if (this.wingActive) for (let i = 0; i < 2; i++) this.wingPos[i]!.set(world.wingmen[i]!.x, world.wingmen[i]!.y, world.wingmen[i]!.z);
    this.sonicOn = p.alive && world.abilityId === 'ses_duvari' && p.abilityTimer > 0;
    if (this.player) this.player.root.setEnabled(p.alive);
    this.playerShadow.isVisible = p.alive;
    this.missionTargets = world.missionTargets;
    this.abilMarks = world.abilityMarks;
    // uzun telefon 9:16'dan fazlasını görür: üst şeritte görünen düşman da vurulabilsin (0.35: desiredCamera alt sınırı)
    world.viewTop = Math.max(1, SCREEN_ASPECT / Math.max(0.35, this.engine.getRenderWidth() / Math.max(1, this.engine.getRenderHeight())));
    this.syncEnemies(world.enemies, dt);
    this.syncZones(world.zones);
    this.syncBombs(world.bombs);
    this.syncPickups(world.pickups);
    this.oz.sync(world.crystals, this.time);
    this.fx.playerBullets.sync(world.bullets);
    this.shotCtx.x = p.x;
    this.shotCtx.z = p.z;
    this.shotCtx.rolling = p.rollTimer > 0;
    this.fx.enemyBullets.sync(world.enemyBullets, p.alive ? this.shotCtx : undefined, this.onShotExpire, this.bulletMuzzle);
    // yer/ışın tehlikeleri: ışın oyuncu uçuş düzleminin biraz altında çizilir (uçak üstte kalır)
    this.hazardFx.sync(world.hazards, world.frame, world.scroll, BEAM_PLANE_Y, this.time);
    // sarf malzemeleri: kalkan sim zamanlayıcısından (olaya bağımlı değil)
    const hit = aircraftById(world.aircraftId).stats.hit;
    this.consumableFx.sync(p.alive, p.x, p.y, p.z, p.shieldTimer, this.time, (hit.span / 2) * PLAYER_VISUAL_SCALE, (hit.length / 2) * PLAYER_VISUAL_SCALE);
    const eb = world.enemyBullets;
    this.prevEbN = Math.min(EB_SNAP, eb.length);
    for (let i = 0; i < this.prevEbN; i++) {
      this.prevEb[i * 3] = eb[i]!.x;
      this.prevEb[i * 3 + 1] = eb[i]!.y;
      this.prevEb[i * 3 + 2] = eb[i]!.z;
    }
    this.frame(dt);
  }

  handleEvents(events: readonly WorldEvent[]): void {
    for (const ev of events) {
      switch (ev.type) {
        case 'kill':
          this.onKill(ev);
          break;
        case 'hit':
          this.onHit(ev);
          break;
        case 'bossWarn':
          this.bossWarn(ev);
          break;
        case 'playerHit':
          this.addShake(0.5);
          this.fx.hit(this.playerPos.clone());
          this.hurt = 1;
          this.hurtDirty = true;
          break;
        case 'fire':
          // yalnız ateşlenen ('missile') istasyonlarda namlu ışığı + duman pufu; 'glide' bırakılır, parlama yok
          for (let k = 0; k < ev.offs.length; k++) {
            if (ev.styles[k] !== 'missile') continue;
            const off = ev.offs[k]!;
            const f = this.flashes[this.flashIdx++ % this.flashes.length]!;
            f.off = off;
            f.t = 0;
            f.mesh.scaling.setAll(0.55 + Math.random() * 0.5);
            if (this.time - this.lastMuzzlePuff > 0.12) {
              this.lastMuzzlePuff = this.time;
              this.fx.puff(this.tmpP.set(this.playerPos.x + off, this.playerPos.y - 0.3, this.playerPos.z + this.hardpointZ - 0.2), 0.35, 2);
            }
          }
          break;
        case 'enemyFire':
          this.onEnemyFire(ev);
          break;
        case 'bombHit': {
          const pos = new Vector3(ev.x, ev.y + 0.3, ev.z);
          this.fx.explode(pos, 3);
          this.fx.ring(pos, 4);
          this.addShake(0.45);
          break;
        }
        case 'barrelRoll':
          this.fx.ring(new Vector3(ev.x, ev.y, ev.z), 3.2, new Color3(0.37, 0.95, 1));
          this.addShake(0.12);
          break;
        case 'ability':
          this.onAbility(ev);
          break;
        case 'shockwave':
          this.onShockwave(ev);
          break;
        case 'abilityMark':
          this.onAbilityMark(ev);
          break;
        case 'abilityHit':
          this.onAbilityHit(ev);
          break;
        case 'bvrKill':
          this.onBvrKill(ev);
          break;
        case 'deflect':
          this.fx.hit(new Vector3(ev.x, ev.y + 0.2, ev.z));
          break;
        case 'shotClear':
          this.fx.hit(new Vector3(ev.x, ev.y + 0.2, ev.z));
          break;
        case 'splash':
          // halka sonunda 0.5 + size çapına açılır: çap = 2r olsun ki görünen alan hasar alanıyla aynı olsun
          this.fx.ring(new Vector3(ev.x, ev.y, ev.z), ev.r * 2 - 0.5, new Color3(1, 0.55, 0.2));
          // K2 kamikaze patlaması: büyük alan, gerçek patlama ve sarsıntı
          if (ev.r >= K2_SPLASH_R) {
            this.fx.explode(new Vector3(ev.x, ev.y, ev.z), 2.4, { chain: false });
            this.addShake(0.25);
          }
          break;
        case 'oz':
          this.oz.glint(this.playerPos, this.time);
          break;
        case 'pickup':
          this.fx.ring(
            new Vector3(ev.x, ev.y, ev.z),
            2.2,
            ev.kind === 'heal'
              ? new Color3(0.3, 1, 0.5)
              : ev.kind === 'overdrive'
                ? new Color3(0.37, 0.95, 1)
                : ev.kind === 'weapon' || ev.kind === 'shield'
                  ? new Color3(1, 0.65, 0.2)
                  : Color3.FromArray(PICKUP_STYLE[ev.kind].rgb),
          );
          break;
      }
    }
  }

  // ------------------------------------------------------------ boss parçaları / çekirdek / füze olayları

  /** Boss parçası koptu: parça 3B olarak gövdeden ayrılıp duman/alev bırakarak savrulur, patlama oynar. */
  bossPartDestroyed(ev: { uid: number; enemy: string; part: string; x: number; y: number; z: number }): void {
    const v = this.views.get(ev.uid);
    const part = v?.parts?.find((q) => q.id === ev.part);
    const pos = new Vector3(ev.x, ev.y + 0.3, ev.z);
    if (v && part) {
      if (part.boomed) return;
      part.boomed = true;
      this.partPoint(v, part, pos);
      if (!part.hidden) {
        this.spawnDetachedPart(v, part);
        this.hidePart(part);
      }
    }
    const r = part?.radius ?? 1.2;
    const size = Math.min(4.2, 2.0 + r * 1.15);
    this.fx.explode(pos, size, { chain: false });
    this.fx.flash(pos, 10 + r * 2);
    this.fx.flare(pos, 2.4 + r * 0.6);
    this.fx.hit(pos, 16);
    this.fx.debris(pos, size * 0.5, 14);
    this.fx.ring(this.tmpV.set(pos.x, Math.max(0.12, pos.y - 0.4), pos.z), 3.4 + r * 2.4, WARM, 0.65);
    this.kick(0.28, 0.65);
    // kırılma: kopuştan sonra montaj yerinde art arda çatırdayan küçük patlamalar ve kıvılcım yağmuru (neyin koptuğu okunsun)
    const at = pos.clone();
    for (let k = 1; k <= 3; k++) {
      this.fx.later(0.12 * k, () => {
        if (v && part) this.partPoint(v, part, at);
        const j = this.tmpV.set(at.x + (Math.random() - 0.5) * r, at.y + 0.2, at.z + (Math.random() - 0.5) * r);
        this.fx.explode(j, size * (0.55 - k * 0.08), { chain: false });
        this.fx.hit(j, 10);
      });
    }
  }

  /** Boss evresi: 'core' = çekirdek açıldı (parlama + halka; çekirdek nabzı sync'te e.core'dan gelir). 'hold' için görsel yok. */
  bossPhase(ev: { uid: number; enemy: string; phase: 'hold' | 'core' | 'stage'; x: number; y: number; z: number }): void {
    if (ev.phase === 'stage') {
      this.bossStageBurst(ev);
      return;
    }
    if (ev.phase !== 'core') return;
    const v = this.views.get(ev.uid);
    const pos = new Vector3(ev.x, ev.y + 0.5, ev.z);
    let radius = this.kinds.get(ev.enemy)?.radius ?? 3;
    if (v) {
      if (v.coreBurst) return;
      v.coreBurst = true;
      v.enraged = true;
      v.rageFlash = 1;
      radius = v.radius;
      if (v.bossCore) Vector3.TransformCoordinatesToRef(v.bossCore.at, v.model.root.computeWorldMatrix(true), pos);
      else this.shipPoint(v, 0, 0, pos);
    }
    this.rageBurst(pos, radius);
    // ikinci, daha geniş halka: çekirdeğin açıldığı net okunsun
    this.fx.later(0.18, () => this.fx.ring(this.tmpV.set(pos.x, 0.1, pos.z), 8 + radius * 2.2, FLASH_WARM, 0.8));
  }

  /** Evre geçişi: boss üstünde güçlü parlama + çift şok halkası + kıvılcım, küçük sarsıntı (kalkan sync'te sim `phaseInvuln`'dan çizilir). */
  private bossStageBurst(ev: { uid: number; enemy: string; x: number; y: number; z: number }): void {
    const v = this.views.get(ev.uid);
    const radius = v?.radius ?? this.kinds.get(ev.enemy)?.radius ?? 3;
    const pos = new Vector3(ev.x, ev.y + 0.5, ev.z);
    if (v) {
      v.punchT = PUNCH_T;
      v.rageFlash = 1;
    }
    this.fx.flash(pos, 16);
    this.fx.flare(pos, 5);
    this.fx.hit(pos, 20);
    this.fx.explode(pos, 2.2, { chain: false, smoke: false });
    this.fx.ring(this.tmpV.set(pos.x, 0.1, pos.z), 6 + radius * 2.4, FLASH_WARM, 0.8);
    const rx = pos.x;
    const rz = pos.z;
    this.fx.later(0.2, () => this.fx.ring(this.tmpV.set(rx, 0.1, rz), 10 + radius * 3, STAGE_RING, 1));
    this.kick(0.35, 0.6);
  }

  /** Boss uyarısı: 'weapon' = namlu ön ışıması + nişan çizgisi, 'charge'/'dive' = kilitlenen noktaya uzanan oklar ve hedef halkası. */
  private bossWarn(ev: Extract<WorldEvent, { type: 'bossWarn' }>): void {
    if (ev.kind === 'weapon') {
      this.bossCues.weapon(ev.uid, ev.x, ev.y, ev.z, ev.warn, this.views.get(ev.uid), { pattern: ev.pattern, tx: ev.tx, tz: ev.tz });
    } else {
      this.bossCues.move(ev.uid, ev.warn, ev.tx ?? ev.x, ev.y, ev.tz ?? ev.z - 8);
    }
  }

  /** Güdümlü düşman füzesi vurulup düştü: küçük patlama. */
  missileDown(ev: { x: number; y: number; z: number }): void {
    const p = this.tmpP.set(ev.x, ev.y, ev.z);
    this.fx.explode(p, 1.4, { chain: false });
    this.fx.hit(p, 8);
    this.fx.flare(p, 1.4);
    this.kick(0.06, 0.2);
  }

  /** Parçanın dünya noktası (kökün güncel dönüşüyle): out'a yazar. */
  private partPoint(v: EnemyView, p: PartView, out: Vector3): Vector3 {
    this.tmpV.set(p.lx, p.ly, p.lz);
    return Vector3.TransformCoordinatesToRef(this.tmpV, v.model.root.computeWorldMatrix(true), out);
  }

  private hidePart(p: PartView): void {
    p.hidden = true;
    for (const n of p.nodes) n.setEnabled(false);
    p.ring?.setEnabled(false);
    p.crater?.setEnabled(true);
  }

  /** Kopan parçayı 3B klonlayıp fiziksel savrulma + alev/duman iziyle fırlatır. */
  private spawnDetachedPart(v: EnemyView, p: PartView): void {
    const pos = this.partPoint(v, p, new Vector3());
    const root = new TransformNode(`detached_${v.kind}_${p.id}_${Math.round(this.time * 100)}`, this.scene);
    root.position.copyFrom(pos);
    clonePartMeshesIntoDetached(this.scene, p, root, FLASH_WARM);
    // kopan parça bir tık iri: tepeden bakan kamerada küçük taret/kapsül düşerken seçilsin
    root.scaling.setAll(DETACH_SCALE);
    const seed = Math.round(Math.abs(p.lx * 37 + p.lz * 73 + this.time * 100));
    const state = createDetachedPart(pos, { x: v.x, y: v.y, z: v.z }, { vx: v.vx, vz: v.vz }, p.radius, seed);
    const smoke = this.fx.acquireTrail(false);
    const fire = this.fx.acquireTrail(true);
    this.detachedParts.push({ state, root, smoke, fire, seed });
  }

  /** Havada savrulan boss parçalarını günceller; suya/yere çarpınca sıçrama veya ikincil patlama oynatır. */
  private updateDetachedParts(dt: number): void {
    for (let i = this.detachedParts.length - 1; i >= 0; i--) {
      const d = this.detachedParts[i]!;
      const s = d.state;
      const surfaceY = Math.max(0, coastHeight(s.x, s.z));
      const hit = stepDetachedPart(s, dt, surfaceY);
      d.root.position.set(s.x, s.y, s.z);
      d.root.rotation.set(s.rx, s.ry, s.rz);
      if (d.smoke) this.fx.setTrail(d.smoke, d.root.position, 14, 0.55 + s.radius * 0.16, 'black');
      if (d.fire) this.fx.setTrail(d.fire, d.root.position, 10, 0.32 + s.radius * 0.1);
      if (hit) {
        if (d.smoke) this.fx.releaseTrail(d.smoke);
        if (d.fire) this.fx.releaseTrail(d.fire);
        const p = this.tmpP.set(s.x, Math.max(0.15, s.y), s.z);
        if (landDist(s.x, s.z) < 0 && s.y <= 0.45) {
          this.fx.splash(this.tmpV.set(s.x, 0.1, s.z), 0.55 + s.radius * 0.35);
          this.fx.ring(this.tmpV.set(s.x, 0.1, s.z), 2.4 + s.radius * 1.8, FOAM, 0.75);
          this.fx.hit(p, 8);
        } else {
          this.fx.explode(p, 1.5 + s.radius * 0.6, { chain: false });
          this.fx.debris(p, 0.9 + s.radius * 0.35, 10);
          this.fx.ring(this.tmpV.set(s.x, Math.max(0.12, s.y), s.z), 2.8 + s.radius * 1.7, WARM, 0.6);
          this.kick(0.14, 0.4);
        }
        d.root.dispose();
        this.detachedParts.splice(i, 1);
      }
    }
  }

  private clearDetachedParts(): void {
    for (const d of this.detachedParts) {
      if (d.smoke) this.fx.releaseTrail(d.smoke);
      if (d.fire) this.fx.releaseTrail(d.fire);
      d.root.dispose();
    }
    this.detachedParts.length = 0;
  }

  /** Koparılmış parçanın izi: kara duman + küçük alev, parça noktasında (boss ölene ya da görsel havuza dönene dek). */
  private burnPart(v: EnemyView, p: PartView): void {
    if (!p.smoke) p.smoke = this.fx.acquireTrail(false);
    if (!p.fire) p.fire = this.fx.acquireTrail(true);
    if (!p.smoke && !p.fire) return;
    const pos = this.partPoint(v, p, this.tmpP);
    if (p.smoke) this.fx.setTrail(p.smoke, pos, 9 + p.radius * 3, 0.45 + p.radius * 0.2, 'black');
    if (p.fire) this.fx.setTrail(p.fire, pos, 6 + p.radius * 2, 0.25 + p.radius * 0.1);
  }

  /** Parça izlerini bırakır (boss öldü ya da görsel havuza dönüyor); düğümler gizli kalır. */
  private dropPartTrails(v: EnemyView): void {
    if (!v.parts) return;
    for (const p of v.parts) {
      if (p.smoke) {
        this.fx.releaseTrail(p.smoke);
        p.smoke = null;
      }
      if (p.fire) {
        this.fx.releaseTrail(p.fire);
        p.fire = null;
      }
    }
  }

  /** Havuza dönerken: izler bırakılır, gizlenen düğümler yeniden açılır, bayraklar sıfırlanır. */
  private resetParts(v: EnemyView): void {
    this.dropPartTrails(v);
    v.coreMix = 0;
    v.coreBurst = false;
    v.coreRing?.setEnabled(false);
    if (!v.parts) return;
    const [cr, cg, cb] = partRingColor(1);
    for (const p of v.parts) {
      for (const n of p.nodes) n.setEnabled(true);
      p.ring?.setEnabled(true);
      p.ring?.scaling.setAll(1);
      p.ringMat?.emissiveColor.set(cr, cg, cb);
      p.crater?.setEnabled(false);
      p.hidden = false;
      p.boomed = false;
      p.hpFrac = 1;
      p.sparkCd = 0;
    }
  }

  /**
   * Her kare (parçalı boss): sim durumundan türer: parça canlı değilse düğümler gizli (olay kaçsa da), koparılmış parçalarda iz sürer.
   * Canlı parçalarda halka rengi/nabzı ve düşük canda kıvılcım güncellenir.
   */
  private syncParts(v: EnemyView, e: Enemy, fresh: boolean, dt: number): void {
    const ps = v.parts!;
    const st = e.parts;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i]!;
      const pst = st?.[i];
      if (pst && !pst.alive && !p.hidden) {
        this.hidePart(p);
        if (fresh) p.boomed = true;
      }
      if (p.hidden) {
        this.burnPart(v, p);
        continue;
      }
      if (pst && pst.maxHp > 0) {
        p.hpFrac = Math.max(0, Math.min(1, pst.hp / pst.maxHp));
      }
      if (p.ring && p.ringMat) {
        const [cr, cg, cb] = partRingColor(p.hpFrac);
        p.ringMat.emissiveColor.set(cr, cg, cb);
        const speed = p.hpFrac < 0.35 ? 14 : 5;
        const amp = p.hpFrac < 0.35 ? 0.12 : 0.05;
        const sc = 1 + amp * Math.sin(this.time * speed + i * 1.4);
        p.ring.scaling.setAll(sc);
        p.ringMat.alpha = p.hpFrac < 0.35 ? 0.72 + 0.25 * Math.sin(this.time * 16) : p.hpFrac < 0.7 ? 0.76 : 0.52;
      }
      if (p.hpFrac < 0.45) {
        p.sparkCd -= dt;
        if (p.sparkCd <= 0) {
          p.sparkCd = 0.22 + p.hpFrac * 0.4;
          this.fx.hit(this.partPoint(v, p, this.tmpP), 3);
        }
      }
    }
    if (v.coreRing && v.coreRingMat) {
      const coreOn = e.core === true;
      v.coreRing.setEnabled(coreOn);
      if (coreOn) {
        const pulse = 1 + 0.12 * Math.sin(this.time * 11);
        v.coreRing.scaling.setAll(pulse);
        v.coreRingMat.alpha = 0.65 + 0.3 * Math.sin(this.time * 13);
      }
    }
    if (fresh && e.core === true) v.coreBurst = true;
  }

  // ------------------------------------------------------------ vuruş / ölüm olayları

  /** Dünya xz'sine en yakın düşman görüntüsü; extra: gövde yarıçapına eklenen pay (Infinity = sınırsız). */
  private nearestView(x: number, z: number, extra: number): EnemyView | null {
    let best: EnemyView | null = null;
    let bd = Infinity;
    for (const v of this.views.values()) {
      const dx = v.x - x;
      const dz = v.z - z;
      const d = dx * dx + dz * dz;
      const lim = Math.max(v.radius, v.len * 0.5) + extra;
      if (d < bd && d <= lim * lim) {
        bd = d;
        best = v;
      }
    }
    return best;
  }

  private onHit(ev: Extract<WorldEvent, { type: 'hit' }>): void {
    const v = this.nearestView(ev.x, ev.z, 1.2);
    const sea = !!v && v.sea;
    const pos = this.tmpP.set(ev.x, ev.y + (sea && v ? v.deckY + 0.1 : 0.2), ev.z);
    // zırhlı çekirdek: parçalar ayaktayken gövdeye gelen isabet (parça vurulmadı) metalik sekme kıvılcımı
    const bv = ev.uid !== undefined ? this.views.get(ev.uid) : undefined;
    if (bv?.parts && ev.part === undefined && bv.coreMix < 0.5) {
      this.fx.metalHit(pos, 8);
      this.fx.hit(pos, 2);
    } else {
      this.fx.hit(pos, sea ? 8 : 5);
      this.fx.flare(pos, sea ? 1.2 : 0.9);
    }
    if (v) {
      v.punchT = PUNCH_T;
      if (sea && this.time - this.lastHitPuff > 0.07) {
        this.lastHitPuff = this.time;
        this.fx.puff(pos, 0.7, 2);
      }
    }
  }

  /** merminin ilk karesinde 3B namlu ucunu döndürür (Fx.enemyBullets.sync geri çağrısı; tahsis yok) */
  private readonly bulletMuzzle = (b: Bullet, out: Vector3): boolean =>
    this.resolveMuzzleTip(b.srcUid, b.srcWeapon, b.x, b.z, b.vx, b.vz, out, b.srcPart);

  private onEnemyFire(ev: Extract<WorldEvent, { type: 'enemyFire' }>): void {
    const v = ev.uid !== undefined ? this.views.get(ev.uid) : this.nearestView(ev.x, ev.z, Infinity);
    const sea = !!v && v.sea;
    const pos = this.tmpP;
    if (!this.resolveMuzzleTip(ev.uid, ev.weapon, ev.wx, ev.wz, this.playerPos.x - ev.wx, this.playerPos.z - ev.wz, pos, ev.part)) {
      const y = v ? (v.sea ? v.y + v.deckY : v.y) : 0.5;
      pos.set(ev.wx, y, ev.wz);
    }
    // namlu parlaması mermi türüne göre Fx.enemyBullets'ta (yeni mermi doğunca); burada kıvılcım + duman pufu
    this.fx.hit(pos, sea ? 4 : 3);
    this.fx.puff(pos, sea ? 0.7 : 0.45, 2);
  }

  /** Düşmanın gerçek 3B namlu ucu koordinatını hesaplar; dönen taret yoksa gövde/burun yüksekliğine döner. */
  private resolveMuzzleTip(
    uid: number | undefined,
    weapon: number | undefined,
    wx: number,
    wz: number,
    dirX: number,
    dirZ: number,
    out: Vector3,
    part?: number,
  ): boolean {
    const v = uid !== undefined ? this.views.get(uid) : this.nearestView(wx, wz, 8);
    if (!v) return false;
    // çok namlulu silah: ateş eden parçanın kendi namlu ucu (yoksa sim çıkış noktası); tek namlulu silah: silaha eşlenen uç
    let tip: TurretTip | null = part !== undefined ? (v.partTips[part] ?? null) : weapon !== undefined ? (v.weaponTips[weapon] ?? null) : null;
    if (!tip && weapon === undefined && v.turretTips.length === 1) tip = v.turretTips[0]!;
    if (tip && tip.node.isEnabled()) {
      this.refreshWorld(tip.node);
      Vector3.TransformCoordinatesToRef(tip.tipLocal, tip.node.getWorldMatrix(), out);
      return true;
    }
    if (!v.sea && !v.ground && v.kind === 'helicopter') {
      const len = Math.hypot(dirX, dirZ);
      const nx = len > 1e-4 ? dirX / len : 0;
      const nz = len > 1e-4 ? dirZ / len : -1;
      out.set(v.x + nx * 1.45, v.y - 0.15, v.z + nz * 1.45);
      return true;
    }
    out.set(wx, v.sea ? v.y + v.deckY : v.ground ? v.y + 0.8 : v.y, wz);
    return true;
  }

  /** düşman mermisi ömrünü doldurunca küçük sönme kıvılcımı (Fx.enemyBullets.sync geri çağrısı; kare başına tahsis yok) */
  /** boss uyarı işaretlerinin boss konumunu bulması (görünümün kendisi döner: tahsis yok) */
  private readonly cueLookup = (uid: number): { x: number; y: number; z: number; radius: number } | undefined => this.views.get(uid);

  private readonly onShotExpire = (x: number, y: number, z: number): void => {
    this.fx.hit(this.tmpP.set(x, y, z), 2);
  };

  private onKill(ev: Extract<WorldEvent, { type: 'kill' }>): void {
    const v = this.views.get(ev.uid);
    const info: KindInfo | undefined = v ?? this.kinds.get(ev.enemy);
    const r = info?.radius ?? 1;
    if (v && v.sea) {
      this.shipDeath(ev, v);
      return;
    }
    if (v && v.boss) {
      this.wreckDeath(ev, v);
      return;
    }
    const pos = new Vector3(ev.x, ev.y + 0.3, ev.z);
    if (r < 1) {
      // küçük: hızlı pop + kıvılcım
      this.fx.explode(pos, 1.2, { smoke: false, chain: false });
      this.fx.hit(pos, 10);
      this.kick(0.08, 0.3);
    } else {
      // orta/ağır: ateş topu + anlık flaş + kıvılcım + şok halkası + enkaz
      const size = Math.max(1.5, Math.min(3, r * 1.75));
      this.fx.explode(pos, size, { chain: false });
      this.fx.flash(pos, 4 + size * 1.8);
      this.fx.hit(pos, Math.min(14, 6 + Math.round(r * 2)));
      this.fx.ring(pos, 3 + size * 1.3);
      this.fx.debris(pos, size * 0.6, 10);
      // büyük patlama (iri hedef) daha sert sarsar
      this.kick(0.2 + size * 0.08, 0.35 + size * 0.1);
    }
  }

  /** Gemi (veya boss) yerel noktasını dünya uzayına çevirir: along/side -1..1 (boy/en yarısı oranı). */
  /** Gemi kök-yerel (lx, lz) ofsetinin dünya x/z bileşenleri: sim silah ofsetiyle aynı dönüş (wx = lx cos + lz sin, wz = −lx sin + lz cos) */
  private shipOffX(v: EnemyView, lx: number, lz: number): number {
    return lx * Math.cos(v.yaw) + lz * Math.sin(v.yaw);
  }
  private shipOffZ(v: EnemyView, lx: number, lz: number): number {
    return -lx * Math.sin(v.yaw) + lz * Math.cos(v.yaw);
  }

  private shipPoint(v: EnemyView, along: number, side: number, out: Vector3, up = 1): Vector3 {
    const k = 1 / v.baseScale;
    this.tmpV.set((v.cx + side * v.width * 0.5) * k, v.deckY * up * k, (v.cz + along * v.len * 0.5) * k);
    return Vector3.TransformCoordinatesToRef(this.tmpV, v.model.root.computeWorldMatrix(true), out);
  }

  /**
   * Gemi olmayan boss ölümü (hava / kara): gemideki patlama zinciri + ekran sarsıntısı, ama su efekti (batma eğimi,
   * köpük, sıçrama) yok. Hava boss'u alev ve kara duman bırakarak yere düşer, çarpınca büyük patlamayla söner;
   * kara boss'u yerinde yanan enkaz olarak kalır, arazi kayıp ekran dışına çıkınca (ya da zaman aşımında) kaldırılır.
   */
  private wreckDeath(ev: Extract<WorldEvent, { type: 'kill' }>, v: EnemyView): void {
    this.views.delete(ev.uid);
    this.dropPartTrails(v);
    for (const m of v.meshes) m.renderOverlay = false;
    const root = v.model.root;
    const r = v.radius;
    const cfg = BOSS_CHAIN[v.boss ?? 'mini'];
    const mode = v.ground ? 'ground' : 'air';
    // shipOffX/Z kök yönünü v.yaw'dan alır (hava/kara düşmanında canlıyken 0 tutuluyor)
    v.yaw = root.rotation.y;
    const y0 = root.position.y;
    const dur = mode === 'air' ? Math.max(cfg.dur + 0.6, 1.2 + Math.sqrt(Math.max(0, y0)) * 0.9) : GROUND_WRECK_MAX;
    const s: Sinking = {
      view: v,
      t: 0,
      dur,
      boss: v.boss,
      chain: cfg.dur,
      done: false,
      rollSign: Math.random() < 0.5 ? -1 : 1,
      // hava: burun hep aşağı (boss'lar yaw ~PI ile durur; -1 burnu kaldırıyordu)
      pitchSign: mode === 'air' ? 1 : Math.random() < 0.5 ? -1 : 1,
      rollMax: 0.8 + Math.random() * 0.5,
      pitchMax: 0.3 + Math.random() * 0.25,
      drop: Math.max(0, y0 - 0.3),
      y0,
      baseRx: root.rotation.x,
      baseRz: root.rotation.z,
      foamT: 0,
      mode,
    };
    this.sinking.push(s);

    const base = this.shipPoint(v, 0, 0, new Vector3());
    base.y += mode === 'ground' ? r * 0.4 : 0;
    const size = Math.min(9, r * 1.75);
    this.fx.explode(base, size * 0.75, { chain: false });
    this.fx.ring(new Vector3(base.x, 0.1, base.z), 4 + size * 1.5);
    this.fx.debris(base, size * 0.5, 14);
    this.kick(0.3 + r * 0.1, 0.8);
    if (!v.smoke) v.smoke = this.fx.acquireTrail(false);
    if (!v.fire) v.fire = this.fx.acquireTrail(true);

    const n = cfg.count;
    const span = cfg.dur - 0.35;
    const blastSize = 2.2 + r * 0.35;
    const phase = Math.random();
    for (let i = 0; i < n; i++) {
      const at = 0.1 + (n > 1 ? i / (n - 1) : 0.3) * span + Math.random() * 0.08;
      const along = ((i * 0.618034 + phase) % 1) * 1.7 - 0.85;
      this.fx.later(at, () => {
        if (s.done) return;
        const p = this.shipPoint(v, along, (Math.random() - 0.5) * 0.8, this.tmpP);
        if (mode === 'ground') p.y += r * 0.3;
        this.fx.explode(p, blastSize, { chain: false });
        this.fx.debris(p, blastSize * 0.4, 8);
        this.kick(0.28, 0.75);
      });
    }
    for (const f of [0, 0.35, 0.7]) {
      this.fx.later(f * cfg.dur, () => {
        if (s.done) return;
        const p = this.shipPoint(v, 0, 0, this.tmpP);
        this.fx.ring(this.tmpV.set(p.x, 0.1, p.z), 8 + r * 1.8, WARM, 0.85);
      });
    }
    this.fx.later(cfg.dur, () => {
      if (s.done) return;
      const p = this.shipPoint(v, 0, 0, this.tmpP);
      if (mode === 'ground') p.y += r * 0.3;
      this.fx.explode(p, Math.min(10, r * 1.9), { chain: false });
      this.fx.flash(p, 14);
      this.fx.ring(this.tmpV.set(p.x, 0.1, p.z), r * 5.5, WARM, 0.95);
      this.fx.debris(p, 2, 28);
      this.kick(1, 1.15);
    });
  }

  /** wreckDeath ilerlemesi (her kare). true = bitti, listeden çıkarılır. */
  private updateWreck(s: Sinking, dt: number): boolean {
    const v = s.view;
    const r = v.model.root;
    s.t += dt;
    const sp = this.tmpP;
    const cfgDur = s.chain;
    if (s.boss && s.t < s.chain) {
      const want = BOSS_SHAKE[s.boss];
      if (this.shake < want) this.addShake(want - this.shake);
    }
    const cwx = this.shipOffX(v, v.cx, v.cz);
    const cwz = this.shipOffZ(v, v.cx, v.cz);
    if (s.mode === 'air') {
      const f = Math.min(1, s.t / s.dur);
      // yanal yatış + burun eğilir, hızlanarak düşer; sürüklenme (son hız) giderek sönümlenir
      const tilt = Math.sin(Math.min(1, f * 1.4) * Math.PI * 0.5);
      r.rotation.x = s.baseRx + s.pitchSign * (0.5 + s.pitchMax) * tilt;
      r.rotation.z = s.baseRz + s.rollSign * s.rollMax * 3 * f * f + s.rollSign * s.rollMax * tilt;
      r.position.y = s.y0 - s.drop * f * f;
      r.position.x += v.vx * 0.5 * (1 - f) * dt;
      r.position.z += v.vz * 0.5 * (1 - f) * dt;
      v.shadow.isVisible = false;
      v.x = r.position.x;
      v.z = r.position.z;
      if (!v.smoke) v.smoke = this.fx.acquireTrail(false);
      if (!v.fire) v.fire = this.fx.acquireTrail(true);
      const px = r.position.x + cwx;
      const pz = r.position.z + cwz;
      if (v.smoke) {
        this.fx.setTrail(v.smoke, sp.set(px, r.position.y + 0.3, pz), 24 * (1 - 0.4 * f), 0.7 + v.radius * 0.2, 'black');
      }
      if (v.fire) {
        this.fx.setTrail(v.fire, sp.set(px, r.position.y + 0.2, pz), 16 * (1 - 0.5 * f), 0.5 + v.radius * 0.12);
      }
      if (s.t >= s.dur) {
        // yere çarpma: büyük patlama, sönme
        s.done = true;
        const gp = sp.set(px, Math.max(0.3, r.position.y), pz);
        this.fx.explode(gp, Math.min(10, v.radius * 1.9), { chain: false });
        this.fx.ring(this.tmpV.set(gp.x, 0.1, gp.z), v.radius * 4, WARM, 0.95);
        this.fx.debris(gp, 2, 24);
        this.kick(0.7, 0.9);
        r.rotation.set(0, 0, 0);
        this.release(v);
        return true;
      }
      return false;
    }
    // kara: yerinde yanan enkaz (konum sabit; arazi kayar). Zincir bitince alev/duman azalarak sürer.
    const burn = Math.max(0.35, 1 - Math.max(0, s.t - cfgDur) / 8);
    v.x = r.position.x;
    v.z = r.position.z;
    if (!v.smoke) v.smoke = this.fx.acquireTrail(false);
    if (!v.fire) v.fire = this.fx.acquireTrail(true);
    const gy = r.position.y + v.radius * 0.4;
    if (v.smoke) this.fx.setTrail(v.smoke, sp.set(r.position.x + cwx, gy, r.position.z + cwz), 20 * burn, 0.6 + v.radius * 0.2, 'black');
    if (v.fire) this.fx.setTrail(v.fire, sp.set(r.position.x + cwx, gy - 0.2, r.position.z + cwz), 12 * burn, 0.45 + v.radius * 0.12);
    // ekran dışına çıktı (oyuncunun gerisi) ya da zaman aşımı
    if (s.t >= s.dur || r.position.z < this.anchorZ + GROUND_WRECK_OFFSCREEN_DZ) {
      s.done = true;
      this.release(v);
      return true;
    }
    return false;
  }

  private shipDeath(ev: Extract<WorldEvent, { type: 'kill' }>, v: EnemyView): void {
    this.views.delete(ev.uid);
    this.dropPartTrails(v);
    for (const m of v.meshes) m.renderOverlay = false;
    const root = v.model.root;
    const r = v.radius;
    const cfg = v.boss ? BOSS_CHAIN[v.boss] : null;
    let dur = SINK_MIN + SINK_PER_R * Math.max(0, r - 1.5);
    if (cfg) dur = Math.max(dur, cfg.dur + 1.4);
    const s: Sinking = {
      view: v,
      t: 0,
      dur,
      boss: v.boss,
      chain: cfg ? cfg.dur : 0,
      done: false,
      rollSign: Math.random() < 0.5 ? -1 : 1,
      // gemi hep pruvadan batar (+1 = burun aşağı; -1 pruvayı kaldırıyordu)
      pitchSign: 1,
      rollMax: 0.8 + Math.random() * 0.5,
      pitchMax: 0.3 + Math.random() * 0.25,
      drop: 1 + r * 0.55,
      y0: root.position.y,
      baseRx: root.rotation.x,
      baseRz: root.rotation.z,
      foamT: 0,
    };
    this.sinking.push(s);

    // ilk patlama: gemi ortası + şok halkası + enkaz + su sütunu
    const base = this.shipPoint(v, 0, 0, new Vector3());
    const surf = new Vector3(base.x, Math.max(0, ev.y), base.z);
    const size = Math.min(9, r * 1.75);
    this.fx.explode(base, size * 0.75, { chain: false });
    this.fx.ring(base, 4 + size * 1.5);
    this.fx.debris(base, size * 0.5, 14);
    this.fx.splash(surf, r * 0.45);
    this.fx.ring(surf, r * 2.2, FOAM, 0.9);
    this.kick(0.3 + r * 0.1, 0.8);
    // batarken kalın kara duman
    if (!v.smoke) v.smoke = this.fx.acquireTrail(false);

    // zincirleme patlamalar gemi boyunca
    const n = cfg ? cfg.count : r >= 1.5 ? Math.min(4, 2 + Math.floor((r - 1.2) / 0.8)) : 1;
    const span = cfg ? cfg.dur - 0.35 : dur * 0.5;
    const blastSize = cfg ? 2.2 + r * 0.35 : 1.6 + r * 0.5;
    const phase = Math.random();
    for (let i = 0; i < n; i++) {
      const at = 0.1 + (n > 1 ? i / (n - 1) : 0.3) * span + Math.random() * 0.08;
      const along = (((i * 0.618034 + phase) % 1) * 1.7 - 0.85);
      this.fx.later(at, () => {
        if (s.done) return;
        const p = this.shipPoint(v, along, (Math.random() - 0.5) * 0.8, this.tmpP);
        this.fx.explode(p, blastSize, { chain: false });
        this.fx.debris(p, blastSize * 0.4, 8);
        if (i % 2 === 0) this.fx.splash(this.tmpV.set(p.x, 0.1, p.z), blastSize * 0.3);
        this.kick(cfg ? 0.28 : 0.2, cfg ? 0.75 : 0.55);
      });
    }
    if (cfg) {
      // birkaç büyük şok halkası + sonda dev patlama
      for (const f of [0, 0.35, 0.7]) {
        this.fx.later(f * cfg.dur, () => {
          if (s.done) return;
          const p = this.shipPoint(v, 0, 0, this.tmpP);
          this.fx.ring(this.tmpV.set(p.x, surf.y, p.z), 8 + r * 1.8, WARM, 0.85);
        });
      }
      this.fx.later(cfg.dur, () => {
        if (s.done) return;
        const p = this.shipPoint(v, 0, 0, this.tmpP);
        this.fx.explode(p, Math.min(10, r * 1.9), { chain: false });
        this.fx.flash(p, 14);
        this.fx.ring(this.tmpV.set(p.x, surf.y, p.z), r * 5.5, WARM, 0.95);
        this.fx.debris(p, 2, 28);
        this.fx.splash(this.tmpV.set(p.x, 0.1, p.z), r * 0.9);
        this.kick(1, 1.15);
      });
    }
  }

  /** Taretleri oyuncuya çevirir: oyuncu konumu taretin PARENT yerel uzayına alınır, yaw = atan2(x, z). */
  private aimTurrets(v: EnemyView, dt: number): void {
    const maxStep = TURRET_RATE * dt;
    for (const t of v.model.turrets) {
      const par = t.parent as TransformNode | null;
      if (!par) continue;
      this.refreshWorld(par);
      par.getWorldMatrix().invertToRef(this.tmpM);
      Vector3.TransformCoordinatesToRef(this.playerPos, this.tmpM, this.tmpV);
      // taretin kendi ekseninden bakış (pivot parent uzayında t.position'dadır)
      const lx = this.tmpV.x - t.position.x;
      const lz = this.tmpV.z - t.position.z;
      if (lx * lx + lz * lz < 1e-6) continue;
      let d = Math.atan2(lx, lz) - t.rotation.y;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      t.rotation.y += Math.max(-maxStep, Math.min(maxStep, d * Math.min(1, dt * 10)));
    }
  }

  /** Düğüm zincirinin dünya matrislerini kökten aşağı tazeler (kök bu karede yeni konumlandı). */
  private refreshWorld(n: TransformNode): void {
    const p = n.parent as TransformNode | null;
    if (p) this.refreshWorld(p);
    n.computeWorldMatrix(true);
  }

  /** Hasar durumu: gemide <0.6 gri, <0.3 kara duman + yangın; hava (r>=1) <0.5 duman izi. */
  private updateDamage(v: EnemyView, e: Enemy): void {
    const frac = e.maxHp > 0 ? e.hp / e.maxHp : 1;
    let tier = 0;
    if (v.sea) tier = frac < 0.3 ? 2 : frac < 0.6 ? 1 : 0;
    else if (v.radius >= 1 && frac < 0.5) tier = 1;
    if (tier === 0) {
      this.dropTrails(v);
      return;
    }
    if (!v.smoke) v.smoke = this.fx.acquireTrail(false);
    const p = this.tmpP;
    if (v.sea) {
      if (v.smoke) {
        const lx = v.cx + v.side * v.width;
        const lz = v.cz + v.along * v.len;
        p.set(e.x + this.shipOffX(v, lx, lz), v.y + v.deckY + 0.2, e.z + this.shipOffZ(v, lx, lz));
        if (tier === 1) this.fx.setTrail(v.smoke, p, 7 + v.radius * 1.5, 0.35 + v.radius * 0.12, 'gray');
        else this.fx.setTrail(v.smoke, p, 14 + v.radius * 2.5, 0.5 + v.radius * 0.2, 'black');
      }
      if (tier === 2) {
        if (!v.fire) v.fire = this.fx.acquireTrail(true);
        if (v.fire) {
          const fx = v.cx - v.side * v.width;
          const fz = v.cz - v.along * v.len;
          p.set(e.x + this.shipOffX(v, fx, fz), v.y + v.deckY + 0.1, e.z + this.shipOffZ(v, fx, fz));
          this.fx.setTrail(v.fire, p, 8 + v.radius * 1.5, 0.4 + v.radius * 0.12);
        }
      } else if (v.fire) {
        this.fx.releaseTrail(v.fire);
        v.fire = null;
      }
    } else if (v.smoke) {
      p.set(e.x - e.hx * 0.9, e.y, e.z - e.hz * 0.9);
      this.fx.setTrail(v.smoke, p, 12, 0.45, frac < 0.25 ? 'black' : 'gray');
    }
  }

  private dropTrails(v: EnemyView): void {
    if (v.smoke) {
      this.fx.releaseTrail(v.smoke);
      v.smoke = null;
    }
    if (v.fire) {
      this.fx.releaseTrail(v.fire);
      v.fire = null;
    }
  }

  private missionTargets: ReadonlySet<string> = new Set();
  private markerMat: StandardMaterial | null = null;

  /** Görev hedefi işareti: zeminde nabız atan sarı halka ve üstünde aşağı bakan ok. */
  private buildMarker(radius: number): TransformNode {
    const s = this.scene;
    if (!this.markerMat) {
      const m = new StandardMaterial('markerMat', s);
      m.disableLighting = true;
      m.emissiveColor = new Color3(1, 0.82, 0.15);
      m.alpha = 0.9;
      this.markerMat = m;
    }
    const root = new TransformNode('marker', s);
    const ring = MeshBuilder.CreateTorus('markerRing', { diameter: radius * 2 + 1.4, thickness: 0.22, tessellation: 40 }, s);
    ring.material = this.markerMat;
    ring.parent = root;
    ring.position.y = 0.25;
    const arrow = MeshBuilder.CreateCylinder('markerArrow', { diameterTop: 1.3, diameterBottom: 0, height: 1.4, tessellation: 4 }, s);
    arrow.material = this.markerMat;
    arrow.parent = root;
    arrow.name = 'arrow';
    for (const m of root.getChildMeshes()) {
      m.isPickable = false;
      // ışıksız: nabız ölçeği (pulse, 1, pulse) NONUNIFORMSCALING varyantı açmasın (telefonda ilk hedefte ~40 ms derleme)
      m.ignoreNonUniformScaling = true;
    }
    return root;
  }

  /**
   * Oyunda ilk kez görünen paylaşılan efektlerin shader'larını açılışta derler (boss işaretleri, görev hedefi halkası).
   * Görüntü hattı kurulduktan sonra çağrılır: malzeme tanımları görüntü işleme ayarına bağlı.
   */
  private precompileLateShaders(): void {
    this.bossCues.precompile();
    const mk = this.buildMarker(1);
    mk.setEnabled(false);
    for (const m of mk.getChildMeshes()) {
      m.computeWorldMatrix(true);
      void m.material?.forceCompilationAsync(m).catch(() => undefined);
    }
    // Örneksiz başlayan thin instance ağları (mermi, güç ışıması, Öz) ilk örnek gelene kadar hiç çizilmez: shader'ları
    // oyunda ilk kullanımda derleniyordu (ölçüm 19.12, 1-1: 17. sn'de pPowerGlow, ~40-140 ms telefonda). Örnek sayısı 0 iken
    // hasThinInstances kapalıdır (yanlış varyant derlenir): derleme bitene kadar gizli ağ 1 örnekli sayılır. Kontur açık
    // olanların (oyuncu roketi) thin instance kontur varyantı da derlenir.
    const outline = this.scene.getOutlineRenderer();
    for (const m of this.scene.meshes) {
      if (!(m instanceof Mesh) || !m.alwaysSelectAsActiveMesh || !m.material || !m.isVerticesDataPresent('world0')) continue;
      if (!m.isVisible) m.thinInstanceCount = 1;
      const mats = m.material instanceof MultiMaterial ? m.material.subMaterials : [m.material];
      void Promise.allSettled(mats.map((x) => x?.forceCompilationAsync(m, { useInstances: true }))).then(() => {
        if (!m.isVisible) m.thinInstanceCount = 0;
      });
      if (m.renderOutline) for (const sm of m.subMeshes ?? []) outline.isReady(sm, true);
    }
    // Drop rozeti / halka / ışıma shader'larını açılışta derle: mobilde ilk güçlendirme düştüğünde derleme
    // gecikmesi veya eksik varyant olmasın (standart alfa karışımı + toplamsal alfa karışımı)
    const pkSample = this.pickupFree[0];
    if (pkSample) {
      const pm = this.pickupMats.weapon;
      pkSample.badge.material = pm.badge;
      pkSample.ring.material = pm.ring;
      pkSample.glow.material = pm.glow;
      for (const m of [pkSample.badge, pkSample.ring, pkSample.glow]) {
        m.computeWorldMatrix(true);
        void m.material?.forceCompilationAsync(m).catch(() => undefined);
      }
    }
  }

  private syncEnemies(enemies: readonly Enemy[], dt: number): void {
    const seen = new Set<number>();
    // bulut örtü kaçınması: düşman + oyuncu konumları (x, z); bulut bunların üstündeyken solar
    let on = 0;
    // pus açıklıkları: ekranda/yakınındaki kara ve deniz düşmanları (hava birimleri pusun üstünde uçar)
    let hn = 0;
    const hz = this.haze.holes;
    for (const e of enemies) {
      if (on < OCC_MAX - 1) {
        this.occ[on * 2] = e.x;
        this.occ[on * 2 + 1] = e.z;
        on++;
      }
      const dz = e.z - this.anchorZ;
      if (this.hazeK > 0 && hn < HAZE_HOLES && e.def.layer !== 'air' && dz > -12 && dz < 48) {
        hz[hn * 4] = e.x;
        hz[hn * 4 + 1] = e.z;
        hz[hn * 4 + 2] = e.def.radius;
        hn++;
      }
    }
    this.haze.holeN = hn;
    this.occ[on * 2] = this.playerPos.x;
    this.occ[on * 2 + 1] = this.playerPos.z;
    this.occN = on + 1;
    this.bossCues.beginFrame();
    for (const e of enemies) {
      // aynı adımda ölen düşman sim listesinden bir sonraki adımda düşer; görüntüsü 'kill' olayıyla batışa/enkaza geçti.
      // Burada yeniden alınırsa havuz boşken yeni kopya kurulur (telefonda gunboat/corvette/boss ölümünde 15-38 ms takılma).
      if (e.hp <= 0) continue;
      seen.add(e.uid);
      let v = this.views.get(e.uid);
      // havuzdan gelen model önceki düşmanın açısını taşır: ilk karede doğrudan doğru yöne çevrilir
      let fresh = false;
      if (!v) {
        v = this.acquire(e.def);
        this.views.set(e.uid, v);
        fresh = true;
        // sabit kara yapısı (bunker, radar, uçaksavar, depo) bir binanın içine doğmasın: altındaki canlı binalar kalkar
        if (e.def.layer === 'ground' && e.def.behavior === 'static') this.terrain.clearAt(e.x, e.z, e.def.radius + LAND_CLEARANCE);
      }
      const r = v.model.root;
      const air = e.def.layer === 'air';
      v.x = e.x;
      v.y = e.y;
      v.z = e.z;
      v.vx = e.vx;
      v.vz = e.vz;
      v.yaw = e.def.behavior === 'boat' ? e.yaw ?? Math.PI : 0;
      // halattaki kabin süzülmez: yüksekliği halata bağlı
      const bob = air && !e.cable ? Math.sin(this.time * 3.5 + e.phase) * 0.18 : 0;
      if (e.cable) this.placeRope(e.cable, e.y + ROPE_UP);
      // canlı gemi kökü su çizgisinin (y=0) altına inmez
      r.position.set(e.x, air ? e.y + bob : Math.max(0, e.y), e.z);
      if (e.def.behavior === 'boat') {
        // sallanma genliği gemi boyuna/eni göre sönümlenir: uzun gemide pruva/kıç suya dalmasın
        const pa = 0.04 * Math.min(1, 2.5 / Math.max(1, v.len * 0.5));
        const ra = 0.05 * Math.min(1, 1.2 / Math.max(0.5, v.width * 0.5));
        // pruva oyuncuya (−z) bakar, gidiş yönüne hafif yatar (sim: e.yaw, PI = düz aşağı); dönüşte gövde dışa doğru hafif yatar.
        // Yatış düz aşağıdan sapmaya (yaw − PI) bağlı: sabit PI açısı gövdeyi yatırmasın
        const yaw = v.yaw;
        r.rotation.set(Math.sin(this.time * 1.3 + e.phase) * pa, yaw, Math.sin(this.time * 0.9 + e.phase) * ra - (yaw - Math.PI) * 0.12);
      } else if (e.def.layer === 'ground') {
        // kara: tank gittiği yöne bakar (boss: sim pruvası e.yaw), yapılar sabit açıda; taret hedefe (radar çanağı döner)
        const yaw = e.def.behavior === 'ground' ? (e.def.boss && e.yaw !== undefined ? e.yaw : Math.atan2(e.hx, e.hz)) : Math.round(e.phase * 2) * (Math.PI / 2);
        this.seatGround(v, r, yaw, fresh);
        if (v.model.turret) v.model.turret.rotation.y = e.def.id === 'radar' ? this.time * 1.6 + e.phase : e.aim - yaw;
        // tank yolundaki evi ezer: ev yıkılır, toz ve küçük patlama (sim evleri bilmez, yalnızca görsel)
        if (e.def.behavior === 'ground') {
          for (const p of this.terrain.crushAt(e.x, e.z, e.def.radius)) {
            this.fx.explode(p.add(new Vector3(0, 0.6, 0)), 1.6);
            this.fx.ring(p, 3.2, new Color3(0.8, 0.7, 0.55));
          }
        }
      } else if (e.cable) {
        // burnu halat boyunca; rüzgârda hafif sallanır, dönmez ve yatmaz
        r.rotation.set(Math.sin(this.time * 1.7 + e.phase) * 0.03, Math.atan2(e.hx, e.hz), Math.sin(this.time * 1.2 + e.phase) * 0.06);
      } else {
        // uçtuğu yöne bakar; dönüş + yanal hıza göre yatar, ileri hıza göre burun eğer.
        // Boss: sim pruvası e.yaw (dönüş/dalış ofsetini içerir). Giriş yayındaki düşman: yön yayın teğetinden (hx/hz yay bitene dek durur)
        const eh = e.path ? entryHeading(e.path, e.t, SCROLL_SPEED) : null;
        const yaw = e.def.boss && e.yaw !== undefined ? e.yaw : eh ? Math.atan2(eh.hx, eh.hz) : Math.atan2(e.hx, e.hz);
        const prev = r.rotation.y;
        let d = yaw - prev;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        const bankMax = e.def.boss ? 0.5 : 0.75;
        const bank = Math.max(-bankMax, Math.min(bankMax, -d * 5 - e.vx * Math.cos(yaw) * 0.06));
        const pitch = e.def.behavior === 'hover' ? Math.max(-0.18, Math.min(0.24, (SCROLL_SPEED - e.vz) * 0.04)) : 0.22;
        r.rotation.set(
          e.t < 0.05 ? pitch : r.rotation.x + (pitch - r.rotation.x) * 0.15,
          e.t < 0.05 ? yaw : prev + d * 0.25,
          e.t < 0.05 ? bank : r.rotation.z + (bank - r.rotation.z) * 0.15,
        );
      }
      // isabet "punch": kısa ölçek sıçraması (gemide yalnız yatayda: kök y'si/su çizgisi oynamaz)
      if (v.punchT > 0) v.punchT = Math.max(0, v.punchT - dt);
      const amp = v.boss ? PUNCH_BOSS : v.sea ? PUNCH_SEA : PUNCH_AIR;
      const k = v.baseScale * (1 + amp * (v.punchT / PUNCH_T));
      if (v.sea) r.scaling.set(k, v.baseScale, k);
      else r.scaling.setAll(k);
      if (v.model.afterburner) v.model.afterburner.scaling.z = 0.85 + Math.sin(this.time * 28 + e.phase) * 0.25;
      // pervane, rotor ve radarlar (dron, helikopter, korvet); GLB düğümü ekseni ve hızı metadata'da taşır
      for (let i = 0; i < v.model.spinners.length; i++) {
        const s = v.model.spinners[i]!;
        const a = this.time * ((s.metadata?.rate as number | undefined) ?? 28) + i;
        if (s.metadata?.axis === 'x') s.rotation.x = a;
        else s.rotation.y = a;
      }
      if (v.model.turrets.length > 0 && this.playerAlive) this.aimTurrets(v, dt);
      if (v.bossCore) this.updateBossCore(v, e, dt, fresh);
      // evre geçişi dokunulmazlığı: yarı saydam nabız atan kalkan
      if (e.def.boss && (e.phaseInvuln ?? 0) > 0) this.bossCues.shield(e.x, air ? e.y + bob : e.y, e.z, v.radius, this.time, e.phaseInvuln!, BOSS_INVULN_TOTAL);
      // isabet flaşı: ilk kare beyaz, sonra sıcak ton
      let st = e.hitFlash < 0.02 ? 1 : e.hitFlash < 0.05 ? 2 : 0;
      if (v.boss) {
        // boss sürekli isabet alır: flaş kısa (BOSS_FLASH_DUR) ve seyrek (BOSS_FLASH_GAP) olsun
        if (v.flashState !== 0) {
          if (this.time - v.flashAt >= BOSS_FLASH_DUR) st = 0;
        } else if (st !== 0) {
          if (this.time - v.flashAt < BOSS_FLASH_GAP) st = 0;
          else v.flashAt = this.time;
        }
      }
      if (st !== v.flashState) {
        v.flashState = st;
        for (const m of v.meshes) {
          m.renderOverlay = st !== 0;
          if (st !== 0) m.overlayColor.copyFrom(st === 1 ? FLASH_WHITE : FLASH_WARM);
        }
      }
      this.updateDamage(v, e);
      if (v.parts) this.syncParts(v, e, fresh, dt);
      this.placeShadow(v.shadow, e.x, e.y, e.z, e.def.layer === 'air', e.def.layer === 'air' ? 0.9 : 1, v.model.root.rotation.y, e.def.layer === 'ground' ? GROUND_SHADOW_H : 0);
      if (e.def.layer === 'ground') {
        // gölge de gövdeyle aynı yamaca yatar (düz gölgenin yarısı toprağa giriyordu)
        const s = v.shadow;
        s.rotation.set(r.rotation.x, r.rotation.y, r.rotation.z);
        s.position.y = r.position.y + v.slopeX * (s.position.x - e.x) + v.slopeZ * (s.position.z - e.z) + 0.05;
      }
      if (this.missionTargets.has(e.def.id)) {
        v.marker ??= this.buildMarker(e.def.radius * 1.3);
        const mk = v.marker;
        mk.setEnabled(true);
        mk.position.set(e.x, e.y, e.z);
        const pulse = 1 + Math.sin(this.time * 6) * 0.08;
        mk.scaling.set(pulse, 1, pulse);
        const arrow = mk.getChildMeshes()[1]!;
        arrow.position.y = 4.2 + Math.sin(this.time * 4) * 0.5;
        arrow.rotation.y = this.time * 2;
      } else v.marker?.setEnabled(false);
    }
    for (const [z, m] of this.ropes) {
      if (z > this.anchorZ - 45 && z < this.anchorZ + 120) continue;
      m.dispose();
      this.ropes.delete(z);
    }
    this.bossCues.endFrame();
    this.bossCues.update(dt, this.time, this.cueLookup);
    for (const [uid, v] of this.views) {
      if (!seen.has(uid)) {
        this.release(v);
        this.views.delete(uid);
      }
    }
  }

  /**
   * Boss çekirdek nabzı: paylaşılan `kovan_cekirdek`/`kovan_damar` malzemesi tüm gemilerde ortak nabız atar (infection.update);
   * boss'un kendi hızı ve rengi olsun diye bu görünüme özel klonlar atanır. Çekirdek merkezi (ölçeksiz kök uzayı) de burada çıkar.
   */
  private setupBossCore(meshes: AbstractMesh[], kind: string, baseScale: number, weapons: Enemy['def']['weapons']): BossCore | undefined {
    let core: StandardMaterial | null = null;
    let veins: StandardMaterial | null = null;
    const lo = new Vector3(Infinity, Infinity, Infinity);
    const hi = new Vector3(-Infinity, -Infinity, -Infinity);
    for (const m of meshes) {
      if (infection.core && m.material === infection.core) {
        core ??= infection.core.clone(`${kind}_core`);
        m.material = core;
        m.computeWorldMatrix(true);
        const bb = m.getBoundingInfo().boundingBox;
        lo.minimizeInPlace(bb.minimumWorld);
        hi.maximizeInPlace(bb.maximumWorld);
      } else if (infection.veins && m.material === infection.veins) {
        veins ??= infection.veins.clone(`${kind}_veins`);
        m.material = veins;
      }
    }
    if (!core && !veins) return undefined;
    // kök burada orijinde ve dönüşsüz: dünya sınırı / ölçek = kök yerel uzayı
    const at = core && Number.isFinite(lo.x) ? lo.add(hi).scaleInPlace(0.5 / baseScale) : new Vector3(0, 1.5, 0);
    return { core, veins, at, rageAt: rageThreshold(weapons) };
  }

  /**
   * Boss çekirdeği her kare: nabız hızı hp oranıyla artar, öfke eşiğinin (silahlardaki `enraged`) altında yeşilden
   * turuncu-kırmızıya kayar ve damarlar parlar. Eşik ilk aşıldığında tek seferlik vurgu (sim olayı yok, hp oranından türer).
   */
  private updateBossCore(v: EnemyView, e: Enemy, dt: number, fresh: boolean): void {
    const bc = v.bossCore!;
    const frac = e.maxHp > 0 ? Math.max(0, Math.min(1, e.hp / e.maxHp)) : 1;
    let rage: number;
    let raged: boolean;
    let rate: number;
    if (v.parts) {
      // parçalı boss: öfke/çekirdek evresi can eşiğine değil sim'in `core` bayrağına bağlı (yumuşak geçiş); parlama bossPhase olayından
      raged = e.core === true;
      const target = raged ? 1 : 0;
      v.coreMix = fresh ? target : v.coreMix + (target - v.coreMix) * Math.min(1, dt * CORE_MIX_RATE);
      rage = v.coreMix;
      rate = pulseRate(1 - 0.75 * rage, DEFAULT_RAGE_AT);
    } else {
      rage = rageAmount(frac, bc.rageAt);
      raged = frac < bc.rageAt;
      rate = pulseRate(frac, bc.rageAt);
    }
    if (fresh) v.enraged = raged;
    else if (raged && !v.enraged) {
      v.enraged = true;
      v.rageFlash = 1;
      if (!v.parts) this.onBossRage(v);
    }
    v.rageFlash = Math.max(0, v.rageFlash - dt * RAGE_FLASH_DECAY);
    v.pulse += rate * dt;
    const lv = coreLevels(v.pulse, rage, v.rageFlash);
    // paylaşılan malzemedeki gibi yeni Color3 atanır (yerinde değişiklik malzemeyi kirletmeyebilir)
    if (bc.core) {
      Color3.LerpToRef(infection.coreColor, this.coreRage, rage, this.tmpC);
      bc.core.emissiveColor = this.tmpC.scale(lv.core);
    }
    if (bc.veins) {
      Color3.LerpToRef(infection.veinColor, this.veinRage, rage, this.tmpC);
      bc.veins.emissiveColor = this.tmpC.scale(lv.veins);
    }
  }

  /** Öfke eşiği ilk aşıldı: çekirdek konumunda parlama + patlama + şok halkası ve hafif sarsıntı. */
  private onBossRage(v: EnemyView): void {
    const p = Vector3.TransformCoordinates(v.bossCore!.at, v.model.root.computeWorldMatrix(true));
    this.rageBurst(p, v.radius);
  }

  /** Çekirdek parlaması (öfke eşiği ya da parçalı boss'ta çekirdek fazı): p noktasında flaş, patlama, kıvılcım, halka. */
  private rageBurst(p: Vector3, radius: number): void {
    this.fx.flash(p, 14);
    this.fx.explode(p, 2.6, { chain: false, smoke: false });
    this.fx.flare(p, 4);
    this.fx.hit(p, 16);
    this.fx.ring(new Vector3(p.x, 0.1, p.z), 5 + radius * 1.3, RAGE_RING, 0.9);
    this.kick(0.3, 0.55);
  }

  private acquire(def: Enemy['def']): EnemyView {
    const kind = def.id;
    const sea = def.layer === 'sea';
    const boss: BossKind = def.boss ?? null;
    this.kinds.set(kind, { radius: def.radius, sea, boss });
    const pool = this.pools.get(kind);
    const v = pool?.pop();
    if (v) {
      v.model.root.setEnabled(true);
      v.shadow.isVisible = true;
      v.punchT = 0;
      v.flashState = 0;
      v.flashAt = -10;
      v.pulse = 0;
      v.rageFlash = 0;
      v.enraged = false;
      v.coreMix = 0;
      v.coreBurst = false;
      v.along = (Math.random() - 0.5) * 0.4;
      v.side = (Math.random() - 0.5) * 0.25;
      return v;
    }
    const tClone = PERF_ON ? performance.now() : 0;
    if (PERF_ON) perf.count(`clone:${kind}`);
    const model = buildEnemy(this.scene, kind);
    const meshes = model.root.getChildMeshes();
    for (const m of meshes) {
      m.overlayColor = new Color3(1, 1, 1);
      // boss ekranın büyük kısmını kaplar ve sürekli isabet alır: tam flaş modeli krem rengine boyayıp gizliyordu
      m.overlayAlpha = boss ? BOSS_FLASH_ALPHA : 0.6;
      // çok ağlı GLB'de bazı alt ağların (kanat, pervane, burun) sınır kutusu bayat kalınca frustum culling onları
      // atıyordu: "yalnız burnu görünüyor". Düşman başına birkaç ağ var, maliyet önemsiz: hep çiz.
      m.alwaysSelectAsActiveMesh = true;
    }
    // tüm deniz gemileri büyük ve etkileyici görünsün (1000+ puanlık hedef)
    // kara hedefleri tepeden küçük kalıyordu: okunsun diye biraz büyük (PR #2)
    const baseScale = sea ? SEA_SCALE : def.layer === 'ground' ? 1.3 : 1;
    model.root.scaling.setAll(baseScale);
    // görsel boy/en/merkez/güverte: ölçek dahil, kök uzayında (kök burada orijinde, dönüşsüz)
    model.root.computeWorldMatrix(true);
    const { min, max } = model.root.getHierarchyBoundingVectors(true);
    if (sea) {
      // gemi isabet "punch"ı yalnız yatayda ölçekler (kök x/z ≠ y): ilk isabette ağlar NONUNIFORMSCALING alıp shader
      // oyunda yeniden derleniyordu (telefonda ilk gunboat isabetinde 3 PBR derlemesi, ~200 ms). %2,5'lik kısa
      // sıçramada normal hatası görünmez; GLB'de kendi ölçeği zaten düzgün olmayan ağlar olduğu gibi kalır.
      for (const m of meshes) {
        m.computeWorldMatrix(true);
        if (!m.nonUniformScaling) m.ignoreNonUniformScaling = true;
      }
    }
    let len = max.z - min.z;
    let width = max.x - min.x;
    let cx = (max.x + min.x) * 0.5;
    let cz = (max.z + min.z) * 0.5;
    let top = max.y;
    if (!Number.isFinite(len) || !Number.isFinite(width) || len < 0.5 || width < 0.2) {
      len = def.radius * 2.5 * baseScale;
      width = len * 0.35;
      cx = 0;
      cz = 0;
      top = 1;
    }
    // gemi GLB'sindeki su hattı köpüğü sınır kutusunu yanlara genişletiyor (korvet 6.6 → 9.5): dümen suyu ve duman gövde enine göre
    if (sea) {
      const beam = glbHullBeam(model.root, kind);
      if (beam) {
        width = beam[1] - beam[0];
        cx = (beam[0] + beam[1]) * 0.5;
      }
    }
    const deckY = sea ? Math.max(0.3, Math.min(3, top * 0.45)) : 0;
    const shadow = (sea ? null : makeSilhouetteShadow(this.scene, `e_${kind}`, model.root, def.layer === 'air' ? AIR_SHADOW_ALPHA : undefined)) ?? this.makeBlob(Math.max(1.8, def.radius * (sea ? 1.8 : 2.8)));
    if (!boss) outlineEnemyMeshes(meshes, def.layer === 'ground');
    if (def.layer === 'ground') brightenGroundHulls(meshes);
    const bossCore = boss ? this.setupBossCore(meshes, kind, baseScale, def.weapons) : undefined;
    // parçalı boss: taret düğümleri parçalara eşlenir (kök hâlâ orijinde, dönüşsüz); eşleşmeyen parça yalnız patlama + duman alır
    const partY = sea ? deckY / baseScale : def.layer === 'ground' ? (def.radius * 0.4) / baseScale : 0.2;
    // ikiye bölünmüş parçanın tek GLB düğümü (sub_boss parca_tubes -> tubes_l/tubes_r) gizlenir; iki taraf prosedürel modül alır
    const partIds = def.parts?.map((p) => p.id) ?? [];
    const partNodes = (model.partNodes ?? []).filter((n) => {
      if (!isSplitPartNode(n.name, partIds)) return true;
      n.setEnabled(false);
      return false;
    });
    const partDrivers = partNodes.length ? [...model.turrets, ...partNodes] : model.turrets;
    const parts = def.parts && def.parts.length > 0 ? buildPartViews(def.parts, model.root, partDrivers, baseScale, partY) : undefined;
    if (parts) decoratePartViews(this.scene, model.root, parts, baseScale, kind);
    const coreRing =
      parts && def.core
        ? buildBossCoreRing(
            this.scene,
            model.root,
            new Vector3(def.core.at[0] / baseScale, partY, def.core.at[1] / baseScale),
            def.core.radius,
            baseScale,
            kind,
          )
        : undefined;
    if (sea) {
      // parça halkası, kopma kütüğü ve çekirdek halkası yukarıdaki korumadan sonra eklenir: punch'ta onlar da varyant açmasın
      // (telefonda boss parçası ilk koptuğunda kütük için ~60 ms derleme)
      for (const m of model.root.getChildMeshes(false)) {
        if (m.ignoreNonUniformScaling) continue;
        m.computeWorldMatrix(true);
        if (!m.nonUniformScaling) m.ignoreNonUniformScaling = true;
      }
    }
    const turretTips = this.computeTurretTips(model.root, model.turrets);
    const weaponTips = this.mapWeaponTips(def, turretTips, parts);
    const partTips = parts ? parts.map((pv) => turretTips.find((t) => pv.nodes.includes(t.node)) ?? null) : [];
    const view: EnemyView = {
      model, shadow, meshes, kind, radius: def.radius, sea, ground: def.layer === 'ground', boss, baseScale, len, width, cx, cz, deckY, yaw: 0,
      bossCore, pulse: 0, enraged: false, rageFlash: 0, parts, coreMix: 0, coreBurst: false, coreRing: coreRing?.mesh, coreRingMat: coreRing?.mat,
      turretTips, weaponTips, partTips,
      seat: { x: 0, y: 0, z: 0, slopeX: 0, slopeZ: 0 }, slopeX: 0, slopeZ: 0,
      seatOn: def.layer === 'ground' ? seatBase(meshes.filter((m) => m.isVisible), true) : null,
      x: 0, y: 0, z: 0, vx: 0, vz: 0, punchT: 0, flashState: 0, flashAt: -10, smoke: null, fire: null,
      along: (Math.random() - 0.5) * 0.4, side: (Math.random() - 0.5) * 0.25,
    };
    if (PERF_ON) perf.section('sync.clone', performance.now() - tClone);
    return view;
  }

  /** Her taret düğümü için dönme ekseni ve yerel +Z namlu ucunu çıkarır (kök orijinde, dönüşsüz). */
  private computeTurretTips(root: TransformNode, turrets: readonly TransformNode[]): TurretTip[] {
    if (turrets.length === 0) return [];
    root.computeWorldMatrix(true);
    const ro = root.getAbsolutePosition();
    const invT = new Matrix();
    const locM = new Matrix();
    const out: TurretTip[] = [];
    for (const t of turrets) {
      this.refreshWorld(t);
      const ta = t.getAbsolutePosition();
      t.getWorldMatrix().invertToRef(invT);
      let maxZ = -Infinity;
      const children = t.getChildMeshes();
      const scan = (withTipY: boolean): { tipY: number } => {
        let sumY = 0;
        let cnt = 0;
        for (const me of children) {
          const pos = me.getVerticesData(VertexBuffer.PositionKind);
          if (!pos) continue;
          me.computeWorldMatrix(true);
          me.getWorldMatrix().multiplyToRef(invT, locM);
          const m = locM.m;
          for (let i = 0; i < pos.length; i += 3) {
            const x = pos[i]!;
            const y = pos[i + 1]!;
            const z = pos[i + 2]!;
            const lz = x * m[2]! + y * m[6]! + z * m[10]! + m[14]!;
            if (!withTipY) {
              if (lz > maxZ) maxZ = lz;
            } else if (lz >= maxZ - 0.18) {
              const ly = x * m[1]! + y * m[5]! + z * m[9]! + m[13]!;
              sumY += ly;
              cnt++;
            }
          }
        }
        return { tipY: cnt > 0 ? sumY / cnt : 0.3 };
      };
      scan(false);
      const tipLocal = maxZ > -Infinity ? new Vector3(0, scan(true).tipY, maxZ) : new Vector3(0, 0.3, 1);
      out.push({ node: t, tipLocal, px: ta.x - ro.x, pz: ta.z - ro.z });
    }
    return out;
  }

  /** Silah tanımlarını (veya `fire` düşmanlarında tek tareti) karşılık gelen taret ucuna bağlar. */
  private mapWeaponTips(def: EnemyDef, tips: readonly TurretTip[], parts?: readonly PartView[]): (TurretTip | null)[] {
    if (tips.length === 0) return [];
    if (!def.weapons) return def.fire ? [tips[0]!] : [];
    const maxMatch = Math.max(2.2, def.radius * 0.55);
    return def.weapons.map((w) => {
      // çok namlulu silah: uç, ateş eden parçaya göre partTips'ten seçilir
      if (w.parts) return null;
      if (w.pattern === 'ring' || w.pattern === 'spiral' || w.pattern === 'beam' || w.pattern === 'blast' || w.pattern === 'mine' || w.pattern === 'flank') {
        return null;
      }
      if (w.part && parts) {
        const pv = parts.find((p) => p.id === w.part);
        if (pv) {
          const hit = tips.find((t) => pv.nodes.includes(t.node));
          if (hit) return hit;
        }
      }
      let best: TurretTip | null = null;
      let bd = maxMatch;
      for (const t of tips) {
        const d = Math.hypot(t.px - w.at[0], t.pz - w.at[1]);
        if (d < bd) {
          bd = d;
          best = t;
        }
      }
      return best;
    });
  }

  /** Görüntünün malzemelerini önceden derler: ilk göründüğü karede gölgelendirici derleme takılması olmasın. */
  private compileView(v: EnemyView): void {
    // Havuz kopyasının dünya matrisi hiç hesaplanmamış olabilir: mesh.nonUniformScaling (NONUNIFORMSCALING tanımı)
    // computeWorldMatrix'te güncellenir. Hesaplanmadan derlenen varyant, model ilk göründüğünde tutmuyor ve shader
    // oyunda yeniden derleniyordu (telefonda gunboat ilk görünüşünde 3 PBR derlemesi, ~140 ms).
    v.model.root.computeWorldMatrix(true);
    // İsabet flaşı (renderOverlay) ve kontur (renderOutline; mid'de yalnız Bozkır) OutlineRenderer'ın kendi shader'ıyla
    // çizilir: mid'de konturlar kapalıyken ilk isabette, Bozkır'da ilk düşmanda oyun içinde derleniyordu. Kontur açık
    // olmasa da ısıtılır (flaş aynı programı kullanır); derlenmiş varyantta çağrı yalnız önbellek bakışıdır.
    const outline = this.scene.getOutlineRenderer();
    // v.meshes yalnız GLB ağları; parça halkası, kopma kütüğü (gizli) ve prosedürel modüller sonradan eklenir: hepsi derlensin
    for (const m of v.model.root.getChildMeshes(false)) {
      m.computeWorldMatrix(true);
      const mat = m.material;
      if (mat) {
        for (const sm of m.subMeshes ?? []) outline.isReady(sm, false);
        this.warmCompiling++;
        void mat
          .forceCompilationAsync(m)
          .catch(() => undefined)
          .finally(() => this.warmCompiling--);
      }
    }
  }

  /** ilk çizim karesi GPU'da bitti mi (sürücü derlemesi ana iş parçacığını bekletmez, perde erken açılırsa takılma oyuna sarkar) */
  private warmDrawn(): boolean {
    if (!this.warmFence) return true;
    const gl = this.engine._gl as WebGL2RenderingContext;
    if (gl.getSyncParameter(this.warmFence, gl.SYNC_STATUS) !== gl.SIGNALED) return false;
    gl.deleteSync(this.warmFence);
    this.warmFence = null;
    return true;
  }

  /**
   * Görev perdesi altında (warmBudgetMs > 0) haritanın efekt, düşman ve boss çizimlerini bir kareliğine açar; çağıran
   * sahneyi çizip kapatır. Haritada kullanılmayan (tehlike alanı, onarım bölgesi, hedef işareti) açılmaz.
   */
  private openWarmDraw(): WarmDraw | null {
    const w = this.warmWorld;
    if (!this.warmDue || !w || this.warmBudgetMs <= 0 || this.warmQ.length > this.warmExtra || this.warmCompiling || !this.terrain.ready) return null;
    const warm = new WarmDraw(this.playerPos.clone());
    const src = JSON.stringify(w.map);
    const defs = ENEMIES.filter((d) => src.includes(`"${d.id}"`));
    for (const d of defs) {
      const v = this.warmHeld.find((h) => h.kind === d.id) ?? this.pools.get(d.id)?.[0];
      if (!v) continue;
      for (const m of v.model.root.getChildMeshes(false)) m.renderOverlay = true;
      warm.open(v.model.root);
      warm.show(v.shadow);
      warm.after(() => {
        for (const m of v.model.root.getChildMeshes(false)) m.renderOverlay = false;
      });
    }
    this.consumableFx.warm(warm);
    this.terrain.warm(warm);
    if (w.missionTargets.size) {
      const mk = this.buildMarker(1);
      warm.open(mk);
      warm.after(() => mk.dispose());
    }
    if (w.map.zones?.length) {
      const z = this.makeZone({ id: -1 } as Zone);
      warm.open(z.root);
      warm.after(() => z.root.dispose(false, true));
    }
    this.ensureMarkFx();
    const slot = this.pickupFree[0];
    if (slot) {
      const mats = this.pickupMats.weapon;
      slot.badge.material = mats.badge;
      slot.ring.material = mats.ring;
      slot.glow.material = mats.glow;
    }
    // geri kalan açık ağlar: gizli havuzlar (halka, namlu ışığı, mermi, Öz, güçlendirme, boss ve lazer/radar işareti) ve ekran
    // dışındakiler (yan zemin, canlı dekor); havuzdan (adı yalnız sayıyla ayrılanlardan) birer örnek yeter
    const seen = new Set<string>();
    const first = (name: string): boolean => {
      const n = seen.size;
      return seen.add(name.replace(/\d+/g, '')).size > n;
    };
    for (const m of this.scene.meshes) {
      // düşman gölgeleri yukarıda tür başına bir kez açıldı
      if (!m.isEnabled() || m.layerMask === BAKE_LAYER || m.name.startsWith('shadow_')) continue;
      if (first(m.name)) warm.show(m);
    }
    for (const p of this.scene.particleSystems) if (first(p.name)) warm.emit(p);
    if (!warm.ready() && ++this.warmTries < WARM_TRIES) {
      warm.close();
      return null;
    }
    this.warmDue = false;
    this.warmWorld = null;
    return warm;
  }

  private release(v: EnemyView): void {
    this.dropTrails(v);
    v.model.root.setEnabled(false);
    v.model.root.rotation.set(0, 0, 0);
    v.model.root.scaling.setAll(v.baseScale);
    for (const t of v.model.turrets) t.rotation.y = 0;
    if (v.model.afterburner) v.model.afterburner.scaling.z = 1;
    v.shadow.isVisible = false;
    v.punchT = 0;
    v.flashState = 0;
    v.pulse = 0;
    v.rageFlash = 0;
    v.enraged = false;
    this.resetParts(v);
    v.marker?.setEnabled(false);
    for (const m of v.meshes) m.renderOverlay = false;
    let pool = this.pools.get(v.kind);
    if (!pool) this.pools.set(v.kind, (pool = []));
    pool.push(v);
  }

  // ------------------------------------------------------------ M2: bölgeler, bomba

  private syncZones(zones: readonly Zone[]): void {
    const seen = new Set<number>();
    for (const z of zones) {
      seen.add(z.id);
      let v = this.zoneViews.get(z.id);
      if (!v) {
        v = this.makeZone(z);
        this.zoneViews.set(z.id, v);
      }
      // İşaret düz bir disk, zemin ise eğimli: yalnız merkez yüksekliğine oturunca yamaçta yarısı toprağa gömülüyordu.
      // Çember boyunca en yüksek zemin noktasının hemen üstüne konur (her kare 13 örnek; bölge sayısı 1-2).
      let top = Math.max(z.y, coastHeight(z.x, z.z));
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        top = Math.max(top, coastHeight(z.x + Math.cos(a) * ZONE_RADIUS, z.z + Math.sin(a) * ZONE_RADIUS));
      }
      // Dekorun (kaya, ev, ağaç; en yükseği ~5) üstünde çizilsin: işaret ZONE_LIFT yukarı kaldırılır ve kamera merkezli ölçeklenir,
      // böylece ekranda zemindeki çemberle aynı yere düşer ama derinlikte dekorun önünde, uçağın (ALT_HIGH) altında kalır.
      const gy = top + 0.15;
      const cam = this.camera.position;
      const s = (cam.y - gy - ZONE_LIFT) / (cam.y - gy);
      v.root.position.set(cam.x + (z.x - cam.x) * s, cam.y + (gy - cam.y) * s, cam.z + (z.z - cam.z) * s);
      v.root.scaling.setAll(s);
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 5);
      v.root.setEnabled(true);
      v.fill.scaling.setAll(1);
      v.fillMat.alpha = z.active ? 0.3 + pulse * 0.25 : 0.12;
      v.mat.emissiveColor = z.active ? new Color3(0.6, 1, 0.7) : new Color3(0.35, 1, 0.5);
    }
    for (const [id, v] of this.zoneViews) {
      if (!seen.has(id)) {
        v.root.dispose(false, true);
        this.zoneViews.delete(id);
      }
    }
  }

  private makeZone(z: Zone): ZoneView {
    const s = this.scene;
    const col = new Color3(0.35, 1, 0.5);
    const root = new TransformNode(`zone_${z.id}`, s);
    const mat = new StandardMaterial(`zoneMat_${z.id}`, s);
    mat.emissiveColor = col;
    mat.diffuseColor = Color3.Black();
    mat.disableLighting = true;
    mat.alpha = 0.9;
    mat.zOffset = -6;
    const ring = MeshBuilder.CreateTorus('zoneRing', { diameter: ZONE_RADIUS * 2, thickness: 0.18, tessellation: 48 }, s);
    ring.material = mat;
    ring.parent = root;
    const fillMat = new StandardMaterial(`zoneFill_${z.id}`, s);
    fillMat.emissiveColor = col;
    fillMat.diffuseColor = Color3.Black();
    fillMat.disableLighting = true;
    fillMat.alpha = 0.2;
    fillMat.zOffset = -6;
    fillMat.backFaceCulling = false;
    const fill = MeshBuilder.CreateDisc('zoneFill', { radius: ZONE_RADIUS * 0.96, tessellation: 40 }, s);
    fill.rotation.x = Math.PI / 2;
    fill.material = fillMat;
    fill.parent = root;
    // pist işareti: beyaz artı
    for (const [w, d] of [[2.2, 0.5], [0.5, 2.2]] as const) {
      const b = MeshBuilder.CreateBox('cross', { width: w, height: 0.05, depth: d }, s);
      b.material = mat;
      b.parent = root;
      b.position.y = 0.05;
    }
    for (const m of root.getChildMeshes()) m.isPickable = false;
    return { root, ring, fill, mat, fillMat };
  }

  private syncBombs(list: readonly Bomb[]): void {
    const seen = new Set<number>();
    for (const b of list) {
      seen.add(b.id);
      let m = this.bombViews.get(b.id);
      if (!m) {
        m = this.bombPool.pop() ?? this.makeBombMesh();
        m.setEnabled(true);
        this.bombViews.set(b.id, m);
      }
      const gy = Math.max(0, coastHeight(b.x, b.z));
      // halı bombası: bırakıldığı yerden hedefe hafif yay çizerek iner
      const k = Math.min(1, b.t / BOMB_FALL);
      m.position.set(b.x0 + (b.x - b.x0) * k, b.y0 + (gy - b.y0) * k * k + Math.sin(k * Math.PI) * 0.6, b.z0 + (b.z - b.z0) * k);
      m.rotation.x = 0.4 + k * 1.1;
    }
    for (const [id, m] of this.bombViews) {
      if (!seen.has(id)) {
        m.setEnabled(false);
        this.bombPool.push(m);
        this.bombViews.delete(id);
      }
    }
  }

  private makeBombMesh(): Mesh {
    const m = MeshBuilder.CreateCapsule('bomb', { height: 0.9, radius: 0.16 }, this.scene);
    m.rotation.x = Math.PI / 2;
    const mat = new StandardMaterial('bombMat', this.scene);
    mat.diffuseColor = new Color3(0.2, 0.22, 0.2);
    mat.emissiveColor = new Color3(0.25, 0.15, 0.05);
    m.material = mat;
    m.isPickable = false;
    // altın sarısı kontur (roketlerin yeşilinden ayrışır); kalınlık updateShotOutline ile ekranda sabit piksel
    m.outlineColor = BOMB_OUTLINE_COLOR;
    m.outlineWidth = this.shotOutlineW;
    m.renderOutline = true;
    return m;
  }

  /**
   * Oyuncu roket ve bomba konturu ekranda SHOT_OUTLINE_PX (CSS pikseli) kalınlıkta kalsın: oyuncu derinliğinde
   * 1 dünya biriminin ekrandaki boyu ölçülür, kalınlık buna bölünür (kamera/çözünürlük ölçeği değişse de sabit).
   */
  private updateShotOutline(): void {
    const w = this.canvasW || (this.canvasW = this.canvas.clientWidth);
    const h = this.canvasH || (this.canvasH = this.canvas.clientHeight);
    if (w === this.lastOutlineW && h === this.lastOutlineH && this.camera.fov === this.lastOutlineFov && this.camMode === this.lastOutlineMode && this.blend >= 1) return;
    const p = this.playerPos;
    const a = this.project(p.x, p.y, p.z);
    const b = this.project(p.x + 1, p.y, p.z);
    const pxPerUnit = Math.hypot(b.x - a.x, b.y - a.y);
    if (!(pxPerUnit > 1)) return;
    this.lastOutlineW = w;
    this.lastOutlineH = h;
    this.lastOutlineFov = this.camera.fov;
    this.lastOutlineMode = this.camMode;
    // karanlık tema (temaya özel kontur rengi): düşman konturu ekranda 1 piksel ince (en az 1 piksel)
    setEnemyOutlineWidth(this.sky.enemyOutline ? Math.max(ENEMY_OUTLINE_WIDTH * pxPerUnit - 1, 1) / pxPerUnit : ENEMY_OUTLINE_WIDTH);
    const ow = SHOT_OUTLINE_PX / pxPerUnit;
    if (Math.abs(ow - this.shotOutlineW) < this.shotOutlineW * 0.02) return;
    this.shotOutlineW = ow;
    this.fx.playerBullets.setOutlineWidth(ow);
    this.fx.enemyBullets.setOutlineWidth(ow);
    for (const m of this.bombViews.values()) m.outlineWidth = ow;
    for (const m of this.bombPool) m.outlineWidth = ow;
  }

  /** Teleferik halatı: haritaya sabit, ekranı bir uçtan öbürüne çapraz geçen çelik halat (z = c.z + c.k * x). */
  private placeRope(c: NonNullable<Enemy['cable']>, y: number): void {
    if (this.ropes.has(c.z)) return;
    const m = MeshBuilder.CreateCylinder('cableRope', { height: ROPE_LEN, diameter: ROPE_D, tessellation: 6 }, this.scene);
    let mat = this.scene.getMaterialByName('cableRopeMat') as StandardMaterial | null;
    if (!mat) {
      mat = new StandardMaterial('cableRopeMat', this.scene);
      mat.diffuseColor = new Color3(0.13, 0.14, 0.16);
      mat.specularColor = new Color3(0.2, 0.2, 0.2);
    }
    m.material = mat;
    // silindir y boyunca: önce yere yatır, sonra halat yönüne çevir
    m.rotation.set(Math.PI / 2, Math.atan2(1, c.k), 0);
    m.position.set(0, y, c.z);
    m.isPickable = false;
    m.layerMask = NORMAL_MASK;
    m.freezeWorldMatrix();
    this.ropes.set(c.z, m);
  }

  /** Kara düşmanını ayak izinin altındaki yamaca oturtur: yükseklik ve yatış zemin düzleminden. */
  private seatGround(v: EnemyView, r: TransformNode, yaw: number, fresh: boolean): void {
    const g = v.seat;
    const { x, z } = r.position;
    if (fresh || Math.abs(x - g.x) + Math.abs(z - g.z) > SEAT_STEP) seatOnGround(x, z, yaw, v.seatOn!, 1, g);
    const k = fresh ? 1 : 0.15;
    v.slopeX += (g.slopeX - v.slopeX) * k;
    v.slopeZ += (g.slopeZ - v.slopeZ) * k;
    const [pitch, roll] = seatTilt(v.slopeX, v.slopeZ, yaw);
    // eğim hedefe henüz varmadıysa yükseklik görünen yatışa göre ölçülür
    const lag = Math.abs(g.slopeX - v.slopeX) + Math.abs(g.slopeZ - v.slopeZ) > 0.01;
    r.position.y = lag ? seatHeight(x, z, yaw, v.seatOn!, v.slopeX, v.slopeZ) : g.y + g.slopeX * (x - g.x) + g.slopeZ * (z - g.z);
    r.rotation.set(pitch, yaw, roll);
  }

  /** lift > 0: kara birimi (tank, bina, radar); gövde yüksekliği kadar güneş yönünde kayan yer gölgesi (gemide gölge yok) */
  private placeShadow(shadow: Mesh, x: number, y: number, z: number, air: boolean, mul = 1, yaw = 0, lift = 0): void {
    if (!air && !(lift > 0 && shadow.name.startsWith('shadow_'))) {
      shadow.isVisible = false;
      return;
    }
    shadow.isVisible = true;
    // güneş yönünde yere düşen gölge: irtifa arttıkça uçaktan uzaklaşır
    const t = (air ? y : lift) / -SUN_DIR.y;
    const gx = x + SUN_DIR.x * t;
    const gz = z + SUN_DIR.z * t;
    const gy = Math.max(0.02, coastHeight(gx, gz) + 0.05);
    let up = 0;
    if (air) {
      // gölge düz bir levha: kapladığı alandaki tümsek ve ağaç tepeleri kesmesin diye en yüksek noktanın üstüne serilir
      const b = shadow.getBoundingInfo().boundingBox.maximum;
      const rx = b.x * 0.8;
      const rz = b.z * 0.8;
      const top = Math.max(gy, coastHeight(gx - rx, gz), coastHeight(gx + rx, gz), coastHeight(gx, gz - rz), coastHeight(gx, gz + rz)) + AIR_SHADOW_LIFT;
      up = Math.max(0, Math.min(top, y - 1) - gy);
    }
    shadow.position.set(gx, gy, gz);
    const sil = shadow.name.startsWith('shadow_');
    // siluet gölge gerçek boyutta kalır (hafif küçülür); leke gölge irtifayla belirgin küçülür
    const k = (sil ? Math.max(0.85, 1 - (y - gy) * 0.015) : Math.max(0.55, 1 - (y - gy) * 0.045)) * mul;
    shadow.scaling.set(k, k, k);
    if (sil) shadow.rotation.y = yaw;
    // kameraya doğru yükselir: ekrandaki yeri ve boyu değişmez
    if (air) liftToCamera(shadow, this.camera.position, up);
  }

  private frame(dt: number): void {
    this.time += dt;
    infection.update(this.time);
    let tf = PERF_ON ? performance.now() : 0;
    // zemin sakin ışıkla pişer: şimşek anındaki parlak ışık parça dokusuna kalıcı işleniyordu (LDR, fırtına haritaları)
    const sunI = this.sunLight.intensity;
    const hemiI = this.hemiLight.intensity;
    if (this.bolt >= 0) {
      this.sunLight.intensity = this.sky.sunIntensity;
      this.hemiLight.intensity = this.sky.hemiIntensity;
    }
    this.terrain.update(this.anchorZ, this.camMode !== 'game');
    this.sunLight.intensity = sunI;
    this.hemiLight.intensity = hemiI;
    if (PERF_ON) tf = perfLap('frame.terrain', tf);
    this.water.setWide(this.camMode === 'menu');
    // menüden oyuna geçerken kamera hâlâ eğik: uzatma geçiş bitene kadar kalır
    this.terrain.setWide(this.camMode === 'menu' || (this.camMode === 'game' && this.blend < 1));
    this.water.update(this.anchorZ, this.time, this.camera.position, FOG, 0, this.terrain.swapping);
    if (PERF_ON) tf = perfLap('frame.water', tf);
    this.clouds.update(this.anchorZ, devFlags.clouds * this.sky.cloudDensity, dt, this.occ, this.occN);
    if (PERF_ON) tf = perfLap('frame.clouds', tf);
    this.haze.update(this.camMode === 'game' ? this.hazeK : 0, this.anchorZ + VIEW_CENTER_DZ, this.time, FOG);
    this.war.sync(this.anchorZ, this.time, this.camera.getViewMatrix().m);
    if (PERF_ON) tf = perfLap('frame.war', tf);
    this.backdrop.sync(this.anchorZ, this.time, this.camera.getViewMatrix().m);
    if (PERF_ON) tf = perfLap('frame.backdrop', tf);
    this.updateWeather(dt);
    this.updateHurt(dt);
    this.updateMarks(dt);
    if (PERF_ON) tf = performance.now();
    this.fx.update(dt);
    if (PERF_ON) perfLap('frame.fx', tf);
    this.updateShotOutline();
    this.oz.update(dt, this.playerPos);

    if (this.player) {
      const r = this.player.root;
      r.position.copyFrom(this.playerPos);
      const sc = this.camMode === 'game' ? PLAYER_VISUAL_SCALE : 1;
      r.scaling.setAll(r.scaling.x + (sc - r.scaling.x) * Math.min(1, dt * 3));
      const bank = Math.max(-0.75, Math.min(0.75, -this.playerVx * 0.07));
      if (this.rollTimer > 0) {
        const progress = 1 - Math.max(0, Math.min(1, this.rollTimer / BARREL_ROLL_DURATION));
        const rollAngle = ease(progress) * Math.PI * 2 * this.rollDir;
        r.position.y += 1.2 * Math.sin(Math.PI * progress);
        r.rotation.z = rollAngle + bank * (1 - Math.sin(Math.PI * progress));
        this.wasRolling = true;
      } else {
        if (this.wasRolling) {
          while (r.rotation.z > Math.PI) r.rotation.z -= Math.PI * 2;
          while (r.rotation.z < -Math.PI) r.rotation.z += Math.PI * 2;
          this.wasRolling = false;
        }
        r.rotation.z += (bank - r.rotation.z) * Math.min(1, dt * 10);
      }
      const pitch = Math.max(-0.25, Math.min(0.25, -this.playerDz * 0.03));
      r.rotation.x += (pitch - r.rotation.x) * Math.min(1, dt * 8);
      // pervane: gerçek hızında kanatlar seçilmez; bulanık disk hız hissini verir, kanat adımı sınırlı
      // (büyük adımda göz pervaneyi geriye dönüyor sanır). İkiz motorda 'spin' -1 ters yön.
      const propStep = Math.min(dt * PROP_RATE, PROP_MAX_STEP);
      for (const pr of this.player.props) {
        const step = propStep * ((pr.metadata?.spin as number | undefined) ?? 1);
        if (pr.metadata?.axis === 'x') pr.rotation.x += step;
        else pr.rotation.z += step;
      }
      this.placeShadow(this.playerShadow, this.playerPos.x, this.playerPos.y, this.playerPos.z, true, r.scaling.x);
      this.updateWings(dt);
      this.updateSonic(dt);

      // namlu ışığı: mermi çıkış noktası (off, -0.3, hardpointZ) uçak kök dönüşüyle (yatış/yunuslama) döner.
      // Kök ölçeği (oyunda 1.35) dünya ofsetini büyütmesin diye yerel koordinat ölçeğe bölünür.
      const rm = r.computeWorldMatrix(true);
      const inv = 1 / Math.max(0.01, r.scaling.x);
      const game = this.camMode === 'game' && this.playerAlive;
      for (const f of this.flashes) {
        f.t += dt;
        const on = game && f.t < 0.045;
        f.mesh.isVisible = on;
        if (on) {
          this.flashV.set(f.off * inv, -0.3 * inv, this.hardpointZ * inv);
          Vector3.TransformCoordinatesToRef(this.flashV, rm, f.mesh.position);
        }
      }
    }
    for (let i = this.sinking.length - 1; i >= 0; i--) {
      const s = this.sinking[i]!;
      const v = s.view;
      if (s.mode) {
        if (this.updateWreck(s, dt)) this.sinking.splice(i, 1);
        continue;
      }
      s.t += dt;
      const f = Math.min(1, s.t / s.dur);
      const r = v.model.root;
      // pruva/kıç kalkar, yan yatar, yavaşça gömülür (süre gemi boyutuyla artar)
      const tilt = Math.sin(Math.min(1, f * 1.4) * Math.PI * 0.5);
      r.rotation.x = s.baseRx + s.pitchSign * s.pitchMax * tilt;
      r.rotation.z = s.baseRz + s.rollSign * s.rollMax * tilt;
      r.position.y = s.y0 - s.drop * Math.pow(f, 1.6);
      r.position.z += SCROLL_SPEED * 0.1 * dt;
      v.shadow.isVisible = false;
      v.x = r.position.x;
      v.z = r.position.z;
      const sp = this.tmpP;
      // duman sütunu (kalın, kara) ve ilk evrede yangın
      if (!v.smoke) v.smoke = this.fx.acquireTrail(false);
      // kök-yerel ofsetler (merkez, gövde boyunca duman/yangın noktası) pruva açısıyla dünyaya çevrilir
      const cwx = this.shipOffX(v, v.cx, v.cz);
      const cwz = this.shipOffZ(v, v.cx, v.cz);
      if (v.smoke) {
        sp.set(r.position.x + this.shipOffX(v, v.cx, v.cz + v.along * v.len), r.position.y + v.deckY * (1 - f) + 0.3, r.position.z + this.shipOffZ(v, v.cx, v.cz + v.along * v.len));
        this.fx.setTrail(v.smoke, sp, 24 * (1 - 0.5 * f), 0.7 + v.radius * 0.2, 'black');
      }
      if (f < 0.7) {
        if (!v.fire) v.fire = this.fx.acquireTrail(true);
        if (v.fire) {
          sp.set(r.position.x + this.shipOffX(v, v.cx, v.cz - v.along * v.len), r.position.y + v.deckY * (1 - f) + 0.2, r.position.z + this.shipOffZ(v, v.cx, v.cz - v.along * v.len));
          this.fx.setTrail(v.fire, sp, 14 * (1 - f / 0.7), 0.5 + v.radius * 0.12);
        }
      } else if (v.fire) {
        this.fx.releaseTrail(v.fire);
        v.fire = null;
      }
      if (s.boss && s.t < s.chain) {
        const want = BOSS_SHAKE[s.boss];
        if (this.shake < want) this.addShake(want - this.shake);
      }
      // köpüklü halka
      s.foamT += dt;
      if (s.foamT >= 0.55 && f < 0.85) {
        s.foamT = 0;
        this.fx.ring(sp.set(r.position.x + cwx, 0.1, r.position.z + cwz), v.radius * (1.2 + f), FOAM, 0.8);
      }
      if (s.t >= s.dur) {
        s.done = true;
        this.fx.ring(sp.set(r.position.x + cwx, 0.1, r.position.z + cwz), v.radius * 2.6, FOAM, 1);
        this.fx.splash(sp, v.radius * 0.7);
        r.rotation.set(0, 0, 0);
        this.release(v);
        this.sinking.splice(i, 1);
      }
    }
    this.updateDetachedParts(dt);
    this.updateWakes();
    this.updateCamera(dt);
  }

  /** Dümen suyu: ekrandaki canlı deniz gemileri + batanlar (len/width/hız batış ilerledikçe 0'a iner). */
  private updateWakes(): void {
    const list = this.wakeList;
    list.length = 0;
    for (const v of this.views.values()) {
      if (!v.sea) continue;
      if (list.length >= MAX_WAKES) break;
      const w = this.wakePool[list.length]!;
      w.x = v.x + this.shipOffX(v, v.cx, v.cz);
      w.z = v.z + this.shipOffZ(v, v.cx, v.cz);
      w.len = v.len;
      w.width = v.width;
      w.speed = Math.hypot(v.vx, v.vz);
      w.fx = Math.sin(v.yaw);
      w.fz = Math.cos(v.yaw);
      list.push(w);
    }
    for (const s of this.sinking) {
      if (list.length >= MAX_WAKES) break;
      if (s.mode) continue;
      const v = s.view;
      const k = 1 - Math.min(1, s.t / s.dur);
      const w = this.wakePool[list.length]!;
      w.x = v.x + this.shipOffX(v, v.cx, v.cz);
      w.z = v.z + this.shipOffZ(v, v.cx, v.cz);
      w.len = v.len * k;
      w.width = v.width * k;
      w.speed = Math.hypot(v.vx, v.vz) * k;
      w.fx = Math.sin(v.yaw);
      w.fz = Math.cos(v.yaw);
      list.push(w);
    }
    this.water.setWakes(list);
  }

  /** Dünya koordinatını sahne (CSS piksel) koordinatına çevirir. */
  project(x: number, y: number, z: number): { x: number; y: number } {
    const w = this.canvasW || (this.canvasW = this.canvas.clientWidth);
    const h = this.canvasH || (this.canvasH = this.canvas.clientHeight);
    this.projIn.set(x, y, z);
    this.camera.viewport.toGlobalToRef(w, h, this.projVp);
    Vector3.ProjectToRef(this.projIn, Matrix.IdentityReadOnly, this.scene.getTransformMatrix(), this.projVp, this.projOut);
    return { x: this.projOut.x, y: this.projOut.y };
  }

  /** Düşman görüntülerini (ve batan gemileri) havuza geri koyar; mermileri ve dropları gizler. */
  clearEnemies(): void {
    for (const v of this.views.values()) this.release(v);
    this.views.clear();
    for (const m of this.ropes.values()) m.dispose();
    this.ropes.clear();
    for (const s of this.sinking) {
      s.done = true;
      s.view.model.root.rotation.set(0, 0, 0);
      this.release(s.view);
    }
    this.sinking = [];
    this.clearDetachedParts();
    this.consumableFx.clear();
    this.syncZones([]);
    this.syncBombs([]);
    for (const s of this.pickupViews.values()) this.releasePickup(s);
    this.pickupViews.clear();
    this.oz.clear();
    this.fx.playerBullets.sync([]);
    this.fx.enemyBullets.sync([]);
  }

  /** Drop malzemeleri (tür başına rozet / halka / ışıma) ve ilk havuz öğeleri; sonrası kare başına yaratım yok. */
  private initPickups(): void {
    const s = this.scene;
    const mats = {} as typeof this.pickupMats;
    for (const kind of ['weapon', 'overdrive', 'heal', 'shield', 'power', 'pierce', 'magnet'] as PickupKind[]) {
      const [r, g, b] = PICKUP_STYLE[kind].rgb;
      const mk = (name: string, tex: Texture, color: Color3, add: boolean): StandardMaterial => {
        const m = new StandardMaterial(`pk_${name}_${kind}`, s);
        m.diffuseTexture = tex;
        m.useAlphaFromDiffuseTexture = true;
        // ALPHATEST (varsayılan 0.4 eşiği) kapalı, saf saydam karışım + derinlik yazımı kapalı:
        // mobil düşük hassasiyetli derinlik tamponunda rozet/halka/ışıma birbirini kesmesin ya da kenarları kırpılmasın
        m.transparencyMode = Material.MATERIAL_ALPHABLEND;
        m.disableDepthWrite = true;
        m.diffuseColor = Color3.Black();
        m.specularColor = Color3.Black();
        m.emissiveColor = color;
        m.disableLighting = true;
        m.backFaceCulling = false;
        m.fogEnabled = false;
        if (add) m.alphaMode = Constants.ALPHA_ADD;
        return m;
      };
      mats[kind] = {
        badge: mk('badge', this.tx.pickupBadge[kind], Color3.White(), false),
        ring: mk('ring', this.tx.pickupRing, Color3.Lerp(new Color3(r, g, b), Color3.White(), 0.2), false),
        glow: mk('glow', this.tx.pickupGlow, new Color3(r, g, b).scale(0.6), true),
      };
    }
    this.pickupMats = mats;
    for (let i = 0; i < PICKUP_POOL; i++) this.pickupFree.push(this.makePickupSlot());
  }

  private makePickupSlot(): PickupSlot {
    const s = this.scene;
    // rozet dokusu 512x512: rozet merkezi üstten 150 px; düzlem merkezine göre yukarıda, pivotu rozet merkezine al
    const badge = MeshBuilder.CreatePlane('pkBadge', { size: PICKUP_PLANE }, s);
    badge.bakeTransformIntoVertices(Matrix.Translation(0, -PICKUP_PLANE * ((256 - 150) / 512), 0));
    const glow = MeshBuilder.CreatePlane('pkGlow', { size: 3.6 }, s);
    const ring = MeshBuilder.CreatePlane('pkRing', { size: 2.7 }, s);
    badge.billboardMode = TransformNode.BILLBOARDMODE_ALL;
    glow.billboardMode = TransformNode.BILLBOARDMODE_ALL;
    ring.rotation.x = Math.PI / 2;
    // saydam çizim sırası: halka < ışıma (halkayı parlatır) < rozet < düşman mermisinin ışıması (1001)
    ring.alphaIndex = 998;
    glow.alphaIndex = 999;
    badge.alphaIndex = 1000;
    for (const m of [badge, glow, ring]) {
      m.isPickable = false;
      m.isVisible = false;
      // Havuzdan taşınan / billboard dönen düzlemlerin sınır kutusu mobilde frustum culling'e takılıp gizlenmesin
      m.alwaysSelectAsActiveMesh = true;
      m.ignoreNonUniformScaling = true;
    }
    const def = this.pickupMats?.weapon;
    if (def) {
      badge.material = def.badge;
      glow.material = def.glow;
      ring.material = def.ring;
    }
    return { badge, glow, ring, stamp: 0, t0: 0 };
  }

  private releasePickup(p: PickupSlot): void {
    p.badge.isVisible = false;
    p.glow.isVisible = false;
    p.ring.isVisible = false;
    this.pickupFree.push(p);
  }

  private syncPickups(pickups: readonly Pickup[]): void {
    const stamp = ++this.pickupStamp;
    for (const pk of pickups) {
      let p = this.pickupViews.get(pk.uid);
      if (!p) {
        p = this.pickupFree.pop() ?? this.makePickupSlot();
        const mats = this.pickupMats[pk.kind];
        p.badge.material = mats.badge;
        p.ring.material = mats.ring;
        p.glow.material = mats.glow;
        p.badge.isVisible = true;
        p.glow.isVisible = true;
        p.ring.isVisible = true;
        p.t0 = this.time;
        this.pickupViews.set(pk.uid, p);
      }
      p.stamp = stamp;
      // yumuşak belirme + hafif nabız; hafif süzülme
      const age = Math.min(1, (this.time - p.t0) / 0.25);
      const pulse = (0.55 + 0.45 * age) * (1 + 0.06 * Math.sin(this.time * 5 + pk.uid));
      const y = pk.y - PICKUP_DROP + Math.sin(this.time * 3 + pk.uid) * 0.2;
      p.badge.position.set(pk.x, y + 0.04, pk.z);
      p.badge.scaling.setAll(pulse);
      p.glow.position.set(pk.x, y, pk.z);
      p.glow.scaling.setAll(pulse * (1 + 0.1 * Math.sin(this.time * 5 + pk.uid + 1.5)));
      p.ring.position.set(pk.x, y - 0.08, pk.z);
      p.ring.rotation.y = this.time * 1.4 + pk.uid;
      p.ring.scaling.setAll(pulse);
    }
    for (const [uid, p] of this.pickupViews) {
      if (p.stamp !== stamp) {
        this.releasePickup(p);
        this.pickupViews.delete(uid);
      }
    }
  }

  /**
   * Harita temasını uygular (görev başında, resetWorld'den önce): gökyüzü (ışık, sis, arka plan, deniz paleti,
   * bulut, yağmur/şimşek) ve arazi (kıyı profili, dekor yoğunluğu, zemin tonu). Kıyı profili/dekor/gökyüzü
   * bir öncekiyle aynıysa arazi yeniden kurulmaz; değiştiyse parçalar baştan kurulup pişirilir
   * (geçiş takılması görev giriş animasyonunun arkasında kalır). Tema yoksa varsayılan gün ışığı.
   */
  setTheme(theme: MapTheme | undefined, biome?: Biome): void {
    const p = skyPreset(theme?.sky);
    this.sky = p;
    // düşman kontur kalınlığı temaya bağlı (updateShotOutline): önbelleği boşalt, ilk karede yeniden ölçülsün
    this.lastOutlineW = 0;
    const dir = new Vector3(p.sunDir[0], p.sunDir[1], p.sunDir[2]).normalize();
    this.sunLight.direction = dir;
    this.sunLight.intensity = p.sunIntensity;
    this.sunLight.diffuse = new Color3(p.sunColor[0], p.sunColor[1], p.sunColor[2]);
    this.hemiLight.intensity = p.hemiIntensity;
    this.hemiLight.diffuse = new Color3(p.hemiDiffuse[0], p.hemiDiffuse[1], p.hemiDiffuse[2]);
    this.hemiLight.groundColor = new Color3(p.hemiGround[0], p.hemiGround[1], p.hemiGround[2]);
    const s = this.scene;
    s.ambientColor = new Color3(p.ambient[0], p.ambient[1], p.ambient[2]);
    FOG.copyFrom(Color3.FromHexString(p.fog));
    FOG_DENSITY = p.fogDensity;
    s.fogDensity = p.fogDensity;
    s.clearColor = new Color4(FOG.r, FOG.g, FOG.b, 1);
    // LDR'de pozlama malzemelerde uygulanır; tam 1 olunca Babylon EXPOSURE tanımını kaldırır ve fırtına haritalarında bütün
    // shader'lar yeniden (bir kısmı oyunda) derlenir: gözle ayrılmayan 1,001 aynı programları kullandırır
    this.pipeline.imageProcessing.exposure = this.qs.hdr || p.exposure !== 1 ? p.exposure : 1.001;
    // harita deniz rengi (ör. Bozcaada turkuaz Ege): yalnız verilen sığ/orta renk ezilir
    const sea = theme?.sea;
    this.water.setLook(sea ? { ...p.water, shallow: sea.shallow ?? p.water.shallow, mid: sea.mid ?? p.water.mid } : p.water);
    this.water.setSunDir(dir);
    this.clouds.setTint(p.cloudTint);
    setEnemyLightGain(p.enemyGain);
    setEnemyOutlineColor(p.enemyOutline);
    // mid katmanında kontur yalnız Bozkır'da açık (sarı-kahve zeminde haki gövde ayrışsın); havuzdaki kopyalar da güncellenir
    setEnemyOutlineBiome(biome);
    this.setRain(p.rain);
    this.setSnow(!!p.snow);
    this.paleGround = theme?.ground === 'snow' || theme?.ground === 'limestone' || theme?.ground === 'dun';
    this.bolt = -1;
    this.boltClock = 0;
    this.nextBolt = 3 + Math.random() * 3;

    const profile = resolveTerrainProfile(theme?.coast);
    this.water.setCoast(profile);
    // Bozkır ve orman-dağ tamamen kara olabilir (coast.offset <= -100): su ağı kapatılır, GPU'dan kazanılır
    const inland = biome === 'steppe' || biome === 'forest';
    this.water.mesh.setEnabled(!inland || profile.offset > -100);
    // Bozkır biyomu: Akdeniz yeşili yerine sıcak Anadolu sarı-toprak bozkır tonu; harita kendi groundGrade'ini verirse üstüne biner
    // Orman-dağ: yeşil çayır rengi shader'da (CAYIR_*); ton yalnız hafif soğutur, harita groundGrade'i bunun yerine geçer
    const BIOME_GRADE: Partial<Record<Biome, readonly [number, number, number, number]>> = {
      steppe: [1.14, 1.03, 0.76, 0.86],
      forest: [0.86, 0.96, 0.84, 1.02],
    };
    const bm: readonly [number, number, number, number] = theme?.groundGrade ?? (biome && BIOME_GRADE[biome]) ?? [1, 1, 1, 1];
    const grade: [number, number, number, number] = [
      p.groundGrade[0] * bm[0],
      p.groundGrade[1] * bm[1],
      p.groundGrade[2] * bm[2],
      p.groundGrade[3] * bm[3],
    ];
    const lightKey = `${theme?.sky ?? 'day'}:${biome ?? 'coast'}:${bm.join(',')}`;
    this.terrain.setTheme({ profile, decor: theme?.decor, grade, biome, ground: theme?.ground }, lightKey);
    // savaş ortamı yoğunluğu: temada `warDensity` (sayı) varsa o, yoksa 1 (veri şeması değişmedi)
    this.war.setTheme(theme);
  }

  /** Ağaçsız alanlar (World.clearings; menüde boş): kara birimi güzergâhları ve mevzileri ağaçsız yerleşir. */
  setClearings(c: readonly Clearing[]): void {
    this.terrain.setClearings(c);
  }

  /**
   * Bölüm düşman paletini uygular (harita başında, setTheme ile birlikte; kare başına iş yok): paylaşılan damar/çekirdek
   * malzemeleri, GLB gövde tonu ve boss öfke renkleri. Palet yoksa Bölüm 1 varsayılanı.
   */
  setChapter(chapter: number | undefined): void {
    const pal = paletteForChapter(chapter, CHAPTERS);
    applyEnemyPalette(pal);
    const c = hexToRgb(pal.core);
    const v = hexToRgb(pal.vein);
    this.coreRage.copyFromFloats(...rageCoreColor(c));
    this.veinRage.copyFromFloats(...rageVeinColor(v));
    const halo = shotHalo(v);
    // Bozkır tamamen açık sarı-kahve kara: hale renginde dış çizgi zeminde kayboluyor, koyu kenar verilir (denizde hale rengi kalır)
    this.fx.enemyBullets.setTint(halo, CHAPTERS.find((ch) => ch.id === chapter)?.biome === 'steppe' || this.paleGround ? SHOT_EDGE_DARK : halo);
  }

  /** Yağmur: tek hafif partikül sistemi (gerilmiş çizgiler), kamera önünde dünya uzayında düşer. */
  private setRain(on: boolean): void {
    if (on && !this.rain) {
      const r = new ParticleSystem('rain', 420, this.scene);
      r.particleTexture = this.tx.spark;
      r.blendMode = ParticleSystem.BLENDMODE_STANDARD;
      r.billboardMode = ParticleSystem.BILLBOARDMODE_STRETCHED;
      r.emitter = this.rainAt;
      r.createBoxEmitter(new Vector3(0.18, -1, 0.04), new Vector3(0.32, -1, 0.1), new Vector3(-20, 0, -32), new Vector3(20, 3, 32));
      r.color1 = new Color4(0.8, 0.87, 0.96, 0.42);
      r.color2 = new Color4(0.66, 0.76, 0.9, 0.3);
      r.colorDead = new Color4(0.6, 0.7, 0.85, 0);
      r.minLifeTime = 0.55;
      r.maxLifeTime = 0.8;
      r.minEmitPower = 48;
      r.maxEmitPower = 62;
      r.minSize = 0.05;
      r.maxSize = 0.09;
      r.minScaleY = 9;
      r.maxScaleY = 15;
      r.emitRate = 380;
      r.updateSpeed = 1 / 60;
      r.isLocal = false;
      this.rain = r;
    }
    if (!this.rain) return;
    if (on) this.rain.start();
    else this.rain.stop();
  }

  /** Kar: yağmurla aynı emitör yeri, yavaş düşen ve savrulan yumuşak taneler. */
  private setSnow(on: boolean): void {
    if (on && !this.snow) {
      const r = new ParticleSystem('snow', 360, this.scene);
      r.particleTexture = this.tx.spark;
      r.blendMode = ParticleSystem.BLENDMODE_STANDARD;
      r.emitter = this.rainAt;
      r.createBoxEmitter(new Vector3(0.1, -1, -0.15), new Vector3(0.6, -1, 0.2), new Vector3(-20, -14, -32), new Vector3(20, 3, 32));
      r.color1 = new Color4(1, 1, 1, 0.85);
      r.color2 = new Color4(0.86, 0.92, 1, 0.6);
      r.colorDead = new Color4(0.9, 0.95, 1, 0);
      r.minLifeTime = 1.8;
      r.maxLifeTime = 2.8;
      r.minEmitPower = 7;
      r.maxEmitPower = 12;
      r.minSize = 0.12;
      r.maxSize = 0.34;
      r.emitRate = 140;
      r.updateSpeed = 1 / 60;
      r.isLocal = false;
      this.snow = r;
    }
    if (!this.snow) return;
    if (on) this.snow.start();
    else this.snow.stop();
  }

  /**
   * Hasar kızarması: vinyet rengi kısa süre kırmızıya döner. Eskiden tam ekran DOM katmanı (radial-gradient,
   * opacity animasyonu) WebGL tuvalinin üstünde birleştirildiği için hasar anında kare düşüyordu; vinyet zaten
   * sonişlemede hesaplanıyor, yalnız uniform değişir.
   */
  private updateHurt(dt: number): void {
    if (this.hurt <= 0 && !this.hurtDirty) return;
    this.hurt = Math.max(0, this.hurt - dt / 0.45);
    let k = this.hurt * this.hurt;
    // LDR'de (orta/düşük kalite) görüntü ayarı malzemelerde uygulanır: her değişiklik ~380 malzemeyi kirletip yeniden
    // denetletiyordu (emülatörde kare başına ~%5 CPU). Orada kızarma 6 kademeyle değişir; aynı kademede hiçbir şey yazılmaz.
    if (!this.qs.hdr) {
      k = Math.ceil(k * 6) / 6;
      if (k === this.hurtK && this.hurt > 0) return;
      this.hurtK = k;
    }
    const ip = this.pipeline.imageProcessing;
    // çarpma kipinde renk tek başına silik kalıyor; ağırlık da artınca kenarlar belirgin kızarır
    ip.vignetteWeight = VIGNETTE_WEIGHT + (HURT_WEIGHT - VIGNETTE_WEIGHT) * k;
    const c = ip.vignetteColor;
    c.r = VIGNETTE_BASE.r + (HURT_TINT.r - VIGNETTE_BASE.r) * k;
    c.g = VIGNETTE_BASE.g + (HURT_TINT.g - VIGNETTE_BASE.g) * k;
    c.b = VIGNETTE_BASE.b + (HURT_TINT.b - VIGNETTE_BASE.b) * k;
    this.hurtDirty = this.hurt > 0;
  }

  /** Fırtına: yağmur emitörünü kameraya bağlar, ara sıra şimşek (pozlama sıçraması) çıkarır. */
  private updateWeather(dt: number): void {
    const p = this.sky;
    if ((this.rain && p.rain) || (this.snow && p.snow)) this.rainAt.set(this.camera.position.x - 3, 36, this.anchorZ + 14);
    if (!p.lightning) return;
    const ip = this.pipeline.imageProcessing;
    if (this.bolt < 0) {
      this.boltClock += dt;
      if (this.boltClock < this.nextBolt) return;
      this.bolt = 0;
    }
    this.bolt += dt;
    const t = this.bolt;
    // çift vuruş: ani parlama + kısa aralıkla ikinci, daha zayıf parlama
    const f = Math.exp(-t / 0.06) + (t > 0.14 ? 0.7 * Math.exp(-(t - 0.14) / 0.1) : 0);
    // LDR'de pozlama malzemelerde uygulanır: her karede değişince ~380 malzeme kirleniyordu. Orada şimşek ışık
    // şiddetiyle verilir (ışık değerleri zaten her karede uniform olarak gider, malzemeyi kirletmez).
    const hdr = this.qs.hdr;
    if (t > 0.9) {
      this.bolt = -1;
      this.boltClock = 0;
      this.nextBolt = 4 + Math.random() * 7;
      if (hdr) ip.exposure = p.exposure;
      else {
        this.sunLight.intensity = p.sunIntensity;
        this.hemiLight.intensity = p.hemiIntensity;
      }
      return;
    }
    if (hdr) ip.exposure = p.exposure * (1 + 1.1 * f);
    else {
      this.sunLight.intensity = p.sunIntensity * (1 + 1.1 * f);
      this.hemiLight.intensity = p.hemiIntensity * (1 + 1.1 * f);
    }
  }

  /** Harita değişince düşman görüntülerini temizle (arazi yalnız tema değiştiyse setTheme'de yeniden kurulur). */
  resetWorld(): void {
    this.clearEnemies();
    this.war.clear();
    this.backdrop.clear();
    this.rollTimer = 0;
    this.wasRolling = false;
    this.wingActive = false;
    this.sonicOn = false;
    for (const w of this.wings) {
      w.k = 0;
      this.setWingVisible(w, false);
    }
    this.player?.root.rotation.set(0, 0, 0);
    this.exitZ = 0;
    // Arazi sıfırlanmaz: parçalar yalnızca indekse bağlı (deterministik) ve çapa kesintisiz ilerliyor.
    // Eskiden burada tüm parçalar silinip bir sonraki karede hepsi birden pişiriliyordu (görev başı takılması).
    for (const t of this.trails) t.reset();
  }

  /** Kazanma çıkışı: uçağı `dist` dünya birimi ileri (ekranda yukarı) kaydırır; 0 ile sıfırlanır. Sonraki sync'te uygulanır. */
  flyOut(dist: number): void {
    this.exitZ = dist;
  }

  /** cpuMs: bir önceki karenin işlemci süresi (FillGuard işlemci yavaşlığını GPU'dan ayırır) */
  render(govDtMs?: number, cpuMs = 0): void {
    // mid/low/high: önceki kare süresiyle dinamik çözünürlük; değişirse yeni ölçek uygulanır.
    // Yükleme ekranı/görev perdesi altında kare süreleri yükleme takılmalarıdır: ölçek oynatılmaz (her değişiklik
    // tuvali ve hedef dokuları yeniden kurar, telefonda ~150 ms)
    if (this.governor && !this.scaleHold) {
      const next = this.governor.update(govDtMs ?? this.engine.getDeltaTime());
      if (next !== null) {
        this.curScale = next;
        this.engine.setHardwareScalingLevel(1 / next);
      }
    }
    // mid: GPU yetişemiyorsa ölçek bir kez iner (oynanışta da: görevin kalanı düşük FPS'le geçmesin), geri çıkmaz
    if (this.fillGuard && !this.gpuLow) {
      if (this.camMode === 'game' && !this.scaleHold) this.fillGuard.update(govDtMs ?? this.engine.getDeltaTime(), cpuMs);
      if (this.fillGuard.over) {
        this.gpuLow = true;
        this.applyDprCap();
      }
    }
    const warm = this.openWarmDraw();
    this.scene.render();
    if (warm) {
      warm.close();
      const gl = this.engine._gl as WebGL2RenderingContext;
      this.warmFence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    }
  }

  async showInspector(): Promise<void> {
    if (!import.meta.env.DEV && import.meta.env.VITE_ALLOW_DEV !== '1') return;
    await import('@babylonjs/inspector');
    await this.scene.debugLayer.show({ embedMode: true, overlay: true });
  }
}

/** Ölçüm: `since`'ten bu yana geçen süreyi bölüme yazar, yeni başlangıç anını döner (yalnız PERF_ON iken çağrılır). */
function perfLap(name: string, since: number): number {
  const now = performance.now();
  perf.section(name, now - since);
  return now;
}
