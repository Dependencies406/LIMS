# Phase 49J — Result: Test Data looks like the record page

Status: **built and tested, not committed.** All tests pass and tsc is clean. Your screen check is still to do (step list at the end), because the app asks for sign-in and I don't sign in with your account.

I first stopped at the Task 1 gate, because three facts in the prompt were wrong. You ruled on them (2026-10-11), and the work went ahead on those rulings. Details are below.

## Pre-work (2026-10-11)

```
git branch            -> * feature/trace-ui   (also: feature/analysis-module, feature/calculation-trace,
                         feature/ci-test-gate, feature/data-recorder, master,
                         recovery-before-20251128-113145, recovery/20251128-115142)
git worktree list     -> C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]   (only one)
git status --short    -> 182 lines before this phase (earlier phases' uncommitted work, untouched)
node.exe processes    -> vite: "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js" (PID 14720, port 5173)
                         npm run dev (PID 33652), plus 5 MCP pdf-server processes (npm-cache, not the project)
```

Nothing runs from `LIMS-New-Backup`. The dev server serves `C:\Users\seela\Desktop\LIMS-New`, which is the folder every edit went to. I did not start or stop it.

## Counts

| | Before | After |
|---|---|---|
| `npx vitest run` | 162 files, **2997 passed** | 163 files, **3007 passed** (+10 new, 0 failed) |
| `npx tsc --noEmit` | **0 errors** | **0 errors** |

## What the prompt got wrong, and your rulings

1. **"The real RecordEntryPage shows NO grey variable names" was wrong.** `DirectionPanel.tsx:370` already shows a grey `DIR_IN_<ID>` next to each direction input. Phase 49G2 added it, and `phase49g2RecordDirectionInputs.test.tsx:198` checks it. EnvironmentBlock also shows a grey `R{n}` under each round label. **Ruling:** keep `DIR_IN_` on the record page. The new test checks that the record page has no `ENV_TEMP_`, `REC_`, `M_…` or `SUMMARY_` names.
2. **A grey name under each column heading is not possible as written.** The headings are drawn inside the TREB spreadsheet, not as HTML. A cell can't hold a second, smaller grey line. **Ruling (option 2A):** a small grey key line above each grid lists every heading with its name, e.g. `UUC Run 1 M_U1`. It also lists the summary fields (`SUMMARY_FN` …), which the old Test Data showed. No shared component was changed for this.
3. **"Handsontable stays on v12": the project has no Handsontable.** The grid is `@trebco/treb ^38.6.2`. No dependency was added.
4. **The builder test "TEST DATA tab" asserted an `Evaluate` button.** A screen that calculates as you type has no such button. **Ruling:** update that test (full diff below).

Two smaller corrections. The prompt's line numbers were a little off but pointed at the right code (the Temperature instrument block starts at :1140, not :1144). And step 10 ticks only REV, while the new screen needs **TENS** ticked to show the Tension panel. No Force formula reads `REC_TENS`, so the numbers are unchanged.

## Task 1 — the plan as built

**a. Reused record-page parts**

| Part | Change |
|---|---|
| `RecordInputsBlock` | Moved unchanged out of RecordEntryPage into its own file and imported by both pages. It gains the optional `showVariableNames` (default false), which puts a grey `REC_<ID>` under each checkbox label. |
| `EnvironmentBlock` | Gains the optional `showVariableNames` (default false). When on, the grey line under each round label reads `ENV_TEMP_Rn` instead of `Rn`. |
| `DirectionPanel` | Unchanged. It already shows `DIR_IN_<ID>`. |
| `RecordingGrid`, `CalculationTraceModal`, `useLiveRecalculation` | Unchanged and used as-is. |
| Single grid without directions | That JSX is inline in RecordEntryPage, not a component. The new component copies it: reporting unit, selectable units, the REPORT_TO_N notice, Jump to, the grid, View calculation, warnings, and Add/Delete Row. |

**b. Where the "record" lives.** Everything is React state inside `TestDataRecordPreview`. The panels get the fixed stand-ins `recordId 'test-data'` and status `'draft'`, and `onPatch` only merges into local state (`persist` is ignored). The new file imports nothing that writes: no `calibrationRecordService` and no `useDraftAutosave`. I grepped every module the reused parts import for the six write functions and found none. The only Firestore calls are two reads: `loadStandardOptions()` (only when the template has a `standard` column, as before) and `unitConversionRuleService.getAll()` (the rule library the record page also reads).

**c. Existing tests that touch Test Data**
- Through the builder page: `builderTabInventory.test.tsx` "TEST DATA tab: the mockup harness and its own controls" (**changed**, diff below). `RecorderTemplateBuilderPage.test.tsx` "every control type from the inventory is present…" checks only the "Test with sample data" toggle and was not changed.
- MockupHarness rendered directly, all untouched and passing: `MockupHarness.test.tsx`, `phase49f2BuilderDirections.test.tsx` "Test Data — Preview as direction", and `phase49g2BuilderDirectionInputs.test.tsx` "Test Data — direction input boxes".
- Service-level and unaffected: `phase49iForceTemplate.test.ts` case 5 and `phase49gSummaryInRowFormulas.test.ts`.

## Files changed

| File | Why |
|---|---|
| `src/modules/recorder/components/TestDataRecordPreview.tsx` (new) | The new Test Data screen. |
| `src/modules/recorder/components/RecordInputsBlock.tsx` (new) | RecordInputsBlock moved here unchanged, plus the optional `showVariableNames`. |
| `src/pages/RecordEntryPage.tsx` | The inline RecordInputsBlock was removed and is now imported. The now-unused `RecordInputField` type import was dropped. No behaviour change. |
| `src/modules/recorder/components/EnvironmentBlock.tsx` | Optional `showVariableNames` (default false). |
| `src/pages/RecorderTemplateBuilderPage.tsx` | The Test Data tab mounts `TestDataRecordPreview` instead of `MockupHarness`. Added the import and a comment. |
| `src/pages/__tests__/phase49jTestDataRecordPreview.test.tsx` (new) | The Task 3 tests (10). |
| `src/pages/__tests__/builderTabInventory.test.tsx` | Updated per ruling 4 (diff below). |

**Dead code:** `MockupHarness` in `RecorderTemplateBuilderPage.tsx` (from "Mockup / test harness sub-component" to the end of the file) is no longer mounted. It is kept, with its export, because its own tests use it. Removing it, and the imports only it uses (`evaluateMockup`, `parseDirectionInput`, `parseUucResolution`, etc.), is your call after seeing the diff (CLAUDE.md RULE 2).

## One design choice to know about: Test Data starts with ONE blank row

A new draft starts with up to 5 blank rows. Test Data starts with one, as the old Test Data did, and you add rows with **+ Add Row**.

**Why:** on the real record engine, `SUMMARY_WORSTN = col_max(M_CLSN)` waits while *any* row is blank. I confirmed this by running `recalculateRecord` on the 2 guide rows plus 3 blank rows. With extra blank rows on screen, CLS and LLV would not show the guide's values until you deleted them.

**Found on the way (record page, outside this phase, not changed):** in that same case, the next summary fields don't show "waiting". They show a red error. CLSN, CLS and LLV read `'SUMMARY_WORSTN' is not a known summary field.` / `'SUMMARY_CLSN' is not a known summary field.` A technician who has typed fewer points than the blank rows in a Force draft would see these red messages until the blank rows are deleted. Commit drops blank rows, so committed values are not affected.

## New tests (`phase49jTestDataRecordPreview.test.tsx`, all pass)

They use FORCE_TEMPLATE, with `loadStandardOptions` mocked to return the guide's two Tensile equations (CAL-FRC-003 Tensile 2-20 kN and CAL-FRC-004 Tensile 10-100 kN).
- "Tension Run 1 start" has grey `ENV_TEMP_R1` under it. "Customer requested reverse run 3′" has grey `REC_REV`. "Zero after Run 1" has grey `DIR_IN_Z1`. The grey key line lists every `M_…` column and `SUMMARY_FN`.
- With nothing ticked, the record page's "Tick a direction above (Tension performed, Compression performed)…" shows, and "Preview as direction" is gone. Ticking TENS and COMP gives two panels, and unticking COMP leaves one.
- Compression rounds are disabled until COMP is ticked. Run 3′ needs TENS and REV.
- With the step-10 inputs (0.01 / N, TENS+REV, R1–R8, kN, Z1–Z3, the 2 kN and 50 kN rows), the 2 kN row shows **F1 1.9996, Q1 0.0191, CLS 0.5, URES 0.0003, U 0.2013, CMC 0.21, REPU 0.21** and the summary shows **FN 50, F0 0.06, CLS 2, LLV 0.001**.
- setDoc, updateDoc, addDoc, deleteDoc, writeBatch and runTransaction are each called **0 times** while using Test Data, including after the blurs that save on a record and after unticking a direction. As a control, the same spies do record the record page's own writes.
- The real RecordEntryPage (Force draft, TENS+REV ticked) shows no `ENV_TEMP_`, `REC_`, `M_…` or `SUMMARY_` text and no key line. It keeps its `R1` and `DIR_IN_Z1`.

The grid is a stand-in in tests (TREB needs a real browser), as in every record-page test. Row values are formatted the way the screen formats them (`formatColumnValueForDisplay`), the same as 49I case 5.

## Full diff of the changed existing test

```diff
--- src/pages/__tests__/builderTabInventory.test.tsx (before)
+++ src/pages/__tests__/builderTabInventory.test.tsx (after)
@@ -35,6 +35,24 @@ vi.mock('../../hooks/usePermission', () => ({
   usePermission: () => ({ hasPermission: true, loading: false }),
 }));
 
+// Phase 49J: Test Data now shows the record page's grid, and TREB needs a real
+// browser — the same stand-in the record-page tests use.
+vi.mock('../../modules/recorder/components/RecordingGrid', async () => {
+  const ReactModule = await import('react');
+  const RecordingGrid = ReactModule.forwardRef(function RecordingGridStandIn(_props: any, ref) {
+    ReactModule.useImperativeHandle(ref, () => ({
+      updateComputedValues: () => {},
+      updateSummaryValues: () => {},
+      addRow: () => {},
+      deleteSelectedRow: () => {},
+      scrollToSection: () => {},
+      updateHeaders: () => {},
+    }));
+    return ReactModule.createElement('div', { 'data-testid': 'recording-grid' });
+  });
+  return { RecordingGrid };
+});
+
 import * as firebaseMock from '../../services/firebase';
 import { recorderTemplateService } from '../../services/recorderTemplateService';
 import { RecorderTemplateBuilderPage, BUILDER_TABS } from '../RecorderTemplateBuilderPage';
@@ -203,9 +221,11 @@ describe('test 12 — every control from the inventory still exists', () => {
     expect(screen.getByText('Test with sample data')).toBeTruthy();
     // The panel is collapsed by default; opening it must still work.
     fireEvent.click(screen.getByText('Test with sample data'));
-    expect(screen.getByText('Evaluate')).toBeTruthy();
-    expect(screen.getByText('+ Add row')).toBeTruthy();
-    expect(screen.getByLabelText('Report unit')).toBeTruthy();
+    // Phase 49J: laid out like the record page, which calculates as you type —
+    // there is no Evaluate button (owner ruling 2026-10-11). Add row and the
+    // reporting unit are the record page's own controls.
+    expect(await screen.findByText('+ Add Row')).toBeTruthy();
+    expect(screen.getByLabelText('Reporting unit')).toBeTruthy();
   });
```

No value expectation changed. `+ Add row` becomes the record page's `+ Add Row`, `Report unit` becomes its `Reporting unit`, and `Evaluate` was dropped per ruling 4.

## Owner check steps

Before you start, CAL-FRC-003 and CAL-FRC-004 must have the guide's Tensile equations and constants (49I guide, step 10 table).

1. Open **Recorder templates → Force ISO 7500-1 → Test Data**, then click **Test with sample data** (Show).
2. Check the layout. It should look like a record: a dashed **Job item (for testing)** box, then **Record inputs** with the 9 checkbox labels and `(required)` marks, each with a grey `REC_…` under it. Then the **Environment Condition** table, with round labels and a grey `ENV_TEMP_R1` … `ENV_TEMP_R16`. All rounds are grey until boxes are ticked. Then a blue "Tick a direction above…" message.
3. **Job item (for testing):** Resolution `0.01`, Unit `N`.
4. Tick **Customer requested reverse run 3′ (REV)** and **Tension performed (TENS)**. A **Tension** panel appears. (Ticking Compression too shows a second panel, and unticking removes it.)
5. Temperatures: Tension Run 1 start `25`, Run 1 end `25.3`, Run 2 start `25`, Run 2 end `25.3`, Run 3 start `25.1`, Run 3 end `25.4`, Run 3′ start `25.1`, Run 3′ end `25.4`.
6. In the Tension panel: **Reporting unit** `kN`. **Zero after Run 1/2/3**: `0.02`, `0.02`, `0.03` (each shows a grey `DIR_IN_Z1/2/3`). Above the panel, a grey key line lists each heading with its `M_…` name.
7. In the grid, row 1: type the 2 kN row from guide step 10 table 4 (PT 2, the CAL-FRC-003 Tensile 2-20 kN standard, then U1…S3R). Click **+ Add Row** and type the 50 kN row in row 2.
8. Without pressing anything, the values should show: row 1 **F1 1.9996, Q1 0.0191, CLS 0.5, URES 0.0003, U 0.2013, CMC 0.21, REPU 0.21**. On the grid's summary sheet: **FN 50, F0 0.06, CLS 2, LLV 0.001**.
9. Leave the tab and come back. Everything should be empty (nothing saved).
10. Open any real record. It should look exactly as before. In particular, the round labels show `R1` (not `ENV_TEMP_R1`) and there is no grey key line.

Step 10 of the 49I guide still describes the old Test Data screen ("Preview as direction", ticking only REV, Evaluate). I did not change it.
