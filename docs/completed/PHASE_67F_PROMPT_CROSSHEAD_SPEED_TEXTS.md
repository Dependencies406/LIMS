# Phase 67F — Crosshead Speed: certificate sentences and data-record columns in the recorder template

## Model and effort
**Claude Opus 5.5 · Effort: High**
No application code: one new template file and one new test, the same pattern as Displacement 64A/64A2/65A. The hard
part is two things that fail silently: certificate sentences that must be exact to the character (±, °, spacing,
rounding of the mean temperature), and proof that none of the 46 approved Phase 67E values moves while 3 columns and
11 blocks are added. A slip prints a plausible wrong value on a certificate with no warning, so High, not Sonnet.
STOP (do not work around) if:
- a sentence below cannot be written with what a report-text placeholder `{…}` already supports;
- `verifyTemplate` refuses a new column or block;
- any value of CROSSHEAD_SPEED_TEMPLATE changes in case c.

## Context for a fresh session
- Status: `docs/PHASE_67E_STATUS.md` (last row 67E, "Next: 67F"). Spec: `docs/CROSSHEAD_E2658_SPEC.md` §1, §3, §7.
  Previous result: `docs/completed/PHASE_67E_RESULT.md` (after: 261 files / 4664 tests; run 1 had one unnamed failing
  test because the output was cut by `Select-Object -Last 20` — keep the FULL vitest output this time).
- Base, the owner's current draft (imported 2026-11-02, not published, no records):
  `src/services/__tests__/fixtures/crossheadE2658Template.ts` (13,635 B, 2026-10-31). Exports `CROSSHEAD_SPEED_COLUMNS`
  :209 (46 columns: 11 typed S, STD, ST1/EN1/TM1 … ST3/EN3/TM3, then 35 formulas; V1-V3 = actual speed per run,
  VAVG, USD = `STDEV(M_V1, M_V2, M_V3) / SQRT(3) / M_VAVG * 100`), `CROSSHEAD_SPEED_TEMPLATE` :235-266 (id
  `crosshead-astm-e2658`, name `Crosshead Speed ASTM E2658`, one section M :250, no `reportBlocks`, record inputs
  INS1-6, ASC, DES :76-85, directions AS/DS :89-92, 12 rounds :97-110 = AS Run 1 start, Run 1 end … Run 3 end (R1-R6),
  then DS the same (R7-R12)). Its header says "no report blocks (Phase 67F)" and "Copied from crossheadE2309Template.ts,
  not imported: a later Displacement edit must not change Speed" — keep that rule.
- The Displacement pattern to COPY (copy the code, do not import from these files):
  - sentences: `src/services/__tests__/fixtures/crossheadE2309CertificateTemplate.ts` — `ch`/PLUS_MINUS/DEGREE :22-25,
    `R`/`rounds`/`byDirection`/`mean`/`halfSpread` :29-39, TEXTS MODE :46-51, ENV :53-58, RES :59, REM :70,
    block building :73-81;
  - data-record pieces: `src/services/__tests__/fixtures/crossheadE2309Rev2Template.ts` — columns appended after the
    base :28-42, `temperature(n)` :47, DTS1…DTE3 :50-57, template :72-78.
- Test harnesses to COPY (test files export nothing):
  - values: `src/services/__tests__/phase67eCrossheadSpeedTemplate.test.ts` — STANDARDS :35-38, PICKED :41-44,
    SpeedInput/SPEC_INPUTS :47-62, rowsOf :86-99, specRows :101, ticks :107-111, recalc :113-127 (9th argument =
    the stopwatch pick), errorsOf :130-141, value :152;
  - blocks: `src/services/__tests__/phase65aCrossheadRev2Template.test.ts` — DIR_NAME, Variation, environment,
    evaluate, textsOf, pick :150-194 (`environmentToEnvMap` takes the stopwatch pick as its 6th argument,
    `src/services/recordEnvironment.ts:153-160`; `evaluateMockup` `src/services/recorderTemplateMockup.ts:339-347`,
    6th argument = DIR_NAME, DIR_UNIT, UUC_UNIT, REMARK).
- `DIR_UNIT` must NOT be used in any text (blank for Speed → reads as awaiting input; PHASE_67_RESULT §1 row E).
  Write "mm/min" literally, or `{UUC_UNIT}` (Job item unit) where Displacement used `{UUC_UNIT}`.
- No block may read an `RSTD_` name (67B: the PDF render does not see them).

Owner decisions: spec §7 and "all carry-overs from Displacement" (2026-10-27); 67F scope agreed 2026-11-02:
same name "Crosshead Speed ASTM E2658" — the owner deletes his draft and imports this one, as in 64A. No Lower Limit
sentence (E2658 has none). Static paragraphs, number formats, PDF layouts are 67G/67H, not here.

The problem: the speed template has no certificate sentences, no per-direction run temperatures for the data record,
and no columns for three values the data record prints (Excel `docs/reference/Example-Crosshead Speed.xlsb`,
read by the planner 2026-11-02): Relative Error col B "Machine Resolution" (0.01), col G "Resolution % of Reading"
(0.5 at 2 mm/min … 0.004 at 250), Uncertainty Budget col B "S.D." of the three speeds (0.00418 at 2 mm/min).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_67F_PROMPT_CROSSHEAD_SPEED_TEXTS.md — this file
  - src/services/__tests__/fixtures/crossheadE2658Template.ts — the base you extend (do NOT edit it)
  - src/services/__tests__/fixtures/crossheadE2309CertificateTemplate.ts — sentence code to copy
  - src/services/__tests__/fixtures/crossheadE2309Rev2Template.ts — column/temperature-block code to copy
  - src/services/__tests__/phase67eCrossheadSpeedTemplate.test.ts :28-153 — value harness to copy
  - src/services/__tests__/phase65aCrossheadRev2Template.test.ts :148-200 — block harness to copy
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
Baseline: `npx.cmd vitest run --testTimeout=30000` (not `npm test`, it writes test-results/), output saved WHOLE to a
scratch file (no `Select-Object -Last`); report the totals and the name of every failing test. Status file says
261 files / 4664 tests. The known worker RPC timeout ("Timeout calling onTaskUpdate") makes vitest exit 1 without a
failing test. Run the suite, tsc and build one after another, never at the same time.

## Task 1 — the gate (nothing else starts until this is reported)
Create src/services/__tests__/phase67fCrossheadSpeedTexts.test.ts (Task 3) FIRST, importing
CROSSHEAD_SPEED_CERT_TEMPLATE from the not-yet-written file. Run it alone: it must fail because the file does not
exist. Report that output, then write Task 2 and make it pass. If a placeholder raises an error because a name or
function is not available inside `{…}`, STOP and report the exact error.

## Task 2 — the new template file
New file src/services/__tests__/fixtures/crossheadE2658CertificateTemplate.ts exporting
CROSSHEAD_SPEED_CERT_COLUMNS, CROSSHEAD_SPEED_CERT_REPORT_BLOCKS and
CROSSHEAD_SPEED_CERT_TEMPLATE = { ...CROSSHEAD_SPEED_TEMPLATE, sections: [{ ...section M, columns:
CROSSHEAD_SPEED_CERT_COLUMNS }], reportBlocks: CROSSHEAD_SPEED_CERT_REPORT_BLOCKS }.
id and name unchanged ('crosshead-astm-e2658', 'Crosshead Speed ASTM E2658'). createdAt/updatedAt/createdBy/updatedBy
may be set to 2026-11-02 / 'phase67f' — say which you did. Nothing else at top level changes.
Imports from crossheadE2658Template.ts only (never from a Displacement file).

Columns = CROSSHEAD_SPEED_COLUMNS unchanged (same objects, same order), then three formula columns, order 46-48,
no numberFormat (67H sets decimals on the PDF):
    id     label                              expression
    RESM   'Machine resolution (mm/min)'      UUC_RES
    RESP   'Resolution (% of setting)'        UUC_RES / M_S * 100
    SD     'S.D. of actual speeds (mm/min)'   STDEV(M_V1, M_V2, M_V3)
USD is NOT rewritten to read M_SD.

Report blocks, kind 'text', columns [], defaultRowCount 0, orders 0-10, in this order:
    MODE  'Mode of calibration'       {("Ascending and Descending" if DIR_IS_DS == 0 else "") if REC_ASC == 1 and REC_DES == 1 else DIR_NAME}
    RANGE 'Calibration range'         {DIR_NAME}: {NUMTEXT(col_min(M_S))}-{NUMTEXT(col_max(M_S))} mm/min
    ENV   'Environmental condition'   the Displacement ENV text exactly (crossheadE2309CertificateTemplate.ts :57 with
                                      its helpers :29-39): "{DIR_NAME}: Temperature m ± v °C", AS rounds 1-6, DS 7-12
    RES   'Machine resolution'        Machine Resolution: {NUMTEXT(UUC_RES)} {UUC_UNIT}
    REM   'Remark'                    {"Remark: " if REMARK != "" else ""}{REMARK}
    DTS1  'Data record: start temp. Run 1'   {FIXED(ENV_TEMP_R1 if DIR_IS_AS == 1 else ENV_TEMP_R7, 1)}
    DTE1  'Data record: end temp. Run 1'     R2 / R8
    DTS2  'Data record: start temp. Run 2'   R3 / R9
    DTE2  'Data record: end temp. Run 2'     R4 / R10
    DTS3  'Data record: start temp. Run 3'   R5 / R11
    DTE3  'Data record: end temp. Run 3'     R6 / R12
± and ° written with String.fromCharCode (0x00b1, 0x00b0); everything else ASCII.
Header comment: what 67F adds and why (certificate sentences spec §7; data-record values, Excel sheets named above),
same name so the owner deletes his draft and re-imports, no LLV (E2658 has none), copied not imported from Displacement.

## Task 3 — the test (phase67fCrossheadSpeedTexts.test.ts)
Harness: copy the value harness of the 67E test (template = CROSSHEAD_SPEED_CERT_TEMPLATE, or a parameter where c
needs both) and the block harness of the 65A test, changed to: uucUnit 'mm/min', UUC_UNIT 'mm/min', PICKED passed to
environmentToEnvMap, Speed SPEC_INPUTS/rowsOf, block id list = the 11 ids of Task 2. textsOf fails on any unresolved
entry. Take structuredClone(CROSSHEAD_SPEED_TEMPLATE) before using the new template.
  a. verifyTemplate(CROSSHEAD_SPEED_CERT_TEMPLATE) is [].
  b. Shape: every top-level field except sections and reportBlocks (and the four dates/authors if changed) equals
     CROSSHEAD_SPEED_TEMPLATE; one section M; columns 0-45 are the CROSSHEAD_SPEED_COLUMNS objects in order (toBe);
     columns 46-48 are RESM, RESP, SD exactly as Task 2; USD expression unchanged; block ids/labels/texts/orders as
     Task 2; the only non-ASCII characters in any label or text are ± and ° in ENV; CROSSHEAD_SPEED_TEMPLATE equals
     its clone (not mutated).
  c. Nothing moved — for AS and DS: SPEC_INPUTS on CAL-DMN-001, PICKED, r 0.01 mm/min, rounds 1-12 = 26.4, all ticked:
     no cell and no summary field of the new template is awaiting input or invalid; for every row and each of the 46
     original column keys, and for every summary field, the value equals CROSSHEAD_SPEED_TEMPLATE's exactly (toEqual,
     no tolerance).
  d. New columns, same inputs, AS:
     - RESM = 0.01 on every row;
     - RESP = 0.01 / S * 100 within 1e-12 on every row (2 → 0.5, 30 → 0.0333…, 250 → 0.004);
     - SD rounded to 5 decimals, rows 2…250: 0.00418, 0.00313, 0.02103, 0.04720, 0.01348, 0.07505, 0.06729,
       0.16761, 0.20340, 0.08526, 0.35940 (planner computed from the spec §8 inputs; the Excel col B differs by
       up to 3e-6 because it rounds speeds to 5 dp — keep that as a comment, do not test against it);
     - SD / SQRT(3) / VAVG * 100 equals USD within 1e-12 on every row.
  e. Texts, all ticked, REMARK '', rounds 1-6 = 26.7, 26.1, 26.1, 26.1, 26.1, 26.1 and rounds 7-12 = 25.0, 25.1,
     25.1, 25.2, 25.2, 25.6, SPEC_INPUTS:
       AS: MODE "Ascending and Descending" · RANGE "Ascending: 2-250 mm/min" ·
           ENV "Ascending: Temperature 26.2 ± 0.5 °C" · RES "Machine Resolution: 0.01 mm/min" · REM "" ·
           DTS1 "26.7" DTE1 "26.1" DTS2 "26.1" DTE2 "26.1" DTS3 "26.1" DTE3 "26.1"
       DS: MODE "" · RANGE "Descending: 2-250 mm/min" · ENV "Descending: Temperature 25.2 ± 0.4 °C" ·
           RES "Machine Resolution: 0.01 mm/min" · REM "" ·
           DTS1 "25.0" DTE1 "25.1" DTS2 "25.1" DTE2 "25.2" DTS3 "25.2" DTE3 "25.6"
     (26.2: mean 157.2/6; v = max(26.7−26.2, 26.2−26.1) = 0.5. 25.2 ± 0.4 is the 64A2 case c.)
     If the engine gives another m or v, STOP and report the value it gives.
  f. Only ASC ticked, rounds 7-12 not recorded: AS MODE "Ascending", ENV and DTS1-DTE3 as e, nothing unresolved.
     Only DES ticked, rounds 1-6 not recorded: DS MODE "Descending", ENV and DTS1-DTE3 as e, nothing unresolved.
  g. Rows specRows(10, 40) only: RANGE AS "Ascending: 10-40 mm/min".
  h. REMARK 'Machine was serviced before calibration.': REM "Remark: Machine was serviced before calibration."
  i. buildTemplateDocument(CROSSHEAD_SPEED_CERT_TEMPLATE, 'eqt', 'uid', () => 'ts'): name 'Crosshead Speed ASTM
     E2658', 49 columns, the 11 blocks unchanged, 12 rounds, recordStandards and standardCategories as 67E case g.
  Keep as a comment the deliberate differences from the Excel Report sheet: D17 both directions in one phrase ·
  D18 one part per direction with its name · D26 "m ± v" from the six run temperatures, no humidity (Excel
  "26.3 ± 2°C, Humidity 49 ± 20 %RH") · REM is new · no LLV.

## Task 4 — owner steps (write them in the RESULT in Thai; do NOT run the import)
  1. In LIMS: Recorder Templates → delete the draft "Crosshead Speed ASTM E2658" — his own step.
  2. Same commands as PHASE_67E_RESULT §6 step 2 (copy its credential line and npm.cmd form), with
       --file src/services/__tests__/fixtures/crossheadE2658CertificateTemplate.ts --export CROSSHEAD_SPEED_CERT_TEMPLATE
       --equipment-type "UTM - Crosshead Speed"
     report only first (state the lines he must see: Columns 49, Rounds 12, and the report-block line if the script
     prints one — read the script for this, do not guess), then --apply.
  3. Open the draft → Test Data: Stopwatch CAL-ELC-001, Resolution 0.01, Unit mm/min, tick Ascending and the 6
     checks, the 2 and 40 mm/min rows of the 67E owner check, the six Ascending temperatures 26.7, 26.1, 26.1, 26.1,
     26.1, 26.1. Class A / Reported U 0.6 and 0.54 as before; "Show certificate text": MODE "Ascending",
     RANGE "Ascending: 2-40 mm/min", ENV "Ascending: Temperature 26.2 ± 0.5 °C", RES "Machine Resolution: 0.01 mm/min",
     REM empty, DTS1-DTE3 26.7 / 26.1 / 26.1 / 26.1 / 26.1 / 26.1, no red [unresolved]. Do NOT publish.

## Task 5 — Report
Write docs/PHASE_67F_RESULT.md: pre-work output; test counts before/after (files and tests) with every failing test
named; the failing-first run of Task 1; the 11 block texts and 3 columns as built (printed from the template, not
hand-copied); git status before/after (only the two new files, the RESULT and the status row); a scratch-tsconfig type
check of the two new files outside the repo (as PHASE_67E_RESULT §1); `npx.cmd tsc --noEmit` and `npm.cmd run build`
exit codes; Task 4 steps; anything in this prompt that proved wrong.
Then add ONE row to docs/PHASE_67E_STATUS.md after 67E:
`67F | Certificate sentences + data-record columns (fixture crossheadE2658CertificateTemplate.ts) | Built, awaiting
planner verification`. Nothing else in that file changes. Do not rename or move any docs file.

## Constraints
  - Touch ONLY the two new files above, docs/PHASE_67F_RESULT.md and the one status row. Anything else, stop and ask.
  - Do NOT edit crossheadE2658Template.ts, phase67eCrossheadSpeedTemplate.test.ts, any Displacement or Force file,
    scripts/, package.json, firestore.rules, or src/ outside the two new files.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT run the import. Do NOT publish. Do NOT commit.
  - Do NOT change formula-engine or PDF code to make a sentence work — stop and report instead.
  - Do NOT add static paragraphs, number formats, summary fields or other columns/blocks than listed (67G/67H).
  - If a stated fact in this prompt turns out to be wrong (a line anchor, an expected string or number you can prove
    differs from the rule given, a variable name), STOP and report it. Assume this prompt contains an error and
    find it.
```

## Done when
`docs/PHASE_67F_RESULT.md` shows: the new test green with every string and number in Task 3 equal; 261 → 262 test
files, no existing test changed; tsc and build exit 0; git status = only the two new files, the RESULT and the status
row. Then the owner deletes his draft, imports the new one on "UTM - Crosshead Speed", and sees in Test Data →
"Show certificate text" the sentences of Task 4 step 3 with no [unresolved].
