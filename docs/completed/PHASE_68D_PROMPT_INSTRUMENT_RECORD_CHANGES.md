# Phase 68D — Instrument record: automatic Performed by, work-entry page, admin delete

## Model and effort
**Claude Opus 5.5 · Effort: High**
Edits to a live page with existing callers, one new page, and changes to two rule files. The hard part is deletion: it is
permanent by owner ruling, so a wrong path or a wrong array edit loses real records silently. STOP rather than work around it if:
the stored shape of `photos` or `attachments` differs from what Task 1 expects, no admin check exists in `firestore.rules`,
or Storage rules cannot check the admin role in a way Task 1 can show.

## Context for a fresh session
Governing files: `docs/completed/PHASE_68A_RESULT.md`, `docs/completed/PHASE_68B_RESULT.md`, `docs/PHASE_68B_STATUS.md` (R1–R19).
Facts below come from the 68A/68B RESULT files (post-edit lines, 2026-11-03/04). Task 1 re-confirms every one.
- `src/pages/CustomerInstrumentPage.tsx` (825 lines): Photos card (68A, was :273-320, shifted by 68B); logs subscription :141-150;
  userName/form/save handlers + `historyItems` :238-342; History header, Add/Edit form, merged table with Details row :517-821.
  History columns: Date | Work | Certificate / Ref. No. | Due date | Status | Job / Details. Calibration rows link `/jobs/<jobDocId>`.
- `src/services/customerInstrumentLog.ts` (250 lines, pure): LOG_KINDS, types, logFromDoc, cleanLogInput, missingLogFields,
  kindLabel, attachmentContentType, isAcceptedAttachment, attachmentStoragePath, formatFileSize, logChanged, revisionOf, mergeHistory.
- `src/services/customerInstrumentLogService.ts` (128 lines): subscribeToInstrumentLogs, createInstrumentLog, updateInstrumentLog
  (transaction, revision only on change), addLogAttachment (writes ONLY `attachments`, not updatedAt/updatedBy — 68B RESULT §3.4).
- `src/services/customerInstrumentPhotos.ts` (118 lines, pure): `PhotoRecord`, `InstrumentPhotos`, `photosOf`, `currentPhoto`
  (shown photo = newest `uploadedAt`), `photoStoragePath`.
- `src/services/customerInstrumentService.ts`: `toInstrument` :56 (`photos: photosOf(data.photos)`); `saveCustomerInstrument`
  :105-138; `addInstrumentPhoto` :140-166 (upload → URL → runTransaction append to the raw stored array).
- Identity: every *By field stores `auth.currentUser?.uid ?? ''`. Names are shown with the existing `useUsers()` hook
  (displayName / first + last name / email, falling back to the uid) — 68B RESULT §3.5.
- `firestore.rules`: customerInstruments :105-117 (update only while customerCode + serialKey unchanged; delete false);
  customerInstrumentLogs :119-142 (update: revisions and attachments may not shrink; delete false).
- `storage.rules`: 68A photo block :71-78; 68B log-file block :80-88 (update, delete false); default deny after it.
- `src/services/firebase.ts`: export block :67-98. Whether `deleteObject` / `deleteDoc` are exported — unverified, Task 1 checks.
- Admin in the app: `isAdmin` from `useAuth()` (AuthContext; used in JobModal.tsx since Phase 56). In firestore.rules most blocks
  compare `users/{uid}.role` to `'admin'`. Exact helper name — unverified, Task 1 finds it.
- `src/App.tsx`: the instrument page route was added in Phase 68 (path not recorded here — Task 1 finds it).

Problem: (1) Performed by is free text, so the name is typed inconsistently. (2) A work entry's details open inline under the
row; the owner wants each entry to open as its own page, like a Job. (3) Photos and work entries cannot be removed, so a wrong
photo or a wrong file stays forever; the owner wants Admin to be able to delete them permanently.

### Owner rulings (2026-11-04) — add to the status file as R20–R24
- **R20** Performed by is filled automatically with the first + last name of the account that CREATES the entry; it cannot be
  typed or changed. Editing an entry later does not change it (who edited is already kept in Previous versions). Entries saved
  before 68D keep their typed value.
- **R21** History column "Job / Details" becomes "Details" with a "Details" button on every row: a calibration row goes to its
  Job (same target as today), a work entry goes to its own entry page. The entry page holds everything the inline Details row
  holds today (description, Performed by, files, Entered by, Edit, Previous versions). The inline Details row is removed.
- **R22** Admin can permanently delete a work entry. Its files and its previous versions are deleted with it; no trace is kept.
  Replaces the "no delete of an entry" part of R16.
- **R23** Admin can permanently delete a single attached file of a work entry. Replaces the "no remove button" part of R16.
- **R24** Admin can permanently delete the SHOWN photo (instrument or nameplate). Older replaced photos stay stored and are still
  not shown; the slot stays empty until a new photo is uploaded. Replaces R10 for Admin only. Every delete asks for confirmation.
  Non-admin users see no delete control and the database/storage refuse their deletes.

### Planner design decisions (yours to implement, not to re-decide)
- Name text: new pure `performerName(user)` in customerInstrumentLog.ts → `"<firstName> <lastName>"` trimmed; if both empty →
  displayName; then email; then ''. Use the real field names of the user object returned by `useUsers()` (Task 1 b).
  On create, the page passes `performedBy = performerName(current user)`. Stored as text (the name at the time of the work).
  Form shows Performed by read-only. On edit the stored value is passed through unchanged.
- Entry page: new `src/pages/InstrumentLogEntryPage.tsx`, route nested under the instrument page route
  (`<instrument route>/logs/:logId`), protected the same way as the instrument page. Back link to the instrument page.
  Reads one entry with a new `subscribeToInstrumentLog(logId, onData, onError)`. Not found → "This work entry no longer exists."
  with the back link.
- The Add/Edit form moves into a new `src/components/customers/InstrumentLogForm.tsx`, used by the instrument page (Add) and
  the entry page (Edit). Behaviour, validation, file checks and messages stay exactly as in 68B.
- Delete one file — `deleteLogAttachment(logId, path)`: delete the Storage object (treat `storage/object-not-found` as done),
  then a transaction that removes the element with that `path` from the RAW stored `attachments` array and writes ONLY
  `attachments` (same reason as addLogAttachment). Pure helper `attachmentsWithout(raw, path)`.
- Delete an entry — `deleteInstrumentLog(logId)`: read the doc; delete its files one by one with deleteLogAttachment; if any
  fails, STOP there, keep the entry, and the message names the file. Only when all files are gone, delete the doc.
  After success the entry page returns to the instrument page.
- Delete the shown photo — `deleteInstrumentPhoto(instrumentId, kind)`: in a transaction on the raw stored `photos`, find the
  photo `currentPhoto` shows for that kind; remove it; mark every remaining photo of that kind `hidden: true`; write ONLY
  `photos`. Then delete that photo's Storage object (not-found = done). Pure helper `photosAfterDelete(raw, kind)`.
  `currentPhoto` skips photos with `hidden: true`. A new upload has no `hidden` flag, so it shows.
- Confirmation: `window.confirm` with plain text, e.g. "Delete this work entry permanently? Its files and previous versions will
  also be deleted. This cannot be undone." / "Delete <file name> permanently?" / "Delete the shown <Instrument|Nameplate> photo
  permanently?". Buttons shown only when `isAdmin`.
- Rules (do NOT deploy):
  firestore.rules customerInstrumentLogs: delete only admin; update keeps every 68B condition, except `attachments` may shrink
  only for admin. customerInstruments: number of stored photos may shrink only for admin; everything else unchanged.
  Use the existing admin helper/expression found in Task 1 — do not invent a new mechanism.
  storage.rules: allow delete on the 68A photo path and the 68B log-file path only for admin, via
  `firestore.get(/databases/(default)/documents/users/$(request.auth.uid)).data.role == 'admin'` (or the existing form if
  storage.rules already has one). Unverified: whether this project's Storage rules already read Firestore — report it.
  Known gap to report, not fix: a crafted write could set `hidden` without deleting; the rules cannot compare array elements.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_68D_PROMPT_INSTRUMENT_RECORD_CHANGES.md — this file
  - src/pages/CustomerInstrumentPage.tsx — the page you change
  - src/services/customerInstrumentLog.ts, src/services/customerInstrumentLogService.ts — entry logic and service
  - src/services/customerInstrumentPhotos.ts, src/services/customerInstrumentService.ts :1-22, :50-60, :140-166 — photos
  - src/services/firebase.ts :30-98 — exported names
  - src/App.tsx — the instrument page route only
  - the useUsers() hook file and AuthContext (isAdmin) — the fields you need only
  - src/services/__tests__/phase68bInstrumentLog.test.ts — test style only; do not edit
  - firestore.rules :100-145 and the admin helper it uses; storage.rules :60-95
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
  a) the stored shape of `photos` on a customerInstruments doc and of one PhotoRecord; the stored shape of one attachment;
  b) the user object fields from useUsers() for first name, last name, displayName, email, uid;
  c) the instrument page route path in App.tsx and how it is protected;
  d) the admin helper/expression in firestore.rules, and whether storage.rules has any admin check or firestore.get;
  e) whether firebase.ts exports deleteObject and deleteDoc (if not, you may add them to the export block only);
  f) every caller of currentPhoto and of the inline Details row state (grep, excl. node_modules, dist, LIMS-New-Backup).
If a fact is wrong in a way that changes the design (not just a line shift), STOP and report.

## Task 2 — Pure logic + test first
Create src/services/__tests__/phase68dInstrumentRecord.test.ts FIRST, run it alone, record the failure, then add:
  customerInstrumentLog.ts: performerName(user), attachmentsWithout(raw, path)
  customerInstrumentPhotos.ts: photosAfterDelete(raw, kind); currentPhoto skips hidden: true
Tests (at least):
  1 performerName: first + last → "First Last"; only displayName → it; only email → it; nothing → ''
  2 attachmentsWithout: removes only the matching path; unknown path → unchanged copy; raw extra keys kept
  3 photosAfterDelete: shown photo removed, other photos of that kind marked hidden, the other kind untouched
  4 currentPhoto: all of a kind hidden → none shown; a newer non-hidden upload after hidden ones → that one shown
  5 currentPhoto with no hidden flags behaves exactly as before (same input as a 68A test → same output)
Then green. Existing 68A/68B tests must still pass unchanged.

## Task 3 — Services
customerInstrumentLogService.ts: subscribeToInstrumentLog, deleteLogAttachment, deleteInstrumentLog (per design).
customerInstrumentService.ts: deleteInstrumentPhoto (per design). Import only from ./firebase. Do not change
saveCustomerInstrument, addInstrumentPhoto, createInstrumentLog's fields, updateInstrumentLog or addLogAttachment.

## Task 4 — Form component, entry page, route
Move the Add/Edit form into src/components/customers/InstrumentLogForm.tsx (Performed by read-only per R20).
Create src/pages/InstrumentLogEntryPage.tsx and its route in App.tsx (per design). Admin-only Delete entry / Delete file.

## Task 5 — Instrument page
CustomerInstrumentPage.tsx: History column "Details" with a Details button per row (R21); remove the inline Details row
and inline Edit; Add uses InstrumentLogForm; admin-only "Delete photo" under each shown photo (R24).
Do not touch the data card fields, Calibration status, or calibration-row cells other than the last column.

## Task 6 — Rules (do NOT deploy)
Edit only the customerInstruments and customerInstrumentLogs blocks in firestore.rules and the two 68A/68B blocks in
storage.rules, per design. Change no other rule.

## Task 7 — Suite, tsc, build
Run one after another, keep output in scratch:
  npx.cmd vitest run --testTimeout=30000   (baseline BEFORE Task 2 and after; known exit 1 = worker RPC timeout only)
  npx.cmd tsc --noEmit -p tsconfig.json
  npm.cmd run build

## Task 8 — Report
Write docs/PHASE_68D_RESULT.md: pre-work output; the Task 1 table; test fail-then-pass output; suite files/tests before and
after, failing tests (must be none), exit codes; tsc and build exit codes; every file changed with post-edit line ranges;
git status --short diff against status_before.txt; LF line endings checked; prompt facts found wrong; the known `hidden` gap;
whether Storage rules reading Firestore is new for this project; what is not verified.
In docs/PHASE_68B_STATUS.md: 68D row → "built, not verified"; add R20–R24; mark R10 "changed by R24 (Admin)" and R16
"changed by R22/R23". Do not rename or move it.

## Constraints
  - Touch ONLY: CustomerInstrumentPage.tsx, InstrumentLogEntryPage.tsx (new), components/customers/InstrumentLogForm.tsx (new),
    App.tsx (one route + import), customerInstrumentLog.ts, customerInstrumentLogService.ts, customerInstrumentPhotos.ts,
    customerInstrumentService.ts, firebase.ts (export block only, only if Task 1 e needs it),
    phase68dInstrumentRecord.test.ts (new), firestore.rules, storage.rules, docs/PHASE_68D_RESULT.md, docs/PHASE_68B_STATUS.md.
    Anything else, stop and ask.
  - Do NOT modify existing tests. Do NOT add dependencies. Do NOT deploy, commit, push, or write/delete anything in
    Firestore or Storage.
  - Do NOT delete or alter replaced (older) photos except setting `hidden` per design. Do NOT add a delete for instruments.
  - Do NOT touch the Job form (68C), statuses, counts, the Follow-up page, the portal, certificates or PDFs (R18).
  - If a stated fact in this prompt turns out to be wrong, STOP and report it. Assume this prompt contains an error and find it.
```

## Done when
1. RESULT shows pre-work, the gate table, the test failing first then passing, suite with no failing test, tsc and build exit 0,
   and git status showing only the allowed files.
2. You deploy the Firestore and Storage rules (as in 68A/68B). If Firebase asks to let Storage read Firestore, allow it.
3. Add a work entry → Performed by shows your first + last name and cannot be typed. An old entry still shows its typed name.
4. History column reads "Details". A calibration row's Details opens its Job; a work entry's Details opens the entry page with
   description, Performed by, files, Entered by, Edit and Previous versions. Edit there still keeps a previous version.
5. As Admin, on the entry page: delete one file → asked to confirm → the file is gone, the entry stays. Delete the entry →
   asked to confirm → back on the instrument page, the entry is gone from History.
6. As Admin, delete the shown nameplate photo → asked to confirm → the slot is empty (no older photo appears). Upload a new one
   → it shows.
7. With a non-admin account (if you have one): no delete buttons on the instrument page or the entry page.
8. Customers list counts, Follow-up page and certificates look as before.
