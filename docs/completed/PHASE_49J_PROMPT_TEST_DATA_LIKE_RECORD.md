# Phase 49J — Test Data looks like the real record screen

## Model and effort
**Claude Opus 5.5 · Effort: High**
This is UI work that reuses components the live record page depends on (RecordInputsBlock,
EnvironmentBlock, DirectionPanel). The risk is changing the record page by accident, or making
Test Data save something. Test Data must stay a local preview that writes nothing.
**Stop, do not work around:** stop if reuse would change how the real record page looks or
behaves, or would need any Firestore write.

## Context for a fresh session
- Owner request (2026-10-11): the builder's **Test Data** tab is hard to fill in. It shows raw
  variable names in one long block (ENV_TEMP_R1…R16, REC_*, DIR_IN_*, "Preview as direction"). He
  wants it to look like the real record page so templates can be tried without publishing or
  creating fake jobs.
- Owner decisions (2026-10-11):
  - **D1** One panel per ticked direction, both at once, as on the record page. The
    "Preview as direction" dropdown goes.
  - **D2** Show the real labels (e.g. "Tension Run 1 start", "Customer requested reverse run 3′",
    "Zero after Run 1", column headings). Under each label, show its variable name small and grey
    (`ENV_TEMP_R1`, `REC_REV`, `DIR_IN_Z1`, `M_U1`).
  - **D3** Nothing is remembered. Leaving the page loses the typed values, as today.
- Verified anchors (read 2026-10-11):
  - `src/pages/RecorderTemplateBuilderPage.tsx:2261-2266`: the Test Data tab mounts
    `<MockupHarness template={fullDraftAsTemplate} />`. `MockupHarness` is at :2824. It keeps all
    state locally ("the harness saves nothing", :2832-2833). It builds its env in `run()` (:2926-2966),
    loads standards with `loadStandardOptions()` only when a `standard` column exists, and has
    "Preview as direction" at :3060.
  - `src/pages/RecordEntryPage.tsx`:
    - `RecordInputsBlock` (:142, not exported) is rendered at :1126.
    - The Temperature instrument picker is at :1144.
    - `<EnvironmentBlock …>` is at :1196.
    - A template with directions renders one `<DirectionPanel …>` per shown direction (:1293-1339),
      and its "no direction ticked" message is at :1297-1300.
    - A template without directions renders a single `<RecordingGrid>` (:1364).
  - `src/modules/recorder/components/DirectionPanel.tsx:73-114`: props include `recordId`,
    `recordStatus`, `jobResolution`, `jobUnit`, `standardsById`, `standardOptions` and
    `onPatch(directionId, patch, persist)`. Saving is done by the parent through `onPatch`.
- Template to try it with: `src/services/__tests__/fixtures/forceIso7500Template.ts`
  (`FORCE_TEMPLATE`). The values to expect are in `docs/completed/PHASE_49I_GUIDE_FORCE_TEMPLATE.md`
  step 10, proven by `phase49iForceTemplate.test.ts` case 5.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_49J_PROMPT_TEST_DATA_LIKE_RECORD.md — this file
  - src/pages/RecorderTemplateBuilderPage.tsx — the Test Data tab (:2240-2280) and MockupHarness (:2824-end)
  - src/pages/RecordEntryPage.tsx — RecordInputsBlock (:142-200) and the render :1120-1420
  - src/modules/recorder/components/DirectionPanel.tsx, EnvironmentBlock.tsx, RecordingGrid.tsx (props only)
  - src/services/__tests__/fixtures/forceIso7500Template.ts
  - docs/completed/PHASE_49I_GUIDE_FORCE_TEMPLATE.md step 10 (input values and expected screen values)
Do not survey anything else. Work only in C:\Users\seela\Desktop\LIMS-New on this PC.
Never use GitHub or any cloud copy. Do not commit, and do not ask the owner to commit.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui. Record counts with `npx vitest run` and `npx tsc --noEmit`.

## Task 1 — GATE: plan the reuse and list the tests it touches
Before editing anything, write into the RESULT draft:
  a. Which record-page parts the new Test Data reuses, and for each, any prop or change it needs.
     Anything added to a shared component must be optional, with a default that leaves the
     record page exactly as it is today (e.g. `showVariableNames?: boolean`, default false).
  b. How the reused parts get their "record" in Test Data: local React state only. Give
     recordId/recordStatus fixed stand-in values, and an onPatch that only updates that state.
     Confirm that no Firestore write function can be reached from Test Data.
  c. Every existing test that renders the Test Data tab or MockupHarness, by file and test name.
If (a) or (b) cannot be met, STOP and report.

## Task 2 — Build the new Test Data
Create src/modules/recorder/components/TestDataRecordPreview.tsx, and mount it in the Test Data tab
in place of MockupHarness. Leave MockupHarness and its export in the file, unused. Do not delete it
(a deletion needs the owner to see the diff first, CLAUDE.md RULE 2/6). List it in the RESULT as
dead code. Layout, top to bottom, the same order and look as RecordEntryPage:
  1. A small box "Job item (for testing)" holding Resolution and Unit. These stand in for the Job
     item, feed UUC_RES / UUC_TO_N, and are passed to DirectionPanel as jobResolution/jobUnit.
  2. Record inputs — the same RecordInputsBlock (export it, or move it unchanged into its own file
     and import it in both pages): checkbox labels, (required) marks, the Normal/Abnormal line.
  3. Temperature rounds — the same EnvironmentBlock, with the round labels and the rounds not
     needed (requiredWhen not met) hidden or greyed exactly as on the record page.
  4. With directions: one DirectionPanel per ticked direction (D1), each with its own reporting
     unit, resolution/unit override, direction inputs, standard picker, grid, summary and View
     calculation, and the same "Tick a direction above…" message when none is ticked. Without
     directions: the record page's single grid with its reporting-unit picker.
  Variable names (D2): small grey text under each round label (ENV_TEMP_Rn), checkbox label
  (REC_<ID>), direction input label (DIR_IN_<ID>) and column heading (<SECTION>_<COLUMN>). Show them
  ONLY in Test Data, through the optional prop from Task 1a.
  Values calculate live, as on the record page. There is no Save, Commit, sign-off, Temperature
  instrument picker or autosave. Nothing is stored (D3).

## Task 3 — Tests
New file src/pages/__tests__/phase49jTestDataRecordPreview.test.tsx, using FORCE_TEMPLATE with
loadStandardOptions mocked to the two Tensile equations of the 49I guide:
  - the labels "Tension Run 1 start", "Customer requested reverse run 3′" and "Zero after Run 1"
    appear, each with its grey variable name;
  - ticking TENS and COMP shows two direction panels, and unticking COMP leaves one;
  - with the 49I guide's step-10 inputs (Tension, 2 kN and 50 kN rows, Z1–Z3, R1–R8, kN / 0.01 / N,
    REV ticked), the screen shows the guide's values: F1 1.9996, Q1 0.0191, CLS 0.5, URES 0.0003,
    U 0.2013, CMC 0.21, REPU 0.21; FN 50, F0 0.06, CLS 2, LLV 0.001;
  - no Firestore write function (setDoc, updateDoc, addDoc, deleteDoc, writeBatch, runTransaction)
    is called while using Test Data;
  - the real RecordEntryPage shows NO grey variable names.
Existing tests: every existing test must still pass. A test listed in Task 1c that asserts the
OLD Test Data screen may be changed ONLY so that it finds the same thing on the new screen. Every
value it expects must stay the same. Put each changed test's full diff in the RESULT. Tests of
MockupHarness itself stay untouched (the component still exists).

## Task 4 — Report
Write docs/PHASE_49J_RESULT.md: pre-work output; the Task 1 plan; test and tsc counts before and
after; files changed with reasons; full diffs of any existing test changed; anything in this
prompt that proved wrong; and owner check steps (open "Force ISO 7500-1" → Test Data → type the
step-10 values → compare).

## Constraints
  - Touch only: the new component, the new test file, RecorderTemplateBuilderPage.tsx (mounting),
    RecordEntryPage.tsx (only to export or move RecordInputsBlock, with no behaviour change), the
    shared components in Task 1a (optional props only), existing tests per Task 3, and the RESULT.
    Anything else: stop and ask.
  - The record page must look and behave exactly as before. Its existing tests must pass unchanged.
  - Do NOT add dependencies. Handsontable stays on v12.
  - No Firestore, no dev server start/stop, no commit.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
- `docs/PHASE_49J_RESULT.md` shows the new tests green, existing tests green (any changed test
  shown in full diff, no value expectation changed), tsc 0 errors, and no Firestore write reachable
  from Test Data.
- You open "Force ISO 7500-1" → **Test Data**. It looks like the record page: record inputs with
  their labels, temperature rounds with names, one panel per ticked direction, and small grey
  variable names. Typing the 49I step-10 values shows the same numbers as before.
