import { describe, expect, it } from 'vitest';
import { refill } from './boss.helpers';
import {
  ENEMIES,
  FIELD,
  World,
  enemyById,
  localToWorld,
  mapById,
  type Enemy,
  type InputFrame,
  type MapDef,
  type MapTuning,
  type WeaponDef,
  type WorldEvent,
} from '../src';

/**
 * boss namluları: yönlü (namlu) silahlar sağlam bağlı parçadan ateş eder (`part` tek, `parts` çok namlulu), kopan parçadan ateş çıkmaz;
 * gövde silahları (ring, gövde mayını, çekirdek fazı silahları) çekirdek konumundan ateş eder ve parçaya bağlanmaz.
 */
const NEUTRAL: MapTuning = { hp: 1, fireInterval: 1, bulletSpeed: 1, easeIn: 1, easeLen: 1 };
const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
type FireEv = Extract<WorldEvent, { type: 'enemyFire' }>;

const BOSSES = ENEMIES.filter((d) => d.boss);
/** namludan çıkan (yönlü) desenler: bir parçaya bağlı olmalı (çekirdek fazı silahı hariç) */
const DIRECTIONAL = new Set(['aimed', 'burst', 'fan', 'sweep', 'flank', 'spiral', 'homing']);
const WEAPON_COUNT: Record<string, number> = { frigate: 11, destroyer: 15, gunship: 9, bomber: 11, bomber_heavy: 15, siege_tank: 10, sub_boss: 10,
  heavy_lifter: 10, harvester: 10, howitzer_base: 11, substation: 10, ace_fighter: 11, walker_fortress: 11,
  tunnel_borer: 10, water_bomber: 11, feller: 10, cable_station: 12, dam_keeper: 11 };

const bound = (w: WeaponDef): boolean => w.part !== undefined || w.parts !== undefined;

function bossMap(id: string): MapDef {
  const ground = enemyById(id).behavior === 'ground';
  const m = mapById(ground ? '2-1' : '1-3');
  const theme = ground ? { ...m.theme, coast: { offset: -16, amp: 0.3, freq: 1, phase: 0 } } : m.theme;
  return { ...m, theme, terrain: ground ? undefined : m.terrain, length: 10, spawns: [{ at: 0, enemy: id, pattern: 'line', count: 1, x: 0 }], tuning: NEUTRAL };
}

/** boss bekleme (hold) evresinde, 3. evrede, ölümsüz oyuncu uzakta, kaçış denetimi kapalı */
function holdWorld(id: string): { w: World; e: Enemy } {
  const w = new World(bossMap(id), 'tb2', { god: true, noEscapeCheck: true });
  for (let i = 0; i < 60 * 90; i++) {
    w.player.hp = w.player.maxHp;
    w.step(idle);
    const e = w.enemies.find((x) => x.def.id === id);
    if (e?.bossState === 'hold') {
      refill(e);
      e.stage = 3;
      w.bullets = [];
      w.events = [];
      w.player.x = FIELD.halfW - 1;
      return { w, e };
    }
  }
  throw new Error(`${id}: hold evresine gelmedi`);
}

const partIdx = (e: Enemy, id: string): number => e.def.parts!.findIndex((p) => p.id === id);
const partWorld = (e: Enemy, k: number): [number, number] => localToWorld(e, e.def.parts![k]!.at);
const dist = (a: readonly [number, number], b: readonly [number, number]): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

interface Run {
  evs: FireEv[];
  /** her olay anında, ateş eden parçanın (ya da çekirdeğin) beklenen dünya konumu */
  expect: [number, number][];
  salvos: number;
}

/**
 * Yalnız `i`. silah ateş eder (diğer sayaçlar donuk); `dead` parçalar yok, kalanlar tam canlı; `core` çekirdek fazı bayrağı.
 * Her salvodan sonra sayaç sıfırlanır: `salvos` salvo ya da `maxF` kareye dek koşar.
 */
function drive(w: World, e: Enemy, i: number, dead: ReadonlySet<number>, core: boolean, salvos: number, maxF: number): Run {
  const sts = e.weapons!;
  for (let k = 0; k < sts.length; k++) {
    const s = sts[k]!;
    s.cd = 1e9;
    s.burstLeft = 0;
    s.warnLeft = undefined;
    s.warned = false;
    s.salvo = 0;
  }
  const st = sts[i]!;
  st.cd = 0;
  w.reservedShots.length = 0;
  // silahın evre penceresi (from..to) içinde kalan en yüksek evre
  const stage = Math.min(e.def.weapons![i]!.to ?? 3, 3) as 1 | 2 | 3;
  const evs: FireEv[] = [];
  const expectAt: [number, number][] = [];
  let last = 0;
  for (let f = 0; f < maxF && st.salvo < salvos; f++) {
    // her karede sabitle: parça durumu, evre, volley "açık", oyuncu mermisi yok
    e.hp = e.maxHp;
    e.stage = stage;
    e.phaseInvuln = 0;
    e.rageT = 0;
    e.volleyT = 0;
    e.salvoGap = 0;
    e.core = core;
    for (let k = 0; k < e.parts!.length; k++) {
      const p = e.parts![k]!;
      p.alive = !dead.has(k);
      p.hp = p.alive ? p.maxHp : 0;
    }
    w.bullets = [];
    w.enemyBullets.length = 0;
    w.player.hp = w.player.maxHp;
    w.player.x = FIELD.halfW - 1;
    w.step(idle);
    for (const ev of w.events) {
      if (ev.type !== 'enemyFire' || ev.weapon !== i) continue;
      evs.push(ev);
      expectAt.push(ev.part !== undefined ? partWorld(e, ev.part) : localToWorld(e, e.def.core!.at));
    }
    if (st.salvo > last) {
      last = st.salvo;
      st.cd = 0;
    }
  }
  return { evs, expect: expectAt, salvos: st.salvo };
}

describe('boss namlu verisi', () => {
  for (const d of BOSSES) {
    it(`${d.id}: silah sayısı korunur; part/parts geçerli; yönlü silah parçaya, gövde silahı çekirdeğe bağlı; >= 2 namlu parçası`, () => {
      const ids = d.parts!.map((p) => p.id);
      const ws = d.weapons!;
      expect(ws.length, `${d.id} silah sayısı`).toBe(WEAPON_COUNT[d.id]);
      const barrels = new Set<string>();
      ws.forEach((w, i) => {
        const tag = `${d.id} w${i} ${w.pattern}`;
        expect(w.part !== undefined && w.parts !== undefined, `${tag}: part ve parts birlikte olmaz`).toBe(false);
        if (w.parts) {
          expect(w.parts.length, `${tag}: parts en az 2`).toBeGreaterThanOrEqual(2);
          expect(new Set(w.parts).size, `${tag}: parts benzersiz`).toBe(w.parts.length);
          for (const id of w.parts) expect(ids, `${tag}: parts=${id}`).toContain(id);
          expect(DIRECTIONAL.has(w.pattern), `${tag}: parts yalnız yönlü desende`).toBe(true);
        }
        if (w.phase === 'core') {
          expect(bound(w), `${tag}: çekirdek silahı parçasız`).toBe(false);
          expect(w.at, `${tag}: çekirdek konumunda`).toEqual(d.core!.at);
        } else if (DIRECTIONAL.has(w.pattern)) {
          expect(bound(w), `${tag}: yönlü silah parçaya bağlı`).toBe(true);
        }
        if (!bound(w)) {
          // gövde silahı: yalnız ring / mine / beam (ya da çekirdek fazı silahı); konum çekirdek (gövde) merkezi
          expect(['ring', 'mine', 'beam'].includes(w.pattern) || w.phase === 'core', `${tag}: gövde silahı deseni`).toBe(true);
          expect(w.at, `${tag}: gövde silahı çekirdek konumunda`).toEqual(d.core!.at);
        }
        if (w.pattern === 'blast') expect(w.part, `${tag}: blast bir parçaya bağlı`).toBeDefined();
        if (DIRECTIONAL.has(w.pattern) && w.phase !== 'core') {
          if (w.part) barrels.add(w.part);
          for (const id of w.parts ?? []) barrels.add(id);
        }
      });
      expect(barrels.size, `${d.id} namlu parçası`).toBeGreaterThanOrEqual(2);
    });
  }

  it('sub_boss: tubes_l / tubes_r ayrı parça; aimed silahları ayrı parçaya, sweep ikisine; tüp canı toplamı eskisiyle aynı (49)', () => {
    const d = enemyById('sub_boss');
    const pl = d.parts!.find((p) => p.id === 'tubes_l')!;
    const pr = d.parts!.find((p) => p.id === 'tubes_r')!;
    expect(d.parts!.some((p) => p.id === 'tubes')).toBe(false);
    expect(pl.at).toEqual([-0.6, 5.5]);
    expect(pr.at).toEqual([0.6, 5.5]);
    expect(pl.hp + pr.hp).toBe(49);
    expect(d.parts!.reduce((a, p) => a + p.hp, 0)).toBe(147);
    expect(d.weapons![0]).toMatchObject({ part: 'tubes_l', pattern: 'aimed' });
    expect(d.weapons![1]).toMatchObject({ part: 'tubes_r', pattern: 'aimed' });
    expect(d.weapons![5]).toMatchObject({ parts: ['tubes_l', 'tubes_r'], pattern: 'sweep' });
  });
});

describe('çok namlulu (parts) silah: yalnız sağlam bağlı parçadan, sırayla; liste tükenince susar', () => {
  for (const d of BOSSES) {
    const multi = d.weapons!.map((w, i) => ({ w, i })).filter((x) => x.w.parts);
    it(`${d.id}: ${multi.length} çok namlulu silah`, () => {
      const { w, e } = holdWorld(d.id);
      for (const { w: wd, i } of multi) {
        const list = wd.parts!.map((id) => partIdx(e, id));
        const need = wd.down ?? 0;
        const others = d.parts!.map((_, k) => k).filter((k) => !list.includes(k));
        // listeyi baştan tek tek eritir: |A| = n, n-1, ..., 1, 0 (listenin başı önce kopar)
        for (let a = list.length; a >= 0; a--) {
          const alive = list.slice(list.length - a);
          const deadListed = list.filter((k) => !alive.includes(k));
          const extra = others.slice(0, Math.max(0, need - deadListed.length));
          if (deadListed.length + extra.length < need) continue; // `down` kapısı bu kurguda açılamaz
          const dead = new Set([...deadListed, ...extra]);
          const tag = `${d.id} w${i} ${wd.pattern} sağlam=[${alive.map((k) => d.parts![k]!.id)}]`;
          if (a === 0) {
            const r = drive(w, e, i, dead, false, 1, 240);
            expect(r.evs, `${tag}: liste tükendi, susar`).toHaveLength(0);
            expect(r.salvos, tag).toBe(0);
            continue;
          }
          const r = drive(w, e, i, dead, false, 2 * a, 4000);
          expect(r.salvos, `${tag}: atıyor`).toBeGreaterThanOrEqual(2 * a);
          for (const ev of r.evs) {
            expect(ev.part, `${tag}: olay part taşır`).toBeDefined();
            expect(alive, `${tag}: yalnız sağlam parça (olay part=${ev.part})`).toContain(ev.part);
          }
          // ilk atış tam parçanın konumundan; tüm sağlam parçalar sırayla kullanılır
          const first = r.evs[0]!;
          expect(dist([first.wx, first.wz], r.expect[0]!), `${tag}: çıkış = parça konumu`).toBeLessThan(0.3);
          expect(new Set(r.evs.map((ev) => ev.part)), `${tag}: hepsi kullanıldı`).toEqual(new Set(alive));
        }
      }
    });
  }
});

describe('gövde silahı: çekirdek/gövde konumundan, parçadan bağımsız', () => {
  for (const d of BOSSES) {
    const body = d.weapons!.map((w, i) => ({ w, i })).filter((x) => !bound(x.w));
    it(`${d.id}: ${body.length} gövde silahı çekirdek konumundan (parçalar ayakta ve çekirdek fazında)`, () => {
      const { w, e } = holdWorld(d.id);
      const all = new Set(d.parts!.map((_, k) => k));
      for (const { w: wd, i } of body) {
        // parçalar ayakta: yalnız çekirdek fazı silahı dışındakiler ateş eder; tüm parçalar kopuk + çekirdek fazı: hepsi
        const states: [string, ReadonlySet<number>, boolean][] = [['parçalı', new Set<number>(), false], ['çekirdek fazı', all, true]];
        for (const [name, dead, core] of states) {
          const tag = `${d.id} w${i} ${wd.pattern} ${name}`;
          const r = drive(w, e, i, dead, core, 1, 1500);
          if (wd.phase === 'core' && !core) {
            expect(r.evs, `${tag}: çekirdek silahı parça fazında susar`).toHaveLength(0);
            continue;
          }
          expect(r.evs.length, `${tag}: atıyor`).toBeGreaterThan(0);
          const first = r.evs[0]!;
          expect(first.part, `${tag}: parçaya bağlı değil`).toBeUndefined();
          expect(dist([first.wx, first.wz], r.expect[0]!), `${tag}: çıkış = çekirdek konumu`).toBeLessThan(0.3);
        }
      }
    });
  }
});

describe('kopan namludan ateş çıkmaz (oyun akışı)', () => {
  const priv = (w: World) => w as unknown as { collide(): void };
  function kill(w: World, e: Enemy, id: string): number {
    const k = partIdx(e, id);
    const [x, z] = partWorld(e, k);
    w.bullets.push({ x, y: e.y, z, vx: 0, vz: 0, dmg: 1000, life: 1 });
    priv(w).collide();
    expect(e.parts![k]!.alive, `${id} koptu`).toBe(false);
    return k;
  }

  /** `frames` kare doğal akış: yeni mermi kaynakları ve olaylar toplanır */
  function play(w: World, e: Enemy, frames: number): { evs: FireEv[]; bullets: { weapon?: number; part?: number }[] } {
    const evs: FireEv[] = [];
    const bullets: { weapon?: number; part?: number }[] = [];
    const seen = new WeakSet<object>();
    for (let f = 0; f < frames; f++) {
      w.bullets = [];
      w.player.hp = w.player.maxHp;
      w.player.x = FIELD.halfW - 1;
      w.step(idle);
      for (const ev of w.events) if (ev.type === 'enemyFire' && ev.uid === e.uid) evs.push(ev);
      for (const b of w.enemyBullets) {
        if (b.srcUid !== e.uid || seen.has(b)) continue;
        seen.add(b);
        bullets.push({ weapon: b.srcWeapon, part: b.srcPart });
      }
    }
    return { evs, bullets };
  }

  it('siege_tank: turret_main kopunca ana namlunun hiçbir silahı ve mermisi çıkmaz; kalan namlular ateş eder', () => {
    const { w, e } = holdWorld('siege_tank');
    const main = kill(w, e, 'turret_main');
    const mainOnly = e.def.weapons!.flatMap((x, i) => (x.part === 'turret_main' ? [i] : []));
    expect(mainOnly.length).toBeGreaterThan(0);
    const { evs, bullets } = play(w, e, 60 * 40);
    expect(evs.length, 'kalan namlular ateş etti').toBeGreaterThan(0);
    for (const ev of evs) {
      expect(mainOnly, `olay silahı ${ev.weapon}`).not.toContain(ev.weapon);
      expect(ev.part, 'olay part').not.toBe(main);
    }
    for (const b of bullets) {
      expect(mainOnly, `mermi silahı ${b.weapon}`).not.toContain(b.weapon);
      expect(b.part, 'mermi part').not.toBe(main);
    }
    // 3. evrede ve 2 parça ayakta: çok namlulu silahlar (flank/spiral/fan) yalnız turret_l / turret_r
    const l = partIdx(e, 'turret_l');
    const r = partIdx(e, 'turret_r');
    for (const b of bullets) if (b.part !== undefined) expect([l, r], 'çok namlulu mermi parçası').toContain(b.part);
  });

  it('sub_boss: tubes_l kopunca sol tüp (silah 0) susar, sağ tüp (silah 1) ve ortak sweep yalnız tubes_r ile sürer', () => {
    const { w, e } = holdWorld('sub_boss');
    const l = kill(w, e, 'tubes_l');
    const r = partIdx(e, 'tubes_r');
    const { evs, bullets } = play(w, e, 60 * 40);
    expect(evs.some((ev) => ev.weapon === 1), 'sağ tüp ateş etti').toBe(true);
    expect(evs.some((ev) => ev.weapon === 5), 'sweep tubes_r ile sürdü').toBe(true);
    for (const ev of evs) {
      expect(ev.weapon, 'sol tüp silahı').not.toBe(0);
      expect(ev.part, 'olay part').not.toBe(l);
      if (ev.weapon === 5) expect(ev.part).toBe(r);
    }
    for (const b of bullets) expect(b.part, 'mermi part').not.toBe(l);
  });

  it('çok namlulu silahın kopan parçadan çıkacak rezerve mermileri silinir; diğer parçanın serisi sürer', () => {
    const { w, e } = holdWorld('sub_boss');
    const i = 5; // sweep: tubes_l + tubes_r (9 mermilik seri)
    const sts = e.weapons!;
    for (const s of sts) s.cd = 1e9;
    sts[i]!.cd = 0;
    let first: number | undefined;
    for (let f = 0; f < 60 * 10 && first === undefined; f++) {
      e.stage = 2;
      e.volleyT = 0;
      e.salvoGap = 0;
      w.bullets = [];
      w.player.x = FIELD.halfW - 1;
      w.step(idle);
      first = w.reservedShots.find((q) => q.enemy === e && q.weapon === i)?.part;
    }
    expect(first, 'sweep serisi rezerve edildi (part taşır)').toBeDefined();
    expect(e.weapons![i]!.burstLeft).toBeGreaterThan(0);
    const id = e.def.parts![first!]!.id;
    kill(w, e, id);
    expect(w.reservedShots.filter((q) => q.enemy === e && q.part === first)).toHaveLength(0);
    expect(e.weapons![i]!.burstLeft).toBe(0);
  });
});
