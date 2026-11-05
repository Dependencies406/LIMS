# Phase 61A — Displacement standards: mm output unit, standard picker by category, manufacturer frozen

## Model and effort
**Claude Opus 5.5 · Effort: High**
Edits to files with many existing callers and tests (equation type, template converters, commit
snapshots). The hard part is keeping Force byte-identical: every new field is optional and absent
means "exactly as today". STOP rather than work around it if: any EXISTING test fails or would need
editing; `npx tsc --noEmit` reports an error in a file not named below; or the Task 1 grep finds a
place that copies template fields that is not in the list.

## Context for a fresh session
Governing documents: `docs/CROSSHEAD_E2309_SPEC.md` (§1, §2, §7, §10) and
`docs/completed/PHASE_60_RESULT.md` (items C, D, F and the split in §3). ADR-013/014/021 for standards.
Baseline from Phase 60: **233 test files, 4004 tests, all pass**. Last commit `b0a48b8`, branch
`feature/trace-ui`.

**Problem.** The Crosshead Displacement template (later phases) needs two displacement standards,
CAL-DMN-001 and CAL-DMN-002, whose conversion equation outputs **mm**. Today:
1. An equation's Output Unit can only be a force unit, so "mm" is impossible from the UI and would
   be flagged "not a known force unit".
2. A row's standard picker offers every reference standard of every category, so a Crosshead row
   could pick a Force load cell (and the reverse).
3. ASTM E2309 15.1.5 needs the manufacturer on the certificate, but the manufacturer is not frozen
   into the record at commit, so it cannot be printed reproducibly (printing is Phase 61B).

**Owner decisions (2026-10-22/23).**
- Output unit `mm` only (no other length units).
- A template may restrict its standard picker to equipment categories. Crosshead = DMN only,
  Force = FRC only. Ticking FRC on the Force template is done later by the owner in the Builder
  (this phase changes NO template data). Not ticked = every reference standard, exactly as today.
- Freezing the manufacturer at commit is approved for ALL new records, Force included (one extra
  stored key; nothing printed changes in this phase).

**Verified anchors (read by planner 2026-10-22/23). Locate each by CONTENT and report the lines you find.**
- `src/services/forceUnits.ts` (1,406 B): `FORCE_UNIT_TO_NEWTONS` :19-24, `FORCE_UNITS` :26,
  `isForceUnit` :28-30, `forceUnitToNewtons` :39-42.
- `src/types/index.ts` (70,792 B): `ForceUnit` :725; `ConversionEquation.outputUnit: ForceUnit` :765
  (comment "The force unit the polynomial produces"); `ReferenceStandardSnapshot` ~:799-851
  (`traceability?`, `serialNumber?` near :846-847); `EnvironmentInstrumentSnapshot` :859-868;
  `RecorderTemplate` :1120, optional fields `directions?`, `directionInputs?` ~:1167-1179;
  `EquipmentRecord.category: string` :1506 (AAA code, e.g. FRC, TMP) and `manufacturer: string` :1507.
- `src/services/referenceStandardVariables.ts` (25,881 B): `variables.STD_TO_N = forceUnitToNewtons(...)` :301
  (null for mm — correct, leave it); `toStandardSnapshot` ~:349-393 (`traceability` written only when
  typed, pattern to copy); `checkOutputUnitRecognised` :567-575.
- `src/pages/equipment/EquipmentDetailPage.tsx` (138,723 B): `equationWarnings` :1520-1527 calls
  `checkOutputUnitRecognised`; Output Unit `<select>` :1940-1952 lists `FORCE_UNITS` plus a legacy
  option "(not a known force unit)" when the value is not a force unit.
- `src/services/referenceStandardOptions.ts` (13,553 B): `loadStandardOptions` ~:115-137 (filters
  `isReferenceStandard` only); `checkOptionWarnings` ~:195-226 (range check silently skips a
  non-force unit — leave it).
- Callers of `loadStandardOptions` (the three picker sources): `src/pages/RecordEntryPage.tsx:327`
  (draft only, template = `version.snapshot`); `src/modules/recorder/components/TestDataRecordPreview.tsx:180`;
  `src/pages/RecorderTemplateBuilderPage.tsx:2984` (test-data harness).
- `src/services/equipmentControlService.ts:136-145` `EQUIPMENT_CATEGORIES` (FRC, TMP, PRS, DMN, EXP,
  ELC, MSS, VBR) — reuse it, do not copy it.
- Template field copy sites (pattern = `directionInputs`): `src/services/recorderTemplateService.ts`
  (39,184 B) read normalisation :134, `templateToDocument` (frozen at publish) :212, `updateTemplate`
  :435, plus `createRevision` (unverified line); `src/pages/RecorderTemplateBuilderPage.tsx`
  (181,525 B) `EditableTemplate` Pick :94-99, load :652; `scripts/importRecorderTemplate.ts`
  (14,989 B) :179.
- Builder settings card: "Technician may add rows" switch ~:2374-2381 of `RecorderTemplateBuilderPage.tsx`.
- `src/services/certificateStandards.ts` (6,081 B) `toEnvironmentInstrumentSnapshot` :49-64 (writes a
  key only when typed). `src/services/calibrationRecordService.ts` (93,446 B) `standardSnapshotToDocument`
  :78-85 drops undefined; read-back of `environmentInstrument` spreads the stored doc :1058-1065.
- Test pattern to copy: `src/services/__tests__/phase49dRecordInputs.test.ts` ("recordInputs survive
  every converter", firebase mock :21).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_61A_PROMPT_DISPLACEMENT_STANDARDS.md — this file (anchors are in its Context)
  - docs/CROSSHEAD_E2309_SPEC.md — §1, §2, §7, §10 only
  - the files named in Task 2–4, ONLY around the anchors given
  - src/services/__tests__/phase49dRecordInputs.test.ts — the mock setup and the converter tests
Do not survey anything else. Do not redraw the map; this prompt supplies it.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui
Work ONLY in C:\Users\seela\Desktop\LIMS-New. Never move work to GitHub or any cloud
copy. Do not commit, do not push, do not deploy; do not require a clean tree.

## Task 1 — Gate (nothing else starts until this passes)
1. `npm test` — record files / tests / pass (expect 233 / 4004 / all).
2. `npx tsc --noEmit` — record result.
3. Confirm the anchors in Context. If any is materially different, STOP and report.
4. Run (excluding __tests__): `git grep -n "directionInputs" -- src scripts`
   List every hit. Every place that COPIES or NORMALISES template fields gets the new
   field in Task 3. If a copy site exists that is not in the Context list, add it to
   your list and say so; if it is in a file not named in this prompt, STOP and ask.
5. Run: `git grep -n "toEnvironmentInstrumentSnapshot\|toStandardSnapshot" -- src` and,
   among existing tests, find any that compare a whole snapshot (toEqual) built from an
   equipment fixture that HAS a manufacturer. If one exists, Task 4 would break it:
   STOP and report the test name; do not edit it.

## Task 2 — Output unit mm
- `types/index.ts`: add `export type LengthUnit = 'mm';` next to `ForceUnit`; change
  `ConversionEquation.outputUnit` to `ForceUnit | LengthUnit` and fix its comment.
  Do NOT change `reportUnit` (:1277, :1356) or any other ForceUnit use.
- `forceUnits.ts`: add `LENGTH_UNITS: LengthUnit[] = ['mm']` and `isLengthUnit(value)`.
  Do not touch the newton table or `forceUnitToNewtons` (mm must stay null there).
- `referenceStandardVariables.ts` `checkOutputUnitRecognised`: also return null when the
  unit is a length unit. Keep the existing message text byte-identical.
- `EquipmentDetailPage.tsx` Output Unit select: after the force units, add the length
  units (e.g. an `<optgroup label="Length">` with mm). The legacy "(not a known force unit)"
  option must not appear for mm. Nothing else on the page changes.
- If tsc then reports errors, fix only those in files named in this prompt; any other
  file → STOP and report.

## Task 3 — Standard picker restricted by equipment category
- `types/index.ts` `RecorderTemplate`: add optional `standardCategories?: string[]`
  (Equipment Control category codes). Comment: absent and [] mean the same thing —
  every reference standard can be picked, exactly as before 61A.
- Carry it through every copy site from Task 1 step 4, exactly as `directionInputs`
  is carried (read normalised to [], frozen into the published snapshot, updateTemplate,
  createRevision, Builder load/EditableTemplate, importRecorderTemplate.ts).
- `referenceStandardOptions.ts`: add a pure, exported
  `filterStandardOptionsByCategory(options, categories)`: categories absent or empty →
  return options unchanged (same array contents, same order); otherwise keep options
  whose `equipment.category` is in the list. Do NOT change `loadStandardOptions` itself.
- Apply it at the three picker sources (RecordEntryPage :327, TestDataRecordPreview :180,
  Builder harness :2984), using the template the record/harness is working with
  (for a record: its pinned `version.snapshot`). A committed record is untouched (it
  never loads options).
- Builder settings card, after "Technician may add rows": a small block
  "Reference standard categories" with one checkbox per `EQUIPMENT_CATEGORIES` entry
  ("DMN — Dimensional"), disabled when `readOnly`, and the hint
  "None ticked = every reference standard can be picked." Unticking the last one stores [].
- Report what a DRAFT row shows when its saved standard is outside the template's
  categories (describe the observed behaviour with file:line; do not add handling for it).

## Task 4 — Manufacturer frozen at commit
- `types/index.ts`: add `manufacturer?: string` to `ReferenceStandardSnapshot` and to
  `EnvironmentInstrumentSnapshot`, with a one-line comment (Phase 61A, ASTM E2309 15.1.5,
  absent on snapshots written before 61A and when the equipment has none).
- `toStandardSnapshot` and `toEnvironmentInstrumentSnapshot`: write
  `equipment.manufacturer?.trim()` only when non-empty (same pattern as traceability).
- Confirm (file:line) that the record read-back keeps the key for both snapshot kinds.
  Do not change certificate, data-record or PDF code: nothing prints it in this phase.

## Task 5 — Tests (new file only)
Create `src/services/__tests__/phase61aDisplacementStandards.test.ts`, reusing the mock
setup of phase49dRecordInputs.test.ts. At least:
  - checkOutputUnitRecognised: null for 'mm'; still warns for 'kg' with the old message.
  - forceUnitToNewtons('mm') is null; STD_TO_N is null for an mm standard; N/kN unchanged.
  - filterStandardOptionsByCategory: undefined and [] return all; ['DMN'] keeps DMN only;
    ['FRC'] keeps FRC only; order kept.
  - standardCategories survives create/update/read, publish snapshot and createRevision;
    a template document without the key loads with [].
  - toStandardSnapshot / toEnvironmentInstrumentSnapshot: manufacturer present when typed,
    key ABSENT when blank or whitespace; all other keys identical to before.
Run `npm test`, `npx tsc --noEmit`, `npm run build`.

## Task 6 — Report
Write docs/PHASE_61A_RESULT.md containing: pre-work output; Task 1 grep lists; test counts
before and after (files / tests / pass); tsc and build results; every file changed with
a one-line reason; the Task 3 draft-row observation; any statement in this prompt found
wrong; and a short "How to check by eye" list for the owner (equipment Output Unit mm,
Builder category checkboxes, Test Data picker filtered).
Then move any finished phase files still in docs/ root into docs/completed/ (leave
CROSSHEAD_E2309_SPEC.md, PHASE_61_STATUS.md and this phase's files where they are).

## Constraints
  - Touch ONLY the files named above plus the one new test file. Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies.
  - Do NOT change any Force template, fixture, script output, record or certificate, and do
    not run any import/create script against Firestore.
  - Do NOT change the newton table, the reporting-unit selects, the thermometer (TMP)
    picker, the range warning, or any PDF/certificate renderer.
  - Do NOT add standardCategories to any fixture or template data.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
`docs/PHASE_61A_RESULT.md` shows: all old tests still pass unedited plus the new ones, tsc and
build clean, only the named files changed. And the owner sees, on the dev server:
1. Equipment → a Conversion Equation → Output Unit offers **mm**; saving with mm shows no
   "not a known force unit" warning.
2. Recorder Template Builder → settings show "Reference standard categories"; with none
   ticked, Test Data offers every standard as before; tick DMN (or FRC) and only that
   category's standards are offered.
