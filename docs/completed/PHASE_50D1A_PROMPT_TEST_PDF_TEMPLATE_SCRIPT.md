# Phase 50D1A — Admin script that writes the 50D1 test PDF template to the database

## Model and effort
**Claude Opus 5.5 · Effort: High**
The script writes to the production database, so it must default to report-only and refuse anything ambiguous.
The rest is mechanical. The one real risk is a document shape the app cannot open. Task 1 proves that the
document the script builds reads back through the app's own `documentToTemplate`. STOP if the Force recorder
template cannot be found by a single exact name, or if its directions are not exactly two.

## Context for a fresh session
- Purpose: the owner's on-screen check of 50D1 (`docs/completed/PHASE_50D1_PROMPT_DIRECTION_PAGES.md`,
  "Done when") needs a 3-page test PDF template. He asked for a script to write it, instead of building it by
  hand in the builder (2026-10-13). Status: `docs/PHASE_50_STATUS.md`.
- Pattern to copy: `scripts/importRecorderTemplate.ts` (49I2, 351 lines):
  - firebase-admin with `applicationDefault()`, and refusal when `GOOGLE_APPLICATION_CREDENTIALS` is unset
    (`:320-333`);
  - report-only unless `--apply` (`:22`, `:111`, `:265-282`);
  - refusal of a duplicate name (`:253`);
  - `invokedDirectly` guard (`:343`), so tests can import it.
  - `package.json:16` runs it as `"import:template": "tsx scripts/importRecorderTemplate.ts"`.
- PDF templates (verified 2026-10-13):
  - `src/services/pdfTemplateService.ts` collection `pdf_templates` (`:122`).
  - Document shape: `templateToDocument` `:96-119`. Read back by `documentToTemplate` `:62-92`.
  - `createTemplate` `:134-151` strips undefined values before `setDoc`.
- 50D1 fields: `PdfPage.directionRule` and `PdfElement.directionRule` =
  `{ directionId, when: 'performed' | 'notPerformed' }` (`src/modules/pdf-template-builder/types.ts`).
  `RecordTableElement.directionId` / `recorderTemplateId` (50B).
- Unverified, Claude Code must confirm from code before relying on it:
  - which record-table fields the builder writes when an author picks a recorder template and a direction
    (`ElementPropertiesPanel.tsx` ~`:1620-1655`), and what an undefined `sections` / `columns` prints
    (`renderRecordTable.ts`). The test table must print that direction's columns the way a freshly built
    one does.
  - whether `documentToTemplate` keeps `directionRule` on pages and elements (`...p` and
    `withPaginationDefaults`).

**What the script writes.** One document in `pdf_templates`, named exactly `TEST 50D1 - delete me`,
scope `calibrationRecords`, A4 portrait, three pages:
- **Page 1:** text "FRONT", and a page counter (a text element with data source `page.counter`).
- **Page 2:** `directionRule { <Tension id>, performed }`.
  - A record table: the Force recorder template, `directionId` = Tension.
  - Text "- End of Certificate -" with `directionRule { <Compression id>, notPerformed }`.
  - A page counter.
- **Page 3:** `directionRule { <Compression id>, performed }`.
  - A record table for Compression.
  - "- End of Certificate -" with no rule.
  - A page counter.

The direction ids and labels are read from the Force recorder template in the database, never typed in.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_50D1A_PROMPT_TEST_PDF_TEMPLATE_SCRIPT.md — this file
  - scripts/importRecorderTemplate.ts — whole file (the pattern to copy)
  - scripts/__tests__/ — the 49I2 test of that script, as the test pattern
  - src/services/pdfTemplateService.ts — ONLY :55-155
  - src/modules/pdf-template-builder/types.ts — RecordTableElement, PdfPage, PdfDirectionRule
  - src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx — ONLY ~:1600-1660 (what the
    builder writes for a record table)
  - src/services/pdf-renderers/renderRecordTable.ts — ONLY the part that reads element.sections /
    element.columns (locate by content)
Do not re-survey anything else.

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
Run `npm test` and `npx tsc --noEmit`; record the baseline (expected 175 files, 3171 tests,
0 tsc errors).

## Task 1 — Gate: the builder function and its test, test first
Create scripts/createDirectionTestPdfTemplate.ts and export a pure function
`buildDirectionTestPdfTemplate(recorderTemplate: { id, name, directions })` that returns the
PdfTemplate described in "What the script writes":
  - Tension = the direction whose label is "Tension"; Compression = the one labelled "Compression".
  - Throw a clear error unless the directions are exactly two, with those two labels.
  - Record tables carry the same fields the builder writes for that choice (report what you found).
  - Element ids are unique.
Write scripts/__tests__/createDirectionTestPdfTemplate.test.ts, following the 49I2 test's location and
style. If npm test does not pick up that folder, put the test where the 49I2 test is and say so. Prove:
  1. Three pages in order, each element where described. Page 2 and page 3 rules, and the End of
     Certificate rule, use the ids read from the recorder template (use ids other than 'T'/'C' in one
     case, to prove nothing is hard-coded).
  2. The document from the app's own templateToDocument path, read back through documentToTemplate (or
     the nearest exported equivalent; say which), keeps every directionRule, directionId and
     recorderTemplateId.
  3. Wrong directions (one direction; three; labels not Tension/Compression) throw.
  4. Rendering the built template with renderTemplateWithContext and a Tension-only record (fake jsPDF
     as in src/services/pdf-renderers/__tests__/phase50d1DirectionPages.test.ts) gives 2 pages, "Page 2 of
     2", and End of Certificate on page 2.
Run it: it must fail first (no function), then pass. Record both.

## Task 2 — The admin script
In the same file, a main() copied from importRecorderTemplate.ts:
  - Usage: npm.cmd run create:test-pdf-template -- --recorder-template "<exact name>" [--apply]
  - Refuse when GOOGLE_APPLICATION_CREDENTIALS is unset.
  - Find recorderTemplates where name == the given name. Exactly one, else refuse and list what was
    found.
  - Refuse if pdf_templates already holds a document named "TEST 50D1 - delete me".
  - Build with Task 1. Write it the way pdfTemplateService.createTemplate does: same field set, undefined
    removed, Timestamps for createdAt/updatedAt.
  - Report: recorder template id/name, direction ids/labels, page and element counts, and the document
    id when written.
  - Report only by default; write only with --apply. Never update or delete any other document.
Add one line to package.json scripts:
  "create:test-pdf-template": "tsx scripts/createDirectionTestPdfTemplate.ts"
Do NOT run the script against the database. The owner runs it.

## Task 3 — Report
Write docs/PHASE_50D1A_RESULT.md containing:
  1. Pre-work output (full paths) and baseline totals.
  2. Task 1 failing and passing output; what the builder writes for a record table (anchor) and what
     undefined sections/columns print.
  3. Files changed with line ranges; the full new script and test.
  4. npm test totals after (175 + 1 files, 0 failures, no existing test edited); tsc 0.
  5. The exact PowerShell lines the owner runs, report-only first, then --apply, with the key path
     placeholder as in importRecorderTemplate.ts:26-28. What he should see each time.
  6. Anything in this prompt that proved wrong.
  7. git status: each entry changed compared with the start.

## Constraints
  - Touch ONLY: the new script, its new test, package.json (one script line), docs/PHASE_50D1A_RESULT.md.
    Anything else: stop and ask.
  - Do NOT edit src/ files, firestore.rules or importRecorderTemplate.ts.
  - Do NOT run any admin script, log in, or touch the real database. Do NOT start the dev server.
  - Do NOT modify, skip or weaken any existing test. Do NOT add dependencies.
  - Do NOT commit to git, stash, switch branches, or use GitHub / any cloud copy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
`docs/PHASE_50D1A_RESULT.md` shows:
- the new test failed first and passes after;
- the read-back keeps every rule;
- the built template renders 2 pages for a Tension-only record;
- all tests pass, tsc 0, and only the named files changed.

Then the owner runs it:
1. PowerShell in `C:\Users\seela\Desktop\LIMS-New`. Set `$env:GOOGLE_APPLICATION_CREDENTIALS` to your key
   (outside the project folder).
2. `npm.cmd run create:test-pdf-template -- --recorder-template "<Force template name>"`. This is report
   only: check that it found one Force template and two directions, Tension and Compression.
3. Run it again with `--apply`. Note the document id it prints.
4. In the app, PDF Templates now lists "TEST 50D1 - delete me". Do the 50D1 check: open the Tension-only
   Force draft, then Preview Certificate (Draft), then pick this template. You should get 2 pages, FRONT
   then Tension with End of Certificate, and no warning about Compression.
5. Delete the test template from PDF Templates.
