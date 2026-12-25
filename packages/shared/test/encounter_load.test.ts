import { describe, expect, it } from 'vitest';
import { MAPS, OVERDUE_GAP, TIERS, World, aircraftById, applyTier, botInput, enemyById, resolveTuning, tierSpawns, type MapDef, type SpawnEvent, type Tier } from '../src';
import { reapBosses } from './boss.helpers';

/**
 * Kademe başına düşman yükü (kullanıcı: "bir anda çok fazla düşman üzerime geliyor", "jeti kaç vuruşta öldürdüğümü sayamadım").
 * Üst üste binen gruplar veride `tier` ile üst kademelere ayrılır; Normal seyrek, Kâbus en kalabalık.
 */
const spawnsOf = (m: MapDef, t: Tier): SpawnEvent[] => tierSpawns(m.spawns, applyTier(resolveTuning(m), t, m.chapter).density, t, m.chapter);
const mobile = (s: SpawnEvent): boolean => !enemyById(s.enemy).boss && !enemyById(s.enemy).structure;
const units = (ss: SpawnEvent[]): number => ss.filter(mobile).reduce((n, s) => n + s.count, 0);
/** 12 birim (3 sn kaydırma) içinde doğan en çok hareketli düşman */
const burst = (ss: SpawnEvent[]): number => {
  const mv = ss.filter(mobile);
  return Math.max(...mv.map((a) => mv.filter((b) => b.at >= a.at && b.at < a.at + 12).reduce((n, s) => n + s.count, 0)));
};
/** geliştirmesiz TB2'nin ana roketiyle jeti düşüren isabet sayısı */
const jetHits = (m: MapDef, t: Tier): number => {
  const tn = applyTier(resolveTuning(m), t, m.chapter);
  const jets = m.spawns.map((s) => enemyById(s.enemy)).filter((d) => d.behavior === 'pass');
  return Math.max(0, ...jets.map((d) => Math.ceil((d.hp * tn.hp * tn.unitHp) / aircraftById('tb2').stats.bulletDamage - 1e-9)));
};

describe('kademe başına düşman yükü', () => {
  for (const m of MAPS) {
    it(`${m.id}: düşman sayısı kademeyle artar; Normal'de 3 sn'de en çok 10 düşman; boss, yapı, garantili düşürme ve görev hedefi her kademede var`, () => {
      const [n, h, k] = TIERS.map((t) => spawnsOf(m, t)) as [SpawnEvent[], SpawnEvent[], SpawnEvent[]];
      // kullanıcı: "düşman sayıları aynı sanki": fark gözle görülür olmalı
      expect(units(h) / units(n)).toBeGreaterThan(1.6);
      expect(units(k) / units(h)).toBeGreaterThan(1.1);
      expect(burst(n)).toBeLessThanOrEqual(10);
      const count = (ss: SpawnEvent[], f: (s: SpawnEvent) => unknown): number => ss.filter(f).length;
      for (const f of [(s: SpawnEvent) => enemyById(s.enemy).boss, (s: SpawnEvent) => enemyById(s.enemy).structure, (s: SpawnEvent) => s.drop]) {
        expect(count(n, f)).toBe(count(k, f));
      }
      for (const e of new Set(m.spawns.map((s) => s.enemy))) expect(n.some((s) => s.enemy === e), e).toBe(true);
    });
  }

  it('takviye: karşı yandan gelir, düşürme taşımaz, boss gelirken doğmaz; Normal\'de yoktur', () => {
    const jet = MAPS[0]!.spawns.find((s) => enemyById(s.enemy).behavior === 'pass')!;
    const boss = MAPS.flatMap((m) => m.spawns).find((s) => enemyById(s.enemy).boss)!;
    const { tier: _t, ...base } = jet;
    const src: SpawnEvent[] = [100, 200, 300, 400, 500, 600].map((at) => ({ ...base, at, x: 3, drop: 'weapon' }));
    expect(tierSpawns(src, 1, 'normal')).toHaveLength(6);
    const extra = tierSpawns(src, 1, 'hard').filter((s) => !src.some((o) => o.at === s.at));
    expect(extra).toHaveLength(2);
    for (const s of extra) expect([s.x, s.drop]).toEqual([-3, undefined]);
    const near = src.flatMap((s) => [s, { ...boss, at: s.at + 12 }]);
    expect(tierSpawns(near, 1, 'nightmare')).toHaveLength(near.length);
  });

  // kullanıcı: "arada sırada 2 yerine 3 tane gelsin. Veya 4-5 drone ile birlikte 2 tane gelsin"
  it("Normal'de jetler hep ikili gelmez: her haritada üçlü jet, 1-4'ten itibaren drone sürüsüyle birlikte gelen jet var", () => {
    for (const m of MAPS) {
      const ss = spawnsOf(m, 'normal');
      const jets = ss.filter((s) => enemyById(s.enemy).behavior === 'pass');
      const swarms = ss.filter((s) => enemyById(s.enemy).behavior === 'swarm' && s.count >= 4);
      expect(Math.max(...jets.map((s) => s.count)), `${m.id} üçlü jet`).toBe(3);
      if (['1-1', '1-2', '1-3'].includes(m.id)) continue;
      expect(jets.some((j) => swarms.some((d) => Math.abs(d.at - j.at) <= 8)), `${m.id} drone + jet`).toBe(true);
    }
  });

  it('jet, geliştirmesiz TB2 ile Normal 8, Zor 11, Kâbus 15 (Bölüm 3 ve 4, uçaklar daha güçlü: 12, 15, 19) ana roket isabetinden çok istemez', () => {
    for (const m of MAPS) {
      expect(jetHits(m, 'normal'), m.id).toBeLessThanOrEqual(m.chapter < 3 ? 8 : 12);
      expect(jetHits(m, 'hard'), m.id).toBeLessThanOrEqual(m.chapter < 3 ? 11 : 15);
      expect(jetHits(m, 'nightmare'), m.id).toBeLessThanOrEqual(m.chapter < 3 ? 15 : 19);
    }
  });

  it('ara boss ölünce vakti geçmiş gruplar topluca değil, OVERDUE_GAP arayla doğar (2-10)', () => {
    const w = new World(MAPS.find((m) => m.id === '2-10')!, 'tb2', { god: true });
    const seen = new Set<number>();
    let bossDied = -1;
    const births: number[] = [];
    for (let i = 0; i < 60 * 400 && (bossDied < 0 || w.time < bossDied + 8); i++) {
      const had = w.enemies.some((e) => e.def.boss);
      w.step(botInput(w));
      reapBosses(w);
      const fresh = w.enemies.filter((e) => !seen.has(e.uid));
      for (const e of fresh) seen.add(e.uid);
      if (bossDied < 0 && had && !w.enemies.some((e) => e.def.boss)) bossDied = w.time;
      // yalnız hava grupları: kara/deniz birimi ekran dışında önceden yerleşir
      // vaktinden en çok OVERDUE_DIST (2) geç gelen grup beklemez: yalnız gecikenler sayılır
      const onTime = w.map.spawns.some((s) => w.distance - s.at >= 0 && w.distance - s.at <= 2 + 0.2 && fresh.some((e) => e.def.id === s.enemy));
      if (bossDied >= 0 && !onTime && fresh.some((e) => e.def.layer === 'air')) births.push(w.time);
    }
    expect(bossDied).toBeGreaterThan(0);
    expect(births.length).toBeGreaterThan(1);
    for (let i = 1; i < births.length; i++) expect(births[i]! - births[i - 1]!).toBeGreaterThan(OVERDUE_GAP - 0.3); // kaçışa yer açılana dek dron grubu kısa süre bekleyebilir
  });
});
