import { describe, expect, it } from 'vitest';
import {
  BOAT_MAX_YAW,
  BOAT_SAIL,
  BOAT_YAW_CLAMP,
  BOAT_YAW_DOWN,
  FIELD,
  MAPS,
  SCROLL_SPEED,
  SEA_DECOR_REACH,
  World,
  botInput,
  coastX,
  enemyById,
  hullHalfLen,
  hullHalfWid,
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
const TAN = Math.tan(BOAT_MAX_YAW);
/** boss gemisi bekleme evresinde yana kayma/dönüş manevrasıyla sıradan gemi hız sınırını aşabilir: en büyük ek yanal hız (birim/sn; smoothstep tepesi x öfke tempo) */
const BOSS_MOVE_VX = 7.5;
/** gemi yanal hız sınırı: ekran hızına (en az kaydırma hızı) göre, sim ile aynı kural */
const latLimit = (e: Enemy, w: World) => Math.max(SCROLL_SPEED, Math.abs(e.vz - w.scrollSpeed), SCROLL_SPEED + e.def.speed * BOAT_SAIL) * TAN;

/** gövde ölçüsü: sim ile aynı kaynak (def.hull varsa o, yoksa radius'tan türer) */
const halfLen = (d: EnemyDef) => hullHalfLen(d);
const halfWid = (d: EnemyDef) => hullHalfWid(d);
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
const bossHeld = new WeakMap<Enemy, number>();
/**
 * gemiler ölümsüz; boss süreyle çıkmadığı için holdTime kadar bekledikten sonra (oyuncunun sonunda öldürdüğü varsayımı) boss düşer:
 * aksi halde ardışık boss'lar aynı bekleme çizgisinde üst üste yığılırdı
 */
const immortal = (w: World) => {
  for (const e of w.enemies) {
    if (e.def.behavior !== 'boat') continue;
    if (e.def.boss && e.bossState === 'hold') {
      const n = (bossHeld.get(e) ?? 0) + 1;
      bossHeld.set(e, n);
      if (n > 60 * (e.def.holdTime ?? 15)) {
        e.hp = 0;
        continue;
      }
    }
    e.hp = e.maxHp;
  }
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
    // 4 sınıf x 4 origin x 70 sn sim: tek başına ~3 sn, paralel yük altında 5 sn sınırını aşıyordu; final boss ölene dek kalır (ağır)
  }, 30_000);

  it('1-1 pasif god koşusunda hiçbir karede iki canlı gemi gövdesi örtüşmez', () => {
    const w = new World(mapById('1-1'), 'tb2', { god: true });
    let maxLive = 0;
    for (let i = 0; i < 60 * 700 && !w.finished; i++) {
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

  it('yanal hız ekran hızıyla sınırlı, pruva oyuncuya (düz aşağı) bakar ve yanal hızın yönüne hafif yatar', () => {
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
            const lim = latLimit(e, w);
            // tek gruptaki gemiler ayrışma kaymasıyla (en çok 1.2 birim/sn) ve şerit/sert yerleştirme düzeltmeleriyle (0.3) sınırı biraz aşabilir
            expect(Math.abs(e.vx), `${id} origin=${origin} t=${w.time.toFixed(1)}`).toBeLessThanOrEqual(lim + 1.2 + 0.3 + (e.def.boss ? 1.2 + BOSS_MOVE_VX : 0) + 1e-6); // boss içeren çiftte ayrışma hızı BOAT_SEP_BOSS_SPEED (x2) katıdır (3 fırkateynlik filo, bekleme süresine göre faz değişir)
            // tek gemi: sınırın üstüne yalnız şerit/kıyı düzeltmesi (boss ertelenmiş doğumla başka kıyı konumunda gelebilir) kadar pay (ölçülen en çok 0,03; beklemede tek başına kalan boss artık mümkün)
            if (b.length === 1) expect(Math.abs(e.vx)).toBeLessThanOrEqual(lim + (e.def.boss ? 0.05 + BOSS_MOVE_VX : 0) + 1e-6);
            // pruva düz aşağıdan (−z) en çok BOAT_YAW_CLAMP sapar; pruva her zaman oyuncu tarafına bakar
            expect(Math.abs((e.yaw ?? 0) - BOAT_YAW_DOWN)).toBeLessThanOrEqual(BOAT_YAW_CLAMP + (e.bossState === 'hold' ? (e.def.maneuver?.yaw ?? 0) + 0.12 : 0) + 1e-9);
            expect(Math.cos(e.yaw ?? 0)).toBeLessThan(0);
            // (boss bekleme evresinde pruva manevradan yatar: yön/hız eşleşmesi aranmaz)
            if (stable && Math.abs(e.vx) > 0.35 && !(e.def.boss && e.bossState === 'hold')) {
              // pruva gidilen yanal yöne yatar: yaw = PI − sapma (pruva = (sin yaw, cos yaw))
              expect(Math.sign(Math.sin(e.yaw!))).toBe(Math.sign(e.vx));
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
        for (const e of boats(w)) expect(Math.abs(e.vx)).toBeLessThanOrEqual(latLimit(e, w) + (e.def.boss ? BOSS_MOVE_VX : 0) + 1e-6);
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
    for (let i = 1; i < zs.length; i++) expect(zs[i]! - zs[i - 1]!).toBeGreaterThanOrEqual(halfLen(def) * 2 + 2 - 1e-9);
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
    const boss: EnemyDef = { ...enemyById('corvette'), boss: 'mini', weave: undefined }; // zikzaksız: yalnız ayrışma kayması ölçülür
    const civil: EnemyDef = { ...enemyById('frigate'), boss: undefined };
    const { w, a, b } = pair(boss, civil, -6, -6);
    const xa = a.x; // boss durum makinesi dışında (bossState yok): normal gemi akışıyla seyreder
    const xb = b.x;
    for (let i = 0; i < 60 * 3; i++) {
      w.step(idle);
      a.hp = b.hp = 1e9;
    }
    expect(Math.abs(b.x - xb)).toBeGreaterThan(Math.abs(a.x - xa) + 0.5);
    expect(Math.abs(a.x - b.x)).toBeGreaterThan(halfWid(boss) + halfWid(civil));
  });
});

/** yaw titreme sayımında yön değişimi için gereken en az ters dönüş (rad; ~0,3°, gözle seçilebilir alt sınır) */
const YAW_FLIP_AMP = 0.005;

/** gemi örtüşme (gövde dikdörtgeni) ve titreme (x hızı / yaw yön değişimi sıklığı, 1 sn penceresi) gözlemcisi */
function watcher() {
  const over = new Map<string, number>(); // çift -> ardışık örtüşme kare sayısı
  let worstFrames = 0;
  let worstDepth = 0;
  let deepLong = 0; // 0.2 birimden derin ya da 0.3 sn'den uzun örtüşme sayısı
  const track = new Map<number, { sx: number; sy: number; py: number; fx: number[]; fy: number[] }>();
  let maxFlipX = 0;
  let maxFlipYaw = 0;
  const depthOf = new Map<string, number>();
  return {
    sample(w: World) {
      const b = boats(w);
      const seen = new Set<string>();
      for (let a = 0; a < b.length; a++) {
        for (let c = a + 1; c < b.length; c++) {
          const A = b[a]!;
          const B = b[c]!;
          const depth = Math.min(halfLen(A.def) + halfLen(B.def) - Math.abs(A.z - B.z), halfWid(A.def) + halfWid(B.def) - Math.abs(A.x - B.x));
          if (depth <= 0) continue;
          const k = `${A.uid}-${B.uid}`;
          seen.add(k);
          const n = (over.get(k) ?? 0) + 1;
          over.set(k, n);
          const d = Math.max(depthOf.get(k) ?? 0, depth);
          depthOf.set(k, d);
          worstFrames = Math.max(worstFrames, n);
          worstDepth = Math.max(worstDepth, d);
        }
      }
      for (const [k, n] of over) {
        if (seen.has(k)) continue;
        if (depthOf.get(k)! > 0.2 || n / 60 > 0.3) deepLong++;
        over.delete(k);
        depthOf.delete(k);
      }
      for (const e of b) {
        let t = track.get(e.uid);
        if (!t) track.set(e.uid, (t = { sx: 0, sy: 0, py: e.yaw ?? BOAT_YAW_DOWN, fx: [], fy: [] }));
        // yön değişimi yaw ölü bölgesinin (0,1) üstündeki x hızında sayılır: kıyıya yaslanan geminin
        // ±0,07'lik (konumda 0,01 birim) kıpırtısı görünmez, titreme sayılmaz
        const s = Math.abs(e.vx) > 0.1 ? Math.sign(e.vx) : 0;
        const fx = s !== 0 && t.sx !== 0 && s !== t.sx ? 1 : 0;
        if (s !== 0) t.sx = s;
        // yaw yön değişimi histerezisle sayılır: t.py son uç noktadır; yaw ondan ters yönde YAW_FLIP_AMP'ten (~0,3°) fazla
        // dönünce yön değişmiş sayılır. Boss gemisinin kıyıya yaslanırken ya da yan kaçışa girip çıkarken yaptığı
        // ~0,2°'lik görünmez dalga titreme sayılmaz
        const y = e.yaw ?? BOAT_YAW_DOWN;
        let fy = 0;
        if (t.sy === 0) {
          if (Math.abs(y - t.py) > YAW_FLIP_AMP) {
            t.sy = Math.sign(y - t.py);
            t.py = y;
          }
        } else if ((y - t.py) * t.sy > 0) t.py = y;
        else if (Math.abs(y - t.py) > YAW_FLIP_AMP) {
          fy = 1;
          t.sy = -t.sy;
          t.py = y;
        }
        t.fx.push(fx);
        t.fy.push(fy);
        if (t.fx.length > 60) {
          t.fx.shift();
          t.fy.shift();
        }
        maxFlipX = Math.max(maxFlipX, t.fx.reduce((p, q) => p + q, 0));
        maxFlipYaw = Math.max(maxFlipYaw, t.fy.reduce((p, q) => p + q, 0));
      }
    },
    result: () => ({ deepLong: deepLong + [...over.keys()].filter((k) => depthOf.get(k)! > 0.2 || over.get(k)! / 60 > 0.3).length, worstFrames, worstDepth, maxFlipX, maxFlipYaw }),
  };
}

describe('gemi örtüşmesi ve titreme', () => {
  const FLIP_MAX = 4; // 1 sn'de en çok bu kadar yön değişimi
  // yalnız gemi içeren haritalar (bozkır/orman-dağ gibi saf kara haritalarında gemi yok)
  const SEA_MAPS = MAPS.filter((m) => m.spawns.some((s) => enemyById(s.enemy).behavior === 'boat'));

  it('tüm haritalarda botla (ölümsüz gemi, en sıkı durum) gövdeler örtüşmez, titreme yok', () => {
    for (const map of SEA_MAPS) {
      const w = new World(map, 'tb2', { god: true });
      const wt = watcher();
      for (let i = 0; i < 60 * 600 && !w.finished; i++) {
        w.step(botInput(w));
        immortal(w);
        wt.sample(w);
      }
      const r = wt.result();
      expect(r.deepLong, `${map.id} derin/uzun örtüşme`).toBe(0);
      expect(r.maxFlipX, `${map.id} x titreme`).toBeLessThanOrEqual(FLIP_MAX);
      expect(r.maxFlipYaw, `${map.id} yaw titreme`).toBeLessThanOrEqual(FLIP_MAX);
    }
  }, 60_000); // takımadada gemiler artık ekranda doğuyor: tüm deniz haritaları ~25 sn

  it('tüm haritalarda botla (gemiler vurulabilir) örtüşme ve titreme yok', () => {
    for (const map of SEA_MAPS) {
      const w = new World(map, 'tb2', { god: true });
      const wt = watcher();
      for (let i = 0; i < 60 * 600 && !w.finished; i++) {
        w.step(botInput(w));
        wt.sample(w);
      }
      const r = wt.result();
      expect(r.deepLong, `${map.id}`).toBe(0);
      expect(r.maxFlipX, `${map.id}`).toBeLessThanOrEqual(FLIP_MAX);
      expect(r.maxFlipYaw, `${map.id}`).toBeLessThanOrEqual(FLIP_MAX);
    }
  }, 60_000); // takımadada gemiler artık ekranda doğuyor: tüm haritalar ~25 sn

  it('yapay: aynı şeritte birden çok gemi kıyı sınırına sıkışsa da örtüşme/titreme olmaz', () => {
    const mix = ['patrol_boat', 'gunboat', 'corvette', 'patrol_boat', 'frigate', 'patrol_boat'];
    for (const origin of [0, 400, 1500]) {
      const def = enemyById('patrol_boat');
      const map: MapDef = { ...mapById('1-1'), length: 5000, tuning: NEUTRAL, spawns: [] };
      const w = new World(map, 'tb2', { god: true, origin });
      const wt = watcher();
      // hepsi kıyı sınırının ötesinden ve birbirinden çok yakın z'de doğar (sim x'i şerit sınırına çeker)
      let zc = w.scroll + 38;
      mix.forEach((id, k) => {
        const d = enemyById(id);
        zc += halfLen(d) + (k > 0 ? halfLen(enemyById(mix[k - 1]!)) + 0.3 : 0); // başlangıçta gövdeler z'de örtüşmez
        w.enemies.push({
          uid: 500 + k,
          def: d,
          aim: Math.PI,
          x: 9 - k * 0.3,
          y: 0,
          z: zc,
          hp: 1e9,
          maxHp: 1e9,
          t: 0,
          baseX: 0,
          phase: k * 0.7,
          vx: 0,
          vz: 0,
          hx: 0,
          hz: -1,
          fireCd: 0,
          pattern: 'sea',
          hitFlash: 1,
          yaw: BOAT_YAW_DOWN,
        });
      });
      for (let i = 0; i < 60 * 30; i++) {
        w.step(idle);
        wt.sample(w);
      }
      const r = wt.result();
      expect(r.deepLong, `origin ${origin}`).toBe(0);
      expect(r.maxFlipX, `origin ${origin}`).toBeLessThanOrEqual(FLIP_MAX);
      expect(r.maxFlipYaw, `origin ${origin}`).toBeLessThanOrEqual(FLIP_MAX);
      expect(def.radius).toBeGreaterThan(0);
    }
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
    yaw: BOAT_YAW_DOWN,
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

  it('pruva oyuncuya bakarken (yaw = PI) pruvadaki top oyuncu tarafından (−z) çıkar, yan top yanal aynalanır', () => {
    const ev = fire(BOAT_YAW_DOWN, [2, 3]);
    expect(ev.wz - ev.z).toBeCloseTo(-3, 6); // +dz (pruva) -> dünyada −z
    expect(ev.wx - ev.x).toBeCloseTo(-2, 6); // yerel +x -> dünyada −x (gemi yarım tur döndü)
    const bow = fire(BOAT_YAW_DOWN + 0.2, [0, 3]);
    expect(bow.wz - bow.z).toBeLessThan(-2.9);
  });

  it('yaw yoksa ofset ham kalır', () => {
    const ev = fire(undefined, [2, 3]);
    expect(ev.wx - ev.x).toBeCloseTo(2, 6);
    expect(ev.wz - ev.z).toBeCloseTo(3, 6);
  });
});
