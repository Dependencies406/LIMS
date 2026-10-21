# Phase 49F — Result: built, all tests pass

**Date:** 2026-10-09 · **Branch:** `feature/trace-ui` · **HEAD:** 53d04b2 · Nothing committed or deployed.

All six tasks are built. The full suite passes and tsc reports 0 errors. The Task 1 gate was green
before any 49F change and is still green, with the file unedited (same SHA-256). One part of the
prompt (Task 4c) clashed with owner decision 49B-D1. **The owner ruled on it during the session**:
a revision copies only real UUC overrides. No existing test was edited.

---

## Pre-work output

| Check | Result |
|---|---|
| Working directory | `C:\Users\seela\Desktop\LIMS-New` |
| `git merge-base --is-ancestor 53d04b2 HEAD` | exit 0 (passes) |
| `docs/completed/PHASE_49E_RESULT.md` | present |
| `git branch` | `* feature/trace-ui` (also: feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git worktree list` | one worktree only: `C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]` |
| `git status --short` line count | 128 before. 132 after: 3 new test files and this report. Every source file changed here was already modified (`M`) before 49F. |
| node.exe processes | **No dev server was running.** The only node processes are the PDF MCP server (`@modelcontextprotocol/server-pdf --stdio`, PIDs 14676, 29000, 26692, 37532). As the prompt says, I did not start one. |

## Baselines

| | Before | After |
|---|---|---|
| `npm test` (vitest run) | 143 files / 2675 tests, all passing | 146 files / **2754 tests, 0 failing** |
| `npx tsc --noEmit` errors | 0 | **0** |

The counts reconcile: 2675 + 14 (`phase49fNoDirectionsGate.test.ts`) + 18 (`phase49fDirVariables.test.ts`)
+ 46 (`phase49fDirections.test.ts`) + 1 = 2754. The extra 1 comes from an existing **generated** test.
`templateIdRename.test.ts:523` runs `it.each(RESERVED_SECTION_IDS)`, so adding `'DIR'` adds one
case (6 now, not 5). 49B (`'UUC'`) and 49D (`'REC'`) saw the same.

## Task 1 gate result

`src/services/__tests__/phase49fNoDirectionsGate.test.ts` (new, 14 tests). It pins a template
**without** directions that uses every record-level input that existed before 49F: a reference
standard (STD_*), REPORT_TO_N, UUC_RES / UUC_TO_N, ENV_TEMP_R{n}, REC_*, a custom function, a converted
column, an unused blank row, and `col_*` summaries. Pinned exactly:

- the **whole stored record document** after createDraftRecord, updateDraftRecord, commitRecord and
  createRevision (every key and value; timestamps replaced by a marker; no `undefined` anywhere);
- the evaluated rows and summary a commit stores (the blank row dropped);
- the exact issue lists for missing values (a cleared reading, a reading with no key, a missing
  reporting unit, a missing round, an unticked must-tick box);
- `recalculateRecord`'s rows, per-cell results and summary, and `environmentToEnvMap`'s exact map
  and key order;
- `verifyTemplate` for a clean and a broken template.

| When | Result |
|---|---|
| Before any 49F change | 14/14 green (on the second run: the first run showed 3 of my predicted messages were wrong, so I corrected them to what the code really says, then recorded the hash) |
| After all 49F changes | 14/14 green; SHA-256 `579A3A17…15A4BE` both times, so **unedited** |

## Files changed (file:line, one-line reason)

| File:line | Reason |
|---|---|
| `src/types/index.ts:1043-1061` | `TemplateDirection { id; label; enabledBy }` |
| `src/types/index.ts:1115-1121` | `RecorderTemplate.directions?` (absent ≡ `[]` ≡ no directions) |
| `src/types/index.ts:1202-1229` | `RecordDirectionData { rows; reportUnit?; uucResolution?; uucUnit?; summary?; conversionSnapshots? }` |
| `src/types/index.ts:1290-1297` | `CalibrationRecord.directions?`, keyed by direction id |
| `src/services/recorderTemplateService.ts:129` | `documentToTemplate`: normalised to `[]` on read |
| `src/services/recorderTemplateService.ts:202` | `templateToDocument`: written, so frozen into the publish snapshot |
| `src/services/recorderTemplateService.ts:376` | `updateTemplate` (the builder's Save) copies it |
| `src/services/recorderTemplateValidation.ts:36` | `'DIR'` added to `RESERVED_SECTION_IDS` |
| `src/services/recorderTemplateValidation.ts:146, :158-180` | `validateDirections`: ID_PATTERN, unique ids, non-empty label, `enabledBy` must be a checkbox record input |
| `src/services/recorderTemplateValidation.ts:183` | `directionIds(template)`: the ids in template order (shared by every caller) |
| `src/services/recorderTemplateValidation.ts:301, :327` | direction ids passed into the template shape and to custom-function validation |
| `src/modules/recorder/formula/validator.ts:84` | `TemplateShape.directionIds?` (optional, so older shapes still compile) |
| `src/modules/recorder/formula/validator.ts:188, :200` | `DIR_` is a reserved prefix, with its own message sentence |
| `src/modules/recorder/formula/validator.ts:435-454` | `DIR_IS_<ID>` valid in row, summary and block context only when `<ID>` is a direction; any other `DIR_` name is an issue; closest name suggested |
| `src/modules/recorder/formula/evaluator.ts:81, :193, :431-446` | new `'dir'` resolve source; `DIR_IS_*` read from the env map; a missing key is invalid-computation |
| `src/modules/recorder/formula/trace.ts:316, :460, :520` | `'dir'` traced as `record-scalar`, the same as REC_* |
| `src/modules/recorder/formula/variableDocs.ts:294-308` | `DIR_PATTERN_DOC`: one generic `DIR_IS_{ID}` entry, en + th |
| `src/services/recordEnvironment.ts:140-171` | `environmentToEnvMap(..., direction?)`: `DIR_IS_<id>` 1 for the current direction, 0 for the rest |
| `src/services/recordEnvironment.ts:180` | `DirectionEnv { directionIds; current }` |
| `src/services/recordEnvironment.ts:191` | `enabledDirections`: the F4 rule, in one place ("only `true` counts", as for REC_*) |
| `src/services/recordEnvironment.ts:205-217` | `effectiveDirectionUuc`: the F3 rule, in one place (non-blank override, else the Job item's value) |
| `src/services/recordRecalculation.ts:15, :68, :75` | `recalculateRecord(..., direction?)` passed through to the env map |
| `src/services/calibrationRecordService.ts:37, :45-60` | imports |
| `src/services/calibrationRecordService.ts:202-254` | conversion-snapshot map converters (shared by the record and each direction) and direction converters; undefined fields never written |
| `src/services/calibrationRecordService.ts:271` | `directionsForRevision`: rows, reporting unit, and only **real** UUC overrides (owner ruling) |
| `src/services/calibrationRecordService.ts:351` | `rowsToCommit`: the record's rows without directions; the ENABLED directions' rows with them |
| `src/services/calibrationRecordService.ts:373-463` | `evaluateDirectionsForCommit`: "no direction ticked" issue; per enabled direction: standards check, env with its own unit / effective UUC / DIR_IS_*, unused rows dropped, evaluate, label-prefixed issues |
| `src/services/calibrationRecordService.ts:502, :520` | `documentToRecord` reads directions; the record's own snapshots go through the shared converter (a pure move) |
| `src/services/calibrationRecordService.ts:570, :577` | `recordToDocument` writes directions; the shared converter again |
| `src/services/calibrationRecordService.ts:858-884` | `createDraftRecord`: with directions, `rows: []` and each direction seeded with the usual blank rows |
| `src/services/calibrationRecordService.ts:912, :937` | `updateDraftRecord` accepts the whole `directions` map |
| `src/services/calibrationRecordService.ts:975-978` | commit pre-read: standards from the enabled directions' rows |
| `src/services/calibrationRecordService.ts:1112-1115` | commit: per-direction evaluation (null without directions) |
| `src/services/calibrationRecordService.ts:1136` | commit: the record-level evaluation is skipped when the template has directions |
| `src/services/calibrationRecordService.ts:1189-1198` | commit: conversion snapshots per committed direction |
| `src/services/calibrationRecordService.ts:1214` | commit: writes ONLY the ticked directions |
| `src/services/calibrationRecordService.ts:1477-1483` | `createRevision` copies directions through `directionsForRevision` |
| `src/services/__tests__/phase49fNoDirectionsGate.test.ts` (new) | Task 1 gate, 14 tests |
| `src/modules/recorder/formula/__tests__/phase49fDirVariables.test.ts` (new) | 18 tests: validator, reserved prefix, all 3 contexts, section-DIR columns, trace, doc |
| `src/services/__tests__/phase49fDirections.test.ts` (new) | 46 tests: converters, Verify, env map, F3/F4 helpers, per-direction recalculation, draft, update, commit, revision |
| `docs/PHASE_49F_RESULT.md` (new) | this report |

`src/modules/recorder/formula/index.ts` was **not** changed. It has no REC_ handling to copy, and
`TemplateShape` and `ResolveSource` are already exported.

Not touched: `firestore.rules`, `RecordingGrid.tsx`, `RecordEntryPage.tsx`,
`RecorderTemplateBuilderPage.tsx`, `useLiveRecalculation.ts`, `draftRecovery.ts`,
`recordCalculationTrace.ts`, `JobModal.tsx`, any PDF file, any existing test, any dependency, the dev
server, Firestore.

### Guards that still hold
- `recordColumnUnit.test.ts` (no `.unit` / `.unitMode` / `.unitChoices` / `.columnUnits` /
  `.unitSourceColumn` in evaluation-path files) passes. The new fields are `uucResolution` / `uucUnit`,
  and no new code in those files reads a `unit` field.
- `security.test.ts` (no dynamic code in the formula module) passes.
- Firestore never receives `undefined`. The new tests check every stored document, including the ones
  written inside a transaction, which the fake Firestore does not check by itself.

## Owner ruling during the session

**Task 4c ("copy uucResolution and uucUnit") vs 49B-D1.** Task 5 freezes the values a direction was
*evaluated with* into those same two fields. A literal copy would turn them into overrides on the
revision. Then a Job correction, for example a wrong resolution fixed after the first commit, would
never reach the revision of a direction record, and there would be no warning. A record without
directions does pick up the correction (49B-D1). **Ruling: copy only real overrides.** A direction's
value is copied only if it differs from the Job value frozen on the original
(`contextSnapshot.item.resolution` / `.unit`). Otherwise it is left blank, so the revision follows the
Job item. Two tests cover it: the corrected-Job flow end to end, and an override equal to the Job value.
That case can't be told apart after commit, so it is not copied.

## Things in the prompt that proved wrong

1. **Task 4c conflicted with owner decision 49B-D1** (above). The owner ruled.
2. **"`DIR_` becomes a reserved prefix … mirroring REC_" would break existing records if the
   evaluator mirrored it fully.** Before 49F a section could be named `DIR`, and 49A's C18 workaround
   even suggested DIR-named columns. If the evaluator intercepted every `DIR_` name, as it does every
   `REC_` name, any record pinned to such a version would stop evaluating. So the **evaluator and trace
   intercept only `DIR_IS_`**. A column key has exactly one underscore, so it can never look like
   `DIR_IS_x`. The **validator** still reserves the whole `DIR_` prefix and the section id `DIR`, so no
   new template can use them. A test proves a column `DIR_T` still resolves.
3. **"Done when: tests = baseline + new tests"** is off by one: the generated `'DIR'` case (see
   Baselines).
4. Minor reference drift, no effect: the pre-read `collectStandardIds(preRead.rows…)` is at `:730`, not
   `:732`. The conversion rules are read at `:750`, outside the cited `:759-770`. In the transaction the
   inspection gate runs after `environmentToEnvMap`, not together with the environment gate.
5. `index.ts` "find REC_ and copy its handling": there is none (49D found the same). Nothing to change.

## Choices the owner should know about

1. **How the record-level commit path stays as it was.** One statement changed. `evaluation` is empty
   when the template has directions, so the record-level rows and summary come out `[]` and `{}`.
   Otherwise the record-level code is as before. The per-direction evaluation repeats the record-level
   steps with a label prefix: drop unused rows, evaluate, one issue per failed cell or summary field.
   It is a separate copy so the no-direction lines stay untouched (Task 5). A future fix to that loop
   must be made in both places.
2. **Converters:** the record's own conversion snapshots now go through the same two helpers as each
   direction's (a pure move). That makes "converted exactly as the top-level ones" true by construction.
   The gate covers the read and write.
3. **Template documents now always store `directions: []`** when saved or published, like
   `recordInputs` and `environmentRounds`. Absent and `[]` mean the same thing.
4. **Messages.** No direction ticked:
   `No direction is ticked. Tick at least one of: 'Tension performed', 'Compression performed'.`
   It lists the labels of the `enabledBy` boxes, quoted like the other gate messages, each label once.
   A standard that cannot be loaded in a ticked direction is prefixed too:
   `Tension: A row references reference standard '…', which could not be loaded. …`
5. **A direction record stores `conversionSnapshots: {}` at record level.** Each direction holds its own.
6. **`contextSnapshot.item.resolution/unit` is frozen with the Job values, as today.** The values each
   direction actually used are in `directions[id].uucResolution/uucUnit`. The revision rule above
   compares the two.
7. **Overrides are used as typed.** A blank or all-space override falls back to the Job. A unit typed as
   `' kN'` reads as unknown (UUC_TO_N empty, so awaiting-input), the same as a Job unit typed that way
   today.
8. **Not asked for, so not built — please decide (49F2?):** a ticked direction with no points typed. It
   is evaluated over zero rows, exactly like today's record-level rule. A `col_*` summary field refuses
   it (`Tension: Summary SUMMARY_X: col_max(…) has no rows to work with yet.`). A template with no such
   summary field would commit that direction with no points. A one-line gate ("Tension: no calibration
   point entered") would close this.
9. **No two-directions-one-box rule.** Two directions may name the same `enabledBy` box; Task 2c did not
   ask to forbid it.
10. **Not in the Help modal, variable picker or FORMULA_REFERENCE.md**, as in 49D: those files are not on
    the touch list. `DIR_PATTERN_DOC` exists for them.

## What 49F2 must know

**Signatures to call**

```ts
// recorderTemplateValidation.ts
directionIds(template: Pick<RecorderTemplate, 'directions'>): string[]

// recordEnvironment.ts
enabledDirections(
  template: { directions?: TemplateDirection[] },
  recordInputs: Record<string, boolean | string> | undefined,
): TemplateDirection[]
effectiveDirectionUuc(
  jobItem: UucItemText,                                   // { uucResolution?, uucUnit? } from the Job item
  override: { uucResolution?: string; uucUnit?: string } | undefined,
): { uucResolution: string; uucUnit: string }
interface DirectionEnv { directionIds: string[]; current: string }
environmentToEnvMap(environment, reportUnit?, uuc?, rec?, direction?: DirectionEnv): Record<string, CellValue>

// recordRecalculation.ts
recalculateRecord(template, rows, environment, standards = {}, reportUnit?, uuc = {}, rec?,
                  direction?: DirectionEnv): RecordRecalculationResult

// calibrationRecordService.ts
updateDraftRecord(id, { directions?: Record<string, RecordDirectionData>, recordInputs?, environment?, … })
```

**Live recalculation, once per direction** (a draft):

```ts
const ids = directionIds(template);
for (const direction of template.directions ?? []) {
  const data = record.directions?.[direction.id] ?? { rows: [] };
  recalculateRecord(
    template, data.rows, record.environment, standards, data.reportUnit,
    effectiveDirectionUuc({ uucResolution: item.resolution, uucUnit: item.unit }, data), // the live Job item
    { checkboxIds: recordCheckboxIds(template), values: record.recordInputs },
    { directionIds: ids, current: direction.id },
  );
}
```

For a **committed** record, pass the frozen `{ uucResolution: data.uucResolution, uucUnit: data.uucUnit }`.
It is the value that was used, the same way the page uses `contextSnapshot.item` today.

**Saving.** `updateDraftRecord` **replaces the whole `directions` map**, like `rows`. To change one
direction, merge it locally first:
`{ ...record.directions, [id]: { ...record.directions[id], rows } }`. Leaving `directions` out leaves
them untouched. Undefined fields are dropped for you. When a direction box is ticked or unticked, send
`recordInputs` and the map in the same call, as 49E does for rounds.

**Rules already in place, so the screen must agree with them**
- Which grids count: `enabledDirections(template, record.recordInputs)`. An unticked direction keeps
  its rows in the draft and returns when ticked again (tested). Commit leaves it out.
- With no direction ticked, commit refuses. The Commit button should say so before the user presses it.
- The record-level `rows`, `summary` and `reportUnit` are not used for a direction template. Each
  direction needs its own reporting unit picker.
- A revision's override fields are blank where the original used the Job value (owner ruling).

**Places that only know the record-level rows today** (they show nothing for a direction record until
49F2 or later):
- `RecordEntryPage.tsx`: the grid, the trace call at `:480` (needs the direction argument and that
  direction's rows) and the load-time `trimDraftRows` (per direction if wanted).
- `useLiveRecalculation.ts`: pass the direction id as a **string** (freeze class).
- `RecorderTemplateBuilderPage.tsx`:
  - `EditableTemplate` must include `directions`, normalised to `[]` on load.
  - The formula bar's `TemplateShape` needs `directionIds`, or `DIR_IS_*` shows as unknown.
  - The Test Data preview needs a direction picker to feed `DIR_IS_*`.
  - Save through `updateTemplate(id, { directions })`.
- `draftRecovery.ts` (backs up record-level rows only), `recordCalculationTrace.ts`, and the PDF
  data resolver / record table (they read `record.rows` / `record.summary`).

## Owner checks (unchanged from the prompt)

Nothing on screen can create a template with directions until 49F2. Please check that existing records
and templates still open and recalculate as before: open one draft record, type a value, and the
formula columns update. (No dev server was running during this session, and the prompt says not to
start one, so I could not do this check.)
