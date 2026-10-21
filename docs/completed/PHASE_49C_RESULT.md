# Phase 49C result: Record button back on the Job item card, admin only

Date: 2026-10-08. Branch: `feature/trace-ui`. Nothing committed, pushed or deployed.

## Pre-work output

- Working directory: `C:\Users\seela\Desktop\LIMS-New`. Stop gate passed:
  `git merge-base --is-ancestor 53d04b2 HEAD` exit 0; `docs/completed/PHASE_49B_RESULT.md` exists.
- `git branch`: current branch `feature/trace-ui` (others: feature/analysis-module,
  feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master,
  recovery-before-20251128-113145, recovery/20251128-115142).
- `git worktree list`: one worktree, `C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]`.
- `git status --short`: 102 lines (tree not clean, as expected).
- Dev server: vite (PID 14940, via `npm run dev` PID 6028) running from
  `C:\Users\seela\Desktop\LIMS-New\node_modules\vite\bin\vite.js`, i.e. this folder. The
  other node processes are the PDF-viewer MCP server. I did not start or stop anything.

## Tests and tsc

| | Before | After |
|---|---|---|
| `npm test` | 2566 passed, 0 failed (138 files) | 2570 passed, 0 failed (139 files) |
| `npx tsc --noEmit` errors | 0 | 0 |

The +4 tests are the new file below.

## Files changed

- `src/components/JobModal.tsx:2886-2898`: replaced the leftover "feature paused" comment with
  the button removed in `2bd2494`: same position (between the Excel-copy and Duplicate
  buttons), same icon, title and target `navigate(\`/jobs/${currentJob.id}/items/${eq.id}/record\`)`.
  Shown only when `isAdmin && currentJob?.id && eq.id`. Card view only; table view untouched.
  One-line comment says admin-only while the recorder is in development (owner decision 2026-10-08).
- `src/App.tsx:105-113`: the route `jobs/:jobId/items/:itemId/record` is now wrapped in
  `AdminRoute`. `AdminRoute` itself is unchanged. A non-admin who types the URL is redirected
  to `/jobs`, like the other admin routes; a logged-out user goes to `/login`.
- `src/components/__tests__/JobModal.phase49c.test.tsx` (new): admin sees one Record button per
  saved item; non-admin sees none; the button navigates to
  `/jobs/job-1/items/eq-2/record` for its own item; a new job (`job={null}`) has no button.
  The item cards live behind the Items tab, so the tests click that tab first and check the
  cards are present, so a "no button" result cannot pass on an empty screen.

No existing test was modified. No dependencies added. Recorder files, RecordEntryPage,
RecordingGrid and VoidedRecordsPage were not touched. The freeze was not investigated.

## Not covered by a test

The route guard in `App.tsx`. `App` has no render test and the prompt says not to build a
harness. It is a copy of the pattern already used by the builder and Voided Records routes.
The owner's check 3 below covers it.

## Owner's checks (unchanged)

1. **As admin:** open the test job → Item 2 (Universal Testing Machine) card. The Record
   button (clipboard icon) appears next to the green Excel button. (The cards are on the
   **Items** tab.)
2. **Freeze test:** in Chrome press F12 → **Performance** → click ● Record → click the
   Record button on Item 2 → wait about 10 s → **Stop** → **Bottom-up**, sorted by Self time
   → screenshot. If it opens normally, say "ไม่ค้าง" and also try: type one number, pick a
   standard, set the reporting unit.
3. **As a non-admin user** (if you have one to test with): no Record button, and pasting the
   record URL does not open the page.
