# Gökpençe — TB2 Sıralı Roketler, Hangar Yükseltmeleri ve Oyun İçi Drop Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement alternating left/right under-wing rocket firing for TB2, permanent `Öz` Hangar upgrades (`fireRate`, `salvo`, `munition`), and deterministic in-game drops (`weapon`, `overdrive`, `heal`) with 3D capsule visuals and HUD/Hangar UI.

**Architecture:** Keep all upgrade math, salvo patterns, homing/splash munition behavior, and drop spawning/collection deterministic inside `packages/shared`. Render 3D pickup capsules and `splash` shockwaves in `apps/client/src/render` using `@babylonjs/core/...` sub-path imports, and wire Hangar upgrade purchases and HUD overdrive/pickup feedback in `apps/client/src/game` & `ui`.

**Tech Stack:** TypeScript, Vitest 5, Babylon.js 9 (tree-shaken sub-paths), React 19, Motion.

**Spec:** `docs/superpowers/specs/2026-12-03-tb2-rocket-upgrades-and-drops-design.md`

## Global Constraints

- `packages/shared` remains 100% free of Babylon.js and DOM APIs (`npm test` deterministic).
- Preserve all mobile portrait WebView constraints (`>= 44px` touch targets, `safe-area-inset`).
- Keep `@babylonjs/core/...` sub-path imports only (never barrel `'@babylonjs/core'`), maintaining `<= 900 kB` gzip main JS.
- Existing `10.000+` autopilot score test and all existing tests must remain green.
- `npm run kontrol`, `npm test`, `npm run typecheck`, and `npm run build` must pass after completion.

## Review Focus

1. **Purchasing an upgrade at max level or with insufficient `Öz`:** `buyUpgrade` must return `false`, leave `oz` and `upgrades` unchanged → pinned in Task 1.
2. **Lv 0 TB2 firing both wings at once instead of alternating L → R:** `firePlayer` must alternate left (`-1.05`) and right (`+1.05`) rockets per shot at `0.36s` base interval → pinned in Task 2.
3. **Homing (`mam_l`) rockets locking onto enemies behind the player or `mam_t` splash double-damaging dead enemies:** `mam_l` must only target alive enemies ahead (`e.z > b.z`), and `mam_t` must skip the primary hit enemy and already-dead enemies → pinned in Task 2.
4. **Collecting a `weapon` drop at max salvo (`Sv 3`) or `heal` drop at full HP:** `weapon` at `Sv 3` must grant `+15%` fire rate boost instead of out-of-range salvo, and `heal` must clamp to `maxHp` → pinned in Task 3.
5. **Overdrive timer or pickup capsules leaking across mission restart / outro:** `World` state resets per mission and `Renderer.clearEnemies()`/`resetWorld()` disposes/hides all pickup meshes cleanly → pinned in Task 4 & 5.

---

### Task 1: Upgrade Catalog, Profile Helpers & Effective Stats (`packages/shared`)

**Files:**
- Create: `packages/shared/src/upgrades.ts`
- Modify: `packages/shared/src/index.ts`
- Test: `packages/shared/test/world.test.ts`

**Interfaces:**
- Produces types: `UpgradeKey = 'fireRate' | 'salvo' | 'munition'`, `MunitionKind = 'mam_c' | 'mam_l' | 'mam_t'`, `UpgradeDef`, `EffectiveCombatStats`.
- Produces functions: `UPGRADES`, `upgradeLevel(profile, aircraftId, key)`, `upgradeCost(key, level)`, `buyUpgrade(profile, aircraftId, key)`, `effectiveCombatStats(base, upgrades)`.

- [ ] **Step 1: Write failing tests in `packages/shared/test/world.test.ts`**

Test:
1. `buyUpgrade` deducts `oz`, increments `profile.upgrades.tb2.fireRate`, and rejects when `oz` is insufficient or level is already `maxLevel`.
2. `effectiveCombatStats` computes `fireInterval` reduction (`0.85 ** fireRate`), `salvo`, and `munition` (`mam_c` / `mam_l` / `mam_t`).

- [ ] **Step 2: Run `npm test` to verify RED**
- [ ] **Step 3: Implement `packages/shared/src/upgrades.ts` and export from `packages/shared/src/index.ts`**
- [ ] **Step 4: Run `npm test && npm run typecheck` to verify GREEN**
- [ ] **Step 5: Commit**

---

### Task 2: TB2 Alternating Cadence, Salvo Tiers & Munition Behaviors (`packages/shared`)

**Files:**
- Modify: `data/aircraft.json:7` (`fireInterval: 0.36`, `bulletDamage: 2.2`)
- Modify: `packages/shared/src/sim/constants.ts` (`ROCKET_SPLASH_R = 3.2`, `ROCKET_HOMING_TURN = 3.4`)
- Modify: `packages/shared/src/sim/world.ts`
- Test: `packages/shared/test/world.test.ts`

**Interfaces:**
- Extends `WorldOptions` with `upgrades?: Partial<Record<UpgradeKey, number>>`.
- Extends `Bullet` with `kind?: MunitionKind`.
- Extends `WorldEvent` with `{ type: 'splash'; x: number; y: number; z: number; r: number }`.
- Updates `firePlayer()` for alternating L/R at `salvo === 0`, twin at `1`, triple at `2`, quad at `3`; updates `moveBullets()` for `mam_l` forward homing; updates `collide()` for `mam_t` `50%` AoE splash damage.

- [ ] **Step 1: Write failing tests in `packages/shared/test/world.test.ts`** (alternating L→R at Sv 0, quad salvo at Sv 3, `mam_l` homing, `mam_t` splash AoE).
- [ ] **Step 2: Run `npm test` to verify RED**
- [ ] **Step 3: Implement in `data/aircraft.json`, `constants.ts`, and `world.ts`**
- [ ] **Step 4: Run `npm test && npm run typecheck` (confirm autopilot 10k+ test also passes)**
- [ ] **Step 5: Commit**

---

### Task 3: Deterministic In-Game Drops & Collection (`packages/shared`)

**Files:**
- Modify: `packages/shared/src/sim/world.ts`
- Test: `packages/shared/test/world.test.ts`

**Interfaces:**
- Produces types: `PickupKind = 'weapon' | 'overdrive' | 'heal'`, `Pickup = { uid: number; kind: PickupKind; x: number; y: number; z: number; vy?: number }`.
- Exposes `World.pickups: Pickup[]`, `PlayerState.tempSalvo: number`, `PlayerState.overdriveTimer: number`, `PlayerState.tempRateBoost: number`.
- Extends `WorldEvent` with `{ type: 'pickup'; kind: PickupKind; x: number; y: number; z: number }`.

- [ ] **Step 1: Write failing tests in `packages/shared/test/world.test.ts`** (`weapon` drop increments `tempSalvo` or `tempRateBoost` at max, `overdrive` sets `overdriveTimer = 10` & enables homing, `heal` restores `+30` HP clamped to `maxHp`).
- [ ] **Step 2: Run `npm test` to verify RED**
- [ ] **Step 3: Implement drop spawning in `kill()`, drift + magnetic pull + collection in `stepPickups(dt)`**
- [ ] **Step 4: Run `npm test && npm run typecheck` to verify GREEN**
- [ ] **Step 5: Commit**

---

### Task 4: 3D Pickup Capsules & Splash Shockwave FX (`apps/client/src/render`)

**Files:**
- Modify: `apps/client/src/render/fx.ts`
- Modify: `apps/client/src/render/renderer.ts`

**Interfaces:**
- Consumes `World.pickups` and `splash` / `pickup` `WorldEvent`s.
- Renders glowing, bobbing, rotating 3D pickup capsules (orange `weapon`, cyan `overdrive`, green `heal`) and cyan/amber `splash` rings, cleanly released on `clearEnemies()` / `resetWorld()`.

- [ ] **Step 1: Implement `PickupViews` sync and `splash`/`pickup` FX in `fx.ts` and `renderer.ts`**
- [ ] **Step 2: Run `npm run typecheck && npm run build` (confirm `<= 900 kB` gzip and 0 editor chunks)**
- [ ] **Step 3: Commit**

---

### Task 5: Hangar Upgrade Panel, Controller Wiring & HUD Feedback (`apps/client`)

**Files:**
- Modify: `apps/client/src/game/uiStore.ts`
- Modify: `apps/client/src/game/controller.ts`
- Modify: `apps/client/src/ui/Panels.tsx`
- Modify: `apps/client/src/ui/panels.css`
- Modify: `apps/client/src/ui/Hud.tsx`
- Modify: `apps/client/src/ui/hud.css`

**Interfaces:**
- Adds `Controller.buyUpgrade(aircraftId: string, key: UpgradeKey): boolean`.
- Passes `upgrades: store.profile.upgrades[id]` into `new World(map, id, { ..., upgrades })`.
- Extends `HudState` with `overdriveFrac: number` and `salvoLevel: number`.
- Renders 3 upgrade rows in Hangar (`Atış Hızı`, `Roket Sayısı`, `Mühimmat Tipi`), overdrive timer bar in HUD, and floating pickup labels (`SİLAH +1`, `GÜDÜMLÜ`, `+30 GÖVDE`).

- [ ] **Step 1: Implement Hangar upgrade UI, controller wiring, and HUD overdrive/pickup feedback**
- [ ] **Step 2: Run `npm run kontrol && npm test && npm run typecheck && npm run build`**
- [ ] **Step 3: Commit**
