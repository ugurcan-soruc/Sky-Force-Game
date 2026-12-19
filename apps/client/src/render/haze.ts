import { Effect } from '@babylonjs/core/Materials/effect';
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import type { Color3 } from '@babylonjs/core/Maths/math.color';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import type { Scene } from '@babylonjs/core/scene';

/**
 * Alçak pus: kamerayı izleyen tek yatay ızgara, dekorun ve alçak bulutların üstünde, uçuş irtifasının altında.
 * Sahne sisi kapalı (PBR sisi GLB'leri beyazlatıyordu), bu yüzden "sis" bu katmandır: zemin, deniz ve dekor
 * sis rengine çekilir; hava birimleri, mermiler ve efektler üstte kalıp net görünür. Kara/deniz düşmanlarının
 * çevresi açılır (alfa köşe başına hesaplanır: tam ekran parça maliyeti tek saydam dörtgen kadar).
 */
export const HAZE_Y = 5.5;
/** en çok bu kadar kara/deniz düşmanının çevresi açılır */
export const HAZE_HOLES = 32;
/** açıklık yumuşak kenarı: yarıçapın bu kadar dışında başlar, bu kadar dışında tam pus */
const HOLE_IN = 1;
const HOLE_OUT = 4.5;

const VERTEX = /* glsl */ `
precision highp float;
attribute vec3 position;
uniform mat4 world;
uniform mat4 viewProjection;
uniform vec4 uCfg;
uniform vec4 uHoles[${HAZE_HOLES}];
varying float vA;
void main() {
  vec4 wp = world * vec4(position, 1.0);
  float clear = 1.0;
  for (int i = 0; i < ${HAZE_HOLES}; i++) {
    if (float(i) >= uCfg.w) break;
    vec4 h = uHoles[i];
    clear = min(clear, smoothstep(h.z + ${HOLE_IN.toFixed(1)}, h.z + ${HOLE_OUT.toFixed(1)}, length(wp.xz - h.xy)));
  }
  float t = uCfg.y;
  // dünyaya bağlı yavaş kayan yamalar; ekranın üstü (uzak) ve kenarları daha yoğun
  float n = 0.5 + 0.25 * sin(wp.x * 0.21 + wp.z * 0.07 + t * 0.11) + 0.25 * sin(wp.z * 0.17 - wp.x * 0.05 - t * 0.07);
  float far = smoothstep(4.0, 30.0, wp.z - uCfg.z);
  float side = smoothstep(9.0, 20.0, abs(wp.x));
  vA = uCfg.x * (0.7 + 0.4 * n + 0.45 * far + 0.3 * side) * clear;
  gl_Position = viewProjection * wp;
}
`;

const FRAGMENT = /* glsl */ `
precision highp float;
uniform vec3 uColor;
varying float vA;
void main() {
  gl_FragColor = vec4(uColor, clamp(vA, 0.0, 0.8));
}
`;

Effect.ShadersStore['gkHazeVertexShader'] = VERTEX;
Effect.ShadersStore['gkHazeFragmentShader'] = FRAGMENT;

export class Haze {
  private readonly mesh: Mesh;
  private readonly mat: ShaderMaterial;
  /** x, z, yarıçap, 0 (vec4 başına bir açıklık) */
  readonly holes = new Array<number>(HAZE_HOLES * 4).fill(0);
  holeN = 0;

  constructor(scene: Scene) {
    // 70 x 100 birim, ~2 birimlik hücre (~1800 köşe): kameranın uçuş alanı görünümünü her oranda kaplar
    this.mesh = MeshBuilder.CreateGround('haze', { width: 70, height: 100, subdivisionsX: 35, subdivisionsY: 50 }, scene);
    this.mesh.isPickable = false;
    this.mesh.alwaysSelectAsActiveMesh = true;
    this.mat = new ShaderMaterial('hazeMat', scene, { vertex: 'gkHaze', fragment: 'gkHaze' }, {
      attributes: ['position'],
      uniforms: ['world', 'viewProjection', 'uCfg', 'uHoles', 'uColor'],
      needAlphaBlending: true,
    });
    this.mat.backFaceCulling = false;
    // derinlik yazmaz: sonra çizilen alçak saydamlar (patlama, duman, bulut, mermi) pusun altında kalsa da görünür
    this.mat.disableDepthWrite = true;
    this.mesh.material = this.mat;
    // zemin izleri (yakıt lekesi/yanık, 2) üstünde; duman/alev (3, 4), mermi ve efektler pusun üstünde çizilir
    this.mesh.alphaIndex = 2;
    this.mesh.setEnabled(false);
  }

  /** alpha 0 → kapalı (çizilmez). cz: ekran merkezinin z'si. */
  update(alpha: number, cz: number, time: number, color: Color3): void {
    const on = alpha > 0.001;
    if (this.mesh.isEnabled() !== on) this.mesh.setEnabled(on);
    if (!on) return;
    this.mesh.position.set(0, HAZE_Y, cz + 6);
    this.mat.setVector4('uCfg', { x: alpha, y: time, z: cz, w: this.holeN });
    this.mat.setArray4('uHoles', this.holes);
    this.mat.setColor3('uColor', color);
  }
}
