import { describe, expect, it } from 'vitest';
import { ENEMY_BULLET_CAP, ENEMY_BULLET_CAP_BOSS, World, enemyById, mapById, onScreen, type Enemy, type EnemyDef, type InputFrame, type MapDef, type WeaponDef } from '../src';

/** ekran tavanı: aynı anda sahadaki düşman mermisi normal aşamada ENEMY_BULLET_CAP, boss varken ENEMY_BULLET_CAP_BOSS'u aşmaz */
const NEUTRAL = { hp: 1, fireInterval: 1, bulletSpeed: 1, easeIn: 1, easeLen: 1 };
const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };

function ship(w: World, uid: number, x: number, weapons: WeaponDef[], boss = false): Enemy {
  const def: EnemyDef = { ...enemyById('gunboat'), behavior: 'hover', fire: null, hp: 1e9, weapons, ...(boss ? { boss: 'mini' as const } : {}) };
  const e: Enemy = {
    uid, def, aim: Math.PI, x, y: 0, z: w.scroll + 25, hp: 1e9, maxHp: 1e9, t: 0, baseX: x, phase: 0, vx: 0, vz: 0, hx: 0, hz: -1,
    fireCd: 0, pattern: 'sea', hitFlash: 1, yaw: 0,
    weapons: weapons.map((k) => ({ cd: k.delay ?? 0, burstLeft: 0, burstAngle: 0, salvo: 0 })),
    bossState: boss ? 'hold' : undefined,
  };
  w.enemies.push(e);
  return e;
}

/** 8 ateşli gemi (fan + seri), isteğe bağlı boss; `secs` saniye koşar, her karede sahadaki ve ekrandaki mermiyi ölçer */
function crowd(boss: boolean, secs: number) {
  const map: MapDef = { ...mapById('1-1'), length: 5000, spawns: [], tuning: NEUTRAL };
  const w = new World(map, 'tb2', { god: true, noEscapeCheck: true });
  const ships: Enemy[] = [];
  for (let k = 0; k < 8; k++) {
    const weapons: WeaponDef[] = [
      { at: [0, 0], interval: 0.6, speed: 4, damage: 1, pattern: 'fan', shots: 3, spread: 0.2, delay: 0.1 + k * 0.05 },
      { at: [0.5, 0], interval: 0.9, speed: 5, damage: 1, pattern: 'burst', burst: 3, burstGap: 0.1, delay: 0.3 },
    ];
    ships.push(ship(w, 900 + k, -7 + k * 2, weapons));
  }
  if (boss) ships.push(ship(w, 990, 0, [{ at: [0, 0], interval: 0.8, speed: 4, damage: 1, pattern: 'ring', shots: 8, delay: 0.2 }], true));
  let peak = 0;
  let peakScreen = 0;
  for (let f = 0; f < 60 * secs; f++) {
    for (const e of ships) {
      e.x = e.baseX;
      e.z = w.scroll + 25;
    }
    w.step(idle);
    peak = Math.max(peak, w.enemyBullets.length);
    peakScreen = Math.max(peakScreen, w.enemyBullets.filter((b) => onScreen(b.x, b.y, b.z - w.scroll)).length);
  }
  return { w, peak, peakScreen };
}

describe('ekran mermi tavanı', () => {
  it('normal aşama: kalabalık ateşte sahadaki düşman mermisi ENEMY_BULLET_CAP aşılmaz (tavan gerçekten devrede)', () => {
    const { w, peak, peakScreen } = crowd(false, 12);
    expect(peak).toBeLessThanOrEqual(ENEMY_BULLET_CAP);
    expect(peakScreen).toBeLessThanOrEqual(ENEMY_BULLET_CAP);
    expect(peak).toBeGreaterThanOrEqual(ENEMY_BULLET_CAP - 2);
    expect(w.fireStats.deferredCap).toBeGreaterThan(0);
  });

  it('boss varken tavan ENEMY_BULLET_CAP_BOSS: normal tavanı aşar, boss tavanını aşmaz', () => {
    const { peak, peakScreen } = crowd(true, 12);
    expect(peak).toBeLessThanOrEqual(ENEMY_BULLET_CAP_BOSS);
    expect(peakScreen).toBeLessThanOrEqual(ENEMY_BULLET_CAP_BOSS);
    expect(peak).toBeGreaterThan(ENEMY_BULLET_CAP);
  });

  it('tavandan büyük salvo bölünmez: yalnız saha boşken bütün olarak atılır', () => {
    const run = (fake: number) => {
      const map: MapDef = { ...mapById('1-1'), length: 5000, spawns: [], tuning: NEUTRAL };
      const w = new World(map, 'tb2', { god: true, noEscapeCheck: true });
      const e = ship(w, 900, -4, [{ at: [0, 0], interval: 9, speed: 4, damage: 1, pattern: 'ring', shots: ENEMY_BULLET_CAP + 2, delay: 0.1 }]);
      for (let i = 0; i < fake; i++) w.enemyBullets.push({ x: 9, y: 0, z: w.scroll + 30, vx: 0, vz: w.scrollSpeed, dmg: 0, life: 3, shot: 'shell', y0: 0 });
      for (let f = 0; f < 30; f++) {
        e.x = -4;
        e.z = w.scroll + 25;
        w.step(idle);
      }
      return { n: w.enemyBullets.length, salvos: w.fireStats.salvos };
    };
    expect(run(0)).toEqual({ n: ENEMY_BULLET_CAP + 2, salvos: 1 });
    expect(run(1)).toEqual({ n: 1, salvos: 0 });
  });
});
