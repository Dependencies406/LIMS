# Phase 80K2 — remove the old Template Validation Record rules block

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
One deletion of 87 consecutive lines from `firestore.rules`, fully specified, with the expected result given as a
line count, an MD5 and a numstat. Mechanical, but the file is the live security rules of a production lab, so the
checks are strict. STOP (do not work around) if: the branch or HEAD differ from below; `firestore.rules` is already
modified against HEAD; line 360 or lines 388 / 445 / 446 do not read as stated; the MD5 after the edit differs.

## Context for a fresh session
- Rulings: `docs/PHASE_80K1_STATUS.md`, section "Owner rulings for 80K": V126 (remove the old Template Validation
  Record feature), V128 (keep the old collection's data), V131/V132 (80K2 = rules), and for this phase V139 (80K2
  deploys nothing; final deploy order: R18 paste, then hosting, then rules + indexes), V140 (keep all four
  `indexes: []` exemptions; `firestore.indexes.json` is NOT touched), V142 (no test is touched).
- Previous phase: `docs/completed/PHASE_80K1_RESULT.md` — the app code of the old feature is removed (not committed,
  not deployed). Final: 313 files / 5650 tests, 0 failed; tsc 0; build 0 (RESULT §8, :181-184).
- Verified facts (planner, 2026-11-25 14:5x, read only on the owner PC):
  - `firestore.rules`: 1527 lines, LF, no BOM, ends with a newline, MD5 c7bfcb41dc41d962f8dddb2750c91cfd, not
    modified against HEAD (`git status --short firestore.rules` prints nothing).
  - :358 `    }` closes `match /recorderTemplateActiveLocks/{equipmentTypeId}`; :359 blank.
  - :360 `    // Recorder Template Validations collection (ADR-018 D11 as amended` — start of the old block's comment
    (:360-387).
  - :388 `    match /recorderTemplateValidations/{dossierId} {` ; its sub-collection `match /traces/{traceId}` :436-444;
    :445 `    }` closes the block; :446 blank; :447 `    // Template Verifications (Phase 80H; ...` (the NEW
    feature's comment — it stays).
  - No other line of `firestore.rules` names `recorderTemplateValidations`; no file in `src/` or `functions/src`
    names it or a `traces` collection (grep, no hit).
  - Deleting lines 360-446 (planner, on a copy outside the repo) gives 1440 lines, MD5
    13b65d191f626a0e720c8b31200ffef8, and no occurrence of `recorderTemplateValidations` or `dossier`; the new :358 is
    `    }`, :359 blank, :360 the Template Verifications comment.
  - Four test files read the TEXT of `firestore.rules` (`src/services/__tests__/firestoreRules*.test.ts`); each looks
    up its own block (records, certificateLayouts, certificateLayoutEvents, recordNumberCounters, dataRecordLayouts,
    pdf_templates). None reads the block removed here. The full suite proves it.
- The problem: the app no longer has any code for the old collection (80K1), but the rules still let any signed-in
  user read it and admins write it. Removing the block makes Firestore refuse every app read and write of it (default
  deny). The stored documents stay (V128); only the Firebase console / admin tools can see them.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_80K2_PROMPT_REMOVE_OLD_RULES.md — this file
  - firestore.rules lines 355-450 only — the lines you delete and their neighbours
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
`git status --short`: 64 lines expected (the uncommitted 80K1 work, untracked files, and this prompt). Report the
count; if it differs, list the lines that are not 80K1 / docs / the known untracked items and STOP.

## BASELINE — carried, not run
Previous RESULT: docs/completed/PHASE_80K1_RESULT.md — final 313 files / 5650 tests, 0 failed, tsc exit 0.
Planner: no file outside docs/ is newer than that RESULT. Confirm:

    $since = (Get-Item docs\completed\PHASE_80K1_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

NOTE: the RESULT was MOVED into docs\completed\ by the planner; a move keeps LastWriteTime (planner: the file shows
2026-11-25 07:36:30 UTC = 14:36:30 local). If HEAD is f78d7d6 AND the list is empty: do NOT run the suite now; the
baseline is 313 / 5650 / 0 failed; say so in the RESULT and show the empty list. Otherwise report the list, run
npx vitest run --reporter=dot and npx tsc --noEmit once, and record those counts as the baseline.

## Task 1 — Gate: the file is exactly as this prompt says (nothing else starts until this passes)

    git status --short firestore.rules                       (expect: no output)
    (Get-FileHash firestore.rules -Algorithm MD5).Hash       (expect: C7BFCB41DC41D962F8DDDB2750C91CFD)
    (Get-Content firestore.rules).Count                      (expect: 1527)
    Select-String -Path firestore.rules -Pattern 'recorderTemplateValidations' | Select-Object LineNumber
        (expect exactly: 388, 409, 440, 443)

Then read lines 355-450 and confirm: :358 is `    }`; :359 blank; :360 starts
`    // Recorder Template Validations collection`; :388 is
`    match /recorderTemplateValidations/{dossierId} {`; :445 is `    }`; :446 blank;
:447 starts `    // Template Verifications (Phase 80H`.
Any difference: STOP and report. Do not edit.

## Task 2 — Delete lines 360-446 of firestore.rules

Delete exactly lines 360 to 446 inclusive (87 lines): the old comment, the whole
`match /recorderTemplateValidations/{dossierId}` block with its `traces` sub-block, and the one blank line after it.
Change nothing else: no other line, no reformatting, keep LF line endings, no BOM, keep the final newline.

Check:

    git diff --numstat -- firestore.rules                    (expect: 0  87  firestore.rules)
    (Get-FileHash firestore.rules -Algorithm MD5).Hash       (expect: 13B65D191F626A0E720C8B31200FFEF8)
    (Get-Content firestore.rules).Count                      (expect: 1440)
    Select-String -Path firestore.rules -Pattern 'recorderTemplateValidations|dossier'   (expect: no output)

and read lines 355-362: :358 `    }`, :359 blank, :360 starts `    // Template Verifications (Phase 80H`.
If the MD5 differs: do NOT try other edits. Restore the file with `git restore -- firestore.rules` (the file is
unmodified against HEAD before this task, Task 1), report what you did and what you saw, and STOP.

## Task 3 — Final checks
    npx vitest run --reporter=dot      (whole suite — always)
    npx tsc --noEmit                   (always)
    npm run build                      (required — a deploy follows this phase, V139)
Read only each run's summary: test files / tests / failed, and the exit code.
Expected: 313 files / 5650 tests, 0 failed (this phase adds and removes no test).
If anything fails, list the failing files, run each alone once, and report both results. Do not change them.
Known: some tests are flaky when the PC is loaded (they pass alone); report, do not fix.

## Task 4 — Report
Write docs/PHASE_80K2_RESULT.md containing:
  1. Pre-work output in full (branch, HEAD, worktree list, `git status --short` count, node.exe command lines).
  2. Baseline: the change-list command and its output (empty, carried 313 / 5650 / 0) — or the run counts.
  3. Task 1 outputs (status, MD5, line count, the four line numbers, the seven line checks).
  4. Task 2 outputs (numstat, MD5, line count, the Select-String result, lines 355-362 as they now read).
  5. The full `git diff -- firestore.rules` output.
  6. Final counts: vitest files / tests / failed and exit code; tsc exit code; build exit code.
  7. Anything in this prompt you found to be wrong.
Write the RESULT in plain English, LF line endings.

## Constraints
  - Touch ONLY firestore.rules and docs/PHASE_80K2_RESULT.md. Anything else, stop and ask.
  - Do NOT touch firestore.indexes.json (V140: its four exemptions stay), storage.rules, any test (V142), any
    source file, any other doc.
  - Do NOT deploy anything: no `firebase deploy` of any kind, no `--dry-run` (R18, V139). The owner deploys in the
    final deploy step.
  - Do NOT commit, stash, reset, checkout or restore anything, except the single `git restore -- firestore.rules`
    allowed by Task 2 on an MD5 mismatch.
  - Do NOT prune, remove or touch any worktree or branch.
  - Do NOT delete any Firestore data; this phase does not connect to Firebase.
  - Do NOT add dependencies.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_80K2_RESULT.md` exists and shows: pre-work as expected; Task 2 MD5
   13B65D191F626A0E720C8B31200FFEF8, 1440 lines, numstat `0 87`; vitest 313 files / 5650 tests / 0 failed; tsc 0;
   build 0. The owner brings it back to the planner for VERIFY.
2. Not in this phase (V139): the deploy. At the final deploy step the owner (a) pastes the live Firestore rules into
   the planner chat (R18; expected live = c7bfcb41dc41d962f8dddb2750c91cfd, the 80J2 deploy), (b) runs
   `firebase deploy --only hosting`, (c) then `firebase deploy --only "firestore:rules,firestore:indexes"`. Since
   `firestore.indexes.json` is unchanged (V140), the indexes part should ask to delete nothing; if the CLI asks to
   delete any index or field override, the owner answers No and tells the planner.
