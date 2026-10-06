# Phase 46F — Result: retired job features and the old spreadsheet recorder removed

Date: 2026-10-06 · Model: Claude Opus 5.5 · Nothing deployed, committed or pushed.

## Summary
- **47 files deleted** (18,404 lines): the 6 named roots, 40 unreachable spreadsheet-family
  source files, and 1 spreadsheet-family test (`zeroCorrection.test.ts`, by owner decision, see
  "Prompt errors" 1).
- **2 files edited:** `src/App.tsx` (import + `/customer-sign/:token` route removed) and
  `firestore.rules` (the `jobShareTokens` block closed).
- Tests 105 files / 2165 → **104 / 2161** (only `zeroCorrection.test.ts`, 4 tests, is gone).
  `npx tsc --noEmit` clean, `npm run build` clean, before and after.
- The PDF certificate path is untouched: `pdfTemplateRenderer.ts` and all 53 modules it
  reaches are kept, including its 5 spreadsheet-family dependencies.

## Pre-work (CLAUDE.md RULE 3/4/8)
| Check | Result |
|---|---|
| Working directory | `C:\Users\seela\Desktop\LIMS-New` |
| `git branch` | `* feature/trace-ui` (others: feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git worktree list` | one worktree only: `C:/Users/seela/Desktop/LIMS-New  3158461 [feature/trace-ui]` |
| `git log --oneline -3` | `3158461` Phase 45A… / `f7ea8af` docs: move phase prompts… / `2bd2494` checkpoint: Phases 38-44… |
| `git status` | 80 entries (uncommitted Phase 38–46E work, as expected) |
| Stop-gate files | `docs/completed/PHASE_46E_RESULT.md`, `src/components/__tests__/JobAssignmentModal.test.tsx`, `src/utils/jobItemAttachments.ts`: all present |
| node processes | 4, all the PDF-viewer MCP server (`@modelcontextprotocol/server-pdf`, under `C:\Users\seela\AppData\Local\npm-cache\_npx\…`). **No dev server was running.** |

## Task 1 — Baseline
- `npm test`: 105 files / 2165 tests passed.
- `npx tsc --noEmit`: exit 0.
- `npm run build`: built, exit 0 (only the usual dynamic-import and chunk-size warnings).

## Task 2 — Import graph
Throwaway script in the session scratchpad (outside the repo, no new dependency). It parses
every `src/` file with the repo's own TypeScript compiler API and follows static imports,
re-exports, `import()` with literal paths, `import.meta.glob` (expanded against the file
list), `new URL(…, import.meta.url)`, and in tests also `vi.mock` / `vi.importActual`.
Type-only imports (`import type`, all-`type` specifiers, `export type … from`,
`import('x')` in type positions) are recorded but do not count for reachability.

- Reachable from `src/main.tsx`: **240** files before, **238** after removing the 6 roots.
  The only 2 that became unreachable are themselves roots (CustomerSignPage →
  jobShareTokenService). Nothing else depended on a root.
- Of the 4 "no importer" roots: confirmed, no importer anywhere in `src/` (tests included).
- `scripts/*.ts` import 7 `src/` modules (equipmentIdBackfill, templateIdRename,
  recorderTemplateValidation, referenceStandardVariables, recorder/formula, types,
  equipmentTypeNameReport). None is on the list.

### DELETE LIST (47 files, 18,404 lines)
Line counts are of the file as it was just before deletion.

**Roots (6)**
| File | Lines |
|---|---|
| src/components/JobPdfSettingsModal.tsx | 1286 |
| src/components/JobRecordViewer.tsx | 173 |
| src/services/excelSyncService.ts | 631 |
| src/components/EquipmentSpreadsheetModal.tsx | 2598 |
| src/pages/CustomerSignPage.tsx | 510 |
| src/services/jobShareTokenService.ts | 257 |

**Spreadsheet family, unreachable (40)**, each with every importer it had. "(deleted)" means
the importer is itself on this list.
| File | Lines | Importers |
|---|---|---|
| src/components/CreateSpreadsheetDialog.tsx | 94 | none |
| src/components/DesktopSpreadsheetViewer.tsx | 280 | SpreadsheetViewerModal (deleted) |
| src/components/FormulaVerificationModal.tsx | 503 | EquipmentSpreadsheetModal (deleted) |
| src/components/RealtimeSpreadsheetModal.tsx | 37 | none |
| src/components/SpreadsheetModal.tsx | 70 | RealtimeSpreadsheetModal (deleted) |
| src/components/SpreadsheetProtectionSettingsModal.tsx | 198 | none |
| src/components/SpreadsheetTemplateManagerModal.tsx | 929 | none |
| src/components/SpreadsheetViewer.tsx | 318 | SpreadsheetViewerModal (deleted) |
| src/components/SpreadsheetViewerModal.tsx | 171 | none |
| src/modules/spreadsheet/components/FormattingToolbar.tsx | 173 | components/index.ts (deleted) |
| src/modules/spreadsheet/components/FormulaAutocomplete.tsx | 346 | none |
| src/modules/spreadsheet/components/FormulaGuideModal.tsx | 240 | none |
| src/modules/spreadsheet/components/HighlightedFormulaInput.tsx | 184 | none |
| src/modules/spreadsheet/components/index.ts | 17 | EquipmentSpreadsheetModal, SpreadsheetTemplateManagerModal, SpreadsheetPage (all deleted) |
| src/modules/spreadsheet/components/SpreadsheetEditorCore.tsx | 124 | components/index.ts (deleted) |
| src/modules/spreadsheet/components/SpreadsheetGrid.tsx | 1411 | components/index.ts, SpreadsheetEditorCore (deleted) |
| src/modules/spreadsheet/components/SpreadsheetToolbar.tsx | 145 | components/index.ts, SpreadsheetEditorCore (deleted) |
| src/modules/spreadsheet/components/TrebSpreadsheetTab.tsx | 204 | none |
| src/modules/spreadsheet/models/index.ts | 15 | type-only from EquipmentSpreadsheetModal, SpreadsheetTemplateManagerModal, SpreadsheetPage (deleted) |
| src/modules/spreadsheet/models/MeasurementModel.ts | 402 | models/index.ts (deleted) |
| src/modules/spreadsheet/models/UncertaintyModel.ts | 492 | models/index.ts; type-only from uncertaintyEngine (deleted) |
| src/modules/spreadsheet/pages/SpreadsheetPage.tsx | 336 | none |
| src/modules/spreadsheet/services/formulaParser.ts | 1075 | formulaValidationService; type-only from formulaErrorHelper (deleted) |
| src/modules/spreadsheet/services/formulaValidationService.ts | 352 | none |
| src/modules/spreadsheet/services/spreadsheetService.ts | 270 | SpreadsheetPage (deleted) |
| src/modules/spreadsheet/services/uncertaintyEngine.ts | 510 | none |
| src/modules/spreadsheet/utils/columnDefinitions.ts | 274 | none |
| src/modules/spreadsheet/utils/dataFormatConverter.ts | 346 | EquipmentSpreadsheetModal (deleted) |
| src/modules/spreadsheet/utils/formulaErrorHelper.ts | 202 | formulaValidationService (deleted) |
| src/modules/spreadsheet/utils/formulaHighlighter.ts | 239 | HighlightedFormulaInput (deleted) |
| src/modules/spreadsheet/utils/formulaShifter.ts | 200 | EquipmentSpreadsheetModal (deleted) |
| src/modules/spreadsheet/utils/spreadsheetSessionUtils.ts | 25 | EquipmentSpreadsheetModal, SpreadsheetTemplateManagerModal (deleted) |
| src/modules/spreadsheet/utils/statsUtils.ts | 377 | uncertaintyEngine (deleted) |
| src/modules/spreadsheet/utils/tabMigration.ts | 229 | EquipmentSpreadsheetModal, FormulaVerificationModal, SpreadsheetTemplateManagerModal, formulaVerificationService, spreadsheetPdfService (all deleted) |
| src/modules/spreadsheet/utils/zeroCorrection.ts | 192 | only its own test (deleted, see Prompt errors 1) |
| src/services/formulaVerificationPdfService.ts | 477 | FormulaVerificationModal (deleted) |
| src/services/formulaVerificationService.ts | 518 | FormulaVerificationModal; type-only from formulaVerificationPdfService (deleted) |
| src/services/spreadsheetDataCompression.ts | 96 | none |
| src/services/spreadsheetPdfService.ts | 684 | EquipmentSpreadsheetModal (deleted) |
| src/services/spreadsheetProtectionService.ts | 84 | SpreadsheetProtectionSettingsModal (deleted) |

**Spreadsheet family, test (1)**
| File | Lines | Tests |
|---|---|---|
| src/modules/spreadsheet/utils/__tests__/zeroCorrection.test.ts | 110 | 4 |

**Spreadsheet family, KEPT (reachable; the PDF certificate path)**
- src/modules/spreadsheet/models/SpreadsheetModel.ts
- src/modules/spreadsheet/services/spreadsheetEngine.ts
- src/modules/spreadsheet/utils/trebDocumentUtils.ts
- src/services/spreadsheetTemplateService.ts
- src/modules/pdf-template-builder/components/sections/SpreadsheetSection.tsx

### Stop checks (2e)
- Delete-list file reachable after (b): **none.**
- `pdfTemplateRenderer.ts` or anything it reaches deleted: **none.** It is reachable
  before and after; its 53-module closure contains no listed file.
- File outside ROOTS + SPREADSHEET FAMILY on the list: **none.**
- Extra check (needed for tsc and tests): kept files that import a listed file. Only
  `App.tsx:8` (removed in Task 3) and `zeroCorrection.test.ts` (Prompt errors 1).

### Type-only imports touching the listed or family files
Type-only edges in all of `src/`: 379. Those touching the list or the family:
- **From kept files:**
  - `spreadsheetEngine.ts:9`, `trebDocumentUtils.ts:6` → `SpreadsheetModel.ts` (kept)
  - `spreadsheetTemplateService.ts:22` → `modules/spreadsheet-templates/types.ts`; `:23` → `types/index.ts`
  - `SpreadsheetSection.tsx:5` → `pdf-template-builder/components/sections/types.ts`
- **From the deleted test:** `zeroCorrection.test.ts:2` → `SpreadsheetModel.ts` (kept).
- **From deleted files only (gone with them):**
  - into the list: `EquipmentSpreadsheetModal:14`, `SpreadsheetTemplateManagerModal:14,15`, `SpreadsheetPage:8` → `models/index.ts`; `components/index.ts:7,10,13,16` → its four components; `uncertaintyEngine:14` → `UncertaintyModel`; `formulaErrorHelper:6` → `formulaParser`; `formulaVerificationPdfService:7` → `formulaVerificationService`
  - into kept files: `types/index.ts`, `types/template.ts`, `SpreadsheetModel.ts` and `trebDocumentUtils.ts`, from many of the deleted files
- **No kept file has a type-only import of a deleted file.**
- Type-only links from reachable files to otherwise-unreachable files (all kept, none on the
  list): `pdf-template-builder/components/sections/types.ts`, `spreadsheet-templates/types.ts`,
  `pdf-renderers/rendererHelpers.ts`, `types/documentIndex.ts`.

### Listed but kept (2f)
**Other unreachable `src/` files, not deleted (59):**
- **components:** AuditTrail.tsx, common/DateInput.tsx, ComponentConfigModal.tsx, FileUpload.tsx, NotificationCenter.tsx, pdf/AlignmentToolbar.tsx, pdf/index.ts, pdf/PdfTemplateEditor.tsx, pdf/README.md, PdfComponentFieldModal.tsx, PdfPreviewDrawer.tsx, PdfPreviewModal.tsx, PdfPreviewViewer.tsx, PdfTemplateManager.tsx, PermissionDeniedModal.tsx, SettingsCardHelpTooltip.tsx, SignatureConsentModal.tsx, TemplateBasedPdfGenerator.tsx, TemplateBuilder.tsx, TemplateManager.tsx, TemplateSelectionModal.tsx, UserAvatarModal.tsx
- **dataLifecycle:** DEPLOYMENT.md, README.md
- **hooks:** useCustomers.tsx, useDebouncedPreview.ts, useFormulaEngine.tsx, useSettingsAccess.tsx
- **modules:** pdf-template-builder/components/index.ts, pdf-template-builder/components/sections/FormControlsSection.tsx, pdf-template-builder/components/sections/types.ts (type-only use), pdf-template-builder/index.ts, spreadsheet-templates/types.ts (type-only use; its directory is not under `modules/spreadsheet/`, so not in the family)
- **services:** formulaEngine.ts, moduleComponentScraper.ts, orphanDetectionService.ts, pdf-renderers/rendererHelpers.ts (type-only use), pdfModuleRegistry.ts, pdfService.ts, pdfTemplateAuditService.ts, pdfTemplateValidationService.ts, templateApplicationService.ts, templateService.ts, userAvatarService.ts
- **types:** documentIndex.ts (type-only use), hot-formula-parser.d.ts, jspdf-autotable.d.ts, linebreak.d.ts, pdfModules.ts, pdfTemplate.ts, vitest.d.ts. The `.d.ts` files are ambient declarations picked up by tsconfig, not by import.
- **utils:** calibrationPointParser.ts, compression.ts, equipmentIdBackfill.ts (used by `scripts/`), equipmentTypeNameReport.ts (used by `scripts/`), pageHeaderFromRoute.ts, pdfAlignmentHelpers.ts, pdfTrebVerification.ts, validationHelpers.ts

Note: `src/components/NotificationCenter.tsx` is unreachable but has uncommitted changes from
an earlier phase.

**`package.json` dependencies with no importer in `src/`, `scripts/` or the root configs:**
`@handsontable/react`, `handsontable`, `dompurify`, `uuid`, `zustand`, `@types/jszip`.
None of these was used by a deleted file either; they were already unused before 46F.
`dompurify` still ships in the build (the `purify.es` chunk), pulled in by another library,
so removing it from `package.json` may not shrink anything. Not changed (no `package.json`
change allowed).

## Task 3 — Delete
- The 47 files were removed with plain file deletion (`rm`, not `git rm`). All 47 were
  tracked at HEAD `3158461`, so any of them can be restored from git.
- Three directories became empty and were removed with `rmdir` (works only on empty
  directories): `src/modules/spreadsheet/components/`, `…/pages/`, `…/utils/__tests__/`.
  What remains under `src/modules/spreadsheet/` is the 3 kept files.
- **Uncommitted edits lost with two deleted files:** `EquipmentSpreadsheetModal.tsx` (7
  lines) and `CustomerSignPage.tsx` (11 lines) had uncommitted changes. They were only the
  Phase 45G garbled-text fixes (e.g. `â”€â”€` → `──`, `â€¦` → `…`). A patch was saved to the
  session scratchpad before deleting (`46f-uncommitted-edits-of-deleted-files.patch`); the
  scratchpad is temporary.
- No kept barrel file re-exported a deleted file: both spreadsheet barrels were themselves
  on the list.
- `SpreadsheetToolbar.tsx` was on the list, so the comment edit did not apply.

### Diff — `src/App.tsx` (the file had no other uncommitted changes)
```diff
@@ -5,7 +5,6 @@ import { PermissionProvider } from './contexts/PermissionContext';
 import { PdfSettingsProvider } from './contexts/PdfSettingsContext';
 import { CompanyInfoProvider } from './contexts/CompanyInfoContext';
 import { LoginPage } from './components/LoginPage';
-import { CustomerSignPage } from './pages/CustomerSignPage';
 import { PublicServiceRequestPage } from './pages/PublicServiceRequestPage';
 import { Layout } from './components/Layout';
 import { JobsPage } from './pages/JobsPage';
@@ -86,7 +85,6 @@ const AppContent: React.FC = () => {
       <Routes>
         {/* Public Routes */}
         <Route path="/login" element={<LoginPage />} />
-        <Route path="/customer-sign/:token" element={<CustomerSignPage />} />
         <Route path="/request-service" element={<PublicServiceRequestPage />} />
```
`/customer-sign/…` now falls through to the catch-all `<Route path="*">` (`App.tsx:177`).
That route redirects to `/jobs`, which sends a signed-out visitor to `/login`.

## Task 4 — `firestore.rules`
`firestore.rules` already had uncommitted changes from earlier phases. The diff below is
against a copy taken just before this edit, so it shows only Phase 46F.
```diff
@@ -862,41 +862,11 @@
       allow write: if request.auth != null;
     }
 
-    // Job Share Tokens — temporary customer-signing links
-    // Public get, staff-only list: the unauthenticated CustomerSignPage opens ONE token by its
-    //   random id (get). Listing is restricted to signed-in staff, because every token carries a
-    //   jobSnapshot (customer, contact, equipment) and a public list would expose all of them.
-    // Authenticated create: only logged-in staff may generate signing links.
-    // Unauthenticated update: the customer-sign page (no auth) may set ONLY
-    //   `customerSignature` and `used` on a token that is not yet used and not expired.
-    // Authenticated delete: staff can clean up consumed tokens after importing.
+    // Job Share Tokens — CLOSED (Phase 46F).
+    // The remote customer-signing link feature was removed in Phase 46F; customers sign
+    // on-site in the job form. Any remaining documents are kept but unreachable from the app.
     match /jobShareTokens/{tokenId} {
-      // Anyone can fetch a single token by id (needed for the public sign page)
-      allow get: if true;
-      // Only authenticated users can list/query tokens
-      allow list: if request.auth != null;
-
-      // Only authenticated users can create tokens
-      allow create: if request.auth != null;
-
-      // Customers (unauthenticated) can update ONLY to record their signature
-      // Conditions:
-      //  1. Token is not yet used
-      //  2. Token has not expired (expiresAt > now)
-      //  3. Only the allowed fields are being changed
-      allow update: if (
-        // Unauthenticated signing — restrict to signature fields only
-        !resource.data.used &&
-        resource.data.expiresAt > request.time &&
-        request.resource.data.diff(resource.data).affectedKeys()
-          .hasOnly(['customerSignature', 'used'])
-      ) || (
-        // Authenticated staff can update freely (e.g. manual cleanup)
-        request.auth != null
-      );
-
-      // Only authenticated users can delete tokens
-      allow delete: if request.auth != null;
+      allow read, write: if false;
     }
```
The old header comment (865–872) described the removed rules, so it was replaced along with
the block. The only wildcard match in the file is the deny-all default
(`match /{document=**}`, `allow read, write: if false`), so nothing else reopens the
collection. The rules were not compiled or deployed in this session.

## Task 5 — Checks
| | Before | After |
|---|---|---|
| `npm test` | 105 files / 2165 tests | **104 files / 2161 tests**, all pass |
| `npx tsc --noEmit` | exit 0 | **exit 0** |
| `npm run build` | built | **built** (main chunk 5,009.88 kB → 4,996.83 kB; CSS 72.91 → 68.74 kB) |

- **Missing tests:** only `src/modules/spreadsheet/utils/__tests__/zeroCorrection.test.ts`
  (4 tests). 2165 − 4 = 2161.
- **Base-name grep in `src/`** for each of the 45 non-index base names: **no import, re-export,
  `import()` or `vi.mock` of any deleted file remains.**
- **Plain-word mentions left in kept files:**
  - `SpreadsheetGrid` is named in comments only, at `src/modules/recorder/components/RecordingGrid.tsx:9,52`, `src/services/recordingGridDocument.ts:13` and `src/modules/spreadsheet/utils/trebDocumentUtils.ts:743`. These are stale comments; editing them was outside this phase's allowed files.
  - `columnDefinitions` matches only as a property name in kept code.
- No mention of `customer-sign`, `jobShareToken`, `excelSync`, `JobPdfSettings` or
  `JobRecordViewer` remains in `src/` or `functions/src/`.
- The on-site customer signature in `JobModal.tsx` (`customerSignature`, the signature modal)
  is untouched.

## Prompt errors found
1. **Rules 2c and 2d conflict on `zeroCorrection`.**
   - Rule (c) deletes `modules/spreadsheet/utils/zeroCorrection.ts`, which no app code reaches.
   - Its test imports it plus `SpreadsheetModel.ts` (kept, type-only import), so rule (d)
     keeps the test.
   - A kept test importing a deleted file breaks `npm test`, and kept tests may not be edited.
   - **Owner decision (in session): delete both**, treating the type-only import as not
     counting (consistent with "ignore type-only imports"). This is the only change from the
     strict text.
2. **Fact 3 line numbers:** the `jobShareTokens` block is at `firestore.rules` 873–900 (its
   header comment starts at 865), not ~847–880. The content matched the description.
3. **Fact 5, "16 dynamic import() / import.meta.glob uses":** the grep gives 16 matching
   lines in non-test `src/`, but 3 are comments in `moduleComponentScraper.ts` (lines 3, 37,
   43). That leaves 13 real sites:
   - 11 `import('literal')` (two of them packages: `exceljs`, `mammoth`);
   - 1 `import.meta.glob('../components/builtin/**/*.tsx')`, which matches 0 files
     (`src/components/builtin/headerFooter/` is empty);
   - 1 `import(componentPath)` with a runtime path (`moduleComponentScraper.ts:81`), which Vite
     cannot resolve to a source file.

   `moduleComponentScraper.ts` itself has no importer. None of this changed the result.
4. **Task 3, SpreadsheetToolbar comment:** not applicable. `SpreadsheetToolbar.tsx` is itself
   unreachable and was deleted.
5. **Not in the prompt:** two deleted files carried uncommitted Phase 45G text fixes (see
   Task 3). Nothing of value was lost.

All other facts (1, 2, 4, 6) checked out as stated: the line counts, `App.tsx:8` and `:89`,
`jobShareTokens` mentioned nowhere else in `src/` or `functions/src/`, the
pdfTemplateRenderer imports, and no test importing a root.

## Owner deploy steps
1. Hosting, the usual way (the hosting predeploy runs tests and the build).
2. Then `firebase deploy --only firestore:rules`.
3. Optional, after both: delete the `jobShareTokens` collection in the Firebase console. It
   holds old job snapshots that nothing uses.

## Owner checks (after deploy)
- (a) Open a job, then Preview PDF / Generate PDF with a certificate template: it works as
  before.
- (b) `/customer-sign/anything` now goes to the jobs page, or to the login page when signed
  out (catch-all route).
- (c) The on-site customer signature in the job form still works.
