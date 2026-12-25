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
/** açıkken kancalar burada tutulur: DOM olmadan bileşen yeni özelliklerle yeniden çizilebilir */
const hooks = vi.hoisted(() => ({ on: false, i: 0, slots: [] as unknown[], effects: [] as (() => void)[] }));
// sunucu çiziminde de güncel ui durumu okunsun
vi.mock('react', async (orig) => {
  const real = await orig<typeof import('react')>();
  const slot = <T,>(init: () => T): T => (hooks.slots[hooks.i++] ??= init()) as T;
  const changed = (s: { deps?: unknown[] }, deps: unknown[]) => !s.deps || deps.some((d, k) => d !== s.deps![k]);
  return {
    ...real,
    useSyncExternalStore: (_: unknown, get: () => unknown) => get(),
    useRef: (v: unknown) => (hooks.on ? slot(() => ({ current: v })) : real.useRef(v)),
    useState: (v: unknown) => {
      if (!hooks.on) return real.useState(v);
      const s = slot(() => ({ v }));
      return [s.v, (n: unknown) => (s.v = n)];
    },
    useMemo: (f: () => unknown, deps: unknown[]) => {
      if (!hooks.on) return real.useMemo(f, deps);
      const s = slot<{ deps?: unknown[]; v?: unknown }>(() => ({}));
      if (changed(s, deps)) Object.assign(s, { deps, v: f() });
      return s.v;
    },
    useLayoutEffect: (f: () => void, deps: unknown[]) => {
      if (!hooks.on) return real.useLayoutEffect(f, deps);
      const s = slot<{ deps?: unknown[] }>(() => ({}));
      if (changed(s, deps)) hooks.effects.push(f);
      s.deps = deps;
    },
  };
});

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

  it('dünya haritası: kademe değişince uçak ve kaydırma o kademenin sıradaki görevine gider', () => {
    finish('1-1', 'hard', true);
    Object.assign(hooks, { on: true, slots: [], effects: [] });
    try {
      const draw = (tier: Tier) => {
        hooks.i = 0;
        const el = WorldMap({ c, tier, canFly: true });
        // etkiler DOM bağlanınca çalışır: kaydırma kutusu ve svg yerine ölçüleri bilinen nesneler
        for (const s of hooks.slots as { current?: unknown }[]) if (s.current === null) s.current = { clientWidth: 400, clientHeight: 100, scrollTop: 0 };
        for (const f of hooks.effects.splice(0)) f();
        return el;
      };
      const show = (tier: Tier) => {
        draw(tier);
        const el = draw(tier);
        const scroll = Math.max(...(hooks.slots as { current?: { scrollTop?: number } }[]).map((s) => s.current?.scrollTop ?? 0));
        hooks.on = false;
        const id = renderToStaticMarkup(el).match(/HEDEF (\S+)/)![1];
        hooks.on = true;
        return { id, scroll };
      };
      const normal = show('normal');
      const hard = show('hard');
      expect([normal.id, hard.id, show('nightmare').id]).toEqual(['1-4', '1-2', '1-1']);
      // harita aşağıdan yukarı: 1-2, 1-4'ten iki görev (62'şer birim) aşağıda
      expect(hard.scroll - normal.scroll).toBeCloseTo(124);
      expect(show('normal')).toEqual(normal);
    } finally {
      hooks.on = false;
    }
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
