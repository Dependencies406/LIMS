# Phase 88D2 — RESULT: Extensometer record head (8 text inputs cut, 6 resolution labels rewritten)

Built 2026-12-02. Nothing committed. Local folder `C:\Users\seela\Desktop\LIMS-New` only.

Summary: gate passed (no formula, summary field, warning, custom function, report block, direction or round reads
any of the 8 ids). Base fixture now has **26 record inputs**; the 6 resolution labels decode **6 identical** to the
prompt lines. Test changes: 1 id-list line in 88C, 4 lines in 88D, plus one deleted case (88D d "CALF blank").
Every expected number and certificate sentence unchanged. Suite 332 files / 6057 tests, 0 failed (6058 − 1 deleted case), tsc exit 0. Build not run (not required).
Import report-only **not run**: it needs `GOOGLE_APPLICATION_CREDENTIALS` (§9).

**Prompt error found (owner ruled 2026-12-02 in chat: "No new pins"):** Task 3 says "expected labels of LMAX…AI:
the new labels from Task 2 (pin all 6 …)". No existing test line pins those labels: 88C test a checks their ids
and `type: 'number'` (`phase88cExtensometerTemplate.test.ts:274`, `:333-334`, line numbers before the edit), 88D
case e checks only their ids (`phase88dExtensometerTexts.test.ts:463-465` before, `:458-460` after), and the 88C
import-document test (`:545-546` before) compares the document with the fixture itself, not with literal labels. Pinning them would need new test lines, which Task 3 / Constraints forbid.
Ruling: no new pins; the 6 labels are checked only by the Task 2 decode check (§5).

## 1. Pre-work

```
git branch                -> * feature/trace-ui   (others: claude/phase-75-email-code-login-5aad3b, feature/analysis-module,
                             feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master,
                             recovery-before-20251128-113145, recovery/20251128-115142)
git rev-parse --short HEAD -> f78d7d6
git worktree list         -> C:/Users/seela/Desktop/LIMS-New                                                    f78d7d6 [feature/trace-ui]
                             C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b 0a77e73 (detached HEAD)
git status --short        -> 184 lines (saved whole to scratchpad status_before.txt, outside the repo)
node.exe processes        -> 0 (Get-CimInstance returned nothing); netstat shows nothing on :5173
```

No dev server and no node process at all, so nothing runs from `LIMS-New-Backup`. Branch and HEAD as expected
(feature/trace-ui at f78d7d6). ListAgents: no other Claude session running.

## 2. Baseline

`$since` = `docs\completed\PHASE_88D_RESULT.md` LastWriteTime = 2026-12-01 14:17:46. The
`git ls-files -m -o --exclude-standard -- . ":(exclude)docs"` list filtered by `LastWriteTime -gt $since`:

```
(empty)
```

HEAD = f78d7d6 and the list is empty, so the suite was not run before the edit. Baseline carried: **332 files /
6058 tests, 0 failed, tsc exit 0** (88D RESULT §13).

## 3. Task 1 — gate

### a. Importers (grep of src/ and scripts/ for extensometerIso9513Template, EXTENSOMETER_TEMPLATE, EXTENSOMETER_RECORD_INPUTS, EXTENSOMETER_CERT_TEMPLATE; also extensometerIso9513CertificateTemplate)

| File | What |
|---|---|
| `src/services/__tests__/fixtures/extensometerIso9513CertificateTemplate.ts:33` | imports `EXTENSOMETER_TEMPLATE`, spreads it at `:97` |
| `src/services/__tests__/phase88cExtensometerTemplate.test.ts:38` | imports `EXTENSOMETER_TEMPLATE` |
| `src/services/__tests__/phase88c2TemplateFields.test.ts:31` | imports `EXTENSOMETER_TEMPLATE` |
| `src/services/__tests__/phase88dExtensometerTexts.test.ts:43-44`, `:384`, `:386` | imports both (static, and dynamic after `vi.resetModules()`) |
| `src/pages/__tests__/phase88c2ExtensometerLayout.test.tsx:69` | imports `EXTENSOMETER_TEMPLATE` |
| `src/modules/recorder/components/__tests__/phase88c4GridFit.test.tsx:697` | comment only (names the file and its old lines 341-375); no import |

`EXTENSOMETER_RECORD_INPUTS` is used only inside the base fixture (`:87`, `:427`). Nothing in `scripts/` names
the fixtures (the import script takes the file as `--file`). No `import.meta.glob` / `readdirSync` over the fixtures
folder exists in src/. **No importer outside `src/**/__tests__/` and `scripts/`** → build not required (Task 5).

### b. The 8 ids (also as REC_<id>) in the two fixtures

```
extensometerIso9513Template.ts:113  { id: 'CALF', ... type: 'text' }      (before the edit)
extensometerIso9513Template.ts:114  { id: 'FOV', ...}
extensometerIso9513Template.ts:115  { id: 'WD', ...}
extensometerIso9513Template.ts:116  { id: 'CAM', ...}
extensometerIso9513Template.ts:117  { id: 'MARK', ...}
extensometerIso9513Template.ts:118  { id: 'FOVLIM', ...}
extensometerIso9513Template.ts:119  { id: 'USET', ...}
extensometerIso9513Template.ts:120  { id: 'NOTE', ...}
extensometerIso9513CertificateTemplate.ts:16  header comment " - S1 A: COND has no calibration factor. CALF is a text record input ..."
```

No `REC_CALF`, `REC_FOV`, … anywhere in either fixture. The only hits are the 8 input definitions and one comment.
No formula column, summary field, warning, custom function, report block, direction, direction input or round reads
any of them. **Gate passed.** (Also confirmed: the 6 resolution numbers are read only by column RREC,
fixture `:250-255` before the edit; ids unchanged, RREC unchanged.)

### c. Test lines that name one of the 8 ids, the count 34, the 6 resolution labels or the Thai-half lengths

| File:line (before) | Line | Changed? |
|---|---|---|
| `phase88cExtensometerTemplate.test.ts:271` | `'CALF', 'FOV', 'WD', 'CAM', 'MARK', 'FOVLIM', 'USET', 'NOTE',` (in `RECORD_INPUT_IDS`) | **deleted** |
| `phase88cExtensometerTemplate.test.ts:277` | `const INS_THAI_LENGTHS = [66, 66, 53, 43, 67, 106, 56, 61];` | no: covers INS1-8 only |
| `phase88dExtensometerTexts.test.ts:13` | header ` *   d. variations: GLVAR, SPEC, ASLEFT, CALF blank, a remark, …` | **changed** (names the deleted case) |
| `phase88dExtensometerTexts.test.ts:15` | header ` *   f. characters; no RSTD_, DIR_UNIT or REC_CALF` | no (case f unchanged) |
| `phase88dExtensometerTexts.test.ts:19` | header ` *     input has no REC_ name, so a report text cannot read CALF);` | no (history of ruling S1-A) |
| `phase88dExtensometerTexts.test.ts:148` | `/** INS1-8 ticked, …, digital last digit 0.001 mm (r 1 µm), CALF '1'. */` | **changed** (comment of the deleted value) |
| `phase88dExtensometerTexts.test.ts:165` | `  CALF: '1',` (in `BASE_RECORD`) | **deleted** |
| `phase88dExtensometerTexts.test.ts:294` | `describe('a. Range 1 only, spec §6 inputs, rounds 1-6 = 21.7 … 22.1, CALF 1, REMARK empty', …` | **changed** (title only) |
| `phase88dExtensometerTexts.test.ts:419-421` | `it('CALF blank: the texts are case a (COND never reads CALF, ruling S1-A)', …)` | **case deleted** |
| `phase88dExtensometerTexts.test.ts:474`, `:485` | case f title and `expect(block.text).not.toContain('REC_CALF');` | no: still true, still a guard; not a Task 3 kind of change |

No test line contains the record-input count 34 (only the id list). No test line pins the 6 resolution labels
(see the prompt error above). `phase88c2ExtensometerLayout.test.tsx` and `phase88c2TemplateFields.test.ts` name
none of these (the layout test passes `recordInputs={undefined}` and checks direction inputs only).

## 4. Task 2 — the base fixture

`src/services/__tests__/fixtures/extensometerIso9513Template.ts`, record-inputs block only (424 → 451 lines, LF kept):

- `:86` doc comment: `…, the record-head resolution (X13), the free texts. */` → `…, the record-head resolution (X13). */`
  (the free texts no longer exist).
- `:106-111` the 6 one-line number inputs → `:106-147` six objects, each `label: '<English> / ' + chars('<Thai hex>')`
  (`AI` English with `${MICRO}`; the Thai halves, including their ASCII and the µ of AI, as `chars(…)` like `INS_THAI`).
  Ids, `type: 'number'` and order unchanged.
- `:112-120` deleted: the X12 comment and CALF, FOV, WD, CAM, MARK, FOVLIM, USET, NOTE.
- Header comment (`:1-41`) does not list the removed inputs → not changed (Task 2.3). Nothing else in the file changed.

The 26 record inputs, in order (decoded from the edited file):

```
INS1, INS2, INS3, INS4, INS5, INS6, INS7, INS8, R1, R2, R3, R1DEC, R2DEC, R3DEC, NC, GLVAR, SPEC, INDIR, ANALOG,
ASLEFT, LMAX, LMIN, LD, AB, AA, AI
```

## 5. The 6-label decode check

Scratch scripts outside the repo: `labels_from_prompt.cjs` reads lines 90-95 of
`docs/PHASE_88D2_PROMPT_EXTENSOMETER_RECORD_HEAD.md` (by id, one match each, one " / " each), writes the full
label and the Thai half as UTF-16 hex; the fixture's `chars(…)` strings are that hex. `decode_check.mts` (run with
`npx tsx`) imports the edited fixture and compares each label with the prompt line, character by character.

```
record inputs: 26
LMAX identical, length 193
LMIN identical, length 192
LD identical, length 178
AB identical, length 102
AA identical, length 161
AI identical, length 123
6 identical
```

The prompt's µ (English and Thai of AI) is U+00B5, as the prompt states.

## 6. Test lines changed (before → after) and the case deleted

`src/services/__tests__/phase88cExtensometerTemplate.test.ts`
- `:271` `  'CALF', 'FOV', 'WD', 'CAM', 'MARK', 'FOVLIM', 'USET', 'NOTE',` → (deleted). `RECORD_INPUT_IDS` (`:267-271`)
  now lists the 26 ids.

`src/services/__tests__/phase88dExtensometerTexts.test.ts`
- `:13` ` *   d. variations: GLVAR, SPEC, ASLEFT, CALF blank, a remark, an out-of-class row` →
  ` *   d. variations: GLVAR, SPEC, ASLEFT, a remark, an out-of-class row`
- `:148` `/** INS1-8 ticked, Range 1 only, digital last digit 0.001 mm (r 1 µm), CALF '1'. */` →
  `/** INS1-8 ticked, Range 1 only, digital last digit 0.001 mm (r 1 µm). */`
- `:165` `  CALF: '1',` → (deleted, Task 3 "inputs supplied for a removed id")
- `:294` `describe('a. Range 1 only, spec §6 inputs, rounds 1-6 = 21.7 … 22.1, CALF 1, REMARK empty', …` →
  `describe('a. Range 1 only, spec §6 inputs, rounds 1-6 = 21.7 … 22.1, REMARK empty', …` (now `:293`)
- **Case deleted:** `d. variations on case a › CALF blank: the texts are case a (COND never reads CALF, ruling S1-A)`
  (`:419-421` and its blank line). Its only purpose was the removed CALF input.

Not changed: every expected value, summary, class, warning, U and certificate sentence (`CASE_A`, cases b-f), the
INS Thai lengths, all other lines.

## 7. Task 4 — spec diff (`docs/EXTENSOMETER_ISO9513_SPEC.md`, LF kept)

```
-X1 One recorder template for contact AND non-contact systems (non-contact fields as in the Excel).
+X1 One recorder template for contact AND non-contact systems (non-contact fields as in the Excel) — non-contact fields SUPERSEDED by X23.

-X12 (Q11) Non-contact fields of a Contact system: the technician types "-"; LIMS does not fill it.
+X12 (Q11) Non-contact fields of a Contact system: the technician types "-"; LIMS does not fill it. SUPERSEDED by X23.

 X22 u_op (inter-operator, ISO 10.1 c) is REMOVED entirely: not in u_q, no template constant, no commit block.
     Phase 88B is therefore only the largest-neighbour-gap column aggregate (X21).
+
+Rulings 2026-12-01 / 2026-12-02 (88D2): X23 The record head has no non-contact text fields (FOV, WD, camera /
+lens, marker, FOV limits, user settings), no calibration factor and no note — ISO 9513:2012 12.1 does not require
+them; CP-02 3.11 is revised to match (owner). The Contact / Non-contact checkbox stays. X24 The 6 resolution inputs
+carry English / Thai labels explaining ISO 9513 8.5.1.2 / 8.5.1.3 (digital: watch 10 s at rest, r = (max − min)/2,
+last digit if equal; analog: r = b / a × i; unused = 0).

 - System block: extensometer type Contact / Non-contact; gauge-length type Fixed / Variable / Specimen-defined;
-  indicator Digital / Analog; calibration factor used (text). Non-contact only: FOV (mm), working distance WD (mm),
-  camera / lens & magnification, marker type, FOV limits, user settings (free text; print "-" for Contact).
-- Preliminary inspection: the 8 checks of CP 3.2 (Normal / Abnormal; Abnormal blocks commit, X15) + note;
+  indicator Digital / Analog.
+- Preliminary inspection: the 8 checks of CP 3.2 (Normal / Abnormal; Abnormal blocks commit, X15);
```

No other spec edit.

## 8. Task 5 — final checks

| Run | Result |
|---|---|
| `npx.cmd vitest run --reporter=dot` (whole suite, after every edit) | **Test Files 332 passed (332), Tests 6057 passed (6057)**, exit 0. Full output: scratchpad `after_suite.txt` (5094 lines). |
| `npx.cmd tsc --noEmit` | **exit 0**, no output |

Arithmetic: 6058 (baseline) − 1 (88D case d "CALF blank" deleted) = 6057. Files 332 = 332 (no file added or removed).

`npm run build`: **not run** — Task 1 a found no importer outside `src/**/__tests__/` and `scripts/`.

## 9. Import script (report-only)

```
> tsx scripts/importRecorderTemplate.ts --file src/services/__tests__/fixtures/extensometerIso9513CertificateTemplate.ts --export EXTENSOMETER_CERT_TEMPLATE --equipment-type Extensometer --by phase88d2@report.only
--apply           no
GOOGLE_APPLICATION_CREDENTIALS is not set. Point it at the service-account key file first.
STOPPED - nothing written.
```

Skipped as the prompt says: no credentials set, no `--apply`. The owner's step 2 below runs it. The counts the owner
must see: Sections 1, Columns 73, Custom functions 6, Summary fields 7, Rounds 18 (labelled settings: 18),
**Record inputs 26**, Directions 3, Direction inputs 14, "Report only - nothing written." (88D test e, which builds
the same document with `buildTemplateDocument`, passes in the suite: 73 columns, 18 rounds, 14 direction inputs,
the 6 number inputs.)

## 10. git status before / after

Before: 184 lines (`status_before.txt`). After: 185 lines (`status_after.txt`). `Compare-Object` of the two lists:

```
?? docs/PHASE_88D2_RESULT.md   =>   this report (Task 6), the only added line
```

No line changed. The four edited files were already untracked (`??`) before this phase, so their status lines
did not change:

```
?? docs/EXTENSOMETER_ISO9513_SPEC.md                                    Task 4 (§7)
?? src/services/__tests__/fixtures/extensometerIso9513Template.ts       Task 2 (§4)
?? src/services/__tests__/phase88cExtensometerTemplate.test.ts          Task 3 (§6)
?? src/services/__tests__/phase88dExtensometerTexts.test.ts             Task 3 (§6)
```

Not touched: `extensometerIso9513CertificateTemplate.ts`, every other file. Line endings LF in all four (0 CR bytes).

## 11. Notes for the planner (not changed — outside the allowed files)

- `extensometerIso9513CertificateTemplate.ts:5` says the base is "unchanged" and `:16` "CALF is a text record
  input": both are now stale comments. The prompt forbids editing this file; no code reads them.
- `phase88c4GridFit.test.tsx:697` comment cites `fixtures/extensometerIso9513Template.ts:341-375` for the Summary
  labels; they are now at `:368-402` (+27 lines). Comment only; the test uses its own literal labels.
- The 6 labels have no test pin (owner ruling "No new pins", see top).

## 12. Owner steps

1. Settings → Recorder Templates → แถว "Extensometer ISO 9513" (draft) → Delete → OK
   (ต้องเห็น "Extensometer ISO 9513" deleted; ถ้าไม่ใช่ draft ให้หยุดแจ้ง planner)
2. PowerShell ที่ C:\Users\seela\Desktop\LIMS-New ตั้งคีย์เหมือน 88D แล้วรันคำสั่งนำเข้าแบบรายงาน (ไม่มี --apply)
   ด้วยอีเมลจริง ต้องเห็น Record inputs 26 และบรรทัดอื่นเหมือน 88D; ถ้าตรง รันซ้ำโดยเติม --apply
   ต้องจบด้วย Written: recorderTemplates/... (draft). Not published.
3. แจ้ง planner ให้ตรวจหน้าจอใน Chrome
