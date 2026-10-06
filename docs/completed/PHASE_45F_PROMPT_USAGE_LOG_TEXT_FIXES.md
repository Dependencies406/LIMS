# Phase 45F — Garbled text, an untrue warning, and broken CSV rows in the usage-log screens

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
These are mechanical text fixes in three files, plus one small pure function with a
test. Nothing here changes data or behaviour beyond what is listed.

## Context for a fresh session
Found while verifying Phase 45E (`docs/completed/PHASE_45E_RESULT.md`). The owner asked
for all three to be fixed. For the untrue warning, the plain fix was chosen: make the
text say what really happens. Editing a log does NOT change the equipment's status.

Verified facts (read 2026-10-04 from `C:\Users\seela\Desktop\LIMS-New`; locate by
CONTENT, report actual lines):
1. **Mis-encoded text that users see.** UTF-8 characters were saved double-encoded:
   - `src/components/JobSelector.tsx`: `Loading jobsâ€¦` (:122) and
     `Search by job number, title or customerâ€¦` (:168).
   - `src/components/UsageLogEditModal.tsx`: close button `Ã—` (:163); toggle labels
     `âœ“ Pass` / `âœ— Fail` (:212-213, :225-226), `âœ“ Valid` / `âœ— Expired` (:238-239),
     `âœ“ Normal` / `âš  Abnormal` (:257-258); placeholders `Describe the issueâ€¦` (:276),
     `Any additional observationsâ€¦` (:311); `âœ“ PASS` / `âœ— FAIL` (:335);
     `âš  Saving with FAIL…` (:344); `Savingâ€¦` (:363). Comments in the same file carry
     the same damage (`â”€`, `â†’`).
   Mapping: `â€¦`→`…`  `âœ“`→`✓`  `âœ—`→`✗`  `âš `→`⚠`  `Ã—`→`×`  `â”€`→`─`  `â†’`→`→`.
2. **Untrue warning.** `UsageLogEditModal.tsx:343-345` shows "Saving with FAIL will mark
   equipment Out of Service" when the edited log fails. But save goes through
   `updateUsageLog` (`equipmentControlService.ts:403-416`), which only updates the log
   document and never touches the equipment's status. Only a NEW log
   (`addUsageLog`) changes status.
3. **CSV rows break on a `"`.** `UsageLogHistoryPage.tsx:66` builds each cell as
   `` `"${c}"` `` without doubling embedded quotes. A note or job title such as
   `12" gauge` splits the row.

## Prompt
```
Read first:
  - CLAUDE.md
  - docs/PHASE_45F_PROMPT_USAGE_LOG_TEXT_FIXES.md — this file
  - src/components/UsageLogEditModal.tsx — whole file
  - src/components/JobSelector.tsx — ONLY :115-175
  - src/pages/equipment/UsageLogHistoryPage.tsx — ONLY exportCsv (near :57-75)
  - src/pages/equipment/__tests__/retirementNotes.test.ts — to copy its Firebase mock

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    git log --oneline -3
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Expected branch: feature/trace-ui. The owner commits himself:
the Phase 45 work may be committed or still uncommitted. Either is fine. Do not commit,
stash, restore or clean anything.

## Task 1 — Baseline
`npm test` and `npx tsc --noEmit`. Expected 98 files / 2056 tests, tsc clean. If any
test fails, STOP. If the count differs but everything passes, report it and continue.

## Task 2 — Fix the mis-encoded text
In JobSelector.tsx and UsageLogEditModal.tsx ONLY, replace every damaged sequence
using the mapping in fact 1, in visible text and in comments. Do this with exact
string replacements, not by re-encoding the file. Afterwards, search both files for
`â` and `Ã` and show that nothing is left. Show `git diff --stat` for both.
Do not touch other files that may have the same damage. List them in the report only.

## Task 3 — Make the edit warning true
UsageLogEditModal.tsx :343-345, the hasFailure branch: replace the text with
"⚠ This log will be saved as FAIL. Editing a log does not change the equipment's status."
Keep the pass branch text as it is. Change nothing else in the save path.

## Task 4 — CSV quoting, with proof
In UsageLogHistoryPage.tsx export a pure function
  csvCell(value: unknown): string  ->  `"${String(value ?? '').replace(/"/g, '""')}"`
and use it in exportCsv instead of the inline `` `"${c}"` ``.
NEW src/pages/equipment/__tests__/usageLogCsv.test.ts (copy the Firebase mock from
retirementNotes.test.ts): plain text; a value containing `"` is doubled; null/undefined
-> `""`; commas and newlines stay inside the quotes; Thai text unchanged.

## Task 5 — Report
docs/PHASE_45F_RESULT.md: pre-work, test counts before/after, tsc, `git diff` of the
three source files, the "nothing left" search output, the other files found with the
same damage (Task 2), and anything in this prompt that proved wrong.

## Constraints
  - Touch ONLY: src/components/JobSelector.tsx, src/components/UsageLogEditModal.tsx,
    src/pages/equipment/UsageLogHistoryPage.tsx (exportCsv + csvCell),
    src/pages/equipment/__tests__/usageLogCsv.test.ts (new), docs/PHASE_45F_RESULT.md.
  - Do NOT change any service, status logic, data, or other screens.
  - Do NOT modify existing tests. Do NOT add dependencies.
  - Do NOT commit, push or deploy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_45F_RESULT.md` shows all tests passing (one new file added), none
   modified, tsc clean, and only the listed files changed.
2. The job picker and the usage-log Edit window show `…`, `✓`, `✗`, `⚠`, `×` correctly.
3. Editing a log to FAIL shows the new message. The equipment's status does not change.
4. A CSV exported from Usage Log History opens in Excel with every row intact, even
   when a note contains `"`.
