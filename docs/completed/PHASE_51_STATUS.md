# Phase 51 (record table columns, standards rows): status

Last updated: 2026-10-19 (51 closed: planner-verified + owner screen check). Branch feature/trace-ui, HEAD 53d04b2 plus uncommitted work
(the owner commits on their own timing). Each phase's details are in its RESULT file.
Replaces `PHASE_50_STATUS.md` (Phase 50 is closed; that file is now in `docs/completed/`).

## How to resume in a new chat
1. Open a new chat in the LIMS-New project. Attach the latest RESULT file (or say which phase).
2. Press "Add folder" → `C:\Users\seela\Desktop\LIMS-New`.
3. The planner reads this file, project memory, and the RESULT files in `docs/completed/`.

## Phases in this series
| Phase | What it delivers | Status |
|---|---|---|
| 51 | Record Table column width (Auto / Equal / Custom %) and per-column body alignment (Left / Centre / Right); the Reference Standards table draws the header plus only the lines that hold a standard. Follow-up: printed header cell text editable in the builder; script drops the duplicated "(%)". Tests 212 / 3663, tsc 0; only the owner-approved test lines edited (50E standards x2, 50H2 header x2). Files in docs/completed/ | **closed 2026-10-19** (planner-verified, owner screen check passed) |

## Current
Nothing in flight. **Next: Phase 52 (owner asked 2026-10-19, not yet interrogated/written)** — see below.

## Next — Phase 52: PDF logo is not the one in Company settings
Owner report 2026-10-19: Company settings shows the new logo (mark + "SCS · INSTRUMENTS" + Thai company
name); PDFs print the old mark-only logo.
Cause, verified by the planner in code 2026-10-19 (re-confirm in Task 1):
- Company settings uploads to Storage and saves/shows `logoUrl` only (`companyInfoService.ts:161-183`,
  `CompanyInfoSettingsModal.tsx:68`). Nothing in src/ writes `logoBase64`.
- Template PDFs read the old stored field `logoBase64`: `recordTemplatePrintService.ts:106` (certificates),
  `pdfTemplateRenderer.ts:3498` (Job PDFs), `staffPdfService.ts:106`, `documentsTemplatePrintService.ts:49`.
- Equipment exports already read `logoUrl` through `loadLogoBase64` (`equipmentExportService.ts:219, 450, 562`),
  so they show the new logo.
Proposed fix (owner has not yet answered): the four template-PDF paths take the logo from `logoUrl` the same way
as Equipment export, falling back to `logoBase64` when there is no `logoUrl`. No Firestore data change.
Consequence the owner must accept: EVERY template PDF (incl. daily Job PDFs) switches to the new logo; where a
header already prints the company name beside the logo, the name will appear twice. Force certificate logo
box is 150×50, aspect kept.

## Owner decisions (2026-10-19)
- Record table column width per table: Auto (default) / Equal / Custom % (scaled to fill); no 36 pt floor in Equal/Custom.
- Body alignment per column: Left / Centre / Right; not set = numbers right, text left. Header cells stay centred.
- Decimals stay in the recorder template Number format (no PDF-level decimals).
- Standards table: header + only used lines, row height = height / 7; reprints of approved certificates change too (accepted).
- Printed header cell TEXT is now editable in the builder (rows/spans are not) — replaces 50H2A "no header editor".
- Classification header row 1 reads "Relative Error" / "Relative Resolution" (no "(%)"; the unit row already prints %).

## Open items found by 51 (not scheduled)
- Builder canvas preview of the Standards table still draws six empty rows; its comment (`PdfTemplateBuilderCanvas.tsx:84-118`) says "always prints" six. Preview only.
- `phase50eStandardsTable.test.ts:8-10` header comment still says six line rows; `phase50eStandardsTableRender.test.ts:68` imports an unused `STANDARDS_TABLE_ROW_COUNT`. Comment/import only.
