# Phase 48F correction — accept "new templates start Not assigned"

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
Mechanical and fully specified: two NEW 48F tests change to match the owner's decision.
Nothing else changes.

## Context for a fresh session
Read `docs/PHASE_48F_RESULT.md` (second run): Tasks 2–6 are built, and 2445 of 2447 tests
pass. The two failures are in the NEW file
`src/components/__tests__/PdfTemplateBuilderModal.phase48f.test.tsx`.
- Cause: in `PdfTemplateBuilderModal.tsx`, the "ensure pages" effect (~:215-227) rebuilds
  a NEW template from the blank render-time template
  (`const migrated = withPages(template)`, ~:224). That drops `scope`, so `initialScope`
  never sticks to a new template.

**Owner decision (2026-10-07): do NOT change that effect.**
- New templates therefore start as "— Not assigned —" wherever they are created.
- The owner sets "Used for" by hand.
- This is accepted behaviour, not a bug to work around.

## Prompt
```
Read first:
  - CLAUDE.md
  - docs/PHASE_48F_CORRECTION_NEW_TEMPLATE_SCOPE_TESTS.md — this file
  - docs/PHASE_48F_RESULT.md — "Second run: STOPPED at Task 7"
  - src/components/__tests__/PdfTemplateBuilderModal.phase48f.test.tsx

## STOP GATE — FIRST, BEFORE ANYTHING ELSE
Run ONLY in Claude Code on the owner's PC, in C:\Users\seela\Desktop\LIMS-New. STOP,
change nothing, and reply "Wrong copy — run this in Claude Code on the PC folder
C:\Users\seela\Desktop\LIMS-New" if:
  - the working directory differs;
  - `git merge-base --is-ancestor 53d04b2 HEAD` fails;
  - docs/PHASE_48F_RESULT.md or src/modules/pdf-template-builder/templateModules.ts is
    missing.
NEVER suggest or run commit, push, pull, clone, stash, branch checkout/switch, `git rm`,
or a move to a cloud session. Uncommitted changes are expected; leave them alone.

## MANDATORY PRE-WORK
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report full paths.

## Task 1 — Baseline
`npm test`: expect 130 files / 2447 tests, with exactly the 2 failures named in the
RESULT. Anything else, STOP.

## Task 2 — Change the two NEW tests only
In PdfTemplateBuilderModal.phase48f.test.tsx:
  - "a new template opened with initialScope 'staff' shows 'Staff'" becomes:
    a new template opened with initialScope 'staff' shows "— Not assigned —" and the
    amber note. Choosing "Staff" then saving → createTemplate receives scope 'staff'.
  - "Save still works for an unassigned template" keeps checking that createTemplate is
    called once. It no longer requires `scope: 'global'`: assert that scope is
    undefined or 'global'.
Do not touch PdfTemplateBuilderModal.tsx or any other source file. Do not touch any
test outside this file.

## Task 3 — Proof and report
`npm test`, `npx tsc --noEmit`, `npm run build`: all clean (130 files / 2447 tests).
Append to docs/PHASE_48F_RESULT.md a section "Correction (owner decision: new templates
start Not assigned)" containing:
  - the pre-work output;
  - the diff of the test file;
  - the final counts;
  - the owner checks, unchanged from the RESULT. Add to check (b): templates newly
    created anywhere start as "Not assigned"; set "Used for" by hand.

## Constraints
  - Touch ONLY src/components/__tests__/PdfTemplateBuilderModal.phase48f.test.tsx and
    docs/PHASE_48F_RESULT.md.
  - Do NOT deploy, commit or push.
  - If anything in this file proves wrong, STOP and report it.
```

## Done when
All tests, tsc and the build are clean, and only the two named files changed. Then the
owner runs checks (a)–(d) from the RESULT.
