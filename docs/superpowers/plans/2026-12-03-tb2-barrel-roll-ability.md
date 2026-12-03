# Gökpençe — Bayraktar TB2 Fıçı Tonosu (Barrel Roll) Özel Yetenek Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add Bayraktar TB2's active special ability **Fıçı Tonosu (Barrel Roll)** — a 0.65s 360° evasive roll with full invulnerability, close-range enemy bullet deflection (`r ≤ 3.5`), 6.0s cooldown, 3D roll animation & shockwave/spark FX, and one-handed mobile controls (bottom-right HUD button + double-tap + Space/Shift on keyboard).

**Architecture:** Implement deterministic ability state, cooldown, invulnerability, and bullet deflection inside `packages/shared` (`constants.ts`, `world.ts`, `data/aircraft.json`) with TDD unit tests. Expose HUD cooldown state via `uiStore.ts` / `controller.ts`, add double-tap + `Space`/`Shift` + manual HUD trigger in `input.ts` / `Hud.tsx`, and render the 360° barrel roll + air-ring/deflect FX in `renderer.ts` / `fx.ts`.

**Tech Stack:** TypeScript, Babylon.js 9 (tree-shaken sub-paths), React 19, Motion, Vitest 5.

## Global Constraints

- `packages/shared` stays 100% independent of Babylon.js and DOM (`npm test` deterministic).
- Preserve all mobile portrait WebView constraints (`≥ 44px` touch targets, `safe-area-inset`, `touch-action: none` on HUD).
- Keep `@babylonjs/core` sub-path imports only (no barrel imports).
- `npm run kontrol`, `npm test`, `npm run typecheck`, and `npm run build` must pass after changes.

## Review Focus

1. **Triggering barrel roll on non-TB2 aircraft (`tb3`, `akinci`, `kizilelma`) or while on cooldown:** `World.step()` must ignore `input.ability` when `abilityId !== 'fici_tonosu'`, `abilityCd > 0`, `rollTimer > 0`, or `!player.alive` → pinned in Task 1 Vitest tests.
2. **Enemy collision or enemy bullet dealing damage during `rollTimer > 0`:** Both bullet hit and enemy body collision checks in `World` must treat `player.rollTimer > 0` as invulnerable AND clear enemy bullets within `BARREL_ROLL_DEFLECT_R` (`3.5`) emitting `deflect` events → pinned in Task 1 Vitest tests.
3. **HUD ability button hijacking pointer drag or normal dodging firing double-tap:** HUD button must be excluded from `stage` pointer capture (`button` / `.interactive`), and double-tap must reject drags (`travel > 14px`) → pinned in Task 2 Vitest tests.
4. **3D roll animation snapping abruptly or fighting `bank` rotation:** `Renderer` must smoothly interpolate `rotation.z` across `2 * Math.PI * rollDir` over `BARREL_ROLL_DURATION` and blend back to normal `bank` when `rollTimer === 0` → pinned in Task 3.
5. **HUD button clipping on `360px` screens or missing cooldown feedback:** Right-bottom `.ability-btn` (`56×56 px`, `safe-area-inset-bottom/right`) must clearly show ready vs. cooldown state without overlapping `.hull` → pinned in Task 4.

---

### Task 1: TB2 Barrel Roll Data & Deterministic Simulation (`packages/shared`)

**Files:**
- Modify: `data/aircraft.json:2-10`
- Modify: `packages/shared/src/sim/constants.ts:50-55`
- Modify: `packages/shared/src/sim/world.ts`
- Test: `packages/shared/test/world.test.ts`

**Interfaces:**
- Produces constants: `BARREL_ROLL_DURATION = 0.65`, `BARREL_ROLL_COOLDOWN = 6`, `BARREL_ROLL_DEFLECT_R = 3.5`.
- Extends `InputFrame` with `ability?: boolean`.
- Extends `PlayerState` with `rollTimer: number`, `rollDir: -1 | 1`, `abilityCd: number`, `abilityMaxCd: number`.
- Extends `WorldEvent` with `{ type: 'barrelRoll'; x: number; y: number; z: number; dir: -1 | 1 }` and `{ type: 'deflect'; x: number; y: number; z: number }`.

- [ ] **Step 1: Write failing Vitest tests in `packages/shared/test/world.test.ts`**

Add a `describe('özel yetenek: TB2 fıçı tonosu', ...)` block testing:
1. TB2 activates barrel roll on `{ ...idle, ability: true }` (`rollTimer` becomes `> 0`, `abilityCd` becomes `BARREL_ROLL_COOLDOWN`, `barrelRoll` event emitted) and ignores `ability: true` while `abilityCd > 0`.
2. During `rollTimer > 0`, an enemy bullet placed at `(player.x + 1, player.z + 1)` is deflected (`deflect` event emitted, bullet removed, `player.hp === player.maxHp`).
3. Non-TB2 aircraft (`tb3`) ignores `ability: true` (`rollTimer === 0`, `abilityCd === 0`).

- [ ] **Step 2: Run `npm test` to verify RED**

Run: `npm test`
Expected: FAIL (barrel roll properties/behavior do not exist yet).

- [ ] **Step 3: Implement in `data/aircraft.json`, `constants.ts`, and `world.ts`**

- `data/aircraft.json`: update `tb2.ability` to `{ "id": "fici_tonosu", "name": "Fıçı Tonosu", "desc": "360° kaçınma: kısa süre dokunulmazlık ve yakın mermileri savuşturma" }`.
- `constants.ts`: export `BARREL_ROLL_DURATION = 0.65`, `BARREL_ROLL_COOLDOWN = 6`, `BARREL_ROLL_DEFLECT_R = 3.5`.
- `world.ts`:
  - Store `readonly abilityId: string` from `aircraftById(aircraftId).ability.id` and initialize `rollTimer: 0`, `rollDir: 1`, `abilityCd: 0`, `abilityMaxCd: this.abilityId === 'fici_tonosu' ? BARREL_ROLL_COOLDOWN : 0` on `this.player`.
  - In `step(input)`: decrement `rollTimer` and `abilityCd`; when `input.ability && this.abilityId === 'fici_tonosu' && p.alive && p.abilityCd <= 0 && p.rollTimer <= 0`, set `p.rollTimer = BARREL_ROLL_DURATION`, `p.abilityCd = BARREL_ROLL_COOLDOWN`, `p.rollDir = p.vx < -0.5 ? 1 : -1`, emit `{ type: 'barrelRoll', x: p.x, y: p.y, z: p.z, dir: p.rollDir }`.
  - During `p.rollTimer > 0`: deflect (remove + emit `deflect`) any `enemyBullets` within `BARREL_ROLL_DEFLECT_R` of `(p.x, p.z)`, and treat `p.rollTimer > 0` as invulnerable in `hitPlayer()` and enemy body collision.

- [ ] **Step 4: Run `npm test && npm run typecheck`**

Run: `npm test && npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add data/aircraft.json packages/shared/src/sim/constants.ts packages/shared/src/sim/world.ts packages/shared/test/world.test.ts
git commit -m "feat(shared): implement TB2 fıçı tonosu (barrel roll) ability simulation"
```

---

### Task 2: Double-Tap, Keyboard (`Space`/`Shift`), and Manual Trigger in `Input` (`apps/client`)

**Files:**
- Modify: `apps/client/src/input/input.ts`
- Test: `apps/client/test/input.test.ts`

**Interfaces:**
- Consumes: `InputFrame.ability` from `@gokpence/shared`
- Produces: `Input.triggerAbility(): void`, `frame()` returning `ability: boolean` (consumed on read), `Space`/`ShiftLeft`/`ShiftRight` key trigger, and drag-safe double-tap (`≤ 260ms`, `< 14px` travel).

- [ ] **Step 1: Write failing tests in `apps/client/test/input.test.ts`**

Test:
1. `input.triggerAbility()` sets `ability: true` on next `frame()` and resets to `false` on the following `frame()`.
2. Pressing `Space` sets `ability: true` on next `frame()`.
3. Two quick taps (`pointerdown` + `pointerup` within 260ms, `< 14px` movement) trigger `ability: true`, whereas a drag (`> 20px` move) followed by a tap does NOT trigger `ability: true`.

- [ ] **Step 2: Run `npm test` to verify RED**

Run: `npm test`
Expected: FAIL (`triggerAbility` does not exist yet).

- [ ] **Step 3: Implement in `apps/client/src/input/input.ts`**

- Track `private abilityQueued = false`, `private tapStart = { x: 0, y: 0, t: 0 }`, `private lastTapAt = 0`.
- Add `triggerAbility(): void { if (this.enabled) this.abilityQueued = true; }`.
- On `keydown` (`Space`, `ShiftLeft`, `ShiftRight` with `!e.repeat`): call `this.triggerAbility()`.
- On `pointerdown`: record `tapStart = { x: e.clientX, y: e.clientY, t: performance.now() }`.
- On `pointerup`: if `Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y) < 14 && performance.now() - tapStart.t < 240`, check if `now - lastTapAt <= 260` -> `this.triggerAbility(); this.lastTapAt = 0;` else `this.lastTapAt = now`.
- In `frame()`: include `ability: this.abilityQueued`, then `this.abilityQueued = false`.
- In `reset()`: also clear `this.abilityQueued = false; this.lastTapAt = 0;`.

- [ ] **Step 4: Run `npm test && npm run typecheck`**

Run: `npm test && npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/client/src/input/input.ts apps/client/test/input.test.ts
git commit -m "feat(input): add double-tap, Space/Shift, and manual ability trigger"
```

---

### Task 3: 360° 3D Barrel Roll Animation & Air-Ring / Deflect FX (`apps/client/src/render/*`)

**Files:**
- Modify: `apps/client/src/render/renderer.ts`
- Modify: `apps/client/src/render/fx.ts` (if needed, or reuse `this.fx.ring` / `this.fx.burst`)

**Interfaces:**
- Consumes: `PlayerState.rollTimer`, `PlayerState.rollDir`, `BARREL_ROLL_DURATION`, `barrelRoll` and `deflect` `WorldEvent`s
- Produces: Smooth 360° eased `rotation.z` roll + subtle `y` arc (`+0.8 * Math.sin(Math.PI * progress)`) in `Renderer.frame()`, cyan shockwave ring on `barrelRoll`, and cyan burst sparks on `deflect`.

- [ ] **Step 1: Sync roll state and animate 360° barrel roll in `renderer.ts`**

- Add `private rollTimer = 0;` and `private rollDir: -1 | 1 = 1;` to `Renderer`.
- In `sync(w, dt)`: copy `this.rollTimer = w.player.rollTimer; this.rollDir = w.player.rollDir;`.
- In `frame(dt)`: when `this.rollTimer > 0`, compute `const progress = 1 - Math.max(0, Math.min(1, this.rollTimer / BARREL_ROLL_DURATION))`, `const rollAngle = ease(progress) * Math.PI * 2 * this.rollDir`, add `+0.8 * Math.sin(Math.PI * progress)` to `r.position.y`, and set `r.rotation.z = rollAngle + bank * (1 - Math.sin(Math.PI * progress))`.
- In `handleEvents(events)`:
  - On `barrelRoll`: trigger `this.fx.ring(ev.x, ev.y, ev.z, 3.2)` (or shockwave ring) + slight camera nudge.
  - On `deflect`: trigger `this.fx.burst(ev.x, ev.y, ev.z, 8, '#5ff2ff')` (or `this.fx.hit(ev.x, ev.y, ev.z)`).

- [ ] **Step 2: Run `npm run typecheck && npm run build`**

Run: `npm run typecheck && npm run build`
Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add apps/client/src/render/renderer.ts apps/client/src/render/fx.ts
git commit -m "feat(render): animate 360-degree TB2 barrel roll and deflect FX"
```

---

### Task 4: Portrait HUD Ability Button, Cooldown UI & Controller Wiring (`apps/client`)

**Files:**
- Modify: `apps/client/src/game/uiStore.ts`
- Modify: `apps/client/src/game/controller.ts`
- Modify: `apps/client/src/ui/Hud.tsx`
- Modify: `apps/client/src/ui/hud.css`

**Interfaces:**
- Extends `HudState` with `abilityName: string | null`, `abilityReady: boolean`, `abilityCdFrac: number`, `abilityActive: boolean`.
- Adds `Controller.triggerAbility(): void`.

- [ ] **Step 1: Update `uiStore.ts` and `controller.ts`**

- Add `abilityName`, `abilityReady`, `abilityCdFrac`, `abilityActive` to `HudState` (default `null, false, 0, false`).
- In `Controller`:
  - Add `triggerAbility(): void { if (this.phase === 'playing' && !ui.get().paused) this.input.triggerAbility(); }`.
  - In `startMission()` and `stepWorld()` HUD sync: populate `abilityName` (`ac.ability.id === 'fici_tonosu' ? ac.ability.name : null`), `abilityReady: w.player.abilityCd <= 0 && w.player.rollTimer <= 0`, `abilityCdFrac: w.player.abilityMaxCd > 0 ? Math.max(0, Math.min(1, w.player.abilityCd / w.player.abilityMaxCd)) : 0`, `abilityActive: w.player.rollTimer > 0`.

- [ ] **Step 2: Add `.ability-btn` to `Hud.tsx` and `hud.css`**

- In `hud.css`: update `.hud-bottom` to `justify-content: space-between; align-items: flex-end; gap: 12px;` and style `.ability-btn` (`min-width: 56px; min-height: 56px; padding: 8px 14px;` with ready cyan glow, active pulse, and cooldown fill bar/overlay).
- In `Hud.tsx`: render `.ability-btn.interactive` inside `.hud-bottom` when `hud.abilityName` is present, calling `c.triggerAbility()` on `onClick` (and `onPointerDown` stopPropagation).

- [ ] **Step 3: Run full verification suite**

Run: `npm run kontrol && npm test && npm run typecheck && npm run build`
Expected: PASS (all tests green, 0 type errors, clean Vite build).

- [ ] **Step 4: Commit**

```bash
git add apps/client/src/game/uiStore.ts apps/client/src/game/controller.ts apps/client/src/ui/Hud.tsx apps/client/src/ui/hud.css
git commit -m "feat(hud): add portrait barrel roll ability button and cooldown indicator"
```
