# Gökpençe — Yükleme Süresi, JS Tree-Shaking & Mobil Performans Optimizasyonu Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cut initial load payload from ~45.7 MB (36.6 MB GLBs/textures + 9.1 MB JS) down to ~8–10 MB total (~4–6 MB assets + ~2.5–3.5 MB JS), eliminate periodic ~6.6s chunk-bake stutters, and reduce per-frame mobile GPU cost so Gökpençe opens rapidly and runs smoothly on desktop and NSosyal mobile WebViews.

**Architecture:** Combine 6 orthogonal optimizations: (1) aggressive mobile-first decor GLB simplification + quantization (`ekle.mjs` + `npm run varliklar -- --hepsi`), (2) narrowed portrait terrain mesh generation + incremental startup baking (`terrain.ts`), (3) single-pass parallel decor loading without WebGL `readPixels` stalls + removing the artificial 700ms boot delay (`models.ts`, `main.tsx`), (4) deep `@babylonjs/core` sub-path tree-shaking + removing `@babylonjs/inspector` from production chunks & Vite `optimizeDeps` (`babylonSideEffects.ts`, `renderer.ts`, `models.ts`, `terrain.ts`, `fx.ts`, `water.ts`, `clouds.ts`, `textures.ts`, `vite.config.ts`), (5) removing `GlowLayer` pass and lightening the `water.ts` procedural GLSL shader, and (6) end-to-end bundle/asset/live-browser verification.

**Tech Stack:** TypeScript, Babylon.js 9 (tree-shaken ES modules), Vite 8, Vitest 5, `@gltf-transform/cli` + `meshoptimizer`.

## Global Constraints

- Zero external CDN decoders (`draco`/`meshopt` disabled; standard glTF 2.0 + `KHR_mesh_quantization` + `EXT_texture_webp` only).
- `apps/client/vite.config.ts` keeps `base: './'`.
- `packages/shared` remains 100% independent of Babylon.js and DOM (`npm test` deterministic).
- `npm run kontrol`, `npm test`, `npm run typecheck`, and `npm run build` must pass after changes.

## Review Focus

1. **Babylon.js tree-shaking missing side-effect registrations causing runtime errors** (`ShadowGenerator`, `DefaultRenderingPipeline`, `ThinInstance`, `ParticleSystem`, `LoadAssetContainerAsync` glTF/WebP loader): Every required side-effect module must be explicitly imported in `apps/client/src/render/babylonSideEffects.ts` and verified in a live browser check → pinned in Task 4 & Task 6.
2. **Production build accidentally bundling `@babylonjs/inspector` (~13 MB editor chunks):** `showInspector()` must be gated behind `if (!import.meta.env.DEV && import.meta.env.VITE_ALLOW_DEV !== '1') return;` and `@babylonjs/inspector` removed from `vite.config.ts` `optimizeDeps.include` → pinned in Task 4 (`dist/assets/babylon.*Editor*` must not exist after `npm run build`).
3. **Chunk-bake visual seams or missing terrain edges after narrowing `X_MIN`/`X_MAX` (`±70 → ±30`):** Verify `X_MIN = -30` / `X_MAX = 30` stays wider than `BAKE_HW = 24` and portrait camera frustum (`±13`..`±16`) → pinned in Task 2.
4. **Decor models appearing too dark or losing transform scale after removing double `bakeCurrentTransformIntoVertices()` & WebGL `readPixels`:** Verify single-pass bake produces identical bounding box & ground placement (`min.y === 0`, centered `x/z`) and preserves brightness calibration → pinned in Task 3.
5. **Over-simplified `tb2.glb` or live boats (`fishingBoat`, `pier`) looking broken:** Keep `tb2` at `15,000` tris / `1024px` WebP and only apply aggressive `256px` / `2,000–6,000` tri budgets to top-down baked decor (`mosque`, `house`, `bush`, `olive`, `cliff`, `tower`, `wreck`, `palm`, `rock`) → pinned in Task 1.

---

### Task 1: Aggressive Decor GLB Optimization (`36.6 MB → ≤ 8 MB`)

**Files:**
- Modify: `tools/assets/ekle.mjs:25-36,92-128`
- Regenerate: `apps/client/public/models/**/*.glb` via `npm run varliklar -- --hepsi`

**Interfaces:**
- Consumes: `assets/raw/*.glb`, `apps/client/public/models/manifest.json`
- Produces: Reduced GLB assets (`≤ 8 MB` total public models + textures; `mosque_2`, `bush_2`, `mosque_1` each `≤ 0.8 MB`)

- [ ] **Step 1: Update budgets and texture sizes in `tools/assets/ekle.mjs`**

- Set `BUDGET`: `{ swarm_drone: 8000, jet: 15000, gunboat: 20000, helicopter: 12000, corvette: 25000, tb2: 15000 }`.
- Set `DECOR_BUDGET`: `{ olive: 4000, cypress: 4000, palm: 3000, bush: 2500, rock: 2000, cliff: 4000, house: 5000, houseDome: 5000, mosque: 6000, tower: 4000, pier: 4000, fishingBoat: 4000, wreck: 4000 }`.
- Set `SMALL_DECOR = new Set(['bush', 'rock', 'palm', 'wreck'])`: use `256` px WebP for `SMALL_DECOR`, `512` px WebP for other decor, `1024` px WebP for player/enemy models.
- Inside `if (tris > budget * 1.2)`:
  - Run `flatten` + `join` + `weld` + `simplify` (with `--lock-border false` when `decorKind` or `flags.hata !== undefined`).
  - If `(decorKind || flags.hata !== undefined) && triangles(cur) > budget * 1.5`, run `sloppySimplify(cur, sloppyOut, budget, Number(simplifyError))`.
  - Run `quantize` for all `decorKind` (standard glTF 2.0 `KHR_mesh_quantization`, zero external decoders).

- [ ] **Step 2: Regenerate all models and measure total size**

Run: `npm run varliklar -- --hepsi` (remember `swarm_drone.glb` and `beach_sand_vletdha_2k_ue_mid.zip` are missing from Drive `-001.zip`, so check that all 18 present models + 2 textures succeed and total size of `apps/client/public/models` + `textures` is `≤ 8 MB`).

- [ ] **Step 3: Commit**

```bash
git add tools/assets/ekle.mjs apps/client/public/models/manifest.json
git commit -m "perf(assets): tighten mobile decor tri budgets and regenerate all GLBs"
```

---

### Task 2: Narrow Portrait Terrain Generation & Incremental Startup Baking (`terrain.ts`)

**Files:**
- Modify: `apps/client/src/render/terrain.ts:34-42,432-462`

**Interfaces:**
- Consumes: `BAKE_HW = 24`, `BAKE_PX = 28`
- Produces: Narrowed terrain mesh (`X_MIN = -30`, `X_MAX = 30`) and non-blocking incremental startup chunk baking (only chunks `0` and `1` bake synchronously on init)

- [ ] **Step 1: Narrow `X_MIN` / `X_MAX` and limit startup `burst` bake in `apps/client/src/render/terrain.ts`**

- Change `X_MIN = -30`, `X_MAX = 30` (still covers `BAKE_HW = 24` + side strips without wasting 57% of `fbm()` vertex generation on off-screen land/sea).
- In `update(anchorZ)`: during initial `burst` (`!this.initialized`), bake only the 2 immediately visible chunks (`i === 0 || i === 1`), leaving remaining queued chunks to bake 1 per frame after the menu renders.

- [ ] **Step 2: Run typecheck and tests**

Run: `npm run typecheck && npm test`
Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add apps/client/src/render/terrain.ts
git commit -m "perf(terrain): narrow portrait mesh width and bake non-visible chunks incrementally"
```

---

### Task 3: Parallel Decor Loading, Remove GPU `readPixels` Stall & 700ms Boot Delay (`models.ts`, `main.tsx`)

**Files:**
- Modify: `apps/client/src/render/models.ts:615-718`
- Modify: `apps/client/src/main.tsx:16-24`

**Interfaces:**
- Consumes: `loadDecorVariants(scene)`, `brightenDecorVariant(meshes, light)`
- Produces: Parallel variant loading across all decor kinds, single-pass `bakeCurrentTransformIntoVertices()`, non-stalling `textureLuminance()` via 16×16 2D canvas (no WebGL `readPixels`), and immediate `controller.start()` without `700ms` delay.

- [ ] **Step 1: Remove WebGL `readPixels` stall and double vertex bake in `apps/client/src/render/models.ts`**

- In `textureLuminance(tex)`: replace `await tex.readPixels(...)` with a fast offscreen 16×16 `CanvasRenderingContext2D` sample from `tex.getInternalTexture()?._workingCanvas` / `HTMLImageElement` if available, otherwise return `0.55` immediately (zero GPU→CPU pipeline stall).
- In `loadDecorVariants(scene)`:
  - Flatten the outer `kinds` + inner `sources` loop into a single `Promise.all` so all 17 decor GLBs download and parse concurrently.
  - Combine the initial root-transform bake and the center/scale normalization into a single transform pass before calling `bakeCurrentTransformIntoVertices()`.

- [ ] **Step 2: Remove artificial 700ms boot delay in `apps/client/src/main.tsx`**

Replace `setTimeout(() => controller.start(), 700);` with `controller.start();`.

- [ ] **Step 3: Run typecheck and tests**

Run: `npm run typecheck && npm test`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add apps/client/src/render/models.ts apps/client/src/main.tsx
git commit -m "perf(boot): parallelize decor loading, remove GPU readPixels stall and 700ms delay"
```

---

### Task 4: Deep `@babylonjs/core` Tree-Shaking & Production Inspector Stripping (`apps/client`)

**Files:**
- Create: `apps/client/src/render/babylonSideEffects.ts`
- Modify: `apps/client/src/render/renderer.ts`
- Modify: `apps/client/src/render/models.ts`
- Modify: `apps/client/src/render/terrain.ts`
- Modify: `apps/client/src/render/fx.ts`
- Modify: `apps/client/src/render/water.ts`
- Modify: `apps/client/src/render/clouds.ts`
- Modify: `apps/client/src/render/textures.ts`
- Modify: `apps/client/vite.config.ts`

**Interfaces:**
- Produces: Explicit Babylon.js 9 sub-path imports across all 7 render files, `babylonSideEffects.ts` registering required engine/scene side-effects, `GlowLayer` removed (bloom handles emissive glow), `showInspector()` dead-code eliminated in prod, and `@babylonjs/core` + `@babylonjs/inspector` removed from `vite.config.ts` `optimizeDeps.include`.

- [ ] **Step 1: Create `apps/client/src/render/babylonSideEffects.ts` and convert all `'@babylonjs/core'` barrel imports to sub-paths**

- Import required side-effect modules in `babylonSideEffects.ts`:
  - `@babylonjs/core/Engines/Extensions/engine.renderTarget`
  - `@babylonjs/core/Engines/Extensions/engine.alpha`
  - `@babylonjs/core/Engines/Extensions/engine.dynamicTexture`
  - `@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent`
  - `@babylonjs/core/PostProcesses/RenderPipeline/postProcessRenderPipelineManagerSceneComponent`
  - `@babylonjs/core/Meshes/thinInstanceMesh`
  - `@babylonjs/core/Particles/particleSystemComponent`
  - `@babylonjs/loaders/glTF/2.0`
- Import `./babylonSideEffects` once at the top of `renderer.ts`.
- Replace every `from '@babylonjs/core'` across `renderer.ts`, `models.ts`, `terrain.ts`, `fx.ts`, `water.ts`, `clouds.ts`, and `textures.ts` with exact `@babylonjs/core/...` sub-path imports.
- Remove `GlowLayer` from `renderer.ts` (saves 1 full-screen render pass/frame and drops `effectLayerSceneComponent` from bundle).
- Gate `showInspector()` in `renderer.ts`: `if (!import.meta.env.DEV && import.meta.env.VITE_ALLOW_DEV !== '1') return;`.
- Update `apps/client/vite.config.ts`: remove `'@babylonjs/core'` and `'@babylonjs/inspector'` from `optimizeDeps.include`.

- [ ] **Step 2: Run typecheck and production build, verify chunk sizes**

Run: `npm run typecheck && npm run build`
Expected:
- Zero `dist/assets/babylon.*Editor*.js` files in `apps/client/dist/assets/`.
- Main `dist/assets/index-*.js` is `≤ 3,500 kB` (`≤ 900 kB` gzip), down from `9,136 kB` (`2,123 kB` gzip).

- [ ] **Step 3: Commit**

```bash
git add apps/client/src/render/ apps/client/vite.config.ts
git commit -m "perf(bundle): tree-shake @babylonjs/core sub-paths, drop GlowLayer and prod inspector"
```

---

### Task 5: Lightweight Mobile Water Shader & Ocean Mesh (`water.ts`)

**Files:**
- Modify: `apps/client/src/render/water.ts:38-92`

**Interfaces:**
- Produces: 2-octave `waves(p)` GLSL shader reusing `h` for foam (cutting fragment noise evaluations from 11 → 6 per pixel) and `{ width: 80, height: 180 }` ocean plane.

- [ ] **Step 1: Optimize `gkWaterFragmentShader` and ocean mesh size in `apps/client/src/render/water.ts`**

- Reduce `waves(p)` from 3 `noise()` calls to 2 `noise()` calls.
- Reuse `h` in `shore` and `band` foam calculations instead of extra `noise()` calls.
- Change `MeshBuilder.CreateGround('water', { width: 80, height: 180, subdivisions: 1 }, scene)`.

- [ ] **Step 2: Run typecheck and build**

Run: `npm run typecheck && npm run build`
Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add apps/client/src/render/water.ts
git commit -m "perf(water): simplify mobile water shader noise taps and shrink ocean plane"
```

---

### Task 6: End-to-End Runtime Verification (Tests + Build + Live Browser Check)

**Files:**
- Verify only (no code edits unless fixing an issue found during live check)

- [ ] **Step 1: Run full verification suite**

Run: `npm run kontrol && npm test && npm run typecheck && npm run build`
Expected: All pass (23/23 tests, 0 type errors, clean Vite build).

- [ ] **Step 2: Restart Vite dev server and verify live rendering**

Restart `npm run dev -- --host`, open `http://localhost:5176/` via `browser` subagent (or verify zero console/runtime errors, TB2 + water + baked terrain + particles all render cleanly), and report exact before/after asset + JS bundle sizes.

---

## Self-Review Summary
- **Coverage:** Addresses all measured bottlenecks: 36.6 MB GLBs (Task 1), 6.6s chunk-bake stutters & wide terrain mesh (Tasks 1 & 2), sequential loading + GPU `readPixels` stall + 700ms delay (Task 3), 9.1 MB JS bundle + 13 MB inspector chunks (Task 4), and heavy mobile water shader + `GlowLayer` pass (Tasks 4 & 5).
- **Review Focus:** All 5 failure modes are explicitly pinned to Tasks 1–6.
