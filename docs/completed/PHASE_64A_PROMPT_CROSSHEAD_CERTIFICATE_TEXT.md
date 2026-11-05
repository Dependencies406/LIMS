# Phase 64A — Crosshead certificate sentences in the recorder template

## Model and effort
**Claude Opus 5.5 · Effort: High**
No application code: one new template file and one new test, the same shape as Force Phase 50H1. The hard part is
six text blocks whose filled sentences must be exact to the character (×, ±, °, spacing, rounding of the mean
temperature). A wrong character is a silent error on a certificate, so High, not Sonnet.
STOP (do not work around) if any sentence below cannot be written with what a report-text placeholder `{…}` already
supports: that needs a code change this phase does not authorise.

## Context for a fresh session
- Status: `docs/PHASE_63A_STATUS.md`. Spec: `docs/CROSSHEAD_E2309_SPEC.md` §6–§7. Previous RESULT:
  `docs/completed/PHASE_63_RESULT.md` (the Crosshead template and its test).
- The Crosshead recorder template: `src/services/__tests__/fixtures/crossheadE2309Template.ts` — record inputs
  :67 (INS1–6, checkboxes ASC and DES), directions :80-82 (AS enabledBy ASC, DS enabledBy DES), environment rounds
  :88-92 (round 1 Ascending start, 2 Ascending end, 3 Descending start, 4 Descending end), custom functions from :101
  (`letter`, `llm` = 400/200/100/67 for class 1–4), summary fields :227 (CLSN number 1–4 or 99, CLS letter or "N/A",
  LL = `"-"` when CLSN >= 99 else llm(CLSN) × UUC_RES), `CROSSHEAD_TEMPLATE` :253. It has NO `reportBlocks`.
- Its test, harness to COPY (test files export nothing): `src/services/__tests__/phase63CrossheadTemplate.test.ts`
  STANDARDS :30-37 (DMN_001 and SYNTHETIC), SPEC_INPUTS :40-52 (job SCS-CAL-26040), rowsOf :77-78, ENVIRONMENT :81
  (rounds 1–4 all 26.4 °C), ticks :84-88, the class N/A rows :218 (`[[2,2,2,2],[50,45,45,45]]` with SYNTHETIC).
- The Force model to follow: `src/services/__tests__/fixtures/forceIso7500CertificateTemplate.ts` (TEXTS :97,
  blocks :159, template :169-175) and its test `src/services/__tests__/phase50h1ForceCertificateText.test.ts`
  (imports :39-50; `forceEnv` → `environmentToEnvMap` and `evaluateDirection` → `evaluateMockup(…, textNames)`
  :181-203; `textsOf` :205 fails on any unresolved entry).
- Signatures: `evaluateMockup` `src/services/recorderTemplateMockup.ts:339-348` (6th argument = DIR_NAME, DIR_UNIT,
  UUC_UNIT, REMARK); `environmentToEnvMap` `src/services/recordEnvironment.ts:146-152` (sets `ENV_TEMP_R<n>` :155,
  `UUC_RES` :159); `verifyTemplate` `src/services/recorderTemplateValidation.ts:561`; `buildTemplateDocument`
  `scripts/importRecorderTemplate.ts:156` (copies `reportBlocks`, :174).
- Variable names in a block: `REC_ASC`, `REC_DES`, `DIR_IS_AS`, `DIR_IS_DS` (`evaluator.ts:459-480`), `ENV_TEMP_R1..R4`,
  `UUC_RES`, `SUMMARY_*`, `col_min`/`col_max`, custom functions. `FIXED`, `NUMTEXT`, `DECIMALS` exist only inside `{…}`.
  `DIR_UNIT` must NOT be used: Crosshead has no reporting unit, so it reads as awaiting input
  (`textFunctions.ts:105-120`; PHASE_60_RESULT §1 G). Write "mm" literally. `UUC_UNIT` (Job item unit) is allowed.
- Front page: an element with no direction joins each performed direction's sentence with "; " and skips empty ones
  (`src/services/pdf-renderers/certificateTextSource.ts:47-55`).

Owner decisions (2026-10-26, this session): split 64A (this) → 64B (code: two number displays for certificate
tables) → 64C (certificate PDF script). The old draft "Crosshead Displacement ASTM E2309" (no blocks) is deleted
by the owner himself; the new one is imported under the SAME name and tied to equipment type
"UTM-Crosshead Displacement". Remark = the technician's free remark only, no automatic sentence. Static paragraphs,
"Calibrated by", per-direction page headings and number formats are 64B/64C, not here.

The problem: the certificate sentences of spec §7 exist nowhere; the Crosshead template has no report blocks.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_64A_PROMPT_CROSSHEAD_CERTIFICATE_TEXT.md — this file
  - src/services/__tests__/fixtures/crossheadE2309Template.ts — the base you extend (do NOT edit it)
  - src/services/__tests__/phase63CrossheadTemplate.test.ts :1-105 and :216-225 — harness to copy
  - src/services/__tests__/fixtures/forceIso7500CertificateTemplate.ts :90-175 — block pattern
  - src/services/__tests__/phase50h1ForceCertificateText.test.ts :39-215 — text-evaluation harness
  - src/modules/recorder/formula/textFunctions.ts :1-125 — FIXED / NUMTEXT / placeholders
Do not survey anything else. Work only in the local folder C:\Users\seela\Desktop\LIMS-New; never GitHub or a
cloud copy.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui. Uncommitted work is normal; do not commit, do not ask the owner to commit.
Baseline: `npx vitest run --testTimeout=30000` (not `npm test`, it writes test-results/). Status file says
243 files / 4136 tests.

## Task 1 — the gate (nothing else starts until this is reported)
Create src/services/__tests__/phase64aCrossheadCertificateText.test.ts FIRST with every expected string in Task 3,
importing CROSSHEAD_CERT_TEMPLATE from the not-yet-written file. Run it: it must fail because the file does not
exist. Then write Task 2 and make it pass. If a placeholder raises an error because a name or function is not
available inside `{…}`, STOP and report the exact error.

## Task 2 — the new template file
New file src/services/__tests__/fixtures/crossheadE2309CertificateTemplate.ts exporting
CROSSHEAD_CERT_TEMPLATE = { ...CROSSHEAD_TEMPLATE, reportBlocks } — name stays
'Crosshead Displacement ASTM E2309', every other field unchanged (no new columns, no new summary fields).
reportBlocks: six kind 'text' blocks, in this order (pattern of FORCE_CERT_REPORT_BLOCKS):
  1 MODE   'Mode of calibration'
           both ASC and DES ticked: AS gives "Ascending and Descending", DS gives "" (front page shows one phrase);
           only one ticked: DIR_NAME. Use REC_ASC / REC_DES / DIR_IS_DS (as Force uses REC_TENS/REC_COMP/DIR_IS_C).
  2 RANGE  'Calibration range'
           "{DIR_NAME}: <NUMTEXT col_min(M_PT)>-<NUMTEXT col_max(M_PT)> mm"
  3 ENV    'Environmental condition'
           "{DIR_NAME}: Temperature <m> ± 2 °C", m = ROUND(AVERAGE(start, end), 1) of THAT direction's rounds
           (AS: R1, R2; DS: R3, R4; branch on DIR_IS_AS so the other direction's rounds are never read),
           printed FIXED(m, 1). "± 2 °C" is fixed text (the lab's own stability criterion, spec §7). No humidity.
  4 RES    'Machine resolution'
           "Machine Resolution: <NUMTEXT(UUC_RES)> {UUC_UNIT}"   (one space after the colon)
  5 LLV    'Lower limit of verification'
           "The Lower Limit of Verification = r × <NUMTEXT llm(SUMMARY_CLSN)> = <NUMTEXT SUMMARY_LL> mm for class
           <SUMMARY_CLS>"; when SUMMARY_CLSN >= 99 the whole sentence is "-" (one placeholder per piece, as Force LLV)
  6 REM    'Remark'
           "Remark: " followed by REMARK when REMARK is not blank; "" when it is blank. Nothing automatic.
Characters as escapes in the file (house rule, see the header of crossheadE2309Template.ts): × = \u00d7,
± = \u00b1, ° = \u00b0.

## Task 3 — the test (phase64aCrossheadCertificateText.test.ts)
Harness: copy STANDARDS, SPEC_INPUTS, rowsOf from the 63 test; build the env with environmentToEnvMap(rounds, null,
{ uucResolution: '0.01', uucUnit: 'mm' }, { checkboxIds, values }, { directionIds, current }) and evaluate with
evaluateMockup(CROSSHEAD_CERT_TEMPLATE, rows, env, STANDARDS, {}, { DIR_NAME, DIR_UNIT: '', UUC_UNIT: 'mm', REMARK }).
Every case asserts the block ids in order and NO unresolved entry in any block.
  a. verifyTemplate(CROSSHEAD_CERT_TEMPLATE) is [].
  b. SCS-CAL-26040 (SPEC_INPUTS, DMN_001), all checkboxes ticked, rounds 1-4 = 26.4, REMARK '':
       MODE   AS "Ascending and Descending"                 DS (same rows) ""
       RANGE  AS "Ascending: 25-300 mm"                     DS "Descending: 25-300 mm"
       ENV    AS "Ascending: Temperature 26.4 ± 2 °C"       DS "Descending: Temperature 26.4 ± 2 °C"
       RES    both "Machine Resolution: 0.01 mm"
       LLV    both "The Lower Limit of Verification = r × 400 = 4 mm for class A"
       REM    both ""
  c. Rounds 26.4, 26.5, 25.0, 25.2 (otherwise b): ENV AS "Ascending: Temperature 26.5 ± 2 °C" (26.45 rounds half
     away from zero, as Excel ROUND), DS "Descending: Temperature 25.1 ± 2 °C".
  d. Only ASC ticked, rounds 3-4 not recorded: MODE AS "Ascending", ENV AS "Ascending: Temperature 26.4 ± 2 °C".
     Only DES ticked, rounds 1-2 not recorded, evaluate DS: MODE "Descending", ENV "Descending: Temperature 26.4 ± 2 °C".
  e. Class B: rows [[10, 9.93, 9.93, 9.93], [25, 25.0018, 25.0022, 25.00232]] with DMN_001 (row 1: |e| 0.07 mm and
     0.705 % pass B, not A): RANGE "Ascending: 10-25 mm",
     LLV "The Lower Limit of Verification = r × 200 = 2 mm for class B".
  f. Class N/A: the 63 test's rows [[2,2,2,2],[50,45,45,45]] with SYNTHETIC: LLV "-".
  g. REMARK 'Machine was serviced before calibration.': REM "Remark: Machine was serviced before calibration."
  h. buildTemplateDocument(CROSSHEAD_CERT_TEMPLATE, 'eqt', 'uid', () => 'ts') carries the six blocks unchanged and
     name 'Crosshead Displacement ASTM E2309'; sections, summaryFields, customFunctions, recordInputs, directions,
     environmentRounds and standardCategories deep-equal those of CROSSHEAD_TEMPLATE.
  Keep as a comment in the test the deliberate differences from the Excel Report sheet: D17 both directions in one
  phrase · D18/D26 one part per direction with its name · D26 humidity removed (owner 2026-10-22) · B68 class and
  multiplier from the direction's class, "×" with single spaces (Excel: fixed "r * 400  = … for class A") ·
  REM is new (Excel has no Remark).

## Task 4 — owner steps (write them in the RESULT in Thai, do NOT run --apply)
  1. In LIMS: delete the old draft "Crosshead Displacement ASTM E2309" (Recorder Templates) — his own step.
  2. npm.cmd run import:template -- --file src/services/__tests__/fixtures/crossheadE2309CertificateTemplate.ts
       --export CROSSHEAD_CERT_TEMPLATE --equipment-type "UTM-Crosshead Displacement" --by <his email>
     report only (state the lines he must see), then the same with --apply. If the type name is not found the
     script stops and writes nothing (`importRecorderTemplate.ts:228-240`) — he then checks the exact spelling.
  3. Recorder Templates → open it (draft) → Test Data: Job item Resolution 0.01, Unit mm; tick Ascending; type the
     25 mm and 50 mm rows of the 63 owner check; press "Show certificate text": the six sentences appear with the
     values to expect (write them), no red [unresolved]. Do NOT publish (64C does that step).

## Task 5 — Report
Write docs/PHASE_64A_RESULT.md: pre-work output; test counts before/after (files and tests); the failing-first run
of Task 1; the full text of the six blocks; git status before/after (only the two new files + this RESULT); a
scratch-tsconfig type check of the two new files (outside the repo, as PHASE_63_RESULT §2 did, because tsconfig
excludes __tests__); `npm.cmd run build` exit code; Task 4 steps; anything in this prompt that proved wrong.

## Constraints
  - Touch ONLY the two new files named above and docs/PHASE_64A_RESULT.md. Anything else, stop and ask.
  - Do NOT edit crossheadE2309Template.ts, phase63CrossheadTemplate.test.ts, any Force file, scripts/, src/ outside
    the two new files, firestore.rules, package.json, or any docs file other than the RESULT.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT run the import. Do NOT publish. Do NOT commit.
  - Do NOT change formula-engine or PDF code to make a sentence work — stop and report instead.
  - Do NOT add columns, summary fields, number formats or static paragraphs (64B/64C).
  - If a stated fact in this prompt turns out to be wrong (a line anchor, an expected string you can prove
    differs from the rule given, a variable name), STOP and report it. Assume this prompt contains an error and
    find it.
```

## Done when
`docs/PHASE_64A_RESULT.md` shows: the new test green with every string in Task 3 b–g equal; 243 → 244 test files,
no existing test changed; build exit 0; git status = only the two new files + the RESULT. Then the owner deletes
the old draft, imports the new one under the same name on "UTM-Crosshead Displacement", and sees the six sentences
in Test Data → "Show certificate text" with no [unresolved].
