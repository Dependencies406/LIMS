# Phase 50H1 — RESULT: Force certificate sentences in a new recorder template

Date: 2026-10-18 · Branch `feature/trace-ui` · Nothing committed, nothing imported, nothing deployed.

**Outcome: done.** The new template "Force ISO 7500-1 Rev.2" holds the 13 certificate sentences. The new test
passes (16 tests), and every string in Task 3 b–e matches exactly. No application code changed. No existing
test changed. The prompt did not need a STOP: every sentence could be written with what report-text
placeholders already offer. Points that differ from the prompt, or that you should know, are in §8.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

```
git branch            → * feature/trace-ui   (also: feature/analysis-module, feature/calculation-trace,
                         feature/ci-test-gate, feature/data-recorder, master,
                         recovery-before-20251128-113145, recovery/20251128-115142)
git worktree list     → C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]   (the only one)
git status            → 295 entries (modified + untracked), all from earlier uncommitted phases
node.exe processes    → six, all @modelcontextprotocol/server-pdf (the PDF viewer tool):
                         "C:\Program Files\nodejs\node.exe" "...\npm\bin\npx-cli.js" -y @modelcontextprotocol/server-pdf --stdio  (16504, 23184, 1256)
                         "node" "C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\@modelcontextprotocol\server-pdf\dist\index.js" --stdio  (22836, 4004, 16784)
```
No dev server was running. Nothing ran from `C:\Users\seela\Desktop\LIMS-New\LIMS-New-Backup`. That folder
exists inside the project, and no process uses it.

Baseline `npm.cmd test`: **202 files / 3538 tests passed**, as the status file says.

## 2. Task 1 — failing first, then passing

The test file was written first. Run before the template existed:

```
⎯⎯⎯⎯⎯⎯ Failed Suites 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/services/__tests__/phase50h1ForceCertificateText.test.ts [ src/services/__tests__/phase50h1ForceCertificateText.test.ts ]
Error: Cannot find module './fixtures/forceIso7500CertificateTemplate' imported from 'C:/Users/seela/Desktop/LIMS-New/src/services/__tests__/phase50h1ForceCertificateText.test.ts'
 ❯ src/services/__tests__/phase50h1ForceCertificateText.test.ts:49:1
     47| import { EXCEL } from './fixtures/forceIso7500Excel';
     48| import { FORCE_COLUMNS, FORCE_TEMPLATE } from './fixtures/forceIso7500…
     49| import { FORCE_CERT_TEMPLATE } from './fixtures/forceIso7500Certificat…
       | ^
     50| 
     51| // ── The characters ─────────────────────────────────────────────────…
Caused by: Error: Failed to load url ./fixtures/forceIso7500CertificateTemplate (resolved id: ./fixtures/forceIso7500CertificateTemplate) in C:/Users/seela/Desktop/LIMS-New/src/services/__tests__/phase50h1ForceCertificateText.test.ts. Does the file exist?
⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
 Test Files  1 failed (1)
      Tests  no tests
   Start at  21:17:21
   Duration  1.22s (transform 195ms, setup 0ms, collect 0ms, tests 0ms, environment 0ms, prepare 70ms)
```

After the template was written, the first run had 15 passed and 1 failed. The failure was in my own
spacing check, not in the template. I had written `" %  →  Class "`, but when the bracket is printed the
text reads `"%)  →  Class "` (the expected string in Task 3 b also has `%)`). I corrected that one check
and nothing else. Every expected sentence of Task 3 b–e passed on that first run, unchanged. Second run:

```
 ✓ src/services/__tests__/phase50h1ForceCertificateText.test.ts (16 tests)
 Test Files  1 passed (1)
      Tests  16 passed (16)
```

No placeholder raised an error. Every name used exists in a text block: FIXED, NUMTEXT, DECIMALS, ROUND,
AVERAGE, MAX, MIN, col_min, col_sum, the custom `llv`, SUMMARY_*, ENV_TEMP_R*, UUC_RES, REC_*, DIR_IS_*,
DIR_IN_*, DIR_NAME, DIR_UNIT, UUC_UNIT, REMARK, POINTS_WHERE and CROSSOVER_POINT.

## 3. Totals before / after

```
                     before            after (run 1)       after (run 2)
npm.cmd test         202 files         203 files           203 files
                     3538 tests        3554 tests          3554 tests     (3538 + 16 new)
npx tsc --noEmit     —                 exit 0
```
No flaky tests: both full runs were green, with the same counts.

Note: `tsconfig.json` excludes `src/**/__tests__/**`, so `npx tsc --noEmit` does **not** check either new file.
Both are under `__tests__`. I checked them separately with a temporary config in my scratch folder (not in
the project). It extends `tsconfig.json`, adds `types: ["node"]`, and includes only the two new files, which
also pulls in `scripts/importRecorderTemplate.ts` through the import. Result: `exit 0`.

## 4. The new template file

`src/services/__tests__/fixtures/forceIso7500CertificateTemplate.ts` exports `FORCE_CERT_TEMPLATE` =
`{ ...FORCE_TEMPLATE, id: 'force-iso-7500-1-rev2', name: 'Force ISO 7500-1 Rev.2', sections: [M with 42 columns],
reportBlocks: 13 text blocks }`. Everything else comes from FORCE_TEMPLATE unchanged: createdAt/By, status
'draft', version 0, record inputs, directions, rounds and functions. The test proves this with a key-for-key
comparison. `forceIso7500Template.ts` was not edited. Every character outside ASCII is written as
`String.fromCharCode(0x…)` in the source, so no editor can change it.

Helper columns, at the end of section M (orders 39, 40, 41):

| id | label | expression |
|---|---|---|
| `B20` | Below 20 % | `1 if M_PT > 0 and M_PT < 0.2 * SUMMARY_FN else 0` |
| `NA` | Not accredited | `1 if M_PT > 0 and M_CMC == "-" else 0` |
| `PTNZ` | Point (non-zero) | `M_PT if M_PT > 0 else SUMMARY_FN` |

## 5. The full text of the 13 blocks

Exactly as stored, one line each, no line breaks. ENV is long (2396 characters) because each of the four
cases writes out its rounds, as the DT column does. Verify accepts it.

1. `MODE` — Mode of calibration (103 characters)

```text
{("Tension and Compression" if DIR_IS_C == 0 else "") if REC_TENS == 1 and REC_COMP == 1 else DIR_NAME}
```

2. `RANGE` — Calibration range (71 characters)

```text
{DIR_NAME}: {NUMTEXT(col_min(M_PTNZ))}-{NUMTEXT(SUMMARY_FN)} {DIR_UNIT}
```

3. `ENV` — Environmental condition (2396 characters)

```text
{DIR_NAME}: Temperature {FIXED((ROUND(AVERAGE(ENV_TEMP_R1, ENV_TEMP_R2, ENV_TEMP_R3, ENV_TEMP_R4, ENV_TEMP_R5, ENV_TEMP_R6, ENV_TEMP_R7, ENV_TEMP_R8), 1) if REC_REV == 1 else ROUND(AVERAGE(ENV_TEMP_R1, ENV_TEMP_R2, ENV_TEMP_R3, ENV_TEMP_R4, ENV_TEMP_R5, ENV_TEMP_R6), 1)) if DIR_IS_T == 1 else (ROUND(AVERAGE(ENV_TEMP_R9, ENV_TEMP_R10, ENV_TEMP_R11, ENV_TEMP_R12, ENV_TEMP_R13, ENV_TEMP_R14, ENV_TEMP_R15, ENV_TEMP_R16), 1) if REC_REV == 1 else ROUND(AVERAGE(ENV_TEMP_R9, ENV_TEMP_R10, ENV_TEMP_R11, ENV_TEMP_R12, ENV_TEMP_R13, ENV_TEMP_R14), 1)), 1)} ± {FIXED((ROUND(MAX(MAX(ENV_TEMP_R1, ENV_TEMP_R2, ENV_TEMP_R3, ENV_TEMP_R4, ENV_TEMP_R5, ENV_TEMP_R6, ENV_TEMP_R7, ENV_TEMP_R8) - ROUND(AVERAGE(ENV_TEMP_R1, ENV_TEMP_R2, ENV_TEMP_R3, ENV_TEMP_R4, ENV_TEMP_R5, ENV_TEMP_R6, ENV_TEMP_R7, ENV_TEMP_R8), 1), ROUND(AVERAGE(ENV_TEMP_R1, ENV_TEMP_R2, ENV_TEMP_R3, ENV_TEMP_R4, ENV_TEMP_R5, ENV_TEMP_R6, ENV_TEMP_R7, ENV_TEMP_R8), 1) - MIN(ENV_TEMP_R1, ENV_TEMP_R2, ENV_TEMP_R3, ENV_TEMP_R4, ENV_TEMP_R5, ENV_TEMP_R6, ENV_TEMP_R7, ENV_TEMP_R8)), 1) if REC_REV == 1 else ROUND(MAX(MAX(ENV_TEMP_R1, ENV_TEMP_R2, ENV_TEMP_R3, ENV_TEMP_R4, ENV_TEMP_R5, ENV_TEMP_R6) - ROUND(AVERAGE(ENV_TEMP_R1, ENV_TEMP_R2, ENV_TEMP_R3, ENV_TEMP_R4, ENV_TEMP_R5, ENV_TEMP_R6), 1), ROUND(AVERAGE(ENV_TEMP_R1, ENV_TEMP_R2, ENV_TEMP_R3, ENV_TEMP_R4, ENV_TEMP_R5, ENV_TEMP_R6), 1) - MIN(ENV_TEMP_R1, ENV_TEMP_R2, ENV_TEMP_R3, ENV_TEMP_R4, ENV_TEMP_R5, ENV_TEMP_R6)), 1)) if DIR_IS_T == 1 else (ROUND(MAX(MAX(ENV_TEMP_R9, ENV_TEMP_R10, ENV_TEMP_R11, ENV_TEMP_R12, ENV_TEMP_R13, ENV_TEMP_R14, ENV_TEMP_R15, ENV_TEMP_R16) - ROUND(AVERAGE(ENV_TEMP_R9, ENV_TEMP_R10, ENV_TEMP_R11, ENV_TEMP_R12, ENV_TEMP_R13, ENV_TEMP_R14, ENV_TEMP_R15, ENV_TEMP_R16), 1), ROUND(AVERAGE(ENV_TEMP_R9, ENV_TEMP_R10, ENV_TEMP_R11, ENV_TEMP_R12, ENV_TEMP_R13, ENV_TEMP_R14, ENV_TEMP_R15, ENV_TEMP_R16), 1) - MIN(ENV_TEMP_R9, ENV_TEMP_R10, ENV_TEMP_R11, ENV_TEMP_R12, ENV_TEMP_R13, ENV_TEMP_R14, ENV_TEMP_R15, ENV_TEMP_R16)), 1) if REC_REV == 1 else ROUND(MAX(MAX(ENV_TEMP_R9, ENV_TEMP_R10, ENV_TEMP_R11, ENV_TEMP_R12, ENV_TEMP_R13, ENV_TEMP_R14) - ROUND(AVERAGE(ENV_TEMP_R9, ENV_TEMP_R10, ENV_TEMP_R11, ENV_TEMP_R12, ENV_TEMP_R13, ENV_TEMP_R14), 1), ROUND(AVERAGE(ENV_TEMP_R9, ENV_TEMP_R10, ENV_TEMP_R11, ENV_TEMP_R12, ENV_TEMP_R13, ENV_TEMP_R14), 1) - MIN(ENV_TEMP_R9, ENV_TEMP_R10, ENV_TEMP_R11, ENV_TEMP_R12, ENV_TEMP_R13, ENV_TEMP_R14)), 1)), 1)} °C
```

4. `RES` — Machine resolution (54 characters)

```text
Machine Resolution, r:   {NUMTEXT(UUC_RES)} {UUC_UNIT}
```

5. `LLV` — Lower limit of verification (385 characters)

```text
{"The Lower Limit of Verification = r × " if SUMMARY_CLSN < 99 else "-"}{NUMTEXT(llv(SUMMARY_CLSN)) if SUMMARY_CLSN < 99 else ""}{" = " if SUMMARY_CLSN < 99 else ""}{NUMTEXT(SUMMARY_LLV) if SUMMARY_CLSN < 99 else ""}{" " if SUMMARY_CLSN < 99 else ""}{DIR_UNIT if SUMMARY_CLSN < 99 else ""}{" for class " if SUMMARY_CLSN < 99 else ""}{NUMTEXT(SUMMARY_CLSN) if SUMMARY_CLSN < 99 else ""}
```

6. `FN` — Maximum force note (78 characters)

```text
Fₙ = maximum force of the calibrated range = {NUMTEXT(SUMMARY_FN)} {DIR_UNIT}.
```

7. `RESID` — Residual force (139 characters)

```text
Residual force after unloading (mean of machine readings) = {FIXED(AVERAGE(DIR_IN_Z1, DIR_IN_Z2, DIR_IN_Z3), DECIMALS(UUC_RES))} {DIR_UNIT}
```

8. `F0` — Relative zero error (468 characters)

```text
Relative zero error, f₀ = {FIXED(SUMMARY_F0, 4)} %{" (maximum permissible for class " if SUMMARY_F0CLSN < 99 else ""}{NUMTEXT(SUMMARY_F0CLSN) if SUMMARY_F0CLSN < 99 else ""}{" = ±" if SUMMARY_F0CLSN < 99 else ""}{NUMTEXT(0.05 if SUMMARY_F0CLSN == 0.5 else (0.1 if SUMMARY_F0CLSN == 1 else (0.2 if SUMMARY_F0CLSN == 2 else 0.3))) if SUMMARY_F0CLSN < 99 else ""}{" %)" if SUMMARY_F0CLSN < 99 else ""}  →  Class {NUMTEXT(SUMMARY_F0CLSN) if SUMMARY_F0CLSN < 99 else "N/A"}
```

9. `REV` — Reversibility (198 characters)

```text
Reversibility error, v:  {"determined from the decreasing-force series (Run 3′); values listed in the table above." if REC_REV == 1 else "not determined — no decreasing-force series was performed."}
```

10. `WORST` — Worst-case point class (98 characters)

```text
Worst-case point class (q̄, b, v, a) = {NUMTEXT(SUMMARY_WORSTN) if SUMMARY_WORSTN < 99 else "N/A"}
```

11. `F0CLS` — Zero error class (83 characters)

```text
Zero error class (f₀) = {NUMTEXT(SUMMARY_F0CLSN) if SUMMARY_F0CLSN < 99 else "N/A"}
```

12. `OVERALL` — Overall class (66 characters)

```text
Overall class of the calibrated range ({DIR_NAME}) = {SUMMARY_CLS}
```

13. `REM` — Remark (1183 characters)

```text
{"Remark: " if (col_sum(M_B20) >= 1 and col_sum(M_B20) < 5) or (CROSSOVER_POINT(M_PT, M_STD) != "") or (col_sum(M_NA) > 0) or REMARK != "" else ""}{" Points within 20–100 % of the calibrated range are assessed for classification in accordance with ISO 7500-1; results below 20 % are reported as supplementary information." if col_sum(M_B20) >= 1 and col_sum(M_B20) < 5 else ""}{" In accordance with ISO 7500-1 multi-range verification, the two " if CROSSOVER_POINT(M_PT, M_STD) != "" else ""}{CROSSOVER_POINT(M_PT, M_STD)}{" " if CROSSOVER_POINT(M_PT, M_STD) != "" else ""}{DIR_UNIT if CROSSOVER_POINT(M_PT, M_STD) != "" else ""}{" calibration points define the crossover between the low-capacity and high-capacity load cells." if CROSSOVER_POINT(M_PT, M_STD) != "" else ""}{" Measurement results at the " if col_sum(M_NA) > 0 else ""}{POINTS_WHERE(M_PT, M_NA)}{" " if col_sum(M_NA) > 0 else ""}{DIR_UNIT if col_sum(M_NA) > 0 else ""}{" point" if col_sum(M_NA) > 0 else ""}{"s" if col_sum(M_NA) > 1 else ""}{" lie outside the laboratory's scope of accreditation and are therefore reported as non-accredited results." if col_sum(M_NA) > 0 else ""}{" " if REMARK != "" else ""}{REMARK}
```

What each one gives on the golden data (Tension / Compression) is in the test, §B.

## 6. Task 4 — your steps (I did not run any of them)

1. Report only (writes nothing), in PowerShell, from `C:\Users\seela\Desktop\LIMS-New`. Replace
   `your.email@example.com` with your own address, with no angle brackets: PowerShell reads `<` as a redirect.

```
npm.cmd run import:template -- --file src/services/__tests__/fixtures/forceIso7500CertificateTemplate.ts --export FORCE_CERT_TEMPLATE --equipment-type "Universal Testing Machine" --by your.email@example.com
```

   Read the report. It stops and writes nothing if the name "Force ISO 7500-1 Rev.2" already exists, if the
   equipment type name matches 0 or 2 types, if the email matches 0 or 2 users, or if Verify finds issues.
   I could not check that an equipment type named exactly "Universal Testing Machine" exists, because it is
   in Firestore. The report will show it. If all is well, run the same command with `--apply` at the end:

```
npm.cmd run import:template -- --file src/services/__tests__/fixtures/forceIso7500CertificateTemplate.ts --export FORCE_CERT_TEMPLATE --equipment-type "Universal Testing Machine" --by your.email@example.com --apply
```

2. Recorder Templates → open "Force ISO 7500-1 Rev.2" (draft) → Test Data: tick Tension, type a few points,
   press "Show certificate text". The 13 sentences should appear, with no red [unresolved].
3. Archive the old "Force ISO 7500-1" first, THEN Publish "Force ISO 7500-1 Rev.2".

Note: the three helper columns B20, NA and PTNZ show in the technician's grid as formula columns. The
Record Table on the certificate prints only the columns you choose, so leave them out there.

## 7. git status before / after

Before: 295 entries (the snapshot in §1). After: 297. `diff` of the two `git status --short` lists shows only these two lines added:

```
> ?? docs/PHASE_50H1_RESULT.md
> ?? src/services/__tests__/phase50h1ForceCertificateText.test.ts
```
The third new file does not show as its own line. The folder `src/services/__tests__/fixtures/` was already untracked, so it shows as one `??` entry, before and after. `git status --short -uall` on that folder lists it:
```
?? src/services/__tests__/fixtures/forceIso7500CertificateTemplate.ts   (new)
?? src/services/__tests__/fixtures/forceIso7500Excel.ts                 (unchanged, earlier phase)
?? src/services/__tests__/fixtures/forceIso7500Template.ts              (unchanged, earlier phase)
```
No tracked file changed. Nothing was committed.

## 8. What in the prompt proved wrong, or that you should know

No stated golden value or expected string was wrong. I checked FORCE_TEMPLATE :249-277, FORCE_COLUMNS :214,
FORCE_SUMMARY_FIELDS :229-247, llv :145-150, spread :158-161, directions :73-74, REV :67, harness :222-285 and
:293-298, mockup signature :329-338, ROUND :55-59, textFunctions :9-16, evaluator :95-122, loadTemplateExport
:116, and the golden zeros, temperatures and points. Each line anchor matched to within a line or two. The
"; " joining rule in certificateTextSource.ts (skipping empty sentences) is as stated. Points found:

1. **"tsc 0" does not cover this phase's files.** As noted in §3, tsconfig excludes `__tests__`. I ran a
   separate check on both files: exit 0.
2. **50D3B RESULT §4 says "1185 characters".** The line is **1183** characters. The test reads that line
   from `docs/completed/PHASE_50D3B_RESULT.md` and compares it with the REM block byte for byte: equal. It
   is also equal to the text the 50D3B test builds. Only the count in that document is off. The text is
   right.
3. **Context line "importRecorderTemplate.ts:156-191 buildTemplateDocument".** The function is :156-189.
   This makes no difference.
4. **For you to confirm, not an error (A76/A77/A152).** The golden job records the resolution as
   "0.01" with UUC unit **N**, while the Excel prints "0.01 **kN**". All three deliberate differences follow
   from that one entry:
   - RES says "0.01 N";
   - LLV is r × 100 = 1 N = "0.001 kN" (the Excel says "1 kN");
   - RESID prints at DECIMALS(UUC_RES) = 2 decimals, on a value in kN.
   If the machine's real resolution is 0.01 kN, typing "kN" as the UUC unit on the Job item gives the Excel's
   "0.01 kN" and "1 kN". RESID would then stay "0.02 kN". With r in N, "the decimals of r" applied to a kN
   value is coarser than the resolution: 0.02 kN instead of 0.02333 kN. I followed the prompt exactly
   (planner decision 2026-10-18), and the test asserts "0.02 kN".

Housekeeping: the `docs/` root holds `FORMULA_REFERENCE.md` (a tracked reference document, modified in
earlier phases, not a finished phase file), `PHASE_50_STATUS.md`, `PHASE_50H1_PROMPT_FORCE_CERTIFICATE_TEXT.md`
and this RESULT. I moved nothing.

## Appendix — `src/services/__tests__/phase50h1ForceCertificateText.test.ts` (16 tests), in full

```ts
/**
 * phase50h1ForceCertificateText.test.ts
 *
 * Phase 50H1 — the certificate sentences of the Excel Report sheet, held by a
 * NEW recorder template, "Force ISO 7500-1 Rev.2"
 * (fixtures/forceIso7500CertificateTemplate.ts): the 49I Force template plus
 * three helper columns (B20, NA, PTNZ) and 13 report text blocks. Written
 * before the template, as the gate.
 *
 *   a. Verify accepts it
 *   b. the 49I golden inputs, both directions and Run 3′ ticked: every block
 *   c. Run 3′ not ticked, rounds 7, 8, 15, 16 not recorded
 *   d. only one direction ticked: MODE
 *   e. zeros 1, 1, 1: no class from f₀
 *   f. the import script's document carries the blocks and the helper columns
 *   g. the deliberate differences from the Excel Report
 *
 * Every special character is written with String.fromCharCode, so no editor
 * or tool can change it silently. The harness is phase50d3bAutomaticRemark's
 * (copied, as test files export nothing).
 *
 * g. Deliberate differences from the Excel Report sheet (owner decisions):
 *
 *   | Excel cell | Excel writes                                   | We write                                     |
 *   |------------|------------------------------------------------|----------------------------------------------|
 *   | G19 / G27  | one cell for both directions                   | one sentence per direction, with its name    |
 *   |            |                                                | (50D2/50D2B), e.g. "Tension: 2-50 kN"        |
 *   | A76        | "Machine Resolution, r:   0.01 kN"             | the unit as recorded: "... 0.01 N"           |
 *   | A77        | "... = r × 100 = 1 kN for class 2"             | r converted to the reporting unit:           |
 *   |            |                                                | "... = r × 100 = 0.001 kN for class 2"       |
 *   | A103       | two sentences                                  | the second sentence removed (owner 2026-10-18) |
 *   | A152       | "(mean of reference readings) = 0.01 kN"       | "(mean of machine readings) = 0.02 kN",      |
 *   |            |                                                | the mean of Z1–Z3 in the reporting unit      |
 *
 *   Every other sentence equals the Excel cell exactly (A153–A158, A247).
 */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';
import type { RecordRow, RecorderTemplate, RoundEnvironment } from '../../types';
import { evaluateMockup, type StandardsById } from '../recorderTemplateMockup';
import { environmentToEnvMap } from '../recordEnvironment';
import { makeStandardKey } from '../referenceStandardVariables';
import { directionIds, directionInputIds, recordCheckboxIds, verifyTemplate } from '../recorderTemplateValidation';
import { buildTemplateDocument } from '../../../scripts/importRecorderTemplate';
import { EXCEL } from './fixtures/forceIso7500Excel';
import { FORCE_COLUMNS, FORCE_TEMPLATE } from './fixtures/forceIso7500Template';
import { FORCE_CERT_TEMPLATE } from './fixtures/forceIso7500CertificateTemplate';

// ── The characters ──────────────────────────────────────────────────────────

const ch = (code: number) => String.fromCharCode(code);
const SUB_N = ch(0x2099); // ₙ
const SUB_0 = ch(0x2080); // ₀
const MACRON = ch(0x0304); // combining macron: q̄ = "q" + MACRON
const PRIME = ch(0x2032); // ′
const TIMES = ch(0x00d7); // ×
const PLUS_MINUS = ch(0x00b1); // ±
const ARROW = ch(0x2192); // →
const DEGREE = ch(0x00b0); // °
const EM_DASH = ch(0x2014); // —
const EN_DASH = ch(0x2013); // –

// ── The expected sentences ──────────────────────────────────────────────────

const BLOCK_IDS = ['MODE', 'RANGE', 'ENV', 'RES', 'LLV', 'FN', 'RESID', 'F0', 'REV', 'WORST', 'F0CLS', 'OVERALL', 'REM'];

const ENV = (name: string, mean: string, spread: string) =>
  `${name}: Temperature ${mean} ${PLUS_MINUS} ${spread} ${DEGREE}C`;
const RES = 'Machine Resolution, r:   0.01 N';
const LLV = `The Lower Limit of Verification = r ${TIMES} 100 = 0.001 kN for class 2`;
const FN = `F${SUB_N} = maximum force of the calibrated range = 50 kN.`;
const RESID = 'Residual force after unloading (mean of machine readings) = 0.02 kN';
const F0 = `Relative zero error, f${SUB_0} = 0.0600 % (maximum permissible for class 1 = ${PLUS_MINUS}0.1 %)  ${ARROW}  Class 1`;
const REV_YES = `Reversibility error, v:  determined from the decreasing-force series (Run 3${PRIME}); values listed in the table above.`;
const REV_NO = `Reversibility error, v:  not determined ${EM_DASH} no decreasing-force series was performed.`;
const WORST = `Worst-case point class (q${MACRON}, b, v, a) = 2`;
const F0CLS = `Zero error class (f${SUB_0}) = 1`;
const OVERALL = (name: string, cls: string) => `Overall class of the calibrated range (${name}) = ${cls}`;

/** The Excel's cached A158 = A247 for the 49I golden data (50D3B). */
const EXCEL_A158 =
  `Remark:  Points within 20${EN_DASH}100 % of the calibrated range are assessed for classification in accordance ` +
  'with ISO 7500-1; results below 20 % are reported as supplementary information.';

// ── The REM text of 50D3B, as its test builds it ────────────────────────────

const S1 =
  `Points within 20${EN_DASH}100 % of the calibrated range are assessed for classification in accordance with ISO 7500-1; results below 20 % are reported as supplementary information.`;
const C20 = 'col_sum(M_B20) >= 1 and col_sum(M_B20) < 5';
const CX = 'CROSSOVER_POINT(M_PT, M_STD) != ""';
const NA = 'col_sum(M_NA) > 0';
const REM_TEXT_50D3B =
  `{"Remark: " if (${C20}) or (${CX}) or (${NA}) or REMARK != "" else ""}` +
  `{" ${S1}" if ${C20} else ""}` +
  `{" In accordance with ISO 7500-1 multi-range verification, the two " if ${CX} else ""}` +
  `{CROSSOVER_POINT(M_PT, M_STD)}` +
  `{" " if ${CX} else ""}` +
  `{DIR_UNIT if ${CX} else ""}` +
  `{" calibration points define the crossover between the low-capacity and high-capacity load cells." if ${CX} else ""}` +
  `{" Measurement results at the " if ${NA} else ""}` +
  `{POINTS_WHERE(M_PT, M_NA)}` +
  `{" " if ${NA} else ""}` +
  `{DIR_UNIT if ${NA} else ""}` +
  `{" point" if ${NA} else ""}` +
  `{"s" if col_sum(M_NA) > 1 else ""}` +
  `{" lie outside the laboratory's scope of accreditation and are therefore reported as non-accredited results." if ${NA} else ""}` +
  `{" " if REMARK != "" else ""}{REMARK}`;

/** The one line under "## 4." in docs/completed/PHASE_50D3B_RESULT.md. */
function remTextOfResult50D3B(): string {
  const doc = readFileSync(resolve(__dirname, '../../../docs/completed/PHASE_50D3B_RESULT.md'), 'utf8');
  const match = doc.match(/## 4\.[^\n]*\r?\n[\s\S]*?```text\r?\n([^\r\n]*)\r?\n```/);
  if (!match) throw new Error('PHASE_50D3B_RESULT.md has no text block under "## 4."');
  return match[1];
}

// ── The harness (phase50d3bAutomaticRemark.test.ts :222-285, copied) ────────

type DirectionName = keyof typeof EXCEL.directions;
const DIRECTION_ID: Record<DirectionName, string> = { Tension: 'T', Compression: 'C' };
const TYPED_KEYS = ['PT', 'U1', 'S1', 'U2', 'S2', 'U3', 'S3', 'U3R', 'S3R'] as const;

function equationIdOf(equation: string): string {
  return equation.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

function standardKey(name: string): string {
  const standard = EXCEL.standards[name as keyof typeof EXCEL.standards];
  return makeStandardKey(standard.equipmentId, equationIdOf(standard.equation));
}

const STANDARDS: StandardsById = Object.fromEntries(
  Object.entries(EXCEL.standards).map(([name, s]) => [
    standardKey(name),
    { coefficients: [s.C0, s.C1, s.C2, s.C3], outputUnit: s.outputUnit, constants: { k1: s.K1, k2: s.K2, k3: s.K3, k4: s.K4 } },
  ]),
);

function rowsOf(direction: DirectionName): RecordRow[] {
  return EXCEL.directions[direction].rows.map(({ input }) => {
    const row: RecordRow = { M_STD: standardKey(input.STD) };
    for (const key of TYPED_KEYS) row[`M_${key}`] = input[key];
    return row;
  });
}

/** Rounds d*8 + run*2 + 1 (start) and + 2 (end); `leaveOut` rounds are not recorded. */
function environment(leaveOut: number[] = []): RoundEnvironment[] {
  const rounds: RoundEnvironment[] = [];
  (Object.keys(EXCEL.directions) as DirectionName[]).forEach((name, d) => {
    const { start, end } = EXCEL.directions[name].temperatures_run1_run2_run3_run3prime;
    for (let run = 0; run < 4; run++) {
      const roundIndex = d * 8 + run * 2 + 1;
      rounds.push({ roundIndex, temperatureC: start[run] });
      rounds.push({ roundIndex: roundIndex + 1, temperatureC: end[run] });
    }
  });
  return rounds.filter((round) => !leaveOut.includes(round.roundIndex));
}

const CHECKBOX_IDS = recordCheckboxIds(FORCE_CERT_TEMPLATE);
const ALL_TICKED: Record<string, boolean> = Object.fromEntries(CHECKBOX_IDS.map((id) => [id, true]));

function zerosOf(direction: DirectionName): Record<string, string> {
  const zeros = EXCEL.directions[direction].residualZero;
  return { Z1: String(zeros[0]), Z2: String(zeros[1]), Z3: String(zeros[2]) };
}

interface Variation {
  /** Checkboxes changed from "all ticked". */
  ticked?: Record<string, boolean>;
  /** Environment rounds not recorded. */
  leaveOut?: number[];
  /** Z1–Z3 instead of the golden ones. */
  zeros?: Record<string, string>;
}

function forceEnv(direction: DirectionName, variation: Variation) {
  return environmentToEnvMap(
    environment(variation.leaveOut),
    EXCEL.job.reportUnit,
    { uucResolution: EXCEL.job.uucResolution, uucUnit: EXCEL.job.uucUnit },
    { checkboxIds: CHECKBOX_IDS, values: { ...ALL_TICKED, ...variation.ticked } },
    {
      directionIds: directionIds(FORCE_CERT_TEMPLATE),
      current: DIRECTION_ID[direction],
      inputs: { ids: directionInputIds(FORCE_CERT_TEMPLATE), values: variation.zeros ?? zerosOf(direction) },
    },
  );
}

function evaluateDirection(direction: DirectionName, variation: Variation = {}) {
  return evaluateMockup(FORCE_CERT_TEMPLATE, rowsOf(direction), forceEnv(direction, variation), STANDARDS, {}, {
    DIR_NAME: direction,
    DIR_UNIT: EXCEL.job.reportUnit,
    UUC_UNIT: EXCEL.job.uucUnit,
    REMARK: '',
  });
}

/** Every block's filled text, with the test failing on any unresolved entry. */
function textsOf(direction: DirectionName, variation: Variation = {}): Record<string, string> {
  const texts = evaluateDirection(direction, variation).texts ?? {};
  expect(Object.keys(texts)).toEqual(BLOCK_IDS);
  for (const [id, { unresolved }] of Object.entries(texts)) {
    expect({ id, unresolved }).toEqual({ id, unresolved: [] });
  }
  return Object.fromEntries(Object.entries(texts).map(([id, { text }]) => [id, text]));
}

// ── The characters, checked once ────────────────────────────────────────────

it('the expected sentences use the stated code points and spacing', () => {
  expect([SUB_N, SUB_0, PRIME, TIMES, PLUS_MINUS, ARROW, DEGREE, EM_DASH].map((c) => c.codePointAt(0))).toEqual([
    0x2099, 0x2080, 0x2032, 0xd7, 0xb1, 0x2192, 0xb0, 0x2014,
  ]);
  expect(WORST).toContain('(q' + ch(0x0304) + ', b');
  expect(F0).toContain(` %)  ${ARROW}  Class `);
  expect(RES).toContain('r:   0');
  expect(REV_YES).toContain('v:  d');
  expect(REV_NO).toContain(`determined ${EM_DASH} no`);
  // Nothing outside ASCII but the characters named above.
  const allowed = new Set([SUB_N, SUB_0, MACRON, PRIME, TIMES, PLUS_MINUS, ARROW, DEGREE, EM_DASH, EN_DASH]);
  for (const sentence of [ENV('T', '1', '1'), RES, LLV, FN, RESID, F0, REV_YES, REV_NO, WORST, F0CLS, EXCEL_A158]) {
    expect([...sentence].filter((c) => c.charCodeAt(0) > 127 && !allowed.has(c))).toEqual([]);
  }
});

// ── The template's shape ────────────────────────────────────────────────────

describe('the Rev.2 template', () => {
  it('is FORCE_TEMPLATE with a new id and name, three helper columns at the end and 13 text blocks', () => {
    const { id, name, sections, reportBlocks, ...rest } = FORCE_CERT_TEMPLATE;
    const { id: _id, name: _name, sections: baseSections, ...baseRest } = FORCE_TEMPLATE;
    expect(id).toBe('force-iso-7500-1-rev2');
    expect(name).toBe('Force ISO 7500-1 Rev.2');
    expect(rest).toEqual(baseRest);
    expect(sections).toHaveLength(1);
    const { columns, ...section } = sections[0];
    const { columns: _baseColumns, ...baseSection } = baseSections[0];
    expect(section).toEqual(baseSection);
    expect(columns.slice(0, FORCE_COLUMNS.length)).toEqual(FORCE_COLUMNS);
    expect(columns.slice(FORCE_COLUMNS.length)).toEqual([
      { id: 'B20', label: 'Below 20 %', order: 39, type: 'formula', expression: '1 if M_PT > 0 and M_PT < 0.2 * SUMMARY_FN else 0' },
      { id: 'NA', label: 'Not accredited', order: 40, type: 'formula', expression: '1 if M_PT > 0 and M_CMC == "-" else 0' },
      { id: 'PTNZ', label: 'Point (non-zero)', order: 41, type: 'formula', expression: 'M_PT if M_PT > 0 else SUMMARY_FN' },
    ]);
    expect(FORCE_COLUMNS).toHaveLength(39);
    expect(reportBlocks!.map((block) => [block.id, block.kind, block.order])).toEqual(
      BLOCK_IDS.map((blockId, order) => [blockId, 'text', order]),
    );
  });

  it('leaves FORCE_TEMPLATE untouched', () => {
    expect(FORCE_TEMPLATE.id).toBe('force-iso-7500-1');
    expect(FORCE_TEMPLATE.name).toBe('Force ISO 7500-1');
    expect(FORCE_TEMPLATE.reportBlocks).toBeUndefined();
    expect(FORCE_TEMPLATE.sections[0].columns).toBe(FORCE_COLUMNS);
    expect(FORCE_COLUMNS.map((column) => column.id)).not.toContain('PTNZ');
  });

  it('REM is the 50D3B §4 text, byte for byte', () => {
    const rem = FORCE_CERT_TEMPLATE.reportBlocks!.find((block) => block.id === 'REM')!;
    const fromResult = remTextOfResult50D3B();
    expect(rem.text).toBe(fromResult);
    expect(rem.text).toBe(REM_TEXT_50D3B);
    expect(Buffer.from(rem.text!, 'utf8').equals(Buffer.from(fromResult, 'utf8'))).toBe(true);
  });

  it('no block text has a line break', () => {
    for (const block of FORCE_CERT_TEMPLATE.reportBlocks!) {
      expect(block.text).not.toMatch(/[\r\n]/);
    }
  });
});

// ── a. Verify ───────────────────────────────────────────────────────────────

describe('a. Verify', () => {
  it('verifyTemplate(FORCE_CERT_TEMPLATE) is []', () => {
    expect(verifyTemplate(FORCE_CERT_TEMPLATE)).toEqual([]);
  });
});

// ── b. The golden inputs ────────────────────────────────────────────────────

describe('b. the 49I golden inputs, both directions and Run 3′ ticked', () => {
  const COMMON = { RES, LLV, FN, RESID, F0, REV: REV_YES, WORST, F0CLS, REM: EXCEL_A158 };

  it('Tension', () => {
    expect(textsOf('Tension')).toEqual({
      MODE: 'Tension and Compression',
      RANGE: 'Tension: 2-50 kN',
      ENV: ENV('Tension', '25.2', '0.2'),
      ...COMMON,
      OVERALL: OVERALL('Tension', '2'),
    });
  });

  it('Compression', () => {
    expect(textsOf('Compression')).toEqual({
      MODE: '',
      RANGE: 'Compression: 2-50 kN',
      ENV: ENV('Compression', '25.5', '0.2'),
      ...COMMON,
      OVERALL: OVERALL('Compression', '2'),
    });
  });

  it('the summary values the sentences read are the golden ones', () => {
    const { summary, rows } = evaluateDirection('Tension');
    expect(summary.FN).toEqual({ value: 50 });
    expect(summary.F0CLSN).toEqual({ value: 1 });
    expect(summary.WORSTN).toEqual({ value: 2 });
    expect(summary.CLSN).toEqual({ value: 2 });
    expect(rows.map((row) => row.M_PTNZ.value)).toEqual([50, 2, 5, 10, 15, 20, 25, 30, 40, 50]);
  });
});

// ── c. Run 3′ not ticked ────────────────────────────────────────────────────

describe('c. Run 3′ not ticked, rounds 7, 8, 15, 16 not recorded', () => {
  const variation: Variation = { ticked: { REV: false }, leaveOut: [7, 8, 15, 16] };

  it('Tension', () => {
    const texts = textsOf('Tension', variation);
    expect(texts.REV).toBe(REV_NO);
    expect(texts.ENV).toBe(ENV('Tension', '25.2', '0.2'));
  });

  it('Compression', () => {
    const texts = textsOf('Compression', variation);
    expect(texts.REV).toBe(REV_NO);
    expect(texts.ENV).toBe(ENV('Compression', '25.5', '0.2'));
  });
});

// ── d. One direction ────────────────────────────────────────────────────────

describe('d. only one direction ticked', () => {
  it('only Tension: MODE "Tension"', () => {
    expect(textsOf('Tension', { ticked: { COMP: false } }).MODE).toBe('Tension');
  });

  it('only Compression (evaluated alone): MODE "Compression"', () => {
    expect(textsOf('Compression', { ticked: { TENS: false } }).MODE).toBe('Compression');
  });
});

// ── e. No class from f₀ ─────────────────────────────────────────────────────

describe('e. zeros 1, 1, 1', () => {
  it('Tension', () => {
    const texts = textsOf('Tension', { zeros: { Z1: '1', Z2: '1', Z3: '1' } });
    expect(texts.F0).toBe(`Relative zero error, f${SUB_0} = 2.0000 %  ${ARROW}  Class N/A`);
    expect(texts.F0CLS).toBe(`Zero error class (f${SUB_0}) = N/A`);
    expect(texts.OVERALL).toBe(OVERALL('Tension', 'N/A'));
    expect(texts.LLV).toBe('-');
  });
});

// ── f. The import script's document ─────────────────────────────────────────

describe('f. buildTemplateDocument', () => {
  it('carries all 13 blocks and the three helper columns unchanged', () => {
    const doc = buildTemplateDocument(FORCE_CERT_TEMPLATE, 'eqt', 'uid', () => 'ts');
    expect(doc.name).toBe('Force ISO 7500-1 Rev.2');
    expect(doc.reportBlocks).toEqual(FORCE_CERT_TEMPLATE.reportBlocks);
    expect(doc.reportBlocks.map((block: { id: string }) => block.id)).toEqual(BLOCK_IDS);
    expect(doc.sections[0].columns.slice(-3)).toEqual(FORCE_CERT_TEMPLATE.sections[0].columns.slice(-3));
    expect(doc.sections[0].columns.slice(-3).map((column: { id: string }) => column.id)).toEqual(['B20', 'NA', 'PTNZ']);
  });
});

// ── g. The deliberate differences (table in the header) ─────────────────────

describe('g. where we differ from the Excel Report on purpose', () => {
  it('G19/G27 one part per direction; A76 unit as recorded; A77 converted r; A152 machine readings, mean', () => {
    const tension = textsOf('Tension');
    const compression = textsOf('Compression');
    expect([tension.RANGE, compression.RANGE]).toEqual(['Tension: 2-50 kN', 'Compression: 2-50 kN']);
    expect(tension.RES).toBe('Machine Resolution, r:   0.01 N');
    expect(tension.RES).not.toBe('Machine Resolution, r:   0.01 kN');
    expect(tension.LLV).toBe(`The Lower Limit of Verification = r ${TIMES} 100 = 0.001 kN for class 2`);
    expect(tension.RESID).toBe('Residual force after unloading (mean of machine readings) = 0.02 kN');
    expect(tension.RESID).not.toBe('Residual force after unloading (mean of reference readings) = 0.01 kN');
  });
});
```
