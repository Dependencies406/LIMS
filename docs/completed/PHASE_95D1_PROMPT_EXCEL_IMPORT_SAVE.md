# Phase 95D1 — Excel Recorder: save an import (service + Storage rule, no screen)

## Model and effort
**Claude Opus 5.5 · Effort: Maximum**
This phase writes the code that REPLACES a Draft's content with values typed on site (X21), changes a Job item
(X9/X16) and stores the original file as the lab's original observations (ISO/IEC 17025:2017 7.5). Its failure
mode is silent: a Draft written differently from how the record page writes it, a Job item changed without the
user's confirmation, or a write half done. The hard part is Task 1 (the Draft written by the import must be
exactly what `updateDraftRecord` writes) and Task 3 (everything in ONE transaction, the 95C check run again
inside it). STOP, do not work around, if: the Draft write cannot be made equal to `updateDraftRecord`'s for any
field; the Job item cannot be written without touching other Job fields; or a fact below is wrong.

## Context for a fresh session
Series status: `docs/PHASE_95C_STATUS.md` (owner rulings X1-X22, A1-A3, B1-B8, C1-C5, D1-D5).
Previous phase: `docs/completed/PHASE_95C_RESULT.md` — sections 5 (exports), 6 (problem codes), 7 (how
`draftUpdate` clears fields), 11 (open points for 95D).

Owner rulings for 95D (2026-12-08, choices):
- **D1** 95D is split: 95D1 (this phase: save service + Storage rule + tests, no screen) and 95D2 (Import screen
  on the record page, rules deploy, planner Chrome check).
- **D2** Every Job item difference must be confirmed; if the user does not confirm ALL of them, the import is
  cancelled (nothing written).
- **D3** Template without directions: a BLANK UUC resolution / UUC unit in the file is "not typed" — it is NOT a
  difference and the Job item value is kept (closes STATUS open point 10).
- **D4** The stored original file can never be overwritten or deleted, by anyone (Admin included).
- **D5** Every import is kept (a list on the record), not only the latest.

Planner decisions (stated to the owner, agreed):
- `performedBy` and `recordRemark` are stored trimmed of outer whitespace (inner line breaks kept).
- An upload that succeeds followed by a failed save leaves the file in Storage (D4: it cannot be removed); no
  record names it. A retry of the same bytes reuses it (same SHA-256 = same path).
- The 95C check is run again INSIDE the save transaction on the record and Job read there.

Verified facts (planner, read only, 2026-12-08, HEAD 53b74df):
- `readExcelRecorderWorkbook(data: ArrayBuffer | Uint8Array)` src/services/excelRecorder/excelRecorderReader.ts:323.
- `checkExcelRecorderImport(input)` src/services/excelRecorder/excelRecorderImportCheck.ts:364; input type
  `ExcelImportCheckInput` :118 (file, record, template, job, standardOptions, temperatureInstruments,
  recordStandardEquipment, alreadyImportedExportId?); result `ExcelImportCheckResult` :135 (refusals,
  differences, draftUpdate? only when no refusal, performedBy, recordRemark — both untrimmed);
  `JobItemDifference` :97 (field 'calibrationDate' | 'uucResolution' | 'uucUnit', label, sheet, cell, fileValue,
  jobItemValue — both trimmed); `DraftUpdate` :116 (all eight updateDraftRecord fields; `reportUnit` may be
  undefined). Differences are built at :513-523; a blank file value IS listed today (95C test "a blank too").
- `updateDraftRecord` src/services/calibrationRecordService.ts:1652-1702: refuses a missing / non-draft record;
  writes each of its eight fields only when `!== undefined`; `directions` through `directionsToDocument`.
- `directionsToDocument` calibrationRecordService.ts:318 — NOT exported. `documentToRecord` :1140 — NOT exported;
  it copies `excelExport` at :1238 (`...(docData.excelExport ? {...} : {})`). `RECORDS_COLLECTION = 'records'` :1124.
- `recordExcelExport` :1711-1734 — the transaction shape to follow (read, refuse non-draft, update).
- `createRevision` builds the revision field by field and writes it with `recordToDocument` (:1242), which has no
  `excelExport`: a revision does not copy export / import info (keep it so).
- `CalibrationRecord` src/types/index.ts:1425; `excelExport?: ExcelExportInfo` :1579; `ExcelExportInfo` :1588.
- Job item = `Equipment` src/types/index.ts:104, inside the Job document's `equipment` array; `id` (stable, ADR-002),
  `calibrationDate?` :117 (yyyy-mm-dd), `unit?` :118, `resolution?` :119.
- `jobService.getJobById` src/services/jobService.ts:169-189 maps the job as `{ id, ...data, createdAt,
  updatedAt, deletedAt }` with `firestoreToDate` (../utils/dateUtils, jobService.ts:2). `jobService.updateJob`
  :259 writes `updatedAt: serverTimestamp()`.
- The record page loads the Job with `jobService.getJobById` (RecordEntryPage.tsx:286) and builds
  `standardOptions` :251, `temperatureInstruments` :270 (95C: "as the page builds them, RecordEntryPage.tsx:360").
- `sha256HexOf(bytes)` src/services/templateVerification/verificationEvidence.ts:32 — 64 UPPERCASE hex.
- Upload pattern to copy: `storePhoto` src/services/templateVerificationService.ts:1078-1098
  (`uploadBytesResumable(storageRef(storage, path), bytes, { contentType, customMetadata: { sha256 } })`, then
  compare the stored size). `src/services/firebase.ts` exports `storage` (:56), `storageRef`,
  `uploadBytesResumable`, `getDownloadURL`, `deleteObject`, `doc`, `collection`, `runTransaction`,
  `serverTimestamp` (:68-100) — NOT `getMetadata`; other services import from 'firebase/storage' directly
  (e.g. equipmentFileService.ts:18).
- `jobLogs` documents: `{ jobId, action, details, userId, userName, userEmail, timestamp: serverTimestamp() }`
  (jobLoggingService.ts:28-43); firestore.rules:1339-1341 `allow read, create: if request.auth != null`.
- firestore.rules: records `allow update` draft -> draft with any field, no permission gate (:711-713); jobs
  `allow update` unless `assignedStaff` / `expectedFinishDate` change (:1180-1183). No firestore.rules change.
- storage.rules: 158 lines; NO `match /records/...` exists; the default deny is the last block (:153-156).
  SHA-256 of storage.rules with CRLF turned into LF: `8e6e2aeac066c68514f1e93e966b128cc10f563657d7b88576c7fe2918a7b418`.
  Storage rules may access at most TWO Firestore documents per evaluation (comment at the templateVerifications
  evidence block).
- Test fakes: `src/services/__tests__/fakeFirestore.ts` (runTransaction with retry :238, `doc(collRef)` auto-id
  :191-198; used by calibrationRecordService.test.ts:4-5 through `vi.mock('../firebase', ...)`);
  `src/services/__tests__/fakeStorage.ts` (uploadBytesResumable, deleteObject, listAll; NO getMetadata).
- storage.rules / firestore.rules tests are TEXT tests (no emulator on this machine):
  src/services/__tests__/firestoreRulesCertificateLayouts.phase50g2.test.ts is the pattern.

The problem: 95C can read a file and say whether it may be imported and what it would write, but nothing writes
it. 95D2's screen needs one service call that stores the original file and writes the Draft, the import record
and the confirmed Job item changes together, or nothing at all.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_95D1_PROMPT_EXCEL_IMPORT_SAVE.md — this file
  - docs/completed/PHASE_95C_RESULT.md sections 5, 6, 7, 11 — the reader / check API and how blanks are written
  - src/services/excelRecorder/excelRecorderImportCheck.ts :54-160 (types) and :364-420, :495-525 — what you call
  - src/services/calibrationRecordService.ts :300-320, :1124, :1140-1240, :1652-1734 — the Draft write to match
  - src/services/templateVerificationService.ts :1066-1098 — the upload pattern
  - src/services/jobService.ts :169-189 — the Job mapping to copy
  - src/services/__tests__/fakeFirestore.ts and fakeStorage.ts — headers and surfaces only
  - src/services/__tests__/firestoreRulesCertificateLayouts.phase50g2.test.ts :1-45 — the rules TEXT-test pattern
  - storage.rules — whole file (158 lines)
Do not survey anything else. This prompt is the map.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui at 53b74df. Expected git status: the six modified files and the untracked
95A-95C files listed in docs/completed/PHASE_95C_RESULT.md section 9, plus docs/PHASE_95C_STATUS.md and this
prompt. Anything else: STOP and report.

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_95C_RESULT.md — final 348 files / 6388 tests, 0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_95C_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD equals 53b74df AND that list is empty: do NOT run the suite now; the baseline is 95C's final counts —
say so in the RESULT and show the empty list. Otherwise: report the list, run
npx vitest run --reporter=dot and npx tsc --noEmit once, and record those counts as the baseline.

Also, before editing anything, compute the SHA-256 of storage.rules with CRLF turned into LF and compare it with
8e6e2aeac066c68514f1e93e966b128cc10f563657d7b88576c7fe2918a7b418. Different: STOP and report.

## Task 1 — GATE: the import writes the Draft exactly as updateDraftRecord does (nothing else starts until this passes)

1a. In src/services/calibrationRecordService.ts add the word `export` to `function directionsToDocument` (:318)
    and to `const documentToRecord` (:1140). No other change to either.
1b. Create src/services/excelRecorder/excelRecorderImportService.ts with, for now, one pure function:
      draftWriteOf(update: DraftUpdate): Record<string, unknown>
    returning the Firestore update data `updateDraftRecord` would build from the same eight fields (:1683-1696):
    each field only when `!== undefined`, `directions` through `directionsToDocument`. Same keys, same values.
1c. Create src/services/__tests__/phase95d1ExcelImportSave.test.ts with the gate tests, using fakeFirestore the
    way calibrationRecordService.test.ts:4-5 does. For a template WITHOUT directions and one WITH two directions
    (build the fixtures in this file; you may copy fixture code from
    src/services/__tests__/phase95cExcelRecorderRoundTrip.test.ts, never change that file), take a Draft, a
    `draftUpdate` from checkExcelRecorderImport (export with the 95B builder, type values, read, check), then:
      A = the stored record after calibrationRecordService.updateDraftRecord(id, draftUpdate)
      B = the stored record after a fake transaction.update(recordRef, draftWriteOf(draftUpdate)) on a copy
    Assert A deep-equals B, and documentToRecord(A) deep-equals documentToRecord(B). Include: a cleared direction
    box, a cleared record standard (''), a cleared temperature instrument (''), reportUnit undefined.
    Run this file alone and record the output. It must pass before Task 2 starts.

## Task 2 — Types and the record mapper

2a. src/types/index.ts, after ExcelExportInfo (:1588-1600): add

      export interface ExcelImportJobItemChange {
        field: 'calibrationDate' | 'uucResolution' | 'uucUnit';
        label: string;
        from: string;   // the Job item value before (trimmed text, '' when absent)
        to: string;     // the file value written to the Job item
      }
      export interface ExcelImportInfo {
        exportId: string;            // the imported file's exportId (X12)
        importedAt: string;          // ISO 8601 UTC
        importedBy: string;          // uid
        importedByName: string;
        fileName: string;            // as picked by the user
        storagePath: string;         // records/{recordId}/excelImports/{SHA256}
        sha256: string;              // 64 uppercase hex of the stored bytes
        bytes: number;
        templateVersion: number;     // the record's pinned version
        performedBy: string;         // trimmed, never ''
        recordRemark: string;        // trimmed, '' when none (template with directions: always '')
        jobItemChanges: ExcelImportJobItemChange[];   // [] when none
      }

    and on CalibrationRecord, after `excelExport?` (:1579), with a doc comment:
      excelImports?: ExcelImportInfo[];   // every import, oldest first (D5); written only while Draft; never copied to a revision
2b. documentToRecord: copy `excelImports` the way `excelExport` is copied (:1238): absent stays absent; each
    entry and its jobItemChanges copied (no shared arrays).

## Task 3 — The save service (src/services/excelRecorder/excelRecorderImportService.ts)

Export exactly these, with doc comments naming the rulings:

  EXCEL_IMPORT_MAX_BYTES = 10 * 1024 * 1024
  XLSX_CONTENT_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  excelImportPathOf(recordId, sha256) -> `records/${recordId}/excelImports/${sha256}`
  importableDifferences(differences: JobItemDifference[]): JobItemDifference[]
      // D3: drops uucResolution / uucUnit differences whose fileValue is ''. calibrationDate is never dropped
      // (a blank date is already refused, C4). Order kept.
  lastImportedExportId(record): string | undefined     // exportId of the last excelImports entry

  type ExcelImportListsInput = { template; standardOptions; temperatureInstruments; recordStandardEquipment }
      // template = the record's PINNED version snapshot; the lists as the record page builds them.

  prepareExcelImport(input: { recordId: string; bytes: Uint8Array } & ExcelImportListsInput):
      Promise<{ ok: false; stage: 'read'; problems: ExcelReadProblem[] }
            | { ok: true; file: ExcelRecorderFile; check: ExcelImportCheckResult /* differences already filtered by importableDifferences */ }>
      Reads the workbook, loads the record (calibrationRecordService.getRecordById) and the Job
      (jobService.getJobById; "Job not found" -> null), runs checkExcelRecorderImport with
      alreadyImportedExportId = lastImportedExportId(record), returns the result with filtered differences.
      Writes nothing. (95D2 shows its refusals and differences.)

  saveExcelImport(input: { recordId: string; fileName: string; bytes: Uint8Array;
                           confirmedDifferences: JobItemDifference[]; user: { uid: string; name: string } }
                          & ExcelImportListsInput):
      Promise<{ ok: true; info: ExcelImportInfo }
            | { ok: false; stage: 'input' | 'read' | 'check' | 'confirm' | 'storage' | 'save'; problems: { code: string; message: string; sheet?: string; cell?: string }[] }>

  saveExcelImport, in this order (English messages; never throws for a refusal, only for a programming error):
   1. input: uid and recordId non-empty; bytes length 1..EXCEL_IMPORT_MAX_BYTES; fileName non-empty after trim.
   2. read + check: prepareExcelImport. Read problems -> stage 'read'. Any refusal -> stage 'check' (all listed).
   3. confirm (D2): confirmedDifferences must equal check.differences exactly (same length; each entry equal on
      field, fileValue, jobItemValue; order ignored). Otherwise stage 'confirm', code DIFFERENCES_NOT_CONFIRMED,
      nothing written.
   4. storage (D4): sha256 = sha256HexOf(bytes); path = excelImportPathOf. getMetadata (from 'firebase/storage'):
      - found, customMetadata.sha256 === sha256 and size === bytes.length -> reuse it (an earlier failed save);
      - found but different -> stage 'storage', code STORED_FILE_MISMATCH;
      - not found (code 'storage/object-not-found') -> uploadBytesResumable(ref, bytes,
        { contentType: XLSX_CONTENT_TYPE, customMetadata: { sha256 } }); stored size !== bytes.length ->
        stage 'storage', code STORED_SIZE_MISMATCH, saying the file stays in Storage and cannot be removed (D4);
      - any other error -> stage 'storage' with its reason. Nothing else is written after a storage problem.
   5. save — ONE runTransaction:
      a. read records/{recordId} and jobs/{record.jobId} (all reads before writes);
      b. map them: the record with documentToRecord; the Job as jobService.getJobById does (:177-183, same
         firestoreToDate import), null when missing;
      c. run checkExcelRecorderImport again on these (same file, lists, alreadyImportedExportId from THIS read);
         any refusal -> abort, stage 'save', all listed; importableDifferences(result.differences) not equal to
         confirmedDifferences as in step 3 -> abort, stage 'save', code JOB_ITEM_CHANGED_SINCE_CHECK
         ("check the file again");
      d. write the record: draftWriteOf(result.draftUpdate) plus
         excelImports: [...(stored excelImports ?? []), info]  (info as in Task 2a; importedAt = new Date().toISOString();
         performedBy / recordRemark trimmed; jobItemChanges from the confirmed differences: from = jobItemValue,
         to = fileValue, label as given). Nothing else on the record.
      e. only when there is at least one change: write the Job document: `equipment` = the stored array with ONLY
         the item whose id === record.itemId changed (calibrationDate -> `calibrationDate`, uucResolution ->
         `resolution`, uucUnit -> `unit`, set to the file value), every other item and field as stored;
         `updatedAt: serverTimestamp()`; nothing else. And in the same transaction add a jobLogs document
         (doc(collection(db, 'jobLogs'))) shaped as jobLoggingService.logJobAction writes it, action
         'excelImport.jobItemUpdated', details { recordId, itemId, exportId, sha256, changes: jobItemChanges }
         (X9: recorded as coming from the import).
      A failed transaction -> stage 'save' with its reason; the message says the stored file stays in Storage,
      unreferenced (D4), and that importing the same file again reuses it.
   6. return { ok: true, info }.

  Do NOT call updateDraftRecord, jobService.updateJob or jobLoggingService from the service (they are separate
  writes; the whole save must be one transaction).

## Task 4 — Storage rule

In storage.rules, insert ONE block (with a comment naming Phase 95D1, X4, D4) directly BEFORE
"// Default: deny everything else" (:153); change nothing else:

    match /records/{recordId}/excelImports/{sha256} {
      allow read: if request.auth != null;
      allow create: if request.auth != null &&
        firestore.get(/databases/(default)/documents/records/$(recordId)).data.status == 'draft' &&
        request.resource.size >= 1 &&
        request.resource.size <= 10 * 1024 * 1024 &&
        request.resource.contentType == 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' &&
        sha256.matches('^[0-9A-F]{64}$') &&
        request.resource.metadata.sha256 is string &&
        request.resource.metadata.sha256 == sha256;
      allow update, delete: if false;
    }

(unverified — confirm against the Firebase docs you can read in node_modules or the existing blocks: that
firestore.get of a missing document makes the rule deny, not error-allow. If unsure, add
firestore.exists(...) before the get — the same document, still within the two-document limit — and say so.)
Not deployed in this phase (95D2's Done-when deploys it).

## Task 5 — Tests (src/services/__tests__/phase95d1ExcelImportSave.test.ts, after the gate; and
## src/services/__tests__/phase95d1StorageRulesExcelImports.test.ts)

Save tests (fakeFirestore + fakeStorage, plus a local mock of getMetadata in THIS file if fakeStorage lacks it —
never edit fakeFirestore.ts or fakeStorage.ts):
  - export -> type values -> saveExcelImport: ok; stored Draft equals the gate's A; excelImports has one entry
    with the right exportId, sha256 (of the bytes), bytes, storagePath, performedBy trimmed, remark trimmed;
    the stored object's bytes equal the input bytes and carry customMetadata.sha256.
  - a second save of the same file: stage 'check', ALREADY_IMPORTED; nothing written; excelImports length 1.
  - calibration date differs: not confirmed -> stage 'confirm', nothing written (no object, Draft and Job
    unchanged); confirmed -> Job item calibrationDate updated, other items and Job fields byte-for-byte as before,
    one jobLogs document with action 'excelImport.jobItemUpdated', entry jobItemChanges = [{ from, to }].
  - D3: blank UUC resolution / unit in the file while the Job item has values: no difference listed by
    prepareExcelImport; saved with confirmedDifferences []; Job item resolution / unit unchanged; no jobLogs.
  - the Draft changed between prepare and save (change one value in the fake store before calling save):
    stage 'check' DRAFT_CHANGED or stage 'save' — nothing written to the record or the Job.
  - the Job item changed inside the window between the first check and the transaction (hook the fake so the
    Job changes after step 4): stage 'save', JOB_ITEM_CHANGED or JOB_ITEM_CHANGED_SINCE_CHECK; record and Job
    unchanged; the object stays in storage; a second save after restoring the Job reuses it (no new upload).
  - an object already at the path with a different sha256 metadata: stage 'storage' STORED_FILE_MISMATCH.
  - record not a Draft: stage 'check' RECORD_NOT_DRAFT; nothing uploaded.
  - input: 0 bytes, over 10 MiB, blank fileName, blank uid: stage 'input'.
  - importableDifferences and lastImportedExportId unit cases; documentToRecord copies excelImports (absent stays absent).
Rules TEXT test (pattern: firestoreRulesCertificateLayouts.phase50g2.test.ts):
  - the new block exists once, has exactly the allow lines above (read; create with each condition; update,
    delete false);
  - storage.rules with the new block and its comment removed (LF) has SHA-256
    8e6e2aeac066c68514f1e93e966b128cc10f563657d7b88576c7fe2918a7b418 (nothing else changed);
  - the new block comes before the default deny block.

## Task 6 — Final checks
    npx vitest run --reporter=dot   (whole suite — always)
    npx tsc --noEmit                (always)
    npm run build                   (required — existing source files are edited: types, calibrationRecordService)
Read only each run's summary: test files / tests / failed, and the exit code. If anything fails, list the
failing files, run each alone once, and report both results. Do not change them.

## Task 7 — Report
Write docs/PHASE_95D1_RESULT.md containing:
  1. pre-work output with HEAD and every full path; the storage.rules SHA-256 check;
  2. the baseline (run, or carried from 95C with the empty change list shown);
  3. the gate (Task 1c) run alone: command, start time, counts, exit code — and that it ran before Task 2;
  4. every export of excelRecorderImportService.ts with its line, and the stage / code table of saveExcelImport;
  5. the exact diff (git diff) of src/types/index.ts, src/services/calibrationRecordService.ts and storage.rules;
  6. the list of tests with one line each, and any test that failed first and how it was fixed;
  7. final counts (files / tests / failed, exit code), tsc exit, build exit;
  8. git status at the end;
  9. prompt facts found wrong or imprecise;
  10. open points for 95D2 (what the screen must show, how it calls prepare / save, the download of a stored
      file, anything the save cannot do).

## Constraints
  - Touch ONLY: src/types/index.ts, src/services/calibrationRecordService.ts (Task 1a, 2b only), storage.rules,
    the new src/services/excelRecorder/excelRecorderImportService.ts, the two new test files,
    docs/PHASE_95D1_RESULT.md. Anything else, stop and ask.
  - Do NOT modify existing tests or the test fakes (fakeFirestore.ts, fakeStorage.ts). If you think you must,
    stop and explain.
  - Do NOT change excelRecorderReader.ts, excelRecorderImportCheck.ts, excelRecorderWorkbook.ts,
    draftFingerprint.ts (95B/95C) or updateDraftRecord's behaviour.
  - Do NOT touch firestore.rules, any page or component. No screen in this phase.
  - Do NOT add dependencies. Do NOT deploy anything. Do NOT commit.
  - Never delete a Storage object in the service (D4), not even after a failed save.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it. Assume this prompt contains an
    error and find it.
```

## Done when
1. docs/PHASE_95D1_RESULT.md shows: pre-work on feature/trace-ui at 53b74df with the dev server from
   C:\Users\seela\Desktop\LIMS-New; the gate run alone and passed before any Task 2 file existed; the whole suite
   348 + 2 files, 0 failed, exit 0; tsc exit 0; build exit 0.
2. Planner VERIFY on disk: only the named files changed; no existing test or fake changed; the storage.rules diff
   is the one block; the service makes one transaction and no delete call.
3. No screen change in this phase, so no planner Chrome check; the Storage rule is deployed and checked in 95D2.
