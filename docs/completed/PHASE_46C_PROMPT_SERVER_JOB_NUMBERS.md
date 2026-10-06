# Phase 46C — Job numbers issued by the server; converting a request cannot duplicate

## Model and effort
**Claude Opus 5.5 · Effort: Max**
This adds a Cloud Function and changes how every new job gets its number. A mistake
issues duplicate job numbers, which end up on certificates and invoices. STOP if any
path could still save two jobs with the same number without an error.

## Context for a fresh session
Previous: `docs/completed/PHASE_46B2_RESULT.md` (deployed and checked by the owner).
Pattern to copy: ADR-019 certificate numbers (`functions/src/allocateCertificateNumber.ts`,
ledger `certificateNumberAllocations`, pure twin `functions/src/certificateNumberMath.ts`).

The bug (planner's reading, 2026-10-05):
- The browser takes the job number. `getNextJobId` reads `system/jobIdSettings`, the job
  is saved, then `incrementJobIdSequence` updates that document. The rule on
  `system/{document}` lets ONLY admins write. For any other user the increment fails:
  - `JobModal` swallows the error, so the next job gets the SAME number.
  - `PendingJobsPage` does not swallow it. The job is already created, then the error
    shows and the request stays Pending. Pressing Convert again creates a second job
    with the same number.
- On a new year, `getNextJobId` writes the reset, which also fails for non-admins, and
  the whole call falls back to a random `JOB-YYYYMMDD-XXXX` number.
- Above 999 the sequence stops moving, so every later job repeats 999.
- Two users opening "New job" at the same time get the same preview number.

Owner decisions (2026-10-05):
1. Staff may still TYPE a job number by hand when creating a job. If they leave the
   number as shown, the server issues the real number at save.
2. A number reserved but never used (save failed) is skipped, never reused, as with
   certificate numbers (ADR-019 D6).
3. Converting a request whose customer is not found in the system: warn, then allow.

Verified facts (read 2026-10-05; locate by CONTENT, report actual lines):
1. `src/services/jobIdService.ts`:
   - `getNextJobId` (:69-109) writes on a year change (:88) or a missing doc (:93), and
     falls back to a random id on any error (:101-107).
   - `incrementJobIdSequence` (:115-135).
   - `formatJobId` (:142-147) gives `[ORG]-[TYPE]-[YY][XXX]`.
   - `currentSequence` is the NEXT number to use.
   - `loadJobIdSettings` (:18-49) also writes on a year change or a missing doc.
2. `firestore.rules`:
   - `match /system/{document}` (~:117-121): read for signed-in users, write for admin
     only. Keep it that way.
   - `match /certificateNumberAllocations/{allocationId}` (~:909-912) is the ledger rule
     to copy.
3. `JobModal.tsx`:
   - Preview number on open (~:472-486).
   - Validation needs `form.jobId` (~:1196).
   - Create path: `setDoc(doc(db,'jobs',newJobDocIdRef.current), …)` then
     `incrementJobIdSequence` in a swallowing try (~:1303-1318).
   - The "Request No." input is editable on create and disabled on edit (~:2061-2078).
4. `PendingJobsPage.tsx` `handleConvertToJob` (~:59-163):
   - Calls `getNextJobId`.
   - Matches the customer by name when the request has no `customerCode`.
   - `jobService.createJob` (:151), then `incrementJobIdSequence` (:154), then
     `serviceRequestService.convertToJob` (:157). These are three separate writes.
5. `jobService.createJob` (`jobService.ts:164-191`):
   - Drops equipment rows with no name and no model, and throws if none remain.
   - `removeUndefinedForFirestore`.
   - Doc id is `job-${Date.now()}`.
6. Rules: `jobs` create/update needs sign-in only. A `serviceRequests` update needs
   `serviceRequests.convert` or `serviceRequests.cancel`.
7. Existing tests that must keep passing UNCHANGED:
   - `JobModalCertificateNumberGenerateControl.test.tsx` mocks `services/firebase` and
     mocks `jobIdService` with only `getNextJobId` and `incrementJobIdSequence`.
   - `PendingJobsPageRequestGates.test.tsx` mocks `jobService` as `{ createJob }`.
   - Neither test saves a job or presses Convert. So new code may use new exports only
     INSIDE handlers, never at module load. For example, call `httpsCallable` inside the
     function, not at the top of the file.

## Prompt
```
Read first:
  - CLAUDE.md
  - docs/PHASE_46C_PROMPT_SERVER_JOB_NUMBERS.md — this file
  - functions/src/allocateCertificateNumber.ts and functions/src/certificateNumberMath.ts
  - src/services/jobIdService.ts, src/services/jobService.ts (createJob)
  - src/pages/PendingJobsPage.tsx (handleConvertToJob)
  - src/components/JobModal.tsx — the parts named in facts 3

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    git log --oneline -3
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Expected branch: feature/trace-ui. Uncommitted earlier work is
expected. Do not commit, stash, restore or clean anything.

## Task 1 — Baseline + gate
  a. `npm test`, `npx tsc --noEmit`, `npm --prefix functions run build`. Expected 102 files /
     2115 tests, both clean. Else STOP.
  b. List every place in src/ and functions/src/ that (i) writes system/jobIdSettings and
     (ii) creates a document in `jobs`. Expected:
       (i) jobIdService (getNextJobId, incrementJobIdSequence, loadJobIdSettings,
           saveJobIdSettings);
       (ii) JobModal create path, jobService.createJob (called by PendingJobsPage), and
           excelSyncService (dead, deleted in 46F — leave it).
     Anything else -> STOP and report.

## Task 2 — Pure numbering rules, with proof (gate)
NEW functions/src/jobNumberMath.ts (pure, zero imports except the year helper from
./certificateNumberMath):
  - formatJobNumber({ organizationPrefix, jobTypePrefix, year, sequence }) — same output
    as src formatJobId: `${org}-${type}-${YY}${seq padded to 3}`.
  - startPoint(settings, now): { year, sequence } — if yearlyReset and settings.currentYear
    !== the Bangkok year of `now` (labYearMonth), then { BangkokYear, 1 }; otherwise
    { settings.currentYear, settings.currentSequence }.
  - MAX_JOB_SEQUENCE = 999.
Header comment naming its twin (src/services/jobIdService.ts formatJobId).
NEW src/services/__tests__/jobNumberMath.test.ts (imports from functions/src, as the
certificateNumberGeneratorService test does):
  - twin agreement with formatJobId over several prefix/year/sequence cases;
  - year rollover at Bangkok midnight 1 Jan (UTC 31 Dec 17:00 = new year), no rollover
    when yearlyReset is false;
  - sequence 7 -> '007'.

## Task 3 — The function
NEW functions/src/allocateJobNumber.ts, exported from index.ts:
  allocateJobNumber = onCall({ region: 'asia-southeast1', invoker: 'public' }, …)
  - Signed-in callers only (any role, like ADR-019 D2). No input.
  - One transaction:
      read system/jobIdSettings. If it is missing or a field is invalid, throw
      failed-precondition "Job number settings are not set up. An admin must save Job ID
      settings in Settings."
      Take startPoint. Then, for sequence = start up to at most 50 tries:
        if sequence > MAX_JOB_SEQUENCE -> resource-exhausted "Job numbers for this year
          are used up (999). An admin must adjust Job ID settings."
        candidate = formatJobNumber(...)
        taken if jobNumberAllocations/{candidate} exists OR a query on jobs where
          jobId == candidate (limit 1) returns a doc (this covers numbers typed by hand
          and jobs made before this phase). If taken, try sequence + 1.
      Then create jobNumberAllocations/{candidate} { jobNumber, year, sequence,
      allocatedBy: uid, allocatedAt: serverTimestamp } and update system/jobIdSettings
      { currentYear: year, currentSequence: sequence + 1 }.
  - Return { jobNumber }.
  - logger.info one line per call with the number issued and the uid.
firestore.rules: add `match /jobNumberAllocations/{id}` — read for signed-in users, write
false (copy the certificateNumberAllocations block and its comment style). Change
nothing else in the rules.

## Task 4 — Client: new jobs
NEW src/services/jobNumberService.ts:
  - allocateJobNumber(): Promise<string> — calls the function (httpsCallable created
    INSIDE this function, see fact 7).
  - isJobNumberTaken(jobNumber): Promise<boolean> — true if a job has that jobId, or if
    jobNumberAllocations/{jobNumber} exists (skip the ledger check when the text contains
    '/').
jobIdService.ts:
  - getNextJobId becomes read-only. No writes. On a year change, show the rollover in
    memory. On error or a missing doc, return '' (no random fallback).
  - loadJobIdSettings does not write either (show the rollover in memory, return the
    defaults if the doc is missing).
  - Delete incrementJobIdSequence once it has no callers.
JobModal.tsx, CREATE path only (editing an existing job is unchanged):
  - Remember the preview number shown.
  - On save, typed = form.jobId.trim().
    If typed is '' or equals the preview: number = await allocateJobNumber().
    Otherwise: if await isJobNumberTaken(typed), show the error "Job number <typed> is
    already used. Clear the box to get the next number automatically." and stop;
    else number = typed.
  - If an allocation succeeded but the save failed, a retry reuses that same number
    (keep it in a ref) instead of reserving another.
  - The validation must no longer demand a Job ID on create (title still required).
  - Help text under the field: "Leave as shown to get the next number automatically when
    you save. Type a number only if you need a specific one."
  - Remove the incrementJobIdSequence call.

## Task 5 — Client: converting a request (cannot run twice)
jobService.ts:
  - Extract the data preparation inside createJob (the equipment filter, the error,
    removeUndefinedForFirestore, the timestamps, createdBy) into one helper used by both
    paths, so createJob behaves exactly as before.
  - NEW createJobFromServiceRequest(requestId, data, userId): Promise<string> — one
    runTransaction:
      read serviceRequests/{requestId}; if it is missing or status !== 'Pending', throw
      "This request has already been converted or cancelled.";
      set the new job (id job-${Date.now()});
      update the request { status: 'Converted', convertedToJobId, updatedAt }.
PendingJobsPage.tsx handleConvertToJob:
  - Keep the first confirm and the customer matching.
  - If customerCode is still empty, a second confirm: "<company> is not linked to a
    customer in the system, so this job will not appear in any customer's equipment
    history. Convert anyway?" Cancel -> stop, nothing written.
  - Before reserving a number, check that at least one equipment row has a name or model
    (same rule as createJob). Otherwise show the same error and stop.
  - number = await allocateJobNumber(); then createJobFromServiceRequest.
  - Remove the getNextJobId, incrementJobIdSequence and convertToJob calls. If
    serviceRequestService.convertToJob then has no caller, delete it.

## Task 6 — Checks
`npm test`, `npx tsc --noEmit`, `npm --prefix functions run build`, `npm run build`. All clean.
Grep: no remaining caller of incrementJobIdSequence; no write to system/jobIdSettings
outside saveJobIdSettings.

## Task 7 — Report
docs/PHASE_46C_RESULT.md: pre-work, the Task 1b list, test counts before/after, all
builds, full diff of changed files, anything in this prompt that proved wrong, and the
owner deploy steps IN THIS ORDER:
  1. firebase deploy --only functions:allocateJobNumber
  2. gcloud run services get-iam-policy allocatejobnumber --region=asia-southeast1
     — if there is no allUsers -> roles/run.invoker binding:
     gcloud run services add-iam-policy-binding allocatejobnumber
       --region=asia-southeast1 --member=allUsers --role=roles/run.invoker
  3. firebase deploy --only firestore:rules
  4. Hosting (the owner's usual way). Hosting must go AFTER step 1, or new jobs cannot be
     saved.
  5. Checks:
     (a) As a NON-admin, create two jobs leaving the number as shown -> two different
         consecutive numbers;
     (b) Type a number that already exists -> the "already used" message, nothing saved;
     (c) As a non-admin, convert a request -> one job, request leaves the Pending list;
     (d) A request with an unknown company -> the warning appears; Cancel writes nothing;
     (e) Settings -> Job ID settings still shows the next number.

## Constraints
  - Touch ONLY: functions/src/jobNumberMath.ts (new), functions/src/allocateJobNumber.ts
    (new), functions/src/index.ts, firestore.rules (one new block),
    src/services/jobNumberService.ts (new), src/services/jobIdService.ts,
    src/services/jobService.ts, src/services/serviceRequestService.ts (deletion only),
    src/components/JobModal.tsx, src/pages/PendingJobsPage.tsx,
    src/services/__tests__/jobNumberMath.test.ts (new), docs/PHASE_46C_RESULT.md.
  - Editing an existing job, the Settings screen, excelSyncService and the
    certificate-number code: no change.
  - Do NOT add dependencies. Do NOT modify existing tests (fact 7).
  - Do NOT deploy, commit or push.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_46C_RESULT.md` shows all tests and builds clean, none modified, and only
   the listed files changed.
2. After the deploy order above: checks a–e pass, and the gcloud check shows the
   allUsers binding.
