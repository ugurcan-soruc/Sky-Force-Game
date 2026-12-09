import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import type { Scene } from '@babylonjs/core/scene';
import { Rng } from '@gokpence/shared';
import { puffTexture } from './textures';

/**
 * İnce bulutlar. Çoğu uçağın ALTINDA (irtifa hissi verir, oyunu kapatmaz),
 * birkaçı ekran kenarlarında üstte. Yoğunluk 0 → tamamen kapalı (geliştirici panelinden).
 */
interface Cloud {
  mesh: Mesh;
  base: number;
  /** düşman/oyuncu üstünden geçerken solan görünürlük (0..1; yumuşak geçiş) */
  vis: number;
}

/** bulut alfa tavanı: yoğun hava (kapalı/fırtına) düşmanı örtmesin */
export const CLOUD_ALPHA_MAX = 0.62;
/** düşmanın üstündeki bulutun en düşük görünürlüğü */
export const CLOUD_MIN_VIS = 0.1;
/** bulut düzleminin düşmanı örten etkin yarıçapı: ölçek x bu */
const CLOUD_HIT = 0.42;
/** düşmanın kenarından bu kadar pay (dünya birimi) */
const CLOUD_PAD = 2.2;

/**
 * Bulutun (merkez, yarı boyut) altındaki/üstündeki işaret noktalarından (x, z çiftleri) birini örtüp örtmediği:
 * örtüyorsa en düşük görünürlük (CLOUD_MIN_VIS), değilse 1. Saf hesap (birim testli).
 */
export function cloudTargetVisibility(cx: number, cz: number, halfW: number, halfD: number, pts: ArrayLike<number>, n: number): number {
  // düzlem rastgele yönde döner: yönden bağımsız, uzun kenara göre daire
  const r = Math.max(halfW, halfD) * CLOUD_HIT * 2 + CLOUD_PAD;
  const r2 = r * r;
  for (let i = 0; i < n; i++) {
    const dx = pts[i * 2]! - cx;
    const dz = pts[i * 2 + 1]! - cz;
    if (dx * dx + dz * dz < r2) return CLOUD_MIN_VIS;
  }
  return 1;
}

const SPAN = 180;

export class Clouds {
  private clouds: Cloud[] = [];
  private rng = new Rng(77);
  private mats: StandardMaterial[] = [];
  private density = -1;

  constructor(private scene: Scene) {
    for (let i = 0; i < 3; i++) {
      const tex = puffTexture(scene, `cloudTx${i}`, 11 + i * 17, 256);
      const m = new StandardMaterial(`cloudMat${i}`, scene);
      m.diffuseTexture = tex;
      m.opacityTexture = tex;
      m.emissiveColor = new Color3(0.92, 0.95, 1);
      m.diffuseColor = new Color3(1, 1, 1);
      m.specularColor = Color3.Black();
      m.disableLighting = true;
      m.backFaceCulling = false;
      m.useAlphaFromDiffuseTexture = false;
      this.mats.push(m);
    }
    for (let i = 0; i < 14; i++) {
      const mesh = MeshBuilder.CreatePlane(`cloud${i}`, { size: 1 }, scene);
      mesh.rotation.x = Math.PI / 2;
      mesh.isPickable = false;
      mesh.material = this.mats[i % 3]!;
      const c = { mesh, base: 0, vis: 1 };
      this.place(c, i * (SPAN / 14) - 30);
      this.clouds.push(c);
    }
  }

  private place(c: Cloud, z: number): void {
    const high = this.rng.next() < 0.3;
    const side = this.rng.next() < 0.5 ? -1 : 1;
    // alçak bulutlar ortayı boş bırakır, yüksekler yalnızca kenarda
    const lowX = side * (4 + this.rng.next() * 20);
    c.mesh.position.set(high ? side * (12 + this.rng.next() * 14) : lowX, high ? 12 + this.rng.next() * 3 : 3.2 + this.rng.next() * 1.2, z);
    const s = 6 + this.rng.next() * 8;
    c.mesh.scaling.set(s, s * (0.6 + this.rng.next() * 0.3), 1);
    c.mesh.rotation.y = this.rng.next() * Math.PI * 2;
    c.base = high ? 0.5 : 0.8;
  }

  /** Bulut rengi (gökyüzü teması: gün batımında turuncu, fırtınada kurşuni). */
  setTint(c: readonly [number, number, number]): void {
    for (const m of this.mats) m.emissiveColor.set(c[0], c[1], c[2]);
  }

  /**
   * occ: düşman/oyuncu konumları (x, z çiftleri, n adet); üstlerindeki bulut solar, böylece hiçbir hedef örtülmez.
   * dt: yumuşak geçiş için kare süresi (0 = anında).
   */
  update(anchorZ: number, density: number, dt = 0, occ?: ArrayLike<number>, occN = 0): void {
    const k = dt > 0 ? Math.min(1, dt * 5) : 1;
    for (const c of this.clouds) {
      if (c.mesh.position.z < anchorZ - 30) {
        this.place(c, c.mesh.position.z + SPAN);
        c.vis = 1;
      }
      const target = occ && occN > 0 ? cloudTargetVisibility(c.mesh.position.x, c.mesh.position.z, c.mesh.scaling.x * 0.5, c.mesh.scaling.y * 0.5, occ, occN) : 1;
      c.vis += (target - c.vis) * k;
      c.mesh.visibility = c.vis;
    }
    if (density !== this.density) {
      this.density = density;
      for (const c of this.clouds) c.mesh.isVisible = density > 0.01;
      for (const m of this.mats) m.alpha = Math.min(CLOUD_ALPHA_MAX, Math.min(1.4, density) * 0.55);
    }
  }
}
