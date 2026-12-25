import { describe, expect, it } from 'vitest';
import { refill } from './boss.helpers';
import { HP_SCALE, BOMB_DAMAGE, BOMB_FALL, ENEMIES, FIELD, HALI_DAMAGE_MUL, HIT_INVULN, ROCKET_SPLASH_DMG, SES_DUVARI_BOSS_DAMAGE, World, botInput, enemyById, hullHalfLen, hullHalfWid, localToWorld, mapById, type Enemy, type EnemyDef, type InputFrame, type MapDef, type MapTuning, type WorldEvent, type WorldOptions } from '../src';

/** boss parça sistemi (P1): veri, parça canı, çekirdek fazı, temas, alan hasarı, bot */
const NEUTRAL: MapTuning = { hp: 1, bossHp: 1.25, fireInterval: 1, bulletSpeed: 1, easeIn: 1, easeLen: 1 };
const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
type Ev<T extends WorldEvent['type']> = Extract<WorldEvent, { type: T }>;

const BOSSES = ENEMIES.filter((d) => d.boss);
const SNAKE = /^[a-z][a-z0-9]*(_[a-z0-9]+)*$/;

/** boss tek başına: kara boss'u için geniş kara şeridi (2-1 zemini), diğerleri için açık deniz/hava (1-3 zemini) */
function bossMap(id: string, tuning: MapTuning = NEUTRAL): MapDef {
  const ground = enemyById(id).behavior === 'ground';
  const m = mapById(ground ? '2-1' : '1-3');
  const theme = ground ? { ...m.theme, coast: { offset: -16, amp: 0.3, freq: 1, phase: 0 } } : m.theme;
  return { ...m, theme, terrain: ground ? undefined : m.terrain, length: 10, spawns: [{ at: 0, enemy: id, pattern: 'line', count: 1, x: 0 }], tuning };
}

/** boss bekleme (hold) evresine gelene dek koşar; oyuncunun yolda attığı mermiler sıfırlanır, boss tam canlı bırakılır */
function holdWorld(id: string, opts: WorldOptions = { god: true }, tuning: MapTuning = NEUTRAL, stage: 1 | 2 | 3 = 1): { w: World; e: Enemy } {
  const w = new World(bossMap(id, tuning), 'tb2', opts);
  for (let i = 0; i < 60 * 90; i++) {
    w.player.hp = w.player.maxHp;
    w.step(idle);
    const e = w.enemies.find((x) => x.def.id === id);
    if (e?.bossState === 'hold') {
      refill(e);
      // evre: büyük hasar testleri 3'te yapılır (evre sınırı tek vuruşta parça/çekirdek öldürmeyi keser)
      e.stage = stage;
      w.bullets = [];
      w.events = [];
      // oyuncu boss'tan uzakta: otomatik atışı parçalara değmez
      w.player.x = FIELD.halfW - 1;
      return { w, e };
    }
  }
  throw new Error(`${id}: hold evresine gelmedi`);
}

const priv = (w: World) => w as unknown as { collide(): void; updateBombs(dt: number): void; shockwave(): void };

/** (x, z) noktasına duran bir oyuncu mermisi bırakıp çarpışmayı çalıştırır (mermi boss yüksekliğinde: izdüşüm yok) */
function strike(w: World, e: Enemy, x: number, z: number, dmg: number): void {
  w.bullets.push({ x, y: e.y, z, vx: 0, vz: 0, dmg, life: 1 });
  priv(w).collide();
}

const partPos = (e: Enemy, i: number): [number, number] => localToWorld(e, e.def.parts![i]!.at);
const partIdx = (e: Enemy, id: string): number => e.def.parts!.findIndex((p) => p.id === id);
const evs = <T extends WorldEvent['type']>(w: World, t: T): Ev<T>[] => w.events.filter((x): x is Ev<T> => x.type === t);
const sumParts = (e: Enemy): number => e.parts!.reduce((a, p) => a + p.hp, 0);

/** gövde güvertesinde, hiçbir parça dairesine (+0,25 mermi payı) değmeyen bir nokta (gövde kutusu/dairesi içinde) */
function deckSpot(e: Enemy): [number, number] {
  const d = e.def;
  for (let lz = -hullHalfLen(d); lz <= hullHalfLen(d); lz += 0.25) {
    for (let lx = -hullHalfWid(d); lx <= hullHalfWid(d); lx += 0.25) {
      const [wx, wz] = localToWorld(e, [lx, lz]);
      const free = d.parts!.every((p, i) => {
        const [px, pz] = partPos(e, i);
        return Math.hypot(wx - px, wz - pz) > p.radius + 0.6;
      });
      if (free) return [wx, wz];
    }
  }
  throw new Error(`${d.id}: boş güverte noktası yok`);
}

describe('boss parça verisi', () => {
  it('tüm bosslar parçalı', () => {
    expect(BOSSES.map((d) => d.id).sort()).toEqual([
      'ace_fighter', 'bomber', 'bomber_heavy', 'destroyer', 'frigate', 'gunship',
      'harvester', 'heavy_lifter', 'howitzer_base', 'siege_tank', 'sub_boss', 'substation', 'walker_fortress',
      // Bölüm 4
      'cable_station', 'dam_keeper', 'feller', 'tunnel_borer', 'water_bomber',
    ].sort());
    for (const d of BOSSES) expect(d.parts?.length, d.id).toBeGreaterThanOrEqual(3);
  });

  for (const d of BOSSES) {
    it(`${d.id}: kimlikler snake_case ve benzersiz, silah başvuruları geçerli, çekirdek payı %30-50, parça gövde içinde`, () => {
      const ids = d.parts!.map((p) => p.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of ids) expect(id, id).toMatch(SNAKE);
      for (const w of d.weapons!) if (w.part !== undefined) expect(ids, `${d.id} silah part=${w.part}`).toContain(w.part);
      const sum = d.parts!.reduce((a, p) => a + p.hp, 0);
      expect(sum).toBeLessThan(d.hp);
      const core = (d.hp - sum) / d.hp;
      expect(core, `${d.id} çekirdek payı`).toBeGreaterThanOrEqual(0.3);
      expect(core, `${d.id} çekirdek payı`).toBeLessThanOrEqual(0.5);
      for (const p of d.parts!) {
        expect(p.hp, p.id).toBeGreaterThan(0);
        expect(p.radius, p.id).toBeGreaterThan(0);
        // merkez, gövde kutusunun (yoksa dairesinin 1,5 katının; model dairenin dışına taşar) parça yarıçapı kadar genişletilmişi içinde
        if (d.hull) {
          expect(Math.abs(p.at[0]), p.id).toBeLessThanOrEqual(d.hull.halfWid + p.radius);
          expect(Math.abs(p.at[1]), p.id).toBeLessThanOrEqual(d.hull.halfLen + p.radius);
        } else expect(Math.hypot(p.at[0], p.at[1]), p.id).toBeLessThanOrEqual(d.radius * 1.5);
      }
    });

    it(`${d.id}: parçasız (gövde/çekirdek) silah var; her silah mevcut`, () => {
      expect(d.weapons!.some((w) => w.part === undefined || w.phase === 'core'), d.id).toBe(true);
      for (const w of d.weapons!) expect(w.at).toHaveLength(2);
    });
  }

  it('temas: yalnız hava boss gövdelerinde; sıradan düşmanda yok', () => {
    expect(ENEMIES.filter((d) => d.contact !== undefined).map((d) => d.id).sort()).toEqual(['ace_fighter', 'bomber', 'bomber_heavy', 'gunship', 'heavy_lifter', 'water_bomber']);
    expect(ENEMIES.filter((d) => !d.boss).every((d) => d.parts === undefined && d.contact === undefined)).toBe(true);
  });
});

describe('boss parça canı ve hasar', () => {
  it('doğuşta Enemy.hp = Σ parça + çekirdek; harita hp çarpanı parçalara da işler', () => {
    const { e } = holdWorld('gunship', { god: true }, { ...NEUTRAL, hp: 2 });
    const d = e.def;
    expect(e.maxHp).toBe(d.hp * 2);
    expect(e.parts!.map((p) => p.maxHp)).toEqual(d.parts!.map((p) => p.hp * 2));
    expect(e.core).toBe(false);
    expect(e.hp - sumParts(e)).toBeCloseTo(d.hp * 2 - d.parts!.reduce((a, p) => a + p.hp, 0) * 2, 9);
  });

  it('önünde parça olmayan güverteye düşen mermi gövdede patlar: zırhlı hasar verir, parçalara işlemez', () => {
    for (const id of ['frigate', 'destroyer', 'gunship']) {
      const { w, e } = holdWorld(id);
      const [x, z] = deckSpot(e);
      const hp0 = e.hp;
      strike(w, e, x, z, 5);
      expect(hp0 - e.hp, id).toBeCloseTo(5 * (e.def.armor ?? 0.35), 9);
      expect(w.bullets, `${id} mermi tüketildi`).toHaveLength(0);
      expect(sumParts(e)).toBeCloseTo(e.def.parts!.reduce((a, p) => a + p.hp, 0), 9);
    }
  });

  it('parça isabeti parçayı ve Enemy.hp\'yi eşit düşürür; hit olayı uid/part/frac taşır', () => {
    const { w, e } = holdWorld('destroyer');
    const i = partIdx(e, 'turret_bow');
    const [x, z] = partPos(e, i);
    const hp0 = e.hp;
    const mx = e.parts![i]!.maxHp;
    strike(w, e, x, z, 5);
    expect(e.parts![i]!.hp).toBeCloseTo(mx - 5, 9);
    expect(e.hp).toBeCloseTo(hp0 - 5, 9);
    expect(w.bullets).toHaveLength(0);
    const hit = evs(w, 'hit')[0]!;
    expect(hit).toMatchObject({ uid: e.uid, part: 'turret_bow' });
    expect(hit.frac).toBeCloseTo((mx - 5) / mx, 9);
  });

  it('artan hasar çekirdeğe geçmez: parça yok olur, Enemy.hp yalnız parça canı kadar düşer', () => {
    const { w, e } = holdWorld('destroyer', { god: true }, NEUTRAL, 3);
    const i = partIdx(e, 'gun_fr');
    const [x, z] = partPos(e, i);
    const hp0 = e.hp;
    const mx = e.parts![i]!.maxHp;
    strike(w, e, x, z, mx + 40);
    expect(e.parts![i]).toMatchObject({ hp: 0, alive: false });
    expect(e.hp).toBeCloseTo(hp0 - mx, 9);
    expect(e.core).toBe(false);
  });

  it('çakışan parçalarda merkezi en yakın olan vurulur (siege_tank)', () => {
    const { w, e } = holdWorld('siege_tank');
    const l = partIdx(e, 'turret_l');
    const [x, z] = partPos(e, l);
    const lMax = e.parts![l]!.maxHp;
    const mainMax = e.parts![partIdx(e, 'turret_main')]!.maxHp;
    strike(w, e, x + 0.05, z, 3);
    expect(e.parts![l]!.hp).toBeCloseTo(lMax - 3, 9);
    expect(e.parts![partIdx(e, 'turret_main')]!.hp).toBe(mainMax);
  });

  it('parça fazında güverteden geçen mermi hasar vermez; tüm parçalar bitince gövde tam hasar alır', () => {
    const { w, e } = holdWorld('gunship', { god: true }, NEUTRAL, 3);
    for (let i = 0; i < e.def.parts!.length; i++) {
      const [x, z] = partPos(e, i);
      strike(w, e, x, z, 1000);
    }
    expect(e.core).toBe(true);
    const core = e.hp;
    expect(core).toBeCloseTo(e.def.hp - e.def.parts!.reduce((a, p) => a + p.hp, 0), 9);
    w.bullets = [];
    strike(w, e, e.x, e.z, 4);
    expect(e.hp).toBe(core - 4);
  });

  it('oneShot: tek isabet parçalı boss\'u tamamen öldürür', () => {
    const { w, e } = holdWorld('frigate');
    (w as unknown as { opts: WorldOptions }).opts.oneShot = true;
    const [x, z] = partPos(e, partIdx(e, 'turret_stern'));
    strike(w, e, x, z, 0.1);
    expect(e.hp).toBeLessThanOrEqual(0);
    expect(evs(w, 'kill').map((k) => k.enemy)).toEqual(['frigate']);
  });
});

describe('parça yok edilince', () => {
  it('partDestroyed bir kez; o parçanın silahı artık ateş etmez, diğerleri sürer', () => {
    const { w, e } = holdWorld('gunship', { god: true }, NEUTRAL, 3);
    const cannon = partIdx(e, 'cannon');
    const [x, z] = partPos(e, cannon);
    strike(w, e, x, z, 1000);
    strike(w, e, x, z, 1000); // ölü parçaya ikinci isabet: olay yok
    const destroyed = evs(w, 'partDestroyed');
    expect(destroyed).toHaveLength(1);
    expect(destroyed[0]).toMatchObject({ uid: e.uid, enemy: 'gunship', part: 'cannon' });
    const fired = new Set<number>();
    for (let i = 0; i < 60 * 12; i++) {
      w.player.x = FIELD.halfW - 1;
      w.step(idle);
      for (const ev of evs(w, 'enemyFire')) fired.add(ev.weapon);
    }
    expect(evs(w, 'partDestroyed'), 'sonradan yeni olay yok').toHaveLength(0);
    expect(fired.has(0), 'cannon silahı (0) susar').toBe(false);
    expect(fired.size, 'diğer silahlar ateş eder').toBeGreaterThan(0);
  });

  it('o parçanın rezerve seri mermileri silinir', () => {
    const { w, e } = holdWorld('gunship', { god: true }, NEUTRAL, 3);
    const cannon = partIdx(e, 'cannon');
    let reserved = 0;
    for (let i = 0; i < 60 * 20 && reserved === 0; i++) {
      w.player.x = FIELD.halfW - 1;
      w.step(idle);
      reserved = w.reservedShots.filter((r) => r.enemy === e && r.weapon === 0).length;
    }
    expect(reserved, 'cannon seri atışı rezerve etti').toBeGreaterThan(0);
    const other = w.reservedShots.filter((r) => r.enemy === e && r.weapon !== 0).length;
    const [x, z] = partPos(e, cannon);
    strike(w, e, x, z, 1000);
    expect(w.reservedShots.filter((r) => r.enemy === e && r.weapon === 0)).toHaveLength(0);
    expect(w.reservedShots.filter((r) => r.enemy === e && r.weapon !== 0)).toHaveLength(other);
    expect(e.weapons![0]!.burstLeft).toBe(0);
  });

  it('bossPhase: hold birer kez (yaklaşmadan bekleye geçerken), core birer kez (son parça düşünce)', () => {
    const w = new World(bossMap('gunship'), 'tb2', { god: true });
    const phases: string[] = [];
    const collect = (): void => {
      for (const ev of evs(w, 'bossPhase')) phases.push(ev.phase);
      w.events = [];
    };
    let e: Enemy | undefined;
    for (let i = 0; i < 60 * 60 && e?.bossState !== 'hold'; i++) {
      w.player.x = FIELD.halfW - 1;
      w.step(idle);
      e ??= w.enemies.find((x) => x.def.id === 'gunship');
      collect();
    }
    expect(phases).toEqual(['hold']);
    refill(e!);
    e!.stage = 3; // evre sınırı tek vuruşta parça öldürmeyi kesmesin
    for (let k = 0; k < e!.def.parts!.length; k++) {
      const [x, z] = partPos(e!, k);
      strike(w, e!, x, z, 1000);
      collect();
    }
    for (let i = 0; i < 120; i++) {
      w.player.x = FIELD.halfW - 1;
      w.step(idle);
      collect();
    }
    expect(phases).toEqual(['hold', 'core']);
  });

  it('çekirdek fazında silah aralığı x0,6; parça fazında öfke yok (can eşikli enraged yok sayılır)', () => {
    const { w, e } = holdWorld('gunship', { god: true }, NEUTRAL, 3);
    const ring = 3; // parçasız çekirdek silahı: interval 5
    e.stage = 1; // temel aralık evre 1'de ölçülür (evre tempo çarpanları: boss_phases.test.ts)
    const cdAfterFire = (): number => {
      for (let i = 0; i < 60 * 40; i++) {
        w.player.x = FIELD.halfW - 1;
        w.events = [];
        w.step(idle);
        if (evs(w, 'enemyFire').some((f) => f.weapon === ring)) return e.weapons![ring]!.cd;
      }
      throw new Error('ring ateş etmedi');
    };
    const base = cdAfterFire();
    expect(base).toBeGreaterThan(5 - 0.05);
    expect(base).toBeLessThanOrEqual(5 + 1e-9);
    e.stage = 3;
    for (let i = 0; i < e.def.parts!.length; i++) {
      const [x, z] = partPos(e, i);
      strike(w, e, x, z, 1000);
    }
    expect(e.core).toBe(true);
    e.rageT = 0; // parça kırılma öfkesi ayrı sınanır; burada yalnız çekirdek öfkesi (x0,6) ve evre 3 tempo çarpanı (x0,72)
    const raged = cdAfterFire();
    const k = 5 * 0.6 * 0.72;
    expect(raged).toBeGreaterThan(k - 0.05);
    expect(raged).toBeLessThanOrEqual(k + 1e-9);
  });

  it('bossTarget: parça durumu ve çekirdek bayrağı', () => {
    const { w, e } = holdWorld('bomber');
    let t = w.bossTarget()!;
    expect(t.core).toBe(false);
    expect(t.parts.map((p) => p.id)).toEqual(e.def.parts!.map((p) => p.id));
    expect(t.parts.every((p) => p.alive && p.frac === 1)).toBe(true);
    const i = partIdx(e, 'turret_top');
    const [x, z] = partPos(e, i);
    strike(w, e, x, z, e.parts![i]!.maxHp / 2);
    t = w.bossTarget()!;
    expect(t.parts[i]!.frac).toBeCloseTo(0.5, 9);
    expect(t.hp).toBe(e.hp);
    expect(t.stage).toBe(1);
    expect(t.invuln).toBe(0);
  });
});

describe('temas hasarı', () => {
  /** oyuncuyu verilen noktaya koyup çarpışmayı çalıştırır; alınan hasar */
  function touch(w: World, x: number, z: number): number {
    const p = w.player;
    p.x = x;
    p.z = z;
    p.invuln = 0;
    const hp0 = p.hp;
    w.events = [];
    priv(w).collide();
    return hp0 - p.hp;
  }

  it('gunship gövdesine değen oyuncu def.contact kadar hasar alır; HIT_INVULN tekrarı keser', () => {
    const { w, e } = holdWorld('gunship', {});
    expect(touch(w, e.x, e.z)).toBeCloseTo(enemyById('gunship').contact! * HP_SCALE * w.tuning.damage, 9);
    expect(evs(w, 'playerHit')).toHaveLength(1);
    expect(w.player.invuln).toBeCloseTo(HIT_INVULN, 9);
    const hp = w.player.hp;
    priv(w).collide();
    expect(w.player.hp).toBe(hp);
  });

  it('gövdeden uzaktaki oyuncu hasar almaz', () => {
    const { w, e } = holdWorld('gunship', {});
    expect(touch(w, e.x + 8, e.z)).toBe(0);
  });

  it('boss olmayan helikopter gövdesi hasar vermez', () => {
    const map: MapDef = { ...mapById('2-1'), length: 5000, spawns: [{ at: 0, enemy: 'helicopter', pattern: 'line', count: 1, x: 0 }], tuning: NEUTRAL };
    const w = new World(map, 'tb2', { god: true });
    for (let i = 0; i < 60 * 3; i++) {
      w.player.x = FIELD.halfW - 1;
      w.step(idle);
    }
    const h = w.enemies.find((x) => x.def.id === 'helicopter')!;
    expect(h).toBeDefined();
    expect(touch(w, h.x, h.z)).toBe(0);
  });

  it('parçalı ama temassız boss (frigate) gövdesi hasar vermez', () => {
    const { w, e } = holdWorld('frigate', {});
    expect(touch(w, e.x, e.z)).toBe(0);
  });

  it('parça temasi: canlı parça hasar verir, ölü parça vermez', () => {
    const def = enemyById('gunship') as EnemyDef;
    const saved = { contact: def.contact, pod: def.parts![1]!.contact };
    try {
      delete def.contact; // gövde temasını kapat: yalnız parça sınanır
      def.parts![1]!.contact = 6;
      const { w, e } = holdWorld('gunship', {});
      const [x, z] = partPos(e, 1);
      expect(touch(w, x, z)).toBeCloseTo(6 * HP_SCALE * w.tuning.damage, 9);
      e.parts![1]!.alive = false;
      expect(touch(w, x, z)).toBe(0);
    } finally {
      if (saved.contact !== undefined) def.contact = saved.contact;
      if (saved.pod === undefined) delete def.parts![1]!.contact;
      else def.parts![1]!.contact = saved.pod;
    }
  });
});

describe('alan hasarı parçaya gider', () => {
  it('bomba: parça dairesine değerse en yakın parça hasar alır (artan hasar çekirdeğe geçmez); güverteye değmezse gövde hasar almaz', () => {
    const { w, e } = holdWorld('destroyer');
    const i = partIdx(e, 'gun_fr');
    const [x, z] = partPos(e, i);
    const hp0 = e.hp;
    const mx = e.parts![i]!.maxHp;
    w.bombs.push({ id: 1, x0: x, y0: 5, z0: z, x, z, t: BOMB_FALL });
    priv(w).updateBombs(1 / 60);
    const dmg = BOMB_DAMAGE * HALI_DAMAGE_MUL;
    expect(e.parts![i]!.hp).toBeCloseTo(mx - dmg, 9);
    expect(e.hp).toBeCloseTo(hp0 - dmg, 9);
    expect(dmg).toBeLessThan(mx);
    // yalnız gun_fr hasar aldı
    expect(e.parts!.filter((p) => p.hp < p.maxHp)).toHaveLength(1);
    // parçalardan çok uzakta patlayan bomba: etkisiz
    const hp1 = e.hp;
    w.bombs.push({ id: 2, x0: 0, y0: 5, z0: e.z + 40, x: 0, z: e.z + 40, t: BOMB_FALL });
    priv(w).updateBombs(1 / 60);
    expect(e.hp).toBe(hp1);
  });

  it('Ses Duvarı şok dalgası: yarıçaptaki en yakın parçaya SES_DUVARI_BOSS_DAMAGE', () => {
    const { w, e } = holdWorld('destroyer');
    const i = partIdx(e, 'gun_fr');
    const [x, z] = partPos(e, i);
    w.player.x = x;
    w.player.z = z;
    const hp0 = e.hp;
    const mx = e.parts![i]!.maxHp;
    priv(w).shockwave();
    expect(e.parts![i]!.hp).toBeCloseTo(mx - SES_DUVARI_BOSS_DAMAGE, 9);
    expect(e.hp).toBeCloseTo(hp0 - SES_DUVARI_BOSS_DAMAGE, 9);
    expect(e.parts!.filter((p) => p.hp < p.maxHp)).toHaveLength(1);
  });

  it('mam_t sıçraması: yarıçaptaki başka bir parçalı boss\'un parçasına işler, gövdeye değil', () => {
    const { w, e } = holdWorld('destroyer');
    const i = partIdx(e, 'gun_fr');
    const [x, z] = partPos(e, i);
    // sıradan bir hedefe isabet eden roket: sıçrama boss parçasına ulaşır (hedef: boss gövdesinin dışında, yanındaki sahte düşman)
    const decoy = { ...e, uid: 9999, def: { ...e.def, parts: undefined, boss: undefined }, parts: undefined, core: undefined, x: x + Math.sign(x - e.x) * 2.5, z, hp: 100, maxHp: 100 } as Enemy;
    w.enemies.push(decoy);
    w.bullets.push({ x: decoy.x, y: e.y, z, vx: 0, vz: 0, dmg: 4, life: 1, kind: 'mam_t' });
    priv(w).collide();
    expect(decoy.hp).toBeLessThan(100);
    expect(e.parts![i]!.hp).toBeCloseTo(e.parts![i]!.maxHp - 4 * ROCKET_SPLASH_DMG, 9);
  });
});

describe('bot ve determinizm', () => {
  it('bossAimX: parça fazında canlı parçanın x\'i, çekirdekte gövde merkezi; botInput ona yönelir', () => {
    const { w, e } = holdWorld('gunship', {}, NEUTRAL, 3);
    const p = w.player;
    // cannon (en öndeki) canlıyken ona hizalanır
    const [cx] = partPos(e, partIdx(e, 'cannon'));
    expect(w.bossAimX(e)).toBeCloseTo(cx, 9);
    p.x = cx + 4;
    expect(botInput(w).axisX).toBeLessThan(0);
    // cannon düşünce yan kapsüllere (oyuncuya yanal en yakın olana)
    const [x, z] = partPos(e, partIdx(e, 'cannon'));
    strike(w, e, x, z, 1000);
    const podXs = ['pod_l', 'pod_r'].map((id) => partPos(e, partIdx(e, id))[0]).sort((a, b) => a - b);
    const [lx, rx] = [podXs[0]!, podXs[1]!];
    p.x = lx - 3;
    expect(w.bossAimX(e)).toBeCloseTo(lx, 9);
    p.x = rx + 3;
    expect(w.bossAimX(e)).toBeCloseTo(rx, 9);
    // tüm parçalar düşünce gövde merkezi
    for (const id of ['pod_l', 'pod_r']) {
      const [px, pz] = partPos(e, partIdx(e, id));
      strike(w, e, px, pz, 1000);
    }
    expect(e.core).toBe(true);
    expect(w.bossAimX(e)).toBe(e.x);
  });

  it('determinizm: aynı harita, aynı bot, aynı sonuç (can, parça, olay akışı)', () => {
    const run = (): string => {
      const w = new World(mapById('1-3'), 'tb2');
      const log: string[] = [];
      for (let i = 0; i < 60 * 400 && !w.finished; i++) {
        w.step(botInput(w));
        w.player.hp = w.player.maxHp;
        for (const ev of w.events) {
          const tag = ev.type === 'partDestroyed' ? ev.part : ev.type === 'bossPhase' ? ev.phase : ev.type === 'kill' ? ev.enemy : undefined;
          if (tag !== undefined) log.push(`${i}:${ev.type}:${tag}`);
        }
      }
      const b = w.enemies.find((e) => e.def.boss);
      return `${log.join(',')}|${b ? `${b.hp.toFixed(6)}:${b.parts!.map((p) => p.hp.toFixed(6)).join('/')}` : 'ölü'}|${w.score}`;
    };
    const a = run();
    expect(a).toContain('partDestroyed');
    expect(run()).toBe(a);
  });
});
