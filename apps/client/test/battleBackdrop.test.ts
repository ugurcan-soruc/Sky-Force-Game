import { afterAll, describe, expect, it } from 'vitest';
import { MAPS, ROAD_HW, coastHeight, featureKindDist, roadX, setTerrain, setTerrainProfile } from '@gokpence/shared';
import chapters from '../../../data/chapters.json';
import backdropSrc from '../src/render/battleBackdrop.ts?raw';
import {
  FLAK_N,
  SCORCH_PER_CHUNK,
  flakSlot,
  hash01,
  planScorch,
  seatScorch,
  type ScorchEnv,
} from '../src/render/battleBackdrop';
import { meshY } from '../src/render/groundSeat';
import { CLOUD_ALPHA_MAX, CLOUD_MIN_VIS, cloudTargetVisibility } from '../src/render/clouds';
import { SHOT_EDGE_DARK, hexToRgb, luma, shotHalo } from '../src/render/palette';

/** kıyı x = 0: x > 0 kara, x < 0 deniz; düz zemin */
const env: ScorchEnv = { land: (x) => x, height: () => 0.3 };

describe('savaş arka planı yerleşimi', () => {
  it('deterministik; kod Math.random kullanmaz', () => {
    expect(planScorch(9, env)).toEqual(planScorch(9, env));
    expect(planScorch(10, env)).not.toEqual(planScorch(9, env));
    expect(backdropSrc).not.toContain('Math.random');
  });

  it('krater karada, yağ lekesi denizde; parça z aralığında ve sıralı; parça başına üst sınır', () => {
    let craters = 0;
    for (let i = -3; i < 60; i++) {
      const plan = planScorch(i, env);
      expect(plan.length).toBeLessThanOrEqual(SCORCH_PER_CHUNK);
      let prev = -Infinity;
      for (const s of plan) {
        if (s.type === 'crater') {
          craters++;
          expect(env.land(s.x, s.z)).toBeGreaterThanOrEqual(3);
        } else expect(env.land(s.x, s.z)).toBeLessThanOrEqual(-3);
        expect(s.z).toBeGreaterThanOrEqual(i * 40);
        expect(s.z).toBeLessThan(i * 40 + 40);
        expect(s.z).toBeGreaterThanOrEqual(prev);
        prev = s.z;
      }
    }
    expect(craters).toBeGreaterThan(60);
  });

  it('uzak flak: merkez şeridi boş (|x| >= 7), çevrim evresi 0..1, konum tur içinde sabit', () => {
    for (let s = 0; s < FLAK_N; s++) {
      for (let t = 0; t < 60; t += 0.37) {
        const f = flakSlot(s, t);
        expect(f.u).toBeGreaterThanOrEqual(0);
        expect(f.u).toBeLessThan(1);
        expect(Math.abs(f.x)).toBeGreaterThanOrEqual(7);
        expect(f.y).toBeGreaterThanOrEqual(8);
      }
    }
    const a = flakSlot(2, 1.0);
    const b = flakSlot(2, 1.0 + 0.05);
    // aynı turda (evre ilerler, konum değişmez)
    if (b.u > a.u) expect(b.x).toBe(a.x);
    expect(hash01(3, 4)).toBe(hash01(3, 4));
  });
});

describe('yanık izleri gerçek haritalarda', () => {
  afterAll(() => {
    setTerrain(null);
    setTerrainProfile(null);
  });

  it('40 haritada göl, nehir, köprü, ray ve yola taşan iz yok; izler seyrelmez', () => {
    const bad: string[] = [];
    let craters = 0;
    for (const m of MAPS) {
      setTerrainProfile(m.theme?.coast);
      setTerrain(m.terrain, 0);
      for (let i = 0; i <= m.length / 40; i++) {
        for (const s of planScorch(i)) {
          if (s.type !== 'crater') continue;
          craters++;
          // kül halesinin yarıçapı
          const r = s.r * 1.45;
          for (const kind of ['river', 'salt', 'bridge', 'rail'] as const) if (featureKindDist(kind, s.x, s.z) < r) bad.push(`${m.id} ${kind} ${Math.round(s.z)}`);
          if (Math.abs(s.x - roadX(s.z)) < s.r * 0.9 + ROAD_HW) bad.push(`${m.id} yol ${Math.round(s.z)}`);
        }
      }
    }
    expect(MAPS.length).toBe(40);
    expect(bad).toEqual([]);
    expect(craters).toBeGreaterThan(3000);
  });

  it('iz zemine oturur: hiçbir yeri toprağa gömülmez (yamaçta keskin kenar yok), havada da durmaz', () => {
    let low = Infinity;
    const gaps: number[] = [];
    for (const m of MAPS) {
      setTerrainProfile(m.theme?.coast);
      setTerrain(m.terrain, 0);
      for (let i = 0; i <= m.length / 40; i++) {
        for (const s of planScorch(i)) {
          if (s.type !== 'crater') continue;
          seatScorch(s);
          let gap = Infinity;
          for (let dx = -1; dx <= 1; dx += 0.25) {
            for (let dz = -1; dz <= 1; dz += 0.25) {
              if (Math.hypot(dx, dz) > 0.8) continue;
              const x = dx * s.r * 1.45;
              const z = dz * s.r * 1.45;
              const d = s.y + s.slopeX! * x + s.slopeZ! * z - meshY(s.x + x, s.z + z);
              low = Math.min(low, d);
              if (dx === 0 && dz === 0) gap = d;
            }
          }
          gaps.push(gap);
        }
      }
    }
    gaps.sort((a, b) => a - b);
    expect(low).toBeGreaterThan(-0.1);
    expect(gaps[Math.floor(gaps.length * 0.9)]).toBeLessThan(0.7);
  });
});

describe('bulut örtü kaçınması', () => {
  it('hedefin üstündeki bulut solar, uzaktaki tam görünür', () => {
    const pts = [10, 20, -5, 7];
    expect(cloudTargetVisibility(10.5, 20.5, 4, 3, pts, 2)).toBe(CLOUD_MIN_VIS);
    expect(cloudTargetVisibility(-4.5, 8, 4, 3, pts, 2)).toBe(CLOUD_MIN_VIS);
    expect(cloudTargetVisibility(40, 90, 4, 3, pts, 2)).toBe(1);
    expect(cloudTargetVisibility(10, 20, 4, 3, pts, 0)).toBe(1);
  });

  it('bulut alfa tavanı yoğun havada düşmanı örtmeyecek kadar düşük', () => {
    expect(CLOUD_ALPHA_MAX).toBeLessThanOrEqual(0.65);
  });
});

describe('düşman mermisi hale rengi', () => {
  it('her bölümde sıcak (kırmızı baskın, mavi zayıf) ve çekirdekten (sarı-beyaz) ayrışır', () => {
    for (const c of chapters as { palette: { vein: string } }[]) {
      const h = shotHalo(hexToRgb(c.palette.vein));
      expect(h[0]).toBeGreaterThanOrEqual(1.4);
      expect(h[0]).toBeGreaterThan(h[1]);
      expect(h[0]).toBeGreaterThan(h[2]);
      expect(h[2]).toBeLessThan(0.9);
    }
  });

  it('deterministik', () => {
    expect(shotHalo([0.2, 0.9, 0.5])).toEqual(shotHalo([0.2, 0.9, 0.5]));
  });

  it('LDR kırpmasında sarıya kaymaz: yeşil kanal tabanı (0,42) aşmaz; Bozkır sarı damarında da kırmızı-turuncu', () => {
    for (const c of chapters as { palette: { vein: string } }[]) expect(shotHalo(hexToRgb(c.palette.vein))[1]).toBeLessThanOrEqual(0.42);
    // 1'e kırpılmış hale tonu (°): sarı-kahve bozkır zemini ~40°, hale bundan en az 12° ayrık
    const h = shotHalo(hexToRgb('#ffd21f')).map((x) => Math.min(1, x));
    const hue = (60 * (h[1]! - h[2]!)) / (1 - Math.min(h[1]!, h[2]!));
    expect(hue).toBeLessThanOrEqual(28);
  });

  it('Bozkır mermi kenarı koyu: açık zeminle parlaklık zıtlığı', () => {
    expect(luma(SHOT_EDGE_DARK)).toBeLessThan(0.05);
  });
});
