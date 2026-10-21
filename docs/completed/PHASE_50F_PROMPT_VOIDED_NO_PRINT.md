# Phase 50F — A voided record never prints

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
Small, fully specified change: one status rule in an existing gate function, one button hidden, two new
test files. The design is settled; no shape is open. High rather than Medium because
`RecordEntryPage.tsx` is a 1,719-line file with existing page tests, and a wrong edit there breaks the
record page the lab uses. Stop the session (do not work around it) if: the baseline test count differs
from the one below, an anchor below is not where this prompt says, or an existing test fails after your
change.

## Context for a fresh session
- Governing: `docs/PHASE_50_STATUS.md` (Phase 50 table and open items); previous phase
  `docs/completed/PHASE_50E_RESULT.md`. Audit that found this gap: `docs/completed/PHASE_50A_RESULT.md`
  §4d and gap G1. The DRAFT watermark work it builds on: `docs/completed/PHASE_50C2_RESULT.md`.
- Baseline after 50E (from `PHASE_50_STATUS.md`): `npm test` **192 files / 3437 tests**, `npx tsc --noEmit` 0 errors.
- Verified by the planner on 2026-10-16 (file sizes: `src/services/recordTemplatePrintService.ts` 6,553 bytes,
  mtime 2026-10-12; `src/pages/RecordEntryPage.tsx` 82,697 bytes, mtime 2026-10-16):
  - `recordTemplatePrintService.ts:34` `RecordNotPrintableError`; `:37-42` `WATERMARK_BY_STATUS` has
    draft/committed/reviewed → "DRAFT", superseded → "SUPERSEDED — SEE REVISION", **no voided entry**
    (comment at `:36` says "Voided is Phase 50F's"); `:49` `assertPrintable(_record)` is an empty function;
    it is called at `:111` (`validateTemplate`) and `:122` (`generatePdfBlob`), both before the pinned
    template is resolved.
  - `RecordEntryPage.tsx:1673-1688`: `<TemplateBasedRecordPdfGenerator …>` with the "Print Certificate" /
    "Preview Certificate (Draft)" button is rendered at **every** status, voided included. The Void button
    just above (`:1664`) is already hidden for voided.
  - `src/services/__tests__/recordTemplatePrintService.test.ts:97-101` asserts `assertPrintable` does not
    throw for draft, committed, reviewed, approved, superseded — **voided is not in that list**, so no
    existing test requires a voided record to print. `:192-207` cover the watermark per status.
  - The record print path is reached only through `src/hooks/useTemplatePdfWorkflow.ts` (`:96` validate);
    both its validate (`:117-118`) and generate (`:80-81`) catch an error and show `e.message`.
- The problem: a voided record prints a certificate with **no watermark at all**, identical to an
  Approved one. Owner decision (2026-10-16): a voided record must not print or preview at all; its data
  stays viewable on screen. Superseded keeps its stamp; the missing-data "Continue → '-'" behaviour stays
  as it is.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_50F_PROMPT_VOIDED_NO_PRINT.md — this file
  - src/services/recordTemplatePrintService.ts — the file you change (Task 2)
  - src/pages/RecordEntryPage.tsx lines 1640-1700 only — the button you hide (Task 3);
    plus the record-loading function near line 207 (loadRecord) for the Task 1 question
  - src/services/__tests__/recordTemplatePrintService.test.ts lines 1-60 and 140-210 — the mock set to
    copy for the new service test
  - src/pages/__tests__/phase50eSignOffPosition.test.tsx — the page-test harness to copy for the new page test
Do not survey the codebase beyond these. This prompt supplies the map.

Work ONLY in the local folder C:\Users\seela\Desktop\LIMS-New. Never work on a GitHub or cloud copy.
Do not commit, do not ask the owner to commit, do not require a clean tree.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui (with many uncommitted files — that is normal).

## Task 1 — Gate (nothing else starts until this passes)
1. Run `npm test` and `npx tsc --noEmit`. Expected: 192 files / 3437 tests all passing, tsc 0 errors.
   Different count or any failure → STOP and report. (Known flaky tests are listed in
   docs/PHASE_50_STATUS.md "Open items"; if one of those fails, rerun once and report both runs.)
2. Confirm every anchor in "Context for a fresh session" by CONTENT, and report the line numbers you
   actually find. A mismatch in meaning (not just a shifted line) → STOP.
3. Answer, reading code only, changing nothing: when the recycle bin link
   `/jobs/<jobId>/items/<itemId>/record` (src/pages/VoidedRecordsPage.tsx:211) is opened for a voided
   record, does RecordEntryPage show THAT voided record, the item's live record, or something else?
   Quote the lines that decide it. This is a question for the owner's screen check only — do NOT change
   VoidedRecordsPage or loadRecord, whatever the answer.

## Task 2 — The gate refuses a voided record (service)
In src/services/recordTemplatePrintService.ts:
  - assertPrintable(record): when record.status === 'voided', throw
    new RecordNotPrintableError('This record is voided. A voided record cannot be printed.')
    Every other status: no change (does not throw). Rename the parameter from _record to record.
  - Update the comments that are now wrong: the header "Lifecycle gating" paragraph (add one sentence:
    voided never prints, Phase 50F), the comment at :36 and the doc comment above assertPrintable.
  - Do NOT change WATERMARK_BY_STATUS entries, the watermark loop, or anything else in the file.

## Task 3 — No print button on a voided record (page)
In src/pages/RecordEntryPage.tsx, around :1673-1688 only:
  - Render <TemplateBasedRecordPdfGenerator …> only when record.status !== 'voided'.
  - When voided, render instead:
      <span className="text-xs text-gray-500" data-testid="voided-no-print">A voided record cannot be printed.</span>
  - Update the comment above it (it says "at every status").
  - Touch nothing else in the file.

## Task 4 — Tests (two NEW files; edit no existing test)
A. src/services/__tests__/phase50fVoidedNoPrint.test.ts — copy the vi.mock set from
   recordTemplatePrintService.test.ts. Table-driven over all six statuses:
     draft / committed / reviewed → generatePdfBlob succeeds, watermark "DRAFT" on every page
     approved                     → succeeds, no watermark
     superseded                   → succeeds, "SUPERSEDED — SEE REVISION" on every page
     voided                       → generatePdfBlob AND validateTemplate reject with
                                    RecordNotPrintableError and the exact message from Task 2;
                                    the renderer, the resolver and getVersion are never called
   Plus: assertPrintable throws for voided and does not throw for the other five.
B. src/pages/__tests__/phase50fVoidedNoPrintButton.test.tsx — copy the harness of
   phase50eSignOffPosition.test.tsx. A voided record: no button named "Print Certificate" or
   "Preview Certificate (Draft)", and data-testid="voided-no-print" is shown. An approved record:
   "Print Certificate" is shown and voided-no-print is not.
   If that harness cannot load a voided record directly, reach the voided state through the page's own
   Void flow (click "Void Record", give a reason, confirm; mock voidRecord and the refreshed
   getRecordById to return the voided record). If neither works, STOP and report why — do not edit the
   existing harness file.
Then run npm test and npx tsc --noEmit again. Expected: 194 files, 3437 + your new tests, all passing,
tsc 0. Any existing test failing → STOP, report it, do not change it.

## Task 5 — Report
Write docs/PHASE_50F_RESULT.md containing:
  1. Pre-work output (all four commands, full paths).
  2. Baseline and final test counts (files / tests) and tsc result, with the command output lines.
  3. Every anchor from the Context, with the line numbers actually found.
  4. The Task 1.3 answer, with the quoted lines.
  5. The diff of recordTemplatePrintService.ts and RecordEntryPage.tsx (git diff of those two files,
     only the hunks you made — both files already had uncommitted changes before this phase; say which
     hunks are yours).
  6. The list of every file you created or changed. It must be exactly: the two files above, the two new
     test files, this RESULT file.
  7. Anything in this prompt that proved wrong.
  8. For the owner, in Thai, 3-5 lines: how to see it on screen (depends on the Task 1.3 answer).

## Constraints
  - Touch ONLY the files named above. Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies.
  - Do NOT change: the DRAFT / SUPERSEDED watermarks, the missing-data dialog or its "-" output,
    VoidedRecordsPage, the Void button or voidRecord, Job PDFs, useTemplatePdfWorkflow,
    TemplateBasedRecordPdfGenerator.
  - Do NOT move or delete any file in docs/. Do NOT commit.
  - Work only in C:\Users\seela\Desktop\LIMS-New — never GitHub, never a cloud copy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
- `docs/PHASE_50F_RESULT.md` shows 194 test files, all passing, tsc 0, and no existing test changed.
- The six-status test passes: only Approved prints clean, DRAFT / SUPERSEDED stamps unchanged, voided refused
  with "This record is voided. A voided record cannot be printed."
- On screen (if Task 1.3 says the recycle-bin link opens the voided record): open Voided Records → click the
  voided test record → no "Print Certificate" button; the grey line "A voided record cannot be printed." is
  where it was.
