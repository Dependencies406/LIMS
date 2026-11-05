# Phase 64A — Result: Crosshead certificate sentences in the recorder template

Date: 2026-10-26 · Branch `feature/trace-ui` · Nothing committed, nothing imported, nothing published.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

```
git branch          → * feature/trace-ui   (others: feature/analysis-module, feature/calculation-trace,
                       feature/ci-test-gate, feature/data-recorder, master,
                       recovery-before-20251128-113145, recovery/20251128-115142)
git worktree list   → C:/Users/seela/Desktop/LIMS-New  b0a48b8 [feature/trace-ui]   (one worktree only)
git status          → 24 modified + the untracked Phase 60–63A files (uncommitted work, expected)
node.exe processes  → 21232  npm-cli.js run dev
                      34232  C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js
                      30920, 13124, 8716, 7488, 19804, 25928  @modelcontextprotocol/server-pdf (not the app)
```

The dev server (Vite) runs from `C:\Users\seela\Desktop\LIMS-New`. Nothing runs from `LIMS-New-Backup`.

## 2. Tests and checks

| | Before | After |
|---|---|---|
| `npx vitest run --testTimeout=30000` | 243 files / 4136 tests, all pass, exit 0 | **244 files / 4157 tests, all pass, exit 0** (+1 file, +21 tests) |
| New test alone | — | 1 file / 21 tests, all pass |
| Scratch-tsconfig type check of the two new files | — | **exit 0** |
| `npm.cmd run build` | — | **exit 0**, `✓ built in 28.20s` (only the usual chunk-size warning) |

The suite, tsc and build were run one after another, never at the same time (Phase 63's worker timeout).

No existing test or file was changed.

### Task 1 gate — the failing-first run

The test was written first and run before the template file existed:

```
 FAIL  src/services/__tests__/phase64aCrossheadCertificateText.test.ts
Error: Cannot find module './fixtures/crossheadE2309CertificateTemplate' imported from
'C:/Users/seela/Desktop/LIMS-New/src/services/__tests__/phase64aCrossheadCertificateText.test.ts'
 Test Files  1 failed (1)
      Tests  no tests
```

Then the template was written; the first run after that: **21 / 21 pass**. No placeholder raised an
error: every name the six sentences need (`REC_ASC`, `REC_DES`, `DIR_IS_AS`, `DIR_IS_DS`, `ENV_TEMP_R1..R4`,
`UUC_RES`, `UUC_UNIT`, `DIR_NAME`, `REMARK`, `SUMMARY_CLSN/CLS/LL`, `col_min`/`col_max`, `llm`, `ROUND`,
`AVERAGE`, `FIXED`, `NUMTEXT`) already works inside `{…}`. No code change was needed.

### Scratch type check

`tsconfig.json` excludes `src/**/__tests__/**`, so the project's tsc covers neither new file. A scratch
tsconfig outside the repo (`…\scratchpad\tsconfig.phase64a.json`) extends the project's and lists only the
two new files (`"files": [the two]`, `"include": []`, `"exclude": []`): **exit 0**. `--listFilesOnly`
shows both new files and `crossheadE2309Template.ts` (imported) were checked.

## 3. The new files

- `src/services/__tests__/fixtures/crossheadE2309CertificateTemplate.ts` — `CROSSHEAD_CERT_TEMPLATE =
  { ...CROSSHEAD_TEMPLATE, reportBlocks }`. Same id, same name `Crosshead Displacement ASTM E2309`, every
  other field unchanged (the test checks `CROSSHEAD_CERT_TEMPLATE` minus `reportBlocks` deep-equals
  `CROSSHEAD_TEMPLATE`). ×, ±, ° are written with `String.fromCharCode` (see §7, item 3).
- `src/services/__tests__/phase64aCrossheadCertificateText.test.ts` — cases a–h of the prompt plus the
  template's shape, the characters, a blank-remark check and the owner check of §6.

## 4. The six blocks, full text

All `kind: 'text'`, `columns: []`, `defaultRowCount: 0`, order 0–5.

Printed from the built `CROSSHEAD_CERT_TEMPLATE.reportBlocks` (scratch script, not hand-copied):

```text
0 MODE | Mode of calibration
{("Ascending and Descending" if DIR_IS_DS == 0 else "") if REC_ASC == 1 and REC_DES == 1 else DIR_NAME}

1 RANGE | Calibration range
{DIR_NAME}: {NUMTEXT(col_min(M_PT))}-{NUMTEXT(col_max(M_PT))} mm

2 ENV | Environmental condition
{DIR_NAME}: Temperature {FIXED(ROUND(AVERAGE(ENV_TEMP_R1, ENV_TEMP_R2), 1) if DIR_IS_AS == 1 else ROUND(AVERAGE(ENV_TEMP_R3, ENV_TEMP_R4), 1), 1)} ± 2 °C

3 RES | Machine resolution
Machine Resolution: {NUMTEXT(UUC_RES)} {UUC_UNIT}

4 LLV | Lower limit of verification
{"The Lower Limit of Verification = r × " if SUMMARY_CLSN < 99 else "-"}{NUMTEXT(llm(SUMMARY_CLSN)) if SUMMARY_CLSN < 99 else ""}{" = " if SUMMARY_CLSN < 99 else ""}{NUMTEXT(SUMMARY_LL) if SUMMARY_CLSN < 99 else ""}{" mm for class " if SUMMARY_CLSN < 99 else ""}{SUMMARY_CLS if SUMMARY_CLSN < 99 else ""}

5 REM | Remark
{"Remark: " if REMARK != "" else ""}{REMARK}
```

Notes: ENV branches on `DIR_IS_AS`, so Ascending never reads rounds 3–4 and Descending never reads 1–2
(case d proves it with those rounds not recorded). LLV is one placeholder per piece, as Force's LLV, so
`NUMTEXT(SUMMARY_LL)` is never evaluated on `"-"`. No block reads `DIR_UNIT`; "mm" is literal.

## 5. What the test proves (Task 3)

| Case | Inputs | Result |
|---|---|---|
| a | `verifyTemplate(CROSSHEAD_CERT_TEMPLATE)` | `[]` |
| b | SPEC_INPUTS, DMN_001, all ticked, rounds 1–4 = 26.4, no remark | AS: `Ascending and Descending` · `Ascending: 25-300 mm` · `Ascending: Temperature 26.4 ± 2 °C` · `Machine Resolution: 0.01 mm` · `The Lower Limit of Verification = r × 400 = 4 mm for class A` · `` ; DS: `` · `Descending: 25-300 mm` · `Descending: Temperature 26.4 ± 2 °C` · same RES, LLV, REM |
| c | rounds 26.4, 26.5, 25.0, 25.2 | AS `Ascending: Temperature 26.5 ± 2 °C` (the mean is exactly 26.45 in JS, ROUND gives 26.5), DS `Descending: Temperature 25.1 ± 2 °C` |
| d | only ASC, rounds 3–4 not recorded / only DES, rounds 1–2 not recorded | MODE `Ascending`, ENV `Ascending: Temperature 26.4 ± 2 °C` / MODE `Descending`, ENV `Descending: Temperature 26.4 ± 2 °C` |
| e | rows 10 (9.93 ×3) and 25 mm, DMN_001 | rows class B, A; RANGE `Ascending: 10-25 mm`; LLV `The Lower Limit of Verification = r × 200 = 2 mm for class B` |
| f | rows 2 and 50 (45 ×3) mm, SYNTHETIC | direction N/A, LL `-`; LLV `-` |
| g | REMARK `Machine was serviced before calibration.` | REM `Remark: Machine was serviced before calibration.` on both directions; a remark of spaces only gives `` |
| h | `buildTemplateDocument(CROSSHEAD_CERT_TEMPLATE, 'eqt', 'uid', () => 'ts')` | the six blocks unchanged, name unchanged; sections, summaryFields, customFunctions, recordInputs, directions, environmentRounds, standardCategories deep-equal `CROSSHEAD_TEMPLATE`'s |

Every case also asserts the block ids in order (`MODE, RANGE, ENV, RES, LLV, REM`) and no unresolved entry
in any block. The deliberate differences from the Excel Report sheet (D17, D18/D26, D26 humidity, B68,
REM new) are kept as a table in the test file's header.

## 6. Owner steps (ภาษาไทย) — ห้ามรัน `--apply` ก่อนตรวจรายงาน และห้ามกด Publish

ต้องมีอุปกรณ์ CAL-DMN-001 ตั้งค่าไว้แล้วตาม Phase 63 (ใช้ใน Test Data ข้อ 6)

1. **ลบ draft เก่า** ใน LIMS ไปที่ Settings → **Recorder Templates** หา "Crosshead Displacement ASTM E2309"
   (draft เก่าที่ไม่มีประโยคใบรับรอง) แล้วลบทิ้งเอง ถ้ายังไม่ลบ สคริปต์ในข้อ 3 จะหยุดและแจ้ง
   `A recorder template named 'Crosshead Displacement ASTM E2309' already exists, so nothing is created:`
   โดยไม่เขียนอะไร
2. เปิด PowerShell ที่ `C:\Users\seela\Desktop\LIMS-New` แล้วตั้ง key (ใส่ชื่อไฟล์ key ของคุณเอง):
   ```
   $env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\seela\keys\your-key-file.json"
   ```
3. รันแบบรายงานก่อน (ยังไม่เขียนอะไร) โดยแก้ `your.email@example.com` เป็นอีเมลที่ใช้ login LIMS:
   ```
   npm.cmd run import:template -- --file src/services/__tests__/fixtures/crossheadE2309CertificateTemplate.ts --export CROSSHEAD_CERT_TEMPLATE --equipment-type "UTM-Crosshead Displacement" --by your.email@example.com
   ```
   ต้องเห็น:
   ```
   Template:          Crosshead Displacement ASTM E2309
   Equipment type:    UTM-Crosshead Displacement (id ...)
   Status / version:  draft / 0
   Sections:          1
   Columns:           37
   Custom functions:  7
   Summary fields:    5
   Rounds:            4 (labelled settings: 4)
   Record inputs:     8
   Directions:        2
   Direction inputs:  0
   Report only - nothing written. Add --apply to write.
   ```
   (รายงานนี้ไม่มีบรรทัดนับ report blocks — ประโยคทั้งหกตรวจในข้อ 6 แทน)
   ถ้าขึ้น `Equipment type 'UTM-Crosshead Displacement': 0 active match(es)` สคริปต์หยุดและไม่เขียนอะไร
   ให้ตรวจชื่อชนิดอุปกรณ์ใน LIMS ว่าสะกด เว้นวรรค ตัวพิมพ์ใหญ่-เล็ก และขีด `-` ตรงกันทุกตัว และต้องเป็นชนิดที่ active
4. ถ้าถูกต้อง รันคำสั่งเดิมโดยเติม ` --apply` ท้ายคำสั่ง ต้องเห็นบรรทัดเดิมทั้งหมด และบรรทัดสุดท้าย
   `Written: recorderTemplates/... (draft). Not published.`
5. ใน LIMS ไปที่ Settings → **Recorder Templates** ต้องเห็น "Crosshead Displacement ASTM E2309" สถานะ draft
   ผูกกับ "UTM-Crosshead Displacement" แล้วเปิดเข้าไป ไปแท็บ **Test Data**
6. ในช่อง **Job item (for testing)** ใส่ **Resolution** = `0.01` และ **Unit** = `mm`
   แล้วติ๊ก **Ascending performed** อย่างเดียว (ช่องตรวจ INS1–INS6 ไม่ต้องติ๊ก)
   - **อุณหภูมิ: ต้องกรอก** รอบ **Ascending start** = `26.4` และ **Ascending end** = `26.4`
     (ถ้าไม่กรอก ประโยค Environmental condition จะขึ้นเป็นสีแดง [unresolved] เพราะไม่มีอุณหภูมิให้เฉลี่ย —
     ต่างจาก Phase 63 ที่ไม่ต้องกรอก)
   - แถวที่ 1: **Machine reading A (mm)** = `25`, **Standard** = CAL-DMN-001, `25.0018`, `25.0022`, `25.00232`
   - กด **+ Add Row** แถวที่ 2: `50`, CAL-DMN-001, `49.99736`, `49.99778`, `49.99784`
   - ช่อง Remark ของ Ascending ปล่อยว่าง
7. กด **Show certificate text** ต้องเห็นกล่อง **Ascending** มีหกบรรทัดนี้ (ไม่มีสีแดง [unresolved]):
   ```
   MODE   Ascending
   RANGE  Ascending: 25-50 mm
   ENV    Ascending: Temperature 26.4 ± 2 °C
   RES    Machine Resolution: 0.01 mm
   LLV    The Lower Limit of Verification = r × 400 = 4 mm for class A
   REM    (ว่าง)
   ```
   ค่าเหล่านี้มาจาก test "owner check" ในไฟล์ test ใหม่ (สองแถวนี้ ติ๊ก Ascending อย่างเดียว อุณหภูมิรอบ 1–2 = 26.4)
8. **ห้ามกด Publish** (Phase 64C ทำขั้นนั้น) ถ้าค่าใดไม่ตรง ให้แจ้งข้อความที่เห็นมาทั้งบรรทัด ไม่ต้องแก้ template เอง

## 7. What in the prompt proved wrong or needs a note

1. **Task 4 step 3 leaves out the temperatures.** Typing only the two rows and ticking Ascending gives an ENV
   sentence with an unresolved entry, because ENV reads rounds 1–2 and Test Data has none until typed.
   Shown with a scratch script (outside the repo) that evaluates the owner check's two rows, only
   Ascending ticked, no rounds:
   ```text
   ENV without temperatures: {"text":"Ascending: Temperature [unresolved: FIXED(ROUND(AVERAGE(ENV_TEMP_R1, ENV_TEMP_R2), 1) if DIR_IS_AS == 1 else ROUND(AVERAGE(ENV_TEMP_R3, ENV_TEMP_R4), 1), 1)] ± 2 °C","unresolved":["FIXED(ROUND(AVERAGE(ENV_TEMP_R1, ENV_TEMP_R2), 1) if DIR_IS_AS == 1 else ROUND(AVERAGE(ENV_TEMP_R3, ENV_TEMP_R4), 1), 1)"]}
   ```
   §6 step 6 therefore has the owner type Ascending start/end = 26.4 (the value the test's owner
   check uses). The Phase 63 owner check said temperatures were not needed; for 64A they are.
2. **The import report shows no report-block count** (`importRecorderTemplate.ts` report lines list sections,
   columns, functions, summary fields, rounds, inputs, directions — not `reportBlocks`). The owner cannot see
   the six blocks in the report; they are seen in Test Data (§6 step 7). Not changed (scripts/ is out of scope).
3. **"Characters as escapes in the file (× = \u00d7 …)"** — the header of `crossheadE2309Template.ts` that
   the prompt cites as the house rule says `String.fromCharCode`, and the Force certificate fixture uses
   `String.fromCharCode` too. I followed the header: `ch(0x00d7)`, `ch(0x00b1)`, `ch(0x00b0)`. Same code points;
   the test checks that no other non-ASCII character is in any block.
4. **"Remark: " spacing.** The builder's help text (`RecorderTemplateBuilderPage.tsx:1958`) shows the example
   `"Remark:  "` with two spaces (as Force's Excel A158). This phase writes one space, as the prompt and its
   case g ask. Noted only; the help text is an example, not a rule.
5. Every line anchor in "Context" was checked by content and is right (certificateTextSource's join loop is
   :48-55, the prompt says :47-55 — the same block). The class-B claim of case e holds: row 10 mm is B
   (|e| 0.07 mm ≤ 0.075, 0.705 % > 0.5), the 25 mm row A, so the direction is B and LL = 200 × 0.01 = 2 mm.

## 8. git status

Before: 24 modified files and the untracked Phase 60–63A files (listed in §1's `git status`); none of
this phase's files existed. After: the same 24 modified files (`git status --short` count of ` M` = 24,
unchanged) and the same untracked files, plus exactly these three new untracked files:

```
?? docs/PHASE_64A_RESULT.md
?? src/services/__tests__/fixtures/crossheadE2309CertificateTemplate.ts
?? src/services/__tests__/phase64aCrossheadCertificateText.test.ts
```

Nothing committed, nothing imported, nothing published. The build's output is not tracked (no new entry).
