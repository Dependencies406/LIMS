# Phase 50G2 — RESULT: a certificate remembers its layout (lock at first final print, admin change)

**Status: BUILT, all tests green, tsc 0. Not committed, not deployed.**
Date: 2026-10-16. Prompt: `docs/PHASE_50G2_PROMPT_CERTIFICATE_LAYOUT_LOCK.md`.

The gate (Task 1) passed: every anchor in the prompt block was where it said. One stated fact was wrong. It sits
in the **owner check** under "Done when", outside the prompt block, and changes no code: the version numbers are
one too low (§6, finding 1). The Thai owner steps in §7 use the corrected numbers.

---

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

```
> git branch
  feature/analysis-module
  feature/calculation-trace
  feature/ci-test-gate
  feature/data-recorder
* feature/trace-ui
  master
  recovery-before-20251128-113145
  recovery/20251128-115142

> git worktree list
C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]

> git status
284 entries at the start (many uncommitted files, as expected).

> Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Select-Object ProcessId, CommandLine | Format-List
31468  "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev
31972  "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
10492, 21544, 19960, 6324, 34372
       "C:\Program Files\nodejs\\node.exe" "C:\Program Files\nodejs\\node_modules\npm\bin\npx-cli.js" "-y" "@modelcontextprotocol/server-pdf" "--stdio"
6528, 8844, 33876, 21420, 8136
       "node" "C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\.bin\\..\@modelcontextprotocol\server-pdf\dist\index.js" --stdio
```
- Branch `feature/trace-ui`, one worktree: `C:/Users/seela/Desktop/LIMS-New`.
- The dev server (vite, PID 31972) runs from `C:\Users\seela\Desktop\LIMS-New`, which is the folder I edited. The
  other node processes are the PDF viewer MCP server. Nothing runs from `LIMS-New-Backup`.
- Nothing was committed, stashed or switched.

## 2. Test counts and tsc

| | Test files | Tests | tsc |
|---|---|---|---|
| Baseline (before any change) | 197 passed | 3478 passed | exit 0 |
| Final | **200 passed** | **3519 passed** | **exit 0** |

```
baseline:  Test Files  197 passed (197)      Tests  3478 passed (3478)
final:     Test Files  200 passed (200)      Tests  3519 passed (3519)
npx tsc --noEmit → exit 0, no output (both times)
```
Arithmetic: +3 files (the three new test files). +41 tests = 18 (service: 14 `it` + one `it.each` over 4 statuses,
which counts 4 − 1 = 3 more) + 6 (rules text) + 17 (screens: 16 `it` + one `it.each` over 2 statuses).
3478 + 41 = 3519. No existing test was changed, and no flaky rerun was needed.

**Mutation checks** (each file restored from a copy afterwards, verified with `cmp`):
- `getTemplateAtVersion` changed to always return the live template → 3 of 18 service tests fail, including the
  key test (5) and the never-saved test (6).
- The preview's new open condition (`&& previewAllowed`) removed → the screen test "preview only after the lock
  resolves" fails.

## 3. Task 1 results

### 3.1 Baseline
197 files / 3478 tests, tsc 0. Matches the prompt.

### 3.2 Anchors (checked by content) and file sizes

Sizes and dates match exactly: `TemplateBasedRecordPdfGenerator.tsx` 7,828 (Oct 12); `pdfTemplateService.ts` 12,790
(Oct 16); `firestore.rules` 46,592 (Oct 16); `useTemplatePdfWorkflow.ts` 7,221 (Aug 3);
`recordTemplatePrintService.ts` 6,867 (Oct 16).

| Anchor | Prompt | Found |
|---|---|---|
| Generator `handleStart` / `setShowTemplateSelector(true)` | :56-75 / :74 | :56-75 / :74 ✓ |
| Generator picker / preview Modal / open condition / "Change Template" / `isDraft` | :104-113 / :125-169 / :126 / :157 / :51 | same ✓ |
| `useTemplatePdfWorkflow.handleTemplateSelect` (validate → warning or generate) | :104-120 | :104-120 ✓ |
| `recordTemplatePrintService.generatePdfBlob` / `WATERMARK_BY_STATUS` (approved: none) | :123-149 / :38-43 | same ✓ |
| `VERSIONS_COLLECTION` / `documentToTemplate` / `getTemplate` / `getVersions` | :29 / :95 / :192-201 / :282-288 | same ✓ |
| `getTemplate` does not check the archive | — | ✓ (no archive read) |
| `records` rules block, `hasOnly` transitions, `callerRole()` | :329-465 | :329-465 ✓ (`callerRole()` :330-332, void uses `callerRole() == 'admin'` :438) |
| "Record Number Counters" comment / block | :467 | comment :467, `match` :470 ✓ |
| `useAuth().isAdmin` (role lower-cased) | AuthContext.tsx:96 | :96 ✓ |
| Void button `isAdmin && …` | RecordEntryPage.tsx:1664 | :1664 ✓ |
| Screen tests that mock the generator whole | 7 in `src/pages/__tests__/` + phase50d3RemarkBox | exactly these 8 ✓ (phase50f renders only the `trigger`) |
| No test renders the generator itself | — | ✓ (grep: only those 8 mocks + RecordEntryPage) |
| 50G1 rules test: only comments/whitespace between the three pdf blocks | — | ✓ (the new blocks are after `records`, far from them) |
| `TemplateSelectorModal` props, `onCreateNew` optional, archived hidden | :14-22 | :14-22 ✓, filter :57-58 |
| `formatSavedAt` | PdfTemplateHistoryModal.tsx:20 | :20 ✓ (not exported, see §6 finding 4) |
| `pdfTemplateActorOf`, `PdfTemplateVersion` | types.ts (50G1) | :574, :549 ✓ |
| `RecordStatus` includes approved, superseded, voided | — | src/types/index.ts:1205 ✓ |

### 3.3 Searches
`certificateLayouts` and `certificateLayoutEvents` in `src/`, `scripts/`, `functions/src`, `firestore.rules`,
`firestore.indexes.json` → **no hit** (grep exit 1). Passes.

### 3.4 fakeFirestore capability (not edited)
- In `runTransaction`: `transaction.get(ref)` :245, `transaction.set` of a new doc :258 (written at commit :280-289
  from an empty base), `transaction.update` merging into an existing doc :254 ✓
- Outside it: `getDoc` :97, `getDocs(query(collection, where('recordId','==',…)))` :102-116 (equality filter, direct
  children only) ✓

Passes.

## 4. Diffs: this phase's hunks only

The four changed files already had uncommitted changes from earlier phases. I copied `pdfTemplateService.ts`,
`firestore.rules` and the generator at the start of the session and diffed against those copies. For `types.ts`
the copy was made after my first edit, by cutting out exactly the inserted block. `diff` against the result shows
one pure insertion, so the copy is the file as it was before. All files are LF (0 CR bytes, before and after).

New files (shown in full in the repository):
- `src/services/certificateLayoutService.ts`
- `src/services/__tests__/phase50g2CertificateLayout.test.ts`
- `src/services/__tests__/firestoreRulesCertificateLayouts.phase50g2.test.ts`
- `src/components/__tests__/phase50g2CertificateLayoutScreens.test.tsx`
- `docs/PHASE_50G2_RESULT.md` (this file)

```diff
--- a/src/services/pdfTemplateService.ts
+++ b/src/services/pdfTemplateService.ts
@@ -90,21 +90,17 @@
 };
 
 /**
- * Convert Firestore document to PdfTemplate
+ * Convert stored template data to PdfTemplate. Also used for a saved version's content
+ * (Phase 50G2), so a locked certificate layout loads exactly as the live template does.
  */
-const documentToTemplate = (doc: DocumentSnapshot<DocumentData>): PdfTemplate => {
-  const data = doc.data();
-  if (!data) {
-    throw new Error('Template document has no data');
-  }
-
+const templateFromData = (id: string, data: DocumentData): PdfTemplate => {
   const pages = data.pages?.map((p: any) => ({
     ...p,
     orientation: p.orientation ?? data.orientation ?? 'portrait',
     elements: Array.isArray(p.elements) ? p.elements.map(withPaginationDefaults) : [],
   }));
   return {
-    id: doc.id,
+    id,
     name: data.name,
     description: data.description || '',
     // Undefined when the document has none: an unassigned template stays unassigned.
@@ -126,6 +122,17 @@
 };
 
 /**
+ * Convert Firestore document to PdfTemplate
+ */
+const documentToTemplate = (doc: DocumentSnapshot<DocumentData>): PdfTemplate => {
+  const data = doc.data();
+  if (!data) {
+    throw new Error('Template document has no data');
+  }
+  return templateFromData(doc.id, data);
+};
+
+/**
  * Convert PdfTemplate to Firestore document data
  */
 const templateToDocument = (template: PdfTemplate): DocumentData => {
@@ -201,6 +208,23 @@
   }
 
   /**
+   * A template exactly as it was at one version (Phase 50G2: a locked certificate layout).
+   * The saved version document when there is one; otherwise the live template, but only
+   * when it is still at that version (a template never saved since version history is
+   * version 1, and its live content IS version 1). Null when neither holds.
+   * An archived template still loads, as in getTemplate.
+   */
+  async getTemplateAtVersion(templateId: string, version: number): Promise<PdfTemplate | null> {
+    const versionDoc = await getDoc(this.versionRef(templateId, version));
+    if (versionDoc.exists()) {
+      const saved = versionDoc.data() as Omit<PdfTemplateVersion, 'id'>;
+      return templateFromData(templateId, { ...saved.content, currentVersion: version });
+    }
+    const live = await this.getTemplate(templateId);
+    return live && live.metadata?.version === version ? live : null;
+  }
+
+  /**
    * Update an existing template. Every update is a new version (Phase 50G1): in one
    * transaction it writes version n+1 to pdfTemplateVersions and sets the template's
    * currentVersion to n+1. A template saved before version history first gets its
--- a/src/modules/pdf-template-builder/types.ts
+++ b/src/modules/pdf-template-builder/types.ts
@@ -560,6 +560,43 @@
   recordedLater?: boolean;
 }
 
+/**
+ * The layout a calibration certificate is locked to (Phase 50G2): collection
+ * `certificateLayouts`, one document per record, id = recordId. Written at the first
+ * final print of an Approved or Superseded record; only an Admin changes it.
+ */
+export interface CertificateLayout {
+  recordId: string;
+  templateId: string;
+  templateName: string;
+  version: number;
+  /** ISO time. */
+  setAt: string;
+  setByUid: string;
+  setByName: string;
+}
+
+/**
+ * One line of a certificate's layout history (Phase 50G2). Written once, never changed:
+ * collection `certificateLayoutEvents`, id `<recordId>_<ms>_<action>`.
+ */
+export interface CertificateLayoutEvent {
+  id: string;
+  recordId: string;
+  action: 'locked' | 'changed';
+  templateId: string;
+  templateName: string;
+  version: number;
+  /** 'changed' only: the layout before the change. */
+  fromTemplateId?: string;
+  fromTemplateName?: string;
+  fromVersion?: number;
+  /** ISO time. */
+  at: string;
+  byUid: string;
+  byName: string;
+}
+
 /** Who saved a version, or archived / restored a template (Phase 50G1). */
 export interface PdfTemplateActor {
   uid: string;
--- a/firestore.rules
+++ b/firestore.rules
@@ -464,6 +464,33 @@
       allow delete: if false;
     }
 
+    // Certificate layout lock (Phase 50G2) — one document per record, id = recordId: the
+    // PDF template + version every print of that certificate uses. Created by whoever first
+    // prints an Approved/Superseded certificate (as themselves); changed by an Admin only;
+    // never deleted. Not stored on the record: an approved record is not client-writable.
+    match /certificateLayouts/{recordId} {
+      function callerRole() {
+        return get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role;
+      }
+      allow read: if request.auth != null;
+      allow create: if request.auth != null && request.resource.data.recordId == recordId && request.resource.data.setByUid == request.auth.uid && get(/databases/$(database)/documents/records/$(recordId)).data.status in ['approved', 'superseded'];
+      allow update: if request.auth != null && callerRole() == 'admin' && request.resource.data.recordId == recordId && request.resource.data.setByUid == request.auth.uid;
+      allow delete: if false;
+    }
+
+    // Certificate layout history (Phase 50G2) — one immutable line per lock or change,
+    // each carrying its templateId (Phase 50G3 checks whether a template was ever locked).
+    // A 'changed' line is Admin only. Never updated, never deleted.
+    match /certificateLayoutEvents/{eventId} {
+      function callerRole() {
+        return get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role;
+      }
+      allow read: if request.auth != null;
+      allow create: if request.auth != null && request.resource.data.byUid == request.auth.uid && get(/databases/$(database)/documents/records/$(request.resource.data.recordId)).data.status in ['approved', 'superseded'] && (request.resource.data.action == 'locked' || (request.resource.data.action == 'changed' && callerRole() == 'admin'));
+      allow update: if false;
+      allow delete: if false;
+    }
+
     // Record Number Counters collection (ADR-008) — one document per
     // templateId; commitRecord's transaction reads/writes it to allocate
     // record numbers atomically, on first commit only.
--- a/src/components/TemplateBasedRecordPdfGenerator.tsx
+++ b/src/components/TemplateBasedRecordPdfGenerator.tsx
@@ -12,17 +12,53 @@
  * (calibrationRecordService.buildDraftPreview), and that record is what
  * prints, under a "DRAFT" watermark. Nothing is saved. What commit would
  * still refuse is listed in an amber box above the PDF.
+ *
+ * Phase 50G2 (owner decisions 2026-10-16): an Approved or Superseded certificate
+ * remembers its layout. Its first print locks the chosen template + version
+ * (certificateLayoutService) BEFORE the preview is shown; every later print
+ * uses the locked version with no picker. Only an Admin changes the layout.
  */
 
-import React, { useRef, useState } from 'react';
+import React, { useCallback, useEffect, useRef, useState } from 'react';
 import { TemplateSelectorModal } from './TemplateSelectorModal';
 import { MissingDataWarningModal } from './MissingDataWarningModal';
 import { Modal, Button } from './common';
 import { useTemplatePdfWorkflow } from '../hooks/useTemplatePdfWorkflow';
 import { PdfTemplateBuilderModal } from './PdfTemplateBuilderModal';
 import { calibrationRecordService } from '../services/calibrationRecordService';
+import { certificateLayoutService } from '../services/certificateLayoutService';
+import { useAuth } from '../contexts/AuthContext';
+import {
+  pdfTemplateActorOf,
+  type CertificateLayout,
+  type CertificateLayoutEvent,
+  type PdfTemplate,
+} from '../modules/pdf-template-builder/types';
 import type { CalibrationRecord } from '../types';
 
+const pad = (n: number) => String(n).padStart(2, '0');
+
+/** DD/MM/YYYY HH:mm in local time, as PdfTemplateHistoryModal's formatSavedAt; '' when there is no valid time. */
+const formatLayoutTime = (iso?: string): string => {
+  if (!iso) return '';
+  const d = new Date(iso);
+  if (Number.isNaN(d.getTime())) return '';
+  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
+};
+
+/** One key per template version: the preview of a final record opens only for the locked one. */
+const layoutKey = (templateId: string | undefined, version: number) => `${templateId ?? ''}#${version}`;
+const templateKey = (template: PdfTemplate) => layoutKey(template.id, template.metadata?.version ?? 1);
+
+const eventLine = (event: CertificateLayoutEvent): string => {
+  const when = `${formatLayoutTime(event.at)} by ${event.byName}`;
+  return event.action === 'changed'
+    ? `Changed from ${event.fromTemplateName} v${event.fromVersion} to ${event.templateName} v${event.version} — ${when}`
+    : `Locked: ${event.templateName} v${event.version} — ${when}`;
+};
+
+const messageOf = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback);
+
 export interface TemplateBasedRecordPdfGeneratorProps {
   record: CalibrationRecord;
   /**
@@ -50,10 +86,105 @@
   // Only while the record is still a draft: once committed, its stored values print.
   const isDraft = record.status === 'draft';
   const printedRecord = isDraft && draftPreview ? draftPreview.record : record;
+  // Phase 50G2: an Approved or Superseded certificate prints only with its locked layout.
+  const isFinal = record.status === 'approved' || record.status === 'superseded';
+
+  const { currentUser, isAdmin } = useAuth();
+  const [layout, setLayout] = useState<CertificateLayout | null>(null);
+  const [layoutEvents, setLayoutEvents] = useState<CertificateLayoutEvent[]>([]);
+  // The template version whose lock is confirmed for the preview being generated.
+  const [confirmedKey, setConfirmedKey] = useState<string | null>(null);
+  const [isLocking, setIsLocking] = useState(false);
+  const [layoutError, setLayoutError] = useState<string | null>(null);
+  const [layoutNotice, setLayoutNotice] = useState<string | null>(null);
+  const [showChangePicker, setShowChangePicker] = useState(false);
+  const lockingRef = useRef(false);
 
   const wf = useTemplatePdfWorkflow({ mode: 'record', record: printedRecord, scope: 'calibrationRecords' });
 
+  /** Reads the lock and its history; returns the lock. Throws on a failed read. */
+  const loadLayout = useCallback(async (): Promise<CertificateLayout | null> => {
+    const [current, events] = await Promise.all([
+      certificateLayoutService.getLayout(record.id),
+      certificateLayoutService.getLayoutEvents(record.id),
+    ]);
+    setLayout(current);
+    setLayoutEvents(events);
+    return current;
+  }, [record.id]);
+
+  useEffect(() => {
+    if (!isFinal) return;
+    loadLayout().catch((error) =>
+      setLayoutError(`The certificate layout could not be loaded: ${messageOf(error, 'unknown error')}`),
+    );
+  }, [isFinal, loadLayout]);
+
+  // Phase 50G2: the first final print. Once the PDF exists (and no missing-data warning is
+  // waiting), lock the rendered template version; the preview opens only after that.
+  const { previewUrl, showMissingDataWarning, showTemplateSelector, selectedTemplate, reset } = wf;
+  useEffect(() => {
+    if (!isFinal || !previewUrl || showMissingDataWarning || showTemplateSelector || !selectedTemplate) return;
+    const key = templateKey(selectedTemplate);
+    if (key === confirmedKey || lockingRef.current) return;
+    lockingRef.current = true;
+    setIsLocking(true);
+    void (async () => {
+      try {
+        if (!currentUser) throw new Error('No signed-in user.');
+        const lock = await certificateLayoutService.lockOnFirstFinalPrint(
+          record,
+          selectedTemplate,
+          pdfTemplateActorOf(currentUser),
+        );
+        if (layoutKey(lock.templateId, lock.version) === key) {
+          setConfirmedKey(key);
+        } else {
+          reset();
+          setLayoutError(
+            `This certificate was just locked to "${lock.templateName}" Version ${lock.version} by ${lock.setByName}. Press Print Certificate again.`,
+          );
+        }
+      } catch (error) {
+        reset();
+        setLayoutError(
+          `The certificate layout could not be locked, so the certificate is not shown: ${messageOf(error, 'unknown error')}`,
+        );
+      } finally {
+        lockingRef.current = false;
+        setIsLocking(false);
+        loadLayout().catch(() => undefined);
+      }
+    })();
+  }, [isFinal, previewUrl, showMissingDataWarning, showTemplateSelector, selectedTemplate, confirmedKey, currentUser, record, reset, loadLayout]);
+
+  const previewAllowed = !isFinal || (!!selectedTemplate && templateKey(selectedTemplate) === confirmedKey);
+
   const handleStart = async () => {
+    if (isFinal) {
+      if (preparingRef.current || lockingRef.current) return;
+      preparingRef.current = true;
+      setLayoutError(null);
+      setLayoutNotice(null);
+      setConfirmedKey(null);
+      try {
+        // Read now, not only at mount: someone may have locked or changed it since.
+        const current = await loadLayout();
+        if (current) {
+          const resolved = await certificateLayoutService.resolveLockedTemplate(current);
+          setConfirmedKey(layoutKey(current.templateId, current.version));
+          void wf.handleTemplateSelect(resolved);
+          return;
+        }
+      } catch (error) {
+        setLayoutError(messageOf(error, 'The certificate layout could not be read.'));
+        return;
+      } finally {
+        preparingRef.current = false;
+      }
+      wf.setShowTemplateSelector(true);
+      return;
+    }
     if (isDraft) {
       if (preparingRef.current) return;
       preparingRef.current = true;
@@ -78,17 +209,47 @@
     setShowBuilder(true);
   };
 
+  // Phase 50G2: Admin only. The certificate now uses the chosen template at its CURRENT version.
+  const handleChangeLayout = async (template: PdfTemplate) => {
+    setShowChangePicker(false);
+    setLayoutError(null);
+    setLayoutNotice(null);
+    if (!layout) return;
+    if (!currentUser) {
+      setLayoutError('You must be signed in to change the certificate layout. Nothing was changed.');
+      return;
+    }
+    const version = template.metadata?.version ?? 1;
+    if (templateKey(template) === layoutKey(layout.templateId, layout.version)) {
+      setLayoutError(`This certificate already uses "${template.name}" Version ${version}.`);
+      return;
+    }
+    const confirmed = window.confirm(
+      `Future prints of this certificate will use "${template.name}" (Version ${version}) instead of "${layout.templateName}" (Version ${layout.version}). Copies already printed are not changed. Continue?`,
+    );
+    if (!confirmed) return;
+    try {
+      await certificateLayoutService.changeLayout(record, template, pdfTemplateActorOf(currentUser));
+      setLayoutNotice('Layout changed.');
+    } catch (error) {
+      setLayoutError(messageOf(error, 'The certificate layout could not be changed.'));
+    }
+    loadLayout().catch((error) =>
+      setLayoutError(`The certificate layout could not be loaded: ${messageOf(error, 'unknown error')}`),
+    );
+  };
+
   return (
     <>
       {trigger ? (
-        <div onClick={() => void handleStart()} aria-busy={wf.isGenerating || isPreparingDraft}>
+        <div onClick={() => void handleStart()} aria-busy={wf.isGenerating || isPreparingDraft || isLocking}>
           {trigger}
         </div>
       ) : (
         <button
           type="button"
           onClick={() => void handleStart()}
-          disabled={wf.isGenerating || isPreparingDraft}
+          disabled={wf.isGenerating || isPreparingDraft || isLocking}
           className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
         >
           {wf.isGenerating
@@ -101,6 +262,35 @@
         </button>
       )}
 
+      {isFinal && layout && (
+        <div className="text-xs text-gray-500 mt-2 space-y-0.5" data-testid="certificate-layout">
+          <div>
+            Certificate layout: {layout.templateName} · Version {layout.version}
+            {isAdmin && (
+              <button
+                type="button"
+                onClick={() => setShowChangePicker(true)}
+                className="ml-2 text-blue-600 hover:underline"
+              >
+                Change layout
+              </button>
+            )}
+          </div>
+          {layoutEvents.map((event) => (
+            <div key={event.id}>{eventLine(event)}</div>
+          ))}
+        </div>
+      )}
+
+      {isFinal && isAdmin && layout && (
+        <TemplateSelectorModal
+          isOpen={showChangePicker}
+          onClose={() => setShowChangePicker(false)}
+          onSelect={(template) => void handleChangeLayout(template)}
+          scope="calibrationRecords"
+        />
+      )}
+
       <TemplateSelectorModal
         isOpen={wf.showTemplateSelector}
         onClose={() => {
@@ -123,10 +313,11 @@
       />
 
       <Modal
-        isOpen={!!wf.previewUrl && !wf.showTemplateSelector && !wf.showMissingDataWarning}
+        isOpen={!!wf.previewUrl && !wf.showTemplateSelector && !wf.showMissingDataWarning && previewAllowed}
         onClose={() => {
           wf.reset();
           setDraftPreview(null);
+          setConfirmedKey(null);
           onClose?.();
         }}
         title={`Certificate Preview${wf.selectedTemplate ? ` (${wf.selectedTemplate.name})` : ''}`}
@@ -154,7 +345,10 @@
             ) : null}
           </div>
           <div className="flex justify-end gap-2">
-            <Button variant="secondary" onClick={() => wf.setShowTemplateSelector(true)}>Change Template</Button>
+            {/* Phase 50G2: a final certificate keeps its locked layout; only an Admin changes it. */}
+            {!isFinal && (
+              <Button variant="secondary" onClick={() => wf.setShowTemplateSelector(true)}>Change Template</Button>
+            )}
             <Button variant="secondary" onClick={wf.printPreview}>Print</Button>
             <Button
               variant="primary"
@@ -178,6 +372,21 @@
           {wf.error}
         </div>
       )}
+      {layoutError && (
+        <div className="text-xs text-red-600 mt-2" role="alert">
+          {layoutError}
+        </div>
+      )}
+      {layoutNotice && (
+        <div className="text-xs text-green-700 mt-2" role="status">
+          {layoutNotice}
+        </div>
+      )}
+      {isLocking && (
+        <div className="text-xs text-gray-600 mt-2" aria-live="polite">
+          Locking certificate layout…
+        </div>
+      )}
       {wf.infoMessage && (
         <div className="text-xs text-blue-700 mt-2" role="status">
           {wf.infoMessage}
```

## 5. Files and `git status`

Changed: `src/components/TemplateBasedRecordPdfGenerator.tsx`, `src/services/pdfTemplateService.ts`,
`src/modules/pdf-template-builder/types.ts`, `firestore.rules`.
Created: the five files listed in §4. That is exactly the list the prompt allows. Task 4 moved nothing.

`git status --short`, compared with the session start (284 entries → 289), gained exactly:
```
?? docs/PHASE_50G2_RESULT.md
?? src/components/__tests__/phase50g2CertificateLayoutScreens.test.tsx
?? src/services/__tests__/firestoreRulesCertificateLayouts.phase50g2.test.ts
?? src/services/__tests__/phase50g2CertificateLayout.test.ts
?? src/services/certificateLayoutService.ts
```
The four changed files were already ` M` at the start.

Not touched (as required): `useTemplatePdfWorkflow.ts`, `recordTemplatePrintService.ts`, `RecordEntryPage.tsx`,
`TemplateSelectorModal.tsx`, `PdfTemplateHistoryModal.tsx`, `PdfTemplateManagerModal.tsx`, `fakeFirestore.ts`, the
`records` / `pdf_templates` / `pdfTemplateVersions` / `pdfTemplateArchive` rules blocks, Job / Staff / Document index
printing, every existing test. No dependency, no Firestore index. Nothing from 50G3. No reason box, no revert.
Nothing is written onto the record document.

**Task 4 (docs housekeeping):** the docs root holds `.gitkeep`, `FORMULA_REFERENCE.md`,
`PHASE_50G2_PROMPT_CERTIFICATE_LAYOUT_LOCK.md` (this phase, not closed), `PHASE_50_STATUS.md` (live status, not
finished), and the folders `adr/`, `completed/`, `reference/`, `validation-reports/`. **Nothing to move**, as expected.

## 6. What in the prompt proved wrong, and decisions taken

1. **(Wrong fact, owner check only) The owner check's version numbers are one too low.** `duplicateTemplate`
   names the copy "<name> Copy" itself (`pdfTemplateService.ts` `duplicateTemplate`, and the manager's
   `handleDuplicate` passes no name). Naming it "TEST 50G2 - delete me" therefore means opening it and saving, and
   since 50G1 every save is a new version, so the template is already at **Version 2** before step 2. Step 2 then shows
   "Version 2", step 3 makes Version 3, and step 5's confirm says Version 2 → Version 3. I did not stop: this is
   in "Done when", outside the prompt block, and the code does not depend on it. §7 uses the corrected numbers.
2. **`PdfTemplate.id` is optional** (`id?: string`), so `templateId: template.id` does not type-check as a string.
   The service throws "This template has not been saved, so it cannot be used for a certificate." when a template has
   no id, both for a lock and for a change. Every template from the picker has an id, so this never shows in practice.
3. **"The records block text identical to before (compare with a copy taken in Task 1)".** A test cannot read
   a scratch copy, and adding a copy to the repository is outside the allowed file list. The rules test stores the
   copy's **SHA-256 and length** (7,135 characters), computed from the copy before any edit. The hash of the edited
   file's records block is the same.
4. **`formatSavedAt` is not exported**, and `PdfTemplateHistoryModal.tsx` must not change. The generator has its own
   `formatLayoutTime`, with the same body (local time, DD/MM/YYYY HH:mm, '' for no valid time).
5. **The lock is read again at every Print**, not only at mount (3.1 says mount and after each lock/change). Without
   this, a page left open while someone else locked the certificate, or an Admin changed it, would print with the old
   state. That is the silent failure this phase exists to prevent. If the read fails, the message shows in red and
   nothing opens.
6. **Change layout to the same template at the same version:** the screen checks this **before** the confirm and
   shows the service's own message ("This certificate already uses "<name>" Version <n>."). No confirm box appears,
   and nothing is written. Otherwise the confirm would read "use X (Version 2) instead of X (Version 2)". The service
   still refuses it too (service test 12).
7. **A lock with no signed-in user** is handled as a failed lock: the red "could not be locked … No signed-in user."
   text, and no preview. The prompt states this only for Change layout.
8. **The record's own status is not re-checked by `changeLayout`** (the prompt's list for d) has no such check). The
   rules refuse a `changed` event unless the record is approved/superseded, so a voided record's lock cannot be
   changed. The screen shows Change layout only for final records.
9. **Event id collisions:** `<recordId>_<ms>_<action>` repeats only for two events of the same kind on the same record
   in the same millisecond. Under the rules a second write to an existing event is an *update*, which is refused, so
   it fails loudly and nothing is overwritten. The service tests run on a fake clock that advances between writes.
10. **Small screen additions:** a grey "Locking certificate layout…" line while the lock is pending (the trigger
    is `aria-busy`, and the plain button is disabled). A failed read of the layout at mount shows in red ("The
    certificate layout could not be loaded: …").
11. **Admin role case (already true, not new):** the screen's `isAdmin` lower-cases the role, but the rules compare
    `callerRole() == 'admin'` exactly, as the Void rule already does. A user whose stored role is "Admin" would see
    Change layout and then get a permission error. Your admin users already void records, so this should not happen.
12. **The owner check permanently changes the record it uses.** Step 2 locks a real Approved record to the TEST
    template, and its history lines stay forever. Use a test record, as the prompt suggests (the 50E one). If that
    record is a real certificate, change its layout back to the real template after the check (§7 step 7).

Behaviour as built (for the record):
- **Final record (Approved/Superseded), no lock:** Print → picker → the PDF is generated → `lockOnFirstFinalPrint`
  with `wf.selectedTemplate` → only when the returned lock is that template at that version does the preview open.
  Lock error → `wf.reset()` + red text. Someone else's lock → `wf.reset()` + red "just locked to …" text. Cancel on
  the missing-data warning → no PDF, no lock call. Continue with N/A → PDF, then lock.
- **Final record with a lock:** Print → read the lock → `resolveLockedTemplate` → `wf.handleTemplateSelect(resolved)`.
  No picker, no lock call. A resolve error shows in red. "Change Template" is never shown for a final record.
- **Draft / Committed / Reviewed:** exactly as before; the lock is never read or written.
- `getTemplateAtVersion(id, n)`: the version document `pdfTemplateVersions/<id>_v<n>` when it exists. Otherwise the
  live template, but only if it is still at version n. Otherwise null. An archived template still resolves.

## 7. ขั้นตอนสำหรับเจ้าของ (ทำตามลำดับนี้เท่านั้น)

**(1) Deploy rules ก่อนเสมอ**
```
firebase deploy --only firestore:rules
```
ปลอดภัยกับแอปที่ใช้งานอยู่ตอนนี้ เพราะเพิ่มเพียง 2 collection ใหม่ (`certificateLayouts`, `certificateLayoutEvents`)
และไม่ได้แก้กฎเดิมเลยแม้แต่บรรทัดเดียว

**(2) จากนั้นจึงรันโค้ดใหม่ / deploy hosting**
ถ้าทำขั้นนี้ก่อนขั้นที่ 1 ใบ certificate ที่ Approved แล้ว **จะพิมพ์ไม่ได้ทุกใบ** เพราะโค้ดใหม่ต้องอ่าน
`certificateLayouts` ก่อนพิมพ์ทุกครั้ง หน้าจอจะขึ้นข้อความสีแดงและไม่เปิดใบ certificate (ส่วน Draft ยังพิมพ์ได้ตามปกติ)

**(3) วิธีตรวจ** (ต้องเข้าระบบด้วยบัญชี Admin)

> หมายเหตุ: ตัวเลข Version ด้านล่าง **ต่างจากที่ prompt เขียนไว้ 1** เพราะการเปลี่ยนชื่อ template ที่ทำสำเนามาคือการ
> Save หนึ่งครั้ง ซึ่งนับเป็น Version ใหม่ (ดู §6 ข้อ 1) ถ้าบนจอเห็นเลขต่างจากนี้ ให้ดูว่า **ขั้นที่ 5 ต้องเป็นเลขของขั้นที่ 2
> ไปเป็นเลขถัดไป 1 ขั้น** ก็ถือว่าผ่าน
>
> ใช้ **record ทดสอบ** (เช่นใบที่ใช้ตรวจ 50E) เพราะบรรทัดประวัติ layout ที่เกิดขึ้นจะอยู่กับ record นั้นตลอดไป ลบไม่ได้

1. Settings → PDF Templates → กดทำสำเนา (Duplicate) template ของ certificate → จะได้ template ชื่อ "… Copy"
   → เปิดแก้ไข → เปลี่ยนชื่อเป็น **"TEST 50G2 - delete me"** → Save (ตอนนี้ template นี้คือ **Version 2**)
   (อย่าใช้ template Force certificate ตัวจริง เพราะเมื่อมี certificate ล็อกกับมันแล้ว ใน 50G3 จะ reset ประวัติ version ไม่ได้อีก)
2. เปิด record ทดสอบที่ **Approved** แล้ว → กด **Print Certificate** → หน้าต่างเลือก template เปิด → เลือก
   "TEST 50G2 - delete me" → ใบ certificate ขึ้น และ **ไม่มีปุ่ม "Change Template"** → ปิด
   ใต้ปุ่มต้องเห็น:
   - `Certificate layout: TEST 50G2 - delete me · Version 2` และลิงก์ **Change layout**
   - `Locked: TEST 50G2 - delete me v2 — <วันเวลาตอนนี้> by <ชื่อคุณ>`
3. กลับไปแก้ "TEST 50G2 - delete me" (เช่น ย้ายกล่องข้อความไปไกล ๆ ให้เห็นชัด) → Save (ตอนนี้คือ **Version 3**)
4. กลับมาที่ record → กด Print Certificate → **ไม่มีหน้าต่างเลือก template** และใบ certificate ต้องหน้าตา
   **เหมือนขั้นที่ 2** (กล่องข้อความ **ไม่ย้าย**)
5. กด **Change layout** → เลือก "TEST 50G2 - delete me" อีกครั้ง → กล่องยืนยันต้องเขียนว่า
   `… will use "TEST 50G2 - delete me" (Version 3) instead of "TEST 50G2 - delete me" (Version 2) …` → OK
   → ขึ้น **"Layout changed."** สีเขียว และมีบรรทัดใหม่
   `Changed from TEST 50G2 - delete me v2 to TEST 50G2 - delete me v3 — <เวลา> by <ชื่อคุณ>`
   → กด Print Certificate → คราวนี้กล่องข้อความ **ย้ายแล้ว**
6. เปิด record ที่เป็น **Draft** → กด Preview Certificate (Draft) → หน้าต่างเลือก template **ยังเปิดเหมือนเดิม**
   และ **ไม่มีบรรทัด Certificate layout**
7. (ถ้า record ทดสอบนั้นเป็นใบจริงที่จะออกให้ลูกค้า) กด Change layout → เลือก template certificate ตัวจริง → OK
   จากนั้นค่อย archive "TEST 50G2 - delete me" ได้ (ใบที่ล็อกกับ template ที่ archive แล้วยังพิมพ์ได้)
8. (ถ้ามีบัญชีที่ไม่ใช่ Admin) เข้าระบบด้วยบัญชีนั้น → เปิด record เดิม → ต้องเห็นบรรทัด Certificate layout
   แต่ **ไม่มีลิงก์ Change layout**

ยังไม่ได้ commit และยังไม่ได้ deploy อะไรเลย
