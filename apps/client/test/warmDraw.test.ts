import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import '@babylonjs/core/Meshes/thinInstanceMesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { Scene } from '@babylonjs/core/scene';
import { describe, expect, it } from 'vitest';
import { WarmDraw } from '../src/render/warmDraw';

describe('WarmDraw', () => {
  it('gizli havuz öğelerini açar, kapanınca eski haline getirir', () => {
    const scene = new Scene(new NullEngine());
    const mat = new StandardMaterial('m', scene);
    const plane = (name: string) => {
      const m = MeshBuilder.CreatePlane(name, { size: 1 }, scene);
      m.material = mat;
      return m;
    };
    const ring = plane('ring0');
    ring.isVisible = false;
    const shot = plane('shot');
    shot.thinInstanceSetBuffer('matrix', new Float32Array(32), 16, false);
    shot.thinInstanceCount = 0;
    const root = new TransformNode('enemy', scene);
    const crater = plane('crater');
    crater.parent = root;
    crater.setEnabled(false);
    root.setEnabled(false);

    const at = new Vector3(3, 6, 9);
    const w = new WarmDraw(at);
    w.show(ring);
    w.show(shot);
    w.open(root);
    expect(ring.isVisible && crater.isEnabled()).toBe(true);
    expect(shot.thinInstanceCount).toBe(1);
    expect(ring.position.equals(at) && root.position.equals(at)).toBe(true);

    w.close();
    expect(ring.isVisible || ring.alwaysSelectAsActiveMesh || root.isEnabled(false) || crater.isEnabled(false)).toBe(false);
    expect(shot.thinInstanceCount).toBe(0);
    expect(ring.position.equals(Vector3.Zero()) && root.position.equals(Vector3.Zero())).toBe(true);
  });
});
