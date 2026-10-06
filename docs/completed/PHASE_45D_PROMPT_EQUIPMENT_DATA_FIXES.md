# Phase 45D — Equipment data that goes missing or leaks between records

## Model and effort
**Claude Opus 5.5 · Effort: High**
Task 2 deletes data, so it gets the stronger model. It must only ever act on a
**pending** registration. STOP if you find any caller of `rejectRegistration` other than
the dashboard's Reject button.

## Context for a fresh session
These defects came out of the Equipment Control review of 2026-09-30. The owner approved
the fixes and chose to REMOVE the Wizard's External Provider name box rather than save it.
Previous: `docs/completed/PHASE_45C_RESULT.md`.

Verified facts (read 2026-09-30; locate each block by its CONTENT, report actual lines):
1. **Reject leaves orphans.** `equipmentControlService.ts:307-309` `rejectRegistration`
   only runs `deleteDoc(doc(db,'equipmentControl',id))`. The Wizard uploads files first
   (`RegistrationWizardPage.tsx`, uploads near :741, via `uploadDocument` → Storage file +
   `equipmentControl/{id}/documents/*`). Firestore does not cascade, so documents and
   Storage files stay behind. A later registration that reuses the same ID then shows the
   old files. Subcollections under an equipment doc, per `firestore.rules` (near :478-500):
   usageLogs, calibrationEvents, documents, conversionEquations, constants.
   `deleteDocument` (same file) already shows the Storage-delete pattern (try/catch,
   warn only). Its only caller is the dashboard's Reject button
   (`EquipmentDashboardPage.tsx`, handleReject near :108, shown only when status is
   pending near :365).
2. **Calibration points and unit are saved but never read back.** `mapEquipment`
   (`equipmentControlService.ts`, near :40-80) has no `calibrationPoints` and no
   `calibrationUnit`. So `EquipmentDetailPage.tsx` shows neither (:618-627), and the edit
   form starts blank (:207-209, :486). In addition, save sends `undefined` when they are
   cleared (:276-277), which `updateEquipment` strips, so they cannot be cleared either.
3. **Usage Criteria cannot be seen or edited.** `mapEquipment` reads `usageCriteria` and
   the datasheet prints it (`equipmentExportService.ts:319`), but `EquipmentDetailPage`
   has no display row and no edit input for it, and the save payload (:262-282) omits it.
   Capacity / Usage Range are the pattern to follow: edit keys at :303-304, display rows
   at :550-551, payload at :264-265.
4. **Wizard Step 2 text is untrue.** `RegistrationWizardPage.tsx:245` says "Step 3
   (Registration Detail) will unlock once a manager approves", but Next goes to Step 3
   immediately.
5. **Wizard Step 2 External Provider name is discarded.** Input at :229-240, state field
   `externalProvider` in `VerifState` (:150, :164). It is never saved. The Step 3
   `externalProvider` BOOLEAN (:284, :323, :724) is a different field and must stay.
6. `src/services/__tests__/fakeFirestore.ts` supports getDocs/deleteDoc on nested paths
   but has no Storage functions.

## Prompt
```
Read first:
  - CLAUDE.md
  - docs/PHASE_45D_PROMPT_EQUIPMENT_DATA_FIXES.md — this file
  - src/services/equipmentControlService.ts — mapEquipment, rejectRegistration, deleteDocument
  - src/pages/equipment/EquipmentDetailPage.tsx — ONLY OverviewTab (starts near :195)
  - src/pages/equipment/RegistrationWizardPage.tsx — ONLY Step2Verification (near :146-268)
  - src/services/__tests__/fakeFirestore.ts — to reuse in the new test

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    git log --oneline -3
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Expected branch: feature/trace-ui. The owner commits himself, so
uncommitted work from Phases 45B/45C, docs/completed/ files and this prompt is expected.
Do not stop over it. Do not commit, stash, restore or clean anything.

## Task 1 — Baseline + caller check (gate)
  a. `npm test`, `npx tsc --noEmit`. Expected 96 files / 2031 tests, clean. Else STOP.
  b. Search src/ for `rejectRegistration(`. Expected: the service definition, the
     useEquipment hook wrapper, and the dashboard's handleReject. Anything else -> STOP.

## Task 2 — Reject removes everything the registration created (with proof)
Rewrite rejectRegistration(id) in equipmentControlService.ts:
  a. Read equipmentControl/{id}. Missing -> return. STORED status (raw data.status,
     not the derived one) !== 'pending' -> throw Error('Only a pending registration can
     be rejected'). Nothing is deleted in that case.
  b. For each document in `documents`: if it has storagePath, delete the Storage file
     (try/catch, console.warn on failure, same as deleteDocument). Then delete the doc.
  c. Delete every doc in usageLogs, calibrationEvents, conversionEquations, constants.
  d. Delete equipmentControl/{id} last.
NEW src/services/__tests__/equipmentReject.test.ts: vi.mock('../firebase') with
createFakeFirestore() spread plus storage stubs (storage: {}, storageRef, deleteObject as
vi.fn()) defined IN THIS TEST FILE. Do not edit fakeFirestore.ts. Prove:
  - pending + documents (with storagePath) + one doc in each other subcollection -> all
    removed, top doc removed, deleteObject called once per storagePath
  - a failing deleteObject does not stop the Firestore deletes
  - status 'active' -> throws, and nothing is deleted
  - missing equipment -> no error
  - a DIFFERENT equipment's subcollections are untouched

## Task 3 — Overview: calibration points/unit read back and clearable; Usage Criteria
  a. mapEquipment: add calibrationPoints (array of finite numbers, else undefined) and
     calibrationUnit (string or undefined). Nothing else in mapEquipment.
  b. OverviewTab save (:276-277): send parsedPoints (an empty array when cleared) and
     `form.calibrationUnit?.trim() ?? ''`, so clearing is saved.
  c. Usage Criteria: add { key: 'usageCriteria', label: 'Usage Criteria' } to the edit
     field list next to Usage Range, a display row next to Usage Range's, and
     `usageCriteria: form.usageCriteria` in the save payload next to usageRange.

## Task 4 — Wizard Step 2
  a. Replace the :245 text with: "Verification complete. Continue to Step 3. After you
     submit, the registration waits for manager approval."
  b. Remove the External Provider NAME box (:229-240) and the `externalProvider` field
     from VerifState and its initial state. Do NOT touch the Step 3 boolean
     `externalProvider` or anything outside Step2Verification.

## Task 5 — Report
docs/PHASE_45D_RESULT.md: pre-work, Task 1 caller list, test counts before/after, tsc,
`git diff` of every changed source file, the new test list, actual line numbers for each
fact, anything in this prompt that proved wrong.

## Constraints
  - Touch ONLY: src/services/equipmentControlService.ts (rejectRegistration, mapEquipment),
    src/pages/equipment/EquipmentDetailPage.tsx (OverviewTab only),
    src/pages/equipment/RegistrationWizardPage.tsx (Step2Verification only),
    src/services/__tests__/equipmentReject.test.ts (new), docs/PHASE_45D_RESULT.md.
  - Do NOT change firestore.rules, storage.rules, fakeFirestore.ts, the hook, or the
    dashboard.
  - Do NOT touch any stored data. No scripts, no clean-up of existing orphans.
  - Do NOT modify existing tests. Do NOT add dependencies.
  - Do NOT commit, push or deploy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_45D_RESULT.md` shows tests up from 96/2031 with none modified, tsc clean,
   and only the listed files changed.
2. Equipment Overview shows the Calibration Points / unit that were saved earlier and
   Usage Criteria, and all three can be edited and cleared.
3. Wizard Step 2 no longer has the External Provider box, and its message matches what
   happens.
4. Rejecting a pending registration also removes its attached files. Check this only on a
   registration you really mean to reject.
