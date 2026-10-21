# Phase 49F: Directions, part 1: data model, per-direction calculation, commit

## Model and effort
**Claude Opus 5.5 · Effort: Max**
This is a new record dimension. It changes how a record is stored, evaluated and frozen at
commit. A mistake here gives wrong numbers on a certificate with no error shown, so effort is
Max. There is **no screen work** in this phase. The template editor and the per-direction grids
are 49F2. The hard part is keeping a template **without** directions exactly as it is today,
byte for byte. STOP if an existing test fails, or if a needed change touches a file not named
here, `firestore.rules`, `RecordingGrid.tsx` or any PDF file.

## Context for a fresh session
Plan: 49A audit (gaps 8, 12 and C19 = directions), 49B–49E done. This is 49F. 49F2 (screens)
comes next, then 49G (F_N in row formulas, residual-zero row). Verified by the planner on
2026-10-09, branch feature/trace-ui, HEAD 53d04b2 plus uncommitted work:

- **One row axis today.** `CalibrationRecord.rows` is one `RecordRow[]` (`src/types/index.ts:1129`,
  `:1202`), with one `reportUnit` (`:1213`) and one `summary` (`:1252`). 49A Task 2a
  (`docs/completed/PHASE_49A_RESULT.md:131-137`) explains why two sections or a direction
  column cannot hold two directions.
- **Template converters:** `documentToTemplate` / `templateToDocument` / `updateTemplate`
  (`recorderTemplateService.ts:125-127`, `:194-197`, `:369-370`, the recordInputs and
  environmentRounds lines to mirror).
- **Record converters:** `documentToRecord` (`calibrationRecordService.ts:254`,
  `conversionSnapshots` at `:286`), `recordToDocument` (`:320`).
- **Draft creation** seeds `rows` with `min(defaultRowCount, DRAFT_STARTING_ROW_CAP)` blank
  rows (`:641-644`). `updateDraftRecord` (`:670-700`) accepts environment, rows, reportUnit,
  columnUnits and recordInputs.
- **Commit** (`:711-970`): it pre-reads standards from `preRead.rows` (`:732`) and reads the
  conversion rules and the live Job item's resolution and unit (`:759-770`). Then, in the
  transaction, it runs the environment and inspection gates, the standards check (`:829-838`),
  `environmentToEnvMap` (`:845`), the non-empty row filter, `evaluateMockup`, and issues per row
  and per summary field. It then calls `buildConversionSnapshots` (`:192`, called `:919`) and
  writes rows, summary, standardSnapshots, conversionSnapshots and contextSnapshot (`:930-960`).
- **Revision** (`:1144-1210`) copies environment, rows and recordInputs, and resets
  summary to `{}` (`:1195-1200`).
- **Env map:** `environmentToEnvMap(environment, reportUnit, uuc, rec)` in
  `src/services/recordEnvironment.ts`. `recalculateRecord` (`src/services/recordRecalculation.ts:43-83`)
  wraps it with `evaluateMockup` for live display.
- **REC_ (49D) is the pattern for a new record-scoped variable:** reserved prefix and message
  (`validator.ts:181, :192`), name check against `template.recordCheckboxIds` (`:409-420`,
  the shape field at `:78`), `RESERVED_SECTION_IDS` (`recorderTemplateValidation.ts:35`), shape
  built at `:260-262`, `verifyTemplate` at `:272`.
- **firestore.rules:** draft→draft and draft→committed updates have no field whitelist
  (`firestore.rules:367-376`). **No rules change is needed.**

**Owner decisions (2026-10-09):**
- **F1:** both directions go in **one** record and **one** certificate.
- **F2:** each direction can have a different **reporting unit**, different **calibration
  points** (number and values), and a different **resolution and UUC unit**.
- **F3:** resolution and UUC unit default from the Job item. The technician can override them
  per direction in the record.
- **F4:** a direction is used when its record-input checkbox is ticked ("Tension performed" /
  "Compression performed", 49D). If a box is unticked after rows were typed, the rows are
  **kept in the draft** (re-ticking brings them back) but are **not** part of the committed
  record or the certificate.
- Already settled: temperature rounds stay record-wide, with labels per direction (49E).

**Design (planner's decision, follow it):**
- Types:
  - `TemplateDirection { id; label; enabledBy }`. The id follows ID_PATTERN. `enabledBy` is the
    id of a checkbox record input.
  - `RecorderTemplate.directions?: TemplateDirection[]`. Absent or `[]` means no directions,
    which is today's behaviour.
  - `RecordDirectionData { rows: RecordRow[]; reportUnit?: ForceUnit; uucResolution?: string;
    uucUnit?: string; summary?: Record<string, string | number | null>; conversionSnapshots?:
    Record<string, ConversionCellSnapshot> }`.
  - `CalibrationRecord.directions?: Record<string, RecordDirectionData>`, keyed by direction id.
- **A template with directions:** the record keeps `rows: []` and `summary: {}`. All point
  data lives in `directions[id]`, and the top-level `reportUnit` is not used.
- **A template without directions:** every code path is unchanged. Guard it with the existing
  tests, which must pass untouched.
- **Effective UUC for a direction** = the direction's override when it is a non-blank string,
  else the Job item's value (`item.resolution` / `item.unit`, the same source as today).
  Put this in **one** helper and use it everywhere.
- **New formula variable `DIR_IS_<ID>`:** 1 for the direction being evaluated, 0 for every
  other direction of the template. It is valid in row, summary and block context and comes
  through the env map, mirroring `REC_`. `DIR_` becomes a reserved prefix and `'DIR'` joins
  RESERVED_SECTION_IDS. Validator: `<ID>` must be a direction of this template.
  `REPORT_TO_N`, `UUC_RES` and `UUC_TO_N` take that direction's own values.
- **Calculation:** the same template is evaluated once per direction, against that
  direction's rows and env. Summary fields therefore get one value per direction. There is no
  cross-direction aggregate in this phase.

## Prompt
```
Read first:
  - CLAUDE.md
  - docs/PHASE_49F_PROMPT_DIRECTIONS_ENGINE.md — this file
  - docs/completed/PHASE_49D_RESULT.md — the REC_ pattern to mirror for DIR_IS_
  - src/types/index.ts (:1016-1100 template types, :1125-1300 record types)
  - src/services/recorderTemplateService.ts (:100-200 converters, :350-375 updateTemplate)
  - src/services/recorderTemplateValidation.ts (:30-70, :150-300)
  - src/modules/recorder/formula/validator.ts, evaluator.ts, trace.ts, variableDocs.ts, index.ts
    (find REC_ and copy its handling)
  - src/services/recordEnvironment.ts, src/services/recordRecalculation.ts
  - src/services/calibrationRecordService.ts (:180-360 helpers and converters, :600-710
    create/update, :711-970 commit, :1144-1210 revision)

## STOP GATE: FIRST, BEFORE ANYTHING ELSE
Run ONLY in Claude Code on the owner's PC, in C:\Users\seela\Desktop\LIMS-New. STOP,
change nothing, and reply "Wrong copy: run this in Claude Code on the PC folder
C:\Users\seela\Desktop\LIMS-New" if:
  - the working directory differs;
  - `git merge-base --is-ancestor 53d04b2 HEAD` fails;
  - docs/completed/PHASE_49E_RESULT.md is missing.
NEVER suggest or run commit, push, pull, clone, stash, branch checkout/switch, `git rm`,
a move to a cloud session, or any deploy. Do not touch Firestore. Work only in this folder.

## MANDATORY PRE-WORK
    git branch
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Expected branch: feature/trace-ui. The tree is NOT clean, and that is expected. Record the
baselines: `npm test` (49E left 2675, 0 failing) and the error count of `npx tsc --noEmit`
(expected 0).

## Task 1 (GATE): no-direction templates are unchanged
Before writing anything else, write a new test file that pins today's commit and recalculation
for a template WITHOUT directions. Cover the evaluated rows, the summary, the issues for a
missing value, and the written fields. Run it green on the current code. Every later task must
leave it green, unedited. Nothing else starts until this passes.

## Task 2: Types, converters, validation
  a. Add TemplateDirection, RecorderTemplate.directions, RecordDirectionData and
     CalibrationRecord.directions as designed.
  b. Template: add directions to the three template converter spots. Record: add directions
     to documentToRecord and recordToDocument, converting each direction's
     conversionSnapshots exactly as the top-level ones are converted (capturedAt). Old
     documents load exactly as before.
  c. verifyTemplate: direction ids must match ID_PATTERN and be unique, labels must be
     non-empty, and enabledBy must be a checkbox record input. Add 'DIR' to
     RESERVED_SECTION_IDS.

## Task 3: DIR_IS_ variable and per-direction env
  a. Mirror REC_ for DIR_IS_<ID> in the validator (direction ids passed in the template shape,
     like recordCheckboxIds), evaluator, trace and variableDocs (one generic entry).
  b. environmentToEnvMap takes an optional direction argument: the template's direction ids
     and the current one. It adds DIR_IS_* keys. Without the argument the map is byte-identical
     to today's.
  c. recalculateRecord takes the same optional argument, so 49F2 can call it once per
     direction with that direction's rows, reportUnit and effective UUC. Without the argument
     it behaves as today.

## Task 4: Draft, update, revision
  a. createDraftRecord, when the pinned snapshot has directions: `rows: []`, and
     `directions[id] = { rows: <the same blank seeding as today> }` for every direction.
  b. updateDraftRecord accepts `directions` (the whole map, written like rows).
  c. createRevision deep-copies each direction's rows, reportUnit, uucResolution and uucUnit,
     and drops summary and conversionSnapshots, the same way top-level summary resets to {}.

## Task 5: Commit for a template with directions
Leave the no-direction path untouched. When the snapshot has directions:
  - Enabled directions = those whose enabledBy box is ticked in record.recordInputs. If none
    are enabled: issue "No direction is ticked. Tick at least one of: <labels of the
    enabledBy boxes>."
  - The standards pre-read and the in-transaction standards check cover the rows of every
    ENABLED direction.
  - For each enabled direction: drop empty rows as today, build the env with that direction
    (its reportUnit, its effective UUC, DIR_IS_*), and evaluate. Prefix each issue with the
    direction label, e.g. "Tension: Row 2, …" and "Tension: Summary SUMMARY_X: …". Build its
    conversionSnapshots with buildConversionSnapshots.
  - The environment and inspection gates are unchanged.
  - Write `rows: []`, `summary: {}`, and `directions` containing ONLY the enabled directions.
    Each holds its evaluated rows, reportUnit, the effective uucResolution and uucUnit it was
    evaluated with (frozen), summary and conversionSnapshots. A disabled direction's draft
    data is not written into the committed record (F4). contextSnapshot is frozen as today.

## Task 6: Tests (NEW files only) and report
Cover at least:
  - converters round-trip directions on template and record, including direction
    conversionSnapshots; old docs without them still load;
  - verifyTemplate rules from Task 2c; a section named DIR is rejected;
  - DIR_IS_T is 1 in T and 0 in C in a row formula and a summary field; an unknown id is a
    validation issue;
  - effective UUC: blank override → Job value; override set → override;
  - per-direction REPORT_TO_N and UUC_RES reach the formulas;
  - draft creation seeds every direction; revision copies as in Task 4c;
  - commit: two enabled directions with different row counts and units, each with its own
    summary; one disabled direction is left out of the written record; no direction ticked
    → refused; an issue in Compression is prefixed "Compression:"; a standard used only in
    a disabled direction is not required.
Write docs/PHASE_49F_RESULT.md with: pre-work output; tests and tsc errors before and after;
the Task 1 gate result; every file changed with file:line and a one-line reason; anything in
this prompt that proved wrong; and what 49F2 must know (exact function signatures it should
call for per-direction recalculation and saving).

## Constraints
  - Touch ONLY the files named in "Read first", plus new test files and
    docs/PHASE_49F_RESULT.md. Anything else: stop and ask.
  - No screen changes: do NOT touch RecordEntryPage.tsx, RecorderTemplateBuilderPage.tsx,
    RecordingGrid.tsx, useLiveRecalculation.ts, draftRecovery.ts, recordCalculationTrace.ts,
    any PDF file, JobModal.tsx or firestore.rules. Those are 49F2 or later.
  - Not in this phase: F_N in row formulas, the residual-zero row (49G), cross-direction
    aggregates, per-direction column display units, unit-conversion fixes.
  - Do NOT modify existing tests. If one fails, STOP and report it with the reason.
  - Do NOT add dependencies. Do not start or stop the dev server.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
`docs/PHASE_49F_RESULT.md` shows tests = baseline + new tests, 0 failing, existing tests
unedited, tsc 0 errors, and the Task 1 gate green before and after. There is nothing to
check on screen in this phase: no screen can create a template with directions until 49F2.
The owner only checks that existing records and templates still open and recalculate as
before (open one draft record, type a value, and the formula columns update).
