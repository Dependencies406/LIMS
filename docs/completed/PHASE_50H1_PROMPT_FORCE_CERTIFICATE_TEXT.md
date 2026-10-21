# Phase 50H1 — Force certificate sentences in a new recorder template

## Model and effort
**Claude Opus 5.5 · Effort: High**
No application code changes: one new template file and one new test. The hard part is writing 13 text blocks
whose filled sentences equal the Excel Report sheet character for character (three spaces, f₀, Fₙ, q̄, ′, ±, →,
rounding). A wrong character is a silent error on a certificate, so High, not Sonnet.
STOP (do not work around) if any sentence below cannot be written with what the formula language already has
in a report-text placeholder: that would need a code change this phase does not authorise.

## Context for a fresh session
- Status: `docs/PHASE_50_STATUS.md` ("Carried to 50H" sections). Previous RESULTs: `docs/completed/PHASE_50D2_RESULT.md`,
  `PHASE_50D2B_RESULT.md`, `PHASE_50D3_RESULT.md`, `PHASE_50D3B_RESULT.md` (§4 = the REM text to paste unchanged).
- The Force recorder template file: `src/services/__tests__/fixtures/forceIso7500Template.ts` (`FORCE_TEMPLATE` :249-277,
  `FORCE_COLUMNS` :214, `FORCE_SUMMARY_FIELDS` :229-247, custom function `llv` :145-150, `spread()` pattern :158-161,
  directions T/C enabledBy TENS/COMP :73-74, record checkbox REV :67). It has NO `reportBlocks`.
- Golden data: `src/services/__tests__/fixtures/forceIso7500Excel.ts` (`EXCEL`): job uucResolution "0.01", uucUnit "N",
  reportUnit "kN"; both directions: points 0,2,5,10,15,20,25,30,40,50; residualZero 0.02, 0.02, 0.03;
  temperatures Tension start 25,25,25.1,25.1 end 25.3,25.3,25.4,25.4; Compression start 25.3,25.3,25.4,25.4 end
  25.6,25.6,25.7,25.7; summary FN 50, F0 0.06, f0 class 1, worst point class 2, direction class 2.
- Harness to copy (not import — test files export nothing): `src/services/__tests__/phase50d3bAutomaticRemark.test.ts`
  :222-285 (`standardKey`, `STANDARDS`, `rowsOf`, `environment` = rounds d*8+run*2+1, `zerosOf`, `forceEnv`) and the call
  `evaluateMockup(template, rows, env, STANDARDS, {}, { DIR_NAME, DIR_UNIT, UUC_UNIT, REMARK })` (:293-298; signature
  `src/services/recorderTemplateMockup.ts:329-338`), result `.texts[blockId].text`.
- `scripts/importRecorderTemplate.ts:156-191` `buildTemplateDocument` copies `reportBlocks` and every section column;
  `loadTemplateExport` :116 loads a named export from a file. The owner runs the import himself (see Task 4).
- Rounding: `ROUND` is half away from zero (`src/modules/recorder/formula/builtins.ts:55-59`); `FIXED`, `NUMTEXT`,
  `DECIMALS` exist only inside `{…}` (`src/modules/recorder/formula/textFunctions.ts:9-16`). Block context sees col_*
  aggregates, SUMMARY_*, ENV_*, UUC_*, REC_*, DIR_IS_*, DIR_IN_* and custom functions (`evaluator.ts:95-122`).
- Front-page joining (`src/services/pdf-renderers/certificateTextSource.ts`): an element with no direction joins every
  performed direction's sentence with "; " and SKIPS empty sentences.

The problem: the certificate sentences decided in 50D2–50D3B exist as capabilities only; no template holds them. The
live "Force ISO 7500-1" template stays untouched; the owner wants a NEW template built from the Excel.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_50H1_PROMPT_FORCE_CERTIFICATE_TEXT.md — this file
  - src/services/__tests__/fixtures/forceIso7500Template.ts — the base you extend (do NOT edit it)
  - src/services/__tests__/phase50d3bAutomaticRemark.test.ts :1-121 and :222-310 — harness and REM pattern
  - docs/completed/PHASE_50D3B_RESULT.md §4 — the REM text and helper columns B20/NA
  - src/modules/recorder/formula/textFunctions.ts :1-60 — FIXED / NUMTEXT / DECIMALS / placeholders
Do not survey anything else. Work only in the local folder C:\Users\seela\Desktop\LIMS-New; never GitHub or a cloud copy.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui. Uncommitted work is normal; do not commit, do not ask the owner to commit.
Run `npm.cmd test` once and record the baseline (status file says 202 files / 3538 tests).

## Task 1 — the gate (nothing else starts until this passes)
Create the new test file src/services/__tests__/phase50h1ForceCertificateText.test.ts FIRST, with every expected
string below, importing FORCE_CERT_TEMPLATE from the (not yet written) new template file. Run it: it must fail
because the file does not exist. Then write the template (Task 2) and make it pass. If a placeholder raises an
error because a name or function is not available inside `{…}` of a text block, STOP and report the exact error.

## Task 2 — the new template file
New file src/services/__tests__/fixtures/forceIso7500CertificateTemplate.ts exporting FORCE_CERT_TEMPLATE =
FORCE_TEMPLATE with:
  - name 'Force ISO 7500-1 Rev.2', id 'force-iso-7500-1-rev2'; everything else of FORCE_TEMPLATE unchanged;
  - section M = FORCE_COLUMNS + three formula columns at the END, in this order:
      B20   'Below 20 %'        1 if M_PT > 0 and M_PT < 0.2 * SUMMARY_FN else 0      (50D3B §4, unchanged)
      NA    'Not accredited'    1 if M_PT > 0 and M_CMC == "-" else 0                 (50D3B §4, unchanged)
      PTNZ  'Point (non-zero)'  M_PT if M_PT > 0 else SUMMARY_FN   (so col_min(M_PTNZ) = smallest non-zero point)
  - reportBlocks: 13 kind 'text' blocks, ids and order below. You write the `text` of each; the filled result
    must equal the expected strings exactly. Patterns: one `{cond …}` placeholder per optional piece, as REM does;
    `DECIMALS(UUC_RES)` for "decimals of r"; for temperatures branch on REC_REV like the DT column (rounds 1-8
    Tension, 9-16 Compression; without Run 3′ use 1-6 and 9-14 so blank rounds are never read).
      1  MODE     front page Mode of Calibration
      2  RANGE    front page Calibration Range
      3  ENV      front page Environmental Condition
      4  RES      Machine Resolution
      5  LLV      Lower Limit of Verification
      6  FN       Fₙ note under the results table
      7  RESID    residual force
      8  F0       relative zero error line
      9  REV      reversibility statement
      10 WORST    worst-case point class
      11 F0CLS    zero error class
      12 OVERALL  overall class
      13 REM      the 50D3B §4 text, copied byte for byte (the test asserts equality with that §4 string)

Rules each sentence follows (owner decisions; the Excel cell is the model, differences listed in Task 3):
  MODE    both directions ticked: Tension gives "Tension and Compression", Compression gives "" (so the front page
          shows one phrase); only one ticked: its DIR_NAME. Use REC_TENS / REC_COMP / DIR_IS_C.
  RANGE   "{DIR_NAME}: <NUMTEXT smallest non-zero point>-<NUMTEXT SUMMARY_FN> {DIR_UNIT}"
  ENV     "{DIR_NAME}: Temperature <m> ± <v> °C", m = ROUND(mean of that direction's rounds, 1),
          v = ROUND(MAX(max − m, m − min), 1), both printed FIXED(…, 1)  (Excel Report W26/W29, per direction)
  RES     "Machine Resolution, r:   <NUMTEXT(UUC_RES)> {UUC_UNIT}"  (three spaces after the colon)
  LLV     "The Lower Limit of Verification = r × <NUMTEXT llv(SUMMARY_CLSN)> = <NUMTEXT SUMMARY_LLV> {DIR_UNIT} for class
          <NUMTEXT SUMMARY_CLSN>"; when SUMMARY_CLSN >= 99 the whole sentence is "-"
  FN      "Fₙ = maximum force of the calibrated range = <NUMTEXT SUMMARY_FN> {DIR_UNIT}."
  RESID   "Residual force after unloading (mean of machine readings) = <FIXED(AVERAGE(Z1,Z2,Z3), DECIMALS(UUC_RES))> {DIR_UNIT}"
          — reporting unit, because SUMMARY_F0 already treats Z1–Z3 in the unit of F_N (planner decision 2026-10-18)
  F0      "Relative zero error, f₀ = <FIXED(SUMMARY_F0, 4)> % (maximum permissible for class <c> = ±<p> %)  →  Class <c>"
          c = NUMTEXT(SUMMARY_F0CLSN), p = 0.05/0.1/0.2/0.3 for class 0.5/1/2/3 (NUMTEXT); when SUMMARY_F0CLSN >= 99 the
          bracket is left out and c is "N/A": "Relative zero error, f₀ = <x> %  →  Class N/A"
  REV     REC_REV 1: "Reversibility error, v:  determined from the decreasing-force series (Run 3′); values listed in the table above."
          REC_REV 0: "Reversibility error, v:  not determined — no decreasing-force series was performed."
  WORST   "Worst-case point class (q̄, b, v, a) = <NUMTEXT SUMMARY_WORSTN, or N/A when >= 99>"
  F0CLS   "Zero error class (f₀) = <NUMTEXT SUMMARY_F0CLSN, or N/A when >= 99>"
  OVERALL "Overall class of the calibrated range ({DIR_NAME}) = <SUMMARY_CLS>"
Exact characters (copy as escapes if your editor is unsure): Fₙ = F\u2099, f₀ = f\u2080, q̄ = q\u0304, ′ = \u2032,
× = \u00d7, ± = \u00b1, → = \u2192, ° = \u00b0, — = \u2014; F0 has TWO spaces before and after →; RES, REV have the
spaces shown ("r:   ", "v:  ").

## Task 3 — the test (phase50h1ForceCertificateText.test.ts)
  a. verifyTemplate(FORCE_CERT_TEMPLATE) is [].
  b. Golden, both directions ticked, REV ticked (harness as 50D3B). Every block of each direction equals:
     MODE     T "Tension and Compression"                          C ""
     RANGE    T "Tension: 2-50 kN"                                 C "Compression: 2-50 kN"
     ENV      T "Tension: Temperature 25.2 ± 0.2 °C"               C "Compression: Temperature 25.5 ± 0.2 °C"
     RES      both "Machine Resolution, r:   0.01 N"
     LLV      both "The Lower Limit of Verification = r × 100 = 0.001 kN for class 2"
     FN       both "Fₙ = maximum force of the calibrated range = 50 kN."
     RESID    both "Residual force after unloading (mean of machine readings) = 0.02 kN"
     F0       both "Relative zero error, f₀ = 0.0600 % (maximum permissible for class 1 = ±0.1 %)  →  Class 1"
     REV      both "Reversibility error, v:  determined from the decreasing-force series (Run 3′); values listed in the table above."
     WORST    both "Worst-case point class (q̄, b, v, a) = 2"
     F0CLS    both "Zero error class (f₀) = 1"
     OVERALL  T "Overall class of the calibrated range (Tension) = 2"   C "… (Compression) = 2"
     REM      both the 50D3B golden A158 string
     and no block has an unresolved entry.
  c. REV unticked, rounds 7, 8, 15, 16 left out of the environment: REV both "Reversibility error, v:  not determined
     — no decreasing-force series was performed." (one space each side of —, as written in Task 2);
     ENV T "Tension: Temperature 25.2 ± 0.2 °C", C "Compression: Temperature 25.5 ± 0.2 °C". (Other blocks: just no
     unresolved entry.)
  d. Only Tension ticked: MODE T "Tension". Only Compression ticked (evaluate C only): MODE C "Compression".
  e. Zeros Z1–Z3 = 1, 1, 1 (golden otherwise): F0 "Relative zero error, f₀ = 2.0000 %  →  Class N/A",
     F0CLS "Zero error class (f₀) = N/A", OVERALL "… (Tension) = N/A", LLV "-".
  f. buildTemplateDocument(FORCE_CERT_TEMPLATE, 'eqt', 'uid', () => 'ts') carries all 13 blocks and the three helper
     columns unchanged, name 'Force ISO 7500-1 Rev.2'.
  g. Deliberate differences from the Excel Report (assert our string, and keep this table as a comment in the test):
     G19/G27 one part per direction with its name (50D2/50D2B) · A76 unit as recorded "0.01 N" (Excel "0.01 kN") ·
     A77 converted r and ×400/200/100/67 → "0.001 kN" (Excel "1 kN") · A103 second sentence removed (owner 2026-10-18) ·
     A152 "machine readings", mean of Z1–Z3 → "0.02 kN" (Excel "(mean of reference readings) = 0.01 kN").
     Every other sentence equals the Excel cell exactly (A153–A158, A247).

## Task 4 — owner steps (write them in the RESULT, do NOT run --apply)
Write the exact commands, using npm.cmd:
  1. npm.cmd run import:template -- --file src/services/__tests__/fixtures/forceIso7500CertificateTemplate.ts
       --export FORCE_CERT_TEMPLATE --equipment-type "Universal Testing Machine" --by <his email>
     (report only), then the same with --apply.
  2. Recorder Templates → open "Force ISO 7500-1 Rev.2" (draft) → Test Data: tick Tension, type a few points,
     press "Show certificate text": the 13 sentences appear, no red [unresolved].
  3. Archive the old "Force ISO 7500-1", THEN Publish "Force ISO 7500-1 Rev.2".
  Note for him: the three helper columns B20, NA, PTNZ show in the technician's grid; Record Table prints only the
  columns chosen.

## Task 5 — Report
Write docs/PHASE_50H1_RESULT.md: pre-work output; test counts before/after (files and tests); the failing-first run
of Task 1; the full text of the 13 blocks; the test file in full; git status before/after (only the two new files +
this RESULT); Task 4 steps; anything in this prompt that proved wrong. Run `npx tsc --noEmit` (0 expected) and the full
`npm.cmd test` twice; note any flaky test by name.
Housekeeping: docs/ root must hold only PHASE_50_STATUS.md, this prompt and your RESULT; if anything finished is there,
list it (do not move files the prompt does not name).

## Constraints
  - Touch ONLY: the two new files named above and docs/PHASE_50H1_RESULT.md. Anything else, stop and ask.
  - Do NOT edit forceIso7500Template.ts, forceIso7500Excel.ts, any existing test, any file under src/ outside the two
    new files, scripts/, or firestore.rules.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT run the import with --apply. Do NOT commit.
  - Do NOT change any formula-engine code to make a sentence work — stop and report instead.
  - If a stated fact in this prompt turns out to be wrong (a line anchor, a golden value, an expected string you can
    prove differs from the Excel rule given), STOP and report it. Assume this prompt contains an error and find it.
```

## Done when
`docs/PHASE_50H1_RESULT.md` shows: the new test green with every string in Task 3 b–e equal; test files 202 → 203 and
no existing test changed; tsc 0; git status = only the two new files + the RESULT. Then the owner imports the template,
sees the 13 sentences in Test Data → "Show certificate text", archives the old template and publishes "Force ISO 7500-1 Rev.2".
