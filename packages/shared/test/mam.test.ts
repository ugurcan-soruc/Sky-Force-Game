import { describe, expect, it } from 'vitest';
import {
  BOMB_COOLDOWN,
  BOMB_DAMAGE,
  BOMB_FALL,
  BOMB_LEAD,
  BOMB_RADIUS,
  MAM_PYLON_X,
  SCROLL_SPEED,
  World,
  mapById,
  type InputFrame,
  type MapDef,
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
});
