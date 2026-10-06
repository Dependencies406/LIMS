# Phase 45E — Usage log records which job the equipment was used for

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
The work is wiring and display across six files. The storage fields and a picker
component already exist. The spec below is complete, so this is well-specified work.

## Context for a fresh session
Owner decisions, 2026-09-30:
- Every NEW usage log must name the job it was used for. The job is required.
- Pick from every job except Void and Superseded. Completed jobs are allowed, because a
  log can be written after the job closes.
- Show the job number, job title and customer name. The PDF report
  (LAB-FM-QP-05-006) also shows all three.
- Admins can change the job on an existing log through the existing Edit window.
- The earlier "45E" (dead-code removal) was cancelled. This phase reuses the letter.
Previous: `docs/completed/PHASE_45D_RESULT.md`.

Verified facts (read 2026-09-30; locate each block by CONTENT, report actual lines):
1. `UsageLog` already has `linkedJobId` (Firestore doc id), `linkedJobRef` (job number),
   `linkedJobTitle`, `linkedCustomerName` (`types/index.ts:1331-1334`), and
   `mapUsageLog` reads them (`equipmentControlService.ts:105-108`). **Nothing writes
   them.** The New Usage Log page payload (`UsageLogNewPage.tsx:122-137`) and the Edit
   modal payload (`UsageLogEditModal.tsx:108-120`) omit them.
2. `src/components/JobSelector.tsx` (226 lines) is a searchable job picker built for
   exactly this ("lets users link a usage log to a job"). Its onChange gives
   `{ id, jobId, title, customerName, status }` or null. **Nothing uses it** (no
   `<JobSelector` in src/). It loads `jobService.getAllJobs()` and hides only `isDeleted`
   jobs (:51-53), so Void and Superseded jobs are offered. Its clear button renders the
   mis-encoded text `Ã—` where `×` was meant.
3. `Job` has `id`, `jobId` (the job number), `title`, `status`, `customerName?`
   (`types/index.ts:209-215`). `JobStatus` includes 'Void' and 'Superseded' (:207).
4. Displays show the job number only:
   - `UsageLogHistoryPage.tsx`, Job cell :263-268 and CSV :57-60
   - `EquipmentDetailPage.tsx` UsageLogsTab :1010-1014
   - PDF `equipmentExportService.ts` usage-log table, 'Linked Job' column, :663-672
5. `UsageLogNewPage.tsx` has "Section A — Session Information" (:184) with "Date of
   Use" (:204-207). `canSubmit` is at :110. Its FormState is at :7.

## Prompt
```
Read first:
  - CLAUDE.md
  - docs/PHASE_45E_PROMPT_USAGE_LOG_JOB_LINK.md — this file
  - src/components/JobSelector.tsx — whole file
  - src/pages/equipment/UsageLogNewPage.tsx — FormState, canSubmit, Section A, submit payload
  - src/components/UsageLogEditModal.tsx — form state and handleSave
  (For the display sites, read ONLY the lines named in facts 4.)

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    git log --oneline -3
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Expected branch: feature/trace-ui. The owner commits himself, so
uncommitted work from Phases 45B-45D, docs/completed/ files and this prompt is expected.
Do not stop over it. Do not commit, stash, restore or clean anything.

## Task 1 — Baseline
`npm test`, `npx tsc --noEmit`. Expected 97 files / 2041 tests, clean. Else STOP.

## Task 2 — Shared rules, with proof
NEW src/utils/usageLogJob.ts (pure, no Firebase):
  - selectableJobs(jobs): drop isDeleted, status 'Void', status 'Superseded'. Keep order.
  - linkedJobFields(job: {id, jobId, title, customerName}) -> { linkedJobId, linkedJobRef,
    linkedJobTitle, linkedCustomerName } (customerName '' when missing).
  - linkedJobLines(log): [jobRef || jobId, title, customerName] with empty parts dropped;
    [] when the log has no job.
NEW src/utils/__tests__/usageLogJob.test.ts covering all three, including Void /
Superseded / deleted being excluded, Completed kept, and a log with no job giving [].
(vite.config.ts runs tests under src/**, so this location is included. Confirm it.)

## Task 3 — Picker
JobSelector.tsx: use selectableJobs() where it filters at :51-53, and replace `Ã—`
with `×`. Nothing else.

## Task 4 — Write the link
  a. UsageLogNewPage.tsx: in Section A, after Date of Use, add a required "Job" field
     using <JobSelector>. Keep the selected job in page state. canSubmit also requires
     a job. The submit payload spreads linkedJobFields(selectedJob).
  b. UsageLogEditModal.tsx: add the same JobSelector, starting at log.linkedJobId. If a
     job is selected on save, include linkedJobFields(job). If none is selected, send no
     job fields, so an older log without a job can still be edited and an existing link
     is never erased by accident. The job is not required here.

## Task 5 — Show all three
Use linkedJobLines(log) in each place:
  - UsageLogHistoryPage Job cell: number (mono), then title and customer as small grey
    lines. CSV: keep the 'Job' column as the number and add 'Job Title' and 'Customer'
    right after it.
  - EquipmentDetailPage UsageLogsTab (:1010-1014): number badge as now, followed by
    "title · customer" in small grey text.
  - PDF 'Linked Job' cell: the lines joined with '\n'.
Old logs without a job keep showing '—'.

## Task 6 — Report
docs/PHASE_45E_RESULT.md: pre-work, test counts before/after, tsc, `git diff` of every
changed source file, the new test list, actual line numbers for each fact, anything in
this prompt that proved wrong.

## Constraints
  - Touch ONLY: src/utils/usageLogJob.ts (new), src/utils/__tests__/usageLogJob.test.ts
    (new), src/components/JobSelector.tsx, src/pages/equipment/UsageLogNewPage.tsx,
    src/components/UsageLogEditModal.tsx, src/pages/equipment/UsageLogHistoryPage.tsx,
    src/pages/equipment/EquipmentDetailPage.tsx (UsageLogsTab only),
    src/services/equipmentExportService.ts (usage-log table body only),
    docs/PHASE_45E_RESULT.md.
  - Do NOT change types, services' write logic, jobService, firestore.rules, or stored data.
    Do NOT back-fill old logs.
  - Do NOT modify existing tests. Do NOT add dependencies.
  - Do NOT commit, push or deploy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_45E_RESULT.md` shows tests up from 97/2041 with none modified, tsc clean,
   and only the listed files changed.
2. The New Usage Log page will not submit until a job is chosen. The job list has no
   Void or Superseded jobs.
3. The saved log shows the job number, title and customer on Usage Log History, on the
   equipment's Usage Logs tab, and in the PDF report. Old logs show '—'.
4. An admin can change a log's job in the Edit window.
