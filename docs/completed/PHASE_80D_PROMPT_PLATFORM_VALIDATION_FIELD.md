# Phase 80D — Platform Validation Report field on the validation record

## Model and effort
**Claude Opus 5 · Effort: High**
Edits to the validation record service, type and screen, all of which have existing callers and tests, plus a new
refusal in signing. The silent risk is a record that can be signed with the field blank, or a signed record whose
field can still change. Task 1 proves the service behaviour before any screen work. Stop and report, without working
around it, if: the Firestore rules turn out to need a change (this prompt says they do not); any 80A / 80B test or
the full-results HTML bytes would change; or an existing test other than those allowed in Task 4 would need a change.

## Context for a fresh session
Governing documents:
- `docs/adr/ADR-018-recorder-template-validation.md` D1 (lines 48-61): a Template Validation Record *relies on* the
  Tier 1 Platform Validation Report and does not re-prove it. D7 (line 151): rules are enforced in the service and on
  screen, not by a gate in the Firestore rules.
- `docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md` 5.1 (lines 60-73): each passing release run produces a Platform
  Validation Report. The reports kept so far are files in `docs/validation-reports/`, named e.g.
  `platform-validation-local-2026-11-12T02-50-47-506Z-4cf4cb45941e.md`.
- `docs/PHASE_80C_STATUS.md` R64 (line 101); R37 (line 324) is the pattern this field follows.
Previous result: `docs/completed/PHASE_80C_RESULT.md` (tests 294 files / 5238 tests after 80C; one known timing flake
in `phase79cDeviationsSigning.test.tsx:757`, passes alone).

Owner rulings for 80D (2026-11-12, chat "เริ่ม 80D"):
- **R64** The validation record gets a field: the Platform Validation Report relied on. Editable while draft, frozen
  when signed. Blank = signing refused (as a blank Position).
- **R69** The field is on the draft page and saved with the draft, as the reason for correction is (R37). Anyone who
  may edit the draft fills it in; the signer sees the saved value next to the Sign button before signing.
- **R70** Free text. The app does not check its form. The screen shows an example file name as a hint.
- **R71** A new correction draft (79D) starts with the field blank. It is NOT copied from the corrected record.
- **R72** A signed record stored before this field existed (the live signed Force v2) shows, on screen:
  "Not stated (signed before this field existed)". (The PDF / HTML wording is 80E; not in this phase.)
- **R73** The owner approves changing existing tests ONLY where a test signs a draft or expects Sign to be enabled,
  and ONLY by filling in this field before it signs. Every changed line is shown in the RESULT.

Planner decisions (technical):
- Stored field `platformValidationReport`, string or null; optional in the type, exactly as `correctionReason` is
  (`src/types/validationDossier.ts:63-68`), so existing object literals still compile. Read as `?? null`.
- Saved trimmed; saving a blank text is refused, writing nothing; at most 300 characters (refused above, writing
  nothing).
- `writeDraft`: mode 'first' with no stored draft -> null; mode 'correction' -> null (R71); a replaced first draft
  (Run again) and mode 'rerun' keep the stored value, as they keep the deviations.
- `RecordSignOffModal` is shared with the record page and is NOT changed.
- While the field has an unsaved edit: Sign is blocked, and the downloads are blocked (R53), as for the reason.

Verified facts (read by the planner on the owner's PC, 2026-11-12; Claude Code re-checks each before relying on it):
- `src/types/validationDossier.ts:56-78` `ValidationDossier`; `correctionReason?: string | null` at :68.
- `src/services/validationDossierService.ts`: `documentToDossier` :92-131 (`correctionReason: data.correctionReason ?? null`
  at :101); `evidenceFields` :146-176 (`correctionReason` at :154); `writeDraft` :247-332 (the R37 reason choice at
  :295-296, deviations kept / copied at :270-271 and :300); `setCorrectionReason` :516-543 is the pattern for the new
  setter; `signDossier` :558-602 (refusals at :565-585, then the size check); service object :640-651.
- `firestore.rules:422-433`: a draft update may change any field except templateId, version, correctionNo, supersedes,
  createdAt, createdBy; `resource.data.status == 'draft'` (:423) stops every update of a signed record. So the new
  field needs NO rules change and the owner deploys nothing. If you find otherwise, stop.
- `src/pages/TemplateValidationPage.tsx`: `reasonChanged` :220; `downloadsBlockedByChanges` :246; `signBlockedBy`
  :263-284 (`POSITION_BLANK` :84); `saveReason` :380-397; the draft sections :658-699 (`CorrectionReasonSection` at
  :669-679, `SigningSection` at :697-699); `DossierSection` header :721-781 (reason line :754-756, signed line :762);
  `CorrectionReasonSection` :876-937; `SignatureBlock` :940-955.
- `src/services/validationReport/reportContent.ts:376-405` reads named dossier fields only (no spread, no
  `JSON.stringify(dossier)`), so the report and the HTML do not see the new field.
- Branch on the owner's PC: `feature/trace-ui`.

The problem: the record says nothing about which Tier 1 report it relies on, so an assessor cannot tie a signed
Template Validation Record to the app release its cases ran on (ADR-018 D1).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_80D_PROMPT_PLATFORM_VALIDATION_FIELD.md — this file (the rulings and line anchors above are the map)
  - src/types/validationDossier.ts — the type to extend
  - src/services/validationDossierService.ts — read, write, correction, signing
  - src/pages/TemplateValidationPage.tsx — the screen
  - firestore.rules lines 388-445 — read only, to confirm no change is needed
  - src/services/__tests__/phase79aDossierStorage.test.ts, phase79cDeviationsSigning.test.tsx,
    phase79dCorrections.test.tsx — only to find the tests R73 allows you to change
Do not survey the codebase beyond these.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui. Work only in C:\Users\seela\Desktop\LIMS-New on this PC; never on GitHub or a
cloud copy. Do not commit and do not ask the owner to commit.
Run `npm test` once now and record the pass/total count (files and tests) as the BEFORE count.
Record the SHA-256 of every phase80a* / phase80b* test file now (Get-FileHash).

## Task 1 — the gate: service behaviour (nothing else starts until this passes)
1a. Type: add `platformValidationReport?: string | null` to `ValidationDossier`, with a comment naming R64 and
    80D, in the style of :63-68.
1b. Service: read it in `documentToDossier` (`?? null`); write it in `evidenceFields` (`?? null`); choose it in
    `writeDraft` as the planner decisions say (first -> null; correction -> null, R71; replaced first draft and
    rerun -> the stored value).
1c. New `setPlatformValidationReport(dossierId, text, uid)`, modelled on `setCorrectionReason`: trimmed; blank
    refused; over 300 characters refused; missing or signed record refused (via `draftOf`); size checked with
    `refuseOverSize`; updates only the field, updatedAt, updatedBy. Every refusal writes nothing. Add it to the
    service object.
1d. `signDossier`: refuse, writing nothing, when the stored field is null or blank, with a message naming R64 and
    saying to fill in the Platform Validation Report and save it. Put this refusal after the `viewedUpdatedAt`
    check and before the R22 check.
1e. A NEW test file `src/services/__tests__/phase80dPlatformValidationField.test.ts(x)`, using the same fake
    Firestore the 79A / 79D service tests use, proving each of:
    - a new first draft has the field null; save, read back: trimmed text;
    - blank and 301-character saves refused, nothing written; a 300-character save accepted;
    - Run again on a first draft keeps the saved value; rerun of a correction keeps it;
    - a new correction of a signed record starts null even when the corrected record has a value (R71);
    - sign refused while the field is null or blank, nothing written; sign succeeds once it is saved;
    - after signing, setPlatformValidationReport is refused and the stored value is unchanged;
    - a stored record with no such field (as the live signed v2) reads as null.
Run the new file alone, then `npm test`. Gate: the new file passes AND the only failures in the full run are tests
that sign a draft or expect a draft to be signable (the R73 set). List those failures by file:line. Any other
failure: STOP and report.

## Task 2 — the screen (TemplateValidationPage.tsx only)
2a. On a DRAFT, a section "Platform Validation Report", placed directly before the Deviations section and built like
    `CorrectionReasonSection` (Change / text input / Save / Discard, unsaved-change line), for every correctionNo.
    - Stored value shown, or "Not filled in yet." when null.
    - Button label "Fill in" when null, "Change" when filled.
    - Hint under the input, word for word: "The file name of the Platform Validation Report (in
      docs/validation-reports) for the app release this record's cases were run on, e.g.
      platform-validation-local-2026-11-12T02-50-47-506Z-4cf4cb45941e.md"
    - Save disabled while blank; red line while blank: "The Platform Validation Report cannot be blank (R64)."
    - Save calls `setPlatformValidationReport`, flashes success, reloads (as `saveReason`).
2b. `signBlockedBy`: when the stored field is null or blank, push word for word:
    "The Platform Validation Report is not filled in. Fill it in and save it, then sign."
    While the field has an unsaved edit, push: "Save or discard the change to the Platform Validation Report first."
    Add the unsaved edit to `downloadsBlockedByChanges`. Follow the existing rule that saving the reason waits for
    unsaved deviation changes (and the other way round) for the new field too.
2c. In the `DossierSection` header, for EVERY record (draft and signed), one line after the reason-for-correction
    line: "Platform Validation Report: {value}". When the value is null: on a draft "Platform Validation Report: not
    filled in yet"; on a signed record "Platform Validation Report: Not stated (signed before this field existed)" (R72).
    On a signed record there is no control to change it.
2d. Add screen tests to the new test file (or a second new file `src/pages/__tests__/phase80dPlatformValidationScreen.test.tsx`,
    following the setup the 79C screen tests use): blank draft -> Sign disabled with the R64 sentence; fill in + save
    -> Sign enabled (all else passing); unsaved edit -> Sign and downloads blocked with their sentences; signed
    record with a value -> value shown, no Fill in / Change; signed record with no field -> the R72 sentence.

## Task 3 — the 80A / 80B evidence is unchanged
Show that every phase80a* / phase80b* test file has the same SHA-256 as in pre-work, and that those tests pass. If any
80A / 80B test fails or the full-results HTML bytes change for any existing test fixture, STOP and report.

## Task 4 — the R73 test changes
For each failure listed at the Task 1 gate: change the test ONLY by saving the Platform Validation Report on the
draft before it signs, or before it expects Sign to be enabled (e.g. a call to setPlatformValidationReport, or a
stored literal that holds the field). Change no assertion, no expected text, no count, and skip nothing. If a test can
only be fixed some other way (e.g. an exact signature-room number moved because the stored document is longer),
STOP and report it with the numbers; do not change it. Run `npm test` again.

## Task 5 — Report
Run `npx tsc --noEmit`. Note that tests and tsc cover only `src/`; claim nothing outside `src/`.
Write docs/PHASE_80D_RESULT.md containing:
  1. Pre-work output (full paths, branch, HEAD, node processes).
  2. Test counts BEFORE and AFTER (files and tests), with failures if any; tsc exit code.
  3. Each file touched, with line counts before / after and line ranges changed; line endings kept as found.
  4. The Task 1 gate: the failures listed, by file:line.
  5. The R73 changes: the full diff of every changed existing test line, and per test why it was in the R73 set.
  6. SHA-256 of the phase80a* / phase80b* test files, before and after.
  7. Your reading of firestore.rules:422-433 confirming no rules change (quote the lines).
  8. The on-screen sentences as built, word for word.
  9. Anything in this prompt you found wrong.
  10. Steps for the owner's hand check (copy the Done-when list below, adjusted only if something here was wrong).

## Constraints
  - Touch ONLY: src/types/validationDossier.ts, src/services/validationDossierService.ts,
    src/pages/TemplateValidationPage.tsx, the new test file(s) named above, the R73 test lines, and
    docs/PHASE_80D_RESULT.md. Anything else, stop and ask.
  - Do NOT change firestore.rules, RecordSignOffModal, validationDossierBuild.ts, dossierView.ts or anything under
    src/services/validationReport/ (the report text is 80E).
  - Do NOT modify existing tests except as Task 4 allows. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT deploy anything. Do NOT commit.
  - Do NOT write to the live Firestore from any script or test (firebase.ts connects to no emulator).
  - Do NOT check the form of the text (R70) and do NOT copy the field into a correction (R71).
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
The owner runs these on the live app after deploying hosting (no rules deploy needed). Steps 1-4 change only a
DRAFT; do not sign a real record for this check (a signed record can never be changed or deleted, R25).
1. `docs/PHASE_80D_RESULT.md` shows all tests passing, tsc exit 0, and the 80A / 80B test files unchanged.
2. Open the signed Force v2 record: the header shows "Platform Validation Report: Not stated (signed before this field
   existed)" and there is no Fill in / Change button.
3. Open a draft. If none is open, start one with "Correct this validation record" on Force v2 (reason e.g.
   "80D hand check"); delete it in step 6. The section "Platform Validation Report" shows
   "Not filled in yet.", and Sign is disabled with "The Platform Validation Report is not filled in. Fill it in and
   save it, then sign."
4. Fill in the newest file name from `docs/validation-reports/`, Save, reload the page: the value is still there,
   shown in the header line and the section, and that Sign reason is gone. Type a change without saving: Sign and the
   two downloads are blocked with the unsaved-change reason; Discard brings back the saved value.
5. Signing with the field, the field frozen after signing, and a correction starting blank are proved by the tests in
   RESULT §2 and §5, not by hand.
6. If you do not want to keep the draft from step 3, delete it with Delete draft.
