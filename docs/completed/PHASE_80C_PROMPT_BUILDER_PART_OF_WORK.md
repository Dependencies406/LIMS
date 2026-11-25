# Phase 80C — "Part of work" on each column in the Builder

## Model and effort
**Claude Opus 5 · Effort: High**
Edits to `RecorderTemplateBuilderPage.tsx`, which has many existing callers and tests, and to the template type that
published versions and signed records depend on. The silent risk is a template saved or published without its parts.
Task 1 proves the save and publish round-trip before any screen work. If a signed record's snapshot would change,
stop; do not work around it.

## Context for a fresh session
Governing documents:
- `docs/adr/ADR-018-recorder-template-validation.md` line 163 (D8: staleness is detected, never blocked) and line 244
  (a change is a new published version).
- `docs/adr/ADR-005-record-lifecycle.md` lines 48-50 (a record stores an immutable snapshot of its template version).
- `docs/PHASE_80B_STATUS.md` rulings R59 (lines 52-58) and R67 (line 83).
Previous results: `docs/completed/PHASE_80A_RESULT.md` (the report reads `snapshotJson`), `docs/completed/PHASE_80B_RESULT.md`.

Verified facts, read from the docs above:
- R59: results are grouped by "part of work"; each column gets one, set by the template author in the Builder.
- ADR-018 line 27: a published version is `RecorderTemplateVersion` in `src/types/index.ts:1046-1054` (cited by the ADR;
  unverified against current code, Claude Code must confirm).
- ADR-018 line 26: `publishTemplate` in `recorderTemplateService.ts:379` (cited by the ADR; unverified).
- ADR-020 cites `builderTabInventory.test.tsx:226` as an existing Builder test (cited by the ADR; unverified).

Unverified, Claude Code must find and confirm before editing: the exact path of the Builder page (named in the docs as
`src/pages/RecorderTemplateBuilderPage.tsx`), the file that defines the template column type, and the code that builds
the snapshot at publish time. Report each path and line range; if any differs from what this prompt says, stop.

Owner rulings for 80C (2026-11-12, answered in the INTERROGATE round, all recommended options):
- O1 A template that has no part set yet: every column shows "not split into parts". Nothing is filled in
  automatically. Publishing is NOT blocked when a column has no part.
- O2 A part is changed only in a draft. A published version's parts are fixed. A change becomes a new version on the
  next publish.
- O3 A "helper values" column (not printed in the report) still shows on the record screen. The record screen does
  not change in this phase.
- O4 The record screen shows no part headers in this phase.

The four values (planner wording for the two English-only items; owner to confirm at the hand check):
- `ผลการสอบเทียบ` / Calibration results — the values in the results table.
- `Uncertainty budget` — keep the English term as written (owner preference).
- `ค่าช่วยคำนวณ` / Helper values — not printed in the report.
- `ยังไม่แบ่งส่วน` / Not split into parts — shown when no part is set (an absent field, never written as data).

Summary fields and report texts are their own groups (R59). They get no part in this phase.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_80C_PROMPT_BUILDER_PART_OF_WORK.md — this file
  - docs/PHASE_80B_STATUS.md — rulings R59 and R67 only
  - docs/adr/ADR-005-record-lifecycle.md lines 48-50
  - docs/adr/ADR-018-recorder-template-validation.md lines 26-27, 163, 244
  - docs/completed/PHASE_80A_RESULT.md — how the report reads the snapshot (do not change the report)
  - The Builder page, the template column type and the publish snapshot code: find and confirm the paths first
    (see "Unverified" above). Do not survey the codebase beyond these.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested inside the project).
Report the branch and HEAD. Stop and report if the branch is not the one PHASE_80B_RESULT.md was verified on.
Run `npm test` once now and record the pass/total count as the BEFORE count.

## Task 1 — Gate: data round-trip. Nothing else starts until this passes.
Add one optional field to each column in the template column type: `partOfWork`, with the values
`calibrationResults` | `uncertaintyBudget` | `helperValues`. Absent or empty means "not split".
- Do NOT write a default value into existing data. Do NOT add a migration.
- Do NOT change the snapshot format of any existing published version.
- Add a new test file `phase80cPartOfWork.test.ts` next to the existing recorder-template tests (report its path).
  It must prove:
  (a) a template whose columns carry `partOfWork` saves, publishes, and reads back with the same values;
  (b) a template saved without the field reads back with no field;
  (c) publishing a new version does not change the stored snapshot of the earlier version.
- Show the test output. If any of (a)-(c) fails, stop and report.

## Task 2 — Builder control
In `RecorderTemplateBuilderPage.tsx`, in each column's properties, add one select labelled
"ส่วนของงาน / Part of work" with four options: "ยังไม่แบ่งส่วน / Not split into parts" (default),
"ผลการสอบเทียบ / Calibration results", "Uncertainty budget", "ค่าช่วยคำนวณ / Helper values (not printed in report)".
- Follow the existing property-panel pattern in the same file. Do not add a new panel or a new screen.
- On a draft, the select is editable and is saved with the draft and with publish.
- On a published version, the select is shown read-only (O2).
- Do not show any grouping, header or count anywhere else (O3, O4).

## Task 3 — Tests for the control
Add to `phase80cPartOfWork.test.ts`:
- the select shows four options, default "not split";
- a value set on a draft survives save and reopen;
- a published version shows the value read-only;
- a template with no value opens with "not split" and publishing is not blocked (O1).
Do NOT modify any existing test. If an existing test (for example `builderTabInventory.test.tsx`) fails because of
the new control, stop and explain. Do not weaken, skip or re-scope it.

## Task 4 — Nothing that is already signed or reported changes
- Run `npm test` again. The BEFORE and AFTER counts go in the RESULT.
- The 80A and 80B test files must be byte-identical to before (show `git diff --stat` for them: empty).
- Run `npx tsc --noEmit`. Note that tests and tsc cover only `src/`; claim nothing outside `src/`.

## Task 5 — Report
Write `docs/PHASE_80C_RESULT.md` containing:
  1. Pre-work output (branch, HEAD, worktrees, status, node processes, LIMS-New-Backup check).
  2. Every confirmed path and line range (see "Unverified" in the prompt), and any that differed.
  3. The field name and type exactly as written, and the file it is in.
  4. Files changed, with line counts before and after. The list must match the Constraints below.
  5. Test counts before and after, and the output of the new test file.
  6. The exact English and Thai labels used in the select, and any difference from this prompt.
  7. Everything this prompt stated that turned out wrong (self-falsification), and what is still unverified.
  8. What the owner must check by hand (see "Done when").

## Constraints
  - Touch ONLY: `RecorderTemplateBuilderPage.tsx`; the template column type file; the publish snapshot file ONLY
    if it must pass the new field through unchanged; and the new test file. Anything else, stop and ask.
  - Do NOT modify, weaken, skip or re-scope any existing test.
  - Do NOT change the PDF or HTML report code, the record screen, or any stored record, snapshot or
    `recorderTemplateVersions` document. No migration. No default written into data.
  - Do NOT block publishing when a column has no part (O1).
  - Do NOT add a group header, grouping or count to any screen (O3, O4).
  - Do NOT add a dependency. Do NOT upgrade Handsontable (it stays on v12).
  - Do NOT rewrite a working file. Make targeted edits only.
  - Self-falsification: assume this prompt contains an error and find it. If a stated fact is wrong, STOP and report it.
```

## Done when (the owner checks this himself)
1. Before running Task 1, write down the SHA-256 fingerprint shown on screen for the signed Force v2 record.
2. Open any template in the Builder. Every column has a "ส่วนของงาน / Part of work" select, set to "ยังไม่แบ่งส่วน".
3. Set three columns to three different parts. Save the draft, close it, reopen it. The three values are still there.
4. Publish. Open the published version: the parts show and cannot be changed. Start a new draft, change one column's
   part, publish. A new version number appears, and the older version still shows the old part.
5. The signed Force v2 record's fingerprint is exactly the one written down in step 1.
6. RESULT shows all tests passing, the 80A and 80B test files unchanged, and the test counts before and after.

## NOT DOING in this phase
  - Report content and grouping in the PDF or HTML (80E, R57-R63, R65).
  - Platform Validation Report field (80D, R64).
  - Revalidation badge and impact class of a change (81).
  - Part headers or hidden helper columns on the record screen (O3, O4).
  - Requiring parts before publish (O1).
  - Thai tone-mark fix in the PDF (R68, in 80E).
  - Excel workbook; Job-based or hand-calculation reference cases (R66).
