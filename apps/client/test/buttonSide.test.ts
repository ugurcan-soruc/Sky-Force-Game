import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Controller } from '../src/game/controller';

// sunucu çiziminde depo aboneliği yok: anlık değer yeter
vi.mock('react', async (orig) => ({ ...(await orig<typeof import('react')>()), useSyncExternalStore: (_s: unknown, get: () => unknown) => get() }));

/** sayfa yeniden açılmış gibi: depo tercihi localStorage'dan baştan okur */
async function hudHtml(): Promise<string> {
  vi.resetModules();
  const { Hud } = await import('../src/ui/Hud');
  return renderToStaticMarkup(createElement(Hud, { c: {} as Controller }));
}

describe('düğmelerin tarafı', () => {
  const store = new Map<string, string>();
  beforeEach(() => {
    store.clear();
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('varsayılan sağ; seçim saklanır ve HUD sınıfına yansır', async () => {
    const { saveButtonsLeft } = await import('../src/game/buttonSide');
    expect(await hudHtml()).not.toContain('buttons-left');
    saveButtonsLeft(true);
    expect(store.get('gokpence.buttons')).toBe('left');
    expect(await hudHtml()).toContain('buttons-left');
    saveButtonsLeft(false);
    expect(await hudHtml()).not.toContain('buttons-left');
  });
});
