# Phase 88E — Extensometer: certificate PDF template script

## Model and effort
**Claude Opus 5.5 · Effort: High**
A new script and a new test in the 67G pattern, plus one new certificate sentence in the Extensometer fixture. The
hard part fails silently: a 12-column table on A4 portrait whose numbers must print exactly (5-decimal mm, 2
significant figures with trailing zeros, the rounded-up U), and three optional range pages whose "End of
Certificate" must land on the last printed page only. A slip prints a plausible wrong figure on a certificate, so
High, not Sonnet.
STOP (do not work around) if:
- any table cell would print with an ellipsis "…", or the body font falls to the 6 pt floor;
- 20 calibration points of one range do not fit on that range's page;
- an expected table string in Task 1 differs from what the renderer prints and you cannot show the rule in this
  prompt is wrong (rather than the code);
- the real Sarabun font has no glyph for µ (U+00B5);
- the Reference Standards table lists CAL-DMN-001 twice when it is both the gauge-length instrument and the row
  standard (owner decides; do not filter it);
- any line of phase88dExtensometerTexts.test.ts other than those allowed in Task 2 fails after the fixture edit.

## Context for a fresh session
- Status: `docs/PHASE_88D2_STATUS.md` (88D2 CLOSED 2026-12-04; row 88E; rulings E1–E10 on the "Next step" lines).
  Spec: `docs/EXTENSOMETER_ISO9513_SPEC.md` §0 (X2 up to 3 ranges, X6 printed U, X11 class per range, X14 one condition
  per certificate, X23), §5 (certificate per CP 3.11 / ISO 12.1), §6 (expected values, Range 1).
- Previous RESULT: `docs/completed/PHASE_88D2_RESULT.md` — final 332 files / 6057 tests, 0 failed, tsc 0, build not
  run (its line 8); HEAD f78d7d6 (:24); git status 184 → 185 lines (:216).
- Recorder template fixture (owner's draft in LIMS = recorderTemplates/kgsg0mHaKaFoliqI3PiM, not published, no
  records): `src/services/__tests__/fixtures/extensometerIso9513CertificateTemplate.ts`, export
  `EXTENSOMETER_CERT_TEMPLATE` (= base `extensometerIso9513Template.ts` + `reportBlocks`), name
  "Extensometer ISO 9513", directions R1 / R2 / R3 labelled "Range 1/2/3" (base :153-155), section M.
  Its 6 text blocks (cert fixture TEXTS :60-84, in order): DIRN `{DIR_NAME}: Increasing|Decreasing`; GLT
  `Fixed|Variable|Specimen-defined (Le = <Le used> mm)`; ENV `{DIR_NAME}: Temperature m ± s °C`; CLS
  `{DIR_NAME} (<dir>, <min> to <max> mm): meets class <c> of ISO 9513:2012`; COND `As-found|As-left; Normal`;
  REM `Remark: <REMARK>` or empty. Each is filled once per range.
- Columns this certificate prints (base fixture :262-361): `M_NOM` Nominal (mm), `M_X` Mean lt (mm), `M_LI1..3`
  li run 1-3 (mm), `M_QAVG` mean relative bias (%), `M_DQ` spread of relative bias (%), `M_QBP` largest absolute
  bias (µm), `M_ARES` relative resolution (%), `M_K` k, `M_REPU` reported U (%, already rounded UP to 2 s.f. by
  `up2`), `M_CPT` point class text.
- How a page-level / element-level sentence is picked: `src/services/pdf-renderers/certificateTextSource.ts:21-56`
  — with a `directionId`: that range's sentence, empty if the range was not performed (:43); without one: every
  performed range's sentence joined with "; ", empty sentences skipped (:48-55). There is NO de-duplication, so a
  record-level sentence (TYPE, COND) with no directionId would print once per range.
- Element-level direction rules exist: `PdfElement.directionRule` (`src/modules/pdf-template-builder/types.ts:65-69`),
  `when: 'performed' | 'notPerformed'` (:77), applied by `visibleElements` (`src/services/pdf-renderers/directionRule.ts`).
  Unverified that `renderTemplateWithContext` calls `visibleElements` for every page's elements (only the page
  filter at `pdfTemplateRenderer.ts:269` was seen) — confirm before relying on it; if it does not, STOP.
- The pattern to COPY (copy the code; see Task 3 for the only imports allowed):
  `scripts/createCrossheadSpeedCertificatePdfTemplate.ts` (67G, 634 lines): imports :58-79; STATIC_TEXT :199-220;
  class-table header/rows :222-235; results header rows :240-259; builder helpers :275-307; header :313-324;
  footer :325-329; signature :337-347; page 1 :348-374; page 2 :376-416; recordTable :419-436; resultsPage :439-449;
  page() :475-483; pages :485-490; document :492-506; PAGE_DESCRIPTIONS :512-518; the run :521-634.
- Test harness to COPY (test files export nothing): `src/services/__tests__/phase67gCrossheadSpeedCertificate.test.ts`
  (1395 lines; mocks :39-131, computeRecordTableLayout import :132, render :444, pageTexts :450, drawnByElement :462,
  HEADER/FOOTER :477-496, real Sarabun test, the run); Extensometer inputs from
  `src/services/__tests__/phase88dExtensometerTexts.test.ts`: DMN_001 constants :96-100, GL_DMN :101, SPEC_INPUTS
  :110, specRows :121, synthetic :124, rowsOf :126, temperatures :139-147, BASE_RECORD :149, BASE_DIRECTION :168,
  three-range case b :307-348.
- ISO 9513:2012 Table 2 (read by the planner from the owner's copy, BS EN ISO 9513:2012 p. 8): classes 0.2 / 0.5 /
  1 / 2; q_Le ±0.2 / ±0.5 / ±1.0 / ±2.0 %; resolution r/li·100 0.1 / 0.25 / 0.5 / 1.0 %; r 0.2 / 0.5 / 1.0 / 2.0 µm;
  qrb ±0.2 / ±0.5 / ±1.0 / ±2.0 %; qb ±0.6 / ±1.5 / ±3.0 / ±6.0 µm; footnote "whichever is greater" (resolution and bias).
- The Excel certificate (owner folder, `Extensometer Record_Template.xlsm`, sheet Report, read by the planner
  2026-12-04): page 1 Extensometer Type / Gauge-length Type / Direction / Condition / Environmental Condition;
  Methodology paragraph (Report!A41, adapted below); Classification Criteria table; per-range result pages.

Owner rulings 2026-12-04 (88E planner chat):
E1 Results table per range = 12 columns, the Excel's in mm, without "U µm": Nominal | lt̄ | li Run 1-3 | q̄ % | Δq % |
   qb µm | ares % | k | U % | Point class (columns above).
E2 Gauge-length readings per measurement go to the data record (88F); the certificate prints only GLT per range.
E3 No chart page.
E4 New sentence TYPE "Contact" / "Non-contact"; the mounting position (ISO 12.1 c) is typed by the technician in the
   record Remark (a text record input cannot be read by a sentence — cert fixture :15-16).
E5 Footer form number "LAB-FM-CP-02-002 Rev.00" (no Eff. date yet; CP-02 3.11.1 names the form).
E6 Methodology = the Excel paragraph, 95.45 %, naming SCS-CP-02 (exact text in Task 3).
E7 Page 1 signatures: "Calibrated by:" (the Job's Staff name, as 67G) and "Approved by:" only — no Reviewed by,
   no Classified by.
E8 phase88dExtensometerTexts.test.ts: only the lines that pin the number / list of blocks or the expected sentence
   maps may change (Task 2).
E9 "- End of Certificate -" under the results of a range when the NEXT range was not performed (Range 3 page:
   always). Ranges are used in order (1 / 1-2 / 1-2-3); Range 1 + Range 3 without Range 2 prints it twice — accepted.
E10 Decimals: Nominal 3; lt̄ and li 5; q̄, Δq, qb 3; ares 2 significant figures; k 2; U 2 significant figures.
Planner design from E9: page-1 sentences that are the same for every range (TYPE, COND) are bound to Range 1
(directionId 'R1'), so they print once.

The problem: there is no certificate PDF template for Extensometer, and the template has no sentence for the
extensometer type that ISO 9513 12.1 c) requires.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_88E_PROMPT_EXTENSOMETER_CERTIFICATE_PDF.md — this file
  - scripts/createCrossheadSpeedCertificatePdfTemplate.ts — the 67G script, code to copy (do NOT edit)
  - src/services/__tests__/phase67gCrossheadSpeedCertificate.test.ts — the harness to copy (do NOT edit)
  - src/services/__tests__/phase88dExtensometerTexts.test.ts — Extensometer inputs to copy; edit only per Task 2
  - src/services/__tests__/fixtures/extensometerIso9513CertificateTemplate.ts — you add one block (Task 2)
  - src/services/__tests__/fixtures/extensometerIso9513Template.ts :150-170, :262-361 — directions and columns (do NOT edit)
  - src/services/pdf-renderers/certificateTextSource.ts, directionRule.ts — sentence and rule semantics
  - src/services/pdfTemplateRenderer.ts — only to confirm element rules are applied (see Context)
Do not survey anything else. The line anchors above are the map; report any that are off. Work only in the local
folder C:\Users\seela\Desktop\LIMS-New; never GitHub or a cloud copy. Do not commit.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected branch:
feature/trace-ui at f78d7d6. Save the FULL `git status --short` list to a scratch file outside the repo before any
work (88D2 RESULT: 185 lines; the 88D2 files moved to docs/completed/ and this prompt file change it — explain
every difference, do not fail on the number).

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_88D2_RESULT.md — final 332 files / 6057 tests, 0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_88D2_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD equals f78d7d6 AND that list is empty: do NOT run the suite now; the baseline is 332 / 6057; say so in the
RESULT and show the empty list. Otherwise report the list, then run `npx vitest run --reporter=dot` and
`npx tsc --noEmit` once and record those counts as the baseline.

## Task 1 — the gate: write the test first
New file src/services/__tests__/phase88eExtensometerCertificate.test.ts. Every expected string comes from THIS
prompt, never copied from a render. Records are built like 67G's goldenRecord with the 88D inputs: row standard
CAL-DMN-001 on every row, gauge-length instrument CAL-DMN-001 frozen in recordStandardSnapshots.GL, record head as
88D BASE_RECORD (r = 1 µm), Range 1 Increasing with Le 25 / 25.208 / 25.207 / 25.205, temperatures 21.7 22.4 22.0
22.3 22.4 22.1, REMARK empty unless a case says otherwise.
  1. Range 1 only (spec §6 inputs): 3 pages, "Page n of 3". Page 3 table body = these 8 rows, in order, each cell
     exactly:
       50.000 | 49.97310 | 50.00200 | 49.99500 | 49.99500 | 0.048 | 0.017 | 29.700 | 0.0020 | 2.00 | 0.078 | 0.2
       100.000 | 99.90203 | 100.00800 | 99.99300 | 99.99700 | 0.097 | 0.013 | 105.900 | 0.0010 | 2.00 | 0.078 | 0.2
       200.000 | 199.90572 | 200.00800 | 199.98000 | 199.99200 | 0.044 | 0.013 | 102.840 | 0.00050 | 2.00 | 0.078 | 0.2
       300.000 | 299.84633 | 300.02600 | 299.97600 | 299.99900 | 0.051 | 0.017 | 180.000 | 0.00033 | 2.00 | 0.078 | 0.2
       400.000 | 399.79511 | 400.06400 | 400.00700 | 400.01500 | 0.058 | 0.015 | 266.680 | 0.00025 | 2.00 | 0.078 | 0.2
       500.000 | 499.80087 | 499.99700 | 499.94000 | 499.94100 | 0.032 | 0.014 | 202.380 | 0.00020 | 2.00 | 0.078 | 0.2
       600.000 | 599.75067 | 599.95200 | 599.91200 | 599.91000 | 0.029 | 0.011 | 216.000 | 0.00017 | 2.00 | 0.077 | 0.2
       700.000 | 699.70814 | 699.97300 | 699.94400 | 699.95200 | 0.035 | 0.009 | 283.580 | 0.00014 | 2.00 | 0.077 | 0.2
     (Planner's figures from spec §6 inputs, no intermediate rounding, half away from zero; none is within 1e-6 of a
     half. U and class as spec §6. If the renderer prints anything else, STOP and report — do not edit the expected
     text to match.)
     Page 3 also: heading "- Displacement Results - Range 1 -"; the CLS sentence
     "Range 1 (Increasing, 50 to 700 mm): meets class 1 of ISO 9513:2012"; "Gauge-length type:" + "Fixed (Le = 25 mm)";
     the notes paragraph of Task 3; "- End of Certificate -" (and on no other page).
     Page 1: "Extensometer Type:" Contact; "Direction:" "Range 1: Increasing"; "Condition of Equipment:"
     "As-found; Normal"; "Environmental Condition:" "Range 1: Temperature 22.2 ± 0.5 °C"; dates "MMMM D, YYYY";
     "Calibrated by:" the Job Staff name; "Approved by:" block; the words "Reviewed by" and "Classified by" appear
     nowhere. Footer on every page with "LAB-FM-CP-02-002 Rev.00". Page 2: the method paragraph, the class table
     strings and the footnote of Task 3, the Reference Standards table (report its rows; thermometer and
     CAL-DMN-001, with Manufacturer).
  2. Three ranges (88D case b inputs: R2 Decreasing, R3 Increasing): 5 pages; pages 3, 4, 5 = Range 1, 2, 3; End of
     Certificate on page 5 only; page 1 Direction "Range 1: Increasing; Range 2: Decreasing; Range 3: Increasing",
     Environmental Condition = the three ENV sentences of 88D case b joined with "; ", Extensometer Type "Contact"
     ONCE, Condition "As-found; Normal" ONCE.
  3. Ranges 1 + 2: 4 pages, End of Certificate on page 4 only. Ranges 1 + 3 (no Range 2): 4 pages, End of
     Certificate on page 3 AND page 4 (ruling E9 — pin it so the behaviour is known).
  4. NC and ASLEFT ticked: page 1 "Non-contact" and "As-left; Normal".
  5. 20 points in Range 1 (the 8 spec rows + 12 `synthetic` rows): still 3 pages, all 20 Nominals printed in order.
  6. Real Sarabun font (as the 67G real-font test): every text element fits its box; the Remark box holds a 3-line
     remark; the font has a glyph for µ, ± and °. For the results table call computeRecordTableLayout with the real
     jsPDF + Sarabun and the parameters renderRecordTable passes (confirm them in renderRecordTable.ts as 67G did) for
     the 8-row and 20-row records: cellFontSize > 6, no body or header text wider than its column. Print colWidths,
     cellFontSize and headerFontSize to the test output — they go in the RESULT.
  7. The template's shape: name, scope 'calibrationRecords', A4 portrait, 5 pages; page rules (3 performed R1, 4
     performed R2, 5 performed R3; 1 and 2 always); End-of-Certificate element rules (page 3 notPerformed R2, page 4
     notPerformed R3, page 5 none); TYPE and COND on page 1 have directionId 'R1'; DIRN and ENV on page 1 have none;
     the table element's columns, header rows and number formats exactly as Task 3; no box overlaps, every box inside
     A4; unique ids `ex-p<page>-<name>`; every font Sarabun; non-ASCII characters only ±, ° and µ; createTemplate ->
     getTemplate read-back and the script's document = createTemplate's, key for key (as 67G).
  8. The run (fake db, as 67G): report only by default; --apply writes ONE document to pdf_templates; a second
     --apply stops on the name; stops when the directions are not exactly R1, R2, R3; stops naming a missing block
     (TYPE) or column (M_CPT); stops on two recorder templates with the name; parseArgs.
Run it alone before the script and the TYPE block exist: it must FAIL. Keep that output for the RESULT.

## Task 2 — the TYPE sentence
In extensometerIso9513CertificateTemplate.ts append ONE entry to TEXTS, after REM (order 6):
    ['TYPE', 'Extensometer type', '{"Non-contact" if REC_NC == 1 else "Contact"}']
Also correct the two stale header comments (88D2 RESULT §11: ":5 unchanged", ":16 CALF is a text record input")
and add one line naming Phase 88E and this block. Nothing else in the file changes.
In phase88dExtensometerTexts.test.ts you may change ONLY: BLOCK_IDS (:54) to add 'TYPE' last; BLOCKS (:68-90, its closing line) to add
the same entry last; `toHaveLength(6)` at :386 to 7; and, in an expected sentence map that is compared with toEqual
over all blocks, one added `TYPE: 'Contact'` (or 'Non-contact' where NC is ticked). Run it; if any other line fails,
STOP. List every changed line, before and after, in the RESULT.

## Task 3 — the script
New file scripts/createExtensometerCertificatePdfTemplate.ts. Copy code from the 67G script; the ONLY imports
allowed from other scripts are buildPdfTemplateDocument and the types ScriptDb, ScriptDocSnapshot, ScriptOptions,
ScriptOutcome (from createCrossheadCertificatePdfTemplate.ts) and LONG_DATE_FORMAT (from the Rev.2 script).
  - Name "Extensometer ISO 9513 Certificate"; usage
    npm.cmd run create:extensometer-certificate -- --recorder-template "<exact name>" [--apply].
  - Checks as 67G, with this file's lists: blocks TYPE, DIRN, GLT, ENV, CLS, COND, REM; the 12 columns; directions
    exactly R1, R2, R3 (else STOP naming what was found).
  - Header as 67G. Footer as 67G with form number "LAB-FM-CP-02-002 Rev.00".
  - Page 1 (always): as 67G page 1 with these rows instead of Mode / Range / Condition / Location:
      Extensometer Type: TYPE (directionId 'R1') · Direction: DIRN (no directionId, 2 lines) ·
      Condition of Equipment: COND (directionId 'R1') · Location of Equipment: item('machineLocation');
    Environmental Condition: ENV (no directionId, 3 lines); Calibrated by: job('assignedStaffName'); ONE signature
    block "Approved by:" (role 'approver') at the left. No reviewer block. Shift rows down as needed; no overlap.
  - Page 2 (always): heading "- Methodology Description -"; "Calibration Method:" and this paragraph exactly:
      "The extensometer system was calibrated by comparison with reference length standards in accordance with
      ISO 9513:2012 and the in-house calibration procedure SCS-CP-02. Three series of measurements were performed
      in each calibration range in the stated direction. The uncertainty of measurement was evaluated in accordance
      with the GUM (JCGM 100:2008). The reported expanded uncertainty is the combined standard uncertainty
      multiplied by the coverage factor k, obtained from the t-distribution for the effective degrees of freedom,
      corresponding to a coverage probability of approximately 95.45 %. Classification is based on ISO 9513:2012
      Table 2; the measurement uncertainty has not been subtracted when stating the class."
    "Classification Criteria (ISO 9513:2012, Table 2):" and a 6-column table drawn like 67G :381-398,
    2 header rows + 4 rows:
      Class | Gauge-length error | Rel. resolution | Resolution | Rel. bias | Bias
            | qLe (%)            | ares (%)        | r (µm)     | qrb (%)   | qb (µm)
      0.2 | ± 0.2 | 0.1  | 0.2 | ± 0.2 | ± 0.6
      0.5 | ± 0.5 | 0.25 | 0.5 | ± 0.5 | ± 1.5
      1   | ± 1.0 | 0.5  | 1.0 | ± 1.0 | ± 3.0
      2   | ± 2.0 | 1.0  | 2.0 | ± 2.0 | ± 6.0
    footnote "For resolution and bias, the relative or the absolute value, whichever is greater, applies.";
    then "Reference Standards:" and the standards table as 67G :410-413 (showManufacturer, LONG_DATE_FORMAT, 126 high).
  - Pages 3, 4, 5 = Range 1, 2, 3, page rule performed(R<n>): header; heading "- Displacement Results - Range <n> -"
    at 116; CLS (directionId R<n>) full width at 138; "Gauge-length type:" + GLT (directionId R<n>) at 154; the record
    table at about y 176, width 539, height up to 430, section M, the 12 columns in the order above, fonts and styles
    as 67G recordTable, header rows:
      Nominal | Standard | Extensometer Reading li (colSpan 3) | Mean Rel. | Rel. Bias | Largest | Rel. | Coverage | Expanded | Point
      Length | Mean lt | Run 1 | Run 2 | Run 3 | Bias q | Spread | Bias qb | Resolution | Factor-k | Uncertainty-U | Class
      mm | mm | mm | mm | mm | % | % | µm | % | C.F. 95.45% | % | (empty)
    number formats: M_NOM { decimals 3 }; M_X, M_LI1-3 { decimals 5 }; M_QAVG, M_DQ, M_QBP { decimals 3 };
    M_ARES, M_REPU { decimals 0, mode 'significant2' }; M_K { decimals 2 }; M_CPT none.
    Under the table, fontSize 8, this notes paragraph exactly:
      "Mean Rel. Bias q = mean relative bias of the 3 runs; Rel. Bias Spread = largest minus smallest relative bias
      of the 3 runs; Largest Bias qb = the absolute bias of largest magnitude; Rel. Resolution = r / li x 100;
      U = expanded uncertainty, k from the effective degrees of freedom (coverage probability approximately
      95.45 %). The class is valid only for the stated direction; the uncertainty has not been subtracted."
    then REM (directionId R<n>, about 56 high), then "- End of Certificate -" with the element rule of Task 1 case 7.
    Everything above the footer (806).
  - Report lines as 67G (pages with element counts and when each prints).

## Task 4 — package.json
Add ONE line after "create:crosshead-speed-data-record" (package.json:25, the last script line, which then needs a
trailing comma):
    "create:extensometer-certificate": "tsx scripts/createExtensometerCertificatePdfTemplate.ts"
Nothing else in package.json changes (the comma on :25 is the only other character). Report the line numbers.

## Task 5 — Final checks (one after another, never at the same time)
    the new test alone, then phase88dExtensometerTexts.test.ts alone
    npx vitest run --reporter=dot      (whole suite — always)
    a scratch-tsconfig type check of the script and the new test, outside the repo (as 67G)
    npx tsc --noEmit                   (always)
    npm run build                      (required — package.json changes)
Read only each run's summary: test files / tests / failed, and the exit code. If anything fails, list the failing
files, run each alone once, and report both results. Do not change them.

## Task 6 — owner steps (write them in the RESULT in Thai, step by step; do NOT run them)
  1. Settings → Recorder Templates → the "Extensometer ISO 9513" draft → Delete (must be a draft; else stop).
  2. Credential line and npm.cmd form as 88D2 RESULT §12 step 2; import report-only of EXTENSOMETER_CERT_TEMPLATE —
     list the exact count lines he must see (read them from importRecorderTemplate.ts, do not guess; report blocks
     now 7 if the script prints them); then --apply and the line it must end with.
  3. create:extensometer-certificate report-only with --recorder-template "Extensometer ISO 9513": the exact lines
     (5 pages with element counts); then --apply and the "Written:" line.
  4. Tell the planner, who checks the screens in Chrome. No publish, no test record.

## Task 7 — Report
Write docs/PHASE_88E_RESULT.md: pre-work output with HEAD; the baseline (run, or carried with the empty list); the
failing-first run of Task 1; the confirmation that element rules are applied (file:line); Task 2 changed lines;
the printed colWidths / cellFontSize / headerFontSize for 8 and 20 rows; the Reference Standards rows printed in
case 1; the template as built (pages, element counts, header rows and number formats printed from the template, not
hand-copied); final counts; type check, tsc and build exit codes; git status before/after with every difference
explained; Task 6 steps; anything in this prompt that proved wrong.
Then change ONLY the 88E row's last cell in docs/PHASE_88D2_STATUS.md to `Built, awaiting planner verification`.
Do not rename or move any docs file.

## Constraints
  - Touch ONLY: the new script, the new test, the cert fixture (Task 2), the allowed lines of
    phase88dExtensometerTexts.test.ts, the one package.json line, docs/PHASE_88E_RESULT.md and the one status cell.
    Anything else, stop and ask.
  - Do NOT edit the base fixture, any other existing test, script, renderer or src/ file. Do NOT widen any exclusion
    or change renderer code to make the table fit — stop and report.
  - Do NOT add dependencies. Do NOT run any script against Firestore. Do NOT publish. Do NOT commit.
  - No data-record PDF (88F), no gauge-length table, no chart, no Force / Crosshead change.
  - If a stated fact in this prompt turns out to be wrong (a line anchor, an expected string or number you can prove
    differs from the rule given, a name), STOP and report it. Assume this prompt contains an error and find it.
```

## Done when
`docs/PHASE_88E_RESULT.md` shows: the gate failed first, then the new test green with every table string of Task 1
equal; 332 → 333 test files, no existing test changed except the Task 2 lines (each listed); no ellipsis and the
table font sizes stated; End of Certificate on the last range page only (except the accepted Range 1 + 3 case);
type check, tsc and build exit 0; git status = only the allowed files. Then the owner deletes the draft, re-imports
the template and runs the script (report, then --apply), and the planner Chrome check sees: Recorder Templates →
the Extensometer draft has 7 report blocks including "Extensometer type"; PDF Templates lists
"Extensometer ISO 9513 Certificate" with 5 pages. A filled certificate preview is checked after 88F (data record),
as Crosshead 67G.
