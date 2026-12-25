import { MAPS, allMedalsWon, createProfile, isMapUnlocked, isTierUnlocked, markCleared, missionId, type RunResult, type Tier } from '@gokpence/shared';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { devFlags } from '../src/dev/dev';
import { Controller } from '../src/game/controller';
import { ui } from '../src/game/uiStore';
import { store } from '../src/state';
import { Result } from '../src/ui/Screens';
import { WorldMap } from '../src/ui/WorldMap';

// modüller yüklenirken sayfa adresi okunur
vi.hoisted(() => {
  Object.assign(globalThis, { location: { search: '', hostname: 'localhost' }, window: globalThis, addEventListener: () => {} });
});
// sunucu çiziminde de güncel ui durumu okunsun
vi.mock('react', async (orig) => ({ ...(await orig<typeof import('react')>()), useSyncExternalStore: (_: unknown, get: () => unknown) => get() }));

/** kurucusuz controller: yalnız profil ve kilit yöntemleri (sahne, ses ve girdi yok) */
const c = Object.create(Controller.prototype) as Controller;
const all = (id: string) => MAPS.find((m) => m.id === id)!.missions.map(missionId);

beforeEach(() => {
  devFlags.unlockAll = false;
  store.profile = createProfile('t', 0);
  for (const id of ['1-1', '1-2', '1-3']) markCleared(store.profile, id);
  for (const id of ['1-1', '1-2']) store.profile.medals.normal[id] = all(id);
  ui.set({ tier: 'normal', runTier: 'normal', result: null });
});

/** görevin sonucunu kaydeder (sonuç ekranının profil adımı) */
function finish(mapId: string, tier: Tier, cleared: boolean, score = 500): void {
  const o = Object.create(c) as Record<string, unknown>;
  Object.assign(o, {
    runTier: tier,
    world: { result: { mapId, score, cleared, medals: [], kills: 0, oz: 0, breakdown: [], subtotal: score, stageMultiplier: 1 } },
    r: { clearEnemies: () => {}, setCameraMode: () => {} },
    floaters: { clear: () => {} },
    toastQueue: [],
    setPhase: () => {},
    resetFeedback: () => {},
    interludeOnce: () => null,
    reportStory: () => [],
    playStory: () => {},
  });
  (o as unknown as { showResult: () => void }).showResult();
}

describe('Zor/Kâbus ilerlemesi', () => {
  it('menü: kaybedilen harita atlanmaz, bitirilen (madalyasız bile) atlanır', () => {
    expect(c.menuMap('hard')).toBe('1-1');
    finish('1-1', 'hard', false);
    expect(store.profile.bestScore.hard['1-1']).toBe(500);
    expect(c.menuMap('hard')).toBe('1-1');
    finish('1-1', 'hard', true);
    expect(allMedalsWon(store.profile, '1-1', 'hard')).toBe(false);
    expect(c.menuMap('hard')).toBe('1-2');
    // hepsi bitince madalyası eksik ilk haritaya döner
    finish('1-2', 'hard', true);
    expect(c.menuMap('hard')).toBe('1-1');
  });

  it('dünya haritası: ✓ ve kilit seçili kademeye göre', () => {
    finish('1-1', 'hard', true);
    const cls = (html: string, id: string) => html.match(new RegExp(`wm-pt (\\w+)[^"]*"[^>]*aria-label="${id} `))![1];
    const hard = renderToStaticMarkup(createElement(WorldMap, { c, tier: 'hard', canFly: true }));
    expect(cls(hard, '1-1')).toBe('done');
    expect(cls(hard, '1-2')).toBe('open');
    expect(cls(hard, '1-3')).toBe('locked');
    const normal = renderToStaticMarkup(createElement(WorldMap, { c, tier: 'normal', canFly: true }));
    expect(['1-1', '1-3', '1-4', '1-5'].map((id) => cls(normal, id))).toEqual(['done', 'done', 'open', 'locked']);
  });

  it('sonuç ekranı: kademe adı ve sıradaki haritanın başlayacağı kademe yazar', () => {
    const order = MAPS.map((m) => m.id);
    expect(isMapUnlocked(store.profile, '1-3', order) && !isTierUnlocked(store.profile, '1-3', 'hard', order)).toBe(true);
    const html = (mapId: string, tier: Tier) => {
      ui.set({ tier, runTier: tier, result: { mapId, score: 1, cleared: true, medals: [], breakdown: [], killPct: 1, bestMultiplier: 1, noDamage: false } as unknown as RunResult });
      return renderToStaticMarkup(createElement(Result, { c }));
    };
    expect(html('1-1', 'hard')).toContain('1-1 · ZOR');
    expect(html('1-1', 'hard')).toContain('1-2 · ZOR');
    expect(html('1-2', 'hard')).toContain('1-3 · NORMAL');
    expect(html('1-2', 'normal')).toContain('<small>1-3</small>');
  });
});
