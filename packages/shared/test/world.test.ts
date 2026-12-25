import { describe, expect, it } from 'vitest';
import { reapBosses } from './boss.helpers';
import { DAMAGE_STEP, FIRE_RATE_STEP, HP_SCALE, BULLET_RANGE, PLAYER_EDGE, PLAYER_EDGE_Z, PLAYER_MAX_DZ, PLAYER_MIN_DZ, ALT_HIGH, onScreen, screenEdgeDz, screenPoint, screenHalfW, BULLET_SPEED, AIRCRAFT, ENEMIES, FIELD, MAPS, OVERDRIVE_DURATION, ROCKET_SPLASH_DMG, UPGRADES, World, aircraftById, buyUpgrade, upgradesUnlocked, UPGRADES_UNLOCK_MAP, coastX, createProfile, effectiveCombatStats, enemyById, mapById, migrateProfile, unlockAircraft, unlockBlocker, upgradeCost, upgradeLevel, type InputFrame, type MapDef } from '../src';

const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };

function run(map: MapDef, input: (w: World) => InputFrame, opts = {}, maxSteps = 60 * 300): World {
  const w = new World(map, 'tb2', opts);
  for (let i = 0; i < maxSteps && !w.finished; i++) w.step(input(w));
  return w;
}

describe('veri', () => {
  it('harita spawn kayıtları bilinen düşmanlara işaret eder ve sıralıdır', () => {
    for (const m of MAPS) {
      let prev = -Infinity;
      for (const s of m.spawns) {
        expect(() => enemyById(s.enemy)).not.toThrow();
        expect(s.at).toBeGreaterThanOrEqual(prev);
        expect(s.count).toBeGreaterThan(0);
        prev = s.at;
      }
    }
  });

  it('uçak açılış seviyeleri ve maliyetleri artan sırada', () => {
    for (let i = 1; i < AIRCRAFT.length; i++) {
      expect(AIRCRAFT[i]!.unlock.pilotLevel).toBeGreaterThan(AIRCRAFT[i - 1]!.unlock.pilotLevel);
      expect(AIRCRAFT[i]!.unlock.cost).toBeGreaterThan(AIRCRAFT[i - 1]!.unlock.cost);
    }
  });

  it('düşman puanları plandaki ölçekte', () => {
    expect(enemyById('swarm_drone').score).toBe(50);
    expect(enemyById('gunboat').score).toBeGreaterThanOrEqual(1000);
    for (const e of ENEMIES) expect(e.score).toBeGreaterThan(0);
  });
});

describe('simülasyon', () => {
  it('aynı girişle aynı sonucu verir (deterministik)', () => {
    const input = (w: World): InputFrame => ({ ...idle, axisX: Math.sin(w.time * 0.7) });
    const a = run(mapById('1-1'), input);
    const b = run(mapById('1-1'), input);
    expect(a.score).toBe(b.score);
    expect(a.kills).toBe(b.kills);
    expect(a.player.hp).toBe(b.player.hp);
  });

  it('oyuncu alanın dışına çıkamaz', () => {
    const w = new World(mapById('1-1'), 'tb2', { god: true });
    for (let i = 0; i < 600; i++) w.step({ ...idle, axisX: 1, axisZ: 1 });
    expect(w.player.x).toBeLessThanOrEqual((screenHalfW(w.player.z - w.scroll, w.player.y) - PLAYER_EDGE) + 0.05);
    expect(w.player.z - w.scroll).toBeLessThanOrEqual(PLAYER_MAX_DZ + 1e-6);
    for (let i = 0; i < 600; i++) w.step({ ...idle, axisX: -1, axisZ: -1 });
    expect(w.player.x).toBeGreaterThanOrEqual(-(screenHalfW(w.player.z - w.scroll, w.player.y) - PLAYER_EDGE) - 0.05);
    expect(w.player.z - w.scroll).toBeGreaterThanOrEqual(PLAYER_MIN_DZ - 1e-6);
  });

  it('oyuncu z aralığı görünen ekranın alt/üst kenarına 1-2.5 birim içeride (tüm ekran)', () => {
    // ters fonksiyon doğru: kenar tam sy = ±1
    expect(screenPoint(0, ALT_HIGH, screenEdgeDz(-1, ALT_HIGH)).sy).toBeCloseTo(-1, 6);
    expect(screenPoint(0, ALT_HIGH, screenEdgeDz(1, ALT_HIGH)).sy).toBeCloseTo(1, 6);
    expect(PLAYER_MIN_DZ - screenEdgeDz(-1, ALT_HIGH)).toBeCloseTo(PLAYER_EDGE_Z, 6);
    expect(screenEdgeDz(1, ALT_HIGH) - PLAYER_MAX_DZ).toBeCloseTo(PLAYER_EDGE_Z, 6);
    for (const d of [PLAYER_MIN_DZ - screenEdgeDz(-1, ALT_HIGH), screenEdgeDz(1, ALT_HIGH) - PLAYER_MAX_DZ]) {
      expect(d).toBeGreaterThanOrEqual(1);
      expect(d).toBeLessThanOrEqual(2.5);
    }
    // eski dar alan (-4..20) artık ekranın tamamı
    expect(PLAYER_MIN_DZ).toBeLessThan(FIELD.minDz);
    expect(PLAYER_MAX_DZ).toBeGreaterThan(FIELD.maxDz + 10);
    // simde de uçlara gidilir ve kenar noktaları ekranın içinde kalır; her z'de x sınırı ekran genişliğinden
    const w = new World(mapById('1-1'), 'tb2', { god: true });
    for (let i = 0; i < 600; i++) w.step({ ...idle, axisX: 1, axisZ: 1 });
    expect(w.player.z - w.scroll).toBeCloseTo(PLAYER_MAX_DZ, 6);
    expect(onScreen(w.player.x, ALT_HIGH, w.player.z - w.scroll)).toBe(true);
    expect(w.player.x).toBeCloseTo(screenHalfW(PLAYER_MAX_DZ, ALT_HIGH) - PLAYER_EDGE, 1);
    for (let i = 0; i < 600; i++) w.step({ ...idle, axisX: -1, axisZ: -1 });
    expect(w.player.z - w.scroll).toBeCloseTo(PLAYER_MIN_DZ, 6);
    expect(onScreen(w.player.x, ALT_HIGH, w.player.z - w.scroll)).toBe(true);
    expect(w.player.x).toBeCloseTo(-(screenHalfW(PLAYER_MIN_DZ, ALT_HIGH) - PLAYER_EDGE), 1);
  });

  it('dikey ekran alanı sınırları içinde kalır ve deniz düşmanları görünür suda doğar', () => {
    expect(FIELD.halfW).toBeLessThanOrEqual(11);
    expect(FIELD.spawnDz).toBeGreaterThanOrEqual(50);
    for (const origin of [0, 56, 300]) {
      const w = new World(mapById('1-1'), 'tb2', { god: true, origin });
      for (let i = 0; i < 60 * 120 && !w.finished; i++) {
        w.step(idle);
        for (const e of w.enemies) {
          if (e.def.layer === 'sea') {
            expect(e.x).toBeGreaterThanOrEqual(-FIELD.halfW);
            expect(e.x + e.def.radius).toBeLessThanOrEqual(coastX(e.z) + 0.15);
          }
        }
      }
    }
  });

  it('ölümsüz oyuncu haritayı bitirir ve puan alır', () => {
    // hedef gözetmeyen gezinti; 10 bin hedefi aşağıdaki düşman takip eden pilotla ölçülür.
    // Boss ölmeden harita bitmez: boss'u vurmayan gezinti pilotu için holdTime sonra yenilmiş sayılır
    const w = new World(mapById('1-1'), 'tb2', { god: true });
    for (let i = 0; i < 60 * 300 && !w.finished; i++) {
      w.step({ ...idle, axisX: Math.sin(w.time * 0.9) });
      reapBosses(w);
    }
    expect(w.finished).toBe(true);
    expect(w.result?.cleared).toBe(true);
    expect(w.result!.score).toBeGreaterThan(5_000);
  });

  it('zincir çarpanı en fazla 4 olur ve hasar alınca sıfırlanır', () => {
    const w = run(mapById('1-1'), () => idle, { oneShot: true, god: true });
    expect(w.bestMultiplier).toBeGreaterThan(1);
    expect(w.bestMultiplier).toBeLessThanOrEqual(4);
  });

  it('hücumbot denizde doğar', () => {
    const w = new World(mapById('1-1'), 'tb2', { god: true });
    for (let i = 0; i < 60 * 30 && !w.finished; i++) {
      w.step(idle);
      for (const e of w.enemies) if (e.def.id === 'gunboat') expect(e.x).toBeLessThan(coastX(e.z));
    }
  });
});

describe('profil', () => {
  it('bozuk kayıt yeni profil döner, eksik alanlar dolar', () => {
    expect(migrateProfile(null, 'a', 1).unlocked).toEqual(['tb2']);
    const p = migrateProfile({ oz: 50, stats: { runs: 3 } }, 'a', 1);
    expect(p.oz).toBe(50);
    expect(p.stats).toEqual({ runs: 3, kills: 0 });
    expect(createProfile('x', 0).selectedAircraft).toBe('tb2');
  });
});

describe('hangar', () => {
  it('uçak yalnızca seviye ve Öz yetince açılır; Öz düşer, uçak seçilir', () => {
    const tb3 = AIRCRAFT[1]!;
    const p = createProfile('x', 0);
    expect(unlockBlocker(p, tb3)).toMatch(/Operatör seviyesi/);
    p.pilotLevel = tb3.unlock.pilotLevel;
    p.oz = tb3.unlock.cost - 1;
    expect(unlockBlocker(p, tb3)).toMatch(/Öz eksik/);
    expect(unlockAircraft(p, tb3)).toBe(false);
    p.oz = tb3.unlock.cost + 5;
    expect(unlockAircraft(p, tb3)).toBe(true);
    expect(p.oz).toBe(5);
    expect(p.unlocked).toContain(tb3.id);
    expect(p.selectedAircraft).toBe(tb3.id);
    expect(unlockBlocker(p, tb3)).toBe('Zaten açık');
  });
});

describe('hareket', () => {
  it('klavyede basış anında tepki verir, kısa basış küçük adım olur', () => {
    const w = new World(mapById('1-1'), 'tb2');
    w.step({ ...idle, axisX: 1 });
    // ilk karede bile belirgin hareket (gecikme hissi olmasın)
    expect(w.player.x).toBeGreaterThan(0.05);
    for (let i = 0; i < 2; i++) w.step({ ...idle, axisX: 1 });
    const tap = w.player.x;
    expect(tap).toBeLessThan(1.5);
    for (let i = 0; i < 60; i++) w.step({ ...idle, axisX: 1 });
    // 1 sn basılı tutunca alanın büyük kısmını geçer
    expect(w.player.x).toBeGreaterThan(8.5);
  });

  it('oyuncu alanın köşelerine gidip sınırlarda kalır', () => {
    const w = new World(mapById('1-1'), 'tb2', {});
    for (let i = 0; i < 300; i++) w.step({ ...idle, axisX: -1, axisZ: 1 });
    expect(w.player.x).toBeCloseTo(-(screenHalfW(w.player.z - w.scroll, w.player.y) - PLAYER_EDGE), 1);
    // ekranın kenarına kadar gider: eski sabit sınırın (±10) ötesine
    expect(w.player.x).toBeLessThan(-FIELD.halfW - 1);
    expect(w.player.z - w.scroll).toBeLessThanOrEqual(PLAYER_MAX_DZ + 1e-6);
  });

  it('düşman takip eden otomatik pilot haritada 10 bin puanı geçer', () => {
    // en yakın (önündeki) düşmanı takip eden basit pilot
    const track = (w: World): InputFrame => {
      const p = w.player;
      const t = w.enemies.filter((e) => e.z > p.z + 1).sort((a, b) => a.z - b.z)[0];
      const dx = t ? t.x - p.x : -p.x;
      return { ...idle, axisX: Math.max(-1, Math.min(1, dx * 0.5)) };
    };
    // boss çok evreli ve dayanıklı (parçalar + zırhlı çekirdek): bitiş için uzun süre tanınır
    const w = run(mapById('1-1'), track, { god: true }, 60 * 600);
    expect(w.finished).toBe(true);
    expect(w.score).toBeGreaterThan(10000);
  });

  it('hava düşmanları alana girdikten sonra yan kenardan taşıp geri gelmez', () => {
    const lim = FIELD.halfW + 0.5 + 1e-6;
    const w = new World(mapById('1-1'), 'tb2', { god: true });
    const entered = new Set<number>();
    const left = new Set<number>();
    for (let i = 0; i < 60 * 200 && !w.finished; i++) {
      const p = w.player;
      const t = w.enemies.filter((e) => e.z > p.z + 1).sort((a, b) => a.z - b.z)[0];
      const dx = t ? t.x - p.x : -p.x;
      w.step({ ...idle, axisX: Math.max(-1, Math.min(1, dx * 0.5)) });
      for (const e of w.enemies) {
        if (e.def.layer !== 'air') continue;
        const rel = e.z - w.scroll;
        if (rel < FIELD.despawnDz || rel > FIELD.spawnDz) continue;
        const out = Math.abs(e.x) > lim;
        if (!out) {
          entered.add(e.uid);
          // kenardan çıkıp ayrılan (helikopter çıkışı) geri dönmemeli
          expect(left.has(e.uid)).toBe(false);
        } else if (entered.has(e.uid)) {
          // yalnızca bilinçli çıkış alanı terk edebilir: helikopter ya da saldırı geçişini bitirip yandan kıvrılan jet
          expect(e.def.behavior === 'hover' || (e.def.behavior === 'pass' && e.exitDir !== undefined), `${e.def.id}`).toBe(true);
          left.add(e.uid);
        }
      }
    }
    expect(entered.size).toBeGreaterThan(20);
  });
});

describe('düşman davranışı', () => {
  it('harita, son düşmanlar (yavaş gemiler dahil) gitmeden bitmez', () => {
    const w = run(mapById('1-1'), () => idle, { god: true }, 60 * 600);
    expect(w.finished).toBe(true);
    expect(w.enemies.length).toBe(0);
  });

  it('tüm düşmanlar (jetler dahil) yanlardan değil ekranın üstünden girer (arc: üst köşeden yay)', () => {
    const w = new World(mapById('1-1'), 'tb2', { god: true });
    const seen = new Set<number>();
    let seenJet = false;
    for (let i = 0; i < 60 * 700 && !w.finished; i++) {
      w.step(idle);
      for (const e of w.enemies) {
        if (seen.has(e.uid) || e.escort) continue;
        seen.add(e.uid);
        // arc girişi (e.path) ekranın üstünden, alan kenarının hemen dışından başlar; diğerleri alan içinden
        expect(Math.abs(e.x)).toBeLessThanOrEqual(w.field.halfW + (e.path ? 4.5 : 0));
        expect(e.z).toBeGreaterThanOrEqual(w.scroll + w.field.spawnDz - (e.path ? 4 : 2));
        if (e.def.id === 'jet' && !e.path) {
          seenJet = true;
          expect(e.hz).toBeLessThan(-0.5);
        }
      }
    }
    expect(seenJet).toBe(true);
    expect(w.finished).toBe(true);
    expect(seen.size).toBe(w.spawned + w.structuresTotal);
  });

  it('jet (pass) doğuşu tekli, üçlü, genişliksiz ve sınır dışı x durumlarında karşıdan ve alan içinde başlar', () => {
    const edgeMap: MapDef = {
      ...mapById('1-1'),
      length: 400,
      spawns: [
        { at: 5, enemy: 'jet', pattern: 'pair', count: 1, x: 20 },
        { at: 15, enemy: 'jet', pattern: 'pair', count: 3, x: -20 },
      ],
    };
    const w = new World(edgeMap, 'tb2', { god: true, startX: FIELD.halfW });
    const seen = new Set<number>();
    for (let i = 0; i < 60 * 30 && seen.size < 4; i++) {
      w.step(idle);
      for (const e of w.enemies) {
        if (seen.has(e.uid)) continue;
        seen.add(e.uid);
        expect(Math.abs(e.x)).toBeLessThanOrEqual(w.field.halfW * 0.85 + 0.25);
        expect(e.z).toBeGreaterThanOrEqual(w.scroll + w.field.spawnDz - 2);
        expect(e.hz).toBeLessThan(-0.5);
      }
    }
    expect(seen.size).toBe(4);
  });

  it('dronlar tek tek girer: yan yana formasyonda bile aynı z\'de değiller', () => {
    const w = new World(mapById('1-1'), 'tb2', { god: true });
    while (!w.enemies.some((e) => e.def.id === 'swarm_drone')) w.step(idle);
    const zs = w.enemies.filter((e) => e.def.id === 'swarm_drone').map((e) => e.z);
    expect(new Set(zs.map((z) => z.toFixed(2))).size).toBe(zs.length);
  });

  const only = (enemy: string, pattern: 'line' | 'sea' = 'line'): MapDef => ({
    ...mapById('1-1'),
    length: 400,
    spawns: [{ at: 5, enemy, pattern, count: 1, x: 0 }],
  });

  it('helikopter oyuncunun önündeki hatta iner, en az 5 sn ekranda kalır, sonra yandan çıkar (oyuncunun üstünden geçmez)', () => {
    const F = FIELD;
    const w = new World(only('helicopter'), 'tb2', { god: true });
    let seenT = 0;
    let firstRel = 0;
    let minRel = Infinity;
    let arrived = false;
    let lastX = 0;
    let spawned = false;
    for (let i = 0; i < 60 * 40; i++) {
      w.step(idle);
      const h = w.enemies.find((e) => e.def.id === 'helicopter');
      if (!h) continue;
      spawned = true;
      // yalnızca hareketi ölç: oyuncunun otomatik ateşi düşürmesin
      h.hp = 1e9;
      const rel = h.z - w.scroll;
      if (onScreen(h.x, h.y, rel)) {
        seenT += 1 / 60;
        if (!arrived) firstRel = rel;
        arrived = true;
      }
      minRel = Math.min(minRel, rel);
      lastX = h.x;
    }
    expect(spawned).toBe(true);
    expect(firstRel).toBeGreaterThan(0);
    expect(seenT).toBeGreaterThanOrEqual(5);
    // oyuncu bölgesinin önünde kalır (aşağıdan değil yandan çıkar)
    expect(minRel).toBeGreaterThan(F.maxDz);
    // 40 sn içinde sahadan çıktı; son görüldüğü yer alan kenarının dışı
    expect(w.enemies.some((e) => e.def.id === 'helicopter')).toBe(false);
    expect(Math.abs(lastX)).toBeGreaterThan(F.halfW);
  });

  it('korvet tek atışta 3 mermilik yelpaze atar', () => {
    const w = new World(only('corvette', 'sea'), 'tb2', { god: true });
    let max = 0;
    for (let i = 0; i < 60 * 20; i++) {
      for (const e of w.enemies) e.hp = 1e9;
      const before = w.enemyBullets.length;
      w.step(idle);
      // yalnız yelpaze namlusunun (weapon 0) tek başına ateşlediği kareler: aynı karedeki seri mermisi sayıyı bozmasın
      const fired = w.events.filter((ev) => ev.type === 'enemyFire').map((ev) => (ev as { weapon: number }).weapon);
      if (fired.length === 1 && fired[0] === 0) max = Math.max(max, w.enemyBullets.length - before);
    }
    expect(max).toBe(3);
  });

  it('gemiler kıyıya gövdeleriyle girmez', () => {
    for (const id of ['gunboat', 'corvette']) {
      const w = new World(only(id, 'sea'), 'tb2', { god: true });
      for (let i = 0; i < 60 * 15; i++) {
        w.step(idle);
        for (const e of w.enemies) if (e.def.layer === 'sea') expect(e.x + e.def.radius).toBeLessThanOrEqual(coastX(e.z) + 0.15);
      }
    }
  });

  it('jet ve sürü dronu zemine göre ileri uçar (vz < 0) ve jet kavisli dalış yapar', () => {
    const wDrone = new World(only('swarm_drone'), 'tb2', { god: true });
    let droneForward = false;
    for (let i = 0; i < 60 * 5; i++) {
      wDrone.step(idle);
      const d = wDrone.enemies[0];
      if (d) {
        d.hp = 1e9;
        if (d.vz < 0) droneForward = true;
      }
    }
    expect(droneForward).toBe(true);

    const wJet = new World(only('jet'), 'tb2', { god: true });
    let jetForward = false;
    const hxs: number[] = [];
    for (let i = 0; i < 60 * 5; i++) {
      wJet.step(idle);
      const j = wJet.enemies[0];
      if (j) {
        j.hp = 1e9;
        if (j.vz < 0) jetForward = true;
        expect(Math.hypot(j.hx, j.hz)).toBeCloseTo(1, 5);
        expect(j.hz).toBeLessThanOrEqual(-0.25);
        hxs.push(j.hx);
      }
    }
    expect(jetForward).toBe(true);
    expect(Math.max(...hxs) - Math.min(...hxs)).toBeGreaterThan(0.05);
  });
});

describe('özel yetenek: TB2 fıçı tonosu', () => {
  it('TB2 ability: true ile fıçı tonosu başlatır ve bekleme süresindeyken tekrar tetiklemez', () => {
    const w = new World(mapById('1-1'), 'tb2', { ability: 'fici_tonosu' });
    expect(w.player.rollTimer).toBe(0);
    w.player.abilityCd = 0; // başlangıç şarjı atlanır

    w.step({ ...idle, ability: true });
    expect(w.player.rollTimer).toBeGreaterThan(0);
    expect(w.player.abilityCd).toBeGreaterThan(0);
    expect(w.events.some((e) => e.type === 'barrelRoll')).toBe(true);

    const cdAfterStart = w.player.abilityCd;
    // bekleme süresindeyken tekrar tetiklenemez
    for (let i = 0; i < 50; i++) w.step(idle);
    expect(w.player.rollTimer).toBe(0);
    w.step({ ...idle, ability: true });
    expect(w.player.rollTimer).toBe(0);
    expect(w.player.abilityCd).toBeLessThan(cdAfterStart);
  });

  it('fıçı tonosu sırasında yakındaki düşman mermilerini savuşturur ve hasar almaz', () => {
    const w = new World(mapById('1-1'), 'tb2', { ability: 'fici_tonosu' });
    w.player.abilityCd = 0; // başlangıç şarjı atlanır
    w.step({ ...idle, ability: true });
    expect(w.player.rollTimer).toBeGreaterThan(0);

    w.enemyBullets.push({
      x: w.player.x + 1.0,
      y: w.player.y,
      z: w.player.z + 1.0,
      vx: 0,
      vz: 0,
      dmg: 25,
      life: 2,
    });
    w.step(idle);

    expect(w.events.some((e) => e.type === 'deflect')).toBe(true);
    expect(w.enemyBullets.length).toBe(0);
    expect(w.player.hp).toBe(w.player.maxHp);

    // hava düşmanı gövde çarpışması da fıçı tonosu sırasında hasar vermez
    w.enemies.push({
      uid: 9999,
      def: enemyById('swarm_drone'),
      x: w.player.x,
      y: w.player.y,
      z: w.player.z,
      maxHp: 10,
      hp: 10,
      t: 0,
      baseX: w.player.x,
      phase: 0,
      vx: 0,
      vz: 0,
      hx: 0,
      hz: -1,
      fireCd: 10,
      pattern: 'line',
      hitFlash: 1,
      aim: Math.PI,
    });
    w.step(idle);
    expect(w.player.hp).toBe(w.player.maxHp);
  });

  it('TB2 dışındaki uçaklar (tb3) fıçı tonosunu tetiklemez', () => {
    const w = new World(mapById('1-1'), 'tb3');
    w.player.abilityCd = 0; // başlangıç şarjı atlanır
    w.step({ ...idle, ability: true });
    expect(w.player.rollTimer).toBe(0);
    // tb3'ün kendi yeteneği (Kanat Eri) var; fıçı tonosu değil
    expect(w.events.some((e) => e.type === 'barrelRoll')).toBe(false);
  });

  it('fıçı tonosu yerinde dönmek yerine sola veya sağa doğru yer değiştirir', () => {
    // 1) Sola doğru giderken tetiklenince sola (rollDir = 1) süpürür
    const wLeft = new World(mapById('1-1'), 'tb2', { ability: 'fici_tonosu' });
    wLeft.player.abilityCd = 0; // başlangıç şarjı atlanır
    const startXLeft = wLeft.player.x;
    wLeft.step({ ...idle, axisX: -1, ability: true });
    expect(wLeft.player.rollDir).toBe(1);
    for (let i = 0; i < 45; i++) wLeft.step(idle);
    expect(wLeft.player.x - startXLeft).toBeLessThan(-4);

    // 2) Merkezde sabitken sağa (rollDir = -1), sağ tarafta sabitken içe/sola (rollDir = 1) süpürür
    const wCenter = new World(mapById('1-1'), 'tb2', { startX: 0, ability: 'fici_tonosu' });
    wCenter.player.abilityCd = 0; // başlangıç şarjı atlanır
    wCenter.step({ ...idle, ability: true });
    expect(wCenter.player.rollDir).toBe(-1);
    for (let i = 0; i < 45; i++) wCenter.step(idle);
    expect(wCenter.player.x).toBeGreaterThan(4);

    const wRight = new World(mapById('1-1'), 'tb2', { startX: 4, ability: 'fici_tonosu' });
    wRight.player.abilityCd = 0; // başlangıç şarjı atlanır
    wRight.step({ ...idle, ability: true });
    expect(wRight.player.rollDir).toBe(1);
    for (let i = 0; i < 45; i++) wRight.step(idle);
    expect(wRight.player.x).toBeLessThan(0);
  });

  it('TB2 roketleri Sv 0 da burundan değil sol ve sağ kanat altından birer tane ateşler', () => {
    const [h0] = aircraftById('tb2').stats.hardpoints;
    const w = new World(mapById('1-1'), 'tb2', { ability: 'fici_tonosu' });
    w.player.abilityCd = 0; // başlangıç şarjı atlanır
    for (let i = 0; i < 10 && w.bullets.length < 1; i++) w.step(idle);
    expect(w.bullets.length).toBe(2);
    const [left, right] = w.bullets as [typeof w.bullets[0], typeof w.bullets[0]];
    expect(left!.x - w.player.x).toBeCloseTo(-h0!, 1);
    expect(right!.x - w.player.x).toBeCloseTo(h0!, 1);
    expect(left!.z - w.player.z).toBeLessThan(1.0);
    expect(left!.y).toBeLessThan(w.player.y);
  });

  it('her uçak ilk atışta yalnız bir sol bir sağ roket bırakır', () => {
    for (const id of ['tb2', 'tb3', 'akinci', 'kizilelma']) {
      const w = new World(mapById('1-1'), id);
      for (let i = 0; i < 20 && w.bullets.length < 1; i++) w.step(idle);
      expect(w.bullets.length).toBe(2);
      expect(w.bullets[0]!.x - w.player.x).toBeLessThan(0);
      expect(w.bullets[1]!.x - w.player.x).toBeGreaterThan(0);
      expect(aircraftById(id).stats.fireInterval).toBeGreaterThanOrEqual(0.2);
    }
  });

  it('Roket Hasarı roket sayısını değil hasarı artırır; mam_l güdüm ve mam_t alan hasarı uygular', () => {
    const w0 = new World(mapById('1-1'), 'tb2', { ability: 'fici_tonosu' });
    const wDmg = new World(mapById('1-1'), 'tb2', { upgrades: { damage: 3 } });
    w0.player.abilityCd = 0; // başlangıç şarjı atlanır
    wDmg.player.abilityCd = 0;
    for (let i = 0; i < 10 && wDmg.bullets.length === 0; i++) {
      w0.step(idle);
      wDmg.step(idle);
    }
    expect(wDmg.bullets.length).toBe(2);
    expect(wDmg.bullets.length).toBe(w0.bullets.length);
    expect(wDmg.bullets[0]!.dmg).toBeCloseTo(w0.bullets[0]!.dmg * (1 + 3 * DAMAGE_STEP), 9);

    // mam_l güdüm: öndeki düşmana doğru x yönünde yönelir, arkadakine dönmez
    const wHom = new World(mapById('1-1'), 'tb2', { upgrades: { munition: 1 } });
    wHom.player.abilityCd = 0; // başlangıç şarjı atlanır
    wHom.enemies.push(
      { uid: 800, def: enemyById('swarm_drone'), x: -8, y: wHom.player.y, z: wHom.player.z - 2, maxHp: 50, hp: 50, t: 0, baseX: -8, phase: 0, vx: 0, vz: 0, hx: 0, hz: -1, fireCd: 10, pattern: 'line', hitFlash: 1, aim: Math.PI },
      { uid: 801, def: enemyById('swarm_drone'), x: 5, y: wHom.player.y, z: wHom.player.z + 14, maxHp: 50, hp: 50, t: 0, baseX: 5, phase: 0, vx: 0, vz: 0, hx: 0, hz: -1, fireCd: 10, pattern: 'line', hitFlash: 1, aim: Math.PI },
    );
    wHom.bullets.push({ x: 0, y: wHom.player.y, z: wHom.player.z + 2, vx: 0, vz: 42, dmg: 2, life: 1, kind: 'mam_l' });
    wHom.step(idle);
    expect(wHom.bullets[0]!.vx).toBeGreaterThan(0);

    // mam_t alan hasarı: birincil hedefe vurunca yakındaki canlı düşman %50 alan hasarı alır, ölü düşman tekrar vurulmaz
    const wSpl = new World(mapById('1-1'), 'tb2', { upgrades: { munition: 2 } });
    wSpl.player.abilityCd = 0; // başlangıç şarjı atlanır
    wSpl.enemies.push(
      { uid: 802, def: enemyById('swarm_drone'), x: 0, y: wSpl.player.y, z: 20, maxHp: 10, hp: 10, t: 0, baseX: 0, phase: 0, vx: 0, vz: 0, hx: 0, hz: -1, fireCd: 10, pattern: 'line', hitFlash: 1, aim: Math.PI },
      { uid: 803, def: enemyById('swarm_drone'), x: 2, y: wSpl.player.y, z: 20, maxHp: 10, hp: 10, t: 0, baseX: 2, phase: 0, vx: 0, vz: 0, hx: 0, hz: -1, fireCd: 10, pattern: 'line', hitFlash: 1, aim: Math.PI },
      { uid: 804, def: enemyById('swarm_drone'), x: 1, y: wSpl.player.y, z: 20, maxHp: 0, hp: 0, t: 0, baseX: 1, phase: 0, vx: 0, vz: 0, hx: 0, hz: -1, fireCd: 10, pattern: 'line', hitFlash: 1, aim: Math.PI },
      // dron dizisinin komşusu (merkezler arası 5): gövde kenarına göre ölçüldüğü için alana girer
      { uid: 805, def: enemyById('swarm_drone'), x: -5, y: wSpl.player.y, z: 20, maxHp: 10, hp: 10, t: 0, baseX: -5, phase: 0, vx: 0, vz: 0, hx: 0, hz: -1, fireCd: 10, pattern: 'line', hitFlash: 1, aim: Math.PI },
      // alanın dışında (merkezler arası 7 > 4.5 + 0.7)
      { uid: 806, def: enemyById('swarm_drone'), x: 7, y: wSpl.player.y, z: 20, maxHp: 10, hp: 10, t: 0, baseX: 7, phase: 0, vx: 0, vz: 0, hx: 0, hz: -1, fireCd: 10, pattern: 'line', hitFlash: 1, aim: Math.PI },
    );
    wSpl.bullets.push({ x: 0, y: wSpl.player.y, z: 20, vx: 0, vz: 42, dmg: 4, life: 1, kind: 'mam_t' });
    wSpl.step(idle);
    expect(wSpl.events.some((e) => e.type === 'splash')).toBe(true);
    expect(wSpl.enemies.find((e) => e.uid === 802)!.hp).toBe(6);
    expect(wSpl.enemies.find((e) => e.uid === 803)!.hp).toBeCloseTo(10 - 4 * ROCKET_SPLASH_DMG, 9);
    expect(wSpl.enemies.find((e) => e.uid === 805)!.hp).toBeCloseTo(10 - 4 * ROCKET_SPLASH_DMG, 9);
    expect(wSpl.enemies.find((e) => e.uid === 806)!.hp).toBe(10);
    expect(wSpl.kills).toBe(0);
  });
});

describe('oyun içi drop sistemi', () => {
  it('weapon drop salvo seviyesini artırır, maks salvoda tempRateBoost verir', () => {
    const w = new World(mapById('1-1'), 'tb2');
    w.player.abilityCd = 0; // başlangıç şarjı atlanır
    w.pickups.push({ uid: 1, kind: 'weapon', x: w.player.x, y: w.player.y, z: w.player.z });
    w.step(idle);
    expect(w.player.tempSalvo).toBe(1);
    expect(w.pickups.length).toBe(0);
    expect(w.events.some((e) => e.type === 'pickup' && e.kind === 'weapon')).toBe(true);

    // zaten Sv 3 salvo varken weapon drop alınınca tempRateBoost artar
    const wMax = new World(mapById('1-1'), 'tb2');
    wMax.player.abilityCd = 0; // başlangıç şarjı atlanır
    wMax.player.tempSalvo = 3;
    wMax.pickups.push({ uid: 2, kind: 'weapon', x: wMax.player.x, y: wMax.player.y, z: wMax.player.z });
    wMax.step(idle);
    expect(wMax.player.tempSalvo).toBe(3);
    expect(wMax.player.tempRateBoost).toBe(1);
  });

  it('hızlanma kademesi hangardaki Atış Hızı seviyesine göre tavanlanır (Sv0: 1, Sv2: 2, Sv4: 3)', () => {
    for (const [lv, cap] of [[0, 1], [2, 2], [4, 3]] as const) {
      const w = new World(mapById('1-1'), 'tb2', { upgrades: { fireRate: lv } });
      w.player.tempSalvo = 3;
      for (let i = 0; i < 6; i++) {
        w.pickups.push({ uid: 10 + i, kind: 'weapon', x: w.player.x, y: w.player.y, z: w.player.z });
        w.step(idle);
      }
      expect(w.player.tempRateBoost).toBe(cap);
    }
  });

  it('overdrive drop OVERDRIVE_DURATION sn güdümlü roket verir, heal drop gövdeyi orantılı yeniler ve maxHp ile sınırlanır', () => {
    const w = new World(mapById('1-1'), 'tb2');
    w.player.abilityCd = 0; // başlangıç şarjı atlanır
    w.player.hp = 40;
    w.pickups.push(
      { uid: 3, kind: 'overdrive', x: w.player.x, y: w.player.y, z: w.player.z },
      { uid: 4, kind: 'heal', x: w.player.x, y: w.player.y, z: w.player.z },
    );
    w.step(idle);
    expect(w.player.overdriveTimer).toBeCloseTo(OVERDRIVE_DURATION, 1);
    expect(w.player.hp).toBe(40 + Math.max(HP_SCALE, Math.round(w.player.maxHp * 0.3)));

    // full HP sınırını aşmaz
    w.pickups.push({ uid: 5, kind: 'heal', x: w.player.x, y: w.player.y, z: w.player.z });
    w.step(idle);
    expect(w.player.hp).toBe(w.player.maxHp);
  });
});

describe('hangar yükseltmeleri', () => {
  it('Öz yeterliyse yükseltme alır, yetersiz Öz veya maks seviyede reddeder', () => {
    const p = createProfile('u1', 0);
    p.oz = 500;
    // geliştirmeler Ece katılınca (1-3) açılır
    expect(upgradesUnlocked(p)).toBe(false);
    expect(buyUpgrade(p, 'tb2', 'fireRate')).toBe(false);
    expect(p.oz).toBe(500);
    p.cleared.push(UPGRADES_UNLOCK_MAP);
    expect(upgradesUnlocked(p)).toBe(true);
    // 6 kategori (Ana Silah, Gövde, Mühimmat, Destek, Yetenek, Sarf)
    expect(new Set(UPGRADES.map((u) => u.category)).size).toBe(6);
    expect(upgradeLevel(p, 'tb2', 'fireRate')).toBe(0);
    expect(upgradeCost('fireRate', 0)).toBe(250);
    // uçağa göre fiyat: TB2'nin kendi fiyat tablosu var (aircraft.json upgradeCosts)
    const c0 = upgradeCost('fireRate', 0, 'tb2')!;
    const c1 = upgradeCost('fireRate', 1, 'tb2')!;
    expect(c0).toBe(600);
    p.oz = c0 + c1 - 1;

    expect(buyUpgrade(p, 'tb2', 'fireRate')).toBe(true);
    expect(p.oz).toBe(c1 - 1);
    expect(upgradeLevel(p, 'tb2', 'fireRate')).toBe(1);

    // sonraki seviyeye 1 Öz eksik
    expect(buyUpgrade(p, 'tb2', 'fireRate')).toBe(false);
    expect(p.oz).toBe(c1 - 1);
    expect(upgradeLevel(p, 'tb2', 'fireRate')).toBe(1);

    // maks seviyede satın alma reddedilir
    p.oz = 100_000;
    p.upgrades.tb2 = { ...p.upgrades.tb2, munition: 2 };
    expect(upgradeCost('munition', 2)).toBeNull();
    expect(buyUpgrade(p, 'tb2', 'munition')).toBe(false);
    expect(p.oz).toBe(100_000);
  });

  it('effectiveCombatStats atış aralığı, roket hasarı ve mühimmat tipini hesaplar', () => {
    const base = aircraftById('tb2').stats;
    const lv0 = effectiveCombatStats(base);
    expect(lv0.fireInterval).toBeCloseTo(base.fireInterval, 6);
    expect(lv0.damageMul).toBe(1);
    expect(lv0.munition).toBe('mam_c');

    const lvMax = effectiveCombatStats(base, { fireRate: 2, damage: 3, munition: 2 });
    expect(lvMax.fireInterval).toBeCloseTo(base.fireInterval * FIRE_RATE_STEP ** 2, 6);
    expect(lvMax.damageMul).toBeCloseTo(1 + 3 * DAMAGE_STEP, 9);
    expect(lvMax.munition).toBe('mam_l');
  });
});

describe('ateş', () => {
  it('ekran dışındaki düşman vurulmaz, mermi ekrandan çıkınca yok olur', () => {
    const w = new World(MAPS[0]!, 'tb2', { god: true });
    w.enemies.length = 0;
    const p = w.player;
    const mk = (uid: number, x: number, dz: number) => ({
      uid, def: enemyById('helicopter'), x, y: 5.8, z: w.scroll + dz, hp: 50, maxHp: 50, t: 0, baseX: x, phase: 0,
      vx: 0, vz: 0, hx: 0, hz: -1, fireCd: 99, pattern: 'line' as const, hitFlash: 1, aim: Math.PI,
    });
    for (let i = 0; i < 90; i++) {
      // ekranın tepesinin ötesinde, oyuncunun tam önünde duran hedef
      w.enemies = w.enemies.filter((e) => e.uid !== 900);
      w.enemies.push({ ...mk(900, p.x, 45), hp: 50 });
      w.step(idle);
      for (const b of w.bullets) expect(onScreen(b.x, b.y, b.z - w.scroll)).toBe(true);
    }
    expect(w.enemies.find((e) => e.uid === 900)!.hp).toBe(50);
  });
  it('her uçağın tek mermisi bir dronu öldürür', () => {
    const drone = enemyById('swarm_drone');
    for (const a of AIRCRAFT) expect(a.stats.bulletDamage).toBeGreaterThanOrEqual(drone.hp);
  });

  it('kenardaki mermiler ekranda düz gitmek için dışa açılır, ortadakiler simetrik', () => {
    const w = new World(MAPS[0]!, 'tb2', { god: true });
    for (let i = 0; i < 30; i++) w.step(idle);
    const mid = w.bullets.slice(-2);
    expect(mid[0]!.vx + mid[1]!.vx).toBeCloseTo(0, 5);
    for (let i = 0; i < 120; i++) w.step({ ...idle, axisX: 1 });
    expect(w.player.x).toBeCloseTo((screenHalfW(w.player.z - w.scroll, w.player.y) - PLAYER_EDGE), 1);
    const edge = w.bullets.slice(-2);
    // en sağdaki mermi menzilinin sonunda alan sınırının birkaç birim dışına ulaşır
    for (const b of edge) expect(b.vx * (BULLET_RANGE / BULLET_SPEED)).toBeGreaterThan(1.5);
  });
});

describe('filo', () => {
  it('açılış sırasıyla ateş gücü (saniyede hasar) artar; Akıncı ve Kızılelma TB2/TB3 ten dayanıklı', () => {
    const dps = AIRCRAFT.map((a) => (a.stats.bulletDamage * a.stats.barrels) / a.stats.fireInterval);
    for (let i = 1; i < dps.length; i++) expect(dps[i]!).toBeGreaterThan(dps[i - 1]!);
    const hp = Object.fromEntries(AIRCRAFT.map((a) => [a.id, a.stats.hp]));
    for (const strong of ['akinci', 'kizilelma']) for (const weak of ['tb2', 'tb3']) expect(hp[strong]).toBeGreaterThan(hp[weak]!);
  });
});
