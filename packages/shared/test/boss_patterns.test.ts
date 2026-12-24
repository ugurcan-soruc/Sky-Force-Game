import { describe, expect, it } from 'vitest';
import { dodge } from './escape.helpers';
import {
  ALT_HIGH,
  BEAM_PLANE_Y,
  ENEMIES,
  FIELD,
  PLAYER_MAX_DZ,
  SCROLL_SPEED,
  World,
  beamHalfWidth,
  botInput,
  enemyById,
  mapById,
  projectToPlane,
  screenEdgeDz,
  screenHalfW,
  type Bullet,
  type Enemy,
  type EnemyDef,
  type Hazard,
  type InputFrame,
  type MapDef,
  type MapTuning,
  type WeaponDef,
  type WorldEvent,
} from '../src';

/** boss kalıpları (P2): sarmal, güdümlü füze, ışın, patlama; kaçış modeli hizası; Öz yağmuru */
const NEUTRAL: MapTuning = { hp: 1, fireInterval: 1, bulletSpeed: 1, easeIn: 1, easeLen: 1 };
const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const DT = 1 / 60;
type Ev<T extends WorldEvent['type']> = Extract<WorldEvent, { type: T }>;
const evs = <T extends WorldEvent['type']>(w: World, t: T): Ev<T>[] => w.events.filter((x): x is Ev<T> => x.type === t);
const angleOf = (b: { vx: number; vz: number }) => Math.atan2(b.vx, b.vz - SCROLL_SPEED * 0.5);
const wrap = (a: number) => {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
};

interface Arena {
  w: World;
  e: Enemy;
  step: (input?: InputFrame) => void;
}

/**
 * boş harita + tek (boss olmayan ya da `boss` ile hold'daki) gemi: ekrana göre sabit noktada pinli; yalnız silah/tehlike davranışı ölçülür.
 * `god` kapalı: hasar sayılır (test hp'yi her adım doldurur). `escape`: kaçış denetimi açık.
 */
function arena(weapons: WeaponDef[], opts: { escape?: boolean; boss?: boolean; god?: boolean; hold?: number } = {}): Arena {
  const map: MapDef = { ...mapById('1-1'), length: 5000, spawns: [], tuning: NEUTRAL };
  const w = new World(map, 'tb2', { god: opts.god ?? false, noEscapeCheck: !opts.escape });
  const def: EnemyDef = { ...enemyById('gunboat'), behavior: 'hover', fire: null, hp: 1e9, weapons, ...(opts.boss ? { boss: 'mini' as const, hold: opts.hold } : {}) };
  const relZ = 25;
  const e: Enemy = {
    uid: 900, def, aim: Math.PI, x: -4, y: 0, z: w.scroll + relZ, hp: 1e9, maxHp: 1e9, t: 0, baseX: -4, phase: 0, vx: 0, vz: 0, hx: 0, hz: -1,
    fireCd: 0, pattern: 'sea', hitFlash: 1, yaw: 0,
    weapons: weapons.map((x) => ({ cd: x.delay ?? 0, burstLeft: 0, burstAngle: 0, salvo: 0 })),
    bossState: opts.boss ? 'hold' : undefined,
  };
  w.enemies.push(e);
  const step = (input: InputFrame = idle): void => {
    e.x = -4;
    e.z = w.scroll + relZ;
    e.yaw = 0;
    w.step(input);
  };
  return { w, e, step };
}

const gun = (o: Partial<WeaponDef>): WeaponDef => ({ at: [0, 0], interval: 1, speed: 4, damage: 5, pattern: 'aimed', delay: 0.2, ...o });

// ---------------------------------------------------------------------------------------------------------------------
describe('kaçış modeli hizası: model ile sim tehlikeyi aynı karelerde açar/kapar', () => {
  /**
   * Oyuncu yerinde. Her adım sonunda (adımlar arası) model "yerinde kalan oyuncu gelecekte isabet alır mı" diye sorulur (tepki süresi
   * çok büyük, pay 0): kapalıysa en az bir kare isabet vardır. Sim isabet kareleri ile birebir: ilk/son etkin karede aynı (kare no World.frame).
   */
  function align(make: (w: World, e: Enemy) => Hazard, expectHit: boolean): void {
    const { w, e, step } = arena([]);
    const p = w.player;
    for (let i = 0; i < 5; i++) step();
    const h = make(w, e);
    w.hazards.push(h);
    const hitFrames: number[] = [];
    const closedAt = new Map<number, boolean>();
    for (let i = 0; i < 160; i++) {
      p.hp = p.maxHp;
      p.invuln = 0;
      step();
      if (p.hp < p.maxHp) hitFrames.push(w.frame);
      closedAt.set(w.frame, !w.escapeOpen([], undefined, 100, 0));
    }
    if (!expectHit) {
      expect(hitFrames).toEqual([]);
      for (const closed of closedAt.values()) expect(closed).toBe(false);
      return;
    }
    expect(hitFrames.length).toBeGreaterThan(0);
    // dokunulmazlık yok (her adım sıfırlanır): isabet kareleri etkin pencerenin tamamı
    expect(hitFrames[0]).toBe(h.onAt);
    expect(hitFrames[hitFrames.length - 1]).toBe(h.offAt);
    const last = hitFrames[hitFrames.length - 1]!;
    for (const [f, closed] of closedAt) {
      // f adımı sonunda model: j = 0 (f'nin kendisi) dahil f'den sonra isabet var mı
      expect(closed, `kare ${f}`).toBe(f <= last);
    }
  }
  const blast = (dx: number): ((w: World, e: Enemy) => Hazard) => (w, e) => {
    const on = w.frame + 20;
    return { kind: 'blast', x: w.player.x + dx, z: w.player.z + SCROLL_SPEED * 20 * DT, r: 2.5, warnAt: w.frame, onAt: on, offAt: on + 7, dmg: 3, enemy: e.uid, weapon: 0 };
  };
  const beam = (dx: number, r = 0.9): ((w: World, e: Enemy) => Hazard) => (w, e) => {
    const on = w.frame + 20;
    return { kind: 'beam', x: w.player.x + dx, r, topRel: w.player.z - w.scroll + 5, warnAt: w.frame, onAt: on, offAt: on + 7, dmg: 3, enemy: e.uid, weapon: 0 };
  };

  it('blast: oyuncu daire içinde -> ilk/son etkin karede model kapalı, sonra açık', () => align(blast(0), true));
  it('blast: daire oyuncudan uzakta -> ne isabet ne kapalı kare', () => align(blast(9), false));
  it('beam: oyuncu şeritte -> ilk/son etkin karede model kapalı, sonra açık', () => align(beam(0), true));
  it('beam: şerit yarı genişliğinin hemen içinde isabet, hemen dışında yok (sim ile aynı sınır)', () => {
    const hw = beamHalfWidth(new World({ ...mapById('1-1'), spawns: [], tuning: NEUTRAL }, 'tb2').stats.hit, 0.9);
    align(beam(hw - 0.02), true);
    align(beam(hw + 0.02), false);
  });
  it('beam: oyuncunun ekrana göre z\'si topRel üstündeyse ışın değmez (model ve sim)', () => {
    align((w, e) => ({ ...(beam(0)(w, e) as Hazard & { kind: 'beam' }), topRel: w.player.z - w.scroll - 1 }), false);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
describe('spiral', () => {
  it('açı salvo*0,31 + k*turn + kol*2π/arms; arms*shots mermi; atışlar burstGap aralığıyla rezerve', () => {
    const arms = 3;
    const shots = 4;
    const turn = 0.4;
    const gapF = Math.round(0.1 / DT);
    const { w, step } = arena([gun({ pattern: 'spiral', arms, shots, turn, burstGap: 0.1, speed: 3.6, interval: 3, delay: 0.1 })]);
    let guard = 0;
    while (w.enemyBullets.length === 0 && guard++ < 600) step();
    const f0 = w.frame;
    expect(w.enemyBullets).toHaveLength(arms);
    expect(w.reservedShots).toHaveLength(arms * (shots - 1));
    expect(w.reservedShots.every((r) => r.weapon === 0)).toBe(true);
    // k. atış (k >= 1) k*gapF kare sonra, kol sırasıyla
    const spiralAngle = (salvo: number, k: number, a: number) => salvo * 0.31 + k * turn + (a * Math.PI * 2) / arms;
    const bullets = [...w.enemyBullets];
    for (let a = 0; a < arms; a++) expect(Math.abs(wrap(angleOf(bullets[a]!) - spiralAngle(0, 0, a)))).toBeLessThan(1e-9);
    for (const r of w.reservedShots) {
      const idx = w.reservedShots.indexOf(r);
      const k = 1 + Math.floor(idx / arms);
      const a = idx % arms;
      expect(r.at - f0, `k=${k}`).toBe(k * gapF);
      expect(Math.abs(wrap(angleOf(r.bullet) - spiralAngle(0, k, a)))).toBeLessThan(1e-9);
    }
    // ikinci salvo: başlangıç açısı RING_ROTATE kadar döner
    let second: Bullet | undefined;
    for (let i = 0; i < 60 * 8 && !second; i++) {
      const before = w.fireStats.salvos;
      w.enemyBullets.length = 0; // ekran tavanı (ENEMY_BULLET_CAP): saha boşalmadan 12'li ikinci salvo sığmaz
      step();
      if (w.fireStats.salvos > before) second = w.enemyBullets[w.enemyBullets.length - arms];
    }
    expect(second).toBeDefined();
    expect(Math.abs(wrap(angleOf(second!) - spiralAngle(1, 0, 0)))).toBeLessThan(1e-9);
    // tüm seri atıldı: toplam arms*shots mermi üretildi
    for (let i = 0; i < 60; i++) step();
    expect(w.fireStats.shots).toBeGreaterThanOrEqual(arms * shots);
  });

  it('kabul edilmeyen salvo (kaçış kapalı) ne mermi ne rezerv bırakır', () => {
    // sıra (6) + salvo (4) ekran tavanına (ENEMY_BULLET_CAP) sığar; erteleyen yalnız kaçış denetimidir
    const { w, step } = arena([gun({ pattern: 'spiral', arms: 2, shots: 2, turn: 0.3, burstGap: 0.1, speed: 3.6, interval: 3, delay: 0.1 })], { escape: true });
    // ekranı baştan başa kapatan, oyuncuya yaklaşan mermi sırası: model zaten kapalı, hiçbir yeni salvo kabul edilemez (sıra 20 karede değmez)
    for (let x = -12; x <= 12; x += 4.8) w.enemyBullets.push({ x, y: 0, z: w.player.z + 6, vx: 0, vz: SCROLL_SPEED - 3, dmg: 1, life: 4 });
    expect(w.escapeOpen()).toBe(false);
    for (let i = 0; i < 20; i++) step();
    expect(w.fireStats.salvos).toBe(0);
    expect(w.fireStats.deferredEscape).toBeGreaterThan(0);
    expect(w.reservedShots).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
describe('homing (güdümlü füze)', () => {
  const homingWeapon = gun({ pattern: 'homing', speed: 5, interval: 20, delay: 0.1, turn: 0.2, steer: 0.5, steers: 3, missileHp: 3 });

  it('füze can ve güdüm taşır; yön yalnız steer karelerinde değişir ve en çok turn kadar, en çok steers kez', () => {
    const { w, step } = arena([homingWeapon]);
    w.player.x = 6;
    let m: Bullet | undefined;
    for (let i = 0; i < 600 && !m; i++) {
      step();
      m = w.enemyBullets.find((b) => b.homing);
    }
    expect(m).toBeDefined();
    expect(m!.hp).toBe(3);
    expect(m!.shot).toBe('missile');
    const everyF = Math.round(0.5 / DT);
    const start = w.frame;
    expect(m!.homing).toMatchObject({ turn: 0.2, everyF, left: 3, next: start + everyF });
    let prev = angleOf(m!);
    const changes: number[] = [];
    for (let f = start + 1; f <= start + everyF * 5 && w.enemyBullets.includes(m!); f++) {
      step();
      const a = angleOf(m!);
      const d = Math.abs(wrap(a - prev));
      if (d > 1e-12) {
        changes.push(f);
        expect(d).toBeLessThanOrEqual(0.2 + 1e-9);
        expect((f - start) % everyF, `steer kare ${f}`).toBe(0);
      }
      prev = a;
    }
    expect(changes.length).toBeGreaterThan(0);
    expect(changes.length).toBeLessThanOrEqual(3);
  });

  /** füze (4, +14) konumunda aşağı bakar; oyuncu x = 0: aday yön oyuncuya döner. Duvar mermileri oyuncuyu dar bir koridora kapatır */
  function missileSetup(escape: boolean, walls: boolean) {
    const a = arena([], { escape });
    const { w } = a;
    const p = w.player;
    p.x = 0;
    const speed = 5;
    const m: Bullet = {
      x: 4, y: 0, z: p.z + 14, vx: 0, vz: -speed + SCROLL_SPEED * 0.5, dmg: 7, life: 4, shot: 'missile', hp: 3,
      homing: { turn: 1, everyF: 1, left: 3, next: w.frame + 2, ang: Math.PI, speed },
    };
    w.enemyBullets.push(m);
    if (walls) {
      const wall = (x: number): Bullet => ({ x, y: 0, z: p.z, vx: 0, vz: SCROLL_SPEED, dmg: 1, life: 4 });
      w.enemyBullets.push(wall(-3), wall(3));
    }
    return { ...a, m };
  }

  it('kaçışı kapatan nişan reddedilir (füze düz devam eder); kaçış açıkken ya da denetimsizken nişan alınır', () => {
    const closed = missileSetup(true, true);
    for (let i = 0; i < 3; i++) closed.step();
    expect(closed.m.homing!.ang).toBe(Math.PI);
    expect(closed.m.vx).toBe(0);
    expect(closed.m.homing!.left).toBeLessThan(3); // hak harcanır

    const open = missileSetup(true, false);
    for (let i = 0; i < 3; i++) open.step();
    expect(open.m.homing!.ang).not.toBe(Math.PI);
    expect(open.m.vx).toBeLessThan(0); // oyuncuya (x = 0) doğru sola

    const unchecked = missileSetup(false, true);
    for (let i = 0; i < 3; i++) unchecked.step();
    expect(unchecked.m.homing!.ang).not.toBe(Math.PI);
  });

  it('oyuncu mermisi füzeyi vurur: can düşer, mermi tüketilir; can bitince missileDown ve füze kalkar', () => {
    const { w, step } = arena([]);
    const p = w.player;
    const m: Bullet = { x: 3, y: 0, z: p.z + 12, vx: 0, vz: 0, dmg: 7, life: 4, shot: 'missile', hp: 2.5 };
    w.enemyBullets.push(m);
    const shoot = (): void => {
      w.bullets.push({ x: m.x, y: m.y, z: m.z, vx: 0, vz: 0, dmg: 1, life: 1 });
      step();
    };
    shoot();
    expect(m.hp).toBeCloseTo(1.5, 9);
    expect(w.bullets.filter((b) => b.dmg === 1 && b.life > 0)).toHaveLength(0);
    expect(evs(w, 'missileDown')).toHaveLength(0);
    shoot();
    shoot();
    expect(evs(w, 'missileDown')).toHaveLength(1);
    expect(evs(w, 'missileDown')[0]).toMatchObject({ x: expect.any(Number), z: expect.any(Number) });
    expect(w.enemyBullets).not.toContain(m);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
describe('beam ve blast', () => {
  const beamW = gun({ pattern: 'beam', speed: 0, damage: 1, interval: 30, delay: 0.1, warn: 1, dur: 1, width: 1.8 });
  const blastW = gun({ pattern: 'blast', speed: 0, damage: 1, interval: 30, delay: 0.1, warn: 1, dur: 0.4, radius: 3 });

  function untilHazard(a: Arena): Hazard {
    for (let i = 0; i < 600; i++) {
      a.step();
      if (a.w.hazards.length > 0) return a.w.hazards[0]!;
    }
    throw new Error('tehlike yok');
  }

  it('beam: uyarıda hasarsız, etkin evrede tam hasar (HIT_INVULN tekrarı keser), x silah namlusunun (oyuncu düzlemine izdüşümlü) x\'ine kilitli (oyuncuya değil), süre sonunda kalkar', () => {
    const a = arena([beamW], { boss: true });
    const { w } = a;
    w.player.x = 5;
    const h = untilHazard(a);
    expect(h.kind).toBe('beam');
    // ışın boss namlusundan çıkar (arena: gemi güvertesi y = 1.2; hover süzülmesi x'i -4 civarında oynatır): oyuncu düzlemine izdüşümlü x; oyuncunun x'i (5) değil
    expect(h.x).toBeCloseTo(projectToPlane(evs(w, 'enemyFire')[0]!.wx, a.e.y + 1.2, 0, BEAM_PLANE_Y, 0)[0], 9); // wx: atış olayındaki namlu x'i
    expect(h.x).not.toBe(5);
    w.player.x = h.x; // şeritte bekle
    expect(h.r).toBeCloseTo(0.9, 9);
    expect(h.onAt - h.warnAt).toBe(60);
    expect(h.offAt - h.onAt + 1).toBe(60);
    const hp0 = w.player.hp;
    const hits: number[] = [];
    for (let g = 0; g < 400 && w.frame < h.offAt + 3; g++) {
      const before = w.player.hp;
      a.step(); // oyuncu yerinde: şeritte
      if (w.player.hp < before) hits.push(w.frame);
    }
    expect(hits[0], 'uyarı bitmeden hasar yok; etkin ilk karede isabet').toBe(h.onAt);
    expect(w.player.hp).toBeLessThan(hp0);
    expect(hits.every((f) => f >= h.onAt && f <= h.offAt)).toBe(true);
    // 1 sn dokunulmazlık: etkin 1 sn içinde tek isabet
    expect(hits).toHaveLength(1);
    expect(w.hazards).toHaveLength(0);
  });

  it('beam: boss başına tek ışın (uyarı/etkin sürerken ikincisi başlamaz); bekleme (hold) dışında atılmaz', () => {
    const a = arena([{ ...beamW, interval: 0.5 }], { boss: true });
    for (let i = 0; i < 60 * 4; i++) {
      a.step();
      expect(a.w.hazards.filter((h) => h.kind === 'beam').length).toBeLessThanOrEqual(1);
    }
    // hold: 0 -> bekleme çizgisi pinli konumun (25) altında: boss yaklaşma evresinde kalır
    const b = arena([beamW], { boss: true, hold: 0 });
    b.e.bossState = 'approach';
    for (let i = 0; i < 60 * 3; i++) b.step();
    expect(b.w.hazards).toHaveLength(0);
  });

  it('blast: uyarıda hasarsız, hedef = oyuncunun uyarı sonu konumu (z öne kaydırılır), etkin evrede hasar; boss başına en çok 4', () => {
    const a = arena([{ ...blastW, interval: 0.3, dur: 2 }], { boss: true });
    const { w } = a;
    w.player.x = -2;
    const h = untilHazard(a);
    expect(h.kind).toBe('blast');
    expect(h.x).toBe(-2);
    if (h.kind === 'blast') {
      // oyuncunun z'si uyarı süresince kaydırmayla ilerler: hedef şimdiki z + kaydırma x uyarı
      expect(h.z - w.player.z).toBeCloseTo(w.scrollSpeed * 1, 6);
    }
    expect(h.r).toBe(3);
    let maxBlast = 0;
    for (let i = 0; i < 60 * 3; i++) {
      a.step();
      maxBlast = Math.max(maxBlast, w.hazards.filter((x) => x.kind === 'blast').length);
    }
    expect(maxBlast).toBe(4);
  });

  it('blast: oyuncu patlama yarıçapı dışındaysa hasar almaz; içindeyken etkin ilk karede alır', () => {
    for (const inside of [true, false]) {
      const a = arena([blastW], { boss: true });
      const { w } = a;
      w.player.x = 0;
      const h = untilHazard(a);
      // oyuncu hedeften uzağa taşınır ya da yerinde bırakılır
      const hx = h.x;
      let hit = -1;
      for (let g = 0; g < 400 && w.frame <= h.offAt + 2; g++) {
        w.player.x = inside ? hx : hx + 9;
        w.player.hp = w.player.maxHp;
        w.player.invuln = 0;
        a.step();
        if (w.player.hp < w.player.maxHp && hit < 0) hit = w.frame;
      }
      if (inside) expect(hit).toBe(h.onAt);
      else expect(hit).toBe(-1);
    }
  });

  it('kaçışı kapatan beam/blast uyarısı kabul edilmez (ertelenir), yol açılınca kabul edilir', () => {
    for (const weapon of [beamW, blastW]) {
      const a = arena([weapon], { boss: true, escape: true });
      const { w } = a;
      // ışın boss namlusunun x'inde (arena: -4, izdüşümlü), patlama oyuncunun x'inde kurulur: oyuncu tehdit altındaki x'te
      const px = weapon.pattern === 'beam' ? projectToPlane(-4, 1.2, 0, BEAM_PLANE_Y, 0)[0] : 0;
      w.player.x = px;
      // boss bekleme evresinde kaydırma durur (hava boss'u dahil): kaydırma durmuş başlar; duvar dünyada sabit = oyuncunun ekrandaki konumunda sabit
      w.scrollSpeed = 0;
      const wall = (x: number): Bullet => ({ x, y: 0, z: w.player.z, vx: 0, vz: 0, dmg: 1, life: 4 });
      w.enemyBullets.push(wall(px - 3), wall(px + 3));
      for (let i = 0; i < 30; i++) a.step();
      expect(w.hazards, weapon.pattern).toHaveLength(0);
      expect(w.fireStats.deferredEscape, weapon.pattern).toBeGreaterThan(0);
      w.enemyBullets = [];
      for (let i = 0; i < 60; i++) a.step();
      expect(w.hazards.length, weapon.pattern).toBeGreaterThan(0);
    }
  });

  it('sahibi ölünce tehlike kalkar', () => {
    const a = arena([beamW], { boss: true });
    untilHazard(a);
    a.e.hp = 0;
    a.step();
    expect(a.w.hazards).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
/** boss tek başına: kara boss'u için geniş kara şeridi (2-1 zemini), diğerleri için açık deniz/hava (1-3 zemini) */
function bossMap(id: string, length = 10): MapDef {
  const ground = enemyById(id).behavior === 'ground';
  const m = mapById(ground ? '2-1' : '1-3');
  const theme = ground ? { ...m.theme, coast: { offset: -16, amp: 0.3, freq: 1, phase: 0 } } : m.theme;
  return { ...m, theme, terrain: ground ? undefined : m.terrain, length, spawns: [{ at: 0, enemy: id, pattern: 'line', count: 1, x: 0 }], tuning: NEUTRAL };
}

/** boss bekleme evresine gelene dek koşar (oyuncu kaçan bot; hasar sayılmaz) */
function holdWorld(id: string, opts: { god?: boolean; length?: number } = {}): { w: World; e: Enemy } {
  const w = new World(bossMap(id, opts.length), 'tb2', { god: opts.god ?? false });
  for (let i = 0; i < 60 * 90; i++) {
    w.player.hp = w.player.maxHp;
    w.player.invuln = 0;
    w.step(dodge(w, 0));
    const e = w.enemies.find((x) => x.def.id === id);
    if (e?.bossState === 'hold') return { w, e };
  }
  throw new Error(`${id}: hold evresine gelmedi`);
}

/** çekirdek fazı: tüm parçalar yok (silahları susar), çekirdek silahları açılır */
function toCore(e: Enemy): void {
  for (const s of e.parts!) {
    s.hp = 0;
    s.alive = false;
  }
  e.core = true;
}

/** boss'u ölümsüz tutar: parça fazında parçalar canlandırılır, çekirdek fazında yok kalır */
function keepAlive(e: Enemy, core: boolean): void {
  e.hp = e.maxHp;
  if (core) return toCore(e);
  for (const s of e.parts!) {
    s.hp = s.maxHp;
    s.alive = true;
  }
  e.core = false;
}

describe('gerçek boss: ışın süresince süzülme donar', () => {
  it('bomber_heavy çekirdek ışını: uyarı başından etkin sonuna x değişmez; sonra süzülme sürer', () => {
    const { w, e } = holdWorld('bomber_heavy', { god: true });
    toCore(e);
    const beamIdx = e.def.weapons!.findIndex((x) => x.pattern === 'beam');
    let h: Hazard | undefined;
    for (let i = 0; i < 60 * 40 && !h; i++) {
      keepAlive(e, true);
      w.step(dodge(w, 0));
      h = w.hazards.find((x) => x.kind === 'beam' && x.weapon === beamIdx);
    }
    expect(h, 'çekirdek ışını başladı').toBeDefined();
    const x0 = e.x;
    for (let g = 0; g < 600 && w.frame <= h!.offAt; g++) {
      keepAlive(e, true);
      w.step(dodge(w, 0));
      if (w.frame <= h!.offAt) expect(e.x, `kare ${w.frame}`).toBeCloseTo(x0, 9);
    }
    expect(e.weaveFrozen ?? 0).toBeGreaterThan(0.5);
    for (let i = 0; i < 60; i++) {
      keepAlive(e, true);
      w.step(dodge(w, 0));
    }
    expect(Math.abs(e.x - x0)).toBeGreaterThan(1e-3);
  });
});

describe('dodge botu: kalıplı bossa 30 sn isabet 0', () => {
  /** [boss, çekirdek fazı, beklenen tehlike türü ya da füze] */
  const CASES: ReadonlyArray<readonly [string, boolean, 'beam' | 'blast' | 'homing' | 'spiral']> = [
    ['bomber_heavy', true, 'beam'],
    ['siege_tank', true, 'beam'],
    ['bomber', false, 'blast'],
    ['destroyer', false, 'blast'],
    ['bomber_heavy', false, 'blast'],
    ['destroyer', false, 'homing'],
    ['sub_boss', false, 'homing'],
    ['gunship', true, 'spiral'],
    ['frigate', true, 'spiral'],
  ];
  for (const [id, core, kind] of CASES) {
    it(`${id}${core ? ' (çekirdek)' : ''}: ${kind}`, () => {
      const { w, e } = holdWorld(id);
      const p = w.player;
      const def = e.def;
      const idxs = def.weapons!.flatMap((x, i) => (x.pattern === kind ? [i] : []));
      expect(idxs.length, 'kalıp tanımlı').toBeGreaterThan(0);
      let fired = 0;
      let hits = 0;
      let closed = 0;
      for (let f = 0; f < 60 * 30; f++) { // ekran tavanında büyük salvo sahanın boşalmasını bekler: pencere 20 -> 30 sn
        keepAlive(e, core);
        p.hp = p.maxHp;
        p.invuln = 0;
        const b = botInput(w);
        w.step(dodge(w, p.x + b.axisX * 4));
        if (p.hp < p.maxHp) hits++;
        for (const ev of w.events) if (ev.type === 'enemyFire' && idxs.includes(ev.weapon)) fired++;
        if (f % 3 === 0 && !w.escapeOpen([], undefined, 0, 0)) closed++;
      }
      expect(fired, `${kind} en az bir kez atıldı`).toBeGreaterThan(0);
      expect(hits).toBe(0);
      expect(closed).toBe(0);
    });
  }
});

// ---------------------------------------------------------------------------------------------------------------------
describe('veri: kalıp dağılımı ve sınırlar', () => {
  const BOSSES = ENEMIES.filter((d) => d.boss);
  /** temel (1. evre, parçadan bağımsız) silah takımı: evre/parça kapılı kalıplar boss_phases.test.ts'te sınanır */
  const isBase = (w: WeaponDef): boolean => w.from === undefined && w.down === undefined;
  const has = (id: string, pattern: string, core?: boolean): boolean =>
    enemyById(id).weapons!.some((w) => isBase(w) && w.pattern === pattern && (core === undefined || (w.phase === 'core') === core));

  it('dağılım: spiral, homing, blast, beam (çekirdek/temel silah dağılımı)', () => {
    const where = (pattern: string) => BOSSES.filter((d) => has(d.id, pattern)).map((d) => d.id).sort();
    expect(where('spiral')).toEqual(['frigate', 'gunship', 'heavy_lifter', 'tunnel_borer', 'water_bomber']);
    expect(where('homing')).toEqual(['ace_fighter', 'bomber_heavy', 'cable_station', 'destroyer', 'sub_boss']);
    expect(where('blast')).toEqual(['ace_fighter', 'bomber', 'bomber_heavy', 'destroyer']);
    expect(where('beam')).toEqual(['bomber_heavy', 'cable_station', 'dam_keeper', 'feller', 'harvester', 'howitzer_base', 'siege_tank', 'substation', 'tunnel_borer', 'walker_fortress']);
    for (const id of ['frigate', 'gunship', 'heavy_lifter', 'water_bomber']) expect(has(id, 'spiral', true), id).toBe(true);
    for (const id of ['siege_tank', 'bomber_heavy', 'harvester', 'howitzer_base', 'substation', 'walker_fortress', 'tunnel_borer', 'feller', 'cable_station', 'dam_keeper']) expect(has(id, 'beam', true), id).toBe(true);
  });

  it('yeni silahlar dizinin sonunda: mevcut silah indeksleri değişmedi (spiral/beam/blast, sub_boss homing; evre/parça kapılı kalıplar en sonda)', () => {
    const newest = new Set(['spiral', 'beam', 'blast']);
    const isNew = (w: WeaponDef): boolean => newest.has(w.pattern) || !isBase(w);
    for (const d of BOSSES) {
      const ws = d.weapons!;
      const firstNew = ws.findIndex((w) => isNew(w));
      if (firstNew >= 0) for (let i = firstNew; i < ws.length; i++) expect(isNew(ws[i]!), `${d.id} w${i}`).toBe(true);
    }
    const sub = enemyById('sub_boss').weapons!.filter(isBase);
    expect(sub[sub.length - 1]!.pattern).toBe('homing');
    // launcher/pod fan silahları yerinde homing oldu
    expect(enemyById('destroyer').weapons![4]).toMatchObject({ part: 'launcher_r', pattern: 'homing' });
    expect(enemyById('destroyer').weapons![5]).toMatchObject({ part: 'launcher_l', pattern: 'homing' });
    expect(enemyById('bomber_heavy').weapons![4]).toMatchObject({ part: 'pod_l', pattern: 'homing' });
    expect(enemyById('bomber_heavy').weapons![5]).toMatchObject({ part: 'pod_r', pattern: 'homing' });
  });

  it('sınırlar: spiral arms*shots <= 16, turn >= 0,15, hız <= 5; beam/blast uyarı >= 0,9 sn, boss başına <= 1 ışın ve <= 4 blast; çekirdek silahı parçasız', () => {
    for (const d of BOSSES) {
      let beams = 0;
      let blasts = 0;
      for (const w of d.weapons!) {
        if (w.pattern === 'spiral') {
          // temel sarmal <= 16 mermi; evre kapılı (boss'un geç evresi) sarmal <= 24
          expect((w.arms ?? 2) * (w.shots ?? 6), d.id).toBeLessThanOrEqual(isBase(w) ? 16 : 24);
          expect(w.turn ?? 0.4, d.id).toBeGreaterThanOrEqual(0.15);
          expect(w.speed, d.id).toBeLessThanOrEqual(5);
        }
        if (w.pattern === 'beam' || w.pattern === 'blast' || w.pattern === 'mine') {
          expect(w.warn ?? (w.pattern === 'mine' ? 1.3 : 1), d.id).toBeGreaterThanOrEqual(0.9);
          expect(w.speed, d.id).toBe(0);
          if (w.pattern === 'beam') beams++;
          else if (w.pattern === 'blast') blasts++;
        }
        if (w.pattern === 'homing') {
          expect(w.missileHp ?? 3, d.id).toBeGreaterThan(0);
          expect(w.steers ?? 3, d.id).toBeGreaterThan(0);
        }
        if (w.phase === 'core') expect(w.part, d.id).toBeUndefined();
      }
      expect(beams, d.id).toBeLessThanOrEqual(1);
      expect(blasts, d.id).toBeLessThanOrEqual(4);
    }
  });
});

// ---------------------------------------------------------------------------------------------------------------------
describe('boss ölümünde Öz yağmuru', () => {
  const kill = (id: string): { w: World; e: Enemy; before: number } => {
    const { w, e } = holdWorld(id, { god: true, length: 5000 });
    w.events = [];
    const before = w.crystals.length;
    w.devKillAll();
    return { w, e, before };
  };

  it('normal saçılmaya ek 20-30 kristal; toplam değer boss Özünün %50\'si; ozRain olayı; kristaller ekranın üst yarısında ve ulaşılabilir', () => {
    const { w, e, before } = kill('frigate');
    const rain = evs(w, 'ozRain');
    expect(rain).toHaveLength(1);
    const r = rain[0]!;
    expect(r.count).toBeGreaterThanOrEqual(20);
    expect(r.count).toBeLessThanOrEqual(30);
    const total = Math.round(e.def.score * w.ozRate * 0.5);
    expect(r.value).toBe(total);
    const fresh = w.crystals.slice(before);
    // son r.count kristal yağmurdur (normal saçılma <= 5, önce eklenir)
    const rainCrystals = fresh.slice(fresh.length - r.count);
    expect(rainCrystals).toHaveLength(r.count);
    expect(rainCrystals.reduce((s, c) => s + c.value, 0)).toBe(total);
    expect(fresh.length - r.count).toBeLessThanOrEqual(5);
    const zMid = screenEdgeDz(0, ALT_HIGH);
    for (const c of rainCrystals) {
      const dz = c.z - w.scroll;
      expect(dz).toBeGreaterThanOrEqual(zMid - 1e-9);
      expect(dz).toBeLessThanOrEqual(PLAYER_MAX_DZ + 1e-9);
      expect(Math.abs(c.x)).toBeLessThanOrEqual(screenHalfW(dz, ALT_HIGH) + 1e-9);
      expect(c.value).toBeGreaterThan(0);
    }
    // olay konumu boss'un
    expect(r).toMatchObject({ x: e.x, z: e.z });
  });

  it('boss olmayan düşman ölünce yağmur yok', () => {
    const w = new World({ ...mapById('1-1'), spawns: [], length: 5000, tuning: NEUTRAL }, 'tb2', { god: true });
    const def = enemyById('gunboat');
    const e: Enemy = { uid: 7, def, aim: 0, x: 0, y: 0, z: w.scroll + 20, hp: 1, maxHp: 1, t: 0, baseX: 0, phase: 0, vx: 0, vz: 0, hx: 0, hz: -1, fireCd: 0, pattern: 'sea', hitFlash: 1 };
    w.enemies.push(e);
    w.devKillAll();
    expect(evs(w, 'ozRain')).toHaveLength(0);
  });

  it('toplanabilir: Öz ya toplanır ya kaçar (ozMissed); toplam kristal değeri korunur', () => {
    const { w } = kill('frigate');
    // harita BOSS_CLEAR_DELAY sonra biter ve kristalleri toplar: kaçma yolunu sınamak için bitişi erteleyen uzak bir doğum eklenir
    w.map.spawns.push({ ...w.map.spawns[0]!, at: 1e6 });
    // otomatik çekilme ayrı testte: burada kaçma yolu sınanır
    for (const c of w.crystals) delete c.pullAt;
    const all = w.crystals.reduce((s, c) => s + c.value, 0);
    expect(all).toBeGreaterThan(0);
    // oyuncu bir yağmur kristalinin üstüne gider: toplanır
    const target = w.crystals[w.crystals.length - 1]!;
    const v = target.value;
    w.player.x = target.x;
    w.player.z = target.z;
    w.step(idle);
    expect(w.ozCollected).toBeGreaterThanOrEqual(v);
    // geri kalan: oyuncu kenara çekilir, kristaller ekranın altından çıkar
    for (let i = 0; i < 60 * 40; i++) {
      w.player.x = FIELD.halfW - 1;
      w.player.z = w.scroll + 0;
      w.step(idle);
    }
    expect(w.crystals.length).toBe(0);
    expect(w.ozCollected + w.ozMissed).toBe(all);
    expect(w.ozMissed).toBeGreaterThan(0);
  });

  it('bitiş vakumu: son boss ölüp harita temizlenince ekrandaki yağmur toplanmış sayılır', () => {
    // harita boyu sıfır: boss ölünce checkEnd aynı ya da sonraki adımda bitirir
    const { w } = holdWorld('frigate', { god: true, length: 1 });
    w.devKillAll();
    const all = w.crystals.reduce((s, c) => s + c.value, 0);
    expect(all).toBeGreaterThan(0);
    const before = w.ozCollected;
    // ekrandaki yağmur toplanana/ekrandan çıkana dek harita bitmez (checkEnd crystals beklemesi): bitene dek koş
    for (let i = 0; i < 60 * 60 && !w.finished; i++) w.step(idle);
    expect(w.finished).toBe(true);
    expect(w.result!.cleared).toBe(true);
    expect(w.crystals).toHaveLength(0);
    expect(w.result!.oz).toBeGreaterThanOrEqual(before + all - w.ozMissed);
  });

  it('boss kristalleri (saçılma + yağmur) kısa gecikmeden sonra kendiliğinden uçup toplanır; kaçan yok', () => {
    const { w } = kill('frigate');
    // harita bitişi (bitiş vakumu) toplamayı gizlemesin: uzak doğum ekle
    w.map.spawns.push({ ...w.map.spawns[0]!, at: 1e6 });
    const all = w.crystals.reduce((s, c) => s + c.value, 0);
    expect(all).toBeGreaterThan(0);
    expect(w.crystals.every((c) => c.pullAt !== undefined)).toBe(true);
    const missed0 = w.ozMissed;
    const c0 = w.ozCollected;
    for (let i = 0; i < 60 * 15 && w.crystals.length > 0; i++) {
      w.player.x = 0; // oyuncu hareketsiz
      w.step(idle);
    }
    expect(w.crystals).toHaveLength(0);
    expect(w.ozMissed).toBe(missed0);
    expect(w.ozCollected - c0).toBe(all);
  });

  it('boss olmayan düşmanın kristalleri otomatik çekilmez', () => {
    const w = new World({ ...mapById('1-1'), spawns: [], length: 5000, tuning: NEUTRAL }, 'tb3', { god: true });
    const def = enemyById('gunboat');
    const e: Enemy = { uid: 7, def, aim: 0, x: 0, y: 0, z: w.scroll + 20, hp: 1, maxHp: 1, t: 0, baseX: 0, phase: 0, vx: 0, vz: 0, hx: 0, hz: -1, fireCd: 0, pattern: 'sea', hitFlash: 1 };
    w.enemies.push(e);
    w.devKillAll();
    for (const c of w.crystals) expect(c.pullAt).toBeUndefined();
  });

  it('determinizm: aynı harita ve bot, aynı yağmur (konum, değer, olay)', () => {
    const a = kill('destroyer');
    const b = kill('destroyer');
    expect(a.w.crystals.map((c) => [c.x, c.z, c.value])).toEqual(b.w.crystals.map((c) => [c.x, c.z, c.value]));
    expect(evs(a.w, 'ozRain')).toEqual(evs(b.w, 'ozRain'));
  });
});
