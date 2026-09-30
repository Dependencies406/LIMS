# Phase 45A — Result: equipment status that tells the truth

Date: 2026-09-30 · Branch: `feature/trace-ui` · Repo: `C:\Users\seela\Desktop\LIMS-New`

**Status: done, not committed** (the owner reviews first). All tasks are complete.
Tests are 94 files / 2012 tests (up from 93 / 1986), no existing test was modified,
tsc is clean, and only the listed files changed.

---

## Run 1 (summary)

- Checkpoint commit **`2bd2494`** (`checkpoint: Phases 38-44 work before Phase 45A`,
  79 files). Not pushed. `git status` was clean afterwards.
- Stopped after Task 1 on two findings:
  - **A:** the "heal stored `overdue`" rule would silently cancel the usage-log
    `documentCheck === 'expired'` → `'overdue'` branch. **Answered by fact 10:** that
    branch is unreachable. I verified this in run 2 (see below). Healing is correct and
    `addUsageLog` is untouched.
  - **B:** the dashboard Overdue count cannot always equal the Calibration Plan's.
    **Answered by rewording "Done when" 2:** the Plan page is the date-only schedule.
  - Minor: pending + fail → `{}`. **Confirmed as intended** (Task 2b).
- Cold-start flake: the first `npx vitest run` of run 1 failed 1 test in
  `src/services/__tests__/pdfTemplateRenderer.test.ts` ("treb-table uses Thai-safe font
  pipeline…"). It passed on every later run (run 1 twice, run 2 twice). It is not
  related to this phase.

## Pre-work (run 2)

| Check | Result |
|---|---|
| branch | `feature/trace-ui` |
| worktrees | one: `C:/Users/seela/Desktop/LIMS-New  2bd2494 [feature/trace-ui]` |
| HEAD | `2bd2494190bf37c076f7542e910f7d11236f3e98` ✔ |
| `git status --short` | `?? docs/PHASE_45A_RESULT.md` **and** ` M docs/PHASE_45A_PROMPT_EQUIPMENT_STATUS.md`. The second entry is the owner's run-2 revision of this prompt, which is uncommitted. Task 1a expected only the first; not a blocker. |
| dev server | `C:\Program Files\nodejs\node.exe ...npm-cli.js run dev` (PID 11612) → `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (PID 7936), listening on `[::1]:5173`. **Runs from the main project directory.** |
| other node | PDF MCP server only: `C:\Program Files\nodejs\node.exe ...npx-cli.js -y @modelcontextprotocol/server-pdf --stdio` (PIDs 20912, 21132) and `C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\@modelcontextprotocol\server-pdf\dist\index.js --stdio` (PIDs 11304, 25164) |
| LIMS-New-Backup | nothing runs from it (it is ignored by `.gitignore:59`) |

### Fact 10: checked, true
- `addUsageLog` has exactly one caller in `src/`: `UsageLogNewPage.tsx:122`, which goes
  through `useEquipment.tsx:92`. The legacy `equipmentService.ts:294` `addUsageLog` has
  no callers.
- `UsageLogNewPage.tsx:102-106` puts `form.documentCheck === 'expired'` into
  `hasFailure`, and `:108` makes `overallResult = 'fail'`. So the log always takes the
  first branch (`'out_of_service'`).
- `git log -S "documentCheck === 'expired'" -- src/pages/equipment/UsageLogNewPage.tsx`
  shows only `80eee4f`, which is also the commit that added the file.

## Tests and tsc

| | Test files | Tests | `npx tsc --noEmit` |
|---|---|---|---|
| Before (HEAD `2bd2494`, run 2) | 93 passed | 1986 passed | clean |
| New file alone, local TZ (SE Asia Standard Time) | 1 | 26 passed | — |
| New file alone, `TZ=Asia/Bangkok` | 1 | 26 passed | — |
| New file alone, `TZ=America/New_York` | 1 | 26 passed | — |
| After (`npm test`) | **94 passed** | **2012 passed** | **clean** |

No existing test file was modified (the only new test file is
`src/services/__tests__/equipmentStatus.test.ts`).

## `git diff --stat 2bd2494` (plus new files)

```
 docs/PHASE_45A_PROMPT_EQUIPMENT_STATUS.md      |  42 +++++---   <- owner's revision, not this phase
 src/hooks/useEquipment.tsx                     |  15 +++
 src/pages/equipment/CalibrationPlanPage.tsx    |   7 +-
 src/pages/equipment/EquipmentDashboardPage.tsx |   1 +
 src/pages/equipment/EquipmentDetailPage.tsx    | 133 +++++++++++++++++++++++++
 src/services/equipmentControlService.ts        |  92 +++++++++--------
 src/services/equipmentService.ts               |   2 +
 src/types/index.ts                             |   1 +
?? src/services/equipmentStatus.ts                (new, 106 lines)
?? src/services/__tests__/equipmentStatus.test.ts (new, 26 tests)
?? docs/PHASE_45A_RESULT.md                       (this report)
```

## Anchors: line numbers found (before → after this phase)

| Anchor | Before (at `2bd2494`) | After |
|---|---|---|
| `EquipmentStatus` | `types/index.ts:1258-1265` ✔ | `'halted'` at :1264 |
| `mapEquipment` | :39 (prompt said :40), status :48 | :40, `status: deriveEquipmentStatus(` at :53 |
| `computeStatus` | :629-646 ✔ | :649 (delegates) |
| its caller | `EquipmentDetailPage.tsx:255` ✔ (result written back at :279) | :255 unchanged |
| `approveRegistration` | :261-275 ✔ | unchanged |
| `addUsageLog` | :310-333 ✔ | unchanged |
| `addCalibrationEvent` | :367-400 ✔, next-date math :386-388 ✔ | :397; outcome applied at :411 |
| `updateCalibrationEvent` | :402-414 ✔, no callers ✔ | :416; outcome applied at :433 |
| new helper `applyCalibrationOutcome` | — | `equipmentControlService.ts:112` |
| status maps | `equipmentControlService.ts:649, :662`; `equipmentService.ts:483, :496` ✔ | `halted` at :665, :679 and :489, :503 |
| Dashboard counts | `EquipmentDashboardPage.tsx:64-67` ✔ | unchanged |
| Dashboard `<select>` | :245-252 ✔ | `halted` option at :251 |
| export register / datasheet | `equipmentExportService.ts:486` / `:317` ✔ | unchanged |
| `CalibrationPlanPage.daysUntil` | :11-17 ✔ | :12-14, calls `daysUntilDue` |
| `parseDateStringAsLocal` | `dateUtils.ts:27` ✔ | unchanged |
| `CalibrationTab` | `EquipmentDetailPage.tsx:1066` ✔ | :1066; receipt form from :1295; Record Receipt button from :1430 |
| render site | :2884-2889 ✔ | :3020 `onRecordReceipt={updateCalibrationEvent}` (hook destructure :2764) |
| `useEquipmentDetail.updateCalibrationEvent` | — | `useEquipment.tsx:113` |

## The rules as implemented (`src/services/equipmentStatus.ts`)

### `deriveEquipmentStatus(stored, requiresCalibration, nextCalibrationDate, today)`

| Stored status | requiresCalibration | Days to due (`daysUntilDue`) | Shown status |
|---|---|---|---|
| pending / retired / out_of_service / halted / calibration | any | any | **stored, unchanged** |
| active / due_soon / overdue / missing | false | — | active |
| 〃 | true | missing or invalid date | active |
| 〃 | true | < 0 | **overdue** |
| 〃 | true | 0 … 30 | due_soon |
| 〃 | true | > 30 | active |

`daysUntilDue`:
- Reads `YYYY-MM-DD` as a LOCAL date. Anything else falls back to `new Date(str)`;
  anything unparseable returns `null`.
- Both the due date and today are taken at local midnight and the difference is
  `Math.round`ed, so a DST day of 23 or 25 hours still counts as one day.
- Due today = 0, due yesterday = -1.

### `statusAfterCalibrationEvent(equipment, event)` (checked in this order)

| Equipment | Event | Written |
|---|---|---|
| retired | anything | `{}` (nothing) |
| pending | fail | `{}` (intended: the failed event stays on record for the manager) |
| other | `result: 'fail'` | `{ status: 'halted' }`; dates **not** moved |
| pending | no dates, no result | `{}` |
| other | no calibrationDate, no receivedDate, no result (sent only) | `{ status: 'calibration' }` |
| pending | pass, or dates without result | date fields only, no status |
| other | pass, or dates without result | `status: 'active'`; `lastCalibrationDate = calibrationDate \|\| receivedDate` (if any); `nextCalibrationDate = last + interval months` (only when `calibrationInterval` is set, same math as before: `new Date(basis); setMonth(+n); toISOString().split('T')[0]`) |

Wiring (in `equipmentControlService.ts`):
- `mapEquipment` derives the status for every read (subscribe, getById, getAll), using
  `new Date()`.
- `computeStatus` delegates, so the Overview edit-save now preserves `halted` too.
- `addCalibrationEvent` still writes the event exactly as before. `updateCalibrationEvent`
  first applies the update, then re-reads the event, merges the updates over it and
  applies the same rules.
- Both go through `applyCalibrationOutcome`, which writes only the returned fields plus
  `updatedAt`, and nothing on `{}`.

## Screens

- **Calibration tab** (admins only, same `isAdmin` gate): an event with no
  `receivedDate` shows **Record Receipt**. It opens a form in the style of "New
  Calibration Event" with:
  - Received Date (required)
  - Calibration Date
  - Certificate Number
  - Result Pass/Fail (required)
  - Condition After Receive

  Save calls the hook's `updateCalibrationEvent`, which refreshes both the equipment
  and the events.
- **Dashboard:** a "Halted" status filter option after Out of Service.
- **Calibration Plan:** the local `daysUntil` now calls `daysUntilDue`. I kept it as a
  one-line wrapper so its call sites did not change.

**Browser check:** the dev server (`localhost:5173`, running from this repo) serves all
six changed modules without errors (dynamic import of each OK, no console errors). The
app needs a real Firebase sign-in, so I did **not** log in, and did not view or create
equipment data. "Done when" 2 and 3 need the owner's admin login. Per the prompt, check
3 for real the next time an instrument goes out.

## Behaviour changes to be aware of (all intended by the prompt)

1. An instrument whose due date passes with nobody touching it now shows
   **Overdue**/**Due Soon** everywhere: dashboard counts and filter, detail page,
   Calibration Plan status column, register CSV/PDF, datasheet.
2. Overdue is flagged on the right day in Bangkok. The old formula gave `-0` for
   "due yesterday"; this was re-checked with `TZ=Asia/Bangkok` in run 2.
3. Dates without a `calibrationInterval` now set Active + `lastCalibrationDate`. Before,
   they did nothing.
4. A calibration event no longer activates Pending equipment (it only sets dates).
5. **Missing stored status:** `mapEquipment` keeps its old default, so a missing
   `status` is treated as `'pending'` (which is preserved). I passed
   `data.status || 'pending'` into the derivation so no document silently jumps from
   "Pending Approval" to Active. Documents created through `createEquipment` always
   have a status, so this only affects hand-edited or legacy documents.

## What in the prompt proved wrong or needs a note

- `mapEquipment` is at **:39**, not :40. The prompt's `:48` for the status line was right.
- Task 1a: `git status` also showed the owner's uncommitted revision of this prompt
  file.
- `updateCalibrationEvent` needed the `CalibrationTab` *props* plus the page's hook
  destructure (:2764) to pass the callback. Both are part of "CalibrationTab + its
  render site"; nothing else in the file changed.
- **Observation, not changed (the prompt forbids touching the next-due-date math):**
  the existing math uses UTC parsing plus local `setMonth`. I checked it with node:
  - Bangkok is correct: 2026-01-15 + 6 → 2026-07-15.
  - DST zones land a day early: New York and Berlin give 2026-07-14.
  - Month ends overflow in every zone: 2026-01-31 + 1 → 2026-03-03.

  This does not affect the lab while it runs in Bangkok, but month-end calibrations
  (for example 31 Jan with a 1-month interval) get a due date 2-3 days late. It is a
  candidate for a later phase.
- `UsageLogNewPage.tsx:93-95` sets `documentCheck` with the same `new Date(str)` versus
  now-with-time comparison. It is out of scope, but it means the usage-log form can call
  a document "valid" on the day it expires. Not changed.


---

# Correction — Record Receipt only on the open, newest event

Date: 2026-09-30 · Model: Claude Sonnet 5.5 · Status: done, **not committed**.

## Pre-work

| Check | Result |
|---|---|
| branch | `feature/trace-ui` |
| worktrees | one: `C:/Users/seela/Desktop/LIMS-New  2bd2494 [feature/trace-ui]` |
| HEAD | `2bd2494`, with the uncommitted Phase 45A changes listed above (plus this prompt file, `docs/PHASE_45A_CORRECTION_RECEIPT_BUTTON.md`, untracked) |
| dev server | `npm run dev` (PID 11612) -> `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (PID 7936), from the main project directory |
| other node | PDF MCP server only (PIDs 20912, 21132, 11304, 25164), under `C:\Program Files\nodejs\` and `C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\` |

## Prompt facts checked

- `EquipmentDetailPage.tsx:1430` had `isAdmin && !ev.receivedDate && receiptFor?.id !== ev.id` ✔
- The events list is `events.map((ev, idx) => (` at `:1385`, inside CalibrationTab ✔
  (a second `events.map` at `:1460` is in a different tab and was not touched).
- `getCalibrationEvents` orders by `createdAt desc` (`equipmentControlService.ts:439`) ✔.
  The hook re-fetches through it after every add/update, so index 0 is always the newest.
- Old events can lack `receivedDate`: the "New Calibration Event" form saves with only
  Sent Date + Lab, so an event with just a Calibration Date was always allowed ✔.

## Tests and tsc

| | Test files | Tests | tsc |
|---|---|---|---|
| Before | 94 passed | 2012 passed | clean |
| New file alone | 1 | 31 passed (26 existing + 5 new) | — |
| After (`npm test`) | 94 passed | **2017 passed** | clean |

No existing test was modified. In the test file, the only edit to an existing line is
`canRecordReceipt,` added to the import list; the 5 new cases are appended in their own
`describe` block.

## Diff of the touched source (correction only)

`src/services/equipmentStatus.ts` (added, at the end of the file):
```ts
export function canRecordReceipt(
  event: Pick<CalibrationEvent, 'result' | 'calibrationDate' | 'receivedDate'>,
  index: number
): boolean {
  return index === 0 && !event.receivedDate && !event.calibrationDate && !event.result;
}
```
(with a doc comment stating why: an older or already-dated event is history, and a
receipt on it would re-run the status rules on old dates.)

`src/pages/equipment/EquipmentDetailPage.tsx`:
```diff
+import { canRecordReceipt } from '../../services/equipmentStatus';                    (line 5)
-  {isAdmin && !ev.receivedDate && receiptFor?.id !== ev.id && (
+  {isAdmin && canRecordReceipt(ev, idx) && receiptFor?.id !== ev.id && (             (line 1431)
```

## New tests

newest sent-only -> true; newest with calibrationDate only -> false; newest with result
only (pass and fail) -> false; newest with receivedDate -> false; sent-only at index 1
and 2 -> false.

## Files changed by this correction

Only `src/services/equipmentStatus.ts`, `src/services/__tests__/equipmentStatus.test.ts`,
`src/pages/equipment/EquipmentDetailPage.tsx` and this report. The dev server serves
both changed modules with no console errors. I did not sign in, so the button itself
has not been seen in the browser.

## Anything in the prompt that proved wrong

Nothing wrong. Two notes:
- The condition moved from `:1430` to `:1431` because the import added a line above it.
- **Behaviour to know about:** a sent-only event that is NOT the newest, for example
  after a second event was logged on top of it, can no longer be closed with Record
  Receipt at all. There is no other screen to edit an event, so such an old sent-only
  event stays open forever. That is the prompt's rule and it is the safe direction
  (no due date moves backwards), but if it comes up, a deliberate "close old event"
  action would need its own phase.