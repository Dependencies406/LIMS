# Phase 54B correction — version-reset refusal names the data record too

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
This is a one-sentence text change. It has one source line and three test constants, and every location is listed below. Nothing about it is open to design. STOP if the text is found anywhere other than the four places listed.

## Context for a fresh session
Phase 54B (`docs/PHASE_54B_RESULT.md`, 218 files / 3748 tests, tsc 0) made the Admin version reset also refuse a template locked to a data record. The refusal still says "used for a certificate" (RESULT §9.7).

**Owner decision (2026-10-20):** the message becomes
`This template has been used for a certificate or data record, so its versions cannot be reset. Use Duplicate instead.`

The owner approves changing the pinned text in the three tests below to this exact sentence. This is the only change to existing tests that is allowed.

Verified (planner grep, 2026-10-20). The sentence occurs exactly 4 times in `src/`:
- `src/services/pdfTemplateService.ts:36-37` — `RESET_REFUSED_USED`, the only source use (thrown at `:339`)
- `src/services/__tests__/phase50g3PdfTemplateVersionReset.test.ts:44`
- `src/components/__tests__/phase50g3PdfTemplateVersionReset.test.tsx:57`
- `src/services/__tests__/phase54bDataRecordLayout.test.ts:339`

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1
  - docs/PHASE_54B_CORRECTION_RESET_MESSAGE.md — this file
  - the four lines listed in it (nothing else)

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup. Expected branch: feature/trace-ui.
Work ONLY in C:\Users\seela\Desktop\LIMS-New. Never use GitHub or a cloud copy. Do not commit.
Baseline: npm.cmd test (expected 218 files / 3748 tests) and npx.cmd tsc --noEmit.

## Task 1 — Gate
Search src/, scripts/ and functions/src for "used for a certificate". If it occurs anywhere other
than the four listed places, STOP and report.

## Task 2 — Change the text
In the 4 places, replace "used for a certificate," with "used for a certificate or data record,".
Keep every other character, including line endings. In each test, add the comment
"Phase 54B correction (owner decision 2026-10-20)". Update RESET_REFUSED_USED's doc comment if it
mentions only certificates.

## Task 3 — Housekeeping and report
  - Move docs/PHASE_54B_PROMPT_DATA_RECORD_PDF.md, docs/PHASE_54B_RESULT.md, this file and
    docs/PHASE_54B_CORRECTION_RESULT.md into docs/completed/. Mark 54B closed in
    docs/PHASE_54_STATUS.md, noting this correction.
  - Write docs/PHASE_54B_CORRECTION_RESULT.md containing: pre-work output; Task 1 search output;
    each line changed (old → new); tests before/after; tsc result.

## Constraints
  - Touch ONLY the four files above, docs/PHASE_54_STATUS.md, docs/PHASE_54B_CORRECTION_RESULT.md
    and the moves into docs/completed/. Anything else, stop and ask.
  - No other test change. No dependency. Do not deploy, do not commit.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
- The RESULT shows only the 4 lines changed. The suite is still 218 files / 3748 tests, all passing, and tsc is 0.
- Owner check, after deploying hosting: as Admin, Reset versions on a template that has been locked is refused with "…used for a certificate or data record…".
