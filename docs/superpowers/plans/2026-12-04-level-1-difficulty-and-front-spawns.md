# Level 1 Difficulty & Front Spawns Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cut Level 1 (`1-1`) enemy count from 103 to 64 (~38% reduction) and make all enemies (including `pass` jets) enter from the front instead of the sides.

**Architecture:** Adjust `spawnGroup` in `world.ts` for `pass` enemies so they spawn within `[-F.halfW * 0.85, F.halfW * 0.85]` at `z0 + i * JET_GAP` while keeping `moveEnemies` curved dive untouched, and update `data/maps/1-1.json` to 22 waves / 64 enemies.

**Tech Stack:** TypeScript, Vitest, JSON map data

**Spec:** `docs/superpowers/specs/2026-12-04-level-1-difficulty-and-front-spawns-design.md`

## Global Constraints

- All enemies must enter from the front (`|x| <= field.halfW`, `z >= scroll + field.spawnDz - 2` on first step).
- `1-1` total enemy count must be balanced for an opening level (50–70 enemies) while keeping autopilot score > 10,000.

## Review Focus

- First-step `e.z - w.scroll` margin when `moveEnemies(dt)` advances `pass` jets immediately after spawning.
- `1-1` autopilot score (> 10,000) and idle sine-wave score (> 5,000) tests remaining green.

---

### Task 1: Make `pass` (`jet`) enemies enter from the front

**Files:**
- Modify: `packages/shared/src/sim/world.ts:410-420`
- Test: `packages/shared/test/world.test.ts:190-200`

- [x] **Step 1: Write the failing test**

Replace `'jetler ekranın yanlarından girer ve çapraz uçar'` in `packages/shared/test/world.test.ts` with `'tüm düşmanlar (jetler dahil) yanlardan değil karşıdan girer'` asserting `Math.abs(e.x) <= w.field.halfW`, `e.z >= w.scroll + w.field.spawnDz - 2`, and `e.hz < -0.5` for jets.

- [x] **Step 2: Run test to verify it fails**

Run: `npx vitest run packages/shared/test/world.test.ts`
Expected: FAIL because jets currently spawn at `±(halfW + 8)` and `spawnDz * 0.7`.

- [x] **Step 3: Update `spawnGroup` for `def.behavior === 'pass'` in `packages/shared/src/sim/world.ts`**

Spawn `pass` enemies from `x = clamp(spreadX, -F.halfW * 0.85, F.halfW * 0.85)` and `z = z0 + i * JET_GAP`, keeping target aiming and `moveEnemies` intact.

- [x] **Step 4: Run test to verify it passes**

Run: `npx vitest run packages/shared/test/world.test.ts`
Expected: PASS

---

### Task 2: Reduce Level 1 (`data/maps/1-1.json`) enemy spawn count

**Files:**
- Modify: `data/maps/1-1.json`
- Test: `packages/shared/test/world.test.ts`

- [x] **Step 1: Write the failing test**

Add `'1-1 haritası ilk bölüm için dengeli düşman sayısına sahip'` in `describe('veri', ...)` asserting total `1-1` spawn count is between 50 and 70 inclusive.

- [x] **Step 2: Run test to verify it fails**

Run: `npx vitest run packages/shared/test/world.test.ts`
Expected: FAIL (current count is 103).

- [x] **Step 3: Update `data/maps/1-1.json` spawns to 22 waves / 64 enemies**

- [x] **Step 4: Run full test suite and typecheck**

Run: `npm test; npm run typecheck`
Expected: PASS (all tests and typecheck clean).


## Sonradan (2026-12-05)

- Karşıdan doğma uygulandı ve hâlâ geçerli (`packages/shared/src/sim/world.ts` → `spawnGroup`, `'pass'` dalı). Jetler dahil tüm düşmanlar ekranın üstünden girer.
- 1-1 haritası PR #2 birleştirmesinde PR sürümüyle değiştirildi; bu belgedeki 1-1 sayıları artık geçerli değil.
- Güncel 1-1: uzunluk 660, 38 grup, 115 düşman.
  - Hava/deniz: 74 sürü dronu, 10 jet, 6 hücumbot, 4 helikopter, 1 korvet.
  - Kara: 6 depo, 5 tank, 4 sığınak, 3 uçaksavar, 2 radar.
- 50–70 düşman aralığı testi artık yok.
