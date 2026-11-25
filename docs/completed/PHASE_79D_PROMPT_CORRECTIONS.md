# Phase 79D — Template Validation Record: corrections of a signed record

## Model and effort
**Claude Opus 5.5 · Effort: High**

The storage of a correction exists since Phase 79A (`startCorrection`, `saveCorrectionDraft`). This phase adds the
owner's rules for it and the screen to do it. The work is edits to files with existing callers and tests, so High.
The hard part is Task 1. A signed validation record can never be changed or deleted. If a correction is started from
the wrong record, or a reset re-uses a version number that signed evidence names, the wrong chain becomes permanent and
nothing on screen looks wrong. Task 1 proves the refusals before any screen is built.
STOP, do not work around it, if: the Firestore rules would refuse the new `correctionReason` field or a copied
deviation list (the rules are NOT changed in this phase); or any existing test other than the three named in Task 1d
fails.

## Context for a fresh session
- Series status and every owner ruling: `docs/PHASE_79R_STATUS.md` (R11, R15, R21, R22, R25 and R35–R40 for this
  phase). Previous RESULTs: `docs/completed/PHASE_79A_RESULT.md` §8.2 items 7 and 8 (the two problems this phase
  fixes), `docs/completed/PHASE_79C_RESULT.md` §8 item 7, `docs/completed/PHASE_79R_RESULT.md` (tests 288 / 5157).
- Branch `feature/trace-ui` (`.git/HEAD`, read by the planner 2026-11-12). Many uncommitted files: the owner commits
  himself. Do not commit, do not ask him to, work only in the local folder `C:\Users\seela\Desktop\LIMS-New`.
- Governing: `docs/adr/ADR-018-recorder-template-validation.md` D11 (:201-236; the 79A amendment :210-232, the 79R
  note :234-236), D7 (the validation record gates nothing).

Verified facts (planner read, 2026-11-12):
- `src/services/validationDossierService.ts` (555 lines): `startCorrection` :357-374 builds
  `${templateId}_v${version}_c${n}`, n = 1 + the highest correctionNo of that version (:365), from the CURRENT
  published version (`versionEvidence` :315, :363). It refuses only a draft (:359-361). `writeDraft` :234: in mode
  'correction' it refuses an id that exists (:246-248) and a `supersedes` that is not signed or not the same template
  version (:249-255); the new draft gets `deviations: []` (:281, `kept` is null for a correction).
  `saveCorrectionDraft` :381-391. `setDeviations` :432. `signDossier` :463. `deleteDraft` :510. `listDossiers`
  :525-530 (a query, outside any transaction). Exported object :545-555.
- `src/types/validationDossier.ts:56-72` `ValidationDossier`. Literal `ValidationDossier` objects exist in tests:
  `phase79aDossierStorage.test.ts:577`, `phase79bDossierScreen.test.tsx:94`, `phase79cDeviationsSigning.test.tsx:590`.
  A new REQUIRED field would break tsc there; so the new field is optional in the type (Task 1a).
- `validationDossierService.ts:60` imports `recorderTemplateService`. So `recorderTemplateService` must not import
  the dossier service (circular): the reset check is injected, exactly as the record count already is
  (`recorderTemplateService.ts:701-705`; its reason in the doc comment above it, and in
  `RecorderTemplateBuilderPage.tsx:966-976`).
- `resetTemplateVersion` `recorderTemplateService.ts:701-775`: record count checked, versions listed, record count
  checked again, then one transaction deletes every version and sets `version: 0`. `TemplateVersionResetBlockedError`
  :59-75. Existing callers with 3 arguments: `RecorderTemplateBuilderPage.tsx:990-994` and the tests in
  `src/services/__tests__/recorderTemplateService.test.ts` and `calibrationRecordService.test.ts`.
- `firestore.rules:360-444`, the validation record block: create requires draft, no signature, createdBy/updatedBy =
  caller, and either a first record or a correction of a signed record of the same template version (:395-413,
  :416-421). Update (:422-433) fixes templateId, version, correctionNo, supersedes, createdAt, createdBy and needs the
  stored status 'draft'. No rule lists the allowed fields (no `keys().hasOnly`). So the planner reads that a new field
  and a non-empty deviation list on create are accepted. Unverified against a real Firestore: confirm by reading the
  block; if anything refuses them, STOP.
- `src/pages/TemplateValidationPage.tsx` (951 lines): header :1-16 (":16 No corrections here (79D)"); `load` :123-156
  reads `getDossier(`${templateId}_v${latest.version}`)` and `listDossiers` and calls every other record `others`;
  unsaved-change state :165-173 (`deviationsChanged`); `signBlockedBy` :187-211; `run` :227-245 always calls
  `saveDraft`; `remove` :247-260; action buttons :393-412; "Delete draft" alone :413-419; "Other validation records"
  table :421-440; `DossierSection` from about :495.
- `phase79bDossierScreen.test.tsx:470` `actionButtons()` only looks for the button names in its own fixed list; :500
  expects `getDossier` called with the `_v2` id; :572-578 a signed record shows no action button from that list.

The problem: a signed validation record cannot be corrected on screen, and the storage would allow two wrong things
(79A RESULT §8.2): (7) after `resetTemplateVersion`, `_v1` names another snapshot, so a correction of the old signed
`_v1` would test the NEW v1 and claim to correct the old one, and the new v1 could never get its own record; (8) any
signed record of a version can be corrected again, so the history forks.

Owner rulings for this phase (2026-11-12):
- **R35** No reset of a template that has a signed validation record (any version, any correctionNo). Consequence
  accepted: such a template is never reset again; a change is a new published version.
- **R36** Only the NEWEST signed record of a version may be corrected, and only while no correction draft of that
  version is open. The history is one line: `_v2` -> `_v2_c2` -> `_v2_c3`.
- **R37** A correction needs a written reason before it starts. The reason may be changed while the correction is a
  draft, is kept unchanged when it is signed, is shown on screen, and will be printed in the Phase 80 PDF.
- **R38** A correction draft starts with a copy of the corrected record's deviations (then edit, remove, add).
- **R39** The screen warns before Run again or Delete draft throws away unsaved changes (deviations or the reason).
- **R40** The owner approves changing ONLY the three 79A tests named in Task 1d. No other existing test is changed.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_79D_PROMPT_CORRECTIONS.md — this file (its Context section is the map: do not re-survey)
  - src/services/validationDossierService.ts — the service you change (whole file)
  - src/types/validationDossier.ts:56-72 — the type you change
  - firestore.rules:360-444 — read only: confirm it accepts what Task 1 writes (see Context)
  - src/services/recorderTemplateService.ts:55-80 and :660-775 — resetTemplateVersion and its error
  - src/pages/RecorderTemplateBuilderPage.tsx:960-1010 — the only caller of resetTemplateVersion
  - src/pages/TemplateValidationPage.tsx — the screen you change (whole file)
  - src/services/__tests__/phase79aDossierStorage.test.ts:660-900 — the fake service setup and the three tests of 1d
  - src/services/__tests__/phase79cDeviationsSigning.test.tsx — how the 79C page tests render the page and mock the
    service (copy that pattern for the new page tests; do not change the file)
  - docs/adr/ADR-018-recorder-template-validation.md:201-236 — D11, where the note of Task 4 goes

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui. The worktree
.claude/worktrees/phase-75-email-code-login-5aad3b exists and is left alone.
Then run the full test suite and `npx tsc --noEmit` once and record the counts
(expected 288 files / 5157 tests, 0 failed, per 79R; if different, report it and go on).

## Task 1 — The gate: storage rules (nothing else starts until 1e passes)

1a. Type. In `ValidationDossier` add `correctionReason?: string | null;` with the comment
    "R37: why the signed record named by `supersedes` is corrected; null when correctionNo is 1".
    Optional only so the existing test literals still compile. The service always writes it:
    `documentToDossier` gives `data.correctionReason ?? null` (the live signed `_v2` has no such field),
    `evidenceFields` writes `correctionReason: dossier.correctionReason ?? null` (Firestore refuses undefined),
    and the size check counts it.

1b. Service (validationDossierService.ts only):
    - `startCorrection(signedDossierId, cases, uid, reason)` — `reason` is a NEW 4th parameter, typed
      `reason?: string` so the call shape stays (id, cases, uid, ...). Refusals, each writing nothing, in this order:
        1. the record is a draft (keep the message at :360 unchanged);
        2. R37: `reason` missing or blank after trim — message says a correction needs a reason and nothing was written;
        3. R36: a correction draft (correctionNo >= 2, status 'draft') of the same template version exists —
           message names that draft and says to continue or delete it;
        4. R36: `signedDossierId` is not the signed record with the highest correctionNo of that version —
           message names the newest signed record, the one that may be corrected.
      Checks 3 and 4 use `listDossiers` before the transaction (a transaction cannot query), as `correctionNo` at :365
      already does. Write one comment saying so: two admins starting at the same moment compute the same `_c${n}`, and
      the existing "already exists" refusal at :246-248 stops the second. Do not add other locking.
    - R38: in mode 'correction', the new draft's deviations = the deviations of the corrected record AS READ INSIDE
      the transaction (`corrected.deviations`), not an earlier read.
    - The reason is stored trimmed, on the correction only; mode 'first' writes null; modes 'rerun' and a replaced
      draft keep the stored reason (as they keep deviations). Add `correctionReason` to `DraftTarget` as needed.
    - New `setCorrectionReason(dossierId, reason, uid)`: one transaction, like `setDeviations` :432; refuses (writing
      nothing) a signed record, a record that is not a correction (correctionNo 1), a blank reason; size check;
      updates `correctionReason`, `updatedAt`, `updatedBy`. Export it in the service object.
    - `signDossier` is NOT changed: the reason is stored as it is, signing freezes the whole document already.

1c. Reset (recorderTemplateService.ts only):
    - `resetTemplateVersion(id, resetBy, countRecordsReferencingTemplate, countSignedValidationRecords?)` — a NEW
      OPTIONAL 4th parameter `(templateId: string) => Promise<number>`. When given, it is checked next to the record
      count, both times (before listing the versions and at the re-check). A count above 0 throws a NEW exported
      `TemplateVersionResetValidatedError` (`signedCount` field). Message, plain: the template has N signed Template
      Validation Record(s); a signed validation record is never deleted, so this template's versions cannot be reset;
      publish a new version instead (ADR-018 D11, R35). Re-throw it like `TemplateVersionResetBlockedError` (:770).
    - Do NOT import validationDossierService here (circular, see Context).

1d. The three approved 79A test changes (R40), in `src/services/__tests__/phase79aDossierStorage.test.ts` ONLY:
    - :820 test — add a reason as the 4th argument to each `startCorrection` call; nothing else in it changes
      (its `deviations: []` stays right: `_v3` there is signed with no deviations).
    - :854 test — keep the setup to the signing of `_c2` and the start of `_c3`; then expect
      `startCorrection(V3, ...)` to be REFUSED by R36 rule 3 (the `_c3` draft is open), and that no `_c4` exists.
      Rename the test to say so.
    - :864 test — add a reason as the 4th argument to the `startCorrection` call; nothing else changes.
    Show the diff of this file in the RESULT. Any other existing test you think must change: STOP and explain.

1e. New tests in `src/services/__tests__/phase79dCorrections.test.tsx`, with the same Firebase fake as the 79A
    service tests (import it; do not change it):
    - each refusal of 1b, with its message, and the store unchanged after it (compare a store copy);
    - the chain works: sign `_v3` -> correct -> sign `_c2` -> correct `_c2` gives `_c3` superseding `_c2`;
      correcting `_v3` after `_c2` is signed is refused by rule 4, naming `_c2`;
    - R38: deviations of the corrected record appear in the new draft; changing them in the draft does not change
      the signed record;
    - R37: the reason is stored trimmed; `setCorrectionReason` changes it on a draft and refuses blank, a first record
      and a signed record; `saveCorrectionDraft` keeps it; after `signDossier` it is still there unchanged;
    - a record stored without `correctionReason` reads back as null;
    - reset: with the 4th parameter returning 1 it throws `TemplateVersionResetValidatedError` and deletes nothing;
      returning 0 it resets as before; without the 4th parameter it behaves exactly as before (use the fake setup the
      existing reset tests in recorderTemplateService.test.ts use — read only the part you need).
    Run the full suite and tsc. Everything except the three 1d tests must pass unchanged. Nothing else starts until
    this passes.

## Task 2 — The reset button (RecorderTemplateBuilderPage.tsx only)
In `handleResetVersion` (:978-1005) pass the 4th argument:
  (id) => validationDossierService.listDossiers(id).then((all) => all.filter((d) => d.status === 'signed').length)
and show a plain error for `TemplateVersionResetValidatedError` beside the existing one (:1000-1002), e.g.
"Cannot reset — this template has N signed Template Validation Record(s). Publish a new version instead."
Add one sentence to the confirm text (:981-984): reset is also refused if a signed validation record exists.
Nothing else on this page changes.

## Task 3 — The screen (TemplateValidationPage.tsx only)
Words on screen follow R30: titles "Template Validation Record", running text "validation record"; never "Record"
alone. Keep every existing button name, text and test id the 79B / 79C tests look for.
3a. Which record is shown. Keep the existing reads (`getDossier` of `_v${latest.version}`, `listDossiers`). The record
    shown ("current") is the record of the latest version with the highest correctionNo; when that is not `_v`, read
    it with `getDossier` and its traces with `getDossierTraces`. All other records stay in the "Other validation
    records" table, which gets one more column "Replaced by": for each record, the id of the record whose
    `supersedes` names it (empty if none).
3b. Header of a correction (inside `DossierSection` or just above it): "Corrects <supersedes id>" and
    "Reason for correction: <reason>". On a correction draft the reason can be edited (a text area, Save / Discard,
    blank refused on screen and by the service). Unsaved reason changes block signing, like unsaved deviations
    (add the reason to `signBlockedBy`).
3c. Starting a correction. When the current record is signed and is the newest signed record of its version and no
    correction draft is open (true by 3a), show a button "Correct this validation record". It opens a small form:
    the reason text area (required), "Start correction" and "Cancel". "Start correction" calls `startCorrection`
    with the built-in cases (as Run does), the uid and the reason, then reloads; show a service refusal as the error.
    The text "Signed. A signed validation record is never changed or deleted." stays.
3d. A correction draft: "Run again (replaces this draft)" calls `saveCorrectionDraft` on it (not `saveDraft`);
    "Delete draft", deviations and signing work as on a first draft (79C). After the correction draft is deleted the
    page shows the signed record again.
3e. R39: when deviations or the reason have unsaved changes, Run again and Delete draft first ask (window.confirm, as
    the page already uses) whether to throw those changes away; Cancel does nothing. Without unsaved changes nothing
    new is asked.
3f. Header comment :1-16: replace "No corrections here (79D)" with two lines on what 79D added (R35-R39).
Add page tests to `phase79dCorrections.test.tsx` (mock the service as the 79C page tests do): the Correct button only
on the newest signed record with no open draft; Start refused without a reason; the copied deviations and the reason
shown on the draft; Run again on a correction calls `saveCorrectionDraft`; the R39 confirm appears only with unsaved
changes, and Cancel calls nothing; the "Replaced by" column.

## Task 4 — ADR note
Append to ADR-018 D11, after :236, one note "Amended 2026-11-12 (Phase 79D, owner rulings R35-R38)": only the newest
signed validation record of a version is corrected, one correction draft at a time; a correction carries a reason and
starts with the corrected record's deviations; a template with a signed validation record is never reset. No other
document changes.

## Task 5 — Report
Write docs/PHASE_79D_RESULT.md containing:
  1. Pre-work output, full paths.
  2. Test files / tests and tsc, before and after (full suite), and the new test count of phase79dCorrections.
  3. Every file created or changed with lines and bytes, and the `git diff` of every tracked file changed
     (the 79A test diff in full).
  4. Your reading of firestore.rules:360-444 for the new field and copied deviations (quote the lines).
  5. Each refusal message, verbatim.
  6. What proved wrong in this prompt, with evidence; what you left open.
  7. The owner's hand check list (copy "Done when" below) — you do not deploy anything.
Then move nothing else: the planner moves closed files.

## Constraints
  - Touch ONLY: src/services/validationDossierService.ts, src/types/validationDossier.ts,
    src/services/recorderTemplateService.ts, src/pages/RecorderTemplateBuilderPage.tsx,
    src/pages/TemplateValidationPage.tsx, src/services/__tests__/phase79aDossierStorage.test.ts (Task 1d only),
    the new src/services/__tests__/phase79dCorrections.test.tsx, docs/adr/ADR-018-recorder-template-validation.md
    (Task 4 only), docs/PHASE_79D_RESULT.md. Anything else, stop and ask.
  - Do NOT modify existing tests other than the three in Task 1d (R40). If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT change firestore.rules or firestore.indexes.json. Do NOT deploy anything
    (the owner deploys hosting himself). Do NOT commit, and do not ask the owner to.
  - Do NOT touch Firestore data. Do NOT write to the live project from a test or script (firebase.ts connects to no
    emulator: tests use the fakes only).
  - Do NOT change signDossier, deleteDraft, saveDraft's refusals, the 900,000-byte limit, or deleteVersion.
  - Code names, collection, ids and stored field names keep "dossier" (79R). Do NOT touch the customer field
    "Dossier No." (R31, R34).
  - Work only in C:\Users\seela\Desktop\LIMS-New; never in LIMS-New-Backup, the phase-75 worktree, GitHub or a cloud copy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_79D_RESULT.md` exists: full suite passes with only the three 79A tests changed (diff shown), tsc 0,
   `firestore.rules` not changed.
2. The owner deploys hosting (`npm test` runs first; if a known flaky test fails, run it again), then on the Force
   template's validation page (signed `QEib8ZCJMfvIcreCVYNJ_v2`):
   - a. "Correct this validation record" is shown; "Start correction" with an empty reason is refused.
   - b. With a reason: draft `QEib8ZCJMfvIcreCVYNJ_v2_c2` appears, says "Corrects ..._v2", shows the reason and the
     deviations of `_v2`; Run again gives 1116 pass / 0 fail / 10 not checked.
   - c. The Other validation records table shows `_v2` with "Replaced by" `_v2_c2`.
   - d. Change a deviation without saving, click Delete draft: a warning appears; Cancel keeps everything.
   - e. Delete draft (confirm): the page shows the signed `_v2` again, with the Correct button; `_c2` is gone.
   - f. **Do NOT sign the correction draft** — a signed record can never be deleted (R25).
   - g. Reset Version on the Force template is refused (by its records or by the signed validation record).
