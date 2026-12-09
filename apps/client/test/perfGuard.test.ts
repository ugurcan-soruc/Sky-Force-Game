import { describe, expect, it } from 'vitest';
import { PERF_MAX_BODY, PERF_MAX_FILES, PERF_MAX_TOTAL, checkPerfQuota, checkPerfRequest } from '../src/perf/perfGuard';

const H = { host: 'localhost:5176', 'content-type': 'application/json' };

describe('checkPerfRequest', () => {
  it('Origin Host ile aynıysa kabul', () => {
    expect(checkPerfRequest({ headers: { ...H, origin: 'http://localhost:5176' } }).ok).toBe(true);
  });
  it('Origin yok ama Sec-Fetch-Site same-origin ise kabul', () => {
    expect(checkPerfRequest({ headers: { ...H, 'sec-fetch-site': 'same-origin' } }).ok).toBe(true);
  });
  it('Origin yok ve Sec-Fetch-Site yok/başka ise 403', () => {
    expect(checkPerfRequest({ headers: H })).toMatchObject({ ok: false, status: 403 });
    expect(checkPerfRequest({ headers: { ...H, 'sec-fetch-site': 'cross-site' } })).toMatchObject({ ok: false, status: 403 });
  });
  it('yabancı, "null" ya da bozuk Origin 403', () => {
    for (const origin of ['http://evil.example', 'null', 'http://localhost:9999', 'not a url', 'file:///x']) {
      expect(checkPerfRequest({ headers: { ...H, origin } })).toMatchObject({ ok: false, status: 403 });
    }
  });
  it('Origin eşleşse bile Sec-Fetch-Site gerekmez; ama yabancı Origin same-origin başlığıyla da geçmez', () => {
    expect(checkPerfRequest({ headers: { ...H, origin: 'http://evil.example', 'sec-fetch-site': 'same-origin' } })).toMatchObject({ ok: false, status: 403 });
  });
  it('Content-Type JSON değilse 415; charset eki serbest', () => {
    const base = { host: H.host, origin: 'http://localhost:5176' };
    expect(checkPerfRequest({ headers: { ...base, 'content-type': 'text/plain' } })).toMatchObject({ ok: false, status: 415 });
    expect(checkPerfRequest({ headers: base })).toMatchObject({ ok: false, status: 415 });
    expect(checkPerfRequest({ headers: { ...base, 'content-type': 'Application/JSON; charset=utf-8' } }).ok).toBe(true);
  });
  it('bildirilen gövde üst sınırı aşarsa 413', () => {
    const headers = { ...H, origin: 'http://localhost:5176' };
    expect(checkPerfRequest({ headers: { ...headers, 'content-length': String(PERF_MAX_BODY) } }).ok).toBe(true);
    expect(checkPerfRequest({ headers: { ...headers, 'content-length': String(PERF_MAX_BODY + 1) } })).toMatchObject({ ok: false, status: 413 });
  });
});

describe('checkPerfQuota', () => {
  it('kota altında kabul', () => {
    expect(checkPerfQuota([100, 200], 300).ok).toBe(true);
  });
  it('dosya sayısı dolunca 429', () => {
    expect(checkPerfQuota(new Array<number>(PERF_MAX_FILES).fill(1), 1)).toMatchObject({ ok: false, status: 429 });
  });
  it('toplam boyut aşılınca 413', () => {
    expect(checkPerfQuota([PERF_MAX_TOTAL - 10], 11)).toMatchObject({ ok: false, status: 413 });
    expect(checkPerfQuota([PERF_MAX_TOTAL - 10], 10).ok).toBe(true);
  });
});
