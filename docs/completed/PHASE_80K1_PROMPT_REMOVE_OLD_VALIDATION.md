# Phase 80K1 — Remove the old Template Validation Record feature (code + tests), new Reset guard, then deploy hosting

## Model and effort
**Claude Opus 5.5 · Effort: High**
Deletions and targeted edits in files that have existing callers and tests. The hard parts are silent:
(1) `partOfWork` values already stored on templates must survive a Builder Save after the "Part of work" select is
removed (V130) — a lost field shows no error anywhere, so a test must prove it first (the gate);
(2) the Reset-version guard changes from "signed old record" to "APPROVED Template Verification" (V129): if it is
wired wrong, a reset goes through when it must not, and a reset deletes published version snapshots for good;
(3) no file of the new Template Verification (80F-80J3) may still depend on a deleted file.
STOP if any fact below is wrong, if the gate fails (before or after the Builder edit), or if an existing test fails
other than a known flaky one or the lines this prompt lets you change.

## Context for a fresh session
Governing: `docs/PHASE_80J3_STATUS.md` (was PHASE_80J2_STATUS.md), section "Owner rulings for 80K" (V126-V136, 2026-11-25). Previous RESULT:
`docs/completed/PHASE_80J3_RESULT.md`: final 324 files / 5902 tests,
1 failed (known flaky, `phase80i3cCorrection` "a: with approve ..."), a full rerun 324 / 5902 / 0 failed; tsc 0;
build 0; its HEAD was 4cf4cb4. Since then the owner committed `f78d7d6` (V124) and deployed hosting
(2026-11-25 13:32; predeploy 324 / 5902, 0 failed). HEAD differs from that RESULT, so
the baseline is REQUIRED here.

Owner rulings for this phase:
- **V126** Remove the old Template Validation Record feature (Phases 78-80E) completely: the list button, the route,
  the page, every file only it uses, and their tests. Only the new Template Verification stays. Everything is in
  commit f78d7d6, so any deleted file can be brought back from git.
- **V129** Reset version is refused while the template has an APPROVED Template Verification (replaces the 79D guard,
  which counted signed old records).
- **V130** Remove the 80C "Part of work" column select from the Builder and its test file; the stored values and the
  type stay untouched; the phase must prove that saving a template keeps the stored data unchanged, or stop.
- **V131/V132** This phase = code + tests + hosting deploy. Rules and indexes of the old collection are 80K2; the
  documents (ADR-018, QMS procedure, execution plan, glossary) are 80K3. The old Firestore data is kept (V128).
- **V134** The mock of the old page in `phase80i1TemplateVerificationPage.test.tsx:110` is removed too.
- **V135** Comments that name a deleted file are rewritten so they no longer point to it (comments only).
- **V136** Reset texts: refused toast "Cannot reset — this template has N approved Template Verification(s). Publish a
  new version instead."; the confirm text says "approved Template Verification" instead of "signed Template
  Validation Record".
- **V133** The owner resets the Force template's version himself AFTER the deploy (owner step, not a test). Claude Code
  never resets any template.

Verified facts (planner, read only, 2026-11-25 11:2x-11:4x; `feature/trace-ui` f78d7d6; `git status --short` 8 lines
before this file; md5 = md5 of the file bytes):

Files to DELETE (all tracked; `git diff HEAD --stat` of them is empty; 17,528 lines in all):
- Source (16): `src/pages/TemplateValidationPage.tsx`; `src/modules/validation/components/DossierTraceViewer.tsx`;
  `src/services/validationDossierService.ts`; `src/services/validationDossierBuild.ts`; `src/services/dossierView.ts`;
  `src/services/dossierTrace.ts`; `src/services/referenceCaseComparison.ts`; `src/services/referenceCases/index.ts`;
  `src/services/referenceCases/forceIso7500Rev3Case1.ts`; `src/types/validationDossier.ts`; the six files of
  `src/services/validationReport/` (fullResultsHtml.ts, pdfLabels.ts, pdfThai.ts, reportContent.ts, reportLabels.ts,
  verificationReportPdf.ts). After the deletion the folders `src/modules/validation/` (it holds only
  components/DossierTraceViewer.tsx), `src/services/referenceCases/` and `src/services/validationReport/` are empty.
- Tests (12), all in `src/services/__tests__/`, with their test counts in the 80J3 run
  (`test-results/vitest-report.json`, 2026-11-25 10:57): phase78ReferenceCaseComparison.test.ts 27,
  phase79aDossierStorage.test.ts 48, phase79bDossierScreen.test.tsx 41, phase79cDeviationsSigning.test.tsx 28,
  phase79dCorrections.test.tsx 25, phase80aReportContentHtml.test.ts 20, phase80bReportDownloads.test.tsx 4,
  phase80bVerificationReportPdf.test.ts 12, phase80bVerificationReportPdfReal.test.ts 3, phase80cPartOfWork.test.ts 12,
  phase80dPlatformValidationField.test.tsx 19, phase80eReportForAssessor.test.ts 21 = **260 tests**.
- KEEP: `src/services/__tests__/fixtures/forceIso7500Rev3ReferenceCase.ts` and `fixtures/forceIso7500WorkbookPrinted.ts`
  (`phase80gBranchCoverage.test.ts:58` uses the first; the first imports the second at :45).

Every non-deleted file under `src/` that names a deleted module (planner grep over src/, scripts/, functions/src and the
root config files; scripts/ and functions/src name none):
- `src/App.tsx:41-42` lazy import of the old page; route :205-214.
- `src/pages/RecorderTemplateBuilderPage.tsx:20` `import { validationDossierService } ...`, used only at :1012.
- `src/services/templateVerificationService.ts:96`, `src/services/templateVerification/preparerModel.ts:22`,
  `src/services/templateVerification/reviewModel.ts:33`: `import { documentBytes, MAX_DOSSIER_DOCUMENT_BYTES } from
  '...validationDossierBuild'` (the only things the new code takes from the old files).
- Tests: `src/services/__tests__/phase80hVerificationRecord.test.ts:26`, `phase80i2bPreparerModel.test.ts:31`,
  `phase80i3bReviewModel.test.ts:19` (the same import); `fixtures/forceIso7500Rev3ReferenceCase.ts:37-42`
  (`import type { ExpectedText, ExpectedValue, ReferenceCase, ReferenceCaseDirectionInput } from
  '../../referenceCaseComparison'`); `src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx:110`
  (`vi.mock('../TemplateValidationPage', ...)`).
- Comments only (V135): `src/App.tsx:44`; `src/pages/TemplateVerificationPage.tsx:115`, :218;
  `preparerModel.ts:10-11`, :43, :47; `src/services/templateVerification/mockupInputSet.ts:14`;
  `src/services/templateVerification/verificationRecord.ts:14-15`; `src/services/recorderTemplateService.ts:80-87`,
  :723-728 (rewritten anyway in Task 3).

Files to EDIT (md5, lines, CR count; all LF except recorderTemplateService.ts, which is CRLF on every line — keep CRLF):
| File | md5 | lines | CR |
|---|---|---|---|
| src/App.tsx | 7bda261e40134756fd9b67e6060d7db2 | 252 | 0 |
| src/pages/RecorderTemplatesListPage.tsx | 4df134b7986da600771f32dc495d671d | 296 | 0 |
| src/pages/RecorderTemplateBuilderPage.tsx | 919271f2289a1ab43bdf9baddaab6a18 | 3408 | 0 |
| src/services/recorderTemplateService.ts | 9c6be60180175d97d80799ef8f9bbd81 | 942 | 942 |
| src/services/templateVerificationService.ts | dadc271948725f5a150f9f41b66c1f2b | 1626 | 0 |
| src/services/templateVerification/preparerModel.ts | a56480ec80b99985ae004fb2e45314b5 | 149 | 0 |
| src/services/templateVerification/reviewModel.ts | 5c94b71f56177ba09346d3e708e34c99 | 330 | 0 |
| src/services/templateVerification/mockupInputSet.ts | 949426ebf239ba69a4089782970eb51a | 173 | 0 |
| src/services/templateVerification/verificationRecord.ts | 73af3572d41e799b7f38a21620111a45 | 501 | 0 |
| src/pages/TemplateVerificationPage.tsx | 36b24f22e9bf084709f5db6e3d375dc5 | 1186 | 0 |
| src/services/__tests__/phase80hVerificationRecord.test.ts | c016a0ba460d56f3c8722824a7ea5210 | 630 | 0 |
| src/services/__tests__/phase80i2bPreparerModel.test.ts | 1437320de7096ed179cd9453ed9d66a2 | 256 | 0 |
| src/services/__tests__/phase80i3bReviewModel.test.ts | 9153f428793f65dd4c73f37330b35769 | 371 | 0 |
| src/services/__tests__/fixtures/forceIso7500Rev3ReferenceCase.ts | c1ac1e3b263e259ec8d62722791d0c09 | 199 | 0 |
| src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx | 77c82636fe69cdb13d9cf2cdc9843628 | 653 | 0 |

Anchors read by the planner:
- `src/App.tsx` :39-40 comment `// Phase 79B: loaded on demand, so App's import graph stays free of the dossier` /
  `// services (and so of services/firebase.ts) and of the built-in Reference Cases.`; :41-43 `const
  TemplateValidationPage = React.lazy(() => ... );`; :44 `// Phase 80I1: the Template Verification page, loaded on
  demand as the validation page is.`; :205-214 the `<Route path="recorder-templates/:templateId/validation" ...>`
  element (first line `          <Route`, last line `          />`); :215 blank. :228 `<Route path="*" element={<Navigate
  to="/jobs" replace />} />` (so the old URL will go to /jobs — unverified by running; the dev check shows it).
- `src/pages/RecorderTemplatesListPage.tsx:206-214` the `{template.version > 0 && ( <button ...> Validation </button> )}`
  block; :215-223 the Verification button stays.
- `src/pages/RecorderTemplateBuilderPage.tsx`: :14-19 imports from recorderTemplateService (incl.
  `TemplateVersionResetValidatedError` :17, stays); :20 the validationDossierService import; :68 `ColumnPartOfWork,` in
  the type import :65-...; :120-131 doc comment + `export const PART_OF_WORK_OPTIONS` (:126-131), :132 blank;
  `handleResetVersion` :994-1031 (confirm text :997-1001 with :1000 `` `It is also refused if this template has a
  signed Template Validation Record.`, ``; the 4th argument :1011-1012; the refused toast :1021-1024);
  the "Part of work" block :1622-1633 (`<div className="w-72">` ... `</div>`) and the blank line :1634.
  `ColumnPartOfWork` and `PART_OF_WORK_OPTIONS` occur in this file only at :68, :126, :1628, :1631.
  The page uses `const { success, error: showError } = useToast();` (:529).
- `src/services/recorderTemplateService.ts`: :80-87 doc comment of `TemplateVersionResetValidatedError`; class :88-100
  (message :92-96, field `signedCount`); doc paragraph :723-728; signature :730-735 with the 4th parameter
  `countSignedValidationRecords?` :734; uses :741-744 and :758-761; rethrow :809. The parameter is injected because
  `templateVerificationService.ts:95` imports `recorderTemplateService` (a direct import back would be circular).
- `src/services/templateVerificationService.ts:414-419` `listForTemplate(templateId)` reads every record of the
  template; statuses are 'draft' | 'prepared' | 'approved' (:168). It is on the exported object (:1602-1626).
- `src/services/validationDossierBuild.ts`: :44-51 doc comment + `export const MAX_DOSSIER_DOCUMENT_BYTES = 900_000;`;
  :63-66 doc comment + `export function documentBytes(value: unknown): number { return utf8Bytes(JSON.stringify(value)); }`;
  :302-315 doc comment + private `function utf8Bytes(text: string): number`.
- `src/services/referenceCaseComparison.ts:59-102`: the five types `ReferenceCaseSource`, `ExpectedValue`, `ExpectedText`,
  `ReferenceCaseDirectionInput`, `ReferenceCase`. They use only `RecordRow`, `RoundEnvironment` (from '../types') and
  `StandardsById` (from './recorderTemplateMockup'), which the fixture already imports (:34-35).
- `src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx`: :110 the old-page mock; the test at :286-311
  (title :286 ends `...opens the new route; Validation is still there`), :296 the `/validation` route of the test,
  :303 (Never published has no Validation: stays true), :305-308 the Validation assertions.
- Test harness to reuse (read BEFORE Task 5 deletes the files): `phase80cPartOfWork.test.ts:19-122` (fake Firestore via
  `./fakeFirestore`, AuthContext / usePermission / RecordingGrid mocks, `templateInput`, `SECTIONS_WITH_PARTS`,
  `partsOf`) and :226-248 (`renderBuilder`, `partSelect`, `storedFirstColumn`); `phase79dCorrections.test.tsx` :1-60
  (mocks) and :340-415 (`resetTestTemplate`, `publishedTwice`, `storeCopy`, the two reset tests of R35).
- `src/hooks/useToast.ts`: one toast list for the whole app (`useSyncExternalStore`); `renderHook(() => useToast())`
  reads it.
- `firebase.json` hosting predeploy :4-8: `npm test`, `npx tsx scripts/writePlatformValidationReport.ts`,
  `npm run build`. `vite.config.ts:17` test include `src/**/*.{test,spec}.{ts,tsx}`.
- Today's `dist/assets` (built 2026-11-25 10:07) has `TemplateValidationPage-NiHnDqxz.js`; the text
  `signed Template Validation Record` is in `index-C2cgWbcj.js` (the Builder).
- Known flaky tests (pass alone), after this phase: `phase77WorkEntryPage` "summary → Save ..." and "opening and
  leaving without typing shows no dialog ..." (sixth, 2026-11-25), `phase80i3cCorrection` "a: with approve ...". (The
  other three known ones are in files this phase deletes.)
- NOT in scope, seen by the planner: `src/services/templateVerification/verificationReportContent.ts:320` — the NEW
  report's title says "Template Validation Record — Verification Report". Do not change it: owner ruling
  V36 (2026-11-18, `docs/PHASE_80J3_STATUS.md:1062`) keeps the title R47 (:1538) for the new report.

The problem: the old Template Validation Record feature is replaced by Template Verification (V126); its page, button
and about 17,500 lines of code and tests are still in the app, and the Reset guard and the Builder still use it.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified) and RULE 2 (diff before delete)
  - docs/PHASE_80K1_PROMPT_REMOVE_OLD_VALIDATION.md — this file (the Context section holds every anchor you need)
  - src/services/__tests__/phase80cPartOfWork.test.ts (whole file, 320 lines) — its harness is reused
  - src/services/__tests__/phase79dCorrections.test.tsx :1-60 and :340-415 — its reset harness is reused
  - src/pages/RecorderTemplateBuilderPage.tsx :10-130, :520-535, :980-1035, :1560-1640
  - src/services/recorderTemplateService.ts :78-101, :720-765, :805-813
  - src/services/validationDossierBuild.ts :40-70, :300-315
  - src/services/referenceCaseComparison.ts :55-103
  - src/services/__tests__/fixtures/forceIso7500Rev3ReferenceCase.ts :30-50
  - src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx :100-115, :283-312
  Nothing else unless a task below names it. Do not survey the codebase.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected: branch
feature/trace-ui at f78d7d6; two worktrees (the main folder and .claude/worktrees/phase-75-email-code-login-5aad3b,
which you must not touch); 16 status lines = the planner's 80J3 close-out under docs/ (D docs/PHASE_80J2_STATUS.md,
D docs/PHASE_80J3_PROMPT_OLD_REPORT_BUTTONS.md, D docs/PHASE_80J3_RESULT.md, ?? docs/PHASE_80J3_STATUS.md,
?? docs/completed/PHASE_80J3_PROMPT_OLD_REPORT_BUTTONS.md, ?? docs/completed/PHASE_80J3_RESULT.md), the two new
docs/validation-reports/platform-validation-local-2026-11-25T06-*.md (??), this prompt (??), and the seven known
untracked items (.agents/, "Claude outputs/", LIMS-Note.txt, docs/completed/PHASE_73B_DELETED_CUSTOMERS_BACKUP.json,
docs/completed/PHASE_73_EXPRESS_CUSTOMERS.xlsx, serial-bracket-fix-backup-2026-11-04T02-15-56-880Z.json,
skills-lock.json). Git may show the moves differently (e.g. as renames): fine if only docs/ is involved. Any other line:
STOP. A dev server, if any, must run from C:\Users\seela\Desktop\LIMS-New. Do not open LIMS-Note.txt.

## BASELINE — REQUIRED (HEAD differs from the 80J3 RESULT, whose final run had a failure)

    npx vitest run --reporter=dot
    npx tsc --noEmit

Record the counts (expected 324 files / 5902 tests). If anything fails: list the failing files, run each alone once,
report both results. A known flaky test (the five of docs/completed/PHASE_80J3_RESULT.md, incl. phase79dCorrections "3c",
phase80dPlatformValidationField x2, phase77WorkEntryPage "summary → Save", phase80i3cCorrection; plus the sixth,
phase77WorkEntryPage "opening and leaving without typing ...") that passes alone does not stop the
phase; any other failure: STOP and report.

## Task 1 — Gate (nothing else starts until 1a-1d pass)
  1a. md5 (Get-FileHash -Algorithm MD5), line count and CR count of the 15 files in the Context table equal the table.
  1b. The 28 files to delete: `git ls-files` lists all 28; `git diff HEAD --stat -- <the 28 paths>` prints nothing;
      `git log --oneline -1 -- <the 28 paths>` shows f78d7d6 or older. Show the output (CLAUDE.md RULE 2).
  1c. Search src/, scripts/ and functions/src (*.ts, *.tsx; not node_modules) for each of these names:
      TemplateValidationPage, DossierTraceViewer, validationDossierService, validationDossierBuild, dossierView,
      dossierTrace, referenceCaseComparison, referenceCases, types/validationDossier, validationReport/.
      Outside the 28 files, the hits must be exactly the files and lines in the Context list "Every non-deleted file
      under src/ that names a deleted module" (comment hits included). Any other hit: STOP and report it.
  1d. The partOfWork gate. Create src/services/__tests__/phase80k1RemoveOldValidation.test.tsx with the harness of
      phase80cPartOfWork.test.ts:19-122 and :226-248 (copy what you need; do not import from that file, it is deleted in
      Task 5). First describe: '80K1 gate (V130) - saving a template keeps the stored partOfWork':
        g1. createTemplate(templateInput(SECTIONS_WITH_PARTS)); render the Builder; change the label of column 'N'
            through the Builder's own input (find it in :1560-1640; report which input you used); click Save; wait until
            the stored label changed; then partsOf(stored sections) equals
            [['NOM','calibrationResults',true],['U','uncertaintyBudget',true],['H','helperValues',true],['N',undefined,false]]
            and every column's other stored fields are unchanged except that one label.
        g2. publishTemplate after that Save: the v1 snapshot's partsOf is the same list.
      Run this file alone NOW, before any edit: both pass. If either fails: STOP and report (do not edit the Builder).

## Task 2 — Move the document-size measure out of the old code
  2a. New file src/services/templateVerification/documentSize.ts: a short header comment (what it is: the R16 size
      measure used by the Template Verification record; moved here in Phase 80K1, V126), then validationDossierBuild.ts
      :44-51, :63-66 and :302-315 copied byte for byte (the two exports and the private utf8Bytes, with their doc
      comments). Nothing else.
  2b. Change only the import path, nothing else on the line:
        templateVerificationService.ts:96          './validationDossierBuild'    -> './templateVerification/documentSize'
        templateVerification/preparerModel.ts:22    '../validationDossierBuild'   -> './documentSize'
        templateVerification/reviewModel.ts:33      '../validationDossierBuild'   -> './documentSize'
        __tests__/phase80hVerificationRecord.test.ts:26, phase80i2bPreparerModel.test.ts:31,
        phase80i3bReviewModel.test.ts:19           '../validationDossierBuild'   -> '../templateVerification/documentSize'
  Check: the three function/constant bodies in the new file equal the old lines (show a compare).

## Task 3 — The Reset guard (V129, V136)
  3a. recorderTemplateService.ts (keep CRLF on every line you touch):
      - Replace the doc comment :80-87 with one saying: Phase 79D introduced this error for signed old validation
        records; since Phase 80K1 (V129) it is thrown when the template has an APPROVED Template Verification, of any
        version and correction; the field keeps its name `signedCount` and holds that count; a reset would delete the
        version snapshot an approved verification names.
      - Message :92-96 becomes exactly:
        `Cannot reset this template's version — the template has ${signedCount} approved Template Verification(s). ` +
          `Publish a new version instead (V129).`
      - Rename the 4th parameter `countSignedValidationRecords` to `countApprovedVerifications` (:734, :741-742,
        :758-759); the logic stays exactly as it is (checked next to the record count, both times).
      - Replace the paragraph :723-728 with one saying the same thing for `countApprovedVerifications` (Phase 80K1,
        V129), injected because templateVerificationService imports this service.
      - Class name, field name, :809 rethrow: unchanged.
  3b. RecorderTemplateBuilderPage.tsx:
      - Delete :20.
      - :1000 becomes `` `It is also refused if this template has an approved Template Verification.`, ``
      - :1011-1012 become (the service loaded on demand, so the Builder does not import it at load time):
          // Phase 80K1 (V129): a template with an APPROVED Template Verification is never reset.
          (id) =>
            import('../services/templateVerificationService').then(({ templateVerificationService }) =>
              templateVerificationService.listForTemplate(id).then((all) => all.filter((r) => r.status === 'approved').length),
            ),
      - :1023 becomes
        `Cannot reset — this template has ${e.signedCount} approved Template Verification(s). Publish a new version instead.`,
      - Nothing else in handleResetVersion changes (an error from listForTemplate falls to the existing else branch
        and the reset does not happen).
  3c. In phase80k1RemoveOldValidation.test.tsx, second describe '80K1 (V129, V136) - Reset version and approved
      Template Verifications' (reuse publishedTwice / storeCopy from phase79dCorrections.test.tsx :340-415):
        r1. resetTemplateVersion with the 4th argument resolving 1: TemplateVersionResetValidatedError, signedCount 1,
            the exact message of 3a; store unchanged; version 2; getVersion 1 and 2 not null.
        r2. the 4th argument resolving 0: the reset happens (version 0; getVersion 1 and 2 null).
        r3. Builder, template published twice, window.confirm returns true, vi.spyOn(templateVerificationService,
            'listForTemplate') resolves [one record with status 'approved'] (cast is fine): click "Reset Version"; the
            toast list (renderHook(() => useToast())) gets exactly
            'Cannot reset — this template has 1 approved Template Verification(s). Publish a new version instead.';
            stored version still 2.
        r4. the same with records of status 'draft' and 'prepared' only: toast 'Version reset to 0.'; stored version 0.
        r5. the confirm text passed to window.confirm contains 'approved Template Verification' and not
            'Template Validation Record'.

## Task 4 — Remove the old feature's places in the app (V126, V130, V134, V135)
  4a. RecorderTemplateBuilderPage.tsx: delete :1622-1634 (the "Part of work" block and its blank line), :120-132 (doc
      comment, PART_OF_WORK_OPTIONS, blank line) and :68 (`ColumnPartOfWork,`). Work from the bottom up. Nothing else.
      src/types/index.ts is NOT touched (`partOfWork` and `ColumnPartOfWork` stay).
  4b. RecorderTemplatesListPage.tsx: delete :206-214. Nothing else.
  4c. App.tsx: delete :205-215 (route + its trailing blank line) and :39-43 (comment + lazy const); :44 becomes
      `// Phase 80I1: the Template Verification page, loaded on demand.` Nothing else.
  4d. phase80i1TemplateVerificationPage.test.tsx (V134 and V132 only): delete :110; delete :296; at :286 replace
      `Validation is still there` with `no Validation button (V126)`; replace :305-308 with
        expect(published.queryByRole('button', { name: 'Validation' })).toBeNull();
        // Right after the Edit / View button.
        const names = published.getAllByRole('button').map((b) => b.textContent);
        expect(['Edit', 'View']).toContain(names[names.indexOf('Verification') - 1]);
      Nothing else in the file.
  4e. fixtures/forceIso7500Rev3ReferenceCase.ts: replace the import :37-42 with the five types of
      referenceCaseComparison.ts:59-102 copied byte for byte, preceded by one comment line:
      `// The case's types, copied here in Phase 80K1 when the old comparison engine was removed (V126).`
      Nothing else in the file.
  4f. Comments (V135), exactly:
      - TemplateVerificationPage.tsx:115 -> `/** Full precision: String() of a number, never rounded; a text in quotes. */`
      - TemplateVerificationPage.tsx:218 -> `  // Display name, else first + last name, else the e-mail, else the uid.`
      - preparerModel.ts:47 -> `  /** The same words as the old validation page's PLATFORM_REPORT_NOT_FILLED. */`
      - preparerModel.ts:43 -> `  /** The same words as the old validation page's POSITION_BLANK (V81). */`
      - preparerModel.ts:10-11 -> one line ` *     'prepared', preparedSignature, updatedAt, updatedBy }).`
      - mockupInputSet.ts:14 -> ` * does not follow by itself.`
      - verificationRecord.ts:14-15 -> one line ` *     snapshotJson = JSON.stringify(template), and EVERY calculation runs on`
      (indentation as the line it replaces; bottom-up per file).
  4g. In phase80k1RemoveOldValidation.test.tsx, third describe '80K1 (V126, V130) - the old feature is gone':
        x1. The Builder of a template with SECTIONS_WITH_PARTS has no element with the label 'Part of work' and no text
            'ส่วนของงาน / Part of work'.
  Run phase80k1RemoveOldValidation.test.tsx alone: all pass (g1 and g2 must pass after 4a — if not: STOP).

## Task 5 — Delete the 28 files (V126)
  5a. Delete exactly the 28 files of Context with Remove-Item (NOT git rm: the owner stages and commits himself), then
      the three empty folders src/modules/validation (with its empty components folder), src/services/referenceCases,
      src/services/validationReport. Delete nothing else.
  5b. Repeat the search of 1c: no hit at all outside docs/ (comments included).
  5c. `git status --short` now shows the 28 files as D, the edited files as M, the two new files as ??.

## Task 6 — Final checks
    npx vitest run --reporter=dot    (whole suite — always)
    npx tsc --noEmit                 (always)
    npm run build                    (REQUIRED — existing source files are edited and a deploy follows)
Read only each run's summary: test files / tests / failed, and the exit code. Expected, if the baseline equals 324 /
5902: 313 files (324 − 12 + 1) and 5902 − 260 + 8 = 5650 tests (the 8 new: g1, g2, r1-r5, x1; if you wrote a
different number of new tests, say so — the expected total is 5642 + that number). If anything fails, list the failing files, run
each alone once, and report both results. Do not change them.
Then check the build output (PowerShell, in the project folder):
    Get-ChildItem dist\assets -Filter "TemplateValidationPage-*"            -> must list nothing
    Get-ChildItem dist\assets -Filter "templateVerificationService-*"      -> one file (loaded on demand)
    Get-ChildItem dist\assets -Filter "TemplateVerificationPage-*"         -> one file
    Select-String -Path dist\assets\*.js -SimpleMatch -List -Pattern "signed Template Validation Record",
      "ส่วนของงาน / Part of work", "Add deviation"                          -> must find nothing
    Select-String -Path dist\assets\*.js -SimpleMatch -List -Pattern "approved Template Verification(s)"  -> found
Show the output. If any check fails: STOP and report; do not change other files to make it pass.

## Task 7 — Report
Write docs/PHASE_80K1_RESULT.md containing:
  1. Pre-work output with HEAD, full paths, the status lines; whether a dev server ran and from where.
  2. Baseline: counts, failures and their alone-runs.
  3. Task 1 output: 1a table, 1b git output, 1c search output, 1d (the input used for g1; g1/g2 passing before edits).
  4. Task 2: the compare of the moved code; the six import lines after the edit.
  5. Task 3: `git diff` of recorderTemplateService.ts and of the Builder's handleResetVersion; the r1-r5 names.
  6. Task 4: `git diff` of every edited file (App, list page, Builder, the four comment files, the 80I1 test, the
     fixture, the three test imports); the alone-run of the new test file after 4a.
  7. Task 5: the deleted list, the 5b search output, `git status --short`.
  8. Final counts, tsc exit code, build exit code, the dist checks with their output.
  9. Every place this prompt was wrong, and every choice it did not decide.

## Constraints
  - Touch ONLY: the 15 files of the Context table; the 28 files to delete and the three emptied folders;
    src/services/templateVerification/documentSize.ts (new); src/services/__tests__/phase80k1RemoveOldValidation.test.tsx
    (new); docs/PHASE_80K1_RESULT.md (new). Anything else, stop and ask.
  - Do NOT modify any other existing test, and in the edited test files nothing beyond Task 2b, 4d and 4e. No .skip /
    .only. Do NOT delete the two fixtures.
  - Do NOT touch src/types/index.ts, firestore.rules, storage.rules, firestore.indexes.json (80K2), any doc under docs/
    other than the RESULT (80K3), verificationReportContent.ts (its title stays), or any other Template Verification file.
  - Do NOT write to Firestore or Storage, do not reset any template, do not run anything against the live project.
  - Do NOT add dependencies. Do not commit, push, stage (no git add / git rm) or deploy. Do not touch the worktree
    .claude/worktrees/phase-75-email-code-login-5aad3b.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_80K1_RESULT.md` shows the pre-work, the baseline, the gate (1a-1d) passing before any edit and g1/g2
   passing again after the Builder edit, only the named files changed / deleted / added, final tests with no failure
   other than a known flaky test that passes alone, tsc 0, build 0, and the dist checks. The planner VERIFY passes.
2. Owner check on the dev server (`npm run dev`, then `http://localhost:5173`), look only:
   - Recorder Templates: the Force row shows **Edit** and **Verification**; there is no **Validation** button.
   - Type `http://localhost:5173/recorder-templates/<any id>/validation` in the address bar: the app goes to Jobs.
   - Force → Edit → Sections tab: no "ส่วนของงาน / Part of work" select under the columns. Do not press Save.
3. Deploy: the owner commits first if he wants to (his choice; the planner gives the step list), then runs
   `firebase deploy --only hosting` in the project folder. If it stops on a known flaky test, run it once more; if it
   stops again, or on any other test, stop and send the output to the planner. After the deploy, on
   https://scs-lims.web.app (press Ctrl+F5 once first): the same three looks as in 2.
4. Then (V133, V137, owner step, after the planner's go-ahead): first open Force → **Verification** and look whether a
   draft or prepared record exists; if one does, stop and tell the planner (decide together before any reset). If none:
   Force → Edit → **Reset Version**. The two old signed development records (V125) will then name a deleted v2
   snapshot; accepted (V137). This deletes Force's published
   version snapshots and cannot be undone. It is refused if any calibration record references Force at any version, or
   if Force has an approved Template Verification. The owner reports the toast he saw. Then the owner closes 80K1.
