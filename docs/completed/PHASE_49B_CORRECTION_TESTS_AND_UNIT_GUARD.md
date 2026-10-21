# Phase 49B correction: the three failing existing tests

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
Three small, fully specified edits on top of the uncommitted 49B work. No new behaviour.
STOP if any test other than the three named below fails, or if a fix would need a file
not listed here.

## Context for a fresh session
`docs/PHASE_49B_RESULT.md` (in docs/, not yet moved): Tasks 1-3 were built and 67 new tests
pass. Three EXISTING tests fail, and the session stopped correctly. The planner checked on
2026-10-08: 16 files changed since the 49B prompt, all on its allowed list; tsc reports 0 errors.

**Owner decisions (2026-10-08):**
- **C1:** permission to edit ONE existing test line. In
  `src/modules/recorder/formula/__tests__/builtins.test.ts:174-178` ("exposes exactly the
  §3 general builtins"), add `'INT', 'LOG10'` to the expected list. This is the only
  existing-test edit allowed.
- **C2:** add INT and LOG10 to `docs/FORMULA_REFERENCE.md`. That satisfies
  `src/services/__tests__/formulaReferenceCoverage.test.ts:21`. Do NOT touch
  `docs/reference/FORMULA_GRAMMAR.md`.
- **C3:** reception types the Job's Resolution as a bare number; the unit goes in the Unit
  field. `parseUucResolution` stays as it is ('0.01N' → null).

**Planner's ruling on the third failure** (`src/types/__tests__/recordColumnUnit.test.ts:48`):
that guard exists so that COLUMN display units (`RecordColumn.unit/unitMode/unitChoices`,
`CalibrationRecord.columnUnits`) never reach a calculation. The Job item's unit is a
different thing, and it reaches formulas on purpose (49B decision D1). The guard test is NOT
edited. Instead, `src/services/recordEnvironment.ts:96` stops reading a property called
`.unit`: rename the `UucItemText` fields to `uucResolution` / `uucUnit`, and put a comment on
the interface saying:
1. these come from the Job item, by owner decision 49B-D1;
2. they are not column display units;
3. column display units still never reach a calculation, and recordColumnUnit.test.ts
   still enforces that.

## Prompt
```
Read first:
  - CLAUDE.md
  - docs/PHASE_49B_CORRECTION_TESTS_AND_UNIT_GUARD.md — this file
  - docs/PHASE_49B_RESULT.md — what 49B built and why it stopped
  - src/services/recordEnvironment.ts (:75-121), src/services/recordRecalculation.ts (:48-56),
    src/modules/recorder/hooks/useLiveRecalculation.ts (:183-223),
    src/pages/RecordEntryPage.tsx (:259-283, :377), src/services/calibrationRecordService.ts
    (:734-753, :808-813), src/services/__tests__/phase49bRecordUucVariables.test.ts
  - docs/FORMULA_REFERENCE.md (:301-515, the function reference; follow the TRUNC entry at :370)

## STOP GATE: FIRST, BEFORE ANYTHING ELSE
Run ONLY in Claude Code on the owner's PC, in C:\Users\seela\Desktop\LIMS-New. STOP,
change nothing, and reply "Wrong copy: run this in Claude Code on the PC folder
C:\Users\seela\Desktop\LIMS-New" if:
  - the working directory differs;
  - `git merge-base --is-ancestor 53d04b2 HEAD` fails;
  - docs/PHASE_49B_RESULT.md or src/services/__tests__/phase49bRecordUucVariables.test.ts
    is missing (the 49B edits must still be in the working tree).
NEVER suggest or run commit, push, pull, clone, stash, branch checkout/switch, `git rm`,
a move to a cloud session, or any deploy. Do not touch Firestore. Work only in this folder.

## MANDATORY PRE-WORK
    git branch
    git worktree list
    git status --short | Measure-Object -Line
Expected branch: feature/trace-ui. The tree is NOT clean, and that is expected. Run
`npm test` and confirm the baseline is 2566 tests with exactly 3 failures, the ones named
above. Any other failure: STOP.

## Task 1: builtins.test.ts (C1)
Add 'INT', 'LOG10' to the expected array at :176. Change nothing else in that file.

## Task 2: FORMULA_REFERENCE.md (C2)
Under "General functions" (:314), add `INT(value)` and `LOG10(value)` entries in the same
bilingual style as TRUNC (:370-383). Say what each returns, give the error case (LOG10 of
0 or a negative number), and give these examples:
INT(2.7) → 2, INT(-0.3) → -1 (rounds DOWN, unlike TRUNC), LOG10(100) → 2, and the
significant-figure pattern ROUND(0.6123, 1-INT(LOG10(ABS(0.6123)))) → 0.61.

## Task 3: rename UucItemText fields (planner's ruling)
Rename `UucItemText.resolution` → `uucResolution` and `.unit` → `uucUnit` everywhere it is
built or read (recordEnvironment, recordRecalculation, useLiveRecalculation, RecordEntryPage,
calibrationRecordService, the new phase49b test files). Add the comment described in this
file's Context. Behaviour must not change. The builder preview does not use UucItemText;
leave it alone.

## Task 4: Report
Append a section "Correction" to docs/PHASE_49B_RESULT.md with:
  - the pre-work output;
  - the npm test count before (2566, 3 failing) and after (expected 2566, 0 failing);
  - the npx tsc --noEmit error count after (expected 0);
  - every file changed, with file:line;
  - confirm recordColumnUnit.test.ts was NOT edited.

## Constraints
  - Touch ONLY: builtins.test.ts (the one line), docs/FORMULA_REFERENCE.md,
    recordEnvironment.ts, recordRecalculation.ts, useLiveRecalculation.ts, RecordEntryPage.tsx,
    calibrationRecordService.ts, phase49bRecordUucVariables.test.ts,
    phase49bBuiltinsAndUuc.test.ts (only if it uses the renamed fields), and
    docs/PHASE_49B_RESULT.md.
  - Do NOT edit any other existing test, recordColumnUnit.test.ts above all.
  - Do NOT add the UUC variables to the Help modal or the variable picker (owner did not ask).
  - Do NOT add dependencies, and do not start or stop the dev server.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
```

## Done when
`docs/PHASE_49B_RESULT.md` has a "Correction" section showing 2566 tests, 0 failing, and
tsc 0 errors, with recordColumnUnit.test.ts untouched. Then the owner runs the four browser
checks in that file. For check 1, use the **Verify** button instead of **Publish**: Publish
saves the template before it refuses.
