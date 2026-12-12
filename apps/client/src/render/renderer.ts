import './babylonSideEffects';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { Layer } from '@babylonjs/core/Layers/layer';
import { Constants } from '@babylonjs/core/Engines/constants';
import { Engine } from '@babylonjs/core/Engines/engine';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator';
import { makeSilhouetteShadow } from './silhouette';
import { ColorCurves } from '@babylonjs/core/Materials/colorCurves';
import { ImageProcessingConfiguration } from '@babylonjs/core/Materials/imageProcessingConfiguration';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { TrailMesh } from '@babylonjs/core/Meshes/trailMesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { ParticleSystem } from '@babylonjs/core/Particles/particleSystem';
import { DefaultRenderingPipeline } from '@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/defaultRenderingPipeline';
import { Scene } from '@babylonjs/core/scene';
import { ALT_HIGH, BARREL_ROLL_DURATION, BOMB_FALL, LAND_CLEARANCE, aircraftById, VIEW_CENTER_DZ, SCROLL_SPEED, VIEW_ZOOM, ZONE_RADIUS, coastHeight, coastX, type Bomb, type Enemy, type EnemyDef, type Pickup, type PickupKind, type RescueHeli, type World, type WorldEvent, type Zone } from '@gokpence/shared';
import { devFlags } from '../dev/dev';
import { VISIBLE_WIDTH } from '../game/layout';
import { resolveTerrainProfile, type MapTheme } from '@gokpence/shared';
import { skyPreset, type SkyPreset } from './atmosphere';
import { Clouds } from './clouds';
import { Fx, type EnemyShotCtx, type Trail } from './fx';
import { PROP_MAX_STEP, PROP_RATE, buildAircraft, buildEnemy, buildProp, infection, loadModelManifest, type AircraftModel, type EnemyModel } from './models';
import { OzCrystals } from './oz';
import { CoastTerrain } from './terrain';
import { PICKUP_STYLE, createFxTextures, type FxTextures } from './textures';
import { Water, type WakeSource } from './water';
import { MAX_WAKES } from './waterShader';

const SUN_DIR = new Vector3(-0.5, -1, 0.28).normalize();
/** sis rengi ve yoğunluğu gökyüzü temasına göre yerinde değişir (setTheme); sahne/su aynı nesneyi kullanır */
const FOG = Color3.FromHexString('#a9c8da');
let FOG_DENSITY = 0.0055;

type CamMode = 'menu' | 'game' | 'hangar';
/** hangar ekranı: kamera yalnız bu bitteki ağları (uçak, gölgesi) ve hangar arka planını çizer */
/** vinyet rengi (çarpma kipi): normalde koyu lacivert, hasarda kırmızı */
const VIGNETTE_BASE = { r: 0.02, g: 0.05, b: 0.1 };
const HURT_TINT = { r: 1, g: 0.05, b: 0.08 };
const VIGNETTE_WEIGHT = 2.4;
const HURT_WEIGHT = 13;
const HANGAR_MASK = 0x10000000;
const NORMAL_MASK = 0x0fffffff;

type BossKind = 'mini' | 'final' | null;

interface EnemyView {
  model: EnemyModel;
  shadow: Mesh;
  meshes: AbstractMesh[];
  kind: string;
  radius: number;
  sea: boolean;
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
  /** son senkronda dünya konumu/hızı (olay eşleme, dümen suyu) */
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  punchT: number;
  /** 0 yok, 1 beyaz, 2 sıcak ton (renderOverlay rengi) */
  flashState: number;
  smoke: Trail | null;
  fire: Trail | null;
  /** duman noktasının gövde boyunca/yanal kayması (-0.5..0.5 oranı) */
  along: number;
  side: number;
  /** görev hedefi işareti (sarı halka + aşağı bakan ok); gerektiğinde kurulur */
  marker?: TransformNode;
}

interface ZoneView {
  root: TransformNode;
  ring: Mesh;
  fill: Mesh;
  mat: StandardMaterial;
  fillMat: StandardMaterial;
  /** sivil alanındaki insanlar (el sallayan model ya da kapsüller); helikoptere binince gizlenir */
  people: TransformNode | null;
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

interface KindInfo {
  radius: number;
  sea: boolean;
  boss: BossKind;
}

// ---- ayarlanabilir sabitler (vuruş / ölüm hissi)
/** deniz katmanı gemilerinin görsel ölçeği */
const SEA_SCALE = 1.6;
/** dost kurtarma helikopteri (PR #2): düşman tablosunda yok, görüntü havuzu için sahte tanım */
const RESCUE_HELI_DEF: EnemyDef = { id: 'rescue_heli', name: 'Kurtarma helikopteri', layer: 'air', hp: 1, radius: 1.3, speed: 0, score: 0, behavior: 'hover', fire: null };
/** isabet "punch": süre (sn) ve ölçek artışı (hava / gemi / boss) */
const PUNCH_T = 0.08;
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
/** boss ölümü boyunca sürekli sarsıntı seviyesi (addShake tavanı 1.2) */
const BOSS_SHAKE: Record<'mini' | 'final', number> = { mini: 0.3, final: 0.4 };
const FOAM = new Color3(0.85, 0.95, 1);
const WARM = new Color3(1, 0.78, 0.45);
const FLASH_WHITE = new Color3(1, 1, 1);
const FLASH_WARM = new Color3(1, 0.72, 0.4);

/** namlu ışığı ve drop havuz boyları */
const MUZZLE_POOL = 8;
const PICKUP_POOL = 4;
/** drop rozet düzlemi kenarı (dünya birimi): rozet çapı ≈ 1.7 (dokuda 232/512 px) */
const PICKUP_PLANE = 3.75;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** Babylon sahnesi: arazi, deniz, uçaklar, efektler, kamera ve post-processing. */
export class Renderer {
  readonly engine: Engine;
  readonly scene: Scene;
  readonly camera: FreeCamera;
  private pipeline!: DefaultRenderingPipeline;
  private terrain!: CoastTerrain;
  private water!: Water;
  private clouds!: Clouds;
  /** gökyüzü teması: ışıklar, güncel ön ayar, yağmur ve şimşek durumu (bkz. setTheme) */
  private sunLight!: DirectionalLight;
  private hemiLight!: HemisphericLight;
  private sky: SkyPreset = skyPreset('day');
  private rain: ParticleSystem | null = null;
  private rainAt = new Vector3(0, 36, 0);
  private bolt = -1;
  private boltClock = 0;
  private nextBolt = 5;
  fx!: Fx;
  private tx!: FxTextures;
  private oz!: OzCrystals;
  private shadows!: ShadowGenerator;

  private player: AircraftModel | null = null;
  private playerId = '';
  private playerShadow!: Mesh;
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
  /** görev girişinde kare başına birer birer ön ısıtılacak düşman türleri (bkz. prewarmEnemies) */
  private warmQueue: EnemyDef[] = [];
  private sinking: Sinking[] = [];
  private kinds = new Map<string, KindInfo>();
  private playerAlive = true;
  private lastHitPuff = 0;
  private tmpM = Matrix.Identity();
  private tmpV = new Vector3();
  private tmpP = new Vector3();
  /** düşman mermisi çarpma tespiti için oyuncu bağlamı (kare başı yerinde güncellenir) */
  private readonly shotCtx: EnemyShotCtx = { x: 0, z: 0, rolling: false };
  private wakePool: WakeSource[] = Array.from({ length: MAX_WAKES }, () => ({ x: 0, z: 0, len: 0, width: 0, speed: 0 }));
  private wakeList: WakeSource[] = [];
  private pickupViews = new Map<number, PickupSlot>();
  private pickupFree: PickupSlot[] = [];
  private pickupStamp = 0;
  private pickupMats!: Record<PickupKind, { badge: StandardMaterial; ring: StandardMaterial; glow: StandardMaterial }>;
  private zoneViews = new Map<number, ZoneView>();
  private rescueViews = new Map<number, EnemyView>();
  private bombViews = new Map<number, Mesh>();
  private bombPool: Mesh[] = [];

  private camMode: CamMode = 'menu';
  /** menü kamerasının uzaklık çarpanı: geniş uçak (Akıncı) vitrinde ekrana sığsın */
  private menuZoom = 1;
  private blend = 0;
  private blendFrom: { pos: Vector3; target: Vector3; fov: number } | null = null;
  private shake = 0;
  /** hasar kızarması 1 → 0 (bkz. updateHurt) */
  private hurt = 0;
  private hurtDirty = false;
  private time = 0;
  /** menüde sahnenin kendi kaydırması */
  private showcaseZ = 0;
  /** hangar ekranı: arka plan katmanı, açık mı, uçak değişiminde yandan kayma (-1..1), kilitli siluet */
  private hangarBg: Layer | null = null;
  private hangarOn = false;
  private hangarSlide = 0;
  private playerLocked = false;
  anchorZ = 0;
  playerPos = new Vector3(0, ALT_HIGH, 2);
  private playerVx = 0;
  private playerDz = 0;
  private rollTimer = 0;
  private rollDir: -1 | 1 = 1;
  private wasRolling = false;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.engine = new Engine(canvas, true, { stencil: true, preserveDrawingBuffer: false, antialias: true }, true);
    this.applyDprCap();
    this.scene = new Scene(this.engine);
    this.camera = new FreeCamera('cam', new Vector3(0, 30, -17), this.scene);
    this.camera.minZ = 0.5;
    this.camera.maxZ = 600;
    // geliştirme: tarayıcı konsolundan sahne incelemesi için
    if (import.meta.env.DEV) (window as unknown as { __renderer: Renderer }).__renderer = this;
  }

  private applyDprCap(): void {
    this.engine.setHardwareScalingLevel(1 / Math.min(window.devicePixelRatio || 1, 2));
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
    this.shadows = new ShadowGenerator(2048, sun);
    this.shadows.usePercentageCloserFiltering = true;
    this.shadows.filteringQuality = ShadowGenerator.QUALITY_HIGH;
    this.shadows.bias = 0.0015;
    // gölgede kalan ışık oranı (0 = simsiyah); asıl değer CoastTerrain/DecorOptions'tan gelir
    this.shadows.darkness = 0.7;
    sun.autoUpdateExtends = true;
    sun.autoCalcShadowZBounds = true;

    this.tx = createFxTextures(s);
    await loadModelManifest(s);
    this.terrain = new CoastTerrain(s, { sun, hemi, shadows: this.shadows }, () => {}, this.tx.blob);
    await this.terrain.loadAssets();
    this.water = new Water(s, SUN_DIR);
    this.clouds = new Clouds(s);
    this.fx = new Fx(s, this.tx);

    this.pipeline = new DefaultRenderingPipeline('pipe', true, s, [this.camera]);
    const p = this.pipeline;
    // Son işleme kendi ayarını kullanır. Sahnenin ortak ayarına her malzeme (~380) abone; şimşekte her karede pozlama
    // değişince hepsi kirlenip yeniden değerlendiriliyordu (render ~0.8 ms → ~9.6 ms). Pipeline her yeniden kurulduğunda
    // sonişlemeyi sahne ayarıyla baştan yarattığı için ayar her kurulumda yeniden bağlanır.
    const ppConfig = new ImageProcessingConfiguration();
    const bindPP = () => {
      if (p.imageProcessing && p.imageProcessing.imageProcessingConfiguration !== ppConfig) p.imageProcessing.imageProcessingConfiguration = ppConfig;
    };
    bindPP();
    p.onBuildObservable.add(bindPP);
    p.samples = 2;
    // MSAA (samples = 2) kenar yumuşatır; FXAA, sharpen, chromaticAberration ve grain mobilde kapalı
    p.fxaaEnabled = false;
    p.bloomEnabled = true;
    p.bloomThreshold = 0.78;
    p.bloomKernel = 48;
    p.bloomScale = 0.5;
    p.imageProcessingEnabled = true;
    const ip = p.imageProcessing;
    ip.toneMappingEnabled = true;
    ip.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
    ip.exposure = 1.12;
    ip.contrast = 1.18;
    ip.vignetteEnabled = true;
    ip.vignetteWeight = VIGNETTE_WEIGHT;
    ip.vignetteStretch = 0.4;
    ip.vignetteColor = new Color4(VIGNETTE_BASE.r, VIGNETTE_BASE.g, VIGNETTE_BASE.b, 0);
    ip.colorCurvesEnabled = true;
    const curves = new ColorCurves();
    curves.globalSaturation = 18;
    curves.highlightsHue = 40;
    curves.highlightsDensity = 12;
    curves.shadowsHue = 210;
    curves.shadowsDensity = 18;
    ip.colorCurves = curves;
    p.sharpenEnabled = false;
    p.chromaticAberrationEnabled = false;
    p.grainEnabled = false;
    this.applyFlags();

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
    this.setTheme(undefined);
    this.terrain.update(0);
    window.addEventListener('resize', () => {
      this.applyDprCap();
      this.engine.resize();
    });
  }

  applyFlags(): void {
    this.pipeline.bloomWeight = 0.45 * devFlags.bloom;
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
    const sil = makeSilhouetteShadow(this.scene, `p_${id}`, this.player.root);
    if (sil) {
      this.playerShadow.dispose();
      this.playerShadow = sil;
    }
    // 5.1 birimden (TB3) büyük uçakta kamera kısmen geri çekilir: sığar ama vitrinde de daha iri görünür
    const { min, max } = this.player.root.getHierarchyBoundingVectors(true);
    const size = Math.max(max.x - min.x, max.z - min.z);
    this.menuZoom = Math.pow(Math.max(1, size / 5.1), 0.6);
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
  }

  // ------------------------------------------------------------ hangar

  /**
   * Hangar ekranı: kamera yalnızca uçağı, gölgesini ve render edilmiş hangar içini (arka plan katmanı) çizer;
   * arazi, deniz, bulut gizli kalır (ağ maskesi). Kapanınca menü vitrinine döner.
   */
  setHangar(on: boolean): void {
    if (on === this.hangarOn) return;
    this.hangarOn = on;
    if (on && !this.hangarBg) {
      this.hangarBg = new Layer('hangarBg', 'ui/hangar.jpg', this.scene, true);
      this.hangarBg.layerMask = HANGAR_MASK;
      // resim zaten render edilmiş (ışıklı): pozlama + ACES + bloom onu patlatmasın diye kısılır
      this.hangarBg.color = new Color4(0.42, 0.42, 0.42, 1);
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
        m.overlayAlpha = 0.86;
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
    if (this.player) this.player.root.rotation.y = Math.PI - 0.55 + Math.sin(this.time * 0.35) * 0.25;
    this.playerShadow.isVisible = false;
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
      // park yeri sabit (kayma uçağı hareket ettirir, kamerayı değil): önden, hafif üstten; uçak ekranın orta-altında
      const cz = this.anchorZ + 2;
      return {
        pos: new Vector3(0, p.y + 5.2 * k, cz - 7 * k),
        target: new Vector3(0, p.y + 1.6 * k, cz + 1 * k),
        fov: aspect < 1 ? 0.95 : 0.75,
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
    this.showcaseZ += SCROLL_SPEED * 0.9 * dt;
    this.anchorZ = this.showcaseZ;
    const t = this.time;
    // menüde uçak kıyı boyunca denizin üstünde süzülür (kara yakın plandan kalabalık görünür)
    const tx = coastX(this.anchorZ + 2) - 7 + Math.sin(t * 0.5) * 2.5;
    const nx = this.playerPos.x + (tx - this.playerPos.x) * Math.min(1, dt * 0.8);
    this.playerVx = (nx - this.playerPos.x) / Math.max(dt, 1e-4);
    this.playerDz = 0;
    this.playerPos.set(nx, ALT_HIGH + Math.sin(t * 0.8) * 0.25, this.anchorZ + 2);
    // görevde düşürülünce uçak gizlenir; sonuç ekranı ve menüde yeniden görünmeli
    if (this.player && !this.player.root.isEnabled()) this.player.root.setEnabled(true);
    this.playerShadow.isVisible = true;
    this.fx.playerBullets.sync([]);
    this.fx.enemyBullets.sync([]);
    this.frame(dt);
  }

  /** Oyun dünyasını çizer. */
  sync(world: World, dt: number): void {
    // ön ısıtma: kare başına bir tür (giriş animasyonu sırasında biter, tek karede yığılmaz)
    const warm = this.warmQueue.shift();
    if (warm) this.prewarm(warm);
    this.anchorZ = world.scroll;
    this.showcaseZ = world.scroll;
    const p = world.player;
    this.playerDz = (p.z - this.playerPos.z) / Math.max(dt, 1e-4) - world.scrollSpeed;
    this.playerPos.set(p.x, p.y, p.z);
    this.playerAlive = p.alive;
    this.playerVx = p.vx;
    this.rollTimer = p.rollTimer;
    this.rollDir = p.rollDir;
    if (this.player) this.player.root.setEnabled(p.alive);
    this.playerShadow.isVisible = p.alive;
    this.missionTargets = world.missionTargets;
    this.syncEnemies(world.enemies, dt);
    this.syncZones(world.zones, world.rescues);
    this.syncRescues(world.rescues);
    this.syncBombs(world.bombs);
    this.syncPickups(world.pickups);
    this.oz.sync(world.crystals, this.time);
    this.fx.playerBullets.sync(world.bullets);
    this.shotCtx.x = p.x;
    this.shotCtx.z = p.z;
    this.shotCtx.rolling = p.rollTimer > 0;
    this.fx.enemyBullets.sync(world.enemyBullets, p.alive ? this.shotCtx : undefined);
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
        case 'zone':
          if (ev.kind === 'heliLost') {
            this.fx.explode(new Vector3(ev.x, ev.y, ev.z), 2.5);
            this.addShake(0.4);
          }
          break;
        case 'barrelRoll':
          this.fx.ring(new Vector3(ev.x, ev.y, ev.z), 3.2, new Color3(0.37, 0.95, 1));
          this.addShake(0.12);
          break;
        case 'deflect':
          this.fx.hit(new Vector3(ev.x, ev.y + 0.2, ev.z));
          break;
        case 'splash':
          // halka sonunda 0.5 + size çapına açılır: çap = 2r olsun ki görünen alan hasar alanıyla aynı olsun
          this.fx.ring(new Vector3(ev.x, ev.y, ev.z), ev.r * 2 - 0.5, new Color3(1, 0.55, 0.2));
          break;
        case 'oz':
          this.oz.glint(this.playerPos, this.time);
          break;
        case 'pickup':
          this.fx.ring(
            new Vector3(ev.x, ev.y, ev.z),
            2.2,
            ev.kind === 'heal' ? new Color3(0.3, 1, 0.5) : ev.kind === 'overdrive' ? new Color3(0.37, 0.95, 1) : new Color3(1, 0.65, 0.2),
          );
          break;
      }
    }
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
    this.fx.hit(pos, sea ? 8 : 5);
    this.fx.flare(pos, sea ? 1.2 : 0.9);
    if (v) {
      v.punchT = PUNCH_T;
      if (sea && this.time - this.lastHitPuff > 0.07) {
        this.lastHitPuff = this.time;
        this.fx.puff(pos, 0.7, 2);
      }
    }
  }

  private onEnemyFire(ev: Extract<WorldEvent, { type: 'enemyFire' }>): void {
    const v = this.nearestView(ev.x, ev.z, Infinity);
    const sea = !!v && v.sea;
    const y = v ? (v.sea ? v.y + v.deckY : v.y) : 0.5;
    const pos = this.tmpP.set(ev.wx, y, ev.wz);
    // namlu parlaması mermi türüne göre Fx.enemyBullets'ta (yeni mermi doğunca); burada yalnız duman pufu
    this.fx.puff(pos, sea ? 0.7 : 0.45, 2);
  }

  private onKill(ev: Extract<WorldEvent, { type: 'kill' }>): void {
    const v = this.views.get(ev.uid);
    const info: KindInfo | undefined = v ?? this.kinds.get(ev.enemy);
    const r = info?.radius ?? 1;
    if (v && v.sea) {
      this.shipDeath(ev, v);
      return;
    }
    const pos = new Vector3(ev.x, ev.y + 0.3, ev.z);
    if (r < 1) {
      // küçük: hızlı pop + kıvılcım
      this.fx.explode(pos, 1.2, { smoke: false, chain: false });
      this.fx.hit(pos, 10);
      this.kick(0.08, 0.3);
    } else {
      // orta: ateş topu + flaş + halka + enkaz
      const size = Math.max(1.5, Math.min(3, r * 1.75));
      this.fx.explode(pos, size, { chain: false });
      this.fx.ring(pos, 3 + size * 1.3);
      this.fx.debris(pos, size * 0.6, 10);
      this.kick(0.25, 0.5);
    }
  }

  /** Gemi (veya boss) yerel noktasını dünya uzayına çevirir: along/side -1..1 (boy/en yarısı oranı). */
  private shipPoint(v: EnemyView, along: number, side: number, out: Vector3, up = 1): Vector3 {
    const k = 1 / v.baseScale;
    this.tmpV.set((v.cx + side * v.width * 0.5) * k, v.deckY * up * k, (v.cz + along * v.len * 0.5) * k);
    return Vector3.TransformCoordinatesToRef(this.tmpV, v.model.root.computeWorldMatrix(true), out);
  }

  private shipDeath(ev: Extract<WorldEvent, { type: 'kill' }>, v: EnemyView): void {
    this.views.delete(ev.uid);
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
      pitchSign: Math.random() < 0.5 ? -1 : 1,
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
        p.set(e.x + v.cx + v.side * v.width, v.y + v.deckY + 0.2, e.z + v.cz + v.along * v.len);
        if (tier === 1) this.fx.setTrail(v.smoke, p, 7 + v.radius * 1.5, 0.35 + v.radius * 0.12, 'gray');
        else this.fx.setTrail(v.smoke, p, 14 + v.radius * 2.5, 0.5 + v.radius * 0.2, 'black');
      }
      if (tier === 2) {
        if (!v.fire) v.fire = this.fx.acquireTrail(true);
        if (v.fire) {
          p.set(e.x + v.cx - v.side * v.width, v.y + v.deckY + 0.1, e.z + v.cz - v.along * v.len);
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
    for (const m of root.getChildMeshes()) m.isPickable = false;
    return root;
  }

  private syncEnemies(enemies: readonly Enemy[], dt: number): void {
    const seen = new Set<number>();
    for (const e of enemies) {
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
      const bob = air ? Math.sin(this.time * 3.5 + e.phase) * 0.18 : 0;
      // canlı gemi kökü su çizgisinin (y=0) altına inmez
      r.position.set(e.x, air ? e.y + bob : Math.max(0, e.y), e.z);
      if (e.def.behavior === 'boat') {
        // sallanma genliği gemi boyuna/eni göre sönümlenir: uzun gemide pruva/kıç suya dalmasın
        const pa = 0.04 * Math.min(1, 2.5 / Math.max(1, v.len * 0.5));
        const ra = 0.05 * Math.min(1, 1.2 / Math.max(0.5, v.width * 0.5));
        // pruva gidiş yönüne bakar (sim: e.yaw); dönüşte gövde dışa doğru hafif yatar
        const yaw = e.yaw ?? 0;
        r.rotation.set(Math.sin(this.time * 1.3 + e.phase) * pa, yaw, Math.sin(this.time * 0.9 + e.phase) * ra - yaw * 0.12);
      } else if (e.def.layer === 'ground') {
        // kara: tank gittiği yöne bakar, yapılar sabit açıda; taret hedefe (radar çanağı döner)
        const yaw = e.def.behavior === 'ground' ? Math.atan2(e.hx, e.hz) : Math.round(e.phase * 2) * (Math.PI / 2);
        r.rotation.set(0, yaw, 0);
        if (v.model.turret) v.model.turret.rotation.y = e.def.id === 'radar' ? this.time * 1.6 + e.phase : e.aim - yaw;
        // tank yolundaki evi ezer: ev yıkılır, toz ve küçük patlama (sim evleri bilmez, yalnızca görsel)
        if (e.def.behavior === 'ground') {
          for (const p of this.terrain.crushAt(e.x, e.z, e.def.radius)) {
            this.fx.explode(p.add(new Vector3(0, 0.6, 0)), 1.6);
            this.fx.ring(p, 3.2, new Color3(0.8, 0.7, 0.55));
          }
        }
      } else {
        // uçtuğu yöne bakar; dönüş + yanal hıza göre yatar, ileri hıza göre burun eğer
        const yaw = Math.atan2(e.hx, e.hz);
        const prev = r.rotation.y;
        let d = yaw - prev;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        const bank = Math.max(-0.75, Math.min(0.75, -d * 5 - e.vx * Math.cos(yaw) * 0.06));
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
      // isabet flaşı: ilk kare beyaz, sonra sıcak ton
      const st = e.hitFlash < 0.02 ? 1 : e.hitFlash < 0.05 ? 2 : 0;
      if (st !== v.flashState) {
        v.flashState = st;
        for (const m of v.meshes) {
          m.renderOverlay = st !== 0;
          if (st !== 0) m.overlayColor.copyFrom(st === 1 ? FLASH_WHITE : FLASH_WARM);
        }
      }
      this.updateDamage(v, e);
      this.placeShadow(v.shadow, e.x, e.y, e.z, e.def.layer === 'air', 1, v.model.root.rotation.y);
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
    for (const [uid, v] of this.views) {
      if (!seen.has(uid)) {
        this.release(v);
        this.views.delete(uid);
      }
    }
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
      v.along = (Math.random() - 0.5) * 0.4;
      v.side = (Math.random() - 0.5) * 0.25;
      return v;
    }
    const model = buildEnemy(this.scene, kind);
    const meshes = model.root.getChildMeshes();
    for (const m of meshes) {
      m.overlayColor = new Color3(1, 1, 1);
      m.overlayAlpha = 0.6;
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
    const deckY = sea ? Math.max(0.3, Math.min(3, top * 0.45)) : 0;
    const shadow = (sea ? null : makeSilhouetteShadow(this.scene, `e_${kind}`, model.root)) ?? this.makeBlob(Math.max(1.8, def.radius * (sea ? 1.8 : 2.8)));
    return {
      model, shadow, meshes, kind, radius: def.radius, sea, boss, baseScale, len, width, cx, cz, deckY,
      x: 0, y: 0, z: 0, vx: 0, vz: 0, punchT: 0, flashState: 0, smoke: null, fire: null,
      along: (Math.random() - 0.5) * 0.4, side: (Math.random() - 0.5) * 0.25,
    };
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
    v.marker?.setEnabled(false);
    for (const m of v.meshes) m.renderOverlay = false;
    let pool = this.pools.get(v.kind);
    if (!pool) this.pools.set(v.kind, (pool = []));
    pool.push(v);
  }

  // ------------------------------------------------------------ M2: bölgeler, kurtarma, bomba

  private syncZones(zones: readonly Zone[], rescues: readonly RescueHeli[]): void {
    const seen = new Set<number>();
    // siviller helikopterin bekleyişi bitince binmiş sayılır (escort/outbound); bölge 'done' olunca da yoklar
    const boarded = new Set<number>();
    for (const h of rescues) if (h.state === 'escort' || h.state === 'outbound') boarded.add(h.zoneId);
    for (const z of zones) {
      seen.add(z.id);
      let v = this.zoneViews.get(z.id);
      if (!v) {
        v = this.makeZone(z);
        this.zoneViews.set(z.id, v);
      }
      v.root.position.set(z.x, z.y + 0.12, z.z);
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 5);
      const live = z.state === 'idle' || z.state === 'marked' || z.type === 'repair';
      v.root.setEnabled(live || z.state === 'done');
      if (z.type === 'repair') {
        v.fill.scaling.setAll(1);
        v.fillMat.alpha = z.active ? 0.3 + pulse * 0.25 : 0.12;
        v.mat.emissiveColor = z.active ? new Color3(0.6, 1, 0.7) : new Color3(0.35, 1, 0.5);
      } else {
        // sivil alanı: içi işaretleme ilerledikçe dolar
        const k = z.state === 'idle' ? z.progress : 1;
        v.fill.scaling.setAll(Math.max(0.02, k));
        v.fillMat.alpha = z.active ? 0.38 : 0.22;
        v.ring.scaling.setAll(z.state === 'idle' ? 1 + pulse * 0.05 : 1);
        v.mat.alpha = z.state === 'done' ? 0.25 : 0.9;
        if (v.people?.isEnabled() && (z.state === 'done' || boarded.has(z.id))) v.people.setEnabled(false);
      }
    }
    for (const [id, v] of this.zoneViews) {
      if (!seen.has(id)) {
        v.root.dispose();
        this.zoneViews.delete(id);
      }
    }
  }

  private makeZone(z: Zone): ZoneView {
    const s = this.scene;
    const repair = z.type === 'repair';
    let people: TransformNode | null = null;
    const col =repair ? new Color3(0.35, 1, 0.5) : new Color3(1, 0.7, 0.25);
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
    if (repair) {
      // pist işareti: beyaz artı
      for (const [w, d] of [[2.2, 0.5], [0.5, 2.2]] as const) {
        const b = MeshBuilder.CreateBox('cross', { width: w, height: 0.05, depth: d }, s);
        b.material = mat;
        b.parent = root;
        b.position.y = 0.05;
      }
    } else {
      // işaret fişeği direği ve el sallayan sivil (model yoksa küçük kapsül insanlar)
      const pole = MeshBuilder.CreateCylinder('flare', { height: 3.2, diameter: 0.14, tessellation: 6 }, s);
      pole.position.set(0, 1.6, 0);
      pole.material = mat;
      pole.parent = root;
      people = new TransformNode(`people_${z.id}`, s);
      people.parent = root;
      const civ = buildProp(s, 'civilian', people);
      if (civ) {
        // kameraya dönük ve geriye yatık: tepeden bakan kamerada yalnız başı değil gövdesi ve sallanan eli görünsün
        civ.position.set(1.4, 0, -0.6);
        civ.rotation.set(-0.9, Math.PI, 0);
      }
      const peopleMat = new StandardMaterial(`peopleMat_${z.id}`, s);
      peopleMat.diffuseColor = new Color3(0.85, 0.82, 0.75);
      for (let i = 0; i < (civ ? 0 : 6); i++) {
        const a = (i / 6) * Math.PI * 2;
        const m = MeshBuilder.CreateCapsule('civ', { height: 0.7, radius: 0.14 }, s);
        m.position.set(Math.cos(a) * 1.2, 0.35, Math.sin(a) * 1.2);
        m.material = peopleMat;
        m.parent = people;
      }
    }
    for (const m of root.getChildMeshes()) m.isPickable = false;
    return { root, ring, fill, mat, fillMat, people };
  }

  private syncRescues(list: readonly RescueHeli[]): void {
    const seen = new Set<number>();
    for (const h of list) {
      seen.add(h.id);
      let v = this.rescueViews.get(h.id);
      if (!v) {
        v = this.acquire(RESCUE_HELI_DEF);
        this.rescueViews.set(h.id, v);
      }
      const r = v.model.root;
      const moving = h.state !== 'hover';
      const prev = r.position.clone();
      r.position.set(h.x, h.y, h.z);
      const d = r.position.subtract(prev);
      if (moving && d.lengthSquared() > 1e-5) r.rotation.y = Math.atan2(d.x, d.z);
      r.rotation.x = moving ? 0.15 : 0;
      for (let i = 0; i < v.model.spinners.length; i++) v.model.spinners[i]!.rotation.y = this.time * 30 + i;
      const flash = h.hitFlash < 0.05;
      for (const m of v.meshes) m.renderOverlay = flash;
      this.placeShadow(v.shadow, h.x, h.y, h.z, true);
    }
    for (const [id, v] of this.rescueViews) {
      if (!seen.has(id)) {
        this.release(v);
        this.rescueViews.delete(id);
      }
    }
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
      // bırakıldığı yerden hedefe hafif yay çizerek düşer
      const k = Math.min(1, b.t / BOMB_FALL);
      const gy = Math.max(0, coastHeight(b.x, b.z));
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
    return m;
  }

  private placeShadow(shadow: Mesh, x: number, y: number, z: number, air: boolean, mul = 1, yaw = 0): void {
    if (!air) {
      shadow.isVisible = false;
      return;
    }
    // güneş yönünde yere düşen gölge: irtifa arttıkça uçaktan uzaklaşır
    const t = y / -SUN_DIR.y;
    const gx = x + SUN_DIR.x * t;
    const gz = z + SUN_DIR.z * t;
    const gy = Math.max(0.02, coastHeight(gx, gz) + 0.05);
    shadow.position.set(gx, gy, gz);
    const sil = shadow.name.startsWith('shadow_');
    // siluet gölge gerçek boyutta kalır (hafif küçülür); leke gölge irtifayla belirgin küçülür
    const k = (sil ? Math.max(0.85, 1 - (y - gy) * 0.015) : Math.max(0.55, 1 - (y - gy) * 0.045)) * mul;
    shadow.scaling.set(k, k, k);
    if (sil) shadow.rotation.y = yaw;
  }

  private frame(dt: number): void {
    this.time += dt;
    infection.update(this.time);
    this.terrain.update(this.anchorZ);
    this.water.update(this.anchorZ, this.time, this.camera.position, FOG, 0);
    this.clouds.update(this.anchorZ, devFlags.clouds * this.sky.cloudDensity);
    this.updateWeather(dt);
    this.updateHurt(dt);
    this.fx.update(dt);
    this.oz.update(dt, this.playerPos);

    if (this.player) {
      const r = this.player.root;
      r.position.copyFrom(this.playerPos);
      const sc = this.camMode === 'game' ? 1.35 : 1;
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
      if (v.smoke) {
        sp.set(r.position.x + v.cx, r.position.y + v.deckY * (1 - f) + 0.3, r.position.z + v.cz + v.along * v.len);
        this.fx.setTrail(v.smoke, sp, 24 * (1 - 0.5 * f), 0.7 + v.radius * 0.2, 'black');
      }
      if (f < 0.7) {
        if (!v.fire) v.fire = this.fx.acquireTrail(true);
        if (v.fire) {
          sp.set(r.position.x + v.cx, r.position.y + v.deckY * (1 - f) + 0.2, r.position.z + v.cz - v.along * v.len);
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
        this.fx.ring(sp.set(r.position.x + v.cx, 0.1, r.position.z + v.cz), v.radius * (1.2 + f), FOAM, 0.8);
      }
      if (s.t >= s.dur) {
        s.done = true;
        this.fx.ring(sp.set(r.position.x + v.cx, 0.1, r.position.z + v.cz), v.radius * 2.6, FOAM, 1);
        this.fx.splash(sp, v.radius * 0.7);
        r.rotation.set(0, 0, 0);
        this.release(v);
        this.sinking.splice(i, 1);
      }
    }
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
      w.x = v.x + v.cx;
      w.z = v.z + v.cz;
      w.len = v.len;
      w.width = v.width;
      w.speed = Math.hypot(v.vx, v.vz);
      list.push(w);
    }
    for (const s of this.sinking) {
      if (list.length >= MAX_WAKES) break;
      const v = s.view;
      const k = 1 - Math.min(1, s.t / s.dur);
      const w = this.wakePool[list.length]!;
      w.x = v.x + v.cx;
      w.z = v.z + v.cz;
      w.len = v.len * k;
      w.width = v.width * k;
      w.speed = Math.hypot(v.vx, v.vz) * k;
      list.push(w);
    }
    this.water.setWakes(list);
  }

  /** Dünya koordinatını sahne (CSS piksel) koordinatına çevirir. */
  project(x: number, y: number, z: number): { x: number; y: number } {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    const v = Vector3.Project(new Vector3(x, y, z), Matrix.Identity(), this.scene.getTransformMatrix(), this.camera.viewport.toGlobal(w, h));
    return { x: v.x, y: v.y };
  }

  /** Düşman görüntülerini (ve batan gemileri) havuza geri koyar; mermileri ve dropları gizler. */
  clearEnemies(): void {
    for (const v of this.views.values()) this.release(v);
    this.views.clear();
    for (const s of this.sinking) {
      s.done = true;
      s.view.model.root.rotation.set(0, 0, 0);
      this.release(s.view);
    }
    this.sinking = [];
    this.syncZones([], []);
    this.syncRescues([]);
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
    for (const kind of ['weapon', 'overdrive', 'heal'] as PickupKind[]) {
      const [r, g, b] = PICKUP_STYLE[kind].rgb;
      const mk = (name: string, tex: Texture, color: Color3, add: boolean): StandardMaterial => {
        const m = new StandardMaterial(`pk_${name}_${kind}`, s);
        m.diffuseTexture = tex;
        m.useAlphaFromDiffuseTexture = true;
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
        ring: mk('ring', this.tx.pickupRing, new Color3(r, g, b), true),
        glow: mk('glow', this.tx.pickupGlow, new Color3(r, g, b).scale(0.7), true),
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
    // saydam çizim sırası: ışıma < halka < rozet
    glow.alphaIndex = 1000;
    ring.alphaIndex = 1001;
    badge.alphaIndex = 1002;
    for (const m of [badge, glow, ring]) {
      m.isPickable = false;
      m.isVisible = false;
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
      const y = pk.y + Math.sin(this.time * 3 + pk.uid) * 0.2;
      p.badge.position.set(pk.x, y, pk.z);
      p.badge.scaling.setAll(pulse);
      p.glow.position.set(pk.x, y, pk.z);
      p.glow.scaling.setAll(pulse * (1 + 0.1 * Math.sin(this.time * 5 + pk.uid + 1.5)));
      p.ring.position.set(pk.x, y - 0.05, pk.z);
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
  setTheme(theme: MapTheme | undefined): void {
    const p = skyPreset(theme?.sky);
    this.sky = p;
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
    this.pipeline.imageProcessing.exposure = p.exposure;
    this.water.setLook(p.water);
    this.water.setSunDir(dir);
    this.clouds.setTint(p.cloudTint);
    this.setRain(p.rain);
    this.bolt = -1;
    this.boltClock = 0;
    this.nextBolt = 3 + Math.random() * 3;

    const profile = resolveTerrainProfile(theme?.coast);
    this.water.setCoast(profile);
    this.terrain.setTheme({ profile, decor: theme?.decor, grade: p.groundGrade }, theme?.sky ?? 'day');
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

  /**
   * Hasar kızarması: vinyet rengi kısa süre kırmızıya döner. Eskiden tam ekran DOM katmanı (radial-gradient,
   * opacity animasyonu) WebGL tuvalinin üstünde birleştirildiği için hasar anında kare düşüyordu; vinyet zaten
   * sonişlemede hesaplanıyor, yalnız uniform değişir.
   */
  private updateHurt(dt: number): void {
    if (this.hurt <= 0 && !this.hurtDirty) return;
    this.hurt = Math.max(0, this.hurt - dt / 0.45);
    const k = this.hurt * this.hurt;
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
    if (this.rain && p.rain) this.rainAt.set(this.camera.position.x - 3, 36, this.anchorZ + 14);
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
    if (t > 0.9) {
      this.bolt = -1;
      this.boltClock = 0;
      this.nextBolt = 4 + Math.random() * 7;
      ip.exposure = p.exposure;
      return;
    }
    ip.exposure = p.exposure * (1 + 1.1 * f);
  }

  /** Harita değişince düşman görüntülerini temizle (arazi yalnız tema değiştiyse setTheme'de yeniden kurulur). */
  resetWorld(): void {
    this.clearEnemies();
    this.rollTimer = 0;
    this.wasRolling = false;
    this.player?.root.rotation.set(0, 0, 0);
    // Arazi sıfırlanmaz: parçalar yalnızca indekse bağlı (deterministik) ve çapa kesintisiz ilerliyor.
    // Eskiden burada tüm parçalar silinip bir sonraki karede hepsi birden pişiriliyordu (görev başı takılması).
    for (const t of this.trails) t.reset();
    this.prewarm(RESCUE_HELI_DEF);
  }

  /**
   * Haritada çıkacak bütün düşman türlerini sıraya alır. Bir tür ilk kez ekrana geldiğinde model kurma, gölge
   * siluetini çizme ve shader derleme aynı karede olup yüzlerce ms takılma yapıyordu (1-4 ortası: radar, uçaksavar,
   * bunker). Havuzlar oturum boyu kalır; önceden ısıtılmış türler atlanır.
   */
  prewarmEnemies(defs: readonly EnemyDef[]): void {
    for (const d of defs) if (!this.pools.get(d.id)?.length && !this.warmQueue.some((q) => q.id === d.id)) this.warmQueue.push(d);
  }

  /**
   * Görünümü havuzda önceden kurar ve malzemelerini derler: ilk kez gerektiğinde (ör. ilk sivil kurtarmada helikopter)
   * model kurma + shader derleme aynı karede olup takılma yapmasın. Giriş animasyonu sırasında çalışır.
   */
  private prewarm(def: EnemyDef): void {
    if (this.pools.get(def.id)?.length) return;
    const v = this.acquire(def);
    for (const m of v.meshes) m.material?.forceCompilation(m);
    this.release(v);
  }

  render(): void {
    this.scene.render();
  }

  async showInspector(): Promise<void> {
    if (!import.meta.env.DEV && import.meta.env.VITE_ALLOW_DEV !== '1') return;
    await import('@babylonjs/inspector');
    await this.scene.debugLayer.show({ embedMode: true, overlay: true });
  }
}
