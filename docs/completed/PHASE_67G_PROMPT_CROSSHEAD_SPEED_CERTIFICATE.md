# Phase 67G — Crosshead Speed: certificate PDF template script

## Model and effort
**Claude Opus 5.5 · Effort: High**
A new script and a new test, no application code, the same pattern as Displacement 64C/66B. The hard part fails
silently: a 12-column table on A4 portrait that the renderer may quietly shrink or truncate, and table numbers that
must print exactly (2 significant figures with trailing zeros, negative signs, 5 decimals). A slip prints a plausible
wrong figure on a certificate, so High, not Sonnet.
STOP (do not work around) if:
- any table cell would print with an ellipsis "…", or the body font falls to the 6 pt floor;
- 20 calibration points do not fit on one results page (the page count changes);
- an expected table string in Task 1 differs from what the renderer prints and you cannot show the rule is wrong
  in this prompt rather than in the code.

## Context for a fresh session
- Status: `docs/PHASE_67F_STATUS.md` (row 67G and "67G rulings" line). Spec: `docs/CROSSHEAD_E2658_SPEC.md` §7, §8.
  Previous result: `docs/completed/PHASE_67F_RESULT.md` (after: 262 files / 4690 tests, no failing test; exit 1 from
  the known `onTaskUpdate` RPC timeout only). Keep the FULL vitest output (no `Select-Object -Last`).
- Recorder template (owner's draft in LIMS, not published, no records):
  `src/services/__tests__/fixtures/crossheadE2658CertificateTemplate.ts` (5,694 B, 2026-11-02), export
  `CROSSHEAD_SPEED_CERT_TEMPLATE`, name "Crosshead Speed ASTM E2658", directions AS "Ascending" / DS "Descending",
  section M. Columns this certificate prints (base fixture `crossheadE2658Template.ts` :173-205): `M_S`, `M_V1`,
  `M_V2`, `M_V3`, `M_VAVG`, `M_E1P`, `M_E2P`, `M_E3P`, `M_REP`, `M_K`, `M_REPU`, `M_CLS`. Text blocks it prints
  (67F RESULT §4): MODE, RANGE, ENV, RES, REM. There is NO LLV block.
- The Displacement pattern to COPY (code copied into the new script; see Task 2 for the only imports allowed):
  - `scripts/createCrossheadCertificatePdfTemplate.ts` (64C, 36,109 B): constants :197-205; STATIC_TEXT :208-229;
    class table header/rows :231-242; header rows :247-276; builder helpers :292-328; header/footer :331-347;
    page 1 :352-391; page 2 :393-430 (class table colX :398, top :399, rowH :400); record table / RES+Mode /
    results page / classification page :432-490; pages + direction rules :492-519; document :521-561;
    the run :563-695.
  - `scripts/createCrossheadCertificateRev2PdfTemplate.ts` (66B, 15,299 B): LONG_DATE_FORMAT :74, LONG_DATE_IDS
    :77-83, chart page :155-188.
- Test harness to COPY (test files export nothing):
  - `src/services/__tests__/phase66bCrossheadCertificateRev2.test.ts` — fake jsPDF :53-…, render :403, pageTexts
    :416, HEADER/FOOTER :439-457, chart page check :594-611, real Sarabun font :737-…, the run :1094-…;
  - `src/services/__tests__/phase67fCrossheadSpeedTexts.test.ts` — STANDARDS :107, PICKED :112, SPEC_INPUTS :120,
    rowsOf :134, specRows :149, recalc :164, evaluate/textsOf :218-245 (the speed values and sentences);
  - `src/services/__tests__/phase67cRecordStandardsTables.test.ts` — stopwatch() :74, speedRecord() :140 (a record
    whose `recordStandardSnapshots.SW` puts the stopwatch in the Reference Standards table).
- Record table width rule: `src/services/pdf-renderers/renderRecordTable.ts` — `computeRecordTableLayout` :959
  returns `colWidths`, `cellFontSize`, `headerFontSize` (:940-949); auto widths floor 36 pt :371, then font shrink
  to 6 pt :380, then ellipsis (default `overflowMode` 'ellipsis' :1185); `renderRecordTable` calls it at :1194
  with the parameters to reuse.
- Verified by the planner from `docs/reference/Example-Crosshead Speed.xlsb` (2026-11-02): Report footer
  "LAB-FM-CP-04-002 Rev.01 Eff. 10-03-2026"; Report table rows 69-71 (9 columns: Setting Speed | Actual Speed Run
  1-3, Average | Relative Error | Coverage Factor-k | Expanded Uncertainty-U | Class of Machine); class table A-F
  ±0.5/1.0/2.0/5.0/10.0/20.0; the basis sentence quoted in Task 2.

Owner rulings 2026-11-02 (67G): one 12-column table per direction on A4 portrait, the font may shrink; Error Run 1-3
and Repeatability % to 2 significant figures; Setting to the decimals of r, actual speeds and Average 5 decimals, k 2
decimals, U 2 significant figures; class-basis table with Relative Error and Relative Repeatability; method sentence
names the standard by its title; the recorder template is published and the Draft preview checked only after 67H.
Carried over: texts never `{DIR_UNIT}`; dates "MMMM D, YYYY" (as 66B); Sarabun everywhere; Calibrated by = Job Staff
name only; header from Company settings.

The problem: there is no certificate PDF template for Crosshead Speed. The Displacement scripts are hard-wired to
Displacement columns, blocks and wording, so a new script is needed.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_67G_PROMPT_CROSSHEAD_SPEED_CERTIFICATE.md — this file
  - scripts/createCrossheadCertificatePdfTemplate.ts — the 64C script, code to copy (do NOT edit)
  - scripts/createCrossheadCertificateRev2PdfTemplate.ts — dates and chart page to copy (do NOT edit)
  - src/services/__tests__/phase66bCrossheadCertificateRev2.test.ts — the test harness to copy
  - src/services/__tests__/phase67fCrossheadSpeedTexts.test.ts — the speed values and sentences to copy
  - src/services/__tests__/phase67cRecordStandardsTables.test.ts — stopwatch() / speedRecord() only
  - src/services/__tests__/fixtures/crossheadE2658CertificateTemplate.ts — the recorder template (do NOT edit)
  Do not survey anything else. The line anchors above are the map; report any that are off.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui. Save `git status --short` to a scratch file outside the repo.
Baseline: npx.cmd vitest run --testTimeout=30000, full output kept (expected 262 files / 4690 tests).

## Task 1 — the gate: write the test first
New file src/services/__tests__/phase67gCrossheadSpeedCertificate.test.ts. Every expected string comes from THIS
prompt, never copied from a render. Record: SPEC_INPUTS on CAL-DMN-001, stopwatch CAL-ELC-001 picked and frozen
(recordStandardSnapshots.SW), r 0.01 mm/min, rounds 1-12 = 26.4, all ticked, REMARK empty — as the 67F/66B harnesses.
  1. Both directions: 5 pages. Page 3 (Ascending) and page 4 (Descending) table body = the 11 rows below, in order,
     each cell exactly (both directions use the same inputs). "Page n of 5" on every page.
       2.00 | 2.00088 | 2.00127 | 2.00830 | 2.00348 | -0.044 | -0.064 | -0.41 | 0.37 | 2.04 | 0.60 | A
       5.00 | 5.02231 | 5.01761 | 5.02356 | 5.02116 | -0.44 | -0.35 | -0.47 | 0.12 | 2.00 | 0.74 | A
       10.00 | 10.03354 | 10.04921 | 10.00756 | 10.03010 | -0.33 | -0.49 | -0.076 | 0.41 | 2.13 | 0.47 | A
       20.00 | 19.99154 | 20.08526 | 20.02864 | 20.03515 | 0.042 | -0.42 | -0.14 | 0.47 | 2.87 | 0.48 | A
       30.00 | 30.03255 | 30.04720 | 30.02027 | 30.03334 | -0.11 | -0.16 | -0.068 | 0.090 | 2.03 | 0.35 | A
       40.00 | 39.92561 | 40.04349 | 39.90408 | 39.95773 | 0.19 | -0.11 | 0.24 | 0.35 | 4.53 | 0.54 | A
       60.00 | 60.02848 | 60.04543 | 60.15258 | 60.07550 | -0.047 | -0.076 | -0.25 | 0.21 | 3.31 | 0.35 | A
       100.00 | 100.00543 | 100.14343 | 100.33900 | 100.16262 | -0.0054 | -0.14 | -0.34 | 0.33 | 4.53 | 0.47 | A
       150.00 | 149.99397 | 150.31616 | 149.93999 | 150.08337 | 0.0040 | -0.21 | 0.040 | 0.25 | 3.31 | 0.35 | A
       200.00 | 199.92547 | 200.06345 | 200.08122 | 200.02338 | 0.037 | -0.032 | -0.041 | 0.078 | 2.13 | 0.35 | A
       250.00 | 249.93068 | 250.37270 | 249.66080 | 249.98806 | 0.028 | -0.15 | 0.14 | 0.28 | 4.53 | 0.42 | A
     (Planner's figures from spec §8 inputs, no intermediate rounding, half away from zero. If the renderer prints a
     different minus sign or rounding, STOP and report — do not edit the expected text to match.)
     Above each table: "Machine Resolution: 0.01 mm/min" and "Mode of Calibration:   Ascending" / "…Descending".
     Page 1: MODE "Ascending and Descending"; ENV per 67F with 26.4 ± 0.0 °C for both directions; the five
     record dates in "MMMM D, YYYY". Page 2: the Task 2 method / uncertainty / basis paragraphs, the class table
     strings, and the Reference Standards table listing the thermometer, then the stopwatch CAL-ELC-001, then
     CAL-DMN-001, with Manufacturer. Page 5: heading "- Calibration Curve -", 11+1 markers per line (as 66B),
     legends Ascending and Descending, "- End of Certificate -" under the chart and on no other page.
  2. Ascending only: 4 pages (1, 2, Ascending, chart with the Ascending line only); Descending only likewise.
     A Draft preview lists exactly what 66B's lists as missing.
  3. 20 points per direction (SPEC_INPUTS + its first 9): still 5 pages, all 20 Settings printed in order.
  4. Real Sarabun font (as 66B test 4): every text element fits its box; the Remark box holds a 3-line remark.
     AND for the results table: call computeRecordTableLayout with the real jsPDF + Sarabun and the same parameters
     renderRecordTable passes at :1194 (confirm them by reading :1110-1194), for the 11-row record and the 20-row
     record. Assert cellFontSize > 6 and that no body or header text is wider than its column at the returned size.
     Print colWidths, cellFontSize and headerFontSize to the test output — they go in the RESULT.
  5. The template's shape: name, scope 'calibrationRecords', A4 portrait, 5 pages, direction rules (page 3 performed
     AS, page 4 performed DS, pages 1, 2, 5 always); the table element's columns, header rows and number formats
     exactly as Task 2; no box overlaps, every box inside A4; unique ids `cs-p<page>-<name>`; every font Sarabun;
     no text contains "{DIR_UNIT}"; non-ASCII characters only ±, ≈ and °; createTemplate -> getTemplate read-back and
     the script's document = createTemplate's, key for key (as 66B §5).
  6. The run (fake db, as 66B §6): report only by default, --apply writes ONE document to pdf_templates, a second
     --apply stops on the name, stops on Tension/Compression directions, stops naming a missing block (REM) or
     column (M_REP), stops on two recorder templates with the name; parseArgs.
Run it alone before the script exists: it must FAIL (module not found). Keep that output for the RESULT.

## Task 2 — the script
New file scripts/createCrossheadSpeedCertificatePdfTemplate.ts. Copy code from the 64C/66B scripts; the ONLY imports
allowed from them are ascendingAndDescending, buildPdfTemplateDocument and the types ScriptDb, ScriptDocSnapshot,
ScriptOptions, ScriptOutcome (from createCrossheadCertificatePdfTemplate.ts) and LONG_DATE_FORMAT (from the Rev.2
script). Everything else is written in this file, so a later Displacement edit cannot change Speed.
  - Name "Crosshead Speed ASTM E2658 Certificate"; usage
    npm.cmd run create:crosshead-speed-certificate -- --recorder-template "<exact name>" [--apply].
  - Checks as 64C (:583-…), with this file's own lists: blocks MODE, RANGE, ENV, RES, REM; the 12 columns above.
  - Page 1 = the 64C page 1 (:352-391) with the five dates "MMMM D, YYYY" (66B LONG_DATE_IDS).
  - Footer form number: LAB-FM-CP-04-002 Rev.01 Eff. 10-03-2026. Other footer/header texts as 64C.
  - Page 2: headings and labels as 64C; paragraphs exactly:
      method: "This device was calibrated using reference standards traceable to the SI unit system. The process
        follows internal procedure SCS-CP-04 and complies with ASTM E2658-15 requirements. It is recommended that
        verification be performed in accordance with the latest published issue of ASTM E2658, Verification of
        Speed for Material Testing Machines."
      uncertainty: the 64C STATIC_TEXT.uncertainty text, unchanged (:218-222).
      basis: "In accordance with ASTM E2658-15, the machine class is assigned based on the maximum permissible
        limits as shown in the reference table below."
    Class table, 3 columns, 2 header rows + 6 rows, drawn like 64C :397-414:
      Class of | Relative Error | Relative Repeatability
      Machine  | %              | %
      A ± 0.5 ± 0.5 · B ± 1.0 ± 1.0 · C ± 2.0 ± 2.0 · D ± 5.0 ± 5.0 · E ± 10.0 ± 10.0 · F ± 20.0 ± 20.0
      (a space after ±, as 64C :241). Move "Reference Standards:" and its table (showManufacturer, dueDateFormat
      LONG_DATE_FORMAT, height 126) down by the two extra rows (32 pt).
  - Pages 3 (AS) and 4 (DS), "- Measurement Results -": header, heading at 116, RES left / "Mode of Calibration:
    <name>" right at 138 (as 64C resAndMode), the record table at y 158, width 539, height 450, section M, the
    12 columns in the order above, fonts and styles as 64C recordTable, header rows:
      Setting | Actual Speed (colSpan 4) | Relative Error (colSpan 3) | Relative | Coverage | Expanded | Class
      Speed | Run 1 | Run 2 | Run 3 | Average | Run 1 | Run 2 | Run 3 | Repeatability | Factor-k | Uncertainty-U | of
      mm/min | mm/min | mm/min | mm/min | mm/min | % | % | % | % | C.F. 95.45% | % | Machine
    number formats: M_S { decimals 0, mode 'uucResolution' }; M_V1-3, M_VAVG { decimals 5 }; M_E1P-3, M_REP,
    M_REPU { decimals 0, mode 'significant2' }; M_K { decimals 2 }; M_CLS none. REM sentence at y 616, height 56.
    No End of Certificate on these pages.
  - Page 5, always: header/footer, heading "- Calibration Curve -", chart as 66B :155-188 with X M_S
    "Speed Setting (mm/min)", Y M_VAVG "Average Actual Speed (mm/min)", series Ascending/Descending,
    "- End of Certificate -" under it.
  - Report lines as 66B (pages with element counts and when each prints).

## Task 3 — run and checks
The new test alone (all green), then the full suite (full output kept), then a scratch-tsconfig type check of the
script and the test outside the repo (as PHASE_67F_RESULT §2), npx.cmd tsc --noEmit, npm.cmd run build — one after
another, never at the same time.

## Task 4 — package.json
Add ONE line after create:crosshead-certificate-rev2:
    "create:crosshead-speed-certificate": "tsx scripts/createCrossheadSpeedCertificatePdfTemplate.ts"
Nothing else in package.json changes.

## Task 5 — owner steps (write them in the RESULT in Thai; do NOT run the script)
  1. Credential line and npm.cmd form as PHASE_67F_RESULT §7 step 2.
  2. Report only with --recorder-template "Crosshead Speed ASTM E2658"; list the exact lines he must see
     (read them from the script, do not guess): 5 pages with element counts.
  3. Then --apply; the line it must end with.
  4. Say plainly: no publish, no preview, no test record now — that is after 67H (owner ruling).

## Task 6 — Report
Write docs/PHASE_67G_RESULT.md: pre-work output; test counts before/after (files and tests) with every failing test
named; the failing-first run of Task 1; the printed colWidths / cellFontSize / headerFontSize for 11 and 20 rows;
the template as built (pages, element counts, header rows and number formats printed from the template, not
hand-copied); git status before/after; type check, tsc and build exit codes; Task 5 steps; anything in this prompt
that proved wrong.
Then change ONLY the 67G row's last cell in docs/PHASE_67F_STATUS.md to
`Built, awaiting planner verification`. Do not rename or move any docs file.

## Constraints
  - Touch ONLY: the new script, the new test, the one package.json line, docs/PHASE_67G_RESULT.md and the one
    status cell. Anything else, stop and ask.
  - Do NOT edit any existing script, fixture, test, renderer or src/ file. Do NOT modify existing tests. If you think
    you must, stop and explain.
  - Do NOT change renderer code or widen any exclusion to make the table fit — stop and report instead.
  - Do NOT add dependencies. Do NOT run the script against Firestore. Do NOT publish. Do NOT commit.
  - Work only in C:\Users\seela\Desktop\LIMS-New — never GitHub or any cloud copy.
  - No data-record PDF (67H), no recorder-template change, no Force or Displacement change.
  - If a stated fact in this prompt turns out to be wrong (a line anchor, an expected string or number you can prove
    differs from the rule given, a name), STOP and report it. Assume this prompt contains an error and find it.
```

## Done when
`docs/PHASE_67G_RESULT.md` shows: the gate failed first, then the new test green with every table string in Task 1
equal; 262 → 263 test files, no existing test changed; the 12-column table drawn with no ellipsis and its font sizes
stated; tsc, type check and build exit 0; git status = only the new script, the new test, package.json, the RESULT and
the status file. Then the owner runs the script (report, then --apply) and sees 5 pages listed and the "Written:" line.
The certificate itself is checked in Preview Certificate (Draft) after 67H.
