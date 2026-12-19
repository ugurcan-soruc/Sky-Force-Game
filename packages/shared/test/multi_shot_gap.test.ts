import { describe, expect, it } from 'vitest';
import { ENEMY_MULTI_GAP, World, mapById, type Bullet, type InputFrame, type MapDef, type SpawnEvent } from '../src';

const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const mapOf = (spawns: SpawnEvent[]): MapDef => ({ ...mapById('1-1'), length: 5000, spawns, tuning: { hp: 1, fireInterval: 1, bulletSpeed: 1, easeIn: 1, easeLen: 1 } });

/** düşmanın ilk çoklu salvosundaki (aynı karede doğan, aynı silahtan >= 2 mermi) komşu mermiler arası en küçük x-z aralığı */
function firstSalvoGap(enemy: string, pattern: SpawnEvent['pattern'], secs: number): number {
  const w = new World(mapOf([{ at: 0, enemy, pattern, count: 1, x: 0 }]), 'tb2', { god: true });
  const seen = new Set<Bullet>();
  for (let i = 0; i < 60 * secs; i++) {
    for (const e of w.enemies) e.hp = 1e9;
    w.step(idle);
    const fresh = new Map<string, Bullet[]>();
    for (const b of w.enemyBullets) {
      if (seen.has(b)) continue;
      seen.add(b);
      const key = `${b.srcUid}:${b.srcWeapon}`;
      fresh.set(key, [...(fresh.get(key) ?? []), b]);
    }
    for (const list of fresh.values()) {
      if (list.length < 2 || list.length > 3) continue;
      let gap = Infinity;
      for (let a = 0; a < list.length; a++)
        for (let b = a + 1; b < list.length; b++) gap = Math.min(gap, Math.hypot(list[a]!.x - list[b]!.x, list[a]!.z - list[b]!.z));
      return gap;
    }
  }
  throw new Error(`${enemy}: çoklu salvo görülmedi`);
}

describe('çoklu atış çıkış aralığı', () => {
  it('boss olmayan 2\'li/3\'lü atış namludan yan yana ayrık çıkar', () => {
    expect(firstSalvoGap('helicopter', 'line', 25)).toBeGreaterThanOrEqual(ENEMY_MULTI_GAP * 0.99);
    expect(firstSalvoGap('corvette', 'sea', 30)).toBeGreaterThanOrEqual(ENEMY_MULTI_GAP * 0.99);
  });
});
