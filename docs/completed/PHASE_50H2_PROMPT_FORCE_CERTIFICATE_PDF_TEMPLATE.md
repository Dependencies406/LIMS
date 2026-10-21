# Phase 50H2 — Script that creates the Force certificate PDF template (as the Excel Report)

## Model and effort
**Claude Opus 5.5 · Effort: High**
The work is new files only: one admin script, one test and one `package.json` line. No app code changes. The hard part is that failures are silent. A wrong key, a clipped sentence or a misplaced label still produces a PDF, just a wrong certificate. So the proof is a test that prints the template with the golden Excel record and compares every printed string, page by page, with the Excel Report.
**STOP rather than work around it** if any of these happens:
- a data key in the tables below does not resolve on a committed record;
- a printed string differs from the Excel and the difference is not in the "Deliberate differences" list;
- getting a page right would need a change to any app file (renderer, builder, service, types);
- you would have to edit an existing test.

## Context for a fresh session
- Status and owner decisions: `docs/PHASE_50_STATUS.md` (sections "Owner decisions for 50H2A", "for 50H", "for 50E", "for 50D2B"). Previous phases: `docs/completed/PHASE_50H2A_RESULT.md`, `docs/completed/PHASE_50H1_RESULT.md` (the 13 sentence blocks, §5), `docs/completed/PHASE_50D1A_RESULT.md` (the script pattern this phase copies).
- The Excel: `docs/reference/FORCE_RECORD_FINAL.xlsm`, sheet **Report**. Its cell dump is `docs/reference/FORCE_RECORD_FINAL_CELLS.md`, lines 3528–4592 (the dump predates the four Excel fixes: use it for labels and static text; use `src/services/__tests__/fixtures/forceIso7500Excel.ts` for numbers).

Verified facts. The planner read these on 2026-10-19; locate each by its content if the line moved:
- Pattern to copy: `scripts/createDirectionTestPdfTemplate.ts` (320 lines). It covers report-only by default, `--apply` writes ONE `pdf_templates` document, never updates or deletes, stops if the name exists, reads direction ids from the recorder template by exact name, `buildPdfTemplateDocument` restates `pdfTemplateService.createTemplate`, and its test is `src/services/__tests__/phase50d1aDirectionTestPdfTemplate.test.ts` (fake db, fake jsPDF, `renderTemplateWithContext`). `package.json:16-17` holds the `import:template` and `create:test-pdf-template` lines.
- Element types: `src/modules/pdf-template-builder/types.ts`:
  - `PdfElementType` :11-23;
  - `PdfDirectionRule` :77, on pages and elements;
  - `TextElement` :82 (`font`, `fontSize`, `bold`, `align`, `staticText`, `dataSource`, `certificateText?: { blockId; directionId? }` :114);
  - `ImageElement` :143;
  - `RecordTableElement` :364 (`columns?: string[]` of `${sectionId}_${columnId}` keys :418, `headerRows` :451, `headerStyle`/`cellStyle`/`sectionHeaderStyle` with `font`);
  - `StandardsTableElement` :485 (`font` :492);
  - `PdfTemplateScope` 'calibrationRecords' :529.
- Factory: `createPdfElement` in `src/modules/pdf-template-builder/models/PdfElement.ts:28`; record-table :245, standards-table :267.
- A text element wraps inside its width only when it has a height > 0, and clips at that height (`pdfTemplateRenderer.ts:848-864`). Long sentences (REV, REM, ENV, the static paragraphs) need a tall enough box.
- Page numbers: only a text element bound to `page.counter` ("Page x of y") prints them. `template.pagePattern` is never read (STATUS, 50D1).
- Print context for a record: `{ record, recordTemplate, conversionRules, company, footer }`, built in `src/services/recordTemplatePrintService.ts:78-110`. `company.address` (`formatCompanyAddress`, one line joined with ", "), `company.phone`, `company.website`, `company.logo` (= `logoBase64` from Company settings, :106). The owner confirmed on 2026-10-19 that the logo prints on today's Job PDFs.
- Record keys: `record.contextSnapshot.job.{jobId, customerName, customerAddress, receivedDate}` and `record.contextSnapshot.item.{name, manufacturer, model, serialNumber, assetTag, accessories, machineLocation, certificateNumber, calibrationDate}` (`types/index.ts:1227-1256`); `record.approvedAt` (:1429).
- Signature keys (50E), from `addPanelCatalog.ts:57-78, 210-211`: image `record.reviewerSignature` / `record.approverSignature`, text `<key>.signerName`, `<key>.signerPosition`, `<key>.signedDate`. Image size 120 × 40 pt.
- The header rows of both tables are exactly the two in `docs/completed/PHASE_50H2A_PROMPT_RECORD_TABLE_HEADER_AND_FONT.md` ("The Excel headers this phase must be able to reproduce"). Results columns `M_PT, M_F1, M_F2, M_F3, M_F3R, M_K, M_REPU`. Classification columns `M_PT, M_QM, M_B, M_V, M_A, M_CLS`.
- Excel page breaks (sheet XML, rowBreaks): after rows 36, 72, 106, 160, 195. So: p1 rows 1–36, p2 37–72, p3 73–106, p4 107–160, p5 161–195, p6 196–248. Rows 1–2 (Request No. / Certificate No.) repeat on every page. Margins: left/right 0.39 in, top 0.98 in, bottom 0.39 in.
- Excel page header: left = logo; right = blank lines, then "178/57 Soi Buddhamonthon Sai 2 Soi 33," / "Salathammasop,Thawiwatthana, Bangkok 10170, Thailand" / "Tel.: +66 (0) 2 024 8471 | www.scsinstruments.co.th" / "Page &P of &N".
- Excel page footer, 8 pt: left = "Reproduction of this certificate, except in full, requires prior written approval from the laboratory." + new line + "Results relate only to the items calibrated."; right = "LAB-FM-CP-01-002 Rev.02 Eff. 10-03-2026".
- The page-2 class table (Report D53:O58, values from RelErr A15:F18):

| Class | q | b | v | f0 | a |
|---|---|---|---|---|---|
| 0.5 | ±0.5 | ±0.5 | ±0.75 | ±0.05 | 0.25 |
| 1 | ±1 | ±1 | ±1.5 | ±0.1 | 0.50 |
| 2 | ±2 | ±2 | ±3 | ±0.2 | 1.00 |
| 3 | ±3 | ±3 | ±4.5 | ±0.3 | 1.50 |

Headers: "Class of range" | "Maximum permissible value (%)" over q b v f0 | "Relative resolution (%)" over a.

Owner decisions for 50H2 (2026-10-19):
- Header **logo, address, phone and website are read from Company settings** (live). They are not typed into the template. The form number and footer text ARE typed fixed.
- "Received Date:" spelled correctly (the Excel says "Recieved").
- Everything in PHASE_50_STATUS "Owner decisions for 50H / 50H2A" stands: whole certificate in Sarabun; Fₙ/Fᵢ print as Fn/Fi; Run 3′ column printed, "-" when not performed; % of Fₙ, Mean and the Calibration Curve are not printed; A103 = FN block only, A104–A106 static as the Excel; method paragraph static with "SCS-CP-01"; Condition of Machine static "Normal"; "Mode of Calibration: Tension"/"Compression" static on each direction page; dates DD/MM/YYYY; signature labels "Reviewed by:" / "Approved by:" with name, Position and signed date, no "Mr."; no thousands comma in tables.

The problem this phase fixes: no PDF template for the Force certificate exists. The owner wants it created ready-made by a script, not drawn by hand.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_50H2_PROMPT_FORCE_CERTIFICATE_PDF_TEMPLATE.md — this file (facts, decisions, page plan)
  - docs/PHASE_50_STATUS.md — only the "Owner decisions" sections for 50H2A, 50H, 50E, 50D2B
  - scripts/createDirectionTestPdfTemplate.ts — the pattern to copy (whole file)
  - src/services/__tests__/phase50d1aDirectionTestPdfTemplate.test.ts — fake db + fake jsPDF harness
  - src/services/__tests__/phase50h2aRecordTableHeader.test.ts — golden record builder (committedRecord,
    committedDirection) and headerRows usage; copy what you need (test files cannot import each other)
  - src/services/__tests__/phase50h2aCertificateFont.test.ts — how a test makes Sarabun "loaded"
  - src/services/__tests__/phase50h1ForceCertificateText.test.ts — §B, the expected text of the 13 blocks
  - src/services/__tests__/fixtures/forceIso7500CertificateTemplate.ts (FORCE_CERT_TEMPLATE) and
    forceIso7500Excel.ts (EXCEL)
  - docs/reference/FORCE_RECORD_FINAL_CELLS.md — lines 6–76 (JobSetup inputs) and 3528–4592 (Report)
  - src/modules/pdf-template-builder/types.ts — the element interfaces named in the facts
  - src/modules/pdf-template-builder/models/PdfElement.ts — createPdfElement (:28-280)
  - src/modules/pdf-template-builder/addPanelCatalog.ts :57-78 and components/sections/HeaderSection.tsx :8-70
    — what the builder puts on a signature part and on Company Logo/Address/Phone
  - src/services/recordTemplatePrintService.ts :78-110 — the print context
Do not survey other files. If you need one, name it and why in the RESULT.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui. Work ONLY in C:\Users\seela\Desktop\LIMS-New.
Never use GitHub or a cloud copy. Do not commit, and do not ask for a commit or a clean tree.
Baseline: npm.cmd test (expected 205 files / 3577 tests) and npx tsc --noEmit. Record both.

## Task 1 — Gate (nothing else starts until this is reported)
Answer each with file:line evidence:
  a. Every key in the page plan below resolves on a committed record print context, and how each
     date prints: receivedDate (what format does a Job store?), item.calibrationDate (ISO),
     approvedAt (Date), <signature>.signedDate. Each must print DD/MM/YYYY.
  b. Where the Record Table takes a cell's decimals (the pinned recorder template's column format?).
     The test must reproduce the owner's builder setting on a COPY of FORCE_CERT_TEMPLATE, in the
     test only: F1, F2, F3, F3R Fixed 2; QM, B, V Fixed 3; A Fixed 4; K, REPU Fixed 2.
  c. A certificateText element with directionId prints only that direction's sentence; without it,
     the performed directions joined with "; " (50D2B). Confirm on MODE, RANGE, ENV.
  d. An image element bound to `company.logo` draws a data-URL value. What happens when the value
     is '' (missing-data dialog, or nothing)?
  e. A page with directionRule 'performed' on a direction not performed is skipped, and page.counter
     counts printed pages only (50D1A test 4).
STOP and report if any answer contradicts this prompt.

## Task 2 — The template (scripts/createForceCertificatePdfTemplate.ts, new)
Export `buildForceCertificatePdfTemplate(recorderTemplate)` returning Omit<PdfTemplate,'id'>:
name "Force ISO 7500-1 Certificate", scope 'calibrationRecords', A4 portrait, 6 pages, every
element from createPdfElement with fixed unique ids, top-level `elements` = page 1's.
Direction ids are read from the recorder template (labels "Tension"/"Compression", exactly two,
as tensionAndCompression in the 50D1A script). Every text element and every table style:
font 'Sarabun'. Body text 9–10 pt like the Excel; headings bold.
Lay it out in A4 points (595 × 842) following the Excel's rows and columns; you choose the
coordinates. Every sentence box tall enough for its longest golden text, with no clipping.

On EVERY page (header/footer):
  - logo: image, dataSource company.logo, top-left, keep aspect;
  - right-hand column, LEFT-aligned (one element prints one value): company.address (2 lines),
    "Tel.: " static + company.phone, company.website, then page.counter;
  - top right: "Request No.:" + record.contextSnapshot.job.jobId; "Certificate No.:" +
    record.contextSnapshot.item.certificateNumber;
  - footer, 8 pt: the two reproduction lines (left) and the form number (right), static.
Page 1 (no rule), Report rows 4–34:
  - "- CERTIFICATE OF CALIBRATION -";
  - "- Customer Information -" with Customer's Name / Address (job.customerName/customerAddress);
  - "- Equipment Information -" with Equipment's Name, Manufacturer, Model/Type, Serial Number, ID
    (item.assetTag), Accessories, then Mode of Calibration = certificateText MODE (no directionId),
    Calibration Range = RANGE (no directionId), Condition of Machine = static "Normal", Location
    of Machine = item.machineLocation;
  - "- Calibration Details -" with "Received Date:" job.receivedDate, Calibration Date
    item.calibrationDate, Issued Date record.approvedAt, Environmental Condition = ENV (no directionId);
  - "Reviewed by:" (left) and "Approved by:" (right): the signature image, name, position and
    signed date from record.reviewerSignature / record.approverSignature.
Page 2 (no rule), rows 38–72: "- Methodology Description -"; Calibration Method (D41 with
  "SCS-CP-01" typed in); Measurement Uncertainty (D45); Machine Classification Basis (D50); the
  class table above (static text + lines); the "Where q: … a: …" legend (A60:M62); "Reference
  Standards:" + standards-table element (font Sarabun).
Page 3 (Tension performed), rows 74–106: "- Measurement Results -"; RES (T) left and static
  "Mode of Calibration:   Tension" right (K76); LLV (T); results record-table (directionId T,
  recorderTemplateId, the 7 results columns, the results headerRows); FN (T); A104, A105, A106 static.
Page 4 (Tension performed), rows 127–159 (no Calibration Curve): "- Machine Classification -";
  classification record-table (T, 6 columns, its headerRows); RESID, F0, REV, WORST, F0CLS,
  OVERALL, REM (all T); "- End of Certificate -" with directionRule Compression notPerformed.
Pages 5 and 6 (Compression performed): the same as 3 and 4 for C, "Mode of Calibration:
  Compression", and End of Certificate with no rule.
Do NOT use checkbox, chart or treb-table elements (they still print Helvetica).

## Task 3 — The test (src/services/__tests__/phase50h2ForceCertificatePdfTemplate.test.ts, new)
Render with pdfTemplateRenderer.renderTemplateWithContext, fake jsPDF capturing text per page:
  1. Golden record, both directions (job/item inputs from JobSetup in the cell dump, company mock
     with address/phone/website and a tiny data-URL logo, both signatures with Position): 6 pages;
     the text of each page equals an expected list. Build each list from the Report's static text
     and labels, EXCEL values and the §B block texts, changed ONLY by the Deliberate differences
     below. Write each list out literally in the test.
  2. Tension only: 4 pages, "Page 4 of 4", End of Certificate on page 4. Compression only: 4 pages,
     pages 1, 2 then Compression.
  3. A direction with 20 calibration points: its results and classification still fit on their
     own pages (total pages unchanged).
  4. No text element in the template clips: for each sentence, its golden text wraps to no more
     lines than its height allows.
  5. Template shape: page rules, ids unique, every font 'Sarabun', no checkbox/chart/treb-table,
     createTemplate → getTemplate keeps it, and the script's document equals createTemplate's key
     for key (as 50D1A test 2).
  6. The run, as 50D1A test 5: report only; --apply writes one document; second --apply stops;
     0 / 2 recorder templates; wrong directions.
Deliberate differences from the Excel (anything else that differs = STOP and report):
  - dates DD/MM/YYYY; "Received Date:"; Issued Date = approval date (the Excel prints "-");
  - Reviewed by / Approved by with Position and signed date, no "Mr." (the Excel: technician / "Mr.");
  - header from Company settings, left-aligned, phone and website on separate lines;
  - Fₙ/Fᵢ print as Fn/Fi; % of Fₙ and Mean columns, and the Calibration Curve, not printed;
  - calibration point printed as recorded (no #,##0), no thousands comma in tables;
  - the 50H1 block texts as the §B golden says (RES "0.01 N", LLV, RESID, F0, REM, MODE, RANGE);
  - Run 3′ cells "-" when not performed; standards table as 50E prints it.

## Task 4 — The run (same file as Task 2)
As the 50D1A script: parseArgs `--recorder-template "<exact name>" [--apply]`; the key check
before connecting; exactly one recorder template with that name; exactly Tension and Compression;
also stop if any block id (MODE RANGE ENV RES LLV FN RESID F0 REV WORST F0CLS OVERALL REM) or any
column used by the tables is missing from that recorder template's current content; stop if a PDF
template named "Force ISO 7500-1 Certificate" exists; report lines list pages and element counts;
--apply writes ONE pdf_templates document. Never update or delete anything.
package.json: add one line "create:force-certificate": "tsx scripts/createForceCertificatePdfTemplate.ts".
Run the new test, then npm.cmd test and npx tsc --noEmit. Type-check the script and test once with a
temporary tsconfig outside the project (tsc does not cover scripts/ or tests), as 50D1A did.
Do NOT run the script against the database.

## Task 5 — Report
Write docs/PHASE_50H2_RESULT.md with:
  - pre-work output; test counts before and after; tsc;
  - Task 1 answers a–e with file:line;
  - files changed (exactly the four allowed); git status before/after;
  - the page plan as built (each page: elements, keys, rule);
  - every deliberate difference the test asserts, and any other difference found (= stopped);
  - the owner's steps in plain words: set the key; report-only command; --apply command (use
    npm.cmd); then in the app: PDF Templates lists it → open a Force test record → Preview
    Certificate (Draft) → pick this template → what he should see on each page;
  - what in this prompt proved wrong.

## Constraints
  - Touch ONLY: scripts/createForceCertificatePdfTemplate.ts (new),
    src/services/__tests__/phase50h2ForceCertificatePdfTemplate.test.ts (new), package.json (one
    line), docs/PHASE_50H2_RESULT.md (new). Anything else, stop and ask.
  - Do NOT modify existing tests. Do NOT change app code, the recorder template or fixtures.
  - Do NOT add dependencies. Do NOT run the script against Firestore. Do NOT commit.
  - Do NOT copy the Excel logo or the Excel address into the template (owner: live from Company settings).
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_50H2_RESULT.md` shows the new test green, the full suite higher than 3577 with nothing failing, tsc 0, and only the four allowed files changed.
2. The owner runs the script report-only and then with `--apply`. "Force ISO 7500-1 Certificate" then appears in PDF Templates.
3. On a Force test record, Preview Certificate (Draft) with this template shows, compared with the Excel Report printout:
   - the DRAFT watermark;
   - 6 pages (4 when only one direction was done);
   - the logo and address from Company settings, and the Request No./Certificate No. on every page;
   - the tables with the Excel's 3-row headers;
   - every text in Sarabun.

Before step 3, the owner must:
- set the Number formats in "Force ISO 7500-1 Rev.2" section M (list in `PHASE_50_STATUS.md`);
- check that Company settings holds the address, phone and website;
- check that the logo printed is the current "SCS + LAB" logo.
