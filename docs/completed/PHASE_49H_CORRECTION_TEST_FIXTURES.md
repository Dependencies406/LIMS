# Phase 49H Correction: fixture edits allowed, four gaps settled

## Model and effort
**Claude Opus 5.5 · Effort: High**
Same work as `docs/PHASE_49H_PROMPT_CERTIFICATE_STANDARDS.md`. The new risk is the test edits: a
fixture change that quietly weakens an assertion would hide a broken commit. So every edited
existing test is shown line by line in the RESULT, and only the edits listed below are allowed.

## Context for a fresh session
The first run stopped before Task 1 and changed nothing (`docs/PHASE_49H_RESULT.md`, 157 files /
2907 tests green). It proved two facts in the 49H prompt wrong:
1. H2 (no temperature instrument = commit refused) fails 99 existing tests in 11 files, because
   they commit drafts whose template has `roundCount >= 1` and no instrument.
2. The prompt said existing tests check single snapshot fields. False:
   `phase49fNoDirectionsGate.test.ts:332-370` checks the whole stored committed record with
   `toEqual`, including the exact standard snapshot (`:347-361`).

**Owner ruling (2026-10-10): Option A.** Keep H2 exactly as decided, and allow limited fixture
edits in existing tests.

## Prompt
```
Read first:
  - CLAUDE.md
  - docs/PHASE_49H_PROMPT_CERTIFICATE_STANDARDS.md — the phase; still governs everything not changed here
  - docs/PHASE_49H_CORRECTION_TEST_FIXTURES.md — this file; it overrides the prompt where they differ
  - docs/PHASE_49H_RESULT.md — the stop report (the list of 11 files and the facts it checked)

Before starting, rename docs/PHASE_49H_RESULT.md to docs/PHASE_49H_RESULT_STOPPED.md (keep it,
do not delete). Then do the MANDATORY PRE-WORK and baseline from the 49H prompt.

## Change 1: existing tests you MAY edit, and how
Only these 11 files:
  src/services/__tests__/calibrationRecordService.test.ts
  src/services/__tests__/phase49fDirections.test.ts
  src/services/__tests__/phase49g2DirectionInputs.test.ts
  src/services/__tests__/phase49dRecordInputs.test.ts
  src/services/__tests__/phase49eEnvironmentRounds.test.ts
  src/services/__tests__/phase49fNoDirectionsGate.test.ts
  src/services/__tests__/phase49f2EmptyDirection.test.ts
  src/services/__tests__/phase49bRecordUucVariables.test.ts
  src/services/__tests__/phase49gSummaryInRowFormulas.test.ts
  src/pages/__tests__/phase49f2RecordEntryDirections.test.tsx
  src/pages/__tests__/phase49g2RecordDirectionInputs.test.tsx
Allowed edits, nothing else:
  a. Seed one TMP equipment in the file's mocks, and set environmentInstrumentId to it in the
     file's shared draft setup (helper or fixture). Prefer the shared helper over per-test edits.
  b. Where an expectation lists the exact stored record or snapshot, ADD only these keys with the
     values the new code writes: equipmentName (and traceability only if the fixture sets it) on
     standard snapshots, environmentInstrumentId and environmentInstrument on the record.
Forbidden: removing, loosening or skipping any expect; changing any other expected value;
changing what a test does. If a test still fails after a. and b., STOP and report it.
In the RESULT, for each of the 11 files: before/after test count and the full `git diff` of that
file. The 49F gate SHA-256 will change; report before and after.

## Change 2: list rules (add to Task 1 tests)
  - The same range text twice for one device (e.g. two equations both 0–200 kN) prints once.
  - Ranges of one device sort by rangeMin only among ranges with the same outputUnit; when units
    differ, keep the order of the equation ids.
  - environmentInstrumentId set but the equipment is not found → refuse commit, even when the
    record has no required temperature round.

## Change 3: owner check 3 (replace it in the RESULT)
  3. Fill in every required temperature (the Commit button stays grey until they are filled),
     choose "— select —" for Temperature instrument, and press **Commit**: it is refused, and the
     list includes **"Environment: Temperature instrument has not been selected."**

Everything else (Tasks 1–4, constraints, the other owner checks) is as in the 49H prompt.
If a stated fact in this file turns out to be wrong, STOP and report it.
```

## Done when
The 49H "Done when" checks pass with check 3 as replaced above. The RESULT shows the full suite
green, and its diffs of the 11 test files contain only additions of the kinds listed in Change 1.
