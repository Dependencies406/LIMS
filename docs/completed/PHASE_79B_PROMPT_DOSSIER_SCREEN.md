# Phase 79B — Validation Dossier screen: run, view, draft (no signing)

## Model and effort
**Claude Opus 5.5 · Effort: High**

The evidence engine is finished and proven (Phases 78 and 79A). This phase displays it and lets an admin make and
delete a draft, so the work is mostly screen code over services that already exist and already have tests. High, not
Maximum, because no new arithmetic is written. The hard part is Task 1: if the screen reads the stored JSON wrongly, or
a "see line ..." link in a trace opens the wrong line, the evidence shown to the signer (79C) is wrong while every
number underneath it is right. That failure is silent, so Task 1 proves it before any screen is built.

Stop the session, and do not work around it, if: (a) case no. 1, read back through the new view model, is not
1116 pass / 0 fail / 10 not checked; (b) any cut reference in a stored trace does not resolve to exactly one entry, or
resolves to an entry whose value differs; (c) an existing test fails after your change, in particular
`phase59RecorderTemplatesHideArchived.test.tsx` or `phase77WorkEntryPage.test.tsx`; (d) the work seems to need a file
not named in this prompt, or a change to any 79A service, builder or type file; (e) a fact stated in this prompt is
wrong.

## Context for a fresh session

Governing documents: `docs/adr/ADR-018-recorder-template-validation.md` (D3 trace depth :92-100, D6 :133-149,
D7 :151-161, D11 :201-232 as amended by 79A), `docs/PHASE_79_STATUS.md` (owner rulings R1-R20).
Previous RESULT: `docs/completed/PHASE_79A_RESULT.md` (the owner moves it there; if it is still at
`docs/PHASE_79A_RESULT.md`, read it there). Test baseline after 79A: **286 files / 5088 tests, 0 failed; tsc exit 0**
(79A RESULT §2).

### Owner rulings for this phase (2026-11-11, planner INTERROGATE in the chat "เริ่ม 79B ในแชทนี้")
- **R13 (resolved)** The Force template published today, "Force ISO 7500-1 Rev.3", is at **version 2** (owner, read
  from the Recorder Templates list).
- **R17** The old 79B is split. **79B** (this prompt) = run case, save draft, view results / not checked / trace,
  delete draft, rules and index file ready to deploy. **79C** = deviations, signing, corrections, and the owner
  decisions in 79A RESULT §8.2 items 7-10.
- **R18** The owner deploys the Firestore rules and indexes himself. Claude Code prepares the files and deploys nothing.
- **R19** Before the first deploy, the dossier rules also check that `createdBy` / `updatedBy` equal the caller's uid
  (79A RESULT §8.2 item 12).
- **R20** The screen runs cases on the template's latest published version only.

### Facts the planner read on 2026-11-11 (repo at `feature/trace-ui` 4cf4cb4 plus the uncommitted 71-79A work)

**Services this phase calls (79A; do NOT edit them)**
- `src/services/validationDossierService.ts`: `saveDraft(templateId, version, cases, uid)` :337 (id
  `${templateId}_v${version}`; replaces an existing draft; refuses a signed one), `deleteDraft(dossierId)` :429 (one
  transaction: traces + dossier), `getDossier(id)` :438, `listDossiers(templateId)` :444, `getDossierTraces(id)` :452,
  exported object `validationDossierService` :464-474. `versionEvidence` :308-320 reads the version with
  `recorderTemplateService.getVersion` and takes `templateName` from `versionDoc.snapshot.name` (:319).
- Types: `src/types/validationDossier.ts` — `ValidationDossier` :49-65, `DossierCaseEvidence` :38-47
  (`referenceCaseJson`, `runJson`, `traceDocIds` = `${caseId}__${directionId}`), `DossierDirectionTrace` :67-73
  (`traceJson`).
- `src/services/dossierTrace.ts`: `DossierTraceRef` :49 (`{ kind: 'row'; rowIndex; key } | { kind: 'summary'; key }`),
  `DossierTraceLeaf` :52-54 (a computed node WITHOUT `expression`, `substituted`, `inputs`, `notEvaluated`, plus `ref`),
  `DossierComputedNode` :61-63, `DossierTraceNode` :66, `DossierTrace` :69-72 (`rows: Array<Record<string,
  DossierComputedNode>>`, `summary: Record<string, DossierComputedNode>`). 79A RESULT §5.2: 894 cut references checked
  for case no. 1.
- `src/services/referenceCaseComparison.ts`: `ComparisonLine` :104-116 (`direction`, `kind`, `row?`, `key`, `check`,
  `expected`, `actual`, `outcome`, `defectClass?`, `detail?`, `deviation?`), `NotCheckedEntry` :117-122,
  `ReferenceCaseRun` :123-136 (`counts`, `worstRelativeDifference`, `passed`), `ReferenceCase` :82-102.
- `src/services/referenceCases/index.ts:13-15`: `BUILT_IN_REFERENCE_CASES`, one entry, matched by
  `templateName: 'Force ISO 7500-1 Rev.3'`.
- `src/services/validationDossierBuild.ts`: `buildDossierEvidence` (pure; use it in Task 1 tests to produce the same
  JSON the service stores).
- `src/services/recorderTemplateService.ts`: `getTemplateById` :299, `getVersion` :839, `getAllVersions` :843.
  `publishTemplate` writes `nextVersion = template.version + 1` (:504) into the version doc (:510-517).

**Why the existing trace modal cannot be reused**
- `src/modules/recorder/components/CalculationTraceModal.tsx:99`:
  `const hasChildren = isComputed && (node as ComputedTraceNode).inputs.length > 0;` — a stored `DossierTraceLeaf` has
  `provenance: 'computed'` and no `inputs` (`dossierTrace.ts:169-170`), so this line would throw on it. The record
  screen uses this modal; it is NOT edited. 79B gets its own read-only viewer.

**Screen, route, auth**
- `src/App.tsx:157-172`: `recorder-templates` and `recorder-templates/:templateId` routes, each wrapped in
  `<AdminRoute>`. `AdminRoute` :58 uses `isAdmin`, which is `currentUser?.role?.toLowerCase() === 'admin'`
  (`src/contexts/AuthContext.tsx:107`). The user's uid is `currentUser.uid` (`src/types/index.ts:48`). No file in `src`
  uses `React.lazy` today (planner grep).
- `src/pages/RecorderTemplatesListPage.tsx`: row buttons :197-228 (Edit/View, Archive for `active`, Delete for
  `draft`); version label `v{template.version}` :192-194; delete confirmation pattern `window.confirm(...)` :124.
- Existing tests that will see your changes, and must pass UNCHANGED:
  - `src/pages/__tests__/phase59RecorderTemplatesHideArchived.test.tsx` renders the list page; it mocks
    `services/firebase`, `contexts/AuthContext`, `hooks/usePermission` (:15, :20, :24) and finds row buttons by name
    (:130-135).
  - `src/pages/__tests__/phase77WorkEntryPage.test.tsx:126` imports the real `App`, and mocks every page module
    App imports (:46-69) but NOT `services/firebase`. **Unverified — Claude Code must confirm:** whether importing a
    new page eagerly from `App.tsx` would load `services/firebase.ts` (and so the real Firebase setup) into that test.
    This is why Task 3 loads the new page with `React.lazy`.

**Firestore**
- Rules block for dossiers: `firestore.rules:360-439` (79A, NOT deployed). Create :413-416, update :417-427 (already
  keeps `createdBy` unchanged, :424), traces :430-438. Catch-all deny `firestore.rules:1225-1226`: until this block is
  deployed, no dossier can be written from the app.
- The service writes `createdBy` (kept or uid) and `updatedBy: uid` on every dossier write
  (`validationDossierService.ts` `writeDraft` :276, :278; `setDeviations` and `signDossier` also set `updatedBy: uid`).
- `firestore.indexes.json:88`: `"fieldOverrides": []`. No other collection or subcollection named `traces` exists in
  `src`, `functions/src` or `firestore.rules` (planner grep).
- `src/services/firebase.ts` connects to no emulator (planner grep): the dev server writes to the live project.

**Not known to the planner (the owner's hand check settles them)**
- Whether the live v2 snapshot's `name` is exactly `Force ISO 7500-1 Rev.3`. If not, the screen must say "no built-in
  reference case for this template" (that is correct behaviour, not a bug).
- Whether the live v2 snapshot computes exactly like the fixture `FORCE_REV3_TEMPLATE` that case no. 1 was proven on.
  If a line fails on the live version, that is a finding about the template, to be reported, not fixed in 79B.

### The problem this phase fixes
79A can build and store a Validation Dossier, but only from code. No one can run a case, see the result, or check
that the stored evidence opens correctly. 79B gives the admin that screen, so that 79C can add signing on top of a
draft the owner has already looked at.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_79B_PROMPT_DOSSIER_SCREEN.md — this file (the facts above are your map; do not re-survey)
  - docs/PHASE_79_STATUS.md — owner rulings R1-R20
  - docs/completed/PHASE_79A_RESULT.md §2, §5.3, §7, §8.2 (or docs/PHASE_79A_RESULT.md if not yet moved)
  - src/types/validationDossier.ts and src/services/dossierTrace.ts :40-72 — what is stored
  - src/services/referenceCaseComparison.ts :60-136 — the run and case types inside the stored JSON
  - src/services/validationDossierService.ts :300-474 — the functions the screen calls
  - src/pages/RecorderTemplatesListPage.tsx and src/App.tsx :1-90, :145-186 — where the entry point goes
  - src/modules/recorder/components/CalculationTraceModal.tsx — the look to follow (do not import or edit it)
  - firestore.rules :356-440 — the block R19 changes
  - src/pages/__tests__/phase59RecorderTemplatesHideArchived.test.tsx :1-70 — how a page test mocks Firebase

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui at 4cf4cb4, with the uncommitted work of
Phases 71-79A (docs/PHASE_79_STATUS.md "Repo state" and 79A RESULT §3.4). The worktree
.claude/worktrees/phase-75-email-code-login-5aad3b exists: do NOT prune or touch it.
Then run and record (before): npx vitest run  and  npx tsc --noEmit

## Task 1 — The gate: a pure view model, proven on case no. 1. Nothing else starts until this passes.
New file src/services/dossierView.ts — pure, no Firestore, no React, no arithmetic on values.
  - readDossierView(dossier: ValidationDossier, traces: DossierDirectionTrace[]) returns, per case in dossier.cases
    order: { evidence (the DossierCaseEvidence), referenceCase: JSON.parse(referenceCaseJson), run: JSON.parse(runJson),
    directions: [{ traceDocId, directionId, directionLabel, trace: DossierTrace }] in traceDocIds order }.
    It throws, naming the dossier and the id, when a traceDocId has no trace document, when a trace document is not
    listed by any case, or when a JSON text does not parse.
  - entryAt(trace: DossierTrace, ref: DossierTraceRef) returns the row cell or summary field the ref names, or throws
    if there is none.
  - traceFor(direction, line: ComparisonLine) returns the stored node for a 'column' line (rows[line.row][line.key])
    or a 'summary' line (summary[line.key]); null for 'text' lines (report blocks are not stored). Confirm against the
    stored data how a summary key is written (79A RESULT §5.1) and say what you found.
New test file src/services/__tests__/phase79bDossierScreen.test.tsx (all 79B tests go here). Build the stored form
with buildDossierEvidence on a version doc whose snapshot is { ...FORCE_REV3_TEMPLATE, version: 2 } and case no. 1,
wrap it in a ValidationDossier / DossierDirectionTrace[] exactly as the service stores them (JSON texts), then:
  - readDossierView gives run.counts with stored+reported pass = 1116, fail 0, notChecked naming 10 entries,
    run.templateVersion 2, passed true; referenceCase toStrictEqual FORCE_ISO_7500_REV3_CASE_1;
  - walk every node of every stored trace: every DossierTraceLeaf's ref resolves through entryAt to exactly one entry
    and leaf.value === that entry's value. Report the count (79A found 894);
  - traceFor returns a node for every 'column' and 'summary' line of the run, null for every 'text' line; report the
    three counts;
  - each refusal of readDossierView fires.
If any of this fails, STOP and report. No test may read a file at runtime.

## Task 2 — Rules (R19) and index exemptions (targeted edits; nothing is deployed)
2a. firestore.rules, inside the block at :360-439 only:
    - allow create: add  request.resource.data.createdBy == request.auth.uid &&
      request.resource.data.updatedBy == request.auth.uid
    - allow update: add  request.resource.data.updatedBy == request.auth.uid
    - extend the block's comment by one sentence saying so (R19). Nothing else in the file changes.
    Show the diff of firestore.rules against HEAD and put the whole block, verbatim, in the RESULT.
2b. firestore.indexes.json: replace "fieldOverrides": [] with single-field exemptions (no indexes) for
    recorderTemplateValidations.snapshotJson, recorderTemplateValidations.cases, and traces.traceJson
    (collectionGroup "traces"). The screen queries none of them (listDossiers queries templateId only, :445).
    Say in the RESULT how you know the JSON format is right; if you are not certain, say so plainly. Do not touch
    the "indexes" list.

## Task 3 — Entry point (targeted edits)
3a. src/App.tsx: one new admin-only route  recorder-templates/:templateId/validation  wrapped in <AdminRoute> like
    :165-172, rendering the new page through React.lazy + <Suspense> (first use in the repo; reason: keep the page's
    module, the 3,498-line case file and Firebase out of App's import graph, see the phase77 fact above). No other
    route or import changes.
3b. src/pages/RecorderTemplatesListPage.tsx: one new button "Validation" in the row button group (:197-228), shown
    only when template.version > 0, that navigates to /recorder-templates/${template.id}/validation. The list page
    imports nothing new except what navigate already uses.
3c. Run phase59RecorderTemplatesHideArchived.test.tsx and phase77WorkEntryPage.test.tsx unchanged; both must pass.

## Task 4 — The page and the trace viewer (new files)
New file src/pages/TemplateValidationPage.tsx (English UI, like the list page), with Firebase reads/writes only
through recorderTemplateService and validationDossierService:
  - Load the template (getTemplateById) and its versions (getAllVersions). Latest = the highest version number. If it
    differs from template.version, show both numbers as a warning and use the highest. No version: say "not published".
  - Built-in cases = BUILT_IN_REFERENCE_CASES whose templateName === the latest version's snapshot.name. None: say
    "No built-in reference case for this template" and show no Run button.
  - Dossier for `${templateId}_v${latest}` (getDossier):
      none   → button "Run reference cases and save draft" → saveDraft(templateId, latest, cases, currentUser.uid);
      draft  → "Run again (replaces this draft)" and "Delete draft", each behind window.confirm like
               RecorderTemplatesListPage.tsx:124; deleteDraft(id);
      signed → shown read-only, no buttons (cannot happen in 79B; 79C signs).
    Errors from the services are shown as they are (toast, as the list page does). Buttons disabled while working.
  - Other dossiers of the template (listDossiers) listed read-only by id, status and updatedAt.
  - For the loaded dossier, via readDossierView: header (id, version, status, created/updated by uid and time);
    per case: title, source, the full sourceNote (R6: it states the evidence only shows the app reproduces the
    workbook), tolerance, counts (stored and reported pass/fail), passed, worst relative difference; the case's
    reference standards from referenceCaseJson (79A §8.2 item 11, because stored trace nodes carry standard: null);
    the comparison lines by direction with a filter (all / failed / with a deviation note), each showing expected,
    actual, outcome, check, defectClass and detail; the not-checked list (direction, kind, key, rows).
  - Clicking a 'column' or 'summary' line opens the viewer on traceFor(...). A 'text' line says its trace is not stored.
New file src/modules/validation/components/DossierTraceViewer.tsx: read-only (no form inputs, no onChange). Shows a
DossierComputedNode with label, name, parameter, value at full precision, displayValue, provenance, expression,
substituted and error; its inputs nested and expandable; a DossierTraceLeaf as one line with its value and a link
"see <row n+1, key> / <summary key>" that opens entryAt(trace, leaf.ref) in the same viewer, with a Back step.
Tests (in phase79bDossierScreen.test.tsx, Firebase mocked as in phase59): the page in each state (no case; none →
Run calls saveDraft with the latest version and the uid; draft → Run again / Delete call the services after confirm,
not after cancel; signed → no buttons); counts rendered for case no. 1; the viewer renders a leaf and its link opens
the referenced entry; the viewer renders every stored row cell and summary field of case no. 1 without throwing.

## Task 5 — Report
Write docs/PHASE_79B_RESULT.md containing:
  1. Pre-work output (full paths, node processes, branch, worktrees, status).
  2. Tests and tsc before and after (vitest files / tests / failed; tsc exit code and output). Also tsc of the new
     test file if the main tsconfig does not cover __tests__ (as 79A §2 did).
  3. Every file created or changed, with line counts and sizes; git status after; the diff of every existing file
     changed (App.tsx, RecorderTemplatesListPage.tsx, firestore.rules, firestore.indexes.json).
  4. Task 1: counts, the number of leaf references checked, the three traceFor counts, what you found for summary keys.
  5. Task 2: the full rules block verbatim; the fieldOverrides verbatim, and how you know the format is right.
  6. Task 3: the phase77 finding (did an eager import load services/firebase.ts?) and both test results.
  7. Screenshots are not required; instead list each screen state and the test that covers it.
  8. The owner's hand-check list, copied from this prompt's "Done when", with anything you learned that changes it.
  9. What proved wrong in this prompt, and what is open for 79C.

## Constraints
  - Touch ONLY these files: new — src/services/dossierView.ts, src/pages/TemplateValidationPage.tsx,
    src/modules/validation/components/DossierTraceViewer.tsx, src/services/__tests__/phase79bDossierScreen.test.tsx,
    docs/PHASE_79B_RESULT.md; targeted edits — src/App.tsx (3a only), src/pages/RecorderTemplatesListPage.tsx
    (3b only), firestore.rules (2a only), firestore.indexes.json (2b only). Anything else, stop and ask.
  - Do NOT edit any 79A file (validationDossierService.ts, validationDossierBuild.ts, dossierTrace.ts,
    types/validationDossier.ts, referenceCases/*, referenceCaseComparison.ts), nor CalculationTraceModal.tsx,
    DirectionPanel.tsx, RecordEntryPage.tsx, recordCalculationTrace.ts, trace.ts, recorderTemplateService.ts.
    If one of them has a bug, STOP and report it.
  - No deviations, no signing, no corrections, no signature capture on this page (79C).
  - Production code must not import from a __tests__ folder. Show a grep proving it.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT import .json files. Do NOT change tsconfig. Handsontable stays as it is.
  - Do NOT deploy anything (rules, indexes, functions, hosting). Do NOT write to Firestore. Do NOT run the dev server
    against live data to "try" the page.
  - Do NOT touch, prune or remove the phase-75 worktree, any branch, or LIMS-Note.txt. Do NOT commit.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
**A. From `docs/PHASE_79B_RESULT.md` (the owner, then the planner VERIFY):**
1. Section 1 shows branch `feature/trace-ui`, the dev-server path (or "no node process"), nothing from LIMS-New-Backup.
2. Section 2: tests after = 5088 + the new tests only, **0 failed**; tsc exit 0 before and after.
3. Section 4: **1116 pass, 0 fail, 10 not checked**; every leaf reference resolves, with a count.
4. Section 3: no file outside the Constraints list was touched.

**B. Before deploying (after planner VERIFY):** open Firebase console → Firestore → Rules, copy the rules that are
live now, and paste them into the planner chat. The planner diffs them against the repo file: the only difference
allowed is the dossier block (79A + R19). Deploy only after the planner says the diff is clean.

**C. Deploy (owner, R18):** `firebase deploy --only firestore:rules`, then `firebase deploy --only firestore:indexes`.
If the indexes deploy asks whether to delete indexes that exist in the console but not in the file, answer **No**.

**D. Hand check on the dev server as admin (writes to the live Firestore; a draft can be deleted):**
1. Recorder Templates → "Force ISO 7500-1 Rev.3" shows v2 → **Validation** opens the page for v2.
2. **Run reference cases and save draft** → draft `<templateId>_v2`. Expected **1116 pass / 0 fail / 10 not checked**
   if the live v2 computes like the proven fixture; any failed line is a finding: bring it to the planner, do not fix.
3. Click any value → its one-line trace opens; a "see ..." link opens the line it names; Back returns.
4. Reload the page → the same draft is shown. In Firebase console: one document in `recorderTemplateValidations` and
   two documents in its `traces`.
5. **Delete draft** → all three disappear in the console. **Run** again and keep that draft for 79C.
6. If any step shows a "permission denied" error, stop and bring the exact message to the planner.
