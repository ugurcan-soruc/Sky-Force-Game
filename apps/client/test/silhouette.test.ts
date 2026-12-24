import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { Scene } from '@babylonjs/core/scene';
import { describe, expect, it } from 'vitest';
import { liftToCamera } from '../src/render/silhouette';

describe('uçak gölgesi kameraya doğru kaldırılır', () => {
  it('h kadar yükselir, köşeleri kameradan aynı doğrultuda görünür', () => {
    const node = new TransformNode('n', new Scene(new NullEngine()));
    const cam = new Vector3(0, 58, 459);
    node.position.set(-3.5, 0.96, 479.2);
    node.scaling.setAll(1.15);
    node.rotation.y = 0.4;
    const corners = [[-2.5, -1.6], [2.5, -1.6], [2.5, 1.6], [-2.5, 1.6]] as const;
    const dirs = (): Vector3[] => corners.map(([x, z]) => Vector3.TransformCoordinates(new Vector3(x, 0, z), node.computeWorldMatrix(true)).subtract(cam).normalize());
    const before = dirs();
    liftToCamera(node, cam, 2.5);
    expect(node.position.y).toBeCloseTo(3.46, 5);
    dirs().forEach((d, i) => expect(Vector3.Distance(d, before[i]!)).toBeLessThan(1e-5));
  });
});
