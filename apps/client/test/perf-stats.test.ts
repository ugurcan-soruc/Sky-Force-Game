import { describe, expect, it } from 'vitest';
import { MIN_TAIL_MS, percentile, seriesStat, summarizeFrames, windowSummaries } from '../src/perf/stats';

describe('percentile (nearest-rank)', () => {
  it('boş dizide 0', () => {
    expect(percentile([], 99)).toBe(0);
  });
  it('100 elemanda 99. yüzdelik 99. sıradaki değerdir', () => {
    const a = Array.from({ length: 100 }, (_, i) => i + 1);
    expect(percentile(a, 99)).toBe(99);
    expect(percentile(a, 100)).toBe(100);
    expect(percentile(a, 50)).toBe(50);
    expect(percentile(a, 0)).toBe(1);
  });
  it('az elemanda en büyüğe yuvarlanır', () => {
    expect(percentile([5, 9], 99)).toBe(9);
  });
});

describe('summarizeFrames', () => {
  it('boş dizi sıfır özet verir', () => {
    expect(summarizeFrames([])).toEqual({ frames: 0, durationMs: 0, avgFps: 0, low1Fps: 0, maxMs: 0, over33: 0, over50: 0 });
  });

  it('sabit 16.667 ms karede ortalama 60 fps, %1 en düşük 60 fps', () => {
    const s = summarizeFrames(new Array(600).fill(1000 / 60));
    expect(s.avgFps).toBeCloseTo(60, 5);
    expect(s.low1Fps).toBeCloseTo(60, 5);
    expect(s.maxMs).toBeCloseTo(1000 / 60, 5);
    expect(s.over33).toBe(0);
    expect(s.over50).toBe(0);
    expect(s.durationMs).toBeCloseTo(10000, 3);
  });

  it('%1 en düşük: 99. yüzdelik kare süresinin tersidir (sırasız girdi)', () => {
    // 98 kare 10 ms, 1 kare 40 ms, 1 kare 100 ms (karışık sırada)
    const frames = new Array(100).fill(10);
    frames[7] = 100;
    frames[63] = 40;
    const s = summarizeFrames(frames);
    // sıralı: 98 x 10, 40, 100 -> 99. sıra = 40 ms
    expect(s.low1Fps).toBeCloseTo(1000 / 40, 5);
    expect(s.maxMs).toBe(100);
    expect(s.frames).toBe(100);
    // ortalama = toplam süreden: 100 kare / 1.12 sn
    expect(s.avgFps).toBeCloseTo(100 / 1.12, 5);
  });

  it('33 ve 50 ms eşikleri kesin büyüktür', () => {
    const s = summarizeFrames([33, 33.1, 50, 50.1, 80, 16]);
    expect(s.over33).toBe(4);
    expect(s.over50).toBe(2);
  });

  it('girdiyi değiştirmez', () => {
    const a = [30, 10, 20];
    summarizeFrames(a);
    expect(a).toEqual([30, 10, 20]);
  });
});

describe('windowSummaries', () => {
  it('boş dizide pencere yok', () => {
    expect(windowSummaries([])).toEqual([]);
  });

  it('25 sn sabit 100 ms: 10 sn + 10 sn pencere, 5 sn artık da pencere (>= MIN_TAIL_MS)', () => {
    const w = windowSummaries(new Array(250).fill(100));
    expect(w).toHaveLength(3);
    expect(w.map((x) => x.startMs)).toEqual([0, 10000, 20000]);
    expect(w.map((x) => x.frames)).toEqual([100, 100, 50]);
    for (const x of w) expect(x.avgFps).toBeCloseTo(10, 5);
  });

  it('çok kısa artık parça atılır', () => {
    const w = windowSummaries([...new Array(100).fill(100), 500]);
    expect(500).toBeLessThan(MIN_TAIL_MS);
    expect(w).toHaveLength(1);
    expect(w[0]!.frames).toBe(100);
  });

  it('yalnız kısa bir parça varsa yine de tek pencere döner', () => {
    const w = windowSummaries([16, 16, 16]);
    expect(w).toHaveLength(1);
    expect(w[0]!.frames).toBe(3);
  });

  it('bir pencerenin takılması yalnız o pencerenin %1 en düşüğünü bozar', () => {
    const calm = new Array(1000).fill(10); // 10 sn
    const spiky = new Array(1000).fill(10);
    for (let i = 0; i < 20; i++) spiky[i * 40] = 60; // 20 kare 60 ms (%2): 99. yüzdelik 60 ms
    const w = windowSummaries([...calm, ...spiky]);
    expect(w.length).toBeGreaterThanOrEqual(2);
    expect(w[0]!.low1Fps).toBeCloseTo(100, 5);
    expect(w[1]!.low1Fps).toBeCloseTo(1000 / 60, 5);
    expect(w[1]!.over50).toBe(20);
  });
});

describe('seriesStat', () => {
  it('ortalama ve en büyük', () => {
    expect(seriesStat([1, 2, 3, 10])).toEqual({ avg: 4, max: 10 });
    expect(seriesStat([])).toEqual({ avg: 0, max: 0 });
  });
});
