# Phase 81D — make four flaky tests stable (V164, 80I3C test c, the two phase77 Back tests)

**Revision 2 (2026-11-26 15:2x).** The first run STOPPED at the baseline with no edit made: 80I3C test "c" (:505)
failed 3 / 3 alone (see Context). Owner ruling V176 adds edit 2d. Everything already done in that run (pre-work,
Task 1 gate) matched; do it again anyway, the whole prompt from the top.

## Model and effort
**Claude Sonnet 5.5 · Effort: Medium**
Two test files only, every edit given as exact text with the expected MD5 after it. No app code changes. STOP (do not
work around) if: the branch or HEAD differ from below; a file's MD5 before the edit differs; an old block is not found
exactly once; an MD5 after the edit differs; one of the four target tests fails after the edit.

## Context for a fresh session
- Owner rulings (2026-11-26, chat "เริ่มงาน แก้ test ที่ไม่เสถียร (V164)", all as choices): phase name 81D; V164 fixed by
  reading the toast as it appears (the test records every toast drawn, instead of reading the screen after a reload);
  scope widened to the two flaky phase77 tests; proof = each file alone 10 times + one full suite run. The owner
  agreed the five statements (GOAL / ACCEPTANCE / SCOPE / BLAST RADIUS / NOT DOING).
- V164 (`docs/PHASE_81C_STATUS.md`): `src/pages/__tests__/phase80i3cCorrection.test.tsx` "a: with approve ..." fails at
  :458 `expect(toasts()).toContain('Correction draft created.')` with `[]`. Seen: 80J3 final run (passed alone 15/15),
  81A correction (failed alone 4/4), passed in 81B. Mechanism (planner reading, not proven): the page calls
  `success(...)` before `await load()` (`src/pages/TemplateVerificationPage.tsx:372-382`); `showToast` removes the toast
  after 3000 ms of real time (`src/hooks/useToast.tsx:32-39`); the test reads the screen only after the reloaded
  draft is drawn (:457), so on a slow PC the toast is already gone. Test "e" in the same file reads its toast
  ("Reason saved.") right after the click (:552) and has never failed.
- phase77 (`src/pages/__tests__/phase77WorkEntryPage.test.tsx`, renders the whole `App`): "summary → Save ..." (:252)
  and "opening and leaving without typing ..." (:311) fail only in full-suite runs, always right after
  `await act(async () => window.history.back())`, when `findByRole('button', { name: 'Add work entry' })` runs out of
  Testing Library's 1 s default (:276 and :334). Seen in 79C (both), 80H (:276), 80J3 deploy attempt 2 (:334); alone
  they passed 10/10 three times (79C) and 10/10 (80H, 80J3).
- Found by the first run of this prompt (2026-11-26 15:1x, Claude Code, baseline, file alone 3 / 3): 80I3C test "c: the
  question cancelled ..." fails at :505 `expect(toasts()).not.toContain('Correction draft created.')` with
  `['Correction draft created.', <the refusal>]`; test a passed all 3 runs. Cause (Claude Code reading, confirmed by
  the planner): the toast list in `useToast.tsx` is module-level and shared by every test in the file; test a's toast
  lives 3 s of real time, `afterEach` does not clear it, and on a fast PC test c reads the screen before it expires.
  The reverse of V164. Owner ruling V176 (choice): fix c in 81D the same way, reading the record of shown toasts
  (`shownToasts` is emptied in beforeEach; a toast id already seen in test a is not recorded again in c).
- Verified facts (planner, 2026-11-26 15:xx, read only on the owner PC): branch `feature/trace-ui` at f78d7d6; both
  test files are TRACKED and UNMODIFIED (`git status --short` shows neither); both LF, no BOM, end with a newline.
  - phase80i3cCorrection.test.tsx: 702 lines, MD5 18d304651d9950886755f455e923dd5a. `React` (default import, :15) and
    `waitFor` (:17) are already imported.
  - phase77WorkEntryPage.test.tsx: 373 lines, MD5 888b2de43e69801d73c956e2932a81ee. Lines 273 and 332 read
    `    await screen.findByText('Work note');`, lines 276 and 334 read
    `    await screen.findByRole('button', { name: 'Add work entry' });`; each follows a `window.history.back()` line.
    The text `findByText('Work note')` occurs 13 times in the file, so edit by line number, not by search-and-replace.
  - The planner applied every edit below to copies outside the repo: phase80i3c -> 721 lines, MD5
    fe77746fa633c1b734758a1a1793c877; phase77 -> 376 lines, MD5 fab0dcfe997563c82639c5495fc86338; LF, final newline.
  - Full-suite baseline carried from `docs/completed/PHASE_81B_RESULT.md` §(final): 315 files / 5800 tests, 0 failed,
    exit 0. Since then only docs/ changed (81C was docs only; planner `find -newer` outside docs/, node_modules, .git,
    dist, .claude, test-results: empty).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_81D_PROMPT_FLAKY_TESTS.md — this file
  - src/pages/__tests__/phase80i3cCorrection.test.tsx lines 315-410 and 440-470
  - src/pages/__tests__/phase77WorkEntryPage.test.tsx lines 150-160, 250-280 and 310-336
  - src/hooks/useToast.tsx (62 lines)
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
claude/phase-75-email-code-login-5aad3b — known; do NOT prune or touch it.
`git status --short`: 96 lines expected (the uncommitted 80K / 81 work, untracked files, and this prompt). Report the
count; neither test file of this phase may appear in it. If either appears, STOP.
A dev server is not needed. If one is running, say so (it adds load); do not stop it.

## BASELINE
Full suite: carried from 81B (315 files / 5800 tests, 0 failed). Do not run it now.
Before any edit, run each target file alone 3 times and record files / tests / failed / exit for each run:

    1..3 | ForEach-Object { npx vitest run src/pages/__tests__/phase80i3cCorrection.test.tsx --reporter=dot; "80I3C RUN $_ EXIT $LASTEXITCODE" }
    1..3 | ForEach-Object { npx vitest run src/pages/__tests__/phase77WorkEntryPage.test.tsx --reporter=dot; "P77 RUN $_ EXIT $LASTEXITCODE" }

Expected test counts: 80I3C 15 tests, phase77 10 tests. A failure of a TARGET test here is NOT a stop (80I3C "a" and
"c"; phase77 "summary → Save ..." and "opening and leaving ..."); record which test failed and its message. Test "c"
is expected to fail on a fast PC (Context). A failure of any OTHER test in these files: STOP and report.

## Task 1 — Gate (nothing is edited until every line passes)

    (Get-FileHash src\pages\__tests__\phase80i3cCorrection.test.tsx -Algorithm MD5).Hash   (expect 18D304651D9950886755F455E923DD5A)
    (Get-Content src\pages\__tests__\phase80i3cCorrection.test.tsx).Count                  (expect 702)
    (Get-FileHash src\pages\__tests__\phase77WorkEntryPage.test.tsx -Algorithm MD5).Hash   (expect 888B2DE43E69801D73C956E2932A81EE)
    (Get-Content src\pages\__tests__\phase77WorkEntryPage.test.tsx).Count                  (expect 373)

Read phase77 lines 272-276 and 331-334 and confirm they are exactly the four lines named in "Verified facts", each
preceded by a `window.history.back()` line. Any difference: STOP and report.

## Task 2 — phase80i3cCorrection.test.tsx (V164): record every toast drawn

Four replacements. Each OLD block must occur exactly once; replace it with NEW exactly (spaces as shown, LF).

2a. OLD (lines 322-324):
function Toasts() {
  const { toasts } = useToast();
  return (
NEW:
/**
 * 81D (V164): every toast message drawn so far in the current test, in order. A toast is removed after 3 s of real
 * time (src/hooks/useToast.tsx), so a test that reads the screen only after a slow reload can miss a toast that was
 * shown. Emptied in beforeEach; a toast id is recorded once, so a toast left over from an earlier test is not counted.
 */
const shownToasts: string[] = [];
const seenToastIds = new Set<string>();

function Toasts() {
  const { toasts } = useToast();
  React.useEffect(() => {
    for (const t of toasts) {
      if (seenToastIds.has(t.id)) continue;
      seenToastIds.add(t.id);
      shownToasts.push(t.message);
    }
  }, [toasts]);
  return (

2b. OLD (lines 382-383):
beforeEach(() => {
  PERMS.held = new Set([APPROVE]);
NEW:
beforeEach(() => {
  shownToasts.length = 0;
  PERMS.held = new Set([APPROVE]);

2c. OLD (lines 458-459):
    expect(toasts()).toContain('Correction draft created.');
    expect(SVC.listForTemplate).toHaveBeenCalledTimes(2);
NEW:
    // 81D (V164): read from the record of shown toasts, not the screen; the toast may be gone by now on a slow PC.
    await waitFor(() => expect(shownToasts.filter((m) => m === 'Correction draft created.')).toHaveLength(1));
    expect(SVC.listForTemplate).toHaveBeenCalledTimes(2);

2d. OLD (lines 504-505, test "c"):
    expect(reasonBox().value).toBe('typed reason');
    expect(toasts()).not.toContain('Correction draft created.');
NEW:
    expect(reasonBox().value).toBe('typed reason');
    // 81D: read from the record of shown toasts. The screen can still hold test a's toast (it lasts 3 s of real time
    // and the toast list is shared by the whole file), which made this check fail on a fast PC.
    expect(shownToasts).not.toContain('Correction draft created.');
(The pair `expect(reasonBox().value).toBe('typed reason');` + that toast line occurs once; the reasonBox line alone
occurs more than once, so match the two lines together.)

Check: MD5 FE77746FA633C1B734758A1A1793C877, 721 lines; `git diff --stat` on the file shows 21 insertions,
2 deletions. Test "e" (:552 before, `toasts()` containing 'Reason saved.') is NOT changed.

## Task 3 — phase77WorkEntryPage.test.tsx: a longer wait after browser Back (4 lines + one constant)

3a. OLD (line 155, once):
const typeIn = (el: Element, value: string) => fireEvent.change(el, { target: { value } });
NEW:
const typeIn = (el: Element, value: string) => fireEvent.change(el, { target: { value } });
// 81D: after a browser Back the whole App renders again; under the full suite's load that took longer than Testing
// Library's 1 s default (79C, 80H, 80J3 runs). What is checked is unchanged; only the wait is longer.
const AFTER_BACK = { timeout: 5000 };

3b. After 3a every later line moves down by 3. Change ONLY these four lines (old number -> new number):
  273 -> 276:  `    await screen.findByText('Work note');`
            to `    await screen.findByText('Work note', undefined, AFTER_BACK);`
  276 -> 279:  `    await screen.findByRole('button', { name: 'Add work entry' });`
            to `    await screen.findByRole('button', { name: 'Add work entry' }, AFTER_BACK);`
  332 -> 335:  `    await screen.findByText('Work note');`
            to `    await screen.findByText('Work note', undefined, AFTER_BACK);`
  334 -> 337:  `    await screen.findByRole('button', { name: 'Add work entry' });`
            to `    await screen.findByRole('button', { name: 'Add work entry' }, AFTER_BACK);`
Do NOT change the other `findByText('Work note')` lines, nor the test "after typing ..." (:338 before, :341 after).

Check: MD5 FAB0DCFE997563C82639C5495FC86338, 376 lines; `git diff --stat` on the file shows 7 insertions,
4 deletions; `Select-String -Pattern 'AFTER_BACK'` lists exactly lines 158, 276, 279, 335, 337.

If an MD5 differs after Task 2 or Task 3: do not try other edits; show `git diff` of that file, report, and STOP.
Do not restore, checkout or stash (CLAUDE.md; the owner decides).

## Task 4 — Type check of the two test files
`tsconfig.json` excludes `src/**/__tests__/**`, so `npx tsc --noEmit` does not see them. Do as 80H2 / 80G did: a
scratch tsconfig OUTSIDE the repo that extends the repo config and includes only these two files (and their imports);
confirm with `--listFiles` that both are included; report the exit code. Then run `npx tsc --noEmit` (repo config)
and report its exit code. Delete nothing in the repo; the scratch config stays outside it.

## Task 5 — Proof (owner choice: each file alone 10 times + one full suite)

    1..10 | ForEach-Object { npx vitest run src/pages/__tests__/phase80i3cCorrection.test.tsx --reporter=dot; "80I3C RUN $_ EXIT $LASTEXITCODE" }
    1..10 | ForEach-Object { npx vitest run src/pages/__tests__/phase77WorkEntryPage.test.tsx --reporter=dot; "P77 RUN $_ EXIT $LASTEXITCODE" }
    npx vitest run --reporter=dot

Expected: 20 / 20 file runs exit 0 with the same test counts as the baseline (15 and 10); full suite 315 files /
5800 tests, 0 failed, exit 0.
- If any of the four target tests fails in any run: STOP and report the run, the line and the full message. Do not
  change anything further (the planner reads it).
- Full run, another test fails: run that file alone once; report both results. A vitest
  `[vitest-worker]: Timeout calling "onTaskUpdate"` "Unhandled Error" with no test named (known, outside this phase):
  run the full suite once more with nothing else running and report both runs.
- No `npm run build` (no app file changes).

## Task 6 — Report
Write docs/PHASE_81D_RESULT.md (plain English, LF) containing:
  1. Pre-work output (branch, HEAD, worktree list, `git status --short` count, node.exe command lines).
  2. Baseline: the 6 single-file runs (files / tests / failed / exit; any failing test with its message).
  3. Task 1 outputs.
  4. Task 2 and Task 3: MD5, line counts, `git diff` of each file in full, the Select-String output.
  5. Task 4: scratch config path, `--listFiles` evidence, both exit codes.
  6. Task 5: a table of the 20 single-file runs and the full run(s) (files / tests / failed / exit / duration).
  7. `git status --short` count at the end (expected 99: 96 + the two test files + this RESULT).
  8. Anything in this prompt you found to be wrong, and every choice it did not decide.

## Constraints
  - Touch ONLY src/pages/__tests__/phase80i3cCorrection.test.tsx, src/pages/__tests__/phase77WorkEntryPage.test.tsx
    and docs/PHASE_81D_RESULT.md (new). Anything else, stop and ask.
  - Do NOT change any other expect / assertion or any other test. Do NOT delete, skip (.skip) or isolate (.only) a test.
  - Do NOT change src/hooks/useToast.tsx, any page, any source file, the vite / vitest config or any global
    Testing Library setting.
  - Do NOT deploy anything (V143). Do NOT commit, stash, reset, checkout or restore anything (V151).
  - Do NOT prune, remove or touch any worktree or branch. Do NOT add dependencies.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_81D_RESULT.md` shows: pre-work as expected; both MD5s after the edits as stated; tsc exit 0 on the
   scratch config and the repo config; 20 / 20 single-file runs exit 0; a full suite run with 0 failed (315 / 5800).
   The owner brings it back to the planner for VERIFY.
2. No owner dev-server check (no app change). No deploy (V143). No commit (V151).
3. After VERIFY and closure, the planner removes these tests from the known-flaky list in the STATUS file.
