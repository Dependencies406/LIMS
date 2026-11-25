# Phase 79A — Validation Dossier storage (no screen)

## Model and effort
**Claude Opus 5 · Effort: Maximum**

The shape is settled (owner rulings R10-R16 below), but every failure here is silent: a dossier that stores a trace
that is not the app's own working, a "signed" dossier that the rules still let someone edit, or a case copy that
differs from the proven fixture by one character all become signed ISO/IEC 17025 evidence later. The hard parts are
Task 1 (the case copy), Task 3d (the size gate) and Task 3b (cutting the trace to one line per formula without losing or
recomputing anything).

Stop the session, and do not work around it, if: (a) Reference Case no. 1 run through the new builder is not
1116 / 1116 match with 10 entries not checked; (b) any document the builder produces is over 900,000 bytes;
(c) a value kept on a cut reference differs from the value of the entry it points to; (d) the work seems to need a
file not named in this prompt; (e) a fact stated in this prompt is wrong.

## Context for a fresh session

Governing documents: `docs/adr/ADR-018-recorder-template-validation.md` (D2 :64-90, D3 :92-100, D5 :116-131,
D7 :151-161, D11 :201-209, D12 :211-223), `docs/reference/DATA_MGMT_MODULE_GLOSSARY.md` § Validation (:211-261),
`docs/PHASE_79_STATUS.md` (owner rulings R1-R16). Previous RESULT: `docs/completed/PHASE_78_RESULT.md`
(§2 test baseline after 78 = 285 files / 5040 tests; §8 = the exported types this phase stores).

### Owner rulings for this phase (2026-11-11, recorded in `docs/PHASE_79_STATUS.md`)
- **R10** Phase 79 is split: **79A** = storage, no screen (this prompt). **79B** = the screen and signing on screen.
- **R11** Dossier id: the first dossier of a version is `${templateId}_v${version}` (ADR-018 D11). A correction of a
  signed dossier is a NEW dossier `${templateId}_v${version}_c${n}` (n = 2, 3, ...) with `supersedes` = the id of the
  signed dossier it corrects. A signed dossier is never edited.
- **R12** Reference Case no. 1 becomes a built-in case in application code (not Firestore data). Changing it means a
  new release.
- **R13** The Force template published today is "Force ISO 7500-1 Rev.3" (version number not yet given; 79A does not
  need it).
- **R14** Signing (79B) uses the same signature capture as record sign-off (`DigitalSignature`, signer position frozen).
  79A only stores a `DigitalSignature`.
- **R15** Before signing a dossier is a draft that an admin may change or delete. After signing: no update, no delete.
  The dossier keeps a copy of the snapshot it validated. Write: admin only. Read: any signed-in user.
- **R16** The trace is stored "one line per formula" (ADR-018 D3), one document per case per direction, in a
  subcollection. Not the fully expanded tree.

### Facts the planner read or measured on 2026-11-11
**Reference Case no. 1 and the engine**
- `FORCE_REV3_REFERENCE_CASE_1` `src/services/__tests__/fixtures/forceIso7500Rev3ReferenceCase.ts:175`; its
  `sourceNote` :179-181 still names `docs/PHASE_78_WORKBOOK_VALUES.md` (the file is now
  `docs/completed/PHASE_78_WORKBOOK_VALUES.md`, which exists). Its imports :33-45 include three fixtures
  (`forceIso7500Excel`, `forceIso7500Rev3Template`, `forceIso7500WorkbookPrinted`).
- Stale header paths: `forceIso7500WorkbookPrinted.ts:10` names `docs/PHASE_78_WORKBOOK_VALUES.md`;
  `forceIso7500Excel.ts:6` names `docs/PHASE_49I_EXCEL_VALUES.md` (now `docs/completed/PHASE_49I_EXCEL_VALUES.md`,
  exists). `phase78ReferenceCaseComparison.test.ts` does not read `sourceNote` (planner grep).
- `runReferenceCase` `src/services/referenceCaseComparison.ts:162`; it takes `templateVersion` from
  `template.version`. Refusals :176-259. The per-direction row checks are :242-258 (`rows` :244, the empty-row check
  :252). A direction whose `rows` is an empty list passes every check today (missing refusal, carried from Phase 78).
- Planner measurement, on a copy of the 33 source files outside the repo (Linux, Node 22, esbuild bundle), against
  `FORCE_REV3_TEMPLATE` (version 0) and case no. 1: `runReferenceCase` → 1116 lines, all pass, 10 not checked.
  `JSON.stringify` UTF-8 sizes: case 45,427 B; run 159,257 B; template 23,189 B. The case survives a JSON round trip
  deep-equal, has 0 undefined fields and 22 non-ASCII characters.
- Same measurement, `traceRecord` per direction (no `names`, no `formatDisplay`): fully expanded trace = 9,168,162 B
  for both directions (one row up to 343,960 B; summary `LLV` alone 581,539 B). Cut "one line per formula" (every
  computed input whose label is a formula-column key of the template or `SUMMARY_<id>` reduced to a leaf with no
  `expression` / `substituted` / `inputs` / `notEvaluated`): rows 408,044 B + summary 8,034 B for Tension; Compression
  similar. **Unverified:** sizes with `names` and `formatDisplay` added — Task 1 measures them.

**Trace**
- `traceRecord(input: TraceRecordInput): RecordTrace` `src/services/recordCalculationTrace.ts:1161`; input type :166-178;
  `RecordTrace` :157-161 (`rows`, `summary`, `blocks`). It reads no Firestore and evaluates with the same
  `evaluateNode` recursion (doc comment :1155-1160).
- A reference to another column or summary field is spliced with that value's own subtree
  (`src/modules/recorder/formula/trace.ts:189-204`, `ReferenceOrigin`); after splicing, no input kept origin kind
  `reference` in the planner's run, so the cut must go by label, not by origin kind. `ComputedTraceNode` :206-240;
  `TraceNodeCommon` :111 (`label`, `name`, `parameter`, `value`, ...).
- How the record screen calls it for a direction: `src/modules/recorder/components/DirectionPanel.tsx:240-268`
  (env from `environmentToEnvMap` with the direction's ids and inputs; `formatDisplay` = find the column by key and
  return `formatColumnValueForDisplay(value, column) || null`, non-numbers `null`). `names` is built in
  `src/pages/RecordEntryPage.tsx:595-611`: column key → `column.label || column.id`; `SUMMARY_${field.id}` →
  `field.label || field.id`. `formatColumnValueForDisplay` `src/services/recordingGridDocument.ts:449`.
- **Unverified — confirm before relying on it:** whether a `column-aggregate` node's row inputs carry their row index;
  whether summary inputs are labelled `SUMMARY_<id>` or `<id>`.

**Storage**
- `RecorderTemplateVersion` `src/types/index.ts:1257-1264`. `publishTemplate` `src/services/recorderTemplateService.ts:471`
  writes `snapshot.version = nextVersion` (:504-518). `getVersion(templateId, version)` :839.
- `resetTemplateVersion` :701 deletes all version documents and the next publish re-creates `_v1`
  (`firestore.rules:322-341` comment). This is why the dossier keeps its own snapshot copy (R15).
- `DigitalSignature` `src/types/index.ts:191-203` (`signatureData`, `signerName`, `signedDate: Date`, `signerPosition?`).
- Rules pattern for admin write: `firestore.rules:315-320` (`recorderTemplates`) and :342-349
  (`recorderTemplateVersions`): `get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin'`.
  `getAfter` is not used anywhere in `firestore.rules` yet. No rules test tooling exists (`package.json:9`; no
  `@firebase/rules-unit-testing`) and none may be added.
- Tests mock Firebase like `src/services/__tests__/certificateNumberConfigService.test.ts:4` (`vi.mock('../firebase', ...)`).
- `tsconfig.json` has no `resolveJsonModule`: do not import `.json` files.
- No `recorderTemplateValidations` collection, rule or service exists (planner search 2026-11-11).

### The problem this phase fixes
Phase 78 can compare a template with a reference case, but nothing is kept. ISO/IEC 17025 7.11.2 / 7.11.6 need
retained, signed evidence per template version. This phase builds the storage for it and proves it with case no. 1.
Nothing on screen changes.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_79A_PROMPT_DOSSIER_STORAGE.md — this file (the facts and anchors above are your map; do not re-survey)
  - docs/PHASE_79_STATUS.md — owner rulings R1-R16
  - docs/completed/PHASE_78_RESULT.md §2 and §8 — test baseline and the exported types you store
  - src/services/referenceCaseComparison.ts :60-170 and :176-259 — the types, runReferenceCase, the refusals
  - src/services/recordCalculationTrace.ts :150-178 and :1161 — traceRecord's input and output
  - src/modules/recorder/formula/trace.ts :100-240 — the node shapes
  - src/modules/recorder/components/DirectionPanel.tsx :240-268 and src/pages/RecordEntryPage.tsx :595-611 —
    how the screen builds env, names and formatDisplay (copy the behaviour; do not edit these files)
  - firestore.rules :315-350 — the admin-write pattern
  - src/services/__tests__/certificateNumberConfigService.test.ts :1-40 — how Firebase is mocked

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui at 4cf4cb4, with the 19 modified and
2 deleted files listed in docs/PHASE_79_STATUS.md "Repo state". The worktree
.claude/worktrees/phase-75-email-code-login-5aad3b exists: do NOT prune or touch it.
Then run and record (before): npx vitest run  and  npx tsc --noEmit

## Task 1 — The gate: case no. 1 in application code, and the sizes. Nothing else starts until this passes.
1a. Fix the stale paths (text/comments only, nothing else in these files):
    forceIso7500Rev3ReferenceCase.ts:181  docs/PHASE_78_WORKBOOK_VALUES.md -> docs/completed/PHASE_78_WORKBOOK_VALUES.md
    forceIso7500WorkbookPrinted.ts:10     same change
    forceIso7500Excel.ts:6                docs/PHASE_49I_EXCEL_VALUES.md -> docs/completed/PHASE_49I_EXCEL_VALUES.md
    Show the diff of the three files.
1b. New file src/services/referenceCases/forceIso7500Rev3Case1.ts: export const FORCE_ISO_7500_REV3_CASE_1: ReferenceCase
    as ONE plain object literal, generated once from FORCE_REV3_REFERENCE_CASE_1 (after 1a) by a throwaway command you
    do NOT save in the repo. ASCII only: every non-ASCII character in a string written as a \uXXXX escape. Numbers as
    JSON.stringify writes them. It imports types only. A header comment says where it came from (the fixture, Phase 78,
    owner rulings R6/R12) and that tests prove it equal.
1c. New file src/services/referenceCases/index.ts: export BUILT_IN_REFERENCE_CASES, a readonly list of
    { referenceCase: ReferenceCase; templateName: string } with one entry: case no. 1, templateName 'Force ISO 7500-1 Rev.3' (R13).
1d. New test src/services/__tests__/phase79aDossierStorage.test.ts (all 79A tests go in this file):
    - FORCE_ISO_7500_REV3_CASE_1 deep-equals FORCE_REV3_REFERENCE_CASE_1 (toStrictEqual), and its sourceNote contains
      docs/completed/PHASE_78_WORKBOOK_VALUES.md;
    No test may read a file at runtime. Prove the new file is ASCII only (no character above U+007F) with a command,
    and show its output in the RESULT.
If 1d fails, STOP. The size half of the gate is Task 3d: it runs as soon as the builder exists, before Task 4.

## Task 2 — The missing refusal (targeted edit of src/services/referenceCaseComparison.ts)
In the per-direction loop (:242-258), before the empty-row check, refuse a direction whose input rows are an empty
list, in the same style as the other refusals, e.g.
"Reference case '<id>', direction '<label>' (<id>): no input rows. Every enabled direction of a case must hold at least one row."
Add tests for it to phase79aDossierStorage.test.ts. Do not change any other line of the file.

## Task 3 — Types and the pure builder (new files, no Firestore)
3a. New file src/types/validationDossier.ts:
    export type DossierStatus = 'draft' | 'signed';
    export interface DossierDeviation { id: string; text: string; appliesTo: string | null }   // free text; appliesTo e.g. "T row 3 M_F1", null = whole dossier
    export interface DossierSignature extends DigitalSignature { signedByUid: string }
    export interface DossierCaseEvidence {
      caseId: string; caseTitle: string; source: ReferenceCaseSource;
      passed: boolean; counts: ReferenceCaseRun['counts'];
      referenceCaseJson: string;   // JSON.stringify(ReferenceCase) — stored as text so Firestore cannot alter it
      runJson: string;             // JSON.stringify(ReferenceCaseRun)
      traceDocIds: string[];       // ids in the traces subcollection, `${caseId}__${directionId}`
    }
    export interface ValidationDossier {
      id: string; templateId: string; templateName: string; version: number;
      correctionNo: number;        // 1 for `${templateId}_v${version}`, n for `_c${n}`
      supersedes: string | null;   // null when correctionNo is 1
      status: DossierStatus;
      snapshotJson: string;        // JSON.stringify of the RecorderTemplateVersion.snapshot that was run
      cases: DossierCaseEvidence[];
      deviations: DossierDeviation[];
      createdAt: Date; createdBy: string; updatedAt: Date; updatedBy: string;   // uids
      signature: DossierSignature | null;
    }
    export interface DossierDirectionTrace {
      id: string; caseId: string; directionId: string; directionLabel: string;
      traceJson: string;           // JSON.stringify of { rows, summary } in the one-line-per-formula form
    }
3b. New file src/services/dossierTrace.ts — pure. flattenRecordTrace(template, trace: RecordTrace) returns
    { rows, summary } where every row cell and summary field keeps its own node, and every COMPUTED input nested
    anywhere inside it whose label is a formula-column key of the template or a summary-field label is replaced by a
    leaf holding every field of that node EXCEPT expression, substituted, inputs and notEvaluated, plus
    ref: { kind: 'row', rowIndex, key } | { kind: 'summary', key } naming the entry that holds its own line.
    First confirm the two "Unverified" items in this prompt and say what you found; if a cut reference cannot be
    pointed at exactly one entry, STOP. It does no arithmetic and calls no evaluator; it only copies and cuts.
    Tests: for case no. 1 on FORCE_REV3_TEMPLATE, every leaf's value === the value of the entry its ref names
    (count them and report the count); every row cell and summary field of the full trace is present; no node in the
    result has a computed input with a label in the cut set that still carries `inputs`.
3c. New file src/services/validationDossierBuild.ts — pure. buildDossierEvidence(version: RecorderTemplateVersion,
    cases: ReferenceCase[]) returns { snapshotJson, cases: DossierCaseEvidence[], traces: DossierDirectionTrace[],
    sizes }. It refuses (throws) when cases is empty, when version.snapshot.id !== version.templateId or
    version.snapshot.version !== version.version, or when two cases share an id. Per case: runReferenceCase(snapshot, case);
    per enabled direction: traceRecord with env built exactly as DirectionPanel.tsx:242-257 builds it (no record
    standards: the engine refuses those), standardsById = the case's standards, names and formatDisplay built as
    RecordEntryPage.tsx:595-611 and DirectionPanel.tsx:260-267 build them; then flattenRecordTrace. Every evidence
    value comes from runReferenceCase / traceRecord; the builder computes nothing itself.
    Tests: case no. 1 with a version doc whose snapshot is { ...FORCE_REV3_TEMPLATE, version: 3 } → run.templateVersion 3,
    1116 pass, 0 fail, 10 not checked, passed true; two trace documents; each refusal.
3d. The size gate. Nothing in Task 4 or 5 starts until this passes. Measure the UTF-8 byte length of
    JSON.stringify of the main dossier document (a ValidationDossier for case no. 1, with a sample signatureData of
    the size the record sign-off produces — say what size you used and why) and of each DossierDirectionTrace that
    buildDossierEvidence produces for case no. 1 on FORCE_REV3_TEMPLATE, with names and formatDisplay.
    Any document over 900,000 bytes: STOP and report the table.

## Task 4 — The Firestore service (new file src/services/validationDossierService.ts)
Collection 'recorderTemplateValidations'; subcollection 'traces'. Dates stored as Firestore Timestamps and read back
as Date. Every write that touches more than one document is ONE runTransaction (reads first). Functions, each
refusing on the client too (rules are the last line, not the only one):
  - saveDraft(templateId, version, cases, uid): reads the version with recorderTemplateService.getVersion; refuses if
    missing; builds with buildDossierEvidence; refuses if any document is over 900,000 bytes (message names the
    document and its size, nothing written); id `${templateId}_v${version}`; refuses if that id is signed; if a draft
    exists, replaces it (deletes its trace documents that are not rewritten, keeps createdAt/createdBy and deviations).
  - startCorrection(signedDossierId, cases, uid): refuses unless that dossier is signed; n = 1 + the highest
    correctionNo among dossiers of the same templateId and version; creates `${templateId}_v${version}_c${n}` as a draft
    with supersedes = signedDossierId. (Re-running a correction draft = saveDraft-like replace on that id: expose it as
    saveCorrectionDraft(dossierId, cases, uid) or fold it into one function; say which.)
  - setDeviations(dossierId, deviations, uid): draft only.
  - signDossier(dossierId, signature: DigitalSignature, uid): draft only; writes status 'signed' and
    signature = { ...signature, signedByUid: uid }; touches no trace document.
  - deleteDraft(dossierId): draft only; deletes the dossier and its trace documents.
  - getDossier(id), listDossiers(templateId), getDossierTraces(id).
Tests with Firebase mocked as in certificateNumberConfigService.test.ts: draft → sign; sign twice refused; setDeviations /
deleteDraft / saveDraft on a signed dossier refused; startCorrection numbering (_c2 then _c3) and its supersedes; the
size refusal writes nothing.

## Task 5 — Rules and the ADR/glossary note
5a. firestore.rules: add ONE new match block after recorderTemplateActiveLocks (:354-358), nothing else changed:
    match /recorderTemplateValidations/{dossierId}:
      read: signed in.
      create: admin AND status == 'draft' AND signature == null AND either
        (correctionNo == 1 AND supersedes == null AND dossierId == templateId + '_v' + string(version)) or
        (correctionNo >= 2 AND dossierId == templateId + '_v' + string(version) + '_c' + string(correctionNo) AND
         supersedes is string AND get(that dossier).data.status == 'signed' AND its templateId and version are equal).
      update: admin AND resource.data.status == 'draft' AND templateId, version, correctionNo, supersedes, createdAt,
        createdBy unchanged AND ((request status == 'draft' AND signature == null) OR
        (request status == 'signed' AND request signature.signedByUid == request.auth.uid)).
      delete: admin AND resource.data.status == 'draft'.
      match /traces/{traceId}: read signed in; create, update: admin AND getAfter(parent).data.status == 'draft';
        delete: admin AND get(parent).data.status == 'draft'.
    Admin = the existing users/{uid}.role == 'admin' pattern. Explain in a comment block above it why getAfter/get
    (a parent created or deleted in the same transaction as its traces). Do NOT deploy the rules (79B does, with the
    owner). There is no rules test tool: put the full new block, verbatim, in the RESULT.
5b. ADR-018: append under D11 (:201-209), without changing the existing text, an "Amended 2026-11-11 (Phase 79A,
    owner rulings R11, R15, R16)" paragraph: correction ids `_c${n}` with supersedes; draft before signature; snapshot
    copy and why (resetTemplateVersion re-creates _v1); trace stored one line per formula in the traces subcollection,
    one document per case per direction, because the expanded trace of case no. 1 is about 9.2 MB and a Firestore
    document holds at most 1 MiB; a document over 900,000 bytes is refused.
    DATA_MGMT_MODULE_GLOSSARY.md :236-238: add after the stored-at sentence one sentence naming the `_c${n}` ids and
    the traces subcollection. Nothing else in either file.

## Task 6 — Report
Write docs/PHASE_79A_RESULT.md containing:
  1. Pre-work output (full paths, node processes, branch, worktrees, status).
  2. Tests and tsc, before and after (vitest file and test counts, failed count; tsc exit code and output). Also tsc of
     the new test file if the main tsconfig does not cover __tests__ (as Phase 78 did, §2).
  3. Every file created or changed, with line counts and sizes; git status before and after; the diff of every
     existing file changed (three fixtures, referenceCaseComparison.ts, firestore.rules, ADR-018, glossary).
  4. Task 1: equality result and the non-ASCII check output. Task 3d: the size table (main document and each trace
     document, bytes).
  5. Task 3: what you found for the two "Unverified" items; the number of cut references checked; the exported types
     of the new files, verbatim.
  6. Case no. 1 through buildDossierEvidence: counts, passed, worst relative difference.
  7. The new rules block, verbatim.
  8. What proved wrong in this prompt, and what is open for 79B.

## Constraints
  - Touch ONLY the files named above: new — src/services/referenceCases/forceIso7500Rev3Case1.ts,
    src/services/referenceCases/index.ts, src/types/validationDossier.ts, src/services/dossierTrace.ts,
    src/services/validationDossierBuild.ts, src/services/validationDossierService.ts,
    src/services/__tests__/phase79aDossierStorage.test.ts, docs/PHASE_79A_RESULT.md; targeted edits —
    the three fixture lines in 1a, src/services/referenceCaseComparison.ts (Task 2 only), firestore.rules (5a only),
    docs/adr/ADR-018-recorder-template-validation.md and docs/reference/DATA_MGMT_MODULE_GLOSSARY.md (5b only).
    Anything else, stop and ask.
  - Do NOT edit calibrationRecordService.ts, recordCalculationTrace.ts, trace.ts, DirectionPanel.tsx,
    RecordEntryPage.tsx, recorderTemplateService.ts or any screen. No routes, no UI.
  - Production code (anything outside __tests__) must not import from a __tests__ folder. Show a grep proving it.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT import .json files. Do NOT change tsconfig.
  - Do NOT deploy anything (rules, functions, hosting). Do NOT write to Firestore.
  - Do NOT touch, prune or remove the phase-75 worktree, any branch, or LIMS-Note.txt.
  - Do NOT commit. The owner commits himself.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
Open `docs/PHASE_79A_RESULT.md` and check:
1. Section 1 shows the branch `feature/trace-ui`, the dev-server path (or "no node process"), and nothing from
   LIMS-New-Backup.
2. Section 2: tests after = tests before + the new tests only, **0 failed**; tsc exit 0 before and after.
3. Section 4: the case copy is equal to the fixture, and every document size in the Task 3d table is **under 900,000 bytes**.
4. Section 6: case no. 1 = **1116 pass, 0 fail, 10 not checked**, the same as Phase 78.
5. Section 3: no file outside the Constraints list was touched, and `git status` shows no other change.
Then bring the RESULT back to the planner chat for VERIFY. The rules are checked by hand in 79B, after the screen exists.
