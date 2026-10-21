# Phase 49L correction — Result: waiting lines in the View calculation tree are grey; stray test removed

Date: 2026-10-12 · Branch `feature/trace-ui` · Nothing committed, nothing deployed, no dev server started or stopped.

## Pre-work (CLAUDE.md RULE 3/4/8)

```
git branch          -> * feature/trace-ui  (plus feature/analysis-module, feature/calculation-trace,
                       feature/ci-test-gate, feature/data-recorder, master,
                       recovery-before-20251128-113145, recovery/20251128-115142)
git worktree list   -> C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]   (only one)
git status --short | Measure-Object -Line  -> 205

node processes (full command lines):
  14720  node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js   <- the dev server
  33652  node C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js run dev         <- its npm parent
  37624, 224, 31064, 35620  npx -y @modelcontextprotocol/server-pdf --stdio          <- PDF viewer tool, not the app
  11148, 18808, 11228, 38140  C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\...\server-pdf\dist\index.js
```

- One worktree, on `feature/trace-ui`, as expected.
- The dev server runs from `C:\Users\seela\Desktop\LIMS-New`, the folder edited here.
- Nothing runs from `LIMS-New-Backup`.

## Counts

| | Test files | Tests | tsc |
|---|---|---|---|
| Before | 168 passed | 3075 passed | 0 errors |
| After | 168 passed | 3076 passed | 0 errors |

Reconciled: 168 files − 1 (stray `unit.test.tsx`) + 1 (new test file) = 168. 3075 tests − 1 (the stray file's one test, "report unit in Test Data") + 2 (the new test's two) = 3076.

## Task 1 — grey waiting lines

`src/modules/recorder/components/CalculationTraceModal.tsx:125`, nothing else changed (diff against the file as it was after Phase 49L; the file keeps its CRLF line endings):

```diff
--- a/src/modules/recorder/components/CalculationTraceModal.tsx
+++ b/src/modules/recorder/components/CalculationTraceModal.tsx
@@ -122,7 +122,7 @@
         <span className="text-gray-400">=</span>
 
         {node.error ? (
-          <span className="text-sm font-medium text-red-700">
+          <span className={`text-sm font-medium ${node.error.kind === 'awaiting-input' ? 'text-gray-500' : 'text-red-700'}`}>
             [{node.error.kind === 'awaiting-input' ? 'awaiting input' : 'invalid'}] {node.error.message}
           </span>
         ) : (
```

New test `src/modules/recorder/components/__tests__/phase49lCorrectionGreyTree.test.tsx` (2 tests). It uses the Force template and the owner's two rows, builds the real trace with `traceRecord`, renders the modal, and opens every collapsed node so the whole tree is on screen.

- **a.** Job item Unit blank, M_CLSN: the tree has exactly two waiting lines (M_CLSN waiting on M_CLS, and the nested M_CLS waiting on M_A). Both carry `text-gray-500`; no `[invalid]` line exists; nothing in the modal carries `text-red-700` (the 49L top line "Waiting for: Unit in the Job item" is grey too).
- **b.** M_F1 = `M_S1 / 0` (49L case iv), M_Q1: at least two `[invalid]` lines, all `text-red-700`, one of them "Division by zero."; no waiting line is red.

Red, then green: with the class change temporarily reverted, case a fails with `expected 'text-sm font-medium text-red-700' to contain 'text-gray-500'` and case b passes (it already was red). With the change restored, both pass. The existing `CalculationTraceModal.test.tsx` (11 tests, including the "awaiting input" text check) and the 49L test (21 tests) still pass.

One thing I got wrong on the way: my first draft of case a asserted "at least 3 waiting lines", which was a guess. The test failed (2 found); I printed the real tree to confirm it has exactly two, and the test now asserts that.

## Task 2 — the stray test

Checked before deleting, as the prompt asked:

```
git status --short src/__tmp_unit   -> ?? src/__tmp_unit/        (untracked)
src\__tmp_unit\unit.test.tsx        -> 2846 bytes, last written 12-Oct-26 9:57:15 AM
first lines                         -> /** @vitest-environment jsdom */
                                       import React from 'react';
                                       import { it, vi } from 'vitest';
                                       import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
folder contents                     -> unit.test.tsx only
```

All matched. Deleted `src/__tmp_unit/unit.test.tsx` and the (then empty) `src/__tmp_unit` folder. Afterwards `Test-Path src/__tmp_unit` is False and `git status` shows nothing for it. Nothing else was deleted. I also made and removed a one-line scratch file of my own while debugging; it was never tracked and is gone.

## What in the prompt proved wrong

Nothing that changed the work. Line numbers matched (the span is at line 125 as the prompt says; 49L's report said 123 because the file has shifted since).

## Owner check steps

1. Leave the Job item Unit blank and type a calibration row. Click a waiting cell (e.g. Class (number)) -> **View calculation**. The whole explanation is grey: the "Waiting for: Unit in the Job item" line on top, and the lines in the tree below it (`[awaiting input] …`, including the nested one).
2. For a genuine error (e.g. a formula that divides by zero), View calculation shows red, top line and tree lines both.
3. Type the Unit: values appear and the trace has no error lines.
