# Phase 50C correction — Run 50C with the test fixtures brought up to the new commit rule

## Model and effort
**Claude Opus 5.5 · Effort: High**
This run is the whole of Phase 50C plus one narrow, owner-approved exception: existing test fixtures may
be edited. The risk is that a fixture edit hides a real regression. Every edit to an existing test must be
one of the two kinds allowed below, and every one must appear in the RESULT. Stop if any existing test
needs any other kind of change.

## Context for a fresh session
- The spec: `docs/PHASE_50C_PROMPT_FREEZE_JOB_ITEM_AT_COMMIT.md` (decisions D1–D7, Tasks 1–3). Do every
  task there, except where this file changes it.
- Why that run stopped: `docs/PHASE_50C_RESULT.md`.
  - Gate 1a passed: no rule constrains `contextSnapshot` (`firestore.rules:363-376`).
  - Problem A: every Job item fixture that existing commit tests use has a blank certificate number and no
    calibration date, so D5/D6 would refuse them. The list is in §3.
  - Problem B: three exact-shape assertions on `contextSnapshot.item` would fail on the two new keys.
- **Corrections to the 50C prompt (it was wrong):**
  - The Job item type is `Equipment` at `src/types/index.ts:103-133`, not `:357-371`. Those lines are
    `ServiceRequestEquipment`.
  - In `Equipment`, `calibrationMethods: string` (`:112`) is **required**. `calibrationDate?` is at `:116`
    and `certificateNumber?` at `:124`.
  - The Task 4 file moves are **already done** by the owner. Skip them.
- 50C RESULT §5: keep the three new pre-read values in their **own** variable, from the same item lookup
  (`calibrationRecordService.ts:1097`). Do NOT add them to `currentItemUuc`, which is passed into
  `environmentToEnvMap` (`:1197`) and `evaluateDirectionsForCommit` (`:1217`).

**Owner approval (2026-10-12).** Existing tests may be changed ONLY in these two ways. Nothing else is
approved:
- **F1 — Job item fixtures.** In the seeded Job items of the test files listed in 50C RESULT §3, give the
  item a non-blank certificate number and calibration date. These stand for a Job filled in the way a real
  one must be before commit. Where an assertion repeats the old blank fixture value (e.g.
  `certificateNumber: ''` at `calibrationRecordService.test.ts:178`, `phase49fNoDirectionsGate.test.ts:112`),
  change it to the new fixture value.
- **F2 — exact-shape expectations.** Add `calibrationDate` and `calibrationMethods` to the expected
  `contextSnapshot.item` objects that compare the whole item:
  - `calibrationRecordService.test.ts:168-179`
  - `phase49fNoDirectionsGate.test.ts:102-113` (`ITEM_SNAPSHOT`, used at `:344-350` and `:401`)
  - any other place found that does the same

  Each value must be the one the fixture implies.

Not approved:
- deleting, skipping, `.only`-ing or weakening any test or assertion;
- loosening `toEqual` to `toMatchObject`;
- changing an expected issue list, count or message, other than by F1 removing the cause;
- touching the 49I fixtures in `src/services/__tests__/fixtures/`.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_50C_CORRECTION_TEST_FIXTURES.md — this file (F1, F2, and the corrections)
  - docs/PHASE_50C_PROMPT_FREEZE_JOB_ITEM_AT_COMMIT.md — the spec (D1–D7, Tasks 1b, 2, 3)
  - docs/PHASE_50C_RESULT.md — §3 (the fixture list) and §5
  - src/types/index.ts:100-135 (Equipment) and :1210-1245 (RecordContextSnapshot)
  - the calibrationRecordService.ts blocks named in the 50C prompt
  - each existing test file in 50C RESULT §3: ONLY its Job item seed and the assertions on
    contextSnapshot.item / certificateNumber
Do not re-survey anything else.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui. Work only in
C:\Users\seela\Desktop\LIMS-New. Never use GitHub or any cloud copy. Do not commit,
do not stash, and do not ask the owner to commit. Uncommitted work is normal.
Save `git diff` of every existing test file you will touch BEFORE editing (most are
untracked; for those, copy the file to the session temp folder first) so the RESULT can show
exact before/after. Run `npm test` and `npx tsc --noEmit`; record the baseline (expected 171 files,
3115 tests, 0 tsc errors).

## Task 1 — Gate: the new test, failing first
Exactly 50C Task 1b: create src/services/__tests__/phase50cFreezeJobItem.test.ts with its 8 proofs.
It must FAIL before Task 3 for the right reasons. Record the output. (50C Task 1a already passed; do
not redo it.)

## Task 2 — F1 and F2 fixture edits (before any source change)
  a. Classify each of the 4 page/hook tests that call commitRecord(:
       phase49f2RecordEntryDirections, phase49hTemperatureInstrument,
       phase49g2RecordDirectionInputs, useDraftAutosave
     as REAL service or MOCKED, with the line that shows it. Edit only a REAL one, and only under F1.
  b. Apply F1 to every seed listed in 50C RESULT §3. Use the same values everywhere:
       certificateNumber: 'CERT-TEST-001', calibrationDate: '2026-10-01'.
     Keep the fixture's existing calibrationMethods value. If a seed has none, add
     calibrationMethods: '' ONLY if the type requires it to compile; say so.
  c. Apply F2 where the item is compared whole.
  d. Run `npm test` with NO source change yet. Every pre-existing test must still pass, because
     these edits only add data the old code ignores (F2 is the exception, since those tests now
     expect two keys the old code does not write; list exactly which fail and why). Nothing else may
     fail. If anything else fails, STOP.

## Task 3 — The 50C source work
Do 50C Tasks 2 and 3 as written, with the corrections in this file's context: the separate variable,
not `currentItemUuc`, and the Equipment field types.

## Task 4 — Report
Write docs/PHASE_50C_CORRECTION_RESULT.md containing:
  1. Pre-work output (full paths) and baseline totals.
  2. Task 1 failing output, then passing output.
  3. Task 2a classification table.
  4. For EVERY existing test file changed: the exact before → after of every changed line, each
     labelled F1 or F2. Then a one-line check: no assertion was removed, skipped, loosened, or had its
     expected issues/messages changed.
  5. Task 2d output (which tests failed after the fixture edits alone, and why).
  6. Source files changed with line ranges and reasons; `git diff --stat` for tracked files; the full
     new test file.
  7. npm test totals after: 171 + 1 files, 3115 + the new tests, 0 failures. tsc 0.
  8. 50C prompt item 5: what the technician sees when commit is refused for a blank certificate
     number. Quote the page's existing code; do not change the page.
  9. Anything in this file or the 50C prompt that proved wrong.
  10. `git status`: each entry changed compared with the start.
No file moves this time.

## Constraints
  - Source: touch ONLY what 50C Task 2/3 names (RecordContextSnapshot.item; the named blocks of
    calibrationRecordService.ts).
  - Tests: change existing tests ONLY by F1/F2. Anything else, stop and ask. Do not touch
    src/services/__tests__/fixtures/.
  - Do NOT edit firestore.rules, the record page, Jobs screens, print code or number allocation.
  - Do NOT add dependencies, backfill records, start the dev server, log in, use real Firestore, run
    admin scripts, commit, stash, switch branches, or use GitHub / any cloud copy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
`docs/PHASE_50C_CORRECTION_RESULT.md` shows:
- The new test failed before the change and passes after.
- Every change to an old test is listed line by line, each one F1 or F2, and nothing was weakened.
- Every test passes and there are no type errors.
- The 50C "Done when" holds:
  - The record freezes the Job item's certificate number, calibration date and method as they are at
    commit.
  - A blank certificate number or a blank calibration date blocks commit and takes no number.
  - A blank method still commits.
  - Old records read normally.
