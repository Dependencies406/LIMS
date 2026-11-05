# Phase 67B — Per-record standard constants in formulas (RSTD_<ID>_K<n>)

## Model and effort
**Claude Opus 5.5 · Effort: High**
Edits to the formula path every Force and Displacement record runs through (env map, evaluator, Verify, commit,
live recalculation). The failure mode is silent: a wrong or zero uncertainty component, or a Force/Displacement
number that moves. The gate (Task 1) and the byte-identical tests (Task 5) are what catch it.
STOP the session, do not work around it, if: any Force/Displacement test changes result; an existing test must be
edited; a file outside the Touch list is needed; or a stated fact below is wrong.

## Context for a fresh session
- Series status: `docs/PHASE_67A_STATUS.md`. Spec: `docs/CROSSHEAD_E2658_SPEC.md` §2, §5, §6.
  Audit: `docs/completed/PHASE_67_RESULT.md` §1 item A, §3 row 67B. Previous phase: `docs/completed/PHASE_67A_RESULT.md`.
- 67A built: template `recordStandards?: RecordStandardSetting[]` (`{ id, label, categories }`, `src/types/index.ts:1140`,
  `:1233`); record `recordStandardIds` / `recordStandardSnapshots` (`types/index.ts:1461`, `:1467`); snapshot
  `RecordStandardSnapshot` = thermometer snapshot + `constants: Record<string, number>` keyed `k1, k2…`, `{}` when none
  (`types/index.ts:880-886`). Commit freezes it at `calibrationRecordService.ts:883-900`, BEFORE the formulas are
  evaluated (`:938` single grid, `:958` → `evaluateDirectionsForCommit` `:455`, env at `:500`). Draft preview uses the
  same `evaluateForCommit` (`:822`, called `:1697`, `:1826`).
- Constants live in the subcollection `equipmentControl/{id}/constants`, read only through `loadEquipmentConstants`
  (`src/services/standardResolutionService.ts:58`). **A failed read returns `{}` and does not throw** (67A RESULT §2.2).
- Record-scoped formula names all come from `environmentToEnvMap` (`src/services/recordEnvironment.ts:146-180`) and are
  resolved in `evaluator.ts:425-498` (`ENV_`, `REPORT_`, `UUC_`, `REC_`, `DIR_IS_`, `DIR_IN_`). `DIR_IN_` (Phase 49G2) is
  the nearest model: two underscores so never a column key (`evaluator.ts:487-498`), validator `validator.ts:553-566`
  with the declared ids passed in the template shape (`validator.ts:98-102`, filled at
  `recorderTemplateValidation.ts:577`, `:606`), row-visible summary prefixes `recorderTemplateValidation.ts:266`,
  trace classification `trace.ts:511-526`, trace label `recordCalculationTrace.ts:781-791`.
- Callers of `environmentToEnvMap` (all of them, non-test): `calibrationRecordService.ts:500, :938`;
  `recordRecalculation.ts:73` (driven by `useLiveRecalculation.ts:242`); `DirectionPanel.tsx:232`;
  `RecordEntryPage.tsx:557`; `TestDataRecordPreview.tsx:334, :389, :412`.
- Row-standard model to copy: `STD_K<n>` keys are written only for constants that exist, so a missing one is
  `invalid-computation`, never 0 (`referenceStandardVariables.ts:315-329`); no standard picked = `awaiting-input`
  (`evaluator.ts` STD_ branch, after `:500`). Missing-constant message on the record page:
  `findMissingConstantErrors` (`referenceStandardOptions.ts:310-348`) → `checkRequiredConstants`
  (`referenceStandardVariables.ts:489-513`). **Note `:498`: it returns null when the equipment has NO constants at all**
  — do not reuse it unchanged for the stopwatch, because a failed read also gives `{}`.
- Record page: per-record pickers `RecordEntryPage.tsx:1268-1310`, change handler `:820-826`, equipment list loaded only
  when the pinned version declares `recordStandards` (`:360-373`). Test Data tab = `TestDataRecordPreview.tsx`
  (Phase 49J; nothing saved; reads only; standards loaded at `:189`). `MockupHarness` in
  `RecorderTemplateBuilderPage.tsx:2934-2944` is no longer mounted — do not touch it.

**The problem.** The stopwatch is picked once per record (67A) and frozen with its K1–K3 at commit, but no formula can
read those values, so the speed template (67E) cannot compute u_cal-t, u_drift-t, u_bias-t, u_res-t or the ⅓ rule.

**Owner decisions (2026-10-27):** names `RSTD_<ID>_K<n>` (e.g. `RSTD_SW_K1`); Test Data gets a real stopwatch picker
reading the device's constants (1ก); no entry in the formula suggestion / "Variables you can use" lists — the names
show as small grey text beside the picker in Test Data, as `REC_`/`DIR_` do (2ก).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_67B_PROMPT_RECORD_STANDARD_FORMULAS.md — this file (its Context is the map; do not re-survey)
  - docs/completed/PHASE_67A_RESULT.md §2.2, §5 — what 67A stores and where
  - Only the files in the Touch list below, at the anchors given

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui. The tree is dirty on purpose
(Phases 61A–67A uncommitted) — do NOT commit, stash, or ask for a commit, and
work ONLY in C:\Users\seela\Desktop\LIMS-New (never GitHub or any cloud copy).

## Task 1 — Gate (nothing else starts until this passes)
a. Baseline: npx vitest run --reporter=default --testTimeout=30000
   Expected 257 files / 4555 tests (67A close). Record the counts.
b. Confirm every anchor in Context. Report any that is wrong.
c. Confirm, with file:line, two unverified facts this prompt relies on:
   (1) commit (and the draft preview) refuses a record when any formula cell is
       awaiting-input or invalid-computation — so a missing stopwatch constant
       blocks commit without new commit code;
   (2) how a COMMITTED record's grid/summary values are shown on the record page
       and in DirectionPanel: re-evaluated through environmentToEnvMap, or read
       from frozen values. If re-evaluated, the snapshot constants must feed it.
d. State in 3–5 lines how you will carry "declared / picked / constants" into
   the env map and evaluator so the three outcomes in Task 2 are distinguishable,
   with the map for a template WITHOUT recordStandards byte-identical to today.
If (1) is false, or any anchor is wrong in a way that changes the work, STOP and report.

## Task 2 — Names resolve (env map + evaluator + every caller)
Name shape: RSTD_<ID>_K<n>, <ID> = a recordStandards id, n ≥ 1. Intercept only names
that start with 'RSTD_' AND contain a second underscore (a section 'RSTD' column,
one underscore, must keep resolving as a column — the DIR_IS_ rule). Valid in every
context: row, summary, block, text placeholder.
Outcomes:
  - <ID> declared, nothing picked → awaiting-input, text "No <label> has been
    selected for this record yet, so <name> has no value."
  - picked, constant k<n> absent (incl. a {} map from a failed read) →
    invalid-computation "<label> <equipmentId> has no constant K<n>." Never 0.
  - <ID> not declared → invalid-computation "'<name>' is not a per-record standard
    in this template."
Values: DRAFT = live constants via loadEquipmentConstants(pickedId) (record page and
Test Data load them when the pick is set/changed); COMMIT and DRAFT PREVIEW = the
snapshot constants frozen at calibrationRecordService.ts:883-900; COMMITTED record =
recordStandardSnapshots[<ID>].constants. Every caller listed in Context passes the
values (DirectionPanel and useLiveRecalculation/recalculateRecord receive them as an
optional argument/prop). Absent argument = exactly today's map and behaviour.

## Task 3 — Verify and View calculation
a. validator.ts + recorderTemplateValidation.ts: declared ids passed in the shape like
   directionInputIds. Errors: undeclared <ID> (with suggest() over declared names);
   malformed (e.g. RSTD_SW_X, RSTD_SW_K0) → "Write RSTD_<ID>_K followed by the
   constant's number, counting from 1." Existence of k<n> is NOT checked here (the
   device is chosen at record entry, as STD_K).
b. recorderTemplateValidation.ts:266: a summary field reading RSTD_ names stays
   row-visible (two-underscore rule again, not a bare 'RSTD_' prefix).
c. trace.ts failedLeaf and recordCalculationTrace.ts recordValueLabel: label
   "<label> K<n>" (e.g. "Stopwatch K1"); a not-picked stopwatch is listed as the
   missing input "<label>". If this needs a file outside the Touch list, STOP and ask.
Do NOT add RSTD_ to RESERVED_SECTION_IDS, variableDocs.ts, formulaVariableList.ts or
formulaSuggestions.ts (owner ruling 2ก).

## Task 4 — Record page and Test Data
a. RecordEntryPage (draft): load the picked device's constants on open and on each
   pick change; under the picker show a red line when the template's formulas use a
   K<n> the device lacks — "<equipmentId> has no constant(s) K3. Add it on the
   equipment's Constants tab." — INCLUDING when the device has no constants at all
   (unlike checkRequiredConstants:498). Consumed K's are collected from every
   expression of the template that can hold RSTD_ (columns, summary fields, blocks,
   text). A new helper may be added to referenceStandardOptions.ts; existing functions
   there are not changed.
b. TestDataRecordPreview: one picker per declared entry, labelled with entry.label,
   listing Equipment Control items in entry.categories (sorted by id), reading constants
   with loadEquipmentConstants; small grey text "RSTD_<ID>_K1, K2 …" (the names, as the
   tab already shows REC_/DIR_IN_); the same red missing-constant line; nothing saved.
   A template without recordStandards makes NO extra read and renders exactly as today.

## Task 5 — Tests (new files only)
  - Golden: a small template declaring { id: 'SW', label: 'Stopwatch', categories: ['ELC'] },
    constants k1 0.0000018, k2 0.00336, k3 0.01 (spec §2): row formula RSTD_SW_K1/2,
    a summary field and a text placeholder reading RSTD_SW_K3 give the exact numbers.
  - The three outcomes of Task 2, plus a {} map (failed read) → error, never 0.
  - Commit: values come from the snapshot; editing the equipment's constants after
    commit does not change a committed record's values; missing K → commit refused.
  - Draft preview uses the snapshot taken by evaluateForCommit.
  - Verify: undeclared, malformed, valid in row/summary/block; section RSTD column
    still resolves; row-visible summary rule.
  - Page tests: record page red line (missing K, and no constants at all);
    Test Data picker + grey names; Force template in Test Data makes no equipment read.
  - Force (forceIso7500Template, forceIso7500Rev3Template) and Displacement
    (crossheadE2309Template, crossheadE2309Rev2Template), fixtures under
    src/services/__tests__/fixtures/: env map keys and every computed value identical
    with the new code path absent vs present-but-undeclared; Verify issues unchanged.

## Task 6 — Report
Write docs/PHASE_67B_RESULT.md containing: pre-work output; Task 1 baseline counts,
anchor check, answers c(1) c(2) with file:line, design d; files changed with one line
why each; new test files and counts; test counts before and after (files/tests);
npx tsc --noEmit result; git status --short line count before/after and the lines this
phase added; anything in this prompt found wrong; what the owner should check in the browser.

## Constraints
  - Touch ONLY: src/services/recordEnvironment.ts, src/modules/recorder/formula/evaluator.ts,
    src/modules/recorder/formula/validator.ts, src/services/recorderTemplateValidation.ts,
    src/modules/recorder/formula/trace.ts, src/services/recordCalculationTrace.ts,
    src/services/recordRecalculation.ts, src/modules/recorder/hooks/useLiveRecalculation.ts,
    src/modules/recorder/components/DirectionPanel.tsx, src/pages/RecordEntryPage.tsx,
    src/modules/recorder/components/TestDataRecordPreview.tsx,
    src/services/calibrationRecordService.ts, src/services/referenceStandardOptions.ts (add only),
    src/types/index.ts (only if a type is needed), new test files, docs/PHASE_67B_RESULT.md.
    Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Handsontable stays on v12.
  - Do NOT change STD_* / STD_K behaviour, the 67A commit checks, snapshot shape, firestore.rules,
    Firestore data, PDF templates/renderers, standards tables (67C), any script or fixture.
  - Do NOT commit, push, stash, or switch branches; local folder only.
  - npm test writes test-results/vitest-report.json — run vitest with --reporter=default instead.
  - Keep each file's line endings (CRLF stays CRLF).
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
`docs/PHASE_67B_RESULT.md` shows: pre-work reported; the gate answers with file:line; all tests pass with the count
= 4555 + the new tests and no existing test edited; `tsc` clean; the Force/Displacement identical-value tests pass.
Owner browser check: open an existing Force draft, SCS-CAL-26040, and the Test Data tab of the Force template — no
Stopwatch box, numbers as before. (The stopwatch itself appears only with the speed template, 67E.)
