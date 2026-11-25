# Phase 80J2 — "Download report" button and the CP code

## Model and effort
**Claude Opus 5.5 · Effort: High**
Targeted edits to files with existing callers and tests: the record type, the service (one new function, one new check
in `approve`), `firestore.rules` (planner-written edit), the approve blockers, the CP confirmation section and the page;
one new pure model file, one new loader file and new tests. The hard parts are silent: (1) every verification record
already stored has NO `cpCode` field, so reading one must give null, never "cannot be read" (that would stop the page);
(2) the rules edit is used by every write of every verification and no test runs the rules, so it must be byte for byte
the one given; (3) the CP section is BLIND (V52): it may read the new field but nothing the app calculated; (4) the
download must not drop the preparer's unsaved set edits or reload the page. STOP if any fact below is wrong, if the
gate fails, or if an existing test fails other than a known flaky one or the lines this prompt lets you change.

## Context for a fresh session
Governing: `docs/PHASE_80J1_STATUS.md`, sections "Owner rulings for 80J" (V105-V115) and "Owner rulings for 80J2"
(V116-V120, 2026-11-23). Previous RESULT: `docs/completed/PHASE_80J1_RESULT.md` (final 320 test files / 5852 tests,
0 failed, exit 0; tsc 0; build not run; HEAD 4cf4cb4); its §9 lists what 80J2 must load.

Owner rulings for this phase:
- **V106** A report can be produced at any status; a draft or prepared record prints with the draft mark (80J1 does it).
- **V107** The report of an approved record that a later APPROVED correction replaced carries the superseded line
  (80J1 prints it when given `supersededBy`).
- **V108** Anyone who can open the Template Verification page may produce the report.
- **V111** The CP code and issue (e.g. "SCS-CP-01 ...") is typed once by the approver in the CP confirmation section and
  frozen at approval; 80J1 prints it when given, "รอกรอก / Pending" otherwise.
- **V116** The CP code has its own box and "Save CP code" button in the CP confirmation section, for a holder of
  `templateVerification.approve` while the record is a draft or prepared; saved at once; changeable until approval;
  frozen at approval.
- **V117** Approve needs a saved CP code: the Approve button is disabled with a reason, and the service and the Firestore
  rules refuse the approval without it. Leave: ADD a CP code to the test data of the existing approval tests (Task 6a).
- **V118** "Download report" at the top of the record (beside the status line) at every status, for every signed-in
  user, and in the read-only view of an older approved record.
- **V119** If the company logo cannot be downloaded, the file is still made without the logo and the page shows a yellow
  note; any other load failure makes no file and shows the reason in red.
- **V120** Leave: ADD "Download report" / "Save CP code" to the allowed button names of five existing checks (Task 6b).
- Agreed planner choices: CP code at most 300 characters after trimming, never blank; a correction record starts with
  no CP code (nothing copied); the download reads everything fresh at the click; the time printed is the click time;
  file name `<record id>_verification-report.html`.

Verified facts (planner, read only, 2026-11-23 15:5x; `feature/trace-ui` 4cf4cb4; `git status --short` 224 with this
file; every file below LF, no CR):
- `src/types/templateVerification.ts` (163 lines): `TemplateVerification` :51-88, `platformValidationReport` :79.
- `src/services/templateVerificationService.ts` (1597 lines): `MAX_VERIFICATION_TEXT_LENGTH = 300` :139;
  `isTextOrNull` :191; `RECORD_TEXT_OR_NULL_FIELDS` :236-245 (a field in it that is MISSING makes the record unreadable,
  :251); `documentToVerification` :248-307 (`platformValidationReport` :298); `listForTemplate` :411, `getEntries` :419,
  `getConfirmations` :429; `trimmedText` :468-476; `existingRecord` :478-481; `refuseUnlessStatus` :483-492;
  `refuseOverSize` :533-542; `draftDocument` :659-728 (the record object :668-693 with `platformValidationReport: null`
  :685, the stored document :695-724 with :716) — `createDraft` and `createCorrection` both use it; `setDraftText`
  :938-953 (the pattern of a one-field update); `setCorrectionReason` :960-962; `approve` :1308-1367 (its last check
  `refuseOverSize` :1354-1357, then `transaction.update` :1358-1364); the service object :1574-1597
  (`setCorrectionReason` :1584).
- `firestore.rules` (1510 lines, LF, md5 d1924881743d60a868b98c0e5cbe9d69 = the live rules after the 80I3C deploy):
  block header comment :447-470; `isApproval` :559-569; `isCorrectionReasonUpdate` :571-580; create :585-601
  (`conclusionJson == null` :595); update :602-610. The draft branches use `hasOnly` lists, so no existing branch can
  write a new field.
- `src/services/templateVerification/reviewModel.ts` (328 lines): `REVIEW_TEXT` :47-68; `approveBlockers` :208-259
  (conclusion problem :251-255, `tooLarge` :256, `busy` after it).
- `src/services/templateVerification/cpConfirmationModel.ts`: `CP_TEXT_MAX_LENGTH = 300` :45.
- `src/pages/TemplateVerificationCpConfirmation.tsx` (372 lines): header comment :1-30 (BLIND :22-27); `TextBox`
  :110-137 (an `<input>` inside a `<label>` with the title); props :139-148; `open` / `withForms` :186-187; the
  section :302-371 (heading :304, the no-permission line :305).
- `src/pages/TemplateVerificationPage.tsx` (1144 lines): header comment :1-35; `Action` :190-203; `userName` :217-222;
  `load` :254-296; `supersededBy` :326-327 (an APPROVED record whose `supersedes` is the id); `run` :358-382 (it
  discards unsaved edits and reloads: do NOT use it for the download); `busy` :476; `actionError` :500-504;
  `working` status line :505; record section :549 (`aria-label="Verification record"`), its header row :550-572;
  `CpConfirmationSection` of the current record :694-704; viewed record section :822, header :823-828 (Close button).
- `src/services/companyInfoService.ts`: `getCompanyInfo` :43-63 (throws on a read error, null when there is no
  document); `formatCompanyAddress` :239-250. `src/services/companyLogo.ts`: `resolveCompanyLogo(company)` :48-61
  (a data URL; '' when `logoUrl` is set but the download fails; never throws).
- 80J1: `src/services/templateVerification/verificationReportContent.ts` `VerificationReportInput` :53-66,
  `verificationReportFileName` :807, `buildVerificationReportContent` :842; `verificationReportHtml.ts`
  `buildVerificationReportHtml` :264. Do not change them; they take the CP code as `input.cpCode`.
- `tsconfig.json` excludes test files, so tsc does not check them.
- Existing tests this phase may change (and ONLY these lines, by adding):
  `src/services/__tests__/phase80hVerificationService.test.ts` :274, :829, :844 (successful `approve`);
  `src/services/__tests__/phase80h2VerificationEvidence.test.ts` :590 (successful `approve`);
  `src/services/__tests__/phase80i3bReviewModel.test.ts` :91 (`preparedRecord` helper);
  `src/pages/__tests__/phase80i3bReviewApprove.test.tsx` :238 (`preparedRecord` helper), :360;
  `src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx` :603;
  `src/pages/__tests__/phase80i3cCorrection.test.tsx` :378, :642;
  `src/pages/__tests__/phase80i3CpConfirmationSection.test.tsx` :352.
  Not broken (the new button is disabled while the page is busy): `phase80i1...:398`, `phase80i3cCorrection...:448-454`.

The problem: the report code of 80J1 is not reachable from the app, and the record has nowhere to keep the CP code, so
every report prints the CP code as pending and nothing stops an approval without it.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_80J2_PROMPT_REPORT_BUTTON_CP_CODE.md — this file
  - firestore.rules :447-470, :555-612 — Task 1, Task 2
  - src/types/templateVerification.ts :51-88
  - src/services/templateVerificationService.ts :134-160, :184-307, :398-436, :466-500, :533-545, :655-728, :930-963,
    :1300-1367, :1574-1597
  - src/services/templateVerification/reviewModel.ts :1-70, :185-259
  - src/services/templateVerification/cpConfirmationModel.ts :35-50
  - src/pages/TemplateVerificationCpConfirmation.tsx (whole file, 372 lines)
  - src/pages/TemplateVerificationPage.tsx :1-70, :185-260, :300-330, :355-385, :470-510, :540-575, :690-710, :818-850
  - src/services/companyInfoService.ts :1-20, :40-63, :236-250; src/services/companyLogo.ts :45-61
  - src/services/templateVerification/verificationReportContent.ts :40-66, :800-845
  - the test lines listed in Task 6, with 20 lines around each
  - for the new tests, to COPY set-ups from (not import): src/services/__tests__/phase80hVerificationService.test.ts
    :1-280; src/services/__tests__/phase80i3bReviewModel.test.ts :1-160;
    src/pages/__tests__/phase80i3cCorrection.test.tsx :1-400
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
which you must not touch); 224 status lines; a dev server, if any, running from C:\Users\seela\Desktop\LIMS-New.

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_80J1_RESULT.md — final 320 files / 5852 tests, 0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_80J1_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

(planner: empty on 2026-11-23 15:5x.) If HEAD is 4cf4cb4 AND the list is empty: do NOT run the suite now; the baseline
is the previous RESULT's counts; say so and show the empty list. Otherwise report the list, run
npx vitest run --reporter=dot and npx tsc --noEmit once and record the counts. Known flaky tests (pass alone):
phase79dCorrections 3c, phase80dPlatformValidationField "signDossier refuses while the field is null",
phase77WorkEntryPage "summary -> Save".

## Task 1 — The gate (nothing else starts until it passes)
1a. firestore.rules is 1510 lines, LF, md5 d1924881743d60a868b98c0e5cbe9d69 (Get-FileHash -Algorithm MD5). Else STOP.
1b. These lines are exactly (leading spaces as shown):
      :456 `    // are locked, never the sets, the lock or the plan. A prepared record`
      :457 `    // changes only to 'approved', by someone other than its preparer; an`
      :458 `    // approved record never changes. Only a draft is deleted, in the same`
      :561 `          resource.data.status == 'prepared' &&`
      :580 `      }` and :581 is empty
      :595 `        request.resource.data.conclusionJson == null &&`
      :602 `      // FR3 (a draft), FR4 (prepared -> approved), V104 (a correction's reason); FR5: no other update.`
      :610 `        isCorrectionReasonUpdate();`
    Else STOP.
1c. Search src/ (not tests) for every place that builds a stored verification record document or a
    TemplateVerification object. Expected: only templateVerificationService.ts `draftDocument` (:668 and :695) and
    `documentToVerification`. Any other (a migration, a copy, a fixture in app code): STOP and report.
1d. Search src/ for `cpCode`. Expected: only the 80J1 files (verificationReportContent.ts and its test). Else STOP.

## Task 2 — firestore.rules (planner-written; apply exactly, nothing else)
Line numbers are those of the file BEFORE any edit; apply from the bottom up.
  2a. Replace :610 `        isCorrectionReasonUpdate();` by the two lines
          `        isCorrectionReasonUpdate() ||`
          `        isCpCodeUpdate();`
  2b. Replace :602 by
          `      // FR3 (a draft), FR4 (prepared -> approved), V104 (a correction's reason), V116 (the CP code); FR5: no other update.`
  2c. After :595 insert `        request.resource.data.cpCode == null &&`
  2d. After :580 (the `      }` closing isCorrectionReasonUpdate) insert these 11 lines:
      // V116 / V117: the CP code (code and issue of the calibration procedure), saved by a holder of approve while the
      // record is a draft or prepared; the approval does not change it (isApproval), so it is frozen from then on.
      function isCpCodeUpdate() {
        return canApprove() &&
          resource.data.status in ['draft', 'prepared'] &&
          changedKeys().hasOnly(['cpCode', 'updatedAt', 'updatedBy']) &&
          request.resource.data.cpCode is string &&
          request.resource.data.cpCode.size() > 0 &&
          request.resource.data.updatedBy == request.auth.uid &&
          request.resource.data.updatedAt == request.time;
      }
      (6 spaces before `//` and `function` and the closing `}`; 8 before `return`; 10 before each condition.)
  2e. After :561 insert (10 spaces each):
          resource.data.get('cpCode', null) is string &&
          resource.data.cpCode.size() > 0 &&
  2f. Replace :457-458 by these four lines (4 spaces before `//`):
    // changes only to 'approved', by someone other than its preparer; an
    // approved record never changes. The CP code (V116, V117) is changed only
    // by a holder of approve while the record is a draft or prepared, and the
    // approval needs it. Only a draft is deleted, in the same
Expected result: 1527 lines, LF, md5 c7bfcb41dc41d962f8dddb2750c91cfd (the planner applied these edits to a copy outside
the repo). If yours differs, show the diff against the original and STOP; do not "fix" it towards the md5 by guessing.

## Task 3 — Type, service, approve blockers, CP code model
3a. Type: add `cpCode: string | null;` to `TemplateVerification` after `platformValidationReport` (:79), with the doc
    comment `/** V116: the CP code and issue, saved by the approver while draft or prepared; frozen at approval. Records
    stored before 80J2 have none (read as null). */`. Update the file's header comment in one line (80J2: cpCode).
3b. documentToVerification: `cpCode` is NOT added to RECORD_TEXT_OR_NULL_FIELDS. A missing field (undefined) reads as
    null; null or a string is taken as it is; anything else throws `unreadable(subject, 'cpCode')`.
3c. draftDocument: `cpCode: null` in the record object and in the stored document (after `platformValidationReport`).
3d. New `setCpCode(id: string, text: string, uid: string): Promise<TemplateVerification>` after setCorrectionReason,
    written like setDraftText: action `cannot take the CP code`; requireDocumentId, requireUid;
    `trimmedText(text, 'the CP code', ...)`; in a transaction: existingRecord, `refuseUnlessStatus(record, ['draft',
    'prepared'], action)`, refuseOverSize of the record with the new code, then
    `transaction.update(recordRef(id), { cpCode: value, updatedAt: serverTimestamp(), updatedBy: uid })`; readBack.
    No permission check in the service (as every other function; the rules check it). Add it to the service object
    after `setCorrectionReason`.
3e. approve: add ONE check, the LAST one, after `refuseOverSize(...)` (:1354-1357) and before `transaction.update`:
      if (record.cpCode === null || record.cpCode.trim() === '') {
        throw refusal(recordName(id), action, 'the CP code is not saved; the approver saves it in the formula confirmation section (V117)');
      }
    It is last on purpose: every existing refusal test keeps its own message. `approve` writes nothing else new; the
    stored cpCode is not touched. Update approve's doc comment in one line.
3f. reviewModel.ts: add to REVIEW_TEXT
      `noCpCode: 'The CP code is not saved yet (Formula confirmation against the CP).',`
    and in approveBlockers, after the `tooLarge` line (:256) and before the `busy` line:
      `if ((record.cpCode ?? '').trim() === '') reasons.push(REVIEW_TEXT.noCpCode);`
    (`?? ''`: test fixtures made before 80J2 have no cpCode.) Change the comment :203-204 to say the order follows
    approve's refusals, the CP code last.
3g. New pure file src/services/templateVerification/cpCodeModel.ts (no Firestore, no React):
      export const CP_CODE_TEXT = {
        label: 'CP code and issue',
        hint: 'For example: SCS-CP-01 Issue 3',
        line: (code: string | null): string => `CP code and issue: ${code ?? 'not saved yet'}`,
        blank: 'Type the CP code and issue.',
        tooLong: (n: number): string => `The CP code is ${n} characters, over the ${CP_TEXT_MAX_LENGTH} allowed.`,
        unchanged: 'This CP code is already saved.',
        closed: 'The CP code can be changed only while the record is a draft or prepared.',
        saved: 'CP code saved.',
      } as const;
      export function cpCodeBlockers(text: string, saved: string | null, status: TemplateVerificationStatus): string[]
    Reasons, in this order: status not draft / prepared -> closed; trimmed text blank -> blank; over CP_TEXT_MAX_LENGTH
    (import it from cpConfirmationModel.ts) -> tooLong(n); trimmed text equal to `saved` -> unchanged.

## Task 4 — CP confirmation section (TemplateVerificationCpConfirmation.tsx)
4a. New optional prop `onRecordChanged?: () => Promise<unknown>` (called after a saved CP code).
4b. Under the heading (:304), before the no-permission line, a block `data-testid="cp-code"`:
    - for EVERY user and status: `<p>` with CP_CODE_TEXT.line(record.cpCode ?? null) (data-testid="cp-code-line");
    - only when `withForms` (canApprove and draft / prepared): a TextBox titled CP_CODE_TEXT.label with
      CP_CODE_TEXT.hint, showing the typed text, or the saved code while nothing is typed; a PRIMARY button
      "Save CP code", disabled while a confirmation or the save runs or while cpCodeBlockers gives a reason; the
      reasons listed under it (data-testid="cp-code-blockers"), as the formula forms do.
    - Save: calls templateVerificationService.setCpCode(record.id, typed text, uid). Success: toast CP_CODE_TEXT.saved,
      the typed text is cleared (the box shows the saved code), then `await onRecordChanged?.()`. Refusal: the message
      in the section's existing red refusal box and a toast; the typed text stays.
    - No new no-permission sentence (the existing one stays the only one). No other change to the rows or forms.
4c. BLIND: the section reads only `record.cpCode` in addition to what it reads now; add it to the header comment's
    BLIND list and add one header line for 80J2 (V116).

## Task 5 — The download (new loader file + page)
5a. New file src/services/verificationReportDownload.ts (imports: templateVerificationService, getCompanyInfo and
    formatCompanyAddress, resolveCompanyLogo, the two 80J1 builders and verificationReportFileName, types):
      export async function loadVerificationReportInput(record: TemplateVerification,
        userName: (uid: string | null) => string, printedAt: Date):
        Promise<{ input: VerificationReportInput; logoMissing: boolean }>
      - `listForTemplate(record.templateId)`; `fresh` = the listed record with record.id; none -> throw
        `Verification ${record.id} no longer exists; reload the page.`
      - supersededBy = the listed record with status 'approved' and supersedes === fresh.id (the page's rule :326-327),
        as `{ id, correctionNo }`, else null.
      - in parallel: getEntries(fresh.id), getConfirmations(fresh.id), getCompanyInfo(); then
        `logo = await resolveCompanyLogo(company)`.
      - company = { name: company?.companyName ?? '', address: company ? formatCompanyAddress(company.address) : '',
        logoDataUrl: logo || null }; logoMissing = Boolean(company?.logoUrl) && logo === ''.
      - input = { record: fresh, entries, confirmations, userName, company, cpCode: fresh.cpCode ?? null,
        supersededBy, printedAt }. Any error other than the logo goes up unchanged.
      export function saveHtmlFile(html: string, fileName: string): void
      - Blob([html], { type: 'text/html;charset=utf-8' }), URL.createObjectURL, a temporary <a download=fileName>
        clicked and removed, then URL.revokeObjectURL.
      export async function downloadVerificationReport(record, userName, printedAt: Date = new Date()):
        Promise<{ fileName: string; logoMissing: boolean }>
      - load, then buildVerificationReportHtml(buildVerificationReportContent(input)), fileName =
        verificationReportFileName(input.record), saveHtmlFile, return. The only clock read is the default argument.
5b. Page (TemplateVerificationPage.tsx):
    - state `reportNote: string | null`.
    - `downloadReport(target: TemplateVerification)`: return if busy; setWorking('Building the report...');
      setActionError(null); setReportNote(null); then
      `const { downloadVerificationReport } = await import('../services/verificationReportDownload');`
      (a dynamic import, so the page and its existing tests do not load the company / Storage modules until a click);
      success -> toast `Report ${fileName} downloaded.` and, if logoMissing, setReportNote('The company logo could not
      be downloaded; the report was made without it.'); failure -> setActionError(`The report could not be made:
      ${message}`) and a toast; finally setWorking(null). It does NOT call run(), discardEdits() or load().
    - Under the actionError box (:500-504): the note, when set, as
      `<p className="text-sm text-amber-800 border border-amber-200 bg-amber-50 rounded-lg px-3 py-2" data-testid="report-note">`.
    - Record header row (:550-572): a right-hand group shown at EVERY status whose first item is
      `<Action label="Download report" onClick={() => downloadReport(record)} busy={busy} reason={null} className={SECONDARY} />`;
      the draft-only buttons stay as they are, after it.
    - Viewed record header (:823-828): the same Action for `viewed`, before Close.
    - Current record's CpConfirmationSection (:694-704): pass `onRecordChanged={async () => { await load(); }}`. The
      viewed record's section gets nothing new.
    - Header comment: one line for 80J2 (V116, V118, V119).

## Task 6 — Existing tests: ONLY these additions (V117, V120); nothing removed or otherwise changed
6a. V117 (a CP code in the test data):
    - phase80hVerificationService.test.ts: insert before :274 `  await service.setCpCode(ID, 'SCS-CP-01', B);`; before
      :829 and before :844 `    await service.setCpCode(ID, 'SCS-CP-01', B);`.
    - phase80h2VerificationEvidence.test.ts: insert before :590 `    await service.setCpCode(ID, 'SCS-CP-01', B);`.
    - phase80i3bReviewModel.test.ts: after :91 insert `    cpCode: 'SCS-CP-01',`.
    - phase80i3bReviewApprove.test.tsx: after :238 insert `    cpCode: 'SCS-CP-01',`.
6b. V120 (allowed button names):
    - phase80i1TemplateVerificationPage.test.tsx :603, phase80i3bReviewApprove.test.tsx :360,
      phase80i3cCorrection.test.tsx :378: the list `['View photo', 'Reload hand values']` becomes
      `['View photo', 'Reload hand values', 'Download report']`.
    - phase80i3cCorrection.test.tsx :642: `['View photo', 'Reload hand values', 'Close']` becomes
      `['View photo', 'Reload hand values', 'Close', 'Download report']`.
    - phase80i3CpConfirmationSection.test.tsx :352: `name === 'Confirm formula'` becomes
      `name === 'Confirm formula' || name === 'Save CP code'`.
If any OTHER existing test fails, or one of these needs anything more, STOP and report the failure and its cause.

## Task 7 — New tests (no .skip / .only; set-ups copied, not imported)
7a. src/services/__tests__/phase80j2CpCodeService.test.ts — the Firebase fake as phase80hVerificationService.test.ts
    (copied). S1 a stored record without the cpCode field reads with cpCode null; cpCode 5 -> "cannot be read: cpCode".
    S2 createDraft and createCorrection store `cpCode: null`. S3 setCpCode on a draft and on a prepared record stores
    the trimmed text with updatedBy = the caller; a second call replaces it. S4 setCpCode refuses an approved record,
    a blank text, 301 characters, a missing record, each writing nothing (store compared before and after).
    S5 approve refuses a prepared record that meets everything else but has no CP code, with the CP-code sentence,
    writing nothing; after setCpCode it approves and the stored cpCode is unchanged. (S5 may build its prepared record
    as phase80hVerificationService.test.ts :235-276 does; slow is accepted.)
7b. src/services/__tests__/phase80j2ReportModels.test.ts — approveBlockers (record helper copied from
    phase80i3bReviewModel.test.ts): cpCode missing / null / '  ' -> REVIEW_TEXT.noCpCode once, after any tooLarge
    reason and before busy; a saved code -> absent. cpCodeBlockers: each reason and its order; '  X  ' equal to saved
    'X' -> unchanged; 300 characters allowed, 301 refused.
7c. src/services/__tests__/phase80j2ReportDownload.test.ts — templateVerificationService, companyInfoService and
    companyLogo mocked: D1 the FRESH listed record is used (passed record cpCode null, listed 'SCS-CP-01' -> input.cpCode
    'SCS-CP-01'); entries / confirmations of that id; company name, formatCompanyAddress text, logo data URL;
    printedAt and userName passed through. D2 supersededBy from an approved record whose supersedes is the id; a DRAFT
    correction gives null. D3 logoUrl set + '' -> logoDataUrl null, logoMissing true; no logoUrl -> false; no company
    document -> '', '', null. D4 record gone from the list, getEntries failing, getCompanyInfo failing -> each throws and
    no file is saved. D5 downloadVerificationReport with the real 80J1 builders on a small record (any fixture of
    src/services/__tests__/phase80j1VerificationReport.test.ts may be copied): URL.createObjectURL / revokeObjectURL
    stubbed; the Blob type is 'text/html;charset=utf-8'; the anchor's download is `${id}_verification-report.html`;
    the Blob text equals buildVerificationReportHtml(buildVerificationReportContent(input)).
7d. src/pages/__tests__/phase80j2ReportButtonCpCode.test.tsx — mocks and records copied from
    phase80i3cCorrection.test.tsx; `vi.mock('../../services/verificationReportDownload', ...)` with a
    downloadVerificationReport vi.fn. P1 "Download report" inside the "Verification record" region for a draft, a
    prepared and an approved record, also for a user holding no permission; a click calls it once with that record and
    a function. P2 the viewed older approved record: the button inside "Viewed record"; called with the viewed record.
    P3 while it runs (a pending promise): every button but the back button is disabled and the status line shows;
    on an unlocked draft with one unsaved set edit the edit is still there afterwards and listForTemplate was not
    called again. P4 a failure -> the red action-error holds the reason, no note; logoMissing -> the amber report-note.
    P5 CP code with APPROVE on a draft and on a prepared record: box and "Save CP code"; blank -> disabled with
    CP_CODE_TEXT.blank; typed text -> SVC.setCpCode(id, the typed text, uid), then the page reloads (listForTemplate
    called again); a refusal keeps the text and shows the red refusal. P6 without APPROVE: the line, no text box, no
    Save CP code; an approved record with APPROVE: the line only. P7 a prepared record with APPROVE meeting everything
    else: without a CP code Approve is disabled with REVIEW_TEXT.noCpCode in approve-blockers; with one, no blockers.

## Task 8 — Final checks
    npx vitest run --reporter=dot      (whole suite — always)
    npx tsc --noEmit                   (always)
    npm run build                      (required — existing source files are edited)
Read only each run's summary: test files / tests / failed, and the exit code. If anything fails, list the failing
files, run each alone once, and report both results. Do not change them.

## Task 9 — Report
Write docs/PHASE_80J2_RESULT.md with: 1 the pre-work output with HEAD and full paths; 2 the baseline (the change list,
carried or run, the counts); 3 gate 1a-1d results; 4 the files touched with lines before -> after, LF kept, and the
firestore.rules md5 after (must be c7bfcb41dc41d962f8dddb2750c91cfd) with its diff; the diffs of the existing source
files (written from the edits if a file is untracked, and say so); 5 every existing test line changed, before -> after
(must be exactly Task 6); 6 the sentences and button labels the screen now writes; 7 the new tests (files, counts,
names); 8 final vitest / tsc / build counts and exit codes; 9 deviations and prompt errors found; 10 what the owner
check and 80J3 need; 11 files read beyond the list, and why. Move nothing: the planner moves closed phases' files.

## Constraints
  - Touch ONLY: firestore.rules (Task 2), src/types/templateVerification.ts, src/services/templateVerificationService.ts,
    src/services/templateVerification/reviewModel.ts, src/pages/TemplateVerificationCpConfirmation.tsx,
    src/pages/TemplateVerificationPage.tsx (each as in Tasks 3-5), the new files
    src/services/templateVerification/cpCodeModel.ts and src/services/verificationReportDownload.ts, the four new test
    files of Task 7, the existing test lines of Task 6, and docs/PHASE_80J2_RESULT.md. Anything else, stop and ask.
  - Do NOT change the 80J1 files (verificationReportContent.ts, verificationReportHtml.ts, their test),
    TemplateVerificationReview.tsx, the hand-entry or preparer sections, the list page, App.tsx, storage.rules,
    firestore.indexes.json, anything under src/services/validationReport/ or TemplateValidationPage.tsx (80J3), and
    do not import from src/services/validationReport/.
  - Do NOT modify existing tests beyond Task 6. If you think you must, stop and explain.
  - Do NOT add dependencies. New and edited files keep LF line endings.
  - BLIND (V52): the CP section and the page still render no value the app calculated; the download is a separate
    file the user asked for (V108) and is not shown on the page.
  - Not in this phase: copying a CP code into a correction; a PDF; a button on the list page; the old report (80J3);
    a hosting deploy (P1: the uncommitted 80E code would ship).
  - Do not create, sign, approve or correct a record, deploy, commit or push. Do not write to Firebase. Work only in
    the local folder C:\Users\seela\Desktop\LIMS-New; never on GitHub or a cloud copy. Do not touch the worktree
    .claude/worktrees/phase-75-email-code-login-5aad3b.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_80J2_RESULT.md` shows the pre-work as expected, the baseline (carried with the empty list, or run), the
   gate 1a-1d passing, `firestore.rules` md5 c7bfcb41dc41d962f8dddb2750c91cfd, only the named files touched, the
   existing test lines changed exactly as Task 6, the new tests passing, the final suite with no failure other than a
   known flaky test that passes alone, tsc exit 0, build exit 0.
2. The planner reads the rules diff, the source diffs and the new test files against this prompt.
3. Rules deploy (R18): the owner pastes the LIVE Firestore rules from the console BEFORE deploying (the planner checks
   they equal md5 d1924881743d60a868b98c0e5cbe9d69), then runs `firebase deploy --only firestore:rules`.
4. The owner, on the dev server (`npm run dev`), signed in with an account holding both permissions (the planner gives
   the steps one by one in the chat):
   a. On a template's Template Verification page with a test draft (create one if there is none — this exercises the
      new create rule): "Download report" is at the top of the record; the file `<record id>_verification-report.html`
      downloads; opened in Chrome it shows the draft mark and the CP code as "รอกรอก / Pending".
   b. In "Formula confirmation against the CP": type a CP code, press "Save CP code": a green message, the line shows
      the code; after F5 it is still there (the first live write under the new rule).
   c. "Download report" again: section 1 of the file shows the code.
   d. Signed in as the user without the approve permission: the CP code line shows, with no box and no Save button;
      "Download report" works.
   e. Delete the test draft with no red sentence.
   Not checked live (no record has been approved yet): the approval with a CP code and the superseded line — the new
   tests cover them. Then the owner closes 80J2.
