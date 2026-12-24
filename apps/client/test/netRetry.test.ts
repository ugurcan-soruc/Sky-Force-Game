import { afterEach, describe, expect, it, vi } from 'vitest';
import { FileToolsOptions } from '@babylonjs/core/Misc/fileTools';
import { RETRY_MS, installNetRetry, retryDelay, withRetry } from '../src/render/netRetry';

describe('ağ hatasında yeniden deneme', () => {
  afterEach(() => void vi.useRealTimers());

  it('model/doku: yanıt gelmediyse artan aralıkla en çok 3 kez, 404 ve 500 hiç', () => {
    expect([0, 1, 2, 3].map((i) => retryDelay('a.glb', { status: 0 }, i))).toEqual([500, 1500, 4000, -1]);
    expect(retryDelay('a.glb', { status: 404 }, 0)).toBe(-1);
    expect(retryDelay('a.glb', { status: 500 }, 0)).toBe(-1);
  });

  it('Babylon yükleyicisine bağlanır', () => {
    installNetRetry();
    expect(FileToolsOptions.DefaultRetryStrategy).toBe(retryDelay);
  });

  it('manifest: ilk istek düşerse ikincisi alınır', async () => {
    vi.useFakeTimers();
    const run = vi.fn<() => Promise<string>>().mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValue('tamam');
    const p = withRetry(run);
    await vi.advanceTimersByTimeAsync(RETRY_MS[0]!);
    await expect(p).resolves.toBe('tamam');
    expect(run).toHaveBeenCalledTimes(2);
  });

  it('hep düşerse 3 yeniden denemeden sonra hata; ağ dışı hata yeniden denenmez', async () => {
    vi.useFakeTimers();
    const net = vi.fn(() => Promise.reject(new TypeError('Failed to fetch')));
    const p = expect(withRetry(net)).rejects.toThrow('Failed to fetch');
    await vi.runAllTimersAsync();
    await p;
    expect(net).toHaveBeenCalledTimes(4);
    const bozuk = vi.fn(() => Promise.reject(new SyntaxError('json')));
    await expect(withRetry(bozuk)).rejects.toThrow('json');
    expect(bozuk).toHaveBeenCalledTimes(1);
  });
});
