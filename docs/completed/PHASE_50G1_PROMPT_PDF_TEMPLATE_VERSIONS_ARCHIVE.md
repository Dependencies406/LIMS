# Phase 50G1 — PDF template versions and archive instead of delete

## Model and effort
**Claude Opus 5.5 · Effort: High**
Edits to a service with existing callers and tests, two new Firestore rules blocks, and four screens
with existing tests. The design is settled below; the hard part is that the failure is silent: a version
written with the wrong content, or an old version overwritten, looks fine today and only shows years later
when a certificate is reprinted. Stop the session (do not work around it) if: the baseline test count
differs from the one below, an anchor below is not where this prompt says, an existing test fails after
your change, or Task 1.3 finds a writer of `pdf_templates` not listed here.

## Context for a fresh session
- Governing: `docs/PHASE_50_STATUS.md` (Phase 50 table, "Owner decisions for 50G"); audit that found the
  gap: `docs/completed/PHASE_50A_RESULT.md` §4g and gap G18. Previous phase: `docs/completed/PHASE_50F_RESULT.md`.
  Permission rules this builds on: `docs/completed/PHASE_48G_RESULT.md`.
- Baseline after 50F: `npm test` **194 files / 3452 tests**, `npx tsc --noEmit` 0 errors.
- Owner decisions (2026-10-16), for ALL PDF templates (Job, Staff, Document index, Certificate):
  1. Every Save makes a new version. A version, once written, never changes. Each version records who
     saved it and when.
  2. A History button lists the versions (number, who, when). View only — no revert.
  3. Delete no longer deletes: it archives. An archived template disappears from every print picker and
     from the manager's normal list; a "Show archived templates" view lists them with a Restore button.
     Archive and Restore use the existing Delete permission (`pdfTemplates.delete`).
  4. A template that exists today counts as version 1. Duplicate makes a new template at version 1.
     Recorder Templates → Rename ID, which rewrites ticked layouts, also makes a new version (saved by the
     person renaming). A Job already linked to a template that is later archived still prints with it.
  NOT in 50G1 (50G2): a certificate remembering its template version, admin "change layout", admin
  "reset versions". Do not build any of these, but do not make them harder: versions live in their own
  top-level collection, keyed `<templateId>_v<n>`.
- Verified by the planner on 2026-10-16 (sizes / mtimes: `src/services/pdfTemplateService.ts` 8,438 bytes
  2026-10-07; `src/components/PdfTemplateManagerModal.tsx` 14,130 bytes 2026-10-07;
  `src/components/TemplateSelectorModal.tsx` 7,940 bytes 2026-10-07; `firestore.rules` 44,356 bytes
  2026-10-07; `src/services/staffPdfService.ts` 8,362 bytes 2026-05-27):
  - `pdfTemplateService.ts`: collection `'pdf_templates'` `:122`; `documentToTemplate` `:62-91` (metadata
    has author/createdAt/updatedAt only, `:85-89`); `templateToDocument` `:96-119`; `createTemplate`
    `:134-152` — ONE `setDoc` `:150`; `updateTemplate` `:171-201` — `getTemplate` then
    `setDoc(..., { merge: true })` `:200`, defined keys only `:187-195`; `duplicateTemplate` `:206-241`
    (goes through `createTemplate`); `deleteTemplate` `:246-249` is a hard `deleteDoc`; `getAllTemplates`
    `:254-263` orderBy `updatedAt` desc.
  - `src/modules/pdf-template-builder/types.ts:508-531` `PdfTemplate`; `metadata.version?: number` already
    exists (`:525`) but nothing writes it.
  - `firestore.rules:765-792` the `pdf_templates` block (helpers `callerRole`/`callerHasPermission`
    `:766-778`, four allow lines `:783, 789-791`). Pattern for an immutable collection:
    `recorderTemplateVersions` `:289-296` (`allow update: if false;`).
  - Existing tests that constrain the design (do NOT edit them; design around them):
    * `src/services/__tests__/firestoreRulesPdfTemplates.phase48g.test.ts:53-63` locks the exact update and
      delete lines of the `pdf_templates` block and "exactly four allow lines" inside it (nested `match`
      blocks would count) → the `pdf_templates` block is NOT touched; the new rules are two separate
      top-level blocks.
    * `src/services/__tests__/phase50d1aDirectionTestPdfTemplate.test.ts:230-234` expects `createTemplate`
      to call `setDoc` exactly once and compares that document key for key → `createTemplate` stays a
      single write and its document gains NO new key.
    * `src/components/__tests__/PdfTemplateManagerModal.phase48f.test.tsx:72-79` asserts the "Show" select
      options exactly → the archived view is a separate checkbox, not a new option.
    * `src/components/__tests__/PdfTemplateManagerModal.phase48g.test.tsx:72-144` counts buttons by title
      "Edit template" / "Duplicate template" / "Delete template" → the button that now archives keeps the
      title "Delete template"; new buttons use other titles.
    * The manager and selector tests mock `pdfTemplateService` with `getAllTemplates` only (48f `:13-16`,
      48g `:24-27`) → the archive state must arrive through `getAllTemplates`; no other service call when
      the list loads.
    * Builder tests read `mocks.updateTemplate.mock.calls[0][1]` (`PdfTemplateBuilderModal.phase48d.test.tsx:94`,
      `phase48e.test.tsx:133`) → adding a third argument is safe.
    * `src/services/__tests__/fakeFirestore.ts` supports `runTransaction` (`:238`, get/set/update/delete)
      and `getDocs` by collection prefix (`:102-103`).
  - Callers: `PdfTemplateBuilderModal.tsx:335` update, `:337` create, `:68` `currentUser`;
    `PdfTemplateManagerModal.tsx:32` `canDelete`, `:37-43` filter, `:57` load, `:87-97` `handleDelete`
    (`confirm` `:88`, `deleteTemplate` `:91`), Delete button `:271`; `TemplateSelectorModal.tsx:48` load,
    `:57-60` scope filter; `staffPdfService.ts:192-199` `getStaffTemplates`;
    `RecorderTemplateBuilderPage.tsx:706-707` rename list, `:746` `updateTemplate`, `:511` `currentUser`;
    `TemplateBasedPdfPreviewModal.tsx:172` `getTemplate(defaultTemplateId)` (a Job's linked template).
  - `currentUser` is the app `User` (`src/contexts/AuthContext.tsx:18`). Name pattern used elsewhere:
    `VoidedRecordsPage.tsx:62` `u.displayName || \`${u.firstName} ${u.lastName}\`.trim() || u.email || u.uid`.
- The problem: Save overwrites a template in place and Delete destroys it (`:200`, `:246-249`), so nothing
  can ever show what a template looked like when an earlier certificate or form was printed, and a deleted
  template is gone for good.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_50G1_PROMPT_PDF_TEMPLATE_VERSIONS_ARCHIVE.md — this file
  - src/services/pdfTemplateService.ts — the service you change (Task 2)
  - src/modules/pdf-template-builder/types.ts lines 500-535 — PdfTemplate
  - firestore.rules lines 285-300 and 760-795 — the pattern and the block you add after
  - src/components/PdfTemplateManagerModal.tsx — list, Delete, filter (Task 4)
  - src/components/TemplateSelectorModal.tsx lines 40-70; src/services/staffPdfService.ts lines 188-200
  - src/components/PdfTemplateBuilderModal.tsx lines 60-75 and 310-350; src/pages/RecorderTemplateBuilderPage.tsx
    lines 505-515 and 735-755 — the two update callers
  - the tests named in the Context (only the lines named) and src/services/__tests__/pdfTemplateService.phase48f.test.ts
    lines 1-50 — the firestore mock to copy for the new service test
Do not survey the codebase beyond these. This prompt supplies the map.

Work ONLY in the local folder C:\Users\seela\Desktop\LIMS-New. Never work on a GitHub or cloud copy.
Do not commit, do not ask the owner to commit, do not require a clean tree. Do NOT deploy anything.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui (with many uncommitted files — that is normal).

## Task 1 — Gate (nothing else starts until this passes)
1.1 Run `npm test` and `npx tsc --noEmit`. Expect 194 files / 3452 tests passing, tsc 0. If different, STOP.
    (Known flaky: pdfTemplateRenderer.test.ts "treb-table uses Thai-safe font pipeline…" may time out once;
    rerun once. Any other failure: STOP.)
1.2 Check every anchor in the Context; report the line numbers actually found. Locate by content.
1.3 Search src/ and scripts/ for 'pdf_templates' and for calls of pdfTemplateService methods. Report every
    hit. If anything WRITES pdf_templates other than createTemplate, updateTemplate, duplicateTemplate,
    deleteTemplate and the admin script scripts/createDirectionTestPdfTemplate.ts, STOP and report.
1.4 Confirm no collection named pdfTemplateVersions or pdfTemplateArchive is used anywhere yet.

## Task 2 — Service (src/services/pdfTemplateService.ts, types.ts)
Types (types.ts, next to PdfTemplate):
  - PdfTemplate gains `archived?: boolean` (filled by getAllTemplates only).
  - New `PdfTemplateVersion { id; templateId; version: number; content: <the template fields below>;
    savedByUid: string; savedByName: string; savedAt: string (ISO); recordedLater?: boolean }`.
Version content fields = exactly: name, description, scope, pageSize, orientation, pagePattern,
backgroundPdf, elements, pages — each only if present on the stored document.

Behaviour:
  a. createTemplate: UNCHANGED (one setDoc, same document keys). A template with no `currentVersion`
     field is at version 1 and has no version document yet.
  b. documentToTemplate: `metadata.version = data.currentVersion ?? 1`. Nothing else changes.
  c. updateTemplate(templateId, updates, savedBy?: { uid: string; name: string }) — ONE runTransaction:
     read the template doc (missing → throw the existing "Template <id> not found", write nothing);
     n = stored currentVersion ?? 1; if the stored doc has NO currentVersion, also write version 1 =
     the STORED content as it is (savedByUid = stored author ?? '', savedByName = '', savedAt = stored
     updatedAt (or createdAt), recordedLater: true); then write version n+1 = stored content merged with
     the defined updates (same keys as today, :187-195), savedBy from the argument ('' when omitted),
     savedAt = now; update the template doc with the same fields as today plus `currentVersion: n+1`.
     Version docs: collection 'pdfTemplateVersions', id `${templateId}_v${n}`, written with set; never
     update or delete one. Keep removeUndefined.
  d. getVersions(templateId): all version docs with that templateId, newest first (sort in code — a
     where + orderBy on two fields would need a new Firestore index).
  e. Archive: collection 'pdfTemplateArchive', doc id = templateId, `{ archived: boolean, changedByUid,
     changedByName, changedAt }`. archiveTemplate(id, by) sets archived true; restoreTemplate(id, by) sets
     it false. The template document and its versions are not touched.
  f. getAllTemplates: unchanged query, plus one read of pdfTemplateArchive (use query(collection(...))
     — the fake's getDocs takes a query); each template gets `archived: true` when its archive doc says
     so, else false. Archived templates are still RETURNED (the rename list and duplicate-name check use
     the full list); callers filter.
  g. getTemplate: unchanged (an archived template still loads — a Job linked to it still prints).
  h. deleteTemplate: leave the method as it is (no caller after Task 4). Do not remove code.

## Task 3 — Rules (firestore.rules)
Add two top-level blocks directly AFTER the pdf_templates block (after :792). Copy the two helper
functions character for character from the pdf_templates block (:766-778) into each.
    match /pdfTemplateVersions/{versionId} {
      <helpers>
      allow read: if request.auth != null;
      allow create: if request.auth != null && callerHasPermission('pdfTemplates.edit');
      allow update: if false;
      allow delete: if false;
    }
    match /pdfTemplateArchive/{templateId} {
      <helpers>
      allow read: if request.auth != null;
      allow create, update: if request.auth != null && callerHasPermission('pdfTemplates.delete');
      allow delete: if false;
    }
One short comment above each saying what it is (Phase 50G1). Do NOT change any other line of the file.

## Task 4 — Screens
  - PdfTemplateBuilderModal.tsx:335: pass savedBy { uid: currentUser.uid, name: <name pattern above> }.
  - RecorderTemplateBuilderPage.tsx:746: the same savedBy. No other change in this file.
  - PdfTemplateManagerModal.tsx:
    * Normal list = non-archived only (the "Show" filter applies on top, unchanged).
    * The "Delete template" button archives: confirm text "Archive this template? It will no longer be
      offered for printing. Certificates and forms already printed are not affected. You can restore it
      from 'Show archived templates'." → archiveTemplate; toast "Template archived".
    * A checkbox "Show archived templates" (next to the Show filter). When ticked the list shows ONLY
      archived templates; each has "Restore" (title "Restore template", only with canDelete) and History;
      no Edit / Duplicate / Delete on archived cards. Restore → restoreTemplate; toast "Template restored".
    * Every card (both views, every permission that can open the manager) gets a "History" button
      (title "Template history") opening a small modal (new file src/components/PdfTemplateHistoryModal.tsx):
      one line per version, newest first: "Version <n> · <name> · DD/MM/YYYY HH:mm" (local time);
      savedByName '' → "saved before version history". When getVersions returns none: one line
      "Version 1 · saved before version history · <template updatedAt>".
  - TemplateSelectorModal.tsx: drop archived templates before the scope filter (:57-60).
  - staffPdfService.ts getStaffTemplates: drop archived templates first, then the existing logic.
  - Do NOT change TemplateBasedPdfPreviewModal, the rename dialog's list, or any print path.

## Task 5 — New tests (do not edit existing ones)
  A. src/services/__tests__/phase50g1PdfTemplateVersions.test.ts (copy the mock from
     pdfTemplateService.phase48f.test.ts:14-30):
     1. create writes only pdf_templates/<id>; no version doc; metadata.version 1.
     2. first update with savedBy {uid 'u1', name 'Somchai'}: _v1 = the ORIGINAL content, recordedLater
        true, savedByName ''; _v2 = merged content, 'u1' / 'Somchai'; currentVersion 2; metadata.version 2.
     3. second update adds only _v3; _v1 and _v2 stored data deep-equal to before.
     4. a legacy doc set straight into the store (no currentVersion) → first update makes _v1 = that content.
     5. update of an unknown id throws and writes nothing.
     6. getVersions newest first.
     7. archive → getAllTemplates returns it with archived true; template doc deep-equal to before; no
        version written; restore → archived false; archive doc holds who/when.
     8. getTemplate still returns an archived template.
     9. duplicate of a template at version 3 → copy at metadata.version 1, no version docs for the copy.
  B. src/services/__tests__/firestoreRulesPdfTemplateVersions.phase50g1.test.ts (text test; copy block()
     from the 48G test): the two blocks contain exactly the allow lines above; helpers identical to the
     pdf_templates block's. (The unchanged 48G test proves the pdf_templates block is untouched.)
  C. src/components/__tests__/phase50g1PdfTemplateArchive.test.tsx: manager hides archived in the normal
     list; checkbox shows only archived with Restore (with delete permission) and without Edit/Duplicate/
     Delete; Delete → archiveTemplate called (not deleteTemplate); History modal lists versions and the
     "saved before version history" line; TemplateSelectorModal does not list an archived template;
     getStaffTemplates drops archived.
Run npm test and npx tsc --noEmit. All green, tsc 0.

## Task 6 — Report
Write docs/PHASE_50G1_RESULT.md containing:
  1. Pre-work output (all four commands, full paths).
  2. Baseline and final test counts (files / tests) and tsc, with the output lines; the arithmetic of the change.
  3. Every Context anchor with the line numbers actually found; the Task 1.3 search output.
  4. The diff of each changed file — only your hunks (several files already had uncommitted changes; say which are yours).
  5. The list of every file created or changed. It must be exactly: pdfTemplateService.ts, types.ts,
     firestore.rules, PdfTemplateBuilderModal.tsx, RecorderTemplateBuilderPage.tsx, PdfTemplateManagerModal.tsx,
     PdfTemplateHistoryModal.tsx (new), TemplateSelectorModal.tsx, staffPdfService.ts, the three new test
     files, this RESULT file.
  6. Anything in this prompt that proved wrong.
  7. For the owner, in Thai: the steps IN THIS ORDER — (1) deploy the rules first:
     `firebase deploy --only firestore:rules` (safe for the app now online: only two new collections);
     (2) then run the new code / deploy hosting — the new Save writes versions and FAILS without step 1;
     (3) how to check: edit a template, Save twice, History shows 3 versions with his name; Delete → gone
     from the print list, visible under "Show archived templates"; Restore → back.

## Constraints
  - Touch ONLY the files named above. Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT add a Firestore index.
  - Do NOT change: the pdf_templates rules block, createTemplate's document, any renderer or print path,
    TemplateBasedPdfPreviewModal, the rename dialog list, roles/permissions.
  - Do NOT build 50G2 (record remembers version, change layout, reset).
  - Do NOT move or delete any file in docs/. Do NOT commit. Do NOT deploy.
  - Work only in C:\Users\seela\Desktop\LIMS-New — never GitHub, never a cloud copy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
- `docs/PHASE_50G1_RESULT.md` shows all tests passing (194 + 3 new files), tsc 0, no existing test changed,
  and the file list is exactly the one in Task 6.
- After the owner deploys the rules and runs the new code: Save a template twice → History shows Version 1
  ("saved before version history"), Version 2 and Version 3 with his name and time; Delete → the template is
  gone from the Print picker and shows under "Show archived templates"; Restore → it is back in the list.
