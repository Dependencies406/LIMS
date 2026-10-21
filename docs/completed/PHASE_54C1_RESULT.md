# Phase 54C1 — Result: PDF display options for the data record

Number format per record-table column, words for a tick box, and a RawData layout for the Reference
Standards table. **Built 2026-10-21** after one gate STOP and four owner rulings (§2). Uncommitted,
undeployed (hosting only; no rules change).

---

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

| Check | Result |
|---|---|
| `git branch` | `feature/trace-ui` (expected) |
| `git worktree list` | one worktree: `C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]` |
| `git status` | 351 entries, all from earlier uncommitted phases |
| node processes | 4, all `@modelcontextprotocol/server-pdf` (the PDF viewer MCP server); **no dev server**, nothing from `LIMS-New-Backup` |
| Baseline `npm.cmd test` | **218 files / 3748 tests, all green** |
| Baseline `npx.cmd tsc --noEmit` | **exit 0** |

All edits went to `C:\Users\seela\Desktop\LIMS-New` on `feature/trace-ui`.

---

## 2. Task 1 — Gate answers, and the STOP

### a. Anchors and file sizes
Every anchor matched, and every file size was exactly the prompt's (types.ts 29,818; renderRecordTable.ts
58,514, CRLF; pdfTemplateRenderer.ts 162,504; renderStandardsTable.ts 7,328; ElementPropertiesPanel.tsx
147,175). `types/index.ts` :1271, :1350, :1370, :1498, `pdfDataResolver.isEmpty` :521-528 and
`textFunctions.fixed()` :345-355 are all where the prompt says. One path was off: only
`phase51RenameColumnMaps.test.ts` is in `src/services/__tests__`. The other Phase 51 tests are in
`src/services/pdf-renderers/__tests__/` and `src/modules/pdf-template-builder/components/__tests__/`.

### b. Callers of `formatRecordValueForPdf`
In production code there are only the four known sites, with no other caller. **But `renderRecordTable.ts:904` is inside
`computeRecordTableLayout(params)`, which receives column plans, not the element**, so the prompt's "the
element is in reach at all four sites" is wrong for that one. Tests call the function with 2–3 arguments;
the new 4th parameter is optional, so they stay as they are.

### c. Rounding (run with tsx)
`roundHalfAwayFromZero(2.675, 2) = 2.68`, `(-2.675, 2) = -2.68` and `(0.0005, 3) = 0.001`, so all three
pass. Also seen: `(-0.0001, 2)` returns **−0**, so `excelFixedText` must not print "-0.00" (it doesn't, §5.1).

### d. Tests that render a standards table or a boolean text element
Standards table: `phase50eStandardsTable`, `phase50eStandardsTableRender`, `phase51StandardsUsedLines`,
`phase50eStandardsTableBuilder`, `phase50eAddPanelItems`, `phase50h2aCertificateFont`,
`phase50h2ForceCertificatePdfTemplate`. No test renders a boolean text element through the PDF renderer
(`JobModalCertificateNumberGenerateControl` only shows "Yes" on screen). No test sets `booleanText`,
`columnsLayout` or `columnNumberFormat`.
**Conflict:** `phase50eStandardsTableBuilder.test.tsx:132` asserts `screen.queryByText(/Columns/)` is
null on the Reference Standards panel, so the prompt's **"Columns"** select would fail it.

### e. First performed direction and its reporting unit
No helper exists. The rule is written inline in `certificateTextSource.ts:49-50`: walk the **pinned template's**
directions in order and keep those for which `Object.hasOwn(record.directions, id)`; "performed" has the same
meaning in `directionRule.ts:19`. `recordTableReportUnit` (renderRecordTable.ts) reads one *named* direction,
not the first performed one. The prompt's signature `dataRecordStandardsTableCells(record, formatDate)`
cannot see the template order.

### Also found: "→" in Helvetica
jsPDF's standard Helvetica writes "a→b" as `a!` plus a stray byte (checked in the PDF output). Sarabun has
U+2192 (checked in its cmap), and `pdfFontManager.ts:142` uses Sarabun whenever an element asks for it by
name. So "→" prints correctly only when the standards element's font is Sarabun.

### Owner rulings (2026-10-21)
1. Label the Reference Standards select **"Column layout"** (not "Columns"), so the old test stays green
   unedited.
2. With no reporting unit known, a real output unit prints **"kN → -"**.
3. Keep "→". **54C3 must set `font: 'Sarabun'`** on the data-record standards table.
4. Both plumbing changes approved: the number-format entry rides on the column plan (like Phase 51's
   `align`), and `dataRecordStandardsTableCells` takes an optional 3rd argument, `recordTemplate`.

---

## 3. Files changed (only the allowed ones)

| File | Lines (after) | What |
|---|---|---|
| `src/modules/pdf-template-builder/types.ts` | 115-121, 357-366, 501-507, 559-566 | `TextElement.booleanText`; `RecordTableColumnNumberFormat`; `RecordTableElement.columnNumberFormat`; `StandardsTableElement.columnsLayout` |
| `src/services/pdf-renderers/excelNumberText.ts` (new, 70 lines) | all | `excelFixedText`, `excelScientificText`; imports only numeric.ts |
| `src/services/pdf-renderers/renderRecordTable.ts` (CRLF kept: 1338 lines, 1338 CR) | 4, 13, 22-27, 73-84, 114, 120, 223-229, 235, 272-277, 944, 1187, 1318 | plan field `numberFormat` (key absent when the element has none); entry lookup + validity check; 4th parameter of `formatRecordValueForPdf`; the three call sites pass `col.numberFormat` |
| `src/services/pdfTemplateRenderer.ts` | 81-87, 950-953, 1422 | `hasBooleanText`; the boolean branch prints the words before the checkbox test; measure site passes `col.numberFormat` |
| `src/services/pdf-renderers/renderStandardsTable.ts` | 20-24, 29-32, 96-367, 441-446 | the 'dataRecord' headers / percents / cells / wrapped drawing; one early branch in `renderStandardsTable`. The certificate code is untouched |
| `src/services/templateIdRename.ts` | 520-521, 567-568 | `'columnNumberFormat'` in the field union and the per-column maps loop |
| `src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx` | 7, 1702-1725, 2004-2029, 2717-2732 | Decimals + E per printed column; "Column layout" select |
| `src/modules/pdf-template-builder/components/PdfTemplateBuilderCanvas.tsx` | 7, 12-13, 93-126, 789 | preview takes `columnsLayout` |

No other file under `src/`, and nothing in `firestore.rules` or `package.json`. **No existing test was edited.**

---

## 4. What each option does

**Number format per column.** `columnNumberFormat: { [key]: { decimals, scientific? } }`, keyed like `columns`.
The entry takes effect only when the value to print is a **finite number after conversion**, and only when
`decimals` is an integer 0–10. Then the cell prints `excelFixedText` / `excelScientificText`, followed by any
" [!]" marker. Text (e.g. a formula's "-"), null, NaN, and an invalid or missing entry all take exactly
today's path. Draw and measure read the same `col.numberFormat`.

**Tick-box words.** `booleanText: { true, false }`, both strings. A true/false value prints those words in a
box of any size and never draws the checkbox. If the field is absent or malformed, today's behaviour holds:
a box of 18 pt or less gets the checkbox, otherwise "Yes" / "No". The 54C3 script sets it; there is no builder control.

**RawData standards layout.** `columnsLayout: 'dataRecord'` uses the columns Standard ID 13 | Name / Serial
No. / Capacity 18 | Conversion Equation Coefficient (Input→Output Unit) 43 | Unit Conversion Used 13 | Due
Date (Next Cal.) 13. There is one row per `certificateStandardsList` line, refused above six exactly as
the certificate is.
- Thermometer (line 0 when the record has one): equation `n/a`, conversion `None`.
- Force device: its snapshots in equation-id order, each written as `<name>: y=c0 + c1x + c2x^2 …` with
  every coefficient in `0.000E+00` form, joined by "; ". ` (<input>→<output>)` comes from the first snapshot.
- Unit Conversion Used compares the first snapshot's output unit with the reporting unit of the first
  performed direction (template order). If that direction has no unit it uses the record's `reportUnit`, and
  with neither it prints `<unit> → -`.
- Row height is height ÷ 7. **Each cell finds its own size:** it wraps at the element's size and shrinks in
  0.5 pt steps to 6 pt until its lines fit the row; only then is it clipped (from the top).

---

## 5. Tests

- Final `npm.cmd test`: **224 files / 3818 tests, all green** (3748 + 70 new).
- Final `npx.cmd tsc --noEmit`: **exit 0**.

### 5.1 `src/services/pdf-renderers/__tests__/phase54c1ExcelNumberText.test.ts`: 18 tests
All 13 of the prompt's values, each exact. Also covered: padding, no comma (11619.88843, 1234568), −0 and
−0.4 → no sign, NaN/Infinity → String(), both golden coefficient sets, a halfway mantissa (1.13E-07,
−1.13E-07) and a three-digit exponent (3E+123).

### 5.2 `src/services/pdf-renderers/__tests__/phase54c1RecordTableNumberFormat.test.ts`: 19 tests
- Fixed override (1.99962, 0.019, 2.67500) next to columns left on the recorder format.
- Scientific v_eff (1.16E+04, 1.00E+06); 2.675 / −2.675 → 2.68 / −2.68.
- "-", "PASS" and null print unchanged; the plan carries the key only when the element has one.
- Conversion before rounding: live rule 0.0123456 → "1.235", frozen snapshot → "1.235", failed conversion
  → "0.012 [!]".
- Seven invalid entries (11, −1, 1.5, NaN, "3", {}, null) and an empty map draw call-for-call as no map.
- A 10-decimal scientific override that wraps: measured header and row heights equal the drawn ones, and
  are taller than without the override.

### 5.3 `src/services/__tests__/phase54c1RenameNumberFormat.test.ts`: 3 tests
A column rename moves the key and lists `columnNumberFormat` as a change next to `columnAlign`. A section
rename moves every key. A map without the renamed key is untouched and not listed.

### 5.4 `src/services/__tests__/phase54c1BooleanText.test.ts`: 6 tests
- "Normal" / "Abnormal" in a 60 pt box and in an 18 × 18 box, with no checkbox drawn (spy on
  `drawCheckbox`); a non-boolean value is untouched.
- Without the field: "Yes" / "No", and a checkbox in a small box. A `booleanText` missing one word is ignored.

### 5.5 `src/services/pdf-renderers/__tests__/phase54c1StandardsDataRecord.test.ts`: 15 tests
- The golden rows exactly:
  `CAL-TMP-001 | Thermo-Hygrometer / S/N SMART1704050462A / -20 to 70 ℃ | n/a | None | 04/12/2026`,
  `CAL-FRC-003 | Standard Load Cell / S/N 66841 / 2–20 kN | Tensile 2-20 kN: y=0.000E+00 + -9.984E+00x + -1.670E-03x^2 + -1.310E-03x^3 (mV/V→kN) | None | 16/12/2026`,
  and CAL-FRC-004 with `y=0.000E+00 + -1.250E+02x + -1.365E-03x^2 + 1.381E-02x^3`.
- A two-equation device; a pre-49H snapshot; "-" for missing parts; the refusal above six.
- `kgF → kN`; first performed direction in template order; record `reportUnit` with no template;
  `kgF → -`; blank or "-" unit → None.
- Drawing: RawData widths and row height. **On the real jsPDF**, 770 pt wide at 9 pt, the two-equation cell
  wraps onto several lines, every line is at 9 pt and fits 43% − 6 pt, the lines rejoin to the full text,
  no line ends in "E-"/"E+", and `clip` is never called.
- A single word wider than its cell is broken, with nothing lost. At 70 pt high, cells shrink to 6 pt and
  are clipped.
- `'certificate'` draws call-for-call the same as the field absent, and its texts equal the certificate
  cells.

### 5.6 `src/modules/pdf-template-builder/components/__tests__/phase54c1BuilderControls.test.tsx`: 9 tests
- Decimals / E appear beside checked columns only, with Auto (blank) as the default and E disabled.
- Decimals writes the map, blank removes the entry, and an emptied map is saved as `undefined`; decimals
  are clamped to 0–10.
- E writes and clears `scientific`, and changing decimals keeps E.
- "Column layout" offers Certificate / Data record (RawData); Certificate writes `undefined`.
- The canvas shows the five RawData headers at 13/18/43/13/13 %, and the certificate headers when the field
  is absent or set to Certificate.

---

## 6. Mutation check (six new files, 70 tests)

| Broken | New tests failing | Restored |
|---|---|---|
| Number format: the override condition gets `&& false` (renderRecordTable.ts) | **7** | cmp identical |
| Tick box: the `booleanText` branch gets `&& false` (pdfTemplateRenderer.ts) | **2** | cmp identical |
| Standards: `columnsLayout === 'dataRecord'` → `=== 'never'` (renderStandardsTable.ts) | **4** | cmp identical |

For each mutation the file was copied, mutated, tested with the six new files, copied back, and `cmp`-checked
against the copy. My first attempt never mutated anything, because the script failed on a heredoc
backslash. It was fixed and rerun; the table above is the rerun.

---

## 7. What the prompt got wrong or left open

1. **Task 1b / Task 2:** `:904` has no element in reach (it is inside `computeRecordTableLayout`), so the
   entry rides on the column plan (owner ruling 4).
2. **Task 4 builder:** a select labelled "Columns" fails the existing `phase50eStandardsTableBuilder.test.tsx:132`.
   It is labelled "Column layout" (ruling 1); Done-when #3 reads "Column layout".
3. **Task 4 cells:** the "first performed direction" needs the pinned template, so there is a 3rd argument
   (ruling 4). "None known → print None only for blank/'-'" did not say what prints otherwise; it now prints
   `<unit> → -` (ruling 2).
4. **"→" is not in Helvetica.** It prints only in Sarabun (ruling 3).
5. **`layoutTextToLines` alone is not safe for this table.**
   - Its word segments break "-1.381E-02x^3" at "E-", so half a coefficient lands on the next line. The real-jsPDF
     test caught it.
   - It never breaks its first segment, so a word wider than the cell (a long serial) ran into the next column.
   - The data-record cells therefore wrap at spaces, and use `layoutTextToLines` (then a character split)
     only for a word wider than the cell. This also keeps Thai, which has no spaces, working.
6. Done-when #2 can't be checked as written: no builder control shows the RawData "→" in a PDF until 54C3
   sets Sarabun, because the standards panel has no font control (§9).

---

## 8. Observations (nothing changed)

- **The certificate's own rounding writes 2.675 as "2.67"** (the recorder `numberFormat`, binary toFixed);
  the new test pins it. The owner's "halves like Excel ROUND" applies to the data record, which now has it.
  The certificate was left alone, as the prompt requires.
- The two `layoutTextToLines` issues in §7.5 also affect text elements and record-table wrapping elsewhere. I
  did not change them here (outside this phase's files and scope).
- **Not verified:** whether commit stores `false` for an unticked INS box or leaves the key out. If it is left
  out, the element takes the missing-data path, not "Abnormal". 54C3 should check one committed record.

---

## 9. การตรวจบนหน้าจอโดยเจ้าของ (หลัง deploy hosting)

1. ไปที่ **PDF Templates** → เปิด template ทดสอบที่ "Used for" เป็น **Calibration data record (Record)** → เลือก Record Table
   - ข้างคอลัมน์ที่ติ๊กไว้ ต้องเห็นช่อง **Decimals** (ว่าง = Auto) และช่องติ๊ก **E** ซึ่งกดไม่ได้จนกว่าจะใส่ Decimals --> OK
   - ใส่ Decimals = **5** ให้คอลัมน์ตัวเลขหนึ่งคอลัมน์ → บันทึก  --> OK
2. เปิด record ที่มีค่าในคอลัมน์นั้น → กด **Preview Data Record** → เลือก template ทดสอบ --> OK
   - คอลัมน์นั้นต้องแสดงทศนิยม **5 ตำแหน่ง** (เช่น 1.99962) และไม่มีเครื่องหมายจุลภาคคั่นหลักพัน --> OK
3. บน record เดียวกัน กด **Preview Certificate** กับ template ใบรับรอง Force → ตัวเลขทุกช่องต้อง **เหมือนเดิมทุกตัว** --> OK
4. กลับไปที่ template ทดสอบ ติ๊ก **E** ที่คอลัมน์เดิม → Preview Data Record ต้องแสดงแบบ 1.99962E+00 --> OK
5. เพิ่มหรือเลือก **Reference Standards** → ในส่วน Style ต้องมีช่อง **Column layout** → เลือก **Data record (RawData)**
   - บน canvas หัวตารางต้องเปลี่ยนเป็น 5 หัว: Standard ID | Name / Serial No. / Capacity | Conversion Equation Coefficient (Input→Output Unit) | Unit Conversion Used | Due Date (Next Cal.)
   - เลือกกลับเป็น **Certificate** → หัวตารางกลับเป็นแบบใบรับรองเดิม

หมายเหตุ: ใน PDF ลูกศร "→" จะแสดงถูกต้องเฉพาะเมื่อ element ใช้ฟอนต์ Sarabun ซึ่งสคริปต์ 54C3 จะตั้งให้
(หน้าตั้งค่าไม่มีช่องเลือกฟอนต์) ถ้าลอง Preview Data Record ตอนนี้ด้วย Column layout = Data record
ลูกศรจะเป็นตัวอักษรแปลก ๆ ซึ่งเป็นเรื่องที่รู้อยู่แล้ว ไม่ใช่ข้อผิดพลาด ส่วนคำ Normal / Abnormal ไม่มีช่องตั้งค่า
(สคริปต์ 54C3 ตั้งให้) จึงตรวจด้วย test อัตโนมัติ (§5.4)

---

## 10. Carry-over for 54C3

- Set `font: 'Sarabun'` on the standards table with `columnsLayout: 'dataRecord'`.
- Set `booleanText: { true: 'Normal', false: 'Abnormal' }` on the INS1–INS6 text elements, and check that a
  committed record stores `false` for an unticked box (§8).
- Use `columnNumberFormat` for the Excel decimals: RawData `0.00000` → `{ decimals: 5 }`; RelErr forces 5,
  q/b/v/a 3; UncBudget 5, ν_eff `{ decimals: 2, scientific: true }`, k 2, Report U 2.
