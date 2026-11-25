# Phase 80I1 correction — Storage rule: let the calculator-photo folder be listed (Q42)

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
One block added to `storage.rules`, given verbatim below; nothing else changes. Fully specified, but a rules file is a
security boundary, so the effort stays High: the block must grant `list` only (no `get`, no write) and must sit exactly
where stated. STOP, do not work around, if: `storage.rules` differs from the md5 / line count below; any other file
would need a change; or a fact in this prompt is wrong.

## Context for a fresh session
Governing: `docs/PHASE_80D_STATUS.md`, the "Next step" entries of 2026-11-20 (Q42). Previous RESULT:
`docs/PHASE_80I1_RESULT.md` (final 307 test files / 5578 tests, 0 failed, exit 0; tsc exit 0; build exit 0; HEAD
4cf4cb4).

Owner ruling (2026-11-20 10:05): **Q42 A** — fix the list rule now, as an 80I1 correction.

The problem (owner check 5f, 2026-11-20 09:59, live): "Delete draft" deleted record `QEib8ZCJMfvIcreCVYNJ_v2`, then
showed: `... its calculator photos under 'templateVerifications/QEib8ZCJMfvIcreCVYNJ_v2/evidence' could not be listed
(Firebase Storage: User does not have permission to access 'templateVerifications/QEib8ZCJMfvIcreCVYNJ_v2/evidence'.
(storage/unauthorized)) ...`. No photo existed, so nothing is left in Storage.

Verified facts (planner, 2026-11-20, owner's PC, read only):
- `storage.rules`: 150 lines, md5 277c51135d249092bc501a689382bdcc (CR removed: the same) = the live Storage ruleset
  (owner paste 2026-11-20 09:42). The only templateVerifications match is
  `match /templateVerifications/{verificationId}/evidence/{entryId}/{sha256}` :106-143 (`allow read: if request.auth
  != null;` :122). Lines :145-148 are the default deny; :149-150 close the service.
- `deleteEvidenceFiles` `src/services/templateVerificationService.ts:1422-1441` calls
  `listAll(storageRef(storage, evidenceFolderOf(id)))` (the folder `templateVerifications/{id}/evidence`), then
  `listAll` of each prefix (`.../evidence/{entryId}`). Used by `deleteDraft` :1402-1415 and `deleteLeftoverEvidence`
  :1449-1465.
- Firebase docs (core syntax, "A read rule can be divided into read and list rules"): `match /images/{imageId} {
  allow list: if <condition>; }` "Applies to list and listAll requests". So listing a folder is checked against a match
  one level below it: listing `evidence/` needs `evidence/{entryId}`; listing `evidence/{entryId}/` is already covered
  by the `{entryId}/{sha256}` match's read rule. (The planner's reading of the docs; the live check in Done-when 3
  confirms it.)
- No test reads `storage.rules` (grep of src/: only comments in fakeStorage.ts :6 and phase80h2VerificationEvidence.test.ts
  :7 name it; the fake does not apply the rules).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_80I1_CORRECTION_EVIDENCE_LIST_RULE.md — this file
  - storage.rules :96-150 — the block you add after
Do not read or survey anything else.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    $env:GIT_OPTIONAL_LOCKS = "0"
    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected: branch
feature/trace-ui at 4cf4cb4; worktrees: the main folder and .claude/worktrees/phase-75-email-code-login-5aad3b
(do not touch it); `git status --short` 184 lines (183 after 80I1 + this file; report any other count, do not stop).
If the dev server runs, report the folder it serves (it may: the owner tests on it).

Then, before editing:
    (Get-FileHash storage.rules -Algorithm MD5).Hash      -> expected 277C51135D249092BC501A689382BDCC
    (Get-Content storage.rules).Count                     -> expected 150
A different value -> STOP and report it.

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/PHASE_80I1_RESULT.md — final 307 files / 5578 tests, 0 failed, exit 0; tsc exit 0.

    $since = (Get-Item docs\PHASE_80I1_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD equals 4cf4cb4 AND that list is empty: do NOT run the suite now (the planner found no file newer than that
RESULT outside docs/). Say so and show the empty list. Otherwise report the list and run
`npx vitest run --reporter=dot` and `npx tsc --noEmit` once.

## Task 1 — Add the block
Insert these 8 lines into storage.rules after line 143 (the closing `}` of the evidence/{entryId}/{sha256} match)
and before the blank line and "// Default: deny everything else". Keep the file's line endings as found. Nothing else
in the file changes.

    
    // Phase 80I1 correction (Q42): listing the calculator-photo folder of a verification. A list request is
    // checked against a match one level below the listed folder, so deleteDraft and deleteLeftoverEvidence
    // (listAll of templateVerifications/{verificationId}/evidence) need this match; listing evidence/{entryId}/
    // is allowed by the read rule above. List only: no get and no write is allowed here.
    match /templateVerifications/{verificationId}/evidence/{entryId} {
      allow list: if request.auth != null;
    }

(The first of the 8 lines is an empty line, so the new block is separated from the one above, as the other blocks
are; the empty line that already follows :143 stays before "// Default".) Indentation: 4 spaces before `//` and
`match`, 6 before `allow`, as the blocks above.

After the edit: 158 lines; `git diff --numstat HEAD -- storage.rules` shows 57 added, 0 removed (49 before);
`git diff --no-index` against a copy taken before the edit shows exactly the 8 added lines.

## Task 2 — Final checks
    npx vitest run --reporter=dot     (whole suite — always; a file outside docs/ changed)
    npx tsc --noEmit                  (always)
    npm run build                     (not required — no source file changes; storage.rules is not part of the build)
Read only each run's summary. If anything fails, list the failing files, run each alone once, report both results,
change nothing. Known flaky (pass alone): phase79dCorrections "3c"; phase80dPlatformValidationField (whole file);
phase79cDeviationsSigning :757; phase77WorkEntryPage "summary -> Save ..."; the vitest worker RPC timeout.

## Task 3 — Report
Write docs/PHASE_80I1_CORRECTION_RESULT.md: pre-work output with HEAD; the md5 and line count before; the baseline
(carried with the empty list, or run); the full diff of storage.rules; md5 and line count after; final counts and
exit codes; anything in this prompt that was wrong.

## Constraints
  - Touch ONLY storage.rules (the 8 lines) and docs/PHASE_80I1_CORRECTION_RESULT.md.
  - Do NOT deploy anything. Do NOT run firebase commands.
  - Do NOT change firestore.rules, any source file or any test.
  - Do not touch the worktree .claude/worktrees/phase-75-email-code-login-5aad3b.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_80I1_CORRECTION_RESULT.md` shows the pre-work as expected, the md5 before = 277C5113...BDCC, exactly
   the 8 lines added, final run with no failure other than a known flaky item, tsc exit 0.
2. Planner VERIFY: storage.rules = the old file + the 8 lines (diff), nothing else newer than this prompt.
3. Owner: `firebase deploy --only storage` (PowerShell; one target, no comma); paste the latest Storage ruleset for the
   planner's md5 check against the repo. Then on the dev server: Create verification draft -> Delete draft: the page
   returns to "Create verification draft" with NO red sentence. Then 80I1 closes.
