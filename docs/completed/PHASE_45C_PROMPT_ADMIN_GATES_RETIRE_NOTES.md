# Phase 45C — Usage-log edit/delete and Retire are admin-only; retirement keeps old notes

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
Three small, fully specified screen changes in two files. There is one pure function to
prove. No service, rules or data changes.

## Context for a fresh session
The Equipment Control review of 2026-09-30 found three defects. The owner approved
fixing them as planned.
Previous phases: `docs/completed/PHASE_45A_RESULT.md`, `docs/completed/PHASE_45B_RESULT.md`.

Verified facts (read 2026-09-30; locate each block by its CONTENT and report the line
numbers you find):
1. `src/pages/equipment/UsageLogHistoryPage.tsx` does not import `useAuth` at all
   (imports :1-6). Its Actions cell (:290 onward) shows **Edit** (:293) and **Delete**
   (:300) to every signed-in user. The same buttons on `EquipmentDetailPage.tsx`
   UsageLogsTab are wrapped in `isAdmin && (…)` (near :1021). The two screens disagree.
2. `src/pages/equipment/RetirementPage.tsx` takes `isAdmin` from `useAuth()` (:11) but
   only uses it for an info note (:179). Any signed-in user who opens
   `/equipment/<id>/retire` directly can retire the equipment. The only admin gate is on
   the link (`EquipmentDetailPage.tsx`, near :2816 before 45A's line shifts).
   The comment at :30 ("admin direct or pending retirement") describes a
   pending-retirement path that does not exist.
3. `RetirementPage.tsx:32` writes
   `notes: \`[RETIRED ${new Date().toLocaleDateString('en-GB')}] ${reason}\``, which
   REPLACES the equipment's existing notes.
4. The "Equipment Already Retired" view (:59 onward) displays `equipment.notes`.
   Appended notes will show there with the history kept.

## Prompt
```
Read first:
  - CLAUDE.md
  - docs/PHASE_45C_PROMPT_ADMIN_GATES_RETIRE_NOTES.md — this file
  - src/pages/equipment/RetirementPage.tsx — whole file
  - src/pages/equipment/UsageLogHistoryPage.tsx — imports, the component's first lines,
    and the Actions cell

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    git log --oneline -3
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Expected branch: feature/trace-ui. The owner commits himself, so
uncommitted work is expected: the Phase 45B changes, docs/completed/ files and this
prompt. Do not stop over these. Do not commit, stash, restore or clean anything.

## Task 1 — Baseline
`npm test` and `npx tsc --noEmit`. Expected 95 files / 2025 tests, tsc clean. Else STOP.

## Task 2 — Retirement keeps the old notes (with proof)
  a. In RetirementPage.tsx export a pure function:
       buildRetirementNotes(existingNotes: string | undefined, reason: string, date: Date): string
     line = `[RETIRED ${date.toLocaleDateString('en-GB')}] ${reason.trim()}`
     existing notes empty/whitespace -> line; otherwise `${existing.trimEnd()}\n${line}`.
  b. Use it at :32 with equipment.notes and new Date(). Keep the rest of handleSubmit
     as it is. Fix the :30 comment to say what the code does (sets status to retired).
  c. NEW src/pages/equipment/__tests__/retirementNotes.test.ts: empty/undefined notes ->
     the line only; existing notes kept and line appended on a new line; the reason is
     trimmed; the date is dd/mm/yyyy. Use a fixed date.

## Task 3 — Retire is admin-only
In RetirementPage.tsx, after the loading / not-found / already-retired returns, if
!isAdmin return a page in the same layout as the "Equipment Already Retired" view:
heading "Only a manager can retire equipment", the equipment id and name, and a
"← Back" button to /equipment/<id>. No form, so nothing can be submitted. Also make
handleSubmit return early when !isAdmin.

## Task 4 — Usage-log Edit/Delete admin-only
In UsageLogHistoryPage.tsx: import useAuth the way RetirementPage.tsx does, take
isAdmin, and render the Edit and Delete buttons only when isAdmin, the same way
EquipmentDetailPage's UsageLogsTab does. Keep the Actions column and the cell (empty
for non-admins) so the table layout does not shift. Make handleLogEdit and
handleLogDelete return early when !isAdmin.

## Task 5 — Report
Write docs/PHASE_45C_RESULT.md: pre-work output, test counts before/after, tsc result,
`git diff` of the two page files, the new test list, the line numbers you actually
found for each fact above, and anything in this prompt that proved wrong.

## Constraints
  - Touch ONLY: src/pages/equipment/RetirementPage.tsx,
    src/pages/equipment/UsageLogHistoryPage.tsx,
    src/pages/equipment/__tests__/retirementNotes.test.ts (new), docs/PHASE_45C_RESULT.md.
  - Do NOT touch services, hooks, firestore.rules, EquipmentDetailPage.tsx or
    UsageLogEditModal.tsx.
  - Do NOT add a "pending retirement" workflow or any new permission.
  - Do NOT modify existing tests. Do NOT add dependencies.
  - Do NOT commit, push or deploy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_45C_RESULT.md` shows tests up from 95/2025 with none modified, tsc clean,
   and only the listed files changed.
2. Signed in as a non-admin: Usage Log History shows no Edit/Delete buttons, and opening
   `/equipment/<id>/retire` directly shows "Only a manager can retire equipment" with no
   form.
3. Signed in as admin: retiring an instrument that already has notes keeps them, with
   the `[RETIRED dd/mm/yyyy] reason` line added underneath. Only check this on an
   instrument you really mean to retire. Retirement is not undone from the screen.
