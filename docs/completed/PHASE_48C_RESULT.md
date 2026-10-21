# Phase 48C — Result: Job PDF prints the saved job, chosen instrument, DD/MM/YYYY dates, working Change Template

Date: 2026-10-07 · Model: Claude Opus 5.5 · Not committed, not deployed.

## STOP item (owner decision needed)

**Fact 4 is wrong for Date objects, and the required "a Date value → DD/MM/YYYY" test cannot pass
without editing a seam-frozen file.**

- The prompt says a Date value in a text element prints `Tue Oct 06 2026 14:03:00 GMT+0700 (…)`.
  It does not print at all. `pdfDataResolver.isEmpty()` (`pdfDataResolver.ts:499-505`) returns
  `Object.keys(value).length === 0` for any object, and a `Date` has no own keys. So a Date
  resolves with `isValid: false` and is treated as **missing**. The text element draws nothing, or
  `-` with "continue with N/A", and `validateTemplate` lists the field in the missing-data warning.
- A Firestore Timestamp has own keys (`seconds`, `nanoseconds`), so it IS valid and reaches the text
  path. Before 48C it printed as `String(timestamp)`; now it prints DD/MM/YYYY.
- `pdfDataResolver.ts` is in the seam freeze. I did not touch it. `resolveTextElementContent` still
  has the Date branch the prompt asked for (correct as soon as a Date reaches it). The test is in
  place as `it.fails(...)`, which **passes while the gap exists and fails once the resolver accepts
  Dates**. That is the moment to make it a plain `it`. A second test pins today's behaviour
  (nothing drawn, `-` with N/A).
- Suggested fix for a later phase (not done): in `pdfDataResolver.isEmpty`, add
  `if (value instanceof Date) return isNaN(value.getTime());` before the object check.
- Where it matters today: `createdAt` / `updatedAt` on the job are Dates (they were Dates before
  48C too, via `getJobForPreview`), so a template bound to them gets blank / missing. The job's
  received, completed and expected-finish dates are strings, so they are NOT affected.

Everything else in the prompt is done.

## Stop gate

| Check | Result |
|---|---|
| Working directory | `C:\Users\seela\Desktop\LIMS-New` |
| `git merge-base --is-ancestor 53d04b2 HEAD` | OK. HEAD **is** 53d04b2 |
| `docs/completed/PHASE_48B_RESULT.md` | present (75,154 bytes) |
| `public/fonts/Sarabun-Regular.ttf` | present (90,220 bytes) |

## Pre-work (CLAUDE.md RULE 3/4/8)

- `git branch`: `* feature/trace-ui` (others: feature/analysis-module, feature/calculation-trace,
  feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145,
  recovery/20251128-115142).
- `git worktree list`: one worktree only: `C:/Users/seela/Desktop/LIMS-New 53d04b2 [feature/trace-ui]`.
- `git status`: the 48A/48B changes uncommitted, as expected (10 modified files, untracked 48A/48B
  docs, `public/fonts/`, 48A/48B tests).
- `git log --oneline -3`: 53d04b2 Phases 47A-47B…, 39a7f66 Phases 45B-46H…, 3158461 Phase 45A….
- node processes:
  - PID 19652 `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js`, listening on
    `[::1]:5173` (parent PID 22692 `npm run dev`).
  - PID 4580 `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js`, a second
    vite from the same folder (parent PID 31484 `npm run dev`). It is not on :5173.
  - The rest are `@modelcontextprotocol/server-pdf` (the PDF viewer plugin), not the app.
  - **Nothing runs from LIMS-New-Backup.** Every edit went to the folder the dev server serves.

## Test counts, tsc, build

| | Before | After |
|---|---|---|
| `npm test` | 112 files / 2220 tests, all passed | **115 files / 2250 tests, all passed** |
| `npx tsc --noEmit` | exit 0 | **exit 0** |
| `npm run build` | built (usual >500 kB chunk warning) | **built** (same warning) |

No existing test was modified. New tests (+30):
- `src/components/__tests__/JobModal.phase48c.test.tsx` (10): five for `hasUnsavedJobFormChanges`;
  five that render JobModal with the mocking pattern of
  `JobModalCertificateNumberGenerateControl.test.tsx`. JobModal could be rendered.
- `src/components/__tests__/TemplateBasedPdfPreviewModal.phase48c.test.tsx` (10): four for
  `templateUsesSingleEquipmentFields` and six for the modal: the select and item 2 → index 1,
  `-item2` download name, whole-job → no select, one instrument → no select, Change Template, and
  Error('X') shown with a working Retry.
- `src/services/__tests__/pdfTemplateRenderer.phase48c.test.ts` (10): dates through `renderTemplate`.
  One of them is the `it.fails` STOP item above.

Mutation check: I made the snapshot one-hop for a moment (taken in the request commit). Only the
test "an effect that changes the form after the fill (customer signer name) is not an edit"
failed. Then I restored the code. So that test really guards the timing.

## Where the snapshot is taken, and why that point is after every effect that changes the form

Code: `src/components/JobModal.tsx`.

- `hasUnsavedJobFormChanges(snapshot, current)` (:162) is the exported pure function. It compares
  two `getJobForPreview()` results without `createdAt` / `updatedAt`. The JSON is stable: keys
  sorted, `undefined` dropped, `toJSON` applied, so Dates and Timestamps compare by value.
- **The snapshot takes two commits.** `requestFormSnapshot()` (:247) bumps `formSnapshotRequest`.
  1. The commit that shows the request runs its effects. The step-1 effect (:731) bumps
     `formSnapshotSettle`. Any form change made by an effect of that same commit is queued too.
  2. The next commit holds those changes. The step-2 effect (:736) stores
     `savedFormSnapshotRef.current = getJobForPreview()`.
- **Which effects change the form after the fill** (all checked by reading JobModal):
  - customer signer name ← `form.customerContact` (:637);
  - staff signer name ← `form.assignedStaff` (:647);
  - assigned staff ← a late `users` list (Phase 46D);
  - item files from the database ← the same-job refresh branch of the fill effect.

  The first two run in the commit that shows the filled values, which is the request commit. So
  their updates land in the settle commit. The test with a stored signer name that differs from
  the contact proves it.
- **When it is requested:**
  - Fill from a saved job (:540, end of the fill branch). The snapshot ref is set to null at the
    start of a new fill (:457), so a stale snapshot of another job is never compared.
  - After a successful Save of an existing job: one line after `await refreshJobData(...)` in
    `handleSubmit` (:1523). A new job's first save refills the form, which requests the snapshot by
    itself.
  - **Changes that come from the database, only while the form was clean**, so a clean form stays
    clean and a dirty one stays dirty:
    - same-job refresh (item files, SoC reference PDF) (:449-451);
    - a late users list (:633);
    - Assign (:781-784);
    - Generate certificate number, after its transaction and refresh (:1359, :1381).

    "Was clean" compares the snapshot with `lastFormJobRef`, the form as of the previous commit. An
    effect with no deps keeps it current (:743). It is declared after the fill and users effects,
    so those read the commit before the change.
- **PDF button** (`handleOpenTemplatePdfPreview`, :747; button :1917). The check is snapshot
  present AND changed. Then `setError('Save the job first. The PDF shows the saved job only.')` and
  no preview. Otherwise the preview opens as before.
- **Preview mount** (:1987): `job={currentJob}`, the saved job. This brings in `receivedDate`,
  `completedDate` and `expectedFinishDate`. `updatedAt` is now stable, so the preview's validation
  cache can hit. `getJobForPreview` is kept: the snapshot and the check use it.

## Preview modal (`src/components/TemplateBasedPdfPreviewModal.tsx`)

- `templateUsesSingleEquipmentFields` (:37) reads elements the way the renderer does: the pages
  when there are any, otherwise `template.elements`.
- The Instrument select (:546) appears beside the action buttons when the template prints one
  instrument AND the job has 2+. Options read "Item N – name (S/N x)" with empty parts left out.
  When shown, the index is the chosen item, item 1 (index 0) until one is chosen. When not shown,
  the index is the prop, `undefined` from JobModal, exactly as before. That matters:
  `buildTrebDataRegistry` treats `undefined` ("first item with sheet data") differently from 0.
- `chosenEquipmentIndex` replaces the prop everywhere it was used: validation, cache key,
  single-flight key, `renderTemplate`. It is reset on close to the prop's value, which is item 1
  because JobModal passes no prop. JobModal is the only caller.
- `discardPreview` (:146) runs on template select and on instrument change. It revokes and clears
  `previewUrl`, clears the validation cache and the error, and bumps the generation epoch. The
  epoch is the existing guard, unchanged; the bump stops a render still in flight for the old
  choice from being shown. Auto-generation then renders the new choice.
- Render errors: `generateAndShowPreview` returns `{ blob, error }` instead of swallowing the error.
  The message goes to the existing error block with Retry, for example the 48B "Thai font could not
  be loaded…". It is cleared when a generation starts. Single-flight is unchanged.
  - Auto-generation does not re-fire while an error is shown, so it never retries in a loop.
  - Retry after a render failure clears the error and the validation cache and lets
    auto-generation render once (`handleRetry`, :413). Calling `handleGeneratePreview` directly as
    well raced it and made two blob URLs. A new test caught that.
- Download name (:433): unchanged without the select; `…-item<N>.pdf` with it.

## Dates (`src/services/pdfTemplateRenderer.ts`, `resolveTextElementContent` only, :897)

- These are formatted with `this.formatDate(value, element.dateFormat || 'DD/MM/YYYY')`:
  - a Date;
  - a value with `toDate()`;
  - an exact ISO date / date-time string (the prompt's regex);
  - a `'date'` data source with an explicit `dateFormat` (as before).
- A `yyyy-mm-dd` string is passed as that local calendar day. `new Date('yyyy-mm-dd')` is UTC
  midnight, the previous day west of UTC. In Bangkok the result is the same.
- `formatDate`, `formatDateForDisplay`, the documents table and the tables' date columns are
  untouched.

## Seam freeze

`git diff --stat` printed nothing (empty) for each of:
- `src/services/pdf-renderers/renderRecordTable.ts`
- `src/services/recordTemplatePrintService.ts`
- `src/services/templateIdRename.ts`
- `src/services/pdfDataResolver.ts`

Also unchanged:
- `TemplateBasedRecordPdfGenerator.tsx`, `TemplateSelectorModal.tsx`, `useTemplatePdfGeneration.ts`
  (not in `git status`);
- `pdfTemplateService`;
- in `pdfTemplateRenderer.ts`, the only 48C hunk is in `resolveTextElementContent` (below).
  `renderTemplateWithContext` is not touched.

Files changed by 48C: `JobModal.tsx`, `TemplateBasedPdfPreviewModal.tsx`, the one renderer hunk,
three new test files, and this report.

## What in the prompt proved wrong, or needed a judgement

1. **STOP item above.** A Date value is treated as missing by the resolver, and the Date test
   cannot pass under the freeze.
2. Fact 1's `pdfTemplateRenderer.ts:3440-3444` is inside the private `prepareJobData` (:3367).
   `prepareJobDataForPdf` (:2014) calls it. Same effect, different function.
3. "Nothing else in JobModal changes: not the save" conflicts with "take the snapshot after a
   successful Save". I added ONE line after the save's refresh (:1523) and the clean-state lines
   in Assign and Generate-certificate-number. None changes what any of them writes.
4. **Task 5, first bullet.** A `'date'`-typed value that is a non-ISO string, such as `06/10/2026`,
   and has no explicit format is printed **as stored**, not run through `formatDate`.
   `new Date('06/10/2026')` reads month-first (June 10) and would print `10/06/2026`, a quiet wrong
   date. A test covers it. With an explicit `dateFormat` it is formatted as before.
5. `equipment[N].<field>` names a FIXED item, so the select does not change those fields. Note also
   that the resolver handles `equipment[N]` only when an index is passed (`pdfDataResolver.ts:233`).
   Before 48C, JobModal never passed one. Now an index is passed whenever the select is shown, so
   `equipment[N]` keys resolve in that case.
6. Observation, not changed: this preview path never sets the hook's `isGenerating`. So while it
   renders, "No preview available" shows, not a spinner. This is pre-existing.
7. Dev only: exporting functions from `JobModal.tsx` and `TemplateBasedPdfPreviewModal.tsx` (as the
   prompt asks) makes Vite reload the page rather than fast-refresh when those files are edited.

## Browser check

Not done by me. The dev server (PID 19652, this folder) redirects to `/login`, and signing in is
the owner's to do. Owner checks below.

## Owner deploy

Hosting only:

```bash
npm run build
```

```bash
firebase deploy --only hosting
```

Then reload every open LIMS tab.

## Owner checks

Preview only. Do not save over a real template. Edit only a test job for (b).

- (a) Open a saved job, do not edit, click the PDF button → the preview opens.
- (b) Change the job title without saving, click the PDF button → "Save the job first. The PDF
  shows the saved job only." and no preview. Save, click again → the preview shows the new title.
- (c) A job with a received / completed date → those dates print as DD/MM/YYYY.
- (d) A job with 2+ instruments and a one-per-instrument template → choose item 2 → its S/N and
  certificate number print, and Download names the file `…-item2.pdf`.
- (e) Change Template → the preview and the downloaded file use the new template.
- (f) A whole-job template → no Instrument select, same as before.
- Extra for the STOP item: a template field bound to `createdAt` / `updatedAt` still prints blank
  (missing). That is expected until the resolver is fixed.

## Full diff

Source changes only. The three test files are new, untracked files at the paths above.
`pdfTemplateRenderer.ts` also carries uncommitted 48B changes, so only its 48C hunk is shown.

```diff
diff --git a/src/components/JobModal.tsx b/src/components/JobModal.tsx
index f5a1600..d8dc615 100644
--- a/src/components/JobModal.tsx
+++ b/src/components/JobModal.tsx
@@ -133,6 +133,38 @@ const WORK_AUTH_TERMS_AND_CONDITIONS = [
   'No Urgent Service: Express or urgent service is not available. Standard turnaround time will be confirmed at contract review. This policy is in line with current operational capacity.',
 ].join('\n\n');
 
+/** A value as stable JSON: keys sorted, undefined left out, toJSON applied (Dates, Timestamps). */
+function stableFormJson(value: unknown): string {
+  const normalise = (v: unknown): unknown => {
+    if (v !== null && typeof v === 'object' && typeof (v as { toJSON?: unknown }).toJSON === 'function') {
+      return normalise((v as { toJSON: () => unknown }).toJSON());
+    }
+    if (Array.isArray(v)) return v.map(normalise);
+    if (v !== null && typeof v === 'object') {
+      const out: Record<string, unknown> = {};
+      for (const key of Object.keys(v as Record<string, unknown>).sort()) {
+        const item = (v as Record<string, unknown>)[key];
+        if (item !== undefined) out[key] = normalise(item);
+      }
+      return out;
+    }
+    return v;
+  };
+  return JSON.stringify(normalise(value)) ?? '';
+}
+
+/**
+ * Phase 48C — does the form hold changes that are not saved? Both arguments
+ * are what `getJobForPreview()` returns: `snapshot` taken when the form was
+ * last filled from the saved job or last saved, `current` taken now.
+ * `createdAt` and `updatedAt` are left out: the form does not edit them.
+ */
+export function hasUnsavedJobFormChanges(snapshot: Job, current: Job): boolean {
+  const { createdAt: _sc, updatedAt: _su, ...savedForm } = snapshot;
+  const { createdAt: _cc, updatedAt: _cu, ...currentForm } = current;
+  return stableFormJson(savedForm) !== stableFormJson(currentForm);
+}
+
 export const JobModal: React.FC<JobModalProps> = ({
   job,
   customers,
@@ -197,6 +229,28 @@ export const JobModal: React.FC<JobModalProps> = ({
    * them; closing without saving deletes nothing.
    */
   const removedNoteFilesRef = useRef<FileAttachment[]>([]);
+  /**
+   * Phase 48C — the PDF prints the saved job only. This is the form (as
+   * `getJobForPreview()` returns it) when last filled from the saved job or
+   * last saved; the PDF button compares the form with it. Null until taken.
+   */
+  const savedFormSnapshotRef = useRef<Job | null>(null);
+  /** The form as of the last commit: was it clean before a change that came from the database? */
+  const lastFormJobRef = useRef<Job | null>(null);
+  /**
+   * Taking the snapshot takes two commits: the one that shows the request,
+   * whose effects (signer names, a late users list) may still change the form,
+   * then the next, where those changes have been applied.
+   */
+  const [formSnapshotRequest, setFormSnapshotRequest] = useState(0);
+  const [formSnapshotSettle, setFormSnapshotSettle] = useState(0);
+  const requestFormSnapshot = useCallback(() => setFormSnapshotRequest((n) => n + 1), []);
+  /** No unsaved edits as of the last commit — or no snapshot yet, while the form is being filled. */
+  const formWasClean = () => {
+    const snapshot = savedFormSnapshotRef.current;
+    const last = lastFormJobRef.current;
+    return !snapshot || !last || !hasUnsavedJobFormChanges(snapshot, last);
+  };
 
   const [activeJobTab, setActiveJobTab] = useState<JobModalTab>('job');
   const [customerSuggestOpen, setCustomerSuggestOpen] = useState(false);
@@ -390,12 +444,17 @@ export const JobModal: React.FC<JobModalProps> = ({
     const target = currentJob ? currentJob.id : null;
     if (formFilledForRef.current === target) {
       if (currentJob) {
+        // Item files and a SoC PDF come from the database, which already
+        // holds them: a form with no unsaved edits stays so (Phase 48C).
+        const wasClean = formWasClean();
         setEquipment((prev) => withServerAttachments(prev, storedItems(currentJob)));
+        if (wasClean) requestFormSnapshot();
       }
       return;
     }
     formFilledForRef.current = target;
     removedNoteFilesRef.current = [];
+    savedFormSnapshotRef.current = null;
 
     if (currentJob) {
       setForm({
@@ -476,6 +535,9 @@ export const JobModal: React.FC<JobModalProps> = ({
       setCustomerSignature(currentJob.workAuthorization?.customerSignature);
       setStaffSignature(currentJob.workAuthorization?.staffSignature);
       setTechnicalReviewerSignature(currentJob.workAuthorization?.technicalReviewerSignature);
+
+      // The form now shows the saved job (Phase 48C).
+      requestFormSnapshot();
     } else {
       // Reset form for new job creation
       setForm({
@@ -566,6 +628,12 @@ export const JobModal: React.FC<JobModalProps> = ({
     });
   }, [users]);
 
+  // That mapping is not an edit: a form with no unsaved edits stays so (Phase 48C).
+  useEffect(() => {
+    if (formWasClean()) requestFormSnapshot();
+    // eslint-disable-next-line react-hooks/exhaustive-deps
+  }, [users]);
+
   // Auto-update customer signer name when contact name changes
   useEffect(() => {
     if (form.customerContact && customerSignature) {
@@ -602,7 +670,10 @@ export const JobModal: React.FC<JobModalProps> = ({
     }
   }, [currentJob]);
 
-  /** Live Job snapshot from the form for template-based PDF. */
+  /**
+   * The form as a Job. Phase 48C: the PDF prints `currentJob` (the saved job);
+   * this is what the unsaved-changes check compares.
+   */
   const getJobForPreview = (): Job => {
     const serviceInformation = {
       serviceRequested: form.serviceRequested,
@@ -654,6 +725,34 @@ export const JobModal: React.FC<JobModalProps> = ({
     };
   };
 
+  // Phase 48C snapshot, step 1: the commit that shows the request has run its
+  // effects — any change they make lands in the next commit, with step 2.
+  useEffect(() => {
+    if (formSnapshotRequest > 0) setFormSnapshotSettle((n) => n + 1);
+  }, [formSnapshotRequest]);
+
+  // Step 2: the form has settled; take the snapshot.
+  useEffect(() => {
+    if (formSnapshotSettle > 0) savedFormSnapshotRef.current = getJobForPreview();
+    // eslint-disable-next-line react-hooks/exhaustive-deps
+  }, [formSnapshotSettle]);
+
+  // The form as of this commit, for formWasClean(). Declared after the fill
+  // and users effects, so they read the commit before.
+  useEffect(() => {
+    lastFormJobRef.current = getJobForPreview();
+  });
+
+  /** PDF button (Phase 48C): the PDF prints the saved job, so unsaved edits must be saved first. */
+  const handleOpenTemplatePdfPreview = () => {
+    const snapshot = savedFormSnapshotRef.current;
+    if (snapshot && hasUnsavedJobFormChanges(snapshot, getJobForPreview())) {
+      setError('Save the job first. The PDF shows the saved job only.');
+      return;
+    }
+    setShowTemplatePdfPreview(true);
+  };
+
   // Function to refresh job data from Firestore
   const refreshJobData = async (jobId: string) => {
     try {
@@ -678,8 +777,11 @@ export const JobModal: React.FC<JobModalProps> = ({
    * survive, and "Received by" and the other displays read the form.
    */
   const handleAssigned = async ({ assignedStaff, assigneeName }: JobAssignmentResult) => {
+    // Assign has saved the person: a form with no unsaved edits stays so (Phase 48C).
+    const wasClean = formWasClean();
     setForm((prev) => ({ ...prev, assignedStaff }));
     if (currentJob) await refreshJobData(currentJob.id);
+    if (wasClean) requestFormSnapshot();
     setSuccessMessage(`Job assigned to ${assigneeName}`);
     setShowSuccess(true);
     setTimeout(() => {
@@ -1253,6 +1355,8 @@ export const JobModal: React.FC<JobModalProps> = ({
         equipmentIndex
       );
 
+      // The number is saved below: a form with no unsaved edits stays so (Phase 48C).
+      const wasClean = formWasClean();
       const next = [...equipment];
       next[equipmentIndex] = { ...next[equipmentIndex], certificateNumber };
       setEquipment(next);
@@ -1274,6 +1378,7 @@ export const JobModal: React.FC<JobModalProps> = ({
       });
 
       await refreshJobData(currentJob.id);
+      if (wasClean) requestFormSnapshot();
     } catch (err: any) {
       setActiveJobTab('items');
       setError(err?.message || 'Failed to generate certificate number.');
@@ -1414,6 +1519,8 @@ export const JobModal: React.FC<JobModalProps> = ({
 
         // Refresh job data to get the latest from Firestore
         await refreshJobData(currentJob.id);
+        // The form is saved: it is the new snapshot (Phase 48C).
+        requestFormSnapshot();
       } else {
         // Creating new job — the server issues the number (Phase 46C). Leaving
         // "Request No." as shown (or blank) asks for the next number; anything
@@ -1807,7 +1914,7 @@ export const JobModal: React.FC<JobModalProps> = ({
                   className="inline-flex items-center justify-center h-9 w-9 rounded-md border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                   disabled={loading}
                   title="Template PDF preview"
-                  onClick={() => setShowTemplatePdfPreview(true)}
+                  onClick={handleOpenTemplatePdfPreview}
                 >
                   <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                     <path
@@ -1877,7 +1984,7 @@ export const JobModal: React.FC<JobModalProps> = ({
           <TemplateBasedPdfPreviewModal
             isOpen={showTemplatePdfPreview}
             onClose={() => setShowTemplatePdfPreview(false)}
-            job={getJobForPreview()}
+            job={currentJob}
             defaultTemplateId={linkedPdfTemplateId}
             onTemplateSelected={handlePdfTemplateSelected}
           />
diff --git a/src/components/TemplateBasedPdfPreviewModal.tsx b/src/components/TemplateBasedPdfPreviewModal.tsx
index 1d114b8..71126b3 100644
--- a/src/components/TemplateBasedPdfPreviewModal.tsx
+++ b/src/components/TemplateBasedPdfPreviewModal.tsx
@@ -27,6 +27,44 @@ function jobRevisionMs(j: Job): number {
   return new Date(u as string | number).getTime();
 }
 
+/**
+ * True when the template prints ONE instrument (Phase 48C): a field of the
+ * chosen item (`equipment.<field>`, `equipment[N].<field>`) or its certificate
+ * number / date. `equipment.list` and `equipment.count` cover the whole job.
+ * Elements are read the way the renderer reads them: the pages when there are
+ * any, otherwise the template's own elements.
+ */
+export function templateUsesSingleEquipmentFields(template: PdfTemplate): boolean {
+  const elements =
+    template.pages && template.pages.length > 0
+      ? template.pages.flatMap((p) => p.elements || [])
+      : template.elements || [];
+  return elements.some((el) => {
+    const key = (el as { dataSource?: { key?: unknown } }).dataSource?.key;
+    if (typeof key !== 'string') return false;
+    if (key === 'equipment.list' || key === 'equipment.count') return false;
+    return (
+      key.startsWith('equipment.') ||
+      key.startsWith('equipment[') ||
+      key === 'certificate.number' ||
+      key === 'certificate.date'
+    );
+  });
+}
+
+/** "Item N – <name> (S/N <serialNumber>)", leaving out the empty parts. */
+function instrumentOptionLabel(eq: { name?: unknown; serialNumber?: unknown } | undefined, index: number): string {
+  const name = String(eq?.name ?? '').trim();
+  const serial = String(eq?.serialNumber ?? '').trim();
+  return [`Item ${index + 1}`, name && `– ${name}`, serial && `(S/N ${serial})`].filter(Boolean).join(' ');
+}
+
+/** The render error's own message, for the error block (Phase 48C). */
+function renderErrorMessage(err: unknown): string {
+  const message = err instanceof Error ? err.message : typeof err === 'string' ? err : '';
+  return message.trim() || 'The PDF could not be generated.';
+}
+
 interface TemplateBasedPdfPreviewModalProps {
   isOpen: boolean;
   onClose: () => void;
@@ -57,6 +95,13 @@ export const TemplateBasedPdfPreviewModal: React.FC<TemplateBasedPdfPreviewModal
    * before the auto-fetch completes, which would cause it to flash open and close.
    */
   const [isLoadingDefaultTemplate, setIsLoadingDefaultTemplate] = useState(false);
+  /**
+   * The instrument chosen in the "Instrument" select (Phase 48C). Starts as the
+   * `selectedEquipmentIndex` prop; undefined means none was chosen.
+   */
+  const [chosenEquipmentIndex, setChosenEquipmentIndex] = useState<number | undefined>(selectedEquipmentIndex);
+  /** Why the last render failed, shown with Retry (Phase 48C). */
+  const [renderError, setRenderError] = useState<string | null>(null);
   const iframeRef = React.useRef<HTMLIFrameElement>(null);
   /** Stable ref to handleTemplateSelect so the "open" effect doesn't need it as a dep */
   const handleTemplateSelectRef = React.useRef<((tpl: PdfTemplate) => Promise<void>) | null>(null);
@@ -80,6 +125,34 @@ export const TemplateBasedPdfPreviewModal: React.FC<TemplateBasedPdfPreviewModal
     reset,
   } = useTemplatePdfGeneration();
 
+  const equipmentCount = job.equipment?.length ?? 0;
+  /** The select is offered for a one-per-instrument template on a job with 2+ instruments. */
+  const offersInstrumentChoice = (template: PdfTemplate | null): boolean =>
+    !!template && equipmentCount > 1 && templateUsesSingleEquipmentFields(template);
+  /**
+   * The index the template is rendered for. With the select shown it is the
+   * chosen item (item 1 until one is chosen); otherwise the prop, as before.
+   */
+  const equipmentIndexFor = (template: PdfTemplate | null): number | undefined =>
+    offersInstrumentChoice(template) ? chosenEquipmentIndex ?? 0 : chosenEquipmentIndex;
+  const showInstrumentSelect = offersInstrumentChoice(selectedTemplate);
+  const effectiveEquipmentIndex = equipmentIndexFor(selectedTemplate);
+
+  /**
+   * Drops the shown preview so the next one is generated for the template and
+   * instrument now chosen (Phase 48C). The epoch bump keeps a render still in
+   * flight for the old choice from being shown.
+   */
+  const discardPreview = () => {
+    previewGenerationEpochRef.current += 1;
+    validationCacheRef.current = null;
+    setRenderError(null);
+    setPreviewUrl((prev) => {
+      if (prev) URL.revokeObjectURL(prev);
+      return null;
+    });
+  };
+
   // When modal opens: if there's a linked template ID, auto-load it; otherwise show the selector
   useEffect(() => {
     if (!isOpen || selectedTemplate) return;
@@ -122,12 +195,15 @@ export const TemplateBasedPdfPreviewModal: React.FC<TemplateBasedPdfPreviewModal
       setShowTemplateSelector(false);
       setShowMissingDataWarning(false);
       setIsLoadingDefaultTemplate(false);
+      setRenderError(null);
+      // Back to the initial instrument (item 1 unless the prop names another).
+      setChosenEquipmentIndex(selectedEquipmentIndex);
       setPreviewUrl((prev) => {
         if (prev) URL.revokeObjectURL(prev);
         return null;
       });
     }
-  }, [isOpen, reset]);
+  }, [isOpen, reset, selectedEquipmentIndex]);
 
   // Cleanup blob URL on unmount
   useEffect(() => {
@@ -139,7 +215,10 @@ export const TemplateBasedPdfPreviewModal: React.FC<TemplateBasedPdfPreviewModal
   }, [previewUrl]);
 
   const handleTemplateSelect = async (template: PdfTemplate) => {
+    // A different template: the preview and Download must not keep the old one (Phase 48C).
+    discardPreview();
     selectTemplate(template);
+    const equipmentIndex = equipmentIndexFor(template);
 
     // Notify parent so it can persist the template choice on the job
     if (template.id && onTemplateSelected) {
@@ -149,13 +228,13 @@ export const TemplateBasedPdfPreviewModal: React.FC<TemplateBasedPdfPreviewModal
     // Check for missing data with the selected template
     // Prepare job data with company info from settings for accurate validation
     const jobData = await pdfTemplateRenderer.prepareJobDataForPdf(job);
-    // Pass selectedEquipmentIndex for context-aware validation
-    const missing = pdfDataResolver.validateTemplate(template, jobData, selectedEquipmentIndex);
+    // Pass the instrument's index for context-aware validation
+    const missing = pdfDataResolver.validateTemplate(template, jobData, equipmentIndex);
     const tid = template.id ?? template.name;
     validationCacheRef.current = {
       jobId: job.id,
       templateId: tid,
-      equipmentIndex: selectedEquipmentIndex,
+      equipmentIndex,
       jobUpdatedAtMs: jobRevisionMs(job),
       missing,
     };
@@ -175,16 +254,17 @@ export const TemplateBasedPdfPreviewModal: React.FC<TemplateBasedPdfPreviewModal
   // Always keep ref pointing to the latest version (read by the "open" effect)
   handleTemplateSelectRef.current = handleTemplateSelect;
 
+  /** The PDF, or why it failed (Phase 48C: the reason is shown, not only logged). */
   const generateAndShowPreview = useCallback(
-    async (continueWithNA: boolean): Promise<Blob | null> => {
+    async (continueWithNA: boolean): Promise<{ blob: Blob | null; error: string | null }> => {
       if (!selectedTemplate) {
-        return null;
+        return { blob: null, error: null };
       }
 
       const key = buildPdfPreviewFlightKey(
         job.id,
         selectedTemplate.id ?? selectedTemplate.name,
-        selectedEquipmentIndex,
+        effectiveEquipmentIndex,
         continueWithNA
       );
 
@@ -193,19 +273,19 @@ export const TemplateBasedPdfPreviewModal: React.FC<TemplateBasedPdfPreviewModal
           const result = await pdfTemplateRenderer.renderTemplate(selectedTemplate, job, {
             showMissingDataAsNA: continueWithNA,
             missingDataLabel: '-',
-            selectedEquipmentIndex,
+            selectedEquipmentIndex: effectiveEquipmentIndex,
           });
 
           const pdfBlob = result.pdf.output('blob') as Blob;
           setLocalMissingData(result.missingData);
-          return pdfBlob;
+          return { blob: pdfBlob, error: null };
         } catch (err) {
           console.error('[PDF Preview] Error generating PDF:', err);
-          return null;
+          return { blob: null, error: renderErrorMessage(err) };
         }
       });
     },
-    [selectedTemplate, job, selectedEquipmentIndex]
+    [selectedTemplate, job, effectiveEquipmentIndex]
   );
 
   const handleGeneratePreview = useCallback(
@@ -215,6 +295,7 @@ export const TemplateBasedPdfPreviewModal: React.FC<TemplateBasedPdfPreviewModal
         return;
       }
 
+      setRenderError(null);
       const tid = selectedTemplate.id ?? selectedTemplate.name;
       const rev = jobRevisionMs(job);
 
@@ -225,17 +306,17 @@ export const TemplateBasedPdfPreviewModal: React.FC<TemplateBasedPdfPreviewModal
         cache &&
         cache.jobId === job.id &&
         cache.templateId === tid &&
-        cache.equipmentIndex === selectedEquipmentIndex &&
+        cache.equipmentIndex === effectiveEquipmentIndex &&
         cache.jobUpdatedAtMs === rev
       ) {
         missing = cache.missing;
       } else {
         const jobData = await pdfTemplateRenderer.prepareJobDataForPdf(job);
-        missing = pdfDataResolver.validateTemplate(selectedTemplate, jobData, selectedEquipmentIndex);
+        missing = pdfDataResolver.validateTemplate(selectedTemplate, jobData, effectiveEquipmentIndex);
         validationCacheRef.current = {
           jobId: job.id,
           templateId: tid,
-          equipmentIndex: selectedEquipmentIndex,
+          equipmentIndex: effectiveEquipmentIndex,
           jobUpdatedAtMs: rev,
           missing,
         };
@@ -248,7 +329,7 @@ export const TemplateBasedPdfPreviewModal: React.FC<TemplateBasedPdfPreviewModal
         return;
       }
 
-      const pdfBlob = await generateAndShowPreview(false);
+      const { blob: pdfBlob, error: failure } = await generateAndShowPreview(false);
 
       if (
         options?.generationEpoch !== undefined &&
@@ -262,9 +343,11 @@ export const TemplateBasedPdfPreviewModal: React.FC<TemplateBasedPdfPreviewModal
           if (prev) URL.revokeObjectURL(prev);
           return URL.createObjectURL(pdfBlob);
         });
+      } else if (failure) {
+        setRenderError(failure);
       }
     },
-    [selectedTemplate, job, selectedEquipmentIndex, generateAndShowPreview]
+    [selectedTemplate, job, effectiveEquipmentIndex, generateAndShowPreview]
   );
 
   /**
@@ -279,7 +362,9 @@ export const TemplateBasedPdfPreviewModal: React.FC<TemplateBasedPdfPreviewModal
       previewUrl ||
       isGenerating ||
       showTemplateSelector ||
-      showMissingDataWarning;
+      showMissingDataWarning ||
+      // A failed render waits for Retry, or for another template or instrument.
+      renderError;
 
     if (shouldSkip) return;
 
@@ -292,12 +377,14 @@ export const TemplateBasedPdfPreviewModal: React.FC<TemplateBasedPdfPreviewModal
     isGenerating,
     showTemplateSelector,
     showMissingDataWarning,
+    renderError,
     handleGeneratePreview,
   ]);
 
   const handleContinueWithNA = async () => {
     const epoch = ++previewGenerationEpochRef.current;
-    const pdfBlob = await generateAndShowPreview(true);
+    setRenderError(null);
+    const { blob: pdfBlob, error: failure } = await generateAndShowPreview(true);
 
     if (epoch !== previewGenerationEpochRef.current) {
       return;
@@ -313,14 +400,38 @@ export const TemplateBasedPdfPreviewModal: React.FC<TemplateBasedPdfPreviewModal
         if (prev) URL.revokeObjectURL(prev);
         return URL.createObjectURL(pdfBlob);
       });
+    } else if (failure) {
+      setRenderError(failure);
     }
   };
 
+  /**
+   * Retry. After a failed render, clearing the error lets the auto-generation
+   * effect render again (with fresh validation) — calling handleGeneratePreview
+   * here as well would race it.
+   */
+  const handleRetry = () => {
+    if (renderError && !previewUrl) {
+      validationCacheRef.current = null;
+      setRenderError(null);
+      return;
+    }
+    void handleGeneratePreview({ forceRevalidate: true });
+  };
+
+  /** Another instrument: discard this preview; a new one is generated for it. */
+  const handleInstrumentChange = (index: number) => {
+    if (index === effectiveEquipmentIndex) return;
+    discardPreview();
+    setChosenEquipmentIndex(index);
+  };
+
   const handleDownload = () => {
     if (previewUrl) {
       const a = document.createElement('a');
       a.href = previewUrl;
-      a.download = `job-${job.jobId}-${new Date().toISOString().split('T')[0]}.pdf`;
+      const itemSuffix = showInstrumentSelect ? `-item${(effectiveEquipmentIndex ?? 0) + 1}` : '';
+      a.download = `job-${job.jobId}-${new Date().toISOString().split('T')[0]}${itemSuffix}.pdf`;
       document.body.appendChild(a);
       a.click();
       document.body.removeChild(a);
@@ -357,6 +468,9 @@ export const TemplateBasedPdfPreviewModal: React.FC<TemplateBasedPdfPreviewModal
     onClose();
   };
 
+  /** The hook's error, or why this preview's render failed. */
+  const shownError = renderError || error;
+
   return (
     <>
       <Modal
@@ -379,14 +493,14 @@ export const TemplateBasedPdfPreviewModal: React.FC<TemplateBasedPdfPreviewModal
               </div>
             )}
 
-            {error && !isLoadingDefaultTemplate && (
+            {shownError && !isLoadingDefaultTemplate && (
               <div className="flex items-center justify-center h-full">
                 <div className="text-center">
                   <div className="text-red-600 mb-2">⚠️</div>
-                  <p className="text-red-600">{error}</p>
+                  <p className="text-red-600">{shownError}</p>
                   <Button
                     variant="primary"
-                    onClick={() => void handleGeneratePreview({ forceRevalidate: true })}
+                    onClick={handleRetry}
                     className="mt-4"
                   >
                     Retry
@@ -395,7 +509,7 @@ export const TemplateBasedPdfPreviewModal: React.FC<TemplateBasedPdfPreviewModal
               </div>
             )}
 
-            {!isGenerating && !isLoadingDefaultTemplate && !error && previewUrl && (
+            {!isGenerating && !isLoadingDefaultTemplate && !shownError && previewUrl && (
               <iframe
                 ref={iframeRef}
                 src={previewUrl}
@@ -404,7 +518,7 @@ export const TemplateBasedPdfPreviewModal: React.FC<TemplateBasedPdfPreviewModal
               />
             )}
 
-            {!isGenerating && !isLoadingDefaultTemplate && !error && !previewUrl && (
+            {!isGenerating && !isLoadingDefaultTemplate && !shownError && !previewUrl && (
               <div className="flex items-center justify-center h-full">
                 <div className="text-center">
                   <p className="text-gray-600 mb-4">No preview available</p>
@@ -429,6 +543,23 @@ export const TemplateBasedPdfPreviewModal: React.FC<TemplateBasedPdfPreviewModal
             </div>
             
             <div className="flex gap-2">
+              {showInstrumentSelect && (
+                <label className="flex items-center gap-2 text-sm text-gray-700">
+                  <span>Instrument</span>
+                  <select
+                    className="h-9 max-w-xs rounded-md border border-gray-300 bg-white px-2 text-sm"
+                    value={effectiveEquipmentIndex ?? 0}
+                    onChange={(e) => handleInstrumentChange(Number(e.target.value))}
+                    disabled={isGenerating || isLoadingDefaultTemplate}
+                  >
+                    {(job.equipment ?? []).map((eq, i) => (
+                      <option key={i} value={i}>
+                        {instrumentOptionLabel(eq, i)}
+                      </option>
+                    ))}
+                  </select>
+                </label>
+              )}
               <Button variant="secondary" onClick={handleClose}>
                 Close
               </Button>
--- a/src/services/pdfTemplateRenderer.ts (48C hunk only)
+++ b/src/services/pdfTemplateRenderer.ts
@@ -895,7 +894,24 @@ export class PdfTemplateRenderer {
           const ds = discovery.getDataSource(element.dataSource.key);
           if (ds?.type && (ds.type === 'date' || ds.type === 'number')) dataSourceType = ds.type;
         }
-        if (dataSourceType === 'date' && element.dateFormat) text = this.formatDate(resolved.value, element.dateFormat);
+        // Dates print DD/MM/YYYY unless the element names its own format (Phase 48C). A value is a
+        // date when it is a Date, a Firestore Timestamp or an exact ISO date / date-time string; a
+        // 'date' data source with an explicit format is formatted as before. Any other string in a
+        // 'date' field (e.g. '06/10/2026') prints as stored: new Date() would read it month-first.
+        const value: unknown = resolved.value;
+        const isDateValue =
+          value instanceof Date ||
+          (typeof value === 'object' && value !== null && typeof (value as { toDate?: unknown }).toDate === 'function') ||
+          (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}(T[\d:.]+(Z|[+-]\d{2}:?\d{2})?)?$/.test(value));
+        if (isDateValue || (dataSourceType === 'date' && element.dateFormat)) {
+          // A plain yyyy-mm-dd is that calendar day here; new Date('yyyy-mm-dd') would be UTC midnight,
+          // the previous day on a computer west of UTC.
+          const dayOnly = typeof value === 'string' ? value.match(/^(\d{4})-(\d{2})-(\d{2})$/) : null;
+          const dateValue = dayOnly
+            ? new Date(Number(dayOnly[1]), Number(dayOnly[2]) - 1, Number(dayOnly[3]))
+            : (value as Date | string);
+          text = this.formatDate(dateValue, element.dateFormat || 'DD/MM/YYYY');
+        }
         else if (dataSourceType === 'number' && element.numberFormat) text = this.formatNumber(resolved.value, element.numberFormat);
         else if (typeof resolved.value === 'boolean') {
           // If this looks like a checkbox cell, render it with vector drawing (font-independent).

```
