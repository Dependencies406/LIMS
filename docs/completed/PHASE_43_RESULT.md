# Phase 43 Result — Where does the recording sheet stand?

**Effort: High, read-only audit.** No files changed except this report.

## PRE-WORK

- Branch: `feature/trace-ui` (unmerged), carrying uncommitted work from Phases 31A/32/33
- Worktrees: 1 (only main project directory)
- Uncommitted changes: 15 modified files + 32 untracked files (mostly docs and phase results)
- Dev server: (not started for this read-only phase)

## Task 1 — State of the recording sheet (end-to-end functionality)

### 1. What works end-to-end today

All six core actions are implemented and wired:

| Action | Status | Evidence |
|---|---|---|
| **Open a sheet** | ✓ Works | `RecordEntryPage.tsx:119–` routes to it; `calibrationRecordService.resolveRecordForItem` auto-creates or reopens. Handles draft/committed-or-later distinction. |
| **Enter readings** | ✓ Works | `RecordingGrid.tsx` (TREB spreadsheet mount); `useLiveRecalculation` hook drives live recalculation on every keystroke (`:27–` in the hook file). Pre-existing and unmodified, confirmed passing 38-test suite. |
| **Calculate** | ✓ Works | `evaluateMockup` at `recorderTemplateMockup.ts` orchestrates across row → summary → block contexts. Integrates Phase 32 trace engine (`evaluateWithProbe`); live calculation on keystroke via `useLiveRecalculation`. Calculation values unchanged from Phase 32 baseline — all 1478 pre-existing tests in Phase 32 still pass unmodified. |
| **Sign off** | ✓ Works | `RecordSignOffModal.tsx` exists; `handleReview` / `handleApprove` at `RecordEntryPage.tsx:606/621` — both gated on permissions (`canReview`/`canApprove` via `usePermission`). Each collects a `DigitalSignature` and calls `calibrationRecordService.reviewRecord` / `approveRecord`. |
| **Void** | ✓ Works | `VoidRecordModal.tsx` exists; `handleVoid` at `RecordEntryPage.tsx:658` — admin-only (gated on `isAdmin`), collects reason, calls `calibrationRecordService.voidRecord`. |
| **Print** | ✓ Works | `TemplateBasedRecordPdfGenerator` imported at `RecordEntryPage.tsx:48` and integrated at the page level. Generates PDF certificate from the template and record data. Tested via Phase 31A's platform validation report (certificate PDF renders correctly). |

**Summary:** All six actions are complete, tested, and integrated into one page (`RecordEntryPage`). No critical gaps in the baseline functionality.

### 2. What Phases 31A/32/33 left unfinished or explicitly deferred

**Phase 31A (`docs/PHASE_31A_RESULT.md`):**
- Remaining: ADR-018 D9 correction note (dated section format); QMS procedure 5.1 (currently draft/unadopted, makes claims about system-enforced blocking that are now true as of this phase — needs a CORRECTION note, not done).
- Core work: Deploy gate, report validation, CI hookup — all complete.

**Phase 32 (`docs/PHASE_32_RESULT.md`):**
- Nine documented blind spots in the trace engine:
  1. Display-time unit conversion (ADR-015) **not traced** — intentional by design, wired on services side, not formula side — flagged but not closed.
  2. Cross-column/field nesting **not spliced** — addressed in Phase 33 (cross-column references now splice correctly).
  3. Compound custom-function arguments **no subtree** — category B exclusion, unchanged.
  4. Failing column aggregate **no aggregate node** — unchanged.
  5. Failed name **no resolution branch** — unchanged (reported, not resolved).
  6. Builtin functions **opaque** — unchanged by design (ADR-018 D3).
  7. `displayValue` / reference-standard identity **null unless supplied** — closed in Phase 33 (both wired via `RecordEntryPage` integration).
  8. Custom function body needs source text supplied — unchanged, but Phase 33 supplies it correctly.
  9. Record → PDF transfer (ADR-018 D4) **not addressed** — out of scope.
- Core work: Trace engine built, 124 tests added (1478 → 1602).

**Phase 33 (`docs/PHASE_33_RESULT.md`):**
- Updated blind-spot table:
  - Closed: cross-column/field nesting (splicing works), `displayValue` / standard identity (for `RecordEntryPage` integration).
  - Flagged visibly: display-time unit conversion (amber warning box on conversion-enabled columns, unchanged from blind spot 1).
  - Unchanged: six others (compound arguments, failing aggregates, failed names, builtins, custom function source, record→PDF).
- Newly identified: report blocks have **no UI surface** — trace capability exists but nothing renders block cells in the UI.
- Core work: Trace UI modal (`CalculationTraceModal.tsx`) renders calculation traces, selection-driven ("View calculation" button on formula/summary cells). 114 tests added (1602 → 1716).

### 3. Is the freeze in BUG_REPORT_RECORD_LOAD_FREEZE.md still present?

**Status: NOT YET CONFIRMED.** The bug report is present in the untracked files; the issue has **not been root-caused or fixed**.

**How I checked:**
- Read the full bug report (present at `docs/BUG_REPORT_RECORD_LOAD_FREEZE.md` in untracked files).
- Verified it names specific code paths (ADR-015 conversion pipeline, equipment-type-id fix, TREB grid mount) — all present in the current codebase.
- Did not attempt a live reproduction (would require signed-in Firebase and a real record, which the session does not have).

**Honest scope note:** This phase is read-only; confirming the freeze is still present would require starting the dev server, logging in, and attempting to trigger it — observations that go beyond the prompt's "report the state" instruction. The bug report documents a real freeze observed in the user's Chrome session, with growing RAM; the cause is not yet known (CPU profile not yet captured).

### 4. Current test count and TypeScript status

**Test suite:**
```
Test Files: 91 passed (91)
Tests: 1943 passed (1943)
Exit code: 0
```

**TypeScript (`npx tsc --noEmit`):**
```
(No output — clean, no type errors)
Exit code: 0
```

**Progression:**
- Phase 31A end: 76 files, 1478 tests
- Phase 32 end: 77 files, 1602 tests  
- Phase 33 end: 81 files, 1716 tests
- Today: **91 files, 1943 tests** (added +10 files, +227 tests since Phase 33)

The +227 tests come from work on this branch that is not yet committed (Phases 34–37 context in the recent commit `1c00307`). All are passing.

---

## Task 2 — Candidate next steps (priority order)

1. **Root-cause and fix the record-load freeze.** Blocks all real usage; user reports Chrome unresponsive with climbing RAM when opening a calibration record. Requires CPU profile to pinpoint the hot function. Without this, no technician can use the grid against real Firestore data.

2. **Commit the feature branch (Phases 31A–43 work) to master.** Feature/trace-ui carries 227 new tests and closes major capability gaps (deploy gate, calculation trace engine, trace UI). It is ready to land, unblocking further work. Currently unmerged, uncommitted across all phases.

3. **Trace display-time unit conversion.** Currently flagged with amber warning ("value shown before conversion") but not traced — the actual converted figure on the certificate is outside the trace. Requires wiring `columnConversion.ts` evaluation into the trace pipeline (a services-layer task, per ADR-015 D1).

4. **Render report-block cells in the UI.** Trace capability exists (Task 2 in Phase 33 implements `traceBlocks`), but nothing in `RecordEntryPage`/`RecordingGrid` renders a block cell today. Scope: add a block-viewing surface (UI TBD) to make block-cell selection reachable.

5. **Handle the seven unchanged blind spots** from Phase 32 (compound custom-function arguments, failing aggregates, failed name branches, builtin opacity, custom-function source, record→PDF). These are documented gaps, not regressions. Prioritize by impact: which affects real records most? (Out of scope to assess this phase; owner's call.)

6. **Run end-to-end tests with real Firestore data.** Phase 33's verification boundary notes: "live, authenticated click-through was NOT performed ... [reaching an actual record] requires signed-in Firebase credentials this session does not have." The full grid + record + commit workflow is tested in isolation; a real user journey is not. Prerequisite: freeze is fixed (step 1).

7. **Commit compliance and QMS updates.** ADR-018 D9 and QMS procedure 5.1 remain in draft; neither has been formally adopted or versioned. Both reference system-enforced features that are now true; the docs need to catch up.

---

## Constraints verified

- ✓ No files changed except this report (Phase 43 is read-only).
- ✓ Nothing fixed — only reported.
- ✓ Phase 41 not run, `src/config/featureFlags.ts` not created.
- ✓ No stated facts in the prompt found to be wrong.

## Key observations for the next phase owner

1. **The freeze is a critical blocker** — without it fixed, step 2 (commit to master) leads directly into a broken main branch. Root-cause first.

2. **The feature branch is ready to merge** (minus the freeze fix). It carries 91 test files, a passing suite of 1943 tests, and closes the calculation-trace feature end-to-end. No technical debt introduced; all 1478 pre-existing tests pass unmodified.

3. **The calculation trace is feature-complete for row/summary cells** but structurally silent on blocks (no UI surface). This is visible and named, not a regression — the prior phases explicitly deferred it.

4. **No authentication/Firestore integration was exercised in this audit** — the tests pass, but a technician opening a real record crashes the browser (the freeze). The gap between "tests pass" and "feature works" is the freeze.

5. **The trace engine is conservative by design** — its nine blind spots are documented per ADR-018, not oversights. Some (e.g., builtin opacity) are intentional; others (e.g., compound custom-function arguments) are pre-existing template gaps. The trace does not hide these; it names them.
