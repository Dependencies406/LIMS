# Phase 86A — Backup buttons: Customers & Instruments, Users & Roles, Service Requests

## Model and effort
**Claude Opus 5.5 · Effort: High**
Edits to two files that already carry four working backup buttons (Jobs, 85A Templates / Calibration Records,
85B Template Verifications) and their tests. The hard part is reading every Storage file the customer-instrument
documents name, writing it into the ZIP, and never stopping the ZIP for one bad file — a silent gap here means a backup
that looks complete and is not. STOP (do not work around) if: an existing test fails after your edit; a collection or
field named below does not exist as stated; anything would need a Firestore / Storage write or a rules change.

## Context for a fresh session
Governing rulings: V53, V178-V185, V189-V193 and **V194-V199** in `docs/PHASE_85B_STATUS.md`, sections
"Owner rulings for 85", "Owner rulings for 85B", "Owner rulings for 86". Previous RESULT:
`docs/completed/PHASE_85B_RESULT.md` (final 319 files / 5833 tests, 0 failed; tsc 0; build 0).

Verified facts (planner, read only on the owner PC, 2026-11-27):
- `src/services/backupExportService.ts` — 313 lines, LF, md5 defd35981549818aa70f4a141e34fd88, untracked (`??`).
  Exports TEMPLATE_BACKUP_COLLECTIONS :26, RECORD_BACKUP_COLLECTIONS :35, VERIFICATION_BACKUP_FILES :49,
  VerificationPhotoSummary :59, BackupManifest :70 (`kind: 'templates' | 'records' | 'templateVerifications'` :71),
  BackupBuild :84, BackupDownloadResult :89. Internal: readCollection :104-108, toDocuments :110-114,
  buildBackup :116-140 (returns `{ zip, collections, leftOut }`), finish :142-151, writeJson :207-209,
  buildTemplateVerificationsBackup from :217 (the 85B photo loop from :252: getBytes one at a time, STORE, failures
  listed and the ZIP continues), download :293-296, the three download* functions :298-313.
- `src/components/DriveBackupModal.tsx` — 470 lines, md5 b2589160e8554b3481a3a7174e0e19b3, modified (` M`).
  `type BackupKind` :32; `handleExport(kind)` :103-125; "Other backups (separate ZIP files)" rows :197-242
  (Template Verifications row :227-240); success box for non-Jobs kinds :311-; the 85B photos block :336-.
- Collections (all readable by any signed-in user, `firestore.rules`): `customers` :87, `customerInstruments` :118,
  `customerInstrumentLogs` :141, `users` :22, `roles` :1034, `serviceRequests` :1015. No subcollection match exists
  under customers, customerInstruments, customerInstrumentLogs, serviceRequests or roles. `users/{id}/notifications`
  and `users/{id}/preferences` exist (:34-47) and are OUT of scope (planner choice agreed by the owner).
- Storage reads (`storage.rules`): `customerInstruments/{id}/photos/{fileName}` read if signed in :74;
  `customerInstrumentLogs/{logId}/{fileName}` read if signed in :87. `getBytes` from the browser works on this bucket
  (85B owner check, 2026-11-27).
- Files named by documents:
  - `customerInstruments.photos` is an object of lists; `PhotoRecord` has `storagePath`, `url`, `uploadedAt`,
    `uploadedBy`, optional `hidden` (`src/services/customerInstrumentPhotos.ts:17-31`; kinds `instrument` /
    `nameplate`). Hidden photos stay in the list AND in Storage; a deleted photo leaves the list and its file is deleted
    (`customerInstrumentPhotos.ts:77-99`, `customerInstrumentService.ts:205-217`).
  - `customerInstrumentLogs.attachments` is a list of `LogAttachment` with `name`, `path`, `url`, `contentType`,
    `size`, `uploadedAt`, `uploadedBy` (`src/services/customerInstrumentLog.ts:58-68`, `attachments` :75).
  - No hash is stored for these files, so there is no SHA-256 check (unlike 85B).
- `customers` documents hold `portalCode`: written to the ZIP as stored (V196).
- Tests to copy the mocking pattern from: `src/services/__tests__/phase85bVerificationBackup.test.ts:20-40`
  (`firebase/firestore` = `./fakeFirestore`; `firebase/storage` mocked with a `getBytes` returning an ArrayBuffer) and
  `src/components/__tests__/phase85bDriveBackupModal.test.tsx`.

Problem: customers, their instruments, instrument logs (with photos and attachments), users, roles and service
requests are in no backup (V185). This phase adds three download buttons (V197, V198); Equipment Control is 86B.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_86A_PROMPT_BACKUP_CUSTOMERS_USERS_REQUESTS.md — this file
  - src/services/backupExportService.ts — the file you extend (all 313 lines)
  - src/components/DriveBackupModal.tsx — lines 25-140 and 190-380 only
  - src/services/__tests__/phase85bVerificationBackup.test.ts — lines 1-80 only (mock pattern)
  - src/components/__tests__/phase85bDriveBackupModal.test.tsx — lines 1-80 only (mock pattern)
Do NOT read the STATUS file; every fact you need is in this prompt.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project) and that the dev server
(vite) runs from C:\Users\seela\Desktop\LIMS-New. Expected: branch feature/trace-ui at f78d7d6; `git status --short`
117 lines (116 + this prompt). Two worktrees: the main folder and
.claude/worktrees/phase-75-email-code-login-5aad3b — leave the second alone. If anything differs, STOP and report.

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_85B_RESULT.md — final 319 files / 5833 tests, 0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_85B_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD is f78d7d6 AND that list is empty (the planner's find -newer was empty): do NOT run the suite now; the
baseline is 319 / 5833 / 0 failed, tsc 0; say so in the RESULT and show the empty list. Otherwise report the list,
run `npx vitest run --reporter=dot` and `npx tsc --noEmit` once and record those counts as the baseline.

## Task 1 — Gate (read only; nothing else starts until this passes)
1a. backupExportService.ts is 313 lines with md5 defd35981549818aa70f4a141e34fd88 and DriveBackupModal.tsx is 470
    lines with md5 b2589160e8554b3481a3a7174e0e19b3 (Get-FileHash -Algorithm MD5). If either differs, STOP.
1b. Confirm by reading: `PhotoRecord.storagePath` (customerInstrumentPhotos.ts:17-31) and `LogAttachment.path`
    (customerInstrumentLog.ts:58-68) exist as stated, and the Storage paths they build are
    customerInstrumentPhotos.ts:103 and customerInstrumentLog.ts:205-207. If not, STOP.

## Task 2 — Service (src/services/backupExportService.ts; additive edits only)
2a. Add, in this order, after VERIFICATION_BACKUP_FILES:
      CUSTOMER_BACKUP_COLLECTIONS      = ['customers', 'customerInstruments', 'customerInstrumentLogs'] as const
      USERS_ROLES_BACKUP_COLLECTIONS   = ['users', 'roles'] as const
      SERVICE_REQUEST_BACKUP_COLLECTIONS = ['serviceRequests'] as const
2b. Types: extend `BackupManifest.kind` with `'customers' | 'usersRoles' | 'serviceRequests'`. Add
      export interface StorageFileSummary {
        named: number;    // distinct Storage paths named by the documents
        written: number;  // files in the ZIP (= named - failed.length)
        failed: Array<{ collection: string; docId: string; path: string; error: string }>;
      }
    and `files?: StorageFileSummary` on BackupManifest (Customers & Instruments backup only).
2c. buildBackup may RETURN the written documents per collection in addition to what it returns now (for example
    `documents: Record<string, BackupDocument[]>`). Its existing callers and their output must not change.
2d. buildCustomersBackup(onProgress?): every document of the three collections (keep = () => true: the "include
    deleted" tick box does not apply; inactive customers and portalCode included), one `<collection>.json` each, as
    buildBackup writes them. Then the files:
      - from each customerInstruments document: every element of every ARRAY value under `photos` (any key, hidden
        ones included) that is an object with a string `storagePath`;
      - from each customerInstrumentLogs document: every element of `attachments` that is an object with a string
        `path`.
    Use the serialized documents (or the raw data) — but the path text must be the stored string, unchanged.
    The same path named twice is downloaded once (keep the first collection / docId). Download one at a time with
    getBytes(ref(getStorage(), path)); write each to `files/<path>` with `{ compression: 'STORE' }`; onProgress
    `Downloading file k / n…`. A file that cannot be downloaded is NOT written, is listed in `files.failed` with its
    error message, and the ZIP continues. manifest: kind 'customers', exportedAt, appVersion 'LIMS', collections,
    files.
2e. buildUsersRolesBackup(onProgress?) and buildServiceRequestsBackup(onProgress?): buildBackup over their constants,
    keep = () => true, kinds 'usersRoles' and 'serviceRequests'. No Storage read. No subcollection read.
2f. downloadCustomersBackup / downloadUsersRolesBackup / downloadServiceRequestsBackup (onProgress?) with file names
    `LIMS_CustomersInstruments_${fileTimestamp()}.zip`, `LIMS_UsersRoles_${fileTimestamp()}.zip`,
    `LIMS_ServiceRequests_${fileTimestamp()}.zip`, through the existing `download`.
2g. Do NOT change buildTemplatesBackup, buildRecordsBackup, buildTemplateVerificationsBackup or their download
    functions (no refactor of the 85B photo loop). Update the header comment with one Phase 86A line.

## Task 3 — Window (src/components/DriveBackupModal.tsx; additive edits only)
3a. `BackupKind` and the `handleExport` parameter gain 'customers' | 'usersRoles' | 'serviceRequests'; handleExport
    calls the matching download function (the tick box is not passed to them).
3b. Three new rows after the Template Verifications row, same button classes, in this order:
      "Download Customers & Instruments" — "Customers, their instruments and instrument logs, with instrument photos and log attachments."
      "Download Users & Roles" — "User profiles and roles. Passwords are not included (they stay in Firebase Authentication)."
      "Download Service Requests" — "Service requests."
3c. In the success box, after the 85B photos block, when `exportResult.manifest.files` is present: a line
    `Files: {written} of {named} written`; if failed.length > 0 a yellow block "Files that could not be downloaded:
    {n}" listing each path and error (same look as the 85B failed-photos list). The 85B block is not changed.
3d. Nothing else in the window changes (Jobs button, tick box, history, the four existing rows).

## Task 4 — Tests (two NEW files only)
src/services/__tests__/phase86aBackupExport.test.ts (fake Firestore + mocked Storage as in 85B):
  a. Customers ZIP: manifest.json + customers.json / customerInstruments.json / customerInstrumentLogs.json with the
     right counts; an inactive customer and its portalCode are in customers.json.
  b. Files: an instrument with two `instrument` photos (one hidden) and one `nameplate` photo, a log with two
     attachments → 5 files at `files/<path>`, bytes equal to what getBytes returned; manifest.files named 5 written 5.
  c. A path named twice is downloaded once (getBytes call count) and counted once.
  d. getBytes rejects for one path → that file is absent, listed in files.failed (collection, docId, path, error),
     the other files and all JSON are written.
  e. A document with no `photos` / no `attachments`, or malformed elements (no string path), adds no file and no
     failure.
  f. Users & Roles ZIP: users.json and roles.json only; documents in users/{id}/notifications are NOT in the ZIP;
     getBytes never called. Service Requests ZIP: serviceRequests.json only; getBytes never called.
  g. Kinds and file names: 'customers' / 'usersRoles' / 'serviceRequests'; the three download functions use the
     three file-name prefixes.
  h. No Firestore write: setDoc / updateDoc / addDoc / deleteDoc / writeBatch (whichever the fake exposes) are not
     called by any of the three builders.
src/components/__tests__/phase86aDriveBackupModal.test.tsx:
  i. The three buttons and their descriptions render, after the Template Verifications row.
  j. Each button calls its own download function once; the tick box state is not passed.
  k. A result with files shows "Files: 4 of 5 written" and the failed path; a result without `files` shows no
     Files line.
  l. While one export runs, all seven buttons are disabled (or follow exactly what the existing rows do — read it,
     do not change it).

## Task 5 — Final checks
    npx vitest run --reporter=dot      (whole suite — always)
    npx tsc --noEmit                   (always)
    npm.cmd run build                  (required — two existing source files are edited)
Read only each run's summary: test files / tests / failed, and the exit code. If anything fails, list the failing
files, run each alone once, and report both results. Do not change them.
Expected: 321 files / 5833 + your new tests, 0 failed; tsc 0; build 0.

## Task 6 — Report
Write docs/PHASE_86A_RESULT.md containing: pre-work output with HEAD, worktrees, the vite process path and the
`git status --short` count; the baseline (carried with the empty list shown, or run); the gate results 1a-1b; for
each changed / new file: lines, LF / CRLF, md5, and `git diff --stat` for the modal (vs HEAD); the list of exported
names added; the test names a-l and their pass state; final counts of every run in a table; whether build ran and its
exit; `git status --short` count before writing the RESULT and with it (expected 119 and 120); anything in this
prompt that turned out to be wrong.

## Constraints
  - Touch ONLY: src/services/backupExportService.ts, src/components/DriveBackupModal.tsx, the two new test files,
    and docs/PHASE_86A_RESULT.md. Anything else, stop and ask.
  - Do NOT modify existing tests. If one fails, stop and explain.
  - Do NOT add dependencies (jszip is already used).
  - No Firestore or Storage write, no rules change, no deploy, no commit, no localStorage / history for the new kinds.
  - Do NOT include Equipment Control, calPlanDocuments (86B) or any other collection (V194).
  - Do NOT strip or mask any field (portalCode stays, V196).
  - If a stated fact in this prompt turns out to be wrong, STOP and report it. Assume this prompt contains an error
    and find it.
```

## Done when
1. Planner VERIFY of `docs/PHASE_86A_RESULT.md` passes (scope, tests, counts, no existing test changed).
2. Owner check on the dev server (signed in as an admin; steps are given in the chat at VERIFY):
   a. Settings → "Backup & Export": under "Other backups" there are seven buttons; the three new ones are last.
   b. "Download Customers & Instruments" → a `LIMS_CustomersInstruments_....zip` in Downloads; the green box shows
      customers / customerInstruments / customerInstrumentLogs counts and "Files: X of Y written" with no yellow
      list (if there is one, bring it back). Opening the ZIP shows the JSON files and a `files` folder; one
      instrument photo opens.
   c. "Download Users & Roles" → the users count equals the number of users the app lists; roles are listed.
   d. "Download Service Requests" → a ZIP with serviceRequests.json and its count.
   e. "Download Templates" still works as before.
3. No deploy (V143): the buttons go live with the batched hosting deploy. No rules change.
