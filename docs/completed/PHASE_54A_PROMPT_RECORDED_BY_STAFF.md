# Phase 54A — "Recorded by" = the Job's Staff, frozen at commit

## Model and effort
**Claude Opus 5.5 · Effort: High**
Small edits to the commit path, which already has many callers and tests. The risk is silent: a new refusal at commit breaks existing commit tests, and the Job stores Staff as a user **uid**, so printing the stored value as-is would put a uid on the PDF. Task 1 is a read-only gate.
**STOP rather than work around it** if:
- reading the user directory at commit is refused for a non-admin (staff) user by firestore.rules;
- any existing test would need a change OTHER than the two kinds the owner pre-approved (see Constraints);
- any fact below turns out wrong.

## Context for a fresh session
Series: Phase 54 = a backup PDF of the data record and calculation tables (Excel RawData + RelErr + UncBudget), signed by the record's Reviewer. 54A (this) = the Staff name the PDF prints as "Recorded by". 54B = the PDF module, button, watermark and layout lock. 54C = the Force template script. Previous phase: `docs/completed/PHASE_53_RESULT.md` (tests 214 files / 3684, tsc 0). The pattern copied here is Phase 50H3: `docs/completed/PHASE_50H3_PROMPT_RECEIVED_DATE.md` and `docs/completed/PHASE_50H3_RESULT.md`.

**Owner decisions (2026-10-20):**
1. The PDF's "Recorded by" = the Staff on the Job (as the Excel's JobSetup B5). "Recorded Date" = the Job item's calibration date (already frozen at commit by 50C; nothing to do here).
2. If the Job's Staff is blank at commit, **commit is refused** — same as a blank certificate number, calibration date or Received Date.
3. Pre-approved test changes, the same kinds as 50H3 ruling A: (a) one fixture line per seeded Job adding a Staff value; (b) re-recording a pinned SHA-256 of a committed document when the ONLY difference is the Staff keys in `contextSnapshot.job`. Anything else: stop and ask.

Planner's derivation (not an owner question): Staff typed on the Job after the draft was opened must reach the PDF, so Staff is re-read from the Job at commit, exactly like the 50H3 Received Date.

Verified facts (planner read them 2026-10-20 from C:\Users\seela\Desktop\LIMS-New; re-check each, files may have moved):
- `src/types/index.ts:236` `Job.assignedStaff?: string`. `RecordContextSnapshot` at `:1227-1256`; `job.assignedStaff: string` at `:1236`.
- The Job stores a **uid**: `src/components/JobModal.tsx:626-627` replaces a matched value with `m.uid`; `src/components/JobAssignmentModal.tsx:191` saves `selectedStaffId`. Older Jobs may still hold an email or a typed name.
- `src/services/userService.ts:52` `matchUserFromAssignedStaffValue(raw, users)` resolves uid → email → "first last" → displayName.
- On-screen Staff name rule: `src/components/jobs/JobCardView.tsx:19-30` `staffDisplay` = displayName, else "first last", else email, else the raw value.
- `src/services/calibrationRecordService.ts` (90,490 bytes): `jobReceivedDate` `:1192-1194`; `buildContextSnapshot` `:1196`, `assignedStaff: job.assignedStaff || ''` `:1206` (captured at draft creation only); `CommitInputs` `:613-625`; Job read in `readCommitInputs` `:704-721`; blank checks `:845-861` (Received Date message at `:858-861`); evaluation return `:966-977`; commit write of `contextSnapshot.job` `:1607-1613`; `buildDraftPreview` `:1655`, its `contextSnapshot.job` `:1690-1691`; `commitRecord` `:1510`; `createRevision` `:1901`.
- `firestore.rules` contains no `contextSnapshot` text (grep), so adding a key inside it should need no rules change — unverified for the commit clause; Task 1 confirms.

The problem: nothing on a committed record holds the Staff's printable name, and a Staff entered after the draft was opened never reaches the record.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_54A_PROMPT_RECORDED_BY_STAFF.md — this file
  - docs/completed/PHASE_50H3_RESULT.md — §1c and §8 only: how the same refusal broke fixtures and hashes
  - src/services/calibrationRecordService.ts — :613-625, :704-731, :845-861, :966-977, :1192-1215,
    :1600-1625, :1680-1700
  - src/services/userService.ts — :40-80, and whatever function it has that reads one user / all users
  - src/components/jobs/JobCardView.tsx — :19-30 (the name rule to copy)
  - src/types/index.ts — :1227-1256
  - firestore.rules — the users collection read rule, and the records commit clause

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui. Work ONLY in C:\Users\seela\Desktop\LIMS-New.
Never use GitHub or a cloud copy. Do not commit, and do not ask for a commit or a clean tree.
Baseline: npm.cmd test (expected 214 files / 3684 tests) and npx.cmd tsc --noEmit. Record both.

## Task 1 — Gate (read only; nothing else starts until this is reported)
Answer each with file:line evidence:
  a. Can a signed-in non-admin user (role staff) read users/{uid} and list users under firestore.rules?
     Which existing service function reads one user by uid, and which reads all?
  b. Does the records commit clause in firestore.rules restrict keys inside contextSnapshot?
  c. List every existing test that commits a record or opens Draft preview, and whether its seeded Job
     has assignedStaff. For each without, say whether a one-line fixture addition is enough.
  d. List every existing test that pins a hash or a full toEqual of a committed record document or of
     contextSnapshot.job.
  e. Every reader of contextSnapshot.job.assignedStaff in src/ (exclude __tests__).
  f. Confirm or correct each anchor in this file.
STOP and write docs/PHASE_54A_RESULT.md, then wait for the owner, if: (a) is no for staff; (b) restricts
the keys; or any test in (c)/(d) needs a change outside the two pre-approved kinds.

## Task 2 — Commit and preview (calibrationRecordService.ts, types/index.ts)
  - types: add `assignedStaffName?: string` to RecordContextSnapshot.job, with a doc comment
    "Phase 54A: the Staff's printable name, resolved from the Job at commit; absent before 54A".
  - readCommitInputs: in the same Job read as currentJobReceivedDate, read job.assignedStaff (trimmed)
    and resolve its printable name with the JobCardView :19-30 rule through
    matchUserFromAssignedStaffValue. A value that matches no user prints as typed (legacy names).
    Read users the cheapest way Task 1a allows (one user by uid first; the list only when the value
    is not a uid). Read before the transaction, like the other pre-reads.
  - Blank Staff → refuse with the same mechanism as :858-861. Message:
    "Staff is blank on the Job. Choose the Staff on the Job, save, then commit again."
  - Commit write (:1607-1613) and Draft preview (:1690-1691): write both
    contextSnapshot.job.assignedStaff (the Job's value at commit) and contextSnapshot.job.assignedStaffName.
  - Draft preview of a blank Staff: an issue line in the existing list, not an error.
  - buildContextSnapshot and createRevision unchanged (a revision re-reads at its own commit).

## Task 3 — New tests (existing tests only as pre-approved)
  New file src/services/__tests__/phase54aRecordedByStaff.test.ts, reusing existing mocks as-is:
  1. Job Staff = a user's uid → committed record has assignedStaff = uid and assignedStaffName =
     that user's displayName; with no displayName → "first last".
  2. Job Staff = a typed legacy name matching no user → assignedStaffName = that text.
  3. Draft opened with blank Staff, Staff then set on the Job, commit → the committed record holds it;
     Draft preview before commit shows the same name.
  4. Commit with blank Staff → refused with the message above; the record stays Draft.
  5. Draft preview with blank Staff → the issue line is listed; preview still returns a record.
  6. A revision of a committed record picks up the Job's current Staff at its commit.
  Pre-approved fixture lines / hash re-records: each one listed in the RESULT with file:line, old and
  new value, and a comment in the test "Phase 54A (owner pre-approval 2026-10-20)".

## Task 4 — Status file and report
  - Create docs/PHASE_54_STATUS.md: table of 54A (this, with its outcome), 54B (PDF module, button,
    watermark, layout lock — planned), 54C (Force data-record template script — planned).
  - Write docs/PHASE_54A_RESULT.md containing: pre-work output; Task 1 answers; every file changed with
    lines; tests before and after (files / tests), tsc result; new tests with status; every existing
    test changed and why it falls under the pre-approval; anything in this prompt found wrong.

## Constraints
  - Touch ONLY: src/services/calibrationRecordService.ts, src/types/index.ts,
    src/services/__tests__/phase54aRecordedByStaff.test.ts, the pre-approved fixture/hash lines,
    docs/PHASE_54_STATUS.md, docs/PHASE_54A_RESULT.md. Anything else, stop and ask.
  - Existing tests: ONLY the two pre-approved kinds. Never change an assertion's meaning.
  - Do NOT add dependencies. Do NOT change firestore.rules, Cloud Functions, JobModal, the Job form,
    any PDF template, the builder, or any Job document.
  - Do NOT commit.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_54A_RESULT.md` shows the 6 new tests green, the full suite above 3684 with nothing failing, tsc 0, and only allowed files changed (any existing-test change listed and of a pre-approved kind).
2. Owner screen check:
   - On a Job with no Staff, open a Force draft → Draft preview lists the Staff line; Commit is refused with "Staff is blank on the Job…".
   - Choose the Staff on that Job, Save, Commit again → it commits.
