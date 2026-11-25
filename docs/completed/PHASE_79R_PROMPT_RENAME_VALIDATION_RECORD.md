# Phase 79R — Rename "Dossier" to "Template Validation Record" (owner ruling R28)

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
Mechanical text work over settled code, every place named below. The risk is silent: a renamed string
that is also stored, or compared with stored data, would change evidence in a SIGNED record or break the
reading of it. Task 1 proves that no string you change is stored or read back. If any is, STOP. Do not
work around it.

## Context for a fresh session
- Series status, with the owner rulings: `docs/PHASE_79C_STATUS.md` (R28 and R30–R33 under "Owner rulings for 79R").
- Previous RESULT: `docs/completed/PHASE_79C_RESULT.md`. Branch `feature/trace-ui`, HEAD 4cf4cb4 (:3).
  Tests after 79C: 288 files / 5157 tests, 0 failed (:164).
- Governing decision: `docs/adr/ADR-018-recorder-template-validation.md` (D11 ids, amended 2026-11-11).

Owner rulings (2026-11-12):
- **R28** "Dossier" is renamed on screen and in the QMS documents. Stored data and ids do not change.
- **R30** Wording: titles and headings say **"Template Validation Record"**. Running text says
  **"validation record"** ("Validation record" at the start of a sentence or a label). Nowhere is it
  just "Record", because "Record" already means the calibration record (Record sign-off).
- **R31** The customer instrument field **"Dossier No."** is a different thing. It is NOT changed.
- **R32** The owner approves changing only the expected TEXT in the existing 79A / 79B / 79C tests to the
  new words. No other change to those tests.
- **R33** Documents: ADR-018, the QMS procedure and the glossary only. `docs/reference/VALIDATION_EXECUTION_PLAN.md`
  is NOT changed.

The planner found these places with grep on the owner's PC on 2026-11-12. Claude Code must re-check them in Task 1.
User-visible text containing "dossier":
- `src/pages/TemplateValidationPage.tsx`: :149, :209, :314, :322, :326, :353 (h1), :356, :423, :444, :482
  (sign modal title), :510 (aria-label), :512, :526, :600, :619, :666, :738, :740, :749 (button), :752 (aria-label).
- `src/modules/validation/components/DossierTraceViewer.tsx`: :239.
- Error messages that the page shows through `showError` / the load error:
  `src/services/validationDossierService.ts` :86, :189-190, :196, :200, :202, :247, :251, :254, :264, :267,
  :288, :360, :383, :385, :405, :417, :438, :474, :482, :490, :496;
  `src/services/dossierView.ts` :56, :68, :73, :138; `src/services/dossierTrace.ts` :100;
  `src/services/validationDossierBuild.ts` :94.
- Tests that expect those words: `src/services/__tests__/phase79aDossierStorage.test.ts`,
  `phase79bDossierScreen.test.tsx`, `phase79cDeviationsSigning.test.tsx`. For example 79B :498 `'No dossier for v2 yet.'`,
  :613 `labelled('Dossier')`, 79C :688 `'Sign dossier'`, :892 `Sign Validation Dossier ${DOSSIER_ID}`.
- Documents: ADR-018 (25 lines), `docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md` (8 lines: :48, :138-139, :153, :166,
  :167, :169, :180), `docs/reference/DATA_MGMT_MODULE_GLOSSARY.md` (7 lines: :233, :238, :240, :242, :244-245, :259).
- "Dossier No." (R31, leave alone): `CustomerDetailPage.tsx:261`, `customerInstrumentList.ts:52`,
  `RegisterInstrumentModal.tsx:79`, `InstrumentPickPopup.tsx:111`, `CustomerInstrumentPage.tsx:179`.

The problem: the owner signed a record called a "Validation Dossier". An assessor reading the screen and the
QMS documents will see "Template Validation Record" (R28, R30) from now on. The code names stay as they are.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_79R_PROMPT_RENAME_VALIDATION_RECORD.md — this file (the wording table is in Task 2)
  - The files named in Tasks 2-4, at the line anchors given. Nothing else.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui. Work in the local folder
C:\Users\seela\Desktop\LIMS-New only, never on GitHub or a cloud copy. Do not commit,
and do not ask the owner to commit.
Then run `npm test` and `npx tsc --noEmit` and record the counts (expected 288 / 5157, tsc exit 0).
If `phase77WorkEntryPage.test.tsx` fails under load, re-run once (a timing flake seen in 79C).

## Task 1 — Gate: inventory and "nothing stored" proof (nothing else starts until this passes)
1a. List every user-visible string that contains "dossier" (any case) in src/, outside __tests__:
    JSX text, title / aria-label / placeholder, toast texts, and Error messages that can reach the
    screen. Give file:line for each. Compare with the planner's list in this file. If a visible
    string exists in a file NOT named here (other than the R31 "Dossier No." places), STOP and report it.
1b. For every string on the list, show that it is not written to Firestore and not compared with
    stored data. Check in particular: the sign modal title (`TemplateValidationPage.tsx:482`). Is it
    copied into the stored signature by `RecordSignOffModal` / `signDossier`? Also check the 'Whole dossier'
    fallback (:619): is it display only, while `appliesTo` stays null in storage? If any of them is stored,
    STOP and report it.
1c. Confirm `firestore.rules` and `firestore.indexes.json` need no change.

## Task 2 — Screen text (src/, not tests)
Change ONLY the strings on the Task 1 list. Use this wording (R30):
  | Old | New |
  | "Validation Dossier" in a title / heading / modal title (:353, :482) | "Template Validation Record" |
  | "validation dossier" in running text (:149) | "validation record" |
  | "dossier" / "dossiers" in running text | "validation record" / "validation records" |
  | "Dossier" at the start of a sentence, label or message (e.g. `Dossier '<id>' ...`, :512, aria-label :510) | "Validation record" |
  | button "Sign dossier" (:749) | "Sign validation record" |
Keep everything else in each string exactly as it is: ids, R numbers, punctuation, spacing, line breaks.
Fix only the grammar the change forces ("a dossier" -> "a validation record" stays "a").
Do NOT change identifiers, function / type / file names, the collection name, document ids,
stored field names, code comments, or test names (describe / it titles).

## Task 3 — Expected text in the existing tests (owner approval R32)
In phase79aDossierStorage.test.ts, phase79bDossierScreen.test.tsx and phase79cDeviationsSigning.test.tsx,
change only the expected strings, regexes, labels and button names that match a Task 2 change. Do not change
test logic, data, counts, the number of tests, or describe / it titles. The deviation texts typed as test DATA
(e.g. 79C :355 'The whole dossier.') are data, not expectations: leave them alone.
No other test file may change. If one fails because of the rename, STOP and report it.
Then run `npm test` and `npx tsc --noEmit`. Expect the same counts as the pre-work, 0 failed, tsc exit 0.

## Task 4 — The three QMS documents (R33)
In docs/adr/ADR-018-recorder-template-validation.md, docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md and
docs/reference/DATA_MGMT_MODULE_GLOSSARY.md, apply the Task 2 wording to the prose. The glossary term
"Superseded Dossier" (:244) becomes "Superseded Template Validation Record".
Leave code names and paths exactly as they are (`validationDossierService.ts`, `${templateId}_v${version}`,
`traces`, collection names).
In ADR-018 add one dated note after the "Amended 2026-11-11" paragraph:
  "**Amended 2026-11-12 (owner rulings R28, R30).** The Validation Dossier is now called the Template
  Validation Record on screen and in the QMS documents. Code names, the Firestore collection, document ids
  and stored data keep the word 'dossier'."
Do not change docs/reference/VALIDATION_EXECUTION_PLAN.md or anything in docs/completed/.

## Task 5 — Move closed files
Only if docs/ still holds a prompt, RESULT or STATUS file of an already closed phase (other than
PHASE_79C_STATUS.md, the open series file): move it to docs/completed/ and list what you moved.

## Task 6 — Report
Write docs/PHASE_79R_RESULT.md containing:
  1. Pre-work output (full paths, branch, worktrees, node processes).
  2. The Task 1 list (file:line, old text) and the 1b / 1c findings with the code lines that prove them.
  3. Every changed string, old -> new, with file:line.
  4. Each changed test expectation, old -> new, with file:line. A statement that no test logic or test name
     changed.
  5. Files touched, with lines and bytes. `git diff --numstat` for the tracked ones.
  6. Test counts and tsc exit codes before and after, from the actual command output.
  7. A grep over the named src files that shows no remaining user-visible "dossier", and that the R31
     "Dossier No." lines are unchanged.
  8. Anything in this prompt that turned out to be wrong.

## Constraints
  - Touch ONLY the files named above. Anything else, stop and ask.
  - Existing tests: only the expected-text changes of Task 3 (R32). Any other change, stop and explain.
  - Do NOT add dependencies. Do NOT deploy anything (rules, indexes, hosting); the owner deploys.
  - Do NOT touch Firestore data, ids, collection names, firestore.rules or firestore.indexes.json.
  - Do NOT change "Dossier No." (R31) or the R6 statement text.
  - Do NOT start 79D (corrections) or Phase 80 work.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. The owner deploys hosting, then opens Recorder Templates → **Validation** on the Force template:
   - the heading reads **"Template Validation Record"**;
   - the word "dossier" appears nowhere on the page (header, deviation table, signed note);
   - the signed record `QEib8ZCJMfvIcreCVYNJ_v2` still opens, still shows SIGNED, and shows 1116 pass / 0 fail / 10 not checked.
2. The customer register still shows **"Dossier No."**.
3. `docs/PHASE_79R_RESULT.md` shows the same test counts before and after, 0 failed, tsc exit 0.
   It shows that no test logic changed, and that the three documents use the new name.
