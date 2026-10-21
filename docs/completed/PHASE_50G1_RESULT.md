# Phase 50G1 — RESULT: PDF template versions and archive instead of delete

**Status: BUILT, all tests green, tsc 0. Not committed, not deployed.**
Date: 2026-10-16. Prompt: `docs/PHASE_50G1_PROMPT_PDF_TEMPLATE_VERSIONS_ARCHIVE.md`.

History of this session:
1. The first pass **stopped at the gate**: the prompt said a third `updateTemplate` argument was safe, but four
   existing builder assertions check the call with exactly two arguments (§6, finding 1).
2. Owner ruling, **Option A** (2026-10-16): *"you may change the four toHaveBeenCalledWith lines
   (PdfTemplateBuilderModal.phase48f.test.tsx:116,:138 and PdfTemplateBuilderModal.test.tsx:135,:150) to add a
   third expected argument. Then continue Phase 50G1 as written, with History in the card body."*
3. The phase was then built as written, with the deviations listed in §6.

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
277 entries at the start (many uncommitted files, as expected).

> Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Select-Object ProcessId, CommandLine | Format-List
10492  "C:\Program Files\nodejs\\node.exe" "C:\Program Files\nodejs\\node_modules\npm\bin\npx-cli.js" "-y" "@modelcontextprotocol/server-pdf" "--stdio"
6528   "node" "C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\.bin\\..\@modelcontextprotocol\server-pdf\dist\index.js" --stdio
21544  (same npx server-pdf as 10492)
8844   (same server-pdf index.js as 6528)
19960  (same npx server-pdf as 10492)
33876  (same server-pdf index.js as 6528)
6324   (same npx server-pdf as 10492)
21420  (same server-pdf index.js as 6528)
9648   (same npx server-pdf as 10492)
```
- Branch `feature/trace-ui`, one worktree: `C:/Users/seela/Desktop/LIMS-New`.
- No dev server is running. Every node process is the PDF viewer MCP server. Nothing runs from `LIMS-New-Backup`.

## 2. Test counts and tsc

| | Test files | Tests | tsc |
|---|---|---|---|
| Baseline (before any change) | 194 passed | 3452 passed | exit 0 |
| Final | **197 passed** | **3478 passed** | **exit 0** |

```
baseline:  Test Files  194 passed (194)      Tests  3452 passed (3452)
final:     Test Files  197 passed (197)      Tests  3478 passed (3478)
npx tsc --noEmit → exit 0, no output (both times)
```
Arithmetic: +3 files (the three new test files). +26 tests = 10 (service) + 5 (rules text) + 11 (screens).
3452 + 26 = 3478. No flaky rerun was needed.

The edits to the four existing assertions (Option A) add no tests; they make two existing tests stricter.
**Mutation check**: I briefly broke the selector's archived filter and the manager's archived filter, and the new
screen test failed 5 of 11. Both files were then restored from a copy (verified with grep).

## 3. Anchors (Task 1.2) and searches (Task 1.3, 1.4)

File sizes at the start match the prompt exactly: pdfTemplateService.ts 8,438; PdfTemplateManagerModal.tsx 14,130;
TemplateSelectorModal.tsx 7,940; firestore.rules 44,356; staffPdfService.ts 8,362.

| Anchor | Prompt | Found |
|---|---|---|
| collection `'pdf_templates'` | :122 | :122 ✓ |
| `documentToTemplate` / metadata | :62-91 / :85-89 | :62-91 / :85-89 ✓ |
| `templateToDocument` | :96-119 | :96-119 ✓ |
| `createTemplate`, one `setDoc` | :134-152, :150 | :134-152, :150 ✓ |
| `updateTemplate`, keys, merge setDoc | :171-201, :187-195, :200 | same ✓ |
| `duplicateTemplate` / `deleteTemplate` / `getAllTemplates` | :206-241 / :246-249 / :254-263 | same ✓ |
| `PdfTemplate`, `metadata.version` | types.ts :508-531, :525 | same ✓ |
| `pdf_templates` rules block, helpers, allow lines | :765-792, :766-778, :783 789-791 | same ✓ |
| `recorderTemplateVersions` block | :289-296 | same ✓ |
| 48G rules test (update/delete lines, four allows) | :53-63 | same ✓ |
| 50D1A test, one setDoc, key for key | :230-234 | :230-240 ✓ |
| Manager 48F "Show" options | :72-79 | :74-81 ✓ |
| Manager 48G button counts | :72-144 | :72-149 ✓ (also :114-121 "no footer", §6 finding 2) |
| Manager/selector mocks, `getAllTemplates` only | 48f :13-16, 48g :24-27 | same ✓ |
| Builder tests read `calls[0][1]` | 48d :94, 48e :133 | :94, :133 ✓, **but see §6, finding 1** |
| fakeFirestore `runTransaction` / `getDocs` | :238 / :102-103 | same ✓ |
| Builder: update / create / `currentUser` | :335 / :337 / :68 | same ✓ |
| Manager: canDelete, filter, load, handleDelete, confirm, delete call, Delete button | :32, :37-43, :57, :87-97, :88, :91, :271 | :32, :39-43, :57, :87-98, :88, :91, :271 ✓ |
| Selector: load, scope filter | :48, :57-60 | same ✓ |
| `getStaffTemplates` | :192-199 | same ✓ |
| Rename page: list, update, currentUser | :706-707, :746, :511 | same ✓ |
| `TemplateBasedPdfPreviewModal` getTemplate | :172 | same ✓ |
| `currentUser: User` | AuthContext.tsx :18 | same ✓ |
| Name pattern | VoidedRecordsPage.tsx :62 | same ✓ |

**Task 1.3**: `'pdf_templates'` in src/ and scripts/: only `pdfTemplateService.ts:122` and
`scripts/createDirectionTestPdfTemplate.ts:46` (the admin script, which writes one new document), plus test files.
The `pdfTemplateService` method calls outside tests are:
```
PdfTemplateBuilderModal.tsx:172 getTemplate, :335 updateTemplate, :337 createTemplate, :346 getTemplate
PdfTemplateManagerModal.tsx:57 getAllTemplates, :78 duplicateTemplate, :91 deleteTemplate
TemplateBasedPdfPreviewModal.tsx:172 getTemplate
TemplateSelectorModal.tsx:48 getAllTemplates
RecorderTemplateBuilderPage.tsx:706-707 getAllTemplates, :746 updateTemplate
staffPdfService.ts:193 getAllTemplates
```
No other code writes `pdf_templates`. **Passes.** (`functions/src`: no hits.)

**Task 1.4**: before the change, `pdfTemplateVersions` and `pdfTemplateArchive` appeared nowhere in src/, scripts/,
firestore.rules or firestore.indexes.json. **Passes.**

## 4. Diffs: my hunks only

These eight files already had uncommitted changes from earlier phases (all of them except staffPdfService.ts):
pdfTemplateService.ts, types.ts, firestore.rules, PdfTemplateBuilderModal.tsx, RecorderTemplateBuilderPage.tsx,
PdfTemplateManagerModal.tsx, TemplateSelectorModal.tsx, and the two builder test files. I copied each one at the
start of the session and diffed against those copies, so the diff below holds **only this phase's hunks**. All
files are LF (0 CR bytes before and after).

The new files are shown in full in the repository: `src/components/PdfTemplateHistoryModal.tsx`,
`src/services/__tests__/phase50g1PdfTemplateVersions.test.ts`,
`src/services/__tests__/firestoreRulesPdfTemplateVersions.phase50g1.test.ts`,
`src/components/__tests__/phase50g1PdfTemplateArchive.test.tsx`.

```diff
--- a/src/services/pdfTemplateService.ts
+++ b/src/services/pdfTemplateService.ts
@@ -14,11 +14,44 @@
   orderBy,
   where,
   Timestamp,
+  runTransaction,
   type DocumentData,
   type DocumentSnapshot,
 } from 'firebase/firestore';
 import { db } from './firebase';
-import type { PdfTemplate } from '../modules/pdf-template-builder/types';
+import type {
+  PdfTemplate,
+  PdfTemplateActor,
+  PdfTemplateVersion,
+  PdfTemplateVersionContent,
+} from '../modules/pdf-template-builder/types';
+
+const VERSIONS_COLLECTION = 'pdfTemplateVersions';
+const ARCHIVE_COLLECTION = 'pdfTemplateArchive';
+
+/** The fields a version keeps — each only when the document has it. */
+const VERSION_CONTENT_KEYS = [
+  'name',
+  'description',
+  'scope',
+  'pageSize',
+  'orientation',
+  'pagePattern',
+  'backgroundPdf',
+  'elements',
+  'pages',
+] as const;
+
+const versionContentOf = (data: DocumentData): PdfTemplateVersionContent => {
+  const content: Record<string, unknown> = {};
+  for (const key of VERSION_CONTENT_KEYS) {
+    if (data[key] !== undefined) content[key] = data[key];
+  }
+  return content as PdfTemplateVersionContent;
+};
+
+const toIsoOrEmpty = (value: any): string =>
+  value && typeof value.toDate === 'function' ? value.toDate().toISOString() : '';
 
 const withPaginationDefaults = (element: any) => {
   if (!element || typeof element !== 'object') return element;
@@ -86,6 +119,8 @@
       author: data.author,
       createdAt: data.createdAt?.toDate()?.toISOString(),
       updatedAt: data.updatedAt?.toDate()?.toISOString(),
+      // A template saved before version history (no currentVersion) is version 1.
+      version: data.currentVersion ?? 1,
     },
   };
 };
@@ -166,19 +201,64 @@
   }
 
   /**
-   * Update an existing template
+   * Update an existing template. Every update is a new version (Phase 50G1): in one
+   * transaction it writes version n+1 to pdfTemplateVersions and sets the template's
+   * currentVersion to n+1. A template saved before version history first gets its
+   * stored content written as version 1 (recordedLater). Versions are never changed.
    */
   async updateTemplate(
     templateId: string,
-    updates: Partial<Omit<PdfTemplate, 'id' | 'metadata'>>
+    updates: Partial<Omit<PdfTemplate, 'id' | 'metadata'>>,
+    savedBy?: PdfTemplateActor
   ): Promise<void> {
     const templateRef = doc(db, this.collectionName, templateId);
-    const existing = await this.getTemplate(templateId);
+    await runTransaction(db, async (transaction) => {
+      const existing = await transaction.get(templateRef);
+      if (!existing.exists()) {
+        throw new Error(`Template ${templateId} not found`);
+      }
+      const stored = existing.data() as DocumentData;
+      const updateData = this.updateDataFor(updates);
 
-    if (!existing) {
-      throw new Error(`Template ${templateId} not found`);
-    }
+      const current: number = stored.currentVersion ?? 1;
+      if (stored.currentVersion === undefined) {
+        transaction.set(
+          this.versionRef(templateId, 1),
+          removeUndefined({
+            templateId,
+            version: 1,
+            content: versionContentOf(stored),
+            savedByUid: stored.author ?? '',
+            savedByName: '',
+            savedAt: toIsoOrEmpty(stored.updatedAt ?? stored.createdAt),
+            recordedLater: true,
+          })
+        );
+      }
+      const next = current + 1;
+      transaction.set(
+        this.versionRef(templateId, next),
+        removeUndefined({
+          templateId,
+          version: next,
+          content: versionContentOf({ ...stored, ...updateData }),
+          savedByUid: savedBy?.uid ?? '',
+          savedByName: savedBy?.name ?? '',
+          savedAt: new Date().toISOString(),
+        })
+      );
+      // update() replaces each listed top-level field, as the earlier setDoc merge did
+      // (none of these fields is a map).
+      transaction.update(templateRef, { ...updateData, currentVersion: next });
+    });
+  }
+
+  private versionRef(templateId: string, version: number) {
+    return doc(db, VERSIONS_COLLECTION, `${templateId}_v${version}`);
+  }
 
+  /** The template-document fields an update writes: updatedAt plus the defined updates. */
+  private updateDataFor(updates: Partial<Omit<PdfTemplate, 'id' | 'metadata'>>): DocumentData {
     const updateData: DocumentData = {
       updatedAt: Timestamp.now(),
     };
@@ -195,9 +275,34 @@
     if (updates.pages !== undefined) updateData.pages = updates.pages;
 
     // Remove any undefined values recursively before saving
-    const cleanData = removeUndefined(updateData);
+    return removeUndefined(updateData);
+  }
+
+  /** All saved versions of a template, newest first (sorted here: no extra Firestore index). */
+  async getVersions(templateId: string): Promise<PdfTemplateVersion[]> {
+    const q = query(collection(db, VERSIONS_COLLECTION), where('templateId', '==', templateId));
+    const snapshot = await getDocs(q);
+    return snapshot.docs
+      .map((d) => ({ ...(d.data() as Omit<PdfTemplateVersion, 'id'>), id: d.id }))
+      .sort((a, b) => b.version - a.version);
+  }
+
+  /** Archive instead of delete (Phase 50G1): the template and its versions are not touched. */
+  async archiveTemplate(templateId: string, by: PdfTemplateActor): Promise<void> {
+    await this.setArchived(templateId, true, by);
+  }
+
+  async restoreTemplate(templateId: string, by: PdfTemplateActor): Promise<void> {
+    await this.setArchived(templateId, false, by);
+  }
 
-    await setDoc(templateRef, cleanData, { merge: true });
+  private async setArchived(templateId: string, archived: boolean, by: PdfTemplateActor): Promise<void> {
+    await setDoc(doc(db, ARCHIVE_COLLECTION, templateId), {
+      archived,
+      changedByUid: by.uid,
+      changedByName: by.name,
+      changedAt: new Date().toISOString(),
+    });
   }
 
   /**
@@ -249,7 +354,7 @@
   }
 
   /**
-   * Get all templates
+   * Get all templates, archived ones included (each with `archived` set); callers filter.
    */
   async getAllTemplates(): Promise<PdfTemplate[]> {
     await this.ensureBuiltInTemplates();
@@ -258,8 +363,14 @@
       orderBy('updatedAt', 'desc')
     );
 
-    const snapshot = await getDocs(q);
-    return snapshot.docs.map(documentToTemplate);
+    const [snapshot, archiveSnapshot] = await Promise.all([
+      getDocs(q),
+      getDocs(query(collection(db, ARCHIVE_COLLECTION))),
+    ]);
+    const archivedIds = new Set(
+      archiveSnapshot.docs.filter((d) => d.data().archived === true).map((d) => d.id)
+    );
+    return snapshot.docs.map((d) => ({ ...documentToTemplate(d), archived: archivedIds.has(d.id) }));
   }
 
   /**
--- a/src/modules/pdf-template-builder/types.ts
+++ b/src/modules/pdf-template-builder/types.ts
@@ -3,6 +3,8 @@
  * Data models for the PDF template builder (replaces old PDF settings)
  */
 
+import type { User } from '../../types';
+
 /**
  * PDF element types
  */
@@ -528,9 +530,57 @@
   gridEnabled?: boolean;
   gridSize?: number; // Grid spacing in pixels
   snapToGrid?: boolean;
+  /** Archived (Phase 50G1): hidden from print pickers. Filled by getAllTemplates only. */
+  archived?: boolean;
+}
+
+/** The template fields a saved version keeps (Phase 50G1). */
+export type PdfTemplateVersionContent = Partial<
+  Pick<
+    PdfTemplate,
+    'name' | 'description' | 'scope' | 'pageSize' | 'orientation' | 'pagePattern' | 'backgroundPdf' | 'elements' | 'pages'
+  >
+>;
+
+/**
+ * One saved version of a PDF template (Phase 50G1). Written once, never changed:
+ * collection `pdfTemplateVersions`, id `<templateId>_v<version>`.
+ */
+export interface PdfTemplateVersion {
+  id: string;
+  templateId: string;
+  version: number;
+  content: PdfTemplateVersionContent;
+  savedByUid: string;
+  /** '' when the version was saved before version history existed. */
+  savedByName: string;
+  /** ISO time. */
+  savedAt: string;
+  /** True for a version 1 written at the first versioned save, from the content stored before it. */
+  recordedLater?: boolean;
+}
+
+/** Who saved a version, or archived / restored a template (Phase 50G1). */
+export interface PdfTemplateActor {
+  uid: string;
+  name: string;
 }
 
 /**
+ * The actor for the signed-in app user. Name order as VoidedRecordsPage:62; a missing
+ * first/last name is skipped rather than printed as "undefined".
+ * Lives here, not in pdfTemplateService, because screen tests mock that service whole.
+ */
+export const pdfTemplateActorOf = (user: User): PdfTemplateActor => ({
+  uid: user.uid,
+  name:
+    user.displayName ||
+    [user.firstName, user.lastName].filter(Boolean).join(' ').trim() ||
+    user.email ||
+    user.uid,
+});
+
+/**
  * PDF page (for multi-page support)
  */
 export interface PdfPage {
--- a/firestore.rules
+++ b/firestore.rules
@@ -791,6 +791,51 @@
       allow delete: if request.auth != null && callerHasPermission('pdfTemplates.delete');
     }
 
+    // PDF template versions (Phase 50G1) - one document per Save, id <templateId>_v<n>;
+    // written once with the template update, never changed or deleted.
+    match /pdfTemplateVersions/{versionId} {
+      function callerRole() {
+        return get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role;
+      }
+      // Fails CLOSED (ADR-005, Phase 5d): a missing role document grants
+      // NOTHING, for every role including admin. Deleting roles/{role} must
+      // revoke access, not grant it — the opposite of the client's
+      // graceful-degradation fallback in roleService.ts, which is fine for
+      // UI but wrong for the last line of defence.
+      function callerHasPermission(action) {
+        let role = callerRole();
+        return exists(/databases/$(database)/documents/roles/$(role)) &&
+          action in get(/databases/$(database)/documents/roles/$(role)).data.permissions;
+      }
+
+      allow read: if request.auth != null;
+      allow create: if request.auth != null && callerHasPermission('pdfTemplates.edit');
+      allow update: if false;
+      allow delete: if false;
+    }
+
+    // PDF template archive (Phase 50G1) - one document per template id; Delete in the
+    // manager archives instead of deleting, Restore un-archives.
+    match /pdfTemplateArchive/{templateId} {
+      function callerRole() {
+        return get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role;
+      }
+      // Fails CLOSED (ADR-005, Phase 5d): a missing role document grants
+      // NOTHING, for every role including admin. Deleting roles/{role} must
+      // revoke access, not grant it — the opposite of the client's
+      // graceful-degradation fallback in roleService.ts, which is fine for
+      // UI but wrong for the last line of defence.
+      function callerHasPermission(action) {
+        let role = callerRole();
+        return exists(/databases/$(database)/documents/roles/$(role)) &&
+          action in get(/databases/$(database)/documents/roles/$(role)).data.permissions;
+      }
+
+      allow read: if request.auth != null;
+      allow create, update: if request.auth != null && callerHasPermission('pdfTemplates.delete');
+      allow delete: if false;
+    }
+
     // Spreadsheet Templates collection - stores TREB-based reusable templates
     // Any authenticated user can read (so they can apply shared templates).
     // Users can create/update/delete their own templates; admins can manage any.
--- a/src/components/PdfTemplateBuilderModal.tsx
+++ b/src/components/PdfTemplateBuilderModal.tsx
@@ -17,6 +17,7 @@
 } from '../modules/pdf-template-builder/groups';
 import type { ComponentDefinition } from '../modules/pdf-template-builder/components/sections/types';
 import { pdfTemplateService } from '../services/pdfTemplateService';
+import { pdfTemplateActorOf } from '../modules/pdf-template-builder/types';
 import { useAuth } from '../contexts/AuthContext';
 import { useUndoRedo } from '../modules/pdf-template-builder/hooks/useUndoRedo';
 import { useClipboard } from '../modules/pdf-template-builder/hooks/useClipboard';
@@ -332,7 +333,12 @@
       const existingId = savedTemplateIdRef.current;
       let stored = snapshot;
       if (existingId) {
-        await pdfTemplateService.updateTemplate(existingId, snapshot);
+        // Every Save is a new version, recorded with who saved it (Phase 50G1).
+        await pdfTemplateService.updateTemplate(
+          existingId,
+          snapshot,
+          currentUser ? pdfTemplateActorOf(currentUser) : undefined
+        );
       } else {
         const id = await pdfTemplateService.createTemplate({
           ...snapshot,
--- a/src/pages/RecorderTemplateBuilderPage.tsx
+++ b/src/pages/RecorderTemplateBuilderPage.tsx
@@ -40,6 +40,7 @@
 import { buildRowFormulaVariables, buildSummaryFormulaVariables } from '../services/formulaVariableList';
 import { TestDataRecordPreview } from '../modules/recorder/components/TestDataRecordPreview';
 import { pdfTemplateService } from '../services/pdfTemplateService';
+import { pdfTemplateActorOf } from '../modules/pdf-template-builder/types';
 import {
   applyRenameToPdfLayout,
   findPdfLayoutImpacts,
@@ -743,7 +744,11 @@
       const layout = renameLayouts.find((l) => l.id === impact.layoutId);
       if (!layout) continue;
       try {
-        await pdfTemplateService.updateTemplate(impact.layoutId, applyRenameToPdfLayout(layout, plan.resolved));
+        await pdfTemplateService.updateTemplate(
+          impact.layoutId,
+          applyRenameToPdfLayout(layout, plan.resolved),
+          currentUser ? pdfTemplateActorOf(currentUser) : undefined
+        );
         written += 1;
       } catch (e: any) {
         // Named, never swallowed — and the rest of the rename still applies.
--- a/src/components/PdfTemplateManagerModal.tsx
+++ b/src/components/PdfTemplateManagerModal.tsx
@@ -8,12 +8,28 @@
 import { PdfTemplateBuilderModal } from './PdfTemplateBuilderModal';
 import { useToast } from '../hooks/useToast';
 import { usePermissions } from '../contexts/PermissionContext';
-import type { PdfTemplate } from '../modules/pdf-template-builder/types';
+import { useAuth } from '../contexts/AuthContext';
+import { PdfTemplateHistoryModal } from './PdfTemplateHistoryModal';
+import { pdfTemplateActorOf, type PdfTemplate } from '../modules/pdf-template-builder/types';
+import type { User } from '../types';
 import { TEMPLATE_MODULES, isAssigned, moduleLabel } from '../modules/pdf-template-builder/templateModules';
 
 /** "Show:" filter value: 'all', one module's scope, or 'unassigned'. */
 type ModuleFilter = 'all' | 'unassigned' | (typeof TEMPLATE_MODULES)[number]['value'];
 
+/**
+ * The signed-in user, or null outside an AuthProvider. useAuth() always runs (same hook
+ * order every render); only its "no provider" throw is caught — the 48F/48G manager
+ * tests render this modal without one.
+ */
+function useOptionalCurrentUser(): User | null {
+  try {
+    return useAuth().currentUser;
+  } catch {
+    return null;
+  }
+}
+
 export interface PdfTemplateManagerModalProps {
   isOpen: boolean;
   onClose: () => void;
@@ -35,8 +51,13 @@
   const [showBuilder, setShowBuilder] = useState(false);
   const [editingTemplateId, setEditingTemplateId] = useState<string | undefined>();
   const [moduleFilter, setModuleFilter] = useState<ModuleFilter>('all');
+  // Phase 50G1: Delete archives; this view lists only the archived templates.
+  const [showArchived, setShowArchived] = useState(false);
+  const [historyTemplate, setHistoryTemplate] = useState<PdfTemplate | null>(null);
+  const currentUser = useOptionalCurrentUser();
 
   const visibleTemplates = templates.filter((t) => {
+    if (!!t.archived !== showArchived) return false;
     if (moduleFilter === 'all') return true;
     if (moduleFilter === 'unassigned') return !isAssigned(t);
     return t.scope === moduleFilter;
@@ -84,16 +105,37 @@
     }
   };
 
+  // "Delete" archives (Phase 50G1): nothing is deleted, and Restore brings it back.
   const handleDelete = async (templateId: string) => {
-    if (!confirm('Are you sure you want to delete this template?')) return;
+    if (!confirm("Archive this template? It will no longer be offered for printing. Certificates and forms already printed are not affected. You can restore it from 'Show archived templates'.")) return;
+    if (!currentUser) {
+      showError('Failed to archive template: not signed in');
+      return;
+    }
 
     try {
-      await pdfTemplateService.deleteTemplate(templateId);
+      await pdfTemplateService.archiveTemplate(templateId, pdfTemplateActorOf(currentUser));
       await loadTemplates();
-      success('Template deleted successfully');
+      success('Template archived');
     } catch (error) {
-      console.error('Failed to delete template:', error);
-      showError('Failed to delete template');
+      console.error('Failed to archive template:', error);
+      showError('Failed to archive template');
+    }
+  };
+
+  const handleRestore = async (templateId: string) => {
+    if (!currentUser) {
+      showError('Failed to restore template: not signed in');
+      return;
+    }
+
+    try {
+      await pdfTemplateService.restoreTemplate(templateId, pdfTemplateActorOf(currentUser));
+      await loadTemplates();
+      success('Template restored');
+    } catch (error) {
+      console.error('Failed to restore template:', error);
+      showError('Failed to restore template');
     }
   };
 
@@ -175,6 +217,7 @@
               </div>
             ) : (
               <>
+              <div className="flex items-center gap-6">
               <label className="flex items-center gap-2 mb-4 text-sm text-gray-600">
                 Show:
                 <select
@@ -189,6 +232,18 @@
                   <option value="unassigned">Not assigned</option>
                 </select>
               </label>
+              <label className="flex items-center gap-2 mb-4 text-sm text-gray-600">
+                <input
+                  type="checkbox"
+                  checked={showArchived}
+                  onChange={(e) => setShowArchived(e.target.checked)}
+                />
+                Show archived templates
+              </label>
+              </div>
+              {showArchived && visibleTemplates.length === 0 && (
+                <p className="text-sm text-gray-500 mb-4">No archived templates</p>
+              )}
               <div 
                 className="grid gap-4"
                 style={{
@@ -242,10 +297,32 @@
                             Updated {updatedDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                           </p>
                         )}
+                        {/* History: every card, every role that can open the manager. In the
+                            body, not the footer — a role with no action keeps no footer. */}
+                        <button
+                          onClick={() => setHistoryTemplate(template)}
+                          title="Template history"
+                          className="self-start mt-auto text-xs text-gray-500 hover:text-primary-600 underline"
+                        >
+                          History
+                        </button>
                       </div>
 
+                      {/* Archived card: Restore only (needs the Delete permission) */}
+                      {template.archived && canDelete && (
+                      <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-end gap-1" style={{ borderTopColor: '#E5E7EB' }}>
+                        <button
+                          onClick={() => template.id && handleRestore(template.id)}
+                          title="Restore template"
+                          className="px-2 py-1 rounded-lg text-sm text-gray-600 hover:text-primary-600 hover:bg-primary-50 transition-colors"
+                        >
+                          Restore
+                        </button>
+                      </div>
+                      )}
+
                       {/* Footer with Actions: only the ones the role grants; none → no footer */}
-                      {(canEdit || (canDuplicate && canCreate) || canDelete) && (
+                      {!template.archived && (canEdit || (canDuplicate && canCreate) || canDelete) && (
                       <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-end gap-1" style={{ borderTopColor: '#E5E7EB' }}>
                         {canEdit && (
                         <button
@@ -288,6 +365,10 @@
         </div>
       </div>
 
+      {historyTemplate && (
+        <PdfTemplateHistoryModal template={historyTemplate} onClose={() => setHistoryTemplate(null)} />
+      )}
+
       {/* Template Builder Modal */}
       {showBuilder && (
         <PdfTemplateBuilderModal
--- a/src/components/TemplateSelectorModal.tsx
+++ b/src/components/TemplateSelectorModal.tsx
@@ -54,10 +54,13 @@
     }
   };
 
+  // An archived template is never offered for printing (Phase 50G1)
+  const activeTemplates = templates.filter(t => !t.archived);
+
   // Filter by scope: show templates whose scope matches OR is 'global' (or no scope set = legacy global)
   const scopeFiltered = scope
-    ? templates.filter(t => !t.scope || t.scope === 'global' || t.scope === scope)
-    : templates;
+    ? activeTemplates.filter(t => !t.scope || t.scope === 'global' || t.scope === scope)
+    : activeTemplates;
 
   const filteredTemplates = scopeFiltered.filter(t =>
     t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
--- a/src/services/staffPdfService.ts
+++ b/src/services/staffPdfService.ts
@@ -190,7 +190,8 @@
 
   /** Fetch templates tagged for staff scope (or all templates if none are tagged). */
   async getStaffTemplates(): Promise<PdfTemplate[]> {
-    const all = await pdfTemplateService.getAllTemplates();
+    // An archived template is never offered for printing (Phase 50G1)
+    const all = (await pdfTemplateService.getAllTemplates()).filter((t) => !t.archived);
     // Prefer templates explicitly scoped to 'staff', fall back to global/unscoped
     const staff = all.filter((t) => t.scope === 'staff');
     if (staff.length > 0) return staff;
--- a/src/components/__tests__/PdfTemplateBuilderModal.test.tsx
+++ b/src/components/__tests__/PdfTemplateBuilderModal.test.tsx
@@ -132,7 +132,7 @@
     fireEvent.change(nameInput(), { target: { value: 'New one v2' } });
     fireEvent.click(saveButton());
     await waitFor(() => expect(mocks.updateTemplate).toHaveBeenCalledTimes(1));
-    expect(mocks.updateTemplate).toHaveBeenCalledWith('new1', expect.objectContaining({ name: 'New one v2' }));
+    expect(mocks.updateTemplate).toHaveBeenCalledWith('new1', expect.objectContaining({ name: 'New one v2' }), expect.objectContaining({ uid: 'u1' }));
     expect(mocks.createTemplate).toHaveBeenCalledTimes(1);
     await waitFor(() => expect(saveButton().disabled).toBe(false));
 
@@ -147,7 +147,7 @@
     await openExisting();
     fireEvent.change(nameInput(), { target: { value: 'Renamed' } });
     fireEvent.click(saveButton());
-    await waitFor(() => expect(mocks.updateTemplate).toHaveBeenCalledWith('t1', expect.objectContaining({ name: 'Renamed' })));
+    await waitFor(() => expect(mocks.updateTemplate).toHaveBeenCalledWith('t1', expect.objectContaining({ name: 'Renamed' }), expect.objectContaining({ uid: 'u1' })));
     await waitFor(() => expect(undoButton().disabled).toBe(true));
     expect(nameInput().value).toBe('Renamed');
   });
--- a/src/components/__tests__/PdfTemplateBuilderModal.phase48f.test.tsx
+++ b/src/components/__tests__/PdfTemplateBuilderModal.phase48f.test.tsx
@@ -113,7 +113,7 @@
 
     fireEvent.click(saveButton());
     await waitFor(() => expect(mocks.updateTemplate).toHaveBeenCalledTimes(1));
-    expect(mocks.updateTemplate).toHaveBeenCalledWith('t1', expect.objectContaining({ scope: 'jobs' }));
+    expect(mocks.updateTemplate).toHaveBeenCalledWith('t1', expect.objectContaining({ scope: 'jobs' }), expect.objectContaining({ uid: 'u1' }));
   });
 
   it('one undo restores the previous value', async () => {
@@ -135,7 +135,7 @@
     fireEvent.change(usedFor(), { target: { value: '' } });
     fireEvent.click(saveButton());
     await waitFor(() => expect(mocks.updateTemplate).toHaveBeenCalledTimes(1));
-    expect(mocks.updateTemplate).toHaveBeenCalledWith('t1', expect.objectContaining({ scope: 'global' }));
+    expect(mocks.updateTemplate).toHaveBeenCalledWith('t1', expect.objectContaining({ scope: 'global' }), expect.objectContaining({ uid: 'u1' }));
   });
 
   // Owner decision (2026-10-07): a new template always starts "Not assigned", even when
```

## 5. Files created or changed

Changed (production): `src/services/pdfTemplateService.ts`, `src/modules/pdf-template-builder/types.ts`,
`firestore.rules`, `src/components/PdfTemplateBuilderModal.tsx`, `src/pages/RecorderTemplateBuilderPage.tsx`,
`src/components/PdfTemplateManagerModal.tsx`, `src/components/TemplateSelectorModal.tsx`,
`src/services/staffPdfService.ts`.
Created: `src/components/PdfTemplateHistoryModal.tsx`, the three new test files, this RESULT file.

**Beyond the prompt's list (owner Option A):** `src/components/__tests__/PdfTemplateBuilderModal.test.tsx`
(:135, :150) and `src/components/__tests__/PdfTemplateBuilderModal.phase48f.test.tsx` (:116, :138). Exactly those
four lines, each gaining `expect.objectContaining({ uid: 'u1' })` as a third expected argument. No other existing test was changed.

`git status --short`, compared with the session start, gained exactly these entries:
` M src/services/staffPdfService.ts` and `??` for the five new files. The other changed files were already ` M`.

Not touched (as required): the `pdf_templates` rules block, `createTemplate`'s document, `deleteTemplate` (kept,
now with no caller), `TemplateBasedPdfPreviewModal`, the rename dialog's list, every renderer and print path,
roles and permissions. No dependency and no Firestore index was added. Nothing from 50G2 was built.

## 6. What in the prompt proved wrong, and decisions taken

1. **(STOP, resolved by Option A)** "adding a third argument is safe" was wrong. `toHaveBeenCalledWith(id,
   objectContaining)` compares the whole argument list. I checked this in a scratch test with the project's own
   vitest 3.2.7 (3 actual vs 2 expected args → fails; 2 vs 2 → passes).
2. **History cannot go in the card footer.** `PdfTemplateManagerModal.phase48g.test.tsx:114-121` requires zero
   `.border-t` elements for a view + duplicate role. History is a small "History" link in the card body (owner:
   "with History in the card body"). Archived cards get a footer only for Restore, so only with the Delete permission.
3. **The manager tests render without an AuthProvider** (48F, 48G), so a plain `useAuth()` in the manager would
   throw "useAuth must be used within an AuthProvider". The manager uses a local `useOptionalCurrentUser()`: it
   always calls `useAuth()`, so hook order is unchanged, and it catches only that throw. If there is no user, Archive
   and Restore show an error toast and write nothing; they never record an empty "who".
4. **`pdfTemplateActorOf` (the name helper) cannot live in pdfTemplateService.** Every builder test mocks that
   module whole, and vitest throws when code reads an export that the mock factory does not define. The helper is in
   `pdf-template-builder/types.ts`, which already holds runtime exports and which no test mocks.
5. **The name pattern prints "undefined undefined"** when a user record lacks firstName/lastName (the builder
   tests' user `{ uid: 'u1', role: 'admin' }` is like that). The helper keeps the same order (displayName → first +
   last → email → uid) but skips missing parts: `[firstName, lastName].filter(Boolean).join(' ')`.
6. **The template update is `transaction.update`, not `setDoc(..., { merge: true })`.** Inside a transaction this is
   the natural write. The fake's `transaction.set` ignores `merge`. The result is the same: every written field is
   top-level, and none is a map (`elements`/`pages` are arrays, which merge also replaces whole).
7. **The archived view also applies the "Show" filter** (the prompt named the filter only for the normal list).
   If nothing matches, the view says "No archived templates".
8. **Deploy order risk is wider than the prompt says.** `getAllTemplates` now also reads `pdfTemplateArchive`.
   If the new code goes live before the rules, that read is denied by default, and **every template list fails**:
   the manager, the Print picker, the Staff list and the Rename dialog. Save fails too. Rules first is therefore
   required, not just advised (see §7).

Behaviour as built (for the record):
- `createTemplate` is unchanged (one `setDoc`, same keys; 50D1A key-for-key test passes). A template without
  `currentVersion` loads with `metadata.version = 1`.
- `updateTemplate(id, updates, savedBy?)` runs one transaction. It reads the template; if it is missing it throws
  "Template <id> not found" and writes nothing. If `currentVersion` is missing it also writes `_v1` = the stored
  content (`savedByUid` = stored author or '', `savedByName` '', `savedAt` = stored updatedAt or createdAt,
  `recordedLater: true`). It then writes `_v<n+1>` = stored content merged with the defined updates, plus who and
  now, and updates the template with the same fields as before plus `currentVersion: n+1`.
- `getVersions` uses a single-field `where('templateId', '==', …)` and sorts in code, so no index is needed.
- Archive and Restore write only `pdfTemplateArchive/<templateId>` `{ archived, changedByUid, changedByName,
  changedAt (ISO) }`. `getTemplate` still loads an archived template, so a Job linked to one still prints.

## 7. ขั้นตอนสำหรับเจ้าของ (ทำตามลำดับนี้เท่านั้น)

**(1) Deploy rules ก่อนเสมอ**
```
firebase deploy --only firestore:rules
```
ปลอดภัยกับแอปที่ใช้งานอยู่ตอนนี้ เพราะเพิ่มเพียง 2 collection ใหม่ (`pdfTemplateVersions`, `pdfTemplateArchive`)
ไม่ได้แก้กฎเดิมแม้แต่บรรทัดเดียว

**(2) จากนั้นจึงรันโค้ดใหม่ / deploy hosting**
ถ้าทำขั้นนี้ก่อนขั้นที่ 1 จะเสียหายมากกว่าที่ prompt เขียนไว้ คือไม่ใช่แค่ปุ่ม Save ล้ม แต่ **รายการ template
ทุกที่จะโหลดไม่ขึ้น** (หน้า PDF Templates, หน้าต่างเลือก template ตอนพิมพ์, รายการของ Staff, หน้าต่าง Rename ID)
เพราะโค้ดใหม่ต้องอ่าน `pdfTemplateArchive` ทุกครั้งที่โหลดรายการ

**(3) วิธีตรวจ**
1. Settings → PDF Templates → เปิดแก้ไข template หนึ่งอัน → แก้อะไรเล็กน้อย → Save → แก้อีกนิด → Save อีกครั้ง
2. ปิดหน้าแก้ไข → กด "History" บนการ์ดของ template นั้น ต้องเห็น 3 บรรทัด เรียงใหม่สุดก่อน:
   - `Version 3 · <ชื่อของคุณ> · วว/ดด/ปปปป ชช:นน`
   - `Version 2 · <ชื่อของคุณ> · …`
   - `Version 1 · saved before version history · <เวลาที่ template ถูกบันทึกครั้งล่าสุดก่อนหน้านี้>`
3. กดปุ่มถังขยะ (Delete) บนการ์ด → ข้อความยืนยันต้องขึ้นต้นว่า "Archive this template?" → OK → ขึ้น "Template archived"
   → การ์ดหายจากรายการปกติ
4. ไปที่ Job → พิมพ์ → template นั้นต้อง **ไม่อยู่** ในรายการให้เลือก
5. กลับมาที่ PDF Templates → ติ๊ก "Show archived templates" → ต้องเห็นเฉพาะ template ที่ archive ไว้ พร้อมปุ่ม
   "Restore" และ "History" (ไม่มีปุ่มแก้ไข/ทำสำเนา/ลบ)
6. กด Restore → ขึ้น "Template restored" → เอาติ๊กออก → template กลับมาในรายการปกติ และกลับมาในหน้าต่างเลือกตอนพิมพ์

หมายเหตุ: ปุ่ม Archive/Restore ใช้สิทธิ์ `pdfTemplates.delete` เดิม; ปุ่ม History เห็นได้ทุกคนที่เปิดหน้า PDF Templates ได้
ยังไม่ได้ commit และยังไม่ได้ deploy อะไรเลย
