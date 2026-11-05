# Phase 68B — Manual work entries with attachments in the instrument History

## Model and effort
**Claude Opus 5.5 · Effort: High**
Edits to a live page with existing callers plus two new rule blocks. The hard part is the edit trail: an edit must keep the
previous version, and a failure there is silent (the record just loses history). STOP rather than work around it if:
the History table's row type or date field differs from what Task 1 expects, or `runTransaction` / storage helpers are not
exported as the 68A RESULT says.

## Context for a fresh session
Governing files: `docs/completed/PHASE_68_RESULT.md`, `docs/completed/PHASE_68A_RESULT.md`, `docs/PHASE_68A_STATUS.md` (rulings R1–R12).
Facts below come from the 68A RESULT (post-edit lines, 2026-11-03). The owner tested the app after that; Task 1 re-confirms every one.
- `src/pages/CustomerInstrumentPage.tsx`: `handlePhotoChosen` :154-179; "Photos" card :273-320; "Calibration status" :322.
  The "History" section follows "Calibration status" (line not recorded — find it). History columns since Phase 68:
  Calibration date | Calibration | Certificate No. | Due date | Status | Job (link `/jobs/<jobDocId>`), rows = `historyRows`.
- `src/services/customerInstrumentList.ts`: `CustomerInstrument` :29-42 (has `photos?` :41-42), `instrument: CustomerInstrument | null`
  :71 (null = known only from job items, i.e. unsaved). `historyRows`: newest calibration date first, undated last.
- `src/services/customerEquipmentHistory.ts`: `CustomerEquipmentRow` :20-44 (+ `assetTag`, `machineLocation`); `formatDateDMY`
  accepts `YYYY-MM-DD` only (`isValidDateOnly` :73-77).
- `src/services/customerInstrumentService.ts`: imports :1-22; `saveCustomerInstrument` :105-138 (writes `updatedAt`, `updatedBy`);
  `addInstrumentPhoto` :140-166 (upload → `getDownloadURL` → `runTransaction` appending to the raw stored array).
- `src/services/firebase.ts`: `auth` :53, `db` :54, `storage` :55; export block :67-98 incl. `runTransaction` :88, `storageRef` :92,
  `uploadBytesResumable` :93, `getDownloadURL` :94. `arrayUnion` is NOT exported.
- `firestore.rules`: `customerInstruments` block :105-117 (update only while `customerCode` and `serialKey` unchanged; delete false).
- `storage.rules`: 68A photo block :71-78; default deny :80.
- `formatUploadedAt` in CustomerInstrumentPage.tsx :33-39 turns an ISO time into the LOCAL date for `formatDateDMY` — reuse it.

Problem: History shows only calibrations from jobs. Staff also do repair, PM, installation, training and retrofit on customer
instruments, and these leave no record in LIMS. They need to add those entries by hand, with files, and correct them later
without losing what was written first (ISO/IEC 17025 7.5 / 8.4 traceability of records).

### Owner rulings (2026-11-04) — add to the status file as R13–R18
- **R13** Entry types: Repair, PM, Installation, User Training, Retrofit, Other. Other requires a typed name.
- **R14** Fields: Date*, Type*, Description*, Performed by, Reference No. (service report / quotation / PO), Work status
  (Done / Pending, optional). (* required)
- **R15** An entry can be edited; every edit keeps the previous version with who saved it and when. "Edited" shows on the entry
  and the previous versions can be opened.
- **R16** Attachments: several files per entry; PDF, images, Word, Excel; max 20 MB per file. Files can be added when creating or
  editing. No remove button, no delete of an entry.
- **R17** Entries only for a SAVED instrument (same as R12). Unsaved → button disabled with a short note.
- **R18** Entries do not change instrument status, Due/Overdue counts, the Follow-up page, certificates, the portal or PDFs.
  Same authority as editing instrument data (R6: any signed-in user).

### Planner design decisions (yours to implement, not to re-decide)
- New top-level collection `customerInstrumentLogs` (separate from `customerInstruments`, so `saveCustomerInstrument` and photos
  are untouched). Doc: `instrumentId` (the customerInstruments doc id), `customerCode`, `date` (YYYY-MM-DD), `kind`
  (`repair|pm|installation|training|retrofit|other`), `otherLabel`, `description`, `performedBy`, `referenceNo`,
  `workStatus` (`done|pending|''`), `attachments` [{name, path, url, contentType, size, uploadedAt (ISO), uploadedBy}],
  `revisions` [{date, kind, otherLabel, description, performedBy, referenceNo, workStatus, savedAt, savedBy}],
  `createdAt`, `createdBy`, `updatedAt`, `updatedBy`. Identity value for *By fields = exactly what `saveCustomerInstrument` writes
  into `updatedBy`. `savedAt`/`uploadedAt` are ISO strings (serverTimestamp cannot go inside arrays).
- Query `where('instrumentId','==',id)` only, sorted on the client — no composite index needed.
- Edit = transaction: read doc; if any of the 7 fields changed, append the CURRENT values to `revisions` with
  `savedAt = current updatedAt-or-createdAt as ISO`, `savedBy = updatedBy || createdBy`, then write new values + updatedAt/updatedBy.
  No change → no revision, no write. Append to the raw stored array (the 68A pattern), never to a cleaned copy.
- New entry: create the doc (attachments []), then upload each file and append it in a transaction, one by one. A failed file
  does not undo the entry; the message names the files that failed.
- Storage path `customerInstrumentLogs/<logId>/<Date.now()>_<name with anything but [A-Za-z0-9._-] → _>`. No shrinking.
- History: ONE table, newest first, undated last; on the same date calibrations come before manual entries. Headers become
  Date | Work | Certificate / Ref. No. | Due date | Status | Job / Details. Calibration rows render exactly as today in those
  cells. Manual row: date, type label (Other → its typed name) + "Edited" badge when `revisions` is non-empty, Reference No.,
  "—", Done/Pending/"—", and a "Details" toggle that opens a row below with description, performed by, attachment links
  (name + size, open in new tab), an "Edit" button, and "Previous versions (n)" listing each revision with "saved by X on <date>".
- "Add work entry" button above the table opens an inline form (same form for Edit, prefilled): Date (default today, local),
  Type select, Other name (only when Other), Description (textarea), Performed by, Reference No., Work status (— / Done / Pending),
  Files (multiple). Validation names the missing required fields. Unsaved instrument → button disabled + note
  "Save the instrument data first to add work entries."

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_68B_PROMPT_INSTRUMENT_LOG.md — this file
  - src/pages/CustomerInstrumentPage.tsx — the page you change
  - src/services/customerInstrumentService.ts :1-22 and :105-166 — identity value, transaction + upload pattern to copy
  - src/services/customerInstrumentList.ts :29-80 — CustomerInstrument, item / historyRows shape
  - src/services/customerEquipmentHistory.ts :20-44 — CustomerEquipmentRow (date field name)
  - src/services/firebase.ts :50-98 — exported names
  - src/services/__tests__/phase68aInstrumentPhotos.test.ts — test style only; do not edit
  - firestore.rules :100-120 and storage.rules :60-82 — blocks to mirror
Do not survey anything else; this file is the map.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status --short   (save to scratch status_before.txt)
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui. Work in C:\Users\seela\Desktop\LIMS-New only — never GitHub or a cloud copy.
Do not commit; a dirty tree is normal.

## Task 1 — Gate (nothing else starts until this table is filled)
Table: prompt fact | real line(s) | match. Cover every anchor in "Context for a fresh session", plus:
  a) the History section's real lines and the field names of a historyRows element used for date, calibration name,
     certificate no., due date, status, job link;
  b) the identity expression saveCustomerInstrument writes into updatedBy;
  c) grep the repo (exclude node_modules, dist, LIMS-New-Backup) for "customerInstrumentLogs" — must be zero hits.
If a fact is wrong in a way that changes the design (not just a line shift), STOP and report.

## Task 2 — Pure logic + test first
Create src/services/__tests__/phase68bInstrumentLog.test.ts FIRST, run it alone, record the failure, then create
src/services/customerInstrumentLog.ts (no Firebase import) with:
  LOG_KINDS ({kind,label}[] in R13 order), WORK_STATUSES, types LogInput / LogEntry / LogRevision / LogAttachment,
  logFromDoc(id, data) (tolerant of missing fields, arrays default []), missingLogFields(input) → labels,
  kindLabel(entry), ATTACHMENT_MAX_BYTES = 20*1024*1024, isAcceptedAttachment({name,type,size}) (MIME OR extension:
  pdf, image/*, doc, docx, xls, xlsx; over the limit → false), attachmentStoragePath(logId, name, nowMs),
  logChanged(a, b) over the 7 fields (trimmed), revisionOf(entry) → LogRevision, mergeHistory(historyRows, logs).
Tests (at least):
  1 missingLogFields: empty → Date, Type, Description; Other without name → names "Other"-name field; complete → []
  2 kindLabel: pm → "PM"; other → its typed name
  3 isAcceptedAttachment: .pdf, .xlsx with empty type, image/png accepted; .exe, .zip, 21 MB pdf refused
  4 attachmentStoragePath: unsafe characters replaced, prefix customerInstrumentLogs/<id>/
  5 logChanged: whitespace-only change → false; description change → true
  6 revisionOf: copies the 7 fields + savedAt/savedBy from updatedAt||createdAt, updatedBy||createdBy
  7 mergeHistory: newest first, undated last, same date → calibration before manual
  8 logFromDoc: missing arrays → [], unknown kind kept as-is but kindLabel falls back to "Other"
Then green.

## Task 3 — Service
Create src/services/customerInstrumentLogService.ts: subscribeToInstrumentLogs(instrumentId, onData, onError),
createInstrumentLog(instrumentId, customerCode, input) → id, updateInstrumentLog(logId, input) (transaction, per design),
addLogAttachment(logId, file) (upload → URL → transaction append to raw array). Copy the 68A pattern; import only from ./firebase.

## Task 4 — Page
In CustomerInstrumentPage.tsx: subscription for the saved instrument's logs; the merged History table, the Details row,
the Add/Edit form and the disabled state — exactly as the design decisions say. Calibration-row cells unchanged.
Do not touch the data card, the Photos card or Calibration status.

## Task 5 — Rules (do NOT deploy)
firestore.rules: new `match /customerInstrumentLogs/{logId}` block after the customerInstruments block. read/create: signed in;
create needs instrumentId, customerCode, date, kind, description non-empty strings. update: signed in AND instrumentId,
customerCode, createdAt, createdBy unchanged AND revisions.size() >= old size AND attachments.size() >= old size.
delete: false.
storage.rules: new block for customerInstrumentLogs/{logId}/{file} after the 68A block, before the default deny.
read: signed in. create: signed in, size < 20 MB, contentType matches pdf | image/.* | msword |
vnd.openxmlformats-officedocument.(wordprocessingml|spreadsheetml).* | vnd.ms-excel. update, delete: false.
Change no other rule.

## Task 6 — Suite, tsc, build
Run one after another, keep output in scratch:
  npx.cmd vitest run --testTimeout=30000   (baseline BEFORE Task 2 and after; known exit 1 = worker RPC timeout only)
  npx.cmd tsc --noEmit -p tsconfig.json
  npm.cmd run build

## Task 7 — Report
Write docs/PHASE_68B_RESULT.md: pre-work output; the Task 1 table; test fail-then-pass output; suite files/tests before and
after, failing tests (must be none), exit codes; tsc and build exit codes; every file changed with post-edit line ranges;
git status --short diff against status_before.txt; LF line endings checked; prompt facts found wrong; what is not verified.
Add a 68B row ("built, not verified") and R13–R18 to docs/PHASE_68A_STATUS.md. Do not rename or move it.

## Constraints
  - Touch ONLY: CustomerInstrumentPage.tsx, the 3 new files (customerInstrumentLog.ts, customerInstrumentLogService.ts,
    phase68bInstrumentLog.test.ts), firestore.rules, storage.rules, docs/PHASE_68B_RESULT.md, docs/PHASE_68A_STATUS.md.
    Anything else, stop and ask.
  - Do NOT modify existing tests. Do NOT add dependencies. Do NOT deploy, commit, push, or write to Firestore/Storage.
  - Do NOT change saveCustomerInstrument, addInstrumentPhoto, customerEquipmentHistory.ts, statuses, counts, the
    Follow-up page, the portal, certificates or PDFs (R18).
  - Do NOT add any delete or remove control (R16). Do NOT add anything to the Job form (68C).
  - If a stated fact in this prompt turns out to be wrong, STOP and report it. Assume this prompt contains an error and find it.
```

## Done when
1. RESULT shows pre-work, the gate table, the test failing first then passing, suite with no failing test, tsc and build exit 0,
   and git status showing only the allowed files.
2. You deploy the Firestore and Storage rules (as in 68 / 68A).
3. On a saved instrument: add a PM entry with one PDF and one photo → it appears in History in date order among the
   calibrations; both files open.
4. Edit its description → "Edited" shows; "Previous versions (1)" shows the old text with who saved it and when.
5. While editing, add one more file → it appears; there is no remove button for files or entries anywhere.
6. Type Other with no name, or leave Description empty → refused, naming the field. A 25 MB file or a .zip → refused.
7. On an unsaved (Incomplete, never saved) instrument the "Add work entry" button is disabled with the note.
8. Calibration rows and their Job links look as before; the Customers list counts and the Follow-up page are unchanged.
