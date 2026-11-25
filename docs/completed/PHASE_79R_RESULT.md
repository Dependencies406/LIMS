# Phase 79R — RESULT: "Dossier" renamed to "Template Validation Record" (owner rulings R28, R30–R33)

Branch `feature/trace-ui`, HEAD 4cf4cb4. Nothing committed, nothing deployed. Date 2026-11-12.

## 0. Summary

- Screen text, error messages that reach the screen, the expected text in the 79A / 79B / 79C tests and the three QMS documents now say
  "Template Validation Record" (titles, headings, the defined term) and "validation record" (running text, labels).
- Nothing that is stored, compared with stored data, or named in code changed (Task 1 proves it, section 2).
- Tests: 288 files / 5157 tests, 0 failed before and after. `npx tsc --noEmit` exit 0 before and after.
- One thing in the prompt was wrong (section 10): `validationDossierService.ts:331` is a visible message the planner's list missed. It is changed too.
- Not verified here: the browser (Done-when 1: the heading, and the signed record `QEib8ZCJMfvIcreCVYNJ_v2` still opening as SIGNED with 1116 / 0 / 10).
  That needs the owner's hosting deploy and sign-in; this session did not touch the database or the app in a browser.

## 1. Pre-work output

```
git branch        -> * feature/trace-ui  (others: claude/phase-75-email-code-login-5aad3b, feature/analysis-module, feature/calculation-trace,
                     feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142)
git worktree list -> C:/Users/seela/Desktop/LIMS-New                                                    4cf4cb4 [feature/trace-ui]
                     C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]
git status        -> the working tree already held uncommitted work of earlier phases (modified: ADR-018, the glossary, firestore.rules,
                     firestore.indexes.json, functions/, many src files; untracked: docs/PHASE_79C_STATUS.md, the 79R prompt, src/modules/validation/,
                     src/pages/TemplateValidationPage.tsx, ...). Not mine. The leftover phase-75 worktree was left alone (earlier owner ruling).
```

Node processes (full command lines, from `Get-CimInstance Win32_Process -Filter "Name='node.exe'"`):

- PID 4420: `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`
- PID 34908: `node "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js"` — the dev server runs from the main folder C:\Users\seela\Desktop\LIMS-New.
- PIDs 21940, 9748, 32776, 27008, 44756, 31096: three pairs of `npx -y @modelcontextprotocol/server-pdf --stdio` (PDF viewer tool of the app; unrelated).
- Nothing runs from `LIMS-New-Backup`. The folder exists inside the project (C:\Users\seela\Desktop\LIMS-New\LIMS-New-Backup) and was not touched.

Baseline (before any edit): `npm test` -> **288 files passed, 5157 tests passed**, exit 0, 350.61 s. `npx tsc --noEmit` -> **exit 0**.
`phase77WorkEntryPage.test.tsx` did not flake in either run.

## 2. Task 1 — inventory and "nothing stored" proof

### 1a. Visible strings

grep over `src/` outside `__tests__` (case-insensitive "dossier") found 17 files. Files with visible text: exactly the ones the planner named
(`TemplateValidationPage.tsx`, `DossierTraceViewer.tsx`, `validationDossierService.ts`, `dossierView.ts`, `dossierTrace.ts`, `validationDossierBuild.ts`).
All other files hold only identifiers, types, imports or comments (`App.tsx:39`, `types/validationDossier.ts`, `referenceCaseComparison.ts:57`,
`referenceCases/forceIso7500Rev3Case1.ts`) or the R31 "Dossier No." text (`CustomerDetailPage.tsx`, `customerInstrumentList.ts`,
`RegisterInstrumentModal.tsx`, `InstrumentPickPopup.tsx`, `CustomerInstrumentPage.tsx`, `customerInstrumentService.ts`, `instrumentFieldSuggest.ts`).
The other test files that contain "dossier" (`InstrumentPickPopup`, `phase68e/f/g`, `phase70b`, `phase77WorkEntryPage`, `phase68CustomerInstruments`) use only
`dossierNo` / `dossierKey` / `findInstrumentByDossierKey` (R31). None of them needed a change.

The list of visible strings is the "Old" column of section 3 (50 lines in 6 files). It equals the planner's list **plus** `validationDossierService.ts:331` (see section 10).

### 1b. None of them is stored or compared with stored data

- **Sign modal title** (`TemplateValidationPage.tsx:482`): passed as `title` to `RecordSignOffModal`, which only renders it (`RecordSignOffModal.tsx:55`,
  `<h2>{title}</h2>`). The modal's `onConfirm` builds `{ ...signature, signerName, signerPosition? }` (`RecordSignOffModal.tsx:91-96`); the title is not in it.
  `signDossier` stores `signatureToDocument({ ...signature, signedByUid })` (`validationDossierService.ts:469, 501`): only `signatureData, signerName, signedDate,
  signerPosition, signedByUid` (`DigitalSignature`, `types/index.ts:191-203`).
- **'Whole dossier' fallback** (`:619`): display only, in the table cell `{d.appliesTo ?? 'Whole dossier'}`. What is stored is `appliesTo: d.appliesTo ?? null`
  (`validationDossierService.ts:117, 173`) and `appliesTo === '' ? null : appliesTo` (`:423`). The edit form starts from `d.appliesTo ?? ''` (`:267`), never from the
  fallback text. grep shows no other use of the string outside `TemplateValidationPage.tsx:619, 666` and comments.
- **Error messages** (`validationDossierService.ts`, `dossierView.ts`, `dossierTrace.ts`, `validationDossierBuild.ts`): all are `throw new Error(...)`. The page
  shows them with `showError(e.message)` / the load error / the "stored evidence cannot be shown" line (`:149-151, 223, 241, 256, 300, 326, 342`).
  grep for code that compares a message (`message ===`, `.includes`, `.match`, `.test(...message)`) found only `recordCalculationTrace.ts:1070`, which is unrelated.
  Nothing writes an error message to Firestore.
- The fragments passed to `refuseOverSize(.., 'the dossier document', ..)` (`:288, :438, :496`) go into the error text only.
- The Firestore document ids (`${templateId}_v${version}`), the collection `recorderTemplateValidations` and every stored field name are code and were not touched.

### 1c. `firestore.rules` and `firestore.indexes.json`

- `firestore.indexes.json`: no "dossier" at all (grep exit 1).
- `firestore.rules`: "dossier" occurs only in comments and as the path variable `{dossierId}` / function names (`isFirstDossier`, `correctsSignedDossier`).
  No quoted string contains it (grep exit 1). The id checks use `'_v'` and `'_c'`. **No change needed.** Neither file was touched by this phase
  (both already showed " M" from earlier phases at the start of the session).

## 3. Task 2 — changed screen strings (50 edits, old -> new; the line count of every file is unchanged)

Wording (R30): headings / modal title -> "Template Validation Record"; running text -> "validation record"; start of a label or message -> "Validation record";
button -> "Sign validation record". Ids, R numbers, punctuation and spacing are as before.
Judgment calls: the `<h2>` at `:423` ("Other dossiers of this template") is plural, generic text, so it became "Other validation records of this template", not a
repeat of the full title. The aria-label at `:510` became "Validation record" (as the prompt's table says). Fragments such as `'the dossier document'` became
`'the validation record document'`.

**src/pages/TemplateValidationPage.tsx** (20 edits)

| Line | Old | New |
|---|---|---|
| 149 | `Failed to load the validation dossier` | `Failed to load the validation record` |
| 209 | `This dossier is too large` | `This validation record is too large` |
| 314 | `but this dossier ` | `but this validation record ` |
| 322 | `Dossier "${dossier.id}" signed` | `Validation record "${dossier.id}" signed` |
| 326 | `Failed to sign the dossier` | `Failed to sign the validation record` |
| 353 | `>Validation Dossier<` | `>Template Validation Record<` |
| 356 | `and the dossier is signed` | `and the validation record is signed` |
| 423 | `Other dossiers of this template` | `Other validation records of this template` |
| 444 | `No dossier for v` | `No validation record for v` |
| 482 | `Sign Validation Dossier ${dossier.id}` | `Sign Template Validation Record ${dossier.id}` |
| 510 | `aria-label="Dossier"` | `aria-label="Validation record"` |
| 512 | `>Dossier </span>` | `>Validation record </span>` |
| 526 | `A signed dossier is never` | `A signed validation record is never` |
| 600 | `before the dossier can be signed` | `before the validation record can be signed` |
| 619 | `'Whole dossier'` | `'Whole validation record'` |
| 666 | `the whole dossier)` | `the whole validation record)` |
| 738 | `this dossier can never` | `this validation record can never` |
| 740 | `this dossier can hold` | `this validation record can hold` |
| 749 | `Sign dossier` | `Sign validation record` |
| 752 | `Why the dossier cannot` | `Why the validation record cannot` |

**src/modules/validation/components/DossierTraceViewer.tsx** (1 edits)

| Line | Old | New |
|---|---|---|
| 239 | `as the dossier stores it` | `as the validation record stores it` |

**src/services/validationDossierService.ts** (23 edits)

| Line | Old | New |
|---|---|---|
| 86 | ``Dossier '${id}': ${field}` | ``Validation record '${id}': ${field}` |
| 189 | ``Dossier '${dossierId}': ${document}` | ``Validation record '${dossierId}': ${document}` |
| 190 | `a dossier document may hold` | `a validation record document may hold` |
| 196 | `A signed dossier is never` | `A signed validation record is never` |
| 200 | ``Dossier '${id}' does not exist.`` | ``Validation record '${id}' does not exist.`` |
| 202 | ``Dossier '${id}' ${SIGNED}`` | ``Validation record '${id}' ${SIGNED}`` |
| 247 | ``Dossier '${target.id}' already exists` | ``Validation record '${target.id}' already exists` |
| 251 | ``Dossier '${target.supersedes}' is not a signed dossier,` | ``Validation record '${target.supersedes}' is not a signed validation record,` |
| 254 | ``Dossier '${target.supersedes}' is not of template` | ``Validation record '${target.supersedes}' is not of template` |
| 264 | ``Dossier '${target.id}' changed while` | ``Validation record '${target.id}' changed while` |
| 267 | ``Dossier '${target.id}' does not exist.`` | ``Validation record '${target.id}' does not exist.`` |
| 288 | `'the dossier document'` | `'the validation record document'` |
| 331 | ``Dossier '${id}' does not exist.`` | ``Validation record '${id}' does not exist.`` |
| 360 | ``Dossier '${signedDossierId}' is a draft. Only a signed dossier is corrected;` | ``Validation record '${signedDossierId}' is a draft. Only a signed validation record is corrected;` |
| 383 | ``Dossier '${dossierId}' ${SIGNED}`` | ``Validation record '${dossierId}' ${SIGNED}`` |
| 385 | ``Dossier '${dossierId}' is not a correction.` | ``Validation record '${dossierId}' is not a correction.` |
| 405 | ``Dossier '${dossierId}': a deviation must say` | ``Validation record '${dossierId}': a deviation must say` |
| 417 | ``Dossier '${dossierId}': each deviation needs` | ``Validation record '${dossierId}': each deviation needs` |
| 438 | `'the dossier document'` | `'the validation record document'` |
| 474 | ``Dossier '${dossierId}' changed since` | ``Validation record '${dossierId}' changed since` |
| 482 | ``Dossier '${dossierId}' cannot be signed: these cases` | ``Validation record '${dossierId}' cannot be signed: these cases` |
| 490 | ``Dossier '${dossierId}' cannot be signed: these legacy` | ``Validation record '${dossierId}' cannot be signed: these legacy` |
| 496 | `'the signed dossier document'` | `'the signed validation record document'` |

**src/services/dossierView.ts** (4 edits)

| Line | Old | New |
|---|---|---|
| 56 | ``Dossier '${dossier.id}': trace document` | ``Validation record '${dossier.id}': trace document` |
| 68 | ``Dossier '${dossier.id}': case` | ``Validation record '${dossier.id}': case` |
| 73 | ``Dossier '${dossier.id}': trace document` | ``Validation record '${dossier.id}': trace document` |
| 138 | ``Dossier '${dossierId}': ${what}` | ``Validation record '${dossierId}': ${what}` |

**src/services/dossierTrace.ts** (1 edits)

| Line | Old | New |
|---|---|---|
| 100 | `a dossier trace stores` | `a validation record trace stores` |

**src/services/validationDossierBuild.ts** (1 edits)

| Line | Old | New |
|---|---|---|
| 94 | `A dossier needs at least one.` | `A validation record needs at least one.` |

## 4. Task 3 — changed test expectations (R32; 58 edits)

Only the expected strings, regexes, labels and button names. No describe / it title, no data, no logic, no count changed
(the three files still hold the same 117 tests; line counts are unchanged: 938, 762, 1023).
The title `Sign Validation Dossier ${DOSSIER_ID}` (79C :892, :900) became `Sign Template Validation Record ${DOSSIER_ID}`.

Left alone on purpose (data, not expectations, or titles): 79A :790 `'A note on the whole dossier.'`; 79C :355, :356, :361, :362 (`'The whole dossier.'`, `'Also the whole dossier.'`),
:440 and :984 (`'Applies to the whole dossier.'`); 79C :968 (the refusal text the mocked service throws, `Dossier '...' changed since you opened it. ...`, which the page
shows unchanged — it is test data fed to the mock; the test passes either way); every `describe` / `it` title that contains "dossier" (e.g. 79A :607, :777, :854, :864, :917;
79B :482, :495, :532, :580; 79C :398, :710, :742, :874, :887, :909, :965, :1013).

**phase79aDossierStorage.test.ts** (11 edits)

| Line | Old | New |
|---|---|---|
| 358 | `a dossier trace stores` | `a validation record trace stores` |
| 500 | `A dossier needs at least one.` | `A validation record needs at least one.` |
| 736 | `A dossier needs at least one.` | `A validation record needs at least one.` |
| 772 | ``Dossier '${V3}' is signed. A signed dossier is never` | ``Validation record '${V3}' is signed. A signed validation record is never` |
| 781 | ``Dossier '${V3}' is signed.`` | ``Validation record '${V3}' is signed.`` |
| 803 | ``Dossier '${V3}' does not exist.`` | ``Validation record '${V3}' does not exist.`` |
| 823 | ``Dossier '${V3}' is a draft. Only a signed dossier is corrected;` | ``Validation record '${V3}' is a draft. Only a signed validation record is corrected;` |
| 885 | ``Dossier '${TEMPLATE_ID}_v4' is not a correction.` | ``Validation record '${TEMPLATE_ID}_v4' is not a correction.` |
| 888 | ``Dossier '${V3}_c2' is signed.`` | ``Validation record '${V3}_c2' is signed.`` |
| 900 | ``^Dossier '${V3}': trace document 'case-1-twenty-rows__T' would be (\\d+) bytes, over the 900000 a dossier `` | ``^Validation record '${V3}': trace document 'case-1-twenty-rows__T' would be (\\d+) bytes, over the 900000 a validation record `` |
| 923 | ``^Dossier '${V3}': the signed dossier document would be \\d+ bytes, over the 900000 a dossier document may hold `` | ``^Validation record '${V3}': the signed validation record document would be \\d+ bytes, over the 900000 a validation record document may hold `` |

**phase79bDossierScreen.test.tsx** (13 edits)

| Line | Old | New |
|---|---|---|
| 277 | ``Dossier '${DOSSIER_ID}': case` | ``Validation record '${DOSSIER_ID}': case` |
| 285 | ``Dossier '${DOSSIER_ID}': trace document` | ``Validation record '${DOSSIER_ID}': trace document` |
| 293 | ``Dossier '${DOSSIER_ID}': trace document` | ``Validation record '${DOSSIER_ID}': trace document` |
| 303 | ``Dossier '${DOSSIER_ID}': ${what}` | ``Validation record '${DOSSIER_ID}': ${what}` |
| 309 | ``Dossier '${DOSSIER_ID}': snapshotJson` | ``Validation record '${DOSSIER_ID}': snapshotJson` |
| 316 | ``Dossier '${DOSSIER_ID}': traceJson` | ``Validation record '${DOSSIER_ID}': traceJson` |
| 498 | `'No dossier for v2 yet.'` | `'No validation record for v2 yet.'` |
| 542 | `'No dossier for v2 yet.'` | `'No validation record for v2 yet.'` |
| 575 | `'Signed. A signed dossier is never changed or deleted.'` | `'Signed. A signed validation record is never changed or deleted.'` |
| 584 | `'Other dossiers of this template'` | `'Other validation records of this template'` |
| 594 | `cannot be shown: Dossier '${DOSSIER_ID}': case` | `cannot be shown: Validation record '${DOSSIER_ID}': case` |
| 613 | `labelled('Dossier')` | `labelled('Validation record')` |
| 633 | `labelled('Dossier')` | `labelled('Validation record')` |

**phase79cDeviationsSigning.test.tsx** (34 edits)

| Line | Old | New |
|---|---|---|
| 294 | ``Dossier '${V3}' cannot be signed: these legacy` | ``Validation record '${V3}' cannot be signed: these legacy` |
| 327 | ``Dossier '${V3}': a deviation must say` | ``Validation record '${V3}': a deviation must say` |
| 341 | ``Dossier '${V3}': each deviation needs` | ``Validation record '${V3}': each deviation needs` |
| 384 | ``Dossier '${V3}' changed since you opened it` | ``Validation record '${V3}' changed since you opened it` |
| 403 | ``Dossier '${V3}' is signed. A signed dossier is never` | ``Validation record '${V3}' is signed. A signed validation record is never` |
| 429 | ``Dossier '${V3}' cannot be signed: these cases` | ``Validation record '${V3}' cannot be signed: these cases` |
| 474 | ``Dossier '${V3}': the signed dossier document would be` | ``Validation record '${V3}': the signed validation record document would be` |
| 475 | `a dossier document may hold` | `a validation record document may hold` |
| 673 | `Why the dossier cannot be signed yet` | `Why the validation record cannot be signed yet` |
| 688 | `'Sign dossier'` | `'Sign validation record'` |
| 715 | `this dossier can never` | `this validation record can never` |
| 723 | `this dossier can hold` | `this validation record can hold` |
| 726 | `'Sign dossier'` | `'Sign validation record'` |
| 733 | `and the dossier is signed` | `and the validation record is signed` |
| 746 | `'Sign dossier'` | `'Sign validation record'` |
| 757 | `'Sign dossier'` | `'Sign validation record'` |
| 764 | `'Whole dossier'` | `'Whole validation record'` |
| 769 | `'Sign dossier'` | `'Sign validation record'` |
| 828 | `'Sign dossier'` | `'Sign validation record'` |
| 842 | `'Sign dossier'` | `'Sign validation record'` |
| 853 | `'Sign dossier'` | `'Sign validation record'` |
| 880 | `'Sign dossier'` | `'Sign validation record'` |
| 890 | `'Sign dossier'` | `'Sign validation record'` |
| 892 | `Sign Validation Dossier ${DOSSIER_ID}` | `Sign Template Validation Record ${DOSSIER_ID}` |
| 900 | `Sign Validation Dossier ${DOSSIER_ID}` | `Sign Template Validation Record ${DOSSIER_ID}` |
| 913 | `'Sign dossier'` | `'Sign validation record'` |
| 930 | `A signed dossier is never` | `A signed validation record is never` |
| 933 | `'Sign dossier'` | `'Sign validation record'` |
| 943 | `'Sign dossier'` | `'Sign validation record'` |
| 954 | `but this dossier can hold` | `but this validation record can hold` |
| 970 | `'Sign dossier'` | `'Sign validation record'` |
| 975 | `'Sign dossier'` | `'Sign validation record'` |
| 988 | `A signed dossier is never` | `A signed validation record is never` |
| 1000 | `'Whole dossier'` | `'Whole validation record'` |

## 5. Task 4 — the three documents (R33)

Edits by line (old -> new), as the script wrote them. `ADR-018` :193 was done by hand afterwards (a table cell, `| Dossier marked Superseded` ->
`| Validation record marked Superseded`). `ADR-018` :231 is the path `src/services/validationDossierService.ts` and stays. The dated note was inserted after the
"Amended 2026-11-11" paragraph (now lines 234-236). `docs/reference/VALIDATION_EXECUTION_PLAN.md` and `docs/completed/` were not touched.

```
docs/adr/ADR-018-recorder-template-validation.md:57
  - own **Validation Dossier**, which *relies on* Tier 1 and does not re-prove it.
  + own **Template Validation Record**, which *relies on* Tier 1 and does not re-prove it.
docs/adr/ADR-018-recorder-template-validation.md:59
  - Rationale: Tier 2 evidence is only as good as Tier 1. A dossier that says "the app
  + Rationale: Tier 2 evidence is only as good as Tier 1. A validation record that says "the app
docs/adr/ADR-018-recorder-template-validation.md:131
  - dossier. A case that passes only under a loose tolerance says so in writing.
  + validation record. A case that passes only under a loose tolerance says so in writing.
docs/adr/ADR-018-recorder-template-validation.md:143
  - resolution; `u_std` combined without √3; `b` as max−min of q1..q3). A dossier built
  + resolution; `u_std` combined without √3; `b` as max−min of q1..q3). A validation record built
docs/adr/ADR-018-recorder-template-validation.md:154
  - whether or not a Validation Dossier exists. The dossier gates nothing.
  + whether or not a Template Validation Record exists. The validation record gates nothing.
docs/adr/ADR-018-recorder-template-validation.md:165
  - A dossier is pinned to `(templateId, version)`. When a template is republished past
  + A validation record is pinned to `(templateId, version)`. When a template is republished past
docs/adr/ADR-018-recorder-template-validation.md:166
  - its validated version, the dossier is marked **Superseded** and the template shows a
  + its validated version, the validation record is marked **Superseded** and the template shows a
docs/adr/ADR-018-recorder-template-validation.md:169
  - Rationale: without this, a signed dossier keeps asserting "validated" while pointing
  + Rationale: without this, a signed validation record keeps asserting "validated" while pointing
docs/adr/ADR-018-recorder-template-validation.md:195
  - | **Computational** | Formula expression, custom function, summary field, unit rule, conversion binding, report block value binding | Revalidation **required**; the dossier's numeric conclusions no longer apply |
  + | **Computational** | Formula expression, custom function, summary field, unit rule, conversion binding, report block value binding | Revalidation **required**; the validation record's numeric conclusions no longer apply |
docs/adr/ADR-018-recorder-template-validation.md:204
  - `${templateId}_v${version}`, one dossier per validated version. A rendered PDF is
  + `${templateId}_v${version}`, one validation record per validated version. A rendered PDF is
docs/adr/ADR-018-recorder-template-validation.md:208
  - dossier is never edited. A correction produces a new dossier that supersedes it and
  + validation record is never edited. A correction produces a new validation record that supersedes it and
docs/adr/ADR-018-recorder-template-validation.md:211
  - **Amended 2026-11-11 (Phase 79A, owner rulings R11, R15, R16).** The first dossier
  + **Amended 2026-11-11 (Phase 79A, owner rulings R11, R15, R16).** The first validation record
docs/adr/ADR-018-recorder-template-validation.md:213
  - of a signed dossier is a new dossier `${templateId}_v${version}_c${n}`, n = 2, 3, ...
  + of a signed validation record is a new validation record `${templateId}_v${version}_c${n}`, n = 2, 3, ...
docs/adr/ADR-018-recorder-template-validation.md:214
  - (one more than the highest correctionNo among the dossiers of that version), whose
  + (one more than the highest correctionNo among the validation records of that version), whose
docs/adr/ADR-018-recorder-template-validation.md:215
  - `supersedes` names the signed dossier it corrects; the signed dossier is not
  + `supersedes` names the signed validation record it corrects; the signed validation record is not
docs/adr/ADR-018-recorder-template-validation.md:216
  - touched. A dossier is first saved as a draft, without a signature: an admin may
  + touched. A validation record is first saved as a draft, without a signature: an admin may
docs/adr/ADR-018-recorder-template-validation.md:218
  - changed or deleted. The dossier keeps a copy of the snapshot it validated
  + changed or deleted. The validation record keeps a copy of the snapshot it validated
docs/adr/ADR-018-recorder-template-validation.md:226
  - the dossier's `traces` subcollection, because the fully expanded trace of Reference
  + the validation record's `traces` subcollection, because the fully expanded trace of Reference
docs/adr/ADR-018-recorder-template-validation.md:230
  - any dossier document larger than 900,000 bytes (the UTF-8 bytes of its JSON) is
  + any validation record document larger than 900,000 bytes (the UTF-8 bytes of its JSON) is
docs/adr/ADR-018-recorder-template-validation.md:251
  - template version stand. The dossier requirement applies from the next published
  + template version stand. The validation record requirement applies from the next published
docs/adr/ADR-018-recorder-template-validation.md:276
  - - Storage: dossiers embed reference cases and their expected values.
  + - Storage: validation records embed reference cases and their expected values.
docs/adr/ADR-018-recorder-template-validation.md:295
  -    dossier. Whether a committed record should *store* its trace permanently (fuller
  +    validation record. Whether a committed record should *store* its trace permanently (fuller
docs/adr/ADR-018-recorder-template-validation.md:302
  - - Storage cost of dossiers becomes material → reconsider embedding reference cases
  + - Storage cost of validation records becomes material → reconsider embedding reference cases
docs/adr/ADR-018-recorder-template-validation.md:233-236 inserted note
docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md:48
  - | Quality Manager | Authorises a template version for use; reviews and signs the Validation Dossier; maintains this procedure |
  + | Quality Manager | Authorises a template version for use; reviews and signs the Template Validation Record; maintains this procedure |
docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md:138
  - The result is a **Validation Dossier**: one per template version, retained, and
  + The result is a **Template Validation Record**: one per template version, retained, and
docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md:139
  - never edited after signature. A correction is issued as a new dossier that
  + never edited after signature. A correction is issued as a new validation record that
docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md:153
  - The application marks the previous dossier as **superseded** and displays a
  + The application marks the previous validation record as **superseded** and displays a
docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md:166
  - | Validation Dossier | In the application, and as a signed PDF for the audit file | As above |
  + | Template Validation Record | In the application, and as a signed PDF for the audit file | As above |
docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md:167
  - | Calculation Trace | Reproducible on demand from any record; included in full within each Validation Dossier | As above |
  + | Calculation Trace | Reproducible on demand from any record; included in full within each Template Validation Record | As above |
docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md:169
  - Validation Dossiers are not editable once signed, in the same way that committed
  + Template Validation Records are not editable once signed, in the same way that committed
docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md:180
  - | 3 | The Recorder Template currently in use for force calibration (ISO 7500-1) was introduced before this procedure existed and has no Validation Dossier. It is grandfathered; validation applies from its next version onward. | Accepted; open |
  + | 3 | The Recorder Template currently in use for force calibration (ISO 7500-1) was introduced before this procedure existed and has no Template Validation Record. It is grandfathered; validation applies from its next version onward. | Accepted; open |
docs/reference/DATA_MGMT_MODULE_GLOSSARY.md:233
  - **Validation Dossier**
  + **Template Validation Record**
docs/reference/DATA_MGMT_MODULE_GLOSSARY.md:238
  - A correction of a signed dossier is a new dossier at
  + A correction of a signed validation record is a new validation record at
docs/reference/DATA_MGMT_MODULE_GLOSSARY.md:240
  - each dossier keeps its traces, one document per case per direction, in its `traces`
  + each validation record keeps its traces, one document per case per direction, in its `traces`
docs/reference/DATA_MGMT_MODULE_GLOSSARY.md:242
  - *Never edited.* A correction produces a new dossier that supersedes the old one.
  + *Never edited.* A correction produces a new validation record that supersedes the old one.
docs/reference/DATA_MGMT_MODULE_GLOSSARY.md:244
  - **Superseded Dossier**
  + **Superseded Template Validation Record**
docs/reference/DATA_MGMT_MODULE_GLOSSARY.md:245
  - A dossier whose template has been republished past the version it validated. Marked
  + A validation record whose template has been republished past the version it validated. Marked
docs/reference/DATA_MGMT_MODULE_GLOSSARY.md:259
  - so that per-template dossiers need not re-prove them.
  + so that per-template validation records need not re-prove them.
```

## 6. Task 5 — closed files

`docs/` holds only `PHASE_79C_STATUS.md` (the open series file, kept by the prompt) and the 79R prompt itself (this phase). Nothing to move. Moved: none.

## 7. Files touched

| File | Lines before -> after | Bytes before -> after | Tracked |
|---|---|---|---|
| src/pages/TemplateValidationPage.tsx | 951 -> 951 | 41717 -> 41902 | no (untracked, earlier phase) |
| src/modules/validation/components/DossierTraceViewer.tsx | 286 -> 286 | 11124 -> 11134 | no |
| src/services/validationDossierService.ts | 555 -> 555 | 23627 -> 23877 | no |
| src/services/dossierView.ts | 140 -> 140 | 6493 -> 6533 | no |
| src/services/dossierTrace.ts | 205 -> 205 | 9374 -> 9384 | no |
| src/services/validationDossierBuild.ts | 315 -> 315 | 14571 -> 14581 | no |
| src/services/__tests__/phase79aDossierStorage.test.ts | 938 -> 938 | 45372 -> 45532 | no |
| src/services/__tests__/phase79bDossierScreen.test.tsx | 762 -> 762 | 38593 -> 38723 | no |
| src/services/__tests__/phase79cDeviationsSigning.test.tsx | 1023 -> 1023 | 46257 -> 46613 | no |
| docs/adr/ADR-018-recorder-template-validation.md | 305 -> 309 | 17099 -> 17621 | yes |
| docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md | 187 -> 187 | 9787 -> 9855 | yes |
| docs/reference/DATA_MGMT_MODULE_GLOSSARY.md | 279 -> 279 | 12774 -> 12861 | yes |
| docs/PHASE_79R_RESULT.md | new | this file | no |

All files are LF only (0 CR bytes before and after). The tracked files already had uncommitted changes from earlier phases, so `git diff --numstat` counts
those too: ADR-018 `43 16`, glossary `10 6`, QMS procedure `8 8` (the QMS file was unmodified before, so `8 8` is entirely this phase: 8 lines).
The untracked files cannot be shown by `git diff`. The src and test changes were made by a line-anchored script that refused to run if an old text was not found exactly once on its line
(50 + 58 replacements, all applied); the documents by a regex script over their "dossier" lines (plus the one hand edit at ADR-018 :193).
The scripts are in the session scratchpad, not in the project.

Not touched: `firestore.rules`, `firestore.indexes.json`, `docs/reference/VALIDATION_EXECUTION_PLAN.md`, `docs/completed/`, any other test, any identifier, comment,
type, collection name or id. `test-results/vitest-report.json` was rewritten by `npm test`; the folder is in .gitignore.

## 8. Test counts

| | Before | After |
|---|---|---|
| `npm test` | 288 files / 5157 tests passed, 0 failed, 350.61 s | 288 files / 5157 tests passed, 0 failed, 384.86 s |
| `npx tsc --noEmit` | exit 0 | exit 0 |

Between the two: the three 79 files alone first failed 42 tests when only Task 2 was in (expected texts, as the prompt predicted), and passed 117 / 117 after Task 3.
No test other than those three was affected. No test logic or test name changed.

## 9. Remaining "dossier" in the named files

- Visible text: none. A grep for the word standing alone (not part of an identifier) in the six named src files, outside comments, returns only the local variable
  `dossier` (identifier) in code lines. No string literal, JSX text, aria-label, title or message contains it any more.
- Comments keep the word (the prompt forbids changing code comments).
- R31 "Dossier No." unchanged, same lines as before:
  `CustomerDetailPage.tsx:261`, `customerInstrumentList.ts:52` (and the comment at :65), `RegisterInstrumentModal.tsx:79`, `InstrumentPickPopup.tsx:111`, `CustomerInstrumentPage.tsx:179`.

## 10. What in the prompt turned out to be wrong or incomplete

1. `src/services/validationDossierService.ts:331` (`readDossier`: `Dossier '${id}' does not exist.`) is a message the page shows (after saveDraft / startCorrection / setDeviations /
   signDossier) and was not on the planner's list. It is in a file the prompt names, so it was changed rather than stopping. The same list also counts `:288` and `:438` / `:496` correctly.
2. ADR-018: the "25 lines" include `:231`, which holds only the file path `validationDossierService.ts` and stays unchanged. 24 lines changed.
3. The wording table has no row for a plural heading (`:423`) or the table-cell label `| Dossier marked Superseded`; both were decided as described in sections 3 and 5.
4. The glossary entry is still in the same place in the list (it was not alphabetical to begin with); only the term name changed.
5. The planner's test line anchors (79B :498, :613; 79C :688, :892) were right.

## 11. Done-when check

1. Browser (owner, after hosting deploy) — **not done here**. Expected: heading "Template Validation Record"; no "dossier" on the page; `QEib8ZCJMfvIcreCVYNJ_v2`
   still SIGNED with 1116 pass / 0 fail / 10 not checked (nothing stored changed, section 2).
2. Customer register still shows "Dossier No." — the five lines in section 9 are unchanged; not checked in a browser.
3. This file: same counts before and after, 0 failed, tsc exit 0; no test logic changed; the three documents use the new name.
