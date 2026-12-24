import { Constants } from '@babylonjs/core/Engines/constants';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import { coastHeight, type Hazard } from '@gokpence/shared';
import type { Fx } from './fx';
import { radialTexture, type FxTextures } from './textures';

/**
 * Yer/ışın tehlikesi görselleri (World.hazards). Her kare havuzlu mesh'ler güncellenir; kare başına yeni nesne yok
 * (havuz yalnız ilk kez dolarken, üst sınıra kadar büyür). Uyarı [warnAt, onAt): hasarsız işaret; etkin [onAt, offAt].
 */

/** blast ring dokusunda halkanın tepe yarıçapı (doku yarı eninin oranı, bkz. textures.ts `ring`) */
const RING_PEAK = 0.86;
/** halka düzlemi kenarı = yarıçap x bu (tepe tam yarıçapa otursun) */
const RING_SIZE = 2 / RING_PEAK;
/** havuz üst sınırları (sim: boss başına en çok 4 blast, 1 ışın) */
const BLAST_CAP = 8;
const BEAM_CAP = 3;
/** açılışta kurulan (tek boss'un en çoğu) */
const BLAST_WARM = 4;
const BEAM_WARM = 1;
/** ışın şeridinin ekran altına uzanışı: çapaya göre z (alt kenarın altı) */
const BEAM_BOTTOM_DZ = -14;
/** uyarıdaki dikey kesik desen periyodu (dünya birimi) */
const DASH_LEN = 5;
/** etkin ışındaki akış deseninin periyodu */
const FLOW_LEN = 4;
/** blast işaretinin zeminden yüksekliği */
const DECAL_LIFT = 0.14;
/** zemin yüksekliği örnek noktaları (merkez + çember üstü): yamaçta işaret toprağa gömülmesin */
const RING_SAMPLES = 6;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Uyarı ilerlemesi 0..1: warnAt'ta 0, onAt'ta 1 (saf hesap; sim `World.frame` ölçeği). */
export function warnProgress(frame: number, warnAt: number, onAt: number): number {
  return clamp01((frame - warnAt) / Math.max(1, onAt - warnAt));
}

/** Evre: 0 uyarı, 1 etkin, 2 bitti (offAt kapsayıcıdır). */
export function hazardPhase(frame: number, onAt: number, offAt: number): 0 | 1 | 2 {
  return frame < onAt ? 0 : frame <= offAt ? 1 : 2;
}

interface BlastSlot {
  h: Hazard | null;
  stamp: number;
  /** etkinleşme patlaması oynadı */
  fired: boolean;
  root: TransformNode;
  ring: Mesh;
  ringMat: StandardMaterial;
  /** koyu dış çerçeve (açık kum/kasaba üstünde uyarı halkası okunsun) */
  rim: Mesh;
  rimMat: StandardMaterial;
  inner: Mesh;
  innerMat: StandardMaterial;
  fill: Mesh;
  fillMat: StandardMaterial;
  core: Mesh;
  coreMat: StandardMaterial;
}

interface BeamSlot {
  h: Hazard | null;
  stamp: number;
  root: TransformNode;
  strip: Mesh;
  warnMat: StandardMaterial;
  warnTex: Texture;
  beamMat: StandardMaterial;
  beamTex: Texture;
  head: Mesh;
  headMat: StandardMaterial;
  beam: Mesh;
}

function flatPlane(scene: Scene, name: string, parent: TransformNode): Mesh {
  const m = MeshBuilder.CreatePlane(name, { size: 1 }, scene);
  m.rotation.x = Math.PI / 2;
  m.parent = parent;
  m.isPickable = false;
  return m;
}

function hazardMat(scene: Scene, name: string, tex: Texture, add: boolean, color: Color3): StandardMaterial {
  const mat = new StandardMaterial(name, scene);
  mat.diffuseColor = Color3.Black();
  mat.specularColor = Color3.Black();
  mat.emissiveColor = color;
  mat.diffuseTexture = tex;
  mat.opacityTexture = tex;
  mat.disableLighting = true;
  mat.backFaceCulling = false;
  mat.fogEnabled = false;
  if (add) mat.alphaMode = Constants.ALPHA_ADD;
  return mat;
}

/** Işın uyarı dokusu: soluk dolgu, parlak kenar çizgileri, kesik (dikey) çizgi deseni. v ekseninde döşenir. */
export function beamWarnTexture(scene: Scene): DynamicTexture {
  const t = new DynamicTexture('tx_hz_warn', { width: 64, height: 64 }, scene, true);
  const ctx = t.getContext() as CanvasRenderingContext2D;
  ctx.clearRect(0, 0, 64, 64);
  ctx.fillStyle = 'rgba(255,70,120,0.16)';
  ctx.fillRect(0, 0, 64, 64);
  // kenar çizgileri ve orta çizgi yalnız dash içinde (üst %62), geri kalan boşluk
  ctx.fillStyle = 'rgba(255,110,150,0.95)';
  ctx.fillRect(0, 0, 5, 40);
  ctx.fillRect(59, 0, 5, 40);
  ctx.fillStyle = 'rgba(255,150,180,0.55)';
  ctx.fillRect(29, 0, 6, 40);
  t.hasAlpha = true;
  t.update();
  t.wrapU = Texture.CLAMP_ADDRESSMODE;
  t.wrapV = Texture.WRAP_ADDRESSMODE;
  return t;
}

/** Etkin ışın dokusu: ortada beyaz çekirdek, kenara doğru düşman mermisi paleti (magenta-pembe); hafif enine bantlar akar. */
function beamTexture(scene: Scene): DynamicTexture {
  const t = new DynamicTexture('tx_hz_beam', { width: 64, height: 64 }, scene, true);
  const ctx = t.getContext() as CanvasRenderingContext2D;
  ctx.clearRect(0, 0, 64, 64);
  const g = ctx.createLinearGradient(0, 0, 64, 0);
  g.addColorStop(0, 'rgba(255,40,140,0)');
  g.addColorStop(0.14, 'rgba(255,60,160,0.7)');
  g.addColorStop(0.34, 'rgba(255,170,215,0.95)');
  g.addColorStop(0.45, 'rgba(255,255,255,1)');
  g.addColorStop(0.55, 'rgba(255,255,255,1)');
  g.addColorStop(0.66, 'rgba(255,170,215,0.95)');
  g.addColorStop(0.86, 'rgba(255,60,160,0.7)');
  g.addColorStop(1, 'rgba(255,40,140,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  // akış bantları: iki yumuşak koyu şerit (v boyunca tekrarlanır)
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(0, 10, 64, 8);
  ctx.fillRect(0, 40, 64, 5);
  ctx.globalCompositeOperation = 'source-over';
  t.hasAlpha = true;
  t.update();
  t.wrapU = Texture.CLAMP_ADDRESSMODE;
  t.wrapV = Texture.WRAP_ADDRESSMODE;
  return t;
}

export class HazardFx {
  private blasts: BlastSlot[] = [];
  private beams: BeamSlot[] = [];
  private stamp = 0;
  private any = false;
  private readonly fillTex: Texture;
  private readonly coreTex: Texture;
  private readonly tmp = new Vector3();
  private readonly cosT = new Float32Array(RING_SAMPLES);
  private readonly sinT = new Float32Array(RING_SAMPLES);

  /** kick: renderer'ın üst sınırlı kamera sarsıntısı (etkin blast patlaması) */
  constructor(
    private scene: Scene,
    private tx: FxTextures,
    private fx: Fx,
    private kick: (amount: number) => void,
  ) {
    // bölge dolgusu: kenarı tanımlı, içi soluk
    this.fillTex = radialTexture(scene, 'tx_hz_fill', [
      [0, 'rgba(255,255,255,0.1)'],
      [0.7, 'rgba(255,255,255,0.26)'],
      [0.93, 'rgba(255,255,255,0.5)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    // etkin patlama diski: beyaz-sıcak merkez, turuncu, kırmızı kenar
    this.coreTex = radialTexture(scene, 'tx_hz_core', [
      [0, 'rgba(255,255,255,1)'],
      [0.35, 'rgba(255,232,175,0.95)'],
      [0.75, 'rgba(255,150,60,0.85)'],
      [0.95, 'rgba(255,70,40,0.6)'],
      [1, 'rgba(255,40,40,0)'],
    ]);
    for (let i = 0; i < RING_SAMPLES; i++) {
      const a = (i / RING_SAMPLES) * Math.PI * 2;
      this.cosT[i] = Math.cos(a);
      this.sinT[i] = Math.sin(a);
    }
    // havuzlar açılışta dolar: oyunda her yeni malzeme bütün ağları kirletiyordu (2-7 boss'unun ilk 4'lü salvosu telefon
    // hızında tek karede ~65 ms). Fazlası gerekirse yine istendiğinde kurulur.
    for (let i = 0; i < BLAST_WARM; i++) this.blasts.push(this.makeBlast());
    for (let i = 0; i < BEAM_WARM; i++) this.beams.push(this.makeBeam());
  }

  /** Perde altı ilk çizim (WarmDraw) için türün boş duran ilk işareti */
  warmRoots(blast: boolean, beam: boolean): TransformNode[] {
    const roots: TransformNode[] = [];
    const b = blast ? this.blasts[0] : undefined;
    if (b && !b.h) roots.push(b.root);
    const r = beam ? this.beams[0] : undefined;
    if (r && !r.h) {
      roots.push(r.root);
      r.warnTex.vScale = r.beamTex.vScale = 2;
    }
    // kullanımdaki gibi eşit olmayan ölçek ve döşenmiş doku (ayrı shader varyantları); her kullanımda yeniden yazılır
    for (const root of roots) for (const m of root.getChildMeshes()) m.scaling.set(2, 2, 1);
    return roots;
  }

  /** Menü / oyun dışı: tüm işaretleri gizler. */
  clear(): void {
    if (!this.any) return;
    this.any = false;
    for (const s of this.blasts) if (s.h) this.freeBlast(s);
    for (const s of this.beams) if (s.h) this.freeBeam(s);
  }

  /**
   * Her kare: hazard başına havuz öğesi (nesne kimliğiyle eşlenir). anchorZ = World.scroll (ışın topRel'i buna göredir),
   * beamY = ışının çizildiği irtifa (oyuncu uçuş düzlemi), time = renderer saati (titreşim/akış).
   */
  sync(list: readonly Hazard[], frame: number, anchorZ: number, beamY: number, time: number): void {
    if (list.length === 0) {
      this.clear();
      return;
    }
    this.any = true;
    this.stamp++;
    for (let i = 0; i < list.length; i++) {
      const h = list[i]!;
      const phase = hazardPhase(frame, h.onAt, h.offAt);
      if (phase === 2) continue;
      const k = warnProgress(frame, h.warnAt, h.onAt);
      if (h.kind === 'blast') this.updateBlast(h, phase, k, time);
      else this.updateBeam(h, phase, k, anchorZ, beamY, time);
    }
    for (const s of this.blasts) if (s.h && s.stamp !== this.stamp) this.freeBlast(s);
    for (const s of this.beams) if (s.h && s.stamp !== this.stamp) this.freeBeam(s);
  }

  // ---------------------------------------------------------------- blast

  private makeBlast(): BlastSlot {
    const s = this.scene;
    const n = this.blasts.length;
    const root = new TransformNode(`hzBlast${n}`, s);
    const warn = new Color3(1, 0.3, 0.1);
    const ring = flatPlane(s, 'hzRing', root);
    const ringMat = hazardMat(s, 'hzRingMat', this.tx.ring, false, warn);
    const rim = flatPlane(s, 'hzRim', root);
    const rimMat = hazardMat(s, 'hzRimMat', this.tx.ring, false, new Color3(0.05, 0.005, 0.003));
    const inner = flatPlane(s, 'hzInner', root);
    const innerMat = hazardMat(s, 'hzInnerMat', this.tx.ring, false, new Color3(1, 0.55, 0.2));
    const fill = flatPlane(s, 'hzFill', root);
    const fillMat = hazardMat(s, 'hzFillMat', this.fillTex, false, new Color3(1, 0.2, 0.1));
    const core = flatPlane(s, 'hzCore', root);
    const coreMat = hazardMat(s, 'hzCoreMat', this.coreTex, true, new Color3(1.25, 1.1, 1));
    // zemin kaplaması gibi çizilir (bölge işaretiyle aynı derinlik kayması): düşman/oyuncu üstte kalır
    for (const [m, mat, off] of [[ring, ringMat, -6], [inner, innerMat, -7], [fill, fillMat, -5], [core, coreMat, -8], [rim, rimMat, -4]] as const) {
      mat.zOffset = off;
      m.material = mat;
    }
    // sıra: dolgu altta, halkalar üstünde
    fill.position.y = 0;
    rim.position.y = 0.01;
    ring.position.y = 0.02;
    inner.position.y = 0.03;
    core.position.y = 0.04;
    root.setEnabled(false);
    return { h: null, stamp: 0, fired: false, root, ring, ringMat, rim, rimMat, inner, innerMat, fill, fillMat, core, coreMat };
  }

  private takeBlast(h: Hazard): BlastSlot | null {
    let free: BlastSlot | null = null;
    for (const s of this.blasts) {
      if (s.h === h) return s;
      if (!free && s.h === null) free = s;
    }
    if (!free) {
      if (this.blasts.length >= BLAST_CAP) return null;
      free = this.makeBlast();
      this.blasts.push(free);
    }
    free.h = h;
    free.fired = false;
    free.root.setEnabled(true);
    return free;
  }

  private freeBlast(s: BlastSlot): void {
    s.h = null;
    s.root.setEnabled(false);
  }

  /** Daire çevresindeki en yüksek zemin (zone işaretiyle aynı yaklaşım) + küçük pay; deniz üstünde 0,14. */
  private groundTop(x: number, z: number, r: number): number {
    let top = Math.max(0, coastHeight(x, z));
    for (let i = 0; i < RING_SAMPLES; i++) top = Math.max(top, coastHeight(x + this.cosT[i]! * r, z + this.sinT[i]! * r));
    return top + DECAL_LIFT;
  }

  private updateBlast(h: Extract<Hazard, { kind: 'blast' }>, phase: 0 | 1, k: number, time: number): void {
    const s = this.takeBlast(h);
    if (!s) return;
    s.stamp = this.stamp;
    const r = h.r;
    s.root.position.set(h.x, this.groundTop(h.x, h.z, r), h.z);
    if (phase === 0) {
      // uyarı: sabit dış halka + dıştan içe daralan ikinci halka + giderek koyulaşan dolgu; son çeyrekte yanıp söner
      const blink = k > 0.75 && Math.sin(time * 34) < 0 ? 0.55 : 1;
      s.core.setEnabled(false);
      s.ring.setEnabled(true);
      s.ring.scaling.set(r * RING_SIZE, r * RING_SIZE, 1);
      s.ringMat.alpha = (0.72 + 0.28 * k) * blink;
      s.rim.setEnabled(true);
      s.rim.scaling.set(r * RING_SIZE * 1.05, r * RING_SIZE * 1.05, 1);
      s.rimMat.alpha = 0.7 * blink;
      const ir = r * (1 - k);
      s.inner.setEnabled(ir > 0.06);
      s.inner.scaling.set(Math.max(0.01, ir * RING_SIZE), Math.max(0.01, ir * RING_SIZE), 1);
      s.innerMat.alpha = 0.75 + 0.25 * k;
      s.fill.setEnabled(true);
      s.fill.scaling.set(r * 2, r * 2, 1);
      s.fillMat.alpha = (0.36 + 0.6 * k) * blink;
      return;
    }
    // etkin: parlak dolu daire (additif), tek seferlik patlama
    if (!s.fired) {
      s.fired = true;
      const p = this.tmp.set(h.x, s.root.position.y + 0.3, h.z);
      this.fx.explode(p, Math.min(5, 1.8 + r * 0.55), { chain: false });
      this.fx.ring(this.tmp.set(h.x, s.root.position.y, h.z), r * 2.3, new Color3(1, 0.6, 0.25), 0.5);
      this.kick(0.15);
    }
    const flick = 0.92 + 0.08 * Math.sin(time * 55);
    s.inner.setEnabled(false);
    s.fill.setEnabled(false);
    s.ring.setEnabled(true);
    s.ring.scaling.set(r * RING_SIZE * 1.04, r * RING_SIZE * 1.04, 1);
    s.ringMat.alpha = 1;
    s.rim.setEnabled(true);
    s.rim.scaling.set(r * RING_SIZE * 1.09, r * RING_SIZE * 1.09, 1);
    s.rimMat.alpha = 0.75;
    s.core.setEnabled(true);
    s.core.scaling.set(r * 2 * flick, r * 2 * flick, 1);
    s.coreMat.alpha = 0.95;
  }

  // ---------------------------------------------------------------- beam

  private makeBeam(): BeamSlot {
    const s = this.scene;
    const n = this.beams.length;
    const root = new TransformNode(`hzBeam${n}`, s);
    // şerit: uzunluk ekranda (y -> dünya z), v ekseni boyunca döşenen dokular slot'a özel (vScale hazard'a göre ayarlanır)
    const strip = flatPlane(s, 'hzStrip', root);
    const warnTex = beamWarnTexture(s);
    const warnMat = hazardMat(s, 'hzWarnMat', warnTex, false, new Color3(1, 1, 1));
    strip.material = warnMat;
    const beam = flatPlane(s, 'hzBeam', root);
    const beamTex = beamTexture(s);
    const beamMat = hazardMat(s, 'hzBeamMat', beamTex, true, new Color3(1.35, 1.35, 1.35));
    beam.material = beamMat;
    beam.position.y = 0.01;
    const head = flatPlane(s, 'hzHead', root);
    const headMat = hazardMat(s, 'hzHeadMat', this.tx.flare, true, new Color3(1.3, 0.7, 1.1));
    head.material = headMat;
    head.position.y = 0.02;
    root.setEnabled(false);
    return { h: null, stamp: 0, root, strip, warnMat, warnTex, beamMat, beamTex, head, headMat, beam };
  }

  private takeBeam(h: Hazard): BeamSlot | null {
    let free: BeamSlot | null = null;
    for (const s of this.beams) {
      if (s.h === h) return s;
      if (!free && s.h === null) free = s;
    }
    if (!free) {
      if (this.beams.length >= BEAM_CAP) return null;
      free = this.makeBeam();
      this.beams.push(free);
    }
    free.h = h;
    free.root.setEnabled(true);
    return free;
  }

  private freeBeam(s: BeamSlot): void {
    s.h = null;
    s.root.setEnabled(false);
  }

  private updateBeam(h: Extract<Hazard, { kind: 'beam' }>, phase: 0 | 1, k: number, anchorZ: number, y: number, time: number): void {
    const s = this.takeBeam(h);
    if (!s) return;
    s.stamp = this.stamp;
    // şerit ekrana sabit: üst uç çapa + topRel, alt uç ekranın altı; uzunluk hazard ömrü boyunca sabittir
    const top = anchorZ + h.topRel;
    const bottom = anchorZ + BEAM_BOTTOM_DZ;
    const len = Math.max(0.5, top - bottom);
    const w = h.r * 2;
    s.root.position.set(h.x, y, (top + bottom) / 2);
    if (phase === 0) {
      // uyarı: ince kesikli şerit, ilerledikçe belirginleşir; son çeyrekte yanıp söner
      const blink = k > 0.75 && Math.sin(time * 34) < 0 ? 0.6 : 1;
      s.beam.setEnabled(false);
      s.head.setEnabled(false);
      s.strip.setEnabled(true);
      s.strip.scaling.set(w, len, 1);
      s.warnTex.vScale = len / DASH_LEN;
      s.warnTex.vOffset = -(time * 0.9) % 1;
      s.warnMat.alpha = (0.2 + 0.75 * k * k) * blink;
      return;
    }
    // etkin: beyaz çekirdekli parlak ışın, hafif titreşim; kaynakta parlak uç
    const wob = 1 + 0.07 * Math.sin(time * 47) + 0.04 * Math.sin(time * 83);
    s.strip.setEnabled(false);
    s.beam.setEnabled(true);
    s.beam.scaling.set(w * wob, len, 1);
    s.beamTex.vScale = len / FLOW_LEN;
    s.beamTex.vOffset = (time * 2.6) % 1;
    s.beamMat.alpha = 0.92 + 0.08 * Math.sin(time * 61);
    s.head.setEnabled(true);
    const hs = w * 2.6 * wob;
    // uç, şeridin üst ucunda (kök merkezden yarım boy yukarıda)
    s.head.position.z = len / 2;
    s.head.scaling.set(hs, hs, 1);
    s.headMat.alpha = 0.9;
  }
}
