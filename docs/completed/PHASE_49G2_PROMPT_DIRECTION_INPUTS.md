# Phase 49G2: Residual-zero inputs per direction (DIR_IN_<ID>)

## Model and effort
**Claude Opus 5.5 · Effort: High**
Every part copies a pattern that is already in place: REC_ (49D), DIR_IS_ (49F) and the
direction panel's override boxes (49F2). The risk is a silent one. If a blank box is read as 0,
f0 comes out wrong with no error, so Task 1 pins "blank is never 0" before any screen work.
STOP if an existing test fails, or if a needed change touches a file not named here,
`firestore.rules` or any PDF file.

## Context for a fresh session
Previous: `docs/completed/PHASE_49F_RESULT.md`, `PHASE_49F2_RESULT.md`, `PHASE_49G_RESULT.md`.
Status: `docs/PHASE_49_STATUS.md`. Verified by the planner on 2026-10-10 from
`C:\Users\seela\Desktop\LIMS-New` (branch feature/trace-ui, HEAD 53d04b2 plus uncommitted work):

- `TemplateDirection` is at `src/types/index.ts:1050`, `RecorderTemplate.directions?` at `:1121`,
  `RecordDirectionData` at `:1209-1229` and `CalibrationRecord.directions?` at `:1297`.
- `environmentToEnvMap(environment, reportUnit?, uuc?, rec?, direction?)` is at
  `src/services/recordEnvironment.ts:146-174` and adds `DIR_IS_<id>` from `DirectionEnv
  { directionIds; current }` (`:180-183`). `parseUucResolution` is at `:274` (it refuses 0 and
  negatives, so it is NOT the right parser for a zero reading).
- `recalculateRecord` (`src/services/recordRecalculation.ts:70-76`) passes `direction` straight
  through to the env map, so it needs no change if `DirectionEnv` carries the new values.
- **Evaluator:** the `DIR_IS_` branch is at `src/modules/recorder/formula/evaluator.ts:440-455`. It
  intercepts only `DIR_IS_`, because a column key has exactly one underscore. A missing key there is
  invalid-computation.
- **Validator:** the `DIR_` branch is at `validator.ts:449-467`. The whole `DIR_` prefix is
  reserved, and `TemplateShape.directionIds?` is at `:81-85`.
- **Trace:** `failedLeaf` maps `DIR_IS_` to `'dir'` at `trace.ts:520`.
- **Template validation:** `validateDirections` is at `recorderTemplateValidation.ts:162-184`,
  `directionIds()` at `:187` and `buildTemplateShape` at `:497-514`. The custom-function shape is
  at `:531-539`.
- **Template converters:** `recorderTemplateService.ts:129` (read, normalised to `[]`), `:202`
  (write) and `:376` (`updateTemplate`, the builder's Save. 49D found that a field missing here is
  silently dropped on every Save).
- **Record:**
  - The direction converters are at `calibrationRecordService.ts:225-254` (undefined fields are
    never written).
  - `directionsForRevision` is at `:271-288`.
  - `evaluateDirectionsForCommit` is at `:373-463`: the env map at `:412-419`, the F5 check at
    `:424-429` and the frozen result at `:453-460`.
  - Commit reads the pinned snapshot as RAW data (`:1050`), so read a new template field there with
    `?? []`.
- **Screens:**
  - `DirectionPanel.tsx`: the hook call is at `:145-158`, the re-run effect at `:164-167` (four
    primitive deps), the trace env at `:205-211` and the override boxes at `:274-306` (local per
    keystroke, saved on blur).
  - `RecordEntryPage.tsx:702-717` `handleDirectionPatch` merges a patch and removes undefined
    fields. Save Draft, Commit and autosave already send the whole `directions` map.
  - `useLiveRecalculation.ts:208-209` holds `directionIdsKey` and `currentDirection` (strings,
    freeze class). The env is built inside `recalc` (`:228-238`), and the deps are at `:248`.
- **Builder:**
  - `EditableTemplate` is at `RecorderTemplateBuilderPage.tsx:95`, and load normalises at `:631`.
  - The Directions card is at `:2479-2553`.
  - Test Data: the direction choice is at `:2839-2846`, `DIR_IS_` goes into the inline env at
    `:2900-2904`, and the "Preview as direction" select is at `:2997-3008`.

**Owner decisions (2026-10-10):**
- Residual zero is read after each of Run 1, 2 and 3: 3 values per direction, typed into separate
  boxes, not as a grid row.
- **G2-1: in a ticked direction, a blank residual-zero box blocks commit.** The record must not
  commit with any box empty.
- A blank box is "not read yet". It is never 0. A typed `0` is a real reading.

**Design (planner's decision, follow it):**
- **Name: `DIR_IN_<ID>`, not `DIN_<ID>`.** This is the same reason 49F gave for `DIR_IS_`. A
  template published before a new reserved section id could have section `DIN` with column `Z1`,
  whose key `DIN_Z1` would collide. `DIR_IN_<ID>` has two underscores, so it can never be a column
  key, and the validator already reserves `DIR_`. No new reserved section id is added.
- **Template:**
  - Add `RecorderTemplate.directionInputs?: DirectionInputField[]` with
    `DirectionInputField { id; label }`. Absent and `[]` mean the same thing.
  - It is one list, shown in every direction. In the Force template it will be Z1–Z3,
    "Zero after Run 1/2/3".
- **Record:** add `RecordDirectionData.inputs?: Record<string, string>`, the text typed per input
  id, kept exactly as typed. A blank box is an absent key.
- **Parsing:** write one exported helper in `recordEnvironment.ts`,
  `parseDirectionInput(text): number | null`. It trims the text, then applies `Number()`, and
  returns a finite number, otherwise `null`. **Blank gives `null`, never 0.** `'0'` gives 0 and
  negatives are allowed. Every reader uses it: the env map, commit and Test Data.
- **Env:** add `DirectionEnv.inputs?: { ids: string[]; values?: Record<string, string> }`. When it
  is given, `DIR_IN_<id>` = `parseDirectionInput(values[id])` for every declared id. A `null` value
  reaches the formula as awaiting-input. Without `inputs`, the map is exactly what it is today.
- **Commit (G2-1):**
  - For each enabled direction, before the F5 check, check each declared input in template order.
  - Blank: `<direction label>: <input label> has no value.`
  - Text that does not parse: `<direction label>: <input label> is not a number.`
  - `<input label>` is the trimmed label, or the id if the label is blank.
  - The committed direction stores `inputs` (declared ids only, as typed), and only when the
    template has direction inputs.
- **Revision:** `directionsForRevision` copies `inputs` (a plain string map, one spread).

## Prompt
```
Read first:
  - CLAUDE.md
  - docs/PHASE_49G2_PROMPT_DIRECTION_INPUTS.md (this file)
  - src/types/index.ts (:1040-1125, :1200-1300)
  - src/services/recordEnvironment.ts
  - src/services/recorderTemplateValidation.ts (:140-190, :495-540)
  - src/services/recorderTemplateService.ts (:120-205, :370-380)
  - src/modules/recorder/formula/validator.ts (:75-90, :440-470), evaluator.ts (:425-460),
    trace.ts (:310-320, :455-465, :510-530)
  - src/services/calibrationRecordService.ts (:220-290, :370-465, :1040-1130, :1460-1490)
  - src/modules/recorder/hooks/useLiveRecalculation.ts (:180-250)
  - src/modules/recorder/components/DirectionPanel.tsx
  - src/pages/RecorderTemplateBuilderPage.tsx (:90-96, :625-635, :2475-2555, :2835-2910,
    :2990-3010)
  - src/pages/RecordEntryPage.tsx (:690-720, :1185-1222): read only, see Constraints

## STOP GATE: FIRST, BEFORE ANYTHING ELSE
Run ONLY in Claude Code on the owner's PC, in C:\Users\seela\Desktop\LIMS-New. STOP,
change nothing, and reply "Wrong copy: run this in Claude Code on the PC folder
C:\Users\seela\Desktop\LIMS-New" if:
  - the working directory differs;
  - `git merge-base --is-ancestor 53d04b2 HEAD` fails;
  - docs/completed/PHASE_49G_RESULT.md is missing.
NEVER suggest or run commit, push, pull, clone, stash, branch checkout/switch, `git rm`,
a move to a cloud session, or any deploy. Do not touch Firestore. Work only in this folder.

## MANDATORY PRE-WORK
    git branch
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Expected branch: feature/trace-ui. The tree is NOT clean, and that is expected. Record the
baselines: `npm test` (49G left 2831, 0 failing) and the error count of `npx tsc --noEmit`
(expected 0). Record the SHA-256 of src/services/__tests__/phase49fNoDirectionsGate.test.ts.

## Task 1 (GATE): types, parser, env map, commit. Tests before any screen work
  a. Types (both new fields optional), `parseDirectionInput`, `DirectionEnv.inputs` and the env
     map, as designed.
  b. Template: read/write/updateTemplate for `directionInputs`. In `verifyTemplate`, add
     `validateDirectionInputs`:
       - ID_PATTERN and unique ids;
       - a non-empty label;
       - inputs with no direction give one issue: "Direction inputs need at least one direction."
     Add `directionInputIds(template)` next to `directionIds()`, and
     `TemplateShape.directionInputIds?` (optional), filled in buildTemplateShape and the
     custom-function shape.
  c. Record: the direction converters (read/write `inputs`, never undefined), the commit check
     and freeze, and the revision copy, as designed. The commit env passes `inputs` from the
     raw snapshot (`snapshot.directionInputs ?? []`).
  d. A NEW test file proving:
       - `parseDirectionInput`: '' / '  ' / undefined / 'abc' give null; '0' gives 0;
         '-0.02' gives -0.02; ' 0.01 ' gives 0.01.
       - The env map with `inputs` has DIR_IN_Z1..Z3, and a blank one is null, never 0.
         Without `inputs`, the key list is identical to today.
       - Commit, on a template with Z1–Z3 "Zero after Run 1/2/3" and directions T/C:
           - Z2 blank in ticked Tension is refused with exactly
             `Tension: Zero after Run 2 has no value.`;
           - 'x' gives `... is not a number.`;
           - unticked Compression with blank zeros is NOT checked;
           - all filled (one of them '0') commits and stores `inputs` as typed.
       - A direction template WITHOUT directionInputs: the committed direction document has no
         `inputs` key, and the issue lists are unchanged.
       - The revision copies `inputs`; editing the copy does not change the original.
       - verifyTemplate: duplicate id, blank label, and inputs without directions.
Nothing else starts until this file and the 49F gate (unedited, same SHA-256) are green.

## Task 2: Formula language
  - **Validator:** in the existing `DIR_` branch, `DIR_IN_<ID>` is valid in row, summary and
    block context when <ID> is in `directionInputIds`. Otherwise:
    `'<name>' is not a direction input in this template.` plus the closest suggestion. Keep
    every existing DIR_ message word for word.
  - **Evaluator:** a `DIR_IN_` branch next to `DIR_IS_`, reading the env map and using the
    `'dir'` source. A missing key is invalid-computation:
    `'<name>' is not a direction input in this template.` A null is read as empty (awaiting-input).
  - **Trace:** `failedLeaf` maps `DIR_IN_` to `'dir'` too.
  - **Tests (NEW file):** validator in all 3 contexts; evaluation with a value, a 0, and a
    blank (awaiting-input); `recalculateRecord` gives a different DIR_IN_Z1 for T and C; and the
    trace of a cell that reads DIR_IN_Z1.

## Task 3: Record screen
  - **useLiveRecalculation:** one more optional string param after `currentDirection`,
    `directionInputsKey` (e.g. `JSON.stringify` of `[id, text]` pairs in template order), turned
    into `DirectionEnv.inputs` inside `recalc` and added to the deps. With it unset, the hook
    behaves exactly as today.
  - **DirectionPanel:**
       - When the template has directionInputs, show one number-style text box per input
         (label, `DIR_IN_<ID>` in grey) between the Resolution/Unit line and the grid.
       - Typing patches `inputs` locally (persist false). A blank box removes its key. Blur saves
         (persist true), the same as the override boxes.
       - A box whose text does not parse gets a red border and the text "not a number".
       - Read-only once committed, showing the frozen text.
       - Pass the key to the hook, add it to the re-run effect's deps, and pass `inputs` into
         the View-calculation env.
  - RecordEntryPage should need NO change (the panel reads `template`; the map already flows
    through `handleDirectionPatch`, autosave, Save Draft, Commit and Restore). If that proves
    false, STOP and report what is missing.
  - **Tests (NEW file):** typing in Tension's Z1 saves only `directions.T.inputs.Z1`; a blank
    removes the key; the formula column reads it; committed shows read-only; and a template
    without directionInputs renders no boxes.

## Task 4: Builder
  - `directionInputs` in `EditableTemplate`, normalised to `[]` on load.
  - A "Direction inputs" list directly below the directions list, inside the Directions card:
    ID (upper-cased), Label, `DIR_IN_<ID>` in grey, Delete, "+ Add direction input".
  - Test Data: next to "Preview as direction", one text box per input, labelled `DIR_IN_<ID>`.
    The value goes into the inline env through `parseDirectionInput`.
  - **Tests (NEW file):** add, edit, delete; Save carries directionInputs; Verify sees an unsaved
    input; Test Data feeds DIR_IN_.

## Task 5: Report
Write docs/PHASE_49G2_RESULT.md with:
  - the pre-work output;
  - tests and tsc errors before and after (reconcile the counts);
  - the Task 1 gate result and the 49F gate SHA-256 before and after;
  - every file changed, with file:line and a one-line reason;
  - anything in this prompt that proved wrong;
  - the owner's checks below, unchanged.

## Constraints
  - Touch ONLY the files in "Read first" (RecordEntryPage.tsx is read only), plus new test
    files and docs/PHASE_49G2_RESULT.md. Anything else: stop and ask.
  - Do NOT touch recordRecalculation.ts, recorderTemplateMockup.ts, recordCalculationTrace.ts,
    RecordingGrid.tsx, draftRecovery.ts, useDraftAutosave.ts, FormulaHelpModal.tsx,
    formulaSuggestions.ts, formulaVariableList.ts, docs/FORMULA_REFERENCE.md, any PDF file or
    firestore.rules.
  - Not in this phase: the f0 formula itself (49I), standards on the certificate (49H),
    printing, unit conversion, help/autocomplete text, a Commit-button hint for blank zeros.
  - Do NOT modify existing tests. If one fails, STOP and report it with the reason.
  - Do NOT add dependencies. Do not start or stop the dev server.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
`docs/PHASE_49G2_RESULT.md` shows:
- tests = baseline + new tests, 0 failing;
- existing tests unedited, including the 49F gate (same SHA-256);
- tsc 0 errors;
- the Task 1 gate green.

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
