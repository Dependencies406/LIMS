# Phase 81A — Template impact class: version diff + revalidation state (pure code)

## Model and effort
**Claude Opus 5.5 · Effort: High**
Pure code over settled types, but the failure mode is silent: a change classified too low makes the list page
(81B) say "the earlier verification still applies" when it does not. The hard part is the rule table: every
field of a Recorder Template must have exactly one class, and anything not in the table must fall to the highest
class. Stop the session (do not work around it) if Task 1 finds a field the table does not name, finds that a
section or column `order` can change a calculated value, or finds that `numberFormat` feeds a calculation.

## Context for a fresh session
Governing documents: `docs/adr/ADR-018-recorder-template-validation.md` D8 (:200-215) and D10 (:227-243);
`docs/adr/ADR-022-template-verification.md` D1 (:44-55), D12 (:207-225), open question 1 (:256).
Owner rulings V153-V156 and the agreed class table: `docs/PHASE_80K4_STATUS.md`, section "Owner rulings for 81".
Previous code phase with a full-suite run: `docs/completed/PHASE_80K2_RESULT.md` (final 313 files / 5650 tests,
0 failed, tsc 0, :178-182). `docs/completed/PHASE_80K4_RESULT.md` ran one test file only (:62), so the baseline
is REQUIRED this time.

Verified facts (planner, read on the owner's PC at f78d7d6):
- `RecorderTemplate` `src/types/index.ts:1178`; nested types `NumberFormat` :605, `CustomFunction` :612,
  `RecordColumn` :620, `RecordSection` :976, `SummaryField` :985, `ReportBlockColumn` :1019, `ReportBlock` :1052,
  `RecordNumberFormat` :1078, `RecordInputField` :1093, `EnvironmentRoundSetting` :1110, `TemplateDirection` :1127,
  `DirectionInputField` :1146, `RecordStandardSetting` :1158.
- A published version snapshot is read through `documentToTemplate` (`src/services/recorderTemplateService.ts:123`):
  optional arrays become `[]` (:142-158), `recordStandards` stays absent when absent (:159-160), `description` is
  `undefined` when empty (:128), dates are `Date` objects (:163-164). Snapshots cannot be updated
  (`firestore.rules:346`).
- A Template Verification keeps `snapshotJson = JSON.stringify(template)` (`src/services/templateVerification/
  verificationRecord.ts:195`; type `src/types/templateVerification.ts:62`). After `JSON.parse` its dates are ISO
  strings and `undefined` keys are gone. Record fields used here: `version` :56, `correctionNo` :57, `status` :60
  (`TemplateVerificationStatus` :31 = 'draft' | 'prepared' | 'approved').
- Formula evaluation order comes from a topological sort of the dependency graph (`src/modules/recorder/formula/
  validator.ts:8`, :944, :967). UNVERIFIED that section / column `order` can never change a calculated value:
  Task 1 must confirm.
- `numberFormat` does not appear anywhere under `src/modules/recorder/formula/`; `recordingGridDocument.ts:719`
  says the grid rounds at display time. UNVERIFIED that no calculation reads a rounded value: Task 1 must confirm.
- Fixtures (as Phase 80F used them): `src/services/__tests__/fixtures/forceIso7500Rev3Template.ts`
  (`FORCE_REV3_TEMPLATE` :123), `crossheadE2309Rev2Template.ts` (`CROSSHEAD_REV2_TEMPLATE` :72),
  `crossheadE2658CertificateTemplate.ts` (`CROSSHEAD_SPEED_CERT_TEMPLATE` :115).

The problem: when a Recorder Template is published again, nothing tells the lab what changed since its last
approved Template Verification, or whether that verification still applies (ADR-018 D8, D10 not built). This phase
builds only the pure engine; the list page (81B) and the documents (81C) come later.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_81A_PROMPT_TEMPLATE_IMPACT.md — this file
  - src/types/index.ts :605-735 and :976-1261 — every field the rule table must cover
  - src/types/templateVerification.ts :31 and :52-62 — the record fields used
  - src/modules/recorder/formula/validator.ts :860-990 — Task 1b only
  - src/services/recordingGridDocument.ts :700-760 — Task 1c only
Do NOT read other files, do NOT survey the codebase, do NOT read docs/PHASE_80K4_STATUS.md.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected branch:
feature/trace-ui at f78d7d6; `git status --short` 82 lines (81 + this prompt file). Worktrees: the main folder and
C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b. Do not touch the worktree.

## BASELINE — REQUIRED (the previous phase did not run the full suite)
    npx vitest run --reporter=dot
    npx tsc --noEmit
Record test files / tests / failed and both exit codes. Last full run (80K2): 313 / 5650, 0 failed.
Known flaky tests (each passed when run alone): phase79dCorrections 3c, phase80dPlatformValidationField,
phase77WorkEntryPage (two tests), and others listed as flaky in earlier RESULTs. If the baseline fails, run each
failing file alone once, report both, and continue only if they pass alone.

## Task 1 — Gate: the rule table is complete and sound. Nothing else starts until this passes.
a. Field inventory. List every property of RecorderTemplate and of the 13 nested types named in the Context,
   as declared in src/types/index.ts, in a table: type, property, the rule row of Task 2 that covers it.
   If ANY declared property is not covered by a row of Task 2 → STOP and report it. Do not choose a class.
b. Order. From validator.ts, state with anchors how the evaluation order is built and whether a section's or a
   column's `order` value (or its position in the array) can change any calculated value. If it can → STOP.
c. Decimals. From recordingGridDocument.ts :700-760 and a search for `numberFormat` restricted to
   src/modules/recorder/formula and src/services/recorderTemplateMockup.ts, state whether any calculation reads a
   value rounded by `numberFormat`. If one does → STOP.
Put the three answers in the RESULT (section "Gate").

## Task 2 — New file src/services/templateVerification/templateImpact.ts
Pure TypeScript. Imports: types only (`RecorderTemplate` and nested types from '../../types',
`TemplateVerificationStatus` from '../../types/templateVerification'). No Firebase, React, Date.now, Math.random,
Intl, toLocale*. Must not mutate its inputs.

Exports:

    export type ImpactClass = 'cosmetic' | 'structural' | 'computational';
    export interface TemplateChange {
      path: string;        // e.g. "name", "sections[load].columns[F_i].expression", "customFunctions[myFn]",
                           // "environmentRounds[0].requiredWhen"
      before: unknown;     // undefined when added
      after: unknown;      // undefined when removed
      impact: ImpactClass;
      rule: string;        // short English reason, e.g. "formula expression", "label", "unknown field"
    }
    export interface TemplateDiff { impact: ImpactClass | 'none'; changes: TemplateChange[] }
    export function diffTemplates(verified: unknown, current: unknown): TemplateDiff;

    export interface VerificationRecordSummary {
      version: number; correctionNo: number; status: TemplateVerificationStatus; snapshotJson: string;
    }
    export type RevalidationState =
      | { kind: 'neverVerified' }
      | { kind: 'verified'; verifiedVersion: number; verifiedCorrectionNo: number }
      | { kind: 'covered' | 'recommended' | 'required';
          verifiedVersion: number; verifiedCorrectionNo: number; diff: TemplateDiff };
    export function revalidationState(
      latestVersion: number, latestSnapshot: RecorderTemplate, records: VerificationRecordSummary[],
    ): RevalidationState;

Comparison semantics (diffTemplates):
  - Deep equality that ignores object key order; array order counts; a key whose value is undefined equals an
    absent key; no type coercion (5 is not "5"). An absent array is NOT equal to [] (e.g. recordStandards).
  - Lists matched by key: sections, columns, summaryFields, reportBlocks, report block columns, recordInputs,
    directions, directionInputs, recordStandards by `id`; customFunctions by `name`; environmentRounds by index.
    A list with a duplicate key on either side → ONE change for the whole list, class computational, rule
    "duplicate id". All other arrays (choices, unitChoices, equipmentTypeIds, standardCategories, params,
    requiredWhen, categories, parts) are compared as one value.
  - Added / removed list item → one change for the item (before or after undefined). A removed or added section or
    report block ALSO yields one change per column inside it, classed by the column rule.
  - Deterministic order: top-level keys in the order of the table below; inside a list, items in `current`'s order,
    then items only in `verified` in `verified`'s order; inside an item, keys in table order, then unknown keys
    sorted by name.
  - impact = 'none' when there is no change, else the highest class present (computational > structural >
    cosmetic).

Rule table (owner-agreed, V153 / chat 2026-11-26; "added/removed" means the item appears on one side only):
  Top level
    ignored (never a change): id, status, version, createdAt, updatedAt, createdBy, updatedBy
    cosmetic: name, description, recordNumberFormat (whole object, any sub-key)
    structural: equipmentTypeId, equipmentTypeIds, roundCount, defaultRowCount, allowRowAdd, standardCategories
  sections (by id): label → cosmetic; order → structural; added/removed → structural
    columns (by id): label, numberFormat, partOfWork → cosmetic; order, choices → structural;
      type → computational if either side is 'formula', else structural;
      expression, preInput, unitMode, unit, unitChoices, unitSourceColumn, conversionEnabled,
      conversionSourceUnit → computational;
      added/removed → computational if the item's type is 'formula', else structural
  summaryFields (by id): label, numberFormat, warning → cosmetic; type, expression → computational;
    added/removed → computational
  customFunctions (by name): params, expression → computational; added/removed → computational
  reportBlocks (by id): label, text → cosmetic; order, kind, defaultRowCount → structural; added/removed → structural
    columns (by id): label, numberFormat → cosmetic; order, choices → structural;
      type → computational if either side is 'formula', else structural; expression, preInput → computational;
      added/removed → computational if the item's type is 'formula', else structural
  recordInputs (by id): label → cosmetic; type, mustBeTicked → structural; added/removed → structural
  environmentRounds (by index): label → cosmetic; requiredWhen → structural; added/removed → structural
  directions (by id): label → cosmetic; enabledBy → structural; added/removed → structural
  directionInputs (by id): label → cosmetic; added/removed → structural
  recordStandards (whole field absent vs present → structural; items by id): label → cosmetic;
    categories → structural; added/removed → structural
  ANY key not named above, at any level → computational, rule "unknown field".
  `id` inside a list item is the match key (a changed id is a removal plus an addition).

revalidationState:
  - approved = records with status 'approved'. None → { kind: 'neverVerified' } (drafts and prepared never count).
  - If an approved record has version === latestVersion → 'verified' with that version and its highest approved
    correctionNo.
  - Otherwise take the newest approved record (highest version, then highest correctionNo), JSON.parse its
    snapshotJson (on failure throw an Error whose message names that version and correctionNo), and
    diff = diffTemplates(parsed, latestSnapshot). kind: 'none' or 'cosmetic' → 'covered'; 'structural' →
    'recommended'; 'computational' → 'required'.

## Task 3 — New test file src/services/__tests__/phase81aTemplateImpact.test.ts
Vitest, no Firebase. Use the three fixtures; build variants with structuredClone. At least:
  a. each fixture vs its own clone → impact 'none', 0 changes;
  b. each fixture vs JSON.parse(JSON.stringify(fixture)) → 'none' (dates and undefined keys ignored);
  c. key order of a nested object reversed → 'none';
  d. ONE test per rule-table row and per property named in it (it.each is fine): change that one property →
     exactly one change with the expected path, before, after, impact and rule. Where a fixture lacks a list
     (e.g. directions), add the same item to both sides first;
  e. added / removed: formula column → computational; number column → structural; summary field, custom function →
     computational; a section holding a formula column → the section change (structural) plus the column change
     (computational), impact computational;
  f. column type number → text structural; number → formula computational;
  g. unknown key at top level and inside a column → computational, rule "unknown field";
  h. duplicate column id on one side → one change, computational, rule "duplicate id";
  i. absent recordStandards vs [] → one structural change;
  j. overall impact is the highest class present;
  k. revalidationState: no records; only draft / prepared → neverVerified; approved for the latest version →
     verified; approved v2 vs latest v3 identical → covered (diff 'none'); cosmetic → covered; structural →
     recommended; computational → required; v2 approved c1 and c2 with different snapshots → c2 is used;
     invalid snapshotJson → throws, message names the version;
  l. inputs are not mutated (JSON of each input equal before and after).
No .skip, no .only.

## Task 4 — Final checks
    npx vitest run --reporter=dot      (whole suite — always)
    npx tsc --noEmit                   (always)
    npm run build                      NOT required — both files are new and nothing in the app imports them.
Read only each run's summary: test files / tests / failed, and the exit code. If anything fails, list the failing
files, run each alone once, and report both results. Do not change them.

## Task 5 — Report: write docs/PHASE_81A_RESULT.md containing
  1. Pre-work output with HEAD, worktrees, node processes (full paths), `git status --short` line count.
  2. Baseline counts and exit codes (and any file run alone).
  3. Gate: the field inventory table (Task 1a), the order answer (1b) and the decimals answer (1c), with anchors.
  4. Files created: path, lines, bytes, LF only (yes/no).
  5. The exported API as written (signatures only).
  6. Test list: number of `it(` / it.each rows per group a-l.
  7. Final counts and exit codes; build not run (reason).
  8. Choices you made that this prompt did not decide, and anything in this prompt you found wrong.

## Constraints
  - Touch ONLY the two new files and the RESULT. Anything else, stop and ask.
  - Do NOT modify existing tests or fixtures. If you think you must, stop and explain.
  - Do NOT add dependencies.
  - Do NOT import the new file from any app code (that is 81B). No Firestore, no rules, no deploy, no commit.
  - Do NOT change the rule table. A property you think is misclassified goes in RESULT section 8; the code
    follows the table.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_81A_RESULT.md` exists and the planner VERIFY passes: the gate shows every declared property covered,
   `order` and `numberFormat` cannot change a calculated value, only the two new files changed, the final run has
   0 failed (or only known flaky tests that pass alone) and tsc exits 0.
2. Nothing to check on screen in this phase (no screen change), and no deploy (V143).
