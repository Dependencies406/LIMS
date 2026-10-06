# Phase 45B — Result: warn when a reference standard's equipment is not in service

Date: 2026-09-30 · Branch: `feature/trace-ui` · Model: Claude Opus 5.5

**Status: done, not committed** (the owner reviews first).

- Tests: 95 files / 2025 tests (up from 94 / 2017). No existing test was modified.
- tsc: clean.
- Files changed: only the listed files.

## Pre-work

| Check | Result |
|---|---|
| branch | `feature/trace-ui` |
| worktrees | one: `C:/Users/seela/Desktop/LIMS-New  3158461 [feature/trace-ui]` |
| `git log --oneline -3` | `3158461 Phase 45A: equipment status derived from due date; calibration outcome moves status` · `f7ea8af docs: move phase prompts/results to docs/completed …` · `2bd2494 checkpoint: Phases 38-44 …` |
| HEAD is Phase 45A | ✔ |
| `git status --short` | only `?? docs/PHASE_45B_PROMPT_STANDARD_STATUS_WARNING.md` ✔ |
| dev server | `C:\Program Files\nodejs\node.exe …npm-cli.js run dev` (PID 11612) → `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (PID 7936). Runs from the main project directory. |
| other node | PDF MCP server only: `C:\Program Files\nodejs\node.exe …npx-cli.js -y @modelcontextprotocol/server-pdf --stdio` (PIDs 20912, 21132) and `C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\@modelcontextprotocol\server-pdf\dist\index.js --stdio` (PIDs 11304, 25164). Nothing runs from LIMS-New-Backup. |

## Tests and tsc

| | Test files | Tests | `npx tsc --noEmit` |
|---|---|---|---|
| Before | 94 passed | 2017 passed | clean |
| New file alone | 1 | 8 passed | — |
| After (`npm test`) | **95 passed** | **2025 passed** | **clean** |

No existing test failed at any point, and none was modified.

## `git diff` of the two source files

```diff
--- a/src/services/referenceStandardVariables.ts
+++ b/src/services/referenceStandardVariables.ts
@@ -394,7 +394,7 @@
 export interface StandardWarning {
-  kind: 'range' | 'due-date' | 'unit' | 'missing-constant';
+  kind: 'range' | 'due-date' | 'unit' | 'missing-constant' | 'status';
   message: string;
 }

--- a/src/services/referenceStandardOptions.ts
+++ b/src/services/referenceStandardOptions.ts
@@ -157,6 +157,9 @@
  * time, not buried on a settings page.
  *
+ * First comes a status warning when the equipment is Retired, Out of Service,
+ * Halted, Pending Approval or In Calibration (Phase 45B: warn, never block).
+ *
@@ -198,6 +201,20 @@ export function checkOptionWarnings(
   const displayName = option.label;
   const warnings: StandardWarning[] = [];
 
+  const status = option.equipment.status;
+  if (
+    status === 'retired' ||
+    status === 'out_of_service' ||
+    status === 'halted' ||
+    status === 'pending' ||
+    status === 'calibration'
+  ) {
+    warnings.push({
+      kind: 'status',
+      message: `${displayName} is "${equipmentControlService.getStatusLabel(status)}" in Equipment Control and should not normally be used as a reference standard.`,
+    });
+  }
+
   const dueDateSource = { displayName, dueDate: parseIsoDate(option.equipment.nextCalibrationDate) };
```

Nothing is filtered out of the picker, no label changed, and nothing blocks selection
or commit.

## New tests: `src/services/__tests__/referenceStandardStatusWarning.test.ts` (8)

All of these run through the real `loadStandardOptions()` over the fake Firestore and
then `checkOptionWarnings()`. The mock block and the `seedEquipment` / `seedEquation`
helpers are copied, not imported. The seed adds `requiresCalibration: true`, and the
calibration date is fixed at 2026-09-30.

1-5. `retired`, `out_of_service`, `halted`, `pending`, `calibration`: each gives
exactly one `'status'` warning. The message contains `"Retired"` / `"Out of Service"` /
`"Halted"` / `"Pending Approval"` / `"In Calibration"`, the equipment id, and "should
not normally be used as a reference standard".

6. `active` with a future due date: no `'status'` warning, and in fact no warnings at
all.

7. Stored `overdue` with a past due date (2026-01-15): a `'due-date'` warning and **no**
`'status'` warning. The due date is past, so the status is derived as `overdue`, and
`overdue` is not in the warn list.

8. `halted` and past due: the warning kinds are exactly `['status', 'due-date']`, with
status first.

## Anchors: line numbers found

| Prompt anchor | Found |
|---|---|
| "flag the improbable, never block" `referenceStandardVariables.ts:392-394` | :392-394 ✔ |
| `StandardWarning` `:396-399` | :396-399 ✔ (union at :397) |
| `checkOptionWarnings` `referenceStandardOptions.ts:192-231` | :192-227 before (function ends at :227; :229-233 is the `parseIsoDate` helper). Now :195; status block :204-216; due-date follows at :218 |
| `equipmentControlService` import `:23` | :23 ✔ |
| `useLiveRecalculation.ts:153` | :153 ✔ (import at :82) |
| record-entry warning box `RecordEntryPage.tsx:954-963` | :954-959+ ✔ (prints `w.message`, :959) |
| draft-only option load `RecordEntryPage.tsx:218-225` | :221-222 ✔ (`record.status === 'draft' && templateUsesStandards(...)` → `loadStandardOptions()`) |
| builder call `RecorderTemplateBuilderPage.tsx:2648` | :2648 ✔ |
| builder warning box `:2818-2827` | :2818-2823+ ✔ (prints `w.message`, :2823) |
| test mock and seed helpers `referenceStandardOptions.test.ts:29-60` | mock at :15-18; `seedEquipment` :29-44; `seedEquation` :46-66 |

## Checks behind the facts

- **Nothing switches on `kind` in app code.** In `src/`, `.kind ===` on a
  `StandardWarning` appears only in tests (`referenceStandardOptions.test.ts`,
  `useLiveRecalculation.test.tsx`), always as `.some(...)` or `.filter(...)` on
  'range' / 'due-date' / 'unit'. There is no `Record<StandardWarning['kind'], …>`.
- **Exact-list assertions are safe.** `useLiveRecalculation.test.tsx:159, :208, :224`
  (`toEqual([])`) and `referenceStandardOptions.test.ts:324` (`toEqual([])`) all use
  equipment seeded with `status: 'active'` (`useLiveRecalculation.test.tsx:35`,
  `referenceStandardOptions.test.ts:37`). `MockupHarness.test.tsx:49` is also
  `'active'`. So the new warning cannot enter any existing result, and none did.
- **`option.equipment.status` is the derived status.** `loadStandardOptions` →
  `getAllEquipment` → `mapEquipment` → `deriveEquipmentStatus` (Phase 45A).
- **Browser:** the dev server serves both changed modules (dynamic import OK). I did not
  sign in, so the amber line has not been seen on a real draft record. "Done when" 2
  needs the owner's login.

## Anything in this prompt that proved wrong

Nothing that changes the work. Line ranges only:
- `checkOptionWarnings` ends at :227, not :231. Lines :229-233 are the separate
  `parseIsoDate` helper.
- The seed helpers run to :66, not :60. `seedEquation` spans :46-66.

Two notes for the owner, both outside this phase:
- **Missing status shows as Pending.** An equipment document with no `status` field is
  mapped to `'pending'` (Phase 45A kept that default), so it now also gets the "Pending
  Approval" warning. Equipment created through the app always has a status.
- **The due-date warning still parses dates as UTC.** It uses `parseIsoDate`, which is
  `new Date("YYYY-MM-DD")` (UTC midnight), compared with "now". In Bangkok, a standard
  due today is flagged from 07:00 local time. This was not changed (out of scope), but
  it is the same class of UTC/local issue that Phase 45A fixed for the dashboard.
