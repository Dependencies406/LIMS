# Phase 54C3 (re-run) — RESULT: script that creates the Force data-record PDF template

**Status: BUILT 2026-10-21.** The Task 1 gate found two answers that contradicted the prompt (§2b). The owner ruled
on both in chat before Task 2 started, and both are now asserted deliberate differences.
**227 files / 3919 tests, all passed** (baseline 226 / 3867; +1 file, +52 tests). tsc 0. The temporary tsconfig
(script + test) also gave 0 errors. No existing test was edited. Uncommitted, not deployed, and nothing was run
against Firestore. The stopped first run stays in `docs/PHASE_54C3_RESULT_STOPPED.md`.

---

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

| Check | Result |
|---|---|
| `git branch` | `* feature/trace-ui` (also: feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git worktree list` | one worktree: `C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]` |
| `git status --short` | 369 entries before (the uncommitted work of earlier phases); 371 after (§3) |
| node processes | `npm run dev` (PID 22540) and vite `C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (PID 23832). The rest are the PDF-viewer MCP server under `C:\Users\seela\AppData\Local\npm-cache\_npx\…`. **Nothing runs from `LIMS-New-Backup`** |
| Baseline `npm.cmd test` | **226 files / 3867 tests, all passed** (as the 54C3A RESULT) |
| Baseline `npx.cmd tsc --noEmit` | exit 0 |
| After `npm.cmd test` | **227 files / 3919 tests, all passed** |
| After `npx.cmd tsc --noEmit` | exit 0 |
| Temporary tsconfig | **0 errors.** The tsconfig sat in the session temp folder (outside the project) and extended the project's tsconfig with `types: ["vite/client", "node"]`. It included the script, the test and `src/types/linebreak.d.ts`; `--listFilesOnly` confirmed both new files were checked. `src/vite-env.d.ts`, which 50H2 included, no longer exists. Including `src/types/vitest.d.ts` breaks the vitest types, so it was left out. |

---

## 2. Task 1 — gate answers

Files read beyond the prompt's list, and why:
- `src/services/pdf-renderers/renderRecordTable.ts`: header shrink, cell shrink, widths, minimum row.
- `renderStandardsTable.ts`: the 'dataRecord' fit rule.
- `src/services/pdfTemplateRenderer.ts`: page filter, text clipping, booleanText, normalizePdfText, the sub-page path.
- `pdfTextLayoutService.ts`: line heights and wrapping.
- `pdfFontManager.ts`: the font URLs that test 4 serves.
- `pdfDataResolver.ts` `validateTemplate`: which pages are checked for missing data.
- `recordingGridDocument.ts` `formatColumnValueForDisplay`: what "as recorded" prints.
- `excelNumberText.ts`, `fixtures/forceIso7500CertificateTemplate.ts` (Rev.2 columns and blocks).
- `docs/completed/PHASE_50H2_RESULT.md` §6 (the visual-check method) and `docs/completed/PHASE_54B_RESULT.md` §11 (the owner-steps format).
- The xlsm itself, read with openpyxl (cached values, number formats, code points).
- Sarabun's cmap, read through jsPDF.

### a. 54C3A is here — yes
- `recordStandardLabels`: `src/services/pdf-renderers/recordStandardLabel.ts:27`. Built once per table in the draw pass (`renderRecordTable.ts:1083`) and the measure pass (`pdfTemplateRenderer.ts:1361`).
- `isRecordDirectionRemarkKey`: `src/services/pdfDataResolver.ts:58`. Used at `pdfDataResolver.ts:587` (`validateTemplate`) and `pdfTemplateRenderer.ts:982` (text) and `:1040` (image).
- `phase54c3aStandardLabelAndRemark.test.ts`: **18 / 18 passed**.

### b. Mapping, every Excel cell → its LIMS source (re-confirmed in the current code)

Sources:
- Rev.3 columns: `fixtures/forceIso7500Template.ts:163-212`, `forceIso7500CertificateTemplate.ts:32-49`, `forceIso7500Rev3Template.ts:45-75`.
- Blocks: `forceIso7500Rev3Template.ts:88-108`.
- "As recorded" means no `columnNumberFormat`, so a typed number prints `String(value)` and a formula prints `roundToMaxDecimals` (`recordingGridDocument.ts:428-438, 396-402`).
- A `columnNumberFormat` entry overrides the recorder template's own `numberFormat` (`renderRecordTable.ts:285-290`). This matters for Rev.3's F (2), QM/B/V (3) and A (4).

**RawData (one direction)**

| Excel | What | LIMS source | Decimals |
|---|---|---|---|
| A1:N2 | job-info rows | `record.contextSnapshot.job.jobId`, `.item.calibrationDate`, `.item.name`, `.item.manufacturer`, `.item.model`, `.item.serialNumber`, `.item.assetTag`, `.item.accessories`, `.job.assignedStaffName` (`types/index.ts:1238`), `.item.calibrationDate`, `record.reviewerSignature.signerName` / `.signedDate`, image `record.reviewerSignature` | dates DD/MM/YYYY |
| A4, A5 | "Preliminary", "inspection" | static, two lines as the Excel (the prompt wrote them as one string) | — |
| B4:B9 | INS1–INS6 | `record.recordInputs.INS1`…`INS6` + `booleanText` Normal/Abnormal (`pdfTemplateRenderer.ts:951-954`) | — |
| C4:C9 | inspection texts | static = `FORCE_RECORD_INPUTS[0..5].label` (`forceIso7500Template.ts:28-64`); the test compares them byte for byte | — |
| A11 / C11 | Condition of Machine | static "Normal" | — |
| H4:N11 | Usage Standard Reference | `standards-table`, `columnsLayout: 'dataRecord'`, Sarabun | — |
| A13/B13 | direction | static name per page (the page has its direction rule) | — |
| C13:F13 | UUC / STD unit | block **DUNIT** | — |
| G13:H13 | Resolution, r | block **DRES** ("0.01 N") | — |
| A15 → header | Cal. Point(unit) | header `Cal. Point({DIR_UNIT})` (`renderRecordTable.ts:770`) | — |
| A | Cal. Point | `M_PT` | as recorded |
| **B** | **Standard** | `M_STD`, printed by name (54C3A) | — |
| C, F, I, L | UUC-Run-1/2/3/3′ | `M_U1`, `M_U2`, `M_U3`, `M_U3R` | as recorded |
| D, G, J, M | STD-Run (mV/V) | `M_S1`, `M_S2`, `M_S3`, `M_S3R` | 5 |
| E, H, K, N | STD-Force | `M_F1`, `M_F2`, `M_F3`, `M_F3R` | 5 |
| B15, C15/F15/I15/L15 | Start Temp. | static label; blocks **DTS1–DTS4** | — |
| A36 | residual "0" | static | — |
| **B36** | residual row's Standard | **static "-"** (ruling 1A) | — |
| C36/F36/I36 | residual zeros | blocks **DZ1–DZ3** | as typed |
| D36, E36, G36, H36, J36, K36, L36, M36, N36 | std side + Run 3′ group | static "-" | — |
| B37, C37/F37/I37/L37 | End Temp. | static label; blocks **DTE1–DTE4** | — |
| A64 | Note/Remark | static label; `record.directions.<id>.remark` (`types/index.ts:1307`; blank = not missing) | — |

**RelErr (one direction)**

| Excel | LIMS | Decimals |
|---|---|---|
| A4:D11, A13:F18, A19 | static; D9, D10, D11, A19 corrected; A15:F18 as the Excel shows them (format 0.00 → "0.50") | — |
| A21/B21 | static name | — |
| A | `M_PT` | as recorded |
| B / E / H | `M_U1` / `M_U2` / `M_U3` | 5 |
| C / F / I | `M_F1` / `M_F2` / `M_F3` | 5 |
| D / G / J | `M_Q1` / `M_Q2` / `M_Q3` | 3 |
| K / L | `M_QM` / `M_B` | 3 |
| M | `M_F3R` | 5 |
| N / O | `M_V` / `M_A` | 3 |
| P | `M_CLS` | as computed |
| row 23 | static; `{DIR_UNIT}` where the Excel has "N"; P23 is empty in the xlsm, so "Point Class" spans rows 22–23 | — |
| A44 / B44, E44, H44 / K44 / P44 | static "0 (residual)"; **DZ1–DZ3**; **DF0**; **DF0CLS**; "-" elsewhere | — |
| A45:H46 | static labels; **DFN**, **DF0**, **DF0CLS** | — |
| A48:D51 | static (with the name); **DWORST**, **DF0CLS**, **DOVERALL** | — |

**UncBudget (one direction, two pages)**

| Excel | LIMS | Decimals |
|---|---|---|
| A4 / C4:I4 | static name; "F_N" + **DFN**; **DUNIT**; "Resolution, r" + **DRES**; "ΔT_max" + **DDT** | — |
| A / B | `M_PT` / `M_STD` (by name) | as recorded / — |
| C–F | `M_Q1`, `M_Q2`, `M_Q3`, `M_QM` | 5 |
| G, H, I | `M_SQ`, `M_HREP`, `M_UREP` | 5 |
| J–N | `M_AZ`, `M_AF`, `M_ERES`, `M_MRES`, `M_URES` | 5 |
| O, P, Q | `M_UCERT` (as recorded = the Excel's text "0.13"), `M_PCAL`, `M_UCAL` | –, 5, 5 |
| R, S | `M_TDRIFT`, `M_STEMP` | 5 |
| T, U, V, W | `M_UTEMP`, `M_DSTD` (as recorded, "0.13"), `M_VDRIFT`, `M_UDRIFT` | 5, –, 5, 5 |
| X, Y, Z, AA, AB | `M_LIN` (as recorded, "0.02"), `M_YLIN`, `M_ULIN`, `M_USTD`, `M_UC` | –, 5, 5, 5, 5 |
| AC "v_eff" | `M_NU` | 2, scientific |
| AD, AE, AF, AG | `M_K`, `M_U`, `M_CMC`, `M_REPU` | 2, 5, 5, 2 |
| row 6 units | static; `{DIR_UNIT}` for A6 "N" | — |

Every Excel value has a source, other than the planned "-" cells. Two other checks against the xlsm:
- Every number-format fact in the prompt matched the xlsm.
- No golden value is negative and rounds to zero. The Excel would print "-0.000" for one, and `excelFixedText` prints "0.000".
- Two values sit exactly on a rounding half: a = 0.0005 at 2 kN, and aF = 0.000025 at 40 kN. The app computes them to the same bits as the Excel, so they print "0.001" and "0.00003" in both.

**Two answers contradicted the prompt. The owner ruled on both in chat on 2026-10-21, before Task 2:**
1. **Run 3′ labels.** The prompt says to write 3′ with ′. The xlsm types an ASCII apostrophe in L14, M14, N14 and L40:N40, for example `UUC-Run-3'(kN)`. **Ruling: print ′**, as a deliberate difference.
2. **RawData L36** (the residual row's UUC-Run-3′ cell) is blank in the xlsm, and the prompt says "-". **Ruling: print "-"**, as a deliberate difference.

### c. Space (A4 landscape 841.89 × 595.28 pt; tables 7 pt, texts 8 pt)

Every page has the same frame:
- company header y 8–34 (logo 80×26; address on one line; "Tel.:", phone, website and "Page x of y" on the next);
- job-info labels y 36–46 and values y 46–66 (two lines, so a long name or accessory wraps instead of being cut);
- the Reviewer's signature image at x 748, y 36–66;
- the empty footer at y 582–592.

The body uses y 70–580.

The header heights below were measured with the real jsPDF and the real Sarabun through the renderer's own `layoutRecordTableHeader`.

| Page | Boxes, top to bottom (y, height) | Lowest y |
|---|---|---|
| 1 RawData front | Preliminary 72 / inspection 86; INS1–6 rows 72 + 14i, 13 high (value 42 wide, text 420 wide; the texts are 328–367 pt at 8 pt, so one line each); Condition 158, 11; "Usage Standard Reference" 178, 12; standards table **192, 350** (7 rows × 50 pt: a cell holds 4 lines at 8 pt; the golden cells need 2) | 542 |
| 2/3 RawData dir. | direction line 72, 11; Start Temp. 86, 11; **table 100, 392** (header 26 + 20 × 18 = **386**); residual row 496, 11; End Temp. 510, 11; Note/Remark 526, 40 (4 lines) | 566 |
| 4 RelErr front | Table 1 title 72; header 86; 6 rows 98–170 (D9 is 511 pt, so one line in 602); Table 2 title 182; header 196; 4 rows 208–256; note 262, 12 | 274 |
| 5/6 RelErr dir. | name 70, 11; **table 84, 400** (header 18 + 18 + 360 = **396**); residual row 486; Zero Error Check 500 and its row 512; Range Summary 526 and rows 538, 550, 562 | 573 |
| 7/9 UncBudget left | direction line 70; **table 84, 420** (header 35 + 18 + 360 = **413**; "Cal. Uncert. (Cert.)" needs 3 lines in its 36.9 pt column) | 504 |
| 8/10 UncBudget right | name 70; **table 84, 410** (header 26 + 18 + 360 = **404**) | 494 |

20 points fit on every direction page, and nothing overlaps (test 5). Two renderer rules shaped the widths. The prompt did not mention them:
- **Header font.** A record table shrinks its whole header font when any header paragraph (text between "\n") is wider than its column (`renderRecordTable.ts:1016-1024`). So a label wider than its column at 7 pt carries a "\n" where the Excel cell wraps, for example `STD-Run-1\n(mV/V)`.
- **Cell font.** The cell font also shrinks table-wide (`:1005-1014`). So the Standard column is wide enough (131.5 pt; 123.5 inner) for the longest name at 7 pt: the golden "CAL-FRC-004 - Compressive 10-100 kN" is 117.7 pt, and even "… Compressive 100-250 kN" is 121.5 pt.

### d. Glyphs

These were checked against the Sarabun Regular and Bold cmaps, read through jsPDF:
- **Present:** every non-ASCII character the template types: ′ ° — − × Δ √. Also all 39 Thai code points of INS1–INS6 (these are in the font too, but the template takes those texts as given).
- **Prints as i:** ᵢ (D6), through normalizePdfText (`pdfTemplateRenderer.ts:813-814`).
- **Not typed:** "ν" appears nowhere in the template. The test checks the template's JSON and every printed text.
- "→" only comes from the standards-table renderer, and it is in the font.

---

## 3. Files changed (exactly the allowed ones)

| File | Change |
|---|---|
| `scripts/createForceDataRecordPdfTemplate.ts` | new: the template builder, the checks and the run. It reuses `tensionAndCompression` and `buildPdfTemplateDocument` from the 50H2 script by import, unchanged. |
| `src/services/__tests__/phase54c3ForceDataRecordPdfTemplate.test.ts` | new: 52 tests |
| `package.json` | one line `"create:force-data-record": "tsx scripts/createForceDataRecordPdfTemplate.ts"`, plus the comma it needs after the `create:force-certificate` line |
| `docs/PHASE_54C3_RESULT.md` | new (this file) |
| `docs/PHASE_54_STATUS.md` | the 54C3 row only |

`git status --short`: 369 entries before, 371 after. The two new entries are `?? scripts/createForceDataRecordPdfTemplate.ts` and `?? src/services/__tests__/phase54c3ForceDataRecordPdfTemplate.test.ts`. This RESULT will be a third. `package.json` and `PHASE_54_STATUS.md` were already listed (M / ??).

Nothing else changed: no app file, existing test, fixture or recorder template; no dependency; nothing committed, deployed or run against Firestore. The scratch measurement scripts, the rendered PDFs and the temporary tsconfig were all in the session temp folder, and the PDFs were deleted after the visual check.

---

## 4. The template as built

- Name **"Force ISO 7500-1 Data Record"**, scope `calibrationDataRecords`, A4 **landscape**, 10 pages, **540 elements**. The top-level `elements` are page 1's.
- Every element comes from `createPdfElement` with a fixed id `dr-p<page>-<name>`.
- Element types: text, image, line, record-table and standards-table only. No checkbox, chart or treb-table.
- Every text element, every record-table style and the standards table use `font: 'Sarabun'`.
- Direction ids are read from the recorder template by label (exactly "Tension" and "Compression"). Every value block names its page's direction.
- Record tables:
  - 802 pt wide, 7 pt;
  - `columnWidthMode: 'custom'`, with percents that add up to 100;
  - `overflowMode: 'wrap'` with `maxWrapLines: 2`, so a cell that still does not fit at 6 pt wraps instead of losing its end to "…";
  - border 0.5.

| Page | Rule | Elements | Body |
|---|---|---|---|
| 1 | always | 50 | RawData A4:N11: "Preliminary" / "inspection"; INS1–6 (`record.recordInputs.INSi`, booleanText Normal/Abnormal) with C4:C9; Condition "Normal"; "Usage Standard Reference"; standards table 802×350, 8 pt, 'dataRecord' |
| 2 / 3 | Tension / Compression performed | 66 / 66 | direction line (name, DUNIT ×2, DRES); Start Temp. + DTS1–4 over the UUC-Run columns; record table 802×392, 14 columns, 1 header row; residual row (0, -, DZ1, -, -, DZ2, -, -, DZ3, -, -, -, -, -); End Temp. + DTE1–4; Note/Remark + `record.directions.<id>.remark` |
| 4 | always | 90 | RelErr Table 1 (corrected D9, D10, D11), Table 2, the A19 note; 6 rule lines |
| 5 / 6 | Tension / Compression performed | 63 / 63 | name; record table 802×400, 16 columns, 2 header rows; residual row (DZ1–3, DF0, DF0CLS, "-"); Zero Error Check (DFN, DF0, DF0CLS); Range Summary (DWORST, DF0CLS, DOVERALL) |
| 7 / 9 | Tension / Compression performed | 39 / 39 | direction line (name, F_N + DFN, DUNIT, r + DRES, ΔT_max + DDT); record table 802×420, columns A–S |
| 8 / 10 | Tension / Compression performed | 32 / 32 | name; record table 802×410, columns A, B, T–AG |

Each page also carries the frame: the logo, address, phone, website and page counter; 12 job-info columns on RawData pages and 11 on the others; the signature image; the empty footer.

Column widths (percent of 802 pt):
- RawData: Cal. Point 6.8, Standard 16.4, the 12 run columns 6.4 each.
- RelErr: 6.25 each.
- UncBudget left: 5.4, 16.4, then 17 × 4.6.
- UncBudget right: 6, 17, then 14 × 5.5.

A text under or over a table sits inside its column. Numbers end at the cells' padding and labels start there. Test 5 checks this against the renderer's own `declaredRecordTableColumnWidths`.

---

## 5. What the test proves (`phase54c3ForceDataRecordPdfTemplate.test.ts`, 52 tests)

**How text is captured.** The fake jsPDF measures every text with a real jsPDF that holds the real Sarabun, so it wraps, shrinks and clips exactly as the printed PDF does. A spy marks which element or table is drawing:
- a text element's lines are joined back into one string;
- a record-table cell's lines are joined with "\n";
- a standards-table cell's lines are joined with " ".

**Expected values.** The expected lists are written out in the test:
- static text and labels come from the xlsm;
- numbers are the EXCEL fixture values at the Excel's decimals, through the test's own `excelText` (halves away from zero), not the app's formatter;
- the new UncBudget columns come from the fixture as 54C2 proves them;
- block texts are the Rev.3 golden texts.

1. **Golden record** (both directions, Run 3′ done, Reviewed with signature and Position, Job Staff set, the 50H2 snapshots, no free remark):
   - 10 pages, `missingData` `[]`, and every page's text equals its list.
   - Every font drawn is Sarabun. The logo and the signature are drawn on all 10 pages.
   - No printed text contains "::", ν, ᵢ, ₙ or "…". No standards cell is clipped. Every record-table text is drawn at 7 pt (nothing shrank).
   - **1c** asserts each deliberate difference cell by cell (14 tests, list below).
   - **1d:** every printed header cell, its lines joined back, is the xlsm label. Only the unit, ′ for the apostrophe and v for ν differ.
2. **One direction and Draft:**
   - Tension only: 6 pages, "Page 6 of 6", every page equal to its list. Compression only: the same.
   - A typed remark prints on the RawData Tension page only.
   - A Draft that is not reviewed: `missingData` `[]`; Reviewed By / Reviewed Date and the signature print nothing.
   - A Draft whose inspection boxes were never touched: **`missingData` = `record.recordInputs.INS1` … `INS6`**. An untouched box is absent, not `false`, and nothing prints until Continue.
   - An unticked box prints "Abnormal".
3. **20 points per direction:** still 10 pages, every page equal to its list (20 rows each), and every table's drawn bottom lies within its box, above the first element under it.
4. **Real jsPDF + real Sarabun** (the font files served to the font manager):
   - the golden and the 20-point records print the same text on the same 10 pages, and `getNumberOfPages()` is 10;
   - every text element drew everything it resolved, nothing is clipped, and no "…" appears;
   - the tables end above the elements under them;
   - **the standards table's smallest size is 8 pt** (its own size; nothing shrank) and no cell is clipped.
5. **Shape:**
   - the page order and rules (front pages have none), with other ids in another order;
   - unique ids; fonts; element types;
   - the exact columns, header rows, percents and columnNumberFormat of each table;
   - booleanText on INS1–6 and the labels byte for byte; columnsLayout;
   - header data only from Company settings; one empty footer per page; the exact list of data keys;
   - no ν; no overlap; everything inside the page;
   - `createTemplate` → `getTemplate` keeps everything, and the script's document equals `createTemplate`'s key for key, with admin Timestamps.
6. **The run:**
   - report-only lines, with each page's element count and rule;
   - `--apply` writes one `pdf_templates` document, and a second `--apply` stops;
   - 0 or 2 recorder templates stop; one direction stops;
   - a missing block (DOVERALL) and column (M_YLIN) stop, naming them;
   - `missingFromRecorderTemplate` (19 blocks, 49 columns); `parseArgs`.

**Deliberate differences asserted (test 1c).** These are the only ones; anything else fails test 1.
- **Dates and people:**
  - dates DD/MM/YYYY;
  - Recorded by = Job Staff;
  - Recorded Date = calibration date (the Excel: blank);
  - Reviewed By / Reviewed Date from the signature, with its image (the Excel: a typed name, a blank date).
- **Header and footer:** the company header is added; the footer prints nothing.
- **Front pages:** the inspection block, standards table, Tables 1–2 and A19 note print once, on their own front pages.
- **Direction names:** the name in place of "1st/2nd Direction", in Range Summary and in UncBudget A4.
- **Units and recorded values:**
  - the unit for "N" (RelErr row 23, UncBudget E4 and A6);
  - r "0.01 N" (the Excel: "0.00001");
  - residual zeros "0.02" (the Excel: "0.02000");
  - classes "2" / "1" (the Excel: "2.0" / "1.0").
- **Residual rows:** "-" for the RawData Standard cell (ruling 1A), the standard side of both residual rows, and the RawData Run 3′ group, **L36 included (ruling 2026-10-21)**.
- **Zero row:** RawData N16 and RelErr M24 print "-" where the Excel is blank (ruling 5). L16 and M16 stay blank, as the Excel.
- **RawData layout:**
  - Start Temp. directly above the header, with "Cal. Point(kN)" in the header (ruling 6);
  - the unit inside the labels;
  - **′ for the Excel's apostrophe (ruling 2026-10-21).**
- **Rows:** measured points only; no thousands comma.
- **Inspection and remark:**
  - INS "Normal" (the Excel: TRUE);
  - no "Note (if any)"; Condition "Normal";
  - a blank remark prints nothing.
- **Texts:** D9, D10, D11, A19 corrected; ᵢ → i; "v_eff".
- **Numbers:** STD-Force with 5 decimals (the Excel: General, e.g. "1.99961782432737" → "1.99962").
- **Standards table** as 54C1 prints it:
  - the range used: "2–20 kN" and "10–100 kN", where the Excel types the device capacity "20 kN" and "250 kN";
  - "°C";
  - "04/12/2026" (the Excel: "December 4, 2026");
  - **only the equations the record froze.** The Excel lists all four equations of each device, including 0.4–2 kN and 100–250 kN.
- **Not a difference:** every Standard / Standard Used cell is the Excel's text ("CAL-FRC-003 - Tensile 2-20 kN").

**Other differences found:** none beyond these. The last standards-table point (only the frozen equations) is not named in the prompt's list, but it falls under "the standards table as 54C1 'dataRecord' prints it", and the 54C3A test already fixes those cells. Test 1c asserts it by name.

**Layout, not text:** a header label breaks over lines where its column is narrower than the label at 7 pt (test 1d proves no character changed). Lines that break at a space in the Excel label:
- `STD-Run-n` / `(mV/V)`;
- `Eval.,` / `s(q)`;
- `Dist.` / `Factor`;
- `u_rep` / `(Type A)`;
- `Eval.` / `(aF,aZ)`;
- `u_res` / `(Type B)`;
- `Cal.` / `Uncert.` / `(Cert.)`;
- `Drift of` / `Std.`;
- `Lin.` / `Approx.`;
- `u_std` / `(Type B)`.

Lines that break where the Excel label has no space:
- `UUC-Run-n` / `(kN)`;
- `STD-Force-n` / `(kN)`;
- `Temp.` / `Drift×ΔT`.

**Mutation checks.** Each mutation was applied alone to the script, the new test was run, and the script was restored from a copy and compared byte for byte (`cmp`):

| Mutation | Failed |
|---|---|
| M1 RelErr "Meaning" box 602 → 400 wide (D9 wraps into a 1-line box) | 7 (tests 1, 1c, 2 ×2, 3, 4 ×2) |
| M2 RawData table 392 → 380 high | 2 (tests 3 and 4: the 20-point table splits) |
| M3 STD-Force 5 → 4 decimals | 9 |
| M4 standards table 350 → 120 high | 5 (cells clipped and shrunk below 8 pt) |
| M5 ′ → ' in the script | 10 (including 1c and 1d) |

---

## 6. Visual check

With `PHASE54C3_PDF_DIR` pointing at the session temp folder (outside the project), test 4 wrote the golden and the 20-point PDFs (real jsPDF, real Sarabun). I rasterised all 10 golden pages and pages 2, 5, 7 and 8 of the 20-point PDF with `pdftoppm` at 80 dpi. I looked at golden pages 1, 2, 4, 5, 7 and 8 and 20-point pages 2, 5 and 7. Not looked at: golden pages 3, 6, 9 and 10 and 20-point page 8. They are the Compression copies of the same layouts (and the 20-point right page), and test 4 compares their text with the real jsPDF. pdftoppm printed "Unknown character collection 'Adobe-Identity-H'" warnings; the fonts are embedded and every glyph I looked at rendered. The PDFs and images were then deleted.

Seen:
- **Every page:** the header line, the job-info rows (Universal Testing Machine and the accessory on two lines, "Surasit / Tangtaweekiat" on two lines), "Page x of 10" on the right, and the signature box at the right of Reviewed Date.
- **Page 1:**
  - Thai and English inspection texts with "Normal";
  - the standards table with "→" and "°C", the equations on two lines, nothing cut;
  - a lot of empty space under the table, which is the room for six standards.
- **Pages 2 and 3:**
  - the direction line;
  - Start Temp. values over the UUC-Run columns;
  - the one-row header with 2-line labels, and 10 rows (zero row "0 / 0.00000 … | blank blank -");
  - a gap down to the residual row, End Temp. and Note/Remark (the Excel's fixed 20-row block, as the certificate does).
  - With 20 points, the 20 rows run down to just above the residual row.
- **Page 4:** Table 1 with the corrected D9–D11 on one line each, Table 2 with rule lines, the note.
- **Pages 5 and 6:** the two header rows ("Point Class" spanning both), 10 rows, then the residual row, Zero Error Check and Range Summary at the bottom.
- **Pages 7–10:** the direction line, the left table ending at "Temp. Drift×ΔT | Dist. Factor", and the right table A, B, T–AG with "v_eff", "1.16E+04" and "1.00E+06".
- The logo and signature are a 1-pixel test image, so their real look could not be judged.

---

## 7. The owner's steps

**Before the screen check:**
1. Deploy `firestore.rules` FIRST (54B's two new blocks): `firebase deploy --only firestore:rules`.
2. Then deploy hosting: `firebase deploy --only hosting`. It carries 54B, 54C1 and 54C3A, which this template needs: the data-record module, the display options, the Standard name and the blank-remark rule.

**Create the template** (Windows PowerShell, in `C:\Users\seela\Desktop\LIMS-New`; type your own key file's path):
```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\seela\keys\scs-lims-service-account.json"
```
```powershell
npm.cmd run create:force-data-record -- --recorder-template "Force ISO 7500-1 Rev.3"
```
- This is report only. It should list the two direction ids, "Pages: 10", "Elements: 540" and one line per page.
- If it stops, nothing was written, and the message says why. For example, Rev.3 was not imported or published, or a template with this name already exists.

```powershell
npm.cmd run create:force-data-record -- --recorder-template "Force ISO 7500-1 Rev.3" --apply
```
- It ends with `Written: pdf_templates/…`. Running it again stops ("already exists").

**In the app:**
1. PDF Templates lists "Force ISO 7500-1 Data Record" under **"Calibration data record (Record)"**.
2. Open a Force test record made on Rev.3 → **Preview Data Record (Draft)** → pick "Force ISO 7500-1 Data Record".
3. If the six inspection boxes were never ticked on that record, the missing-data dialog lists INS1–INS6 (test 2). Tick them, or press Continue.

What you should see, compared with the Excel printout:
- **Every page:**
  - the red DRAFT watermark;
  - the logo and address at the top, "Tel.:", phone, website, and "Page x of 10" at the right;
  - the job-info rows (Request No. … Reviewed Date; RawData pages also show Cal. Date);
  - Reviewed By / Reviewed Date / signature empty until Reviewed;
  - every text in Sarabun.
- **Page 1:** Preliminary inspection with "Normal" six times, Condition of Machine "Normal", and the Usage Standard Reference table with "→", nothing cut.
- **Pages 2–3 (RawData):**
  - Tension / Compression with their units and r "0.01 N";
  - Start Temp. above the header;
  - the **Standard column as "CAL-FRC-003 - Tensile 2-20 kN"** (not a code with "::");
  - mV/V and STD-Force with 5 decimals;
  - the residual row, End Temp., and Note/Remark.
  - **A direction without a free Remark gives no missing-data warning**, and its Note/Remark stays empty.
- **Page 4 (RelErr front):** Tables 1 and 2 and the note, with the corrected texts.
- **Pages 5–6 (RelErr):** 16 columns at the Excel's decimals (forces 5, q/b/v/a 3), then the residual row, Zero Error Check and Range Summary.
- **Pages 7–10 (UncBudget):** the left page ends after "Temp.Drift×ΔT / Dist. Factor"; the right page repeats Cal. Point and Standard Used, then T–AG with "v_eff" (e.g. "1.16E+04"), k and Report U with 2 decimals.
- With one direction only: **6 pages**.

---

## 8. What in the prompt proved wrong

1. **"Run 3′ … (3′ written with ′)"**: the xlsm types an apostrophe (L14:N14, L40:N40), and this was not in the deliberate list. Ruled ′ (§2b).
2. **The RawData residual row "'-' … in the whole Run 3′ group"**: L36 is blank in the xlsm (a UUC cell, not covered by "the standard side"). Ruled "-" (§2b).
3. **"Preliminary inspection"** is two cells in the Excel (A4 "Preliminary", A5 "inspection"). It is printed as two stacked texts, equal to the Excel.
4. **Not stated, but decisive for the layout:**
   - the header font shrinks table-wide when any header paragraph is wider than its column, so long labels need "\n";
   - the cell font shrinks table-wide when any cell is too wide, so the Standard column must hold the longest name;
   - the UncBudget left header is 53 pt (a 3-line "Cal. Uncert. (Cert.)"), not the 35 pt the first run allowed;
   - the standards-table equation cell lists only the record's frozen equations (covered by "as 54C1 prints it").
5. Confirmed as written:
   - the page order and rules; the scope;
   - the 18 pt minimum row; `{DIR_UNIT}` inside a label;
   - booleanText; the 'dataRecord' row height = height ÷ 7;
   - the print context keys; "Page x of y" counting only printed pages;
   - the number formats (incl. O, U, X as text, D4, I4, K44, P44);
   - the xlsm blanks (L16, M16, N16, M24, A14);
   - the glyph facts; the 50H2 script pattern.

## 9. Not covered
- The real Firestore run and the in-app screen check are the owner's.
- The real logo and signature images (the test uses a 1-pixel image).
- A record with more than 20 points per direction would continue on an extra sheet (the renderer's sub-page), and the page count would grow. The Excel has 20 rows, so this was not tested beyond 20.

---

## 10. สรุปสำหรับเจ้าของ (ภาษาไทย)

**สถานะ:** สร้างเสร็จแล้ว (ยังไม่ commit ยังไม่ deploy และยังไม่ได้รันกับฐานข้อมูลจริง) test ทั้งหมด 227 ไฟล์ / 3919 test ผ่านหมด tsc ไม่มี error

**สองเรื่องที่เจ้าของตัดสินในแชทก่อนเริ่มสร้าง (2026-10-21):**
1. หัวคอลัมน์ Run 3′ ใน RawData ใช้เครื่องหมาย ′ (ใน Excel พิมพ์เป็น ')
2. แถว residual ของ RawData ช่อง UUC-Run-3′ (L36) พิมพ์ "-" (ใน Excel เป็นช่องว่าง)

**ขั้นตอนก่อนตรวจบนหน้าจอ:**
1. deploy `firestore.rules` ก่อน: `firebase deploy --only firestore:rules`
2. แล้วจึง deploy hosting: `firebase deploy --only hosting` (รวมงาน 54B, 54C1, 54C3A ที่ template นี้ต้องใช้)

**สร้าง template** (PowerShell ในโฟลเดอร์ `C:\Users\seela\Desktop\LIMS-New` ใส่ path ไฟล์ key ของตัวเอง):
1. `$env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\seela\keys\scs-lims-service-account.json"`
2. ทดลองแบบรายงานอย่างเดียว: `npm.cmd run create:force-data-record -- --recorder-template "Force ISO 7500-1 Rev.3"`
   - ต้องเห็น "Pages: 10", "Elements: 540" และรายการ 10 หน้า
3. เขียนจริง: `npm.cmd run create:force-data-record -- --recorder-template "Force ISO 7500-1 Rev.3" --apply`
   - ต้องจบด้วย `Written: pdf_templates/…`
   - ถ้ารันซ้ำจะหยุดเพราะชื่อซ้ำ (ถูกต้องแล้ว)

**ตรวจในแอป:**
1. ที่ PDF Templates ต้องเห็น "Force ISO 7500-1 Data Record" ในกลุ่ม **"Calibration data record (Record)"**
2. เปิด record Force ที่ทำบน Rev.3 → **Preview Data Record (Draft)** → เลือก template นี้
3. ถ้า record นั้นยังไม่เคยติ๊กช่องตรวจสภาพเครื่อง 6 ช่อง ระบบจะเตือนว่าข้อมูล INS1–INS6 ขาด (ติ๊กให้ครบ หรือกด Continue)

**สิ่งที่ต้องเห็น (เทียบกับ Excel ที่พิมพ์ออกมา):**
- **ทุกหน้า:**
  - ลายน้ำ DRAFT;
  - โลโก้และที่อยู่บริษัทด้านบน, Tel., เว็บไซต์, "Page x of 10" ชิดขวา;
  - แถวข้อมูลงาน (Request No. … Reviewed Date);
  - ตัวอักษรเป็น Sarabun ทั้งหมด
- **หน้า 1:** Preliminary inspection ขึ้น "Normal" 6 ช่อง, Condition of Machine "Normal" และตาราง Usage Standard Reference มี "→" และไม่มีข้อความถูกตัด
- **หน้า 2–3 (RawData):**
  - Tension / Compression พร้อมหน่วยและ r "0.01 N";
  - แถว Start Temp. อยู่เหนือหัวตาราง;
  - **คอลัมน์ Standard ต้องเป็น "CAL-FRC-003 - Tensile 2-20 kN"** (ไม่ใช่รหัสที่มี "::");
  - mV/V และ STD-Force ทศนิยม 5 ตำแหน่ง;
  - แถว residual, End Temp. และ Note/Remark;
  - **ทิศทางที่ไม่ได้พิมพ์ Remark ต้องไม่มีคำเตือนข้อมูลขาด**
- **หน้า 4:** ตาราง 1, ตาราง 2 และหมายเหตุ (ข้อความที่แก้แล้ว)
- **หน้า 5–6 (RelErr):** 16 คอลัมน์ ทศนิยมตาม Excel, แถว residual, Zero Error Check และ Range Summary
- **หน้า 7–10 (UncBudget):** หน้าซ้ายจบที่ "Temp.Drift×ΔT / Dist. Factor" หน้าขวามี Cal. Point, Standard Used แล้วต่อด้วย T–AG โดยหัวคอลัมน์เป็น "v_eff"
- ถ้าทำทิศทางเดียว PDF ต้องมี **6 หน้า**

**ความต่างจาก Excel ที่ตั้งใจไว้ (ไม่ใช่ข้อผิดพลาด):**
- วันที่เป็น วว/ดด/ปปปป;
- ชื่อผู้ Review และวันที่มาจากลายเซ็น;
- ชื่อทิศทางแทน "1st/2nd Direction";
- หน่วย kN แทน "N";
- ช่องฝั่ง standard ของแถว residual เป็น "-";
- ตารางเครื่องมืออ้างอิงแสดงเฉพาะสมการที่ใช้จริงใน record และช่วงที่ใช้ (เช่น 2–20 kN);
- STD-Force ทศนิยม 5 ตำแหน่ง;
- "v_eff" แทน "ν_eff";
- ′ แทน '
