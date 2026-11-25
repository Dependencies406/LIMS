# Phase 80H — Storage of the template verification (Firestore, no screen, no files)

## Model and effort
**Claude Opus 5.5 · Effort: Max**
New data model, a new Firestore service and new security rules for records that ISO/IEC 17025 evidence will rest on,
plus two small edits to existing files with callers (permissions). Every failure here is silent: a plan that is not the
one the user calculated, a hand value that can be overwritten, a rule that lets a signed record change. Task 1 is a gate
(pure code): the stored record must give back, byte for byte, the plan 80G2 builds. STOP, do not work around, if:
`buildSamplePlan` reads any `CoverageReport` field other than `templateId`, `templateVersion`, `seed` and `sets[].set`;
the plan rebuilt from the stored sets differs from the 80G2 plan; a range set does not survive a JSON round trip; an
existing test fails because of the permission edits; or a fact in this prompt is wrong.

## Context for a fresh session
Governing: `docs/PHASE_80D_STATUS.md`, sections "Owner rulings for 80H" (V47-V55 and the five agreed statements),
"V4 draft — owner review round 1" (V43 two signatures, V46 acceptance criterion), "Owner rulings for the verification
process redesign" (V5, V7, V11, V14, V18), "Owner rulings for 80G2" (V31-V33). ADR-018 D11 (storage pattern, corrections
`_c${n}`). Accepted report draft: `docs/V4_REPORT_DRAFT_FORCE_REV3.html` (what the report shows = what must be stored).
Previous RESULT: `docs/completed/PHASE_80G2_RESULT.md` (final 302 test files / 5416 tests, 0 failed, exit 0 on run 2;
tsc exit 0; HEAD 4cf4cb4).

Verified facts (planner, 2026-11-18, owner's PC, read only):
- `buildSamplePlan(template, report)` `samplePlan.ts:671` -> `runSamplePlan` :639; reads `report.templateId` (:487),
  `report.sets[].set` (:492, :659-660), `report.templateId`, `report.templateVersion`, `report.seed` (:656-658) — found
  by grep of non-comment lines; whether it reads anything else is unverified: Claude Code must confirm (Task 1a).
- `generateMockupSets(template, ranges, options?)` `mockupGenerator.ts:1523`; refuses ranges of another template
  (:1250); `CoverageReport` :100-112 (`sets: {set, newKeys}[]`, `covered`, `notFound`, `totalOutcomes`, `seed`).
- `MockInputSet` `mockupInputSet.ts:49` (`MockDirectionInput` :41). `TemplateRanges` `mockupRanges.ts:226` (rule types
  from about :150). The three approved range sets are TEST data: `src/services/__tests__/fixtures/templateVerificationRanges.ts`
  `FORCE_RANGES` :271, `E2309_RANGES` :353, `E2658_RANGES` :443 (484 lines; helper functions such as `forceReading`
  :216 return plain objects as far as read; whether every value is JSON-safe is unverified — Task 1b).
- `buildCalculationInventory(template)` `calculationInventory.ts:131`; `InventoryItem` :52-75 (`kind` 'function' |
  'summary' | 'column', `key` = column key, summary key or function name, `numberFormat` from the template, null for a
  function).
- Measured (planner script outside the repo, Node 22 + tsx): plan JSON Force 73,175 bytes, E2309 51,953, E2658 36,882;
  CoverageReport 17,750 / 10,640 / 7,005; template 23,189 / 13,268 / 12,577. `documentBytes` and
  `MAX_DOSSIER_DOCUMENT_BYTES` = 900,000 `validationDossierBuild.ts:51`, :64.
- `recorderTemplateService.getVersion(templateId, version)` `recorderTemplateService.ts:878` -> `RecorderTemplateVersion`
  `src/types/index.ts:1269` (`snapshot: RecorderTemplate`). `DigitalSignature` `src/types/index.ts:191`.
- Permissions: `PermissionAction` `src/types/index.ts:3` (recorderTemplates line :19); `ALL_PERMISSIONS`
  `src/services/roleService.ts:23` (Recorder Templates entries :99-101); Standard user default excludes by prefix
  :128-132. Pinned by `roleDefaultsPhase36.test.ts:43-45` (Standard user totals 34), :47-57 (excluded = ALL - 34), :66
  (admin = ALL), and `permissionCallSites.test.ts:97` (every `usePermission()` string is in ALL_PERMISSIONS). So two new
  actions excluded from the Standard user leave these tests passing (planner reading; the run decides).
- `firestore.rules`: fails-closed permission helper pattern `callerHasPermission` :62-66 (also :478-482); the
  `recorderTemplateValidations` block :388-445 (pattern for ids, getAfter/get on the parent); `affectedKeys().hasOnly`
  used at :526. No rules test harness exists in the repo (`package.json` has no rules-unit-testing).
- Existing service pattern: `validationDossierService.ts` header :1-41 (transactions, all reads first, dates), and test
  fake `phase79aDossierStorage.test.ts:10-50` (shared `./fakeFirestore`, refuses reads after writes and undefined values).
- The ZIP backup exports only `jobs` (`driveBackupService.ts:154`): nothing here goes into it (V53).

The problem: nothing in the app can hold a verification of the new process. The accepted report needs, stored and
frozen: the template snapshot, the ranges and seed, the generated and the (possibly edited) locked sets with who / when,
the plan, the acceptance criterion fixed before any result, every hand value in step order with corrections, a CP
confirmation per formula (clause, decimals, function description), the calculator, the Platform Validation Report, two
signatures by different people and the conclusion.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_80H_PROMPT_VERIFICATION_STORAGE.md — this file (the data model and the rules list are in it)
  - docs/PHASE_80D_STATUS.md, sections "Owner rulings for 80H" and "V4 draft — owner review round 1" only
  - src/services/templateVerification/samplePlan.ts:80-140, :480-525, :635-673 — plan types and what it reads
  - src/services/templateVerification/mockupGenerator.ts:96-130, :1245-1255, :1495-1525 — report, ranges check
  - src/services/templateVerification/mockupInputSet.ts:41-62 — set shape
  - src/services/templateVerification/mockupRanges.ts:140-260 — ranges types
  - src/services/templateVerification/calculationInventory.ts:30-100 — inventory items
  - src/services/__tests__/fixtures/templateVerificationRanges.ts (whole file) — the ranges to copy
  - src/services/validationDossierService.ts:1-110, :197-260, :606-668 — Firestore patterns to follow
  - src/services/validationDossierBuild.ts:40-70 — documentBytes, size limit
  - src/services/__tests__/phase79aDossierStorage.test.ts:1-60 — the Firestore fake for tests
  - src/types/index.ts:1-30, :185-205, :1265-1280 — permissions, signature, version types
  - src/services/roleService.ts:20-30, :95-135 — where the two permissions go
  - firestore.rules:50-70, :360-447 — helper and block patterns, insertion point
Do not read other files to "get context". If you need one, say which and why in the RESULT.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected:
feature/trace-ui at 4cf4cb4; `git status --short` 165 lines (164 at planner count 2026-11-18 + this prompt file); the
main folder and .claude/worktrees/phase-75-email-code-login-5aad3b (do not touch it).

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_80G2_RESULT.md — final 302 files / 5416 tests, 0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_80G2_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD is 4cf4cb4 AND the list holds no app file: do NOT run the suite now; say so and show the list. Otherwise run
npx vitest run --reporter=dot and npx tsc --noEmit once and record them as the baseline.

## THE DATA MODEL (create exactly this; a name may change only with the reason in the RESULT)
Collection `templateVerifications`, document id `${templateId}_v${version}` (correctionNo 1) or
`${templateId}_v${version}_c${n}` (n >= 2, a correction of the newest APPROVED record of that version; one open draft
per version at a time). Stored like the dossier: everything computed is JSON TEXT; dates are Timestamps in Firestore,
Date in code; a missing or unreadable date is an error.

    // src/types/templateVerification.ts
    export type TemplateVerificationStatus = 'draft' | 'prepared' | 'approved';
    export interface VerificationSignature extends DigitalSignature { signedByUid: string; }
    export interface SetEdit { setId: string; path: string; originalJson: string; valueJson: string;
                               editedBy: string; editedAt: Date; }   // client time (Timestamp.now()): arrays cannot hold serverTimestamp
    export interface TemplateVerification {
      id: string; templateId: string; templateName: string; version: number;
      correctionNo: number; supersedes: string | null; correctionReason: string | null;
      status: TemplateVerificationStatus;
      snapshotJson: string;            // RecorderTemplateVersion.snapshot
      rangesJson: string;              // the TemplateRanges used (V50: the record keeps its own copy)
      seed: number;
      generatedReportJson: string;     // CoverageReport as generated
      acceptanceCriterionJson: string; // ACCEPTANCE_CRITERION, written at creation, never changed (V46)
      setsJson: string;                // MockInputSet[]: the generated sets, then the edited ones
      setEdits: SetEdit[];
      setsLockedAt: Date | null; setsLockedBy: string | null;
      planJson: string | null;         // SamplePlan, built at lock from the locked sets
      sampleConfirmedAt: Date | null; sampleConfirmedBy: string | null;
      calculatorUsed: string | null;
      platformValidationReport: string | null;
      preparedSignature: VerificationSignature | null;
      approvedSignature: VerificationSignature | null;
      conclusionJson: string | null;   // VerificationConclusion, written at approval
      createdAt: Date; createdBy: string; updatedAt: Date; updatedBy: string;
    }
    export const ACCEPTANCE_CRITERION = { relativeLimit: 1e-8, zeroHandAbsoluteLimit: 1e-8,
      text: 'identical', calculatorMinDigits: 10 } as const;
    export interface HandEntry {        // templateVerifications/{id}/entries/{entryId}, entryId = `s${stepNo}_${n}`
      id: string; stepNo: number; n: number; kind: 'entry' | 'correction';
      valueText: string;                // exactly as typed: no surrounding spaces, 1-64 characters
      correctsEntryId: string | null;   // `s${stepNo}_${n-1}` for a correction
      reason: string | null;            // required for a correction
      enteredBy: string; enteredAt: Date;   // serverTimestamp
    }
    export interface CpConfirmation {   // templateVerifications/{id}/cpConfirmations/{id}, id = `${itemKey}_${n}`
      id: string; itemKey: string; n: number;
      conforms: boolean;                // the formula (and its template decimals) is correct per the CP
      cpClause: string;                 // required (V41)
      numberFormatJson: string;         // the inventory item's numberFormat, copied by the service ('null' if none)
      description: string | null;       // required for a function (V51), null otherwise
      note: string | null;
      reason: string | null;            // required when n >= 2 (replaces the earlier confirmation of the item)
      confirmedBy: string; confirmedAt: Date;   // serverTimestamp
    }
    export interface VerificationConclusion {
      stepsTotal: number; stepsDisagree: number[];      // stepNos whose latest value disagrees
      itemsTotal: number; itemsNotConforming: string[]; // itemKeys whose latest confirmation has conforms false
      allAgree: boolean;                                // both lists empty (V54: "all steps agree" / "do not agree")
    }
Ranges: collection `templateVerificationRanges`, document id = templateId:
`{ templateId, rangesJson, updatedAt (serverTimestamp), updatedBy }`.

The latest entry of a step (highest n) is its value; the latest confirmation of an item is its confirmation.

## Task 1 — The gate: pure record logic. Nothing else starts until this passes.
Create src/services/templateVerification/verificationRecord.ts (pure: no Firebase, no React, no dates except those
passed in, no Math.random):
  - assertJsonSafe(value, what): every number finite, only string / number / boolean / null / array / plain object;
    JSON.parse(JSON.stringify(value)) deep-equals value (treat -0 as 0). Throws naming the path.
  - buildDraftContent(template, ranges): runs generateMockupSets; refuses (throws, listing the keys) when
    report.notFound is not empty (V18); returns { snapshotJson, rangesJson, seed, generatedReportJson,
    acceptanceCriterionJson, setsJson } after assertJsonSafe on template, ranges, report.
  - diffSets(generated, edited): one { setId, path, originalJson, valueJson } per changed leaf (path like
    `directions.T.rows.0.M_U1`); refuses a different set list (ids / order) or a changed set shape.
  - planFromSets(template, sets, generatedReport): builds a CoverageReport with the generated report's templateId,
    templateVersion, seed and these sets (newKeys [], covered / notFound / totalOutcomes copied), calls buildSamplePlan,
    refuses a plan with a step whose appValue is not a finite number or a string, assertJsonSafe, returns the plan.
  - compareHandValue(valueText, appValue): appValue string -> agree iff valueText === appValue. appValue finite number ->
    valueText must match /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/ (else disagree, reason 'not a number'); hand = Number;
    hand === 0 -> agree iff |app| <= 1e-8; else relativeDifference = |app - hand| / |hand|, agree iff <= 1e-8.
    Returns { agree, relativeDifference: number | null, reason: string | null }. Any other appValue type: throw.
  - latestEntries(entries), latestConfirmations(confirmations), conclusionOf(plan, entries, confirmations, inventory).
Tests (src/services/__tests__/phase80hVerificationRecord.test.ts), the three fixtures with their ranges:
  1a. Read samplePlan.ts and state in the RESULT every CoverageReport field it reads (with lines). If any beyond
      templateId, templateVersion, seed and sets[].set: STOP.
  1b. assertJsonSafe passes on the three range sets, templates and reports.
  1c. For each fixture: content = buildDraftContent; plan = planFromSets(template, JSON.parse(setsJson),
      JSON.parse(generatedReportJson)); JSON.stringify(plan) === JSON.stringify(buildSamplePlan(template,
      generateMockupSets(template, ranges))) — byte for byte; steps 103 / 77 / 60.
  1d. documentBytes of a whole TemplateVerification object (content + plan, all other fields filled, a SetEdit list of
      10) < 900,000 for each fixture; record the bytes.
  1e. diffSets: unchanged -> []; one Force value changed -> exactly that path; planFromSets on a set edit that removes
      a branch outcome refuses (choose one and name it); one that keeps coverage gives a plan.
  1f. compareHandValue on Force plan values (80G2 RESULT §5.5): step 19 app 5.399999999999999 hand '5.4' agree;
      step 54 app -0.0011114999999999999 hand '-0.0011115' agree; step 31 app 0 hand '0' agree; app 0 hand '0.000001'
      disagree; app 1 hand '1.000000005' agree, hand '1.00000002' disagree; app 'N/A' hand 'N/A' agree, 'n/a' disagree;
      app number hand '-' disagree 'not a number'; '1e-3' accepted as a number. For every plan step of the three
      fixtures: compareHandValue(text of appValue, appValue) agrees (text = the string itself, or String(number)).
  1g. conclusionOf: all agree + all conform -> allAgree true; one step disagree -> listed; one item not conforming ->
      listed; a step with no entry or an item with no confirmation -> throws.
If 1a-1d fail: STOP and report.

## Task 2 — Types, permissions and default ranges
  a. src/types/templateVerification.ts as the data model above.
  b. src/types/index.ts: add 'templateVerification.prepare' | 'templateVerification.approve' to PermissionAction.
  c. src/services/roleService.ts: two ALL_PERMISSIONS entries, category 'Template Verification', descriptions
     'Prepare a template verification: lock test data, enter hand calculations, sign as preparer' and 'Confirm
     formulas against the calibration procedure and approve a template verification'; in standardUser add
     `if (action.startsWith('templateVerification.')) return false;` beside :132. Nothing else changes.
  d. src/services/templateVerification/defaultRanges.ts: the three approved range sets copied from the fixture (with the
     helpers and constants they need, comments kept), exported as
     DEFAULT_TEMPLATE_RANGES: ReadonlyArray<{ label: string; ranges: TemplateRanges }> with labels
     'Force ISO 7500-1 Rev.3', 'Crosshead Displacement ASTM E2309 Rev.2', 'Crosshead Speed ASTM E2658'.
     Production imports only (no __tests__). Test: each deep-equals FORCE_RANGES / E2309_RANGES / E2658_RANGES.
     The fixture file is NOT changed.

## Task 3 — The service: src/services/templateVerificationService.ts
Every write one runTransaction, all reads first; every function refuses BEFORE writing (rules are the last line, not the
only one); refusals name the record and the reason. Functions (uid = caller):
  - getRanges(templateId); saveRanges(templateId, ranges, uid): ranges.templateId must equal templateId; assertJsonSafe.
  - createDraft(templateId, version, uid): version from recorderTemplateService.getVersion; ranges from
    templateVerificationRanges (refuse if none); refuse if `${templateId}_v${version}` exists; buildDraftContent.
  - createCorrection(templateId, version, reason, uid): reason not blank; supersedes = the newest approved record of
    the version; refuse if a draft or prepared record of that version exists; content built afresh as createDraft
    (whether a correction should copy entries / confirmations is NOT decided: do not copy).
  - saveSets(id, sets, uid): draft, not locked; setEdits = diffSets(generated, sets), keeping an earlier SetEdit (its
    editedBy / editedAt) when its path and valueJson are unchanged.
  - lockSets(id, uid): draft, not locked; planJson = planFromSets(...); setsLockedAt serverTimestamp, setsLockedBy uid.
  - confirmSample(id, uid): draft, locked, not yet confirmed.
  - setCalculator / setPlatformValidationReport / setCorrectionReason (id, text, uid): draft; text trimmed not blank,
    at most 300 characters.
  - submitEntry(id, stepNo, valueText, uid): draft, locked, sample confirmed; 1 <= stepNo <= steps; `s${stepNo}_1` does
    not exist; stepNo 1 or `s${stepNo-1}_1` exists (step order, V7); valueText rule of the model.
  - submitCorrection(id, stepNo, valueText, reason, uid): draft; the step has an entry; n = latest + 1; reason not blank.
  - confirmFormula(id, itemKey, { conforms, cpClause, description, note, reason }, uid): draft or prepared; itemKey in
    the snapshot's inventory; numberFormatJson from the inventory item; description required for a function, else
    must be null; n = latest + 1, reason required when n >= 2.
  - signPrepared(id, signature, uid): draft; sample confirmed; every step 1..n has an entry; calculatorUsed and
    platformValidationReport set; signature.signedByUid === uid.
  - approve(id, signature, uid): prepared; uid !== preparedSignature.signedByUid (V49); uid entered no hand entry;
    every inventory item has a latest confirmation, and every latest confirmation has confirmedBy === uid (V43: the
    approver confirms the formulas); conclusionJson = conclusionOf(...); entries and confirmations read by id inside
    the transaction.
  - deleteDraft(id, uid): status draft (V55: allowed with entries); deletes every entry, confirmation and the record in
    one transaction; refuses if that is over 500 writes (Firestore's limit), writing nothing.
  - get(id), listForTemplate(templateId), getEntries(id), getConfirmations(id).
Size: refuse any record write whose documentBytes > MAX_DOSSIER_DOCUMENT_BYTES (import it; do not copy the number).

## Task 4 — firestore.rules: two new match blocks, inserted after the recorderTemplateValidations block (:445).
No existing line changes. Each block defines its own fails-closed callerHasPermission (copy of :62-66).
`prepare` = callerHasPermission('templateVerification.prepare'), `approve` = ...('templateVerification.approve').
  FR1  templateVerifications/{verificationId}: read if signed in.
  FR2  create: prepare; status 'draft'; preparedSignature, approvedSignature, setsLockedAt, setsLockedBy, planJson,
       sampleConfirmedAt, sampleConfirmedBy, conclusionJson all null; createdBy == updatedBy == uid; EITHER first
       (correctionNo 1, supersedes null, id == templateId + '_v' + string(version)) OR correction (correctionNo int
       >= 2, id == ... + '_c' + string(correctionNo), supersedes a string naming a record with status 'approved', the
       same templateId and version, correctionReason a non-empty string).
  FR3  update in draft: prepare; updatedBy == uid; never changed: templateId, templateName, version, correctionNo,
       supersedes, createdAt, createdBy, snapshotJson, rangesJson, seed, generatedReportJson, acceptanceCriterionJson,
       approvedSignature, conclusionJson. While resource.setsLockedAt == null: affectedKeys only setsJson, setEdits,
       calculatorUsed, platformValidationReport, correctionReason, updatedAt, updatedBy, and the lock (setsLockedAt ==
       request.time, setsLockedBy == uid, planJson a string, all three together). Once locked: setsJson, setEdits,
       setsLockedAt, setsLockedBy, planJson unchanged; sampleConfirmedAt / By may be set once from null (== request.time,
       == uid); calculatorUsed, platformValidationReport, correctionReason may change; status may become 'prepared'
       only with preparedSignature.signedByUid == uid, sampleConfirmedAt not null, calculatorUsed and
       platformValidationReport non-empty strings.
  FR4  update prepared -> approved: approve; affectedKeys only status, approvedSignature, conclusionJson, updatedAt,
       updatedBy; approvedSignature.signedByUid == uid; uid != resource.data.preparedSignature.signedByUid;
       conclusionJson a string; updatedBy == uid.
  FR5  no other update (a prepared record otherwise, an approved record ever).
  FR6  delete: prepare and resource status 'draft'.
  FR7  entries/{entryId}: read if signed in. create: prepare; parent status 'draft', setsLockedAt and sampleConfirmedAt
       not null; enteredBy == uid; enteredAt == request.time; entryId == 's' + string(stepNo) + '_' + string(n);
       kind 'entry' with n == 1, correctsEntryId and reason null; or kind 'correction' with n >= 2, reason a
       non-empty string, correctsEntryId == 's' + string(stepNo) + '_' + string(n - 1) and that entry exists.
       update: never. delete: prepare, !existsAfter(parent) and get(parent) status 'draft' (only with the record).
  FR8  cpConfirmations/{confirmationId}: read if signed in. create: approve; parent status 'draft' or 'prepared';
       confirmedBy == uid; confirmedAt == request.time; confirmationId == itemKey + '_' + string(n); conforms a bool;
       cpClause a non-empty string; n == 1 with reason null, or n >= 2 with reason a non-empty string and
       itemKey + '_' + string(n - 1) existing. update: never. delete: as FR7.
  FR9  templateVerificationRanges/{templateId}: read if signed in; create / update: callerHasPermission
       ('recorderTemplates.edit'), data.templateId == templateId, updatedBy == uid, updatedAt == request.time;
       delete: never.
There is no rules test harness: do not add one (no dependency). In the RESULT, list FR1-FR9 each with the rules lines
that implement it. The rules are NOT deployed in this phase.

## Task 5 — Service tests (src/services/__tests__/phase80hVerificationService.test.ts)
Firebase faked as phase79aDossierStorage.test.ts:10-50 (shared ./fakeFirestore; reads after writes and undefined values
refused; copy the wrapper, do not import from that test). Force fixture published as a version in the fake.
  5a. Happy path: saveRanges -> createDraft -> saveSets (one edit) -> lockSets -> confirmSample -> 103 entries in
      order (hand = text of appValue) + one correction -> 57 confirmations by B -> calculator / PVR -> signPrepared by A
      -> approve by B: stored record, entries and confirmations read back equal; conclusion allAgree true.
  5b. Refusals, each writing nothing (store compared before / after): createDraft without ranges, twice, ranges of
      another template; saveSets / lockSets after lock; submitEntry before confirmSample, out of order (step 3 before
      2), twice for a step, blank / spaced / 65-character value; submitCorrection without reason; confirmFormula with
      unknown key, blank clause, a function without description; signPrepared with a missing step or no calculator;
      approve by A (the preparer), by someone who entered a value, with a missing confirmation, with a confirmation by
      someone else; any write to an approved record; deleteDraft of a prepared record.
  5c. deleteDraft of a draft with entries and confirmations removes all of them.
  5d. One step answered wrongly -> approve stores conclusion with that stepNo and allAgree false (V54).
  5e. createCorrection: refused while the version's record is not approved; after approval gives `_v{n}_c2` with
      supersedes and reason; a second correction refused while `_c2` is open.

## Task 6 — Final checks
    npx vitest run --reporter=dot     (whole suite — always)
    npx tsc --noEmit                  (always)
    npm run build                     (REQUIRED — existing source files edited: src/types/index.ts, roleService.ts)
Read only each run's summary and exit code. Known flaky: phase80dPlatformValidationField ("Task 1e", "Task 2d"),
phase79dCorrections "3c"; a vitest "Unhandled Error" worker RPC timeout with no test named (80G2 run 1): run the
suite once more with nothing else running. If anything fails, list the failing files, run each alone once, and report
both. Do not change them.

## Task 7 — Report
Write docs/PHASE_80H_RESULT.md containing:
  1. Pre-work output with HEAD and full paths. 2. Baseline (carried with the list, or run).
  3. Files created / changed with lines; the diff of src/types/index.ts, roleService.ts and firestore.rules (the
     whole added blocks); files newer than this prompt outside docs/ (command shown).
  4. Task 1: the CoverageReport fields buildSamplePlan reads (1a); 1b-1g results; record bytes per fixture.
  5. Task 2-3: the API as written; every refusal the service makes.
  6. FR1-FR9 each with its rules lines; anything the rules cannot check and the service does instead.
  7. Final counts, tsc and build exit codes.
  8. Every place this prompt was wrong, and every choice it did not decide.
  9. What 80H2 (evidence files), 80I (screen) and 80J (report) need from this phase, including: how the screen gets a
     template id that matches the default ranges' templateId (the fixtures' ids may differ from the published ones).

## Constraints
  - Touch ONLY: src/types/templateVerification.ts (new); src/services/templateVerification/verificationRecord.ts (new);
    src/services/templateVerification/defaultRanges.ts (new); src/services/templateVerificationService.ts (new);
    src/services/__tests__/phase80hVerificationRecord.test.ts (new);
    src/services/__tests__/phase80hVerificationService.test.ts (new); src/types/index.ts (PermissionAction only);
    src/services/roleService.ts (two entries + one exclusion line only); firestore.rules (two new blocks only);
    docs/PHASE_80H_RESULT.md (new). Anything else, stop and ask.
  - Do NOT modify existing tests, fixtures, the 80F / 80G / 80G2 modules, recorderTemplateMockup, the formula module,
    validationDossierService or the recorderTemplateValidations rules. Do NOT add dependencies.
  - Do NOT deploy anything (no firebase deploy of rules, storage or hosting — P1). Do NOT run the generator against
    Firestore. Do not commit or push. Do not touch .claude/worktrees/phase-75-email-code-login-5aad3b.
  - No Storage, no files, no screen, no backup change (80H2 / 80I / 80J / V53).
  - Do not change the sets, seed, budget or ranges to make a test pass.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_80H_RESULT.md` shows the pre-work, the Task 1 gate passed (plan from the stored sets equal to the 80G2
   plan byte for byte for all three fixtures, JSON-safe ranges, record under 900,000 bytes), every listed refusal
   tested, FR1-FR9 each mapped to rules lines, only the named files touched, final full run with no failure other than
   a known flaky test that passes alone, tsc exit 0, build exit 0.
2. The planner re-checks outside the repo: the three plans rebuilt from the RESULT's code equal the 80G2 plans; the
   rules blocks read line by line against FR1-FR9; `git diff` of the three edited files limited to what Task 2 / 4 allow.
3. Owner: nothing to deploy in this phase. The rules go live with 80I, together with ticking the two new permissions
   in Settings -> Roles (after hosting can be deployed again, P1).
