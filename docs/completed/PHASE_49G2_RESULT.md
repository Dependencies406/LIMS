# Phase 49G2 Result: Residual-zero inputs per direction (DIR_IN_<ID>)

**Date:** 2026-10-10 · **Branch:** feature/trace-ui (HEAD 53d04b2 plus uncommitted work) ·
**Folder:** C:\Users\seela\Desktop\LIMS-New · **Status:** built, all tests green, **uncommitted, not deployed**.

## Stop gate and pre-work

| Check | Result |
|---|---|
| Working directory | `C:\Users\seela\Desktop\LIMS-New` ✓ |
| `git merge-base --is-ancestor 53d04b2 HEAD` | exit 0 ✓ |
| `docs/completed/PHASE_49G_RESULT.md` | present ✓ |
| `git branch` | `* feature/trace-ui` (also analysis-module, calculation-trace, ci-test-gate, data-recorder, master, two recovery branches) |
| `git worktree list` | one worktree only: `C:/Users/seela/Desktop/LIMS-New 53d04b2 [feature/trace-ui]` |
| `git status --short \| Measure-Object -Line` | 152 before → 156 after (the 4 new test files; every edited source file was already modified or untracked) |
| node processes | Vite dev server PID 17072, `node ...\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (npm run dev PID 9104), so it serves this folder. The others are MCP PDF-viewer servers. Dev server not started or stopped. |

## Tests and tsc

| | Before | After |
|---|---|---|
| Test files | 153 passed | 157 passed |
| Tests | 2831 passed, 0 failing | **2907 passed, 0 failing** |
| `npx tsc --noEmit` errors | 0 | **0** |

Reconciliation: 2907 = 2831 + 32 (Task 1) + 25 (Task 2) + 8 (Task 3) + 11 (Task 4).
157 = 153 + 4 new files. No existing test file was edited.

## Task 1 gate and the 49F gate

- `src/services/__tests__/phase49g2DirectionInputs.test.ts`: **32/32 green** before any screen work
  started. A full run straight after Task 1 gave 154 files / 2863 tests, all green.
- `phase49fNoDirectionsGate.test.ts` SHA-256:
  - before: `579A3A1748167BF5F82F636B956E488AE989DB90BC4455F57F7852DF9815A4BE`
  - after: `579A3A1748167BF5F82F636B956E488AE989DB90BC4455F57F7852DF9815A4BE` (unchanged, 14/14 green)
- Two expectations in the new Task 1 file were wrong on my first run. I had left
  `conversionSnapshots`, which commit always adds to a direction, out of the expected key
  lists. I fixed the test, not the code. In Task 2, one expectation missed the validator's usual
  "Did you mean" suggestion. Also fixed in the test.

## Files changed

### Source

| File:line | Reason |
|---|---|
| `src/types/index.ts:1069` | New `DirectionInputField { id; label }`. |
| `src/types/index.ts:1140` | `RecorderTemplate.directionInputs?` (optional; absent = `[]`). |
| `src/types/index.ts:1250` | `RecordDirectionData.inputs?: Record<string, string>`: text as typed; blank = absent key. |
| `src/services/recordEnvironment.ts:204` | `parseDirectionInput`: trim, `Number()`, finite or `null`. Blank is `null`, never 0; `'0'` is 0; negatives allowed. |
| `src/services/recordEnvironment.ts:171, :194` | `DirectionEnv.inputs?`. When given, adds `DIR_IN_<id>` for each declared id. Without it, the map is exactly as before. |
| `src/services/recordEnvironment.ts:277, :282` | `directionInputsKey` / `directionInputsFromKey`: the stable string for the hook (freeze class), mirroring `tickedCheckboxKey` / `valuesFromTickedKey`. |
| `src/services/recorderTemplateValidation.ts:152, :200` | `validateDirectionInputs` in `verifyTemplate`: ID_PATTERN, unique ids, a non-empty label, and one issue "Direction inputs need at least one direction." |
| `src/services/recorderTemplateValidation.ts:223` | `directionInputIds(template)` next to `directionIds()`. |
| `src/services/recorderTemplateValidation.ts:548, :577` | `directionInputIds` filled in `buildTemplateShape` and the custom-function shape. |
| `src/services/recorderTemplateValidation.ts:237` | **Not in the prompt:** `'DIR_IN_'` added to `RECORD_SCOPED_PREFIXES` (see "What proved wrong"). |
| `src/services/recorderTemplateService.ts:131, :207, :382` | `directionInputs`: read (normalised to `[]`), write (frozen into the published snapshot) and `updateTemplate` (the builder's Save). |
| `src/services/calibrationRecordService.ts:230, :247` | Direction converters read and write `inputs`, never as `undefined`. |
| `src/services/calibrationRecordService.ts:290` | `directionsForRevision` copies `inputs` with one spread. |
| `src/services/calibrationRecordService.ts:406–445` | Commit check (G2-1): for each ticked direction, before F5, in template order: `<dir>: <input> has no value.` / `<dir>: <input> is not a number.`. The env gets `inputs` from the raw snapshot (`snapshot.directionInputs ?? []`). |
| `src/services/calibrationRecordService.ts:495, :504` | The frozen direction stores `inputs` (declared ids only, as typed), and only when the template has direction inputs. |
| `src/modules/recorder/formula/validator.ts:91` | `TemplateShape.directionInputIds?`. |
| `src/modules/recorder/formula/validator.ts:463` | `DIR_IN_<ID>` is valid in every context when declared; otherwise `'<name>' is not a direction input in this template.` plus the closest suggestion. Every existing DIR_ message is unchanged. |
| `src/modules/recorder/formula/evaluator.ts:463` | `DIR_IN_` branch next to `DIR_IS_`, using the `'dir'` source. A missing key is invalid-computation; `null` gives awaiting-input. Doc comment at `:91`. |
| `src/modules/recorder/formula/trace.ts:521` | `failedLeaf` maps `DIR_IN_` to `'dir'`. Doc comment at `:317`. |
| `src/modules/recorder/hooks/useLiveRecalculation.ts:216, :247, :259` | Optional `directionInputsKey` param after `currentDirection`, turned into `DirectionEnv.inputs` inside `recalc` and added to the deps. Unset, the hook behaves as before. |
| `src/modules/recorder/components/DirectionPanel.tsx:157–186` | Builds the key, passes it to the hook and adds it to the re-run effect's deps. |
| `src/modules/recorder/components/DirectionPanel.tsx:233` | `inputs` passed into the View-calculation env. |
| `src/modules/recorder/components/DirectionPanel.tsx:276, :345` | One text box per input between the Resolution/Unit line and the grid. A keystroke is local and blur saves. A blank box removes its key, and an empty map removes `inputs`. Red border and "not a number" for text that does not parse. Read-only frozen text once committed. |
| `src/pages/RecorderTemplateBuilderPage.tsx:96, :634` | `directionInputs` in `EditableTemplate`, normalised to `[]` on load. |
| `src/pages/RecorderTemplateBuilderPage.tsx:2499, :2564` | "Direction inputs" list inside the Directions card, below the directions: ID (upper-cased), Label, `DIR_IN_<ID>` in grey, Delete, "+ Add direction input". |
| `src/pages/RecorderTemplateBuilderPage.tsx:2900, :2963` | Test Data: one box per input next to "Preview as direction", fed through `parseDirectionInput`. |

**RecordEntryPage.tsx: no change needed.** I confirmed it by reading the code. `handleDirectionPatch`
(:702) merges the patch and removes undefined fields. `latestDirections` (:687) spreads each
direction, so `inputs` survives. Autosave (:560), Save Draft (:630), Commit (:897) and Restore
(:881) all send the whole map. The real-page tests in Task 3 exercise this path.

### New test files

| File | Tests | Covers |
|---|---|---|
| `src/services/__tests__/phase49g2DirectionInputs.test.ts` | 32 | Task 1 gate: parser, env map, template converters, verifyTemplate, record converters, commit (G2-1), template without inputs unchanged, revision |
| `src/services/__tests__/phase49g2DirInVariables.test.ts` | 25 | Task 2: validator ×3 contexts, evaluation (value / 0 / blank), `recalculateRecord` T vs C, trace (expression and record cell), row-visible summary |
| `src/pages/__tests__/phase49g2RecordDirectionInputs.test.tsx` | 8 | Task 3 on the real RecordEntryPage |
| `src/pages/__tests__/phase49g2BuilderDirectionInputs.test.tsx` | 11 | Task 4 on the real builder page and MockupHarness |

### Not touched

recordRecalculation.ts, recorderTemplateMockup.ts, recordCalculationTrace.ts, RecordingGrid.tsx,
draftRecovery.ts, useDraftAutosave.ts, FormulaHelpModal.tsx, formulaSuggestions.ts,
formulaVariableList.ts, docs/FORMULA_REFERENCE.md, every PDF file, and firestore.rules. The
records rules do not inspect direction sub-fields, so no rules change was needed.

## What in the prompt proved wrong or incomplete

I checked every file:line reference in "Context for a fresh session" against the code. All of
them were accurate. Three things were missing or inexact:

1. **Missed a third place that lists the record-scoped prefixes.**
   - Where: `RECORD_SCOPED_PREFIXES` in `recorderTemplateValidation.ts` (Phase 49G's row-visible
     summary analysis) lists `DIR_IS_`. The prompt did not mention it.
   - Effect without a change: a summary field reading `DIR_IN_*` would be judged not
     row-visible. Its reason would also wrongly say "is not a typed column or a record value".
   - What I did: added `'DIR_IN_'`, since it is one value per direction, known before any row, the
     same as `DIR_IS_`. The file is in "Read first", so this stayed inside the allowed files. A
     test pins it: `rowVisibleSummaryIds` gives `['ZSUM']` for a summary reading only `DIR_IN_*`.
   - Why it matters: 49I's f0 will probably compute something from the zeros in a summary and
     read it in a row formula, which needs this.
2. **Owner check 1, "the column shows awaiting input".**
   - In the builder's Test Data table, a formula column that is awaiting input shows **`…`**
     (grey), with the message as a tooltip. The words "awaiting input" appear only for summary
     fields there.
   - The check below is copied unchanged as required. When you clear Z2, expect `…`, and hovering
     it shows "DIR_IN_Z2 has no value yet."
3. **Help and autocomplete do not know `DIR_IN_` yet.** The prompt put these out of scope:
   `variableDocs.ts`, `formulaSuggestions.ts`, `FormulaHelpModal.tsx` and
   `docs/FORMULA_REFERENCE.md` are all untouched. The formula help and autocomplete in the builder
   will not list `DIR_IN_Z1` etc. Verify and evaluation do accept them.

Other notes:
- Typing blank removes the key only when the box is exactly empty. A box holding only spaces
  keeps its text. Commit treats it as "has no value", and the env map reads it as `null`. A
  Task 1 test pins this.
- A committed direction stores only the declared ids. A stray key from an older draft is
  dropped. A Task 1 test pins this too.

## Owner checks (unchanged from the prompt)

Then the owner checks on the dev server.
**Do not commit a record with complete data. A successful commit takes a real certificate
number.**
1. **Template builder → template "test":**
   - In the Directions card, add direction inputs `Z1` "Zero after Run 1", `Z2` "Zero after
     Run 2" and `Z3` "Zero after Run 3".
   - Add a formula column `DIR_IN_Z1 + DIR_IN_Z2 + DIR_IN_Z3`. Press **Verify**: no issues.
   - In Test Data, type Z1 = 0.1, Z2 = 0, Z3 = 0.2 and press **Evaluate**: the column shows
     **0.3**.
   - Clear Z2 and press **Evaluate** again: the column shows awaiting input, not 0.1+0.2.
   - Publish.
2. Open a **new** record for a Compression Testing Machine item. Tick TENS and COMP.
   - Each panel shows the three Zero boxes above its grid.
   - Type Tension Z1 = 0.1 and Compression Z1 = 0.5. Reload the page: each value is still in its
     own direction.
   - Type `abc` in a box: it shows "not a number". Clear it again.
3. Leave Tension Z2 blank and press **Commit**. It is refused, and the list includes
   **"Tension: Zero after Run 2 has no value."**
4. Open an existing record from a template without directions: it looks and calculates as
   before.
