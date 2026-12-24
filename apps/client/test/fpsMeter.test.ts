import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Controller } from '../src/game/controller';
import { fpsMeter } from '../src/game/fpsMeter';

// sunucu çiziminde depo aboneliği yok: anlık değer yeter
vi.mock('react', async (orig) => ({ ...(await orig<typeof import('react')>()), useSyncExternalStore: (_s: unknown, get: () => unknown) => get() }));

/** sayfa yeniden açılmış gibi: depo tercihi localStorage'dan baştan okur */
async function hudHtml(): Promise<string> {
  vi.resetModules();
  const { Hud } = await import('../src/ui/Hud');
  return renderToStaticMarkup(createElement(Hud, { c: {} as Controller }));
}

describe('FPS göstergesi', () => {
  const store = new Map<string, string>();
  beforeEach(() => {
    store.clear();
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) });
  });
  afterEach(() => {
    fpsMeter.attach(null);
    vi.unstubAllGlobals();
  });

  it('varsayılan kapalı; seçim saklanır ve HUD\'a yansır', async () => {
    const { saveFpsShown } = await import('../src/game/fpsMeter');
    expect(await hudHtml()).not.toContain('fps-live');
    saveFpsShown(true);
    expect(await hudHtml()).toContain('fps-live');
    saveFpsShown(false);
    expect(await hudHtml()).not.toContain('fps-live');
  });

  it('çizilen kareyi sayar, saniyede en çok 2 kez yazar', () => {
    const writes: string[] = [];
    const text = { set data(v: string) { writes.push(v); } };
    fpsMeter.attach({ firstChild: text } as unknown as HTMLElement);
    for (let i = 0; i <= 120; i++) fpsMeter.frame((i * 1000) / 40);
    expect(writes.length).toBeLessThanOrEqual(6);
    expect(new Set(writes)).toEqual(new Set(['40 FPS']));
  });

  it('uzun donma sayıya yansır', () => {
    const text = { data: '' };
    fpsMeter.attach({ firstChild: text } as unknown as HTMLElement);
    fpsMeter.frame(0);
    fpsMeter.frame(1000);
    expect(text.data).toBe('1 FPS');
  });
});
