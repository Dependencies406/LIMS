# Phase 81A correction — text-block expressions, unit labels, item order

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
Three targeted rule changes in a file written in Phase 81A, fully specified below, plus their tests. High effort
because a wrong class is silent (the list page in 81B would say "the earlier verification still applies").
Stop the session if `extractPlaceholders` is not what the Context says, or if a change below would need any file
other than the two named.

## Context for a fresh session
Phase 81A RESULT: `docs/PHASE_81A_RESULT.md` (final 314 files / 5764 tests, 0 failed, tsc 0; HEAD f78d7d6).
Its section 8 findings A, D and E were ruled by the owner on 2026-11-26 (V158-V160 in
`docs/PHASE_80K4_STATUS.md`, section "Owner rulings for 81"; do not read that file).

Verified facts (planner, read on the owner's PC):
- Report-block text holds calculations: all 32 text blocks of `FORCE_REV3_TEMPLATE` contain `{...}`; the planner
  changed `ROUND(AVERAGE` to `ROUND(MAX` in block ENV and 81A classed it cosmetic, "block text"
  (`templateImpact.ts:231-238`, :233 `text: leaf(COSMETIC, 'block text')`).
- The app's own placeholder parser: `src/services/reportBlockText.ts:62` `PLACEHOLDER_PATTERN = /\{([^{}]*)\}/g`;
  `extractPlaceholders(text)` :65 returns `{ raw, expression }[]` in source order, `expression` trimmed; the module
  imports types only (:29-30).
- Unit rules today: `templateImpact.ts:149-164` (`SECTION_COLUMN_RULES`): unitMode, unit, unitChoices,
  unitSourceColumn, conversionEnabled, conversionSourceUnit all COMPUTATIONAL. `src/types/index.ts:667-676`: unit
  fields are labels no evaluation path may read (ADR-014 D5); :694-711: conversion is display only.
- Keyed lists without an `order` field: summaryFields, customFunctions (by name), recordInputs, directions,
  directionInputs, recordStandards. Their array position is not compared today (81A RESULT §8 D). List diffing:
  `diffList` `templateImpact.ts:474`, duplicate handling :491, `keyedItems` :454.
- Tests to adjust in `src/services/__tests__/phase81aTemplateImpact.test.ts`: rows :144-147 (unit fields, expect
  computational) and :164 (block text 'Other wording', expect cosmetic; MODE's text has placeholders, so replacing
  it removes them).

Owner rulings:
- V158 Report-block `text`: if the ordered list of placeholder expressions (as `extractPlaceholders` returns them,
  `expression` field) differs → COMPUTATIONAL, rule "block text expression"; else if the text differs only outside
  the braces (or only by whitespace at the ends inside them) → COSMETIC, rule "block text".
- V159 unitMode, unit, unitChoices, unitSourceColumn → COSMETIC (rules unchanged: "unit mode", "unit",
  "unit choices", "unit source column"). conversionEnabled, conversionSourceUnit stay COMPUTATIONAL.
- V160 In the six keyed lists above, if the items present on BOTH sides appear in a different relative order →
  ONE change at the list path (e.g. `summaryFields`), STRUCTURAL, rule "item order", `before` = the common keys in
  verified's order, `after` = the common keys in current's order (string arrays). Listed after that list's item
  changes. Not for a list that already produced "duplicate id". Not for sections, columns, report blocks, block
  columns (they have `order`) nor environmentRounds (matched by index).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_81A_CORRECTION_TEMPLATE_IMPACT.md — this file
  - src/services/templateVerification/templateImpact.ts — the file you change (whole file, 625 lines)
  - src/services/reportBlockText.ts :29-70 — the placeholder parser you import
  - src/services/__tests__/phase81aTemplateImpact.test.ts — the test file you change
Do NOT read other files, do NOT survey the codebase.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup. Expected: feature/trace-ui at f78d7d6;
`git status --short` 86 lines (85 + this file); worktrees: the main folder and
.claude/worktrees/phase-75-email-code-login-5aad3b (do not touch it).

## BASELINE — carried if nothing changed
Previous RESULT: docs/PHASE_81A_RESULT.md — final 314 files / 5764 tests, 0 failed, tsc exit 0.

    $since = (Get-Item docs\PHASE_81A_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD is f78d7d6 AND the list is empty: do NOT run the suite now; the baseline is 314 / 5764; show the empty
list. Otherwise report the list and run npx vitest run --reporter=dot and npx tsc --noEmit once.

## Task 1 — templateImpact.ts (targeted edits only, no rewrite)
a. V158: import `extractPlaceholders` from '../reportBlockText' (the only new import). Replace the `text` rule of
   BLOCK_RULES by a leaf whose classify compares the two texts: when either side is not a string, COMPUTATIONAL
   "block text expression"; else compare `extractPlaceholders(x).map(p => p.expression)` as arrays; different →
   COMPUTATIONAL "block text expression", equal → COSMETIC "block text". (The leaf is only called when the two
   values differ.)
b. V159: in SECTION_COLUMN_RULES make unitMode, unit, unitChoices, unitSourceColumn COSMETIC. Nothing else in that
   object changes.
c. V160: add the item-order check to the list diff for the six lists named in the Context (a flag on their ListSpec
   is fine), as specified there.
d. Update the file's header comment where it states the rules for these fields. Keep everything else as is.

## Task 2 — phase81aTemplateImpact.test.ts
Change ONLY: rows :144-147 to expect 'cosmetic'; row :164 so the edit keeps MODE's placeholders and changes words
outside them (expect cosmetic, "block text"). Add tests:
  - Force block ENV: `ROUND(AVERAGE` → `ROUND(MAX` → one change, computational, "block text expression";
  - a placeholder added; a placeholder removed; two placeholders swapped → computational;
  - `{ X }` vs `{X}` → cosmetic; words outside braces only → cosmetic;
  - each of the six lists: two common items swapped → exactly one change at the list path, structural,
    "item order", with before / after key arrays; for customFunctions the keys are names;
  - swap plus an added item → the added-item change and the item-order change (common keys only);
  - a reorder inside a list that has a duplicate id → only the "duplicate id" change;
  - environmentRounds swapped → unchanged behaviour (index match: label / requiredWhen changes, no "item order").
No .skip, no .only. Type-check the test file as in 81A, with any scratch tsconfig kept OUTSIDE the project folder.

## Task 3 — Final checks
    npx vitest run --reporter=dot      (whole suite — always)
    npx tsc --noEmit                   (always)
    npm run build                      NOT required — templateImpact.ts is still imported only by its test.
Read only the summaries. If anything fails, run each failing file alone once and report both. Do not change them.

## Task 4 — Report: write docs/PHASE_81A_CORRECTION_RESULT.md containing
  1. Pre-work output (HEAD, worktrees, node processes with full paths, status line count).
  2. Baseline: carried with the empty list shown, or run.
  3. Each edit of Task 1 with file:line before / after.
  4. Test changes: the changed rows (old → new expectation) and the new tests (names), counts per group.
  5. Both files: lines, bytes, LF only.
  6. Final counts and exit codes; build not run (reason).
  7. Anything in this prompt you found wrong, and choices you made.

## Constraints
  - Touch ONLY templateImpact.ts, phase81aTemplateImpact.test.ts and the correction RESULT. Anything else, stop.
  - Do NOT modify any other existing test. In the 81A test file change only what Task 2 names.
  - Do NOT add dependencies. Do NOT import templateImpact.ts from app code. No Firestore, rules, deploy, commit.
  - Do NOT change any other rule of the table.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
`docs/PHASE_81A_CORRECTION_RESULT.md` exists and the planner VERIFY passes: the three rulings behave as written
(the planner re-runs the ENV case, a unit label edit and a summary-field swap on his own script), only the two
files changed, final run 0 failed (or a flaky file that passes alone), tsc 0. No screen check, no deploy.
