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

/** Eşiği aşan tek kare kaydı: hangi işin ne kadar sürdüğü (ms) ve olay sayıları. */
export interface SpikeRecord {
  /** oyunun başından bu yana (ms, tam sayı) */
  tMs: number;
  tickMs: number;
  simMs: number;
  syncMs: number;
  /** tick - logic (scene.render) */
  renderMs: number;
  sections: Record<string, number>;
  counts: Record<string, number>;
}

/** Takılma kaydı tutulan kare eşiği (tick, ms) ve tutulan en çok kayıt sayısı */
export const SPIKE_MS = 40;
export const SPIKE_KEEP = 25;

/**
 * `list`'e `rec` ekler ve `key` değeri en büyük `n` kaydı tutar (yerinde değiştirir, aynı diziyi döner).
 * Dolu listede `rec`, en küçükten kesin büyük değilse atılır.
 */
export function keepTopN<T>(list: T[], rec: T, n: number, key: (r: T) => number): T[] {
  if (n <= 0) return list;
  if (list.length < n) {
    list.push(rec);
    return list;
  }
  let minI = 0;
  for (let i = 1; i < list.length; i++) if (key(list[i]!) < key(list[minI]!)) minI = i;
  if (key(rec) > key(list[minI]!)) list[minI] = rec;
  return list;
}

// ---- açılış (boot) evresi ölçümü

/** açılış uzun görev kaydı üst sınırı; menü evresinde yavaş kare eşiği (ms) ve kayıt sınırı; ilk-N sn penceresi (ms) */
export const LONGTASK_KEEP = 60;
export const BOOT_SLOW_MS = 50;
export const BOOT_SLOW_KEEP = 30;
export const BOOT_WINDOW_MS = 5_000;

/** Menü evresinde eşiği aşan tek kare: tMs = sayfa açılışından, frameMs = kareler arası süre, tickMs = o karenin JS+çizim süresi. */
export interface BootSlowFrame {
  tMs: number;
  frameMs: number;
  tickMs: number;
  sections: Record<string, number>;
  counts: Record<string, number>;
}

export interface BootWindowStat {
  frames: number;
  avgMs: number;
  maxMs: number;
}

export interface BootWindowAcc {
  n: number;
  sum: number;
  max: number;
}

export function newBootWindowAcc(): BootWindowAcc {
  return { n: 0, sum: 0, max: 0 };
}

/** Pencere biriktiricisine bir kare süresi ekler (yerinde). Geçersiz (<=0, NaN) değerler yok sayılır. */
export function addBootWindowFrame(acc: BootWindowAcc, frameMs: number): void {
  if (!(frameMs > 0)) return;
  acc.n++;
  acc.sum += frameMs;
  if (frameMs > acc.max) acc.max = frameMs;
}

export function bootWindowStat(acc: BootWindowAcc): BootWindowStat {
  const r = (v: number): number => Math.round(v * 10) / 10;
  return { frames: acc.n, avgMs: acc.n > 0 ? r(acc.sum / acc.n) : 0, maxMs: r(acc.max) };
}

/**
 * Longtask girdilerini `[başlangıç, süre]` (0.1 yuvarlı) çiftlerine çevirir: en uzun `keep` kaydı tutar, başlangıca göre sıralar.
 */
export function compactLongTasks(entries: ArrayLike<{ startTime: number; duration: number }>, keep = LONGTASK_KEEP, beforeMs = Infinity): [number, number][] {
  const r = (v: number): number => Math.round(v * 10) / 10;
  const list: [number, number][] = [];
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i]!;
    if (!(e.startTime < beforeMs)) continue;
    keepTopN(list, [r(e.startTime), r(e.duration)] as [number, number], keep, (x) => x[1]);
  }
  return list.sort((a, b) => a[0] - b[0]);
}

/** Map'i düz nesneye çevirir: `minMs` altı atılır, değerler 0.1 yuvarlanır (sayaçlar için minMs = 0, yuvarlama zararsız). */
export function mapToRecord(m: ReadonlyMap<string, number>, minMs = 0): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [k, v] of m) if (v >= minMs) out[k] = Math.round(v * 10) / 10;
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

/** Shader kaydı: t = oyun ms (phase 'run') ya da sayfa açılışından ms (phase 'boot': görev çalışmıyorken). */
export interface ShaderRecord {
  t: number;
  phase: 'run' | 'boot';
  name: string;
  defines: string;
}

export const SHADER_LOG_KEEP = 150;
/** boot evresi kayıtlarının tavanı: oyun içi kayıtlara yer kalsın */
export const SHADER_BOOT_KEEP = 60;
/** varyant farkı (ör. ışık/gölge/örnekleme tanımı) listenin sonlarında: tam liste tutulur (rapor 256 KB sınırının altında kalır) */
const SHADER_DEFINES_MAX = 6000;

/** createEffect'in ilk argümanından shader adı: string ise kendisi, nesne ise ilk dolu vertex/fragment alanı. */
export function shaderName(base: unknown): string {
  if (typeof base === 'string') return base;
  if (base && typeof base === 'object') {
    const o = base as Record<string, unknown>;
    for (const k of ['vertexElement', 'vertex', 'fragmentElement', 'fragment']) {
      const v = o[k];
      if (typeof v === 'string' && v) return v;
    }
  }
  return '?';
}

/** `#define X [değer]` satırlarının adları, virgülle birleşik, en çok 6000 karakter. */
export function defineNames(defines: unknown): string {
  if (typeof defines !== 'string' || !defines) return '';
  const out: string[] = [];
  const re = /#define\s+(\w+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(defines))) out.push(m[1]!);
  return out.join(',').slice(0, SHADER_DEFINES_MAX);
}

/** Kaydı ekler (yerinde): toplam 150, boot en çok 60. Eklendiyse true. */
export function pushShaderRecord(log: ShaderRecord[], rec: ShaderRecord): boolean {
  if (log.length >= SHADER_LOG_KEEP) return false;
  if (rec.phase === 'boot' && log.filter((r) => r.phase === 'boot').length >= SHADER_BOOT_KEEP) return false;
  log.push(rec);
  return true;
}
