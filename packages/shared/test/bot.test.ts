import { describe, expect, it } from 'vitest';
import { World, botInput, mapById, type Enemy, type MapDef, type OzCrystal } from '../src';

const emptyMap = (): MapDef => ({ ...mapById('1-1'), length: 5000, spawns: [] });
const newWorld = (): World => new World(emptyMap(), 'tb2', { god: true });
const enemyAt = (x: number, dz: number, w: World, hp = 10): Enemy => ({ x, z: w.player.z + dz, hp }) as unknown as Enemy;
const crystalAt = (x: number, dz: number, w: World): OzCrystal => ({ x, z: w.player.z + dz }) as unknown as OzCrystal;

describe('bot girdisi', () => {
  it('önündeki en yakın düşmana doğru yatay eksen verir', () => {
    const w = newWorld();
    w.enemies.push(enemyAt(w.player.x + 5, 20, w), enemyAt(w.player.x - 5, 8, w));
    // en yakın (dz=8) düşman solda
    expect(botInput(w).axisX).toBeLessThan(0);
    w.enemies.length = 0;
    w.enemies.push(enemyAt(w.player.x + 0.5, 8, w));
    const ax = botInput(w).axisX;
    expect(ax).toBeCloseTo(0.4, 5);
  });

  it('eksen -1..1 ile sınırlı; arkadaki ve ölü düşmanı yok sayar', () => {
    const w = newWorld();
    w.enemies.push(enemyAt(w.player.x + 50, 5, w));
    expect(botInput(w).axisX).toBe(1);
    w.enemies.length = 0;
    w.enemies.push(enemyAt(w.player.x - 50, -3, w), enemyAt(w.player.x - 50, 5, w, 0));
    // ikisi de sayılmaz: düşman yok, kristal yok -> merkeze (oyuncu x=0'dayken 0)
    expect(botInput(w).axisX).toBeCloseTo(-w.player.x * 0.8, 5);
  });

  it('düşman yoksa en yakın kristale gider', () => {
    const w = newWorld();
    w.crystals.push(crystalAt(w.player.x + 6, 10, w), crystalAt(w.player.x - 1, 3, w));
    const ax = botInput(w).axisX;
    expect(ax).toBeCloseTo(-0.8, 5);
  });

  it('düşman da kristal de yoksa merkeze döner', () => {
    const w = newWorld();
    w.player.x = 3;
    expect(botInput(w).axisX).toBeCloseTo(-1, 5); // -3 * 0.8 = -2.4 -> -1
    w.player.x = 0.5;
    expect(botInput(w).axisX).toBeCloseTo(-0.4, 5);
    w.player.x = 0;
    expect(botInput(w).axisX).toBeCloseTo(0, 5);
  });

  it('diğer eksenler hep sıfır', () => {
    const w = newWorld();
    const i = botInput(w);
    expect([i.dragX, i.dragZ, i.axisZ]).toEqual([0, 0, 0]);
  });
});
