# Phase 49M — the section band over the grid turns black to the right

## Model and effort
**Claude Opus 5.5 · Effort: High**
This is a display defect in the shared grid (TREB), so every record page is affected. The cause is
unknown. It needs to be shown in the real TREB, as the 49K correction did in the in-app browser,
not guessed. **Stop, do not work around:** stop if the cause cannot be shown, or if a fix would
change any value, any input cell, or the Summary tab.

## Context for a fresh session
- Seen by the owner on 2026-10-12, Test Data, Force template (one section `M`, 39 columns), on
  **Sheet1**. Row 0 is the section band ("Measurement"). It is light blue on the left, and from
  about the 9th column ("b repeatability") to the right it is solid **black**. It stays black after
  scrolling back and forth, and after a page reload (F5). Earlier screenshots of the same grid
  only showed the left, blue part, so it is **not known** whether this started with the 49K
  correction.
- Verified anchors (read 2026-10-12), `src/modules/recorder/components/RecordingGrid.tsx`:
  - `applyLayout` (:480):
    - writes header rows 0–1 with no `sheet_id`;
    - merges each section's band (`MergeCells`, :502-505);
    - applies `HEADER_FILL` (`#f3f4f6`) to rows 0–1 (:507-511);
    - tints each section's merged band from `SECTION_HEADER_PALETTE` (`#dbeafe` first, :157, :516-518).
  - The mount calls `applyLayout` (:726) BEFORE `sheet.AddSheet('Summary')` (:748) and the
    `ActivateSheet(0)` added by the 49K correction (:763).
  - Suspects to test, not facts:
    1. TREB renders one merged cell 39 columns wide badly past a certain width or tile.
    2. `ActivateSheet(0)` (new in the 49K correction) re-renders the merged band without its fill.
    3. A later header rewrite (`updateHeaders`, now aimed at Sheet 1's id) resets the band's style.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_49M_PROMPT_BLACK_SECTION_BAND.md — this file
  - docs/completed/PHASE_49K_CORRECTION_RESULT.md (section "B in the real browser": how the grid
    was mounted in the in-app browser without signing in)
  - src/modules/recorder/components/RecordingGrid.tsx (applyLayout, mount effect, updateHeaders,
    updateComputedValues)
  - the TREB typings and source in node_modules/@trebco/treb for MergeCells, ApplyStyle and
    ActivateSheet, and how a merged cell's fill is painted
Do not survey anything else. Work only in C:\Users\seela\Desktop\LIMS-New on this PC.
Never use GitHub or any cloud copy. Do not commit, and do not ask the owner to commit.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup. Expected branch: feature/trace-ui.
Record counts with `npx vitest run` and `npx tsc --noEmit`.

## Task 1 — GATE: reproduce and find the cause in the real TREB
In the in-app browser, mount the app's own RecordingGrid with FORCE_TEMPLATE, as the 49K
correction did. Do not sign in, and do not touch Firestore. Then:
  a. Reproduce the black band. Report which columns are blue and which are black, with a
     screenshot.
  b. Test each suspect separately (e.g. without ActivateSheet(0); without the merge; a narrow
     template with 5 columns; after updateHeaders and updateComputedValues). Report what each
     run shows.
  c. State the cause with file:line (app or TREB). If it cannot be shown, STOP and report the
     runs.

## Task 2 — Fix (RecordingGrid.tsx only)
The band shows its section tint across its full width on Sheet1, for every template, after mount,
after scrolling, and after every recalculation or header rewrite. Prefer fixing the cause. If TREB
cannot paint a merged cell that wide, an allowed fallback is to drop the merge and colour every
cell of the band with the same tint, with the section name in the band's first cell. The band
must look the same to the technician. Nothing else may change: headings, input tints, values, the
Summary tab, or the 49K-correction rule that grid writes name Sheet 1.
Test: extend nothing existing. Add src/modules/recorder/components/__tests__/phase49mSectionBand.test.tsx
with the recording fake from the 49K correction, pinning the chosen band calls (merge or no merge,
tint over the full band width on Sheet 1's id). Then repeat Task 1a in the in-app browser after
the fix, with a screenshot.

## Task 3 — Report
Write docs/PHASE_49M_RESULT.md: pre-work, test and tsc counts before and after, the Task 1 runs
and cause, the fix with its diff, the before/after browser evidence, anything in this prompt that
proved wrong, and owner check steps (open Test Data or a draft and scroll the grid right: the band
stays blue; reload: still blue).

## Constraints
  - Touch only RecordingGrid.tsx, the new test, and the RESULT.
  - Do NOT modify existing tests. Do NOT add dependencies. Do NOT edit node_modules.
  - No sign-in, no Firestore, no dev server start/stop, no commit.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
- The RESULT names the cause with evidence, shows the fix, the new test green, all tests green,
  tsc 0 errors, and a browser screenshot of a full-width blue band.
- You scroll the grid right in Test Data or a draft: the "Measurement" band stays light blue all
  the way, also after reload.
