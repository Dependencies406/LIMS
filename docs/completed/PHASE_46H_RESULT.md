# Phase 46H — Result: toast follow-ups and the last unused packages

Date: 2026-10-06 · Model: Claude Sonnet 5.5 · Nothing deployed, committed or pushed.

## Summary
- Company information: one green message on success; the parent no longer raises toasts.
- Document index: a failed save shows the inline red box only.
- Public request form: no "Equipment information loaded from database" and no "Service
  request created successfully!" toast. Staff mode is unchanged.
- `JobAssignmentModal.tsx` comment corrected (code unchanged).
- `hot-formula-parser`, `lz-string` and `@types/uuid` uninstalled; `src/types/hot-formula-parser.d.ts` deleted.
- Tests **104 files / 2160 tests before and after**. `tsc` and the build are clean. No test was
  modified and none added (see Task 7).

## Pre-work (CLAUDE.md RULE 3/4/8)
| Check | Result |
|---|---|
| Working directory | `C:\Users\seela\Desktop\LIMS-New` |
| Stop gate | HEAD `3158461`; `docs/completed/PHASE_46G_RESULT.md` and `src/hooks/__tests__/useToast.test.tsx` present |
| `git branch` | `* feature/trace-ui` (others: feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git worktree list` | one worktree only: `C:/Users/seela/Desktop/LIMS-New  3158461 [feature/trace-ui]` |
| `git log --oneline -3` | `3158461` Phase 45A… / `f7ea8af` docs: move phase prompts… / `2bd2494` checkpoint: Phases 38-44… |
| `git status` | 182 entries at start (uncommitted Phase 38–46G work, as expected) |
| node processes | 4 × PDF-viewer MCP server (`C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\…\server-pdf\dist\index.js`); **Vite dev server running**: PID 19652 `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (parent PID 22692 `npm run dev`). It serves this folder, so the edits are live there. |

## Task 1 — Baseline
`npm test` 104 files / 2160 passed · `npx tsc --noEmit` exit 0 · `npm run build` built, exit 0.

## Tasks 2–5 — Diffs
Line numbers below are where the code now sits. Diffs are against copies taken just before
each edit, so they show only Phase 46H. Line endings were kept (`SettingsPage.tsx` is CRLF,
the others LF).

```diff
--- a/src/pages/SettingsPage.tsx
+++ b/src/pages/SettingsPage.tsx
@@ -149,15 +149,12 @@
     }
   };
 
+  // No toasts here and no catch: CompanyInfoSettingsModal raises the one success
+  // message after this resolves, and its own catch raises the error if this throws.
+  // The modal also closes itself on success (Phase 46H).
   const handleCompanyInfoSave = async (info: any) => {
-    try {
-      updateCompanyInfo(info);
-      await refreshCompanyInfo();
-      showSuccess('Company information saved');
-      setShowCompanyInfo(false);
-    } catch {
-      showError('Failed to save company information');
-    }
+    updateCompanyInfo(info);
+    await refreshCompanyInfo();
   };
 
   // ── Render ────────────────────────────────────────────────────────────────
--- a/src/components/DocumentIndexEditorModal.tsx
+++ b/src/components/DocumentIndexEditorModal.tsx
@@ -388,7 +388,6 @@
       console.error('[document_index] save failed', e);
       const msg = e?.message || 'Failed to save document.';
       setSaveError(msg);
-      showError(msg);
     } finally {
       setLoading(false);
     }
--- a/src/components/ServiceRequestModal.tsx
+++ b/src/components/ServiceRequestModal.tsx
@@ -327,7 +327,8 @@
             : { ...base, note: equipment.notes || '' };
           return { ...prev, equipment: newEquipment };
         });
-        success('Equipment information loaded from database');
+        // Public form: the fields visibly fill in, and the wording is for staff (Phase 46H).
+        if (!standalone) success('Equipment information loaded from database');
       }
     } catch (err) {
       // Equipment not found, continue with manual entry
@@ -544,7 +545,8 @@
       // Create service request (allow without authentication for public access)
       await serviceRequestService.createServiceRequest(requestPayload, currentUser?.uid || undefined);
 
-      success('Service request created successfully!');
+      // Public form: the page shows its own "Request Submitted!" view (Phase 46H).
+      if (!standalone) success('Service request created successfully!');
       setTimeout(() => {
         onSuccess();
         handleClose();
--- a/src/components/JobAssignmentModal.tsx
+++ b/src/components/JobAssignmentModal.tsx
@@ -52,8 +52,8 @@
   const [selectedStaffId, setSelectedStaffId] = useState<string>('');
   const [message, setMessage] = useState('');
   const [expectedFinishDate, setExpectedFinishDate] = useState<string>('');
-  // Shown here, not as a toast: a toast raised from this component's own
-  // useToast() is never rendered (Phase 46E).
+  // Shown inline here rather than as a toast. This is a leftover of Phase 46E, when
+  // toasts raised outside App were never drawn; since Phase 46G they are.
   const [error, setError] = useState('');
 
   // Every active user can be picked, the person assigning included (Phase 46E,
```

### How each fix works
- **Task 2 (company info).**
  - `CompanyInfoSettingsModal.handleSave` is untouched: it saves, awaits `onSave`, raises one
    "Company information saved", and calls `onClose()` itself. Its `catch` raises "Failed to
    save company information", and the modal stays open so the user can retry.
  - The parent's `handleCompanyInfoSave` now only updates the context and refreshes. The
    `setShowCompanyInfo(false)` call is gone because the modal closes itself via
    `onClose` (`SettingsPage.tsx:358`), which avoids a double close.
  - What is saved does not change: the save itself is `saveCompanyInfoWithLogo` in the modal.
- **Task 3.** Only the `showError(msg)` call at the end of the save `catch` was removed. The
  red box (`saveError`, drawn at `DocumentIndexEditorModal.tsx:415-418`) stays. The two upload
  errors at `:617` and `:721` are separate and unchanged.
- **Task 4.** Both toasts are now `if (!standalone) …`. Errors are unchanged (inline `setError`).
  "New customer created automatically" is untouched (fact 3).
- **Task 5.** Comment only.

## Task 6 — Packages
- **Search:** `hot-formula-parser`, `lz-string`/`LZString` and `uuid` in `src/`, `scripts/`,
  `functions/src`, `functions/package.json`, `index.html`, `vite.config.ts`, `tsconfig.json`,
  `tailwind.config.js`, `postcss.config.js` and `firebase.json`. The **only** hit was the
  ambient declaration `src/types/hot-formula-parser.d.ts` itself, so nothing uses them.
- `src/types/hot-formula-parser.d.ts` deleted (plain deletion; tracked at HEAD).
- `npm uninstall hot-formula-parser lz-string @types/uuid`, run once in the repo root, exit 0.
- `package.json` and `package-lock.json` had changes from 46G, so the diffs here are against
  copies taken just before this uninstall.

`package.json`:
```diff
     "grapheme-splitter": "^1.0.4",
-    "hot-formula-parser": "^4.0.0",
     "html2canvas": "^1.4.1",
@@
     "linebreak": "^1.1.0",
-    "lz-string": "^1.5.0",
     "mammoth": "^1.12.0",
@@
     "@types/react-dom": "^18.0.11",
-    "@types/uuid": "^9.0.3",
     "@vitejs/plugin-react": "^4.0.0",
```
`package-lock.json`: −53 / +1 lines (this phase only).
- **Removed (6):** @handsontable/formulajs@2.0.2, @types/uuid@9.0.8, bessel@1.0.2,
  hot-formula-parser@4.0.0, jstat@1.9.6, tiny-emitter@2.1.0.
- **Added: none. Version changes: none.**
- **Flag-only change (1):** `lz-string` is now marked `dev`. It is **still installed**
  because `@testing-library/dom@10.4.1` (a dev dependency) needs it. Only the direct
  dependency was removed, as asked.

## Task 7 — Checks
| | Before | After |
|---|---|---|
| `npm test` | 104 files / 2160 | **104 files / 2160**, all pass |
| `npx tsc --noEmit` | exit 0 | **exit 0** |
| `npm run build` | built | **built**, exit 0 |

- No existing test was modified.
- **No test added.** The standalone form's toasts live inside `checkEquipmentBySerialNumber` and
  the submit handler of `ServiceRequestModal`. No existing test renders that modal
  (`PendingJobsPageRequestGates.test.tsx` mocks it out). Rendering it needs the equipment,
  customer, request-number and service-request services mocked and a valid form filled, so a
  test would not be "cheap" as the prompt requires. The two changes are one-line guards.
- **Browser check:** the dev server still serves `/request-service` after the uninstall (page
  title and 23 inputs present, no module or import errors in the console). No toast was
  raised, since that needs writing data or a signed-in session.

## Prompt errors found
1. **Fact 1, "on error raises the failure WITHOUT rethrowing, so the modal then also shows
   success" — correct as code, but it could not actually happen.** In `CompanyInfoContext.tsx`
   `updateCompanyInfo` is just a state setter, and `refreshCompanyInfo` →
   `loadCompanyInfo` catches its own errors (it only sets an `error` string). The parent's
   `catch` therefore never fires. The duplicate green toast was the real bug. The change
   still does what the prompt asked and makes the failure path correct if either function ever
   starts throwing.
2. **Task 2, "on failure ONLY the red one":** a failure in `saveCompanyInfoWithLogo` is caught by
   the modal, which was already correct. Nothing needed changing there.
3. **Task 6 wording, `uuid` types:** `@types/uuid` is the only `uuid`-related package left in
   `package.json`; the `uuid` package itself was removed in 46G.
4. All other facts (2, 3, 4, 5) matched as stated: line positions, the `!standalone` guard around
   "New customer created automatically", and no importer of the three packages.

## Owner deploy
1. **Hosting only** (the usual way; no rules, no functions).
2. Then reload LIMS tabs.

## Owner checks (after deploy)
- (a) Settings → Company information → Save: **one** green "Company information saved".
- (b) Document index: a failed save shows the red box only. Skip if you cannot cause a failure
  safely.
- (c) Public request form: look up a serial number and submit; no toast, just the "Request
  Submitted!" page.
