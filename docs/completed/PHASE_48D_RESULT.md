# Phase 48D — Result: one Add panel, readable Layers

**Status:** built 2026-10-07, all tests, tsc and build clean. **Not deployed, not committed.**
Owner browser checks (a)–(e) below are still open: the dev server shows the login page, and
Claude cannot sign in with the owner's account.

## Stop gate and pre-work

| Check | Result |
|---|---|
| Working directory | `C:\Users\seela\Desktop\LIMS-New` ✔ |
| `git merge-base --is-ancestor 53d04b2 HEAD` | passes (HEAD **is** 53d04b2) ✔ |
| `docs/completed/PHASE_48B_RESULT.md` | present ✔ |
| `docs/PHASE_48C_RESULT.md` | present ✔ (left in `docs/`) |
| `git branch` | `* feature/trace-ui` (others: feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git worktree list` | ONE: `C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]` |
| `git log --oneline -3` | 53d04b2 Phases 47A-47B… / 39a7f66 Phases 45B-46H… / 3158461 Phase 45A… |
| `git status` | 48A–48C uncommitted work present, as expected; left alone |
| Dev server | PID 23792 `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (parent PID 35000 `npm run dev`). Nothing runs from LIMS-New-Backup. Other node processes are the PDF-viewer MCP server (npx cache), not the app. |

Note: CLAUDE.md's checklist expects `master`; the working branch is `feature/trace-ui`, as in
the previous phases. Nothing was switched.

## Tests, tsc, build

| | Before (baseline) | After |
|---|---|---|
| `npm test` | 115 files / 2250 tests, all pass | **120 files / 2356 tests, all pass** |
| `npx tsc --noEmit` | exit 0 | exit 0 |
| `npm run build` | ✓ (chunk-size warning only) | ✓ (same warning) |

No existing test was modified. The existing `PdfTemplateBuilderModal.test.tsx` (48A) passes
unchanged.

One full run (the first after the change) reported **1 unhandled error** with all tests
passing. It did not come back in 5 further full runs, 5 targeted runs of the builder tests, or 4 full runs after the stub below (including the final `npm test`), and its stack was not
captured, so **its cause is not confirmed**. Likely candidate (found after): jsdom has
`requestAnimationFrame` but no `Element.prototype.scrollIntoView`. The builder's existing
select effect calls `row.scrollIntoView` one frame after a selection, so a frame that fires
while a test is still waiting throws outside the test. The new 48D builder test selects rows
and then waits for a save, which makes that timing possible. The new test file now stubs
`scrollIntoView` in `beforeEach`. Production code is unchanged for this.

New tests (106):
- `src/modules/pdf-template-builder/__tests__/addPanelCatalog.test.ts` (74): coverage
  (every non-spreadsheet component exactly once, Documents Index Table once), no spreadsheet,
  category order, "(one instrument)" names, **65 "same element as Sections" cases (one per
  component item)**, every registry copy of the Documents table equals the listed one, basic
  type strings, page counter equals the old "1/N" element, customer fields = Customer Address
  with only the key swapped.
- `src/modules/pdf-template-builder/__tests__/layerNames.test.ts` (8): each rule in 4b,
  including the 30-character cut, multi-line and CRLF static text.
- `src/modules/pdf-template-builder/components/__tests__/AddElementPanel.test.tsx` (6):
  collapsed start, "serial" search, case-insensitive search, one onAdd per click, **every
  component item clicked through the real panel deep-equals the Sections element (65)**,
  basic items pass the toolbar strings.
- `src/components/__tests__/PdfTemplateBuilderModal.phase48d.test.tsx` (13): toolbar has no
  add buttons (edit tools stay), tabs Add/Layers/Pages, adding from Add keeps the Add tab
  (checked by mutation: disabling the suppression makes this test fail), a non-add selection
  still switches to Layers, readable names, rename + Enter → saved `layerName: 'Header logo'`
  with nothing else on the element changed, one undo restores, empty rename removes the key,
  Escape cancels, blur saves, shortcuts don't fire while typing, duplicate keeps the name,
  search filters rows, hides reorder arrows and keeps "Layers (N)".
- `src/services/__tests__/pdfTemplateRenderer.phase48d.test.ts` (5): contact person, phone
  and email print the sample job's value; the same text elements with and without
  `layerName` give **identical** jsPDF `text` calls (all arguments, not only the strings).

## Files changed

Only the files the prompt allows:

| File | Change |
|---|---|
| `src/components/PdfTemplateBuilderModal.tsx` | toolbar add groups and left toolbox removed; tabs; Add tab; tab-switch effect; Layers block; `handleElementAdd` returns the new id; two new handlers |
| `src/modules/pdf-template-builder/types.ts` | `layerName?: string` on `PdfElement` (+2 lines, diff below) |
| NEW `src/modules/pdf-template-builder/addPanelCatalog.ts` | the catalogue (230 lines) |
| NEW `src/modules/pdf-template-builder/components/AddElementPanel.tsx` | the Add tab (87 lines) |
| NEW `src/modules/pdf-template-builder/layerNames.ts` | `layerDisplayName` (34 lines) |
| NEW tests (5 files above), NEW `docs/PHASE_48D_RESULT.md` | |

Not touched: section files, sectionRegistry, dataSourceDiscoveryService, PdfElement.ts,
canvas, ElementPropertiesPanel, renderer, pdfDataResolver, pdfTemplateService, rules, data,
SectionPanel.tsx (kept, no longer rendered). Nothing deleted.

### `types.ts`
```diff
   lockAspectRatio?: boolean;
+  /** Editor-only name shown in the Layers list. Never read by the renderer. */
+  layerName?: string;
   [key: string]: any; // Type-specific properties
```

### `PdfTemplateBuilderModal.tsx`
The modal already carries uncommitted 48A work, so `git diff` mixes both phases. The 48D
changes, by location (actual lines now; file is 1,299 lines, was 1,320):

- **Imports (:10-12):** `SectionPanel` import → `AddElementPanel`; `getElementLabel` dropped
  from the PdfElement import (no longer used here); `layerDisplayName` added.
- **State (:90-106):** `selectedSectionId` removed (it only fed SectionPanel). Tab type is now
  `'add' | 'layers' | 'pages'`, default `'layers'`. New: `addedFromPanelIdRef`,
  `renamingLayerId`, `renameDraft`, `layerFilter`, `renameCancelledRef`.
- **Tab-switch effect (:491-512):** if the selection is exactly the element just added from
  the Add tab, return without switching tabs (the ref is cleared on the next selection
  either way). Any other selection still switches to Layers and scrolls, as before.
- **`handleElementAdd` (:584-630):** unchanged logic; now returns the new id (`null` on the
  existing invalid-element path).
- **`handleAddFromPanel` (:633-636):** calls `handleElementAdd(payload)` and records the id.
- **`handleLayerRename` (:639-650):** one `updateActiveElements` call = one undo step,
  through `updateElement`. Unchanged name → no call (no empty undo step). Empty/blank name →
  the `layerName` key is removed from the element (not set to `undefined`).
- **Top toolbar:** the "Graphics / Shape tools" group and the "Data blocks" group (Text,
  Line, Rectangle, Image, Equipment Table, Documents Table, Record Table, Chart, 1/N) are
  removed. The "Tool groups" wrapper stays, because it also holds Edit actions, alignment,
  undo/redo and zoom; Scan, Save and close are untouched.
- **Left sidebar:** the "Toolbox" block (Graphics / Text + Data Blocks) is removed.
- **Tab bar (:968):** `['add', 'layers', 'pages']`.
- **Tab content (:1021-1023):** `{activeLeftSidebarTab === 'add' && <AddElementPanel onAdd={handleAddFromPanel} />}`
  replaces the SectionPanel block.
- **Layers block (:1026-1130):** header `Layers ({activeElements.length})` unchanged; a
  "Search layers…" box above the list; rows filtered by display name (index numbers stay
  those of the full list); reorder arrows hidden while a filter is set; the row name is
  `layerDisplayName(element)`; double-click the name → inline input (autofocus, text
  selected), Enter saves (via blur), blur saves, Escape cancels. The select button is still
  the row's last button, which the 48A test relies on. The empty-list hint now reads
  "No elements yet. Add from the Add tab."

**SectionPanel importers after 48D:** none in source. Only the 48A test still names it, in a
`vi.mock(...)` (`src/components/__tests__/PdfTemplateBuilderModal.test.tsx:44-45`). That mock is now
harmless; delete it in the cleanup phase together with `SectionPanel.tsx`.

## The final catalogue

| Category | Items (as shown) |
|---|---|
| Basic | Text · Line · Rectangle · Image · Chart |
| Company / Lab | Company Logo · Company Name · Company Address · Company Phone · Company Email |
| Customer | Customer Name · Customer Address · Contact Person · Customer Phone · Customer Email |
| Job | Request No. · Job Title · Job Status · Assigned Staff · Job Date · Appointment Date · Start Date · Completion Date · Expected Finish Date · PO Number · Job Comments · Comments Box |
| Service | Service Requested · Statement of Conformity · Decision Rule · SoC reference PDF (URL) · SoC reference PDF (file name) |
| Instruments | Equipment Table · Equipment Count · Equipment Name (one instrument) · Manufacturer (one instrument) · Model (one instrument) · Serial Number (one instrument) · Asset Tag / ID (one instrument) · Location (one instrument) · Calibration Point (one instrument) · Calibration Methods (one instrument) · Accessories (one instrument) · Remark (one instrument) · Calibration Date (one instrument) · Certificate Number (one instrument) |
| Signatures & Approval | Work Authorization Statement · Customer Signature · Items Condition · Laboratory Capability · Staff Signature · Technical Reviewer Signature · Customer Signature Date · Staff Signature Date · Technical Reviewer Signature Date · Customer Signer Name · Staff Signer Name |
| Staff & Training | Full Name · First Name · Last Name · Email · Position / Title · Role · Status (Active / Inactive) · Staff ID (UID) · Print Date · Training Record Count · Training Records Table |
| Documents | Documents Index Table |
| Calibration Record | Record Table |
| Page & Footer | Footer Text · Page Number · Page X of Y · Footer Separator · Page Number (Header) · Page Counter (1/N) |

How items are built:
- **Basic** (Text, Line, Rectangle, Image, Chart, Equipment Table, Record Table): the type
  string goes to `handleElementAdd`, exactly as the toolbar did.
- **Component** items (65): `createPdfElement(def.type, 100, 100, def.defaultProperties)` of
  the registered definition, looked up by section id + component name, which is
  `SectionPanel.handleAddComponent`. The Documents Index Table references the job-information
  copy; all nine registry copies build the identical element (tested).
- **Customer fields:** the Customer Address component's `defaultProperties` with only
  `dataSource` replaced by `{ type: 'text', key }`. **All three pass the print test**
  (contact person ← `job.customerContact`, phone ← `job.customerPhone`, email ←
  `job.customerEmail`, mapped in `pdfTemplateRenderer.prepareJobData`). None left out.
- **Page Counter (1/N):** the toolbar's literal object (id `text-…`, 120×20, fontSize 9,
  centre, key `page.counter`). It was not built with `createPdfElement`, and still isn't.

Not in the catalogue: anything from "spreadsheet" (Spreadsheet Data / TREB). The old toolbar's
**Documents Table button** (`handleElementAdd('documents-table')`) has no item of its own; the
Documents Index Table component replaces it. Both build the same field values (checked by
reading `createPdfElement`: the component's defaultProperties equal the type defaults).

## `layerName` grep (Task 4a)

```
$ grep -rn "layerName" src/services/pdfTemplateRenderer.ts src/services/pdfDataResolver.ts \
    src/services/pdf-renderers/ src/services/recordTemplatePrintService.ts src/services/pdfTemplateService.ts
(no matches, exit 1)

$ grep -rn "layerName" src --include=*.ts --include=*.tsx | grep -v __tests__
src/components/PdfTemplateBuilderModal.tsx:638/643/646/647   (rename handler)
src/modules/pdf-template-builder/layerNames.ts:12/18
src/modules/pdf-template-builder/types.ts:57
```
The renderer and resolver never iterate element fields generically: there is no
`Object.keys/entries/values` over an element and no element spread. So `layerName` cannot
affect a PDF. The renderer test confirms identical jsPDF calls. Save keeps it:
`pdfTemplateService.updateTemplate/createTemplate` pass `pages`/`elements` through
`removeUndefined` only, and the Firestore rule for `pdf_templates` does not validate element
fields. Load keeps it: `withPaginationDefaults` spreads the element.
Copy / paste / duplicate keep it: `useClipboard` clones with `{ ...el }`.

## What in the prompt proved wrong or imprecise

1. **Fact 4, staff:** the component is named **"Status (Active / Inactive)"**, not "Status".
   The catalogue uses the real name.
2. **Fact 1 / Task 3b, "Tool groups up to Edit actions":** the `Tool groups` `<div>` (:835 in
   the old file) is the wrapper of the WHOLE centre toolbar, including Edit actions,
   alignment, undo/redo and zoom. Removing "Tool groups" literally would have removed every
   edit tool. Only the two inner add groups (:838-881) were removed.
3. **Fact 1, Page Counter:** the toolbar's 1/N element is a hand-written object, not
   `createPdfElement` output. "Exactly as the toolbar builds it" therefore means copying that
   literal into the catalogue. This is the only place an element shape is written out, and
   there was no ComponentDefinition to reference.
4. **Fact 2, ranges:** `handleElementAdd` runs to :613, not :600. Fact 3:
   `withUniversalDocumentsTable` is at :43-49, and discovery imports the registry at :7 and :11.
   Fact 4, job-information: `JobInformationSection.tsx` also lists its own Documents Index
   Table, which the registry strips and replaces. Harmless.
5. **Task 4d, "through the existing element-update path":** `handleElementUpdate` writes to
   the *selected* elements, not to a given row, and merges same-field edits within 500 ms. The
   rename instead targets the row's element by id, through `updateActiveElements` +
   `updateElement` (the same path `handleElementUpdate` uses underneath). An empty name
   removes the key instead of writing `layerName: undefined`.
6. **Rule 3 example:** `page.counter` IS a registered data source. The 1/N element therefore
   shows **"Page Counter (X of Y)"** in Layers (before: "Page X of Y").

Nothing found that alters a saved template (apart from `layerName`) or a PDF.

## Owner deploy (after the checks below pass)

```
npm run build
firebase deploy --only hosting
```
Then reload every open LIMS tab. Hosting only; no rules, no functions.

## Owner checks: use a NEW throwaway template and delete it afterwards

- (a) The top toolbar has no add buttons (no T / line / rectangle / image / tables / chart /
  1/N). The left side has no "Graphics / Text" or "Data Blocks" toolbox. Copy, Paste,
  Duplicate, alignment, Undo/Redo, zoom, Scan, Save and × are all there.
- (b) Open the **Add** tab, search "serial" → *Serial Number (one instrument)*. Click it → it
  appears on the page, and the Add tab stays open.
- (c) Clear the search: "Documents Index Table" appears once (under Documents), and there is
  no Spreadsheet category.
- (d) Layers: a typed text shows its words in quotes, and a data field shows its name (e.g.
  *Serial Number*). Double-click a row → type a name → Enter → the row shows it. Save, close,
  reopen → the name is kept.
- (e) Open an EXISTING template and Preview a PDF (do not save) → it looks the same as before.
