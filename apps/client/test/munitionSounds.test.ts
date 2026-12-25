import { ENEMIES, SIM_DT, World, enemyById, mapById, weaponShotKind, type AbilityMunition, type Enemy, type EnemyDef, type InputFrame, type MapDef, type WeaponDef, type WeaponPattern } from '@gokpence/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { enemySound, sfx } from '../src/audio/sfx';
import { TUNE, type Tune } from '../src/audio/tuning';
import { Controller } from '../src/game/controller';
import { ui } from '../src/game/uiStore';

// modüller yüklenirken sayfa adresi okunur
vi.hoisted(() => {
  Object.assign(globalThis, { location: { search: '', hostname: 'localhost' }, window: globalThis, addEventListener: () => {} });
});

const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const emptyMap = (): MapDef => ({ ...mapById('1-1'), length: 5000, spawns: [] });

function addEnemy(w: World, def: EnemyDef, dz: number, extra: Partial<Enemy> = {}): Enemy {
  const e: Enemy = {
    uid: 9000 + w.enemies.length, def: { ...def, speed: 0 }, x: 0, y: def.layer === 'air' ? 6.5 : 0, z: w.player.z + dz, maxHp: 1e6, hp: 1e6, t: 0, baseX: 0, phase: 0,
    vx: 0, vz: 0, hx: 0, hz: -1, aim: Math.PI, fireCd: 1e6, pattern: 'line', hitFlash: 1, entered: true, ...extra,
  };
  w.enemies.push(e);
  return e;
}

// ---------------------------------------------------------------------------------------------- ses katmanı (sahte AudioContext)

interface Played {
  name: string;
  t: number;
  vol: number;
  /** sonradan kısıldıysa hedef düzey */
  ducked?: number;
  end: () => void;
}
type Priv = { ctx: unknown; sfxBus: unknown; synthBus: unknown; buffers: Record<string, unknown>; last: object; turn: object; rocket: unknown; voices: number; voice: (kind: string) => void };
const priv = sfx as unknown as Priv;
let now = 0;
let played: Played[] = [];

const ctx = {
  state: 'running',
  get currentTime() {
    return now;
  },
  createGain() {
    const g = {
      rec: undefined as Played | undefined,
      v: 1,
      gain: { setValueAtTime: (v: number) => (g.v = v), setTargetAtTime: (v: number) => g.rec && (g.rec.ducked = v), linearRampToValueAtTime: () => {} },
      connect: () => {},
      disconnect: () => {},
    };
    return g;
  },
  createBufferSource() {
    const s = {
      buffer: null as { name: string } | null,
      playbackRate: { value: 1 },
      onended: null as (() => void) | null,
      g: null as ReturnType<typeof ctx.createGain> | null,
      connect: (g: ReturnType<typeof ctx.createGain>) => (s.g = g),
      start: (t: number) => {
        const rec: Played = { name: s.buffer!.name, t, vol: s.g!.v, end: () => s.onended?.() };
        s.g!.rec = rec;
        played.push(rec);
      },
      stop: () => {},
    };
    return s;
  },
};

const load = (...skip: string[]) => {
  priv.buffers = {};
  for (const t of Object.values(TUNE) as Tune[]) for (const n of [t.sample, ...(t.also ?? [])]) if (!skip.includes(n)) priv.buffers[n] = { name: n, duration: 1 };
};
const names = () => played.map((p) => p.name);

beforeEach(() => {
  now = 0;
  played = [];
  Object.assign(priv, { ctx, sfxBus: {}, synthBus: {}, last: {}, turn: {}, rocket: null, voices: 0 });
  load();
});
afterEach(() => vi.restoreAllMocks());

describe('mühimmat sesi: dosya seçimi', () => {
  it('ana roket üç dosyayı sırayla çalar; yeni roket öncekini kısar, son atış kısılmaz', () => {
    for (let i = 0; i < 5; i++, now += 0.3) sfx.playerShot();
    expect(names()).toEqual(['rocket1', 'rocket2', 'rocket3', 'rocket1', 'rocket2']);
    expect(played.map((p) => p.ducked)).toEqual([...Array(4).fill(TUNE.rocket.vol * 0.3), undefined]);
  });

  it('çok sık gelen atış çalmaz: sırayı ilerletmez, öncekini kısmaz', () => {
    sfx.playerShot();
    now = 0.03;
    sfx.playerShot();
    expect(names()).toEqual(['rocket1']);
    expect(played[0]!.ducked).toBeUndefined();
    now = 0.1;
    sfx.playerShot();
    expect(names()).toEqual(['rocket1', 'rocket2']);
  });

  it('kısılan kuyruklar ses sınırını doldurmaz: en hızlı seri ateşte de patlama ve uyarı çalar', () => {
    for (let i = 0; i < 40; i++, now += 0.1) sfx.playerShot();
    expect(priv.voices).toBe(1);
    sfx.explosion(2);
    sfx.bossWarning();
    expect(names().slice(-2)).toEqual(['boomBig', 'alarm']);
    played.forEach((p) => p.end());
    expect(priv.voices).toBe(0);
  });

  it('kısma yalnız ana rokette: füze ve kanat topu ne kısar ne kısılır', () => {
    sfx.playerShot();
    for (let i = 0; i < 4; i++, now += 0.3) {
      sfx.playerShot(0, 'mam_l');
      sfx.wingGun();
    }
    expect(names()).toEqual(['rocket1', 'missile1', 'wingGun1', 'missile2', 'wingGun2', 'missile1', 'wingGun3', 'missile2', 'wingGun1']);
    expect(played.every((p) => p.ducked === undefined)).toBe(true);
  });

  it.each<[AbilityMunition, string]>([['mam_l', 'missile1'], ['gokdogan', 'missile1'], ['iha122', 'heavyMissile'], ['iha300', 'heavyMissile'], ['teber', 'bombDrop'], ['tolun', 'bombDrop']])('%s → %s', (abil, name) => {
    sfx.playerShot(0, abil);
    expect(names()).toEqual([name]);
  });

  it('yüklenmeyen çeşit atlanır; hiçbiri yoksa eski ses, o da yoksa sentez; kanat topu susar', () => {
    load('rocket2');
    for (let i = 0; i < 3; i++, now += 0.3) sfx.playerShot();
    expect(names()).toEqual(['rocket1', 'rocket3', 'rocket1']);
    played = [];
    load('rocket1', 'rocket2', 'rocket3', 'enemyFlak', 'wingGun1', 'wingGun2', 'wingGun3');
    sfx.playerShot();
    sfx.enemyShot('enemyFlak');
    sfx.wingGun();
    expect(names()).toEqual(['playerShot', 'enemyShot']);
    played = [];
    now += 1;
    priv.buffers = {};
    const synth = vi.spyOn(priv, 'voice').mockImplementation(() => {});
    sfx.playerShot();
    sfx.enemyShot('enemyMg');
    sfx.wingGun();
    expect(names()).toEqual([]);
    expect(synth.mock.calls.map((c) => c[0])).toEqual(['shot', 'enemyShot']);
  });
});

describe('düşman silahı → ses', () => {
  const gun = (pattern: WeaponPattern, shot?: WeaponDef['shot']): WeaponDef => ({ at: [0, 0], interval: 1, speed: 4, damage: 1, pattern, shot });
  const of = (w: WeaponDef) => enemySound({ fire: null, weapons: [w] }, 0);

  it('bütün desenler', () => {
    const want: Record<WeaponPattern, string | null> = {
      aimed: 'enemyCannon', fan: 'enemyCannon', sweep: 'enemyCannon', flank: 'enemyCannon', burst: 'enemyMg', ring: 'enemyFlak', spiral: 'enemyFlak', homing: 'enemyMissile', mine: 'enemyMine', beam: null, blast: null,
    };
    for (const [p, s] of Object.entries(want)) expect([p, of(gun(p as WeaponPattern))]).toEqual([p, s]);
  });

  it('shot türü deseni ezer; ışın, patlama ve mayında desen önce gelir', () => {
    const kinds = { tracer: 'enemyMg', shell: 'enemyCannon', missile: 'enemyMissile', flak: 'enemyFlak' } as const;
    for (const [shot, s] of Object.entries(kinds) as [keyof typeof kinds, string][]) {
      expect(of(gun('aimed', shot))).toBe(s);
      expect(enemySound({ fire: { interval: 1, speed: 1, damage: 1, shot } }, 0)).toBe(s);
      expect([of(gun('beam', shot)), of(gun('blast', shot)), of(gun('mine', shot))]).toEqual([null, null, 'enemyMine']);
    }
    expect(enemySound({ fire: { interval: 1, speed: 1, damage: 1 } }, 0)).toBe('enemyCannon');
  });

  it('verideki her silah: mermi görünümüyle aynı türün sesi', () => {
    const kinds = { tracer: 'enemyMg', shell: 'enemyCannon', missile: 'enemyMissile', flak: 'enemyFlak' };
    let n = 0;
    for (const d of ENEMIES)
      d.weapons?.forEach((w, i) => {
        n++;
        const s = enemySound(d, i);
        if (w.pattern === 'beam' || w.pattern === 'blast') expect(s).toBeNull();
        else expect(s).toBe(w.pattern === 'mine' ? 'enemyMine' : kinds[weaponShotKind(w)]);
      });
    expect(n).toBeGreaterThan(100);
  });
});

// ---------------------------------------------------------------------------------------------- oyun akışı (gerçek World + controller)

type Flow = { runSteps(w: World, dt: number, input: boolean): void; resetFeedback(): void; world: World | null };
/** sahnesi boş controller: olaylar gerçek feedback'ten geçer */
function flow(w: World, input: () => InputFrame = () => idle): Flow {
  const noop = new Proxy({}, { get: () => () => undefined });
  const c = Object.create(Controller.prototype) as Record<string, unknown> & { feedback(w: World, ev: unknown): void };
  Object.assign(c, { r: noop, world: w, run: null, acc: 0, freeze: 0, phase: 'playing', phaseT: 0, input: { frame: input }, partTags: new Set() });
  c.handleEvents = (x: World) => x.events.forEach((ev) => c.feedback(x, ev));
  return c as unknown as Flow;
}
const spies = () => ({ player: vi.spyOn(sfx, 'playerShot').mockImplementation(() => {}), wing: vi.spyOn(sfx, 'wingGun').mockImplementation(() => {}), enemy: vi.spyOn(sfx, 'enemyShot').mockImplementation(() => {}) });

describe('oyuncu silahları', () => {
  it.each<[string, AbilityMunition[]]>([['tb2', ['mam_l']], ['tb3', ['iha122']], ['akinci', ['tolun', 'iha300']], ['kizilelma', ['gokdogan', 'teber']]])('%s yeteneği kendi mühimmatının sesini çalar', (ac, want) => {
    const w = new World(emptyMap(), ac, { startX: 0, god: true });
    w.player.abilityCd = 0;
    w.player.abilityLocked = false;
    w.player.fireCd = 1e9;
    addEnemy(w, enemyById('tank'), 14);
    addEnemy(w, ENEMIES.find((d) => d.structure && !d.boss)!, 16);
    addEnemy(w, ENEMIES.find((d) => d.layer === 'air' && !d.boss)!, 18);
    const s = spies();
    const c = flow(w, () => ({ ...idle, ability: true }));
    for (let i = 0; i < 240; i++) c.runSteps(w, SIM_DT, true);
    expect([...new Set(s.player.mock.calls.map((a) => a[1]))].sort()).toEqual([...want].sort());
  });

  it('ana roket abil taşımaz, takipçi füze MAM-L sesi çalar', () => {
    const w = new World(emptyMap(), 'tb2', { startX: 0, god: true, upgrades: { munition: 2 } });
    addEnemy(w, enemyById('tank'), 14);
    const s = spies();
    const c = flow(w);
    for (let i = 0; i < 240; i++) c.runSteps(w, SIM_DT, true);
    const abils = s.player.mock.calls.map((a) => a[1]);
    expect(abils.filter((a) => a === undefined).length).toBeGreaterThan(5);
    expect(abils.filter((a) => a === 'mam_l').length).toBeGreaterThanOrEqual(2);
  });

  it('kanat topu her atışta bir kez çalar; yükseltme yoksa hiç', () => {
    for (const lv of [0, 1]) {
      const w = new World(emptyMap(), 'tb2', { startX: 0, upgrades: { wingGun: lv } });
      const s = spies();
      const c = flow(w);
      const seen = new Set<object>();
      for (let i = 0; i < 240; i++) {
        c.runSteps(w, SIM_DT, true);
        for (const b of w.bullets) if (b.wingGun) seen.add(b);
      }
      expect(s.wing.mock.calls.length).toBe(seen.size / 2);
      expect(seen.size > 0).toBe(lv > 0);
      vi.restoreAllMocks();
    }
  });
});

describe('ışın ve yer patlaması: ses uyarı bitince', () => {
  /** hold'daki boss tek silahla; ilk tehlike kurulana dek ilerler */
  function warned(weapon: Partial<WeaponDef>) {
    const w = new World(emptyMap(), 'tb2', { startX: 0, god: true, noEscapeCheck: true });
    const def: EnemyDef = { ...enemyById('gunboat'), behavior: 'hover', fire: null, boss: 'mini', weapons: [{ at: [0, 0], interval: 30, speed: 4, damage: 1, pattern: 'beam', delay: 0.2, ...weapon }] };
    const e = addEnemy(w, def, 18, { bossState: 'hold', yaw: 0, weapons: [{ cd: 0.2, burstLeft: 0, burstAngle: 0, salvo: 0 }] });
    const s = spies();
    const c = flow(w);
    const step = () => {
      e.z = w.scroll + 25;
      c.runSteps(w, SIM_DT, true);
    };
    for (let i = 0; i < 120 && !w.hazards.length; i++) step();
    expect(w.hazards.length).toBeGreaterThan(0);
    return { w, e, s, c, step };
  }

  it.each<[WeaponPattern, number | undefined, string, number]>([['beam', undefined, 'enemyBeam', 60], ['beam', 0.3, 'enemyBeam', 54], ['blast', 1.5, 'enemyCannon', 90]])('%s (warn %s) → %s, tam %s adım sonra ve bir kez', (pattern, warn, sound, steps) => {
    const { s, step } = warned({ pattern, warn });
    for (let i = 0; i < steps - 1; i++) step();
    expect(s.enemy).not.toHaveBeenCalled();
    step();
    expect(s.enemy.mock.calls.map((a) => a[0])).toEqual([sound]);
    for (let i = 0; i < 120; i++) step();
    expect(s.enemy).toHaveBeenCalledTimes(1);
  });

  it('mayın bırakılınca çalar, patlarken bu yoldan ikinci ses çıkmaz', () => {
    const { s, step } = warned({ pattern: 'mine' });
    expect(s.enemy.mock.calls.map((a) => a[0])).toEqual(['enemyMine']);
    for (let i = 0; i < 240; i++) step();
    expect(s.enemy).toHaveBeenCalledTimes(1);
  });

  it('duraklatınca bekler, sürünce kaldığı yerden sayar', () => {
    const { w, s, c, step } = warned({ pattern: 'beam' });
    for (let i = 0; i < 30; i++) step();
    for (let i = 0; i < 300; i++) c.runSteps(w, 0, true);
    expect(s.enemy).not.toHaveBeenCalled();
    for (let i = 0; i < 30; i++) step();
    expect(s.enemy).toHaveBeenCalledTimes(1);
  });

  it('uyarı sürerken boss ölürse, görev biterse ya da etap değişirse çalmaz', () => {
    const dead = warned({ pattern: 'beam' });
    dead.w.devKillAll();
    for (let i = 0; i < 200; i++) dead.c.runSteps(dead.w, SIM_DT, true);
    expect(dead.s.enemy).not.toHaveBeenCalled();
    vi.restoreAllMocks();
    const over = warned({ pattern: 'beam' });
    for (let i = 0; i < 59; i++) over.step();
    over.w.devFinish();
    for (let i = 0; i < 200; i++) over.c.runSteps(over.w, SIM_DT, true);
    expect(over.s.enemy).not.toHaveBeenCalled();
    vi.restoreAllMocks();
    const swap = warned({ pattern: 'blast' });
    const next = new World(emptyMap(), 'tb2', { startX: 0 });
    ui.set({ paused: false });
    swap.c.resetFeedback();
    swap.c.world = next;
    for (let i = 0; i < 200; i++) swap.c.runSteps(next, SIM_DT, true);
    expect(swap.s.enemy).not.toHaveBeenCalled();
  });
});
