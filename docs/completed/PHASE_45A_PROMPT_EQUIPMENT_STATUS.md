# Phase 45A — Equipment status that tells the truth

## Model and effort
**Claude Opus 5.5 · Effort: High**
The edits are small, but a mistake here fails silently: an overdue or failed
instrument shown as Active on the register an assessor reads. The hard part is
Task 2 (the status rules and their proof). STOP, and do not work around it, if
anything outside `equipmentControlService.ts` turns out to depend on the stored
`status` value in a way this prompt does not list.

## Context for a fresh session
Owner decisions, 2026-09-30 (quality manager, final):
- A FAILED external calibration puts the equipment into a new status **Halted**
  (stop-use), kept separate from Out of Service (which comes from a failed usage log).
- The **In Calibration** status is to be used: equipment sent out for calibration.
- Reference-standard picker behaviour is NOT this phase (Phase 45B).

Verified facts (read 2026-09-30 from `C:\Users\seela\Desktop\LIMS-New`, branch
`feature/trace-ui`; locate every block by its CONTENT and report the line numbers
you actually find):

1. `src/types/index.ts:1258-1265` — `EquipmentStatus` = active | due_soon | overdue |
   calibration | out_of_service | pending | retired. No `halted`.
2. `src/services/equipmentControlService.ts:40` `mapEquipment()` is the single place
   every equipment read goes through (subscribe, getById, getAll). `:48` copies the
   STORED status verbatim.
3. Stored status is only recomputed on: Overview edit-save
   (`EquipmentDetailPage.tsx:255` → `computeStatus`), `approveRegistration` (`:261-275`),
   and `addUsageLog` (`:310-333`). Nothing recomputes it as time passes, so an
   instrument whose due date passes untouched stays **Active** on the dashboard counts
   (`EquipmentDashboardPage.tsx:64-67`), the status filter, the register CSV/PDF
   (`equipmentExportService.ts:486`) and the datasheet (`:317`).
4. `addCalibrationEvent` (`equipmentControlService.ts:367-400`) writes
   `status: 'active'` and advances the due date whenever a calibration/received date
   exists — it never looks at `event.result`, and it activates pending equipment too.
   It does nothing when `calibrationInterval` is empty.
5. `updateCalibrationEvent` (`:402-414`) exists but nothing calls it; the hook
   (`src/hooks/useEquipment.tsx`, `useEquipmentDetail`) does not expose it.
6. Status `calibration` is never set anywhere in `src/`.
7. `computeStatus` (`:629-646`) and `CalibrationPlanPage.tsx:11-17` `daysUntil()` parse
   "YYYY-MM-DD" with `new Date(str)` (UTC midnight) against LOCAL midnight. Proven with
   `TZ=Asia/Bangkok` at 2026-09-30 09:14: due 2026-09-29 → `-0` (not overdue),
   due 2026-09-30 → `1`. Overdue is flagged one day late.
   `src/utils/dateUtils.ts:27` `parseDateStringAsLocal()` already solves this.
8. `Record<EquipmentStatus, string>` maps exist in `equipmentControlService.ts:649`,
   `:662` AND in the legacy `src/services/equipmentService.ts:483`, `:496` — adding a
   status breaks typecheck in all four until each gets the entry.
10. (Added after run 1, answers its Finding A.) The `documentCheck === 'expired'`
    branch of `addUsageLog` (`equipmentControlService.ts:325-329`) is UNREACHABLE and
    always has been. Its only caller is `UsageLogNewPage.tsx:122` (via
    `useEquipment.tsx:92`); that page folds `documentCheck === 'expired'` into
    `hasFailure` (`:102-108`), so an expired document always arrives with
    `overallResult: 'fail'` and takes the first branch -> `'out_of_service'`, which the
    derivation preserves. Verified with `git log -S` on that page: the rule has been
    there since the module was added (80eee4f). So a stored `'overdue'` can only come
    from date logic, and healing it is correct. Leave `addUsageLog` untouched.
9. No existing test covers `computeStatus`, `addCalibrationEvent` or the status maps.
   Baseline on a copy of the repo: 93 test files / 1986 tests pass, `npx tsc --noEmit` clean.

The problem this phase fixes: status must be derived from the due date at read time,
and a calibration event must move status according to its outcome.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1
  - docs/PHASE_45A_PROMPT_EQUIPMENT_STATUS.md — this file
  - src/services/equipmentControlService.ts — the whole file (the service being changed)
  - src/utils/dateUtils.ts — parseDateStringAsLocal
  - src/hooks/useEquipment.tsx — useEquipmentDetail
  - src/pages/equipment/EquipmentDetailPage.tsx — ONLY CalibrationTab (starts near :1066)
    and where it is rendered (near :2883)

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui

## Task 1 — Baseline (gate)
Run 1 already made the checkpoint commit 2bd2494 and stopped on two findings, both
answered in this revision (fact 10, the pending+fail line in Task 2b, Done when 2).
Do NOT commit again.
  a. Confirm HEAD is 2bd2494 and `git status --short` shows only docs/PHASE_45A_RESULT.md.
  b. Run `npm test` and `npx tsc --noEmit`. Expected 93 files / 1986 tests, tsc clean.
     If different, STOP and report.

## Task 2 — The status rules and their proof (gate: nothing in Task 3-4 starts until this passes)
  a. `src/types/index.ts` — add `'halted'` to `EquipmentStatus`. Nothing else in the file.
  b. NEW `src/services/equipmentStatus.ts` — pure functions, no Firebase import:

     daysUntilDue(dateStr, today): number | null
       Parse with parseDateStringAsLocal; if that gives an invalid date, fall back to
       new Date(dateStr); still invalid -> null. Compare against today's LOCAL midnight.
       Due today = 0, due yesterday = -1.

     deriveEquipmentStatus(stored, requiresCalibration, nextCalibrationDate, today)
       stored is pending | retired | out_of_service | halted | calibration -> return stored.
       Otherwise (active, due_soon, overdue, or missing) the date decides:
         !requiresCalibration or no/invalid date -> 'active'
         days < 0 -> 'overdue'; days <= 30 -> 'due_soon'; else 'active'.

     statusAfterCalibrationEvent(equipment, event) ->
       { status?: EquipmentStatus; lastCalibrationDate?: string; nextCalibrationDate?: string }
       (an empty object means "change nothing")
         retired                                   -> change nothing
         event.result === 'fail'                   -> status 'halted'; dates unchanged
         no calibrationDate, no receivedDate, no result (sent out only)
                                                   -> status 'calibration'
         otherwise (pass, or dates entered without a result — today's behaviour)
                                                   -> status 'active';
            lastCalibrationDate = calibrationDate || receivedDate (when present);
            nextCalibrationDate = that date + calibrationInterval months, computed with
            EXACTLY the current math at equipmentControlService.ts:386-388
            (new Date(basis); setMonth(+interval); toISOString().split('T')[0]),
            only when calibrationInterval is set.
         pending equipment: apply the date fields as above but OMIT status
            (approval stays the manager's act). Pending + fail therefore returns {}:
            intended. The failed event is on record for the manager to see before
            approving.
  c. NEW `src/services/__tests__/equipmentStatus.test.ts` (must be under src/ —
     vite.config.ts only runs tests there). Use a fixed local `today`
     (new Date(2026, 8, 30, 9, 14)). Cover at least:
       - due yesterday -> overdue; due today -> due_soon (0 days); +30 -> due_soon;
         +31 -> active
       - each of the five preserved statuses stays unchanged even when overdue by date
       - stored 'overdue' with a future date -> active (stale stored values heal)
       - requiresCalibration false, and missing date -> active
       - fail -> halted with no date fields; sent-only -> calibration;
         pass + interval 12 from 2026-09-30 -> active, last 2026-09-30, next 2027-09-30;
         pass without interval -> active, last set, no next;
         pending + pass -> dates set, no status; retired -> {}
  Run the new file alone, show it passing, then continue.

## Task 3 — Wire the rules into the service
In `src/services/equipmentControlService.ts` only:
  - mapEquipment: status = deriveEquipmentStatus(stored, requiresCalibration,
    nextCalibrationDate, new Date()). Every page, export and CSV then shows the
    derived status with no further edits.
  - computeStatus: delegate to deriveEquipmentStatus (keep its signature; its one
    caller at EquipmentDetailPage.tsx:255 is unchanged).
  - addCalibrationEvent: keep writing the event exactly as now; then read the
    equipment and apply statusAfterCalibrationEvent. Write only the fields it
    returns (plus updatedAt); write nothing if it returns {}.
  - updateCalibrationEvent: after the update, build the merged event (existing +
    updates) and apply the same function the same way.
  - getStatusLabel / getStatusColor: add halted -> 'Halted',
    'bg-red-200 text-red-900'.
In `src/services/equipmentService.ts`: add the same `halted` entry to the two maps
(near :483 and :496). NOTHING else in that file.

## Task 4 — Screens
  a. `src/hooks/useEquipment.tsx` (useEquipmentDetail): add
     updateCalibrationEvent(eventId, updates) -> calls the service, then refreshes
     equipment and calibrationEvents the same way addCalibrationEvent does.
  b. `EquipmentDetailPage.tsx` CalibrationTab: for an event with NO receivedDate,
     show a "Record Receipt" button to admins only (same isAdmin gate as
     "+ Record Calibration"). It opens a small form: Received Date (required),
     Calibration Date, Certificate No., Result Pass/Fail (required),
     Condition After Receive. Save calls the hook's updateCalibrationEvent.
     Pass the new callback from where CalibrationTab is rendered. Copy the styling
     of the existing "New Calibration Event" form; add no new components elsewhere.
  c. `EquipmentDashboardPage.tsx` status <select> (near :240-252): add
     <option value="halted">Halted</option> after Out of Service. Nothing else.
  d. `CalibrationPlanPage.tsx`: replace the local daysUntil with daysUntilDue from
     equipmentStatus.ts. Nothing else.

## Task 5 — Report
Rewrite docs/PHASE_45A_RESULT.md. Keep a short "Run 1" section (checkpoint 2bd2494,
Findings A and B and how this revision answered them, the cold-start flake in
pdfTemplateRenderer.test.ts). Then add:
  - pre-work output (branch, worktrees, node processes, full paths)
  - checkpoint commit hash; `git status` clean afterwards
  - test counts before and after, tsc result before and after
  - `git diff --stat` for this phase (against the checkpoint commit)
  - the line numbers you actually found for every anchor in this prompt
  - the final rules table as implemented
  - anything in this prompt that proved wrong
Do not commit the phase's own changes; the owner reviews first.

## Constraints
  - Touch ONLY: src/types/index.ts, src/services/equipmentStatus.ts (new),
    src/services/__tests__/equipmentStatus.test.ts (new),
    src/services/equipmentControlService.ts, src/services/equipmentService.ts (two map
    entries), src/hooks/useEquipment.tsx, src/pages/equipment/EquipmentDetailPage.tsx
    (CalibrationTab + its render site), src/pages/equipment/EquipmentDashboardPage.tsx
    (one option), src/pages/equipment/CalibrationPlanPage.tsx (daysUntil),
    docs/PHASE_45A_RESULT.md. Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT touch firestore.rules or storage.rules.
  - Do NOT write to stored equipment data in bulk — no migration, no backfill script.
    Old stored 'overdue'/'due_soon' values are handled by the derivation.
  - Do NOT change approveRegistration, addUsageLog, the next-due-date math, or
    anything in referenceStandardOptions.ts (Phase 45B).
  - Do NOT push, do NOT deploy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_45A_RESULT.md` shows tests up from 93/1986 with none modified, tsc clean,
   and only the listed files changed.
2. On the Equipment dashboard, an instrument whose Next Calibration date is already past
   shows **Overdue** without anyone having edited it. (Corrected after run 1: the
   Calibration Plan page is the schedule and lists by date alone, so it also includes
   past-due instruments that are Pending, Out of Service, Halted or In Calibration.
   The two Overdue counts match only when no past-due instrument is in one of those
   four statuses.)
3. The Calibration tab of an instrument shows **Record Receipt** on an event that has no
   received date (admin login). Do not create test calibration events on real
   equipment to try it — they cannot be deleted. Check it for real the next time an
   instrument goes out: Sent only → In Calibration; receipt Fail → Halted and the due
   date does not move; receipt Pass → Active with a new due date.
