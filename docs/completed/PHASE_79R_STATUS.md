# Template validation series status — Phase 79R CLOSED 2026-11-12; next: 79D (corrections)

Series: build the Tier 2 part of ADR-018 (Reference Cases -> Validation Dossier -> Verification Report PDF), so that a
Recorder Template version has retained evidence for ISO/IEC 17025:2017 clauses 7.11.2 and 7.11.6.
Opened from a planning chat on 2026-11-11. This file was `PHASE_78_STATUS.md`, then `PHASE_79_STATUS.md`, then
`PHASE_79B_STATUS.md`, then `PHASE_79C_STATUS.md`; renamed after each phase closed.
79A, 79B, 79C and 79R prompts and RESULTs are in `docs/completed/` (79C and 79R moved by the planner, 2026-11-12).
**Next step:** owner runs `docs/PHASE_79D_PROMPT_CORRECTIONS.md` (Claude Opus 5.5, High); planner VERIFY in the chat that wrote it.
79C indexes deploy (the `signature` exemption): confirmed done by the owner, 2026-11-12.

**Planner: read `docs/reference/PROJECT_INSTRUCTION.md` first and follow it exactly.** Then the CLAUDE.md pre-work
checklist. Governing documents: `docs/adr/ADR-018-recorder-template-validation.md` (D2 trace, D5, D6, D7, D8, D11
storage and immutability, D12), `docs/reference/VALIDATION_EXECUTION_PLAN.md`, `docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md`,
`docs/reference/DATA_MGMT_MODULE_GLOSSARY.md` section Validation (:211-261; NOT :211-249).
Phase 78 files: `docs/completed/PHASE_78_PROMPT_REFERENCE_CASE_COMPARISON.md`, `docs/completed/PHASE_78_RESULT.md`
(section 8 = the exported types Phase 79 stores), `docs/completed/PHASE_78_WORKBOOK_VALUES.md`.

| Phase | Work | State |
|---|---|---|
| 78 | Reference Case + comparison engine. Pure code: no screen, no Firestore. | **CLOSED 2026-11-11** — owner closed after planner VERIFY |
| 79A | Dossier storage, no screen: case no. 1 in app code, one-line-per-formula trace, builder, service, rules, ADR-018 D11 note. | **CLOSED 2026-11-11** — owner closed after planner VERIFY. Rules NOT deployed. |
| 79B | The screen, no signing (R17): from the Recorder Templates list, run case no. 1 on the latest published version, save / replace / delete the draft, view results / not checked / trace; rules R19 + index exemptions ready; owner deploys and checks by hand. | **CLOSED 2026-11-11** — planner VERIFY passed; live run 1116 / 0 / 10; rules + indexes deployed by the owner, retroactive rules diff clean |
| 79C | Deviations and signing on screen (R21-R26): R6 statement stored, failed case needs a deviation, what you see is what you sign, signature size on screen, role case in the dossier rules, `signature` index exemption. | **CLOSED 2026-11-12** — planner VERIFY passed; rules deployed (live = repo); Force v2 dossier SIGNED by the owner |
| 79R | R28 rename: "Dossier" -> "Template Validation Record" on screen and in ADR-018, QMS procedure, glossary (R30-R33). | **CLOSED 2026-11-12** — planner VERIFY passed; owner deployed hosting and confirmed all Done-when checks |
| 79D | Corrections of a signed validation record on screen (R35-R40): no reset with a signed record, newest signed only + one open draft, reason, copied deviations, unsaved-change warning. | **Prompt written 2026-11-12** — `docs/PHASE_79D_PROMPT_CORRECTIONS.md` |
| 80 | Verification Report as PDF (the output the owner asked for). First INTERROGATE questions: how the PDF stays short (R27); Thai + English (R29). | Outlined only |
| 81 | Impact class of a template change + "revalidation due" badge (ADR-018 D8, D10). | Outlined only |
| later | Record -> certificate PDF transfer check (ADR-018 D4). | Separate phase (R5) |

Numbers 80 and later are provisional.

## Owner rulings (2026-11-11)
- **R1** Approach: the in-app Validation Dossier of ADR-018. Not chosen: an independent recalculation outside the app;
  a per-record trace report.
- **R2** Force (ISO 7500-1) template first.
- **R3** The report is per template version only, not per Record.
- **R4** ADR-018 D7 (the dossier gates nothing) and D12 (one admin may author, validate and sign) stay.
- **R5** The Record -> certificate PDF transfer check is its own phase.
- **R6** Reference Case no. 1 for Force = the Phase 49I data (source `legacy-workbook`). The owner will NOT make a
  hand-calculation case. Consequence (ADR-018 D6): the evidence shows only that the app reproduces the fixed Excel
  `docs/reference/FORCE_RECORD_FINAL.xlsm`. The report must say so in writing.
- **R7** Printed text is checked, character for character, for the two certificate tables (12 columns x 10 points x 2
  directions = 240 strings, read from the workbook's Report sheet) and all 32 report text blocks x 2 directions (64).
- **R8** The 12 UncBudget columns added in Rev.3 are checked too (240 values from the workbook's UncBudget sheet).
  Reference Case no. 1 = the Phase 49I data + `docs/completed/PHASE_78_WORKBOOK_VALUES.md` (same workbook, same job).
- **R9** Phase 78 SCOPE adjusted (new files only, incl. the two data fixtures), and the known limit accepted: the engine
  repeats Commit's call sequence, because `evaluateDirectionsForCommit` is not exported and no existing file was edited.
- Not a ruling (planner fact): where LIMS deliberately differs from the workbook, the expected value is LIMS's own, by
  an earlier owner decision, and carries a `deviation` note. (The Phase 78 prompt wrongly called this R9.)

## Owner rulings for Phase 79 (2026-11-11, planner INTERROGATE in the chat "เริ่มเฟส 79")
- **R10** Phase 79 is split: 79A = storage, no screen; 79B = the screen and signing on screen.
- **R11** Dossier id: first dossier `${templateId}_v${version}` (ADR-018 D11); a correction of a signed dossier is a new
  dossier `${templateId}_v${version}_c${n}` (n = 2, 3, ...) with `supersedes` = the signed one. Resolves a conflict
  inside ADR-018 D11 (one id per version vs. "a correction produces a new dossier"). 79A appends an amendment note.
- **R12** Reference Case no. 1 becomes a built-in case in application code (not Firestore data).
- **R13** The Force template published today is named "Force ISO 7500-1 Rev.3". Its version number is NOT yet known
  to the planner; 79B needs it. **Resolved 2026-11-11: version 2** (owner; first said v3, corrected to v2 in the same chat).
- **R14** Signing uses the same signature capture as record sign-off (`DigitalSignature`, signer position frozen).
- **R15** Draft (admin may change or delete) -> signed (no update, no delete). The dossier keeps a copy of the
  snapshot it validated (because `resetTemplateVersion` deletes versions and the next publish re-creates `_v1`).
  Write admin only; read any signed-in user.
- **R16** Trace stored "one line per formula" (ADR-018 D3), one document per case per direction in a `traces`
  subcollection; documents over 900,000 bytes are refused.

## Owner rulings for 79D (2026-11-12, planner INTERROGATE in the chat "เริ่ม 79D")
- **R35** No reset of a template that has a signed validation record (any version). Such a template is never reset
  again; a change is a new published version. (79A RESULT §8.2 item 7.)
- **R36** Only the newest signed record of a version is corrected, and only while no correction draft of that version
  is open: one line `_v2` -> `_c2` -> `_c3`. (Item 8.)
- **R37** A correction needs a written reason before it starts; editable while draft, frozen when signed, shown on
  screen, printed in the Phase 80 PDF.
- **R38** A correction draft starts with a copy of the corrected record's deviations.
- **R39** Warn before Run again / Delete draft throws away unsaved changes (79C RESULT §8 item 7).
- **R40** Owner approves changing only the three 79A tests that call `startCorrection` (:820, :854, :864); :854 now
  expects the R36 refusal.
- Planner decisions: rules not changed (R36/R37 enforced in the service and on screen, as R22; ADR-018 D7); the reset
  check is an optional injected 4th parameter (no circular import, existing reset tests unchanged);
  `correctionReason` optional in the type (existing test literals compile). Not in 79D: opening an older record on
  screen, deleting a single validated version, 79C RESULT §8 items 10-12.

## Phase 79R — closed 2026-11-12 (planner VERIFY passed; owner hand check passed)
RESULT: `docs/completed/PHASE_79R_RESULT.md`. Tests 288 / 5157 before and after, 0 failed; tsc exit 0 (as reported, not re-run).
Planner checks against the owner's PC:
- Lines and bytes of all 12 changed files = RESULT section 7. Files newer than the prompt across the project
  (node_modules, .git, test-results, LIMS-New-Backup, .claude excluded): only those 12, the RESULT and this file.
- `firestore.rules` md5 d1f8ce8961f0cb3d5c877ef26fa271ab = the live rules after 79C; rules and indexes not touched.
- No visible "dossier" left in the 6 named src files; the R31 "Dossier No." lines are unchanged; no `.skip` / `.only`
  in the three 79 test files; ADR-018 note at :234-236; the 3 documents hold no "dossier" outside the code path :231 and the note.
- Prompt error (found by Claude Code): `validationDossierService.ts:331` was missing from the planner's list; changed.
- Left as is (harmless): 79C test :968 still feeds the old wording to its mock service (test data).
- Owner (2026-11-12): hosting deployed; heading, no "dossier" on the page, signed v2 = 1116 / 0 / 10, customer
  "Dossier No." still shown — all passed.
- **R34** (owner, 2026-11-12): "Dossier No." is the manufacturer's own number for its instrument register, kept only
  to search the manufacturer's website for cases and spare parts. It is minor in LIMS and has nothing to do with
  validation: never mix it with the validation record or any other feature in future work.

## Owner rulings for 79R (2026-11-12, planner INTERROGATE in the chat for the R28 rename)
- **R30** Titles and headings say "Template Validation Record"; running text says "validation record". Never "Record"
  alone (it means the calibration record).
- **R31** The customer instrument field "Dossier No." is a different thing and is not changed.
- **R32** Owner approves changing only the expected text in the existing 79A / 79B / 79C tests to the new words.
- **R33** Documents changed: ADR-018, QMS procedure, glossary. `VALIDATION_EXECUTION_PLAN.md` is not changed.
- Planner decisions: the phase is named 79R (79D stays the corrections phase); code names, file names, the
  collection, ids, stored data, code comments and test names keep "dossier".

## Phase 79C — closed 2026-11-12 (planner VERIFY passed)
RESULT: `docs/completed/PHASE_79C_RESULT.md`. One stop ruled by the owner during EXECUTE: **Option A**
(`signatureDataRoom(dossier, uid, signature)`: the room depends on the signer name and Position).
Tests 287 / 5129 -> 288 / 5157 (+28, all in `phase79cDeviationsSigning.test.tsx`), 0 failed; tsc exit 0.
The first full run after Task 3 had 2 failures in `phase77WorkEntryPage.test.tsx` (untouched); it passed alone 3x and
the next full run passed: planner reading = timing flake under load (not proven). Hosting predeploy runs `npm test`:
if it fails there, run it again.

Planner VERIFY (2026-11-12), against the repo on the owner's PC:
- Only the 7 named files are newer than the prompt (find over the project, node_modules / .git / test-results
  excluded); lines, bytes and md5 of all 7 equal the RESULT §3 table.
- `firestore.rules`: undoing the 3 role lines and the 1 comment gives md5 c1db899caae7724f87d11c78aea20f2f (the
  baseline) exactly. `firestore.indexes.json`: removing the one `signature` override gives 241961b0... exactly.
- Live rules (pasted by the owner after his deploy, 2026-11-12): CR removed, md5 d1f8ce8961f0cb3d5c877ef26fa271ab =
  the repo file. Step B (paste BEFORE deploy) was skipped again; the live file equals baseline + the 79C lines only.
  The ruleset live just before this deploy was not seen; nothing records a deploy between 79B and 79C.
- Indexes deploy: not confirmed by the owner.
- NOT re-run by the planner: vitest, tsc (Windows node_modules); page code read only through the RESULT diff.
- Owner hand check D: all steps passed; dossier `QEib8ZCJMfvIcreCVYNJ_v2` is SIGNED (2026-11-12), no delete or
  cancel button shown.
- Planner errors in the 79C prompt (caught by Claude Code, none changed a result): baseline 5128 (is 5129, 79B RESULT
  §10); `signatureDataRoom(dossier, uid)` cannot know the room; the second Delete draft block is :255-261; the 79A
  fake lacks `auth` / `deleteField`.

### Owner rulings after 79C (2026-11-12)
- **R28** "Dossier" is renamed **"Validation Record"**: on screen and in the QMS documents (ADR-018, QMS procedure,
  glossary). Stored data and ids do not change. To INTERROGATE in a new chat. Planner note for that round: "Record"
  already means the calibration record in this app (records collection, Record sign-off); check the wording with the
  owner so an assessor cannot confuse the two.
- **R29** The Verification Report (Phase 80) is in two languages, Thai and English, for an assessor who does not read
  English well.

### Open from 79C (RESULT §8)
- Unsaved deviation changes are dropped without warning by Run again / Delete draft (item 7): offered for 79D.
- Upload limit shown only after Confirm; the modal would need a change (item 11). Deviation text stored untrimmed
  (item 12). Admin checks outside the dossier block still compare the role exactly (item 10).
- The shared `fakeFirestore.ts` `serverTimestamp()` moves on every read: tests comparing a stored `updatedAt` must
  freeze Date (item 5).

## Owner rulings for Phase 79C (2026-11-11, planner INTERROGATE in the chat "เริ่มเฟส 79 ในแชทนี้")
- **R21** The old 79C is split: 79C = deviations and signing on screen; 79D = corrections (79A RESULT §8.2 items 7, 8).
- **R22** A dossier with a case that did not pass may be signed only if at least one deviation names that case
  (planner rule: its "applies to" text contains the case id). Enforced in the service and on screen; not in the
  rules (they cannot loop over the cases), in line with ADR-018 D7.
- **R23** The R6 sentence is stored in the dossier (and later printed in Phase 80), wording unchanged:
  "This case comes from a legacy workbook. It shows only that the application reproduces that workbook; it does not
  show that the workbook is right (ADR-018 D6, owner ruling R6)." Stored as a new per-case field; `referenceCases/*`
  and the Phase 78 fixture are not touched.
- **R24** A deviation is free text plus a free-text "applies to" (empty = the whole dossier), as 79A stores it.
- **R25** The live signing of the Force v2 dossier is the real one and is done only when the owner is ready. A signed
  dossier can never be changed or deleted (no test deviations on the live draft before signing).
- **R26** Fix the role case in the dossier rules block only (accept `Admin` as the app does); owner redeploys rules.
- **R27** The screen keeps showing all 1116 lines. The owner wants the Phase 80 PDF not to be too long: the first
  Phase 80 question is how (e.g. summary + failed lines + deviations, full lines as an appendix or not at all).
- Planner decisions (technical, from R14 and Phase 50E): signing reuses `RecordSignOffModal` unchanged; a blank
  Position refuses signing, as on the record page; `signDossier` refuses a draft changed since it was viewed.
- Planner baseline before 79C (2026-11-11, owner's PC): `firestore.rules` 1234 lines, md5
  c1db899caae7724f87d11c78aea20f2f (= the rules live since the 79B deploy, per the 79B retroactive check);
  `firestore.indexes.json` md5 241961b0452ed573d8e9975dc2bf00f3.

## Owner rulings for Phase 79B (2026-11-11, planner INTERROGATE in the chat "เริ่ม 79B ในแชทนี้")
- 79A closed by the owner (he moves its prompt and RESULT to `docs/completed/` himself).
- **R17** The old 79B is split: 79B = run case, save / replace / delete draft, view results / not checked / trace, rules
  and index file ready; 79C = deviations, signing, corrections and the decisions in 79A RESULT §8.2 items 7-10.
- **R18** The owner deploys the Firestore rules and indexes himself; Claude Code deploys nothing. Before deploying, the
  owner pastes the live rules from the Firebase console into the planner chat for a diff against the repo file.
- **R19** Before the first deploy, the dossier rules also require `createdBy` (create) and `updatedBy` (create, update)
  to equal `request.auth.uid` (79A RESULT §8.2 item 12).
- **R20** The screen runs cases on the template's latest published version only.
- Planner facts found during INTERROGATE: `CalculationTraceModal.tsx:99` would throw on a stored trace leaf (computed,
  no `inputs`), so 79B gets its own viewer; `phase77WorkEntryPage.test.tsx:126` imports the real `App` without mocking
  `services/firebase`, so the new route is lazy-loaded; `firebase.ts` connects to no emulator, so the hand check writes
  to the live Firestore; catch-all deny `firestore.rules:1225-1226` blocks dossier writes until the block is deployed.
- Unknown until the owner's hand check: whether the live v2 snapshot's name is exactly "Force ISO 7500-1 Rev.3", and
  whether the live v2 computes exactly like the fixture case no. 1 was proven on.

## Planner measurement (2026-11-11, before writing the 79A prompt)
On a copy of the 33 source files in `runReferenceCase` / `traceRecord`'s import tree, outside the repo (Linux VM,
Node 22, esbuild; the repo was not touched), case no. 1 on `FORCE_REV3_TEMPLATE` (version 0):
- `runReferenceCase`: 1116 lines, all pass, 10 not checked (same as Phase 78). JSON sizes: case 45,427 B; run
  159,257 B; template 23,189 B. The case survives a JSON round trip deep-equal; 22 non-ASCII characters.
- `traceRecord` per direction, fully expanded: 9,168,162 B for both directions (one row up to 343,960 B; `LLV` alone
  581,539 B). Cut to one line per formula (computed inputs labelled with a formula-column key or `SUMMARY_<id>`
  reduced to leaves): Tension rows 408,044 B + summary 8,034 B; Compression similar. Measured without `names` and
  `formatDisplay`; 79A re-measures with them.
- ~~About 41 KB per row per direction in the cut form: a direction with more than about 22 rows would pass 900,000 B.~~
  **WRONG (planner error, found by 79A RESULT §8.1 item 3):** the estimate left out the `ref` field, `names` and
  `formatDisplay`. The stored trace document is 51,481 B per row (Tension): a direction of 18 or more rows is refused;
  the most is 17. Force has 10.

## Phase 79B — closed 2026-11-11 (planner VERIFY passed)
RESULT: `docs/completed/PHASE_79B_RESULT.md`. Two stops ruled by the owner during EXECUTE: **Option C** (the stored `sourceNote`
does not carry the R6 statement, so the page shows the constant `LEGACY_WORKBOOK_STATEMENT`,
`TemplateValidationPage.tsx:37-39`); **Option A** (`traceFor` gives null for lines on an entered column, e.g. `M_PT`).
Tests 286 / 5088 -> 287 / 5128, 0 failed; tsc exit 0. After RESULT §10 (names instead of uids in the header) only 57
tests were re-run (41 + phase59 6 + phase77 10) and tsc; the full suite was not (hosting predeploy runs `npm test`).

Planner VERIFY (2026-11-11), against the repo on the owner's PC:
- HEAD 4cf4cb4, `feature/trace-ui`, 2 worktrees (phase-75 untouched); `git status` 92 entries as the RESULT.
- New: `dossierView.ts` 140 lines, `DossierTraceViewer.tsx` 286, `TemplateValidationPage.tsx` 537 (after §10),
  `phase79bDossierScreen.test.tsx` 762 (after §10). `src/utils/flashMessage.ts` is untracked but dated 2026-11-10:
  not 79B. `git diff --numstat`: App.tsx 20/0 (the 79B lazy route + the earlier Phase 77 lines), list page 9/0,
  firestore.rules 86/0 (one hunk, the dossier block), firestore.indexes.json 17/1.
- `firestore.rules:360-444` md5 9481069457c3444d3607d67f2e8c9b23 = the block in RESULT §5.
- No 79A file modified after the 79B prompt was written (mtimes); record screen files have no diff; no production
  import from `__tests__`; no signing / deviation / correction call and no form element in the new screen files.
- NOT re-run by the planner: vitest, tsc (Windows node_modules).
- Owner live run (hand check D): draft `QEib8ZCJMfvIcreCVYNJ_v2`, **1116 pass / 0 fail / 10 not checked**; all D steps
  passed (owner). So the live v2 snapshot computes like the fixture and its name matches the built-in case.
- **Deviation from the prompt:** rules and indexes were deployed (owner, 2026-11-11 16:50) without step B. Retroactive
  check the same day: the owner gave the ruleset that was live before that deploy (console history, "Nov 5, 2026
  11:22 AM"). With CR removed and the missing final newline added, its md5 693705291d6751bcee2a15a9381dd97f equals
  `git show HEAD:firestore.rules` (1148 lines), and the working `firestore.rules` minus lines 360-445 (the dossier block
  and its blank line) is identical to HEAD (`diff`, no output). So the deploy added the dossier block and changed
  nothing else that was live. **79B closed on this check** (the criterion recorded before it: identical -> close).
- Planner errors in the 79B prompt, all caught by Claude Code, none changed code or a result: "the full sourceNote
  (R6: it states ...)" was never read and is wrong; "traceFor returns a node for every 'column' line" is wrong for
  entered columns; `window.confirm` is at `RecorderTemplatesListPage.tsx:122`, not :124.

### Carried to 79C (from 79B RESULT §9.2)
- R6 in the signed record: store the statement (in `sourceNote`, touching `referenceCases/*` and the Phase 78 fixture,
  or a new dossier field), or keep it screen text only? And the owner's wording (today Claude Code's example).
- Role case: dossier rules compare `role == 'admin'` exactly (`firestore.rules:387-390`); the app lower-cases it
  (`AuthContext.tsx:107`). A user stored as `Admin` sees the page and is refused on save (same as Phase 50G3).
- A field exemption for `signature` (data URL up to 632,222 characters) next to the three made in 79B.
- 79A RESULT §8.2 items 6-10 (signature size on screen; reset reuses version ids; correction forks; what you see is what
  you sign, the page already holds `updatedAt`; signing a failed case).
- The page lists all 1116 lines; consider collapsing directions or showing failed lines first.

## Phase 79A — closed 2026-11-11 (planner VERIFY passed)
RESULT: `docs/completed/PHASE_79A_RESULT.md` (Claude Opus 5.5, maximum). Outcome as reported: case no. 1 through
`buildDossierEvidence` = 1116 pass / 0 fail / 10 not checked, worst 8.928331263018902e-11 (C, row 8, M_U), as Phase 78;
tests 285 / 5040 -> 286 / 5088 (+48, all in `phase79aDossierStorage.test.ts`), 0 failed; tsc exit 0 before and after;
largest document 520,280 B (trace, Tension); main dossier 367,778 B with a 100,000-character signature.

Planner VERIFY (2026-11-11), against the repo from the Cowork mount:
- Pre-work: branch `feature/trace-ui` at 4cf4cb4; dev server PID 36060 serves `C:\Users\seela\Desktop\LIMS-New`
  (proved by fetching a main-folder-only module through port 5173); nothing from LIMS-New-Backup; worktree untouched.
- Scope: the 8 new files and the 7 changed files have the RESULT's line counts and sizes; `git diff --numstat` of the
  tracked ones = ADR-018 23/0, glossary 4/0, firestore.rules 81/0 (one insertion at :360), forceIso7500Excel.ts 1/1;
  the other tracked diffs are the pre-existing 19+2. No other new untracked file.
- Tests: `phase78ReferenceCaseComparison.test.ts` still 26,262 B / 553 lines (as Phase 78 RESULT §3); no `.skip` /
  `.only` in the new test file. Production imports from `__tests__`: 0. Case file bytes above 0x7F: 0.
- The rules block at `firestore.rules:360-439` is byte-identical to RESULT §7 (md5 1f23cee3...). Logic read and
  matches the prompt's 5a.
- Independent re-run by the planner (own script, Linux VM, esbuild, outside the repo; NOT the 79A tests): app case
  deep-equals the fixture; the empty-rows refusal fires; `buildDossierEvidence` on `{...FORCE_REV3_TEMPLATE, version: 3}`
  gives 1116 / 0 fail / 10 not checked, version 3, the same worst value; stored case and snapshot JSON equal their
  sources; sizes identical to the RESULT; each direction's stored trace compared with a freshly built full trace:
  447 cut references, 0 whose value differs from the entry it names, 0 value / expression / structure differences
  (the only differences are `displayValue`, because the planner's comparison trace had no `formatDisplay`).
- NOT re-run by the planner: vitest, tsc (Windows node_modules); the Task 4 service tests; the rules (no tool).
- Planner errors in the 79A prompt / this file, all reported by Claude Code, none changed code or a result:
  "Refusals :176-259" (they are :191-260); the 41 KB / 22-row estimate (above); "Task 1 measures them" (the size
  gate had been moved to 3d); `firestore.rules:322-341` cited for a fact that is right while that comment is outdated.

### Carried to 79B (from 79A RESULT §8.2; owner decisions marked *)
- Deploy the rules after hand checks with the owner; one real multi-document write (document-access calls per
  transaction, request size, index behaviour of the large JSON text fields; consider index exemptions in
  `firestore.indexes.json`).
- * A signed `_v1` dossier and a template reset: `startCorrection` would build `_v1_c2` from the NEW `_v1`.
  Options: refuse a correction whose snapshot differs; refuse a reset while a signed dossier exists; other ids.
- * Correction forks (`_v3` corrected again after `_c2`, `_c3` gives `_c4`): only the latest signed one correctable?
- * "What you see is what you sign": refuse signing if the draft changed since it was viewed (`updatedAt`).
- * Signing a dossier whose case failed: allowed today; require a deviation per failing case?
- Uploaded signature images over about 474 kB are refused at signing; the screen must say so first.
- Reference-standard trace nodes carry `standard: null`; the screen shows the case's standards from `referenceCaseJson`.
- Rules do not check `createdBy` / `updatedBy` against the caller.
- The published Force Rev.3 version number (R13) is still unknown. `BUILT_IN_REFERENCE_CASES` matches by template name.
- Stale comment paths left: `forceIso7500WorkbookPrinted.ts:8, :11`, `referenceCaseComparison.ts:197`; outdated
  comment `firestore.rules:322-341`.

## Phase 78 — closed 2026-11-11
Built (5 new files, nothing else changed): `src/services/referenceCaseComparison.ts` (`runReferenceCase`, the types),
`src/services/__tests__/fixtures/forceIso7500WorkbookPrinted.ts` (`FORCE_WORKBOOK_78`),
`src/services/__tests__/fixtures/forceIso7500Rev3ReferenceCase.ts` (`FORCE_REV3_REFERENCE_CASE_1`),
`src/services/__tests__/phase78ReferenceCaseComparison.test.ts` (27 tests), `docs/completed/PHASE_78_RESULT.md`.
Outcome (RESULT): case no. 1 on Force Rev.3 = 1116 / 1116 match (812 stored within relative 1e-9 / absolute 1e-12,
304 printed exact); 10 entries not checked (CLSN, B20, NA, PTNZ, summary CLSN, both directions); worst relative
difference 8.93e-11 (Compression 40 kN, M_U). B1-B10 each fail exactly the named values with the named class.
Tests 284 / 5013 -> 285 / 5040, 0 failed; tsc clean before and after.

Planner VERIFY (2026-11-11), against the repo from the Cowork mount:
- Checked: the 5 files exist with the RESULT's sizes and line counts; HEAD 4cf4cb4; the same 19 `M` files; the only
  tracked test with a diff is the earlier `referenceStandardVariables.test.ts`; the engine's own arithmetic is only the
  tolerance test (`referenceCaseComparison.ts:523-525`); it calls `enabledDirections`, `effectiveDirectionUuc`,
  `environmentToEnvMap`, `evaluateMockup`, `normaliseRemark` (:222, :270-286) and `formatColumnValueForDisplay` (:481).
  No test or source file reads a `docs/` file at runtime.
- NOT re-run by the planner: tests, tsc (the Cowork Linux mount cannot run the Windows node_modules).
- Planner errors in the Phase 78 prompt, both reported by Claude Code: R9 misdescribed (see above); glossary range
  :211-249 given, the section is :211-261. Neither changed code, a case value, a count or a test.

## Carried to Phase 79 or later (from the Phase 78 RESULT section 11 and planner VERIFY)
- (79A takes up the two stale-path items and the missing refusal. Everything else below stays open.)
- **Stale paths in evidence text:** `FORCE_REV3_REFERENCE_CASE_1.sourceNote` (`forceIso7500Rev3ReferenceCase.ts:181`)
  and the header of `forceIso7500WorkbookPrinted.ts` (:10) name `docs/PHASE_78_WORKBOOK_VALUES.md`, now
  `docs/completed/PHASE_78_WORKBOOK_VALUES.md`. The sourceNote becomes dossier evidence: fix it in the phase that first
  stores the case. Same kind of stale path, older: the header of `forceIso7500Excel.ts` names
  `docs/PHASE_49I_EXCEL_VALUES.md` (now in `docs/completed/`).
- **Refusal missing:** a direction whose input rows are an empty list is not refused (Commit would skip it with
  "no calibration point entered", `calibrationRecordService.ts:534-537`). Add the refusal.
- **Known limit (R9):** the engine repeats Commit's sequence. A phase allowed to edit `calibrationRecordService.ts` can
  export Commit's per-direction step and let the engine call it. Test A5 cannot see a change inside
  `evaluateDirectionsForCommit`.
- **Printed check vs. the certificate (for R5):** the record table on a PDF uses its own element number format first
  (`excelFixedText` / `excelSignificantText`, `pdf-renderers/renderRecordTable.ts:335-350`) and falls back to
  `formatColumnValueForDisplay` (:352) only without one. `scripts/createForceCertificatePdfTemplate.ts` sets none
  (planner grep 2026-11-11). Whether the LIVE certificate template in Firestore has element formats is unknown. So the
  240 printed strings prove the record screen's text, and the certificate's only where no element format is set.
- **Engine scope (planner choices kept):** templates with directions only; refuses `recordStandards` (Crosshead Speed,
  `fixtures/crossheadE2658Template.ts:257`) and report blocks of kind 'table'.
- Still unknown: which Force template version is published in Firestore today (the case ran on the fixture, version 0).
- `src/services/forceUnits.ts` (uncommitted change) is in the engine's import tree; the evidence ran on the working tree.

## Facts read by planner (2026-11-11) — re-check before relying on them
- Commit path for a template with directions: `evaluateDirectionsForCommit` `src/services/calibrationRecordService.ts:457`
  (not exported) — `effectiveDirectionUuc` :503, `environmentToEnvMap` :504-515, rows that hold data :529-531,
  `evaluateMockup` :541-553 with DIR_NAME / DIR_UNIT / UUC_UNIT / REMARK. The live screen (`recalculateRecord`
  `recordRecalculation.ts:52`) calls the same two functions (:84, :92).
- A text block is `evaluateMockup(...).texts[id].text`, frozen at commit (`calibrationRecordService.ts:438`). A summary
  field reaches a PDF only through a text block.
- Trace exists: `src/modules/recorder/formula/trace.ts` (`traceExpression` :888), `src/services/recordCalculationTrace.ts`
  (`traceRecord` :1161), `src/modules/recorder/components/CalculationTraceModal.tsx`. Not yet linked to a reference case.
- Tier 1 exists: `scripts/writePlatformValidationReport.ts`; latest report
  `docs/validation-reports/platform-validation-local-2026-11-09T10-23-06-202Z-4cf4cb45941e.md`.
- Types: `RecorderTemplate` `src/types/index.ts:1165`, `RecorderTemplateVersion` :1257, `CalibrationRecord` :1383.
- No `recorderTemplateValidations` collection or rule exists yet (search of 2026-11-11).

## Repo state (2026-11-11, after Phase 78)
- Branch `feature/trace-ui` at 4cf4cb4. 19 modified tracked files, 2 deleted (`docs/CROSSHEAD_E2658_SPEC.md`,
  `docs/SERIAL_BRACKET_FIX_GUIDE.md`: the owner moved them to `docs/completed/` himself, confirmed 2026-11-11), and many
  untracked files: Phases 71-78, not committed.
- Worktree `.claude/worktrees/phase-75-email-code-login-5aad3b` (branch `claude/phase-75-email-code-login-5aad3b`,
  0a77e73) exists, untouched. It shows "prunable" ONLY from the Cowork Linux mount; on Windows it is not
  (`docs/completed/PHASE_77_RESULT.md` section 6.1, and the Phase 78 pre-work). Do not prune.
- Phase 78 pre-work: no dev server was running (port 5173 empty); nothing runs from `LIMS-New-Backup`.
- Phase 77 (work entry page) closed 2026-11-11.
- Phase 73B prompt and RESULT are now in `docs/completed/` only (none left in `docs/`, checked 2026-11-11); moved by
  the owner. Their closure is recorded nowhere else in this file.
- `LIMS-Note.txt` at the project root is untracked and holds what look like passwords in plain text. Owner to decide.
