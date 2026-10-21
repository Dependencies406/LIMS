# Phase 48G — Result

## Outcome
**DONE** (second run).
- **Done:** Tasks 2–4 built. `npm test` 134 files / 2467 tests all pass; tsc and build clean.
- **Not done:** nothing deployed, committed or pushed.
- **Owner's next step:** owner steps 1–5 below, in order. **The rules must NOT be deployed
  before steps 1–2.**

## First run: STOPPED after Task 1 (fact 5 was incomplete)
- **The miss:** fact 5 lists where templates are changed from the UI, and the list missed
  one writer. Recorder Templates → **Rename ID** rewrites the certificate layouts the author
  ticks:
  - `src/pages/RecorderTemplateBuilderPage.tsx:719-768` (`handleRenameConfirm`) calls
    `pdfTemplateService.updateTemplate(impact.layoutId, applyRenameToPdfLayout(...))` at **:731**;
  - `templateIdRename.ts:621` (`applyRenameToPdfLayout`) is pure and writes nothing.
- **Why the grep missed it:** Task 1d's grep for the collection name finds only
  `pdfTemplateService.ts:122`. The page writes through the service.
- **Effect of the new rules:** this write now needs `pdfTemplates.edit` instead of
  "author or `users.role == 'admin'`". If refused, the error is named, not swallowed:
  *"…these layouts did not save: …"* (:763). The recorder template's own rename still
  applies to the draft.
- **Owner decision (2026-10-07, in chat):** accept. Rename ID's layout write needs
  `pdfTemplates.edit`, like every other edit (P2). No code change; owner check (e) added
  below.

## Stop gate — passed
- Working directory `C:\Users\seela\Desktop\LIMS-New`
- `git merge-base --is-ancestor 53d04b2 HEAD` → OK (HEAD = `53d04b2`)
- `docs/completed/PHASE_48F_RESULT.md` and
  `src/modules/pdf-template-builder/templateModules.ts` exist

## Pre-work
- `git branch`: `* feature/trace-ui` (others: feature/analysis-module, feature/calculation-trace,
  feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145,
  recovery/20251128-115142)
- `git worktree list`: one only, `C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]`
- `git log --oneline -3`: `53d04b2`, `39a7f66`, `3158461`
- `git status`: the 48A–48F uncommitted work plus the untracked 48G prompt, as expected. Left
  alone. Re-checked before the second run: same HEAD, same 60 lines, no diff on any target file.
- Dev server: `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js`
  (PID 23792, parent `"C:\Program Files\nodejs\node.exe" ... npm-cli.js run dev`, PID 35000).
- `LIMS-New-Backup`: no process command line contains it. The other node processes are the
  PDF-viewer MCP server (`@modelcontextprotocol/server-pdf`).

## Task 1 findings
**a. Baseline:** `npm test` 130 files / 2447 tests, all passed. `npx tsc --noEmit` exit 0.
`npm run build` OK (usual chunk-size warning).

**b.** `src/services/roleService.ts:126`:
`admin: ALL_PERMISSIONS.map((p) => p.action) as PermissionAction[],`. ALL_PERMISSIONS holds
the five actions at :61-65, so the default admin list contains all five.

**c. Readiness script:** `scripts/reportRecordPermissionRolloutReadiness.ts:46-60` prints
`EXISTS.`/`MISSING.` and `console.log('permissions:', permissions)` for `roles/admin` (and
`roles/staff`). That is the whole array: Node truncates arrays only past 100 items, and
ALL_PERMISSIONS has 62. Not edited, not run. Notes for the owner:
- it prints a WARNING only for `records.*`. For `pdfTemplates.*`, read the array yourself;
- it does not report custom roles.

**d. Writers of `pdf_templates`** (grep over `src`, `functions/src`, `scripts`):
- The collection name appears only in `src/services/pdfTemplateService.ts:122` (plus tests).
  `functions/src` and `scripts` have none.
- Service write callers:
  - `PdfTemplateBuilderModal.tsx:335/337` (update/create);
  - `PdfTemplateManagerModal.tsx` duplicate/delete (`handleDuplicate`/`handleDelete`);
  - `RecorderTemplateBuilderPage.tsx:731` (update; see "First run" above).
  - `templateIdRename.ts:619` is a doc comment, not a call.

## Other facts checked (all hold)
- **Fact 1:** actions at roleService.ts :61-65 (:60 is the comment). No other call site. The
  `useSettingsAccess.tsx:24` gate named in PHASE_34_RESULT no longer exists.
- **Fact 2:** pdf_templates block was at :763-791.
- **Fact 3:** customers helpers :54-66 and records :330-342 are identical and fail closed.
- **Fact 4:** `PermissionContext.tsx`: default `can: () => false` (:31); `isAdmin` grants all
  at :50 and :89.
- **Fact 5 (apart from the miss):** `onCreateNew` is passed by TemplateBasedPdfPreviewModal :608,
  the Documents generator :59 and the Record generator :69. StaffPage :717 passes none.
- **Fact 6:** no existing test renders these three components with a PermissionProvider, or
  checks their action buttons. No existing test changed or failed.
- **Owner check (d):**
  - holds: the builder's first Save calls `createTemplate` (one `setDoc` on a new id, a
    create); later Saves call `updateTemplate` (`setDoc` merge on the existing doc, an update);
  - a refused write shows `alert('Failed to save template')` (PdfTemplateBuilderModal :366);
  - Duplicate is one `createTemplate` (a create).
- **Owner step 1 fallback works:** opening Roles runs `initializeSystemRoles()`
  (`RoleManagementModal.tsx:49`). That creates a missing `roles/admin` with all permissions,
  and `updateRole` lets you edit admin's permissions (`roleService.ts:479-493`).

## Diff

### firestore.rules: ONLY the pdf_templates block (old :763-791)
`git diff --unified=0` hunks: -763,2 / -766,6 / -773,5 / -779,2 / -782,9. All are inside the
old :763-791. The two header-comment lines directly above the `match` were updated too,
because they described the old author rule.

**BEFORE (keep this: it is the rollback text):**
```
    // PDF Templates collection - authenticated users can read/write their own templates
    // Users can create templates, read/update/delete their own, or admins can manage any
    match /pdf_templates/{templateId} {
      // Helper function to check if user owns the template
      function isOwner() {
        return request.auth != null && resource != null && resource.data != null && (
          resource.data.author == request.auth.uid ||
          resource.data.metadata != null && resource.data.metadata.author == request.auth.uid
        );
      }
      
      // Helper function to get user role (with null check)
      function getUserRole() {
        let userDoc = get(/databases/$(database)/documents/users/$(request.auth.uid));
        return userDoc != null && userDoc.data != null ? userDoc.data.role : null;
      }
      
      // Read: all authenticated users can read templates (for sharing/reuse)
      allow read: if request.auth != null;
      
      // Create: authenticated users can create templates
      allow create: if request.auth != null;
      
      // Update/Delete: users can only modify their own templates, or admins can manage any
      allow update, delete: if request.auth != null && (
        isOwner() ||
        getUserRole() == 'admin'
      );
    }
```

**AFTER:**
```
    // PDF Templates collection - any signed-in user can read (printing needs it);
    // writes need the role's pdfTemplates.* permission (Phase 48G)
    match /pdf_templates/{templateId} {
      function callerRole() {
        return get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role;
      }
      // Fails CLOSED (ADR-005, Phase 5d): a missing role document grants
      // NOTHING, for every role including admin. Deleting roles/{role} must
      // revoke access, not grant it — the opposite of the client's
      // graceful-degradation fallback in roleService.ts, which is fine for
      // UI but wrong for the last line of defence.
      function callerHasPermission(action) {
        let role = callerRole();
        return exists(/databases/$(database)/documents/roles/$(role)) &&
          action in get(/databases/$(database)/documents/roles/$(role)).data.permissions;
      }

      // Read: every signed-in user. Printing from Job, Staff, Document index
      // and Record reads templates; pdfTemplates.view gates only the
      // management screen in the UI (owner decision P1).
      allow read: if request.auth != null;

      // Only the role's permissions count; the author gets no extra rights
      // (owner decision P2). A duplicate is a create, so either box allows it.
      // Recorder Templates -> Rename ID rewrites ticked layouts through
      // updateTemplate, so it too needs pdfTemplates.edit (owner, 2026-10-07).
      allow create: if request.auth != null && (callerHasPermission('pdfTemplates.create') || callerHasPermission('pdfTemplates.duplicate'));
      allow update: if request.auth != null && callerHasPermission('pdfTemplates.edit');
      allow delete: if request.auth != null && callerHasPermission('pdfTemplates.delete');
    }
```
- **Read:** unchanged (P1).
- **Helpers:** `callerRole()` and `callerHasPermission()` are character-for-character the
  customers block's, including its comment. A new test pins that.
- **Removed:** `isOwner()` and the local `getUserRole()`. Nothing else in the block used them.

### SettingsPage.tsx (the card's visibility only)
```diff
 import { useCompanyInfo } from '../contexts/CompanyInfoContext';
+import { usePermissions } from '../contexts/PermissionContext';
@@
   const { companyInfo, updateCompanyInfo, refreshCompanyInfo } = useCompanyInfo();
+  const { can } = usePermissions();
@@ Documents & Certificates
-            <SettingsCard
-              … title="PDF Templates" …
-              onClick={() => setShowPdfTemplateManager(true)}
-            />
+            {/* pdfTemplates.view gates only this management screen; printing stays open (Phase 48G). */}
+            {can('pdfTemplates.view') && (
+              <SettingsCard
+                … title="PDF Templates" … (unchanged props)
+                onClick={() => setShowPdfTemplateManager(true)}
+              />
+            )}
```

### PdfTemplateManagerModal.tsx (the 48G part; the file also has the 48F changes)
```diff
 import { useToast } from '../hooks/useToast';
+import { usePermissions } from '../contexts/PermissionContext';
@@
   const { success, error: showError } = useToast();
+  // Each action shows only with its permission; firestore.rules enforces the same (Phase 48G).
+  const { can } = usePermissions();
+  const canCreate = can('pdfTemplates.create');
+  const canEdit = can('pdfTemplates.edit');
+  const canDuplicate = can('pdfTemplates.duplicate');
+  const canDelete = can('pdfTemplates.delete');
@@ header
-              <button onClick={handleCreateNew} …>+ New Template</button>
+              {canCreate && (
+                <button onClick={handleCreateNew} …>+ New Template</button>
+              )}
@@ empty state
-                <button onClick={handleCreateNew} …>Create Your First Template</button>
+                {canCreate && (
+                  <button onClick={handleCreateNew} …>Create Your First Template</button>
+                )}
@@ card footer
-                      {/* Footer with Actions */}
-                      <div className="px-4 py-3 border-t …">
-                        <button … title="Edit template">…</button>
-                        <button … title="Duplicate template">…</button>
-                        <button … title="Delete template">…</button>
-                      </div>
+                      {/* Footer with Actions: only the ones the role grants; none → no footer */}
+                      {(canEdit || canDuplicate || canDelete) && (
+                      <div className="px-4 py-3 border-t …">
+                        {canEdit && (<button … title="Edit template">…</button>)}
+                        {canDuplicate && (<button … title="Duplicate template">…</button>)}
+                        {canDelete && (<button … title="Delete template">…</button>)}
+                      </div>
+                      )}
```
With only View, a card has no footer bar at all; no empty strip is left. The buttons'
markup, handlers and the `confirm()` on delete are unchanged.

### TemplateSelectorModal.tsx (the 48G part; the file also has the 48F changes)
```diff
 import { pdfTemplateService } from '../services/pdfTemplateService';
+import { usePermissions } from '../contexts/PermissionContext';
@@ props
-  /** When provided, a "Create New Template" button is shown that calls this handler. */
+  /** When provided (and the user has pdfTemplates.create), a "Create New Template" button calls this handler. */
@@
   const [searchQuery, setSearchQuery] = useState('');
+  // Creating needs pdfTemplates.create (Phase 48G). Listing and selecting stay open to all.
+  const { can } = usePermissions();
+  const showCreate = !!onCreateNew && can('pdfTemplates.create');
@@ empty state
-                    {onCreateNew && (
+                    {showCreate && (
                       <button …>+ Create your first template</button>
@@ footer
-            {onCreateNew ? (
+            {showCreate ? (
               <button …>+ Create New Template</button>
             ) : (
               <div />
```
The scope filter, search, list and `handleSelect` are unchanged.

### New tests (20)
- `src/pages/__tests__/SettingsPage.phase48g.test.tsx` (2): card hidden without
  `pdfTemplates.view` (even with the other four); shown with it.
- `src/components/__tests__/PdfTemplateManagerModal.phase48g.test.tsx` (7):
  - view only → cards, badges and filter visible, no action buttons, and no "Create Your
    First Template" when empty;
  - create / edit / duplicate / delete each alone → only its button(s);
  - all five → all buttons.
- `src/components/__tests__/TemplateSelectorModal.phase48g.test.tsx` (4):
  - with create → "+ Create New Template" shows; without → hidden (Cancel stays);
  - "+ Create your first template" follows the same rule;
  - the listed templates are identical with and without create, and selecting still calls
    `onSelect`.
- `src/services/__tests__/firestoreRulesPdfTemplates.phase48g.test.ts` (7):
  - the block holds the four allow lines, exactly four;
  - no `isOwner`, `getUserRole`, `== 'admin'` or `.author`;
  - its helpers equal the customers block's, character-for-character.
  - **This proves only the TEXT of firestore.rules. It does not execute the rules (there is
    no emulator).** The owner checks below prove the behaviour.

The tests mock `usePermissions` with `vi.mock('../../contexts/PermissionContext', …)`, the
way existing tests mock `AuthContext`.

## Tests, tsc, build
| | Before | After |
|---|---|---|
| `npm test` | 130 files / 2447 passed | **134 files / 2467 passed** (+4 files, +20 tests) |
| `npx tsc --noEmit` | exit 0 | exit 0 |
| `npm run build` | OK | OK (usual chunk-size warning) |

No existing test was modified, and none failed.

## Files changed by 48G
- Changed:
  - `firestore.rules` (pdf_templates block only);
  - `src/pages/SettingsPage.tsx`;
  - `src/components/PdfTemplateManagerModal.tsx`;
  - `src/components/TemplateSelectorModal.tsx`.
- New: the four test files above, and this file.
- Not touched:
  - PdfTemplateBuilderModal, pdfTemplateService, roleService, PermissionContext;
  - storage.rules and every other rules block;
  - the generators, StaffPage, TemplateBasedPdfPreviewModal, RecorderTemplateBuilderPage;
  - the SEAM FREEZE list and data.

## Things in the prompt that proved wrong or inexact
- **Fact 5:** it missed the Recorder Templates Rename-ID writer (see "First run"). The owner
  accepted that it needs `pdfTemplates.edit`.
- **Fact 1:** the actions are at :61-65, not :60-65 (:60 is the comment).
- **The Task 3 create rule** accepts `pdfTemplates.duplicate` alone. The rules cannot tell a
  copy from a new template, so a Duplicate-only role could still create a template outside
  the app. The UI hides Create for that role.
- **Standard user defaults** (`DEFAULT_ROLE_PERMISSIONS.standardUser`) do NOT exclude
  `pdfTemplates.*`. A `roles/staff` set up from the defaults already holds all five, so the
  lock changes nothing for standard users until boxes are unticked (owner step 2).
- **The readiness script** (Task 1c) prints the whole `roles/admin` array, but warns only
  about `records.*`. For step 1, read the array yourself.

## OWNER STEPS — IN THIS ORDER. Do NOT deploy the rules before steps 1–2.
1. Run the read-only readiness script with your service-account key, as written in its
   header:
   `GOOGLE_APPLICATION_CREDENTIALS=<path to key> npm run report:record-permission-rollout -- --dry-run`.
   Confirm that `roles/admin` EXISTS and its `permissions:` array includes all five:
   `pdfTemplates.view`, `pdfTemplates.create`, `pdfTemplates.edit`, `pdfTemplates.delete`,
   `pdfTemplates.duplicate`. If either is not true, STOP: open Settings → Users & Roles →
   Roles → Administrator, tick the five PDF Templates boxes, Save, and run the script again.
2. In Roles, tick the PDF Templates boxes for each other role as the lab wants. Standard user
   may already have all five from the defaults. Untick what it should not have.
3. `npm run build` → `firebase deploy --only hosting`.
4. `firebase deploy --only firestore:rules`.
5. Reload all LIMS tabs.

## Owner checks (after step 5)
(a) As admin: Settings → PDF Templates opens. Create, edit (including "Used for"), duplicate
    and delete a THROWAWAY template; all work.
(b) As a user whose role has only View: the screen opens with no action buttons. Job PDF
    preview still prints.
(c) As a user whose role has no PDF Templates boxes: the card is hidden. Job PDF preview still
    prints, and "+ Create New Template" is hidden in its template list.
(d) As a user with Create but not Edit: create a new template and Save once → it saves. Change
    it and Save again → "Failed to save template". This is expected: a second save is an edit.
(e) As admin: Recorder Templates → open a template → Rename ID with one THROWAWAY certificate
    layout ticked → the layout saves (no "did not save" error).

**If (a) fails after the rules deploy, roll back at once.** `git stash` is NOT allowed.
Replace the pdf_templates block in firestore.rules with the BEFORE text above, then
`firebase deploy --only firestore:rules`.


## Correction (P5: Duplicate needs Create)

**Outcome:** DONE. Owner decision P5: a duplicate is a create, so it needs BOTH Duplicate and
Create. The Duplicate button shows only with both, and the create rule checks
`pdfTemplates.create` only. That decision was not in the prompt that ran the second 48G build,
so this correction builds it. Nothing deployed, committed or pushed.

### Stop gate and pre-work
- Working directory `C:\Users\seela\Desktop\LIMS-New`; `git merge-base --is-ancestor 53d04b2 HEAD`
  → OK; `docs/PHASE_48G_RESULT.md` exists.
- Branch `feature/trace-ui`. One worktree only: `C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]`
- `git status`: 68 lines. That is the 66 from the 48G build, plus:
  - `docs/PHASE_48G_CORRECTION_DUPLICATE_NEEDS_CREATE.md`;
  - `docs/validation-reports/platform-validation-local-2026-10-07T15-12-38-331Z-53d04b29462f.md`
    (not mine; left alone).

  Unchanged at 68 after this correction.
- Dev server: `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js`
  (PID 23792, parent `npm run dev` PID 35000). Nothing runs from `LIMS-New-Backup`.
- Baseline `npm test`: 134 files / 2467 tests, all passed.

### Diff (this correction only)
firestore.rules, pdf_templates block (:786 and :789). Nothing else in the file changed.
```diff
-      // (owner decision P2). A duplicate is a create, so either box allows it.
+      // (owner decision P2). A duplicate is a create, so it needs pdfTemplates.create (owner decision P5).
@@
-      allow create: if request.auth != null && (callerHasPermission('pdfTemplates.create') || callerHasPermission('pdfTemplates.duplicate'));
+      allow create: if request.auth != null && callerHasPermission('pdfTemplates.create');
```

src/components/PdfTemplateManagerModal.tsx (:248 and :259):
```diff
-                      {(canEdit || canDuplicate || canDelete) && (
+                      {(canEdit || (canDuplicate && canCreate) || canDelete) && (
@@
-                        {canDuplicate && (
+                        {canDuplicate && canCreate && (
```

src/components/__tests__/PdfTemplateManagerModal.phase48g.test.tsx (48G's own test):
```diff
- * create → "+ New Template" / "Create Your First Template"; edit, duplicate, delete →
- * that card button.
+ * create → "+ New Template" / "Create Your First Template"; edit, delete → that card
+ * button; duplicate → its card button only together with create (P5).
@@
-  it('duplicate alone → only Duplicate, on every card', async () => {
-    await open(['pdfTemplates.view', 'pdfTemplates.duplicate']);
-    expect(newButton()).toBeNull();
-    expect(count('Edit template')).toBe(0);
-    expect(count('Duplicate template')).toBe(2);
-    expect(count('Delete template')).toBe(0);
-  });
+  // P5: a duplicate is a create, so Duplicate shows only with Duplicate AND Create.
+  it('duplicate alone → no Duplicate and no footer; duplicate + create → Duplicate and Create', async () => {
+    await open(['pdfTemplates.view', 'pdfTemplates.duplicate']);
+    expect(newButton()).toBeNull();
+    expect(count('Edit template')).toBe(0);
+    expect(count('Duplicate template')).toBe(0);
+    expect(count('Delete template')).toBe(0);
+    // The card footer is the only `border-t` element in the modal.
+    expect(document.querySelectorAll('.border-t')).toHaveLength(0);
+    cleanup();
+
+    await open(['pdfTemplates.view', 'pdfTemplates.duplicate', 'pdfTemplates.create']);
+    expect(newButton()).toBeTruthy();
+    expect(count('Edit template')).toBe(0);
+    expect(count('Duplicate template')).toBe(2);
+    expect(count('Delete template')).toBe(0);
+  });
```
The other cases are unchanged. "all five → all buttons" still holds, because all five include
Create.

src/services/__tests__/firestoreRulesPdfTemplates.phase48g.test.ts (48G's own test):
```diff
-  it('create needs pdfTemplates.create or pdfTemplates.duplicate', () => {
-    expect(pdf).toContain(
-      "allow create: if request.auth != null && (callerHasPermission('pdfTemplates.create') || callerHasPermission('pdfTemplates.duplicate'));",
-    );
-  });
+  // P5: a duplicate is a create, so pdfTemplates.duplicate alone grants nothing in the rules.
+  it('create needs pdfTemplates.create only', () => {
+    expect(pdf).toContain("allow create: if request.auth != null && callerHasPermission('pdfTemplates.create');");
+    expect(pdf).not.toContain("callerHasPermission('pdfTemplates.duplicate')");
+  });
```
The other assertions are unchanged. As before, this test proves only the TEXT of the rules; it
does not execute them.

No test that existed before Phase 48G was touched.

### Counts
| | Before | After |
|---|---|---|
| `npm test` | 134 files / 2467 passed | **134 files / 2467 passed** (same count) |
| `npx tsc --noEmit` | — | exit 0 |
| `npm run build` | — | OK |

### Owner steps
1. `npm run build` → `firebase deploy --only hosting`
2. `firebase deploy --only firestore:rules`
3. Reload all LIMS tabs.

### Owner checks
(f) A role with Duplicate but not Create → no Duplicate button.
(g) A role with Duplicate and Create → Duplicate works on a THROWAWAY template.
(h) As admin, check (a) again: create, edit, duplicate and delete a THROWAWAY template.

**Rollback for this correction only:** put back the two BEFORE lines above in firestore.rules,
then `firebase deploy --only firestore:rules`.
