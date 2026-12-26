import { describe, expect, it } from 'vitest';
import { SHOT_DAMAGE_MUL, HP_SCALE, SCROLL_SPEED, SIM_DT, World, createProfile, enemyById, isMapUnlocked, mapById, markCleared, type Enemy, type InputFrame, type MapDef, type SpawnEvent } from '../src';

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

describe('A) gövde teması: kamikaze dron, jet ve helikopter çarpar (boss ve kara/deniz gövdesi çarpmaz)', () => {
  // kullanıcı ölçeği TB2 = 100 can: jet 20, helikopter 15 (1-1, harita çarpanı 1)
  for (const [id, dmg] of [['jet', 20], ['interceptor', 20], ['old_fighter', 20], ['crop_duster', 20], ['helicopter', 15], ['tiltrotor', 15]] as const) {
    it(`${id}: oyuncuya değince düşer, ${dmg} hasar; puan, Öz ve öldürme yok`, () => {
      const w = new World(mapOf([]), 'tb2', { god: false });
      w.step(idle);
      expect(w.player.maxHp).toBe(100);
      expect(w.tuning.damage).toBe(1);
      const e = spawnOne(w, id);
      e.hp = e.maxHp = 100;
      e.x = w.player.x;
      e.z = w.player.z;
      w.bullets.length = 0; // oyuncunun kendi mermisi düşmana hasar vermesin
      const score = w.score;
      const oz = w.ozCollected;
      internals(w).collide();
      expect(e.hp).toBeLessThanOrEqual(0);
      expect(w.player.hp).toBeCloseTo(w.player.maxHp - dmg, 9);
      expect(w.damageTaken).toBeCloseTo(dmg, 9);
      expect(w.score).toBe(score);
      expect(w.ozCollected).toBe(oz);
      expect(w.kills).toBe(0);
      expect(w.events.some((ev) => ev.type === 'kill' && ev.points === 0)).toBe(true);
      expect(w.events.some((ev) => ev.type === 'playerHit' && ev.cause === 'ram' && ev.by === e.uid)).toBe(true);
    });
  }

  it('jet/helikopter çarpma hasarı harita hasar çarpanıyla artmaz (3-1 çarpanında da 20 / 15)', () => {
    for (const [id, dmg] of [['jet', 20], ['helicopter', 15]] as const) {
      const w = new World(mapOf([]), 'tb2', { god: false });
      w.step(idle);
      (w.tuning as { damage: number }).damage = 1.6;
      const e = spawnOne(w, id);
      e.x = w.player.x;
      e.z = w.player.z;
      w.bullets.length = 0;
      internals(w).collide();
      expect(w.damageTaken).toBeCloseTo(dmg, 9);
    }
  });

  for (const guard of ['roll', 'shield', 'invuln'] as const) {
    it(`jet ve helikopter ${guard} sırasında düşer ama hasar vermez`, () => {
      for (const id of ['jet', 'helicopter']) {
        const w = new World(mapOf([]), 'tb2', { god: false });
        w.step(idle);
        if (guard === 'roll') w.player.rollTimer = 0.5;
        else if (guard === 'shield') w.player.shieldTimer = 1;
        else w.player.invuln = 0.5;
        const e = spawnOne(w, id);
        e.x = w.player.x;
        e.z = w.player.z;
        w.bullets.length = 0;
        internals(w).collide();
        expect(e.hp).toBeLessThanOrEqual(0);
        expect(w.player.hp).toBe(w.player.maxHp);
        expect(w.damageTaken).toBe(0);
      }
    });
  }

  for (const id of ['gunship', 'bomber', 'ace_fighter', 'heavy_lifter', 'bomber_heavy']) {
    it(`${id} (boss) çarpmaz: düşmez, çarpma hasarı yok`, () => {
      const w = new World(mapOf([]), 'tb2', { god: false });
      w.step(idle);
      const e = spawnOne(w, id);
      e.hp = e.maxHp = 1000;
      e.x = w.player.x;
      e.z = w.player.z;
      w.bullets.length = 0;
      internals(w).collide();
      expect(e.hp).toBe(1000);
      expect(w.events.some((ev) => ev.type === 'kill')).toBe(false);
      expect(w.events.some((ev) => ev.type === 'playerHit' && ev.cause === 'ram')).toBe(false);
    });
  }

  it('düşman mermisi hâlâ hasar verir', () => {
    const w = new World(mapOf([]), 'tb2', { god: false });
    w.step(idle);
    const p = w.player;
    w.enemyBullets.push({ x: p.x, y: p.y, z: p.z, vx: 0, vz: 0, dmg: 1, life: 1, shot: 'shell' });
    internals(w).collide();
    expect(p.hp).toBeCloseTo(p.maxHp - HP_SCALE * SHOT_DAMAGE_MUL.shell!, 9);
  });

  it('kamikaze dron oyuncuya değince patlar: hasar verir, puan ve Öz vermez', () => {
    const w = new World(mapOf([]), 'tb2', { god: false });
    w.step(idle);
    const e = spawnOne(w, 'swarm_drone');
    e.x = w.player.x;
    e.z = w.player.z;
    const score = w.score;
    w.bullets.length = 0;
    internals(w).collide();
    expect(e.hp).toBeLessThanOrEqual(0);
    expect(w.player.hp).toBeLessThan(w.player.maxHp);
    expect(w.score).toBe(score);
    expect(w.kills).toBe(0);
    expect(w.events.some((ev) => ev.type === 'kill' && ev.points === 0)).toBe(true);
  });

  it('kamikaze dron fıçı tonosu sırasında patlar ama hasar vermez', () => {
    const w = new World(mapOf([]), 'tb2', { god: false });
    w.step(idle);
    w.player.rollTimer = 0.5;
    const e = spawnOne(w, 'swarm_drone');
    e.x = w.player.x;
    e.z = w.player.z;
    internals(w).collide();
    expect(e.hp).toBeLessThanOrEqual(0);
    expect(w.player.hp).toBe(w.player.maxHp);
  });

  it('kıpırdamayan oyuncuya dronlar dalar ve çarpar', () => {
    const w = new World(mapOf([{ at: 0, enemy: 'swarm_drone', pattern: 'line', count: 4, x: 0, width: 6 }]), 'tb2', { god: false });
    for (let i = 0; i < 60 * 25; i++) {
      w.step(idle);
      w.bullets.length = 0; // oyuncu otomatik ateş eder; dronları vurmasın
    }
    expect(w.damageTaken).toBeGreaterThan(0);
  });

  for (const startX of [-8, 0, 8]) {
    it(`dron dalışından yana kayarak kaçılabilir (başlangıç x=${startX})`, () => {
      const w = new World(mapOf([{ at: 0, enemy: 'swarm_drone', pattern: 'line', count: 1, x: startX, width: 0 }]), 'tb2', { god: false });
      let dodge = 0;
      for (let i = 0; i < 60 * 25; i++) {
        const e = w.enemies[0];
        // son anda (dron ~8 birim kala) dronun ters tarafına kaç. Erken kaçana dron yeniden döner (~14 birimde yakalar).
        if (e && dodge === 0 && e.z - w.player.z < 8) dodge = e.x > w.player.x ? -1 : 1;
        w.step({ ...idle, axisX: dodge });
        w.bullets.length = 0;
      }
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

  // görevin Öz hedefi haritanın planlı düşmanlarına bölünür: haritada en az bir grup olmalı
  it('ölen büyük düşman Öz kristali saçar (world.crystals)', () => {
    const w = new World(mapOf([{ at: 900, enemy: 'corvette', pattern: 'line', count: 6 }]), 'tb2', { god: true });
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
