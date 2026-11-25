# Phase 80I2B RESULT: preparer texts and signature, the way in, leftover photos

Built 2026-11-20 on the owner's PC (Claude Opus 5.5). Nothing committed, deployed, signed or written to Firebase.
The worktree `.claude/worktrees/phase-75-email-code-login-5aad3b` was not touched.

**Two STOPs were hit and ruled by the owner in the session (2026-11-20, AskUserQuestion), then the phase was built:**

- **STOP 1 (Task 5a, the UNVERIFIED fact): it does not hold.** `template.version` is not always the highest stored
  version. `recorderTemplateService.deleteVersion` (`src/services/recorderTemplateService.ts:840-864`) deletes ONE
  version snapshot (the latest included) and leaves `template.version` as it is; the Builder's "Published Versions"
  panel calls it (`src/pages/RecorderTemplateBuilderPage.tsx:1043-1072`). So a template can say v3 with only v1-v2
  stored, or `version > 0` with no stored version at all. **Owner ruling: the list uses the highest STORED version**
  (`getAllVersions`, as `TemplateVerificationPage.tsx` picks it); a template with no stored version is not listed;
  `version > 0` only skips templates that were never published (no query for them).
- **STOP 2 (Task 4a, design): kept edits on a record locked meanwhile.** The page's test-data tables are fed by the
  edited sets. Keeping them after a refusal caused by another tab's Lock (owner check c) would show values that are
  not the locked ones as the record's test data. **Owner ruling: a separate "not saved" list.** Once the sets are
  locked, the tables show the stored (locked) values; the kept edits are listed apart under "These edits were not
  saved" (set, where, original -> typed, plus any typed value with its issue) with a Discard edits button.

## 1. Pre-work

```
git branch            -> * feature/trace-ui (also claude/phase-75-email-code-login-5aad3b, feature/analysis-module,
                           feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master,
                           recovery-before-20251128-113145, recovery/20251128-115142)
git rev-parse --short HEAD -> 4cf4cb4
git worktree list     -> C:/Users/seela/Desktop/LIMS-New                                                     4cf4cb4 [feature/trace-ui]
                         C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]
git status --short | Measure-Object -Line -> 195
node.exe processes    -> 21460 / 22152: "C:\Program Files\nodejs\node.exe" ...\npx-cli.js -y @modelcontextprotocol/server-pdf --stdio
                         12568 / 22980: node C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\@modelcontextprotocol\server-pdf\dist\index.js --stdio
netstat :5173         -> nothing listening
```

Working directory `C:\Users\seela\Desktop\LIMS-New`. No dev server ran (only the PDF MCP server's node processes);
nothing runs from LIMS-New-Backup. **195 status lines, not the expected 194:** the two entries newer than
`docs/completed/PHASE_80I2_CORRECTION_RESULT.md` (13:35:08) are `?? docs/PHASE_80D_STATUS.md` (15:55:43, already
untracked before) and `?? docs/PHASE_80I2B_PROMPT_PREPARER_SIGNING.md` (15:55:32), the prompt file itself, which did
not exist when the planner counted. Docs only; not treated as a STOP. After this phase: 202 lines (195 + 6 new
untracked src entries + this RESULT; `evidenceCleanup.ts` and `preparerModel.ts` sit in the already-untracked
`src/services/templateVerification/`).

## 2. Baseline (carried)

HEAD is 4cf4cb4 and the list of non-docs files changed since the previous RESULT is empty:

```
$since = 11/20/2026 13:35:08
git ls-files -m -o --exclude-standard -- . ":(exclude)docs" | Where-Object { ... -gt $since }   -> (no output)
```

So the suite was not run before the work. Baseline = `docs/completed/PHASE_80I2_CORRECTION_RESULT.md`: 309 test
files / 5610 tests, 0 failed; tsc exit 0.

## 3. Files

All files LF (0 CR bytes) before and after. Only `Layout.tsx` starts with a UTF-8 BOM (`ef bb bf`), kept.
"Removed / added" are the `diff` line counts against a copy taken before the first edit.

| File | Lines before -> after | Removed / added |
|---|---|---|
| `src/services/templateVerificationService.ts` | 1490 -> 1597 | 1 / 108 |
| `src/services/templateVerification/handEntryModel.ts` | 242 -> 246 | 4 / 8 |
| `src/pages/TemplateVerificationHandEntry.tsx` | 741 -> 747 | 4 / 10 |
| `src/pages/TemplateVerificationPage.tsx` | 744 -> 927 | 21 / 204 |
| `src/components/Layout.tsx` (BOM kept) | 423 -> 438 | 2 / 17 |
| `src/App.tsx` | 239 -> 252 | 0 / 13 |
| `src/services/__tests__/phase80i2HandEntryModel.test.ts` | 271 -> 271 | 1 / 1 (3c) |
| `src/pages/__tests__/phase80i2HandEntrySection.test.tsx` | 579 -> 580 | 1 / 2 (3c) |
| NEW `src/services/templateVerification/evidenceCleanup.ts` | 97 | |
| NEW `src/services/templateVerification/preparerModel.ts` | 149 | |
| NEW `src/pages/TemplateVerificationPreparer.tsx` | 271 | |
| NEW `src/pages/TemplateVerificationListPage.tsx` | 162 | |
| NEW `src/services/__tests__/phase80i2bEvidenceCleanup.test.ts` | 395 | |
| NEW `src/services/__tests__/phase80i2bPreparerModel.test.ts` | 256 | |
| NEW `src/pages/__tests__/phase80i2bPreparerSection.test.tsx` | 592 | |
| NEW `src/pages/__tests__/phase80i2bListAndMenu.test.tsx` | 245 | |
| NEW `docs/PHASE_80I2B_RESULT.md` | this file | |

What changed in each edited file:

- **Service:** `getMetadata` added to the `firebase/storage` import (:83, the 1 removed line); imports of
  `evidenceCleanup`; new `UnnamedEvidenceResult`, `evidenceEntryState`, `deleteUnnamedEvidence` after
  `deleteLeftoverEvidence`; `deleteUnnamedEvidence` in the service object. No existing function or sentence changed.
- **handEntryModel.ts:** `result` removed from `StepCardAggregate` and from `stepCard`; header and type comments.
- **TemplateVerificationHandEntry.tsx:** the one optional prop `onEntriesChange` and its `useEffect`; the aggregate
  line (Task 3b).
- **TemplateVerificationPage.tsx:** header comment (":11-12" and the BLIND paragraph); imports; `TEXT` entries and
  `unusedPhotosDone`; states `handEntries`, `leftover`; `load` returns what it loaded; `currentSets` is the stored
  sets once locked, `unsavedDiffs`, `keptEdits`; `run()` (generic result, no `discardEdits()` on a refusal, an
  optional `after`); `deleteDraft` (4d), `deleteLeftoverPhotos`, `deleteUnusedPhotos`; JSX: leftover box, Delete
  unused photos, kept-edits box, `issues` hidden from the tables once locked, `PreparerSection`; new `KeptEditsList`.
  The back link "← Recorder Templates" is unchanged.
- **Layout.tsx:** `import type { PermissionAction }`; `VerificationIcon`; `NavItem.anyPermission`; the new
  `SECONDARY_NAV` item before Settings; `visibleSecondary` condition (the 2 removed lines). The Edit tool trimmed
  one space of the Settings line once; I restored it (the final diff removes only the 2 `visibleSecondary` lines).
- **App.tsx:** the lazy `TemplateVerificationListPage` and the route `template-verification` right after the
  verification route, same Suspense pattern, under `ProtectedRoute` + `Layout`, not `AdminRoute`.

### 3.1 The two test diffs of 3c (both lines were exactly as quoted)

```
src/services/__tests__/phase80i2HandEntryModel.test.ts
187c187
<         expect(card.aggregates[i].result).toBe(shownValue(aggregate.value));
---
>         expect(Object.keys(card.aggregates[i]).sort()).toEqual(['column', 'functionName', 'label', 'shown']);

src/pages/__tests__/phase80i2HandEntrySection.test.tsx
277c277,278
<       expect(aggregates[i].textContent).toContain(`${aggregate.values.map((v) => shownValue(v)).join(', ')} → ${shownValue(aggregate.value)}`);
---
>       expect(aggregates[i].textContent).toContain(aggregate.values.map((v) => shownValue(v)).join(', '));
>       expect(aggregates[i].textContent).not.toContain('→');
```

## 4. The gate (Task 1): passed

**1a/1b `classifyEvidenceFiles`** (`evidenceCleanup.ts`): pure, rules in the prompt's order, each list sorted, inputs
not changed. One addition: a `timeCreated` that is not a valid date counts as recent (kept, never removed).
`npx vitest run src/services/__tests__/phase80i2bEvidenceCleanup.test.ts` -> the 21 gate tests of 1b pass
(the file has 30 with the 9 of 4b):

- i: 4 tests (age 0 s, 9 min 59 s, 10 min, 1 day): always `named`.
- ii: the 8 combinations (missing / evidence null / other sha256 -> recent below 10 min, remove from 10 min; same
  sha256 -> named at both ages); 6 unrecognised cases (another record id, directly under evidence/, lower-case
  sha256, `s0_1`, an entryId not in `entries`, a deeper path); the invalid-date case; sorting and no mutation.
- iii: 500 seeded files (mulberry32, seed 8022) over 20 entryIds and 6 SHA-256 values, ages from 1 minute in the
  future to 20 minutes old: **remove 176, named 46, recent 278, unrecognised 0.** Every `remove` file satisfies the
  storage.rules :138-141 condition recomputed by hand in the test; no `named` file does; every `recent` file is unnamed.

**1c `preparedSignatureRoom`** (`preparerModel.ts`): the record measured with `documentBytes` as `signPrepared`
measures it (service :1286), with the signature as `checkedSignature` stores it (signatureData '', signerName,
signedDate, the Position only when given, signedByUid) and a fixed `updatedAt` (24 characters of JSON, as
`signatureDataRoom`). Gate record per fixture: every field `draftDocument` fills, sets locked, the plan of
`planFromSets`, 10 set edits, both texts and a correction reason of 300 **Thai** characters (3 bytes each, the
worst case), correction 3, sample confirmed; signer name and Position 60 Thai characters each:

| Fixture | Record bytes (unsigned) | Signature room (characters) |
|---|---|---|
| Force ISO 7500-1 Rev.3 | 156 085 | **743 405** |
| Crosshead E2309 Rev.2 | 101 921 | **797 569** |
| Crosshead E2658 | 78 698 | **820 792** |

All >= 100 000. The test also proves the bound is exact: a drawing of `room` characters gives a signed record of at
most 900 000 bytes with `new Date()` as the service measures, one more character goes over.

## 5. The UNVERIFIED fact of 5a: what the code showed

- `publishTemplate` (`recorderTemplateService.ts:493-570`): one transaction writes version `template.version + 1`
  to both the version document (:537-543) and the template (:545-550). Consistent.
- `resetTemplateVersion` (:744-805): deletes every version document and sets `version: 0`. Consistent.
- `archiveTemplate` (:577-609) and `restoreTemplate` (:618-642): the counter is not touched. Consistent.
- **`deleteVersion` (:840-864): deletes ONE version document by id, "without touching the template's own counter"
  (its own comment, :816-817).** Called by `RecorderTemplateBuilderPage.tsx:1056` for any version no live record
  pins. After it deletes the latest version, `template.version` is higher than every stored version. The fact does not
  hold -> STOP 1 -> owner ruling (highest stored version).

## 6. What the screen writes

**Preparer section** (`TemplateVerificationPreparer.tsx`, region "Preparer", after the hand-entry section, under its
condition: draft, locked, sample confirmed, plan present):

- Boxes: "Calculator used" with "The calculator must display at least 10 digits."; "Platform Validation Report" with
  "The Platform Validation Report this verification relies on, e.g. its file name and date."; under each
  "\<n\> of 300 characters" (trimmed length) and "Unsaved" while the box differs from the stored value.
- Buttons: "Save calculator used", "Save Platform Validation Report", "Discard" (one per box), "Sign as preparer".
  A Save is disabled with its reason: the no-permission sentence, "Type the text first.", "The text is \<n\>
  characters, over the 300 allowed.", or "There is no unsaved change.".
- Toasts: "Calculator used saved.", "Platform Validation Report saved.", "Verification \<id\> signed by the preparer.".
  Working lines: "Saving the calculator used...", "Saving the Platform Validation Report...", "Signing...".
- A refusal: on the section (`preparer-refusal`) and in a 10 s toast; the typed texts stay.
- Modal: `RecordSignOffModal` unchanged, title "Sign verification \<id\> as preparer", signerName = `userName(uid)`
  trimmed, signerPosition = `currentUser.position` trimmed.
- Too large: "The signature is \<n\> characters, but this verification record can hold at most \<room\>. Draw it again,
  or upload a smaller image." (section + 10 s toast; the service is not called; the modal stays open).
- `signBlockers` sentences, in this order: "You are not signed in." / "You do not hold the permission
  'templateVerification.prepare'." / **"Only a draft whose sample is confirmed can be signed by the preparer."** (added,
  §8) / "Your Position is blank in User Management. Ask an admin to fill it in, then sign." / "The hand values are not
  loaded yet." / "\<n\> step(s) have no hand value yet; the next is step \<k\>." / "These number steps have no
  calculator photo: \<list\>." / "The calculator used is not filled in. Fill it in and save it, then sign." / "The
  Platform Validation Report is not filled in. Fill it in and save it, then sign." / "Save or discard the change to
  the calculator used first." / "Save or discard the change to the Platform Validation Report first." / "This is a
  correction without a reason." / "This verification record is too large to hold any signature." / "Wait for the
  current work to finish.".

**Hand-entry card (V76):** each aggregate shows "\<function\> of \<label\> (\<column\>)", then "Values: \<shown values\>"
and "Work out the result yourself." No arrow, no result.

**Page** (`TemplateVerificationPage.tsx`):

- "Delete unused photos" (open draft, locked and sample confirmed; disabled with the no-permission sentence without
  prepare), confirm "Delete the calculator photos that no hand value names? Nobody should be entering a hand value
  on this draft right now.", toast "\<d\> unused photo(s) deleted; \<n\> kept (named by a hand value); \<r\> kept (stored
  less than 10 minutes ago)." plus, when any, " Kept, not recognised as calculator photos of this draft: '\<path\>', ...".
- After a `deleteDraft` that threw and whose record is gone: region "Leftover calculator photos" with the thrown
  message and "Delete leftover photos"; toast "\<n\> leftover photo(s) deleted." and the box goes; a refusal keeps it.
- Kept edits once locked: region "These edits were not saved", "The test data is locked, so they cannot be saved.
  The tables show the locked values.", columns Set / Where / Original → typed, button "Discard edits".

**Service sentences** (`deleteUnnamedEvidence`, action "cannot have its unused calculator photos deleted"):
"Template verification '\<id\>' cannot have its unused calculator photos deleted: it does not exist; the photos of a
deleted draft are removed with deleteLeftoverEvidence. Nothing was written."; the status refusals of
`refuseUnlessStatus`; a listing or read error: "Template verification '\<id\>': \<what\> (\<reason\>). Nothing was
deleted."; failed deletes: "Template verification '\<id\>': \<d\> unused calculator photo(s) deleted, \<n\> kept (named
by a hand value), \<r\> kept (stored less than 10 minutes ago), but these could not be deleted: '\<path\>' (\<reason\>), ...".

**List page** (`/template-verification`, title "Template Verification", "The latest published version of each
Recorder Template and the status of its verification."): columns Template / Template status / Latest version /
Verification, button "Open"; statuses "No verification", "Draft", "Prepared", "Approved", with " (correction \<n\>)"
from correction 2; "Its versions could not be read: \<reason\>", "Its verification records could not be read:
\<reason\>"; empty: "No Recorder Template has a published version yet.".

**Side menu:** "Template Verification" (clipboard-with-tick icon, teal) before Settings, for `can` prepare or approve.

## 7. Final runs

```
npx vitest run --reporter=dot   -> Test Files 1 failed | 312 passed (313); Tests 1 failed | 5732 passed (5733); exit 1
  failing: src/services/__tests__/phase79dCorrections.test.tsx:649 (79D 3c, "Correct this validation record")
  alone:   npx vitest run src/services/__tests__/phase79dCorrections.test.tsx -> 1 passed (1), 25 passed (25), exit 0
npx tsc --noEmit                -> exit 0
npm run build                   -> "built in 26.71s", exit 0 (the usual >500 kB chunk warning)
```

The 79D 3c failure is the known one that fails in every full run and passes alone (recorded since 80F). Not changed.
New: 4 files, 123 tests (30 + 67 + 15 + 11): 309 -> 313 files, 5610 -> 5733 tests.

## 8. Deviations from the prompt, and planner errors found

Planner errors:

1. **5a's UNVERIFIED fact is false** (§5) -> STOP 1 -> ruled.
2. **4a as written would mis-show a locked record** -> STOP 2 -> ruled (§ top).
3. **194 status lines** were counted before the prompt file existed (§1).
4. **"rendering the page as phase80i2HandEntrySection.test.tsx does"**: that file renders the section, not the page.
   The new page tests render `TemplateVerificationPage` in a MemoryRouter as `phase80i1TemplateVerificationPage.test.tsx`
   does, with the service mocked by `importOriginal` as the section test does.
5. **The 80I1 page test mocks `templateVerificationService` without `importOriginal`** (its :76), so any service
   constant read while rendering breaks it (2 of its tests failed when the preparer section read
   `MAX_VERIFICATION_TEXT_LENGTH`). The screen limit is now `PREPARER_TEXT_MAX_LENGTH = 300` in `preparerModel.ts`; a
   test in `phase80i2bPreparerSection.test.tsx` asserts it equals the service's `MAX_VERIFICATION_TEXT_LENGTH`. The
   80I1 test file is unchanged and passes (20/20).

Choices and additions (each makes the prompt's rule stricter, never looser):

6. **`deleteUnnamedEvidence` reads the entry once more right before each delete** and keeps the photo if the entry now
   names it (or cannot be read). Reason: storage.rules :142 lets an Admin delete ANY photo, the named ones included,
   so for an Admin the server does not protect a photo whose entry was written after the first read. The 10-minute
   window still applies first. Counted in `named` (or `unrecognised` for an unreadable entry).
7. **Entry folders read:** only folder names matching `^s[1-9][0-9]*_[1-9][0-9]*$` are read (`getDoc` of any other
   name, e.g. a reserved `__x__` id, could throw); their files are `unrecognised` anyway. An entry that exists but
   cannot be read (`documentToEntry` throws) is left out of the map, so its photos are kept as `unrecognised`.
8. **A listing, metadata or entry read error** is thrown before anything is deleted ("... Nothing was deleted.").
9. **signBlockers has one sentence the prompt did not list**: "Only a draft whose sample is confirmed can be signed by
   the preparer." (status not draft, no plan, or sample not confirmed), so that an empty list really means
   `signPrepared` passes (it refuses those too). The section is only shown for such a draft, so on screen it never
   appears. The room sentence needs a uid, as `TemplateValidationPage.tsx:301` does.
10. **The 1c gate record** uses Thai letters for the 300-character texts and a correction 3 with a 300-character reason
    (the largest the record can be; the prompt did not say which characters).
11. **RecordSignOffModal is stubbed in the page test** (a canvas cannot be drawn in jsdom); its file is unchanged.
12. **The clock:** the 10-minute check compares the browser's clock with Storage's `timeCreated`. A browser clock more
    than 10 minutes fast could see a photo uploaded seconds ago as old. The re-read (6) keeps it once its entry is
    written; a photo whose submission is still between upload and entry write could be deleted in that case, and
    that submission then names a missing photo. For the planner to judge; a server-time check is not available here.
13. `run()` now takes `done` as a string or a function of the result, and an optional `after` (4c needs the counts,
    4d the reloaded records). `load` returns what it loaded.

## 9. What 80I3 needs

- **Approval** (`approve`), **CP confirmation** (`confirmFormula`) and viewing a prepared record: no screen yet. A
  prepared record now shows only "Prepared by: \<name\>, \<date\>" (`SignedRecord`).
- **Roles:** the Technician's role must hold `templateVerification.prepare` (and the approver's
  `templateVerification.approve`) for the menu item and the buttons; Settings > Roles, not code.
- **The storage.rules draft case (:138-141) is still not exercised live** (the owner check expects no stray photo).
  For an Admin the rule allows every delete (:142), so the classifier and the re-read are the only guard there.
- The kept-edits list (STOP 2 ruling) is on the page; the owner check c will show it.
- The V4 report's "filled by the system" line for the Platform Validation Report (V78) is for 80J.

## 10. Files read beyond the list, and why

- `recorderTemplateService.ts` :290-310 (getAllTemplates), :486-645 (publish, archive, restore), :740-900 (reset,
  deleteVersion, getAllVersions): to check the UNVERIFIED fact, as 5a requires.
- `RecorderTemplateBuilderPage.tsx` :1035-1079: whether `deleteVersion` is reachable from a screen (it is).
- `firestore.rules` :315-358: that a non-admin may read `recorderTemplates` and `recorderTemplateVersions` (the list
  page's reads); both `allow read: if request.auth != null`.
- Service :196-400 (`toDate`, `documentToVerification`, `documentToEntry`, `documentToEvidence`, `getVerification`):
  the new function reads the record and entries with them; the fakes had to store what they accept.
- `verificationRecord.ts` :175-224 and :288-300 (`DraftContent`, `SetDifference`, `diffSets`): the kept-edits list.
- `phase80hVerificationRecord.test.ts` :260-310: how 80H built the 10-set-edit record it measured (1c copies it).
- `phase80i1TemplateVerificationPage.test.tsx` :1-300 and :595-648: the page render pattern, the refusal test (it does
  not assert dropped edits) and the prepared-record / no-version button assertions.
- `validationDossierBuild.ts` :40-70 (documentBytes), `PermissionContext.tsx` (whole, 99 lines), `Layout.tsx` (whole),
  `App.tsx` :30-140, `verificationEvidence.ts` (whole), `types/templateVerification.ts` (whole): the named ranges'
  surroundings.
- `docs/PHASE_80D_STATUS.md` :207-247 and `docs/completed/PHASE_80I2_RESULT.md` :403-445 as the prompt names.
