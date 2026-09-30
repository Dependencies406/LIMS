# Phase 45A correction — Record Receipt only on the open, newest event

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
One condition and one small pure function, fully specified. Effort stays High
because the failure mode is silent: a wrong click moves an instrument's due date
backwards.

## Context for a fresh session
Read `docs/PHASE_45A_RESULT.md` (Phase 45A, done, uncommitted, 94 files / 2012 tests).

The defect is mine: the 45A prompt said to show "Record Receipt" on any event with
no `receivedDate`. Verified in the working tree:
- `EquipmentDetailPage.tsx:1430`: `isAdmin && !ev.receivedDate && receiptFor?.id !== ev.id`.
- Before 45A, the Calibration form allowed saving an event with only a Calibration
  Date and no Received Date, and such events drove the due date. So historical,
  already-completed events can have no `receivedDate`.
- Saving a receipt runs `statusAfterCalibrationEvent` (`src/services/equipmentStatus.ts`)
  on that event. On an OLD event, Pass rewrites lastCalibrationDate /
  nextCalibrationDate from old dates, which moves the due date backwards. Fail halts
  the instrument over a years-old event.
- Events arrive newest first: `getCalibrationEvents` orders by `createdAt desc`
  (`equipmentControlService.ts`, near :439). The list renders at `:1385`.

Rule: an event is open for receipt only when it is the NEWEST event (index 0) AND it
has no receivedDate, no calibrationDate and no result.

## Prompt
```
Read first:
  - CLAUDE.md
  - docs/PHASE_45A_CORRECTION_RECEIPT_BUTTON.md — this file
  - src/services/equipmentStatus.ts
  - src/pages/equipment/EquipmentDetailPage.tsx — ONLY CalibrationTab's events list (near :1385-1440)

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Expected branch: feature/trace-ui, HEAD 2bd2494, with the
uncommitted Phase 45A changes listed in docs/PHASE_45A_RESULT.md.

## Task 1 — Baseline
`npm test` and `npx tsc --noEmit`. Expected 94 files / 2012 tests, clean. Else STOP.

## Task 2 — The rule, with proof
  a. In src/services/equipmentStatus.ts add:
       canRecordReceipt(event, index): boolean
         true only when index === 0 && !event.receivedDate && !event.calibrationDate
         && !event.result
  b. In src/services/__tests__/equipmentStatus.test.ts ADD tests (do not change the
     existing 26): newest sent-only -> true; newest with calibrationDate only -> false;
     newest with result only -> false; newest with receivedDate -> false;
     sent-only at index 1 -> false.

## Task 3 — Use it
EquipmentDetailPage.tsx :1430: replace `!ev.receivedDate` with
`canRecordReceipt(ev, idx)`. Keep `isAdmin` and `receiptFor?.id !== ev.id`.
Import it. Nothing else in the file.

## Task 4 — Report
Append a "Correction — Record Receipt" section to docs/PHASE_45A_RESULT.md: pre-work,
test counts before/after, `git diff` of the two touched source files, and anything
in this prompt that proved wrong.

## Constraints
  - Touch ONLY: src/services/equipmentStatus.ts, src/services/__tests__/equipmentStatus.test.ts,
    src/pages/equipment/EquipmentDetailPage.tsx (the one condition + import),
    docs/PHASE_45A_RESULT.md.
  - Do NOT modify existing tests (adding new cases to the 45A test file is allowed).
  - Do NOT commit, push or deploy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
Tests are 94 files / 2017 or more, tsc clean, and only the three source files above
changed. On any instrument's Calibration tab, **Record Receipt** appears only on the
newest event, and only when that event was saved with just a Sent Date.
