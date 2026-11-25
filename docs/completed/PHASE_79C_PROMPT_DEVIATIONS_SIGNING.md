# Phase 79C — Validation Dossier: deviations and signing

## Model and effort
**Claude Opus 5.5 · Effort: High**

The storage service already has `setDeviations` and `signDossier` (Phase 79A) and the screen already shows the
evidence (Phase 79B). This phase adds the refusals that make a signature mean something, and the screen to write
deviations and sign. The work is edits to files with existing callers and tests, so High. The hard part is Task 1. A
signed dossier can never be changed or deleted. If `signDossier` signs a stale draft, a failed case with no deviation,
or a legacy case with no R6 sentence, the wrong evidence becomes permanent and nothing on screen looks wrong. Task 1
proves the refusals before any screen is built.

Stop the session, and do not work around it, if:
- (a) any existing test fails after a change, above all in `phase79aDossierStorage.test.ts` or
  `phase79bDossierScreen.test.tsx`;
- (b) adding the new case field changes a stored value that a 79A or 79B test compares exactly;
- (c) the rules block is not where this prompt says it is, or its role lines differ from the ones quoted here;
- (d) `RecordSignOffModal` cannot be used without editing it.

## Context for a fresh session
- **Governing documents:**
  - `docs/adr/ADR-018-recorder-template-validation.md`: D7 (gates nothing), D11 (immutability, amended 2026-11-11)
    and D12 (one admin may sign).
  - `docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md`: §5 step 5 ("any difference ... is recorded as a deviation,
    with the reason it is acceptable") and step 6 ("The Quality Manager signs").
  - Series status: `docs/PHASE_79B_STATUS.md`. Owner rulings R14, R15, R21-R26 apply to this phase.
  - Previous RESULTs: `docs/completed/PHASE_79A_RESULT.md` (§5.3 types, §8.2 items 6, 9, 10) and
    `docs/completed/PHASE_79B_RESULT.md` (§9.2).
- **Verified by the planner on the owner's PC, 2026-11-11.** Branch `feature/trace-ui`, HEAD 4cf4cb4, uncommitted
  work present. Tests after 79B: 287 files / 5128 tests, 0 failed (79B RESULT).

### Storage service and types
- `src/services/validationDossierService.ts` (474 lines, md5 7201311d4b8209e4a78ddc76ffbf4428):
  - `documentToDossier` :85-121; the cases map is :95-109.
  - `evidenceFields` :136-163; its cases map is :145-157.
  - `draftOf` :192-197.
  - `setDeviations` :386-402: replaces the list, no check on its content.
  - `signDossier(dossierId, signature, uid)` :404-426. Its only refusals are "not a draft" and size.
  - The service object is :464-474.
- `src/services/validationDossierBuild.ts`:
  - `MAX_DOSSIER_DOCUMENT_BYTES` :41 and `documentBytes` :44.
  - The case evidence is built in `buildDossierEvidence` :94-103.
- `src/types/validationDossier.ts`: `DossierDeviation` :27 (`id`, `text`, `appliesTo: string | null`) and
  `DossierCaseEvidence` :38. `DigitalSignature` is `src/types/index.ts:191-203`; `signerPosition?` is :202.
  `User.position?` is `src/types/index.ts:53`.

### The screen
- `src/pages/TemplateValidationPage.tsx` (537 lines, md5 64aeef6c4a9bc678387c3a3816ed1549):
  - `LEGACY_WORKBOOK_STATEMENT` :37-39. Its comment :32-36 says storing it is decided in 79C.
  - `userName(uid)` :72-76; `run` :139; `remove` :159; the action buttons :236-253 (and :254-260).
  - "Signing comes later." :198. `DossierSection` :306; the signed line :335.
  - `CaseSection` :349, which shows the statement for `legacy-workbook` cases at :370-374.
- `src/services/__tests__/phase79bDossierScreen.test.tsx`:
  - It imports `LEGACY_WORKBOOK_STATEMENT` from the page (:56) and expects its text in the case article (:645).
  - It expects exactly 'Signed. A signed dossier is never changed or deleted.' (:575).
  - `ACTION_BUTTONS` (:461) lists only 'Run reference cases and save draft', 'Run again (replaces this draft)' and
    'Delete draft'.
  - Its mocked user has no `position` (:25-27).
- Signature capture: `src/modules/recorder/components/RecordSignOffModal.tsx`.
  - Props :25-40. `signerName` is read-only; `onConfirm(signature)` is :38; Confirm freezes `signerPosition` :91-96.
  - The record page refuses signing on a blank Position (`src/pages/RecordEntryPage.tsx:1003-1006`, message
    'Your Position is blank in User Management. Ask an admin to fill it in, then sign.').
  - `SignatureCanvas` accepts uploads up to 5 MB (`src/components/SignatureCanvas.tsx:203`).
  - A signed case no. 1 dossier has room for about 632,222 characters of `signatureData` (79A RESULT §4.2, "headroomForSignatureData").

### Rules and indexes
- `firestore.rules` (1234 lines, md5 c1db899caae7724f87d11c78aea20f2f, the ruleset live since the 79B deploy).
  The dossier block is :360-446. The admin test appears three times:
  - `isAdmin()` :389-392:
    `get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';`
  - the traces create/update condition :438 and the traces delete condition :441 (same expression).
  - The app compares case-insensitively (`src/contexts/AuthContext.tsx:107`
    `currentUser?.role?.toLowerCase() === 'admin'`).
  - The block has no key whitelist (`hasOnly`), so a new field in `cases` needs no rules change. Unverified: Claude
    Code must confirm by reading :360-446.
- `firestore.indexes.json` (md5 241961b0452ed573d8e9975dc2bf00f3): `fieldOverrides` :88-105 exempt
  `snapshotJson`, `cases` (recorderTemplateValidations) and `traceJson` (traces).

### The problem this phase fixes
Today an admin can sign through the service only, without the screen. The service signs:
- a draft rebuilt after the signer looked at it;
- a dossier whose case failed, with no deviation;
- a legacy-workbook case whose R6 sentence (owner ruling R23) is not in the stored evidence.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_79C_PROMPT_DEVIATIONS_SIGNING.md — this file
  - src/services/validationDossierService.ts — Task 1 edits it
  - src/services/validationDossierBuild.ts — Task 1 edits it
  - src/types/validationDossier.ts — Task 1 edits it
  - src/services/__tests__/phase79aDossierStorage.test.ts :1-80 only — copy its Firebase fake (vi.mock at :14-50)
    into the new test file; do not import from it
  - src/pages/TemplateValidationPage.tsx — Task 3 edits it
  - src/services/__tests__/phase79bDossierScreen.test.tsx :20-60 and :410-480 only — the page-test harness to copy
  - src/modules/recorder/components/RecordSignOffModal.tsx — Task 3 uses it unchanged
  - firestore.rules :360-446 and firestore.indexes.json — Task 2 edits them
Do not survey anything else. This prompt is the map.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui. Work only in
C:\Users\seela\Desktop\LIMS-New on this PC. Never GitHub or a cloud copy. Do not commit; do not ask the owner to
commit. Then run the full test suite (npm test) and npx tsc --noEmit and record the counts (expected 287 / 5128,
0 failed; tsc exit 0).

## Task 1 — The gate: storage refusals (nothing else starts until this passes)
1a. R23: store the R6 sentence.
    - Move the constant `LEGACY_WORKBOOK_STATEMENT` (exact text, unchanged) to `validationDossierBuild.ts` and export
      it there.
    - The page keeps exporting the same name:
      `export { LEGACY_WORKBOOK_STATEMENT } from '../services/validationDossierBuild';` plus its own import. The 79B
      test imports it from the page.
    - Add `sourceStatement: string | null` to `DossierCaseEvidence`. The builder sets it to the constant when
      `source === 'legacy-workbook'` and to null otherwise.
    - `evidenceFields` writes it.
    - `documentToDossier` reads `c.sourceStatement ?? null`, because the live draft `..._v2` was stored without it.
1b. `setDeviations`: refuse, and write nothing, if any deviation's `text.trim()` is empty, or if two deviations share
    an `id`. Store `appliesTo` trimmed, with an empty string stored as null.
1c. `signDossier(dossierId, signature, uid, viewedUpdatedAt?: Date)`. The new parameter is OPTIONAL, because the 79A
    tests call it with three arguments. Inside the transaction, on the stored draft, refuse and write nothing when:
    - `viewedUpdatedAt` is given and `stored.updatedAt.getTime() !== viewedUpdatedAt.getTime()`. Message: the draft
      changed since you opened it; reload the page and check it again.
    - R22: a case has `passed === false` and no deviation has an `appliesTo` that contains that case's `caseId`. The
      message names each such case id.
    - R23: a case has `source === 'legacy-workbook'` and `sourceStatement` is null. Message: run the reference cases
      again before signing.
    - The existing "not a draft" and size refusals stay as they are.
1d. Add a pure helper `signatureDataRoom(dossier, uid)` in `validationDossierBuild.ts`. It returns the largest
    `signatureData` length (characters) whose signed document stays at or under `MAX_DOSSIER_DOCUMENT_BYTES`. Measure
    it with `documentBytes`, the same way `signDossier` measures. Use the helper on screen in Task 3.
1e. Tests: a new file `src/services/__tests__/phase79cDeviationsSigning.test.tsx`, with its own copy of the 79A
    Firebase fake. Test at least:
    - case no. 1 evidence carries the exact constant; a copy of the case with `source: 'hand-calculation'` carries
      null;
    - each refusal in 1b and 1c fires, names what it should and changes nothing in the store;
    - signing succeeds with the matching `viewedUpdatedAt`;
    - a failed case:
      - make it by changing one expected value in a copy of case no. 1, and show the run fails;
      - signing is refused with no deviation, and refused with a deviation for another case id;
      - signing succeeds with a deviation whose `appliesTo` contains the case id;
    - a stored draft whose `sourceStatement` field was removed is read as null and refused at signing;
    - `signDossier` accepts `signatureData` of exactly `signatureDataRoom` characters, and refuses one more.
    Run the full suite. Every existing test must pass unchanged (stop condition a).

## Task 2 — Rules and indexes (R26; the owner deploys, R18)
2a. In `firestore.rules` change ONLY the three admin comparisons in the dossier block (:391, :438, :441):
    - `.data.role == 'admin'` becomes `.data.get('role', '').lower() == 'admin'`.
    - Add one comment line in the block saying why: the app compares case-insensitively, AuthContext.tsx:107.
    - Nothing else in the file changes. Admin checks outside :360-446 stay exact; that is NOT this phase.
2b. In `firestore.indexes.json` add one fieldOverride, in the same shape as the existing three:
    collectionGroup `recorderTemplateValidations`, fieldPath `signature`, indexes [].
2c. Deploy nothing.

## Task 3 — The screen (TemplateValidationPage.tsx only)
Keep every 79B behaviour, text and button name. Add:
3a. Deviations, on a draft:
    - List each deviation (id, applies to or 'Whole dossier', text) with Edit and Remove.
    - An 'Add deviation' button. The form is a text area for the text and a one-line 'Applies to' field (empty = the
      whole dossier).
    - Next to the form, list the ids of the cases that did not pass, so the admin can copy one into 'Applies to'.
    - New ids are D1, D2, ...: one more than the highest number in use.
    - Changes are kept on screen until 'Save deviations' calls `setDeviations`; 'Discard changes' drops them.
    - On a signed dossier the list is read-only, or reads 'No deviations'.
3b. Signing, on a draft:
    - A 'Sign dossier' button opens `RecordSignOffModal` unchanged, with:
      - title `Sign Validation Dossier ${dossier.id}`;
      - signerName = `userName(currentUser.uid)`;
      - signerPosition = `currentUser.position`.
    - Above the button, state in plain words:
      - once signed, this dossier can never be changed or deleted;
      - the largest signature this dossier can hold, from `signatureDataRoom`, as characters and roughly kB of an
        uploaded image (characters x 3/4 / 1000).
    - Disable the button and show the reason when:
      - the user's Position is blank (the record page's exact message);
      - unsaved deviation changes exist;
      - a failed case has no deviation naming it (1c);
      - a legacy case has no stored statement ('Run again' first);
      - work is in progress.
    - On Confirm:
      - if `signatureData.length` > the room, show the size message and do not call the service;
      - otherwise call `signDossier(dossier.id, signature, currentUser.uid, dossier.updatedAt)`, then reload.
      - A service error is shown as a toast, the same way 79B shows errors.
3c. Signed view:
    - the signer name, the position (if any), the signed date (`when()`) and the signature image;
    - then the deviations;
    - the existing signed line stays word for word.
3d. Case section: show the stored `sourceStatement` when it is present, otherwise the constant (as now). Keep it
    exactly as it renders today for case no. 1.
3e. Change "Signing comes later." (:198) to say that signing is done on this page. Update the comment :32-36 to
    record R23.
3f. Add page tests to the new test file, using the 79B harness pattern:
    - each disabled reason;
    - the 'Add deviation' / 'Save deviations' flow calls `setDeviations` with the expected list;
    - Confirm calls `signDossier` with `dossier.updatedAt` as the 4th argument;
    - an over-size signature does not call the service;
    - the signed view shows the signer, the position and the deviations, with no edit control.

## Task 4 — Report
Write docs/PHASE_79C_RESULT.md containing:
  1. Pre-work output (full paths, node processes, branch, worktrees, status).
  2. Tests and tsc before and after (files / tests / failed; tsc exit code). Also tsc of the new test file if the
     main tsconfig does not cover __tests__ (as 79A §2 did).
  3. Every file created or changed, with line counts, sizes and md5; `git diff` of every existing file changed. The
     firestore.rules diff must show only the three lines and the comment.
  4. Task 1: each refusal message verbatim; the `signatureDataRoom` value for case no. 1 signed by a 30-character
     name with a 20-character position; the new main-document size of case no. 1 with a 100,000-character signature
     (79A gave 367,778 B).
  5. Task 2: the new rules lines and the new fieldOverride, verbatim.
  6. Each screen state and the test that covers it (no screenshots needed).
  7. The owner's hand-check list, copied from this prompt's "Done when", with anything you learned that changes it.
  8. What proved wrong in this prompt, and what is open for 79D / 80.

## Constraints
  - Touch ONLY:
    - src/types/validationDossier.ts
    - src/services/validationDossierBuild.ts
    - src/services/validationDossierService.ts
    - src/pages/TemplateValidationPage.tsx
    - firestore.rules (the three lines + one comment in :360-446)
    - firestore.indexes.json (one fieldOverride)
    - NEW src/services/__tests__/phase79cDeviationsSigning.test.tsx
    - NEW docs/PHASE_79C_RESULT.md
    Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies.
  - Do NOT edit RecordSignOffModal.tsx, SignatureCanvas.tsx, src/services/referenceCases/*, any
    __tests__/fixtures file, ADR-018, or any docs/ file other than your RESULT.
  - No corrections on screen: no startCorrection or saveCorrectionDraft call from the page (79D). No PDF (80). No
    collapsing or hiding of the 1116 lines (owner ruling R27: show them all).
  - Do NOT sign, write to, or delete anything in the live Firestore; do NOT deploy rules or indexes; do NOT commit.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
**A. From `docs/PHASE_79C_RESULT.md` (the owner, then the planner VERIFY):**
1. Section 1 shows branch `feature/trace-ui`, the dev-server path (or "no node process"), and nothing running from
   LIMS-New-Backup.
2. Section 2: tests after = 5128 + the new tests only, **0 failed**; tsc exit 0 before and after.
3. Section 3: no file outside the Constraints list; the rules diff is the three role lines plus one comment.
4. Section 4: every refusal is listed with its message, and each one has a passing test.

**B. Before deploying (after planner VERIFY):** open Firebase console → Firestore → Rules, copy the rules that are
live now, and paste them into the planner chat. The planner diffs them against the 79B baseline (md5
c1db899caae7724f87d11c78aea20f2f). Deploy only after the planner says it is clean.

**C. Deploy (owner, R18):**
1. Run `firebase deploy --only firestore:rules`.
2. Run `firebase deploy --only firestore:indexes`. If it asks to delete indexes that are not in the file, answer **No**.

**D. Hand check on the dev server as admin.** This writes to the live Firestore.

Steps 1-4 do NOT sign:
1. Open the Validation page of "Force ISO 7500-1 Rev.3" v2. The existing draft shows **Sign dossier** disabled with
   "run the reference cases again" (the draft was stored before R23).
2. **Run again** → still **1116 pass / 0 fail / 10 not checked**. Sign dossier is now enabled, or disabled only for
   a blank Position. If the Position is blank, fill it in under User Management first.
3. **Add deviation**, type a test text, **Discard changes** → nothing saved.
   - If you want to see a save: add one, **Save deviations**, reload, check it is listed, then **Remove** it and
     **Save deviations** again so the list is empty.
   - Write only the real deviations you want in the signed record (R25).
4. Open **Sign dossier**, check that your name and Position are shown and that the size limit is stated, then
   **Cancel**.

Step 5 is the real signing, only when you are ready (R25). It cannot be undone:
5. Sign. The page shows signed, with your name, Position, date, the signature and the R6 sentence. Every edit button
   is gone. In Firebase console the dossier shows `status: signed`.
6. If any step shows a "permission denied" error, or anything you did not expect, stop and bring the exact message to
   the planner. Do not sign around it.
