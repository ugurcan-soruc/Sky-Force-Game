import { describe, expect, it } from 'vitest';
import {
  FIELD,
  SEA_DECOR_REACH,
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

const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const NEUTRAL: MapTuning = { hp: 1, fireInterval: 1, bulletSpeed: 1, easeIn: 1, easeLen: 1 };
const SHIPS = ['patrol_boat', 'gunboat', 'corvette', 'frigate', 'destroyer'];
const TAN = Math.tan(0.45);

const halfLen = (d: EnemyDef) => d.radius * 0.9;
const halfWid = (d: EnemyDef) => d.radius * 0.24;
/** gövde boyunca (9 örnek) en yakın kıyı */
const hullCoast = (z: number, d: EnemyDef) => {
  let c = Infinity;
  for (let k = 0; k <= 8; k++) c = Math.min(c, coastX(z - halfLen(d) + (halfLen(d) * 2 * k) / 8));
  return c;
};

/** her `gap` birimde bir grup gemi; her çağrıda gemiler ölümsüz tutulur */
function fleet(id: string, origin: number, gap = 40, groups = 6): World {
  const def = enemyById(id);
  const map: MapDef = {
    ...mapById('1-1'),
    length: 5000,
    tuning: NEUTRAL,
    spawns: Array.from({ length: groups }, (_, k) => ({ at: k * gap, enemy: id, pattern: 'sea' as const, count: def.boss ? 1 : 3 })),
  };
  return new World(map, 'tb2', { god: true, origin });
}
const immortal = (w: World) => {
  for (const e of w.enemies) if (e.def.behavior === 'boat') e.hp = e.maxHp;
};
const boats = (w: World) => w.enemies.filter((e) => e.def.behavior === 'boat' && e.hp > 0);

describe('gemi şeridi ve seyri', () => {
  it('canlı gemi sabit dekor şeridine girmez, alt sınırın dışına çıkmaz (her sınıf, farklı origin)', () => {
    let checked = 0;
    for (const id of SHIPS) {
      const def = enemyById(id);
      for (const origin of [0, 137, 1000, 2500]) {
        const w = fleet(id, origin);
        for (let i = 0; i < 60 * 70; i++) {
          w.step(idle);
          immortal(w);
          for (const e of boats(w)) {
            expect(e.x).toBeGreaterThanOrEqual(-FIELD.halfW + 0.5 - 1e-9);
            const limit = hullCoast(e.z, def) - SEA_DECOR_REACH;
            // alt sınıra dayanan dar deniz hariç
            if (e.x > -FIELD.halfW + 0.5 + 1e-6) {
              expect(e.x + halfWid(def)).toBeLessThanOrEqual(limit + 1e-9);
              checked++;
            }
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(10000);
    // final boss artık ölene dek ekranda kalıyor (bekleyen gemi ve mermi daha çok): 4 sınıf x 4 origin x 70 sn ağır
  }, 30_000);

  it('1-1 pasif god koşusunda hiçbir karede iki canlı gemi gövdesi örtüşmez', () => {
    const w = new World(mapById('1-1'), 'tb2', { god: true });
    let maxLive = 0;
    for (let i = 0; i < 60 * 300 && !w.finished; i++) {
      w.step(idle);
      immortal(w);
      const b = boats(w);
      maxLive = Math.max(maxLive, b.length);
      for (let a = 0; a < b.length; a++) {
        for (let c = a + 1; c < b.length; c++) {
          const A = b[a]!;
          const B = b[c]!;
          const dz = Math.abs(A.z - B.z);
          const dx = Math.abs(A.x - B.x);
          const over = dz < halfLen(A.def) + halfLen(B.def) && dx < halfWid(A.def) + halfWid(B.def);
          if (over) throw new Error(`örtüşme: ${A.def.id}/${B.def.id} t=${w.time.toFixed(1)} dz=${dz.toFixed(2)} dx=${dx.toFixed(2)}`);
        }
      }
    }
    expect(maxLive).toBeGreaterThanOrEqual(2); // test gerçekten çok gemili kareler gördü
    expect(w.finished).toBe(true);
  });

  it('yanal hız ileri hızla sınırlı, pruva (yaw) yanal hızın yönüne bakar', () => {
    let seen = 0;
    for (const id of SHIPS) {
      for (const origin of [0, 1000]) {
        const w = fleet(id, origin, 40, 3);
        // yanal hız işareti en son ne zaman değişti (yaw yumuşak izlediği için kararlı aralıkta denetlenir)
        const sign = new Map<number, { s: number; since: number }>();
        for (let i = 0; i < 60 * 40; i++) {
          w.step(idle);
          immortal(w);
          const b = boats(w);
          for (const e of b) {
            if (e.t < 1 / 60 + 1e-9) continue; // doğuş karesi
            const st = sign.get(e.uid);
            const sg = Math.sign(e.vx);
            if (!st || st.s !== sg) sign.set(e.uid, { s: sg, since: w.time });
            const stable = st !== undefined && st.s === sg && w.time - st.since > 0.8;
            const lim = Math.max(1, e.vz) * TAN;
            // tek gruptaki gemiler ayrışma kaymasıyla (en çok 1.2 birim/sn) sınırı biraz aşabilir
            expect(Math.abs(e.vx)).toBeLessThanOrEqual(lim + 1.2 + 1e-6);
            if (b.length === 1) expect(Math.abs(e.vx)).toBeLessThanOrEqual(lim + 1e-6);
            expect(Math.abs(e.yaw ?? 0)).toBeLessThanOrEqual(0.5 + 1e-9);
            if (stable && Math.abs(e.vx) > 0.35) {
              expect(Math.sign(e.yaw!)).toBe(Math.sign(e.vx));
              seen++;
            }
          }
        }
      }
    }
    expect(seen).toBeGreaterThan(200);
  });

  it('tek gemi: yanal hız sınırı katı (ayrışma yok)', () => {
    for (const id of SHIPS) {
      const def = enemyById(id);
      const map: MapDef = { ...mapById('1-1'), length: 5000, tuning: NEUTRAL, spawns: [{ at: 0, enemy: id, pattern: 'sea', count: 1 }] };
      const w = new World(map, 'tb2', { god: true, origin: 333 });
      for (let i = 0; i < 60 * 40; i++) {
        w.step(idle);
        immortal(w);
        for (const e of boats(w)) expect(Math.abs(e.vx)).toBeLessThanOrEqual(Math.max(1, e.vz) * TAN + 1e-6);
      }
      expect(def.radius).toBeGreaterThan(0);
    }
  });

  it('aynı doğuş grubunda gemiler arası z boşluğu en az kendi boyu + 2', () => {
    const def = enemyById('patrol_boat');
    const map: MapDef = { ...mapById('1-1'), length: 5000, tuning: NEUTRAL, spawns: [{ at: 0, enemy: 'patrol_boat', pattern: 'sea', count: 3 }] };
    const w = new World(map, 'tb2', { god: true });
    w.step(idle);
    expect(w.enemies.length).toBe(3);
    const zs = w.enemies.map((e) => e.z).sort((a, b) => a - b);
    for (let i = 1; i < zs.length; i++) expect(zs[i]! - zs[i - 1]!).toBeGreaterThanOrEqual(def.radius * 1.8 + 2 - 1e-9);
  });

  it('ayrışma: üst üste doğan iki gemiden küçük olan öbüründen uzağa kayar (dx ~ 0 ise açık denize)', () => {
    const { w, a, b } = pair(enemyById('corvette'), enemyById('patrol_boat'), -6, -6);
    const x0 = a.x;
    for (let i = 0; i < 60 * 3; i++) {
      w.step(idle);
      a.hp = b.hp = 1e9;
    }
    const need = halfWid(a.def) + halfWid(b.def);
    expect(Math.abs(a.x - b.x)).toBeGreaterThan(need);
    expect(Math.abs(b.x + 6)).toBeGreaterThan(Math.abs(a.x - x0) + 0.5); // küçük olan daha çok kaydı
  });

  it('ayrışma: boss yalnız başka boss a yol verir (boss olmayan daha büyük yarıçaplı da olsa)', () => {
    const boss: EnemyDef = { ...enemyById('corvette'), boss: 'mini' };
    const civil: EnemyDef = { ...enemyById('frigate'), boss: undefined };
    const { w, a, b } = pair(boss, civil, -6, -6);
    a.bossState = 'slide';
    const xa = a.x;
    const xb = b.x;
    for (let i = 0; i < 60 * 3; i++) {
      w.step(idle);
      a.hp = b.hp = 1e9;
    }
    expect(Math.abs(b.x - xb)).toBeGreaterThan(Math.abs(a.x - xa) + 0.5);
    expect(Math.abs(a.x - b.x)).toBeGreaterThan(halfWid(boss) + halfWid(civil));
  });
});

/** boş haritada iki elle yerleştirilmiş gemi (aynı z) */
function pair(da: EnemyDef, db: EnemyDef, xa: number, xb: number) {
  const map: MapDef = { ...mapById('1-1'), length: 5000, tuning: NEUTRAL, spawns: [] };
  const w = new World(map, 'tb2', { god: true });
  const mk = (def: EnemyDef, uid: number, x: number): Enemy => ({
    uid,
    def,
    aim: Math.PI,
    x,
    y: 0,
    z: w.scroll + 40,
    hp: 1e9,
    maxHp: 1e9,
    t: 0,
    baseX: x,
    phase: 0,
    vx: 0,
    vz: 0,
    hx: 0,
    hz: -1,
    fireCd: 0,
    pattern: 'sea',
    hitFlash: 1,
    yaw: 0,
  });
  const a = mk(da, 1, xa);
  const b = mk(db, 2, xb);
  w.enemies.push(a, b);
  return { w, a, b };
}

describe('namlu yaw ile döner', () => {
  const gun = (o: Partial<WeaponDef>): WeaponDef => ({ at: [0, 0], interval: 1, speed: 8, damage: 5, pattern: 'aimed', delay: 0.1, ...o });
  type FireEv = Extract<WorldEvent, { type: 'enemyFire' }>;

  /** sabitlenmiş (hover tanımlı) gemi: sim yaw/x/z'yi değiştirmez */
  function fire(yaw: number | undefined, at: [number, number]): FireEv {
    const map: MapDef = { ...mapById('1-1'), length: 5000, spawns: [], tuning: NEUTRAL };
    const w = new World(map, 'tb2', { god: true });
    const weapons = [gun({ at })];
    const def: EnemyDef = { ...enemyById('gunboat'), behavior: 'hover', fire: null, hp: 1e9, weapons };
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
      weapons: [{ cd: 0.1, burstLeft: 0, burstAngle: 0, salvo: 0 }],
      ...(yaw === undefined ? {} : { yaw }),
    };
    w.enemies.push(e);
    for (let i = 0; i < 120; i++) {
      e.x = -4;
      e.z = w.scroll + 25;
      w.step(idle);
      const ev = w.events.find((x): x is FireEv => x.type === 'enemyFire');
      if (ev) return { ...ev, x: e.x, z: e.z };
    }
    throw new Error('ateş yok');
  }

  it('yaw verilmişse ofset döner: wx = x + dx cos + dz sin, wz = z - dx sin + dz cos', () => {
    for (const yaw of [0.3, -0.4, 0.5]) {
      const ev = fire(yaw, [2, 3]);
      expect(ev.wx - ev.x).toBeCloseTo(2 * Math.cos(yaw) + 3 * Math.sin(yaw), 6);
      expect(ev.wz - ev.z).toBeCloseTo(-2 * Math.sin(yaw) + 3 * Math.cos(yaw), 6);
    }
  });

  it('yaw yoksa ofset ham kalır', () => {
    const ev = fire(undefined, [2, 3]);
    expect(ev.wx - ev.x).toBeCloseTo(2, 6);
    expect(ev.wz - ev.z).toBeCloseTo(3, 6);
  });
});
