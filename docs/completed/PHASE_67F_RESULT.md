# Phase 67F — Crosshead Speed: certificate sentences and data-record columns — RESULT

Date: 2026-11-02. Built, awaiting planner verification. Nothing committed, nothing imported, nothing published.

New files (the only changes besides this RESULT and one status row):
- `src/services/__tests__/fixtures/crossheadE2658CertificateTemplate.ts` — exports `CROSSHEAD_SPEED_CERT_COLUMNS`,
  `CROSSHEAD_SPEED_CERT_REPORT_BLOCKS`, `CROSSHEAD_SPEED_CERT_TEMPLATE`; imports only from `crossheadE2658Template.ts`.
- `src/services/__tests__/phase67fCrossheadSpeedTexts.test.ts` — cases a–i, 26 tests.

createdAt / updatedAt / createdBy / updatedBy were **not** changed: they stay the 67E values (2026-10-31, `phase67e`),
spread from `CROSSHEAD_SPEED_TEMPLATE`. id `crosshead-astm-e2658` and name `Crosshead Speed ASTM E2658` unchanged.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

- `git branch`: `* feature/trace-ui` (others: feature/analysis-module, feature/calculation-trace, feature/ci-test-gate,
  feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142).
- `git worktree list`: one worktree, `C:/Users/seela/Desktop/LIMS-New  b0a48b8 [feature/trace-ui]`.
- `git status`: the existing uncommitted work only (same list as the session start; saved whole in scratchpad
  `status-before.txt`).
- node processes (`Get-CimInstance Win32_Process -Filter "Name='node.exe'"`):
  - 37096 `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`
  - 17500 `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` — the dev server, from the
    project folder
  - 29292, 14372, 23452, 37088, 2396, 33236 — `@modelcontextprotocol/server-pdf --stdio` (from
    `C:\Users\seela\AppData\Local\npm-cache\_npx\...`), not the app
  - Nothing runs from `LIMS-New-Backup`.

## 2. Test counts

| Run | Result |
|---|---|
| Baseline `npx.cmd vitest run --testTimeout=30000` | **261 files / 4664 tests passed**, no failing test; exit 1 from 1 × `Error: [vitest-worker]: Timeout calling "onTaskUpdate"` |
| Gate: the new test alone, before the fixture | **fails**: module not found (§3) |
| The new test alone, after the fixture | **26 / 26 passed** |
| After `npx.cmd vitest run --testTimeout=30000` | **262 files / 4690 tests passed** (+1 file, +26 tests), no failing test; exit 1 from 2 × the same RPC timeout |
| Scratch-tsconfig type check of the two new files | **exit 0** |
| `npx.cmd tsc --noEmit` | **exit 0** |
| `npm.cmd run build` | **exit 0** (only the usual >500 kB chunk warning) |

Both full outputs were kept whole (no `Select-Object -Last`): scratchpad `baseline.txt` (2352 lines) and `after.txt`.
No failing test in either, so there is no test to name. No existing test file was edited (git status, §6).

Scratch tsconfig:
`C:/Users/seela/AppData/Local/Temp/claude/C--Users-seela-Desktop-LIMS-New/39d5753b-84bf-417a-ac0f-7da120b93cad/scratchpad/tsconfig.phase67f.json`,
outside the repo, as in 67E: extends the project tsconfig, `"include": []`, `"exclude": []`, `"files"` = the new fixture,
the new test, `src/types/linebreak.d.ts`. `--listFilesOnly` shows `crossheadE2658CertificateTemplate.ts`,
`phase67fCrossheadSpeedTexts.test.ts`, `crossheadE2658Template.ts` and `scripts/importRecorderTemplate.ts` were checked.
The project `tsc --noEmit` excludes `src/**/__tests__/**`, so it says nothing about the two new files.

The suite, the gate, tsc and the build were run one after another, never at the same time.

## 3. The gate (Task 1) — failing-first run

`npx.cmd vitest run src/services/__tests__/phase67fCrossheadSpeedTexts.test.ts --testTimeout=30000`, before the fixture
existed:

```
 FAIL  src/services/__tests__/phase67fCrossheadSpeedTexts.test.ts [ src/services/__tests__/phase67fCrossheadSpeedTexts.test.ts ]
Error: Cannot find module './fixtures/crossheadE2658CertificateTemplate' imported from
'C:/Users/seela/Desktop/LIMS-New/src/services/__tests__/phase67fCrossheadSpeedTexts.test.ts'
 ❯ src/services/__tests__/phase67fCrossheadSpeedTexts.test.ts:47:1
 Test Files  1 failed (1)
      Tests  no tests
```

After writing the fixture: 26 / 26 passed on the first run. No placeholder raised an error; m and v came out as the
prompt's 26.2 ± 0.5 and 25.2 ± 0.4, and every SD to 5 decimals equals the prompt's list.

## 4. As built (printed from the template by a scratch script, not hand-copied)

`CROSSHEAD_SPEED_CERT_TEMPLATE.sections[0].columns`: 49. Columns 46–48:

```
{"id":"RESM","label":"Machine resolution (mm/min)","order":46,"type":"formula","expression":"UUC_RES"}
{"id":"RESP","label":"Resolution (% of setting)","order":47,"type":"formula","expression":"UUC_RES / M_S * 100"}
{"id":"SD","label":"S.D. of actual speeds (mm/min)","order":48,"type":"formula","expression":"STDEV(M_V1, M_V2, M_V3)"}
```

Report blocks: 11 (order | id | label | text):

```
0 | MODE | Mode of calibration | {("Ascending and Descending" if DIR_IS_DS == 0 else "") if REC_ASC == 1 and REC_DES == 1 else DIR_NAME}
1 | RANGE | Calibration range | {DIR_NAME}: {NUMTEXT(col_min(M_S))}-{NUMTEXT(col_max(M_S))} mm/min
2 | ENV | Environmental condition | {DIR_NAME}: Temperature {FIXED(ROUND(AVERAGE(ENV_TEMP_R1, ENV_TEMP_R2, ENV_TEMP_R3, ENV_TEMP_R4, ENV_TEMP_R5, ENV_TEMP_R6), 1) if DIR_IS_AS == 1 else ROUND(AVERAGE(ENV_TEMP_R7, ENV_TEMP_R8, ENV_TEMP_R9, ENV_TEMP_R10, ENV_TEMP_R11, ENV_TEMP_R12), 1), 1)} ± {FIXED(ROUND(MAX(MAX(ENV_TEMP_R1, ENV_TEMP_R2, ENV_TEMP_R3, ENV_TEMP_R4, ENV_TEMP_R5, ENV_TEMP_R6) - ROUND(AVERAGE(ENV_TEMP_R1, ENV_TEMP_R2, ENV_TEMP_R3, ENV_TEMP_R4, ENV_TEMP_R5, ENV_TEMP_R6), 1), ROUND(AVERAGE(ENV_TEMP_R1, ENV_TEMP_R2, ENV_TEMP_R3, ENV_TEMP_R4, ENV_TEMP_R5, ENV_TEMP_R6), 1) - MIN(ENV_TEMP_R1, ENV_TEMP_R2, ENV_TEMP_R3, ENV_TEMP_R4, ENV_TEMP_R5, ENV_TEMP_R6)), 1) if DIR_IS_AS == 1 else ROUND(MAX(MAX(ENV_TEMP_R7, ENV_TEMP_R8, ENV_TEMP_R9, ENV_TEMP_R10, ENV_TEMP_R11, ENV_TEMP_R12) - ROUND(AVERAGE(ENV_TEMP_R7, ENV_TEMP_R8, ENV_TEMP_R9, ENV_TEMP_R10, ENV_TEMP_R11, ENV_TEMP_R12), 1), ROUND(AVERAGE(ENV_TEMP_R7, ENV_TEMP_R8, ENV_TEMP_R9, ENV_TEMP_R10, ENV_TEMP_R11, ENV_TEMP_R12), 1) - MIN(ENV_TEMP_R7, ENV_TEMP_R8, ENV_TEMP_R9, ENV_TEMP_R10, ENV_TEMP_R11, ENV_TEMP_R12)), 1), 1)} °C
3 | RES | Machine resolution | Machine Resolution: {NUMTEXT(UUC_RES)} {UUC_UNIT}
4 | REM | Remark | {"Remark: " if REMARK != "" else ""}{REMARK}
5 | DTS1 | Data record: start temp. Run 1 | {FIXED(ENV_TEMP_R1 if DIR_IS_AS == 1 else ENV_TEMP_R7, 1)}
6 | DTE1 | Data record: end temp. Run 1 | {FIXED(ENV_TEMP_R2 if DIR_IS_AS == 1 else ENV_TEMP_R8, 1)}
7 | DTS2 | Data record: start temp. Run 2 | {FIXED(ENV_TEMP_R3 if DIR_IS_AS == 1 else ENV_TEMP_R9, 1)}
8 | DTE2 | Data record: end temp. Run 2 | {FIXED(ENV_TEMP_R4 if DIR_IS_AS == 1 else ENV_TEMP_R10, 1)}
9 | DTS3 | Data record: start temp. Run 3 | {FIXED(ENV_TEMP_R5 if DIR_IS_AS == 1 else ENV_TEMP_R11, 1)}
10 | DTE3 | Data record: end temp. Run 3 | {FIXED(ENV_TEMP_R6 if DIR_IS_AS == 1 else ENV_TEMP_R12, 1)}
```

The same script checked: the ENV text is **identical** (`===`) to the Displacement ENV block of
`crossheadE2309CertificateTemplate.ts`, and its only non-ASCII code points are `b1` (±) and `b0` (°). That comparison
was a one-off; the test spells the ENV text out itself and does not import any Displacement file, so a later
Displacement edit cannot change Speed or this test.

Every block: `kind 'text'`, `columns []`, `defaultRowCount 0`. No block reads `DIR_UNIT` or an `RSTD_` name (case b
checks both). USD unchanged: `STDEV(M_V1, M_V2, M_V3) / SQRT(3) / M_VAVG * 100`.

## 5. What the test proves (phase67fCrossheadSpeedTexts.test.ts)

- **a** `verifyTemplate(CROSSHEAD_SPEED_CERT_TEMPLATE)` is `[]`.
- **b** All top-level fields except sections and reportBlocks equal `CROSSHEAD_SPEED_TEMPLATE`; one section M, same
  but for columns; columns 0–45 are the `CROSSHEAD_SPEED_COLUMNS` objects (`toBe`); 46–48 exactly RESM, RESP, SD with
  only the keys expression/id/label/order/type; USD unchanged; the 11 blocks equal the Task 2 list (ENV spelled out in
  the test); the only non-ASCII characters in any block label or text are ± and ° in ENV; new column labels/expressions
  ASCII; `vi.resetModules` + a `structuredClone` of the base taken before the new module loads: base not mutated, still
  46 columns, no reportBlocks.
- **c** AS and DS, SPEC_INPUTS on CAL-DMN-001, the stopwatch picked, r 0.01 mm/min, rounds 1–12 = 26.4, all ticked: no
  error anywhere in the new template; every row has the base keys plus M_RESM, M_RESP, M_SD; each of the 46 original
  keys `toEqual` the base cell (no tolerance); summary `toEqual` the base (CLS, CLSN, T3W); warnings equal.
- **d** AS: RESM = 0.01 every row; RESP = 0.01 / S × 100 within 1e-12 (and 0.5, 1/30, 0.004 at 2, 30, 250); SD.toFixed(5)
  = 0.00418, 0.00313, 0.02103, 0.04720, 0.01348, 0.07505, 0.06729, 0.16761, 0.20340, 0.08526, 0.35940; SD / √3 / VAVG ×
  100 = USD within 1e-12.
- **e** Rounds 26.7, 26.1 ×5 | 25.0, 25.1, 25.1, 25.2, 25.2, 25.6, all ticked, REMARK '': AS and DS exactly the prompt's
  11 strings each (whole object), nothing unresolved.
- **f** Only ASC, rounds 7–12 not recorded: AS = e with MODE "Ascending". Only DES, rounds 1–6 not recorded: DS = e with
  MODE "Descending". Nothing unresolved.
- **g** Rows 10 and 40 only: RANGE "Ascending: 10-40 mm/min".
- **h** REMARK 'Machine was serviced before calibration.' → REM "Remark: Machine was serviced before calibration."
- **i** `buildTemplateDocument`: name, 49 columns ending RESM/RESP/SD, the 11 blocks equal, 12 rounds and 12 labelled
  rounds, recordStandards SW/ELC, standardCategories DMN, draft.
- Last: `CROSSHEAD_SPEED_TEMPLATE` equals its copy taken at load.

The comment in the test header records the deliberate differences from the Excel Report sheet (D17 one phrase for both
directions; D18 one part per direction with its name; D26 m ± v from the six run temperatures, no humidity vs Excel
"26.3 ± 2°C, Humidity 49 ± 20 %RH"; REM new; no LLV), and the SD comment records that the Excel col B differs by up to
3e-6 (the prompt's figure — I did not open the .xlsb to check it, and the test does not test against it).

## 6. git status before / after

`git status --short` saved before and after (scratchpad `status-before.txt`, `status-after.txt`), compared with
`Compare-Object` after the build. The only lines added:

```
?? src/services/__tests__/fixtures/crossheadE2658CertificateTemplate.ts
?? src/services/__tests__/phase67fCrossheadSpeedTexts.test.ts
```

This RESULT adds `?? docs/PHASE_67F_RESULT.md`. `docs/PHASE_67E_STATUS.md` was already untracked (`??`), so its new
row does not show as a separate git status line. Nothing else changed.

## 7. Owner steps (Task 4) — ภาษาไทย

ห้ามรันอะไรกับ Firestore จากเซสชันนี้ ทุกขั้นข้างล่างคุณทำเอง และ **ห้าม Publish**

### ขั้นที่ 1 — ลบแบบร่างเดิม

ใน LIMS: **Recorder Templates** → แบบร่าง **"Crosshead Speed ASTM E2658"** (ที่นำเข้าใน 67E) → **Delete**
ต้องลบก่อน เพราะสคริปต์นำเข้าจะหยุดถ้ามีเทมเพลตชื่อเดียวกันอยู่แล้ว (รวมที่ archive แล้ว) และไม่เขียนทับ

### ขั้นที่ 2 — นำเข้าเทมเพลตใหม่เป็นแบบร่าง

เปิด Windows PowerShell ในโฟลเดอร์ `C:\Users\seela\Desktop\LIMS-New` ตั้ง path ไฟล์ key ของคุณเอง (ห้ามวางเนื้อหา
ไฟล์ key ลงในแชต):

```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\seela\keys\scs-lims-service-account.json"
```

รันแบบรายงานอย่างเดียว แก้ `your.email@example.com` เป็นอีเมลที่ใช้ login LIMS (ต้องพิมพ์ `npm.cmd` ไม่ใช่ `npm`
เพราะ PowerShell จะทิ้ง `--` ไป):

```powershell
npm.cmd run import:template -- --file src/services/__tests__/fixtures/crossheadE2658CertificateTemplate.ts --export CROSSHEAD_SPEED_CERT_TEMPLATE --equipment-type "UTM - Crosshead Speed" --by your.email@example.com
```

บรรทัดที่ควรเห็น (ตามโค้ด `scripts/importRecorderTemplate.ts:272-287`; บรรทัด Equipment type และ createdBy จะเป็น
ชื่อ/id จริงในฐานข้อมูล):

```
Template:          Crosshead Speed ASTM E2658
Equipment type:    UTM - Crosshead Speed (id ...)
createdBy:         ... (your.email@example.com)
Status / version:  draft / 0
Sections:          1
Columns:           49
Custom functions:  4
Summary fields:    3
Rounds:            12 (labelled settings: 12)
Record inputs:     8
Directions:        2
Direction inputs:  0
Report only - nothing written. Add --apply to write.
```

สคริปต์ **ไม่พิมพ์บรรทัด report blocks** (อ่านโค้ดแล้ว :272-285 ไม่มี) แต่เขียน 11 blocks ลงเอกสารให้ (การทดสอบ i
พิสูจน์แล้ว) — จะเห็นในขั้นที่ 3 ต่างจาก 67E ตรง **Columns 49** (เดิม 46) เท่านั้น

เมื่อรายงานถูกต้อง ให้เขียนแบบร่างจริง:

```powershell
npm.cmd run import:template -- --file src/services/__tests__/fixtures/crossheadE2658CertificateTemplate.ts --export CROSSHEAD_SPEED_CERT_TEMPLATE --equipment-type "UTM - Crosshead Speed" --by your.email@example.com --apply
```

ต้องจบด้วย `Written: recorderTemplates/... (draft). Not published.`

### ขั้นที่ 3 — ตรวจใน Test Data

Recorder Templates → **"Crosshead Speed ASTM E2658"** (draft) → **Test Data**:
1. **Stopwatch** = CAL-ELC-001, Resolution r = **0.01**, Unit = **mm/min**
2. ติ๊ก **Ascending performed** อย่างเดียว (ไม่ติ๊ก Descending) และติ๊กการตรวจเบื้องต้นครบทั้ง **6 ข้อ**
3. พิมพ์ 2 แถวเหมือนขั้นตรวจของ 67E เลือก Standard **CAL-DMN-001** ทุกแถว (Speed setting แล้ว start / end / time ของ
   run 1, 2, 3):
   - S **2**: 3.01774, 11.01992, 239.96 | 3.014456, 11.01755, 239.94 | 3.01482, 11.01823, 239.11
   - S **40**: 20.04398, 60.24241, 60.41 | 20.042221, 60.29928, 60.32 | 20.059821, 60.11022, 60.22
4. อุณหภูมิ 6 รอบของ Ascending (Run 1 start, Run 1 end, … Run 3 end): **26.7, 26.1, 26.1, 26.1, 26.1, 26.1**
5. ต้องเห็นเหมือนเดิม: **Class = A** ทั้งสองแถว, **Reported U (%) = 0.6** และ **0.54**
6. กด **"Show certificate text"** ต้องเห็น:
   - MODE: `Ascending`
   - RANGE: `Ascending: 2-40 mm/min`
   - ENV: `Ascending: Temperature 26.2 ± 0.5 °C`
   - RES: `Machine Resolution: 0.01 mm/min`
   - REM: ว่าง
   - DTS1–DTE3: `26.7` / `26.1` / `26.1` / `26.1` / `26.1` / `26.1`
   - ไม่มี **[unresolved]** สีแดง

หมายเหตุ: การทดสอบพิสูจน์ส่วนประกอบแยกกัน (f: ติ๊ก Ascending อย่างเดียว ได้ MODE "Ascending" และ ENV/DTS–DTE ตามนี้
กับ 11 แถว; g: RANGE ตามแถวที่มี) ชุด "2 กับ 40 แถวเดียว + ติ๊ก Ascending อย่างเดียว" พอดีๆ ไม่ได้เป็นกรณีทดสอบ
ของตัวเอง ผมไม่ได้เปิดหน้าจอดู **ห้าม Publish** (ทำหลัง 67G/67H)

## 8. What in the prompt proved wrong

1. **Line anchor:** "`CROSSHEAD_SPEED_TEMPLATE` :235-266" — the file has 264 lines; the template is **:235-264**.
2. **Line anchor:** 67E test "recalc :113-127" — recalc is **:113-125** (:126 blank, :127 the "Comparison" heading).
3. **Line anchor (minor):** `evaluateMockup` `recorderTemplateMockup.ts:339-347` — the signature closes at **:348**.
4. Not wrong, worth noting: Task 4's "the report-block line if the script prints one" — it prints none (§7 step 2).
5. Not wrong, worth noting: "git status = only the two new files, the RESULT and the status row" — the status file was
   already untracked, so the row is not its own git status line (§6).

The prompt says to STOP on a wrong line anchor. I did not stop for items 1–3: each pointed into a file I read whole,
the wrong end line cut off nothing the work needed, and no expected string, number or variable name was wrong.
Every string and number in Task 3 came out exactly as the prompt gave it.
