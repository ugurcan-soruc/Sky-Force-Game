import { describe, expect, it } from 'vitest';
import {
  BOAT_YAW_CLAMP,
  BOAT_YAW_DOWN,
  FIELD,
  MAPS,
  World,
  enemyById,
  mapById,
  onScreen,
  type Enemy,
  type InputFrame,
  type MapDef,
  type MapTuning,
  type SpawnEvent,
  type WorldEvent,
} from '../src';

/**
 * Sıradan düşman hareketi: formasyonlar (line / v / stagger / snake / pair), kenardan yay (bezier) girişi, sinüs dokuması,
 * helikopterin yer değiştirerek ateşi, jetin geçiş sonrası kıvrılıp çıkışı, botların dalgalı rotası. Hepsi deterministik ve
 * hız/yön sürekli (kare başına sıçrama yok: render yatışı hızdan türetir).
 */
const NEUTRAL: MapTuning = { hp: 1, fireInterval: 1, bulletSpeed: 1, easeIn: 1, easeLen: 1 };
const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const DT = 1 / 60;
const wrap = (a: number) => {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
};

/** tek spawn olaylı boş harita; oyuncu ateş etmez (düşmanlar yalnız kendi hareketiyle ölçülür), ölümsüz */
function world(ev: Partial<SpawnEvent> & Pick<SpawnEvent, 'enemy' | 'pattern' | 'count'>, god = true): World {
  const map: MapDef = { ...mapById('1-1'), length: 5000, tuning: NEUTRAL, spawns: [{ at: 0, ...ev }] };
  const w = new World(map, 'tb2', { god });
  w.player.fireCd = 1e9;
  return w;
}

interface Sample {
  x: number;
  rel: number;
  vx: number;
  vrel: number;
  hp: number;
}

/** düşman başına kare kare iz (ekrana göre z ve hızlar); düşman sahneden çıkınca iz biter */
function trace(w: World, seconds: number, onFrame?: (w: World) => void): Map<number, Sample[]> {
  const out = new Map<number, Sample[]>();
  for (let i = 0; i < 60 * seconds; i++) {
    w.step(idle);
    onFrame?.(w);
    for (const e of w.enemies) {
      let a = out.get(e.uid);
      if (!a) out.set(e.uid, (a = []));
      a.push({ x: e.x, rel: e.z - w.scroll, vx: e.vx, vrel: e.vz - w.scrollSpeed, hp: e.hp });
    }
  }
  return out;
}

/** ilk karede doğan düşmanlar (uid sırası = doğum sırası i) */
function spawnedFirst(w: World): Enemy[] {
  w.step(idle);
  return [...w.enemies].sort((a, b) => a.uid - b.uid);
}

describe('formasyonlar (sürü dronu)', () => {
  const W = 12;

  it('line: yan yana (x boyunca eşit aralıkla yayılır), hepsi hemen hemen aynı hizada ve ayrı z', () => {
    const es = spawnedFirst(world({ enemy: 'swarm_drone', pattern: 'line', count: 5, x: 0, width: W }));
    expect(es).toHaveLength(5);
    const xs = es.map((e) => e.x);
    for (let i = 1; i < 5; i++) expect(xs[i]! - xs[i - 1]!).toBeCloseTo(W / 4, 6);
    expect(xs[0]).toBeCloseTo(-W / 2, 6);
    const zs = es.map((e) => e.z);
    expect(new Set(zs.map((z) => z.toFixed(3))).size).toBe(5);
    expect(Math.max(...zs) - Math.min(...zs)).toBeLessThan(2);
  });

  it('v: lider ortada ve önde (en küçük z), kanatlar |i - orta| x 2,4 birim geride, x simetrik', () => {
    const n = 7;
    const es = spawnedFirst(world({ enemy: 'swarm_drone', pattern: 'v', count: n, x: 0, width: W }));
    const c = (n - 1) / 2;
    const z0 = Math.min(...es.map((e) => e.z));
    expect(es[c]!.z).toBeCloseTo(z0, 6);
    for (let i = 0; i < n; i++) {
      expect(es[i]!.z - z0, `i=${i}`).toBeCloseTo(Math.abs(i - c) * 2.4, 6);
      expect(es[i]!.x + es[n - 1 - i]!.x, `simetri ${i}`).toBeCloseTo(0, 6);
    }
    expect(es[0]!.x).toBeCloseTo(-W / 2, 6);
    expect(es[n - 1]!.x).toBeCloseTo(W / 2, 6);
  });

  it('stagger: kademe (çapraz sıra): x artarken z de artar; side -1 aynalar', () => {
    const es = spawnedFirst(world({ enemy: 'swarm_drone', pattern: 'stagger', count: 5, x: 0, width: W }));
    for (let i = 1; i < 5; i++) {
      expect(es[i]!.x).toBeGreaterThan(es[i - 1]!.x);
      expect(es[i]!.z - es[i - 1]!.z).toBeCloseTo(2.2, 6);
    }
    const m = spawnedFirst(world({ enemy: 'swarm_drone', pattern: 'stagger', count: 5, x: 0, width: W, side: -1 }));
    for (let i = 1; i < 5; i++) expect(m[i]!.x).toBeLessThan(m[i - 1]!.x);
  });

  it('snake: aynı hatta art arda (x aynı, z SWARM_GAP aralıklı); uçarken sinüs dokuması: yanal salınım, hız sürekli', () => {
    const es = spawnedFirst(world({ enemy: 'swarm_drone', pattern: 'snake', count: 4, x: 2 }));
    for (let i = 0; i < 4; i++) expect(es[i]!.x).toBeCloseTo(2, 6);
    for (let i = 1; i < 4; i++) expect(es[i]!.z - es[i - 1]!.z).toBeCloseTo(3.4, 6);
    const w = world({ enemy: 'swarm_drone', pattern: 'snake', count: 1, x: 0 });
    w.player.x = 0;
    const t = trace(w, 7);
    const s = [...t.values()][0]!;
    // ekrana girdikten sonraki kısım: 5 sn
    const inField = s.filter((p) => Math.abs(p.x) < FIELD.halfW - 0.5 && p.rel < 45 && p.rel > 5);
    expect(inField.length).toBeGreaterThan(60 * 2);
    const xs = inField.map((p) => p.x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(2.5); // dokuma genliği (2,6) görünür
    for (let i = 2; i < s.length; i++) expect(Math.abs(s[i]!.vx - s[i - 1]!.vx), `kare ${i}`).toBeLessThan(0.45);
  });

  it('pair: iki kenardan karşılıklı (çift sıra solda, tek sıra sağda), yay girişi', () => {
    const es = spawnedFirst(world({ enemy: 'swarm_drone', pattern: 'pair', count: 6, x: 0, width: W }));
    expect(es.every((e) => e.path !== undefined)).toBe(true);
    for (let i = 0; i < es.length; i++) expect(Math.sign(es[i]!.x), `i=${i}`).toBe(i % 2 === 0 ? -1 : 1);
    for (const e of es) expect(Math.abs(e.x)).toBeCloseTo(FIELD.halfW + 4, 0);
  });
});

describe('kenardan yay (bezier) girişi', () => {
  it('sürü dronu: ekran dışı üst köşeden başlar, yay inerek içeri kıvrılır; konum/hız kare kare sürekli, yay bitişinde yön teğetten devralınır (sert dönüş yok)', () => {
    const w = world({ enemy: 'swarm_drone', pattern: 'line', count: 1, x: 3, entry: 'arc', side: 1 });
    const es = spawnedFirst(w);
    const e = es[0]!;
    expect(e.path).toBeDefined();
    expect(e.x).toBeCloseTo(FIELD.halfW + 4, 0);
    expect(e.z - w.scroll).toBeCloseTo(FIELD.spawnDz - 3, 0);
    const pathDur = e.path!.dur;
    const heads: number[] = [];
    let prevX = e.x;
    let prevRel = e.z - w.scroll;
    let ended = -1;
    let minX = e.x;
    for (let i = 0; i < 60 * (pathDur + 3); i++) {
      w.step(idle);
      const c = w.enemies.find((q) => q.uid === e.uid);
      if (!c) break;
      const sx = c.x - prevX;
      const sz = c.z - w.scroll - prevRel;
      prevX = c.x;
      prevRel = c.z - w.scroll;
      minX = Math.min(minX, c.x);
      // ekran hızı sınırlı (yayda hız ~ speed ± %20)
      expect(Math.hypot(sx, sz) / DT, `kare ${i}`).toBeLessThan(c.def.speed * 1.4);
      heads.push(Math.atan2(sx, sz));
      if (ended < 0 && !c.path) ended = i;
    }
    expect(ended).toBeGreaterThan(0);
    expect(minX).toBeLessThan(FIELD.halfW * 0.85); // içeri kıvrıldı
    // yön süreklilik: ardışık karelerde yön değişimi küçük (yay bitişi dahil)
    for (let i = 3; i < heads.length - 3; i++) expect(Math.abs(wrap(heads[i]! - heads[i - 1]!)), `kare ${i}`).toBeLessThan(0.08);
  });

  it('jet (pair + arc): iki jet iki kenardan girer; yay sürekli ve oyuncu bölgesine iner', () => {
    const w = world({ enemy: 'jet', pattern: 'pair', count: 2, x: 0, entry: 'arc' });
    const es = spawnedFirst(w);
    expect(es).toHaveLength(2);
    expect(Math.sign(es[0]!.x)).toBe(-1);
    expect(Math.sign(es[1]!.x)).toBe(1);
    const t = trace(w, 6);
    for (const s of t.values()) {
      // (ekran dışındaki bekleme -> yay başlangıcı sıçraması görünmez: izleme ekrana girdikten sonra, ~1,7 sn'den)
      for (let i = 100; i < s.length; i++) {
        expect(Math.abs(s[i]!.vx - s[i - 1]!.vx), `kare ${i}`).toBeLessThan(1.6);
        expect(Math.abs(s[i]!.vrel - s[i - 1]!.vrel), `kare ${i}`).toBeLessThan(1.6);
      }
    }
  });

  it('arc girişli düşman ekran dışındayken vurulmaz ve ateş etmez (yalnız ekrana girince)', () => {
    const w = world({ enemy: 'jet', pattern: 'pair', count: 2, x: 0, entry: 'arc' });
    spawnedFirst(w);
    let firedBeforeVisible = 0;
    for (let i = 0; i < 60 * 1.2; i++) {
      w.step(idle);
      for (const ev of w.events as WorldEvent[]) if (ev.type === 'enemyFire') firedBeforeVisible++;
    }
    expect(firedBeforeVisible).toBe(0);
  });
});

describe('jet: saldırı geçişi sonrası kıvrılıp çıkış', () => {
  it('oyuncunun altına geçince yandan kıvrılır (açısal hız sınırlı, yön sürekli) ve yandan çıkar', () => {
    const w = world({ enemy: 'jet', pattern: 'line', count: 1, x: 3 });
    w.player.x = 0;
    const heads: number[] = [];
    let exitDir: number | undefined;
    let lastX = 0;
    let gone = false;
    let prev: { x: number; z: number } | undefined;
    for (let i = 0; i < 60 * 14; i++) {
      w.step(idle);
      const e = w.enemies.find((q) => q.def.id === 'jet');
      if (!e) {
        gone = true;
        break;
      }
      exitDir = e.exitDir ?? exitDir;
      lastX = e.x;
      if (prev) heads.push(Math.atan2(e.x - prev.x, e.z - w.scroll - prev.z));
      prev = { x: e.x, z: e.z - w.scroll };
    }
    expect(exitDir).toBeDefined();
    expect(gone).toBe(true);
    expect(Math.abs(lastX)).toBeGreaterThan(FIELD.halfW); // yandan çıktı
    // yön süreklilik: kare başına yön değişimi <= exit dönüş hızı x dt (+ pay)
    for (let i = 1; i < heads.length; i++) expect(Math.abs(wrap(heads[i]! - heads[i - 1]!)), `kare ${i}`).toBeLessThan(0.05);
    // son yön neredeyse yan
    expect(Math.abs(Math.sin(heads.at(-1)!))).toBeGreaterThan(0.85);
  });
});

describe('jet: vurulmazsa ekranda en az 3 sn görünür', () => {
  // Regresyon: oyuncu ekranın üstündeyken çıkış kıvrımı jet ekrana girmeden tetikleniyor, jet hiç görünmeden
  // yandan kayboluyordu (0 sn); hızlı önleme jeti klasik konumda da ~2,9 sn'de çıkıyordu.
  const up: InputFrame = { ...idle, axisZ: 1 };
  const cases: [string, InputFrame][] = [
    ['oyuncu altta duruyor', idle],
    ['oyuncu ekranın üstüne yapışık', up],
  ];
  for (const id of ['jet', 'interceptor'] as const) {
    for (const [label, input] of cases) {
      for (const x of [-6, 0, 6]) {
        it(`${id}, ${label}, x=${x}`, () => {
          const w = world({ enemy: id, pattern: 'line', count: 1, x });
          // oyuncu jetin şeridinden uzakta: jet çarpınca düşer (test hareketi ölçer, çarpmayı değil)
          w.player.x = x > 0 ? -8 : 8;
          let seen = 0;
          let gone = false;
          for (let i = 0; i < 60 * 20; i++) {
            w.step(input);
            const e = w.enemies.find((q) => q.def.id === id);
            if (!e) {
              gone = true;
              break;
            }
            if (onScreen(e.x, e.y, e.z - w.scroll)) seen += DT;
          }
          // ölçüm jet sahneden çıkınca biter (sonsuza dek ekranda kalmak da hata olurdu)
          expect(gone).toBe(true);
          expect(seen).toBeGreaterThanOrEqual(3);
        });
      }
    }
  }
});

describe('helikopter: yer değiştirerek ateş eder', () => {
  it('beklerken HELI_RELOC aralıkla yanal hedef değiştirir, yanal hız ivmeyle (sert dönüş yok) değişir ve yer değiştirirken de ateş eder', () => {
    const w = world({ enemy: 'helicopter', pattern: 'line', count: 1, x: 0 });
    w.player.x = 0;
    const targets = new Set<string>();
    const xs: number[] = [];
    const vxs: number[] = [];
    let firedMoving = 0;
    let fired = 0;
    for (let i = 0; i < 60 * 12; i++) {
      w.step(idle);
      const h = w.enemies.find((q) => q.def.id === 'helicopter');
      if (!h) break;
      if (h.hoverX !== undefined) targets.add(h.hoverX.toFixed(3));
      xs.push(h.x);
      vxs.push(h.vx);
      for (const ev of w.events as WorldEvent[]) {
        if (ev.type !== 'enemyFire') continue;
        fired++;
        if (Math.abs(h.vx) > 0.4) firedMoving++;
      }
    }
    expect(targets.size).toBeGreaterThanOrEqual(3);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(4);
    for (let i = 2; i < vxs.length; i++) expect(Math.abs(vxs[i]! - vxs[i - 1]!), `kare ${i}`).toBeLessThan(0.14);
    expect(fired).toBeGreaterThanOrEqual(2);
    expect(firedMoving).toBeGreaterThanOrEqual(1);
  });

  it('arc girişli helikopter kenardan yayla bekleme hattına iner, sonra yer değiştirmeye başlar; süre sayacı yay sonrası başlar', () => {
    const w = world({ enemy: 'helicopter', pattern: 'line', count: 1, x: -2, entry: 'arc', side: -1 });
    const [h] = spawnedFirst(w);
    expect(h!.x).toBeCloseTo(-(FIELD.halfW + 4), 0);
    expect(h!.holdFrom).toBeGreaterThan(h!.path!.dur - 1e-9);
    const want = FIELD.maxDz + 7;
    let settled = false;
    for (let i = 0; i < 60 * 12; i++) {
      w.step(idle);
      const c = w.enemies.find((q) => q.uid === h!.uid);
      if (!c) break;
      if (!c.path && Math.abs(c.z - w.scroll - want) < 1) settled = true;
    }
    expect(settled).toBe(true);
  });
});

describe('helikopter ve eğik rotorlu: jet gibi geçer (ekranda en az 5 sn, sonra çıkar)', () => {
  for (const id of ['helicopter', 'tiltrotor']) {
    for (const entry of [undefined, 'arc'] as const) {
      it(`${id}${entry ? ' (arc)' : ''}: hasar almadan bırakılınca ekrana girer, >= 5 sn görünür kalır, yandan çıkıp <= 15 sn içinde silinir`, () => {
        const w = world({ enemy: id, pattern: 'line', count: 1, x: entry ? -2 : 0, ...(entry ? { entry, side: -1 as const } : {}) });
        w.step(idle);
        const uid = w.enemies.find((q) => q.def.id === id)!.uid;
        let seen = 0;
        let seenAtExit = -1;
        let gone = -1;
        for (let i = 0; i < 60 * 20; i++) {
          w.step(idle);
          const h = w.enemies.find((q) => q.uid === uid);
          if (!h) {
            gone = i * DT;
            break;
          }
          expect(h.hp).toBe(h.maxHp); // oyuncu ateş etmiyor: hasar almadı
          if (onScreen(h.x, h.y, h.z - w.scroll)) seen += DT;
          // yandan çıkışa ancak ekranda >= 5 sn durduktan sonra başlar (çıkış uçuşu sayılmaz)
          if (h.exitDir !== undefined && seenAtExit < 0) seenAtExit = seen;
        }
        expect(seenAtExit).toBeGreaterThanOrEqual(5 - DT);
        expect(seen).toBeGreaterThanOrEqual(5);
        expect(gone).toBeGreaterThan(0);
        expect(gone).toBeLessThanOrEqual(15);
      });
    }
  }

  it('boss ağır helikopter (gunship) geçip çıkmaz, bekler', () => {
    const w = world({ enemy: 'gunship', pattern: 'line', count: 1, x: 0 });
    for (let i = 0; i < 60 * 30; i++) {
      w.step(idle);
      const g = w.enemies.find((q) => q.def.id === 'gunship');
      if (g) g.hp = g.maxHp;
    }
    const g = w.enemies.find((q) => q.def.id === 'gunship');
    expect(g).toBeDefined();
    expect(onScreen(g!.x, g!.y, g!.z - w.scroll)).toBe(true);
  });
});

describe('botların dalgalı rotası', () => {
  it('devriye botu ve torpido botu zikzak çizer (x aralığı >= 1,5), pruva sınırlı yatar; korvet ve hücumbot da dalgalanır', () => {
    for (const id of ['patrol_boat', 'torpedo_boat', 'corvette', 'gunboat']) {
      expect(enemyById(id).weave, id).toBeGreaterThan(0);
    }
    const w = world({ enemy: 'patrol_boat', pattern: 'sea', count: 1 });
    const t = trace(w, 30);
    const s = [...t.values()][0]!;
    const xs = s.map((p) => p.x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(1.5);
    const yaws: number[] = [];
    const w2 = world({ enemy: 'patrol_boat', pattern: 'sea', count: 1 });
    for (let i = 0; i < 60 * 30; i++) {
      w2.step(idle);
      const b = w2.enemies[0];
      if (b) yaws.push(Math.abs((b.yaw ?? BOAT_YAW_DOWN) - BOAT_YAW_DOWN));
    }
    expect(Math.max(...yaws)).toBeLessThanOrEqual(BOAT_YAW_CLAMP + 1e-9);
  });
});

describe('harita çeşitliliği ve determinizm', () => {
  it('her haritada: birden çok formasyon (line/v/stagger/snake/pair) ve yay girişi; arc girişi olan jet/helikopter/dron', () => {
    for (const m of MAPS) {
      const air = m.spawns.filter((s) => ['swarm_drone', 'dart_drone', 'spark_drone', 'jet', 'interceptor', 'old_fighter', 'helicopter', 'tiltrotor', 'crop_duster', 'leaf_drone', 'fire_plane', 'cable_cabin'].includes(s.enemy));
      const patterns = new Set(air.map((s) => s.pattern));
      expect(patterns.size, `${m.id} desen çeşidi`).toBeGreaterThanOrEqual(4);
      expect(patterns.has('stagger') || patterns.has('pair'), `${m.id} kademe/karşılıklı`).toBe(true);
      const arcs = air.filter((s) => s.entry === 'arc');
      expect(arcs.length, `${m.id} yay girişi`).toBeGreaterThanOrEqual(4);
      expect(new Set(arcs.map((s) => s.enemy)).size, `${m.id} yay giren türler`).toBeGreaterThanOrEqual(2);
    }
  });

  it('aynı harita, aynı girdi: düşman izleri bire bir aynı (rng yalnız World akışından)', () => {
    const run = (): string => {
      const w = new World({ ...mapById('1-3'), length: 400 }, 'tb2', { god: true });
      const log: string[] = [];
      for (let i = 0; i < 60 * 40; i++) {
        w.step(idle);
        if (i % 10 === 0) for (const e of w.enemies) if (e.def.layer === 'air') log.push(`${e.uid}:${e.x.toFixed(4)}:${(e.z - w.scroll).toFixed(4)}`);
      }
      return log.join(',');
    };
    const a = run();
    expect(a.length).toBeGreaterThan(100);
    expect(run()).toBe(a);
  });
});

describe('modele uygun hareket', () => {
  for (const pattern of ['pair', 'line'] as const) {
    it(`teleferik kabini (${pattern}): halattan ayrılmaz, geri dönmez, ekranı bir kenardan öbürüne çapraz geçip iner`, () => {
      const w = world({ enemy: 'cable_cabin', pattern, count: 2, x: 3 });
      const ropes = new Map<number, number>();
      const tr = trace(w, 30, (q) => {
        for (const e of q.enemies) {
          const c = e.cable!;
          expect(Math.abs(e.z - (c.z + c.k * e.x))).toBeLessThan(1e-6);
          expect(Math.abs(c.k)).toBeGreaterThan(0.2);
          ropes.set(e.uid, c.z);
        }
      });
      expect(tr.size).toBe(2);
      expect(new Set(ropes.values()).size).toBe(pattern === 'pair' ? 2 : 1);
      for (const a of tr.values()) {
        const dir = Math.sign(a[a.length - 1]!.x - a[0]!.x);
        for (let i = 1; i < a.length; i++) expect((a[i]!.x - a[i - 1]!.x) * dir).toBeGreaterThanOrEqual(-1e-9);
        expect(Math.abs(a[a.length - 1]!.x - a[0]!.x)).toBeGreaterThan(FIELD.halfW * 2 + 5);
        // ekranın içinden geçer
        expect(a.filter((s) => onScreen(s.x, 9.8, s.rel)).length * DT).toBeGreaterThan(3);
      }
      expect(w.enemies).toHaveLength(0);
    });
  }

  it('ilaçlama uçağı havada asılı kalmaz: ekranda hep ilerler ve çıkar', () => {
    const w = world({ enemy: 'crop_duster', pattern: 'line', count: 1, x: 5 });
    w.player.x = -8;
    const [a] = [...trace(w, 25).values()];
    for (let i = 1; i < a!.length; i++) expect(Math.hypot((a![i]!.x - a![i - 1]!.x) / DT, a![i]!.vrel)).toBeGreaterThan(4);
    expect(w.enemies).toHaveLength(0);
  });

  it('bina boss yerinden kıpırdamaz; uçak boss hiç durmaz', () => {
    for (const d of ['howitzer_base', 'substation', 'cable_station', 'dam_keeper']) {
      const e = enemyById(d);
      expect([e.rooted, e.speed, e.weave, e.maneuver], d).toEqual([true, 0, 0, undefined]);
    }
    for (const d of ['bomber', 'bomber_heavy', 'ace_fighter', 'water_bomber']) expect(enemyById(d).flies, d).toBe(true);
  });
});

describe('ateş stilleri', () => {
  it('bir bölümün sıradan düşmanları birbirinin aynısı ateş etmez; Bölüm 3 ve 4 kendi stilini kullanır', () => {
    const style = (id: string): string | null => {
      const e = enemyById(id);
      const w = e.weapons?.[0];
      if (w) return [w.pattern, w.shots ?? w.burst ?? 1, w.shot ?? '', Math.round(w.speed)].join('/');
      return e.fire ? ['fire', e.fire.shots ?? 1, e.fire.shot ?? '', Math.round(e.fire.speed)].join('/') : null;
    };
    const used = new Map<string, Set<string>>();
    for (const m of MAPS) {
      const s = used.get(m.id[0]!) ?? new Set<string>();
      for (const ev of m.spawns) if (!enemyById(ev.enemy).boss) s.add(ev.enemy);
      used.set(m.id[0]!, s);
    }
    for (const [ch, ids] of used) {
      const st = [...ids].map((id) => style(id)).filter((x) => x !== null);
      expect(new Set(st).size, `bölüm ${ch}`).toBe(st.length);
    }
    const own = (ch: string) => [...used.get(ch)!].map((id) => style(id)).filter((x) => x !== null);
    const four = [...used.get('4')!].filter((id) => !used.get('3')!.has(id)).map((id) => style(id)).filter((x) => x !== null);
    for (const x of four) expect(own('3')).not.toContain(x);
  });
});
