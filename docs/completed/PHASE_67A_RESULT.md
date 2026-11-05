# Phase 67A — Result: per-record standards built (2026-10-27)

**State:** built after a gate stop. The rulings are in §4. Nothing is committed or deployed, and the owner browser check is pending (§7).
257 test files / 4555 tests pass (baseline 255 / 4508 + 2 new files / 47 new tests). No existing test was edited. `tsc` is clean.

**History:** the session first stopped at the Task 1 gate because two stated facts were wrong (§3). The prompt says
"If a stated fact in this prompt turns out to be wrong, STOP and report it." The first fact changed what the commit
snapshot stores. The owner ruled R1-A, R2-A and R3 copy (§4) the same day, and Tasks 2–6 were then built. None of the
prompt's other STOP conditions came up: no rules change, no change to how Force/Displacement templates or records are
stored, and no existing test had to change.

## 0. Pre-work (CLAUDE.md RULE 3/4/8)

- `git branch`: `* feature/trace-ui` (others: feature/analysis-module, feature/calculation-trace, feature/ci-test-gate,
  feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142).
- `git worktree list`: one worktree only, `C:/Users/seela/Desktop/LIMS-New  b0a48b8 [feature/trace-ui]`.
- `git status --short`: 103 lines before this session (dirty on purpose, Phases 61A–67).
- node processes: dev server `npm run dev` (PID 9232) and
  `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` (PID 21844), which runs from this folder.
  The other node processes are the PDF viewer MCP server (npx cache). Nothing runs from `LIMS-New-Backup`.

## 1. Task 1a — Baseline

`npx vitest run --reporter=default --testTimeout=30000`: **255 test files, 4508 tests, all passed** (212.8 s), exit
code 0. 1 unhandled error, the known worker RPC timeout (`[vitest-worker]: Timeout calling "onTaskUpdate"`). Same counts
as the Phase 67 audit.

## 2. Task 1b/1c — Anchors and answers

### 2.1 Anchors in "Context"

| Anchor | Result |
|---|---|
| `environmentInstrumentId` at `types/index.ts:1419-1421` | Correct (field :1419, snapshot :1421). |
| TMP picker `RecordEntryPage.tsx:339-353`, filter :343 | Correct. |
| Shown only when `roundCount > 0` (:1166) | Correct. |
| Warning under it (:1206-1216) | Correct. |
| Committed records load no options (:328-333) | Correct for the row-standard options; the thermometer's own "no options" branch is :351-353. |
| `checkEquipmentWarnings` `referenceStandardOptions.ts:262-278` | The function is :255-281; the lines given are its body. Due-date text `referenceStandardVariables.ts:520-531`: correct. |
| `toEnvironmentInstrumentSnapshot` `certificateStandards.ts:51-70` | Correct. |
| Pre-read `calibrationRecordService.ts:669-679`; checks :826-841 | Correct. |
| Snapshot type without constants `types/index.ts:864-875` | Correct. |
| `STD_K*` at `evaluator.ts:59-75, 500-520` | Those lines resolve every `STD_` name of the row. The constants become `STD_K<n>` in `referenceStandardVariables.ts:315-329`. **"the same equipment field" — wrong, see §3.1.** |

### 2.2 Answers (Task 1c)

**Do firestore.rules restrict which fields a record or recorder template may hold?** No.
- `recorderTemplates`: any write by an admin, no field list (`firestore.rules:262-266`).
  `recorderTemplateVersions`: create by an admin, no field list (:289-296).
- `records`: create needs only `status == 'draft'` and no `recordNumber` (:363-365); draft-to-draft update is free
  (:369); draft-to-committed needs `records.commit` and has no field list (:372-376). The field lists (`hasOnly`) are
  only on review, approve, supersede, void and restore (:386-388, :403-405, :414, :444-446, :460), and those writes never
  touch the new fields.
- So new optional fields are not rejected. No rules change.

**Does template save / publish / archive / new revision / import keep an unknown optional field?** No. Every path
lists the fields by name, so `recordStandards` would be **dropped** today:
- Read: `documentToTemplate` (`recorderTemplateService.ts:102-144`) builds the object field by field. It is also used
  for every published version (`documentToVersion` :237-246), which is what the record page reads.
- Create: `templateToDocument` (:182-235), field by field.
- Save: `updateTemplate` (:391-453), one `if` per known field.
- Publish: reads with `documentToTemplate` and writes the version with `templateToDocument` (:472, :499-504), so the
  field would be lost on publish even if it were on the template document.
- Archive (:546-578), restore (:587-611), reset (:692-765): partial `update` of status/version only, so they keep
  whatever is on the document.
- "Archive and new revision" for recorder templates is: archive the old one, then import the new revision with the
  script (there is no "new revision" action for recorder templates in `src/`; the hits for that word are PDF templates).
- Import: `buildTemplateDocument` (`scripts/importRecorderTemplate.ts:156-192`) lists fields by name — drops it.
- **Builder save:** `handleSave` sends `{ ...draft }` (`RecorderTemplateBuilderPage.tsx:924-931`), and `draft` is the
  `EditableTemplate` pick (:97-103), which does not include `recordStandards`. `updateTemplate` writes only the keys it
  is given, so a Builder save **would keep** a stored `recordStandards` (it never sends that key). The Builder's Verify
  and Test Data use `{ ...original, ...draft }` (:671-674), so they see it once `documentToTemplate` keeps it.
- Fix (inside the Touch list, as allowed when Task 1c proves a drop): `recorderTemplateService.ts` read/create/update
  and `scripts/importRecorderTemplate.ts`, each writing the key **only when present** (not normalised to `[]` like
  `standardCategories`), so a Force/Displacement template document and version stay byte-identical. This does not
  change how existing templates are stored.

**Does record draft save keep an unknown optional field?** No. `updateDraftRecord` takes a fixed `Pick` and copies
known keys only (`calibrationRecordService.ts:1504-1546`); the read converter `documentToRecord` (:1013-1094) and
`recordToDocument` (:1096-1155) are also field by field. So `recordStandardIds` / `recordStandardSnapshots` must be
added in all three, plus the commit write (:1622-1676), the draft preview (:1704-1760) and, if wanted, the revision copy
(:2011-2013 copies the thermometer pick to a revision; see ruling R3 below). All of these are in
`calibrationRecordService.ts`, which is on the Touch list. Absent stays absent, so Force/Displacement records are
unchanged.

**Which equipment field holds the constants that `STD_K*` reads, and its shape?** **None — it is not a field.** The
constants are a subcollection, `equipmentControl/{id}/constants`, one document per constant (`key`, `value`, ordered by
`createdAt`). `EquipmentRecord` has no constants field (`types/index.ts:1524-1567`). The one reader is
`loadEquipmentConstants` (`standardResolutionService.ts:58-77`), shared by the record-page picker
(`referenceStandardOptions.ts:37-40, 125`) and the commit pre-read (`resolveStandardsByKeys`, :86-126). Its shape is
`EquipmentConstantValues = Record<string, number>` keyed `k1`, `k2`, … (`referenceStandardVariables.ts:117-131`):
legacy `c1`/`K1` keys are normalised to `k1`, keys that are not `k<n>` and values that are not finite numbers are
dropped (`toConstantValues` :169-180). **A failed read returns `{}` and does not throw** (:52-56, :74-76). The row-standard
snapshot stores this map as `constants`, and leaves the key out when the map is empty (`toStandardSnapshot`,
`referenceStandardVariables.ts:363-375`; type comment `types/index.ts:829-842`).

**Which identifier does `environmentInstrumentId` store?** The Equipment Control document id
(`eq.id`, `RecordEntryPage.tsx:1193`; read back with `getEquipmentById(id)` = `doc(db, 'equipmentControl', id)`,
`equipmentControlService.ts:225-229`). That document id **is** the asset code: `createEquipment` writes the document at
`input.id` (`equipmentControlService.ts:237-239`), and the type says `id: string; // CAL-AAA-NNN`
(`types/index.ts:1525`). So doc id and asset code are the same string (e.g. `CAL-ELC-001`).

## 3. Prompt facts found wrong

1. **Constants are not "the same equipment field" / "as stored on the equipment".** (Context: "read the constants from
   the same equipment field that path uses"; Task 4: "`constants` copied as stored on the equipment".) There is no
   field; it is the `constants` subcollection, read through `loadEquipmentConstants` (§2.2). "As stored" is also
   ambiguous: the stored documents are `{ key, value, … }` per constant, while `STD_K*` and the row snapshot use the
   normalised `{ k1: n, … }` map. And the row snapshot convention is the opposite of the prompt's "empty if none":
   it **leaves `constants` out** when there are none. This changes what Task 4 writes, so it needs rulings R1 and R2.
2. **Fixture paths (Task 5).** `fixtures/crossheadE2309Template.ts` does not exist at the repo root. The fixtures are
   `src/services/__tests__/fixtures/crossheadE2309Template.ts` and, for Force,
   `src/services/__tests__/fixtures/forceIso7500Template.ts`, `forceIso7500Rev3Template.ts` (and
   `forceIso7500CertificateTemplate.ts`, a PDF template). Minor; it does not change the build.
3. **Minor line ranges:** `checkEquipmentWarnings` is :255-281 (the prompt gives its body, :262-278); `evaluator.ts`
   :59-75/:500-520 resolve `STD_` in general, the constants become `STD_K<n>` in `referenceStandardVariables.ts:315-329`.

## 4. Owner rulings (given 2026-10-27, after the gate report)

**Given:** R1-A (`loadEquipmentConstants`), R2-A (`constants: {}` when none), R3 copy `recordStandardIds` to revisions.
The options as they were put to the owner:

- **R1 — where the constants come from.** Recommended **(A)**: `loadEquipmentConstants(id)` in the commit pre-read
  (imported, not edited), so the frozen map is exactly what `STD_K*` reads for a row standard (`{ k1: n, … }`).
  (B) the raw subcollection documents as stored. A only touches `calibrationRecordService.ts`, which is on the list.
- **R2 — snapshot with no constants.** Recommended **(A)**: write `constants: {}` as the prompt says, so the stopwatch
  snapshot always has the key (owner ruling "empty if none — do not block"). (B) leave the key out when empty, like the
  row-standard snapshot. Note for either: a failed constants read also gives `{}`, so the snapshot cannot tell
  "no constants" from "could not read". 67B (missing constant = error, never 0) makes that visible at formula time.
- **R3 — revision copy (not in the prompt).** `createRevision` copies the thermometer pick to the revision
  (`calibrationRecordService.ts:2011-2013`). Recommended: copy `recordStandardIds` the same way (only when present), and
  never copy the frozen snapshots. Or leave revisions without the pick (the technician picks again).

With R1-A, R2-A, R3 copy, the build stays inside the Touch list plus `recorderTemplateService.ts` and
`scripts/importRecorderTemplate.ts` (both proven to drop the field, §2.2). Nothing else needs touching.

## 5. What was built

- **Template setting (Task 2).** `RecorderTemplate.recordStandards?: RecordStandardSetting[]` (`{ id, label, categories }`).
  Validation: an id that does not match `ID_PATTERN`, a duplicate id, a blank label, or no non-blank category is
  refused, in the record-input message style. It is kept on read, create, update, publish and import, and written
  **only when present**. It is never normalised to `[]`, so a template without it stays byte-identical.
- **Record page (Task 3).** One picker per entry, labelled with the entry's label, placed right after the thermometer.
  It is shown whenever the pinned version declares the entry (not tied to `roundCount`), lists only Equipment Control
  items in the entry's categories (sorted by id), and shows the same `checkEquipmentWarnings` under the select (draft
  only). An overdue device stays listed. A pick saves at once (`recordStandardIds`, whole map; "" clears one pick), and
  Save Draft / Commit send it too. A committed record shows `equipmentId — name` from the snapshot. The equipment list
  is read only when the version declares an entry, so Force/Displacement records make no extra read. The thermometer
  code is untouched.
- **Commit (Task 4).** The pre-read reads each picked device with `getEquipmentById` and its constants with
  `loadEquipmentConstants` (R1-A). For each declared entry: if the pick changed after the pre-read →
  "`<label>` changed while committing. Reopen the record and try again."; if there is no pick →
  "Select the `<label>` before committing."; if the device is missing → "`<label>` `<id>` was not found in Equipment
  Control."; otherwise `toRecordStandardSnapshot` (= `toEnvironmentInstrumentSnapshot` + `constants`, `{}` when none,
  R2-A) is frozen into `recordStandardSnapshots`. Overdue never refuses. The draft preview runs the same checks
  (shared `evaluateForCommit`). A template without `recordStandards` writes no new key. A revision copies
  `recordStandardIds` but not the snapshots (R3).
- A pick for an id the template does not declare is neither required nor frozen. It is not category-checked at
  commit either (the prompt did not ask for that).

## 6. Files changed

| File | Why |
|---|---|
| `src/types/index.ts` | `RecordStandardSetting`; `RecorderTemplate.recordStandards`; `RecordStandardSnapshot` (= `EnvironmentInstrumentSnapshot` + `constants`); `CalibrationRecord.recordStandardIds` / `recordStandardSnapshots`. |
| `src/services/recorderTemplateValidation.ts` | `validateRecordStandards`, called from `validateStructure`. |
| `src/services/recorderTemplateService.ts` | Read / create-publish / update keep `recordStandards` when present (proven to drop it, §2.2). |
| `scripts/importRecorderTemplate.ts` | `buildTemplateDocument` writes `recordStandards` when present (proven to drop it, §2.2). |
| `src/services/certificateStandards.ts` | New `toRecordStandardSnapshot` next to `toEnvironmentInstrumentSnapshot` (that function and its type are unchanged). |
| `src/services/calibrationRecordService.ts` | Pre-read, commit checks and snapshot, commit write, draft preview, converters, `updateDraftRecord`, revision copy. |
| `src/pages/RecordEntryPage.tsx` | Equipment list load, picker + warnings + frozen text, change handler, Save Draft / Commit fields. |

`standardResolutionService.ts` is imported (`loadEquipmentConstants`), not edited.

**New tests** (no existing test edited):
- `src/services/__tests__/phase67aRecordStandards.test.ts` — 40 tests. a. validation (valid / absent / empty; bad id;
  duplicate; blank label; empty and blank categories). b. snapshot = thermometer shape + constants; `{}`; the old
  function is unchanged. c. persistence through create, read, a Builder-style save without the key, `updateTemplate`,
  publish, archive → restore → second publish, and the import script. d. draft save and the round trip. e. commit:
  no pick, cleared pick, missing device, frozen snapshot with K1–K3 + manufacturer (Timestamps stored, Dates read
  back, no `undefined`), `{}` constants, overdue commits, a later equipment edit does not change the snapshot, a pick
  changed or added after the pre-read is refused, an undeclared id is not frozen. f. draft preview; revision copy.
  g. Force (`forceIso7500Template`, `forceIso7500Rev3Template`) and Displacement (`crossheadE2309Template`,
  `crossheadE2309Rev2Template`): no `recordStandards` in the fixture; the template document has exactly the pre-67A key
  list and equals the with-field document minus that one key; the import document is the same; and a record of a
  template without the field makes no equipment read and has no new key in preview, commit or revision.
- `src/pages/__tests__/phase67aRecordStandardsPage.test.tsx` — 7 tests on the real page: ELC-only list (thermometer
  list unchanged); save, reload and clear; overdue listed + warning + saved; Commit refused on screen; frozen text on
  a committed record; shown with `roundCount` 0; no box for a template without the field.

**Limit of the Force/Displacement proof:** the committed-record check (g, last test) uses a small template without
`recordStandards`, not a full Force/Displacement record. The new commit key exists only when the pinned snapshot
declares `recordStandards`, and the fixture tests show those templates never do.

## 7. Results

- Tests before: 255 files / 4508 tests. After: **257 files / 4555 tests, all passed** (254.2 s). There was 1 unhandled
  error, the same known worker RPC timeout (`[vitest-worker]: Timeout calling "onTaskUpdate"`). Vitest exited with
  code **1** this time (the baseline run exited 0 with the same error); no test failed.
- `npx tsc --noEmit`: clean (exit 0).
- Line endings kept: CRLF files stayed CRLF, LF files stayed LF.
- `git status --short`: 104 lines → 107. Lines added by this phase: ` M src/services/calibrationRecordService.ts` (it
  was clean before), `?? src/services/__tests__/phase67aRecordStandards.test.ts`,
  `?? src/pages/__tests__/phase67aRecordStandardsPage.test.tsx`, and `?? docs/PHASE_67A_RESULT.md` (added at the gate).
  The other six edited files were already modified before this phase.
- Not done: no browser check (it needs the owner's sign-in), no commit, no deploy, and no Firestore data touched.

**Owner browser check:** open an existing Force draft and the Displacement test record. No "Stopwatch" box should
appear, and both should behave as before. The stopwatch itself appears only once the speed template declares it (67E).
