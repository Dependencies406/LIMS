# Phase 49L correction — waiting lines in the View calculation tree are grey; remove a stray test

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
Two small, fully specified changes: one class name in a component, and deleting one stray file the
owner approved. **Stop** if anything else would need to change.

## Context for a fresh session
- `docs/PHASE_49L_RESULT.md`, "What in the prompt proved wrong" item 1:
  `src/modules/recorder/components/CalculationTraceModal.tsx:125` prints every error line in the
  tree as `text-red-700`, waiting lines included. Owner decision L2 (2026-10-12) is that waiting
  is grey like the grid. **Owner ruling (2026-10-12):** awaiting-input lines are grey, and only
  invalid-computation lines stay red.
- `src/__tmp_unit/unit.test.tsx` (2,846 bytes, dated 2026-10-12 09:57, untracked). This is a
  scratch test left behind by an earlier session. It is not part of the app, and it runs in every
  `npx vitest run`. **Owner ruling (2026-10-12): delete it.** This counts as the owner's sign-off
  under CLAUDE.md RULE 2/6 for this ONE file.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1, 2 and 6
  - docs/PHASE_49L_CORRECTION_GREY_TREE_AND_TMP_TEST.md — this file
  - src/modules/recorder/components/CalculationTraceModal.tsx
Work only in C:\Users\seela\Desktop\LIMS-New on this PC. Never use GitHub or any cloud copy.
Do not commit, and do not ask the owner to commit.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup. Expected branch: feature/trace-ui.
Record counts with `npx vitest run` and `npx tsc --noEmit`.

## Task 1 — Grey waiting lines
In CalculationTraceModal.tsx, the span that prints `[awaiting input | invalid] <message>` takes
its colour from `node.error.kind`: awaiting-input → `text-gray-500`, invalid-computation →
`text-red-700`. Change nothing else.
New test src/modules/recorder/components/__tests__/phase49lCorrectionGreyTree.test.tsx: with the
Force template and the Job item Unit blank, the M_CLSN trace's tree lines for waiting nodes carry
`text-gray-500` and none carries `text-red-700`. With a genuine error (M_F1 = M_S1 / 0, as in 49L
case iv), the failed lines carry `text-red-700`.

## Task 2 — Delete the stray test
Before deleting: print `git status --short src/__tmp_unit` and the file's size and first 5 lines,
and confirm it is untracked, 2,846 bytes, and starts with `/** @vitest-environment jsdom */`. If
any of that differs, STOP. Then delete `src/__tmp_unit/unit.test.tsx` and the folder (if it is
empty). Delete nothing else.

## Task 3 — Report
Write docs/PHASE_49L_CORRECTION_RESULT.md: pre-work, test and tsc counts before and after (the
total drops by the stray file's tests and rises by the new ones; reconcile both), the diff of
CalculationTraceModal.tsx, the Task 2 evidence, and owner check steps (View calculation on a
waiting cell: the whole explanation is grey; on a genuine error: red).

## Constraints
  - Touch only CalculationTraceModal.tsx, the new test, the stray file (delete), and the RESULT.
  - Do NOT modify existing tests. Do NOT add dependencies. No Firestore, no dev server start/stop, no commit.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
```

## Done when
- The RESULT shows the class change, the new test green, all tests green (counts reconciled), tsc
  0 errors, and the stray file gone.
- View calculation on a waiting cell is grey from top to bottom. A genuine error is still red.
