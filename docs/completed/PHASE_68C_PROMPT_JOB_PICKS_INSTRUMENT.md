# Phase 68C — Job form picks the instrument from the customer's register

## Model and effort
**Claude Opus 5.5 · Effort: High**
Additions to `JobModal.tsx`, the main job form, which is in daily use and already has six test files that render it.
The hard part is filling the right job-item fields without touching the calibration type. Getting that wrong would
silently change which calibration a row is for. STOP and report, rather than work around it, if Task 1 finds:
- that the job item (`Equipment`) has a field for the machine's own name, separate from `name`;
- that `name` is not the calibration type (looked up by `getConfigByEquipmentName`);
- that `buildInstrumentList` / `subscribeToCustomerInstruments` / `findInstrumentByDossierKey` / `saveCustomerInstrument` /
  `missingRequiredFields` have different signatures from the ones described below.

## Context for a fresh session
Governing files: `docs/PHASE_68D_STATUS.md` (rulings R1–R24), `docs/completed/PHASE_68_RESULT.md`,
`docs/completed/PHASE_55_RESULT.md` (Item Search, the pattern this phase follows).
These facts come from those RESULT files. JobModal has been edited in later phases (56–69), so **every JobModal line number
below is stale. Task 1 finds the real lines by name.**
- `Equipment` (job item) `src/types/index.ts:103-133`: `assetTag?` :110, `machineLocation` :114; also `name`,
  `manufacturer`, `model`, `serialNumber` (68 RESULT §2).
- **A job item has no machine-name field. Its `name` is the calibration type** (e.g. "Force", "Crosshead Speed").
  68 RESULT §6.4. So an unsaved register instrument is listed under its calibration-type name.
- `src/services/customerInstrumentList.ts`: `INSTRUMENT_FIELDS` (10 labels of R2), `REQUIRED_INSTRUMENT_FIELDS`,
  `dossierKeyOf`, `missingRequiredFields`, `buildInstrumentList(customerCode, rows, instruments)` →
  `{ items, noSerialRows }`. Each item has `serialKey`, `instrument | null`, `display` (stored values, else values from the
  newest job row), and `missing`. 68 prompt Task 2, 68 RESULT §5.
- `src/services/customerInstrumentService.ts`: `subscribeToCustomerInstruments(customerCode, cb)`,
  `findInstrumentByDossierKey(key, exceptId = null)`, `saveCustomerInstrument(input, existingId)` (it sets
  createdAt/createdBy/updatedAt/updatedBy itself). 68 RESULT §5–6.
- `src/services/customerEquipmentHistory.ts`: `buildEquipmentRows` makes the rows; `serialKeyOf` :137-141.
  `CustomerDetailPage.tsx` builds its list as `buildEquipmentRows(...)` filtered by customerCode, then `buildInstrumentList`
  (68 RESULT §2, §5: :112-130). The Job form must build the list the same way. The arguments of `buildEquipmentRows` are
  unverified, so Task 1 reads them.
- Instrument page Save refuses a duplicate Dossier No. with:
  `Dossier No. "<value>" is already used by serial <serial> of customer <code>.` (68 prompt Task 4.3).
- `firestore.rules` customerInstruments create needs signed-in user + non-empty `customerCode`. No rule change in this phase.
- Item Search (Phase 55) in JobModal: `loadPreviousJobs` + effect (loads ALL jobs once per form that has a customer code,
  via `jobService.getAllJobs`, inside try/catch), `itemSearchBlockedReason` (no customer code → "Pick the customer from
  the customer list first"; row has a certificate number → "This item already has a certificate number"; form disabled),
  `openItemSearch`, `<ItemSearchPopup>` rendered when `itemSearchRow !== null`. Buttons: card layout magnifier icon
  before Duplicate, table layout "Find" before "Dup". 55 RESULT §4.
- JobModal is rendered by five test files (phase48c, phase49c, phase50h3, CertificateNumberGenerateControl,
  JobAssignmentModal), plus the wiring tests in `ItemSearchPopup.test.tsx`. The jobService mock in those five has no
  `getAllJobs`. 55 RESULT §3, §5.
- Last suite: 270 files / 4832 tests, exit 0 (68D RESULT §4).

**Problem:** staff type the instrument's details into every job by hand. The register (Phase 68) now holds them. The Job form
should fill a row from the customer's register and let staff register a new instrument without leaving the job.

**Owner rulings for this phase (2026-11-04):**
- **R25** Picking from the register is optional. Typing by hand works as today.
- **R26** Picking fills Manufacturer, Model, Serial No., Asset Tag and Location into the job item. Staff may still edit them in
  the job, and that edit does NOT change the register (R8). The row's Name (calibration type) is never changed by a pick.
- **R27** Registering a new instrument from the job requires every required field (R2), with the same Dossier No. check as the
  instrument page (R3). It is saved to the register at once and stays there even if the job is then cancelled.
- **R28** "Pick from register" is a separate button next to Item Search. Item Search is unchanged.

**Planner design decisions (yours to implement, not to re-decide):**
- Same blocking as Item Search: reuse `itemSearchBlockedReason` for the new button, with the same tooltips.
- The register is loaded only when the popup opens: subscribe on open, unsubscribe on close. Job rows come from the jobs that
  Item Search already loads. If those jobs failed to load, the popup retries them the same way Item Search does. The five
  existing JobModal test files never open the popup, so they never touch the register.
- Popup list = `buildInstrumentList(...).items` for the job's customer code (`noSerialRows` are left out). Rows are sorted as
  the function returns them. Columns: Name | Serial No. | Manufacturer / Model | Location, with an "Incomplete" badge when
  `missing` is non-empty. A filter box matches Name or Serial No., ignoring letter case.
- Fill = values from `display`: manufacturer, model, serialNumber, assetTag, location → `machineLocation`. If any of those five
  fields in the row is non-empty, ask first: `Replace Manufacturer, Model, Serial No., Asset Tag and Location in Item <n> with
  instrument <serial>?` (window.confirm, same as Item Search). Cancel leaves the row unchanged.
- "+ Register new instrument" in the popup opens a form with the 10 fields of R2 (labels from `INSTRUMENT_FIELDS`), pre-filled
  from the row's serialNumber, manufacturer, model, assetTag, machineLocation. Save refuses:
  (a) missing required fields → message naming the labels (`missingRequiredFields`);
  (b) a STORED instrument of this customer already has the same serialKey →
      `Serial No. "<value>" is already in this customer's register — pick it from the list.`
      An instrument that exists only from job rows (`instrument === null`) is allowed: saving creates its document, the same as
      saving it on the instrument page;
  (c) `findInstrumentByDossierKey(dossierKeyOf(value))` returns a document → the instrument page's message.
  On success: `saveCustomerInstrument(input, null)` with this customer's code, then fill the row from the saved values (no
  second confirm), then close the popup. Save is disabled while saving. On failure: `Could not save the instrument.`
- Pure logic lives in a new `src/utils/instrumentPick.ts`. The popup goes in a new `src/components/InstrumentPickPopup.tsx`.
  JobModal gets additions only.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_68C_PROMPT_JOB_PICKS_INSTRUMENT.md — this file (rulings and design are binding)
  - src/components/JobModal.tsx — Item Search state/handlers, the popup render, the two button spots (find them by name)
  - src/components/ItemSearchPopup.tsx — popup pattern to follow (layout, overlay click, Cancel)
  - src/components/__tests__/ItemSearchPopup.test.tsx — the JobModal mocks to copy for wiring tests; do not edit
  - src/services/customerInstrumentList.ts, src/services/customerInstrumentService.ts — use as they are
  - src/services/customerEquipmentHistory.ts — buildEquipmentRows signature, serialKeyOf
  - src/pages/CustomerDetailPage.tsx :112-130 — how the list is built today (copy that, do not edit the page)
  - src/types/index.ts :103-133 — Equipment
Do NOT survey other files. This prompt is the map.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui. Work ONLY in C:\Users\seela\Desktop\LIMS-New.
Never move work to GitHub or any cloud copy. Do not commit. A dirty tree is normal. Save `git status --short` to a
scratch file for the end comparison.

## Task 1 — Gate (nothing else starts until this is reported)
1. Table: every fact in "Context" → real file:line → match yes/no. JobModal facts: give today's real lines.
2. Answer with evidence: does `Equipment` have any field for the machine's own name besides `name`? Is `name` the
   calibration type passed to `getConfigByEquipmentName`? (Either answer against this prompt → STOP.)
3. Exact signatures of buildEquipmentRows, buildInstrumentList, subscribeToCustomerInstruments (does it return an
   unsubscribe function?), findInstrumentByDossierKey, saveCustomerInstrument (input shape), missingRequiredFields.
   Any mismatch with Context → STOP.
4. Run the six JobModal-rendering test files (five + ItemSearchPopup.test.tsx) and the full suite
   (`npx.cmd vitest run --testTimeout=30000`) as the baseline. Record files/tests/exit.

## Task 2 — Tests first
New `src/components/__tests__/InstrumentPickPopup.test.tsx`. Write it before the code, run it alone, and record the failure.
Pure (instrumentPick.ts):
  1 choices: two jobs of customer C1 with the same serial (' ab1 ' / 'AB1') + one stored doc for another serial → 2 items;
    another customer's rows are excluded; empty-serial rows are excluded
  2 fill values: display → {manufacturer, model, serialNumber, assetTag, machineLocation}; `name` is not in the result
  3 needs-confirm: false when all five row fields are empty (whitespace counts as empty), true when any one is set
  4 filter: matches name or serial, ignoring case; empty text returns all
  5 register check (b): a stored instrument with the same serialKey → refused; a job-only instrument (instrument null) → allowed
Popup (render tests, register service mocked):
  6 lists items with the Incomplete badge; clicking one calls onPick with the fill values
  7 Register form: missing required fields → message names the labels, save not called
  8 Register form: duplicate Dossier (mock returns a doc) → the instrument-page message, save not called
  9 Register form: success → saveCustomerInstrument called with customerCode and null, onPick called with the saved values
JobModal wiring (copy the mocks from ItemSearchPopup.test.tsx):
 10 the new button is disabled with "Pick the customer from the customer list first" when there is no customer code
 11 picking fills the five fields and leaves the row's Name unchanged

## Task 3 — Code
- `src/utils/instrumentPick.ts` (new, pure): the helpers that tests 1–5 need.
- `src/components/InstrumentPickPopup.tsx` (new): list mode + register mode as in "Planner design decisions". Title
  `Pick instrument — Item <n>`. Overlay click / Cancel closes the popup only, not the Job form.
- `src/components/JobModal.tsx` — additions only:
  state for the open row; open handler (blocked by `itemSearchBlockedReason`; confirm before overwrite happens on pick);
  the subscription while the popup is open; the fill that sets only the five fields on that row;
  the popup render next to `<ItemSearchPopup>`; a button "Register" with title "Pick this item's instrument from the
  customer's register", placed directly after the Item Search button in BOTH the card layout and the table layout.
  Do not change Item Search, duplicateEquipment, saving, certificate numbers or attachments.

## Task 4 — Checks
Run in this order and record each one: the new test file; the six JobModal test files; the full suite; then
`npx.cmd tsc --noEmit -p tsconfig.json`; then `npm.cmd run build`. A failure that is not the known worker RPC timeout → fix
your code, never the test.

## Task 5 — Report
Write docs/PHASE_68C_RESULT.md containing:
  - pre-work output (branch, worktree, node processes with full paths)
  - the Task 1 gate table and the answers to 1.2 and 1.3
  - test-first failure output, then the pass result
  - baseline vs final: files / tests / exit for the suite, the six JobModal files, tsc, build
  - every file changed with post-edit line ranges
  - `git status --short` compared with the saved baseline (only the allowed files may differ)
  - every fact in this prompt that turned out wrong
  - judgement calls the owner should check
  - the owner's browser checks from "Done when" below, in Thai
In docs/PHASE_68D_STATUS.md set the 68C row to "built, not verified" and add R25–R28 under a heading
"Owner rulings (2026-11-04, Phase 68C)". Change nothing else in that file. Do not rename or move it.

## Constraints
  - Touch ONLY: src/utils/instrumentPick.ts (new), src/components/InstrumentPickPopup.tsx (new),
    src/components/__tests__/InstrumentPickPopup.test.tsx (new), src/components/JobModal.tsx (additions only),
    docs/PHASE_68C_RESULT.md (new), docs/PHASE_68D_STATUS.md (as stated). Anything else, stop and ask.
  - Do NOT edit customerInstrumentList.ts, customerInstrumentService.ts, customerEquipmentHistory.ts,
    CustomerDetailPage.tsx, CustomerInstrumentPage.tsx, ItemSearchPopup.tsx, previousCertificates.ts, any rules file.
  - Do NOT add fields to the job item. Dossier No., Type and Software are NOT copied into the job (R8).
  - Do NOT change the row's Name / calibration type / equipmentTypeId on a pick.
  - Do NOT touch Service Request, the customer portal, Follow-up, certificates or PDFs.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT deploy. Do NOT commit. Do NOT write to Firestore/Storage.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
RESULT shows: pre-work correct, test failed first then passed, suite and the six JobModal files still green, tsc and build
exit 0, only the allowed files changed. Then the owner checks in the browser (no rules deploy needed):
1. A new Job with no customer picked: the "Register" button can't be pressed, and hovering it shows "Pick the customer from the customer list first".
2. Pick a customer, then press "Register" on an item. The popup lists the same instruments as the customer page, with Incomplete
   badges, and typing part of a serial filters the list.
3. Pick an instrument. Manufacturer, Model, S/N, Asset Tag and Location fill in. The item's calibration type does not change.
   On a row that already has values, it asks first.
4. Change Location in the job and save. The instrument page still shows the old Location.
5. "+ Register new instrument": leave Dossier No. empty and it refuses. Use a Dossier No. that already exists and it refuses
   with the same message as the instrument page. Fill everything correctly and the row is filled, the instrument appears
   on the customer page.
6. Item Search still works as before, in both card and table layouts.
