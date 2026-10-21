# Phase 49L — Result: untouched rows show nothing; View calculation names the real missing input

Date: 2026-10-12 · Branch `feature/trace-ui` · Nothing committed, nothing deployed, no dev server started or stopped.

## Pre-work (CLAUDE.md RULE 3/4/8)

```
git branch
  feature/analysis-module
  feature/calculation-trace
  feature/ci-test-gate
  feature/data-recorder
* feature/trace-ui
  master
  recovery-before-20251128-113145
  recovery/20251128-115142

git worktree list
C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]

git status --short | Measure-Object -Line   -> 199 (before this phase)

node processes (full command lines):
  14720  node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js   <- the dev server
  33652  node C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js run dev         <- its npm parent
  37624, 224, 31064, 35620  npx -y @modelcontextprotocol/server-pdf --stdio          <- PDF viewer tool, not the app
  11148, 18808, 11228       C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\...\server-pdf\dist\index.js
```

- One worktree, on `feature/trace-ui`, as expected.
- The dev server (vite) runs from `C:\Users\seela\Desktop\LIMS-New`, the folder edited here.
- Nothing runs from `LIMS-New-Backup`.
- Unrelated, not touched: an untracked `src/__tmp_unit/unit.test.tsx` (dated 2026-10-12 09:57, before this session) is in the folder and runs as part of `npx vitest run` (it was in the "before" count too).

## Counts

| | Test files | Tests | tsc |
|---|---|---|---|
| Before (10:28) | 167 passed | 3054 passed | 0 errors |
| After (10:46) | 168 passed | 3075 passed | 0 errors |

+1 file and +21 tests: the new `phase49lBlankRowsAndTraceCause.test.ts`. No test was removed.

## Task 1a — consumers of per-row results (the gate)

Each one read before anything changed. "Blank row" means `isRowEmpty`: nothing typed or picked.

| Consumer | Reads | What changes when a blank row's formula cells become `{ value: null }` |
|---|---|---|
| `calibrationRecordService.ts:455-470` (directions) and `:1228-1247` (no directions): commit | `evaluateMockup` over `nonEmptyRows` only | **Nothing.** Commit drops blank rows before evaluating, so the new branch never runs there. Commit issues and stored values can't move. Proven by case vi (the 49K hash). |
| `recordRecalculation.ts:77-91` `recalculateRecord` -> `computedRows` | cells without an error that have a value | A blank row merges nothing. Before, it merged DT (and any formula that reads no typed value). `computedRows` is used nowhere outside this function (grep). |
| `useLiveRecalculation.ts:235-252` -> grid `updateComputedValues` (`RecordingGrid.tsx:860-911`) | `rowResults` | No error, value null -> `outValue = undefined` with `COMPUTED_CELL_STYLE`, which is the same quiet look as awaiting-input. The cell is empty: no red ⚠, no DT value. |
| `RecordingGrid.tsx:1183` `updateHeaders` (via `DirectionPanel.tsx:191`) | the same `writeFormulaColumnValues` | Same as above. |
| `RecordEntryPage.tsx:397` and `DirectionPanel.tsx:203-206` `findConversionFailures` (`recordingGridDocument.ts:303`) | cells with a numeric value and no error | A blank row can no longer produce a conversion failure (before, a blank row's DT value could, if DT converted). Rows that hold data: unchanged. |
| `useLiveRecalculation.ts:122-162` `computeStandardWarnings` (not in the prompt's list) | `rowResults` of rows that name a standard | Unchanged: a blank row names no standard, so it got `[]` before and still does. |
| `RecorderTemplateBuilderPage.tsx:2972` (old MockupHarness, not in the prompt's list) | `evaluateMockup` + standard warnings | A blank row shows nothing; its warnings were already `[]` (no standard). |
| Summaries and report blocks inside `evaluateMockup` | filled rows only (49K) | Unchanged. `failedColumnKinds` still comes only from filled rows: blank rows no longer evaluate, so the old `isRowEmpty` guard around it became redundant and was removed. |
| `traceRecord` (View calculation), called from `RecordEntryPage.tsx:480`, `DirectionPanel.tsx:221`, `TestDataRecordPreview.tsx:283` | built only when View calculation is clicked | Changed on purpose (Task 2). It is not called on every keystroke. |

**Gate result:** no consumer changes a commit decision, or a value for a row that holds data. Work continued.

## Red, then green (`phase49lBlankRowsAndTraceCause.test.ts`)

On today's code (before Task 2): **13 failed, 5 passed** of 18. Cases i–iii were red, as the prompt asks:

- **i**: `row 2 M_F1: expected { value: null, error: { kind: 'awaiting-input', message: 'No reference standard has been selected for this row yet, so STD_C0 has no value.' } } to deeply equal { value: null }` (both "every formula cell of the 5 blank rows" tests). The two "real rows and summaries equal the 2 rows alone" tests were already green (49K).
- **ii**: `M_CLSN: expected 'invalid-computation' to be 'awaiting-input'`; every-cell check: `row 1 M_CLS` was `{ kind: 'invalid-computation', message: "'M_A' is not a known column." }` where the grid says `{ kind: 'awaiting-input', message: "M_CLS has no value because its dependency 'M_A' does not have a value." }`; nested leaf showed `'M_CLS' is not a known column.`
- **iii**: all 5 failed with `expected undefined to deeply equal { kind: 'waiting', … }` (no root cause existed).
- **iv** (2) and **v** (1) were red too. **vi** (commit hash) was green before, as it must be.

After Task 2: **21 passed of 21**. That is the 18 above plus the 3 modal cases vii, which were added after Task 2 because the modal line did not exist before.

What the cases check:
- **i.** Force Tension, the owner's 2 rows + 3 `{}` rows + 2 null-key rows, Unit "N" and Unit blank: every formula cell of every blank row is `{ value: null }`, DT included. The 2 real rows' cells and all 7 summaries equal the 2 rows alone.
- **ii.** Unit blank: row 1's M_CLSN, M_CLS, M_A are awaiting-input with root cause `waitingFor: ['Unit in the Job item']`. Every formula cell of every row: the trace's `error` equals the cell's (kind and message), and values are equal. The nested `M_CLS` line inside M_CLSN shows M_CLS's own wait.
- **iii.** UUC Run 1 blank in row 1: Q1, QM, CLS, U wait for exactly `['UUC Run 1 (row 1)']`. UUC Run 1 + Unit blank: CLS lists both once. UUC Run 1 + UUC Run 2 blank: QM lists both once (Run 2 sits behind Run 1). Row 2 is named "row 2". Also checked: round 2 blank -> DT waits for "Tension Run 1 end"; no standard -> F1 "Standard not selected in this row"; resolution and reporting unit blank -> A waits for "Resolution in the Job item", "Reporting unit"; Z1 blank -> summary F0 waits for "Zero after Run 1".
- **iv.** M_F1 = `M_S1 / 0`: M_F1 is red and names itself (`Division by zero.`). Q1, QM, B, V, CLS, CLSN, UREP, UC, NU, K, U, REPU are red in the grid. Every formula cell's trace error equals the cell's, and every red one names M_F1 with "Division by zero.".
- **v.** Each formula cell of a `{}` row and a null-key row traces as awaiting-input "This row has no data yet." with root cause `blank-row`. A cell with a value has no root cause.
- **vi.** A real `commitRecord` of the Force sample (both directions, 3 blank rows left in each) hashes to `abb2cb7c…c5dd0b`, the 49K value. **Unchanged.** (49K case g, same hash, also passes.)
- **vii.** The modal: Unit blank, M_CLSN -> grey `Waiting for: Unit in the Job item` (class `text-gray-500`) above the unchanged tree. Broken F1, M_Q1 -> red `Error in M_F1 (Ref. force Run 1): Division by zero.`. Unit "N" -> no top line.

Also checked by script, not pinned in a test: summary root causes. Unit blank -> WORSTN, CLSN, CLS, LLV wait for "Unit in the Job item". Cal. point blank in row 2 -> FN, F0, …, LLV and every AZ wait for "Cal. point (row 2)". Z1 and Z3 blank -> F0 … LLV wait for "Zero after Run 1", "Zero after Run 3".

## Files changed, and why

| File | Change |
|---|---|
| `src/services/recorderTemplateMockup.ts` | L1. A blank row's formula cells are `{ value: null }` and are not evaluated. Rows that hold data run exactly the old code. The `isRowEmpty` guard around `failedColumnKinds` was removed because it is now always true there. |
| `src/services/recordCalculationTrace.ts` | (1) `traceRow` applies `resolveRowFailure` to each row node, so trace and grid agree on kind **and** message, and records which columns cascaded. (2) A spliced reference to a column that failed earlier in the row shows that column's own error instead of "'X' is not a known column." (the column version of 49K's summary-leaf fix). (3) A blank row traces as "This row has no data yet." (`traceBlankRow`). (4) A new "Root causes" pass: every failed row cell and summary field gets `rootCause` = `{ kind: 'waiting' / 'error' / 'blank-row', waitingFor, errors }`. (5) The 49K-correction block that re-applied the cascade rule to get `failedColumnKinds` now reads the node's kind directly, because the nodes already carry it. Exports `RecordTraceNode`, `TraceRootCause`, `TraceErrorCause`. |
| `src/modules/recorder/components/CalculationTraceModal.tsx` | One line above the tree when the node has a `rootCause`: grey `Waiting for: …` / `This row has no data yet.`, or red `Error in <label> (<name>): <message>` (several joined by `; `). The tree is unchanged. Prop type widened to `RecordTraceNode` (a type-only import, erased at build time, so the file still imports no service code). |
| `src/services/__tests__/phase49lBlankRowsAndTraceCause.test.ts` | New: cases i–vii. Runs in jsdom because of the modal cases vii. |
| 7 existing tests | See the next section. |

### How root causes are found

The evaluator stops at the first empty value, so one trace names only one missing input. To list them all, the cell's formula is traced again with each missing value found so far replaced by a stand-in (1), until it runs through or meets a genuine error. Each missing input is found from the failed leaves in the trace, or, when a custom function's argument failed and left no leaf (`cls(...)`, `poly(...)`), from the error message, which names it. A failed column or summary field is followed into its own root causes. Only the real engine (`traceExpression`) runs, on copies of the inputs. No cell value is touched, and it runs only when View calculation is clicked.

**Known limit:** a stand-in value can steer an `if` differently from the real value, so in an unusual formula an input on the other branch could be listed or missed. None of the Force template's formulas showed this in the checks above.

## Existing tests changed (full diffs)

All seven assert errors or values in a **wholly blank row** (the first allowed category). There are two kinds:

- **Tests about blank rows** (49K e, 49F gate, 49G's two blank-row lines and its "byte-identical to before 49G" reference): the assertion was changed to the new behaviour, `{ value: null }`. The 49G reference function gained the same L1 rule as the 49K adjustments it already models.
- **Tests that only used a blank row as "a row"** (Phase 21 cascade tests, typo, invalid custom-function body, no standard selected, and two Test Data direction tests): the blank row stopped being evaluated, so it no longer tested what it was written for. I gave the row one typed value (a new text/number column, or typing "5" into Reading) and left every assertion as it was. Changing the assertions to `{ value: null }` would have dropped those tests' coverage.

Diffs are against the files as they were at the start of this phase (several already had uncommitted edits from earlier phases, so `git diff` would mix those in):

```diff
--- a/src/services/__tests__/phase49kBlankRowsInSummaries.test.ts
+++ b/src/services/__tests__/phase49kBlankRowsInSummaries.test.ts
@@ -184,20 +184,20 @@
     FORCE_TEMPLATE.sections[0].columns.filter((c) => c.type !== 'formula').map((c) => [`M_${c.id}`, null]),
   );
 
-  it('one result per row; a blank row as the grid emits it is never red: each formula cell waits or (DT, temperatures only) has its value', () => {
+  // Phase 49L (owner decision L1): a blank row's formula cells show nothing —
+  // `{ value: null }`, no error, DT included — however the row is stored.
+  it('one result per row; a blank row as the grid emits it shows nothing in its formula cells, DT included', () => {
     const result = recalcForce('Tension', [...rowsOf('Tension'), NULL_ROW, NULL_ROW]);
     expect(result.rowResults).toHaveLength(12);
     for (const key of formulaKeys) {
-      const cell = result.rowResults[11][key];
-      if (key === 'M_DT') expect(cell.error, key).toBeUndefined();
-      else expect(cell?.error?.kind, key).toBe('awaiting-input');
+      expect(result.rowResults[11][key], key).toEqual({ value: null });
     }
   });
 
-  it("a draft's untouched starting row ({}) keeps today's result, invalid-computation (not changed by this phase)", () => {
+  it("a draft's untouched starting row ({}) shows nothing too (Phase 49L)", () => {
     const result = recalcForce('Tension', [...rowsOf('Tension'), {}]);
     expect(result.rowResults).toHaveLength(11);
-    expect(result.rowResults[10].M_CLSN.error).toEqual({ kind: 'invalid-computation', message: "'M_PT' is not a known column." });
+    expect(result.rowResults[10].M_CLSN).toEqual({ value: null });
   });
 });
 
--- a/src/services/__tests__/phase49fNoDirectionsGate.test.ts
+++ b/src/services/__tests__/phase49fNoDirectionsGate.test.ts
@@ -531,15 +531,15 @@
     expect(result.computedRows).toEqual([
       EVALUATED_ROWS[0],
       EVALUATED_ROWS[1],
-      // The blank row: only the formulas that read no row value have a value.
-      { M_RES: RES, M_X: X },
+      // The blank row: nothing, not even the formulas that read no row value (Phase 49L).
+      {},
     ]);
     expect(result.rowResults[2]).toEqual({
-      M_F: { value: null, error: { kind: 'awaiting-input', message: 'No reference standard has been selected for this row yet, so STD_C1 has no value.' } },
-      M_ERR: { value: null, error: { kind: 'awaiting-input', message: "M_ERR has no value because its dependency 'M_F' does not have a value." } },
-      M_RES: { value: RES },
-      M_X: { value: X },
-      M_P: { value: null, error: { kind: 'awaiting-input', message: "M_P has no value because its dependency 'M_ERR' does not have a value." } },
+      M_F: { value: null },
+      M_ERR: { value: null },
+      M_RES: { value: null },
+      M_X: { value: null },
+      M_P: { value: null },
     });
     // Phase 49K: the blank row no longer holds the summaries; they are the committed numbers.
     expect(result.summary).toEqual({ MAXERR: { value: MAXERR }, MEANF: { value: MEANF }, TICKS: { value: 2 } });
--- a/src/services/__tests__/phase49gSummaryInRowFormulas.test.ts
+++ b/src/services/__tests__/phase49gSummaryInRowFormulas.test.ts
@@ -109,9 +109,9 @@
     expect(result.rows[3].M_A).toEqual({ value: 50.5 / 50 * 100 });
     // The owner's check: 20, 40, 100.
     expect([0, 2, 3].map((i) => result.rows[i].M_P.value)).toEqual([10 / 50 * 100, 20 / 50 * 100, 50 / 50 * 100]);
-    // A blank row has no point of its own, so its cells wait for input as before.
-    expect(result.rows[1].M_P).toEqual({ value: null, error: { kind: 'awaiting-input', message: 'M_PT has no value yet.' } });
-    expect(result.rows[4].M_A).toEqual({ value: null, error: { kind: 'awaiting-input', message: 'M_U1 has no value yet.' } });
+    // A blank row has no point of its own, so its cells show nothing (Phase 49L).
+    expect(result.rows[1].M_P).toEqual({ value: null });
+    expect(result.rows[4].M_A).toEqual({ value: null });
   });
 
   it('the summary pass reuses the pre-row value; a field the rows do not read skips the blank row too (49K)', () => {
@@ -534,7 +534,14 @@
         }
       }
     }
-    return { rows: all.rows, summary, blocks: filled.blocks };
+    // Phase 49L (L1): a blank row's formula cells are `{ value: null }`.
+    const formulaKeys = new Set(t.sections.flatMap((s) => s.columns.filter((c) => c.type === 'formula').map((c) => `${s.id}_${c.id}`)));
+    const allRows = all.rows.map((row, i) =>
+      isRowEmpty(t, rows[i] as any)
+        ? Object.fromEntries(Object.entries(row).map(([key, cell]) => [key, formulaKeys.has(key) ? { value: null } : cell]))
+        : row,
+    );
+    return { rows: allRows, summary, blocks: filled.blocks };
   }
 
   for (const [name, t] of templates) {
--- a/src/services/__tests__/recorderTemplateMockup.test.ts
+++ b/src/services/__tests__/recorderTemplateMockup.test.ts
@@ -111,6 +111,8 @@
             { id: 'A', label: 'a', order: 1, type: 'formula', expression: 'STD_C1' },
             { id: 'B', label: 'b', order: 2, type: 'formula', expression: 'CAL_A * 2' },
             { id: 'C', label: 'c', order: 3, type: 'formula', expression: 'CAL_B + 1' },
+            // Phase 49L: a typed value, so the row holds data and is evaluated.
+            { id: 'NOTE', label: 'note', order: 4, type: 'text' },
           ],
         },
       ],
@@ -119,7 +121,7 @@
   }
 
   it('test 4: one message names the real cause (A); B and C say they depend on a value that is not available; nothing claims a real column is unknown', () => {
-    const result = evaluateMockup(chainTemplate(), [{ CAL_STD: null }], {});
+    const result = evaluateMockup(chainTemplate(), [{ CAL_STD: null, CAL_NOTE: 'x' }], {});
 
     expect(result.rows[0].CAL_A.error?.message).toMatch(/no reference standard/i);
     expect(result.rows[0].CAL_B.error?.message).toBe(
@@ -135,7 +137,7 @@
   });
 
   it('test 5: error kinds are preserved down the chain — awaiting-input stays awaiting-input, never upgraded to invalid-computation', () => {
-    const result = evaluateMockup(chainTemplate(), [{ CAL_STD: null }], {});
+    const result = evaluateMockup(chainTemplate(), [{ CAL_STD: null, CAL_NOTE: 'x' }], {});
 
     expect(result.rows[0].CAL_A.error?.kind).toBe('awaiting-input');
     expect(result.rows[0].CAL_B.error?.kind).toBe('awaiting-input');
@@ -150,12 +152,13 @@
           columns: [
             { id: 'A', label: 'a', order: 0, type: 'formula', expression: '1 / 0' },
             { id: 'B', label: 'b', order: 1, type: 'formula', expression: 'CAL_A * 2' },
+            { id: 'NOTE', label: 'note', order: 2, type: 'text' },
           ],
         },
       ],
       summaryFields: [],
     });
-    const result = evaluateMockup(template, [{}], {});
+    const result = evaluateMockup(template, [{ CAL_NOTE: 'x' }], {});
 
     expect(result.rows[0].CAL_A.error?.kind).toBe('invalid-computation');
     expect(result.rows[0].CAL_B.error?.kind).toBe('invalid-computation');
@@ -169,12 +172,15 @@
       sections: [
         {
           id: 'CAL', label: 'x', order: 0,
-          columns: [{ id: 'A', label: 'a', order: 0, type: 'formula', expression: 'CAL_TYPO' }],
+          columns: [
+            { id: 'A', label: 'a', order: 0, type: 'formula', expression: 'CAL_TYPO' },
+            { id: 'NOTE', label: 'note', order: 1, type: 'text' },
+          ],
         },
       ],
       summaryFields: [],
     });
-    const result = evaluateMockup(template, [{}], {});
+    const result = evaluateMockup(template, [{ CAL_NOTE: 'x' }], {});
     expect(result.rows[0].CAL_A.error?.message).toBe("'CAL_TYPO' is not a known column.");
   });
 });
@@ -240,13 +246,16 @@
       sections: [
         {
           id: 'CAL', label: 'x', order: 0,
-          columns: [{ id: 'ERR', label: 'c', order: 0, type: 'formula', expression: 'broken(1)' }],
+          columns: [
+            { id: 'ERR', label: 'c', order: 0, type: 'formula', expression: 'broken(1)' },
+            { id: 'NOTE', label: 'note', order: 1, type: 'text' },
+          ],
         },
       ],
       summaryFields: [],
       customFunctions: [{ name: 'broken', params: ['a'], expression: 'a +' }], // syntax error
     });
-    const result = evaluateMockup(template, [{}], {});
+    const result = evaluateMockup(template, [{ CAL_NOTE: 'x' }], {});
     expect(result.rows[0].CAL_ERR.error).toBeDefined();
   });
 });
--- a/src/services/__tests__/standardNamespaceIsolation.test.ts
+++ b/src/services/__tests__/standardNamespaceIsolation.test.ts
@@ -162,12 +162,14 @@
             columns: [
               { id: 'STDSEL', label: 'Standard', order: 0, type: 'standard' },
               { id: 'X', label: 'X', order: 1, type: 'formula', expression: `${variable} + 1` },
+              // Phase 49L: a typed value, so the row holds data and is evaluated.
+              { id: 'R', label: 'R', order: 2, type: 'number' },
             ],
           },
         ],
       });
       // No standard selected on this row.
-      const result = evaluateMockup(t, [{ M_STDSEL: null }], {}, STANDARDS);
+      const result = evaluateMockup(t, [{ M_STDSEL: null, M_R: 5 }], {}, STANDARDS);
       expect(result.rows[0].M_X.error?.kind).toBe('awaiting-input');
       expect(result.rows[0].M_X.value).toBeNull();
     },
--- a/src/pages/__tests__/phase49f2BuilderDirections.test.tsx
+++ b/src/pages/__tests__/phase49f2BuilderDirections.test.tsx
@@ -223,6 +223,8 @@
     render(<MockupHarness template={harnessTemplate(true)} />);
     const select = screen.getByLabelText('Preview as direction') as HTMLSelectElement;
     expect(select.value).toBe('T'); // the first direction until another is chosen
+    // Phase 49L: a typed reading, so the row holds data and is evaluated.
+    fireEvent.change(screen.getByLabelText('M_R (row 1)'), { target: { value: '5' } });
 
     fireEvent.click(screen.getByRole('button', { name: 'Evaluate' }));
     expect(screen.getByTestId('M_K-row0').textContent).toBe('1');
--- a/src/pages/__tests__/phase49g2BuilderDirectionInputs.test.tsx
+++ b/src/pages/__tests__/phase49g2BuilderDirectionInputs.test.tsx
@@ -230,6 +230,8 @@
 
   it('feeds DIR_IN_*: 0.1 + 0 + 0.2 shows 0.3; clearing Z2 shows awaiting input, not 0.1 + 0.2', () => {
     render(<MockupHarness template={harnessTemplate(true)} />);
+    // Phase 49L: a typed reading, so the row holds data and is evaluated.
+    fireEvent.change(screen.getByLabelText('M_R (row 1)'), { target: { value: '5' } });
     fireEvent.change(screen.getByLabelText('DIR_IN_Z1'), { target: { value: '0.1' } });
     fireEvent.change(screen.getByLabelText('DIR_IN_Z2'), { target: { value: '0' } });
     fireEvent.change(screen.getByLabelText('DIR_IN_Z3'), { target: { value: '0.2' } });
@@ -245,6 +247,7 @@
 
   it('text that is not a number reads awaiting input too', () => {
     render(<MockupHarness template={harnessTemplate(true)} />);
+    fireEvent.change(screen.getByLabelText('M_R (row 1)'), { target: { value: '5' } });
     fireEvent.change(screen.getByLabelText('DIR_IN_Z1'), { target: { value: 'abc' } });
     fireEvent.change(screen.getByLabelText('DIR_IN_Z2'), { target: { value: '1' } });
     fireEvent.change(screen.getByLabelText('DIR_IN_Z3'), { target: { value: '1' } });
```

## What in the prompt proved wrong or incomplete

None of these changed what had to be built, so I did not stop. Each is reported here as asked.

1. **The tree prints waiting lines in red** (the most important one). `CalculationTraceModal.tsx:121-123` is quoted correctly, but every error line in the tree, awaiting-input included, is `text-red-700`. L2 says View calculation on a waiting cell is grey like the grid, while Task 2.3 says keep the tree unchanged. I followed Task 2.3: the new top line is grey, but the root line under it still reads, in red, `[awaiting input] M_CLSN has no value because its dependency 'M_CLS' does not have a value.` Making awaiting lines grey is a one-line change at `CalculationTraceModal.tsx:123` (pick the class by `node.error.kind`). **Not done. Waiting for the owner's OK.**
2. **"DT, which reads only temperatures"** is not quite right. DT also reads `DIR_IS_T` and `REC_REV`. What makes DT compute in a blank row is that it reads no typed value. Likewise, a `{}` row was not red everywhere: F1–F3, UCAL, UDRIFT, ULIN, USTD and UTEMP read `STD_*` first and waited quietly (seen in the red run: row 2 M_F1 "No reference standard has been selected…").
3. **"REC by checkbox label"** in the missing-input list can never happen. A checkbox always reads 1 or 0 (`evaluator.ts`: "A checkbox always has a value, so this never reads awaiting-input"), and `DIR_IS_*` likewise. The labels are wired anyway, so they would read correctly if that ever changed.
4. **Case ii "row 1"** only works on the owner's rows (2 kN first). On the 10 Excel rows, row 1 is the zero point, where M_CLSN = 0 and M_CLS / M_A = "-" (they wait for nothing). The test uses the owner's two rows.
5. **The consumer list** missed two readers of per-row results: `computeStandardWarnings` (`useLiveRecalculation.ts:122`) and the old MockupHarness (`RecorderTemplateBuilderPage.tsx:2972`). Both were checked above and are unaffected.

## Seen, not changed (outside this phase)

- A row that holds data but is stored **without** some input keys (e.g. `{ M_PT: 5 }`) still shows red `'M_U1' is not a known column.`. L1 covers only wholly blank rows, and the grid normally sends every key. The trace now names it: `Error in M_Q1 (q Run 1 (%)): 'M_U1' is not a known column.`.

## Owner check steps

Use a Force record draft, or Test Data with the Force template (with directions, both use one panel per direction, which passes the direction to the grid and to View calculation).

1. Open a **new** draft, or Test Data, and tick Tension. The untouched starting rows show **nothing** in every formula column: no red ⚠, no DT number.
2. Leave the Job item **Unit** blank. Type a row (e.g. Cal. point 2, standard, UUC/Std Runs). Click a waiting cell such as Class (number) or a (resolution) -> **View calculation**. The line above the tree is grey: **"Waiting for: Unit in the Job item"**. (The tree's own first line is still red text; see item 1 above.)
3. Type the Unit (N). The values appear in that row, and the summaries fill in.
4. Optional: clear UUC Run 1 in that row -> View calculation on q mean -> grey "Waiting for: UUC Run 1 (row 1)".
