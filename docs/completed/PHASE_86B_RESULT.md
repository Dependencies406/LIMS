# Phase 86B — RESULT: Backup button "Download Equipment Control"

Date: 2026-11-27 · Model: Claude Opus 5.5 · Prompt: `docs/PHASE_86B_PROMPT_BACKUP_EQUIPMENT_CONTROL.md`
Rulings: V194-V201. Nothing committed, nothing deployed, no Firestore / Storage write, no rules change.

## Pre-work (CLAUDE.md RULE 3/4/8)

| Check | Result |
|---|---|
| `git branch` | `* feature/trace-ui` |
| `git rev-parse --short HEAD` | `f78d7d6` |
| `git worktree list` | `C:/Users/seela/Desktop/LIMS-New  f78d7d6 [feature/trace-ui]`<br>`C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]` (left alone) |
| `git status --short` lines | 121 (120 + this prompt) — as expected |
| node processes | PID 38528 `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`<br>PID 788 `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` |

The vite dev server runs from `C:\Users\seela\Desktop\LIMS-New`. Nothing runs from LIMS-New-Backup.

## Baseline

`$since` = LastWriteTime of `docs/completed/PHASE_86A_RESULT.md` = 2026-11-27 11:47:45.
`git ls-files -m -o --exclude-standard -- . ":(exclude)docs"` filtered to files newer than `$since`: **empty (0 files)**.
HEAD is f78d7d6 and the list is empty, so the suite was not run at the start; baseline carried from 86A:
**321 files / 5850 tests, 0 failed; tsc exit 0.**

## Gate

| Gate | Result |
|---|---|
| 1a `backupExportService.ts` | 471 lines, LF (0 CR), MD5 `71AC48A19C396FAF3947C6E9DF5BBCC3` — **pass** |
| 1a `DriveBackupModal.tsx` | 551 lines, LF (0 CR), MD5 `BCDFE0A0809EEBA31FB06C2362BB0A84` — **pass** |
| 1b subcollections | `equipmentControlService.ts`:328 `'documents'`; :342 `['usageLogs', 'calibrationEvents', 'conversionEquations', 'constants']` — **pass** |
| 1b `storagePath: path` | :531 (docData added to `equipmentControl/{id}/documents` at :537, upload path :513); :633 (added to `calPlanDocuments` at :638, upload path :618) — **pass** |
| 1b type | `src/types/index.ts`:1684 `storagePath?: string;` (in `EquipmentDocument`) — **pass** |
| 1b rules | `firestore.rules`:968-990 `equipmentControl/{equipmentId}` + the five subcollections, all `allow read, write: if request.auth != null`; :1375-1378 `calPlanDocuments/{docId}` read if signed in; only recursive match is deny-all `{document=**}` :1436 — **pass** |

Also read: `storage.rules`:62-64 `equipmentControl/{equipmentId}/{allPaths=**}` read/write if signed in (the plan
files at `equipmentControl/_common/cal_plan/...` fall under it with equipmentId `_common`). `EquipmentStatus` at
`src/types/index.ts`:1578-1586 includes `pending` and `retired`.

## Changed / new files

| File | State | Lines | EOL | MD5 |
|---|---|---|---|---|
| `src/services/backupExportService.ts` | edited (471 → 631, +160) | 631 | LF | `5af024e2b4c227d36ae3be30a1db086b` |
| `src/components/DriveBackupModal.tsx` | edited (551 → 593, +42) | 593 | LF | `28b4432c13af307d588d3a841fab4ae1` |
| `src/services/__tests__/phase86bEquipmentBackup.test.ts` | new | 357 | LF | `4a9e34f97bd0deaeaa7a4d39aaa69e2c` |
| `src/components/__tests__/phase86bDriveBackupModal.test.tsx` | new | 182 | LF | `bc49f1c15d5e76aa2b183c68673041eb` |
| `docs/PHASE_86B_RESULT.md` | new | — | — | (this file) |

Lines this phase added / changed in the modal (current numbering):
- :23 import `downloadEquipmentControlBackup`
- :37 comment, :45-46 `BackupKind` gains `'equipmentControl'`
- :118 comment, :120-128 `handleExport` parameter gains `'equipmentControl'` (union split over lines)
- :140-142 `kind === 'equipmentControl' ? await downloadEquipmentControlBackup(onProgress) : ...` (tick box not passed)
- :315-330 the new row after Service Requests, inside the same "Other backups" list, same button classes
- :476-488 the yellow "Documents with no file path (not downloaded): {n}" block after the failed list in the 86A Files block

Nothing else in the window changed (Jobs button, tick box, history, the six existing rows, the Files line).

Service additions (`backupExportService.ts`): header comment line (Phase 86B); `noPath?` on `StorageFileSummary`;
`'equipmentControl'` in `BackupManifest.kind`; the `files?` doc comment now names both backups;
`readEquipmentChildren` (direct path `collection(getFirestore(), 'equipmentControl', id, sub)`, no collectionGroup);
`byEquipmentThenDoc`; `buildEquipmentControlBackup`; `downloadEquipmentControlBackup`. `buildBackup`, the existing
builders, `namedCustomerFiles` and the existing download functions are unchanged; `buildCustomersBackup` does not set
`noPath`.

## Exported names added

- `EQUIPMENT_CONTROL_SUBCOLLECTIONS` = `['usageLogs', 'calibrationEvents', 'documents', 'conversionEquations', 'constants']`
- `EQUIPMENT_BACKUP_FILES` = `['equipmentControl', 'equipmentControl.usageLogs', 'equipmentControl.calibrationEvents', 'equipmentControl.documents', 'equipmentControl.conversionEquations', 'equipmentControl.constants', 'calPlanDocuments']`
- `buildEquipmentControlBackup(onProgress?)`
- `downloadEquipmentControlBackup(onProgress?)` → `LIMS_EquipmentControl_${fileTimestamp()}.zip`

(`StorageFileSummary.noPath?` and the `'equipmentControl'` kind are additions to exported types.)

## Tests

`src/services/__tests__/phase86bEquipmentBackup.test.ts` (8 tests):

| Test | State |
|---|---|
| a. manifest.json + the seven JSON files with the right counts; active / pending / retired all in equipmentControl.json | pass |
| b. two equipment × five subcollections: right _equipmentId/_docId, B's children not under A, ordered by _equipmentId then _docId | pass |
| c. 2 equipment documents + 1 plan document → 3 files at files/<path>, same bytes, STORE; files {3, 3, [], []} | pass |
| d. a path named three times → one getBytes, counted once | pass |
| e. getBytes rejects for one path → file absent, failed lists `equipmentControl.documents` / `EQ-A/d2`; other files + all JSON written | pass |
| f. storagePath absent, '' and 42 (42 in calPlanDocuments) → no getBytes, not named, in noPath with collection/docId/name; JSON still in ZIP; no `ref` with an http(s) URL | pass |
| g. collections read = `equipmentControl`, `equipmentControl/<id>/<sub>` ×5 per equipment, `calPlanDocuments` (not `equipment`); no setDoc/addDoc/updateDoc/deleteDoc/runTransaction | pass |
| h. kind 'equipmentControl'; download file name matches `^LIMS_EquipmentControl_.+\.zip$`; triggerDownload once with application/zip | pass |

`src/components/__tests__/phase86bDriveBackupModal.test.tsx` (5 tests):

| Test | State |
|---|---|
| i. button and description render, directly after "Download Service Requests", same row | pass |
| j. calls downloadEquipmentControlBackup once with onProgress only (tick box ticked); no other download; counts shown | pass |
| k. noPath with one entry → "Documents with no file path (not downloaded): 1" in yellow + `equipmentControl.documents CAL-AAA-001/d9: old certificate.pdf` | pass |
| k. noPath [] → "Files: 7 of 7 written", no such block | pass |
| l. while the export runs all eight download buttons are disabled, enabled again after | pass |

No existing test was modified.

## Final checks

| Run | Test files | Tests | Failed | Exit |
|---|---|---|---|---|
| Baseline (carried from 86A) | 321 | 5850 | 0 | — |
| `npx vitest run src/services/__tests__/phase86bEquipmentBackup.test.ts` | 1 | 8 | 0 | 0 |
| `npx vitest run src/components/__tests__/phase86bDriveBackupModal.test.tsx` | 1 | 5 | 0 | 0 |
| `npx vitest run --reporter=dot` (whole suite) | **323 passed** | **5863 passed** (5850 + 13) | **0** | **0** |
| `npx tsc --noEmit` | — | — | — | **0** |
| `npm.cmd run build` | ran | — | — | **0** (only the existing >500 kB chunk warning) |

## git status --short

- Before writing this RESULT: **123** lines (121 + the two new test files) — as expected.
- With this RESULT: **124** (counted after writing it) — as expected.

## Anything in the prompt that turned out to be wrong

I looked for an error as instructed and found none: every line number, md5, name, rule and test fact checked
(gate 1a-1b, the 86A test "i"/"l" behaviour, the fake Firestore direct-children rule, the 86A mock pattern) matched.
Notes, not errors:
- The plan files' Storage path `equipmentControl/_common/cal_plan/...` is readable only because `_common` is taken as
  `{equipmentId}` by `storage.rules`:62; the prompt cites that rule for equipment documents only.
- Besides `Reading equipment k / n…` and `Downloading file k / n…`, the builder also reports
  `Reading equipmentControl…` and `Reading calPlanDocuments…` (as buildBackup does for each collection).
- A document whose path was already named by an earlier document is neither in `noPath` nor in `failed` (it is
  counted once, under its first naming, as the prompt rules); its JSON document is still in the ZIP.

## Owner check (pending)

On the dev server (signed in as admin), Settings → "Backup & Export": "Download Equipment Control" is the last button
under "Other backups"; clicking it downloads `LIMS_EquipmentControl_....zip` with seven counts and "Files: X of Y
written"; bring back any yellow list (failed files or documents with no file path).
