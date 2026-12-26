import { describe, expect, it } from 'vitest';
import {
  BOOST_MAX,
  MAGNET_DURATION,
  OVERDRIVE_DURATION,
  type BoostKind,
  PIERCE_DURATION,
  PIERCE_MAX_HITS,
  POWER_DMG_MUL,
  POWER_DURATION,
  World,
  mapById,
  type Bullet,
  type Enemy,
  type InputFrame,
  type MapDef,
  type PickupKind,
  type SpawnEvent,
  type WorldEvent,
} from '../src';

/** Süreli güçlendirmeler: güçlendirilmiş mermi, delici roket, Öz mıknatısı. */

const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const mapOf = (spawns: SpawnEvent[]): MapDef => ({ ...mapById('1-1'), length: 5000, spawns, tuning: { hp: 1, fireInterval: 1, bulletSpeed: 1, easeIn: 1, easeLen: 1 } });
type FireEv = Extract<WorldEvent, { type: 'fire' }>;

/** drop'u uçağın üstüne koyup bir adımda toplatır */
const collect = (w: World, kind: PickupKind) => {
  w.pickups.push({ uid: 900_000 + w.frame, kind, x: w.player.x, y: w.player.y, z: w.player.z });
  w.step(idle);
};
/** güçlendirmeyi açar ya da kapatır */
const toggle = (w: World, kind: BoostKind) => w.step({ ...idle, boosts: [kind] });
const stepFor = (w: World, secs: number) => {
  for (let i = 0; i < Math.round(secs * 60); i++) w.step(idle);
};
/** bir sonraki atışın ana roketleri */
const nextVolley = (w: World): Bullet[] => {
  for (let i = 0; i < 600; i++) {
    w.step(idle);
    const ev = w.events.find((e): e is FireEv => e.type === 'fire');
    if (ev) return w.bullets.slice(-ev.offs.length);
  }
  throw new Error('atış yok');
};

describe('süreli güçlendirme sayaçları', () => {
  const cases = [
    ['magnet', 'magnetTimer', MAGNET_DURATION],
  ] as const;
  it('süreler: güçlü mermi/delici/mıknatıs 8 sn; çarpanlar', () => {
    expect([POWER_DURATION, PIERCE_DURATION, MAGNET_DURATION]).toEqual([8, 8, 8]);
    expect(POWER_DMG_MUL).toBe(1.5);
    expect(PIERCE_MAX_HITS).toBe(3);
  });
  for (const [kind, key, dur] of cases) {
    it(`${kind}: toplayınca ${dur} sn, süre dolunca 0, yeniden alınca süre yenilenir (toplanmaz)`, () => {
      const w = new World(mapOf([]), 'tb2', { god: true });
      collect(w, kind);
      expect(w.player[key]).toBeCloseTo(dur, 6);
      stepFor(w, dur / 2);
      expect(w.player[key]).toBeCloseTo(dur / 2, 1);
      collect(w, kind);
      expect(w.player[key]).toBeCloseTo(dur, 6);
      stepFor(w, dur + 0.1);
      expect(w.player[key]).toBe(0);
    });
  }
});

describe('açılıp kapatılan güçlendirmeler', () => {
  const cases = [
    ['overdrive', 'overdriveTimer', OVERDRIVE_DURATION],
    ['power', 'powerTimer', POWER_DURATION],
    ['pierce', 'pierceTimer', PIERCE_DURATION],
  ] as const;
  for (const [kind, key, dur] of cases) {
    it(`${kind}: birikir (en çok ${BOOST_MAX}), yalnız açıkken azalır, durdurulunca kalan durur, bitince kapanır`, () => {
      const w = new World(mapOf([]), 'tb2', { god: true });
      collect(w, kind);
      stepFor(w, 2);
      expect(w.player[key]).toBeCloseTo(dur, 6);
      expect(w.player.boostOn[kind]).toBe(false);
      for (let i = 0; i < BOOST_MAX; i++) collect(w, kind);
      expect(w.player[key]).toBeCloseTo(dur * BOOST_MAX, 6);

      toggle(w, kind);
      expect(w.player.boostOn[kind]).toBe(true);
      stepFor(w, 5);
      toggle(w, kind);
      const left = w.player[key];
      expect(left).toBeCloseTo(dur * BOOST_MAX - 5, 1);
      stepFor(w, 3);
      expect(w.player[key]).toBe(left);

      toggle(w, kind);
      stepFor(w, left + 0.1);
      expect(w.player[key]).toBe(0);
      expect(w.player.boostOn[kind]).toBe(false);
      // boş depo açılmaz; sonra alınan da kendiliğinden başlamaz
      toggle(w, kind);
      collect(w, kind);
      expect(w.player.boostOn[kind]).toBe(false);
    });
  }

  it('kapalıyken etkisizdir', () => {
    const w = new World(mapOf([]), 'tb2', { god: true });
    for (const [kind] of cases) collect(w, kind);
    for (const b of nextVolley(w)) {
      expect(b.power).toBeUndefined();
      expect(b.pierce).toBeUndefined();
      expect(b.kind).not.toBe('mam_l');
    }
    toggle(w, 'overdrive');
    for (const b of nextVolley(w)) expect(b.kind).toBe('mam_l');
  });
});

describe('güçlendirilmiş mermi', () => {
  it('etkinken atılan roket hasarı x1,5 ve işaretli; süre dolunca normal', () => {
    const base = nextVolley(new World(mapOf([]), 'tb2', { god: true }))[0]!.dmg;
    const w = new World(mapOf([]), 'tb2', { god: true });
    collect(w, 'power');
    toggle(w, 'power');
    const v = nextVolley(w);
    for (const b of v) {
      expect(b.dmg).toBeCloseTo(base * POWER_DMG_MUL, 9);
      expect(b.power).toBe(true);
    }
    stepFor(w, POWER_DURATION + 0.1);
    for (const b of nextVolley(w)) {
      expect(b.dmg).toBeCloseTo(base, 9);
      expect(b.power).toBeUndefined();
    }
  });
});

describe('delici roket', () => {
  it('etkinken atılan roket delici; süre dolunca değil', () => {
    const w = new World(mapOf([]), 'tb2', { god: true });
    collect(w, 'pierce');
    toggle(w, 'pierce');
    for (const b of nextVolley(w)) expect(b.pierce).toEqual([]);
    stepFor(w, PIERCE_DURATION + 0.1);
    for (const b of nextVolley(w)) expect(b.pierce).toBeUndefined();
  });

  it(`her düşmana bir kez vurur, ${PIERCE_MAX_HITS}. düşmanda silinir`, () => {
    const w = new World(mapOf([{ at: 0, enemy: 'swarm_drone', pattern: 'line', count: 4, x: 0, width: 12 }]), 'tb2', { god: true });
    w.step(idle);
    expect(w.enemies.length).toBe(4);
    w.player.fireCd = 1e9;
    w.bullets.length = 0;
    const e0 = w.enemies[0]!;
    const b: Bullet = { x: 0, y: e0.y, z: w.player.z + 8, vx: 0, vz: 0, dmg: 1, life: 100, kind: 'mam_c', pierce: [] };
    w.bullets.push(b);
    for (const e of w.enemies) e.hp = 1e6;
    const hp0 = new Map(w.enemies.map((e) => [e.uid, e.hp]));
    const seen: number[][] = [];
    for (let i = 0; i < 8; i++) {
      // tüm düşmanlar roketin üstünde: roket her karede yalnız bir (henüz vurmadığı) düşmana vurur
      for (const e of w.enemies) {
        e.x = b.x;
        e.z = b.z;
        e.y = b.y;
      }
      w.enemyBullets.length = 0;
      w.step(idle);
      seen.push([...b.pierce!]);
    }
    expect(seen[0]!.length).toBe(1);
    expect(seen[1]!.length).toBe(2);
    expect(b.pierce!.length).toBe(PIERCE_MAX_HITS);
    expect(new Set(b.pierce).size).toBe(PIERCE_MAX_HITS);
    expect(w.bullets.includes(b)).toBe(false);
    // vurulan her düşman tam bir roket hasarı aldı, dördüncüsü hiç
    const lost = w.enemies.map((e: Enemy) => hp0.get(e.uid)! - e.hp).sort();
    expect(lost.filter((d) => d > 0).length).toBe(PIERCE_MAX_HITS);
    expect(new Set(lost.filter((d) => d > 0)).size).toBe(1);
  });
});

describe('Öz mıknatısı', () => {
  const far = (w: World) => ({ uid: 800_000 + w.frame, x: w.player.x + 6, y: w.player.y, z: w.player.z + 18, vx: 0, vz: 0, value: 5 });

  it('uzaktaki kristal mıknatıssız çekilmez, mıknatısla çekilip toplanır', () => {
    const a = new World(mapOf([]), 'tb2', { god: true });
    a.crystals.push(far(a));
    stepFor(a, 1);
    expect(a.crystals[0]!.pulled).toBeFalsy();
    expect(a.ozCollected).toBe(0);

    const w = new World(mapOf([]), 'tb2', { god: true });
    collect(w, 'magnet');
    w.crystals.push(far(w));
    stepFor(w, 3);
    expect(w.ozCollected).toBe(5);
  });

  it('uzaktaki drop da çekilir', () => {
    const w = new World(mapOf([]), 'tb2', { god: true });
    collect(w, 'magnet');
    w.player.hp = 10;
    w.pickups.push({ uid: 1, kind: 'heal', x: w.player.x + 6, y: w.player.y, z: w.player.z + 18 });
    stepFor(w, 2);
    expect(w.pickups.length).toBe(0);
    expect(w.player.hp).toBeGreaterThan(10);
  });

  it('süre dolunca uzak kristal yine çekilmez', () => {
    const w = new World(mapOf([]), 'tb2', { god: true });
    collect(w, 'magnet');
    stepFor(w, MAGNET_DURATION + 0.1);
    w.crystals.push(far(w));
    stepFor(w, 1);
    expect(w.crystals[0]!.pulled).toBeFalsy();
    expect(w.ozCollected).toBe(0);
  });
});
