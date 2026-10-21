# Phase 49K correction — Result: waiting summaries are grey; the summary has its own tab

Status: **built and tested, not committed.** Every test passes and tsc reports 0 errors. The Force commit hash (49K case g) is unchanged. Part B was also checked with the real TREB in the in-app browser (details below). Your screen check on Test Data and a draft record is still to do, because the app needs sign-in.

I asked you two questions along the way, and both answers were "yes":
1. May I add `ActivateSheet: vi.fn(),` to two existing test fakes?
2. May I update two expected lines in a 49F commit test?

## Pre-work (2026-10-11)

```
git branch --show-current -> feature/trace-ui
git worktree list         -> C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]   (only one)
git status --short        -> 191 lines before this phase (earlier phases' uncommitted work)
node.exe processes        -> vite: "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js" (PID 14720)
                             npm run dev (PID 33652), plus MCP pdf-server processes (npm-cache, not the project)
```

Nothing runs from `LIMS-New-Backup`. The dev server serves `C:\Users\seela\Desktop\LIMS-New`, which is where every edit went. I did not start or stop it.

## Counts

| | Before | After |
|---|---|---|
| `npx vitest run` | 164 files, **3024 passed** | 166 files, **3053 passed** (+29 new, 0 failed) |
| `npx tsc --noEmit` | **0 errors** | **0 errors** |

## Task 1 — the causes

### A. Why waiting summaries showed red

The suspected cause was right, with one addition.
- `recorderTemplateMockup.ts` writes a formula cell into the row's data only when it succeeds (`rowData[column] = value`). A failed cell leaves its key absent.
- `evaluator.ts:696-697`: when a column is absent from **every** row, the aggregate reports an authoring error, "'M_CLSN' is not a known column." (invalid-computation, red).
- With the Job item Unit blank, every row's A, CLS and CLSN wait for UUC_TO_N. In the owner's rows (2 kN and 50 kN, no zero-point row), M_CLSN is therefore absent from every row. WORSTN goes red, and 49K's dependency rule then carries that red kind to CLSN, CLS and LLV.
- **The addition:** `evaluator.ts:703-706` checks for an empty cell before it checks for text. So when a column fails in only **some** rows, the aggregate reports a quiet "X is not filled in for every row yet." even if those rows failed with a genuine error. A red error was being shown as grey, which breaks ADR-010. Case iii covers this.

The fix is in the mockup. `evaluator.ts` is unchanged.

### B. Why there was no Summary tab and the summary sat on Sheet 1

These facts come from TREB's source and from the bundle the app actually runs, then confirmed with the real TREB in the browser:

| Step | Evidence |
|---|---|
| RecordingGrid created the spreadsheet with `add_tab: false` | `RecordingGrid.tsx:680` (before this phase) |
| With `add_tab` off, TREB adds no sheet: it prints "add tab option not set or false" and returns | `treb-grid/src/types/grid_base.ts:2067-2072` (`AddSheetInternal`); the same guard is in the shipped bundle `dist/chunk-SEIMDT3R.mjs` |
| `AddSheet` then returns the **last existing** sheet's id, which is Sheet 1's | `treb-embed/src/embedded-spreadsheet.ts:2933-2954`; bundle `dist/treb-spreadsheet.mjs`: `AddSheet(e){this.grid.AddSheet(e);let t=this.model.sheets.list[...length-1];…return t.id}` |
| TREB writes to the `sheet_id` it is given | `grid_base.ts:1641-1645` (`SetRangeInternal`), `:2026-2036` (normalisation fills the id in only when it is missing) |
| So the 7 labels (`RecordingGrid.tsx:719-731`) and the values (`updateSummaryValues`, `:1077-1112`) went to Sheet 1. Labels landed in column A of rows 1–7, values in column B. Only one tab, "Sheet1", existed. | — |

**Confirmed in the running app's TREB** (in-app browser, on the sign-in page, no sign-in, no file added). With `add_tab: false`, Sheet 1's id was 100 and "Summary"'s id was **also 100**. Only "Sheet1" existed, TREB printed the warning, and a write to "Summary" A1 landed on Sheet 1 A1. With `add_tab: true` the ids were 101 and 102, both tabs existed, and the write stayed on Summary.

**Which screens:** every screen that mounts the grid, because they all share it:
- the record page's single grid (template without directions);
- every DirectionPanel (record page and Test Data);
- Test Data's single grid.

It happens whenever the template has summary fields, on drafts and committed records alike. It is not limited to Test Data.

**Possible draft damage (shown from the code, not seen in a browser):** grid rows 3–7 are data rows 1–5. So the label text went into **the first template column** (Force: `M_PT`) and the summary values into **the second** (Force: `M_STD`) of data rows 1–5. Every TREB write fires `document-change` (`embedded-spreadsheet.ts:1061-1075` → `:6461`). The grid then re-reads Sheet 1's data rows and reports any change to the page (`RecordingGrid.tsx:755-780`), and the page autosaves drafts. A draft of a template with summary fields, opened before this fix, may therefore have been saved with label text in its first column and a cleared standard in rows 1–5. **Please look at any such draft before trusting it.** Committed records are unaffected unless such a draft was committed. Commit would refuse a text value in a number column, but a text column would let it through.

## Task 2 — the fixes

### a. Summaries (recorderTemplateMockup.ts, mirrored in recordCalculationTrace.ts)

- While the rows are evaluated, the mockup records each formula column that failed in a **filled** row, with its worst kind (a genuine error outranks a wait).
- `resolveSummaryError` gains one rule. An aggregate over such a column takes the column's kind, with the message `SUMMARY_<id> has no value because <column> has no value in every row yet.` The rule applies when the evaluator said "'X' is not a known column.", and also when it said "X is not filled in for every row yet." but X failed with a genuine error. A quiet "not filled in" with only waiting failures keeps its message, because it is already right.
- "'X' is not a known column." now stays only for a name the template doesn't have (case iv). Blank rows stay ignored (49K).
- **The trace** gets the same failed-column kinds. Its row nodes keep the evaluator's raw errors (see "Still open"), so the trace applies the cells' own cascade rule (`resolveRowFailure`, moved unchanged out of `resolveRowError` and exported) before deciding each column's kind. The trace's summaries then match the cells for i–iii (case vi).

### b. The Summary tab (RecordingGrid.tsx only)

- `add_tab` is on only when the template has summary fields. TREB's add-tab and delete-tab buttons are hidden at once, so nobody can add or delete a tab.
- After `AddSheet('Summary')`, the grid calls `ActivateSheet(0)`. AddSheet makes the new sheet active, which would otherwise open the grid on Summary and send every write that names no sheet there.
- Every Sheet 1 read and write after mount names Sheet 1's id. That covers computed values, the standard labels, Add Row, the header rewrite on a unit change, and Delete Row's reads. So a technician standing on the Summary tab can't receive grid writes.
- Delete Selected Row refuses when the selection is on the Summary tab. TREB's `DeleteRows` acts on the active sheet, so it would have deleted Sheet 1's row of the same number.
- View calculation recognises a Summary cell by the tab's sheet id, not only by the name "Summary". TREB lets a user rename a tab by double-clicking it.
- A template without summary fields is set up exactly as before: no tab bar, `add_tab` off, no extra sheet.

## Red, then green

**A** (`src/services/__tests__/phase49kCorrectionSummaryKinds.test.ts`, 20 tests), on today's code: **5 failed, 15 passed**. The failures were:
- i, owner's rows, and i, owner's rows + blank rows: WORSTN was invalid-computation;
- i, the message test: WORSTN was invalid "'M_CLSN' is not a known column.", exactly what the owner saw;
- iii, owner's rows: "'M_CLSN' is not a known column.";
- iii, 10 Excel rows: WORSTN was **awaiting-input**, a genuine error shown grey.

The tests that passed before the change describe behaviour that must not change (FN/F0/F0CLSN values, ii, iv, v), or they hold already because today's cell and trace share the same flaw (vi). After the change: **20 passed**.

**B** (`src/modules/recorder/components/__tests__/phase49kCorrectionSummarySheet.test.tsx`, 9 tests, a recording fake that follows TREB's rules above). Against the original `RecordingGrid.tsx` (swapped in, run, restored, checked with `cmp`): **6 failed, 3 passed**. The failures were:
- no add_tab;
- buttons not hidden;
- **0** writes on a Summary sheet;
- 217 writes landed on a non-Sheet-1 sheet while the technician stood on the Summary tab;
- `DeleteRows` ran from a Summary selection;
- no Summary sheet existed to rename.

The 3 that passed are about "nothing on Summary", which holds trivially when no Summary sheet exists, plus the template with no summary fields. After the change: **9 passed**.

**B in the real browser** (in-app browser, the app's own Vite-served `RecordingGrid.tsx` and TREB, Force template, rows 2 and 50, mounted on the sign-in page; nothing signed in, no file added):
- tabs "Sheet1" and "Summary", with the add/delete-tab buttons hidden;
- Sheet 1 shows only the "Measurement" band, the headings and the typed points;
- the rows the grid reports are clean (`M_PT` 2 and 50; no label text);
- the Summary tab shows the 7 labels with their values (50, 0.06, 1, 2, 2, 2, 0.001);
- while standing on Summary, a recalculation and Add Row went to Sheet 1. "ƒ Ref. force Run 1" showed 1.9996 and 50.1 on Sheet 1, a third row appeared there, and Summary was unchanged.

The probe grid was unmounted afterwards.

## The Force commit

The 49K case g test (`phase49kBlankRowsInSummaries.test.ts`) still passes. The stored Force commit JSON (both directions) still has SHA-256 `abb2cb7c95cbd7690818ba76330ef6cb34105bb3a78f46d6f473f524b8c5dd0b`. Case v also checks the full Excel sample with Unit "N" against the 49I values. Only error paths changed; no successful value can move.

## Files changed

| File | Why |
|---|---|
| `src/services/recorderTemplateMockup.ts` | Fix A: failed-column kinds over the filled rows; the new rule in `resolveSummaryError`; the row cascade moved into the exported `resolveRowFailure` (same behaviour) plus `mergeFailureKind`. |
| `src/services/recordCalculationTrace.ts` | Fix A in the trace: failed-column kinds worked out with the cells' cascade rule, passed to `resolveSummaryError`. |
| `src/modules/recorder/components/RecordingGrid.tsx` | Fix B, as listed above. |
| `src/services/__tests__/phase49kCorrectionSummaryKinds.test.ts` (new) | Part A tests i–vi. |
| `src/modules/recorder/components/__tests__/phase49kCorrectionSummarySheet.test.tsx` (new) | Part B tests with the recording fake. |
| `src/services/__tests__/phase49fNoDirectionsGate.test.ts` | 2 tests: the summary lines in the commit-refusal list (diff below). |
| `src/services/__tests__/phase49gSummaryInRowFormulas.test.ts` | The pre-49G comparison helper gets this phase's rule (diff below). |
| `src/modules/recorder/components/__tests__/RecordingGrid.test.tsx`, `RecordingGridSelection.test.tsx` | `ActivateSheet: vi.fn(),` added to the fake TREB (your ruling; no expectation changed). |

## Full diffs of the existing tests changed

**`phase49fNoDirectionsGate.test.ts`**:
- The first test asserted "'M_ERR' is not a known column." for a column that exists, which is the allowed case.
- The second asserted the quiet "not filled in" after a genuine error in row 2, which is the case-iii downgrade. You ruled to update it.
- The rows and the commit refusal itself are unchanged.

```diff
@@ -440,15 +440,15 @@ describe('49F gate — commitRecord for a template without directions', () => {
     });
 
     const error = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
-    // When the column failed in EVERY row, the aggregate reports it as unknown
-    // (evaluator.ts: "absent from EVERY row is an authoring mistake"). Pinned as is.
+    // Phase 49K correction: a column that failed in EVERY row is no longer
+    // reported as unknown; the summary names it and takes its kind.
     expect((error as RecordNotCommittableError).issues).toEqual([
       'Row 1, M_F: REPORT_TO_N has no value yet.',
       "Row 1, M_ERR: M_ERR has no value because its dependency 'M_F' does not have a value.",
       'Row 1, M_RES: REPORT_TO_N has no value yet.',
       "Row 1, M_P: M_P has no value because its dependency 'M_ERR' does not have a value.",
-      "Summary SUMMARY_MAXERR: 'M_ERR' is not a known column.",
-      "Summary SUMMARY_MEANF: 'M_F' is not a known column.",
+      'Summary SUMMARY_MAXERR: SUMMARY_MAXERR has no value because M_ERR has no value in every row yet.',
+      'Summary SUMMARY_MEANF: SUMMARY_MEANF has no value because M_F has no value in every row yet.',
     ]);
   });
 
@@ -467,8 +467,9 @@ describe('49F gate — commitRecord for a template without directions', () => {
       "Row 2, M_F: 'M_R' is not a known column.",
       "Row 2, M_ERR: M_ERR has no value because its dependency 'M_F' does not have a value.",
       "Row 2, M_P: M_P has no value because its dependency 'M_ERR' does not have a value.",
-      'Summary SUMMARY_MAXERR: M_ERR is not filled in for every row yet.',
-      'Summary SUMMARY_MEANF: M_F is not filled in for every row yet.',
+      // Phase 49K correction (owner ruling): row 2's error is genuine, so the summaries are red too.
+      'Summary SUMMARY_MAXERR: SUMMARY_MAXERR has no value because M_ERR has no value in every row yet.',
+      'Summary SUMMARY_MEANF: SUMMARY_MEANF has no value because M_F has no value in every row yet.',
     ]);
   });
 });
```

**`phase49gSummaryInRowFormulas.test.ts`**: the three "byte-identical to before 49G" tests compare against the frozen pre-49G copy. The only difference was MAXDEV's "'CAL_ERR' is not a known column." for a column that exists (the allowed case); the kind stayed red, and the rows and blocks were identical. The helper now applies this phase's rule to the frozen result, and everything else must still match byte for byte.

```diff
@@ -485,6 +485,12 @@ describe('a template where no row reads SUMMARY_ is byte-identical to before 49G
    * read only the rows that hold data, and a summary that fails only because it
    * reads a summary that failed gets that one's kind and the "has no value
    * because its dependency" message. Everything else must still match byte for byte.
+   *
+   * Phase 49K correction, a third rule: an aggregate over a formula column that
+   * failed in the filled rows takes that column's worst kind and says
+   * "SUMMARY_<id> has no value because X has no value in every row yet." —
+   * for "'X' is not a known column.", and for "X is not filled in for every row
+   * yet." when X failed as invalid-computation.
    */
   function before49GWith49K(
     t: RecorderTemplate,
@@ -495,6 +501,22 @@ describe('a template where no row reads SUMMARY_ is byte-identical to before 49G
     const all = evaluateMockupBefore49G(t, rows, env, {}, blockRows);
     const filled = evaluateMockupBefore49G(t, rows.filter((row) => !isRowEmpty(t, row as any)), env, {}, blockRows);
     const summary = filled.summary;
+    const failedKinds = new Map<string, 'awaiting-input' | 'invalid-computation'>();
+    for (const row of filled.rows) {
+      for (const [column, cell] of Object.entries(row)) {
+        if (cell.error && failedKinds.get(column) !== 'invalid-computation') failedKinds.set(column, cell.error.kind);
+      }
+    }
+    for (const [id, result] of Object.entries(summary)) {
+      const message = result.error?.message ?? '';
+      const unknown = /^'([A-Z][A-Z0-9_]*)' is not a known column\.$/.exec(message);
+      const notFilled = /^([A-Z][A-Z0-9_]*) is not filled in for every row yet\.$/.exec(message);
+      const column = unknown?.[1] ?? notFilled?.[1];
+      const kind = column ? failedKinds.get(column) : undefined;
+      if (column && kind && (unknown || kind === 'invalid-computation')) {
+        summary[id] = { value: null, error: { kind, message: `SUMMARY_${id} has no value because ${column} has no value in every row yet.` } };
+      }
+    }
     for (let changed = true; changed; ) {
       changed = false;
       for (const [id, result] of Object.entries(summary)) {
```

**`RecordingGrid.test.tsx`** and **`RecordingGridSelection.test.tsx`** (your ruling): the fake TREB lacked the real `ActivateSheet` method, so 11 tests crashed. No expectation changed. With this line alone, all 45 pass.

```diff
@@ -88,6 +88,7 @@ function createFakeSheet(): FakeSheet {
     DeleteRows: vi.fn(),
     GetSheetID: vi.fn(() => nextFakeSheetId++),
     AddSheet: vi.fn(() => nextFakeSheetId++),
+    ActivateSheet: vi.fn(),
     ScrollTo: vi.fn(),
     __trigger: (event) => changeCallback?.(event),
   };
@@ -71,6 +71,7 @@ function createFakeSheet(): FakeSheet {   (RecordingGridSelection.test.tsx)
     DeleteRows: vi.fn(),
     GetSheetID: vi.fn(() => nextFakeSheetId++),
     AddSheet: vi.fn(() => nextFakeSheetId++),
+    ActivateSheet: vi.fn(),
     ScrollTo: vi.fn(),
     __fireSelection: () => subscribed?.({ type: 'selection' }),
   };
```

## What the prompt got wrong

1. **Test i with "the 10 Excel rows" would not have been red.** Excel row 0 is the zero point, and its CLSN is `0 if M_PT == 0 …`, which succeeds without reading A. So M_CLSN exists in one row, and today's WORSTN is already a quiet awaiting. The owner's red needs the owner's rows (2 kN and 50 kN, no zero point). The test covers both.
2. **"F0: red" and "F0CLSN: red, waiting on SUMMARY_F0" can't be produced by the calculator for that input.** With the owner's zeros, 0.01 / **0.2 / 0.3**, F0 is the value **0.6** and F0CLSN is **99** (beyond any class), not errors. Those zeros are not the guide's: step 10 says 0.02 / **0.02 / 0.03**. With the owner's zeros, Unit N gives **CLS "N/A" and LLV "-"**, not CLS 2 and LLV 0.001. The red the owner saw on F0 most likely came from defect B, with the summary drawn over Sheet 1's styled cells, but I couldn't confirm that, so it is not a stated cause.
3. **Part B is not "only Test Data".** The grid is shared, so it affected every screen with a summary-field template, including the real record page (see the draft-damage note above).
4. **Two small points.** The prompt pointed at `RecordingGrid.tsx` only for B, but the fix also needed `ActivateSheet` (`AddSheet` makes the new sheet active). And the existing test fakes had no such method; you ruled to add it.

## Still open (not changed here)

- **View calculation on a row cell can still disagree with the grid.** The trace never received Phase 21's cascade rule (`resolveRowError`) for row cells. With Unit blank, the grid shows M_CLSN as grey "has no value because its dependency 'M_CLS'…", while its View calculation shows red "'M_CLS' is not a known column." Summaries are fixed; trace row cells are not.
- **Report-block cells** that read a failed summary still say "'SUMMARY_X' is not a known summary field." (noted in 49K).
- **The Summary tab shows column letters and row numbers** (A, B, 1, 2 …), while Sheet 1 does not. The grid's `headers: false` setting seems to apply only to the first sheet. It is cosmetic and was not investigated.
- **Drafts saved before this fix** with a summary-field template: check rows 1–5 for label text in the first column and a cleared standard (see B).

## Owner check steps

1. **Test Data with Unit blank.** Open **Force ISO 7500-1 → Test Data → Show**. Tick REV and TENS. Fill in temperatures R1–R8, set reporting unit kN, Z1–Z3 = **0.02 / 0.02 / 0.03**, then the 2 kN row, **+ Add Row**, and the 50 kN row. Leave **Job item → Unit blank**. On the grid's **Summary** tab: FN 50, F0 0.06 and F0CLSN 1 show, while WORSTN, CLSN, CLS and LLV are **empty (waiting)**. Nothing is red.
2. **Then Unit N.** Type `N` in Job item → Unit. The Summary tab shows **FN 50, F0 0.06, CLS 2, LLV 0.001**.
3. **The tabs.** Below the grid there are two tabs, **"Sheet1" and "Summary"**, and no "+" or delete-tab button. The summary is only on "Summary". Sheet 1's top two rows are just "Measurement" and the column headings, with no "Highest point F_N" or other labels in column A.
4. **On the Summary tab,** select a value and click **View calculation**. It opens that summary field's working.
5. **The same on a draft record** of a template with summary fields. Before step 1 there, look at that draft's first rows. If the first column holds summary label text or the standard was cleared, it was saved before this fix and needs re-typing.
