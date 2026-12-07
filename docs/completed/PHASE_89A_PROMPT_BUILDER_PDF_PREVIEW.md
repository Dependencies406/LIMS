# Phase 89A — PDF Template Builder: Preview PDF from an existing job / record

## Model and effort
**Claude Opus 5.5 · Effort: High**
One existing file with five test files of its own (the builder modal) gets a button; one new panel calls print
services that already exist. No numbers are computed here, but the failure that matters is silent: a preview that
writes something (a template version, a certificate layout lock) or that renders the SAVED template instead of the
one on screen. High, not Sonnet.
STOP (do not work around) if:
- showing an Approved record's certificate/data record needs anything from `certificateLayoutService` /
  `dataRecordLayoutService` / `TemplateBasedRecordPdfGenerator` (that path locks the layout, Phase 50G2);
- rendering needs a change to `pdfTemplateRenderer.ts`, `recordTemplatePrintService.ts`, `staffPdfService.ts`,
  `documentsTemplatePrintService.ts`, `TemplateBasedPdfPreviewModal.tsx` or any other existing file not named below;
- an existing test fails after the button is added.

## Context for a fresh session
- Series status: `docs/PHASE_89A_STATUS.md` (new series, opened 2026-12-07). Previous phase: 88F, CLOSED 2026-12-06,
  RESULT `docs/completed/PHASE_88F_RESULT.md` — HEAD f78d7d6 (:23); final 335 files / 6159 tests, 0 failed, tsc 0,
  build 0 (:17).
- Owner request (2026-12-07): today a user sees a PDF template's output only by going to a Job and assigning the
  template. He wants a Preview inside the PDF Template Builder, "like the Recorder template's Test Data page, but
  showing the PDF". Owner rulings: P1 every module (all five); P2 the preview shows the template AS ON SCREEN, not
  saved; P3 view on screen only — no download / print; P4 data = an existing job / record picked from the database
  (read-only); a `[Placeholder]` fallback for when no data exists is the NEXT phase (89B), not this one; P5 it must
  work for templates created later without new code.
- Verified by the planner (2026-12-07, read of the owner's folder):
  - The builder has no preview today: `src/components/PdfTemplateBuilderModal.tsx` (1489 lines) has no "preview".
    The template on screen is `getCurrentTemplate()` (:80, used by Save :329); `isReady` guards Save (:318);
    header buttons Scan / Save / Close at :1015-1027 (Save :1021). Scope select :948-949;
    `isAssigned(template)` / `TEMPLATE_MODULES` in `src/modules/pdf-template-builder/templateModules.ts:10-36`
    (scopes 'jobs' | 'staff' | 'documents' | 'calibrationRecords' | 'calibrationDataRecords').
  - The renderer takes a template OBJECT, so an unsaved template renders unchanged:
    `pdfTemplateRenderer.renderTemplate(template, job, options)` (`src/services/pdfTemplateRenderer.ts:133`).
  - The existing print paths per module (use them, do not copy their insides):
    - Job: `TemplateBasedPdfPreviewModal.tsx:273-277` calls `renderTemplate(selectedTemplate, job,
      { showMissingDataAsNA, missingDataLabel: '-', selectedEquipmentIndex })`; the instrument choice is offered when
      `templateUsesSingleEquipmentFields(template)` (exported, same file :37) and the job has 2+ items (:128-139).
      Jobs: `jobService.getAllJobs(includeDeleted = false)` (`src/services/jobService.ts:140`).
    - Staff: `staffPdfService.generatePdfBlob(template, staff, trainingRecords, options)`
      (`src/services/staffPdfService.ts:127`), called as at `src/pages/StaffPage.tsx:674`. Users:
      `userService.getAllUsers()` (`src/services/userService.ts:151`); training records:
      `trainingRecordService.getRecordsForStaff(staffUid)` (`src/services/trainingRecordService.ts:52`).
    - Document index: `documentsTemplatePrintService.generatePdfBlob(template, options)`
      (`src/services/documentsTemplatePrintService.ts:74`); it loads `documentIndexService.list()` itself when no
      items are passed (:30).
    - Certificate / data record: `recordTemplatePrintService.generatePdfBlob(template, record,
      { continueWithNA, document })` (`src/services/recordTemplatePrintService.ts:139-166`): refuses a voided record
      (`assertPrintable` :67), renders with the record's pinned recorder template, adds DRAFT / SUPERSEDED watermarks
      by status (:44-56). `document: 'dataRecord'` for the data record (`useTemplatePdfWorkflow.ts:64-67`). Records of
      a job item: `calibrationRecordService.getRecordsForItem(jobId, itemId)`
      (`src/services/calibrationRecordService.ts:1461`).
    - The layout LOCK (Phase 50G2) lives in `TemplateBasedRecordPdfGenerator.tsx:191-202`
      (`layoutService.lockOnFirstFinalPrint`) and `src/services/certificateLayoutService.ts:108` — NOT in
      `recordTemplatePrintService`. Calling the service directly therefore cannot lock. Keep it that way.
  - Existing previews show the PDF in an `<iframe>` with a blob URL (`TemplateBasedPdfPreviewModal.tsx:513`,
    `TemplateBasedRecordPdfGenerator.tsx:411`).
  - Builder tests: `src/components/__tests__/PdfTemplateBuilderModal.test.tsx`, `.phase48d`, `.phase48e`, `.phase48f`,
    `.phase48h` (`.test.tsx`).
- Unverified — Claude Code must confirm before relying on it: the field names used to label pickers (job number,
  customer name, item name / serial, record certificate number / status / date); whether `getAllJobs` is fast enough
  for a select (if a job list page already uses a lighter query, say so in the RESULT, do not change it).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_89A_PROMPT_BUILDER_PDF_PREVIEW.md — this file (its Context section is the map; do not re-survey)
  - src/components/PdfTemplateBuilderModal.tsx :60-130, :312-384, :940-955, :1010-1030 — where the button goes
  - src/components/TemplateBasedPdfPreviewModal.tsx :30-45, :125-140, :255-290, :505-520 — the Job render call,
    the instrument choice, the iframe
  - src/services/recordTemplatePrintService.ts :40-70, :137-166 — record render, voided refusal, watermarks
  - src/pages/StaffPage.tsx around :674 — the staff call
  - src/modules/pdf-template-builder/templateModules.ts — scopes and isAssigned

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --porcelain > $env:TEMP\p89a_status_before.txt ; (Get-Content $env:TEMP\p89a_status_before.txt).Count
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui at f78d7d6.

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_88F_RESULT.md — final 335 files / 6159 tests,
0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_88F_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD equals the expected value AND that list is empty: do NOT run the suite now.
The baseline is the previous RESULT's final counts; say so in the RESULT and show
the empty list. Otherwise: report the list, then run npx vitest run --reporter=dot and
npx tsc --noEmit once and record those counts as the baseline.

## Task 1 — Gate (nothing else starts until this passes)
a. Confirm every anchor in the Context section; list any that is off (file:line found).
b. Run the five builder test files named in Context, alone, on UNCHANGED code; record files / tests / failed.
c. Show, by grep output, that `recordTemplatePrintService.ts`, `staffPdfService.ts`,
   `documentsTemplatePrintService.ts` and `pdfTemplateRenderer.ts` do not import `certificateLayoutService`
   or `dataRecordLayoutService`, and do not write to Firestore (no setDoc / addDoc / updateDoc / runTransaction /
   writeBatch / deleteDoc). If any does, STOP and report.

## Task 2 — The preview panel (new file src/components/PdfTemplateBuilderPreviewPanel.tsx)
Props: the template object to render (the caller passes getCurrentTemplate()), and onClose.
By template.scope:
  - 'jobs': pick a job (getAllJobs(false); searchable by job number and customer; newest first). If
    templateUsesSingleEquipmentFields(template) and the job has 2+ items, also pick the instrument (default item 1).
    Render with pdfTemplateRenderer.renderTemplate(template, job, { showMissingDataAsNA: true,
    missingDataLabel: '-', selectedEquipmentIndex }) — the same options as TemplateBasedPdfPreviewModal :273-277.
  - 'staff': pick a user (getAllUsers()); load getRecordsForStaff(<that user's uid>); render with
    staffPdfService.generatePdfBlob(template, staff, records, { continueWithNA: true }).
  - 'documents': no picker; render with documentsTemplatePrintService.generatePdfBlob(template,
    { continueWithNA: true }).
  - 'calibrationRecords' / 'calibrationDataRecords': pick a job, then an item, then a record of that item
    (getRecordsForItem; voided records are not listed; label = certificate number, status, date; newest first).
    Render with recordTemplatePrintService.generatePdfBlob(template, record, { continueWithNA: true,
    document: scope === 'calibrationDataRecords' ? 'dataRecord' : 'certificate' }).
  - When a list is empty, show "No <jobs / staff / records> to preview with yet." (89B will add placeholders.)
Show the PDF in an iframe whose src is the blob URL + "#toolbar=0&navpanes=0". No Download / Print button.
Revoke the blob URL when a new PDF replaces it and on close. A render error is shown as text in the panel
(as TemplateBasedPdfPreviewModal does), never only logged. A "Preview" button renders for the current pick;
picks stay as chosen while the panel is open.
Read-only: the panel and everything it calls must write nothing.

## Task 3 — The button (src/components/PdfTemplateBuilderModal.tsx — targeted edit only)
Add a "Preview PDF" button in the header right group, before Save (:1015-1022). It opens the panel with
getCurrentTemplate() taken at the moment it is clicked (an unsaved template, P2). Disabled when !isReady or when
!isAssigned(template), with the title "Choose the module (Used by) first". The panel shows over the builder;
closing it returns to the builder with nothing changed (no save, no version, no "unsaved changes" state changed).
No other change to this file.

## Task 4 — Tests (new file src/components/__tests__/phase89aBuilderPreview.test.tsx)
Mock the services. At least:
  1. each of the five scopes calls its own render path (and only that one), with the right document value for the
     two record scopes;
  2. the template passed to the render path is the edited, unsaved one (change an element in the builder, click
     Preview PDF, assert the element's new value reached the render call), and no save / version function of the
     PDF template service is called;
  3. a record preview never calls certificateLayoutService / dataRecordLayoutService (spy on both);
  4. voided records are not offered;
  5. not-assigned template → button disabled with the title above;
  6. the iframe src ends with "#toolbar=0&navpanes=0" and the panel has no Download / Print button;
  7. a single-instrument template on a 2-item job offers the instrument choice; selectedEquipmentIndex follows it.

## Task 5 — Final checks
    npx vitest run --reporter=dot      (whole suite — always)
    npx tsc --noEmit                   (always)
    npm run build                      (required — an existing source file is edited and now imports a new one)
Read only each run's summary: test files / tests / failed, and the exit code.
If anything fails, list the failing files, run each alone once, and report both
results. Do not change them.

## Task 6 — Report
Write docs/PHASE_89A_RESULT.md containing: pre-work output with HEAD and the status line count; the baseline (run,
or carried from 88F with the empty change list); Task 1 a/b/c output; files created / changed with line counts and
the diff of PdfTemplateBuilderModal.tsx in full; the field names used for the picker labels (with file:line); test
counts before and after (new tests listed by name); tsc and build exit codes; git status --porcelain after, compared
with $env:TEMP\p89a_status_before.txt line by line, every new line explained; anything in this prompt that was wrong.

## Constraints
  - Touch ONLY: src/components/PdfTemplateBuilderModal.tsx (Task 3 edit only),
    src/components/PdfTemplateBuilderPreviewPanel.tsx (new), src/components/__tests__/phase89aBuilderPreview.test.tsx
    (new), docs/PHASE_89A_RESULT.md (new). Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies.
  - Do NOT write to Firestore or Storage in any way; do NOT call the layout services; do NOT reuse
    TemplateBasedRecordPdfGenerator, TemplateBasedPdfPreviewModal or useTemplatePdfWorkflow as components/hooks
    (importing the exported helper templateUsesSingleEquipmentFields is allowed).
  - Do NOT add placeholder / sample data (that is 89B), downloads, printing, or a missing-data dialog.
  - Work only in the local folder C:\Users\seela\Desktop\LIMS-New. Do not commit, stash, reset, switch branch,
    push, or use any GitHub/cloud copy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. RESULT verified by the planner: pre-work OK, Task 1 gate passed on unchanged code, new tests pass, whole suite
   0 failed (or only the known load timeouts, each passing alone), tsc 0, build 0, no existing test changed, git
   status difference = the files named in Constraints.
2. Planner Chrome check on the dev server (read-only; Save is never clicked; the tab is closed at the end without
   using the builder's Close button, which can open an "unsaved changes" confirm dialog):
   - open an existing template of each module that has one, move one box without saving, Preview PDF → the PDF
     shows the box in its new place, filled with the picked job / staff / record's data;
   - New template (not saved), set Used by, Preview PDF → it renders (P5);
   - a record certificate preview shows the DRAFT watermark for a draft record; the template's version count in
     the template list is unchanged after the checks.
