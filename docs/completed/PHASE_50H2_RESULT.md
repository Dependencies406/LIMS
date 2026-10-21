# Phase 50H2 — Script that creates the Force certificate PDF template: RESULT

**Date:** 2026-10-19 · **Branch:** feature/trace-ui · **Nothing committed, nothing run against Firestore.**

The first run stopped at the Task 1 gate (§2a below): two page-1 keys do not resolve on every record. On 2026-10-19 the owner ruled **Option A for both**: bind `record.contextSnapshot.job.receivedDate` and `record.approvedAt` as planned, and accept the missing-data dialog (Continue prints "-"). The phase was then built.

## 1. Pre-work and test counts

- `git branch`: `* feature/trace-ui` (also feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142).
- `git worktree list`: one worktree, `C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]`.
- node processes:
  - the dev server is `C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (PID 30564), started by `npm run dev` (PID 12480);
  - the others are `@modelcontextprotocol/server-pdf` from the npx cache;
  - **nothing runs from LIMS-New-Backup.**
- `git status --short`: 305 lines before. After: 308 lines, the three new files below. `package.json` was already modified before this phase, so its line count does not change.

| | Before | After |
|---|---|---|
| `npm.cmd test` | 205 files / 3577 tests passed | **206 files / 3609 tests passed** (+1 file, +32 tests) |
| `npx tsc --noEmit` | exit 0 | **exit 0** |
| Temporary tsconfig (script + test) | — | **0 errors** |

The temporary tsconfig was in the session temp folder. It extends the project's tsconfig and includes the script, the test, `src/vite-env.d.ts` and `src/types/linebreak.d.ts`. `--listFilesOnly` confirmed that both new files were checked. The project's tsconfig was not changed.

## 2. Task 1 answers

### a. Keys and dates
- **Every page-plan key exists on the print context.** The resolver reads each one with plain dot notation (`pdfDataResolver.ts:318-328`).
  - `record.contextSnapshot.job.{jobId, customerName, customerAddress, receivedDate}` and `.item.{name, manufacturer, model, serialNumber, assetTag, accessories, machineLocation, certificateNumber, calibrationDate}`: `calibrationRecordService.ts:1157-1187`.
  - Signatures: `record.reviewerSignature` / `record.approverSignature` (`types/index.ts:1428, 1432`).
  - Company: `company.{address, phone, website, logo}` (`recordTemplatePrintService.ts:96-108`).
  - Page counter: `page.counter` (`pdfDataResolver.ts:160-164`).
- **Two keys do not resolve on every record.** This is why the first run stopped:
  - **`job.receivedDate` is always blank on a record the app makes.** Nothing in `src/`, `functions/` or `scripts/` writes `job.receivedDate`.
    - The Job form saves `startDate` (`JobModal.tsx:714`), labelled "Start Date" (:2404).
    - The Excel export falls back to it: `currentJob?.receivedDate || form.startDate` (:861).
    - I did not read the database, so old Job documents might still hold the field from an earlier import.
  - **`record.approvedAt` exists only after Approve** (`calibrationRecordService.ts:1730`). A Draft preview therefore lists it as missing. Only signature keys are exempt (`isRecordSignatureKey`, `pdfDataResolver.ts:45-48, 573`).
  - **Owner ruling A:** both stay bound. The test asserts that a Draft preview lists exactly these two (§5, test 2).
- **How each date prints.** A Date, a Firestore Timestamp, or an exact ISO string prints DD/MM/YYYY. A plain `yyyy-mm-dd` is read as that calendar day (`pdfTemplateRenderer.ts:927-939`).
  - `item.calibrationDate`: `<input type="date">` (`JobModal.tsx:3400`) gives `yyyy-mm-dd`.
  - `approvedAt` and `signedDate`: read back as Dates (`calibrationRecordService.ts:1037-1042`).
  - `receivedDate`: if it is ever filled with a `yyyy-mm-dd` string, it prints the same way. Any other string prints as stored.
  - Every value element also carries `dateFormat: 'DD/MM/YYYY'`.

### b. Where a Record Table cell takes its decimals
- From the pinned recorder template's column `numberFormat` (`types/index.ts:680`).
- The path: `formatRecordValueForPdf` (`renderRecordTable.ts:185-229`) → `formatColumnValueForDisplay` (`recordingGridDocument.ts:428-437`) → `applyNumberFormat` = `toFixed` (:412-417).
- The test sets the owner's formats on a copy of FORCE_CERT_TEMPLATE, in the test only.
- `toFixed` is not Excel rounding. Every golden cell still matched the Excel's TEXT rounding (§5).

### c. A certificate-text element with and without a direction
`certificateTextSource.ts:42-55`:
- With `directionId`: that direction's sentence only.
- Without it: the performed directions joined with "; ", with empty sentences skipped.
- Golden values:
  - MODE = "Tension and Compression";
  - RANGE = "Tension: 2-50 kN; Compression: 2-50 kN";
  - ENV = "Tension: Temperature 25.2 ± 0.2 °C; Compression: Temperature 25.5 ± 0.2 °C".

### d. A logo bound to `company.logo`
- A data URL is drawn directly (`pdfTemplateRenderer.ts:1054-1057`) and kept to its aspect (:1099-1110).
- When the value is `''`, it is listed as missing (`pdfDataResolver.ts:576-597`), so the **missing-data dialog** opens (`useTemplatePdfWorkflow.ts:110-113`). Continue draws a grey "-" (`pdfTemplateRenderer.ts:1020-1029`).

### e. Pages for a direction that was not performed
Such a page is dropped before planning and counting (`pdfTemplateRenderer.ts:258-260`), so "Page x of y" counts printed pages only (:281-309). This is 50D1A test 4, and it is proved again here by tests 2a and 2b.

## 3. Files changed (exactly the four allowed)

| File | Change |
|---|---|
| `scripts/createForceCertificatePdfTemplate.ts` | new: the template builder, the checks and the run |
| `src/services/__tests__/phase50h2ForceCertificatePdfTemplate.test.ts` | new: 32 tests |
| `package.json` | one line: `"create:force-certificate": "tsx scripts/createForceCertificatePdfTemplate.ts"` |
| `docs/PHASE_50H2_RESULT.md` | this file |

- No app file, existing test, fixture or recorder template was changed.
- No dependency was added.
- A temporary test that wrote a real-font preview PDF to the session temp folder was deleted after use (§6). `git status` shows no trace of it.

## 4. The template as built

- Name **"Force ISO 7500-1 Certificate"**, scope `calibrationRecords`, A4 portrait, 6 pages, 222 elements. The top-level `elements` are page 1's.
- Every element comes from `createPdfElement`, with a fixed id `fc-p<page>-<name>`.
- Fonts:
  - every text element uses `font: 'Sarabun'`;
  - every record-table `headerStyle`, `cellStyle` and `sectionHeaderStyle` uses `font: 'Sarabun'`;
  - the standards table uses `font: 'Sarabun'`.
- Element types used: text, image, line, record-table and standards-table only. No checkbox, chart or treb-table.
- Direction ids are read from the recorder template by label (exactly "Tension" and "Compression").
- Sizes: body text 9 pt, headings 10 pt bold, the title 14 pt bold, header and footer 8 pt.

**On every page.**
- Header (top margin):
  - the logo image (`company.logo`, 150×50, keeps its aspect), top left;
  - a left-aligned column at x 330: `company.address` (a 2-line box), the static "Tel.:" followed by `company.phone`, `company.website`, and `page.counter`;
  - "Request No.:" with `job.jobId`, and "Certificate No.:" with `item.certificateNumber` (x 380 / 458).
- Footer, 8 pt, static: the reproduction sentence (line 1) and "Results relate only to the items calibrated." (line 2) on the left; "LAB-FM-CP-01-002 Rev.02 Eff. 10-03-2026" on the right of line 2.

| Page | Rule | Body (Report rows) | Elements |
|---|---|---|---|
| 1 | always | rows 4-34: title; Customer (name, address); Equipment (name, manufacturer, model, serial, ID = `assetTag`, accessories, Mode = MODE, Range = RANGE, Condition "Normal", Location); Calibration Details (Received `job.receivedDate`, Calibration `item.calibrationDate`, Issued `record.approvedAt`, Environment = ENV); "Reviewed by:" / "Approved by:" each with a 120×40 signature image, name, position and signed date | 59 |
| 2 | always | rows 38-72: Methodology; Calibration Method (D41, "SCS-CP-01" typed in), Measurement Uncertainty (D45), Machine Classification Basis (D50); the class table (static texts + 14 lines); the "Where q: … a: …" legend (A60:M62); "Reference Standards:" + the standards table (539×126) | 73 |
| 3 | Tension performed | rows 74-106: Measurement Results; RES (T) left, "Mode of Calibration:   Tension" right; LLV (T); the results table (T, 7 columns, 3 header rows, 539×462); FN (T); A104, A105, A106 static | 22 |
| 4 | Tension performed | rows 127-159: Machine Classification; the classification table (T, 6 columns, 3 header rows, 539×450); RESID, F0, REV, WORST, F0CLS, OVERALL, REM (T, REM box 6 lines); "- End of Certificate -" only when Compression was **not** performed | 23 |
| 5 | Compression performed | as page 3, for C, "Mode of Calibration:   Compression" | 22 |
| 6 | Compression performed | as page 4, for C; "- End of Certificate -" with no rule | 23 |

**Table heights.**
- In this renderer each data row is at least 19 pt.
- The header measured 68 pt for the results table and 57 pt for the classification table.
- So 20 points need 448 pt and 437 pt; the tables are 462 pt and 450 pt.
- My first layout (420 / 400 pt) failed test 3: it gave 10 pages instead of 6. I fixed it before the final run.
- With the golden 10 points, the space under each table stays empty. This mirrors the Excel's fixed 20-row block.

## 5. What the test proves

1. **Golden record, both directions, Run 3′ done:**
   - 6 pages;
   - `missingData` is `[]`;
   - every page's text equals a list written out in the test;
   - every font drawn is Sarabun;
   - images are drawn as expected: the logo on all 6 pages, plus both signatures on page 1;
   - no ₙ or ᵢ is printed.

   How the lists were built:
   - Static text and labels come from the Report cell dump.
   - Table numbers are the EXCEL fixture values, formatted at the owner's decimals with Excel's half-away-from-zero rounding. I generated them from the fixture, not from the render, and every one of the 40 rows matched.
   - Sentences are the 50H1 §B golden texts.
   - A wrapped text element's lines are joined back into one string, so a clipped sentence would fail.
2. **Variations:**
   - Tension only: 4 pages, "Page 4 of 4", End of Certificate on page 4, MODE "Tension".
   - Compression only: 4 pages, pages 1 and 2 then Compression, MODE "Compression".
   - Run 3′ not done: every Run 3′ cell and every v cell prints "-", and REV says "not determined — …".
   - Draft preview (no approval, no signatures, blank received date): `missingData` is exactly `record.approvedAt` and `record.contextSnapshot.job.receivedDate`, and both signature blocks print nothing.
3. **20 calibration points per direction:** still 6 pages, and every point is printed on its own page.
4. **No text element clips.**
   - Measured with the **real Sarabun** (`public/fonts`, loaded into the real jsPDF; the test checks the font really loaded), every golden text wraps to no more lines than its box holds. In the fake font, every line was drawn.
   - The Remark box also holds the longest remark: all three automatic remarks plus a free remark.
   - I proved the check works by setting one paragraph's height to 12: tests 1, 2 and 4 then failed. I restored the script from a copy afterwards.
5. **Template shape:**
   - page rules, and the End of Certificate rule;
   - the tables' direction, recorder template id, columns and the exact 50H2A header rows;
   - with other ids in another order, nothing is hard-coded;
   - ids are unique;
   - every font is Sarabun; the element types are limited to the five listed;
   - header data comes only from Company settings;
   - certificate-text elements have no `staticText` and no `dataSource`;
   - on every page no two boxes overlap and all boxes lie inside A4;
   - wrong directions throw;
   - `createTemplate` → `getTemplate` keeps every rule, header row, sentence and font;
   - the script's document equals `createTemplate`'s, key for key, with admin Timestamps.
6. **The run:**
   - report only by default: the exact report lines, including the element count of each page;
   - `--apply` writes one `pdf_templates` document;
   - a second `--apply` stops;
   - 0 or 2 recorder templates stop;
   - wrong directions stop;
   - a missing block (REM) or column (M_K) stops, naming them;
   - `parseArgs`.

**Deliberate differences the test asserts.** These are the only ones; any other difference fails test 1.
- Dates DD/MM/YYYY; "Received Date:"; Issued Date = the approval date (the Excel prints "-").
- "Reviewed by:" / "Approved by:" with name, Position and signed date, no "Mr." (the Excel: "Calibrated by:" technician, "Mr.").
- The header comes from Company settings, left-aligned, with phone and website on separate lines.
- Fn / Fi instead of Fₙ / Fᵢ. The "% of Fₙ" and "Mean" columns and the Calibration Curve are not printed.
- The calibration point prints as recorded; no thousands comma.
- The 50H1 sentences as §B: RES "0.01 N", LLV "0.001 kN", RESID "(mean of machine readings) = 0.02333 kN", A103 as one sentence, MODE/RANGE/ENV with one part per direction, and Compression's OVERALL names its direction.
  - The cell dump predates the Excel's four fixes, so its F0 "0.0300 … Class 0.5" is stale. The fixture's 0.0600 / class 1 is used.
- Run 3′ cells "-" when not performed.
- The standards table as 50E prints it:
  - the range comes from the frozen equations ("2–20 kN", "10–100 kN"); the Excel's typed overrides say "20 kN" and "250 kN";
  - "°C" for "℃";
  - due dates DD/MM/YYYY.

**Other differences found:** none in the text. One layout note for the owner's check: numbers in the record tables are right-aligned, and the renderer sets column widths from their content (Run 1–3 narrow, k and U wide). I did not change this, because it is renderer behaviour (app code).

## 6. Visual check (real font)

- A temporary test (deleted afterwards) rendered the golden certificate and the 20-point certificate with the real jsPDF and the real Sarabun files.
- I rasterised the PDFs with `pdftoppm` and looked at pages 1-4 and the 20-point page 3.
- Seen:
  - all text in Sarabun, with ±, °, ≈, ↓, ′, →, f₀ and q̄ drawn;
  - the class table and its lines in place;
  - the standards table with 3 lines and 3 empty lines;
  - both 3-row headers with the spans;
  - 20 points fitting above the Fn line.
- The test logo and signatures are a 1-pixel image, so I could not judge the real logo's look.

## 7. The owner's steps

**Before:**
1. In Recorder Templates → "Force ISO 7500-1 Rev.2" → section M, set the Number formats to Fixed: F1, F2, F3, F3R → 2; QM, B, V → 3; A → 4; K, REPU → 2.
2. Check that Company settings holds the address, phone and website, and that the logo printed is the current "SCS + LAB" logo.

**Create the template** (Windows PowerShell, in `C:\Users\seela\Desktop\LIMS-New`; type your own key file's path):
```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\seela\keys\scs-lims-service-account.json"
```
```powershell
npm.cmd run create:force-certificate -- --recorder-template "Force ISO 7500-1 Rev.2"
```
- This is report only. It should list the two direction ids, "Pages: 6", "Elements: 222" and one line per page.
- If it stops, nothing was written. The stop message says why.

```powershell
npm.cmd run create:force-certificate -- --recorder-template "Force ISO 7500-1 Rev.2" --apply
```
- It ends with `Written: pdf_templates/…`. Running it again stops ("already exists").

**In the app:**
1. PDF Templates lists "Force ISO 7500-1 Certificate".
2. Open a Force test record (made from Rev.2) → **Preview Certificate (Draft)** → pick "Force ISO 7500-1 Certificate".
3. The missing-data dialog shows **Received Date** (the Job form has no such field) and **Issued Date** (not approved yet), as ruled. Press **Continue**: both print "-".

What you should see, compared with the Excel Report printout:
- **Every page:**
  - the red DRAFT watermark;
  - the logo top left and the address, "Tel.: …", website and "Page x of 6" on the right;
  - Request No. and Certificate No. under them;
  - the footer lines;
  - every text in Sarabun.
- **Page 1:**
  - customer and equipment details;
  - Mode "Tension and Compression";
  - Calibration Range and Environmental Condition with one part per direction;
  - Condition "Normal";
  - the dates DD/MM/YYYY;
  - "Reviewed by:" / "Approved by:" empty until signed.
- **Page 2:** the methodology paragraphs, the class table, the legend and Reference Standards.
- **Pages 3 / 5:**
  - Machine Resolution and "Mode of Calibration:   Tension" / "Compression";
  - the Lower Limit;
  - the results table with the Excel's 3-row header (kN or N);
  - the Fn line and the three notes.
- **Pages 4 / 6:**
  - the classification table with its 3-row header;
  - the seven sentences;
  - "- End of Certificate -" on page 6.
- With only one direction done: 4 pages, and End of Certificate on page 4.

## 8. What in the prompt proved wrong
- **`record.contextSnapshot.job.receivedDate`.** It is listed as a record key that resolves (Task 1a), but the Job form never fills it, so it is always blank. Ruled A.
- **`record.approvedAt`.** It does not resolve on the Draft preview the owner is asked to check ("Done when" step 3). Ruled A.
- **Table height.** No height was given. The first layout I chose was too small for 20 points; test 3 caught it and it is fixed (§4).
- The other stated facts I checked were correct:
  - `types.ts` lines;
  - `createPdfElement` :28 / :245 / :267;
  - text clipping :848-864;
  - the print context :78-110;
  - `types/index.ts:1227-1256` and :1429;
  - `addPanelCatalog.ts:57-78, 210-211`;
  - `package.json:16-17`;
  - the page breaks and the header and footer texts.

## 9. Not covered
- The real Firestore run and the in-app screen check are the owner's.
- The record tables' alignment and column widths come from the renderer (see §5, "Other differences found").
- A future "Received Date" field on the Job form is not part of this phase.
