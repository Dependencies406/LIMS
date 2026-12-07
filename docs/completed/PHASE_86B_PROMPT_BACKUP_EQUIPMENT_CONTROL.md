# Phase 86B — Backup button: Equipment Control

## Model and effort
**Claude Opus 5.5 · Effort: High**
Additive edits to two files that already carry six working "Other backups" buttons (85A, 85B, 86A) and their tests.
The hard part is reading five subcollections per equipment without a collectionGroup query, finding every Storage file
the documents name, and making a document with NO file path visible instead of silently missing — a silent gap here
means a backup that looks complete and is not. STOP (do not work around) if: an existing test fails after your edit; a
collection, subcollection or field named below does not exist as stated; anything would need a Firestore / Storage
write or a rules change.

## Context for a fresh session
Governing rulings: V194-V199 ("Owner rulings for 86") and **V200-V201** ("Owner rulings for 86B") in
`docs/PHASE_86A_STATUS.md`. Previous RESULT: `docs/completed/PHASE_86A_RESULT.md` (final 321 files / 5850 tests,
0 failed; tsc 0; build 0).

Verified facts (planner, read only on the owner PC, 2026-11-27):
- `src/services/backupExportService.ts` — 471 lines, LF, md5 71ac48a19c396faf3947c6e9df5bbcc3, untracked (`??`).
  SERVICE_REQUEST_BACKUP_COLLECTIONS :65; StorageFileSummary :82-89; BackupManifest :91-105 (kind :92,
  `files?` :104); `type BackupDocument` :123; readCollection :127-131; toDocuments :133-137; buildBackup :139-171;
  finish :173-; readVerificationChildren :220-231 (direct subcollection read per parent, no collectionGroup — copy
  this pattern); writeJson :238-240; buildCustomersBackup :375-406 (the file loop :378-396 — copy its behaviour);
  download :434-437; downloadServiceRequestsBackup :466-471 (end of file).
- `src/components/DriveBackupModal.tsx` — 551 lines, LF, md5 bcdfe0a0809eeba31fb06c2362bb0a84, modified (` M`).
  `type BackupKind` :36-43; `handleExport` :115-146; the Service Requests row :290-301 (the "Other backups" list closes
  :302); the 86A Files block in the success box :429-448.
- Firestore (`firestore.rules`): `equipmentControl/{equipmentId}` :968 with subcollections `usageLogs`,
  `calibrationEvents`, `documents`, `conversionEquations`, `constants` (:968-990), all `allow read, write: if
  request.auth != null`; no deeper subcollection. `calPlanDocuments/{docId}` :1375-1378, read if signed in. The only
  recursive match is the deny-all `{document=**}` :1436, so a collectionGroup query would be denied: read each
  subcollection by its direct path.
- The same five subcollection names are used by `equipmentControlService.rejectRegistration`
  (`src/services/equipmentControlService.ts`:328 `documents`, :342 the other four).
- Storage (`storage.rules`:62-64): `equipmentControl/{equipmentId}/{allPaths=**}` read if signed in. Equipment
  documents are uploaded to `equipmentControl/${equipmentId}/${docType}/${date}_${sanitized}`
  (`equipmentControlService.ts`:513) and stored with `storagePath: path` (:531, in
  `equipmentControl/{id}/documents`, :537); plan files to `equipmentControl/_common/cal_plan/${date}_${sanitized}`
  (:618) with `storagePath` (:633, in `calPlanDocuments`, :638). `EquipmentDocument.storagePath` is OPTIONAL
  (`src/types/index.ts`:1684), so old documents may have only `url`.
- No other Equipment Control field names a Storage file (planner grep of every upload in src/).
- `EquipmentStatus` includes `pending` and `retired` (`src/types/index.ts`:1578-1586): every equipment document is
  backed up whatever its status.
- Tests: the fake Firestore keys subcollections by full path and a parent query does not return subcollection
  documents (`src/services/__tests__/fakeFirestore.ts`:52-56, :103-106). Mock pattern:
  `src/services/__tests__/phase86aBackupExport.test.ts`:1-60 and `src/components/__tests__/phase86aDriveBackupModal.test.tsx`:1-60.
  The 85A / 85B / 86A modal tests mock backupExportService with a factory that does not list later download
  functions; that worked when 86A added three (they are only touched on click). The 86A test "l" names seven buttons
  and test "i" checks their order only, so an eighth button after Service Requests does not break them.

Problem: Equipment Control (the equipment register, its five subcollections, the calibration plan documents and their
files) is in no backup (V185). This phase adds the last button of series 86 (V198, V199).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_86B_PROMPT_BACKUP_EQUIPMENT_CONTROL.md — this file
  - src/services/backupExportService.ts — the file you extend (all 471 lines)
  - src/components/DriveBackupModal.tsx — lines 25-150 and 255-455 only
  - src/services/__tests__/phase86aBackupExport.test.ts — lines 1-110 only (mock pattern, helpers)
  - src/components/__tests__/phase86aDriveBackupModal.test.tsx — lines 1-125 only (mock pattern)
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
121 lines (120 + this prompt). Two worktrees: the main folder and
.claude/worktrees/phase-75-email-code-login-5aad3b — leave the second alone. If anything differs, STOP and report.

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_86A_RESULT.md — final 321 files / 5850 tests, 0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_86A_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD is f78d7d6 AND that list is empty (the planner's find -newer was empty): do NOT run the suite now; the
baseline is 321 / 5850 / 0 failed, tsc 0; say so in the RESULT and show the empty list. Otherwise report the list,
run `npx vitest run --reporter=dot` and `npx tsc --noEmit` once and record those counts as the baseline.

## Task 1 — Gate (read only; nothing else starts until this passes)
1a. backupExportService.ts is 471 lines with md5 71ac48a19c396faf3947c6e9df5bbcc3 and DriveBackupModal.tsx is 551
    lines with md5 bcdfe0a0809eeba31fb06c2362bb0a84 (Get-FileHash -Algorithm MD5). If either differs, STOP.
1b. Confirm by reading: the five subcollection names in equipmentControlService.ts:328 and :342; `storagePath: path`
    at :531 (equipmentControl/{id}/documents) and :633 (calPlanDocuments); `storagePath?: string` at
    src/types/index.ts:1684; firestore.rules :968-990 and :1375-1378 allow read when signed in. If not, STOP.

## Task 2 — Service (src/services/backupExportService.ts; additive edits only)
2a. After SERVICE_REQUEST_BACKUP_COLLECTIONS add (this order = manifest order = JSON file stems):
      EQUIPMENT_CONTROL_SUBCOLLECTIONS = ['usageLogs', 'calibrationEvents', 'documents', 'conversionEquations',
                                          'constants'] as const
      EQUIPMENT_BACKUP_FILES = ['equipmentControl', 'equipmentControl.usageLogs', 'equipmentControl.calibrationEvents',
                                'equipmentControl.documents', 'equipmentControl.conversionEquations',
                                'equipmentControl.constants', 'calPlanDocuments'] as const
2b. Types: `BackupManifest.kind` gains `'equipmentControl'`. `StorageFileSummary` gains the OPTIONAL field
      noPath?: Array<{ collection: string; docId: string; name: string }>;  // documents with no file path (V200)
    buildCustomersBackup is NOT changed and does not set noPath.
2c. buildEquipmentControlBackup(onProgress?):
      - read every `equipmentControl` document (no filter: every status, pending and retired included) with
        readCollection + toDocuments;
      - for each equipment, in _docId order, read each of the five subcollections by its direct path
        collection(getFirestore(), 'equipmentControl', equipmentId, sub) — NO collectionGroup; each child document
        is `{ _equipmentId, _docId, ...serializeFirestore(data) }`; sort each list by _equipmentId then _docId;
        onProgress `Reading equipment k / n…`;
      - read every `calPlanDocuments` document (readCollection + toDocuments);
      - write the seven JSON files with writeJson, stems as EQUIPMENT_BACKUP_FILES; collections[stem] = count.
    Files (V200, V201): from each equipmentControl.documents document, then each calPlanDocuments document:
      - `storagePath` is a non-empty string → named file. Collection 'equipmentControl.documents' with docId
        `<equipmentId>/<documentId>`, or 'calPlanDocuments' with docId `<documentId>`. The path text is the stored
        string, unchanged. The same path named twice is downloaded once (first naming kept).
      - otherwise (absent, null, '', not a string) → NOT downloaded, no path derived from `url`; push
        `{ collection, docId, name }` to noPath (`name` = the document's `name` if a string, else '').
    Download one at a time with getBytes(ref(getStorage(), path)); write to `files/<path>` with
    `{ compression: 'STORE' }`; onProgress `Downloading file k / n…`. A file that cannot be downloaded is NOT written,
    is listed in `failed` (collection, docId, path, error message), and the ZIP continues — as buildCustomersBackup.
    manifest: kind 'equipmentControl', exportedAt, appVersion 'LIMS', collections, files { named, written, failed,
    noPath } (noPath always present for this kind, [] when none).
2d. downloadEquipmentControlBackup(onProgress?) → `LIMS_EquipmentControl_${fileTimestamp()}.zip` through `download`.
2e. Do NOT change buildBackup, the existing builders, namedCustomerFiles or the existing download functions. Update the
    header comment with one Phase 86B line.

## Task 3 — Window (src/components/DriveBackupModal.tsx; additive edits only)
3a. `BackupKind` and the `handleExport` parameter gain 'equipmentControl'; handleExport calls
    downloadEquipmentControlBackup(onProgress) (the tick box is not passed).
3b. One new row after the Service Requests row (inside the same list), same button classes:
      "Download Equipment Control" — "Lab equipment with usage logs, calibration events, documents, conversion
      equations, constants and the calibration plan, with their attached files."
3c. In the 86A Files block (:429-448), after the failed list: when `exportResult.manifest.files.noPath` has length > 0,
    a yellow block "Documents with no file path (not downloaded): {n}" listing `{collection} {docId}: {name}` (same
    look as the failed list). Nothing else in that block changes; the Files line already works for this kind.
3d. Nothing else in the window changes (Jobs button, tick box, history, the six existing rows).

## Task 4 — Tests (two NEW files only)
src/services/__tests__/phase86bEquipmentBackup.test.ts (fake Firestore + mocked Storage as in 86A):
  a. ZIP has manifest.json + the seven JSON files with the right counts; equipment with status 'active', 'pending'
     and 'retired' are all in equipmentControl.json.
  b. Children: two equipment each with documents in all five subcollections → every child carries the right
     _equipmentId and _docId; a child of equipment B is not listed under A; order is _equipmentId then _docId.
  c. Files: two equipment documents and one calPlanDocuments document with storagePath → 3 files at files/<path>,
     bytes equal to what getBytes returned, STORE (compressed size = size); manifest.files named 3 written 3,
     failed [], noPath [].
  d. A path named twice is downloaded once (getBytes call count) and counted once.
  e. getBytes rejects for one path → that file absent, listed in failed with collection 'equipmentControl.documents'
     and docId '<equipmentId>/<documentId>'; the other files and all JSON are written.
  f. Documents with storagePath absent, '' and 42 (one of them in calPlanDocuments) → no getBytes call for them, not
     counted in named, each in noPath with its collection, docId and name; their JSON is still in the ZIP.
  g. Reads: the collections read are exactly 'equipmentControl', 'equipmentControl/<id>/<sub>' for every equipment
     and each of the five subs, and 'calPlanDocuments' (record the paths as the 86A test does); no Firestore write
     (setDoc / addDoc / updateDoc / deleteDoc / runTransaction spies not called).
  h. kind 'equipmentControl'; downloadEquipmentControlBackup uses the `LIMS_EquipmentControl_` prefix.
src/components/__tests__/phase86bDriveBackupModal.test.tsx:
  i. The button and its description render, after "Download Service Requests".
  j. The button calls downloadEquipmentControlBackup once with onProgress only (tick box ticked).
  k. A result whose files.noPath has one entry shows "Documents with no file path (not downloaded): 1" and the entry;
     a result with noPath [] shows the Files line and no such block.
  l. While the export runs, all eight download buttons are disabled.

## Task 5 — Final checks
    npx vitest run --reporter=dot      (whole suite — always)
    npx tsc --noEmit                   (always)
    npm.cmd run build                  (required — two existing source files are edited)
Read only each run's summary: test files / tests / failed, and the exit code. If anything fails, list the failing
files, run each alone once, and report both results. Do not change them.
Expected: 323 files / 5850 + your new tests, 0 failed; tsc 0; build 0.

## Task 6 — Report
Write docs/PHASE_86B_RESULT.md containing: pre-work output with HEAD, worktrees, the vite process path and the
`git status --short` count; the baseline (carried with the empty list shown, or run); the gate results 1a-1b; for
each changed / new file: lines, LF / CRLF, md5 (and the lines this phase added to the modal); the list of exported
names added; the test names a-l and their pass state; final counts of every run in a table; whether build ran and its
exit; `git status --short` count before writing the RESULT and with it (expected 123 and 124); anything in this
prompt that turned out to be wrong.

## Constraints
  - Touch ONLY: src/services/backupExportService.ts, src/components/DriveBackupModal.tsx, the two new test files,
    and docs/PHASE_86B_RESULT.md. Anything else, stop and ask.
  - Do NOT modify existing tests. If one fails, stop and explain.
  - Do NOT add dependencies (jszip is already used).
  - No Firestore or Storage write, no rules change, no deploy, no commit, no localStorage / history for the new kind.
  - No collectionGroup query; no listAll / list of a Storage folder (V201); no path taken from a `url` (V200).
  - Do NOT include the old `equipment` collection or any other collection (V194).
  - If a stated fact in this prompt turns out to be wrong, STOP and report it. Assume this prompt contains an error
    and find it.
```

## Done when
1. Planner VERIFY of `docs/PHASE_86B_RESULT.md` passes (scope, tests, counts, no existing test changed).
2. Owner check on the dev server (signed in as an admin; step-by-step instructions are given in the chat at VERIFY):
   a. Settings → "Backup & Export": "Download Equipment Control" is the last button under "Other backups".
   b. Click it → a `LIMS_EquipmentControl_....zip` in Downloads; the green box shows the seven counts (the
      equipmentControl count equals the number of equipment the Equipment Control page lists, all statuses) and
      "Files: X of Y written". If a yellow list appears (failed files or documents with no file path), bring it back.
   c. Opening the ZIP shows the seven JSON files and a `files` folder; one equipment document (a PDF) opens.
   d. "Download Service Requests" still works as before.
3. No deploy (V143): the button goes live with the batched hosting deploy. No rules change.
