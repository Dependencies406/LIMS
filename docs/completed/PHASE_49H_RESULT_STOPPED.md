# Phase 49H Result — STOPPED before Task 1 (two prompt facts wrong)

Date: 2026-10-10. Nothing from 49H is in the tree: two probes were made and reverted, and the
suite was re-run green afterwards.

## Pre-work
- `git branch`: `feature/trace-ui` (also listed: feature/analysis-module, feature/calculation-trace,
  feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145,
  recovery/20251128-115142)
- `git worktree list`: one worktree, `C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]`
- `git status --short | Measure-Object -Line`: 158
- node processes: only `@modelcontextprotocol/server-pdf` (6 processes, npm-cache). No dev server
  is running. Nothing runs from LIMS-New-Backup.
- Baseline: `vitest run` 157 files / 2907 tests passed. `tsc --noEmit` 0 errors. Matches the prompt.

## Why it stopped
The prompt says: STOP if an existing test fails; do not modify existing tests.

### 1. H2 ("no instrument = commit refused") fails 99 existing tests
Probe: one line in `commitRecord`, right after `requiredRoundIndexes` — push an issue when
`requiredRounds.length > 0` and no `environmentInstrumentId`. Result: **11 files failed, 99 tests
failed, 2808 passed**:

| Failed | File |
|---|---|
| 39 | src/services/__tests__/calibrationRecordService.test.ts |
| 15 | src/services/__tests__/phase49fDirections.test.ts |
| 13 | src/services/__tests__/phase49g2DirectionInputs.test.ts |
| 7 | src/services/__tests__/phase49dRecordInputs.test.ts |
| 7 | src/services/__tests__/phase49eEnvironmentRounds.test.ts |
| 6 | src/services/__tests__/phase49fNoDirectionsGate.test.ts |
| 4 | src/services/__tests__/phase49f2EmptyDirection.test.ts |
| 3 | src/services/__tests__/phase49bRecordUucVariables.test.ts |
| 3 | src/services/__tests__/phase49gSummaryInRowFormulas.test.ts |
| 1 | src/pages/__tests__/phase49f2RecordEntryDirections.test.tsx |
| 1 | src/pages/__tests__/phase49g2RecordDirectionInputs.test.tsx |

Every one of these commits a draft whose template has `roundCount >= 1` and no thermometer. The
prompt does not account for them. H2 cannot be built without changing these tests' fixtures.

### 2. The prompt's claim about snapshot tests is wrong
The prompt says existing snapshot tests "check single fields, not the exact key set". False:
`phase49fNoDirectionsGate.test.ts:332-370` checks the whole stored committed record with
`toEqual`, including the exact standard snapshot (`:347-361`). Probe: add only
`equipmentName: equipment.name` to `toStandardSnapshot`. Result: 1 failure, "writes exactly these
fields: evaluated rows (blank row dropped), summary, snapshots". So `equipmentName` (always set)
breaks it even with H2 left out.

## Owner ruling needed
**Option A (recommended):** allow fixture-only edits in the 11 files: seed one `TMP` equipment and
set `environmentInstrumentId` in each file's shared draft-setup helper. Allow the 49F gate's exact
expectations to gain `equipmentName`, `environmentInstrumentId` and `environmentInstrument`. No
other assertion changes.

**Option B:** make H2 apply only to templates that opt in (a new template flag). Existing tests stay
as they are, but H2 gets weaker and the template builder changes, which is outside this phase.

## Gaps found (not blocking; for the planner)
- **Same range used twice:** one device used with two equations that have the same range, e.g.
  separate tension and compression equations for 0–200 kN (directions, 49F). H5 as written prints
  "0–200 kN, 0–200 kN". Proposal: drop repeated range text.
- **Mixed units:** "smallest first" is unclear when two equations of one device have different
  `outputUnit`s (N and kN). Proposal: sort by number only when the units match; otherwise keep the
  equation-id order.
- **Not-found instrument with no required rounds:** the prompt does not say what happens. Proposal:
  refuse (fail closed), because the technician made the choice.
- **Commit button:** `RecordEntryPage.tsx:1445` disables Commit until every required temperature is
  filled (`environmentReady`). Owner check 3 works only after the temperatures are typed. This is
  not wrong, but the check should say so.

## Facts checked and correct
Snapshot type `types/index.ts:791-836`; `CalibrationRecord` `:1263`; `EquipmentRecord` `:1425-1466`;
`toStandardSnapshot` `:349-390`; `mapEquipment` `:40-86`; `EquipmentInput` `:148-173`;
`updateEquipment` `:278-288`; `getAllEquipment` `:228`; firestore.rules `:366-375` and `:501-502`
(no field lists, so no rules change); `updateDraftRecord` `:959-996`; commit pre-read
`:1020-1042`; environment checks `:1107-1125`; transaction standard check `:1130-1137`; commit
write `:1256-1288`; createRevision copy `:1512-1535`; detail page save `:259-285`, text fields
`:302-308`, Capacity FieldRow `:554`; RecordEntryPage blocks `:1075-1092`. The record read
converter is `:532-595` (the prompt said `:540-568`; the snapshot part is `:557-569`).

## Test counts
Before: 157 / 2907, tsc 0. After (probes reverted): 157 / 2907, tsc 0. No files changed except
this one.
