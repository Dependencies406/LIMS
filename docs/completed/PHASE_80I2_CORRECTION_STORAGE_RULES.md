# Phase 80I2 correction — Calculator-photo Storage rules within the two-document limit

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
One block of `storage.rules` is replaced by a block given here character for character; no application code
changes. The work is mechanical, but the result is a security rule in production, and a wrong character is silent
until a live request is refused (or wrongly allowed). So the edit is proven by a checksum of the whole file. STOP, do
not work around, if: `storage.rules` is not the file this prompt expects (Task 1); the edited file's MD5 differs from
the one given (Task 2); anything outside `storage.rules` would need a change; or a fact in this prompt is wrong.

## Context for a fresh session
Governing: `docs/PHASE_80D_STATUS.md`, the next-step entry of 2026-11-20 12:05 and section "Owner rulings for 80I2"
(V70-V74; V75 below). Previous RESULT: `docs/PHASE_80I2_RESULT.md` (final 309 test files / 5610 tests, 0 failed,
exit 0; tsc exit 0; build exit 0; HEAD 4cf4cb4). Rules: `firestore.rules` and `storage.rules` are deployed and live =
repo (80I1, 2026-11-20; live Storage ruleset md5 2758cc5a6a456c6c6fdb29734690598f).

What happened (owner's live check of 80I2, 2026-11-20 11:42): submitting step 1 with a pasted PNG was refused by
Storage: "the calculator photo could not be stored at 'templateVerifications/QEib8ZCJMfvIcreCVYNJ_v2/evidence/s1_1/
8633B443…E5A': … (storage/unauthorized). Nothing was written." Ruled out: the IAM grant for cross-service rules exists;
the Administrator role holds templateVerification.prepare; the file on disk = the deployed one. Admin deletes of the
68A / 68B files (whose rules read ONE Firestore document) work.

Cause (planner, from the Firebase documentation, "Enhance with Cloud Firestore",
https://firebase.google.com/docs/storage/security/rules-conditions): no more than TWO Firestore documents may be
accessed in a single Storage Rules evaluation. The 80H2 create rule reads four (users, roles, the record, the entry);
the preparer branch of the 80H2 delete rule also reads four. The 80H2 VERIFY had carried this limit as UNVERIFIED; the
planner did not check it. The 80I2 code is not at fault.

Owner ruling (2026-11-20, chat "เริ่มเฟส 80I2"):
- **V75** (Q49 A) Storage checks WHO (templateVerification.prepare: users + roles, two documents) and the file; it
  no longer checks the draft's state (firestore.rules still lets an entry name a photo only on a locked, confirmed
  draft, and only a photo that an entry names counts). The protection "a photo never changes once its hand value is
  stored" becomes "no update at all": a stored photo is never overwritten, by anyone. Delete: anyone signed in when the
  record is gone (deleteDraft, V60) or, in a draft, when no stored entry names the photo; an Admin at any time (V16),
  checked last. Accepted consequences: a holder of prepare can leave a stray photo in any verification's folder (it is
  never named by an entry, so never in a record or report; an Admin can remove it); a signed-in user can delete a photo
  that no entry names in an open draft; an Admin cannot delete a photo an entry names in an OPEN draft (that would need
  three documents; deleting the draft removes it).

Verified facts (planner, 2026-11-20, owner's PC, read only, `GIT_OPTIONAL_LOCKS=0`):
- `storage.rules`: 158 lines, LF only, md5 2758cc5a6a456c6c6fdb29734690598f. The calculator-photo block is lines
  96-143: line 96 begins `    // Template verification calculator photos (Phase 80H2; owner rulings V57-V60, V62) - one
  photo per hand`; line 143 is `    }` (four spaces and a brace); line 144 is empty; line 145 begins
  `    // Phase 80I1 correction (Q42): listing the calculator-photo folder`. Lines 1-95 and 144-158 do not change.
- No test, script or source file reads `storage.rules` (grep of src and scripts: only comments mention it;
  `fakeStorage.ts` does not apply it). So no test can change; the final run only confirms nothing else moved.
- Planner's own build of the expected file (Linux VM, outside the repo): lines 1-95 of the current file + the new
  block below (48 lines) + lines 144-158 = 158 lines, LF only, **md5 2c5550e3cc0889730a2575d31e37b76d**; the new
  block alone (48 lines, each ending in LF) md5 c3c006b08eb191b56dcaabece216c5c9. Parentheses balance in each allow
  expression.
- UNVERIFIED (to be tested live by the owner, Done-when 3): that Storage counts only the documents an evaluation
  actually reads when `||` / `&&` stop early (the delete rule relies on it), and that `exists` and `get` of the same
  document count as one.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_80I2_CORRECTION_STORAGE_RULES.md — this file (the new block is in it, between the two marker lines)
  - storage.rules lines 90-158 only
Do not read or survey anything else unless a step below cannot be done without it; list every extra file read and
why in the RESULT.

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
(do not touch it); `git status --short` 193 lines (192 after 80I2 + this prompt file; the folder `Claude outputs/`
is a known extra line, do not touch it; report any other count and the lines that differ, do not stop for it). If
the dev server runs, report the folder it serves.

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/PHASE_80I2_RESULT.md — final 309 files / 5610 tests, 0 failed, exit 0; tsc exit 0.

    $since = (Get-Item docs\PHASE_80I2_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD equals 4cf4cb4 AND that list is empty: do NOT run the suite now (the planner's own check found no file newer
than that RESULT outside docs/). Say so in the RESULT and show the empty list. Otherwise: report the list, then run
`npx vitest run --reporter=dot` and `npx tsc --noEmit` once and record those counts.
Known flaky (pass alone; never edit them): phase79dCorrections "3c"; phase80dPlatformValidationField (whole file);
phase79cDeviationsSigning :757; phase77WorkEntryPage "summary -> Save ..."; the vitest worker RPC timeout
"onTaskUpdate" (Unhandled Error, no test named).

## Task 1 — The gate: the file is the one expected (nothing else starts until this passes)
1a. `Get-FileHash storage.rules -Algorithm MD5` must be 2758CC5A6A456C6C6FDB29734690598F; the file has 158 lines and
    no CR byte; line 96, 143, 144 and 145 are as stated in "Verified facts". Any difference -> STOP and report.
1b. Save a copy of the current file OUTSIDE the repo (e.g. %TEMP%\phase80i2c-before\storage.rules) for the diff.

## Task 2 — Replace lines 96-143 with the block below, exactly
2a. Take the new block from THIS prompt file by program, not by retyping: every line strictly between the line
    `----- BEGIN NEW BLOCK -----` and the line `----- END NEW BLOCK -----` below, kept exactly (each starts with
    four spaces or more; keep every space; LF line ends). Check: 48 lines; MD5 of those lines joined with LF plus a
    final LF = C3C006B08EB191B56DCAABECE216C5C9. A difference -> STOP and report.
2b. Write storage.rules = its lines 1-95 + the 48 new lines + its lines 144-158, LF line ends, no BOM, a final LF as
    before. Then: 158 lines, no CR byte, MD5 = 2C5550E3CC0889730A2575D31E37B76D. A difference -> STOP, put the copy of
    1b back, and report the diff.
2c. Show the full diff of the copy of 1b against the new file (git diff --no-index) in the RESULT: only lines 96-143
    may differ.

----- BEGIN NEW BLOCK -----
    // Template verification calculator photos (Phase 80H2; owner rulings V57-V60, V62; rewritten by the 80I2
    // correction, owner ruling V75) - one photo per hand value (an entry or a correction), PNG or JPEG of 1 byte
    // to 10 MiB, stored as given with its SHA-256 as custom metadata, at
    // templateVerifications/{verificationId}/evidence/{entryId}/{sha256} (V62).
    // LIMIT (Firebase docs, "Enhance with Cloud Firestore"): no more than TWO Firestore documents may be
    // accessed in a single Storage Rules evaluation. Hence:
    //   - create: only a holder of templateVerification.prepare (users + roles: two documents). The draft's
    //     state is NOT checked here: firestore.rules lets an entry name a photo only on a locked, confirmed
    //     draft, and only a photo that an entry names counts in the record and the report.
    //   - no update: a stored photo is never overwritten, by anyone (replaces the 80H2 entry check).
    //   - delete: anyone signed in when the record is gone (deleteDraft, V60) or, in a draft, when no stored
    //     entry names the photo (a failed submission): record + entry, two documents. An Admin at any time
    //     (V16), checked LAST so that the other cases never read a third document. Never the photo an entry
    //     names in a draft (not even an Admin: that needs three documents; delete the draft instead).
    // The role and permission are read from Firestore and fail CLOSED as firestore.rules templateVerifications
    // does. Only the service checks that a numeric step has a photo, that the SHA-256 is of the stored bytes,
    // and the stored size.
    match /templateVerifications/{verificationId}/evidence/{entryId}/{sha256} {
      function callerRole() {
        return firestore.get(/databases/(default)/documents/users/$(request.auth.uid)).data.role;
      }
      function callerHasPermission(action) {
        let role = callerRole();
        return firestore.exists(/databases/(default)/documents/roles/$(role)) &&
          action in firestore.get(/databases/(default)/documents/roles/$(role)).data.permissions;
      }
      function canPrepare() {
        return request.auth != null && callerHasPermission('templateVerification.prepare');
      }
      allow read: if request.auth != null;
      allow create: if canPrepare() &&
        entryId.matches('^s[1-9][0-9]*_[1-9][0-9]*$') &&
        request.resource.size >= 1 &&
        request.resource.size <= 10 * 1024 * 1024 &&
        request.resource.contentType in ['image/png', 'image/jpeg'] &&
        request.resource.metadata.sha256 is string &&
        request.resource.metadata.sha256.matches('^[0-9A-F]{64}$') &&
        sha256.matches('^[0-9A-F]{64}$') &&
        request.resource.metadata.sha256 == sha256;
      allow update: if false;
      allow delete: if request.auth != null && (
        !firestore.exists(/databases/(default)/documents/templateVerifications/$(verificationId)) ||
        (firestore.get(/databases/(default)/documents/templateVerifications/$(verificationId)).data.status == 'draft' &&
          (!firestore.exists(/databases/(default)/documents/templateVerifications/$(verificationId)/entries/$(entryId)) ||
            firestore.get(/databases/(default)/documents/templateVerifications/$(verificationId)/entries/$(entryId)).data.evidence == null ||
            firestore.get(/databases/(default)/documents/templateVerifications/$(verificationId)/entries/$(entryId)).data.evidence.sha256 != sha256)) ||
        firestore.get(/databases/(default)/documents/users/$(request.auth.uid)).data.role == 'admin');
    }
----- END NEW BLOCK -----

## Task 3 — Final checks
    npx vitest run --reporter=dot     (whole suite — always: a file outside docs/ changed)
    npx tsc --noEmit                  (always)
    npm run build                     (not required — no source file changes and no hosting deploy follows)
Read only each run's summary: test files / tests / failed, and the exit code. If anything fails, list the failing
files, run each alone once, and report both results. Do not change them.

## Task 4 — Report
Write docs/PHASE_80I2_CORRECTION_RESULT.md containing:
  1. pre-work output with HEAD, worktrees, status count, node processes;
  2. the baseline (carried with the empty list, or run);
  3. Task 1: the MD5, line count, CR count and the four lines as read;
  4. Task 2: the block's line count and MD5, the new file's line count, CR count and MD5; the full diff of 2c;
  5. final counts of the vitest run and tsc;
  6. where this prompt was wrong, if anywhere;
  7. files read beyond the list, and why.

## Constraints
  - Touch ONLY storage.rules and docs/PHASE_80I2_CORRECTION_RESULT.md. Anything else, stop and ask.
  - Do NOT change firestore.rules, any source or test file, firebase.json or any configuration.
  - Do NOT deploy anything (no firebase deploy of any kind; the owner deploys) and do NOT write to the live Firestore
    or Storage.
  - Do NOT "improve" the block: no reformatting, no reordering of the conditions (the order of the delete rule's
    three cases is what keeps it within two documents), no added or removed comment lines.
  - Do NOT modify existing tests. Do NOT add dependencies.
  - Do not touch the worktree .claude/worktrees/phase-75-email-code-login-5aad3b or the folder `Claude outputs/`.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_80I2_CORRECTION_RESULT.md` shows the pre-work as expected, Task 1 passed, the new storage.rules with
   MD5 2C5550E3CC0889730A2575D31E37B76D (158 lines, LF), a diff only in lines 96-143, only storage.rules and the RESULT
   touched, the final full run with no failure other than a known flaky item that passes alone, tsc exit 0.
2. Planner VERIFY: the MD5 and the diff re-checked on the owner's PC; the files newer than the prompt are exactly the
   two named.
3. Owner: deploy and live check (the planner gives the clicks step by step in the chat when this point is reached):
   a. BEFORE deploying, paste the live Storage rules from the Firebase console (Storage -> Rules) into the planner
      chat: the planner checks they are still the 80I1 ones (md5 2758cc5a...).
   b. Deploy with `firebase deploy --only storage` (PowerShell, in the project folder). Paste the live Storage rules
      again: the planner checks they equal the new file (md5 2c5550e3...).
   c. On the dev server, the draft QEib8ZCJMfvIcreCVYNJ_v2 (or a new Force draft, locked and confirmed), as the
      Admin: step 1 with a pasted calculator capture -> saved, the app value and Agrees / Does not agree appear.
   d. As a NON-admin user whose role holds templateVerification.prepare: the next step with a photo -> saved.
   e. A deliberately wrong value on a later step -> "Does not agree"; Correct with a reason and a new photo -> the
      earlier value stays listed. "View photo" opens the picture.
   f. As the NON-admin user of d: Delete draft -> no red sentence; in the Firebase console, Storage, the folder
      templateVerifications/<record id>/evidence holds no file.
   g. Create a second draft, lock, confirm, enter step 1 with a photo, then Delete draft as the Admin -> no red
      sentence; its evidence folder holds no file.
   h. A user without templateVerification.prepare: no step card, the permission sentence.
   These also complete 80I2 Done-when 3 (a-f). Then the owner closes 80I2 with this correction.
