import './babylonSideEffects';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { Engine } from '@babylonjs/core/Engines/engine';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator';
import { ColorCurves } from '@babylonjs/core/Materials/colorCurves';
import { ImageProcessingConfiguration } from '@babylonjs/core/Materials/imageProcessingConfiguration';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { TrailMesh } from '@babylonjs/core/Meshes/trailMesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { DefaultRenderingPipeline } from '@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/defaultRenderingPipeline';
import { Scene } from '@babylonjs/core/scene';
import { ALT_HIGH, BARREL_ROLL_DURATION, BOMB_FALL, VIEW_CENTER_DZ, SCROLL_SPEED, VIEW_ZOOM, ZONE_RADIUS, coastHeight, coastX, type Bomb, type Enemy, type OzCrystal, type Pickup, type PickupKind, type RescueHeli, type World, type WorldEvent, type Zone } from '@gokpence/shared';
import { devFlags } from '../dev/dev';
import { VISIBLE_WIDTH } from '../game/layout';
import { Clouds } from './clouds';
import { Fx } from './fx';
import { buildAircraft, buildEnemy, buildProp, infection, loadModelManifest, type AircraftModel, type EnemyModel } from './models';
import { CoastTerrain } from './terrain';
import { createFxTextures, type FxTextures } from './textures';
import { Water } from './water';

const SUN_DIR = new Vector3(-0.5, -1, 0.28).normalize();
/** gökyüzü/arka plan rengi (sis yok: GLB modellerin PBR malzemesinde renkleri soldurup beyazlatıyordu) */
const SKY = Color3.FromHexString('#a9c8da');

type CamMode = 'menu' | 'game';

interface EnemyView {
  model: EnemyModel;
  shadow: Mesh;
  meshes: AbstractMesh[];
  kind: string;
  /** görev hedefi işareti (sarı halka + aşağı bakan ok); gerektiğinde kurulur */
  marker?: TransformNode;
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
}

/** imha patlamasının büyüklüğü (düşman türüne göre) */
const KILL_SIZE: Record<string, number> = { corvette: 6, gunboat: 4, jet: 2, helicopter: 2, tank: 2.5, aa_gun: 2, bunker: 3, radar: 2.5, depot: 3.5 };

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
  fx!: Fx;
  private tx!: FxTextures;
  private shadows!: ShadowGenerator;

  private player: AircraftModel | null = null;
  private playerId = '';
  private playerShadow!: Mesh;
  private trails: TrailMesh[] = [];
  private trailNodes: TransformNode[] = [];
  private muzzleFlash!: Mesh;
  private muzzleT = 1;

  private views = new Map<number, EnemyView>();
  private pools = new Map<string, EnemyView[]>();
  private sinking: Sinking[] = [];
  private zoneViews = new Map<number, ZoneView>();
  private rescueViews = new Map<number, EnemyView>();
  private bombViews = new Map<number, Mesh>();
  private bombPool: Mesh[] = [];
  private pickupViews = new Map<number, Mesh>();
  private pickupMats: Partial<Record<PickupKind, StandardMaterial>> = {};
  /** Öz kristalleri: tek ağ, thin instance (yüzlercesi aynı anda olabilir) */
  private crystalMesh: Mesh | null = null;
  private crystalBuf = new Float32Array(16 * 64);

  private camMode: CamMode = 'menu';
  private blend = 0;
  private blendFrom: { pos: Vector3; target: Vector3; fov: number } | null = null;
  private shake = 0;
  private time = 0;
  /** menüde sahnenin kendi kaydırması */
  private showcaseZ = 0;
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
  }

  private applyDprCap(): void {
    this.engine.setHardwareScalingLevel(1 / Math.min(window.devicePixelRatio || 1, 2));
  }

  async init(): Promise<void> {
    const s = this.scene;
    s.clearColor = new Color4(SKY.r, SKY.g, SKY.b, 1);
    s.fogMode = Scene.FOGMODE_NONE;
    s.ambientColor = new Color3(0.25, 0.27, 0.3);

    const hemi = new HemisphericLight('hemi', new Vector3(0.2, 1, -0.1), s);
    hemi.intensity = 0.62;
    hemi.diffuse = new Color3(0.78, 0.87, 1);
    hemi.groundColor = new Color3(0.42, 0.36, 0.3);
    hemi.specular = Color3.Black();
    const sun = new DirectionalLight('sun', SUN_DIR, s);
    sun.intensity = 1.75;
    sun.diffuse = new Color3(1, 0.94, 0.84);
    sun.position = new Vector3(40, 80, -20);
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
    ip.vignetteWeight = 2.4;
    ip.vignetteStretch = 0.4;
    ip.vignetteColor = new Color4(0.02, 0.05, 0.1, 0);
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
    this.muzzleFlash = MeshBuilder.CreatePlane('muzzle', { size: 0.9 }, s);
    this.muzzleFlash.rotation.x = Math.PI / 2;
    const mm = new StandardMaterial('muzzleMat', s);
    mm.diffuseTexture = this.tx.flare;
    mm.opacityTexture = this.tx.flare;
    mm.emissiveColor = new Color3(1, 0.8, 0.4);
    mm.disableLighting = true;
    this.muzzleFlash.material = mm;
    this.muzzleFlash.isVisible = false;

    this.setAircraft('tb2');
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
    for (const t of this.trails) t.dispose();
    for (const n of this.trailNodes) n.dispose();
    this.trails = [];
    this.trailNodes = [];
    if (this.player) this.player.root.dispose();
    this.player = buildAircraft(this.scene, id);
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
    const a = Math.sin(this.time * 0.09) * 0.75 + 0.35;
    const p = this.playerPos;
    return {
      // Zemin tepeden pişirildiği için (bkz. terrain.ts) alçak açıda evler/ağaçlar yassı görünür:
      // menü kamerası da yukarıdan, ~45° bakar.
      pos: new Vector3(p.x + Math.sin(a) * 7, p.y + 8 + Math.sin(this.time * 0.13) * 0.6, p.z - Math.cos(a) * 8),
      // hedef uçağın altında: uçak ekranda başlık ile alt panel arasında kalır
      target: new Vector3(p.x, p.y - 2.2, p.z + 3),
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
    this.anchorZ = world.scroll;
    this.showcaseZ = world.scroll;
    const p = world.player;
    this.playerDz = (p.z - this.playerPos.z) / Math.max(dt, 1e-4) - world.scrollSpeed;
    this.playerPos.set(p.x, p.y, p.z);
    this.playerVx = p.vx;
    this.rollTimer = p.rollTimer;
    this.rollDir = p.rollDir;
    if (this.player) this.player.root.setEnabled(p.alive);
    this.playerShadow.isVisible = p.alive;
    this.missionTargets = world.missionTargets;
    this.syncEnemies(world.enemies, dt);
    this.syncZones(world.zones);
    this.syncRescues(world.rescues);
    this.syncBombs(world.bombs);
    this.syncPickups(world.pickups);
    this.syncCrystals(world.crystals);
    this.fx.playerBullets.sync(world.bullets);
    this.fx.enemyBullets.sync(world.enemyBullets);
    this.frame(dt);
  }

  handleEvents(events: readonly WorldEvent[]): void {
    for (const ev of events) {
      switch (ev.type) {
        case 'kill': {
          const pos = new Vector3(ev.x, ev.y + 0.3, ev.z);
          const size = KILL_SIZE[ev.enemy] ?? 1;
          this.fx.explode(pos, size);
          this.addShake(size >= 4 ? 0.9 : size >= 2 ? 0.25 : 0.08);
          const v = this.views.get(ev.uid);
          if (v && (ev.enemy === 'gunboat' || ev.enemy === 'corvette')) {
            for (const m of v.meshes) m.renderOverlay = false;
            this.views.delete(ev.uid);
            this.sinking.push({ view: v, t: 0 });
          }
          break;
        }
        case 'hit':
          this.fx.hit(new Vector3(ev.x, ev.y + 0.2, ev.z));
          break;
        case 'playerHit':
          this.addShake(0.5);
          this.fx.hit(this.playerPos.clone());
          break;
        case 'fire':
          this.muzzleT = 0;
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
          this.fx.ring(new Vector3(ev.x, ev.y, ev.z), ev.r * 1.4, new Color3(1, 0.55, 0.2));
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
        v = this.acquire(e.def.id);
        this.views.set(e.uid, v);
        fresh = true;
      }
      const r = v.model.root;
      const air = e.def.layer === 'air';
      const bob = air ? Math.sin(this.time * 3.5 + e.phase) * 0.18 : 0;
      r.position.set(e.x, e.y + bob, e.z);
      if (e.def.behavior === 'boat') {
        r.rotation.set(Math.sin(this.time * 1.3 + e.phase) * 0.04, 0, Math.sin(this.time * 0.9 + e.phase) * 0.05);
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
      if (v.model.afterburner) v.model.afterburner.scaling.z = 0.85 + Math.sin(this.time * 28 + e.phase) * 0.25;
      // pervane ve rotorlar (dron, helikopter)
      for (let i = 0; i < v.model.spinners.length; i++) v.model.spinners[i]!.rotation.y = this.time * 28 + i;
      const flash = e.hitFlash < 0.035;
      for (const m of v.meshes) m.renderOverlay = flash;
      this.placeShadow(v.shadow, e.x, e.y, e.z, e.def.layer === 'air');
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

  private acquire(kind: string): EnemyView {
    const pool = this.pools.get(kind);
    const v = pool?.pop();
    if (v) {
      v.model.root.setEnabled(true);
      v.shadow.isVisible = true;
      return v;
    }
    const model = buildEnemy(this.scene, kind);
    const meshes = model.root.getChildMeshes();
    for (const m of meshes) {
      m.overlayColor = new Color3(1, 1, 1);
      m.overlayAlpha = 0.45;
    }
    // gemiler büyük ve etkileyici görünsün (1000+ puanlık hedef)
    if (kind === 'gunboat' || kind === 'corvette') model.root.scaling.setAll(1.6);
    // kara hedefleri tepeden küçük kalıyordu: okunsun diye biraz büyük
    if (kind === 'tank' || kind === 'aa_gun' || kind === 'bunker' || kind === 'radar' || kind === 'depot') model.root.scaling.setAll(1.3);
    const shadow = this.makeBlob(kind === 'helicopter' || kind === 'rescue_heli' ? 3.6 : kind === 'gunboat' ? 4.2 : kind === 'jet' ? 3.2 : 1.8);
    return { model, shadow, meshes, kind };
  }

  private release(v: EnemyView): void {
    v.model.root.setEnabled(false);
    v.model.root.rotation.set(0, 0, 0);
    if (v.model.afterburner) v.model.afterburner.scaling.z = 1;
    v.shadow.isVisible = false;
    v.marker?.setEnabled(false);
    for (const m of v.meshes) m.renderOverlay = false;
    let pool = this.pools.get(v.kind);
    if (!pool) this.pools.set(v.kind, (pool = []));
    pool.push(v);
  }

  // ------------------------------------------------------------ M2: bölgeler, kurtarma, bomba

  private syncZones(zones: readonly Zone[]): void {
    const seen = new Set<number>();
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
    const col = repair ? new Color3(0.35, 1, 0.5) : new Color3(1, 0.7, 0.25);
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
      const civ = buildProp(s, 'civilian', root);
      if (civ) {
        // kameraya dönük ve geriye yatık: tepeden bakan kamerada yalnız başı değil gövdesi ve sallanan eli görünsün
        civ.position.set(1.4, 0, -0.6);
        civ.rotation.set(-0.9, Math.PI, 0);
      }
      const people = new StandardMaterial(`people_${z.id}`, s);
      people.diffuseColor = new Color3(0.85, 0.82, 0.75);
      for (let i = 0; i < (civ ? 0 : 6); i++) {
        const a = (i / 6) * Math.PI * 2;
        const m = MeshBuilder.CreateCapsule('civ', { height: 0.7, radius: 0.14 }, s);
        m.position.set(Math.cos(a) * 1.2, 0.35, Math.sin(a) * 1.2);
        m.material = people;
        m.parent = root;
      }
    }
    for (const m of root.getChildMeshes()) m.isPickable = false;
    return { root, ring, fill, mat, fillMat };
  }

  private syncRescues(list: readonly RescueHeli[]): void {
    const seen = new Set<number>();
    for (const h of list) {
      seen.add(h.id);
      let v = this.rescueViews.get(h.id);
      if (!v) {
        v = this.acquire('rescue_heli');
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

  private placeShadow(shadow: Mesh, x: number, y: number, z: number, air: boolean): void {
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
    const k = Math.max(0.55, 1 - (y - gy) * 0.045);
    shadow.scaling.set(k, k, k);
  }

  private frame(dt: number): void {
    this.time += dt;
    infection.update(this.time);
    this.terrain.update(this.anchorZ);
    this.water.update(this.anchorZ, this.time, this.camera.position, SKY, 0);
    this.clouds.update(this.anchorZ, devFlags.clouds);
    this.fx.update(dt);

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
      for (const pr of this.player.props) {
        if (pr.metadata?.axis === 'x') pr.rotation.x += dt * 55;
        else pr.rotation.z += dt * 60;
      }
      this.placeShadow(this.playerShadow, this.playerPos.x, this.playerPos.y, this.playerPos.z, true);

      // namlu ışığı
      this.muzzleT += dt;
      const on = this.muzzleT < 0.045 && this.camMode === 'game';
      this.muzzleFlash.isVisible = on;
      if (on) {
        const m = this.player.muzzles[Math.random() < 0.5 ? 0 : 1]!;
        const wp = Vector3.TransformCoordinates(m, r.computeWorldMatrix(true));
        this.muzzleFlash.position.copyFrom(wp);
        this.muzzleFlash.scaling.setAll(0.6 + Math.random() * 0.7);
      }
    }
    for (let i = this.sinking.length - 1; i >= 0; i--) {
      const s = this.sinking[i]!;
      s.t += dt;
      const r = s.view.model.root;
      r.rotation.z += dt * 0.35;
      r.rotation.x -= dt * 0.12;
      r.position.y -= dt * 0.55;
      r.position.z += SCROLL_SPEED * 0.1 * dt;
      s.view.shadow.isVisible = false;
      if (s.t > 2.4) {
        r.rotation.set(0, 0, 0);
        this.release(s.view);
        this.sinking.splice(i, 1);
      }
    }
    this.updateCamera(dt);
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
      s.view.model.root.rotation.set(0, 0, 0);
      this.release(s.view);
    }
    this.sinking = [];
    this.syncZones([]);
    this.syncRescues([]);
    this.syncBombs([]);
    for (const m of this.pickupViews.values()) m.dispose();
    this.pickupViews.clear();
    this.syncCrystals([]);
    this.fx.playerBullets.sync([]);
    this.fx.enemyBullets.sync([]);
  }

  private pickupMat(kind: PickupKind): StandardMaterial {
    let m = this.pickupMats[kind];
    if (!m) {
      m = new StandardMaterial(`pk_${kind}`, this.scene);
      m.diffuseColor = Color3.Black();
      m.specularColor = Color3.Black();
      m.emissiveColor = kind === 'heal' ? new Color3(0.25, 0.95, 0.45) : kind === 'overdrive' ? new Color3(0.25, 0.95, 1) : new Color3(1, 0.58, 0.15);
      m.disableLighting = true;
      this.pickupMats[kind] = m;
    }
    return m;
  }

  private syncPickups(pickups: readonly Pickup[]): void {
    const seen = new Set<number>();
    for (const pk of pickups) {
      seen.add(pk.uid);
      let m = this.pickupViews.get(pk.uid);
      if (!m) {
        m = MeshBuilder.CreatePolyhedron(`pk_${pk.uid}`, { type: 1, size: 0.6 }, this.scene);
        m.material = this.pickupMat(pk.kind);
        m.isPickable = false;
        this.pickupViews.set(pk.uid, m);
      }
      m.position.set(pk.x, pk.y + Math.sin(this.time * 5 + pk.uid) * 0.25, pk.z);
      m.rotation.set(0.35, this.time * 2.6 + pk.uid, 0);
    }
    for (const [uid, m] of this.pickupViews) {
      if (!seen.has(uid)) {
        m.dispose();
        this.pickupViews.delete(uid);
      }
    }
  }

  private syncCrystals(crystals: readonly OzCrystal[]): void {
    if (!this.crystalMesh) {
      if (crystals.length === 0) return;
      const m = MeshBuilder.CreatePolyhedron('ozCrystal', { type: 1, sizeX: 0.26, sizeY: 0.44, sizeZ: 0.26 }, this.scene);
      const mat = new StandardMaterial('ozCrystal', this.scene);
      mat.diffuseColor = Color3.Black();
      mat.specularColor = Color3.Black();
      mat.emissiveColor = new Color3(1, 0.74, 0.12);
      mat.disableLighting = true;
      m.material = mat;
      m.isPickable = false;
      m.alwaysSelectAsActiveMesh = true;
      this.crystalMesh = m;
    }
    const n = crystals.length;
    // sabit kapasiteli tampon: her karede yeniden ayrılmaz, yalnızca güncellenir
    const grow = this.crystalBuf.length < n * 16;
    if (grow) this.crystalBuf = new Float32Array(n * 2 * 16);
    const buf = this.crystalBuf;
    for (let i = 0; i < n; i++) {
      const c = crystals[i]!;
      const ang = this.time * 3 + c.uid;
      const s = 0.9 + Math.min(0.6, c.value / 10);
      const co = Math.cos(ang) * s;
      const si = Math.sin(ang) * s;
      const o = i * 16;
      buf.set([co, 0, -si, 0, 0, s, 0, 0, si, 0, co, 0, c.x, c.y + Math.sin(this.time * 4 + c.uid) * 0.15, c.z, 1], o);
    }
    if (grow || !this.crystalMesh.thinInstanceCount) this.crystalMesh.thinInstanceSetBuffer('matrix', buf, 16, false);
    else this.crystalMesh.thinInstanceBufferUpdated('matrix');
    this.crystalMesh.thinInstanceCount = n;
    this.crystalMesh.setEnabled(n > 0);
  }

  /** Harita değişince araziyi baştan kur, düşman görüntülerini temizle. */
  resetWorld(): void {
    this.clearEnemies();
    this.rollTimer = 0;
    this.wasRolling = false;
    this.player?.root.rotation.set(0, 0, 0);
    // Arazi sıfırlanmaz: parçalar yalnızca indekse bağlı (deterministik) ve çapa kesintisiz ilerliyor.
    // Eskiden burada tüm parçalar silinip bir sonraki karede hepsi birden pişiriliyordu (görev başı takılması).
    for (const t of this.trails) t.reset();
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
