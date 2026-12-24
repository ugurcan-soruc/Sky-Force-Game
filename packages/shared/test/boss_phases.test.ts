import { describe, expect, it } from 'vitest';
import { dodge } from './escape.helpers';
import { refill } from './boss.helpers';
import {
  BOAT_YAW_CLAMP,
  BOSS_PHASE_DROP_CHANCE,
  PHASE_DROP_KINDS,
  BOAT_YAW_DOWN,
  ENEMIES,
  FIELD,
  SCROLL_SPEED,
  World,
  botInput,
  enemyById,
  localToWorld,
  mapById,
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

/**
 * Çok evreli, zırhlı, hareketli boss'lar: evre geçişi (dokunulmazlık, olay), evre kapılı silahlar, tempo, çekirdek zırhı,
 * parça kırılınca öfke, yeni kalıplar (sweep, flank, mine, ring boşluğu, sarmal yön değişimi, önceden uyarı) ve hareket (yana kayma,
 * atılma, dalış, dönüşlü manevra).
 */
const NEUTRAL: MapTuning = { hp: 1, fireInterval: 1, bulletSpeed: 1, easeIn: 1, easeLen: 1 };
const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const DT = 1 / 60;
type Ev<T extends WorldEvent['type']> = Extract<WorldEvent, { type: T }>;
const evs = <T extends WorldEvent['type']>(w: World, t: T): Ev<T>[] => w.events.filter((x): x is Ev<T> => x.type === t);
const BOSSES = ENEMIES.filter((d) => d.boss);
const angleOf = (b: { vx: number; vz: number }) => Math.atan2(b.vx, b.vz - SCROLL_SPEED * 0.5);
const wrap = (a: number) => {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
};

function bossMap(id: string): MapDef {
  const ground = enemyById(id).behavior === 'ground';
  const m = mapById(ground ? '2-1' : '1-3');
  const theme = ground ? { ...m.theme, coast: { offset: -16, amp: 0.3, freq: 1, phase: 0 } } : m.theme;
  return { ...m, theme, terrain: ground ? undefined : m.terrain, length: 10, spawns: [{ at: 0, enemy: id, pattern: 'line', count: 1, x: 0 }], tuning: NEUTRAL };
}

/** boss bekleme evresine gelene dek koşar; boss tam canlı, `stage` evresinde bırakılır (oyuncu alan kenarında, hasar sayılmaz) */
function holdWorld(id: string, stage: 1 | 2 | 3 = 1): { w: World; e: Enemy } {
  const w = new World(bossMap(id), 'tb2', { god: true });
  for (let i = 0; i < 60 * 90; i++) {
    w.step(idle);
    const e = w.enemies.find((x) => x.def.id === id);
    if (e?.bossState === 'hold') {
      refill(e);
      e.stage = stage;
      w.bullets = [];
      w.events = [];
      w.player.x = FIELD.halfW - 1;
      return { w, e };
    }
  }
  throw new Error(`${id}: hold evresine gelmedi`);
}

const priv = (w: World) => w as unknown as { collide(): void };
/** (x, z) noktasına duran bir oyuncu mermisi bırakıp çarpışmayı çalıştırır; mermiyi döndürür */
function strike(w: World, e: Enemy, x: number, z: number, dmg: number): Bullet {
  const b: Bullet = { x, y: e.y, z, vx: 0, vz: 0, dmg, life: 1 };
  w.bullets.push(b);
  priv(w).collide();
  return b;
}
const partPos = (e: Enemy, i: number): [number, number] => localToWorld(e, e.def.parts![i]!.at);
const partIdx = (e: Enemy, id: string): number => e.def.parts!.findIndex((p) => p.id === id);
const corePos = (e: Enemy): [number, number] => localToWorld(e, e.def.core!.at);
const sumParts = (e: Enemy): number => e.parts!.reduce((a, p) => a + p.hp, 0);

// ---------------------------------------------------------------------------------------------------------------------
describe('boss verisi: evreler, zırh, hareket', () => {
  it('her boss: çekirdek dairesi, zırh, hareket repertuvarı; 2. ve 3. evrede yeni kalıplar; parça kırılınca devreye giren silah', () => {
    for (const d of BOSSES) {
      expect(d.core, `${d.id} core`).toBeDefined();
      expect(d.armor, `${d.id} armor`).toBeGreaterThan(0);
      expect(d.armor!, `${d.id} armor`).toBeLessThan(1);
      // bina boss (rooted) hareket etmez
      if (d.rooted) expect(d.maneuver, `${d.id} maneuver`).toBeUndefined();
      else expect(d.maneuver?.kinds.length, `${d.id} maneuver`).toBeGreaterThanOrEqual(2);
      const ws = d.weapons!;
      expect(ws.filter((w) => w.from === 2).length, `${d.id} 2. evre silahı`).toBeGreaterThanOrEqual(1);
      expect(ws.filter((w) => w.from === 3).length, `${d.id} 3. evre silahı`).toBeGreaterThanOrEqual(1);
      expect(ws.filter((w) => w.down !== undefined).length, `${d.id} parça kırılınca silah`).toBeGreaterThanOrEqual(1);
      // çekirdek dairesi gövde kutusu/dairesi içinde
      if (d.hull) {
        expect(Math.abs(d.core!.at[0]), d.id).toBeLessThanOrEqual(d.hull.halfWid);
        expect(Math.abs(d.core!.at[1]), d.id).toBeLessThanOrEqual(d.hull.halfLen);
      } else expect(Math.hypot(...d.core!.at), d.id).toBeLessThanOrEqual(d.radius);
    }
  });

  it('hareket türleri türe göre: hava boss\'unda dalış, gemide dönüş, kara boss\'unda atılma; her boss yana kayar', () => {
    for (const d of BOSSES) {
      if (d.rooted) continue;
      const k = d.maneuver!.kinds;
      expect(k, d.id).toContain('slide');
      if (d.layer === 'air') expect(k, d.id).toContain('dive');
      if (d.layer === 'sea') expect(k, d.id).toContain('turn');
      if (d.layer === 'ground') expect(k, d.id).toContain('charge');
    }
  });

  it('yeni kalıplar dağılımı: sweep, flank, mine, boşluklu halka ve dönüşü değişen sarmal hem 2. hem 3. evrelerde kullanılır; her boss en az 4 farklı kalıp ekler', () => {
    const staged = (d: EnemyDef) => d.weapons!.filter((w) => w.from !== undefined || w.down !== undefined);
    const all = new Set<string>();
    for (const d of BOSSES) {
      const kinds = new Set(staged(d).map((w) => `${w.pattern}${w.gapArc !== undefined ? '+gap' : ''}${w.flip ? '+flip' : ''}`));
      expect(kinds.size, d.id).toBeGreaterThanOrEqual(3);
      for (const k of kinds) all.add(k);
    }
    for (const p of ['sweep', 'flank', 'mine', 'ring+gap', 'spiral+flip']) expect(all.has(p), p).toBe(true);
  });

  it('büyük saldırılar önceden uyarılır: halka/sarmal/süpürme >= 0,8 sn warn; mayın >= 0,9 sn; kaçış boşluğu tanımlı halkalar', () => {
    for (const d of BOSSES) {
      for (const w of d.weapons!) {
        if (w.from === undefined) continue;
        if (w.pattern === 'ring' && (w.shots ?? 8) >= 10) {
          expect(w.warn ?? 0, `${d.id} ring uyarı`).toBeGreaterThanOrEqual(0.8);
          expect(w.gapArc ?? 0, `${d.id} ring boşluk`).toBeGreaterThanOrEqual(0.8);
        }
        if (w.pattern === 'sweep' || w.pattern === 'spiral') expect(w.warn ?? 0, `${d.id} ${w.pattern} uyarı`).toBeGreaterThanOrEqual(0.8);
        if (w.pattern === 'mine') expect(w.warn ?? 1.3, `${d.id} mayın`).toBeGreaterThanOrEqual(0.9);
      }
    }
  });

  it('ateş yoğunluğu evreyle artar (tempo artar) ama evre 3 bile temel tasarımın en çok 4 katı (kaçış denetimi ve mermi üst sınırı fazlasını erteler)', () => {
    const per = (w: WeaponDef): number => {
      switch (w.pattern) {
        case 'beam':
        case 'blast':
        case 'mine':
          return 0;
        case 'burst':
          return w.burst ?? 3;
        case 'aimed':
        case 'homing':
          return 1;
        case 'spiral':
          return (w.arms ?? 2) * (w.shots ?? 6);
        case 'flank':
          return 3 * (w.shots ?? 3);
        default:
          return w.shots ?? (w.pattern === 'ring' ? 8 : w.pattern === 'sweep' ? 9 : 3);
      }
    };
    const PACE = [1, 0.86, 0.72];
    for (const d of BOSSES) {
      const dens = (stage: 1 | 2 | 3): number => {
        const raw = d.weapons!
          .filter((w) => w.phase !== 'core' && (w.from ?? 1) <= stage && (w.to ?? 3) >= stage && w.down === undefined)
          .reduce((n, w) => n + (per(w) * w.damage) / (w.interval * PACE[stage - 1]!), 0);
        const v = d.volley!;
        return (raw * v.on) / (v.on + v.off * [1, 0.85, 0.68][stage - 1]!);
      };
      expect(dens(2), d.id).toBeGreaterThan(dens(1));
      expect(dens(3), d.id).toBeGreaterThan(dens(2) * 0.95);
      expect(dens(3), d.id).toBeLessThanOrEqual(dens(1) * 4);
    }
  });
});

// ---------------------------------------------------------------------------------------------------------------------
describe('evre sonu düşüşü', () => {
  const stageUp = (r: number[]) => {
    const { w, e } = holdWorld('gunship');
    let i = 0;
    (w as unknown as { phaseRng: { next: () => number } }).phaseRng = { next: () => r[i++ % r.length]! };
    const before = w.pickups.length;
    strike(w, e, ...partPos(e, partIdx(e, 'cannon')), 1e4); // kanon yok olur, evre 1 sürer
    strike(w, e, ...partPos(e, partIdx(e, 'pod_l')), 1e4); // evre 1 -> 2
    expect(e.stage).toBe(2);
    return w.pickups.slice(before);
  };
  it('zar BOSS_PHASE_DROP_CHANCE altındaysa evre bitince bir pickup düşer; tür 5 türe eşit bölünür, mıknatıs yok', () => {
    expect(BOSS_PHASE_DROP_CHANCE).toBe(0.05);
    expect(PHASE_DROP_KINDS).not.toContain('magnet');
    expect(stageUp([0, 0]).map((p) => p.kind)).toEqual(['weapon']);
    expect(stageUp([0.049, 0.99]).map((p) => p.kind)).toEqual(['pierce']);
    expect(stageUp([0.04, 3 / 5 + 0.01]).map((p) => p.kind)).toEqual(['power']);
  });
  it('zar BOSS_PHASE_DROP_CHANCE ve üstündeyse düşmez', () => {
    expect(stageUp([0.05, 0])).toHaveLength(0);
  });
});

describe('evre geçişi', () => {
  it('can %75 sınırında hasar kesilir: evre 2, bossPhase(stage) bir kez, 1,8 sn dokunulmazlık (hasar işlemez); sonra hasar yeniden işler', () => {
    const { w, e } = holdWorld('gunship');
    const cannon = partIdx(e, 'cannon');
    const podL = partIdx(e, 'pod_l');
    strike(w, e, ...partPos(e, cannon), 1e4); // kanon yok olur: hp %75'in üstünde kalır
    expect(e.stage).toBe(1);
    expect(e.hp).toBeGreaterThan(e.maxHp * 0.75);
    // pod_l'ye büyük vuruş: yalnız evre sınırına kadar işler, artan hasar silinir
    strike(w, e, ...partPos(e, podL), 1e4);
    expect(e.hp).toBeCloseTo(e.maxHp * 0.75, 9);
    expect(e.parts![podL]!.alive, 'sınırdaki parça yok olmadı').toBe(true);
    expect(e.stage).toBe(2);
    expect(e.phaseInvuln).toBeCloseTo(1.8, 9);
    const ph = evs(w, 'bossPhase').filter((x) => x.phase === 'stage');
    expect(ph).toHaveLength(1);
    expect(ph[0]).toMatchObject({ uid: e.uid, enemy: 'gunship', stage: 2, dur: 1.8 });
    // dokunulmazlık: hasar yok, parça canı değişmez
    const hp = e.hp;
    const podHp = e.parts![podL]!.hp;
    strike(w, e, ...partPos(e, podL), 1e4);
    expect(e.hp).toBe(hp);
    expect(e.parts![podL]!.hp).toBe(podHp);
    expect(w.bossTarget()).toMatchObject({ stage: 2 });
    expect(w.bossTarget()!.invuln).toBeGreaterThan(1);
    // süre dolunca hasar işler (parça yok olur)
    for (let i = 0; i < 60 * 2; i++) w.step(idle);
    expect(e.phaseInvuln).toBe(0);
    expect(w.bossTarget()!.invuln).toBe(0);
    strike(w, e, ...partPos(e, podL), 1e4);
    expect(e.parts![podL]!.alive).toBe(false);
  });

  it('can %45 sınırı: evre 3; geçiş sırasında boss ateş etmez ve atış sayaçları nefes payıyla ertelenir', () => {
    const { w, e } = holdWorld('bomber', 2);
    const floor = e.maxHp * 0.45;
    // evre 2 sınırına kadar çekirdekten götür (testte doğrudan): bir sonraki vuruş sınırı aşar
    e.hp = floor + 3;
    const part = partIdx(e, 'turret_top');
    strike(w, e, ...partPos(e, part), 50);
    expect(e.hp).toBeCloseTo(floor, 9);
    expect(e.stage).toBe(3);
    expect(evs(w, 'bossPhase').filter((x) => x.phase === 'stage' && x.stage === 3)).toHaveLength(1);
    for (let k = 0; k < e.weapons!.length; k++) {
      const wd = e.def.weapons![k]!;
      expect(e.weapons![k]!.cd, `silah ${k}`).toBeGreaterThanOrEqual(1.8 + 0.9 + (wd.delay ?? 1) * 0.4 - 1e-9);
    }
    // dokunulmazlıkta ateş yok
    w.events = [];
    let fired = 0;
    for (let i = 0; i < 60 * 1.7; i++) {
      w.step(idle);
      fired += evs(w, 'enemyFire').length;
    }
    expect(fired).toBe(0);
  });

  it('evre 3\'te sınır yok: boss ölür (kill olayı); oneShot sınırı atlar', () => {
    const { w, e } = holdWorld('frigate', 3);
    e.hp = 2;
    strike(w, e, ...partPos(e, 0), 5);
    expect(e.hp).toBeLessThanOrEqual(0);
    expect(evs(w, 'kill').map((k) => k.enemy)).toEqual(['frigate']);
    const h2 = holdWorld('frigate', 1);
    (h2.w as unknown as { opts: { oneShot: boolean } }).opts.oneShot = true;
    strike(h2.w, h2.e, ...partPos(h2.e, 0), 0.1);
    expect(h2.e.hp).toBeLessThanOrEqual(0);
  });

  it('dışarıdan eşiğin altına çekilmiş boss ilk hasarda evreyi ilerletir', () => {
    const { w, e } = holdWorld('sub_boss');
    e.hp = e.maxHp * 0.5;
    strike(w, e, ...partPos(e, 0), 1);
    expect(e.stage).toBe(2);
    expect(e.phaseInvuln).toBeGreaterThan(0);
  });

  it('evre silahı kapıları: evre 2 silahı (from) 1. evrede susar, 2. evrede ateş eder; down silahı parça kırılana dek susar', () => {
    for (const id of ['frigate', 'gunship', 'siege_tank']) {
      const def = enemyById(id);
      const fromIdx = def.weapons!.flatMap((x, i) => (x.from === 2 ? [i] : []));
      const downIdx = def.weapons!.flatMap((x, i) => (x.down !== undefined ? [i] : []));
      expect(fromIdx.length, id).toBeGreaterThan(0);
      const run = (stage: 1 | 2): Set<number> => {
        const { w, e } = holdWorld(id, stage);
        const fired = new Set<number>();
        for (let i = 0; i < 60 * 40; i++) {
          refill(e);
          e.stage = stage;
          w.player.x = FIELD.halfW - 1;
          w.step(idle);
          for (const ev of evs(w, 'enemyFire')) fired.add(ev.weapon);
        }
        return fired;
      };
      const s1 = run(1);
      const s2 = run(2);
      for (const i of fromIdx) expect(s1.has(i), `${id} w${i} evre 1`).toBe(false);
      expect(fromIdx.some((i) => s2.has(i)), `${id} evre 2`).toBe(true);
      for (const i of downIdx) expect(s2.has(i), `${id} down w${i} parça sağlamken`).toBe(false);
    }
  });

  it('atış aralığı evreyle kısalır: evre 1 / 2 / 3 -> x1 / x0,86 / x0,72', () => {
    const ring = 3; // gunship parçasız halka: interval 5
    const cd = (stage: 1 | 2 | 3): number => {
      const { w, e } = holdWorld('gunship', stage);
      for (let i = 0; i < 60 * 60; i++) {
        refill(e);
        e.stage = stage;
        w.player.x = FIELD.halfW - 1;
        w.events = [];
        w.step(idle);
        if (evs(w, 'enemyFire').some((f) => f.weapon === ring)) return e.weapons![ring]!.cd;
      }
      throw new Error('halka ateş etmedi');
    };
    const base = cd(1);
    expect(base).toBeGreaterThan(5 - 0.05);
    expect(cd(2)).toBeGreaterThan(5 * 0.86 - 0.05);
    expect(cd(2)).toBeLessThanOrEqual(5 * 0.86 + 1e-9);
    expect(cd(3)).toBeGreaterThan(5 * 0.72 - 0.05);
    expect(cd(3)).toBeLessThanOrEqual(5 * 0.72 + 1e-9);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
describe('çekirdek zırhı', () => {
  it('parçalar ayaktayken çekirdek dairesine isabet armor x hasar verir; mermi orada patlar, hasarı hizasındaki arkadaki parçaya da işler', () => {
    const { w, e } = holdWorld('destroyer');
    const hp0 = e.hp;
    const parts0 = sumParts(e);
    const [cx, cz] = corePos(e);
    const b = strike(w, e, cx, cz, 10);
    expect(e.def.armor).toBe(0.35);
    expect(hp0 - e.hp).toBeCloseTo(10 * 0.35 + 10, 9);
    expect(parts0 - sumParts(e)).toBeCloseTo(10, 9);
    expect(b.life).toBe(0);
    // güverteden geçen (parçaya ve çekirdeğe değmeyen) mermi hasar vermez
    const hp1 = e.hp;
    strike(w, e, e.x + 5, e.z + 9, 10);
    expect(e.hp).toBe(hp1);
  });

  it('çekirdek, parçalar ayaktayken arkasındaki parçayı gölgelemez: çekirdekte patlayan mermi kıç tarete de tam hasar verir', () => {
    const { w, e } = holdWorld('frigate');
    const stern = partIdx(e, 'turret_stern');
    const hp = e.parts![stern]!.hp;
    const b = strike(w, e, ...corePos(e), 5);
    expect(e.parts![stern]!.hp).toBeCloseTo(hp - 5, 9);
    expect(b.life).toBe(0);
  });

  it('parça düştükçe zırh açılır: armor + (1 - armor) x düşen/toplam; çekirdek fazında tam hasar', () => {
    const { w, e } = holdWorld('gunship', 3);
    const n = e.def.parts!.length;
    const armor = e.def.armor!;
    const probe = (): number => {
      const hp = e.hp;
      strike(w, e, ...corePos(e), 10);
      w.bullets = []; // çekirdekten geçen mermi sürer: sonraki ölçümü etkilemesin
      return (hp - e.hp) / 10;
    };
    expect(probe()).toBeCloseTo(armor, 9);
    strike(w, e, ...partPos(e, 0), 1e4);
    expect(probe()).toBeCloseTo(armor + ((1 - armor) * 1) / n, 9);
    strike(w, e, ...partPos(e, 1), 1e4);
    expect(probe()).toBeCloseTo(armor + ((1 - armor) * 2) / n, 9);
    strike(w, e, ...partPos(e, 2), 1e4);
    expect(e.core).toBe(true);
    const hp = e.hp;
    strike(w, e, e.x, e.z, 4);
    expect(hp - e.hp).toBe(4);
  });

  it('parçalar bitene dek çekirdek canının %30\'u korunur: çekirdeğe ne kadar vurulsa da çekirdek fazı yaşanır', () => {
    const { w, e } = holdWorld('bomber', 3);
    const partMax = e.parts!.reduce((a, p) => a + p.maxHp, 0);
    const coreMax = e.maxHp - partMax;
    for (let i = 0; i < 400; i++) strike(w, e, ...corePos(e), 50);
    expect(e.parts!.some((p) => p.alive)).toBe(true);
    expect(e.hp - sumParts(e)).toBeGreaterThanOrEqual(coreMax * 0.3 - 1e-9);
    expect(e.hp - sumParts(e)).toBeLessThan(coreMax * 0.3 + 1);
    expect(e.hp).toBeGreaterThan(0);
    expect(e.core).toBe(false);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
describe('parça kırılınca boss tepki verir', () => {
  it('öfke süresi başlar (tempo x0,72), kalan silahlar çabuk karşılık verir, sıradaki hareket atılma/dalış olur', () => {
    const { w, e } = holdWorld('bomber', 3);
    expect(e.rageT ?? 0).toBe(0);
    strike(w, e, ...partPos(e, partIdx(e, 'turret_wing_l')), 1e4);
    expect(e.rageT).toBeGreaterThan(3);
    expect(e.mv?.prefer).toBe(true);
    e.def.weapons!.forEach((_, k) => expect(e.weapons![k]!.cd, `silah ${k}`).toBeLessThanOrEqual(0.7 + k * 0.12 + 1e-9));
    // hareket: en geç 0,5 sn sonra bir atılma/dalış başlar ve uyarı olayı çıkar
    w.events = [];
    let kind: string | undefined;
    for (let i = 0; i < 60 * 3 && !kind; i++) {
      w.step(idle);
      kind = e.mv?.kind !== 'idle' ? e.mv?.kind : undefined;
    }
    expect(['charge', 'dive']).toContain(kind);
    expect(evs(w, 'bossWarn').some((x) => x.kind === kind)).toBe(true);
    // öfke söner
    for (let i = 0; i < 60 * 4; i++) {
      refill(e);
      e.stage = 3;
      w.step(idle);
    }
    expect(e.rageT).toBe(0);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
/** boş harita + tek (boss ya da değil) hover düşman: ekrana göre pinli; yalnız silah davranışı ölçülür */
function arena(weapons: WeaponDef[], opts: { boss?: boolean; escape?: boolean } = {}): { w: World; e: Enemy; step: (input?: InputFrame) => void } {
  const map: MapDef = { ...mapById('1-1'), length: 5000, spawns: [], tuning: NEUTRAL };
  const w = new World(map, 'tb2', { god: true, noEscapeCheck: !opts.escape });
  const def: EnemyDef = { ...enemyById('gunboat'), behavior: 'hover', fire: null, hp: 1e9, weapons, ...(opts.boss ? { boss: 'mini' as const } : {}) };
  const e: Enemy = {
    uid: 900, def, aim: Math.PI, x: -4, y: 0, z: w.scroll + 25, hp: 1e9, maxHp: 1e9, t: 0, baseX: -4, phase: 0, vx: 0, vz: 0, hx: 0, hz: -1,
    fireCd: 0, pattern: 'sea', hitFlash: 1, yaw: 0, weapons: weapons.map((x) => ({ cd: x.delay ?? 0, burstLeft: 0, burstAngle: 0, salvo: 0 })),
    bossState: opts.boss ? 'hold' : undefined, stage: opts.boss ? 1 : undefined,
  };
  w.enemies.push(e);
  const step = (input: InputFrame = idle): void => {
    e.x = -4;
    e.z = w.scroll + 25;
    e.yaw = 0;
    w.step(input);
  };
  return { w, e, step };
}
const gun = (o: Partial<WeaponDef>): WeaponDef => ({ at: [0, 0], interval: 6, speed: 4, damage: 5, pattern: 'aimed', delay: 0.2, ...o });
function runUntilSalvo(a: ReturnType<typeof arena>, n = 1): void {
  for (let i = 0; i < 60 * 30 && a.w.fireStats.salvos < n; i++) a.step();
}
const aimAt = (w: World, e: Enemy): number => Math.atan2(w.player.x - e.x, w.player.z - e.z);

describe('yeni kalıplar', () => {
  it('sweep: shots mermi, açı arc boyunca baştan sona taranır (merkez oyuncuya kilitli), burstGap aralığıyla rezerve; sonraki salvoda yön tersine döner', () => {
    const n = 9;
    const arc = 1.3;
    const gap = 0.1;
    const a = arena([gun({ pattern: 'sweep', shots: n, arc, burstGap: gap, speed: 6, interval: 6 })]);
    runUntilSalvo(a);
    const { w, e } = a;
    const f0 = w.frame;
    expect(w.enemyBullets).toHaveLength(1);
    expect(w.reservedShots).toHaveLength(n - 1);
    const aim = aimAt(w, e);
    expect(Math.abs(wrap(angleOf(w.enemyBullets[0]!) - (aim - arc / 2)))).toBeLessThan(0.06);
    const rs = [...w.reservedShots];
    let prev = angleOf(w.enemyBullets[0]!);
    for (let k = 0; k < rs.length; k++) {
      const ang = angleOf(rs[k]!.bullet);
      expect(wrap(ang - prev), `k=${k + 1}`).toBeGreaterThan(0); // aynı yönde tarar
      expect(rs[k]!.at - f0, `k=${k + 1}`).toBe(Math.max(k + 1, Math.round(((k + 1) * gap) / DT)));
      prev = ang;
    }
    expect(Math.abs(wrap(prev - (aim + arc / 2)))).toBeLessThan(0.06);
    // ikinci salvo ters yönde
    const salvo0 = w.fireStats.salvos;
    for (let i = 0; i < 60 * 12 && w.fireStats.salvos === salvo0; i++) a.step();
    const first = w.enemyBullets[w.enemyBullets.length - 1]!;
    expect(wrap(angleOf(first) - (aimAt(w, e) + arc / 2))).toBeLessThan(0.06);
  });

  it('flank: her turda 3 mermi (merkez nişanlı + iki kanat dışa açılır), kanat origini namlunun side kadar yanında; tur burstGap aralığıyla', () => {
    const n = 3;
    const side = 1.4;
    const spread = 0.17;
    const a = arena([gun({ pattern: 'flank', shots: n, side, spread, burstGap: 0.18, speed: 8, interval: 6 })]);
    runUntilSalvo(a);
    const { w, e } = a;
    expect(w.enemyBullets).toHaveLength(3);
    expect(w.reservedShots).toHaveLength(3 * (n - 1));
    const aim = aimAt(w, e);
    const [c, l, r] = w.enemyBullets as [Bullet, Bullet, Bullet];
    expect(Math.abs(wrap(angleOf(c) - aim))).toBeLessThan(1e-9);
    expect(wrap(angleOf(l) - (aim - spread))).toBeCloseTo(0, 9);
    expect(wrap(angleOf(r) - (aim + spread))).toBeCloseTo(0, 9);
    // (mermiler doğdukları karede bir adım ilerler: yanal fark ~0,02 kayar)
    expect(c.x - l.x).toBeCloseTo(side, 1);
    expect(r.x - c.x).toBeCloseTo(side, 1);
  });

  it('ring gapArc: oyuncu yönünde (salvoda bir yana hafif kayık) gapArc genişliğinde mermisiz dilim kalır; mermi sayısı eksilir', () => {
    const shots = 14;
    const gapArc = 0.9;
    const a = arena([gun({ pattern: 'ring', shots, gapArc, speed: 3.4, interval: 6 })]);
    runUntilSalvo(a);
    const { w, e } = a;
    const aim = aimAt(w, e);
    const center = aim + 0.14; // ilk salvo: +0,14 kayık
    expect(w.enemyBullets.length).toBeLessThan(shots);
    expect(w.enemyBullets.length).toBeGreaterThanOrEqual(shots - Math.ceil((gapArc / (Math.PI * 2)) * shots) - 1);
    for (const b of w.enemyBullets) expect(Math.abs(wrap(angleOf(b) - center)), 'boşlukta mermi yok').toBeGreaterThanOrEqual(gapArc / 2 - 1e-9);
    // boşluk gerçekten var: en az bir ardışık mermi çifti arası >= gapArc
    const angs = w.enemyBullets.map(angleOf).sort((p, q) => p - q);
    let widest = wrap(angs[0]! + Math.PI * 2 - angs[angs.length - 1]!);
    for (let i = 1; i < angs.length; i++) widest = Math.max(widest, angs[i]! - angs[i - 1]!);
    expect(widest).toBeGreaterThanOrEqual(gapArc - 1e-9);
  });

  it('spiral flip: dönüş yönü her salvoda tersine döner', () => {
    const a = arena([gun({ pattern: 'spiral', arms: 2, shots: 4, turn: 0.4, burstGap: 0.1, flip: true, speed: 3.6, interval: 3, delay: 0.1 })]);
    const turnOf = (): number => {
      // salvonun atışları: ilk mermi + rezerve k=1 mermisi (aynı kol): açı farkı turn x yön
      const first = angleOf(a.w.enemyBullets[a.w.enemyBullets.length - 2]!);
      const second = angleOf(a.w.reservedShots[0]!.bullet);
      return wrap(second - first);
    };
    runUntilSalvo(a, 1);
    const t0 = turnOf();
    runUntilSalvo(a, 2);
    // yeni salvo başlangıcında rezerve kuyruğu yeniden dolar: kuyruğun başı ikinci salvonun k=1 mermisi
    const t1 = (() => {
      const q = a.w.reservedShots.filter((r) => r.at > a.w.frame);
      const bl = a.w.enemyBullets[a.w.enemyBullets.length - 2]!;
      return wrap(angleOf(q[0]!.bullet) - angleOf(bl));
    })();
    expect(Math.sign(t0)).toBe(1);
    expect(Math.sign(t1)).toBe(-1);
  });

  it('mine: shots gecikmeli patlama (blast tehlikesi) oyuncunun çevresine dizilir; patlamalar gap arayla kademeli, uyarı >= 0,9 sn; kaçış denetimi açıkken en az biri kurulur', () => {
    const n = 3;
    const spread = 3.8;
    const a = arena([gun({ pattern: 'mine', shots: n, spread, radius: 2.1, warn: 1.3, gap: 0.35, speed: 0, interval: 9 })], { boss: true, escape: true });
    const { w } = a;
    w.player.x = 1;
    for (let i = 0; i < 60 * 5 && w.hazards.length === 0; i++) a.step();
    expect(w.hazards.length).toBeGreaterThanOrEqual(1);
    expect(w.hazards.length).toBeLessThanOrEqual(n);
    const hs = [...w.hazards].sort((p, q) => p.onAt - q.onAt) as Array<Hazard & { kind: 'blast' }>;
    for (const h of hs) {
      expect(h.kind).toBe('blast');
      expect(h.r).toBeCloseTo(2.1, 9);
      expect(h.onAt - h.warnAt, 'uyarı süresi').toBeGreaterThanOrEqual(Math.round(1.3 / DT) - 1);
    }
    for (let i = 1; i < hs.length; i++) expect(hs[i]!.onAt - hs[i - 1]!.onAt).toBeGreaterThanOrEqual(Math.round(0.35 / DT));
    // oyuncuya isabet: uyarı bitince daire içindeyse hasar; kaçan oyuncu (patlama dairelerinin dışı) hasar almaz
    expect(a.w.player.hp).toBe(a.w.player.maxHp);
  });

  it('mine (kaçış denetimi kapalı): tam shots mayın, x = oyuncu + (m - (n-1)/2) x spread', () => {
    const n = 3;
    const spread = 3.8;
    const a = arena([gun({ pattern: 'mine', shots: n, spread, radius: 2.1, warn: 1.3, gap: 0.35, speed: 0, interval: 9 })], { boss: true });
    const { w } = a;
    w.player.x = 1;
    for (let i = 0; i < 60 * 5 && w.hazards.length === 0; i++) a.step();
    expect(w.hazards).toHaveLength(n);
    const xs = w.hazards.map((h) => h.x);
    for (let m = 0; m < n; m++) expect(xs[m]!).toBeCloseTo(w.player.x + (m - (n - 1) / 2) * spread, 6);
  });

  it('warn: büyük saldırıdan önce bossWarn olayı çıkar, mermiler uyarı süresi dolana dek atılmaz', () => {
    const warn = 1;
    const a = arena([gun({ pattern: 'ring', shots: 12, warn, speed: 3.4, interval: 8, delay: 0.5 })], { boss: true });
    const { w } = a;
    let warnAt = -1;
    let fireAt = -1;
    for (let i = 0; i < 60 * 6 && fireAt < 0; i++) {
      a.step();
      if (warnAt < 0 && evs(w, 'bossWarn').length > 0) {
        warnAt = i;
        const ev = evs(w, 'bossWarn')[0]!;
        expect(ev).toMatchObject({ kind: 'weapon', pattern: 'ring', weapon: 0, warn: 1, enemy: 'gunboat' });
      }
      if (w.enemyBullets.length > 0 && fireAt < 0) fireAt = i;
    }
    expect(warnAt).toBeGreaterThanOrEqual(0);
    expect(fireAt - warnAt).toBeGreaterThanOrEqual(Math.round(warn / DT) - 1);
    expect(fireAt - warnAt).toBeLessThanOrEqual(Math.round(warn / DT) + 3);
    // ikinci salvo da yeniden uyarılır
    let second = 0;
    for (let i = 0; i < 60 * 12 && second < 1; i++) {
      a.step();
      second += evs(w, 'bossWarn').length;
    }
    expect(second).toBe(1);
  });
});

describe('yeni kalıplar adil: kaçan bot 2. ve 3. evrede isabet almaz', () => {
  for (const id of ['frigate', 'destroyer', 'gunship', 'bomber', 'bomber_heavy', 'siege_tank', 'sub_boss'] as const) {
    for (const stage of [2, 3] as const) {
      it(`${id} evre ${stage}: 25 sn, isabet 0, kaçış hiç kapanmaz`, () => {
        const map = bossMap(id);
        const w = new World(map, 'tb2', {});
        let e: Enemy | undefined;
        for (let i = 0; i < 60 * 90 && e?.bossState !== 'hold'; i++) {
          w.player.hp = w.player.maxHp;
          w.step(dodge(w, 0));
          e = w.enemies.find((x) => x.def.id === id);
        }
        expect(e?.bossState).toBe('hold');
        const p = w.player;
        let hits = 0;
        let closed = 0;
        let fired = 0;
        const idxs = new Set(e!.def.weapons!.flatMap((x, i) => (x.from === stage || (stage === 3 && x.from === 2) ? [i] : [])));
        for (let f = 0; f < 60 * 25; f++) {
          refill(e!);
          e!.stage = stage;
          p.hp = p.maxHp;
          p.invuln = 0;
          const b = botInput(w);
          w.step(dodge(w, p.x + b.axisX * 4));
          // dalış temasını da kaçan bot göz önünde bulundurmaz: yalnız mermi/tehlike hasarı sayılır
          if (p.hp < p.maxHp && !(e!.mv?.kind === 'dive' || e!.mv?.kind === 'charge')) hits++;
          for (const ev of w.events) if (ev.type === 'enemyFire' && idxs.has(ev.weapon)) fired++;
          if (f % 3 === 0 && !w.escapeOpen([], undefined, 0, 0)) closed++;
        }
        expect(fired, 'evre kalıbı atıldı').toBeGreaterThan(0);
        expect(hits).toBe(0);
        expect(closed).toBe(0);
      });
    }
  }
});

// ---------------------------------------------------------------------------------------------------------------------
/** hold evresinde `frames` kare izler; her karede boss canlandırılır (evre 1) ve oyuncu kenarda durur */
function watch(id: string, frames: number, stage: 1 | 2 | 3 = 1): { w: World; e: Enemy; log: Array<{ t: number; x: number; z: number; vx: number; yaw: number; kind: string }> } {
  const { w, e } = holdWorld(id, stage);
  const log: Array<{ t: number; x: number; z: number; vx: number; yaw: number; kind: string }> = [];
  for (let i = 0; i < frames; i++) {
    refill(e);
    e.stage = stage;
    w.player.x = FIELD.halfW - 1;
    w.step(idle);
    log.push({ t: w.time, x: e.x, z: e.z - w.scroll, vx: e.vx, yaw: e.yaw ?? 0, kind: e.mv?.kind ?? 'yok' });
  }
  return { w, e, log };
}

describe('boss hareketi', () => {
  it('hava boss\'u: yana kayar, dalış yapar ve geri çekilir; dz hiçbir kare bekleme çizgisinden uzaklaşma sınırını aşmaz; hız sürekli (kare başına sıçrama yok)', () => {
    const def = enemyById('gunship');
    const want = FIELD.maxDz + def.hold!;
    const { w, log } = watch('gunship', 60 * 60);
    const dzMin = Math.min(...log.map((l) => l.z - want));
    const dzMax = Math.max(...log.map((l) => l.z - want));
    // dalış oyuncunun yerine kadar iner, ötesine geçmez
    const reach = want - (w.player.z - w.scroll);
    expect(dzMin).toBeLessThanOrEqual(-reach + 0.5);
    expect(dzMin).toBeGreaterThanOrEqual(-reach - 0.5);
    expect(dzMax).toBeLessThanOrEqual(1 + 1e-6); // geri çekilme (windup) <= 1
    expect(log.some((l) => l.kind === 'dive')).toBe(true);
    expect(log.some((l) => l.kind === 'slide')).toBe(true);
    expect(log.at(-1)!.kind).not.toBe('yok');
    const xs = log.map((l) => l.x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(5);
    // süreklilik: yanal hız kare başına en çok 0,4 birim/sn değişir; z (dalış tepe hızı ~23 birim/sn) kare başına en çok 0,42 birim
    for (let i = 2; i < log.length; i++) {
      expect(Math.abs(log[i]!.vx - log[i - 1]!.vx), `kare ${i}`).toBeLessThan(0.4);
      expect(Math.abs(log[i]!.z - log[i - 1]!.z), `kare ${i}`).toBeLessThan(0.42);
    }
  });

  for (const id of ['gunship', 'bomber', 'bomber_heavy', 'heavy_lifter', 'ace_fighter', 'water_bomber']) {
    for (const stay of [true, false]) {
      it(`${id}: dalış ${stay ? 'yerinde duran oyuncuya çarpar' : 'uyarıda yana çekilen oyuncuya değmez'}`, () => {
        const { w, e } = holdWorld(id);
        (w as unknown as { opts: { god?: boolean } }).opts.god = false;
        const p = w.player;
        let lock: number | undefined;
        let hits = 0;
        for (let i = 0; i < 60 * 40; i++) {
          refill(e);
          p.hp = p.maxHp;
          const mv = e.mv!;
          const dive = mv.kind === 'dive' || mv.kind === 'charge';
          if (!dive && lock !== undefined) break;
          if (dive) lock ??= mv.toX;
          // kaçış: gerçek girdiyle yana (uçağın kendi hızıyla)
          w.step(dive && !stay ? { ...idle, axisX: lock! > 0 ? -1 : 1 } : idle);
          if (dive) hits += evs(w, 'playerHit').filter((x) => x.cause === 'contact').length;
        }
        expect(lock).toBeDefined();
        if (stay) expect(hits).toBeGreaterThan(0);
        else expect(hits).toBe(0);
      });
    }
  }

  for (const id of ['siege_tank', 'harvester', 'walker_fortress', 'tunnel_borer', 'feller']) {
    it(`${id}: baskında oyuncuya sokulur, yaklaşırken susar, yakından ateş eder ve yerine döner`, () => {
      const { w, e } = holdWorld(id);
      // yapısız, ağaçsız açık arazi: baskın yolu hep serbest
      (w as unknown as { groundFreeAt: () => boolean }).groundFreeAt = () => true;
      let moved = 0;
      let quiet = 0;
      let close = 0;
      let raids = 0;
      let z0 = 0;
      let on = false;
      for (let i = 0; i < 60 * 60 && raids < 2; i++) {
        refill(e);
        w.player.hp = w.player.maxHp;
        const mv = e.mv!;
        if (mv.kind === 'charge' && !on) z0 = e.z;
        if (mv.kind !== 'charge' && on) {
          raids++;
          expect(Math.abs(e.z - z0)).toBeLessThan(0.6);
        }
        const before = on;
        on = mv.kind === 'charge';
        const at = (mv.wind ?? 0) + (mv.lunge ?? 0);
        const t = mv.t;
        w.step(idle);
        if (!on || !before) continue;
        moved = Math.max(moved, z0 - e.z);
        const shots = evs(w, 'enemyFire').filter((x) => x.uid === e.uid).length + evs(w, 'bossWarn').filter((x) => x.uid === e.uid && x.kind === 'weapon').length;
        // ilk karelerde görünen, uyarıdan önce namluya sürülmüş mermidir
        if (t < at - 0.05) quiet += t > 0.1 ? shots : 0;
        else close += shots;
      }
      expect(raids).toBeGreaterThan(0);
      expect(moved).toBeGreaterThan(8);
      expect(quiet).toBe(0);
      expect(close).toBeGreaterThan(0);
    });
  }

  it('dalış ve atılma öncesi bossWarn (uyarı = geri çekilme süresi), dalışta x oyuncunun uyarı anındaki x\'ine kilitlenir', () => {
    const { w, e } = holdWorld('bomber');
    w.player.x = -6;
    let warn: Ev<'bossWarn'> | undefined;
    let lockX = 0;
    for (let i = 0; i < 60 * 40 && !warn; i++) {
      refill(e);
      w.player.x = -6;
      w.step(idle);
      warn = evs(w, 'bossWarn').find((x) => x.kind === 'dive');
      if (warn) lockX = w.player.x;
    }
    expect(warn).toBeDefined();
    expect(warn!.warn).toBeGreaterThan(0.9);
    // dalışın sonunda boss, oyuncunun uyarı anındaki x'ine doğru (en çok 5,5 birim) ilerlemiş olmalı (oyuncu kıpırdamadı)
    const start = e.x;
    let maxStep = 0;
    let prev = e.x;
    for (let i = 0; i < 60 * 3.5; i++) {
      refill(e);
      w.player.x = -6;
      w.step(idle);
      maxStep = Math.max(maxStep, Math.abs(e.x - prev));
      prev = e.x;
    }
    const want = lockX - start;
    if (Math.abs(want) > 2) {
      expect(Math.sign(e.x - start)).toBe(Math.sign(want));
      expect(Math.abs(e.x - start)).toBeGreaterThan(Math.min(3, Math.abs(want) * 0.5));
    }
    expect(maxStep, 'sert yanal atılma yok (kare başına birim)').toBeLessThan(0.2);
  });

  it('gemi: dönüşlü manevra (turn) pruvayı yatırır; kavis boyunca hız ve yaw sürekli, pruva her zaman oyuncu tarafında', () => {
    const { log } = watch('frigate', 60 * 70);
    expect(log.some((l) => l.kind === 'turn')).toBe(true);
    const maxDev = Math.max(...log.map((l) => Math.abs(l.yaw - BOAT_YAW_DOWN)));
    expect(maxDev).toBeGreaterThan(BOAT_YAW_CLAMP + 0.02); // yalnız hız yatışını aşan dönüş var
    expect(maxDev).toBeLessThanOrEqual(BOAT_YAW_CLAMP + enemyById('frigate').maneuver!.yaw! + 0.15);
    for (let i = 1; i < log.length; i++) {
      expect(Math.cos(log[i]!.yaw), `kare ${i}`).toBeLessThan(0);
      expect(Math.abs(log[i]!.yaw - log[i - 1]!.yaw), `kare ${i}`).toBeLessThan(0.05);
    }
    const xs = log.map((l) => l.x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(2);
  });

  it('kara boss\'u (kuşatma tankı): yana kayar ve öne atılıp geri çekilir; kıyı/alan payı korunur', () => {
    const def = enemyById('siege_tank');
    const { log } = watch('siege_tank', 60 * 60);
    const zs = log.slice(60).map((l) => l.z);
    const base = zs[0]!;
    // atılma: önü yapı/ağaçla kapalıysa tank engele kadar ilerler (bu zeminde ~1,8 birim); engelsiz yol dz'nin tamamıdır
    expect(Math.min(...zs)).toBeLessThanOrEqual(base - Math.min(def.maneuver!.dz! * 0.7, 1.5));
    expect(Math.max(...log.map((l) => Math.abs(l.x)))).toBeLessThanOrEqual(FIELD.halfW - def.radius + 1e-6);
    expect(log.some((l) => l.kind === 'charge')).toBe(true);
  });

  it('ışın (beam) uyarısı/etkin süresince hareket donar (x ve ofsetler değişmez)', () => {
    const { w, e } = holdWorld('bomber_heavy', 3);
    // çekirdek fazı: ışın silahı açılır
    for (const s of e.parts!) {
      s.hp = 0;
      s.alive = false;
    }
    e.core = true;
    let h: Hazard | undefined;
    for (let i = 0; i < 60 * 40 && !h; i++) {
      e.hp = e.maxHp;
      w.player.x = 0;
      w.step(idle);
      h = w.hazards.find((x) => x.kind === 'beam');
    }
    expect(h).toBeDefined();
    const x0 = e.x;
    const mv0 = e.mvX;
    for (let g = 0; g < 600 && w.frame <= h!.offAt; g++) {
      e.hp = e.maxHp;
      w.player.x = 0;
      w.step(idle);
      if (w.frame <= h!.offAt) {
        expect(e.x).toBeCloseTo(x0, 9);
        expect(e.mvX).toBe(mv0);
      }
    }
  });

  it('boss hareketi deterministik: aynı harita, aynı girdi, aynı iz', () => {
    const a = watch('bomber', 60 * 25).log.map((l) => `${l.x.toFixed(6)}:${l.z.toFixed(6)}`).join(',');
    const b = watch('bomber', 60 * 25).log.map((l) => `${l.x.toFixed(6)}:${l.z.toFixed(6)}`).join(',');
    expect(a).toBe(b);
  });

  it('salvoGap: aynı karede hazır olan birden fazla boss silahı mermi duvarı örmek yerine kademeli ateşler', () => {
    const { w, e } = holdWorld('frigate', 1);
    // ilk 4 silahı aynı anda hazır et
    for (let k = 0; k < 4; k++) e.weapons![k]!.cd = 0;
    e.salvoGap = 0;
    e.volleyT = 0;
    w.events = [];
    w.step(idle);
    const firstFrameFires = evs(w, 'enemyFire').length;
    expect(firstFrameFires).toBeLessThanOrEqual(1);
    expect(e.salvoGap).toBeGreaterThan(0);
  });
});
