# Phase 56 — RESULT: Record button and Record page open to every signed-in user

Date: 2026-10-22 · Branch: `feature/trace-ui` (HEAD `1d40ce8` + uncommitted Phase 55 work) · Nothing committed.

## Pre-work (CLAUDE.md RULE 3/4/8)
- `git branch`: `* feature/trace-ui` (others: feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142)
- `git worktree list`: one worktree only — `C:/Users/seela/Desktop/LIMS-New  1d40ce8 [feature/trace-ui]`
- `git status` at start: ` M src/components/JobModal.tsx` (Phase 55) plus untracked Phase 55 files and the Phase 56 prompt/status docs. Left alone.
- Dev server: port 5173 listening, PID 24596, `node ...\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (parent `npm run dev`, PID 31592). It runs from `C:\Users\seela\Desktop\LIMS-New`. Nothing runs from LIMS-New-Backup. The other node processes are the pdf-viewer MCP server (npx), unrelated.

## Task 1 — Gate
- Baseline `npm test`: **229 files / 3961 tests passed**. `npx tsc --noEmit`: **exit 0, no errors**. Matches the prompt.
- G1 found by content: `src/App.tsx:105-113` (comment `Recording sheet (Admin Only while the recorder is in development)`, route wrapped in `<AdminRoute>`).
- G2 found by content: `src/components/JobModal.tsx:2979-2980` (comment plus `{isAdmin && currentJob?.id && eq.id ? (`).
- Nesting: the record route is a child of the route at `App.tsx:91-98`, `path="/"` with `element={<ProtectedRoute><Layout /></ProtectedRoute>}`. `ProtectedRoute` (`App.tsx:51`) returns `<Navigate to="/login" replace />` when there is no `currentUser`. Signed-out users are still sent to /login after `AdminRoute` is removed.
- Other `AdminRoute` users in App.tsx: lines 149, 159, 167, 177 (definition at 55). Component kept.
- Other `isAdmin` users in JobModal.tsx: destructuring at :183 and the status dropdown at :1877. Kept.
- Only other mentions of `AdminRoute` in src/: a comment at `RecordEntryPage.tsx:197` and the header comment of the 49C test (rewritten in Task 3).

## Task 2 — Gates removed
`git diff -- src/App.tsx`:
```
-          {/* Recording sheet (Admin Only while the recorder is in development) */}
-          <Route
-            path="jobs/:jobId/items/:itemId/record"
-            element={
-              <AdminRoute>
-                <RecordEntryPage />
-              </AdminRoute>
-            }
-          />
+          {/* Recording sheet — every signed-in user (Phase 56, owner decision 2026-10-22); actions inside are gated by role permissions */}
+          <Route path="jobs/:jobId/items/:itemId/record" element={<RecordEntryPage />} />
```
The route is now written on one line, like its neighbours (`jobs`, `jobs/:jobId`). The path and element are unchanged apart from the removed wrapper.

`git diff -- src/components/JobModal.tsx`, **my hunk only** (`@@ -2886,2 +2979,2 @@`). The other five hunks (`@@ -29`, `-1301`, `-1691`, `-2898`, `-3459`) are Phase 55 and were there before this phase.
```
-                    {/* Admin-only while the recorder is in development (owner decision 2026-10-08). */}
-                    {isAdmin && currentJob?.id && eq.id ? (
+                    {/* Every signed-in user (Phase 56, owner decision 2026-10-22). */}
+                    {currentJob?.id && eq.id ? (
```

## Task 3 — Pinned test (`JobModal.phase49c.test.tsx`, pre-approved D3)
```
- * Phase 49C — the Record button on the Job item card is admin only.
+ * Phase 49C added the Record button on the Job item card; Phase 56 opened it
+ * to every signed-in user.
  *
- * Admin sees it and it opens /jobs/<jobId>/items/<itemId>/record; a non-admin
- * does not see it. The route guard (AdminRoute in App.tsx) is not covered here:
- * App has no render test, so the owner's browser check covers it.
+ * Admin and non-admin both see it, and it opens /jobs/<jobId>/items/<itemId>/record.
+ * The App route guard has no render test (App has no render test), so the
+ * owner's browser check covers it.

-describe('JobModal — Record button on the item card (Phase 49C, admin only)', () => {
+describe('JobModal — Record button on the item card (Phase 49C, every signed-in user since Phase 56)', () => {

-  it('non-admin sees no Record button', () => {
+  it('non-admin sees one Record button per saved item', () => {
     setRole(false);
     renderJobOnItemsTab(savedJob, 2);
-    expect(screen.queryByTitle(RECORD_TITLE)).toBeNull();
+    expect(screen.getAllByTitle(RECORD_TITLE)).toHaveLength(2);
```
The other three tests, the mocks and `setRole` are unchanged. The new assertion cannot pass vacuously: `renderJobOnItemsTab` already checks that 2 item cards are on screen.

## Task 4 — Verify
- After: `npm test` **229 files / 3961 tests passed**; `npx tsc --noEmit` **exit 0**. Same as before, as expected (the test count did not change).
- `git status --short` / `git diff --stat -- src`: only `src/App.tsx`, `src/components/JobModal.tsx` and `src/components/__tests__/JobModal.phase49c.test.tsx` are modified. The untracked Phase 55 files were already present.
- No CR bytes in any of the three files (all LF), so the edits introduced no line-ending change.
- Not run in a browser: the route guard has no render test. The owner's check below covers it.

## Facts in the prompt that turned out wrong
None found. Line numbers, nesting, other `AdminRoute`/`isAdmin` users, and the test names and lines all matched. Not checked: the byte sizes of App.tsx and JobModal.tsx, and the claim that seven page tests render `RecordEntryPage` directly. The full suite passes either way.

## Owner's browser check
After `npm run build` + hosting deploy (no rules deploy needed):
1. **Before you test:** Settings → Users & Roles → Roles → Standard role → Calibration Records: check that **Commit** is ticked. The database refuses a Commit from a role without it, even if the button shows.
2. Sign in as a Standard user and open a saved Job. Each saved item card shows the Record button.
3. Click it. The Record page opens (it does not go back to Jobs).
4. On an item whose equipment type has a published template, type values and Commit. The Commit succeeds.
5. On that committed record, the Standard user cannot Review or Approve, and sees no Void button.
6. Sign in as Admin. Everything works as before.
