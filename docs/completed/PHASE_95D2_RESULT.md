# Phase 95D2 — RESULT: Excel Recorder, the Import screen on the record page

Date: 2026-12-08 · Branch `feature/trace-ui` · HEAD `53b74df` · nothing committed, nothing deployed.

No STOP was hit. The gate (Task 1) passed before Task 2 started, and each of its protections was shown to be
needed: six changed copies of the page, each with one protection taken out, each fail at least one gate test
(section 3). Two prompt points are imprecise and were handled inside RecordEntryPage.tsx (section 9, items 1-2):
`loadRecord` never throws, and the environment box holds a fifth copy of the Draft that the prompt did not list.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

| Check | Result |
|---|---|
| `git branch` | `* feature/trace-ui` (others: claude/phase-75-email-code-login-5aad3b, feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git rev-parse --short HEAD` | `53b74df` |
| `git worktree list` | `C:/Users/seela/Desktop/LIMS-New 53b74df [feature/trace-ui]`; `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b 0a77e73 (detached HEAD)` — the known leftover, not touched |
| `git status --short` (start) | **25 lines**, exactly the planner's list: modified src/pages/RecordEntryPage.tsx, src/pages/RecorderTemplateBuilderPage.tsx, src/services/calibrationRecordService.ts, src/services/recorderTemplateService.ts, src/services/templateVerification/templateImpact.ts, src/types/index.ts, storage.rules; untracked docs/PHASE_95D1_STATUS.md, docs/PHASE_95D2_PROMPT_EXCEL_IMPORT_SCREEN.md, docs/completed/PHASE_95A/95B/95C/95D1 PROMPT + RESULT (8 files), the seven src/services/__tests__/phase95a…/95b…/95c…/95d1… tests, src/services/excelRecorder/ |
| node processes | PID 45940 `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`; PID 23656 `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` |
| `netstat -ano` :5173 | `TCP [::1]:5173 [::]:0 LISTENING 23656` |
| Dev server folder | **C:\Users\seela\Desktop\LIMS-New**. The command line alone cannot prove the folder, so I probed a file only the main checkout has: `src/services/excelRecorder/excelRecorderImportService.ts` exists in the main folder, NOT in `LIMS-New-Backup` (which exists, nested inside the project) nor in the phase-75 worktree; `http://localhost:5173/src/services/excelRecorder/excelRecorderImportService.ts` -> HTTP 200 with `prepareExcelImport` in it. Nothing runs from LIMS-New-Backup. |
| storage.rules (not touched) | SHA-256 (CRLF -> LF) `49260387237a035f5eea25f7d89c822cf3b40a2fbfda31f1f776681fad21e3eb` = the prompt's on-disk value; 177 lines |

## 2. Baseline

HEAD equals 53b74df and the change list is **empty**, so the suite was NOT run at the start; the baseline is 95D1's
final counts: **350 files / 6414 tests, 0 failed, tsc exit 0**.

```
$since = 12/08/2026 21:53:21   (docs\completed\PHASE_95D1_RESULT.md LastWriteTime)
git ls-files -m -o --exclude-standard -- . ":(exclude)docs" | (newer than $since)
--- end list          <- nothing listed
```

## 3. The gate (Task 1c) — run alone, passed before Task 2

```
npx vitest run src/pages/__tests__/phase95d2ExcelImportPage.test.tsx
  Start at 22:23:02 (vitest: 22:23:05) — Test Files 1 passed (1) — Tests 12 passed (12) — Duration 9.29s — exit 0
```

Task 2 started only after this run. (A first run at 22:16:06 also passed 12/12; I then made the grid stand-in
stricter, see below, and added the environment-box check, and ran it again — the run above.)

**Proof the gate tests depend on each protection.** With the memory-noted mutation setup (a vitest config in the
session scratchpad whose Vite `load` hook serves an in-memory changed copy of RecordEntryPage.tsx; src/ never
touched, the dev server never reloaded), each mutant takes out ONE protection:

| Mutant | What is taken out | Gate tests that fail |
|---|---|---|
| 1 | `&& !importHold` in autosave's `enabled` | a, d (both templates): the typed rows are saved while the import is open |
| 2 | `clearLocalDraftBackup(...)` before the reload | b (both): "Unsaved changes found" shows after the import |
| 3 | `_${importReloadKey}` in the page grid's key | b (without directions): the grid keeps the pre-import rows |
| 4 | `liveRecalc.handleRowsChange / handleEnvironmentChange(reloaded…)` in the after-remount effect | b (without directions): no computed values on the remounted grid |
| 5 | `-${importReloadKey}` in the EnvironmentBlock key | b (both): the environment box still shows the old temperature |
| 6 | `_${importReloadKey}` in the DirectionPanel key | b (with directions): the panel grid keeps the pre-import rows |

Mutant 3 first SURVIVED: the grid stand-in copied from phase49f2 shows `props.rows` on every render, while the real
RecordingGrid reads `rows` only at mount (its file header). I changed the stand-in in the NEW test file to keep its
mount-time rows (`useState(() => props.rows)`), as the real grid does; after that mutant 3 fails test b. The
phase49f2 file is unchanged.

## 4. How each copy of the Draft and the pending autosave is handled

Line numbers are RecordEntryPage.tsx after this phase.

| Copy | Before the save | After a saved import | Where |
|---|---|---|---|
| Pending autosave (debounce timer) | Opening the modal sets `importHold`; autosave `enabled` turns false, so the hook's effect cleanup clears the timer and its next run returns early: no server save and no local backup while the modal is open. An in-flight save cannot be stopped, so the button is disabled while `autosave.isSaving` | The hold is released only in the after-remount effect, once state, grid and live-recalc hold the reloaded content; the first autosave after that can only carry the imported content | :714 (`enabled`), :1260-1263 (open), :737 (release), :2035 (button disabled) |
| Local backup (localStorage) | Not written during the hold (same `enabled`) | `clearLocalDraftBackup(window.localStorage, record.id)` — the storage `useDraftAutosave` uses (`browserStorage()` = `window.localStorage`) — BEFORE the reload, so `loadRecord`'s `findRecoverableDraft` finds nothing (no banner). After the release the hook writes the imported content as the new backup | :1280 |
| State (`state.record`, `rows`, `environment`, `directions`) | — | `await loadRecord()` reads the Job and the record again (`jobService.getJobById`, `resolveRecordForItem`) and sets all of them; the after-remount effect sets `rows` / `environment` / `directions` again from the reloaded record, so nothing a stale grid might have emitted in between survives | :1281, :726-743 |
| Grid (TREB, reads `rows` only at mount) | — | `setImportReloadKey(n + 1)`; the counter is in the grid key, so it remounts with `record.rows` of the reloaded record | :1290, :1820 |
| Direction panels (their own grid and live-recalc rows) | — | The counter is in each DirectionPanel's key: the whole panel remounts (grid + its `useLiveRecalculation`, whose mount effect recalculates). I did not use `setDirectionsResetKey`: it remounts only the panel's inner grid, and the panel's computed values would then not be re-pushed (prompt says "e.g.") | :1734 |
| Live-recalc rows (`liveRecalc.getLatestRows()`, what Save Draft / Commit / Export send) | — | After the remount render (child effects first, so `gridRef` is the new grid): `liveRecalc.handleRowsChange(reloaded.rows)` and `handleEnvironmentChange(reloaded.environment)`, as `handleRestoreBackup` does; `directionsRef.current` set too | :729-734 |
| **Environment box drafts** (5th copy, not in the prompt) | — | EnvironmentBlock seeds its own drafts from `value` once, at mount; without a remount it would show the old temperatures and the next edit would send the OLD values of the other rounds. The counter is in its key | :1625 |

If the reload fails (`loadRecord` returns null — it catches and sets `loadError`, it never throws): the hold is
KEPT, the modal closes, and the notice "The import was saved, but this page could not reload it. Reload the page
(F5) before doing anything else." shows — on the error screen `loadRecord` puts up, or above the page when it
returns early. While the hold is on, Save Draft, Export Excel, Import Excel and Commit are also disabled (:1997,
:2008, :2035, :2064), so no manual save can write the old screen either.

Not covered, by design: a record-input or direction-override blur save (`handleRecordInputsBlur`,
`handleDirectionPatch` with persist) fires when the user clicks Import Excel while still in such a field; it is a
fast single write that lands while the user is still picking a file, and if it landed after the check, the save
refuses DRAFT_CHANGED with nothing written.

## 5. git diff of src/pages/RecordEntryPage.tsx — this phase's hunks only

The file already held 95A/95B changes. Below is the diff from the file as it was at the start of this phase (copied
to the scratchpad before the first edit) to the file now (`git diff --no-index`): 158 insertions, 10 deletions.
LF line endings before and after (0 CR bytes).

```diff
@@ -52,6 +52,9 @@ import { RecordInputsBlock } from '../modules/recorder/components/RecordInputsBl
 import { RecordSignOffModal } from '../modules/recorder/components/RecordSignOffModal';
 import { CreateRevisionDialog } from '../modules/recorder/components/CreateRevisionDialog';
 import { VoidRecordModal } from '../modules/recorder/components/VoidRecordModal';
+import { ExcelImportModal } from '../modules/recorder/components/ExcelImportModal';
+import { ExcelImportList } from '../modules/recorder/components/ExcelImportList';
+import { clearLocalDraftBackup } from '../services/draftRecovery';
 import { TemplateBasedRecordPdfGenerator } from '../components/TemplateBasedRecordPdfGenerator';
 import {
   checkEquipmentWarnings,
@@ -96,7 +99,7 @@ import {
   type DirectionPatch,
 } from '../modules/recorder/components/DirectionPanel';
 import type { StandardWarning } from '../services/referenceStandardVariables';
-import type { CalibrationRecord, ConversionRule, DigitalSignature, Equipment, EquipmentRecord, ExcelExportInfo, ForceUnit, RecordDirectionData, RecorderTemplate, RoundEnvironment } from '../types';
+import type { CalibrationRecord, ConversionRule, DigitalSignature, Equipment, EquipmentRecord, ExcelExportInfo, ExcelImportInfo, ForceUnit, RecordDirectionData, RecorderTemplate, RoundEnvironment } from '../types';
 
 /** Does this template have a `standard` column at all? Most don't — skip the Firestore reads when it doesn't. */
 function templateUsesStandards(template: RecorderTemplate): boolean {
@@ -212,6 +215,17 @@ export default function RecordEntryPage() {
   const [isSubmitting, setIsSubmitting] = useState(false);
   // Phase 95B: true while Export Excel saves, builds and hands out the file.
   const [isExporting, setIsExporting] = useState(false);
+  // Phase 95D2: the Import Excel overlay. `importHold` keeps autosave off from
+  // opening it until the reload after a save has put the imported Draft on
+  // screen (Cancel releases it at once); `importReloadKey` remounts the grid,
+  // the direction panels and the environment box with the reloaded content;
+  // `importReload` hands the reloaded record to the effect that runs after
+  // that remount.
+  const [showImport, setShowImport] = useState(false);
+  const [importHold, setImportHold] = useState(false);
+  const [importReloadKey, setImportReloadKey] = useState(0);
+  const [importReload, setImportReload] = useState<{ record: CalibrationRecord; fileName: string } | null>(null);
+  const [importNotice, setImportNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
   const [showReview, setShowReview] = useState(false);
   const [showApprove, setShowApprove] = useState(false);
   const [showRevise, setShowRevise] = useState(false);
@@ -280,8 +294,10 @@ export default function RecordEntryPage() {
     Record<string, { equipmentId: string; constants: EquipmentConstantValues }>
   >({});
 
-  const loadRecord = useCallback(async () => {
-    if (!jobId || !itemId || !currentUser) return;
+  // Phase 95D2: returns the record it put on screen, or null when it did not
+  // load (a failure is caught here and shown as `loadError`; it never throws).
+  const loadRecord = useCallback(async (): Promise<CalibrationRecord | null> => {
+    if (!jobId || !itemId || !currentUser) return null;
     try {
       const job = await jobService.getJobById(jobId);
       const item = job.equipment.find((e) => e.id === itemId);
@@ -401,8 +417,10 @@ export default function RecordEntryPage() {
 
       setConversionRules(await unitConversionRuleService.getAll());
       setConversionRulesLoaded(true);
+      return record;
     } catch (error) {
       setLoadError(error instanceof Error ? error.message : 'Failed to load this record.');
+      return null;
     }
   }, [jobId, itemId, currentUser]);
 
@@ -691,8 +709,38 @@ export default function RecordEntryPage() {
     // Phase 49F2: only for a template with directions — left out otherwise,
     // so autosave saves and backs up exactly what it did before.
     directions: hasDirections ? directions : undefined,
-    enabled: Boolean(state) && !isReadOnly,
+    // Phase 95D2: off while an import holds it. Turning it off drops a pending
+    // save (the hook's cleanup clears its timer) and runs none, local or server.
+    enabled: Boolean(state) && !isReadOnly && !importHold,
   });
+
+  /**
+   * Phase 95D2: the last step after a saved import, run after the render that
+   * remounted the grid, the direction panels and the environment box with the
+   * reloaded record (`importReloadKey`). Puts the reloaded rows, environment
+   * and directions into every copy the page keeps (state, live-recalc rows,
+   * directions ref) — as Restore does — then releases the autosave hold, so
+   * the first autosave after an import can only send the imported content.
+   */
+  useEffect(() => {
+    if (!importReload) return;
+    const { record: reloaded, fileName } = importReload;
+    const reloadedDirections = reloaded.directions ?? {};
+    setRows(reloaded.rows);
+    setEnvironment(reloaded.environment);
+    liveRecalc.handleRowsChange(reloaded.rows);
+    liveRecalc.handleEnvironmentChange(reloaded.environment);
+    directionsRef.current = reloadedDirections;
+    setDirections(reloadedDirections);
+    setImportReload(null);
+    setShowImport(false);
+    setImportHold(false);
+    setImportNotice({
+      kind: 'ok',
+      text: `Imported ${fileName}: the Draft now holds the Excel values. Check the results, then commit as usual.`,
+    });
+    // eslint-disable-next-line react-hooks/exhaustive-deps
+  }, [importReload]);
   // A separate, immediate save the technician can trigger by hand — same
   // updateDraftRecord call autosave itself uses (no second write path), just
   // not waiting for the debounce. Tracked separately from `autosave`'s own
@@ -970,6 +1018,12 @@ export default function RecordEntryPage() {
   if (loadError) {
     return (
       <div className="p-6">
+        {/* Phase 95D2: an import was saved but the reload after it failed. */}
+        {importNotice?.kind === 'error' && (
+          <div className="mb-3 p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800 font-medium" data-testid="excel-import-notice">
+            {importNotice.text}
+          </div>
+        )}
         <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">{loadError}</div>
         <Link to={jobId ? `/jobs/${jobId}` : '/jobs'} className="inline-block mt-4 text-primary-600 hover:underline">
           Back to job
@@ -1197,6 +1251,46 @@ export default function RecordEntryPage() {
     }
   };
 
+  /**
+   * Phase 95D2: Import Excel. Opening it holds autosave (a pending save is
+   * dropped) — the Draft is NOT saved first, which would make the check refuse
+   * DRAFT_CHANGED. Cancel releases the hold, so what is on screen is saved as
+   * before.
+   */
+  const handleOpenImport = () => {
+    setImportNotice(null);
+    setImportHold(true);
+    setShowImport(true);
+  };
+
+  const handleCancelImport = () => {
+    setShowImport(false);
+    setImportHold(false);
+  };
+
+  /**
+   * Phase 95D2: the import is saved. In this order: drop the local backup
+   * (the pre-import rows), reload the record and Job, then remount the grid,
+   * the direction panels and the environment box with what was reloaded; the
+   * effect after that remount fills the live-recalc rows and releases the
+   * hold. If the reload fails the hold stays: autosave never runs on the old
+   * screen.
+   */
+  const handleExcelImported = async (info: ExcelImportInfo) => {
+    if (typeof window !== 'undefined' && window.localStorage) clearLocalDraftBackup(window.localStorage, record.id);
+    const reloaded = await loadRecord();
+    if (!reloaded) {
+      setShowImport(false);
+      setImportNotice({
+        kind: 'error',
+        text: 'The import was saved, but this page could not reload it. Reload the page (F5) before doing anything else.',
+      });
+      return;
+    }
+    setImportReloadKey((n) => n + 1);
+    setImportReload({ record: reloaded, fileName: info.fileName });
+  };
+
   const handleReview = async (signature: DigitalSignature) => {
     if (!currentUser) return;
     setIsSubmitting(true);
@@ -1295,6 +1389,27 @@ export default function RecordEntryPage() {
         <DraftRecoveryBanner savedAt={recoverable.savedAt} onRestore={handleRestoreBackup} onDiscard={() => setRecoverable(null)} />
       )}
 
+      {/* Phase 95D2: the result of an Excel import (saved and reloaded, or saved but not reloaded). */}
+      {importNotice && (
+        <div
+          className={`p-3 rounded-lg flex items-center justify-between gap-3 text-sm border ${
+            importNotice.kind === 'ok' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800 font-medium'
+          }`}
+          data-testid="excel-import-notice"
+        >
+          <p>{importNotice.text}</p>
+          {importNotice.kind === 'ok' && (
+            <button
+              type="button"
+              onClick={() => setImportNotice(null)}
+              className="px-2 py-1 text-xs font-medium text-gray-600 hover:text-gray-800 shrink-0"
+            >
+              Dismiss
+            </button>
+          )}
+        </div>
+      )}
+
       {/*
         Phase 22 Task 3: this record had trailing blank rows (left over
         from before DRAFT_STARTING_ROW_CAP existed) removed when it opened.
@@ -1506,7 +1621,8 @@ export default function RecordEntryPage() {
       })}
 
       <EnvironmentBlock
-        key={`env-${requiredRoundsKey}`}
+        // Phase 95D2: importReloadKey re-seeds its drafts from the imported environment.
+        key={`env-${requiredRoundsKey}-${importReloadKey}`}
         roundCount={template.roundCount}
         requiredRounds={requiredRounds}
         roundSettings={template.environmentRounds}
@@ -1613,7 +1729,9 @@ export default function RecordEntryPage() {
           )}
           {shownDirections.map((direction) => (
             <DirectionPanel
-              key={direction.id}
+              // Phase 95D2: importReloadKey remounts the whole panel (its grid and
+              // its live-recalc rows) with the imported direction rows.
+              key={`${direction.id}_${importReloadKey}`}
               ref={(panel) => {
                 if (panel) directionPanelRefs.current.set(direction.id, panel);
                 else directionPanelRefs.current.delete(direction.id);
@@ -1698,7 +1816,8 @@ export default function RecordEntryPage() {
             // rebuild the whole TREB instance, which was wiping whatever the
             // technician had just typed). Re-adding columnUnits here would
             // silently revert to remounting on every unit change again.
-            key={`${record.id}_${template.version}_${record.status}_${standardOptions.length}_${conversionRules.length}`}
+            // Phase 95D2: importReloadKey remounts it with the rows an Excel import saved.
+            key={`${record.id}_${template.version}_${record.status}_${standardOptions.length}_${conversionRules.length}_${importReloadKey}`}
             ref={gridRef}
             template={template}
             rows={record.rows}
@@ -1867,12 +1986,15 @@ export default function RecordEntryPage() {
         </div>
       )}
 
+      {/* Phase 95D2 Task 3 (D5, X4): every Excel import, oldest first, at every status; nothing when none. */}
+      <ExcelImportList imports={record.excelImports} />
+
       <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-100">
         {record.status === 'draft' && (
           <div className="flex items-center gap-2">
             <button
               type="button"
-              disabled={autosave.isSaving || manualSave.saving}
+              disabled={autosave.isSaving || manualSave.saving || importHold}
               onClick={handleSaveDraft}
               title="Saves your current progress. This does not commit the record or change its status."
               className="px-3 py-1.5 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
@@ -1883,7 +2005,7 @@ export default function RecordEntryPage() {
             <div className="flex flex-col items-start gap-0.5">
               <button
                 type="button"
-                disabled={autosave.isSaving || manualSave.saving || isExporting || isSubmitting}
+                disabled={autosave.isSaving || manualSave.saving || isExporting || isSubmitting || importHold}
                 onClick={() => void handleExportExcel()}
                 title="Saves the Draft, then downloads it as a protected Excel file for recording when LIMS cannot be reached."
                 className="px-3 py-1.5 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
@@ -1904,6 +2026,23 @@ export default function RecordEntryPage() {
                 </span>
               )}
             </div>
+            {/*
+              Phase 95D2: Draft only, beside Export Excel, same visibility as Save
+              Draft (X19). Only a file exported from this record can be imported.
+            */}
+            <button
+              type="button"
+              disabled={autosave.isSaving || manualSave.saving || isExporting || isSubmitting || importHold || !record.excelExport}
+              onClick={handleOpenImport}
+              title={
+                !record.excelExport
+                  ? 'Export first: only a file exported from this record can be imported.'
+                  : 'Reads a filled Excel file exported from this record and replaces the whole Draft with its values.'
+              }
+              className="px-3 py-1.5 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed self-start"
+            >
+              Import Excel
+            </button>
             {/*
               Phase 23 Task 4: whichever save — automatic or explicit —
               happened most recently wins the displayed timestamp, so the
@@ -1922,7 +2061,7 @@ export default function RecordEntryPage() {
         {record.status === 'draft' && (
           <button
             type="button"
-            disabled={!canCommit || noDirectionTicked || !environmentReady || isSubmitting}
+            disabled={!canCommit || noDirectionTicked || !environmentReady || isSubmitting || importHold}
             title={
               !canCommit
                 ? "You don't have permission to commit records"
@@ -2068,6 +2207,15 @@ export default function RecordEntryPage() {
       {showVoid && (
         <VoidRecordModal record={record} isSubmitting={isSubmitting} onCancel={() => setShowVoid(false)} onConfirm={handleVoid} />
       )}
+      {showImport && currentUser && record.status === 'draft' && (
+        <ExcelImportModal
+          recordId={record.id}
+          lists={{ template, standardOptions, temperatureInstruments, recordStandardEquipment }}
+          user={{ uid: currentUser.uid, name: currentUser.displayName || currentUser.email || '' }}
+          onCancel={handleCancelImport}
+          onImported={(info) => void handleExcelImported(info)}
+        />
+      )}
     </div>
   );
 }
```

## 6. Tests (3 new files, 42 tests; no existing test or fake changed)

`src/pages/__tests__/phase95d2ExcelImportPage.test.tsx` — **14** (real page and services over the fake Firestore;
RecordingGrid stand-in that keeps its mount-time rows; ExcelImportModal stub whose "stub import" writes the imported
Draft through the real updateDraftRecord plus an `excelImports` entry, as saveExcelImport's transaction does, then
calls onImported; fake `setTimeout` with `shouldAdvanceTime`). For a template WITHOUT and one WITH directions (5 x 2):
- a. rows typed, Import opened 500 ms into the 1500 ms debounce, 6 s advanced while open: no save of the typed rows; after the import and 12 s more: no `updateDraftRecord` call ever carried the typed rows, every call after onImported carries the imported rows / environment, the stored Draft holds the imported content, the modal is closed, the notice text exact
- b. after onImported: `resolveRecordForItem` and `jobService.getJobById` each called once (the reload); the grid was mounted with the imported rows; the live recalculation ran on them (Error = 0.5, 0.4); no "Unsaved changes found"; the environment box shows the imported 23.4; the local backup is gone or holds the imported rows, and 6 s later holds them
- c. after onImported: Save Draft (enabled) sends the imported rows (or `directions.T.rows`) and environment; Commit's own updateDraftRecord before commitRecord sends them too
- d. Cancel: nothing saved while the modal was open; after Cancel autosave saves the typed rows and the store holds them
- e. the button is enabled on an exported Draft; the modal gets `user = { uid: 'tech1', name: 'Tech One' }` and `lists` with exactly template / standardOptions / temperatureInstruments / recordStandardEquipment

and once each:
- disabled on a Draft never exported, title "Export first: only a file exported from this record can be imported."
- absent on a committed record (Export Excel too)
- Task 3: the "Excel imports" list shows on a committed record with an import
- Task 3: absent on a Draft without imports; shows the new entry after an import

`src/modules/recorder/components/__tests__/phase95d2ExcelImportModal.test.tsx` — **23** (prepareExcelImport /
saveExcelImport are `vi.fn`; the rest of the service module is real, Firebase is the fake):
- accept=".xlsx"; Check file / Save import disabled until picked / checked
- the size limit: `EXCEL_IMPORT_MODAL_MAX_BYTES === EXCEL_IMPORT_MAX_BYTES === 10 * 1024 * 1024`; a file one byte larger refused with its message, `arrayBuffer` never called, prepare never called; a file of exactly the limit accepted
- prepare gets exactly `{ recordId, bytes, template, standardOptions, temperatureInstruments, recordStandardEquipment }` with the file's bytes
- stage read: "Record!C6 — …" + the CELL_VALUE Thai hint on its own line; "Lists — …" (sheet only) without hint; message only when no sheet / cell
- check refusals: "Record!D14 — …" + the VALUE_UNCLEAR hint; a code outside the table has no hint; Save disabled, no warning
- stage check RECORD_NOT_FOUND shown
- a thrown prepare: its message only; no refusals / accepted panel, Save disabled, save / onImported / onCancel never called
- accepted: "Performed by: Somchai", "Remark: …" (line break kept), the two difference lines with "(blank)", two tick boxes, the warning text exact
- a blank Remark is not shown; no difference -> Save enabled at once
- D2: Save enabled only with every box ticked (one, both, untick one)
- the exact saveExcelImport input (toEqual on all nine keys; `bytes` is the SAME Uint8Array instance prepare got; `confirmedDifferences` is the same array prepare returned); onImported(info); then Cancel / Save / Check disabled, "Import saved. Reloading the Draft…"
- failed save: STORED_FILE_MISMATCH -> "Stage: storage", the problem, "Ask an admin: the stored file can never be removed (D4).", no "reuses it", Save and Cancel enabled again; STORED_SIZE_MISMATCH -> admin line; STORAGE_FAILED -> no admin line; stage save DRAFT_CHANGED -> its Thai hint and "The original file is kept in storage; importing the same file again reuses it."; stage check ALREADY_IMPORTED -> its hint
- while checking: Check ("Checking…") / Save / file input disabled, Cancel enabled; while saving: all disabled incl. Cancel, enabled again after a failure; a thrown save shows its message
- picking another file resets the panel (results and ticks); the next save sends the second file's name and bytes (same instance its check got); a refused large pick also clears an earlier result
- THAI_HINTS is exactly the E2 table (15 codes); problemLine with sheet+cell / sheet / cell / neither

`src/modules/recorder/components/__tests__/phase95d2ExcelImportList.test.tsx` — **5** (firebase mocked):
- nothing rendered for undefined or []
- titled "Excel imports", entries in stored order (oldest first)
- fields: "Imported <en-GB> by <name>", "File: …", "Performed by: …", "Remark: …" only when not '', Job item changes "<label>: <from or (blank)> -> <to>", SHA-256 first 12 characters with the full value in `title`
- Download: `storageRef(storage, storagePath)` -> `getDownloadURL` -> `window.open(url, '_blank', …)`
- a Download error shows beside that entry's button only; nothing opened

**Failed first, fixed in the test:** none failed on its first run. The one weakness found was mutant 3 surviving
(section 3), fixed by making the new file's grid stand-in keep its mount-time rows. The Thai hint strings in the
modal and its test were checked byte for byte against this prompt's lines 176-185 (all 10 lines found in both).

## 7. Final checks

| Check | Result |
|---|---|
| `npx vitest run --reporter=dot` (whole suite, 22:28:59-22:36:41) | **353 files passed / 6456 tests passed, 0 failed**, exit code **0** (95D1: 350 / 6414; +3 files, +42 tests = 14 + 23 + 5) |
| `npx tsc --noEmit` | exit **0** (after Task 3, and again after the suite) |
| `npm run build` | exit **0** (`✓ built in 1m 28s`; only the usual "chunks larger than 500 kB" warning). The import service is its own chunk (`excelRecorderImportService-DgqZPBT9.js`, 29.80 kB), so the dynamic import keeps it out of the record page's load |

## 8. git status at the end

The start state (25 lines) plus exactly this phase's six new files (31 lines):

```
 M src/pages/RecordEntryPage.tsx                       (95A/95B before; + this phase, section 5)
 M src/pages/RecorderTemplateBuilderPage.tsx           (not touched here)
 M src/services/calibrationRecordService.ts            (not touched here)
 M src/services/recorderTemplateService.ts             (not touched here)
 M src/services/templateVerification/templateImpact.ts (not touched here)
 M src/types/index.ts                                  (not touched here)
 M storage.rules                                       (not touched here; still not deployed)
?? docs/PHASE_95D2_RESULT.md                                                   (new)
?? src/modules/recorder/components/ExcelImportList.tsx                         (new)
?? src/modules/recorder/components/ExcelImportModal.tsx                        (new)
?? src/modules/recorder/components/__tests__/phase95d2ExcelImportList.test.tsx (new)
?? src/modules/recorder/components/__tests__/phase95d2ExcelImportModal.test.tsx (new)
?? src/pages/__tests__/phase95d2ExcelImportPage.test.tsx                       (new)
   ... and the untracked 95A-95D1 docs / tests, docs/PHASE_95D1_STATUS.md, this prompt and
   src/services/excelRecorder/, as at the start
```

`git diff --stat`: 7 files, 433 insertions, 14 deletions (95D1's end: 277 / 6; RecordEntryPage.tsx +158 / -10).
Untouched, by write time (all before 95D1's RESULT at 21:53): useDraftAutosave.ts and draftRecovery.ts
(2026-10-10), calibrationRecordService.ts and types/index.ts (21:36), storage.rules (21:39), jobService.ts
(2026-10-05), firestore.rules (2026-11-25), fakeFirestore.ts (2026-08-18), fakeStorage.ts (2026-11-19),
phase49f2RecordEntryDirections.test.tsx (2026-10-26), src/services/excelRecorder/* (11:03-21:38). Nothing
committed, nothing deployed.

## 9. Prompt facts found wrong or imprecise

1. **"If the reload throws"** — `loadRecord` (:299-425) never throws: it catches every error, sets `loadError`,
   and the page then shows only that error box and "Back to job". So the failure branch is "loadRecord did not
   load". `loadRecord` now returns the record it put on screen, or null (its only other callers, the mount effect
   and handleCreateRevision, ignore the value). On null the hold is kept and the notice is shown, on the error
   screen too (:1018-1027).
2. **"the record page holds four copies of the Draft"** — there is a fifth: EnvironmentBlock seeds its drafts from
   `value` only at mount (EnvironmentBlock.tsx:79); after an import it would show the old temperatures, and the
   next edit would send the old values of the other rounds. Its key now has the counter too (mutant 5 proves the
   test catches it). Each DirectionPanel also keeps its own live-recalc rows; the panel key change covers them.
3. **"setDirectionsResetKey"** for the direction grids: it remounts only the panel's inner grid, not its
   live-recalc, whose mount effect is what pushes computed values into a new grid; the panel key is used instead
   (the prompt says "e.g.").
4. **"the record and the Job are read again"** — `loadRecord` reads the record with
   `calibrationRecordService.resolveRecordForItem`, not `getRecordById`; the test spies on that.
5. Anchors slightly off (harmless): the user name in handleExportExcel is at :1158 (prompt :1157); CELL_VALUE's
   code line is excelRecorderReader.ts:51 (:50 is its doc comment); `storageRef` is re-exported at firebase.ts:94
   (prompt :56 is `storage`; `getDownloadURL` :39 import / :96 export); the Draft button bar ran to :1921. Every
   other cited line was read and is as stated.
6. The prompt's "exactly these codes" lists 15 codes; RECORD_NOT_DRAFT, WRONG_RECORD, TEMPLATE_VERSION_MISMATCH,
   JOB_ITEM_NOT_FOUND, CELL_MAP_MISMATCH, REPORT_UNIT_CLEARED, the other reader codes and the save-stage codes have
   no Thai line, as ruled (E2).

## 10. For the planner's Chrome check (E3)

Deploy the Storage rule first (until then the save stops at stage storage, STORAGE_FAILED, nothing written).

- **Where:** a Draft record page, bottom button bar: `Save Draft` · `Export Excel` (with "Last Excel export: … by …"
  under it) · **`Import Excel`** · "Saved at …" · `Commit`. Import Excel is greyed until the record has an export;
  hovering then shows "Export first: only a file exported from this record can be imported."
- **The overlay** (title "Import Excel"): file input labelled "Excel file" (.xlsx) · **`Check file`** (shows
  "Checking…") · after a clean check: "Performed by: …", "Remark: …" (if any), each difference "<label>: Job item
  <value or (blank)> -> file <value>" with a box **"Update the Job item"**, the amber warning "Saving replaces
  everything in this Draft with the Excel values. Anything typed on this page and not saved is lost." ·
  **`Save import`** (greyed until every box is ticked; shows "Saving…") · `Cancel`. After a save: "Import saved.
  Reloading the Draft…", then the overlay closes.
- **After the save:** a green line at the top of the page "Imported <file name>: the Draft now holds the Excel
  values. Check the results, then commit as usual." with `Dismiss`. F5 must show the values and NO "Unsaved changes
  found" banner.
- **The list:** "Excel imports", directly ABOVE the bottom button bar (below the grid / certificate text), at every
  status: "Imported <dd Mon yyyy, hh:mm> by <name>", "File: …", "Performed by: …", "Remark: …", the Job item
  changes, "SHA-256: <12 characters>" (hover for all 64), and a **`Download`** button (opens the stored original in
  a new tab; an error shows beside it). Compare the downloaded file's SHA-256 with the hover value.
- **Same file again:** Check file shows "This file cannot be imported:" with the ALREADY_IMPORTED message and the
  line "ไฟล์นี้ถูก import ไปแล้ว".
- If the browser blocks the Download tab as a pop-up (it opens after `getDownloadURL` returns), allow pop-ups for
  the site; this was not tried in a real browser.
