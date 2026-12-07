# Phase 88D — Extensometer certificate sentences — RESULT

Date: 2026-12-01. **Built after a gate stop and the planner's rulings.** Nothing committed, nothing imported,
Firestore not touched.

- First pass: stopped at Task 1 with three STOP conditions (§0–§6 below, unchanged).
- Owner ruling, same day: **S1 option A** and **S2 option A** (§6). S3 is report-only: no column was added, and it
  stays open for 88F.
- Then built (§10–§15): the two new files below, test 21/21, suite **332 files / 6058 tests**, 0 failed, tsc 0,
  scratch tsc 0.

New files (the only changes besides this RESULT):
- `src/services/__tests__/fixtures/extensometerIso9513CertificateTemplate.ts` exports `EXTENSOMETER_CERT_REPORT_BLOCKS`
  and `EXTENSOMETER_CERT_TEMPLATE`. It imports only `EXTENSOMETER_TEMPLATE`.
- `src/services/__tests__/phase88dExtensometerTexts.test.ts`: cases a–f, 21 tests.

## 0. The gate stop (first pass)

Three STOP conditions were hit, each proved by running the real code (scratch script, §3):

| # | STOP rule in the prompt | What was found |
|---|---|---|
| S1 | "a sentence below cannot be written with what a report-text placeholder already supports" | Block 4 COND: the calibration factor `CALF` is a **text** record input. No formula name exists for it: `REC_CALF` is refused by `verifyTemplate` and reads `[unresolved: REC_CALF]`. |
| S2 | "the app's ROUND gives 22.1 for the mean 22.15 of the Range 1 temperatures" | It does. `AVERAGE(21.7, 22.4, 22.0, 22.3, 22.4, 22.1)` is 22.149999999999995 in binary, so the Crosshead ENV rule prints **`Range 1: Temperature 22.1 ± 0.4 °C`**, not the prompt's `22.2 ± 0.5`. ROUND is not the problem: `ROUND(22.15, 1)` written as a number gives 22.2. |
| S3 | "If a listed quantity has NONE: STOP and report it" (Task 1 b) | Several gauge-length quantities have no section-M column (§4): Le, method, L′e 1–3, worst \|qLe\|, the gauge-length class as text, and qLe 1–3 if that means one per reading. |

The prompt error the prompt asked me to look for is S1. Task 1 a asks for "the text input REC_CALF" as if a text input
had a `REC_` name. Only checkbox and number record inputs do (Phase 49D / 88A).

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

- `git branch`: `* feature/trace-ui`. Others: claude/phase-75-email-code-login-5aad3b, feature/analysis-module,
  feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145,
  recovery/20251128-115142.
- `git rev-parse --short HEAD`: **f78d7d6** (as expected).
- `git worktree list`:
  - `C:/Users/seela/Desktop/LIMS-New  f78d7d6 [feature/trace-ui]`
  - `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 (detached HEAD)`.
    This is the known Phase 75 leftover. `git -C … status --short` shows 0 lines. It was not touched.
- node processes:
  - 25268 `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`
  - 6400 `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"`: the dev server, from
    the project folder
  - 41360, 6924, 34700, 11420: `@modelcontextprotocol/server-pdf --stdio` (from
    `C:\Users\seela\AppData\Local\npm-cache\_npx\...`), not the app
  - Nothing runs from `LIMS-New-Backup`.
- No other Claude session was running (ListAgents).
- `git status --short` saved whole before any work: scratchpad `status_before.txt`, **180 lines**. That is the 88C4
  correction RESULT's 179 plus `?? docs/PHASE_88D_PROMPT_EXTENSOMETER_TEXTS.md` (this prompt).

## 2. Baseline: carried, not run

HEAD = f78d7d6. The change list since `docs/completed/PHASE_88C4_CORRECTION_RESULT.md` was written
(LastWriteTime 12/01/2026 12:28:21) is **empty**:

```
$since = (Get-Item docs\completed\PHASE_88C4_CORRECTION_RESULT.md).LastWriteTime
git ls-files -m -o --exclude-standard -- . ":(exclude)docs" | Where-Object { … -gt $since }
→ (no output)
```

The baseline is therefore **331 files / 6037 tests, 0 failed, tsc 0** (88C4 correction RESULT). The suite was not run
in this phase because nothing was built (Task 5 not reached).

## 3. How the gate was checked

What I read: the evaluation path of a report text. `evaluateMockup` fills each `{…}` of a text block in block
context, with `env`, `rows` (filled rows, for `col_*`), `summary` and `textPlaceholder`
(`src/services/recorderTemplateMockup.ts:595-610`). The evaluator resolves `ENV_`, `UUC_`, `REC_`, `DIR_IS_` and
`DIR_IN_` from `env` in **every** context, block included (`src/modules/recorder/formula/evaluator.ts:481-545`). Only
`DIR_NAME`, `DIR_UNIT`, `UUC_UNIT` and `REMARK` come from the caller
(`src/modules/recorder/formula/textFunctions.ts:55`). `environmentToEnvMap` writes `REC_<id>` only for
`rec.checkboxIds` and `rec.numberIds` (`src/services/recordEnvironment.ts:181-188`). Verify allows `REC_<id>` only
for checkbox and number inputs (`recordFormulaInputIds`, `src/services/recorderTemplateValidation.ts:580-584`).

What I ran: a scratch script outside the repo,
`C:\Users\seela\AppData\Local\Temp\claude\d957671e014b068b\dfaa3996-6014-4438-9b10-ef9bd4d423d2\scratchpad\probe88d.ts`,
run with `npx.cmd tsx`. Its full output is in `probe88d.out.txt` in the same folder. It uses `EXTENSOMETER_TEMPLATE`
plus probe text blocks, the 88C input builder (spec §6, Range 1 Increasing, 8 rows 50…700 mm, LD 0.001 → r 1 µm, the
GL instrument = CAL-DMN-001), rounds 1–6 = 21.7, 22.4, 22.0, 22.3, 22.4, 22.1, CALF '1', and the real
`environmentToEnvMap` → `evaluateMockup` → `verifyTemplate`. Output (verbatim):

```
env keys REC_*: REC_INS1 … REC_INS8 REC_R1 REC_R2 REC_R3 REC_R1DEC REC_R2DEC REC_R3DEC REC_NC REC_GLVAR REC_SPEC
                REC_INDIR REC_ANALOG REC_ASLEFT REC_LMAX REC_LMIN REC_LD REC_AB REC_AA REC_AI      (no REC_CALF … REC_NOTE)
AVERAGE in JS: 22.149999999999995
{DIR_IS_R1}{DIR_IS_R2}{DIR_IS_R3}            → "100"
{DIR_NAME}                                   → "Range 1"
{REC_R1DEC}{REC_R2DEC}{REC_R3DEC}            → "000"
{REC_SPEC}{REC_GLVAR}{REC_ASLEFT}            → "000"
{REC_CALF}                                   → "[unresolved: REC_CALF]"   unresolved ["REC_CALF"]
{REC_NOTE}                                   → "[unresolved: REC_NOTE]"   unresolved ["REC_NOTE"]
{NUMTEXT(DIR_IN_LEU)}                        → "25"
{SUMMARY_CLS}                                → "1"
{"out" if SUMMARY_CLS == "Out of class" else "in"} → "in"
{NUMTEXT(col_min(M_NOM))} to {NUMTEXT(col_max(M_NOM))} → "50 to 700"
{FIXED(ROUND(AVERAGE(ENV_TEMP_R1 … R6), 1), 1)} → "22.1"
{FIXED(ROUND(22.15, 1), 1)}                  → "22.2"
{"a" + "b"}                                  → "[unresolved: "a" + "b"]"
{"Remark: " if REMARK != "" else ""}{REMARK} → ""
{"As-left" if REC_ASLEFT == 1 else "As-found"}; Normal → "As-found; Normal"
summary CLS/CLSN: {"value":"1"} {"value":3}
verifyTemplate issues:
  Report block 'PCALF', placeholder {REC_CALF}: 'REC_CALF' is not a record-input checkbox in this template.
  Report block 'PNOTE', placeholder {REC_NOTE}: 'REC_NOTE' is not a record-input checkbox in this template.
```

Candidate texts for the blocks that can be written, same inputs (second part of the script):

```
DIRN  "Range 1: Increasing"
GLT   "Fixed (Le = 25 mm)"
ENVX  "Range 1: Temperature 22.1 ± 0.4 °C"      ← the Crosshead rule, copied exactly (S2)
ENV9  "Range 1: Temperature 22.2 ± 0.5 °C"      ← mean taken as ROUND(ROUND(AVERAGE(…), 9), 1): option S2-A below
CLSB  "Range 1 (Increasing, 50 to 700 mm): meets class 1 of ISO 9513:2012"
verifyTemplate(candidates): []
```

String concatenation with `+` does **not** work in a placeholder, so a sentence has to be built from placeholders and
`"…" if … else ""` parts (as the 67F REM block does). String comparison (`==`, `!=`) works.

## 4. Task 1 a: placeholder per item

| Item | Placeholder | Readable in a report text? |
|---|---|---|
| range name | `DIR_NAME` (caller-supplied, "Range 1/2/3") | yes |
| which range is evaluated | `DIR_IS_R1`, `DIR_IS_R2`, `DIR_IS_R3` (1 / 0) | **yes** (verified; the context said "unverified") |
| Decreasing ticks | `REC_R1DEC`, `REC_R2DEC`, `REC_R3DEC` | yes |
| SPEC, GLVAR, ASLEFT | `REC_SPEC`, `REC_GLVAR`, `REC_ASLEFT` | yes |
| calibration factor | none. `REC_CALF` does not exist (CALF is `type: 'text'`) | **NO**: Verify refuses it, and the text shows `[unresolved: REC_CALF]`. A blank text input therefore has no reading at all: it is neither "" nor awaiting input, because the name is unknown. |
| Le used | `DIR_IN_LEU` (with `NUMTEXT`) | yes |
| range class | `SUMMARY_CLS` ('0.2' / '0.5' / '1' / '2' / 'Out of class') | yes |
| smallest / largest nominal | `col_min(M_NOM)`, `col_max(M_NOM)` (with `NUMTEXT`) | yes |
| remark | `REMARK` (caller-supplied; blank → "") | yes |
| 6 temperatures of the range | `ENV_TEMP_R1…R18`, chosen with `DIR_IS_*` | yes (but S2 for the rounding) |

Per block:

| order | id | Writable with placeholders only? |
|---|---|---|
| 0 | DIRN | **yes**: `{DIR_NAME}: {("Decreasing" if REC_R1DEC == 1 else "Increasing") if DIR_IS_R1 == 1 else (… R2 …) }` |
| 1 | GLT | **yes**: SPEC first, then GLVAR, with `NUMTEXT(DIR_IN_LEU)` inside `"" if REC_SPEC == 1 else …` parts |
| 2 | ENV | **written, but STOP S2**: the Crosshead rule copied exactly gives 22.1 ± 0.4 for case a, not 22.2 ± 0.5 |
| 3 | CLS | **yes**: `"meets class " … SUMMARY_CLS` or `"does not meet any class"` by string comparison |
| 4 | COND | **NO (STOP S1)**: "As-found / As-left; Normal" can be written, the "; Calibration factor used: <CALF>" part cannot |
| 5 | REM | **yes**: the 67F REM text unchanged |

## 5. Task 1 b: data-record columns ("Excel quantity → column id, or NONE")

Read from the base fixture (`extensometerIso9513Template.ts`, section M, 73 columns) and spec §1/§3. The Excel workbook
was not opened (the prompt says do not survey anything else). The Excel quantities are the prompt's list.

**RelErr, per point**

| Excel quantity | Column (label) |
|---|---|
| lt1, li1, q1 | LT1 (Run 1 standard lt (mm)), LI1 (Run 1 extensometer li (mm)), Q1 (Relative bias run 1 (%)) |
| lt2, li2, q2 | LT2, LI2, Q2 |
| lt3, li3, q3 | LT3, LI3, Q3 |
| q̄ | QAVG (Mean relative bias (%)) |
| Δq | DQ (Spread of relative bias (%)) |
| qb (µm) | QB1–QB3 (Absolute bias run n (µm)); QBP (Largest absolute bias (µm)) if the Excel prints one per point |
| ares | ARES (Relative resolution (%)) |
| point class | CPT (Point class, text); CP is the code |

**Gauge-length table, per range**

| Excel quantity | Column |
|---|---|
| Le | **NONE** as a column. It is the direction inputs `DIR_IN_LE1–LE3` (and `DIR_IN_LEU`) |
| method | **NONE** as a column. It is the record checkbox `REC_INDIR`: one per record (88C ruling P3), while spec §1 line 55 says per set |
| L′e 1–3 | **NONE** as a column. These are the direction inputs `DIR_IN_G<m>A/B/C` |
| mean L′e | GM1–GM3 (Gauge-length set m mean (mm)) |
| qLe 1–3 | QL1–QL3 (Gauge-length set m error (%)) **if "1–3" means the three sets**. If it means one q per reading, it is **NONE**: spec §3 lines 74–75 define q_Le only from the mean of the 3 readings. I cannot tell which without the Excel. |
| qLe mean | QL1–QL3 (the error of the set mean) |
| worst \|qLe\| | **NONE**. CG is the worst class **code** over the sets, not the worst \|q_Le\| value |
| class | CG1–CG3, CG as **codes** only. No text column (no `clsname(M_CG)`), so the class as text is **NONE** |

**UncBudget, per point**

| Excel quantity | Column (label) |
|---|---|
| lt̄ | X (Mean lt (mm)) |
| standard used | STD (Standard) |
| q1–q3, q̄ | Q1–Q3, QAVG |
| u_b | UB (u_b repeatability (%)) |
| u_cal | UCAL (u_cal standard (%)) |
| u_A (temperature) | UA (u_A temperature (%)) |
| u_B (drift) | UBS. Its label says "u_B standard (%)" (`M_USTD / M_X * 100 / SQRT(3)`), not "drift". The value is spec §4's u_B; only the label word differs. |
| u_D | UD (u_D (0: lt used as read)) |
| u_std | USTDC (u_std combined standard (%)) |
| u_r,std | URS (u_r,std standard resolution (%)) |
| u_r | UR (u_r resolution (%)) |
| u_al | UAL (u_al alignment (%)) |
| u_q | UQ (u_q combined (%)) |
| ν_eff | NU (Effective DoF) |
| k | K (Coverage factor k) |
| U % | UP (U expanded (%)) |
| U µm | UUM (U expanded (µm)) |
| reported U (rounded up) | REPU (Reported U (%)) |

The per-point uncertainty budget is complete. Every NONE is in the gauge-length table, and most of those are direction
or record **inputs** that exist but are not section-M columns. Whether the 88F data-record PDF can print a direction
input directly I did not check (out of scope). No column was added.

## 6. Planner decisions needed

**S1 COND / CALF** (pick one):
- **A.** No calibration factor in the sentence: COND = `As-found; Normal` / `As-left; Normal` (writable now, Verify `[]`).
  The factor stays on the data record as typed.
- **B.** Make CALF a **number** record input in the base template. This edits the base fixture, which this prompt
  forbids. It also breaks 88C test a (`NUMBER_INPUT_IDS` = 6 ids, "the 6 number inputs"). And a number cannot hold a
  text factor such as "1.0002 (set in software)".
- **C.** An engine phase that exposes text record inputs to report text (e.g. a new text-only placeholder). This is an
  engine change, forbidden here.

**S2 ENV rounding** (pick one):
- **A.** Mean = `ROUND(ROUND(AVERAGE(…), 9), 1)`, and the same rounded mean inside the ± part. This is the `up2` trick
  already in this template (PHASE_60_RESULT §1 B). It is template only, with no engine change, and it gives
  **22.2 ± 0.5** (verified above). It differs from the Crosshead ENV text, so "copy the Crosshead rule exactly" must be
  relaxed.
- **B.** Keep the Crosshead rule exactly and change case a's expected text to **`Range 1: Temperature 22.1 ± 0.4 °C`**.
- Observation, not a verified finding: the Crosshead Displacement and Speed ENV blocks use the same
  `ROUND(AVERAGE(…), 1)` form (67F RESULT §4). By the same arithmetic they would print 22.1 for these six
  temperatures. I did not run those templates on these inputs.

**S3 data-record NONEs**: accept that Le, method and L′e 1–3 come from inputs, not columns, and settle in 88F how the
data record prints them. Also say whether "qLe 1–3" is per set (then QL1–QL3, no NONE) or per reading (NONE), and
whether "worst |qLe|" and the gauge-length class text are wanted as columns (a later phase; this prompt forbids
adding columns).

Case b–f expectations I checked by arithmetic only (not run, since no test exists). Range 2 = 151.2 / 6 → 25.2 ± 0.4.
Range 3 = 120.6 / 6 → 20.1 ± 0.5 (the JS mean 20.099999999999998 still rounds to 20.1). Case d's Out-of-class row is
88C test f's `synthetic(10.25)`, nominal 10, so its expected text would be `Range 1 (Increasing, 10 to 700 mm): does
not meet any class of ISO 9513:2012`.

## 7–9. (First pass) Owner steps, final checks, git status

First pass only: no template to import, no checks run, and git status showed only this RESULT. All three are
superseded by §13–§15.

## 10. Rulings applied (owner, 2026-12-01: "Both option A")

- **S1 A**: COND has no calibration factor: `As-found; Normal` / `As-left; Normal`. No block reads CALF.
- **S2 A**: the mean is `ROUND(ROUND(AVERAGE(<the range's 6 rounds>), 9), 1)`. The ± part is the Crosshead rule
  (larger of max − m and m − min, to 0.1) using that same m. Temperature only, no %RH.
- **S3**: nothing was added (this prompt forbids columns). The gauge-length data-record questions in §6 stay open for 88F.
- Expected texts that differ from the prompt's Task 2 / Task 3 tables because of the rulings:
  - COND in case a is `As-found; Normal`; the prompt had `…; Calibration factor used: 1`.
  - ASLEFT gives `As-left; Normal`.
  - CALF blank gives the case a texts unchanged.
  - Every other expected string is the prompt's, character for character.

## 11. The six blocks as written (printed from the template by `print88d.ts` in the scratchpad, not hand-copied)

Every block has kind `'text'`, columns `[]` and defaultRowCount `0`, with exactly the keys
columns/defaultRowCount/id/kind/label/order/text. `EXTENSOMETER_CERT_TEMPLATE` = `{ ...EXTENSOMETER_TEMPLATE,
reportBlocks }`: the same id, name, sections object, summary fields, record inputs, directions, rounds, and 88C2 fields.

```
0 | DIRN | Direction | {DIR_NAME}: {("Decreasing" if REC_R1DEC == 1 else "Increasing") if DIR_IS_R1 == 1 else (("Decreasing" if REC_R2DEC == 1 else "Increasing") if DIR_IS_R2 == 1 else ("Decreasing" if REC_R3DEC == 1 else "Increasing"))}
1 | GLT | Gauge-length type | {"Specimen-defined" if REC_SPEC == 1 else ("Variable" if REC_GLVAR == 1 else "Fixed")}{"" if REC_SPEC == 1 else " (Le = "}{"" if REC_SPEC == 1 else NUMTEXT(DIR_IN_LEU)}{"" if REC_SPEC == 1 else " mm)"}
2 | ENV | Environmental condition | {DIR_NAME}: Temperature {FIXED(m(R1) if DIR_IS_R1 == 1 else (m(R2) if DIR_IS_R2 == 1 else m(R3)), 1)} ± {FIXED(v(R1) if DIR_IS_R1 == 1 else (v(R2) if DIR_IS_R2 == 1 else v(R3)), 1)} °C
      m(Rn) = ROUND(ROUND(AVERAGE(the range's six ENV_TEMP_R…), 9), 1)
      v(Rn) = ROUND(MAX(MAX(six) - m(Rn), m(Rn) - MIN(six)), 1)
      six   = R1: ENV_TEMP_R1…R6, R2: ENV_TEMP_R7…R12, R3: ENV_TEMP_R13…R18
3 | CLS | Classification | {DIR_NAME} ({<the DIRN direction word>}, {NUMTEXT(col_min(M_NOM))} to {NUMTEXT(col_max(M_NOM))} mm): {"does not meet any class" if SUMMARY_CLS == "Out of class" else "meets class "}{"" if SUMMARY_CLS == "Out of class" else SUMMARY_CLS} of ISO 9513:2012
4 | COND | Condition of equipment | {"As-left" if REC_ASLEFT == 1 else "As-found"}; Normal
5 | REM | Remark | {"Remark: " if REMARK != "" else ""}{REMARK}
```

ENV is shown above with `m` / `v` as shorthand. The full text, written out, is in the scratchpad `blocks88d.txt`, and
the test spells it out with its own helpers (`BLOCKS`, compared with `toEqual`). Its only non-ASCII characters are
± (U+00B1) and ° (U+00B0), built with `String.fromCharCode`.

## 12. The test (phase88dExtensometerTexts.test.ts) and what it produced

Failing first: before the fixture existed, `npx.cmd vitest run src/services/__tests__/phase88dExtensometerTexts.test.ts`
gave `Error: Cannot find module './fixtures/extensometerIso9513CertificateTemplate' … :44:1`, 1 failed suite, no tests.
After the fixture: **21 / 21 passed** on the first run.

Harness: the 88C input builder (spec §6, 8 rows 50…700 mm, LD 0.001 → r 1 µm, GL = CAL-DMN-001) and the 67F
`textsOf`. Every text is compared with `toEqual` on the whole object, and every block must have `unresolved: []`.
Texts come from `environmentToEnvMap` → `evaluateMockup`, the same path the Test Data "Show certificate text" button
uses (`TestDataRecordPreview.tsx:464-492`).

- **a.** Range 1 only, rounds 1–6 = 21.7, 22.4, 22.0, 22.3, 22.4, 22.1, CALF '1', REMARK '':
  `Range 1: Increasing` · `Fixed (Le = 25 mm)` · `Range 1: Temperature 22.2 ± 0.5 °C` ·
  `Range 1 (Increasing, 50 to 700 mm): meets class 1 of ISO 9513:2012` · `As-found; Normal` · ``.
  A second test asserts that the JS mean is below 22.15, which is why `ROUND(…, 9)` is there.
- **b.** R1, R2, R3 ticked, R2DEC ticked, rounds 1–18 (Range 2 = 25.0, 25.1, 25.1, 25.2, 25.2, 25.6; Range 3 = 20.0 ×5,
  20.6):
  - Range 1 = exactly case a.
  - Range 2 (rows NOM 10 and 40, bias 1.5 % every run; the calculator gives CLS '2'): `Range 2: Decreasing` ·
    `Fixed (Le = 25 mm)` · `Range 2: Temperature 25.2 ± 0.4 °C` ·
    `Range 2 (Decreasing, 10 to 40 mm): meets class 2 of ISO 9513:2012` · `As-found; Normal` · ``.
  - Range 3 (spec rows 100, 200, 300; its own Le used 50 with set 1 = 50, readings 50.01 ×3; CLS '0.2'):
    `Range 3: Increasing` · `Fixed (Le = 50 mm)` · `Range 3: Temperature 20.1 ± 0.5 °C` ·
    `Range 3 (Increasing, 100 to 300 mm): meets class 0.2 of ISO 9513:2012` · `As-found; Normal` · ``.
  - So each range reads its own temperatures, direction, Le and class.
- **c.** Every top-level key except reportBlocks `toEqual`s the base. `sections`, `summaryFields` and
  `directionInputTable` are the same objects (`toBe`), and `hideDirectionUucBoxes` is true. With case a's inputs, the
  real calculator (`recalculateRecord`) gives no error, and every cell of the 8 rows, every summary field and every
  warning `toEqual`s the base's. `evaluateMockup` rows and summary are equal too. `vi.resetModules` plus a
  `structuredClone` of the base taken before the new module loads show the base is not mutated and has no reportBlocks.
- **d.** Variations (whole object = case a plus the change shown):
  - GLVAR → GLT `Variable (Le = 25 mm)`.
  - SPEC (Le inputs 0, ruling P1) → GLT `Specimen-defined`, and CLS
    `Range 1 (Increasing, 50 to 700 mm): meets class 0.2 of ISO 9513:2012`, because a specimen-defined range has no
    gauge-length class (88C test e(i)).
  - SPEC + GLVAR → `Specimen-defined`.
  - ASLEFT → COND `As-left; Normal`.
  - CALF '' → case a unchanged.
  - REMARK → `Remark: Machine was serviced before calibration.`
  - 88C test f's row `synthetic(10.25)` (NOM 10) added → calculator CLS 'Out of class', and CLS
    `Range 1 (Increasing, 10 to 700 mm): does not meet any class of ISO 9513:2012`.
- **e.** `verifyTemplate` = `[]`. The 6 blocks are in order and exactly `BLOCKS`. `buildTemplateDocument` keeps the
  name, 73 columns, 18 rounds (18 settings), GL, 14 direction inputs, the 6 number inputs LMAX…AI, the 6 blocks, and
  draft status.
- **f.** Labels are ASCII. Texts are ASCII except ± ° in ENV. No line break, and no `RSTD_`, `DIR_UNIT` or `REC_CALF`.
- Last: `EXTENSOMETER_TEMPLATE` equals its copy taken at load.

## 13. Final checks

| Run | Result |
|---|---|
| `npx.cmd vitest run --reporter=dot` (whole suite) | **332 files / 6058 tests passed**, exit 0 (baseline 331 / 6037 → +1 file, +21 tests). Full output: scratchpad `after_suite.txt` (5469 lines). The `Could not load the pop-up list … getDocs` lines are stderr from passing tests, not failures. |
| `npx tsc --noEmit` | **exit 0**, no output |
| scratch tsc | **exit 0**, no output. Scratchpad `tsconfig.phase88d.json` (outside the repo) extends the project tsconfig, with `include` and `exclude` empty and `files` = the new fixture, the new test and `src/types/linebreak.d.ts`. `--listFilesOnly` shows the two new files, `extensometerIso9513Template.ts` and `scripts/importRecorderTemplate.ts` checked. |
| `npm run build` | **not run**: not required, as these are only new test files that nothing in the app imports. |

No existing test or source file was changed.

## 14. ขั้นตอนสำหรับเจ้าของ (Task 4)

คำสั่งนำเข้าจะ **เขียนลง Firestore** (คอลเลกชัน `recorderTemplates`) จึงต้องเป็นเจ้าของที่รันเอง Claude ไม่ได้รันการนำเข้า.
**ยังห้าม Publish** เทมเพลต Extensometer เพราะตาราง/รูปแบบตัวเลขและ PDF อยู่ใน 88E / 88F.

**1. ลบฉบับร่างเดิม "Extensometer ISO 9513"**
Settings → Recorder Templates → หาแถว **Extensometer ISO 9513** ที่สถานะเป็น **draft** → กดปุ่ม **Delete** ของแถวนั้น
→ หน้าต่างถามว่า `Delete the draft "Extensometer ISO 9513"? This cannot be undone.` → กด OK
ต้องเห็นข้อความ `"Extensometer ISO 9513" deleted`. ถ้าแถวนั้นไม่ใช่ draft หรือมีบันทึกที่ใช้เทมเพลตนี้แล้ว ให้หยุดและแจ้ง planner.
(ต้องลบก่อน เพราะสคริปต์นำเข้าจะหยุดถ้ามีเทมเพลตชื่อเดียวกันอยู่แล้ว)

**2. นำเข้าเทมเพลตใหม่**
เปิด PowerShell ที่โฟลเดอร์ `C:\Users\seela\Desktop\LIMS-New` แล้วพิมพ์ทีละบรรทัด. ตั้งคีย์ service account ด้วยบรรทัดเดียวกับ
88C / 88C2 (ถ้าชื่อไฟล์ต่างไป ให้แก้เป็นชื่อจริง):
```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\seela\keys\scs-lims-service-account.json"
```
รอบแรกเป็นแบบรายงานอย่างเดียว ไม่เขียนอะไร. ให้แทน `your.email@example.com` ด้วยอีเมลที่ใช้เข้า LIMS.
**ไฟล์และชื่อ export เปลี่ยนจาก 88C2**: ไฟล์ `extensometerIso9513CertificateTemplate.ts`, export `EXTENSOMETER_CERT_TEMPLATE`:
```powershell
npm.cmd run import:template -- --file src/services/__tests__/fixtures/extensometerIso9513CertificateTemplate.ts --export EXTENSOMETER_CERT_TEMPLATE --equipment-type "Extensometer" --by your.email@example.com
```
ต้องเห็นตัวเลขเหมือน 88C2 ทุกบรรทัด: Sections 1, Columns 73, Custom functions 6, Summary fields 7,
Rounds 18 (labelled settings: 18), Record inputs 34, Directions 3, Direction inputs 14, และ
`Report only - nothing written. Add --apply to write.` (สคริปต์ไม่ได้พิมพ์จำนวน report block จึงไม่มีบรรทัดเพิ่ม)
ถ้าตรงทุกบรรทัด ให้รันคำสั่งเดิมแต่เติม `--apply` ท้ายบรรทัด:
```powershell
npm.cmd run import:template -- --file src/services/__tests__/fixtures/extensometerIso9513CertificateTemplate.ts --export EXTENSOMETER_CERT_TEMPLATE --equipment-type "Extensometer" --by your.email@example.com --apply
```
ต้องจบด้วยบรรทัด `Written: recorderTemplates/... (draft). Not published.`

**3. ดูประโยคใบรับรองใน Test Data**
Recorder Templates → **Extensometer ISO 9513** (draft) → แท็บ **Test Data** → ติ๊ก **Range 1 calibrated** (อย่าติ๊ก
Range 1 is Decreasing, Variable, Specimen, As-left). กรอกค่าตาม 88C RESULT §8 ขั้น 5: ติ๊กช่องตรวจสภาพ 8 ข้อ;
LD = 0.001 และ LMAX, LMIN, AB, AA, AI = 0; Calibration factor used = 1; Gauge-length instrument = CAL-DMN-001;
Le used 25, r override 0; Set 1: Nominal Le 25, Reading 1–3 = 25.208 / 25.207 / 25.205; Set 2 และ Set 3 ใส่ 0 ทุกช่อง;
อุณหภูมิรอบ 1–6 = 21.7, 22.4, 22.0, 22.3, 22.4, 22.1; แถว 8 แถว 50, 100, 200, 300, 400, 500, 600, 700 ตาม spec §6
(มาตรฐาน CAL-DMN-001). ช่อง Remark ของ Range 1 ปล่อยว่าง.
กดปุ่ม **Show certificate text** → กรอบ **Range 1** ต้องแสดง 6 บรรทัดนี้ (บรรทัด Remark ว่าง) และ **ไม่มีคำว่า [unresolved]**:
- `Range 1: Increasing`
- `Fixed (Le = 25 mm)`
- `Range 1: Temperature 22.2 ± 0.5 °C`
- `Range 1 (Increasing, 50 to 700 mm): meets class 1 of ISO 9513:2012`
- `As-found; Normal`  (ไม่มีค่า calibration factor ตามที่เลือก option A)
หน้านี้แสดงอย่างเดียว ไม่บันทึกอะไร. ถ้าข้อไหนไม่ตรง ให้ถ่ายภาพหน้าจอแล้วนำไปให้ planner ดู.

## 15. git status before / after

Before: 180 lines (scratchpad `status_before.txt`, explained in §1). After: 183 lines. `Compare-Object` before/after
shows only these added lines:

```
?? docs/PHASE_88D_RESULT.md                                                    this RESULT
?? src/services/__tests__/fixtures/extensometerIso9513CertificateTemplate.ts  the new fixture (Task 2)
?? src/services/__tests__/phase88dExtensometerTexts.test.ts                   the new test (Task 3)
```

No line was removed or changed. Scratch files (probe and print scripts, tsconfig, outputs, status lists) are only in
the session scratchpad, outside the repo.
