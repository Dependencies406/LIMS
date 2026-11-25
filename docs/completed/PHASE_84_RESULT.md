# Phase 84 — RESULT: Job > Items tab readable on a phone

Date: 2026-11-16 · Model: Sonnet 5.5 · Nothing committed, pushed or deployed.

## 1. Pre-work
- Branch: `feature/trace-ui` at 4cf4cb4 (`git branch` marks it `*`).
- Worktrees (`git worktree list`):
  - `C:/Users/seela/Desktop/LIMS-New` — 4cf4cb4 [feature/trace-ui]
  - `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b` — 0a77e73 [claude/phase-75-email-code-login-5aad3b] (not touched)
- `git status --short` line count at baseline: **144**.
- `git diff --stat -- src/components/JobModal.tsx` at baseline: empty.
- Node processes (full paths):
  - PID 27032: `"C:\Program Files\nodejs\\node.exe" "C:\Program Files\nodejs\\node_modules\npm\bin\npm-cli.js" run dev -- --host`
  - PID 19476: `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js" --host`
  - Nothing runs from LIMS-New-Backup.
- Dev server: port 5173 LISTENING, PID 19476, the vite.js above is under `C:\Users\seela\Desktop\LIMS-New\node_modules` → serves the main folder. (Per the memory note, the command line cannot prove the served folder; I did not do the GET probe because the server is the owner's and the edit is in the main folder either way.)

## 2. Baseline
- `npx vitest run --testTimeout=30000`: **298 files / 5301 tests; 1 failed** — the known flaky `phase80dPlatformValidationField` "Task 2d" (1 failed, 5300 passed). Rerun of that file alone: **19 passed / 0 failed**. Counted as the expected baseline (5301 total, 0 real failures).
- `npx tsc --noEmit`: exit 0.

## 3. Task 1 — gate
- Line 3052: `<div className="flex flex-row items-start justify-between gap-3 mb-4 w-full min-w-0">` ✔ contains `flex flex-row items-start justify-between gap-3 mb-4 w-full min-w-0`.
- Line 3118: `className="flex min-w-0 flex-1 items-center gap-2 rounded-lg text-left hover:bg-gray-100/80 …"` ✔ contains `flex min-w-0 flex-1 items-center gap-2 rounded-lg text-left`.
- Built CSS `dist/assets/index-BepSAEIy.css` after `npm run build` with both edits made:

  | rule | byte offset |
  |---|---|
  | `.flex-1{` | 12381 |
  | `.basis-full{` | 12528 |
  | `.flex-wrap{` | 16048 |
  | `.sm\:basis-0{` | 67795 |

  `.sm\:basis-0{flex-basis:0px}` sits inside `@media(min-width:640px)` (opens at offset 67051).
- **PASS**: all four exist; `.basis-full` (12528) after `.flex-1` (12381); `.sm\:basis-0` (67795) after `.basis-full`.

## 4. `git diff -- src/components/JobModal.tsx` (2 changed lines)
```diff
@@ -3049,7 +3049,7 @@
-            <div className="flex flex-row items-start justify-between gap-3 mb-4 w-full min-w-0">
+            <div className="flex flex-wrap items-start justify-between gap-3 mb-4 w-full min-w-0">
@@ -3115,7 +3115,7 @@
-                      className="flex min-w-0 flex-1 items-center gap-2 rounded-lg text-left hover:bg-gray-100/80 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 -m-1 p-1"
+                      className="flex min-w-0 flex-1 basis-full sm:basis-0 items-center gap-2 rounded-lg text-left hover:bg-gray-100/80 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 -m-1 p-1"
```
`git diff --stat`: 1 file changed, 2 insertions(+), 2 deletions(-).

## 5. New test — `src/components/__tests__/phase84JobItemsMobile.test.tsx`
Tests (jsdom does no layout; they guard classes only — stated in the file header):
- a. the "Item Details" header row wraps (flex-wrap, not flex-row)
- b. the item title button is flex-1 basis-full sm:basis-0
- c. in Table view the header row still wraps

Mutation checks (file restored after each; diff back to 2 lines):
- Undo edit 2a (`flex-wrap` → `flex-row`): **a and c fail**, b passes (2 failed / 1 passed).
- Undo edit 2b (remove `basis-full sm:basis-0`): **b fails**, a and c pass (1 failed / 2 passed).

## 6. Final run
- `npx vitest run --testTimeout=30000`: **299 files / 5304 tests, 0 failed** (5301 + 3 new). Exit 0. The flaky Task 2d passed this time.
- `npx tsc --noEmit`: exit 0.
- `npm run build`: exit 0 (usual >500 kB chunk warning only).
- `git status --short` line count: 144 → **146** (+2): `src/components/JobModal.tsx` (M) and `src/components/__tests__/phase84JobItemsMobile.test.tsx` (new). With this RESULT file the count is 147. No other file changed.

## 7. Found wrong in the prompt
- **Task 3: "copy the mocks and the `savedJob` fixture … unchanged" does not work.** The 50H3 `savedJob` item has only `id`, `name`, `serialNumber`. The Items tab card view calls `filterMasterListByQuery(…, eq.manufacturer)` (`JobModal.tsx:3103`) and `SuggestInput` calls `.trim()` on string fields, so with that item the render throws `TypeError: Cannot read properties of undefined (reading 'trim')` (all 3 new tests failed on it). 50H3 never opens the Items tab, so it never hit this. Fix, inside the new test only: the item carries every `Equipment` text field as `''` (same shape as `eq()` in `ItemSearchPopup.test.tsx:264`). The mocks are copied unchanged; the file header and a comment at `savedJob` say so.
- The copied mocks lack `getDocs`, so `useJobPopupNames` logs "Could not load the pop-up list …: No "getDocs" export is defined" in the test output. It is caught by the hook and does not affect the result; left as is because mocks were to be copied unchanged.
- Task 1b's CSS check: my first scripted search for `.sm\:basis-0{` came back "not found" because of a shell-escaping mistake in my own script, not the CSS; re-run with the backslash built from a char code found it at 67795.
- Baseline "0 failed" in the prompt: the first full run had the known flaky Task 2d fail (1 failed, 5300 passed); handled as the prompt describes (rerun alone: 19/19 pass).
- All other quoted facts (lines 3052 / 3118, Tailwind order, no existing test on those classes) held.

## 8. Owner hand check (Android phone, ruling M14; not done by me)
App served by the PC dev server over Wi-Fi (ruling M9): start it with `npm.cmd run dev -- --host`, open the address printed for "Network" on the phone, sign in, open the same Job as in the screenshots, tab Items. Only look; do not press the save (✓) button.
- [ ] Cards view: "Item Details *" is one horizontal line; Cards / Table and + are on the line below it.
- [ ] Cards view: each item shows "Item 1" (2, …) fully, nothing on top of it; the Excel, record sheet, search, Register, duplicate (and remove, when there are 2+ items) buttons are below it and each can be tapped.
- [ ] Table view: "Item Details *" is one horizontal line; the table still scrolls sideways.
- [ ] On the PC at full width the Items tab looks as before (heading and buttons on one line; "Item 1" and its buttons on one line).
