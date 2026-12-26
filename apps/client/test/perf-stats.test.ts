import { describe, expect, it } from 'vitest';
import { MIN_TAIL_MS, addBootWindowFrame, bootWindowStat, compactLongTasks, defineNames, keepTopN, mapToRecord, newBootWindowAcc, percentile, pushShaderRecord, seriesStat, shaderName, summarizeFrames, windowSummaries, type ShaderRecord } from '../src/perf/stats';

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

describe('keepTopN', () => {
  const key = (r: { v: number }): number => r.v;
  it('n dolana kadar hepsini tutar', () => {
    const l: { v: number }[] = [];
    keepTopN(l, { v: 1 }, 3, key);
    keepTopN(l, { v: 2 }, 3, key);
    expect(l.map(key)).toEqual([1, 2]);
  });
  it('dolunca en küçüğü atar, en büyük n tutulur', () => {
    const l: { v: number }[] = [];
    for (const v of [5, 1, 9, 3, 7, 2]) keepTopN(l, { v }, 3, key);
    expect(l.map(key).sort((a, b) => a - b)).toEqual([5, 7, 9]);
  });
  it('eşit değer mevcut en küçüğü yerinden etmez', () => {
    const l = [{ v: 4 }, { v: 6 }];
    keepTopN(l, { v: 4 }, 2, key);
    expect(l.map(key)).toEqual([4, 6]);
  });
  it('n <= 0 hiçbir şey eklemez', () => {
    expect(keepTopN([], { v: 1 }, 0, key)).toEqual([]);
  });
});

describe('seriesStat', () => {
  it('ortalama ve en büyük', () => {
    expect(seriesStat([1, 2, 3, 10])).toEqual({ avg: 4, max: 10 });
    expect(seriesStat([])).toEqual({ avg: 0, max: 0 });
  });
});

describe('açılış (boot) yardımcıları', () => {
  it('compactLongTasks: yuvarlar, en uzunları tutar, başlangıca göre sıralar', () => {
    const e = [
      { startTime: 300.04, duration: 80.06 },
      { startTime: 100, duration: 50 },
      { startTime: 200, duration: 120.44 },
    ];
    expect(compactLongTasks(e, 2)).toEqual([
      [200, 120.4],
      [300, 80.1],
    ]);
  });
  it('compactLongTasks: beforeMs sonrası başlayanlar atılır, boş girdi boş döner', () => {
    expect(compactLongTasks([{ startTime: 10, duration: 60 }, { startTime: 500, duration: 90 }], 60, 100)).toEqual([[10, 60]]);
    expect(compactLongTasks([])).toEqual([]);
  });
  it('compactLongTasks: 60 kayıt sınırı', () => {
    const e = Array.from({ length: 100 }, (_, i) => ({ startTime: i, duration: 50 + i }));
    const out = compactLongTasks(e);
    expect(out.length).toBe(60);
    expect(out[0]![0]).toBe(40);
  });
  it('pencere biriktiricisi: ortalama, en büyük, geçersiz yok sayılır', () => {
    const a = newBootWindowAcc();
    expect(bootWindowStat(a)).toEqual({ frames: 0, avgMs: 0, maxMs: 0 });
    for (const v of [16, 20, 100, 0, NaN, -3]) addBootWindowFrame(a, v);
    expect(bootWindowStat(a)).toEqual({ frames: 3, avgMs: 45.3, maxMs: 100 });
  });
  it('mapToRecord: eşik altını atar, 0.1 yuvarlar', () => {
    const m = new Map([['a', 0.3], ['b', 12.34], ['c', 1]]);
    expect(mapToRecord(m, 0.5)).toEqual({ b: 12.3, c: 1 });
    expect(mapToRecord(m)).toEqual({ a: 0.3, b: 12.3, c: 1 });
  });
});

describe('shader kaydı yardımcıları', () => {
  it('shaderName: string, nesne alan sırası, yoksa ?', () => {
    expect(shaderName('default')).toBe('default');
    expect(shaderName({ vertex: 'v', fragment: 'f' })).toBe('v');
    expect(shaderName({ fragmentElement: 'fe', fragment: 'f' })).toBe('fe');
    expect(shaderName({})).toBe('?');
    expect(shaderName(null)).toBe('?');
  });
  it('defineNames: #define adları virgülle, 6000 karakter tavan', () => {
    expect(defineNames('#define A\n#define B 1\n#define C_2\n')).toBe('A,B,C_2');
    expect(defineNames(undefined)).toBe('');
    expect(defineNames(Array.from({ length: 600 }, (_, i) => `#define LONG_NAME_${i}`).join('\n')).length).toBe(6000);
  });
  it('pushShaderRecord: toplam 150, boot 60', () => {
    const log: ShaderRecord[] = [];
    for (let i = 0; i < 100; i++) pushShaderRecord(log, { t: i, phase: 'boot', name: 'b', defines: '' });
    expect(log.length).toBe(60);
    for (let i = 0; i < 200; i++) pushShaderRecord(log, { t: i, phase: 'run', name: 'r', defines: '' });
    expect(log.length).toBe(150);
  });
});
