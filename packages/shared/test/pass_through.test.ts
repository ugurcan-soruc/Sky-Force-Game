import { describe, expect, it } from 'vitest';
import {
  BULLET_SPEED,
  CAM_DZ,
  CAM_Y,
  SIM_DT,
  ENEMIES,
  World,
  enemyById,
  enemyScale,
  mapById,
  screenEdgeDz,
  screenPoint,
  type Enemy,
  type InputFrame,
  type MapDef,
} from '../src';

/**
 * Oyuncu mühimmatı görünen gövdeden geçmez (bütün düşman türleri), ekrana giren düşman gövdesi görününce vurulur, özel güç boş yere atılmaz.
 * Mermiler gerçek adımlarla (World.step) uçurulur.
 */
const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const fire: InputFrame = { ...idle, ability: true };
const emptyMap = (): MapDef => ({ ...mapById('1-1'), length: 5000, spawns: [] });

/**
 * Görünen gövdenin alt (oyuncuya bakan) kenarı: [x, z] örnekleri (enin %4, 25, 50, 75, 96'sı), düşman merkezine göre. GLB silueti,
 * kamera izdüşümüyle, ekranın 22 birim ilerisinde, büyütmesiz (testte enemyScale ile çarpılır); rotor ve köpük hariç. full: sağlam, bare: boss'un bütün parçaları kopmuş
 */
const FRONT: Record<string, { full: [number, number][]; bare?: [number, number][] }> = {
  swarm_drone: { full: [[-0.65, 0.2], [-0.35, -0.2], [0.05, -0.7], [0.35, -0.2], [0.65, 0.2]] },
  jet: { full: [[-1.15, 0.3], [-0.65, -0.3], [0.05, -1.9], [0.65, -0.3], [1.15, 0.3]] },
  helicopter: { full: [[-0.75, -0.9], [-0.45, -1], [0.05, -2], [0.45, -1], [0.75, -0.9]] },
  patrol_boat: { full: [[-0.55, -0.1], [-0.25, -1.9], [0.05, -2.5], [0.25, -1.9], [0.55, -0.1]] },
  gunboat: { full: [[-0.65, -1.2], [-0.35, -2.5], [0.05, -3.2], [0.35, -2.5], [0.65, -1.2]] },
  corvette: { full: [[-0.75, -1.6], [-0.45, -3.5], [0.05, -4.4], [0.45, -3.5], [0.75, -1.6]] },
  frigate: { full: [[-2.85, 0.1], [-1.55, -3.9], [0.05, -7.6], [1.55, -3.9], [2.85, 0.1]], bare: [[-2.85, 0.1], [-1.55, -3.9], [0.05, -7.6], [1.55, -3.9], [2.85, 0.1]] },
  destroyer: { full: [[-3.75, 0], [-2.05, -7.7], [0.05, -10], [2.05, -7.7], [3.75, 0]], bare: [[-3.75, 0], [-2.05, -7.7], [0.05, -10], [2.05, -7.7], [3.75, 0]] },
  gunship: { full: [[-3.15, -3.8], [-1.85, -2.9], [-0.35, -5.6], [1.15, -2.8], [2.45, -3.7]], bare: [[-3.15, -2.3], [-1.85, -2.9], [-0.35, -5.2], [1.15, -2.8], [2.45, -2.3]] },
  bomber: { full: [[-4.95, 1.5], [-2.65, -0.5], [0.05, -5.7], [2.65, -0.5], [4.95, 1.5]], bare: [[-4.95, 1.5], [-2.65, -0.5], [0.05, -5.7], [2.65, -0.5], [4.95, 1.5]] },
  bomber_heavy: { full: [[-6.25, 0.9], [-3.35, -1.5], [0.05, -6.8], [3.35, -1.5], [6.25, 0.9]], bare: [[-6.25, 0.9], [-3.35, -1.5], [0.05, -6.8], [3.35, -1.5], [6.25, 0.9]] },
  siege_tank: { full: [[-1.95, -1.7], [-1.05, -1.6], [0.05, -2.2], [1.05, -1.6], [1.95, -1.7]], bare: [[-1.95, -1.7], [-1.05, -1.6], [0.05, -2], [1.05, -1.6], [1.95, -1.7]] },
  sub_boss: { full: [[-2.25, -0.6], [-1.25, -5.8], [0.05, -6.5], [1.25, -5.8], [2.25, -0.6]], bare: [[-2.25, -0.6], [-1.25, -5.8], [0.05, -6.5], [1.25, -5.8], [2.25, -0.6]] },
  dart_drone: { full: [[-0.35, -0.3], [-0.15, -0.1], [0.05, -0.5], [0.15, -0.1], [0.35, -0.3]] },
  interceptor: { full: [[-1.15, 0.4], [-0.65, -0.4], [0.05, -1.8], [0.65, -0.4], [1.15, 0.4]] },
  tiltrotor: { full: [[-1.45, -0.8], [-0.85, -0.7], [-0.05, -2], [0.65, -0.6], [1.25, -0.8]] },
  torpedo_boat: { full: [[-0.55, 0.7], [-0.35, 0.7], [0.05, -1.4], [0.35, 0.7], [0.55, 0.7]] },
  submarine: { full: [[-0.55, -0.6], [-0.35, -0.6], [0.05, -3.1], [0.35, -0.6], [0.55, -0.6]] },
  rocket_truck: { full: [[-0.65, -1.4], [-0.35, -1.7], [0.05, -1.7], [0.35, -1.7], [0.65, -1.4]] },
  sam_site: { full: [[-1.45, -1.5], [-0.75, -1.5], [0.05, -1.5], [0.75, -1.5], [1.45, -1.5]] },
  tank: { full: [[-0.85, -1.3], [-0.45, -1.1], [0.05, -1.4], [0.45, -1.1], [0.85, -1.3]] },
  aa_gun: { full: [[-1.35, -0.7], [-0.75, -1.4], [0.05, -1.5], [0.75, -1.4], [1.35, -0.7]] },
  bunker: { full: [[-1.85, -2], [-1.05, -1.5], [0.05, -1.4], [1.05, -1.4], [1.85, -0.8]] },
  radar: { full: [[-1.65, -1.8], [-0.85, -1.8], [0.05, -1.8], [0.85, -1.8], [1.65, -1.8]] },
  depot: { full: [[-1.75, -1.2], [-0.95, -1.2], [0.05, -1.2], [0.95, -1.2], [1.75, -1.2]] },
  spark_drone: { full: [[-0.65, -0.7], [-0.35, -0.6], [0.05, -0.3], [0.35, -0.5], [0.65, -0.7]] },
  old_fighter: { full: [[-1.25, 0.2], [-0.65, -0.4], [0.05, -2], [0.65, -0.4], [1.25, 0.2]] },
  crop_duster: { full: [[-1.85, -0.4], [-1.05, -0.5], [0.05, -1.6], [1.05, -0.5], [1.85, -0.4]] },
  apc: { full: [[-0.65, -1.4], [-0.35, -1.6], [0.05, -1.6], [0.35, -1.6], [0.65, -1.4]] },
  artillery: { full: [[-0.55, -0.5], [-0.35, -0.4], [0.05, -1.5], [0.35, -0.4], [0.55, -0.5]] },
  spaa: { full: [[-0.75, -1.1], [-0.45, -1.2], [0.05, -1.2], [0.45, -1.2], [0.75, -1.1]] },
  pylon: { full: [[-1.55, 0.7], [-0.85, -0.9], [0.05, -0.9], [0.85, -0.9], [1.55, 0.7]] },
  transformer: { full: [[-1.75, -1.7], [-0.95, -1.7], [0.05, -1.7], [0.95, -1.7], [1.75, -1.7]] },
  heavy_lifter: { full: [[-1.15, -3.2], [-0.65, -3.6], [0.05, -4.5], [0.65, -3.6], [1.15, -3.2]], bare: [[-1.15, -3.2], [-0.65, -3.6], [0.05, -4.5], [0.65, -3.6], [1.15, -3.2]] },
  harvester: { full: [[-4.05, -3.6], [-2.15, -4.1], [0.05, -4], [2.15, -4.1], [4.05, -3.6]], bare: [[-3.55, 4.6], [-2.15, -1.5], [-0.65, -1.4], [0.95, -1.4], [2.25, -1.5]] },
  howitzer_base: { full: [[-4.15, -2.1], [-2.25, -2.4], [0.05, -3.4], [2.25, -2.4], [4.15, -2.1]], bare: [[-4.15, -2.1], [-2.25, -2.4], [0.05, -2.4], [2.25, -2.4], [4.15, -2.1]] },
  substation: { full: [[-4.75, -3.7], [-2.55, -3.6], [0.05, -3.7], [2.55, -3.6], [4.75, -3.7]], bare: [[-4.75, -3.7], [-2.55, -3.6], [0.05, -3.7], [2.55, -3.6], [4.75, -3.7]] },
  ace_fighter: { full: [[-3.55, 0.6], [-1.95, -1.3], [0.05, -5.7], [1.95, -1.3], [3.55, 0.6]], bare: [[-3.55, 0.6], [-1.95, -0.8], [0.05, -5.7], [1.95, -0.8], [3.55, 0.6]] },
  tunnel_borer: { full: [[-2.6, -1.8], [-1.4, -3.9], [0, -4.2], [1.4, -3.8], [2.6, -1.8]], bare: [[-1.5, -3.2], [-0.8, -3.7], [0, -3.8], [0.8, -3.7], [1.5, -3.2]] },
  water_bomber: { full: [[-5.5, -1.1], [-3, -3], [0, -5.1], [3, -3], [5.5, -1.1]], bare: [[-5.5, -1.1], [-3, -3], [0, -5.1], [3, -3], [5.5, -1.1]] },
  feller: { full: [[-1.8, 0.4], [-1, -3.8], [0, -4.9], [1, -4.6], [1.8, -4.1]], bare: [[-1.9, 0.4], [-1.1, 0.5], [-0.1, 0.4], [0.8, 0.5], [1.6, 0.4]] },
  cable_station: { full: [[-3, 1], [-1.6, -0.2], [0, -4.8], [1.7, -0.2], [3, 1]], bare: [[-3, 1], [-1.6, -0.2], [0, -0.2], [1.7, -0.2], [3, 1]] },
  dam_keeper: { full: [[-9.6, 0.5], [-5.2, -2.2], [0, -4.7], [5.1, -2.5], [9.5, -0.4]], bare: [[-9.6, 0.5], [-5.2, -2.2], [0, -4.7], [5.1, -2.5], [9.5, -0.4]] },
  leaf_drone: { full: [[-0.6, -0.5], [-0.3, -0.5], [0, -0.8], [0.3, -0.5], [0.6, -0.5]] },
  fire_plane: { full: [[-2, -0.5], [-1.1, -1.2], [0, -2.1], [1.1, -1.2], [2, -0.5]] },
  cable_cabin: { full: [[-0.7, -1.4], [-0.4, -1.6], [0, -1.6], [0.4, -1.6], [0.7, -1.4]] },
  logging_truck: { full: [[-0.6, -1.8], [-0.3, -1.8], [0, -1.8], [0.4, -1.8], [0.6, -1.8]] },
  excavator: { full: [[-0.8, 0.1], [-0.4, -1.9], [0, -2], [0.5, 0.1], [0.8, 0.1]] },
  turbine_house: { full: [[-1.8, -2.3], [-1, -2.3], [0, -2.3], [1, -2.3], [1.8, -2.3]] },
  tunnel_gun: { full: [[-1.8, 0.5], [-1, -0.4], [0, -1.4], [1, -0.3], [1.8, -0.8]] },
  walker_fortress: { full: [[-4.75, -5.5], [-2.55, -2.4], [0.05, -2.2], [2.55, -2.4], [4.75, -5.5]], bare: [[-4.75, 4.2], [-2.55, -2.4], [0.05, -1.6], [2.55, -2.4], [4.75, 4.2]] },
};
/** mermi görünen gövdeye en çok bu kadar (birim) girip patlayabilir */
const MAX_DEPTH = 0.8;

const world = (ac = 'tb2'): World => {
  const w = new World(emptyMap(), ac, { startX: 0, god: true });
  w.player.abilityCd = 0;
  w.player.abilityLocked = false;
  w.player.fireCd = 1e9;
  return w;
};

function add(w: World, id: string, x: number, dz: number, hp = 1e6): Enemy {
  const def = { ...enemyById(id), behavior: 'static' as const, speed: 0, weapons: undefined, fire: null };
  const e: Enemy = {
    uid: 9000 + w.enemies.length, def, x, y: def.layer === 'air' ? 9.8 : 0, z: w.scroll + dz, maxHp: hp, hp, t: 0, baseX: x, phase: 0,
    vx: 0, vz: 0, hx: 0, hz: -1, aim: Math.PI, fireCd: 1e6, pattern: 'line', hitFlash: 1, entered: true,
  };
  w.enemies.push(e);
  return e;
}

/** ekranda düşmanın `lx` yanındaki sütunda, `back` birim gerisinden yukarı uçan mermi; düşman ekranda sabit tutulur. Dönüş: mermi vurdu mu */
function shoot(w: World, e: Enemy, lx: number, back: number): boolean {
  const dz = e.z - w.scroll;
  const x = e.x;
  const y = w.player.y - 0.3;
  const t = (CAM_Y - e.y) / (CAM_Y - y);
  const hp0 = e.hp;
  const b = { x: (x + lx) / t, y, z: w.scroll + CAM_DZ + (dz - back - CAM_DZ) / t, vx: 0, vz: BULLET_SPEED, dmg: 1, life: 10, kind: 'mam_c' as const };
  w.bullets = [b];
  for (let i = 0; i < 180 && w.bullets.includes(b); i++) {
    e.x = x;
    e.z = w.scroll + dz;
    w.step(idle);
  }
  return e.hp < hp0;
}

describe('mermi görünen gövdeden geçmez', () => {
  it('liste bütün düşman türleri', () => {
    expect(Object.keys(FRONT).sort()).toEqual(ENEMIES.map((d) => d.id).sort());
  });

  it('gunship (1-1 boss): hangi parçaları kırılmış olursa olsun gövdeye gelen mermi içinden geçmez', () => {
    const n = enemyById('gunship').parts!.length;
    const miss: string[] = [];
    for (let mask = 0; mask < 1 << n; mask++) {
      for (let lx = -2.6; lx <= 2.61; lx += 0.65) {
        const w = world();
        const e = add(w, 'gunship', 0, 22);
        e.yaw = Math.PI;
        e.stage = 3;
        e.parts = e.def.parts!.map((_, i) => ({ hp: mask & (1 << i) ? 0 : 1e5, maxHp: 1e5, alive: !(mask & (1 << i)) }));
        e.core = mask === (1 << n) - 1;
        shoot(w, e, lx, 14);
        // mermi boss'ta tükendi mi: ekranın üstünden çıkana dek uçmadı
        if (!w.events.some((ev) => ev.type === 'hit')) miss.push(`kırık ${mask.toString(2)} x ${lx.toFixed(2)}`);
      }
    }
    expect(miss).toEqual([]);
  });

  for (const [id, { full, bare }] of Object.entries(FRONT)) {
    it(`${id}: mermi görünen gövdenin her yerinde, en çok ${MAX_DEPTH} birim girip patlar`, () => {
      const deep: string[] = [];
      for (const [front, core] of [[full, false], [bare ?? [], true]] as const) {
        for (const [fx, fz] of front) {
          const k = enemyScale(enemyById(id));
          const lx = fx * k;
          const z0 = fz * k;
          const w = world();
          const e = add(w, id, 0, 22);
          if (e.def.boss || e.def.layer === 'sea') e.yaw = Math.PI;
          if (enemyById(id).behavior === 'static') e.phase = 0;
          else e.def = { ...e.def, behavior: 'ground' };
          if (e.def.parts) {
            e.stage = 3;
            e.parts = e.def.parts.map(() => ({ hp: core ? 0 : 1e5, maxHp: 1e5, alive: !core }));
            e.core = core;
          }
          // yalnız çarpışma: mermi 0,05'lik adımlarla ilerletilir (uçuş adımı derinliğe karışmasın)
          let depth = Infinity;
          for (let z = -12; z < z0 + 3 && depth === Infinity; z += 0.05) {
            const y = w.player.y - 0.3;
            const t = (CAM_Y - e.y) / (CAM_Y - y);
            const camZ = w.scroll + CAM_DZ;
            w.bullets = [{ x: (e.x + lx) / t, y, z: camZ + (e.z + z - camZ) / t, vx: 0, vz: 0, dmg: 1, life: 1, kind: 'mam_c' }];
            (w as unknown as { collide(): void }).collide();
            if (!w.bullets.length) depth = z - z0;
          }
          if (depth > MAX_DEPTH) deep.push(`${core ? 'çıplak' : 'sağlam'} x ${lx}: ${depth.toFixed(2)}`);
        }
      }
      expect(deep).toEqual([]);
    });
  }

  it('fırkateyn: pruvada patlayan mermi, hizasındaki kıç tarete eskisi kadar (tam) ve çekirdeğe zırhlı hasar verir; hizada parça yoksa yalnız zırhlı', () => {
    const w = world();
    const e = add(w, 'frigate', 0, 22);
    e.yaw = Math.PI;
    e.stage = 3;
    e.core = false;
    e.parts = e.def.parts!.map((p) => ({ hp: p.id === 'turret_bow' ? 0 : 1000, maxHp: 1000, alive: p.id !== 'turret_bow' }));
    const armor = e.def.armor! + (1 - e.def.armor!) * 0.25;
    const stern = e.def.parts!.findIndex((p) => p.id === 'turret_stern');
    const hp0 = e.hp;
    shoot(w, e, 0, 14);
    const hit = w.events.find((ev) => ev.type === 'hit') as { z: number };
    expect(hit.z).toBeLessThan(e.z - 6);
    expect(e.parts[stern]!.hp).toBeCloseTo(999, 6);
    expect(hp0 - e.hp).toBeCloseTo(1 + armor, 6);
  });
});

describe('ekrana giren düşman gövdesi görününce vurulur (ekran dışında asla: enemy_shown.test.ts)', () => {
  /** 9:19,5 telefon */
  const TALL = 19.5 / 16;

  for (const id of Object.keys(FRONT)) {
    it(`${id}: uzun telefonun üst kenarında görünürken vurulur, görünmezken vurulmaz`, () => {
      const y = enemyById(id).layer === 'air' ? 9.8 : 0;
      const w = world();
      w.viewTop = TALL;
      const e = add(w, id, 0, screenEdgeDz(1.12, y));
      expect(screenPoint(0, y, e.z - w.scroll).sy).toBeGreaterThan(1);
      expect(shoot(w, e, 0, 15)).toBe(true);
      const o = world();
      o.viewTop = TALL;
      expect(shoot(o, add(o, id, 0, screenEdgeDz(TALL, y) + enemyById(id).radius + 9), 0, 20)).toBe(false);
    });
  }

  it('merkezi ekranın dışında, gövdesinin ucu ekranda olan gemi vurulur (9:16)', () => {
    const w = world();
    // büyük gövde 4,5 birimi görününce açılır: korvette merkez o anda ekrana girmiş olur, fırkateynde hâlâ dışarıda
    const e = add(w, 'frigate', 0, screenEdgeDz(1, 0) + 2);
    e.yaw = Math.PI;
    expect(shoot(w, e, 0, 15)).toBe(true);
  });
});

describe('özel güç boş yere mühimmat atmaz', () => {
  const ALL: [string, string][] = [['tb2', 'tank'], ['tb3', 'tank'], ['akinci', 'tank'], ['kizilelma', 'jet']];
  /** gücü kullanır; fırlayan mühimmat, hedefe çarpan ve çarpmadan sönen sayısı */
  function use(w: World, during?: (i: number) => void): { launched: number; onTarget: number; wasted: number } {
    const all = new Set<unknown>();
    let onTarget = 0;
    let hits = 0;
    w.step(fire);
    for (let i = 0; i < 60 * 5; i++) {
      during?.(i);
      const before = w.enemies.filter((e) => e.hp > 0);
      w.step(idle);
      for (const b of w.bullets) if (b.abil) all.add(b);
      for (const ev of w.events) {
        if (ev.type !== 'abilityHit') continue;
        hits++;
        if (before.some((e) => Math.hypot(e.x - ev.x, e.z - ev.z) < 0.5)) onTarget++;
      }
    }
    return { launched: all.size, onTarget, wasted: all.size - hits };
  }

  for (const [ac, id] of ALL) {
    it(`${ac}: 0 hedefte çalışmaz ve bekleme harcamaz`, () => {
      const w = world(ac);
      expect(use(w)).toEqual({ launched: 0, onTarget: 0, wasted: 0 });
      expect(w.player.abilityCd).toBe(0);
    });
    for (const n of [1, 2, 3, 5]) {
      it(`${ac}: ${n} hedefte fırlayan her mühimmat bir hedefi vurur`, () => {
        const w = world(ac);
        for (let i = 0; i < n; i++) add(w, id, -8 + i * 4, 16 + i * 2);
        const r = use(w);
        expect(r.launched).toBeGreaterThan(0);
        expect(r.onTarget).toBe(r.launched);
        expect(r.wasted).toBe(0);
      });
    }
    // kural: hedefi yolda ölen mühimmat enkaza gider, boştaki hedefe dönmez; yalnız GÖKDOĞAN döner
    const turns = ac === 'kizilelma';
    it(`${ac}: hedefi uçuşta ölen mühimmat ${turns ? 'ekrandaki boştaki hedefe döner' : 'boştaki hedefe dönmez, enkazında patlar'}`, () => {
      const w = world(ac);
      const first = add(w, id, 0, 26);
      let other: Enemy | undefined;
      let hp = 0;
      const r = use(w, () => {
        if (other || !w.bullets.some((b) => b.abil)) return;
        first.hp = 0;
        other = add(w, id, turns ? 5 : 8, 24);
        hp = other.hp;
      });
      expect(r.launched).toBeGreaterThan(0);
      expect(r.wasted).toBe(0);
      expect(r.onTarget).toBe(turns ? r.launched : 0);
      if (turns) expect(other!.hp).toBeLessThanOrEqual(0);
      else expect(other!.hp).toBe(hp);
    });
    it(`${ac}: son hedefi uçuşta ölen mühimmat onun yerinde patlar, düz uçup gitmez`, () => {
      const w = world(ac);
      const t = add(w, id, 0, 26);
      const r = use(w, () => {
        if (w.bullets.some((b) => b.abil)) t.hp = 0;
      });
      expect(r.launched).toBe(1);
      expect(r.wasted).toBe(0);
    });
  }

  it('tb2: işaretli iki hedeften biri fırlatmadan önce ölürse tek MAM-L kalan hedefe gider', () => {
    const w = world();
    const a = add(w, 'gunboat', -4, 20);
    add(w, 'gunboat', 4, 22);
    const r = use(w, (i) => {
      if (i === 5) a.hp = 0;
    });
    expect(r).toEqual({ launched: 1, onTarget: 1, wasted: 0 });
  });
});
