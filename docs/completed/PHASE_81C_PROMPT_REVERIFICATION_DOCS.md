# Phase 81C — Docs: the impact class and the Re-verification column are built

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
Docs only, fully specified: the replacement text is written below and every code anchor is given. The hard part is
precision: each sentence goes into the laboratory's validation documents and must match the code and the owner
rulings word for word. Stop (do not work around) if any anchor in Task 1 does not say what this prompt says, or if a
file's md5 differs from the table.

## Context for a fresh session
Governing decisions: `docs/adr/ADR-018-recorder-template-validation.md` D7, D8, D10, D13;
`docs/adr/ADR-022-template-verification.md` D1, D12. Previous phases: `docs/completed/PHASE_81A_RESULT.md`,
`docs/completed/PHASE_81A_CORRECTION_RESULT.md`, `docs/completed/PHASE_81B_RESULT.md` (you do not need to read them;
the facts you need are below). Owner rulings V153-V168 are in `docs/PHASE_81B_STATUS.md` (do not read it either).

The problem: Phases 81A and 81B built the impact class of a template change and the "Re-verification" column, but the
docs still say "not built / planned for Phase 81", still describe a Superseded marking and a stored classification
that were never built, still class a formula column as Structural, and the QMS draft still says every new version
needs its own Template Verification, which contradicts owner ruling V153.

Files, as read by the planner on 2026-11-26 (all LF, 0 CR, no BOM):

| File | Lines | md5 |
|---|---|---|
| docs/adr/ADR-018-recorder-template-validation.md | 391 | f6a7d474b33a24135977750b8be89b73 |
| docs/adr/ADR-022-template-verification.md | 275 | 1b52605020b7ff5a85d7c9d1ad620a04 |
| docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md | 260 | 1b1058bd56ad2477caf9d4925c6b082f |
| docs/reference/DATA_MGMT_MODULE_GLOSSARY.md | 343 | b72dc609fb73c6acb8f7fb11ef58ca13 |

### Facts (source in brackets; every code anchor is checked in Task 1)
- F1 Owner ruling V153: Cosmetic -> the earlier approved Template Verification still applies, no new verification
  needed; Structural -> a new verification recommended; Computational -> a new verification required.
- F2 V167: for a Structural change the Quality Manager decides case by case whether a new Template Verification is
  made, and records the decision and its reason in the laboratory's quality records, outside the application.
- F3 The comparison: newest stored version of the template vs the template copy (`snapshotJson`) held by the newest
  approved Template Verification of that template (highest version, then highest correction). Drafts and prepared
  records never count. If the newest version has its own approved record -> "Up to date".
  [`src/services/templateVerification/templateImpact.ts:637-674`; `snapshotJson` written at
  `src/services/templateVerification/verificationRecord.ts:195`]
- F4 Computed each time the list page opens; nothing new is stored; no rules change (V155).
  [`src/pages/TemplateVerificationListPage.tsx:136`, `:146`, `:159`]
- F5 Shown only in the column "Re-verification" of the Template Verification list page (side menu "Template
  Verification", `src/components/Layout.tsx:150`). Not on the Template Verification page, not on the Recorder
  Templates list; nothing is marked Superseded (V156). [`TemplateVerificationListPage.tsx:295`]
- F6 Texts and colours (V163) [`TemplateVerificationListPage.tsx:92-105`; version label `:87-89`]:
  "Never verified" (grey); "Up to date" (green); "Covered by vN – no change" and "Covered by vN – cosmetic changes
  only" (green); "New verification recommended – structural changes since vN" (amber); "New verification required –
  calculation changes since vN" (red). A correction is written "vN (correction n)". The button "Show changes (n)"
  [`:185`] opens a table: Where, Change, Class, Before, After [`:203` onward].
- F7 Rule table [`templateImpact.ts:140-381`]; each property of the template types must be named in it or the code
  does not compile [`:14-17`]; a key not named is Computational, "unknown field" [`:381`]; the highest class of all
  changes decides [`:383`, `:604`]. Differences from the ADR-018 D10 table:
  - a formula column added or removed (section or report block) is Computational, not Structural (V157)
    [`:173-178` columnAddedRemoved]; a column type change to or from 'formula' is Computational [`:140-146`];
  - decimals (`numberFormat`) are Cosmetic: no calculation reads a rounded value (81A gate 3c) [`:185-200`];
  - unitMode, unit, unitChoices, unitSourceColumn are Cosmetic; conversionEnabled, conversionSourceUnit are
    Computational (V159) [`:185-200`];
  - report-block text: changed {placeholder} expressions -> Computational; wording outside the braces only ->
    Cosmetic (V158) [`:152-164`];
  - order of sections, columns, report blocks and report-block columns is Structural; a different relative order of
    the common items of summaryFields, customFunctions, recordInputs, directions, directionInputs, recordStandards
    is one Structural change "item order" (V160) [file header `:28-31`].
- F8 What is stored: a published version cannot be updated [`firestore.rules:346` `allow update: if false`]; an Admin
  may delete a version no calibration record pins [`src/services/recorderTemplateService.ts:840` deleteVersion]; the
  comparison still works then, because the verified copy is the approved record's own `snapshotJson` (V154).
- F9 Nothing is blocked: ADR-018 D7 stands.
- F10 V168: no hosting deploy at the end of series 81; the column is not on the live site as of 2026-11-26.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified) and RULE 9 (markdown in docs/)
  - docs/PHASE_81C_PROMPT_REVERIFICATION_DOCS.md — this file; its Facts and the texts in Tasks 2-5 are your only
    content source
  - docs/adr/ADR-018-recorder-template-validation.md lines 1-14, 200-243, 318-335 — to annotate
  - docs/adr/ADR-022-template-verification.md lines 1-6, 207-275 — to edit
  - docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md lines 193-214, 240-257 — to edit
  - docs/reference/DATA_MGMT_MODULE_GLOSSARY.md lines 300-312 — to edit
  - for Task 1 only: the cited lines of the code anchors F3-F8, nothing more
Do NOT read docs/PHASE_81B_STATUS.md or anything in docs/completed/. Do not survey the code base.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    git status --short -- . ":(exclude)docs" | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected: branch
feature/trace-ui at f78d7d6; `git status --short` 92 lines (the 81A/81B work, the series files and this prompt);
outside docs/ 55 lines. Two worktrees: the main folder and
C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b (prunable). Do not touch the second.

## BASELINE — not run
This phase changes files in docs/ only. PROJECT_INSTRUCTION "Checks": vitest / tsc run only when a file outside docs/
changes; build only when source or config changes. None does. Say so in the RESULT.

## Task 1 — Gate (nothing else starts until it passes)
1a. md5 (Get-FileHash -Algorithm MD5) of the four files must equal the table in "Context". Any difference -> STOP.
1b. Read ONLY the cited lines of every code anchor in F3-F8 (templateImpact.ts, verificationRecord.ts:195,
    TemplateVerificationListPage.tsx, Layout.tsx:150, firestore.rules:346, recorderTemplateService.ts:840). One row per
    anchor in the RESULT: anchor, what it says (short), matches the fact yes/no. Any "no" -> STOP and report.

## Task 2 — ADR-018 (targeted inserts; existing text and the 2026-11-25 notes stay as history)
2a. After line 13 (the line ending "2026-11-25.") insert one line:
    D8, D10 and D13 also carry a note dated 2026-11-26 (Phase 81C): the impact class and the Re-verification column are built (ADR-022 D12).
2b. After the D8 note that ends "belongs to one published version (ADR-022 D1, D12)." insert a blank line and:

**Note 2026-11-26 (Phase 81C):** Built in Phases 81A and 81B, differently from the text above (owner rulings
V153-V156, V161-V163); this replaces the 2026-11-25 note. Nothing is marked Superseded. The state is shown only in the
column "Re-verification" of the Template Verification list page, for each template's newest stored version
(`src/pages/TemplateVerificationListPage.tsx:92-105`, `:295`); not on the Template Verification page and not on the
Recorder Templates list. That version is compared with the template copy (`snapshotJson`) held by the newest approved
Template Verification of the template (highest version, then highest correction); drafts and prepared records never
count (`src/services/templateVerification/templateImpact.ts:637-674`). Nothing is blocked (D7 stands). Not on the live
site as of 2026-11-26 (V168).

2c. After the D10 note that ends "(ADR-022 Open questions)." insert a blank line and:

**Note 2026-11-26 (Phase 81C):** Built in Phase 81A (`src/services/templateVerification/templateImpact.ts`), with these
differences from the table above (owner rulings V153-V160, V167); this replaces the 2026-11-25 note.

- Consequence: Cosmetic -> "Covered by vN": the earlier approved Template Verification still applies; Structural -> a
  new Template Verification is recommended, and the Quality Manager decides case by case and records the decision
  outside the application; Computational -> a new Template Verification is required. "Validation record marked
  Superseded" does not apply (D8 note).
- A formula column added or removed (in a section or a report block) is Computational, not Structural (V157); a column
  type change to or from formula is Computational.
- Decimals (`numberFormat`) are Cosmetic: no calculation reads a rounded value.
- Unit labels (unitMode, unit, unitChoices, unitSourceColumn) are Cosmetic; conversionEnabled and conversionSourceUnit
  are Computational (V159).
- Report-block text: a change in its {placeholder} expressions is Computational; a change of the wording outside the
  braces only is Cosmetic (V158).
- The order of sections, columns, report blocks and report-block columns is Structural; a different relative order of
  the items of summaryFields, customFunctions, recordInputs, directions, directionInputs or recordStandards is one
  Structural change "item order" (V160).
- A key the rule table does not name is Computational ("unknown field"). The highest class of all changes decides.
- The classification and the diff are not stored on the version: they are computed each time the Template
  Verification list page opens, from the published version's snapshot (cannot be updated, `firestore.rules:346`) and
  the approved record's `snapshotJson` (V155). An Admin may delete a version no calibration record pins
  (`src/services/recorderTemplateService.ts:840`); the comparison still works, because the verified copy is the
  record's own (V154).
- The full rule table is the code (`templateImpact.ts:140-381`); every property of the template types must be named in
  it, or the code does not compile (`:14-17`).

2d. After the D13 note that ends "not built yet (D8 note)." insert a blank line and:

**Note 2026-11-26 (Phase 81C):** The Superseded marking and badge named above were not built; the Re-verification
column (D8 note dated 2026-11-26) takes their place.

## Task 3 — ADR-022
3a. After line 4 (the "Supersedes:" line) insert one line:
    Amended: 2026-11-26 (Phase 81C): D12, Consequences, Open question 1, Revisit when.
3b. D12: replace the two lines "A change to a template is a new published version. A Template Verification belongs to"
    / "one published version (D1), so a new version is verified on its own." with:

A change to a template is a new published version. Whether the new version needs a Template Verification of its own
depends on the impact class of the changes since the newest approved Template Verification of the template (ADR-018
D10 and its note dated 2026-11-26): Cosmetic — the earlier approved Template Verification still applies, no new
verification is needed; Structural — a new Template Verification is recommended, and the Quality Manager decides case
by case and records the decision and its reason outside the application; Computational — a new Template Verification
is required. The application shows this in the column "Re-verification" of the Template Verification list and blocks
nothing (ADR-018 D7). A version covered in this way has no Template Verification record of its own (D1).

3c. D12 "Source:" line: after "V149" insert ", V153, V167"; after the last anchor of that Source paragraph add
    "; `src/services/templateVerification/templateImpact.ts:637-674`; `src/pages/TemplateVerificationListPage.tsx:92-105`"
    keeping the final full stop where it is now.
3d. Consequences, "Negative and accepted": add as the last bullet of that list:
    - The impact class is computed when the Template Verification list opens and is not stored; the Quality
      Manager's decision on a Structural change is recorded outside the application (D12).
3e. Open questions, item 1: replace its two lines with
    1. **Revalidation due badge and impact class** (ADR-018 D8, D10). Answered 2026-11-26: built in Phases 81A and
       81B (D12; ADR-018 D8 and D10 notes dated 2026-11-26).
3f. Revisit when, first bullet: replace its two lines with
    - A property is added to the Recorder Template types → give it a class in the rule table of
      `src/services/templateVerification/templateImpact.ts` (the code does not compile until it has one) and in the
      ADR-018 D10 note.

## Task 4 — QMS draft, section 6 and limitation 9
4a. Section 6: replace the first paragraph (3 lines, "A change to a Recorder Template ... its own Template
    Verification.") with the text below, and DELETE the paragraph "**Not built yet.** ... These are planned." and the
    marker paragraph "[To be decided by the laboratory: whether every new version needs a full Template Verification,
    or whether some kinds of change may be verified in part.]". Keep "**Reset is refused.** ..." and the
    "Important limitation" block unchanged, in the same order after the new text.

A change to a Recorder Template is made by publishing a new version. The application compares the newest published
version with the copy of the template held by the newest approved Template Verification of that template, lists every
difference, and puts each one in a class:

- **Cosmetic** — a change that cannot alter a calculated value, for example names and labels, descriptions, decimal
  places shown, unit labels, and the wording of report text outside its calculations. The earlier approved Template
  Verification still applies; no new verification is needed.
- **Structural** — a change to the form of the record that is not a calculation, for example a data column (not a
  formula) added or removed, the number of rows or rounds, a choice list, or the order of sections, columns or items.
  A new Template Verification is recommended. The Quality Manager decides, case by case, whether a new Template
  Verification is made, and records the decision and its reason in the laboratory's quality records. The application
  does not record this decision.
- **Computational** — a change that can alter a calculated value, for example a formula, a custom function, a summary
  field, a unit conversion, a calculation inside report text, or a formula column added or removed. A new Template
  Verification is required.

When the changes are of several classes, the highest class decides. A change the application cannot place in a class
is treated as Computational.

The result is shown in the column "Re-verification" of the Template Verification list (side menu → Template
Verification): "Never verified", "Up to date", "Covered by vN – no change", "Covered by vN – cosmetic changes only",
"New verification recommended – structural changes since vN" or "New verification required – calculation changes
since vN". The button "Show changes" lists each difference: where it is, what changed, its class, and the value before
and after. The class is worked out each time the list is opened, from two copies that cannot be edited: the published
version and the copy held by the approved Template Verification. It is not stored as a separate record.

4b. Section 8, row 9: replace the whole row with
| 9 | The class of a template change is worked out each time the Template Verification list is opened; it is not stored as a separate record. A Structural change only recommends a new Template Verification; the decision is the Quality Manager's and is recorded outside the application (section 6). The application does not prevent use of a version for which a new verification is required (see item 2). | Accepted |
4c. Do not touch any other "[To be decided by the laboratory ...]" marker, row 3, or section 9.

## Task 5 — Glossary
5a. Replace the "**Impact Class**" entry (heading line and its 4 lines) with:

**Impact Class**
The class of a difference between the newest published Recorder Template Version and the template copy held by the
newest approved Template Verification: **Cosmetic** (cannot change a calculated value; the earlier verification still
applies), **Structural** (the form of the record; a new verification is recommended and the Quality Manager decides),
or **Computational** (can change a calculated value; a new verification is required). The highest class of all
differences decides. Computed when the Template Verification list opens; not stored (ADR-018 D10 note dated
2026-11-26; ADR-022 D12).

**Re-verification**
The column of the Template Verification list that says whether the newest published version is covered by an approved
Template Verification: Never verified / Up to date / Covered by vN – no change / Covered by vN – cosmetic changes
only / New verification recommended – structural changes since vN / New verification required – calculation changes
since vN. "Show changes (n)" lists the differences. Shown nowhere else; nothing is marked Superseded.
*Not to be confused with:* **Superseded** (a committed calibration record replaced by a Revision).

## Task 6 — Final checks
    git status --short | Measure-Object -Line          (expected 93: 92 + the RESULT)
    git status --short -- . ":(exclude)docs" | Measure-Object -Line   (must equal the pre-work value)
    Select-String -Path docs\adr\ADR-018-*.md,docs\adr\ADR-022-*.md,docs\reference\QMS_PROCEDURE_LIMS_VALIDATION.md,docs\reference\DATA_MGMT_MODULE_GLOSSARY.md `
      -Pattern "Phase 81|planned|not built|revalidation due|on its own" | Select-Object Path, LineNumber, Line
List every hit and say for each: a dated history note, a still-true statement about something else (backup, record ->
certificate check), or a line this phase should have changed. The last kind -> report it; do not fix beyond this prompt.
For each of the four files: line count, md5, CR count (must be 0), no BOM.
No vitest, tsc or build (no file outside docs/ changed; say so).

## Task 7 — Report
Write docs/PHASE_81C_RESULT.md containing: pre-work output with HEAD and both counts; why no baseline / tests / build;
Task 1 (md5 table, the anchor table); for each of Tasks 2-5 the list of edits (file:line before -> after, or
"inserted after line n, k lines"); Task 6 output and the classification of every hit; md5 before / after of the four
files; anything in this prompt you found wrong.

## Constraints
  - Touch ONLY: docs/adr/ADR-018-recorder-template-validation.md, docs/adr/ADR-022-template-verification.md,
    docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md, docs/reference/DATA_MGMT_MODULE_GLOSSARY.md,
    docs/PHASE_81C_RESULT.md (new). Anything else, stop and ask.
  - No change to any file outside docs/ (source comments that cite ADR-018 / ADR-022 stay as they are).
  - Do not edit docs/adr/README.md, docs/completed/, the STATUS file, PROJECT_INSTRUCTION.md, CLAUDE.md.
  - Delete nothing except the two QMS paragraphs named in 4a. No git add / commit / stash / mv. No deploy.
  - Write the texts of Tasks 2-5 exactly as given (wrap at about 118 characters like the surrounding text; table rows
    stay on one line). Do not reflow or rewrap text you are not changing. Keep LF line endings, UTF-8, no BOM.
  - The en dash "–" in the column texts is U+2013, as in TemplateVerificationListPage.tsx:99-105. Keep it.
  - No new procedure, numbers or claims beyond the Facts and the given texts.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it. Assume this prompt contains an error
    and find it.
```

## Done when
1. Planner VERIFY passes: the RESULT shows the pre-work, the md5 gate, the anchor table all "yes", every edit of Tasks
   2-5, Task 6 output with nothing outside docs/ changed, and every search hit classified.
2. Owner reads section 6 and row 9 of section 8 in `docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md` (in VS Code:
   File -> Open File -> LIMS-New\docs\reference\QMS_PROCEDURE_LIMS_VALIDATION.md, then Ctrl+F "6. Changes to a
   template") and says it describes how the lab works.
3. Planner updates the Project copy of `docs/reference/DATA_MGMT_MODULE_GLOSSARY.md` to the new file.
No deploy (V168). No commit (owner's own timing).
