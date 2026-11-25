# Phase 80I2B — Preparer texts and signature, the way in, leftover photos

## Model and effort
**Claude Opus 5.5 · Effort: High**
Edits to files that have callers and tests (the verification service, the hand-entry model and section, the page,
the side menu, the routes) plus new files. Two failures would be silent: (1) a "delete unused photos" function that
removes a photo an entry names: the evidence of a hand value is lost and nothing errors until the approver opens it;
(2) a side-menu filter that shows or hides items for every user of the lab. Task 1 is a gate for (1) and for the
room a signature has; nothing else starts until it passes. STOP, do not work around, if: the classifier of Task 1 can
mark as removable any file an entry names; the signature room of any fixture is under 100 000 characters; any
existing test other than the two lines named in Task 3 fails; or a fact in this prompt is wrong.

## Context for a fresh session
Governing: `docs/PHASE_80D_STATUS.md`, sections "Owner rulings for 80I2B" (V76-V82), "Owner rulings for 80I2" (V70-V75)
and "Owner rulings for 80I" (V63-V69). Previous RESULTs: `docs/completed/PHASE_80I2_RESULT.md` (section 9 = what this
phase needs) and `docs/completed/PHASE_80I2_CORRECTION_RESULT.md` (final 309 test files / 5610 tests, 0 failed, exit 0;
tsc exit 0; build not run; HEAD 4cf4cb4). 80I2 closed 2026-11-20 with its correction; both rule files live = repo.

What the owner ruled for this phase (one phase, V77):
- **V76** an aggregate's result is never shown on a step card, only the values it takes.
- **V78** the Platform Validation Report is typed by the preparer (as built). **V80** the calculator used is free
  text with a line under the box: it must display at least 10 digits (V46). No tick box.
- **V81** the preparer must have a Position in User Management to sign; name and Position read-only in
  `RecordSignOffModal`.
- **V79** leftover photos: (a) in an OPEN draft, a new service function deletes the photos no stored entry names,
  with a button; (b) after a `deleteDraft` whose photo removal failed, a button for `deleteLeftoverEvidence`.
- **V70** keep unsaved set edits after a refused action (today `run()` drops them).
- **V71 / V82** a side-menu item "Template Verification" for holders of `templateVerification.prepare` or `.approve`,
  opening a new list: one row per Recorder Template with a published version (`version > 0`), its latest published
  version and the status of that version's newest verification record, linking to the verification page.
- **Q56 A** no real signing in this phase's owner check (a prepared record can never be deleted, V55).

Verified facts (planner, 2026-11-20, owner's PC, read only, `--no-optional-locks`):
- Repo: `feature/trace-ui` 4cf4cb4; worktrees: main and `.claude/worktrees/phase-75-email-code-login-5aad3b`
  (0a77e73); `git status --short` 194 lines; no file outside docs/, node_modules/, .git/, dist/, .claude/ newer than
  `docs/completed/PHASE_80I2_CORRECTION_RESULT.md`.
- Service `src/services/templateVerificationService.ts` (1490 lines, LF, no BOM): imports :67-83 (`listAll` from
  'firebase/storage' :83); `entryRef` :166; `recordName` :171; `refusal` :178; `requireDocumentId` :445; `requireUid`
  :451; `setCalculator` :950 and `setPlatformValidationReport` :952-953 (both `setDraftText` :932: draft only, 1-300
  characters after trimming, `MAX_VERIFICATION_TEXT_LENGTH` :133); `signPrepared` :1257-1295 (refuses: a step with no
  entry; a number step whose latest entry has no photo; blank `calculatorUsed`; blank `platformValidationReport`; a
  correction (`correctionNo >= 2`) with a blank `correctionReason`; then `refuseOverSize` :527 measures
  `{ ...record, status: 'prepared', preparedSignature: signed, updatedAt: new Date(), updatedBy: uid }` with
  `documentBytes` against `MAX_DOSSIER_DOCUMENT_BYTES` 900 000, `validationDossierBuild.ts:51`); `deleteDraft`
  :1370-1416 (throws after deleting the record when photos remain, naming `deleteLeftoverEvidence`);
  `deleteEvidenceFiles` :1422-1442 (listAll of the folder, then of each entry folder); `deleteLeftoverEvidence`
  :1449-1466 (refuses while the record exists; returns the number deleted); the service object :1468-1490.
- `src/services/templateVerification/verificationEvidence.ts`: `isNumericStep` :46, `evidencePathOf` :51
  (`templateVerifications/{id}/evidence/{entryId}/{sha256}`), `evidenceFolderOf` :64.
  `src/services/templateVerification/verificationRecord.ts`: `entryIdOf` :48, `buildDraftContent` :195,
  `planFromSets` :341, `latestEntries` :435. Types `src/types/templateVerification.ts`: `VerificationSignature` :33
  (`DigitalSignature` + `signedByUid`; `DigitalSignature` `src/types/index.ts:192-204`), `VerificationEvidence`
  :103-112 (`path`, `fileName`, `contentType`, `bytes`, `sha256` 64 uppercase hex), `HandEntry` :115-131.
- `storage.rules` delete rule :136-142: anyone signed in when the record is gone; in a draft, when the entry
  `entries/{entryId}` does not exist, has `evidence == null`, or `evidence.sha256 != sha256` (:138-141, record + entry:
  NOT yet exercised live); an Admin last (:142). Read :125 (`allow read: if request.auth != null`), list of the folder
  :149-151. No rule changes in this phase.
- `firestore.rules` `becomesPrepared` :549-556 (status 'prepared', `preparedSignature.signedByUid == request.auth.uid`,
  sample confirmed, both texts non-empty); templateVerifications readable by any signed-in user :572.
- Hand-entry model `src/services/templateVerification/handEntryModel.ts` (242 lines): `StepCardAggregate` :112-118
  (`functionName`, `column`, `label`, `shown`, `result`); `stepCard` :140-193, the aggregate map :172-180
  (`result: shownValue(aggregate.value)` :178).
- Hand-entry section `src/pages/TemplateVerificationHandEntry.tsx` (741 lines): props :149-156; `entries` state :158;
  `loadEntries` :176-190; the aggregate block :527-537 (`{aggregate.shown.join(', ')} → {aggregate.result}` :534).
- Page `src/pages/TemplateVerificationPage.tsx` (744 lines): header comment :1-26 (":11-12 signatures are 80I2B");
  imports :28-49; `TEXT` :62-76; `Action` :155-168; `load` :205-245; `record` (newest record of the latest version)
  :253-257; `run()` :281-296 (calls `discardEdits()` on success :286 AND on refusal :292); `deleteDraft` :343-346;
  the record section :408-499 (Delete draft :418-420, `SignedRecord` :423, `HandEntrySection` :494-496).
  `SignedRecord` :586-599.
- Signing pattern to copy (not to edit): `src/pages/TemplateValidationPage.tsx` `POSITION_BLANK` :86,
  `PLATFORM_REPORT_NOT_FILLED` :89, `signBlockedBy` :279-302, the room check before signing :490-498, the modal
  :767-776. `RecordSignOffModal` `src/modules/recorder/components/RecordSignOffModal.tsx:25-49` (returns a
  `DigitalSignature`). `signatureDataRoom` `src/services/validationDossierBuild.ts:290-300` (the pattern for the room).
- Side menu `src/components/Layout.tsx` (423 lines, LF, **starts with a UTF-8 BOM: keep it**): `NavItem` :116-125,
  `SECONDARY_NAV` :135-139, `getCurrentNavItem` :143-146, `can` from `usePermissions` :168 (true for an admin,
  `src/contexts/PermissionContext.tsx:88-89`), `visibleSecondary` :215-217, rendered :302-325. Permission names are
  `PermissionAction` `src/types/index.ts:20`.
- Routes `src/App.tsx` (239 lines): the lazy page :45-46; the verification route under `ProtectedRoute` + `Layout`,
  not `AdminRoute`, :120-128.
- `recorderTemplateService.getAllTemplates()` `src/services/recorderTemplateService.ts:295`;
  `templateVerificationService.listForTemplate(templateId)` :405-410 (sorted by version, then correctionNo).
  `RecorderTemplate.version` "Incremented on each publish; 0 while still an unpublished draft"
  (`src/types/index.ts:1254-1255`). UNVERIFIED: that `template.version` always equals the highest stored
  `RecorderTemplateVersion.version` (the verification page uses the highest stored version, :213-214). Claude Code
  must confirm it in the publish code of `recorderTemplateService.ts` before relying on it; if it does not hold,
  STOP and report.
- Existing tests that this phase may break: `src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx` renders
  the page inside the app and asserts the back link "← Recorder Templates" (:392, :623) and that in one state the
  ONLY button is that link (:623); `src/pages/__tests__/phase80i2HandEntrySection.test.tsx` mocks the service with
  `importOriginal` (:33) and asserts the aggregate text (:277); `src/services/__tests__/phase80i2HandEntryModel.test.ts`
  asserts the card keys (:69) and the aggregate result (:187). The 80H service test fakes Storage with
  `sharedFakeStorage` (`src/services/__tests__/fakeStorage.ts:162`) and mocks 'firebase/storage' with
  `importOriginal` (:99-101).
- Record size already measured (80H RESULT §4.3, `documentBytes` of a whole record with 10 set edits): Force 255 706,
  E2309 201 340, E2658 178 050 bytes.

The problem: a Technician cannot reach the page (the only link is on the admin-only Recorder Templates list), cannot
enter the two texts or sign as preparer (no screen calls `setCalculator`, `setPlatformValidationReport`,
`signPrepared`), a photo left by a failed submission in an open draft can only be removed by deleting the draft, a
refused Save edits throws away the user's unsaved edits, and an aggregate's result on the card can be the app's
answer before the user works it out.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_80I2B_PROMPT_PREPARER_SIGNING.md — this file
  - docs/PHASE_80D_STATUS.md, section "Owner rulings for 80I2B" only — the rulings V76-V82 this prompt carries out
  - docs/completed/PHASE_80I2_RESULT.md sections 8.2 and 9 — what 80I2 left for this phase
  - the line ranges named in this prompt's "Verified facts", and nothing wider unless a task needs it; say in the
    RESULT which wider reads you made and why. Do not survey the codebase.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected: branch
feature/trace-ui at 4cf4cb4; two worktrees (the main folder and .claude/worktrees/phase-75-email-code-login-5aad3b,
which you must not touch); 194 status lines; a dev server, if any, running from C:\Users\seela\Desktop\LIMS-New.

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_80I2_CORRECTION_RESULT.md — final 309 files / 5610 tests, 0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_80I2_CORRECTION_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD is 4cf4cb4 AND that list is empty: do NOT run the suite now. The baseline is the previous RESULT's final
counts; say so in the RESULT and show the empty list. Otherwise: report the list, then run npx vitest run
--reporter=dot and npx tsc --noEmit once and record those counts as the baseline.

## Task 1 — The gate (nothing else starts until this passes)

1a. New pure file src/services/templateVerification/evidenceCleanup.ts (no Firebase import):
    export function classifyEvidenceFiles(
      verificationId: string,
      files: ReadonlyArray<{ path: string; timeCreated: Date }>,
      entries: ReadonlyMap<string, { evidence: { sha256: string } | null } | null>,  // by entryId; null = no entry
      now: Date,
    ): { remove: string[]; named: string[]; recent: string[]; unrecognised: string[] }
    Rules, applied in this order, each file in exactly one list:
      - unrecognised: the path is not exactly `templateVerifications/{verificationId}/evidence/{entryId}/{sha256}`
        with entryId matching ^s[1-9][0-9]*_[1-9][0-9]*$ and sha256 matching ^[0-9A-F]{64}$ (the patterns of
        storage.rules create), or its entryId is not a key of `entries` (the caller did not read it);
      - named: the entry exists, its evidence is not null, and evidence.sha256 === the file's sha256
        (the exact negation of storage.rules :139-141);
      - recent: timeCreated is less than 10 minutes before `now` (a submission may be uploading its photo and about
        to write its entry; this is the planner's design, see Done-when);
      - remove: every other file.
    Lists sorted by path. Does not mutate its inputs.

1b. Gate tests, new file src/services/__tests__/phase80i2bEvidenceCleanup.test.ts:
    i.   A file whose entry names it (same sha256) is NEVER in `remove`, whatever its age: test it at ages 0 s,
         9 min 59 s, 10 min, 1 day; with the entry's evidence sha256 equal to the file's.
    ii.  Every combination of: entry missing / evidence null / other sha256 / same sha256, times age < 10 min /
         >= 10 min, gives exactly the list the rules above say (8 cases), and a file of another record id, a file
         directly under evidence/, a lower-case sha256, an entryId `s0_1`, and an entryId not in `entries` are
         `unrecognised`.
    iii. A generated check: 500 random files (seeded, deterministic) over 20 entryIds with random entry states; for
         each file in `remove`, recompute the storage.rules delete condition (:138-141) by hand in the test and assert
         it is true; for each file in `named`, assert it is false.
    Record the number of tests and the 500-case counts per list in the RESULT.

1c. New pure file src/services/templateVerification/preparerModel.ts with
    export function preparedSignatureRoom(record: TemplateVerification, uid: string,
      signature: Omit<VerificationSignature, 'signatureData' | 'signedByUid'>): number
    = Math.max(0, MAX_DOSSIER_DOCUMENT_BYTES - documentBytes({ ...record, status: 'prepared',
      preparedSignature: { ...signature, signatureData: '', signedByUid: uid }, updatedAt: <a fixed Date>,
      updatedBy: uid })), measured exactly as signPrepared measures (service :1286); the same reasoning as
    signatureDataRoom (validationDossierBuild.ts:276-300). Gate test, new file
    src/services/__tests__/phase80i2bPreparerModel.test.ts: for each of the three fixtures (built as
    phase80i2HandEntryModel.test.ts :53-59 builds them), a record with every field draftDocument fills (service
    :662-687), the sets locked, the plan of planFromSets, 10 set edits, calculatorUsed and platformValidationReport of
    300 characters each, sample confirmed; signer name and Position of 60 Thai characters each. The room must be
    >= 100 000 for all three. Record the three rooms in the RESULT. If any is under 100 000, STOP.

## Task 2 — Texts and the preparer's signature (V78, V80, V81)

2a. In preparerModel.ts add
    export function signBlockers(args: {
      record: TemplateVerification; entries: HandEntry[] | null; uid: string; canPrepare: boolean;
      signerPosition: string; unsavedTexts: string[]; room: number; busy: boolean }): string[]
    One sentence per reason, in this order, mirroring signPrepared (:1257-1295) so that an empty list means the
    service checks will pass:
      'You are not signed in.' (no uid); `You do not hold the permission 'templateVerification.prepare'.`;
      the POSITION_BLANK sentence of TemplateValidationPage.tsx:86 (blank Position, V81);
      'The hand values are not loaded yet.' (entries null);
      `<n> step(s) have no hand value yet; the next is step <k>.` (steps of the plan with no entry);
      `These number steps have no calculator photo: <list>.` (latest entry by latestEntries, isNumericStep);
      'The calculator used is not filled in. Fill it in and save it, then sign.' (stored value null or blank);
      the PLATFORM_REPORT_NOT_FILLED sentence of TemplateValidationPage.tsx:89 (stored value null or blank);
      `Save or discard the change to <the calculator used | the Platform Validation Report> first.` per unsaved text;
      'This is a correction without a reason.' (correctionNo >= 2 and a blank correctionReason);
      'This verification record is too large to hold any signature.' (room 0);
      'Wait for the current work to finish.' (busy).
    It reads the plan ONLY for each step's stepNo and isNumericStep(step); it never returns or renders an app value,
    a read or an aggregate (V52). Tests in phase80i2bPreparerModel.test.ts: for each fixture, all entries present
    (numeric steps with evidence) and both texts stored gives []; then each reason alone gives exactly its sentence.

2b. New file src/pages/TemplateVerificationPreparer.tsx exporting PreparerSection, props
    { record; entries: HandEntry[] | null; canPrepare; uid; signerName; signerPosition; onChanged: () => Promise<void> }:
      - "Calculator used": a text box (stored value as its start), the line "The calculator must display at least 10
        digits." under it, a character count of 300, button "Save calculator used" (setCalculator); and the same for
        "Platform Validation Report" with the line "The Platform Validation Report this verification relies on, e.g.
        its file name and date." and button "Save Platform Validation Report" (setPlatformValidationReport). A box
        whose text differs from the stored value is "unsaved"; "Discard" puts the stored value back.
      - "Sign as preparer": disabled while signBlockers is not empty, with every sentence listed under it; when
        enabled it opens RecordSignOffModal (title `Sign verification <id> as preparer`, signerName, signerPosition)
        unchanged. On confirm: if signatureData is longer than preparedSignatureRoom for the signature as it will be
        stored, show the refusal of TemplateValidationPage.tsx:492-497 adapted to "verification record" and do not
        call the service; else call signPrepared(record.id, { ...signature, signedByUid: uid }, uid), toast
        `Verification <id> signed by the preparer.`, close the modal, await onChanged().
      - A refusal is shown on the section and in a 10 s toast, as the page does; typed texts are kept.
2c. TemplateVerificationHandEntry.tsx: add ONE optional prop `onEntriesChange?: (entries: HandEntry[] | null) => void`,
    called from a useEffect whenever `entries` changes. No other change in this task.
2d. TemplateVerificationPage.tsx: keep the hand-entry section's entries in a state set by onEntriesChange; render
    PreparerSection right after HandEntrySection under the same condition (:494); signerName = userName(uid),
    signerPosition = currentUser?.position?.trim() ?? '' (as TemplateValidationPage.tsx:266-267); onChanged = load.
    Update the header comment line ":11-12" to say what this phase added.

## Task 3 — An aggregate's result is not shown (V76)

3a. handEntryModel.ts: remove `result` from StepCardAggregate (:112-118) and from stepCard (:178); its comments.
3b. TemplateVerificationHandEntry.tsx :534: show `Values: {aggregate.shown.join(', ')}` and the sentence "Work out the
    result yourself." No arrow, no result.
3c. Existing tests — ONLY these two edits are allowed (owner, 2026-11-20 15:46):
    - src/services/__tests__/phase80i2HandEntryModel.test.ts line 187, exactly
        expect(card.aggregates[i].result).toBe(shownValue(aggregate.value));
      replaced by
        expect(Object.keys(card.aggregates[i]).sort()).toEqual(['column', 'functionName', 'label', 'shown']);
    - src/pages/__tests__/phase80i2HandEntrySection.test.tsx line 277, exactly
        expect(aggregates[i].textContent).toContain(`${aggregate.values.map((v) => shownValue(v)).join(', ')} → ${shownValue(aggregate.value)}`);
      replaced by the two lines
        expect(aggregates[i].textContent).toContain(aggregate.values.map((v) => shownValue(v)).join(', '));
        expect(aggregates[i].textContent).not.toContain('→');
    If either line is not exactly as quoted, STOP. Show both diffs in the RESULT.

## Task 4 — The page: kept edits, leftover photos (V70, V79)

4a. run() :281-296: on a refusal do NOT call discardEdits(); the unsaved edits, typed texts and issues stay (the
    record is still reloaded). On success unchanged.
4b. Service: add deleteUnnamedEvidence(id: string, uid: string): Promise<{ deleted: number; named: number;
    recent: number; unrecognised: string[] }> to templateVerificationService.ts and to the service object:
    requireDocumentId / requireUid; getDoc of the record: refuse (refusal(), action 'cannot have its unused calculator
    photos deleted') if it does not exist (say: use deleteLeftoverEvidence) or its status is not 'draft'; listAll of
    evidenceFolderOf(id) and of each entry folder (as deleteEvidenceFiles :1422-1442; a listing error is thrown);
    getMetadata (import from 'firebase/storage', as listAll :83) of each file for timeCreated; getDoc of
    entries/{entryId} for each entry folder; classifyEvidenceFiles(..., new Date()); deleteObject each `remove`
    path; throw naming every file whose delete failed, with the counts so far. No other function changes.
    Tests in phase80i2bEvidenceCleanup.test.ts with their own Storage and Firestore fakes (vi.mock in that file; do
    NOT edit fakeStorage.ts): a named photo is kept; an unnamed old one is deleted; a recent one is kept; a missing
    record and a prepared record are refused and nothing is listed or deleted.
4c. The page, open draft (locked and sample confirmed): a button "Delete unused photos" (prepare holders, as Delete
    draft) with window.confirm "Delete the calculator photos that no hand value names? Nobody should be entering a
    hand value on this draft right now." Then a toast `<deleted> unused photo(s) deleted; <named> kept (named by a
    hand value); <recent> kept (stored less than 10 minutes ago).`, plus the unrecognised paths if any.
4d. The page, after a deleteDraft that threw: if the reloaded records no longer hold that id, keep
    { id, message } in a state and show the message with a button "Delete leftover photos" (deleteLeftoverEvidence);
    on success toast `<n> leftover photo(s) deleted.` and clear the state; on refusal keep the state and show it.
4e. Page tests (new file src/pages/__tests__/phase80i2bPreparerSection.test.tsx, rendering the page as
    phase80i2HandEntrySection.test.tsx does): the two texts save and the stored value comes back; Sign disabled with
    its sentences; Sign enabled when nothing blocks and signPrepared receives the signature with signedByUid; a
    too-large signature is refused without a service call; a refused Save edits keeps the edit on screen; 4c and 4d.

## Task 5 — The way in (V71, V82)

5a. New file src/pages/TemplateVerificationListPage.tsx: getAllTemplates(); the templates with version > 0 (after
    confirming the UNVERIFIED fact above), by name; listForTemplate for each (Promise.allSettled). One row per
    template: name, template status (active / archived), "v<version>", the status of the newest record of that
    version (highest correctionNo; "No verification", "Draft", "Prepared", "Approved", with " (correction <n>)" when
    correctionNo >= 2), a row whose records could not be read shows the reason; a button "Open" to
    `/recorder-templates/<id>/verification`. No app value, plan or set is read.
5b. App.tsx: a lazy route `template-verification` next to the verification route (:120-128), same Suspense pattern,
    under ProtectedRoute + Layout, NOT AdminRoute.
5c. Layout.tsx: NavItem gets an optional `anyPermission?: PermissionAction[]`; a new SECONDARY_NAV item
    { path: '/template-verification', label: 'Template Verification', anyPermission: ['templateVerification.prepare',
    'templateVerification.approve'] } with a new small SVG icon in the style of the existing ones, placed before
    Settings; visibleSecondary keeps its current condition AND (no anyPermission OR any of them `can`). Nothing else
    in Layout.tsx changes; the BOM stays.
5d. Tests (new file src/pages/__tests__/phase80i2bListAndMenu.test.tsx): the menu item shows for prepare only, for
    approve only, for an admin; not for neither; the other items unchanged for all four; the list rows and statuses
    for a set of fake templates and records (none / draft / prepared / approved / correction 2 / a refused read);
    an unpublished template is not listed; Open goes to the verification route.

## Task 6 — Final checks
    npx vitest run --reporter=dot      (whole suite — always)
    npx tsc --noEmit                   (always)
    npm run build                      (required — existing source files are edited)
Read only each run's summary: test files / tests / failed, and the exit code. If anything fails, list the failing
files, run each alone once, and report both results. Do not change them (except the two lines of 3c).

## Task 7 — Report
Write docs/PHASE_80I2B_RESULT.md with: 1 the pre-work output with HEAD and full paths; 2 the baseline (carried with
the empty list, or run); 3 every file touched, lines before -> after, LF / CR and BOM kept; the two test diffs of 3c;
4 the gate: test counts, the 500-case list counts, the three signature rooms; 5 the UNVERIFIED fact of 5a and what
the publish code showed (file:line); 6 the sentences and button labels the screen writes; 7 final vitest / tsc /
build counts and exit codes; 8 deviations from this prompt and planner errors found; 9 what 80I3 needs; 10 files read
beyond the list, and why.

## Constraints
  - Touch ONLY the files named above: edits to templateVerificationService.ts, handEntryModel.ts,
    TemplateVerificationHandEntry.tsx, TemplateVerificationPage.tsx, Layout.tsx, App.tsx and the two test lines of
    3c; new files evidenceCleanup.ts, preparerModel.ts, TemplateVerificationPreparer.tsx,
    TemplateVerificationListPage.tsx, the four new test files and the RESULT. Anything else, stop and ask.
  - Do NOT modify existing tests beyond 3c. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT edit firestore.rules, storage.rules, fakeStorage.ts, RecordSignOffModal.tsx,
    TemplateValidationPage.tsx or the back link of the verification page (asserted by the 80I1 tests).
  - Do NOT change the service's existing sentences (photoRemoval :1038-1045, withPhotoRemoved, deleteDraft).
  - No approval, CP confirmation or viewing a prepared record (80I3); no report (80J); no OCR.
  - Do not sign, deploy, commit or push. Do not write to Firebase. Do not touch the worktree
    .claude/worktrees/phase-75-email-code-login-5aad3b.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_80I2B_RESULT.md` shows the pre-work as expected, the baseline (carried with the empty list, or run), the
   gate passed (no named file ever in `remove`; three rooms >= 100 000), only the named files touched, the two test
   lines changed exactly as 3c, the final suite with no failure other than a known flaky test that passes alone,
   tsc exit 0, build exit 0.
2. The planner reads the new code against this prompt, re-runs the classifier cases outside the repo, and checks the
   diffs of the edited files (no other line changed).
3. The owner checks on the dev server (`npm run dev` from C:\Users\seela\Desktop\LIMS-New), step by step as the
   planner gives them after VERIFY:
   a. Main (Admin) account: the side menu shows "Template Verification"; its list shows one row per published
      template with version and status; Open on Force reaches the verification page.
   b. A non-admin user whose role holds prepare sees the item; a user whose role holds neither prepare nor approve
      does not.
   c. Delete the old test draft of Force (QEib8ZCJMfvIcreCVYNJ_v2), create a new one, and open the same page in a
      second tab. Tab 1: Lock. Tab 2: edit one value, Save edits: refused, and the edit is still on screen.
   d. Confirm the sample: the step 1 card (col_max) shows the values with "Work out the result yourself." and no
      arrow and no result.
   e. Type both texts, save each, press F5: both are still there.
   f. Sign as preparer is disabled and lists why (steps without a hand value, and the rest). Per Q56 A the sign
      window is NOT opened in this check: it can only open once every step has a hand value. The first real signing
      is the first real verification.
   g. Delete unused photos runs and reports its counts (no stray photo is expected, so the storage.rules case
      :138-141 stays not exercised live; the automated tests cover it).
   Then the owner closes 80I2B. Rules stay as they are (no deploy).
