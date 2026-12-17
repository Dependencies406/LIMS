# Phase 95E — Correction: two passages of the Excel Recorder QMS procedure

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
Two replacements in one docs file; the new text is written out below. The only risk is a replacement that lands in
the wrong place or changes another line. Stop (do not work around) if the file's md5 differs from the one below, or
if an "old text" block is not found exactly once.

## Context for a fresh session
Phase 95E wrote `docs/reference/QMS_PROCEDURE_EXCEL_RECORDER.md` (RESULT: `docs/PHASE_95E_RESULT.md`). The planner's
VERIFY (2026-12-10) found two passages to change; the owner ruled on both (choices, 2026-12-10):

- **F6** A file refused because it belongs to a different record: the technician stops and tells the Quality
  Manager every time. Replaces the "[To be decided by the laboratory: when the screen says the file belongs to a
  different record ...]" paragraph at the end of section 5.4 (lines 117-120). (The planner's 95E prompt wrongly put
  this case under F3; Claude Code caught it, RESULT section 7 finding 1.)
- **F7** Section 5.2 step 2 (lines 65-66) says "without ... dashes", which a technician may read as "no negative
  numbers". The import accepts a leading minus sign: `STRICT_DECIMAL = /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/`
  (`src/services/excelRecorder/excelRecorderImportCheck.ts:151`); `$`, brackets, `%` and commas are refused
  (`:219-228`), and `1-2` is refused as a possible date (open point 12).
- **F8** The other "[To be decided by the laboratory]" items stay as they are (5.3 step 4, 5.4 step 3, 5.6).

File, as read by the planner on 2026-12-10: `docs/reference/QMS_PROCEDURE_EXCEL_RECORDER.md`, 170 lines, LF, 0 CR,
md5 88ea08344236f70e134a30d2d66f4725.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 and RULE 9
  - docs/PHASE_95E_CORRECTION_QMS_WORDING.md — this file; its texts are your only content source
  - docs/reference/QMS_PROCEDURE_EXCEL_RECORDER.md lines 60-70 and 105-122 — to edit
  - src/services/excelRecorder/excelRecorderImportCheck.ts lines 151 and 202-235 — Task 1 only
Do not read anything else.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    git status --short -- . ":(exclude)docs" | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Expected: branch feature/trace-ui at 53b74df; `git status --short` 39 lines (with this
prompt); outside docs/ 20. Two worktrees: the main folder and the prunable phase-75 worktree. Do not touch it.

## BASELINE — not run (docs only; say so in the RESULT)

## Task 1 — Gate (nothing else starts until it passes)
1a. md5 of docs/reference/QMS_PROCEDURE_EXCEL_RECORDER.md = 88ea08344236f70e134a30d2d66f4725. Else STOP.
1b. Read excelRecorderImportCheck.ts:151 and :202-235: confirm (yes/no each) that "-0.5" matches STRICT_DECIMAL and is
    stored as a number, and that "1,000", "(5)", "5%", "$5" are refused. Any "no" -> STOP.
1c. Each old text below occurs exactly once in the file. Else STOP.

## Task 2 — Replace section 5.2 step 2
Old text (lines 65-66):
2. Type numbers without thousands separators, percent signs, currency signs or
   dashes: `1000`, not `1,000`.
New text:
2. Type numbers as plain numbers: digits, a decimal point, and a minus sign in
   front of a negative value (`-0.5`). Do not use thousands separators, percent
   signs, currency signs or brackets, and do not join two numbers with a dash:
   `1000`, not `1,000`; not `1-2`.

## Task 3 — Replace the last paragraph of section 5.4
Old text (lines 117-120, from "[To be decided by the laboratory: when the screen says the file belongs to a" to
"page instead of copying its values into a new file for this one.]"), replaced whole by:
When the screen says that the file belongs to a different record, stop. Do not
import the file on any record page and do not copy its values. Tell the Quality
Manager, who decides what is done. Keep the file unchanged until then.

## Task 4 — Final checks
    md5, line count, CR count (must be 0) of the file
    git diff -U0 -- docs/reference/QMS_PROCEDURE_EXCEL_RECORDER.md   (the file is untracked: instead show
      a comparison against a copy taken before Task 2, e.g. Compare-Object or fc, limited to the changed lines)
    git status --short | Measure-Object -Line   (expected 40: 39 + this RESULT)
No vitest, tsc or build (docs only).

## Task 5 — Report
Write docs/PHASE_95E_CORRECTION_RESULT.md: pre-work output with HEAD; baseline not run; the Task 1 results; the
before/after of both passages verbatim; final md5 and line count; the Task 4 output.

## Constraints
  - Touch ONLY docs/reference/QMS_PROCEDURE_EXCEL_RECORDER.md and docs/PHASE_95E_CORRECTION_RESULT.md (new).
  - Change no other line. Do not edit the ADR, the validation procedure, the glossary or any STATUS file.
  - No commit, no deploy, no delete. LF line endings.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
Planner VERIFY of `docs/PHASE_95E_CORRECTION_RESULT.md` on disk: gate passed; only the two passages changed (all other
lines identical); git status 40. Then 95E closes, and the batched hosting deploy follows in this chat (F4).
