# Phase 46D — Job form: edits survive uploads, item files follow the item

## Model and effort
**Claude Opus 5.5 · Effort: Max**
JobModal.tsx is 3,700 lines and every change here touches what gets written to a job. The
failure mode is silent data loss: lost edits, files attached to the wrong instrument, or
file records wiped by a Save. STOP if any path could still write an item's attachment list
from stale browser state.

## Context for a fresh session
Previous: `docs/completed/PHASE_46C_RESULT.md`. The owner approved these fixes in the Jobs
audit (2026-10-05). The owner declined two other items: repairing old duplicate job numbers
and the `createdAt` map from `createJob`. Do not touch either.

Problems (planner's reading, 2026-10-05):
1. **Uploading a file wipes unsaved edits.** Every upload, delete or rename of an item file
   calls `refreshJobData`, which calls `setCurrentJob`. The effect on `[currentJob, users]`
   then reloads the whole form, equipment, checklist and signatures from the database.
2. **Item files are keyed by row position.** The UI passes the on-screen row `index`. The
   service writes `equipment[index]` of the SAVED array. The two differ when:
   - rows were added or removed and not saved, or
   - an empty row was dropped on save (`filter(eq => eq.name || eq.model)`).
   In those cases a file lands on the wrong instrument. A row that was never saved still
   shows the upload control.
3. **Fixing 1 alone would destroy file records.** Save writes the browser's `equipment`
   array, including each item's `attachments`. If the form stops reloading, that copy goes
   stale, and the next Save, or certificate-number generation, overwrites files uploaded
   since. 1, 2 and 3 must be fixed together.
4. **Notes tab:** Delete removes the file from Storage at once
   (`JobAttachmentsPanel.tsx:304-319`). The job's list only changes on Save. Close without
   saving and the job points at a deleted file.
5. **`createdAt` / `createdBy` get overwritten.** Save uses `...(job ? {} : { createdAt,
   createdBy })` (~:1298-1302). `job` is the PROP, so after creating a job in the modal,
   the next Save (update path, because `currentJob` is set) rewrites both. The PDF preview
   object `getJobForPreview` (~:538-585) also sets `createdBy` to the current user.
6. **Jobs page search** matches job number, title and customer CODE only
   (`JobsPage.tsx:~100-104`). Staff search by company name.

Verified facts (read 2026-10-05; locate by CONTENT, report actual lines):
1. `JobModal.tsx`:
   - The load effect is ~:351-499, deps `[currentJob, users]`. It uses `users` only to map
     `assignedStaff` (~:363-367).
   - `refreshJobData` ~:589-603.
   - Item upload control appears twice (card ~:3034, table ~:3158). Both pass
     `equipmentIndex={index}` and refresh on upload/delete.
   - Equipment is written to `jobs` at:
     - `handleCertificateNumberGenerated` (~:1121-1132). It appears to have NO caller;
       confirm.
     - `handleGenerateCertificateNumberForItem` (~:1184-1191).
     - Save, update path (~:1311).
2. `equipmentFileService.ts`:
   - `uploadEquipmentFile`, `deleteEquipmentFile` and `renameEquipmentFile` all take
     `equipmentIndex`.
   - Each one reads the job with getDoc, then writes the whole equipment array with
     updateDoc.
   - Storage path is `jobs/{jobId}/equipment/{equipmentIndex}/attachments/{fileName}`.
   - Delete uses the attachment's own `storagePath`.
   - `storage.rules:12` matches `{equipmentIndex}` as a wildcard, so an item id in that
     segment needs no rule change.
3. `Equipment.id` is the stable item id (ADR-002 Phase 2, `types/index.ts:~119-123`). New
   rows get one in JobModal and PendingJobsPage. Historical items were backfilled by a
   script. Do not assume every loaded item has one.
4. `EquipmentFileUpload` and `JobAttachmentsPanel` are used only by JobModal.
5. Test `JobModalCertificateNumberGenerateControl.test.tsx`:
   - It mocks `services/firebase`, `services/jobService`, `EquipmentFileUpload` and
     `JobAttachmentsPanel`.
   - It renders a SAVED job and never saves.
   - New JobModal logic therefore goes in a NEW utils file (not jobService, which is
     mocked there), and any Firestore call happens only inside handlers.

## Prompt
```
Read first:
  - CLAUDE.md
  - docs/PHASE_46D_PROMPT_JOB_FORM_EDITS_AND_FILES.md — this file
  - src/components/JobModal.tsx — the parts named in the facts
  - src/components/EquipmentFileUpload.tsx, src/services/equipmentFileService.ts
  - src/components/JobAttachmentsPanel.tsx, src/pages/JobsPage.tsx

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    git log --oneline -3
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Expected branch: feature/trace-ui. Uncommitted earlier work is
expected. Do not commit, stash, restore or clean anything.

## Task 1 — Baseline + gate
  a. `npm test`, `npx tsc --noEmit`. Expected 103 files / 2134 tests, clean. Else STOP.
  b. List every place in src/ that writes a job's `equipment` field. Expected:
     - the three JobModal sites in fact 1;
     - the three equipmentFileService functions;
     - jobService (createJob, createJobFromServiceRequest, updateJob);
     - excelSyncService (dead, leave it).
     Anything else -> STOP and report.

## Task 2 — Pure helper, with proof (gate)
NEW src/utils/jobItemAttachments.ts:
  withServerAttachments(localItems, serverItems): for each local item, `attachments` is
  taken from the server item with the same id. A local item whose id is not on the
  server keeps its own attachments (normally none). Every other field stays local. The
  inputs are never mutated.
NEW src/utils/__tests__/jobItemAttachments.test.ts:
  - a local edit plus a newer server file -> both kept;
  - reordered rows -> files follow the id, not the position;
  - an unsaved row keeps its own attachments;
  - a server item missing locally (row removed in the browser) stays removed.

## Task 3 — Item files keyed by item id
equipmentFileService.ts:
  - Replace `equipmentIndex` with `equipmentId` in all three functions.
  - Each one becomes a single runTransaction: read the job, find the item by id, write the
    array.
  - If no item has that id, throw "This item is not saved yet. Save the job first to
    attach files."
  - New uploads use the item id as the path segment. Existing files keep their stored
    storagePath.
EquipmentFileUpload: prop `equipmentIndex` -> `equipmentId`.
JobModal:
  - Pass `eq.id`.
  - Show the upload control only when that id exists in `currentJob.equipment`.
    Otherwise show the existing "Save the job first…" text, in card and table views.
  - When a job loads, give any item with no id a new id in the same format as new rows.
    It is saved with the next Save.

## Task 4 — Refresh without wiping edits; writes never clobber files
JobModal:
  - The load effect fills the form, equipment, checklist and signatures ONLY when a job is
    opened, a different job is shown, or the modal switches to new-job mode.
  - Refreshing the SAME job (after upload, delete, rename, SoC PDF, certificate number,
    Save) updates `currentJob` and replaces only each local item's `attachments`, via
    withServerAttachments.
  - When `users` arrives later, only the assignedStaff mapping is redone. No other field
    is reset.
  - Every write of `equipment` to the job (Save update path, certificate-number
    generation) becomes runTransaction: read the job, apply withServerAttachments to the
    array about to be written, then update. Everything else in that write stays as today.
  - Delete `handleCertificateNumberGenerated` if Task 1b confirms it has no caller.

## Task 5 — Notes tab: delete on Save, not before
JobAttachmentsPanel:
  - Delete no longer touches Storage. It removes the item from the list and reports it to
    the parent (new optional callback).
  - Confirm text: `Remove "<name>"? The file is deleted when you save the job.`
JobModal:
  - Keep removed Notes files in a pending list. After a SUCCESSFUL Save, delete their
    Storage objects. A failed Storage delete is logged and does not fail the Save.
  - Closing without saving deletes nothing.
  - The pending list is cleared whenever the form loads a job.

## Task 6 — createdAt / createdBy, and search
JobModal:
  - createdAt and createdBy are written ONLY in the create path, never on update.
  - getJobForPreview uses currentJob's createdBy when there is one.
JobsPage: search also matches customerName (case-insensitive; a missing name is '').
Do the same in jobService.searchJobs (its only caller is useJobs).

## Task 7 — Checks
`npm test`, `npx tsc --noEmit`, `npm run build`. All clean.

## Task 8 — Report
docs/PHASE_46D_RESULT.md:
  - pre-work;
  - the Task 1b list;
  - test counts before/after, and the build;
  - full diff of changed files;
  - anything in this prompt that proved wrong;
  - an owner check list (hosting deploy only, no rules or functions):
    (a) Open a saved job, change the title and an item's model WITHOUT saving, upload a
        file to item 2 -> the edits are still there, and the file shows on item 2.
    (b) Delete item 1 without saving, then upload to the item now shown first -> the file
        is on that instrument after Save and reopen.
    (c) Add a new row -> it shows "Save the job first…" instead of an upload button.
    (d) Upload a file, then press Save -> reopen: the file is still there.
    (e) Notes: remove a file, close without saving -> reopen: the file is still listed and
        opens.
    (f) Notes: remove a file, then Save -> it is gone.
    (g) Create a job, then Save again in the same window -> "created" date and creator
        unchanged.
    (h) Jobs page: type part of a company name -> its jobs appear.

## Constraints
  - Touch ONLY: src/components/JobModal.tsx, src/components/EquipmentFileUpload.tsx,
    src/services/equipmentFileService.ts, src/components/JobAttachmentsPanel.tsx,
    src/pages/JobsPage.tsx, src/services/jobService.ts (searchJobs only),
    src/utils/jobItemAttachments.ts (new), src/utils/__tests__/jobItemAttachments.test.ts
    (new), docs/PHASE_46D_RESULT.md.
  - No rule, storage-rule or function changes. No data migration.
  - Do NOT add dependencies. Do NOT modify existing tests (fact 5).
  - Do NOT deploy, commit or push.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_46D_RESULT.md` shows all tests and the build clean, none modified, and only
   the listed files changed.
2. After the hosting deploy: checks a–h pass.
