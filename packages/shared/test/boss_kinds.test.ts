import { describe, expect, it } from 'vitest';
import { runMap } from './escape.helpers';
import {
  DECOR_CHUNK_L,
  FIELD,
  GROUND_PAIR_PAD,
  GROUND_SHORE_PAD,
  GROUND_STRUCT_PAD,
  LANDMARK_MAX_R,
  LANDMARK_SPILL,
  SCROLL_SPEED,
  World,
  chunkLandmarks,
  enemyById,
  groundBodyRadius,
  landDist,
  mapById,
  onScreen,
  type EnemyDef,
  type InputFrame,
  type Landmark,
  type MapDef,
  type MapTuning,
  type SpawnEvent,
  type WorldEvent,
} from '../src';

/** hava (hover) ve kara (ground) boss'ları: gemi dışı boss türlerinin ortak boss kuralları (bekleme çizgisi, yön, ateş, puan, kaydırma) */
const NEUTRAL: MapTuning = { hp: 1, fireInterval: 1, bulletSpeed: 1, easeIn: 1, easeLen: 1 };
const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const DT = 1 / 60;
const TOL = 1e-6;
type FireEv = Extract<WorldEvent, { type: 'enemyFire' }>;

const IDS = ['gunship', 'bomber', 'bomber_heavy', 'siege_tank'] as const;
type BossId = (typeof IDS)[number];

const wrap = (a: number) => {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
};

/** boss tek başına (ground: kara şeridi olan 2-1 zemini); `extra` ek doğuşlar (başka kara birimleri) */
function mapWith(id: string, length = 10, extra: SpawnEvent[] = [], base = '2-1'): MapDef {
  const m = mapById(base);
  // kıyı tüm sahanın solunda: alan boyunca geniş kara (kara boss'u doğar); ada ve bölüm kayması yok; dekor (ev, kayalık) haritanınki kalır
  const theme = { ...m.theme, coast: { offset: -16, amp: 0.3, freq: 1, phase: 0 } };
  return { ...m, theme, terrain: undefined, length, spawns: [{ at: 0, enemy: id, pattern: 'line', count: 1, x: 0 }, ...extra], tuning: NEUTRAL };
}

interface Obs {
  def: EnemyDef;
  /** hold evresinde geçen kare sayısı */
  holdFrames: number;
  /** hold evresi (ground: kaydırma durduktan sonra) bekleme çizgisine göre ekran z'si aralığı */
  relMin: number;
  relMax: number;
  /** hold sırasında gövde (merkez + yarıçap uçları) ekranda değilse kare sayısı */
  offscreen: number;
  /** hold sırasında alan sınırı: en büyük |x| + yarıçap */
  edgeMax: number;
  /** hold sırasında yön: en büyük hz (<= -0.97 beklenir), yaw'ın PI'dan en büyük sapması */
  hzMax: number;
  yawDevMax: number;
  /** hold sırasında yanal aralık (süzülme) */
  xLo: number;
  xHi: number;
  /** hold sırasında bossTarget yok olan kare */
  noTarget: number;
  /** hold sırasındaki ateş olayları ve namlu ofseti yönü ihlalleri (|at.z| >= 2 olan silahta namlu, gövdenin oyuncu/uzak tarafında değil) */
  fireHold: number;
  muzzleBad: string[];
  /** leave başladıktan 0.7 sn sonra gelen ateş olayları (final: 0 beklenir) */
  fireAfterLeave: number;
  /** leave/slide sırasında bossTarget (leave'de null beklenir) ve ekrana göre z'nin yukarı çıktığı kare */
  targetInLeave: number;
  upFrames: number;
  sawLeave: boolean;
  sawSlide: boolean;
  kills: number;
  killScore: number;
  /** boss yaşarken harita bitti mi (olmamalı) ve boss yaşarken ulaşılan en büyük mesafe */
  finishedWhileAlive: boolean;
  maxDistAlive: number;
  finished: boolean;
  cleared: boolean;
  /** kaydırma: hold başladıktan 25 kare sonra ve bitiminden 1 kare önce hız; hold boyunca mesafe artışı; hold bitiminden 60 kare sonra hız */
  ssHoldMax: number;
  distDuringHold: number;
  ssAfter: number;
}

const cache = new Map<string, Obs>();
/** boss'u ölümsüz tutup tek koşuda gözlemler (leave/slide ve harita sonuna dek) */
function observe(id: BossId): Obs {
  const hit = cache.get(id);
  if (hit) return hit;
  const def = enemyById(id);
  const w = new World(mapWith(id), 'tb2', { god: true });
  const o: Obs = {
    def, holdFrames: 0, relMin: Infinity, relMax: -Infinity, offscreen: 0, edgeMax: 0, hzMax: -Infinity, yawDevMax: 0, xLo: Infinity, xHi: -Infinity,
    noTarget: 0, fireHold: 0, muzzleBad: [], fireAfterLeave: 0, targetInLeave: 0, upFrames: 0, sawLeave: false, sawSlide: false, kills: 0, killScore: 0,
    finishedWhileAlive: false, maxDistAlive: 0, finished: false, cleared: false, ssHoldMax: 0, distDuringHold: 0, ssAfter: -1,
  };
  const ground = def.behavior === 'ground';
  let holdStart = -1;
  let distHold0 = 0;
  let leaveAt = -1;
  let prevRel = Infinity;
  let afterFrames = -1;
  for (let i = 0; i < 60 * 240 && !w.finished; i++) {
    w.step(idle);
    const b = w.enemies.find((e) => e.def.id === id);
    if (b) b.hp = b.maxHp;
    if (b && w.finished) o.finishedWhileAlive = true;
    for (const ev of w.events) if (ev.type === 'kill') o.kills++;
    if (!b) continue;
    o.maxDistAlive = Math.max(o.maxDistAlive, w.distance);
    const rel = b.z - w.scroll;
    if (b.bossState === 'hold') {
      o.holdFrames++;
      if (holdStart < 0) {
        holdStart = i;
        distHold0 = -1;
      }
      const k = i - holdStart;
      // ground: kaydırma yavaşlarken ekran z'si ~0.5 birim oturur; kaydırma durduktan sonra ölçülür
      if (!ground || k >= 25) {
        o.relMin = Math.min(o.relMin, rel);
        o.relMax = Math.max(o.relMax, rel);
      }
      if (k === 25) {
        o.ssHoldMax = w.scrollSpeed;
        distHold0 = w.distance;
      }
      if (k > 25) o.ssHoldMax = Math.max(o.ssHoldMax, w.scrollSpeed);
      const r = def.radius;
      for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]] as const) if (!onScreen(b.x + dx, b.y, rel + dz)) o.offscreen++;
      o.edgeMax = Math.max(o.edgeMax, Math.abs(b.x) + r);
      o.hzMax = Math.max(o.hzMax, b.hz);
      o.yawDevMax = Math.max(o.yawDevMax, Math.abs(wrap((b.yaw ?? 0) - Math.PI)));
      o.xLo = Math.min(o.xLo, b.x);
      o.xHi = Math.max(o.xHi, b.x);
      if (w.bossTarget() === null) o.noTarget++;
      for (const ev of w.events) {
        if (ev.type !== 'enemyFire') continue;
        o.fireHold++;
        const at = def.weapons![ev.weapon]!.at;
        // namlu, gövdeye göre -at[1] yönündedir (pruva = -z, oyuncu tarafı): |at[1]| >= 2 olan silahlarda işaret sınanır
        if (Math.abs(at[1]) >= 2 && Math.sign(ev.wz - ev.z) !== -Math.sign(at[1])) o.muzzleBad.push(`${ev.weapon} at.z=${at[1]} wz-z=${(ev.wz - ev.z).toFixed(2)}`);
      }
      distHold0 = distHold0 === -1 ? w.distance : distHold0;
      o.distDuringHold = w.distance - distHold0;
    } else if (b.bossState === 'leave' || b.bossState === 'slide') {
      if (leaveAt < 0) leaveAt = i;
      if (b.bossState === 'leave') {
        o.sawLeave = true;
        if (w.bossTarget() !== null) o.targetInLeave++;
        if (i - leaveAt > 42) for (const ev of w.events) if (ev.type === 'enemyFire') o.fireAfterLeave++;
      } else o.sawSlide = true;
      if (rel > prevRel + TOL) o.upFrames++;
      if (afterFrames < 0) afterFrames = 0;
    }
    if (afterFrames >= 0 && ++afterFrames === 60) o.ssAfter = w.scrollSpeed;
    prevRel = rel;
  }
  o.killScore = w.killScore;
  o.finished = w.finished;
  o.cleared = w.result?.cleared ?? false;
  cache.set(id, o);
  return o;
}

describe('hava ve kara boss tanımları (veri)', () => {
  it('gunship/bomber mini, bomber_heavy final, siege_tank mini; davranışlar hover/hover/hover/ground', () => {
    expect(enemyById('gunship')).toMatchObject({ boss: 'mini', behavior: 'hover', layer: 'air' });
    expect(enemyById('bomber')).toMatchObject({ boss: 'mini', behavior: 'hover', layer: 'air' });
    expect(enemyById('bomber_heavy')).toMatchObject({ boss: 'final', behavior: 'hover', layer: 'air' });
    expect(enemyById('siege_tank')).toMatchObject({ boss: 'mini', behavior: 'ground', layer: 'ground' });
    for (const id of IDS) {
      const d = enemyById(id);
      expect(d.hold, id).toBeGreaterThan(0);
      expect(d.holdTime, id).toBeGreaterThan(10);
      expect(d.weapons!.length, id).toBeGreaterThan(2);
      expect(d.volley, id).toBeDefined();
    }
  });
});

describe('gemi dışı boss: bekleme, yön, ateş, çıkış', () => {
  for (const id of IDS) {
    const def = enemyById(id);
    const ground = def.behavior === 'ground';

    it(`${id}: ekrana girer, holdTime boyunca bekleme çizgisinde ekranda ve alan sınırları içinde kalır, yana süzülür`, () => {
      const o = observe(id);
      expect(o.holdFrames * DT).toBeGreaterThan(def.holdTime! - 0.3);
      expect(o.holdFrames * DT).toBeLessThan(def.holdTime! + 0.3);
      const want = FIELD.maxDz + def.hold!;
      if (ground) {
        // kaydırma durmadan önceki yavaşlama payı: bekleme çizgisinin biraz altı (<= 0.6), yukarısı değil
        expect(o.relMax).toBeLessThanOrEqual(want + 0.25);
        expect(o.relMin).toBeGreaterThan(want - 0.8);
      } else {
        expect(o.relMin).toBeCloseTo(want, 6);
        expect(o.relMax).toBeCloseTo(want, 6);
      }
      expect(o.offscreen).toBe(0);
      expect(o.edgeMax).toBeLessThanOrEqual(FIELD.halfW + TOL);
      expect(o.noTarget).toBe(0);
      expect(o.xHi - o.xLo).toBeGreaterThan(ground ? 0.3 : 1);
    });

    it(`${id}: bekleme süresince yön oyuncuya dönük (hx/hz, yaw ~ PI) ve pruvadaki/kıçtaki silahın çıkış noktası doğru tarafta`, () => {
      const o = observe(id);
      expect(o.hzMax).toBeLessThanOrEqual(-0.97);
      expect(o.yawDevMax).toBeLessThanOrEqual(0.25);
      expect(o.muzzleBad).toEqual([]);
    });

    it(`${id}: bekleme süresince ateş eder${def.boss === 'final' ? ', çıkarken (leave) ateş etmez ve bossTarget vermez' : ', bekleme sonrası aşağı kayar'}`, () => {
      const o = observe(id);
      expect(o.fireHold).toBeGreaterThan(8);
      if (def.boss === 'final') {
        expect(o.sawLeave).toBe(true);
        expect(o.fireAfterLeave).toBe(0);
        expect(o.targetInLeave).toBe(0);
      } else {
        expect(o.sawSlide).toBe(true);
      }
      expect(o.upFrames).toBe(0); // çıkış evresinde ekranda hiç yukarı çıkmaz
    });

    it(`${id}: boss yaşarken harita bitmez; çıkınca (ölmeden) biter ve puan yok`, () => {
      const o = observe(id);
      expect(o.finishedWhileAlive).toBe(false);
      expect(o.finished).toBe(true);
      expect(o.cleared).toBe(true);
      expect(o.kills).toBe(0);
      expect(o.killScore).toBe(0);
      if (!ground && def.boss === 'final') expect(o.maxDistAlive).toBeGreaterThan(10 + 200); // +200 güvenlik sınırı da boss'u kesmez
    });

    it(`${id}: ${def.boss === 'mini' ? 'mini ölünce (bekleme ve çıkış evresinde) puan verir' : 'final ölünce puan verir; bekleme süresince bossTarget final'}`, () => {
      for (const when of def.boss === 'mini' ? (['hold', 'slide'] as const) : (['hold'] as const)) {
        const w = new World(mapWith(id), 'tb2', { god: true });
        let b = w.enemies.find((e) => e.def.id === id);
        for (let i = 0; i < 60 * 240 && !(b && b.bossState === when && (b.holdT ?? 0) > (when === 'hold' ? 3 : def.holdTime! + 1)); i++) {
          w.step(idle);
          b = w.enemies.find((e) => e.def.id === id);
          if (b) b.hp = b.maxHp;
        }
        expect(b?.bossState, `${id} ${when}`).toBe(when);
        if (when === 'hold') expect(w.bossTarget()?.boss).toBe(def.boss);
        const score0 = w.killScore;
        w.devKillAll();
        w.step(idle);
        expect(w.kills, `${id} ${when}`).toBe(1);
        expect(w.killScore - score0, `${id} ${when}`).toBeGreaterThanOrEqual(def.score);
        expect(w.bossTarget()).toBeNull();
        for (let i = 0; i < 5; i++) w.step(idle);
        expect(w.finished, `${id} ${when}`).toBe(true);
      }
    });
  }
});

describe('kara boss: kaydırma duruşu ve kara kuralları', () => {
  const id: BossId = 'siege_tank';

  it('bekleme süresince kaydırma hızı 0 (mesafe ilerlemez), sonra eski hızına döner', () => {
    const o = observe(id);
    expect(o.ssHoldMax).toBe(0);
    expect(o.distDuringHold).toBeLessThan(1e-9);
    expect(o.ssAfter).toBe(SCROLL_SPEED);
  });

  it('boss ölünce kaydırma hemen yeniden başlar (süre dolmasını beklemez)', () => {
    const w = new World(mapWith(id, 5000), 'tb2', { god: true });
    let b = w.enemies.find((e) => e.def.id === id);
    for (let i = 0; i < 60 * 60 && !(b && b.bossState === 'hold' && (b.holdT ?? 0) > 3); i++) {
      w.step(idle);
      b = w.enemies.find((e) => e.def.id === id);
      if (b) b.hp = b.maxHp;
    }
    expect(w.scrollSpeed).toBe(0);
    w.devKillAll();
    for (let i = 0; i < 60; i++) w.step(idle);
    expect(w.scrollSpeed).toBe(SCROLL_SPEED);
  });

  it('tamir bölgesi (holding) ile birlikte doğru çalışır: ikisinden biri tutuyorsa hız 0, ikisi de bırakınca döner', () => {
    const w = new World(mapWith(id, 5000), 'tb2', { god: true });
    let b = w.enemies.find((e) => e.def.id === id);
    for (let i = 0; i < 60 * 60 && !(b && b.bossState === 'hold' && (b.holdT ?? 0) > 3); i++) {
      w.step(idle);
      b = w.enemies.find((e) => e.def.id === id);
      if (b) b.hp = b.maxHp;
    }
    expect(w.holding).toBe(false);
    expect(w.scrollSpeed).toBe(0);
    // oyuncu hasarlı ve tamir bölgesinin içinde: bölge de kaydırmayı tutar
    const p = w.player;
    w.zones.push({ id: 9001, type: 'repair', x: p.x, y: 0, z: p.z, active: false });
    b!.holdT = enemyById(id).holdTime! - 0.05; // süre dolmak üzere
    let slideAt = -1;
    for (let i = 0; i < 60 * 3; i++) {
      p.hp = p.maxHp * 0.5;
      w.step(idle);
      if (b) b.hp = b.maxHp;
      if (slideAt < 0 && b!.bossState === 'slide') slideAt = i;
      if (slideAt >= 0) {
        expect(w.holding).toBe(true);
        expect(w.scrollSpeed).toBe(0); // boss bıraktı, bölge tutuyor
      }
    }
    expect(slideAt).toBeGreaterThanOrEqual(0);
    w.zones = [];
    for (let i = 0; i < 60; i++) w.step(idle);
    expect(w.holding).toBe(false);
    expect(w.scrollSpeed).toBe(SCROLL_SPEED);
  });

  it('her karede yapı / kıyı / başka kara birimi payı korunur (yaklaşma, bekleme, çıkış); diğer birimler boss içine girmez', () => {
    const extra: SpawnEvent[] = [{ at: 3, enemy: 'tank', pattern: 'line', count: 3, x: 0, width: 6 }];
    for (const mapId of ['2-1', '2-3']) {
      const w = new World(mapWith(id, 10, extra, mapId), 'tb2', { god: true });
      const mul = { village: w.map.theme?.decor?.village ?? 1, rocks: w.map.theme?.decor?.rocks ?? 1 };
      const lmCache = new Map<number, Landmark[]>();
      const lists = (i: number) => lmCache.get(i) ?? (lmCache.set(i, chunkLandmarks(i, mul)), lmCache.get(i)!);
      const bad: string[] = [];
      let seenBoss = 0;
      for (let i = 0; i < 60 * 200 && !w.finished; i++) {
        w.step(idle);
        const g = w.enemies.filter((e) => e.def.layer === 'ground');
        for (const e of g) {
          if (e.def.boss) {
            e.hp = e.maxHp;
            seenBoss++;
          }
          const body = groundBodyRadius(e.def.radius);
          const ld = landDist(e.x, e.z, w.terrain);
          if (ld < body + GROUND_SHORE_PAD - TOL) bad.push(`${mapId} ${e.def.id} kıyı t=${w.time.toFixed(1)} ld=${ld.toFixed(2)}`);
          if (Math.abs(e.x) > FIELD.halfW - e.def.radius + TOL) bad.push(`${mapId} ${e.def.id} alan t=${w.time.toFixed(1)} x=${e.x.toFixed(2)}`);
          const reach = body + LANDMARK_MAX_R + LANDMARK_SPILL;
          for (let c = Math.floor((e.z - reach) / DECOR_CHUNK_L); c <= Math.floor((e.z + reach) / DECOR_CHUNK_L); c++) {
            for (const lm of lists(c)) {
              if (lm.r <= 0) continue;
              if (Math.hypot(lm.cx - e.x, lm.cz - e.z) < lm.r + body + GROUND_STRUCT_PAD - TOL) bad.push(`${mapId} ${e.def.id} yapı t=${w.time.toFixed(1)} ${lm.kind}`);
            }
          }
        }
        for (let a = 0; a < g.length; a++) {
          for (let b = a + 1; b < g.length; b++) {
            const A = g[a]!;
            const B = g[b]!;
            const need = groundBodyRadius(A.def.radius) + groundBodyRadius(B.def.radius) + GROUND_PAIR_PAD;
            if (Math.hypot(A.x - B.x, A.z - B.z) < need - TOL) bad.push(`${mapId} ${A.def.id}/${B.def.id} çift t=${w.time.toFixed(1)}`);
          }
        }
      }
      expect(seenBoss, `${mapId}: boss doğdu`).toBeGreaterThan(60 * 20);
      expect(bad.slice(0, 3), mapId).toEqual([]);
      expect(w.finished, `${mapId} biter`).toBe(true);
    }
  });
});

describe('kara boss: kaçış modeli kaydırma duruşunu doğru öngörür (isabet 0)', () => {
  // hp çarpanı: 1 = bot boss'u bekleme ortasında öldürür, 6 = bekleme sonuna yakın, 60 = süre dolana dek yaşar
  for (const hp of [1, 2, 3, 6, 60]) {
    for (const shift of [-3, -1.5, 0, 1.5, 3]) {
      it(`siege_tank hp x${hp}, hedef kayması ${shift}: kaçan bot hiç isabet almaz, kaçış hiç kapanmaz`, () => {
        const map = { ...mapWith('siege_tank', 10), tuning: { ...NEUTRAL, hp } };
        const r = runMap(map, shift);
        expect(r.failures).toEqual([]);
        expect(r.fireStats.byEnemy['siege_tank']![0]).toBeGreaterThan(0);
      });
    }
  }
});

describe('boss olmayan helikopter ve tank davranışı değişmedi', () => {
  it('helikopter: yaw tanımsız (silah ofseti ham), bekleme süresi sonrası yandan çıkar', () => {
    const w = new World({ ...mapById('2-1'), length: 5000, spawns: [{ at: 0, enemy: 'helicopter', pattern: 'line', count: 1, x: 0 }], tuning: NEUTRAL }, 'tb2', { god: true });
    for (let i = 0; i < 60 * 3; i++) w.step(idle);
    const h = w.enemies.find((e) => e.def.id === 'helicopter')!;
    expect(h.yaw).toBeUndefined();
    expect(h.bossState).toBeUndefined();
    for (let i = 0; i < 60 * 25; i++) {
      w.step(idle);
      const hh = w.enemies.find((e) => e.def.id === 'helicopter');
      if (hh) hh.hp = hh.maxHp;
    }
    expect(w.enemies.some((e) => e.def.id === 'helicopter')).toBe(false); // çıktı
  });
});
