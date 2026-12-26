import { describe, expect, it } from 'vitest';
import { ENDLESS_DIST_SCORE, ENDLESS_POOL, EndlessRun, MAPS, SCORING, SIM_DT, World, applyCarry, createProfile, endlessOrder, endlessSection, endlessStage, endlessTuning, enemyById, enemyInView, mapById, migrateProfile, resolveTuning, takeCarry } from '../src';

const IDS = ENDLESS_POOL.flat();
const isBoss = (s: { enemy: string }) => enemyById(s.enemy).boss !== undefined;
const idle = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };

describe('sonsuz mod: harita sırası', () => {
  it('havuzda dört bölüm ve en az 25 harita var', () => {
    expect(ENDLESS_POOL.length).toBe(4);
    expect(IDS.length).toBeGreaterThanOrEqual(25);
    expect(new Set(IDS).size).toBe(IDS.length);
  });

  it('aynı tohum aynı sıra; farklı tohum farklı sıra; kısa sıra uzunun başıdır', () => {
    expect(endlessOrder(7, 60)).toEqual(endlessOrder(7, 60));
    expect(endlessOrder(7, 60)).not.toEqual(endlessOrder(8, 60));
    expect(endlessOrder(7, 60).slice(0, 9)).toEqual(endlessOrder(7, 9));
  });

  it('bölümler döner, Bölüm 1 ile başlar; son 4 etabın haritası tekrar gelmez; 40 etapta her harita bir kez', () => {
    for (let seed = 0; seed < 200; seed++) {
      const o = endlessOrder(seed, 120);
      o.forEach((id, i) => {
        expect(mapById(id).chapter).toBe((i % 4) + 1);
        // son 4 etap + bir önceki aynı bölüm haritası
        expect(o.slice(Math.max(0, i - 4), i)).not.toContain(id);
      });
      expect(new Set(o.slice(0, IDS.length)).size).toBe(IDS.length);
    }
  });
});

describe('sonsuz mod: kesit ve zorluk', () => {
  it.each(IDS)('%s: kesit hava grubuyla başlar, tek boss olayı var ve sonda; arazi, kimlik ve bölüm haritanın kendisi', (id) => {
    const src = mapById(id);
    const { map, startAt, bossAt } = endlessStage(id, 0);
    const normal = map.spawns.filter((s) => !s.tier);
    expect(normal[0]!.at).toBe(startAt);
    expect(normal.some((s) => s.at === startAt && enemyById(s.enemy).layer === 'air' && !isBoss(s))).toBe(true);
    expect(normal.filter(isBoss).map((s) => s.at)).toEqual([bossAt]);
    expect(map.spawns.every((s) => s.at >= startAt)).toBe(true);
    expect((map.zones ?? []).every((z) => z.at >= startAt)).toBe(true);
    expect([map.id, map.chapter, map.length, map.terrain]).toEqual([src.id, src.chapter, src.length, src.terrain]);
    expect(map.missions).toEqual([]);
    // 40 sn'den kısa yol olmasın
    expect(bossAt - startAt).toBeGreaterThanOrEqual(160);
  });

  it('kaynak harita verisi değişmez', () => {
    const before = JSON.stringify(MAPS);
    for (const id of IDS) endlessStage(id, 20);
    expect(JSON.stringify(MAPS)).toBe(before);
  });

  it('zorluk (can x hasar) her etapta bir öncekinden büyük, tavanı yok; atış sıklığı ve mermi hızı 4-10 değerini aşmaz', () => {
    const cap = resolveTuning({ ...mapById('4-10'), tuning: undefined });
    for (const id of IDS) {
      const m = mapById(id);
      let prev = endlessTuning(m, 0);
      for (let s = 1; s < 80; s++) {
        const t = endlessTuning(m, s);
        for (const k of ['hp', 'unitHp', 'density', 'damage', 'bulletSpeed', 'bossAggro'] as const) expect(t[k], `${id} etap ${s} ${k}`).toBeGreaterThanOrEqual(prev[k]);
        expect(t.fireInterval).toBeLessThanOrEqual(prev.fireInterval);
        expect(t.fireInterval).toBeGreaterThanOrEqual(cap.fireInterval);
        expect(t.bulletSpeed).toBeLessThanOrEqual(cap.bulletSpeed);
        expect(t.hp * t.damage, `${id} etap ${s} can x hasar`).toBeGreaterThan(prev.hp * prev.damage);
        // etap 20'den sonra her etap en az %20 zorlaşır (düzleşmez)
        if (s >= 20) expect((t.hp * t.damage) / (prev.hp * prev.damage)).toBeGreaterThan(1.2);
        prev = t;
      }
    }
  });
});

describe('sonsuz mod: koşu', () => {
  /** etabı bitirir (boss dahil) */
  const finish = (w: World) => w.devFinish();

  it('taşınan durum gidiş dönüşte aynı kalır', () => {
    const run = new EndlessRun(3, 'tb2', { upgrades: { hull: 1, shield: 1 } });
    const w = run.start(500, 2);
    for (let i = 0; i < 90; i++) w.step({ ...idle, axisX: -1, axisZ: 1 });
    Object.assign(w.player, { hp: 33, tempSalvo: 2, tempRateBoost: 1, overdriveTimer: 5, powerTimer: 4, pierceTimer: 3, boostOn: { overdrive: true, power: false, pierce: false }, magnetTimer: 0, abilityCd: 7, abilityCdTotal: 20, abilityLocked: false, seekerCd: 0.4 });
    w.player.consumables.shield = 0;
    Object.assign(w, { chain: 9, multiplier: 3, bestMultiplier: 4, chainTimer: 0.2 });
    finish(w);
    const c = takeCarry(w);
    run.next();
    const n = run.enter();
    expect(n).not.toBe(w);
    expect(takeCarry(n)).toEqual({ ...c, dz: expect.closeTo(c.dz, 9) });
    expect(n.chainTimer).toBe(SCORING.chainWindow);
    // ekrandaki yer aynı, dünya kesintisiz ileri gider
    expect(n.player.x).toBe(w.player.x);
    expect(n.scroll).toBeGreaterThanOrEqual(w.scroll);
    // uygulamak kendi başına da kararlı
    const again = new World(run.def.map, 'tb2', { startAt: run.def.startAt, noOz: true });
    applyCarry(again, c);
    expect(takeCarry(again).player).toEqual(c.player);
  });

  it('ön ilerletme sonunda ekranda düşman var, oyuncuya mermi gelmiyor; arazi başlangıcı haritaya göre kaymaz', () => {
    const run = new EndlessRun(11, 'akinci', { god: true });
    run.start(0);
    for (let s = 1; s <= 40; s++) {
      finish(run.world);
      run.next();
      const w = run.enter();
      expect(enemyInView(w), `${run.def.map.id}`).toBe(true);
      expect(w.enemyBullets.length).toBe(0);
      expect(w.bullets.length).toBe(0);
      expect(w.time).toBeLessThan(4);
      expect(w.origin + run.def.startAt).toBeCloseTo(w.scroll - (w.distance - run.def.startAt), 6);
    }
    expect(run.stage).toBe(40);
  });

  it('skor: etaplar toplanır, yol birim başına ENDLESS_DIST_SCORE; kapanınca değişmez; ön ilerletme puan vermez', () => {
    const run = new EndlessRun(5, 'tb2', { god: true });
    const w = run.start(0);
    expect(run.score).toBe(0);
    for (let i = 0; i < 120; i++) w.step(idle);
    expect(run.score).toBe(w.score + Math.floor((w.distance - run.def.startAt) * ENDLESS_DIST_SCORE));
    finish(w);
    const total = run.score;
    run.next();
    expect(run.score).toBe(total);
    run.enter();
    expect(run.score).toBe(total);
    for (let i = 0; i < 30; i++) run.world.step(idle);
    expect(run.score).toBeGreaterThan(total);
    run.close();
    const end = run.score;
    run.world.scroll += 50;
    expect(run.score).toBe(end);
  });

  it('Öz ve mıknatıs düşmez, boss yağmuru yok', () => {
    const { map, startAt } = endlessStage('1-1', 0);
    const w = new World(map, 'tb2', { god: true, startAt, noOz: true });
    let kills = 0;
    while (!w.finished && w.time < 200) {
      w.step(idle);
      expect(w.events.some((e) => e.type === 'oz' || e.type === 'ozRain')).toBe(false);
      if (w.time % 1 < SIM_DT) {
        w.devKillAll();
        kills = w.kills;
      }
      expect(w.crystals.length).toBe(0);
      expect(w.pickups.some((p) => p.kind === 'magnet')).toBe(false);
    }
    expect(kills).toBeGreaterThan(10);
    expect(w.result).toMatchObject({ cleared: true, oz: 0, ozMissed: 0, medals: [] });
  });

  it('startAt verilmeyen dünya eskisi gibi başlar', () => {
    const m = mapById('2-3');
    const a = new World(m, 'tb2', { origin: 40 });
    const b = new World(m, 'tb2', { origin: 40, startAt: 0 });
    expect([a.scroll, a.player.z, a.progress]).toEqual([40, 42, 0]);
    for (let i = 0; i < 600; i++) {
      a.step(idle);
      b.step(idle);
    }
    expect([b.scroll, b.score, b.enemies.length, b.crystals.length]).toEqual([a.scroll, a.score, a.enemies.length, a.crystals.length]);
  });
});

describe('sonsuz mod: rekor kaydı', () => {
  it('eski kayıtta alan yoksa 0; bozuk değer 0; geçerli kayıt korunur', () => {
    const old = { ...createProfile('a', 0), oz: 5, bestScore: { normal: { '1-1': 9 }, hard: {}, nightmare: {} } } as Record<string, unknown>;
    delete old.endless;
    const p = migrateProfile(old, 'a', 0);
    expect(p.endless).toEqual({ best: 0, stage: 0 });
    expect([p.oz, p.bestScore.normal['1-1']]).toEqual([5, 9]);
    expect(migrateProfile({ ...old, endless: { best: 'x', stage: null } }, 'a', 0).endless).toEqual({ best: 0, stage: 0 });
    expect(migrateProfile({ ...old, endless: { best: 48250, stage: 6 } }, 'a', 0).endless).toEqual({ best: 48250, stage: 6 });
  });
});

describe('sonsuz mod: kesit başı', () => {
  it('ölçümle seçilen başlangıçlar haritadaki bir hava grubuna denk gelir', () => {
    for (const m of MAPS) {
      const { startAt } = endlessSection(m);
      expect(m.spawns.some((s) => s.at === startAt && !s.tier && enemyById(s.enemy).layer === 'air'), m.id).toBe(true);
    }
  });
});
