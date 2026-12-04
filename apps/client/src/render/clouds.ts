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
      const c = { mesh, base: 0 };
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

  update(anchorZ: number, density: number): void {
    for (const c of this.clouds) {
      if (c.mesh.position.z < anchorZ - 30) this.place(c, c.mesh.position.z + SPAN);
    }
    if (density !== this.density) {
      this.density = density;
      for (const c of this.clouds) c.mesh.isVisible = density > 0.01;
      for (const m of this.mats) m.alpha = Math.min(1.4, density) * 0.55;
    }
  }
}
