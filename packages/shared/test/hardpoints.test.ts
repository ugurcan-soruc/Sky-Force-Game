import { describe, expect, it } from 'vitest';
import { AIRCRAFT, BULLET_SPEED, World, mapById, munitionSpeedFactor, screenSpread, type InputFrame, type MapDef, type WorldEvent } from '../src';

const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
type FireEv = Extract<WorldEvent, { type: 'fire' }>;

/** düşmansız, dokunulmaz oyuncu: yalnız roket ateşi gözlenir */
const emptyMap = (): MapDef => ({ ...mapById('1-1'), length: 5000, spawns: [] });

/** istasyon sırası: [-h0, +h0, -h1, +h1, ...] */
const stationsOf = (hp: number[]) => hp.flatMap((h) => [-h, h]);

describe('roket istasyonları (hardpoint)', () => {
  it('veri: her uçakta istasyonlar içten dışa artan ve >= 0.3; barrels istasyon sayısını aşmaz', () => {
    for (const ac of AIRCRAFT) {
      const hp = ac.stats.hardpoints;
      expect(hp.length, ac.id).toBeGreaterThan(0);
      for (let i = 0; i < hp.length; i++) {
        expect(hp[i]!, ac.id).toBeGreaterThanOrEqual(0.3);
        if (i > 0) expect(hp[i]!, ac.id).toBeGreaterThan(hp[i - 1]!);
      }
      expect(ac.stats.barrels, ac.id).toBeGreaterThanOrEqual(1);
      expect(ac.stats.barrels, ac.id).toBeLessThanOrEqual(hp.length * 2);
      expect('barrelSpread' in ac.stats).toBe(false);
    }
  });

  for (const ac of AIRCRAFT) {
    it(`${ac.id}: hiçbir atışta x ofseti 0 olmaz; ofsetler hardpoints sırasıyla eşleşir (salvo 0..3, geçici güç dahil)`, () => {
      const stations = stationsOf(ac.stats.hardpoints);
      for (const salvo of [0, 1, 2, 3]) {
        for (const temp of [0, 2]) {
          const w = new World(emptyMap(), ac.id, { god: true, upgrades: { salvo } });
          w.player.tempSalvo = Math.min(temp, 3 - salvo);
          const n = Math.min(stations.length, ac.stats.barrels + Math.min(3, salvo + w.player.tempSalvo));
          const all: number[] = [];
          let shots = 0;
          for (let i = 0; i < 60 * 20 && shots < 25; i++) {
            w.step(idle);
            const ev = w.events.find((e): e is FireEv => e.type === 'fire');
            if (!ev) continue;
            shots++;
            expect(ev.offs.length).toBe(n);
            all.push(...ev.offs);
            // yeni mermiler olaydaki ofsetlerle aynı yerde doğar (bir kare ilerlemiş), içe yakınsar
            // ve ekranda dimdik gitmek için perspektif payı kadar dışa açılır (oyuncu x = 0)
            const fresh = w.bullets.slice(-n);
            expect(fresh.length).toBe(n);
            fresh.forEach((b, k) => {
              const off = ev.offs[k]!;
              expect(b.x - w.player.x).toBeCloseTo(off, 1);
              expect(Math.sign(b.vx)).toBe(-Math.sign(off));
              expect(b.vx).toBeCloseTo(-off * 0.4 + off * screenSpread(b.z - w.scroll, b.y) * (BULLET_SPEED - w.scrollSpeed), 2);
            });
          }
          expect(shots).toBeGreaterThanOrEqual(25);
          for (const o of all) expect(Math.abs(o)).toBeGreaterThanOrEqual(0.3);
          // dönen işaretçi: ardışık atışlar istasyon çevrimini sırayla tüketir
          const expected = Array.from({ length: all.length }, (_, i) => stations[i % stations.length]!);
          expect(all).toEqual(expected);
        }
      }
    });
  }

  it('mermi y ve z: kanat altı (y - 0.3) ve hardpointZ ofsetiyle doğar', () => {
    for (const ac of AIRCRAFT) {
      const w = new World(emptyMap(), ac.id, { god: true });
      let b: World['bullets'][number] | undefined;
      let py = 0;
      let pz = 0;
      for (let i = 0; i < 20 && !b; i++) {
        w.step(idle);
        b = w.bullets[0];
        py = w.player.y;
        pz = w.player.z;
      }
      expect(b, ac.id).toBeDefined();
      expect(b!.y).toBeCloseTo(py - 0.3, 9);
      // bir karelik ilerleme payı: BULLET_SPEED / 60, ilk karede hız rampasının başlangıç çarpanıyla
      expect(b!.z - pz - ac.stats.hardpointZ).toBeCloseTo((BULLET_SPEED / 60) * munitionSpeedFactor(b!.style, 0), 5);
    }
  });
});
