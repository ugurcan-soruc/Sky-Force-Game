import { describe, expect, it } from 'vitest';
import { SHOT_DAMAGE_MUL, HP_SCALE, ENEMIES, OVERDRIVE_DURATION, SIM_DT, DROP_COOLDOWN, WEAPON_DROP_COOLDOWN, World, enemyById, mapById, weaponShotKind, type Enemy, type EnemyShotKind, type InputFrame, type MapDef, type SpawnEvent, type WorldEvent } from '../src';

const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const mapOf = (spawns: SpawnEvent[]): MapDef => ({ ...mapById('1-1'), length: 5000, spawns, tuning: { hp: 1, fireInterval: 1, bulletSpeed: 1, easeIn: 1, easeLen: 1 } });
const kill = (w: World, e: Enemy) => {
  e.hp = 0;
  (w as unknown as { kill(e: Enemy): void }).kill(e);
};
const heli = (n: number): SpawnEvent => ({ at: 0, enemy: 'helicopter', pattern: 'line', count: n, x: 0, width: 12 });

describe('düşman mermi türü', () => {
  it('varsayılan desenden türer: burst tracer, ring flak, aimed/fan shell; açık shot ezer', () => {
    expect(weaponShotKind({ pattern: 'burst' })).toBe('tracer');
    expect(weaponShotKind({ pattern: 'ring' })).toBe('flak');
    expect(weaponShotKind({ pattern: 'aimed' })).toBe('shell');
    expect(weaponShotKind({ pattern: 'fan' })).toBe('shell');
    expect(weaponShotKind({ pattern: 'burst', shot: 'missile' })).toBe('missile');
  });

  it('veri: jet ve helikopter missile; diğer silahlar varsayılandan', () => {
    expect(enemyById('jet').fire!.shot).toBe('missile');
    expect(enemyById('helicopter').fire!.shot).toBe('missile');
    expect(weaponShotKind(enemyById('patrol_boat').weapons![0]!)).toBe('tracer');
    expect(weaponShotKind(enemyById('gunboat').weapons![0]!)).toBe('shell');
    expect(weaponShotKind(enemyById('corvette').weapons![0]!)).toBe('shell');
    expect(weaponShotKind(enemyById('corvette').weapons![1]!)).toBe('tracer');
    expect(weaponShotKind(enemyById('frigate').weapons!.find((w) => w.pattern === 'ring')!)).toBe('flak');
  });

  it('dünyada: düşman mermileri türünü taşır, oyuncu mermisinde shot yok', () => {
    const seen = (enemy: string, pattern: SpawnEvent['pattern'], secs: number) => {
      const w = new World(mapOf([{ at: 0, enemy, pattern, count: 1, x: 0 }]), 'tb2', { god: true });
      const kinds = new Set<EnemyShotKind | undefined>();
      for (let i = 0; i < 60 * secs; i++) {
        for (const e of w.enemies) e.hp = 1e9;
        w.step(idle);
        for (const b of w.enemyBullets) kinds.add(b.shot);
        for (const b of w.bullets) expect(b.shot).toBeUndefined();
      }
      return kinds;
    };
    expect([...seen('helicopter', 'line', 25)]).toEqual(['missile']);
    expect(seen('jet', 'pair', 25).has(undefined)).toBe(false);
    const frigate = seen('frigate', 'sea', 30);
    expect(frigate.has(undefined)).toBe(false);
    expect(frigate.has('shell')).toBe(true);
    expect(frigate.has('flak')).toBe(true);
    const corvette = seen('corvette', 'sea', 30);
    expect(corvette.has('shell')).toBe(true);
    expect(corvette.has('tracer')).toBe(true);
  });
});

describe('güç kaybı (hasar alınca)', () => {
  const hit = (w: World, dmg = 5) => {
    w.player.invuln = 0;
    w.enemyBullets.push({ x: w.player.x, y: w.player.y, z: w.player.z, vx: 0, vz: 0, dmg, life: 1 });
    w.step(idle);
    return w.events.find((e): e is Extract<WorldEvent, { type: 'playerHit' }> => e.type === 'playerHit');
  };
  const w0 = () => new World(mapOf([]), 'tb2');

  it('tempSalvo > 0 ise 1 azalır ve lostPower true', () => {
    const w = w0();
    w.player.tempSalvo = 2;
    w.player.tempRateBoost = 1;
    const ev = hit(w);
    expect(ev?.lostPower).toBe(true);
    expect(w.player.tempSalvo).toBe(1);
    expect(w.player.tempRateBoost).toBe(1);
  });

  it('tempSalvo yoksa tempRateBoost 1 azalır', () => {
    const w = w0();
    w.player.tempRateBoost = 2;
    const ev = hit(w);
    expect(ev?.lostPower).toBe(true);
    expect(w.player.tempRateBoost).toBe(1);
    expect(w.player.tempSalvo).toBe(0);
  });

  it('kaybedecek güç yoksa lostPower false; kalıcı hasar yükseltmesi etkilenmez', () => {
    const w = new World(mapOf([]), 'tb2', { upgrades: { damage: 2 } });
    const ev = hit(w);
    // veri hasarı 5, can birimine HP_SCALE ve mermi türü (varsayılan top mermisi) çarpanıyla çevrilir
    expect(ev?.dmg).toBeCloseTo(5 * HP_SCALE * SHOT_DAMAGE_MUL.shell!, 9);
    expect(ev?.lostPower).toBe(false);
    expect(w.baseCombat.damageMul).toBeCloseTo(1.5, 9);
  });

  it('hasar gerçekten uygulanmadıysa (dokunulmazlık, god) güç kaybı olmaz', () => {
    const w = w0();
    w.player.tempSalvo = 2;
    w.player.invuln = 0.5;
    w.enemyBullets.push({ x: w.player.x, y: w.player.y, z: w.player.z, vx: 0, vz: 0, dmg: 5, life: 1 });
    w.step(idle);
    expect(w.player.tempSalvo).toBe(2);
    const g = new World(mapOf([]), 'tb2', { god: true });
    g.player.tempSalvo = 2;
    expect(hit(g)).toBeUndefined();
    expect(g.player.tempSalvo).toBe(2);
  });
});

describe('rastgele düşürme', () => {
  const seq = (w: World, vals: number[]) => {
    let i = 0;
    w.rng.next = () => vals[Math.min(i++, vals.length - 1)]!;
  };
  const mk = (n: number, spawns: SpawnEvent[] = [heli(n)]) => {
    const w = new World(mapOf(spawns), 'tb2', { god: true });
    w.step(idle);
    return w;
  };

  it('şans: skor >= 400 için %36.5, diğerleri %11', () => {
    const a = mk(1);
    seq(a, [0.366, 0.1]);
    kill(a, a.enemies[0]!);
    expect(a.pickups.length).toBe(0); // 0.366 >= 0.365
    const b = mk(1);
    seq(b, [0.364, 0.1]);
    kill(b, b.enemies[0]!);
    expect(b.pickups.length).toBe(1);
    const d = new World(mapOf([{ at: 0, enemy: 'swarm_drone', pattern: 'line', count: 2, x: 0, width: 6 }]), 'tb2', { god: true });
    d.step(idle);
    seq(d, [0.111, 0.1]);
    kill(d, d.enemies[0]!);
    expect(d.pickups.length).toBe(0); // 0.111 >= 0.11
    seq(d, [0.109, 0.1]);
    kill(d, d.enemies[1]!);
    expect(d.pickups.length).toBe(1);
  });

  it('dağılım (büyük düşman): weapon 9/36.5, overdrive 5.5/36.5, heal 10/36.5, power/pierce/magnet/slowmo 3/36.5', () => {
    const kindFor = (r: number) => {
      const w = mk(1);
      seq(w, [0, r]);
      kill(w, w.enemies[0]!);
      return w.pickups[0]!.kind;
    };
    expect(kindFor(0.24)).toBe('weapon');
    expect(kindFor(0.25)).toBe('overdrive');
    expect(kindFor(0.39)).toBe('overdrive');
    expect(kindFor(0.4)).toBe('heal');
    expect(kindFor(0.67)).toBe('heal');
    expect(kindFor(0.68)).toBe('power');
    expect(kindFor(0.75)).toBe('power');
    expect(kindFor(0.76)).toBe('pierce');
    expect(kindFor(0.83)).toBe('pierce');
    expect(kindFor(0.84)).toBe('magnet');
    expect(kindFor(0.91)).toBe('magnet');
    expect(kindFor(0.92)).toBe('slowmo');
    expect(kindFor(0.99)).toBe('slowmo');
  });

  it('rastgele düşürmeler arası en az DROP_COOLDOWN sn (World.time)', () => {
    const w = mk(3);
    seq(w, [0, 0.1]); // her zar başarılı, weapon
    const [a, b, c] = w.enemies as [Enemy, Enemy, Enemy];
    kill(w, a);
    expect(w.pickups.length).toBe(1);
    kill(w, b); // bekleme sürüyor
    expect(w.pickups.length).toBe(1);
    for (let i = 0; i < 60 * (DROP_COOLDOWN - 0.5); i++) w.step(idle);
    const before = w.pickups.length; // ilk paket bu arada ömrünü doldurup kaybolmuş olabilir
    kill(w, c); // bekleme dolmadı
    expect(w.pickups.length).toBe(before);
  });

  it('bekleme dolunca ikinci düşürme gelir', () => {
    const w = mk(2);
    seq(w, [0, 0.3]); // güdümlü (0.25-0.39): hem zar başarılı hem roket beklemesine takılmaz
    const [a, b] = w.enemies as [Enemy, Enemy];
    kill(w, a);
    expect(w.pickups.length).toBe(1);
    for (let i = 0; i < 60 * (DROP_COOLDOWN + 0.1); i++) w.step(idle);
    const pickupsBefore = w.pickups.length;
    seq(w, [0, 0.3]); // seq son değerde kalır: zarı yeniden kur
    kill(w, b);
    expect(w.pickups.length).toBe(pickupsBefore + 1);
  });

  it(`roket arası en az WEAPON_DROP_COOLDOWN sn: garantili roketten sonra rastgele zar roket çıkarsa düşmez`, () => {
    const w = new World(
      mapOf([
        { at: 0, enemy: 'swarm_drone', pattern: 'line', count: 1, x: 0, drop: 'weapon' },
        { at: 0, enemy: 'helicopter', pattern: 'line', count: 3, x: 0, width: 12 },
      ]),
      'tb2',
      { god: true },
    );
    w.step(idle);
    const drone = w.enemies.find((e) => e.def.id === 'swarm_drone')!;
    const [h1, h2, h3] = w.enemies.filter((e) => e.def.id === 'helicopter') as [Enemy, Enemy, Enemy];
    kill(w, drone); // garantili roket
    expect(w.pickups.map((p) => p.kind)).toEqual(['weapon']);
    seq(w, [0, 0.1]); // zar başarılı, tür roket
    kill(w, h1);
    expect(w.pickups.length).toBe(1); // roket beklemesi sürüyor
    seq(w, [0, 0.3]); // tür güdümlü: roket beklemesi engellemez
    kill(w, h2);
    expect(w.pickups.map((p) => p.kind)).toEqual(['weapon', 'overdrive']);
    for (let i = 0; i < 60 * (Math.max(WEAPON_DROP_COOLDOWN, DROP_COOLDOWN) + 0.5); i++) w.step(idle);
    w.pickups.length = 0;
    seq(w, [0, 0.1]);
    kill(w, h3);
    expect(w.pickups.map((p) => p.kind)).toEqual(['weapon']);
  });

  it('garantili drop bekleme süresinden muaf ve süreyi başlatmaz', () => {
    const w = new World(
      mapOf([
        { at: 0, enemy: 'swarm_drone', pattern: 'line', count: 1, x: 0, drop: 'weapon' },
        { at: 0, enemy: 'helicopter', pattern: 'line', count: 2, x: 0, width: 12 },
      ]),
      'tb2',
      { god: true },
    );
    w.step(idle);
    seq(w, [0, 0.1]);
    const drone = w.enemies.find((e) => e.def.id === 'swarm_drone')!;
    const [h1, h2] = w.enemies.filter((e) => e.def.id === 'helicopter') as [Enemy, Enemy];
    // önce rastgele düşürme bekleme başlatır; garantili grup yine de düşer
    kill(w, h1);
    expect(w.pickups.length).toBe(1);
    kill(w, drone);
    expect(w.pickups.length).toBe(2);
    kill(w, h2);
    expect(w.pickups.length).toBe(2);
  });

  it('garantili drop rastgele beklemeyi başlatmaz', () => {
    const w = new World(
      mapOf([
        { at: 0, enemy: 'swarm_drone', pattern: 'line', count: 1, x: 0, drop: 'weapon' },
        { at: 0, enemy: 'helicopter', pattern: 'line', count: 1, x: 0 },
      ]),
      'tb2',
      { god: true },
    );
    w.step(idle);
    seq(w, [0, 0.3]); // rastgele tür güdümlü: roket beklemesi (WEAPON_DROP_COOLDOWN) ayrı test edilir
    kill(w, w.enemies.find((e) => e.def.id === 'swarm_drone')!);
    expect(w.pickups.length).toBe(1);
    kill(w, w.enemies.find((e) => e.def.id === 'helicopter')!);
    expect(w.pickups.length).toBe(2);
  });
});

describe('overdrive süresi', () => {
  it('sabit 8 sn ve pickup bu süreyi verir', () => {
    expect(OVERDRIVE_DURATION).toBe(8);
    const w = new World(mapOf([]), 'tb2');
    w.pickups.push({ uid: 1, kind: 'overdrive', x: w.player.x, y: w.player.y, z: w.player.z });
    w.step(idle);
    expect(w.player.overdriveTimer).toBeCloseTo(OVERDRIVE_DURATION, 1);
  });
});

describe('tek vuruşta 1 can barı & namlu ucu doğuşu', () => {
  it('tüm düşman silahları ve temas hasarı veride 1; tek mermi Bölüm 1 de HP_SCALE x tür çarpanı can düşürür', () => {
    for (const def of ENEMIES) {
      if (def.fire) expect(def.fire.damage, def.id).toBe(1);
      if (def.contact !== undefined) expect(def.contact, `${def.id}.contact`).toBe(1);
      for (const w of def.weapons ?? []) expect(w.damage, `${def.id}/${w.pattern}`).toBe(1);
    }
    const w = new World(mapOf([]), 'tb2');
    const hp0 = w.player.hp;
    w.enemyBullets.push({ x: w.player.x, y: w.player.y, z: w.player.z, vx: 0, vz: 0, dmg: enemyById('patrol_boat').weapons![0]!.damage, life: 1 });
    w.step(idle);
    expect(w.player.hp).toBeCloseTo(hp0 - HP_SCALE * SHOT_DAMAGE_MUL.shell!, 9);
  });

  it('silah namlu ofseti (muzzle) olan düşman mermiyi namlu ucundan çıkarır, srcUid/srcWeapon ve enemyFire.uid taşır', () => {
    const w = new World(mapOf([{ at: 0, enemy: 'gunboat', pattern: 'sea', count: 1, x: 0 }]), 'tb2', { god: true, noEscapeCheck: true });
    for (let i = 0; i < 60 * 10; i++) {
      for (const e of w.enemies) e.hp = 1e9;
      w.step(idle);
      const fire = w.events.find((ev): ev is Extract<WorldEvent, { type: 'enemyFire' }> => ev.type === 'enemyFire');
      if (fire && w.enemyBullets.length > 0) {
        const b = w.enemyBullets.at(-1)!;
        // adım içinde updateBullets b'yi 1 kare (SIM_DT) ilerletir; doğuş anını geri al
        const sx = b.x - b.vx * SIM_DT;
        const sz = b.z - b.vz * SIM_DT;
        const distFromPivot = Math.hypot(sx - fire.wx, sz - fire.wz);
        expect(fire.uid).toBe(b.srcUid);
        expect(b.srcWeapon).toBe(0);
        expect(distFromPivot).toBeCloseTo(enemyById('gunboat').weapons![0]!.muzzle!, 3);
        return;
      }
    }
    throw new Error('gunboat did not fire');
  });
});
