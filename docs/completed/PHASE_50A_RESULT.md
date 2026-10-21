# Phase 50A — Result: certificate-from-record fit audit (read-only)

Date: 2026-10-12. Branch `feature/trace-ui`, HEAD `53d04b2` plus the uncommitted tree (left as found).
Nothing was edited except this file. No dev server, no login, no Firestore, no commit.

Evidence marks: `file:line` = read in this session. **UNVERIFIED** = not proven, with how to verify.
"YES†" = works only by typing the data-source key by hand, from reading the code; no test covers it.

---

## 1. Pre-work output and baseline

| Check | Output |
|---|---|
| `git branch` | `* feature/trace-ui` (also `master`, `feature/analysis-module`, `feature/calculation-trace`, `feature/ci-test-gate`, `feature/data-recorder`, `recovery-before-20251128-113145`, `recovery/20251128-115142`) |
| `git worktree list` | one worktree: `C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]` |
| `git status` | 210 entries before this file was written (modified + untracked, all pre-existing). Left alone. |
| Dev server | `npm run dev` PID 33652 → `node "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` PID 14720. Runs from the main project folder. |
| Other node processes | Only `@modelcontextprotocol/server-pdf` helpers under `C:\Users\seela\AppData\Local\npm-cache\_npx\…`. |
| `LIMS-New-Backup` | The folder exists inside the project (`C:\Users\seela\Desktop\LIMS-New\LIMS-New-Backup`, gitignored at `.gitignore:59`). **No process runs from it.** |

**Baseline `npm test`:** Test Files **169 passed (169)**; Tests **3086 passed (3086)**; duration 55.77 s. No `FAIL`.
(`npm test` also writes `test-results/vitest-report.json`; that folder is gitignored at `.gitignore:66`, so it does not show in `git status`.)

---

## 2. Short answer

**No. A Force certificate cannot be printed from a record today.**
1. The record table prints `record.rows`, which is empty for any record that has directions (`types/index.ts:1341-1346`, `renderRecordTable.ts:630-631`). Nothing in the print path or the PDF builder knows about directions. There is no way to say "this table is the Tension direction", and an unticked direction cannot be skipped (no page/element conditions exist).
2. The certificate needs composed lines, the standards table and the signature block. The PDF elements for report blocks (ADR-017 D9) were never built; the standards list has no element; a text element holds one value only.
3. The status gate contradicts O2 (a draft is refused, the wording is "UNAPPROVED…", a voided record prints clean). O8 is not built (PDF templates are hard-deleted and unversioned, and a record remembers nothing about the template that printed it).

What already works: static text, single record values by typed key (customer, item, record inputs, direction summaries, signature name/image), Thai in text elements, DD/MM/YYYY dates, the pinned recorder template, and printing the stored (never recomputed) numbers. Display rounding matched Excel on all 186 golden values checked (section 4b, answer k).

---

## 3. Task 1 — Inventory of the Excel Report sheet

Source: `docs/reference/FORCE_RECORD_FINAL_CELLS.md`, sheet `Report` (lines 3528–4592; the sheet is the print layout, columns A–S; columns V–X are helpers "outside print area"). The dump predates the four Excel fixes, so labels and positions are used, not numbers.
Marks use O6. "UNDECIDED" = outside C1–C20, O6 does not name it, and the Report prints it.

| # | Cells | Item | Mark |
|---|---|---|---|
| 1 | Q1:R1 | Request No. (= Job ID) | print |
| 2 | Q2:R2 | Certificate No. | print |
| 3 | A4 | Title "- CERTIFICATE OF CALIBRATION -" | print |
| 4 | G7 | Customer's name | print |
| 5 | G8 | Customer's address | print |
| 6 | G12 | Equipment's name | print |
| 7 | G13 | Manufacturer | print |
| 8 | G14 | Model/Type | print |
| 9 | G15 | Serial number | print |
| 10 | G16 | ID (asset tag) | print |
| 11 | G17 | Accessories | print |
| 12 | G18 | Mode of calibration (combined: "Tension and Compression") | print |
| 13 | G19 | Calibration range ("2-50 kN") | print |
| 14 | G20 | Condition of machine (Normal/Abnormal from the six checks) | print |
| 15 | G21 | Location of machine | print |
| 16 | G24 | Received date | print |
| 17 | G25 | Calibration date | print |
| 18 | G26 | Issued date | print |
| 19 | G27 | Environmental condition ("Temperature 25.4 ± 0.4 °C") | print |
| 20 | A30:A34 | Calibrated by: "Mr." + staff name, title "Technician" | print |
| 21 | K30:K34 | Approved by: "Mr." + name (RawData L2), title "Laboratory Manager" | print |
| 22 | A40, D41 | Calibration-method sentence, with the procedure number (JobSetup B29 = "SCS-CP-01") | print |
| 23 | A44, D45 | Measurement-uncertainty statement (static) | print |
| 24 | A49, D50 | Classification-basis sentence (static) | print |
| 25 | D53:O58 | ISO 7500-1 class table (q, b, v, f0, a per class 0.5/1/2/3) | print |
| 26 | A60:M61 | Legend "q: …, b: …, v: …, f0: …, a: …" (static) | print |
| 27 | A64:Q71 | Reference Standards table (name, calibrated range, serial, due date, traceability; 6 lines) | print |
| 28 | A74 / A162 | Heading "- Measurement Results -" (once per direction) | print |
| 29 | A76 / A164 | "Machine Resolution, r: 0.01 kN" | print |
| 30 | K76 / K164 | "Mode of Calibration: Tension" (this direction) | print |
| 31 | A77 / A165 | "The Lower Limit of Verification = r × 100 = … for class …" | print (O6) |
| 32 | A79:S101 col A | Results table: % of F_N | **not printed (O6)** — but the Report prints it |
| 33 | col C | Results table: Fi (machine indication / cal. point) | print |
| 34 | cols E, G, I | Results table: reference force F, Run 1 / 2 / 3 | print |
| 35 | col K | Results table: Run 3′ (decreasing) | **not printed (O6 "F′")** — conflict, see Q6 |
| 36 | col M | Results table: Mean standard force | **not printed (O6)** — but the Report prints it |
| 37 | col P | Results table: coverage factor k | print (O6) |
| 38 | col S | Results table: expanded uncertainty U (%) | print |
| 39 | row 81 | Unit row under the headers ("kN") | print |
| 40 | A103:A106 | Table notes (F_N sentence with its value; static explanations of Fi, F, U, CMC) | print |
| 41 | A108, A119:A125, W110:W136 | Calibration curve, equation `F = aR + b`, least-squares sentence, R² | **not printed (O6)** — but the Report prints it |
| 42 | A127:R150 | Machine classification table: Fi, q̄, b, v, a, class per point (col A % F_N not printed) | print |
| 43 | A152 | "Residual force after unloading (mean of reference readings) = …" | UNDECIDED |
| 44 | A153 | "Relative zero error, f₀ = … (maximum permissible for class …) → Class …" | print (f0 is C7) |
| 45 | A154 | Reversibility statement (depends on whether Run 3′ was performed) | UNDECIDED |
| 46 | A155 | "Worst-case point class (q̄, b, v, a) = …" | print (C8) |
| 47 | A156 | "Zero error class (f₀) = …" | print (C8) |
| 48 | A157 | "Overall class of the calibrated range (Tension) = …" | print (C8) |
| 49 | A158 (from W147) | "Remark: …" (generated from several conditions: points below 20 %, crossover point, points below the accredited minimum) | UNDECIDED (outside C1–C20) |
| 50 | A159 | "- End of Certificate -" (only when no second direction) | print |
| 51 | A162:A248 | The second direction, repeating items 28–50 (compression, own unit/points/resolution) | print |

Not part of the printout: V25:W29 and V64:X71, V76:W78, V108:W147, V164:W235 are helper cells (labelled "outside print area").

---

## 4. Task 2 — Fit table (every "print" and "UNDECIDED" item)

Verdicts: **YES** = the print path prints it from a committed record today (static text, or one stored value by typed key). **PARTLY** = only as several separate elements, or one needed value is not frozen/derived. **NO** = needs a capability that does not exist.

How a value reaches a text element today: the context handed to the renderer is `{ record, recordTemplate, conversionRules, company, footer }` (`recordTemplatePrintService.ts:86-103`). `pdfDataResolver.getNestedValue` walks any dot path on it (`pdfDataResolver.ts:298-307`), and the key box in the Properties Panel accepts typed text (`ElementPropertiesPanel.tsx:716-728`). The builder's field browser lists no record keys (`dataSourceDiscoveryService.ts` has no `record` entry; `addPanelCatalog.ts:173-175` offers only "Record Table").

| # | Verdict | What is missing | Evidence |
|---|---|---|---|
| 1 Request No. | YES† | Typed key `record.contextSnapshot.job.jobId`. Not discoverable in the builder. | frozen at `calibrationRecordService.ts:723`; resolver above |
| 2 Certificate No. | YES† | Two candidates: `record.recordNumber` (given at commit) and `record.contextSnapshot.item.certificateNumber` (typed on the Job item, copied at creation). Excel prints the Job one (JobSetup B33). **Owner must choose (Q2).** | `calibrationRecordService.ts:743, 1280, 1311` |
| 3 Title | YES | Static text. | text element, `pdfTemplateRenderer.ts:941-942` |
| 4–5 Customer name / address | YES† | Typed keys `…job.customerName`, `…job.customerAddress`. Thai prints through Sarabun (see f). | `calibrationRecordService.ts:725-726` |
| 6–11 Equipment name, manufacturer, model, serial, ID, accessories | YES† | Typed keys `…item.name/manufacturer/model/serialNumber/assetTag/accessories`. A blank value counts as missing (`isEmpty` → not valid), so the "missing data" dialog opens and a blank prints empty or "-" (see j). Excel prints "-" for blank. | `calibrationRecordService.ts:733-744`; `pdfDataResolver.ts:207` |
| 12 Mode of calibration (combined) | NO | No frozen value and no way to join "Tension and Compression" from the ticked directions (the Force fixture has no mode field; no text joining; no conditions). | fixture summary fields `forceIso7500Template.ts:229-247`; no `condition` use in renderer (0 matches) |
| 13 Calibration range | NO | No summary field for smallest non-zero / largest point; no text joining ("2-50 kN"). | same as row 12 |
| 14 Condition of machine | PARTLY | Not stored as a value. Commit refuses an Abnormal record, so every committed record is Normal; a static "Normal" would be correct today but is not derived. | `calibrationRecordService.ts:1206-1208` |
| 15 Location | YES† | `…item.machineLocation`. | `calibrationRecordService.ts:739` |
| 16 Received date | YES† | `…job.receivedDate` is a string; ISO `yyyy-mm-dd` prints DD/MM/YYYY, any other string prints as stored. The stored format is UNVERIFIED (check a Job). | `pdfTemplateRenderer.ts:897-913`; `types/index.ts:1228` |
| 17 Calibration date | NO | Not in the record. The Job item has `calibrationDate` but the snapshot does not copy it. | snapshot type `types/index.ts:1230-1241`; builder `calibrationRecordService.ts:720-746`; Job field `types/index.ts:367-368` |
| 18 Issued date | PARTLY | Excel's cell (JobSetup B9 "Completed") is blank in the sample, so it printed "-". The record has `approvedAt`, which could stand in if the owner says so (Q5). | `types/index.ts:1392` |
| 19 Environmental condition | NO | The rounds are stored (`record.environment[].temperatureC`) but there is no mean/variation field (Excel W26/W29, 49A C17) and no text joining. The Force fixture has none. | `types/index.ts:1201-1210`; fixture 229-247 |
| 20 Calibrated by | PARTLY | Name = `…job.assignedStaff` (frozen). "Mr." and the title "Technician" are not stored (static text works). No signature in Excel for this person. O3 asks for reviewer + approver instead (Q3). | `calibrationRecordService.ts:730` |
| 21 Approved by | YES† | `record.approverSignature.signerName` (text) and `record.approverSignature` (image element; the renderer already accepts a `DigitalSignature` object). "Mr." and "Laboratory Manager" are not stored. | `types/index.ts:186-190, 1395`; `pdfTemplateRenderer.ts:1014-1065` |
| 22 Method sentence | PARTLY | The procedure number is `calibrationMethods` on the Job item (`types/index.ts:358`); the snapshot does not copy it. The sentence needs joining. | snapshot `types/index.ts:1230-1241` |
| 23–24 Static paragraphs | YES | Static text. | — |
| 25 Class table | PARTLY | No static-table element; build it from many text/line/rectangle elements. (Excel reads it from RelErr!A15:F18.) | element types `pdf-template-builder/types.ts:9-20` |
| 26 Legend | YES | Static text. | — |
| 27 Reference Standards | NO | `certificateStandardsList(record)` exists but nothing calls it from a PDF; no element prints it. | `certificateStandards.ts:9-10, 140-156`; only import is `calibrationRecordService.ts:67` |
| 28 Heading | YES | Static text (but see 51 for unticked directions). | — |
| 29 Machine resolution | NO | Needs value + unit joined. The values are frozen per direction (`directions[id].uucResolution/uucUnit`). Excel prints "0.01 kN" although the Job says unit N (Q7). | `types/index.ts:1266-1267` |
| 30 Mode (direction) | PARTLY | Static "Tension" on the Tension page works. A page cannot be hidden when the direction is unticked. | see answer (i) |
| 31 Lower limit | NO | `SUMMARY_LLV` is stored per direction (fixture :241-247) but the sentence needs 3–4 values joined. | fixture 241-247 |
| 33 Fi | NO | In `directions[id].rows` (`M_PT`), not in `record.rows`. | `renderRecordTable.ts:630` |
| 34 F Run 1–3 | NO | Same: columns `M_F1/F2/F3` exist in the direction rows (fixture :178-180) but the table cannot read them. | same |
| 37 k | NO | Column `M_K` exists (:208); same blocker. | same |
| 38 U | NO | Column `M_REPU` exists (:211, 2 significant figures); same blocker. | same |
| 39 Unit row | NO | Unit text comes from `directions[id].reportUnit`; the table's header units come from `record.columnUnits`. | `renderRecordTable.ts:620`; `types/index.ts:1256` |
| 40 Table notes | PARTLY | Static sentences YES; the F_N sentence needs `record.directions.T.summary.FN` joined into text. | — |
| 42 Classification table | NO | Same blocker; columns `M_QM, M_B, M_V, M_A, M_CLS` exist (:182-189). | same |
| 43 Residual force | NO | Inputs Z1–Z3 are frozen (`directions[id].inputs`) but the line needs averaging/joining; Excel's own value is `AVERAGE` of two of them. | `types/index.ts:1274` |
| 44 f₀ line | PARTLY | Values `SUMMARY_F0`, `SUMMARY_F0CLSN` are stored per direction; the line joins 3 values. Possible as separate elements. | fixture 232-237 |
| 45 Reversibility statement | NO | Text depends on whether Run 3′ was performed (`REC_REV`); no conditional text. | no `condition` use in renderer |
| 46–48 Class lines | PARTLY | Each ends in one stored value (`WORSTN`, `F0CLSN`, `CLS`): a static label element plus one value element works. | fixture 237-240 |
| 49 Remark | NO | Generated text from conditions; not in the template at all. | — |
| 50 End of Certificate | PARTLY | Static; Excel prints it conditionally (A159 only when no second direction). | — |
| 51 Second direction | NO | See answer (a). | — |

---

### 4b. Answers a–k (part of 4)

### a. Directions (O5)
**NO.**
- The record table reads only `record.rows` (`renderRecordTable.ts:630`; measuring: `pdfTemplateRenderer.ts:1304, 1343`). A record of a template with directions keeps `rows: []`; its points live in `record.directions[id].rows` (`types/index.ts:1341-1347`). `if (rows.length === 0) return;` (`renderRecordTable.ts:631`) means it **draws nothing**.
- `RecordTableElement` has no direction field (`pdf-template-builder/types.ts:342-410`). The words `directions` / `DIR_` appear nowhere in `pdfTemplateRenderer.ts`, `pdfDataResolver.ts`, `recordTemplatePrintService.ts`, `pdf-renderers/*` or the `pdf-template-builder` folder (0 matches each).
- What the data already gives: a committed record holds only ticked directions (`calibrationRecordService.ts:394-398, 507`), only non-blank rows (`:455-457`), and per direction: evaluated rows, `reportUnit`, `uucResolution`, `uucUnit`, `inputs`, `summary` (`:494-504`) and conversion snapshots. So "skip unticked, skip blank rows, own unit/resolution" is already decided at commit; the printer only has to read `directions[id]`.
- Unit per direction: not used by the table (headers use the record-level `columnUnits`, `renderRecordTable.ts:620`).

### b. Record-level values
- **Reachable today by typed key only** (generic dot path): record inputs `record.recordInputs.<ID>` (a boolean prints "Yes"/"No", `pdfTemplateRenderer.ts:935`); direction inputs `record.directions.<D>.inputs.<ID>`; direction summaries `record.directions.<D>.summary.<ID>`; the Job item and Job values in `record.contextSnapshot`; the temperature instrument `record.environmentInstrument.*`.
- **UUC_RES / unit:** frozen per direction (`uucResolution`, `uucUnit`, `types/index.ts:1266-1267`) and on `contextSnapshot.item.resolution/unit` (`:1238-1239`).
- **Not available:** a mean/variation for the temperature line, the calibration range, the mode of calibration, the calibration date and the method number (rows 12, 13, 17, 19, 22 above).
- The builder cannot browse any of these (no record keys in `dataSourceDiscoveryService.ts`); an author must type paths and a wrong path shows as missing data.

### c. Standards list
`certificateStandardsList(record)` (`certificateStandards.ts:140-156`) already returns the lines (thermometer first, then one per device; "-" for blanks; ranges joined), built only from frozen data (`:9-10`). To print it as a table:
1. A new element type (`pdf-template-builder/types.ts:9-20`; the `assertNever` in `renderElement` at `pdfTemplateRenderer.ts:680-683` will force a case), a renderer file, a pagination plan or a fixed-row decision, and an entry in `addPanelCatalog.ts`.
2. Cell text must go through `applyContentFont` with the real text, unlike the record table (see f).
3. The due date is a `Date`; it must use the same DD/MM/YYYY formatter (`formatDate`, `pdfTemplateRenderer.ts:690-732`).
4. Data: Traceability is set only via Equipment → Edit (`PHASE_49_STATUS.md` open item), so every real standard needs it filled before printing.
Size: medium. Nothing else is blocked on it.

### d. Status gating (O2)

| Status | Today | O2 says |
|---|---|---|
| draft | Refused outright (`recordTemplatePrintService.ts:42-46`). The Print button is not even shown (`RecordEntryPage.tsx:1560`). | Preview with a DRAFT watermark may be viewed (see Q1: does "before Approved" include a Draft that has no evaluated values?) |
| committed | Prints, red watermark "UNAPPROVED — NOT YET REVIEWED" (`:36`) | Preview, DRAFT watermark |
| reviewed | Prints, "UNAPPROVED — PENDING FINAL APPROVAL" (`:37`) | Preview, DRAFT watermark |
| approved | Prints clean (`:127-134`, no entry in `:35-39`) | Final certificate |
| superseded | Prints with "SUPERSEDED — SEE REVISION" (`:38`) | not stated |
| voided | **Prints clean.** Not in `WATERMARK_BY_STATUS`, not refused by `assertPrintable`, and the button condition is `status !== 'draft'` (`RecordEntryPage.tsx:1560`). Whether the page can open a voided record at all: UNVERIFIED (check by opening one in the recycle bin). | not stated |

Differences from O2: the wording ("UNAPPROVED…" vs "DRAFT"); a draft cannot be previewed; a **voided record can print as if approved**; "only Approved prints the final" is true only because it is the one status without a watermark — nothing blocks the clean print path other than that. The watermark is drawn after rendering, so it is a stamp, not a gate (`:127-134`).
Also: a draft record has no evaluated rows or summary (`rows: []`, `summary: {}`, see `types/index.ts:1375`); a draft preview needs the draft evaluated on the fly (the Test Data screen already does this, 49J), which the print path does not do.

### e. Signatures (O3)
Stored on the record: `reviewerSignature` and `approverSignature`, each `{ signatureData (PNG data URL from the drawing pad), signerName, signedDate }` (`types/index.ts:186-190, 1391, 1395`), written at review/approve (`calibrationRecordService.ts:1374-1379, 1399-1404`) and constrained by `firestore.rules:386-388, 403-405`. `signerName` is the signed-in user's name, not editable at signing (`RecordSignOffModal.tsx` header comment).
A PDF element can reach them by typed key: text `record.approverSignature.signerName`; image `record.approverSignature`, which the image renderer accepts as a `DigitalSignature` object (`pdfTemplateRenderer.ts:1014-1065`). That path is code-read only, UNVERIFIED by a test (verify by rendering a fixture record with a data-URL signature).
Not stored: "Mr./Ms.", the role title ("Laboratory Manager"), the signing date as a formatted line. Excel's left signature is the technician (Job's assigned staff, no image), not the reviewer — see Q3.

### f. Thai in an English frame (O4)
- **Text elements: yes.** `applyContentFont(pdf, text, …)` passes the real text, `pdfFontManager.applyFont` switches to Sarabun when the text contains Thai (`pdfFontManager.ts:131-143`), and `renderTemplateWithContext` registers the fonts first (`pdfTemplateRenderer.ts:258`). Customer name/address come from the Job, so they print correctly. If Sarabun cannot be loaded, Thai text **throws** with a message rather than printing garbage (`pdfFontManager.ts:138-141`).
- **Record table: no.** Every font call in `renderRecordTable.ts` passes an empty sample and the family `'Helvetica'` (`:550, 554, 568, 579, 589, 702, 715, 727, 754, 793, 821`; measuring `pdfTemplateRenderer.ts:1318, 1331, 1342`). So Thai in a record-table header, section label or text cell is drawn in Helvetica (garbage) and does **not** throw. For the Force table (numbers) this is not hit unless an author puts Thai in a column label; fixing it is small.
- Font path: `/fonts/Sarabun-*.ttf` first, then GitHub raw (`pdfFontManager.ts:24-30, 74-81`). The four font files exist in `public/fonts/` but that folder is **untracked** in git (`git status`: `?? public/fonts/`).
- Related risk, UNVERIFIED: labels use `′`, `ₙ`, `₀`, `q̄` (Report A80, A129; fixture labels such as "Std Run 3′"). `normalizePdfText` only maps `℃` and no-break space (`pdfTemplateRenderer.ts:777-785`). Helvetica may not draw `′ₙ₀`. Verify by rendering a header "Run 3′ Fₙ f₀" and looking at the PDF.

### g. Reprint stability (O8) — inputs read live at print time
| Input | Live or frozen | Evidence |
|---|---|---|
| The **PDF template** (layout, text, elements) | **Live.** Chosen from the full list at each print; edits and deletes change every future reprint. | `TemplateSelectorModal.tsx:48`; hard `deleteDoc` `pdfTemplateService.ts:246-249`, allowed by `firestore.rules:791` |
| Which template printed | **Not recorded anywhere.** `CalibrationRecord` has no template field; `pdfTemplateId` exists only on the Job. `PdfTemplate` has no status/archive and the service never writes `metadata.version`. | `types/index.ts:1287-1412`; `JobModal.tsx:196, 666`; `pdf-template-builder/types.ts:451-474` |
| Conversion rules | Live (`recordTemplatePrintService.ts:66-75, 85`), but a per-cell snapshot taken at commit wins when present (`renderRecordTable.ts:158-160`). The Force fixture has no `conversionEnabled` column (0 matches), so this does not affect it. | — |
| Company info (name, address, logo, phone…) | **Live** | `recordTemplatePrintService.ts:83-101` |
| Sarabun font files | Local file, else GitHub; not versioned | `pdfFontManager.ts:74-81` |
| Time zone for `Date` values (e.g. `approvedAt`) | Formatted in the viewer's local zone | `pdfTemplateRenderer.ts:699-713` (an ISO day-only string is handled to avoid a shift, `:909-912`) |
| The renderer's own code | Any later layout change moves old prints | inherent |
| **Frozen:** recorder template version, rows, summaries, standards, instrument, signatures, context snapshot | Frozen | `recordTemplatePrintService.ts:49-57`; `certificateStandards.ts:9-10` |
| Method number / calibration date, if added naively from the Job | Would be live | rows 17, 22 |

### h. Template choice
By hand each time. `TemplateBasedRecordPdfGenerator` opens `TemplateSelectorModal` with `scope="calibrationRecords"` (`TemplateBasedRecordPdfGenerator.tsx:34, 61-70`), which lists every template whose scope is `calibrationRecords`, `global`, or unset (`TemplateSelectorModal.tsx:57-60`). The pick is not saved. Nothing links a PDF template to an equipment type or to a recorder template (the Properties Panel's `recorderTemplateId` is authoring-only, `pdf-template-builder/types.ts:347-354`). Scope "Calibration certificate (Record)" exists (`templateModules.ts:15`).

### i. Pagination with two direction tables of up to 21 rows
ADR-004's model: one **sub-page** per slice; a template page emits `max(splitCount)` of its dynamic elements (`pdfTemplateRenderer.ts:387-399`); positions are fixed and there is no displacement (`ADR-004:74-79`); static elements repeat on every sub-page by default (`:347-349`).
Limits that bite:
1. **Space.** A4 is 595×842 pt; the table viewport defaults to `pageHeight − y − 50` (`:351-356`, `:91`). A row is at least 18 pt (`renderRecordTable.ts:652`). 21 rows = 378 pt plus a header of ≥ 36 pt (section band + column band) ≈ 414 pt. Two tables = ≈ 828 pt > the 792 pt below the top margin even with nothing above them. **Two direction tables cannot share one A4 page**; the Excel also puts one table per page (helper labels V76 "Page 3", V164 "Page 5").
2. **Fixed pages, no conditions.** Each direction needs its own template page(s). The renderer never evaluates `condition` (0 matches), so the page for an unticked direction would print with its heading and an empty frame. O5 "an unticked direction does not print" needs a new page/element rule.
3. **Overlap/duplication.** Two dynamic tables on one page share one sub-page count; the one that finishes first is re-drawn **in full** on the later sub-pages when `repeatOnOverflowPages` is on (default) (`:595-597`).
4. **Row cap.** The prompt says "up to 21"; the code has no cap (`allowRowAdd`), and the Force fixture starts with `defaultRowCount: 10` (`forceIso7500Template.ts:254`). The Excel reserves **20** rows per direction (Report rows 82–101 and 131–150). At 20 rows one table fits one page.
5. Wide tables never split across pages (ADR-004:137-139); 8 columns on A4 portrait are fine.
6. Per direction the Excel prints two tables (results, classification) → with two directions that is four table pages plus the front page. Header repeat per slice works (`computeTableRowSlices` starts each slice with the header height, `:361-385`).

### j. Missing data and `continueWithNA`
- Validation covers only elements with a `dataSource`; it does not look at record-table cells (`pdfDataResolver.validateTemplate`, `pdfDataResolver.ts:515`).
- "Continue" sets `showMissingDataAsNA` (`recordTemplatePrintService.ts:122-125`). The print service passes `missingDataLabel: 'N/A'`, but the renderer **never reads** that option (declared at `pdfTemplateRenderer.ts:50`, no other use); it prints its own constant **"-"** (`:90, 939, 995`). So the prompt's "N/A" is wrong: the certificate shows "-" (like the Excel).
- Could a "-" reach an Approved certificate unnoticed? The person printing sees the warning dialog first (`useTemplatePdfWorkflow.ts:104-120`) and clicks Continue (`:122-126`); nothing stops this for an Approved record, nothing records the choice, and nothing on the PDF marks that data was missing. A genuinely empty value (e.g. blank ID) counts as missing too (`pdfDataResolver.ts:207`), so the dialog will appear on routine certificates and may be clicked through.

### k. Numbers (O7) and dates (O9)
- **Stored, not recomputed.** `renderRecordTable` reads `row[col.key]` from the committed rows (`:734-735`) and imports no evaluator. The committed values are the evaluated cells (`calibrationRecordService.ts:471-483`); an error aborts the commit (`:476-477`).
- **Rounding function:** number columns with an explicit format use `value.toFixed(decimals)` (`recordingGridDocument.ts:412-417`); an unformatted formula column uses `Number(value.toFixed(4))` and drops trailing zeros (`:396-402, 436`); an unformatted number column prints `String(value)` (`:437`). The engine's Excel-style `roundHalfAwayFromZero` (`numeric.ts:31-36`) is **not** used for display.
- **Check against Excel:** I rounded the 186 values in `PHASE_49I_EXCEL_VALUES.md` that the Report prints with fixed decimals (F 2, q/b/v 3, a 4, k 2, U 2) both with `toFixed` and with an Excel-style 15-digit half-away rule: **0 differences** (scratch script, not in the repo). `toFixed` does differ on decimal halves that binary cannot hold (`(1.005).toFixed(2)` = "1.00", `(2.675).toFixed(2)` = "2.67", where Excel gives 1.01 and 2.68; checked in node). Whether a real certificate ever hits that: UNVERIFIED beyond the sample; verify by running the same comparison on each new golden set.
- **Fixed decimals:** the Force fixture sets no `numberFormat` on its formula columns (`forceIso7500Template.ts:177-212`), so the table would print "at most 4 decimals, no trailing zeros" (e.g. "5" where Excel prints "5.00"). A per-column format fixes it.
- **No thousands separator:** `NumberFormat` is `{ notation, decimals }` only (`types/index.ts:591-595`); Excel prints `#,##0.00` / `#,##0` (Report C82, E82). Matters when a direction's unit is N (values ≥ 1000).
- **Dates:** a text element prints a Date, Firestore timestamp or ISO string as DD/MM/YYYY with the Gregorian year unless the element names its own format (`pdfTemplateRenderer.ts:897-913`; `formatDate` default `'DD/MM/YYYY'`, `:913`). Excel prints "September 11, 2026" (Report G24); O9 overrides it.

---

## 5. Gaps, smallest first

| # | Gap | Serves | Size | Depends on |
|---|---|---|---|---|
| G1 | Voided record prints clean; add a watermark/refusal for `voided` | O2 | small | — |
| G2 | Watermark wording "UNAPPROVED…" → "DRAFT" | O2 | small | Q1 |
| G3 | Record table: pass the real cell text to `applyContentFont` (Thai) | O4 | small | — |
| G4 | Sarabun files are untracked in git (`public/fonts/`) | O4, O8 | small | owner commit decision |
| G5 | Missing-data label is "-" while the call site says "N/A"; decide the wording and whether an Approved print may continue | O2 | small | Q10 |
| G6 | Per-column fixed decimals for the Force table (template change) | O7 | small | — |
| G7 | Thousands separator in `NumberFormat` | O7 | small | Q12 (is it needed: N vs kN) |
| G8 | Check glyphs `′ₙ₀q̄` in Helvetica | O1, O7 | small | — |
| G9 | Freeze calibration date, calibration method (and agreed issued date) in the context snapshot at record creation | O1 | medium | Q5; touches `types/index.ts:1218-1243` and `buildContextSnapshot` |
| G10 | Record table reads `record.directions[id]` (rows, unit, conversion snapshots), skips unticked/empty | O5 | medium | — |
| G11 | Hide a page/element when a direction is absent; "End of Certificate" rule | O5 | medium | G10 |
| G12 | Record keys in the builder's field browser (so authors do not type paths) | O1 | medium | — |
| G13 | Standards-table element printing `certificateStandardsList` | O1, O9 | medium | — |
| G14 | Signature block (name + image + date) for reviewer/approver | O3 | medium | Q3, Q4 |
| G15 | Draft preview: evaluate a draft on the fly and print with a DRAFT watermark, without committing | O2 | medium | G10; Q1 |
| G16 | Template-side fields for mode, range, environment line (summary fields) | O1 | medium | owner edits the Force template; Q6 |
| G17 | Composed/conditional text (ADR-017 D9 `report-block-text`) for rows 12, 13, 19, 29, 31, 43–49 | O1, O7 | large | G16 |
| G18 | PDF template versioning, archive-on-delete, and a record field naming the template version used | O8 | large | Q14; touches `firestore.rules` |
| G19 | Automatic template choice for Force records (equipment type or default) | O1 | small–medium | Q13 |

---

## 6. Proposed split

The Force template and the golden comparison use the existing fixtures (`forceIso7500Template.ts`, `forceIso7500Excel.ts`, 49I values), so most gates need no Firestore and no real record. **Only an admin test record exists and a real commit takes a real certificate number**, so the on-screen check of the final PDF cannot use a committed record until the lab is ready. 50C therefore includes a path that prints from a computed record without committing.

| Phase | Goal | Tasks (≤5) | Gate first | Testable before real use? |
|---|---|---|---|---|
| **50B** Direction-aware record table | A record with directions prints one table per ticked direction | 1) element gets a direction id; 2) read `directions[id]` rows/unit/conversion snapshots; 3) skip absent or empty direction; 4) Thai text through `applyContentFont`; 5) per-column decimals in the Force fixture | A test that renders the fixture two-direction record (fixtures from 49I) and compares every cell text to the Excel golden values | **Yes**, fully (fixtures) |
| **50C** Frozen certificate facts + preview without commit | Everything printed is frozen on the record; a draft can be previewed | 1) freeze calibration date and method (and issued rule); 2) mean/variation and range/mode fields in the Force template; 3) print from an evaluated draft or Test Data (no commit); 4) DRAFT watermark | A test that a record created before the change still loads and prints | **Yes** for the print engine; the commit-side change needs one admin test record |
| **50D** Composed and conditional text | Lines like "Temperature 25.4 ± 0.4 °C", the lower limit sentence and the remark can be built | 1) build ADR-017 D9 `report-block-text`; 2) record keys in the field browser; 3) page/element hidden when a direction is absent; 4) End-of-Certificate rule | A test that each Report sentence in rows 12, 13, 19, 29, 31, 43–49 equals the Excel text for the golden record | **Yes** (fixtures) |
| **50E** Standards table and signature block | Standards list and the two signatures print | 1) standards-table element on `certificateStandardsList`; 2) signature block (name, image, date); 3) DD/MM/YYYY everywhere; 4) fixed-row vs paged decision | A test that a fixture record with two devices + a thermometer prints 3 lines, "-" for blanks | **Yes** (fixtures); the real Traceability data must be filled before real use |
| **50F** Print gate by status | Only Approved prints final; the rest print as previews; voided is handled | 1) status table from Q1/Q11; 2) watermark wording; 3) voided; 4) missing-data rule for an Approved print; 5) tests for every status | Table-driven test over all six statuses | **Yes** (synthetic records) |
| **50G** PDF template versions (O8) | A reprint looks the same after the template is edited or deleted | 1) immutable template versions; 2) delete → archive; 3) record stores template id + version when first printed final; 4) rules | A test that edits and deletes the template and reprints identical bytes of layout | **Yes** with mocks; rules test needs the emulator pattern already in the repo (`firestoreRulesPdfTemplates.phase48g.test.ts`) |
| **50H** Force certificate template + golden check | The real template, laid out like the Report, matches the Excel | 1) owner builds the template (guide in Thai); 2) golden comparison of every printed string; 3) Thai customer test; 4) page count for 1 and 2 directions | The golden comparison first | Test part yes; the visual check needs a committed record or the 50C preview path |

Order: 50B → 50C → 50D → 50E → 50F, with 50G independent (can run any time before real use), then 50H.

---

## 7. Questions for the owner (about the lab and the certificate)

1. **Preview before approval.** Which records may show the DRAFT-watermarked preview? (a) Also a Draft that is still being typed (computed on screen, nothing saved) · (b) Only committed and reviewed ones · (c) Both.
2. **Certificate number.** Which number goes on the certificate? (a) The number given at commit (record number) · (b) The certificate number typed on the Job item (what the Excel prints) · (c) Other.
3. **Left signature.** The Excel prints "Calibrated by: the technician (Job's assigned staff)" and "Approved by: Laboratory Manager". O3 says reviewer and approver. Which? (a) Reviewer + approver, both with signature image · (b) Technician (name only) + approver (as the Excel) · (c) Technician, reviewer and approver.
4. **Titles under names.** "Technician" / "Laboratory Manager" and "Mr./Ms.": (a) fixed wording on the template · (b) taken from each person's position.
5. **Dates.** Calibration date = (a) the date typed on the Job item · (b) the commit date · (c) a date typed on the record. Issued date = (a) the approval date · (b) the date printed · (c) left "-" as in the sample.
6. **What is printed.** The Report prints items O6 says are not printed: % of F_N, Run 3′ (decreasing) column, mean standard force, calibration curve with `F = aR + b`. Confirm they are **dropped** (yes / no, per item). Also decide: the residual-force line, the reversibility statement and the generated Remark — printed or not?
7. **Resolution wording.** The Job says resolution 0.01 with unit **N**; the Excel prints "0.01 **kN**". Print (a) "0.01 N" as on the Job · (b) the converted "0.00001 kN" · (c) the Excel text as is. (The lower-limit line uses the same convention.)
8. **Date style.** Confirm O9 (DD/MM/YYYY) also applies to the standards' due dates and every other date, replacing "December 4, 2026".
9. **One direction.** When only one direction is ticked, the certificate has (a) no page for the other · (b) a page marked "not performed".
10. **Missing information.** If a field is blank (e.g. ID), should an **Approved** certificate (a) print "-" after a warning (as now) · (b) refuse to print until it is filled.
11. **Voided and superseded records.** May they print? (a) Neither · (b) Superseded with a "SUPERSEDED" stamp, voided never · (c) Both with a stamp.
12. **Calibration points.** What is the most points you calibrate in one direction (the Excel has room for 20)? And do you ever report in N (values of 1,000 or more, needing "1,000")?
13. **Choosing the layout.** For a Force record, (a) the program picks the Force certificate layout automatically · (b) the person picks each time (as now).
14. **Changing a layout later.** Should a layout edit (a) create a new version automatically on every save · (b) only when you press Publish; and must an old certificate always reprint with the layout it was approved with?

---

## 8. Things in the prompt that proved wrong or unverifiable

1. **Search string `Report!`** matches nothing in `FORCE_RECORD_FINAL_CELLS.md`. The sheet starts at the heading `## Sheet: Report` (line 3528) and ends at line 4592.
2. **`report-block-table` and `report-block-text` do not exist** as PDF elements. `PdfElementType` has 11 types (`pdf-template-builder/types.ts:9-20`) and the `renderElement` switch has no such case (`pdfTemplateRenderer.ts:646-684`). ADR-017 D9 is Accepted but unbuilt (`ADR-017:118-123`). Report blocks exist only on the recorder side (`reportBlocks`, trace, validation).
3. **`pdfDataResolver` has no "record / recordTemplate data sources".** It only has a generic dot-path walk (`pdfDataResolver.ts:298-307`).
4. **`continueWithNA` does not print "N/A".** `missingDataLabel` is ignored; the renderer prints "-" (`pdfTemplateRenderer.ts:90, 939, 995`).
5. **O8 "Deleting a PDF template archives it" is not how it works today.** Deleting is a hard delete (`pdfTemplateService.ts:246-249`, `firestore.rules:791`), and no template version is remembered. O8 is a requirement, not an existing behaviour.
6. **"Up to 21 rows"** is not a code limit (none exists); the Excel Report has room for 20 per direction.
7. **O6 conflicts with O1.** O1 says follow the Report layout, but the Report prints % of F_N, the mean, the Run 3′ column and the calibration curve, which O6 says are not printed (Q6).
8. **O3 differs from the Excel.** The Report's two signature blocks are the technician and the approver (K30/A30), not reviewer and approver (Q3).
9. **Report A76 prints "0.01 kN"** although JobSetup says resolution 0.01 in **N**. The status file already records the same unit error for A77 only; A76 has it too (Q7).
10. **Prompt facts that were correct:** the sizes and dates of `recordTemplatePrintService.ts` (6,475 bytes, 2026-08-18) and `renderRecordTable.ts` (39,867 bytes, 2026-08-24); `assertPrintable` at `:42-46`; the watermarks at `:35-39`; `resolvePinnedTemplate` at `:49-57`; the live rules at `:66-75, 85`; the render call at `:122`; `certificateStandardsList` at `certificateStandards.ts:140` with no PDF caller; scope "Calibration certificate (Record)" in `templateModules.ts:15`.
11. **Not read:** 48F's RESULT file (the scope was confirmed from code instead). **Not verified:** the format of `receivedDate` as stored on real Jobs; whether the page can open a voided record; glyph support for `′ₙ₀` in Helvetica; whether the typed-key paths print correctly end-to-end (no test uses `dataSource` with a record — `recordTemplatePrintService.test.ts` has 0 matches).
12. **Files read beyond the list**, with the reason: `calibrationRecordService.ts` (commit, snapshot, signatures: where values are frozen), `recordingGridDocument.ts` and `numeric.ts` (rounding), `pdfFontManager.ts` (Thai), `TemplateSelectorModal.tsx`, `useTemplatePdfWorkflow.ts`, `pdfTemplateService.ts`, `firestore.rules` (template choice, delete), `ElementPropertiesPanel.tsx` and `dataSourceDiscoveryService.ts` (can an author pick record fields), `forceIso7500Template.ts` (which columns/summary fields exist), `PHASE_49I_EXCEL_VALUES.md` (rounding check), the JobSetup part of the cell dump (where Excel gets each value).

---

## 9. Closing checks

**`npm test` again (after writing this file):** Test Files **169 passed (169)**; Tests **3086 passed (3086)**; duration 46.89 s. No `FAIL`. **Equal to the baseline** (169 files, 3086 tests).

**`git status`:** 210 entries before this file was written, 211 after. A `diff` of the two `git status --porcelain` snapshots shows exactly one added line:

```
?? docs/PHASE_50A_RESULT.md
```

Every other entry is unchanged. No tracked file was modified by this phase; no commit, stash, branch switch or Firestore access was made. The only other things written are scratch files in the session's temp folder (`roundcheck.js`, status snapshots, test logs), outside the repo, and the gitignored `test-results/vitest-report.json` that `npm test` always rewrites.
