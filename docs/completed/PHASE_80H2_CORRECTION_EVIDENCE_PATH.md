# Phase 80H2 correction — The SHA-256 in the photo's Storage path (Q34 A)

## Model and effort
**Claude Opus 5.5 · Effort: High**
Targeted edits to the 80H2 code, rules and tests (all from yesterday, none deployed). The shape is settled by the
owner's ruling V62; the hard part is silent: two submissions of the same step must never leave a photo under an entry
whose SHA-256 is not that photo's, and the loser's clean-up must never delete the winner's photo. Task 1 is a gate
(a test that reproduces the race of `docs/PHASE_80H2_RESULT.md` §9.3 on the CURRENT code). STOP, do not work around,
if: the gate test does not show the mismatch on the current code; any test other than those named in Task 4 needs a
change; an existing refusal sentence would change; or a fact in this prompt is wrong.

## Context for a fresh session
Governing: `docs/PHASE_80D_STATUS.md`, sections "Phase 80H2 — planner VERIFY" (Q34, V61) and "Owner rulings for 80H2"
(V57-V60). Previous RESULT: `docs/PHASE_80H2_RESULT.md` (final: 305 test files / 5524 tests, 0 failed, exit 1 in both
runs only from the listed vitest worker RPC timeout; tsc exit 0; build exit 0; HEAD 4cf4cb4). Its §9.3 is the
problem; its §5 and §6 describe the code and rules this correction edits.

Owner rulings (2026-11-19 10:19, "Q34 = A. ตกลง"):
- **V62** The SHA-256 goes into the photo's Storage path: `templateVerifications/{id}/evidence/{entryId}/{sha256}`.
  Two different photos of one entry id can no longer share a path. Done as an 80H2 correction, before 80I builds on
  the path.
- Done-when 3 of 80H2 agreed: the Ctrl+V paste box (V57) and RESULT §10 go to 80I.

The problem (RESULT §9.3, confirmed by the planner from the code): every photo of entry s{k}_n is uploaded to the one
path `.../evidence/s{k}_n` (`evidencePathOf` `src/services/templateVerification/verificationEvidence.ts:50-52`;
`storePhoto` `src/services/templateVerificationService.ts:1048-1068`). While the entry does not exist the Storage rule
lets any preparer overwrite that path (`storage.rules` :121-130). Two submissions of the same step with different
photos: B overwrites A's bytes, A's transaction wins and stores A's SHA-256, B's transaction is refused, and B's
removal is refused by the rule (the entry now exists) — the stored file is B's under A's SHA-256. With the SHA-256 in
the path, B writes elsewhere and its photo can be removed.

Verified facts (planner, 2026-11-19, owner's PC, read only):
- `verificationEvidence.ts` (81 lines): header comment :8-13 (the path at :10); `evidencePathOf(verificationId,
  entryId)` :49-52; `evidenceFolderOf` :54-57; `evidenceFileNameOf` :59-64 (unchanged by this correction).
- `templateVerificationService.ts` (1464 lines): header EVIDENCE paragraph :8-15 (the path at :11); imports of
  `evidenceFolderOf` :105, `evidencePathOf` :107; `documentToEvidence` :331-344 (path check :338); `photoRemoval`
  :1038-1045; `storePhoto` :1048-1068 (path :1051); `withPhotoRemoved` :1070-1077, used at :1121 (submitEntry) and
  :1174 (submitCorrection); `deleteDraft` :1355-1401; `deleteEvidenceFiles` :1404-1421 (uses only `listAll(...).items`
  of the evidence folder, :1407); `deleteLeftoverEvidence` :1423-1440.
- `src/types/templateVerification.ts`: the path in comments at :7 and :104.
- `firestore.rules`: `hasEvidenceField` :611-625 (path line :616), comment :607-610.
- `storage.rules`: the 80H2 block :96-137 (comment :96-103, `match /templateVerifications/{verificationId}/evidence/{entryId}`
  :104, create / update :121-130, delete :131-136); default deny :139-142.
- `src/services/__tests__/fakeStorage.ts` (152 lines): `listAll` :96-107 returns `items` directly under the folder and
  `prefixes` (one level of sub-folders); hooks readObject, putObject, paths, clear, failNextUpload, failNextDelete,
  nextUploadReportsSize (:14-15). It does not apply the rules.
- `src/services/__tests__/phase80h2VerificationEvidence.test.ts` (596 lines): `evidencePathOf` with two arguments at
  :199, :328, :335, :340, :358, :394, :409, :416, :418, :424, :452, :564; `evidenceFolderOf` :200; transaction hooks
  `beforeNextTransaction` / `failNextTransaction` (:98-104, typed :213-214).
- `src/services/__tests__/phase80hVerificationService.test.ts`: the e3 line (V61) at :382 holds the path
  `templateVerifications/${ID}/evidence/s19_2`.
- No production data: the 80H / 80H2 rules were never deployed, so no stored entry or photo has the old path.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_80H2_CORRECTION_EVIDENCE_PATH.md — this file
  - docs/PHASE_80H2_RESULT.md sections 5, 6 and 9.3 only — the code, the rules and the race this corrects
  - src/services/templateVerification/verificationEvidence.ts — all (81 lines)
  - src/services/templateVerificationService.ts :1-20, :95-110, :320-345, :1030-1180, :1350-1440
  - src/types/templateVerification.ts :1-10 and :95-110
  - firestore.rules :600-630; storage.rules :90-144
  - src/services/__tests__/fakeStorage.ts — all (152 lines)
  - src/services/__tests__/phase80h2VerificationEvidence.test.ts — all (596 lines); you edit it
  - src/services/__tests__/phase80hVerificationService.test.ts :375-386 only — the e3 line
Do not read or survey anything else unless a step below cannot be done without it; list every extra file read and
why in the RESULT.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected: branch
feature/trace-ui at 4cf4cb4; worktrees: the main folder and .claude/worktrees/phase-75-email-code-login-5aad3b
(do not touch it); `git status --short` 177 lines (176 after 80H2 + this prompt file; report any other count and the
lines that differ, do not stop for it). Run every git command with $env:GIT_OPTIONAL_LOCKS = "0".

## BASELINE — required (the 80H2 phase is not closed: this correction is open)
Previous RESULT: docs/PHASE_80H2_RESULT.md — final 305 files / 5524 tests, 0 failed (exit 1 only from the worker RPC
timeout), tsc exit 0.

    $since = (Get-Item docs\PHASE_80H2_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

Report the list (expected empty). Then run npx vitest run --reporter=dot and npx tsc --noEmit once and record the
counts as the baseline.

BEFORE editing anything: copy every file you will edit (the six of the Constraints that exist) to a scratch folder
OUTSIDE the repo ($env:TEMP\phase80h2c-before\). At the end show `git diff --no-index` per file against that copy.

## Task 1 — The gate: reproduce the race on the CURRENT code (nothing else starts until this passes)
Add ONE test to phase80h2VerificationEvidence.test.ts, section "3 - the shared-path race (V62)", written against
the service's public functions and the fakes only:
  - Two preparers submit the SAME numeric step k with different photos, A with PA and B with PB, both through
    submitEntry (not putObject), in this order: (1) A's pre-check and upload; (2) B's pre-check and upload;
    (3) A's transaction commits; (4) B's transaction is refused ("the step has a hand value already"); (5) B's
    clean-up runs. Use beforeNextTransaction (and, only if the order cannot be forced otherwise, one new hook in
    fakeStorage.ts — say which and why). Do not call putObject for B: the test must use the same calls after
    Task 2, where B's path changes.
  - Assert the INVARIANT: the file at A's entry.evidence.path exists and its bytes hash (sha256HexOf) to
    entry.evidence.sha256; and no other photo of entry s{k}_1 is left after B's clean-up.
Run it on the current code BEFORE any other edit. It MUST FAIL there (the bytes at the path are PB's, the SHA-256 is
PA's). Record the failure message in the RESULT. If it passes on the current code: STOP and report — the race is not
what §9.3 says, or the test does not reproduce it.
The fake does not apply the rules: in the RESULT say, for each step of the test, what the deployed rules would allow
(storage.rules :121-136 as they are now, and as Task 3 makes them).

## Task 2 — The path carries the SHA-256 (V62)
2a. verificationEvidence.ts:
    - evidencePathOf(verificationId, entryId, sha256) = `templateVerifications/${verificationId}/evidence/${entryId}/${sha256}`;
      it throws a plain sentence if sha256 is not /^[0-9A-F]{64}$/.
    - add evidenceEntryFolderOf(verificationId, entryId) = `templateVerifications/${verificationId}/evidence/${entryId}`.
    - evidenceFolderOf and evidenceFileNameOf unchanged (the file name stays `${entryId}.png` / `.jpg`).
    - the header comment (:10) states the new path.
2b. templateVerificationService.ts:
    - storePhoto: the path from evidencePathOf(id, entryId, sha256). Nothing else in it changes.
    - documentToEvidence: path === evidencePathOf(recordId, entryId, data.sha256) (check the sha256 pattern first, so
      the reader still refuses with its own sentence rather than the helper's throw).
    - withPhotoRemoved / photoRemoval (used only after a failed transaction): before deleting, read the entry
      document of that id (getDoc). If it exists and its evidence.path equals this path (an identical photo sent twice:
      the stored entry names this very file), do NOT delete; the sentence says the photo was kept because the stored
      entry names it. Otherwise delete as now. The fake does not apply the rules, so this guard is what protects the
      winner's photo in the tests; the rule of 3b protects it in production.
    - deleteEvidenceFiles: list the evidence folder; delete its direct items (none are written any more; delete any
      that exist) and, for each prefix (an entry folder), list it and delete its items. A failure to list a prefix is
      reported like a failed delete (path named). deleteDraft and deleteLeftoverEvidence keep their sentences.
    - the header EVIDENCE paragraph (:11) states the new path.
    No other function, refusal sentence or formatting changes.
2c. src/types/templateVerification.ts: the two path comments (:7, :104) only.

## Task 3 — The rules (read, not run)
3a. firestore.rules, hasEvidenceField only: the path line becomes
      data.evidence.path == 'templateVerifications/' + verificationId + '/evidence/' + entryId + '/' + data.evidence.sha256
    and the comment above it states the new path. Keep the sha256 pattern check. No other line changes.
3b. storage.rules, the 80H2 block only (replace its match and conditions; the other blocks untouched):
    match /templateVerifications/{verificationId}/evidence/{entryId}/{sha256}
      - helpers as now.
      - read: request.auth != null.
      - create, update: as now, plus sha256.matches('^[0-9A-F]{64}$') and request.resource.metadata.sha256 == sha256
        (the metadata check that exists now stays).
      - delete: signed in AND (Admin as now (V16)
        OR (templateVerification.prepare AND (the record does not exist
            OR (record status 'draft' AND (the entry does not exist
                OR firestore.get(entry).data.evidence == null
                OR firestore.get(entry).data.evidence.sha256 != sha256))))).
        So a preparer may remove a photo of a draft that no stored entry names, and never the photo an entry names.
      - the block comment states V62 and the path.
3c. RESULT table: each requirement of 3a / 3b -> the rule lines; the distinct Firestore documents a Storage request
    reads (expected still 4) and calls as written (the limit stays UNVERIFIED). Do NOT deploy; no firebase CLI.

## Task 4 — Tests
4a. phase80h2VerificationEvidence.test.ts (this phase's own file): change only what the new path requires — every
    evidencePathOf call gets the sha256 argument (the photo's sha256HexOf, or the entry's evidence.sha256); 1-iv
    asserts the new path, evidenceEntryFolderOf, and the throw for a lowercase or short sha256; 2h's "another entry's
    path" case uses the new shape. No assertion is weakened or removed; list every changed line (old -> new).
4b. New tests in section 3 besides the gate:
      3-ii  the gate scenario now passes: A's entry, the bytes at its path hash to its SHA-256; B is refused and B's
            photo is removed; one file left under the entry folder.
      3-iii the same photo sent twice (same bytes): one entry; the loser's clean-up keeps the file (the guard of 2b),
            the sentence says it was kept; one file left.
      3-iv  deleteDraft removes photos in entry folders (two entries, one with a correction) and an orphan put
            directly in the old flat shape; deleteLeftoverEvidence lists entry folders too.
4c. phase80hVerificationService.test.ts: ONLY the e3 line (:382): its path becomes
    `templateVerifications/${ID}/evidence/s19_2/497790947D4666760CE38F3C00E852C71FDB66CAE849BAE8E9EDE352719E1581`.
    Nothing else in that file changes. If any other 80H test fails: STOP and report.

## Task 5 — Final checks
    npx vitest run --reporter=dot     (whole suite — always)
    npx tsc --noEmit                  (always)
    npm run build                     (REQUIRED — existing source files edited: templateVerificationService.ts,
                                       verificationEvidence.ts)
Read only each run's summary: test files / tests / failed, and the exit code. Known flaky: phase80dPlatformValidationField
("Task 1e", "Task 2d"); phase79dCorrections "3c"; phase77WorkEntryPage.test.tsx "summary -> Save calls
createInstrumentLog once ..."; a vitest "Unhandled Error" worker RPC timeout with no test named — run the suite once
more with nothing else running. If anything fails, list the failing files, run each alone once, and report both
results. Do not change them. Also type-check the edited test files with a temporary tsconfig outside the repo, as
80H2 did (RESULT §8.2).

## Task 6 — Report
Write docs/PHASE_80H2_CORRECTION_RESULT.md containing:
  1. Pre-work output with HEAD and full paths. 2. Baseline (the list and the run).
  3. Files changed with lines before / after and the `git diff --no-index` per file (full for the rules, the type
     file, verificationEvidence.ts and the 80H test; for the service the changed functions); files newer than this
     prompt outside docs/ (command and output).
  4. Task 1 gate: the test, its failure message on the old code, and the rules walk-through.
  5. The new path, the clean-up guard and every new or changed sentence.
  6. The rules table of 3c.
  7. Every test line changed (old -> new) and why; the new tests.
  8. Final counts per run, tsc exit code, build exit code, the test-file type check.
  9. Every place this prompt was wrong, and every choice it did not decide.
  10. What 80I and 80J need that changed (show the photo by entry.evidence.path; 80J re-hash unchanged).

## Constraints
  - Touch ONLY: src/services/templateVerification/verificationEvidence.ts; src/services/templateVerificationService.ts;
    src/types/templateVerification.ts (two comments); firestore.rules (hasEvidenceField only); storage.rules (the
    80H2 block only); src/services/__tests__/phase80h2VerificationEvidence.test.ts;
    src/services/__tests__/phase80hVerificationService.test.ts (the e3 line only);
    docs/PHASE_80H2_CORRECTION_RESULT.md (new). src/services/__tests__/fakeStorage.ts only if the gate cannot be
    written without a new hook — then say which and why. Anything else, stop and ask.
  - Do NOT modify any other existing test. Do NOT weaken or delete a test.
  - Do NOT add dependencies. Do NOT compress, resize or convert the photo.
  - Do not commit, push or deploy (no hosting, no firestore or storage rules). Do not run firebase CLI commands.
    Do not touch the worktree .claude/worktrees/phase-75-email-code-login-5aad3b.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_80H2_CORRECTION_RESULT.md` shows the pre-work as expected, the baseline run, the gate test failing on
   the old code and passing after, only the named files touched, the 80H test changed only on the e3 line, all
   tests passing (final full run with no failure other than a known flaky item), tsc exit 0, build exit 0.
2. The planner reads the new rule lines one by one against 3a / 3b, re-checks the scratch diffs, and re-runs the
   race scenario outside the repo.
3. The owner closes 80H2 (with this correction). Rules stay NOT deployed until 80I.
