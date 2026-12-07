# Phase 88A — Record inputs of type number (Extensometer resolution at the record head)

## Model and effort
**Claude Opus 5.5 · Effort: High**
The solution shape is settled: a number record input behaves exactly like a direction input (`DIR_IN_<id>`)
does today, but once per record, under the existing `REC_<id>` name. The hard part is that the record formula
environment and the commit path are shared by every template (Force, Crosshead Displacement, Crosshead Speed),
and the failure mode is silent: a blank box read as 0, or an existing record evaluating differently. Task 1
pins today's behaviour before any edit. STOP (do not work around) if: a type-check error demands an edit in a
file not named below; an existing test fails or seems to need changing; or the shared code turns out not to
match the 88 audit anchors below.

## Context for a fresh session
- Series status: `docs/PHASE_88_STATUS.md`. Spec: `docs/EXTENSOMETER_ISO9513_SPEC.md` Rev 2 — ruling X13: the
  resolution inputs (Digital l_max,obs, l_min,obs, last digit; Analog b, a, i) are entered once per record, at the
  record head, as numbers. X12: non-contact text fields are typed by the technician ("-"); NO text-in-sentence
  change in this phase.
- Audit: `docs/completed/PHASE_88_RESULT.md` item C. Facts from it (read by Phase 88 in the source on HEAD f78d7d6;
  confirm each before relying on it — lines may have moved with uncommitted work):
  - Record input kinds are only `'checkbox' | 'text'` (`types/index.ts:1093-1103`, kind at `:1097`); a text input
    is not a formula variable (`types/index.ts:1091-1092`).
  - A checkbox is `REC_<id>` = 1/0 in formulas and in text placeholders (`recordEnvironment.ts:170-174`; the
    block/text context sees `REC_*`, `evaluator.ts:101`).
  - `REC_` today means checkbox only (`recordEnvironment.ts:328-345`; dependency key `tickedCheckboxKey`).
  - Direction inputs: `directionInputs` → `DIR_IN_<id>` (`types/index.ts:1141-1151`; `recordEnvironment.ts:179-183,
    281-287`, numbers only); commit refuses blank / non-number (`calibrationRecordService.ts:519-527`). THIS is the
    behaviour to mirror.
  - `mustBeTicked` blocks commit (`calibrationRecordService.ts:975-982`).
  - Test Data and template-verification input sets: `mockupInputSet.ts:93`.
  - PDF fields read record inputs by path, e.g. `record.recordInputs.INS1` (`pdfTemplateRenderer.ts:1239-1243`).
- Previous code-changing RESULT: `docs/completed/PHASE_87A_RESULT.md` — HEAD f78d7d6, final 324 files / 5881 tests,
  0 failed, tsc exit 0, build exit 0. Phase 88 changed no code (RESULT only).
- Problem: the Extensometer template needs numbers typed once per record (resolution) and read by row and summary
  formulas. Today a record-level input can only be a checkbox or a text that formulas cannot read.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_88A_PROMPT_RECORD_NUMBER_INPUT.md — this file
  - docs/completed/PHASE_88_RESULT.md — item C only (the map for this phase; do not redo the audit)
  - the source files named in Tasks 2–4, and only the parts they lead you to

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui at f78d7d6 (the owner has not committed
since 87A; there are many uncommitted files that are NOT yours — leave them alone).
Work ONLY in C:\Users\seela\Desktop\LIMS-New on this PC. Never move work to GitHub, a
cloud copy or the worktree under .claude\worktrees. Do not commit; do not ask the owner
to commit.

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs\completed\PHASE_87A_RESULT.md — final 324 files / 5881 tests,
0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_87A_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD equals f78d7d6 AND that list is empty: do NOT run the suite now. The baseline is
87A's final counts; say so in the RESULT and show the empty list. Otherwise: report the
list, then run npx vitest run --reporter=dot and npx tsc --noEmit once and record those
counts as the baseline.

Locate each source file named below by file name with ONE search
(git ls-files | Select-String "<name>"). If a name matches more than one file outside
LIMS-New-Backup and .claude, STOP and report.

## Task 1 — Gate: pin today's behaviour (nothing else starts until this passes)
Create src/services/__tests__/phase88aRecordNumberInput.test.ts. Part A ("unchanged"):
using the fixtures forceIso7500Template, crossheadE2309Template and crossheadE2658Template
and the same entry points the record page and commit use (follow how existing tests
build a record environment and run commit validation — reuse them, do not re-implement):
  A1 the set of REC_* names and their values for each fixture's record inputs, with
     checkboxes ticked and unticked;
  A2 the commit issue list for a record of each fixture with every record input left
     blank / unticked;
  A3 one row formula value and one summary value of each fixture for a fixed input.
Write the expected values as literals in the test, taken from running it on the
UNCHANGED code. Run this file alone; it must pass before any source edit. Report the
run in the RESULT.

## Task 2 — The input kind
In types/index.ts add 'number' to the record input kind (:1097). In
recorderTemplateValidation.ts: a number input follows the same id rules as a checkbox
(unique across ALL record inputs, a valid formula name); mustBeTicked on a number input
is a validation error. In RecorderTemplateBuilderPage.tsx: the record-input editor can
choose "Number", and opening + saving an existing template keeps every input's kind
unchanged.

## Task 3 — Formulas see it
In recordEnvironment.ts: a number input is REC_<id>. A value that parses as a finite
number → that number. Blank or not a number → awaiting-input exactly as a blank
DIR_IN_<id> (:281-287) — NEVER 0. Visible wherever a checkbox REC_ is visible today
(row formulas, summaries, text placeholders). Whatever makes a changed checkbox
recompute (tickedCheckboxKey, :328-345) must also cover number inputs. Text inputs stay
non-variables. Checkbox behaviour must not change by one character of output.

## Task 4 — Record page, draft, commit, Test Data
RecordEntryPage.tsx (or the ONE component it uses to render record inputs — name it in
the RESULT): a number record input shows a typed box next to the other record inputs;
the draft saves what was typed. calibrationRecordService.ts commit: refuse a blank or
non-number value with a named issue in the style of :519-527, e.g.
"Record input '<label>' needs a number"; the committed record stores the value as a
number and it is frozen like the other record inputs. Test Data (TestDataRecordPreview.tsx,
mockupInputSet.ts:93): find what is done today for checkbox/text record inputs and do the
same for number inputs; never invent a default value (blank = awaiting-input). Template
verification generator: not touched; if it would break on the new kind, STOP and report.

## Task 5 — Tests (Part B of the same new file)
  B1 blank number input → REC_<id> awaiting-input (not 0) in a row formula and a summary;
     commit refused with the named issue
  B2 "abc" → commit refused with the named issue
  B3 "1.5" → REC_<id> = 1.5 in a row formula, a summary and a text placeholder;
     commit stores 1.5 as a number
  B4 validator: mustBeTicked on a number input is an error; a number id equal to a
     checkbox id is an error
  B5 a template mixing checkbox, text and number inputs: the checkbox REC_ values equal
     Part A's
Part A must still pass unchanged.

## Task 6 — Final checks
    npx vitest run --reporter=dot      (whole suite — always)
    npx tsc --noEmit                   (always)
    npm run build                      (required — existing source files are edited)
Read only each run's summary: test files / tests / failed, and the exit code.
If anything fails, list the failing files, run each alone once, and report both
results. Do not change them.

## Task 7 — Report
Write docs/PHASE_88A_RESULT.md containing: pre-work output with HEAD; the baseline (run,
or carried from 87A with the empty change list shown); every file touched with lines
before → after and md5 before/after; the Task 1 run on unchanged code; what Test Data now
does for a number input; final counts (expected 5881 + the new tests, 0 failed), tsc and
build exit codes; git status --short line count before and after; any statement in this
prompt that turned out to be wrong.

## Constraints
  - Touch ONLY: types/index.ts, recordEnvironment.ts, recorderTemplateValidation.ts,
    RecorderTemplateBuilderPage.tsx, RecordEntryPage.tsx (+ at most one record-input
    component it uses), calibrationRecordService.ts, TestDataRecordPreview.tsx,
    mockupInputSet.ts, the new test file, docs/PHASE_88A_RESULT.md. Anything else, stop
    and ask.
  - Do NOT modify existing tests. If you think you must (e.g. a test that lists formula
    names or prefixes), stop and explain — that needs an owner ruling.
  - Do NOT add dependencies.
  - Do NOT touch fixtures, scripts, PDF templates, the evaluator's built-ins/aggregates,
    template verification, Firestore rules, or any Force / Crosshead template, record or
    certificate. No Firestore read or write, no import script, no deploy.
  - No new formula prefix: number inputs use REC_<id>.
  - No text-in-sentence change for text inputs (owner ruling X12).
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_88A_RESULT.md` shows: pre-work on feature/trace-ui f78d7d6 from the LIMS-New folder; Task 1 passed on
   the unchanged code; final suite 0 failed with tests = 5881 + the new ones; tsc 0; build 0; no existing test changed;
   only the files in Constraints touched.
2. Owner check on the dev server (look only, save nothing): open the records list → open one committed Crosshead
   Displacement record and one draft Crosshead Speed record → the record inputs (checkboxes), numbers and warnings
   look exactly as before. (The new "Number" box is first seen on screen in 88C, when the Extensometer template uses it.)
