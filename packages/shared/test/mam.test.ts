import { describe, expect, it } from 'vitest';
import {
  BOMB_COOLDOWN,
  BOMB_DAMAGE,
  BOMB_FALL,
  BOMB_LEAD,
  BOMB_RADIUS,
  MAM_DROP,
  MAM_PYLON_X,
  SCROLL_SPEED,
  World,
  mapById,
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
  for (let i = 0; i < 60 * 12 && d.z - w.player.z > BOMB_LEAD + SCROLL_SPEED * BOMB_FALL; i++) {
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

  it('menzildeki kara hedefine kilitlenir ve vurur (sabit nokta ıskalardı)', () => {
    const map = testMap({ spawns: [{ at: 1, enemy: 'depot', pattern: 'land', count: 1, x: 6 }] });
    const w = new World(map, 'tb2', { god: true });
    // oyuncu depodan 6 birim yanda: sabit iniş noktası patlama yarıçapının dışında kalır
    const d = approach(w, -6);
    w.step({ ...idle, bomb: true });
    const b = w.bombs[0]!;
    expect(b.targetUid).toBe(d.uid);
    expect(b.x).toBeCloseTo(d.x, 5);
    steps(w, Math.ceil(BOMB_FALL * 60) + 2);
    expect(w.structuresDestroyed).toBe(1);
  });

  it('hareket eden hedefi düşüş boyunca izler', () => {
    const map = testMap({ spawns: [{ at: 1, enemy: 'depot', pattern: 'land', count: 1, x: 6 }] });
    const w = new World(map, 'tb2', { god: true });
    const d = approach(w, -4);
    w.step({ ...idle, bomb: true });
    const b = w.bombs[0]!;
    expect(b.targetUid).toBe(d.uid);
    // hedef düşüş süresince 6 birim kayar (sabit kalsa patlama dışında kalırdı)
    const n = Math.ceil(BOMB_FALL * 60) - 2;
    for (let i = 0; i < n; i++) {
      d.x += 6 / n;
      w.step(idle);
    }
    expect(Math.abs(b.x - d.x)).toBeLessThan(1);
    steps(w, 6);
    expect(w.structuresDestroyed).toBe(1);
  });

  it('hedef yokken uçağın önündeki sabit noktaya iner', () => {
    const w = new World(testMap({}), 'tb2', { god: true });
    steps(w, 5);
    const { x, z } = w.player;
    w.step({ ...idle, bomb: true });
    const b = w.bombs[0]!;
    expect(b.targetUid).toBeUndefined();
    expect(b.x).toBeCloseTo(w.player.x, 5);
    expect(b.z - b.z0).toBeCloseTo(BOMB_LEAD, 5);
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

  it('pilondan ayrıldıktan sonra ateşlenip ileri hızlanır', () => {
    const w = new World(testMap({}), 'tb2', { god: true });
    steps(w, 5);
    w.step({ ...idle, bomb: true });
    const b = w.bombs[0]!;
    expect(Math.abs(b.pz! - b.z0)).toBeLessThan(0.2);
    steps(w, Math.ceil(MAM_DROP * 60));
    const vz0 = b.vz!;
    const pz0 = b.pz!;
    steps(w, 10);
    expect(w.bombs[0]).toBe(b);
    expect(b.vz!).toBeGreaterThan(vz0 + 5);
    expect(b.pz! - pz0).toBeGreaterThan(SCROLL_SPEED * (10 / 60) * 2);
  });

  it('kilitsiz MAM varsayılan noktaya BOMB_FALL içinde iner', () => {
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
    expect((n + 1) / 60).toBeLessThanOrEqual(BOMB_FALL + 1e-9);
    if (hit?.type !== 'bombHit') return;
    expect(hit.x).toBeCloseTo(x, 5);
    expect(hit.z).toBeCloseTo(z, 5);
    expect(w.bombs).toEqual([]);
  });

  it('hareket eden kilitli hedefi güdümle izleyip vurur', () => {
    const map = testMap({ spawns: [{ at: 1, enemy: 'depot', pattern: 'land', count: 1, x: 6 }] });
    const w = new World(map, 'tb2', { god: true });
    const d = approach(w, -5);
    w.step({ ...idle, bomb: true });
    expect(w.bombs[0]!.targetUid).toBe(d.uid);
    // hedef hem yana hem ileri kayar; füze ona döner ve tam üstüne çarpar
    let hit: WorldEvent | undefined;
    for (let i = 0; i < 120 && !hit; i++) {
      d.x += 0.12;
      d.z += 0.06;
      w.step(idle);
      hit = w.events.find((e) => e.type === 'bombHit');
    }
    expect(hit?.type).toBe('bombHit');
    if (hit?.type !== 'bombHit') return;
    expect(Math.hypot(hit.x - d.x, hit.z - d.z)).toBeLessThan(1);
    expect(w.structuresDestroyed).toBe(1);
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
