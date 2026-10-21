# Phase 50D1 — Pages and elements that print only when a direction was performed

## Model and effort
**Claude Opus 5.5 · Effort: High**
The edits are small, but they sit in code shared with Job and Documents printing (the record path's page
loop and the missing-data check). The failure mode is silent: a Job PDF or an old certificate that quietly
loses a page or an element. Task 1 must prove that a template with no direction rule prints exactly as
before. STOP if making the new test pass needs any change in `renderTemplate` (the Job path), or any edit
to an existing test.

## Context for a fresh session
- Previous phase: `docs/completed/PHASE_50C2_RESULT.md` (closed 2026-10-12). Audit:
  `docs/completed/PHASE_50A_RESULT.md` §4b(i) (pagination, "the renderer never evaluates `condition`") and
  gap G11. Record-table direction: `docs/completed/PHASE_50B_RESULT.md`. Status: `docs/PHASE_50_STATUS.md`.
- Verified by the planner on 2026-10-13, read from `C:\Users\seela\Desktop\LIMS-New`:
  - `src/services/pdfTemplateRenderer.ts` (159,018 bytes, 3,605 lines, LF):
    - `renderTemplate` (Job path) at `:118`, page loop `:179-220`. **Not touched by this phase.**
    - `renderTemplateWithContext` at `:234`. It normalises `pages` at `:239-248` and creates the jsPDF from
      `pages[0]` at `:250-257`. First loop (sub-page counts, total) `:266-277`. `footer.total_pages` is set
      at `:279`. Draw loop `:281-306`. Per element: `renderElementInSubPageContext` at `:302`.
    - `countSubPagesFromPlans` at `:387`, `buildElementSlicePlansForTemplatePage` at `:401`.
  - `src/services/recordTemplatePrintService.ts` (146 lines):
    - The print context is `{ record, recordTemplate, conversionRules, company, footer }` (`:89-105`).
    - `validateTemplate` `:110-114` → `pdfDataResolver.validateTemplate(template, context)`.
    - `generatePdfBlob` → `renderTemplateWithContext` at `:125`.
  - `src/services/pdfDataResolver.ts` (611 lines): `validateTemplate(template, job, equipmentIndex?)` at
    `:515`. It flattens every page's elements at `:519-521` and checks each element with a `dataSource.key`
    (`:523`). It is shared with Job printing.
  - `src/modules/pdf-template-builder/types.ts` (559 lines):
    - Base `PdfElement` `:38-64`.
    - `ConditionalRule` `:440-446`, the `condition?` fields at `:89, 133, 163, 186`. **The renderer never
      evaluates them (50A). Do not start evaluating them:** saved Job templates may hold conditions that
      have never had any effect.
    - `PdfPage` `:489-497`.
    - `RecordTableElement.directionId` `:355-364` (50B).
  - `src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx` (2,706 lines):
    - It receives `template` and `page` and has `onPageUpdate` (`:333-341`).
    - It loads every recorder template into `recorderTemplates` (`:375-390`).
    - "Page Settings" is shown when no element is selected (`:406` onward: Page Size, Orientation, Page
      Number Pattern).
    - The 50B Direction dropdown and its "(not in this template)" option are at `:1466-1470` and
      `:1631-1653`. Copy that pattern.
  - 50C2 test case 3 proves a draft preview has **no** `directions` entry for an unticked direction, as
    commit does. So in both the preview and the final print, "direction performed" =
    `record.directions` has that id.
  - Unverified: how a page number reaches the PDF (no `pagePattern` match in the renderer; the footer
    values are set at `:293-294`). Claude Code must find the element or key that prints
    `footer.total_pages`, report its anchor, and use it in the test.

**The problem.** A Force certificate has a front page, then the Tension pages, then the Compression pages.
When only one direction was performed, the owner wants no page at all for the other one (decided
2026-10-12). Today every template page always prints, and the page count includes them. "- End of
Certificate -" must sit at the end of the last direction that was performed. In the Excel it is on the
Tension page only when Compression was not done (Report `A159`).

**Owner decisions (2026-10-13).**
- D1. A page can be set to print **always** (default) or **only when direction X was performed**.
- D2. An element can be set to print **always** (default), **only when direction X was performed**, or
  **only when direction X was NOT performed**. The last option is used for End of Certificate on the
  Tension page.
- D3. Page numbers ("Page x of y") count only the pages that print.
- D4. Data on a page or element that does not print is not reported as missing data.
- D5. A template with no rule set prints exactly as today. Job and Documents PDFs are unchanged.
- D6. The builder offers these options only when the PDF template has a Record Table whose recorder
  template has directions. The choices are those directions, by their labels.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_50D1_PROMPT_DIRECTION_PAGES.md — this file (decisions D1–D6)
  - src/services/pdfTemplateRenderer.ts — ONLY :230-310, :385-420, and the code that prints
    footer.page_number / footer.total_pages (find it and report the anchor)
  - src/services/pdfDataResolver.ts — ONLY :505-560
  - src/services/recordTemplatePrintService.ts — whole file
  - src/modules/pdf-template-builder/types.ts — ONLY :36-66, :436-500
  - src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx — ONLY :330-470 and :1460-1660
  - src/services/pdf-renderers/__tests__/phase50bDirectionRecordTable.test.ts — the fake jsPDF and the
    full-render pattern to copy
  - src/modules/pdf-template-builder/components/__tests__/phase50bDirectionPicker.test.tsx — the panel
    test pattern (recorder-template mock) to copy
Locate every block by its content and report the lines you find. Do not re-survey anything else.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui. Work only in
C:\Users\seela\Desktop\LIMS-New. Never use GitHub or any cloud copy. Do not commit,
do not stash, and do not ask the owner to commit. Uncommitted work is normal; leave
every file you are not told to edit exactly as it is.
Copy every existing file you will edit to the session temp folder before editing.
Run `npm test` and `npx tsc --noEmit`; record the baseline (expected 173 files, 3143 tests,
0 tsc errors).

## Task 1 — Gate: the new test, written first and failing
Create src/services/pdf-renderers/__tests__/phase50d1DirectionPages.test.ts. Use the fake jsPDF of
phase50b, and call renderTemplateWithContext and pdfDataResolver.validateTemplate directly with a
context shaped like recordTemplatePrintService builds it (record, recordTemplate, footer, …).
Template: page 1 "Front" (no rule); page 2 rule {T, performed} holding a text "TENSION PAGE" and a
text "- End of Certificate -" with element rule {C, notPerformed}; page 3 rule {C, performed} holding
"COMPRESSION PAGE" and "- End of Certificate -" (no rule). Each page also prints the total page count
through the mechanism you found. Prove:
  1. Record with T and C: 3 pages in order; the total prints "3"; End of Certificate is drawn once, on
     page 3.
  2. Record with T only: 2 pages (Front, Tension); the total prints "2"; End of Certificate is drawn on
     the Tension page; no text from page 3 is drawn.
  3. Record with C only: 2 pages (Front, Compression).
  4. A dynamic record-table (directionId 'C') on a hidden page adds no sub-page and is not measured.
  5. The same template with every rule removed, and record T only: 3 pages, as before this phase
     (positive control: the rules alone cause the hiding).
  6. A record with no `directions` at all (template without directions): a page with a rule is hidden,
     a page without one prints.
  7. Every page hidden: renderTemplateWithContext throws an Error with the message
     "No page of this PDF template applies to this record." (no empty PDF).
  8. validateTemplate, record T only: an element keyed `record.directions.C.summary.FN` on page 3 is
     NOT reported. The same element on page 1 IS reported (positive control). An element hidden by its
     own rule is not reported either.
  9. validateTemplate with a Job-shaped object and a template without rules returns the same reports as
     before (call it on a small fixture and assert the exact list).
Run it: it must FAIL for the right reasons (rules do not exist yet). Record the output.

## Task 2 — The rule and the renderer
  a. types.ts:
       - new exported type PdfDirectionRule = { directionId: string; when: 'performed' | 'notPerformed' };
       - optional `directionRule?: PdfDirectionRule` on PdfElement and on PdfPage, each with a doc
         comment naming Phase 50D1.
       - Do not touch ConditionalRule.
  b. New file src/services/pdf-renderers/directionRule.ts exporting:
       - `directionRuleMet(rule, context)`: true when there is no rule. "Performed" =
         `Object.hasOwn(context.record?.directions ?? {}, rule.directionId)` (no record → not performed).
       - `visibleElements(elements, context)`.
     One place, used by the renderer and the resolver.
  c. renderTemplateWithContext only:
       - drop hidden pages before the first loop;
       - for each remaining page use only its visible elements in planning, counting and drawing;
       - create the jsPDF from the first page that prints;
       - throw the Task 1.7 error when none prints.
     renderTemplate (Job path) is NOT edited.
  d. pdfDataResolver.validateTemplate: skip pages and elements whose rule is not met, through the
     helper. A template with no rules must produce exactly the same list as today.
Run Task 1: all of it passes. Then run the full suite: every old test passes unchanged.

## Task 3 — Builder controls
In ElementPropertiesPanel.tsx only:
  - Direction list = the union, by id, of `directions` of every recorder template named by a
    record-table element's `recorderTemplateId` anywhere in `template` (all pages and
    template.elements), from the already loaded `recorderTemplates`. Option text = the direction's
    label.
  - Page Settings (no element selected): when the list is not empty, add "Print this page" with
    "Always" and "Only when <label> was performed" for each direction.
      - Always → onPageUpdate({ directionRule: undefined }).
      - Otherwise → { directionRule: { directionId, when: 'performed' } }.
  - Every element, when the list is not empty: a "Print this element" select with "Always",
    "Only when <label> was performed" and "Only when <label> was NOT performed", through onUpdate the
    same way. Put it once, in the part of the panel common to all element types; report where.
  - A stored rule whose id is not in the list shows as "<id> (not in this template)", as 50B does.
  - When the list is empty, nothing new is shown.
Add src/modules/pdf-template-builder/components/__tests__/phase50d1DirectionRuleControls.test.tsx:
shown / not shown, each choice writes the exact update above, "Always" clears it, and the
unknown-id option.

## Task 4 — Housekeeping
If any file of an already closed phase (PHASE_<N>_PROMPT / _RESULT / _CORRECTION / an old _STATUS)
is in the docs/ root, move it to docs/completed/ and list it. Expected: none. Do NOT move
PHASE_50_STATUS.md or this phase's files.

## Task 5 — Report
Write docs/PHASE_50D1_RESULT.md containing:
  1. Pre-work output (full paths) and baseline totals.
  2. Task 1 failing output, then passing output.
  3. Where the page count is printed (anchor) and how the test reads it.
  4. Each source file changed, with line ranges and a one-line reason. Show the new
     renderTemplateWithContext page handling and the validateTemplate change in full.
  5. `git diff --stat` for tracked files; the full content of both new test files and directionRule.ts.
  6. npm test totals after: 173 + 2 files, 0 failures, no existing test edited. tsc 0.
  7. What the owner sees in the builder, step by step: where "Print this page" and "Print this
     element" appear, and their options.
  8. Anything in this prompt that proved wrong.
  9. `git status`: each entry changed compared with the start.

## Constraints
  - Touch ONLY:
      - src/modules/pdf-template-builder/types.ts
      - src/services/pdfTemplateRenderer.ts (renderTemplateWithContext and, only if needed,
        the two helpers at :387 / :401 — no behaviour change for elements without a rule)
      - src/services/pdfDataResolver.ts (validateTemplate only)
      - src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx
      - new: src/services/pdf-renderers/directionRule.ts and the two new test files
      - docs/PHASE_50D1_RESULT.md, and moves under Task 4
    Anything else: stop and ask.
  - Do NOT edit renderTemplate (Job path), PdfTemplateBuilderModal.tsx, recordTemplatePrintService.ts,
    calibrationRecordService.ts, firestore.rules, or any recorder file.
  - Do NOT evaluate ConditionalRule / `condition` anywhere.
  - Do NOT build composed text, the standards table, signatures or status rules (50D2 / 50E / 50F).
  - Do NOT modify, skip or weaken any existing test. If one fails, stop and explain.
  - Do NOT add dependencies. Do NOT start the dev server, log in, use real Firestore, run admin scripts,
    commit a record, commit to git, stash, switch branches, or use GitHub / any cloud copy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
`docs/PHASE_50D1_RESULT.md` shows:
- The new test failed first and passes after. Tension-only gives 2 pages "of 2" with End of Certificate
  on the Tension page. Both directions give 3. Hidden data is not reported missing. With no rules,
  output is unchanged.
- All tests pass, no existing test edited, tsc 0, only the named files changed, Job path untouched.

Then the owner checks it himself (admin; **do not commit a complete record**):
1. PDF Templates → new template, module "Calibration certificate (Record)". Three pages:
     - page 1: a text "FRONT";
     - page 2: a Record Table, recorder template Force ISO 7500-1, Direction Tension, plus a text
       "- End of Certificate -";
     - page 3: the same with Direction Compression, plus "- End of Certificate -".
2. Click an empty spot on each page:
     - page 2 → "Print this page" = Only when Tension was performed;
     - page 3 → Only when Compression was performed.
   Select the End of Certificate on page 2 → "Print this element" = Only when Compression was NOT
   performed.
3. Open the Force draft (Tension only ticked) → Preview Certificate (Draft) → pick this template. You
   should get 2 pages: FRONT, then the Tension table with End of Certificate. There is no Compression
   page and no missing-data warning about Compression.
4. Delete the test template afterwards.
