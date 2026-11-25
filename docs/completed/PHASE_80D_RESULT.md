# Phase 80D — RESULT: Platform Validation Report field on the validation record

**Status: DONE (2026-11-12) after the owner's ruling "Yes, Option A" on the Task 4 stop.** All 295 files / 5257 tests
pass, and tsc exits 0. The work first stopped at Task 4 on 5 existing screen tests outside R73 (§4). The owner chose
Option A, and those 5 were changed in that form only (§5a). Nothing is committed and nothing is deployed. Work is in
`C:\Users\seela\Desktop\LIMS-New` on `feature/trace-ui`.

## 1. Pre-work

```
git branch            -> * feature/trace-ui   (others: claude/phase-75-email-code-login-5aad3b, feature/analysis-module,
                          feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master,
                          recovery-before-20251128-113145, recovery/20251128-115142)
git worktree list     -> C:/Users/seela/Desktop/LIMS-New                                                     4cf4cb4 [feature/trace-ui]
                         C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]
HEAD                  -> 4cf4cb45941e25dcc5103cdd4477aa9ce048e5c0
git status            -> 118 lines (the known uncommitted phase work); the dossier files are untracked (??)
node processes        -> 25164 "C:\Program Files\nodejs\node.exe" ...npm-cli.js run dev
                         35688 "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
                         33848 / 47212 npx-cli.js -y @modelcontextprotocol/server-pdf --stdio
                         31880 / 8316  ...npm-cache\_npx\6583fba12287d067\...\server-pdf\dist\index.js --stdio
```
Nothing runs from LIMS-New-Backup. The dev server's vite comes from the main folder's `node_modules`. The phase-75
worktree was left as it is.

## 2. Test counts and tsc

| Run | Files | Tests | Failures |
|---|---|---|---|
| BEFORE | 294 passed (294) | 5238 passed (5238) | none |
| Task 1 gate (service only) | 4 failed / 291 passed (295) | 31 failed / 5226 passed (5257) | 22 existing signing tests (§4) + the 9 new screen tests (screen not built yet) |
| After Task 2 (screen), before Task 4 | 3 failed / 292 passed (295) | 36 failed / 5221 passed (5257) | the 22 + 14 existing screen tests |
| After Task 4 (R73), at the stop | 2 failed / 293 passed (295) | 5 failed / 5252 passed (5257) | the 5 tests outside R73 (§4) |
| **AFTER (final, Option A)** | **295 passed (295)** | **5257 passed (5257)** | **none** |

5257 = 5238 + 19 new tests. The new file passes alone and in the full run: 19 of 19.
`npx tsc --noEmit`: **exit 0** (at the stop, and again after Option A). Tests and tsc cover only `src/`; nothing outside
`src/` is claimed. The known timing flake (79C :757 in 80C) did not appear in any run.

Honest note on BEFORE: my first four additive edits (the type field, `documentToDossier`, `evidenceFields`,
`writeDraft`) were saved while the BEFORE run was still going. The run reported 294 / 5238 all passing, the same count
80C recorded. The setter and the signing refusal, the edits that change behaviour, were made only after it finished.

## 3. Files touched

All of these files are untracked, so git cannot diff them; line ranges are from the files themselves. Line endings
were LF before and after (0 CR bytes in every file below).

| File | Lines before → after | Ranges changed |
|---|---|---|
| src/types/validationDossier.ts | 86 → 94 | 69-76 (field + comment) |
| src/services/validationDossierService.ts | 651 → 707 | 24-26 header; 104-105 read; 159 write; 302-304 writeDraft choice; 553-591 `MAX_PLATFORM_VALIDATION_REPORT_LENGTH` + `setPlatformValidationReport`; 600 doc line; 622-628 sign refusal; 701 service object |
| src/pages/TemplateValidationPage.tsx | 1347 → 1501 | 20-21 header; 88-94 sentences; 160-161 state; 228, 234-236; 262; 285-287; 324-328 (R39 question); 350 (run); 421-441 save; 724-735 section; 752-758 Signing props; 817-825 header line; 1008-1077 `PlatformValidationReportSection`; 1270-1293 `SigningSection` |
| src/services/__tests__/phase80dPlatformValidationField.test.tsx | new, 706 | — |
| src/services/__tests__/phase79aDossierStorage.test.ts | 941 → 954 | R73 only (§5) |
| src/services/__tests__/phase79cDeviationsSigning.test.tsx | 1023 → 1034 | R73 (§5) + Option A (§5a) |
| src/services/__tests__/phase79dCorrections.test.tsx | 819 → 828 | R73 (§5) + Option A (§5a) |
| docs/PHASE_80D_RESULT.md | new | — |

Not touched: firestore.rules, RecordSignOffModal, validationDossierBuild.ts, dossierView.ts, src/services/validationReport/.

**What was built.**
- `platformValidationReport?: string | null` (optional, as `correctionReason` is). Read as `?? null`; written as `?? null`.
- `writeDraft`: mode 'correction' → null (R71); otherwise the stored value of the kept draft, null when there is none.
  So a new first draft gets null, while Run again and a correction rerun keep the stored value.
- `setPlatformValidationReport(dossierId, text, uid)`: trimmed. Blank is refused. Over 300 characters is refused,
  counted as JavaScript string length after trimming. A missing or signed record is refused (`draftOf`). The size is
  checked (`refuseOverSize`). It updates only the field, updatedAt and updatedBy. Every refusal writes nothing.
- `signDossier`: refuses a null or blank field after the viewedUpdatedAt check and before R22 (and so before R23).
- Screen: the section sits directly before Deviations on every draft, for any correctionNo. The header line shows on
  every record. Sign and the downloads are blocked while the field has an unsaved edit. Save waits for unsaved
  deviation changes. Run again and Delete draft ask before throwing away an unsaved edit (R39 pattern). The saved value
  is shown in the Signing section next to the Sign button (R69; see §9 item 3).

## 4. The Task 1 gate, and the failures after the screen

**Task 1 gate (after the service, before the screen): 22 existing failures, all signing a draft.**
- phase79aDossierStorage.test.ts (8): `draft -> sign` (:742), `a signature without a signer position` (:753),
  `signing twice` (:767), `setDeviations, deleteDraft and saveDraft on a signed dossier` (:777), `startCorrection: ...`
  (:822), `79D (R36) ...` (:854), `saveCorrectionDraft rebuilds ...` (:867), `a signature that would take the dossier
  document over 900,000 bytes` (:919; it matches `\d+` bytes, so no exact number moved).
- phase79cDeviationsSigning.test.tsx (5): 1a (:279), 1c rebuilt (:370), 1c existing refusals (:397), 1c R22 (:423),
  1d exact room (:463).
- phase79dCorrections.test.tsx (9): refusal 2 (:163), refusal 3 (:179), the chain (:194), after a draft is deleted
  (:220), R38 (:232), R37 trimmed (:251), R37 setCorrectionReason (:264), R37 refuses (:283), stored without
  correctionReason (:312) — all via the `signedV3` helper (:144) and/or `signDossier(C2)`.
(Line numbers are each test's `it(` in the files as they were before Task 4.)

**After the screen (Task 2), 14 more existing screen tests failed.** 9 are in the R73 set (they sign or expect Sign
enabled) and were changed as in §5:
79C `a draft whose cases passed ... Sign dossier enabled` (:709), `unsaved deviation changes ... Discard` (:752),
`'Add deviation' / 'Save deviations'` (:776), `a failed case no saved deviation names ... enabled once` (:824),
`Sign dossier opens RecordSignOffModal` (:886), `Confirm calls signDossier` (:908), `an over-size signature is refused
on screen` (:938), `a service refusal is shown as a toast` (:964); 79D `3b/R39 the reason of a correction draft` (:775).

**STOP — 5 tests outside R73, NOT changed, still failing.** Each one checks the exact list of reasons on a draft that
is never signed and never expected to be signable. Each now also lists the R64 sentence; nothing else differs:

| Test (file:line of the failing assertion, current file) | Expected | Received |
|---|---|---|
| 79C `no Position at all` (it.each, :757) | [POSITION_BLANK] | [POSITION_BLANK, "The Platform Validation Report is not filled in. Fill it in and save it, then sign."] |
| 79C `a Position of spaces` (same it.each, :757) | same | same |
| 79C `a legacy case stored before 79C` (:865) | [legacy reason] | [R64 sentence, legacy reason] |
| 79C `work in progress disables Sign dossier` (:892) | ["Wait for the current work to finish."] | [R64 sentence, "Wait for ..."] |
| 79D `3b. Save reason waits while the deviations have unsaved changes` (:819) | [deviation unsaved, reason unsaved] | [deviation unsaved, reason unsaved, R64 sentence] |

**Owner ruling (2026-11-12, chat): "Yes, Option A".** Applied as shown in §5a. The proposal as written at the stop:
**Option A.** Give each of these 5 the field in its stored literal, the same way
R73 did for the others: 79C `storedDossier({ report: PVR })` (2 call sites, one covering both it.each rows; the
legacy test builds with `storedDossier()` then sets `sourceStatement`); 79D add `report: PVR` to the `_c2` record. No
assertion changes. The alternative, Option B, is to widen each expected list with the R64 sentence. That changes
assertions, and those tests would then also check R64, which they were not written to do. I recommend A.

## 5. The R73 changes (full diff of every changed existing test line)

Kinds of change: a `setPlatformValidationReport(...)` call before a draft is signed (service tests); a `report: PVR`
option on the stored literal (screen tests, through a new optional helper parameter that adds the field only when
given); one `PVR` constant per file. No assertion, expected text or count was changed, and nothing was skipped.

**phase79aDossierStorage.test.ts** (every test listed: it signs a draft)
```
668a669,670
> /** 80D (R73): the Platform Validation Report saved on a draft before it is signed. */
> const PVR = 'platform-validation-local-2026-11-12T02-50-47-506Z-4cf4cb45941e.md';
743a746
>     await service.setPlatformValidationReport(V3, PVR, 'uid-admin'); // 80D (R73)
754a758
>     await service.setPlatformValidationReport(V3, PVR, 'uid-admin'); // 80D (R73)
768a773
>     await service.setPlatformValidationReport(V3, PVR, 'uid-admin'); // 80D (R73)
778a784
>     await service.setPlatformValidationReport(V3, PVR, 'uid-admin'); // 80D (R73)
824a831
>     await service.setPlatformValidationReport(V3, PVR, 'uid-admin'); // 80D (R73)
841a849
>     await service.setPlatformValidationReport(`${V3}_c2`, PVR, 'uid-admin'); // 80D (R73)
855a864
>     await service.setPlatformValidationReport(V3, PVR, 'uid-admin'); // 80D (R73)
857a867
>     await service.setPlatformValidationReport(`${V3}_c2`, PVR, 'uid-admin'); // 80D (R73)
868a879
>     await service.setPlatformValidationReport(V3, PVR, 'uid-admin'); // 80D (R73)
889a901
>     await service.setPlatformValidationReport(`${V3}_c2`, PVR, 'uid-admin'); // 80D (R73)
921a934
>     await service.setPlatformValidationReport(V3, PVR, 'uid-admin'); // 80D (R73)
```

**phase79cDeviationsSigning.test.tsx** (service tests sign a draft; the screen tests sign or expect Sign enabled, §4)
```
188a189,190
> /** 80D (R73): the Platform Validation Report saved on a draft before it is signed. */
> const PVR = 'platform-validation-local-2026-11-12T02-50-47-506Z-4cf4cb45941e.md';
282a285
>       await service.setPlatformValidationReport(V3, PVR, 'uid-admin'); // 80D (R73)
380a384
>       await service.setPlatformValidationReport(V3, PVR, 'uid-admin'); // 80D (R73)
400a405
>       await service.setPlatformValidationReport(V3, PVR, 'uid-admin'); // 80D (R73)
427a433
>       await service.setPlatformValidationReport(V3, PVR, 'uid-admin'); // 80D (R73)
466c472,473
<       const draft = await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
---
>       await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
>       const draft = await service.setPlatformValidationReport(V3, PVR, 'uid-admin'); // 80D (R73)
581a589,590
>     /** 80D (R73): the Platform Validation Report saved on the draft; absent when not given. */
>     report?: string;
591a601
>     ...(options.report !== undefined ? { platformValidationReport: options.report } : {}),
712c722
<       const stored = storedDossier();
---
>       const stored = storedDossier({ report: PVR });
755c765
<       const { spies } = await renderPage(storedDossier());
---
>       const { spies } = await renderPage(storedDossier({ report: PVR }));
780a791
>           report: PVR,
827c838
<       const { spies } = await renderPage(storedDossier({ referenceCase: ALTERED.referenceCase }));
---
>       const { spies } = await renderPage(storedDossier({ referenceCase: ALTERED.referenceCase, report: PVR }));
889c900
<       await renderPage(storedDossier());
---
>       await renderPage(storedDossier({ report: PVR }));
911c922
<       const stored = storedDossier();
---
>       const stored = storedDossier({ report: PVR });
941c952
<       const stored = storedDossier();
---
>       const stored = storedDossier({ report: PVR });
967c978
<       const { spies } = await renderPage(storedDossier());
---
>       const { spies } = await renderPage(storedDossier({ report: PVR }));
```
Two notes. The 79C service tests freeze `Date`, so the setter's updatedAt equals the draft's, and each
`viewedUpdatedAt` passed later still matches. In 1d (466) the one line was split: the dossier the room is measured on
must be the one that holds the saved field, or the exact-room assertion (`documentBytes(signed) === 900000`) measures
a different document. The room is still computed, not a literal, so no number was changed by hand.

**phase79dCorrections.test.tsx** (service tests sign a draft; the 3b/R39 screen test expects no Sign reason)
```
94a95,96
> /** 80D (R73): the Platform Validation Report saved on a draft before it is signed. */
> const PVR = 'platform-validation-local-2026-11-12T02-50-47-506Z-4cf4cb45941e.md';
146a149
>     await service.setPlatformValidationReport(V3, PVR, 'uid-admin'); // 80D (R73)
199a203
>       await service.setPlatformValidationReport(C2, PVR, 'uid-admin'); // 80D (R73)
274a279
>       await service.setPlatformValidationReport(C2, PVR, 'uid-admin'); // 80D (R73)
303a309
>       await service.setPlatformValidationReport(C2, PVR, 'uid-admin'); // 80D (R73)
486a493,494
>   /** 80D (R73): the Platform Validation Report saved on the record; absent when not given. */
>   report?: string;
498a507
>     ...(options.report !== undefined ? { platformValidationReport: options.report } : {}),
779c788
<       const { spies } = await renderPage([record({}), record({ correctionNo: 2, status: 'draft', correctionReason: 'Why.' })]);
---
>       const { spies } = await renderPage([record({}), record({ correctionNo: 2, status: 'draft', correctionReason: 'Why.', report: PVR })]);
```
`C2` needs its own fill-in because a correction starts blank (R71).

## 5a. The Option A changes (owner ruling, the 5 tests outside R73)

Same form as §5: the field is in the stored literal. No assertion, expected text or count changed, and nothing was
skipped. Line numbers are in the files as they are now.

**phase79cDeviationsSigning.test.tsx**
```
755c755   (it.each: no Position at all / a Position of spaces)
<       await renderPage(storedDossier());
---
>       await renderPage(storedDossier({ report: PVR }));
861c861   (a legacy case stored before 79C)
<       const stored = storedDossier();
---
>       const stored = storedDossier({ report: PVR });
888c888   (work in progress disables Sign dossier)
<       const { spies } = await renderPage(storedDossier());
---
>       const { spies } = await renderPage(storedDossier({ report: PVR }));
```
**phase79dCorrections.test.tsx**
```
817c817   (3b. Save reason waits while the deviations have unsaved changes)
<       await renderPage([record({}), record({ correctionNo: 2, status: 'draft', correctionReason: 'Why.' })]);
---
>       await renderPage([record({}), record({ correctionNo: 2, status: 'draft', correctionReason: 'Why.', report: PVR })]);
```
After this, every existing 79C screen test that reaches the Signing section uses a stored literal with the field. The
3d test (`storedDossier()` at :874) checks only the case's statement text and was not changed. 79C and 79D alone:
2 files / 53 tests passed; then the full run (§2).

## 6. SHA-256 of the phase80a* / phase80b* test files

| File | Before | After |
|---|---|---|
| phase80aReportContentHtml.test.ts | 718AAD843831429AB1601C417BEF973C23432FBE21DFD9EAA9290CF7936D8650 | same |
| phase80bReportDownloads.test.tsx | CD29AF49CB2E74043D5D56079DF1226066F7AE6331FC628BFF238FBD34BB5C4A | same |
| phase80bVerificationReportPdf.test.ts | 68FB10E9E0D88FDC7FD59BACD1CF9DDC7AE16645F6BC8AFF52A9F597026EBBDC | same |
| phase80bVerificationReportPdfReal.test.ts | 08A6DF8FCB99E904E4CF57A93FCC5AF2B7881B779E87997DE5BF1AC9C273F814 | same |

All four passed at the stop (20, 9, 12 and 3 tests) and again in the final run after Option A, with the same four
hashes re-checked then. The new file also checks that the 80A draft fixture's
full-results SHA-256 (`2496A4E8…BDEC3`) is the same with the field absent, null, or set to a file name.

## 7. firestore.rules:422-433 (read only, not changed)

```
      allow update: if isAdmin() &&
        resource.data.status == 'draft' &&
        request.resource.data.updatedBy == request.auth.uid &&
        request.resource.data.templateId == resource.data.templateId &&
        request.resource.data.version == resource.data.version &&
        request.resource.data.correctionNo == resource.data.correctionNo &&
        request.resource.data.supersedes == resource.data.supersedes &&
        request.resource.data.createdAt == resource.data.createdAt &&
        request.resource.data.createdBy == resource.data.createdBy &&
        ((request.resource.data.status == 'draft' && request.resource.data.signature == null) ||
         (request.resource.data.status == 'signed' &&
          request.resource.data.signature.signedByUid == request.auth.uid));
```
No field list restricts what a draft update may change, so `platformValidationReport` may be set on a draft.
`resource.data.status == 'draft'` refuses every update of a signed record, so the field freezes at signing. Create
(:416-421) has no field list either. **No rules change is needed.** This is the working-tree file; whether the deployed
rules equal it was not checked.

## 8. On-screen text as built

- Section heading: `Platform Validation Report` (aria-label the same)
- Stored value, or `Not filled in yet.`
- Button: `Fill in` (null or blank) / `Change` (filled)
- Input aria-label: `Platform Validation Report text`
- Hint: `The file name of the Platform Validation Report (in docs/validation-reports) for the app release this record's cases were run on, e.g. platform-validation-local-2026-11-12T02-50-47-506Z-4cf4cb45941e.md`
- Red line while blank: `The Platform Validation Report cannot be blank (R64).`
- While deviations are unsaved: `Save or discard the deviation changes first: saving the Platform Validation Report reads the validation record again.`
- Unsaved line: `Unsaved change: the Platform Validation Report above is not stored yet.`
- Buttons: `Save Platform Validation Report`, `Discard Platform Validation Report change`
- Toast: `Platform Validation Report of "{id}" saved`
- Sign reasons: `The Platform Validation Report is not filled in. Fill it in and save it, then sign.` and `Save or discard the change to the Platform Validation Report first.`
- Downloads blocked (existing 80B sentence): `Save or discard the changes on this page first: the files are made from the stored validation record.`
- Header, every record: `Platform Validation Report: {value}`; draft with none: `Platform Validation Report: not filled in yet`; signed with none: `Platform Validation Report: Not stated (signed before this field existed)`
- Signing section (R69): `Platform Validation Report: {value}` / `Platform Validation Report: not filled in yet`
- Run again / Delete draft question, when the field has an unsaved edit: `... throws away your unsaved changes to the Platform Validation Report. Throw them away?` (joined with the existing parts by "and")
- Service refusals: blank — `Validation record '{id}': the Platform Validation Report cannot be blank (R64); give the file name of the Platform Validation Report this record relies on. Nothing was written.`; too long — `Validation record '{id}': the Platform Validation Report is {n} characters, over the 300 it may hold (R64). Nothing was written.`; signing — `Validation record '{id}' cannot be signed: the Platform Validation Report it relies on is not filled in (R64). Fill in the Platform Validation Report and save it, then sign. Nothing was written.`

## 9. What I found wrong in the prompt

1. **The R73 set is narrower than the change.** Five existing screen tests check the exact list of reasons Sign is
   blocked, on drafts never signed (§4). They fail because a blank field adds a reason, yet R73 does not cover them.
   That is the stop.
2. **The gate comes before the screen.** Task 4 changes only "each failure listed at the Task 1 gate", but the gate
   runs before Task 2, so no screen test can be listed there. I applied R73 to the 9 screen tests that match R73's own
   words (sign, or expect Sign enabled) and listed them in §4. If you read Task 4 strictly, those 9 changes also need
   your OK.
3. **R69 is not in Task 2.** R69 says the signer sees the saved value next to the Sign button; Task 2 builds only the
   section and the header line. I added one line in the Signing section (§8), checked in the new test file.
4. **"(and the other way round)" in 2b describes a rule the code does not have.** Saving the deviations does not wait
   for an unsaved reason, and does not need to: the reason's edit survives a deviation save (it resets only when a
   different record is shown). The new field behaves the same way. Its Save waits for unsaved deviations, because
   saving reloads and would drop them. Nothing else was added.
5. Smaller: the 79C/79D screen tests live in `src/services/__tests__/`, not `src/pages/__tests__/`. The new screen
   tests are in the one new file there. "Characters" for the 300 limit is taken as JavaScript string length, after
   trimming.
All other stated facts and line anchors matched what I read (type :56-78/:68; service :92-131/:101, :146-176/:154,
:247-332, :516-543, :558-602, :640-651; page :220, :246, :263-284, :380-397, :658-699, :721-781; reportContent
:376-405 reads named fields only; rules :422-433).

## 10. Owner's hand check (after deploying hosting; no rules deploy)

Steps 1-4 change only a DRAFT. Do not sign a real record for this check: a signed record can never be changed or
deleted (R25).
1. `docs/PHASE_80D_RESULT.md` shows all tests passing (295 / 5257), tsc exit 0, and the 80A / 80B test files unchanged.
2. Open the signed Force v2 record: the header shows "Platform Validation Report: Not stated (signed before this field
   existed)" and there is no Fill in / Change button.
3. Open a draft. If none is open, start one with "Correct this validation record" on Force v2 (reason e.g. "80D hand
   check"); delete it in step 6. The section "Platform Validation Report" shows "Not filled in yet.", and Sign is
   disabled with "The Platform Validation Report is not filled in. Fill it in and save it, then sign."
4. Fill in the newest file name from `docs/validation-reports/`, then Save, then reload the page. The value is still
   there, in the header line, the section and the Signing section, and that Sign reason is gone. Type a change
   without saving: Sign and the two downloads are blocked with the unsaved-change reason. Discard brings back the
   saved value.
5. Signing with the field, the field frozen after signing, and a correction starting blank are proved by the tests in
   §2 and §5, not by hand.
6. If you do not want to keep the draft from step 3, delete it with Delete draft.
