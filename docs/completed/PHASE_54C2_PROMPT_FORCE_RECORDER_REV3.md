# Phase 54C2 — Force recorder template Rev.3

## Model and effort
**Claude Opus 5.5 · Effort: High**
This phase needs no application code: one new template file and one new test. The hard part is getting every number and
character exactly right. Twelve new columns must equal the fixed Excel UncBudget on every row, and 19 new text blocks must
fill to exact strings. A wrong formula prints a plausible wrong number on a backup record, and nothing warns about it. That
is why this is High, not Sonnet.
STOP (do not work around it) if any of these happen:
- a constant-only formula (`2`, `SQRT(3)`) is refused by `verifyTemplate`;
- a block placeholder raises an error;
- any Rev.2 value changes.

## Context for a fresh session
- Status: `docs/PHASE_54_STATUS.md`, row 54C2 and "Owner decisions for 54C". Pattern to follow: Phase 50H1
  (`docs/completed/PHASE_50H1_PROMPT_FORCE_CERTIFICATE_TEXT.md`, `PHASE_50H1_RESULT.md`), which built Rev.2 as a new file
  over the 49I template.
- Rev.2 file: `src/services/__tests__/fixtures/forceIso7500CertificateTemplate.ts` (8,054 bytes). Anchors:
  - `HELPER_COLUMNS` :32
  - `FORCE_CERT_COLUMNS` :40 (FORCE_COLUMNS + B20, NA, PTNZ)
  - `TEXTS` :97 (13 blocks)
  - `FORCE_CERT_REPORT_BLOCKS` :159
  - `FORCE_CERT_TEMPLATE` :169 (id `force-iso-7500-1-rev2`)
- Base file: `src/services/__tests__/fixtures/forceIso7500Template.ts` (12,643 bytes). Anchors:
  - `X = '"-" if M_PT == 0 else '` :155 (not exported)
  - `FORMULAS` :177 (DT :196, K :208, REPU :211)
  - `FORCE_COLUMNS` :214
- Types: `NumberFormat { notation: 'fixed' | 'scientific'; decimals }` `src/types/index.ts:599-603`; `RecordColumn.numberFormat`
  :680; `ReportBlock` :1008, whose id must match /^[A-Z][A-Z0-9]*$/ and shares the section-id namespace (:1009).
- Golden data: `src/services/__tests__/fixtures/forceIso7500Excel.ts` (`EXCEL`, 24,447 bytes). It was taken from
  `docs/reference/FORCE_RECORD_FINAL.xlsm`; the planner re-read the xlsm on 2026-10-21 and the values agree. Do NOT use
  `docs/reference/FORCE_RECORD_FINAL_CELLS.md` for numbers: it predates the Excel fixes (e.g. it shows UncBudget N8 = 0.28891,
  while the xlsm and the fixture have 0.0002889059824002727).
- Test harnesses to copy (copy, do not import; test files export nothing):
  - column values: `phase49iForceTemplate.test.ts` `STANDARDS` :55, `rowsOf` :66, `environment` :78, `recalc` :99
    (`recalculateRecord(...).rowResults[i]['M_<id>']`), `mismatch` :126;
  - text blocks: `phase50h1ForceCertificateText.test.ts` `rowsOf` :142, `environment` :151, `forceEnv`/`Variation` :164-193,
    `evaluateDirection` :195, `textsOf` :205.
- A certificate text element prints only the one block it names (`src/services/pdf-renderers/certificateTextSource.ts:22-40`,
  `source.blockId`). New blocks therefore change nothing on the certificate. The certificate's record tables pick columns by
  key, in their own order (`renderRecordTable.ts` `getRecordTableColumns`). New columns at the end therefore change nothing
  there either.
- `scripts/importRecorderTemplate.ts`: `buildTemplateDocument` :156. It never publishes and stops on a duplicate name (:13-20).
  One active template per equipment type is enforced by the `recorderTemplateActiveLocks` collection it names.

The problem: the data-record PDF (54C3) must print all 33 Excel UncBudget columns, and a header for each sheet. The Rev.2 template
lacks 12 of those columns. It also has no source for the per-direction header values, because a PDF can print a per-direction
value only through a report text block. Separately, the owner set column decimals on the live Rev.2 in the builder, and the
Rev.2 file does not have them. A Rev.3 built from the file without them would change the certificate's numbers.

Owner decisions (2026-10-21):
- the new template is called "Force ISO 7500-1 Rev.3";
- the 12 columns go at the END of section M, after PTNZ;
- the 19 blocks below are approved, including the 4 deliberate differences from the Excel listed under them;
- the standard's mV/V at residual zero is not recorded in LIMS; the data record will print "-" for it, so nothing is added
  for it here;
- the builder decimals on Rev.2 are exactly: F1, F2, F3, F3R = 2; QM, B, V = 3; A = 4; K, REPU = 2 (fixed). Nothing else
  was changed.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_54C2_PROMPT_FORCE_RECORDER_REV3.md — this file
  - src/services/__tests__/fixtures/forceIso7500CertificateTemplate.ts — the base you extend (do NOT edit it)
  - src/services/__tests__/fixtures/forceIso7500Template.ts :150-215 — X, FORMULAS, FORCE_COLUMNS
  - src/services/__tests__/phase49iForceTemplate.test.ts :38-150 — column harness and mismatch()
  - src/services/__tests__/phase50h1ForceCertificateText.test.ts :120-215 — block harness
  - src/modules/recorder/formula/textFunctions.ts :1-60 — FIXED / NUMTEXT inside {…}
Do not survey anything else. Work only in the local folder C:\Users\seela\Desktop\LIMS-New; never GitHub or a cloud copy.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui. Uncommitted work is normal; do not commit, do not ask the owner to commit.
Run `npm.cmd test` once and record the baseline (54C1 RESULT says 224 files / 3818 tests).

## Task 1 — the gate (nothing else starts until this passes)
Create src/services/__tests__/phase54c2ForceRev3Template.test.ts FIRST, with every expectation in Task 3, importing
FORCE_REV3_TEMPLATE from the (not yet written) new file. Run it: it must fail because the file does not exist. Report that run.
Then write Task 2 and make it pass. STOP and report (do not change engine code) if:
  - verifyTemplate refuses a constant-only formula column (PCAL `2`, the `SQRT(3)` columns);
  - any {…} placeholder in a new block raises an error or leaves an unresolved entry in cases b–f.

## Task 2 — the new template file
New file src/services/__tests__/fixtures/forceIso7500Rev3Template.ts exporting FORCE_REV3_TEMPLATE =
FORCE_CERT_TEMPLATE with:
  - id 'force-iso-7500-1-rev3', name 'Force ISO 7500-1 Rev.3'; every other top-level field unchanged;
  - section M columns = FORCE_CERT_COLUMNS, unchanged EXCEPT numberFormat { notation: 'fixed', decimals } on:
      F1, F2, F3, F3R → 2 · QM, B, V → 3 · A → 4 · K, REPU → 2
    then these 12 formula columns appended in this order (order numbers continue after PTNZ). X is the zero-row dash prefix,
    redeclared locally exactly as forceIso7500Template.ts:155:
      Excel  id      label                          expression
      G      SQ      'Eval., s(q) (%)'              X + STDEV(M_Q1, M_Q2, M_Q3)
      H      HREP    'Dist. factor u_rep'           X + SQRT(3)
      L      ERES    'Eval. (aF, aZ) (%)'           X + RSS(M_AZ, M_AF)
      M      MRES    'Dist. factor u_res'           X + SQRT(3)
      O      UCERT   'Cal. uncert. of std (%)'      STD_K4
      P      PCAL    'Dist. factor u_cal'           2
      R      TDRIFT  'Temp. drift x dT (%)'         M_DT * STD_K1
      S      STEMP   'Dist. factor u_temp'          SQRT(3)
      U      DSTD    'Drift of std (%)'             STD_K2
      V      VDRIFT  'Dist. factor u_drift'         SQRT(3)
      X      LIN     'Lin. approx. (%)'             STD_K3
      Y      YLIN    'Dist. factor u_lin'           SQRT(3)
    (No dash prefix on O–Y. The Excel computes them on the zero row too, as Rev.2's UCAL..USTD do.)
    No numberFormat on the new columns (54C3 sets data-record decimals on the PDF element).
  - reportBlocks = FORCE_CERT_REPORT_BLOCKS unchanged (orders 0–12), then these 19 kind 'text' blocks (orders 13–31,
    columns [], defaultRowCount 0, exactly as FORCE_CERT_REPORT_BLOCKS builds its items). Values only, no labels. Rounds:
    Tension Run 1 start/end = R1/R2, Run 2 = R3/R4, Run 3 = R5/R6, Run 3′ = R7/R8; Compression the same +8 (R9..R16).
      id        label (builder)             text
      DFN       'Data record: F_N'          {NUMTEXT(SUMMARY_FN)}
      DUNIT     'Data record: unit'         {DIR_UNIT}
      DRES      'Data record: r'            {NUMTEXT(UUC_RES)} {UUC_UNIT}
      DDT       'Data record: dT max'       {FIXED(col_max(M_DT), 1)}
      DTS1..3   'Data record: start temp. Run 1..3'   {NUMTEXT(<Tension round> if DIR_IS_T == 1 else <Compression round>)}
      DTS4      'Data record: start temp. Run 3′'     same for R7/R15, but "-" when REC_REV == 0
      DTE1..3   'Data record: end temp. Run 1..3'     as DTS with the end rounds
      DTE4      'Data record: end temp. Run 3′'       R8/R16, "-" when REC_REV == 0
      DZ1..3    'Data record: residual zero Run 1..3' {NUMTEXT(DIR_IN_Z1)} … Z3
      DF0       'Data record: f0'           {FIXED(SUMMARY_F0, 3)}
      DF0CLS    'Data record: class f0'     {NUMTEXT(SUMMARY_F0CLSN) if SUMMARY_F0CLSN < 99 else "N/A"}
      DWORST    'Data record: worst class'  {NUMTEXT(SUMMARY_WORSTN) if SUMMARY_WORSTN < 99 else "N/A"}
      DOVERALL  'Data record: overall class' {SUMMARY_CLS}
    Write "′" as String.fromCharCode(0x2032), as the Rev.2 file does. The DTS4/DTE4 condition must never read R7/R8/R15/R16
    when REC_REV == 0 (case c leaves those rounds out).
  A short header comment: what Rev.3 adds, owner decisions 2026-10-21, and the deliberate differences listed in Task 3g.

## Task 3 — the test (phase54c2ForceRev3Template.test.ts)
  a. verifyTemplate(FORCE_REV3_TEMPLATE) is [].
  b. Rev.2 kept:
     - every top-level field except id, name, sections and reportBlocks equals FORCE_CERT_TEMPLATE;
     - section M's first 42 columns equal FORCE_CERT_COLUMNS, except that numberFormat is added on exactly the 10 ids above with
       the stated decimals;
     - columns 42–53 are the 12 new ones in order;
     - reportBlocks[0..12] deep-equal FORCE_CERT_REPORT_BLOCKS;
     - reportBlocks[13..31] have the 19 ids in the order of Task 2.
  c. Golden, both directions, REV ticked (recalc pattern, with FORCE_REV3_TEMPLATE). On EVERY row:
     - no column has an error;
     - every Rev.2 column still equals EXCEL.directions[d].rows[i].excel, using mismatch() and the phase49i tolerances;
     - on the zero row, SQ, HREP, ERES and MRES are "-";
     - on every other row, with the same tolerances: SQ = UREP·√3, HREP = √3, ERES = URES·√3, MRES = √3 (Excel I = G/H and
       N = L/M), all against the fixture's Excel UREP and URES;
     - on every row: UCERT, DSTD and LIN = the row standard's K4, K2 and K3 from EXCEL.standards; PCAL = 2; TDRIFT = DT·K1
       (fixture summary DT); STEMP, VDRIFT and YLIN = √3.
     Spot values (from the xlsm, compare with the same tolerances):
     - Tension 2 kN: SQ 0.019967421705580104, ERES 0.0005003998401278721, UCERT 0.13, TDRIFT 0.003999999999999986;
     - Tension 50 kN: SQ 0.00032122579000943825, ERES 2.8284271247461902e-05, UCERT 0.11, DSTD 0.11.
  d. Blocks, golden, REV ticked (evaluateDirection/textsOf pattern with FORCE_REV3_TEMPLATE; textsOf expects all 32 ids, in
     order, and no unresolved entry):
     - the 13 Rev.2 blocks equal what FORCE_CERT_TEMPLATE gives for the same inputs;
     - the 19 new blocks equal (Tension | Compression):
         DFN "50" | "50"            DUNIT "kN" | "kN"          DRES "0.01 N" | "0.01 N"      DDT "0.4" | "0.4"
         DTS1..4 "25","25","25.1","25.1" | "25.3","25.3","25.4","25.4"
         DTE1..4 "25.3","25.3","25.4","25.4" | "25.6","25.6","25.7","25.7"
         DZ1..3 "0.02","0.02","0.03" (both)        DF0 "0.060"      DF0CLS "1"      DWORST "2"      DOVERALL "2"
  e. REV unticked, rounds 7, 8, 15 and 16 left out: DTS4 and DTE4 are "-" in both directions, the other 17 new blocks are as in d,
     and nothing is unresolved.
  f. Only Tension ticked (Compression rounds 9–16 left out), Tension evaluated: the temperatures are as in d and nothing is
     unresolved. Only Compression ticked (rounds 1–8 left out), Compression evaluated: the same.
  g. Zeros Z1–Z3 = 1, 1, 1 (otherwise golden), Tension: DZ1..3 "1"; DF0 "2.000"; DF0CLS "N/A"; DOVERALL "N/A"; DWORST "2".
     Keep this table as a comment in the test. Deliberate differences from the Excel (owner-approved 2026-10-21):
       UncBudget E4 prints a fixed "N" even though the values are in kN → DUNIT = the reporting unit ·
       RawData H13 prints r converted with 5 decimals ("0.00001") → DRES = r as recorded, "0.01 N" ·
       RelErr B44/E44/H44 print 5 decimals ("0.02000") → DZ = as typed, "0.02" ·
       RelErr D49–D51 print "2.0" → "2", as on the certificate.
  h. buildTemplateDocument(FORCE_REV3_TEMPLATE, 'eqt', 'uid', () => 'ts') has name 'Force ISO 7500-1 Rev.3', 54 section-M
     columns with the 10 numberFormats, and 32 reportBlocks.

## Task 4 — owner steps (write them in the RESULT, do NOT run --apply)
Write the exact commands, using npm.cmd, with the real --file / --export / --equipment-type / --by flags that
scripts/importRecorderTemplate.ts accepts (read its argument parsing, then quote what you read):
  1. Report-only run for forceIso7500Rev3Template.ts / FORCE_REV3_TEMPLATE / "Universal Testing Machine", then the same
     with --apply.
  2. Recorder Templates → "Force ISO 7500-1 Rev.3" (draft) → Test Data: tick Tension, type a few points, then press
     "Show certificate text". There should be 32 entries, none of them a red [unresolved]. In the grid, the 12 new columns
     come after PTNZ.
  3. The order of archiving Rev.2 and publishing Rev.3. Confirm from the code which order the one-active-template-per-type
     lock (recorderTemplateActiveLocks) requires, and write that order.
  Note for him: the certificate keeps working, because its tables select columns by id and its text elements name one block
  each. Records already pinned to Rev.2 (test records only) stay on Rev.2.

## Task 5 — Report
Write docs/PHASE_54C2_RESULT.md containing:
  - the pre-work output;
  - test counts before and after (files and tests);
  - the failing-first run of Task 1;
  - the 12 column definitions and 19 block texts as written;
  - the test file in full;
  - git status before and after (only the two new files and this RESULT should be new);
  - the Task 4 steps;
  - anything in this prompt that proved wrong.
Run `npx.cmd tsc --noEmit` (0 expected) and the full `npm.cmd test` twice; note any flaky test by name.
Housekeeping: the docs/ root should hold only PHASE_54_STATUS.md, this prompt, your RESULT, FORMULA_REFERENCE.md and .gitkeep.
List anything else you find there; do not move it.

## Constraints
  - Touch ONLY: the two new files named above and docs/PHASE_54C2_RESULT.md. Anything else, stop and ask.
  - Do NOT edit forceIso7500Template.ts, forceIso7500CertificateTemplate.ts, forceIso7500Excel.ts, any existing test,
    anything else under src/, scripts/, firestore.rules or package.json.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT run the import with --apply. Do NOT commit.
  - Do NOT change formula-engine or renderer code to make a column or block work. Stop and report instead.
  - Numbers come from the fixture and the spot values above, never from FORCE_RECORD_FINAL_CELLS.md.
  - If a stated fact in this prompt turns out to be wrong (a line anchor, a golden value, an expected string you can prove
    differs from the rule given), STOP and report it. Assume this prompt contains an error and find it.
```

## Done when
`docs/PHASE_54C2_RESULT.md` shows all of the following:
- the new test is green with every expectation in Task 3 a–h;
- test files went from 224 to 225, and no existing test was changed;
- tsc is 0;
- git status shows only the two new files and the RESULT.

Then the owner:
1. imports the template;
2. sees the 32 text entries and the 12 new columns in Test Data on "Force ISO 7500-1 Rev.3";
3. archives Rev.2 and publishes Rev.3, in the order the RESULT states.
