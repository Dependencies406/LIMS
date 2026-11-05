# Phase 65A — Crosshead recorder template Rev.2 (source data for the data record)

## Model and effort
**Claude Opus 5.5 · Effort: High**
No application code: one new template file and one new test, the same pattern as Force Rev.3 (Phase 54C2). The hard part
is proving nothing already approved moved: every Phase 63 column and summary value and every Phase 64A/64A2 certificate
sentence must come out identical, while 2 columns and 6 text blocks are added. A slip prints a plausible wrong number on
a certificate, and nothing warns. That is why this is High, not Sonnet.
STOP (do not work around it) if:
- `verifyTemplate` refuses a new column or block;
- any new block placeholder raises an error or leaves an unresolved entry in cases c–e;
- any value of the current template (CROSSHEAD_CERT_TEMPLATE) changes.

## Context for a fresh session
- Series status: `docs/PHASE_64C_STATUS.md` (row 65). Spec: `docs/CROSSHEAD_E2309_SPEC.md` §1, §8, §9.
  Pattern: `docs/completed/PHASE_54C2_PROMPT_FORCE_RECORDER_REV3.md` and `PHASE_54C2_RESULT.md`.
  Previous result: `docs/completed/PHASE_64C_RESULT.md` (after: 248 files / 4276 tests; the known worker RPC timeout
  `Timeout calling "onTaskUpdate"` makes vitest exit 1 with no failing test; run with `--testTimeout=30000`).
- Current template, the one the owner published in 64C: `src/services/__tests__/fixtures/crossheadE2309CertificateTemplate.ts`
  (3,788 bytes): `TEXTS` :45-71 (six blocks MODE, RANGE, ENV, RES, LLV, REM), `CROSSHEAD_CERT_REPORT_BLOCKS` :73-81,
  `CROSSHEAD_CERT_TEMPLATE` :83-86 (= CROSSHEAD_TEMPLATE + reportBlocks). ENV reads this direction's rounds with
  `<rounds 1-6> if DIR_IS_AS == 1 else <rounds 7-12>` (:29-34), and 64A test d proves the untaken branch is never read
  when the other direction's rounds are not recorded.
- Base: `src/services/__tests__/fixtures/crossheadE2309Template.ts` (14,324 bytes): `CROSSHEAD_ENVIRONMENT_ROUNDS` :88-101
  (round i+1 = entry i: Ascending Run 1 start, Run 1 end, Run 2 start, Run 2 end, Run 3 start, Run 3 end = R1..R6;
  Descending the same = R7..R12), `FORMULAS` :174-215 (last column LLD :214), `CROSSHEAD_COLUMNS` :217-226 (order =
  position), `CROSSHEAD_TEMPLATE` :261-289 (id `crosshead-astm-e2309`, roundCount 12).
- `ReportBlock` `src/types/index.ts:1023`; its id matches /^[A-Z][A-Z0-9]*$/ and shares the section-id namespace (:1024).
- Test harnesses to copy (copy, do not import; test files export nothing):
  - columns: `src/services/__tests__/phase63CrossheadTemplate.test.ts` — `STANDARDS` :34, `SPEC_INPUTS` :40, `rowsOf` :77,
    `recalc` :90, `errorsOf` :106, `value` :128;
  - blocks: `src/services/__tests__/phase64aCrossheadCertificateText.test.ts` — `Variation` :110-121, `environment` :123,
    `evaluate` :130, `textsOf` :147 (it pins the block-id list; use a Rev.2 list).
- The certificate PDF (64C) keeps working on Rev.2 records:
  - its text elements name one block id each (REQUIRED_BLOCK_IDS, `scripts/createCrossheadCertificatePdfTemplate.ts:81`);
  - its record tables pick columns by id;
  - the record table's `recorderTemplateId` is authoring-time only, "NOT used by the renderer"
    (`src/modules/pdf-template-builder/types.ts:418-426`). New columns at the end and new blocks therefore change nothing
    on the certificate.
- `scripts/importRecorderTemplate.ts`: usage :27-28 / USAGE :74-75; it stops when any template with the same name exists,
  archived included (:17, :255-259), so Rev.2 needs a new name. `recorderTemplateService.ts` `publishTemplate` :462 (the
  one-active-template-per-equipment-type lock), `archiveTemplate` :546 (releases it).

The problem: the data record (Phase 65B) must print, per direction, the six run temperatures (Excel Raw Data "Environment
Condition"), a Machine Resolution column (Excel Relative Error col B) and an S.D. column (Excel Uncertainty Budget col B).
The current template has none of them as a printable value: a PDF prints a per-direction value only through a text block,
and a table prints only section columns.

Owner decisions (2026-10-26):
- the new template is "Crosshead Displacement ASTM E2309 Rev.2", made now, before the data-record script;
- data record = 7 pages Force-style; Relative Error adds Error (mm); Uncertainty Budget prints U_std, Bias_std, S.D., u_sd,
  u_cal, u_drift, u_bias, u_res, u_c, v_eff, k, U (mm), U (%), CMC (%), Report U (%) — all 65B, listed here only so the
  two new columns are understood;
- the test record SCS-CAL-26040 stays on the current template; he makes a new test record on Rev.2 for checking.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_65A_PROMPT_CROSSHEAD_REV2_TEMPLATE.md — this file
  - src/services/__tests__/fixtures/crossheadE2309CertificateTemplate.ts — the base you extend (do NOT edit it)
  - src/services/__tests__/fixtures/crossheadE2309Template.ts :85-101 and :160-289 — rounds, columns, template (do NOT edit)
  - src/services/__tests__/phase63CrossheadTemplate.test.ts :1-130 — column harness
  - src/services/__tests__/phase64aCrossheadCertificateText.test.ts :1-170 — block harness
  - scripts/importRecorderTemplate.ts :1-115 — flags, for the owner steps
Do not survey anything else. Work only in the local folder C:\Users\seela\Desktop\LIMS-New; never GitHub or a cloud copy.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui. Uncommitted work is normal; do not commit, do not ask the owner to commit.
Run `npx.cmd vitest run --testTimeout=30000` once and record the baseline (64C RESULT: 248 files / 4276 tests).

## Task 1 — the gate (nothing else starts until this passes)
Create src/services/__tests__/phase65aCrossheadRev2Template.test.ts FIRST, with every expectation in Task 3, importing
CROSSHEAD_REV2_TEMPLATE from the (not yet written) new file. Run it: it must fail because the file does not exist. Report
that run. Then write Task 2 and make it pass. STOP and report (do not change engine code) on any STOP condition above.

## Task 2 — the new template file
New file src/services/__tests__/fixtures/crossheadE2309Rev2Template.ts exporting CROSSHEAD_REV2_TEMPLATE =
CROSSHEAD_CERT_TEMPLATE with:
  - id 'crosshead-astm-e2309-rev2', name 'Crosshead Displacement ASTM E2309 Rev.2'; every other top-level field unchanged
    (createdAt/updatedAt/createdBy/updatedBy may be set to 2026-10-26 / 'phase65a' — say which you did);
  - section M columns = CROSSHEAD_COLUMNS unchanged (same objects, same order), then two formula columns appended, order
    numbers continuing after LLD, no numberFormat (65B sets decimals on the PDF element):
      id     label                              expression
      RESM   'Machine resolution (mm)'          UUC_RES
      SD     'S.D. of standard readings (mm)'   STDEV(M_B1, M_B2, M_B3)
    Do NOT rewrite USD to use M_SD; USD stays exactly as it is.
  - reportBlocks = CROSSHEAD_CERT_REPORT_BLOCKS unchanged (orders 0–5), then six kind 'text' blocks (orders 6–11, columns [],
    defaultRowCount 0, built exactly as CROSSHEAD_CERT_REPORT_BLOCKS builds its items). Values only, one decimal as the
    Excel's "0.0" temperature cells, this direction's round only (Ascending R1..R6, Descending R7..R12):
      id     label (builder)                     text
      DTS1   'Data record: start temp. Run 1'    {FIXED(ENV_TEMP_R1 if DIR_IS_AS == 1 else ENV_TEMP_R7, 1)}
      DTE1   'Data record: end temp. Run 1'      {FIXED(ENV_TEMP_R2 if DIR_IS_AS == 1 else ENV_TEMP_R8, 1)}
      DTS2   'Data record: start temp. Run 2'    R3 / R9
      DTE2   'Data record: end temp. Run 2'      R4 / R10
      DTS3   'Data record: start temp. Run 3'    R5 / R11
      DTE3   'Data record: end temp. Run 3'      R6 / R12
    All ASCII.
  A short header comment: what Rev.2 adds and why (data record, owner 2026-10-26), and that it is otherwise the 64A/64A2
  template.

## Task 3 — the test (phase65aCrossheadRev2Template.test.ts)
  a. verifyTemplate(CROSSHEAD_REV2_TEMPLATE) is [].
  b. Shape:
     - every top-level field except id, name, sections, reportBlocks (and the four dates/authors if you changed them) equals
       CROSSHEAD_CERT_TEMPLATE;
     - section M's first 37 columns deep-equal CROSSHEAD_COLUMNS; columns 37 and 38 are RESM and SD as in Task 2;
     - reportBlocks[0..5] deep-equal CROSSHEAD_CERT_REPORT_BLOCKS; reportBlocks[6..11] are DTS1, DTE1, DTS2, DTE2, DTS3, DTE3;
     - CROSSHEAD_CERT_TEMPLATE and CROSSHEAD_TEMPLATE are not mutated (compare with a deep copy taken before import use).
  c. Nothing moved — SPEC_INPUTS on CAL-DMN-001, r 0.01 mm, both directions, rounds 1-12 = 26.4:
     - no column of Rev.2 has an error, on any row;
     - for every row and every one of the 37 original column keys, and for every summary field, Rev.2's value equals
       CROSSHEAD_CERT_TEMPLATE's value for the same inputs exactly (toEqual, no tolerance);
     - the six original blocks' texts equal CROSSHEAD_CERT_TEMPLATE's texts exactly, both directions.
  d. New columns, same inputs, both directions:
     - RESM = 0.01 on every row;
     - SD against the Excel (Uncertainty Budget B15:B25, read by the planner from
       docs/reference/Example-Crosshead Displacement.xlsb on 2026-10-26), |difference| <= 1e-12:
         25 0.000272274371422641 · 50 0.00026153393661069 · 75 0.000190787840286594 · 100 0.000297040962382734 ·
         125 0.000439203825122822 · 150 0.000793242291691968 · 175 0.0157333362747231 · 200 0.000544426303542739 ·
         225 0.000170098010959488 · 275 0.000283607710267868 · 300 0.000525737577140384
     - on every row SD / SQRT(3) equals USD within 1e-15 (the two agree).
  e. New blocks (textsOf pattern with the 12-id list, no unresolved entry):
     - rounds 1-12 all 26.4: DTS1..DTE3 all "26.4", both directions;
     - rounds 1-6 = 26.4, 26.5, 26.4, 26.5, 26.4, 26.5 and rounds 7-12 = 25.0, 25.1, 25.1, 25.2, 25.2, 25.6:
         Ascending  DTS1 "26.4" DTE1 "26.5" DTS2 "26.4" DTE2 "26.5" DTS3 "26.4" DTE3 "26.5"
         Descending DTS1 "25.0" DTE1 "25.1" DTS2 "25.1" DTE2 "25.2" DTS3 "25.2" DTE3 "25.6"   ("25.0" keeps its zero)
     - only Ascending ticked, rounds 7-12 not recorded, Ascending evaluated: as above, nothing unresolved;
       only Descending ticked, rounds 1-6 not recorded, Descending evaluated: the same.
  f. buildTemplateDocument(CROSSHEAD_REV2_TEMPLATE, 'eqt', 'uid', () => 'ts') has name
     'Crosshead Displacement ASTM E2309 Rev.2', 39 section-M columns ending RESM, SD, 12 reportBlocks, 12 environment rounds.

## Task 4 — owner steps (write them in the RESULT, in Thai, do NOT run anything against Firestore)
Write exact PowerShell commands with npm.cmd and the real flags (quote what you read in importRecorderTemplate.ts):
  1. Report-only import of crossheadE2309Rev2Template.ts / CROSSHEAD_REV2_TEMPLATE with --equipment-type
     "UTM-Crosshead Displacement" (the owner's name for it, 2026-10-26 — Claude Code cannot verify it; if the run stops on
     the type, he uses the type shown on the current Crosshead template) and --by his email; the expected report lines
     (Columns: 39, report blocks / rounds as printed); then the same with --apply.
  2. Recorder Templates → "Crosshead Displacement ASTM E2309 Rev.2" (draft) → Test Data: r 0.01 mm, tick Ascending, type the
     25 mm and 50 mm rows of SCS-CAL-26040; the two new columns show 0.01 and the S.D. values of Task 3d; Class A,
     Reported U 0.36 as before.
  3. The order of archiving the current "Crosshead Displacement ASTM E2309" and publishing Rev.2, confirmed from
     publishTemplate / archiveTemplate (as 54C2 RESULT did for Force).
  4. A new test Job on equipment type UTM-Crosshead Displacement, a record on Rev.2 with the SCS-CAL-26040 values (both
     directions), then Preview Certificate (Draft) with "Crosshead Displacement ASTM E2309 Certificate": it must read the
     same as his 64C check.
  Note for him: SCS-CAL-26040's test record stays on the current template; certificates are unaffected (see Context).

## Task 5 — Report
Write docs/PHASE_65A_RESULT.md containing:
  - the pre-work output;
  - test counts before and after (files and tests), and tsc;
  - the failing-first run of Task 1;
  - the 2 columns and 6 block texts as written;
  - the test file in full;
  - git status before and after (only the two new files and this RESULT should be new);
  - the Task 4 steps;
  - anything in this prompt that proved wrong.
Run `npx.cmd tsc --noEmit` (0 expected; note tsconfig excludes __tests__, so also type-check the two new files with a
scratch tsconfig OUTSIDE the repo, as 63/64C did) and the full suite with --testTimeout=30000; name any flaky test.
In docs/PHASE_64C_STATUS.md, replace row 65 with two rows: 65A (this phase, "Built, awaiting planner verification") and
65B "Crosshead data record PDF script — Not started". Change nothing else in it.
Housekeeping: the docs/ root should hold only PHASE_64C_STATUS.md, this prompt, your RESULT, CROSSHEAD_E2309_SPEC.md,
FORMULA_REFERENCE.md, .gitkeep and the folders. List anything else you find there; do not move it.

## Constraints
  - Touch ONLY: the new fixture, the new test, docs/PHASE_65A_RESULT.md, and row 65 of docs/PHASE_64C_STATUS.md.
    Anything else, stop and ask.
  - Do NOT edit crossheadE2309Template.ts, crossheadE2309CertificateTemplate.ts or any existing test.
    If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT change engine, renderer or script code.
  - Do NOT run the import script with --apply, publish, archive, or touch Firestore.
  - Do NOT commit, push, or move work to GitHub or any cloud copy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_65A_RESULT.md` shows the new test green, the whole suite at 249 files with no failing test, tsc 0, and only
   the two new files (+ RESULT, status row) changed.
2. The owner imports Rev.2 as a draft, sees 0.01 and the S.D. values in Test Data with Class A / 0.36 unchanged, archives
   the current Crosshead template, publishes Rev.2, and on a new Rev.2 test record Preview Certificate (Draft) reads the
   same as in his 64C check.
