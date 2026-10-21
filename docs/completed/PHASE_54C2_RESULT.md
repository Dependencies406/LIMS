# Phase 54C2 — Force recorder template Rev.3: RESULT

Date: 2026-10-21 · Branch: `feature/trace-ui` · Nothing committed, nothing imported, nothing deployed.

**Outcome: done.** The new test is green with every expectation of Task 3 a–h (31 tests). No STOP condition was hit:
- Verify accepts the constant-only formulas (`2`, `SQRT(3)`);
- no new block raises an error or leaves an unresolved entry in cases b–f;
- every Rev.2 value is unchanged: on every row of both directions, each of the 42 Rev.2 columns is identical to Rev.2's own
  result, and each of the 13 Rev.2 blocks gives the same text as Rev.2.

| | Before | After |
|---|---|---|
| Test files | 224 passed (224) | 225 passed (225), on both runs |
| Tests | 3818 passed (3818) | 3849 passed (3849), on both runs (+31) |
| `npx.cmd tsc --noEmit` | — | exit 0, no output |

No flaky test in either full run. The stderr lines from `phase49hCertificateStandards.test.ts` are logged on purpose by that
test and show up on every run (both before and after).

---

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

```
> git branch
  feature/analysis-module
  feature/calculation-trace
  feature/ci-test-gate
  feature/data-recorder
* feature/trace-ui
  master
  recovery-before-20251128-113145
  recovery/20251128-115142

> git worktree list
C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]

> Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Select-Object ProcessId, CommandLine | Format-List
13804  "C:\Program Files\nodejs\\node.exe" "C:\Program Files\nodejs\\node_modules\npm\bin\npx-cli.js" "-y" "@modelcontextprotocol/server-pdf" "--stdio"
24568  "node" "C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\.bin\\..\@modelcontextprotocol\server-pdf\dist\index.js" --stdio
22540  "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev
23832  "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
7516   (server-pdf npx, as 13804)
13032  (server-pdf node, as 24568)
15072  (server-pdf npx, as 13804)
11412  (server-pdf node, as 24568)
```

- Only one worktree: `C:\Users\seela\Desktop\LIMS-New`, on `feature/trace-ui` (expected).
- The dev server (vite, PID 23832) runs from `C:\Users\seela\Desktop\LIMS-New\node_modules\...`, which is the project itself.
  Nothing runs from `LIMS-New-Backup`. The other node processes are the PDF viewer's MCP server, which is not part of the project.
- `git status`: the uncommitted work from earlier phases (86 tracked files modified, many untracked). Normal; nothing committed.

## 2. Task 1 — the failing-first run

The test file was written before the template. Run:

```
> npx.cmd vitest run src/services/__tests__/phase54c2ForceRev3Template.test.ts
 FAIL  src/services/__tests__/phase54c2ForceRev3Template.test.ts
Error: Cannot find module './fixtures/forceIso7500Rev3Template' imported from
'C:/Users/seela/Desktop/LIMS-New/src/services/__tests__/phase54c2ForceRev3Template.test.ts'
 ❯ src/services/__tests__/phase54c2ForceRev3Template.test.ts:58:1
 Test Files  1 failed (1)
      Tests  no tests
```

After writing Task 2: `Test Files 1 passed (1) · Tests 31 passed (31)`.

**Does the test catch mistakes?** I made two temporary edits to the new template file, ran the test after each, then copied the
original file back (`cmp` confirmed it was identical):
1. PCAL `2` → `3`, and Compression rounds shifted by one (`R(t+7)` instead of `R(t+8)`): **7 tests failed** (b columns, b blocks,
   c new columns ×2, d Compression, e Compression, f Compression).
2. The `REC_REV == 0` guard removed from DTS4/DTE4: **3 tests failed**. In e (Tension and Compression), DTS4 had an
   `unresolved` entry, because rounds 7/8/15/16 are not recorded. This proves the guard is needed and that it works.

## 3. Task 2 — the template as written

File: `src/services/__tests__/fixtures/forceIso7500Rev3Template.ts`, exports `FORCE_REV3_TEMPLATE` (and `FORCE_REV3_COLUMNS`,
`FORCE_REV3_REPORT_BLOCKS`). LF line endings, like the Rev.2 file. The only character outside ASCII in the data is ′, written as
`String.fromCharCode(0x2032)`.

- `id` `'force-iso-7500-1-rev3'`, `name` `'Force ISO 7500-1 Rev.3'`; every other top-level field comes from `FORCE_CERT_TEMPLATE`.
- Section M = `FORCE_CERT_COLUMNS` (42), with `numberFormat: { notation: 'fixed', decimals }` added on
  F1, F2, F3, F3R → 2 · QM, B, V → 3 · A → 4 · K, REPU → 2, and nothing else changed. Then the 12 columns below.

### The 12 columns (orders 42–53, type `'formula'`, no `numberFormat`)

`X` = `"-" if M_PT == 0 else ` (redeclared, the same as forceIso7500Template.ts:155).

| Order | Excel | id | label | expression (as stored) |
|---|---|---|---|---|
| 42 | G | SQ | `Eval., s(q) (%)` | `"-" if M_PT == 0 else STDEV(M_Q1, M_Q2, M_Q3)` |
| 43 | H | HREP | `Dist. factor u_rep` | `"-" if M_PT == 0 else SQRT(3)` |
| 44 | L | ERES | `Eval. (aF, aZ) (%)` | `"-" if M_PT == 0 else RSS(M_AZ, M_AF)` |
| 45 | M | MRES | `Dist. factor u_res` | `"-" if M_PT == 0 else SQRT(3)` |
| 46 | O | UCERT | `Cal. uncert. of std (%)` | `STD_K4` |
| 47 | P | PCAL | `Dist. factor u_cal` | `2` |
| 48 | R | TDRIFT | `Temp. drift x dT (%)` | `M_DT * STD_K1` |
| 49 | S | STEMP | `Dist. factor u_temp` | `SQRT(3)` |
| 50 | U | DSTD | `Drift of std (%)` | `STD_K2` |
| 51 | V | VDRIFT | `Dist. factor u_drift` | `SQRT(3)` |
| 52 | X | LIN | `Lin. approx. (%)` | `STD_K3` |
| 53 | Y | YLIN | `Dist. factor u_lin` | `SQRT(3)` |

### The 19 blocks (orders 13–31, kind `'text'`, `columns: []`, `defaultRowCount: 0`)

| Order | id | label | text (as stored) |
|---|---|---|---|
| 13 | DFN | `Data record: F_N` | `{NUMTEXT(SUMMARY_FN)}` |
| 14 | DUNIT | `Data record: unit` | `{DIR_UNIT}` |
| 15 | DRES | `Data record: r` | `{NUMTEXT(UUC_RES)} {UUC_UNIT}` |
| 16 | DDT | `Data record: dT max` | `{FIXED(col_max(M_DT), 1)}` |
| 17 | DTS1 | `Data record: start temp. Run 1` | `{NUMTEXT(ENV_TEMP_R1 if DIR_IS_T == 1 else ENV_TEMP_R9)}` |
| 18 | DTS2 | `Data record: start temp. Run 2` | `{NUMTEXT(ENV_TEMP_R3 if DIR_IS_T == 1 else ENV_TEMP_R11)}` |
| 19 | DTS3 | `Data record: start temp. Run 3` | `{NUMTEXT(ENV_TEMP_R5 if DIR_IS_T == 1 else ENV_TEMP_R13)}` |
| 20 | DTS4 | `Data record: start temp. Run 3′` | `{"-" if REC_REV == 0 else NUMTEXT(ENV_TEMP_R7 if DIR_IS_T == 1 else ENV_TEMP_R15)}` |
| 21 | DTE1 | `Data record: end temp. Run 1` | `{NUMTEXT(ENV_TEMP_R2 if DIR_IS_T == 1 else ENV_TEMP_R10)}` |
| 22 | DTE2 | `Data record: end temp. Run 2` | `{NUMTEXT(ENV_TEMP_R4 if DIR_IS_T == 1 else ENV_TEMP_R12)}` |
| 23 | DTE3 | `Data record: end temp. Run 3` | `{NUMTEXT(ENV_TEMP_R6 if DIR_IS_T == 1 else ENV_TEMP_R14)}` |
| 24 | DTE4 | `Data record: end temp. Run 3′` | `{"-" if REC_REV == 0 else NUMTEXT(ENV_TEMP_R8 if DIR_IS_T == 1 else ENV_TEMP_R16)}` |
| 25 | DZ1 | `Data record: residual zero Run 1` | `{NUMTEXT(DIR_IN_Z1)}` |
| 26 | DZ2 | `Data record: residual zero Run 2` | `{NUMTEXT(DIR_IN_Z2)}` |
| 27 | DZ3 | `Data record: residual zero Run 3` | `{NUMTEXT(DIR_IN_Z3)}` |
| 28 | DF0 | `Data record: f0` | `{FIXED(SUMMARY_F0, 3)}` |
| 29 | DF0CLS | `Data record: class f0` | `{NUMTEXT(SUMMARY_F0CLSN) if SUMMARY_F0CLSN < 99 else "N/A"}` |
| 30 | DWORST | `Data record: worst class` | `{NUMTEXT(SUMMARY_WORSTN) if SUMMARY_WORSTN < 99 else "N/A"}` |
| 31 | DOVERALL | `Data record: overall class` | `{SUMMARY_CLS}` |

The ternary in the engine evaluates only the branch it takes (evaluator.ts `branch-skipped`). So the other direction's rounds are
never read, and when REV is unticked neither are the Run 3′ rounds. Cases e and f prove this, and so does the removed-guard
check in §2.

### What the test proves (golden data)

| | Tension | Compression |
|---|---|---|
| DFN · DUNIT · DRES · DDT | 50 · kN · 0.01 N · 0.4 | 50 · kN · 0.01 N · 0.4 |
| DTS1..4 | 25, 25, 25.1, 25.1 | 25.3, 25.3, 25.4, 25.4 |
| DTE1..4 | 25.3, 25.3, 25.4, 25.4 | 25.6, 25.6, 25.7, 25.7 |
| DZ1..3 | 0.02, 0.02, 0.03 | 0.02, 0.02, 0.03 |
| DF0 · DF0CLS · DWORST · DOVERALL | 0.060 · 1 · 2 · 2 | 0.060 · 1 · 2 · 2 |
| REV unticked (e) | DTS4, DTE4 "-"; the rest as above | same |
| Zeros 1, 1, 1 (g) | DZ 1, 1, 1 · DF0 2.000 · DF0CLS N/A · DOVERALL N/A · DWORST 2 | — |

The new columns match on every row of both directions (Task 3c): the zero row shows "-" for SQ/HREP/ERES/MRES; on the other rows
SQ = UREP·√3, HREP = √3, ERES = URES·√3 and MRES = √3, compared against the fixture's Excel UREP/URES; on every row UCERT/DSTD/LIN
= the row standard's K4/K2/K3, PCAL = 2, TDRIFT = DT·K1 and STEMP/VDRIFT/YLIN = √3. All 8 spot values match within 1e-9 relative.

## 4. git status

**Before** (session start): 86 tracked files modified (`M`), plus the untracked files of earlier phases, including the whole
`src/services/__tests__/fixtures/` folder (`??`). Neither new file existed. `docs/PHASE_54C2_RESULT.md` did not exist.

**After**: the same tracked files modified, plus:

```
?? docs/PHASE_54C2_RESULT.md
?? src/services/__tests__/phase54c2ForceRev3Template.test.ts
   src/services/__tests__/fixtures/forceIso7500Rev3Template.ts   (inside the already-untracked fixtures/ folder,
                                                                  so git status lists only "?? src/services/__tests__/fixtures/")
```

Check that nothing else changed: listing every file under `src`, `scripts`, `docs`, `firestore.rules` and `package.json` with
a write time in the last 45 minutes gives only the two new files, plus four docs files dated before this session started
(10:17): the 54C2 prompt (10:16:42), PHASE_54_STATUS.md (10:16:59), PHASE_54C1_RESULT.md (10:01) and a validation report
(09:43). No existing file was edited. No existing test was changed.

## 5. Task 4 — owner steps (not run; `--apply` was NOT run)

The flags, quoted from `scripts/importRecorderTemplate.ts` `parseArgs` (:78-113) and `USAGE` (:74-75):
`--file`, `--export`, `--equipment-type`, `--by`, and `--apply` (optional; without it, nothing is written). The npm script is
`"import:template": "tsx scripts/importRecorderTemplate.ts"` (package.json). Use `npm.cmd`, not `npm`: PowerShell drops the `--`.

### Step 1 — import as a draft

In PowerShell, in `C:\Users\seela\Desktop\LIMS-New` (replace the key file name and the email with your own; the email is the one
you sign in to LIMS with):

```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\seela\keys\your-key-file.json"
```

Report only (writes nothing):

```powershell
npm.cmd run import:template -- --file src/services/__tests__/fixtures/forceIso7500Rev3Template.ts --export FORCE_REV3_TEMPLATE --equipment-type "Universal Testing Machine" --by your.email@example.com
```

Check the report: `Template: Force ISO 7500-1 Rev.3`, `Columns: 54`, `Report only - nothing written.` Then write the draft:

```powershell
npm.cmd run import:template -- --file src/services/__tests__/fixtures/forceIso7500Rev3Template.ts --export FORCE_REV3_TEMPLATE --equipment-type "Universal Testing Machine" --by your.email@example.com --apply
```

It ends with `Written: recorderTemplates/... (draft). Not published.` The script never publishes and never overwrites. If a
template with this name already exists, it stops.

### Step 2 — check it in Test Data

Recorder Templates → "Force ISO 7500-1 Rev.3" (draft) → Test Data:
1. Tick **Tension** (and REV if you want Run 3′).
2. Type at least two points, e.g. the 2 kN and 50 kN rows of the 49I guide. With one row alone, F_N is that row.
3. **Also type** the Tension temperatures for Runs 1–3 (and Run 3′ if REV is ticked), and Z1–Z3. Otherwise DTS/DTE/DDT/DZ, and
   Rev.2's ENV/RESID lines, show a red `[unresolved: …]`. See §6, item 1.
4. Press **Show certificate text**. The Tension box should list **32 entries**, none of them red. The last 19 are DFN … DOVERALL.
   With REV unticked, DTS4 and DTE4 show `-`.
5. In the grid, the 12 new columns come after "Point (non-zero)" (PTNZ): Eval., s(q) (%) … Dist. factor u_lin.

### Step 3 — archive Rev.2, THEN publish Rev.3

The order is required by the code (`src/services/recorderTemplateService.ts`):
- `publishTemplate` (:403) reads `recorderTemplateActiveLocks/{equipmentTypeId}`. If another template holds it, publishing is
  refused with *"Equipment type already has a different active template (…). Archive it first."* (:423-426).
- `archiveTemplate` (:478) deletes that lock when the archived template holds it (:492-494).

So: **1. archive "Force ISO 7500-1 Rev.2"**, **2. publish "Force ISO 7500-1 Rev.3"**. If you publish first, it is refused and
nothing changes. Between the two steps, no Force template is active for Universal Testing Machine, so do them one right after the other.

Note: the certificate keeps working. Its record tables pick columns by id (`renderRecordTable.ts` `getRecordTableColumns`), and
each certificate text element prints only the one block it names (`certificateTextSource.ts`, `source.blockId`), so the new
columns and blocks change nothing there. The 10 numberFormats carry over the decimals you set on Rev.2. Records already pinned to
Rev.2 (test records only) stay on Rev.2.

## 6. What in the prompt proved wrong or incomplete

1. **Task 4 step 2 is incomplete as written.** "Type a few points, then press Show certificate text" would show red
   `[unresolved]` entries. The blocks read the environment rounds (DTS/DTE/DDT, and Rev.2's ENV) and Z1–Z3 (DZ, and Rev.2's
   RESID/F0). If the owner leaves these blank, those blocks are unresolved. The removed-guard check in §2 shows that reading a
   round that was not recorded gives an unresolved entry. The step in §5 says to type them. (This is from the code and the test;
   I did not run the builder screen.)
2. Small anchor drift: `phase50h1ForceCertificateText.test.ts` "forceEnv/Variation :164-193" is `CHECKBOX_IDS` :164,
   `Variation` :172, `forceEnv` :181-193. Every other anchor and file size in the prompt matched (8,054 / 12,643 / 24,447 bytes;
   all line anchors).
3. Not a prompt error, but worth knowing: `src/types/index.ts:679` says `numberFormat` is for "type 'number' only (ADR-011)".
   In fact the builder (`RecorderTemplateBuilderPage.tsx:1565-1578`) and the grid (`recordingGridDocument.ts:391`) use it on
   formula columns too, which is how the owner set it on Rev.2. The comment is out of date. I did not change it (out of scope).

No golden value, expected string or rule in the prompt was found to differ. Every number was checked against the fixture and
the spot values.

## 7. Housekeeping — docs/ root

Files at the docs/ root: `.gitkeep`, `FORMULA_REFERENCE.md`, `PHASE_54_STATUS.md`, `PHASE_54C2_PROMPT_FORCE_RECORDER_REV3.md`,
`PHASE_54C2_RESULT.md`. Nothing else. There are also the folders `adr/`, `completed/`, `reference/` and `validation-reports/` (left as they are).

## 8. The test file in full

`src/services/__tests__/phase54c2ForceRev3Template.test.ts`:

```ts
/**
 * phase54c2ForceRev3Template.test.ts
 *
 * Phase 54C2 — "Force ISO 7500-1 Rev.3" (fixtures/forceIso7500Rev3Template.ts):
 * Rev.2 (fixtures/forceIso7500CertificateTemplate.ts) plus the owner's builder
 * decimals on 10 columns, 12 Excel UncBudget columns at the end of section M,
 * and 19 report text blocks for the data record's per-direction header values.
 * Written before the template, as the gate.
 *
 *   a. Verify accepts it
 *   b. Rev.2 kept: fields, the first 42 columns (plus the 10 numberFormats),
 *      the 13 Rev.2 blocks; then the 12 new columns and the 19 new blocks
 *   c. golden, both directions, REV ticked: every row of every column
 *   d. golden blocks, both directions
 *   e. REV unticked, rounds 7, 8, 15, 16 not recorded
 *   f. only one direction ticked, the other direction's rounds not recorded
 *   g. zeros 1, 1, 1
 *   h. the import script's document
 *
 * The harnesses are phase49iForceTemplate's (columns) and
 * phase50h1ForceCertificateText's (blocks), copied, as test files export
 * nothing. Every special character is written with String.fromCharCode.
 *
 * g. Zeros Z1–Z3 = 1, 1, 1 (otherwise golden), Tension:
 *
 *   | block    | text  |
 *   |----------|-------|
 *   | DZ1..3   | "1"   |
 *   | DF0      | "2.000" |
 *   | DF0CLS   | "N/A" |
 *   | DOVERALL | "N/A" |
 *   | DWORST   | "2"   |
 *
 * Deliberate differences from the Excel (owner-approved 2026-10-21):
 *
 *   | Excel cell          | Excel prints                        | We print                         |
 *   |---------------------|-------------------------------------|----------------------------------|
 *   | UncBudget E4        | a fixed "N" (values are in kN)      | DUNIT = the reporting unit, "kN" |
 *   | RawData H13         | r converted, 5 decimals ("0.00001") | DRES = r as recorded, "0.01 N"   |
 *   | RelErr B44/E44/H44  | 5 decimals ("0.02000")              | DZ = as typed, "0.02"            |
 *   | RelErr D49–D51      | "2.0"                               | "2", as on the certificate       |
 */

import { describe, it, expect } from 'vitest';
import type { RecordColumn, RecordRow, RecorderTemplate, RoundEnvironment } from '../../types';
import { evaluateMockup, type MockupCellResult, type StandardsById } from '../recorderTemplateMockup';
import { environmentToEnvMap } from '../recordEnvironment';
import { recalculateRecord } from '../recordRecalculation';
import { makeStandardKey } from '../referenceStandardVariables';
import { directionIds, directionInputIds, recordCheckboxIds, verifyTemplate } from '../recorderTemplateValidation';
import { buildTemplateDocument } from '../../../scripts/importRecorderTemplate';
import { EXCEL } from './fixtures/forceIso7500Excel';
import {
  FORCE_CERT_COLUMNS,
  FORCE_CERT_REPORT_BLOCKS,
  FORCE_CERT_TEMPLATE,
} from './fixtures/forceIso7500CertificateTemplate';
import { FORCE_REV3_TEMPLATE } from './fixtures/forceIso7500Rev3Template';

const PRIME = String.fromCharCode(0x2032); // ′
const SQRT3 = Math.sqrt(3);

// ── What Rev.3 must be ──────────────────────────────────────────────────────

/** Owner decision 2026-10-21: the builder decimals on the live Rev.2, exactly. */
const DECIMALS: Record<string, number> = { F1: 2, F2: 2, F3: 2, F3R: 2, QM: 3, B: 3, V: 3, A: 4, K: 2, REPU: 2 };

const NEW_COLUMNS: Array<[string, string, string]> = [
  ['SQ', 'Eval., s(q) (%)', '"-" if M_PT == 0 else STDEV(M_Q1, M_Q2, M_Q3)'],
  ['HREP', 'Dist. factor u_rep', '"-" if M_PT == 0 else SQRT(3)'],
  ['ERES', 'Eval. (aF, aZ) (%)', '"-" if M_PT == 0 else RSS(M_AZ, M_AF)'],
  ['MRES', 'Dist. factor u_res', '"-" if M_PT == 0 else SQRT(3)'],
  ['UCERT', 'Cal. uncert. of std (%)', 'STD_K4'],
  ['PCAL', 'Dist. factor u_cal', '2'],
  ['TDRIFT', 'Temp. drift x dT (%)', 'M_DT * STD_K1'],
  ['STEMP', 'Dist. factor u_temp', 'SQRT(3)'],
  ['DSTD', 'Drift of std (%)', 'STD_K2'],
  ['VDRIFT', 'Dist. factor u_drift', 'SQRT(3)'],
  ['LIN', 'Lin. approx. (%)', 'STD_K3'],
  ['YLIN', 'Dist. factor u_lin', 'SQRT(3)'],
];

const T = (t: number, c: number) => `ENV_TEMP_R${t} if DIR_IS_T == 1 else ENV_TEMP_R${c}`;

const NEW_BLOCKS: Array<[string, string, string]> = [
  ['DFN', 'Data record: F_N', '{NUMTEXT(SUMMARY_FN)}'],
  ['DUNIT', 'Data record: unit', '{DIR_UNIT}'],
  ['DRES', 'Data record: r', '{NUMTEXT(UUC_RES)} {UUC_UNIT}'],
  ['DDT', 'Data record: dT max', '{FIXED(col_max(M_DT), 1)}'],
  ['DTS1', 'Data record: start temp. Run 1', `{NUMTEXT(${T(1, 9)})}`],
  ['DTS2', 'Data record: start temp. Run 2', `{NUMTEXT(${T(3, 11)})}`],
  ['DTS3', 'Data record: start temp. Run 3', `{NUMTEXT(${T(5, 13)})}`],
  ['DTS4', `Data record: start temp. Run 3${PRIME}`, `{"-" if REC_REV == 0 else NUMTEXT(${T(7, 15)})}`],
  ['DTE1', 'Data record: end temp. Run 1', `{NUMTEXT(${T(2, 10)})}`],
  ['DTE2', 'Data record: end temp. Run 2', `{NUMTEXT(${T(4, 12)})}`],
  ['DTE3', 'Data record: end temp. Run 3', `{NUMTEXT(${T(6, 14)})}`],
  ['DTE4', `Data record: end temp. Run 3${PRIME}`, `{"-" if REC_REV == 0 else NUMTEXT(${T(8, 16)})}`],
  ['DZ1', 'Data record: residual zero Run 1', '{NUMTEXT(DIR_IN_Z1)}'],
  ['DZ2', 'Data record: residual zero Run 2', '{NUMTEXT(DIR_IN_Z2)}'],
  ['DZ3', 'Data record: residual zero Run 3', '{NUMTEXT(DIR_IN_Z3)}'],
  ['DF0', 'Data record: f0', '{FIXED(SUMMARY_F0, 3)}'],
  ['DF0CLS', 'Data record: class f0', '{NUMTEXT(SUMMARY_F0CLSN) if SUMMARY_F0CLSN < 99 else "N/A"}'],
  ['DWORST', 'Data record: worst class', '{NUMTEXT(SUMMARY_WORSTN) if SUMMARY_WORSTN < 99 else "N/A"}'],
  ['DOVERALL', 'Data record: overall class', '{SUMMARY_CLS}'],
];

const REV2_BLOCK_IDS = FORCE_CERT_REPORT_BLOCKS.map((block) => block.id);
const NEW_BLOCK_IDS = NEW_BLOCKS.map(([id]) => id);
const ALL_BLOCK_IDS = [...REV2_BLOCK_IDS, ...NEW_BLOCK_IDS];
const REV2_COLUMN_IDS = FORCE_CERT_COLUMNS.map((column) => column.id);
const NEW_COLUMN_IDS = NEW_COLUMNS.map(([id]) => id);

// ── The harness (phase49iForceTemplate / phase50h1ForceCertificateText, copied) ──

type DirectionName = keyof typeof EXCEL.directions;
const DIRECTION_ID: Record<DirectionName, string> = { Tension: 'T', Compression: 'C' };
const DIRECTION_NAMES = Object.keys(EXCEL.directions) as DirectionName[];
const TYPED_KEYS = ['PT', 'U1', 'S1', 'U2', 'S2', 'U3', 'S3', 'U3R', 'S3R'] as const;
const EXACT_ROW_KEYS = new Set(['CLS', 'CMC', 'REPU']);

function standardKey(name: string): string {
  const standard = EXCEL.standards[name as keyof typeof EXCEL.standards];
  const equationId = standard.equation.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return makeStandardKey(standard.equipmentId, equationId);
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
  DIRECTION_NAMES.forEach((name, d) => {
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

/** Columns, REV ticked, every round recorded (phase49iForceTemplate's recalc). */
function recalc(template: RecorderTemplate, direction: DirectionName) {
  return recalculateRecord(
    template,
    rowsOf(direction),
    environment(),
    STANDARDS,
    EXCEL.job.reportUnit,
    { uucResolution: EXCEL.job.uucResolution, uucUnit: EXCEL.job.uucUnit },
    { checkboxIds: recordCheckboxIds(template), values: ALL_TICKED },
    {
      directionIds: directionIds(template),
      current: DIRECTION_ID[direction],
      inputs: { ids: directionInputIds(template), values: zerosOf(direction) },
    },
  );
}

interface Variation {
  /** Checkboxes changed from "all ticked". */
  ticked?: Record<string, boolean>;
  /** Environment rounds not recorded. */
  leaveOut?: number[];
  /** Z1–Z3 instead of the golden ones. */
  zeros?: Record<string, string>;
}

function evaluateDirection(template: RecorderTemplate, direction: DirectionName, variation: Variation = {}) {
  const env = environmentToEnvMap(
    environment(variation.leaveOut),
    EXCEL.job.reportUnit,
    { uucResolution: EXCEL.job.uucResolution, uucUnit: EXCEL.job.uucUnit },
    { checkboxIds: recordCheckboxIds(template), values: { ...ALL_TICKED, ...variation.ticked } },
    {
      directionIds: directionIds(template),
      current: DIRECTION_ID[direction],
      inputs: { ids: directionInputIds(template), values: variation.zeros ?? zerosOf(direction) },
    },
  );
  return evaluateMockup(template, rowsOf(direction), env, STANDARDS, {}, {
    DIR_NAME: direction,
    DIR_UNIT: EXCEL.job.reportUnit,
    UUC_UNIT: EXCEL.job.uucUnit,
    REMARK: '',
  });
}

/** Every block's filled text, failing on any unresolved entry; `ids` = the blocks expected, in order. */
function textsOf(
  direction: DirectionName,
  variation: Variation = {},
  template: RecorderTemplate = FORCE_REV3_TEMPLATE,
  ids: string[] = ALL_BLOCK_IDS,
): Record<string, string> {
  const texts = evaluateDirection(template, direction, variation).texts ?? {};
  expect(Object.keys(texts)).toEqual(ids);
  for (const [id, { unresolved }] of Object.entries(texts)) {
    expect({ id, unresolved }).toEqual({ id, unresolved: [] });
  }
  return Object.fromEntries(Object.entries(texts).map(([id, { text }]) => [id, text]));
}

const pick = (texts: Record<string, string>, ids: string[]) => Object.fromEntries(ids.map((id) => [id, texts[id]]));

// ── Comparison (phase49iForceTemplate's mismatch, copied) ───────────────────

const REL_TOL = 1e-9;
const ABS_TOL = 1e-12;

/** null when the cell matches; otherwise why not, with both values. */
function mismatch(actual: MockupCellResult | undefined, expected: unknown, exact: boolean): string | null {
  if (!actual) return `no result (expected ${JSON.stringify(expected)})`;
  if (actual.error) return `${actual.error.kind}: ${actual.error.message} (expected ${JSON.stringify(expected)})`;
  if (expected === null || expected === '-') {
    return actual.value === '-' ? null : `app ${JSON.stringify(actual.value)}, Excel dash (expected "-")`;
  }
  if (typeof expected !== 'number' || typeof actual.value !== 'number') {
    return `app ${JSON.stringify(actual.value)}, Excel ${JSON.stringify(expected)}`;
  }
  if (exact) return actual.value === expected ? null : `app ${actual.value}, Excel ${expected} (exact)`;
  const diff = Math.abs(actual.value - expected);
  if (diff <= ABS_TOL || diff <= REL_TOL * Math.abs(expected)) return null;
  return `app ${actual.value}, Excel ${expected}, relative difference ${(diff / Math.abs(expected)).toExponential(3)}`;
}

// ── a. Verify ───────────────────────────────────────────────────────────────

describe('a. Verify', () => {
  it('verifyTemplate(FORCE_REV3_TEMPLATE) is []', () => {
    expect(verifyTemplate(FORCE_REV3_TEMPLATE)).toEqual([]);
  });
});

// ── b. Rev.2 kept ───────────────────────────────────────────────────────────

describe('b. Rev.2 kept, then the new columns and blocks', () => {
  it('a new id and name; every other top-level field equals Rev.2', () => {
    const { id, name, sections, reportBlocks, ...rest } = FORCE_REV3_TEMPLATE;
    const { id: _id, name: _name, sections: rev2Sections, reportBlocks: _blocks, ...rev2Rest } = FORCE_CERT_TEMPLATE;
    expect(id).toBe('force-iso-7500-1-rev3');
    expect(name).toBe('Force ISO 7500-1 Rev.3');
    expect(rest).toEqual(rev2Rest);
    expect(sections).toHaveLength(1);
    const { columns: _columns, ...section } = sections[0];
    const { columns: _rev2Columns, ...rev2Section } = rev2Sections[0];
    expect(section).toEqual(rev2Section);
    expect(reportBlocks).toHaveLength(32);
  });

  it('columns 0–41 are Rev.2, with numberFormat on exactly the 10 owner columns', () => {
    const columns = FORCE_REV3_TEMPLATE.sections[0].columns;
    expect(columns).toHaveLength(54);
    expect(FORCE_CERT_COLUMNS).toHaveLength(42);
    expect(FORCE_CERT_COLUMNS.some((column) => column.numberFormat !== undefined)).toBe(false);
    const withFormat: Record<string, number> = {};
    columns.slice(0, 42).forEach((column, i) => {
      const { numberFormat, ...rest } = column;
      expect(rest).toEqual(FORCE_CERT_COLUMNS[i]);
      if (numberFormat !== undefined) {
        expect(numberFormat).toEqual({ notation: 'fixed', decimals: numberFormat.decimals });
        withFormat[column.id] = numberFormat.decimals;
      }
    });
    expect(withFormat).toEqual(DECIMALS);
  });

  it('columns 42–53 are the 12 new formula columns, in order, without numberFormat', () => {
    const expected: RecordColumn[] = NEW_COLUMNS.map(([id, label, expression], i) => ({
      id,
      label,
      order: 42 + i,
      type: 'formula',
      expression,
    }));
    expect(FORCE_REV3_TEMPLATE.sections[0].columns.slice(42)).toEqual(expected);
  });

  it('reportBlocks 0–12 are Rev.2; 13–31 are the 19 new text blocks, in order', () => {
    const blocks = FORCE_REV3_TEMPLATE.reportBlocks!;
    expect(blocks.slice(0, 13)).toEqual(FORCE_CERT_REPORT_BLOCKS);
    expect(blocks.slice(13).map((block) => block.id)).toEqual(NEW_BLOCK_IDS);
    expect(blocks.slice(13)).toEqual(
      NEW_BLOCKS.map(([id, label, text], i) => ({
        id,
        label,
        order: 13 + i,
        kind: 'text',
        columns: [],
        defaultRowCount: 0,
        text,
      })),
    );
    for (const block of blocks) expect(block.text).not.toMatch(/[\r\n]/);
  });

  it('leaves Rev.2 untouched', () => {
    expect(FORCE_CERT_TEMPLATE.id).toBe('force-iso-7500-1-rev2');
    expect(FORCE_CERT_TEMPLATE.name).toBe('Force ISO 7500-1 Rev.2');
    expect(FORCE_CERT_TEMPLATE.sections[0].columns).toBe(FORCE_CERT_COLUMNS);
    expect(FORCE_CERT_TEMPLATE.reportBlocks).toBe(FORCE_CERT_REPORT_BLOCKS);
    expect(FORCE_CERT_REPORT_BLOCKS).toHaveLength(13);
  });
});

// ── c. The columns on the golden data ───────────────────────────────────────

describe.each(DIRECTION_NAMES)('c. %s, REV ticked: every column on every row', (direction) => {
  const result = recalc(FORCE_REV3_TEMPLATE, direction);
  const rev2 = recalc(FORCE_CERT_TEMPLATE, direction);
  const expectedRows = EXCEL.directions[direction].rows;
  const DT = EXCEL.directions[direction].summary.DT;

  it('no column has an error on any row', () => {
    const errors: string[] = [];
    result.rowResults.forEach((cells, i) => {
      for (const id of [...REV2_COLUMN_IDS, ...NEW_COLUMN_IDS]) {
        const cell = cells[`M_${id}`];
        if (!cell) errors.push(`row ${i} M_${id}: no result`);
        else if (cell.error) errors.push(`row ${i} M_${id}: ${cell.error.kind}: ${cell.error.message}`);
      }
    });
    expect(errors).toEqual([]);
  });

  it('every Rev.2 column equals Rev.2 exactly, and the Excel within the 49I tolerances', () => {
    const failures: string[] = [];
    result.rowResults.forEach((cells, i) => {
      for (const id of REV2_COLUMN_IDS) {
        if (JSON.stringify(cells[`M_${id}`]) !== JSON.stringify(rev2.rowResults[i][`M_${id}`])) {
          failures.push(`row ${i} ${id}: Rev.3 ${JSON.stringify(cells[`M_${id}`])}, Rev.2 ${JSON.stringify(rev2.rowResults[i][`M_${id}`])}`);
        }
      }
      for (const [key, expected] of Object.entries(expectedRows[i].excel)) {
        const why = mismatch(cells[`M_${key}`], expected, EXACT_ROW_KEYS.has(key));
        if (why) failures.push(`row ${i} PT=${expectedRows[i].input.PT} ${key}: ${why}`);
      }
    });
    expect(failures).toEqual([]);
  });

  it('the 12 new columns: zero row dashes; G = I·H, L = N·M; O–Y from the row standard and DT', () => {
    const failures: string[] = [];
    result.rowResults.forEach((cells, i) => {
      const { input, excel } = expectedRows[i];
      const standard = EXCEL.standards[input.STD as keyof typeof EXCEL.standards];
      const expected: Record<string, unknown> =
        input.PT === 0
          ? { SQ: '-', HREP: '-', ERES: '-', MRES: '-' }
          : {
              SQ: (excel.UREP as number) * SQRT3,
              HREP: SQRT3,
              ERES: (excel.URES as number) * SQRT3,
              MRES: SQRT3,
            };
      Object.assign(expected, {
        UCERT: standard.K4,
        PCAL: 2,
        TDRIFT: DT * standard.K1,
        STEMP: SQRT3,
        DSTD: standard.K2,
        VDRIFT: SQRT3,
        LIN: standard.K3,
        YLIN: SQRT3,
      });
      for (const [key, value] of Object.entries(expected)) {
        const why = mismatch(cells[`M_${key}`], value, false);
        if (why) failures.push(`row ${i} PT=${input.PT} ${key}: ${why}`);
      }
    });
    expect(Object.keys(result.rowResults[0]).filter((key) => NEW_COLUMN_IDS.includes(key.slice(2)))).toHaveLength(12);
    expect(failures).toEqual([]);
  });
});

describe('c. spot values from the xlsm (Tension)', () => {
  const result = recalc(FORCE_REV3_TEMPLATE, 'Tension');
  const rows = EXCEL.directions.Tension.rows;
  const rowAt = (pt: number) => {
    const indexes = rows.flatMap((row, i) => (row.input.PT === pt ? [i] : []));
    expect(indexes).toHaveLength(1);
    return result.rowResults[indexes[0]];
  };

  it.each([
    [2, 'SQ', 0.019967421705580104],
    [2, 'ERES', 0.0005003998401278721],
    [2, 'UCERT', 0.13],
    [2, 'TDRIFT', 0.003999999999999986],
    [50, 'SQ', 0.00032122579000943825],
    [50, 'ERES', 2.8284271247461902e-5],
    [50, 'UCERT', 0.11],
    [50, 'DSTD', 0.11],
  ] as const)('%s kN %s = %s', (pt, key, expected) => {
    expect(mismatch(rowAt(pt)[`M_${key}`], expected, false)).toBeNull();
  });
});

// ── d. The blocks on the golden data ────────────────────────────────────────

const GOLDEN: Record<DirectionName, Record<string, string>> = {
  Tension: {
    DFN: '50', DUNIT: 'kN', DRES: '0.01 N', DDT: '0.4',
    DTS1: '25', DTS2: '25', DTS3: '25.1', DTS4: '25.1',
    DTE1: '25.3', DTE2: '25.3', DTE3: '25.4', DTE4: '25.4',
    DZ1: '0.02', DZ2: '0.02', DZ3: '0.03',
    DF0: '0.060', DF0CLS: '1', DWORST: '2', DOVERALL: '2',
  },
  Compression: {
    DFN: '50', DUNIT: 'kN', DRES: '0.01 N', DDT: '0.4',
    DTS1: '25.3', DTS2: '25.3', DTS3: '25.4', DTS4: '25.4',
    DTE1: '25.6', DTE2: '25.6', DTE3: '25.7', DTE4: '25.7',
    DZ1: '0.02', DZ2: '0.02', DZ3: '0.03',
    DF0: '0.060', DF0CLS: '1', DWORST: '2', DOVERALL: '2',
  },
};

const TEMPERATURE_IDS = ['DTS1', 'DTS2', 'DTS3', 'DTS4', 'DTE1', 'DTE2', 'DTE3', 'DTE4'];

describe.each(DIRECTION_NAMES)('d. %s, golden, REV ticked: the blocks', (direction) => {
  it('the 13 Rev.2 blocks equal what Rev.2 gives for the same inputs', () => {
    expect(pick(textsOf(direction), REV2_BLOCK_IDS)).toEqual(
      textsOf(direction, {}, FORCE_CERT_TEMPLATE, REV2_BLOCK_IDS),
    );
  });

  it('the 19 new blocks', () => {
    expect(pick(textsOf(direction), NEW_BLOCK_IDS)).toEqual(GOLDEN[direction]);
  });
});

// ── e. REV unticked ─────────────────────────────────────────────────────────

describe.each(DIRECTION_NAMES)('e. %s, REV unticked, rounds 7, 8, 15, 16 not recorded', (direction) => {
  it('DTS4 and DTE4 are "-"; the other 17 new blocks as in d; nothing unresolved', () => {
    const texts = textsOf(direction, { ticked: { REV: false }, leaveOut: [7, 8, 15, 16] });
    expect(pick(texts, NEW_BLOCK_IDS)).toEqual({ ...GOLDEN[direction], DTS4: '-', DTE4: '-' });
  });
});

// ── f. One direction ────────────────────────────────────────────────────────

describe('f. only one direction ticked, the other direction\'s rounds not recorded', () => {
  it('only Tension (rounds 9–16 left out), Tension evaluated: the temperatures as in d', () => {
    const texts = textsOf('Tension', { ticked: { COMP: false }, leaveOut: [9, 10, 11, 12, 13, 14, 15, 16] });
    expect(pick(texts, TEMPERATURE_IDS)).toEqual(pick(GOLDEN.Tension, TEMPERATURE_IDS));
  });

  it('only Compression (rounds 1–8 left out), Compression evaluated: the temperatures as in d', () => {
    const texts = textsOf('Compression', { ticked: { TENS: false }, leaveOut: [1, 2, 3, 4, 5, 6, 7, 8] });
    expect(pick(texts, TEMPERATURE_IDS)).toEqual(pick(GOLDEN.Compression, TEMPERATURE_IDS));
  });
});

// ── g. Zeros 1, 1, 1 (table in the header) ──────────────────────────────────

describe('g. zeros 1, 1, 1, Tension', () => {
  it('DZ "1"; DF0 "2.000"; DF0CLS and DOVERALL "N/A"; DWORST "2"', () => {
    const texts = textsOf('Tension', { zeros: { Z1: '1', Z2: '1', Z3: '1' } });
    expect(pick(texts, ['DZ1', 'DZ2', 'DZ3', 'DF0', 'DF0CLS', 'DOVERALL', 'DWORST'])).toEqual({
      DZ1: '1', DZ2: '1', DZ3: '1', DF0: '2.000', DF0CLS: 'N/A', DOVERALL: 'N/A', DWORST: '2',
    });
  });

  it('the deliberate differences from the Excel (header table)', () => {
    const texts = textsOf('Tension');
    expect(texts.DUNIT).toBe('kN');
    expect(texts.DUNIT).not.toBe('N');
    expect(texts.DRES).toBe('0.01 N');
    expect(texts.DRES).not.toBe('0.00001');
    expect([texts.DZ1, texts.DZ2, texts.DZ3]).toEqual(['0.02', '0.02', '0.03']);
    expect(texts.DZ1).not.toBe('0.02000');
    expect([texts.DF0CLS, texts.DWORST, texts.DOVERALL]).toEqual(['1', '2', '2']);
    expect(texts.DWORST).not.toBe('2.0');
  });
});

// ── h. The import script's document ─────────────────────────────────────────

describe('h. buildTemplateDocument', () => {
  it('name, 54 section-M columns with the 10 numberFormats, 32 reportBlocks', () => {
    const doc = buildTemplateDocument(FORCE_REV3_TEMPLATE, 'eqt', 'uid', () => 'ts');
    expect(doc.name).toBe('Force ISO 7500-1 Rev.3');
    expect(doc.sections).toHaveLength(1);
    expect(doc.sections[0].columns).toHaveLength(54);
    expect(doc.sections[0].columns).toEqual(FORCE_REV3_TEMPLATE.sections[0].columns);
    const formats = Object.fromEntries(
      doc.sections[0].columns
        .filter((column: RecordColumn) => column.numberFormat !== undefined)
        .map((column: RecordColumn) => [column.id, column.numberFormat]),
    );
    expect(formats).toEqual(
      Object.fromEntries(Object.entries(DECIMALS).map(([id, decimals]) => [id, { notation: 'fixed', decimals }])),
    );
    expect(doc.reportBlocks).toHaveLength(32);
    expect(doc.reportBlocks).toEqual(FORCE_REV3_TEMPLATE.reportBlocks);
  });
});
```
