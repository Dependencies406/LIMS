# Phase 48H: Layers order, Job dates, document index date, hide Chart

## Model and effort
**Claude Opus 5.5 · Effort: High**
Three of the four changes are one line each. The Layers change is the risky one. It
reverses how the list is shown, including group folders, and several of our own 48D/48E
tests pin the old order.

## Context for a fresh session (verified on the PC on 2026-10-07)
**Layers**
- `src/components/PdfTemplateBuilderModal.tsx` ~:1213-1216 builds the Layers rows with
  `activeElements.map(...)` in SAVED order:
  - row 1 = the first saved element;
  - a group folder appears where its FIRST member is (comment ~:1213).
- The canvas (`PdfTemplateBuilderCanvas.tsx` ~:570) and the PDF renderer both draw in saved
  order. A later element is drawn ON TOP, so today row 1 is the element at the BACK.
- `handleElementReorder` (~:719): `'up'` moves an element to index − 1, i.e. toward the BACK.
  - ↑ "Bring forward" (~:1154) calls `'up'` and is disabled at index 0.
  - ↓ "Send backward" (~:1155) is disabled at the last index.
  - Result: ↑ moves the row up the list but sinks the element. This is the bug.
- The row number (~:1158) is `index + 1`.
- Shift-click range select (`handleLayerClick`) uses saved-order indexes.

**Job dates**
- `src/services/pdfDataResolver.ts:499-505` `isEmpty`: an object with no own keys counts as
  empty. A `Date` has no own keys, so a Date value (e.g. a Job's created / last-updated date)
  resolves as MISSING and prints blank.
- `src/services/__tests__/pdfTemplateRenderer.phase48c.test.ts` pins this gap in two places:
  - the `it.fails` at ~:108;
  - the test "today a Date value draws nothing…" at ~:112.

**Document index date**
- `src/services/pdf-renderers/renderDocumentsTable.ts:41` calls
  `helpers.formatDate(item.effectiveDate)` with NO format.
- That goes to `pdfTemplateRenderer.formatDate` (~:702-705) → `formatDateForDisplay`, which
  prints a short month, e.g. "01 Jan 2024".
- Test `src/services/__tests__/pdfTemplateRenderer.test.ts` ~:353 ("documents-table
  effectiveDate matches shared web formatter output") pins that.

**Chart**
- `src/modules/pdf-template-builder/addPanelCatalog.ts:60` is `basic('chart', 'Chart')`.
- Listed by two 48D tests:
  - `src/modules/pdf-template-builder/__tests__/addPanelCatalog.test.ts` ~:122;
  - `src/modules/pdf-template-builder/components/__tests__/AddElementPanel.test.tsx` ~:98.

Baseline after 48G: 134 test files / 2467 tests, all passing.

## Owner decisions (2026-10-07)
- **D1 — Layers:** the top row is the element on top (like PowerPoint/Photoshop). ↑ moves a
  row up the list AND brings the element forward. Updating our own 48D/48E tests that pin
  the old order is allowed.
- **D2 — Job dates:** Job created / last-updated dates must print. The `isEmpty` fix is
  allowed. This is the ONLY exception to the seam freeze in this phase.
- **D3 — Document index:** Effective Date in the PDF is always DD/MM/YYYY, Gregorian (ค.ศ.).
  Updating the ~:353 test is allowed.
- **D4 — Chart:** HIDE Chart from the Add panel only. Do NOT delete any chart code. A saved
  template that already has a chart element still:
  - opens;
  - shows the chart element in Layers;
  - can be edited and copied;
  - prints exactly as before.
- **D5 — No dead-code deletion in this phase.** The owner said not to touch it for now. This
  covers SectionPanel, TREB/spreadsheet, the unused renderer methods (including the private
  copy at pdfTemplateRenderer.ts ~:1413), and everything else.

## Prompt
```
Read first:
  - CLAUDE.md
  - docs/PHASE_48H_PROMPT_LAYERS_DATES_CHART.md — this file (Context and Owner decisions)
  - docs/completed/PHASE_48E_RESULT.md (Layers folders) and docs/completed/PHASE_48C_RESULT.md (dates)
  - src/components/PdfTemplateBuilderModal.tsx (handleElementReorder, handleLayerClick, the Layers block)
  - src/services/pdfDataResolver.ts (isEmpty only)
  - src/services/pdf-renderers/renderDocumentsTable.ts
  - src/modules/pdf-template-builder/addPanelCatalog.ts

## STOP GATE — FIRST, BEFORE ANYTHING ELSE
Run ONLY in Claude Code on the owner's PC, in C:\Users\seela\Desktop\LIMS-New. STOP,
change nothing, and reply "Wrong copy — run this in Claude Code on the PC folder
C:\Users\seela\Desktop\LIMS-New" if:
  - the working directory differs;
  - `git merge-base --is-ancestor 53d04b2 HEAD` fails;
  - docs/completed/PHASE_48G_RESULT.md is missing.
NEVER suggest or run commit, push, pull, clone, stash, branch checkout/switch, `git rm`,
a move to a cloud session, or any deploy. Uncommitted changes are expected; leave them alone.

## MANDATORY PRE-WORK
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report full paths.

## SEAM FREEZE (unchanged from Stage 1)
Do not change these:
  - renderTemplateWithContext;
  - pdfDataResolver.validateTemplate;
  - RecordTableElement;
  - the getAllTemplates/updateTemplate signatures in pdfTemplateService;
  - TemplateBasedRecordPdfGenerator;
  - renderRecordTable.ts;
  - recordTemplatePrintService.ts;
  - templateIdRename.ts.
The ONLY exception is the isEmpty change in Task 3. validateTemplate calls isEmpty, so a
Date now counts as present there too. That is intended.

## Task 1 — Baseline
`npm test`: expect 134 files / 2467 tests, all passing. Else STOP.

## Task 2 — Layers: the top row is the element on top (D1)
Display only. The saved element order must NOT change when a template is opened or saved
without reordering. Existing templates must print exactly as before.
  a. Rows run in REVERSE saved order: the first row is the LAST saved element.
     - A group folder sits where its top-most member is (the member latest in saved order).
     - The members inside the folder are listed top-most first.
  b. ↑ "Bring forward" moves the element one step LATER in saved order (swaps it with the
     next element). It is disabled when the element is last in saved order (the top row).
  c. ↓ "Send backward" moves the element one step EARLIER. It is disabled when the element
     is first in saved order.
  d. Keep the button titles. Group folders still have no arrows. The search filter still
     hides the arrows.
  e. The row number counts from the top: the top-most element is 1
     (activeElements.length − index).
  f. Shift-click range select selects the same set of elements as today. Ctrl-click,
     rename, collapse/expand, and double-click into a group are unchanged.
  g. Expected, using the 48E fixture with saved order a, d, b, c, e (a, b, c in group g1):
     - rows top-down: e, folder g1 (c, b, a), d;
     - ↑ on b → saved order a, d, c, b, e;
     - ↑ on d → saved order a, b, d, c, e.
     Plain x, y, z:
     - rows z, y, x, numbered 1, 2, 3;
     - ↑ disabled on z; ↓ disabled on x;
     - ↑ on x → saved order y, x, z.

## Task 3 — Dates print (D2)
  a. pdfDataResolver.isEmpty: before the generic object check, add
     `if (value instanceof Date) return isNaN(value.getTime());`
     Nothing else in that file changes.
  b. pdfTemplateRenderer.phase48c.test.ts:
     - the `it.fails` (~:108) becomes a plain `it`, with "blocked…" removed from its title
       and the BLOCKED comment above it removed;
     - the "today a Date value draws nothing" test becomes: an INVALID Date
       (new Date('x')) draws nothing, and with showMissingDataAsNA prints '-'.
  c. If any OTHER existing test fails because of 3a, STOP and report it.

## Task 4 — Document index date (D3)
  a. renderDocumentsTable.ts:41: pass 'DD/MM/YYYY' as the format. Nothing else changes.
  b. pdfTemplateRenderer.test.ts ~:353: the expectation becomes DD/MM/YYYY. Build the
     expected string from the LOCAL date parts of the test's effectiveDate, not a
     hard-coded string, so the test passes on any timezone. Rename the test to say
     DD/MM/YYYY. No other test in that file changes.

## Task 5 — Hide Chart (D4)
  a. Remove `basic('chart', 'Chart')` from addPanelCatalog.ts. Nothing else changes; every
     other chart code path stays.
  b. In the two 48D tests named in Context, drop the Chart entry and adjust any count that
     included it.

## Task 6 — New tests (new file(s), e.g. PdfTemplateBuilderModal.phase48h.test.tsx)
  - Every expectation in Task 2g.
  - Opening and saving a template without reordering keeps the saved order.
  - Job createdAt and updatedAt as Date → DD/MM/YYYY, through the same path the Job PDF uses.
  - The Add panel has no Chart item, and searching "chart" finds nothing.
  - A saved template with a chart element opens, shows it in Layers, and renderTemplate
    still draws it.

## Changing existing tests
Allowed only in these files, and only where an assertion pins what this phase
deliberately changes:
  - PdfTemplateBuilderModal.phase48d.test.tsx;
  - PdfTemplateBuilderModal.phase48e.test.tsx;
  - addPanelCatalog.test.ts;
  - AddElementPanel.test.tsx;
  - pdfTemplateRenderer.phase48c.test.ts;
  - the single ~:353 test in pdfTemplateRenderer.test.ts.
If an assertion is about WHICH elements are selected rather than their row order, you may
compare as a set instead. For every changed assertion, report file:line, before and after,
and the reason. If any other test file fails, STOP and report it.

## Task 7 — Proof and report
`npm test`, `npx tsc --noEmit`, `npm run build`: all clean.
Write docs/PHASE_48H_RESULT.md with:
  - the pre-work output;
  - the full diff;
  - every changed test assertion, before and after;
  - the counts;
  - the owner steps: try it on `npm run dev` first; then `npm run build` and
    `firebase deploy --only hosting` (no rules change in this phase).
  - the owner checks:
    (a) Open a template with overlapping pieces. The top row in Layers is the piece you
        see on top. ↑ on a lower row brings it above the others on the canvas AND in the
        preview PDF; ↓ does the opposite. Groups still show as folders.
    (b) Open an existing template WITHOUT changing anything. Its preview PDF looks the same
        as before.
    (c) Job PDF: a text field bound to the Job's created date and one bound to its
        last-updated date print DD/MM/YYYY. Name the exact data-source labels to pick.
    (d) Document index PDF: Effective Date prints DD/MM/YYYY (ค.ศ.).
    (e) The Add panel has no Chart. An old template that already has a Chart still opens
        and prints as before.

## Constraints
  - Touch ONLY:
    - src/components/PdfTemplateBuilderModal.tsx (the Layers block and handleElementReorder);
    - src/services/pdfDataResolver.ts (isEmpty only);
    - src/services/pdf-renderers/renderDocumentsTable.ts (line 41);
    - src/modules/pdf-template-builder/addPanelCatalog.ts (the one Chart line);
    - the test files allowed above;
    - new test file(s);
    - docs/PHASE_48H_RESULT.md.
  - Delete nothing (D5).
  - Do NOT deploy, commit or push.
  - If anything in this file proves wrong, STOP and report it. Do not work around it.
```

## Done when
Tests, tsc and the build are clean, only the named files changed, and the owner's checks
(a)–(e) pass after the hosting deploy.
