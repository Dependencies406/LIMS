# Phase 85B — Backup button for Template Verifications with their calculator photos

## Model and effort
**Claude Opus 5.5 · Effort: High**
Edits to two existing files with callers and tests (the backup service added in 85A and the Settings backup window)
plus two new test files. The failure mode is silent: a ZIP that downloads but leaves out a hand value, a CP
confirmation or a photo, or holds a photo that is not the one the entry names. The hard part is Task 1 (the ZIP
content, the photo SHA-256 check and the failed-photo list, proved by tests before any screen work). STOP rather than
work around it if: a collection or field named below does not exist as stated, the fake Firestore cannot serve a
subcollection query, an existing 85A test fails because of this phase, or the Jobs / Templates / Records downloads
would have to change behaviour.

## Context for a fresh session
Governing: ADR-022 open question 3 (`docs/adr/ADR-022-template-verification.md:270`, "Backup"); owner rulings V53,
V178-V185 and V189-V193 (`docs/PHASE_81E_STATUS.md`, sections "Owner rulings for 85" and "Owner rulings for 85B").
Previous phase of this feature: `docs/completed/PHASE_85A_RESULT.md` (the Templates / Records buttons). Previous
RESULT for the baseline: `docs/completed/PHASE_81E_RESULT.md` (final 317 files / 5815 tests, 0 failed; tsc exit 0;
section 6).

Verified facts (planner, read only on the owner PC, 2026-11-27):
- F1 `src/services/backupExportService.ts` (173 lines, Phase 85A): `readCollection` (:75-79,
  `getDocs(query(collection(getFirestore(), name)))`), `toDocuments` (:81-85, `_docId` + `serializeFirestore`, sorted by
  `_docId` with `<`), `finish` (:113-122, writes manifest.json, `generateAsync` uint8array DEFLATE 6), `BackupManifest`
  (:43-53, `kind: 'templates' | 'records'`), `BackupDownloadResult` (:60-64), `download` (:160-163),
  `downloadTemplatesBackup` / `downloadRecordsBackup` (:165-173). Imports `serializeFirestore`, `triggerDownload`,
  `fileTimestamp` from `./driveBackupService` (:19).
- F2 `src/components/DriveBackupModal.tsx` (420 lines): `type BackupKind = 'jobs' | 'templates' | 'records'` (:31);
  `lastKind` / `exportResult` state (:49-50); `handleExport(kind: 'templates' | 'records')` (:101-122, progress text
  only, no history); section "Other backups (separate ZIP files)" with two rows (:193-224); Templates / Records success
  box (:292-319: file name, size, one `<li>` per `manifest.collections` entry, voided line for records); error box
  (:321-330). All download buttons use `disabled={status === 'running'}` (:183, :201, :213).
- F3 Collections and subcollections (constants `src/services/templateVerificationService.ts:134-137`):
  `templateVerifications`, `templateVerificationRanges`, subcollections `entries` and `cpConfirmations` under
  `templateVerifications/{id}`. Statuses: `'draft' | 'prepared' | 'approved'` (`src/types/templateVerification.ts:31`).
- F4 An entry (`HandEntry`, `src/types/templateVerification.ts:119-137`) has `evidence: VerificationEvidence | null`
  (null = no photo). `VerificationEvidence` (:107-117): `path` =
  `templateVerifications/{id}/evidence/{entryId}/{sha256}` (Storage), `fileName` = `${entryId}.png` | `${entryId}.jpg`,
  `contentType`, `bytes`, `sha256` (64 uppercase hex). Corrections (`kind: 'correction'`, n >= 2) are separate entry
  documents with their own photo.
- F5 `sha256HexOf(bytes: Uint8Array): Promise<string>` (`src/services/templateVerification/verificationEvidence.ts:32-39`)
  returns 64 UPPERCASE hex; the file is pure (header :1-15; one type-only import :17).
- F6 Reading rules: `templateVerifications` :511, `entries` :569, `cpConfirmations` :602, `templateVerificationRanges`
  :642 (`firestore.rules`), photos `storage.rules:125` — all `allow read: if request.auth != null;`. No rules change.
- F7 The Jobs backup downloads Storage files with `getStorage()`, `ref(storage, path)`, `getBytes(fileRef)` from
  `firebase/storage` (`src/services/driveBackupService.ts:9`, :214-215), one by one, and records a failed file instead of
  stopping (:220-223). The app shows a verification photo through `getDownloadURL` (`src/services/templateVerificationPhoto.ts:13`),
  not `getBytes`.
- F8 UNVERIFIED — `getBytes` in a browser needs CORS set on the Storage bucket. `cors.json` exists at the repo root
  (GET/HEAD, origin `*`); whether it was ever applied to the bucket is NOT known. Not testable in jsdom; the owner's
  check decides. Do not try to change or apply CORS.
- F9 Test fake `src/services/__tests__/fakeFirestore.ts`: `collection(db, ...segments)` joins segments (:55-58), so a
  subcollection is `templateVerifications/{id}/entries`; `getDocs` returns direct children only (:102-110). The 85A test
  mocks it with `getFirestore` added (`src/services/__tests__/phase85aBackupExport.test.ts:16-30`, including a
  `firebase/storage` mock). The 85A window test mocks `../../services/backupExportService` with only
  `downloadTemplatesBackup` and `downloadRecordsBackup` (`src/components/__tests__/phase85aDriveBackupModal.test.tsx:19-22`).
  UNVERIFIED: that this mock still works when the window imports one more function from that module (vitest throws
  only when a missing mock export is ACCESSED; the 85A tests never click the new button). Confirm by running the 85A
  window test; if it fails, STOP (do not edit it).
- F10 Planner check: no file outside docs/ is newer than `docs/completed/PHASE_81E_RESULT.md`; HEAD f78d7d6;
  `git status --short` 112 lines before this prompt was written.

Owner rulings for this phase (V189-V193): every status (draft, prepared, approved); only photos named by an entry
(entries and corrections), not leftover files in Storage; each photo's SHA-256 checked against `evidence.sha256`,
mismatches listed on screen and in manifest.json and the photo still written; a photo that cannot be downloaded does
not stop the ZIP — it is left out and listed on screen and in manifest.json. The tick box "Include deleted …" does not
apply. No restore, no automatic backup, no history entry.

The problem: Template Verifications (ISO/IEC 17025 7.11.2 / 7.11.6 evidence) and their calculator photos are in no
backup the lab controls. This phase adds the fourth button (V182, V183).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_85B_PROMPT_BACKUP_TEMPLATE_VERIFICATIONS.md — this file
  - src/services/backupExportService.ts — whole file (173 lines): the file to extend
  - src/components/DriveBackupModal.tsx :25-125 and :175-335 — the window to extend
  - src/services/__tests__/phase85aBackupExport.test.ts :1-64 — how to mock firestore + storage and unzip
  - src/components/__tests__/phase85aDriveBackupModal.test.tsx :1-80 — how the window is tested
  - src/types/templateVerification.ts :100-140 — VerificationEvidence and HandEntry
Do not survey the codebase beyond these and the greps named below.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected: branch
feature/trace-ui at f78d7d6; two worktrees (the main folder and .claude/worktrees/phase-75-email-code-login-5aad3b,
which you must not touch); 113 status lines (112 + this prompt); a dev server, if any, running from
C:\Users\seela\Desktop\LIMS-New (if the command line does not show the folder, probe it as 85A did: request a file
that exists only in the main folder from http://localhost:5173 and report the HTTP status).

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_81E_RESULT.md — final 317 files / 5815 tests, 0 failed; tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_81E_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD is f78d7d6 AND that list is empty: do NOT run the suite now; the baseline is the counts above; say so in the
RESULT and show the empty list. Otherwise: report the list, then run npx vitest run --reporter=dot and
npx tsc --noEmit once and record those counts as the baseline. Known flakes under full-suite load: the vitest
"[vitest-worker]: Timeout calling onTaskUpdate" Unhandled Error (no test named) and
phase80dPlatformValidationField "Task 2d": rerun once / run alone once and report. Any other failure: STOP.

## Task 1 — The ZIP content (the gate: nothing else starts until its tests pass)
In src/services/backupExportService.ts only (no other source file):
1a. Header comment: add one line naming Phase 85B, V189-V193 (Template Verifications ZIP). Keep everything 85A wrote;
    the existing Templates / Records functions and their output stay byte for byte the same.
1b. BackupManifest: `kind` becomes 'templates' | 'records' | 'templateVerifications'; add an optional
    `photos?: VerificationPhotoSummary` (verifications only), where
      VerificationPhotoSummary = {
        named: number;        // entries whose evidence is not null
        written: number;      // photo files in the ZIP (= named - failed.length)
        failed: Array<{ verificationId: string; entryId: string; path: string; error: string }>;
        sha256Mismatch: Array<{ verificationId: string; entryId: string; path: string; expected: string; actual: string }>;
      }
    Templates / Records manifests do not get the `photos` key at all.
1c. Export VERIFICATION_BACKUP_FILES = ['templateVerifications', 'templateVerifications.entries',
    'templateVerifications.cpConfirmations', 'templateVerificationRanges'] (this order = manifest order = file stems).
1d. buildTemplateVerificationsBackup(onProgress?: (step: string) => void): Promise<BackupBuild>:
    - Read `templateVerifications` (whole collection, every status, F3) with readCollection; documents as toDocuments.
    - For each verification, in _docId order: getDocs(query(collection(getFirestore(), 'templateVerifications', id,
      'entries'))) and the same for 'cpConfirmations'. Each document becomes
      { _verificationId: id, _docId, ...serializeFirestore(data) }. Sort each file by _verificationId, then _docId
      (code-unit `<`, as toDocuments). No collectionGroup query.
    - Read `templateVerificationRanges` (whole collection) as toDocuments.
    - Write the four JSON files `<stem>.json` = { collection: <stem>, count, documents }, JSON.stringify(..., null, 2),
      ALWAYS present (count 0 when empty), exactly as the 85A files.
    - Photos: for every entry whose `evidence` is not null (F4), in the order of the entries file: getBytes(ref(
      getStorage(), evidence.path)) — the path stored in the entry, never rebuilt. Convert to Uint8Array; compute
      sha256HexOf (F5, import from './templateVerification/verificationEvidence'); if it differs from evidence.sha256,
      add to sha256Mismatch and STILL write the photo. Write it at `photos/<verificationId>/<evidence.fileName>` with
      per-file option `{ compression: 'STORE' }` (JPEG/PNG are already compressed). If getBytes or the hash throws:
      add { verificationId, entryId, path, error: err.message } to failed, write nothing for it, continue (V192).
      One photo at a time (no Promise.all). An entry with evidence null gives no photo and no list entry.
    - manifest: { kind: 'templateVerifications', exportedAt, appVersion: 'LIMS', collections: { stem: count } in the
      1c order, photos }. Then finish() as 85A (manifest.json, DEFLATE 6 for the rest).
    - onProgress: `Reading templateVerifications…`, `Reading entries and CP confirmations (<i> / <n>)…` once per
      verification, `Reading templateVerificationRanges…`, `Downloading photo <k> / <named>…` per photo, `Compressing…`.
    - No write of any kind (Firestore, Storage, localStorage). No listAll. Nothing outside these four sources + the
      photos the entries name.
1e. downloadTemplateVerificationsBackup(onProgress?): build, then download(build,
    `LIMS_TemplateVerifications_${fileTimestamp()}.zip`); returns BackupDownloadResult as 85A.
1f. New test file src/services/__tests__/phase85bVerificationBackup.test.ts (node environment; firestore mocked as in
    phase85aBackupExport.test.ts :16-24; firebase/storage mocked with getStorage, ref = (_s, path) => ({ path }), and
    getBytes reading a Map<path, Uint8Array> and rejecting with Error('storage/object-not-found') for a missing path).
    Use real sha256HexOf (globalThis.crypto.subtle) to make the seeded sha256 values. Tests:
    a. Two verifications (one 'draft', one 'approved') each with 2 entries and 1 cpConfirmation, one ranges document,
       plus 1 doc in `records`: the ZIP holds manifest.json, the four JSON files and the photo files only; counts
       2 / 4 / 2 / 1; no records file.
    b. Every entries / cpConfirmations document carries _verificationId and _docId; sorted by _verificationId then
       _docId; a Timestamp field comes out as its ISO string.
    c. A photo is at photos/<verificationId>/<fileName>, its bytes equal the stored bytes, and the ZIP entry's
       compression is STORE (check JSZip's file object `options.compression` after loadAsync, or the raw
       compressedSize = uncompressedSize; state which you used).
    d. A correction (s3_2, kind 'correction') and the entry it corrects (s3_1) both have photos: both are written.
    e. An entry with evidence null: no photo, not in failed, not counted in named.
    f. A photo whose stored bytes do not hash to evidence.sha256: written anyway; listed in sha256Mismatch with
       expected / actual; not in failed.
    g. A photo whose path is missing in Storage: not in the ZIP; listed in failed with the error message; the other
       photos and all JSON files are still written; named / written correct.
    h. getBytes is called once per named photo with the exact evidence.path; never for an entry with evidence null;
       no collection read outside the four sources (spy on collection names as 85A test h).
    i. Empty database: the four files exist with count 0; photos { named 0, written 0, failed [], sha256Mismatch [] }.
    j. Templates and Records manifests have no `photos` key (one call each).
Run this file alone and phase85aBackupExport.test.ts: all pass. STOP and report if any fails twice.

## Task 2 — The button in the Backup & Export window
In DriveBackupModal.tsx only:
2a. BackupKind adds 'templateVerifications'; handleExport accepts it and calls
    downloadTemplateVerificationsBackup(onProgress). handleDownload and the Jobs path stay as they are.
2b. Third row in "Other backups (separate ZIP files)", same button style: button "Download Template Verifications" —
    "Template verifications with hand values, CP confirmations, ranges and calculator photos."
    Disabled while any download runs (as the others). The tick box does not affect it.
2c. The existing Templates / Records success box also serves this kind (same file name, size, collection lines).
    When manifest.photos exists, add under the collection lines:
      - "Photos: <written> of <named> written"
      - if failed.length > 0 (yellow): "Photos that could not be downloaded: <n>" and one line each
        "<verificationId>/<entryId>: <error>"
      - if sha256Mismatch.length > 0 (yellow): "Photos whose SHA-256 does not match: <n>" and one line each
        "<verificationId>/<entryId>"
    Nothing else in the window changes.
2d. New test file src/components/__tests__/phase85bDriveBackupModal.test.tsx (jsdom; mocks as the 85A window test,
    with downloadTemplateVerificationsBackup added to the backupExportService mock). Tests:
    a. The button calls downloadTemplateVerificationsBackup once; the success box shows the file name, the four
       collection counts and "Photos: 5 of 6 written".
    b. With one failed photo and one mismatch in the mocked manifest, both yellow lines and their item lines show.
    c. With failed [] and sha256Mismatch [] neither yellow line shows.
    d. While the download is pending, all four download buttons are disabled.
    e. An error shows "Export failed" with its message.
    f. The button never calls saveBackupHistory or downloadBackup.
Run this file and both 85A test files: all pass, the 85A files unchanged.

## Task 3 — Final checks
    npx vitest run --reporter=dot      (whole suite)
    npx tsc --noEmit
    npm run build                      (required: two existing source files are edited)
Read only each run's summary: test files / tests / failed, and the exit code. If anything fails, list the failing
files, run each alone once, and report both results. Do not change them.

## Task 4 — Report
Write docs/PHASE_85B_RESULT.md containing:
  1. Pre-work output with HEAD, worktrees, status count, the dev server folder (and how it was established).
  2. Baseline (carried with the empty list shown, or run with counts).
  3. Every file changed or added, with line count, LF/CRLF, md5; `git diff --stat` of the two edited files; the lines
     REMOVED from each edited file (everything else must be additions); confirmation that the 85A functions'
     bodies are unchanged.
  4. The separate runs of Task 1 and Task 2 (files, counts), then final counts of the suite, tsc and build, each with
     exit code; which check you used in test 1f-c.
  5. A mutation check: turn off the SHA-256 comparison (always equal) -> test f fails; restore; show both runs.
  6. `git status --short | Measure-Object -Line` at the end (expected 117: 113 + 3 new files + this RESULT; the two
     edited files are already counted; explain any difference).
  7. Every place this prompt was wrong, and every choice you made that the prompt did not fix.

## Constraints
  - Touch ONLY: src/services/backupExportService.ts, src/components/DriveBackupModal.tsx, the two new test files,
    docs/PHASE_85B_RESULT.md. Anything else (driveBackupService.ts, verificationEvidence.ts, fakeFirestore.ts,
    any 85A test): stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies (JSZip package.json:35, firebase :30 are already there).
  - Do NOT change downloadBackup, the Jobs / Templates / Records ZIPs, the history, firestore.rules, storage.rules,
    cors.json, any index, or any bucket setting.
  - Do NOT use listAll, collectionGroup, or any write. Do NOT include Storage files no entry names.
  - Do NOT add customers, users, roles or any other collection (V185 is a later phase).
  - Do NOT deploy and do NOT commit.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it. Assume this prompt contains an error
    and find it.
```

## Done when
1. Planner VERIFY of `docs/PHASE_85B_RESULT.md` passes (suite 0 failed, tsc 0, build 0; only the named files changed;
   the 85A functions unchanged; mutation check shown).
2. Owner check on the dev server (http://localhost:5173, logged in as Admin):
   a. Settings -> "Backup & Export". Under "Other backups (separate ZIP files)" there is a third button
      "Download Template Verifications".
   b. Click it. Wait until the green box appears (photos download one by one; this can take a while). The box lists
      templateVerifications, templateVerifications.entries, templateVerifications.cpConfirmations,
      templateVerificationRanges with counts, and "Photos: X of Y written".
   c. Ideal result: X = Y, no yellow lines. If there is a yellow line "could not be downloaded", photograph the box
      and send it to the planner (likely the Storage CORS setting, F8 — a separate fix, not a reason to change code).
   d. Open the file `LIMS_TemplateVerifications_....zip` from Downloads (double-click in File Explorer). Open the
      folder `photos`, then one verification folder, and open a photo: it is a calculator photo.
   e. Open `manifest.json` in Notepad: the counts and photo numbers are the same as in the green box.
   f. Click "Download Templates" once: it still works as in 85A.
3. No deploy (V143): the button goes live with the batched hosting deploy. No rules change.
