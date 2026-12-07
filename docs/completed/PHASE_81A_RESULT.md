# Phase 81A — Result: template impact class (pure code)

Date: 2026-11-26. Branch `feature/trace-ui` at f78d7d6. Nothing committed, nothing deployed (V143).

## 1. Pre-work

```
git branch            → * feature/trace-ui (also: claude/phase-75-email-code-login-5aad3b [worktree], feature/analysis-module,
                         feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master,
                         recovery-before-20251128-113145, recovery/20251128-115142)
git rev-parse --short HEAD → f78d7d6
git worktree list
  C:/Users/seela/Desktop/LIMS-New                                                     f78d7d6 [feature/trace-ui]
  C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]
git status --short | Measure-Object -Line → 82
node.exe processes
  9304   "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev
  34512  "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
```

As expected: branch, HEAD, 82 lines, the two worktrees. The vite process runs from
`C:\Users\seela\Desktop\LIMS-New`; nothing runs from LIMS-New-Backup. The worktree was not touched.
After this phase `git status --short` has 85 lines: the 82 + the two new source files + this RESULT.

## 2. Baseline (before any change)

| Run | Result | Exit |
|---|---|---|
| `npx vitest run --reporter=dot` | 313 files / 5650 tests passed, 0 failed (373 s) | 0 |
| `npx tsc --noEmit` | no errors | 0 |

Matches the last full run (80K2: 313 / 5650). No file needed a run alone.
Note: the baseline `tsc` ran after the 6-minute test run, by which time `templateImpact.ts` may already have
existed; it was clean either way (it also type-checks clean on its own, see 7).

## 3. Gate

### 3a. Field inventory — every declared property is covered

Rows refer to the Task 2 rule table. "key" = the list's match key (not compared as a field; a changed key is a
removal plus an addition).

| Type (src/types/index.ts) | Property | Rule row |
|---|---|---|
| RecorderTemplate :1178 | id | top: ignored |
| | name | top: cosmetic |
| | description | top: cosmetic |
| | equipmentTypeId | top: structural |
| | equipmentTypeIds | top: structural |
| | roundCount | top: structural |
| | defaultRowCount | top: structural |
| | allowRowAdd | top: structural |
| | recordNumberFormat | top: cosmetic (whole object) |
| | sections | sections (by id) |
| | summaryFields | summaryFields (by id) |
| | customFunctions | customFunctions (by name) |
| | reportBlocks | reportBlocks (by id) |
| | recordInputs | recordInputs (by id) |
| | environmentRounds | environmentRounds (by index) |
| | directions | directions (by id) |
| | directionInputs | directionInputs (by id) |
| | standardCategories | top: structural |
| | recordStandards | recordStandards (presence structural; by id) |
| | status, version, createdAt, updatedAt, createdBy, updatedBy | top: ignored |
| NumberFormat :605 | notation, decimals | inside `numberFormat` (columns, summary fields, block columns): compared as one value, cosmetic |
| CustomFunction :612 | name | customFunctions: key |
| | params | customFunctions: computational |
| | expression | customFunctions: computational |
| RecordColumn :620 | id | sections.columns: key |
| | label, numberFormat, partOfWork | sections.columns: cosmetic |
| | order, choices | sections.columns: structural |
| | type | sections.columns: computational if either side 'formula', else structural |
| | expression, preInput, unitMode, unit, unitChoices, unitSourceColumn, conversionEnabled, conversionSourceUnit | sections.columns: computational |
| RecordSection :976 | id | sections: key |
| | label | sections: cosmetic |
| | order | sections: structural |
| | columns | sections.columns (by id) |
| SummaryField :985 | id | summaryFields: key |
| | label, numberFormat, warning | summaryFields: cosmetic |
| | type, expression | summaryFields: computational |
| ReportBlockColumn :1019 | id | reportBlocks.columns: key |
| | label, numberFormat | reportBlocks.columns: cosmetic |
| | order, choices | reportBlocks.columns: structural |
| | type | reportBlocks.columns: computational if either side 'formula', else structural |
| | expression, preInput | reportBlocks.columns: computational |
| ReportBlock :1052 | id | reportBlocks: key |
| | label, text | reportBlocks: cosmetic |
| | order, kind, defaultRowCount | reportBlocks: structural |
| | columns | reportBlocks.columns (by id) |
| RecordNumberFormat :1078 | parts, separator, includeYear, yearDigits, numberPadding, resetPolicy | top `recordNumberFormat`: cosmetic, any sub-key |
| RecordInputField :1093 | id | recordInputs: key |
| | label | recordInputs: cosmetic |
| | type, mustBeTicked | recordInputs: structural |
| EnvironmentRoundSetting :1110 | label | environmentRounds: cosmetic |
| | requiredWhen | environmentRounds: structural |
| TemplateDirection :1127 | id | directions: key |
| | label | directions: cosmetic |
| | enabledBy | directions: structural |
| DirectionInputField :1146 | id | directionInputs: key |
| | label | directionInputs: cosmetic |
| RecordStandardSetting :1158 | id | recordStandards: key |
| | label | recordStandards: cosmetic |
| | categories | recordStandards: structural |

No uncovered property. The code enforces this at compile time: each rule set is a mapped type over the
interface's keys (`Rules<RecordColumn, 'id'>` etc., `TOP_RULES: { [K in keyof RecorderTemplate]-?: … }`), so a
missing or extra property is a tsc error.

### 3b. Order — cannot change a calculated value (in a publishable template)

- `order` is never read by a calculation: a search for `.order` / `evaluationOrder` / `sort(` in
  `src/modules/recorder/formula` (tests excluded) and `src/services/recorderTemplateMockup.ts` finds only
  `evaluationOrder` and two text-edit sorts in `trace.ts` (:645, :760, string positions in a trace, not columns).
- How the evaluation order is built: `evaluateMockup` lists the formula columns in array order of sections and
  columns (`recorderTemplateMockup.ts:353-357`), and `validateColumnFormulas` (`validator.ts:916-955`) adds an
  edge for every `Identifier` that names another formula column (:933-941), then `topologicalSort` (:944-947,
  :973-1009, depth-first) puts every dependency before its dependents. Each row then evaluates the columns in
  that order (`recorderTemplateMockup.ts:465-484`), writing each value into `rowData` before the next
  (:477). A formula reads only typed cells, env, the row's standard, the pre-row summaries (computed before
  the rows, :398-422) and the formula columns it names, which are already computed. So the array position of a
  section or column only changes the order of columns that do not depend on each other: no value changes.
  Report-block columns use the same function (:551).
- The one case where position matters: with a dependency loop, `topologicalSort` stops at the loop (:1003-1006)
  and returns a partial order whose contents depend on array position. Such a template cannot be published:
  `verifyTemplate` runs `validateColumnFormulas` and keeps its issues (`recorderTemplateValidation.ts:628-629`),
  and publish throws `TemplateNotPublishableError` on any issue (`recorderTemplateService.ts:504-506`). A
  published snapshot therefore never has a loop. Gate passes.

### 3c. Decimals — no calculation reads a value rounded by `numberFormat`

- `numberFormat` appears nowhere under `src/modules/recorder/formula` nor in `src/services/recorderTemplateMockup.ts`
  (search: no matches in either).
- `recordingGridDocument.ts:718-722`: converted values are kept at full precision and the column's existing
  `numberFormat` "rounds it at display time"; :738-748 turns the format into a TREB grid display format
  (`numberFormatToTrebFormat`), i.e. a cell format, not a stored value. The type comment agrees:
  `types/index.ts:601-604` "Stored values are always full precision; rounding happens only when rendered".
- Gate passes. Limit: the grid/TREB internals beyond these lines were not read.

## 4. Files created

| Path | Lines | Bytes | LF only |
|---|---|---|---|
| src/services/templateVerification/templateImpact.ts | 625 | 22272 | yes (0 CR) |
| src/services/__tests__/phase81aTemplateImpact.test.ts | 664 | 40700 | yes (0 CR) |
| docs/PHASE_81A_RESULT.md | (this file) | | yes |

No other file changed. Nothing imports `templateImpact.ts` outside the new test.

## 5. Exported API (as written)

```ts
export type ImpactClass = 'cosmetic' | 'structural' | 'computational';
export interface TemplateChange { path: string; before: unknown; after: unknown; impact: ImpactClass; rule: string; }
export interface TemplateDiff { impact: ImpactClass | 'none'; changes: TemplateChange[]; }
export function diffTemplates(verified: unknown, current: unknown): TemplateDiff;
export interface VerificationRecordSummary {
  version: number; correctionNo: number; status: TemplateVerificationStatus; snapshotJson: string;
}
export type RevalidationState =
  | { kind: 'neverVerified' }
  | { kind: 'verified'; verifiedVersion: number; verifiedCorrectionNo: number }
  | { kind: 'covered' | 'recommended' | 'required'; verifiedVersion: number; verifiedCorrectionNo: number; diff: TemplateDiff };
export function revalidationState(
  latestVersion: number, latestSnapshot: RecorderTemplate, records: VerificationRecordSummary[],
): RevalidationState;
```

Imports are types only (`RecorderTemplate` and nested types from `'../../types'`, `TemplateVerificationStatus`
from `'../../types/templateVerification'`). No Firebase, React, Date.now, Math.random, Intl, toLocale*.
String sorting uses code-unit comparison (`<`), not `localeCompare`.

## 6. Tests (114, all passing; no .skip, no .only)

| Group | `it(` / it.each | Tests |
|---|---|---|
| a. fixture vs own clone | 1 it.each × 3 fixtures | 3 |
| b. fixture vs JSON round trip (+ undefined key = absent) | 1 it.each × 3 + 1 | 4 |
| c. key order reversed → none (+ array order still counts) | 2 | 2 |
| d. one per rule-table property (57 rows) + 7 ignored top-level keys | 2 it.each (57 + 7) | 64 |
| e. added / removed (formula/number column, summary, function, section+formula column, section removed, table block, text block, block column, 5 other lists, changed id, item order) | 13 + 1 it.each × 5 | 18 |
| f. column type number→text / number→formula | 2 | 2 |
| g. unknown key: top, column, environment round (sorted after named keys) | 3 | 3 |
| h. duplicate id: column (current side), custom function (verified side) | 2 | 2 |
| i. absent recordStandards vs [] (both directions) | 2 | 2 |
| j. overall impact is the highest class | 3 | 3 |
| k. revalidationState (9 cases listed in the prompt) | 9 | 9 |
| l. inputs not mutated (diffTemplates, revalidationState) | 2 | 2 |

Run alone: 1 file / 114 tests passed. The test file is outside the project tsconfig (tests are excluded); it
was type-checked separately with a scratchpad tsconfig that includes only it: exit 0.

## 7. Final checks

| Run | Result | Exit |
|---|---|---|
| `npx vitest run --reporter=dot` (whole suite) | 314 files / 5764 tests passed, 0 failed (479 s) | 0 |
| `npx tsc --noEmit` | no errors | 0 |

314 / 5764 = baseline 313 / 5650 + the new file (1 / 114). No failures, so no file was run alone.
`git status --short` after the phase: 85 lines (82 + 3 new files).

`npm run build` not run: both source files are new and nothing in the app imports them (as the prompt says).

## 8. Choices this prompt did not decide, and what I found wrong

### Choices made
1. **Absent vs present for a list other than `recordStandards`** (e.g. `directions` absent vs `[]`): the table
   names no class, so it falls to the highest: one change at the list path, computational, rule
   "list absent vs present". In real data this cannot happen for the lists `documentToTemplate` normalises to
   `[]` (`recorderTemplateService.ts:142-157`).
2. **`recordStandards` absent vs `[X]`**: the presence change (structural) AND one "record standard added" change
   per item. Absent vs `[]`: the presence change only (test i).
3. **Duplicate ids in two identical lists**: no change. "duplicate id" is emitted only when the list differs —
   otherwise a template that has not changed at all would not be 'none'.
4. **Malformed input** (diffTemplates takes `unknown`): a list field that is not an array → one change,
   computational, "not a list"; a list item that is not an object or whose key is not a string → one change for
   the list, computational, "invalid list item"; a non-object template → one change at path `""`, computational,
   "not an object".
5. **`numberFormat` is compared as one value** (like `recordNumberFormat`), never descended into; otherwise
   `notation`/`decimals` would count as unknown fields and contradict "numberFormat → cosmetic".
6. Equality details: `Date` compares by time (Date vs ISO string is unequal — no coercion); NaN equals NaN.
7. `before`/`after` are the input values themselves (references, not copies).
8. Rule strings: name, description, record number format, equipment type, equipment types, round count,
   default row count, allow row add, standard categories, label, order, number format, part of work, choices,
   column type, formula expression, pre-input value, unit mode, unit, unit choices, unit source column,
   conversion enabled, conversion source unit, warning, summary type, function parameters, block text,
   block kind, record input type, must be ticked, required when, enabled by, "<noun> added/removed" (section,
   column, formula column, summary field, custom function, report block, record input, environment round,
   direction, direction input, record standard), record standards absent vs present, list absent vs present,
   unknown field, duplicate id, not a list, invalid list item, not an object.
9. Error text on a bad snapshot: "The approved Template Verification of version N, correction C has a snapshot
   that is not valid JSON: <parser message>".
10. `revalidationState` takes the newest approved record by highest version then correctionNo as stated, even if
    its version is above `latestVersion` (should not exist; not filtered).
11. The compile-time completeness check (mapped types) means a future phase that adds a property to any of these
    types must classify it here before tsc passes. Intended, but it will surprise whoever adds the field.
12. Reads outside the "Read first" list, all narrow, to check stated facts and answer the gate:
    `recorderTemplateMockup.ts:330-489` (where `evaluationOrder` is used — needed for 1b), `validator.ts:994-1009`
    (rest of the sort), `recorderTemplateService.ts:118-169` and a search for `documentToTemplate(` / `validat`,
    `recorderTemplateValidation.ts:615-640`, `verificationRecord.ts:180-204`, and the three fixture files (needed
    for Task 3; their shape was printed with a scratchpad script). Every stated fact checked held:
    documentToTemplate :123/:128/:142-160/:163-164, version snapshot read through it (:270),
    `snapshotJson = JSON.stringify(template)` at verificationRecord.ts:195, record fields :56/:57/:60/:62,
    status type :31, fixture exports and lines, all 14 type line numbers.

### What I found wrong or doubtful (planner to decide; the code follows the table)
A. **Report block `text` is classed cosmetic, but a text block holds calculations.** The fixtures' text blocks
   contain expressions evaluated at commit, e.g. `{FIXED(SUMMARY_F0, 3)}` and
   `{NUMTEXT(SUMMARY_F0CLSN) if SUMMARY_F0CLSN < 99 else "N/A"}` (forceIso7500Rev3Template.ts, DF0/DF0CLS).
   Editing such a text can change printed results (rounding, conditions) and the list page would still say
   "covered". This is the strongest finding; it needs an owner ruling (e.g. text → computational, or computational
   only when the `{…}` parts differ).
B. **The "known flaky" list names deleted tests**: `phase79dCorrections` and `phase80dPlatformValidationField`
   are deleted in the working tree (`git status`: ` D src/services/__tests__/phase79dCorrections.test.tsx`,
   ` D …/phase80dPlatformValidationField.test.tsx`).
C. **Task 1b said "From validator.ts"**, but validator.ts only builds the order; it is consumed in
   `recorderTemplateMockup.ts`, which had to be read to answer. The partial-order-on-a-loop case (3b) is only
   safe because publish refuses a loop.
D. **Array position is invisible to the diff** for lists matched by key. Sections and columns have an `order`
   field, but `summaryFields`, `customFunctions`, `recordInputs`, `directions`, `directionInputs` and
   `recordStandards` have none, so their array position is presumably their display order: a reorder reports
   'none'. Not checked what the screens/PDF use. (Also not checked: whether a SUMMARY_ loop is refused at publish;
   post-row summaries use the same sort over array position.)
E. **Over-classification**: the type comments say `unitMode`, `unit`, `unitChoices`, `unitSourceColumn` are labels
   that no evaluation path may read (`types/index.ts:667-676`), and `conversionEnabled`/`conversionSourceUnit` are
   display-only (:700-710). The table makes them computational, so a header-unit edit says "required". Safe side;
   `conversionEnabled` does change printed values, so computational is defensible for it.
F. **`partOfWork` cosmetic**: Phase 80C introduced it for the verification's parts of work; if it decides which
   columns a Template Verification checks, cosmetic is too low. Not verified (outside the reads allowed).
G. **`numberFormat` cosmetic** changes the decimals of reported results on the record/certificate, even though no
   calculation reads it (3c). Owner ruling stands; noted only.
H. Minor: the Context says the arrays are normalised at `:142-158`; the last normalised line is :157 (:158 is a
   comment).
