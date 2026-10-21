# Phase 50D2B — print the frozen certificate sentences in a PDF

## Model and effort
**Claude Opus 5.5 · Effort: High**
The work edits the text-element path of `pdfTemplateRenderer.ts`, which every Job PDF also uses; a
slip there changes certificates and Job forms silently. The new logic itself is small and fully
specified. Stop the session (do not work around it) if: the Task 1 gate cannot pass without changing
existing behaviour; an existing test fails; or the record context at print time does not carry
`record` and `recordTemplate` as stated below.

## Context for a fresh session
Governing: ADR-017 (report blocks; D9 planned a separate `report-block-text` element — this phase
uses the existing Text element instead, see Task 4), ADR-005 (pinned snapshot), Phase 50D2
(`docs/completed/PHASE_50D2_RESULT.md`: sentences filled per direction and frozen at commit),
Phase 50D1 (`docs/completed/PHASE_50D1_RESULT.md`: direction rules, `directionRule.ts`).

Verified facts (planner read them 2026-10-14):
- Frozen sentences: `RecordDirectionData.reportText?: Record<string, string>` (`src/types/index.ts:1288`)
  for a template with directions; `CalibrationRecord.reportText` (`:1395`) for one without. Keyed by
  text-block id. Present only when the pinned template has a text block. A sentence that could not be
  filled already contains the literal text `[unresolved: …]`.
- `ReportBlock` (`types/index.ts:1000`): `id`, `label`, `kind: 'table' | 'text'` (`:1010`), `text`.
  `RecorderTemplate.reportBlocks` (`:1138`), `RecorderTemplate.directions?: TemplateDirection[]`
  (`:1158`, `TemplateDirection` `:1074`: `id`, `label`). `CalibrationRecord.directions` (`:1359`).
- Record print context: `recordTemplatePrintService.ts` `prepareRecordDataContext` returns
  `{ record, recordTemplate (the PINNED snapshot), conversionRules, company, footer }`. The renderer
  reads them as `(jobData as any)?.record` / `?.recordTemplate` (`pdfTemplateRenderer.ts:1280-1281`).
  The 50C2 draft preview passes a draft that already carries `reportText`.
- `directionRule.ts` (whole file, 26 lines): "performed" = `Object.hasOwn(record.directions, id)`.
- Text element: `TextElement` (`src/modules/pdf-template-builder/types.ts:79-107`). Its content comes
  from `resolveTextElementContent` (`pdfTemplateRenderer.ts:884`): `dataSource` branch from `:900`,
  then `staticText`, else `return null`; missing data → `options.showMissingDataAsNA ?
  MISSING_DATA_LABEL : ''` (`MISSING_DATA_LABEL = '-'`, `:92`). The same function is used for drawing
  (`:809`) and for overflow planning (`:493`), and it picks the Thai font from the real text.
- Missing-data check: `pdfDataResolver.validateTemplate` (`pdfDataResolver.ts:516`) skips every element
  without `dataSource.key` (`:534-536`) and already drops pages/elements whose direction rule is not met.
- Builder: `ElementPropertiesPanel.tsx` loads all recorder templates (`:375-391`, live list, authoring
  only); `ruleDirections` (`:409-430`) = union of directions of the recorder templates named by any
  record table in this PDF template. Text panel starts `:662`; its "Content" section `:722`.
- Add panel: `AddPanelItem` union (`addPanelCatalog.ts:21-25`), category `record` "Calibration Record"
  holds only Record Table (`:173-176`), `buildAddPanelPayload` switch (`:205`).
- Canvas and Layers show `getElementLabel` (`models/PdfElement.ts:319`); `layerDisplayName`
  (`layerNames.ts:17`) falls back to it without the leading emoji.
- Baseline (end of 50D2): 178 files / 3266 tests pass, `tsc` 0.

The problem: the sentences are filled and frozen on the record (50D2) but no PDF element can print
them, so the certificate cannot show the residual-force line, the reversibility statement, the
Calibration Range etc.

Owner decisions (2026-10-13/14, in `docs/PHASE_50_STATUS.md`):
- A sentence on a direction page prints that direction's text.
- Front page, two directions: ONE line, parts joined with `"; "`, in template direction order, e.g.
  `Tension: 2-50 kN; Compression: 500-5,000 N`. The direction name comes from the sentence itself
  (`{DIR_NAME}:` in the template text) — the element adds nothing; with one direction it prints
  `Tension: 2-50 kN`.
- `[unresolved: …]` prints as plain text in the element's own style (no red, no bold).
- On a record the technician edits only the free Remark (50D3); every other sentence comes from the
  template.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_50D2B_PROMPT_CERTIFICATE_TEXT_ELEMENT.md — this file
  - src/services/pdf-renderers/directionRule.ts — the pattern for the new helper
  - src/services/pdfTemplateRenderer.ts :800-980 only (renderTextElement, resolveTextElementContent)
  - src/services/pdfDataResolver.ts :500-560 only (validateTemplate, MissingDataReport use)
  - src/modules/pdf-template-builder/types.ts :1-108 (PdfElement, TextElement)
  - src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx :360-430, :658-800
  - src/modules/pdf-template-builder/addPanelCatalog.ts (whole, 230 lines)
  - src/modules/pdf-template-builder/models/PdfElement.ts :40-70 and :319-350
  - src/services/pdf-renderers/__tests__/phase50d1DirectionPages.test.ts — fake jsPDF + full render
    pattern to copy for the new render test
  - src/modules/pdf-template-builder/components/__tests__/phase50d1DirectionRuleControls.test.tsx —
    pattern to copy for the panel test
Do not survey other files; this list is the map. If something you need is not here, stop and ask.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui. Work only in C:\Users\seela\Desktop\LIMS-New on this PC. Never
commit, stash, push, or move work to GitHub or any cloud copy; the owner commits himself. The tree
is dirty on purpose (~245 entries) — do not require or make it clean.
Run the full suite (npm.cmd test) and npx tsc --noEmit once and record the baseline
(expected 178 files / 3266 tests, tsc 0). Copy every file you will edit to the session temp folder
before editing it.

## Task 1 — GATE: the one helper that picks the sentence (nothing else starts until this passes)
Data model — add to TextElement in src/modules/pdf-template-builder/types.ts (doc comment, Phase 50D2B):
    certificateText?: { blockId: string; directionId?: string };
  directionId absent = "all performed directions". An element with certificateText has no
  dataSource and no staticText.

New file src/services/pdf-renderers/certificateTextSource.ts, exporting ONE function used by both the
renderer and the missing-data check:
    certificateTextFor(source: { blockId: string; directionId?: string }, context: unknown)
      : { text: string; missing: boolean }
Rules (context = { record?, recordTemplate? } as in the record print context):
  R1 No record in context (a Job/Documents PDF): { text: '', missing: false }.
  R2 Empty blockId: { text: '', missing: true }.
  R3 Pinned template WITH directions (recordTemplate.directions non-empty):
     - directionId set: not performed (directionRule.ts meaning) → { '', missing: false }.
       Performed → record.directions[id].reportText?.[blockId]; undefined → { '', missing: true };
       a string (also '') → { text: that string, missing: false }.
     - directionId absent: walk recordTemplate.directions IN THAT ORDER, keep the performed ones;
       any performed one without the key → { '', missing: true }; otherwise join the non-empty
       strings with "; ". No direction performed → { '', missing: false }.
  R4 Pinned template WITHOUT directions: directionId is ignored (as the Record Table ignores it,
     types.ts:375); record.reportText?.[blockId]; undefined → missing.
  Never trims, rewrites or colours the text: `[unresolved: …]` passes through as typed.

Tests (new file src/services/pdf-renderers/__tests__/phase50d2bCertificateText.test.ts), at least:
  - one direction (T) chosen, T performed → T's sentence exactly
  - all, T and C performed → "Tension: 2-50 kN; Compression: 500-5,000 N" (C listed after T in the
    template even if record.directions lists C first)
  - all, only T performed → "Tension: 2-50 kN"
  - T chosen, T not performed → '' and NOT missing
  - all, T performed but its reportText lacks the block → missing
  - template without directions → record.reportText value; lacking key → missing
  - no record (Job context) → '' and not missing; empty blockId → missing
  - a sentence containing "[unresolved: FIXED(1 / 0, 2)]" comes back unchanged
Run them; all must pass before Task 2.

## Task 2 — renderer and missing-data check
  a) resolveTextElementContent (pdfTemplateRenderer.ts:884): at the very top, IF element.certificateText
     is set, take text from certificateTextFor(element.certificateText, jobData); when missing, use the
     same rule as a missing data source (showMissingDataAsNA ? MISSING_DATA_LABEL : ''); then continue
     through the existing normalisation/font/style code unchanged. When certificateText is NOT set the
     function must behave exactly as today — add a branch, do not restructure the existing branches.
  b) pdfDataResolver.validateTemplate: before the "skip elements without dataSource" line, an element
     with certificateText whose certificateTextFor(...).missing is true adds a MissingDataReport. Read
     the MissingDataReport type and fill it so the missing-data list names the block id and, when set,
     the direction (e.g. dataSource "certificateText.RESID (T)"); elementType 'text'. Not missing → no entry.
  c) New render test (same file as Task 1 or a second new file): full render with the copied fake
     jsPDF of a page holding one certificate-text element (all directions) on a T+C record → pdf.text
     received "Tension: 2-50 kN; Compression: 500-5,000 N"; a T-only element on a C-only record draws
     nothing; validateTemplate lists the missing case and nothing for the not-performed case.
  d) Prove the Job path is untouched: every existing pdfTemplateRenderer*.test.ts and
     pdfDataResolver test passes unedited.

## Task 3 — builder
  a) addPanelCatalog.ts: new item kind { kind: 'certificateText'; id: 'certificateText'; name:
     'Certificate Text' } in the `record` category after Record Table; buildAddPanelPayload returns a
     text element like the pageCounter case (id pattern `text-<time>-<rand>`, x 100, y 100, width 300,
     height 20, fontSize 10, certificateText: { blockId: '' }). The existing "basic items" test must
     still pass unedited.
  b) models/PdfElement.ts getElementLabel, case 'text': if certificateText is set return
     `🧾 Certificate text: <blockId or "(choose a sentence)"> · <directionId or "all directions">`.
     Canvas and Layers then show it with no further change (confirm layerDisplayName does).
  c) ElementPropertiesPanel.tsx, text panel: when certificateText is set, show a "Certificate sentence"
     section INSTEAD of the "Content" section (the Content section is unchanged for every other text
     element):
       - "Sentence" dropdown: the kind 'text' blocks of the recorder templates named by the record
         tables in this PDF template (same source list as ruleDirections, :409-430), option text
         "<id> — <first 50 characters of text>", value = id. A saved id not in the list stays selected
         as "<id> (not in this template)" (as the 50D1 rule dropdown does).
       - "Direction" dropdown: "All performed directions (joined with ; )" (value '') plus every entry
         of ruleDirections by label. Shown only when ruleDirections is non-empty.
       - Amber note when the list of text blocks is empty: "No sentence to choose: add a Record Table,
         choose its recorder template, and give that template a text block (Report Blocks tab)."
       - Grey hint under the section: "Prints the sentence frozen on the record at commit. A missing
         sentence is listed before printing."
     Font, size, bold, colour, align, position and "Print this element" stay as for any text element.
  d) Panel test (new file src/modules/pdf-template-builder/components/__tests__/phase50d2bCertificateTextControls.test.tsx):
     Add-panel payload has certificateText { blockId: '' }; with a record table naming a mocked recorder
     template with blocks TXT (text) and BUD (table) the Sentence list offers TXT only; choosing TXT and
     Tension stores { blockId: 'TXT', directionId: 'T' }; with no recorder template the amber note shows;
     an ordinary text element still shows "Content" and no "Certificate sentence".

## Task 4 — ADR note
Append under ADR-017 D9 (docs/adr/ADR-017-report-blocks.md) one short paragraph headed
"Amended by Phase 50D2B (2026-10-14)": text blocks print through the existing Text element with a
`certificateText` source reading the sentences frozen on the record (`reportText`), not a separate
`report-block-text` element and not the snapshot; `report-block-table` is still unbuilt. Change
nothing else in the ADR.

## Task 5 — Report
Write docs/PHASE_50D2B_RESULT.md containing:
  - pre-work output (full paths), baseline and final test counts (files/tests) and tsc
  - every file touched with line ranges and why; full content of certificateTextSource.ts
  - the test names added and that each passes
  - proof no existing test was edited (list the test files you changed: only the new ones)
  - git status entries new since the start of this phase
  - "What the owner sees" (owner check, builder only, nothing saved): open any PDF template →
    Add → Calibration Record → "Certificate Text" appears; placed on the page it reads
    "Certificate text: (choose a sentence) · all directions"; its properties show the
    "Certificate sentence" section and, because no Firestore recorder template has a text block yet,
    the amber note. Leave without saving. (The printed sentence on a real record is seen in 50H.)
  - anything in this prompt that proved wrong
Housekeeping: Phase 50D2's files are already in docs/completed/. Confirm the docs root then holds only
FORMULA_REFERENCE.md, PHASE_50_STATUS.md and the PHASE_50D2B files; move nothing else.

## Constraints
  - Touch ONLY: src/modules/pdf-template-builder/types.ts, src/services/pdf-renderers/certificateTextSource.ts
    (new), src/services/pdfTemplateRenderer.ts (resolveTextElementContent only),
    src/services/pdfDataResolver.ts (validateTemplate only), addPanelCatalog.ts, models/PdfElement.ts
    (getElementLabel only), ElementPropertiesPanel.tsx (text panel only), the new test files,
    docs/adr/ADR-017-report-blocks.md (Task 4 only), docs/PHASE_50D2B_RESULT.md.
    Anything else, stop and ask.
  - Do NOT add a new PdfElementType. Do NOT change how existing text elements, data sources, static
    text, record tables, direction rules or watermarks behave.
  - Do NOT colour or bold the [unresolved: …] marker. Do NOT touch commit, review, approve, the
    record page, Test Data, the Remark (50D3) or any Firestore data/template.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. The dev server is not needed for this phase; do not start it.
  - Never commit, stash, push, or work on a GitHub/cloud copy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_50D2B_RESULT.md` shows the full suite green with 3266 + the new tests, `tsc` 0, and no
   existing test file changed.
2. The tests prove: one direction prints its own sentence; two directions print
   `Tension: …; Compression: …` on one line in template order; one direction still prints its name;
   a direction not performed prints nothing and is not "missing"; a performed direction without the
   sentence is listed as missing before printing; the marker prints unchanged.
3. Owner check (builder only, nothing saved): "Certificate Text" is in Add → Calibration Record; its
   properties show "Certificate sentence" with the amber note (no recorder template has a text block yet).
