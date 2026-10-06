# Phase 45B — Warn when a reference standard's equipment is not in service

## Model and effort
**Claude Opus 5.5 · Effort: High**
It is a small change, but it sits in the recorder's warning path, which has
existing callers and tests. STOP if any existing test fails after the change.
Do not adjust the test to make it pass.

## Context for a fresh session
Owner decision, 2026-09-30: when the reference-standard picker offers equipment that
is Retired, Out of Service, Halted, Pending Approval or In Calibration, **warn, do not
block**. This matches the existing rule at `referenceStandardVariables.ts:392-394`
("flag the improbable, never block").
Previous phase: `docs/completed/PHASE_45A_RESULT.md`. Equipment status is now derived
at read time, so `option.equipment.status` is the true current status.

Verified facts (read 2026-09-30, working tree after Phase 45A; locate each block by
its CONTENT and report the line numbers you find):
1. `src/services/referenceStandardVariables.ts:396-399`
   `StandardWarning { kind: 'range' | 'due-date' | 'unit' | 'missing-constant'; message }`.
2. `src/services/referenceStandardOptions.ts:192-231` `checkOptionWarnings(option, forceValues,
   reportUnit, calibrationDate)` builds the warnings for one selected option: a due-date
   warning, then at most one range warning. It is the single entry point for both callers:
   - `useLiveRecalculation.ts:153`, which feeds the record-entry warning box at
     `RecordEntryPage.tsx:954-963`;
   - `RecorderTemplateBuilderPage.tsx:2648`, the builder preview (box at `:2818-2827`).
   Both boxes print `w.message` only. Nothing switches on `kind` for these warnings.
3. Only DRAFT records load live options (`RecordEntryPage.tsx:218-225`). A committed
   record gets no options, so no warnings. The new warning therefore can never appear
   on an already-committed record. That is correct: the status today says nothing about
   the status on the calibration date.
4. `referenceStandardOptions.ts:23` already imports `equipmentControlService`, which has
   `getStatusLabel(status)` (Retired, Out of Service, Halted, Pending Approval,
   In Calibration).
5. Overdue is already covered by the due-date warning. Do NOT add a status warning for
   `overdue`, `due_soon` or `active`.
6. `src/services/__tests__/referenceStandardOptions.test.ts` runs the real
   `loadStandardOptions()` over a fake Firestore (`vi.mock('../firebase', …
   createFakeFirestore)`, `seedEquipment`/`seedEquation` helpers at `:29-60`). Its seeds
   use `status: 'active'`, so the new warning must not change any existing result there.

## Prompt
```
Read first:
  - CLAUDE.md
  - docs/PHASE_45B_PROMPT_STANDARD_STATUS_WARNING.md — this file
  - src/services/referenceStandardOptions.ts — checkOptionWarnings and its imports
  - src/services/referenceStandardVariables.ts — ONLY the StandardWarning interface
  - src/services/__tests__/referenceStandardOptions.test.ts — ONLY :1-60 (mock and seed
    helpers), to copy the approach

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    git log --oneline -3
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Expected branch: feature/trace-ui. HEAD must be the Phase 45A
commit (its message starts "Phase 45A"), and the only uncommitted entry should be this
prompt file. If Phase 45A is still uncommitted, STOP and report.

## Task 1 — Baseline
`npm test` and `npx tsc --noEmit`. Expected 94 files / 2017 tests, tsc clean. Else STOP.

## Task 2 — The warning
  a. referenceStandardVariables.ts: add 'status' to the StandardWarning kind union.
     Nothing else in the file.
  b. referenceStandardOptions.ts, checkOptionWarnings: FIRST, before the due-date
     warning, when option.equipment.status is one of
       retired | out_of_service | halted | pending | calibration
     push { kind: 'status', message:
       `${displayName} is "${equipmentControlService.getStatusLabel(status)}" in
        Equipment Control and should not normally be used as a reference standard.` }
     (write the message as one line). Update the function's doc comment with one
     sentence saying so. Nothing else in the file.

## Task 3 — Proof
NEW src/services/__tests__/referenceStandardStatusWarning.test.ts using the same fake
Firestore approach (copy the mock block and a seedEquipment/seedEquation helper; do not
import from the other test file). Through the real loadStandardOptions() +
checkOptionWarnings():
  - each of retired, out_of_service, halted, pending, calibration -> exactly one
    'status' warning, and its message contains the status label
  - active with a future due date -> no 'status' warning
  - stored 'overdue' with a past due date -> a 'due-date' warning and NO 'status' warning
  - halted AND past due -> both 'status' and 'due-date', with 'status' first
Then run the whole suite.

## Task 4 — Report
Write docs/PHASE_45B_RESULT.md: pre-work output, test counts before/after, tsc result,
`git diff` of the two source files, the new test list, the line numbers you actually
found for every anchor above, and anything in this prompt that proved wrong.

## Constraints
  - Touch ONLY: src/services/referenceStandardVariables.ts (one union member),
    src/services/referenceStandardOptions.ts (checkOptionWarnings + its doc comment),
    src/services/__tests__/referenceStandardStatusWarning.test.ts (new),
    docs/PHASE_45B_RESULT.md.
  - Do NOT modify existing tests. Do NOT add dependencies.
  - Do NOT filter options out of the picker, change the picker's labels, or block
    selection or commit. Warn only.
  - Do NOT touch the snapshot/replay path, useLiveRecalculation.ts, RecordEntryPage.tsx
    or RecorderTemplateBuilderPage.tsx. They already display whatever
    checkOptionWarnings returns.
  - Do NOT commit, push or deploy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_45B_RESULT.md` shows tests up from 94/2017 with none modified, tsc clean,
   and only the listed files changed.
2. In a DRAFT record, picking a reference standard whose equipment is Halted, Out of
   Service, Retired, Pending Approval or In Calibration shows an amber line such as
   `Row 1: … is "Halted" in Equipment Control and should not normally be used …`.
   Selection and commit still work. Committed records show no such line.
