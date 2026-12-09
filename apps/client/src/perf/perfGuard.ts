/**
 * `/__perf` toplayıcısının kabul kuralları (saf fonksiyonlar; vite.config.ts kullanır, test/perfGuard.test.ts sınar).
 * Amaç: başka bir sitenin (CSRF) ya da siteler arası "simple request"in yerel sunucuya dosya yazdırmasını engellemek.
 */

/** Tek rapor gövdesi üst sınırı (bayt) */
export const PERF_MAX_BODY = 256 * 1024;
/** `.cache/perf` içindeki en çok dosya */
export const PERF_MAX_FILES = 200;
/** `.cache/perf` toplam boyut üst sınırı (bayt) */
export const PERF_MAX_TOTAL = 32 * 1024 * 1024;

export interface PerfReqInfo {
  method?: string;
  /** küçük harfli başlık adları (Node'un IncomingHttpHeaders biçimi) */
  headers: Record<string, string | string[] | undefined>;
}

export type PerfVerdict = { ok: true } | { ok: false; status: 403 | 413 | 415 | 429; error: string };

function one(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? '';
}

/** Origin başlığının "host[:port]" kısmı; çözümlenemezse null (ör. "null" kökeni) */
function originHost(origin: string): string | null {
  try {
    const u = new URL(origin);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.host.toLowerCase() : null;
  } catch {
    return null;
  }
}

/**
 * Köken + içerik türü + bildirilen boyut denetimi.
 * - Origin varsa Host ile aynı olmalı; yoksa `Sec-Fetch-Site: same-origin` şart. Aksi halde 403.
 * - Content-Type `application/json` olmalı (charset eki serbest), değilse 415.
 * - Content-Length bildirilmişse üst sınırı aşmamalı, aşarsa 413 (akış sırasında da ayrıca sayılır).
 */
export function checkPerfRequest(req: PerfReqInfo): PerfVerdict {
  const origin = one(req.headers.origin);
  const host = one(req.headers.host).toLowerCase();
  if (origin) {
    const oh = originHost(origin);
    if (!oh || !host || oh !== host) return { ok: false, status: 403, error: 'köken reddedildi' };
  } else if (one(req.headers['sec-fetch-site']).toLowerCase() !== 'same-origin') {
    return { ok: false, status: 403, error: 'köken doğrulanamadı' };
  }
  const type = one(req.headers['content-type']).split(';')[0]!.trim().toLowerCase();
  if (type !== 'application/json') return { ok: false, status: 415, error: 'Content-Type application/json olmalı' };
  const len = one(req.headers['content-length']);
  if (len && Number(len) > PERF_MAX_BODY) return { ok: false, status: 413, error: 'gövde çok büyük' };
  return { ok: true };
}

/**
 * Klasör kotası: yeni dosya eklenebilir mi? Eski dosyalar silinmez; kota dolunca istek reddedilir.
 * @param sizes mevcut dosyaların boyutları (bayt)
 * @param incoming yazılacak gövdenin boyutu
 */
export function checkPerfQuota(sizes: readonly number[], incoming: number): PerfVerdict {
  if (sizes.length >= PERF_MAX_FILES) return { ok: false, status: 429, error: 'rapor klasörü dolu (dosya sayısı)' };
  const total = sizes.reduce((a, b) => a + b, 0);
  if (total + incoming > PERF_MAX_TOTAL) return { ok: false, status: 413, error: 'rapor klasörü dolu (boyut)' };
  return { ok: true };
}
