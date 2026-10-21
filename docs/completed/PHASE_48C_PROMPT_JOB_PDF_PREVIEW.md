# Phase 48C — Job PDF: saved data, chosen equipment, real dates, working Change Template

## Model and effort
**Claude Opus 5.5 · Effort: High**
These are edits to JobModal (3,900 lines, in daily use) and the Job PDF preview, which
have existing callers and tests. The failure mode is quiet: a PDF that shows other data
than the job really holds, or an old template after "Change Template". STOP if a change
would alter how a record-table is drawn, or what a Job save writes.

## Context for a fresh session
Previous: `docs/completed/PHASE_48B_RESULT.md` (Thai fonts and tables, closed
2026-10-07).

Owner's order for the PDF work:
- Stage 1: the PDF parts that do NOT touch the Recorder (this phase is part of it);
- Stage 2: the Recorder;
- Stage 3: the certificate-from-record seam.

**SEAM FREEZE (whole of Stage 1).** Do not change any of these:
- `pdfTemplateRenderer.renderTemplateWithContext`, `pdfDataResolver.validateTemplate`;
- `RecordTableElement`;
- `pdfTemplateService.getAllTemplates` / `updateTemplate` signatures;
- `TemplateBasedRecordPdfGenerator` props;
- `renderRecordTable.ts`, `recordTemplatePrintService.ts`, `templateIdRename.ts`.

**Owner decisions (2026-10-07):**
- D1. The Job PDF prints the SAVED job only. If the form has unsaved changes, tell the
  user to save first and do not open the preview.
- D2. Some Job templates cover the whole job, and some are one-per-instrument. When a
  template uses single-instrument fields and the job has more than one instrument,
  the user must be able to choose which instrument is printed.
- D3. Dates in PDFs default to DD/MM/YYYY, Gregorian year, e.g. 07/10/2026, on every
  computer regardless of its language.

Verified facts (read 2026-10-07 with the 48A and 48B changes in the tree, uncommitted;
locate by CONTENT, report actual lines):
1. `src/components/JobModal.tsx`
   - `getJobForPreview` (:606-655) builds the PDF's job from the FORM, so unsaved
     edits are printed.
   - It omits `receivedDate`, `completedDate` and `expectedFinishDate`, so those are
     always blank in the PDF. The PDF data does map them, at
     `pdfTemplateRenderer.ts:3440-3444` (`prepareJobDataForPdf`).
   - It sets `updatedAt: new Date()` on every call, so the preview's validation cache
     key (`jobRevisionMs`) never matches.
   - The preview is mounted at :1877-1883 with `job={getJobForPreview()}` and no
     `selectedEquipmentIndex`.
   - The PDF button (:1803-1810) shows only when `currentJob` exists, i.e. a saved
     job.
   - After a Save, `refreshJobData` (:1416) reloads `currentJob` from Firestore.
     `formFilledForRef` (:193) records which job the form was filled from; a refresh
     does not refill the form (Phase 46D).
   - There is no unsaved-changes tracking in JobModal today.
   - An existing pattern for "save first": `setError('Save the job first before
     generating a certificate number.')` (:1213).
2. `src/components/TemplateBasedPdfPreviewModal.tsx`
   - Auto-generation (:275-296) is skipped while `previewUrl` is set.
   - `handleTemplateSelect` (:141-174) does not clear `previewUrl`. So after "Change
     Template" (:436-442), the preview and "Download PDF" (:319-328) still show the OLD
     template.
   - `generateAndShowPreview` (:178-209) catches every render error, logs it and
     returns null. The error block (:382-395) reads `error` from
     `useTemplatePdfGeneration`, which this path never sets, so a failed PDF shows
     "No preview available" with no reason.
   - A `selectedEquipmentIndex` prop already exists (:34). It is passed to
     `validateTemplate` and to `renderTemplate` (:153, :193-197, :228, :234), and it
     is part of the single-flight key (:184-189).
3. `src/services/pdfDataResolver.ts:255-283`
   - `equipment.<field>`, `certificate.number` and `certificate.date` resolve from the
     instrument at `equipmentIndex`, defaulting to 0.
   - `equipment.list` and `equipment.count` (:245-252) are whole-job keys.
   - The renderer passes `options.selectedEquipmentIndex` for text (:889) and image
     (:971) data sources.
4. Dates: `src/services/pdfTemplateRenderer.ts`
   - `resolveTextElementContent` formats a value as a date ONLY when its type is
     'date' AND `element.dateFormat` is set (:897). Otherwise it prints
     `String(value)` (:920). That gives `2026-10-06`, or for a Date object
     `Tue Oct 06 2026 14:03:00 GMT+0700 (…)`.
   - The builder displays `textEl.dateFormat || 'DD/MM/YYYY'`
     (`ElementPropertiesPanel.tsx:740`). So an untouched date element looks set to
     DD/MM/YYYY but saves no format.
   - `formatDate(value, format)` (:690-730) handles Firestore Timestamps, Dates and
     strings, and the DD, MM and YYYY tokens.
   - The documents table's Effective Date uses `formatDate(…, undefined)`, i.e.
     `formatDateForDisplay` with the computer's locale. Existing test
     `pdfTemplateRenderer.test.ts:353` requires it to match the web display. It is NOT
     part of this phase.
5. Existing tests: `src/components/__tests__/TemplateBasedPdfPreviewModal.test.tsx`
   (2 tests: one render per template select, and single-flight under StrictMode).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_48C_PROMPT_JOB_PDF_PREVIEW.md — this file
  - src/components/TemplateBasedPdfPreviewModal.tsx (whole)
  - src/components/JobModal.tsx: ONLY :160-200, :360-400, :590-660, :1200-1220,
    :1400-1420, :1795-1890 (anchors from fact 1; find the form-fill effect that sets
    formFilledForRef and read it too)
  - src/services/pdfTemplateRenderer.ts: ONLY :686-735 (formatDate) and :872-930
    (resolveTextElementContent)
  - src/services/pdfDataResolver.ts :240-285 (read only, do not edit)
  - src/components/__tests__/TemplateBasedPdfPreviewModal.test.tsx

## STOP GATE — FIRST, BEFORE ANYTHING ELSE
This prompt runs ONLY in Claude Code on the owner's own PC, in
C:\Users\seela\Desktop\LIMS-New. A cloud/web session or a fresh clone from GitHub is
the WRONG copy.
STOP at once, change nothing, and reply only "Wrong copy — run this in Claude Code on
the PC folder C:\Users\seela\Desktop\LIMS-New" if ANY of these is true:
  - the working directory is not C:\Users\seela\Desktop\LIMS-New
  - `git merge-base --is-ancestor 53d04b2 HEAD` fails (HEAD may be 53d04b2 or a later
    commit by the owner; either is fine)
  - docs/completed/PHASE_48B_RESULT.md is missing
  - public/fonts/Sarabun-Regular.ttf is missing
NEVER suggest, ask for or run: commit, push, pull, clone, stash, checkout/switch of a
branch, `git rm`, or moving the work to a cloud/remote session. The owner commits
himself. Uncommitted changes in the tree are expected; leave them alone.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    git log --oneline -3
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup.

## Task 1 — Baseline
`npm test`, `npx tsc --noEmit`, `npm run build`. Expected 112 files / 2220 tests, all
clean. Else STOP.

## Task 2 — The PDF prints the saved job (D1)
In JobModal:
  a. Pass the SAVED job (`currentJob`) to TemplateBasedPdfPreviewModal instead of
     `getJobForPreview()`. This also brings the received, completed and expected
     finish dates into the PDF.
  b. Unsaved-changes check:
     - Keep a snapshot of the form as last filled from the saved job or as last
       saved: a serialisation of what `getJobForPreview()` returns, leaving out
       `createdAt` and `updatedAt`.
     - Take the snapshot after the form is filled from a job, and after a successful
       Save of an existing job. Take it once React has applied the filled values.
     - When the PDF button is clicked and the current form differs from the snapshot,
       call `setError('Save the job first. The PDF shows the saved job only.')` and
       do not open the preview. Otherwise open it as now.
     - A job opened and not edited must NEVER trigger this message. If any
       effect changes the form after the fill, take the snapshot after it.
  c. Put the comparison in one small exported pure function so it can be tested.
     Nothing else in JobModal changes: not the save, not the form, not the other
     buttons.
  d. If `getJobForPreview` has no other caller after this, keep it, since the
     snapshot uses it. Do not delete it.

## Task 3 — Choosing the instrument (D2)
In TemplateBasedPdfPreviewModal:
  a. Add one exported pure function `templateUsesSingleEquipmentFields(template)`.
     It returns true when any element on any page has a `dataSource.key` that starts
     with `equipment.` (except `equipment.list` and `equipment.count`) or `equipment[`,
     or that equals `certificate.number` or `certificate.date`.
  b. When that is true AND the job has more than one instrument, show an "Instrument"
     select beside the action buttons. Each option reads
     "Item N – <name> (S/N <serialNumber>)", leaving out empty parts. Item 1 is the
     default. Changing the select regenerates the preview for that instrument.
  c. Keep the chosen index in modal state. Use it in place of the
     `selectedEquipmentIndex` prop wherever the prop is used today; the prop, when
     given, is the initial value. Reset it to item 1 when the modal closes.
  d. A whole-job template, or a job with one instrument, shows no select and behaves
     exactly as now.

## Task 4 — Change Template and errors
In TemplateBasedPdfPreviewModal:
  a. Selecting a different template, or a different instrument, discards the current
     preview: revoke and clear `previewUrl`, and clear the validation cache. A new
     preview is then generated, so the preview and Download always match the template
     and instrument shown.
  b. When rendering fails, show the error's message in the existing error block, with
     its Retry button. For example, the 48B message "Thai font could not be loaded…"
     must be shown. Clear that message when a new generation starts. Keep the
     single-flight and epoch guards as they are.
  c. Download file name: unchanged when no instrument select is shown. When it is
     shown, add `-item<N>` before `.pdf`.

## Task 5 — Dates default to DD/MM/YYYY (D3)
In `resolveTextElementContent` only:
  - A resolved value is a date when ANY of these is true:
    - its data source type is 'date' (declared or discovered, as now);
    - it is a Date;
    - it has `toDate()` (Firestore Timestamp);
    - it is a string that is exactly an ISO date or date-time
      (/^\d{4}-\d{2}-\d{2}(T[\d:.]+(Z|[+-]\d{2}:?\d{2})?)?$/).
  - Format such a value with `this.formatDate(value, element.dateFormat || 'DD/MM/YYYY')`.
    An element with an explicit dateFormat keeps it. An empty value stays empty.
  - Do not change formatDate, formatDateForDisplay, the documents table, or the
    tables' date columns.

## Task 6 — Proof
NEW tests (no existing test modified):
  - The unsaved-changes function: same form → false; one field changed → true;
    only createdAt/updatedAt different → false.
  - JobModal, if it can be rendered in a test with the existing mocking pattern of
    JobModalCertificateNumberGenerateControl.test.tsx:
    - a saved job opened and not edited → the PDF button opens the preview;
    - after editing the title → the message is shown and the preview stays closed.
    If JobModal cannot reasonably be rendered in a test, say so in the report.
  - `templateUsesSingleEquipmentFields`:
    - equipment.serialNumber, certificate.number and `equipment[1].model` → true;
    - only equipment.list, equipment.count and job fields → false.
  - Preview modal:
    - a job with 3 instruments and a single-instrument template → the select is shown,
      and choosing item 2 calls renderTemplate with selectedEquipmentIndex 1;
    - a whole-job template → no select;
    - Change Template to a second template → renderTemplate is called with the second
      template, and the iframe src changes;
    - renderTemplate rejects with Error('X') → 'X' is shown with Retry.
  - Dates, through renderTemplate:
    - a date-typed text element with no dateFormat and value '2026-10-06' → '06/10/2026';
    - a Date value → DD/MM/YYYY;
    - an explicit 'DD MMM YYYY' is kept;
    - a non-date string such as 'Lab 2026-10' is unchanged.
Run `npm test`, `npx tsc --noEmit`, `npm run build`. All clean.
If an existing test fails, STOP and report it. Do not edit the test.

## Task 7 — Report
docs/PHASE_48C_RESULT.md:
  - stop gate and pre-work;
  - full diff;
  - test counts before/after, tsc and build;
  - where the snapshot is taken in JobModal, and why that point comes after every
    effect that changes the form;
  - confirmation that `git diff --stat` on renderRecordTable.ts,
    recordTemplatePrintService.ts, templateIdRename.ts and pdfDataResolver.ts is empty;
  - anything in this prompt that proved wrong;
  - owner deploy: hosting only (`npm run build`, `firebase deploy --only hosting`),
    then reload LIMS tabs;
  - owner checks:
    (a) open a saved job, do not edit, click the PDF button → the preview opens;
    (b) change the job title without saving, click the PDF button → "Save the job
        first…" and no preview; Save, click again → the preview shows the new title;
    (c) a job with a received / completed date → those dates print as DD/MM/YYYY;
    (d) a job with 2+ instruments and a one-per-instrument template → choose item 2 →
        its S/N and certificate number print;
    (e) Change Template → the preview and the downloaded file use the new template;
    (f) a whole-job template → no instrument select, same as before.

## Constraints
  - Touch ONLY:
    - src/components/JobModal.tsx (the PDF button, the preview mount, and the snapshot);
    - src/components/TemplateBasedPdfPreviewModal.tsx;
    - src/services/pdfTemplateRenderer.ts, ONLY `resolveTextElementContent`;
    - new test files, docs/PHASE_48C_RESULT.md.
  - SEAM FREEZE above. Do not touch pdfDataResolver.ts, the useTemplatePdfGeneration
    hook, TemplateSelectorModal, the save path of JobModal, Firestore rules or data.
  - Do NOT add dependencies. Do NOT modify existing tests.
  - Do NOT deploy, commit or push.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_48C_RESULT.md` shows tests, tsc and the build clean, only the listed files
   changed, and no seam-freeze file in the diff.
2. On the dev server or after the hosting deploy, owner checks (a)–(f) pass. Preview only;
   do not save over a real template, and edit only a test job for check (b).
