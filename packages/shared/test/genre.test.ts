import { describe, expect, it } from 'vitest';
import {
  AIRCRAFT,
  MAPS,
  MEDAL_OZ_BONUS,
  OZ_MAGNET_R,
  OZ_MAX_DROPS,
  OZ_PICK_R,
  OZ_SCATTER_MAX,
  OZ_VALUE,
  RESCUE_R,
  RESCUE_SCORE,
  RESCUE_TIME,
  SCROLL_SPEED,
  SIM_DT,
  World,
  applyMissionResult,
  coastX,
  createProfile,
  enemyById,
  mapById,
  type Enemy,
  type InputFrame,
  type MapDef,
  type MedalId,
  type MissionSummary,
  type RescueDef,
  type SpawnEvent,
} from '../src';

const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const NEUTRAL = { hp: 1, fireInterval: 1, bulletSpeed: 1, easeIn: 1, easeLen: 1 };
const mapOf = (spawns: SpawnEvent[], rescues: RescueDef[] = [], length = 5000): MapDef => ({
  ...mapById('1-1'),
  length,
  spawns,
  rescues,
  tuning: NEUTRAL,
});
type Internals = { collide(): void; kill(e: Enemy): void; damagePlayer(d: number): void; finish(c: boolean): void };
const internals = (w: World) => w as unknown as Internals;
const spawnOne = (w: World, id: string): Enemy => {
  const def = enemyById(id);
  const e: Enemy = {
    uid: 90000 + w.enemies.length,
    def,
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

describe('B) Öz', () => {
  const EXPECT: Record<string, number> = {
    swarm_drone: 1,
    jet: 2,
    helicopter: 4,
    patrol_boat: 3,
    gunboat: 10,
    corvette: 12,
    frigate: 20,
    destroyer: 20,
  };
  for (const [id, n] of Object.entries(EXPECT)) {
    it(`${id} ölünce ${n} parça düşer`, () => {
      const w = new World(mapOf([]), 'tb2', { god: true });
      w.step(idle);
      kill(w, spawnOne(w, id));
      expect(w.ozDrops.length).toBe(n);
      for (const d of w.ozDrops) expect(d.value).toBe(OZ_VALUE);
    });
  }

  it('saçılma deterministik; parçalar ölüm noktası çevresinde yerleşir ve sonra dünyaya sabit kalır', () => {
    const run = () => {
      const w = new World(mapOf([]), 'tb2', { god: true });
      w.step(idle);
      const e = spawnOne(w, 'gunboat');
      e.x = -6;
      e.z = w.player.z + 15;
      const dz = e.z;
      kill(w, e);
      for (let i = 0; i < 90; i++) w.step({ ...idle, dragX: 0 });
      return { w, e: { z: dz } };
    };
    const a = run();
    const b = run();
    expect(a.w.ozDrops.map((d) => [d.x, d.z])).toEqual(b.w.ozDrops.map((d) => [d.x, d.z]));
    const zs = a.w.ozDrops.map((d) => d.z);
    for (const d of a.w.ozDrops) {
      expect(Math.hypot(d.x - -6, d.z - a.e.z)).toBeLessThanOrEqual(OZ_SCATTER_MAX + 0.01);
    }
    expect(new Set(zs).size).toBeGreaterThan(1);
    // yerleştikten sonra z değişmez (dünyaya sabit)
    const before = a.w.ozDrops.map((d) => d.z);
    a.w.step(idle);
    expect(a.w.ozDrops.map((d) => d.z)).toEqual(before);
  });

  const drop = (w: World, dx: number, dz: number) => {
    w.ozDrops.push({ uid: 777 + w.ozDrops.length, x: w.player.x + dx, y: 7, z: w.player.z + SCROLL_SPEED * SIM_DT + dz, vx: 0, vz: 0, age: 1, pull: 0, value: OZ_VALUE });
    return w.ozDrops[w.ozDrops.length - 1]!;
  };

  it('toplama yarıçapı içinde toplanır: world.oz artar, oz olayı çıkar', () => {
    const w = new World(mapOf([]), 'tb2', { god: true });
    w.step(idle);
    drop(w, OZ_PICK_R - 0.1, 0);
    w.step(idle);
    expect(w.oz).toBe(OZ_VALUE);
    expect(w.ozDrops.length).toBe(0);
    const ev = w.events.find((e) => e.type === 'oz');
    expect(ev).toBeDefined();
    expect(ev).toMatchObject({ type: 'oz', value: OZ_VALUE });
  });

  it('mıknatıs yarıçapında çekilir ve toplanır; dışında yerinde kalır', () => {
    const w = new World(mapOf([]), 'tb2', { god: true });
    w.step(idle);
    const far = drop(w, OZ_MAGNET_R + 0.8, 0);
    const near = drop(w, OZ_MAGNET_R - 0.5, 0);
    const farX = far.x;
    const nearD = Math.abs(near.x - w.player.x);
    w.step(idle);
    expect(far.x).toBe(farX);
    expect(far.pull).toBe(0);
    expect(Math.abs(near.x - w.player.x)).toBeLessThan(nearD);
    for (let i = 0; i < 60 && w.ozDrops.includes(near); i++) {
      near.z = w.player.z + SCROLL_SPEED * SIM_DT; // oyuncuyla birlikte kay: yalnız mıknatıs çeksin
      w.step(idle);
    }
    expect(w.oz).toBe(OZ_VALUE);
  });

  it('ekran altından çıkan parça silinir', () => {
    const w = new World(mapOf([]), 'tb2', { god: true });
    w.step(idle);
    const gone = drop(w, 9, 0);
    gone.z = w.scroll - 30;
    const kept = drop(w, -9, 0);
    kept.z = w.scroll;
    w.step(idle);
    expect(w.ozDrops).toEqual([kept]);
  });

  it(`aynı anda en çok ${OZ_MAX_DROPS} parça; dolunca en eskisi silinir`, () => {
    const w = new World(mapOf([]), 'tb2', { god: true });
    w.step(idle);
    kill(w, spawnOne(w, 'swarm_drone'));
    const first = w.ozDrops[0]!.uid;
    for (let i = 0; i < 20; i++) kill(w, spawnOne(w, 'corvette'));
    expect(w.ozDrops.length).toBe(OZ_MAX_DROPS);
    expect(w.ozDrops.some((d) => d.uid === first)).toBe(false);
    const uids = w.ozDrops.map((d) => d.uid);
    expect(uids).toEqual([...uids].sort((a, b) => a - b));
  });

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
});

describe('C) kurtarma noktaları', () => {
  /** oyuncuyla birlikte kayan nokta: bir adım sonra oyuncuyla aynı z'de olur */
  const hold = (w: World, r: { x: number; z: number }, dx = 0) => {
    r.x = w.player.x + dx;
    r.z = w.player.z + SCROLL_SPEED * SIM_DT;
  };
  const make = () => {
    const w = new World(mapOf([], [{ at: 0, x: 2 }]), 'tb2', { god: true, startX: 2 });
    w.step(idle);
    expect(w.rescues.length).toBe(1);
    return w;
  };

  it('ekrana üstten girer (spawnDz) ve dünyaya sabittir', () => {
    const w = make();
    const r = w.rescues[0]!;
    expect(r.z).toBeCloseTo(w.scroll + 60, 0);
    const z0 = r.z;
    w.step(idle);
    expect(r.z).toBe(z0);
    expect(r.progress).toBe(0);
  });

  it(`içinde kalınca ${RESCUE_TIME} sn'de dolar, +${RESCUE_SCORE} puan ve rescue olayı`, () => {
    const w = make();
    const r = w.rescues[0]!;
    const score0 = w.score;
    let events = 0;
    for (let i = 0; i < 60; i++) {
      hold(w, r, RESCUE_R - 0.2);
      w.step(idle);
    }
    expect(r.progress).toBeCloseTo(0.5, 1);
    expect(r.done).toBe(false);
    for (let i = 0; i < 70; i++) {
      hold(w, r, RESCUE_R - 0.2);
      w.step(idle);
      events += w.events.filter((e) => e.type === 'rescue').length;
    }
    expect(r.done).toBe(true);
    expect(r.progress).toBe(1);
    expect(events).toBe(1);
    expect(w.score - score0).toBe(RESCUE_SCORE);
    // bitmiş nokta yeniden puan vermez
    for (let i = 0; i < 30; i++) {
      hold(w, r);
      w.step(idle);
    }
    expect(w.score - score0).toBe(RESCUE_SCORE);
  });

  it('yarıçapın dışında dolmaz', () => {
    const w = make();
    const r = w.rescues[0]!;
    for (let i = 0; i < 200; i++) {
      hold(w, r, RESCUE_R + 0.3);
      w.step(idle);
    }
    expect(r.progress).toBe(0);
    expect(r.done).toBe(false);
  });

  it('dışarı çıkınca 2 kat hızla boşalır', () => {
    const w = make();
    const r = w.rescues[0]!;
    for (let i = 0; i < 60; i++) {
      hold(w, r);
      w.step(idle);
    }
    const full = r.progress;
    expect(full).toBeCloseTo(0.5, 1);
    for (let i = 0; i < 15; i++) {
      hold(w, r, RESCUE_R + 1);
      w.step(idle);
    }
    // 15 kare = 0.25 sn: 2 / RESCUE_TIME x 0.25 = 0.25 azalır
    expect(r.progress).toBeCloseTo(full - 0.25, 1);
    for (let i = 0; i < 40; i++) {
      hold(w, r, RESCUE_R + 1);
      w.step(idle);
    }
    expect(r.progress).toBe(0);
    expect(r.missed).toBe(false);
  });

  it('ekrandan çıkarsa missed olur ve sonradan dolmaz', () => {
    const w = new World(mapOf([], [{ at: 0, x: 6 }]), 'tb2', { god: true, startX: -8 });
    for (let i = 0; i < 60 * 14; i++) w.step(idle);
    const r = w.rescues[0]!;
    expect(r.missed).toBe(true);
    expect(r.done).toBe(false);
    expect(w.summary().rescued).toBe(0);
  });

  it('açık kurtarma noktası varken harita bitmez; kapanınca biter', () => {
    const w = new World(mapOf([], [{ at: 30, x: 6 }], 40), 'tb2', { god: true, startX: -8 });
    let finishedAt = -1;
    for (let i = 0; i < 60 * 30 && !w.finished; i++) w.step(idle);
    finishedAt = w.rescues[0]!.missed ? 1 : 0;
    expect(w.finished).toBe(true);
    expect(finishedAt).toBe(1);
  });

  it('haritalarda nokta sayısı 2/3/3/3/4; ilk/son %10 dışında, boss anına denk gelmez, x aralığında', () => {
    const counts: Record<string, number> = { '1-1': 2, '1-2': 3, '1-3': 3, '1-4': 3, '1-5': 4 };
    for (const m of MAPS) {
      const rs = m.rescues ?? [];
      expect(rs.length, m.id).toBe(counts[m.id]);
      const bosses = m.spawns.filter((s) => enemyById(s.enemy).boss);
      for (const r of rs) {
        expect(r.at, m.id).toBeGreaterThanOrEqual(m.length * 0.1);
        expect(r.at, m.id).toBeLessThanOrEqual(m.length * 0.9);
        expect(Math.abs(r.x), m.id).toBeLessThanOrEqual(7);
        for (const b of bosses) {
          const def = enemyById(b.enemy);
          const hold = def.holdTime ?? (def.boss === 'mini' ? 15 : 40);
          const lo = b.at - 10;
          const hi = def.boss === 'final' ? Infinity : b.at + hold * SCROLL_SPEED + 20;
          expect(r.at < lo || r.at > hi, `${m.id} at=${r.at} boss ${b.at}`).toBe(true);
        }
      }
    }
  });

  for (const origin of [0, 137.3, 2210.9]) {
    it(`her haritada noktalar denizde ya da kumsalda (x <= coastX + 2), origin=${origin}`, () => {
      for (const m of MAPS) {
        const w = new World(m, 'tb2', { god: true, origin });
        const last = Math.max(...(m.rescues ?? []).map((r) => r.at));
        while (w.distance <= last + 0.5) w.step(idle);
        expect(w.rescues.length, m.id).toBe(m.rescues!.length);
        for (const r of w.rescues) {
          expect(r.x, m.id).toBeLessThanOrEqual(coastX(r.z, w.terrain) + 2);
          expect(Math.abs(r.x), m.id).toBeLessThanOrEqual(7);
        }
        if (origin === 0) {
          // veri zaten doğru: dünya x'i kıstırmaz
          w.rescues.forEach((r, i) => expect(r.x, m.id).toBe(m.rescues![i]!.x));
        }
      }
    });
  }

  for (const ac of AIRCRAFT) {
    it(`${ac.id}: her haritanın tüm kurtarma noktaları gerçekten tamamlanabilir (uçan bot)`, () => {
      for (const m of MAPS) {
        const w = new World(m, ac.id, { god: true });
        for (let i = 0; i < 60 * 400 && !w.finished; i++) {
          const r = w.rescues.find((q) => !q.done && !q.missed && q.z < w.scroll + 18);
          const input: InputFrame = r
            ? { ...idle, dragX: r.x - w.player.x, dragZ: r.z - (w.player.z + SCROLL_SPEED * SIM_DT) }
            : idle;
          w.step(input);
        }
        const s = w.summary();
        expect(w.finished, m.id).toBe(true);
        expect(s.rescueTotal, m.id).toBe(m.rescues!.length);
        expect(s.rescued, `${ac.id} ${m.id}`).toBe(s.rescueTotal);
        expect(s.medals, m.id).toContain('rescue');
      }
    }, 60_000);
  }
});

describe('D) özet ve madalyalar', () => {
  const drones = (n: number): SpawnEvent[] => [{ at: 0, enemy: 'swarm_drone', pattern: 'line', count: n, x: 0, width: 6 }];
  /** n drone doğar, k tanesi öldürülür, görev kazanılarak biter */
  const run = (n: number, k: number, opts: { rescues?: RescueDef[]; dmg?: number; win?: boolean; allRescued?: boolean } = {}) => {
    const w = new World(mapOf(drones(n), opts.rescues ?? []), 'tb2', { god: false });
    w.step(idle);
    expect(w.enemies.length).toBe(n);
    for (const e of [...w.enemies].slice(0, k)) kill(w, e);
    if (opts.dmg) internals(w).damagePlayer(opts.dmg);
    if (opts.allRescued) {
      for (const r of w.rescues) r.done = true;
    }
    internals(w).finish(opts.win ?? true);
    return w;
  };

  it('summary alanları: total tüm doğacak düşman (kaçanlar paydada), killPct, oz, score', () => {
    const w = run(10, 7);
    const s = w.summary();
    expect(s.killed).toBe(7);
    expect(s.total).toBe(10);
    expect(s.killPct).toBeCloseTo(0.7);
    expect(s.oz).toBe(w.oz);
    expect(s.score).toBe(w.score);
    expect(s.damageTaken).toBe(0);
    // henüz doğmamış düşmanlar da paydada
    const late = new World(mapOf([...drones(3), { at: 900, enemy: 'jet', pattern: 'pair', count: 5, x: 0 }]), 'tb2');
    expect(late.summary().total).toBe(8);
  });

  it('kill70: >= %70 (eşikte verilir, altında verilmez)', () => {
    expect(run(10, 7).summary().medals).toContain('kill70');
    expect(run(10, 6).summary().medals).not.toContain('kill70');
  });

  it('kill100: hepsi ölünce; tek kaçan varsa verilmez', () => {
    expect(run(5, 5).summary().medals).toEqual(expect.arrayContaining(['kill70', 'kill100']));
    expect(run(5, 4).summary().medals).not.toContain('kill100');
  });

  it('untouched: damageTaken 0 iken', () => {
    expect(run(4, 0).summary().medals).toContain('untouched');
    const hurt = run(4, 0, { dmg: 5 });
    expect(hurt.summary().damageTaken).toBe(5);
    expect(hurt.summary().medals).not.toContain('untouched');
  });

  it('rescue: nokta yoksa otomatik; varsa hepsi done olmalı', () => {
    expect(run(4, 0).summary().medals).toContain('rescue');
    const open = run(4, 0, { rescues: [{ at: 0, x: 0 }, { at: 0, x: 3 }] });
    expect(open.summary().rescueTotal).toBe(2);
    expect(open.summary().medals).not.toContain('rescue');
    const all = run(4, 0, { rescues: [{ at: 0, x: 0 }, { at: 0, x: 3 }], allRescued: true });
    expect(all.summary().rescued).toBe(2);
    expect(all.summary().medals).toContain('rescue');
    // biri tamam, biri değil
    const w = new World(mapOf(drones(2), [{ at: 0, x: 0 }, { at: 0, x: 3 }]), 'tb2');
    w.step(idle);
    w.rescues[0]!.done = true;
    internals(w).finish(true);
    expect(w.summary().rescued).toBe(1);
    expect(w.summary().medals).not.toContain('rescue');
  });

  it('görev kaybedilince ya da bitmeden madalya yok', () => {
    const lost = run(5, 5, { win: false });
    expect(lost.summary().medals).toEqual([]);
    const w = new World(mapOf(drones(5)), 'tb2');
    w.step(idle);
    expect(w.summary().medals).toEqual([]);
  });

  it('kurtarma puanı sonuç kalemlerinde ve toplam puanda yer alır', () => {
    const w = new World(mapOf([], [{ at: 0, x: 2 }]), 'tb2', { god: true, startX: 2 });
    w.step(idle);
    const r = w.rescues[0]!;
    for (let i = 0; i < 130; i++) {
      r.x = w.player.x;
      r.z = w.player.z + SCROLL_SPEED * SIM_DT;
      w.step(idle);
    }
    expect(r.done).toBe(true);
    internals(w).finish(true);
    expect(w.result!.breakdown.find((b) => b.label === 'Kurtarma')?.points).toBe(RESCUE_SCORE);
    expect(w.result!.score).toBe(w.score);
    expect(w.summary().score).toBe(w.score);
  });
});

describe('applyMissionResult', () => {
  const sum = (over: Partial<MissionSummary> = {}): Pick<MissionSummary, 'oz' | 'score' | 'medals'> => ({ oz: 120, score: 5000, medals: [], ...over });

  it('kaybedince: toplanan Öz eklenir; madalya, cleared yok', () => {
    const p = createProfile('t', 0);
    const r = applyMissionResult(p, '1-1', sum({ medals: ['kill70'] }), false);
    expect(r).toEqual({ ozGained: 120, newMedals: [] });
    expect(p.oz).toBe(120);
    expect(p.medals['1-1']).toBeUndefined();
    expect(p.cleared).toEqual([]);
  });

  it('kazanınca: yeni madalya başına bonus, medals birleşimi, cleared ve bestScore', () => {
    const p = createProfile('t', 0);
    const medals: MedalId[] = ['kill70', 'untouched'];
    const r = applyMissionResult(p, '1-1', sum({ medals }), true);
    expect(r.newMedals).toEqual(medals);
    expect(r.ozGained).toBe(120 + 2 * MEDAL_OZ_BONUS);
    expect(p.oz).toBe(r.ozGained);
    expect(p.medals['1-1']).toEqual(medals);
    expect(p.cleared).toEqual(['1-1']);
    expect(p.bestScore['1-1']).toBe(5000);
  });

  it('tekrar oynayınca bonus yinelenmez; yalnız yeni madalya ödenir; Öz yine eklenir', () => {
    const p = createProfile('t', 0);
    applyMissionResult(p, '1-1', sum({ medals: ['kill70', 'untouched'] }), true);
    const before = p.oz;
    const again = applyMissionResult(p, '1-1', sum({ oz: 30, score: 4000, medals: ['kill70', 'untouched'] }), true);
    expect(again).toEqual({ ozGained: 30, newMedals: [] });
    expect(p.oz).toBe(before + 30);
    expect(p.bestScore['1-1']).toBe(5000);
    expect(p.cleared).toEqual(['1-1']);
    const more = applyMissionResult(p, '1-1', sum({ oz: 0, score: 6000, medals: ['kill70', 'kill100', 'untouched'] }), true);
    expect(more.newMedals).toEqual(['kill100']);
    expect(more.ozGained).toBe(MEDAL_OZ_BONUS);
    expect(p.medals['1-1']).toEqual(['kill70', 'untouched', 'kill100']);
    expect(p.bestScore['1-1']).toBe(6000);
  });

  it('madalyalar haritaya özeldir', () => {
    const p = createProfile('t', 0);
    applyMissionResult(p, '1-1', sum({ oz: 0, medals: ['rescue'] }), true);
    const r = applyMissionResult(p, '1-2', sum({ oz: 0, medals: ['rescue'] }), true);
    expect(r.newMedals).toEqual(['rescue']);
    expect(p.oz).toBe(2 * MEDAL_OZ_BONUS);
  });

  it('gerçek bir koşudan: kazanılan summary profile işlenir', () => {
    const w = new World(mapOf([{ at: 0, enemy: 'jet', pattern: 'pair', count: 2, x: 0 }]), 'tb2', { god: true });
    w.step(idle);
    for (const e of [...w.enemies]) kill(w, e);
    w.devFinish();
    const s = w.summary();
    const p = createProfile('t', 0);
    const r = applyMissionResult(p, '1-1', s, true);
    expect(s.oz).toBe(0);
    expect(r.newMedals).toEqual(['kill70', 'kill100', 'rescue', 'untouched']);
    expect(p.oz).toBe(4 * MEDAL_OZ_BONUS);
  });
});
