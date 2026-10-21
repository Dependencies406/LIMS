# Phase 50D2 — Correction: `texts` only when a text block exists, then Task 4

## Model and effort
**Claude Opus 5.5 · Effort: High**
The engine work (Tasks 1–3) is done and verified by its own gate. What remains is a one-line design
correction in the mockup result and the screens (settled UI work over existing callers). STOP if the
full suite is not green after Part 1, or if any existing test needs an edit.

## Context for a fresh session
- Read `docs/PHASE_50D2_RESULT_STOPPED.md` first: Tasks 1–3 are built and uncommitted; Task 4 was not
  started.
- **The planner's prompt was wrong.** `docs/PHASE_50D2_PROMPT_CERTIFICATE_TEXT.md` Task 3a required
  `texts: {}` on every mockup result, which breaks the existing byte-identical guard
  `src/services/__tests__/phase49gSummaryInRowFormulas.test.ts:552-554`. That guard is correct and
  stays as it is. The planner's ruling is **Option B** from the STOPPED file. It also matches decision D7
  ("a template with no text block behaves exactly as today"), which the prompt should have applied to
  the mockup result too.
- The screen tests go in a NEW file (STOPPED file, "Prompt conflicts" 2). The existing screen test
  files are not edited.
- Owner check correction: the Test Data tab is unmounted when you leave it
  (`RecorderTemplateBuilderPage.tsx:2255`). After the text is changed on Report Blocks, the inputs must
  be typed again (STOPPED file, "Prompt conflicts" 4).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_50D2_CORRECTION_TEXTS_FIELD.md — this file
  - docs/PHASE_50D2_RESULT_STOPPED.md — what is already built, where, and the Option B proof
  - docs/PHASE_50D2_PROMPT_CERTIFICATE_TEXT.md — ONLY "Task 4 — Screens" and "Constraints"
  - the files Task 4 names, only at the anchors it gives (locate by content; report the lines)
Do not re-read or re-survey anything Tasks 1–3 already covered.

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
Copy every existing file you will edit to the session temp folder before editing.
Run `npm test` and `npx tsc --noEmit`; record the baseline. Expected: 1 file / 4 tests failing,
all in phase49gSummaryInRowFormulas.test.ts (the STOPPED state), tsc 0. Anything else → STOP.

## Part 1 — Option B
  - MockupResult: `texts?:` (optional). evaluateMockup returns `texts` ONLY when the template has at least
    one `kind === 'text'` block; otherwise the result is exactly what it was before 50D2.
  - Where commit and the draft preview read it: `texts ?? {}`.
  - In src/services/__tests__/phase50d2CertificateText.test.ts (your own new file, not an existing test)
    change the one expectation `{}` → `undefined` for a template without a text block.
  - phase49gSummaryInRowFormulas.test.ts is NOT edited.
Run the full suite: 0 failures, tsc 0. Report the totals (expected 177 files / 3255 tests, as in your
Option B trial). If not green, STOP.

## Part 2 — Task 4 of the prompt (Screens)
Do Task 4 of docs/PHASE_50D2_PROMPT_CERTIFICATE_TEXT.md as written, with ONE change: put every screen
test in the NEW file src/pages/__tests__/phase50d2CertificateTextScreens.test.tsx. Do not edit the
existing screen test files. Copy their render setup/mocks as needed.

## Part 3 — Housekeeping
If any file of an already closed phase is in the docs/ root, move it to docs/completed/ and list it.
Expected: none. Do NOT move PHASE_50_STATUS.md, FORMULA_REFERENCE.md or any PHASE_50D2 file.

## Part 4 — Report
Write docs/PHASE_50D2_RESULT.md (the final report; keep PHASE_50D2_RESULT_STOPPED.md as it is):
  1. Pre-work output (full paths) and the baseline above.
  2. Part 1: the code change in full, and the suite totals after it.
  3. Part 2: each file changed with line ranges; where the "Certificate text" box, the Approve reason and
     the "Show certificate text" button are; the builder label and hint text as they now read.
  4. The full content of phase50d2CertificateTextScreens.test.tsx and of
     phase50d2CertificateText.test.ts (final), and textFunctions.ts in full.
  5. npm test totals and tsc after (0 failures, no existing test edited).
  6. What the owner sees, step by step (use the owner check below; correct it if anything differs).
  7. Anything in this file that proved wrong.
  8. `git status`: each entry changed compared with the start of Phase 50D2
     (the STOPPED file's list plus this session's changes).

## Constraints
  - Touch ONLY: src/services/recorderTemplateMockup.ts, src/services/calibrationRecordService.ts (only
    the `texts ?? {}` reads), src/services/__tests__/phase50d2CertificateText.test.ts, the files named
    in Task 4 of the prompt (RecordEntryPage.tsx, RecorderTemplateBuilderPage.tsx :1885-1910 only,
    TestDataRecordPreview.tsx), the new screen test file, docs/PHASE_50D2_RESULT.md, and moves under
    Part 3. Anything else: stop and ask.
  - All constraints of the original prompt still apply (no PDF work, no Remark, no Force template, no
    rules, no help/autocomplete, no edit to approveBlockedReason / reviewRecord / commit refusals).
  - Do NOT modify, skip or weaken any existing test. If one fails, stop and explain.
  - Do NOT add dependencies. Do NOT start or restart the dev server, log in, use real Firestore, run
    admin scripts, commit a record, commit to git, stash, switch branches, or use GitHub / any cloud copy.
  - If a stated fact in this file turns out to be wrong, STOP and report it.
    Assume this file contains an error and find it.
```

## Done when
`docs/PHASE_50D2_RESULT.md` shows: the 49G guard passes unedited; full suite 0 failures; tsc 0; the screen
tests pass; only the named files changed.

Then the owner checks it himself (admin; **do not commit a complete record**; **do not press Save or
Publish** during this check):
1. Recorder Templates → open Force ISO 7500-1 → Report Blocks → "+ text" block, ID `TXT`. Type:
   `{DIR_NAME}: {NUMTEXT(SUMMARY_FN)} {DIR_UNIT}, r = {NUMTEXT(UUC_RES)} {UUC_UNIT}`
2. Press Verify: no issue about TXT.
3. Test Data → fill the Tension direction (as in the 49I check) → "Show certificate text".
   You should see "Tension: 50 kN, r = 0.01 N".
4. Go back to Report Blocks and add ` {FIXED(1 / 0, 2)}` at the end of the text. Open Test Data again,
   type the Tension inputs again (the tab forgets them), and press "Show certificate text": the line ends
   with a bold red [unresolved: FIXED(1 / 0, 2)].
5. Leave the page without saving. If it saved by itself, delete the TXT block and save once, so the
   template is back as it was.
