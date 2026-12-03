# Gökkubbe — Dikey Mobil & NSosyal WebView Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convert Gökkubbe into a portrait-only, mobile-first WebView game for NSosyal (Android `WebView` / iOS `WKWebView`) with calibrated vertical gameplay and camera, responsive portrait UI panels, WebView touch/lifecycle guards, GPU/VRAM optimizations, and a simplified `wreck_1.glb` (`≤ 2 MB`).

**Architecture:** Keep `packages/shared` deterministic and render-independent while recalibrating `FIELD` to a single portrait arena (`halfW = 11.5`, `xScale = 1.0`, `VISIBLE_WIDTH = 26`). In `apps/client`, keep horizontal world width constant across portrait aspect ratios (`9:16`–`9:20`), refactor CSS (`style.css`, `panels.css`, `menu.css`, `hud.css`, `screens.css`) to full-screen `100dvh` on mobile with a centered `9:16` desktop preview frame, add WebView lifecycle/touch protections (`controller.ts`, `input.ts`), and reduce WebView GPU/VRAM load (`renderer.ts`, `terrain.ts`, `tools/assets/*`, `manifest.json`).

**Tech Stack:** TypeScript, Babylon.js 9, React 19, Motion, Vite 8, Vitest 5, `@gltf-transform/cli`.

**Spec:** `docs/superpowers/specs/2026-12-03-mobile-portrait-webview-design.md`

## Global Constraints

- `apps/client/vite.config.ts` keeps `base: './'` (Android `WebViewAssetLoader` / iOS `WKURLSchemeHandler` / HTTPS compatibility).
- `packages/shared` remains 100% independent of Babylon.js and DOM (`npm test` stays deterministic).
- Ham/işlenmiş asset binaries remain gitignored; `apps/client/public/models/manifest.json` and `assets/dokular.json` are the source of truth.
- Existing visual identity (cyan/amber glass panels, cut corners, `Chakra Petch` / `Rajdhani` / `Share Tech Mono`) is preserved.
- `npm run kontrol`, `npm test`, `npm run typecheck`, and `npm run build` must pass.

## Review Focus

1. **Tall portrait screens (`390×844` / `9:19.5` and `360×800` / `9:20`) cropping left/right edges:** Horizontal world width must stay constant (`VISIBLE_WIDTH = 26`) regardless of portrait height so player wings and spawns never clip → pinned in Task 1 & Task 2.
2. **Sea enemies (`gunboat`, `corvette`) spawning outside `[-FIELD.halfW, coastX(z)]` after narrowing `halfW`:** Verify all sea enemies in `1-1.json` spawn within visible water left of `coastX(z)` → pinned in Task 1 Vitest assertions.
3. **WebView backgrounding (`pagehide` / `blur`) leaving stuck drag deltas or unpaused game:** Verify `pagehide` and `blur` during `playing` pause and call `input.reset()` → pinned in Task 4 Vitest test.
4. **Touch scrolling blocked on `.hg-list` / `.map-grid` because root sets `touch-action: none`:** Verify scrollable panel containers explicitly set `touch-action: pan-y` while `#stage` / `#view` keeps `touch-action: none` → pinned in Task 3.
5. **`wreck_1.glb` remaining > 2 MB or losing `manifest.json` custom fields (`light`, `aydinlat`, `simplifyError`) on `npm run varliklar`:** Verify `ekle.mjs` preserves `simplifyError` and produces `wreck_1.glb ≤ 2 MB` and `≤ 30,000` triangles → pinned in Task 6.

---

### Task 1: Recalibrate `FIELD` for Portrait Play & Verify Simulation (`packages/shared`)

**Files:**
- Modify: `packages/shared/src/sim/constants.ts:7-56`
- Test: `packages/shared/test/world.test.ts`

**Interfaces:**
- Consumes: `coastX(z)` from `packages/shared/src/sim/terrain.ts`, `data/maps/1-1.json`
- Produces: Portrait `FIELD` (`halfW: 11.5`, `minDz: -4`, `maxDz: 20`, `spawnDz: 44`, `despawnDz: -16`, `xScale: 1.0`, `speedMul: 1.35`), `VIEW_CENTER_DZ = 12`, `BULLET_RANGE = 42`

- [ ] **Step 1: Write the failing portrait-bounds tests in `packages/shared/test/world.test.ts`**

```ts
  it('dikey ekran alanı sınırları içinde kalır ve deniz düşmanları görünür suda doğar', () => {
    expect(FIELD.halfW).toBeLessThanOrEqual(13);
    const w = new World(mapById('1-1'), 'tb2', { god: true });
    for (let i = 0; i < 60 * 120 && !w.finished; i++) {
      w.step(idle);
      for (const e of w.enemies) {
        if (e.def.layer === 'sea') {
          expect(e.x).toBeGreaterThanOrEqual(-FIELD.halfW);
          expect(e.x + e.def.radius).toBeLessThanOrEqual(coastX(e.z) + 0.15);
        }
      }
    }
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test`
Expected: FAIL because `FIELD.halfW` is currently `27.3` (`21 * 1.3 > 13`).

- [ ] **Step 3: Update `FIELD`, `VIEW_ZOOM`, `VIEW_CENTER_DZ`, and `BULLET_RANGE` in `packages/shared/src/sim/constants.ts`**

Set portrait-calibrated constants:
- `VIEW_ZOOM = 1`
- `VIEW_CENTER_DZ = 12`
- `FIELD`: `{ halfW: 11.5, minDz: -4, maxDz: 20, spawnDz: 44, despawnDz: -16, xScale: 1.0, speedMul: 1.35 }`
- `BULLET_RANGE = 42`

- [ ] **Step 4: Run tests and typecheck to verify all pass**

Run: `npm test && npm run typecheck`
Expected: PASS (all existing + new portrait tests in `packages/shared/test/world.test.ts` pass, including autopilot `> 10000` score and tap movement).

- [ ] **Step 5: Commit**

```bash
git add packages/shared/src/sim/constants.ts packages/shared/test/world.test.ts
git commit -m "feat(shared): recalibrate FIELD for portrait mobile arena"
```

---

### Task 2: Portrait Camera Framing & `VISIBLE_WIDTH` Sync (`apps/client`)

**Files:**
- Modify: `apps/client/src/game/layout.ts:1-7`
- Modify: `apps/client/src/render/renderer.ts:252-275`

**Interfaces:**
- Consumes: `FIELD`, `VIEW_CENTER_DZ`, `VIEW_ZOOM` from `@gokkubbe/shared`
- Produces: `VISIBLE_WIDTH = 26` (`layout.ts`), horizontal-width-locked `desiredCamera()` (`Renderer`)

- [ ] **Step 1: Update `VISIBLE_WIDTH` in `apps/client/src/game/layout.ts`**

Set `export const VISIBLE_WIDTH = 26;` (covers `[-11.5, +11.5]` playable width plus wing/UI margin so `unitsPerPx = VISIBLE_WIDTH / stage.clientWidth` stays 1:1 with finger drag).

- [ ] **Step 2: Update `Renderer.desiredCamera()` in `apps/client/src/render/renderer.ts`**

In `game` mode, compute camera position and vertical FOV so the horizontal visible world width at `y = 0` matches `VISIBLE_WIDTH` (`26`) across all portrait aspect ratios (`aspect = renderWidth / Math.max(1, renderHeight)`):
- Place `cz = this.anchorZ + VIEW_CENTER_DZ` and camera `pos` at `(0, devFlags.camHeight, cz - devFlags.camBack)`.
- Compute `dist = Math.hypot(devFlags.camHeight, devFlags.camBack)` and `fov = Math.min(1.25, Math.max(0.45, 2 * Math.atan((26 / 2) / (dist * aspect))))` so tall phones (`9:19.5`) keep the full `[-13, +13]` width without cropping side spawns.
- Keep `menu` mode `fov: aspect < 1 ? 1.05 : 0.8`.

- [ ] **Step 3: Run typecheck and tests**

Run: `npm run typecheck && npm test`
Expected: PASS with 0 errors.

- [ ] **Step 4: Commit**

```bash
git add apps/client/src/game/layout.ts apps/client/src/render/renderer.ts
git commit -m "feat(client): lock portrait camera horizontal width to VISIBLE_WIDTH"
```

---

### Task 3: Mobile-First Portrait Viewport, Safe-Area & Vertical UI Panels (`apps/client/src/ui/*`)

**Files:**
- Modify: `apps/client/src/ui/style.css:28-67,133-176`
- Modify: `apps/client/src/ui/panels.css:1-214`
- Modify: `apps/client/src/ui/menu.css:1-165`
- Modify: `apps/client/src/ui/hud.css:1-161`
- Modify: `apps/client/src/ui/screens.css:68-190`

**Interfaces:**
- Consumes: `#stage` container query units (`cqw`/`cqh`)
- Produces: Full-screen `100dvh` portrait layout on narrow/mobile screens, centered `9:16` frame on desktop, WebView touch/overscroll/callout guards, vertical stacked `.hangar` and single-column `.map-grid` with `touch-action: pan-y`, `env(safe-area-inset-*)` padding, and `≥ 44px` touch targets.

- [ ] **Step 1: Update `apps/client/src/ui/style.css` root and `#stage` rules**

- On `html, body, #game, #stage`: add `overscroll-behavior: none;`, `-webkit-touch-callout: none;`, `-webkit-tap-highlight-color: transparent;`.
- On `#stage`: default desktop preview to `aspect-ratio: 9 / 16; height: min(100dvh, calc(100vw * 16 / 9)); width: auto; max-width: 100vw; max-height: 100dvh;`.
- Add `@media (max-aspect-ratio: 9/16)` so mobile portrait fills `width: 100vw; height: 100dvh; aspect-ratio: auto;` edge-to-edge.
- Ensure `.btn` has `min-height: 44px;` and `.btn.primary` has `min-height: 52px;`.

- [ ] **Step 2: Update `apps/client/src/ui/panels.css` for vertical Hangar and Map**

- `.screen-panel`: use `padding: max(14px, env(safe-area-inset-top)) max(14px, env(safe-area-inset-right)) max(16px, env(safe-area-inset-bottom)) max(14px, env(safe-area-inset-left));`.
- `.btn.sp-back`: `min-height: 44px; min-width: 44px;`.
- `.hangar`: change from 2-column grid to `display: flex; flex-direction: column; gap: 10px;` with `.hg-detail` first (`max-width: none; width: 100%;`) and `.hg-list` below (`flex: 1; min-height: 0; overflow-y: auto; touch-action: pan-y; -webkit-overflow-scrolling: touch;`).
- `.hg-item`: `min-height: 52px;`.
- `.map-grid`: change from `repeat(5, 1fr)` to `grid-template-columns: 1fr; touch-action: pan-y; -webkit-overflow-scrolling: touch;` and remove `.map-ch:first-child { grid-column: span 5; }`.
- `.map-nodes`: `display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px;` with `.map-node { min-width: 0; min-height: 52px; }`.

- [ ] **Step 3: Audit & update `menu.css`, `hud.css`, and `screens.css` for 360px portrait + safe-area**

- `.hud-top` / `.pause-btn`: ensure `.pause-btn` is `min-width: 44px; min-height: 44px;` and `right: max(12px, env(safe-area-inset-right))`.
- `.menu`: ensure left/right/top/bottom padding respects `env(safe-area-inset-*)`.
- `.result-card`: ensure `width: min(92%, 400px)` and `padding` fit cleanly inside `360×800` without vertical or horizontal overflow.

- [ ] **Step 4: Run build to verify CSS & client bundle**

Run: `npm run build`
Expected: PASS (`vite build` completes with 0 errors).

- [ ] **Step 5: Commit**

```bash
git add apps/client/src/ui/style.css apps/client/src/ui/panels.css apps/client/src/ui/menu.css apps/client/src/ui/hud.css apps/client/src/ui/screens.css
git commit -m "feat(ui): adapt stage, hangar, map, and HUD for portrait mobile WebView"
```

---

### Task 4: WebView Lifecycle Pause & Touch Reset Hardening (`apps/client`)

**Files:**
- Modify: `vitest.config.ts:1-7`
- Modify: `apps/client/src/game/controller.ts:31-45,150-170`
- Test: `apps/client/test/input.test.ts`

**Interfaces:**
- Consumes: `Input` (`apps/client/src/input/input.ts`)
- Produces: `vitest.config.ts` including `apps/**/test/**/*.test.ts`, `Controller` pausing + calling `this.input.reset()` on `visibilitychange`, `pagehide`, and `blur` during `playing`, and `Input` multi-touch isolation test.

- [ ] **Step 1: Update `vitest.config.ts` and write `apps/client/test/input.test.ts`**

Add `'apps/**/test/**/*.test.ts'` to `vitest.config.ts`. Create `apps/client/test/input.test.ts` with mock `EventTarget` element & `window`:
- Test 1: `Input` tracks only the first `pointerId` when a second finger touches down concurrently.
- Test 2: `Input.reset()` clears accumulated `dragX`/`dragZ` and releases `pointerId` so a new touch works after backgrounding.

- [ ] **Step 2: Run `npm test` to verify tests execute**

Run: `npm test`
Expected: PASS (both `packages/shared` and `apps/client/test/input.test.ts` run and pass).

- [ ] **Step 3: Harden WebView background pause in `apps/client/src/game/controller.ts`**

- In `setPaused(paused: boolean)`: always call `this.input.reset()` when pausing so no partial drag remains on resume.
- In `Controller` constructor: add `window.addEventListener('pagehide', ...)` and `window.addEventListener('blur', ...)` calling `this.setPaused(true)` whenever `this.phase === 'playing'`.

- [ ] **Step 4: Run `npm test` and `npm run typecheck`**

Run: `npm test && npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add vitest.config.ts apps/client/test/input.test.ts apps/client/src/game/controller.ts
git commit -m "feat(webview): pause and reset touch input on pagehide and blur"
```

---

### Task 5: WebView GPU & VRAM Optimization (`apps/client/src/render/*`)

**Files:**
- Modify: `apps/client/src/render/renderer.ts:90-195`
- Modify: `apps/client/src/render/terrain.ts:34-45`

**Interfaces:**
- Consumes: `Renderer`, `CoastTerrain`
- Produces: DPR cap `<= 2`, `ShadowGenerator(2048, sun)`, lighter `GlowLayer`/`DefaultRenderingPipeline`, narrowed portrait `BAKE_HW = 24` and `BAKE_PX = 28`.

- [ ] **Step 1: Apply DPR cap, 2048 shadow map, and mobile post-processing in `apps/client/src/render/renderer.ts`**

- Add `private applyDprCap(): void` setting `this.engine.setHardwareScalingLevel(1 / Math.min(window.devicePixelRatio || 1, 2))` and call it after `new Engine(...)` and inside the `resize` listener before `this.engine.resize()`.
- Change `new ShadowGenerator(4096, sun)` to `new ShadowGenerator(2048, sun)`.
- Set `GlowLayer` options to `{ mainTextureSamples: 1, blurKernelSize: 24 }`.
- Set `DefaultRenderingPipeline`: `p.samples = 2;`, `p.sharpenEnabled = false;`, `p.chromaticAberrationEnabled = false;`, `p.grainEnabled = false;` (keep ACES toneMapping, colorCurves, and bloom).

- [ ] **Step 2: Narrow portrait terrain bake bounds and resolution in `apps/client/src/render/terrain.ts`**

Set `BAKE_HW = 24;` and `BAKE_PX = 28;` (covers `[-24, +24]` horizontally with margin around `VISIBLE_WIDTH = 26` while cutting bake texture VRAM by ~68%).

- [ ] **Step 3: Run typecheck and build**

Run: `npm run typecheck && npm run build`
Expected: PASS with 0 errors.

- [ ] **Step 4: Commit**

```bash
git add apps/client/src/render/renderer.ts apps/client/src/render/terrain.ts
git commit -m "perf(render): cap DPR, halve shadow/bake VRAM, and lighten post-processing for mobile WebView"
```

---

### Task 6: Asset Pipeline `simplifyError` Support & `wreck_1.glb` Optimization (`tools/assets/*`, `manifest.json`)

**Files:**
- Modify: `tools/assets/ekle.mjs:40-46,85-100,115-130`
- Modify: `tools/assets/yeniden.mjs:35-55`
- Modify: `apps/client/public/models/manifest.json`

**Interfaces:**
- Consumes: `assets/raw/wreck_1.glb`
- Produces: `--hata=<float>` flag in `ekle.mjs`, `simplifyError` support in `yeniden.mjs` & `manifest.json`, and `apps/client/public/models/decor/wreck_1.glb` at `≤ 2 MB` and `≤ 30,000` triangles.

- [ ] **Step 1: Add `--hata=<float>` support to `tools/assets/ekle.mjs` and `simplifyError` forwarding to `tools/assets/yeniden.mjs`**

- In `ekle.mjs`: parse `--hata=...` from `process.argv.slice(2)` (filtering `--` flags before positional args `[name, inputFile, size, rot, y]`) and use it as `simplifyError` instead of hardcoded `'0.02'`/`'0.002'` when provided; preserve `simplifyError` in `manifest.json` via `{ ...list[i], ...entry }`.
- In `yeniden.mjs`: if `d.simplifyError !== undefined`, append `--hata=${d.simplifyError}` to `args` for `ekle.mjs`.

- [ ] **Step 2: Set `simplifyError` for `wreck_1` in `apps/client/public/models/manifest.json` and regenerate `wreck_1.glb`**

Add `"simplifyError": 0.12` (tune upward if needed until `≤ 2 MB` and `≤ 30,000` triangles) to `wreck_1` in `manifest.json`, then run:
`node tools/assets/ekle.mjs wreck_1 assets/raw/wreck_1.glb --hata=0.12`
Verify output file size `≤ 2.0 MB` and triangle count `≤ 30,000`.

- [ ] **Step 3: Run full verification suite**

Run: `npm run kontrol && npm test && npm run typecheck && npm run build`
Expected: PASS across all checks.

- [ ] **Step 4: Commit**

```bash
git add tools/assets/ekle.mjs tools/assets/yeniden.mjs apps/client/public/models/manifest.json
git commit -m "perf(assets): add per-model simplifyError and reduce wreck_1.glb under 2 MB"
```

---

## Self-Review Summary
- **Spec coverage:** Every requirement in `docs/superpowers/specs/2026-12-03-mobile-portrait-webview-design.md` (§5.1–§5.5) maps 1:1 to Tasks 1–6.
- **Step scan & type consistency:** `FIELD`, `VISIBLE_WIDTH`, `Input.reset()`, `applyDprCap()`, `BAKE_HW`/`BAKE_PX`, `--hata`/`simplifyError`, and `vitest.config.ts` match exact symbol names and file paths in the repo.
- **Review Focus coverage:** All 5 failure modes are explicitly pinned to Tasks 1–6.
