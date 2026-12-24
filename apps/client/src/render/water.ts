import { Effect } from '@babylonjs/core/Materials/effect';
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import type { Color3 } from '@babylonjs/core/Maths/math.color';
import type { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import type { Scene } from '@babylonjs/core/scene';
import { DEFAULT_TERRAIN_PROFILE, ISLAND_STRETCH, terrainIslands, terrainKeys, terrainVersion, type TerrainProfile } from '@gokpence/shared';
import { MAX_WAKES, WATER_FRAGMENT, WATER_TUNING, WATER_VERTEX } from './waterShader';

/**
 * Stilize Ege denizi: Gerstner dalgaları, gökyüzü yansıması, derinlik rengi, sığda kostik,
 * kıyıda kırılan dalgalar + swash, whitecap ve gemi dümen suyu.
 * Kıyı çizgisi `coastX` (shared/sim/terrain.ts) ile aynı formül (bkz. waterShader.ts); haritaya göre değişen
 * kıyı profili ve deniz paleti (gökyüzü teması) uniform olarak gelir.
 */

Effect.ShadersStore['gkWaterVertexShader'] = WATER_VERTEX;
Effect.ShadersStore['gkWaterFragmentShader'] = WATER_FRAGMENT;

export interface WakeSource {
  x: number;
  z: number;
  /** Dümen suyu uzunluğu (birim, geminin -z yönünde). */
  len: number;
  /** Gemi genişliği (birim). */
  width: number;
  /** Hız (birim/sn); yoğunluğu ölçekler. */
  speed: number;
  /** Pruva yönü (birim vektör): (sin yaw, cos yaw). İz bunun tersine uzar. */
  fx: number;
  fz: number;
}

// Mesh: deniz tarafını kapsar (x: -55..24). Varsayılan kıyı en çok ~6.2'ye, tema kıyıları (offset <= 6) ~12'ye
// uzanır; kıyının ötesi shader'da atılır. Takımadada ana kıyı ekran dışında (x = 40): mesh ekranın sağ kenarını da
// kapsamalı (14'te bitince ötesinde koyu zemin şeridi görünüyordu). ~1.15 x 1.125 birim hücre.
const MESH_X_MIN = -55;
const MESH_X_MAX = 24;
const MESH_WIDTH = MESH_X_MAX - MESH_X_MIN;
/** menü uzatma şeridinin genişliği (MESH_X_MIN'in soluna) */
const WIDE_X_MIN_SPAN = 300;
/** kıyı anahtarı penceresi kameranın bu kadar gerisinden başlar (birim): ekranın alt kenarı pencerenin içinde kalır */
const WATER_KEY_BACK = 30;

/** Deniz görünümü (doğrusal RGB); gökyüzü ön ayarından gelir (bkz. atmosphere.ts). */
export interface WaterLook {
  shallow: readonly number[];
  mid: readonly number[];
  deep: readonly number[];
  skyHorizon: readonly number[];
  skyZenith: readonly number[];
  foam: readonly number[];
  /** güneş parıltısı rengi çarpanı (bulutlu havada sönük) */
  sunTint: readonly number[];
  /** Gerstner genlik çarpanı */
  waveAmp: number;
  /** whitecap eşiği: küçükse daha çok köpük */
  capThreshold: number;
  skyReflect: number;
  detail: number;
}

export const DAY_WATER_LOOK: WaterLook = {
  shallow: WATER_TUNING.colShallow,
  mid: WATER_TUNING.colMid,
  deep: WATER_TUNING.colDeep,
  skyHorizon: WATER_TUNING.skyHorizon,
  skyZenith: WATER_TUNING.skyZenith,
  foam: WATER_TUNING.foamColor,
  sunTint: [1, 1, 1],
  waveAmp: WATER_TUNING.waveAmp,
  capThreshold: WATER_TUNING.capThreshold,
  skyReflect: WATER_TUNING.skyReflect,
  detail: WATER_TUNING.detailStrength,
};

const v3 = (c: readonly number[]) => ({ x: c[0]!, y: c[1]!, z: c[2]! });

export class Water {
  readonly mesh: Mesh;
  private wide: Mesh;
  /** menü vitrininde sağa uzatma şeridi (takımada: ana kıyı uzakta, deniz ekranın sağına da uzanır) */
  private wideR: Mesh;
  /** şu an shader'a verilen adaların imzası (değişince uniform yenilenir) */
  private islKey = '';
  private mat: ShaderMaterial;
  private wakeA = new Array<number>(MAX_WAKES * 4).fill(0);
  private wakeB = new Array<number>(MAX_WAKES * 4).fill(0);
  private wakeCount = 0;

  constructor(scene: Scene, sunDir: Vector3, fast = false) {
    // tepeden kamerada dalga ayrıntısı fragment normalinden gelir; mobilde (fast) 6-7 kat daha az köşe + hafif shader
    this.mesh = MeshBuilder.CreateGround(
      'water',
      { width: MESH_WIDTH, height: 180, subdivisionsX: fast ? 28 : 48, subdivisionsY: fast ? 56 : 96 },
      scene,
    );
    this.mesh.position.x = (MESH_X_MIN + MESH_X_MAX) / 2;
    this.mesh.isPickable = false;
    this.mat = new ShaderMaterial('waterMat', scene, { vertex: 'gkWater', fragment: 'gkWater' }, {
      attributes: ['position'],
      uniforms: [
        'world', 'viewProjection', 'time', 'camPos', 'sunDir', 'fogColor', 'fogDensity',
        'wakeCount', 'wakeA', 'wakeB',
        'uCoast', 'uWaterCfg', 'uColShallow', 'uColMid', 'uColDeep', 'uSkyHorizon', 'uSkyZenith', 'uFoamCol', 'uSunCol',
        'prof', 'profN', 'isl', 'islN',
      ],
      defines: fast ? ['#define WATER_FAST'] : [],
      needAlphaBlending: true,
    });
    this.mat.backFaceCulling = false;
    this.mat.setVector3('sunDir', sunDir);
    this.mat.setFloat('wakeCount', 0);
    this.mat.setArray4('wakeA', this.wakeA);
    this.mat.setArray4('wakeB', this.wakeB);
    this.mesh.material = this.mat;
    this.mesh.alphaIndex = 1;
    // Menü kamerası yandan bakarken ufka doğru mesh'in -x kenarı görünüyordu (kenarın ötesi gri clearColor).
    // Düşük çözünürlüklü tek şerit aynı malzemeyle denizi uzatır; yalnız menüde açık (oyunda kamera oraya bakmaz).
    this.wide = MeshBuilder.CreateGround(
      'waterWide',
      { width: WIDE_X_MIN_SPAN, height: 180, subdivisionsX: 8, subdivisionsY: 40 },
      scene,
    );
    this.wide.position.x = MESH_X_MIN - WIDE_X_MIN_SPAN / 2;
    this.wide.isPickable = false;
    this.wide.material = this.mat;
    this.wide.alphaIndex = 1;
    this.wide.alwaysSelectAsActiveMesh = true;
    this.wide.setEnabled(false);
    this.wideR = MeshBuilder.CreateGround('waterWideR', { width: WIDE_X_MIN_SPAN, height: 180, subdivisionsX: 8, subdivisionsY: 40 }, scene);
    this.wideR.position.x = MESH_X_MAX + WIDE_X_MIN_SPAN / 2;
    this.wideR.isPickable = false;
    this.wideR.material = this.mat;
    this.wideR.alphaIndex = 1;
    this.wideR.alwaysSelectAsActiveMesh = true;
    this.wideR.setEnabled(false);
    this.setLook(DAY_WATER_LOOK);
    this.setCoast(DEFAULT_TERRAIN_PROFILE);
  }

  /** Kıyı profili (shared terrainProfile ile aynı değerler; GLSL coastX bununla çalışır). */
  setCoast(p: TerrainProfile): void {
    this.mat.setVector4('uCoast', { x: p.offset, y: p.amp, z: p.freq, w: p.phase });
  }

  /** Menü vitrininde deniz şeridini uzat (oyunda ve hangarda kapalı). */
  setWide(on: boolean): void {
    if (this.wide.isEnabled() !== on) this.wide.setEnabled(on);
    if (this.wideR.isEnabled() !== on) this.wideR.setEnabled(on);
  }

  setSunDir(dir: Vector3): void {
    this.mat.setVector3('sunDir', dir);
  }

  /** Deniz paleti ve dalga ayarı (gökyüzü teması). */
  setLook(l: WaterLook): void {
    const m = this.mat;
    m.setVector3('uColShallow', v3(l.shallow));
    m.setVector3('uColMid', v3(l.mid));
    m.setVector3('uColDeep', v3(l.deep));
    m.setVector3('uSkyHorizon', v3(l.skyHorizon));
    m.setVector3('uSkyZenith', v3(l.skyZenith));
    m.setVector3('uFoamCol', v3(l.foam));
    m.setVector3('uSunCol', v3(l.sunTint));
    m.setVector4('uWaterCfg', { x: l.waveAmp, y: l.capThreshold, z: l.skyReflect, w: l.detail });
  }

  /** Gemi dümen suları (en çok 8). Boş dizi: shader'da döngü atlanır. */
  setWakes(list: readonly WakeSource[]): void {
    const n = Math.min(list.length, MAX_WAKES);
    if (n === 0 && this.wakeCount === 0) return;
    for (let i = 0; i < n; i++) {
      const w = list[i]!;
      const o = i * 4;
      this.wakeA[o] = w.x;
      this.wakeA[o + 1] = w.z;
      this.wakeA[o + 2] = w.len;
      this.wakeA[o + 3] = w.width;
      this.wakeB[o] = w.speed;
      this.wakeB[o + 1] = w.fx;
      this.wakeB[o + 2] = w.fz;
    }
    this.wakeCount = n;
    this.mat.setFloat('wakeCount', n);
    this.mat.setArray4('wakeA', this.wakeA);
    this.mat.setArray4('wakeB', this.wakeB);
  }

  private terrainVer = -1;
  /** shader'a yüklenen kıyı anahtarı penceresinin ilk indeksi (-1 = henüz yüklenmedi) */
  private profStart = -1;

  /** holdCoast: menüde eski arazi hâlâ ekrandayken (CoastTerrain.swapping) kıyı eskisiyle aynı kalsın */
  update(anchorZ: number, time: number, camPos: Vector3, fogColor: Color3, fogDensity: number, holdCoast = false): void {
    // Shader en çok 16 kıyı anahtarı alır; uzun haritalarda (35+ anahtar) görünen bölgeyi kapsayan kayan pencere
    // yüklenir: pencere, kameranın gerisinde kalan son anahtardan başlar (ilk anahtardan öncesi sabit kaydırma sayılır).
    const all = terrainKeys();
    let start = 0;
    while (start + 1 < all.length && all[start + 1]!.z <= anchorZ - WATER_KEY_BACK) start++;
    start = Math.max(0, Math.min(start, all.length - 16));
    // adalar: yalnız su ağının (anchorZ - 30 .. + 150) çevresindekiler; harita boyunca 8'den çok ada olabilir
    const zc = anchorZ + 60;
    let islKey = '';
    const isl: { x: number; z: number; r: number }[] = [];
    for (const i of terrainIslands()) {
      if (isl.length >= 16) break;
      if (Math.abs(i.z - zc) > 100 + (i.r + 4) / ISLAND_STRETCH) continue;
      isl.push(i);
      islKey += i.z + ',';
    }
    if (!holdCoast && (this.terrainVer !== terrainVersion() || start !== this.profStart || islKey !== this.islKey)) {
      this.terrainVer = terrainVersion();
      this.profStart = start;
      this.islKey = islKey;
      const keys = all.slice(start, start + 16);
      const prof: number[] = [];
      for (let i = 0; i < 16; i++) prof.push(keys[i]?.z ?? 0, keys[i]?.shift ?? 0);
      const il: number[] = [];
      for (let i = 0; i < 16; i++) il.push(isl[i]?.x ?? 0, isl[i]?.z ?? 0, isl[i]?.r ?? 0);
      this.mat.setArray2('prof', prof);
      this.mat.setFloat('profN', keys.length);
      this.mat.setArray3('isl', il);
      this.mat.setFloat('islN', isl.length);
    }
    this.mesh.position.z = anchorZ + 60;
    this.wide.position.z = anchorZ + 60;
    this.wideR.position.z = anchorZ + 60;
    this.mat.setFloat('time', time);
    this.mat.setVector3('camPos', camPos);
    this.mat.setColor3('fogColor', fogColor);
    this.mat.setFloat('fogDensity', fogDensity);
  }
}
