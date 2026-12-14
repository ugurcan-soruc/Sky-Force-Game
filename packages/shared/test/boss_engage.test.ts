import { describe, expect, it } from 'vitest';
import { BOSS_CLEAR_DELAY, BOSS_ENGAGE_MOVE_DELAY, World, mapById, type Enemy, type InputFrame, type MapDef, type MapTuning, type WorldEvent } from '../src';

/** boss giriş sonrası hemen saldırır/hareket eder; son boss ölünce seviye BOSS_CLEAR_DELAY sonra biter */
const NEUTRAL: MapTuning = { hp: 1, fireInterval: 1, bulletSpeed: 1, easeIn: 1, easeLen: 1 };
const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const DT = 1 / 60;

function bossMap(): MapDef {
  const m = mapById('1-3');
  return { ...m, length: 10, spawns: [{ at: 0, enemy: 'gunship', pattern: 'line', count: 1, x: 0, width: 6 }], tuning: NEUTRAL };
}

const boss = (w: World): Enemy | undefined => w.enemies.find((e) => e.def.boss && e.hp > 0);

/** giriş bitene dek ilerler (bossIntro true -> false); ilk giriş karesinden sonra çağrılır */
function untilIntroEnds(w: World): void {
  let guard = 0;
  while (!(boss(w)?.bossState === 'hold' && (boss(w)!.introT ?? 0) > 0) && guard++ < 60 * 60) w.step(idle);
  guard = 0;
  while ((boss(w)!.introT ?? 0) > 0 && guard++ < 60 * 10) w.step(idle);
}

describe('boss giriş sonrası hemen saldırı', () => {
  it('giriş biter bitmez ~0,1 sn içinde ilk uyarı/atış gelir', () => {
    const w = new World(bossMap(), 'tb2', { god: true });
    untilIntroEnds(w);
    const evs: WorldEvent[] = [];
    for (let i = 0; i < Math.round(0.1 / DT) + 1; i++) {
      w.step(idle);
      evs.push(...w.events);
    }
    const uid = boss(w)!.uid;
    expect(evs.some((ev) => (ev.type === 'enemyFire' || ev.type === 'bossWarn') && ev.uid === uid)).toBe(true);
  });

  it('ilk manevra ~0,3 sn sonra başlar', () => {
    const w = new World(bossMap(), 'tb2', { god: true });
    untilIntroEnds(w);
    const b = boss(w)!;
    let t = 0;
    let guard = 0;
    while (b.mv?.kind === 'idle' && guard++ < 60 * 5) {
      w.step(idle);
      t += DT;
    }
    expect(b.mv?.kind).not.toBe('idle');
    expect(t).toBeGreaterThanOrEqual(BOSS_ENGAGE_MOVE_DELAY - 2 * DT);
    expect(t).toBeLessThanOrEqual(BOSS_ENGAGE_MOVE_DELAY + 3 * DT);
  });
});

describe('son boss ölünce seviye biter', () => {
  it('BOSS_CLEAR_DELAY öncesi bitmez, sonrası cleared', () => {
    const w = new World(bossMap(), 'tb2', { god: true });
    untilIntroEnds(w);
    boss(w)!.hp = 0;
    const n = Math.round(BOSS_CLEAR_DELAY / DT);
    for (let i = 0; i < n - 3; i++) w.step(idle);
    expect(w.finished).toBe(false);
    for (let i = 0; i < 8; i++) w.step(idle);
    expect(w.finished).toBe(true);
    expect(w.result?.cleared).toBe(true);
  });
});
