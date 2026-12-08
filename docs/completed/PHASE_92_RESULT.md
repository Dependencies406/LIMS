# Phase 92 — RESULT: flaky 89A / 89B / 80I tests

**Outcome (final, after the owner's §8 ruling — section 10): Done-when #1 is met.** 60/60 solo runs passed, 3/3
full-suite runs had 0 failures (exit 0), tsc 0, build 0, and only the 7 named files changed.

**Round 1 (sections 2-9, kept as they were written):** NOT DONE. Two of the three full-suite runs failed on the same
test: 89B "automatic Sample for records …" at line 539 (line 538 before this phase), "expected 'existing' to be
'sample'". The cause was an error in the prompt's Cause 1 (section 7). The owner approved the section 8 fix
("Apply §8 and rerun"). It was applied and everything was rerun (section 10).

Run by Claude Opus 5.5, 2026-12-07, about 15:39–16:55 +07. Nothing committed, stashed, reset or deployed.

---

## 1. Pre-work

```
git branch            → * feature/trace-ui   (others: claude/phase-75-email-code-login-5aad3b, feature/analysis-module,
                         feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master,
                         recovery-before-20251128-113145, recovery/20251128-115142)
git rev-parse --short HEAD → f158219   (as expected)
git worktree list     → C:/Users/seela/Desktop/LIMS-New                                                     f158219 [feature/trace-ui]
                         C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 (detached HEAD)   (not touched)
git status --short    → ?? docs/PHASE_92_PROMPT_FLAKY_TESTS.md
                         ?? docs/PHASE_92_STATUS.md
git log: e1034e1 2026-12-07 08:36:29 +0000 (= 15:36 +07), f158219 08:38:40 +0000 (= 15:38 +07) — matches Context.
```

node.exe processes:

| PID | Command line |
|---|---|
| 46600 | `C:\Users\seela\AppData\Local\Programs\@accomplishdesktop\resources\nodejs\win32-x64\node.exe …\daemon\index.js --data-dir C:\Users\seela\AppData\Roaming\Accomplish` (not this project) |
| 40812 | `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev` |
| 43908 | `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` — listens on `[::1]:5173` (netstat) |

The dev server runs from `C:\Users\seela\Desktop\LIMS-New`. Nothing runs from LIMS-New-Backup. The dev server was not stopped.

## 2. Baseline (before any edit)

| Command | Result | Exit |
|---|---|---|
| `npm test` (15:40:38, 379 s) | 337 files (1 failed) / 6199 tests, **1 failed** | 1 |
| `npx tsc --noEmit` | no output | 0 |

Failing test: phase89bBuilderPreviewPlaceholders.test.tsx › "Phase 89B — the panel switching back to Existing data
restores the 89A pickers and render path" (0.1 s): `expected 'existing' to be 'sample'` (line 554).

## 3. Task 1 — Gate

### 3.1 md5 and line count (before)
Line count = number of LF bytes. All files are LF only (0 CR).

| File | md5 | lines | expected |
|---|---|---|---|
| PdfTemplateBuilderPreviewPanel.tsx | 2da8a3c3fe6e3bbc83af232c117dbd7a | 585 | match |
| phase89aBuilderPreview.test.tsx | 57308258649a5f78e5ae65482db997da | 510 | match |
| phase89bBuilderPreviewPlaceholders.test.tsx | 824508dd319aa296bffd826ff4131039 | 631 | match |
| phase80i1TemplateVerificationPage.test.tsx | 693043e4bdb2d7d7a6b9aa82a929f821 | 652 | match |
| phase80i2bPreparerSection.test.tsx | 27b9a8e5427057b24a0de461e0c9bb19 | 596 | match |
| phase80i3bReviewApprove.test.tsx | e7a2553caeef61f23e2a926f9776e493 | **660** (reported) | md5 match |
| phase80i3cCorrection.test.tsx | ea08eecd98f0542e1f4481a52ea79b5a | 722 | match |

`git diff HEAD --stat -- <7 files>`: empty.

### 3.2 Anchors

| Anchor | Found |
|---|---|
| :142 | `useState<FillWith>('existing')` ✔ |
| :147-154 | `chooseAutomatically`: runs once (`autoChoiceRef`), sets `'sample'` + message ✔ |
| :183-205 | jobs load: `setJobs` ready, `setJobId(items[0].id)`, `defaultRecordKeyRef = "<job id>\|<first item id>"` (:200) ✔ |
| :250-254 | item effect on `[isRecordScope, jobId]`: `setItemId(equipment[0]?.id ?? '')` ✔ |
| :257-293 | records effect — **ends at :291** (`}, [isRecordScope, job?.id, itemId]);`). :293 is `const userList = …` |
| :260-262 | `if (!job \|\| !itemId) { setRecords({ state: 'ready', items: [] }); return; }` (the `}` is :263) ✔ |
| :478-483 | `loading`/`idle` → "Loading records…"; `error`; empty → `EMPTY_TEXT.records` ✔ |
| ":461 `equipment.length === 0`" | **:466**. :461 is the comment `// Records: job → item → record.` |
| 89A :201-206 / 89B :459-464 | `clickPreview()`, `waitFor(...disabled).toBe(false)` at :202 / :460, no timeout ✔ |
| 89A :405-407 | render; `findByText('No records to preview with yet.')`; Fill with `'sample'` ✔ |
| 89B :536-538 / :552-554 | same pattern ✔ |
| 80I `from 'vitest'` lines | 80I1 :17, 80I2B :20, 80I3B :19, 80I3C :16 ✔ |

### 3.3 Vitest `vi.setConfig`
- Installed: `node_modules/vitest/package.json` version **3.2.7** (`@vitest/runner` 3.2.7).
- `dist/index.d.ts:491-497`: `setConfig: (config: RuntimeOptions) => void;` "Updates runtime config. You can only change
  values that are used when executing tests." `RuntimeOptions` = `Partial<Pick<SerializedConfig, … "testTimeout" | "hookTimeout" …>>`
  (`dist/chunks/config.d.BKdhh7Zx.d.ts:217`).
- `dist/chunks/vi.bdSIJ99Y.js:3986-3992`: `setConfig` saves a copy, then `Object.assign(workerState.config, config)`. `resetConfig` puts the copy back.
- `dist/chunks/base.DfmxU-tU.js:31`: `run(method, fileSpecs, ctx.config, …)`. `worker.js` sets `state.config = ctx.config`. `runners.js:128`
  `VitestTestRunner` keeps the same object as `this.config`. So the runner and `vi.setConfig` share one config object.
- `@vitest/runner/dist/chunk-hooks.js:606`: each `it()` reads `options.timeout ?? runner.config.testTimeout` **when it is
  collected**. A top-level `vi.setConfig` runs while the file is imported, before any `it()`.
- `dist/chunks/runBaseTests.9Ij9_de-.js:119-120`: after **each file**, `vi.resetConfig()`. So the change lasts for one file only.
- Tried in practice (scratchpad, 3 files, one fork): file A with `vi.setConfig({ testTimeout: 100 })` → its 300 ms test
  "Test timed out in 100ms". The next files B and C (no setConfig) → their 300 ms tests passed under the 30 s config value.

### 3.4 Cause 1 — at the gate: confirmed, but only in part (see section 7)
At the gate, the code read matched the prompt. In the commit that sets `jobId`, the item effect (declared first) calls
`setItemId(...)`. The records effect, in the same flush, still sees `itemId === ''` and sets `ready, []`. The next render
then shows "No records …" with Fill with `existing`, until the real request returns and `chooseAutomatically(true)`
changes it to `sample`. That part is true. **What the gate missed:** `records` is already `ready, []` before the jobs
load. The records effect runs once on mount with `job === null` and takes the "no job" branch. So the first commit after
the jobs load shows the empty text with `existing` before any effect runs. The full-suite failures, and a probe
(section 7), showed this.

## 4. Changes (full `git diff`)

```diff
diff --git a/src/components/PdfTemplateBuilderPreviewPanel.tsx b/src/components/PdfTemplateBuilderPreviewPanel.tsx
index 2a259f8..5dc83d3 100644
--- a/src/components/PdfTemplateBuilderPreviewPanel.tsx
+++ b/src/components/PdfTemplateBuilderPreviewPanel.tsx
@@ -257,6 +257,12 @@ export const PdfTemplateBuilderPreviewPanel: React.FC<PdfTemplateBuilderPreviewP
   useEffect(() => {
     if (!isRecordScope) return;
     setRecordId('');
+    // Phase 92: a new job's first item is set by the effect above one render later; until then
+    // show "Loading records…", not a passing "No records" (Fill with has not been chosen yet).
+    if (job && !itemId && equipment[0]?.id) {
+      setRecords({ state: 'loading' });
+      return;
+    }
     if (!job || !itemId) {
       setRecords({ state: 'ready', items: [] });
       return;
diff --git a/src/components/__tests__/phase89aBuilderPreview.test.tsx b/src/components/__tests__/phase89aBuilderPreview.test.tsx
index 3d65480..9d32996 100644
--- a/src/components/__tests__/phase89aBuilderPreview.test.tsx
+++ b/src/components/__tests__/phase89aBuilderPreview.test.tsx
@@ -199,7 +199,8 @@ const renderPaths = () => ({
 });
 
 async function clickPreview() {
-  await waitFor(() => expect(previewButton().disabled).toBe(false));
+  // Phase 92: the 1 s default ran out under full-suite load (Phase 91 run); wait up to 10 s.
+  await waitFor(() => expect(previewButton().disabled).toBe(false), { timeout: 10000 });
   await act(async () => {
     fireEvent.click(previewButton());
   });
diff --git a/src/components/__tests__/phase89bBuilderPreviewPlaceholders.test.tsx b/src/components/__tests__/phase89bBuilderPreviewPlaceholders.test.tsx
index 4984950..277f0c4 100644
--- a/src/components/__tests__/phase89bBuilderPreviewPlaceholders.test.tsx
+++ b/src/components/__tests__/phase89bBuilderPreviewPlaceholders.test.tsx
@@ -457,7 +457,8 @@ function spyRenderer() {
 }
 
 async function clickPreview() {
-  await waitFor(() => expect(previewButton().disabled).toBe(false));
+  // Phase 92: the 1 s default ran out under full-suite load (Phase 91 run); wait up to 10 s.
+  await waitFor(() => expect(previewButton().disabled).toBe(false), { timeout: 10000 });
   await act(async () => {
     fireEvent.click(previewButton());
   });
diff --git a/src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx b/src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx
index 933a2e7..e3c0798 100644
--- a/src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx
+++ b/src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx
@@ -15,6 +15,8 @@
 
 import React from 'react';
 import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
+// Phase 92: these page tests take 20-40 s under the full suite (Phase 91 run); the suite limit is 30 s.
+vi.setConfig({ testTimeout: 90_000 });
 import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
 import { MemoryRouter, Route, Routes } from 'react-router-dom';
 
diff --git a/src/pages/__tests__/phase80i2bPreparerSection.test.tsx b/src/pages/__tests__/phase80i2bPreparerSection.test.tsx
index 79b89d2..e638226 100644
--- a/src/pages/__tests__/phase80i2bPreparerSection.test.tsx
+++ b/src/pages/__tests__/phase80i2bPreparerSection.test.tsx
@@ -18,6 +18,8 @@
 
 import React from 'react';
 import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
+// Phase 92: these page tests take 20-40 s under the full suite (Phase 91 run); the suite limit is 30 s.
+vi.setConfig({ testTimeout: 90_000 });
 import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
 import { MemoryRouter, Route, Routes } from 'react-router-dom';
 
diff --git a/src/pages/__tests__/phase80i3bReviewApprove.test.tsx b/src/pages/__tests__/phase80i3bReviewApprove.test.tsx
index c05ecf9..1bb5a54 100644
--- a/src/pages/__tests__/phase80i3bReviewApprove.test.tsx
+++ b/src/pages/__tests__/phase80i3bReviewApprove.test.tsx
@@ -17,6 +17,8 @@
 
 import React from 'react';
 import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
+// Phase 92: these page tests take 20-40 s under the full suite (Phase 91 run); the suite limit is 30 s.
+vi.setConfig({ testTimeout: 90_000 });
 import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
 import { MemoryRouter, Route, Routes } from 'react-router-dom';
 
diff --git a/src/pages/__tests__/phase80i3cCorrection.test.tsx b/src/pages/__tests__/phase80i3cCorrection.test.tsx
index 887ba1c..35e9105 100644
--- a/src/pages/__tests__/phase80i3cCorrection.test.tsx
+++ b/src/pages/__tests__/phase80i3cCorrection.test.tsx
@@ -14,6 +14,8 @@
 
 import React from 'react';
 import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
+// Phase 92: these page tests take 20-40 s under the full suite (Phase 91 run); the suite limit is 30 s.
+vi.setConfig({ testTimeout: 90_000 });
 import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
 import { MemoryRouter, Route, Routes } from 'react-router-dom';
```

No assertion, test name, mock or test order changed. 89A :407 and 89B :538 / :554 were not edited (they are now
:408, :539, :555 because one comment line was added above them). `vi.setConfig` sits directly under the vitest import, as
specified. It is legal there: `vi` is imported on the line above, and imports are hoisted. tsc and build pass.

**One change from the Task 2 text (Claude's decision; check it):** the prompt says "the job has at least one equipment
item". The condition used is `equipment[0]?.id`. The item effect sets `itemId = equipment[0]?.id ?? ''`. For a job
whose first item has no `id`, `itemId` stays `''` for good. With the literal condition, the panel would then show
"Loading records…" forever, where it showed "No records to preview with yet." before. That would break the Target
("once loading is done the panel shows exactly what it showed before"). The jobs load at :199 treats `!firstItem?.id`
the same way.

### md5 + line count after

| File | md5 | lines |
|---|---|---|
| PdfTemplateBuilderPreviewPanel.tsx | 9cb0bf56db49b4ff9cf936be1fafde91 | 591 |
| phase89aBuilderPreview.test.tsx | 4cfc3143022a5f723032cbf5b5f7b65a | 511 |
| phase89bBuilderPreviewPlaceholders.test.tsx | 4067d3b59f074cae645cf65eaaca4dec | 632 |
| phase80i1TemplateVerificationPage.test.tsx | e27d89ee97083c05ec0e3f1e6be0343f | 654 |
| phase80i2bPreparerSection.test.tsx | 7d359dc3102a6f46221e67f2930ea410 | 598 |
| phase80i3bReviewApprove.test.tsx | a094b789f93367668b73c95e58df70c8 | 662 |
| phase80i3cCorrection.test.tsx | b7a2e355aeca415502d2c68a7a17f34d | 724 |

## 5. Task 4 — Proof

### 5.1 Each file alone, 10 runs (`npx vitest run <file> --reporter=dot`) — 60/60 passed, all exit 0

| File | run | tests | failed | exit | seconds |
|---|---|---|---|---|---|
| phase89aBuilderPreview.test.tsx | 1 | 20 | 0 | 0 | 18.5 |
| phase89aBuilderPreview.test.tsx | 2 | 20 | 0 | 0 | 17.6 |
| phase89aBuilderPreview.test.tsx | 3 | 20 | 0 | 0 | 17.7 |
| phase89aBuilderPreview.test.tsx | 4 | 20 | 0 | 0 | 15.6 |
| phase89aBuilderPreview.test.tsx | 5 | 20 | 0 | 0 | 12.1 |
| phase89aBuilderPreview.test.tsx | 6 | 20 | 0 | 0 | 17.3 |
| phase89aBuilderPreview.test.tsx | 7 | 20 | 0 | 0 | 11.2 |
| phase89aBuilderPreview.test.tsx | 8 | 20 | 0 | 0 | 11.0 |
| phase89aBuilderPreview.test.tsx | 9 | 20 | 0 | 0 | 10.8 |
| phase89aBuilderPreview.test.tsx | 10 | 20 | 0 | 0 | 12.7 |
| phase89bBuilderPreviewPlaceholders.test.tsx | 1 | 20 | 0 | 0 | 12.8 |
| phase89bBuilderPreviewPlaceholders.test.tsx | 2 | 20 | 0 | 0 | 10.8 |
| phase89bBuilderPreviewPlaceholders.test.tsx | 3 | 20 | 0 | 0 | 10.0 |
| phase89bBuilderPreviewPlaceholders.test.tsx | 4 | 20 | 0 | 0 | 12.6 |
| phase89bBuilderPreviewPlaceholders.test.tsx | 5 | 20 | 0 | 0 | 10.7 |
| phase89bBuilderPreviewPlaceholders.test.tsx | 6 | 20 | 0 | 0 | 10.1 |
| phase89bBuilderPreviewPlaceholders.test.tsx | 7 | 20 | 0 | 0 | 11.3 |
| phase89bBuilderPreviewPlaceholders.test.tsx | 8 | 20 | 0 | 0 | 14.5 |
| phase89bBuilderPreviewPlaceholders.test.tsx | 9 | 20 | 0 | 0 | 29.9 |
| phase89bBuilderPreviewPlaceholders.test.tsx | 10 | 20 | 0 | 0 | 23.2 |
| phase80i1TemplateVerificationPage.test.tsx | 1 | 20 | 0 | 0 | 28.6 |
| phase80i1TemplateVerificationPage.test.tsx | 2 | 20 | 0 | 0 | 25.0 |
| phase80i1TemplateVerificationPage.test.tsx | 3 | 20 | 0 | 0 | 29.1 |
| phase80i1TemplateVerificationPage.test.tsx | 4 | 20 | 0 | 0 | 31.7 |
| phase80i1TemplateVerificationPage.test.tsx | 5 | 20 | 0 | 0 | 46.1 |
| phase80i1TemplateVerificationPage.test.tsx | 6 | 20 | 0 | 0 | 43.9 |
| phase80i1TemplateVerificationPage.test.tsx | 7 | 20 | 0 | 0 | 45.2 |
| phase80i1TemplateVerificationPage.test.tsx | 8 | 20 | 0 | 0 | 35.6 |
| phase80i1TemplateVerificationPage.test.tsx | 9 | 20 | 0 | 0 | 22.1 |
| phase80i1TemplateVerificationPage.test.tsx | 10 | 20 | 0 | 0 | 20.1 |
| phase80i2bPreparerSection.test.tsx | 1 | 15 | 0 | 0 | 26.3 |
| phase80i2bPreparerSection.test.tsx | 2 | 15 | 0 | 0 | 31.5 |
| phase80i2bPreparerSection.test.tsx | 3 | 15 | 0 | 0 | 30.1 |
| phase80i2bPreparerSection.test.tsx | 4 | 15 | 0 | 0 | 31.8 |
| phase80i2bPreparerSection.test.tsx | 5 | 15 | 0 | 0 | 32.0 |
| phase80i2bPreparerSection.test.tsx | 6 | 15 | 0 | 0 | 54.1 |
| phase80i2bPreparerSection.test.tsx | 7 | 15 | 0 | 0 | 31.0 |
| phase80i2bPreparerSection.test.tsx | 8 | 15 | 0 | 0 | 60.1 |
| phase80i2bPreparerSection.test.tsx | 9 | 15 | 0 | 0 | 75.3 |
| phase80i2bPreparerSection.test.tsx | 10 | 15 | 0 | 0 | 39.7 |
| phase80i3bReviewApprove.test.tsx | 1 | 17 | 0 | 0 | 24.2 |
| phase80i3bReviewApprove.test.tsx | 2 | 17 | 0 | 0 | 39.1 |
| phase80i3bReviewApprove.test.tsx | 3 | 17 | 0 | 0 | 37.3 |
| phase80i3bReviewApprove.test.tsx | 4 | 17 | 0 | 0 | 42.9 |
| phase80i3bReviewApprove.test.tsx | 5 | 17 | 0 | 0 | 42.0 |
| phase80i3bReviewApprove.test.tsx | 6 | 17 | 0 | 0 | 48.4 |
| phase80i3bReviewApprove.test.tsx | 7 | 17 | 0 | 0 | 42.2 |
| phase80i3bReviewApprove.test.tsx | 8 | 17 | 0 | 0 | 43.0 |
| phase80i3bReviewApprove.test.tsx | 9 | 17 | 0 | 0 | 41.5 |
| phase80i3bReviewApprove.test.tsx | 10 | 17 | 0 | 0 | 40.1 |
| phase80i3cCorrection.test.tsx | 1 | 15 | 0 | 0 | 46.7 |
| phase80i3cCorrection.test.tsx | 2 | 15 | 0 | 0 | 48.5 |
| phase80i3cCorrection.test.tsx | 3 | 15 | 0 | 0 | 50.8 |
| phase80i3cCorrection.test.tsx | 4 | 15 | 0 | 0 | 46.4 |
| phase80i3cCorrection.test.tsx | 5 | 15 | 0 | 0 | 41.1 |
| phase80i3cCorrection.test.tsx | 6 | 15 | 0 | 0 | 40.1 |
| phase80i3cCorrection.test.tsx | 7 | 15 | 0 | 0 | 37.8 |
| phase80i3cCorrection.test.tsx | 8 | 15 | 0 | 0 | 42.0 |
| phase80i3cCorrection.test.tsx | 9 | 15 | 0 | 0 | 41.3 |
| phase80i3cCorrection.test.tsx | 10 | 15 | 0 | 0 | 41.7 |

(seconds = wall time of the whole `npx vitest run`, including start-up)

### 5.2 Full suite, 3 × `npm test`

| Run | Files | Tests | Failed | Exit | Seconds |
|---|---|---|---|---|---|
| 1 | 337 passed | 6199 passed | 0 | 0 | 510.1 |
| 2 | 1 failed / 336 passed | 6198 passed | **1** | 1 | 457.8 |
| 3 | 1 failed / 336 passed | 6198 passed | **1** | 1 | 453.4 |

Runs 2 and 3, same test:
phase89bBuilderPreviewPlaceholders.test.tsx › "Phase 89B — the panel automatic Sample for records: no jobs; default job
without items; first item with only voided records" (0.14 s / 0.26 s) — `AssertionError: expected 'existing' to be
'sample'` at `phase89bBuilderPreviewPlaceholders.test.tsx:539:30` (the 3rd part, 89B :538 before this phase).

That file alone, 3 runs: 20/20 passed, exit 0 each time (15.7 s, 15.2 s, 17.4 s). Like in Phase 91, it fails only under
full-suite load.

No 80I test and no `clickPreview` wait failed in any run. Slowest 80I test per full run (JSON report):
12.0 s (run 2, 80I3C "a: with approve …"), 11.3 s (run 1), 11.2 s (run 3). That is far from both 30 s and 90 s, so these
runs did **not** recreate the Phase 91 load (20-40 s per test). The 90 s limit is in place, but these runs do not show
whether it is enough under that load.

### 5.3 tsc / build
- `npx tsc --noEmit` → exit **0**
- `npm run build` → exit **0** (built in 28.01 s; only the usual >500 kB chunk warning)

## 6. git status

Before:
```
?? docs/PHASE_92_PROMPT_FLAKY_TESTS.md
?? docs/PHASE_92_STATUS.md
```
After (= before + the 7 files as M + this RESULT as ??):
```
 M src/components/PdfTemplateBuilderPreviewPanel.tsx
 M src/components/__tests__/phase89aBuilderPreview.test.tsx
 M src/components/__tests__/phase89bBuilderPreviewPlaceholders.test.tsx
 M src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx
 M src/pages/__tests__/phase80i2bPreparerSection.test.tsx
 M src/pages/__tests__/phase80i3bReviewApprove.test.tsx
 M src/pages/__tests__/phase80i3cCorrection.test.tsx
?? docs/PHASE_92_PROMPT_FLAKY_TESTS.md
?? docs/PHASE_92_RESULT.md
?? docs/PHASE_92_STATUS.md
```
Scratch files (test probes, logs, run copies of vitest-report.json) are only in the session scratchpad, not in the project.

## 7. What in the prompt was wrong

1. **Cause 1 is incomplete, and Task 2 as specified cannot remove the failing frame.** The prompt says the empty
   frame comes from the records effect setting `ready, []` *in* the jobId commit, so it shows in the *next* commit.
   But `records` is already `ready, []` before the jobs arrive. On mount (`job === null`), the records effect takes the
   "no job" branch (:260-262 then). Task 2 says to keep that branch. So the commit that sets `jobs` + `jobId`
   (itemId still `''`) already renders the Item picker with `records` `ready, []` → "No records to preview with yet."
   with Fill with `existing`. This happens before any effect, including the new Phase 92 branch, runs.
   **Probe** (scratchpad Vitest config; a Vite `load` hook adds one logging test to an in-memory copy of the 89B file;
   a MutationObserver records each DOM change; consecutive identical frames merged; no project file changed):

   | Panel version | Frames after render (empty-text · loading · Item picker · Fill with) | Empty + existing frame |
   |---|---|---|
   | Phase 92 (on disk) | `- - - existing` → `NO_RECORDS - ITEM existing` → `- LOADING ITEM existing` → `NO_RECORDS - - sample` | **yes** |
   | HEAD f158219 (Phase 92 block removed in memory) | same 4 frames | **yes** |
   | Phase 92 + no-job branch → `idle` (in memory, section 8) | `- - - existing` → `- LOADING ITEM existing` → `NO_RECORDS - - sample` | **no** |

   The final frame is the same in all three. The Task 2 change removes only the second of HEAD's two identical empty
   frames, so the window is shorter but still there. Full runs 2 and 3 failed there.
2. Anchor `:257-293` → the records effect ends at **:291**.
3. "rendered by :461 `equipment.length === 0`" → that test is on **:466**. :461 is a comment.
4. Task 2's "the job has at least one equipment item" would leave "Loading records…" forever for a job whose first item
   has no id (section 4). `equipment[0]?.id` was used instead.
5. Not wrong, for the record: the baseline had **1** failure (89B "switching back …"), not Phase 91's 7. 80I tests took
   ≤ 12 s in this session's full runs, not 20-40 s.

## 8. Proposed fix (NOT applied — needs a ruling)

In the records effect, the "no job" case is never shown: the records part of the picker needs `job`, and `canPreview`
needs `record`, which is `null` either way. Have it leave `records` at `{ state: 'idle' }` instead of `ready, []`.
`idle` renders as "Loading records…" (:478). Keep the Phase 92 branch, and keep `ready, []` for a job set with no
usable first item:

```ts
if (!job) { setRecords({ state: 'idle' }); return; }           // nothing is shown for records without a job
if (job && !itemId && equipment[0]?.id) { setRecords({ state: 'loading' }); return; }   // Phase 92 (as now)
if (!itemId) { setRecords({ state: 'ready', items: [] }); return; }
```

Both parts are needed. Without the Phase 92 branch, the effect in the jobId commit would set `ready, []` and the empty
frame would come back one commit later. The probe's in-memory variant (row 3 above) shows the frame gone, with the
same final frame. **Not tested:** the full suite, the 60 solo runs, tsc and build with this variant. That is the next
step if it is approved. It is still one effect in the same file, with no assertion change.

## 9. Not done
- Done-when #2 (planner's Chrome check) is for the planner. It was not done here, and no browser was opened.

## 10. Round 2 — §8 applied (owner: "Apply §8 and rerun"), 2026-12-07 about 17:00–18:20 +07

### 10.1 Final panel diff (vs HEAD; the 6 test-file diffs are as in section 4, unchanged)
```diff
@@ -257,7 +257,19 @@ export const PdfTemplateBuilderPreviewPanel: React.FC<PdfTemplateBuilderPreviewP
   useEffect(() => {
     if (!isRecordScope) return;
     setRecordId('');
-    if (!job || !itemId) {
+    // Phase 92: no job → the records are not shown; stay 'idle' so the first render after the
+    // jobs load says "Loading records…", not a passing "No records" (Fill with not chosen yet).
+    if (!job) {
+      setRecords({ state: 'idle' });
+      return;
+    }
+    // Phase 92: a new job's first item is set by the effect above one render later; until then
+    // show "Loading records…", not a passing "No records" (Fill with has not been chosen yet).
+    if (!itemId && equipment[0]?.id) {
+      setRecords({ state: 'loading' });
+      return;
+    }
+    if (!itemId) {
       setRecords({ state: 'ready', items: [] });
       return;
     }
```
`PdfTemplateBuilderPreviewPanel.tsx` after: md5 **b28e1885f1a3767519dc714d1bb00bf3**, **597** lines (LF only). The other
6 files' md5s are as in section 4. Untouched: chooseAutomatically, jobs / staff loading, defaultRecordKeyRef, the item
effect, canPreview, render paths, imports.

### 10.2 Probe on the final code
Frames: `- - - existing` → `- LOADING ITEM existing` → `NO_RECORDS - - sample`. **No empty + existing frame.** The
final frame is the same as at HEAD.

### 10.3 Each file alone, 10 runs — 60/60 passed, every exit 0

| File | runs | tests | failed (sum) | non-zero exits | seconds per run |
|---|---|---|---|---|---|
| phase89aBuilderPreview.test.tsx | 10 | 20 | 0 | 0 | 13.3, 12.2, 18.9, 25.3, 21.5, 13.9, 12.2, 11.8, 10.7, 10.8 |
| phase89bBuilderPreviewPlaceholders.test.tsx | 10 | 20 | 0 | 0 | 10.8, 12.6, 14.1, 11.0, 11.3, 10.6, 10.0, 10.6, 10.6, 10.9 |
| phase80i1TemplateVerificationPage.test.tsx | 10 | 20 | 0 | 0 | 20.7, 23.3, 22.3, 21.4, 21.8, 22.1, 22.0, 21.8, 21.9, 21.0 |
| phase80i2bPreparerSection.test.tsx | 10 | 15 | 0 | 0 | 29.1, 27.7, 29.6, 28.4, 29.8, 29.7, 30.0, 29.1, 28.8, 29.1 |
| phase80i3bReviewApprove.test.tsx | 10 | 17 | 0 | 0 | 22.0, 22.1, 22.5, 23.0, 22.9, 23.5, 22.8, 23.4, 23.4, 22.6 |
| phase80i3cCorrection.test.tsx | 10 | 15 | 0 | 0 | 24.9, 25.6, 25.4, 26.1, 25.3, 26.3, 25.9, 25.7, 25.8, 25.0 |

### 10.4 Full suite, 3 × `npm test`

| Run | Files | Tests | Failed | Exit | Seconds | Slowest 80I test | Slowest 89A/89B test |
|---|---|---|---|---|---|---|---|
| 1 | 337 passed | 6199 passed | 0 | 0 | 413.4 | 9.5 s (80I3C "a: with approve …") | 2.1 s |
| 2 | 337 passed | 6199 passed | 0 | 0 | 643.5 | 18.8 s (80I3C "a: with approve …") | 3.0 s |
| 3 | 337 passed | 6199 passed | 0 | 0 | 558.5 | 13.3 s (80I3C "a: with approve …") | 3.4 s |

### 10.5 tsc / build
- `npx tsc --noEmit` → exit **0** (run before and after the round-2 test runs)
- `npm run build` → exit **0** (built in 31.84 s)

### 10.6 git status --short after round 2
```
 M src/components/PdfTemplateBuilderPreviewPanel.tsx
 M src/components/__tests__/phase89aBuilderPreview.test.tsx
 M src/components/__tests__/phase89bBuilderPreviewPlaceholders.test.tsx
 M src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx
 M src/pages/__tests__/phase80i2bPreparerSection.test.tsx
 M src/pages/__tests__/phase80i3bReviewApprove.test.tsx
 M src/pages/__tests__/phase80i3cCorrection.test.tsx
?? docs/PHASE_92_PROMPT_FLAKY_TESTS.md
?? docs/PHASE_92_RESULT.md
?? docs/PHASE_92_STATUS.md
?? docs/PHASE_93_PROMPT_JOB_DASHBOARD.md
?? docs/PHASE_93_STATUS.md
```
The two PHASE_93 files appeared during this session. This session did not create them (planner files), and they were
not opened or changed.

### 10.7 Still open
- In these runs the slowest 80I test took 18.8 s. The 30 s limit was never reached, so the 90 s `vi.setConfig` limit has
  not been tested under the Phase 91 load (20-40 s).
- Done-when #2 (planner's Chrome check) is not done. Nothing is committed.
