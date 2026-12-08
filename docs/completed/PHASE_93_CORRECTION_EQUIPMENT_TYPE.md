# Phase 93 — Correction: equipment types by name + unique instruments

## Model and effort
**Claude Opus 5.5 · Effort: High**
Targeted edits to Phase 93's own files (stats module, view, one line in JobsPage, Phase 93's two test files). The
failure mode is silent — a wrong count looks like a right one — so the rules are exact and are proven with
hand-counted tests before the view changes. Stop (do not work around) if the gate facts do not match the disk, or if
the record-creation matching rule quoted below is not what the code does.

## Context for a fresh session
- Phase 93 RESULT: `docs/PHASE_93_RESULT.md` — BUILT; final 339 files / 6217 tests / 0 failed, tsc 0, build 0;
  HEAD `f158219`, branch `feature/trace-ui`; Phase 92 + 93 work uncommitted (owner ruling "B: proceed uncommitted").
- Owner's live check (screenshot, 2026-12-07 21:07): "Items per equipment type" = Universal Testing Machine 19,
  UTM - Crosshead Speed 7, UTM - Crosshead Displacement 5, Extensometer 1, **Type not set 116**. The owner says the
  UTM number is not true.
- Cause (planner, from the code; the live data was not read):
  - `src/utils/jobDashboardStats.ts:243-273` groups items by `equipmentTypeId` only; no id → "Type not set".
  - Only the Job form stores the id: `src/components/JobModal.tsx:1230-1240` `handleEquipmentTypeNameChange` sets
    `name`, then `equipmentTypeId` from `certificateNumberConfigService.getConfigByEquipmentName(value)`.
    Items converted from a service request carry the name only (`src/pages/PendingJobsPage.tsx:125-135`), and older
    items predate that code.
  - Record creation already handles this: `src/services/calibrationRecordService.ts:1577-1590` — comment "only
    JobModal's equipment-type name picker ever stores the id, so an item created any other way carries the name alone.
    Fall back to the active config whose name matches exactly." It calls `getConfigByEquipmentName(item.name)`.
  - `src/services/certificateNumberConfigService.ts:291-297` `getConfigByEquipmentName`: empty/blank → null;
    `configs = getActiveConfigs()` (ordered by name asc, `isActive == true`, :109-124);
    `name = String(equipmentName).trim()`; `configs.find((c) => c.name === name)` — exact, case-sensitive,
    config name NOT trimmed.
  - The planner's Phase 93 prompt did not carry this fallback over. That was the planner's error.
- Instrument identity already used elsewhere: `src/services/customerEquipmentHistory.ts` (pure module, header :4-8
  "Pure: no Firebase, no React"): `:138-140` `export function serialKeyOf(value)` = trimmed, upper-cased serial
  ('' when missing); `:173-174` owner key = `customerCode` trimmed, else `NAME:${customerName.trim().toUpperCase()}`;
  `:180-182` an empty serial is its own instrument.
- Current files (planner md5, Linux md5sum, after Phase 93):
    src/utils/jobDashboardStats.ts                              d62bcbbb0d155963622e0ee19a85c75d  283
    src/components/jobs/JobDashboardView.tsx                    136b0db54aea7e548ebcb4b23d66fedf  130
    src/pages/JobsPage.tsx                                      d813e85c6529ad6a71b02ac0df097126  421
    src/utils/__tests__/phase93JobDashboardStats.test.ts        57b51ba716a1490d24c1f7fecd25670a  262
    src/components/__tests__/phase93JobDashboardView.test.tsx   b2dfff62adb1876a2a4f46514aae086a  116
  Anchors: stats `:61-67` `JobDashboardInput` (`equipmentTypes: { id: string; name: string }[]` :65); `:48-59`
  `JobDashboardStats` (`totals` :49-53, `byEquipmentType: DashboardRow[]` :58); `:70-80` `DASHBOARD_LABELS`;
  `:89` `TYPE_NOT_SET_KEY`; `:243-273` section f. JobsPage `:51` `dashboardTypes` state type, `:74-75`
  `getAllConfigs().then((configs) => setDashboardTypes(configs.map(({ id, name }) => ({ id, name }))))`.
  View `:95-109` stat cards + excluded note; `:124-126` equipment-type section. Stats test `:30-31` fixture
  `item()` has `name: 'free text'` and no id; `:221-241` rule-f test expects "Type not set" 2.

### Owner rulings (2026-12-07 21:10)
1. Each equipment-type row shows BOTH numbers: items (calibrations in jobs, as now) and unique instruments.
2. An item without `equipmentTypeId` is matched by name exactly the way record creation does (above).
3. An item whose name matches no active type gets its own row, by the name as typed, so misspellings are visible.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_93_CORRECTION_EQUIPMENT_TYPE.md — this file (the Context section is the map; do not re-survey)
  - docs/PHASE_93_RESULT.md sections 5-9 only
  - src/utils/jobDashboardStats.ts — whole file
  - src/components/jobs/JobDashboardView.tsx — whole file
  - src/pages/JobsPage.tsx lines 45-80 only
  - src/utils/__tests__/phase93JobDashboardStats.test.ts and src/components/__tests__/phase93JobDashboardView.test.tsx
  - src/services/certificateNumberConfigService.ts lines 105-125 and 288-298 only
  - src/services/calibrationRecordService.ts lines 1576-1592 only
  - src/services/customerEquipmentHistory.ts lines 1-9, 136-141, 170-183 only

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected: branch feature/trace-ui at f158219; worktrees = main folder + .claude/worktrees/phase-75-email-code-login-5aad3b
(prunable, do NOT touch). The 7 Phase 92 files and the Phase 93 files are uncommitted on purpose — that is expected,
not a stop. A running dev server is fine; do not stop it.

## BASELINE — run only if the code changed since Phase 93
Previous RESULT: docs/PHASE_93_RESULT.md — final 339 files / 6217 tests, 0 failed, tsc exit 0.

    $since = (Get-Item docs\PHASE_93_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD = f158219 AND that list is empty: do NOT run the suite; say so and show the empty list.
Otherwise: report the list, then run npx vitest run --reporter=dot and npx tsc --noEmit once as the baseline.

## Task 1 — Gate (nothing else starts until this passes)
1. md5 (Get-FileHash -Algorithm MD5) + LF line count of the 5 files in Context equal the values there.
   A mismatch → report it and STOP.
2. Confirm every anchor in Context (stats, JobsPage, view, the two tests, certificateNumberConfigService :109-124 and
   :291-297, calibrationRecordService :1577-1590, customerEquipmentHistory :4-8, :138-140, :173-174, :180-182).
3. Confirm that customerEquipmentHistory.ts imports nothing from Firebase (its imports: '../types' and
   '../utils/dateUtils'; report dateUtils' imports too). If it does, do NOT import from it: copy serialKeyOf's
   one-line rule instead and say so.

## Task 2 — Stats module: src/utils/jobDashboardStats.ts (targeted edits)
a. Input: `equipmentTypes: { id: string; name: string; isActive: boolean }[]`.
b. Resolve each item of a COUNTED job (rule a unchanged) to ONE group, in this order:
   1. `equipmentTypeId` (string, trimmed) non-empty → group = that id; label = the type's name from equipmentTypes
      (active or not), else "Unknown type (<id>)" (unchanged).
   2. else name = `String(item.name ?? '').trim()`; if non-empty and the FIRST equipmentType with `isActive === true`
      whose `name === name` (exact, case-sensitive, type name NOT trimmed — the same rule as
      getConfigByEquipmentName; take equipmentTypes in the order given) exists → group = that type's id. Same row as
      items that carry the id.
   3. else name non-empty → group key `name:<name>`, label `<name> (name only)` (DASHBOARD_LABELS.nameOnly). Grouping
      is by the trimmed name exactly (case-sensitive), so spelling variants stay separate rows.
   4. else → "Type not set" (blank name and no id).
c. Each equipment-type row: `count` = items (as now) and NEW `instruments` = number of distinct instrument keys in that
   row. Instrument key = `<owner>\u0000<serialKeyOf(item.serialNumber)>`, owner = `customerCode` trimmed, else
   `NAME:` + `(customerName ?? '').trim().toUpperCase()`. An item with an empty serial key is its own instrument
   (never merged). Type: `EquipmentTypeDashboardRow extends DashboardRow { instruments: number }`.
d. Order: rows from steps 1-2 (count desc, then label), then name-only rows (count desc, then label), then
   "Type not set". Unchanged: `totals.totalItems` (all items of counted jobs).
e. NEW `totals.totalInstruments` = distinct instrument keys over ALL items of counted jobs (same key rule, so one
   physical unit calibrated as two types counts once here).
f. Update the header comment for rule f. Nothing else in the module changes (rules a-e, labels, other sections).

## Task 3 — Tests
a. phase93JobDashboardStats.test.ts: change ONLY what the new rule makes wrong (the input type needs `isActive`; the
   `item()` fixture's name 'free text' now lands in "free text (name only)" instead of "Type not set" — adjust those
   expected rows, or give the fixture a blank name where the test is about Type not set, whichever keeps the test's
   intent). List every changed line in the RESULT with the reason. No other test edited, none removed.
b. Add tests (hand-counted numbers written in the test): id wins over name; no id + exact active match → same row as the
   id items; inactive type with the same name → NOT matched (name-only row); case difference ("universal testing
   machine") → name-only row; surrounding spaces in the item name → matched; two types with the same name → first in
   input order; blank name + no id → Type not set; row order typed / name-only / Type not set; instruments: same
   customer + same serial in 3 jobs → count 3, instruments 1; serial differing only by case/spaces → 1 instrument;
   same serial at two customers → 2; empty serial ×2 → 2; unlinked customer keyed by name; totalInstruments counts a
   unit typed as two types once.
c. phase93JobDashboardView.test.tsx: add `instruments` / `totalInstruments` to its stats object only as the type needs,
   and add assertions for: the new stat card, "<n> items · <m> instruments" on an equipment-type row, a
   "(name only)" row, and the explanatory note (Task 4). No existing assertion removed or weakened.

## Task 4 — View + JobsPage
a. JobDashboardView.tsx: third stat card "Unique instruments" = totals.totalInstruments. Equipment-type section: each
   row prints "<count> items · <instruments> instruments" (bar width still from items). Under the heading one small
   note: "Items = calibrations in jobs. Instruments = unique customer + serial number (an item without a serial number
   counts as its own instrument). \"(name only)\" = the item's equipment name matches no active type in Certificate
   Number Manager." Other sections unchanged.
b. JobsPage.tsx — two lines only: the `dashboardTypes` state type gains `isActive: boolean`, and :75 maps
   `({ id, name, isActive })`. Nothing else in JobsPage changes.

## Task 5 — Final checks
    npx vitest run --reporter=dot ; $LASTEXITCODE     (whole suite — always)
    npx tsc --noEmit ; $LASTEXITCODE                  (always)
    npm run build ; $LASTEXITCODE                     (required — existing source files are edited)
Read only summaries. Any failure: list the files, run each alone once, report both; do not change them.

## Task 6 — Report
Write docs/PHASE_93_CORRECTION_RESULT.md: pre-work (HEAD, node.exe, dev-server path); baseline (carried with the empty
list, or run); Task 1 results (md5s, anchors, the import check); the resolution rule as implemented with the exact
labels; every changed line of the existing Phase 93 tests with its reason; full `git diff`-equivalent of the 5 files
against their Context md5 state (they are untracked or uncommitted — show a unified diff from a copy taken before
editing, saved OUTSIDE the repo, e.g. %TEMP%; delete nothing in the repo); md5 + lines after; final vitest / tsc /
build counts and exit codes; git status --short before and after (expected: no new paths except
docs/PHASE_93_CORRECTION_RESULT.md); anything in this prompt that was wrong.

## Constraints
  - Touch ONLY the 5 files in Context and docs/PHASE_93_CORRECTION_RESULT.md. Anything else, stop and ask.
  - Do NOT edit any test outside Phase 93's two files. In those two, change only what Task 3a allows.
  - Do NOT write to Firestore. Do NOT write equipmentTypeId back to any job (display-only fallback, like record creation).
  - Do NOT change certificateNumberConfigService, calibrationRecordService, customerEquipmentHistory, JobModal,
    PendingJobsPage. Do NOT hard-code any equipment type name.
  - Do NOT add dependencies. Do NOT commit, stash, reset, restore, checkout or deploy. Do NOT touch the phase-75
    worktree or any branch. Do NOT touch the 7 Phase 92 files.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. CORRECTION_RESULT shows: gate passed; vitest 0 failed, tsc 0, build 0; only the 5 files changed; every edit to the
   existing Phase 93 tests listed with its reason.
2. Planner Chrome check (dev server, read-only, new tab, nothing saved, tab closed): Jobs → Overview →
   "Items per equipment type": Universal Testing Machine and the other UTM types show higher item counts than before
   (19 / 7 / 5 / 1) with an instruments number beside each; "Type not set" much smaller than 116; any "(name only)"
   rows listed with their names; the item rows plus Type not set add up to the "Instrument items" card.
