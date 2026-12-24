import type { GroundKind } from '@gokpence/shared';
import { groundLookUniform } from './groundLook';
import type { Camera } from '@babylonjs/core/Cameras/camera';
import { Constants } from '@babylonjs/core/Engines/constants';
import { Effect } from '@babylonjs/core/Materials/effect';
import type { ImageProcessingConfiguration } from '@babylonjs/core/Materials/imageProcessingConfiguration';
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture';
import { RenderTargetTexture } from '@babylonjs/core/Materials/Textures/renderTargetTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import { Color4 } from '@babylonjs/core/Maths/math.color';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import type { Scene } from '@babylonjs/core/scene';
import { GROUND_L, GROUND_W, NOISE_N, PARCEL_COLS, PARCEL_ROWS, ZONE_N, generateNoisePack, type GroundData } from './groundLayout';
import { GROUND_EXPOSURE, GROUND_FRAGMENT, GROUND_VERTEX, groundUniforms } from './groundShader';

export { GROUND_EXPOSURE, GROUND_PALETTE } from './groundShader';

/**
 * Prosedürel kara zemini (dış doku dosyası yok).
 *
 * Parça başına, TEPEDEN DÜZ (eğiksiz) bir "albedo" dokusu tek geçişte çizilir: tam ekran bir dörtgen,
 * zemin shader'ı (groundShader.ts). Pişirme (terrain.ts) bu dokuyu zemin ağının üstüne boyar; ışık, gölge,
 * dekor ve BAKE_LEAN eğikliği pişirmede olduğu gibi çalışır. Albedo hedefi tüm parçalarda paylaşılır (tek RT).
 *
 * Shader girdileri:
 *  - kıyı çizgisi: coastX analitik (faz uniform'ları; dünya z'si büyüdükçe kesinlik kaybolmasın diye
 *    sin(a + k·y) açılımı ile). Böylece kumsal/ıslak kum sınırı suyun kıyı köpüğü ile aynı çizgidir.
 *  - uTerr: CPU'da coastHeight'tan hesaplanan hillshade, vadi AO, eğim, yükseklik.
 *  - uZone: köy / maki / toprak / ton alanları (terrain.ts ile aynı fbm).
 *  - uParcel: tarla parselleri tablosu (dekor yerleşimiyle ortak, bkz. groundLayout.ts).
 *  - uNoise: tek döşenebilir gürültü paketi (çalışma anında üretilir) farklı ölçek ve dönüşlerle okunur.
 */

/** albedo çözünürlüğü (dünya birimi başına piksel); pişirme 28 px/birim */
export const ALBEDO_PX = 20;

/** pişirmede vinyet yerine uygulanan sabit çarpan: vinyetin görünür şeritteki (|x| <= 12) ortalaması, haritaların genel tonu değişmesin */
const BAKE_VIGNETTE_MEAN = 0.86;
/**
 * Ekran vinyetini pişirme boyunca düzler; geri yükleyen fonksiyonu döndürür. Telefonda (LDR) görüntü işleme malzemelerde
 * çalışır ve vinyet o an çizilen HEDEFİN kenarlarını karartır: pişirmede bu, parça dokusunun kendisiydi. Alt kenarda pay 0,5,
 * üstte 3 birim olduğundan komşu iki parça ortak kenarda farklı kararıyor, düz çizgi görünüyordu (en çok koyu nehirde).
 * Merkez uzağa atılınca vinyet her pikselde sıfırlanır, yalnız renk çarpanı kalır. `vignetteEnabled` kapatılmaz: tüm
 * malzemeleri kirletip yeniden derletir; bu alanlar yalnız uniform'dur.
 */
export function flattenVignette(ip: ImageProcessingConfiguration): () => void {
  const { vignetteCenterY, vignetteColor } = ip;
  ip.vignetteCenterY = 1000;
  ip.vignetteColor = new Color4(BAKE_VIGNETTE_MEAN, BAKE_VIGNETTE_MEAN, BAKE_VIGNETTE_MEAN, 0);
  return () => {
    ip.vignetteCenterY = vignetteCenterY;
    ip.vignetteColor = vignetteColor;
  };
}

Effect.ShadersStore['gkGroundVertexShader'] = GROUND_VERTEX;
Effect.ShadersStore['gkGroundFragmentShader'] = GROUND_FRAGMENT;

export class GroundAlbedo {
  /** her parça için yeniden çizilen paylaşımlı albedo hedefi (yalnızca pişirme sırasında kullanılır) */
  readonly rt: RenderTargetTexture;
  private mat: ShaderMaterial;
  private quad: Mesh;
  private noise: RawTexture;
  private terr: RawTexture;
  private zone: RawTexture;
  private parcel: RawTexture;

  constructor(scene: Scene, camera: Camera, layer: number) {
    const engine = scene.getEngine();
    const caps = engine.getCaps();
    // 8 bit albedo, ışık bölümü ve pişirme kısması sonrası koyu tonlarda bantlanır: destek varsa yarım kesinlikli
    const half = caps.textureHalfFloatRender && caps.textureHalfFloatLinearFiltering;
    this.noise = RawTexture.CreateRGBATexture(generateNoisePack(), NOISE_N, NOISE_N, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE);
    this.noise.wrapU = Texture.WRAP_ADDRESSMODE;
    this.noise.wrapV = Texture.WRAP_ADDRESSMODE;
    this.terr = RawTexture.CreateRGBATexture(new Uint8Array(GROUND_W * GROUND_L * 4), GROUND_W, GROUND_L, scene, false, false, Texture.BILINEAR_SAMPLINGMODE);
    this.zone = RawTexture.CreateRGBATexture(new Uint8Array(ZONE_N * ZONE_N * 4), ZONE_N, ZONE_N, scene, false, false, Texture.BILINEAR_SAMPLINGMODE);
    this.parcel = RawTexture.CreateRGBATexture(
      new Uint8Array(2 * PARCEL_COLS * PARCEL_ROWS * 4),
      2 * PARCEL_COLS,
      PARCEL_ROWS,
      scene,
      false,
      false,
      Texture.NEAREST_SAMPLINGMODE,
    );
    for (const t of [this.terr, this.zone, this.parcel]) {
      t.wrapU = Texture.CLAMP_ADDRESSMODE;
      t.wrapV = Texture.CLAMP_ADDRESSMODE;
    }

    this.rt = new RenderTargetTexture(
      'groundAlbedo',
      { width: GROUND_W * ALBEDO_PX, height: GROUND_L * ALBEDO_PX },
      scene,
      {
        generateMipMaps: false,
        generateDepthBuffer: false,
        doNotChangeAspectRatio: true,
        type: half ? Constants.TEXTURETYPE_HALF_FLOAT : Constants.TEXTURETYPE_UNSIGNED_BYTE,
        samplingMode: Texture.BILINEAR_SAMPLINGMODE,
      },
    );
    this.rt.wrapU = Texture.CLAMP_ADDRESSMODE;
    this.rt.wrapV = Texture.CLAMP_ADDRESSMODE;
    this.rt.refreshRate = RenderTargetTexture.REFRESHRATE_RENDER_ONCE;
    this.rt.activeCamera = camera;

    this.mat = new ShaderMaterial('groundAlbedoMat', scene, { vertex: 'gkGround', fragment: 'gkGround' }, {
      attributes: ['position', 'uv'],
      uniforms: ['uCoast', 'uKey', 'uKeyN', 'uIsl', 'uGrade', 'uC0', 'uC1', 'uC2', 'uR0', 'uR1', 'uNOa', 'uNOb', 'uZoff', 'uLane', 'uPlaza', 'uFeat', 'uFeatB', 'uDetail', 'uGnd', 'uLight', 'uTone'],
      samplers: ['uNoise', 'uTerr', 'uZone', 'uParcel'],
    });
    this.mat.backFaceCulling = false;
    this.mat.setTexture('uNoise', this.noise);
    this.mat.setTexture('uTerr', this.terr);
    this.mat.setTexture('uZone', this.zone);
    this.mat.setTexture('uParcel', this.parcel);

    // tüm hedefi kaplayan dörtgen (köşe shader'ı kamerayı yok sayar)
    this.quad = new Mesh('groundAlbedoQuad', scene);
    const vd = new VertexData();
    vd.positions = [-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1];
    vd.uvs = [0, 0, 1, 0, 1, 1, 0, 1];
    vd.indices = [0, 1, 2, 0, 2, 3];
    vd.applyToMesh(this.quad);
    this.quad.material = this.mat;
    this.quad.isPickable = false;
    this.quad.alwaysSelectAsActiveMesh = true;
    this.quad.layerMask = layer;
    this.rt.renderList = [this.quad];
  }

  /** Shader derlendi mi, hedef çizilebilir mi? */
  isReady(): boolean {
    return this.mat.isReady(this.quad) && this.rt.isReadyForRendering();
  }

  /**
   * Parçanın albedo girdilerini yükler; `strips` 1 ise dokuyu hemen çizer, değilse çağıran strip() ile kare kare çizer.
   * @param invLight 1 / (zemine düşen toplam ışık), kanal başına. Çıkış gama uzayı albedodur (shader sonu).
   * @param detail   [çimen, kum, çakıl] detay şiddeti (1 = varsayılan)
   * @param bakeScale pişirme ışık kısması S (terrain.ts BAKE_LIGHT_SCALE); ekran doğrusal değeri = renk × pozlama
   * @param grade    hava tonu: rgb çarpanı + doygunluk (gökyüzü teması; [1,1,1,1] = gün ışığı)
   * @param ground   harita zemini (MapTheme.ground, groundLook.ts)
   * @param landKind biyom zemini (shader uDetail.w): 1 Bozkır (hafif yanık izleri, açık setli tuzla), 2 Orman-Dağ (nemli çayır), 0 diğer
   */
  render(
    data: GroundData,
    invLight: [number, number, number],
    detail: [number, number, number],
    bakeScale: number,
    grade: readonly [number, number, number, number] = [1, 1, 1, 1],
    landKind: 0 | 1 | 2 = 0,
    strips = 1,
    ground?: GroundKind,
  ): void {
    this.terr.update(data.terr);
    this.zone.update(data.zone);
    this.parcel.update(data.parcel);
    const m = this.mat;
    const u = groundUniforms(data);
    m.setVector3('uCoast', u.uCoast);
    m.setArray2('uKey', u.uKey);
    m.setFloat('uKeyN', u.uKeyN);
    m.setArray4('uIsl', u.uIsl);
    m.setArray4('uFeat', u.uFeat);
    m.setArray4('uFeatB', u.uFeatB);
    m.setVector4('uGrade', { x: grade[0], y: grade[1], z: grade[2], w: grade[3] });
    m.setVector2('uC0', u.uC0);
    m.setVector2('uC1', u.uC1);
    m.setVector2('uC2', u.uC2);
    m.setVector2('uR0', u.uR0);
    m.setVector2('uR1', u.uR1);
    m.setVector4('uNOa', u.uNOa);
    m.setVector4('uNOb', u.uNOb);
    m.setFloat('uZoff', u.uZoff);
    m.setArray4('uLane', u.uLane);
    m.setArray4('uPlaza', u.uPlaza);
    m.setVector4('uDetail', { x: detail[0], y: detail[1], z: detail[2], w: landKind });
    m.setArray4('uGnd', groundLookUniform(ground));
    m.setVector3('uLight', { x: invLight[0], y: invLight[1], z: invLight[2] });
    m.setVector2('uTone', { x: GROUND_EXPOSURE, y: bakeScale });
    if (strips <= 1) this.rt.render();
  }

  /** Hedefin i / n yatay şeridini çizer. Aynı dörtgen makasla kırpılır: pikseller tek seferlik çizimle aynıdır, dikiş olmaz. */
  strip(i: number, n: number): void {
    const { width, height } = this.rt.getSize();
    const y0 = Math.floor((i * height) / n);
    const engine = this.rt.getScene()!.getEngine();
    engine.enableScissor(0, y0, width, Math.floor(((i + 1) * height) / n) - y0);
    this.rt.skipInitialClear = i > 0;
    this.rt.render();
    this.rt.skipInitialClear = false;
    engine.disableScissor();
  }

  dispose(): void {
    this.rt.dispose();
    this.quad.dispose();
    this.mat.dispose();
    for (const t of [this.noise, this.terr, this.zone, this.parcel]) t.dispose();
  }
}
