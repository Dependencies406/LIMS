# Phase 54C3 — RESULT: STOPPED at the Task 1 gate

**Status: STOPPED 2026-10-21, before Task 2.** (Kept as the record of the gate; the re-run after the owner rulings writes `docs/PHASE_54C3_RESULT.md`.) No script, test or `package.json` line was written. The only
files changed are this RESULT and the 54C3 row of `docs/PHASE_54_STATUS.md`. Four gate answers hit the
prompt's STOP rules (§2). Each needs an owner ruling (§3) before the build can start.

---

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

| Check | Result |
|---|---|
| `git branch` | `* feature/trace-ui` (also: feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git worktree list` | one worktree: `C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]` |
| `git status` | 364 entries before (modified + untracked, the uncommitted work of earlier phases); expected |
| node processes | `npm run dev` (PID 22540) and vite `C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (PID 23832); the rest are the PDF-viewer MCP server under `C:\Users\seela\AppData\Local\npm-cache\_npx\…`. **Nothing runs from `LIMS-New-Backup`** (that folder exists inside the project, no process uses it) |
| Baseline `npm.cmd test` | **225 files / 3849 tests, all passed** (as 54C2 RESULT) |
| Baseline `npx.cmd tsc --noEmit` | exit 0 |
| After | Only two Markdown files changed, so the suite and tsc were not run again (no code changed). Temporary tsconfig check: not done (no script or test exists) |

`git status` after: the same 364 entries, plus `?? docs/PHASE_54C3_RESULT.md`; `docs/PHASE_54_STATUS.md` was
already untracked (`??`) and stays so.

---

## 2. Task 1 — gate answers

Files read beyond the prompt's list, and why: `src/services/pdf-renderers/renderRecordTable.ts` (how a cell,
a null and a header unit print; minimum row height), `renderStandardsTable.ts` (the data-record fit rule),
`pdfTemplateRenderer.ts` (page filter, normalizePdfText), `pdfDataResolver.ts` (missing data, page.counter),
`recordTemplatePrintService.ts` (print context), `recordingGridDocument.ts` and `referenceStandardVariables.ts`
(what a standard cell holds), `calibrationRecordService.ts`, `RecordEntryPage.tsx`, `RecordInputsBlock.tsx`
(INS storage), `certificateTextSource.ts`, `types/index.ts` (remark, snapshot). The fixed xlsm itself was
read with openpyxl for cached values and number formats (the cell dump predates the fixes). Sarabun's cmap
was read from `public/fonts/*.ttf`.

### a. MAPPING — every Excel cell of the page plan → its LIMS source

Rev.3 columns: `forceIso7500Template.ts:163-212` (+ Rev.2 helpers) and `forceIso7500Rev3Template.ts:45-59`;
blocks: `forceIso7500Rev3Template.ts:88-108`. "as recorded" = no `columnNumberFormat` (`formatColumnValueForDisplay`,
`recordingGridDocument.ts:428-438`: typed numbers print `String(value)`).

**RawData (one direction)**

| Excel | What | LIMS source | Decimals | Note |
|---|---|---|---|---|
| A1:N2 | job-info rows | `record.contextSnapshot.job.jobId`, `.item.calibrationDate`, `.item.name`, `.item.manufacturer`, `.item.model`, `.item.serialNumber`, `.item.assetTag`, `.item.accessories`, `.job.assignedStaffName`, `.item.calibrationDate`, `record.reviewerSignature.signerName` / `.signedDate` + image `record.reviewerSignature` | dates DD/MM/YYYY | deliberate differences |
| B4:B9 | INS1–INS6 | `record.recordInputs.INS1` … `INS6` + `booleanText` | — | |
| C4:C9 | inspection texts | static (= `FORCE_RECORD_INPUTS[0..5].label`, `forceIso7500Template.ts:28-64`, byte-equal to the Excel C4:C9) | — | |
| A11/C11 | Condition of Machine | static "Normal" | — | owner decision |
| H4, H5:N11 | standards | `standards-table`, `columnsLayout: 'dataRecord'` | — | |
| B13 | direction | static per page ("Tension"/"Compression"; the page has its direction rule) | — | |
| D13 | UUC-Unit (Input) | block **DUNIT** | — | UUC readings are typed in the reporting unit: `M_Q1 = (M_U1 − M_F1)/M_F1` with F in the reporting unit (`forceIso7500Template.ts:178,182`) |
| F13 | STD-Unit (Output) | block **DUNIT** | — | STD-Force is converted to the reporting unit (`… * STD_TO_N / REPORT_TO_N`, `:178`); the Excel converts to F13 (E16 formula) |
| H13 | Resolution, r | block **DRES** | — | deliberate "0.01 N" |
| A | Cal. Point | `M_PT` | as recorded | |
| **B** | **Standard** | `M_STD` | — | **STOP 1: prints the raw key, see below** |
| C, F, I, L | UUC-Run-1/2/3/3′ | `M_U1`, `M_U2`, `M_U3`, `M_U3R` | as recorded | |
| D, G, J, M | STD-Run (mV/V) | `M_S1`, `M_S2`, `M_S3`, `M_S3R` | 5 | |
| E, H, K, N | STD-Force | `M_F1`, `M_F2`, `M_F3`, `M_F3R` | 5 | |
| C15/F15/I15/L15 | Start Temp. | blocks **DTS1–DTS4** | — | |
| A36 | residual "0" | static "0" | — | |
| **B36** | **residual row's standard** | **none** | — | **STOP 1** |
| C36/F36/I36 | residual zeros | blocks **DZ1–DZ3** | — | |
| D36/E36/…, L36:N36 | std side, Run 3′ group | static "-" | — | deliberate |
| C37/F37/I37/L37 | End Temp. | blocks **DTE1–DTE4** | — | |
| A64 | Note/Remark | `record.directions.<id>.remark` (50D3) | — | **STOP 4: absent when blank** |

**RelErr (one direction)**

| Excel | What | LIMS source | Decimals |
|---|---|---|---|
| A4:D11, A13:F18, A19 | Tables 1, 2, note | static (D9, D10, D11, A19 corrected) | — |
| B21 | direction | static per page | — |
| A | Cal. Point | `M_PT` | as recorded |
| B / E / H | F1/F2/F3 (UUC) | `M_U1` / `M_U2` / `M_U3` | 5 |
| C / F / I | F1/F2/F3 (STD) | `M_F1` / `M_F2` / `M_F3` | 5 |
| D / G / J | q1/q2/q3 | `M_Q1` / `M_Q2` / `M_Q3` | 3 |
| K / L | q (mean) / b | `M_QM` / `M_B` | 3 |
| M | F′ (Rev.) | `M_F3R` | 5 |
| N / O | v / a | `M_V` / `M_A` | 3 |
| P | Point Class | `M_CLS` | as computed |
| row 23 | unit row | static, "{DIR_UNIT}" for "N" | — |
| A44, B44/E44/H44, K44, P44 | residual row | static "0 (residual)"; **DZ1–DZ3**; **DF0**; **DF0CLS**; "-" elsewhere | — |
| A46:H46 | Zero Error Check | static labels; **DFN**, **DF0**, **DF0CLS** | — |
| A48:D51 | Range Summary | static (direction name); **DWORST**, **DF0CLS**, **DOVERALL** | — |

**UncBudget (one direction)**

| Excel | LIMS | Decimals |
|---|---|---|
| A4 / C4:D4 / E4 / F4:G4 / H4:I4 | static direction; "F_N" + **DFN**; **DUNIT**; "Resolution, r" + **DRES**; "ΔT_max" + **DDT** | — |
| A Cal. Point | `M_PT` | as recorded |
| **B Standard Used** | `M_STD` | **STOP 1** |
| C, D, E, F | `M_Q1`, `M_Q2`, `M_Q3`, `M_QM` | 5 |
| G, H, I | `M_SQ`, `M_HREP`, `M_UREP` | 5 |
| J, K, L, M, N | `M_AZ`, `M_AF`, `M_ERES`, `M_MRES`, `M_URES` | 5 |
| O, P, Q | `M_UCERT` (as recorded: 0.13 → "0.13" as the Excel text), `M_PCAL`, `M_UCAL` | –, 5, 5 |
| R, S | `M_TDRIFT`, `M_STEMP` | 5 |
| — right page — T, U, V, W | `M_UTEMP`, `M_DSTD` (as recorded), `M_VDRIFT`, `M_UDRIFT` | 5, –, 5, 5 |
| X, Y, Z, AA, AB | `M_LIN` (as recorded), `M_YLIN`, `M_ULIN`, `M_USTD`, `M_UC` | –, 5, 5, 5, 5 |
| AC ν_eff | `M_NU` | 2, scientific — **STOP 3: ν has no glyph** |
| AD, AE, AF, AG | `M_K`, `M_U`, `M_CMC`, `M_REPU` | 2, 5, 5, 2 |
| row 6 units | static ("{DIR_UNIT}" for "N") | — |

**STOP 1 — the Standard column has no printable source.** A record row holds the standard as a composite key
`<equipmentId>::<equationId>` (`referenceStandardVariables.ts:222-227`). The live equation id is a Firestore
auto-id (`conversionEquationService.ts:110-115`). The on-screen grid swaps the key for its label
(`recordingGridDocument.ts:675-676`). The PDF record table does not: `formatRecordValueForPdf` prints any
string as it is (`renderRecordTable.ts:237, 281`), and both the draw and measure passes call it
(`renderRecordTable.ts:940, 1183`, `pdfTemplateRenderer.ts:1418`). RawData B and UncBudget B would print e.g.
`CAL-FRC-003::Xk3…` where the Excel prints `CAL-FRC-003 - Tensile 2-20 kN`. The residual row's standard (RawData
B36 = B17) has no source at all, because no text key reaches row 0's standard label. Fixing it needs a renderer
change, which the prompt forbids.

**Zero row, Run 3′ (difference, not in the list).** The xlsm shows RawData L16, M16, N16 and RelErr M24
**blank**. LIMS prints `M_U3R` null → "" and `M_S3R` null → "" (`renderRecordTable.ts:237`), which match, but
`M_F3R` is `"-"` on the zero row (`forceIso7500Template.ts:181`). So RawData N16 and RelErr M24 print "-" where
the Excel is blank. The 49I fixture rule ("null or '-' means Excel shows a dash or blank, so the app must give
'-'", `forceIso7500Excel.ts:5-7`) covers the value but not the printed text. Small; listed for a ruling.

### b. INSPECTION — `false` or left out?

**Both happen.** A box the technician ticks and then unticks is stored as `false`
(`RecordInputsBlock.tsx:47-49` sends `e.target.checked`; `RecordEntryPage.tsx:740-741` writes it). A box never
touched is **absent**: a new record starts with `recordInputs: {}` (`calibrationRecordService.ts:1480`). Commit
refuses any must-be-ticked box that is not `=== true` (`calibrationRecordService.ts:886-889`), so a committed
record always holds all six as `true`. On a Draft preview, an untouched INS box is absent and takes the
missing-data path, not "Abnormal" (as 54C1 §8 warned). Report only; nothing changes in this phase.

### c. SPACE — **STOP 2: RawData and RelErr cannot hold 20 points on one page**

Fixed by the code: a record-table data row is at least **18 pt** at any font size up to 8 pt
(`minRowHeight = 18`, `cellPadding = 4`: `renderRecordTable.ts:1087-1088`, `pdfTemplateRenderer.ts:1340-1341`;
one line at 7 pt = max(8.4, 9) + 8 = 17 → 18, `pdfTextLayoutService.ts:65-70`). **20 points = 360 pt**, whatever
the font. Landscape A4 measures 841.89 × 595.28 pt in jsPDF.

Measured with the real jsPDF and real Sarabun (scratch script outside the project):

| Item | Measured |
|---|---|
| line height 7 pt | Latin 9, Thai 10.15 |
| INS1–INS6 texts at 7 pt | 287–321 pt wide (one line each in a ≥ 330 pt box) |
| data-record standards table, golden 3 standards, shrink to 6 pt | **min height 154 pt at 802 pt wide**; 210 at 470–560; 266 at 400. Smallest size reached 6 pt (the equation cells need 3+ lines) |
| RawData header labels, 7 pt bold | up to 60.2 pt ("STD-Run-3′ (mV/V)") > the 54 pt columns 14 columns leave → 2 lines → 26 pt |
| UncBudget labels, 7 pt bold | up to 59.9 pt ("Cal. Uncert. (Cert.)") |
| RelErr Table 1 Meaning, 7 pt | D9 447 pt, D10 371 pt (one line each when the Meaning column is ≥ 450 pt) |

The tightest possible layout, all at 7 pt with no gaps: company header 20 pt, job-info rows 30 pt (Accessory
2 lines), footer 10 pt. That leaves **510 pt** of body (y 70–580).

| Page | Needs with 20 points (pt) | Fits? | Most points that fit |
|---|---|---|---|
| RawData | top part 244 (inspection 8 Thai lines 81 + title 9 + standards 154, stacked; side by side needs 275) + direction line 9 + Start Temp 9 + table 26 + 360 + residual 9 + End Temp 9 + Note/Remark 9 = **675** | **no, 165 over** | **10** (the golden 10 rows just fit) |
| RelErr | top part 81 (Tables 1 and 2 side by side + A19) + direction 9 + table 18 + 18 + 360 + residual 9 + zero check 18 + range summary 36 = **549** | **no, 39 over** | **17** |
| UncBudget left / right | direction 9 + labels 35 (allowing 3 lines in 42 pt columns) + units 18 + 360 = **422** | yes, 88 spare | 20 |

The page sums use the measured widths and line heights above; the gaps between blocks are taken as 0, so a
real layout needs more, not less.

A smaller minimum row (a renderer change) would not rescue RawData on its own: at 12 pt rows it still needs
about 555 pt, because the standards table and the inspection block take 244 pt.

### d. UNITS IN HEADERS — yes, inside the label

A header cell replaces every `{DIR_UNIT}` inside its text, not only a whole cell:
`String(cell.text).split('{DIR_UNIT}').join(unit)` (`renderRecordTable.ts:757`). So `"UUC-Run-1({DIR_UNIT})"`
prints `UUC-Run-1(kN)`. No unit row is needed for RawData. RelErr and UncBudget keep their own unit rows (Excel
rows 23 and 6).

### e. GLYPHS — **STOP 3: ν (U+03BD) is not in Sarabun**

Sarabun-Regular and Sarabun-Bold (725 code points each) were checked by reading the cmap, and cross-checked
with jsPDF's own map (ν: no glyph id, the same as ₙ):

| Character | In Sarabun |
|---|---|
| → ° Δ √ ′ − × — – ± and the 39 distinct Thai code points of INS1–INS6 | yes |
| ₙ ᵢ | no (standing rule: print n / i, `pdfTemplateRenderer.ts:812-813`) |
| ℃ | no, but normalizePdfText prints it as "°C" (`pdfTemplateRenderer.ts:807`) |
| **ν (UncBudget AC5 "ν_eff")** | **no** |

### f. Print context — confirmed

A data record prints through the same `prepareRecordDataContext` as the certificate: `company.{logo, address,
phone, website}` (`recordTemplatePrintService.ts:115-126`). `page.counter` resolves to "Page x of y"
(`pdfDataResolver.ts:160-163`). Pages whose direction rule is not met are dropped before planning and counting
(`pdfTemplateRenderer.ts:263-268`). The record keys in the facts exist as stated. The exception is the free
remark: **STOP 4** below.

**STOP 4 — the free Remark has no key when it is blank.** `record.directions.<id>.remark` is stored only when
the text is not blank (`types/index.ts:1300-1307`). A text element on an absent key is reported as missing data
(`pdfDataResolver.ts:572-597`; only signature keys are exempt, `:45-48`). So every record without a free remark
would open the print with a missing-data warning (with Continue, the Note/Remark prints "N/A"). The golden
record of Task 3.1 (`missingData []`) would only pass if it had a free remark.

---

## 3. What the owner needs to rule (my recommendation first in each)

1. **Standard column (STOP 1).**
   - **(A, recommended)** A small code phase before 54C3: a record table's `standard` column prints the
     record's frozen label, `<equipmentCode> - <equation name>` (= the Excel's "CAL-FRC-003 - Tensile 2-20 kN"),
     the way the grid already does. The RawData residual row's standard would then print "-" (a deliberate
     difference), or the same code phase adds a key for it.
   - (B) Leave "Standard" / "Standard Used" out of the RawData and UncBudget tables (deliberate difference).
     The per-point load cell is then not on the record PDF.
2. **20 points (STOP 2).**
   - **(A, recommended)** Print the repeated top parts once, on their own pages: a RawData front page
     (Preliminary inspection + Usage Standard Reference) and a RelErr front page (Tables 1 and 2 + A19 note).
     That makes 10 pages (6 for one direction), every point stays on its direction's page, and there is no code
     change. The Excel repeats these blocks on every page instead.
   - (B) Keep the 8-page plan and let RawData (more than 10 points) and RelErr (more than 17) continue on a
     second sheet (the renderer's overflow sub-page). The page count then varies, and what repeats on the
     continuation sheet must be checked first.
3. **ν_eff (STOP 3).**
   - **(A, recommended)** Type the header as "v_eff", like the standing ₙ → n rule, and list it as a deliberate
     difference.
   - (B) A code change mapping ν in normalizePdfText.
4. **Free Remark (STOP 4).**
   - **(A, recommended)** In the code phase of 1A: a blank `record.directions.<id>.remark` is not missing data
     (prints nothing), as signature keys already are.
   - (B) A Rev.4 recorder block `DREM = {REMARK}`. A frozen "" is not missing (`certificateTextSource.ts:42-45`),
     but this needs another import, archive and publish.
   - (C) Accept the warning and press Continue.
5. **Zero row, Run 3′** (RawData N16, RelErr M24 print "-" where the Excel is blank). **Recommended:** accept it
   as a deliberate difference (the 49I "blank = dash" rule).
6. **Layout question (not a STOP).** A record table's header must sit at the top of the table, and its cells
   are static text only. So the Start Temp. row (Excel row 15, under the labels) can only go directly **above**
   the table, not between the labels and the first point. Recommended: accept it.

---

## 4. What in the prompt proved wrong

- **"each direction's free Remark (50D3) key"**: the key exists only when the remark is not blank (STOP 4).
- **"the standard per row (B)" has a source**: the row holds a key, not the printable label (STOP 1). The
  residual row's "the standard" has no source at all.
- **"20 calibration points … fit"**: they do not fit on RawData or RelErr (STOP 2). The data-row minimum is
  18 pt, not the "at least 19 pt" of 50H2 (19 pt was at 9 pt font; it is 18 at 7–8 pt).
- **ν** is not in Sarabun (STOP 3). The prompt listed it among the characters to check.
- Minor: RawData "row 14 labels" includes "Cal. Point": in the xlsm, A14 is empty and "Cal. Point(kN)" is in
  A15, the Start Temp. row. RelErr F46 and D49–D51 formats are `0.000;\-0.000;0.000;@` and `0.0;;;@`
  (equivalent for these values).
- Facts confirmed as written: the page plan's page order and rules, the scope, the print context, the
  `{DIR_UNIT}` mechanism, the display options, the xlsm values D4 50, I4 0.4, G4 "0.01 N", K44 0.06 → "0.060",
  P44 1, O7/U7/X7 text "0.13"/"0.13"/"0.02", and the corrected-text cells D9/D10/D11/A19 (old text still in the
  xlsm, as expected).

---

## 5. Files changed

| File | Change |
|---|---|
| `docs/PHASE_54C3_RESULT.md` | new (this file) |
| `docs/PHASE_54_STATUS.md` | the 54C3 row only |

Not written (Task 2 never started): `scripts/createForceDataRecordPdfTemplate.ts`,
`src/services/__tests__/phase54c3ForceDataRecordPdfTemplate.test.ts`, the `package.json` line. No app file,
fixture, recorder template or existing test was touched. Nothing was run against Firestore.

---

## 6. สรุปสำหรับเจ้าของ (ภาษาไทย)

งาน 54C3 หยุดที่ขั้นตรวจสอบ (Task 1) ยังไม่ได้สร้างสคริปต์หรือเทมเพลตใด ๆ พบ 4 เรื่องที่ต้องให้เจ้าของตัดสินใจก่อน:

1. **คอลัมน์ Standard / Standard Used**: ตารางใน PDF จะพิมพ์รหัสภายในของ standard (เช่น `CAL-FRC-003::Xk3…`)
   ไม่ใช่ชื่อแบบ Excel "CAL-FRC-003 - Tensile 2-20 kN" ต้องแก้โค้ดตัววาดตาราง (แนะนำ ทำเป็นเฟสโค้ดเล็ก ๆ ก่อน)
   หรือจะตัดคอลัมน์นี้ออกจาก PDF
2. **20 จุดไม่พอหน้า**: หน้า RawData ใส่ได้สูงสุด 10 จุด และหน้า RelErr ได้ 17 จุด
   เพราะส่วนตรวจสภาพเครื่องกับตาราง standard (และตาราง 1-2 ของ RelErr) ใช้พื้นที่มาก
   แนะนำ ย้ายส่วนที่ซ้ำทุกหน้านี้ไปไว้หน้าแรกของแต่ละชีทหน้าเดียว (รวม 10 หน้า หรือ 6 หน้าถ้าทำทิศทางเดียว)
   หรือจะให้ตารางล้นไปหน้าถัดไป
3. **ตัวอักษร ν ใน "ν_eff" ไม่มีในฟอนต์ Sarabun**: แนะนำพิมพ์เป็น "v_eff" แบบเดียวกับ ₙ → n
4. **Note/Remark**: ถ้าช่างไม่ได้พิมพ์ Remark ระบบจะเตือนว่า "ข้อมูลขาด" ทุกครั้งที่พิมพ์
   แนะนำ แก้ในเฟสโค้ดเดียวกับข้อ 1 ให้ Remark ว่างไม่ถือว่าขาด

เรื่องเล็ก: แถวจุด 0 ช่อง Run 3′ พิมพ์ "-" แทนช่องว่างแบบ Excel (แนะนำยอมรับ) และแถว Start Temp. อยู่เหนือหัวตาราง
ไม่ใช่ใต้หัวตาราง (แนะนำยอมรับ)
