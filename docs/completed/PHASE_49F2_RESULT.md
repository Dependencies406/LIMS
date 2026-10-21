# Phase 49F2 — Result: built, all tests pass

**Date:** 2026-10-10 · **Branch:** `feature/trace-ui` · **HEAD:** 53d04b2 · Nothing committed or deployed.

All five tasks are built. The full suite passes (2793 tests, 0 failing) and tsc reports 0 errors. The
Task 1 gate was green before any screen work started. The 49F gate (`phase49fNoDirectionsGate.test.ts`)
is green and unedited: same SHA-256 before and after. No existing test was edited. One deviation from the
prompt (override fields save on blur, not per keystroke) is listed under "Things in the prompt that proved
wrong", together with the Task 2c finding.

---

## Pre-work output

| Check | Result |
|---|---|
| Working directory | `C:\Users\seela\Desktop\LIMS-New` |
| `git merge-base --is-ancestor 53d04b2 HEAD` | exit 0 (passes) |
| `docs/completed/PHASE_49F_RESULT.md` | present |
| `git branch` | `* feature/trace-ui` (also: feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git worktree list` | one worktree only: `C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]` |
| `git status --short` line count | 133 before. 141 after the code, 142 with this report. The 9 new entries: 6 new files (`DirectionPanel.tsx` and 5 test files), 2 tracked files modified for the first time (`draftRecovery.ts`, `useDraftAutosave.ts`; their whole diff against HEAD is this phase's change), and this report. Every other source file changed here was already `M` before 49F2. |
| node.exe processes | **The dev server is running from this folder:** PID 9104 `npm run dev`, PID 17072 `node …\LIMS-New\node_modules\.bin\..\vite\bin\vite.js`. The other node processes are the PDF MCP server (`@modelcontextprotocol/server-pdf --stdio`, PIDs 14676, 29000, 26692, 37532, 25692, 36336). I did not start or stop anything. |

## Baselines

| | Before | After |
|---|---|---|
| `npm test` (vitest run) | 146 files / 2754 tests, all passing | 151 files / **2793 tests, 0 failing** |
| `npx tsc --noEmit` errors | 0 | **0** |

The counts reconcile exactly: 2754 + 4 (`phase49f2EmptyDirection`) + 7 (`phase49f2HookDirection`) + 10
(`phase49f2BuilderDirections`) + 8 (`phase49f2AutosaveDirections`) + 10 (`phase49f2RecordEntryDirections`) =
2793. No generated test case was added this time.

**Dev server check (limited).** The running Vite server compiles every changed file (each one is served
with HTTP 200), and `RecordEntryPage.tsx` and `RecorderTemplateBuilderPage.tsx` both load as modules in the
browser with no console errors. The app sends the browser to `/login`. I did not sign in to the owner's
account, so **no screen was checked in a browser**. The owner checks below cover that.

## Task 1 gate result

| When | Result |
|---|---|
| After Task 1 (before any builder or page change) | `phase49f2EmptyDirection` 4/4, `phase49f2HookDirection` 7/7, `phase49fNoDirectionsGate` 14/14, `phase49fDirections` 46/46 |
| After all 49F2 changes | full suite 2793/2793 |
| 49F gate file SHA-256 | `579a3a1748167bf5f82f636b956e488ae989db90bc4455f57f7852df9815a4be`, the same as 49F recorded (`579A3A17…15A4BE`): **unedited** |

What the Task 1 tests pin:
- **F5:** a ticked direction whose rows are all blank is refused with exactly `["Tension: no calibration point entered."]`. Its summary is not evaluated: the test template has a `col_max` summary field, which would otherwise add a second issue. If Tension has points and Compression has none, only `"Compression: no calibration point entered."` is reported. A direction with one point (between blank rows) commits. An empty direction that is **not** ticked is not checked (F4).
- **Hook:** without the new parameters, the hook gives exactly what `recalculateRecord` gives with no direction argument (REPORT_TO_N, UUC_RES, REC_* and ENV_TEMP all in play). On a direction template it still gives the pre-49F2 error `'DIR_IS_T' is not a direction in this template.` With `currentDirection` 'C' and key 'T,C': DIR_IS_C = 1, DIR_IS_T = 0, and `1 if DIR_IS_T == 1 else 2` = 2. With 'T': 1. The result matches `recalculateRecord(..., { directionIds: ['T','C'], current: 'C' })`. Re-rendering with the same strings keeps `handleRowsChange` stable (freeze class).

## Files changed (file:line, one-line reason)

| File:line | Reason |
|---|---|
| `src/services/calibrationRecordService.ts:366-367` | doc comment: F5 |
| `src/services/calibrationRecordService.ts:424-429` | F5: an enabled direction with 0 non-empty rows adds `"<label>: no calibration point entered."` and is not evaluated (`continue`) |
| `src/modules/recorder/hooks/useLiveRecalculation.ts:201-209` | two optional primitive parameters, `directionIdsKey` and `currentDirection` |
| `src/modules/recorder/hooks/useLiveRecalculation.ts:236-238` | `{ directionIds, current }` built **inside** `recalc`, only when `currentDirection` is set (otherwise `undefined`, as before) |
| `src/modules/recorder/hooks/useLiveRecalculation.ts:248` | both added to `recalc`'s deps |
| `src/services/draftRecovery.ts:16-20, :34` | `LocalDraftBackup.directions?` |
| `src/services/draftRecovery.ts:45-52` | `saveLocalDraftBackup(..., directions?)`: written only when given, so the backup without directions has the same keys as before |
| `src/services/draftRecovery.ts:70` | a backup whose `directions` is not a map of `{ rows: [] }` objects is ignored |
| `src/services/draftRecovery.ts:86-102` | `localBackupDiffersFromServer(..., serverDirections?)`: compares directions only when given, with sorted keys |
| `src/services/draftRecovery.ts:105-124` | `isDirectionsMap`, `sortedJson` helpers |
| `src/modules/recorder/hooks/useDraftAutosave.ts:48-54` | `UseDraftAutosaveOptions.directions?` |
| `src/modules/recorder/hooks/useDraftAutosave.ts:88-103` | `findRecoverableDraft(..., storage?, serverDirections?)` |
| `src/modules/recorder/hooks/useDraftAutosave.ts:123, :125, :132, :148` | directions in the local backup, the change snapshot, the server save and the deps, only when given. Without them, the payload and snapshot are exactly `{ rows, environment }` |
| `src/pages/RecorderTemplateBuilderPage.tsx:71, :95` | `TemplateDirection` import; `'directions'` in `EditableTemplate` |
| `src/pages/RecorderTemplateBuilderPage.tsx:629-631` | load normalises `directions` to `[]`. Save (`:893`, unchanged) spreads the draft, so `directions` reaches `updateTemplate` (tested through the store) |
| `src/pages/RecorderTemplateBuilderPage.tsx:2479-2555` | Settings: the **Directions** card directly below Record inputs: ID (upper-cased), Label, "Turned on by" (checkbox record inputs only; a stale id stays visible in red), `DIR_IS_<ID>` in grey, Delete, "+ Add direction" |
| `src/pages/RecorderTemplateBuilderPage.tsx:2839-2846` | Test Data: preview-direction state; falls back to the first direction |
| `src/pages/RecorderTemplateBuilderPage.tsx:2900-2904` | Test Data: `DIR_IS_*` into the inline env (1 for the chosen direction, 0 for the rest) |
| `src/pages/RecorderTemplateBuilderPage.tsx:2997-3008` | Test Data: the "Preview as direction" select, only when the template has directions |
| `src/modules/recorder/components/DirectionPanel.tsx` (new, 437 lines) | one direction's panel: heading; Reporting unit (`:257-270`); Resolution / Unit overrides with "Job: …" placeholders, read-only frozen values once committed (`:274-306`); REPORT_TO_N hint and column-unit mismatch for its own unit; Jump to; its own RecordingGrid, keyed with the direction id (`:344`); View calculation with its own env (`:199-240`); the three warning lists; Add/Delete row. Its own `useLiveRecalculation` with string inputs (`:145-158`). One primitive-keyed effect re-runs recalculation (`:164-167`). The handle `getLatestRows` / `handleEnvironmentChange` / `updateHeaders` (`:51-59, :169-173`) |
| `src/pages/RecordEntryPage.tsx:61-67, :69` | imports (`enabledDirections`, `directionIds`, `DirectionPanel`, `RecordDirectionData`) |
| `src/pages/RecordEntryPage.tsx:118-119` | `EMPTY_DIRECTION`: one shared `{ rows: [] }`, so a panel's rows keep their identity |
| `src/pages/RecordEntryPage.tsx:226-237` | page state: the whole `directions` map, a ref mirroring it, the panel handle map, the Restore remount counter |
| `src/pages/RecordEntryPage.tsx:315-330` | load: seeds the map; the recovery check passes the server's directions **only** for a direction template |
| `src/pages/RecordEntryPage.tsx:405-409` | `hasDirections` and the `'T,C'` key |
| `src/pages/RecordEntryPage.tsx:563-566` | autosave gets `directions` only for a direction template |
| `src/pages/RecordEntryPage.tsx:630` | Save Draft: `directions` with each panel's `getLatestRows()` merged in (no-direction call unchanged) |
| `src/pages/RecordEntryPage.tsx:676-677` | an environment change re-runs every shown panel too |
| `src/pages/RecordEntryPage.tsx:680-716` | `latestDirections()` and `handleDirectionPatch` (local merge; a field patched to `undefined` is removed; `persist` saves the whole map now) |
| `src/pages/RecordEntryPage.tsx:732-748` | ticking or unticking a direction's box: the hidden panel hands over its latest rows, and the map is saved in the **same** call as the ticks (as 49E does for rounds) |
| `src/pages/RecordEntryPage.tsx:790-791` | a page-level column-unit change updates every shown panel's grid in place |
| `src/pages/RecordEntryPage.tsx:817-835` | which panels show: ticked directions on a draft; directions present in `record.directions` otherwise; the `enabledBy` labels; `noDirectionTicked` |
| `src/pages/RecordEntryPage.tsx:879-884` | Restore puts the backup's directions back and remounts the panel grids |
| `src/pages/RecordEntryPage.tsx:897, :904` | Commit: sends `directions` with the latest rows merged in; reloads the map after commit |
| `src/pages/RecordEntryPage.tsx:1106-1125, :1160, :1167` | page-level Reporting unit, REPORT_TO_N hint and column-unit mismatch hidden on a direction template |
| `src/pages/RecordEntryPage.tsx:1176-1222` | the panels, or "Tick a direction above (…) to start entering points." |
| `src/pages/RecordEntryPage.tsx:1224-1413` | the single grid and everything that belongs to it (Jump to, grid, View calculation, warnings, Add/Delete row) wrapped in `!hasDirections`. **Only re-indented, no other change** |
| `src/pages/RecordEntryPage.tsx:1445-1454` | Commit disabled on a direction template with no direction ticked, title "Tick at least one direction" (after the permission title, before the environment title) |
| `src/services/__tests__/phase49f2EmptyDirection.test.ts` (new) | Task 1: F5, 4 tests |
| `src/modules/recorder/hooks/__tests__/phase49f2HookDirection.test.tsx` (new) | Task 1: hook parameters, 7 tests |
| `src/pages/__tests__/phase49f2BuilderDirections.test.tsx` (new) | Task 2: Directions card add / edit / delete / options / load / old doc → `[]`; Save carries directions; Verify sees an unsaved direction; Test Data select. 10 tests |
| `src/modules/recorder/hooks/__tests__/phase49f2AutosaveDirections.test.tsx` (new) | Task 4a: autosave and backup with directions; byte-identical without; recovery comparison (key order ignored); malformed backup ignored. 8 tests |
| `src/pages/__tests__/phase49f2RecordEntryDirections.test.tsx` (new) | Tasks 3/4: the REAL page over the fake Firestore (only TREB, auth, permissions and the PDF button stood in for). 10 tests, list below |
| `docs/PHASE_49F2_RESULT.md` (new) | this report |

Record page tests: a no-direction template renders the page-level grid and no panel, and Commit has no
direction title. With directions: no box ticked shows no grid, the message and a disabled Commit ("Tick at least
one direction"). One panel per ticked box, in template order. The formula gives 1 in Tension and 2 in
Compression. Unticking hides the panel and keeps its rows in the **saved** map; ticking again mounts the grid
with them. A unit change in Tension saves only `directions.T.reportUnit` (not C, not the record level). The
placeholders read "Job: 0.01" / "Job: kN". An override saved on blur reaches only its direction. A committed
record shows only its committed direction, read-only, with frozen 0.01 / kN. Restore puts the backup's
direction rows into the grid.

Not touched: `firestore.rules`, any PDF file, `JobModal.tsx`, `recordCalculationTrace.ts`, the formula
engine files, `RecordingGrid.tsx` (read only), `recordEnvironment.ts`, `recordRecalculation.ts`, any existing
test, any dependency, the dev server, Firestore.

### Freeze-class rules (Task 3)
- Hook inputs: `template` (page state), `data.rows` (identity changes only on a patch), `environment` (page state), the panel's own grid ref, `standardsById` (memoised on the page), `standardOptions` (page state), and strings: the reporting unit, both UUC values, the ticks, `'T,C'` and the id.
- The panel's one effect is keyed on four strings. It only re-runs recalculation, which writes the hook's own result state, exactly like the page's three existing effects. No effect writes page state.
- The grid key includes the direction id. An unticked panel unmounts; its data stays in the map.
- Everything is read-only unless the status is `draft` (`isReadOnly` comes from the page; `handleDirectionPatch` also refuses anything but a draft).

## Things in the prompt that proved wrong

1. **Task 2c: there is no spot where the builder checks a single formula as it is typed.** I searched every
   `validateExpression` / `validateColumnFormulas` / `TemplateShape` call. The builder checks formulas only when
   **Verify** is pressed: `handleVerify` (`RecorderTemplateBuilderPage.tsx:664-671`) → `verifyTemplate` →
   `buildTemplateShape` (`src/services/recorderTemplateValidation.ts:288-302`). That shape **already** carries
   `directionIds` (`:301`, added in 49F). What was missing was Task 2a: Verify reads `{ ...original, ...draft }`,
   so before 2a it saw only the *saved* directions. Now it sees a direction as soon as it is added. A test proves
   it: `DIR_IS_T` is an issue before T is added and passes after, without saving. So 49F's note "the formula
   bar's `TemplateShape` needs `directionIds`" was wrong too. While typing, the formula box has only
   suggestion aids: `FormulaSuggestPopup` (`src/services/formulaSuggestions.ts:80`, `SuggestionsTemplate`) and
   `FormulaVariableDisclosure` (`src/services/formulaVariableList.ts`). They list names and check nothing. They
   don't know REC_* either. DIR_IS_ entries there are out of scope ("variable-list entries for DIR_IS_").
   The Test Data mockup's own shape (`recorderTemplateMockup.ts:108`) has no `directionIds` and needs none: it
   keeps only the evaluation order (`:206`) and drops the validator's issues.
2. **"A unit or override change saves at once."** A reporting-unit change saves at once. A Resolution / Unit
   override is a text box, and saving per keystroke would be one Firestore transaction per key. So it updates
   locally per keystroke (the panel recalculates live) and **saves on blur**, the same rule 49D uses for
   record-input text fields. Autosave would also pick it up within 1.5 s. Tell me if you want per-keystroke saving.
3. **Not in the hide list, but it had to move:** the amber "formulas use REPORT_TO_N, but no reporting unit is
   set" hint (`RecordEntryPage.tsx:1160`). It depends on the reporting unit, so on a direction template it is
   now inside each panel, naming the direction.
4. **"UUC for a panel = `effectiveDirectionUuc(jobItem, directionData)`":** the function takes
   `{ uucResolution, uucUnit }`, not the Job item. The panel maps `item.resolution` / `item.unit` onto it, as
   the 49F contract example does.
5. Line references: all checked and accurate (RecordEntryPage 1366 lines and every cited line, hook `:236`,
   autosave `:94-130`, draftRecovery 83 lines, builder `:89-94`, `~:609-630`, `:893`, the Settings and Test
   Data ranges, `calibrationRecordService.ts:373-463`).

## Choices the owner should know about

1. **Test Data runs on Evaluate.** The harness has always evaluated only when **Evaluate** is pressed. So in
   owner check 1, choose T, press Evaluate (1), choose C, press Evaluate (2). The select starts on the first
   direction, so a preview always has exactly one `DIR_IS_*` at 1.
2. **Commit-button title order:** no permission → "Tick at least one direction" → environment not complete.
   In owner check 4 the environment temperature must be filled in, or the button stays disabled for that
   reason once TENS is ticked.
3. **A ticked direction with no data yet** (no entry in the map) shows one blank row, as the page-level grid
   does for an empty record.
4. **View calculation in a panel** builds its trace with that direction's rows, reporting unit, UUC values and
   `DIR_IS_*`. The trace code is a copy of the page's own `handleViewCalculation`, so the no-direction path is
   untouched. A future fix to one must be made in both.
5. **Draft recovery compares directions with sorted keys.** A map read back from Firestore need not keep the
   key order it was written with, and a mere reorder must not offer a false "Restore". Rows and environment are
   still compared exactly as before.
6. **Possible existing gap, not changed and not verified in a browser:** for a template **without**
   directions, Restore puts the rows into page state and recalculation, but RecordingGrid reads `rows` only at
   mount and its key does not change on Restore. So the input cells may keep showing the old values until a
   reload. Panels avoid this with a remount counter. I left the no-direction path alone, as the prompt requires.
   Worth one check: type, close the tab mid-debounce, reopen, press Restore.
7. Not built, as the prompt says: F_N and the residual-zero row (49G), certificates per direction, per-direction
   column units, trimming a direction's rows on load, help text and variable-list entries for DIR_IS_.

## Owner checks (unchanged from the prompt)

`docs/PHASE_49F2_RESULT.md` shows tests = baseline + new tests, 0 failing, existing tests
unedited (49F gate included), and tsc 0 errors. Then the owner checks on the dev server.
**Do not commit a record with complete data. A successful commit takes a real certificate
number.**
1. **Template builder → template "test":**
   - In Record inputs, make sure there are two checkboxes: `TENS` "Tension performed" and
     `COMP` "Compression performed".
   - In the Directions card, add `T` "Tension" turned on by TENS, and `C` "Compression"
     turned on by COMP.
   - Add a formula column `1 if DIR_IS_T == 1 else 2`. Press **Verify**: no issues.
   - In Test Data, "Preview as direction" T gives **1** and C gives **2**. Publish.
2. Open a **new** record for a Compression Testing Machine item. No grid shows until a box is
   ticked. Tick TENS and the Tension panel appears. Tick COMP and a second panel appears.
   - Each panel has its own Reporting unit, and its Resolution placeholder shows the Job value.
   - Type 2 rows in Tension and 3 rows in Compression. The formula column shows 1 in
     Tension and 2 in Compression.
3. Untick COMP: its panel disappears. Tick it again: its 3 rows are back. Reload the page: both
   directions' rows are still there.
4. Untick both boxes: Commit is disabled with "Tick at least one direction". Tick TENS, then
   clear every value in its rows so they are blank (keep COMP unticked). Press Commit: it is
   refused, and the list includes **"Tension: no calibration point entered."**
5. Open an existing record from a template without directions: it looks and calculates as
   before.
