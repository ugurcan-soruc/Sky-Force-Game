import { describe, expect, it } from 'vitest';
import { refill } from './boss.helpers';
import { runMap } from './escape.helpers';
import {
  DECOR_CHUNK_L,
  FIELD,
  GROUND_PAIR_PAD,
  GROUND_SHORE_PAD,
  GROUND_STRUCT_PAD,
  LANDMARK_MAX_R,
  LANDMARK_SPILL,
  PLAYER_MIN_DZ,
  SCROLL_SPEED,
  World,
  botInput,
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
  OVERDUE_GAP,
  tierSpawns,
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
  /** holdTime'ın son üçte biri (2x..3x) boyunca gelen ateş olayları: sonsuz beklemede de ateş sürer */
  fireLate: number;
  /** son karede bossState ve bossTarget (hold + boss türü beklenir) */
  endState: string | undefined;
  endTarget: string | undefined;
  kills: number;
  killScore: number;
  /** boss yaşarken harita bitti mi (olmamalı) ve boss yaşarken ulaşılan en büyük mesafe */
  finishedWhileAlive: boolean;
  maxDistAlive: number;
  /** kaydırma: hold başladıktan 25 kare sonra en büyük hız; hold boyunca mesafe artışı */
  ssHoldMax: number;
  distDuringHold: number;
}

/** god koşuda boss, holdTime'ın bu katı kadar hold'da gözlenir (süre dolunca çıkmamalı) */
const HOLD_MUL = 3;

const cache = new Map<string, Obs>();
/** boss'u ölümsüz tutup tek koşuda holdTime x HOLD_MUL süre hold'da gözlemler */
function observe(id: BossId): Obs {
  const hit = cache.get(id);
  if (hit) return hit;
  const def = enemyById(id);
  const w = new World(mapWith(id), 'tb2', { god: true });
  const o: Obs = {
    def, holdFrames: 0, relMin: Infinity, relMax: -Infinity, offscreen: 0, edgeMax: 0, hzMax: -Infinity, yawDevMax: 0, xLo: Infinity, xHi: -Infinity,
    noTarget: 0, fireHold: 0, muzzleBad: [], fireLate: 0, endState: undefined, endTarget: undefined, kills: 0, killScore: 0,
    finishedWhileAlive: false, maxDistAlive: 0, ssHoldMax: 0, distDuringHold: 0,
  };
  const ground = def.behavior === 'ground';
  const goal = Math.round((HOLD_MUL * def.holdTime!) / DT);
  let holdStart = -1;
  let distHold0 = 0;
  for (let i = 0; i < 60 * 60 + goal + 600 && o.holdFrames < goal; i++) {
    w.step(idle);
    const b = w.enemies.find((e) => e.def.id === id);
    if (b) refill(b);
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
        if (o.holdFrames > 2 * (goal / HOLD_MUL)) o.fireLate++;
        // çok namlulu (`parts`) silahta çıkış noktası ateş eden parçanın konumudur
        const at = ev.part !== undefined ? def.parts![ev.part]!.at : def.weapons![ev.weapon]!.at;
        // namlu, gövdeye göre -at[1] yönündedir (pruva = -z, oyuncu tarafı): |at[1]| >= 2 olan silahlarda işaret sınanır
        if (Math.abs(at[1]) >= 2 && Math.sign(ev.wz - ev.z) !== -Math.sign(at[1])) o.muzzleBad.push(`${ev.weapon} at.z=${at[1]} wz-z=${(ev.wz - ev.z).toFixed(2)}`);
      }
      distHold0 = distHold0 === -1 ? w.distance : distHold0;
      o.distDuringHold = w.distance - distHold0;
    }
    o.endState = b.bossState;
    o.endTarget = w.bossTarget()?.boss;
  }
  o.killScore = w.killScore;
  cache.set(id, o);
  return o;
}

/** boss'u ölümsüz tutarak `frames` kare hold'da bekletilmiş dünya (boss ölmemiş, harita bitmemiş) */
function holdWorld(id: BossId, length: number, frames: number): World {
  const w = new World(mapWith(id, length), 'tb2', { god: true });
  let held = 0;
  for (let i = 0; i < 60 * 60 + frames && held < frames; i++) {
    w.step(idle);
    const b = w.enemies.find((e) => e.def.id === id);
    if (b) refill(b);
    if (b?.bossState === 'hold') held++;
  }
  return w;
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

    it(`${id}: ekrana girer, holdTime x${HOLD_MUL} boyunca bekleme çizgisinde ekranda ve alan sınırları içinde kalır, yana süzülür`, () => {
      const o = observe(id);
      expect(o.holdFrames * DT).toBeGreaterThan(def.holdTime! * HOLD_MUL - 0.1);
      const want = FIELD.maxDz + def.hold!;
      // boss hareketi: hava boss'u oyuncunun yerine kadar dalar (en alt PLAYER_MIN_DZ), kara boss'u baskında en çok 12 birim yaklaşır; öncesinde en çok 1 birim geri çekilme
      // uçak boss'u (flies) yatık sekiz çizer: ileri-geri 0,9 birim daha
      const loop = def.flies ? 0.9 : 0;
      const dzMax = !def.maneuver ? 0 : ground ? 12 : want - PLAYER_MIN_DZ + loop;
      if (ground) {
        // kaydırma durmadan önceki yavaşlama payı: bekleme çizgisinin biraz altı (<= 0.6)
        expect(o.relMax).toBeLessThanOrEqual(want + 1 + 0.25);
        expect(o.relMin).toBeGreaterThan(want - dzMax - 0.8);
      } else {
        expect(o.relMin).toBeGreaterThanOrEqual(want - dzMax - 1e-6);
        expect(o.relMax).toBeLessThanOrEqual(want + 1 + loop + 1e-6);
        expect(o.relMax).toBeGreaterThanOrEqual(want - 1e-6);
      }
      expect(o.offscreen).toBe(0);
      expect(o.edgeMax).toBeLessThanOrEqual(FIELD.halfW + TOL);
      expect(o.noTarget).toBe(0);
      expect(o.xHi - o.xLo).toBeGreaterThan(ground ? 0.3 : 1);
    });

    it(`${id}: bekleme süresince yön oyuncuya dönük (hx/hz, yaw ~ PI) ve pruvadaki/kıçtaki silahın çıkış noktası doğru tarafta`, () => {
      const o = observe(id);
      // uçak dönüşlerde burnunu gidiş yönüne belirgin çevirir
      expect(o.hzMax).toBeLessThanOrEqual(def.flies ? -0.89 : -0.97);
      expect(o.yawDevMax).toBeLessThanOrEqual(def.flies ? 0.5 : 0.25);
      expect(o.muzzleBad).toEqual([]);
    });

    it(`${id}: holdTime x${HOLD_MUL} sonra da hold'da, ekranda, ateş ediyor, bossTarget veriyor; harita bitmedi, puan yok`, () => {
      const o = observe(id);
      expect(o.holdFrames * DT).toBeGreaterThanOrEqual(def.holdTime! * HOLD_MUL - 0.1);
      expect(o.endState).toBe('hold');
      expect(o.endTarget).toBe(def.boss);
      expect(o.offscreen).toBe(0);
      expect(o.fireHold).toBeGreaterThan(8);
      expect(o.fireLate, 'son üçte birde de ateş sürer').toBeGreaterThan(8);
      expect(o.finishedWhileAlive).toBe(false);
      expect(o.maxDistAlive).toBeGreaterThan(0);
      expect(o.kills).toBe(0);
      expect(o.killScore).toBe(0);
    });

    it(`${id}: ${def.boss === 'mini' ? 'mini' : 'final'} ölünce (süre dolduktan çok sonra bile) puan verir, harita biter`, () => {
      const w = holdWorld(id, 10, Math.round((HOLD_MUL * def.holdTime!) / DT));
      const b = w.enemies.find((e) => e.def.id === id);
      expect(b?.bossState).toBe('hold');
      expect(w.finished).toBe(false);
      expect(w.bossTarget()?.boss).toBe(def.boss);
      const score0 = w.killScore;
      w.devKillAll();
      w.step(idle);
      expect(w.kills).toBe(1);
      expect(w.killScore - score0).toBeGreaterThanOrEqual(def.score);
      expect(w.bossTarget()).toBeNull();
      // ekrandaki Öz yağmuru toplanana/ekrandan çıkana dek harita bitmez (checkEnd crystals beklemesi): kısa bir üst sınırla bekle
      for (let i = 0; i < 60 * 60 && !w.finished; i++) w.step(idle);
      expect(w.finished).toBe(true);
      expect(w.result?.cleared).toBe(true);
    });
  }
});

describe('kara boss: kaydırma duruşu ve kara kuralları', () => {
  const id: BossId = 'siege_tank';

  it('bekleme süresince (holdTime x3 sonra da) kaydırma hızı 0, mesafe ilerlemez', () => {
    const o = observe(id);
    expect(o.ssHoldMax).toBe(0);
    expect(o.distDuringHold).toBeLessThan(1e-9);
  });

  it('boss ölünce kaydırma hemen yeniden başlar; ölene dek süre dolsa da durur', () => {
    const w = holdWorld(id, 5000, 60 * (enemyById(id).holdTime! + 5));
    expect(w.scrollSpeed).toBe(0);
    w.devKillAll();
    for (let i = 0; i < 60; i++) w.step(idle);
    expect(w.scrollSpeed).toBe(SCROLL_SPEED);
  });

  it('tamir bölgesi kaydırmayı tutmaz: boss beklemesinde hız 0, boss ölünce oyuncu bölgede onarılırken de hız döner', () => {
    const w = holdWorld(id, 5000, 180);
    expect(w.scrollSpeed).toBe(0);
    // oyuncu hasarlı ve tamir bölgesinin içinde (bölge her karede oyuncunun altına konur)
    const p = w.player;
    const zn = { id: 9001, type: 'repair' as const, x: p.x, y: 0, z: p.z, active: false };
    w.zones.push(zn);
    const under = () => {
      zn.x = p.x;
      zn.z = p.z;
      p.hp = p.maxHp * 0.5;
    };
    for (let i = 0; i < 60; i++) {
      under();
      w.step(idle);
      for (const e of w.enemies) e.hp = e.maxHp;
    }
    expect(zn.active).toBe(true);
    expect(w.scrollSpeed).toBe(0); // boss tutuyor
    // harita BOSS_CLEAR_DELAY sonra biter: hız sınaması sürsün diye bitişi erteleyen uzak bir doğum eklenir
    w.map.spawns.push({ ...w.map.spawns[0]!, at: 1e6 });
    w.devKillAll();
    for (let i = 0; i < 60 * 3; i++) {
      under();
      w.step(idle);
      expect(zn.active).toBe(true);
    }
    expect(w.kills).toBeGreaterThan(0);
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
      for (let i = 0; i < 60 * 80 && !w.finished; i++) {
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
      expect(w.finished, `${mapId} boss yaşarken bitmez`).toBe(false);
      w.devKillAll();
      for (let i = 0; i < 60 * 30 && !w.finished; i++) w.step(idle);
      expect(w.finished, `${mapId} boss ölünce biter`).toBe(true);
    }
  });
});

describe('kara boss: kaçış modeli kaydırma duruşunu doğru öngörür (isabet 0)', () => {
  // hp çarpanı: 1 = bot boss'u görece çabuk öldürür (çok evreli boss ~2 dk), büyük çarpan = boss uzun yaşar (kaydırma uzun durur; bekleme süresiz, kaçış her salvoda geçerli)
  for (const hp of [1, 2, 3, 6]) {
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
  it('helikopter: yaw tanımsız (silah ofseti ham), boss değil: jet gibi geçip ekrandan çıkar', () => {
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
    expect(w.enemies.some((e) => e.def.id === 'helicopter')).toBe(false); // geçip yandan çıktı (boss bekleme davranışı yok)
  });
});

describe('boss doğumu: farklı doğum olayları birbirini beklemeden üst üste binmez', () => {
  /** canlı boss'ların doğum olayı (group) kümesi */
  const groups = (w: World) => new Set(w.enemies.filter((e) => e.def.boss && e.hp > 0).map((e) => e.group));
  const holdAll = (w: World) => {
    for (const e of w.enemies) if (e.def.boss) e.hp = e.maxHp; // boss'lar hiç öldürülmez
  };

  for (const id of ['1-5', '2-5']) {
    it(`${id}: boss'lar ölmeden hiçbir karede iki ayrı olayın boss'u birlikte canlı değil; ilki ölünce ikincisi nefes payıyla doğar, ikincisi ölünce harita biter`, () => {
      const map = mapById(id);
      const bossEvents = map.spawns.filter((s) => enemyById(s.enemy).boss);
      expect(bossEvents.length).toBeGreaterThanOrEqual(2);
      const w = new World(map, 'tb2', { god: true });
      let firstAt = -1;
      let maxGroups = 0;
      // faz 1: ikinci boss olayının mesafesi çok geride kalana dek boss'lar ölümsüz
      let heldFor = 0;
      for (let i = 0; i < 60 * 900 && !(w.distance > bossEvents[1]!.at + 100); i++) {
        w.step(botInput(w));
        holdAll(w);
        maxGroups = Math.max(maxGroups, groups(w).size);
        if (firstAt < 0 && groups(w).size > 0) firstAt = i;
        // deniz/kara boss'u bekleme evresinde kaydırmayı tutar: ikinci olayın mesafesine elle atlanır (boss'un canlıyken sıraya girmesi sınanır)
        if (w.enemies.some((e) => e.def.boss && e.bossState === 'hold' && e.hp > 0)) heldFor++;
        if (heldFor > 300 && w.distance < bossEvents[1]!.at + 100) w.scroll += bossEvents[1]!.at + 101 - w.distance;
      }
      expect(firstAt).toBeGreaterThanOrEqual(0);
      expect(maxGroups).toBe(1);
      // ikinci olayın boss'u henüz doğmadı: canlı olanlar yalnız ilk olayın tipinde ve sayısında
      const alive = w.enemies.filter((e) => e.def.boss && e.hp > 0);
      expect(alive.length).toBe(bossEvents.filter((s) => s.at === bossEvents[0]!.at).reduce((n, s) => n + s.count, 0));
      expect(alive.every((e) => e.def.id === bossEvents[0]!.enemy)).toBe(true);
      expect(w.finished).toBe(false);
      // faz 2: ilk boss(lar) ölünce ikincisi 2,5 sn nefes payından sonra doğar (boss tek başına gelir: atlanan mesafedeki sıradan düşmanlar
      // ilk boss ölünce OVERDUE_GAP arayla doğar; sıradaki boss onlar temizlenene dek bekler, burada her karede öldürülür)
      for (const e of alive) e.hp = 0;
      let spawnedAfter = -1;
      for (let i = 0; i < 60 * 60 && spawnedAfter < 0; i++) {
        for (const e of w.enemies) if (!e.def.boss) e.hp = 0;
        w.step(botInput(w));
        if (w.enemies.some((e) => e.def.id === bossEvents[1]!.enemy && e.def.boss && e.hp > 0)) spawnedAfter = i;
      }
      expect(spawnedAfter / 60).toBeGreaterThan(2.3);
      const between = tierSpawns(map.spawns, 1, 'normal').filter((s) => s.at > bossEvents[0]!.at && s.at < bossEvents[1]!.at).length;
      expect(spawnedAfter / 60).toBeLessThan(3.5 + between * OVERDUE_GAP);
      // faz 3: ikinci boss ölümsüzken harita bitmez, öldürülünce biter
      for (let i = 0; i < 60 * 20; i++) {
        w.step(botInput(w));
        holdAll(w);
        maxGroups = Math.max(maxGroups, groups(w).size);
      }
      expect(maxGroups).toBe(1);
      expect(w.finished).toBe(false);
      for (const e of w.enemies) if (e.def.boss) e.hp = 0;
      for (let i = 0; i < 60 * 90 && !w.finished; i++) w.step(botInput(w));
      expect(w.finished).toBe(true);
    });
  }
});
