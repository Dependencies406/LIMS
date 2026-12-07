# Phase 88E — RESULT: Extensometer certificate PDF template script

Built 2026-12-06. Nothing committed. Local folder `C:\Users\seela\Desktop\LIMS-New` only. No script run against
Firestore, nothing published.

Summary: the gate failed first (script missing), then the new test passed **43 / 43** with every Range 1 table
string equal to the prompt's. **One STOP was hit and ruled by the owner in chat (2026-12-06): option A**, see §0.
Test changes: 6 lines in `phase88dExtensometerTexts.test.ts` (Task 2, listed in §5). Suite **333 files / 6100 tests: 6099 passed, 1 failed** — `phase80i3cCorrection.test.tsx` (not touched by 88E) timed out at 30 s in the full run and passes **15 / 15 alone** (§9).
Scratch type check exit 0, tsc exit 0, build exit 0.

## 0. STOP hit — owner ruling A (2026-12-06, in chat)

Prompt STOP: "the Reference Standards table lists CAL-DMN-001 twice when it is both the gauge-length instrument and
the row standard (owner decides; do not filter it)". It does. `certificateStandardsEntries`
(`src/services/certificateStandards.ts:186-206`) writes one line per per-record standard
(`recordStandardSnapshots`, here GL = CAL-DMN-001, `instrumentLine`, Calibrated Range = its Equipment Control
capacity) and then one line per row-standard device (`standardSnapshots`, `deviceLine`, range from
rangeMin/rangeMax). Proven before asking with a scratch `tsx` call of `certificateStandardsList` (outside the repo):

```
["Thermo-Hygrometer",null,"-20 to 70 C","SMART1704050462A","NIMT"]
["Digital Indicator","Mitutoyo","0-300 mm","DMN-SN-001","NIMT"]
["Digital Indicator","Mitutoyo","0–300 mm","DMN-SN-001","NIMT"]
```

Question to the owner: A accept, pin 3 lines / B stop 88E for a separate certificateStandards.ts fix.
**Owner answered A**: no code change; test case 1 pins three lines (§7). It happens only when the GL instrument is
the same device as a row standard; a caliper as GL prints its own line. A de-duplication would be a later phase
(renderer code, outside 88E). Note the two lines can differ in "Calibrated Range" text (capacity text vs.
"0–300 mm" from the range).

The other STOP checks did not trigger: no ellipsis; body font 8.141 pt (8 and 20 rows), never the 6 pt floor;
20 points fit on the range page (still 3 pages); every Task 1 table string equal; the real Sarabun has glyphs for
µ (U+00B5, glyph 642), ± (630), ° (669) in both Regular and Bold (cmap read by a scratch script, and by test 6 via
jsPDF's `metadata.cmap`); no other line of the 88D test failed.

## 1. Pre-work

```
git branch                 -> * feature/trace-ui   (others: claude/phase-75-email-code-login-5aad3b, feature/analysis-module,
                              feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master,
                              recovery-before-20251128-113145, recovery/20251128-115142)
git rev-parse --short HEAD -> f78d7d6
git worktree list          -> C:/Users/seela/Desktop/LIMS-New                                                    f78d7d6 [feature/trace-ui]
                              C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b 0a77e73 (detached HEAD)
git status --short         -> 186 lines (saved whole to scratchpad status_before.txt, outside the repo)
node.exe processes         -> none (Get-CimInstance returned nothing); netstat shows nothing on :5173
```

No dev server and no node process, so nothing runs from `LIMS-New-Backup`. Branch and HEAD as expected.

186 vs 88D2's 185: the 88D2 prompt and RESULT moved from `docs/` to `docs/completed/` (2 `??` lines out, 2 in,
net 0: `?? docs/completed/PHASE_88D2_PROMPT_EXTENSOMETER_RECORD_HEAD.md`, `?? docs/completed/PHASE_88D2_RESULT.md`),
plus this prompt file `?? docs/PHASE_88E_PROMPT_EXTENSOMETER_CERTIFICATE_PDF.md` (+1). The 88D2 `status_after.txt`
is not in this session's scratchpad, so the comparison is by these named lines, not by a file diff.

## 2. Baseline

`$since` = `docs\completed\PHASE_88D2_RESULT.md` LastWriteTime = 2026-12-02 14:08:03. The
`git ls-files -m -o --exclude-standard -- . ":(exclude)docs"` list filtered by `LastWriteTime -gt $since`:

```
(empty)
```

HEAD = f78d7d6 and the list is empty: suite not run at the start; baseline carried = **332 files / 6057 tests**,
0 failed, tsc exit 0 (88D2 RESULT line 8).

## 3. The gate (Task 1) — failing-first run

`npx.cmd vitest run src/services/__tests__/phase88eExtensometerCertificate.test.ts --reporter=dot`, before the script
and the TYPE block existed:

```
 FAIL  src/services/__tests__/phase88eExtensometerCertificate.test.ts [ src/services/__tests__/phase88eExtensometerCertificate.test.ts ]
Error: Cannot find module '../../../scripts/createExtensometerCertificatePdfTemplate' imported from 'C:/Users/seela/Desktop/LIMS-New/src/services/__tests__/phase88eExtensometerCertificate.test.ts'
 ❯ src/services/__tests__/phase88eExtensometerCertificate.test.ts:136:1
 Test Files  1 failed (1)
      Tests  no tests
```

Then, with the script and TYPE block: first run 39 passed / 2 failed — both were my test's errors, not the
script's (§12 items 2–3); after correcting the test: **43 passed (43)**.

## 4. Element rules are applied

`src/services/pdfTemplateRenderer.ts:269-270`:

```ts
const pages = templatePages
  .filter((page) => directionRuleMet(page.directionRule, preparedDataContext))
  .map((page) => ({ ...page, elements: visibleElements(page.elements || [], preparedDataContext) }));
```

Every page's elements go through `visibleElements` (`src/services/pdf-renderers/directionRule.ts:23-25`) before
planning and drawing. Proven in the render too: three ranges → End of Certificate on page 5 only; Ranges 1 + 3 →
pages 3 and 4 (test cases 2 and 3).

## 5. Task 2 — changed lines

`src/services/__tests__/fixtures/extensometerIso9513CertificateTemplate.ts` (untracked before and after):
- header comment :4-9 — was ":5 … (extensometerIso9513Template.ts, unchanged, including the 88C2 layout fields) …";
  now "(extensometerIso9513Template.ts, as Phase 88D2 left it: 26 record inputs, including the 88C2 layout fields)",
  plus two lines "Phase 88E (ruling E4) appends a seventh block, TYPE: "Contact" / "Non-contact" from the NC
  checkbox, for ISO 9513 12.1 c)."
- header comment S1 A (was :16-17 "CALF is a text record input and a text input has no REC_ name, so no report text
  can read it.") now "CALF was a text record input (a text input has no REC_ name, so no report text could read
  it); Phase 88D2 removed CALF from the template."
- TEXTS, one entry after REM (now :88): `['TYPE', 'Extensometer type', '{"Non-contact" if REC_NC == 1 else "Contact"}'],`
Nothing else in the file changed.

`src/services/__tests__/phase88dExtensometerTexts.test.ts` (`diff` before / after):

```
54c54
< const BLOCK_IDS = ['DIRN', 'GLT', 'ENV', 'CLS', 'COND', 'REM'];
> const BLOCK_IDS = ['DIRN', 'GLT', 'ENV', 'CLS', 'COND', 'REM', 'TYPE'];
89a90      (BLOCKS, after the REM entry, before its closing line)
>   ['TYPE', 'Extensometer type', '{"Non-contact" if REC_NC == 1 else "Contact"}'],
290a292    (CASE_A)
>   TYPE: 'Contact',
330a333    (case b, Range 2 map)
>       TYPE: 'Contact',
343a347    (case b, Range 3 map)
>       TYPE: 'Contact',
386c390
<     expect(cert.EXTENSOMETER_CERT_TEMPLATE.reportBlocks).toHaveLength(6);
>     expect(cert.EXTENSOMETER_CERT_TEMPLATE.reportBlocks).toHaveLength(7);
```

The prompt says "one added TYPE: 'Contact'" in "an expected sentence map compared with toEqual over all blocks".
There are three such maps (CASE_A and the two case-b maps); each got one line. Every other expectation spreads
`...CASE_A`. Run alone: **20 passed (20)**. Test titles that still say "six" were not changed (not in the allowed
lines).

## 6. Task 3 / 4 — the script and package.json

New `scripts/createExtensometerCertificatePdfTemplate.ts`, copied from 67G. Imports from other scripts:
`buildPdfTemplateDocument`, types `ScriptDb`, `ScriptDocSnapshot`, `ScriptOptions`, `ScriptOutcome`
(createCrossheadCertificatePdfTemplate.ts) and `LONG_DATE_FORMAT` (Rev.2 script) only.

`package.json`: line 25 got a trailing comma, line 26 added:
`"create:extensometer-certificate": "tsx scripts/createExtensometerCertificatePdfTemplate.ts"`. Nothing else
(`diff`: `25c25,26`). It parses (`JSON.parse` ok).

Layout choices (the prompt left them to me): page 1 rows as 67G with TYPE 326 (1 line), DIRN 341 (2 lines, 26),
COND 367, Location 382 (2 lines), details 414-462, ENV 477 (3 lines, height 40), Calibrated by 521, Approved by
block at x 28 from 546 to 648 (67G's block moved down 12). Page 2: method paragraph 152 (height 92), class label
252, class table 270-366 (x 43-553; "Class" one cell spanning both header rows, so no blank cell; 14 rules), the
footnote 372, Reference Standards 398 / table 414 (126 high). Pages 3-5: heading 116, CLS 138, GLT 154, table 176
(430 high, ends 606), notes 612 (8 pt, 52 high = 5 lines), REM 670 (56 high), End 734-748, footer 806.

## 7. Test results printed by the test

Reference Standards rows printed in case 1 (`[88E standards]`, ruling A):

```
Standard Name | Manufacturer | Calibrated Range | Serial Number | Due Date | Traceability
Thermo-Hygrometer | - | -20 to 70 °C | SMART1704050462A | December 4, 2026 | NIMT
Digital Indicator | Mitutoyo | 0-300 mm | DMN-SN-001 | December 16, 2026 | NIMT      (GL, per-record standard)
Digital Indicator | Mitutoyo | 0–300 mm | DMN-SN-001 | December 16, 2026 | NIMT      (row-standard device)
```

Results table with the real jsPDF + Sarabun (`computeRecordTableLayout` with renderRecordTable's parameters,
`renderRecordTable.ts:1160-1202`, as 67G):

```
ex-p3-results Range 1, 8 rows: colWidths [40.35,45.87,45.87,45.87,45.87,44.34,40.49,38.82,47.17,51.48,56.86,36] (sum 539.00), cellFontSize 8.141, headerFontSize 7.673, header cells wrapped []
ex-p3-results Range 1, 20 rows: colWidths [40.35,45.87,45.87,45.87,45.87,44.34,40.49,38.82,47.17,51.48,56.86,36] (sum 539.00), cellFontSize 8.141, headerFontSize 7.673, header cells wrapped []
ex-p4-results Range 2, 2 rows: colWidths [41.01,43.33,43.31,43.31,43.31,45.6,41.17,39.25,48.86,53.83,60.02,36] (sum 539.00), cellFontSize 8.608, headerFontSize 8.169, header cells wrapped ["Uncertainty-U"]
ex-p5-results Range 3, 3 rows: colWidths [40.35,45.87,45.87,45.87,45.87,44.34,40.49,38.82,47.17,51.48,56.86,36] (sum 539.00), cellFontSize 8.141, headerFontSize 7.673, header cells wrapped []
```

Range 1 (8 and 20 rows, what the prompt asks): every body and header text inside its column, nothing wraps.
Beyond the prompt I also laid out the narrow tables of 88D case b. **Range 2 (2 rows, nominal 10 and 40 mm): the
header "Uncertainty-U" measures 52.02236502477769 pt in a 52.022365024777685 pt column (1e-14 over), and the
renderer's own wrap rule (`wrapTextForCell`) puts it on two lines ("Uncertainty-" / "U").** Cause: existing
renderer behaviour. `shrinkFontToFit` (`renderRecordTable.ts:542-562`) sets the header font to
base × width / textWidth, so the widest header cell fits its column exactly and floating-point rounding can tip
it over. It is a wrap (the header row grows by one line), not an ellipsis and not the 6 pt floor; the prompt
forbids changing the renderer, so the test pins it (`wrappedHeaders` = ["Uncertainty-U"] for Range 2,
[] for the others) and the width check allows a 1e-9 pt tie.

## 8. Template as built

(printed from the template by scratch `print88e.ts`, outside the repo — not hand-copied)

```
name Extensometer ISO 9513 Certificate | scope calibrationRecords | A4 portrait | pages 5 | elements 186
page 1 (ex-page-1): 54 elements, page rule null
  sentence ex-p1-type: {"blockId":"TYPE","directionId":"R1"} at (150, 326) 417 x 14
  sentence ex-p1-direction: {"blockId":"DIRN"} at (150, 341) 417 x 26
  sentence ex-p1-condition: {"blockId":"COND","directionId":"R1"} at (150, 367) 417 x 14
  sentence ex-p1-environment: {"blockId":"ENV"} at (150, 477) 417 x 40
page 2 (ex-page-2): 69 elements, page rule null
page 3 (ex-page-3): 21 elements, page rule {"directionId":"R1","when":"performed"}
  sentence ex-p3-cls: {"blockId":"CLS","directionId":"R1"} at (28, 138) 539 x 14
  sentence ex-p3-glt: {"blockId":"GLT","directionId":"R1"} at (150, 154) 417 x 14
  sentence ex-p3-rem: {"blockId":"REM","directionId":"R1"} at (28, 670) 539 x 56
  element rule ex-p3-end: {"directionId":"R2","when":"notPerformed"} y 734
page 4 (ex-page-4): 21 elements, page rule {"directionId":"R2","when":"performed"}
  sentence ex-p4-cls: {"blockId":"CLS","directionId":"R2"} at (28, 138) 539 x 14
  sentence ex-p4-glt: {"blockId":"GLT","directionId":"R2"} at (150, 154) 417 x 14
  sentence ex-p4-rem: {"blockId":"REM","directionId":"R2"} at (28, 670) 539 x 56
  element rule ex-p4-end: {"directionId":"R3","when":"notPerformed"} y 734
page 5 (ex-page-5): 21 elements, page rule {"directionId":"R3","when":"performed"}
  sentence ex-p5-cls: {"blockId":"CLS","directionId":"R3"} at (28, 138) 539 x 14
  sentence ex-p5-glt: {"blockId":"GLT","directionId":"R3"} at (150, 154) 417 x 14
  sentence ex-p5-rem: {"blockId":"REM","directionId":"R3"} at (28, 670) 539 x 56
table ex-p3-results: x 28 y 176 539 x 430 sections ["M"] recorderTemplateId kgsg0mHaKaFoliqI3PiM
columns ["M_NOM","M_X","M_LI1","M_LI2","M_LI3","M_QAVG","M_DQ","M_QBP","M_ARES","M_K","M_REPU","M_CPT"]
header row 1: Nominal | Standard | Extensometer Reading li [colSpan 3] | Mean Rel. | Rel. Bias | Largest | Rel. | Coverage | Expanded | Point
header row 2: Length | Mean lt | Run 1 | Run 2 | Run 3 | Bias q | Spread | Bias qb | Resolution | Factor-k | Uncertainty-U | Class
header row 3: mm | mm | mm | mm | mm | % | % | µm | % | C.F. 95.45% | % | (empty)
number formats {"M_NOM":{"decimals":3},"M_X":{"decimals":5},"M_LI1":{"decimals":5},"M_LI2":{"decimals":5},"M_LI3":{"decimals":5},"M_QAVG":{"decimals":3},"M_DQ":{"decimals":3},"M_QBP":{"decimals":3},"M_ARES":{"decimals":0,"mode":"significant2"},"M_K":{"decimals":2},"M_REPU":{"decimals":0,"mode":"significant2"}}
import counts: Sections 1 | Columns 73 | Custom functions 6 | Summary fields 7 | Rounds 18 (labelled settings: 18) | Record inputs 26 | Directions 3 | Direction inputs 14 | report blocks DIRN "Direction", GLT "Gauge-length type", ENV "Environmental condition", CLS "Classification", COND "Condition of equipment", REM "Remark", TYPE "Extensometer type"
```

## 9. Final checks (one after another)

| Run | Result |
|---|---|
| new test alone | **Test Files 1 passed (1), Tests 43 passed (43)**, exit 0 |
| `phase88dExtensometerTexts.test.ts` alone | **Test Files 1 passed (1), Tests 20 passed (20)**, exit 0 |
| `npx.cmd vitest run --reporter=dot` (whole suite) | **Test Files 1 failed, 332 passed (333); Tests 1 failed, 6099 passed (6100)**, exit 1, duration 1109.76 s. Failing: `src/pages/__tests__/phase80i3cCorrection.test.tsx` > "80I3C a-c - Start a correction > a: with approve: …" — `Error: Test timed out in 30000ms.` (:428), plus 2 vitest unhandled errors `[vitest-worker]: Timeout calling "onTaskUpdate"` (machine under load). Run alone once: **Test Files 1 passed (1), Tests 15 passed (15)**, exit 0. Not changed. Full output: scratchpad `final_suite.txt`, `alone_80i3c.txt`. |
| scratch tsconfig type check (script + new test) | **exit 0**, no output; `--listFilesOnly` shows `createExtensometerCertificatePdfTemplate.ts`, `phase88eExtensometerCertificate.test.ts`, the two Crosshead scripts it imports and both Extensometer fixtures |
| `npx.cmd tsc --noEmit` | **exit 0**, no output |
| `npm.cmd run build` | **exit 0** (`✓ built in 43.73s`; the usual chunk-size warning only). `dist/` is git-ignored. |

Scratch tsconfig `C:\Users\seela\AppData\Local\Temp\claude\s\791774878694\scratchpad\tsconfig.phase88e.json`:
extends the project tsconfig, `"include": []`, `"exclude": []`, `"files"` = the new script, the new test,
`src/types/linebreak.d.ts` (as 67G).

## 10. git status before / after

Before: 186 lines (`status_before.txt`). After: 190 lines (`status_after.txt`). `Compare-Object` of the two lists:

```
 M package.json                                                     Task 4 (§6)
?? docs/PHASE_88E_RESULT.md                                         this report
?? scripts/createExtensometerCertificatePdfTemplate.ts              Task 3
?? src/services/__tests__/phase88eExtensometerCertificate.test.ts   Task 1
```

No line changed. Edited files that were already untracked (`??`), so their status lines did not change:
`src/services/__tests__/fixtures/extensometerIso9513CertificateTemplate.ts` (Task 2),
`src/services/__tests__/phase88dExtensometerTexts.test.ts` (Task 2), `docs/PHASE_88D2_STATUS.md` (the 88E cell).
Files newer than the prompt (2026-12-04 14:40:34): exactly those 7; `docs/PHASE_88D2_STATUS.md` was already
newer before this session (14:40:48, the planner's own write) and was edited here only for the 88E cell.
Line endings: LF in every new/edited file (0 CR bytes).

## 11. Owner steps (ภาษาไทย — ห้ามข้าม ทำตามลำดับ)

ห้ามรันสคริปต์ใดกับ Firestore ก่อนทำขั้น 1 เสร็จ ไม่ต้อง publish และไม่ต้องสร้าง record ทดสอบ

**1. ลบ draft เดิม**
Settings → Recorder Templates → แถว "Extensometer ISO 9513" (ต้องเป็น **draft**, id kgsg0mHaKaFoliqI3PiM) → Delete → OK.
ถ้าแถวนั้นไม่ใช่ draft (เช่น published หรือมี record แล้ว) ให้หยุดและแจ้ง planner — ห้ามลบ.

**2. นำเข้า template ใหม่ (มี block TYPE เพิ่ม)**
เปิด PowerShell ที่ `C:\Users\seela\Desktop\LIMS-New` ตั้งคีย์เหมือน 88D / 88D2 (ถ้าชื่อไฟล์ต่างไป ให้แก้เป็นชื่อจริง):
```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\seela\keys\scs-lims-service-account.json"
```
รอบแรกแบบรายงานอย่างเดียว ไม่เขียนอะไร. แทน `your.email@example.com` ด้วยอีเมลที่ใช้เข้า LIMS:
```powershell
npm.cmd run import:template -- --file src/services/__tests__/fixtures/extensometerIso9513CertificateTemplate.ts --export EXTENSOMETER_CERT_TEMPLATE --equipment-type "Extensometer" --by your.email@example.com
```
ต้องเห็นบรรทัดเหล่านี้ (อ่านจาก importRecorderTemplate.ts :275-287 และนับจาก fixture ด้วย scratch script §8):
```
Template:          Extensometer ISO 9513
Equipment type:    Extensometer (id qLKbhriSnZlvNAR2PrH9)
Status / version:  draft / 0
Sections:          1
Columns:           73
Custom functions:  6
Summary fields:    7
Rounds:            18 (labelled settings: 18)
Record inputs:     26
Directions:        3
Direction inputs:  14
Report only - nothing written. Add --apply to write.
```
(บรรทัด createdBy แสดง uid และอีเมลของคุณ. สคริปต์นำเข้า**ไม่พิมพ์**จำนวน report block จึงไม่มีบรรทัด 7 block —
ตรวจใน Chrome ที่ขั้น 4.) ถ้าตรงทุกบรรทัด ให้รันคำสั่งเดิมแต่เติม `--apply` ท้ายบรรทัด:
```powershell
npm.cmd run import:template -- --file src/services/__tests__/fixtures/extensometerIso9513CertificateTemplate.ts --export EXTENSOMETER_CERT_TEMPLATE --equipment-type "Extensometer" --by your.email@example.com --apply
```
ต้องจบด้วยบรรทัด `Written: recorderTemplates/<id ใหม่> (draft). Not published.` — จด id ใหม่ไว้.

**3. สร้าง PDF template ใบรับรอง**
ใน PowerShell เดิม (คีย์ยังตั้งอยู่) รอบแรกแบบรายงาน:
```powershell
npm.cmd run create:extensometer-certificate -- --recorder-template "Extensometer ISO 9513"
```
ต้องเห็น (id ในบรรทัดแรกคือ id ใหม่จากขั้น 2):
```
Recorder template: Extensometer ISO 9513 (id <id ใหม่จากขั้น 2>)
Ranges:            R1 "Range 1", R2 "Range 2", R3 "Range 3"
PDF template:      Extensometer ISO 9513 Certificate (scope calibrationRecords, A4 portrait)
Pages:             5
Elements:          186
  page 1: 54 elements, always - customer, equipment and calibration details, Calibrated by, Approved by
  page 2: 69 elements, always - methodology, classification criteria (ISO 9513 Table 2), reference standards
  page 3: 21 elements, only when Range 1 (R1) was performed - results (Range 1); End of Certificate when Range 2 (R2) was not performed
  page 4: 21 elements, only when Range 2 (R2) was performed - results (Range 2); End of Certificate when Range 3 (R3) was not performed
  page 5: 21 elements, only when Range 3 (R3) was performed - results (Range 3), End of Certificate
Report only - nothing written. Add --apply to write.
```
ถ้าตรง ให้รันคำสั่งเดิมเติม `--apply`:
```powershell
npm.cmd run create:extensometer-certificate -- --recorder-template "Extensometer ISO 9513" --apply
```
ต้องจบด้วยบรรทัด `Written: pdf_templates/<id>` (ถ้าหยุดด้วยข้อความ STOPPED ให้ส่งข้อความทั้งหมดให้ planner, ห้ามรันซ้ำแก้เอง).

**4. แจ้ง planner** ให้ตรวจหน้าจอใน Chrome: Recorder Templates → Extensometer draft มี report block 7 อัน รวม
"Extensometer type"; PDF Templates มี "Extensometer ISO 9513 Certificate" 5 หน้า. ไม่ publish, ไม่สร้าง record ทดสอบ
(ดูใบรับรองที่กรอกค่าจริงหลัง 88F เหมือน Crosshead 67G).

## 12. What in the prompt proved wrong or needed a note

1. STOP condition 5 hit (CAL-DMN-001 twice) — owner ruling A, §0.
2. Task 1 case 7 "non-ASCII characters only ±, ° and µ": the template itself holds only ± and µ (the ° is in the
   ENV sentence on the record, never in the template). My first test asserted all three are present and failed;
   corrected to "only these three may appear" plus "± and µ are present".
3. Header wrap with the fake font: the test's fake font (0.5 em per character) is wider than Sarabun, so in the
   narrow Range 2 table the header "Uncertainty-U" was drawn as two texts and my first slicing by
   `TABLE_HEADER.length` was off by one. Corrected: the header ends at its last (empty) cell and is compared
   joined. Range 1's header (case 1) is still compared cell for cell and does not wrap.
4. Real-font tie for "Uncertainty-U" in the Range 2 table, §7 (renderer behaviour, pinned, not changed).
5. Line anchors: all checked; one off — "Columns this certificate prints (base fixture :262-361)": the typed
   columns M_NOM / M_LI1-3 are at :237-244, the formulas :263-351, `EXTENSOMETER_COLUMNS` :353-361. The 67G test's
   "mocks :39-131" are :39-120 (imports :122-152). The 67G script's STATIC_TEXT ends at :219 (prompt :220).
6. Task 2 "one added TYPE: 'Contact'": three maps compare all blocks, each got one line (§5).
7. Open, not changed: ISO 9513 12.1 c) mounting position is typed in the record Remark (E4) — the REM box holds 4
   Latin lines; the 88D test titles still say "six blocks".

Status cell: `docs/PHASE_88D2_STATUS.md` row 88E last cell changed to `Built, awaiting planner verification`.
