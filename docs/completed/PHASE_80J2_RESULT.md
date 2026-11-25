# Phase 80J2 — RESULT: "Download report" button and the CP code

Built 2026-11-23 on `feature/trace-ui` (HEAD 4cf4cb4), in `C:\Users\seela\Desktop\LIMS-New`. Nothing committed,
pushed or deployed; nothing written to Firebase.

## 1. Pre-work

```
git branch                -> * feature/trace-ui   (others: claude/phase-75-email-code-login-5aad3b, feature/analysis-module,
                             feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master,
                             recovery-before-20251128-113145, recovery/20251128-115142)
git rev-parse --short HEAD -> 4cf4cb4
git worktree list         -> C:/Users/seela/Desktop/LIMS-New                                                     4cf4cb4 [feature/trace-ui]
                             C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]
git status --short | Measure-Object -Line -> 224
node.exe processes        -> 34464 "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev
                             11000 "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
```

As expected: branch feature/trace-ui at 4cf4cb4; two worktrees (the phase-75 one not touched); 224 status lines; the
dev server's vite runs from `C:\Users\seela\Desktop\LIMS-New\node_modules` — nothing from LIMS-New-Backup.

## 2. Baseline

`$since` = LastWriteTime of docs/completed/PHASE_80J1_RESULT.md = 2026-11-23 14:44:18. The change list
(`git ls-files -m -o --exclude-standard -- . ":(exclude)docs"`, newer than `$since`) was EMPTY (count 0) and HEAD was
4cf4cb4, so the suite was NOT run at the start. Baseline carried from 80J1: 320 test files / 5852 tests, 0 failed;
tsc exit 0.

## 3. Gate

- 1a PASS: firestore.rules 1510 lines, 0 CR bytes, md5 d1924881743d60a868b98c0e5cbe9d69.
- 1b PASS: :456, :457, :458, :561, :580 (`      }`), :581 (empty), :595, :602, :610 exactly as the prompt gives them.
- 1c PASS (with a note): the only places in src/ (not tests) that BUILD a verification record are
  templateVerificationService.ts `draftDocument` (:668 record object, :695 stored document) and `documentToVerification`.
  The search also shows `{ ...record, ... }` spreads of an existing record, all used only to measure its size:
  templateVerificationService.ts refuseOverSize calls (:866, :898, :923, :949, :1292, :1355), reviewModel.ts :290
  (approvedSignatureRoom) and preparerModel.ts :90 (preparedSignatureRoom). They copy every field of the record they
  are given, cpCode included, so nothing in them needed a change; I did not treat them as a STOP.
- 1d PASS: `cpCode` in src/ only in verificationReportContent.ts (3) and phase80j1VerificationReport.test.ts (2).

## 4. Files touched

| File | Lines before -> after | State |
| --- | --- | --- |
| firestore.rules | 1510 -> 1527 | tracked (M), LF, md5 after **c7bfcb41dc41d962f8dddb2750c91cfd** |
| src/types/templateVerification.ts | 163 -> 167 | untracked, LF |
| src/services/templateVerificationService.ts | 1597 -> 1626 | untracked, LF |
| src/services/templateVerification/reviewModel.ts | 328 -> 330 | untracked, LF |
| src/pages/TemplateVerificationCpConfirmation.tsx | 372 -> 437 | untracked, LF |
| src/pages/TemplateVerificationPage.tsx | 1144 -> 1186 | untracked, LF |
| src/services/templateVerification/cpCodeModel.ts | new, 41 | LF |
| src/services/verificationReportDownload.ts | new, 102 | LF |
| 4 new test files (section 7) | new | LF |
| 7 existing test files (section 5) | +1 line each where Task 6 inserts | untracked, LF |
| docs/PHASE_80J2_RESULT.md | new | this file |

Every file above: 0 CR bytes after the edits.

### firestore.rules diff (against the 80I3C file, md5 d1924881…)

firestore.rules has older uncommitted changes, so `git diff` against HEAD shows much more than this phase. The diff
below is against the file as it was before this phase: I rebuilt that file from the edited one by undoing the six
edits; the rebuilt copy is 1510 lines with md5 d1924881743d60a868b98c0e5cbe9d69, the same as gate 1a, so this is
exactly what changed.

```
458c458,460
<     // approved record never changes. Only a draft is deleted, in the same
---
>     // approved record never changes. The CP code (V116, V117) is changed only
>     // by a holder of approve while the record is a draft or prepared, and the
>     // approval needs it. Only a draft is deleted, in the same
561a564,565
>           resource.data.get('cpCode', null) is string &&
>           resource.data.cpCode.size() > 0 &&
580a585,595
>       // V116 / V117: the CP code (code and issue of the calibration procedure), saved by a holder of approve while the
>       // record is a draft or prepared; the approval does not change it (isApproval), so it is frozen from then on.
>       function isCpCodeUpdate() {
>         return canApprove() &&
>           resource.data.status in ['draft', 'prepared'] &&
>           changedKeys().hasOnly(['cpCode', 'updatedAt', 'updatedBy']) &&
>           request.resource.data.cpCode is string &&
>           request.resource.data.cpCode.size() > 0 &&
>           request.resource.data.updatedBy == request.auth.uid &&
>           request.resource.data.updatedAt == request.time;
>       }
595a611
>         request.resource.data.cpCode == null &&
602c618
<       // FR3 (a draft), FR4 (prepared -> approved), V104 (a correction's reason); FR5: no other update.
---
>       // FR3 (a draft), FR4 (prepared -> approved), V104 (a correction's reason), V116 (the CP code); FR5: no other update.
610c626,627
<         isCorrectionReasonUpdate();
---
>         isCorrectionReasonUpdate() ||
>         isCpCodeUpdate();
```

(Task 2f replaces :457-458 by four lines whose first line is :457 unchanged, so the diff shows :458 -> three lines.)

### Source diffs (these files are untracked, so the diffs are written from the edits)

src/types/templateVerification.ts
```
@@ header, after " * its photo (HandEntry.evidence)."
+ * Phase 80J2: cpCode (V116), the CP code and issue the approver saves.
@@ TemplateVerification, after platformValidationReport
   platformValidationReport: string | null;
+  /** V116: the CP code and issue, saved by the approver while draft or prepared; frozen at approval. Records
+   * stored before 80J2 have none (read as null). */
+  cpCode: string | null;
   preparedSignature: VerificationSignature | null;
```

src/services/templateVerificationService.ts
```
@@ documentToVerification (cpCode NOT in RECORD_TEXT_OR_NULL_FIELDS)
   if (!Array.isArray(data.setEdits)) throw unreadable(subject, 'setEdits');
+  // V116: records stored before 80J2 have no cpCode field; missing reads as null.
+  if (data.cpCode !== undefined && !isTextOrNull(data.cpCode)) throw unreadable(subject, 'cpCode');
   return {
@@
     platformValidationReport: data.platformValidationReport,
+    cpCode: data.cpCode === undefined ? null : data.cpCode,
     preparedSignature: ...
@@ draftDocument, the record object and the stored document (both)
     platformValidationReport: null,
+    cpCode: null,
     preparedSignature: null,
@@ after setCorrectionReason
+
+/**
+ * V116: the CP code and issue (e.g. "SCS-CP-01 Issue 3"), saved while the record is a draft or prepared; approve
+ * needs it (V117) and leaves it as it is, so it is frozen from then on. The rules allow it only to a holder of
+ * templateVerification.approve.
+ */
+async function setCpCode(id: string, text: string, uid: string): Promise<TemplateVerification> {
+  const action = 'cannot take the CP code';
+  requireDocumentId(id, 'the record id', recordName(String(id)), action);
+  requireUid(uid, recordName(id), action);
+  const value = trimmedText(text, 'the CP code', recordName(id), action);
+  await runTransaction(db, async (transaction) => {
+    const record = existingRecord(await transaction.get(recordRef(id)), id, action);
+    refuseUnlessStatus(record, ['draft', 'prepared'], action);
+    refuseOverSize({ ...record, cpCode: value, updatedAt: new Date(), updatedBy: uid }, action);
+    transaction.update(recordRef(id), { cpCode: value, updatedAt: serverTimestamp(), updatedBy: uid });
+  });
+  return readBack(id);
+}
@@ approve doc comment
  * from the latest hand values and confirmations, read by id in the transaction.
+ * V117 (80J2): the record needs a saved CP code (checked last); the stored cpCode is left as it is.
@@ approve, after refuseOverSize(...), before transaction.update
+    if (record.cpCode === null || record.cpCode.trim() === '') {
+      throw refusal(recordName(id), action, 'the CP code is not saved; the approver saves it in the formula confirmation section (V117)');
+    }
@@ the service object
   setCorrectionReason,
+  setCpCode,
```

src/services/templateVerification/reviewModel.ts
```
@@ REVIEW_TEXT
   tooLarge: 'This verification record is too large to hold the approval.',
+  noCpCode: 'The CP code is not saved yet (Formula confirmation against the CP).',
@@ approveBlockers doc comment
- * Every reason Approve is disabled, in the order of approve's refusals
- * (templateVerificationService.ts :1322-1357), so that an empty list means they
- * pass. Steps that disagree and formulas that do not conform are not reasons
+ * Every reason Approve is disabled, in the order of approve's refusals
+ * (templateVerificationService.ts approve), the CP code last (V117, 80J2), so
+ * that an empty list means they pass. Steps that disagree and formulas that do not conform are not reasons
@@ approveBlockers
   if (room <= 0) reasons.push(REVIEW_TEXT.tooLarge);
+  if ((record.cpCode ?? '').trim() === '') reasons.push(REVIEW_TEXT.noCpCode);
   if (busy) reasons.push(REVIEW_TEXT.busy);
```
(The comment keeps its line count: "(templateVerificationService.ts :1322-1357), so that an empty list means they" /
"pass. Steps ..." became "(templateVerificationService.ts approve), the CP code last (V117, 80J2), so" / "that an empty
list means they pass. Steps ...".)

src/pages/TemplateVerificationCpConfirmation.tsx
```
@@ header comment, after the Confirm-formula bullet
+ * Phase 80J2 (V116): the CP code and issue line for every user; for a holder of approve while the record is a draft
+ * or prepared, its box and "Save CP code" (templateVerificationService.setCpCode, cpCodeBlockers).
@@ BLIND
- * BLIND (V52): this section reads ONLY record.id, record.status and the
+ * BLIND (V52): this section reads ONLY record.id, record.status, record.cpCode and the
@@ imports
+import { CP_CODE_TEXT, cpCodeBlockers } from '../services/templateVerification/cpCodeModel';
@@ props
   onConfirmationsChange?: (confirmations: CpConfirmation[] | null) => void;
+  /** 80J2 4a: called after a saved CP code (the page reloads the record). */
+  onRecordChanged?: () => Promise<unknown>;
-}> = ({ record, template, canApprove, uid, userName, onConfirmationsChange }) => {
+}> = ({ record, template, canApprove, uid, userName, onConfirmationsChange, onRecordChanged }) => {
@@ state
+  // 80J2: the CP code typed (null = nothing typed: the box shows the saved code) and whether its save runs.
+  const [codeTyped, setCodeTyped] = useState<string | null>(null);
+  const [savingCode, setSavingCode] = useState(false);
@@ before renderForm
+  const savedCode = record.cpCode ?? null;
+  const codeBox = codeTyped ?? savedCode ?? '';
+  const codeBlockers = cpCodeBlockers(codeBox, savedCode, record.status);
+
+  /** 80J2 (V116): on success the typed text is cleared (the box shows the saved code); on a refusal it stays. */
+  const saveCode = async () => {
+    if (busy || savingCode) return;
+    setSavingCode(true);
+    setRefusal(null);
+    try {
+      try {
+        await templateVerificationService.setCpCode(record.id, codeBox, uid);
+      } catch (e: any) {
+        const message = messageOf(e);
+        setRefusal(message);
+        showError(message, 10000);
+        return;
+      }
+      success(CP_CODE_TEXT.saved);
+      setCodeTyped(null);
+      await onRecordChanged?.();
+    } finally {
+      setSavingCode(false);
+    }
+  };
@@ under the heading, before the no-permission line
+      <div className="space-y-2" data-testid="cp-code">
+        <p className="text-sm text-gray-700" data-testid="cp-code-line">
+          {CP_CODE_TEXT.line(savedCode)}
+        </p>
+        {withForms && (
+          <>
+            <TextBox title={CP_CODE_TEXT.label} hint={CP_CODE_TEXT.hint} value={codeBox}
+              disabled={busy || savingCode} onChange={(text) => setCodeTyped(text)} />
+            <button type="button" className={PRIMARY} onClick={() => saveCode()}
+              disabled={busy || savingCode || codeBlockers.length > 0}>
+              Save CP code
+            </button>
+            {codeBlockers.length > 0 && (
+              <ul className="text-xs text-gray-600 list-disc pl-5" data-testid="cp-code-blockers">
+                {codeBlockers.map((reason) => (<li key={reason}>{reason}</li>))}
+              </ul>
+            )}
+          </>
+        )}
+      </div>
```
(The JSX is shown here with some props joined on one line; in the file each prop is on its own line.)

src/pages/TemplateVerificationPage.tsx
```
@@ header comment, after the 80I3C line
+ * Phase 80J2 (V116, V118, V119): "Download report" on the record and on a viewed older approved record (the report
+ * file, read fresh by verificationReportDownload.ts; a missing logo is a yellow note); the CP code is saved in the CP section.
@@ state, after viewedId
+  // 80J2 (V119): the note shown after a report made without the company logo.
+  const [reportNote, setReportNote] = useState<string | null>(null);
@@ after `const busy = working !== null;`
+
+  /**
+   * 80J2 (V106, V108, V118, V119): builds and saves the report of `target`, read fresh at the click. Not run():
+   * the unsaved set edits stay and the page is not reloaded.
+   */
+  const downloadReport = async (target: TemplateVerification) => {
+    if (busy) return;
+    setWorking('Building the report...');
+    setActionError(null);
+    setReportNote(null);
+    try {
+      const { downloadVerificationReport } = await import('../services/verificationReportDownload');
+      const { fileName, logoMissing } = await downloadVerificationReport(target, userName);
+      success(`Report ${fileName} downloaded.`);
+      if (logoMissing) setReportNote('The company logo could not be downloaded; the report was made without it.');
+    } catch (e: any) {
+      const message = `The report could not be made: ${e?.message ?? String(e)}`;
+      setActionError(message);
+      showError(message, 10000);
+    } finally {
+      setWorking(null);
+    }
+  };
@@ under the actionError box
+        {reportNote && (
+          <p className="text-sm text-amber-800 border border-amber-200 bg-amber-50 rounded-lg px-3 py-2" data-testid="report-note">
+            {reportNote}
+          </p>
+        )}
@@ record header row: the right-hand group is shown at every status
-                  {record.status === 'draft' && (
-                    <div className="flex items-start gap-3 flex-wrap">
-                      {locked && record.sampleConfirmedAt !== null && ( ...Delete unused photos... )}
-                      <Action label="Delete draft" ... />
-                    </div>
-                  )}
+                  <div className="flex items-start gap-3 flex-wrap">
+                    <Action label="Download report" onClick={() => downloadReport(record)} busy={busy} reason={null} className={SECONDARY} />
+                    {record.status === 'draft' && (
+                      <>
+                        {locked && record.sampleConfirmedAt !== null && ( ...Delete unused photos, unchanged... )}
+                        <Action label="Delete draft" ... unchanged />
+                      </>
+                    )}
+                  </div>
@@ the current record's CpConfirmationSection
                     onConfirmationsChange={setCpConfirmations}
+                    onRecordChanged={async () => {
+                      await load();
+                    }}
@@ viewed record header
-                  <button type="button" className={SECONDARY} onClick={() => setViewedId(null)} disabled={busy}>
-                    Close
-                  </button>
+                  <div className="flex items-start gap-3 flex-wrap">
+                    <Action label="Download report" onClick={() => downloadReport(viewed)} busy={busy} reason={null} className={SECONDARY} />
+                    <button type="button" className={SECONDARY} onClick={() => setViewedId(null)} disabled={busy}>
+                      Close
+                    </button>
+                  </div>
```

New files: src/services/templateVerification/cpCodeModel.ts (CP_CODE_TEXT exactly as Task 3g, cpCodeBlockers: closed,
blank, tooLong(n), unchanged in that order; `unchanged` only for a non-blank text) and
src/services/verificationReportDownload.ts (loadVerificationReportInput, saveHtmlFile, downloadVerificationReport as
Task 5a). saveHtmlFile appends the hidden `<a download>` to document.body, clicks it, then removes it and revokes the
URL in a `finally` (the synchronous revoke is the pattern TemplateValidationPage.tsx :107-110 already uses).

## 5. Existing test lines changed (exactly Task 6; nothing removed)

| File | Line (after) | Before -> after |
| --- | --- | --- |
| src/services/__tests__/phase80hVerificationService.test.ts | :274 | inserted `  await service.setCpCode(ID, 'SCS-CP-01', B);` before the beforeAll `approve` |
| same | :830 | inserted `    await service.setCpCode(ID, 'SCS-CP-01', B);` (was before :829) |
| same | :846 | inserted `    await service.setCpCode(ID, 'SCS-CP-01', B);` (was before :844) |
| src/services/__tests__/phase80h2VerificationEvidence.test.ts | :590 | inserted `    await service.setCpCode(ID, 'SCS-CP-01', B);` |
| src/services/__tests__/phase80i3bReviewModel.test.ts | :92 | inserted `    cpCode: 'SCS-CP-01',` after :91 |
| src/pages/__tests__/phase80i3bReviewApprove.test.tsx | :239 | inserted `    cpCode: 'SCS-CP-01',` after :238 |
| same | :361 (was :360) | `['View photo', 'Reload hand values']` -> `['View photo', 'Reload hand values', 'Download report']` |
| src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx | :603 | same list change |
| src/pages/__tests__/phase80i3cCorrection.test.tsx | :378 | same list change |
| same | :642 | `['View photo', 'Reload hand values', 'Close']` -> `['View photo', 'Reload hand values', 'Close', 'Download report']` |
| src/pages/__tests__/phase80i3CpConfirmationSection.test.tsx | :352 | `name === 'Confirm formula'` -> `name === 'Confirm formula' \|\| name === 'Save CP code'` |

No other existing test needed a change: the 18 existing 80H-80J1 test files (436 tests) passed right after Task 6,
before the new tests were written.

## 6. What the screen now writes

Buttons: **Download report** (record header at every status, and the viewed record header before Close),
**Save CP code** (CP section, holder of approve, draft or prepared).

Sentences:
- Status line while it runs: `Building the report...`
- Toast on success: `Report <record id>_verification-report.html downloaded.`
- Amber note (data-testid report-note): `The company logo could not be downloaded; the report was made without it.`
- Red action error and toast: `The report could not be made: <message>` (e.g. `Verification <id> no longer exists; reload the page.`)
- CP section line (every user, every status): `CP code and issue: <code>` or `CP code and issue: not saved yet`
- CP code box title `CP code and issue`, hint `For example: SCS-CP-01 Issue 3`, the box's `<n> of 300 characters`
- CP code blockers: `The CP code can be changed only while the record is a draft or prepared.` /
  `Type the CP code and issue.` / `The CP code is <n> characters, over the 300 allowed.` / `This CP code is already saved.`
- Toast on save: `CP code saved.`; a refusal: the service sentence in the CP section's red refusal box and a toast,
  e.g. `Template verification '<id>' cannot take the CP code: it is approved, and an approved record never changes (start a correction instead). Nothing was written.`
- Approve blocker: `The CP code is not saved yet (Formula confirmation against the CP).`
- Service refusal of approve: `Template verification '<id>' cannot be approved: the CP code is not saved; the approver saves it in the formula confirmation section (V117). Nothing was written.`

## 7. New tests

| File | Tests | Names |
| --- | --- | --- |
| src/services/__tests__/phase80j2CpCodeService.test.ts | 13 | S1 missing field -> null; cpCode 5 -> unreadable; null / string read as stored. S2 createDraft, createCorrection store `cpCode: null`. S3 draft / prepared: trimmed text, updatedBy = caller, only cpCode/updatedAt/updatedBy change, a second call replaces. S4 approved, blank, 301 (300 taken), missing record — each writes nothing. S5 approve refused without a CP code (writes nothing), approves after setCpCode with the code unchanged; a stored blank code refused. |
| src/services/__tests__/phase80j2ReportModels.test.ts | 11 | approveBlockers: saved code -> none; missing / null / '  ' / '' -> noCpCode once; order tooLarge, noCpCode, busy; last after every other reason; the sentence. cpCodeBlockers: none; each alone; the order; '  X  ' vs 'X' -> unchanged; 300 allowed / 301 refused; the line. |
| src/services/__tests__/phase80j2ReportDownload.test.ts | 13 | D1 fresh listed record, entries / confirmations by its id, company, printedAt and userName passed; missing listed cpCode -> null. D2 approved correction -> supersededBy; draft / prepared correction -> null; an approved record correcting another -> null. D3 logoUrl + '' -> null, logoMissing true; no logoUrl -> false; no company document -> '', '', null. D4 record gone, listForTemplate / getEntries / getCompanyInfo failing -> throws, no Blob, no click. D5 real builders on the E2658 fixture: one Blob 'text/html;charset=utf-8', download `${id}_verification-report.html`, URL revoked, anchor removed, Blob text === buildVerificationReportHtml(buildVerificationReportContent(input)). |
| src/pages/__tests__/phase80j2ReportButtonCpCode.test.tsx | 18 | P1 draft / prepared / approved x (prepare+approve, no permission): button in "Verification record", one call (record, function). P2 viewed record: button before Close, called with the viewed record. P3 pending download: every button but "← Recorder Templates" disabled, status line; the unsaved set edit stays; listForTemplate not called again. P4 failure -> red action error, no note; logoMissing -> amber note, cleared by the next click. P5 draft and prepared: box, blank -> disabled with CP_CODE_TEXT.blank, typed -> setCpCode(id, typed, uid) then reload; refusal keeps the text, red refusal, no reload. P6 without approve: line only; approved with approve: line only; stored record without the field: "not saved yet". P7 prepared meeting everything else: noCpCode only, then none with a code; saving the code on the page clears it. |

Total new: 4 files, 55 tests; no `.skip` / `.only`. Set-ups copied (not imported) from the files the prompt names.
One test-only fix while writing S3: the shared fake's Timestamp is `{ toDate }`, which JSON.stringify shows as `{}`, so
S3 compares stored times through `toDate()`.

## 8. Final checks

- `npx vitest run --reporter=dot` (whole suite): **324 test files (1 failed | 323 passed), 5907 tests (1 failed |
  5906 passed), exit 1.** 324 = 320 + 4 new files; 5907 = 5852 + 55 new tests.
  - The one failure: src/services/__tests__/phase80dPlatformValidationField.test.tsx > "Task 2d - TemplateValidationPage:
    the Platform Validation Report > Fill in: the hint word for word; a blank text cannot be saved (red line); Save calls
    the service, reloads, and Sign is enabled" — `expect(hasText(section(), HINT)).toBe(true)` received false at :589,
    right after `fireEvent.click(button('Fill in'))`.
  - Run alone once: **1 file, 19 tests, 19 passed, exit 0.**
  - It is NOT one of the three known flaky tests by name (the known one in this file is "signDossier refuses while the
    field is null"). It tests TemplateValidationPage.tsx (the old dossier page, 80D), which this phase does not touch
    or import, and passes alone, so it looks like another load-sensitive test in the same file; I did not change it.
    The planner decides whether to add it to the known-flaky list.
- `npx tsc --noEmit`: **exit 0** (run after the source edits and again after the tests; tsc does not check test files).
- `npm run build`: **exit 0** ("built in 24.73s"; only the existing >500 kB chunk warning).
  `verificationReportDownload-*.js` (44.09 kB) is a separate chunk, so the dynamic import keeps the company / report
  modules out of the page until the click.

## 9. Deviations and prompt errors found

- Gate 1c: besides the two builders the prompt names, record SPREADS exist (section 3); they carry cpCode and needed
  no change. Reported, not a STOP.
- Task 2f says "replace :457-458 by four lines", but the first of the four is :457 unchanged; the result matches the
  planner's md5, so this is wording only.
- Task 7a points S5 at phase80hVerificationService.test.ts :235-276; after Task 6a that beforeAll is :235-277. My S5
  builds its prepared record the same way (without the set edit and the step correction, which it does not need).
- Prompt fact checked beyond the list: V108 / Done-when 4d need every signed-in user to read the company settings;
  firestore.rules `match /system/companyInfo` has `allow read: if true`, so the download does not fail for a user
  without permissions.
- Final suite: one failure outside the known-flaky list (section 8); it passes alone. Reported, not changed.
- No other fact in the prompt was wrong that I found: every "Verified facts" line number I read (all of the files in
  the read list) matched the files as they were before the edits.

## 10. What the owner check and 80J3 need

- Rules first (R18): paste the LIVE rules from the console; they must be md5 d1924881743d60a868b98c0e5cbe9d69 before
  `firebase deploy --only firestore:rules` (the deployed file must then be md5 c7bfcb41dc41d962f8dddb2750c91cfd). Until
  then the live rules refuse the new `setCpCode` write (no branch allows `cpCode`), and the old create rule does not
  look at cpCode, so a draft created before the deploy simply has `cpCode: null`.
- After the deploy, the create rule reads `request.resource.data.cpCode`: a client WITHOUT 80J2 (any build that does
  not write `cpCode: null`) can no longer create a verification draft. Hosting has no verification page yet
  (P1: not deployed), so only the dev server creates drafts.
- The approval rule now needs a saved CP code: an existing PREPARED record (if any) stored before the deploy can be
  approved only after its CP code is saved.
- Owner steps as in the prompt's "Done when" 4a-4e. The approval with a CP code and the superseded line are covered
  only by tests (S5, D2, P7).
- 80J3 (the old report): untouched; nothing imports from src/services/validationReport/.

## 11. Files read beyond the list, and why

- src/services/__tests__/phase80j1VerificationReport.test.ts :1-230 — the D5 record fixture (the prompt allows copying it).
- src/services/__tests__/phase80hVerificationService.test.ts :850-920 — createCorrection's signature and message
  pattern for S2.
- src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx :255-264, :425-460 — how a set cell is labelled and
  edited (P3).
- src/pages/__tests__/phase80i3bReviewApprove.test.tsx :159-160, :330-345, :410-430 — the "Approval" region and the
  approve-blockers list (P7).
- src/services/__tests__/fakeFirestore.ts :219-224 — the fake Timestamp shape (the S3 fix above).
- vite.config.ts — the test environment (node by default; the new download test sets jsdom).
- src/types/index.ts :1546-1560 (CompanyInfo), verificationReportHtml.ts :264 (signature only) — the loader's types.
- firestore.rules :160-175 — the company settings read rule (section 9).
- grep only: every `revokeObjectURL` in src/ (the download pattern), `platformValidationReport` / record spreads in
  src/ (gate 1c).
