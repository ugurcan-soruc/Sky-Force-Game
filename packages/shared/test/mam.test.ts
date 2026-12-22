import { describe, expect, it } from 'vitest';
import {
  BOMB_COOLDOWN,
  BOMB_DAMAGE,
  BOMB_FALL,
  MAM_LEAD,
  BOMB_RADIUS,
  MAM_DROP,
  MAM_DAMAGE_FRAC,
  MAM_GLIDE_SPEED,
  MAM_LIFE,
  MAM_LOCK_SCREEN,
  MAM_PYLON_X,
  SCROLL_SPEED,
  World,
  enemyById,
  mapById,
  screenPoint,
  type Enemy,
  type InputFrame,
  type MapDef,
  type WorldEvent,
} from '../src';

const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };

function testMap(patch: Partial<MapDef>): MapDef {
  return { ...mapById('1-1'), length: 200, spawns: [], zones: [], terrain: undefined, sections: [], ...patch };
}

function steps(w: World, n: number, input: InputFrame = idle) {
  for (let i = 0; i < n; i++) w.step(input);
}

/** depo varsayılan iniş noktasının hizasına gelene dek bekler; oyuncu depodan `off` birim yana tutulur */
function approach(w: World, off: number) {
  steps(w, 20);
  const d = w.enemies.find((e) => e.def.id === 'depot')!;
  for (let i = 0; i < 60 * 12 && d.z - w.player.z > MAM_LEAD + SCROLL_SPEED * BOMB_FALL; i++) {
    w.player.x = d.x + off;
    w.step(idle);
  }
  w.player.x = d.x + off;
  return d;
}

describe('MAM (akıllı mühimmat)', () => {
  it('hasar, yarıçap ve bekleme eski bombayla aynı', () => {
    expect(BOMB_DAMAGE).toBe(14);
    expect(BOMB_RADIUS).toBe(3.4);
    expect(BOMB_COOLDOWN).toBe(10);
    const w = new World(testMap({}), 'tb2', { god: true });
    steps(w, 5);
    w.step({ ...idle, bomb: true });
    expect(w.player.bombCd).toBeCloseTo(BOMB_COOLDOWN, 5);
  });

  it('menzildeki kara hedefine kilitlenir ve vurur (sabit nokta ıskalardı): canın 2/3’ü, ikinci MAM öldürür', () => {
    const map = testMap({ length: 2000, spawns: [{ at: 1, enemy: 'depot', pattern: 'land', count: 1, x: 6 }] });
    const w = new World(map, 'tb2', { god: true });
    w.player.fireCd = 1e9; // yalnız MAM hasarı ölçülsün
    // oyuncu depodan 6 birim yanda: sabit iniş noktası patlama yarıçapının dışında kalır
    const d = approach(w, -6);
    w.step({ ...idle, bomb: true });
    const b = w.bombs[0]!;
    expect(b.targetUid).toBe(d.uid);
    expect(b.x).toBeCloseTo(d.x, 5);
    steps(w, Math.ceil(MAM_LIFE * 60) + 2);
    expect(w.bombs).toEqual([]);
    expect(d.hp).toBeCloseTo(d.maxHp * (1 - MAM_DAMAGE_FRAC), 5);
    expect(w.structuresDestroyed).toBe(0);
    // ikinci MAM: depo bekleme boyunca iniş noktasında tutulur (harita akıyor)
    for (let i = 0; i < Math.ceil(BOMB_COOLDOWN * 60); i++) {
      d.z = w.player.z + MAM_LEAD;
      w.step(idle);
    }
    d.z = w.player.z + MAM_LEAD;
    w.step({ ...idle, bomb: true });
    steps(w, Math.ceil(MAM_LIFE * 60) + 2);
    expect(w.structuresDestroyed).toBe(1);
  });

  it('hareket eden hedefi uçuş boyunca izler', () => {
    const map = testMap({ spawns: [{ at: 1, enemy: 'depot', pattern: 'land', count: 1, x: 6 }] });
    const w = new World(map, 'tb2', { god: true });
    w.player.fireCd = 1e9;
    const d = approach(w, -4);
    w.step({ ...idle, bomb: true });
    expect(w.bombs[0]!.targetUid).toBe(d.uid);
    // hedef ilk saniyede 6 birim kayar (sabit kalsa patlama dışında kalırdı)
    let hit: WorldEvent | undefined;
    for (let i = 0; i < MAM_LIFE * 60 && !hit; i++) {
      if (i < 60) d.x += 6 / 60;
      w.step(idle);
      hit = w.events.find((e) => e.type === 'bombHit');
    }
    expect(hit?.type).toBe('bombHit');
    if (hit?.type !== 'bombHit') return;
    expect(Math.hypot(hit.x - d.x, hit.z - d.z)).toBeLessThan(1);
    expect(d.hp).toBeCloseTo(d.maxHp * (1 - MAM_DAMAGE_FRAC), 5);
  });

  it('hedef yokken uçağın önündeki sabit noktaya iner', () => {
    const w = new World(testMap({}), 'tb2', { god: true });
    steps(w, 5);
    const { x, z } = w.player;
    w.step({ ...idle, bomb: true });
    const b = w.bombs[0]!;
    expect(b.targetUid).toBeUndefined();
    expect(b.x).toBeCloseTo(w.player.x, 5);
    expect(b.z - b.z0).toBeCloseTo(MAM_LEAD, 5);
    expect(Math.abs(b.z0 - z)).toBeLessThan(1);
    expect(Math.abs(b.x - x)).toBeLessThan(1);
  });

  it('kanat pilonları sol/sağ dönüşümlü', () => {
    const w = new World(testMap({ length: 2000 }), 'tb2', { god: true });
    steps(w, 5);
    const sides: number[] = [];
    for (let k = 0; k < 3; k++) {
      w.step({ ...idle, bomb: true });
      const b = w.bombs[w.bombs.length - 1]!;
      sides.push(b.side!);
      expect(b.x0 - b.x).toBeCloseTo(b.side! * MAM_PYLON_X, 5);
      steps(w, Math.ceil(BOMB_COOLDOWN * 60) + 1);
    }
    expect(sides).toEqual([-1, 1, -1]);
  });

  it('MAM-C uçuşu: pilondan serbest düşer, kanatçıkla süzülür, hedefe dik dalar (motorsuz, ~1-1,6 sn)', () => {
    const w = new World(testMap({}), 'tb2', { god: true });
    steps(w, 5);
    w.step({ ...idle, bomb: true });
    const b = w.bombs[0]!;
    expect(b.phase).toBe('drop');
    expect(Math.abs(b.pz! - b.z0)).toBeLessThan(0.2);
    const seen: string[] = ['drop'];
    let maxGlide = 0;
    let diveAng = 0;
    let n = 1;
    while (w.bombs.length > 0 && n < 400) {
      const vy = b.vy!;
      w.step(idle);
      n++;
      if (seen[seen.length - 1] !== b.phase) seen.push(b.phase!);
      const sp = Math.hypot(b.vx!, b.vy!, b.vz!);
      if (b.phase === 'drop') expect(b.vy!).toBeLessThan(vy); // yerçekimiyle hızlanarak düşer
      if (b.phase === 'glide') maxGlide = Math.max(maxGlide, sp);
      if (b.phase === 'dive') diveAng = Math.atan2(-b.vy!, Math.hypot(b.vx!, b.vz!));
    }
    expect(seen).toEqual(['drop', 'glide', 'dive']);
    // süzülme hızı sınırlı (eski roket 45 birim/sn'ye çıkıyordu); serbest düşüş MAM_DROP sürer
    expect(maxGlide).toBeLessThanOrEqual(MAM_GLIDE_SPEED + 1e-6);
    expect(MAM_DROP).toBeGreaterThan(0);
    // hedefe dik dalış: çarpma anında ~60-80°
    expect(diveAng).toBeGreaterThan((60 * Math.PI) / 180);
    expect(diveAng).toBeLessThan((80 * Math.PI) / 180);
    expect(n / 60).toBeGreaterThan(1);
    expect(n / 60).toBeLessThan(1.6);
  });

  it('kilitsiz MAM varsayılan noktaya MAM_LIFE içinde iner', () => {
    const w = new World(testMap({}), 'tb2', { god: true });
    steps(w, 5);
    w.step({ ...idle, bomb: true });
    const b = w.bombs[0]!;
    const { x, z } = b;
    let hit: WorldEvent | undefined;
    let n = 0;
    while (!hit && n < 120) {
      w.step(idle);
      n++;
      hit = w.events.find((e) => e.type === 'bombHit');
    }
    expect(hit).toBeDefined();
    expect((n + 1) / 60).toBeLessThanOrEqual(MAM_LIFE + 1e-9);
    if (hit?.type !== 'bombHit') return;
    expect(hit.x).toBeCloseTo(x, 5);
    expect(hit.z).toBeCloseTo(z, 5);
    expect(w.bombs).toEqual([]);
  });

  it('hareket eden kilitli hedefi güdümle izleyip vurur', () => {
    const map = testMap({ spawns: [{ at: 1, enemy: 'depot', pattern: 'land', count: 1, x: 6 }] });
    const w = new World(map, 'tb2', { god: true });
    w.player.fireCd = 1e9;
    const d = approach(w, -5);
    w.step({ ...idle, bomb: true });
    expect(w.bombs[0]!.targetUid).toBe(d.uid);
    // hedef hem yana hem ileri kayar (~4 birim/sn; en hızlı kara/deniz düşmanı 3,6); füze ona döner ve tam üstüne çarpar
    let hit: WorldEvent | undefined;
    for (let i = 0; i < MAM_LIFE * 60 && !hit; i++) {
      d.x += 0.06;
      d.z += 0.03;
      w.step(idle);
      hit = w.events.find((e) => e.type === 'bombHit');
    }
    expect(hit?.type).toBe('bombHit');
    if (hit?.type !== 'bombHit') return;
    expect(Math.hypot(hit.x - d.x, hit.z - d.z)).toBeLessThan(1);
    expect(d.hp).toBeCloseTo(d.maxHp * (1 - MAM_DAMAGE_FRAC), 5);
  });

  describe('kilit alanı: uçağın hizasından ekran boyunun yarısı (MAM_LOCK_SCREEN) yukarısına kadar, en yakın hedef', () => {
    /** düşmansız dünya; oyuncunun `dz` önünde, `dx` yanında hareketsiz depo */
    const setup = (targets: [number, number][]) => {
      const w = new World(testMap({ length: 2000 }), 'tb2', { god: true });
      w.player.fireCd = 1e9;
      steps(w, 5);
      const ds = targets.map(([dx, dz], i) => {
        const def = { ...enemyById('depot'), speed: 0 };
        const e: Enemy = {
          uid: 9000 + i,
          def,
          x: w.player.x + dx,
          y: 0,
          z: w.player.z + dz,
          maxHp: def.hp,
          hp: def.hp,
          t: 0,
          baseX: w.player.x + dx,
          phase: 0,
          vx: 0,
          vz: 0,
          hx: 0,
          hz: -1,
          aim: Math.PI,
          fireCd: 1e6,
          pattern: 'line',
          hitFlash: 1,
          entered: true,
        };
        w.enemies.push(e);
        return e;
      });
      return { w, ds };
    };
    const rel = (w: World, e: Enemy) => screenPoint(e.x, e.y, e.z - w.scroll).sy - screenPoint(w.player.x, w.player.y, w.player.z - w.scroll).sy;
    /** MAM'ı bırakıp patlamaya dek uçurur; `move` her kare hedefi kaydırır */
    const flyTo = (w: World, move?: () => void) => {
      let hit: WorldEvent | undefined;
      let n = 0;
      for (; n < MAM_LIFE * 60 + 2 && !hit; n++) {
        move?.();
        w.step(idle);
        hit = w.events.find((e) => e.type === 'bombHit');
      }
      return { hit, t: n / 60 };
    };

    for (const [dx, dz] of [[2, 6], [-4, 20], [3, 35]] as const) {
      it(`${dz} birim önündeki hedefe kilitlenir ve vurur (yan ${dx})`, () => {
        const { w, ds } = setup([[dx, dz]]);
        const d = ds[0]!;
        const s = rel(w, d);
        expect(s).toBeGreaterThan(0);
        expect(s).toBeLessThanOrEqual(MAM_LOCK_SCREEN);
        w.step({ ...idle, bomb: true });
        expect(w.bombs[0]!.targetUid).toBe(d.uid);
        const { hit, t } = flyTo(w);
        expect(hit?.type).toBe('bombHit');
        if (hit?.type !== 'bombHit') return;
        expect(Math.hypot(hit.x - d.x, hit.z - d.z)).toBeLessThan(0.5);
        expect(t).toBeLessThanOrEqual(MAM_LIFE);
        expect(d.hp).toBeCloseTo(d.maxHp * (1 - MAM_DAMAGE_FRAC), 5);
      });
    }

    it('alandaki hedeflerden uçağa en yakın olanı seçer', () => {
      const { w, ds } = setup([[0, 30], [5, 9]]);
      w.step({ ...idle, bomb: true });
      expect(w.bombs[0]!.targetUid).toBe(ds[1]!.uid);
    });

    it('uzaktaki hareketli hedefi izleyip vurur', () => {
      const { w, ds } = setup([[-3, 32]]);
      const d = ds[0]!;
      w.step({ ...idle, bomb: true });
      expect(w.bombs[0]!.targetUid).toBe(d.uid);
      // ~3,6 birim/sn yana, ~1,8 birim/sn ileri (en hızlı kara/deniz düşmanı 3,6)
      const { hit } = flyTo(w, () => {
        d.x += 0.06;
        d.z += 0.03;
      });
      expect(hit?.type).toBe('bombHit');
      if (hit?.type !== 'bombHit') return;
      expect(Math.hypot(hit.x - d.x, hit.z - d.z)).toBeLessThan(1);
      expect(d.hp).toBeCloseTo(d.maxHp * (1 - MAM_DAMAGE_FRAC), 5);
    });

    it('alan dışındaki hedefe kilitlenmez (ekran yarısının ötesi ve uçağın hizasının altı); varsayılan noktaya iner', () => {
      const { w, ds } = setup([[0, 42], [1, 0.5]]);
      expect(rel(w, ds[0]!)).toBeGreaterThan(MAM_LOCK_SCREEN);
      expect(rel(w, ds[1]!)).toBeLessThan(0);
      w.step({ ...idle, bomb: true });
      const b = w.bombs[0]!;
      expect(b.targetUid).toBeUndefined();
      expect(b.z - b.z0).toBeCloseTo(MAM_LEAD, 5);
    });
  });

  it('hava hedefini vurmaz', () => {
    const map = testMap({ spawns: [{ at: 0, enemy: 'helicopter', pattern: 'line', count: 1, x: 0 }] });
    const w = new World(map, 'tb2', { god: true });
    steps(w, 30);
    const h = w.enemies.find((e) => e.def.id === 'helicopter')!;
    w.player.x = h.x;
    w.step({ ...idle, bomb: true });
    const b = w.bombs[0]!;
    expect(b.targetUid).toBeUndefined();
    const hp = h.hp;
    for (let i = 0; i < 120 && w.bombs.length > 0; i++) {
      // helikopter füzenin hedef noktasının tam üstünde tutulur; uçağın mermileri silinir (yalnız MAM etkisi ölçülsün)
      h.x = b.x;
      h.z = b.z;
      w.bullets = [];
      w.step(idle);
    }
    expect(w.bombs).toEqual([]);
    expect(h.hp).toBe(hp);
  });
});
