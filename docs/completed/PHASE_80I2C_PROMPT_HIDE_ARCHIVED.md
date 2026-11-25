# Phase 80I2C — Hide archived templates on the Template Verification list

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
One existing page (lazy-loaded, reached only from the side-menu item of 80I2B) gets a tick box and a display filter;
one new test file; two expectations of an existing test change by the owner's leave. Settled, fully specified work.
The only silent risk is hiding a non-archived template: the filter must compare `template.status === 'archived'`
and nothing else. STOP if any existing test other than the two lines named in Task 2 fails, or a fact here is wrong.

## Context for a fresh session
Governing: `docs/PHASE_80D_STATUS.md`, ruling **V86** (Q57 A, 2026-11-22): the Template Verification list hides
templates whose status is 'archived' by default; a tick box "Show archived templates" shows them. Previous RESULT:
`docs/completed/PHASE_80I2B_RESULT.md` (final 313 test files / 5733 tests, 1 failed = the known flake
`phase79dCorrections` 3c, passed alone; tsc 0; build 0; HEAD 4cf4cb4). 80I2B closed 2026-11-22.

Verified facts (planner, 2026-11-22, owner's PC, read only, `--no-optional-locks`):
- Repo: `feature/trace-ui` 4cf4cb4; worktrees: main and `.claude/worktrees/phase-75-email-code-login-5aad3b`
  (0a77e73); `git status --short` 202 lines (this prompt file adds one).
- `src/pages/TemplateVerificationListPage.tsx` (162 lines, LF): imports :23-28 (`useState` from React :23);
  `LIST_TEXT` :33-37; `Row` holds `template: RecorderTemplate` (the template's `status` is shown in the second column
  :138); the component :81-162: state `rows` :83, `error` :84; `load` :86-101 reads every template with
  `version > 0` (:89), sorts by name (:95); the render :107-162: loading :117-118, the "none" sentence when
  `rows.length === 0 && !error` :119-120, the table :121-158 with `rows.map` :135 and `data-testid="verification-row"`
  :136.
- `RecorderTemplate.status` is `'draft' | 'active' | 'archived'` (`src/types/index.ts:1253`).
- `src/pages/__tests__/phase80i2bListAndMenu.test.tsx` (245 lines, LF): `template(id, name, version, status = 'active')`
  :119-121; `renderList()` :133-142; the list fixture :147-157 has ONE archived template, `template('t-prepared',
  'C prepared', 1, 'archived')` :150; the rows test :184-202 expects it at :195; the count test :204-211 expects 7 rows
  at :206.

The problem: archived templates are listed with the active ones, so a Technician sees templates the laboratory no
longer uses.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_80I2C_PROMPT_HIDE_ARCHIVED.md — this file
  - src/pages/TemplateVerificationListPage.tsx (whole, 162 lines) — the page you change
  - src/pages/__tests__/phase80i2bListAndMenu.test.tsx :1-82 and :117-245 — the mocks and helpers your new test copies,
    and the two lines Task 2 changes
  Nothing else. Do not survey the codebase.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected: branch
feature/trace-ui at 4cf4cb4; two worktrees (the main folder and .claude/worktrees/phase-75-email-code-login-5aad3b,
which you must not touch); 203 status lines; a dev server, if any, running from C:\Users\seela\Desktop\LIMS-New.

## BASELINE — required (the previous final run had a failure, the known flake)
Previous RESULT: docs/completed/PHASE_80I2B_RESULT.md — final 313 files / 5733 tests, 1 failed (phase79dCorrections
3c, passed alone), tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_80I2B_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

Report the list (expected empty). Then run npx vitest run --reporter=dot and npx tsc --noEmit once and record those
counts as the baseline. If a failure other than phase79dCorrections appears, run it alone once, report, and STOP.

## Task 1 — The tick box and the filter (V86)
In src/pages/TemplateVerificationListPage.tsx only:
  1a. A state `showArchived`, false at first (not remembered: no localStorage, no URL parameter).
  1b. Above the table, once rows are loaded: a checkbox with the label `Show archived templates (<n>)`, n = the number
      of loaded rows whose template.status === 'archived'. Shown only when n > 0.
  1c. The rows shown = all loaded rows when showArchived, else the rows whose template.status !== 'archived'. Compare
      with 'archived' exactly; a 'draft' or 'active' template, and a row whose versions or records could not be read,
      is never hidden for any other reason. load(), the reads and the sort are unchanged.
  1d. When rows were loaded, none is shown because all are archived, and the box is not ticked: the sentence
      "Every listed template is archived. Tick Show archived templates to see them." (add it to LIST_TEXT). The "none"
      sentence (:119-120) stays for no loaded row at all.
  1e. Update the header comment (one or two lines naming 80I2C / V86). Nothing else in the file changes.

## Task 2 — The two existing expectations (owner's leave, 2026-11-22 11:04)
In src/pages/__tests__/phase80i2bListAndMenu.test.tsx ONLY these two edits:
  - delete line 195, exactly
          ['C prepared', 'archived', 'v1', 'Prepared'],
  - line 206, exactly
        await waitFor(() => expect(screen.getAllByTestId('verification-row').length).toBe(7));
    becomes
        await waitFor(() => expect(screen.getAllByTestId('verification-row').length).toBe(6));
If either line is not exactly as quoted, STOP. Show both diffs in the RESULT.

## Task 3 — New tests
New file src/pages/__tests__/phase80i2cHideArchived.test.tsx, with the mocks and helpers of the 80I2B list test copied
(not imported from it):
  a. By default an archived row is not shown, and every non-archived row is (an 'active' one, a 'draft'-status one with
     version > 0 and a stored version, and one whose records could not be read).
  b. The box reads "Show archived templates (2)" for two archived templates; ticking it shows them with "archived" in
     the second column, in name order among the others; unticking hides them again; no service call is made by the box
     (getAllTemplates, getAllVersions and listForTemplate call counts unchanged after ticking).
  c. No archived template: no box.
  d. Only archived templates: the 1d sentence, and the box; ticking shows them.
  e. No published template at all: the existing "none" sentence, no box.

## Task 4 — Final checks
    npx vitest run --reporter=dot      (whole suite — always)
    npx tsc --noEmit                   (always)
    npm run build                      (required — an existing source file is edited)
Read only each run's summary: test files / tests / failed, and the exit code. If anything fails, list the failing
files, run each alone once, and report both results. Do not change them.

## Task 5 — Report
Write docs/PHASE_80I2C_RESULT.md with: 1 the pre-work output with HEAD and full paths; 2 the baseline list and counts;
3 the files touched with lines before -> after and LF kept; the page diff; the two test diffs of Task 2; 4 the new
tests (count, names); 5 final vitest / tsc / build counts and exit codes; 6 deviations and prompt errors found.

## Constraints
  - Touch ONLY src/pages/TemplateVerificationListPage.tsx, the two lines of Task 2, the new test file and the RESULT.
    Anything else, stop and ask.
  - Do NOT modify existing tests beyond Task 2. Do NOT add dependencies.
  - Do NOT change the service, the menu (Layout.tsx), App.tsx, the verification page or the Recorder Templates list.
  - Do not commit, push or deploy. Do not touch the worktree .claude/worktrees/phase-75-email-code-login-5aad3b.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_80I2C_RESULT.md` shows the pre-work as expected, the baseline run, only the named files touched, the two
   test lines changed exactly as Task 2, the new tests passing, the final suite with no failure other than the known
   flake (passes alone), tsc exit 0, build exit 0.
2. The planner reads the page diff and the test diffs against this prompt.
3. The owner, on the dev server (`npm run dev`), opens the side menu -> Template Verification: no archived template in
   the table; ticks "Show archived templates (n)": the archived ones appear with "archived" in Template status;
   unticks: they are gone. Then the owner closes 80I2C.
