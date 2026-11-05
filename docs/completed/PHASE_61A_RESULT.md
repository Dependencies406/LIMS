# Phase 61A — Result: Displacement standards (mm, picker by category, manufacturer frozen)

Session 2026-10-23, Claude Opus 5.5. **Done.** Built after owner ruling Option A (§5.1). Task 5 stopped once on
2 existing tests (§2A) and was finished after owner ruling Fix A. All old tests pass unedited, plus the new ones;
tsc and build are clean. Uncommitted, not pushed, not deployed. No Force template, fixture, script output,
record or certificate was changed, and nothing was run against Firestore. The owner's by-eye checks (§6) are
pending: they need the owner's sign-in.

## 0. Pre-work

| Check | Result |
|---|---|
| branch | `feature/trace-ui` (expected) |
| worktrees | ONE: `C:/Users/seela/Desktop/LIMS-New  b0a48b8 [feature/trace-ui]` |
| `git status` at start | clean apart from untracked `docs/CROSSHEAD_E2309_SPEC.md`, `docs/PHASE_61A_PROMPT_DISPLACEMENT_STANDARDS.md`, `docs/PHASE_61_STATUS.md`, `docs/completed/PHASE_60_PROMPT_CROSSHEAD_AUDIT.md`, `docs/completed/PHASE_60_RESULT.md` |
| node | dev server **PID 19128** `C:\Program Files\nodejs\node.exe …npm-cli.js run dev` → **PID 30324** `C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js`, listening on `[::1]:5173`. So it serves the folder that was edited. The other 4 processes are the PDF-viewer MCP server (`C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\…`). Nothing runs from `LIMS-New-Backup`. |

## 1. Gate (Task 1)

| Step | Result |
|---|---|
| 1 `npm test` before | **233 files / 4004 tests / all pass.** Vitest also printed "1 error": an unhandled `[vitest-worker]: Timeout calling "onTaskUpdate"`, which is a worker RPC timeout, not a test. |
| 2 `npx tsc --noEmit` before | clean |
| 3 anchors | one material mismatch (§5.1), ruled on by the owner (Option A); all others match. File sizes match the prompt. |
| 4 `git grep -n "directionInputs" -- src scripts` (non-test) | Copy/normalise sites: `recorderTemplateService.ts:134` (read), `:212` (`templateToDocument`, used by create AND the publish snapshot), `:435` (`updateTemplate`); `RecorderTemplateBuilderPage.tsx:99` (EditableTemplate), `:652` (load); `scripts/importRecorderTemplate.ts:178`. Read-only uses, not copies: `DirectionPanel.tsx:34,158-159`; `TestDataRecordPreview.tsx:373`; `useLiveRecalculation.ts:74,212,216,247,259`; `RecorderTemplateBuilderPage.tsx:2565-2660,2970`; `calibrationRecordService.ts:477-478`; `recordCalculationTrace.ts:761,777,790`; `recordEnvironment.ts:275-282`; `recorderTemplateValidation.ts:202,223-224`; `types/index.ts:1179,1290`. **No copy site outside the Context list.** |
| 5 snapshot builders / whole-snapshot tests | `toStandardSnapshot`: `referenceStandardVariables.ts:349`, called at `calibrationRecordService.ts:663`; `toEnvironmentInstrumentSnapshot`: `certificateStandards.ts:49`, called at `calibrationRecordService.ts:835`. Tests: `equipmentConstantVariables.test.ts:226-250`, `phase49hCertificateStandards.test.ts:130-150`, `referenceStandardVariables.test.ts:357-405`. **None compares a whole snapshot built from equipment with a manufacturer.** The only whole-object `toEqual` is `phase49hCertificateStandards.test.ts:461` (environmentInstrument), and its thermometer fixture (`:386-396`) has no manufacturer. |

## 2. Test, tsc and build results

| | Before | After |
|---|---|---|
| test files | 233 | **234** (233 + the new file) |
| tests | 4004 | **4034** (4004 + 30 new) |
| pass | all | **all** (and no unhandled worker error this run) |
| `npx tsc --noEmit` | clean | clean |
| `npm run build` | — | success (built in 31 s; only the usual "chunks larger than 500 kB" warning) |

The first after-run, before Fix A, gave 234 files / 4034 tests with 2 failing (§2A). The final run above is after Fix A.

New file `src/services/__tests__/phase61aDisplacementStandards.test.ts`: 30 tests, all pass. No existing test was edited.

## 2A. STOP (resolved by owner ruling Fix A): two existing tests failed

**Resolution:** each category checkbox got `aria-label={code}` (e.g. "FRC"), and the visible text "FRC — Force" is
unchanged. `multiEquipmentTypes.test.tsx` then passes 6/6, unedited. What happened:

`src/pages/__tests__/multiEquipmentTypes.test.tsx`:
- "builder — equipment type picker > shows every type of the template ticked, and lets another be ticked"
- "builder — equipment type picker > greys out a type another active template holds, and names that template"

Both fail with `TestingLibraryElementError: Found multiple elements with the role "checkbox" and name /Force/`.
The test's helper finds a checkbox **page-wide** by name:
`const box = (name) => screen.getByRole('checkbox', { name: new RegExp(name) })` (`:68`). The settings card now
also holds the new "FRC — Force" and "PRS — Pressure" checkboxes, so `/Force/` and `/Pressure/` match twice. The
equipment-type checkboxes are inside `role="group" aria-label="Equipment types"`
(`RecorderTemplateBuilderPage.tsx:2340`), but the helper does not look inside that group. The calculation, the
data and the other 4032 tests are unaffected.

Ways to fix it (owner ruling needed). Each is one small change:
- **A (recommended, no test edit):** keep the visible text "FRC — Force" but give each new checkbox
  `aria-label={code}` (e.g. "FRC"), so its accessible name no longer contains the category word. The screen looks
  exactly as specified; a screen reader reads the code only.
- **B (test edit):** in `multiEquipmentTypes.test.tsx:68`, look the box up inside the "Equipment types" group
  (`within(screen.getByRole('group', { name: 'Equipment types' }))`). This is the more accurate test, but it edits
  an existing test.
- **C (no test edit):** show only the code as the label ("FRC", "DMN", …), with the category name as a tooltip.

## 3. Files changed

| File | Why |
|---|---|
| `src/types/index.ts` | `LengthUnit = 'mm'` (`:727-728`); `ConversionEquation.outputUnit` stays `string`, comment says mm is allowed with no newton factor (`:1697-1704`); `RecorderTemplate.standardCategories?` (`:1187-1192`); `manufacturer?` on `ReferenceStandardSnapshot` and `EnvironmentInstrumentSnapshot`. The deprecated `ReferenceStandard` was not touched. |
| `src/services/forceUnits.ts` | `LENGTH_UNITS = ['mm']`, `isLengthUnit()`; the newton table and `forceUnitToNewtons` are unchanged (mm stays null) |
| `src/services/referenceStandardVariables.ts` | `checkOutputUnitRecognised` returns null for a length unit (message text unchanged); `toStandardSnapshot` writes `manufacturer` only when typed |
| `src/pages/equipment/EquipmentDetailPage.tsx` | Output Unit select: a "Length" optgroup with mm after the force units; the legacy "(not a known force unit)" option is not shown for mm |
| `src/services/referenceStandardOptions.ts` | new pure `filterStandardOptionsByCategory(options, categories)`; `loadStandardOptions` unchanged |
| `src/services/recorderTemplateService.ts` | `standardCategories` read-normalised to `[]`, frozen by `templateToDocument` (create + publish snapshot), carried by `updateTemplate` |
| `scripts/importRecorderTemplate.ts` | `standardCategories: template.standardCategories ?? []`, so the import document stays key-for-key equal to `createTemplate`'s (the 49I2 test proves it) |
| `src/pages/RecordEntryPage.tsx` | draft picker = `filterStandardOptionsByCategory(loadStandardOptions(), version.snapshot.standardCategories)` (the pinned version) |
| `src/modules/recorder/components/TestDataRecordPreview.tsx` | loaded list kept as `allStandardOptions`; the picker list is derived with `useMemo` from the draft's categories, so ticking a box applies at once without reloading |
| `src/pages/RecorderTemplateBuilderPage.tsx` | `standardCategories` in EditableTemplate and load; "Reference standard categories" checkboxes (one per `EQUIPMENT_CATEGORIES` entry, imported, not copied), disabled when read-only, hint "None ticked = every reference standard can be picked."; each checkbox's accessible name is its code only (`aria-label`, Fix A); harness (`MockupHarness`) filtered like Test Data |
| `src/services/certificateStandards.ts` | `toEnvironmentInstrumentSnapshot` writes `manufacturer` only when typed |
| `src/services/__tests__/phase61aDisplacementStandards.test.ts` | NEW: the Task 5 tests |

Line endings were checked: the three CRLF files (types, EquipmentDetailPage, recorderTemplateService) still have
CR = LF counts, and the LF files have no CR.

**Read-back keeps the manufacturer** (Task 4): `standardSnapshotToDocument` copies every defined key
(`calibrationRecordService.ts:78-85`), and the read-back spreads both snapshot kinds: standards at `:1047`
(`...snap`), thermometer at `:1059` (`...docData.environmentInstrument`). The tests prove it for the thermometer
through a real commit, and for a stored standard snapshot by direct read-back.

## 4. Task 3 observation: a draft row whose saved standard is outside the template's categories

Observed in code, with no handling added:
- **The cell shows the raw composite key**, e.g. `CAL-FRC-003::eq-20-200`. The grid's label map is built from the
  (filtered) options (`RecordingGrid.tsx:729-731`), and a key that is not in it falls back to the key itself
  (`recordingGridDocument.ts:670-676`).
- **The key stays saved** in the row; nothing clears it.
- **Its STD_* read awaiting-input.** `standardsById` is built from the same filtered options
  (`RecordEntryPage.tsx:369`), and an unknown key gives `std = null` (`recorderTemplateMockup.ts:424-433`). So
  every formula using STD_* on that row shows awaiting input. No standard warning shows for it either, because
  there is no option to check.
- **Commit is not filtered.** `commitRecord` resolves the saved keys straight from Firestore
  (`calibrationRecordService.ts:651-665`, `standardResolutionService.ts:86-122`) with no category check. So such a
  draft would still commit, calculated with the off-category standard, even though the draft screen showed
  awaiting-input. This can only happen when a template's categories are ticked after a draft already picked a
  standard of another category. If the owner wants commit to refuse it, that is a later phase.

## 5. Statements in the prompt found wrong

1. **MATERIAL (stopped at the gate; owner ruled Option A):** "`ConversionEquation.outputUnit: ForceUnit` :765".
   `:765` was the deprecated `ReferenceStandard` (retired by ADR-014). `ConversionEquation` is at `:1688` (after
   this phase), and its `outputUnit` was already `string`, for legacy free-text values. Built as ruled: a
   `LengthUnit` type only, `outputUnit` left as `string` with an updated comment, `ReferenceStandard` untouched.
2. **`createRevision` as a template copy site:** there is no `createRevision` in `recorderTemplateService.ts`. The
   record revision (`calibrationRecordService.ts:1955`) re-pins the same template version (`:1975`, `:2000-2001`),
   so the categories reach a revision through that version's snapshot. The test asserts this.
3. Minor: the import copy line is `importRecorderTemplate.ts:178`, not `:179`.

Task 6 file move: nothing to move. `docs/` root holds only `CROSSHEAD_E2309_SPEC.md`, `FORMULA_REFERENCE.md` (not a
phase file), `PHASE_61_STATUS.md` and this phase's two files.

## 6. How to check by eye (owner, on the dev server; needs your sign-in)

1. **Equipment → CAL-DMN-002 (or any DMN standard) → Conversion Equation → Add/Edit:** the Output Unit list shows
   N, kN, kgF, gF, then a "Length" group with **mm**. Save with mm: the equation card shows **no** "not a known
   force unit" warning. An existing force equation looks exactly as before.
2. **Recorder Template Builder → any template → settings card**, under "Technician may add rows": "Reference
   standard categories" with 8 boxes (FRC — Force … VBR — Vibration) and the hint. None ticked on every existing
   template.
3. **Same template → Test Data:** with none ticked, the Standard dropdown offers every reference standard as
   before. Tick **DMN**: only DMN standards are offered. Tick **FRC** instead: only FRC. Untick all: everything
   again. Ticking applies at once, without a reload. Save, then reopen the template, and the ticks are still there.
4. (Later, not this phase) tick FRC on the Force template and publish when you choose. This phase changed no
   template data.
