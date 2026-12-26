import { describe, expect, it } from 'vitest';
import manifestJson from '../public/models/manifest.json';
import enemiesJson from '../../../data/enemies.json';

interface ModelEntry { size: number }
interface EnemyDef { id: string; layer: 'air' | 'sea' | 'ground' }

const manifest = manifestJson as unknown as { models: Record<string, ModelEntry> };
const enemies = enemiesJson as unknown as EnemyDef[];

/** renderer.ts: deniz modelleri x1.6, kara x1.3, hava x1 ölçeklenir */
const LAYER_SCALE = { sea: 1.6, ground: 1.3, air: 1 } as const;
const screenSize = (id: string): number => {
  const e = enemies.find((d) => d.id === id);
  const m = manifest.models[id];
  if (!e || !m) throw new Error(`eksik: ${id}`);
  return m.size * LAYER_SCALE[e.layer];
};

describe('düşman model boyut sırası (ekrandaki boy = size x katman ölçeği)', () => {
  const drone = screenSize('swarm_drone');
  const jet = screenSize('jet');
  const seaShips = enemies.filter((e) => e.layer === 'sea' && manifest.models[e.id]).map((e) => e.id);

  it('deniz düşmanı var', () => {
    expect(seaShips.length).toBeGreaterThan(0);
  });

  it.each(seaShips)('%s: dronun en az 3 katı ve jetten büyük', (id) => {
    const s = screenSize(id);
    expect(s).toBeGreaterThanOrEqual(drone * 3);
    expect(s).toBeGreaterThan(jet);
  });

  it('jet dronun en az 2 katı', () => {
    expect(jet).toBeGreaterThanOrEqual(drone * 2);
  });
});
