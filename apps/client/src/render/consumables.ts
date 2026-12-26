import { Constants } from '@babylonjs/core/Engines/constants';
import { FresnelParameters } from '@babylonjs/core/Materials/fresnelParameters';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import type { WarmDraw } from './warmDraw';

/**
 * Sarf malzemesi görselleri: kalkan kabarcığı (player.shieldTimer).
 * Her kare sim durumundan sürülür (olaya bağımlı değil). Tüm mesh/materyaller kurucuda yaratılır; kare başına yeni nesne yok.
 */

const SHIELD_BLINK_AT = 1;
/** kalkan elipsoidinin uçak gövdesinin (kanat ucu, burun, kuyruk) dışına taşma payı ve dikey yarıçapı (birim) */
const SHIELD_PAD = 0.45;
const SHIELD_HALF_H = 1;
/** Kalkan görünürlüğü 0..1: bitmeye SHIELD_BLINK_AT sn kala yanıp söner; timer<=0 -> 0. */
export function shieldAlpha(timer: number, time: number): number {
  if (timer <= 0) return 0;
  if (timer < SHIELD_BLINK_AT) return Math.sin(time * 36) < 0 ? 0.25 : 1;
  return 1;
}

export class ConsumableFx {
  private readonly shieldRoot: TransformNode;
  private readonly shieldSphere: Mesh;
  private readonly shieldMat: StandardMaterial;

  constructor(scene: Scene) {
    // ---- kalkan: yarı saydam mavi küre, kenarda parlayan fresnel
    this.shieldRoot = new TransformNode('csShield', scene);
    this.shieldSphere = MeshBuilder.CreateSphere('csShieldSphere', { diameter: 2, segments: 16 }, scene);
    this.shieldSphere.parent = this.shieldRoot;
    this.shieldSphere.isPickable = false;
    this.shieldSphere.alwaysSelectAsActiveMesh = true;
    const sm = new StandardMaterial('csShieldMat', scene);
    sm.diffuseColor = Color3.Black();
    sm.specularColor = Color3.Black();
    sm.emissiveColor = new Color3(0.25, 0.65, 1);
    sm.disableLighting = true;
    sm.backFaceCulling = false;
    sm.fogEnabled = false;
    sm.alpha = 0.5;
    sm.alphaMode = Constants.ALPHA_ADD;
    const fr = new FresnelParameters();
    fr.bias = 0.05;
    fr.power = 2.2;
    fr.leftColor = Color3.White();
    fr.rightColor = Color3.Black();
    sm.opacityFresnelParameters = fr;
    const ef = new FresnelParameters();
    ef.bias = 0.2;
    ef.power = 2;
    ef.leftColor = new Color3(0.3, 0.7, 1);
    ef.rightColor = new Color3(0.05, 0.2, 0.5);
    sm.emissiveFresnelParameters = ef;
    this.shieldSphere.material = sm;
    this.shieldMat = sm;
    this.shieldRoot.setEnabled(false);
  }

  /** Her kare: kalkan sim durumundan sürülür. (px, py, pz) oyuncu, time = renderer saati. */
  sync(alive: boolean, px: number, py: number, pz: number, shieldTimer: number, time: number, halfSpan: number, halfLen: number): void {
    this.syncShield(alive, px, py, pz, shieldTimer, time, halfSpan, halfLen);
  }

  /** Perde altı ilk çizim */
  warm(w: WarmDraw): void {
    w.open(this.shieldRoot);
  }

  /** Menü / oyun dışı: hepsini gizler. */
  clear(): void {
    this.shieldRoot.setEnabled(false);
  }

  dispose(): void {
    this.shieldMat.dispose();
    this.shieldSphere.dispose();
    this.shieldRoot.dispose();
  }

  /** halfSpan / halfLen: uçağın ekranda görünen yarı kanat açıklığı ve yarı boyu (birim); kalkan bütün gövdeyi sarar */
  private syncShield(alive: boolean, x: number, y: number, z: number, timer: number, time: number, halfSpan: number, halfLen: number): void {
    const a = alive ? shieldAlpha(timer, time) : 0;
    if (a <= 0) {
      this.shieldRoot.setEnabled(false);
      return;
    }
    this.shieldRoot.setEnabled(true);
    this.shieldRoot.position.set(x, y, z);
    const pulse = 1 + 0.04 * Math.sin(time * 6);
    // elipsoid uçağın eksenlerine oturur (dönmez: dönseydi kanat uçları kalkan dışına çıkardı)
    this.shieldRoot.scaling.set((halfSpan + SHIELD_PAD) * pulse, SHIELD_HALF_H * pulse, (halfLen + SHIELD_PAD) * pulse);
    this.shieldMat.alpha = 0.55 * a;
  }
}
