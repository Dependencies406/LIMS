# Phase 48G — The five PDF Templates permissions become real locks

## Model and effort
**Claude Opus 5.5 · Effort: High**
This edits `firestore.rules`, which cannot be executed on this machine (there is no
emulator). The rules failure modes are silent:
- a rule that locks everyone out, including admin;
- a rule that still lets everyone in.
Write the rules by copying the proven `records` / `customers` pattern exactly. STOP if
anything would change who can READ templates: printing a PDF needs that read.

## Context for a fresh session
Previous: `docs/completed/PHASE_48F_RESULT.md`. 48A–48F are closed and uncommitted.

**SEAM FREEZE (whole of Stage 1).** Do not change any of these:
- `pdfTemplateRenderer.renderTemplateWithContext`, `pdfDataResolver.validateTemplate`;
- `RecordTableElement`;
- `pdfTemplateService.getAllTemplates` / `updateTemplate` signatures;
- `TemplateBasedRecordPdfGenerator` (props AND internals);
- `renderRecordTable.ts`, `recordTemplatePrintService.ts`, `templateIdRename.ts`.

**Owner decisions (2026-10-07):**
- P1. "View" (`pdfTemplates.view`) controls ONLY the template management screen
  (Settings → PDF Templates). Printing PDFs from Job, Staff, Document index and Record
  stays open to every signed-in user.
- P2. Only the role's permissions count. The template's author gets no extra rights:
  editing needs `pdfTemplates.edit`, and deleting needs `pdfTemplates.delete`.
- P3. Make it a real lock: `firestore.rules` changes. The owner deploys the rules
  himself.

Verified facts (read 2026-10-07; locate by CONTENT, report actual lines):
1. `src/services/roleService.ts:60-65`: the five actions are `pdfTemplates.view`,
   `.create`, `.edit`, `.delete` and `.duplicate`. A grep finds NO call site for any
   of them outside roleService and `src/types/index.ts:11-12`.
2. `firestore.rules`, `match /pdf_templates/{templateId}` (~:765):
   - read: any signed-in user;
   - create: any signed-in user;
   - update and delete: the author (`isOwner()`) or `getUserRole() == 'admin'`.
3. Permission-aware rules exist, and functions are LOCAL to each match block:
   - `match /customers/{customerId}` (~:53-66) defines its own `callerRole()` and
     `callerHasPermission(action)`;
   - the records block (~:330) repeats them;
   - both fail CLOSED: a missing `roles/{role}` document grants nothing, even to admin.
   - pdf_templates needs its own copy of both functions.
4. `src/contexts/PermissionContext.tsx`:
   - `usePermissions()` gives `can(action)`;
   - the default context (no provider) returns false;
   - in the app, a user whose `isAdmin` is true is granted everything (~:50), from the
     client side only.
   - So client and rules can disagree for admin if `roles/admin` lacks these actions.
5. Where templates are created, edited, deleted and duplicated from the UI:
   - `SettingsPage.tsx` ~:231-241: the "PDF Templates" card opens
     `PdfTemplateManagerModal`;
   - `PdfTemplateManagerModal.tsx`:
     - Create buttons (~:117, ~:153);
     - card buttons Edit (~:239), Duplicate (~:246) and Delete (~:253);
   - `TemplateSelectorModal.tsx`: "+ Create New Template" (~:130, ~:180-185), shown
     when a caller passes `onCreateNew`. The callers are the Job preview, the Documents
     generator and the Record generator.
   - The builder itself is only reachable through those entry points.
6. Existing builder tests (48A/D/E/F) render PdfTemplateBuilderModal WITHOUT a
   PermissionProvider. Any `can()` gate inside the builder would disable Save in them.
   So the builder is NOT gated: its entry points and the rules are the locks.
7. `scripts/reportRecordPermissionRolloutReadiness.ts` (READ-ONLY, run by the owner with
   his service-account key) prints whether `roles/admin` and `roles/staff` exist and
   their permissions arrays.

## Prompt
```
Read first:
  - CLAUDE.md — RULE 1 especially
  - docs/PHASE_48G_PROMPT_PDF_TEMPLATE_PERMISSIONS.md — this file
  - firestore.rules: the pdf_templates block, the customers block (~:53-105) and the
    records block's helper functions (~:325-345)
  - src/contexts/PermissionContext.tsx (whole)
  - src/services/roleService.ts :1-180 (ALL_PERMISSIONS, DEFAULT_ROLE_PERMISSIONS)
  - src/pages/SettingsPage.tsx :220-250 and where PdfTemplateManagerModal is rendered
  - src/components/PdfTemplateManagerModal.tsx, src/components/TemplateSelectorModal.tsx
  - scripts/reportRecordPermissionRolloutReadiness.ts (read only; do NOT run it)

## STOP GATE — FIRST, BEFORE ANYTHING ELSE
This prompt runs ONLY in Claude Code on the owner's own PC, in
C:\Users\seela\Desktop\LIMS-New. STOP, change nothing, and reply only "Wrong copy — run
this in Claude Code on the PC folder C:\Users\seela\Desktop\LIMS-New" if:
  - the working directory differs;
  - `git merge-base --is-ancestor 53d04b2 HEAD` fails;
  - docs/completed/PHASE_48F_RESULT.md or
    src/modules/pdf-template-builder/templateModules.ts is missing.
NEVER suggest or run commit, push, pull, clone, stash, branch checkout/switch, `git rm`,
a move to a cloud session, or ANY deploy (`firebase deploy` of any target). The owner
commits and deploys himself. Uncommitted changes are expected; leave them alone.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    git log --oneline -3
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup.

## Task 1 — Baseline and the lock-out check (the gate)
  a. `npm test`, `npx tsc --noEmit`, `npm run build`. Expect 130 files / 2447 tests, all
     clean. Else STOP.
  b. Confirm that `DEFAULT_ROLE_PERMISSIONS.admin` contains all five pdfTemplates
     actions. Report the line.
  c. Confirm that the readiness script prints `roles/admin.permissions` in full. If it
     does not, report that; do NOT edit or run the script.
  d. A grep proving no other code writes `pdf_templates`. Include functions/src.

## Task 2 — The UI locks
Use `usePermissions().can(...)`. Hide what the user may not use; no disabled
placeholders.
  - SettingsPage: show the "PDF Templates" card only with `pdfTemplates.view`.
  - PdfTemplateManagerModal:
    - both Create buttons need `pdfTemplates.create`;
    - Edit needs `pdfTemplates.edit`;
    - Duplicate needs `pdfTemplates.duplicate`;
    - Delete needs `pdfTemplates.delete`.
    A user with only `view` sees the cards, badges and filter, with no action buttons.
  - TemplateSelectorModal: "+ Create New Template" shows only when `onCreateNew` is
    given AND `can('pdfTemplates.create')`. The template list and selecting a template
    are unchanged (P1).
  - Do NOT touch PdfTemplateBuilderModal (fact 6), the generators, the Job preview,
    StaffPage or any printing path.

## Task 3 — The rules (P2, P3)
Replace ONLY the body of `match /pdf_templates/{templateId}`:
  - Define LOCAL `callerRole()` and `callerHasPermission(action)`, character-for-
    character like the customers block (fact 3). They fail closed.
  - `allow read: if request.auth != null;` — UNCHANGED (P1).
  - `allow create: if request.auth != null && (callerHasPermission('pdfTemplates.create')
    || callerHasPermission('pdfTemplates.duplicate'));`
  - `allow update: if request.auth != null && callerHasPermission('pdfTemplates.edit');`
  - `allow delete: if request.auth != null && callerHasPermission('pdfTemplates.delete');`
  - Remove `isOwner()` and the local `getUserRole()` if nothing else in this block uses
    them (P2: no author rights).
Change nothing else in firestore.rules. Show the full before/after of this block.

## Task 4 — Proof
NEW tests (no existing test modified). Mock usePermissions the way existing tests mock
contexts:
  - SettingsPage, or the smallest render that shows the card: the card is hidden
    without view and shown with it.
  - PdfTemplateManagerModal:
    - view only → cards visible, no Create/Edit/Duplicate/Delete;
    - each permission alone → only its button(s);
    - all five → all buttons.
  - TemplateSelectorModal:
    - with onCreateNew and create → the button shows;
    - with onCreateNew but no create → hidden;
    - the list of templates is identical in both cases.
  - A text test on firestore.rules: read the file and assert that the pdf_templates
    block contains the four allow lines above and has no `isOwner` or `'admin'`
    comparison. This only proves the TEXT; it does not execute the rules. Say so in
    the report.
Run `npm test`, `npx tsc --noEmit`, `npm run build`. All clean.
If an existing test fails, STOP and report it. Do not edit the test.

## Task 5 — Report
docs/PHASE_48G_RESULT.md:
  - stop gate, pre-work, and the Task 1 findings;
  - full diff, including the rules block before/after;
  - test counts before/after, tsc and build;
  - anything in this prompt that proved wrong;
  - OWNER STEPS IN THIS ORDER. The rules must NOT be deployed before steps 1–2:
    1. Run the read-only readiness script with your service-account key, as written in
       its header. Confirm that `roles/admin` EXISTS and its permissions include all
       five `pdfTemplates.*`. If either is not true, STOP: open Roles → Administrator,
       tick the five PDF Templates boxes, Save, and run the script again.
    2. In Roles, tick the PDF Templates boxes for each other role as the lab wants.
    3. `npm run build` → `firebase deploy --only hosting`.
    4. `firebase deploy --only firestore:rules`.
    5. Reload all LIMS tabs.
  - owner checks after step 5:
    (a) as admin: Settings → PDF Templates opens; create, edit (incl. "Used for"),
        duplicate and delete a THROWAWAY template all work;
    (b) as a user whose role has only View: the screen opens with no action buttons;
        Job PDF preview still prints;
    (c) as a user whose role has no PDF Templates boxes: the card is hidden; Job PDF
        preview still prints, and "+ Create New Template" is hidden in its template list;
    (d) as a user with Create but not Edit: create a new template and Save once → it
        saves. Change it and Save again → "Failed to save template". This is expected:
        a second save is an edit.
    If (a) fails after the rules deploy, roll back at once:
    `git stash` is NOT allowed. Restore the previous pdf_templates block from this
    report's "before" text and redeploy the rules.

## Constraints
  - Touch ONLY: src/pages/SettingsPage.tsx (the card's visibility),
    src/components/PdfTemplateManagerModal.tsx (button visibility),
    src/components/TemplateSelectorModal.tsx (the Create button's visibility),
    firestore.rules (ONLY the pdf_templates block), new test files,
    docs/PHASE_48G_RESULT.md.
  - Do NOT change: PdfTemplateBuilderModal, pdfTemplateService, roleService,
    PermissionContext, storage.rules, any other rules block, the generators, printing
    paths, data. SEAM FREEZE above.
  - Do NOT run the readiness script or any firebase-admin script. Do NOT deploy.
  - Do NOT add dependencies. Do NOT modify existing tests. Do NOT delete files.
  - Do NOT commit or push.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_48G_RESULT.md` shows tests, tsc and the build clean, only the listed files
   changed, and the rules diff limited to the pdf_templates block.
2. The owner completes steps 1–5 in order, and checks (a)–(d) pass.
