# Phase 45E — Result: DONE (usage log records its job)

Date: 2026-09-30 · Executed by Claude Opus 5.5 (the prompt names Sonnet 5.5; this session ran on Opus)

## Pre-work (CLAUDE.md RULE 3/4/8)

| Check | Result |
|---|---|
| `git branch` | `feature/trace-ui` |
| `git worktree list` | one worktree only: `C:/Users/seela/Desktop/LIMS-New  3158461 [feature/trace-ui]` |
| `git status` (before) | modified: EquipmentDetailPage.tsx, RegistrationWizardPage.tsx, RetirementPage.tsx, UsageLogHistoryPage.tsx, equipmentControlService.ts, referenceStandardOptions.ts, referenceStandardVariables.ts; untracked: this prompt, docs/completed/PHASE_45B–45D files, 45C/45D tests. All are expected 45B–45D work. |
| `git log --oneline -3` | 3158461 Phase 45A…, f7ea8af docs: move…, 2bd2494 checkpoint: Phases 38-44… |
| Dev server | PID 7936 `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (parent 11612 `npm run dev`), the main project directory. After the edits, all 7 changed/new modules were requested from `localhost:5173` → HTTP 200 with the new code. |

Nothing was committed, stashed, restored or cleaned. No stored data touched, no back-fill.

Two of the files edited here (`EquipmentDetailPage.tsx`, `UsageLogHistoryPage.tsx`) already
had uncommitted 45C/45D changes. They were copied to the session scratchpad before editing, and
**the diff at the end of this report is against those copies**, so it shows 45E only. A plain
`git diff` of those two files will also show the earlier phases' work.

## Tests and tsc

| | Files | Tests | tsc |
|---|---|---|---|
| Before | 97 | 2041 | clean |
| After | **98** | **2056** | **clean** |

No existing test was modified. `vite.config.ts:17` is `include: ['src/**/*.{test,spec}.{ts,tsx}']`,
so `src/utils/__tests__/` is included (confirmed: the new file ran in the full suite).

New `src/utils/__tests__/usageLogJob.test.ts` (15 tests):

`selectableJobs`
1. drops Void, Superseded and deleted jobs
2. keeps Completed and every other active status (Pending, Proceeding, In Progress, Completed, Halt)
3. drops a deleted job even when its status is Completed
4. keeps the original order
5. returns the same objects, not copies
6. handles an empty list

`linkedJobFields`

7. maps a job to the four usage-log fields
8. `''` for a missing customer name, never `undefined` (Firestore rejects undefined)
9. ignores extra properties such as `status` (the picker's `SelectedJob` has one)

`linkedJobLines`

10. returns `[number, title, customer]`
11. falls back to `linkedJobId` when there is no job number
12. drops empty/blank parts
13. `[]` for a log with no job (older logs)
14. `[]` when only a title/customer exists without a job number or id
15. round-trips with `linkedJobFields`

## What was done

- **Task 2** — `src/utils/usageLogJob.ts` (new, pure): `selectableJobs`, `linkedJobFields`,
  `linkedJobLines` as specified. "No job" means neither `linkedJobRef` nor `linkedJobId`. This
  matches the existing History cell test (`linkedJobRef || linkedJobId`).
- **Task 3** — `JobSelector.tsx`: the filter now uses `selectableJobs(all)`, and the clear button shows `×`.
- **Task 4a** — `UsageLogNewPage.tsx`: required "Job *" picker in Section A after Date of Use.
  The chosen job is kept in `selectedJob` page state. `canSubmit` requires it, and
  `handleSubmitConfirmed` also returns early without it. The payload spreads `linkedJobFields(selectedJob)`.
- **Task 4b** — `UsageLogEditModal.tsx`: a "Job" picker after Date, starting at `log.linkedJobId`.
  Only a job **picked in this window** is written (`...(pickedJob ? linkedJobFields(pickedJob) : {})`).
  With no pick, no job fields are sent, so an older log stays editable and a saved link is never erased.
  Both Edit buttons are already admin-only: History `UsageLogHistoryPage.tsx:306`, Usage Logs tab
  `EquipmentDetailPage.tsx:1036`.
- **Task 5** — History Job cell: the number in mono, then title and customer as small grey lines;
  '—' when there is no job. CSV: `Job`, then new `Job Title`, `Customer`. Usage Logs tab: the number
  badge as before, followed by "title · customer" in small grey. PDF: the lines joined with `'\n'`;
  '—' when there is no job.

## Where this differs from the prompt's wording (and why)

1. **PDF font (a real defect the prompt did not mention).** The Linked Job column has
   `columnStyles[2] = { font: 'courier' }` (`equipmentExportService.ts:714` after edit). Courier
   is a built-in PDF font and cannot draw Thai. Thai job titles or customer names would print as
   garbage. To stay inside "usage-log table body only", the fix is in the body cell itself: when
   the cell has a title/customer line it is passed as `{ content, styles: { font: fontName } }`,
   and a cell-level style overrides the column style. `fontName` is the report's Thai-capable
   font (`registerThaiFont`, :555). A cell with only a job number keeps courier. `didParseCell`
   never reads column 2's raw value, so the cell object is safe.
2. **Edit modal "Saved link" line (addition).** JobSelector finds its selected job only among the
   *selectable* jobs. If a log is linked to a job that has since become Void/Superseded/deleted,
   the picker would show "No job linked" although the link is still stored. A small grey line
   under the picker shows the saved link (via `linkedJobLines(log)`) until another job is picked.
   It also makes clear that clearing the picker does **not** remove the link. That follows the spec
   ("never erased by accident"), but without this line an admin could expect the link to be removed.
3. **CSV uses the raw fields, not `linkedJobLines`.** `linkedJobLines` drops empty parts, so in
   fixed CSV columns a job with no title would shift the customer into the Job Title column.
   The CSV writes `linkedJobTitle || ''` and `linkedCustomerName || ''` into their own columns.
4. **Usage Logs tab shows nothing, not '—', for a log without a job.** It showed nothing before
   (it only rendered a badge when `linkedJobRef` was set), so "keep showing '—'" applies to History
   and the PDF. The tab keeps its previous behaviour.
5. **One import line outside UsageLogsTab.** `EquipmentDetailPage.tsx` needed
   `import { linkedJobLines } …` at the top of the file (:21). No other line outside UsageLogsTab changed.
6. **Behaviour widening (by spec).** The Usage Logs tab and PDF previously showed only
   `linkedJobRef`. They now fall back to `linkedJobId`, as `linkedJobLines` specifies. Today no
   log has either field, so this changes nothing visible.

## Fact check (actual lines, read BEFORE editing)

| # | Claim | Actual | Verdict |
|---|---|---|---|
| 1 | `UsageLog` linked fields at types/index.ts:1331-1334 | :1331-1334 (interface starts :1311) | ✔ |
| 1 | `mapUsageLog` reads them at :105-108 | equipmentControlService.ts:105-108 (function :88) | ✔ |
| 1 | Nothing writes them; New page payload :122-137, Edit payload :108-120 omit them | Confirmed; the only references in src/ are the reads and the three displays | ✔ |
| 1 | (extra) writes would reach Firestore without a service change | `addUsageLog` (:378-401) and `updateUsageLog` (:403-416) pass every field through, only stripping `undefined`; the hook passes them unchanged (useEquipment.tsx:90-92, :161-166) | ✔ |
| 2 | JobSelector 226 lines; onChange `{id, jobId, title, customerName, status}` or null | 226 lines; `SelectedJob` :12-18. The header comment (:6) omits `status`. | ✔ |
| 2 | Nothing uses it | No `<JobSelector` in src/ | ✔ |
| 2 | `getAllJobs()`, hides only `isDeleted` (:51-53) | :51-53 (filter on :52). `getAllJobs(includeDeleted = false)` (jobService.ts:107) likely drops deleted jobs already, so the `isDeleted` filter is a second guard. | ✔ |
| 2 | Clear button renders `Ã—` | :149 | ✔ — but see "Proved wrong" #1 |
| 3 | `Job` id/jobId/title/status/customerName? at :209-215; JobStatus :207 | :209-215, :207 (`'Pending' \| 'Proceeding' \| 'In Progress' \| 'Completed' \| 'Halt' \| 'Superseded' \| 'Void'`); `isDeleted?` :240 | ✔ |
| 4 | History Job cell :263-268, CSV :57-60 | cell :263-269, CSV :57-63 | ✔ |
| 4 | UsageLogsTab :1010-1014 | :1010-1014 (tab function :907) | ✔ |
| 4 | PDF 'Linked Job' :663-672 | head :663-668, body cell :672, column style :709 before edit, :714 after (`font: 'courier'`) | ✔ |
| 5 | Section A :184, Date of Use :204-207, canSubmit :110, FormState :7 | :184, label :203-205 / input :206-212, :110, :7 | ✔ |

Line numbers after the edits: usageLogJob.ts (new, 51 lines); JobSelector filter :53, `×` :150;
UsageLogNewPage `selectedJob` :87, `canSubmit` :114-120, payload spread :142, Job field :220-228;
UsageLogEditModal job state :86-88, save spread :127, Job field :184-202; History CSV :58-62,
Job cell :265-278; EquipmentDetailPage import :21, UsageLogsTab job display :1011-1024;
equipmentExportService import :23, Linked Job cell :673-678.

## Things in this prompt that proved wrong or incomplete

1. **Fact 2 is incomplete on encoding.** JobSelector has three mis-encoded strings, not one:
   `Loading jobsâ€¦` (:121 before edit) and `Search by job number, title or customerâ€¦` (:167)
   as well as `Ã—`. Per Task 3 ("Nothing else"), only `Ã—` was fixed, so the picker will still show
   `â€¦` in its loading text and search placeholder. `UsageLogEditModal.tsx` has many more (`âœ“`, `âœ—`,
   `âš `, `Â·`, `â€¦`, `Ã—`, and box-drawing comments). Not touched.
2. **Not in the facts: the PDF courier font** (see "differs" #1), which would have broken the
   owner's decision that the PDF shows title and customer for Thai text.
3. The "Model and effort" line names Sonnet 5.5; this run was on Opus 5.5 (information only).

## Still to check by the owner (not verifiable without signing in)

The app needs a real Firebase sign-in, so the pages were not clicked through. Please check:
1. New Usage Log: Confirm & Submit stays disabled until a job is picked, and the list has no Void/Superseded jobs.
2. After saving: History (number + grey title/customer), the equipment's Usage Logs tab (badge + "title · customer"),
   the PDF (three lines, Thai text readable), and the CSV (Job / Job Title / Customer).
3. Edit window (admin): change the job and save. Opening and saving without touching the picker keeps the old link.
4. The Edit modal's body scrolls. When the job dropdown opens inside it, the list sits within the scroll area (it may need a small scroll).

## Other things noticed (not changed)

- CSV quoting in `UsageLogHistoryPage.exportCsv` wraps each value in `"…"` but does not escape
  embedded quotes. A job title or note containing `"` (e.g. `12" gauge`) breaks that row. This
  bug already existed and now also affects the new Job Title / Customer columns.

## `git diff` of changed source files (45E only — against pre-edit copies)

New files: `src/utils/usageLogJob.ts`, `src/utils/__tests__/usageLogJob.test.ts` (full content in the repo).

Diffstat: JobSelector.tsx +3/−2 · UsageLogNewPage.tsx +16/−1 · UsageLogEditModal.tsx +27 ·
UsageLogHistoryPage.tsx +16/−7 · EquipmentDetailPage.tsx +15/−5 · equipmentExportService.ts +7/−1.

```diff
diff --git a/src/components/JobSelector.tsx b/src/components/JobSelector.tsx
index 56412c0..7d5aaa5 100644
--- a/src/components/JobSelector.tsx
+++ b/src/components/JobSelector.tsx
@@ -7,6 +7,7 @@
  */
 import React, { useState, useEffect, useRef, useMemo } from 'react';
 import { jobService } from '../services/jobService';
+import { selectableJobs } from '../utils/usageLogJob';
 import type { Job } from '../types';
 
 export interface SelectedJob {
@@ -49,7 +50,7 @@ export const JobSelector: React.FC<Props> = ({ value, onChange }) => {
   // Load jobs once on mount
   useEffect(() => {
     jobService.getAllJobs().then((all) => {
-      setJobs(all.filter((j) => !j.isDeleted));
+      setJobs(selectableJobs(all));
       setLoading(false);
     }).catch(() => setLoading(false));
   }, []);
@@ -146,7 +147,7 @@ export const JobSelector: React.FC<Props> = ({ value, onChange }) => {
           className="absolute right-8 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500 text-base leading-none"
           title="Remove job link"
         >
-          Ã—
+          ×
         </button>
       )}
 
diff --git a/src/pages/equipment/UsageLogNewPage.tsx b/src/pages/equipment/UsageLogNewPage.tsx
index 420c0b5..a5d6b94 100644
--- a/src/pages/equipment/UsageLogNewPage.tsx
+++ b/src/pages/equipment/UsageLogNewPage.tsx
@@ -3,6 +3,8 @@ import { useParams, useNavigate } from 'react-router-dom';
 import { useAuth } from '../../contexts/AuthContext';
 import { useToast } from '../../hooks/useToast';
 import { useEquipmentDetail } from '../../hooks/useEquipment';
+import { JobSelector, type SelectedJob } from '../../components/JobSelector';
+import { linkedJobFields } from '../../utils/usageLogJob';
 
 interface FormState {
   date: string;
@@ -81,6 +83,8 @@ export const UsageLogNewPage: React.FC = () => {
     notes: '',
   });
 
+  // The job this equipment was used for — required on every new log
+  const [selectedJob, setSelectedJob] = useState<SelectedJob | null>(null);
   const [submitting, setSubmitting] = useState(false);
   const [showWarning, setShowWarning] = useState(false);
 
@@ -108,6 +112,7 @@ export const UsageLogNewPage: React.FC = () => {
   const overallResult: 'pass' | 'fail' = hasFailure ? 'fail' : 'pass';
 
   const canSubmit =
+    selectedJob !== null &&
     form.visualInspection !== '' &&
     form.functionalCheck !== '' &&
     form.documentCheck !== '' &&
@@ -115,7 +120,7 @@ export const UsageLogNewPage: React.FC = () => {
     (!form.equipmentCondition || form.equipmentCondition !== 'abnormal' || form.abnormalDetails);
 
   async function handleSubmitConfirmed() {
-    if (!id || !currentUser || !equipment) return;
+    if (!id || !currentUser || !equipment || !selectedJob) return;
     setSubmitting(true);
     setShowWarning(false);
     try {
@@ -134,6 +139,7 @@ export const UsageLogNewPage: React.FC = () => {
         actionTaken: form.actionTaken || undefined,
         notes: form.notes || undefined,
         overallResult,
+        ...linkedJobFields(selectedJob),
       });
       success(
         overallResult === 'pass'
@@ -211,6 +217,15 @@ export const UsageLogNewPage: React.FC = () => {
                 className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
               />
             </div>
+            <div>
+              <label className="block text-sm font-medium text-gray-700 mb-1">
+                Job <span className="text-red-500">*</span>
+              </label>
+              <JobSelector value={selectedJob?.id ?? ''} onChange={setSelectedJob} />
+              {!selectedJob && (
+                <p className="text-xs text-gray-500 mt-1">Select the job this equipment was used for.</p>
+              )}
+            </div>
           </div>
         </section>
 
diff --git a/src/components/UsageLogEditModal.tsx b/src/components/UsageLogEditModal.tsx
index 4fa6be7..83dbb70 100644
--- a/src/components/UsageLogEditModal.tsx
+++ b/src/components/UsageLogEditModal.tsx
@@ -7,6 +7,8 @@
  */
 import React, { useState, useEffect, useCallback } from 'react';
 import type { UsageLog } from '../types';
+import { JobSelector, type SelectedJob } from './JobSelector';
+import { linkedJobFields, linkedJobLines } from '../utils/usageLogJob';
 
 // â”€â”€â”€ Toggle button group (replaces plain <input type="radio">) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
 
@@ -79,6 +81,11 @@ export const UsageLogEditModal: React.FC<Props> = ({ log, onSave, onClose }) =>
     actionTaken: log.actionTaken ?? '',
     notes: log.notes ?? '',
   });
+  // Job link: the picker starts at the saved job. Only a job picked in this
+  // window is written — no pick means the saved link (or its absence) is kept.
+  const [jobValue, setJobValue] = useState(log.linkedJobId ?? '');
+  const [pickedJob, setPickedJob] = useState<SelectedJob | null>(null);
+  const savedJobLines = linkedJobLines(log);
   const [saving, setSaving] = useState(false);
 
   const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
@@ -117,6 +124,7 @@ export const UsageLogEditModal: React.FC<Props> = ({ log, onSave, onClose }) =>
         actionTaken: form.actionTaken || undefined,
         notes: form.notes || undefined,
         overallResult,
+        ...(pickedJob ? linkedJobFields(pickedJob) : {}),
       });
       onClose();
     } finally {
@@ -173,6 +181,25 @@ export const UsageLogEditModal: React.FC<Props> = ({ log, onSave, onClose }) =>
             />
           </div>
 
+          {/* Job */}
+          <div>
+            <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wide mb-1.5">
+              Job
+            </label>
+            <JobSelector
+              value={jobValue}
+              onChange={(job) => {
+                setJobValue(job?.id ?? '');
+                setPickedJob(job);
+              }}
+            />
+            {!pickedJob && savedJobLines.length > 0 && (
+              <p className="text-xs text-gray-400 mt-1">
+                Saved link: {savedJobLines.join(' · ')} — kept unless you pick another job.
+              </p>
+            )}
+          </div>
+
           {/* Section B — Pre-use Checks */}
           <div className="space-y-3">
             <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Pre-use Checks</p>
diff --git a/src/pages/equipment/UsageLogHistoryPage.tsx b/src/pages/equipment/UsageLogHistoryPage.tsx
index 4948101..ddb910c 100644
--- a/src/pages/equipment/UsageLogHistoryPage.tsx
+++ b/src/pages/equipment/UsageLogHistoryPage.tsx
@@ -5,6 +5,7 @@ import { useAuth } from '../../contexts/AuthContext';
 import { useToast } from '../../hooks/useToast';
 import { UsageLogEditModal } from '../../components/UsageLogEditModal';
 import type { UsageLog } from '../../types';
+import { linkedJobLines } from '../../utils/usageLogJob';
 
 function formatDate(d?: string): string {
   if (!d) return '—';
@@ -54,9 +55,10 @@ export const UsageLogHistoryPage: React.FC = () => {
   const lastFail = filtered.find((l) => l.overallResult === 'fail');
 
   function exportCsv() {
-    const headers = ['Date', 'Operator', 'Job', 'Visual', 'Functional', 'Cal.Docs', 'Ref.Values', 'Condition', 'Overall', 'Notes'];
+    const headers = ['Date', 'Operator', 'Job', 'Job Title', 'Customer', 'Visual', 'Functional', 'Cal.Docs', 'Ref.Values', 'Condition', 'Overall', 'Notes'];
     const rows = filtered.map((l) => [
       l.date, l.operatorName, l.linkedJobRef || l.linkedJobId || '',
+      l.linkedJobTitle || '', l.linkedCustomerName || '',
       l.visualInspection, l.functionalCheck,
       l.documentCheck, l.refValuesVerified ? 'verified' : 'n/a',
       l.equipmentCondition, l.overallResult, l.notes || '',
@@ -260,12 +262,19 @@ export const UsageLogHistoryPage: React.FC = () => {
                     <tr key={log.id} className={`hover:bg-gray-50 ${log.overallResult === 'fail' ? 'bg-red-50/40' : ''}`}>
                       <td className="px-3 py-3 text-gray-700 whitespace-nowrap">{formatDate(log.date)}</td>
                       <td className="px-3 py-3 text-gray-700 max-w-[140px] truncate">{log.operatorName || log.operator}</td>
-                      <td className="px-3 py-3 text-gray-500 whitespace-nowrap text-xs">
-                        {log.linkedJobRef || log.linkedJobId ? (
-                          <span className="font-mono">{log.linkedJobRef || log.linkedJobId}</span>
-                        ) : (
-                          <span className="text-gray-300">—</span>
-                        )}
+                      <td className="px-3 py-3 text-gray-500 text-xs max-w-[200px]">
+                        {(() => {
+                          const [jobRef, ...details] = linkedJobLines(log);
+                          if (!jobRef) return <span className="text-gray-300">—</span>;
+                          return (
+                            <>
+                              <span className="font-mono whitespace-nowrap">{jobRef}</span>
+                              {details.map((line, i) => (
+                                <p key={i} className="text-[11px] text-gray-400 truncate">{line}</p>
+                              ))}
+                            </>
+                          );
+                        })()}
                       </td>
                       <td className="px-3 py-3 text-center"><Tick pass={log.visualInspection === 'pass'} /></td>
                       <td className="px-3 py-3 text-center"><Tick pass={log.functionalCheck === 'pass'} /></td>
diff --git a/src/pages/equipment/EquipmentDetailPage.tsx b/src/pages/equipment/EquipmentDetailPage.tsx
index 33ad501..ed5614f 100644
--- a/src/pages/equipment/EquipmentDetailPage.tsx
+++ b/src/pages/equipment/EquipmentDetailPage.tsx
@@ -18,6 +18,7 @@ import { useToast } from '../../hooks/useToast';
 import { usePermission } from '../../hooks/usePermission';
 import { FilePreviewModal } from '../../components/FilePreviewModal';
 import { UsageLogEditModal } from '../../components/UsageLogEditModal';
+import { linkedJobLines } from '../../utils/usageLogJob';
 import type {
   EquipmentRecord, EquipmentDocument, CalibrationEvent, EquipmentAttachment, UsageLog,
   ConversionEquation, EquationCoefficient, EquipmentConstant,
@@ -1007,11 +1008,20 @@ function UsageLogsTab({
                         })}
                       </span>
                       <span className="text-xs text-gray-400">by {log.operatorName || log.operator}</span>
-                      {log.linkedJobRef && (
-                        <span className="text-xs font-mono text-primary-700 bg-primary-50 px-1.5 py-0.5 rounded">
-                          {log.linkedJobRef}
-                        </span>
-                      )}
+                      {(() => {
+                        const [jobRef, ...details] = linkedJobLines(log);
+                        if (!jobRef) return null;
+                        return (
+                          <>
+                            <span className="text-xs font-mono text-primary-700 bg-primary-50 px-1.5 py-0.5 rounded">
+                              {jobRef}
+                            </span>
+                            {details.length > 0 && (
+                              <span className="text-xs text-gray-400">{details.join(' · ')}</span>
+                            )}
+                          </>
+                        );
+                      })()}
                     </div>
                     {log.overallResult === 'fail' && (
                       <p className="text-xs text-red-600 mt-1">
diff --git a/src/services/equipmentExportService.ts b/src/services/equipmentExportService.ts
index 95f1fd0..3c432e5 100644
--- a/src/services/equipmentExportService.ts
+++ b/src/services/equipmentExportService.ts
@@ -20,6 +20,7 @@ import { documentIndexService } from './documentIndexService';
 import { registerThaiFont } from './thaiPdfFontService';
 import type { EquipmentRecord, EquipmentStatus, UsageLog, CalibrationEvent } from '../types';
 import { equipmentService } from './equipmentControlService';
+import { linkedJobLines } from '../utils/usageLogJob';
 
 // ─── Text colours (no fill colours — clean plain layout) ─────────────────────
 
@@ -669,7 +670,12 @@ export async function generateUsageLogReportBytes(
     body: logs.map((log) => [
       fmtDateShort(log.date),
       log.operatorName || log.operator || '—',
-      log.linkedJobRef || '—',
+      (() => {
+        const lines = linkedJobLines(log);
+        if (lines.length === 0) return '—';
+        // Title / customer may be Thai, which the column's courier font cannot draw
+        return lines.length > 1 ? { content: lines.join('\n'), styles: { font: fontName } } : lines[0];
+      })(),
       log.visualInspection === 'pass' ? 'Pass' : 'Fail',
       log.functionalCheck  === 'pass' ? 'Pass' : 'Fail',
       log.documentCheck === 'valid'   ? 'Valid'
```
