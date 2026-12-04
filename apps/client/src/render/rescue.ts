import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import { Constants } from '@babylonjs/core/Engines/constants';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import { RESCUE_R, coastHeight, type RescuePoint } from '@gokpence/shared';
import type { FxTextures } from './textures';

/**
 * Kurtarma noktaları (havuzlu, en çok POOL): turuncu can salı, zeminde kesikli halka ve kameraya dönük SOS rozeti.
 * Oyuncu menzildeyken `progress` kadar saat yönünde dolan kalın yay; oyuncunun yere izdüşümünde küçük nişan
 * halkası ve nişandan noktaya ince soluk çizgi (ikisi de tek örnek, en yakın canlı nokta için).
 * Tamamlanınca halka yeşile döner, genişleyip söner; kaçırılınca sessizce solar. Kare başına yeni nesne yok.
 */

const POOL = 4;
const ARC_SEG = 96;
const ARC_HALF = 0.2;
/** zemin işaretlerinin y'si (deniz/kumsal üstü); z-fight için malzemelere negatif zOffset */
const GROUND_Y = 0.15;
const DONE_T = 0.9;
const MISS_T = 0.6;
/** ekran merkezine (anchorZ + centerDz) göre bu uzaklıktaki noktalar havuza alınır / nişan gösterilir */
const SPAWN_RANGE = 30;
const SHOW_RANGE = 22;
const LINE_RANGE = RESCUE_R * 3;

const ORANGE = new Color3(1, 0.5, 0.1);
const AMBER = new Color3(1, 0.78, 0.25);
const GREEN = new Color3(0.3, 1, 0.5);
const RETICLE = new Color3(0.5, 0.95, 1);

type State = 'live' | 'done' | 'missed';

interface Slot {
  ring: Mesh;
  ringMat: StandardMaterial;
  arc: Mesh;
  arcMat: StandardMaterial;
  raft: Mesh;
  glow: Mesh;
  badge: Mesh;
  uid: number;
  state: State;
  t0: number;
  /** done/missed başladığı an */
  exit0: number;
  x: number;
  y: number;
  z: number;
  stamp: number;
}

function flat(m: StandardMaterial, color: Color3, tex: Texture | null): StandardMaterial {
  m.diffuseColor = Color3.Black();
  m.specularColor = Color3.Black();
  m.emissiveColor = color.clone();
  if (tex) {
    m.diffuseTexture = tex;
    m.useAlphaFromDiffuseTexture = true;
  }
  m.disableLighting = true;
  m.backFaceCulling = false;
  m.fogEnabled = false;
  m.zOffset = -2;
  return m;
}

/** Halka yayı: açı 0 = +z (ekranda yukarı), artan açı saat yönü; indeksler açıya göre sıralı (indexCount ile kısaltılır). */
function buildArc(scene: Scene, name: string): Mesh {
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  const r0 = RESCUE_R - ARC_HALF;
  const r1 = RESCUE_R + ARC_HALF;
  for (let i = 0; i <= ARC_SEG; i++) {
    const a = (i / ARC_SEG) * Math.PI * 2;
    const s = Math.sin(a);
    const c = Math.cos(a);
    pos.push(s * r0, 0, c * r0, s * r1, 0, c * r1);
    nor.push(0, 1, 0, 0, 1, 0);
  }
  for (let i = 0; i < ARC_SEG; i++) {
    const k = i * 2;
    idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
  }
  const m = new Mesh(name, scene);
  m.setVerticesData(VertexBuffer.PositionKind, pos);
  m.setVerticesData(VertexBuffer.NormalKind, nor);
  m.setIndices(idx);
  m.alwaysSelectAsActiveMesh = true;
  m.isPickable = false;
  return m;
}

const easeOut = (t: number) => 1 - (1 - t) ** 3;

export class RescueMarkers {
  private readonly free: Slot[] = [];
  private readonly live = new Map<number, Slot>();
  private stamp = 0;
  private readonly reticle: Mesh;
  private readonly reticleMat: StandardMaterial;
  private readonly line: Mesh;
  private readonly lineMat: StandardMaterial;

  constructor(scene: Scene, tx: FxTextures) {
    const raftMat = new StandardMaterial('rescueRaftMat', scene);
    raftMat.diffuseColor = new Color3(1, 0.4, 0.05);
    raftMat.specularColor = Color3.Black();
    raftMat.emissiveColor = new Color3(0.32, 0.1, 0);
    const glowMat = flat(new StandardMaterial('rescueGlowMat', scene), ORANGE.scale(0.7), tx.pickupGlow);
    glowMat.alphaMode = Constants.ALPHA_ADD;
    glowMat.zOffset = 0;
    const badgeMat = flat(new StandardMaterial('rescueBadgeMat', scene), Color3.White(), tx.rescueBadge);
    badgeMat.diffuseColor = Color3.Black();
    badgeMat.zOffset = 0;

    for (let i = 0; i < POOL; i++) {
      const ring = MeshBuilder.CreatePlane(`rescueRing${i}`, { size: (RESCUE_R * 2) / 0.953 }, scene);
      ring.rotation.x = Math.PI / 2;
      const ringMat = flat(new StandardMaterial(`rescueRingMat${i}`, scene), ORANGE, tx.rescueRing);
      ring.material = ringMat;
      ring.alphaIndex = 1010;
      const arc = buildArc(scene, `rescueArc${i}`);
      const arcMat = flat(new StandardMaterial(`rescueArcMat${i}`, scene), AMBER, null);
      arc.material = arcMat;
      arc.alphaIndex = 1011;
      const raft = MeshBuilder.CreateTorus(`rescueRaft${i}`, { diameter: 1.5, thickness: 0.5, tessellation: 16 }, scene);
      raft.material = raftMat;
      const glow = MeshBuilder.CreatePlane(`rescueGlow${i}`, { size: 4 }, scene);
      glow.billboardMode = TransformNode.BILLBOARDMODE_ALL;
      glow.material = glowMat;
      glow.alphaIndex = 1012;
      const badge = MeshBuilder.CreatePlane(`rescueBadge${i}`, { size: 2.1 }, scene);
      badge.billboardMode = TransformNode.BILLBOARDMODE_ALL;
      badge.material = badgeMat;
      badge.alphaIndex = 1013;
      for (const m of [ring, arc, raft, glow, badge]) {
        m.isPickable = false;
        m.isVisible = false;
      }
      this.free.push({ ring, ringMat, arc, arcMat, raft, glow, badge, uid: 0, state: 'live', t0: 0, exit0: 0, x: 0, y: GROUND_Y, z: 0, stamp: 0 });
    }

    this.reticle = MeshBuilder.CreatePlane('rescueReticle', { size: 1.7 }, scene);
    this.reticle.rotation.x = Math.PI / 2;
    this.reticleMat = flat(new StandardMaterial('rescueReticleMat', scene), RETICLE, tx.rescueReticle);
    this.reticle.material = this.reticleMat;
    this.reticle.alphaIndex = 1014;
    this.line = MeshBuilder.CreatePlane('rescueLine', { size: 1 }, scene);
    this.line.rotation.x = Math.PI / 2;
    this.lineMat = flat(new StandardMaterial('rescueLineMat', scene), AMBER, null);
    this.lineMat.alpha = 0.32;
    this.line.material = this.lineMat;
    this.line.alphaIndex = 1009;
    for (const m of [this.reticle, this.line]) {
      m.isPickable = false;
      m.isVisible = false;
    }
  }

  private show(s: Slot, on: boolean): void {
    s.ring.isVisible = on;
    s.raft.isVisible = on;
    s.glow.isVisible = on;
    s.badge.isVisible = on;
    if (!on) s.arc.isVisible = false;
  }

  private release(s: Slot): void {
    this.show(s, false);
    this.live.delete(s.uid);
    this.free.push(s);
  }

  /**
   * Her sim adımından sonra çağrılır. centerZ: ekran merkezinin dünya z'si (anchorZ + VIEW_CENTER_DZ);
   * time: istemci saati (sn). Oyuncu x/z'si nişan ve çizgi içindir.
   */
  sync(rescues: readonly RescuePoint[], centerZ: number, px: number, pz: number, playerAlive: boolean, time: number): void {
    const stamp = ++this.stamp;
    let nearest: Slot | null = null;
    let nearD = Infinity;
    for (const r of rescues) {
      let s = this.live.get(r.uid);
      if (!s) {
        if (r.done || r.missed || Math.abs(r.z - centerZ) > SPAWN_RANGE) continue;
        const f = this.free.pop();
        if (!f) continue;
        s = f;
        s.uid = r.uid;
        s.state = 'live';
        s.t0 = time;
        s.x = r.x;
        s.z = r.z;
        s.y = Math.max(GROUND_Y, coastHeight(r.x, r.z) + 0.08);
        s.ringMat.emissiveColor.copyFrom(ORANGE);
        this.show(s, true);
        this.live.set(r.uid, s);
      }
      s.stamp = stamp;
      if (s.state === 'live' && (r.done || r.missed)) {
        s.state = r.done ? 'done' : 'missed';
        s.exit0 = time;
      }
      this.animate(s, r.progress, time);
      if (s.state === 'live' && Math.abs(s.z - centerZ) < SHOW_RANGE) {
        const d = Math.hypot(px - s.x, pz - s.z);
        if (d < nearD) {
          nearD = d;
          nearest = s;
        }
      }
    }
    for (const s of [...this.live.values()]) {
      const dur = s.state === 'done' ? DONE_T : MISS_T;
      if (s.stamp !== stamp || (s.state !== 'live' && time - s.exit0 >= dur)) this.release(s);
    }
    this.aim(nearest, nearD, px, pz, playerAlive, time);
  }

  private animate(s: Slot, progress: number, time: number): void {
    const t = time - s.t0;
    const appear = Math.min(1, t / 0.4);
    const pulse = 1 + 0.06 * Math.sin(time * 4 + s.uid);
    let vis = appear;
    let grow = 1;
    let objScale = appear * pulse;
    if (s.state !== 'live') {
      const f = Math.min(1, (time - s.exit0) / (s.state === 'done' ? DONE_T : MISS_T));
      vis = 1 - f;
      if (s.state === 'done') {
        grow = 1 + 0.9 * easeOut(f);
        s.ringMat.emissiveColor.copyFrom(GREEN);
        s.arcMat.emissiveColor.copyFrom(GREEN);
      }
      objScale *= 1 - f * 0.6;
    } else {
      // ilerleme arttıkça halka ve yay turuncudan sarı-yeşile kayar
      s.arcMat.emissiveColor.set(AMBER.r + (GREEN.r - AMBER.r) * progress * progress, AMBER.g + (GREEN.g - AMBER.g) * progress * progress, AMBER.b + (GREEN.b - AMBER.b) * progress * progress);
    }
    const arcN = s.state === 'done' ? ARC_SEG : Math.floor(Math.max(0, Math.min(1, progress)) * ARC_SEG);
    const sm = s.arc.subMeshes?.[0];
    if (sm) sm.indexCount = arcN * 6;
    s.arc.isVisible = arcN > 0;
    s.arc.visibility = vis;
    s.arc.position.set(s.x, s.y + 0.01, s.z);
    s.arc.scaling.set(grow, 1, grow);

    s.ring.visibility = vis * 0.9;
    s.ring.position.set(s.x, s.y, s.z);
    s.ring.rotation.y = time * 0.35;
    s.ring.scaling.setAll(grow * (0.6 + 0.4 * appear));

    const bob = Math.sin(time * 2.2 + s.uid) * 0.07;
    s.raft.position.set(s.x, s.y + 0.1 + bob, s.z);
    s.raft.rotation.y = time * 0.25 + s.uid;
    s.raft.rotation.x = Math.sin(time * 1.7 + s.uid) * 0.06;
    s.raft.scaling.set(objScale, 0.75 * objScale, objScale);
    s.raft.visibility = vis;

    s.glow.position.set(s.x, s.y + 1.1, s.z);
    s.glow.scaling.setAll(objScale * (1 + 0.1 * Math.sin(time * 5 + s.uid)));
    s.glow.visibility = vis * 0.8;

    s.badge.position.set(s.x, s.y + 2.5 + Math.sin(time * 2.6 + s.uid) * 0.15, s.z);
    s.badge.scaling.setAll(objScale);
    s.badge.visibility = vis;
  }

  /** Oyuncunun yere izdüşümü (nişan halkası) ve nişandan en yakın noktaya soluk çizgi. */
  private aim(target: Slot | null, d: number, px: number, pz: number, alive: boolean, time: number): void {
    const on = !!target && alive;
    this.reticle.isVisible = on;
    this.line.isVisible = on && d < LINE_RANGE && d > 0.5;
    if (!on || !target) return;
    const inside = d <= RESCUE_R;
    this.reticleMat.emissiveColor.copyFrom(inside ? GREEN : RETICLE);
    this.reticle.position.set(px, GROUND_Y + 0.05, pz);
    this.reticle.rotation.y = time * 0.9;
    this.reticle.scaling.setAll(inside ? 0.9 + 0.08 * Math.sin(time * 9) : 1);
    if (this.line.isVisible) {
      const dx = target.x - px;
      const dz = target.z - pz;
      this.line.position.set(px + dx * 0.5, GROUND_Y + 0.03, pz + dz * 0.5);
      this.line.rotation.y = Math.atan2(dx, dz);
      this.line.scaling.set(0.11, d, 1);
      this.lineMat.alpha = 0.18 + 0.3 * (1 - d / LINE_RANGE);
    }
  }

  clear(): void {
    for (const s of [...this.live.values()]) this.release(s);
    this.reticle.isVisible = false;
    this.line.isVisible = false;
  }
}
