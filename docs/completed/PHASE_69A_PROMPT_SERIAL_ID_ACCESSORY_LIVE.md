# Phase 69A — Serial, ID and Accessory from the Job at Preview and Commit

## Model and effort
**Claude Opus 5.5 · Effort: High**
Small edit in one service file that has many callers and tests (commit, draft preview, revision). High because the
failure is silent: a certificate prints wrong identity data with no error. The hard part is Task 1 — proving on real
data that this is the cause before anything is changed.
STOP if Task 1 shows the record of SCS-CAL-26048 already holds the Serial / ID / Accessory values (then the "-" comes
from somewhere else and this fix is wrong), or if any existing test fails after the change.

## Context for a fresh session
Series status: `docs/PHASE_69_STATUS.md` (69 closed; 69A rulings R3–R5, R7, R8). Same live-vs-frozen pattern as
Phase 50C (`docs/completed/` — certificate number / calibration date / method read from the Job at commit) and 49B.

Verified by the planner on 2026-11-04 from `C:\Users\seela\Desktop\LIMS-New` (calibrationRecordService.ts 99,386 bytes,
mtime 2026-10-27; it has uncommitted changes — do not require a clean tree). Lines may move; find each by content:
- `src/services/calibrationRecordService.ts:1341` `buildContextSnapshot(job, item)` copies `serialNumber`, `assetTag`,
  `accessories` from the Job item into `contextSnapshot.item` (:1359-1361, normalised `item.x || ''`, no trim). It is
  called ONLY at draft creation (:1568) and at revision (:2123).
- `:620` `interface CommitInputs` — `currentItemCertificate: { certificateNumber; calibrationDate; calibrationMethods } | null` (:634-638).
- `:650` `readCommitInputs` — for a draft, reads the Job and its item AS THEY ARE NOW and fills `currentItemCertificate`
  (:755-759, values `.trim()`-ed).
- `:803` `CommitEvaluation.itemCertificate` — same three keys; returned at :1067.
- `:922-932` fail-closed check and the two blank-field refusals (certificate number, calibration date).
- `commitRecord` (:1664) writes `contextSnapshot.item` as `...stored item` + resolution, unit, certificateNumber,
  calibrationDate, calibrationMethods (:1784-1792). Serial / ID / Accessory are NOT refreshed → frozen from draft start.
- `buildDraftPreview` (:1824) builds the same `contextSnapshot.item` (:1868-1874), same gap. It is what both the
  Certificate preview (`src/components/TemplateBasedRecordPdfGenerator.tsx:261`) and the Data Record print
  (`src/services/recordTemplatePrintService.ts:17`) use for a draft.
- PDF templates read the right keys already: `scripts/createForceCertificatePdfTemplate.ts:352-354` and
  `scripts/createForceDataRecordPdfTemplate.ts:354-356` use `record.contextSnapshot.item.serialNumber / assetTag /
  accessories`. "ID" on the PDF = the Job form field "Asset tag / ID tag" (`src/components/JobModal.tsx:885`, `:3237`).
- Records live in Firestore collection `records` (:1073); `record.jobId` is the Job DOCUMENT id (getJobOrThrow, :746).
  The printed job number "SCS-CAL-26048" is the Job's `jobId` field (unverified that it is not also the doc id — check).
- Service-account key used by earlier phases: `C:\Users\seela\keys\scs-lims-service-account.json`
  (PHASE_64C/65A/65B RESULT). Reads only.

**Problem (owner, 2026-11-04).** On Force certificates and Data Records, Serial, ID and Accessory print "-", while
Equipment's Name, Manufacturer and Model print correctly. Seen on SCS-CAL-26048. The owner says values were sometimes
typed before the Record was started and sometimes changed afterwards. The code explains the second case only; Task 1
must check the first.

**Owner rulings (2026-11-04):**
- R3 (amended) Force AND Crosshead both get this — the commit/preview code is shared; that is accepted.
- R4 Values come from the Job's equipment list as typed.
- R7 Serial, ID and Accessory are the Job's CURRENT values every time a draft is previewed, and commit freezes those
  current values onto the record.
- R8 Records already committed are NOT touched (no migration, no script writes). A committed record is fixed only by the
  owner pressing Revision, which already re-reads the Job (:2123).
- A blank Serial / ID / Accessory must NOT refuse the commit (no new issue message).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1
  - docs/PHASE_69A_PROMPT_SERIAL_ID_ACCESSORY_LIVE.md — this file
  - src/services/calibrationRecordService.ts — ONLY: CommitInputs, readCommitInputs, CommitEvaluation, the
    evaluateForCommit return, the fail-closed check, commitRecord's contextSnapshot write, buildDraftPreview's
    contextSnapshot, buildContextSnapshot. Find each by content.
  - src/services/__tests__/phase50cFreezeJobItem.test.ts — pattern for the new test (fake Firestore, fixtures)
Do not read or survey other files.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui (report what you find).
Save `git status --short` to your scratchpad (outside the repo) as status_before.txt.

## Task 1 — Gate: real data (nothing else starts until this is reported)
Ask the owner to set, in the terminal you use:
    $env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\seela\keys\scs-lims-service-account.json"
Run a READ-ONLY query with firebase-admin (applicationDefault). Do NOT save the script inside the repo — run it with
`npx.cmd tsx -e` from the repo root, or from your scratchpad. No set/update/delete/batch/transaction calls at all.
  1. jobs where jobId == 'SCS-CAL-26048' (and, if none, the doc with that id). Report doc id and, per equipment item:
     id, name, serialNumber, assetTag, accessories, equipmentTypeId.
  2. records where jobId == <that doc id>. Per record: doc id, status, itemId, templateId,
     contextSnapshot.item.{name, serialNumber, assetTag, accessories}, contextSnapshot.capturedAt, committedAt.
  3. A table per record: field | Job item now | record snapshot.
Decide:
  - Job item has the value AND record snapshot is '' → cause confirmed, continue.
  - Record snapshot HOLDS the value (yet the PDF prints "-") → STOP and report. Do not change code.
  - Job item itself is '' → STOP and report (the value is not where the PDF reads it).
  - No record found → STOP and report.
Then run the baseline suite: npx.cmd vitest run --testTimeout=30000 (save output in scratchpad).
Known: exit 1 can come from a worker RPC timeout only; name any failing test.

## Task 2 — Test first
New file: src/services/__tests__/phase69aItemIdentityLive.test.ts, same fake Firestore and seeding as
phase50cFreezeJobItem.test.ts. Cases:
  a. Draft created while the Job item has serialNumber/assetTag/accessories = ''. Then the Job item gets
     'SN-1' / 'TAG-1' / 'Load cell, cable'. buildDraftPreview → record.contextSnapshot.item has those three values.
  b. Same draft, commitRecord → the stored record's contextSnapshot.item has those three values.
  c. After (b), change the Job item to 'SN-2' / 'TAG-2' / 'X'. The stored committed record still has 'SN-1' / 'TAG-1' /
     'Load cell, cable' (R8: frozen at commit).
  d. Job item with all three = '' → commit still succeeds (no new issue) and freezes ''.
  e. A value with leading/trailing spaces is frozen exactly as typed (R4, same as buildContextSnapshot: `|| ''`, no trim).
Run the file alone; record that a, b and e FAIL before the change (c and d may pass — say which).

## Task 3 — The change (calibrationRecordService.ts only)
  - CommitInputs.currentItemCertificate and CommitEvaluation.itemCertificate: add serialNumber, assetTag, accessories
    (string).
  - readCommitInputs, where currentItemCertificate is filled for a draft: add
      serialNumber: item.serialNumber || '', assetTag: item.assetTag || '', accessories: item.accessories || ''
    (no trim — R4). One comment line: "Phase 69A (R7): Serial / ID / Accessory as on the Job now."
  - commitRecord's contextSnapshot.item and buildDraftPreview's contextSnapshot.item: add the same three keys from
    evaluation.itemCertificate, beside certificateNumber / calibrationDate / calibrationMethods.
  - No new issue / refusal for a blank value. Do not change the fail-closed check, buildContextSnapshot, the revision
    path, any PDF template, script, the Job form, or the Record page.
Run the new test file alone: all pass. Run phase50cFreezeJobItem.test.ts and phase50c2DraftPreview.test.ts: unchanged
results.

## Task 4 — Suite, tsc, build (one after another, never at the same time)
    npx.cmd vitest run --testTimeout=30000
    npx.cmd tsc --noEmit
    npm.cmd run build

## Task 5 — Report
Write docs/PHASE_69A_RESULT.md containing: pre-work output; the Task 1 query output and table and the decision taken;
the Task-1 prompt-fact check (fact | real line | match) for every anchor in "Context"; the new test failing first,
then passing; suite files/tests before and after, failing tests (must be none) and exit codes; tsc and build exit
codes; the exact changed lines (post-edit line numbers); git status --short compared with status_before.txt;
prompt facts found wrong; what is not verified (the owner's check on a real draft).
In docs/PHASE_69_STATUS.md set the 69A row State to "built, RESULT written, not verified". Do not rename or move it.

## Constraints
  - Touch ONLY: src/services/calibrationRecordService.ts, the new test file, docs/PHASE_69A_RESULT.md,
    docs/PHASE_69_STATUS.md (69A row only). Anything else, stop and ask.
  - Firestore: READ ONLY. No writes of any kind, no migration, no script saved in the repo.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Handsontable stays on v12.
  - Do NOT delete any file.
  - Work only in C:\Users\seela\Desktop\LIMS-New on this PC. Never move work to GitHub or a cloud copy.
    Do not commit, do not ask the owner to commit, do not require a clean tree.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
The owner, on a Force Record that is still a DRAFT:
1. Changes Serial, Asset tag / ID tag and Accessories on the Job, saves, presses Preview → both the Certificate and the
   Data Record show the new values (not "-").
2. Commits, then prints → the same values.
3. Changes the Job again → the committed record's PDFs do not change.
SCS-CAL-26048's record, if already committed, still prints "-" until the owner presses Revision (R8).
