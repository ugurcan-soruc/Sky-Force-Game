import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Scene } from '@babylonjs/core/scene';
import { coastHeight, type Hazard } from '@gokpence/shared';
import type { Fx } from './fx';
import { ShotSprites, SPRITE } from './shotSprites';

/**
 * Yer/ışın tehlikesi görselleri (World.hazards): mayın, düşen bomba, patlama işareti, ışın. Hepsi tek sprite toplusunda
 * (shotSprites.ts), tek çizim çağrısı. Uyarı [warnAt, onAt): hasarsız işaret; etkin [onAt, offAt].
 */

/** işaret dörtgeninde gerçek tehlike yarıçapının payı (gölgelendiricideki 0.78 ile aynı) */
const RETICLE_R = 0.78;
/** ışın dörtgeninde gerçek yarı genişliğin payı: etkin / uyarı (gölgelendiricideki değerlerle aynı) */
const BEAM_R = 0.62;
const WARN_R = 0.86 * 0.94;
/** ışın şeridinin ekran altına uzanışı: çapaya göre z (alt kenarın altı) */
const BEAM_BOTTOM_DZ = -14;
/** blast işaretinin zeminden yüksekliği */
const DECAL_LIFT = 0.14;
/** zemin yüksekliği örnek noktaları (merkez + çember üstü): yamaçta işaret toprağa gömülmesin */
const RING_SAMPLES = 6;
/** bomba, uyarının bu payından sonra gökten düşer; düşüş yüksekliği */
const FALL_FROM = 0.5;
const FALL_H = 13;

type Rgb = readonly [number, number, number];
const WARN: Rgb = [1, 0.2, 0.06];
const HOT: Rgb = [1, 0.62, 0.26];
const BEAM: Rgb = [1, 0.16, 0.6];
const NEUTRAL: Rgb = [1, 1, 1];

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Uyarı ilerlemesi 0..1: warnAt'ta 0, onAt'ta 1 (saf hesap; sim `World.frame` ölçeği). */
export function warnProgress(frame: number, warnAt: number, onAt: number): number {
  return clamp01((frame - warnAt) / Math.max(1, onAt - warnAt));
}

/** Evre: 0 uyarı, 1 etkin, 2 bitti (offAt kapsayıcıdır). */
export function hazardPhase(frame: number, onAt: number, offAt: number): 0 | 1 | 2 {
  return frame < onAt ? 0 : frame <= offAt ? 1 : 2;
}

export class HazardFx {
  private readonly shots: ShotSprites;
  private any = false;
  /** patlaması oynatılmış tehlikeler */
  private readonly fired = new WeakSet<Hazard>();
  /** tehlike → [faz, zemin yüksekliği] (ilk görüldüğünde bir kez) */
  private readonly info = new WeakMap<Hazard, readonly [number, number]>();
  private seq = 1;
  private readonly tmp = new Vector3();
  private readonly cosT = new Float32Array(RING_SAMPLES);
  private readonly sinT = new Float32Array(RING_SAMPLES);
  private readonly ringColor = new Color3(1, 0.6, 0.25);

  /** kick: renderer'ın üst sınırlı kamera sarsıntısı (etkin blast patlaması) */
  constructor(
    scene: Scene,
    private fx: Fx,
    private kick: (amount: number) => void,
  ) {
    this.shots = new ShotSprites(scene, 'hazards', 900);
    // zemin kaplaması gibi: yamaç ve küçük dekorla çakışmada işaret görünür kalır
    this.shots.mesh.material!.zOffset = -6;
    for (let i = 0; i < RING_SAMPLES; i++) {
      const a = (i / RING_SAMPLES) * Math.PI * 2;
      this.cosT[i] = Math.cos(a);
      this.sinT[i] = Math.sin(a);
    }
  }

  /** Menü / oyun dışı: tüm işaretleri gizler. */
  clear(): void {
    if (!this.any) return;
    this.any = false;
    this.shots.begin(0);
    this.shots.end();
  }

  /**
   * Her kare. anchorZ = World.scroll (ışın topRel'i buna göredir), beamY = ışının çizildiği irtifa (oyuncu uçuş düzlemi),
   * time = renderer saati (titreşim/akış).
   */
  sync(list: readonly Hazard[], frame: number, anchorZ: number, beamY: number, time: number): void {
    if (list.length === 0) {
      this.clear();
      return;
    }
    this.any = true;
    this.shots.begin(time);
    for (let i = 0; i < list.length; i++) {
      const h = list[i]!;
      const phase = hazardPhase(frame, h.onAt, h.offAt);
      if (phase === 2) continue;
      const k = Math.min(0.999, warnProgress(frame, h.warnAt, h.onAt));
      let inf = this.info.get(h);
      if (!inf) this.info.set(h, (inf = [this.seq++ % 40, h.kind === 'blast' ? this.groundTop(h.x, h.z, h.r) : 0]));
      if (h.kind === 'blast') this.blast(h, phase, k, inf[0], inf[1], frame);
      else this.beam(h, phase, k, inf[0], anchorZ, beamY, time);
    }
    this.shots.end();
  }

  /** Daire çevresindeki en yüksek zemin (zone işaretiyle aynı yaklaşım) + küçük pay; deniz üstünde 0,14. */
  private groundTop(x: number, z: number, r: number): number {
    let top = Math.max(0, coastHeight(x, z));
    for (let i = 0; i < RING_SAMPLES; i++) top = Math.max(top, coastHeight(x + this.cosT[i]! * r, z + this.sinT[i]! * r));
    return top + DECAL_LIFT;
  }

  private blast(h: Extract<Hazard, { kind: 'blast' }>, phase: 0 | 1, k: number, seed: number, y: number, frame: number): void {
    const g = this.shots;
    const size = (h.r * 2) / RETICLE_R;
    if (phase === 0) {
      g.push(SPRITE.reticle, h.x, y, h.z, 0, size, size, WARN, Math.min(1, k * 12), seed + k);
      if (h.mine) {
        // mayın suya düşer (ilk %15'te küçülerek oturur), sonra hafifçe yalpalar
        const drop = Math.max(0, 1 - k / 0.15);
        const s = (2.1 + 0.4 * h.r) * (1 + 0.8 * drop * drop);
        g.push(SPRITE.mine, h.x, y + 0.2 + drop * 3, h.z, Math.sin(frame * 0.05 + seed) * 0.16, s, s, NEUTRAL, 1, seed + k);
      } else if (k > FALL_FROM) {
        // gökten düşen bomba: gölgesi büyür, kendisi hızlanarak iner
        const f = (k - FALL_FROM) / (1 - FALL_FROM);
        const s = 1 + 0.35 * (1 - f);
        g.push(SPRITE.bomb, h.x, y + 0.3 + FALL_H * (1 - f * f), h.z, Math.PI, s, 1.7 * s, NEUTRAL, Math.min(1, f * 5), seed);
      }
      return;
    }
    if (!this.fired.has(h)) {
      this.fired.add(h);
      this.fx.explode(this.tmp.set(h.x, y + 0.3, h.z), Math.min(5, 1.8 + h.r * 0.55), { chain: false });
      this.fx.ring(this.tmp.set(h.x, y, h.z), h.r * 2.3, this.ringColor, 0.5);
      if (y <= DECAL_LIFT + 0.01) this.fx.splash(this.tmp.set(h.x, 0.2, h.z), 1 + h.r * 0.25);
      this.kick(0.15);
    }
    // etkin: tehlike dairesini dolduran ateş topu + sınırı belli eden halka
    const a = Math.min(0.85, 0.3 + (0.55 * (frame - h.onAt)) / Math.max(1, h.offAt - h.onAt + 1));
    g.push(SPRITE.reticle, h.x, y, h.z, 0, size, size, HOT, 1, seed + 0.7);
    g.push(SPRITE.fireball, h.x, y + 0.1, h.z, seed, h.r * 2.7, h.r * 2.7, NEUTRAL, 1, seed + a * 0.6);
  }

  private beam(h: Extract<Hazard, { kind: 'beam' }>, phase: 0 | 1, k: number, seed: number, anchorZ: number, y: number, time: number): void {
    const g = this.shots;
    // şerit ekrana sabit: üst uç çapa + topRel, alt uç ekranın altı
    const top = anchorZ + h.topRel;
    const bottom = anchorZ + BEAM_BOTTOM_DZ;
    const len = Math.max(0.5, top - bottom);
    const cz = (top + bottom) / 2;
    if (phase === 0) {
      g.push(SPRITE.beamWarn, h.x, y, cz, 0, (h.r * 2) / WARN_R, len, BEAM, 1, seed + k);
      // kaynakta toplanan enerji
      const s = h.r * (1 + 2.4 * k);
      g.push(SPRITE.glow, h.x, y + 0.02, top, 0, s * 1.6, s * 1.6, BEAM, 0.3 + 0.7 * k);
      g.push(SPRITE.star, h.x, y + 0.03, top, time * 1.5, s, s, BEAM, 0.7 * k * k, seed);
      return;
    }
    g.push(SPRITE.beam, h.x, y, cz, 0, (h.r * 2) / BEAM_R, len, BEAM, 1, seed);
    const hs = h.r * 5 * (1 + 0.08 * Math.sin(time * 47));
    g.push(SPRITE.glow, h.x, y + 0.02, top, 0, hs * 1.3, hs * 1.3, BEAM, 0.9);
    g.push(SPRITE.star, h.x, y + 0.03, top, time * 3, hs, hs, BEAM, 0.9, seed);
  }
}
