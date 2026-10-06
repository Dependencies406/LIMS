# Phase 46G — Result: toasts made visible; remaining dead files and packages removed

Date: 2026-10-06 · Model: Claude Opus 5.5 · Nothing deployed, committed or pushed.

## Summary
- **Part A.** Every `useToast()` call now shares one module-level list, read with
  `useSyncExternalStore`. App's single `<ToastContainer>` therefore draws toasts raised
  anywhere. The container now sits above every overlay (`z-[10001]`), and the public
  request page no longer has its own container. The `useToast()` API is unchanged.
- **Part B.** 47 unreachable files deleted (7,565 lines). Six unused packages uninstalled:
  15 lockfile entries removed, nothing added, no version changed.
- Tests 104 files / 2161 → **104 / 2160**: the new `useToast.test.tsx` adds 6, and the
  deleted `validationHelpers.test.ts` removes 7. `tsc` and the build are clean before and
  after.
- One decision was taken without asking: `validationHelpers.ts` and its test were deleted
  under the same type-only rule the owner chose in 46F. See "Prompt errors" 1.

## Pre-work (CLAUDE.md RULE 3/4/8)
| Check | Result |
|---|---|
| Working directory | `C:\Users\seela\Desktop\LIMS-New` |
| Stop gate | HEAD `3158461`; `docs/completed/PHASE_46F_RESULT.md` present; `src/components/EquipmentSpreadsheetModal.tsx` absent |
| `git branch` | `* feature/trace-ui` (others: feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git worktree list` | one worktree only: `C:/Users/seela/Desktop/LIMS-New  3158461 [feature/trace-ui]` |
| `git log --oneline -3` | `3158461` Phase 45A… / `f7ea8af` docs: move phase prompts… / `2bd2494` checkpoint: Phases 38-44… |
| `git status` | 128 entries at start (uncommitted Phase 38–46F work, as expected) |
| node processes | 4 × PDF-viewer MCP server (`C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\…\server-pdf\dist\index.js`) |
| **Vite dev server: running** | PID 3680, `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (parent PID 28252 `npm run dev`), listening on `[::1]:5173` with a browser connected. It serves this folder, so the edits are live there. This was flagged before Task 6; it kept running through `npm uninstall`. |

## Task 1 — Baseline
`npm test` 104 files / 2161 passed · `npx tsc --noEmit` exit 0 · `npm run build` built, exit 0.

## PART A — Toasts

### Facts checked
- **Fact 1:** `useToast.tsx` kept a `useState<Toast[]>` per call. The only renderers were
  `App.tsx:179` (App's own `useToast()` at `:81`, after `</Routes>` inside AppContent) and
  `PublicServiceRequestPage.tsx:130` (its own `useToast()` at `:32`). **40** files call
  `useToast()`, not 41; see Prompt errors 2.
- **Fact 2:** `Toast.tsx:49` was `fixed top-4 right-4 z-50`. The highest z-index in `src/`
  is the class `z-[10000]` (`JobModal.tsx:3828` and `:3869`, the dropdown lists), then inline
  `zIndex: 9999` (`PdfTemplateBuilderModal.tsx:1142`, `TemplateSelectorModal.tsx:77`), then
  `z-[200]` and `z-[60]`. `z-50` is used in 41 places. The container is now `z-[10001]`;
  the rule is present in the built CSS (`.z-\[10001\]{z-index:10001}`).
- **Route check:** `/request-service` is `App.tsx:88`, inside AppContent's `<Routes>`, so App's
  container (rendered after `</Routes>`) covers it. **The page's container was removed and
  `App.tsx` is unchanged.** `AuthProvider` renders its children only once auth has loaded,
  and the public page is one of those children, so App's container is always mounted
  whenever the page is visible.

### Diff — `src/hooks/useToast.tsx` (full new file; the old one is at HEAD)
```tsx
import { useSyncExternalStore } from 'react';
import type { Toast } from '../types';

// One toast list for the whole app (Phase 46G). Every useToast() call reads and
// writes this list, so a toast raised in any component is drawn by the single
// <ToastContainer> in App.tsx. Before, each call kept its own useState list and
// only App's own list was ever rendered.

let toastId = 0;
let toastList: Toast[] = [];
const listeners = new Set<() => void>();

const setToastList = (next: Toast[]) => {
  toastList = next;
  listeners.forEach(listener => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getSnapshot = () => toastList;

const removeToast = (id: string) => {
  if (!toastList.some(t => t.id === id)) return;
  setToastList(toastList.filter(t => t.id !== id));
};

const showToast = (message: string, type: Toast['type'] = 'info', duration = 3000) => {
  const id = `toast-${toastId++}`;
  const toast: Toast = { id, message, type, duration };

  setToastList([...toastList, toast]);

  if (duration > 0) {
    setTimeout(() => removeToast(id), duration);
  }

  return id;
};

const success = (message: string, duration?: number) => showToast(message, 'success', duration);
const error = (message: string, duration?: number) => showToast(message, 'error', duration);
const info = (message: string, duration?: number) => showToast(message, 'info', duration);
const warning = (message: string, duration?: number) => showToast(message, 'warning', duration);

export const useToast = () => {
  const toasts = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  return {
    toasts,
    showToast,
    removeToast,
    success,
    error,
    info,
    warning
  };
};
```
What stays the same:
- the return keys;
- `toast-N` ids from one module counter, as before;
- default duration 3000 ms, and auto-dismiss only when `duration > 0`;
- `showToast` returns the id.

The functions were already stable for the life of each component (`useCallback` with `[]`);
now they are stable app-wide. Effects that list them as dependencies (e.g.
`DocumentIndexManagerModal.tsx:84`) behave the same.

### Diff — `src/components/Toast.tsx`
```diff
@@ -45,8 +45,10 @@ interface ToastContainerProps {
 export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onClose }) => {
   if (toasts.length === 0) return null;
 
+  // Above every modal and overlay in the app; the highest elsewhere is z-[10000]
+  // (JobModal's dropdown lists) and inline zIndex 9999 (Phase 46G).
   return (
-    <div className="fixed top-4 right-4 z-50 space-y-2">
+    <div className="fixed top-4 right-4 z-[10001] space-y-2">
```

### Diff — `src/pages/PublicServiceRequestPage.tsx`
```diff
@@ -1,7 +1,5 @@
 import React, { useState } from 'react';
 import { ServiceRequestModal } from '../components/ServiceRequestModal';
-import { ToastContainer } from '../components/Toast';
-import { useToast } from '../hooks/useToast';
 import { AuthProvider } from '../contexts/AuthContext';
@@ -29,7 +27,6 @@
 const PublicServiceRequestPageContent: React.FC = () => {
-  const { toasts, removeToast } = useToast();
   const [submitted, setSubmitted] = useState(false);
@@ -126,8 +123,6 @@
       </footer>
-
-      <ToastContainer toasts={toasts} onClose={removeToast} />
     </div>
```
The prompt asked to remove the `toasts/removeToast` destructuring. The page used `useToast()`
for nothing else, so the call and both imports went too.

### New test — `src/hooks/__tests__/useToast.test.tsx` (6 tests, jsdom)
1. A toast raised in one component appears in two other components' lists.
2. The return shape and `toast-N` ids are unchanged.
3. Auto-dismiss: one toast with 1000 ms and one with the default 3000 ms (fake timers).
4. A duration of 0 stays until removed.
5. `removeToast` from one component removes it for both.
6. A toast raised just before its component unmounts still shows.

Checked against the **old** hook, put back temporarily from HEAD and then restored:
tests 1, 5 and 6 fail, and 2–4 pass. The test file therefore catches the bug, and the old
behaviour that should be kept is still checked.

The only test that mocks `hooks/useToast` (`PendingJobsPageRequestGates.test.tsx`) still
passes unchanged.

### Browser check
The running dev server served `/request-service`: the page renders "Submit a Service
Request" and its form. Console errors on load were three Firestore "Missing or insufficient
permissions" reads (equipment names, calibration method list) from the form's lookups while
signed out. This phase did not touch that code, but the page was not loaded before the
changes, so I can't say whether those errors were already there. No toast could be raised
there without writing data, so checks (a)–(d) are left for the owner.

## Task 3 — New noise: places where the user may now see the same message twice (REPORT ONLY)
1. **Company information, success:** `CompanyInfoSettingsModal.tsx:104-105` awaits
   `onSave(saved)` and then raises **"Company information saved"**. The parent's `onSave`
   (`SettingsPage.tsx:152-160`, `handleCompanyInfoSave`) raises the same text at `:156`, so
   two identical green toasts appear.
   **Worse, failure:** if `updateCompanyInfo`/`refreshCompanyInfo` throws, the parent shows
   red "Failed to save company information" (`:159`) and does not rethrow. The modal then
   still shows green "Company information saved".
2. **Document index, save failure:** `DocumentIndexEditorModal.tsx:390-391` sets the inline
   red box (`saveError`, drawn at `:415-418`) **and** raises an error toast with the same text.
3. **Public request form, success:** `ServiceRequestModal.tsx:547` raises "Service request
   created successfully!". After 1 s the page swaps to its own "Request Submitted!" view
   (`PublicServiceRequestPage.tsx:15`).
   Related, not a duplicate: anonymous customers now also see two staff-worded toasts,
   "New customer created automatically" (`:499`) and "Equipment information loaded from
   database" (`:330`).
4. **Document index, load failure (only if loading fails while the manager is open):**
   `DocumentIndexPage.tsx:89` / `:95` and `DocumentIndexManagerModal.tsx:81` load
   independently, and each raises "Failed to load documents index.".
5. **Stale comment, no double message:** `JobAssignmentModal.tsx:55-56` says a toast from its
   own `useToast()` "is never rendered". That is no longer true. The modal shows its error
   inline only, so nothing doubles.

**Checked and not doubled:**
- the equation modal (`EquipmentDetailPage.tsx:1839/1843`): the parent `handleSaved` at
  `:2212` raises no toast, and errors are inline only;
- `CustomerDetailPage` portal messages: inline only;
- toasts next to `window.confirm` (Certificate numbers, Equipment, Recorder templates):
  confirm-then-result, not duplicates;
- repeated texts on separate actions (e.g. "Usage log updated" in `EquipmentDetailPage` and
  `UsageLogHistoryPage`): different pages, one toast each.

## PART B — Cleanup

### Task 4 — Deletion list
The 46F graph (TypeScript compiler API, outside the repo) was rerun with a fixed-point step.
A file is kept if it is:
- reachable from `src/main.tsx`;
- a `.d.ts` file, or not a `.ts`/`.tsx` file;
- imported in any way (type-only included) by a kept non-test file;
- imported by `scripts/*` or a root config;
- imported by a test that also imports kept code.

Reachable: 238 files, unchanged since 46F.

**DELETE LIST — 47 files, 7,565 lines** (every file tracked at HEAD `3158461`):
| File | Lines | Importers (all deleted too, or none) |
|---|---|---|
| src/components/AuditTrail.tsx | 135 | none |
| src/components/common/DateInput.tsx | 209 | none (the kept `common/index.ts` does not re-export it) |
| src/components/ComponentConfigModal.tsx | 41 | none |
| src/components/FileUpload.tsx | 222 | none |
| src/components/NotificationCenter.tsx | 221 | none |
| src/components/pdf/AlignmentToolbar.tsx | 272 | pdf/index.ts, pdf/PdfTemplateEditor |
| src/components/pdf/index.ts | 12 | none |
| src/components/pdf/PdfTemplateEditor.tsx | 393 | pdf/index.ts |
| src/components/PdfComponentFieldModal.tsx | 49 | none |
| src/components/PdfPreviewDrawer.tsx | 254 | none |
| src/components/PdfPreviewModal.tsx | 127 | none |
| src/components/PdfPreviewViewer.tsx | 144 | none |
| src/components/PdfTemplateManager.tsx | 71 | none |
| src/components/PermissionDeniedModal.tsx | 57 | none |
| src/components/SettingsCardHelpTooltip.tsx | 74 | none |
| src/components/SignatureConsentModal.tsx | 110 | none |
| src/components/TemplateBasedPdfGenerator.tsx | 162 | none |
| src/components/TemplateBuilder.tsx | 313 | none |
| src/components/TemplateManager.tsx | 164 | none |
| src/components/TemplateSelectionModal.tsx | 105 | TemplateManager |
| src/components/UserAvatarModal.tsx | 273 | none |
| src/hooks/useCustomers.tsx | 119 | none |
| src/hooks/useDebouncedPreview.ts | 29 | none |
| src/hooks/useFormulaEngine.tsx | 36 | none |
| src/hooks/useSettingsAccess.tsx | 81 | none |
| src/modules/pdf-template-builder/components/index.ts | 14 | pdf-template-builder/index.ts |
| src/modules/pdf-template-builder/components/sections/FormControlsSection.tsx | 270 | none |
| src/modules/pdf-template-builder/index.ts | 9 | none |
| src/services/formulaEngine.ts | 232 | useFormulaEngine, templateApplicationService |
| src/services/moduleComponentScraper.ts | 97 | none |
| src/services/orphanDetectionService.ts | 307 | none |
| src/services/pdfModuleRegistry.ts | 198 | none |
| src/services/pdfService.ts | 667 | PdfPreviewModal, PdfPreviewViewer |
| src/services/pdfTemplateAuditService.ts | 95 | none |
| src/services/pdfTemplateValidationService.ts | 58 | none |
| src/services/templateApplicationService.ts | 134 | none |
| src/services/templateService.ts | 221 | TemplateBuilder, TemplateManager, TemplateSelectionModal |
| src/services/userAvatarService.ts | 187 | UserAvatarModal |
| src/types/pdfModules.ts | 142 | pdfModuleRegistry (type-only) |
| src/types/pdfTemplate.ts | 494 | pdf/PdfTemplateEditor, pdfAlignmentHelpers |
| src/utils/calibrationPointParser.ts | 61 | none |
| src/utils/compression.ts | 31 | none |
| src/utils/pageHeaderFromRoute.ts | 43 | none |
| src/utils/pdfAlignmentHelpers.ts | 333 | pdf/PdfTemplateEditor |
| src/utils/pdfTrebVerification.ts | 44 | none |
| src/utils/validationHelpers.ts | 181 | only its test (see Prompt errors 1) |
| src/utils/__tests__/validationHelpers.test.ts | 74 | test, 7 tests |

**Comparison with 46F (gate):** 46F listed 59 files. Minus the 13 exclusions of fact 4 (3
`.md`, 4 `.d.ts`, 2 used by scripts, 4 used through type-only imports) that leaves 46. All 46
are on this list, plus the test file. The list matches exactly.

**Kept by the exclusions (why):**
- `pdf-template-builder/components/sections/types.ts`: type-only, `PdfTemplateBuilderModal.tsx:12`
- `spreadsheet-templates/types.ts`: type-only, `ElementPropertiesPanel.tsx:13`
- `pdf-renderers/rendererHelpers.ts`: type-only, `renderDocumentsTable.ts:5` and others
- `types/documentIndex.ts`: type-only, `types/index.ts:1546`
- `utils/equipmentIdBackfill.ts`: `scripts/backfillEquipmentIds.ts:27`
- `utils/equipmentTypeNameReport.ts`: `scripts/reportEquipmentTypeNames.ts:24`
- the 4 `.d.ts` files and 3 `.md` files

**Stop checks:**
- listed file reachable: none;
- kept file or kept test importing a listed file: none;
- difference from 46F beyond the test file: none.

**Type-only edges touching the list:** all of them come *from* deleted files, into
`types/index.ts`, `types/template.ts`, `pdf-template-builder/types.ts`,
`sections/types.ts`, the three pdf-template-builder components (re-exported by the deleted
`components/index.ts`), and `pdfModules.ts` (from `pdfModuleRegistry`, both deleted). No kept
file has a type-only import of a deleted file.

**Uncommitted changes in listed files:** only `src/components/NotificationCenter.tsx`
(2 lines, from Phase 46E): it switched to `opensJob()` from notificationService. The live
`NotificationBell.tsx` already uses `opensJob()` (`:6`, `:151`), so nothing is lost. A patch
was saved before deleting to the session scratchpad
(`46g-uncommitted-edits-of-deleted-files.patch`, temporary).

### Task 5 — Delete
- The 47 files were removed with plain `rm`, not `git rm`.
- No directory was left empty. `src/components/pdf/` now holds only `README.md` (kept by
  the exclusions; it describes the deleted editor).
- No kept barrel file re-exported a deleted file.

### Task 6 — Packages
- **Search:** each of the six was searched in `src/`, `scripts/`, `functions/src` and
  `functions/package.json`, the root config files and `index.html`. **No mention anywhere**,
  so none was kept.
- **Command, run once in the repo root:**
  `npm uninstall @handsontable/react handsontable dompurify uuid zustand @types/jszip` →
  "removed 15 packages", exit 0.
- `package.json` and `package-lock.json` had no uncommitted changes before, so the diffs
  below are this phase only.

`package.json`:
```diff
   "dependencies": {
-    "@handsontable/react": "^12.2.0",
     "@trebco/treb": "^38.6.2",
-    "@types/jszip": "^3.4.0",
-    "dompurify": "^3.4.5",
     "exceljs": "^4.4.0",
     "firebase": "^12.18.0",
     "grapheme-splitter": "^1.0.4",
-    "handsontable": "^12.2.0",
     "hot-formula-parser": "^4.0.0",
@@
-    "uuid": "^14.0.2",
-    "zod": "^4.4.3",
-    "zustand": "^4.3.7"
+    "zod": "^4.4.3"
```
`package-lock.json`: +6 / −175 lines.
- **Removed (15):** @handsontable/react@12.4.0, handsontable@12.4.0, @types/jszip@3.4.0,
  uuid@14.0.2, zustand@4.5.7, and the packages only they pulled in: @types/pikaday@1.7.4,
  bignumber.js@8.1.1, chevrotain@6.5.0, handsontable's nested dompurify@2.5.9,
  hyperformula@2.7.1, moment@2.29.4, numbro@2.1.2, pikaday@1.8.2, regexp-to-ast@0.4.0,
  use-sync-external-store@1.6.0.
- **Added: none. Version changes: none.**
- **Flag-only changes (8):** `dompurify` (3.4.14) and `core-js` are now marked `optional`.
  Both are still installed because `jspdf` depends on them, so the build's `purify.es` chunk
  remains. `@types/react`, `@types/prop-types` and `csstype` changed from `devOptional` to
  `dev`.
- Nested copies of `uuid` stay where other packages need them (exceljs 8.3.2, gaxios and
  teeny-request 9.0.1).
- `jszip` stays; it is used by `services/driveBackupService.ts`.
- `npm` reported 31 audit vulnerabilities. That is the existing tree's report; nothing was
  added.

## Task 7 — Checks
| | Before | After |
|---|---|---|
| `npm test` | 104 files / 2161 | **104 files / 2160**, all pass |
| `npx tsc --noEmit` | exit 0 | **exit 0** |
| `npm run build` | built | **built** (main chunk 4,996.79 kB; CSS 66.84 kB) |

- **Tests:** +6 (`hooks/__tests__/useToast.test.tsx`, new) and −7
  (`utils/__tests__/validationHelpers.test.ts`, deleted). 2161 + 6 − 7 = 2160.
- **Base-name grep** over `src/` and `scripts/` for every deleted file: **no import remains.**
- **False hits checked and cleared:**
  - `AlignmentToolbar`: `PdfTemplateBuilderModal.tsx:9` imports the different, kept
    `modules/pdf-template-builder/components/AlignmentToolbar.tsx`;
  - `pdfTemplate`: only variable names; nothing imports `types/pdfTemplate`;
  - `compression`: a JSZip option in `driveBackupService.ts:252`.

## Prompt errors found
1. **Rule 4 conflict on `validationHelpers`, the same one as 46F's `zeroCorrection`.**
   - The test imports `validationHelpers.ts` (unreachable) and has a type-only import of
     `types/template.ts` (kept).
   - Read strictly, "a test goes on the list only if every non-test src module it imports
     is on the list" keeps the test. "Files imported by a test whose other imports are
     kept" then keeps `validationHelpers.ts` too.
   - The prompt expects the test to be deleted (fact 5, Task 4). Read strictly, it would not
     be.
   - **Applied without asking again:** the owner's 46F decision for the identical case
     (type-only imports don't count in this rule), which also matches this prompt's stated
     expectation. Both files were deleted; both are tracked at HEAD and can be restored
     from git.
2. **Fact 1, "41 files call `useToast()`":** 40 do. The 41st grep match is the comment at
   `JobAssignmentModal.tsx:55-56`.
3. **Fact 3, "Tests mock hooks/useToast with the same API (`success`, `error`, `info`,
   `warning`, `toasts`, `removeToast`, `showToast`)":** only one test mocks it
   (`PendingJobsPageRequestGates.test.tsx:53-56`), and it returns only `{ success, error }`.
   The conclusion (keep the API) still holds.
4. **Check (d) and the public page:** before 46G the public page showed **no** toasts at all.
   Its own container drew its own list, which nothing ever filled; the form's toasts went
   into `ServiceRequestModal`'s separate list. The form's three toasts are therefore **new**
   on that page, not "still shown once" (see Task 3 item 3).
5. **Not in the prompt: two more packages are now unused.**
   - `hot-formula-parser` was used only by the deleted `services/formulaEngine.ts`;
     `src/types/hot-formula-parser.d.ts` still declares it.
   - `lz-string` was used only by the deleted `utils/compression.ts`.
   - The `@types/uuid` devDependency now has no `uuid` to describe.
   - None of these was changed: Task 6 is limited to fact 7's list.

## Owner deploy
1. **Hosting only** (the usual way; no rules, no functions).
2. Then reload any open LIMS tabs.

The running dev server already serves the new code. Restart it if it reports a missing
module after the uninstall.

## Owner checks (after deploy)
- (a) Save a job: a green "saved" message appears top-right. The texts are "Job saved"
  (`JobDetailPage.tsx:120`) and, for a new job, "Job created successfully"
  (`JobsPage.tsx:323`).
- (b) Cause an error you can reproduce safely (e.g. convert a request as a user without
  permission): a red message appears.
- (c) Raise a message inside an open modal: it shows **on top of** the modal.
- (d) The public request form shows each message once, not twice. Expect the new form
  toasts listed in Task 3 item 3.
