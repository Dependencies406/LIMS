# Phase 54B — Data record PDF: module, button, watermark, layout lock

## Model and effort
**Claude Opus 5.5 · Effort: High**
Edits to files that already have callers and tests: the certificate print path, its layout lock, firestore.rules and the version-reset check. The risk is silent. The certificate must keep behaving exactly as today, byte for byte. The new document needs its own lock, so a certificate lock never decides a data-record print, and the reverse never happens either. Task 1 is a read-only gate.
**STOP rather than work around it** if:
- any existing test needs a change other than the one kind the owner pre-approved (see Constraints);
- reusing the certificate lock code would change any certificate message, status rule or rules text;
- any fact below turns out wrong.

## Context for a fresh session
Series: Phase 54 = a backup PDF of the data record and calculation tables (Excel RawData + RelErr + UncBudget), signed by the record's Reviewer. The user downloads it and keeps it in the lab's folder; LIMS does not store it.
- 54A (closed): "Recorded by" = `contextSnapshot.job.assignedStaffName`, frozen at commit. See `docs/completed/PHASE_54A_RESULT.md` §12: 215 files / 3699 tests, tsc 0.
- 54B (this): the module, the button, the watermark and the layout lock.
- 54C (next): the Force template script.

The patterns copied here are Phase 50G2 (lock) and 50G3 (reset refusal): `docs/completed/PHASE_50G2_RESULT.md` and `docs/completed/PHASE_50G3_RESULT.md`.

**Owner decisions (2026-10-20):**
1. Signed by the record's existing Reviewer, with the signature image. There is no new sign-off step. The existing `record.reviewerSignature…` keys already serve this (`src/modules/pdf-template-builder/addPanelCatalog.ts:211`).
2. Watermark "DRAFT" until Reviewed:
   - Draft and Committed print with "DRAFT". Draft prints as the evaluated preview, like the certificate.
   - Reviewed and Approved print clean.
   - Superseded prints "SUPERSEDED — SEE REVISION".
   - Voided never prints.
3. Layout lock and the Admin "Change layout" work the same as the certificate, with one difference: the lock happens at the first final print, and final here means **Reviewed**, Approved or Superseded.
4. Every PDF template belongs to exactly one module. New module label: **"Calibration data record (Record)"**. Buttons: **"Preview Data Record (Draft)"** for a draft and **"Print Data Record"** for every other printable status.
5. Pre-approved test change, one kind only: existing tests that pin the list of PDF modules may gain the new module's line. No other change to their meaning.
6. No real record was committed before 54A, so a blank "Recorded by" needs no special handling. The existing missing-data warning is enough.

**Planner's derivations (not owner questions):**
- The lock is stored in its own collections, `dataRecordLayouts` and `dataRecordLayoutEvents`. These have the same shape and the same rules as the certificate's, with the statuses `['reviewed','approved','superseded']`.
- Reviewed can only go to Approved, Superseded or Voided (firestore.rules:381-412), so a lock taken at Reviewed never needs undoing.
- The Admin version reset (50G3) must also refuse a template that is named in any `dataRecordLayoutEvents` line.

Verified facts (planner read them 2026-10-20 from C:\Users\seela\Desktop\LIMS-New; re-check each):

**Template modules and scope**
- `src/modules/pdf-template-builder/types.ts:571` `PdfTemplateScope` = `'jobs' | 'customers' | 'documents' | 'global' | 'staff' | 'equipment' | 'calibrationRecords'`.
- `CertificateLayout` is at `:637` and `CertificateLayoutEvent` at `:652`.
- `src/modules/pdf-template-builder/templateModules.ts:8` has `TemplateModuleScope`, and `:11-16` has `TEMPLATE_MODULES`, which holds four entries.
- Readers of `TEMPLATE_MODULES`: `PdfTemplateBuilderModal.tsx:13,954` and `PdfTemplateManagerModal.tsx:15,18,231`.
- `src/components/TemplateSelectorModal.tsx:60-62` shows templates whose scope matches, or is global, or is blank.

**Certificate layout lock**
- `src/services/certificateLayoutService.ts` (6,650 bytes) uses the collections `certificateLayouts` and `certificateLayoutEvents` (`:27-28`).
- `FINAL_STATUSES = ['approved','superseded']` (`:30`) is checked at `:69`.
- The singleton is exported at `:165`.
- The error texts say "certificate".

**Print service and workflow hook**
- `src/services/recordTemplatePrintService.ts` (6,927 bytes) has `WATERMARK_BY_STATUS` at `:39`, `validateTemplate` at `:117` and `generatePdfBlob` at `:124`. The watermark is applied at `:137`.
- `src/hooks/useTemplatePdfWorkflow.ts` (7,221 bytes): record mode calls `generatePdfBlob` at `:60-62` and `validateTemplate` at `:95-97`.

**Generator component** — `src/components/TemplateBasedRecordPdfGenerator.tsx` (16,791 bytes):
- `isFinal` at `:90`, and the `scope: 'calibrationRecords'` hook call at `:103`.
- The lock calls `certificateLayoutService` at `:108-109`, `:135`, `:174` and `:232`.
- `scope="calibrationRecords"` appears at `:290` and `:301`, and `initialScope` at `:412`.
- Every user-visible "certificate" text: `:119`, `:145`, `:151`, `:180`, `:219`, `:224`, `:228`, `:235`, `:238`, `:260-261`, `:268`, `:323` (Modal title), `:329`, `:344` (iframe title), `:356` (download names), `:387`, `:402`. `data-testid="certificate-layout"` at `:266`.

**Record page** — `src/pages/RecordEntryPage.tsx` (83,058 bytes):
- `:1679-1693` holds the one generator, shown for every status except voided, with the voided span at `:1692`.
- Eight test files mock the generator as a whole (grep `vi.mock(...TemplateBasedRecordPdfGenerator`).

**Version reset** — `src/services/pdfTemplateService.ts` (16,690 bytes): `CERTIFICATE_LAYOUT_EVENTS_COLLECTION` at `:32`. `resetVersions` at `:326` queries it by `templateId` and by `fromTemplateId` at `:327-334`.

**firestore.rules** (49,018 bytes):
- The `certificateLayouts` and `certificateLayoutEvents` blocks are at `:471-492`, followed by `recordNumberCounters` at `:497`.
- `src/services/__tests__/firestoreRulesCertificateLayouts.phase50g2.test.ts:78-92` requires the following:
  - only comments may sit between the records block and those two blocks;
  - the next block after `certificateLayoutEvents` must be `recordNumberCounters`;
  - the records block keeps its SHA-256 (`:104-107`).
- Therefore the new blocks go **directly after the `recordNumberCounters` block**, and nowhere else.

**Tests that pin the module list (pre-approved kind):**
- `src/modules/pdf-template-builder/__tests__/templateModules.test.ts:9-22`
- `src/components/__tests__/PdfTemplateBuilderModal.phase48f.test.tsx:103`
- `src/components/__tests__/PdfTemplateManagerModal.phase48f.test.tsx:79`, and possibly `:94` (`toHaveLength(4)`). Unverified whether `:94` counts modules or templates; Task 1 decides.

The problem: a record can print only its certificate. There is no way to print the data record that the reviewer signed.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_54B_PROMPT_DATA_RECORD_PDF.md — this file (the Context section holds the map; do not re-survey)
  - src/services/certificateLayoutService.ts — whole file (the lock to reuse)
  - src/components/TemplateBasedRecordPdfGenerator.tsx — whole file (the component to reuse)
  - src/services/recordTemplatePrintService.ts — :30-50, :115-153
  - src/hooks/useTemplatePdfWorkflow.ts — :1-105
  - src/services/pdfTemplateService.ts — :25-35, :318-340
  - src/modules/pdf-template-builder/templateModules.ts — whole file
  - src/modules/pdf-template-builder/types.ts — :565-575, :630-670
  - src/pages/RecordEntryPage.tsx — :1655-1695
  - firestore.rules — :466-502
  - src/services/__tests__/firestoreRulesCertificateLayouts.phase50g2.test.ts — whole file

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui. Work ONLY in C:\Users\seela\Desktop\LIMS-New.
Never use GitHub or a cloud copy. Do not commit, and do not ask for a commit or a clean tree.
Baseline: npm.cmd test (expected 215 files / 3699 tests) and npx.cmd tsc --noEmit. Record both.

## Task 1 — Gate (read only; nothing else starts until this is reported)
Answer each with file:line evidence:
  a. Confirm or correct every anchor and file size in the Context section.
  b. The 8 test files that mock TemplateBasedRecordPdfGenerator: once RecordEntryPage renders TWO
     generators, does any of them break (e.g. a unique getByTestId / getByText on what the mock
     renders)? List each file with yes/no and the line.
  c. Every existing test that would fail once TEMPLATE_MODULES gains a fifth entry, with the line.
     For each, say whether the fix is ONLY adding the new module's line/count (pre-approved) or not.
     Settle PdfTemplateManagerModal.phase48f.test.tsx:94.
  d. Every existing test that pins certificateLayoutService's collection names, error texts or
     FINAL_STATUSES, or resetVersions' queries (e.g. phase50g2CertificateLayout.test.ts,
     phase50g3*.test.ts). Will the planned refactor keep each one passing unchanged?
  e. Does any firestore.rules block (pdfTemplateVersions / pdfTemplates) read certificateLayoutEvents
     for the reset? If yes, quote it — the data-record events need the same treatment.
  f. Is there any reader of PdfTemplateScope that switches over every value (exhaustive switch or
     Record<PdfTemplateScope, …>) that a new scope value would break? List them.
STOP and write docs/PHASE_54B_RESULT.md, then wait for the owner, if any test in (b), (c) or (d)
needs a change other than the pre-approved kind, or (e)/(f) shows something this prompt did not plan.

## Task 2 — Scope and module
  - types.ts: add 'calibrationDataRecords' to PdfTemplateScope.
  - templateModules.ts: add it to TemplateModuleScope and, LAST in TEMPLATE_MODULES,
    { value: 'calibrationDataRecords', label: 'Calibration data record (Record)' }. Update the
    "four" comments to five.
  - Pre-approved tests (Task 1c): add the new line only, each with the comment
    "Phase 54B (owner pre-approval 2026-10-20)".

## Task 3 — A second layout lock (certificateLayoutService.ts, types.ts)
  - Make the class configurable by: layouts collection, events collection, final statuses, and the
    document word used in its messages ("certificate" / "data record"). certificateLayoutService
    keeps today's values and EVERY message character-for-character.
  - Export a second instance, dataRecordLayoutService: collections 'dataRecordLayouts' and
    'dataRecordLayoutEvents', final statuses ['reviewed','approved','superseded'], word "data record".
  - Reuse CertificateLayout / CertificateLayoutEvent types as they are (add a doc comment saying they
    also describe the data-record lock). No new fields.
  - Export the events collection names so pdfTemplateService does not repeat the string.

## Task 4 — Watermark (recordTemplatePrintService.ts, useTemplatePdfWorkflow.ts)
  - Add an option document?: 'certificate' | 'dataRecord' (default 'certificate') to generatePdfBlob.
    'dataRecord' uses its own map: draft 'DRAFT', committed 'DRAFT', superseded
    'SUPERSEDED — SEE REVISION'; reviewed and approved none. Certificate map and behaviour unchanged.
    assertPrintable unchanged (voided refused for both).
  - useTemplatePdfWorkflow: pass the option through in record mode only; every other mode unchanged.

## Task 5 — The generator and the button
  - TemplateBasedRecordPdfGenerator: add prop document?: 'certificate' | 'dataRecord' (default
    'certificate'). For 'dataRecord':
      - scope 'calibrationDataRecords' in the hook, both pickers and the builder's initialScope;
      - dataRecordLayoutService for every lock call; isFinal = reviewed | approved | superseded;
      - every user-visible "certificate" text listed in Context (:119 … :402) says "data record"
        instead (button fallback "Preview Data Record (Draft)" / "Print Data Record"; "Data record
        layout:"; Modal and iframe title "Data Record Preview"; "… Press Print Data Record again.");
        data-testid "data-record-layout" instead of "certificate-layout";
      - download name `${record.recordNumber || record.id}-data-record.pdf`, draft
        `${record.id}-draft-data-record.pdf`;
      - the draft path (buildDraftPreview, amber issue box) works the same; its heading reads
        "Draft preview — not the reviewed data record."
    With document omitted, every rendered string, data-testid and call is exactly as today.
  - RecordEntryPage: inside the same `record.status !== 'voided'` branch, after the certificate
    generator, a second generator with document="dataRecord", the same getDraft, and a trigger
    button with the same classes labelled "Preview Data Record (Draft)" for a draft, otherwise
    "Print Data Record". Voided: unchanged (one span, no data-record button).

## Task 6 — Rules and the version reset
  - firestore.rules: two new top-level blocks DIRECTLY AFTER the recordNumberCounters block,
    match /dataRecordLayouts/{recordId} and match /dataRecordLayoutEvents/{eventId}. Copy the
    certificate blocks exactly (callerRole() character-for-character, same create/update/delete
    rules), changing only the status list to ['reviewed', 'approved', 'superseded'] and the comments.
    Nothing else in firestore.rules changes.
  - pdfTemplateService.resetVersions: also refuse, with the same RESET_REFUSED_USED message, when
    dataRecordLayoutEvents names the template as templateId or fromTemplateId.

## Task 7 — New tests (existing tests only as pre-approved)
  1. src/services/__tests__/phase54bDataRecordLayout.test.ts (same fake Firestore as the 50G2 test):
     - reviewed, approved and superseded records lock into dataRecordLayouts/Events; draft and
       committed are refused;
     - locking a data record writes nothing to certificateLayouts/Events, and the reverse;
     - an approved record can hold a certificate lock and a data-record lock to different templates;
     - changeLayout on the data-record lock: Admin-path behaviour as 50G2 (same refusal texts with
       "data record");
     - generatePdfBlob document 'dataRecord': watermark per status (draft/committed DRAFT, reviewed and
       approved none, superseded stamp); 'certificate' and omitted still watermark reviewed "DRAFT";
     - resetVersions refused when only dataRecordLayoutEvents names the template (either field).
  2. src/services/__tests__/firestoreRulesDataRecordLayouts.phase54b.test.ts (text test like 50G2):
     the two blocks exist once each, sit directly after recordNumberCounters, callerRole() matches
     the records block, the status lists are exactly ['reviewed', 'approved', 'superseded'], and
     each allow line equals the certificate block's line with only that list changed.
  3. src/components/__tests__/phase54bDataRecordScreens.test.tsx:
     - RecordEntryPage shows "Preview Data Record (Draft)" on a draft, "Print Data Record" on
       committed/reviewed/approved/superseded, and neither on voided; the certificate button unchanged;
     - the data-record picker offers only 'calibrationDataRecords' (and global/blank) templates, the
       certificate picker never offers a 'calibrationDataRecords' template;
     - a reviewed record's first data-record print locks before the preview opens; a second print
       uses the lock with no picker; the "Change layout" link shows for Admin only.
  Mutation check: break the data-record status list and the data-record watermark map in turn;
  report how many new tests fail; restore and prove identical with cmp.

## Task 8 — Status file, housekeeping and report
  - docs/PHASE_54_STATUS.md: 54B row → its outcome; note firestore.rules must be deployed with
    hosting.
  - Move into docs/completed/ any already-closed phase files still in the docs/ root (list them).
  - Write docs/PHASE_54B_RESULT.md containing: pre-work output; Task 1 answers; every file changed
    with lines; the firestore.rules diff in full; tests before and after (files / tests), tsc result;
    new tests with status; mutation check; every existing test changed and why it is the
    pre-approved kind; anything in this prompt found wrong; the owner screen check below in Thai.

## Constraints
  - Touch ONLY: src/modules/pdf-template-builder/types.ts, .../templateModules.ts,
    src/services/certificateLayoutService.ts, src/services/recordTemplatePrintService.ts,
    src/hooks/useTemplatePdfWorkflow.ts, src/components/TemplateBasedRecordPdfGenerator.tsx,
    src/pages/RecordEntryPage.tsx, src/services/pdfTemplateService.ts, firestore.rules, the three
    new test files, the pre-approved module-list test lines, docs/PHASE_54_STATUS.md,
    docs/PHASE_54B_RESULT.md, and the docs/completed/ moves. Anything else, stop and ask.
  - Existing tests: ONLY the pre-approved kind. Never change an assertion's meaning.
  - The certificate path must not change: same texts, same statuses, same collections, same rules text.
  - Do NOT add dependencies. Do NOT create or edit any PDF template, recorder template, the builder's
    Add panel, calibrationRecordService, Cloud Functions or storage.rules. No Force layout (that is 54C).
  - Do NOT deploy and do NOT commit.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_54B_RESULT.md` shows:
   - the new tests green;
   - the full suite above 3699 tests with nothing failing, and tsc 0;
   - only allowed files changed;
   - every existing-test change listed, and each one of the pre-approved kind;
   - the rules diff limited to the two new blocks.
2. Owner screen check, after deploying hosting **and** firestore.rules:
   - In PDF Templates, create a test template under the new module "Calibration data record (Record)".
     - The certificate picker does not list it.
     - The data-record picker lists only data-record templates.
   - On a Draft record, "Preview Data Record (Draft)" shows the PDF with DRAFT on every page.
   - On a Committed record, "Print Data Record" shows DRAFT.
   - On a Reviewed record, the first "Print Data Record" asks you to pick a template and shows the PDF without a watermark. Close it and press the button again: no picker this time, and a "Data record layout: … Version …" line shows under the button. Admin sees "Change layout".
   - "Print Certificate" on the same record behaves as before: DRAFT until Approved, and its own lock.
   - A Voided record has neither button.
