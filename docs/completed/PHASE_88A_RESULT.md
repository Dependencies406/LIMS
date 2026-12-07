# Phase 88A — Result: record inputs of type number (REC_<id>)

**Status (2026-11-29): built, not committed.** Final suite: **325 files / 5918 tests, 0 failed** (5881 + 37 new).
**tsc exit 0**, **build exit 0**. No existing test was changed.

How it went:
1. First pass: I stopped after Task 1. The gate passed, but Task 3 needed two shared files that were not on the
   Constraints list (§5).
2. The owner chose **Ruling A**: add `useLiveRecalculation.ts` and `DirectionPanel.tsx`, and leave
   `mockupGenerator.ts` untouched.
3. Tasks 2–7 were then done under that ruling.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

| Check | Result |
|---|---|
| `git branch` | `* feature/trace-ui` |
| `git rev-parse --short HEAD` | `f78d7d6` |
| `git worktree list` | `C:/Users/seela/Desktop/LIMS-New f78d7d6 [feature/trace-ui]`; `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b 0a77e73` (left alone) |
| Working folder | `C:\Users\seela\Desktop\LIMS-New` |
| Dev server | PID 35392 `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (parent 10296 `npm run dev`). Not from LIMS-New-Backup. |
| Other node processes | 6 × `@modelcontextprotocol/server-pdf` (not the project) |
| `git status --short` line count | before **138**; after **149** (see note) |

Note on the count. My work adds 13 entries: 11 edited source files and 2 new files (the test and this RESULT).
`RecorderTemplateBuilderPage.tsx` was already listed as modified (the owner's uncommitted work), so 12 new entries
are expected, giving 150. The count is 149. One more entry was already listed before, or one pre-existing entry
dropped out. I did not save the original 138-line list, so I cannot say which. The other 10 source files carry only
my lines (checked with `git diff --numstat` against my edits).

## 2. Baseline

HEAD = f78d7d6, and the change list since `docs\completed\PHASE_87A_RESULT.md` (LastWriteTime 2026-11-27 22:00:47)
was **empty** (`count=0`). I did not run the suite. The baseline is carried from 87A: 324 files / 5881 tests,
0 failed, tsc 0, build 0.

File search (`git ls-files | Select-String`): every Task 2–4 file matched exactly one path. `evaluator.ts` (not
edited) matches two files, `src/modules/recorder/formula/evaluator.ts` and one under `recorder-reserved/`. That was
not a STOP.

## 3. Audit anchors: all confirmed

`types/index.ts:1097` kind; `recordEnvironment.ts:170-174` REC_ loop, `:179-183` DIR_IN_, `:281-287`
parseDirectionInput, `:328-345` RecordInputEnv + tickedCheckboxKey. `calibrationRecordService.ts:519-527` and
`:975-982`. `evaluator.ts:520-525` already reads REC_ through `readCell`, so `null` gives awaiting-input; the
evaluator is unchanged.

## 4. Task 1: gate on the unchanged code (PASSED before any source edit)

Part A of `src/services/__tests__/phase88aRecordNumberInput.test.ts` (309 lines, md5 `54468E41…1454E` at the time):
- **A1**: REC_* names and values, all ticked (1) and all unticked (0). Force: `INS1-6, TENS, COMP, REV`. E2309 and
  E2658: `INS1-6, ASC, DES`.
- **A2**: the full commit issue list for an untouched draft of each fixture, Thai included, as literals.
- **A3**: Force Tension `M_V` row 1 `'-'`, row 2 `0.05990277746756952`, `SUMMARY_CLS` 2. E2309 `M_EP`
  `-0.009279138895914411`, CLS `'A'`. E2658 `M_VAVG` `2.003484081277652`, CLS `'A'`.

A first version of the file printed these values on the unchanged code; I then wrote them in as literals.

```
npx vitest run src/services/__tests__/phase88aRecordNumberInput.test.ts      (unchanged code)
      Tests  12 passed (12)
```

After all edits, the first 309 lines of the file still have md5 `54468e410ce3ce7371ccd3ac7ff1454e`, so Part A is
byte-identical, and it still passes.

## 5. The stop, and Ruling A

**S1 (blocking, resolved by Ruling A).** REC_ reaches the live grid and summary through two shared files that were
not on the list:
- `useLiveRecalculation.ts:260` builds REC_ only from `recordCheckboxIds(template)` and the ticked-checkbox string.
- `DirectionPanel.tsx` (all three shipped templates) builds the grid and its trace env the same way.

**S2 (recorded, not fixed, by ruling).** `mockupGenerator.ts:1155` builds REC_ from checkboxes only, so a template
whose formulas read `REC_<number id>` would get invalid-computation in generated mock-ups. Existing templates are
unaffected. This is open for 88B/88C. `mockupInputSet.ts` (on the list) does pass number ids; see §7.

**S3.** Most of Task 2's validator rules already existed. Only the formula shape needed the number ids.

**S4.** The fixture names in the prompt are file names. The exports are `FORCE_TEMPLATE`, `CROSSHEAD_TEMPLATE` and
`CROSSHEAD_SPEED_TEMPLATE`. Newer Rev fixtures also exist; I used the files the prompt named.

## 6. What was built

The design is additive. A template **without** number inputs passes exactly the objects and keys it did before:
`withRecordNumberInputs` returns the same object, and the number key is `''`.

- **Type** (`types/index.ts`): `RecordInputField.type` adds `'number'`. New `RecordInputValue = boolean | string | number`.
  `CalibrationRecord.recordInputs` is `Record<string, RecordInputValue>`: typed text while Draft, the number once
  committed.
- **Validation** (`recorderTemplateValidation.ts`):
  - new `recordNumberInputIds(template)`;
  - the formula shape's `recordCheckboxIds` now lists checkbox **and** number ids, so `REC_<number id>` verifies;
  - `recordCheckboxIds` itself is unchanged, so a number id in "needed only when ticked" or a direction's `enabledBy`
    is still an error;
  - id rules and the `mustBeTicked` error already covered every kind.
- **Builder** (`RecorderTemplateBuilderPage.tsx`):
  - the record-input type list has "Number", and it shows `REC_<ID>` beside a number input;
  - the hint text mentions numbers;
  - an existing template's kinds are untouched (the select reads `field.type`, and the converter passes it through);
  - the unused `MockupHarness` got a REC_ number box for consistency.
- **Formulas** (`recordEnvironment.ts`):
  - `RecordInputEnv.numberIds?` gives `REC_<id>` = `parseRecordNumberInput(value)`: a number stays, typed text goes
    through `parseDirectionInput`, and anything else is `null` (awaiting-input, never 0);
  - new helpers: `withRecordNumberInputs`, `recordNumberInputsKey` / `recordNumberInputsFromKey` (the recompute key,
    `''` without number inputs);
  - `requiredRoundIndexes`, `enabledDirections` and `tickedCheckboxKey` only widened their value type.
- **Live grid** (`useLiveRecalculation.ts`): a trailing optional parameter `recordNumberInputsKey = ''`, also in
  `recalc`'s dependency list. With `''`, the REC_ input is exactly `{ checkboxIds, values: valuesFromTickedKey(...) }`
  as before.
- **Direction panels** (`DirectionPanel.tsx`): the panel builds the number key itself from `template` and
  `recordInputs` (no new prop), passes it to the hook and its re-run effect, and adds number ids to the
  View-calculation env.
- **Record page** (`RecordEntryPage.tsx`): number ids and key for the hook, the REC_ re-run effect and View
  calculation. The record inputs are drawn by **`RecordInputsBlock.tsx`** (the one component). A number input shows:
  - a typed box (`inputMode="decimal"`) in its own group "Values / ค่าที่บันทึก", between the runs and the note;
  - a red "not a number" while the text does not parse;
  - saving on blur, as a text field does;
  - read-only, the frozen number.
- **Commit** (`calibrationRecordService.ts`):
  - number ids are added to both env maps (`:508` per direction and `:970` record level);
  - a new refusal after the `mustBeTicked` loop: `Record input '<label>' needs a number.` for a blank or
    non-number value. The awaiting-input row and summary issues follow it, as for a blank `DIR_IN_`;
  - `CommitEvaluation.recordInputs` holds the number inputs as numbers, written in the commit update. It is null and
    writes nothing for a template without number inputs. Afterwards the value is frozen like every committed field.

## 7. What Test Data now does for a number input

- **Builder Test Data** (`TestDataRecordPreview.tsx`): the same `RecordInputsBlock` box, with `REC_<ID>` in grey. It
  starts blank (awaiting-input, no default) and is local state only, never saved. It feeds the live grid, View
  calculation and "Show certificate text", exactly as on the record page.
- **Template-verification input sets** (`mockupInputSet.ts:132`): number ids are passed, but a set holds checkbox
  values only, so `REC_<number id>` reads **awaiting-input**, never an invented value. The generator itself
  (`mockupGenerator.ts`) is untouched per Ruling A, and S2 still stands for it.

## 8. Tests (Part B, same file, 25 tests)

- **B1** blank (missing, `''`, spaces): REC_RES is `null`; the row formula and summary read awaiting-input; commit is
  refused with `[needs a number, Row 1 CAL_Y awaiting, SUMMARY_S awaiting]`.
- **B2** `"abc"`: the same refusal, and the record stays Draft.
- **B3** `"1.5"`: row 150, summary 3, text `r = 1.5`. Commit stores `RES: 1.5` (a number, also in the stored
  document). A later Draft write is refused, and 1.5 stays. `'0'` is 0 and negatives are kept.
- **B4**: clean verify; `mustBeTicked` on a number is an error; a duplicate id with a checkbox is an error; a bad id
  is an error; REC_ naming a text input still fails; a number id in `requiredWhen` is an error; the id helpers.
- **B5**: the Force inputs plus a number and a text input. The checkbox REC_ values equal Part A's literals, ticked
  and unticked. The ticked-checkbox key is unchanged. `withRecordNumberInputs` returns the same object when there
  are no number inputs.
- **B6**: the parse and key helpers. `RecordInputsBlock` static render: the box, "not a number", the frozen value or
  a dash, REC_RES only in Test Data, and no numbers group for the Force inputs.

Run alone: **37 passed (37)**. During the run I widened two expectations (B1, B2) to pin the full refusal list. The
first run showed commit also lists the awaiting-input row and summary after the named issue. That is the
`DIR_IN_`-style behaviour, not a defect.

## 9. Final checks

```
npx vitest run --reporter=dot   Test Files 325 passed (325) / Tests 5918 passed (5918)   exit 0
npx tsc --noEmit                exit 0
npm run build                   exit 0  (only the existing >500 kB chunk warning)
```

## 10. Files touched

| File | Lines before → after | md5 before → after |
|---|---|---|
| src/types/index.ts | 1865 → 1880 | 6D962A8B697E8323734A2BDC1525081E → 9817113FCD4294A371B52517491E70B2 |
| src/services/recordEnvironment.ts | 402 → 467 | CF1D5B3ECEFBD484B68DC52478B0630C → C10B85BE3E3D755EB051AAAE7581F069 |
| src/services/recorderTemplateValidation.ts | 833 → 851 | 78662C2667A46C99CDA29C4A33B873E9 → 95DC372E01E52010ED99E7E4D4A3FF59 |
| src/pages/RecorderTemplateBuilderPage.tsx | 3383 → 3404 | C765FF93F9564D122D81FE220DA01D4F → 8F2F5414066FD942D20AFC414943E465 |
| src/pages/RecordEntryPage.tsx | 1960 → 1971 | 1B313B5F49818CE33872DE70ACA677D7 → 8710E531BC24263CDAC56D558BBB5AD1 |
| src/modules/recorder/components/RecordInputsBlock.tsx | 122 → 169 | E39ABC8B78A38A590DAC39452DE95E34 → 2D657631D8BE4C7737F85B9E4CAAFD99 |
| src/services/calibrationRecordService.ts | 2188 → 2222 | BBF8779823747BF5868047A29D9C32E8 → E150DD2F15C481086EF88C17CFDD1DCE |
| src/modules/recorder/components/TestDataRecordPreview.tsx | 873 → 882 | 0D1130E730DC9CA70343954FE16BB9CD → B67927CED55008E312383A4D0EDC2C3B |
| src/services/templateVerification/mockupInputSet.ts | 173 → 176 | ECB7EE46611CC3E6429D6B52EB35F877 → 56FF594F90F444CE3D78E6206C62CA21 |
| src/modules/recorder/hooks/useLiveRecalculation.ts (Ruling A) | 312 → 333 | CD8C9C5E2E776C840B0ED6FDFDEFD5DE → D03C854F670299B8E2E032CC248AAA2B |
| src/modules/recorder/components/DirectionPanel.tsx (Ruling A) | 570 → 581 | 436C4080C56E8DE939771A8DCE1B868D → 51DE48E78DE4DF70901CDD2390B1D357 |
| src/services/__tests__/phase88aRecordNumberInput.test.ts | new → 658 | — → B15F5954E9759FA228446A32E327D84E |
| docs/PHASE_88A_RESULT.md | new | — |

Line endings were kept as found: CRLF in types, validation, hook and DirectionPanel; LF elsewhere. Nothing else was
touched: no fixtures, scripts, PDF templates, evaluator, template verification generator, Firestore rules, Firestore
data or deploy.

## 11. Choices the owner may want to review

1. **Group heading** "Values / ค่าที่บันทึก" for number inputs on the record page and Test Data. Before, any
   non-checkbox fell under "Note / หมายเหตุ"; text fields still do.
2. **One message for blank and non-number** ("needs a number"), as the prompt's example. Direction inputs use two
   ("has no value" / "is not a number"). The box itself marks "not a number" while typing.
3. The validator and evaluator messages for an unknown `REC_` name still say "record-input checkbox". They are
   untouched, since `validator.ts` and `evaluator.ts` are outside the list.

## 12. Statements in the prompt that turned out to be wrong

- The Constraints file list could not deliver Task 3 (S1; resolved by Ruling A).
- The template verification generator would break on the new kind once a template uses it (S2; open).
- Part of Task 2 already existed (S3).
- The fixture names are file names (S4).

## 13. Owner check still to do (Done-when 2)

On the dev server, look only and save nothing: open one committed Crosshead Displacement record and one draft
Crosshead Speed record. The record inputs, numbers and warnings should look exactly as before. Not done by me.
