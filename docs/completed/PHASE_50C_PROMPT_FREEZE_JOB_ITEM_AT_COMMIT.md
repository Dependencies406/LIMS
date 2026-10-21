# Phase 50C — Freeze the Job item's certificate number, calibration date and method at commit

## Model and effort
**Claude Opus 5.5 · Effort: High**
This phase edits the commit path, which is in production use and covered by tests. If it goes wrong, a
certificate silently carries the wrong number or date. The hard part is the commit pre-read: it runs
outside the transaction and the retry path skips it. Copy the 49B pattern exactly. Stop if the pattern
does not fit, if firestore.rules turns out to check the record's contextSnapshot, or if any existing test
would need changing.

## Context for a fresh session
- Previous phase: `docs/PHASE_50B_RESULT.md`. Audit: `docs/PHASE_50A_RESULT.md` (§4 rows 2, 17, 22; gap G9).
  Status: `docs/PHASE_50_STATUS.md`. ADR-005 (lifecycle), ADR-019 (certificate numbers).
- Verified by the planner on 2026-10-12, read from `C:\Users\seela\Desktop\LIMS-New`:
  - `src/types/index.ts:357-371`: the Job item has `calibrationMethods?`, `calibrationDate?` (ISO
    yyyy-mm-dd) and `certificateNumber?` ("lab may re-issue on the job").
  - `src/types/index.ts:1218-1243`: `RecordContextSnapshot.item` holds `certificateNumber` but has **no**
    calibration date and **no** method.
  - `src/services/calibrationRecordService.ts`:
    - `:720-746` `buildContextSnapshot` copies the item at draft creation. It is called at `:943`
      (create) and `:1574` (revision).
    - `:1030` `commitRecord`.
    - `:1087-1104` is the Phase 49B pre-read. For a draft only, it reads the Job as it is now, finds the
      item, throws if the item is gone, and keeps `currentItemUuc`.
    - `:1186-1210` shows the pattern for collecting commit problems in `issues`.
    - `:1271` refuses the commit when `issues.length > 0` (`RecordNotCommittableError`, `:527-531`).
    - `:1332-1340` writes `contextSnapshot` back with `item.resolution` / `item.unit` replaced, keeping
      every other key as stored.
    - `:548-551` (read) and `:621-624` (write) copy `contextSnapshot.item` field by field via spread.
  - `firestore.rules`: the word `contextSnapshot` does not appear in it (searched). The records block
    starts at `:329`. So the rules are not expected to block the new keys. Unverified for nested-map
    shape checks: confirm in Task 1.
  - The test to copy: `src/services/__tests__/phase49bRecordUucVariables.test.ts:19-20` (fakeFirestore
    mock) and `:310-360` (`commitRecord — evaluates with the CURRENT Job item`).

**The problem.** The certificate must print three values from the Job item: the certificate number, the
calibration date, and the method (e.g. SCS-CP-01).
- Today the record copies the certificate number once, when the draft is created, and never copies the
  calibration date or the method.
- A correction made on the Job after the technician opened the record never reaches the certificate.
- Nothing stops a record from committing with no certificate number or no calibration date.

**Owner decisions (2026-10-12).**
- D1. Certificate No. on the certificate = the number on the Job item.
- D2. Calibration date = the date on the Job item.
- D3. Issued date = the approval date. Nothing to do here; `approvedAt` already exists.
- D4. Same rule as 49B: read the Job item **as it is at commit** and freeze it on the record.
- D5. A blank certificate number on the Job item **blocks commit**.
- D6. A blank calibration date on the Job item **blocks commit**.
- D7. A blank method does NOT block commit. It is frozen as '' and prints "-".

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_50C_PROMPT_FREEZE_JOB_ITEM_AT_COMMIT.md — this file (decisions D1–D7)
  - src/types/index.ts:345-372 and :1210-1245 — Job item fields and RecordContextSnapshot
  - src/services/calibrationRecordService.ts — ONLY :520-535, :540-560, :615-630, :715-750, :1030-1110,
    :1180-1215, :1265-1345, :1565-1600. Locate each block by its content and report the lines you find.
  - firestore.rules:329-420 — the records block only
  - src/services/__tests__/phase49bRecordUucVariables.test.ts:1-60 and :305-400 — the pattern to copy
Do not re-survey anything else.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui. Work only in
C:\Users\seela\Desktop\LIMS-New. Never use GitHub or any cloud copy. Do not commit,
do not stash, and do not ask the owner to commit. Uncommitted work is normal; leave
every file you are not told to edit exactly as it is.
Run `npm test` and `npx tsc --noEmit` once; record the totals / error count as the baseline.

## Task 1 — Gate: rules check, then the test written first
  a. In firestore.rules:329-420, report whether any rule constrains the keys or shape of
     contextSnapshot / contextSnapshot.item on create or on the draft→committed update. If one
     does, STOP and report. Do not edit the rules.
  b. Create src/services/__tests__/phase50cFreezeJobItem.test.ts, using the fakeFirestore mock
     the same way phase49bRecordUucVariables.test.ts does. Prove:
     1. Draft created when the Job item has certificateNumber 'A', calibrationDate '2026-10-01',
        calibrationMethods 'M1'. The Job item is then edited to 'B', '2026-10-05', 'M2'.
        commitRecord succeeds, and the stored record has contextSnapshot.item.certificateNumber 'B',
        .calibrationDate '2026-10-05', .calibrationMethods 'M2'.
     2. Job item certificateNumber blank (''/absent): commit is refused (RecordNotCommittableError).
        The message names "certificate number" and says to fill it on the Job. The record stays
        draft, and no record number is taken (counter unchanged).
     3. Job item calibrationDate blank: refused the same way, the message naming "calibration date".
     4. Both blank: one refusal listing both.
     5. calibrationMethods blank: commit succeeds and the frozen method is ''.
     6. Idempotent retry of an already-committed record does not read the Job again and returns
        the same number (the existing behaviour, re-asserted).
     7. A stored record document WITHOUT calibrationDate / calibrationMethods (committed before this
        phase) reads back with both as '' and every other field unchanged.
     8. The 49B values (resolution, unit) are still frozen exactly as before in the same commit.
  Run it: it must FAIL before Task 2 for the right reasons. Record that output. Nothing else
  starts until this test exists and fails as expected.

## Task 2 — Types
src/types/index.ts, RecordContextSnapshot.item: add `calibrationDate: string` and
`calibrationMethods: string`, each with a one-line comment. Both are frozen from the Job item at
commit (Phase 50C D4); '' when blank or on a record committed before 50C.

## Task 3 — Commit and read
In calibrationRecordService.ts only:
  a. buildContextSnapshot (:720-746): also copy calibrationDate and calibrationMethods (|| ''),
     so a draft shows them too.
  b. The 49B pre-read (:1087-1104): from the same item lookup, also keep certificateNumber,
     calibrationDate and calibrationMethods, normalised with `|| ''` and trimmed. Do not add a
     second Job read.
  c. Inside the transaction, next to the other `issues.push` checks (:1186-1210): a blank
     certificate number and a blank calibration date each push one plain-English issue. Example:
     "Certificate number is blank on the Job item. Fill it in on the Job, then commit again." Use
     the same wording style for the calibration date. Do NOT check the method.
  d. The contextSnapshot write (:1332-1340): replace item.certificateNumber, item.calibrationDate
     and item.calibrationMethods with the pre-read values, alongside resolution/unit. Keep every
     other key as stored.
  e. Read (:548-551) and write (:621-624): make sure an absent calibrationDate / calibrationMethods
     reads as ''. Change these lines only if needed. Leave everything else alone.
  f. The revision path (:1565-1600) goes through buildContextSnapshot and then commitRecord. Report
     what it now does. Change nothing there beyond what (a) already gives.

## Task 4 — Report, then move finished files
Write docs/PHASE_50C_RESULT.md containing:
  1. Pre-work output (full paths); baseline npm test totals and tsc error count.
  2. Task 1a finding with the rule lines read; the Task 1b failing output, then passing output.
  3. Each file changed with line ranges and a one-line reason; `git diff --stat` for tracked files;
     the full content of the new test file.
  4. npm test totals after: baseline + only the new tests, 0 failures. tsc no higher than baseline.
  5. What the technician sees on the record page when commit is refused for a blank certificate
     number. Read the page's existing commit-error handling and quote the code that shows it. Do
     not change the page.
  6. Anything in this prompt that proved wrong.
  7. `git status`: each entry changed compared with the start.
Then, as the LAST step, move these finished files from docs\ into docs\completed\ (create no other
folders, overwrite nothing):
    Move-Item docs\PHASE_49_STATUS.md, docs\PHASE_50A_PROMPT_CERTIFICATE_FIT_AUDIT.md,
      docs\PHASE_50A_RESULT.md, docs\PHASE_50B_PROMPT_DIRECTION_RECORD_TABLE.md,
      docs\PHASE_50B_RESULT.md docs\completed\
If a file is already gone or already in completed\, skip it and say so. Do NOT move
PHASE_50_STATUS.md or any PHASE_50C file. Append the Move-Item output and a listing of docs\ to the
RESULT file.

## Constraints
  - Touch ONLY: src/types/index.ts (RecordContextSnapshot.item only),
    src/services/calibrationRecordService.ts (only the blocks named in Task 3), the new test file,
    docs/PHASE_50C_RESULT.md, and the file moves in Task 4. Anything else: stop and ask.
  - Do NOT edit firestore.rules, the record page, the Jobs screens, the PDF/print code or
    certificate-number allocation.
  - Do NOT modify, skip or weaken existing tests. If one fails, stop and explain; do not "fix" it.
  - Do NOT add dependencies. Do NOT backfill or migrate existing records.
  - Do NOT start the dev server, log in, read/write real Firestore, or run admin scripts. Never
    commit a real record.
  - Do NOT commit, stash, switch branches, or use GitHub / any cloud copy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
`docs/PHASE_50C_RESULT.md` shows:
- The new test failed before the change and passes after.
- The test proves all of these:
  - The record freezes the Job item's certificate number, calibration date and method as they are at
    commit.
  - A blank certificate number or a blank calibration date blocks commit with a clear message, and no
    number is taken.
  - A blank method still commits.
  - Old records read normally.
- All old tests pass unchanged, and there are no new type errors.
- Only the named files were changed.
- The docs\ folder no longer holds the 49 status file or the 50A / 50B files.
