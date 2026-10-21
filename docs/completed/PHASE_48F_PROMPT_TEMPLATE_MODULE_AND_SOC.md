# Phase 48F — Each template belongs to one module; SoC file replace never loses the file

## Model and effort
**Claude Opus 5.5 · Effort: High**
This is UI work plus one upload-order fix, over code with callers and tests. The silent
failure modes are: a template that disappears from the module that needs it, and a Job
that points at a deleted file. STOP if any change would hide an existing template from a
module where it shows today, or alter how a PDF renders.

## Context for a fresh session
Previous: `docs/completed/PHASE_48E_RESULT.md`. 48A–48E are closed and uncommitted in the
tree.

**SEAM FREEZE (whole of Stage 1).** Do not change any of these:
- `pdfTemplateRenderer.renderTemplateWithContext`, `pdfDataResolver.validateTemplate`;
- `RecordTableElement`;
- `pdfTemplateService.getAllTemplates` / `updateTemplate` signatures;
- `TemplateBasedRecordPdfGenerator` props;
- `renderRecordTable.ts`, `recordTemplatePrintService.ts`, `templateIdRename.ts`.

**Owner decisions (2026-10-07):**
- M1. Every template is used by exactly ONE module. No template is shared.
- M2. The modules that print from templates: Job (Request), Staff, Document index, and
  Calibration certificate (Record). Job is the main one, but all four must be offered.
- M3. Existing templates are not re-assigned automatically. The owner assigns each one.
  Until then, an unassigned template keeps showing everywhere it shows today.

Verified facts (read 2026-10-07 at the 48E state; locate by CONTENT, report actual lines):
1. `src/modules/pdf-template-builder/types.ts`
   - `PdfTemplateScope` (:440): 'jobs' | 'customers' | 'documents' | 'global' | 'staff' |
     'equipment' | 'calibrationRecords'.
   - `PdfTemplate.scope?` (:450), documented as "Defaults to 'global'".
2. `src/components/PdfTemplateBuilderModal.tsx`
   - A NEW template gets `scope: initialScope ?? 'global'` (~:194).
   - Nothing in the builder shows or changes `scope`.
   - Callers that pass `initialScope`:
     - TemplateBasedPdfPreviewModal: 'jobs' (~:620);
     - TemplateBasedDocumentsPdfGenerator: 'documents' (:117);
     - TemplateBasedRecordPdfGenerator: 'calibrationRecords' (:132).
   - `PdfTemplateManagerModal` (Settings → PDF Templates, :242) passes none, so every
     template made there is 'global'.
3. `src/components/TemplateSelectorModal.tsx:52-55` shows templates whose scope is the
   module's scope, OR 'global', OR missing. Staff passes `scope="staff"`
   (`StaffPage.tsx:721`), and the Job preview passes "jobs" (~:607).
4. `src/components/PdfTemplateManagerModal.tsx`: each card (:161-200) shows the name and
   the updated date. It shows no module, and the list has no filter.
5. CORRECTED after the first run (that run stopped here; see "First run" below).
   `pdfTemplateService.ts` never stores or loads `scope`:
   - `templateToDocument` (:94-114) writes a fixed list of fields;
   - `updateTemplate` (:166-196) copies a fixed list of fields;
   - `documentToTemplate` (:62-89) returns a fixed list of fields;
   - `duplicateTemplate` (:200-235) copies neither `scope` nor the template-level
     `orientation`.
   So at run time every template has `scope === undefined`, and every selector shows
   every template. The `pdf_templates` Firestore rule (~:765) does not validate fields.
   This phase therefore DOES change pdfTemplateService (Task 2b), without changing any
   function signature.
6. Existing builder tests (48A/48D/48E) open and SAVE templates that have no scope, and
   create new templates with no initialScope. Anything that blocks Save for an
   unassigned template would break them, so do not block Save.
7. `src/components/StatementOfConformityPdfUpload.tsx` `handleFile` (:35-68):
   - when a file already exists, `deleteJobAttachment(attachment.id)` runs BEFORE
     `uploadStatementOfConformityReferencePdf` (`services/fileUploadService.ts:167`);
   - if the upload throws (too large, not a PDF, network), the old file is already
     gone, but the Job still points to it, so the link is broken.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_48F_PROMPT_TEMPLATE_MODULE_AND_SOC.md — this file
  - src/components/PdfTemplateBuilderModal.tsx: ONLY the load effect (~:130-200) and the
    top toolbar around the template-name input
  - src/components/PdfTemplateManagerModal.tsx (whole, 258 lines)
  - src/components/TemplateSelectorModal.tsx :1-160
  - src/components/StatementOfConformityPdfUpload.tsx (whole)
  - src/services/fileUploadService.ts :150-200 (uploadStatementOfConformityReferencePdf,
    deleteJobAttachment)

## STOP GATE — FIRST, BEFORE ANYTHING ELSE
This prompt runs ONLY in Claude Code on the owner's own PC, in
C:\Users\seela\Desktop\LIMS-New. A cloud/web session or a fresh clone from GitHub is
the WRONG copy.
STOP at once, change nothing, and reply only "Wrong copy — run this in Claude Code on
the PC folder C:\Users\seela\Desktop\LIMS-New" if ANY of these is true:
  - the working directory is not C:\Users\seela\Desktop\LIMS-New
  - `git merge-base --is-ancestor 53d04b2 HEAD` fails (HEAD may be 53d04b2 or a later
    commit by the owner; either is fine)
  - docs/completed/PHASE_48E_RESULT.md is missing
  - src/modules/pdf-template-builder/groups.ts is missing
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
`npm test`, `npx tsc --noEmit`, `npm run build`. Expected 124 files / 2414 tests, all
clean. Else STOP.

## Task 2 — One label list
New file `src/modules/pdf-template-builder/templateModules.ts`:
  - The four modules in this order, value → label:
    - 'jobs' → "Job (Request)";
    - 'staff' → "Staff";
    - 'documents' → "Document index";
    - 'calibrationRecords' → "Calibration certificate (Record)".
  - `isAssigned(template)`: true only when `scope` is one of those four.
  - `moduleLabel(template)`: the label, or "Not assigned" for 'global', a missing
    scope, or any other value.
  - 'customers' and 'equipment' are not offered: nothing prints from them. Leave the
    type as it is.

  b. `src/services/pdfTemplateService.ts` (no signature changes):
     - `templateToDocument`: write `scope` when it is defined.
     - `updateTemplate`: `if (updates.scope !== undefined) updateData.scope = updates.scope;`
     - `documentToTemplate`: `scope: data.scope`. Leave it undefined when it is missing,
       so unassigned templates stay unassigned (M3).
     - `duplicateTemplate`: the copy keeps the original's `scope`, since a copy of a Job
       template is a Job template. Change nothing else in duplicate.
     Effect, which the owner has accepted: existing templates are unchanged, because none
     has a stored scope. A template created from now on in the Job preview, the
     Documents generator or the Record generator is saved with that module. It then no
     longer shows in the other modules' selectors.

## Task 3 — "Used for" in the builder (M1, M3)
  a. In the top toolbar, right after the template-name input, add a small select
     labelled "Used for". Its options are "— Not assigned —" plus the four modules.
     - It shows the template's current module.
     - Changing it updates `template.scope` through the existing template-field update
       path, as one undo step, like the name field.
     - "— Not assigned —" sets 'global'.
  b. While the template is not assigned, show a small amber note beside the select:
     "Choose which module uses this template". Save is NOT blocked (fact 6).
  c. New templates: the select starts at `initialScope` when given, as now. Otherwise it
     starts at "— Not assigned —" (scope 'global', as now). There is no data migration and
     no automatic assignment.

## Task 4 — Settings list (PdfTemplateManagerModal)
  a. Each card shows a badge with `moduleLabel(template)`. "Not assigned" is amber; the
     modules are neutral grey.
  b. Above the grid, a "Show:" select: All · Job (Request) · Staff · Document index ·
     Calibration certificate (Record) · Not assigned. It filters the cards; the
     default is All. Editor state only.
  c. Nothing else on the cards or in the list changes.

## Task 5 — Module selectors (no behaviour change)
TemplateSelectorModal keeps its rule exactly (fact 3): the module's own templates plus
unassigned ones. Once the owner assigns every template, each module sees only its own.
  - Only change its wording: the line "Showing {scope} & shared templates" becomes
    "Showing {module label} templates and templates not yet assigned".
  - An unassigned template in the list shows the amber "Not assigned" badge, using the
    existing badge spot (~:150).
  - Do not change which templates are listed.

## Task 6 — SoC replace keeps the old file until the new one is in
In StatementOfConformityPdfUpload `handleFile`:
  1. upload the new file;
  2. write the Job's reference to the new file;
  3. ONLY THEN delete the old attachment (if there was one).
  - If step 1 or 2 fails: the old file and the Job's reference are untouched, and the
    error message is shown (existing toast).
  - If step 2 fails after step 1 succeeded: try to delete the NEW file, so it is not
    left orphaned. Ignore a failure of that delete, beyond a console warning. Then show
    the error. The old file and the reference stay as they were.
  - If step 3 fails: the Job already points at the new file. Log a console warning,
    and still show success.
  - "Remove" (handleRemove) is unchanged.

## Task 7 — Proof
NEW tests (no existing test modified):
  - pdfTemplateService (mock Firestore the way existing service tests do, or test the
    pure mappers if they can be exported without a signature change):
    - create → get keeps scope;
    - update with a scope → get keeps it;
    - update without a scope leaves the stored scope alone;
    - a document with no scope loads as undefined;
    - duplicate keeps scope.
  - templateModules: labels; isAssigned / moduleLabel for each of the four, 'global',
    missing and 'customers'.
  - Builder:
    - an existing template with no scope → the select shows "— Not assigned —" with the
      amber note;
    - choose "Job (Request)" → Save → the saved template has scope 'jobs';
    - one undo restores the previous value;
    - a new template opened with initialScope 'staff' → the select shows "Staff";
    - Save still works for an unassigned template.
  - Settings list: badges for an assigned and an unassigned template; the "Show"
    filter shows only the matching cards; "Not assigned" shows 'global' and missing.
  - TemplateSelectorModal with scope 'jobs' and templates of jobs, staff, global and
    missing scope → exactly the jobs, global and missing ones, as before; the new wording
    and the badge appear.
  - SoC:
    - an upload that rejects → deleteJobAttachment is NOT called and the Job is not
      updated;
    - a success → upload, then the Job update, then deleteJobAttachment(old id), in
      that order;
    - a delete that rejects after a successful upload → the Job still holds the new file
      and success is shown;
    - with no previous file → no delete call;
    - a Job update that rejects after a successful upload → the NEW file is deleted, and
      the old one is not.
Run `npm test`, `npx tsc --noEmit`, `npm run build`. All clean.
If an existing test fails, STOP and report it. Do not edit the test.

## Task 8 — Report
docs/PHASE_48F_RESULT.md. Overwrite the first run's stop report, but keep it as a short
"First run (stopped)" section at the top. Then add:
  - stop gate and pre-work;
  - full diff, and the new files;
  - test counts before/after, tsc and build;
  - anything in this prompt that proved wrong;
  - owner deploy: hosting only (`npm run build`, `firebase deploy --only hosting`),
    then reload LIMS tabs;
  - owner checks:
    (a) Settings → PDF Templates: every card shows its module or "Not assigned", and the
        "Show" filter works;
    (b) open each real template, set "Used for" to the right module, Save. Setting the
        module is the only change to make; do not touch the layout;
    (c) after (b), the Job PDF preview's template list shows only Job templates, and
        Staff only Staff templates;
    (d) on a TEST job: upload a SoC PDF, then try to replace it with a non-PDF or an
        over-size file → an error is shown and the old PDF still opens from the Job;
        replace it with a valid PDF → the new one opens.

## Constraints
  - Touch ONLY:
    - src/components/PdfTemplateBuilderModal.tsx (the "Used for" select and note);
    - src/components/PdfTemplateManagerModal.tsx (badge, filter);
    - src/components/TemplateSelectorModal.tsx (wording and badge only);
    - src/components/StatementOfConformityPdfUpload.tsx (handleFile order);
    - NEW: templateModules.ts, test files, docs/PHASE_48F_RESULT.md.
    - src/services/pdfTemplateService.ts (Task 2b only);
  - Do NOT change: types.ts, fileUploadService, the renderer,
    pdfDataResolver, TemplateBasedRecordPdfGenerator,
    TemplateBasedDocumentsPdfGenerator, TemplateBasedPdfPreviewModal, StaffPage, rules or
    data. SEAM FREEZE above.
  - Do not migrate or bulk-edit stored templates.
  - Do NOT add dependencies. Do NOT modify existing tests. Do NOT delete files.
  - Do NOT deploy, commit or push.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_48F_RESULT.md` shows tests, tsc and the build clean, and only the listed
   files changed.
2. Owner checks (a)–(d) pass.
