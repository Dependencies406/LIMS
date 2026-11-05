# Phase 64C — Script that creates the Crosshead certificate PDF template (as the Excel Report)

## Model and effort
**Claude Opus 5.5 · Effort: High**
New files only: one admin script, one test, one `package.json` line. No app code changes. It is the Force Phase 50H2
pattern, for a second certificate. The hard part is that failures are silent. A wrong key, a clipped sentence, a
wrong number format or a misplaced label still produces a PDF, only a wrong certificate. The proof is a test that
prints the template with the SCS-CAL-26040 record and compares every printed string, page by page, with the lists
in this prompt.
**STOP rather than work around it** if any of these happens:
- a data key or column below does not resolve on a committed record or a draft preview;
- a printed string differs from this prompt's lists and the difference is not explained by a fact in this prompt;
- getting a page right would need a change to any app file (renderer, builder, service, types) or to a fixture;
- you would have to edit an existing test.

## Context for a fresh session
- Status: `docs/PHASE_64B_STATUS.md`. Spec: `docs/CROSSHEAD_E2309_SPEC.md` §7 and §9. Previous RESULTs:
  `docs/completed/PHASE_64B_RESULT.md` (the two number displays, §3 and §7), `docs/completed/PHASE_64A_RESULT.md`
  and `docs/completed/PHASE_64A2_RESULT.md` (the six sentences), `docs/completed/PHASE_50H2_RESULT.md` (the Force
  script this phase copies).
- The Excel (`docs/reference/Example-Crosshead Displacement.xlsb`, sheet Report) was read by the planner on
  2026-10-26. Its texts are written out below. **Do not open the Excel.**

Verified facts. The planner read these on 2026-10-26. Locate each by its content if the line has moved:
- The pattern to copy: `scripts/createForceCertificatePdfTemplate.ts` (677 lines, 37,269 bytes):
  - the header `:1-56`, the `ch()` constants `:62-72`, `FONT` `:75`;
  - `ScriptDb` / `parseArgs` `:90-128`, `tensionAndCompression` `:133`, `missingFromRecorderTemplate` `:151`;
  - `STATIC_TEXT` `:180`, the header rows `:224-260`;
  - `buildForceCertificatePdfTemplate` `:269`: helpers `fixed` / `value` (`dateFormat: 'DD/MM/YYYY'`) / `sentence` /
    `image` / `line` / `heading` / `labelled`, `header` `:308`, `footer` `:320`, `signature` `:331`, `page1` `:342`,
    `page2` `:395`, `recordTable` `:418`, `resultsPage` `:437`, `classificationPage` `:454`, `pages` `:481`;
  - `buildPdfTemplateDocument` `:522`, `createForceCertificatePdfTemplate` `:564`, `main` `:632`.

  **Copy, do not import.** PHASE_60_RESULT §1 I says importing ties the new script to Force.
- Its test, the harness to copy (test files export nothing): `src/services/__tests__/phase50h2ForceCertificatePdfTemplate.test.ts`
  (1201 lines):
  - hoisted mocks `:66-133`, `committedDirection` `:243`, `goldenRecord` `:288`, `COMPANY` `:363`;
  - `render` `:421`, `pageTexts` `:434`, `HEADER` / `FOOTER` `:457-475`;
  - describes 1–6 `:661-1201`, including the real-Sarabun clipping check `:793`.
- The Crosshead recorder template: `src/services/__tests__/fixtures/crossheadE2309CertificateTemplate.ts`
  `CROSSHEAD_CERT_TEMPLATE`:
  - name `Crosshead Displacement ASTM E2309`;
  - directions `AS` "Ascending" and `DS` "Descending";
  - section `M`;
  - six text blocks `MODE RANGE ENV RES LLV REM`.

  Columns are in `fixtures/crossheadE2309Template.ts` `:163-167` (typed `PT STD B1 B2 B3`) and `:174-218` (formulas,
  incl. `BAVG EP EMM RP RESP CLS K REPU`). Its text harness: `src/services/__tests__/phase64aCrossheadCertificateText.test.ts`:
  - `STANDARDS` `:78`, `SPEC_INPUTS` `:84`, `rowsOf` `:98`;
  - `environment` `:123`, `evaluate` `:130`;
  - the expected sentences `:64-72`.
- Element types: `src/modules/pdf-template-builder/types.ts`:
  - `RecordTableElement` `:414`, `columnNumberFormat?` `:517`;
  - `RecordTableColumnNumberFormat` with `mode?: 'uucResolution' | 'significant2'` `:361-374`. Phase 64B: write
    `{ decimals: 0, mode }`. With a mode, `decimals` is ignored.
  - header cell `colSpan` / `rowSpan` `:535-539`;
  - `StandardsTableElement` `:563`, `showManufacturer?: boolean` `:585` (Phase 61B: adds Manufacturer straight after
    Standard Name; headers `renderStandardsTable.ts:105-112`).
- `columnNumberFormat` is keyed `${sectionId}_${columnId}` (e.g. `M_PT`) and looked up by the column key
  (`renderRecordTable.ts:76-80`). The draw pass and the measure pass both honour `mode` (64B RESULT §3).
- Calibrated by: `record.contextSnapshot.job.assignedStaffName` (`src/types/index.ts:1265`, Phase 54A, frozen at
  commit, also on a draft preview — 54A RESULT §d).
- A certificate-text element with no `directionId` joins the performed directions' sentences with "; ", skipping empty
  ones (`src/services/pdf-renderers/certificateTextSource.ts:47-55`).

Owner decisions for 64C (2026-10-26, this session and the Phase 64 session; all in `PHASE_64B_STATUS.md`):
- Layout follows the Crosshead Excel Report. Conventions are as Force 50H2:
  - header from Company settings;
  - Sarabun everywhere;
  - dates DD/MM/YYYY;
  - "Received Date:" spelled correctly;
  - no "Mr.";
  - Reviewed by / Approved by with signature, name, position and signed date;
  - Condition of Machine static "Normal";
  - "- End of Certificate -" rule as Force.
- **"Calibrated by:" = the Job's Staff name only, no signature.** It is a line in "- Calibration Details -" straight
  after Environmental Condition (owner chose this, 2026-10-26). The signature area stays Reviewed by / Approved by.
- Calibration Method uses SCS-CP-03 (the Excel says LAB-CP-03) and adds the ASTM 15.1.12 sentence. The uncertainty
  sentence cites GLA-26 / TISI (owner confirmed). The class-basis table is % only, as the Excel. There is no overall
  class line, and Remark = the free remark only.
- Each direction page carries "Mode of Calibration:   <direction>".
- Form No. `LAB-FM-CP-03-002 Rev.01 Eff. 10-03-2026`.
- Numbers:
  - Machine reading: decimals of r (`mode: 'uucResolution'`);
  - standard readings, Average, Error (mm): 5 decimals;
  - k: 2 decimals;
  - U (%) and every relative %: 2 significant figures (`mode: 'significant2'`).

  The script sets every format. The owner sets nothing in the builder.
- The classification table adds Error (mm) (spec §7), in this order: Machine reading | Error (mm) | Relative Error |
  Relative Resolution | Relative Repeatability | Class.
- Not here: the chart (Phase 66; the Excel has one between results and classification), the data record (Phase 65).
  There is no Calibration Curve.

The problem this phase fixes: no PDF template for the Crosshead certificate exists. The owner wants it created by a
script, ready-made.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_64C_PROMPT_CROSSHEAD_CERTIFICATE_PDF.md — this file (facts, decisions, page plan, expected text)
  - scripts/createForceCertificatePdfTemplate.ts — the whole file; the pattern to copy
  - src/services/__tests__/phase50h2ForceCertificatePdfTemplate.test.ts — the harness to copy (:1-460 and the
    describes you mirror)
  - src/services/__tests__/phase64aCrossheadCertificateText.test.ts :45-170 — Crosshead inputs, standards, environment
  - src/services/__tests__/fixtures/crossheadE2309CertificateTemplate.ts and fixtures/crossheadE2309Template.ts
  - src/modules/pdf-template-builder/types.ts :355-380, :414-590 — the element fields named above
Do not survey other files. If you need one, name it and why in the RESULT. Work only in the local folder
C:\Users\seela\Desktop\LIMS-New; never GitHub or a cloud copy. Do not commit, and do not ask for a commit or a clean tree.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui. Uncommitted work is normal.
Baseline: `npx vitest run --testTimeout=30000` (not `npm test`: it writes test-results/). The status file says
247 files / 4241 tests. JobAssignmentModal sometimes fails under load (it passes alone), and one worker RPC timeout
is known. Record exactly what you get. Run the suite, tsc and build one after another, never at the same time.

## Task 1 — Gate (nothing else starts until this is reported)
Answer each with file:line evidence:
  a. Every key in the page plan resolves on a committed record print context and on a draft preview. List what
     `missingData` holds for a draft preview with no approval, no signatures and a blank received date. It
     should be exactly record.approvedAt and record.contextSnapshot.job.receivedDate, as Force. Confirm
     job.assignedStaffName is present on both.
  b. A record-table element with columnNumberFormat { M_PT: {decimals:0, mode:'uucResolution'}, M_REPU:
     {decimals:0, mode:'significant2'}, M_B1: {decimals:5}, M_K: {decimals:2} } prints, for the 25 mm row of
     SPEC_INPUTS (r 0.01): "25.00", "0.36", "25.00180", "2.00". Show the output of a scratch run (outside the repo).
  c. MODE, RANGE, ENV with no directionId on a both-direction record give the three page-1 values below.
  d. A standards-table with showManufacturer: true prints the six headers. Show what it prints for the
     thermometer line when the snapshot has no manufacturer.
  e. The header rows below (rowSpan / colSpan) are accepted by the record-table renderer as written.
STOP and report if any answer contradicts this prompt.

## Task 2 — The template (scripts/createCrossheadCertificatePdfTemplate.ts, new)
Export `buildCrossheadCertificatePdfTemplate(recorderTemplate)` returning Omit<PdfTemplate,'id'>:
  - name "Crosshead Displacement ASTM E2309 Certificate";
  - scope 'calibrationRecords', A4 portrait, 6 pages;
  - every element from createPdfElement with fixed unique ids `cc-p<page>-<name>`;
  - top-level `elements` = page 1's.
Direction ids are read from the recorder template: labels "Ascending" and "Descending", exactly two. Use your own
`ascendingAndDescending()`, copied from tensionAndCompression.
Use the Force script's geometry, sizes and helpers (copied):
  - body 9 pt, headings 10 pt bold, title 14 pt bold;
  - header and footer 8 pt;
  - LEFT 28, BODY_WIDTH 539.
Every text element and every table style uses font 'Sarabun'. Every non-ASCII character is written with
String.fromCharCode (± 0x00b1, ≈ 0x2248, × 0x00d7, ° 0x00b0).

On EVERY page: header and footer exactly as the Force script `:308-325`, with only the form number changed to
"LAB-FM-CP-03-002 Rev.01 Eff. 10-03-2026".

Page 1 (no rule), Report rows 3-34:
  - "- CERTIFICATE OF CALIBRATION -".
  - "- Customer Information -":
      Customer's Name: job.customerName
      Customer's Address: job.customerAddress
  - "- Equipment Information -":
      Equipment's Name: item.name
      Manufacturer: item.manufacturer
      Model/Type: item.model
      Serial Number: item.serialNumber
      Accessories: item.accessories
      Mode of Calibration: MODE (no directionId)
      Calibration Range: RANGE (no directionId)
      Condition of Machine: static "Normal"
      Location of Machine: item.machineLocation
    There is NO "ID:" row. The Crosshead Excel has none, unlike Force.
  - "- Calibration Details -":
      Received Date: job.receivedDate
      Calibration Date: item.calibrationDate
      Issued Date: record.approvedAt
      Environmental Condition: ENV (no directionId)
      Calibrated by: job.assignedStaffName   (text only, no image)
  - "Reviewed by:" (left) and "Approved by:" (right), exactly as the Force signature() block.
Page 2 (no rule), Report rows 39-59:
  - "- Methodology Description -";
  - the three bold labels, each with its paragraph:
      "Calibration Method:" + STATIC method
      "Measurement Uncertainty:" + STATIC uncertainty
      "Machine Classification Basis:" + STATIC basis
  - the class table (Report C47:I52), static texts and lines in the Force class-table style, 4 columns:
      header row 1: "Class of" | "Relative Resolution" | "Relative Error" | "Relative Repeatability"
      header row 2: "Machine" | "% of Reading" | "% of Displacement" | "% of Displacement"
      A | ± 0.25 | ± 0.5 | ± 0.5
      B | ± 0.5  | ± 1.0 | ± 1.0
      C | ± 1.0  | ± 2.0 | ± 2.0
      D | ± 1.5  | ± 3.0 | ± 3.0
    Note the space after ±, as the Excel. There is no "Where …" legend; the Excel has none.
  - "Reference Standards:" + standards-table (font Sarabun, showManufacturer: true).
Page 3 (AS performed), Report rows 66-92:
  - "- Measurement Results -";
  - RES (AS) on the left, static "Mode of Calibration:   Ascending" on the right;
  - LLV (AS);
  - the results record-table (AS, recorderTemplateId, section M) with RESULTS_COLUMNS, RESULTS_HEADER_ROWS and
    RESULTS_FORMAT;
  - room for 20 points. Size the height from the measured header + 20 rows, as 50H2 did.
Page 4 (AS performed), Report rows 113-128:
  - "- Machine Classification -";
  - RES (AS) on the left, "Mode of Calibration:   Ascending" on the right;
  - the classification record-table (AS) with CLASS_COLUMNS, CLASS_HEADER_ROWS and CLASS_FORMAT, room for 20 points;
  - REM (AS), a box of at least 4 lines;
  - "- End of Certificate -" with directionRule { DS, notPerformed }.
Pages 5 and 6 (DS performed): the same as pages 3 and 4 for DS, with "Mode of Calibration:   Descending" and an End
of Certificate with no rule.
Do NOT use checkbox, chart or treb-table elements.

Constants (export them):
  REQUIRED_BLOCK_IDS = MODE RANGE ENV RES LLV REM
  RESULTS_COLUMNS = M_PT M_B1 M_B2 M_B3 M_BAVG M_K M_REPU
  CLASS_COLUMNS   = M_PT M_EMM M_EP M_RESP M_RP M_CLS
  RESULTS_FORMAT  = M_PT {0,'uucResolution'}; M_B1 M_B2 M_B3 M_BAVG {decimals 5}; M_K {decimals 2};
                    M_REPU {0,'significant2'}
  CLASS_FORMAT    = M_PT {0,'uucResolution'}; M_EMM {decimals 5}; M_EP M_RESP M_RP {0,'significant2'}
  RESULTS_HEADER_ROWS (Report rows 69-71):
    row 1: "Machine" | "Verification Apparatus" colSpan 4 | "Coverage" | "Expanded"
    row 2: "Reading" | "Reading 1" | "Reading 2" | "Reading 3" | "Average" | "Factor-k" | "Uncertainty-U"
    row 3: "mm" | "mm" | "mm" | "mm" | "mm" | "C.F. 95.45%" | "%"
  CLASS_HEADER_ROWS (Report rows 115-117, plus the Error column):
    row 1: "Machine" | "Error" rowSpan 2 | "Relative Error" rowSpan 2 | "Relative Resolution" rowSpan 2 |
           "Relative Repeatability" rowSpan 2 | "Class"
    row 2: "Reading" | "of"
    row 3: "mm" | "mm" | "% of Displacement" | "% of Reading" | "% of Displacement" | "Machine"
  The unit is the literal "mm". NEVER "{DIR_UNIT}": Crosshead has no reporting unit (PHASE_60_RESULT §1 G).
  STATIC_TEXT:
    method: "This device was calibrated using reference standards traceable to the SI unit system. The process
      follows internal procedure SCS-CP-03 and complies with ASTM E2309/E2309M - 20 requirements. It is
      recommended that verification be performed in accordance with the latest published issue of Practices
      E2309/E2309M."
    uncertainty: "The reported expanded uncertainty is based on a standard uncertainty multiplied by a coverage
      factor k ≈ 2, providing a confidence level of approximately 95.45%. Calculations follow GLA-26 published by
      the Thai Industrial Standards Institute (TISI)."
    basis: "In accordance with ASTM E2309/E2309M - 20, the machine class is assigned based on the maximum
      permissible limits as shown in the reference table below."
    footerReproduction / footerResults: as Force; formNumber as above; endOfCertificate "- End of Certificate -".
  (Each paragraph is ONE string; the line breaks above are only for this file.)

## Task 3 — The test (src/services/__tests__/phase64cCrossheadCertificatePdfTemplate.test.ts, new)
Copy the 50H2 harness. Build committed directions by evaluating CROSSHEAD_CERT_TEMPLATE, as 50H2's
committedDirection does with its template:
  - both directions get SPEC_INPUTS with CAL-DMN-001 and r 0.01 mm;
  - rounds 1-12 are all 26.4 °C;
  - remark is blank.
Job/item (Excel Setup):
  - jobId SCS-CAL-26040, certificateNumber SCS-CHD-26023;
  - customer "SIAM FIBRE CEMENT GROUP COMPANY LIMITED",
    address "11 Moo 1 Nong Khae Industrial Estate, Nong Khai Nam, Nong Khae, Saraburi 18140";
  - item name "UTM - Crosshead Displacement", manufacturer "Zwick/Roell", model "Z050", serial "748487",
    accessories "-", location "QC Laboratory";
  - receivedDate and calibrationDate 2026-09-11;
  - assignedStaffName "Nattawat Rooplor";
  - approver "Surasit Tungtaweekiat" / "Laboratory Manager"; reviewer of your choice.

  1. Both directions: 6 pages, missingData [], and every page's text equals a list written out literally in the test.
     Page 1 values:
       Mode "Ascending and Descending" · Range "Ascending: 25-300 mm; Descending: 25-300 mm"
       Environment "Ascending: Temperature 26.4 ± 0.0 °C; Descending: Temperature 26.4 ± 0.0 °C"
       Dates "11/09/2026" · Calibrated by "Nattawat Rooplor"
     Pages 3-6:
       "Machine Resolution: 0.01 mm"
       "The Lower Limit of Verification = r × 400 = 4 mm for class A"
     Results rows (identical on pages 3 and 5), in RESULTS_COLUMNS order:
       25.00 25.00180 25.00220 25.00232 25.00211 2.00 0.36
       50.00 49.99736 49.99778 49.99784 49.99766 2.00 0.36
       75.00 74.96082 74.96098 74.96120 74.96100 2.00 0.21
       100.00 99.92809 99.92852 99.92866 99.92842 2.00 0.21
       125.00 124.91779 124.91833 124.91866 124.91826 2.00 0.21
       150.00 149.93011 149.93142 149.93154 149.93102 2.00 0.21
       175.00 174.94715 174.97475 174.94786 174.95659 2.00 0.21
       200.00 199.94360 199.94444 199.94462 199.94422 2.00 0.21
       225.00 224.91574 224.91590 224.91608 224.91591 2.00 0.21
       275.00 274.86736 274.86789 274.86780 274.86768 2.00 0.21
       300.00 299.88228 299.88244 299.88326 299.88266 2.00 0.21
     Classification rows (pages 4 and 6), in CLASS_COLUMNS order:
       25.00 -0.00232 -0.0093 0.040 0.0021 A
       50.00 0.00264 0.0053 0.020 0.00096 A
       75.00 0.03918 0.052 0.013 0.00051 A
       100.00 0.07191 0.072 0.010 0.00057 A
       125.00 0.08221 0.066 0.0080 0.00070 A
       150.00 0.06989 0.047 0.0067 0.00095 A
       175.00 0.05285 0.030 0.0057 0.016 A
       200.00 0.05640 0.028 0.0050 0.00051 A
       225.00 0.08426 0.037 0.0044 0.00015 A
       275.00 0.13264 0.048 0.0036 0.00019 A
       300.00 0.11772 0.039 0.0033 0.00033 A
     (The planner computed these from spec §9 and the 64B RESULT §4. If the render differs, STOP and report both;
     do not change the expectation to match the render.)
     Also: every font Sarabun; logo on all 6 pages, two signatures on page 1, no image for Calibrated by.
  2. Ascending only: 4 pages, "Page 4 of 4", End of Certificate on page 4, Mode "Ascending".
     Descending only: 4 pages (1, 2, then Descending), Mode "Descending".
     Draft preview: missingData exactly as Task 1a.
  3. 20 calibration points per direction: still 6 pages, every point printed on its own page.
  4. No text element clips, measured with the real Sarabun as 50H2 test 4. The REM box holds a 3-line free remark.
  5. Template shape, as 50H2 test 5:
     - page rules and the End of Certificate rule;
     - the tables' direction, recorder template id, columns, header rows and the exact columnNumberFormat maps;
     - showManufacturer true;
     - ids unique; every font Sarabun; only text, image, line, record-table and standards-table;
     - header data only from Company settings;
     - no box overlaps another and every box lies inside A4;
     - no element text contains "{DIR_UNIT}";
     - wrong directions throw;
     - createTemplate → getTemplate keeps it, and the script's document equals createTemplate's key for key.
  6. The run, as 50H2 test 6:
     - report only by default;
     - --apply writes one document, and a second --apply stops;
     - 0 or 2 recorder templates stop;
     - wrong directions stop;
     - a missing block (REM) or column (M_EMM) stops, naming it;
     - parseArgs.

## Task 4 — The run (same file as Task 2)
As the Force script:
  - `parseArgs --recorder-template "<exact name>" [--apply]`, with the key check before connecting;
  - exactly one recorder template with that name, and exactly Ascending and Descending;
  - stop if any REQUIRED_BLOCK_IDS block or any table column is missing from its current content;
  - stop if a PDF template named "Crosshead Displacement ASTM E2309 Certificate" exists;
  - the report lines list the pages and their element counts;
  - --apply writes ONE pdf_templates document. Never update or delete.
The script must NOT require the recorder template to be published (the owner publishes after the preview steps).
package.json: add one line "create:crosshead-certificate": "tsx scripts/createCrossheadCertificatePdfTemplate.ts".
Run the new test, then the full suite, then `npx tsc --noEmit`, then `npm.cmd run build`, one after another.
Type-check the script and the test once with a scratch tsconfig outside the project, as 64A did.
Do NOT run the script against the database.

## Task 5 — Report
Write docs/PHASE_64C_RESULT.md with:
  - pre-work output; test counts before and after; tsc; build;
  - Task 1 answers a–e with file:line;
  - files changed: exactly the four allowed, with git status before and after;
  - the template as built: each page's elements, keys, rules and the table heights you chose;
  - every difference from the Excel Report the test asserts, and any other difference found (= stopped);
  - the owner's steps IN THAI, numbered:
      (1) the key, the report-only command and the --apply command (npm.cmd), with the exact lines he must see;
      (2) Settings → Recorder Templates → "Crosshead Displacement ASTM E2309" → Publish;
      (3) a test Job, as he did for Force:
          - an item of equipment type "UTM-Crosshead Displacement" with Resolution 0.01, Unit mm, and Staff set;
          - start the record from the Crosshead template;
          - tick Ascending; temperatures 26.4 in all six Ascending rounds;
          - the 11 SPEC_INPUTS rows with CAL-DMN-001;
          - leave the Remark blank;
      (4) Preview Certificate (Draft) → pick "Crosshead Displacement ASTM E2309 Certificate" → what he must see
          on each of the 4 pages, including 3 table rows written out. Do NOT commit the test record.
  - what in this prompt proved wrong.

## Constraints
  - Touch ONLY:
      scripts/createCrossheadCertificatePdfTemplate.ts (new)
      src/services/__tests__/phase64cCrossheadCertificatePdfTemplate.test.ts (new)
      package.json (one line)
      docs/PHASE_64C_RESULT.md (new)
    Anything else: stop and ask.
  - Do NOT modify existing tests, fixtures, the Force scripts or any app file. Do NOT import from the Force script.
  - Do NOT add dependencies. Do NOT run any script against Firestore. Do NOT import, publish or commit anything.
  - Do NOT type the Excel's logo, address or phone into the template (live from Company settings).
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_64C_RESULT.md` shows:
   - the new test green;
   - the full suite above 4241 with nothing failing except the known load-flaky test (shown passing alone);
   - tsc and build at exit 0;
   - only the four allowed files changed.
2. The owner runs the script report-only, then with `--apply`. "Crosshead Displacement ASTM E2309 Certificate"
   then appears in PDF Templates.
3. The owner publishes the Crosshead recorder template and makes a test record with the SCS-CAL-26040 Ascending
   data. Preview Certificate (Draft) with this template then shows:
   - the DRAFT watermark and 4 pages;
   - the logo and address from Company settings;
   - "Calibrated by:" with the Job's Staff name;
   - the Manufacturer column in Reference Standards;
   - the results table, where the 25 mm row reads `25.00 | 25.00180 | 25.00220 | 25.00232 | 25.00211 | 2.00 | 0.36`;
   - the classification table, where the 25 mm row reads `25.00 | -0.00232 | -0.0093 | 0.040 | 0.0021 | A`;
   - every text in Sarabun.
