# Phase 45C — Result: usage-log edit/delete and Retire are admin-only; retirement keeps old notes

Date: 2026-09-30 · Branch: `feature/trace-ui` · Model: Claude Sonnet 5.5

**Status: done, not committed** (the owner reviews first).

- Tests: 96 files / 2031 tests (up from 95 / 2025). No existing test was modified.
- tsc: clean.
- Files changed: only the listed files.

## Pre-work

| Check | Result |
|---|---|
| branch | `feature/trace-ui` |
| worktrees | one: `C:/Users/seela/Desktop/LIMS-New  3158461 [feature/trace-ui]` |
| `git log --oneline -3` | `3158461 Phase 45A: …` · `f7ea8af docs: move phase prompts/results …` · `2bd2494 checkpoint: Phases 38-44 …` |
| `git status --short` (start) | ` M src/services/referenceStandardOptions.ts`, ` M src/services/referenceStandardVariables.ts` (Phase 45B), `?? docs/completed/PHASE_45B_PROMPT_STANDARD_STATUS_WARNING.md`, `?? docs/completed/PHASE_45B_RESULT.md`, `?? src/services/__tests__/referenceStandardStatusWarning.test.ts` (Phase 45B), `?? docs/PHASE_45C_PROMPT_ADMIN_GATES_RETIRE_NOTES.md`. All expected. Nothing was committed, stashed, restored or cleaned. |
| dev server | `C:\Program Files\nodejs\node.exe …npm-cli.js run dev` (PID 11612) → `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (PID 7936), from the main project directory |
| other node | PDF MCP server only (PIDs 20912, 21132 under `C:\Program Files\nodejs\`; PIDs 11304, 25164 under `C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\`). Nothing runs from LIMS-New-Backup. |

## Tests and tsc

| | Test files | Tests | `npx tsc --noEmit` |
|---|---|---|---|
| Before | 95 passed | 2025 passed | clean |
| New file alone | 1 | 6 passed | — |
| After (`npm test`) | **96 passed** | **2031 passed** | **clean** |

## `git diff` of the two page files

Full diff is reproduced by `git diff src/pages/equipment/RetirementPage.tsx src/pages/equipment/UsageLogHistoryPage.tsx`.
Summary of what changed:

**`RetirementPage.tsx`**
- New exported pure function `buildRetirementNotes(existingNotes, reason, date)` (:13).
  The line is `[RETIRED dd/mm/yyyy] <reason trimmed>`. With empty, whitespace-only or
  missing notes it returns just the line. Otherwise it returns
  `existing.trimEnd() + "\n" + line`.
- `handleSubmit` (:36) now returns early when `!isAdmin` (:37).
- The notes write (:48) uses `buildRetirementNotes(equipment?.notes, reason, new Date())`
  instead of overwriting.
- The stale comment "admin direct or pending retirement" now reads "Set status to
  retired, then append the retirement line to the existing notes".
- New `if (!isAdmin)` return (:106), after the loading, not-found and already-retired
  returns and before the "submitted" view. It uses the same header and layout as the
  "Equipment Already Retired" view, with heading **"Only a manager can retire
  equipment"**, the equipment id and name, and a "← Back" button to `/equipment/<id>`.
  No form is rendered, so nothing can be submitted.

**`UsageLogHistoryPage.tsx`**
- Imports `useAuth` the way `RetirementPage.tsx` does (:4) and takes `isAdmin` (:27).
- `handleLogEdit` (:93) and `handleLogDelete` (:104) return early when `!isAdmin`.
- The Edit and Delete buttons (:294) render only for admins. The `<td>` and the
  "Actions" column header stay, so the table layout does not shift (the cell is empty
  for non-admins).

## New tests: `src/pages/equipment/__tests__/retirementNotes.test.ts` (6)

The Firebase mock is copied from `normalizeEquationName.test.ts`, so importing the page
never touches real Firebase. The fixed date is 5 March 2026 (local), which reads
differently in dd/mm and mm/dd order.

1. undefined, empty and whitespace-only notes -> the line only (`[RETIRED 05/03/2026] Beyond repair`).
2. Existing notes are kept and the line is appended on a new line.
3. Trailing whitespace and blank lines on the existing notes do not leave a gap.
4. Multi-line existing notes stay intact, with the line added below.
5. The reason is trimmed.
6. The date is dd/mm/yyyy (31/12/2026 and 02/01/2026).

## Anchors: line numbers found (before → after)

| Fact | Before this phase | After |
|---|---|---|
| 1. `UsageLogHistoryPage` had no `useAuth` (imports :1-6) | ✔ imports at :1-6, no `useAuth` | import at :4 |
| 1. Actions cell / Edit / Delete | cell :290; Edit :293; Delete :300 ✔ | cell :293; buttons gated at :294; `title="Edit"` :298; `title="Delete"` :306 |
| 1. Same buttons gated on the detail page | `EquipmentDetailPage.tsx:1022` `{isAdmin && (` (prompt said "near :1021") ✔ | unchanged |
| 2. `isAdmin` from `useAuth()` | `RetirementPage.tsx:11` ✔ | :26 |
| 2. `isAdmin` only used for the info note | :179 ✔ | :225 (now always true; see notes) |
| 2. Comment about pending retirement | :30 ✔ | fixed, now at :45 |
| 2. Only admin gate is on the link | `EquipmentDetailPage.tsx:2949` `{isAdmin && equipment.status !== 'retired' && (`, link `to=…/retire` at :2951 (prompt said "near :2816 before 45A's line shifts") ✔ | unchanged |
| 3. Notes overwritten | `RetirementPage.tsx:32` ✔ | replaced at :47-49 |
| 4. Already-retired view shows `equipment.notes` | :59 (view), notes at :79 ✔ | :76 (view), notes at :96 |

`isAdmin` is `currentUser?.role?.toLowerCase() === 'admin'` (`AuthContext.tsx:96`),
computed from the signed-in user, so it needs no extra loading state.

## Verification

- The dev server (`localhost:5173`, this repo) serves both changed pages with no
  errors. Both modules import fine, and `RetirementPage` exports `buildRetirementNotes`.
  No console errors.
- I did **not** sign in, so I have not seen "Only a manager can retire equipment" or
  the missing buttons as a non-admin. "Done when" 2 and 3 need the owner's logins
  (a non-admin one for 2). Per the prompt, only try 3 on an instrument you really mean
  to retire.

## Anything in this prompt that proved wrong

Nothing wrong. Only line numbers, all noted in the table above (the two "near :…"
numbers had shifted after 45A).

## Notes for the owner (nothing changed for these; all outside the listed files)

1. **These are screen gates only.** `firestore.rules:478-480` lets any signed-in user
   read and write `equipmentControl/*`, including its `usageLogs`. A non-admin can no
   longer click Edit, Delete or Retire, but anyone with the app's Firebase session in a
   console could still write those documents directly. Fixing that is a rules change,
   which this phase forbade, so it is a candidate for a later phase.
2. **The "As a manager…" note on the retire form is now always shown.** The form is
   only reachable by admins, so `{isAdmin && (…)}` (:225) is always true. Harmless; the
   prompt said to keep the rest of the page as it is.
3. **Retire is still two separate writes:** `updateStatus('retired')`, then
   `updateEquipment({ notes })`. If the second write fails, the instrument is retired
   but the notes line is missing. Not changed.
4. **Non-admins opening `/retire` on already-retired equipment** still see the read-only
   "Equipment Already Retired" view (it comes before the admin check, as the prompt
   ordered). That view has no form, so nothing is exposed.
