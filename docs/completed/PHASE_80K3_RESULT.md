# Phase 80K3 — RESULT: docs, Template Verification replaces the Template Validation Record

Date: 2026-11-25 · Model: Claude Opus 5.5 · Docs only. Nothing committed, staged or deployed.

## Pre-work

```
git branch                 -> * feature/trace-ui   (also: claude/phase-75-email-code-login-5aad3b,
                              feature/analysis-module, feature/calculation-trace, feature/ci-test-gate,
                              feature/data-recorder, master, recovery-before-20251128-113145,
                              recovery/20251128-115142)
git rev-parse --short HEAD -> f78d7d6
git worktree list          -> C:/Users/seela/Desktop/LIMS-New                                                     f78d7d6 [feature/trace-ui]
                              C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]
git status --short | Measure-Object -Line -> 68
node.exe processes         -> 16044 "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev
                              26404 "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
working directory          -> C:\Users\seela\Desktop\LIMS-New
```

As expected. Nothing runs from LIMS-New-Backup. The second worktree was not touched.

## Baseline, tests, build — not run

Only files in `docs/` changed (Task 8 shows the non-docs status unchanged). Per
PROJECT_INSTRUCTION "Checks", vitest and tsc run only when a file outside `docs/`
changes, and the build only when source or config changes. None did, so no vitest,
tsc or build was run.

## Task 1 — Gate: passed

### 1a. md5 (Get-FileHash -Algorithm MD5)

| File | Expected | Found | Lines / CR / BOM |
|---|---|---|---|
| docs/adr/ADR-018-recorder-template-validation.md | 0a161d53217602e528d9497403fada2b | 0a161d53217602e528d9497403fada2b | 319 / 0 / no |
| docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md | e3cfb9d05fd3bffcdb835ce1126c6c1c | e3cfb9d05fd3bffcdb835ce1126c6c1c | 187 / 0 / no |
| docs/reference/VALIDATION_EXECUTION_PLAN.md | 9fbdfd87b8ff3a3c380e137327185af2 | 9fbdfd87b8ff3a3c380e137327185af2 | 124 / 0 / no |
| docs/reference/DATA_MGMT_MODULE_GLOSSARY.md | 35c07e09d577fe0157fb977325aee536 | 35c07e09d577fe0157fb977325aee536 | 279 / 0 / no |
| docs/adr/README.md | (record) | 9e182568df9730097c00a7d44983cda4 | 35 / 0 / no |

### 1b. Code anchors (only the cited lines read)

| F | Anchor | What it says | Matches |
|---|---|---|---|
| F1 | `firestore.rules:360-386` | Comment: id `${templateId}_v${version}` (correctionNo 1) or `_v${version}_c${n}` (n >= 2) for a correction of an APPROVED record, which `supersedes` names; line 386 `match /templateVerifications/{verificationId}` | yes |
| F1 | `src/services/templateVerificationService.ts:134` | `TEMPLATE_VERIFICATIONS_COLLECTION = 'templateVerifications'` | yes |
| F1 | `src/services/templateVerificationService.ts:135` | `TEMPLATE_VERIFICATION_RANGES_COLLECTION = 'templateVerificationRanges'` | yes |
| F5 | `storage.rules:113` | `match /templateVerifications/{verificationId}/evidence/{entryId}/{sha256}` | yes |
| F6 | `src/types/templateVerification.ts:99-103` | `ACCEPTANCE_CRITERION = { relativeLimit: 1e-8, zeroHandAbsoluteLimit: 1e-8, text: 'identical', calculatorMinDigits: 10` | yes |
| F8 | `src/types/index.ts:20` | `'templateVerification.prepare' \| 'templateVerification.approve'` | yes |
| F8 | `firestore.rules:370` | Comment: "changes only to 'approved', by someone other than its preparer" | yes (comment; see note 3 below) |
| F8 | `firestore.rules:473` | Comment "FR4: prepared -> approved, by someone other than the preparer."; the check itself is line 482 `request.auth.uid != resource.data.preparedSignature.signedByUid` | yes (see note 3) |
| F9 | `firestore.rules:366-372` | Comment: create/change/delete by prepare, approval by approve; draft changes in two stages; a prepared record changes only to 'approved', by someone other than its preparer; an approved record never changes | yes |
| F10 | `src/services/templateVerification/verificationReportContent.ts`, `verificationReportHtml.ts`, `src/services/verificationReportDownload.ts` | All three exist | yes |
| F12 | `src/services/recorderTemplateService.ts:85-99` | `TemplateVersionResetValidatedError`: "Cannot reset this template's version — the template has N approved Template Verification(s). Publish a new version instead (V129)." | yes |
| F12 | `src/pages/RecorderTemplateBuilderPage.tsx:1011` | `} else if (e instanceof TemplateVersionResetValidatedError) {` -> "Cannot reset — this template has N approved Template Verification(s). Publish a new version instead." | yes |
| F12 | `docs/completed/PHASE_80K1_CLOSEOUT.md` item 4 (line 21) | Reset Version on Force refused with "Cannot reset — 21 record(s) reference this template." (record-count guard) | yes |
| F16 | `src/modules/recorder/components/CalculationTraceModal.tsx`, `src/services/recordCalculationTrace.ts`, `src/modules/recorder/formula/trace.ts` | All three exist | yes |
| F16 | Source comments citing ADR-018 D2/D3 | e.g. `CalculationTraceModal.tsx:4`, `formula/trace.ts:4,12,15,72,164,345`, `formula/evaluator.ts:188,202`, `formula/index.ts:73` | yes |

### 1c. ADR-022

`docs/adr/ADR-022-*.md` did not exist (Test-Path False). The highest ADR was 021.

## Task 2 — New `docs/adr/ADR-022-template-verification.md`

Header in the house style of ADR-012: title as given, `Date: 2026-11-25`,
`Status: Accepted`, `**Supersedes: [ADR-018](...) D2 (as Tier 2 evidence), D5, D6, D11, D12 for Tier 2.**`

Sections and decision headings:

- Context (old Tier 2; owner redesign 2026-11-16, V1-V20, report parked; LAB-QP-08
  3.5.2.2; the two questions of V6; removal 80K1/80K2, V126; kept data V125/V128/V140;
  live effect at the final deploy, V139; V132; what stays in ADR-018, F16)
- Decision
  - D1 — One Template Verification per published template version (F1)
  - D2 — The process (F2)
  - D3 — The sample: every formula, and both outcomes of every `if ... else` (F3)
  - D4 — Blind hand calculation, step by step (F4)
  - D5 — Evidence; a hand value is never overwritten (F5)
  - D6 — Acceptance criterion and conclusion (F6)
  - D7 — Formula correctness is confirmed against the CP (F7)
  - D8 — Two people, two permissions (F8 + F13); "This supersedes ADR-018 D12 for Tier 2."
  - D9 — Lifecycle and correction (F9)
  - D10 — The Verification Report (F10)
  - D11 — What Template Verification does not cover (F11)
  - D12 — A change to a template is a new published version; reset is refused (F12)
- Consequences (positive; negative and accepted: two holders F8, procedural blind
  entry F4, printed text not checked F11, approval with disagreeing steps F6, photos
  deletable by Admin V16, not in backup V53, no gate ADR-018 D7)
- Open questions (badge and impact class, Phase 81; record -> certificate transfer
  check, ADR-018 D4; backup V53; ADR-018 open questions 2-5 stay open there, 1 is
  answered by D8)
- Revisit when

F14 is placed in Context (it is history, not a decision of the new system), so D1-D12
are built from F1-F13; F15 is in Consequences and Open questions. Each decision ends
with "Source:" and its V numbers and code anchors.

## Task 3 — ADR-018 annotations

Only additions, except line 4 (`git diff` shows 1 deletion: the old `Status: Accepted`).

| Where (original line) | Edit |
|---|---|
| :4 | -> `Status: Accepted — **partly superseded by [ADR-022](ADR-022-template-verification.md)** (2026-11-25)`, plus one paragraph: Tier 2 superseded (Template Validation Record removed, now Template Verification); what stands (D1 Tier 1, D9, Trace D2/D3, D7, D13); which decisions carry a note |
| end of D1 (after :62) | Note: Tier 1 stands; Tier 2 stands as a per-version check but its record is the Template Verification (ADR-022 D1) |
| end of D2 (after :90) | Note: the Trace stands as a record feature (the three files); no longer the Tier 2 evidence, superseded for Tier 2 by ADR-022 D4-D7 |
| end of D5 (after :131) | Note: superseded by ADR-022 D6; printed text not checked (ADR-022 D11) |
| end of D6 (after :149) | Note: superseded by ADR-022 D2-D4 (no reference cases; mock-up sets; blind hand value); open question 2 stays open |
| end of D8 (after :174) | Note: not built yet (Phase 81); a verification belongs to one version (ADR-022 D1, D12) |
| end of D10 (after :199) | Note: not built yet (Phase 81); no diff, no impact class |
| end of D11 (after :246) | Note: superseded by ADR-022 D1, D9, D10; old collection kept, not read (F14); 79D reset guard replaced by ADR-022 D12 |
| end of D12 (after :260) | Note: superseded for Tier 2 by ADR-022 D8 (two people, rules enforce approver ≠ preparer) |
| end of D13 (after :271) | Note: stands; Force not reset (records reference it), a change is a new version (ADR-022 D12); the Superseded marking and badge are not built |
| Open question 1 (after :298) | Note: answered for Tier 2 by ADR-022 D8 |

Notes added to: D1, D2, D5, D6, D8, D10, D11, D12, D13, open question 1. No note on D3,
D4, D7, D9 (see "Prompt findings" 1 and 2).

## Task 4 — QMS draft (`docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md`)

Sections 1, 2, 5.1 and 9 are byte-identical to the original (checked with `diff`).

| Before | After |
|---|---|
| :6 `Supporting technical decisions: ...ADR-018...` | names ADR-018 (Tier 1 and the Calculation Trace) and ADR-022 (Template Verification) |
| :39 third column `Section 5.3 — the Calculation Trace` | `Sections 5.2 to 5.5 — Template Verification; the transfer to the printed certificate: section 8` (the only pointer that pointed to a renamed subsection) |
| :44-56 section 4 | `## 4. Responsibility` — Preparer, Approver, Quality Manager (maintains this procedure, kept from the old table); not the same person, enforced; two people needed |
| :75-183 sections 5.2-8 | `### 5.2 Test data`, `### 5.3 Hand calculation and evidence`, `### 5.4 Formula confirmation against the Calibration Procedure`, `### 5.5 Signatures, approval and report` (with the optional Calculation Trace sentence), `### 5.6 Correction`, `## 6. Changes to a template`, `## 7. Records`, `## 8. Known limitations and accepted risks` |

Section 8 table: rows 1-6 kept in form and updated (1 = two-person requirement and its
consequence; 2 = "no approved Template Verification"; 3 = Force, with
"[as of 2026-11-25 — laboratory to confirm]", and not reset; 4-6 unchanged text). New
rows: 7 procedural blind entry (F4), 8 printed text and PDF-template decimals not
checked (F11, F7), 9 not-built badge / classification (F15), 10 photos deletable by
Admin (V16), 11 not in the in-app backup (V53).

The old terms "Template Validation Record" and "reference case(s)" appear in one
history sentence only, in section 7 (line 234-235).

## Task 5 — Glossary (`docs/reference/DATA_MGMT_MODULE_GLOSSARY.md`, lines 211-279 only)

Lines 1-210 are byte-identical to the original.

- :211 `## Validation (ADR-018)` -> `## Validation (ADR-018, ADR-022)`.
- Kept: Calculation Trace, Provenance, Platform Validation Report, Impact Class,
  Reported Value. Changed inside kept entries (to stay true): Calculation Trace — "The
  primary evidence for clause 7.11.6." -> "A feature of calibration records (ADR-018 D2,
  D3); since ADR-022 it is no longer the Tier 2 evidence."; Platform Validation Report —
  "per-template validation records" -> "Template Verifications" plus one sentence that
  the Preparer types its reference (F11); Impact Class — "+ Planned (Phase 81), not
  built."; Reported Value — rewritten: not checked by Template Verification (F11),
  formatting code is Tier 1, "-" / "N/A" branch outcomes are checked.
- Added: Template Verification, Preparer, Approver, Mock-up Input Set, Step, Branch
  Outcome, Hand Value, Acceptance Criterion, CP Confirmation, CP Code, Correction (of a
  Template Verification), Verification Report.
- Retired sub-list "Retired terms (removed 2026-11-25, 80K1; see ADR-022)": Reference
  Case, Template Validation Record, Superseded Template Validation Record, one line each.
- Avoided-terms row :278 -> Static check (`verifyTemplate()`) vs Template Verification
  vs Validation; the point "a static check is not evidence of correct results" kept.
- Added row: "Template Validation Record" for the new record -> Template Verification.
- Row :279 ("the tool passed" -> "The reference case passed, within its declared
  tolerance") changed to "All steps agree" / "do not agree" under the Acceptance
  Criterion, because it told readers to use a retired term. Not named in Task 5c; within
  the allowed lines 211-279 (see Prompt findings 4).

## Task 6 — Execution plan

- 6a. Inserted at line 1: `> Historical (2026-08-25). Replaced by the template verification series 80F-80K; see [ADR-022](../adr/ADR-022-template-verification.md). Kept for the record.` and one blank line.
  Check: dropping the 2 inserted lines (`tail -n +3 | md5sum`) -> `9fbdfd87b8ff3a3c380e137327185af2` = original.
- 6b. md5 after 6a: `927a2f3e2bf0168699c96ed162adfad3`. `Move-Item docs\reference\VALIDATION_EXECUTION_PLAN.md docs\completed\`
  (no git mv, nothing staged; no file of that name was in `docs/completed/` before).
  md5 after the move: `927a2f3e2bf0168699c96ed162adfad3` = before. `docs\reference\VALIDATION_EXECUTION_PLAN.md` no longer exists.

## Task 7 — ADR index (`docs/adr/README.md`)

- :31 row 018 status `Accepted` -> `Accepted (partly superseded by 022)`.
- Added rows 019 (`Accepted (implementation not started)`, from its line 4
  "Accepted — implementation not started"), 020 (`Accepted`), 021 (`Accepted`), 022
  (`Accepted`). Nothing else changed.

## md5 before / after

| File | Before | After | Lines after | CR | BOM |
|---|---|---|---|---|---|
| docs/adr/ADR-022-template-verification.md | (new) | 80efa530abf0aad35dbd945d41cd4615 | 270 | 0 | no |
| docs/adr/ADR-018-recorder-template-validation.md | 0a161d53217602e528d9497403fada2b | 1b166f2a2f8f203519cf6a2e04ad6eeb | 372 | 0 | no |
| docs/adr/README.md | 9e182568df9730097c00a7d44983cda4 | fa0706afb512ce74f84486ee1f98ee7e | 39 | 0 | no |
| docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md | e3cfb9d05fd3bffcdb835ce1126c6c1c | 5679e9929cb668cd2bf048ee8083c460 | 260 | 0 | no |
| docs/reference/DATA_MGMT_MODULE_GLOSSARY.md | 35c07e09d577fe0157fb977325aee536 | 7556d1edd5826a790fbe67d7fab633e7 | 343 | 0 | no |
| docs/reference/VALIDATION_EXECUTION_PLAN.md -> docs/completed/ | 9fbdfd87b8ff3a3c380e137327185af2 | 927a2f3e2bf0168699c96ed162adfad3 | 126 | 0 | no |
| docs/PHASE_80K3_RESULT.md | (new) | this file | — | 0 | no |

## Task 8 — Final checks

`git status --short | Measure-Object -Line` -> 75 before this RESULT was written; 76 with
it (68 + ADR-022, README, ADR-018, QMS, glossary, plan deleted from reference/, plan new
in completed/, RESULT). The docs part:

```
 M docs/adr/ADR-018-recorder-template-validation.md
 M docs/adr/README.md
 M docs/reference/DATA_MGMT_MODULE_GLOSSARY.md
 M docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md
 D docs/reference/VALIDATION_EXECUTION_PLAN.md
?? docs/adr/ADR-022-template-verification.md
?? docs/completed/VALIDATION_EXECUTION_PLAN.md
?? docs/PHASE_80K3_RESULT.md
```

`git status --short -- . ":(exclude)docs"` -> 51 lines, identical to the pre-work output
(compared with `diff`).

`Select-String -Path docs\adr\*.md,docs\reference\*.md -Pattern "Template Validation Record"`:

| Hit | Kind |
|---|---|
| ADR-018:6 | status paragraph (superseded note) |
| ADR-018:64 | D1 original Tier 2 text, followed by the D1 note (superseded) |
| ADR-018:73 | D1 note |
| ADR-018:181 | **D7 original text — D7 stands and has no note** (Prompt findings 1) |
| ADR-018:269 | D11 amendment 2026-11-12, original text; D11 is superseded and carries a note |
| ADR-022:10 | Context (history) |
| GLOSSARY:326, 327, 328 | Retired terms |
| GLOSSARY:342 | Avoided-terms row "Template Validation Record" -> Template Verification |
| QMS:235 | the history sentence |

No vitest, tsc or build: no file outside `docs/` changed.

## "[To be decided by the laboratory]" markers (for the owner)

In `docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md`:

1. Section 5.3: what is done when a step does not agree — how the cause is investigated
   and where that is recorded. (F6 says only that a verification may be approved with
   disagreeing steps and the conclusion is stored.)
2. Section 6: whether every new version needs a full Template Verification, or whether
   some kinds of change may be verified in part. (F15: change classification not built.)
3. Section 7: how templates, records and Template Verifications are backed up until the
   in-app backup includes them (V53).
4. Section 8 row 3: "[as of 2026-11-25 — laboratory to confirm]" that Force has no
   approved Template Verification (the wording the prompt asked for).

No F item was left unplaced.

## Prompt findings

1. **Task 8 vs Task 3b (D7).** Task 8 requires every "Template Validation Record" hit to
   be a history / retired / superseded note, but ADR-018 D7 (line 181 now) contains the
   term in its original text, and Task 3b gives D7 no note because it stands (F16) and
   its text is not false (no gate is still true). I followed Task 3b: no note, original
   text not rewritten. The status paragraph at the top maps the term. Planner: rule
   whether D7 gets a one-line note naming the new record.
2. **D4 not built, but no note.** F15 lists "the record -> certificate transfer check
   (ADR-018 D4)" as not built, like D8 and D10 which get "not built" notes, while Task 3b
   gives D4 no note. D4's text is a decision ("the tool reconciles...") written before
   anything was built, the same as D8/D10, so I judged it not false and did not STOP or
   add a note. ADR-022 Open question 2 states that it is not built. Planner: rule
   whether D4 gets a "not built yet" note for consistency.
3. **F8 / F9 anchors are comments.** `firestore.rules:370` and `:473` are comment lines;
   the approver ≠ preparer check is `firestore.rules:482`. `:366-372` does not include
   "Only a draft is deleted" (line 373). The comments say what F8/F9 say, so I marked
   them "yes". ADR-022 cites the anchors as given.
4. **Glossary row :279** ("the tool passed" -> "The reference case passed...") was not
   named in Task 5c but told readers to use a retired term; I changed it within the
   allowed lines (Task 5). Also, inside kept entries, the Calculation Trace sentence
   "The primary evidence for clause 7.11.6" and the Platform Validation Report phrase
   "per-template validation records" became false or retired after ADR-022 and were
   changed (listed under Task 5).
5. **ADR-022 "Supersedes" line omits D1 and D8/D10.** The prompt's Supersedes line
   (used verbatim) does not name D1, whose Tier 2 record is replaced. The D1 note says
   this. D8/D10 are not superseded but not built, so they are correctly left out.
6. **ADR-018 Consequences (:273-293)** is listed in the gate table as old-feature content
   but no task annotates it. Left unchanged; e.g. "D7 and D12 together mean ... enforces
   nothing at the template tier" is now partly outdated for D12 (see the D12 note).
7. The execution plan's own line 4 links `adr/ADR-018-...` (relative to
   `docs/reference/`, already broken before the move). Not changed (only the banner was
   to be added). The banner's `../adr/` link resolves from `docs/completed/`.
