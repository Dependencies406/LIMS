# Phase 80K4 — fix the stale test title in phase80i1TemplateVerificationPage.test.tsx

## Model and effort
**Claude Sonnet 5.5 · Effort: Medium**
One text change inside one test title, fully specified, with the expected file MD5 given. STOP (do not work around) if:
the branch or HEAD differ from below; the file's MD5 before the edit differs; line 315 does not read as stated; the
MD5 after the edit differs.

## Context for a fresh session
- Ruling: `docs/PHASE_80K3_STATUS.md`, V142 (owner, 2026-11-25, Q105 B): the stale test title is left for a later
  small phase. Owner choices for this phase (2026-11-26, chat "เริ่มงาน แก้ชื่อเทสต์ที่ล้าสมัย"): phase name 80K4;
  new title wording "the old validation route is gone and goes to Jobs (V126)"; run only this test file; agreed the
  five statements (GOAL / ACCEPTANCE / SCOPE / BLAST RADIUS / NOT DOING).
- Origin: `docs/completed/PHASE_80K1_CLOSEOUT.md` item 5: the test still passes, but its title "stays admin-only" is
  stale; since 80K1 removed the old Template Validation page and its route (V126), `/recorder-templates/:id/validation`
  falls to the `*` route (`src/App.tsx:212`, `<Navigate to="/jobs" replace />`). The test body already checks exactly
  that (it expects 'Jobs page' and no 'Old validation page'); only the title is wrong.
- Verified facts (planner, 2026-11-26 10:0x, read only on the owner PC):
  - `src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx`: 651 lines, LF, no BOM, ends with a newline,
    MD5 be89428fc9ff31b6005bfa59cdedce7e. It is ALREADY modified against HEAD by the uncommitted 80K1 work (that is
    expected; do not touch those changes). The old note ":326-329" is now :315-329 because 80K1 removed lines above.
  - Line 315 reads exactly:
    `  it('renders the page for a signed-in NON-admin user; the old validation route stays admin-only', async () => {`
  - The text `stays admin-only` occurs once in the file (line 315 only).
  - Replacing `the old validation route stays admin-only'` with
    `the old validation route is gone and goes to Jobs (V126)'` (planner, on a copy outside the repo) gives 651
    lines, MD5 adf961a6d69dc2191093601d072d1955, and `diff` shows line 315 only.
  - The planner searched every test title in `src/` for stale wording about the old validation page / route / button;
    this is the only one.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_80K4_PROMPT_STALE_TEST_TITLE.md — this file
  - src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx lines 310-332 only
Do NOT read anything else. The map is in this prompt; do not re-survey the repository.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected: branch feature/trace-ui at f78d7d6. Worktrees: the main folder, plus
claude/phase-75-email-code-login-5aad3b marked "prunable" — known; do NOT prune or touch it.
`git status --short`: 80 lines expected (the uncommitted 80K work, untracked files, and this prompt). Report the
count; if it differs, list the lines that are not 80K / docs / the known untracked items and STOP.
A dev server is not needed for this phase; just report where any node.exe runs from.

## BASELINE — this test file only (owner choice)

    npx vitest run src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx --reporter=dot

Record: test files / tests / failed and the exit code. Expected: 1 file, 0 failed. If anything fails, run it once
more; if it still fails, STOP and report (do not edit).

## Task 1 — Gate: the file is exactly as this prompt says (nothing else starts until this passes)

    (Get-FileHash src\pages\__tests__\phase80i1TemplateVerificationPage.test.tsx -Algorithm MD5).Hash
        (expect: BE89428FC9FF31B6005BFA59CDEDCE7E)
    (Get-Content src\pages\__tests__\phase80i1TemplateVerificationPage.test.tsx).Count
        (expect: 651)
    Select-String -Path src\pages\__tests__\phase80i1TemplateVerificationPage.test.tsx -Pattern 'stays admin-only' |
      Select-Object LineNumber
        (expect exactly: 315)

Then read line 315 and confirm it reads exactly:
  it('renders the page for a signed-in NON-admin user; the old validation route stays admin-only', async () => {
Any difference: STOP and report. Do not edit.

## Task 2 — Change the title on line 315

On line 315 ONLY, replace
  the old validation route stays admin-only'
with
  the old validation route is gone and goes to Jobs (V126)'
so the line reads:
  it('renders the page for a signed-in NON-admin user; the old validation route is gone and goes to Jobs (V126)', async () => {
Change nothing else: no other line, no reformatting, keep LF line endings, no BOM, keep the final newline. Do not
touch the test body (lines 316-329) or the uncommitted 80K1 changes elsewhere in the file.

Check:

    (Get-FileHash src\pages\__tests__\phase80i1TemplateVerificationPage.test.tsx -Algorithm MD5).Hash
        (expect: ADF961A6D69DC2191093601D072D1955)
    (Get-Content src\pages\__tests__\phase80i1TemplateVerificationPage.test.tsx).Count
        (expect: 651)
    Select-String -Path src\pages\__tests__\phase80i1TemplateVerificationPage.test.tsx -Pattern 'admin-only'
        (expect: no output)

and read line 315 as it now reads.
If the MD5 differs: do NOT try other edits and do NOT use git restore (the file holds uncommitted 80K1 work).
Change line 315 back to the exact text quoted in Task 1, check the MD5 is BE89428FC9FF31B6005BFA59CDEDCE7E again,
report what you did and what you saw, and STOP.

## Task 3 — Final check (this test file only, owner choice)

    npx vitest run src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx --reporter=dot

Expected: the same file / test counts as the baseline, 0 failed, exit 0. In the output (or with
--reporter=verbose if dot does not show names), confirm the test with the NEW title ran and passed.
No full suite, no tsc, no build in this phase (a string inside a test title changes no type and no app code).
If it fails, run it once more and report both results. Do not change anything.

## Task 4 — Report
Write docs/PHASE_80K4_RESULT.md containing:
  1. Pre-work output in full (branch, HEAD, worktree list, `git status --short` count, node.exe command lines).
  2. Baseline run: files / tests / failed, exit code.
  3. Task 1 outputs (MD5, line count, the Select-String line number, line 315 as read).
  4. Task 2 outputs (MD5, line count, the Select-String result, line 315 as it now reads).
  5. Final run: files / tests / failed, exit code, and the line showing the new title passed.
  6. Anything in this prompt you found to be wrong.
Write the RESULT in plain English, LF line endings.

## Constraints
  - Touch ONLY src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx (line 315) and
    docs/PHASE_80K4_RESULT.md. Anything else, stop and ask.
  - Do NOT change any expect / assertion, any other test, any source file, any rules file, any other doc.
  - Do NOT deploy anything (V143: nothing here needs a deploy).
  - Do NOT commit, stash, reset, checkout or restore anything (V151: the owner commits later, on his own timing).
  - Do NOT prune, remove or touch any worktree or branch.
  - Do NOT add dependencies.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_80K4_RESULT.md` exists and shows: pre-work as expected; Task 2 MD5
   ADF961A6D69DC2191093601D072D1955, 651 lines, no 'admin-only' left; the final run of the file with the same counts as
   the baseline, 0 failed, and the new title passed. The owner brings it back to the planner for VERIFY.
2. No owner dev-server check (nothing in the app changes). No deploy (V143). No commit (V151).
