# Phase 88C — Extensometer (ISO 9513) recorder template — RESULT

Built 2026-11-29. No app code changed. New: `src/services/__tests__/fixtures/extensometerIso9513Template.ts`,
`src/services/__tests__/phase88cExtensometerTemplate.test.ts`, this file, one row in `docs/PHASE_88B_STATUS.md`.
Nothing committed, nothing imported, Firestore not touched.

## 0. Read first — three findings, by the letter STOP-class, NOT worked around in any formula

No formula, engine, script or existing file was changed for any of them. Only the test's comparison for these
three items differs from the prompt's wording. Each is explained in a test comment. The planner rules.

| # | Prompt / spec said | Found (verified twice: the app, and an independent Python recompute in plain floats) | What the test checks |
|---|---|---|---|
| F1 | Task 3 b: "TRUNC(NU) equals the spec's ν_eff" | §6's ν_eff column is the truncation on 7 rows (50 mm 4216.529 → 4216; 300 mm 6417.729 → 6417) but **rounded at 400 mm**: ν_eff = 8740.99787, printed 8741, truncated 8740. A half-unit check fails the other way (50 mm, 300 mm). k is unchanged at its printed digits (2.000289). | TRUNC(NU) = spec on 7 rows and **8740** at 400 mm; \|NU − spec\| < 1 on every row. |
| F2 | Task 3 b common "UL 0.0075977" (spec §6 u_L) | The spec's figure is RSS of the ROUNDED components 0.006744 / 0.003499 (= 0.00759767). RSS of the unrounded u_GL,cal 0.00674425 and u_GL,rep 0.00349875 is **0.00759777 → 0.0075978** at 7 dp (spec §3: "no intermediate rounding"). App value 0.0075977690675608864, off the spec's figure by 6.9e-8 (half unit 5e-8). Nothing in the app is wrong, and no correct template formula reaches 0.0075977. Every row's u_q, U and printed U still match §6. | UL to '0.0075978', \|UL − 0.0075977\| ≤ 1e-7, and UL = RSS(UGLC, UGLR) exactly. |
| F3 | Task 3 c (i): LD 0.005 + RU 1 "give the base values (toEqual on every row)" | Impossible by design: with last digit 0.005 mm the record-head resolution column RREC is 5 µm (base: 1 µm). Only R (the override, 1 µm) and everything after it equal the base. | RREC = 5 on every row; every OTHER cell toEqual base; summary toEqual base. Route (ii) analog is full toEqual (RREC = 0.1 / 1 × 10 = 1 exactly). |

The other STOP conditions did **not** occur. `verifyTemplate` gives `[]`. Every name resolves in a row formula:
`DIR_IN_*`, `REC_<number>`, `RSTD_GL_K1/K2`, `STD_K5..K7`, `DIR_IS_*` and `ENV_TEMP_R13..R18`. **The 200 mm row prints
U 0.078**: U = 0.0770041 %, k = 2.000220. `buildTemplateDocument` keeps `directionInputs` (14) and the 6 number inputs.

## 1. Pre-work

```
git branch            → * feature/trace-ui   (also: claude/phase-75-email-code-login-5aad3b, feature/analysis-module,
                         feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master,
                         recovery-before-20251128-113145, recovery/20251128-115142)
git rev-parse --short HEAD → f78d7d6
git worktree list     → C:/Users/seela/Desktop/LIMS-New                                                     f78d7d6 [feature/trace-ui]
                         C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]
git status --short > $env:TEMP\p88c_status_before.txt → 159 lines
```
node processes (full command lines):
- 10296 `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`
- 35392 `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"`, the dev server, from
  `C:\Users\seela\Desktop\LIMS-New`
- 26676, 31072, 33980, 24288, 1600: `npx-cli.js -y @modelcontextprotocol/server-pdf --stdio`; 15292, 31060, 36508, 15336:
  `C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\...\server-pdf\dist\index.js --stdio`
  (the PDF viewer tool, not the project).

Nothing runs from `LIMS-New-Backup` (it exists, nested inside the project; no command line names it). HEAD = f78d7d6
as expected. 159 = 88B's final 158 + this prompt file (`?? docs/PHASE_88C_PROMPT_EXTENSOMETER_TEMPLATE.md`), which
was untracked before this session began.

**Baseline:** HEAD = f78d7d6 and the list of files changed since `docs/completed/PHASE_88B_RESULT.md` (LastWriteTime
2026-11-29 20:48:44) is empty (`count=0`). So the suite was not run first. The baseline is 88B's final 326 files /
5942 tests, 0 failed, tsc 0.

## 2. Task 1 — failing first

The test file was written first. Run alone (`npx vitest run src/services/__tests__/phase88cExtensometerTemplate.test.ts`):
```
FAIL src/services/__tests__/phase88cExtensometerTemplate.test.ts
Error: Cannot find module './fixtures/extensometerIso9513Template' imported from '.../phase88cExtensometerTemplate.test.ts'
Test Files  1 failed (1)   Tests  no tests
```
After the fixture: first run 29 passed / 2 failed (F1 at 400 mm, F2 on every row). After the comparison change of §0:
**31 / 31 passed**.

## 3. The template as written

Top level as Task 2: id `extensometer-iso-9513`, name `Extensometer ISO 9513`, equipmentTypeId '', roundCount 18,
defaultRowCount 10, allowRowAdd true, recordNumberFormat as Speed with parts ['EXT'], one section M 'Measurement',
standardCategories ['DMN'], recordStandards `[{ id: 'GL', label: 'Gauge-length instrument', categories: ['DMN'] }]`,
status draft, version 0, dates 2026-11-29, createdBy/updatedBy `phase88c`, no reportBlocks. Exports:
`EXTENSOMETER_TEMPLATE` and its parts `EXTENSOMETER_RECORD_INPUTS`, `EXTENSOMETER_DIRECTIONS`,
`EXTENSOMETER_DIRECTION_INPUTS`, `EXTENSOMETER_ENVIRONMENT_ROUNDS`, `EXTENSOMETER_RECORD_STANDARDS`,
`EXTENSOMETER_CUSTOM_FUNCTIONS`, `EXTENSOMETER_COLUMNS`, `EXTENSOMETER_SUMMARY_FIELDS`. Every non-ASCII character in a
value (Thai, µ, U+2013) is built with `chars(...)` / `String.fromCharCode`. A line check shows non-ASCII only in
comments.

### Record inputs (34, in this order)
| ids | type | labels |
|---|---|---|
| INS1–INS8 | checkbox, mustBeTicked | below (decoded) |
| R1, R2, R3 | checkbox | 'Range n calibrated' |
| R1DEC, R2DEC, R3DEC | checkbox | 'Range n is Decreasing (unticked = Increasing)' |
| NC, GLVAR, SPEC, INDIR, ANALOG, ASLEFT | checkbox | as Task 2 |
| LMAX, LMIN, LD, AB, AA, AI | **number** | as Task 2 (AI: 'Analog: scale interval i (µm/div; 0 if digital)') |
| CALF, FOV, WD, CAM, MARK, FOVLIM, USET, NOTE | text | as Task 2 (* = non-contact only) |

The 8 inspection labels, decoded from the fixture. A script compared each one with the prompt's line: **all 8
identical**. INS6 has U+2013 twice in each half.
1. Moving parts (arms / slides) move smoothly over the full range, no sticking / ชิ้นส่วนเคลื่อนที่ (แขน/สไลด์) เคลื่อนที่ราบรื่นตลอดช่วง ไม่ติดขัด
2. (Contact type) Knife edges / pins not worn, chipped or bent (tick if N/A) / (ชนิดสัมผัส) คมมีด/หมุดไม่สึก ไม่บิ่น ไม่งอ (ติ๊กหากไม่เกี่ยวข้อง)
3. Gauge-length pins / setting jig tight, no free play, no abnormal wear / หมุดหรือจิ๊กตั้งระยะเกจแน่น ไม่หลวมคลอน ไม่สึกผิดปกติ
4. Cables, connectors and insulation undamaged, no corrosion / สายสัญญาณ ขั้วต่อ และฉนวนไม่ชำรุด ไม่มีสนิม
5. (Non-contact type) Lens / mirror / window clean (tick if N/A) / (ชนิดไม่สัมผัส) เลนส์ กระจก และหน้าต่างสะอาด (ติ๊กหากไม่เกี่ยวข้อง)
6. Warm-up done per manufacturer (default 15–30 min contact, 30–60 min optical); display stable, no drift or jumps / อุ่นเครื่องตามผู้ผลิต (ปกติ 15–30 นาที ชนิดสัมผัส, 30–60 นาที ชนิดออปติคัล) ค่าแสดงผลนิ่ง ไม่ดริฟต์/กระโดด
7. Exchangeable parts (blades, extension arms, lens sets) complete per register / ชิ้นส่วนเปลี่ยนได้ (ใบมีด แขนต่อ ชุดเลนส์) ครบตามทะเบียน
8. Body and exchangeable parts labelled with ID / serial / ตัวเครื่องและชิ้นส่วนเปลี่ยนได้มีป้ายระบุ ID / หมายเลขเครื่อง

UTF-16 lengths of the Thai halves: 66, 66, 53, 43, 67, 106, 56, 61 (checked in test a).

### Directions and direction inputs
Directions: `R1 'Range 1' enabledBy R1`, `R2 'Range 2' enabledBy R2`, `R3 'Range 3' enabledBy R3`.
Direction inputs (14): LEU 'Le used (mm)'; RU 'r override (µm, 0 = use the record-head r)'; for m = 1, 2, 3:
LE<m> 'Gauge-length set m: nominal Le (mm, 0 = not used)', G<m>A / G<m>B / G<m>C 'Gauge-length set m: reading
1 / 2 / 3 (mm)'.

### Environment rounds (18)
Round 1–6 requiredWhen ['R1'], 7–12 ['R2'], 13–18 ['R3']. Labels: 'Range n Run 1 start', 'Range n Run 1 end',
'Range n Run 2 start', 'Range n Run 2 end', 'Range n Run 3 start', 'Range n Run 3 end'. **No round asks for
humidity**: `EnvironmentRoundSetting` is `{ label?, requiredWhen? }` only (temperature only since 49E), so nothing
was forced.

### Custom functions (6)
`clsq(q, qb)`, `clsr(a, r)`, `clsa(e, b)`, `clsle(q)`, `clsname(c)`: the expressions are exactly Task 2's.
`up2(x)` is copied verbatim from the Speed fixture with its comment.

### Section M (8 typed + 65 formula = 73)
Typed: NOM number · STD standard · LI1 · LT1 · LI2 · LT2 · LI3 · LT3 (number). Formula columns in this order, each
expression exactly as Task 2:
Q1 Q2 Q3 · QB1 QB2 QB3 · QAVG · DQ · QBP · LIAVG · X · RREC · R · ARES · USTD · BSTD · EB · CB1 CB2 CB3 · CR · CA ·
CP · CPT · CAT · GM1 GM2 GM3 · QL1 QL2 QL3 · CG1 CG2 CG3 · CG · LEM · LES · UGLC · UGLR · UL · T1–T6 · TAVG · TMAX ·
TMIN · TW · UB · UCAL · UA · UBS · UD · URS · USTDC · UR · UAL · UQ · NU · K · UP · UUM · REPU. No numberFormat.

**`<ERR>` chosen: `1 / 0`.** LEM is
`0 if REC_SPEC == 1 else (M_GM1 if DIR_IN_LEU == DIR_IN_LE1 and DIR_IN_LE1 > 0 else (M_GM2 if … else (M_GM3 if … else 1 / 0)))`.
LES has the same shape with `STDEV(DIR_IN_GmA, DIR_IN_GmB, DIR_IN_GmC)`. The validator accepts it. When no set
matches, the evaluator gives `{ kind: 'invalid-computation', message: 'Division by zero.' }` (`evaluator.ts:648`;
test e ii). Commit refuses it: in the per-direction commit loop, `calibrationRecordService.ts:565-566` adds
`<Range n>: Row r, M_LEM: Division by zero.` for **every** cell with an error, whatever its kind. UGLC, UGLR, UL,
UQ, NU, K, UP, UUM and REPU become errors after it (test e ii checks REPU).

Deviations from Task 2:
- The prompt gives TMAX / TMIN no labels. I used 'Highest temperature (deg C)' and 'Lowest temperature (deg C)'.
- The order of GMm / QLm / CGm is read as GM1 GM2 GM3, then QL1–3, then CG1–3, the same as Qn then QBn. The prompt's
  "(m = 1, 2, 3)" could also mean GM1 QL1 CG1 GM2 …. The planner should confirm.

### Summary fields (per range, 7)
| id | label | type | expression | warning |
|---|---|---|---|---|
| CLSN | Range class (code) | number | `MAX(col_max(M_CP), col_max(M_CG))` | — |
| CLS | Range class | text | `clsname(SUMMARY_CLSN)` | — |
| W5 | Fewer than 5 points | number | `1 if col_count(M_NOM) < 5 else 0` | fewer than 5 points in this range |
| W20 | More than 20 points | number | `1 if col_count(M_NOM) > 20 else 0` | more than 20 points in this range |
| WGAP | Point spacing | number | `0 if col_count(M_NOM) < 2 else (1 if col_maxgap(M_NOM) > (col_max(M_NOM) - col_min(M_NOM)) / 3 else 0)` | a gap between neighbouring points is more than 1/3 of the range width |
| W10 | Range ratio | number | `0 if col_min(M_NOM) <= 0 else (1 if col_max(M_NOM) / col_min(M_NOM) > 10 else 0)` | largest / smallest nominal is more than 10: split this range (ISO 9513 8.3.3) |
| WT | Temperature | number | `col_max(M_TW)` | temperature outside 18-28 deg C, or max - min more than 2 deg C |

The engine accepted every spelling.

## 4. Spec §6 rows — app vs spec (Range 1, CAL-DMN-001 per row and as GL instrument, r = 1 µm)

App values come from `recalculateRecord` (a scratch tsx script outside the repo, the same inputs as the test). Spec
values are in brackets where they differ in print. Q1–3, QAVG, UB, UCAL, USTDC, UQ and K are shown to 6 dp, UP to 7 dp.

| Nom | Q1 | Q2 | Q3 | QAVG | UB | UCAL | USTDC | UQ | NU (spec) | K | UP | REPU | Point / App. class | QBP µm |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 50  | 0.059433 | 0.042022 | 0.044024 | 0.048493 | 0.005500 | 0.036017 | 0.036498 | 0.038712 | 4216.529 (4216) | 2.000596 | 0.0774464 | 0.078 | 0.2 / 0.2 | 29.70 |
| 100 | 0.106004 | 0.093093 | 0.093089 | 0.097395 | 0.004304 | 0.036000 | 0.036482 | 0.038541 | 8950.046 (8950) | 2.000282 | 0.0770930 | 0.078 | 0.2 / 0.2 | 105.90 |
| 200 | 0.051444 | 0.038519 | 0.041519 | 0.043827 | 0.003906 | 0.036000 | 0.036482 | 0.038498 | 11483.367 (11483) | 2.000220 | 0.0770041 | 0.078 | 0.2 / 0.2 | 102.84 |
| 300 | 0.060031 | 0.043356 | 0.050693 | 0.051360 | 0.004825 | 0.036000 | 0.036482 | 0.038602 | 6417.729 (6417) | 2.000392 | 0.0772187 | 0.078 | 0.2 / 0.2 | 180.00 |
| 400 | 0.066704 | 0.052026 | 0.056530 | 0.058420 | 0.004341 | 0.036000 | 0.036482 | 0.038544 | **8740.998 (8741, F1)** | 2.000289 | 0.0770995 | 0.078 | 0.2 / 0.2 | 266.68 |
| 500 | 0.040493 | 0.026210 | 0.028411 | 0.031705 | 0.004440 | 0.036000 | 0.036482 | 0.038555 | 8209.073 (8209) | 2.000307 | 0.0771226 | 0.078 | 0.2 / 0.2 | 202.38 |
| 600 | 0.036016 | 0.026344 | 0.024676 | 0.029012 | 0.003535 | 0.036000 | 0.036482 | 0.038462 | 14304.440 (14304) | 2.000177 | 0.0769302 | 0.077 | 0.2 / 0.2 | 216.00 |
| 700 | 0.040529 | 0.034157 | 0.031727 | 0.035471 | 0.002625 | 0.036000 | 0.036482 | 0.038389 | 22014.188 (22014) | 2.000116 | 0.0767819 | 0.077 | 0.2 / 0.2 | 283.58 |

Every value is within half a unit of §6's last printed digit. NU is the exception, see F1. Printed U and the classes
are exact. QBP equals the planner's values to 2 dp. Common values on every row: UA 0.0012615103, UBS 0.0057735027,
UAL 0.0088404504, UGLC 0.0067442476, UGLR 0.0034987455, **UL 0.0075977691 (F2)**, QL1 0.826667 %, CG 3, R 1, LEM
25.206667, LES 0.0015275, TAVG 22.15. Summary: CLSN 3, CLS '1', W5 0, W20 0, WGAP 0, W10 1, WT 0. Only the W10
warning shows: "largest / smallest nominal is more than 10: split this range (ISO 9513 8.3.3)".

Test cases a–i all pass:
- a: shape as §3.
- b: above.
- c: the two resolution routes (F3 for i).
- d: Range 2 only (rounds 7–12, R2DEC) and Range 3 only (rounds 13–18, R3DEC): rows and summary toEqual Range 1.
- e i: specimen-defined → UGLC, UGLR, UL, CG 0, CLS '0.2', no errors.
- e ii: LEU 30 → LEM is invalid-computation 'Division by zero.' on every row.
- e iii: set 2 → QL2 1.568627, CG2 4, CLS '2'.
- e iv: caliper → UGLC 0.012497.
- f: li 10.03 → CB1 2, CA 3, CP 3, '1' / '1'; li 10.25 → 'Out of class'.
- g: rows 50, 100, 700 → W5 1, WGAP 1, W10 1. 17.9 °C → WT 1. 21.0 / 23.5 → WT 1.
- h: buildTemplateDocument keeps the name, 73 columns, 18 rounds, GL, 14 direction inputs and the 6 number inputs.
- i: 50 and 700 mm only → REPU 0.078 / 0.077, CPT '0.2', CLSN 3, CLS '1', W5 / WGAP / W10 = 1, no other warning.

## 5. UUC resolution on the record page (look only)

Yes. Every direction (range) panel shows a free "Resolution" box and a "Unit" box: `DirectionPanel.tsx:343-372`,
blank = the Job item's value, placeholder "Job: …". This template never reads `UUC_RES` or `UUC_TO_N`. Commit only
copies and freezes the value (`calibrationRecordService.ts:282, 303, 346-347, 587`). I found no commit issue that
asks for it (grep of `uucResolution` in that file), so it is shown but has no effect. It could confuse a technician:
the template's resolution is LMAX / LMIN / LD / AB / AA / AI and the range's r override. Not changed (out of scope).

## 6. Final checks

- `npx vitest run --reporter=dot`: **Test Files 327 passed (327), Tests 5973 passed (5973)**, 0 failed
  (5942 + 31 new).
- `npx tsc --noEmit`: exit 0. It does not cover the two new files: the project tsconfig excludes `__tests__`.
- Scratch tsc:
  `C:/Users/seela/AppData/Local/Temp/claude/d957671e014b068b/31748932-22ae-4153-93ab-463e6ba7d5a9/scratchpad/tsconfig.phase88c.json`
  is outside the repo. It extends the project tsconfig and lists `"files"`: the fixture, the test and
  `src/types/linebreak.d.ts`, with `"include": []` and `"exclude": []`. Result: **exit 0**. `--listFilesOnly` shows
  the fixture, the test and `scripts/importRecorderTemplate.ts` were checked.
- `npm run build`: not run. Only a new test and a new fixture were added, and nothing in the app imports either.

## 7. git status — before 159 lines, after the code 161, after this RESULT 162

`Compare-Object` of the saved before list (`$env:TEMP\p88c_status_before.txt`) with the after list, taken after the
code and before this file:
```
?? src/services/__tests__/fixtures/extensometerIso9513Template.ts   =>   (the fixture)
?? src/services/__tests__/phase88cExtensometerTemplate.test.ts      =>   (the test)
```
No line was removed or changed. This RESULT adds `?? docs/PHASE_88C_RESULT.md` (→ 162). `docs/PHASE_88B_STATUS.md`
was already `??` (untracked), so its new row adds no line. The prompt file was already counted in the 159.
Scratch files (scripts, tsconfig, labels dump) are in the session scratchpad, outside the repo.

Docs root (`docs/`, files only, nothing moved): `.gitkeep`, `EXTENSOMETER_ISO9513_SPEC.md`, `FORMULA_REFERENCE.md`,
`PHASE_84_STATUS.md`, `PHASE_87A_STATUS.md`, `PHASE_88B_STATUS.md`, `PHASE_88C_PROMPT_EXTENSOMETER_TEMPLATE.md`,
`V4_REPORT_DRAFT_FORCE_REV3.html`, and now `PHASE_88C_RESULT.md`.

## 8. ขั้นตอนสำหรับเจ้าของ (Task 4) — ห้ามทำอะไรกับ Firestore นอกจากที่เขียนไว้ และยังไม่ต้อง Publish

**1. สร้างชนิดเครื่องมือ (Equipment Type)**
Settings → Equipment Types: ดูก่อนว่ายังไม่มีชนิดใดใช้ prefix **EXT**. ถ้ามีแล้ว ให้หยุดและแจ้ง planner.
ถ้ายังไม่มี ให้สร้างชนิดใหม่ชื่อ **Extensometer** (สะกดตรงตัว ตัว E ใหญ่) prefix **EXT**
แล้วตั้งเลขรันให้ใบรับรองใบถัดไปเป็น **SCS-EXT-26002** (X20).

**2. ลงทะเบียนเวอร์เนียร์ (caliper)**
Equipment Control → หมวด **DMN**: เพิ่ม Mitutoyo CD-12"ASX ใบรับรอง ML26-4021 ใส่ Capacity ตามใบรับรอง
และค่าคงที่ **K1 = 0.0063** และ **K2 = 0** (X17). **ไม่ต้อง**ตั้งเป็น reference standard และไม่ต้องใส่สมการ.

**3. เพิ่ม K5–K7 ให้ CAL-DMN-001 และ CAL-DMN-002**
ดูก่อนว่าแต่ละตัวมีค่าคงที่ K1–K4 พอดี. ถ้าตัวใดมี K5 อยู่แล้ว ให้หยุดและแจ้ง planner. ถ้ายังไม่มี ให้เพิ่มดังนี้
(K5 = α, K6 = T_std, K7 = res_std; spec §2, X19):
- CAL-DMN-001: K5 = 0.0023, K6 = 21.2, K7 = 0.01
- CAL-DMN-002: K5 = 0.00001, K6 = 20.7, K7 = 0.01

**4. นำเข้าเทมเพลตเป็นฉบับร่าง (draft)**
พิมพ์ทีละบรรทัดใน PowerShell ที่โฟลเดอร์ `C:\Users\seela\Desktop\LIMS-New`.
แฟล็กคัดมาจาก `scripts/importRecorderTemplate.ts` (usage :24-28, `USAGE` :75): `--file`, `--export`,
`--equipment-type`, `--by` และ `--apply` (ถ้าไม่ใส่ `--apply` สคริปต์จะไม่เขียนอะไร). ต้องพิมพ์ `npm.cmd` ไม่ใช่ `npm`.

ตั้งคีย์ service account โดยใช้บรรทัดเดียวกับที่ใช้ตอน 67E. ผมไม่ได้ตรวจว่าไฟล์นี้ยังอยู่ ถ้าชื่อไฟล์ต่างไป ให้แก้เป็นชื่อจริง:
```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\seela\keys\scs-lims-service-account.json"
```
รอบแรกเป็นแบบรายงานอย่างเดียว ไม่เขียนอะไร. ให้แทน `your.email@example.com` ด้วยอีเมลที่ใช้เข้า LIMS:
```powershell
npm.cmd run import:template -- --file src/services/__tests__/fixtures/extensometerIso9513Template.ts --export EXTENSOMETER_TEMPLATE --equipment-type "Extensometer" --by your.email@example.com
```
ควรเห็นบรรทัดเหล่านี้ (id และ uid จะเป็นของจริง):
```
Template:          Extensometer ISO 9513
Equipment type:    Extensometer (id ...)
createdBy:         ... (your.email@example.com)
Status / version:  draft / 0
Sections:          1
Columns:           73
Custom functions:  6
Summary fields:    7
Rounds:            18 (labelled settings: 18)
Record inputs:     34
Directions:        3
Direction inputs:  14
Report only - nothing written. Add --apply to write.
```
ถ้าตัวเลขตรงทุกบรรทัด ให้รันคำสั่งเดิมแต่เติม `--apply`:
```powershell
npm.cmd run import:template -- --file src/services/__tests__/fixtures/extensometerIso9513Template.ts --export EXTENSOMETER_TEMPLATE --equipment-type "Extensometer" --by your.email@example.com --apply
```
ต้องจบด้วยบรรทัด `Written: recorderTemplates/... (draft). Not published.`
ถ้ามีเทมเพลตชื่อเดียวกันอยู่แล้ว (รวมฉบับที่ archive แล้ว) สคริปต์จะหยุดและไม่เขียนทับ.

**5. ทดสอบใน Test Data (ห้าม Publish จนกว่าจะเสร็จ 88D)**
Recorder Templates → "Extensometer ISO 9513" (draft) → Test Data แล้วกรอกดังนี้:
- ติ๊ก Range 1 และติ๊กช่องตรวจสภาพทั้ง 8 ข้อ.
- Last digit (LD) = 0.001. อีก 5 ช่องตัวเลข (LMAX, LMIN, AB, AA, AI) = 0.
- Gauge-length instrument = CAL-DMN-001.
- ช่องของ Range 1: Le used 25, r override 0, set 1: Le 25 และค่าอ่าน 25.208 / 25.207 / 25.205.
  set 2 และ set 3 ใส่ 0 ทุกช่อง.
- อุณหภูมิ 6 ค่า: 21.7, 22.4, 22.0, 22.3, 22.4, 22.1.
- แถว 50 และ 700 ของ §6 โดยทุกแถวใช้มาตรฐาน CAL-DMN-001:
  - 50: 50.002 / 49.9723, 49.995 / 49.974, 49.995 / 49.973
  - 700: 699.973 / 699.68942, 699.944 / 699.705, 699.952 / 699.73

ต้องเห็นผลดังนี้:
- Reported U = **0.078** (แถว 50) และ **0.077** (แถว 700)
- Point class **0.2** ทั้งสองแถว
- Range class **1**
- คำเตือนสีเหลือง 3 ข้อ: fewer than 5 points; a gap between neighbouring points is more than 1/3 of the range width;
  largest / smallest nominal is more than 10: split this range (ISO 9513 8.3.3)

## 9. What in the prompt proved wrong (or unclear)

1. **F1**: "TRUNC(NU) equals the spec's ν_eff" is false at 400 mm. The spec prints that row rounded (8741). The
   truncation is 8740.
2. **F2**: the "common" u_L 0.0075977 (spec §6) comes from rounded components. The unrounded value is 0.0075978 at
   7 dp. By the letter of the STOP list, "a §6 value that cannot be reached without changing app code". In fact no
   correct formula reaches it, and the cause is the spec's rounding, not the app.
3. **F3**: Task 3 c (i) "toEqual on every row" cannot hold. RREC is 5 µm with last digit 0.005 mm, by design.
4. Context said `DIR_IS_<directionId>` was unverified. It is confirmed: `recordEnvironment.ts:191` gives
   `DIR_IS_<id>` = 1 for the direction being evaluated, 0 for the others.
5. Task 2 gives no labels for TMAX / TMIN, and the order of GMm / QLm / CGm is open to two readings (§3).
6. Not wrong, for the record: `STANDARD_CONSTANT_PATTERN` is at `referenceStandardVariables.ts:102` as stated.
   `tinv` truncates ν itself (`studentT.ts:117`). The 200 mm row prints 0.078 (k = 2.000220).
