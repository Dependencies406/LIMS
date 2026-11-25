# Phase 80I3C — Correction of an approved verification record

## Model and effort
**Claude Opus 5.5 · Effort: High**
One existing page gets targeted additions, `firestore.rules` gets a planner-written edit, one comment in the CP
section is corrected, and one new test file is added. No service, type or model change: the service already does what
the owner ruled (facts below). The hard parts are silent: (1) the rules edit is used by EVERY draft write of every
verification; a wrong edit blocks the first verification's draft or the preparer's work, and no test here runs the
rules, so the edit must be byte-for-byte the one given; (2) the four existing page-test files must keep passing
unchanged, so the new controls live OUTSIDE the "Verification record" region; (3) the read-only view of an older record
must show no button that changes anything. STOP if any fact below is wrong, if the gate finds another writer of
`correctionReason`, or if an existing test fails other than a known flaky one.

## Context for a fresh session
Governing: `docs/PHASE_80D_STATUS.md`, section "Owner rulings for 80I3C" (V99-V104, 2026-11-23) and V92 (section
"Owner rulings for 80I3"). Also V49 (approver != preparer), V55 (a draft may be deleted until the preparer signs),
V95 / V98 (an approved record is read only). Previous RESULT: `docs/completed/PHASE_80I3B_RESULT.md` (final 318 test
files / 5809 tests, 1 failed = the known flake phase80dPlatformValidationField, 19 / 19 alone; tsc 0; build 0; HEAD
4cf4cb4); its §9 lists what 80I3C needs.

Owner rulings for this phase:
- **V92** A correction is a whole new draft `_c{n}` from the same published version: new test data, every step and
  every formula again, both signatures; nothing is copied; the approved record stays.
- **V99** Only a holder of `templateVerification.approve` may start a correction.
- **V100** A correction needs a written reason before it starts; the reason may be edited until the preparer signs,
  then it is frozen; shown on screen (and printed in the report, 80J).
- **V101** Only the newest approved record of a version is corrected, and only while no record of that version is
  open: one line `_v2` -> `_c2` -> `_c3`.
- **V102** The earlier record stays in force until the correction is approved; then it shows "Superseded by ..." and
  stays viewable read only from the list of the template's records.
- **V103** No live correction in the owner check (no approved record exists): automated tests; the owner checks that
  the existing pages work as before.
- **V104** Once a correction is open, only a holder of `templateVerification.approve` may change its reason (the
  preparer may not).

Verified facts (planner, read only, 2026-11-23; `feature/trace-ui` 4cf4cb4; `git status --short` 216 with this file):
- `src/services/templateVerificationService.ts` (1597 lines): `listForTemplate` :410-416 (every record of the
  template, by version then correctionNo); `trimmedText` :468-476 (blank refused, over 300 characters refused);
  `createCorrection(templateId, version, reason, uid)` :784-830 refuses a blank reason (:796), any record of the version
  that is not approved (:798-806), a version with no approved record (:808); corrects the newest approved (:809); id
  `_c{n}`, n = 1 + highest correctionNo (:810-811); re-checks in its transaction (:813-828). No permission check in the
  service. `setDraftText` :938-953 (draft only :945; `correctionReason` only on a correction :946-948);
  `setCorrectionReason(id, text, uid)` :960-962. `signPrepared` refuses a correction without a reason :1289-1290.
  `correctionReason` is written ONLY by `draftDocument` (create) and `setDraftText` (grep of the file: :238, :262,
  :653, :660, :675, :701, :778, :796, :826, :936, :946, :962, :1289). So V100 (frozen once the preparer signs) and
  V101 are already built; only V99 / V104 are missing.
- `firestore.rules` (1497 lines, LF; md5 of the file = 91c9ae3b1ff88cfa5ab29b0c1032c140 = the live rules after the
  80I1 deploy, last modified 2026-11-19): block `match /templateVerifications/{verificationId}` from :471;
  `canPrepare` :482-484, `canApprove` :485-487, `isFirstVerification` :489-493, `isCorrection` :495-503,
  `correctsApprovedRecord` :504-509, `changedKeys` :510-512, `isUnlockedDraftUpdate` :520-530 (`correctionReason` in
  :523 and :525), `isLockedDraftUpdate` :533-539 (`correctionReason` in :536), `isApproval` :558-569; create :573-589
  begins `allow create: if canPrepare() &&` (:574), so an approver without prepare cannot create a correction;
  update :590-597; delete :598-599.
- `src/pages/TemplateVerificationPage.tsx` (981 lines, LF): header comment :1-35; `APPROVE` :69; `noPermission` :72;
  `TEXT` :75-93; `Action` :181-194 (a disabled button with its reason written beside it); `canApprove` :204;
  `userName` :207-213; `load` :240-282; the shown record = the latest published version's record with the highest
  correctionNo :289-294; `others` (every other record of the template) :295; `run(...)` :331-355 (a refusal shown as it
  is, then reload); `createDraft` :364-367; `busy` :429; the record section `aria-label="Verification record"` :500,
  closing at :673-674; `SignedRecord` use :525; `ReviewSection` :527-536; `CpConfirmationSection` :645-655; the table
  "Other verification records of this template" :676-696 (id + status, no action); `SignedRecord` :760-773. No screen
  calls `createCorrection` or `setCorrectionReason`; nothing marks a superseded record.
- `src/pages/TemplateVerificationReview.tsx`: `ReviewSection` props :253-261; for an approved record the summary comes
  from the stored conclusion only, `confirmations` unused (:316).
- `src/pages/TemplateVerificationCpConfirmation.tsx` (372 lines): props :139-148 (`onConfirmationsChange` optional);
  its header comment :7-10 still says the section is "never [shown] on an approved one" (stale since 80I3B).
- Existing page tests that render the page (must pass UNCHANGED): `src/pages/__tests__/
  phase80i1TemplateVerificationPage.test.tsx` (:398 every button disabled while an action runs; :600-611 inside the
  record region only "View photo" / "Reload hand values"; :613-621 the "Other verification records of this template"
  heading and the id `${TID}_v1` found by exact text; :629 no version: only the back button),
  `phase80i2bPreparerSection.test.tsx`, `phase80i3CpConfirmationSection.test.tsx`, `phase80i3bReviewApprove.test.tsx`
  (:357-362 `expectOnlyReadButtons` inside the record region; :647 / :653 no `role="status"` once loaded). Their SVC
  mocks have no `createCorrection` / `setCorrectionReason`, so the page must call those only on a press.

The problem: an approved verification can never be corrected from the screen (no button; and the rules refuse an
approver who does not hold prepare), and the page has no way to see an older record or that it was superseded.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_80I3C_PROMPT_CORRECTION.md — this file
  - firestore.rules :471-600 — for Task 1 and Task 2
  - src/services/templateVerificationService.ts :410-416, :784-830, :936-962 — what the page calls; do not change it
  - src/pages/TemplateVerificationPage.tsx :1-100, :181-215, :286-300, :330-370, :425-460, :495-530, :640-700,
    :755-775
  - src/pages/TemplateVerificationReview.tsx :253-262, :300-320
  - src/pages/TemplateVerificationCpConfirmation.tsx :1-30, :139-148
  - src/pages/__tests__/phase80i3bReviewApprove.test.tsx :1-390 — mocks, records and helpers your test copies;
    and :575-615 (an approved record)
  - src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx :395-400, :598-630 — what must keep passing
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
which you must not touch); 216 status lines; a dev server, if any, running from C:\Users\seela\Desktop\LIMS-New.

## BASELINE — REQUIRED this time
The previous final run had a failure (the known flake), so the baseline is run (PROJECT_INSTRUCTION, Checks).
First show the change list since the previous RESULT:

    $since = (Get-Item docs\completed\PHASE_80I3B_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

(planner: empty on 2026-11-23 12:5x). Then run npx vitest run --reporter=dot and npx tsc --noEmit once and record the
counts. Known flaky tests (pass alone): phase79dCorrections 3c, phase80dPlatformValidationField "signDossier refuses
while the field is null", phase77WorkEntryPage "summary -> Save". Any other failure: run it alone once, report, and
STOP.

## Task 1 — The gate (nothing else starts until it passes)
1a. Confirm `firestore.rules` is 1497 lines, LF, and its md5 is 91c9ae3b1ff88cfa5ab29b0c1032c140
    (Get-FileHash -Algorithm MD5). If not, STOP.
1b. Confirm lines :523, :525, :536, :573, :574, :589, :590, :597 are exactly the OLD lines of Task 2, and :568-569
    end `isApproval` (`request.resource.data.updatedAt == request.time;` then `      }`). If not, STOP.
1c. Search src/ (not tests) for every write of `correctionReason` to Firestore. Expected: only
    `templateVerificationService.ts` `draftDocument` (create) and `setDraftText` (:950). If any other code writes it in
    an update (e.g. a batch, a migration, another service), STOP and report: Task 2 takes it away from the preparer.

## Task 2 — firestore.rules (planner-written; apply exactly, nothing else)
Edits, each an exact replacement of the whole line (leading spaces as in the file):
  2a. :523 OLD `            'correctionReason', 'updatedAt', 'updatedBy']) ||`
          NEW `            'updatedAt', 'updatedBy']) ||`
  2b. :525 OLD `              'correctionReason', 'updatedAt', 'updatedBy', 'setsLockedAt', 'setsLockedBy', 'planJson']) &&`
          NEW `              'updatedAt', 'updatedBy', 'setsLockedAt', 'setsLockedBy', 'planJson']) &&`
  2c. :536 OLD `            'platformValidationReport', 'correctionReason', 'status', 'preparedSignature', 'updatedAt', 'updatedBy']) &&`
          NEW `            'platformValidationReport', 'status', 'preparedSignature', 'updatedAt', 'updatedBy']) &&`
  2d. After :569 (the `      }` closing isApproval) insert these 11 lines:
      // V100 / V104: the reason of a correction draft, changed only by a holder of approve, until the preparer signs.
      function isCorrectionReasonUpdate() {
        return canApprove() &&
          resource.data.status == 'draft' &&
          resource.data.correctionNo >= 2 &&
          changedKeys().hasOnly(['correctionReason', 'updatedAt', 'updatedBy']) &&
          request.resource.data.correctionReason is string &&
          request.resource.data.correctionReason.size() > 0 &&
          request.resource.data.updatedBy == request.auth.uid &&
          request.resource.data.updatedAt == request.time;
      }
      (indented 6 spaces for the comment and `function` / `}` lines, 8 for `return`, 10 for the continuation lines, as
      the functions above it.)
  2e. :573 OLD `      // FR2`
          NEW `      // FR2; V99: a first verification by a holder of prepare, a correction by a holder of approve.`
  2f. :574 OLD `      allow create: if canPrepare() &&`
          NEW `      allow create: if`
  2g. :589 OLD `        (isFirstVerification(request.resource.data) || isCorrection(request.resource.data));`
          NEW two lines:
          `        ((canPrepare() && isFirstVerification(request.resource.data)) ||`
          `          (canApprove() && isCorrection(request.resource.data)));`
  2h. :590 OLD `      // FR3 (a draft), FR4 (prepared -> approved); FR5: no other update.`
          NEW `      // FR3 (a draft), FR4 (prepared -> approved), V104 (a correction's reason); FR5: no other update.`
  2i. :597 OLD `        isApproval();`
          NEW two lines:
          `        isApproval() ||`
          `        isCorrectionReasonUpdate();`
Expected result (planner's own build of exactly these edits): 1510 lines, LF, md5 d1924881743d60a868b98c0e5cbe9d69.
If your file's md5 differs, find the difference and fix it to match the edits above; do not "improve" the rules.
Do not deploy. Do not run the emulator. storage.rules and firestore.indexes.json are not touched.

## Task 3 — The page and the CP comment
3a. src/pages/TemplateVerificationCpConfirmation.tsx: header comment ONLY (:7-10): say the page shows the section on a
    draft, on a prepared record and, read only, on an approved one (80I3B, V96). No code change in this file.
3b. src/pages/TemplateVerificationPage.tsx, targeted additions (no rewrite of working code):
  - Header comment: one line naming 80I3C (V99-V104): the Correction section and the read-only view of an older
    approved record.
  - TEXT gets the new sentences (full sentences, constants):
      reasonFirst 'Write the reason for the correction first.';
      correctionConfirm (id) 'Start a correction of <id>? A new verification draft is made from the same version, with
        new test data; nothing is copied. <id> stays in force until the correction is approved.';
      reasonUnchanged 'The reason is unchanged.';
      reasonFrozen 'The reason is frozen: the preparer has signed.';
      reasonApproverOnly "Only a holder of the permission 'templateVerification.approve' can change the reason."
  - A NEW section, aria-label "Correction", placed right after the record section closes (:674) and BEFORE the
    records table (:676) — never inside the "Verification record" region. Rendered only when `record` is not null and
    (record.status === 'approved' or record.correctionNo >= 2). It holds, in this order:
      i. When record.correctionNo >= 2: "Correction <correctionNo - 1> of v<version>: corrects <supersedes>" and the
         reason. If record.status === 'draft' AND canApprove: a text area labelled "Reason for the correction",
         pre-filled with the stored reason, and Action "Save reason" with reason
         busy-aware as Action does; reasonUnchanged while the trimmed text equals the stored reason; reasonFirst
         while blank; on press run(TEXT.working, () => templateVerificationService.setCorrectionReason(record.id,
         text, uid), 'Reason saved.'). If draft and NOT canApprove: the reason as read-only text and
         TEXT.reasonApproverOnly. If prepared or approved: the reason as read-only text and TEXT.reasonFrozen.
     ii. When record.status === 'approved' (the newest record of the latest version is approved, so no record of it is
         open): a text area labelled "Reason for the correction" (empty), and Action "Start a correction" with reason
         noPermission(APPROVE) when !canApprove, else reasonFirst while the trimmed text is blank, else null. On press:
         window.confirm(correctionConfirm(record.id)); if confirmed, run(TEXT.generating, () =>
         templateVerificationService.createCorrection(templateId, record.version, text, uid), 'Correction draft
         created.'), and clear the text area on success only (a refusal keeps it, as run keeps edits).
    The page then shows the new draft as the record (highest correctionNo, :289-294) with its usual draft sections.
  - The records table (:676-696): keep its heading text and the id and status cells EXACTLY as they are (an existing
    test finds them by exact text). Add a third column "Note": "Superseded by <id>" when another record of the
    template that is APPROVED has supersedes === this record's id (V102: only after the correction is approved);
    otherwise empty. Add a fourth column with an "Open" button for an approved record only (drafts and prepared rows
    get none). The note and the id are separate cells.
  - Open shows a NEW section, aria-label "Viewed record", after the table: heading "<id> (read only)", a "Close"
    button, `SignedRecord` of that record, for a correction its "corrects <supersedes>" line and reason, then
    `ReviewSection` (key `viewed-review-<id>`, template = JSON.parse of THAT record's snapshotJson, confirmations
    null, no onEntriesLoaded) and `CpConfirmationSection` (key `viewed-cp-<id>`, canApprove false, no
    onConfirmationsChange). The viewed record is derived from the loaded records by id (state: the id only); if it is
    no longer an approved record in `others`, nothing is shown. Keys must differ from every key the record section
    uses (80I3B RESULT §8.1: equal keys re-mounted the sections without end).
  - Nothing new uses role="status". Every new button goes through Action or is disabled while busy, so :398 holds.
    The page never calls createCorrection or setCorrectionReason except on those presses.

## Task 4 — Tests (new file only)
New file src/pages/__tests__/phase80i3cCorrection.test.tsx, copying the mocks, records and helpers of
phase80i3bReviewApprove.test.tsx :1-390, with `createCorrection` and `setCorrectionReason` ADDED to its own SVC mock.
At least:
  a. Approved record, APPROVE held: Start a correction disabled with reasonFirst; type a reason -> enabled; press,
     confirm -> createCorrection(TID, 2, '<typed text>', UID) once; the success toast; the reload.
  b. Approved record, APPROVE not held: Start a correction disabled with the noPermission sentence; createCorrection
     never called.
  c. Confirm cancelled -> createCorrection not called. A refusal (createCorrection rejects with a sentence) -> the
     sentence on the page and the typed reason kept.
  d. A draft or prepared record with correctionNo 1: no "Correction" region.
  e. A correction draft `_v2_c2` (supersedes `_v2`, reason stored): "corrects <TID>_v2" and the reason shown; APPROVE
     held: the box pre-filled, Save reason disabled with reasonUnchanged, then with reasonFirst when emptied, enabled
     when changed; press -> setCorrectionReason('<id>', '<text>', UID). APPROVE not held: read-only reason,
     reasonApproverOnly, no Save reason button enabled, setCorrectionReason never called.
  f. A prepared and an approved correction: read-only reason and reasonFrozen; no Save reason.
  g. Records `_v2` approved + `_v2_c2` approved: the `_v2` row shows "Superseded by <TID>_v2_c2". `_v2` approved +
     `_v2_c2` draft: no "Superseded" text anywhere.
  h. Open on an approved older row: the "Viewed record" region shows "Prepared by: " and "Approved by: ", the review
     region and the CP section read only; every button inside it is "View photo", "Reload hand values" or "Close";
     no text box and no radio inside it; Close removes it. Draft and prepared rows have no Open.
  i. With an approved record and APPROVE held: inside the "Verification record" region every button is still only
     "View photo" or "Reload hand values".
No existing test file changes. If any existing test fails, STOP and report the failure and its cause; do not change
the test or work around it.

## Task 5 — Final checks
    npx vitest run --reporter=dot      (whole suite — always)
    npx tsc --noEmit                   (always)
    npm run build                      (required — an existing source file is edited)
Read only each run's summary: test files / tests / failed, and the exit code. If anything fails, list the failing
files, run each alone once, and report both results. Do not change them.

## Task 6 — Report
Write docs/PHASE_80I3C_RESULT.md with: 1 the pre-work output with HEAD and full paths; 2 the baseline (the change list
and the counts); 3 the gate 1a-1c results; 4 the files touched with lines before -> after and LF kept; the
firestore.rules md5 after (must be d1924881743d60a868b98c0e5cbe9d69) and its diff; the page and CP comment diffs
(written from the edits if the files are untracked, and say so); 5 the sentences and button labels the page now
writes; 6 the new tests (counts, names); 7 final vitest / tsc / build counts and exit codes; 8 deviations from this
prompt and prompt errors found; 9 what the first live correction and 80J need from this phase; 10 files read beyond
the list, and why. Then move nothing: the planner moves closed phases' files.

## Constraints
  - Touch ONLY: firestore.rules (Task 2 edits only), src/pages/TemplateVerificationPage.tsx (Task 3b),
    src/pages/TemplateVerificationCpConfirmation.tsx (Task 3a comment only), new
    src/pages/__tests__/phase80i3cCorrection.test.tsx, and docs/PHASE_80I3C_RESULT.md. Anything else, stop and ask.
  - Do NOT change templateVerificationService.ts, the types, any model under src/services/templateVerification/,
    TemplateVerificationReview.tsx, the hand-entry or preparer sections, the list page, App.tsx, storage.rules or
    firestore.indexes.json.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. New and edited files keep LF line endings.
  - Not in this phase: copying anything from the corrected record (V92); correcting a record of a version other than
    the latest published one (the page works on the latest version only; older records are only viewed); who may
    delete a correction draft (unchanged: a holder of prepare, rules :598-599); the report (80J); impact class (81);
    the old validation records (TemplateValidationPage).
  - Do not create, sign, approve or correct a record, deploy, commit or push. Do not write to Firebase. Work only in
    the local folder C:\Users\seela\Desktop\LIMS-New; never on GitHub or a cloud copy. Do not touch the worktree
    .claude/worktrees/phase-75-email-code-login-5aad3b.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_80I3C_RESULT.md` shows the pre-work as expected, the baseline run, the gate 1a-1c passing,
   `firestore.rules` md5 d1924881743d60a868b98c0e5cbe9d69, only the named files touched, no existing test changed, the
   new tests passing, the final suite with no failure other than a known flaky test that passes alone, tsc exit 0,
   build exit 0.
2. The planner reads the rules diff, the page diff and the new test file against this prompt.
3. Rules deploy (R18): the owner pastes the LIVE Firestore rules from the console BEFORE deploying (the planner checks
   they equal md5 91c9ae3b1ff88cfa5ab29b0c1032c140), then runs `firebase deploy --only firestore:rules`.
4. The owner, on the dev server (`npm run dev`), with an account holding `templateVerification.prepare`: open a
   template's Template Verification page; Create verification draft works; Save edits of a test value works; Delete
   draft works with no red sentence (this exercises the first-verification create and the draft update under the new
   rules). The pages look as before; no "Correction" section on a draft. Then the owner closes 80I3C.
