import { describe, expect, it } from 'vitest';
import {
  AIRCRAFT,
  BULLET_SPEED,
  EXTRA_ROCKET_GAP,
  MAX_ROCKETS,
  NOSE_SALVO_GAP,
  ROCKET_CONVERGE,
  World,
  extraRocketOffsets,
  mapById,
  munitionSpeedFactor,
  screenSpread,
  type InputFrame,
  type MapDef,
  type WorldEvent,
} from '../src';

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
    it(`${ac.id}: her atış aynı ve simetrik: ana roketler en içteki istasyonlardan, salvo ekstraları burundan / en dış istasyonun belirgin dışından (geçici salvo 0..3)`, () => {
      const stations = stationsOf(ac.stats.hardpoints);
      const outer = ac.stats.hardpoints[ac.stats.hardpoints.length - 1]!;
      for (const salvo of [0, 1, 2, 3]) {
        for (const temp of [0]) {
          const w = new World(emptyMap(), ac.id, { god: true });
          w.player.tempSalvo = salvo + temp;
          const n = Math.min(stations.length, MAX_ROCKETS, ac.stats.barrels + Math.min(3, w.player.tempSalvo));
          expect(n).toBeLessThanOrEqual(4);
          const nMain = Math.min(n, ac.stats.barrels);
          let first: number[] | null = null;
          let shots = 0;
          for (let i = 0; i < 60 * 20 && shots < 25; i++) {
            w.step(idle);
            const ev = w.events.find((e): e is FireEv => e.type === 'fire');
            if (!ev) continue;
            shots++;
            expect(ev.offs.length).toBe(n);
            // her atış aynı desen: aralık bir dar bir geniş, taraf bir sağ bir sol değişmez
            if (first === null) first = [...ev.offs];
            expect(ev.offs).toEqual(first);
            // ana roketler en içteki istasyonlar (3'lüde burun roketinden en az NOSE_SALVO_GAP açılır); desen iki yana simetrik
            const nose = n - nMain === 1;
            expect(ev.offs.slice(0, nMain)).toEqual(stations.slice(0, nMain).map((s) => (nose ? Math.sign(s) * Math.max(Math.abs(s), NOSE_SALVO_GAP) : s)));
            const sorted = [...ev.offs].sort((a, b) => a - b);
            sorted.forEach((o, k) => expect(o).toBeCloseTo(-sorted[sorted.length - 1 - k]!, 9));
            // ekstra roket ana roketlerden ayrık: burundan (0) ya da en dış istasyondan en az EXTRA_ROCKET_GAP dışarıda
            for (const o of ev.offs.slice(nMain)) {
              if (o !== 0) expect(Math.abs(o)).toBeGreaterThanOrEqual(outer + EXTRA_ROCKET_GAP - 1e-9);
            }
            // yeni mermiler olaydaki ofsetlerle aynı yerde doğar (bir kare ilerlemiş), içe yakınsar
            // (ana ve ekstra aynı oranda: dizi eşit daralır) ve ekranda dimdik gitmek için perspektif payı kadar dışa açılır (oyuncu x = 0)
            const fresh = w.bullets.slice(-n);
            expect(fresh.length).toBe(n);
            fresh.forEach((b, k) => {
              const off = ev.offs[k]!;
              const conv = ROCKET_CONVERGE;
              expect(b.x - w.player.x).toBeCloseTo(off, 1);
              expect(b.vx).toBeCloseTo(-off * conv + off * screenSpread(b.z - w.scroll, b.y) * (BULLET_SPEED - w.scrollSpeed), 2);
            });
          }
          expect(shots).toBeGreaterThanOrEqual(25);
        }
      }
    });
  }

  it('ekstra roket ofsetleri: tek sayıda biri burundan, kalanı simetrik çiftler, her çift bir adım dışarı', () => {
    expect(extraRocketOffsets(0.82, 1)).toEqual([0]);
    const two = extraRocketOffsets(0.82, 2);
    expect(two[0]).toBeCloseTo(-two[1]!, 9);
    expect(two[1]).toBeCloseTo(0.82 + EXTRA_ROCKET_GAP, 9);
    const three = extraRocketOffsets(0.82, 3);
    expect(three[0]).toBe(0);
    expect(three[1]).toBeCloseTo(-three[2]!, 9);
    expect(extraRocketOffsets(0.82, 4)[3]).toBeCloseTo(0.82 + 2 * EXTRA_ROCKET_GAP, 9);
  });

  for (const ac of AIRCRAFT) {
    it(`${ac.id}: 3'lü roket çıkışta dip dibe değil: komşu roketler arası x aralığı >= NOSE_SALVO_GAP (>= 1) ve en iç istasyondan geniş`, () => {
      const w = new World(emptyMap(), ac.id, { god: true });
      w.player.tempSalvo = 3 - ac.stats.barrels;
      let shots = 0;
      for (let i = 0; i < 60 * 3; i++) {
        w.step(idle);
        const ev = w.events.find((e): e is FireEv => e.type === 'fire');
        if (!ev) continue;
        shots++;
        expect(ev.offs.length).toBe(3);
        const xs = [...ev.offs].sort((a, b) => a - b);
        for (let k = 1; k < 3; k++) {
          expect(xs[k]! - xs[k - 1]!).toBeGreaterThanOrEqual(NOSE_SALVO_GAP - 1e-9);
          expect(NOSE_SALVO_GAP).toBeGreaterThanOrEqual(1);
          expect(xs[k]! - xs[k - 1]!).toBeGreaterThan(ac.stats.hardpoints[0]! + 0.2);
        }
      }
      expect(shots).toBeGreaterThan(3);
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
