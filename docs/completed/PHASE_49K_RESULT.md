# Phase 49K — Result: blank rows no longer hold up summaries; a waiting summary is not a red error

Status: **built and tested, not committed.** All tests pass and tsc is clean. The Force commit result is byte-identical before and after. Your screen check is still to do (steps at the end), because the app asks for sign-in.

I stopped once after Task 1, because the prompt was wrong about the trace. You ruled (2026-10-11) that the trace gets the same fix, and that each field names its own dependency. Details are below.

## Pre-work (2026-10-11)

```
git branch --show-current -> feature/trace-ui
git worktree list         -> C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]   (only one)
git status --short        -> 188 lines before this phase (earlier phases' uncommitted work, incl. 49J)
node.exe processes        -> vite: "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js" (PID 14720)
                             npm run dev (PID 33652), plus MCP pdf-server processes (npm-cache, not the project)
```

Nothing runs from `LIMS-New-Backup`. The dev server serves `C:\Users\seela\Desktop\LIMS-New`, which is where every edit went. I did not start or stop it.

## Counts

| | Before | After |
|---|---|---|
| `npx vitest run` | 163 files, **3007 passed** | 164 files, **3024 passed** (+17 new, 0 failed) |
| `npx tsc --noEmit` | **0 errors** | **0 errors** |

## What the prompt got wrong

1. **"Nothing else changes: not … the trace" (stopped here; owner ruling: fix the trace too).** `recordCalculationTrace.ts:436` uses `isRowEmpty` only for the Phase 49G **pre-row** fields. The trace evaluates the other summaries (`traceSummaryFields`) and the report blocks (`traceBlocks`) itself, over **every** row. The record page and every DirectionPanel pass blank rows to it. On today's code with 10 Force rows plus 3 blank rows, the trace gave CLS = red "'SUMMARY_CLSN' is not a known summary field.". After a mockup-only change, the CLS cell would have shown 2 while its own View calculation still showed that red message.
2. **Case b's message (owner ruling: name your own dependency).** The prompt gave CLSN, CLS and LLV all `… dependency 'SUMMARY_WORSTN' …`. CLS and LLV read `SUMMARY_CLSN`, so, as resolveRowError does for columns, they say `… its dependency 'SUMMARY_CLSN' does not have a value.`
3. **Case e: "formula cells are awaiting-input, as today" is only half true.** It holds for a blank row as the grid sends it, with every input key present and null. The one exception is DT, which reads only temperatures and so has a value. A new draft's untouched starting rows are stored as `{}`, and today every formula cell in them is **red** invalid-computation ("'M_PT' is not a known column."). This phase does not touch per-row results, so the test pins both behaviours as they are. Those red cells are a separate problem (see "Still open").
4. **Case b on row 0 would have tested nothing.** Excel row 0 is the zero point, and its formulas give "-" without reading U1. The test blanks U1 on row 1 (2 kN) instead.
5. **`FORCE_TEMPLATE` has a blank `equipmentTypeId`.** The commit test (case g) gives it one (`eqtypeForce`). The values are unaffected.
6. **Small line-number drift.** The MockupHarness call is now at `RecorderTemplateBuilderPage.tsx:2972` (+4 from 49J).

## Files changed

| File | Why |
|---|---|
| `src/services/recorderTemplateMockup.ts` | (1) Summaries after the rows, and report blocks, read only rows where `!isRowEmpty(template, rawRow)`. The per-row results still have every row. (2) New exported `resolveSummaryError`: a summary that fails only because it reads a summary that already failed gets that field's kind and the message `SUMMARY_<id> has no value because its dependency 'SUMMARY_<dep>' does not have a value.` A name the template does not have keeps "'SUMMARY_X' is not a known summary field." `evaluator.ts` is unchanged. |
| `src/services/recordCalculationTrace.ts` | Per owner ruling: the same two rules in the trace. Summaries and blocks trace over the filled rows, so the aggregates' row traces are spliced from the matching rows. Their typed inputs get the record's own row numbers back, through the same `withRecordRowIndexes` the 49G pre-row step uses. A summary reading a failed summary gets the same message, through `resolveSummaryError`. A spliced `SUMMARY_` leaf shows the target field's own reason (e.g. "M_CLSN is not filled in for every row yet."), not the evaluator's "not a known summary field". |
| `src/services/__tests__/phase49kBlankRowsInSummaries.test.ts` (new) | 17 tests: cases a–g from the prompt and case h (the trace agrees with the cell). |
| `src/services/__tests__/phase49fNoDirectionsGate.test.ts` | One assertion of the removed behaviour (diff below). |
| `src/services/__tests__/phase49gSummaryInRowFormulas.test.ts` | Four tests asserting removed behaviour (diff below). |

Commit and the validator are unchanged, and so are the screens and `evaluator.ts`. Commit already passes only non-blank rows, so it is unaffected (case g).

## Task 1 — red, then green

The new test file was written and run **before** any code change. To prove red on the exact pre-change code after later test edits, I rebuilt the original `recorderTemplateMockup.ts` by undoing only this phase's edits, swapped it in, ran the tests, and restored the file (`cmp` confirmed it). Result on the original mockup: **7 failed, 6 passed**.

| Case | Original code | After |
|---|---|---|
| a. 10 rows + 3 blank rows = 10 rows alone; CLS 2, LLV 0.001 (2 tests) | **fail** (WORSTN awaiting) | pass |
| b. CLSN/CLS/LLV awaiting with "has no value because its dependency…" | **fail** (invalid-computation "'SUMMARY_WORSTN' is not a known summary field.") | pass |
| b. nothing invalid; no "not a known summary field" anywhere | **fail** | pass |
| b. WORSTN still waits; FN/F0/F0CLSN keep their values (2 tests) | pass | pass |
| c. upstream invalid → downstream invalid, naming it | **fail** | pass |
| d. unknown field keeps "'SUMMARY_X' is not a known summary field." | pass | pass |
| e. blank rows still in per-row results, unchanged (2 tests) | pass | pass |
| f. no directions + report block: blank rows ignored, filled values unchanged (2 tests) | **fail** (MAXERR awaiting) | pass |
| g. Force commit hash | pass (baseline) | pass |

Case h (4 tests) was added after the ruling. Run against the **original** `recordCalculationTrace.ts` (swapped in, then restored), all 4 failed. After the change, all 4 pass:
- with blank rows, every summary trace has the cell's value (CLS 2, LLV 0.001);
- aggregate inputs carry the record's own row numbers (`[0, 2, 3, 4, 5, 7, 8, 9, 10, 11]` with blank rows at 1 and 6), and each computed input opens its own row's trace;
- a half-filled row gives the same kinds and messages in the trace as in the cells, and the `SUMMARY_WORSTN` leaf shows WORSTN's own reason;
- report blocks in the trace match the cell.

## Case g — the Force commit, byte-identical

This is a real `commitRecord` of the Force sample over the fake Firestore. Both directions have the 10 Excel rows each plus 3 blank draft rows. Both load cells are seeded with their Tensile/Compressive equations and k1–k4 constants. What I compared is the stored `{ T: { rows, summary }, C: { rows, summary } }` as JSON.

| | Bytes | SHA-256 |
|---|---|---|
| Before the change | 16,902 | `abb2cb7c95cbd7690818ba76330ef6cb34105bb3a78f46d6f473f524b8c5dd0b` |
| After the change | 16,902 | `abb2cb7c95cbd7690818ba76330ef6cb34105bb3a78f46d6f473f524b8c5dd0b` |

`cmp` of the two dumps: **identical**. Stored summary, both directions: FN 50, F0 0.06, F0CLSN 1, WORSTN 2, CLSN 2, CLS 2, LLV 0.001. The test pins the hash, so any future change to these stored values fails it.

## Existing tests changed (only to the new behaviour)

All five failed after the change, and every one asserted exactly a behaviour this phase removes: a wholly blank row holding a summary at awaiting, or "not a known summary field" for a field that exists. No other test failed.

**`phase49fNoDirectionsGate.test.ts`**: `ROWS[2]` is `{}`. The summary now equals the file's own committed numbers (`MAXERR`, `MEANF`, the same constants the next test already expects from the used rows alone).

```diff
@@ -540,11 +540,8 @@ describe('49F gate — live recalculation for a template without directions', ()
       M_X: { value: X },
       M_P: { value: null, error: { kind: 'awaiting-input', message: "M_P has no value because its dependency 'M_ERR' does not have a value." } },
     });
-    expect(result.summary).toEqual({
-      MAXERR: { value: null, error: { kind: 'awaiting-input', message: 'M_ERR is not filled in for every row yet.' } },
-      MEANF: { value: null, error: { kind: 'awaiting-input', message: 'M_F is not filled in for every row yet.' } },
-      TICKS: { value: 2 },
-    });
+    // Phase 49K: the blank row no longer holds the summaries; they are the committed numbers.
+    expect(result.summary).toEqual({ MAXERR: { value: MAXERR }, MEANF: { value: MEANF }, TICKS: { value: 2 } });
   });
```

**`phase49gSummaryInRowFormulas.test.ts`**:
- MINPT: a `BLANK` row held it at awaiting. It is now 10.
- The three "byte-identical to before 49G" tests: they still compare against the frozen pre-49G copy. The expected side now applies just 49K's two rules: summaries and blocks over filled rows, and the dependency message. Rows must still match byte for byte. The "summary loop" template and the "control" test were not changed and still pass.

```diff
@@ -36,7 +36,7 @@ import {
   type ComputedTraceNode,
   type TemplateShape,
 } from '../../modules/recorder/formula';
-import { evaluateMockup } from '../recorderTemplateMockup';
+import { evaluateMockup, isRowEmpty, type MockupResult } from '../recorderTemplateMockup';
 import { evaluateMockup as evaluateMockupBefore49G } from './phase49gPre49GMockup';
 import { directionIds, verifyTemplate } from '../recorderTemplateValidation';
 import { recalculateRecord } from '../recordRecalculation';
@@ -114,16 +114,14 @@ describe('evaluateMockup — a column formula reading SUMMARY_FN', () => {
     expect(result.rows[4].M_A).toEqual({ value: null, error: { kind: 'awaiting-input', message: 'M_U1 has no value yet.' } });
   });
 
-  it('the summary pass reuses the pre-row value; a field the rows do not read still counts every row', () => {
+  it('the summary pass reuses the pre-row value; a field the rows do not read skips the blank row too (49K)', () => {
     const t = withSummaryFields([FN, { id: 'MINPT', label: 'min', type: 'number', expression: 'col_min(M_PT)' }]);
     const result = evaluateMockup(t, [{ M_PT: 10, M_U1: 1 }, BLANK], {});
     // Over ALL rows FN would wait for the blank row; it shows the value the rows used.
     expect(result.summary.FN).toEqual({ value: 10 });
-    // MINPT is not read by any row, so it is evaluated after the rows exactly as before 49G.
-    expect(result.summary.MINPT).toEqual({
-      value: null,
-      error: { kind: 'awaiting-input', message: 'M_PT is not filled in for every row yet.' },
-    });
+    // MINPT is not read by any row, so it is evaluated after the rows — since
+    // Phase 49K over the rows that hold data, so the blank row does not hold it.
+    expect(result.summary.MINPT).toEqual({ value: 10 });
   });
 
   it('a later summary field can read FN, and FN can be read through another field', () => {
@@ -482,13 +480,48 @@ describe('a template where no row reads SUMMARY_ is byte-identical to before 49G
     ],
   ];
 
+  /**
+   * Phase 49K's two rules, applied to the pre-49G result: summaries and blocks
+   * read only the rows that hold data, and a summary that fails only because it
+   * reads a summary that failed gets that one's kind and the "has no value
+   * because its dependency" message. Everything else must still match byte for byte.
+   */
+  function before49GWith49K(
+    t: RecorderTemplate,
+    rows: Array<Record<string, CellValue>>,
+    env: Record<string, CellValue>,
+    blockRows: Record<string, Array<Record<string, CellValue>>>,
+  ): MockupResult {
+    const all = evaluateMockupBefore49G(t, rows, env, {}, blockRows);
+    const filled = evaluateMockupBefore49G(t, rows.filter((row) => !isRowEmpty(t, row as any)), env, {}, blockRows);
+    const summary = filled.summary;
+    for (let changed = true; changed; ) {
+      changed = false;
+      for (const [id, result] of Object.entries(summary)) {
+        const match = /^'SUMMARY_([A-Z][A-Z0-9]*)' is not a known summary field\.$/.exec(result.error?.message ?? '');
+        const dependency = match ? summary[match[1]] : undefined;
+        if (match && dependency?.error) {
+          summary[id] = {
+            value: null,
+            error: {
+              kind: dependency.error.kind,
+              message: `SUMMARY_${id} has no value because its dependency 'SUMMARY_${match[1]}' does not have a value.`,
+            },
+          };
+          changed = true;
+        }
+      }
+    }
+    return { rows: all.rows, summary, blocks: filled.blocks };
+  }
+
   for (const [name, t] of templates) {
     it(`${name}: rows, summary and blocks`, () => {
       for (const rows of ROW_SETS) {
         for (const env of [{}, { ENV_TEMP_R1: 21.5 }, { ENV_TEMP_R1: null }]) {
           const blockRows = { BUD: [{ BUD_V: 2 }, { BUD_V: null }] };
           const now = evaluateMockup(t, rows, env, {}, blockRows);
-          const before = evaluateMockupBefore49G(t, rows, env, {}, blockRows);
+          const before = before49GWith49K(t, rows, env, blockRows);
           expect(JSON.stringify(now)).toBe(JSON.stringify(before));
         }
       }
```

## Still open (not changed here)

- **A report-block cell** that reads a failed summary still says "'SUMMARY_X' is not a known summary field.". This phase's rule covers summary fields only, and the block code path keeps resolveRowError unchanged. It is the same red message, just in a block, and could get the same treatment in a later phase.
- **A new draft's untouched starting rows (`{}`)** show red ⚠ in their formula cells until the grid has re-sent them with null keys (case e, second test).
- **Test Data still starts with one blank row (Phase 49J's choice).** Extra blank rows no longer hold the summary, so it could now start like a record. That is your call; I left it unchanged.

## Owner check steps

Before you start, CAL-FRC-003/004 must have the 49I guide's Tensile equations and constants.

**Test Data**
1. Open **Force ISO 7500-1 → Test Data → Show**.
2. Fill in the guide's step-10 values: Job item 0.01 / N; tick REV and TENS; Tension temperatures R1–R8; reporting unit kN; Z1–Z3 = 0.02 / 0.02 / 0.03; then the 2 kN row, **+ Add Row**, and the 50 kN row.
3. Click **+ Add Row** two or three more times and leave those rows blank.
4. The grid's summary sheet should still show **FN 50, F0 0.06, CLS 2, LLV 0.001**, with no red "not a known summary field" anywhere.
5. Select the CLS summary cell and click **View calculation**. It should show 2 and its working, with no red message.
6. Clear one typed cell in the 2 kN row (e.g. UUC Run 1). WORSTN, CLSN, CLS and LLV should go quiet grey (waiting) with no red text. Type the value back and they return.

**A draft record** (any Force job item)
7. Tick TENS (and REV), then type only the 2 kN and 50 kN points. The draft keeps its other blank starting rows.
8. FN, F0, CLS and LLV show the same values without deleting the blank rows. No red "not a known summary field" appears, and View calculation on CLS agrees.
9. Commit behaves exactly as before. Blank rows are dropped and the stored values are unchanged (case g).
