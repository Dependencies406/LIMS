# Phase 67E — Result: Crosshead Speed (ASTM E2658) recorder template, proven against spec §8

Session 2026-10-31, Claude Opus 5.5. No app code changed. Files added: the fixture, the golden test, this RESULT,
and one row in `docs/PHASE_67C_STATUS.md`. Nothing was committed and nothing touched Firestore.

## 0. Pre-work (CLAUDE.md RULE 3/4/8)

| Check | Result |
|---|---|
| `git branch` | `* feature/trace-ui` (others: feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git worktree list` | ONE worktree: `C:/Users/seela/Desktop/LIMS-New  b0a48b8 [feature/trace-ui]` |
| `git status` | 126 lines before this phase (the earlier phases' uncommitted work, left alone) |
| node processes | 12832 `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` (dev server, under `npm run dev` 1456 `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`); 23816 / 6692 / 2368 are the PDF-viewer MCP server (`@modelcontextprotocol/server-pdf`, under `C:\Users\seela\AppData\Local\npm-cache\_npx\…`) |

The dev server runs from `C:\Users\seela\Desktop\LIMS-New`. **Nothing runs from `LIMS-New-Backup`** (that folder
exists inside the project; no process command line names it).

## 1. Test counts and tsc

| Run | Before | After |
|---|---|---|
| `npx.cmd vitest run --testTimeout=30000` | **260 files / 4639 tests passed** | run 1: 261 files / 4664 tests, **1 failed** (unnamed, see below); run 2: **261 files / 4664 tests passed** (+1 file, +25 tests) |
| `npx.cmd tsc --noEmit` | — (run once, after) | **exit 0** |
| Scratch-tsconfig type check of the two new files | — | **exit 0** |
| The new test alone | fails: module not found (§2) | **25 / 25 passed** |

Every full run exited 1 with the known worker RPC timeout (`Error: [vitest-worker]: Timeout calling "onTaskUpdate"`;
baseline 1 error, after-run 1 two errors, after-run 2 one error). That timeout is not a failing test.

**Flaky test: after-run 1 had one failing test, and I cannot name it.** That run's output was piped through
`Select-Object -Last 20`, so only the totals survived (`Test Files 1 failed | 260 passed (261)`,
`Tests 1 failed | 4663 passed (4664)`, `Errors 2 errors`). Nothing changed between runs. After-run 2, with the
full output kept (`scratchpad/suite2.txt`), passed 261 / 4664 with no failure. The new test passed alone (25 / 25)
and in run 2. Its 25 tests do not touch Firestore, timers or the DOM, so it is unlikely to be the flaky one, but
that is not proven. Known flaky tests from earlier phases: phase50g2 (67B) and a 48E flake (50D1A).

`tsc --noEmit` was run once, after the two files were added. The project tsconfig excludes `src/**/__tests__/**`, so the
two new files are not in that run and it says nothing about them; it shows the rest still type-checks.
The scratch tsconfig is
`C:/Users/seela/AppData/Local/Temp/claude/C--Users-seela-Desktop-LIMS-New/935d85d8-f626-435d-82c6-a7d699ef4047/scratchpad/tsconfig.phase67e.json`,
outside the repo, as in 63 / 65A. It extends the project's tsconfig, lists `"files"` (the new fixture, the new test
and `src/types/linebreak.d.ts`) and sets `"include": []` and `"exclude": []`. `--listFilesOnly` shows the new
fixture, the new test and `scripts/importRecorderTemplate.ts` were checked.

## 2. The gate (Task 1) — failing-first run

The test was written first, importing `CROSSHEAD_SPEED_TEMPLATE` from the file that did not yet exist.
`npx.cmd vitest run src/services/__tests__/phase67eCrossheadSpeedTemplate.test.ts --testTimeout=30000`:

```
 FAIL  src/services/__tests__/phase67eCrossheadSpeedTemplate.test.ts [ src/services/__tests__/phase67eCrossheadSpeedTemplate.test.ts ]
Error: Cannot find module './fixtures/crossheadE2658Template' imported from 'C:/Users/seela/Desktop/LIMS-New/src/services/__tests__/phase67eCrossheadSpeedTemplate.test.ts'
 Test Files  1 failed (1)
      Tests  no tests
```

Then the fixture was written. The first run after that passed, 25 / 25. **No STOP condition was hit:**
`verifyTemplate` accepts every column, function and summary field as written (including the literal-only
`CMC` column `0.35`), every §8 value is reached without app code, and `RSTD_SW_K1..K3` resolve in row formulas
(case b gives numbers; case d gives awaiting-input when the stopwatch is not picked).

## 3. The template as written (`src/services/__tests__/fixtures/crossheadE2658Template.ts`)

Top level: id `crosshead-astm-e2658`, name `Crosshead Speed ASTM E2658`, `equipmentTypeId` '', roundCount 12,
defaultRowCount 10, allowRowAdd true, record number parts `['CHS']` (otherwise as Displacement), one section
`M` "Measurement", standardCategories `['DMN']`, recordStandards `[{ id: 'SW', label: 'Stopwatch', categories: ['ELC'] }]`,
status draft, version 0, dates 2026-10-31, createdBy/updatedBy `phase67e`. No reportBlocks, no directionInputs.

Record inputs: INS1–INS6 (all `mustBeTicked`), then ASC, DES. INS1–4 and INS6 are byte-identical to the
Displacement fixture (checked in a scratch script). INS5 = `Legible display, stable zero, responds to the speed setting. / `
plus the Thai decoded from the prompt's 69 hex code units; that decoding equals the Thai text in the prompt's
Context (checked in Python). Directions AS/DS and the 12 environment rounds are identical to Displacement
(JSON-compared). Exports: `CROSSHEAD_SPEED_TEMPLATE` and its parts `CROSSHEAD_SPEED_RECORD_INPUTS`,
`_DIRECTIONS`, `_ENVIRONMENT_ROUNDS`, `_RECORD_STANDARDS`, `_CUSTOM_FUNCTIONS`, `_COLUMNS`, `_SUMMARY_FIELDS`.

### Custom functions (4)

| Name | Params | Expression |
|---|---|---|
| clsspd | e, r | `1 if e <= 0.5 and r <= 0.5 else (2 if e <= 1.0 and r <= 1.0 else (3 if e <= 2.0 and r <= 2.0 else (4 if e <= 5.0 and r <= 5.0 else (5 if e <= 10 and r <= 10 else (6 if e <= 20 and r <= 20 else 99)))))` |
| letter6 | n | `"A" if n == 1 else ("B" if n == 2 else ("C" if n == 3 else ("D" if n == 4 else ("E" if n == 5 else ("F" if n == 6 else "N/A")))))` |
| limspd | c | `0.5 if c == 1 else (1.0 if c == 2 else (2.0 if c == 3 else (5.0 if c == 4 else (10 if c == 5 else 20))))` |
| up2 | x | `-INT(-ROUND(x * 10**(1 - INT(LOG10(ABS(x)))), 9)) / 10**(1 - INT(LOG10(ABS(x))))` (identical to Displacement, with its comment) |

### Section M columns (46: 11 typed, 35 formula; no numberFormat)

| # | id | label | type / expression |
|---|---|---|---|
| 0 | S | Speed setting (mm/min) | number |
| 1 | STD | Standard | standard |
| 2–4 | ST1, EN1, TM1 | Run 1 start position (mm), Run 1 end position (mm), Run 1 time (s) | number |
| 5–7 | ST2, EN2, TM2 | the same for run 2 | number |
| 8–10 | ST3, EN3, TM3 | the same for run 3 | number |
| 11–13 | D1, D2, D3 | Travel run n (mm) | `M_ENn - M_STn` |
| 14–16 | V1, V2, V3 | Actual speed run n (mm/min) | `M_Dn * 60 / M_TMn` |
| 17 | VAVG | Average actual speed (mm/min) | `AVERAGE(M_V1, M_V2, M_V3)` |
| 18–20 | E1P, E2P, E3P | Error run n (%) | `(M_S - M_Vn) / M_Vn * 100` |
| 21 | EMAX | Largest \|error\| (%) | `MAX(ABS(M_E1P), ABS(M_E2P), ABS(M_E3P))` |
| 22 | REP | Repeatability (%) | `MAX(M_E1P, M_E2P, M_E3P) - MIN(M_E1P, M_E2P, M_E3P)` |
| 23 | CLSN | Class (number) | `clsspd(M_EMAX, M_REP)` |
| 24 | CLS | Class | `letter6(M_CLSN)` |
| 25 | DAVG | Average travel (mm) | `AVERAGE(M_D1, M_D2, M_D3)` |
| 26 | TAVG | Average time (s) | `AVERAGE(M_TM1, M_TM2, M_TM3)` |
| 27 | USTD | U standard at travel (mm) | `MAX(STD_K1, STD_K2 / 100 * M_DAVG)` |
| 28 | BSTD | Bias standard at travel (mm) | `MAX(STD_K3, STD_K4 / 100 * M_DAVG)` |
| 29 | USD | u repeatability (%) | `STDEV(M_V1, M_V2, M_V3) / SQRT(3) / M_VAVG * 100` |
| 30 | UCALD | u cal. displacement std (%) | `M_USTD / 2 / M_DAVG * 100` |
| 31 | UDRD | u drift displacement std (%) | `M_USTD / SQRT(3) / M_DAVG * 100` |
| 32 | UBSD | u bias displacement std (%) | `M_BSTD / SQRT(3) / M_DAVG * 100` |
| 33 | UCALT | u cal. stopwatch (%) | `RSTD_SW_K1 / 2` |
| 34 | UDRT | u drift stopwatch (%) | `RSTD_SW_K1 / SQRT(3)` |
| 35 | UBST | u bias stopwatch (%) | `RSTD_SW_K2 / SQRT(3)` |
| 36 | URST | u resolution stopwatch (%) | `SQRT(2) * RSTD_SW_K3 / (2 * SQRT(3)) / M_TAVG * 100` |
| 37 | URSS | u resolution setting (%) | `UUC_RES / (2 * SQRT(3)) / M_S * 100` |
| 38 | UC | u combined (%) | `RSS(M_USD, M_UCALD, M_UDRD, M_UBSD, M_UCALT, M_UDRT, M_UBST, M_URST, M_URSS)` |
| 39 | NU | Effective DoF | `1000000 if M_USD == 0 else MIN(1000000, M_UC**4 / (M_USD**4 / 2))` |
| 40 | K | Coverage factor k | `TINV(0.0455, M_NU)` |
| 41 | UP | U expanded (%) | `M_K * M_UC` |
| 42 | CMC | CMC (%) | `0.35` |
| 43 | REPU | Reported U (%) | `up2(MAX(M_UP, M_CMC))` |
| 44 | UREF | U of the standards (%) | `SQRT((M_USTD / M_DAVG * 100)**2 + RSTD_SW_K1**2)` |
| 45 | T3 | Standards U > ⅓ allowed error | `0 if M_CLSN >= 99 else (1 if M_UREF > limspd(M_CLSN) / 3 else 0)` |

### Summary fields (3)

| id | label | type | expression / warning |
|---|---|---|---|
| CLSN | Direction class (number) | number | `col_max(M_CLSN)` |
| CLS | Direction class | text | `letter6(SUMMARY_CLSN)` |
| T3W | Standards U over ⅓ of the allowed error | number | `0 if SUMMARY_CLSN >= 99 else col_max(M_T3)`; warning `at {POINTS_WHERE(M_S, M_T3)} mm/min the standards' U exceeds 1/3 of the allowed error` |

**Deviations from Task 2: none.** Every id, label, expression and order is as in the prompt; the typed run columns
and the per-run D/V/E columns are generated by small `flatMap` / `perRun` helpers. Case a checks the 46 ids in order.

## 4. Spec §8 rows — app vs spec (Ascending, CAL-DMN-001, CAL-ELC-001, r = 0.01 mm/min)

App values from `recalculateRecord` (scratch script outside the repo, the same inputs as the test), shown to the
spec's printed digits plus one. Every value is within half a unit of the spec's last printed digit (case b);
Class and Printed U are exact.

| S | v_avg app / spec | e1 % | e2 % | e3 % | Rep % | Class | u_c % | ν_eff | k app / spec | U % | Printed U app / spec | U_ref % | T3 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 2.00348 / 2.00348 | −0.0439 / −0.0439 | −0.0637 / −0.0637 | −0.4133 / −0.4133 | 0.3694 / 0.3694 | A / A | 0.29392 / 0.29392 | 71.209 / 71.2 | 2.0358 / 2.04 | 0.5984 / 0.5984 | 0.6 / 0.60 | 0.0425 | 0 |
| 5 | 5.02116 / 5.02116 | −0.4443 / −0.4443 | −0.3510 / −0.3510 | −0.4689 / −0.4689 | 0.1179 / 0.1179 | A / A | 0.36521 / 0.36521 | 21086.729 / 21086.7 | 2.0001 / 2.00 | 0.7305 / 0.7305 | 0.74 / 0.74 | 0.0674 | 0 |
| 10 | 10.03010 / 10.03010 | −0.3343 / −0.3343 | −0.4896 / −0.4896 | −0.0756 / −0.0756 | 0.4141 / 0.4141 | A / A | 0.21981 / 0.21981 | 21.728 / 21.7 | 2.1263 / 2.13 | 0.4674 / 0.4674 | 0.47 / 0.47 | 0.0340 | 0 |
| 20 | 20.03515 / 20.03515 | +0.0423 / +0.0423 | −0.4245 / −0.4245 | −0.1430 / −0.1430 | 0.4668 / 0.4668 | A / A | 0.16397 / 0.16397 | 4.225 / 4.2 | 2.8693 / 2.87 | 0.4705 / 0.4705 | 0.48 / 0.48 | 0.0170 | 0 |
| 30 | 30.03334 / 30.03334 | −0.1084 / −0.1084 | −0.1571 / −0.1571 | −0.0675 / −0.0675 | 0.0896 / 0.0896 | A / A | 0.06657 / 0.06657 | 87.115 / 87.1 | 2.0291 / 2.03 | 0.1351 / 0.1351 | 0.35 / 0.35 | 0.0113 | 0 |
| 40 | 39.95773 / 39.95773 | +0.1863 / +0.1863 | −0.1086 / −0.1086 | +0.2404 / +0.2404 | 0.3490 / 0.3490 | A / A | 0.11792 / 0.11792 | 2.796 / 2.8 | 4.5266 / 4.53 | 0.5338 / 0.5338 | 0.54 / 0.54 | 0.0100 | 0 |
| 60 | 60.07550 / 60.07550 | −0.0474 / −0.0474 | −0.0757 / −0.0757 | −0.2537 / −0.2537 | 0.2062 / 0.2062 | A / A | 0.07480 / 0.07480 | 3.579 / 3.6 | 3.3068 / 3.31 | 0.2474 / 0.2474 | 0.35 / 0.35 | 0.0100 | 0 |
| 100 | 100.16262 / 100.16262 | −0.0054 / −0.0054 | −0.1432 / −0.1432 | −0.3379 / −0.3379 | 0.3324 / 0.3324 | A / A | 0.10359 / 0.10359 | 2.644 / 2.6 | 4.5266 / 4.53 | 0.4689 / 0.4689 | 0.47 / 0.47 | 0.0100 | 0 |
| 150 | 150.08337 / 150.08337 | +0.0040 / +0.0040 | −0.2103 / −0.2103 | +0.0400 / +0.0400 | 0.2503 / 0.2503 | A / A | 0.08669 / 0.08669 | 3.014 / 3.0 | 3.3068 / 3.31 | 0.2867 / 0.2867 | 0.35 / 0.35 | 0.0100 | 0 |
| 200 | 200.02338 / 200.02338 | +0.0373 / +0.0373 | −0.0317 / −0.0317 | −0.0406 / −0.0406 | 0.0779 / 0.0779 | A / A | 0.04469 / 0.04469 | 21.753 / 21.8 | 2.1263 / 2.13 | 0.0950 / 0.0950 | 0.35 / 0.35 | 0.0100 | 0 |
| 250 | 249.98806 / 249.98806 | +0.0277 / +0.0277 | −0.1489 / −0.1489 | +0.1359 / +0.1359 | 0.2847 / 0.2847 | A / A | 0.09100 / 0.09100 | 2.889 / 2.9 | 4.5266 / 4.53 | 0.4119 / 0.4119 | 0.42 / 0.42 | 0.0100 | 0 |

Summary (app): `CLSN 1, CLS "A", T3W 0`, no warning. Spec: direction class A, no ⅓ warning; largest U_ref 0.0674 %
at 5 mm/min, below class A's 0.5 / 3 = 0.167 %. I also recomputed v_avg, e%, Rep, u_c, ν_eff and U_ref from the
spec formulas in plain Python before writing the test; they agree with the spec and with the app.

The other cases, all green:
- **c** Descending gives `toEqual` the same rows and summary as Ascending, no errors, no warnings.
- **d** Stopwatch not picked: UCALT, UDRT, UBST, URST, UC, NU, K, UP, REPU, UREF and T3 are `awaiting-input` and not
  a number on all 11 rows; VAVG, E1P–E3P and REP still match §8 and CLS is still "A".
- **e** Synthetic DMN standard (k1 0.05, k2–k4 0), rows 2, 5, 100, 250: T3 1, 1, 0, 0; T3W 1; warning text
  `at 2, 5 mm/min the standards' U exceeds 1/3 of the allowed error`, nothing unresolved.
- **f** S 10, ST 0, TM 60: EN 9.94 ×3 → EMAX 0.60362 %, REP 0, class B; EN 10/10/9.7 → REP 3.0928 %, class D;
  EN 8 ×3 → N/A, T3 0. A Descending direction with §8's 2 mm/min row (T3 = 1 on the synthetic standard) plus
  the 8/8/8 row → SUMMARY_CLSN 99, CLS "N/A", T3W 0, no warning (the guard matters).
- **g** `buildTemplateDocument(…, 'eqt', 'uid', () => 'ts')`: name, 46 columns, roundCount 12, 12 environment
  rounds, recordStandards `[{ id 'SW', label 'Stopwatch', categories ['ELC'] }]`, standardCategories ['DMN'], draft.
- **h** Owner check: Ascending, only the 2 and 40 mm/min rows → `[['A', 0.6], ['A', 0.54]]`; summary as text
  `{ CLSN: '1', CLS: 'A', T3W: '0' }`; no warning.

## 5. git status lines this phase added

`git status --short` before and after, diffed (scratchpad copies):

```
?? docs/PHASE_67E_RESULT.md
?? src/services/__tests__/fixtures/crossheadE2658Template.ts
?? src/services/__tests__/phase67eCrossheadSpeedTemplate.test.ts
```

Before: 126 lines; after: 129. `docs/PHASE_67C_STATUS.md` was already untracked (`??`), so its new row adds no
status line. A diff against a copy taken before the edit shows exactly one added line (line 11). No other file was
touched.

## 6. Owner steps (Task 4) — ภาษาไทย

ห้ามรันอะไรกับ Firestore จากเซสชันนี้ ทุกขั้นข้างล่างคุณทำเอง

### ขั้นที่ 1 — ใส่ Capacity และค่าคงที่ของนาฬิกาจับเวลา CAL-ELC-001

Equipment Control → **CAL-ELC-001** (SEIKO W073-4000, S/N 2O0140):
1. ช่อง **Capacity**: ใส่ตามที่เขียนในใบรับรองของนาฬิกาจับเวลา (ใบรับรอง IMC ME25-2426) ค่านี้จะพิมพ์เป็น
   "Cal. Range" ในตาราง standards (Phase 67C) ถ้าเว้นว่างจะพิมพ์ "-"
2. แท็บ **Constants** → เพิ่มค่าคงที่ 3 ตัว แบบเดียวกับที่ใส่ K1–K4 ของ CAL-DMN-001 ในขั้นตรวจของ Phase 63:

   | Key | ค่า | ความหมาย (spec §2) |
   |---|---|---|
   | K1 | 0.0000018 | U ของ time base, % (k = 2) |
   | K2 | 0.00336 | ความคลาดเคลื่อน time base ที่ไม่ได้แก้, % |
   | K3 | 0.01 | ความละเอียดของจอ, s |

   พิมพ์ค่าให้ตรงทุกหลัก (0.0000018 มีศูนย์ 5 ตัวหลังจุด)

หมายเหตุ: CAL-ELC-001 ขึ้นสถานะ Overdue (ครบกำหนด 22/10/2026) เป็นการเตือนเท่านั้น (คำตัดสินของคุณ 2026-10-27)
ช่องเลือก Stopwatch ในแท็บ Test Data แสดงเครื่องมือหมวด ELC ทุกตัวโดยไม่กรองสถานะ (`TestDataRecordPreview.tsx:591`)
จึงเลือกได้ ก่อนใช้กับบันทึกจริงต้องสอบเทียบใหม่และอัปเดต K1–K2

### ขั้นที่ 2 — นำเข้าเทมเพลตเป็นแบบร่าง (draft)

แฟล็กของสคริปต์ คัดจาก `scripts/importRecorderTemplate.ts` (usage :24-28, `USAGE` :75):
`--file`, `--export`, `--equipment-type`, `--by` และ `--apply` (ถ้าไม่ใส่ `--apply` จะไม่เขียนอะไร)
สคริปต์ npm คือ `"import:template": "tsx scripts/importRecorderTemplate.ts"` ต้องพิมพ์ `npm.cmd` ไม่ใช่ `npm`
เพราะ PowerShell จะทิ้ง `--` ไป

เปิด Windows PowerShell ในโฟลเดอร์ `C:\Users\seela\Desktop\LIMS-New` ตั้ง path ไฟล์ key ของคุณเอง (ห้ามวางเนื้อหา
ไฟล์ key ลงในแชต):

```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\seela\keys\scs-lims-service-account.json"
```

รันแบบรายงานอย่างเดียว แก้ `your.email@example.com` เป็นอีเมลที่ใช้ login LIMS:

```powershell
npm.cmd run import:template -- --file src/services/__tests__/fixtures/crossheadE2658Template.ts --export CROSSHEAD_SPEED_TEMPLATE --equipment-type "UTM - Crosshead Speed" --by your.email@example.com
```

บรรทัดที่ควรเห็น (ตามโค้ด :270-287; บรรทัด Equipment type และ createdBy จะเป็นชื่อ/id จริงในฐานข้อมูล):

```
Template:          Crosshead Speed ASTM E2658
Equipment type:    UTM - Crosshead Speed (id ...)
createdBy:         ... (your.email@example.com)
Status / version:  draft / 0
Sections:          1
Columns:           46
Custom functions:  4
Summary fields:    3
Rounds:            12 (labelled settings: 12)
Record inputs:     8
Directions:        2
Direction inputs:  0
Report only - nothing written. Add --apply to write.
```

สคริปต์ไม่พิมพ์บรรทัด recordStandards (Stopwatch) แต่เขียนลงเอกสารให้ (การทดสอบ g พิสูจน์แล้ว) และจะเห็นเป็นช่อง
"Stopwatch" ในขั้นที่ 3

ถ้าสคริปต์หยุดที่ `Equipment type 'UTM - Crosshead Speed': 0 active match(es)` ให้เปิด **Certificate Number Manager**
ดูชื่อประเภทเครื่องมือที่ตรงทุกตัวอักษร (ช่องว่าง ขีด ตัวใหญ่ตัวเล็ก) แล้วรันใหม่ด้วยชื่อนั้น

เมื่อรายงานถูกต้อง ให้เขียนแบบร่างจริง:

```powershell
npm.cmd run import:template -- --file src/services/__tests__/fixtures/crossheadE2658Template.ts --export CROSSHEAD_SPEED_TEMPLATE --equipment-type "UTM - Crosshead Speed" --by your.email@example.com --apply
```

ต้องจบด้วย `Written: recorderTemplates/... (draft). Not published.` ถ้ามีเทมเพลตชื่อเดียวกันอยู่แล้ว (รวมที่ archive
แล้ว) สคริปต์จะหยุดและไม่เขียนทับ

### ขั้นที่ 3 — ตรวจใน Test Data

Recorder Templates → **"Crosshead Speed ASTM E2658"** (draft) → **Test Data**:
1. **Stopwatch** = CAL-ELC-001 (ต้องทำขั้นที่ 1 ก่อน ถ้ายังไม่มีค่าคงที่จะมีบรรทัดสีแดงบอกว่าขาด K ตัวไหน)
2. Resolution r = **0.01** ติ๊ก **Ascending performed** และติ๊กการตรวจเบื้องต้นครบทั้ง **6 ข้อ**
3. พิมพ์ 2 แถว เลือก Standard **CAL-DMN-001** ทุกแถว (ลำดับ: Speed setting, แล้ว start / end / time ของ run 1, 2, 3):
   - S **2**: 3.01774, 11.01992, 239.96 | 3.014456, 11.01755, 239.94 | 3.01482, 11.01823, 239.11
   - S **40**: 20.04398, 60.24241, 60.41 | 20.042221, 60.29928, 60.32 | 20.059821, 60.11022, 60.22
4. ต้องเห็น: **Class = A** ทั้งสองแถว, **Reported U (%) = 0.6** (2 mm/min) และ **0.54** (40 mm/min),
   **Direction class = A**, Standards U over ⅓ … = 0

   แท็บ Test Data อาจแสดง 0.60 เป็น "0.6" (ไม่ได้ตั้งทศนิยม) ผมไม่ได้เปิดหน้าจอดู
   แท็บ Test Data **ไม่แสดงข้อความเตือน ⅓ อยู่แล้ว** (Phase 62 ruling: เตือนเฉพาะหน้าบันทึก) ดังนั้น "ไม่มีเตือน ⅓"
   ในขั้นนี้ดูได้จากค่า 0 ของช่อง ⅓ เท่านั้น ข้อความเตือนพิสูจน์ด้วยการทดสอบ e

**ยังไม่ต้อง publish** (ทำหลัง Phase 67F)

**ผลการตรวจของเจ้าของ (2026-11-02):** เจ้าของแจ้งในแชตว่าทดสอบแล้ว "ผ่านทั้งหมด" (ขั้นที่ 1–3) Claude Code ไม่ได้เห็น
หน้าจอเอง และไม่ได้ตรวจ Firestore

## 7. What in the prompt proved wrong

1. **Task 4 step 1, "the same way as the DMN constants were entered (Phase 60)".** Phase 60 was a read-only audit
   (`docs/completed/PHASE_60_RESULT.md`: "Nothing in code, tests, fixtures, scripts or Firestore was changed"). It only
   proposed the K1–K4 convention (§1 row C). The DMN constants were entered by the owner in **Phase 63's owner
   check** (`docs/completed/PHASE_63_RESULT.md` §6). The Thai steps above cite Phase 63. This changes no code or test,
   so I did not stop the build over it.
2. Not wrong, but worth knowing for step 3: the prompt's "no ⅓ warning" cannot be seen in Test Data, because Test Data
   never shows summary warnings (Phase 62 ruling, repeated in `PHASE_63_RESULT.md` §5 item 7).

Everything else I checked held: every file:line reference in the Context; the 46-column count; the INS5 hex
(69 code units) decodes to the prompt's Thai text; spec §8 (recomputed independently and by the app); the 150 mm/min
ν_eff 3.014 is the lowest truncation margin; the (e) and (f) expectations; baseline 260 / 4639.

## 8. Status row and housekeeping

`docs/PHASE_67C_STATUS.md`: one row added after 67C — `67E | Speed recorder template (fixture + golden test) |
Built, awaiting planner verification`. Nothing else in that file changed.

`docs/` root holds: `.gitkeep`, `CROSSHEAD_E2658_SPEC.md`, `FORMULA_REFERENCE.md`, `PHASE_67C_STATUS.md`,
`PHASE_67E_PROMPT_CROSSHEAD_SPEED_TEMPLATE.md`, `PHASE_67E_RESULT.md` and the folders `adr`, `completed`,
`reference`, `validation-reports`. Nothing else, so nothing to list.
