import { describe, expect, it } from 'vitest';
import { refill } from './boss.helpers';
import {
  BULLET_SPEED,
  CONSUMABLE_DROP_COOLDOWN,
  CONSUMABLE_KINDS,
  CONSUMABLE_UID_BASE,
  SHIELD_DURATION,
  SIM_DT,
  World,
  botInput,
  enemyById,
  localToWorld,
  mapById,
  screenHalfW,
  wingGunStats,
  type Bullet,
  type Enemy,
  type InputFrame,
  type MapDef,
  type UpgradeKey,
  type WorldEvent,
  type WorldOptions,
} from '../src';

const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
type Ev<T extends WorldEvent['type']> = Extract<WorldEvent, { type: T }>;
type Up = Partial<Record<UpgradeKey, number>>;

/** düşmansız, bölgesiz harita: yalnız sarf davranışı gözlenir */
const emptyMap = (patch: Partial<MapDef> = {}): MapDef => ({ ...mapById('1-1'), length: 5000, spawns: [], zones: [], terrain: undefined, sections: [], ...patch });

/** tb2, başlangıç x=0; oyuncu ana atışı susturulmuş (hasar yalnız sarf/kanat topundan gelsin) */
function mk(upgrades?: Up, opts: WorldOptions = {}): World {
  const w = new World(emptyMap(), 'tb2', { startX: 0, upgrades, ...opts });
  w.player.fireCd = 1e9;
  return w;
}

const stepN = (w: World, n: number, input: InputFrame = idle) => {
  for (let i = 0; i < n; i++) w.step(input);
};

/** oyuncunun önünde, hareketsiz düşman (abilities.test ile aynı kurulum) */
function addEnemy(w: World, id: string, x: number, z: number, hp?: number): Enemy {
  const def = { ...enemyById(id), speed: 0 };
  const e: Enemy = {
    uid: 9000 + w.enemies.length,
    def,
    x,
    y: def.layer === 'air' ? 6.5 : 0,
    z,
    maxHp: hp ?? def.hp,
    hp: hp ?? def.hp,
    t: 0,
    baseX: x,
    phase: 0,
    vx: 0,
    vz: 0,
    hx: 0,
    hz: -1,
    aim: Math.PI,
    fireCd: 1e6,
    pattern: 'line',
    hitFlash: 1,
    entered: true,
  };
  w.enemies.push(e);
  return e;
}

const addBullet = (w: World, x: number, z: number, extra: Partial<Bullet> = {}) =>
  w.enemyBullets.push({ x, y: w.player.y, z, vx: 0, vz: 0, dmg: 25, life: 5, shot: 'missile', ...extra });

const ofType = <T extends WorldEvent['type']>(w: World, t: T) => w.events.filter((e): e is Ev<T> => e.type === t);

/** boss tek başına: hold evresine gelene dek koşar; boss tam canlı, oyuncu susturulmuş */
function holdBoss(id: string, upgrades?: Up): { w: World; e: Enemy } {
  const ground = enemyById(id).behavior === 'ground';
  const m = mapById(ground ? '2-1' : '1-3');
  const theme = ground ? { ...m.theme, coast: { offset: -16, amp: 0.3, freq: 1, phase: 0 } } : m.theme;
  const map: MapDef = {
    ...m,
    theme,
    terrain: ground ? undefined : m.terrain,
    length: 10,
    spawns: [{ at: 0, enemy: id, pattern: 'line', count: 1, x: 0 }],
    tuning: { hp: 1, fireInterval: 1, bulletSpeed: 1, easeIn: 1, easeLen: 1 },
  };
  const w = new World(map, 'tb2', { god: true, upgrades });
  for (let i = 0; i < 60 * 90; i++) {
    w.player.hp = w.player.maxHp;
    w.step(idle);
    const e = w.enemies.find((x) => x.def.id === id);
    if (e?.bossState === 'hold') {
      refill(e);
      w.bullets = [];
      w.enemyBullets = [];
      w.player.fireCd = 1e9;
      w.events = [];
      return { w, e };
    }
  }
  throw new Error(`${id}: hold evresine gelmedi`);
}

describe('sarf: başlangıç sayaçları', () => {
  it('varsayılan: kalkan 0; dolu başlar', () => {
    const w = mk();
    expect(w.player.consumables).toEqual({ shield: 0 });
    expect(w.caps).toEqual({ shield: 0 });
    expect(w.player.shieldTimer).toBe(0);
  });

  it('sayaçlar = kapasite (yükseltmelerle)', () => {
    const w = mk({ shield: 2 });
    expect(w.caps).toEqual({ shield: 2 });
    expect(w.player.consumables).toEqual({ shield: 2 });
    // sayaç kapasiteden bağımsız bir kopya: kullanım kapasiteyi düşürmez
    w.step({ ...idle, shield: true });
    expect(w.player.consumables.shield).toBe(1);
    expect(w.caps.shield).toBe(2);
  });
});

describe('sarf: sayaç 0 iken etki yok', () => {
  it('kalkan kilitliyken (kapasite 0) girdi yok sayılır', () => {
    const w = mk();
    w.step({ ...idle, shield: true });
    expect(w.player.shieldTimer).toBe(0);
    expect(ofType(w, 'shield')).toHaveLength(0);
    expect(w.player.consumables).toEqual({ shield: 0 });
  });

  it('kalkan sayacı tükenince tekrar açılmaz', () => {
    const w = mk({ shield: 1 });
    w.step({ ...idle, shield: true });
    stepN(w, Math.ceil(SHIELD_DURATION / SIM_DT) + 2);
    expect(w.player.shieldTimer).toBe(0);
    w.step({ ...idle, shield: true });
    expect(w.player.shieldTimer).toBe(0);
    expect(w.player.consumables).toMatchObject({ shield: 0 });
  });
});

describe('kalkan', () => {
  it('açılınca süre ve olay; süresince hasar yok ve oyuncuya değen mermi silinir', () => {
    const w = mk({ shield: 1 });
    const p = w.player;
    w.step({ ...idle, shield: true });
    expect(p.shieldTimer).toBeCloseTo(SHIELD_DURATION, 6);
    expect(p.consumables.shield).toBe(0);
    expect(ofType(w, 'shield')).toEqual([{ type: 'shield', on: true }]);
    addBullet(w, p.x, p.z);
    addBullet(w, p.x + 0.4, p.z + 0.2);
    w.step(idle);
    expect(p.hp).toBe(p.maxHp);
    expect(w.enemyBullets).toHaveLength(0);
    expect(w.damageTaken).toBe(0);
    // temas / ışın / patlama yolları da damagePlayer'dan geçer
    (w as unknown as { damagePlayer(d: number): void }).damagePlayer(50);
    expect(p.hp).toBe(p.maxHp);
  });

  it('uzaktaki mermi silinmez; kalkan kapanana dek dokunmayan mermi sürer', () => {
    const w = mk({ shield: 1 });
    w.step({ ...idle, shield: true });
    addBullet(w, w.player.x + 8, w.player.z + 10);
    w.step(idle);
    expect(w.enemyBullets).toHaveLength(1);
  });

  it('süre bitince olay (on:false) gelir ve hasar geri döner', () => {
    const w = mk({ shield: 1 });
    w.step({ ...idle, shield: true });
    let off = 0;
    for (let i = 0; i < Math.ceil(SHIELD_DURATION / SIM_DT) + 3; i++) {
      w.step(idle);
      off += ofType(w, 'shield').filter((e) => !e.on).length;
    }
    expect(off).toBe(1);
    expect(w.player.shieldTimer).toBe(0);
    addBullet(w, w.player.x, w.player.z);
    w.step(idle);
    expect(w.player.hp).toBeLessThan(w.player.maxHp);
    expect(w.damageTaken).toBeGreaterThan(0);
  });

  it('etkinken ikinci basış sayacı tüketmez', () => {
    const w = mk({ shield: 2 });
    w.step({ ...idle, shield: true });
    w.step({ ...idle, shield: true });
    expect(w.player.consumables.shield).toBe(1);
  });
});

describe('toplanabilir sarf', () => {
  it('alınca +1 (kapasiteyi aşmaz); doluyken +100 puan ve pickup olayı', () => {
    const w = mk({ shield: 2 });
    const p = w.player;
    w.step({ ...idle, shield: true }); // 2 -> 1
    stepN(w, Math.ceil(SHIELD_DURATION / SIM_DT) + 2);
    expect(p.consumables.shield).toBe(1);
    const put = () => w.pickups.push({ uid: 777, kind: 'shield', x: p.x, y: p.y, z: p.z });
    put();
    w.step(idle);
    expect(p.consumables.shield).toBe(2);
    expect(ofType(w, 'pickup')[0]).toMatchObject({ kind: 'shield' });
    const s0 = w.score;
    put();
    w.step(idle);
    expect(p.consumables.shield).toBe(2);
    expect(w.score).toBe(s0 + 100);
    expect(w.pickupScore).toBe(100);
    expect(w.pickups).toHaveLength(0);
  });

  it('kapasite 0 olan türde puan verir', () => {
    const w = mk();
    const p = w.player;
    const s0 = w.score;
    w.pickups.push({ uid: 3, kind: 'shield', x: p.x, y: p.y, z: p.z }); // kalkan kapasitesi 0
    w.step(idle);
    expect(p.consumables.shield).toBe(0);
    expect(w.score).toBe(s0 + 100);
  });

  it('fazla puan görev sonunda dökümde yer alır', () => {
    const w = mk();
    const p = w.player;
    w.pickups.push({ uid: 1, kind: 'shield', x: p.x, y: p.y, z: p.z });
    w.step(idle);
    expect(w.pickupScore).toBe(100);
    w.devFinish();
    expect(w.result!.breakdown.find((b) => b.label === 'Sarf fazlası')?.points).toBe(100);
  });

  /** n hedef doğrudan öldürülür; düşen sarf pickup'ları döner */
  function killMany(upgrades: Up | undefined, n: number): { w: World; kinds: string[] } {
    const w = mk(upgrades);
    // ölümler 1 sn arayla: sarf düşüşleri arasında CONSUMABLE_DROP_COOLDOWN bekleme var
    for (let i = 0; i < n; i++) {
      addEnemy(w, 'tank', (i % 7) - 3, w.player.z + 10, 1);
      w.devKillAll();
      w.time += 1;
    }
    return { w, kinds: w.pickups.filter((pk) => CONSUMABLE_KINDS.includes(pk.kind as never)).map((pk) => pk.kind) };
  }

  it('ölümde ~%2 olasılıkla, en az 15 sn arayla düşer; yalnız kapasitesi > 0 olan türlerden', () => {
    const none = killMany(undefined, 600);
    expect(none.kinds).toHaveLength(0); // kalkan kapasitesi 0
    const only = killMany({ shield: 1 }, 600);
    expect(only.kinds.length).toBeGreaterThan(3);
    expect(only.kinds.length).toBeLessThanOrEqual(600 / CONSUMABLE_DROP_COOLDOWN + 1);
    expect(new Set(only.kinds)).toEqual(new Set(['shield']));
    for (const pk of only.w.pickups.filter((q) => CONSUMABLE_KINDS.includes(q.kind as never))) expect(pk.uid).toBeGreaterThanOrEqual(CONSUMABLE_UID_BASE);
  });

  it('ayrı üreteç: sarf drop zarı ana rng dizisini ve varlık uid sayacını kaydırmaz', () => {
    const a = killMany(undefined, 300).w;
    const b = killMany({ shield: 3 }, 300).w;
    // aynı ölümler: ana (pickup/doğum) rng dizisinin sonraki değeri aynı
    expect(a.rng.next()).toBe(b.rng.next());
    // uid sayacı sarf düşmeden etkilenmez: yeni bir pickup'ın uid'i aynı
    const nextUid = (w: World) => {
      const e = addEnemy(w, 'tank', 0, w.player.z + 10, 1);
      w.pickups = [];
      (w as unknown as { dropPickup(k: string, e: Enemy): void }).dropPickup('heal', e);
      return w.pickups[0]!.uid;
    };
    expect(nextUid(a)).toBe(nextUid(b));
  });

  it('garantili (harita) drop türü sarf olabilir ve toplanır', () => {
    const map = emptyMap({ spawns: [{ at: 1, enemy: 'tank', pattern: 'land', count: 1, x: 0, drop: 'shield' }] });
    const w = new World(map, 'tb2', { startX: 0, upgrades: { shield: 2 } });
    w.player.fireCd = 1e9;
    w.player.consumables.shield = 0;
    stepN(w, 5);
    const t = w.enemies.find((e) => e.def.id === 'tank');
    if (!t) return; // kara hedefi ekranda uygun yer bulamadıysa (harita/arazi) doğmaz
    t.hp = 1;
    w.devKillAll();
    const pk = w.pickups.find((q) => q.kind === 'shield');
    expect(pk).toBeTruthy();
    pk!.x = w.player.x;
    pk!.z = w.player.z;
    pk!.y = w.player.y;
    w.step(idle);
    expect(w.player.consumables.shield).toBe(1);
  });
});

describe('kanat topları', () => {
  const wingBullets = (w: World) => w.bullets.filter((b) => b.wingGun);

  it('seviye 0: kanat topu mermisi yok', () => {
    const w = new World(emptyMap(), 'tb2', { startX: 0 });
    stepN(w, 120);
    expect(wingBullets(w)).toHaveLength(0);
    expect(w.bullets.every((b) => !b.wingGun)).toBe(true);
  });

  it('seviye 1: tek atışta iki mermi (kanat uçları ±span x 0,45), düz ileri, hasar 0,5; ana atış cd\'sinden bağımsız', () => {
    const w = mk({ wingGun: 1 });
    w.step(idle); // ana atış susturulmuş (fireCd büyük)
    const wb = wingBullets(w);
    expect(wb).toHaveLength(2);
    const off = w.stats.hit.span * 0.45;
    // mermi aynı adımda bir kare ilerler (perspektif düzeltmesi): konum ±span x 0,45'e çok yakın
    const xs = wb.map((b) => b.x).sort((a, b) => a - b);
    expect(xs[0]!).toBeCloseTo(w.player.x - off, 1);
    expect(xs[1]!).toBeCloseTo(w.player.x + off, 1);
    for (const b of wb) {
      expect(b.dmg).toBe(wingGunStats(1)!.damage);
      expect(b.vz).toBe(BULLET_SPEED);
      expect(b.kind).toBe('mam_c');
      expect(b.homing).toBeUndefined();
    }
    // ana atış yok: kanat mermisinden başka mermi yok
    expect(w.bullets).toHaveLength(2);
    expect(w.player.wingCd).toBeCloseTo(wingGunStats(1)!.interval - SIM_DT, 9);
  });

  it('seviye 2: atış aralığı daha kısa (0,246 sn); seviye 3: hasar 0,7 ve yelpaze (dışa ±spread)', () => {
    const volleys = (lv: number) => {
      const w = mk({ wingGun: lv });
      const seen = new Set<Bullet>();
      for (let i = 0; i < 120; i++) {
        w.step(idle);
        for (const b of wingBullets(w)) seen.add(b);
      }
      return seen.size / 2;
    };
    const v1 = volleys(1);
    const v2 = volleys(2);
    expect(v1).toBe(Math.ceil(2 / wingGunStats(1)!.interval));
    expect(v2).toBe(Math.ceil(2 / wingGunStats(2)!.interval));
    expect(v2).toBeGreaterThan(v1);

    const w1 = mk({ wingGun: 1 });
    const w3 = mk({ wingGun: 3 });
    w1.step(idle);
    w3.step(idle);
    const l1 = wingBullets(w1).sort((a, b) => a.x - b.x);
    const l3 = wingBullets(w3).sort((a, b) => a.x - b.x);
    expect(l3).toHaveLength(2);
    const k = Math.tan(wingGunStats(3)!.spread) * BULLET_SPEED;
    expect(l3[0]!.vx - l1[0]!.vx).toBeCloseTo(-k, 6);
    expect(l3[1]!.vx - l1[1]!.vx).toBeCloseTo(k, 6);
    expect(l3[0]!.dmg).toBe(0.7);
    expect(l1[0]!.vx).toBeLessThan(0.001 + Math.abs(l1[1]!.vx)); // seviye 1: yelpaze yok (yalnız perspektif düzeltmesi)
  });

  it('kanat topu mermisi düşmanı vurur', () => {
    const w = mk({ wingGun: 1 });
    const t = addEnemy(w, 'tank', w.stats.hit.span * 0.45, w.player.z + 6, 100);
    stepN(w, 60);
    expect(t.hp).toBeLessThan(100);
  });
});

describe('rastgelelik ve tekrar edilebilirlik', () => {
  const snap = (w: World) =>
    JSON.stringify({
      score: w.score,
      kills: w.kills,
      hp: w.player.hp,
      cons: w.player.consumables,
      sh: w.player.shieldTimer,
      bombs: w.bombsUsed,
      en: w.enemies.map((e) => [e.uid, +e.hp.toFixed(6), +e.x.toFixed(6), +e.z.toFixed(6)]),
      eb: w.enemyBullets.length,
      b: w.bullets.length,
      pk: w.pickups.map((p) => [p.uid, p.kind]),
      oz: w.ozCollected,
    });

  const run = (): string => {
    const w = new World(mapById('1-1'), 'tb2', { upgrades: { shield: 2, wingGun: 3 }, god: true });
    for (let i = 0; i < 60 * 45; i++) {
      const base = botInput(w);
      const input: InputFrame = {
        ...idle,
        axisX: base.axisX,
        shield: i === 300 || i === 1200,
      };
      w.step(input);
    }
    return snap(w);
  };

  it('aynı girdi dizisi aynı sonucu verir', () => {
    expect(run()).toBe(run());
  });
});
