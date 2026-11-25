# Phase 80I2C — RESULT (Hide archived templates on the Template Verification list)

Built 2026-11-22. Nothing committed, pushed or deployed.

## 1. Pre-work
- `git branch`: `feature/trace-ui` (current); HEAD `4cf4cb4`.
- Worktrees: `C:/Users/seela/Desktop/LIMS-New` (4cf4cb4 [feature/trace-ui]) and
  `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b` (0a77e73) — not touched.
- `git status --short`: 203 lines (as expected).
- node processes: `npm run dev` (PID 3968) and vite (PID 13384) from
  `C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js`. Nothing runs from LIMS-New-Backup.

## 2. Baseline
- Stale-file check (modified after PHASE_80I2B_RESULT.md, 2026-11-20 16:59:46): empty.
- vitest: 313 files, 1 failed / 5733 tests, 1 failed. tsc exit 0.
- The failure was NOT the known `phase79dCorrections` 3c but
  `src/services/__tests__/phase80dPlatformValidationField.test.tsx` ("signDossier refuses while the field is null…"):
  `Validation record 'force-iso-7500-1-rev3_v3' changed since you opened it` (viewed updatedAt …44.194Z, current …44.198Z —
  4 ms apart; looks like a timestamp race, not proven). Run alone: 19/19 passed.
  Per the prompt I stopped and reported; the owner answered "Yes, continue".

## 3. Files touched
| File | Lines before -> after | LF kept |
|---|---|---|
| `src/pages/TemplateVerificationListPage.tsx` | 162 -> 185 | yes (CR 0) |
| `src/pages/__tests__/phase80i2bListAndMenu.test.tsx` | 245 -> 244 | yes (CR 0) |
| `src/pages/__tests__/phase80i2cHideArchived.test.tsx` (new) | 0 -> 180 | yes (CR 0) |
| `docs/PHASE_80I2C_RESULT.md` (new) | — | — |

Both edited files are untracked in git, so `git diff` shows nothing; the diffs below are written from the edits.

### Page diff (`TemplateVerificationListPage.tsx`)
```diff
@@ header comment
+ * Phase 80I2C (ruling V86): templates whose status is 'archived' are hidden by
+ * default; the tick box "Show archived templates (n)" shows them (not remembered).
+ *
  * Reads only the records' version, correctionNo and status: no app value, plan
@@ LIST_TEXT
   noVerification: 'No verification',
+  allArchived: 'Every listed template is archived. Tick Show archived templates to see them.',
 } as const;
@@ component state
   const [error, setError] = useState<string | null>(null);
+  const [showArchived, setShowArchived] = useState(false);
@@ after the load effect
+  const archivedCount = (rows ?? []).filter((r) => r.template.status === 'archived').length;
+  const shownRows = (rows ?? []).filter((r) => showArchived || r.template.status !== 'archived');
@@ render, where rows.length > 0
-          rows.length > 0 && (
-            <div className="rounded-xl border ...">
+          rows.length > 0 && (
+            <>
+            {archivedCount > 0 && (
+              <label className="flex items-center gap-2 text-sm text-gray-700">
+                <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
+                {`Show archived templates (${archivedCount})`}
+              </label>
+            )}
+            {shownRows.length === 0 && <p className="text-sm text-gray-600">{LIST_TEXT.allArchived}</p>}
+            {shownRows.length > 0 && (
+            <div className="rounded-xl border ...">
 ...
-                  {rows.map((row) => (
+                  {shownRows.map((row) => (
 ...
             </div>
+            )}
+            </>
           )
```
The filter compares `template.status === 'archived'` and nothing else. `load()`, the reads and the sort are unchanged.
The new JSX wrapper lines are not re-indented, to keep the diff small.

### Task 2 — the two existing expectations (`phase80i2bListAndMenu.test.tsx`)
```diff
@@ line 195 (rows test)
-      ['C prepared', 'archived', 'v1', 'Prepared'],
@@ line 206 (count test; line 205 after the deletion)
-    await waitFor(() => expect(screen.getAllByTestId('verification-row').length).toBe(7));
+    await waitFor(() => expect(screen.getAllByTestId('verification-row').length).toBe(6));
```

## 4. New tests — `phase80i2cHideArchived.test.tsx`, 5 tests
- a: by default an archived row is not shown; active, draft-status (version 2) and unreadable-record rows are
- b: the box reads "Show archived templates (2)"; ticking shows both in name order with "archived" in column 2;
  unticking hides them; getAllTemplates / getAllVersions / listForTemplate call counts unchanged
- c: no archived template: no box
- d: only archived templates: the 1d sentence and the box; ticking shows them
- e: no published template at all: the "none" sentence, no box

Targeted run of this file and the 80I2B list test: 16/16 passed.

## 5. Final checks
- `npx vitest run --reporter=dot`: 314 files passed (314), 5738 tests passed (5738), 0 failed, exit 0
  (the two flakes seen in the 80I2B run and the baseline did not occur this time).
- `npx tsc --noEmit`: exit 0.
- `npm run build`: exit 0 ("built in 24.47s"; the usual chunk-size warning only).
- `git status --short` is now 204 lines before this RESULT file (203 + the new test file).

## 6. Deviations and prompt errors
1. The baseline failed in `phase80dPlatformValidationField` (4 ms timestamp race in `signDossier`'s "changed since you
   opened it" check), a different flake from the one the prompt names. It passed alone and in the final run. The owner
   ruled to continue. The flake is worth a separate look (a fake-clock or tolerance fix), not done here.
2. The Task 2 quotes are indented 4 spaces more than the file (markdown list indentation): line 195 sits at 6 spaces in the
   file and line 206 at 4. The text is identical, so I treated them as exactly as quoted. My first edit with the quoted
   8 spaces did not match and was redone at the file's indentation.
3. The prompt says to show "both diffs": `git diff` is empty because the file is untracked (80I2B is uncommitted), so the
   diffs above are reconstructed from the edits.
4. No other prompt fact was found wrong: lines 195 and 206, the 7 -> 6 count and the 203 status lines matched.
5. Not done here: the owner's browser check (Done-when item 3) on the dev server.
