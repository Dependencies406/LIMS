# Phase 41 — Park the recording sheet (disable both ways in)

> Supersedes the withdrawn `PHASE_34_PROMPT_PARK_RECORDING_SHEET.md` (never in this
> repo — it was written against a stale Google Drive mirror and was wrong about the
> phase number, the line numbers, the uncommitted work, and the number of entry points).
> Its gate caught all four. Everything below was re-read from this repository.

## Model and effort

**Claude Opus 5 · Effort: High**

The change is about twenty lines across two files. High is for *where* it lives:
`src/components/JobModal.tsx` is 188 KB and is the job create/edit screen the lab uses
every day, and the working tree carries **uncommitted work from Phases 38, 39, 39A and
40** (`docs/PHASE_40_RESULT.md`: "Nothing was committed, staged, stashed or pushed").
The hard part of this phase is touching nothing except the lines named below.

**Stop and report rather than working around it if:**
- `docs/` already contains a `PHASE_41_*` file other than this one;
- either code block quoted in Task 1 does not match the file;
- `git status` shows a clean working tree — the Phase 38–40 work would then not be where
  this prompt says it is.

## Context for a fresh session

Verified in this repository on 2026-09-14:

- `src/components/JobModal.tsx` (188,690 bytes) — the record button. Guard opens at
  **line 2589** (`{currentJob?.id && eq.id ? (`), `<button>` tag **2590–2595**, the
  `navigate(...)` call at **2592**. It renders only in the **card** view of the item list
  (`itemsViewMode`, declared `JobModal.tsx:312`, branch opens `JobModal.tsx:2522`). The
  table view has no equivalent button.
- `src/pages/VoidedRecordsPage.tsx:211` — a second way in: `<Link to={...}/record>` on
  each voided record's job title. Admin-only page (`src/App.tsx`, `AdminRoute`).
- `src/App.tsx:105` — the route itself. **Not changed by this phase.**
- Those three are the complete set: a previous session's
  `grep -rn "items/.*\/record" src` in this repo returned exactly those three lines.
  Task 1c re-runs it — treat the result, not this sentence, as the truth.
- `src/config/` contains one file, `firebase.ts`. No feature-flag file exists yet.
- Baseline at end of Phase 40 (`docs/PHASE_40_RESULT.md` §4): **91 test files, 1943
  tests**, `tsc --noEmit` exit 0, branch `feature/trace-ui`. Phases 34–37 are committed
  at `1c00307`; Phases 38–40 are the ~32 uncommitted files.

**The problem this phase exists to fix.** The recording sheet and its calculation engine
are mid-build and development on them is being paused. While they are paused, nothing in
the app may open them by clicking: a technician who clicks in today lands in an
unfinished, unvalidated feature and could start recording calibration data there. The
owner has confirmed no real calibration data has ever been recorded in it — it has only
ever been tested — so nothing stored needs protecting or migrating.

The owner's decisions for this phase:
1. The item button stays visible but greyed out and unclickable, tooltip saying it is
   under development. It is **not** removed.
2. The Voided Records link is greyed out the same way. The voided records themselves stay
   fully listed — number, job, item, who voided it, why; only the jump into the sheet is
   off.
3. The **route stays open**. Pasting a record address into the browser must still work,
   so the owner can keep building the feature.
4. Nothing stored is touched or hidden.

## Prompt

```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
    and RULE 9 (all markdown in docs/)
  - docs/PHASE_41_PROMPT_PARK_RECORDING_SHEET.md — this file
  - src/components/JobModal.tsx, lines 2580–2605 ONLY — the item card header row holding
    the button. Do NOT read or survey the rest of this 188 KB file.
  - src/pages/VoidedRecordsPage.tsx, lines 200–225 ONLY — the table row holding the link.
  - src/config/firebase.ts — only to match the conventions used in src/config/

Do NOT read the recorder module, RecordEntryPage, the formula engine, or any ADR.
This phase does not touch them.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui

`git status` is EXPECTED to show ~32 uncommitted files (Phases 38, 39, 39A, 40 — the
owner is holding those commits deliberately). Report the actual count. Then:

  NEVER run git checkout, git restore, git stash, git reset, git clean, or any other
  command that discards working-tree changes, at any point in this phase, for any
  reason. If you believe one is needed, STOP and report instead.

## Task 1 — GATE: verify the ground before changing anything

Nothing else starts until 1a, 1b and 1c pass. Report each with its output.
Locate both code blocks by their CONTENT, not by line number; report the line numbers
you actually find and use those.

  1a. `ls docs/PHASE_41*` — this prompt must be the only match. Any other PHASE_41_*
      file: STOP and report.

  1b. Print the two blocks and confirm each matches (compare the code, not the leading
      whitespace):

      i. src/components/JobModal.tsx, expected at 2589–2600:

            {currentJob?.id && eq.id ? (
              <button
                type="button"
                onClick={() => navigate(`/jobs/${currentJob.id}/items/${eq.id}/record`)}
                title="Open calibration recording sheet for this item"
                className="shrink-0 p-1.5 rounded-lg border border-gray-200 bg-white text-gray-500 hover:text-primary-600 hover:bg-primary-50 hover:border-primary-200 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 12h6m-6 4h6m-9 4h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </button>
            ) : null}

      ii. src/pages/VoidedRecordsPage.tsx, expected at 211–213:

            <Link to={`/jobs/${r.jobId}/items/${r.itemId}/record`} className="text-primary-600 hover:underline">
              {r.contextSnapshot.job.title}
            </Link>

      If either differs in any way, STOP and report the actual text.

  1c. Run this and report the FULL output:
        grep -rn "items/.*\/record" src --include=*.tsx --include=*.ts
      Expected exactly three lines: src/App.tsx:105 (the route), JobModal.tsx:2592,
      VoidedRecordsPage.tsx:211. If it returns anything else, STOP and report — there
      is a way into the recording sheet this phase has not accounted for.

  1d. Record the BEFORE baseline: run `npx vitest run` and `npx tsc --noEmit`, report
      the test-file and test counts and the tsc exit code. Phase 40 ended at 91 files /
      1943 tests, tsc 0 — if yours differs, report both numbers and use YOURS as the
      baseline. A differing baseline is NOT a stop condition.

## Task 2 — Create the switch

Create ONE new file, `src/config/featureFlags.ts`:

    /**
     * Feature flags for work that is built but deliberately not yet in service.
     *
     * RECORDING_SHEET_ENABLED — Phase 41. The calibration recording sheet
     * (RecordEntryPage, route `jobs/:jobId/items/:itemId/record`) is still under
     * development, so every way of CLICKING into it is shown disabled: the record
     * button on each job item, and the job-title link on the Voided Records page.
     * The route itself is deliberately left open so the feature can still be
     * opened directly by address while it is being built.
     *
     * To put the recording sheet back into service: set this to true. That is the
     * only change required.
     */
    export const RECORDING_SHEET_ENABLED: boolean = false;

The explicit `: boolean` is required — without it TypeScript narrows the constant to the
literal type `false` and the conditionals in Tasks 3 and 4 become dead-branch code. Do
not remove it.

Create nothing else. No index file, no re-export, no other flag.

## Task 3 — Disable the item button

In `src/components/JobModal.tsx`, exactly two edits. No other line may change.

  3a. Add alongside the existing imports at the top:
        import { RECORDING_SHEET_ENABLED } from '../config/featureFlags';

  3b. Replace the `<button ...>` OPENING TAG ONLY (expected 2590–2595) with the
      following. Leave the `{currentJob?.id && eq.id ? (` guard, the <svg>, and the
      closing tags exactly as they are. Match the file's real indentation.

            <button
              type="button"
              disabled={!RECORDING_SHEET_ENABLED}
              aria-disabled={!RECORDING_SHEET_ENABLED}
              onClick={
                RECORDING_SHEET_ENABLED
                  ? () => navigate(`/jobs/${currentJob.id}/items/${eq.id}/record`)
                  : undefined
              }
              title={
                RECORDING_SHEET_ENABLED
                  ? 'Open calibration recording sheet for this item'
                  : 'Recording sheet — under development'
              }
              className={`shrink-0 p-1.5 rounded-lg border transition-colors ${
                RECORDING_SHEET_ENABLED
                  ? 'border-gray-200 bg-white text-gray-500 hover:text-primary-600 hover:bg-primary-50 hover:border-primary-200'
                  : 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed'
              }`}
            >

## Task 4 — Disable the Voided Records link

In `src/pages/VoidedRecordsPage.tsx`, exactly two edits. No other line may change.

  4a. Add alongside the existing imports:
        import { RECORDING_SHEET_ENABLED } from '../config/featureFlags';

  4b. Replace the three-line <Link> block (expected 211–213) with:

            {RECORDING_SHEET_ENABLED ? (
              <Link to={`/jobs/${r.jobId}/items/${r.itemId}/record`} className="text-primary-600 hover:underline">
                {r.contextSnapshot.job.title}
              </Link>
            ) : (
              <span className="text-gray-400 cursor-not-allowed" title="Recording sheet — under development">
                {r.contextSnapshot.job.title}
              </span>
            )}

      The job title must still be READABLE in both branches — this page must keep
      listing voided records in full. Only the click-through is switched off.
      Everything else on the row (record number, template, who voided it, reason,
      Restore) is untouched.

Do NOT change the route in src/App.tsx. Do NOT touch RecordEntryPage or anything under
src/modules/recorder/. The address must keep working.

## Task 5 — Prove the change is confined

Report the output of:
    git status --short
    git diff --stat
    git diff src/components/JobModal.tsx src/pages/VoidedRecordsPage.tsx

`git diff --stat` will also list the Phase 38–40 files — state clearly which entries are
pre-existing and which are yours. `src/config/featureFlags.ts` appears as untracked.
The diff must be four hunks total: one import and one tag per file. If it is more, say
so plainly rather than explaining it away.

Then re-run `npx vitest run` and `npx tsc --noEmit`. Counts must be IDENTICAL to your
Task 1d baseline — this phase adds no tests and must break none. tsc must exit 0.

Do NOT write a render test for JobModal.tsx. It is a 188 KB component needing Firebase,
auth context and router mocks; the cost and fragility are not justified by a twenty-line
UI change, and the owner verifies this one by looking at it.

## Task 6 — Report
Write docs/PHASE_41_RESULT.md containing:
  - pre-work output (branch, worktrees, dev-server paths, uncommitted file count)
  - Task 1 gate results: the 1a listing, the 1b verdict for BOTH blocks with the line
    numbers actually found, the full 1c grep output, the 1d baseline
  - the full git diff for both changed files
  - the content of src/config/featureFlags.ts as written
  - test counts and tsc exit code before and after, side by side
  - one line stating exactly what an operator changes to turn the feature back on
  - anything in this prompt that turned out to be wrong

## Constraints
  - Touch ONLY src/components/JobModal.tsx, src/pages/VoidedRecordsPage.tsx, and the
    new src/config/featureFlags.ts. Anything else, stop and ask.
  - NEVER run git checkout / restore / stash / reset / clean. Four phases of
    uncommitted work are in the working tree.
  - Do NOT modify existing tests. Do NOT add tests.
  - Do NOT add dependencies.
  - Do NOT remove the button, the link, the route, or any stored data.
  - Do NOT refactor, reformat, reorder imports, or "tidy" either file. A formatter run
    over JobModal.tsx would bury the real change and is a phase failure.
  - Do NOT touch the table view of the item list, RecordEntryPage, the recorder
    templates, the formula engine, or the Recycle Bin.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it. The previous version of this
    phase contained four.
```

## Done when

Open any job → item list in card view. The small sheet icon on each item is grey, does
nothing when clicked, and hovering it says **"Recording sheet — under development"**.
Every other button on that row — copy to Excel, duplicate, remove — still works, and
saving a job still works.

Settings → Voided Records: every voided record is still listed in full, but the job title
is plain grey text instead of a blue link, with the same tooltip.

Paste a record address into the browser (`.../jobs/<job id>/items/<item id>/record`) — the
recording sheet still opens. That door is deliberately left open for you.

When you want the feature back: one line, `src/config/featureFlags.ts`, `false` → `true`.
