# Phase 95D1 — RESULT: Excel Recorder, save an import (service + Storage rule, no screen)

Date: 2026-12-08 · Branch `feature/trace-ui` · HEAD `53b74df` · nothing committed, nothing deployed.

No STOP was hit. Every prompt fact needed for the work was checked on disk before use; the few that are imprecise
are in section 9. The Draft write is provably equal to `updateDraftRecord`'s (section 3), the Job write touches only
the one item's changed fields and `updatedAt`, and the save is one transaction with the 95C check run again inside it.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

| Check | Result |
|---|---|
| `git branch` | `* feature/trace-ui` (others: claude/phase-75-email-code-login-5aad3b, feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git rev-parse --short HEAD` | `53b74df` |
| `git worktree list` | `C:/Users/seela/Desktop/LIMS-New 53b74df [feature/trace-ui]`; `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b 0a77e73 (detached HEAD)` — the known leftover (also listed in 95C), not touched |
| `git status` (start) | modified: src/pages/RecordEntryPage.tsx, src/pages/RecorderTemplateBuilderPage.tsx, src/services/calibrationRecordService.ts, src/services/recorderTemplateService.ts, src/services/templateVerification/templateImpact.ts, src/types/index.ts; untracked: docs/PHASE_95C_STATUS.md, docs/PHASE_95D1_PROMPT_EXCEL_IMPORT_SAVE.md, docs/completed/PHASE_95A_PROMPT_FORM_CODE.md, docs/completed/PHASE_95A_RESULT.md, docs/completed/PHASE_95B_PROMPT_EXCEL_EXPORT.md, docs/completed/PHASE_95B_RESULT.md, docs/completed/PHASE_95C_PROMPT_EXCEL_IMPORT_CHECK.md, docs/completed/PHASE_95C_RESULT.md, src/services/__tests__/phase95aTemplateFormCode.test.ts, phase95bDraftFingerprint.test.ts, phase95bExcelRecorderWorkbook.test.ts, phase95cExcelRecorderImportCheck.test.ts, phase95cExcelRecorderRoundTrip.test.ts, src/services/excelRecorder/ — exactly as expected |
| node processes | PID 45940 `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`; PID 23656 `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` |
| `netstat -ano` :5173 | `TCP [::1]:5173 [::]:0 LISTENING 23656` |
| Dev server folder | **C:\Users\seela\Desktop\LIMS-New** (vite from the project's own node_modules, PID 23656). Nothing runs from `LIMS-New-Backup`. |
| storage.rules SHA-256 (CRLF -> LF), before any edit | `8e6e2aeac066c68514f1e93e966b128cc10f563657d7b88576c7fe2918a7b418` — **equal** to the prompt's; 158 lines; the file is LF on disk (0 CR bytes) |

## 2. Baseline

HEAD equals 53b74df and the change list is **empty**, so the suite was NOT run at the start; the baseline is 95C's
final counts: **348 files / 6388 tests, 0 failed, tsc exit 0**.

```
$since = 12/08/2026 16:28:05   (docs\completed\PHASE_95C_RESULT.md LastWriteTime)
git ls-files -m -o --exclude-standard -- . ":(exclude)docs" | (newer than $since)
---end list---        <- nothing listed
```

## 3. The gate (Task 1c) — run alone, before Task 2

Task 1a/1b were done first (the two `export` words; the service file with `draftWriteOf` only). Then:

```
Select-String src\types\index.ts -Pattern ExcelImportInfo | count  ->  0     (no Task 2 change yet)
npx vitest run src/services/__tests__/phase95d1ExcelImportSave.test.ts
  Start at 21:36:10 — Test Files 1 passed (1) — Tests 2 passed (2) — Duration 7.07s — exit 0
```

It passed on its first run. Each gate test stores a Draft in the fake Firestore in its stored form (Timestamps
included), records an export with `recordExcelExport`, builds the file with the 95B builder from the record as
`getRecordById` maps it, types values, reads, checks, and then:

- **A** = the stored document after `calibrationRecordService.updateDraftRecord(id, draftUpdate)`;
- **B** = the stored document after a fake `transaction.update(recordRef, draftWriteOf(draftUpdate))` on a copy
  (`records/REC-1-copy`) of the same stored Draft;
- `expect(A).toStrictEqual(B)` and `expect(documentToRecord(A)).toStrictEqual(documentToRecord(B))` (strict: an
  `undefined` key would not pass for a missing one).

Covered: template WITHOUT directions (temperature instrument cleared -> `''`, record standard cleared -> `{ SW: '' }`,
`reportUnit` undefined and not written, `directions` undefined and not written, a text record input typed, a remark)
and template WITH two directions (TEN's UUC resolution box and remark cleared -> keys left out, a direction input
typed, the unticked COM kept whole, `reportUnit` undefined). Both also assert that `draftWriteOf`'s output holds no
`undefined` at any depth (real Firestore refuses it; the fake's `transaction.update` does not check — section 9).

## 4. Exports of src/services/excelRecorder/excelRecorderImportService.ts (429 lines)

| Line | Export | What |
|---|---|---|
| 40 | `EXCEL_IMPORT_MAX_BYTES` | `10 * 1024 * 1024` |
| 43 | `XLSX_CONTENT_TYPE` | `'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'` |
| 50 | `excelImportPathOf(recordId, sha256)` | `records/${recordId}/excelImports/${sha256}` |
| 60 | `importableDifferences(differences)` | D3: drops uucResolution / uucUnit differences whose fileValue is `''`; order kept |
| 67 | `lastImportedExportId(record)` | exportId of the last `excelImports` entry, else undefined |
| 79 | `draftWriteOf(update)` | the Task 1 gate function (updateDraftRecord's update data) |
| 98 | `type ExcelImportListsInput` | `{ template; standardOptions; temperatureInstruments; recordStandardEquipment }` |
| 165 | `prepareExcelImport(input)` | read + load record / Job + 95C check (alreadyImportedExportId = last import); writes nothing; differences filtered (D3) |
| 261 | `saveExcelImport(input)` | the save, below |

The service imports `getMetadata` from `'firebase/storage'` and everything else Firebase from `'../firebase'`. It
has **one** `runTransaction` call (:336) and **no** `deleteObject` (not imported). It does not call
updateDraftRecord, jobService.updateJob or jobLoggingService.

`saveExcelImport` — stages and codes (every problem `{ code, message, sheet?, cell? }`, English):

| Step | Stage | Code | When | Written before it |
|---|---|---|---|---|
| 1 | input | USER_MISSING | `user.uid` blank | nothing |
| 1 | input | RECORD_ID_MISSING | `recordId` blank | nothing |
| 1 | input | FILE_EMPTY / FILE_TOO_LARGE | 0 bytes / more than 10 MiB | nothing |
| 1 | input | FILE_NAME_BLANK | `fileName` blank after trim | nothing |
| 2 | read | the reader's codes (NOT_XLSX, …, 95C section 6) | the file cannot be read | nothing |
| 2 | check | RECORD_NOT_FOUND | `getRecordById` gives null (section 9, item 2) | nothing |
| 2 | check | LOAD_FAILED | loading the record / Job threw (section 9, item 2) | nothing |
| 2 | check | the 95C refusal codes (RECORD_NOT_DRAFT, ALREADY_IMPORTED, DRAFT_CHANGED, JOB_ITEM_CHANGED, …), all listed | any refusal | nothing |
| 3 | confirm | DIFFERENCES_NOT_CONFIRMED | D2: `confirmedDifferences` is not exactly the differences (same length, equal on field / fileValue / jobItemValue, order ignored) | nothing |
| 4 | storage | STORED_FILE_MISMATCH | an object is at the path whose `customMetadata.sha256` or size differs | nothing |
| 4 | storage | STORAGE_FAILED | getMetadata failed with another code than `storage/object-not-found`, or the upload failed | nothing (an upload that failed stores nothing) |
| 4 | storage | STORED_SIZE_MISMATCH | the upload's stored size differs from the bytes; message says the file stays in Storage and cannot be removed (D4) | the object |
| 5 | save | RECORD_NOT_FOUND | the record vanished before the transaction | the object |
| 5 | save | the 95C refusal codes, all listed | the check run again inside the transaction refuses (e.g. JOB_ITEM_CHANGED, DRAFT_CHANGED, RECORD_NOT_DRAFT) | the object |
| 5 | save | JOB_ITEM_CHANGED_SINCE_CHECK | `importableDifferences(again.differences)` is not the confirmed list ("check the file again") | the object |
| 5 | save | SAVE_FAILED | the transaction threw; message gives the reason, says the stored file stays in Storage at its path referenced by no record (D4) and that importing the same file again reuses it | the object |
| 6 | — | `{ ok: true, info }` | — | object, record (Draft + excelImports entry), and when there are changes the Job item + one jobLogs document |

Step 4 reuses an object already at the path when its `customMetadata.sha256` equals the file's SHA-256 and its size
equals the byte count (an earlier save that failed after the upload); it then does not upload. Step 5 reads
`records/{recordId}` and `jobs/{record.jobId}` first, maps them (`documentToRecord`; the Job exactly as
`getJobById` maps it, with the same `firestoreToDate`), runs `checkExcelRecorderImport` again with
`alreadyImportedExportId` from that read, then writes:

- the record: `{ ...draftWriteOf(again.draftUpdate), excelImports: [...stored excelImports, info] }` — nothing else;
- only when there is a confirmed change: the Job document `{ equipment, updatedAt: serverTimestamp() }`, where
  `equipment` is the stored array with only the item whose `id === record.itemId` changed (calibrationDate ->
  `calibrationDate`, uucResolution -> `resolution`, uucUnit -> `unit`, set to the file value), and one
  `jobLogs` document `{ jobId, action: 'excelImport.jobItemUpdated', details: { recordId, itemId, exportId, sha256,
  changes }, userId, userName, userEmail: '', timestamp: serverTimestamp() }`.

`info.performedBy` / `info.recordRemark` are `.trim()`med (inner line breaks kept, tested), `importedAt` is
`new Date().toISOString()`, `templateVersion` is the record's, `jobItemChanges` are the confirmed differences as
`{ field, label, from: jobItemValue, to: fileValue }`. The service hashes, reads, stores and checks a private copy of
the bytes, so the caller changing its array mid-save cannot make them differ.

## 5. The exact diff of the three edited files

`src/types/index.ts` and `src/services/calibrationRecordService.ts` already held uncommitted 95A/95B changes, so
`git diff` of them shows those too. Below is the diff of **this phase's change only** (the file before 95D1, rebuilt
by taking these lines out, against the file now; `git diff --no-index`). `storage.rules` had no earlier change, so its
diff is plain `git diff`.

```diff
--- src/services/calibrationRecordService.ts (before 95D1)
+++ src/services/calibrationRecordService.ts
@@ -315,7 +315,7 @@ function directionToDocument(direction: RecordDirectionData): any {
   return docData;
 }
 
-function directionsToDocument(directions: Record<string, RecordDirectionData>): any {
+export function directionsToDocument(directions: Record<string, RecordDirectionData>): any {
   return Object.fromEntries(Object.entries(directions).map(([id, direction]) => [id, directionToDocument(direction)]));
 }
 
@@ -1137,7 +1137,7 @@ export class RecordNotCommittableError extends Error {
 
 // ── Firestore <-> domain conversion ─────────────────────────────────────────
 
-const documentToRecord = (docData: any, docId: string): CalibrationRecord => {
+export const documentToRecord = (docData: any, docId: string): CalibrationRecord => {
   return {
     id: docId,
     recordNumber: docData.recordNumber ?? undefined,
@@ -1236,6 +1236,16 @@ const documentToRecord = (docData: any, docId: string): CalibrationRecord => {
     statusBeforeVoid: docData.statusBeforeVoid ?? undefined,
     // Phase 95B: absent stays absent (a record never exported to Excel).
     ...(docData.excelExport ? { excelExport: { ...docData.excelExport } as ExcelExportInfo } : {}),
+    // Phase 95D1: absent stays absent (a Draft never imported). Each entry and
+    // its jobItemChanges are copied, so no array is shared with the document.
+    ...(docData.excelImports
+      ? {
+          excelImports: (docData.excelImports as any[]).map((entry) => ({
+            ...entry,
+            jobItemChanges: ((entry.jobItemChanges ?? []) as any[]).map((change) => ({ ...change })),
+          })),
+        }
+      : {}),
   };
 };
```

```diff
--- src/types/index.ts (before 95D1)
+++ src/types/index.ts
@@ -1577,6 +1577,13 @@ export interface CalibrationRecord {
    * replaces it); never copied to a revision.
    */
   excelExport?: ExcelExportInfo;
+  /**
+   * Phase 95D1 (X12, D5): every Excel Recorder import into this Draft, oldest
+   * first. Written only while Draft, by `saveExcelImport` (one entry per
+   * import, in the same transaction as the Draft content); never copied to a
+   * revision.
+   */
+  excelImports?: ExcelImportInfo[];   // every import, oldest first (D5); written only while Draft; never copied to a revision
 }
 
 /**
@@ -1599,6 +1606,34 @@ export interface ExcelExportInfo {
   formatVersion: 1;
 }
 
+/** Phase 95D1 (X9/X16, D2): one Job item value an import changed, confirmed by the user. */
+export interface ExcelImportJobItemChange {
+  field: 'calibrationDate' | 'uucResolution' | 'uucUnit';
+  label: string;
+  from: string;   // the Job item value before (trimmed text, '' when absent)
+  to: string;     // the file value written to the Job item
+}
+
+/**
+ * Phase 95D1 (X12, X10/X14, D4, D5): one Excel Recorder import into a Draft.
+ * The original file is kept in Storage at `storagePath` as the lab's original
+ * observations (ISO/IEC 17025:2017 7.5); it is never overwritten or deleted.
+ */
+export interface ExcelImportInfo {
+  exportId: string;            // the imported file's exportId (X12)
+  importedAt: string;          // ISO 8601 UTC
+  importedBy: string;          // uid
+  importedByName: string;
+  fileName: string;            // as picked by the user
+  storagePath: string;         // records/{recordId}/excelImports/{SHA256}
+  sha256: string;              // 64 uppercase hex of the stored bytes
+  bytes: number;
+  templateVersion: number;     // the record's pinned version
+  performedBy: string;         // trimmed, never ''
+  recordRemark: string;        // trimmed, '' when none (template with directions: always '')
+  jobItemChanges: ExcelImportJobItemChange[];   // [] when none
+}
+
 // ─── Company Information Types ────────────────────────────────────────────────
```

(types/index.ts is CRLF on disk, before and after: 1958 CR = 1958 LF; the inserted lines are CRLF too.)

```diff
diff --git a/storage.rules b/storage.rules
index 8c09350..ac45a66 100644
--- a/storage.rules
+++ b/storage.rules
@@ -150,6 +150,25 @@ service firebase.storage {
       allow list: if request.auth != null;
     }
 
+    // Excel Recorder import originals (Phase 95D1; owner rulings X4, D4) - the original .xlsx of each import,
+    // the lab's original observations, stored as given with its SHA-256 as custom metadata at
+    // records/{recordId}/excelImports/{sha256}. Created only while the record is a Draft; never overwritten
+    // or deleted, by anyone (Admin included, D4). firestore.exists before firestore.get: the same document
+    // (within the two-document limit), so a missing record denies.
+    match /records/{recordId}/excelImports/{sha256} {
+      allow read: if request.auth != null;
+      allow create: if request.auth != null &&
+        firestore.exists(/databases/(default)/documents/records/$(recordId)) &&
+        firestore.get(/databases/(default)/documents/records/$(recordId)).data.status == 'draft' &&
+        request.resource.size >= 1 &&
+        request.resource.size <= 10 * 1024 * 1024 &&
+        request.resource.contentType == 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' &&
+        sha256.matches('^[0-9A-F]{64}$') &&
+        request.resource.metadata.sha256 is string &&
+        request.resource.metadata.sha256 == sha256;
+      allow update, delete: if false;
+    }
+
     // Default: deny everything else
     match /{allPaths=**} {
       allow read, write: if false;
```

## 6. Tests

`src/services/__tests__/phase95d1ExcelImportSave.test.ts` — **21** (fake Firestore + `sharedFakeStorage()`
behind `'../firebase'`; a local `getMetadata` mock of `'firebase/storage'` over the same fake objects, throwing
`code: 'storage/object-not-found'` for a missing one; `runTransaction`, `uploadBytesResumable` and `deleteObject`
wrapped in `vi.fn` only to count calls). Neither fake was edited.

GATE (2):
- template WITHOUT directions: cleared record standard and temperature instrument, reportUnit undefined
- template WITH two directions: a cleared direction box, cleared temperature instrument, reportUnit undefined

saveExcelImport (15):
- saves: the stored Draft (without `excelImports`) strictly equals what updateDraftRecord writes from the same draftUpdate (the gate's A); one `excelImports` entry with exportId, SHA-256 (computed independently with node:crypto), bytes, storagePath, performedBy / remark trimmed (inner line break kept); the stored object's bytes equal the input, `customMetadata.sha256` and contentType set; Job untouched, no log, one transaction, no delete
- a second save of the same file: stage check, ALREADY_IMPORTED; nothing written; excelImports stays at one
- D5: a later export imported too adds a second entry, oldest first
- D2: a calibration date difference not confirmed -> stage confirm, no object, Draft and Job unchanged; confirmed -> only `equipment[1].calibrationDate` changes, the other item and every other Job field strictly equal to before (`updatedAt` is the new server time, by design), one jobLogs document `excelImport.jobItemUpdated` with the details, entry `jobItemChanges = [{ field, label, from, to }]`, one transaction
- D2: confirming only some of the differences cancels the import; all of them, in any order, saves
- D3: blank UUC resolution / unit in the file: the 95C check lists both, prepareExcelImport lists none; saved with `[]`; Job item resolution / unit unchanged (Job document version unchanged); no log
- the Draft changed between prepare and save: stage check, DRAFT_CHANGED; nothing written, nothing uploaded, no transaction
- the Job item changed after the upload, before the transaction (hooked with `afterNextUpload`): stage save, JOB_ITEM_CHANGED; record and Job untouched; the object stays; after the Job is restored a second save succeeds with no new upload (getMetadata found and reused it)
- a failed transaction (`runTransaction` rejects once): stage save, SAVE_FAILED; the message holds the reason, the path, "referenced by no record" and "reuses it"; object stays, no delete
- an object already at the path with a different SHA-256, and one with the right SHA-256 but another size: stage storage, STORED_FILE_MISMATCH; no upload, no transaction, the existing object unchanged
- an upload that fails / stores another size: stage storage, STORAGE_FAILED / STORED_SIZE_MISMATCH ("cannot be removed"); no transaction, no delete
- a record that is not a Draft: stage check, RECORD_NOT_DRAFT; nothing uploaded
- a record that is not found: stage check, RECORD_NOT_FOUND
- a file that is not a workbook: stage read, NOT_XLSX
- input: 0 bytes, over 10 MiB, a blank file name, a blank uid, no record id: stage input, one code each; getMetadata never called, nothing uploaded

helpers (4):
- importableDifferences drops only a blank UUC resolution / unit (D3), keeps order and the calibration date
- lastImportedExportId: undefined with none, else the last entry
- excelImportPathOf and the content type
- documentToRecord copies excelImports (no shared arrays, entries or jobItemChanges); absent stays absent

`src/services/__tests__/phase95d1StorageRulesExcelImports.test.ts` — **5** (TEXT test, pattern of
firestoreRulesCertificateLayouts.phase50g2.test.ts):
- the block exists exactly once
- has exactly these allow statements: read; create with each condition; update, delete false
- its comment names Phase 95D1, X4 and D4
- comes before the default deny block (only a blank line between)
- nothing else changed: without the new block and its comment (LF), the SHA-256 is `8e6e2aea…918a7b418`

**Failed first, fixed in the test (not the code):** on the first run of both new files, 5 save tests failed on
`runTransaction` call counts (expected 0 or 1, got 1-3): the set-up itself runs transactions (`recordExcelExport`
in the export helper, `updateDraftRecord` in the expected-Draft helper). The tests now clear that counter right
before the save (`countTransactionsFromHere()`). Rerun: 26 passed. The rules test had one arithmetic slip (a newline
counted twice when cutting the block out) that I saw while writing it and fixed before its first run.

## 7. Final checks

| Check | Result |
|---|---|
| `npx vitest run --reporter=dot` (whole suite, 21:44:52-21:51:49) | **350 files passed / 6414 tests passed, 0 failed**, exit code **0** (up from 348 / 6388: +2 files, +26 tests = 21 + 5) |
| `npx tsc --noEmit` | exit **0** (run after Task 3, and again after the suite) |
| `npm run build` | exit **0** (`✓ built in 31.03s`; only the usual "chunks larger than 500 kB" warning) |

No failing file, so no single-file reruns were needed.

## 8. git status at the end

The start state plus exactly this phase's files:

```
 M src/pages/RecordEntryPage.tsx                       (95A/95B, not touched here)
 M src/pages/RecorderTemplateBuilderPage.tsx           (95A/95B, not touched here)
 M src/services/calibrationRecordService.ts            (+ Task 1a / 2b)
 M src/services/recorderTemplateService.ts             (95A/95B, not touched here)
 M src/services/templateVerification/templateImpact.ts (95A/95B, not touched here)
 M src/types/index.ts                                  (+ Task 2a)
 M storage.rules                                       (new: Task 4)
?? docs/PHASE_95D1_RESULT.md                           (new)
?? src/services/__tests__/phase95d1ExcelImportSave.test.ts           (new)
?? src/services/__tests__/phase95d1StorageRulesExcelImports.test.ts  (new)
?? src/services/excelRecorder/excelRecorderImportService.ts          (new, inside the untracked folder)
   ... and the untracked 95A-95C docs / tests / docs/PHASE_95C_STATUS.md / this prompt, as at the start
```

`git diff --stat`: 7 files, 277 insertions, 6 deletions (95C's end: 6 files, 211 / 4; this phase adds storage.rules
+19, types +35, calibrationRecordService +12 / -2). Untouched, by write time: draftFingerprint.ts 11:03,
excelRecorderWorkbook.ts 11:14, excelRecorderReader.ts 16:12, excelRecorderImportCheck.ts 16:15, both 95C tests
16:16 / 16:21, fakeFirestore.ts (2026-08-18), fakeStorage.ts (2026-11-19), firestore.rules (2026-11-25). No page or
component changed; nothing deployed or committed.

## 9. Prompt facts found wrong or imprecise

1. **`DraftUpdate` — "`reportUnit` may be undefined"** is not the only one: `directions` is `undefined` too for a
   template without directions on a record without directions (95C passes `record.directions` through; asserted in
   the gate). `draftWriteOf` skips both, as updateDraftRecord does.
2. **Cases the prompt's types do not cover.** `prepareExcelImport`'s return type has no case for a record that is
   not found (`getRecordById` gives null; the check needs a record). Added a variant `{ ok: false; stage: 'check';
   problems: [{ code: 'RECORD_NOT_FOUND', … }] }`. `saveExcelImport` also turns a load that THROWS (network,
   permission) into stage 'check', LOAD_FAILED, instead of throwing — the prompt says it throws only for a
   programming error, and lists stage 'storage' / 'save' for the other I/O failures. No other export was added
   (the result types are inline; 95D2 can use `Awaited<ReturnType<typeof saveExcelImport>>`).
3. **JOB_ITEM_CHANGED_SINCE_CHECK cannot happen today**: the differences depend only on the file and the Job
   item's calibrationDate / resolution / unit, and R8 already refuses (JOB_ITEM_CHANGED) whenever any of those
   three differs from the export's context. So if the check run again inside the transaction passes R8, the
   differences equal prepare's. It is kept (Task 3 5c) as a second guard, and is not tested (it would need the
   check stubbed); the "Job item changed" test meets JOB_ITEM_CHANGED, which the prompt allows.
4. **Storage rule — firestore.get of a missing document**: the Firebase rules docs are not in node_modules, so I
   could not confirm whether a get of a missing document denies or errors. As the prompt allows, I added
   `firestore.exists(...)` before the `get` (the same document; the existing evidence block does the same at
   storage.rules:119-120 and :137-141). The rules test checks the block with this line in it.
5. **jobLogs `userEmail`**: `saveExcelImport`'s `user` is `{ uid, name }` with no email, so `userEmail` is `''`
   (what `buildActor` writes for an actor without email). `userName` is `user.name`.
6. **The fake's `transaction.update` does not refuse `undefined`** (only setDoc / updateDoc do, fakeFirestore.ts
   :154-201); real Firestore does. The gate therefore asserts `draftWriteOf`'s output has no `undefined` at any depth.
7. Anchors slightly off (harmless): fakeFirestore.ts `doc(collRef)` auto-id is at :62-71 (:191-198 is `addDoc`,
   which calls it); RecordEntryPage.tsx `jobService.getJobById` is at :285 (prompt :286). Everything else read and
   true: excelRecorderImportCheck.ts :97 / :116 / :118 / :135 / :364 / :513-523; calibrationRecordService.ts :318,
   :1124, :1140, :1238, :1652-1702 (fields :1682-1694), :1711-1734; jobService.ts :169-189, :259; firebase.ts
   :56 and the re-exports (no getMetadata); verificationEvidence.ts :32; templateVerificationService.ts :1078-1098;
   jobLoggingService.ts :28-43; firestore.rules records draft->draft :711-713, jobs update, jobLogs read/create;
   types/index.ts :104-119, :1579, :1588; storage.rules 158 lines, default deny :153-156; Storage error code
   `'storage/object-not-found'` (node_modules/@firebase/storage: `prependCode` gives `'storage/' + code`).

## 10. Open points for 95D2

1. **Deploy the Storage rule first.** Until it is deployed, the default deny refuses the upload: the save stops at
   stage 'storage', STORAGE_FAILED, with nothing written. No firestore.rules change is needed (records draft ->
   draft any field; jobs update without assignedStaff / expectedFinishDate; jobLogs create).
2. **How the screen calls it.** Read the picked file with `new Uint8Array(await file.arrayBuffer())`; call
   `prepareExcelImport({ recordId, bytes, template: <pinned version snapshot>, standardOptions,
   temperatureInstruments, recordStandardEquipment })` with the lists exactly as the record page holds them. Show:
   stage 'read' problems; stage 'check' RECORD_NOT_FOUND; the check's refusals (each with sheet!cell); else the
   differences (already D3-filtered) each with a confirm tick, plus the performedBy / remark. Only when every
   difference is ticked (D2) call `saveExcelImport({ ...same, fileName: file.name, confirmedDifferences:
   prepared.check.differences, user: { uid, name } })`. The service does not check that `template` is the
   record's pinned version: the screen must pass the pinned snapshot (as for the export).
3. **Reload after a save.** The record page keeps the Draft in local state and autosaves with updateDraftRecord.
   After `ok: true` it must reload the record (and the Job, whose item may have changed) and rebuild the grid before
   any further autosave, or a stale autosave would write the old content over the import. An autosave that lands
   while the save runs makes the save stop safely (DRAFT_CHANGED), with nothing written to the record.
4. **Messages.** Stage 'save' with refusals (from the check run again) lists them as they are; the screen should add
   that the original file is kept in Storage and that importing the same file again reuses it (SAVE_FAILED already
   says so). STORED_SIZE_MISMATCH / STORED_FILE_MISMATCH need an "ask an admin" hint: the object can never be
   removed (D4), so the same bytes can never be imported into that record.
5. **The import list (D5).** Show `record.excelImports` (oldest first): when, by whom, file name, exportId,
   performedBy, Job item changes. Download a stored original with
   `getDownloadURL(storageRef(storage, entry.storagePath))` (read allowed to anyone signed in). `sha256` / `bytes`
   allow checking a downloaded copy.
6. **What the save cannot do.** It cannot clear a saved Reporting unit (95C ruling: refused); it never deletes a
   stored file, even unreferenced ones after a failed save (D4); a revision does not copy `excelImports`
   (recordToDocument has no such field). The jobLogs entry has no email (item 5 of section 9).
