# Phase 88B — Column aggregate col_maxgap (largest gap between neighbouring points)

## Model and effort
**Claude Opus 5 · Effort: High**
Small addition to shared formula files that every template uses (aggregate list, evaluator, validator, in-app
docs). The failure mode is silent: a wrong gap only shows as a missing or false record-page warning later.
STOP (do not work around) if: the name `col_maxgap` / `COL_MAXGAP` is already used anywhere in src/ or a fixture;
the aggregate list is held in a file outside the Constraints list; any Force / Crosshead Displacement / Crosshead
Speed result changes.

## Context for a fresh session
- Series status: `docs/PHASE_88A_STATUS.md`. Spec: `docs/EXTENSOMETER_ISO9513_SPEC.md` — X21 (warning per range:
  largest gap between neighbouring points, sorted by nominal, > 1/3 of the range width) and X22 (u_op removed;
  this phase is therefore ONLY the aggregate). Previous phase: `docs/completed/PHASE_88A_RESULT.md`.
- ADR-010 (`docs/adr/ADR-010-evaluation-contexts-and-summary-fields.md:51-60`): column aggregates are whitelisted,
  valid only in the summary context, argument must be a bare column reference, operate over all rows skipping
  empty values. List: col_mean col_max col_min col_sum col_count col_stdev.
- `docs/reference/FORMULA_GRAMMAR.md:146-156`: same rules; a `col_*` in a column formula is an error ("Column
  aggregates can only be used in summary fields, not in column formulas."); not allowed in custom function bodies
  (`:170`, `:188`, `:197`, `:221`).
- `docs/FORMULA_REFERENCE.md:591-660`: one bilingual section per aggregate; `col_stdev` "needs at least 2 rows" (`:649`).
- Audit `docs/completed/PHASE_88_RESULT.md` item H (anchors at f78d7d6): aggregates `col_mean/max/min/sum/count/stdev`
  at `src/modules/recorder/formula/builtins.ts:140-147`; a row sees only itself (`evaluator.ts:59-84`); no aggregate
  gives the largest gap between neighbouring points. Summaries are evaluated per direction (item H: `col_count`
  per range "fits per direction as is"); Phase 62 warning = a number summary equal to 1 (`recorderTemplateMockup.ts:611-633`).
  Pre-row summaries read typed columns only (`recorderTemplateValidation.ts:276-384` — line numbers before 88A,
  which added 18 lines to that file; confirm).
- 49B lesson (`docs/completed/PHASE_49B_RESULT.md:43-46`): `builtins.test.ts:174` pinned the builtin list exactly,
  and `formulaReferenceCoverage.test.ts:21` requires `docs/FORMULA_REFERENCE.md` to mention every builtin name.
  An exact-list test for aggregates may exist too (unverified).
- 88A open note: git status went 138 → 149, expected 150; one entry unexplained because the list was not saved.
  This phase saves the full list before and after.
- `evaluator.ts` exists twice (88A RESULT §2): `src/modules/recorder/formula/evaluator.ts` and a copy under
  `recorder-reserved/`. Only the first is in scope.

Problem: the Extensometer template (88C) needs, per range, the largest gap between neighbouring nominal points
after sorting. No formula can compute it today.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_88B_PROMPT_COL_MAXGAP.md — this file
  - docs/adr/ADR-010-evaluation-contexts-and-summary-fields.md:40-60 — aggregate rules
  - src/modules/recorder/formula/builtins.ts — the aggregate list (~:140-147) and how col_max / col_stdev are computed
  - docs/FORMULA_REFERENCE.md:575-660 — the aggregate section you extend

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    git status --short > $env:TEMP\88b_status_before.txt
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui at f78d7d6 (the owner may have committed since — report what you find, do not
commit, do not ask him to commit, work only in the local folder C:\Users\seela\Desktop\LIMS-New).

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_88A_RESULT.md — final 325 files / 5918 tests, 0 failed, tsc exit 0, build 0.

    $since = (Get-Item docs\completed\PHASE_88A_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD = f78d7d6 AND that list is empty: do NOT run the suite now; the baseline is 88A's final counts — say so
and show the empty list. Otherwise report the list, run npx vitest run --reporter=dot and npx tsc --noEmit once,
and record those counts as the baseline.

## Task 1 — Gate: map before any edit (nothing else starts until this is reported)
1. Search src/ for `col_stdev` (git grep -n "col_stdev" -- src). Every file that names it is a place that lists
   or handles the aggregates. Report each hit file:line and what it is (list, evaluator dispatch, validator
   whitelist, pre-row rule, in-app docs/autocomplete, trace, test).
2. Search src/ and every template fixture for `col_maxgap` and `COL_MAXGAP` (case-insensitive). Any hit → STOP.
3. Read how col_max and col_stdev treat: empty cells, a text/non-number value, fewer than 2 values (col_stdev),
   zero rows. Report each outcome with file:line. col_maxgap copies these outcomes; do not invent new ones.
4. Name any test that pins the aggregate list exactly (as builtins.test.ts:174 did for builtins in 49B).
If a hit file in 1 is not on the Constraints list → STOP and report.

## Task 2 — Add col_maxgap
Definition (same context rules as every other col_*: summary context only, bare column reference, not in custom
function bodies, not usable as a custom function name, same pre-row-summary eligibility as col_max):
  - take the column's values over the rows being evaluated (per direction when the template has directions),
    skipping empty values exactly as col_max does;
  - sort ascending by value; result = the largest difference between consecutive sorted values;
  - fewer than 2 values: the same outcome col_stdev gives for fewer than 2 values;
  - a non-number value: the same outcome col_max gives;
  - unrounded values (ADR-011); row order does not matter; duplicates give gap 0.
Add it at every place Task 1 found that lists the aggregates, by targeted edits only. Add the in-app doc entry
(en + th) where the other aggregates have one, with example `col_maxgap(M_NOM)`.

## Task 3 — Exact-list test (owner ruling 2026-11-29, 88B planner chat)
If Task 1.4 found a test that pins the aggregate list exactly: add the single name 'col_maxgap' to that list.
Nothing else in that file. Show the one-line diff in the RESULT. No other existing test may change.

## Task 4 — Docs
  - docs/FORMULA_REFERENCE.md: a `#### col_maxgap(COLUMN)` section after col_stdev, English then Thai, in the same
    shape as the others; one sentence that it is meant for "largest spacing between neighbouring points".
  - docs/reference/FORMULA_GRAMMAR.md:150-151: add `col_maxgap(COL)` to the list.

## Task 5 — Tests (new file src/modules/recorder/formula/__tests__/phase88bColMaxgap.test.ts)
Use the same entry points the existing aggregate tests use (found in Task 1). Expected values are literals:
  1. 50,100,200,300,400,500,600,700 → 100
  2. rows in order 700, 50, 300, 100 → 400
  3. 50, (empty), 100, 400 → 300
  4. 10,10,20 → 10;  5,5 → 0;  -5,0,10 → 10
  5. 1.0004, 1.0012, 1.0030 → 0.0018 (toBeCloseTo, unrounded)
  6. one value, and zero values → equal to col_stdev's outcome on the same column
  7. a non-number value → equal to col_max's outcome on the same column
  8. validator: col_maxgap(M_X * 2) refused as col_max is; col_maxgap in a column formula refused with the same
     message as col_max; inside a custom function body refused; a custom function named col_maxgap refused
  9. two directions with different nominals → each direction's summary has its own gap
  10. X21 warning shape, summary `1 if col_maxgap(M_NOM) > (col_max(M_NOM) - col_min(M_NOM)) / 3 else 0`
      (adapt only the ternary syntax to the template language): spec §6 nominals 50..700 → 0; 50,100,700 → 1
  11. if col_max is allowed in a pre-row summary over a typed column, col_maxgap is too (same test shape)

## Task 6 — Final checks
    npx vitest run --reporter=dot   (whole suite — always)
    npx tsc --noEmit                (always)
    npm run build                   (required — existing shared source files are edited)
Read only each run's summary: test files / tests / failed, and the exit code. If anything fails, list the failing
files, run each alone once, report both results. Do not change them.
Then:
    git status --short | Measure-Object -Line
    git status --short > $env:TEMP\88b_status_after.txt
    Compare-Object (Get-Content $env:TEMP\88b_status_before.txt) (Get-Content $env:TEMP\88b_status_after.txt)
Every line of that comparison must be explained by a file of this phase.

## Task 7 — Report
Write docs/PHASE_88B_RESULT.md containing: pre-work output with HEAD and dev-server path; the baseline (run, or
carried with the empty list); Task 1 map (every hit file:line) and the copied outcomes; what was added where;
the Task 3 diff (or "no exact-list test found"); test cases with results; final counts (files / tests / failed),
tsc and build exit codes; git status count before/after and the full Compare-Object output, each line explained;
every file touched with line count and md5 before → after; step-by-step owner check for Done-when 3 (which
screen shows the function list, what to click); any statement in this prompt found wrong.

## Constraints
  - Touch ONLY: src/modules/recorder/formula/builtins.ts; src/modules/recorder/formula/evaluator.ts and the
    validator / in-app docs / autocomplete / trace files Task 1 shows hold the aggregate list (name each in the
    RESULT); the one exact-list test (Task 3, one name only); the new test file; docs/FORMULA_REFERENCE.md;
    docs/reference/FORMULA_GRAMMAR.md; docs/PHASE_88B_RESULT.md. Anything else, stop and ask.
  - Do NOT modify existing tests, except the single Task 3 line. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT touch recorder-reserved/, fixtures, scripts, PDF templates, Template
    Verification (mockupGenerator.ts), Firestore rules or data. No deploy. Do not commit.
  - Do NOT add u_op, template constants, or any Extensometer template content (X22; 88C).
  - Do NOT reword the existing "record-input checkbox" messages (owner: not now).
  - Keep each edited file's line endings as found.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_88B_RESULT.md` shows: final suite 0 failed with the test count = baseline + the new tests only,
   tsc 0, build 0; tests 1–11 pass; no existing test changed except the one Task 3 name (diff shown).
2. Every git status change before → after is explained (no unexplained entry as in 88A).
3. Owner check (look only, save nothing): where the Builder lists formula functions (the RESULT names the screen
   and the clicks, step by step), `col_maxgap` is listed with its Thai text; one committed Crosshead Displacement
   record looks exactly as before.
