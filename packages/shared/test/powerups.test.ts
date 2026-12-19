import { describe, expect, it } from 'vitest';
import {
  MAGNET_DURATION,
  PIERCE_DURATION,
  PIERCE_MAX_HITS,
  POWER_DMG_MUL,
  POWER_DURATION,
  SLOWMO_DURATION,
  SLOWMO_SPEED_MUL,
  World,
  botInput,
  enemyById,
  mapById,
  type Bullet,
  type Enemy,
  type InputFrame,
  type MapDef,
  type PickupKind,
  type SpawnEvent,
  type WorldEvent,
} from '../src';
import { dodge } from './escape.helpers';

/** Süreli güçlendirmeler: güçlendirilmiş mermi, delici roket, Öz mıknatısı, zaman yavaşlatma. */

const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const mapOf = (spawns: SpawnEvent[]): MapDef => ({ ...mapById('1-1'), length: 5000, spawns, tuning: { hp: 1, fireInterval: 1, bulletSpeed: 1, easeIn: 1, easeLen: 1 } });
type FireEv = Extract<WorldEvent, { type: 'fire' }>;

/** drop'u uçağın üstüne koyup bir adımda toplatır */
const collect = (w: World, kind: PickupKind) => {
  w.pickups.push({ uid: 900_000 + w.frame, kind, x: w.player.x, y: w.player.y, z: w.player.z });
  w.step(idle);
};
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
    ['power', 'powerTimer', POWER_DURATION],
    ['pierce', 'pierceTimer', PIERCE_DURATION],
    ['magnet', 'magnetTimer', MAGNET_DURATION],
    ['slowmo', 'slowTimer', SLOWMO_DURATION],
  ] as const;
  it('süreler: güçlü mermi/delici/mıknatıs 8 sn, yavaş zaman 4 sn; çarpanlar', () => {
    expect([POWER_DURATION, PIERCE_DURATION, MAGNET_DURATION, SLOWMO_DURATION]).toEqual([8, 8, 8, 4]);
    expect(POWER_DMG_MUL).toBe(1.5);
    expect(PIERCE_MAX_HITS).toBe(3);
    expect(SLOWMO_SPEED_MUL).toBe(0.5);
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

describe('güçlendirilmiş mermi', () => {
  it('etkinken atılan roket hasarı x1,5 ve işaretli; süre dolunca normal', () => {
    const base = nextVolley(new World(mapOf([]), 'tb2', { god: true }))[0]!.dmg;
    const w = new World(mapOf([]), 'tb2', { god: true });
    collect(w, 'power');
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

describe('zaman yavaşlatma', () => {
  const screenV = (b: Bullet, ss: number) => [b.vx, b.vz - ss] as const;

  it('mevcut ve rezerve düşman mermisi ekrana göre yarı hıza iner, süre bitince ekrana göre eski hızına anında döner', () => {
    const w = new World(mapOf([{ at: 0, enemy: 'helicopter', pattern: 'line', count: 1, x: 0 }]), 'tb2', { god: true, noEscapeCheck: true });
    w.step(idle);
    const e = w.enemies[0]!;
    const b: Bullet = { x: 2, y: w.player.y, z: w.player.z + 30, vx: 0.5, vz: 2, dmg: 1, life: 30 };
    w.enemyBullets.push(b);
    // bekleyen seri mermisi (atılmadan önce yavaşlayıp hızlanır)
    const r: Bullet = { x: -6, y: w.player.y, z: w.player.z + 40, vx: -1, vz: -8, dmg: 1, life: 30 };
    w.reservedShots.push({ bullet: r, at: Number.MAX_SAFE_INTEGER, enemy: e, weapon: 0 });
    const ss = w.scrollSpeed;
    const [vx0, vz0] = screenV(b, ss);
    const [rx0, rz0] = screenV(r, ss);
    collect(w, 'slowmo');
    expect(b.slow).toBe(true);
    expect(r.slow).toBe(true);
    const [vx1, vz1] = screenV(b, ss);
    expect(vx1).toBeCloseTo(vx0 * SLOWMO_SPEED_MUL, 9);
    expect(vz1).toBeCloseTo(vz0 * SLOWMO_SPEED_MUL, 9);
    let restored = false;
    for (let i = 0; i < 60 * (SLOWMO_DURATION + 0.5); i++) {
      e.hp = 1e9;
      w.step(idle);
      if (w.player.slowTimer > 0) {
        expect(b.slow).toBe(true);
        continue;
      }
      // süre bittiği karede: ekrana göre hız yavaşlama öncesi değer, işaret silinir
      expect(w.enemyBullets.includes(b)).toBe(true);
      expect(w.reservedShots.some((q) => q.bullet === r)).toBe(true);
      const s = w.scrollSpeed;
      expect(b.slow).toBeUndefined();
      expect(r.slow).toBeUndefined();
      expect(screenV(b, s)[0]).toBeCloseTo(vx0, 9);
      expect(screenV(b, s)[1]).toBeCloseTo(vz0, 9);
      expect(screenV(r, s)[0]).toBeCloseTo(rx0, 9);
      expect(screenV(r, s)[1]).toBeCloseTo(rz0, 9);
      restored = true;
      break;
    }
    expect(restored).toBe(true);
  });

  it('etkinken yeni mermi yavaş doğar; süre bitince yeni mermi normal', () => {
    const w = new World(mapOf([{ at: 0, enemy: 'helicopter', pattern: 'line', count: 1, x: 0 }]), 'tb2', { god: true });
    w.step(idle);
    const e = w.enemies[0]!;
    const wd = enemyById('frigate').weapons![0]!;
    const make = (): Bullet => (w as unknown as { makeShot(e: Enemy, x: number, z: number, a: number, w: unknown): Bullet }).makeShot(e, 0, w.player.z + 20, Math.PI, wd);
    const n = make();
    collect(w, 'slowmo');
    const s = make();
    expect(n.slow).toBeUndefined();
    expect(s.slow).toBe(true);
    const ss = w.scrollSpeed;
    expect(screenV(s, ss)[0]).toBeCloseTo(screenV(n, ss)[0] * SLOWMO_SPEED_MUL, 9);
    expect(screenV(s, ss)[1]).toBeCloseTo(screenV(n, ss)[1] * SLOWMO_SPEED_MUL, 9);
    // dünyada ateşlenen (helikopter) mermiler de yavaş
    for (let i = 0; i < 60 * 3; i++) {
      e.hp = 1e9;
      w.step(idle);
      for (const b of w.enemyBullets) expect(b.slow).toBe(true);
      if (w.player.slowTimer < 0.5) collect(w, 'slowmo');
    }
    stepFor(w, SLOWMO_DURATION + 0.1);
    expect(make().slow).toBeUndefined();
  });

  /**
   * Kaçış garantisi: usta bot (dodge = kabulle aynı model) yavaşlatma aralıklı açılıp kapanırken hiç isabet almaz ve
   * paysız/gecikmesiz kaçış hiç kapanmaz. Her 6 sn'de bir yavaş zaman toplanır (4 sn etkin, 2 sn normal): hem yavaşlama
   * (mevcut mermiler) hem yavaş/normal yeni mermi karışımı denenir. Süre bitince yavaş mermiler kaçış denetimsiz, anında eski
   * hızına döner (kullanıcı isteği): bu hızlanma kaçış yolunu kapatabilir, o yüzden bitişten sonraki 1 sn sayılmaz.
   */
  for (const id of ['1-3', '2-6']) {
    it(`${id}: yavaşlatma etkinken usta bot hasar almaz`, () => {
      const w = new World(mapById(id), 'tb2');
      const p = w.player;
      let hits = 0;
      let closed = 0;
      let slowed = 0;
      let endF = -Infinity;
      for (let f = 0; f < 60 * 600 && !w.finished; f++) {
        if (f % 360 === 60) {
          w.pickups.push({ uid: 700_000 + f, kind: 'slowmo', x: p.x, y: p.y, z: p.z });
        }
        const b = botInput(w);
        p.hp = p.maxHp;
        p.invuln = 0;
        const was = p.slowTimer;
        w.step(dodge(w, p.x + b.axisX * 4));
        if (was > 0 && p.slowTimer === 0) endF = f;
        if (f - endF <= 60) continue;
        if (w.events.some((ev) => ev.type === 'playerHit')) hits++;
        if (f % 3 === 0 && !w.escapeOpen([], undefined, 0, 0)) closed++;
        if (p.slowTimer > 0) slowed += w.enemyBullets.filter((x) => x.slow).length > 0 ? 1 : 0;
      }
      expect(w.finished).toBe(true);
      expect(slowed).toBeGreaterThan(0);
      expect(hits).toBe(0);
      expect(closed).toBe(0);
    }, 600_000);
  }
});
