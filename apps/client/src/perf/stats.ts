/**
 * Ölçüm istatistikleri: saf fonksiyonlar (DOM ve Babylon yok), birim testlenir.
 * Girdi: kare süreleri dizisi (ms), oyun akışı sırasıyla.
 */

export interface FrameSummary {
  /** kare sayısı */
  frames: number;
  /** karelerin toplam süresi (ms) */
  durationMs: number;
  /** ortalama FPS = kare sayısı / toplam süre */
  avgFps: number;
  /** %1 en düşük FPS = 1000 / (kare sürelerinin 99. yüzdeliği) */
  low1Fps: number;
  /** en uzun kare (ms) */
  maxMs: number;
  /** > 33 ms (30 fps altı) kare sayısı */
  over33: number;
  /** > 50 ms (20 fps altı) kare sayısı */
  over50: number;
}

export interface WindowSummary extends FrameSummary {
  /** pencerenin başladığı an (ölçüm başından ms) */
  startMs: number;
}

export interface SeriesStat {
  avg: number;
  max: number;
}

/** 10 sn'lik pencere uzunluğu */
export const WINDOW_MS = 10_000;
/** pencere dizisinde en sondaki artık parça en az bu kadar sürmüşse ayrı pencere sayılır */
export const MIN_TAIL_MS = 2_000;

/** En yakın sıra (nearest-rank) yüzdeliği. `sortedAsc` artan sıralı olmalı; p: 0..100. Boş dizide 0. */
export function percentile(sortedAsc: ArrayLike<number>, p: number): number {
  const n = sortedAsc.length;
  if (n === 0) return 0;
  const rank = Math.ceil((Math.min(100, Math.max(0, p)) / 100) * n);
  return sortedAsc[Math.min(n - 1, Math.max(0, rank - 1))]!;
}

/** Kare süreleri dizisinden özet. Boş dizide hepsi 0. */
export function summarizeFrames(frameMs: ArrayLike<number>): FrameSummary {
  const n = frameMs.length;
  if (n === 0) return { frames: 0, durationMs: 0, avgFps: 0, low1Fps: 0, maxMs: 0, over33: 0, over50: 0 };
  let sum = 0;
  let max = 0;
  let over33 = 0;
  let over50 = 0;
  for (let i = 0; i < n; i++) {
    const v = frameMs[i]!;
    sum += v;
    if (v > max) max = v;
    if (v > 33) over33++;
    if (v > 50) over50++;
  }
  const p99 = percentile(Float64Array.from(frameMs).sort(), 99);
  return {
    frames: n,
    durationMs: sum,
    avgFps: sum > 0 ? (n * 1000) / sum : 0,
    low1Fps: p99 > 0 ? 1000 / p99 : 0,
    maxMs: max,
    over33,
    over50,
  };
}

/**
 * Kare sürelerini art arda `windowMs` uzunluğunda pencerelere böler (pencere, süresi dolunca kapanır) ve her biri için özet verir.
 * Sondaki artık parça `MIN_TAIL_MS`'den kısaysa atılır (az örnekle yanıltıcı %1 değeri vermesin); tüm dizi tek bir kısa
 * parçadan oluşuyorsa yine de bir pencere döner.
 */
export function windowSummaries(frameMs: ArrayLike<number>, windowMs = WINDOW_MS): WindowSummary[] {
  const out: WindowSummary[] = [];
  let from = 0;
  let acc = 0;
  let start = 0;
  const n = frameMs.length;
  const take = (to: number): void => {
    const slice = Array.prototype.slice.call(frameMs, from, to) as number[];
    out.push({ startMs: start, ...summarizeFrames(slice) });
    start += acc;
    from = to;
    acc = 0;
  };
  for (let i = 0; i < n; i++) {
    acc += frameMs[i]!;
    if (acc >= windowMs) take(i + 1);
  }
  if (from < n && (acc >= MIN_TAIL_MS || out.length === 0)) take(n);
  return out;
}

/** Bir değer dizisinin ortalaması ve en büyüğü (boşsa 0). */
export function seriesStat(values: ArrayLike<number>): SeriesStat {
  const n = values.length;
  if (n === 0) return { avg: 0, max: 0 };
  let sum = 0;
  let max = -Infinity;
  for (let i = 0; i < n; i++) {
    const v = values[i]!;
    sum += v;
    if (v > max) max = v;
  }
  return { avg: sum / n, max };
}
