import { describe, expect, it } from 'vitest';
import {
  FIELD,
  FINALE_END_DELAY,
  FINALE_HOLD_MAX,
  MAPS,
  SCROLL_SPEED,
  World,
  coastX,
  enemyById,
  mapById,
  type Enemy,
  type EnemyDef,
  type InputFrame,
  type MapDef,
  type MapTuning,
  type WeaponDef,
  type WorldEvent,
} from '../src';

/** zorluk çarpanları nötr: silah zamanlama/can testleri harita zorluğundan etkilenmez */
const NEUTRAL: MapTuning = { hp: 1, fireInterval: 1, bulletSpeed: 1, easeIn: 1, easeLen: 1 };
const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const DT = 1 / 60;
type FireEv = Extract<WorldEvent, { type: 'enemyFire' }>;

/** bullet açısı: vx = sin(a)*s, vz = cos(a)*s + SCROLL*0.5 */
const angleOf = (b: { vx: number; vz: number }) => Math.atan2(b.vx, b.vz - SCROLL_SPEED * 0.5);
const wrap = (a: number) => {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
};

/** boş harita + tek gemi; gemi her karede ekrana göre sabit noktaya sabitlenir (yalnız silah davranışı ölçülür) */
function arena(weapons: WeaponDef[], over: Partial<Enemy> = {}, relZ = 25) {
  const map: MapDef = { ...mapById('1-1'), length: 5000, spawns: [], tuning: NEUTRAL };
  const w = new World(map, 'tb2', { god: true });
  // hover: sabitlenen gemi için yaw/x/z'yi sim değiştirmez (yalnız silah davranışı ölçülür)
  const def: EnemyDef = { ...enemyById('gunboat'), behavior: 'hover', fire: null, hp: 1e9, weapons };
  const e: Enemy = {
    uid: 900,
    def,
    aim: Math.PI,
    x: -4,
    y: 0,
    z: w.scroll + relZ,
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
    weapons: weapons.map((x) => ({ cd: x.delay ?? 0, burstLeft: 0, burstAngle: 0, salvo: 0 })),
    ...over,
  };
  w.enemies.push(e);
  const pin = () => {
    e.x = -4;
    e.z = w.scroll + relZ;
    e.yaw = over.yaw ?? 0; // sabitlenmiş gemi dönmez: namlu ofseti ham kalır
  };
  const step = (input: InputFrame = idle) => {
    pin();
    w.step(input);
  };
  /** n kare boyunca adımla; olayları (kare no ile) topla */
  const collect = (frames: number, input: InputFrame = idle) => {
    const out: { frame: number; time: number; ev: FireEv; bullets: number }[] = [];
    for (let f = 0; f < frames; f++) {
      const before = w.enemyBullets.length;
      step(input);
      for (const ev of w.events) if (ev.type === 'enemyFire') out.push({ frame: f, time: w.time, ev, bullets: w.enemyBullets.length - before });
    }
    return out;
  };
  /** ilk enemyFire olayına kadar adımla */
  const untilFire = (input: InputFrame = idle, max = 600) => {
    for (let f = 0; f < max; f++) {
      step(input);
      const ev = w.events.find((x): x is FireEv => x.type === 'enemyFire');
      if (ev) return ev;
    }
    throw new Error('ateş yok');
  };
  return { w, e, step, collect, untilFire };
}

const gun = (o: Partial<WeaponDef>): WeaponDef => ({ at: [0, 0], interval: 1, speed: 8, damage: 5, pattern: 'aimed', delay: 0.2, ...o });

describe('gemi sınıfları (veri)', () => {
  const ids = ['patrol_boat', 'gunboat', 'corvette', 'frigate', 'destroyer'];
  const defs = ids.map((id) => enemyById(id));

  it('hp, yarıçap ve puan küçükten büyüğe artar; hepsi denizde ve boat davranışında', () => {
    for (let i = 0; i < defs.length; i++) {
      expect(defs[i]!.layer).toBe('sea');
      expect(defs[i]!.behavior).toBe('boat');
      expect(defs[i]!.weapons?.length ?? 0).toBeGreaterThan(0);
      if (i === 0) continue;
      expect(defs[i]!.hp).toBeGreaterThan(defs[i - 1]!.hp);
      expect(defs[i]!.radius).toBeGreaterThan(defs[i - 1]!.radius);
      expect(defs[i]!.score).toBeGreaterThan(defs[i - 1]!.score);
    }
    expect(enemyById('destroyer').radius).toBeGreaterThan(3.4);
    expect(enemyById('frigate').boss).toBe('mini');
    expect(enemyById('destroyer').boss).toBe('final');
    expect(enemyById('patrol_boat').weave).toBeGreaterThan(0);
  });

  it('silah alanları geçerli', () => {
    for (const d of defs) {
      for (const w of d.weapons!) {
        expect(w.interval).toBeGreaterThan(0);
        expect(w.speed).toBeGreaterThan(0);
        expect(w.damage).toBeGreaterThan(0);
        expect(['aimed', 'fan', 'ring', 'burst']).toContain(w.pattern);
        if (w.pattern === 'ring') expect(w.speed).toBeLessThanOrEqual(5); // halka mermileri yavaş
      }
    }
    expect(enemyById('destroyer').weapons!.some((w) => w.pattern === 'ring' && (w.shots ?? 0) >= 12)).toBe(true);
    expect(enemyById('frigate').weapons!.some((w) => w.pattern === 'ring' && w.enraged === 0.5)).toBe(true);
  });

  // 1-1 PR #2 sürümü (gemi sınıfları 1-2…1-5'e dağılmış): bölüm genelinde bakılır
  it('Bölüm 1 haritalarında devriye grupları, hücumbot, korvet, fırkateyn ve muhrip var; boss harita bitmeden doğar', () => {
    const all = MAPS.flatMap((m) => m.spawns);
    expect(all.filter((s) => s.enemy === 'patrol_boat' && s.count >= 2).length).toBeGreaterThanOrEqual(2);
    for (const id of ['gunboat', 'corvette', 'frigate', 'destroyer']) expect(all.some((s) => s.enemy === id), id).toBe(true);
    for (const m of MAPS) for (const s of m.spawns) if (enemyById(s.enemy).boss) expect(s.at, m.id).toBeLessThan(m.length);
  });
});

describe('silah desenleri', () => {
  it('aimed: oyuncuya tek mermi, enemyFire namlu konumunu ve silah indeksini taşır', () => {
    const { w, untilFire } = arena([gun({ at: [1.5, -3] })]);
    const ev = untilFire();
    expect(w.enemyBullets.length).toBe(1);
    expect(ev.weapon).toBe(0);
    expect(ev.wx - ev.x).toBeCloseTo(1.5, 6);
    expect(ev.wz - ev.z).toBeCloseTo(-3, 6);
    const b = w.enemyBullets[0]!;
    expect(wrap(angleOf(b) - Math.atan2(w.player.x - ev.wx, w.player.z - ev.wz))).toBeCloseTo(0, 5);
    expect(Math.hypot(b.vx, b.vz - SCROLL_SPEED * 0.5)).toBeCloseTo(8, 5);
  });

  it('ilk atış delay kadar sonra gelir', () => {
    const { collect } = arena([gun({ delay: 1 })]);
    const evs = collect(120);
    expect(evs[0]!.time).toBeGreaterThan(1 - 2 * DT);
    expect(evs[0]!.time).toBeLessThan(1 + 2 * DT);
  });

  it('fan: shots mermi, komşu açı spread, orta mermi oyuncuya', () => {
    const { w, untilFire } = arena([gun({ pattern: 'fan', shots: 5, spread: 0.2 })]);
    const ev = untilFire();
    expect(w.enemyBullets.length).toBe(5);
    const angles = w.enemyBullets.map(angleOf);
    for (let k = 1; k < 5; k++) expect(wrap(angles[k]! - angles[k - 1]!)).toBeCloseTo(0.2, 5);
    expect(wrap(angles[2]! - Math.atan2(w.player.x - ev.wx, w.player.z - ev.wz))).toBeCloseTo(0, 5);
  });

  it('ring: shots mermi 360 dereceye eşit dağılır ve her salvoda halka döner', () => {
    const { w, collect } = arena([gun({ pattern: 'ring', shots: 12, interval: 1, speed: 3.6 })]);
    const evs = collect(130);
    expect(evs.length).toBe(2);
    expect(evs[0]!.bullets).toBe(12);
    expect(evs[1]!.bullets).toBe(12);
    const a1 = w.enemyBullets.slice(0, 12).map(angleOf);
    const a2 = w.enemyBullets.slice(12, 24).map(angleOf);
    for (let k = 1; k < 12; k++) expect(wrap(a1[k]! - a1[k - 1]!)).toBeCloseTo((Math.PI * 2) / 12, 5);
    const rot = wrap(a2[0]! - a1[0]!);
    expect(Math.abs(rot)).toBeGreaterThan(0.05);
    for (let k = 1; k < 12; k++) expect(wrap(a2[k]! - a1[k]!)).toBeCloseTo(rot, 5);
  });

  it('burst: seri mermileri burstGap arayla, yön seri başında kilitli; seriler interval arayla', () => {
    // oyuncu seri sırasında kayıyor: yön yine de kilitli kalmalı
    const { w, step } = arena([gun({ pattern: 'burst', burst: 3, burstGap: 0.1, interval: 1, delay: 0.1 })]);
    const shots: { time: number; ang: number }[] = [];
    for (let f = 0; f < 120; f++) {
      const before = w.enemyBullets.length;
      step({ ...idle, axisX: 1 });
      for (let i = before; i < w.enemyBullets.length; i++) shots.push({ time: w.time, ang: angleOf(w.enemyBullets[i]!) });
    }
    expect(shots.length).toBe(6);
    expect(shots[1]!.time - shots[0]!.time).toBeCloseTo(0.1, 1);
    expect(shots[2]!.time - shots[1]!.time).toBeCloseTo(0.1, 1);
    expect(wrap(shots[1]!.ang - shots[0]!.ang)).toBeCloseTo(0, 6);
    expect(wrap(shots[2]!.ang - shots[0]!.ang)).toBeCloseTo(0, 6);
    expect(Math.abs(shots[3]!.time - shots[0]!.time - 1)).toBeLessThan(3 * DT);
  });

  it('enraged: hp oranı eşiğin altına inince interval x0.6', () => {
    const gap = (hp: number) => {
      const { collect } = arena([gun({ interval: 2, enraged: 0.5, delay: 0 })], { hp });
      const evs = collect(60 * 8);
      return evs[2]!.time - evs[1]!.time;
    };
    expect(gap(1e9)).toBeCloseTo(2, 1);
    expect(gap(0.4e9)).toBeCloseTo(1.2, 1);
    expect(gap(0.501e9)).toBeCloseTo(2, 1);
  });

  it('çok noktalı silah: her silah kendi namlu konumundan ve indeksiyle ateş eder', () => {
    const { collect } = arena([
      gun({ at: [0, 5], delay: 0.1, interval: 1 }),
      gun({ at: [-1, -5], delay: 0.1, interval: 1 }),
      gun({ at: [1.1, 2], delay: 0.1, interval: 1 }),
    ]);
    const evs = collect(30);
    expect(evs.map((x) => x.ev.weapon).sort()).toEqual([0, 1, 2]);
    for (const { ev } of evs) {
      const at = [
        [0, 5],
        [-1, -5],
        [1.1, 2],
      ][ev.weapon]!;
      expect(ev.wx - ev.x).toBeCloseTo(at[0]!, 6);
      expect(ev.wz - ev.z).toBeCloseTo(at[1]!, 6);
    }
  });

  it('eski fire alanı da çalışır (wx/wz geminin merkezi, weapon 0)', () => {
    const map: MapDef = { ...mapById('1-1'), length: 5000, spawns: [{ at: 0, enemy: 'helicopter', pattern: 'line', count: 1, x: 0 }], tuning: NEUTRAL };
    const w = new World(map, 'tb2', { god: true });
    let fired: FireEv | undefined;
    for (let i = 0; i < 60 * 10 && !fired; i++) {
      w.step(idle);
      for (const e of w.enemies) e.hp = 1e9;
      fired = w.events.find((ev): ev is FireEv => ev.type === 'enemyFire');
    }
    expect(fired).toBeDefined();
    expect(fired!.weapon).toBe(0);
    expect(fired!.wx).toBeCloseTo(fired!.x, 6);
    expect(fired!.wz).toBeCloseTo(fired!.z, 6);
  });
});

describe('gemi davranışı', () => {
  const mapWith = (enemy: string, length = 400, at = 0, count = 1): MapDef => ({
    ...mapById('1-1'),
    length,
    spawns: [{ at, enemy, pattern: 'sea', count }],
    tuning: NEUTRAL,
  });
  const keepAlive = (w: World) => {
    for (const e of w.enemies) if (e.def.boss) e.hp = e.maxHp;
  };

  // zikzak yavaşladı (yanal hız sınırı: gemi yana kaymaz): bir tam salınım ~12.6 sn sürer, bu yüzden 14 sn izlenir
  it('devriye botu yanlara zikzak yapar', () => {
    const w = new World(mapWith('patrol_boat'), 'tb2', { god: true });
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < 60 * 14; i++) {
      w.step(idle);
      const b = w.enemies[0];
      if (!b) break;
      b.hp = 1e9;
      lo = Math.min(lo, b.x);
      hi = Math.max(hi, b.x);
    }
    expect(hi - lo).toBeGreaterThan(2);
  });

  it('muhrip: ekrana gelince oyuncunun önünde sabit dz ile bekler, bossTarget döner', () => {
    const w = new World(mapWith('destroyer', 5000), 'tb2', { god: true });
    expect(w.bossTarget()).toBeNull();
    const rels: number[] = [];
    let target: ReturnType<World['bossTarget']> = null;
    let xLo = Infinity;
    let xHi = -Infinity;
    for (let i = 0; i < 60 * 30; i++) {
      w.step(idle);
      keepAlive(w);
      const b = w.enemies[0]!;
      if (b.bossState === 'hold') {
        xLo = Math.min(xLo, b.x);
        xHi = Math.max(xHi, b.x);
        rels.push(b.z - w.scroll);
        target = w.bossTarget();
      }
    }
    const xRange = xHi - xLo;
    expect(rels.length).toBeGreaterThan(60 * 15);
    const want = FIELD.maxDz + (enemyById('destroyer').hold ?? 0);
    for (const r of rels) expect(r).toBeCloseTo(want, 6);
    expect(target).not.toBeNull();
    expect(target!.enemy).toBe('destroyer');
    expect(target!.boss).toBe('final');
    expect(target!.maxHp).toBe(enemyById('destroyer').hp);
    expect(target!.hp).toBeLessThanOrEqual(target!.maxHp);
    expect(xRange).toBeGreaterThan(0.3); // yanlara hafif salınır
  });

  it('final boss (haritanın son boss u) ölene dek bekler; güvenlik süresi FINALE_HOLD_MAX dolunca geri çekilip çıkar ve puan vermez', () => {
    const w = new World(mapWith('destroyer', 60), 'tb2', { god: true });
    let holdSteps = 0;
    let sawLeave = false;
    let kills = 0;
    let leaveRelStart = 0;
    let maxRel = 0;
    for (let i = 0; i < 60 * (FINALE_HOLD_MAX + 70) && !w.finished; i++) {
      w.step(idle);
      keepAlive(w);
      for (const ev of w.events) if (ev.type === 'kill') kills++;
      const b = w.enemies[0];
      if (b?.bossState === 'hold') holdSteps++;
      if (b?.bossState === 'leave') {
        if (!sawLeave) leaveRelStart = b.z - w.scroll;
        sawLeave = true;
        maxRel = Math.max(maxRel, b.z - w.scroll);
        expect(w.bossTarget()).toBeNull();
      }
    }
    const holdTime = FINALE_HOLD_MAX;
    expect(holdSteps / 60).toBeGreaterThan(holdTime - 0.5);
    expect(holdSteps / 60).toBeLessThan(holdTime + 0.5);
    expect(sawLeave).toBe(true);
    expect(maxRel).toBeGreaterThan(leaveRelStart + 10);
    expect(kills).toBe(0);
    expect(w.killScore).toBe(0);
    expect(w.enemies.length).toBe(0);
    expect(w.finished).toBe(true);
    expect(w.result?.cleared).toBe(true);
  });

  it('boss yaşarken harita bitmez (harita sonu ve +200 güvenlik sınırı dahil), ölünce biter', () => {
    const w = new World(mapWith('destroyer', 10), 'tb2', { god: true });
    // length + 200 = 210 birim = ~52.5 sn (SCROLL_SPEED 4); boss yaklaşma + 55 sn bekleme bundan uzun sürer
    for (let i = 0; i < 60 * 54; i++) {
      w.step(idle);
      keepAlive(w);
    }
    expect(w.distance).toBeGreaterThan(w.map.length + 200);
    expect(w.finished).toBe(false);
    expect(w.bossTarget()).not.toBeNull();
    w.devKillAll();
    // final boss ölünce patlamalar için FINALE_END_DELAY sn beklenir (Öz kristalleri toplanırsa ya da en çok 3 katı)
    w.step(idle);
    expect(w.finished).toBe(false);
    for (let i = 0; i < 60 * FINALE_END_DELAY * 3 + 5 && !w.finished; i++) w.step(idle);
    expect(w.finished).toBe(true);
    expect(w.kills).toBe(1);
  });

  it('final boss ölünce sahadaki diğer düşmanlar da patlar ve kalan doğuşlar iptal olur: boss son öldürülen düşmandır', () => {
    const map: MapDef = {
      ...mapById('1-1'),
      length: 400,
      spawns: [
        { at: 0, enemy: 'destroyer', pattern: 'sea', count: 1 },
        { at: 2, enemy: 'helicopter', pattern: 'pair', count: 2, x: 0, width: 10 },
        { at: 300, enemy: 'jet', pattern: 'pair', count: 2, x: 0 },
      ],
      tuning: NEUTRAL,
    };
    const w = new World(map, 'tb2', { god: true });
    for (let i = 0; i < 60 * 30 && !w.enemies.some((e) => e.def.id === 'destroyer' && e.bossState === 'hold'); i++) {
      w.step(idle);
      keepAlive(w);
    }
    const boss = w.enemies.find((e) => e.def.id === 'destroyer')!;
    expect(boss.finale).toBe(true);
    expect(w.enemies.filter((e) => e.def.id === 'helicopter' && e.hp > 0).length).toBe(2);
    boss.hp = 0;
    (w as unknown as { kill(e: unknown): void }).kill(boss);
    expect(w.enemies.every((e) => e.hp <= 0)).toBe(true);
    expect(w.kills).toBe(3);
    for (let i = 0; i < 60 * 12 && !w.finished; i++) w.step(idle);
    expect(w.finished).toBe(true);
    expect(w.result!.cleared).toBe(true);
    // jet çifti hiç doğmadı
    expect(w.spawned).toBe(3);
  });

  it('fırkateyn ara boss (finalden önce): yavaşlayıp ~15 sn kalır, sonra normal akışla aşağı kayar', () => {
    const m = mapWith('frigate', 5000);
    const w = new World({ ...m, spawns: [...m.spawns, { at: 4000, enemy: 'destroyer', pattern: 'sea', count: 1 }] }, 'tb2', { god: true });
    let hold = 0;
    let slideStart = -1;
    let relAtSlide = 0;
    let relLater = 0;
    let mini = false;
    for (let i = 0; i < 60 * 50; i++) {
      w.step(idle);
      keepAlive(w);
      const b = w.enemies[0];
      if (!b) break;
      if (b.bossState === 'hold') {
        hold++;
        mini ||= w.bossTarget()?.boss === 'mini';
      }
      if (b.bossState === 'slide') {
        if (slideStart < 0) {
          slideStart = i;
          relAtSlide = b.z - w.scroll;
        }
        if (i === slideStart + 120) relLater = b.z - w.scroll;
      }
    }
    expect(mini).toBe(true);
    expect(hold / 60).toBeGreaterThan(14.5);
    expect(hold / 60).toBeLessThan(15.5);
    expect(slideStart).toBeGreaterThan(0);
    expect(relLater).toBeLessThan(relAtSlide - 5);
  });

  it('yeni gemiler denizde doğar, kıyıya ve ekran dışına girmez (kıyı çizgisinin uç noktalarında da)', () => {
    for (const id of ['patrol_boat', 'gunboat', 'corvette', 'frigate', 'destroyer']) {
      const def = enemyById(id);
      for (const origin of [0, 90, 170, 260, 350, 440, 520, 610, 700]) {
        const w = new World(mapWith(id, 5000, 0, def.boss ? 1 : 3), 'tb2', { god: true, origin });
        for (let i = 0; i < 60 * 25; i++) {
          w.step(idle);
          keepAlive(w);
          for (const e of w.enemies) {
            e.hp = Math.max(e.hp, 1);
            expect(e.x).toBeGreaterThanOrEqual(-FIELD.halfW);
            expect(e.x + e.def.radius).toBeLessThanOrEqual(coastX(e.z) + 0.15);
          }
        }
      }
    }
  });

  it('1-1: ölümsüz oyuncu pasif beklerken de tüm akış (muhrip dahil) biter; deterministik', () => {
    const run = () => {
      const w = new World(mapById('1-1'), 'tb2', { god: true });
      for (let i = 0; i < 60 * 400 && !w.finished; i++) w.step(idle);
      return w;
    };
    const a = run();
    const b = run();
    expect(a.finished).toBe(true);
    expect(a.score).toBe(b.score);
    expect(a.kills).toBe(b.kills);
  });
});
