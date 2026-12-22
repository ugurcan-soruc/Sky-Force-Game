import { describe, expect, it } from 'vitest';
import {
  ENEMY_BULLET_CAP_BOSS,
  ESCAPE_MARGIN,
  ESCAPE_REACT,
  World,
  enemyById,
  mapById,
  type Enemy,
  type EnemyDef,
  type InputFrame,
  type MapDef,
  type SpawnEvent,
  type WeaponDef,
} from '../src';
import { dodge, escapeCasesPerMap, SHIFTS } from './escape.helpers';

/** kaçış garantisi: düşman mermileri oyuncunun kaçamayacağı duvar oluşturmaz, üst üste binmez, toplam sayı sınırlı */
const NEUTRAL = { hp: 1, fireInterval: 1, bulletSpeed: 1, easeIn: 1, easeLen: 1 };
const emptyMap = (): MapDef => ({ ...mapById('1-1'), length: 5000, spawns: [], tuning: NEUTRAL });
const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
/**
 * sahne: oyuncudan eşit uzaklıkta (yay üzerinde) yan yana 3 hover gemi, hepsi aynı anda 9'lu fan ateşler (mermiler aynı anda varır);
 * oyuncu ölümsüz değil, isabet sayılır
 */
function wall(noEscapeCheck: boolean) {
  const w = new World(emptyMap(), 'tb2', { noEscapeCheck });
  const weapons: WeaponDef[] = [{ at: [0, 0], interval: 1, speed: 8, damage: 1, pattern: 'fan', shots: 9, spread: 0.12, delay: 0.2 }];
  const def: EnemyDef = { ...enemyById('gunboat'), behavior: 'hover', fire: null, hp: 1e9, weapons };
  const xs = [-9.5, 0, 9.5];
  const R = 24;
  const ships: Enemy[] = xs.map((x, i) => ({
    uid: 900 + i, def, aim: Math.PI, x, y: 0, z: w.player.z + Math.sqrt(R * R - x * x), hp: 1e9, maxHp: 1e9, t: 0, baseX: x, phase: 0, vx: 0, vz: 0, hx: 0, hz: -1,
    fireCd: 0, pattern: 'sea', hitFlash: 1,
    weapons: weapons.map((k) => ({ cd: k.delay ?? 0, burstLeft: 0, burstAngle: 0, salvo: 0 })),
  }));
  w.enemies.push(...ships);
  const pin = () =>
    ships.forEach((s, i) => {
      s.x = xs[i]!;
      s.z = w.player.z + Math.sqrt(R * R - xs[i]! * xs[i]!);
    });
  /** frames kare boyunca; her kare input üretilir. closed: kaçışın kapalı olduğu kare (tepki gecikmeli/gecikmesiz), hits: oyuncuya isabet */
  const run = (frames: number, input: (w: World) => InputFrame, react: number) => {
    let closed = 0;
    let hits = 0;
    const p = w.player;
    for (let f = 0; f < frames; f++) {
      pin();
      p.hp = p.maxHp;
      p.invuln = 0;
      w.step(input(w));
      if (p.hp < p.maxHp) hits++;
      if (!w.escapeOpen([], undefined, react)) closed++;
    }
    return { closed, hits };
  };
  return { w, run };
}

describe('kaçış garantisi (World.escapeOpen)', () => {
  it('yan yana 3 gemi aynı anda 9 mermili fan ateş eder: denetim açıkken kaçış (tepki gecikmeli) hep açık, kapalıyken kapanır', () => {
    // oyuncu yerinde; ilk saniyede mermiler henüz uzaktadır: kapanma yalnız salvoların kendisinden gelir
    const first = (noEscapeCheck: boolean) => {
      const { w, run } = wall(noEscapeCheck);
      const r = run(60, () => idle, ESCAPE_REACT);
      return { ...r, w };
    };
    const on = first(false);
    expect(on.w.fireStats.salvos).toBeGreaterThan(0); // sahne gerçekten ateş ediyor
    expect(on.w.fireStats.deferredEscape, JSON.stringify(on.w.fireStats)).toBeGreaterThan(0); // ve denetim gerçekten salvo erteliyor
    expect(on.closed).toBe(0);
    const off = first(true);
    expect(off.w.fireStats.deferredEscape).toBe(0);
    expect(off.closed).toBeGreaterThan(0); // denetimsiz aynı sahne kaçışsız duruma düşer
  });

  it('aynı sahnede kaçan botla (escapeAim) 20 sn: isabet yok, kaçış (gecikmesiz) her karede açık', () => {
    const { w, run } = wall(false);
    const r = run(60 * 20, (ww) => dodge(ww, 0), 0);
    expect(r.hits).toBe(0);
    expect(r.closed).toBe(0);
    expect(w.fireStats.salvos).toBeGreaterThan(3); // ekran tavanı (ENEMY_BULLET_CAP): sahada aynı anda tek 9'lu fan
  });

  it('escapeOpen: oyuncunun hattını kaplayan sıkı mermi sırası kapalı, boşluklu sıra açık', () => {
    const w = new World(emptyMap(), 'tb2', { god: true });
    w.step(idle);
    const p = w.player;
    const row = (gap: number) => {
      const out = [];
      for (let x = -12; x <= 12; x += gap) out.push({ x, y: 0, z: p.z + 12, vx: 0, vz: w.scrollSpeed - 8, dmg: 1, life: 4 });
      return out;
    };
    expect(w.escapeOpen(row(0.5))).toBe(false); // duvar: boşluk yok
    expect(w.escapeOpen(row(8))).toBe(true); // geniş boşluklar
    expect(w.escapeOpen([])).toBe(true);
  });

  it('üst üste mermi: aynı noktadan aynı yöne iki mermi istenince ikincisi üretilmez', () => {
    const gun: WeaponDef = { at: [0, 0], interval: 5, speed: 8, damage: 5, pattern: 'aimed', delay: 0.1 };
    const count = (at2: [number, number]) => {
      const w = new World(emptyMap(), 'tb2', { god: true });
      const weapons: WeaponDef[] = [gun, { ...gun, at: at2 }];
      const def: EnemyDef = { ...enemyById('gunboat'), behavior: 'hover', fire: null, hp: 1e9, weapons };
      w.enemies.push({
        uid: 900, def, aim: Math.PI, x: -4, y: 0, z: w.scroll + 25, hp: 1e9, maxHp: 1e9, t: 0, baseX: -4, phase: 0, vx: 0, vz: 0, hx: 0, hz: -1,
        fireCd: 0, pattern: 'sea', hitFlash: 1, weapons: weapons.map((k) => ({ cd: k.delay ?? 0, burstLeft: 0, burstAngle: 0, salvo: 0 })),
      });
      const e = w.enemies[0]!;
      for (let f = 0; f < 12; f++) {
        e.x = -4;
        e.z = w.scroll + 25;
        w.step(idle);
      }
      return { bullets: w.enemyBullets.length, deduped: w.fireStats.deduped };
    };
    expect(count([0, 0])).toEqual({ bullets: 1, deduped: 1 });
    expect(count([0, 0.3])).toEqual({ bullets: 1, deduped: 1 }); // 0,6 birimin altında: yine üst üste
    expect(count([2, 0])).toEqual({ bullets: 2, deduped: 0 }); // 2 birim yanda: ayrı mermi
  });

  it('ekran tavanı (boss varken ENEMY_BULLET_CAP_BOSS): tavanı aşacak salvo ertelenir, sığan salvo atılır', () => {
    const run = (fake: number) => {
      const w = new World(emptyMap(), 'tb2', { god: true, noEscapeCheck: true });
      const weapons: WeaponDef[] = [{ at: [0, 0], interval: 9, speed: 8, damage: 5, pattern: 'fan', shots: 8, spread: 0.1, delay: 0.1 }];
      const def: EnemyDef = { ...enemyById('gunboat'), behavior: 'hover', fire: null, hp: 1e9, weapons, boss: 'mini' };
      const e: Enemy = {
        uid: 900, def, aim: Math.PI, x: -4, y: 0, z: w.scroll + 25, hp: 1e9, maxHp: 1e9, t: 0, baseX: -4, phase: 0, vx: 0, vz: 0, hx: 0, hz: -1,
        fireCd: 0, pattern: 'sea', hitFlash: 1, weapons: [{ cd: 0.1, burstLeft: 0, burstAngle: 0, salvo: 0 }], bossState: 'hold',
      };
      w.enemies.push(e);
      for (let i = 0; i < fake; i++) w.enemyBullets.push({ x: 9 + (i % 5) * 0.01, y: 0, z: w.scroll + 6 + i * 0.9, vx: 0, vz: w.scrollSpeed, dmg: 0, life: 3, shot: 'shell', y0: 0 });
      for (let f = 0; f < 20; f++) {
        e.z = w.scroll + 25;
        w.step(idle);
      }
      return { n: w.enemyBullets.length, salvos: w.fireStats.salvos, capDefers: w.fireStats.deferredCap };
    };
    const fits = run(ENEMY_BULLET_CAP_BOSS - 8);
    expect(fits.salvos).toBe(1);
    expect(fits.n).toBe(ENEMY_BULLET_CAP_BOSS);
    const over = run(ENEMY_BULLET_CAP_BOSS - 7);
    expect(over.salvos).toBe(0);
    expect(over.capDefers).toBeGreaterThan(0);
    expect(over.n).toBe(ENEMY_BULLET_CAP_BOSS - 7);
  });

  it('seri: kabulde rezerve edilen her mermi, gemi hareket edip dönse de, rezerve adımında birebir aynı konum/hızla atılır', () => {
    const w = new World(emptyMap(), 'tb2', { god: true });
    const weapons: WeaponDef[] = [{ at: [0.8, 1.2], interval: 0.9, speed: 7, damage: 1, pattern: 'burst', burst: 4, burstGap: 0.07, delay: 0.1 }];
    const def: EnemyDef = { ...enemyById('gunboat'), behavior: 'hover', fire: null, hp: 1e9, weapons };
    const e: Enemy = {
      uid: 900, def, aim: Math.PI, x: -3, y: 0, z: w.scroll + 22, hp: 1e9, maxHp: 1e9, t: 0, baseX: -3, phase: 0, vx: 0, vz: 0, hx: 0, hz: -1,
      fireCd: 0, pattern: 'sea', hitFlash: 1, weapons: [{ cd: 0.1, burstLeft: 0, burstAngle: 0, salvo: 0 }],
    };
    w.enemies.push(e);
    const dt = 1 / 60;
    const snaps = new Map<object, { at: number; x: number; z: number; vx: number; vz: number; life: number }>();
    let reserved = 0;
    let emitted = 0;
    const p = w.player;
    for (let f = 0; f < 60 * 6; f++) {
      // gemi düzensiz yanal hareket eder ve döner: öngörü (namlu x hız) gerçekle tutmaz, ama atılan mermi rezerveyle aynıdır
      e.x = -3 + 2 * Math.sin(f * 0.11) + 0.5 * Math.sin(f * 0.37);
      e.z = w.scroll + 22 + Math.sin(f * 0.05);
      e.yaw = 0.4 * Math.sin(f * 0.07);
      p.x = 3 * Math.sin(f * 0.02);
      w.step(idle);
      for (const b of w.enemyBullets) {
        const s = snaps.get(b);
        if (!s || s.at < 0) continue;
        // atıldığı adımda bir kez ilerlemiş olmalı
        expect(w.frame).toBe(s.at);
        expect([b.x, b.z, b.vx, b.vz, b.life]).toEqual([s.x + s.vx * dt, s.z + s.vz * dt, s.vx, s.vz, s.life - dt]);
        s.at = -1;
        emitted++;
      }
      for (const r of w.reservedShots) {
        if (snaps.has(r.bullet)) continue;
        const b = r.bullet;
        snaps.set(b, { at: r.at, x: b.x, z: b.z, vx: b.vx, vz: b.vz, life: b.life });
        reserved++;
        expect(r.at).toBeGreaterThan(w.frame);
      }
    }
    expect(reserved).toBeGreaterThan(10);
    // gemi hep canlı ve ekranda: rezerve edilenin tamamı (son serinin bekleyenleri hariç) atıldı
    expect(emitted).toBe(reserved - w.reservedShots.length);
    expect(w.fireStats.deduped).toBe(0);
  });

  it('oyuncu bir merminin pay bandının içinde ama isabet almıyorsa model banttan çıkış yolu bulur; mermi gövdedeyse kapalı', () => {
    const w = new World(emptyMap(), 'tb2', { god: true });
    w.step(idle);
    const p = w.player;
    const hit = w.stats.hit;
    const edge = (hit.span / 2) * 0.9 + 0.15; // kanat ucunda isabet sınırı (HIT_SPAN_K, ENEMY_BULLET_HIT_R)
    // kanat hizasında, isabet sınırının 0,1 dışında (ESCAPE_MARGIN 0,25 bandının içinde), yavaşça aşağı akan mermi
    const at = (dx: number) => [{ x: p.x + dx, y: 0, z: p.z + hit.wingZ, vx: 0, vz: w.scrollSpeed - 1, dmg: 1, life: 3 }];
    expect(w.escapeOpen(at(edge + 0.1), undefined, 0, ESCAPE_MARGIN)).toBe(true);
    expect(w.escapeOpen(at(edge - 0.1), undefined, 0, 0)).toBe(false); // şimdiki karede isabet
  });

  it('kamikaze dron (snake dokuması ve oyuncuya dönüş dahil) kaçış modelinde: kaçan bot çarpılmaz, paysız/gecikmesiz kaçış hep açık', () => {
    // Bölüm 2 dron grupları (2-1/2-6/2-10'da usta botu dronlara çarpıp ölüyordu): model dronu görmezse bot yerinde kalıp çarpılır;
    // ekran kenarında (x 7,5) dönen dron oyuncuyu köşeye sıkıştırır (dönüş kaçışı kapatıyorsa ertelenmeli)
    const spawns: SpawnEvent[] = [
      { at: 10, enemy: 'dart_drone', pattern: 'snake', count: 5, x: 3, width: 12 },
      { at: 40, enemy: 'dart_drone', pattern: 'line', count: 5, x: 0, width: 12 },
      { at: 70, enemy: 'dart_drone', pattern: 'v', count: 5, x: -2, width: 12 },
      { at: 100, enemy: 'dart_drone', pattern: 'stagger', count: 5, x: -3, width: 12 },
      { at: 130, enemy: 'dart_drone', pattern: 'snake', count: 5, x: -4, width: 12 },
    ];
    for (const want of [0, 7.5]) {
      const w = new World({ ...emptyMap(), spawns }, 'tb2');
      const p = w.player;
      let rams = 0;
      let closed = 0;
      for (let f = 0; f < 60 * 45; f++) {
        p.hp = p.maxHp;
        p.invuln = 0;
        // dronlar vurularak düşmesin: hepsi oyuncuya ulaşır
        for (const e of w.enemies) if (e.def.behavior === 'swarm' && e.hp > 0) e.hp = 1e9;
        w.step(dodge(w, want));
        if (w.events.some((ev) => ev.type === 'playerHit')) rams++;
        if (!w.escapeOpen([], undefined, 0, 0)) closed++;
      }
      expect(w.spawned).toBe(25);
      expect({ want, rams, closed }).toEqual({ want, rams: 0, closed: 0 });
    }
  });

  it('alana henüz girmemiş snake dronunun dokuması kaçış modelinde: girdiği karenin ardından başlayan dokuma öngörülür', () => {
    // 2-7 t=133: yayını yeni bitiren snake dronu (entered henüz false) model düz sayıyordu; alana girdiği karenin ardından başlayan
    // sinüs dokuması kabul edilmiş kaçış yolunu kapattı (paysız/gecikmesiz kapalı, ardından isabet). Dron oyuncunun 3 birim
    // önünde doğar (rel <= 3: oyuncuya dönmez, yörünge yalnız düz + dokuma); yerinde duran oyuncu için model (tepki süresi
    // ufku aşar: hiç kıpırdamaz) isabeti sim'le aynı öngörmeli
    const def = enemyById('dart_drone');
    const got: string[] = [];
    const want: string[] = [];
    for (const dx of [1, 2, 3, 3.5, 4, 5, -1, -2, -3, -4, -5]) {
      const w = new World(emptyMap(), 'tb2');
      w.step(idle);
      const p = w.player;
      const e: Enemy = {
        uid: 900, def, aim: Math.PI, x: p.x + dx, y: 0, z: p.z + 3, hp: 1e9, maxHp: 1e9, t: 0, baseX: p.x + dx, phase: dx > 0 ? Math.PI : 0,
        vx: 0, vz: 0, hx: 0, hz: -1, fireCd: 0, pattern: 'snake', hitFlash: 1, entered: false,
      };
      w.enemies.push(e);
      const open = w.escapeOpen([], p.x, 99, 0);
      let hit = false;
      for (let f = 0; f < 120 && !hit; f++) {
        p.hp = p.maxHp;
        p.invuln = 0;
        e.hp = 1e9;
        w.step(idle);
        hit = w.events.some((ev) => ev.type === 'playerHit');
      }
      got.push(`${dx}:${open ? 'açık' : 'kapalı'}`);
      want.push(`${dx}:${hit ? 'kapalı' : 'açık'}`);
    }
    expect(got).toEqual(want);
  });

  it('alan kenarında seken dron kaçış modelinde: keepInField sekmesinden sonra geri dönen dronun isabeti sim ile aynı öngörülür', () => {
    // 3-9 (kayma 3) t=79,2: oyuncu sağ kenarda (x 7,86), dışa giden Kıvılcım dronu alan sınırında (x 10,5) yön çevirip oyuncunun
    // üstüne döndü; model dronu düz (alanın dışına) sayıyordu, kabul edilmiş kaçış yolu öngörülmeden kapandı. Dron oyuncunun en çok
    // 3 birim önünde (oyuncuya dönmez); yerinde duran oyuncu için model isabeti sim'le aynı öngörmeli
    const got: string[] = [];
    const want: string[] = [];
    for (const id of ['dart_drone', 'spark_drone']) {
      const def = enemyById(id);
      for (const [dx, dz, hx, snake] of [
        [1.5, 0, 1, false],
        [2.5, 0.5, 1, false],
        [3, 2, 0.9, false],
        [2, 0, 1, true],
        [2.5, 1, 0.95, true],
        [-17, 0, -1, false],
      ] as const) {
        const w = new World(emptyMap(), 'tb2');
        w.step(idle);
        const p = w.player;
        p.x = 7;
        const hz = -Math.sqrt(1 - hx * hx);
        const e: Enemy = {
          uid: 901, def, aim: Math.PI, x: p.x + dx, y: 0, z: p.z + dz, hp: 1e9, maxHp: 1e9, t: 0, baseX: p.x + dx, phase: 0,
          vx: 0, vz: 0, hx: Math.sign(dx) * Math.abs(hx), hz, fireCd: 0, pattern: snake ? 'snake' : 'line', hitFlash: 1, entered: true,
        };
        w.enemies.push(e);
        const open = w.escapeOpen([], p.x, 99, 0);
        let hit = false;
        for (let f = 0; f < 240 && !hit; f++) {
          p.hp = p.maxHp;
          p.invuln = 0;
          e.hp = 1e9;
          w.step(idle);
          hit = w.events.some((ev) => ev.type === 'playerHit');
        }
        const tag = `${id} ${dx},${dz},${hx}${snake ? ' snake' : ''}`;
        got.push(`${tag}:${open ? 'açık' : 'kapalı'}`);
        want.push(`${tag}:${hit ? 'kapalı' : 'açık'}`);
      }
    }
    expect(got).toEqual(want);
    // senaryo gerçekten sekmeyi sınıyor: en az bir dron sekip çarpıyor
    expect(want.some((s) => s.endsWith('kapalı'))).toBe(true);
  });

  describe('tüm haritalar, hedef kayması 0: hasar yok, paysız/gecikmesiz kaçış hep açık, mermi üst sınırın altında; mermi/erteleme raporu', () => {
    // kural: kabul payla (ESCAPE_MARGIN) ve tepki gecikmesiyle bir yol bırakır; model sim'le kare kare aynı olduğundan
    // o yolu izleyen oyuncuda paysız/gecikmesiz kaçış asla kapanmaz. Eşik yok: 0 kare. Satırlar denge raporudur.
    escapeCasesPerMap([SHIFTS[2]]);
  });
});
