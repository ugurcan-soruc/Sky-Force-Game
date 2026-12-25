import { describe, expect, it } from 'vitest';
import {
  BOMB_RADIUS,
  CAM_DZ,
  CAM_Y,
  FIELD,
  HIT_SPAN_K,
  MAPS,
  SCROLL_SPEED,
  World,
  aircraftById,
  coastX,
  enemyById,
  hullHalfLen,
  hullHalfWid,
  mapById,
  onScreen,
  type Enemy,
  type EnemyDef,
  type InputFrame,
  type MapDef,
  type MapTuning,
  type SpawnEvent,
  type WeaponDef,
  type WorldEvent,
} from '../src';

/** zorluk çarpanları nötr: silah zamanlama/can testleri harita zorluğundan etkilenmez */
const NEUTRAL: MapTuning = { hp: 1, bossHp: 1, fireInterval: 1, bulletSpeed: 1, easeIn: 1, easeLen: 1 };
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
  const w = new World(map, 'tb2', { god: true, noEscapeCheck: true });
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
        // beam/blast mermi değil tehlikedir: hız 0
        if (w.pattern === 'beam' || w.pattern === 'blast' || w.pattern === 'mine') expect(w.speed).toBe(0);
        else expect(w.speed).toBeGreaterThan(0);
        expect(w.damage).toBeGreaterThan(0);
        expect(['aimed', 'fan', 'ring', 'burst', 'spiral', 'homing', 'beam', 'blast', 'sweep', 'flank', 'mine']).toContain(w.pattern);
        if (w.pattern === 'ring' || w.pattern === 'spiral') expect(w.speed).toBeLessThanOrEqual(5); // halka ve sarmal mermileri yavaş
      }
    }
    expect(enemyById('destroyer').weapons!.some((w) => w.pattern === 'ring' && (w.shots ?? 0) >= 12)).toBe(true);
    expect(enemyById('frigate').weapons!.some((w) => w.pattern === 'ring' && w.enraged === 0.5)).toBe(true);
  });

  it('boss silahları: muhrip 6+ taret + 1 halka, fırkateyn 4+ taret + 1 halka; her silahın at noktası gövde kutusunun içinde', () => {
    for (const [id, turrets] of [
      ['destroyer', 6],
      ['frigate', 4],
    ] as const) {
      const d = enemyById(id);
      expect(d.hull, id).toBeDefined();
      const ws = d.weapons!;
      // temel (1. evre) silah takımı: evre/parça kapılı yeni kalıplar boss_phases.test.ts'te
      const base = ws.filter((w) => w.from === undefined && w.down === undefined);
      expect(base.filter((w) => w.pattern === 'ring').length, id).toBe(1);
      expect(base.filter((w) => w.pattern !== 'ring').length, id).toBeGreaterThanOrEqual(turrets);
      for (const w of ws) {
        expect(Math.abs(w.at[0]), `${id} ${w.pattern} x`).toBeLessThanOrEqual(hullHalfWid(d));
        expect(Math.abs(w.at[1]), `${id} ${w.pattern} z`).toBeLessThanOrEqual(hullHalfLen(d));
      }
      // radius kaba boyut (sıralama, efekt ölçeği, kıyı testi); gövde yarı boyu ondan uzun, yarı eni kısa
      expect(hullHalfLen(d)).toBeGreaterThan(d.radius);
      expect(hullHalfWid(d)).toBeLessThan(d.radius);
    }
  });

  it('boss ateş yoğunluğu (mermi x hasar / sn, ritim dahil) ritim öncesi tasarımdan %30-50 az ama tehditkâr; salvolar tek ana yığılmaz', () => {
    // ritimli ateş (volley) öncesi tasarım (1 bar = 1 hasar ölçeğine oranlı): normal ve öfkeli
    const PRE = { frigate: [8.3, 12.0], destroyer: [13.1, 18.9] } as const;
    const density = (id: string, rage: boolean) => {
      const d = enemyById(id);
      const raw = d.weapons!.filter((w) => w.from === undefined && w.down === undefined).reduce((n, w) => {
        // spiral = kol x atış, homing = 1, beam/blast (tehlike) mermi yoğunluğuna girmez
        const per =
          w.pattern === 'beam' || w.pattern === 'blast'
            ? 0
            : w.pattern === 'burst'
              ? (w.burst ?? 3)
              : w.pattern === 'aimed' || w.pattern === 'homing'
                ? 1
                : w.pattern === 'spiral'
                  ? (w.arms ?? 2) * (w.shots ?? 6)
                  : (w.shots ?? (w.pattern === 'ring' ? 8 : 3));
        const iv = w.interval * (rage && w.enraged !== undefined ? 0.6 : 1);
        return n + (per * w.damage) / iv;
      }, 0);
      const v = d.volley!;
      return (raw * v.on) / (v.on + v.off * (rage ? 0.7 : 1));
    };
    const LOW = 0.15;
    for (const id of ['frigate', 'destroyer'] as const) {
      expect(density(id, false), id).toBeLessThanOrEqual(PRE[id][0] * 0.7);
      expect(density(id, false), id).toBeGreaterThanOrEqual(PRE[id][0] * LOW); // zorluk raporu (2026-12): boss ateşi yumuşatıldı, alt sınır %15 (tehditkâr kalır)
      expect(density(id, true), id).toBeLessThanOrEqual(PRE[id][1] * 0.7);
      expect(density(id, true), id).toBeGreaterThanOrEqual(PRE[id][1] * LOW);
      // her silahın ilk atışı ayrı bir an: kaçış koridoru kalsın
      const delays = enemyById(id).weapons!.map((w) => w.delay!);
      expect(new Set(delays.map((x) => x.toFixed(2))).size, id).toBe(delays.length);
    }
  });

  it('boss ritmi: fırkateyn ve muhrip volley tanımlı, ateş fazı >= 2 sn ve sessiz faz >= 2 sn (nefes payı)', () => {
    for (const id of ['frigate', 'destroyer']) {
      const v = enemyById(id).volley!;
      expect(v, id).toBeDefined();
      expect(v.on, id).toBeGreaterThanOrEqual(2);
      expect(v.off, id).toBeGreaterThanOrEqual(2);
    }
  });

  it('boss fan/ring: 15 birimde komşu mermi aralığı >= oyuncu çarpışma çapı + 1.5 (kaçış boşluğu)', () => {
    // oyuncu vuruş genişliği: kanat yarı eni = span/2 x HIT_SPAN_K (başlangıç uçağı tb2)
    const r = (aircraftById('tb2').stats.hit.span / 2) * HIT_SPAN_K;
    const need = 2 * r + 1.5;
    for (const id of ['frigate', 'destroyer']) {
      for (const w of enemyById(id).weapons!) {
        if (w.pattern !== 'fan' && w.pattern !== 'ring') continue;
        const n = w.shots ?? (w.pattern === 'ring' ? 8 : 3);
        const step = w.pattern === 'ring' ? (Math.PI * 2) / n : (w.spread ?? 0.3);
        const gap = 2 * 15 * Math.sin(step / 2);
        expect(gap, `${id} ${w.pattern} x${n}`).toBeGreaterThanOrEqual(need);
      }
    }
  });

  it('boss bekleme konumunda gövdenin tamamı ve tüm taretler ekranda (sim ekran modeli)', () => {
    for (const id of ['frigate', 'destroyer']) {
      const d = enemyById(id);
      const dz = FIELD.maxDz + d.hold!;
      // görsel gövde ~ kutudan biraz uzun; taret güvertesi ~3 birim yüksekte
      const margin = 1.5;
      for (const w of d.weapons!) expect(onScreen(w.at[0], 3, dz + w.at[1]), `${id} ${w.pattern}`).toBe(true);
      expect(onScreen(0, 3, dz + hullHalfLen(d) + margin), `${id} pruva`).toBe(true);
      expect(onScreen(0, 0, dz - hullHalfLen(d) - margin), `${id} kıç`).toBe(true);
      expect(onScreen(hullHalfWid(d) + margin, 0, dz), `${id} yan`).toBe(true);
    }
  });

  it('gövde kutusu (hull): kanat taretinin üstüne düşen oyuncu mermisi isabet eder, gövde dışı ıska', () => {
    const w = new World({ ...mapById('1-1'), length: 5000, spawns: [], tuning: NEUTRAL }, 'tb2', { god: true });
    const d = { ...enemyById('destroyer'), hitBox: undefined };
    const e: Enemy = {
      uid: 901, def: d, aim: Math.PI, x: 0, y: 0, z: w.scroll + 26, hp: 1e9, maxHp: 1e9, t: 0, baseX: 0, phase: 0,
      vx: 0, vz: 0, hx: 0, hz: -1, fireCd: 0, pattern: 'sea', hitFlash: 1, yaw: 0,
    };
    w.enemies.push(e);
    // mermiyi kamera ışığı geminin (x, z) noktasından geçecek biçimde yerleştir (izdüşüm = (x, z))
    const shoot = (dx: number, dz: number) => {
      const by = 6.7;
      const camZ = w.scroll + CAM_DZ;
      const t = (CAM_Y - e.y) / (CAM_Y - by);
      const tx = e.x + dx;
      const tz = e.z + dz;
      w.bullets = [{ x: tx / t, y: by, z: camZ + (tz - camZ) / t, vx: 0, vz: 0, dmg: 1, life: 1, kind: 'mam_c' as const }];
      const hp0 = e.hp;
      (w as unknown as { collide(): void }).collide();
      const hit = e.hp < hp0;
      e.hp = hp0;
      return hit;
    };
    const hw = hullHalfWid(d);
    const hl = hullHalfLen(d);
    // sağ/sol küçük kanat tareti ve ana taretler
    for (const [dx, dz] of [[3.07, 2.59], [-3.07, -4.94], [0, 6.91], [0, -7.26]] as const) expect(shoot(dx, dz), `taret ${dx},${dz}`).toBe(true);
    // eski daire (radius 7.2) bu noktaları da vururdu; kutu yan/boy sınırında keser
    expect(shoot(hw - 0.05, 0)).toBe(true);
    expect(shoot(hw + 0.4, 0)).toBe(false);
    expect(shoot(0, hl - 0.05)).toBe(true);
    expect(shoot(0, hl + 0.4)).toBe(false);
    expect(shoot(hw + 0.4, hl + 0.4)).toBe(false); // köşe dışı (dairede kalırdı)
    // hull yoksa eski daire: aynı gemi, kutusuz tanım
    const plain: Enemy = { ...e, def: { ...d, hull: undefined } };
    w.enemies = [plain];
    e.hp = 1e9;
    const hp0 = plain.hp;
    const r = d.radius;
    const t = (CAM_Y - plain.y) / (CAM_Y - 6.7);
    const camZ = w.scroll + CAM_DZ;
    w.bullets = [{ x: (plain.x + r * 0.7) / t, y: 6.7, z: camZ + (plain.z + r * 0.7 - camZ) / t, vx: 0, vz: 0, dmg: 1, life: 1, kind: 'mam_c' as const }];
    (w as unknown as { collide(): void }).collide();
    expect(plain.hp).toBeLessThan(hp0);
  });

  it('gövde kutusu: bomba yalnız gövdeye yakın patlarsa vurur', () => {
    const w = new World({ ...mapById('1-1'), length: 5000, spawns: [], tuning: NEUTRAL }, 'tb2', { god: true });
    const d = enemyById('destroyer');
    const e: Enemy = {
      uid: 902, def: d, aim: Math.PI, x: 0, y: 0, z: w.scroll + 26, hp: 1e9, maxHp: 1e9, t: 0, baseX: 0, phase: 0,
      vx: 0, vz: 0, hx: 0, hz: -1, fireCd: 0, pattern: 'sea', hitFlash: 1, yaw: 0,
    };
    w.enemies.push(e);
    const bomb = (dx: number, dz: number) => {
      w.bombs = [{ id: 1, x0: 0, y0: 7, z0: 0, x: e.x + dx, z: e.z + dz, t: 99 }];
      const hp0 = e.hp;
      (w as unknown as { updateBombs(dt: number): void }).updateBombs(0);
      const hit = e.hp < hp0;
      e.hp = hp0;
      return hit;
    };
    expect(bomb(0, hullHalfLen(d) + BOMB_RADIUS - 0.2)).toBe(true); // pruva ucundan bir bomba yarıçapı
    expect(bomb(0, hullHalfLen(d) + BOMB_RADIUS + 0.3)).toBe(false);
    expect(bomb(hullHalfWid(d) + BOMB_RADIUS - 0.2, 0)).toBe(true);
    expect(bomb(hullHalfWid(d) + BOMB_RADIUS + 0.3, 0)).toBe(false);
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
    // iki salvo ekran tavanına (ENEMY_BULLET_CAP) sığsın diye 5'li halka
    const { w, collect } = arena([gun({ pattern: 'ring', shots: 5, interval: 1, speed: 3.6 })]);
    const evs = collect(130);
    expect(evs.length).toBe(2);
    expect(evs[0]!.bullets).toBe(5);
    expect(evs[1]!.bullets).toBe(5);
    const a1 = w.enemyBullets.slice(0, 5).map(angleOf);
    const a2 = w.enemyBullets.slice(5, 10).map(angleOf);
    for (let k = 1; k < 5; k++) expect(wrap(a1[k]! - a1[k - 1]!)).toBeCloseTo((Math.PI * 2) / 5, 5);
    const rot = wrap(a2[0]! - a1[0]!);
    expect(Math.abs(rot)).toBeGreaterThan(0.05);
    for (let k = 1; k < 5; k++) expect(wrap(a2[k]! - a1[k]!)).toBeCloseTo(rot, 5);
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

  describe('ritimli ateş (volley)', () => {
    const volleyDef = (weapons: WeaponDef[], volley: { on: number; off: number }): EnemyDef => ({
      ...enemyById('gunboat'), behavior: 'hover', fire: null, hp: 1e9, weapons, volley,
    });

    it('sessiz fazda hiç mermi yok, ateş fazında var; ilk faz ateş', () => {
      const ws = [gun({ interval: 0.2, delay: 0 })];
      const { collect } = arena(ws, { def: volleyDef(ws, { on: 1, off: 1 }) });
      const evs = collect(60 * 6);
      expect(evs.length).toBeGreaterThan(10);
      expect(evs[0]!.time).toBeLessThan(0.3); // ilk faz ateş
      for (const { time } of evs) {
        const ph = time % 2; // döngü: 0..1 ateş, 1..2 sessiz (kare payı 1.5 DT)
        expect(ph <= 1 + 1.5 * DT || ph >= 2 - 1e-9, `t=${time}`).toBe(true);      }
      // her ateş penceresinde (0-1, 2-3, 4-5) mermi var
      for (const k of [0, 2, 4]) expect(evs.some((x) => x.time > k && x.time <= k + 1 + DT), `pencere ${k}`).toBe(true);
    });

    it('sessiz fazda cd donar: delay on-süresiyle ölçülür, off sonrası patlama yok', () => {
      const ws = [gun({ interval: 5, delay: 0.5 })];
      const { w, e, step, collect } = arena(ws, { def: volleyDef(ws, { on: 0.3, off: 1 }) });
      for (let f = 0; f < 20; f++) step(); // 0.33 sn: on bitti
      const cdAfterOn = e.weapons![0]!.cd;
      expect(cdAfterOn).toBeGreaterThan(0.15);
      expect(cdAfterOn).toBeLessThan(0.25);
      for (let f = 0; f < 45; f++) step(); // ~1.08 sn: tamamen sessiz
      expect(e.weapons![0]!.cd).toBeCloseTo(cdAfterOn, 6);
      expect(w.enemyBullets.length).toBe(0);
      // ikinci ateş penceresi 1.3 sn'de başlar; kalan 0.2 sn sonra (1.5 sn) atış
      const evs = collect(60);
      expect(evs.length).toBe(1);
      expect(Math.abs(evs[0]!.time - 1.5)).toBeLessThan(3 * DT);
    });

    it('öfkede sessiz süre x0.7 kısalır', () => {
      const cycle = (hp: number) => {
        const ws = [gun({ interval: 0.1, delay: 0, enraged: 0.5 })];
        const { collect } = arena(ws, { hp, def: volleyDef(ws, { on: 1, off: 2 }) });
        const evs = collect(60 * 12).map((x) => x.time);
        // her ateş fazının ilk atışı: bir öncekinden >0.5 sn sonra gelen
        const starts = evs.filter((t, i) => i === 0 || t - evs[i - 1]! > 0.5);
        return starts[2]! - starts[1]!;
      };
      expect(cycle(1e9)).toBeCloseTo(3, 0);
      expect(cycle(0.4e9)).toBeCloseTo(2.4, 0);
    });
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
    escort: undefined,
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
    // boss hareketi: atılma ofseti (öne en çok maneuver.dz, öncesinde <= 1 birim geri çekilme)
    const dzM = enemyById('destroyer').maneuver?.dz ?? 0;
    for (const r of rels) {
      expect(r).toBeGreaterThanOrEqual(want - dzM - 1e-6);
      expect(r).toBeLessThanOrEqual(want + 1 + 1e-6);
    }
    expect(target).not.toBeNull();
    expect(target!.enemy).toBe('destroyer');
    expect(target!.boss).toBe('final');
    expect(target!.maxHp).toBe(enemyById('destroyer').hp);
    expect(target!.hp).toBeLessThanOrEqual(target!.maxHp);
    expect(xRange).toBeGreaterThan(0.3); // yanlara hafif salınır
  });

  it('muhrip ölene kadar bekleme çizgisinde durur: holdTime x3 sonra da hold, ekranda ve ateş ediyor; ölünce puan verip harita biter', () => {
    const w = new World(mapWith('destroyer', 60), 'tb2', { god: true });
    const holdTime = enemyById('destroyer').holdTime!;
    const want = FIELD.maxDz + (enemyById('destroyer').hold ?? 0);
    let holdSteps = 0;
    let fireLate = 0;
    let kills = 0;
    const goal = 3 * holdTime * 60;
    for (let i = 0; i < 60 * 30 + goal && holdSteps < goal; i++) {
      w.step(idle);
      keepAlive(w);
      for (const ev of w.events) if (ev.type === 'kill') kills++;
      const b = w.enemies[0];
      if (b?.bossState === 'hold') {
        holdSteps++;
        // ekranla birlikte, çıkmaz (atılma ofseti: öne en çok maneuver.dz, geri çekilme <= 1)
        expect(b.z - w.scroll).toBeGreaterThanOrEqual(want - (enemyById('destroyer').maneuver?.dz ?? 0) - 1e-6);
        expect(b.z - w.scroll).toBeLessThanOrEqual(want + 1 + 1e-6);
        if (holdSteps > 2 * holdTime * 60) for (const ev of w.events) if (ev.type === 'enemyFire') fireLate++;
      }
      expect(w.finished).toBe(false); // harita bitiş mesafesini (60) çok aşsa da boss yaşarken bitmez
    }
    expect(holdSteps).toBe(goal);
    expect(w.enemies[0]!.bossState).toBe('hold');
    expect(onScreen(w.enemies[0]!.x, 0, w.enemies[0]!.z - w.scroll)).toBe(true);
    expect(w.bossTarget()?.boss).toBe('final');
    expect(fireLate).toBeGreaterThan(8);
    expect(kills).toBe(0);
    expect(w.killScore).toBe(0);
    w.devKillAll();
    // deniz boss'u kaydırmayı tutmuştu: ölünce kaydırma yeniden başlar, harita sonuna varınca biter
    for (let i = 0; i < 60 * 30 && !w.finished; i++) w.step(idle);
    expect(w.kills).toBe(1);
    expect(w.killScore).toBeGreaterThan(0);
    expect(w.finished).toBe(true);
    expect(w.result?.cleared).toBe(true);
  });

  it('boss yaşarken harita bitmez (harita sonu ve +200 güvenlik sınırı dahil), ölünce biter', () => {
    const w = new World(mapWith('destroyer', 10), 'tb2', { god: true });
    // deniz boss'u bekleme evresinde kaydırmayı tutar: harita sonu + 200 güvenlik sınırı için kaydırma elle ilerletilir
    for (let i = 0; i < 60 * 30; i++) {
      w.step(idle);
      keepAlive(w);
      if (w.enemies[0]?.bossState === 'hold' && w.distance < w.map.length + 250) w.scroll += w.map.length + 260 - w.distance;
    }
    expect(w.distance).toBeGreaterThan(w.map.length + 200);
    expect(w.finished).toBe(false);
    expect(w.bossTarget()).not.toBeNull();
    w.devKillAll();
    // son boss ölünce Öz kristalleri oyuncuya uçar, ekran temizlenir, sonra biter (BOSS_OZ_GATHER_MAX üst sınırıyla)
    for (let i = 0; i < 60 * 8 && !w.finished; i++) w.step(idle);
    expect(w.finished).toBe(true);
    expect(w.kills).toBe(1);
  });

  it('final boss ölünce sahadaki diğer düşmanlar da patlar: boss son öldürülen düşmandır, harita BOSS_CLEAR_DELAY sonra biter', () => {
    const map: MapDef = {
      ...mapById('1-1'),
      length: 400,
      spawns: [{ at: 0, enemy: 'destroyer', pattern: 'sea', count: 1 }],
      tuning: NEUTRAL,
    };
    const w = new World(map, 'tb2', { god: true });
    for (let i = 0; i < 60 * 30 && !w.enemies.some((e) => e.def.id === 'destroyer' && e.bossState === 'hold'); i++) {
      w.step(idle);
      keepAlive(w);
    }
    const boss = w.enemies.find((e) => e.def.id === 'destroyer')!;
    expect(boss.finale).toBe(true);
    // boss tek başına gelir: eşlik eden düşman doğum kuyruğundan değil, doğrudan sahaya eklenir
    (w as unknown as { spawnGroup(ev: SpawnEvent): void }).spawnGroup({ at: 0, enemy: 'helicopter', pattern: 'pair', count: 2, x: 0, width: 10 });
    expect(w.enemies.filter((e) => e.def.id === 'helicopter' && e.hp > 0).length).toBe(2);
    boss.hp = 0;
    (w as unknown as { kill(e: unknown): void }).kill(boss);
    expect(w.finaleDownT).not.toBeNull();
    expect(w.enemies.every((e) => e.hp <= 0)).toBe(true);
    expect(w.kills).toBe(3);
    for (let i = 0; i < 60 * 12 && !w.finished; i++) w.step(idle);
    expect(w.finished).toBe(true);
    expect(w.result!.cleared).toBe(true);
    expect(w.spawned).toBe(3);
  });

  it('fırkateyn ara boss: yavaşlayıp bekleme çizgisine oturur, holdTime x3 sonra da ekranda durur (aşağı kaymaz)', () => {
    const w = new World(mapWith('frigate', 5000), 'tb2', { god: true });
    const holdTime = enemyById('frigate').holdTime!;
    const want = FIELD.maxDz + (enemyById('frigate').hold ?? 0);
    let hold = 0;
    let mini = false;
    for (let i = 0; i < 60 * (20 + 3 * holdTime); i++) {
      w.step(idle);
      keepAlive(w);
      const b = w.enemies[0];
      if (!b) break;
      if (b.bossState === 'hold') {
        hold++;
        mini ||= w.bossTarget()?.boss === 'mini';
        expect(b.z - w.scroll).toBeGreaterThanOrEqual(want - (enemyById('frigate').maneuver?.dz ?? 0) - 1e-6);
        expect(b.z - w.scroll).toBeLessThanOrEqual(want + 1 + 1e-6);
      }
    }
    expect(mini).toBe(true);
    expect(hold / 60).toBeGreaterThan(3 * holdTime);
    expect(w.enemies[0]?.bossState).toBe('hold');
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
