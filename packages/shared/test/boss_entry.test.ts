import { describe, expect, it } from 'vitest';
import { ENEMIES, World, enemyById, mapById, type InputFrame, type MapDef, type MapTuning } from '../src';

/** boss ekrana girerken (yaklaşma evresi) hiçbir yoldan hasar almaz: mermi, lazer, mega bomba, şok dalgası */
const NEUTRAL: MapTuning = { hp: 1, fireInterval: 1, bulletSpeed: 1, easeIn: 1, easeLen: 1 };
const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };

function bossMap(id: string): MapDef {
  const ground = enemyById(id).behavior === 'ground';
  const m = mapById(ground ? '2-1' : '1-3');
  const theme = ground ? { ...m.theme, coast: { offset: -16, amp: 0.3, freq: 1, phase: 0 } } : m.theme;
  return { ...m, theme, terrain: ground ? undefined : m.terrain, length: 10, spawns: [{ at: 0, enemy: id, pattern: 'line', count: 1, x: 0 }], tuning: NEUTRAL };
}

describe('boss giriş koruması', () => {
  for (const def of ENEMIES.filter((d) => d.boss)) {
    it(`${def.id}: yaklaşırken bol ateş + sarf altında can tam kalır`, () => {
      const w = new World(bossMap(def.id), 'tb2', { god: true });
      // tüm sarflar bol: her karede biri tetiklenir
      w.player.consumables = { shield: 99 };
      let sawApproach = false;
      for (let i = 0; i < 60 * 90; i++) {
        const e = w.enemies.find((x) => x.def.id === def.id);
        // oyuncu boss'un hizasında kalır, sürekli ateş eder
        if (e) w.player.x = Math.max(-5, Math.min(5, e.x));
        const frame: InputFrame = { ...idle, shield: i % 30 === 0, ability: i % 20 === 0 };
        w.step(frame);
        const b = w.enemies.find((x) => x.def.id === def.id);
        if (!b) continue;
        if (b.bossState === 'approach') {
          sawApproach = true;
          expect(b.hp, `kare ${i}`).toBe(b.maxHp);
        }
        if (b.bossState === 'hold') break;
      }
      expect(sawApproach).toBe(true);
    });
  }
});
