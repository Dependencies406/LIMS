# Phase 50G3 — Admin resets a PDF template's versions

## Model and effort
**Claude Opus 5.5 · Effort: High**
Small surface (one service method, one rules block, one dialog), but it is the first code in this app that
DELETES template history, and the failure is silent: a reset that removes a version some certificate still
prints from would make that certificate unprintable months later. The refusal check and the rules are the
hard part. Stop the session (do not work around it) if: the baseline differs from the one below, an anchor
is not where this prompt says, an existing test other than the two approved lines fails, or `fakeFirestore.ts`
cannot do what Task 1.4 asks.

## Context for a fresh session
Governing: `docs/completed/PHASE_50G1_RESULT.md` (versions + archive), `docs/completed/PHASE_50G2_RESULT.md`
(certificate layout lock), `docs/PHASE_50_STATUS.md` ("Owner decisions for 50G3").
Verified by the planner on 2026-10-17 by reading the files in `C:\Users\seela\Desktop\LIMS-New` (sizes in bytes):
- `src/services/pdfTemplateService.ts` (14,001): `VERSIONS_COLLECTION` :29; `versionContentOf` :45-51;
  `getTemplateAtVersion` :217-225; `updateTemplate` :233-278 (`currentVersion ?? 1` :247; writes `_v1`
  recordedLater only when `currentVersion` is undefined :248-261); `versionRef` = `<templateId>_v<n>` :280-282;
  `getVersions` :306-312 (single-field `where`, sorted in code).
- `src/services/certificateLayoutService.ts` (6,650): every lock (:86-97) and change (:134-148) writes one
  `certificateLayoutEvents` document carrying `templateId`; a change also carries `fromTemplateId`. It imports
  `pdfTemplateService` (:18) — so pdfTemplateService must NOT import it back.
- `firestore.rules` (48,508): `match /pdfTemplateVersions/{versionId}` :823; its allow lines :838-841
  (`update: if false` :840, `delete: if false` :841); its own `callerRole()` helper :824.
  `certificateLayoutEvents` read = any signed-in user (:488 area).
- `src/components/PdfTemplateHistoryModal.tsx` (3,256): `lineFor` :27-30; list rendered as `<li>` :81-85.
- `src/components/PdfTemplateManagerModal.tsx` (17,842): `useOptionalCurrentUser` :25-31; `loadTemplates` :75-85;
  `handleDelete` uses `confirm(...)` :110; History modal rendered :368-370.
- `src/modules/pdf-template-builder/types.ts` (25,365): `PdfTemplateVersion` :549-561; `PdfTemplateActor` :601;
  `pdfTemplateActorOf` :611.
- `src/contexts/AuthContext.tsx`: `isAdmin = currentUser?.role?.toLowerCase() === 'admin'` :96.
- `src/services/__tests__/firestoreRulesPdfTemplateVersions.phase50g1.test.ts` (4,059): lines :54-55 expect
  `'allow update: if false;'` and `'allow delete: if false;'`.
- `src/components/__tests__/phase50g1PdfTemplateArchive.test.tsx` mocks `useAuth` with an **admin** user (:18-20)
  and asserts the History `<li>` texts exactly (:175-215).
Baseline at the end of 50G2: Test Files 200 / Tests 3519, tsc 0.

The problem: once a test template looks right, its History is full of test versions (v1…v12). The owner wants an
Admin to restart it at Version 1 — but never for a template whose versions a certificate may still print from.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_50G3_PROMPT_PDF_TEMPLATE_VERSION_RESET.md — this file
  - src/services/pdfTemplateService.ts — where reset goes
  - src/components/PdfTemplateHistoryModal.tsx, src/components/PdfTemplateManagerModal.tsx — the screen
  - firestore.rules lines 820-845 only — the versions block
  - src/services/__tests__/fakeFirestore.ts — for Task 1.4 only
Do not re-survey the codebase; the map is in this file.
Work ONLY in the local folder C:\Users\seela\Desktop\LIMS-New. Do not commit, do not push, do not use GitHub
or any cloud copy. A dirty working tree is normal here.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui

## Owner decisions (2026-10-16/17) — build exactly these
  D1 Admin only. The current content becomes Version 1; every other version is removed.
  D2 Refused when ANY certificateLayoutEvents document has ever named this template (as templateId or as
     fromTemplateId) — even if the certificate was later changed to another layout. Message:
     "This template has been used for a certificate, so its versions cannot be reset. Use Duplicate instead."
     A DRAFT preview never locks, so it never blocks a reset.
  D3 History then shows ONE line for Version 1: "Version 1 · Reset by <name> · DD/MM/YYYY HH:mm".
     A second reset replaces it (only the latest reset line is kept).
  D4 The Reset button is in the History dialog, shown only to an Admin and only when the template's
     current version (template.metadata.version) is above 1. Archived templates are not excluded.
     Clicking asks: confirm(`Reset the versions of "<name>"? Its current content becomes Version 1 and
     Versions 1–<n> are removed. This cannot be undone.`) — same confirm() pattern as handleDelete.
  D5 Owner approved changing EXACTLY two existing test lines: firestoreRulesPdfTemplateVersions.phase50g1
     .test.ts :54 and :55, to the two new allow lines of Task 3 (character for character). Nothing else
     in that file, including the it() title at :50.

## Task 1 — Gate (nothing else starts until all pass)
1.1 Baseline: npm test and npx tsc --noEmit. Expect 200 files / 3519 tests, tsc 0. Different → STOP.
1.2 Check every anchor in "Context" by CONTENT; report the lines you actually find and the file sizes.
1.3 Search src/, scripts/, functions/src for "pdfTemplateVersions" and "certificateLayoutEvents". Report all
    hits. Any WRITER of either outside pdfTemplateService.ts / certificateLayoutService.ts → STOP.
1.4 fakeFirestore: confirm (with line numbers) that getDocs supports a single where('==') and that a
    transaction supports get, set, update and delete. If not → STOP (do not edit fakeFirestore.ts).

## Task 2 — Service: pdfTemplateService.resetVersions(templateId, by: PdfTemplateActor)
  a) Before any write: query certificateLayoutEvents where templateId == id, and again where
     fromTemplateId == id (collection name as a string constant in pdfTemplateService; do NOT import
     certificateLayoutService — circular). Any document → throw the D2 message. Nothing written.
  b) List the versions with getVersions(id).
  c) One runTransaction: read the template. Missing → throw "Template <id> not found". currentVersion
     undefined or 1 → throw "This template is already at Version 1." currentVersion differs from the
     highest version listed in b) → throw "This template was just saved by someone else. Close History and
     try again." Then: delete every listed version document EXCEPT <id>_v1; set (overwrite, no merge)
     <id>_v1 = { templateId, version: 1, content: versionContentOf(stored), savedByUid: by.uid,
     savedByName: by.name, savedAt: <ISO now>, reset: true } via removeUndefined; update the template with
     { currentVersion: 1 } ONLY (no other field, updatedAt unchanged — the content does not change).
     Do not delete and re-write <id>_v1 in the same transaction (one write per document).
  d) types.ts: add `reset?: boolean` to PdfTemplateVersion with a one-line comment.
  Do NOT change updateTemplate, createTemplate, getTemplateAtVersion or getVersions.

## Task 3 — Rules: the pdfTemplateVersions block only
  Replace :840 and :841 with exactly:
    allow update: if request.auth != null && callerRole() == 'admin' && request.resource.data.reset == true && request.resource.data.version == 1 && request.resource.data.templateId == resource.data.templateId && versionId == resource.data.templateId + '_v1' && request.resource.data.savedByUid == request.auth.uid;
    allow delete: if request.auth != null && callerRole() == 'admin';
  Update the block's comment (:820-821) to say Phase 50G3 lets an Admin reset. Leave read/create, the
  helpers and every other block untouched. Then make D5's two-line test edit and show the diff.

## Task 4 — Screen
  PdfTemplateHistoryModal: new OPTIONAL props `isAdmin?: boolean` (default false), `actor?: PdfTemplateActor`,
  `onReset?: () => void`. Button "Reset versions" (title "Reset versions") outside the <ul>, per D4; no actor
  → button hidden. After confirm: call resetVersions; success → reload the list and call onReset; error →
  show the error message in red under the list, list unchanged. A version with reset === true renders
  through lineFor as "Version 1 · Reset by <savedByName> · <time>". Every existing line format unchanged.
  PdfTemplateManagerModal: pass isAdmin (derived from the SAME useOptionalCurrentUser value, same
  lower-case rule as AuthContext.tsx:96 — no second useAuth call), actor = pdfTemplateActorOf(currentUser)
  when signed in, and onReset = loadTemplates.

## Task 5 — Tests (new files only)
  Service (fakeFirestore): v3 template → after reset only _v1 exists, content = live content, reset true,
  savedBy = admin, template currentVersion 1 and its content/updatedAt unchanged; getTemplateAtVersion(id,1)
  returns that content; a following updateTemplate writes _v2 and currentVersion 2 (no recordedLater _v1);
  an event with templateId == id → refused, store byte-identical before/after; same with only
  fromTemplateId == id; an event for ANOTHER template → reset proceeds; currentVersion 1 / missing →
  "already at Version 1", nothing written; unknown id → throws, nothing written; currentVersion higher than
  the listed versions → "just saved by someone else", nothing written.
  Screen: admin + version 3 → button shown; non-admin → hidden; admin + version 1 → hidden; confirm
  cancelled → resetVersions not called; confirm OK → called with (id, actor), list shows the Reset line,
  onReset called; refusal → red D2 message, list unchanged.

## Task 6 — Report
Write docs/PHASE_50G3_RESULT.md: pre-work output; test counts and tsc before/after; Task 1 findings with
line numbers; diffs of this phase's hunks only (the two test lines included); files created/changed and
`git status --short` compared with the start; what in this prompt proved wrong; §7 owner steps in Thai —
deploy rules FIRST (`firebase deploy --only firestore:rules`), then the code — plus the owner check from
"Done when" below.

## Constraints
  - Touch ONLY: pdfTemplateService.ts, types.ts, firestore.rules (versions block), PdfTemplateHistoryModal.tsx,
    PdfTemplateManagerModal.tsx, the two approved test lines, new test files, the RESULT file.
    Anything else, stop and ask.
  - Do NOT modify any other existing test. If you think you must, stop and explain.
  - Do NOT touch certificateLayoutService.ts, TemplateBasedRecordPdfGenerator.tsx, the pdf_templates rules
    block, or fakeFirestore.ts.
  - Do NOT add dependencies or Firestore indexes.
  - Do NOT commit, push, or move work to GitHub/cloud.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
`npm test` and `npx tsc --noEmit` are green with only new tests added (and the two approved lines changed), and the
owner, after deploying rules then code, sees:
1. Duplicate any template, Save it twice → History shows Versions 1–3. As Admin press "Reset versions", confirm →
   History shows only "Version 1 · Reset by <your name> · <now>". Save once more → History shows Version 2 on top.
2. "TEST 50G2 - delete me" (locked to the 50G2 test certificate) → History → Reset → red message
   "…cannot be reset. Use Duplicate instead."; its versions are all still listed.
3. Signed in as a non-Admin, History has no "Reset versions" button.
