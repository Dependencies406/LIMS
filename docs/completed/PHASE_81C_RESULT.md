# Phase 81C — Result: docs for the impact class and the Re-verification column

Date: 2026-11-26. Docs only. Nothing committed, nothing deployed (V168).

## Pre-work (CLAUDE.md RULE 3/4/8)

| Check | Output |
|---|---|
| `git branch` | `* feature/trace-ui` (others: claude/phase-75-email-code-login-5aad3b, feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git rev-parse --short HEAD` | `f78d7d6` |
| `git worktree list` | `C:/Users/seela/Desktop/LIMS-New  f78d7d6 [feature/trace-ui]`; `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]` |
| `git status --short` lines | 92 (expected 92) |
| `git status --short` outside docs/ | 55 (expected 55) |
| node processes | PID 9304 `C:\Program Files\nodejs\node.exe ... npm-cli.js run dev`; PID 34512 `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js` |

Nothing runs from LIMS-New-Backup: the only path in a node command line is the main folder's
`C:\Users\seela\Desktop\LIMS-New\node_modules`. The second worktree was not touched. `git worktree list` did **not**
print "prunable" after it (the prompt expected "(prunable)"); see "Errors found in the prompt".

## Baseline, tests, build — not run

Only files in docs/ changed (Task 6 shows the count outside docs/ is still 55). PROJECT_INSTRUCTION "Checks": vitest
and tsc run only when a file outside docs/ changes; build only when source or config changes. None did, so none ran.

## Task 1 — Gate

### 1a. md5 before

| File | md5 (Get-FileHash) | Table | Match |
|---|---|---|---|
| docs/adr/ADR-018-recorder-template-validation.md | f6a7d474b33a24135977750b8be89b73 | f6a7d474b33a24135977750b8be89b73 | yes |
| docs/adr/ADR-022-template-verification.md | 1b52605020b7ff5a85d7c9d1ad620a04 | 1b52605020b7ff5a85d7c9d1ad620a04 | yes |
| docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md | 1b1058bd56ad2477caf9d4925c6b082f | 1b1058bd56ad2477caf9d4925c6b082f | yes |
| docs/reference/DATA_MGMT_MODULE_GLOSSARY.md | b72dc609fb73c6acb8f7fb11ef58ca13 | b72dc609fb73c6acb8f7fb11ef58ca13 | yes |

Line counts before: 391, 275, 260, 343 (as the table).

### 1b. Code anchors

| Fact | Anchor | What it says | Matches |
|---|---|---|---|
| F3 | templateImpact.ts:637-674 | `revalidationState`: keeps `status === 'approved'` only; none → neverVerified; an approved record of the latest version → verified; else the newest approved by highest version, then highest correctionNo; parses its `snapshotJson`, diffs against the latest snapshot; computational → required, structural → recommended, else covered | yes |
| F3 | verificationRecord.ts:195 | `const snapshotJson = JSON.stringify(template);` in `buildDraftContent` | yes |
| F4 | TemplateVerificationListPage.tsx:136 | `revalidationState(latest.version, latest.snapshot, summaries)` computed in the page | yes |
| F4 | TemplateVerificationListPage.tsx:146 | `recorderTemplateService.getAllVersions(template.id)` (read) | yes |
| F4 | TemplateVerificationListPage.tsx:159 | `templateVerificationService.listForTemplate(template.id)` (read) | yes |
| F5 | Layout.tsx:150 | side menu entry `/template-verification`, label 'Template Verification' | yes |
| F5 | TemplateVerificationListPage.tsx:295 | table header `Re-verification` | yes |
| F5 | (grep, negative claim) | `revalidationState` / `revalidationText` / "Re-verification" appear outside tests only in TemplateVerificationListPage.tsx and templateImpact.ts | yes |
| F6 | TemplateVerificationListPage.tsx:87-89 | `vN`, or `vN (correction n)` when correctionNo >= 2 | yes |
| F6 | TemplateVerificationListPage.tsx:92-105 | Never verified (grey); Up to date (green); Covered by vN – no change / – cosmetic changes only (green); New verification recommended – structural changes since vN (amber); New verification required – calculation changes since vN (red); en dash U+2013 | yes |
| F6 | TemplateVerificationListPage.tsx:185 | button `Show changes (${count})` / `Hide changes (${count})` | yes |
| F6 | TemplateVerificationListPage.tsx:203-207 | headers Where, Change, Class, Before, After | yes |
| F7 | templateImpact.ts:14-17 | every property named; mapped types make a missing/extra one a compile error; unknown key at run time → computational "unknown field" | yes |
| F7 | templateImpact.ts:28-31 | the six lists have no `order`; a different relative order of common items is ONE structural change "item order" | yes |
| F7 | templateImpact.ts:140-146 | `columnType`: to or from 'formula' → computational, else structural | yes |
| F7 | templateImpact.ts:152-164 | `blockText`: placeholder expressions differ → computational; else cosmetic | yes |
| F7 | templateImpact.ts:173-178 | `columnAddedRemoved`: type 'formula' → computational, else structural; used by section columns (:205) and report-block columns (:265) | yes |
| F7 | templateImpact.ts:185-200 | numberFormat, unitMode, unit, unitChoices, unitSourceColumn COSMETIC; conversionEnabled, conversionSourceUnit COMPUTATIONAL | yes |
| F7 | templateImpact.ts:140-381 | rule table (read in full); section/block/column `order` STRUCTURAL; roundCount, defaultRowCount, choices STRUCTURAL; summary fields and custom functions COMPUTATIONAL; name, description, labels COSMETIC | yes |
| F7 | templateImpact.ts:381 | `UNKNOWN_FIELD = { impact: COMPUTATIONAL, rule: 'unknown field' }` | yes |
| F7 | templateImpact.ts:383, :604 | `RANK` none<cosmetic<structural<computational; `highest(changes)` | yes |
| F8 | firestore.rules:346 | `recorderTemplateVersions`: `allow update: if false;` (delete: admin) | yes |
| F8 | recorderTemplateService.ts:840 | `deleteVersion(templateId, version, countRecordsReferencingVersion)` | yes |

All "yes". Gate passed.

## Task 2 — ADR-018 (391 → 430 lines)

| Edit | Where | Lines |
|---|---|---|
| 2a | inserted after line 13 (now line 14) | 1 |
| 2b | inserted after the D8 note ending "belongs to one published version (ADR-022 D1, D12)." (old line 215); new note at line 218 | 9 (blank + 8) |
| 2c | inserted after the D10 note ending "(ADR-022 Open questions)." (old line 243); new note at line 255 | 26 (blank + 2 + blank + 22 bullet lines) |
| 2d | inserted after the D13 note ending "not built yet (D8 note)." (old line 334); new note at line 372 | 3 (blank + 2) |

Existing text and the 2026-11-25 notes unchanged.

## Task 3 — ADR-022 (275 → 285 lines)

| Edit | Before | After |
|---|---|---|
| 3a | — | inserted after line **5** (the "Supersedes:" line), 1 line, now line 6: `Amended: 2026-11-26 (Phase 81C): D12, Consequences, Open question 1, Revisit when.` (see "Errors found") |
| 3b | 209-210 (2 lines) | 210-216 (7 lines), text as given |
| 3c | 223-225 (3 lines) | 229-232 (4 lines): `, V153, V167` after V149; `; templateImpact.ts:637-674; TemplateVerificationListPage.tsx:92-105` after "item 4", full stop kept at the end |
| 3d | — | 2 lines added as last bullet of "Negative and accepted" (now 260-261) |
| 3e | 256-257 (2 lines) | 265-266 (2 lines) |
| 3f | 268-269 (2 lines) | 277-279 (3 lines) |
| D1 (owner-approved addition, after this report's first version) | 47 "has one Template Verification" | 48 "has at most one Template Verification"; the Amended line (6) now starts "D1, D12, ..." |

## Task 4 — QMS draft (260 → 275 lines)

| Edit | Before | After |
|---|---|---|
| 4a | 195-197 first paragraph (3 lines) | 195-218 (24 lines: intro, 3 class bullets, highest-class paragraph, Re-verification paragraph) |
| 4a | 204-206 "**Not built yet.** ... These are planned." | deleted |
| 4a | 208-209 "[To be decided by the laboratory: whether every new version needs ...]" | deleted |
| 4a | 199-202 "**Reset is refused.** ..." and 211-214 "Important limitation" | unchanged, same order, now 221-224 and 226-229 |
| 4b | 254 row 9 | 269 row 9, text as given, Status "Accepted" |
| 4c | other markers, row 3, section 9 | untouched |

## Task 5 — Glossary (343 → 352 lines)

| Edit | Before | After |
|---|---|---|
| 5a | 305-309 "**Impact Class**" (heading + 4 lines) | 305-311 "**Impact Class**" (heading + 6 lines), blank, 313-318 "**Re-verification**" (heading + 5 lines) |

The "Not to be confused with" target exists: glossary line 186 "**Superseded** — A committed record replaced by a
Revision."

## Task 6 — Final checks

    git status --short | Measure-Object -Line                          → 92 before this RESULT; 93 with it
    git status --short -- . ":(exclude)docs" | Measure-Object -Line    → 55 (= pre-work)

ADR-022 is untracked (`??`), the other three were already `M`, so the four edits add no status line; the RESULT adds one.

Search hits (`Phase 81|planned|not built|revalidation due|on its own`):

| File:line | Text (start) | Class |
|---|---|---|
| ADR-018:14 | D8, D10 and D13 also carry a note dated 2026-11-26 (Phase 81C) | this phase's new header line |
| ADR-018:136 | Note 2026-11-25 (Phase 80K3): Not built yet. Until it is, the printed text | still true, something else (record → certificate check) |
| ADR-018:205 | **revalidation due** badge. Nothing is blocked. | original 2026-08-25 decision text of D8, kept as history; the 2026-11-26 note replaces it |
| ADR-018:214-215 | Note 2026-11-25 (Phase 80K3): Not built yet (planned for Phase 81) | dated history note |
| ADR-018:218 | Note 2026-11-26 (Phase 81C): Built in Phases 81A and 81B | this phase's note |
| ADR-018:252 | Note 2026-11-25 (Phase 80K3): Not built yet (planned for Phase 81) | dated history note |
| ADR-018:255 | Note 2026-11-26 (Phase 81C): Built in Phase 81A | this phase's note |
| ADR-018:370 | above are not built yet (D8 note). | dated history note (D13, 2026-11-25) |
| ADR-018:372 | Note 2026-11-26 (Phase 81C): The Superseded marking and badge ... were not built | this phase's note |
| ADR-022:6 | Amended: 2026-11-26 (Phase 81C) | this phase's line |
| ADR-022:138 | check, which is not built yet (Open questions). | still true, something else (record → certificate check) |
| ADR-022:241 | Whether a formula is the right one is checked on its own, against the CP clause | still true, something else (D7 formula confirmation) |
| ADR-022:265 | 1. **Revalidation due badge and impact class** ... Answered 2026-11-26 | this phase's line |
| ADR-022:267 | 2. **Record → certificate transfer check** ... Not built yet. | still true, something else |
| ADR-022:271 | Not built yet. (open question 3, backup) | still true, something else (backup) |
| QMS:268 | row 8 ... the check of the transfer from record to certificate is not built yet | still true, something else |
| QMS:271 | row 11 ... Open — not built yet (backup) | still true, something else |

No hit is a line this phase should have changed. One line found outside the search pattern is reported under
"Errors found" (ADR-022 D1).

### Files after

| File | Lines | md5 | CR | BOM |
|---|---|---|---|---|
| docs/adr/ADR-018-recorder-template-validation.md | 430 | a1aa4a6ceb8040730796b47d1207bcea | 0 | none (starts `# `) |
| docs/adr/ADR-022-template-verification.md | 285 | 2adfaf24837032eda20c9c02e9ade613 (after the D1 amendment; ea59185ee6a6c8c5ca2a9910d4160f5f before it) | 0 | none |
| docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md | 275 | 7fbc590931491727d0ac60df01623a29 | 0 | none |
| docs/reference/DATA_MGMT_MODULE_GLOSSARY.md | 352 | 29a04a0f466f9176445229350823ad16 | 0 | none |

The en dash in the column texts is U+2013 (bytes e2 80 93) in the QMS and the glossary.

No vitest, tsc or build: no file outside docs/ changed.

## md5 before / after

| File | Before | After |
|---|---|---|
| ADR-018 | f6a7d474b33a24135977750b8be89b73 | a1aa4a6ceb8040730796b47d1207bcea |
| ADR-022 | 1b52605020b7ff5a85d7c9d1ad620a04 | 2adfaf24837032eda20c9c02e9ade613 |
| QMS | 1b1058bd56ad2477caf9d4925c6b082f | 7fbc590931491727d0ac60df01623a29 |
| Glossary | b72dc609fb73c6acb8f7fb11ef58ca13 | 29a04a0f466f9176445229350823ad16 |

## Errors found in the prompt

1. **Task 3a line number.** It says "After line 4 (the 'Supersedes:' line)". In ADR-022 line 4 is `Status: Accepted`;
   the "Supersedes:" line is line 5. I followed the content anchor and inserted after line 5, so the header reads
   Date / Status / Supersedes / Amended. If line 4 was meant, move the one line up.
2. **Pre-work: "(prunable)".** `git worktree list` printed the phase-75 worktree without "prunable", so its folder is
   still there. Not touched, as the prompt says.
3. **ADR-022 D1 (line 47) not covered by the amendment.** D1 still says "Each published Recorder Template version has
   one Template Verification". The new D12 text says "A version covered in this way has no Template Verification record
   of its own (D1)". D1 really sets the record id (at most one per version, plus corrections), but read word for word
   it now disagrees with D12 and V153. The prompt's amendment list (D12, Consequences, Open question 1, Revisit when)
   does not include D1, so I did not change it at first. **Resolved 2026-11-26 on the owner's instruction ("Yes,
   amend D1"):** D1 line 48 now reads "has at most one Template Verification", and D1 is added to the Amended line. The
   D1 heading "One Template Verification per published template version" is unchanged.

All code facts F3-F8 matched the code.
