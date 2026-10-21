# Phase 49C: Record button back on the Job item card, admin only

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
A small restore of code that existed before, plus one route guard. No calculation changes.
STOP if restoring the button needs any file other than the two named, or if the freeze
(`docs/reference/BUG_REPORT_RECORD_LOAD_FREEZE.md`) needs fixing. That is a separate phase.

## Context for a fresh session
Previous phases: `docs/completed/PHASE_49A_RESULT.md` (Task 3a: ways into a record) and
`docs/completed/PHASE_49B_RESULT.md`. Verified by the planner on 2026-10-08:
- The item card's Record button was **deleted** in commit `2bd2494`.
  `git show 2bd2494 -- src/components/JobModal.tsx` shows the removed block: a button,
  shown when `currentJob?.id && eq.id`, that calls
  `navigate(\`/jobs/${currentJob.id}/items/${eq.id}/record\`)` with
  title "Open calibration recording sheet for this item" and a clipboard-list SVG icon. It
  sat between the Excel-copy button and the Duplicate button. A leftover comment marks the
  spot (`src/components/JobModal.tsx:2886-2887`).
- `JobModal` already has `isAdmin` (`:176`, from `useAuth`) and `navigate` (`:177`).
- The record route `jobs/:jobId/items/:itemId/record` (`src/App.tsx:105`) is open to any
  logged-in user. `AdminRoute` exists (`src/App.tsx:55`) and already guards the builder and
  Voided Records (`:141-172`).

**Owner decision (2026-10-08):** while the recording sheet is being developed, only an admin
may open it. This phase applies that decision to the button and to the route. The Voided
Records page is already admin-only, so its link is left as it is.

**Owner's plan:** after this phase, he presses the button on the dev server to test the
freeze. Nothing is deployed until that test passes.

## Prompt
```
Read first:
  - CLAUDE.md
  - docs/PHASE_49C_PROMPT_RECORD_BUTTON_ADMIN.md — this file
  - src/components/JobModal.tsx (:170-180, :2840-2900)
  - src/App.tsx (:50-70, :100-110, :160-175)
  - `git show 2bd2494 -- src/components/JobModal.tsx`: the removed button, to restore as it was

## STOP GATE: FIRST, BEFORE ANYTHING ELSE
Run ONLY in Claude Code on the owner's PC, in C:\Users\seela\Desktop\LIMS-New. STOP,
change nothing, and reply "Wrong copy: run this in Claude Code on the PC folder
C:\Users\seela\Desktop\LIMS-New" if:
  - the working directory differs;
  - `git merge-base --is-ancestor 53d04b2 HEAD` fails;
  - docs/completed/PHASE_49B_RESULT.md is missing.
NEVER suggest or run commit, push, pull, clone, stash, branch checkout/switch, `git rm`,
a move to a cloud session, or any deploy. Do not touch Firestore. Work only in this folder.

## MANDATORY PRE-WORK
    git branch
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Expected branch: feature/trace-ui. The tree is NOT clean, and that is expected. Record the
baselines: `npm test` (expected 2566 tests, 0 failing) and the error count of
`npx tsc --noEmit` (expected 0).

## Task 1: Restore the button (admin only)
In JobModal.tsx, replace the leftover comment at :2886-2887 with the button removed in
2bd2494: same position, icon, title and navigate target. Show it only when
`isAdmin && currentJob?.id && eq.id`. Card view only, as before; do not add it to the table
view. Write a one-line comment saying it is admin-only while the recorder is in development
(owner decision 2026-10-08).

## Task 2: Guard the route
In App.tsx, wrap RecordEntryPage (:105) in AdminRoute, the same way as the routes at
:141-172. A non-admin who types the URL then gets whatever AdminRoute already does for the
other admin routes. Do not change AdminRoute itself.

## Task 3: Tests
If an existing test renders JobModal's item cards or App's routes, add a NEW test file next
to it covering: admin sees the button, non-admin does not, and the button links to
/jobs/<jobId>/items/<itemId>/record. If no such test exists, do not build a harness. Say so
in the report; the owner's browser checks cover it.

## Task 4: Report
Write docs/PHASE_49C_RESULT.md with:
  - the pre-work output;
  - tests and tsc errors before and after;
  - every file changed, with file:line;
  - the owner's checks below, unchanged.

## Constraints
  - Touch ONLY src/components/JobModal.tsx, src/App.tsx, an optional new test file, and
    docs/PHASE_49C_RESULT.md.
  - Do NOT touch RecordEntryPage.tsx, RecordingGrid.tsx, VoidedRecordsPage.tsx, or anything
    in the recorder. Do NOT try to fix or investigate the freeze.
  - Do NOT modify existing tests. Do NOT add dependencies. Do not start or stop the dev server.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
```

## Done when
`docs/PHASE_49C_RESULT.md` shows the tests and tsc errors unchanged (or higher only by the
new tests). Then the owner checks on the dev server:
1. **As admin:** open the test job → Item 2 (Universal Testing Machine) card. The Record
   button (clipboard icon) appears next to the green Excel button.
2. **Freeze test:** in Chrome press F12 → **Performance** → click ● Record → click the
   Record button on Item 2 → wait about 10 s → **Stop** → **Bottom-up**, sorted by Self time
   → screenshot. If it opens normally, say "ไม่ค้าง" and also try: type one number, pick a
   standard, set the reporting unit.
3. **As a non-admin user** (if you have one to test with): no Record button, and pasting the
   record URL does not open the page.
