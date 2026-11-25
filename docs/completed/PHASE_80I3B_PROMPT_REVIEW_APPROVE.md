# Phase 80I3B — Review of a prepared record, Approve with signature, and the approved view

## Model and effort
**Claude Opus 5.5 · Effort: High**
One existing page and one existing section get targeted edits; two new files (a pure model and a section file) and
two new test files; two existing tests change by the owner's leave. No service, rules or type change. The hard parts
are silent: (1) the conclusion shown before approval must be exactly what `approve` will store, and the approved view
must show the STORED conclusion, never a recomputed one; (2) Approve's blockers must mirror the service's refusals so
the button never invites a refusal it could have predicted; (3) the draft pages must not change at all (blind entry,
V52), and five existing page-test files must keep passing. STOP if an existing test other than the two named in
Task 4 fails, or if any fact below is wrong.

## Context for a fresh session
Governing: `docs/PHASE_80D_STATUS.md`, sections "Owner rulings for 80I3B" (V94-V97, 2026-11-23) and "Owner rulings for
80I3" (V91, V93). Also V43 / V49 (the approver is someone other than the preparer, permission
`templateVerification.approve`), V52 (blind entry), V54 (a record may be approved when some steps disagree; the
conclusion says so), V81 (a blank Position blocks signing). Previous RESULT: `docs/completed/PHASE_80I3_RESULT.md`
(final 316 test files / 5767 tests, 0 failed, exit 0; tsc 0; build 0; HEAD 4cf4cb4); its §8.3 and §9 are why Task 4
exists.

Owner rulings for this phase:
- **V91** Before approving, the approver sees: on top the conclusion that will be stored (steps, steps that disagree,
  formulas answered "not per CP"), the calculator used, the Platform Validation Report, the preparer and date; per step
  the readable formula, the values put in, the app value, the hand value(s) with corrections and reasons,
  agree / disagree, and a button to view the calculator photo. An approved record shows the same, read only, with both
  signatures.
- **V93** The owner's check does not approve; approval is covered by automated tests.
- **V94** No live look at the review in this phase (no prepared record exists); the owner checks that the draft pages
  work as before.
- **V95 / Q69 A** Leave to change two existing tests (Task 4) and to ADD `getEntries` and `approve` to one test's
  service mock.
- **V96** An approved record also shows the formula confirmations in full, read only.
- **V97** No "return to preparer".
- Owner agreed the five statements 2026-11-23 09:32 ("ตกลง") and Q69 A at 09:35.

Planner choices (stated here so the owner can object): the preparer and date of V91 are the existing "Prepared by:"
line (`SignedRecord`), not written again (two existing tests find that text with getByText, which fails on two
matches); "both signatures" = the existing "Prepared by:" / "Approved by:" lines (name and date), the drawings are
for the report (80J); without the approve permission the Approve button is not shown, only one sentence.

Verified facts (planner, 2026-11-23, owner's PC, read only, `GIT_OPTIONAL_LOCKS=0`):
- Repo: `feature/trace-ui` 4cf4cb4; worktrees: main and `.claude/worktrees/phase-75-email-code-login-5aad3b`
  (0a77e73, prunable); `git status --short` 210 lines before this prompt file (211 expected after it, UNVERIFIED —
  report the number). No file outside docs/, dist/, node_modules/, .git/ and .claude/ is newer than
  `docs/completed/PHASE_80I3_RESULT.md` (planner `find -newer`).
- Service `src/services/templateVerificationService.ts` (1597 lines), do not change:
  - `approve(id, signature, uid)` :1308-1367. Refuses unless: status 'prepared' (:1322); a confirmed plan (:1323);
    a preparer signature (:1324-1325); uid != preparer (:1326); no entry with enteredBy == uid (:1327-1331); every
    inventory item has a confirmation (:1332-1335); the LATEST confirmation of every item has confirmedBy == uid
    (:1336-1346); `conclusionOf` does not throw (:1347-1352); the record with status 'approved',
    approvedSignature and conclusionJson fits (:1353-1357). Writes status, approvedSignature, conclusionJson
    (:1358-1364). It does NOT refuse disagreeing steps or non-conforming formulas (V54).
  - `checkedSignature` :545-566 (drawing, name, valid date, optional text position, signedByUid == uid);
    `refuseOverSize` :533-542 (`documentBytes(record) > MAX_DOSSIER_DOCUMENT_BYTES`); `getEntries` :419;
    `getConfirmations` :429; `inventoryOf` :523-525; `submitCorrection` refuses unless draft (:1011).
- Firestore rule `isApproval` `firestore.rules:559-569` (never exercised live): prepared -> approved, changed keys only
  status / approvedSignature / conclusionJson / updatedAt / updatedBy, signedByUid == caller != preparer. Unchanged.
- `src/services/templateVerification/verificationRecord.ts` (pure): `compareHandValue` :399, `latestEntries` :435,
  `latestConfirmations` :449, `conclusionOf(plan, entries, confirmations, inventory)` :468-501 (the function approve
  calls; throws a sentence for a step with no hand value or an unconfirmed item).
- `src/services/templateVerification/handEntryModel.ts` (pure): `shownValue` :45 (12 significant digits),
  `StepCard` :127-139, `stepCard(template, inventory, plan, stepNo, entries)` :145 (throws for a step whose earlier
  step has no entry; set, direction, row, label, readable, numeric, functions, inputs, aggregates), `StepResult` :200,
  `stepResults(plan, entries)` :215 (chain by n, latest, appShown, comparison).
- `src/services/templateVerification/preparerModel.ts`: `preparedSignatureRoom` :80-97 (the pattern: measure
  `documentBytes` of the record as the service will store it, with `MEASURED_UPDATED_AT` :69), imports
  `documentBytes, MAX_DOSSIER_DOCUMENT_BYTES` from `../validationDossierBuild` (:22; limit 900_000,
  `validationDossierBuild.ts:51`); `PREPARER_TEXT.positionBlank` :44.
- `src/services/templateVerification/cpConfirmationModel.ts`: `APPROVE_PERMISSION` :37, `confirmationView` :88.
- Types `src/types/templateVerification.ts`: `TemplateVerificationStatus` :30; `VerificationSignature` :33-35;
  `TemplateVerification` :51-89 (calculatorUsed, platformValidationReport, preparedSignature, approvedSignature,
  conclusionJson); `HandEntry` :115-132; `CpConfirmation` :134-152; `VerificationConclusion` :154-164.
- Page `src/pages/TemplateVerificationPage.tsx` (942 lines): header comment :1-34 (BLIND paragraph :23-30); imports
  :36-59; `APPROVE` :67; `noPermission` :70; `when` :108; `canApprove` :202; `userName` :206-211; `handEntries` state
  :224; `load` :235-282; `snapshot` :292; the record section `aria-label="Verification record"` :489;
  `{record.status !== 'draft' && <SignedRecord record={record} />}` :515; the draft block :517-622; the preparer
  section gets `signerName={uid ? userName(uid).trim() : ''}` and
  `signerPosition={currentUser?.position?.trim() ?? ''}` :613-614; the CP section :624-633 (draft or prepared,
  `key={record.id}`); the record section closes :634; `SignedRecord` :721-735 (the only place that writes
  "Prepared by: ..." / "Approved by: ...").
- Section `src/pages/TemplateVerificationCpConfirmation.tsx` (365 lines): props :139-146; `load` :160-171 (sets
  `confirmations`); `open` / `withForms` :179-180; the permission sentence `{!canApprove && <p>...noPermission}`
  :298; forms and "Change confirmation" only under `withForms` (:344-354).
- Hand-entry section `src/pages/TemplateVerificationHandEntry.tsx`: `resultText` :112-117 (the agree / disagree
  words), `viewPhoto` :281-289 (`verificationPhotoUrl(evidence)` then `window.open(url, '_blank', 'noopener')`),
  `StepCardView` :467 (how a step's formula, functions and inputs are laid out), `ResultsTable` :578-689 (hand value,
  app value, result, photo, earlier values with "replaced by ... : reason"). Do not change this file; copy what you
  need.
- Signing: `src/pages/TemplateVerificationPreparer.tsx` `sign` :192-210 and `RecordSignOffModal` use :259-268 (the
  pattern); `RecordSignOffModalProps` `src/modules/recorder/components/RecordSignOffModal.tsx:25-40`.
- Existing page tests that render this page:
  - `src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx` (650 lines): `SVC` :65-77 WITHOUT getEntries and
    approve, mocked without importOriginal (:78); beforeEach :262-273 resets every SVC function; the test
    "a %s record: status, names and dates only; no action buttons" :585-606.
  - `src/pages/__tests__/phase80i2bPreparerSection.test.tsx` (595 lines): has getEntries (:72, :292); a test signs
    and then expects the prepared record's "Prepared by: Pat Preparer, " (about :393-418); waits for
    `queryByRole('status')` to be null (80I3 RESULT §8.3).
  - `src/pages/__tests__/phase80i3CpConfirmationSection.test.tsx` (661 lines): has getEntries (:75, :301); helpers
    `confirmedRecord` :188, `allEntries` :201; test j (prepared) :610-624; test k (approved) :626-638.
  - `src/pages/__tests__/phase80i2HandEntrySection.test.tsx` mocks `../../services/templateVerificationPhoto` (:39).
  - `src/pages/__tests__/phase80i2bListAndMenu.test.tsx`, `phase80i2cHideArchived.test.tsx` (list page).

The problem: a record the preparer has signed shows only "Prepared by: ..." (and the CP section), so the laboratory
manager cannot review the work and there is no way to approve; an approved record shows only two name lines and not
its conclusion.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_80I3B_PROMPT_REVIEW_APPROVE.md — this file
  - src/services/templateVerificationService.ts :419-436, :523-525, :533-566, :1308-1367 — what approve refuses;
    do not change this file
  - src/services/templateVerification/verificationRecord.ts :385-501 — compareHandValue, latestEntries,
    latestConfirmations, conclusionOf
  - src/services/templateVerification/handEntryModel.ts :37-58, :97-260 — shownValue, stepCard, stepResults
  - src/services/templateVerification/preparerModel.ts :1-100 — the room pattern
  - src/types/templateVerification.ts :28-164
  - src/pages/TemplateVerificationPage.tsx :1-70, :196-300, :485-520, :596-640, :715-740
  - src/pages/TemplateVerificationCpConfirmation.tsx :130-185, :290-300, :340-360
  - src/pages/TemplateVerificationHandEntry.tsx :108-118, :278-290, :467-580, :578-690 — layout to copy
  - src/pages/TemplateVerificationPreparer.tsx :120-271 — the signing pattern
  - src/pages/__tests__/phase80i3CpConfirmationSection.test.tsx :1-335 — mocks and helpers your page test copies;
    and :600-661 for Task 4
  - src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx :60-80, :255-275, :580-610 — for Task 4
  Nothing else. Do not survey the codebase.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected: branch
feature/trace-ui at 4cf4cb4; two worktrees (the main folder and .claude/worktrees/phase-75-email-code-login-5aad3b,
which you must not touch); 211 status lines; a dev server, if any, running from C:\Users\seela\Desktop\LIMS-New.

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_80I3_RESULT.md — final 316 files / 5767 tests, 0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_80I3_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD is 4cf4cb4 AND that list is empty: do NOT run the suite now; the baseline is the counts above; say so in the
RESULT and show the empty list. Otherwise: report the list, then run npx vitest run --reporter=dot and
npx tsc --noEmit once and record those counts as the baseline. Known flaky tests (pass alone):
phase79dCorrections 3c, phase80dPlatformValidationField "signDossier refuses while the field is null",
phase77WorkEntryPage "summary -> Save". Any other failure: run it alone once, report, and STOP.

## Task 1 — The model (the gate: nothing else starts until its tests pass)
New file src/services/templateVerification/reviewModel.ts. Pure: no Firebase, do NOT import
templateVerificationService.ts at runtime (`import type` only). Header comment naming 80I3B, V43, V49, V54, V91,
V96. It exports:
  1a. REVIEW_TEXT: every sentence 1c writes (constants, full sentences), including
        notSignedIn 'You are not signed in.';
        noPermission "You do not hold the permission 'templateVerification.approve'.";
        notPrepared 'Only a record the preparer has signed can be approved.';
        positionBlank 'Your Position is blank in User Management. Ask an admin to fill it in, then approve.';
        notLoaded 'The hand values or the formula confirmations are not loaded yet.';
        isPreparer 'You signed this record as its preparer; the approver is someone else.';
        enteredByApprover (steps) 'You entered hand values in this record (steps ...); the approver enters none.';
        unconfirmed (n) '<n> formula(s) not confirmed against the CP yet.';
        notYours (n) 'The latest confirmation of <n> formula(s) is not yours; the approver confirms every formula.';
        tooLarge 'This verification record is too large to hold the approval.';
        busy 'Wait for the current work to finish.'
  1b. reviewSummary(plan: SamplePlan, entries: HandEntry[], confirmations: CpConfirmation[] | null,
        inventory: CalculationInventory) returning
        { stepsTotal; stepsEntered; stepsDisagree: number[]; itemsTotal; itemsConfirmed; itemsNotConforming: string[];
          conclusion: VerificationConclusion | null; problem: string | null }
      - stepsDisagree: steps whose LATEST entry disagrees (compareHandValue with the step's appValue), ascending.
      - itemsConfirmed / itemsNotConforming from the latest confirmation of each item (latestConfirmations);
        0 / [] when confirmations is null.
      - conclusion = conclusionOf(plan, entries, confirmations, inventory) when confirmations is not null and it does
        not throw; otherwise null, and problem = its sentence (or REVIEW_TEXT.notLoaded when confirmations is null).
      So when conclusion is not null it is EXACTLY what approve would store from the same data.
  1c. approveBlockers(args: { record; plan; entries: HandEntry[] | null; confirmations: CpConfirmation[] | null;
        inventory; uid; canApprove; signerPosition; room; busy }): string[] — every reason, in this order, mirroring
      approve :1322-1357: not signed in; no permission; status not 'prepared'; position blank after trimming; entries
      or confirmations null (notLoaded, once); uid == preparedSignature.signedByUid; entries with enteredBy == uid
      (their step numbers, ascending, without duplicates); items without a confirmation (count); items whose latest
      confirmation is not by uid (count); reviewSummary's problem when not one of the above; room <= 0; busy.
      Disagreeing steps and non-conforming formulas are NOT blockers (V54).
  1d. approvedSignatureRoom(record, uid, parts: Omit<VerificationSignature, 'signatureData' | 'signedByUid'>,
        conclusionJson: string): number — as preparedSignatureRoom, but measured with status 'approved',
      approvedSignature (signatureData '', the parts, signedByUid uid), conclusionJson, updatedAt
      MEASURED_UPDATED_AT (declare your own, same value), updatedBy uid. 0 when nothing fits.
  1e. storedConclusion(record): { conclusion: VerificationConclusion | null; problem: string | null } — parses
      record.conclusionJson; null with a sentence when it is null or not a VerificationConclusion (five fields of the
      right kinds).
  Tests: new file src/services/__tests__/phase80i3bReviewModel.test.ts, with FORCE_REV3_TEMPLATE and the plan and
  entries built as phase80i3CpConfirmationSection.test.tsx builds them (copy, do not import from it).
  1f. Every step entered with its app value, every item confirmed (conforms true) by 'appr1': conclusion deep-equals
      conclusionOf of the same data; allAgree true; problem null; stepsTotal / itemsTotal = plan steps / 57.
  1g. One step's latest value wrong (its earlier value right) and one item's latest conforms false (its earlier true):
      stepsDisagree = [that step], itemsNotConforming = [that key], allAgree false; still equal to conclusionOf.
  1h. One step without entry -> conclusion null, problem = conclusionOf's sentence; confirmations null -> notLoaded.
  1i. approveBlockers: each reason alone (all twelve), and [] for a valid case that has a disagreeing step and a
      non-conforming formula (V54).
  1j. approvedSignatureRoom = MAX_DOSSIER_DOCUMENT_BYTES - documentBytes(the record as approve stores it, drawing '')
      for a normal record; 0 for a record whose setsJson is padded to the limit.
  1k. storedConclusion: valid JSON -> the object; null -> problem; '{"a":1}' -> problem; not JSON -> problem.
  Run this file alone. Nothing else starts until it passes; report the counts.

## Task 2 — The review section, the approve section and the page
2a. New file src/pages/TemplateVerificationReview.tsx exporting ReviewSection and ApproveSection. Header comment:
    80I3B, V91, V94, V96, V97, and a BLIND paragraph: this file is rendered only for a prepared or approved record
    (every step has been entered), so it may show app values; the page never renders it for a draft.
    ReviewSection props { record; template (the page's snapshot); userName; onEntriesLoaded?(entries | null) }:
    - <section aria-label="Review of the verification">, heading "Review of the verification".
    - Loads templateVerificationService.getEntries(record.id) on mount ("Loading hand values..." while loading,
      NOT with role="status"); on failure a red sentence and "Reload hand values"; calls onEntriesLoaded.
    - The summary block (data-testid="review-summary") on top:
        prepared: from reviewSummary (the confirmations come from props, see 2c): "<stepsTotal> steps, <n> do not
          agree" with the step numbers; "<itemsConfirmed> / <itemsTotal> formulas confirmed against the CP,
          <n> not per CP" with their labels; then, when conclusion is not null, "Conclusion that will be stored:
          all steps agree and every formula conforms to the CP" or "... : NOT all agree" (red); when null, the
          problem sentence.
        approved: from storedConclusion ONLY (never reviewSummary): "Stored conclusion: ..." with the same fields;
          a problem sentence in red when it cannot be read.
      Then "Calculator used: <text or —>" and "Platform Validation Report: <text or —>". Do NOT write text starting
      with "Prepared by:" or "Approved by:" anywhere in this file (SignedRecord already shows them).
    - One block per plan step, in step order (data-testid="review-step"): from stepCard (with every entry, so no
      blind refusal) the set, direction, row, label, the readable formula (data-testid="review-formula", monospace,
      keeps line breaks), the functions called with their bodies, the inputs table (value, name, from, shown
      value) and the aggregates' values; from stepResults the hand value, the app value (appShown), the result in
      the words of resultText (copy it), the photo cell ("View photo" button or "No photo"), entered by and when,
      and every earlier value of the chain with "replaced by <id> on <date> by <name>: <reason>". A step whose
      card or result cannot be built shows its sentence in red instead; the rest still shows.
    - "View photo": verificationPhotoUrl(evidence) then window.open(url, '_blank', 'noopener'); a failure shown in
      red in this section. No other button in ReviewSection except "Reload hand values".
    - No form, no input, no role="status".
    ApproveSection props { record; template; entries: HandEntry[] | null; confirmations: CpConfirmation[] | null;
      canApprove; uid; signerName; signerPosition; onChanged: () => Promise<void> }, rendered only for a prepared
      record:
    - <section aria-label="Approval">, heading "Approval".
    - Without canApprove: only REVIEW_TEXT.noPermission; no button.
    - With canApprove: a button "Approve" disabled while approveBlockers (room from approvedSignatureRoom with
      JSON.stringify(reviewSummary(...).conclusion) when not null) gives any reason; the reasons listed under it
      (data-testid="approve-blockers").
    - Press: RecordSignOffModal titled `Approve verification ${record.id}`, signerName, signerPosition. On confirm:
      measure again with the signature's parts (as the preparer's sign); too large -> the sentence, no call.
      Otherwise templateVerificationService.approve(record.id, { ...signature, signedByUid: uid }, uid);
      success toast `Verification ${record.id} approved.`; refusal: the message in red in this section and
      showError(message, 10000), the modal closed, nothing else changes; then await onChanged() either way.
2b. src/pages/TemplateVerificationCpConfirmation.tsx, targeted edits only:
    - an optional prop onConfirmationsChange?: (confirmations: CpConfirmation[] | null) => void, called with what
      each load sets (the list, or null on failure);
    - :298 becomes `{!canApprove && open && ...}` (no permission sentence for an approved record).
    Nothing else changes; its BLIND rule stands (it still never reads planJson, entries or app values).
2c. src/pages/TemplateVerificationPage.tsx, targeted edits only:
    - state `cpConfirmations` (CpConfirmation[] | null) and `reviewEntries` (HandEntry[] | null), reset when
      record.id changes;
    - pass onConfirmationsChange={setCpConfirmations} to the CP section; render the CP section also for an approved
      record (condition :624 becomes draft, prepared or approved; key unchanged);
    - for a record whose status is not 'draft' and snapshot is set: right after SignedRecord (:515),
      <ReviewSection key={record.id} ... onEntriesLoaded={setReviewEntries} /> receiving the confirmations for its
      summary (add a prop `confirmations` to ReviewSection for that); after the CP section, for a prepared record
      only, <ApproveSection key={record.id} ... entries={reviewEntries} confirmations={cpConfirmations}
      signerName / signerPosition as :613-614 onChanged={async () => { await load(); }} />;
    - extend the header comment's BLIND paragraph with one sentence: the review section and the approval are
      rendered only for a prepared or approved record.
    Nothing else in the page changes; the draft block :517-622 is untouched.

## Task 3 — New page tests
New file src/pages/__tests__/phase80i3bReviewApprove.test.tsx. Render the whole page as
phase80i3CpConfirmationSection.test.tsx does (copy its mocks and helpers; do not import from it); add `approve` to
the SVC mock and mock ../../services/templateVerificationPhoto as phase80i2HandEntrySection.test.tsx :39 does.
FORCE_REV3_TEMPLATE; a prepared record (preparer 'prep1') with every step entered by 'prep1' (number steps with a
photo), calculatorUsed and platformValidationReport set, and every item confirmed by 'appr1'; uid 'appr1' with
APPROVE and Position 'Laboratory manager' unless a test says otherwise.
  a. The review region is after the "Prepared by:" line; the summary shows the step total, "0 do not agree",
     "57 / 57 formulas confirmed against the CP, 0 not per CP", "all steps agree"; calculator and report texts; one
     review-step per plan step, each with its formula, inputs table, hand value, app value and "Agrees".
  b. A corrected step shows the earlier value and the reason; "View photo" calls verificationPhotoUrl with that
     entry's evidence and window.open with the URL.
  c. One disagreeing step and one "not per CP" formula: both listed, "NOT all agree"; Approve still enabled (V54).
  d. Approve disabled with exactly one reason each for: uid = 'prep1'; an entry by 'appr1'; one item unconfirmed;
     one latest confirmation by 'other'; a blank Position; getConfirmations rejects (notLoaded). Without APPROVE:
     the Approval section shows only the permission sentence, no Approve button.
  e. Press Approve: the modal titled "Approve verification <id>"; confirming calls approve once with
     (id, { signatureData, signerName, signedDate, signerPosition: 'Laboratory manager', signedByUid: 'appr1' },
     'appr1'); the toast; after the reload the record shows "Approved by:" and no Approval section.
  f. approve rejects: the message in the Approval section and the toast; the record is still prepared.
  g. Approved record whose conclusionJson says stepsDisagree [<a step that agrees by the entries>] and allAgree
     false: the summary shows that step and "NOT all agree" (the stored one, not recomputed); both name lines; the
     CP section shows 57 rows with no radio, no text box, no "Confirm formula", no "Change confirmation" and no
     permission sentence (with and without APPROVE); no Approval section; inside the record section every button is
     "View photo" or "Reload hand values".
  h. A draft (locked, sample confirmed): no review region and no Approval region.
  i. No text starting with "Prepared by:" or "Approved by:" inside the review or approval regions; no element with
     role="status" once loading is done.

## Task 4 — Two existing tests (owner's leave V95 / Q69 A, 2026-11-23)
4a. src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx:
    - ADD `getEntries: vi.fn(),` and `approve: vi.fn(),` to SVC (:65-77) and, in beforeEach after :272,
      `SVC.getEntries.mockImplementation(async () => []);`.
    - In the test :585-606 ONLY: rename it to 'a %s record: names and dates; no button that changes the record
      without the approve permission' and replace `expect(within(section).queryAllByRole('button')).toHaveLength(0);`
      (:600) with an assertion that every button inside the record section is named "View photo" or
      "Reload hand values". Every other line of that test stays (status text, Prepared by / Approved by, the five
      absent buttons).
4b. src/pages/__tests__/phase80i3CpConfirmationSection.test.tsx test k ONLY (:626-638): rename it to
    'k: an approved record: the section read only' and replace its two last assertions (no region, getConfirmations
    not called) with: the region is shown with 57 cp-row; getConfirmations was called; no radio, no text box, no
    "Confirm formula" and no "Change confirmation" inside it; no permission sentence. Keep its first expectation
    ("Approved by: Alex Approver, ").
No other line of either file changes: no other assertion edited, removed, weakened or skipped. If any other existing
test fails, STOP and report the failure and its cause; do not change the test or work around it.

## Task 5 — Final checks
    npx vitest run --reporter=dot      (whole suite — always)
    npx tsc --noEmit                   (always)
    npm run build                      (required — existing source files are edited)
Read only each run's summary: test files / tests / failed, and the exit code. If anything fails, list the failing
files, run each alone once, and report both results. Do not change them.

## Task 6 — Report
Write docs/PHASE_80I3B_RESULT.md with: 1 the pre-work output with HEAD and full paths; 2 the baseline (carried with
the empty list, or run, with counts); 3 the gate: the model test counts; 4 the files touched with lines before ->
after and LF kept; the page and CP section diffs (written from the edits if the files are untracked, and say so); the
two Task 4 diffs exactly; 5 the sentences and button labels the new file writes; 6 the new tests (counts, names);
7 final vitest / tsc / build counts and exit codes; 8 deviations from this prompt and prompt errors found; 9 what
80I3C (correction of an approved record) needs from this phase; 10 files read beyond the list, and why. Then move
nothing: the planner moves closed phases' files.

## Constraints
  - Touch ONLY: new src/services/templateVerification/reviewModel.ts, new src/pages/TemplateVerificationReview.tsx,
    src/pages/TemplateVerificationPage.tsx (Task 2c edits only), src/pages/TemplateVerificationCpConfirmation.tsx
    (Task 2b edits only), the Task 4 edits, new src/services/__tests__/phase80i3bReviewModel.test.ts, new
    src/pages/__tests__/phase80i3bReviewApprove.test.tsx, and docs/PHASE_80I3B_RESULT.md. Anything else, stop and ask.
  - Do NOT change templateVerificationService.ts, the types, verificationRecord.ts, handEntryModel.ts,
    preparerModel.ts, cpConfirmationModel.ts, firestore.rules, storage.rules, the hand-entry or preparer sections,
    RecordSignOffModal, Layout.tsx, App.tsx or the list page.
  - Do NOT modify existing tests beyond Task 4. If you think you must, stop and explain.
  - Do NOT add dependencies. New and edited files keep LF line endings.
  - No correction of an approved record (80I3C), no "return to preparer" (V97), no report (80J), no change to the
    draft pages.
  - Do not sign, approve, deploy, commit or push. Do not write to Firebase. Work only in the local folder
    C:\Users\seela\Desktop\LIMS-New; never on GitHub or a cloud copy. Do not touch the worktree
    .claude/worktrees/phase-75-email-code-login-5aad3b.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_80I3B_RESULT.md` shows the pre-work as expected, the baseline (carried with the empty list, or run),
   the model gate passing, only the named files touched, the two Task 4 diffs limited to what Task 4 names, the new
   tests passing, the final suite with no failure other than a known flaky test that passes alone, tsc exit 0,
   build exit 0.
2. The planner reads the model, the new section file and the diffs against this prompt, checks that the approved view
   reads only the stored conclusion, and that nothing new renders for a draft.
3. The owner, on the dev server (`npm run dev`), checks that the draft pages work as before (V94; step-by-step
   instructions come from the planner after VERIFY): open a Force verification draft; the test data, hand values,
   preparer part and "Formula confirmation against the CP" look as before; no "Review of the verification" and no
   "Approval" on a draft. Then the owner closes 80I3B.
