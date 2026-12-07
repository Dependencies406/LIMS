# Phase 86A — RESULT: Backup buttons for Customers & Instruments, Users & Roles, Service Requests

Date: 2026-11-27 · Model: Claude Opus 5.5 · Prompt: `docs/PHASE_86A_PROMPT_BACKUP_CUSTOMERS_USERS_REQUESTS.md`

Status: **built, uncommitted, undeployed.** Owner dev-server check (Done when, step 2) pending.

## Pre-work

| Check | Result |
|---|---|
| `git branch` | `* feature/trace-ui` |
| `git rev-parse --short HEAD` | `f78d7d6` |
| `git worktree list` | `C:/Users/seela/Desktop/LIMS-New  f78d7d6 [feature/trace-ui]`<br>`C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]` (left alone) |
| `git status --short` count | 117 (as expected: 116 + the prompt) |
| node processes | PID 38528 `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`<br>PID 788 `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` |

The vite process runs from `C:\Users\seela\Desktop\LIMS-New\node_modules\...` (the main folder). The nested
folder `LIMS-New-Backup` exists inside the project; no node process runs from it.

## Baseline

`$since` = `docs\completed\PHASE_85B_RESULT.md` LastWriteTime = 11/27/2026 11:14:53.
The changed-since list (`git ls-files -m -o --exclude-standard -- . ":(exclude)docs"` filtered by LastWriteTime)
was **empty** (count 0) and HEAD is `f78d7d6`, so the suite was not run before the edits.
Baseline carried from 85B: **319 files / 5833 tests, 0 failed; tsc exit 0.**

## Gate (Task 1)

| | Result |
|---|---|
| 1a | `backupExportService.ts` 313 lines, MD5 `DEFD35981549818AA70F4A141E34FD88` ✔; `DriveBackupModal.tsx` 470 lines, MD5 `B2589160E8554B3481A3A7174E0E19B3` ✔ |
| 1b | `PhotoRecord.storagePath` at `customerInstrumentPhotos.ts:18` (interface :17-26, `InstrumentPhotos` :28-31) ✔; `photoStoragePath` returns ``customerInstruments/${instrumentId}/photos/${kind}_${now.getTime()}.jpg`` at :103 ✔. `LogAttachment.path` at `customerInstrumentLog.ts:60` (interface :58-67) ✔; `attachmentStoragePath` :205-207 returns ``customerInstrumentLogs/${logId}/${nowMs}_${sanitized name}`` ✔ |

Also read (not part of the gate): `allow read: if request.auth != null` for users :22, customers :87,
customerInstruments :118, customerInstrumentLogs :141, serviceRequests :1015, roles :1034 in `firestore.rules`;
`storage.rules` :74 and :87 read if signed in. The prompt's numbers are the `allow read` lines (the `match` lines are
:7, :53, :110, :134, :995, :1033).

## Files changed / new

| File | State | Lines | EOL | MD5 |
|---|---|---|---|---|
| `src/services/backupExportService.ts` | edited (untracked `??`) | 471 (was 313) | LF | `71ac48a19c396faf3947c6e9df5bbcc3` |
| `src/components/DriveBackupModal.tsx` | edited (` M`) | 551 (was 470) | LF | `bcdfe0a0809eeba31fb06c2362bb0a84` |
| `src/services/__tests__/phase86aBackupExport.test.ts` | new | 333 | LF | `9174f7ed21c8e32654fd1816b225719c` |
| `src/components/__tests__/phase86aDriveBackupModal.test.tsx` | new | 232 | LF | `aaf38c163d78124f98d176123eafc87f` |

`git diff --stat HEAD -- src/components/DriveBackupModal.tsx`:
`src/components/DriveBackupModal.tsx | 237 +++++++++-  1 file changed, 233 insertions(+), 4 deletions(-)`
(vs HEAD, so it includes the uncommitted 85A/85B edits; this phase added 81 lines, 470 → 551).
`backupExportService.ts` is untracked, so there is no diff vs HEAD.

### Exported names added (`backupExportService.ts`)
- `CUSTOMER_BACKUP_COLLECTIONS` = `['customers', 'customerInstruments', 'customerInstrumentLogs']`
- `USERS_ROLES_BACKUP_COLLECTIONS` = `['users', 'roles']`
- `SERVICE_REQUEST_BACKUP_COLLECTIONS` = `['serviceRequests']`
- `StorageFileSummary` (interface: `named`, `written`, `failed[{collection, docId, path, error}]`)
- `BackupManifest.kind` gains `'customers' | 'usersRoles' | 'serviceRequests'`; `BackupManifest.files?: StorageFileSummary`
- `buildCustomersBackup`, `buildUsersRolesBackup`, `buildServiceRequestsBackup`
- `downloadCustomersBackup`, `downloadUsersRolesBackup`, `downloadServiceRequestsBackup`

Internal: `buildBackup` also returns `documents` (written documents per collection); its three existing callers
read only `zip` / `collections` / `leftOut`, unchanged. New internal `namedCustomerFiles` (first naming of a
path kept; instrument photos before log attachments; documents in `_docId` order). `buildTemplatesBackup`,
`buildRecordsBackup`, `buildTemplateVerificationsBackup` and their download functions are not changed.
Header comment: one Phase 86A line (two physical lines).

### Window (`DriveBackupModal.tsx`)
`BackupKind` and `handleExport` take the three new kinds; each calls its own download function with
`onProgress` only. Three rows after the Template Verifications row, same classes and the texts given. Success
box: after the 85B photos block, `Files: {written} of {named} written` and, only when failures exist, a yellow
"Files that could not be downloaded: {n}" list of `path: error`. Nothing else changed.

## Tests

`src/services/__tests__/phase86aBackupExport.test.ts` (9 tests):

| Test | State |
|---|---|
| a: manifest + three JSON files with the right counts; inactive customer and portalCode kept | pass |
| b: 5 files at files/<path>, bytes as getBytes returned, STORE; manifest.files named 5 written 5 | pass |
| c: a path named twice is downloaded once and counted once | pass |
| d: a file getBytes rejects is absent and listed; other files and all JSON are written | pass |
| e: no photos / no attachments / malformed elements add no file and no failure | pass |
| f: Users & Roles has users.json and roles.json only; no notifications; no Storage read | pass |
| f: Service Requests has serviceRequests.json only; no Storage read | pass |
| g: kinds and download file names | pass |
| h: no Firestore write by any of the three builders | pass |

`src/components/__tests__/phase86aDriveBackupModal.test.tsx` (8 tests):

| Test | State |
|---|---|
| i. the three buttons and their descriptions render, after the Template Verifications row | pass |
| j. "Download Customers & Instruments" calls downloadCustomersBackup once with onProgress only (tick box ticked) | pass |
| j. "Download Users & Roles" calls downloadUsersRolesBackup once with onProgress only (tick box ticked) | pass |
| j. "Download Service Requests" calls downloadServiceRequestsBackup once with onProgress only (tick box ticked) | pass |
| k. a result with files shows "Files: 4 of 5 written" and the failed path in yellow | pass |
| k. a result with files and no failures shows the Files line and no yellow list | pass |
| k. a result without files shows no Files line | pass |
| l. while one export runs, all seven download buttons are disabled | pass |

Notes: (h) the fake exposes `setDoc`, `addDoc`, `updateDoc`, `deleteDoc`, `runTransaction` (no `writeBatch`);
each is wrapped in a spy and asserted not called, and the test asserts `writeBatch` is not exported by the fake.
(b) STORE is checked by compressed size = uncompressed size for every file. (l) the existing rows use
`disabled={status === 'running'}`; the new rows use the same.

No existing test was edited.

## Final checks (Task 5)

| Run | Test files | Tests | Failed | Exit |
|---|---|---|---|---|
| Baseline (carried from 85B, not run) | 319 | 5833 | 0 | tsc 0 |
| `npx vitest run src/services/__tests__/phase86aBackupExport.test.ts` | 1 | 9 | 0 | 0 |
| `npx vitest run` 86A modal + 85B modal + 85A modal tests | 3 | 21 | 0 | 0 |
| `npx vitest run --reporter=dot` (whole suite) | **321** | **5850** (5833 + 17) | **0** | **0** |
| `npx tsc --noEmit` | — | — | — | **0** (no output) |
| `npm.cmd run build` | — | — | — | **0** (`✓ built in 29.90s`) |

The build ran (required: two existing source files edited). No flaky test failed in this run.

## git status --short

Before writing this RESULT: **119** (117 + 2 new test files). With this RESULT: **120**.

## What in the prompt turned out to be wrong or imprecise

None of these blocked the work, so I did not stop.

1. **Done when, 2a: "under 'Other backups' there are seven buttons".** Wrong. "Other backups" now has **six**
   buttons (Templates, Calibration Records, Template Verifications + the three new ones). The seventh, the Jobs
   "Download Backup" button, is above that section. Task 4 (l) "all seven buttons" is right (whole window).
2. **Task 3d "the four existing rows".** "Other backups" had three rows. Four is right only if it counts the Jobs
   button.
3. **`LogAttachment` at `customerInstrumentLog.ts:58-68`.** The interface is :58-67 (:68 is blank). Minor.
4. **`firestore.rules` line numbers** (:22, :87, :118, :141, :1015, :1034) point at the `allow read` lines, not the
   `match` lines. Every one is correct as an `allow read: if request.auth != null` line.
5. **Not wrong, but not covered by this backup:** `storage.rules:32` has `customers/{customerId}/files/{fileName}`
   (read/write if signed in), and `src/dataLifecycle/firestoreOwnership.ts:124-129` lists
   `customers/{customerId}/attachments`, `customers/{customerId}/serviceRequests` and Storage `customers/{customerId}/**`.
   No current code in `src/` writes those paths, and `firestore.rules` has no match for those subcollections (so the
   browser could not read them anyway). This phase backs up only the files that documents name (V194 scope).
   **I did not check whether Storage holds old files under `customers/`**, because that needs a Storage listing.
   If old files are there, this ZIP does not include them. That is a question for the owner, not a change made here.
6. `firestore.rules` also has `jobs/{jobId}/serviceRequests` and `jobs/{jobId}/notifications` (:1215, :1220).
   These are Jobs subcollections, outside this phase. The Service Requests ZIP reads only the top-level
   `serviceRequests` collection, and test (f) checks that `jobs/j1/serviceRequests/x1` is not in it.

## Not done / not verified
- Owner dev-server check (Done when, step 2): not done. The buttons have not been clicked against real data.
  The real file count, any Storage CORS or permission failures, and the ZIP size with real photos are unknown.
- No commit, no deploy, no rules change, no Firestore or Storage write.
