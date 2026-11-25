# Phase 80I3 — Formula confirmation against the CP (the approver's section)

## Model and effort
**Claude Opus 5.5 · Effort: High**
One existing page with two existing page tests gets a new section; one new pure model; no service, rules or type
change. The hard part is not the code but three silent risks: (1) the section must never show a value the app
calculated (the preparer uses the same page while entering hand values blind, V52); (2) the request sent to
`confirmFormula` must follow the service's rules exactly (description only for a function, reason only from an item's
second confirmation, blanks never sent as text); (3) the existing page tests must keep passing with additions to their
mocks only. STOP if an existing test fails for any reason other than the missing mock functions of Task 3, or if any
fact below is wrong.

## Context for a fresh session
Governing: `docs/PHASE_80D_STATUS.md`, section "Owner rulings for 80I3" (V87-V93, 2026-11-22), and from earlier rounds
V6 (the approver confirms formula by formula that the formula is correct per the lab's Calibration Procedure), V20
(template-set decimals are confirmed in this step), V41 (a CP clause for EVERY formula), V43 / V49 (the approver is
the laboratory manager, permission `templateVerification.approve`), V51 (a description for every custom function),
V52 (blind entry), V54 (a "does not conform" answer is allowed; the conclusion reports it). This phase is 80I3 of the
split V88: the CP confirmation section only. Previous RESULT: `docs/completed/PHASE_80I2C_RESULT.md` (final 314 test
files / 5738 tests, 0 failed, exit 0; tsc 0; build 0; HEAD 4cf4cb4). 80I2C closed 2026-11-22 (V87).

Owner rulings for this phase:
- **V89** The approver may confirm whenever the record is a draft or prepared (as built), in parallel with the
  preparer. The section shows formulas only, never an app value.
- **V90** The CP clause box is pre-filled with the clause of the record's most recent confirmation; the user may change
  it; every formula is confirmed by its own press. No "confirm all".
- Owner agreed the five statements 2026-11-22 11:39 ("ตกลง"), including leave to ADD `getConfirmations` and
  `confirmFormula` to the service mocks of the two existing page tests (Task 3). Planner choices stated to the owner
  and not objected to: the section is visible to every signed-in user, its controls only to holders of
  `templateVerification.approve`; in a draft it comes after the preparer's part, in a prepared record under the
  "Prepared by" line; a "does not conform" row is shown in red.

Verified facts (planner, 2026-11-22, owner's PC, read only, `GIT_OPTIONAL_LOCKS=0`):
- Repo: `feature/trace-ui` 4cf4cb4; worktrees: main and `.claude/worktrees/phase-75-email-code-login-5aad3b`
  (0a77e73); `git status --short` 205 lines before this prompt file (this file adds one: 206 expected, UNVERIFIED —
  report the number).
- Service `src/services/templateVerificationService.ts` (1597 lines):
  - `MAX_VERIFICATION_TEXT_LENGTH = 300` :139; `trimmedText` :468-476 refuses non-text, blank after trimming, or over
    300 characters after trimming.
  - `FormulaConfirmationInput` :152-162: `conforms: boolean`, `cpClause: string`, `description: string | null`,
    `note: string | null`, `reason: string | null`.
  - `getConfirmations(id)` :429-436: every confirmation of the record, sorted by itemKey then n.
  - `confirmFormula(id, itemKey, input, uid)` :1207-1254: record must be 'draft' or 'prepared' (:1221); the itemKey
    must be an inventory item (:1222-1223); a function needs a description (trimmedText), a column or summary must get
    `description: null` (:1224-1229); `note` null or trimmedText (:1215); n = last n + 1 (:1230); n 1 needs
    `reason: null`, n >= 2 a reason (trimmedText) (:1231-1236); returns the stored CpConfirmation.
  - `inventoryOf(record)` :523-525 = `buildCalculationInventory(JSON.parse(record.snapshotJson) as RecorderTemplate)`.
- Types `src/types/templateVerification.ts`: `TemplateVerificationStatus` :30; `TemplateVerification` (snapshotJson,
  planJson, generatedReportJson, conclusionJson, status ...); `CpConfirmation` :134-152 (id, itemKey, n, conforms,
  cpClause, numberFormatJson, description, note, reason, confirmedBy, confirmedAt: Date).
- Inventory `src/services/templateVerification/calculationInventory.ts`: `InventoryItemKind` 'function' | 'summary' |
  'column' :33; `InventoryItem` :52-74 (key, id, label, expression, readable, numberFormat: NumberFormat | null,
  params, kind, order ...); `CalculationInventory` :76-92 (items in calculation order); `buildCalculationInventory`
  :131. `NumberFormat` = { notation: 'fixed' | 'scientific'; decimals: number } (`src/types/index.ts:605-609`).
  Item counts: Force Rev.3 57, Crosshead E2309 Rev.2 46, Crosshead Speed E2658 45 (status file measurement table and
  80G2; fixtures `FORCE_REV3_TEMPLATE` `src/services/__tests__/fixtures/forceIso7500Rev3Template.ts:123`,
  `CROSSHEAD_REV2_TEMPLATE` `crossheadE2309Rev2Template.ts:72`, `CROSSHEAD_SPEED_CERT_TEMPLATE`
  `crossheadE2658CertificateTemplate.ts:115`). The gate re-counts them.
- Firestore rules (deployed since 80I1, never exercised live for confirmations): `cpConfirmations` :658-679, create
  with `templateVerification.approve` while the record is draft or prepared (:660-674); never updated. Nothing to change.
- Page `src/pages/TemplateVerificationPage.tsx` (927 lines): imports :35-57; button classes :60-62; `PREPARE` :64,
  `RANGES` :65; `noPermission(permission)` :67 ("You do not hold the permission '<p>'."); `when(date)` :105;
  `Action` :176; the component :191; `useToast` :195 (`success`, `error: showError`; refusals use
  `showError(message, 10000)` :334); `usePermission` :197-198; `userName(id)` :202-207; `snapshot` (parsed from
  `record.snapshotJson`, any status) :288; `record.status !== 'draft' && <SignedRecord />` :511; the draft block
  :513-618 (`record.status === 'draft' && snapshot && (<> ... </>)`, its last part HandEntrySection /
  PreparerSection :594-616); the record section closes :619. `SignedRecord` :706-719 writes "Prepared by: ..." and
  "Approved by: ...".
- Pattern to copy for a section: `src/pages/TemplateVerificationPreparer.tsx` (271 lines; header comment, own text
  constant `PREPARER_SECTION_TEXT`, button classes, service calls through `templateVerificationService`, toasts).
  Its model `src/services/templateVerification/preparerModel.ts` keeps its own `PREPARER_TEXT_MAX_LENGTH = 300` (:36)
  instead of importing the service.
- Existing page tests that render this page, with fixed service mocks:
  - `src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx` (647 lines): `SVC` :65-75 (no getConfirmations,
    no confirmFormula); `beforeEach` :260-269 resets every SVC function (:263) and sets implementations :265-268;
    holds PREPARE and RANGES only (:261); asserts "Prepared by: Pat Preparer, " / "Approved by: Alex Approver, " inside
    the record section (:599-600) and `getAllByText(NO_PREPARE).length >= 2` (:561).
  - `src/pages/__tests__/phase80i2bPreparerSection.test.tsx` (592 lines): `SVC` :61-78; `beforeEach` :279-297 resets
    every SVC function (:284) and sets implementations :286-296; a record becomes 'prepared' in a test (:393).
  Both use `button(name)` = `getByRole('button', { name })` (exact name) :256 / :273.

The problem: the service can store a formula confirmation (80H) but no screen offers it, so the laboratory manager has
no way to confirm the formulas against the CP, and a verification can never be approved (approve refuses without the
approver's confirmation of every formula, service :1332-1346).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_80I3_PROMPT_CP_CONFIRMATION.md — this file
  - src/services/templateVerificationService.ts :129-164, :419-436, :468-476, :520-526, :1207-1254 — the types,
    getConfirmations and confirmFormula you call; do not change this file
  - src/types/templateVerification.ts :30, :133-152 — CpConfirmation
  - src/services/templateVerification/calculationInventory.ts :33-92, :131-135 — the inventory you list
  - src/pages/TemplateVerificationPreparer.tsx (whole) and src/services/templateVerification/preparerModel.ts :1-60 —
    the section and model pattern to copy
  - src/pages/TemplateVerificationPage.tsx :35-110, :176-215, :280-290, :500-520, :590-625, :700-720 — where the
    section goes
  - src/pages/__tests__/phase80i2bPreparerSection.test.tsx :1-302 — the mocks your page-level test copies; and
    :61-78, :279-297 again for Task 3
  - src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx :60-80, :255-275 — for Task 3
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
which you must not touch); 206 status lines; a dev server, if any, running from C:\Users\seela\Desktop\LIMS-New.

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_80I2C_RESULT.md — final 314 files / 5738 tests, 0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_80I2C_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD is 4cf4cb4 AND that list is empty: do NOT run the suite now; the baseline is the counts above; say so in the
RESULT and show the empty list. Otherwise: report the list, then run npx vitest run --reporter=dot and
npx tsc --noEmit once and record those counts as the baseline. Known flaky tests (pass alone):
phase79dCorrections 3c, phase80dPlatformValidationField "signDossier refuses while the field is null",
phase77WorkEntryPage "summary -> Save". Any other failure: run it alone once, report, and STOP.

## Task 1 — The model (the gate: nothing else starts until its tests pass)
New file src/services/templateVerification/cpConfirmationModel.ts. Pure: imports types only, plus nothing that
reaches Firebase (do NOT import templateVerificationService.ts). Header comment naming 80I3, V6, V20, V41, V51, V52,
V89, V90. It exports:
  1a. CP_TEXT_MAX_LENGTH = 300 (a comment: equal to MAX_VERIFICATION_TEXT_LENGTH, templateVerificationService.ts:139).
  1b. confirmationView(inventory: CalculationInventory, confirmations: CpConfirmation[]) returning
        { rows: CpRow[]; totals: { items: number; confirmed: number; notConforming: number }; unknownKeys: string[] }
      - rows: one per inventory item, in inventory order (items[i].order), with key, kind, label, readable, params,
        numberFormat, latest (the item's confirmation with the highest n, or null) and history (the item's other
        confirmations, n ascending).
      - totals.items = inventory.items.length; confirmed = rows with a latest; notConforming = rows whose latest has
        conforms false.
      - unknownKeys: itemKeys of confirmations that match no inventory item, sorted, without duplicates (expected
        empty; the section lists them if not).
      - It reads nothing but the inventory and the confirmations given. It takes no TemplateVerification, plan, entry
        or app value.
  1c. decimalsText(numberFormat: NumberFormat | null): string —
        null -> "None set on the template"; fixed d -> "Fixed, d decimals"; scientific d -> "Scientific, d decimals"
        (singular "1 decimal" for d = 1).
  1d. prefillClause(confirmations: CpConfirmation[]): string (V90) — the cpClause of the confirmation with the latest
      confirmedAt; on equal times the one later in the given array; "" when there is none.
  1e. A form type CpForm = { conforms: boolean | null; cpClause: string; description: string; note: string;
      reason: string } and confirmBlockers(row: CpRow, form: CpForm, canApprove: boolean,
      status: TemplateVerificationStatus): string[] — every reason the press is refused, in this order, each a full
      sentence (export the sentences in a constant CP_CONFIRMATION_TEXT):
        no permission ("You do not hold the permission 'templateVerification.approve'.");
        status not draft / prepared ("Formulas can be confirmed only while the record is a draft or prepared.");
        conforms null ("Choose whether the formula conforms to the CP.");
        clause blank after trimming, or over 300 after trimming (state the length);
        a function with a blank description, or over 300;
        a note over 300 (a blank note is allowed);
        a row WITH a latest confirmation and a blank reason, or a reason over 300.
  1f. toConfirmationInput(row: CpRow, form: CpForm): FormulaConfirmationInput — conforms as chosen; cpClause trimmed;
      description = trimmed text for a function, null for a column or summary; note = null when blank, else trimmed;
      reason = null when the row has no latest, else trimmed. Throws if confirmBlockers (with permission and a draft)
      would refuse.
      FormulaConfirmationInput is a type exported by the service: import it with `import type` only (no runtime
      import), or declare the same shape locally and add a type-level test that both are assignable to each other.
  Tests: new file src/services/__tests__/phase80i3CpConfirmationModel.test.ts.
  1g. For FORCE_REV3_TEMPLATE, CROSSHEAD_REV2_TEMPLATE and CROSSHEAD_SPEED_CERT_TEMPLATE, with no confirmations: rows
      57 / 46 / 45 (if the inventory gives other numbers, STOP and report them), keys and order = the inventory's,
      totals confirmed 0, unknownKeys [].
  1h. Latest and history: an item with n 1, 2, 3 (given out of order) -> latest n 3, history [1, 2]; totals count it
      once; conforms false in its latest -> notConforming 1, even if n 1 was true; a confirmation of an unknown key ->
      unknownKeys, and no row changes.
  1i. prefillClause: none -> ""; three with different times -> the newest one's clause; two with the same newest time
      -> the later one in the array.
  1j. confirmBlockers: each reason alone (permission, each status, conforms null, clause blank / 301 characters after
      trimming / 300 accepted, function description blank / 301, note 301 / blank accepted, reason required only
      with a latest); a valid form for a column, a summary and a function gives [].
  1k. toConfirmationInput: column -> description null; function -> description trimmed; blank note -> null; first ->
      reason null; with a latest -> reason trimmed; refuses a form confirmBlockers refuses.
  1l. decimalsText for null, fixed 0 / 1 / 3, scientific 2.
  Run this file alone. Nothing else starts until it passes; report the counts.

## Task 2 — The section and the page
2a. New file src/pages/TemplateVerificationCpConfirmation.tsx exporting CpConfirmationSection with props
      { record: TemplateVerification; template: RecorderTemplate; canApprove: boolean; uid: string;
        userName: (uid: string | null) => string }
    `template` is the page's `snapshot` (parsed from record.snapshotJson). Build the inventory with
    buildCalculationInventory(template) (as the service's inventoryOf). Header comment as the 80I2B section's, with a
    BLIND paragraph: this section reads only record.id, record.status and the snapshot; never planJson,
    generatedReportJson, setsJson, conclusionJson, entries or any app value.
    - <section aria-label="Formula confirmation against the CP"> with heading "Formula confirmation against the CP".
    - On mount and after each press: templateVerificationService.getConfirmations(record.id). While loading,
      "Loading confirmations..."; if it fails, a red sentence with the reason inside this section only (the rest of
      the page keeps working) and a "Reload confirmations" button.
    - The totals line (data-testid="cp-totals"): "<confirmed> / <items> formulas confirmed" and, when notConforming >
      0, " · <n> do not conform to the CP" in red.
    - Without canApprove: ONE sentence under the heading, the permission sentence of 1e; rows read only; no form. With
      canApprove but status 'approved' the page does not render the section (2b), so it does not arise here.
    - If unknownKeys is not empty: one red sentence listing them ("Confirmations of formulas not in this template:
      ...").
    - One row per item (data-testid="cp-row"), in inventory order: the label; the kind ("Column", "Summary",
      "Function"); the formula: for a function `name(param, ...)` then the body (`readable`), otherwise `readable`, in
      a monospace block that keeps line breaks and wraps; "Template decimals: " + decimalsText(numberFormat).
    - A row with a latest: "Conforms to the CP" (green) or "Does not conform to the CP" (red row background); "CP
      clause: ..."; the description for a function; the note when not null; "Confirmed by <userName> on <date and
      time>" (the page's date format: duplicate its small `when` function in the new file; do not move it);
      the reason when n >= 2; then the history, oldest first, in a smaller font with the same fields and "(replaced)".
      Do NOT write any text starting with "Prepared by:" or "Approved by:".
    - With canApprove and status draft or prepared, each row has a form:
        * unconfirmed row: the form is shown;
        * confirmed row: a button "Change confirmation" opens the form, with a Reason box; "Cancel" closes it and
          drops its typed text.
      The form: two radio buttons "Conforms to the CP" / "Does not conform", neither chosen at first; a CP clause box;
      for a function a Description box ("What the function does"); a Note box (optional); a Reason box only when
      changing; a button "Confirm formula"; under it every confirmBlockers reason (data-testid="cp-blockers").
      Character counts shown against 300.
    - V90 pre-fill: a CP clause box the user has not typed in shows prefillClause(confirmations) of the latest load;
      once the user types in it, the program never changes that box's text until the press succeeds.
    - The press: confirmFormula(record.id, row.key, toConfirmationInput(row, form), uid). One press at a time for
      the whole section (busy; every Confirm formula disabled while busy). On success: success toast "Formula '<label>'
      confirmed.", reload confirmations, that row's form cleared and closed. On refusal: showError(message, 10000),
      reload confirmations, KEEP every typed text.
    - No "confirm all" button of any kind.
2b. src/pages/TemplateVerificationPage.tsx, targeted edits only:
    - const APPROVE = 'templateVerification.approve' next to PREPARE (:64); `const { hasPermission: canApprove } =
      usePermission(APPROVE);` next to :197-198.
    - Import CpConfirmationSection.
    - Render it ONCE, right after the draft block (after :618, before the record section closes at :619):
        {(record.status === 'draft' || record.status === 'prepared') && snapshot && (
          <CpConfirmationSection record={record} template={snapshot} canApprove={canApprove} uid={uid}
            userName={userName} />
        )}
      So in a draft it follows the preparer's part (whether or not the sets are locked: V89); in a prepared record it
      follows the "Prepared by" line. Not rendered for an approved record (80I3B decides that view).
    - Pass a key that changes with record.id so a different record starts with fresh state.
    - Add one line to the header comment naming 80I3 (V88-V90). Nothing else in the file changes.

## Task 3 — The two existing page tests (owner's leave, 2026-11-22 11:39): ADDITIONS ONLY
In src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx:
  - add `getConfirmations: vi.fn(),` and `confirmFormula: vi.fn(),` to SVC (:65-75);
  - in beforeEach, after the existing implementations (after :268), add
      SVC.getConfirmations.mockImplementation(async () => []);
In src/pages/__tests__/phase80i2bPreparerSection.test.tsx:
  - the same two lines in SVC (:61-78), and the same mockImplementation line in beforeEach after :296.
No other line of either file changes: no assertion edited, removed, weakened or skipped. If any existing test of
either file still fails after these additions, STOP and report the failure and its cause; do not change the test or
work around it in the section.

## Task 4 — New section tests
New file src/pages/__tests__/phase80i3CpConfirmationSection.test.tsx. Render the whole page as
phase80i2bPreparerSection.test.tsx does (copy its mocks and helpers; do not import from it), with FORCE_REV3_TEMPLATE.
Hold APPROVE unless a test says otherwise; uid 'appr1'. A store of confirmations: getConfirmations returns it;
confirmFormula appends a CpConfirmation built from the input (n = last + 1, confirmedBy uid, confirmedAt a fixed
increasing Date) and returns it.
  a. Draft, sets NOT locked: the section is shown with 57 cp-row and "0 / 57 formulas confirmed".
  b. BLIND: a locked, sample-confirmed draft whose planJson, generatedReportJson and conclusionJson contain the marker
     numbers 987654321.123 and the text "APPVALUE_MARKER", and whose entries exist: neither marker appears inside the
     section's DOM. Also: the section does not call getEntries (the call count is the same as on the same page in a
     record without the section's rows; or spy on the section's own calls — say which you used).
  c. Confirm a column: choose "Conforms to the CP", type a clause, press -> confirmFormula called once with
     (record id, the item key, { conforms: true, cpClause: trimmed, description: null, note: null, reason: null },
     'appr1'); the row then shows the clause and "Confirmed by"; the totals read 1 / 57.
  d. V90: after c, every untouched clause box shows c's clause; a box the user typed in before c keeps its text.
  e. A function row: "Confirm formula" disabled with the description reason until a description is typed; the call
     carries the trimmed description.
  f. "Does not conform": the row shows "Does not conform to the CP" and the totals add " · 1 do not conform to the
     CP".
  g. Change confirmation: the Reason box appears; disabled until a reason is typed; the call carries the reason;
     afterwards the row shows the new latest and the earlier one in the history with "(replaced)".
  h. A refusal (confirmFormula rejects with an Error): the message is shown (showError), confirmations are reloaded,
     the typed clause, description and note are still in their boxes.
  i. Without APPROVE: the single permission sentence, no radio, box or Confirm formula button; the rows and an
     existing confirmation are still shown.
  j. Prepared record: the section is shown after the "Prepared by" line, with forms (APPROVE held).
  k. Approved record: no section.
  l. getConfirmations rejects: the red sentence inside the section and "Reload confirmations"; the rest of the page
     (e.g. the record heading) is still shown; pressing Reload calls getConfirmations again.
  m. No "Prepared by:" / "Approved by:" text inside the section in any of the above.

## Task 5 — Final checks
    npx vitest run --reporter=dot      (whole suite — always)
    npx tsc --noEmit                   (always)
    npm run build                      (required — an existing source file is edited)
Read only each run's summary: test files / tests / failed, and the exit code. If anything fails, list the failing
files, run each alone once, and report both results. Do not change them.

## Task 6 — Report
Write docs/PHASE_80I3_RESULT.md with: 1 the pre-work output with HEAD and full paths; 2 the baseline (carried with the
empty list, or run, with counts); 3 the gate: the 1g counts and the model test counts; 4 the files touched with lines
before -> after and LF kept; the page diff (written from the edits if the file is untracked, and say so); the two
Task 3 diffs exactly; 5 the sentences and button labels the section writes; 6 the new tests (counts, names, and how
4b's getEntries check was done); 7 final vitest / tsc / build counts and exit codes; 8 deviations from this prompt
and prompt errors found; 9 what 80I3B (review, approve, approved view) needs from this section; 10 files read beyond
the list, and why.

## Constraints
  - Touch ONLY: new src/services/templateVerification/cpConfirmationModel.ts, new
    src/pages/TemplateVerificationCpConfirmation.tsx, src/pages/TemplateVerificationPage.tsx (Task 2b edits only), the
    additions of Task 3 to the two existing page tests, new src/services/__tests__/phase80i3CpConfirmationModel.test.ts,
    new src/pages/__tests__/phase80i3CpConfirmationSection.test.tsx, and docs/PHASE_80I3_RESULT.md. Anything else,
    stop and ask.
  - Do NOT change templateVerificationService.ts, the types, calculationInventory.ts, firestore.rules, storage.rules,
    the hand-entry or preparer sections, Layout.tsx, App.tsx or the list page.
  - Do NOT modify existing tests beyond the Task 3 additions. If you think you must, stop and explain.
  - Do NOT add dependencies. New and edited files keep LF line endings.
  - No approval, review of a prepared record, approved-record view, correction (80I3B / 80I3C), report (80J), OCR.
  - Do not sign, approve, deploy, commit or push. Do not write to Firebase. Do not touch the worktree
    .claude/worktrees/phase-75-email-code-login-5aad3b.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_80I3_RESULT.md` shows the pre-work as expected, the baseline (carried with the empty list, or run), the
   gate passing with 57 / 46 / 45, only the named files touched, the two Task 3 diffs as additions only, the new tests
   passing, the final suite with no failure other than a known flaky test that passes alone, tsc exit 0, build exit 0.
2. The planner reads the model, the section and the diffs against this prompt, re-counts the rows, and checks the
   BLIND rule in the section's code.
3. The owner, on the dev server (`npm run dev`), signed in with an account that holds `templateVerification.approve`
   (step-by-step instructions come from the planner after VERIFY):
   a. opens a Force verification draft (create one if none): the section "Formula confirmation against the CP" lists
      57 formulas with "0 / 57 formulas confirmed" and no value the app calculated;
   b. confirms one column formula: the row shows the clause, "Confirmed by" his name and the time; 1 / 57;
   c. the next formula's CP clause box already holds that clause;
   d. a function row: Confirm formula stays disabled until a description is typed;
   e. "Change confirmation" on b's row: needs a reason; afterwards the earlier one shows "(replaced)";
   f. signed in as a user without the approve permission: one permission sentence, no form, the rows still shown;
   g. F5: everything still there; then Delete draft: no red sentence.
   Then the owner closes 80I3.
