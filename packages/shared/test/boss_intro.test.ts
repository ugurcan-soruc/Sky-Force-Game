import { describe, expect, it } from 'vitest';
import { BOSS_INTRO_TIME, World, mapById, type Enemy, type InputFrame, type MapDef, type MapTuning, type WorldEvent } from '../src';

/** boss girişi ("sinematik"): inişten ad bandı bitene dek ne boss ne oyuncu ateş eder; boss dokunulmazdır; sonra savaş başlar */
const NEUTRAL: MapTuning = { hp: 1, fireInterval: 1, bulletSpeed: 1, easeIn: 1, easeLen: 1 };
const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const DT = 1 / 60;

function introMap(bossCount: number): MapDef {
  const m = mapById('1-3');
  return {
    ...m,
    length: 10,
    spawns: [
      { at: 0, enemy: 'gunship', pattern: 'line', count: bossCount, x: 0, width: 6 },
    ],
    tuning: NEUTRAL,
  };
}

interface Frame {
  /** adım sonunda giriş sürüyor mu (sürüyorsa adımın tamamı girişteydi) */
  intro: boolean;
  events: WorldEvent[];
  bossHp: number[];
}

function run(w: World, seconds: number, onStep?: (i: number) => void): Frame[] {
  const out: Frame[] = [];
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    onStep?.(i);
    w.step(idle);
    out.push({ intro: w.bossIntro(), events: [...w.events], bossHp: w.enemies.filter((e) => e.def.boss).map((e) => e.hp) });
  }
  return out;
}

const bosses = (w: World): Enemy[] => w.enemies.filter((e) => e.def.boss && e.hp > 0);

describe('boss girişi', () => {
  it('girişte boss ve oyuncu ateş etmez; boss hasar almaz; giriş bitince ateş başlar', () => {
    const w = new World(introMap(1), 'tb2', { god: true });
    const frames = run(w, 25);
    const introFrames = frames.filter((f) => f.intro);
    expect(introFrames.length).toBeGreaterThan(60);
    // giriş sürekli bir aralık: ilk kareden (boss doğumu) hold + BOSS_INTRO_TIME'a dek
    const lastIntro = frames.lastIndexOf(introFrames[introFrames.length - 1]!);
    expect(frames.slice(0, lastIntro + 1).every((f) => f.intro)).toBe(true);
    for (const f of introFrames) {
      expect(f.events.filter((ev) => ev.type === 'enemyFire' || ev.type === 'fire' || ev.type === 'bossWarn')).toHaveLength(0);
      for (const hp of f.bossHp) expect(hp).toBe(w.enemies.find((e) => e.def.boss)!.maxHp);
    }
    // iniş bitip hold'a girdikten sonra tam BOSS_INTRO_TIME sürer
    const holdAt = frames.findIndex((f) => f.events.some((ev) => ev.type === 'bossPhase' && ev.phase === 'hold'));
    expect(holdAt).toBeGreaterThan(0);
    expect(lastIntro - holdAt).toBeGreaterThanOrEqual(Math.round(BOSS_INTRO_TIME / DT) - 3);
    expect(lastIntro - holdAt).toBeLessThanOrEqual(Math.round(BOSS_INTRO_TIME / DT) + 1);
    // giriş bitince hem oyuncu hem boss ateşe başlar (boss tek başına gelir: eskort yok)
    const after = frames.slice(lastIntro + 1);
    const evs = after.flatMap((f) => f.events);
    expect(evs.some((ev) => ev.type === 'fire')).toBe(true);
    const bossUids = new Set(bosses(w).map((b) => b.uid));
    const fires = evs.filter((ev) => ev.type === 'enemyFire');
    expect(fires.some((ev) => ev.type === 'enemyFire' && ev.uid !== undefined && bossUids.has(ev.uid))).toBe(true);
    // oyuncu atışı boss'a artık hasar verir
    expect(Math.min(...after[after.length - 1]!.bossHp)).toBeLessThan(w.enemies.find((e) => e.def.boss)!.maxHp);
  });

  it('boss silahları giriş bitince aynı karede patlamaz (sayaçlar girişte donuk)', () => {
    const w = new World(introMap(1), 'tb2', { god: true });
    const frames = run(w, 25);
    const lastIntro = frames.map((f) => f.intro).lastIndexOf(true);
    const bossUids = new Set(bosses(w).map((b) => b.uid));
    const first = frames.slice(lastIntro + 1).find((f) => f.events.some((ev) => ev.type === 'enemyFire' && ev.uid !== undefined && bossUids.has(ev.uid)));
    expect(first).toBeDefined();
    const salvo = first!.events.filter((ev) => ev.type === 'enemyFire' && ev.uid !== undefined && bossUids.has(ev.uid));
    expect(salvo.length).toBeLessThan(bosses(w)[0]!.def.weapons!.length);
  });

  it('ikiz boss: biri girişteyse giriş sürer; ikisi de bitince savaş başlar', () => {
    const w = new World(introMap(2), 'tb2', { god: true });
    let guard = 0;
    while (bosses(w).filter((b) => b.bossState === 'hold').length < 2 && guard++ < 60 * 60) w.step(idle);
    const bs = bosses(w);
    expect(bs).toHaveLength(2);
    expect(w.bossIntro()).toBe(true);
    // biri erken biter, öteki sürer: giriş hâlâ açık, kimse ateş etmez
    bs[0]!.introT = 0;
    bs[1]!.introT = 1;
    const fr = run(w, 0.9);
    for (const f of fr) {
      expect(f.intro).toBe(true);
      expect(f.events.filter((ev) => ev.type === 'enemyFire' || ev.type === 'fire')).toHaveLength(0);
    }
    const rest = run(w, 25);
    expect(rest.some((f) => !f.intro)).toBe(true);
    expect(w.bossIntro()).toBe(false);
    expect(rest.flatMap((f) => f.events).some((ev) => ev.type === 'fire')).toBe(true);
  });

  it('girişte uçuştaki oyuncu mermisi boss\'a hasar vermez', () => {
    const w = new World(introMap(1), 'tb2', { god: true });
    let guard = 0;
    while (!bosses(w).some((b) => b.bossState === 'hold') && guard++ < 60 * 60) w.step(idle);
    const b = bosses(w)[0]!;
    expect(w.bossIntro()).toBe(true);
    // boss'un tam üstünde, uçuşta mermiler
    for (let i = 0; i < 5; i++) w.bullets.push({ x: b.x, y: b.y, z: b.z - 0.5, vx: 0, vz: 20, dmg: 50, life: 2, kind: 'mam_c', age: 0, bay: true });
    w.step(idle);
    expect(b.hp).toBe(b.maxHp);
  });

  it('girişte güçlendirme ve kalkan süreleri azalmaz; giriş bitince akar', () => {
    const w = new World(introMap(1), 'tb2', { god: true });
    w.step(idle);
    expect(w.bossIntro()).toBe(true);
    const p = w.player;
    p.overdriveTimer = 5;
    p.powerTimer = 5;
    p.pierceTimer = 5;
    p.boostOn = { overdrive: true, power: true, pierce: true };
    p.magnetTimer = 5;
    p.shieldTimer = 5;
    let n = 0;
    while (w.bossIntro() && n++ < 60 * 30) w.step(idle);
    expect(w.bossIntro()).toBe(false);
    expect(n).toBeGreaterThan(60);
    // girişin son karesi dahil hiç azalmadı (en çok giriş bittiği tek kare kadar)
    for (const t of [p.overdriveTimer, p.powerTimer, p.pierceTimer, p.magnetTimer, p.shieldTimer]) expect(t).toBeGreaterThanOrEqual(5 - DT - 1e-9);
    run(w, 1);
    for (const t of [p.overdriveTimer, p.powerTimer, p.pierceTimer, p.magnetTimer, p.shieldTimer]) expect(t).toBeLessThan(4.1);
  });
});
