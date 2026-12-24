import { describe, expect, it } from 'vitest';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { Scene } from '@babylonjs/core/scene';
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import enemiesJson from '../../../data/enemies.json';
import { ENEMIES, enemyScale, type EnemyDef } from '@gokpence/shared';
import { buildEnemy, buildEnemyModel } from '../src/render/models';

/** kök uzayında [en, boy, en alt nokta] */
const measure = (root: TransformNode): [number, number, number] => {
  root.computeWorldMatrix(true);
  for (const n of root.getDescendants(false)) (n as TransformNode).computeWorldMatrix(true);
  const { min, max } = root.getHierarchyBoundingVectors(true);
  return [max.x - min.x, max.z - min.z, min.y];
};

describe('çizilen model ile vurulan gövde aynı oranda büyür', () => {
  const scene = new Scene(new NullEngine());
  for (const raw of enemiesJson as EnemyDef[]) {
    it(`${raw.id}: görünen en/boy ile isabet gövdesi oranı büyütmeden önceki gibi`, () => {
      const def = ENEMIES.find((d) => d.id === raw.id)!;
      const [w0, l0, y0] = measure(buildEnemyModel(scene, raw.id).root);
      const [w1, l1, y1] = measure(buildEnemy(scene, raw.id).root);
      expect(w1 / def.radius).toBeCloseTo(w0 / raw.radius, 5);
      expect(l1 / def.radius).toBeCloseTo(l0 / raw.radius, 5);
      // taban kök düzlemine göre oranlı: y = 0'daki tekerlek/su hattı yerinde kalır
      expect(y1).toBeCloseTo(y0 * enemyScale(def), 5);
    });
  }
});
