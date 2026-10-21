# Phase 50H3 — "Received Date" = the Job's Start Date

## Model and effort
**Claude Opus 5.5 · Effort: High**
Small edits to files that already have callers and tests (Job form, record service, builder labels). The hard part is the commit path: a new refusal at commit can silently break existing commit tests, and a snapshot read in the wrong place leaves old drafts blank. So Task 1 is a read-only gate.
**STOP rather than work around it** if:
- making this work would need an existing test edited (a test that looks up the label "Start Date", or a commit test whose Job has no start date);
- a "Job Date (Received)" label sits on an input users type into (then `job.date` is not "unused", and this prompt is wrong);
- any fact below anchored to the 50H3 proposal turns out wrong.

## Context for a fresh session
- Previous: `docs/completed/PHASE_50H2_RESULT.md` (owner ruling A: Received Date stays bound to `record.contextSnapshot.job.receivedDate`, lines 5 and 243). Status: `docs/PHASE_50_STATUS.md` lines 44-45.
- Read-only survey already done: `docs/PHASE_50H3_PROPOSAL_RECEIVED_DATE.md` (Claude Code, 2026-10-19). Its line anchors are used below; they were not re-checked by the planner, so confirm each one before relying on it.

**Owner decisions (2026-10-19), which replace the proposal's §3–§6:**
1. "Received Date" on a certificate = the day the lab received the item, or for on-site work the day the team arrived on site.
2. The Job's existing **Start Date is always that day**. No new field. The stored key stays `startDate`; no data repair.
3. Every user-visible label "Start Date" for the Job's `startDate` becomes **"Received Date"**. Form hint: **"Item received at the lab, or arrival on site — printed on certificates"**.
4. The certificate takes the date from the Job **at commit** (and in Draft preview), like the 50C calibration date. A draft created before the date was entered gets it at commit.
5. If the date is blank at commit, **commit is refused** (same pattern as a blank certificate number or calibration date, 50C).
6. Job PDF key `job.date` keeps printing what it prints now. Only its builder label "Job Date (Received)" becomes **"Job Date (not used)"**, so the builder does not show two "Received" entries.

Facts from the proposal (confirm):
- Snapshot built in `buildContextSnapshot` (`calibrationRecordService.ts:1158`), `job.receivedDate || ''` at `:1169`; called at draft creation `:1384` and at revision `:1903`.
- At commit only item fields are re-read from the Job (`:690-715`, written at `:1566-1580`); Draft preview the same (`:1645-1656`). `contextSnapshot.job` is copied as stored (`:977-978`, `:1058-1059`).
- Job form: "Start Date" input with hint "When the job begins" at `JobModal.tsx:2401-2414`.
- Builder labels: `dataSourceDiscoveryService.ts:154` ("Job Date (Received)"); also `JobInformationSection.tsx:111, 211`.
- Force certificate template binds `record.contextSnapshot.job.receivedDate` (`scripts/createForceCertificatePdfTemplate.ts:356`) — NOT changed.
- `calibrationRecordService.test.ts:158-167` expects the snapshot job to equal a fixture with `receivedDate: '2026-01-01'`.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_50H3_PROMPT_RECEIVED_DATE.md — this file (owner decisions override the proposal)
  - docs/PHASE_50H3_PROPOSAL_RECEIVED_DATE.md — §2 only, for the anchors
  - src/services/calibrationRecordService.ts — :690-715, :1158-1175, :1384, :1566-1580, :1645-1656, :1903,
    and the 50C blank certificate-number / calibration-date refusal (find it next to :690-715)
  - src/components/JobModal.tsx — :2401-2414
  - src/services/dataSourceDiscoveryService.ts — the Job entries near :154
  - src/services/__tests__/phase50h2ForceCertificatePdfTemplate.test.ts — pattern for the print test

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui. Work ONLY in C:\Users\seela\Desktop\LIMS-New.
Never use GitHub or a cloud copy. Do not commit, and do not ask for a commit or a clean tree.
Baseline: npm.cmd test (expected 206 files / 3609 tests) and npx.cmd tsc --noEmit. Record both.

## Task 1 — Gate (read only; nothing else starts until this is reported)
Answer each with file:line evidence:
  a. List every user-visible text "Start Date" in src/ (exclude __tests__) and say whether it labels the
     Job's startDate. Same for "Job Date (Received)", and say whether any of them is a typeable input.
  b. List every existing test that finds an element by the text/label "Start Date" or "Job Date (Received)".
  c. List every existing test that commits a record or opens Draft preview, and whether its Job fixture
     has startDate, receivedDate, both or neither.
  d. Confirm or correct each proposal anchor used in this file.
If (b) is non-empty, or any test in (c) has neither date, or a "Job Date (Received)" label is a typeable
input: STOP, write the findings to docs/PHASE_50H3_RESULT.md, and wait for the owner.

## Task 2 — Snapshot and commit (calibrationRecordService.ts)
  - buildContextSnapshot: job.receivedDate in the snapshot = job.startDate || job.receivedDate || ''.
    (startDate first per owner decision 2; the old key is only a fallback, so existing fixtures stay valid.)
  - At commit, re-read that value from the Job, the same way and in the same place as the 50C item
    fields, and write it to contextSnapshot.job.receivedDate of the committed record.
  - If the re-read value is blank, refuse the commit with the same mechanism as the 50C blank checks.
    Message: "Received Date on the Job is blank. Enter it on the Job, save, then commit again."
  - Draft preview: show the re-read value, as it already does for the 50C fields. A blank value is a
    missing-data line in preview, not an error (preview of an incomplete draft stays allowed).
  - Revision needs no extra change (it calls buildContextSnapshot); confirm with a test.

## Task 3 — Labels
  - JobModal.tsx: label "Start Date" → "Received Date"; hint → "Item received at the lab, or arrival on
    site — printed on certificates". Form state, key and save code unchanged.
  - Every other label found in Task 1a that names the Job's startDate → "Received Date".
  - Every "Job Date (Received)" label → "Job Date (not used)". What job.date prints does not change.
  - Text only. No key renames, no layout changes.

## Task 4 — New tests (no existing test edited)
  New files, e.g. src/components/__tests__/JobModal.phase50h3.test.tsx and
  src/services/__tests__/phase50h3ReceivedDate.test.ts, reusing existing mocks as-is:
  1. Job form shows the label "Received Date" and the new hint; no "Start Date" label remains.
  2. Draft from a Job with startDate '2026-09-11' → snapshot job.receivedDate '2026-09-11'.
  3. Job with only the old receivedDate → snapshot uses it; with both → startDate wins.
  4. Draft created with a blank date, then the Job's startDate set, then commit → committed record holds
     the date; Draft preview before commit shows the same date.
  5. Commit with a blank date → refused with the message above; the record stays Draft.
  6. Revision of a committed record picks up the Job's current startDate.
  7. Force certificate print (pattern of phase50h2ForceCertificatePdfTemplate.test.ts) with the date
     '2026-09-11' prints "11/09/2026" on page 1 and missingData does not list Received Date.
  8. Builder data-source list shows "Received Date" and "Job Date (not used)".

## Task 5 — Report
Write docs/PHASE_50H3_RESULT.md containing: pre-work output; Task 1 answers; every file changed with
the lines changed; tests before and after (files / tests), tsc result; the new test list with status;
anything in this prompt found wrong.

## Constraints
  - Touch ONLY: src/services/calibrationRecordService.ts, src/components/JobModal.tsx,
    src/services/dataSourceDiscoveryService.ts, the label files found in Task 1a (labels only),
    the two new test files, docs/PHASE_50H3_RESULT.md. Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT change firestore.rules, Cloud Functions, the Force certificate
    template script, any PDF template in Firestore, or the Excel copy-text row.
  - Do NOT rename the stored key startDate and do NOT write to existing Job documents.
  - Do NOT commit.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_50H3_RESULT.md` shows the new tests green, the full suite above 3609 with nothing failing, tsc 0, no existing test edited, and only the allowed files changed.
2. Owner screen check:
   - Open a Job: the field reads "Received Date" with the new hint. Enter a date and Save.
   - On a Force draft for that Job, open Draft preview: page 1 shows the date as DD/MM/YYYY, and the missing-data list has no Received Date line.
   - On a Job with a blank Received Date, try Commit: it is refused with "Received Date on the Job is blank…".
   - In the PDF builder, the Job list shows "Received Date" and "Job Date (not used)".
