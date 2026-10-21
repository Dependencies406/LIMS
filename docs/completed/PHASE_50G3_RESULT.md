# Phase 50G3 — RESULT: Admin resets a PDF template's versions

Built 2026-10-18 in `C:\Users\seela\Desktop\LIMS-New`, branch `feature/trace-ui`. **Not committed, not pushed, not deployed.**

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

```
git branch            → * feature/trace-ui   (others: feature/analysis-module, feature/calculation-trace,
                         feature/ci-test-gate, feature/data-recorder, master,
                         recovery-before-20251128-113145, recovery/20251128-115142)
git worktree list     → C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]   (one worktree only)
git status --short    → 290 lines at start (the usual dirty tree, uncommitted phases 48A–50G2)
node.exe processes    → 16504  "C:\Program Files\nodejs\node.exe" "...\npm\bin\npx-cli.js" -y @modelcontextprotocol/server-pdf --stdio
                        22836  "node" "C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\@modelcontextprotocol\server-pdf\dist\index.js" --stdio
                        23184  (same as 16504)
                        4004   (same as 22836)
```
No dev server is running (nothing on Vite), and nothing runs from `LIMS-New-Backup` (the folder exists inside the
project, but no process uses it). All edits went to `C:\Users\seela\Desktop\LIMS-New` on `feature/trace-ui`.

## 2. Tests and tsc

| | Test files | Tests | tsc |
|---|---|---|---|
| Before (baseline) | 200 passed | 3519 passed | 0 errors |
| After | 202 passed | 3538 passed | 0 errors |

+2 files, +19 tests (11 service, 8 screen). No existing test failed. The only existing test change is the two lines
D5 approved. After the full run, one doc-comment line in `types.ts` was re-wrapped and tsc was re-run (0 errors).

## 3. Task 1 findings

### 1.1 Baseline
200 files / 3519 tests, tsc exit 0, the same as the prompt.

### 1.2 Anchors, checked by content (sizes in bytes before this phase)
| Anchor | Prompt says | Found |
|---|---|---|
| `pdfTemplateService.ts` size | 14,001 | 14,001 ✓ |
| `VERSIONS_COLLECTION` | :29 | :29 ✓ |
| `versionContentOf` | :45-51 | :45-51 ✓ |
| `getTemplateAtVersion` | :217-225 | :217-225 ✓ |
| `updateTemplate` / `?? 1` / recordedLater `_v1` | :233-278 / :247 / :248-261 | same ✓ |
| `versionRef` | :280-282 | :280-282 ✓ |
| `getVersions` (single `where`, sorted in code) | :306-312 | :306-312 ✓ |
| `certificateLayoutService.ts` size | 6,650 | 6,650 ✓ |
| lock event / change event / import of pdfTemplateService | :86-97 / :134-148 / :18 | same ✓ (lock event 86-95, its two sets 96-97) |
| `firestore.rules` size | 48,508 | 48,508 ✓ |
| versions `match` / `callerRole()` / allow lines / update / delete | :823 / :824 / :838-841 / :840 / :841 | same ✓ |
| versions block comment | **:820-821** | **:821-822** (line 820 is blank) ✗ |
| `certificateLayoutEvents` read signed-in | :488 area | :488 ✓ |
| `PdfTemplateHistoryModal.tsx` size / `lineFor` / list | 3,256 / :27-30 / `<li>` :81-85 | 3,256 / :27-30 / `<ul>` :81-85, the `<li>` at :83 ✓ |
| `PdfTemplateManagerModal.tsx` size / hook / loadTemplates / confirm / History | 17,842 / :25-31 / :75-85 / :110 / :368-370 | all ✓ |
| `types.ts` size / `PdfTemplateVersion` / `PdfTemplateActor` / `pdfTemplateActorOf` | 25,365 / :549-561 / :601 / :611 | all ✓ |
| `AuthContext.tsx` isAdmin | :96 | :96 ✓ (`currentUser?.role?.toLowerCase() === 'admin'`) |
| rules 50G1 test size / :54-55 | 4,059 / `'allow update: if false;'`, `'allow delete: if false;'` | ✓ |
| archive screen test mocks `useAuth` with an admin | **:18-20** | **:31-35** (role `'admin'` at :33; :18-20 is inside the `vi.hoisted` mocks object) ✗ |
| archive screen test asserts History `<li>` texts | :175-215 | :190-213 ✓ |

The two ✗ are line numbers only; the content is what the prompt describes. I treated them as drift to report, not as
a stop: Task 1.2 says to check by content, and neither line is edited by a hard-coded line number (the comment was
found by its text; the archive test is not touched).

### 1.3 Who writes `pdfTemplateVersions` / `certificateLayoutEvents` (src/, scripts/, functions/src)
Code hits: `pdfTemplateService.ts:29` (`VERSIONS_COLLECTION`; all version writes go through it) and
`certificateLayoutService.ts:28` (`EVENTS_COLLECTION`; the only event writer). Also comments in
`certificateLayoutService.ts:10`, `types.ts:547`, `types.ts:581`, `pdfTemplateService.ts:229`, plus tests:
`firestoreRulesPdfTemplateVersions.phase50g1.test.ts`, `firestoreRulesCertificateLayouts.phase50g2.test.ts`,
`phase50g1PdfTemplateVersions.test.ts`, `phase50g2CertificateLayout.test.ts` (reading the fake store only).
Nothing in `scripts/` or `functions/src`. **No writer outside the two services** → no stop.

### 1.4 fakeFirestore (`src/services/__tests__/fakeFirestore.ts`, 11,122 bytes, not edited)
- `getDocs` with `where`: :102-141, the filter at :112-116 (`entry.data[field] === value` — equality, which is what `'=='` needs).
- Transaction: `get` :245-252, `update` :254-256 (merge), `set` :258-260 (replace, no merge), `delete` :261-263;
  writes are committed at :280-290. Writes are kept per path (a `Map`, :242), so a second write to the same
  document replaces the first — which is why the service writes `_v1` once only.

## 4. What was built

**Service — `pdfTemplateService.resetVersions(templateId, by)`**
1. Two queries on `certificateLayoutEvents` (`templateId == id`, `fromTemplateId == id`); the collection name is a
   string constant in `pdfTemplateService` (no import of `certificateLayoutService`). Any document → throws the D2
   message; nothing is written.
2. `getVersions(id)`.
3. One `runTransaction`: reads the template; missing → `Template <id> not found`; `currentVersion` undefined or 1 →
   `This template is already at Version 1.`; `currentVersion` ≠ highest listed → `This template was just saved by
   someone else. Close History and try again.` Then deletes every listed version except `<id>_v1`, overwrites
   `<id>_v1` (no merge) with `{ templateId, version: 1, content: versionContentOf(stored), savedByUid, savedByName,
   savedAt, reset: true }` through `removeUndefined`, and updates the template with `{ currentVersion: 1 }` only.
4. `types.ts`: `reset?: boolean` on `PdfTemplateVersion` (and its doc comment no longer says "never changed").

`updateTemplate`, `createTemplate`, `getTemplateAtVersion`, `getVersions` are unchanged.

**Rules** — the versions block only: the two allow lines exactly as Task 3, and its comment.

**Screen**
- `PdfTemplateHistoryModal`: optional `isAdmin` (default false), `actor`, `onReset`. "Reset versions" (title
  "Reset versions") in a footer under the list, outside the `<ul>`, shown when Admin + actor + `metadata.version` > 1.
  The D4 `confirm()` text, with `<n>` = `metadata.version`. Success → list reloaded, `onReset()` called. Error → the
  message in red under the list, list unchanged. `reset === true` → `Version 1 · Reset by <name> · <time>`; every
  other line format is unchanged.
- `PdfTemplateManagerModal`: `isAdmin` from the same `useOptionalCurrentUser()` value with AuthContext's lower-case
  rule (no second `useAuth`), `actor = pdfTemplateActorOf(currentUser)` when signed in, `onReset = loadTemplates`.

**One thing I added that the prompt did not spell out:** after a successful reset the button hides itself
(`resetDone`). The manager's `historyTemplate` is a copy taken when History was opened; `loadTemplates` refreshes the
cards but not that copy, so it would still say Version 3 and, by D4 alone, show the button again — a second press
would just fail with "already at Version 1". Hiding it matches D4 (the template is now at Version 1).

## 5. Diffs (this phase's hunks only)

The rules file, the 50G1 rules test, `pdfTemplateService.ts`, `types.ts` and both modals already held uncommitted
work from earlier phases, so `git diff` against HEAD would show far more than this phase. The diff below is against
the files as they were at the start of this session (the two modals were copied before editing; the other four were
rebuilt by undoing this phase's edits, and each rebuilt copy matches the planner's byte size exactly: 14,001 /
25,365 / 48,508 / 4,059).

```diff
--- a/src/services/pdfTemplateService.ts
+++ b/src/services/pdfTemplateService.ts
@@ -28,6 +28,11 @@
 
 const VERSIONS_COLLECTION = 'pdfTemplateVersions';
 const ARCHIVE_COLLECTION = 'pdfTemplateArchive';
+// Written by certificateLayoutService, which imports this service: named here, not imported.
+const CERTIFICATE_LAYOUT_EVENTS_COLLECTION = 'certificateLayoutEvents';
+
+const RESET_REFUSED_USED =
+  'This template has been used for a certificate, so its versions cannot be reset. Use Duplicate instead.';
 
 /** The fields a version keeps — each only when the document has it. */
 const VERSION_CONTENT_KEYS = [
@@ -311,6 +316,61 @@
       .sort((a, b) => b.version - a.version);
   }
 
+  /**
+   * Admin only (enforced by firestore.rules) — Phase 50G3. The template's current content
+   * becomes Version 1 (marked reset, by whom) and every other version is removed. Refused,
+   * with nothing written, when any certificate layout event has ever named this template
+   * (as templateId or fromTemplateId): a certificate may still print from those versions.
+   * The template document gets currentVersion 1 only; its content and updatedAt stay.
+   */
+  async resetVersions(templateId: string, by: PdfTemplateActor): Promise<void> {
+    const events = collection(db, CERTIFICATE_LAYOUT_EVENTS_COLLECTION);
+    const [asTemplate, asFrom] = await Promise.all([
+      getDocs(query(events, where('templateId', '==', templateId))),
+      getDocs(query(events, where('fromTemplateId', '==', templateId))),
+    ]);
+    if (asTemplate.docs.length > 0 || asFrom.docs.length > 0) {
+      throw new Error(RESET_REFUSED_USED);
+    }
+
+    const listed = await this.getVersions(templateId);
+    const highestListed = listed.length > 0 ? listed[0].version : undefined;
+    const templateRef = doc(db, this.collectionName, templateId);
+    const v1Id = `${templateId}_v1`;
+
+    await runTransaction(db, async (transaction) => {
+      const existing = await transaction.get(templateRef);
+      if (!existing.exists()) {
+        throw new Error(`Template ${templateId} not found`);
+      }
+      const stored = existing.data() as DocumentData;
+      if (stored.currentVersion === undefined || stored.currentVersion === 1) {
+        throw new Error('This template is already at Version 1.');
+      }
+      if (stored.currentVersion !== highestListed) {
+        throw new Error('This template was just saved by someone else. Close History and try again.');
+      }
+
+      // One write per document: _v1 is overwritten, never deleted and re-written.
+      for (const version of listed) {
+        if (version.id !== v1Id) transaction.delete(doc(db, VERSIONS_COLLECTION, version.id));
+      }
+      transaction.set(
+        this.versionRef(templateId, 1),
+        removeUndefined({
+          templateId,
+          version: 1,
+          content: versionContentOf(stored),
+          savedByUid: by.uid,
+          savedByName: by.name,
+          savedAt: new Date().toISOString(),
+          reset: true,
+        })
+      );
+      transaction.update(templateRef, { currentVersion: 1 });
+    });
+  }
+
   /** Archive instead of delete (Phase 50G1): the template and its versions are not touched. */
   async archiveTemplate(templateId: string, by: PdfTemplateActor): Promise<void> {
     await this.setArchived(templateId, true, by);
--- a/src/modules/pdf-template-builder/types.ts
+++ b/src/modules/pdf-template-builder/types.ts
@@ -543,7 +543,8 @@
 >;
 
 /**
- * One saved version of a PDF template (Phase 50G1). Written once, never changed:
+ * One saved version of a PDF template (Phase 50G1). Written once, never changed (an Admin's
+ * version reset, Phase 50G3, removes all but Version 1 and rewrites it):
  * collection `pdfTemplateVersions`, id `<templateId>_v<version>`.
  */
 export interface PdfTemplateVersion {
@@ -558,6 +559,8 @@
   savedAt: string;
   /** True for a version 1 written at the first versioned save, from the content stored before it. */
   recordedLater?: boolean;
+  /** True for a version 1 written by an Admin's version reset (Phase 50G3), from the content at that moment. */
+  reset?: boolean;
 }
 
 /**
--- a/firestore.rules
+++ b/firestore.rules
@@ -819,7 +819,9 @@
     }
 
     // PDF template versions (Phase 50G1) - one document per Save, id <templateId>_v<n>;
-    // written once with the template update, never changed or deleted.
+    // written once with the template update, never changed or deleted - except that
+    // Phase 50G3 lets an Admin reset: every version but _v1 is deleted and _v1 is
+    // rewritten (reset == true, version 1, by the Admin) from the current content.
     match /pdfTemplateVersions/{versionId} {
       function callerRole() {
         return get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role;
@@ -837,8 +839,8 @@
 
       allow read: if request.auth != null;
       allow create: if request.auth != null && callerHasPermission('pdfTemplates.edit');
-      allow update: if false;
-      allow delete: if false;
+      allow update: if request.auth != null && callerRole() == 'admin' && request.resource.data.reset == true && request.resource.data.version == 1 && request.resource.data.templateId == resource.data.templateId && versionId == resource.data.templateId + '_v1' && request.resource.data.savedByUid == request.auth.uid;
+      allow delete: if request.auth != null && callerRole() == 'admin';
     }
 
     // PDF template archive (Phase 50G1) - one document per template id; Delete in the
--- a/src/services/__tests__/firestoreRulesPdfTemplateVersions.phase50g1.test.ts
+++ b/src/services/__tests__/firestoreRulesPdfTemplateVersions.phase50g1.test.ts
@@ -51,8 +51,8 @@
     expect(allowLines(versions)).toEqual([
       'allow read: if request.auth != null;',
       "allow create: if request.auth != null && callerHasPermission('pdfTemplates.edit');",
-      'allow update: if false;',
-      'allow delete: if false;',
+      "allow update: if request.auth != null && callerRole() == 'admin' && request.resource.data.reset == true && request.resource.data.version == 1 && request.resource.data.templateId == resource.data.templateId && versionId == resource.data.templateId + '_v1' && request.resource.data.savedByUid == request.auth.uid;",
+      "allow delete: if request.auth != null && callerRole() == 'admin';",
     ]);
   });
 
--- a/src/components/PdfTemplateHistoryModal.tsx
+++ b/src/components/PdfTemplateHistoryModal.tsx
@@ -1,15 +1,21 @@
 /**
  * PDF Template History (Phase 50G1) — the saved versions of one template, newest first.
- * View only: no revert.
+ * View only: no revert. Phase 50G3: an Admin can reset the versions (current content
+ * becomes Version 1); the service refuses it for a template a certificate has used.
  */
 
 import React, { useEffect, useState } from 'react';
 import { pdfTemplateService } from '../services/pdfTemplateService';
-import type { PdfTemplate, PdfTemplateVersion } from '../modules/pdf-template-builder/types';
+import type { PdfTemplate, PdfTemplateActor, PdfTemplateVersion } from '../modules/pdf-template-builder/types';
 
 export interface PdfTemplateHistoryModalProps {
   template: PdfTemplate;
   onClose: () => void;
+  /** Phase 50G3: Reset shows only for an Admin with an actor, above Version 1. */
+  isAdmin?: boolean;
+  actor?: PdfTemplateActor;
+  /** Called after a successful reset (the manager reloads its list). */
+  onReset?: () => void;
 }
 
 const BEFORE_HISTORY = 'saved before version history';
@@ -24,14 +30,27 @@
   return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
 };
 
-const lineFor = (version: number, savedByName: string, savedAt?: string): string => {
+const lineFor = (version: number, savedByName: string, savedAt?: string, reset?: boolean): string => {
   const when = formatSavedAt(savedAt);
-  return `Version ${version} · ${savedByName || BEFORE_HISTORY}${when ? ` · ${when}` : ''}`;
+  const who = reset ? `Reset by ${savedByName}` : savedByName || BEFORE_HISTORY;
+  return `Version ${version} · ${who}${when ? ` · ${when}` : ''}`;
 };
 
-export const PdfTemplateHistoryModal: React.FC<PdfTemplateHistoryModalProps> = ({ template, onClose }) => {
+export const PdfTemplateHistoryModal: React.FC<PdfTemplateHistoryModalProps> = ({
+  template,
+  onClose,
+  isAdmin = false,
+  actor,
+  onReset,
+}) => {
   const [versions, setVersions] = useState<PdfTemplateVersion[] | null>(null);
   const [loadError, setLoadError] = useState(false);
+  const [resetError, setResetError] = useState<string | null>(null);
+  const [resetting, setResetting] = useState(false);
+  // The template prop keeps its version until the manager reloads; after a reset it is 1.
+  const [resetDone, setResetDone] = useState(false);
+  const currentVersion = template.metadata?.version ?? 1;
+  const showReset = isAdmin && !!actor && currentVersion > 1 && !resetDone;
 
   useEffect(() => {
     if (!template.id) return;
@@ -50,12 +69,37 @@
     };
   }, [template.id]);
 
+  const handleReset = async () => {
+    if (!template.id || !actor) return;
+    const name = template.name || 'Untitled Template';
+    if (!confirm(`Reset the versions of "${name}"? Its current content becomes Version 1 and Versions 1–${currentVersion} are removed. This cannot be undone.`)) return;
+    setResetError(null);
+    setResetting(true);
+    try {
+      await pdfTemplateService.resetVersions(template.id, actor);
+    } catch (error) {
+      console.error('Failed to reset template versions:', error);
+      setResetError(error instanceof Error ? error.message : String(error));
+      setResetting(false);
+      return;
+    }
+    setResetDone(true);
+    try {
+      setVersions(await pdfTemplateService.getVersions(template.id));
+    } catch (error) {
+      console.error('Failed to load template history:', error);
+      setLoadError(true);
+    }
+    setResetting(false);
+    onReset?.();
+  };
+
   const lines =
     versions === null
       ? []
       : versions.length === 0
         ? [lineFor(1, '', template.metadata?.updatedAt)]
-        : versions.map((v) => lineFor(v.version, v.savedByName, v.savedAt));
+        : versions.map((v) => lineFor(v.version, v.savedByName, v.savedAt, v.reset === true));
 
   return (
     <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black bg-opacity-50">
@@ -84,7 +128,20 @@
               ))}
             </ul>
           )}
+          {resetError && <p className="mt-3 text-red-600">{resetError}</p>}
         </div>
+        {showReset && (
+          <div className="px-5 py-3 border-t border-gray-200 flex justify-end">
+            <button
+              onClick={handleReset}
+              disabled={resetting}
+              title="Reset versions"
+              className="px-3 py-1.5 rounded-md text-sm text-red-700 border border-red-300 hover:bg-red-50 disabled:opacity-50"
+            >
+              Reset versions
+            </button>
+          </div>
+        )}
       </div>
     </div>
   );
--- a/src/components/PdfTemplateManagerModal.tsx
+++ b/src/components/PdfTemplateManagerModal.tsx
@@ -55,6 +55,8 @@
   const [showArchived, setShowArchived] = useState(false);
   const [historyTemplate, setHistoryTemplate] = useState<PdfTemplate | null>(null);
   const currentUser = useOptionalCurrentUser();
+  // Phase 50G3: the History Reset button. Same rule as AuthContext's isAdmin.
+  const isAdmin = currentUser?.role?.toLowerCase() === 'admin';
 
   const visibleTemplates = templates.filter((t) => {
     if (!!t.archived !== showArchived) return false;
@@ -366,7 +368,13 @@
       </div>
 
       {historyTemplate && (
-        <PdfTemplateHistoryModal template={historyTemplate} onClose={() => setHistoryTemplate(null)} />
+        <PdfTemplateHistoryModal
+          template={historyTemplate}
+          onClose={() => setHistoryTemplate(null)}
+          isAdmin={isAdmin}
+          actor={currentUser ? pdfTemplateActorOf(currentUser) : undefined}
+          onReset={loadTemplates}
+        />
       )}
 
       {/* Template Builder Modal */}
```

## 6. Files

**Changed (allowed list only):**
- `src/services/pdfTemplateService.ts` (14,001 → 16,690 bytes)
- `src/modules/pdf-template-builder/types.ts` (25,365 → 25,582)
- `firestore.rules` — versions block only (48,508 → 49,018)
- `src/components/PdfTemplateHistoryModal.tsx` (3,256 → 5,621)
- `src/components/PdfTemplateManagerModal.tsx` (17,842 → 18,151)
- `src/services/__tests__/firestoreRulesPdfTemplateVersions.phase50g1.test.ts` — lines :54-55 only (D5); the `it()`
  title at :50 is unchanged (4,059 → 4,389)

**Created:**
- `src/services/__tests__/phase50g3PdfTemplateVersionReset.test.ts` — 11 tests (fakeFirestore)
- `src/components/__tests__/phase50g3PdfTemplateVersionReset.test.tsx` — 8 tests
- `docs/PHASE_50G3_RESULT.md` — this file

**Not touched:** `certificateLayoutService.ts`, `TemplateBasedRecordPdfGenerator.tsx`, the `pdf_templates` rules
block, `fakeFirestore.ts`, every other existing test. No dependency, no Firestore index.

**`git status --short`, start vs end:** 290 lines at start. The only new lines at the end are the two test files:
```
?? src/components/__tests__/phase50g3PdfTemplateVersionReset.test.tsx
?? src/services/__tests__/phase50g3PdfTemplateVersionReset.test.ts
```
(plus `docs/PHASE_50G3_RESULT.md`, written after that check). The six changed files were already ` M` / `??` at the
start, so their status lines did not change.

## 7. What in this prompt proved wrong (or needs your eye)

1. **Two line numbers are off** (content correct): the versions block comment is at **:821-822**, not :820-821; the
   archive screen test's admin `useAuth` mock is at **:31-35**, not :18-20. (Also small: :81-85 is the `<ul>`, the
   `<li>` is :83.)
2. **Admin check: the screen and the rules do not compare the role the same way.** The screen (as D4/Task 4 asked)
   uses `role.toLowerCase() === 'admin'`; the rules use `callerRole() == 'admin'`, which is case-sensitive. A user
   whose `users/<uid>.role` is stored as `"Admin"` would see the button, and the reset would then fail with
   "Missing or insufficient permissions" — **nothing is written** (a transaction is all-or-nothing). The 50G2
   "Change layout" rule has the same pattern. I did not change it; the rule text was fixed by the prompt.
3. **The certificate check runs before the transaction, not inside it** (a Firestore client transaction cannot run a
   query). If someone prints and locks a final certificate on this template in the second between the check and the
   transaction, the reset would still go ahead. In practice this needs an Admin resetting a test template while
   someone else prints a final certificate from it at the same moment.
4. **The kept test title is now wrong:** `firestoreRulesPdfTemplateVersions.phase50g1.test.ts:50` still says "never
   update or delete". It was kept on purpose (D5); rename it in a later phase if you want.
5. **The Manager's History copy is stale after a reset** (see §4): the button now hides itself after a successful
   reset. Not in the prompt; I think it follows from D4.
6. **The rules are tested as text only** (no Firestore emulator on this machine), the same as 50G1/50G2. The reset
   also updates `pdf_templates/<id>` (`currentVersion: 1`) under the existing `pdf_templates` rule, so the Admin
   role must have `pdfTemplates.edit` — check 1 below shows this.

## 8. ขั้นตอนสำหรับเจ้าของ (ทำตามลำดับนี้เท่านั้น)

**(1) Deploy rules ก่อนเสมอ**
```
firebase deploy --only firestore:rules
```
ปลอดภัยกับแอปที่ใช้อยู่ตอนนี้ เพราะแก้เฉพาะกฎของ `pdfTemplateVersions` สองบรรทัด: ให้ **Admin เท่านั้น** แก้ Version 1
(ตอน reset) และลบ version ได้ โค้ดเดิมไม่เคยแก้หรือลบ version เลย จึงไม่มีอะไรเสีย

**(2) จากนั้นจึงรันโค้ดใหม่ / deploy hosting**
ถ้าทำขั้นนี้ก่อนขั้นที่ 1 ปุ่ม "Reset versions" จะขึ้นข้อความสีแดง "Missing or insufficient permissions" และ
**ไม่มีอะไรถูกลบหรือเปลี่ยน** (ทำทั้งหมดหรือไม่ทำเลย) — แต่ให้ทำตามลำดับ 1 → 2 อยู่ดี

**(3) วิธีตรวจ**

> ใช้ template ที่ **ทำสำเนามาใหม่** เท่านั้น ห้ามใช้ template certificate ตัวจริง — การ reset ลบประวัติ version
> และย้อนกลับไม่ได้

1. เข้าระบบด้วยบัญชี **Admin** → Settings → PDF Templates → กดทำสำเนา (Duplicate) template ใดก็ได้ → จะได้ "… Copy"
   → เปิดแก้ไข → Save → แก้อีกนิด → Save อีกครั้ง → ปิด → กด **History** ของ "… Copy"
   → ต้องเห็น 3 บรรทัด: Version 3, Version 2, Version 1 (`saved before version history`)
   → ด้านล่างรายการมีปุ่ม **Reset versions** → กด → หน้าต่างถามว่า
   `Reset the versions of "… Copy"? Its current content becomes Version 1 and Versions 1–3 are removed. This cannot be undone.`
   → กด OK → รายการต้องเหลือ **บรรทัดเดียว**: `Version 1 · Reset by <ชื่อคุณ> · <วันเวลาตอนนี้>` และปุ่ม Reset หายไป
   → ปิด History → เปิดแก้ไข "… Copy" → หน้าตาต้อง **เหมือนก่อน reset ทุกอย่าง** → Save หนึ่งครั้ง → ปิด
   → เปิด History อีกครั้ง → บรรทัดบนสุดต้องเป็น **Version 2** (ชื่อคุณ) และบรรทัดล่างเป็น `Version 1 · Reset by <ชื่อคุณ> · …`
2. กด **History** ของ **"TEST 50G2 - delete me"** (template ที่ล็อกกับใบ certificate ทดสอบของ 50G2) → กด
   **Reset versions** → OK → ต้องขึ้นข้อความสีแดงใต้รายการ
   `This template has been used for a certificate, so its versions cannot be reset. Use Duplicate instead.`
   และรายการ version **ยังอยู่ครบทุกบรรทัด** เหมือนเดิม
3. ออกจากระบบ → เข้าด้วยบัญชี **ที่ไม่ใช่ Admin** (ที่เปิด PDF Templates ได้) → กด History ของ template ใดก็ได้ →
   **ต้องไม่มีปุ่ม "Reset versions"**

ถ้าข้อ 1 ขึ้นสีแดง "Missing or insufficient permissions": ให้ดูใน Firestore ว่า `users/<uid ของคุณ>.role` เป็น
`admin` ตัวพิมพ์เล็ก และ role admin มีสิทธิ์ `pdfTemplates.edit` (ดู §7 ข้อ 2 และ 6) — ไม่มีอะไรถูกเปลี่ยนในกรณีนี้

ยังไม่ได้ commit และยังไม่ได้ deploy อะไรเลย
