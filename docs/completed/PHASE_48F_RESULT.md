# Phase 48F — Result

## First run (stopped)
Stopped after the baseline because fact 5 was wrong: `pdfTemplateService` never stored or
loaded `scope` (create's `templateToDocument`, update's fixed field list and load's
`documentToTemplate` all dropped it). No source changed then. The owner then revised the
prompt and added Task 2b, the service change.

## Second run: STOPPED at Task 7 (fact 2 is wrong)
**Outcome:** Tasks 2–6 are built. All 2414 existing tests still pass. 31 of the 33 new tests
pass. **The 2 failures expose a builder bug that makes fact 2 wrong.** Fixing it needs a
one-line change outside the allowed part of `PdfTemplateBuilderModal.tsx`. Per "If a stated
fact turns out to be wrong, STOP and report it", that fix is **not** applied; it waits for the
owner's approval. **Do not deploy yet.**

### The wrong fact
Fact 2 says: *"A NEW template gets `scope: initialScope ?? 'global'` (~:194)."* The code says
so, but the value never survives the first render.

Cause (`PdfTemplateBuilderModal.tsx`): when a NEW template opens, two effects run in the same
commit:
1. The load effect (~:140-210) calls `startFrom({ …, scope: initialScope ?? 'global', … })`,
   which calls `resetHistory`. The template is now correct.
2. The "ensure pages" effect (~:215-226) still holds the render-time `template`, which is the
   blank `initialTemplate`: no pages, no scope. It runs
   `const migrated = withPages(template); updateTemplate(migrated, false);`
   (:224-225). That **replaces** step 1's template, and `scope` is gone.

An existing template is not affected, because its load is async: the pages effect runs on the
blank page first, and the loaded template replaces it later.

Effect:
- `initialScope` (Job preview 'jobs', Documents 'documents', Record 'calibrationRecords') has
  never applied, even in the editor. A new template from Settings gets no 'global' either.
- So Task 2b's stated effect, *"a template created from now on in the Job preview … is saved
  with that module"*, would not happen. New templates would still be saved without a scope,
  exactly as today.
- Nothing is lost or hidden: a new template saved without a scope is unassigned, so it shows
  everywhere, as today.

Failing tests (`src/components/__tests__/PdfTemplateBuilderModal.phase48f.test.tsx`):
- "a new template opened with initialScope 'staff' shows 'Staff'" → the select shows
  `''` (Not assigned).
- "Save still works for an unassigned template" → Save works (`createTemplate` is called once),
  but it is called without `scope: 'global'`.

### Proven fix (not applied)
In the pages effect, build from the LATEST template rather than the render-time one:
```diff
-    const migrated = withPages(template);
-    updateTemplate(migrated, false);
+    let migrated = template;
+    updateTemplate((prev) => (migrated = withPages(prev)), false);
     setActivePageId(migrated.pages![0].id);
```
I applied it temporarily, ran all 4 builder test files (48A, 48D, 48E, 48F), got
**56/56 passed**, and then restored the file from a copy. The tree now has the original line
(`grep "const migrated = withPages(template)"` → :224).

**Decision for the owner:** allow this one change to the builder's pages effect (a 48A-era
effect, outside "the Used for select and note"). With it, the two failing tests pass and
Task 2b has the effect the prompt describes.

## Stop gate — passed (re-run for the second run)
- Working directory `C:\Users\seela\Desktop\LIMS-New`
- `git merge-base --is-ancestor 53d04b2 HEAD` → OK (HEAD = `53d04b2`)
- `docs/completed/PHASE_48E_RESULT.md` and `src/modules/pdf-template-builder/groups.ts` exist

## Pre-work
- Branch `feature/trace-ui`. One worktree only:
  `C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]`
- `git log --oneline -3`: `53d04b2`, `39a7f66`, `3158461`
- `git status`: the 48A–48E uncommitted work, as expected. Left alone.
- Dev server: `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js`
  (PID 23792, parent `npm run dev` PID 35000). Nothing runs from `LIMS-New-Backup`.
- Before Task 2b I checked that no stored template can have a scope:
  `git log --all -S scope -- src/services/pdfTemplateService.ts` → no commits.
  `LIMS-New-Backup/src/services/pdfTemplateService.ts` has no `scope` either, and it is the
  only other code that writes `pdf_templates`. So 2b cannot hide an existing template.

## Tests, tsc, build
| | Before | After (current tree) |
|---|---|---|
| `npm test` | 124 files / 2414 passed | 130 files / 2447 tests: **2445 passed, 2 failed** (both in the new 48F builder test, see above) |
| `npx tsc --noEmit` | exit 0 | exit 0 |
| `npm run build` | OK | OK (usual chunk-size warning) |

No existing test failed, and no existing test was modified.

## Files changed
Changed:
- `src/services/pdfTemplateService.ts` (Task 2b): +10/−1
- `src/components/PdfTemplateBuilderModal.tsx` (Task 3): one import plus the "Used for" block
  after the name input (~:938-958)
- `src/components/PdfTemplateManagerModal.tsx` (Task 4): +33/−1
- `src/components/TemplateSelectorModal.tsx` (Task 5): +8/−3
- `src/components/StatementOfConformityPdfUpload.tsx` (Task 6): +30/−13

New:
- `src/modules/pdf-template-builder/templateModules.ts`
- `src/services/__tests__/pdfTemplateService.phase48f.test.ts` (7 tests)
- `src/modules/pdf-template-builder/__tests__/templateModules.test.ts` (8 tests)
- `src/components/__tests__/PdfTemplateBuilderModal.phase48f.test.tsx` (6 tests, 2 failing)
- `src/components/__tests__/PdfTemplateManagerModal.phase48f.test.tsx` (3 tests)
- `src/components/__tests__/TemplateSelectorModal.phase48f.test.tsx` (3 tests)
- `src/components/__tests__/StatementOfConformityPdfUpload.phase48f.test.tsx` (6 tests)
- `docs/PHASE_48F_RESULT.md` (this file)

Not touched: types.ts, fileUploadService, renderer, pdfDataResolver, the Record/Documents
generators, TemplateBasedPdfPreviewModal, StaffPage, rules, data, the SEAM FREEZE list.

### Diff — PdfTemplateBuilderModal.tsx (the 48F part only; the file also has 48A–48E changes)
```diff
 import { layerDisplayName } from '../modules/pdf-template-builder/layerNames';
+import { TEMPLATE_MODULES, isAssigned } from '../modules/pdf-template-builder/templateModules';
@@ after the template-name input
+          {/* Used for: the one module that prints from this template. Not assigned = 'global'. */}
+          <label className="flex items-center gap-1 text-xs flex-shrink-0" style={{ color: '#6b7280' }}>
+            Used for
+            <select
+              value={isAssigned(template) ? template.scope : ''}
+              onChange={(e) => handleTemplateFieldsUpdate({ scope: (e.target.value || 'global') as PdfTemplateScope })}
+              className="text-xs border border-gray-300 rounded px-1 py-0.5 bg-white"
+              style={{ color: '#111827' }}
+            >
+              <option value="">— Not assigned —</option>
+              {TEMPLATE_MODULES.map((m) => (
+                <option key={m.value} value={m.value}>{m.label}</option>
+              ))}
+            </select>
+          </label>
+          {!isAssigned(template) && (
+            <span className="text-[11px] px-1.5 py-0.5 rounded flex-shrink-0 whitespace-nowrap" style={{ backgroundColor: '#fef3c7', color: '#92400e' }}>
+              Choose which module uses this template
+            </span>
+          )}
```
The change goes through `handleTemplateFieldsUpdate`, the same path as the name field. So it is
one undo step, and changes within 500 ms merge, as the name field's do.

### Diff — pdfTemplateService.ts
```diff
@@ documentToTemplate
     description: data.description || '',
+    // Undefined when the document has none: an unassigned template stays unassigned.
+    scope: data.scope,
@@ templateToDocument
-  
+  if (template.scope !== undefined) {
+    doc.scope = template.scope;
+  }
+
@@ updateTemplate
     if (updates.description !== undefined) updateData.description = updates.description;
+    if (updates.scope !== undefined) updateData.scope = updates.scope;
@@ duplicateTemplate
       description: existing.description,
+      // A copy of a Job template is a Job template.
+      scope: existing.scope,
```

### Diff — PdfTemplateManagerModal.tsx
```diff
+import { TEMPLATE_MODULES, isAssigned, moduleLabel } from '../modules/pdf-template-builder/templateModules';
+
+/** "Show:" filter value: 'all', one module's scope, or 'unassigned'. */
+type ModuleFilter = 'all' | 'unassigned' | (typeof TEMPLATE_MODULES)[number]['value'];
@@
+  const [moduleFilter, setModuleFilter] = useState<ModuleFilter>('all');
+
+  const visibleTemplates = templates.filter((t) => {
+    if (moduleFilter === 'all') return true;
+    if (moduleFilter === 'unassigned') return !isAssigned(t);
+    return t.scope === moduleFilter;
+  });
@@ above the grid
+              <>
+              <label className="flex items-center gap-2 mb-4 text-sm text-gray-600">
+                Show:
+                <select value={moduleFilter} onChange={(e) => setModuleFilter(e.target.value as ModuleFilter)} …>
+                  <option value="all">All</option>
+                  {TEMPLATE_MODULES.map((m) => (<option key={m.value} value={m.value}>{m.label}</option>))}
+                  <option value="unassigned">Not assigned</option>
+                </select>
+              </label>
-                {templates.map((template) => {
+                {visibleTemplates.map((template) => {
@@ under the card name
+                        <span className={`self-start text-xs px-2 py-0.5 rounded-full mb-1 ${isAssigned(template) ? 'bg-gray-100 text-gray-600' : 'bg-amber-100 text-amber-800'}`}>
+                          {moduleLabel(template)}
+                        </span>
@@ after the grid
+              </>
```

### Diff — TemplateSelectorModal.tsx (the filter at :52-55 is unchanged)
```diff
+import { scopeLabel, NOT_ASSIGNED_LABEL } from '../modules/pdf-template-builder/templateModules';
@@
-                <p className="text-sm text-gray-500 mt-0.5 capitalize">
-                  Showing {scope} &amp; shared templates
+                <p className="text-sm text-gray-500 mt-0.5">
+                  Showing {scopeLabel(scope) ?? scope} templates and templates not yet assigned
                 </p>
@@
-                      {template.scope && template.scope !== 'global' && (
+                      {template.scope && template.scope !== 'global' ? (
                         <span className="… bg-gray-100 text-gray-600 capitalize">
                           {template.scope}
                         </span>
+                      ) : (
+                        <span className="… bg-amber-100 text-amber-800">
+                          {NOT_ASSIGNED_LABEL}
+                        </span>
                       )}
```

### Diff — StatementOfConformityPdfUpload.tsx (`handleFile` only; `handleRemove` unchanged)
```diff
+      // The old file is deleted only after the Job points at the new one, so a failed
+      // replace never leaves the Job linked to a deleted file.
+      const oldId = attachment?.id;
       setUploading(true);
       try {
-        if (attachment?.id) {
-          await deleteJobAttachment(attachment.id);
-        }
         const meta = await uploadStatementOfConformityReferencePdf(jobId, file, currentUser.uid);
-        await updateDoc(doc(db, 'jobs', jobId), { … });
+        try {
+          await updateDoc(doc(db, 'jobs', jobId), { … unchanged fields … });
+        } catch (e) {
+          // The Job still points at the old file: remove the new one so it is not orphaned.
+          try {
+            await deleteJobAttachment(meta.id);
+          } catch (cleanupError) {
+            console.warn('Could not delete the newly uploaded PDF after the Job update failed:', cleanupError);
+          }
+          throw e;
+        }
+        if (oldId) {
+          try {
+            await deleteJobAttachment(oldId);
+          } catch (deleteError) {
+            console.warn('The Job now uses the new PDF, but the old file could not be deleted:', deleteError);
+          }
+        }
         success('Statement of conformity reference PDF uploaded');
```

### New: templateModules.ts
`TEMPLATE_MODULES` (jobs → "Job (Request)", staff → "Staff", documents → "Document index",
calibrationRecords → "Calibration certificate (Record)"), `scopeLabel(scope)`,
`isAssigned(template)`, `moduleLabel(template)` ("Not assigned" for 'global', missing or any
other value), `NOT_ASSIGNED_LABEL`.

## Other things in the prompt that proved wrong or inexact
- Fact 1 line numbers: `PdfTemplateScope` is at types.ts **:446**, `scope?` at **:456**, not
  :440/:450. The content matches.
- Fact 4: the cards run from :161 to :233, not :161-200.
- Fact 6: the 48A test's stored template has `scope: 'global'`, not "no scope". That makes no
  difference to Save.
- Task 7, "mock Firestore the way existing service tests do": the shared `fakeFirestore.ts`
  is not enough for this service as it stands. Its `setDoc` ignores `{ merge: true }`, and its
  `Timestamp` is a plain object, so the service's `instanceof Timestamp` throws. The new
  service test adds both to its own mock. `fakeFirestore.ts` is not modified.

## Owner deploy
**Not yet.** First decide on the builder fix above. After that is applied and the full suite
is clean: `npm run build`, then `firebase deploy --only hosting`, then reload the LIMS tabs.

## Owner checks (after the deploy)
(a) Settings → PDF Templates: every card shows its module or "Not assigned", and the "Show"
    filter works.
(b) Open each real template, set "Used for" to the right module, and Save. Setting the module
    is the only change to make; do not touch the layout.
(c) After (b), the Job PDF preview's template list shows only Job templates, and Staff shows
    only Staff templates.
(d) On a TEST job: upload a SoC PDF, then try to replace it with a non-PDF or an over-size file.
    An error should show, and the old PDF should still open from the Job. Then replace it with
    a valid PDF; the new one should open.


## Correction (owner decision: new templates start Not assigned)

**Outcome:** DONE. The two failing NEW tests were changed to match the owner's decision of
2026-10-07: do not touch the builder's "ensure pages" effect; a new template always starts as
"— Not assigned —", wherever it is created, and the owner sets "Used for" by hand. The "Proven
fix (not applied)" above stays unapplied. Only two files changed:
`src/components/__tests__/PdfTemplateBuilderModal.phase48f.test.tsx` and this file.

### Stop gate and pre-work (re-run)
- Working directory `C:\Users\seela\Desktop\LIMS-New`; `git merge-base --is-ancestor 53d04b2 HEAD`
  → OK; `docs/PHASE_48F_RESULT.md` and `src/modules/pdf-template-builder/templateModules.ts` exist.
- Branch `feature/trace-ui`. One worktree only: `C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]`
- `git status`: the 48A–48F uncommitted work, as expected. Left alone.
- Dev server: `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js`
  (PID 23792, parent `npm run dev` PID 35000). Nothing else serves the app.
- Baseline `npm test`: 130 files / 2447 tests, **2445 passed, 2 failed**, exactly the two named above.

### Diff — PdfTemplateBuilderModal.phase48f.test.tsx
The file is untracked, so there is no git diff. These are the changed parts.
```diff
- * - a new template opened with initialScope 'staff' → "Staff";
+ * - a new template starts "— Not assigned —" even with initialScope; choose "Staff" → Save → 'staff';

-  it('a new template opened with initialScope \'staff\' shows "Staff"', async () => {
-    render(<PdfTemplateBuilderModal isOpen onClose={vi.fn()} initialScope="staff" />);
-    await act(async () => {});
-    expect(usedFor().value).toBe('staff');
-    expect(selectedLabel()).toBe('Staff');
-    expect(screen.queryByText(NOTE)).toBeNull();
-  });
+  // Owner decision (2026-10-07): a new template always starts "Not assigned", even when
+  // opened with initialScope; the owner sets "Used for" by hand.
+  it('a new template opened with initialScope \'staff\' still starts "— Not assigned —"; choosing "Staff" then Save sends scope \'staff\'', async () => {
+    mocks.createTemplate.mockResolvedValue('new1');
+    render(<PdfTemplateBuilderModal isOpen onClose={vi.fn()} initialScope="staff" />);
+    await act(async () => {});
+    expect(usedFor().value).toBe('');
+    expect(selectedLabel()).toBe('— Not assigned —');
+    expect(screen.getByText(NOTE)).toBeTruthy();
+
+    fireEvent.change(usedFor(), { target: { value: 'staff' } });
+    expect(selectedLabel()).toBe('Staff');
+    expect(screen.queryByText(NOTE)).toBeNull();
+
+    fireEvent.change(nameInput(), { target: { value: 'Staff layout' } });
+    fireEvent.click(saveButton());
+    await waitFor(() => expect(mocks.createTemplate).toHaveBeenCalledTimes(1));
+    expect(mocks.createTemplate).toHaveBeenCalledWith(
+      expect.objectContaining({ name: 'Staff layout', scope: 'staff' }),
+    );
+  });

   // "Save still works for an unassigned template": still checks createTemplate is called once
-    expect(mocks.createTemplate).toHaveBeenCalledWith(
-      expect.objectContaining({ name: 'Unassigned one', scope: 'global' }),
-    );
+    const saved = mocks.createTemplate.mock.calls[0][0] as PdfTemplate;
+    expect(saved.name).toBe('Unassigned one');
+    // Unassigned: scope is absent or 'global'; both read as "Not assigned".
+    expect([undefined, 'global']).toContain(saved.scope);
```

### Final counts
| | Result |
|---|---|
| `npm test` | **130 files / 2447 tests, all passed** |
| `npx tsc --noEmit` | exit 0 |
| `npm run build` | OK (usual chunk-size warning) |

No source file was touched. `PdfTemplateBuilderModal.tsx` still has the original
`const migrated = withPages(template)` line.

### Owner checks (unchanged from above, with (b) extended)
(a) Settings → PDF Templates: every card shows its module or "Not assigned", and the "Show"
    filter works.
(b) Open each real template, set "Used for" to the right module, and Save. Setting the module
    is the only change to make; do not touch the layout. **Templates newly created anywhere
    (Settings, Job preview, Documents, Record) start as "Not assigned"; set "Used for" by hand.**
(c) After (b), the Job PDF preview's template list shows only Job templates, and Staff shows
    only Staff templates.
(d) On a TEST job: upload a SoC PDF, then try to replace it with a non-PDF or an over-size file.
    An error should show, and the old PDF should still open from the Job. Then replace it with
    a valid PDF; the new one should open.

### Owner deploy
The "decide on the builder fix" step is now closed by the owner's decision. Nothing was
deployed, committed or pushed. To deploy: `npm run build`, then `firebase deploy --only hosting`,
then reload the LIMS tabs.
