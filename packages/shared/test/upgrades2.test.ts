import { describe, expect, it } from 'vitest';
import { ABILITY_CD_CUT, SEEKER_DMG, SEEKER_INTERVAL, World, aircraftById, effectiveCombatStats, upgradeCost, upgradeDef, enemyById, mapById, migrateProfile, type InputFrame, type MapDef } from '../src';

const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const map: MapDef = { ...mapById('1-1'), length: 5000, spawns: [], tuning: { hp: 1, fireInterval: 1, bulletSpeed: 1, easeIn: 1, easeLen: 1 } };
const target = (w: World) =>
  w.enemies.push({ uid: 900, def: enemyById('helicopter'), x: 6, y: 5.8, z: w.scroll + 30, maxHp: 1e9, hp: 1e9, t: 0, baseX: 6, phase: 0, vx: 0, vz: 0, hx: 0, hz: -1, fireCd: 1e9, pattern: 'line', hitFlash: 1, aim: Math.PI });

describe('MAM-L güdümlü füze rampası', () => {
  it('seviye 2: ana roketler güdümsüz alan hasarlı (mam_t); rampa SEEKER_INTERVAL da bir iki güdümlü füze atar', () => {
    const w = new World(map, 'tb2', { god: true, upgrades: { munition: 2 } });
    target(w);
    let seekers = 0;
    let mains = 0;
    const seen = new Set<object>();
    const secs = SEEKER_INTERVAL * 4 + 0.1;
    for (let i = 0; i < 60 * secs; i++) {
      w.step(idle);
      // sabit hedef: helikopter 3 sn sonra yandan çıkar, burada yerinde tutulur
      w.enemies[0]!.z = w.scroll + 30;
      w.enemies[0]!.x = 6;
      for (const b of w.bullets) {
        if (seen.has(b)) continue;
        seen.add(b);
        if (b.seeker) {
          seekers++;
          expect(b.kind).toBe('mam_l');
          expect(b.dmg).toBeCloseTo(aircraftById('tb2').stats.bulletDamage * SEEKER_DMG, 9);
        } else {
          mains++;
          expect(b.kind).toBe('mam_t');
        }
      }
    }
    expect(seekers).toBe(8);
    expect(mains).toBeGreaterThan(20);
  });

  it('ekranda hedef yoksa rampa ateş etmez; seviye 0-1 de rampa yok', () => {
    const w = new World(map, 'tb2', { god: true, upgrades: { munition: 2 } });
    for (let i = 0; i < 60 * 5; i++) w.step(idle);
    expect(w.bullets.some((b) => b.seeker)).toBe(false);
    const w1 = new World(map, 'tb2', { god: true, upgrades: { munition: 1 } });
    target(w1);
    for (let i = 0; i < 60 * 5; i++) w1.step(idle);
    expect(w1.bullets.some((b) => b.seeker)).toBe(false);
  });

  it('güdümlü füze hedefe yönelir ve vurur', () => {
    const w = new World(map, 'tb2', { god: true, upgrades: { munition: 2 } });
    target(w);
    let hits = 0;
    for (let i = 0; i < 60 * 4; i++) {
      w.step(idle);
      w.enemies[0]!.x = 6;
      w.enemies[0]!.z = w.scroll + 30;
      hits += w.events.filter((e) => e.type === 'hit' && e.x > 3).length;
    }
    expect(hits).toBeGreaterThan(0);
  });
});

describe('Yetenek Bekleme yükseltmesi', () => {
  it('4 seviye, fiyatlar 500/1250/2500/4000 Öz; seviye başına 2,5 sn (30 → 20)', () => {
    expect(upgradeDef('abilityCd').costs).toEqual([500, 1250, 2500, 4000]);
    expect([0, 1, 2, 3, 4].map((sv) => upgradeCost('abilityCd', sv))).toEqual([500, 1250, 2500, 4000, null]);
    expect(ABILITY_CD_CUT).toBe(2.5);
    expect(effectiveCombatStats(aircraftById('tb2').stats, { abilityCd: 4 }).abilityCdCut).toBe(10);
    // 4'ün üstü kırpılır
    expect(effectiveCombatStats(aircraftById('tb2').stats, { abilityCd: 9 }).abilityCdCut).toBe(10);
  });
});

describe('kayıt taşıma', () => {
  it('eski Roket Sayısı (salvo) seviyesi Roket Hasarı (damage) olur', () => {
    const p = migrateProfile({ upgrades: { tb2: { salvo: 2, fireRate: 1 }, tb3: { salvo: 1, damage: 3 } } }, 'u', 0);
    expect(p.upgrades.tb2).toEqual({ damage: 2, fireRate: 1 });
    expect(p.upgrades.tb3).toEqual({ damage: 3 });
  });
  it('kaldırılan Kanat Topları silinir, ödenen Öz bir kez geri verilir', () => {
    const p = migrateProfile({ oz: 100, upgrades: { tb2: { wingGun: 2, hull: 1 }, tb3: { wingGun: 1 } } }, 'u', 0);
    expect(p.upgrades).toEqual({ tb2: { hull: 1 }, tb3: {} });
    expect(p.oz).toBe(100 + 680 + 1130 + 110);
    expect(migrateProfile(JSON.parse(JSON.stringify(p)), 'u', 0).oz).toBe(p.oz);
  });
});
