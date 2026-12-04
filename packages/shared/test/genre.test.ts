import { describe, expect, it } from 'vitest';
import {
  SCROLL_SPEED,
  SIM_DT,
  World,
  createProfile,
  enemyById,
  isMapUnlocked,
  mapById,
  markCleared,
  type Enemy,
  type InputFrame,
  type MapDef,
  type SpawnEvent,
} from '../src';

const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const NEUTRAL = { hp: 1, fireInterval: 1, bulletSpeed: 1, easeIn: 1, easeLen: 1 };
const mapOf = (spawns: SpawnEvent[], length = 5000): MapDef => ({
  ...mapById('1-1'),
  length,
  spawns,
  tuning: NEUTRAL,
});
type Internals = { collide(): void; kill(e: Enemy): void; damagePlayer(d: number): void; finish(c: boolean): void };
const internals = (w: World) => w as unknown as Internals;
const spawnOne = (w: World, id: string): Enemy => {
  const def = enemyById(id);
  const e: Enemy = {
    uid: 90000 + w.enemies.length,
    def,
    aim: Math.PI,
    x: 0,
    y: 6.5,
    z: w.player.z + 10,
    hp: 1,
    maxHp: 1,
    t: 0,
    baseX: 0,
    phase: 0,
    vx: 0,
    vz: 0,
    hx: 0,
    hz: -1,
    fireCd: 1e9,
    pattern: 'line',
    hitFlash: 1,
    bossState: def.boss ? 'hold' : undefined,
  };
  w.enemies.push(e);
  return e;
};
const kill = (w: World, e: Enemy) => {
  e.hp = 0;
  internals(w).kill(e);
};

describe('A) gövde teması hasar vermez', () => {
  for (const id of ['swarm_drone', 'jet', 'helicopter']) {
    it(`${id}: oyuncunun üstündeyken hasar yok, düşman yaşar, kill olayı yok`, () => {
      const w = new World(mapOf([]), 'tb2', { god: false });
      w.step(idle);
      const e = spawnOne(w, id);
      e.hp = e.maxHp = 100;
      e.x = w.player.x;
      e.z = w.player.z;
      w.bullets.length = 0; // oyuncunun kendi mermisi düşmana hasar vermesin
      internals(w).collide();
      expect(w.events.some((ev) => ev.type === 'kill')).toBe(false);
      expect(e.hp).toBe(100);
      expect(w.player.hp).toBe(w.player.maxHp);
      expect(w.damageTaken).toBe(0);
    });
  }

  it('düşman mermisi hâlâ hasar verir', () => {
    const w = new World(mapOf([]), 'tb2', { god: false });
    w.step(idle);
    const p = w.player;
    w.enemyBullets.push({ x: p.x, y: p.y, z: p.z, vx: 0, vz: 0, dmg: 10, life: 1, shot: 'shell' });
    internals(w).collide();
    expect(p.hp).toBe(p.maxHp - 10);
  });

  for (const startX of [-8, 0, 8]) {
    it(`sürü dronu oyuncunun üstüne binmez: yanından geçer (başlangıç x=${startX})`, () => {
      const w = new World(mapOf([{ at: 0, enemy: 'swarm_drone', pattern: 'line', count: 4, x: startX, width: 6 }]), 'tb2', { god: false });
      let minAbsDx = Infinity;
      const crossed = new Set<number>();
      const prevRel = new Map<number, number>();
      for (let i = 0; i < 60 * 25; i++) {
        w.step(idle);
        for (const e of w.enemies) {
          const rel = e.z - w.player.z;
          const prev = prevRel.get(e.uid);
          if (prev !== undefined && prev > 0 && rel <= 0 && !crossed.has(e.uid)) {
            crossed.add(e.uid);
            minAbsDx = Math.min(minAbsDx, Math.abs(e.x - w.player.x));
          }
          prevRel.set(e.uid, rel);
        }
      }
      expect(crossed.size).toBeGreaterThan(0);
      expect(minAbsDx).toBeGreaterThan(1.2);
      expect(w.damageTaken).toBe(0);
    });
  }
});

describe('B) Öz kristalleri ve pickup', () => {
  it('Öz düşmesi pickup zarlarının rng sırasını bozmaz (aynı tohumla pickup kararı aynı)', () => {
    const w = new World(mapOf([]), 'tb2', { god: true });
    w.step(idle);
    const vals = [0, 0.1];
    let i = 0;
    w.rng.next = () => vals[Math.min(i++, vals.length - 1)]!;
    kill(w, spawnOne(w, 'helicopter'));
    expect(w.pickups.length).toBe(1);
    expect(w.pickups[0]!.kind).toBe('weapon');
  });

  it('ölen büyük düşman Öz kristali saçar (world.crystals)', () => {
    const w = new World(mapOf([]), 'tb2', { god: true });
    w.step(idle);
    for (let n = 0; n < 6; n++) kill(w, spawnOne(w, 'corvette'));
    expect(w.crystals.length).toBeGreaterThan(0);
  });
});

describe('markCleared', () => {
  it('kazanılan harita bir kez eklenir; sıradaki harita açılır', () => {
    const p = createProfile('t', 0);
    const order = ['1-1', '1-2', '1-3'];
    expect(isMapUnlocked(p, '1-2', order)).toBe(false);
    markCleared(p, '1-1');
    markCleared(p, '1-1');
    expect(p.cleared).toEqual(['1-1']);
    expect(isMapUnlocked(p, '1-2', order)).toBe(true);
    expect(isMapUnlocked(p, '1-3', order)).toBe(false);
  });
});
