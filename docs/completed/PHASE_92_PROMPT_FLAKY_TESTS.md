# Phase 92 — Make the flaky 89A / 89B / 80I tests stable

## Model and effort
**Claude Opus 5.5 · Effort: High**
One small app edit in a file with existing callers and 40 tests (the Preview PDF panel), plus wait / timeout lines in six
test files. The hard part is the panel edit: it must remove a transient state without changing what the panel shows once
loading is done, and without touching any renderer, resolver or print service. Stop (do not work around) if: the gate
facts below do not match the disk; `vi.setConfig` does not exist or does not work per file in the installed Vitest; or any
existing assertion would have to change.

## Context for a fresh session
- Previous RESULT: `docs/completed/PHASE_91_RESULT.md` — final full suite 337 files / 6199 tests, **7 failed** (flaky,
  accepted by owner), HEAD `f78d7d6`, branch `feature/trace-ui`. Previous flaky-test fix: `docs/completed/PHASE_81D_RESULT.md`
  (same pattern: longer waits, no assertion changed).
- Repository since then (planner, read-only, 2026-12-07 ~15:45 +07): two commits on `feature/trace-ui` at 15:36 and 15:38 +07,
  `e1034e1` "Phases 80K-91 …" and `f158219` "Phases 73 and 90 …"; HEAD `f158219`. All 7 files of this phase are
  committed in that HEAD and unchanged on disk (`git diff HEAD --stat` empty; md5s in Task 1 read after the commits).
  `git status --short`: 2 lines, both this phase's planner docs (`docs/PHASE_92_PROMPT_FLAKY_TESTS.md`, `docs/PHASE_92_STATUS.md`).
- The 7 failures, read by the planner from `test-results/vitest-report.json` (Phase 91 AFTER run, 6199 tests, 7 failed):

| Test | File:line of failure | Duration | Message |
|---|---|---|---|
| 89A "empty lists say so" | phase89aBuilderPreview.test.tsx:407 | 0.27 s | expected 'existing' to be 'sample' |
| 89B "automatic Sample for records: …" | phase89bBuilderPreviewPlaceholders.test.tsx:538 | 0.32 s | expected 'existing' to be 'sample' |
| 89B "switching back to Existing data …" | phase89bBuilderPreviewPlaceholders.test.tsx:554 | 0.15 s | expected 'existing' to be 'sample' |
| 89A "owner ruling A: a draft is evaluated …" | clickPreview waitFor (phase89aBuilderPreview.test.tsx:202) | 1.64 s | expected true to be false (Preview still disabled after the 1 s default) |
| 80I1 "3e … one number cell and one tick box …" | test timeout | 30.4 s | STACK_TRACE_ERROR (Vitest test timeout) |
| 80I2B "4e … a signature larger than the room …" | test timeout | 30.6 s | STACK_TRACE_ERROR |
| 80I3C "a: with approve …" | test timeout | 40.1 s | STACK_TRACE_ERROR |

  Same report, passing but close: 80I3B "a: after the 'Prepared by' line …" 27.4 s.
- `vite.config.ts:44` `testTimeout: 30000`, `:45` `hookTimeout: 30000` (whole suite). Not to be changed.

### Cause 1 — transient "No records" state in the panel (the three 'existing' vs 'sample' failures)
`src/components/PdfTemplateBuilderPreviewPanel.tsx` (585 lines, md5 2da8a3c3fe6e3bbc83af232c117dbd7a):
- `:142` `fillWith` starts `'existing'`; `:147-154` `chooseAutomatically` sets `'sample'` once.
- `:183-205` jobs load: sets `jobs` ready, `jobId` = first job, and `defaultRecordKeyRef` = `"<job id>|<first item id>"`.
- `:250-254` effect on `[isRecordScope, jobId]`: `setItemId(equipment[0]?.id ?? '')`.
- `:257-293` records effect on `[isRecordScope, job?.id, itemId]`: `:260-262` when `!job || !itemId` it sets
  `records = { state: 'ready', items: [] }` and returns, with no `chooseAutomatically` call.
- `:478-483` render: `records.state === 'ready'` with an empty list shows `EMPTY_TEXT.records` = "No records to preview with yet.".
- Sequence after the jobs load (records modules): the commit that sets `jobId` runs both effects; the records effect still
  sees `itemId === ''` (the item effect's `setItemId` has not applied yet) → records "ready, empty" → the page shows
  "No records to preview with yet." while Fill with is still `existing`. The next commit sets `itemId`, the real request runs,
  and only then `chooseAutomatically(true)` flips to `sample`. A test that `findByText`s the message and then reads Fill with
  synchronously (89A:405-407, 89B:536-538, 89B:552-554) can land in that window. The same flash is visible on screen.
  (Planner analysis from reading the code — the RESULT must confirm or refute it.)

### Cause 2 — waits too short under full-suite load
- `phase89aBuilderPreview.test.tsx:201-206` and `phase89bBuilderPreviewPlaceholders.test.tsx:459-464` `clickPreview()`:
  `:202` / `:460` `await waitFor(() => expect(previewButton().disabled).toBe(false));` — Testing Library default 1 s.
- 80I page tests take 20-40 s under the full suite against the 30 s test timeout.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_92_PROMPT_FLAKY_TESTS.md — this file (the Context section is the map; do not re-survey)
  - src/components/PdfTemplateBuilderPreviewPanel.tsx lines 139-300 and 440-500 only
  - docs/completed/PHASE_81D_RESULT.md section 4 only — the accepted pattern for longer waits

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui at f158219 (if HEAD differs, STOP and report). Expected worktrees: the main folder plus
.claude/worktrees/phase-75-email-code-login-5aad3b (prunable) — do NOT touch it.
A running dev server is fine; do not stop it. Record its PID and command line.

## BASELINE — required (Phase 91 did not close with 0 failed)
    npm test
    npx tsc --noEmit
Record test files / tests / failed and each exit code; list the failing test names (from the summary,
or from test-results/vitest-report.json). Do not fix anything yet.

## Task 1 — Gate (nothing else starts until this passes)
1. md5 (Get-FileHash -Algorithm MD5) and line count of these 7 files must be:
     src/components/PdfTemplateBuilderPreviewPanel.tsx                       2da8a3c3fe6e3bbc83af232c117dbd7a  585
     src/components/__tests__/phase89aBuilderPreview.test.tsx                57308258649a5f78e5ae65482db997da  510
     src/components/__tests__/phase89bBuilderPreviewPlaceholders.test.tsx    824508dd319aa296bffd826ff4131039  631
     src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx          693043e4bdb2d7d7a6b9aa82a929f821  652
     src/pages/__tests__/phase80i2bPreparerSection.test.tsx                  27b9a8e5427057b24a0de461e0c9bb19  596
     src/pages/__tests__/phase80i3bReviewApprove.test.tsx                    e7a2553caeef61f23e2a926f9776e493  (report)
     src/pages/__tests__/phase80i3cCorrection.test.tsx                       ea08eecd98f0542e1f4481a52ea79b5a  722
   (md5 values were read on 2026-12-07 after commit f158219 with Linux md5sum; lower/upper case does not matter.)
   Also: `git diff HEAD --stat -- <these 7 files>` must be empty.
2. The anchors in Context (:142, :147-154, :250-254, :257-293, :260-262, :478-483; 89A :201-206, :405-407;
   89B :459-464, :536-538, :552-554) say what Context says. Report each.
3. In node_modules/vitest (report the installed version from its package.json): confirm `vi.setConfig`
   exists and that a call at the top level of one test file changes testTimeout for that file only
   (cite the Vitest source or type comment you read). If it does not, STOP and report — do not pick
   another mechanism on your own.
4. Confirm or refute Cause 1 by reading the code (the order of the two effects and the state each one sees).
   If refuted, STOP and report.

## Task 2 — Panel: no "empty" records state while the first item is still being chosen
In PdfTemplateBuilderPreviewPanel.tsx, records effect (:257-293) only:
when `job` is set, `itemId` is empty AND the job has at least one equipment item, set
`records = { state: 'loading' }` (shown as "Loading records…" by :478-479) instead of `ready, []`, and return.
Keep `ready, []` for: no job, and a job with no equipment (that case is rendered by :461 `equipment.length === 0`
anyway). Do not change: chooseAutomatically, the jobs / staff loading, defaultRecordKeyRef, the item effect,
canPreview, the render paths, any import. Add one short comment "Phase 92:" saying why.
Target: once loading is done the panel shows exactly what it showed before (same text, same Fill with value,
same pickers); only the transient "No records … / existing" frame is gone.

## Task 3 — Longer waits in tests (no assertion changes)
a. phase89aBuilderPreview.test.tsx:202 and phase89bBuilderPreviewPlaceholders.test.tsx:460 — give that
   waitFor `{ timeout: 10000 }`, with a one-line "Phase 92:" comment (pattern of 81D AFTER_BACK).
   Nothing else in either file changes. Lines 407 (89A), 538 and 554 (89B) are NOT edited.
b. The four 80I page files — directly under the existing `import { ... } from 'vitest';` line
   (80I1 :17, 80I2B :20, 80I3B :19, 80I3C :16; confirm), add:
       // Phase 92: these page tests take 20-40 s under the full suite (Phase 91 run); the suite limit is 30 s.
       vi.setConfig({ testTimeout: 90_000 });
   (Exact form as confirmed in Task 1.3; if the file's imports make the call illegal there, put it right
   after the last import and say so.) Nothing else in these files changes.

## Task 4 — Proof
1. Each of the 6 test files alone, 10 runs each (60 runs):
       npx vitest run <file> --reporter=dot ; $LASTEXITCODE
   Table: file, run, tests, failed, exit, duration.
2. Full suite 3 runs: `npm test` ; $LASTEXITCODE. Table: files / tests / failed / exit / duration;
   list any failing test with its message. Any failure → run that file alone 3 times and report; do not
   change anything to make it pass.
3. npx tsc --noEmit ; $LASTEXITCODE
4. npm run build ; $LASTEXITCODE   (required: an existing source file is edited)
Read only summaries.

## Task 5 — Report
Write docs/PHASE_92_RESULT.md with: pre-work output incl. HEAD and node.exe processes; baseline counts and
failing names; Task 1 results (md5s, anchors, Vitest version + what you read about vi.setConfig, Cause 1
confirmed/refuted with your reasoning); full `git diff` of the 7 files; md5 + line count of each after;
the Task 4 tables; tsc and build exit codes; `git status --short` before and after
(expected after = before + the 7 files as M + docs/PHASE_92_RESULT.md as ??; test-results/ is git-ignored);
anything in this prompt that was wrong.

## Constraints
  - Touch ONLY the 7 files above and docs/PHASE_92_RESULT.md. Anything else, stop and ask.
  - Do NOT change any existing assertion, test name, mock, or test order. Only the lines named in Task 3.
  - Do NOT touch vite.config.ts, package.json, renderers, pdfDataResolver, print services, Firestore code.
  - Do NOT add dependencies. Do NOT commit, stash, reset, restore, checkout or deploy.
  - Do NOT touch the phase-75 worktree or any branch.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. RESULT shows: 6 files × 10 solo runs all 0 failed / exit 0; full suite 3 × `npm test` all 0 failed / exit 0;
   tsc 0; build 0; only the 7 named files changed; no assertion line changed.
2. Planner Chrome check (dev server, read-only, Save never clicked, tab closed): PDF Template Builder → a record
   template (e.g. Force ISO 7500-1 Certificate) → Preview PDF: opens on "Sample data [placeholders]" by itself when the
   default job's first item has no record, as in the 89B check; switching Fill with to Existing shows Job / Item and
   "Loading records…" then the record list or "No records to preview with yet.".
