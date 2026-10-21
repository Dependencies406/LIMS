# Phase 49D: Record-level inputs (inspection checks, 3′ flag) + equipment-type fallback

## Model and effort
**Claude Opus 5.5 · Effort: High**
This adds a new template field and a new record field, and both must survive every
Firestore converter, the publish snapshot, commit and revision. A field left out of one
converter is silently dropped, so effort stays High. It follows the UUC_ pattern 49B built
(`docs/completed/PHASE_49B_RESULT.md`). STOP if a needed change touches a file not named
here, `firestore.rules`, or `RecordingGrid.tsx`.

## Context for a fresh session
Plan: 49A audit (gap 9 = record-level inputs), 49B formula fixes, 49C Record button. This is
49D. 49E (temperature rounds) comes next. Verified by the planner on 2026-10-08:

- **Template shape:** `RecorderTemplate` (`src/types/index.ts:1022-1059`) has no per-record
  input fields. Firestore conversion is explicit, via `documentToTemplate` / `templateToDocument`
  (`src/services/recorderTemplateService.ts:101, 169`). Publish freezes `templateToDocument(...)`
  (`:409`).
- **Record shape:** `CalibrationRecord` (`src/types/index.ts:~1132-1232`) is converted by
  `documentToRecord` / `recordToDocument` (`src/services/calibrationRecordService.ts:252, 317`).
  `updateDraftRecord` (`:653-685`) only writes environment, rows, reportUnit and columnUnits.
  Draft creation is at `:598-645` and the revision copy at `:~1103-1115`.
- **Firestore rules:** draft → draft updates have no field restriction, and draft create only
  checks status (`firestore.rules:362-369`). Template writes are open to authenticated users
  (`:262-265`). **No rules change is needed.**
- **Record-scoped formula variables:** these come through the env map
  (`src/services/recordEnvironment.ts` `environmentToEnvMap`), with UUC_ added in 49B. Its
  callers are `recordRecalculation.ts`, `useLiveRecalculation.ts`, `RecordEntryPage.tsx` (the
  trace call) and `commitRecord`. The builder preview builds its own env map inline
  (`RecorderTemplateBuilderPage.tsx:~2620-2640`).
- **Guard:** `recordColumnUnit.test.ts` greps evaluation-path files for `.unit`, `.unitMode`,
  `.unitChoices` and `.columnUnits`, comments included. Do not write those tokens in
  recordEnvironment.ts, recordRecalculation.ts, useLiveRecalculation.ts, evaluator.ts or
  validator.ts.
- **Equipment-type bug (owner report, 2026-10-08):** pressing Record on an item fails with
  "Item … has no equipment type assigned" (`calibrationRecordService.ts:603-604`). The only
  thing that sets `Equipment.equipmentTypeId` is `handleEquipmentTypeNameChange`
  (`src/components/JobModal.tsx:1195-1206`), when someone types or picks the equipment-type
  name in the form. That lookup is `certificateNumberConfigService.getConfigByEquipmentName(name)`
  (`src/services/certificateNumberConfigService.ts:291-296`, exact-match on an active config's
  `name`). Items created any other way, or before that code, carry the name but no id.

**Owner decisions (2026-10-08):**
- **R1:** the template author defines the record-level inputs: checkboxes and text fields.
  For Force these are the six preliminary-inspection checks, "Customer requested
  reversibility (3′)", "Tension performed", "Compression performed", and a Note text field.
- **R2:** the technician fills them in the record, during calibration.
- **R3:** if any inspection check is not ticked, the machine is **Abnormal**. Work stops and
  the record must NOT commit. The template marks which checkboxes must be ticked to commit.
- **R4:** formulas can read a checkbox, so for example v shows "-" when 3′ was not requested.
- **R5 (equipment type):** pressing Record on an item must work when its name matches an
  equipment type, even if the id was never stored.

**Design (planner's decision, follow it):**
- Types:
  - `RecordInputField { id; label; type: 'checkbox' | 'text'; mustBeTicked?: boolean }`. The
    id follows the existing ID_PATTERN (`^[A-Z][A-Z0-9]*$`). `mustBeTicked` applies to
    checkboxes only.
  - `RecorderTemplate.recordInputs?: RecordInputField[]`: optional, absent ≡ `[]`, the same
    pattern as `reportBlocks`.
  - `CalibrationRecord.recordInputs?: Record<string, boolean | string>`: optional, absent ≡ `{}`.
- Formula variables: `REC_<ID>` for **checkboxes only**, 1 when ticked and 0 otherwise. A
  checkbox always has a value, so it is never awaiting-input. Text fields are not formula
  variables.
  - `REC_` becomes a reserved prefix, and `'REC'` joins RESERVED_SECTION_IDS (the same
    reasoning as UUC in 49B).
  - The validator accepts `REC_<ID>` only when `<ID>` is a checkbox in this template. It is
    valid in row, summary and block context, and supplied through the env map.
- Commit gate: for every `mustBeTicked` checkbox that is not ticked, add an issue
  `"Machine condition Abnormal: '<label>' is not ticked. This record cannot be committed."`
  to the existing issue list. Commit is then refused through the existing
  RecordNotCommittableError path.
- Revision copies `recordInputs` from the original, deep-copied like rows.
- **R5 fix:** in `createDraftRecord`, when `item.equipmentTypeId` is empty, resolve it with
  `getConfigByEquipmentName(item.name)` and use `config.id`.
  - Do not write anything back to the Job.
  - If nothing matches, throw: `"Item '<name>' has no equipment type. In the Job, choose the
    equipment type from the list (it must match a name in Certificate Number Manager)."`

## Prompt
```
Read first:
  - CLAUDE.md
  - docs/PHASE_49D_PROMPT_RECORD_INPUTS.md — this file
  - docs/completed/PHASE_49B_RESULT.md — the UUC_ pattern to mirror for REC_
  - src/types/index.ts (:1022-1059 RecorderTemplate, :1132-1232 CalibrationRecord)
  - src/services/recorderTemplateService.ts (:101-200 converters, :379-420 publish)
  - src/services/recorderTemplateValidation.ts (RESERVED_SECTION_IDS, validateStructure, verifyTemplate)
  - src/modules/recorder/formula/validator.ts, evaluator.ts, trace.ts, variableDocs.ts, index.ts
    (find UUC_ and copy its handling)
  - src/services/recordEnvironment.ts, recordRecalculation.ts,
    src/modules/recorder/hooks/useLiveRecalculation.ts
  - src/services/calibrationRecordService.ts (:252-340 converters, :598-645 create, :653-685
    updateDraftRecord, :693-920 commit, :1063-1130 revision)
  - src/services/certificateNumberConfigService.ts (:291-296)
  - src/pages/RecordEntryPage.tsx (state, :259-283 hook call, :377 trace, :780-800 EnvironmentBlock)
  - src/pages/RecorderTemplateBuilderPage.tsx (Settings tab ~:2260-2310; preview env ~:2620-2640)

## STOP GATE: FIRST, BEFORE ANYTHING ELSE
Run ONLY in Claude Code on the owner's PC, in C:\Users\seela\Desktop\LIMS-New. STOP,
change nothing, and reply "Wrong copy: run this in Claude Code on the PC folder
C:\Users\seela\Desktop\LIMS-New" if:
  - the working directory differs;
  - `git merge-base --is-ancestor 53d04b2 HEAD` fails;
  - docs/completed/PHASE_49C_RESULT.md is missing.
NEVER suggest or run commit, push, pull, clone, stash, branch checkout/switch, `git rm`,
a move to a cloud session, or any deploy. Do not touch Firestore. Work only in this folder.

## MANDATORY PRE-WORK
    git branch
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Expected branch: feature/trace-ui. The tree is NOT clean, and that is expected. Record the
baselines: `npm test` (expected 2570, 0 failing) and the error count of `npx tsc --noEmit`
(expected 0).

## Task 1: Equipment-type fallback (R5)
Apply the R5 fix in createDraftRecord exactly as designed. Keep the existing
"No active recorder template" error for an item whose type resolves but has no template.

## Task 2: Types, converters, validation
  a. Add RecordInputField, RecorderTemplate.recordInputs and CalibrationRecord.recordInputs.
  b. Add both fields to all four converters. A template or record without them must load
     exactly as before.
  c. verifyTemplate: record-input ids must match ID_PATTERN and be unique, labels must be
     non-empty, and mustBeTicked is allowed only on a checkbox. Add 'REC' to
     RESERVED_SECTION_IDS.
  d. Draft creation starts with `recordInputs: {}`. updateDraftRecord accepts `recordInputs`.
     Revision deep-copies it.

## Task 3: REC_ formula variables (R4)
Mirror UUC_: validator (reserved prefix; the name must be a checkbox id in the template, so
pass the checkbox ids in the template shape the way summaryFieldIds are passed), evaluator,
trace (record-scalar), variableDocs (one generic entry describing REC_<ID>), and the env map
(1 or 0 for every checkbox the template defines). Every caller from 49B passes the template's
checkbox ids and the record's values.
Live recalculation must re-run when a box is ticked. Pass a value that changes ONLY when
the inputs change: keep it in state, or memoize it, or pass a stable string key. Never a new
object every render; that is the freeze class.
Builder preview: one checkbox per template checkbox, feeding REC_ into its inline env.

## Task 4: Commit gate (R3)
In commitRecord, add the Abnormal issue for each unticked mustBeTicked checkbox, as designed.
A text field never blocks commit.

## Task 5: Screens
  a. Builder, Settings tab, below "Round count": a "Record inputs" list editor. Each field
     has: add, delete, label, id, type (checkbox/text), and a "must be ticked to commit"
     toggle that shows for checkboxes only. Follow the styling already used on that tab.
  b. RecordEntryPage, directly above <EnvironmentBlock> (:788): a block "Record inputs /
     ข้อมูลประจำใบบันทึก". It shows each checkbox and text field in template order.
     - Mark mustBeTicked boxes visibly (e.g. a red "required" note).
     - Show a status line: "Machine condition: Normal" when every mustBeTicked box is ticked,
       otherwise "Abnormal: cannot commit".
     - Save through updateDraftRecord the same way environment changes are saved.
     - Read-only when the record is not a draft. Show nothing when the template has no
       record inputs.

## Task 6: Tests (NEW files only) and report
New test files covering at least:
  - the R5 fallback: name matches → draft created with config.id; no match → the new message;
  - converters round-trip recordInputs on both template and record; old docs without them
    still load;
  - verifyTemplate rules from Task 2c;
  - REC_X = 1 or 0 in a row formula and in a summary field; REC_ for an unknown or text id is a
    validation issue; `"-" if REC_REV == 0 else 1` gives "-" when unticked;
  - commit refused with the Abnormal message when a mustBeTicked box is unticked; it commits
    when ticked; a text field never blocks;
  - a revision copies recordInputs.
Write docs/PHASE_49D_RESULT.md with: pre-work output; tests and tsc errors before and after;
every file changed with file:line and a one-line reason; anything in this prompt that proved
wrong; and the owner's checks below, unchanged.

## Constraints
  - Touch ONLY the files named in "Read first", plus src/types/index.ts, the new test files
    and docs/PHASE_49D_RESULT.md. Anything else: stop and ask.
  - Do NOT touch firestore.rules, RecordingGrid.tsx, EnvironmentBlock.tsx, JobModal.tsx or
    forceUnits.ts. Environment rounds are 49E; leave roundCount behaviour alone.
  - Do NOT modify existing tests. If one fails, STOP and report it with the reason, as in 49B.
  - Do NOT add dependencies. Do not start or stop the dev server.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
`docs/PHASE_49D_RESULT.md` shows tests = baseline + new tests, 0 failing, and tsc 0 errors.
Then the owner checks on the dev server:
1. Press **Record** on the job item that failed before ("has no equipment type"). It opens,
   or it shows the new message telling you which name to fix in the Job.
2. **Template builder → Settings → Record inputs:** add 2 checkboxes, `INSP1` "No cracks"
   (must be ticked) and `REV` "Customer requested 3′" (not required), and a text field
   `NOTE` "Note". Add a formula column `"-" if REC_REV == 0 else 1`. Use **Verify** (not
   Publish) and **Evaluate** in Test Data. The column shows "-", then **1** after ticking REV.
3. Publish that test template, then open a test record. The block appears above
   Environment. With INSP1 unticked it shows **Abnormal: cannot commit**, and Commit is refused
   with the "Machine condition Abnormal" message. Tick it and the status shows **Normal**.
