import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import { PointLight } from '@babylonjs/core/Lights/pointLight';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { ParticleSystem } from '@babylonjs/core/Particles/particleSystem';
import type { Scene } from '@babylonjs/core/scene';
import type { Bullet } from '@gokpence/shared';
import { emissiveMat } from './models';
import type { FxTextures } from './textures';

/** Mermiler (thin instance), patlamalar, kıvılcımlar, şok halkası, anlık ışık. */

function colorMesh(m: Mesh, r: number, g: number, b: number): Mesh {
  const n = m.getTotalVertices();
  const cols = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    cols[i * 4] = r;
    cols[i * 4 + 1] = g;
    cols[i * 4 + 2] = b;
    cols[i * 4 + 3] = 1;
  }
  m.setVerticesData(VertexBuffer.ColorKind, cols);
  return m;
}

function buildRocketMesh(scene: Scene): Mesh {
  const parts: Mesh[] = [];
  const body = MeshBuilder.CreateCylinder('rBody', { diameter: 0.16, height: 0.9, tessellation: 8 }, scene);
  body.rotation.x = Math.PI / 2;
  body.bakeCurrentTransformIntoVertices();
  parts.push(colorMesh(body, 0.92, 0.94, 0.97));

  const nose = MeshBuilder.CreateCylinder('rNose', { diameterTop: 0, diameterBottom: 0.16, height: 0.34, tessellation: 8 }, scene);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 0.62;
  nose.bakeCurrentTransformIntoVertices();
  parts.push(colorMesh(nose, 0.22, 0.26, 0.32));

  const finH = MeshBuilder.CreateBox('rFinH', { width: 0.34, height: 0.04, depth: 0.22 }, scene);
  finH.position.z = -0.35;
  finH.bakeCurrentTransformIntoVertices();
  parts.push(colorMesh(finH, 0.22, 0.26, 0.32));

  const finV = MeshBuilder.CreateBox('rFinV', { width: 0.04, height: 0.34, depth: 0.22 }, scene);
  finV.position.z = -0.35;
  finV.bakeCurrentTransformIntoVertices();
  parts.push(colorMesh(finV, 0.22, 0.26, 0.32));

  const flame = MeshBuilder.CreateCylinder('rFlame', { diameterTop: 0.16, diameterBottom: 0, height: 0.55, tessellation: 8 }, scene);
  flame.rotation.x = Math.PI / 2;
  flame.position.z = -0.72;
  flame.bakeCurrentTransformIntoVertices();
  parts.push(colorMesh(flame, 1, 0.62, 0.15));

  const merged = Mesh.MergeMeshes(parts, true, true)!;
  merged.name = 'pRocket';
  const mat = new StandardMaterial('pRocketMat', scene);
  mat.diffuseColor = Color3.White();
  mat.emissiveColor = new Color3(0.55, 0.48, 0.38);
  mat.disableLighting = true;
  merged.material = mat;
  return merged;
}

class InstancedBullets {
  private buf = new Float32Array(16 * 64);
  private tmp = Matrix.Identity();

  constructor(readonly mesh: Mesh, private stretch: boolean) {
    mesh.thinInstanceSetBuffer('matrix', this.buf, 16, false);
    mesh.thinInstanceCount = 0;
    mesh.alwaysSelectAsActiveMesh = true;
    mesh.isPickable = false;
  }

  sync(list: readonly Bullet[]): void {
    if (list.length * 16 > this.buf.length) {
      this.buf = new Float32Array(Math.max(list.length, this.buf.length / 8) * 16 * 2);
      this.mesh.thinInstanceSetBuffer('matrix', this.buf, 16, false);
    }
    for (let i = 0; i < list.length; i++) {
      const b = list[i]!;
      if (this.stretch) {
        const yaw = Math.atan2(b.vx, b.vz);
        Matrix.RotationYawPitchRollToRef(yaw, 0, 0, this.tmp);
        this.tmp.setTranslationFromFloats(b.x, b.y, b.z);
      } else {
        Matrix.TranslationToRef(b.x, b.y, b.z, this.tmp);
      }
      this.tmp.copyToArray(this.buf, i * 16);
    }
    this.mesh.thinInstanceCount = list.length;
    this.mesh.thinInstanceBufferUpdated('matrix');
  }
}

interface Burst {
  fire: ParticleSystem;
  smoke: ParticleSystem;
  sparks: ParticleSystem;
}

interface Ring {
  mesh: Mesh;
  t: number;
  dur: number;
  size: number;
}

interface Delayed {
  at: number;
  fn: () => void;
}

export class Fx {
  readonly playerBullets: InstancedBullets;
  readonly enemyBullets: InstancedBullets;
  private bursts: Burst[] = [];
  private burstIdx = 0;
  private hits: ParticleSystem[] = [];
  private hitIdx = 0;
  private rings: Ring[] = [];
  private lights: { light: PointLight; t: number }[] = [];
  private lightIdx = 0;
  private delayed: Delayed[] = [];
  private time = 0;

  constructor(private scene: Scene, private tx: FxTextures) {
    const pb = buildRocketMesh(scene);
    this.playerBullets = new InstancedBullets(pb, true);
    const eb = MeshBuilder.CreateSphere('eBullet', { diameter: 0.5, segments: 8 }, scene);
    eb.material = emissiveMat(scene, 'eBullet', new Color3(1, 0.25, 0.85), 2.5);
    this.enemyBullets = new InstancedBullets(eb, false);

    for (let i = 0; i < 10; i++) this.bursts.push(this.makeBurst(i));
    for (let i = 0; i < 8; i++) this.hits.push(this.makeHit(i));
    for (let i = 0; i < 3; i++) {
      const l = new PointLight(`fxLight${i}`, Vector3.Zero(), scene);
      l.diffuse = new Color3(1, 0.6, 0.25);
      l.specular = new Color3(1, 0.6, 0.25);
      l.range = 18;
      l.intensity = 0;
      this.lights.push({ light: l, t: 99 });
    }
  }

  private makeBurst(i: number): Burst {
    const s = this.scene;
    const fire = new ParticleSystem(`fire${i}`, 120, s);
    fire.particleTexture = this.tx.fire;
    fire.blendMode = ParticleSystem.BLENDMODE_ADD;
    fire.color1 = new Color4(1, 0.85, 0.5, 1);
    fire.color2 = new Color4(1, 0.5, 0.15, 1);
    fire.colorDead = new Color4(0.3, 0.05, 0, 0);
    fire.minLifeTime = 0.25;
    fire.maxLifeTime = 0.6;
    fire.minEmitPower = 1;
    fire.maxEmitPower = 4;
    fire.minAngularSpeed = -2;
    fire.maxAngularSpeed = 2;
    fire.addSizeGradient(0, 0.9);
    fire.addSizeGradient(0.3, 2.4);
    fire.addSizeGradient(1, 3.2);
    fire.createSphereEmitter(0.5);
    fire.emitRate = 0;
    fire.manualEmitCount = 0;
    fire.updateSpeed = 1 / 60;
    fire.start();

    const smoke = new ParticleSystem(`smoke${i}`, 80, s);
    smoke.particleTexture = this.tx.smoke;
    smoke.blendMode = ParticleSystem.BLENDMODE_STANDARD;
    smoke.color1 = new Color4(0.28, 0.26, 0.25, 0.75);
    smoke.color2 = new Color4(0.45, 0.42, 0.4, 0.6);
    smoke.colorDead = new Color4(0.5, 0.5, 0.5, 0);
    smoke.minLifeTime = 0.8;
    smoke.maxLifeTime = 1.7;
    smoke.minEmitPower = 0.5;
    smoke.maxEmitPower = 1.6;
    smoke.minAngularSpeed = -0.6;
    smoke.maxAngularSpeed = 0.6;
    smoke.addSizeGradient(0, 1.2);
    smoke.addSizeGradient(1, 4.6);
    smoke.gravity = new Vector3(0, 1.2, 0);
    smoke.createSphereEmitter(0.6);
    smoke.emitRate = 0;
    smoke.manualEmitCount = 0;
    smoke.updateSpeed = 1 / 60;
    smoke.start();

    const sparks = new ParticleSystem(`sparks${i}`, 120, s);
    sparks.particleTexture = this.tx.spark;
    sparks.blendMode = ParticleSystem.BLENDMODE_ADD;
    sparks.billboardMode = ParticleSystem.BILLBOARDMODE_STRETCHED;
    sparks.color1 = new Color4(1, 0.9, 0.6, 1);
    sparks.color2 = new Color4(1, 0.65, 0.3, 1);
    sparks.colorDead = new Color4(1, 0.3, 0, 0);
    sparks.minLifeTime = 0.25;
    sparks.maxLifeTime = 0.7;
    sparks.minEmitPower = 6;
    sparks.maxEmitPower = 15;
    sparks.minSize = 0.08;
    sparks.maxSize = 0.18;
    sparks.minScaleY = 3;
    sparks.maxScaleY = 6;
    sparks.gravity = new Vector3(0, -14, 0);
    sparks.createSphereEmitter(0.3);
    sparks.emitRate = 0;
    sparks.manualEmitCount = 0;
    sparks.updateSpeed = 1 / 60;
    sparks.start();
    return { fire, smoke, sparks };
  }

  private makeHit(i: number): ParticleSystem {
    const p = new ParticleSystem(`hit${i}`, 40, this.scene);
    p.particleTexture = this.tx.spark;
    p.blendMode = ParticleSystem.BLENDMODE_ADD;
    p.billboardMode = ParticleSystem.BILLBOARDMODE_STRETCHED;
    p.color1 = new Color4(1, 0.95, 0.7, 1);
    p.color2 = new Color4(1, 0.7, 0.3, 1);
    p.colorDead = new Color4(1, 0.4, 0.1, 0);
    p.minLifeTime = 0.08;
    p.maxLifeTime = 0.2;
    p.minEmitPower = 4;
    p.maxEmitPower = 9;
    p.minSize = 0.06;
    p.maxSize = 0.12;
    p.minScaleY = 2;
    p.maxScaleY = 4;
    p.createHemisphericEmitter(0.1);
    p.emitRate = 0;
    p.manualEmitCount = 0;
    p.updateSpeed = 1 / 60;
    p.start();
    return p;
  }

  /** size: 1 = dron, 2 = jet, 4 = gemi */
  explode(pos: Vector3, size = 1): void {
    const b = this.bursts[this.burstIdx++ % this.bursts.length]!;
    for (const ps of [b.fire, b.smoke, b.sparks]) {
      ps.emitter = pos.clone();
    }
    const k = Math.sqrt(size);
    b.fire.minEmitPower = 1 * k;
    b.fire.maxEmitPower = 4 * k;
    b.fire.manualEmitCount = Math.round(18 * size);
    b.smoke.manualEmitCount = Math.round(8 * size);
    b.sparks.manualEmitCount = Math.round(14 * size);
    b.fire.minScaleX = b.fire.minScaleY = 0.8 * k;
    b.fire.maxScaleX = b.fire.maxScaleY = 1.3 * k;
    b.smoke.minScaleX = b.smoke.minScaleY = 0.8 * k;
    b.smoke.maxScaleX = b.smoke.maxScaleY = 1.2 * k;
    if (size >= 2) this.flash(pos, 2 + size);
    if (size >= 3) {
      this.ring(pos, 4 + size * 1.5);
      // ikincil patlamalar
      for (let i = 1; i <= 3; i++) {
        const off = new Vector3((Math.random() - 0.5) * 2.5, 0.3, (Math.random() - 0.5) * 3);
        this.later(0.18 * i, () => this.explode(pos.add(off), 1.3));
      }
    }
  }

  hit(pos: Vector3): void {
    const p = this.hits[this.hitIdx++ % this.hits.length]!;
    p.emitter = pos.clone();
    p.manualEmitCount = 5;
  }

  flash(pos: Vector3, intensity: number): void {
    const l = this.lights[this.lightIdx++ % this.lights.length]!;
    l.light.position.copyFrom(pos);
    l.light.position.y += 2;
    l.light.intensity = intensity;
    l.t = 0;
  }

  ring(pos: Vector3, size: number, color = new Color3(1, 0.85, 0.6)): void {
    const mesh = MeshBuilder.CreatePlane('ring', { size: 1 }, this.scene);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.copyFrom(pos);
    mesh.position.y += 0.2;
    const m = new StandardMaterial('ringMat', this.scene);
    m.diffuseTexture = this.tx.ring;
    m.opacityTexture = this.tx.ring;
    m.emissiveColor = color;
    m.disableLighting = true;
    m.backFaceCulling = false;
    mesh.material = m;
    this.rings.push({ mesh, t: 0, dur: 0.55, size });
  }

  later(delay: number, fn: () => void): void {
    this.delayed.push({ at: this.time + delay, fn });
  }

  update(dt: number): void {
    this.time += dt;
    for (let i = this.delayed.length - 1; i >= 0; i--) {
      if (this.delayed[i]!.at <= this.time) {
        const d = this.delayed.splice(i, 1)[0]!;
        d.fn();
      }
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i]!;
      r.t += dt;
      const f = r.t / r.dur;
      r.mesh.scaling.setAll(0.5 + f * r.size);
      (r.mesh.material as StandardMaterial).alpha = Math.max(0, 1 - f);
      if (f >= 1) {
        r.mesh.material?.dispose();
        r.mesh.dispose();
        this.rings.splice(i, 1);
      }
    }
    for (const l of this.lights) {
      if (l.t > 1) continue;
      l.t += dt;
      l.light.intensity *= Math.exp(-dt * 9);
      if (l.t > 0.6) l.light.intensity = 0;
    }
  }
}
