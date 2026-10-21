# Phase 50E — Reference Standards table and signature blocks on the certificate

## Model and effort
**Claude Opus 5 · Effort: High**
Edits to files with existing callers and tests (sign-off flow, PDF renderer, builder). The hard part is
adding a new PDF element type without missing one of the switches over element types, and keeping the
sign-off change from breaking existing tests. Stop (do not work around) if: a fact below is wrong; the
signature image does not print in the Task 1 probe; or an existing test would have to change.

## Context for a fresh session
Governing: ADR-017 (report blocks, D9), `docs/PHASE_50_STATUS.md`, `docs/completed/PHASE_50A_RESULT.md`
§4b c and e (standards list and signatures), `docs/completed/PHASE_50D3B_RESULT.md` (last phase).
Baseline after 50D3B: tests 184 files / 3387, `tsc` 0.

Verified by the planner on 2026-10-16 (sizes in bytes; locate every block by its CONTENT and report the
line numbers you actually find):
- `src/types/index.ts` (69,902): `DigitalSignature { signatureData; signerName; signedDate }` ~:186-190;
  `CalibrationRecord.reviewerSignature` ~:1420, `approverSignature` ~:1424. `User.position?: string` ~:53.
- `src/pages/RecordEntryPage.tsx` (81,363): `signerDisplayName` ~:870; `reviewGateReason` /
  `approveGateReason` ~:875-876 shown on the buttons ~:1603-1624; `handleReview` / `handleApprove`
  ~:975-1000; the two `<RecordSignOffModal>` ~:1673-1690. `currentUser` is the app `User` (has `position`).
- `src/modules/recorder/components/RecordSignOffModal.tsx` (3,475): `onConfirm({ ...signature, signerName })` ~:75.
- `src/services/calibrationRecordService.ts` (88,797): `reviewRecord` ~:1671, `approveRecord` ~:1700 write
  the signature object as given. `firestore.rules` ~:387 / ~:404 restrict only WHICH fields change, not
  the signature's contents — no rules change is needed.
- `src/services/certificateStandards.ts` (6,081): `certificateStandardsList(record)` ~:140-156 returns
  `{ name, calibratedRange, serialNumber, dueDate?, traceability }[]`, thermometer first, "-" for blanks.
  No PDF caller yet. `buildDraftPreview` (~:1611) fills `standardSnapshots` and `environmentInstrument`.
- `src/services/recordTemplatePrintService.ts` (6,553): the print context is `{ record, recordTemplate,
  conversionRules, company, footer }` (~:63-106), so a data key `record.<path>` reaches the record.
- `src/services/pdfTemplateRenderer.ts` (160,105): `renderElement` switch with `assertNever` ~:660-696;
  image element accepts a `DigitalSignature` object (`signatureData`) ~:1035-1065 — never tested (50A);
  `MISSING_DATA_LABEL = '-'` ~:93, used ~:956 (text), ~:1012 and ~:1105.
- `src/services/pdfDataResolver.ts`: `validateTemplate` ~:517; 50D2B certificate-text check ~:534-544.
- `src/modules/pdf-template-builder/types.ts` (21,516): `PdfElementType` ~:9-20; `assertNever` in
  `models/PdfElement.ts` ~:269 and ~:414. `'record-table'` also appears in `PdfTemplateBuilderModal.tsx`,
  `addPanelCatalog.ts`, `ElementPropertiesPanel.tsx`, `PdfTemplateBuilderCanvas.tsx`, `templateIdRename.ts`.
- `src/modules/pdf-template-builder/addPanelCatalog.ts` (9,165): category `record` "Calibration Record"
  ~:174-181 holds Record Table and Certificate Text.
- Tests that touch sign-off: `RecordSignOffModal.test.tsx`, `phase50d2CertificateTextScreens.test.tsx`,
  `calibrationRecordService.test.ts`, `phase50d2CertificateText.test.ts`, `phase50d3FreeRemark.test.ts`.

The problem: a certificate cannot print its Reference Standards table (no element exists) and the two
signature blocks cannot print a title, because the signer's position is not stored.

Owner decisions (2026-10-16):
- Signature blocks = reviewer and approver: signature image, name, position, signing date DD/MM/YYYY.
- Position = the signer's `Position` in User Management, frozen at the moment of signing.
- No Mr./Ms. prefix — the name as stored.
- Position blank → that person cannot Review/Approve; the button explains why.
- Reference Standards: at most 6 lines (as the Excel A66:A71). More than 6 → refuse to print, with the reason.
- Columns and headers as Excel A65:Q65: "Standard Name", "Calibrated Range", "Serial Number", "Due Date",
  "Traceability". Due date DD/MM/YYYY. Unused lines stay empty.
- Agreed defaults: in a preview, a signer who has not signed yet prints blank and is NOT reported as missing
  data; records signed before this phase print the position blank.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_50E_PROMPT_STANDARDS_AND_SIGNATURES.md — this file (the facts and decisions above)
  - src/services/certificateStandards.ts — the lines to print
  - src/services/pdfTemplateRenderer.ts — renderElement, image rendering, text missing-data label, formatDate
  - src/services/pdfDataResolver.ts — validateTemplate
  - src/modules/pdf-template-builder/types.ts, models/PdfElement.ts, addPanelCatalog.ts — element types
  - src/pages/RecordEntryPage.tsx, src/modules/recorder/components/RecordSignOffModal.tsx — sign-off
  - src/services/calibrationRecordService.ts — reviewRecord / approveRecord only
Do not survey anything else. Work ONLY in the local folder C:\Users\seela\Desktop\LIMS-New. Never use
GitHub or any cloud copy. Do not commit and do not ask the owner to commit.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui (with uncommitted work — that is normal).
Run `npm test` and `npx tsc --noEmit` and record the baseline (expected 184 files / 3387 tests, tsc 0).

## Task 1 — Gate (nothing else starts until this is reported)
1a. List EVERY place in src/ (tests excluded) that switches or maps over PDF element types
    (`grep -rn "'record-table'" src --include=*.ts --include=*.tsx` plus every `assertNever`). Each one
    must get a `'standards-table'` entry in Task 4. Report the list with file:line.
1b. Write a probe test (new file, it stays as a test): render a one-page record PDF through
    `recordTemplatePrintService.generatePdfBlob` (or `pdfTemplateRenderer.renderTemplateWithContext` with a
    context shaped as `prepareRecordDataContext` returns) containing an image element with data key
    `record.approverSignature` and a fixture record whose `approverSignature.signatureData` is a small PNG
    data URL. Prove the image is drawn (e.g. jsPDF `addImage` called with that data). Also a text element
    with key `record.approverSignature.signedDate` must print DD/MM/YYYY.
    If either fails → STOP and report; do not fix the renderer in this phase.
1c. Find which existing tests call reviewRecord/approveRecord or render RecordSignOffModal / the Review and
    Approve buttons with a signer whose position is blank or absent. Report the list. These decide Task 2's
    service guard (below).

## Task 2 — Freeze the position at signing; no position, no signature
- `DigitalSignature`: add optional `signerPosition?: string` with a doc comment (Phase 50E: record sign-off
  only; Job signatures do not set it).
- RecordEntryPage: `signerPosition = currentUser?.position?.trim() ?? ''`. When blank, Review and Approve are
  disabled with the reason "Your Position is blank in User Management. Ask an admin to fill it in, then
  sign." shown the same way as `reviewGateReason` / `approveGateReason`. Pass it to RecordSignOffModal.
- RecordSignOffModal: new OPTIONAL prop `signerPosition`; show it under the name; include it in
  `onConfirm({ ...signature, signerName, signerPosition })`.
- Service guard in reviewRecord / approveRecord (refuse a blank `signerPosition` with the same sentence):
  add it ONLY if Task 1c found that no existing test would fail. If any would, leave the service unchanged,
  keep the screen guard only, and list the tests in the RESULT so the planner can decide.

## Task 3 — Signature items in the builder (no new element type)
- Add panel → "Calibration Record": add eight items, each building an EXISTING element with a fixed data
  key: "Reviewer Signature" (image, `record.reviewerSignature`), "Reviewer Name"
  (`record.reviewerSignature.signerName`), "Reviewer Position" (`…signerPosition`), "Reviewer Signed Date"
  (`…signedDate`), and the same four for Approver (`record.approverSignature…`). Text items use the
  Certificate Text item's size/font defaults; image default 120 × 40 pt, keep aspect.
- Not-yet-signed rule: a data key starting `record.reviewerSignature` or `record.approverSignature` is never
  reported by `validateTemplate`, and when it has no value it prints NOTHING (not "-", also with Continue).
  Implement this in one small helper used by both validateTemplate and the renderer's text/image paths.

## Task 4 — Standards Table element
- New `PdfElementType` `'standards-table'` (`StandardsTableElement`: position/size, `fontSize` default 9).
  Add it to every place listed in Task 1a.
- Renderer in a new file `src/services/pdf-renderers/renderStandardsTable.ts`, called from renderElement:
  reads `certificateStandardsList(context.record)`; no `record` in the context → draws nothing.
  Layout: 7 equal rows filling the element's height (header + 6 lines), 5 columns at 28/20/18/16/18 % of the
  width, thin borders, header bold. Headers exactly as the Excel (see decisions). Due date via the renderer's
  DD/MM/YYYY date formatter; absent → "-". One line per cell, no wrapping; text wider than its column is
  drawn smaller in 0.5 pt steps down to 6 pt, then clipped. Every cell's font chosen from its real text
  (Thai → Sarabun) through the same helper text elements use.
- More than 6 lines → throw an Error "This record lists <n> reference standards; the certificate has room
  for 6." through the same path 50D1's "No page of this PDF template applies to this record." takes to the
  screen (confirm and report that path).
- Builder: canvas draws the header row and 6 empty rows; Add → Calibration Record → "Reference Standards";
  Properties shows Font size only (plus the common position/size controls). Layer name "Reference Standards".
- Pagination: the element is fixed-size and never splits; it is not a dynamic (sub-page) element.

## Task 5 — Tests (new files only)
At least: the Task 1b probe; position frozen into both signatures; blank position disables both buttons
with the sentence; old signature without signerPosition prints blank; unsigned reviewer/approver prints
nothing and is not in validateTemplate's list; standards table with thermometer + 2 load cells → 3 lines in
order, blank fields "-", due date DD/MM/YYYY, 4 empty lines; 7 standards → the error; a Job (non-record)
PDF with the element draws nothing; Thai name in a cell uses Sarabun; Add panel builds the nine new items.

## Task 6 — Report
Write docs/PHASE_50E_RESULT.md containing: pre-work output; Task 1a list; Task 1b result; Task 1c list and
whether the service guard was added; every file touched with what changed; test counts and tsc before and
after; anything in this prompt that proved wrong; open items. Update docs/PHASE_50_STATUS.md: a 50E row
under "Done", the owner decisions above under "Owner decisions for 50E", and "Current" (nothing in flight).
Do not move this phase's files; the planner moves them after verification.

## Constraints
  - Touch ONLY the files named above, the new renderer file, new test files, and the places listed in
    Task 1a. Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT upgrade Handsontable.
  - Do NOT change firestore.rules, Job signatures, Job PDFs, the record status gate (50F), or the
    "Calibrated by" technician block. Do NOT add a Mr./Ms. prefix.
  - Do NOT commit, push, or work on any GitHub/cloud copy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `npm test` passes with more tests than 3387 and no existing test changed; `tsc` 0.
2. PDF builder → Add → Calibration Record shows "Reference Standards" and the eight Reviewer/Approver items.
3. A user with a blank Position sees Review/Approve greyed with the sentence; after an admin fills Position,
   signing works and the record's DRAFT preview shows the reviewer's name, position and date.
