# Phase 99E — SCS form codes removed from the Equipment and Staff screens and the CSV file names

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
Seventeen fixed text edits in nine existing files, every one given below with its line, its old text and its new
text, plus one new source-text test. The work is mechanical and fully specified; High because the files have callers
and page tests, and a wrong edit inside JSX breaks a production screen. STOP rather than work around it if: any old
text below is not found at (or near) its line; an existing test fails or would need a change; or the gate cannot be
made to fail on today's code for the stated reason.

## Context for a fresh session
- Series status: `docs/PHASE_99D_STATUS.md`. Owner ruling R5 (2026-12-15): screens keep generic names without SCS
  form codes. 99A-99D are closed; 99E is the last phase of the series. Nothing is committed or deployed.
- Previous RESULT: `docs/completed/PHASE_99D_RESULT.md` — 371 files / 6,843 tests, 0 failed; tsc exit 0; build exit 0
  (:230 and section 7). HEAD 53b74df, branch feature/trace-ui.
- Owner rulings for 99E (2026-12-17, clickable choices):
  - E1 Remove only the form code; keep the rest of each text as it is.
  - E2 Calibration Plan: remove the whole subtitle line "LAB-FM-QP-05-007 — reviewed every 4 months" (the 4-month
    review is an SCS policy).
  - E3 CSV file names: `equipment_register_<date>.csv` and `usage_log_<equipment id>_<date>.csv` (lower case with
    underscores, like `jobs_export_<date>.csv` in `src/services/exportService.ts` :89).
  - E4 Scope: the screens, the two CSV file names and the Builder description of "Training Records Table". Code
    comments are NOT touched.
- Verified facts (planner read them on 2026-12-17, HEAD 53b74df plus the uncommitted tree; md5 of each file at that
  time in brackets, so you can tell whether it changed since):
  - `src/pages/equipment/CalibrationPlanPage.tsx` [9779430c82451fcf8d52ea6668766ade] :105, :148
  - `src/pages/equipment/EquipmentDashboardPage.tsx` [94f554c6781f4372db59ad22c14ae9f5] :143, :185
  - `src/pages/equipment/EquipmentDetailPage.tsx` [68a8b2763202c1ed9da000740b34a57c] :672, :673, :676 (`DOC_LABELS`
    :671-677, the Documents tab)
  - `src/pages/equipment/RegistrationWizardPage.tsx` [62f1e670e7aa3d7bac757ccd3b25cc69] :181, :366, :496, :610
    (comments :255 and :608 also hold codes: NOT touched, E4)
  - `src/pages/equipment/RetirementPage.tsx` [c388be67ea30c467a44e825c88e3f26e] :208
  - `src/pages/equipment/UsageLogHistoryPage.tsx` [6dcb684ad3312427882c054b617f5479] :78, :153
  - `src/pages/equipment/UsageLogNewPage.tsx` [4fdd68a2fe5f6d8e06e8e1c442b7724d] :199
  - `src/pages/StaffPage.tsx` [2997e7d800d399f891460fec4a8957f0] :243 (comment :6: NOT touched)
  - `src/modules/pdf-template-builder/components/sections/StaffSection.tsx` [c88979fa84429f8921640d8c4793cd9b] :149
  - Those are ALL the "LAB-FM-QP" occurrences in these nine files (planner grep). In the rest of `src` (non-test),
    "LAB-FM-QP" appears only in comments (`equipmentControlService.ts` :735, `equipmentRegisterCsv.ts` :4,
    `roleService.ts` :116, `trainingRecordService.ts` :5) — not touched.
  - No existing test asserts any of the old texts or the two CSV file names (planner grep of `src/**/*.test.*` for
    the codes, "Equipment Registry", "Pre-use Check", "monitoring view", "reviewed every 4 months", "Plan Documents",
    "Registration Request", "Retirement Request", "Verification Form", "บันทึกการอบรมบุคลากร", "Full training history",
    "_Register_", "QP-05-006_": no match except fixtures in `phase99cEquipmentTemplates.test.ts`,
    `equipmentRegisterCsv.test.ts` (comment) and `pdfDataResolver.test.ts` ('QP-01'), which are about other things).
  - Test environment is `node` (`vite.config.ts` :38). A source-text test reads files as
    `src/services/__tests__/appFixes20261216Rules.test.ts` :10-14 does (`readFileSync` + `fileURLToPath(new URL(...,
    import.meta.url))`, CRLF normalised).

The problem this phase fixes: LIMS is being installed at a new lab. Its Equipment and Staff screens, one Builder
description and two CSV file names still show SCS's own form codes (LAB-FM-QP-...), which mean nothing at that lab.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_99E_PROMPT_REMOVE_FORM_CODES.md — this file (the Context section is your map; do not re-survey)
  - src/services/__tests__/appFixes20261216Rules.test.ts :1-20 — how a test reads a source file
  - each of the nine files, ONLY at the lines named in the table of Task 2 (a few lines around each)

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected branch:
feature/trace-ui at 53b74df. The worktree `.claude/worktrees/phase-75-email-code-login-5aad3b` exists: leave it alone.
Also report `Get-FileHash -Algorithm MD5` of the nine files and compare with the Context; a different hash is not a
STOP by itself, but then check that every old text in Task 2 is still found and say so.

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_99D_RESULT.md — final 371 files / 6,843 tests, 0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_99D_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD equals 53b74df AND that list is empty: do NOT run the suite now. The baseline is 371 / 6,843 / 0 failed;
say so in the RESULT and show the empty list. (Planner check of 2026-12-17: empty.) Otherwise: report the list, then
run npx vitest run and npx tsc --noEmit once and record those counts as the baseline.

## Task 1 — GATE: no SCS form code on these screens (nothing else starts until this is done)
1a) Write src/pages/equipment/__tests__/phase99eNoFormCodes.test.ts (node environment, no rendering). It reads the
    nine files of Task 2 as text (CRLF → LF) and checks:
    a) For each file: after removing block comments (`/* ... */`, which also covers JSX `{/* ... */}`) and whole-line
       `//` comments, the text contains no match of /LAB-FM-QP-\d/. One `it` per file (9 tests), named after the file.
    b) For each of the 17 rows of the Task 2 table: the OLD text is absent and the NEW text is present (exact
       substring). Row 2 has no new text: check only that "reviewed every 4 months" is absent from
       CalibrationPlanPage.tsx. Use one `it.each` over the rows (17 tests). Rows 3 and 13 contain `${`: write them in
       the test as plain quoted strings, not as template literals.
    c) The comments that E4 keeps are still there: RegistrationWizardPage.tsx contains
       "(= LAB-FM-QP-05-003)" and "{/* LAB-FM-QP-05-002 */}"; StaffPage.tsx contains "per LAB-FM-QP-03-005"
       (1 test). This proves the comment stripping in (a), not the app.
1b) Run the new file alone on today's code. It MUST fail, and only because the old texts are still there: all 9
    tests of (a) and all 17 of (b) fail, (c) passes. Record the counts and the first failure message. If it fails for
    any other reason (path, import, regex), fix the TEST, not the app.

## Task 2 — The 17 edits (exact old → new; change nothing else on those lines)
| # | File | Line | Old text | New text |
|---|---|---|---|---|
| 1 | CalibrationPlanPage.tsx | 148 | `Plan Documents (LAB-FM-QP-05-007)` | `Plan Documents` |
| 2 | CalibrationPlanPage.tsx | 105 | the whole line `<p className="text-sm text-gray-500 mt-0.5">LAB-FM-QP-05-007 — reviewed every 4 months</p>` | (line deleted; the `<div>` around the `<h1>` :103-106 stays) |
| 3 | EquipmentDashboardPage.tsx | 143 | `` `LAB-FM-QP-05-003_Register_${new Date().toISOString().split('T')[0]}.csv` `` | `` `equipment_register_${new Date().toISOString().split('T')[0]}.csv` `` |
| 4 | EquipmentDashboardPage.tsx | 185 | `LAB-FM-QP-05-003 — Equipment Registry` | `Equipment Registry` |
| 5 | EquipmentDetailPage.tsx | 672 | `'LAB-FM-QP-05-001 — Verification'` | `'Verification'` |
| 6 | EquipmentDetailPage.tsx | 673 | `'LAB-FM-QP-05-002 — Registration Request'` | `'Registration Request'` |
| 7 | EquipmentDetailPage.tsx | 676 | `'LAB-FM-QP-05-008 — Retirement Request'` | `'Retirement Request'` |
| 8 | RegistrationWizardPage.tsx | 181 | `LAB-FM-QP-05-001 Verification Form <span` | `Verification Form <span` |
| 9 | RegistrationWizardPage.tsx | 366 | `This form creates the LAB-FM-QP-05-003 equipment registry record.` | `This form creates the equipment registry record.` |
| 10 | RegistrationWizardPage.tsx | 496 | `These names appear on the status label (LAB-FM-QP-05-004).` | `These names appear on the status label.` |
| 11 | RegistrationWizardPage.tsx | 610 | `label="LAB-FM-QP-05-002 Registration Request Form (.xlsx)"` | `label="Registration Request Form (.xlsx)"` |
| 12 | RetirementPage.tsx | 208 | `LAB-FM-QP-05-008 Retirement Request Form (.xlsx)` | `Retirement Request Form (.xlsx)` |
| 13 | UsageLogHistoryPage.tsx | 78 | `` `LAB-FM-QP-05-006_${id}_${new Date().toISOString().split('T')[0]}.csv` `` | `` `usage_log_${id}_${new Date().toISOString().split('T')[0]}.csv` `` |
| 14 | UsageLogHistoryPage.tsx | 153 | `{equipment?.name} — LAB-FM-QP-05-006 monitoring view` | `{equipment?.name} — monitoring view` |
| 15 | UsageLogNewPage.tsx | 199 | `LAB-FM-QP-05-005 — Pre-use Check` | `Pre-use Check` |
| 16 | StaffPage.tsx | 243 | `LAB-FM-QP-03-005 · บันทึกการอบรมบุคลากร` | `บันทึกการอบรมบุคลากร` |
| 17 | StaffSection.tsx | 149 | `'Full training history as a table (LAB-FM-QP-03-005). Columns are configurable.'` | `'Full training history as a table. Columns are configurable.'` |
Paths: rows 1-15 are in src/pages/equipment/, row 16 is src/pages/StaffPage.tsx, row 17 is
src/modules/pdf-template-builder/components/sections/StaffSection.tsx. The dash in the old texts is "—" (U+2014) and
the dot in row 16 is "·" (U+00B7); keep the files UTF-8 and their existing line endings. Edit each line in place
(targeted edits); do not reformat, reorder imports or touch any other line. In row 2 delete the line only; do not
change the indentation of its neighbours.
Then run the gate file alone: all 27 tests must pass. Record the count.

## Task 3 — Final checks
    npx vitest run      (whole suite — always)
    npx tsc --noEmit    (always)
    npm run build       (required — existing source files are edited)
Read only each run's summary: test files / tests / failed, and the exit code. Expected arithmetic:
6,843 + (tests added in Task 1, expected 27) = final count, in 372 files; show the sum. If anything fails, list the
failing files, run each alone once, and report both results. Do not change them.
Also run `git grep -n "LAB-FM-QP" -- src/pages src/modules/pdf-template-builder/components/sections/StaffSection.tsx`
and `git diff --stat` of the nine files, and record both outputs. The grep must list only the three kept comments
(RegistrationWizardPage :255 and :608, StaffPage :6); the new test file is untracked, so git grep does not list it.

## Task 4 — Report
Write docs/PHASE_99E_RESULT.md containing:
  1. Pre-work output with HEAD, branch, worktrees, node processes (full paths), and the nine MD5 hashes compared with
     the Context.
  2. Baseline: carried (with the empty change list shown) or run (list + counts).
  3. The gate: file, test names/counts, the failing run on today's code (counts + first message), the passing run
     after Task 2 (count).
  4. The 17 edits: file:line before → after, in a table; say for each whether the old text was at the stated line.
  5. Final counts with the arithmetic, tsc exit, build exit, the Task 3 grep and diff --stat outputs.
  6. Every place where this prompt was wrong (line numbers that had moved, facts that did not hold), or "none found".

## Constraints
  - Touch ONLY: the nine files of Task 2 (only the 17 lines), the new gate test file, and docs/PHASE_99E_RESULT.md.
    Anything else: stop and ask.
  - Do NOT touch code comments that hold form codes (E4), CSV contents or headers, `equipmentRegisterCsv.ts`,
    `exportService.ts`, the Document index, PDF templates, `scripts/`, `verificationReportContent.ts` (LAB-QP-08 text,
    ruling R6), `DocumentIndexEditorModal.tsx` (placeholder "e.g. LAB-QP-01"), firestore.rules, storage.rules,
    package.json, or docs/manual/.
  - Do NOT modify existing tests. If a page test (e.g. phase99dEquipmentPrintButtons, phase49hEquipmentTraceability,
    phase63aEquationTexts) fails, stop and explain; do not change it.
  - Do NOT add dependencies.
  - Do NOT write to Firestore or Storage, do not run any script, do not deploy, do not commit, do not stage.
  - Do NOT open the app in a browser; the planner does the screen check.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it. Assume this prompt contains an error
    and find it.
```

## Done when
1. Planner VERIFY of `docs/PHASE_99E_RESULT.md` passes: pre-work correct; the gate failed on today's code for the
   stated reason and passes after the change; only the named files and lines changed; no existing test changed;
   final vitest 0 failed, tsc 0, build 0.
2. Planner Chrome check on the dev server (http://localhost:5173, the owner signed in, read only, nothing saved):
   Equipment Control subtitle "Equipment Registry"; Calibration Plan has no subtitle and its box reads "Plan Documents";
   CAL-FRC-003 Documents tab labels without codes; Registration Wizard steps 1 and 3 and the Retirement page labels
   without codes (opened, nothing submitted); New Usage Log subtitle "Pre-use Check"; Usage Log History subtitle
   "<name> — monitoring view"; Staff tab "บันทึกการอบรมบุคลากร"; Builder Add panel "Training Records Table"
   description without the code; the two CSV buttons give `equipment_register_<date>.csv` and
   `usage_log_CAL-FRC-003_<date>.csv` (file name captured in the page, no file saved).
3. 99E is the last phase of the series. After it closes: the owner types the new Usage Log form code into its template
   (D4/C6), the planner checks it, then the batched hosting deploy of the series; the user manual chapters 6 and 7 are
   updated afterwards (they still name the codes).
