# Phase 56 — Open the Record button and Record page to every signed-in user

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
Three small, fully specified edits in files that already have callers and tests. Nothing here is a
design question. The one risk is silent: removing a guard in the wrong place, or letting a test pass
without proving anything. STOP (do not work around it) if any anchor below does not match the file,
or if any test other than the four named in Task 3 fails or needs a change.

## Context for a fresh session
- Phase 49C (owner decision 2026-10-08) made the Record button and the Record page **admin only while
  the recorder was in development**. Owner decision 2026-10-22: that period is over. Every signed-in
  user sees the button and can open the page.
- What each user may DO on the page is already governed by role permissions, not by `isAdmin`, and
  stays as it is:
  - `src/pages/RecordEntryPage.tsx:184-187`: `records.commit`, `records.review`, `records.approve`,
    `records.revise` read through `usePermission(...)`
  - `RecordEntryPage.tsx:886-887`: the review and approve gate reasons
  - `RecordEntryPage.tsx:1664`: Void stays `isAdmin` only. **Do not touch it.**
  - `firestore.rules:329` onward: `records` writes are gated by `callerHasPermission(...)`.
    **No rules change.**
- Owner decisions 2026-10-22:
  - D1: Every signed-in user sees the Record button, including staff who are not technicians.
    No permission check is added for showing it.
  - D2: Review and Approve stay with Admin (the role defaults in `src/services/roleService.ts:133-136`).
    No change to roles or permissions.
  - D3: Pre-approved test change, limited to `JobModal.phase49c.test.tsx` as written in Task 3.
- The two admin gates (read by the planner 2026-10-22 on branch `feature/trace-ui`, HEAD `1d40ce8`
  plus the uncommitted Phase 55 work):
  - G1, `src/App.tsx:105-112` (7,462 bytes): the route `jobs/:jobId/items/:itemId/record` wraps
    `<RecordEntryPage />` in `<AdminRoute>`, with the comment
    `{/* Recording sheet (Admin Only while the recorder is in development) */}`.
    The parent route is already inside `<ProtectedRoute>`, so sign-in is still required once
    `AdminRoute` is removed. **Claude Code must confirm this nesting in Task 1.**
  - G2, `src/components/JobModal.tsx:2979-2980` (209,626 bytes): the comment
    `{/* Admin-only while the recorder is in development (owner decision 2026-10-08). */}` and the
    condition `{isAdmin && currentJob?.id && eq.id ? (`.
- `AdminRoute` is still used by other routes in `App.tsx` (lines 149, 159, 167, 177). Keep the component.
- `isAdmin` is still used elsewhere in `JobModal.tsx` (for example the status dropdown at :1877).
  Keep the destructuring at :183.
- The test that pins G2 is `src/components/__tests__/JobModal.phase49c.test.tsx` (198 lines). Its
  test `'non-admin sees no Record button'` (:175-180) fails after G2 is removed. No other test file
  references `AdminRoute`. Seven page tests render `RecordEntryPage` directly, so they are not
  affected by G1.
- Baseline from Phase 55 (`docs/completed/PHASE_55_STATUS.md`): 229 files / 3961 tests, tsc 0.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_56_PROMPT_RECORD_OPEN_TO_STANDARD_USER.md — this file
  - src/App.tsx — lines 40-115 only (ProtectedRoute, AdminRoute, the record route)
  - src/components/JobModal.tsx — lines 2975-2995 only
  - src/components/__tests__/JobModal.phase49c.test.tsx — whole file (198 lines)
Do not survey anything else. This file gives you the map.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui. Work ONLY in
C:\Users\seela\Desktop\LIMS-New. Never commit, push, pull, stash, checkout or clone,
and never move work to GitHub or a cloud session. Uncommitted changes in the tree
(Phase 55) are expected. Leave them alone.

## Task 1 — Gate (read only; nothing else starts until this passes)
1. Run `npm test` and `npx tsc --noEmit`. Record the file and test counts and the tsc error count.
   Expected: 229 files / 3961 tests, all passing, tsc 0. If they differ, report the difference and
   STOP.
2. Find G1 and G2 by their CONTENT (quoted in "Context"). Report the line numbers you actually see.
3. Confirm that the record route is a child of the route whose element is wrapped in
   `<ProtectedRoute>`, so a signed-out user is still sent to /login without `AdminRoute`. Quote the
   lines. If it is NOT inside ProtectedRoute, STOP.
4. Confirm `AdminRoute` has other users in App.tsx and `isAdmin` has other users in JobModal.tsx.
   List the lines.

## Task 2 — Remove the two admin gates
- G1 (App.tsx): the record route renders `<RecordEntryPage />` directly (no `<AdminRoute>`).
  Replace the comment with `{/* Recording sheet — every signed-in user (Phase 56, owner decision
  2026-10-22); actions inside are gated by role permissions */}`.
- G2 (JobModal.tsx): the condition becomes `{currentJob?.id && eq.id ? (`. Replace the comment with
  `{/* Every signed-in user (Phase 56, owner decision 2026-10-22). */}`.
- Change nothing else in either file. Make targeted edits only; do not reformat.

## Task 3 — Update the pinned test (pre-approved by the owner, D3)
In `src/components/__tests__/JobModal.phase49c.test.tsx` ONLY:
- Header comment (:3-7): say that Phase 49C added the button, that Phase 56 opened it to every
  signed-in user, and that the App route guard has no render test, so the owner's browser check
  covers it.
- `describe` title (:167): replace `admin only` with `every signed-in user since Phase 56`.
- Test `'non-admin sees no Record button'` (:175-180): rename it to
  `'non-admin sees one Record button per saved item'` and assert
  `expect(screen.getAllByTitle(RECORD_TITLE)).toHaveLength(2);` with `setRole(false)`.
- Do NOT change the other three tests, the mocks, or `setRole`. The test count stays the same.
Report every changed line, old and new.

## Task 4 — Verify
Run `npm test` and `npx tsc --noEmit`. Expected: 229 files / 3961 tests, all passing, tsc 0.
Run `git status --short` and `git diff --stat -- src` and confirm that only the three files above
changed in src/, besides the Phase 55 files already present before you started.

## Task 5 — Report
Write docs/PHASE_56_RESULT.md containing:
- the pre-work output (full paths)
- the Task 1 findings with line numbers
- the diff of all three files (`git diff -- <file>` for each; JobModal.tsx limited to the G2 hunk.
  Its Phase 55 hunks were present before this phase, so say which hunk is yours)
- test counts and tsc results before and after
- any fact in this prompt that turned out to be wrong
- the owner's browser check, copied from "Done when" below

## Constraints
  - Touch ONLY src/App.tsx, src/components/JobModal.tsx,
    src/components/__tests__/JobModal.phase49c.test.tsx and docs/PHASE_56_RESULT.md.
    Anything else: stop and ask.
  - Do NOT modify any other existing test. If you think you must, stop and explain.
  - Do NOT touch firestore.rules, roleService.ts, RecordEntryPage.tsx (Void stays admin only),
    or any permission list.
  - Do NOT delete AdminRoute and do not remove `isAdmin` from JobModal's useAuth destructuring.
  - Do NOT add dependencies. Do NOT commit.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. RESULT shows 229 files / 3961 tests passing, tsc 0, and only the three named src files changed by
   this phase.
2. Owner browser check, after `npm run build` + hosting deploy (no rules deploy needed):
   a. **Before you test:** Settings → Users & Roles → Roles → Standard role → Calibration Records:
      check that **Commit** is ticked. The database refuses a Commit from a role without it, even
      if the button shows.
   b. Sign in as a Standard user and open a saved Job. Each saved item card shows the Record button.
   c. Click it. The Record page opens (it does not go back to Jobs).
   d. On an item whose equipment type has a published template, type values and Commit. The Commit
      succeeds.
   e. On that committed record, the Standard user cannot Review or Approve, and sees no Void button.
   f. Sign in as Admin. Everything works as before.
