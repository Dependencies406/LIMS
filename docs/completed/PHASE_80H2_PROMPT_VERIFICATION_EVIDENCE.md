# Phase 80H2 — Evidence photos of the template verification (Storage, no screen)

## Model and effort
**Claude Opus 5.5 · Effort: High**
Edits to a service, a type file and two rule files that already have callers and tests (80H), plus one new pure file.
The shape is settled by the owner (V57-V60) and by this prompt; the hard part is that every failure is silent: a photo
that is not bound to the hand value it proves, a SHA-256 that is not of the stored bytes, a photo that can be replaced
after its value exists, a deleted draft that leaves photos behind, or a rule that opens a path wider than the service.
Task 1 is a gate (pure code). STOP, do not work around, if: the Force plan does not have 76 numeric and 27 text steps by
the definition in Task 1b; the SHA-256 helper does not give the known digests; an existing 80H refusal sentence would
change; an 80H test needs any edit other than the two kinds allowed in Task 4; or a fact in this prompt is wrong.

## Context for a fresh session
Governing: `docs/PHASE_80D_STATUS.md`, sections "Owner rulings for 80H2" (V57-V60, the facts read for them),
"Owner rulings for 80H" (V47-V55; V47 split: 80H2 = evidence photos in Storage + `storage.rules`; V55 delete a draft),
"Owner rulings for the verification process redesign" (V14 evidence in Firebase Storage, V16 Admin-only delete of a
signed record's files, V11), "V4 draft - owner review round 1" (V39: Force 76 numeric / 27 text steps; V46).
Accepted report draft: `docs/V4_REPORT_DRAFT_FORCE_REV3.html` (every step has an evidence cell "calculator photo: file
name and SHA-256"). Previous RESULT: `docs/completed/PHASE_80H_RESULT.md` (final run 5: 304 test files / 5509 tests,
0 failed, exit 0; tsc exit 0; build exit 0; HEAD 4cf4cb4); its section 9 "80H2 (evidence files)" lists what must change.

Five statements agreed by the owner 2026-11-18 ("ตกลง 5 ข้อ"), including: PNG or JPEG, at most 10 MiB, stored exactly
as given (no compression); and permission to edit the 80H service test ONLY as Task 4 allows.

Verified facts (planner, 2026-11-18, owner's PC, read only):
- `HandEntry` `src/types/templateVerification.ts:100-115` (no file field); header comment :1-24 ("no evidence files
  (80H2)" at :6). `src/services/__tests__/phase80hVerificationRecord.test.ts:471-481` builds HandEntry literals; tests
  are excluded from `tsc` (`tsconfig.json:27-32`), and `conclusionOf` / `latestEntries` do not need a file field, so that
  test file is NOT changed.
- `src/services/templateVerificationService.ts` (1214 lines): Firebase imports :58-69 (from `./firebase`, Firestore
  only); `documentToEntry` :277-298 (strict reader); `stepEntries` :539-548 (reads s{k}_1, s{k}_2, ... by id in the
  transaction); `readEntry` :915-919; `submitEntry` :921-956; `submitCorrection` :958-991; `signPrepared` :1052-1084
  (reads only `s{k}_1` of every plan step, :1060); `deleteDraft` :1159-1191 (one transaction; deletes entries,
  confirmations and the record); export object :1193-1214.
- `entryIdOf` `src/services/templateVerification/verificationRecord.ts:48`; `handValueTextIssue` :372;
  `compareHandValue` :399 (app value text -> identical; finite number -> V46; anything else throws).
  `SampleStep.appValue: FormulaValue` `samplePlan.ts:113`; `FormulaValue = number | string | boolean`
  `src/modules/recorder/formula/evaluator.ts:51`.
- `src/services/firebase.ts` exports `storage` (:56), `storageRef`, `uploadBytesResumable`, `getDownloadURL`,
  `deleteObject` (:94-97); it does NOT export `listAll` or `getMetadata`. Installed `firebase` 12.18.0 (package.json:30).
- Storage upload pattern: `src/services/customerInstrumentLogService.ts:129` (`uploadBytesResumable(storageRef(storage,
  path), file, { contentType })`).
- SHA-256 in the app: `sha256Hex` `src/services/validationReport/fullResultsHtml.ts:473-481`, 64 UPPERCASE hex (as
  PowerShell Get-FileHash). That module is 80E report code (parked, V3): do NOT import it; write the same algorithm in
  the new file (Task 1a).
- `storage.rules` (101 lines): create-only + Admin-only delete pattern at :71-81 (68A photos) and :82-94 (68B); the
  role is read as `firestore.get(/databases/(default)/documents/users/$(request.auth.uid)).data.role == 'admin'`
  (:80, :93); default deny :96-99.
- `firestore.rules` `templateVerifications` block from :447; `callerHasPermission` (fails closed) :477-481; the
  `entries` block :601-636 (create checks fields one by one; no `keys().hasOnly`); rules never compiled (80H §6.3).
- `phase80hVerificationService.test.ts` (32 tests): mocks `../firebase` with a factory (:24 onward) around
  `./fakeFirestore`; calls submitEntry / submitCorrection 22 times, e.g. `enterAllSteps` :201-203, :236-237,
  :544-597, :623, :661-662, :713-714. `textOf` :166.
- No Firebase emulator and no rules-unit-testing package (`package.json`): the rules are read, not run, in this phase.
- UNVERIFIED (do not rely on it; report what you find if you meet it): the number of `firestore.get()` /
  `firestore.exists()` calls a Storage rule may make per request (a third-party article says 10, as Firestore rules;
  distinct documents read here: 4); that a browser's Ctrl+V of a screen capture gives a `File` of type `image/png`
  (screen work, 80I).

The problem: the hand-calculation evidence (V14, V57-V59) has nowhere to live. A numeric hand value must arrive with
its calculator photo in one submission, the entry must name the photo and its SHA-256, the photo must not change once
its entry exists, the preparer must not sign with a numeric step lacking a photo, and deleting a draft must delete its
photos (V60).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_80H2_PROMPT_VERIFICATION_EVIDENCE.md — this file
  - docs/PHASE_80D_STATUS.md, section "Owner rulings for 80H2" only — the four rulings this phase implements
  - docs/completed/PHASE_80H_RESULT.md sections 5.3, 5.4 and 9 only — the service API and its refusal style
  - src/types/templateVerification.ts — all (147 lines); you edit it
  - src/services/templateVerificationService.ts :1-160, :277-298, :400-560, :905-995, :1050-1090, :1155-1214 — the
    parts you edit and the helpers they use
  - firestore.rules :447-520 and :596-640 — helpers and the entries block you edit
  - storage.rules — all (101 lines); you add one block
  - src/services/__tests__/phase80hVerificationService.test.ts :1-240 and every line that calls submitEntry or
    submitCorrection — the only places Task 4 may edit
  - src/services/__tests__/fakeFirestore.ts — only what you need to fake a failed transaction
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
(do not touch it); `git status --short` 172 lines (171 after 80H + this prompt file; report any other count and the
lines that differ, do not stop for it). Run every git command with $env:GIT_OPTIONAL_LOCKS = "0".

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_80H_RESULT.md — final 304 files / 5509 tests, 0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_80H_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD is 4cf4cb4 AND that list is empty: do NOT run the suite now; the baseline is 304 / 5509 / 0 failed, tsc 0;
say so in the RESULT and show the empty list. Otherwise report the list, run npx vitest run --reporter=dot and
npx tsc --noEmit once, and record those counts as the baseline.

BEFORE editing anything: copy the four existing files you will edit (src/types/templateVerification.ts,
src/services/templateVerificationService.ts, firestore.rules, storage.rules) and
src/services/__tests__/phase80hVerificationService.test.ts to a scratch folder OUTSIDE the repo
($env:TEMP\phase80h2-before\). Several are untracked, so `git diff` cannot show your changes; at the end show them
with `git diff --no-index --stat` and the full `git diff --no-index` per file against that copy.

## Task 1 — The gate: the pure evidence module (nothing else starts until this passes)
Create src/services/templateVerification/verificationEvidence.ts. Pure: no Firebase, no React, no clock, no
Math.random. Exports:
  1a. sha256HexOf(bytes: Uint8Array): Promise<string> — globalThis.crypto.subtle, 64 UPPERCASE hex (same algorithm
      as fullResultsHtml.ts:473-481; do not import that file). Throws a plain sentence if crypto.subtle is missing.
  1b. isNumericStep(step: SampleStep): boolean — typeof step.appValue === 'number' (a finite number, which is what
      compareHandValue compares as a number). A string or a boolean is NOT numeric.
  1c. MAX_EVIDENCE_BYTES = 10 * 1024 * 1024; EVIDENCE_CONTENT_TYPES = ['image/png', 'image/jpeg'] as const;
      evidencePathOf(verificationId, entryId) = `templateVerifications/${verificationId}/evidence/${entryId}`;
      evidenceFolderOf(verificationId) = `templateVerifications/${verificationId}/evidence`;
      evidenceFileNameOf(entryId, contentType) = `${entryId}.png` for image/png, `${entryId}.jpg` for image/jpeg.
  1d. evidenceIssue(file: { type: string; size: number }): string | null — why the file cannot be stored (type not
      exactly one of EVIDENCE_CONTENT_TYPES; size 0; size over MAX_EVIDENCE_BYTES, with both numbers), else null.
Gate tests (in the new test file, Task 5, section "1"):
  1-i  sha256HexOf of the empty array = E3B0C44298FC1C149AFBF4C8996FB92427AE41E4649B934CA495991B7852B855;
       of the ASCII bytes "abc" = BA7816BF8F01CFEA414140DE5DAE2223B00361A396177A9CB410FF61F20015AD.
  1-ii The plans built as 80G2 builds them (buildSamplePlan(template, generateMockupSets(template, RANGES)) with
       FORCE_RANGES / E2309_RANGES / E2658_RANGES): count numeric and text steps by isNumericStep. Force MUST be
       76 numeric / 27 text (V39). If not: STOP and report. Record the E2309 and E2658 counts (not known to the
       planner) and whether any step has a boolean app value.
  1-iii evidenceIssue: image/png and image/jpeg at 1 byte and at exactly MAX_EVIDENCE_BYTES -> null; MAX + 1,
       0 bytes, 'image/gif', 'image/heic', 'application/pdf', '' , 'IMAGE/PNG' -> a sentence.
  1-iv evidencePathOf / evidenceFileNameOf on 'force-iso-7500-1-rev3_v1' and 's12_2'.

## Task 2 — The stored shape and the service
2a. src/types/templateVerification.ts: add
      export interface VerificationEvidence { path: string; fileName: string; contentType: 'image/png' | 'image/jpeg';
        bytes: number; sha256: string }   // sha256 = 64 uppercase hex of the stored bytes
    and HandEntry gains `evidence: VerificationEvidence | null` (null = no photo; allowed only for a text step).
    Update the header comment (:6) to say evidence photos are in Storage under
    templateVerifications/{id}/evidence/{entryId}. Nothing else in the file changes.
2b. documentToEntry: `evidence` must be present; null, or a map with exactly the five keys, path ==
    evidencePathOf(recordId, entryId), fileName == evidenceFileNameOf(entryId, contentType), contentType one of the
    two, bytes a whole number 1..MAX_EVIDENCE_BYTES, sha256 /^[0-9A-F]{64}$/. Anything else -> unreadable(subject,
    'evidence'), as the other fields.
2c. submitEntry(id, stepNo, valueText, uid, evidence: Blob | null) and
    submitCorrection(id, stepNo, valueText, reason, uid, evidence: Blob | null) — evidence is the LAST, REQUIRED
    parameter (undefined is refused: "the photo is not given; pass null for none"). Order of work:
      1. Every check 80H makes, unchanged and in the same order, so every existing refusal sentence stays the same.
         The checks that need the record run on a getDoc read before any upload (as a pre-check); the transaction
         repeats them as today.
      2. Then the evidence checks, as refusals in the 80H style (refusal(recordName(id), action, why)):
         numeric step (isNumericStep of the plan step) and evidence null -> "step k is a number; its calculator photo
         is required (V58)"; evidence given and evidenceIssue not null -> that sentence.
      3. The entry id: s{k}_1 for an entry; for a correction, latest n + 1 from a pre-read of the step's chain.
      4. If evidence is given: bytes = new Uint8Array(await evidence.arrayBuffer()); sha256 = sha256HexOf(bytes);
         upload with uploadBytesResumable(storageRef(storage, evidencePathOf(id, entryId)), bytes,
         { contentType, customMetadata: { sha256 } }); refuse (and remove the file) if the uploaded size reported by
         the upload snapshot differs from bytes.length.
      5. The 80H transaction, with two additions: a correction refuses if the chain's latest n + 1 is no longer the
         entry id of step 3 ("another correction of step k was entered meanwhile"); the entry document gets
         `evidence: { path, fileName, contentType, bytes, sha256 }` or `evidence: null` (always written).
      6. If the transaction throws after an upload: deleteObject on that path (best effort), then rethrow the
         original error with one sentence added: the photo was removed, or could not be removed (path named; a
         later deleteDraft removes it).
2d. signPrepared: read every plan step's whole chain (stepEntries) instead of only s{k}_1; keep every 80H check and
    sentence; add, after the "no hand value" check: every numeric step whose LATEST entry has evidence null ->
    refuse, naming the step numbers ("these number steps have no calculator photo: ..."). The rules cannot check this
    (they do not know which steps are numbers); say so in the RESULT.
2e. deleteDraft: the 80H transaction unchanged. AFTER it succeeds: listAll(storageRef(storage,
    evidenceFolderOf(id))) and deleteObject every item. If any delete fails: throw one error saying the record was
    deleted and naming the files left; they are removed by:
    deleteLeftoverEvidence(id, uid): Promise<number> — new export; refuses while the record exists
    ("... still exists; delete the draft with deleteDraft"); otherwise lists the folder, deletes every file, returns
    how many. Import `listAll` from 'firebase/storage' directly in the service (do NOT edit src/services/firebase.ts);
    import `storage`, `storageRef`, `uploadBytesResumable`, `deleteObject` from './firebase'.
2f. The export object gains deleteLeftoverEvidence. Nothing else in the service changes: no other function, no
    other sentence, no reformatting.

## Task 3 — The rules (read, not run)
3a. firestore.rules, the entries create rule only (:601-636): add one helper in that block and one condition:
    request.resource.data.evidence == null ||
      (evidence is map; keys hasOnly and hasAll ['path','fileName','contentType','bytes','sha256'];
       path == 'templateVerifications/' + verificationId + '/evidence/' + entryId;
       contentType in ['image/png','image/jpeg'];
       fileName == entryId + '.png' when image/png, entryId + '.jpg' when image/jpeg;
       bytes is int, 1..10485760; sha256 is string matching '^[0-9A-F]{64}$').
    A missing `evidence` field must be refused (reading it errors -> deny; state that this is relied on). No other
    line of firestore.rules changes.
3b. storage.rules: ONE new block before the default deny (:96), with a comment naming Phase 80H2 and V57-V60:
    match /templateVerifications/{verificationId}/evidence/{entryId}
      - helpers: the caller's role read from users/{uid}; callerHasPermission(action) failing CLOSED exactly as
        firestore.rules :477-481 (roles/{role} must exist and list the action), with firestore.exists / firestore.get
        and the (default) database path as storage.rules :80 writes it.
      - read: request.auth != null.
      - create, update: signed in; templateVerification.prepare; entryId matches '^s[1-9][0-9]*_[1-9][0-9]*$';
        the record templateVerifications/{verificationId} exists, status 'draft', setsLockedAt != null,
        sampleConfirmedAt != null; the entry document .../entries/{entryId} does NOT exist (so a photo can be
        replaced only until its hand value is stored, never after); request.resource.size 1..10 * 1024 * 1024;
        request.resource.contentType in ['image/png','image/jpeg'];
        request.resource.metadata.sha256 matches '^[0-9A-F]{64}$'.
      - delete: signed in AND (role == 'admin' read as storage.rules :80 does (V16: any time)
        OR (templateVerification.prepare AND (the record does not exist (left after deleteDraft, V60)
            OR (record status 'draft' AND the entry document does not exist (a failed submission)))).
    No other line of storage.rules changes.
3c. In the RESULT, a table: each requirement of 3a and 3b -> the rules line(s); the distinct Firestore documents the
    Storage rule reads per request (expected 4: users, roles, record, entry) and the UNVERIFIED call limit; what only
    the service checks (numeric steps need a photo; the SHA-256 equals the stored bytes; the upload size).
    Do NOT deploy and do NOT run firebase CLI commands.

## Task 4 — The 80H service test: two kinds of edit only
In src/services/__tests__/phase80hVerificationService.test.ts you may ONLY:
  (e1) add the Storage fake (Task 5a) to the existing `../firebase` mock factory (storage, storageRef,
       uploadBytesResumable, deleteObject) and add a vi.mock of 'firebase/storage' for listAll, both backed by the
       same fake;
  (e2) give every submitEntry / submitCorrection call its new last argument: a small valid PNG Blob when the step is
       numeric (isNumericStep), null otherwise — including the refusal tests, so each still fails for the reason it
       asserts today.
No assertion, expected sentence, count, test name, stage or helper changes; no test is removed, skipped or weakened.
If any 80H test fails after (e1) and (e2): STOP and report it — do not change the test. List every edited line
(old -> new) in the RESULT. All 32 tests must pass unchanged in meaning.

## Task 5 — New tests
5a. src/services/__tests__/fakeStorage.ts (new): an in-memory Storage fake — objects by path with bytes,
    contentType, customMetadata; storageRef(storage, path); uploadBytesResumable(ref, data, metadata) awaitable,
    resolving to { ref, metadata: { size, contentType, customMetadata } }; deleteObject(ref) (throws for a missing
    object, as Firebase does); listAll(ref) -> { items, prefixes } of the objects directly under the folder; test
    hooks to read an object, to put an object directly (an orphan), and to make the next delete or upload fail.
    It does NOT apply the rules.
5b. src/services/__tests__/phase80h2VerificationEvidence.test.ts (new): the `../firebase` mock as the 80H service test
    (copy its factory, do not import from that test file), plus the Storage fake; the Force fixture published as
    version 1 as the 80H test does. Sections:
      1   Task 1 gate (1-i to 1-iv).
      2a  A numeric step without a photo: refused with the V58 sentence; no entry, no file. A text step with null:
          stored, evidence null. A text step with a photo: stored with its evidence.
      2b  The stored evidence equals: path, fileName, contentType, bytes = the Blob's size, sha256 = sha256HexOf of the
          exact bytes the fake holds; the fake object's contentType and customMetadata.sha256 equal them. One PNG and
          one JPEG.
      2c  Refused, nothing stored: image/gif, application/pdf, '' type; 0 bytes; MAX_EVIDENCE_BYTES + 1 (exactly MAX is
          accepted); evidence undefined.
      2d  A correction of a numeric step without a photo: refused; with a photo: entry s{k}_2 with its own path and
          SHA-256; the s{k}_1 photo unchanged (same bytes).
      2e  The transaction fails after the upload (fake hook): no entry, the file removed, the error says so; with the
          delete also failing: the error names the path left.
      2f  signPrepared: an entry of a numeric step with evidence null written directly into the fake store (as a
          client bypassing the service would) -> refused, naming that step; after a correction with a photo -> signs.
      2g  deleteDraft of a draft with photos and one orphan (put directly): the record, entries and confirmations gone
          in ONE transaction (as 80H counts it) and every file under the folder gone. With one delete failing: the
          error names the file left; deleteLeftoverEvidence removes it and returns 1; deleteLeftoverEvidence while
          the record exists: refused.
      2h  The strict reader refuses an entry whose evidence is missing, has a sixth key, names another entry's path,
          has a lowercase sha256, or a fileName that does not match its content type.
      2i  Full Force run: all 103 steps with a photo for the 76 numeric ones (null for the text ones), sign, confirm
          every formula by another user, approve -> conclusion allAgree true; 76 files in the fake.

## Task 6 — Final checks
    npx vitest run --reporter=dot     (whole suite — always)
    npx tsc --noEmit                  (always)
    npm run build                     (REQUIRED — existing source files edited: templateVerificationService.ts,
                                       src/types/templateVerification.ts)
Read only each run's summary: test files / tests / failed, and the exit code. Known flaky: phase80dPlatformValidationField
("Task 1e", "Task 2d"); phase79dCorrections "3c"; phase77WorkEntryPage.test.tsx "summary -> Save calls
createInstrumentLog once ..."; a vitest "Unhandled Error" worker RPC timeout with no test named — run the suite once
more with nothing else running. If anything fails, list the failing files, run each alone once, and report both
results. Do not change them.

## Task 7 — Report
Write docs/PHASE_80H2_RESULT.md containing:
  1. Pre-work output with HEAD and full paths (dev server: what serves it).
  2. Baseline (carried with the empty list, or run).
  3. Files created / changed with line counts; for each edited file the `git diff --no-index` against the scratch
     copy (full for the type file, the rules and the 80H test; for the service the changed functions); files newer
     than this prompt outside docs/ (command and output).
  4. Task 1 gate: both SHA-256 digests; numeric / text counts per fixture; any boolean app value.
  5. The service API as written, and every new refusal sentence.
  6. The rules table of 3c.
  7. Every 80H test line edited (old -> new), by kind e1 / e2.
  8. Final counts per run, tsc exit code, build exit code.
  9. Every place this prompt was wrong, and every choice it did not decide.
  10. What 80I (the screen: the Ctrl+V paste box of V57, showing the photo, retrying a failed upload,
      deleteLeftoverEvidence) and 80J (the report: re-hash each photo and compare with the stored SHA-256) need.

## Constraints
  - Touch ONLY: src/services/templateVerification/verificationEvidence.ts (new);
    src/types/templateVerification.ts; src/services/templateVerificationService.ts; firestore.rules (entries create
    rule only); storage.rules (one new block only); src/services/__tests__/fakeStorage.ts (new);
    src/services/__tests__/phase80h2VerificationEvidence.test.ts (new);
    src/services/__tests__/phase80hVerificationService.test.ts (Task 4 edits only); docs/PHASE_80H2_RESULT.md (new).
    Anything else, stop and ask. Do NOT edit src/services/firebase.ts, verificationRecord.ts, samplePlan.ts, the
    80F / 80G / 80G2 files, phase80hVerificationRecord.test.ts, or any screen.
  - Do NOT modify existing tests beyond Task 4. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT compress, resize or convert the photo: store the bytes as given.
  - Do NOT import from src/services/validationReport/ (80E code, parked).
  - Do not commit, push or deploy (no hosting, no firestore or storage rules). Do not run firebase CLI commands.
    Do not touch the worktree .claude/worktrees/phase-75-email-code-login-5aad3b.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_80H2_RESULT.md` shows the pre-work as expected, the Task 1 gate passed (both digests; Force 76 / 27),
   only the named files touched, the 80H test edited only by e1 / e2 with all 32 of its tests passing, the new tests
   2a-2i passing, final full run with no failure other than a known flaky test that passes alone, tsc exit 0,
   build exit 0.
2. The planner reads the new rule lines one by one against 3a / 3b, re-checks the scratch diffs (no other line
   changed), and recomputes the SHA-256 and the numeric / text counts outside the repo.
3. The owner reads RESULT section 10 and agrees that the paste box (V57) is carried into 80I; then 80H2 closes.
   Rules stay NOT deployed until 80I.
