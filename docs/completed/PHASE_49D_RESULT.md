# Phase 49D — Result: built, all tests pass

**Date:** 2026-10-08 · **Branch:** `feature/trace-ui` · **HEAD:** 53d04b2 · Nothing committed or deployed.

All six tasks are built. The full suite passes and tsc reports 0 errors. One prompt detail
conflicted with an existing test (the R5 message). The owner ruled on it during the session:
the word **"assigned"** was added to the message. No existing test was edited.

---

## Pre-work output

| Check | Result |
|---|---|
| Working directory | `C:\Users\seela\Desktop\LIMS-New` |
| `git merge-base --is-ancestor 53d04b2 HEAD` | exit 0 (passes) |
| `docs/completed/PHASE_49C_RESULT.md` | present |
| `git branch` | `* feature/trace-ui` (also: feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git worktree list` | one worktree only: `C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]` |
| `git status --short` line count | 106 before (110 after: `types/index.ts` and `recorderTemplateService.ts` newly modified, plus 2 new test files) |
| node.exe processes | The dev server **is running from this folder**: `npm run dev` (PID 6028) → `C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (PID 14940). The rest are the PDF MCP server (`@modelcontextprotocol/server-pdf --stdio`). |

## Baselines

| | Before | After |
|---|---|---|
| `npm test` (vitest run) | 139 files / 2570 tests, all passing | 141 files / **2628 tests, 0 failing** |
| `npx tsc --noEmit` errors | 0 | **0** |

The counts reconcile: 2570 + 16 (`phase49dRecVariables.test.ts`) + 41 (`phase49dRecordInputs.test.ts`) = 2627.
The extra 1 comes from an existing **generated** test. `templateIdRename.test.ts` runs
`it.each(RESERVED_SECTION_IDS)`, so adding `'REC'` adds one case. 49B saw the same thing with `'UUC'`.

Vite serves both edited pages (`RecordEntryPage.tsx`, `RecorderTemplateBuilderPage.tsx`) with HTTP 200
and the browser console shows no errors. The app redirects to `/login`, so the on-screen checks below
need the owner's sign-in.

---

## Files changed (file:line, one-line reason)

| File:line | Reason |
|---|---|
| `src/types/index.ts:1016` | `RecordInputField { id; label; type: 'checkbox' \| 'text'; mustBeTicked? }` |
| `src/types/index.ts:1072` | `RecorderTemplate.recordInputs?: RecordInputField[]` (absent ≡ `[]`) |
| `src/types/index.ts:1204` | `CalibrationRecord.recordInputs?: Record<string, boolean \| string>` (absent ≡ `{}`) |
| `src/services/recorderTemplateService.ts:125` | `documentToTemplate`: normalise to `[]` on read |
| `src/services/recorderTemplateService.ts:192` | `templateToDocument`: write it. This is also what `publishTemplate` freezes into the version snapshot |
| `src/services/recorderTemplateService.ts:364` | `updateTemplate`: copy `recordInputs` (the builder's Save goes through here; see "Prompt errors" 2) |
| `src/services/recorderTemplateValidation.ts:35` | `'REC'` added to `RESERVED_SECTION_IDS` |
| `src/services/recorderTemplateValidation.ts:143, :153-174` | `validateRecordInputs`: ID_PATTERN, unique ids, non-empty label, `mustBeTicked` only on a checkbox |
| `src/services/recorderTemplateValidation.ts:177` | `recordCheckboxIds(template)`: the checkbox ids, in template order (shared by every caller) |
| `src/services/recorderTemplateValidation.ts:241, :266` | the checkbox ids passed into the template shape (and to custom-function validation) |
| `src/modules/recorder/formula/validator.ts:78` | `TemplateShape.recordCheckboxIds?` (optional, so older shapes still compile) |
| `src/modules/recorder/formula/validator.ts:178, :189` | `REC_` is a reserved prefix, with its own message sentence (same approach as `UUC_`) |
| `src/modules/recorder/formula/validator.ts:402-416` | `REC_<ID>` is valid in row, summary and block context only when `<ID>` is a checkbox; suggests the closest one |
| `src/modules/recorder/formula/evaluator.ts:192, :419-428` | new `'rec'` resolve source; resolved from the env map; a missing key is invalid-computation |
| `src/modules/recorder/formula/trace.ts:458, :517` | `'rec'` traced as `record-scalar`, the same as UUC_ and REPORT_TO_N |
| `src/modules/recorder/formula/variableDocs.ts:291` | `REC_PATTERN_DOC`: one generic `REC_{ID}` entry, en + th |
| `src/services/recordEnvironment.ts:91, :103-107` | `environmentToEnvMap(..., rec?)`: `REC_<id>` = 1 when ticked (`=== true`), else 0, for every template checkbox |
| `src/services/recordEnvironment.ts:116-143` | `RecordInputEnv`; `tickedCheckboxKey` / `valuesFromTickedKey` (a stable string for hook dependencies) |
| `src/services/recordRecalculation.ts:60-66` | `recalculateRecord(..., rec?)`; when it is omitted, every template checkbox reads 0 |
| `src/modules/recorder/hooks/useLiveRecalculation.ts:200, :226, :236` | new string param `tickedRecordInputs`; values rebuilt inside `recalc`; the string is in the deps |
| `src/services/calibrationRecordService.ts:43, :607-620` | Task 1 (R5): name fallback through `getConfigByEquipmentName(item.name)` → `config.id`; nothing is written to the Job |
| `src/services/calibrationRecordService.ts:272, :342` | record converters read and write `recordInputs` |
| `src/services/calibrationRecordService.ts:646` | a new draft starts with `recordInputs: {}` |
| `src/services/calibrationRecordService.ts:672, :692` | `updateDraftRecord` accepts `recordInputs` |
| `src/services/calibrationRecordService.ts:831-844` | commit: REC_ in the env map; one Abnormal issue per unticked `mustBeTicked` checkbox, through the existing `RecordNotCommittableError` |
| `src/services/calibrationRecordService.ts:1185` | `createRevision` copies `recordInputs` (values are primitives, so one spread is a full copy) |
| `src/pages/RecordEntryPage.tsx:120-184` | `RecordInputsBlock` (inline, because a new component file is not on the touch list) |
| `src/pages/RecordEntryPage.tsx:339-358` | memoised checkbox ids; the `tickedRecordInputs` string passed to the hook |
| `src/pages/RecordEntryPage.tsx:458` | the trace call passes the checkbox ids and values |
| `src/pages/RecordEntryPage.tsx:538-543` | re-run effect keyed on `tickedRecordInputs` (same pattern as UUC) |
| `src/pages/RecordEntryPage.tsx:563, :606-628, :734` | save via `updateDraftRecord`: a checkbox on change, a text field on blur; Save Draft and Commit also send them |
| `src/pages/RecordEntryPage.tsx:911-917` | the block is placed directly above `<EnvironmentBlock>` |
| `src/pages/RecorderTemplateBuilderPage.tsx:93, :624` | `EditableTemplate` includes `recordInputs`; normalised to `[]` on load |
| `src/pages/RecorderTemplateBuilderPage.tsx:2306-2378` | Settings tab: the "Record inputs" editor (add, delete, label, id, type, "Must be ticked to commit" for checkboxes only) |
| `src/pages/RecorderTemplateBuilderPage.tsx:2716-2720, :2804-2810` | preview: one checkbox per template checkbox, feeding `REC_<ID>` into the inline env |
| `src/modules/recorder/formula/__tests__/phase49dRecVariables.test.ts` (new) | 16 tests: validator, reserved prefix, evaluation in all 3 contexts, trace, doc |
| `src/services/__tests__/phase49dRecordInputs.test.ts` (new) | 41 tests: R5, converters, verifyTemplate, env map, rows and summaries, commit gate, revision |
| `docs/PHASE_49D_RESULT.md` (new) | this report |

`src/modules/recorder/formula/index.ts` was **not** changed. UUC_'s only export there is the
`UUC_VARIABLES` list, and REC_ has no fixed list. `TemplateShape` is already exported.

Not touched: `firestore.rules`, `RecordingGrid.tsx`, `EnvironmentBlock.tsx`, `JobModal.tsx`,
`forceUnits.ts`, any existing test, any dependency, the dev server, Firestore. `roundCount`
behaviour is unchanged.

### Guards that still hold
- `recordColumnUnit.test.ts` (no `.unit` / `.unitMode` / `.unitChoices` / `.columnUnits` in
  evaluation-path files) passes. No new code or comment writes those tokens.
- Freeze class: the hook receives a **string** (`'INSP1,REV'`) that only changes when a box is
  ticked or unticked. The checkbox-id list is `useMemo`'d on `state.template`. No object is built
  per render.

## Choices the owner should know about

- **Placement of the builder editor.** "Round count" sits inside the 3-column settings grid, so
  "Record inputs" is its own card **directly below that settings card**. It is not wedged inside
  the grid.
- **Text fields save on blur**, not per keystroke, so typing a note does not run one Firestore
  transaction per key. Save Draft and Commit also send the current inputs, so a note typed and
  immediately followed by Commit is not lost.
- **Only `true` counts as ticked.** A missing value, `false`, or a string reads as 0, and as unticked
  for the commit gate. A draft that never touched its inputs therefore cannot commit when the template
  has a required box. That is R3 as written.
- **A REC_ name missing from the env map** (only possible if a caller forgets to pass the template's
  checkboxes) is *invalid-computation*, the same as an unknown REPORT_/UUC_ name. It is never 0.
- **Revision copies `reportUnit`?** No. `createRevision` didn't copy `reportUnit` or `columnUnits`
  before this phase either. I left that alone, since it is out of scope. Just flagging it.
- **Not in the Help modal or variable picker.** As in 49B, `FormulaHelpModal.tsx` and
  `formulaVariableList.ts` are outside this phase. `REC_PATTERN_DOC` exists for them to use later.
- **The R5 lookup is exact-match on the active config's `name`** (existing
  `getConfigByEquipmentName`, which trims only the item name). An inactive config never matches,
  and a test pins this.

## Things in the prompt that proved wrong

1. **The R5 message conflicts with an existing test.** `calibrationRecordService.test.ts:208` asserts
   `/no equipment type assigned/`. The prompt's message ("…has no equipment type. In the Job…")
   doesn't match it. I confirmed this by running the file: 1 failed, 87 passed. **Owner ruling (in
   session): add "assigned".** The shipped message is:
   `Item '<name>' has no equipment type assigned. In the Job, choose the equipment type from the list (it must match a name in Certificate Number Manager).`
   The existing test passes unedited.
2. **"Add both fields to all four converters" misses a fifth write path.** `updateTemplate`
   (`recorderTemplateService.ts:~343-364`) copies fields one by one and is what the builder's **Save**
   calls. Without line 364, record inputs would save on create but be **silently dropped on every
   builder Save**. That is exactly the failure the prompt warns about. Added. A test covers it.
3. **"Draft creation is at `:598-645`"** and the other line numbers matched closely enough. However,
   `commitRecord` reads the pinned snapshot as **raw document data** (`versionData.snapshot`), not
   through `documentToTemplate`. So the `[]` normalisation does not apply there. The gate reads
   `snapshot.recordInputs ?? []`, which handles versions published before 49D.
4. **`index.ts` "find UUC_ and copy its handling"**: nothing there applies to REC_ (see above).

## Owner checks (unchanged from the prompt)

1. Press **Record** on the job item that failed before ("has no equipment type"). It opens,
   or it shows the new message telling you which name to fix in the Job.
2. **Template builder → Settings → Record inputs:** add 2 checkboxes, `INSP1` "No cracks"
   (must be ticked) and `REV` "Customer requested 3′" (not required), and a text field
   `NOTE` "Note". Add a formula column `"-" if REC_REV == 0 else 1`. Use **Verify** (not
   Publish) and **Evaluate** in Test Data. The column shows "-", then **1** after ticking REV.
3. Publish that test template, then open a test record. The block appears above
   Environment. With INSP1 unticked it shows **Abnormal: cannot commit**, and Commit is refused
   with the "Machine condition Abnormal" message. Tick it and the status shows **Normal**.

> Note for check 1: the message now reads "…has no equipment type **assigned**. In the Job, …".
> Note for check 2: the preview evaluates on the **Evaluate** button, so press it again after
> ticking REV. The REC_ checkboxes appear in the Test Data row next to UUC_RES / UUC_TO_N.
