# Phase 49F2: Directions, part 2: template editor and per-direction grids

## Model and effort
**Claude Opus 5.5 · Effort: High**
This is screen work on top of the 49F engine, which is settled and tested. The risks are a
re-render loop (the freeze class), data typed in one direction ending up in the other, and
breaking the record page for templates **without** directions. Effort stays High. STOP if
the 49F gate test (`phase49fNoDirectionsGate.test.ts`) or any other existing test fails, or if
a needed change touches a file not named here, `firestore.rules` or any PDF file.

## Context for a fresh session
Read `docs/completed/PHASE_49F_RESULT.md` first, especially "What 49F2 must know". That
section is the contract: the signatures, the save rule (updateDraftRecord replaces the whole
`directions` map) and the per-direction recalculation call. Verified by the planner on
2026-10-10, branch feature/trace-ui, HEAD 53d04b2 plus uncommitted work:

- **Record page** `src/pages/RecordEntryPage.tsx` (1366 lines). Today there is one grid for
  the whole record:
  - `gridRef` (`:215`), `rows` state (`:216`), and UUC from the live Job item while the record
    is a draft, else from contextSnapshot (`:342-353`).
  - `useLiveRecalculation` (`:374-385`), `handleViewCalculation` with traceRecord and an
    inline `environmentToEnvMap` (`:474-515`), `useDraftAutosave` with rows and environment
    (`:523-528`), `handleSaveDraft` (`:582`), `handleReportUnitChange` (`:615`),
    `handleRecordInputChange` (`:643-660`), `handleCommit` (`:766-790`).
  - JSX: EnvironmentBlock `:959`, Reporting unit `:983`, column-unit selects `:1009`,
    column-unit mismatch `:1040`, "Jump to" `:1059`, `<RecordingGrid>` `:1074`,
    View calculation `:1131`, standard warnings `:1153`, missing constants `:1177`,
    conversion failures `:1196`, Add/Delete row through `:1231`, Commit button `:1266-1268`.
- **Hook** `src/modules/recorder/hooks/useLiveRecalculation.ts:165-264`. Its parameters are
  primitives on purpose (freeze class, `docs/reference/BUG_REPORT_RECORD_LOAD_FREEZE.md`). `recalc`
  deps are at `~:236`.
- **Autosave** `src/modules/recorder/hooks/useDraftAutosave.ts:94-130`. It saves `{ rows,
  environment }` and writes a local backup (`saveLocalDraftBackup`). `src/services/draftRecovery.ts`
  (83 lines) backs up and compares rows and environment only.
- **Builder** `src/pages/RecorderTemplateBuilderPage.tsx`: `EditableTemplate` (`:89-94`), load
  (`~:609-630`), Save spreads the whole draft into `updateTemplate` (`:893`). Settings cards:
  Environment rounds `~:2311-2400`, Record inputs `~:2401-2470`. Test Data preview state
  `~:2750-2760`, inline env built `~:2795-2812`, REC_ checkboxes `~:2895-2900`.
- **Commit service:** `evaluateDirectionsForCommit` (`calibrationRecordService.ts:373-463`).

**Owner decisions:**
- F1–F4 from 49F stand (one record and one certificate; per-direction unit, points, resolution
  and UUC unit; Job value as default with a per-direction override; an unticked direction keeps
  its draft rows but is not committed).
- **F5 (2026-10-10):** a ticked direction with no calibration point entered must not commit.
  Message: `"<label>: no calibration point entered."`

**Design (planner's decision, follow it):**
- **No-direction templates:** the record page renders exactly as today. Put all new UI behind
  `template.directions?.length > 0`.
- **New component `src/modules/recorder/components/DirectionPanel.tsx`.** The page renders one
  for each direction that is ticked (template order). On a committed record, it renders one
  for each direction present in `record.directions`. Each panel holds:
  - a heading with the direction label;
  - a Reporting unit select (same FORCE_UNITS list as today);
  - Resolution and Unit text inputs. Each placeholder shows the Job value, e.g.
    "Job: 0.01". Blank means use the Job value. Read-only on a committed record, where they show
    the frozen values;
  - its own "Jump to", RecordingGrid (own ref, rows = that direction's rows,
    conversionSnapshots = that direction's), View calculation, the three warning lists, the
    column-unit mismatch warning (using that direction's reporting unit), and Add/Delete row.
- **Each panel runs its own `useLiveRecalculation`.** Add two optional primitive parameters
  to the hook: `directionIdsKey` (e.g. 'T,C') and `currentDirection` (e.g. 'T'). When
  `currentDirection` is set, build `{ directionIds, current }` INSIDE `recalc` and pass it to
  recalculateRecord. When not set, the hook behaves exactly as today. UUC for a panel =
  `effectiveDirectionUuc(jobItem, directionData)` while draft, or the direction's frozen values
  once committed. Pass them as strings.
- **The page keeps the whole `directions` map in state.** A panel reports its rows, unit or
  override changes through one callback `(directionId, patch)`. The page merges locally
  (`{ ...directions, [id]: { ...directions[id], ...patch } }`). A unit or override change
  saves at once through updateDraftRecord, as handleReportUnitChange does today. Rows go
  through autosave.
- **Each panel exposes `getLatestRows()` by ref.** The page uses it in Save Draft and Commit,
  the same way it uses `liveRecalc.getLatestRows()` today.
- **On a direction template, hide the page-level** Reporting unit select, grid, Jump to,
  View calculation, warnings and Add/Delete row. Keep record inputs, environment and the
  column-unit selects at page level. With no direction ticked, show:
  "Tick a direction above (<labels of the enabledBy boxes>) to start entering points."
- **Commit button:** on a direction template with no direction ticked, it is disabled with the
  title "Tick at least one direction".
- **Autosave and draft backup:** add an optional `directions` to useDraftAutosave and
  draftRecovery. When present, it is part of the snapshot, the save, the local backup and the
  recover comparison, and Restore puts it back. When absent, the behaviour is byte-identical.

## Prompt
```
Read first:
  - CLAUDE.md
  - docs/PHASE_49F2_PROMPT_DIRECTIONS_SCREENS.md — this file
  - docs/completed/PHASE_49F_RESULT.md — "What 49F2 must know" is the contract
  - src/pages/RecordEntryPage.tsx (the lines listed in Context)
  - src/modules/recorder/hooks/useLiveRecalculation.ts, useDraftAutosave.ts
  - src/services/draftRecovery.ts
  - src/services/recordEnvironment.ts (:140-220), src/services/recordRecalculation.ts
  - src/services/calibrationRecordService.ts (:373-463 evaluateDirectionsForCommit)
  - src/pages/RecorderTemplateBuilderPage.tsx (the lines listed in Context)
  - src/modules/recorder/components/RecordingGrid.tsx — props and handle ONLY; do not edit it

## STOP GATE: FIRST, BEFORE ANYTHING ELSE
Run ONLY in Claude Code on the owner's PC, in C:\Users\seela\Desktop\LIMS-New. STOP,
change nothing, and reply "Wrong copy: run this in Claude Code on the PC folder
C:\Users\seela\Desktop\LIMS-New" if:
  - the working directory differs;
  - `git merge-base --is-ancestor 53d04b2 HEAD` fails;
  - docs/completed/PHASE_49F_RESULT.md is missing.
NEVER suggest or run commit, push, pull, clone, stash, branch checkout/switch, `git rm`,
a move to a cloud session, or any deploy. Do not touch Firestore. Work only in this folder.

## MANDATORY PRE-WORK
    git branch
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Expected branch: feature/trace-ui. The tree is NOT clean, and that is expected. Record the
baselines: `npm test` (49F left 2754, 0 failing) and the error count of `npx tsc --noEmit`
(expected 0).

## Task 1 (GATE): empty-direction rule and the hook
  a. F5: in evaluateDirectionsForCommit, an enabled direction whose non-empty row count is 0
     adds the issue "<label>: no calibration point entered." Do not evaluate its summary in
     that case.
  b. Add the two optional hook parameters as designed.
  c. New tests: F5 refused with the message, and a direction with one point is not refused by
     F5. The hook without the new parameters recalculates exactly as before. With
     currentDirection 'C', DIR_IS_C = 1 and DIR_IS_T = 0.
  Nothing else starts until these pass and the 49F gate is still green.

## Task 2: Builder
  a. EditableTemplate includes `directions`, normalised to [] on load. Save already spreads
     the draft. Confirm it reaches updateTemplate.
  b. Settings: a "Directions" card directly below "Record inputs", styled like it. One row per
     direction: ID, Label, "Turned on by" (a select of the template's checkbox record inputs),
     and delete. Plus "+ Add direction". Show `DIR_IS_<ID>` in grey on each row, as the Record
     inputs card shows REC_<ID>.
  c. Wherever the builder checks a single formula as it is typed, the shape must include the
     direction ids, or DIR_IS_* shows as unknown. Find that spot and report it with file:line.
  d. Test Data: when the template has directions, a "Preview as direction" select feeds DIR_IS_*
     (1 for the chosen one, 0 for the rest) into the inline env.

## Task 3: Record page and DirectionPanel
Build DirectionPanel and wire it in as designed. Freeze-class rules:
  - Hook inputs are primitives or memoised values.
  - No useEffect writes state from derived values.
  - The grid key includes the direction id.
  - Ticking or unticking a direction box shows or hides its panel. The data stays in the map.
  - Read-only on any status other than draft.

## Task 4: Autosave, backup, commit and save wiring
  a. Optional `directions` in useDraftAutosave and draftRecovery, as designed.
  b. Save Draft and Commit send `directions` with each panel's getLatestRows() merged in,
     plus environment and recordInputs, as today.
  c. Commit button rule for no direction ticked.

## Task 5: Tests (NEW files only) and report
Cover at least: the builder Directions card adds, edits and deletes, and Save carries
directions; the Test Data direction select changes DIR_IS_*; the record page with a
no-direction template renders the page-level grid and no panel; a direction template shows one
panel per ticked box; unticking hides the panel and keeps its rows in the saved map; a unit
change in one panel saves only that direction's unit; the override placeholder shows the Job
value; autosave with directions saves and backs them up; Commit is disabled with no direction
ticked.
Write docs/PHASE_49F2_RESULT.md with: pre-work output; tests and tsc errors before and after;
the Task 1 gate result; every file changed with file:line and a one-line reason; anything in
this prompt that proved wrong; and the owner's checks below, unchanged.

## Constraints
  - Touch ONLY the files named in "Read first" (RecordingGrid.tsx read-only), plus the new
    DirectionPanel.tsx, new test files and docs/PHASE_49F2_RESULT.md. Anything else: stop and ask.
  - Do NOT touch firestore.rules, any PDF file, JobModal.tsx, recordCalculationTrace.ts
    (traceRecord already takes an env), or the formula engine files.
  - Not in this phase: F_N in row formulas and the residual-zero row (49G), certificate
    printing per direction (Stage 3), per-direction column display units, unit-conversion fixes,
    load-time trimming of a direction's rows, help text or variable-list entries for DIR_IS_.
  - Do NOT modify existing tests. If one fails, STOP and report it with the reason.
  - Do NOT add dependencies. Do not start or stop the dev server.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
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
