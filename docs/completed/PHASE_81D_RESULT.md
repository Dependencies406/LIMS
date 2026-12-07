# Phase 81D — Result (make four flaky tests stable)

Run 2026-11-26 on the owner PC, by Claude Code (Sonnet 5.5), from `docs/PHASE_81D_PROMPT_FLAKY_TESTS.md` (Revision 2).
This is the second run. The first run stopped at the baseline with no edit made (80I3C test "c" failed 3 / 3 alone);
Revision 2 added edit 2d for it. Everything below is from the second run.

## Summary
- Both test files were edited exactly as the prompt says. Both MD5s after the edits match the prompt.
- Proof: each target file alone 10 / 10 exit 0 (20 / 20); one full suite run: 315 files / 5800 tests, 0 failed, exit 0.
- Repo `npx tsc --noEmit`: exit 0.
- **One thing differs from the prompt:** the type check on the scratch config exits 2, not 0, because of one error at
  `phase80i3cCorrection.test.tsx:199` in code this phase did not touch (section 5 and section 8).
- No app file changed. Nothing committed, stashed, reset, restored or deployed. No worktree or branch touched.

## 1. Pre-work
- `git branch --show-current`: `feature/trace-ui`
- `git rev-parse --short HEAD`: `f78d7d6`
- `git worktree list`:
  - `C:/Users/seela/Desktop/LIMS-New  f78d7d6 [feature/trace-ui]`
  - `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]` (not touched)
- `git status --short` before any edit: 96 lines. Neither target test file was in it.
- node.exe processes (a dev server was running; it adds load; not stopped):
  - PID 9304: `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`
  - PID 34512: `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"`
  - Nothing runs from `LIMS-New-Backup`.

## 2. Baseline (each file alone, before any edit)
| Run | Files | Tests | Failed | Exit | Duration | Note |
|---|---|---|---|---|---|---|
| 80I3C 1 | 1 | 15 | 1 | 1 | 22.30 s | test "c" failed at :505 |
| 80I3C 2 | 1 | 15 | 0 | 0 | 29.65 s | |
| 80I3C 3 | 1 | 15 | 1 | 1 | 24.48 s | test "c" failed at :505 |
| P77 1 | 1 | 10 | 0 | 0 | 7.86 s | |
| P77 2 | 1 | 10 | 0 | 0 | 8.87 s | |
| P77 3 | 1 | 10 | 0 | 0 | 8.35 s | |

Message of the two 80I3C failures (identical):
`80I3C a-c - Start a correction > c: the question cancelled: not called; a refusal: ...` at
`phase80i3cCorrection.test.tsx:505:26`:
`AssertionError: expected [ 'Correction draft created.', …(1) ] to not include 'Correction draft created.'`
Test "a" passed in all 3 runs. No other test failed. (In the first run of this prompt, "c" failed 3 / 3.)

## 3. Task 1 gate (all as expected)
- `phase80i3cCorrection.test.tsx`: MD5 18D304651D9950886755F455E923DD5A, 702 lines.
- `phase77WorkEntryPage.test.tsx`: MD5 888B2DE43E69801D73C956E2932A81EE, 373 lines.
- Phase77 lines 272-276 and 331-334 are exactly the four lines named in the prompt; 273 and 332 follow a
  `window.history.back()` line, and 276 and 334 follow one too (275 and 333).

## 4. Task 2 and Task 3 — edits
- `phase80i3cCorrection.test.tsx`: MD5 **FE77746FA633C1B734758A1A1793C877**, **721** lines, `git diff --stat`: 21 insertions, 2 deletions. Matches.
- `phase77WorkEntryPage.test.tsx`: MD5 **FAB0DCFE997563C82639C5495FC86338**, **376** lines, `git diff --stat`: 7 insertions, 4 deletions. Matches.
- `Select-String -Pattern 'AFTER_BACK'` on phase77:
  ```
  158: const AFTER_BACK = { timeout: 5000 };
  276:     await screen.findByText('Work note', undefined, AFTER_BACK);
  279:     await screen.findByRole('button', { name: 'Add work entry' }, AFTER_BACK);
  335:     await screen.findByText('Work note', undefined, AFTER_BACK);
  337:     await screen.findByRole('button', { name: 'Add work entry' }, AFTER_BACK);
  ```
- Full `git diff` of the two files:

```diff
diff --git a/src/pages/__tests__/phase77WorkEntryPage.test.tsx b/src/pages/__tests__/phase77WorkEntryPage.test.tsx
index b8cae87..41e7913 100644
--- a/src/pages/__tests__/phase77WorkEntryPage.test.tsx
+++ b/src/pages/__tests__/phase77WorkEntryPage.test.tsx
@@ -153,6 +153,9 @@ function startAt(path: string) {
 
 const description = () => document.querySelector('textarea') as HTMLTextAreaElement;
 const typeIn = (el: Element, value: string) => fireEvent.change(el, { target: { value } });
+// 81D: after a browser Back the whole App renders again; under the full suite's load that took longer than Testing
+// Library's 1 s default (79C, 80H, 80J3 runs). What is checked is unchanged; only the wait is longer.
+const AFTER_BACK = { timeout: 5000 };
 
 beforeEach(() => {
   mockGetCustomerByCode.mockResolvedValue({ id: 'C1', customerCode: 'C1', name: 'Acme Lab' });
@@ -270,10 +273,10 @@ describe('Phase 77 work note page', () => {
 
     // No stray guard entry: Back goes to the work note page, once more to the instrument page.
     await act(async () => window.history.back());
-    await screen.findByText('Work note');
+    await screen.findByText('Work note', undefined, AFTER_BACK);
     expect(screen.queryByRole('dialog')).toBeNull();
     await act(async () => window.history.back());
-    await screen.findByRole('button', { name: 'Add work entry' });
+    await screen.findByRole('button', { name: 'Add work entry' }, AFTER_BACK);
     expect(window.location.pathname).toBe(INSTRUMENT_PATH);
     // the message was shown once only
     expect(screen.queryByText('Work entry saved.')).toBeNull();
@@ -329,9 +332,9 @@ describe('Phase 77 work note page', () => {
     expect(screen.queryByRole('dialog')).toBeNull();
 
     await act(async () => window.history.back());
-    await screen.findByText('Work note');
+    await screen.findByText('Work note', undefined, AFTER_BACK);
     await act(async () => window.history.back());
-    await screen.findByRole('button', { name: 'Add work entry' });
+    await screen.findByRole('button', { name: 'Add work entry' }, AFTER_BACK);
     expect(screen.queryByRole('dialog')).toBeNull();
   });
 
diff --git a/src/pages/__tests__/phase80i3cCorrection.test.tsx b/src/pages/__tests__/phase80i3cCorrection.test.tsx
index d9ab0e6..239a1e4 100644
--- a/src/pages/__tests__/phase80i3cCorrection.test.tsx
+++ b/src/pages/__tests__/phase80i3cCorrection.test.tsx
@@ -319,8 +319,23 @@ function storedConfirmation(itemKey: string, n: number, over: Partial<CpConfirma
 
 const allConfirmed = (): CpConfirmation[] => inventory.items.map((item) => storedConfirmation(item.key, 1));
 
+/**
+ * 81D (V164): every toast message drawn so far in the current test, in order. A toast is removed after 3 s of real
+ * time (src/hooks/useToast.tsx), so a test that reads the screen only after a slow reload can miss a toast that was
+ * shown. Emptied in beforeEach; a toast id is recorded once, so a toast left over from an earlier test is not counted.
+ */
+const shownToasts: string[] = [];
+const seenToastIds = new Set<string>();
+
 function Toasts() {
   const { toasts } = useToast();
+  React.useEffect(() => {
+    for (const t of toasts) {
+      if (seenToastIds.has(t.id)) continue;
+      seenToastIds.add(t.id);
+      shownToasts.push(t.message);
+    }
+  }, [toasts]);
   return (
     <div>
       {toasts.map((t) => (
@@ -380,6 +395,7 @@ function expectOnlyReadButtons(): void {
 }
 
 beforeEach(() => {
+  shownToasts.length = 0;
   PERMS.held = new Set([APPROVE]);
   AUTH.currentUser.uid = UID;
   AUTH.currentUser.position = 'Laboratory manager';
@@ -455,7 +471,8 @@ describe('80I3C a-c - Start a correction', () => {
 
     finish();
     expect(await screen.findByText(`Verification ${CORRECTION_ID}`)).toBeTruthy();
-    expect(toasts()).toContain('Correction draft created.');
+    // 81D (V164): read from the record of shown toasts, not the screen; the toast may be gone by now on a slow PC.
+    await waitFor(() => expect(shownToasts.filter((m) => m === 'Correction draft created.')).toHaveLength(1));
     expect(SVC.listForTemplate).toHaveBeenCalledTimes(2);
     expect(SVC.createCorrection).toHaveBeenCalledTimes(1);
     // The new draft: its correction line, its reason in the box (approve held), no Start a correction.
@@ -502,7 +519,9 @@ describe('80I3C a-c - Start a correction', () => {
     await waitFor(() => expect(SVC.listForTemplate).toHaveBeenCalledTimes(2));
     await waitFor(() => expect(startButton().disabled).toBe(false));
     expect(reasonBox().value).toBe('typed reason');
-    expect(toasts()).not.toContain('Correction draft created.');
+    // 81D: read from the record of shown toasts. The screen can still hold test a's toast (it lasts 3 s of real time
+    // and the toast list is shared by the whole file), which made this check fail on a fast PC.
+    expect(shownToasts).not.toContain('Correction draft created.');
   });
 });
 
```

## 5. Task 4 — type check
- Scratch config (outside the repo): `C:\Users\seela\AppData\Local\Temp\claude\d957671e014b068b\de80aa68-72cd-4f73-8c07-17a11defec28\scratchpad\tsconfig.81d.json`
  - `extends` the repo `tsconfig.json`; `include` = the two test files + `src/types/linebreak.d.ts`; `exclude` = `[]`;
    `typeRoots` = repo `node_modules`, `types` = `["vite/client"]` (so the config sits outside the repo and still finds the vite types).
  - The first attempt (no `vite/client`, no `linebreak.d.ts`) gave many `import.meta` / `linebreak` errors that come from the
    scratch setup, not from the tests; those two additions removed them all.
- `--listFiles` shows both files:
  `C:/Users/seela/Desktop/LIMS-New/src/pages/__tests__/phase80i3cCorrection.test.tsx` and
  `C:/Users/seela/Desktop/LIMS-New/src/pages/__tests__/phase77WorkEntryPage.test.tsx` (plus `src/types/linebreak.d.ts`).
- **Scratch config exit code: 2.** One error remains:
  ```
  src/pages/__tests__/phase80i3cCorrection.test.tsx(199,3): error TS2322: Type '{ id: string; ... }' is not assignable to type 'TemplateVerification'.
    Types of property 'cpCode' are incompatible.
      Type 'string | null | undefined' is not assignable to type 'string | null'.
  ```
  It is in `draftRecord()` (:198-), which this phase did not change (the first changed line is 322; `git diff -U0` hunks start at
  322, 332, 398, 474, 522). It is a mismatch between the test's `Partial<TemplateVerification>` spread and the current
  `TemplateVerification` type. No error in any line this phase added. I did not fix it (constraint: no other change).
- **Repo config `npx tsc --noEmit`: exit 0.**

## 6. Task 5 — proof
Each file alone (`--reporter=dot`), after the edits. Exit codes are `$LASTEXITCODE` after each run.

| Run | Files | Tests | Failed | Exit | Duration |
|---|---|---|---|---|---|
| 80I3C 1 | 1 | 15 | 0 | 0 | 20.15 s |
| 80I3C 2 | 1 | 15 | 0 | 0 | 21.24 s |
| 80I3C 3 | 1 | 15 | 0 | 0 | 24.19 s |
| 80I3C 4 | 1 | 15 | 0 | 0 | 22.23 s |
| 80I3C 5 | 1 | 15 | 0 | 0 | 35.71 s |
| 80I3C 6 | 1 | 15 | 0 | 0 | 35.69 s |
| 80I3C 7 | 1 | 15 | 0 | 0 | 34.24 s |
| 80I3C 8 | 1 | 15 | 0 | 0 | 35.66 s |
| 80I3C 9 | 1 | 15 | 0 | 0 | 35.22 s |
| 80I3C 10 | 1 | 15 | 0 | 0 | 37.11 s |
| P77 1 | 1 | 10 | 0 | 0 | 12.31 s |
| P77 2 | 1 | 10 | 0 | 0 | 11.66 s |
| P77 3 | 1 | 10 | 0 | 0 | 12.86 s |
| P77 4 | 1 | 10 | 0 | 0 | 22.09 s |
| P77 5 | 1 | 10 | 0 | 0 | 13.90 s |
| P77 6 | 1 | 10 | 0 | 0 | 12.28 s |
| P77 7 | 1 | 10 | 0 | 0 | 12.64 s |
| P77 8 | 1 | 10 | 0 | 0 | 12.58 s |
| P77 9 | 1 | 10 | 0 | 0 | 13.07 s |
| P77 10 | 1 | 10 | 0 | 0 | 11.93 s |

20 / 20 exit 0. From 80I3C run 5 on, runs took about 35 s instead of about 21 s (something on the PC was using more
CPU; not identified), so runs 5-10 were slow-PC runs for V164; they passed.

Full suite (`npx vitest run --reporter=dot`, one run, started 15:34:17):
| Run | Files | Tests | Failed | Exit | Duration |
|---|---|---|---|---|---|
| full 1 | 315 | 5800 | 0 | 0 | 400.45 s |

No `onTaskUpdate` timeout and no failed test in the full run (the full output contains test console messages, e.g. a stack
trace from `certificateNumberGeneratorService.test.ts`; those are logged by tests that pass).

## 7. `git status --short` count at the end
98 before this file was written (96 + the two test files); 99 with this RESULT, as expected.

## 8. What the prompt got wrong, and choices it did not decide
- **Wrong / not met:** "Done when" expects tsc exit 0 on the scratch config; it is 2 because of the line-199 error in
  `draftRecord()` (section 5). The repo config is 0. The planner decides whether to fix line 199 (a separate edit, not in
  this phase's scope) or to accept that the scratch check has this one known error.
- The prompt does not say how to build the scratch config so that `vite/client` types and `src/types/linebreak.d.ts` are
  found from outside the repo; I added both (section 5).
- Baseline: test "c" failed 2 / 3 this time (3 / 3 in the first run); "a" passed 3 / 3 and the phase77 tests passed 3 / 3,
  so this baseline did not reproduce V164 or the phase77 failures; the proof shows no failures but cannot by itself show the
  slow-PC cases are fixed. The reasoning for each edit is in the prompt's Context and was not re-proven here.
- I applied the edits with the Edit tool (exact text, unique matches) rather than a script; the MD5s confirm the result.
- For the 20 proof runs I filtered the dot output with `Select-String` (Test Files / Tests / Duration / FAIL / Error) to keep
  the log short; exit codes still come from `$LASTEXITCODE`.
- Test "e" (:552 before) and every other test and assertion are unchanged.
