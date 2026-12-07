# Phase 80K3 — Docs: Template Verification replaces the old Template Validation Record

## Model and effort
**Claude Opus 5.5 · Effort: High**
Documents only, but they are read by an ISO/IEC 17025 assessor: a sentence that claims more than the system does is
a false record of validation. The hard part is saying exactly what is built, what is procedural and what is not built
yet, and nothing more. Every fact you need is given below with its source; do not invent procedure, numbers or
behaviour. STOP (do not work around it) if a code anchor below does not say what this prompt says it says.

## Context for a fresh session
Series: template verification (80F-80K). Previous phases: 80K1 removed the old Template Validation Record feature
(78-80E) from the code and tests; 80K2 removed its `firestore.rules` block. Both are in the working tree only (not
committed, not deployed; the hosting and rules deploy is batched at the end of the series, owner ruling V139/V143).
Previous RESULT: `docs/completed/PHASE_80K2_RESULT.md`. Owner rulings are numbered V1-V147 in the series status file
`docs/PHASE_80K2_STATUS.md` (sections "Owner rulings for 80K3" and "Owner rulings for 80K"). You do NOT need to read
that file: the facts are below.

Owner rulings for this phase:
- V144: a NEW `docs/adr/ADR-022-template-verification.md`; ADR-018 becomes "partly superseded by ADR-022" with a note
  at each decision that changed. Tier 1, the Calculation Trace as an app feature (D2/D3), D7 and D13 stay in ADR-018.
  Precedent: ADR-003 superseded by ADR-012 (`docs/adr/README.md:16`).
- V145: `docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md` sections 4-8 rewritten for the new process; plain language;
  the accepted-risks table kept and updated.
- V146: `docs/reference/VALIDATION_EXECUTION_PLAN.md` gets a banner at the top, then moves to `docs/completed/`.
- Owner (80K3 agreement): `docs/adr/README.md` index also gets the missing rows 019, 020, 021.

The problem: the four documents below describe only the old feature and never name Template Verification.

| File | Lines | md5 (LF, no CR) | Old-feature content |
|---|---|---|---|
| `docs/adr/ADR-018-recorder-template-validation.md` | 319 | 0a161d53217602e528d9497403fada2b | D1 Tier 2 :56-62; D2 :64-90; D5 :116-131; D6 :133-149; D8 :163-174; D10 :186-199; D11 :201-246; D12 :248-260; D13 :262-271; Consequences :273-293; Open questions :295-310 |
| `docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md` | 187 | e3cfb9d05fd3bffcdb835ce1126c6c1c | header :6; section 3 table :36-42; sections 4-8 :44-183 |
| `docs/reference/VALIDATION_EXECUTION_PLAN.md` | 124 | 9fbdfd87b8ff3a3c380e137327185af2 | whole file (Phases 31-35 plan, 2026-08-25) |
| `docs/reference/DATA_MGMT_MODULE_GLOSSARY.md` | 279 | 35c07e09d577fe0157fb977325aee536 | section "Validation (ADR-018)" :211-265; avoided-terms row :278 |
| `docs/adr/README.md` | — | (record it) | index rows 001-018 only, :12-31 |

### Facts about the NEW system (write these; source in brackets; code anchors are yours to confirm)
F1  One Template Verification per published Recorder Template version, collection `templateVerifications`, id
    `${templateId}_v${version}`; a correction of an approved record is `${templateId}_v${version}_c${n}`, n >= 2, and
    names what it supersedes [V48; `firestore.rules:360-386`; `src/services/templateVerificationService.ts:134`].
    Per-template mock-up ranges in `templateVerificationRanges` [V50; `templateVerificationService.ts:135`].
F2  Process for every Recorder Template [V5]: (1) the program lists every value the template calculates, its order and
    its branches; (2) the program proposes the sample, the user confirms; the acceptance criterion is fixed before any
    result is seen; (3) the program generates mock-up input sets (EVERYTHING mock, including the reference standards'
    data, V30; real Job readings not used, V9); the user may edit them, then they are locked [V64]; one verification may
    use several sets [V17]; (4) blind hand calculation by the user, with evidence; (5) the app compares; (6) mismatches;
    (7) report and signatures.
F3  Sample: every formula at least once, and both outcomes of every `if ... else`; the sub-conditions of `and` / `or`
    are not counted [V8, V19]. The preparer cannot sign until every branch outcome is covered [V18].
F4  Hand calculation step by step [V7]: each step uses the app's values of the earlier steps, shown only after the user
    submitted that earlier step. The app value of a step is hidden until the hand value is submitted; this blind
    entry is a PROCEDURAL control (the screen hides it), stored with the server time [V52]. A step that calls a custom
    function is hand calculated in one step, function body included [V31].
F5  Evidence: one calculator photo per step, required for every numeric step before the preparer signs, optional for a
    text step [V57, V58]; stored in Firebase Storage under
    `templateVerifications/{verificationId}/evidence/{entryId}/{sha256}` [V62; `storage.rules:113`]. A submitted hand
    value is never overwritten: a correction keeps the original and adds the new value with a reason [V11, V74].
F6  Acceptance criterion [V12, V39, V46; `src/types/templateVerification.ts:99-103`]: numeric step agrees when
    |app - hand| / |hand| <= 1e-8 (about 8 significant digits); when the hand value is 0, |app| <= 1e-8; a text step
    agrees when the text is identical; the calculator must show at least 10 digits. Basis named by the planner: NIST
    StRD log relative error; NPL Software Support for Metrology; GUM 7.2.6 [V39]. A verification may be signed and
    approved when some steps disagree; the system computes and stores the conclusion ("all steps agree" / "do not
    agree") [V54].
F7  Formula correctness is a separate check: the approver confirms, formula by formula, that the app's formula is the
    one the laboratory's Calibration Procedure (CP) requires, with the CP clause for every formula and who / when
    [V6, V41]; the template-set display decimals are confirmed in the same step; decimals set on the PDF template are
    NOT (they belong to the record -> certificate transfer check) [V15, V20]. The CP code and issue (e.g. "SCS-CP-01 ...")
    is typed once by the approver and approval needs it [V111, V116, V117]. CPs: Force SCS-CP-01, Crosshead Displacement
    E2309 SCS-CP-03, Crosshead Speed E2658 SCS-CP-04 [V38]. The hand calculation proves the app EXECUTES the formula
    correctly; the CP confirmation is what proves it is the RIGHT formula [V6 planner note].
F8  Two people [V43, V49]: permissions `templateVerification.prepare` and `templateVerification.approve`
    (`src/types/index.ts:20`). A preparer (Technician) does the hand calculation and evidence and signs as preparer; an
    approver (laboratory manager) confirms the formulas against the CP and approves. Approver != preparer is enforced
    by `firestore.rules` (:370, :473); the approver enters no hand value. The preparer needs a Position in User
    Management to sign [V81]. Recorded consequence: the laboratory needs two people holding these permissions.
    This supersedes ADR-018 D12 for Tier 2.
F9  Lifecycle: draft (may be deleted until the preparer signs, with its hand values, confirmations and photos; V55, V60)
    -> prepared (signed by the preparer) -> approved (never changes) [firestore.rules comment :366-372]. No "return to
    preparer": an approver who finds the work wrong approves it as it is and it is corrected [V97]. Correction: only a
    holder of approve starts it, with a written reason, only for the newest approved record of a version and only one
    open at a time; the earlier record stays in force until the correction is approved [V99-V102, V104].
F10 Report: an HTML file the user opens in Chrome and prints or saves as PDF [V105]; produced at any status, a draft /
    prepared record clearly marked [V106]; an approved record replaced by a later approved correction carries a line
    saying so [V107]; anyone who can open the page may produce it [V108]. Its core is formula by formula (formula,
    values put in, app result, hand result, agree or not) [V1], following the steps of the laboratory procedure
    LAB-QP-08 clause 3.5.2.2 (test data -> software result -> independent result -> compare -> conclusion -> sign)
    [V2, V44]. Files: `src/services/templateVerification/verificationReportContent.ts`, `verificationReportHtml.ts`,
    `src/services/verificationReportDownload.ts`.
F11 Not covered, and the report says so: the exact printed text of the certificate (number format, "N/A", "-") is not
    checked by this process [V10, V42]; the shared formatting code is Tier 1, and the preparer types the reference of
    the Platform Validation Report that covers it [V40, V78]. Branch outcomes "-" / "N/A" ARE checked as text steps [V15].
F12 Reset version: refused while the template has an approved Template Verification [V129, V136;
    `src/services/recorderTemplateService.ts:85-99`; `src/pages/RecorderTemplateBuilderPage.tsx:1011`], and also while
    any calibration record references the template (seen live: Force refused, "21 record(s) reference this template",
    `docs/completed/PHASE_80K1_CLOSEOUT.md` item 4). Force is not reset; a change to a template is a new published
    version [V141].
F13 Access: the Template Verification page is open to every signed-in user; each action needs its permission [V69]; a
    side-menu item "Template Verification" for holders of prepare or approve [V71].
F14 The old feature: Template Validation Record (78-80E) removed completely in 80K1 (code and tests) and its rules block
    in 80K2 [V126]; its Firestore data (`recorderTemplateValidations`, two signed development test records, V125) and
    its four index exemptions are KEPT, no longer readable in the app [V128, V140]. Effective on the live site at the
    final deploy of the series (not yet, V139). Old prompts / RESULTs stay in `docs/completed/` [V132].
F15 NOT built (write "not built yet", never as if it exists): the revalidation-due badge and impact class (ADR-018 D8,
    D10; planned Phase 81); the record -> certificate transfer check (ADR-018 D4); backup of templates / records /
    verifications in the in-app ZIP (V53). Evidence photos of an approved record can be deleted by an Admin [V16].
F16 Still true and kept in ADR-018: Tier 1 Platform Validation (D1 Tier 1, D9); the Calculation Trace still exists as a
    record feature (`src/modules/recorder/components/CalculationTraceModal.tsx`, `src/services/recordCalculationTrace.ts`,
    `src/modules/recorder/formula/trace.ts`) and source comments cite ADR-018 D2/D3; D7 (no gate: a template version
    may be used whether or not a Template Verification exists); D13 (Force grandfathered).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified) and RULE 9 (markdown in docs/)
  - docs/PHASE_80K3_PROMPT_DOCS.md — this file (its "Facts about the NEW system" are your content source)
  - docs/adr/ADR-018-recorder-template-validation.md — to annotate
  - docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md — to rewrite sections 4-8
  - docs/reference/DATA_MGMT_MODULE_GLOSSARY.md lines 205-279 only — to update
  - docs/reference/VALIDATION_EXECUTION_PLAN.md lines 1-10 only — for the banner
  - docs/adr/README.md — index
  - docs/adr/ADR-012-equipment-type-is-the-certificate-config.md lines 1-12 and docs/adr/ADR-019..021 line 1-4 —
    house style of an ADR header and the titles/status for the index
Do NOT read docs/PHASE_80K2_STATUS.md or anything in docs/completed/ except the one CLOSEOUT line cited in F12.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup. Expected: branch feature/trace-ui at f78d7d6;
`git status --short` 68 lines (the 80K1/80K2 work, the series files and this prompt). Two worktrees: the main folder
and C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b. Do not touch the second one.

## BASELINE — not run
This phase changes files in docs/ only. PROJECT_INSTRUCTION "Checks": vitest / tsc run only when a file outside docs/
changes; build only when source or config changes. None does. Say so in the RESULT.

## Task 1 — Gate (nothing else starts until it passes)
1a. md5 (Get-FileHash -Algorithm MD5) of the four files in the table above must equal the table. Record the md5 of
    docs/adr/README.md.
1b. Confirm every code anchor of F1, F5, F6, F8, F9, F10, F12, F16 by reading ONLY the cited lines. One line per anchor
    in the RESULT: anchor, what it says, matches yes/no. Any "no" -> STOP and report.
1c. Confirm docs/adr/ADR-022-*.md does not exist.

## Task 2 — New docs/adr/ADR-022-template-verification.md
Title "ADR-022: Template Verification — blind hand calculation on mock-up inputs, two people, formula confirmed
against the CP". Date 2026-11-25. "Status: Accepted". "Supersedes: ADR-018 D2 (as Tier 2 evidence), D5, D6, D11, D12
for Tier 2." Sections: Context (why the old Tier 2 was replaced: owner redesign 2026-11-16, report parked, V1-V20;
removal V126); Decision D1-D12 built from F1-F15 (one decision per heading; each ends with "Source:" and its V numbers
and code anchors); Consequences (positive / negative and accepted, incl. F8 two holders, F4 procedural blind entry,
F11 not covered, F15 photos deletable and not in backup); Open questions (F15 not-built items; ADR-018 open
questions 2-5 still open there); Revisit when. English, same register as ADR-018. Every sentence traceable to an F
item; nothing else.

## Task 3 — ADR-018 annotations (targeted edits, no rewrite of the existing text)
3a. Line 4 -> "Status: Accepted — **partly superseded by [ADR-022](ADR-022-template-verification.md)** (2026-11-25)".
    Under it one short paragraph: what is superseded (Tier 2 = Template Validation Record -> Template Verification) and
    what stands (F16).
3b. At the end of each of D1, D2, D5, D6, D8, D10, D11, D12, D13 add one block, marked
    "**Note 2026-11-25 (Phase 80K3):**", saying in 1-4 sentences whether it stands, is superseded (and by which ADR-022
    decision) or is not built (F15). D2: the trace stands as a record feature (F16), it is no longer the Tier 2
    evidence. D11: superseded by ADR-022; the old collection kept (F14); the 79D reset guard replaced (F12). D12:
    superseded for Tier 2 by two people (F8). D13: stands; Force not reset (F12).
3c. Open question 1 (independence): add a note that it is answered for Tier 2 by ADR-022 (F8).
Do not change D3, D4, D7, D9 text except where 3b adds a note (D4, D7, D9 get NO note unless a fact makes the text
false; if you think one does, STOP and report it rather than writing it).

## Task 4 — QMS draft
4a. Header :6 -> name both ADR-018 and ADR-022. Section 3 table: change ONLY the third-column pointers that point to
    subsections you renumber or rename (e.g. "Section 5.3 — the Calculation Trace"). Sections 1, 2, 5.1 and 9: no change.
4b. Rewrite sections 4, 5.2 onward, 6, 7 and 8 in plain language for an assessor, from F1-F15 only:
    4 Responsibility (preparer / approver, F8; the same person may not do both).
    5.2 Test data (F2, F3). 5.3 Hand calculation and evidence (F4, F5, F6). 5.4 Formula confirmation against the CP (F7).
    5.5 Signatures, approval and report (F9, F10). 5.6 Correction (F9). Optional one sentence: the Calculation Trace
    remains available on records to show the working (F16).
    6 Changes to a template: a new published version needs its own Template Verification; the automatic indicator and
    change classification are NOT built yet (F15); Reset is refused (F12). Where a procedural rule is not given by an
    F item, write "[To be decided by the laboratory: ...]" — never invent one.
    7 Records: Template Verification in the application, report HTML printed to PDF, photos in Storage, not in the
    in-app backup yet (F15).
    8 Known limitations and accepted risks: keep the table form; update rows 1-6 to stay true (row 1 becomes the
    two-person requirement and its consequence; row 3 says Force has no approved Template Verification
    "[as of 2026-11-25 — laboratory to confirm]"); add rows for F4 procedural blind entry, F11 printed text not checked,
    F15 not built items, photos deletable by Admin, verifications not in backup.
    The old terms "Template Validation Record" / "reference case" appear only in one history sentence.

## Task 5 — Glossary (lines 211-279 only)
5a. Rename the section "Validation (ADR-018, ADR-022)". Keep Calculation Trace, Provenance, Platform Validation Report.
    Add terms from F1-F11: Template Verification, Preparer, Approver, Mock-up Input Set, Step, Branch Outcome, Hand
    Value, Acceptance Criterion (F6), CP Confirmation, CP Code, Correction (of a Template Verification), Verification
    Report. Impact Class: add "planned (Phase 81), not built". Reported Value: say it is not checked by Template
    Verification (F11).
5b. Move Reference Case, Template Validation Record, Superseded Template Validation Record into a sub-list "Retired
    terms (removed 2026-11-25, 80K1; see ADR-022)", one line each; nothing else of them kept.
5c. Row :278: keep the point (a static check is not evidence of correct results) but stop it clashing: `verifyTemplate()`
    is a "static check", and "Template Verification" is the per-version hand-calculation verification. Add one row:
    "Template Validation Record" for the new record -> "Template Verification".

## Task 6 — Execution plan
6a. Insert at line 1 (before the title) a blockquote banner: "Historical (2026-08-25). Replaced by the template
    verification series 80F-80K; see [ADR-022](../adr/ADR-022-template-verification.md). Kept for the record." plus
    one blank line. Check: removing the inserted lines gives md5 9fbdfd87b8ff3a3c380e137327185af2.
6b. Record the md5 after 6a, then Move-Item docs\reference\VALIDATION_EXECUTION_PLAN.md docs\completed\ (no git mv,
    no staging). md5 after the move = before the move.

## Task 7 — ADR index (docs/adr/README.md)
Row 018 status -> "Accepted (partly superseded by 022)". Add rows 019, 020, 021 (title and status from each file's
lines 1-4, shortened like the other rows) and 022. Nothing else in the file.

## Task 8 — Final checks
    git status --short | Measure-Object -Line          (expected 76: 68 + ADR-022, README, ADR-018, QMS, glossary,
                                                         the plan deleted from reference/ and new in completed/, RESULT)
    git status --short -- . ":(exclude)docs"           (must be exactly what it was in pre-work)
    Select-String -Path docs\adr\*.md,docs\reference\*.md -Pattern "Template Validation Record" |
      Select-Object Path, LineNumber                   (each hit must be a history / retired / superseded note)
For every edited or new file: line count, md5, CR count (must be 0, LF only, like the originals), no BOM.
No vitest, tsc or build (no file outside docs/ changed; say so).

## Task 9 — Report
Write docs/PHASE_80K3_RESULT.md containing: pre-work output with HEAD; why no baseline / tests / build; Task 1
(md5 table, the anchor table, ADR-022 absent); for each task the list of edits (file:line before -> after, or the
new section headings); ADR-018 notes added (which decisions); md5 before / after for every file and the move check of
Task 6; Task 8 output; any F item you could not place, or any place where you wrote "[To be decided by the
laboratory]"; anything in this prompt you found wrong.

## Constraints
  - Touch ONLY: docs/adr/ADR-022-template-verification.md (new), docs/adr/ADR-018-recorder-template-validation.md,
    docs/adr/README.md, docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md, docs/reference/DATA_MGMT_MODULE_GLOSSARY.md,
    docs/reference/VALIDATION_EXECUTION_PLAN.md (banner + move), docs/PHASE_80K3_RESULT.md (new). Anything else, stop
    and ask.
  - No change to any file outside docs/ (source comments that cite ADR-018 stay as they are).
  - Do not edit docs/completed/ (except receiving the moved plan), the STATUS file, PROJECT_INSTRUCTION.md, CLAUDE.md.
  - Delete nothing. No git add / commit / stash / mv. No deploy.
  - Targeted edits in existing files; do not reflow or rewrap text you are not changing. Keep LF line endings.
  - Write only what an F item or an existing line supports. No new procedure, no new numbers, no claims about the live
    database. If a sentence needs a fact you do not have, write the "[To be decided by the laboratory: ...]" marker.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it. Assume this prompt contains an error
    and find it.
```

## Done when
1. Planner VERIFY passes: the RESULT shows the gate, the anchor table all "yes", the md5 / move checks, Task 8 output
   with only docs/ changed, and every "Template Validation Record" hit is a history / retired note.
2. Owner reads `docs/adr/ADR-022-template-verification.md` and sections 4-8 of
   `docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md` (open them in VS Code: File -> Open File, or right-click -> Open
   with Notepad) and says the process is described the way the lab works. Any "[To be decided by the laboratory]"
   marker is listed for him.
3. Planner updates the Project copy of `docs/reference/DATA_MGMT_MODULE_GLOSSARY.md` to the new file.
No deploy (V143: docs only). No commit (owner's choice, as before).
