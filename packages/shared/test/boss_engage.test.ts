import { describe, expect, it } from 'vitest';
import { BOSS_CLEAR_DELAY, BOSS_ENGAGE_MOVE_DELAY, BOSS_OZ_GATHER_MAX, BOSS_SCREEN_CLEAR_BEAT, World, mapById, type Enemy, type InputFrame, type MapDef, type MapTuning, type WorldEvent } from '../src';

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
  it('kristal yoksa BOSS_CLEAR_DELAY + BOSS_SCREEN_CLEAR_BEAT sonra cleared', () => {
    const w = new World(bossMap(), 'tb2', { god: true });
    untilIntroEnds(w);
    boss(w)!.hp = 0;
    const n = Math.round((BOSS_CLEAR_DELAY + BOSS_SCREEN_CLEAR_BEAT) / DT);
    for (let i = 0; i < n - 3; i++) w.step(idle);
    expect(w.finished).toBe(false);
    for (let i = 0; i < 8; i++) w.step(idle);
    expect(w.finished).toBe(true);
    expect(w.result?.cleared).toBe(true);
  });

  it('ekran temizlenince kanat topu da susar, bitişte havada mermi kalmaz', () => {
    const w = new World(bossMap(), 'tb2', { god: true, upgrades: { wingGun: 3 } });
    untilIntroEnds(w);
    for (let i = 0; i < 60; i++) w.step(idle);
    expect(w.bullets.some((b) => b.wingGun)).toBe(true);
    boss(w)!.hp = 0;
    let guard = 0;
    while (!w.finished && guard++ < 60 * 20) w.step(idle);
    expect(w.finished).toBe(true);
    expect(w.bullets).toHaveLength(0);
  });

  it('bölüm sonu boss\'u güçlendirme/sarf düşürmez', () => {
    for (let seed = 0; seed < 5; seed++) {
      const w = new World(bossMap(), 'tb2', { god: true });
      untilIntroEnds(w);
      for (let i = 0; i < seed * 7; i++) w.step(idle);
      const before = w.pickups.length;
      const b = boss(w)!;
      expect(b.finale).toBe(true);
      b.hp = 0;
      (w as unknown as { kill(e: Enemy): void }).kill(b);
      expect(w.pickups.length).toBe(before);
    }
  });

  it('ara boss öldürülünce çoğunlukla onarım (can) bırakır', () => {
    let heals = 0;
    const N = 12;
    for (let seed = 0; seed < N; seed++) {
      // gunship ara boss: haritada ardından gelen bir boss daha var, bölüm sonu değil
      const m: MapDef = { ...bossMap(), length: 600, spawns: [...bossMap().spawns, { at: 400, enemy: 'destroyer', pattern: 'sea', count: 1 }] };
      const w = new World(m, 'tb2', { god: true });
      untilIntroEnds(w);
      for (let i = 0; i < seed * 7; i++) w.step(idle);
      const b = boss(w)!;
      expect(b.finale).toBeFalsy();
      w.pickups = [];
      b.hp = 0;
      (w as unknown as { kill(e: Enemy): void }).kill(b);
      if (w.pickups.some((p) => p.kind === 'heal')) heals++;
    }
    expect(heals).toBeGreaterThanOrEqual(N * 0.6);
  });

  it('önce bütün Öz oyuncuya uçar, sonra ekran temizlenir, sonra biter', () => {
    const w = new World(bossMap(), 'tb2');
    untilIntroEnds(w);
    // boss ateş etsin: temizlenecek düşman mermisi olsun
    for (let i = 0; i < 60 * 2; i++) {
      w.step(idle);
      w.player.hp = w.player.maxHp;
    }
    const b = boss(w)!;
    b.hp = 0;
    (w as unknown as { kill(e: Enemy): void }).kill(b);
    expect(w.crystals.length).toBeGreaterThan(0);
    const hpAtKill = w.player.hp;
    let clearedAt = -1;
    let clearEvents = 0;
    let t = 0;
    for (let i = 0; i < 60 * (BOSS_OZ_GATHER_MAX + 2) && !w.finished; i++) {
      w.step(idle);
      t += DT;
      const clears = w.events.filter((ev) => ev.type === 'shotClear').length;
      if (clears > 0 || (clearedAt < 0 && w.enemyBullets.length === 0 && w.crystals.length === 0 && t >= BOSS_CLEAR_DELAY)) {
        if (clearedAt < 0) clearedAt = t;
        clearEvents += clears;
      }
      // temizlikten önce kristaller bitmiş olmalı; temizlikten sonra yeni mermi yok
      if (clearedAt >= 0) {
        expect(w.crystals.length).toBe(0);
        expect(w.enemyBullets.length).toBe(0);
        expect(w.bullets.length).toBe(0);
        expect(w.bombs.length).toBe(0);
      }
    }
    expect(w.finished).toBe(true);
    expect(w.result?.cleared).toBe(true);
    // kristaller bitiş vakumuyla değil, uçarak toplandı; hiçbiri kaçmadı
    expect(w.ozMissed).toBe(0);
    expect(clearedAt).toBeGreaterThanOrEqual(BOSS_CLEAR_DELAY - DT);
    expect(clearedAt).toBeLessThan(BOSS_OZ_GATHER_MAX);
    expect(t - clearedAt).toBeGreaterThanOrEqual(BOSS_SCREEN_CLEAR_BEAT - 2 * DT);
    expect(clearEvents).toBeGreaterThan(0);
    // boss sonrası kalan mermiler zarar vermez
    expect(w.player.hp).toBe(hpAtKill);
  });
});
