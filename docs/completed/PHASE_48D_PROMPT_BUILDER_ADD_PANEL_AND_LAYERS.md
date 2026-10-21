# Phase 48D — Template builder: one Add panel, readable Layers

## Model and effort
**Claude Opus 5.5 · Effort: High**
This changes the UI of the PDF template builder, a file with existing callers and tests.
The hard part is invisible: every element the new Add panel creates must be IDENTICAL to
what the old buttons and Sections tab created. If it differs, new templates print
differently. STOP if any change would alter what a saved template contains (apart from
the new optional `layerName`) or how any PDF renders.

## Context for a fresh session
Previous: `docs/completed/PHASE_48A_RESULT.md` (builder edit safety). 48B is closed.
48C (Job PDF preview) is built and waiting for the owner's browser checks. Its RESULT
is still in `docs/`; leave it there. 48C touched JobModal and
TemplateBasedPdfPreviewModal, not the builder.

**SEAM FREEZE (whole of Stage 1).** Do not change any of these:
- `pdfTemplateRenderer.renderTemplateWithContext`, `pdfDataResolver.validateTemplate`;
- `RecordTableElement`;
- `pdfTemplateService.getAllTemplates` / `updateTemplate` signatures;
- `TemplateBasedRecordPdfGenerator` props;
- `renderRecordTable.ts`, `recordTemplatePrintService.ts`, `templateIdRename.ts`.

**Owner decisions (2026-10-07):**
- D1. Elements are added from ONE place: an "Add" tab in the left sidebar, with a search
  box and categories by content. The top toolbar keeps only edit tools.
- D2. Layers show readable names: an automatic name, or one the user types. Double-click
  a row to rename it. The list has a search box.
- D3. Grouping is the NEXT phase (48E). Do not build any of it here.
- D4. Labels stay in English, like the rest of the app.

Verified facts (read 2026-10-07; locate by CONTENT, report actual lines):
1. `src/components/PdfTemplateBuilderModal.tsx` (1,320 lines). Elements can be added from
   three places today:
   - Top toolbar "Tool groups" (:835-882): Text, Line, Rectangle, Image, Equipment Table,
     Documents Table, Record Table, Chart and Page Counter ("1/N"). The "Edit actions"
     group follows at :883.
   - Left sidebar "Toolbox" (:974-1028, heading "Graphics / Text"): the SAME nine buttons
     again.
   - The "Sections" tab (:1086-1094) renders `SectionPanel`.
   - The tab bar (:1030-1047) shows `pages | sections | layers`. The default tab is
     'layers' (:98).
   - An effect (~:480-492) switches to the Layers tab whenever an element is selected.
     Adding an element selects it.
2. `handleElementAdd` (:569-600) takes a basic type string, a ComponentDefinition or a
   ready PdfElement.
   - `SectionPanel.handleAddComponent` (`modules/pdf-template-builder/components/SectionPanel.tsx:35-44`)
     builds the element itself, with `createPdfElement(def.type, 100, 100,
     def.defaultProperties)`, and passes the element.
   - So "what Sections creates" = `createPdfElement(def.type, 100, 100,
     def.defaultProperties)`.
3. Sections: `components/sections/index.ts` registers, in this order:
   - header, job-information, service-information, equipment, spreadsheet,
     work-authorization, comments, footer, staff;
   - `withUniversalDocumentsTable` (~:40-49) appends the SAME Documents Index Table
     component to every section, so it appears nine times;
   - "spreadsheet" (Spreadsheet Data) belongs to the old TREB recorder, which the owner
     decided to delete (2026-10-06).
   - The registry (`sectionRegistry.ts`) also feeds `dataSourceDiscoveryService.ts`
     (:7-8, :42), which the Properties panel's Data Source browser and the renderer's
     date/number detection use. The registry and every section file must NOT change.
4. The components per section (names as shown today):
   - header: Company Logo, Company Name, Company Address, Company Phone, Company Email,
     Page Number (Header);
   - job-information:
     - Request No., Job Title, Job Status, Customer Name (`job.customer`), Customer
       Address, Assigned Staff, Job Date, Appointment Date, Start Date, Completion Date,
       Expected Finish Date, PO Number;
     - its dataSources also list customer.contact_person, customer.phone and
       customer.email, which have NO component;
   - service-information: Service Requested, Statement of Conformity, Decision Rule, SoC
     reference PDF (URL), SoC reference PDF (file name);
   - equipment: Equipment Count, Equipment Name, Manufacturer, Model, Serial Number, Asset
     Tag / ID, Location, Calibration Point, Calibration Methods, Accessories, Remark,
     Calibration Date, Certificate Number. The Equipment Table is a toolbar button, not a
     component;
   - work-authorization: Work Authorization Statement, Customer/Staff/Technical Reviewer
     Signature (images), their Signature Dates, Customer/Staff Signer Name, Items
     Condition, Laboratory Capability;
   - comments: Job Comments, Comments Box;
   - footer: Footer Text, Page Number, Page X of Y, Footer Separator;
   - staff: Full Name, First Name, Last Name, Email, Position / Title, Role, Status, Staff
     ID (UID), Print Date, Training Record Count, Training Records Table.
5. Layers (:1097-1150):
   - Header text "Layers (N)" (:1099). The existing test
     `src/components/__tests__/PdfTemplateBuilderModal.test.tsx` asserts that text
     (:103, :111, :243, :245). That test also mocks the SectionPanel module (:44-45).
   - Each row shows `getElementLabel(element)` with its emoji stripped (:1143). Every
     static text shows "Static Text", and a data text shows its key turned into words.
   - Rows have reorder arrows. Click, Shift-click and Ctrl-click select through
     `handleLayerClick`.
   - `getElementLabel` (`models/PdfElement.ts:319`) is also used by the canvas
     (`PdfTemplateBuilderCanvas.tsx:505`). Leave it unchanged.
6. `PdfElement` (`types.ts:38-56`) has no name field. It has an index signature, so an
   optional `layerName?: string` is type-safe. The renderer reads elements by named
   fields only. Confirm that it never reads `layerName`.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_48D_PROMPT_BUILDER_ADD_PANEL_AND_LAYERS.md — this file
  - src/components/PdfTemplateBuilderModal.tsx: ONLY :90-120, :470-500, :560-620,
    :820-1160 (anchors from facts 1, 2, 5)
  - src/modules/pdf-template-builder/components/SectionPanel.tsx (whole, 143 lines)
  - src/modules/pdf-template-builder/components/sections/index.ts and types.ts
  - src/modules/pdf-template-builder/models/PdfElement.ts :1-60 and :300-412
  - src/components/__tests__/PdfTemplateBuilderModal.test.tsx

## STOP GATE — FIRST, BEFORE ANYTHING ELSE
This prompt runs ONLY in Claude Code on the owner's own PC, in
C:\Users\seela\Desktop\LIMS-New. A cloud/web session or a fresh clone from GitHub is
the WRONG copy.
STOP at once, change nothing, and reply only "Wrong copy — run this in Claude Code on
the PC folder C:\Users\seela\Desktop\LIMS-New" if ANY of these is true:
  - the working directory is not C:\Users\seela\Desktop\LIMS-New
  - `git merge-base --is-ancestor 53d04b2 HEAD` fails (HEAD may be 53d04b2 or a later
    commit by the owner; either is fine)
  - docs/completed/PHASE_48B_RESULT.md is missing
  - docs/PHASE_48C_RESULT.md is missing
NEVER suggest, ask for or run: commit, push, pull, clone, stash, checkout/switch of a
branch, `git rm`, or moving the work to a cloud/remote session. The owner commits
himself. Uncommitted changes in the tree are expected; leave them alone.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    git log --oneline -3
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup.

## Task 1 — Baseline
`npm test`, `npx tsc --noEmit`, `npm run build`. Expected 115 files / 2250 tests, all
clean. Else STOP.

## Task 2 — The catalogue (data only, the gate)
New file `src/modules/pdf-template-builder/addPanelCatalog.ts`:
  - It exports the categories, in this order, each with its items:
    - Basic: Text, Line, Rectangle, Image, Chart (basic types).
    - Company / Lab: the header section's Company items.
    - Customer: Customer Name, Customer Address. Also the customer.contact_person,
      customer.phone and customer.email data sources, as text elements built the way the
      section's text components are built — but ONLY if Task 6 proves each one prints
      the value from a sample job. List any that do not in the report and leave them out.
    - Job: Request No., Job Title, Job Status, Assigned Staff, Job Date, Appointment
      Date, Start Date, Completion Date, Expected Finish Date, PO Number, Job Comments,
      Comments Box.
    - Service: the service-information items.
    - Instruments: Equipment Table (basic type), Equipment Count, then the one-instrument
      fields (Equipment Name … Certificate Number), each item name ending with
      "(one instrument)".
    - Signatures & Approval: the work-authorization items.
    - Staff & Training: the staff items.
    - Documents: Documents Index Table, ONCE.
    - Calibration Record: Record Table (basic type).
    - Page & Footer: Footer Text, Page Number, Page X of Y, Footer Separator, Page Number
      (Header), and the Page Counter exactly as the toolbar builds it today (fact 1).
  - Items REFERENCE the existing ComponentDefinitions from the section registry, by
    section id and component name, or a basic type. Do not copy or re-type any
    defaultProperties.
  - Nothing from the "spreadsheet" section is listed.
  - A unit test (Task 6) must prove that every registered component outside
    "spreadsheet" appears exactly once. The one exception is the Documents Index
    Table, which is listed once in total.
  - Do not edit the section files, the registry or dataSourceDiscoveryService.
Nothing else starts until this catalogue and its test pass.

## Task 3 — The Add tab
  a. New component `src/modules/pdf-template-builder/components/AddElementPanel.tsx`:
     - a search box at the top that filters items by name, case-insensitive; while
       searching, categories with no match are hidden;
     - collapsible categories, all collapsed when there is no search;
     - clicking an item adds it. A component item builds its element exactly as
       `SectionPanel.handleAddComponent` does (fact 2) and passes it to the
       `onAdd` prop. A basic item calls `onAdd` with the type string, which reaches
       `handleElementAdd` exactly as the toolbar button did.
  b. In PdfTemplateBuilderModal:
     - Remove the add buttons from the top toolbar ("Tool groups" up to "Edit actions";
       fact 1). Keep every edit, align, undo/redo, zoom, Scan, Save and close control.
     - Remove the left-sidebar Toolbox block.
     - Tabs become `Add | Layers | Pages`. Add replaces Sections. The default stays Layers.
     - While the Add tab is open, adding an element keeps the Add tab open. The
       switch-to-Layers effect must not fire for the selection an add creates. Selecting
       on the canvas still switches to Layers, as now.
     - Stop rendering SectionPanel. Keep the file; it is deleted later in the cleanup
       phase. Report its remaining importers.

## Task 4 — Readable Layers
  a. Add the optional `layerName?: string` to `PdfElement` (types.ts). It is editor-only.
     Confirm with a grep that the renderer and pdfDataResolver never read it, and report
     the grep.
  b. One exported function `layerDisplayName(element)` in a new file
     `src/modules/pdf-template-builder/layerNames.ts`. It returns, in this order:
     1. the trimmed `layerName`, if one is set;
     2. for a text element with `staticText` and no dataSource: the text in quotes,
        first line only, cut at 30 characters with "…";
     3. for an element with `dataSource.key`: the data source's label from
        `getDataSourceDiscovery().getDataSource(key)`, when there is one;
     4. otherwise `getElementLabel(element)` with the leading emoji removed (today's
        name).
  c. Layers rows show `layerDisplayName`.
  d. Double-click a row's name to rename it:
     - an inline input opens with the current name;
     - Enter or blur saves it as `layerName`, as ONE undo step, through the existing
       element-update path;
     - Escape cancels;
     - an empty value removes `layerName`, so the automatic name comes back.
     The builder's shortcuts must not fire while typing (48A's isTypingInField already
     covers inputs).
  e. A search box above the list filters rows by display name.
     - While a filter is set, hide the reorder arrows, so the order cannot be changed
       from a partial list.
     - Keep the header text "Layers (N)" exactly, with N = all elements on the page.
  f. Copy, paste and duplicate keep `layerName` as-is. Nothing else changes in Layers.

## Task 5 — No change to PDFs or saved elements
  - Elements created from the Add tab equal those from the old paths (Task 6 test).
  - The builder still saves exactly the template it saved before, plus `layerName` where
    the user typed one.

## Task 6 — Proof
NEW tests (no existing test modified):
  - Catalogue:
    - every non-spreadsheet registered component appears exactly once, and the Documents
      Index Table once in total;
    - nothing from "spreadsheet" appears;
    - category order as in Task 2.
  - For EVERY catalogue component item: the element AddElementPanel creates deep-equals
    `createPdfElement(def.type, 100, 100, def.defaultProperties)` (ignore `id`).
  - Basic items call onAdd with the same string the toolbar used.
  - Customer contact, phone and email: render a template holding each one with a sample
    job that has them; the value is drawn. Include only the ones that pass (Task 2).
  - AddElementPanel:
    - typing "serial" shows Serial Number (one instrument) and hides unrelated
      categories;
    - clicking an item calls onAdd once.
  - Builder modal:
    - no add buttons remain in the top toolbar;
    - the tabs are Add / Layers / Pages;
    - adding from the Add tab keeps the Add tab open.
  - layerDisplayName: each rule in Task 4b, including the 30-character cut and a
    multi-line static text.
  - Layers:
    - double-click → type "Header logo" → Enter → the row shows it, and the saved
      template's element has `layerName: 'Header logo'`;
    - one undo restores the old name;
    - an empty rename restores the automatic name;
    - the search filters rows, and the header still reads "Layers (N)".
  - Renderer: the same text element with and without `layerName` produces identical
    text calls.
Run `npm test`, `npx tsc --noEmit`, `npm run build`. All clean.
If an existing test fails, STOP and report it. Do not edit the test.

## Task 7 — Report
docs/PHASE_48D_RESULT.md:
  - stop gate and pre-work;
  - full diff, and the new files;
  - test counts before/after, tsc and build;
  - the final catalogue (category → item names), and any customer field left out with
    the reason;
  - the layerName grep (Task 4a);
  - anything in this prompt that proved wrong;
  - owner deploy: hosting only (`npm run build`, `firebase deploy --only hosting`),
    then reload LIMS tabs;
  - owner checks, using a NEW throwaway template, deleted afterwards:
    (a) the top toolbar has no add buttons, and the left side has no duplicate toolbox;
    (b) Add tab: search "serial" → Serial Number; click it → it appears on the page and
        the Add tab stays open;
    (c) Documents Index Table appears once; there is no Spreadsheet category;
    (d) Layers: a typed text shows its words, and a data field shows its name;
        double-click to rename, Enter → the new name; Save, close, reopen → the name is
        kept;
    (e) Preview a PDF from an EXISTING template (do not save it) → looks the same as
        before.

## Constraints
  - Touch ONLY:
    - src/components/PdfTemplateBuilderModal.tsx (toolbar add group, toolbox, tabs, the
      Layers block, the tab-switch effect);
    - src/modules/pdf-template-builder/types.ts (only the optional `layerName` on
      PdfElement);
    - NEW: addPanelCatalog.ts, components/AddElementPanel.tsx, layerNames.ts, test files,
      docs/PHASE_48D_RESULT.md.
  - Do NOT change: the section files, sectionRegistry, dataSourceDiscoveryService,
    PdfElement.ts (createPdfElement, getElementLabel), the canvas, ElementPropertiesPanel,
    the renderer, pdfDataResolver, pdfTemplateService, rules or data. SEAM FREEZE above.
  - Do NOT delete SectionPanel.tsx or any other file.
  - Build no grouping (that is 48E).
  - Do NOT add dependencies. Do NOT modify existing tests.
  - Do NOT deploy, commit or push.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_48D_RESULT.md` shows tests, tsc and the build clean, only the listed files
   changed, and the "same element as before" test passing for every catalogue item.
2. On the dev server, owner checks (a)–(e) pass.
