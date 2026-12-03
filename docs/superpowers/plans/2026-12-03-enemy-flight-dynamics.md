# Gökpençe — Düşman Uçuş Dinamiği ve Görsel Hareket Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eliminate the "hanging in air" feel of incoming enemy aircraft by giving `jet` and `swarm_drone` ground-forward airspeeds (`> SCROLL_SPEED`), curved swoop maneuvers, dynamic 3D bank/pitch/altitude motion, and jet afterburner flames.

**Architecture:** Update enemy airspeeds in `data/enemies.json` and add curved swoop steering in `packages/shared/src/sim/world.ts` with deterministic Vitest coverage. Add a jet afterburner cone in `apps/client/src/render/models.ts` and dynamic flight attitude (`bank`, `pitch`, vertical airflow bob, afterburner pulse) in `apps/client/src/render/renderer.ts`.

**Tech Stack:** TypeScript, Vitest 5, Babylon.js 9 (sub-path imports only).

**Spec:** `docs/superpowers/specs/2026-12-03-enemy-flight-dynamics-design.md`

## Global Constraints

- `packages/shared` remains free of Babylon.js and DOM APIs (`npm test` deterministic).
- Existing `helicopter` hover duration test (`hoverSteps > 60 * 4`) and `10.000+` autopilot score test must remain green.
- Keep `@babylonjs/core/...` sub-path imports only (`<= 900 kB` gzip main JS, 0 editor chunks).

## Review Focus

1. **Jet or swarm drone still sliding backwards relative to ground (`vz > 0`):** `jet.speed` (`10.5`) and `swarm_drone.speed` (`7.5`) must exceed `SCROLL_SPEED` (`6.0`) so downward-flying aircraft have `vz < 0` → pinned in Task 1.
2. **Jet curved swoop breaking unit normalization (`hx^2 + hz^2 !== 1`) or flying off-screen before entering:** `hx`/`hz` must stay normalized (`Math.hypot === 1`) and `hz < -0.25` → pinned in Task 1.
3. **Pooled `jet` models leaking `afterburner` scale or tilt across `acquire`/`release`:** `syncEnemies()` sets absolute rotation & afterburner scale each frame, and `afterburner` resets cleanly → verified in Task 3.

---

### Task 1: Ground-Forward Enemy Airspeeds & Jet Swoop (`packages/shared`)

**Files:**
- Modify: `data/enemies.json:2-3`
- Modify: `packages/shared/src/sim/world.ts:479-484`
- Test: `packages/shared/test/world.test.ts`

- [ ] **Step 1: Write failing tests in `packages/shared/test/world.test.ts`**
  - Verify `jet` and `swarm_drone` move forward relative to the ground (`e.vz < 0`) during downward approach, and `jet` curves smoothly (`hx` changes over time while `Math.hypot(hx, hz) ≈ 1`).
- [ ] **Step 2: Run `npm test` to verify RED**
- [ ] **Step 3: Implement in `data/enemies.json` and `world.ts`**
  - `data/enemies.json`: `swarm_drone.speed = 7.5`, `jet.speed = 10.5`.
  - `world.ts` (`case 'pass'`): apply gentle curved swoop turn (`turn = Math.sin(e.t * 2.2 + e.phase) * 0.45 * dt`) keeping `(hx, hz)` unit-length and `hz <= -0.3`.
- [ ] **Step 4: Run `npm test && npm run typecheck` (confirm autopilot 10k+ & helicopter hover tests pass)**
- [ ] **Step 5: Commit**

---

### Task 2: Jet Afterburner Flame Cone (`apps/client/src/render/models.ts`)

**Files:**
- Modify: `apps/client/src/render/models.ts` (`EnemyModel`, `buildEnemy` for `'jet'`)

- [ ] **Step 1: Add `afterburner?: AbstractMesh` to `EnemyModel` and attach a bright orange-cyan emissive cone at the rear of `jet` (`z = -1.55`)**
- [ ] **Step 2: Run `npm run typecheck`**
- [ ] **Step 3: Commit**

---

### Task 3: Dynamic 3D Bank, Pitch, Altitude Motion & Afterburner Pulse (`apps/client/src/render/renderer.ts`)

**Files:**
- Modify: `apps/client/src/render/renderer.ts:400-420`

- [ ] **Step 1: Update `syncEnemies()`**
  - Combine lateral velocity (`e.vx`) and yaw turn delta for smooth, visible `bank` on jets, drones, and strafing helicopters.
  - Drive `pitch` from forward speed (`behavior === 'hover'` tilts forward when moving, levels when hovering; `pass`/`swarm` pitch into dive).
  - Add subtle vertical airflow bob (`Math.sin(this.time * 3.5 + e.phase) * 0.18`) for `air` enemies.
  - Pulse `v.model.afterburner.scaling.z` (`0.85 + Math.sin(this.time * 28 + e.phase) * 0.25`) when present.
- [ ] **Step 2: Run `npm run kontrol && npm test && npm run typecheck && npm run build`**
- [ ] **Step 3: Commit**
