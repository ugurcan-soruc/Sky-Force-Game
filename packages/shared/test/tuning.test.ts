import { describe, expect, it } from 'vitest';
import {
  ENEMY_BULLET_BUDGET,
  ENEMY_BULLET_CAP,
  MAPS,
  SCROLL_SPEED,
  World,
  enemyById,
  mapById,
  resolveTuning,
  type Enemy,
  type EnemyDef,
  type InputFrame,
  type MapDef,
  type MapTuning,
  type SpawnEvent,
  type WeaponDef,
  type WorldEvent,
} from '../src';

const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const NEUTRAL: MapTuning = { hp: 1, fireInterval: 1, bulletSpeed: 1, easeIn: 1, easeLen: 1 };
type FireEv = Extract<WorldEvent, { type: 'enemyFire' }>;

const mapOf = (spawns: SpawnEvent[], tuning?: MapTuning, length = 5000): MapDef => ({ ...mapById('1-1'), length, spawns, tuning });
const withId = (id: string, length = 480): MapDef => ({ ...mapById('1-1'), id, length, spawns: [], tuning: undefined });

describe('resolveTuning', () => {
  it('1-1 için varsayılan 1 e yakın: hp > 1, atış aralığı 1, mermi hızı biraz yavaş, hasar 1', () => {
    // varsayılan formül (harita verisindeki açık tuning değil): 1-1 verisi artık açık tuning taşır (zorluk raporu)
    const t = resolveTuning({ ...mapById('1-1'), tuning: undefined });
    expect(t.hp).toBeCloseTo(1.02, 9);
    expect(t.density).toBe(1);
    expect(t.hp).toBeGreaterThan(1);
    expect(t.fireInterval).toBeCloseTo(1.0, 9);
    expect(t.fireInterval).toBeLessThanOrEqual(1);
    expect(t.bulletSpeed).toBeCloseTo(0.95, 9);
    expect(t.damage).toBe(1);
    expect(t.easeIn).toBe(1.05);
    expect(t.easeLen).toBeCloseTo(0.25 * mapById('1-1').length, 9);
  });

  it('harita sırası (bölüm-harita) arttıkça zorlaşır, tavan/tabanlara oturur', () => {
    const ids = ['1-1', '1-3', '1-5', '2-1'];
    const ts = ids.map((id) => resolveTuning(withId(id)));
    for (let i = 1; i < ts.length; i++) {
      expect(ts[i]!.hp).toBeGreaterThan(ts[i - 1]!.hp);
      expect(ts[i]!.fireInterval).toBeLessThan(ts[i - 1]!.fireInterval);
      expect(ts[i]!.bulletSpeed).toBeGreaterThan(ts[i - 1]!.bulletSpeed);
      expect(ts[i]!.damage).toBeGreaterThan(ts[i - 1]!.damage);
    }
    // zorluk hasardan gelir: harita başına +%1,5 (2-1 x1,15, 3-1 x1,3, 3-10 x1,435); mermi sıklığı/hızı yalnız hafif artar
    expect(resolveTuning(withId('2-1')).damage).toBeCloseTo(1.15, 9);
    expect(resolveTuning(withId('3-1')).damage).toBeCloseTo(1.3, 9);
    expect(resolveTuning(withId('3-10')).damage).toBeCloseTo(1.435, 9);
    expect(resolveTuning(withId('3-10')).fireInterval).toBeGreaterThanOrEqual(0.85);
    const late = resolveTuning(withId('9-5'));
    expect(late.hp).toBe(1.6);
    expect(late.density).toBe(1.2);
    expect(late.unitHp).toBe(1.1);
    expect(late.fireInterval).toBe(0.85);
    expect(late.bulletSpeed).toBe(1.15);
  });

  it('map.tuning alanları varsayılanı ezer, verilmeyenler varsayılan kalır', () => {
    const t = resolveTuning({ ...withId('1-1'), tuning: { hp: 2, easeLen: 50 } });
    expect(t.hp).toBe(2);
    expect(t.easeLen).toBe(50);
    expect(t.fireInterval).toBeCloseTo(1.0, 9);
    expect(t.bulletSpeed).toBeCloseTo(0.95, 9);
  });

  it('World kurucuda bir kez çözer (world.tuning)', () => {
    const w = new World(mapOf([], { hp: 3 }), 'tb2');
    expect(w.tuning.hp).toBe(3);
    expect(w.tuning.easeIn).toBe(1.05);
  });
});

describe('zorluk çarpanları dünyada', () => {
  it('hp çarpanı doğan düşmanın hp ve maxHp değerine uygulanır', () => {
    const w = new World(mapOf([{ at: 0, enemy: 'helicopter', pattern: 'line', count: 1, x: 0 }], { ...NEUTRAL, hp: 0.5 }), 'tb2', { god: true });
    w.step(idle);
    const e = w.enemies[0]!;
    // hpCut ölçeklenmiş candan sonra düz düşülür (negatif = ek can)
    expect(e.maxHp).toBeCloseTo(enemyById('helicopter').hp * 0.5 - (enemyById('helicopter').hpCut ?? 0), 9);
    expect(e.hp).toBeCloseTo(e.maxHp, 9);
  });

  it('atış aralığı çarpanı doğuştaki ilk bekleme süresine uygulanır (eski fire ve weapons.delay)', () => {
    const cd = (tuning: MapTuning, enemy: string, at = 0) => {
      const w = new World(mapOf([{ at, enemy, pattern: 'sea', count: 1 }], tuning), 'tb2', { god: true });
      for (let i = 0; i < 60 * 90 && w.enemies.length === 0; i++) w.step(idle);
      return w.enemies[0]!;
    };
    // frigate: tüm silahlarda sabit delay var (doğuşta rastgele yok)
    const fw = enemyById('frigate').weapons!;
    const a = cd(NEUTRAL, 'frigate');
    const b = cd({ ...NEUTRAL, fireInterval: 2 }, 'frigate');
    expect(a.weapons![0]!.cd).toBeCloseTo(fw[0]!.delay!, 9);
    expect(b.weapons![0]!.cd).toBeCloseTo(fw[0]!.delay! * 2, 9);
    expect(b.weapons![1]!.cd).toBeCloseTo(fw[1]!.delay! * 2, 9);
    // rastgele bekleme (delay yok): aynı tohum, oran çarpan kadar
    const g1 = cd(NEUTRAL, 'gunboat');
    const g2 = cd({ ...NEUTRAL, fireInterval: 1.5 }, 'gunboat');
    expect(g2.weapons![0]!.cd / g1.weapons![0]!.cd).toBeCloseTo(1.5, 9);
    // eski fire alanı
    const h1 = cd(NEUTRAL, 'helicopter');
    const h2 = cd({ ...NEUTRAL, fireInterval: 1.5 }, 'helicopter');
    expect(h2.fireCd / h1.fireCd).toBeCloseTo(1.5, 9);
  });

  it('easeIn: harita başında atış daha seyrek, easeLen sonrası nötr', () => {
    const tuning: MapTuning = { ...NEUTRAL, easeIn: 2, easeLen: 100 };
    const spawnCd = (at: number) => {
      const w = new World(mapOf([{ at, enemy: 'frigate', pattern: 'sea', count: 1 }], tuning), 'tb2', { god: true });
      for (let i = 0; i < 60 * 90 && w.enemies.length === 0; i++) w.step(idle);
      return w.enemies[0]!.weapons![0]!.cd / d0; // oran = doğrudan çarpan
    };
    const d0 = enemyById('frigate').weapons![0]!.delay!;
    expect(spawnCd(0)).toBeGreaterThan(1.95); // ~2
    expect(spawnCd(0)).toBeLessThanOrEqual(2);
    expect(spawnCd(50)).toBeGreaterThan(1.45);
    expect(spawnCd(50)).toBeLessThan(1.55);
    expect(spawnCd(100)).toBeCloseTo(1, 9);
    expect(spawnCd(250)).toBeCloseTo(1, 9);
  });

  /** sabit gemi (hover tanımı: sim x/z yi oynatmaz); olayları ve mermileri toplar */
  function arena(tuning: MapTuning, gun: Partial<WeaponDef> = {}, boss = false) {
    const w = new World(mapOf([], tuning), 'tb2', { god: true, noEscapeCheck: true });
    const weapons: WeaponDef[] = [{ at: [0, 0], interval: 1, speed: 8, damage: 5, pattern: 'aimed', delay: 0.2, ...gun }];
    const def: EnemyDef = { ...enemyById('gunboat'), behavior: 'hover', fire: null, hp: 1e9, weapons, ...(boss ? { boss: 'mini' as const } : {}) };
    const e: Enemy = {
      uid: 900,
      def,
      aim: Math.PI,
      x: -4,
      y: 0,
      z: w.scroll + 25,
      hp: 1e9,
      maxHp: 1e9,
      t: 0,
      baseX: -4,
      phase: 0,
      vx: 0,
      vz: 0,
      hx: 0,
      hz: -1,
      fireCd: 0,
      pattern: 'sea',
      hitFlash: 1,
      weapons: [{ cd: 0.2, burstLeft: 0, burstAngle: 0, salvo: 0 }],
    };
    w.enemies.push(e);
    const shots: { time: number; speed: number }[] = [];
    const run = (frames: number) => {
      for (let f = 0; f < frames; f++) {
        e.x = -4;
        e.z = w.scroll + 25;
        w.step(idle);
        // mermiler ömrü dolunca silinebilir: atışı olaydan say, mermi hızını sonuncudan oku
        if (w.events.some((ev): ev is FireEv => ev.type === 'enemyFire')) {
          const b = w.enemyBullets[w.enemyBullets.length - 1]!;
          shots.push({ time: w.time, speed: Math.hypot(b.vx, b.vz - SCROLL_SPEED * 0.5) });
        }
      }
      return shots;
    };
    return { w, run };
  }

  it('atış aralığı çarpanı salvo arasına uygulanır', () => {
    const shots = arena({ ...NEUTRAL, fireInterval: 2 }).run(60 * 8);
    expect(shots.length).toBeGreaterThanOrEqual(3);
    expect(shots[1]!.time - shots[0]!.time).toBeCloseTo(2, 1);
    expect(shots[2]!.time - shots[1]!.time).toBeCloseTo(2, 1);
  });

  it('easeIn salvo arasında: ilk aralık seyrek, easeLen sonrası nötr', () => {
    // 6 birim/sn kayma, easeLen 12: t=0.2 de mult ~1.9, t>=2 de 1
    const shots = arena({ ...NEUTRAL, easeIn: 2, easeLen: 12 }).run(60 * 8);
    expect(shots[1]!.time - shots[0]!.time).toBeGreaterThan(1.7);
    expect(shots[1]!.time - shots[0]!.time).toBeLessThan(2.0);
    const last = shots.length - 1;
    expect(shots[last]!.time - shots[last - 1]!.time).toBeCloseTo(1, 1);
  });

  it('mermi hızı çarpanı (weapons ve eski fire)', () => {
    const shots = arena({ ...NEUTRAL, bulletSpeed: 1.5 }).run(60);
    expect(shots[0]!.speed).toBeCloseTo(12, 5);
    // eski fire: helikopter mermisi
    const w = new World(mapOf([{ at: 0, enemy: 'helicopter', pattern: 'line', count: 1, x: 0 }], { ...NEUTRAL, bulletSpeed: 0.5 }), 'tb2', { god: true });
    let b: { vx: number; vz: number } | undefined;
    for (let i = 0; i < 60 * 20 && !b; i++) {
      w.step(idle);
      for (const e of w.enemies) e.hp = 1e9;
      b = w.enemyBullets[0];
    }
    expect(b).toBeDefined();
    expect(Math.hypot(b!.vx, b!.vz - SCROLL_SPEED * 0.5)).toBeCloseTo(enemyById('helicopter').fire!.speed * 0.5, 5);
  });

  describe('ekran mermi bütçesi (ENEMY_BULLET_BUDGET)', () => {
    /** ekran dışı kalmayan, zararsız sahte düşman mermilerini bütçe kadar tutar */
    const topUp = (w: World, n: number = ENEMY_BULLET_BUDGET) => {
      while (w.enemyBullets.length < n) w.enemyBullets.push({ x: 9, y: 0, z: w.scroll + 30, vx: 0, vz: w.scrollSpeed, dmg: 0, life: 3, shot: 'shell', y0: 0 });
    };
    const fires = (w: World, frames: number, full: boolean, fill?: number) => {
      let n = 0;
      for (let f = 0; f < frames; f++) {
        if (full) topUp(w, fill);
        w.step(idle);
        n += w.events.filter((ev) => ev.type === 'enemyFire').length;
      }
      return n;
    };

    it('bütçe dolu iken boss olmayan düşman (weapons) ateşi erteler; bütçe boşalınca hemen ateş eder', () => {
      const a = arena({ ...NEUTRAL }, { interval: 0.5 });
      expect(fires(a.w, 60 * 3, true)).toBe(0);
      a.w.enemyBullets.length = 0;
      expect(fires(a.w, 3, false)).toBe(1); // bekleme sayacı 0 da bekliyordu
    });

    it('bütçe doluyken boss ateşe devam eder', () => {
      // ekran tavanı (ENEMY_BULLET_CAP_BOSS) bütçeden düşük: boss, normal tavan (ENEMY_BULLET_CAP) doluyken kendi tavanına dek ateş eder
      const a = arena({ ...NEUTRAL }, { interval: 0.5 }, true);
      expect(fires(a.w, 60 * 3, true, ENEMY_BULLET_CAP)).toBeGreaterThanOrEqual(4);
    });

    it('eski fire yolu (helikopter) da bütçeye uyar', () => {
      const heliFires = (full: boolean) => {
        const w = new World(mapOf([{ at: 0, enemy: 'helicopter', pattern: 'line', count: 1, x: 0 }], NEUTRAL), 'tb2', { god: true });
        let n = 0;
        for (let f = 0; f < 60 * 20; f++) {
          if (full) topUp(w);
          w.step(idle);
          for (const e of w.enemies) e.hp = 1e9;
          n += w.events.filter((ev) => ev.type === 'enemyFire').length;
        }
        return n;
      };
      expect(heliFires(false)).toBeGreaterThanOrEqual(1); // kontrol: bütçe yokken ateş eder
      expect(heliFires(true)).toBe(0);
    });

    it('bütçe altında ateş serbest (sınır: ekran tavanı - 1 mermi; tavan bütçeden düşük)', () => {
      const a = arena({ ...NEUTRAL }, { interval: 0.5 });
      for (let i = 0; i < ENEMY_BULLET_CAP - 1; i++) a.w.enemyBullets.push({ x: 9, y: 0, z: a.w.scroll + 30, vx: 0, vz: a.w.scrollSpeed, dmg: 0, life: 3, shot: 'shell', y0: 0 });
      expect(fires(a.w, 60, false)).toBeGreaterThanOrEqual(1);
    });
  });
});

describe('garantili düşürme (SpawnEvent.drop)', () => {
  const kill = (w: World, e: Enemy) => {
    e.hp = 0;
    (w as unknown as { kill(e: Enemy): void }).kill(e);
  };

  it('drop verilen grubun ilk öldürülen düşmanı o pickup ı kesin bırakır', () => {
    for (const kind of ['weapon', 'overdrive', 'heal'] as const) {
      const w = new World(mapOf([{ at: 0, enemy: 'swarm_drone', pattern: 'line', count: 3, x: 0, width: 6, drop: kind }], NEUTRAL), 'tb2', { god: true });
      w.step(idle);
      expect(w.enemies.length).toBe(3);
      // ilk öldürülen sondaki: sıra önemli değil, ilk ölen düşer
      const first = w.enemies[2]!;
      kill(w, first);
      expect(w.pickups.length).toBe(1);
      expect(w.pickups[0]!.kind).toBe(kind);
      expect(w.pickups[0]!.z).toBeCloseTo(first.z, 9);
    }
  });

  it('grubun kalanı normal kurala döner: garanti yalnız bir kez verilir', () => {
    const w = new World(mapOf([{ at: 0, enemy: 'swarm_drone', pattern: 'line', count: 3, x: 0, width: 6, drop: 'weapon' }], NEUTRAL), 'tb2', { god: true });
    w.step(idle);
    const [a, b, c] = w.enemies as [Enemy, Enemy, Enemy];
    kill(w, a);
    const after = w.pickups.length;
    expect(after).toBe(1);
    // kalan ikisi rastgele (%10): rng yı sabitle, zar hep başarısız
    w.rng.next = () => 0.99;
    kill(w, b);
    kill(w, c);
    expect(w.pickups.length).toBe(1);
  });

  it('drop yoksa rastgele kural işler (skor >= 400 -> %40)', () => {
    const w = new World(mapOf([{ at: 0, enemy: 'helicopter', pattern: 'line', count: 1, x: 0 }], NEUTRAL), 'tb2', { god: true });
    w.step(idle);
    w.rng.next = () => 0.1; // < 0.40: düşer; r = 0.1 < 0.45 -> weapon
    kill(w, w.enemies[0]!);
    expect(w.pickups.map((p) => p.kind)).toEqual(['weapon']);
  });
});

describe('tempo kuralları (tüm haritalar)', () => {
  const THREAT: Record<string, number> = {
    swarm_drone: 1,
    jet: 2,
    patrol_boat: 2,
    helicopter: 4,
    gunboat: 5,
    corvette: 9,
    frigate: 20,
    destroyer: 30,
    tank: 3,
    aa_gun: 3,
    bunker: 1,
    radar: 1,
    depot: 1,
    // Bölüm 2 kadrosu (karşılığının ağırlığı; denizaltı ve önleyici biraz yüksek) ve boss'lar
    dart_drone: 1,
    interceptor: 3,
    tiltrotor: 4,
    torpedo_boat: 2,
    submarine: 6,
    rocket_truck: 3,
    sam_site: 3,
    gunship: 18,
    sub_boss: 22,
    bomber: 30,
    bomber_heavy: 45,
    siege_tank: 20,
    // Bölüm 3 (Bozkır)
    spark_drone: 1,
    old_fighter: 3,
    crop_duster: 4,
    apc: 3,
    artillery: 4,
    spaa: 3,
    pylon: 2,
    transformer: 2,
    heavy_lifter: 20,
    harvester: 22,
    howitzer_base: 24,
    substation: 32,
    ace_fighter: 34,
    walker_fortress: 45,
    // Bölüm 4 (Orman-Dağ)
    leaf_drone: 1,
    fire_plane: 3,
    cable_cabin: 4,
    logging_truck: 3,
    excavator: 4,
    tunnel_gun: 3,
    turbine_house: 2,
    tunnel_borer: 24,
    water_bomber: 24,
    feller: 24,
    cable_station: 26,
    dam_keeper: 46,
  };
  /** bölümün sürüsü ve devriye botu (ilk %20 kuralı): Bölüm 1 swarm_drone/patrol_boat, Bölüm 2 dart_drone/torpedo_boat, Bölüm 3 spark_drone */
  const SWARM = ['swarm_drone', 'dart_drone', 'spark_drone', 'leaf_drone'];
  const PATROL = ['patrol_boat', 'torpedo_boat'];
  /** açılıştaki boşluk dolgusu: hızlı geçen jet çifti/üçlüsü (dron dolgusu oyuncuyu hiç zorlamıyordu) */
  const OPENING_JET = ['jet', 'interceptor', 'old_fighter', 'fire_plane'];
  /** 1-1 PR #2'nin tanıtım haritası: erken gemi evresi ve kara evresi var; kendi kuralları map.test.ts'te */
  const ownTempo = (id: string) => id === '1-1';
  const holdOf = (id: string) => {
    const d = enemyById(id);
    return d.holdTime ?? (d.boss === 'mini' ? 15 : 40);
  };

  for (const m of MAPS) {
    describe(`harita ${m.id}`, () => {
      const spawns = [...m.spawns].sort((a, b) => a.at - b.at);

      it('düzenli (at artan) ve ilk doğuş >= 10', () => {
        expect(m.spawns.map((s) => s.at)).toEqual(spawns.map((s) => s.at));
        expect(spawns[0]!.at).toBeGreaterThanOrEqual(10);
        for (const s of spawns) expect(s.at).toBeLessThan(m.length);
      });

      it.skipIf(ownTempo(m.id))('ilk %20: yalnız sürü dronu, jet dolgusu (en çok üçlü) ve en çok bir adet tekli devriye botu (patrol_boat / torpedo_boat)', () => {
        const early = spawns.filter((s) => s.at < m.length * 0.2);
        for (const s of early.filter((e) => OPENING_JET.includes(e.enemy))) expect(s.count, `${m.id} @${s.at}`).toBeLessThanOrEqual(3);
        const boats = early.filter((s) => !SWARM.includes(s.enemy) && !OPENING_JET.includes(s.enemy));
        for (const s of boats) {
          expect(PATROL).toContain(s.enemy);
          expect(s.count).toBe(1);
        }
        expect(boats.length).toBeLessThanOrEqual(1);
      });

      it.skipIf(ownTempo(m.id))('tehdit: ilk çeyrek, 2. ve 3. çeyrekten düşük (son çeyrek boss)', () => {
        const q = [0, 0, 0, 0];
        for (const s of spawns) {
          const w = THREAT[s.enemy];
          expect(w, `tehdit ağırlığı tanımsız: ${s.enemy}`).toBeDefined();
          q[Math.min(3, Math.floor((s.at / m.length) * 4))]! += w! * s.count;
        }
        // son çeyrek karşılaştırılmaz: bölüm boss'la biter, boss bölge temizlenince tek başına gelir (ardında sıradan doğum yok)
        for (let i = 1; i < 3; i++) expect(q[0]!).toBeLessThanOrEqual(q[i]!);
      });

      it('boss lar yalnız son %35 te; ardışık boss lar arası >= (öncekinin holdTime + 8) * SCROLL_SPEED', () => {
        const bosses = spawns.filter((s) => enemyById(s.enemy).boss);
        for (const s of bosses) expect(s.at).toBeGreaterThanOrEqual(m.length * 0.65);
        for (let i = 1; i < bosses.length; i++) {
          const prev = bosses[i - 1]!;
          expect(bosses[i]!.at - prev.at).toBeGreaterThanOrEqual((holdOf(prev.enemy) + 8) * SCROLL_SPEED);
        }
      });
    });
  }
});
