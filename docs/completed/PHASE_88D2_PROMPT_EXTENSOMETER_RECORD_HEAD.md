# Phase 88D2 — Extensometer record head: cut 8 text inputs, relabel the 6 resolution inputs

## Model and effort
**Claude Opus 5.5 · Effort: High**
Template-only edit of one fixture that has three test files pinned to it. The hard part is keeping every calculated
number and every certificate sentence byte-identical while the record-input list shrinks from 34 to 26, and touching
the pinned tests only where they name a removed or relabelled input. STOP (do not work around) if any formula,
summary field, report block or warning reads one of the removed ids, or if any expected number/text in an existing
test would have to change.

## Context for a fresh session
- Spec: `docs/EXTENSOMETER_ISO9513_SPEC.md` (§0 rulings X1–X22, §1 record inputs).
- Previous RESULT: `docs/completed/PHASE_88D_RESULT.md` — HEAD f78d7d6 on feature/trace-ui, final 332 files /
  6058 tests, 0 failed, tsc 0 (§1, §13). It created `src/services/__tests__/fixtures/extensometerIso9513CertificateTemplate.ts`
  (`EXTENSOMETER_CERT_TEMPLATE = { ...EXTENSOMETER_TEMPLATE, reportBlocks }`) and
  `src/services/__tests__/phase88dExtensometerTexts.test.ts`.
- Base fixture: `src/services/__tests__/fixtures/extensometerIso9513Template.ts` (88C). Its 34 record inputs, in order
  (`docs/completed/PHASE_88C_RESULT.md` §3 "Record inputs"): INS1–INS8 checkbox mustBeTicked; R1–R3; R1DEC–R3DEC;
  NC, GLVAR, SPEC, INDIR, ANALOG, ASLEFT checkbox; LMAX, LMIN, LD, AB, AA, AI number; CALF, FOV, WD, CAM, MARK,
  FOVLIM, USET, NOTE text.
- Text record inputs are not formula variables: `REC_CALF` is refused by verifyTemplate and reads
  `[unresolved: REC_CALF]` (88D RESULT §3, §4). So no formula or report block can read the 8 text inputs — Claude Code
  must still confirm this by grep (Task 1).
- The only formula reading the 6 resolution numbers is column RREC
  (`REC_AB / REC_AA * REC_AI if REC_ANALOG == 1 else (REC_LD * 1000 if REC_LMAX == REC_LMIN else ABS(REC_LMAX - REC_LMIN) / 2 * 1000)`,
  `docs/completed/PHASE_88C_PROMPT_EXTENSOMETER_TEMPLATE.md:162-163`). Ids do not change, so RREC does not change.
- Test files known to use the base fixture (from completed RESULTs; Claude Code must find the full list by grep):
  `src/services/__tests__/phase88cExtensometerTemplate.test.ts` (test a pins the record inputs and the Thai label
  lengths, 88C RESULT §3), `src/pages/__tests__/phase88c2ExtensometerLayout.test.tsx`,
  `src/services/__tests__/phase88c2TemplateFields.test.ts`, `src/services/__tests__/phase88dExtensometerTexts.test.ts`
  (case a sets CALF '1'; case d has a "CALF ''" variation; case e checks the 6 number inputs, 88D RESULT §12).

Problem: owner rulings 2026-12-01 (after 88D) — ISO 9513:2012 clause 12.1 does not require them, so the record head
drops the 6 non-contact text inputs (FOV, WD, CAM, MARK, FOVLIM, USET), the calibration factor (CALF) and the note
(NOTE). Ruling 2026-12-02: the NC checkbox STAYS. The 6 resolution inputs get English / Thai labels that explain
ISO 9513 8.5.1.2 / 8.5.1.3 (wording approved by the owner 2026-12-02, below). Owner ruling 2026-12-02 (T1): edit the
base fixture itself and adjust the existing tests only where they pin the removed / relabelled inputs.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_88D2_PROMPT_EXTENSOMETER_RECORD_HEAD.md — this file
  - src/services/__tests__/fixtures/extensometerIso9513Template.ts — the file to edit (record inputs block only)
  - docs/EXTENSOMETER_ISO9513_SPEC.md — §0 and §1 only (Task 4)
  - each test file that the Task 1 grep lists — only the lines that pin record inputs
Do not re-survey anything else. Do not open the engine, the record page or the import script.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short          (save the WHOLE list to a scratch file outside the repo; count the lines)
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui at f78d7d6. Work only in the local folder C:\Users\seela\Desktop\LIMS-New.
Never use GitHub / a cloud copy. Do not commit; do not ask the owner to commit.

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_88D_RESULT.md — final 332 files / 6058 tests, 0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_88D_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD = f78d7d6 AND that list is empty: do NOT run the suite now; the baseline is 332 / 6058 / tsc 0; show the
empty list in the RESULT. Otherwise report the list, run npx vitest run --reporter=dot and npx tsc --noEmit once and
record those counts as the baseline.

## Task 1 — gate (nothing else starts until this passes)
a. grep the whole repo (src/ and scripts/) for: extensometerIso9513Template, EXTENSOMETER_TEMPLATE,
   EXTENSOMETER_RECORD_INPUTS, EXTENSOMETER_CERT_TEMPLATE. List every importing file. Say whether any file OUTSIDE
   src/**/__tests__/ and scripts/ imports it (that decides the build, Task 5).
b. In the base fixture and the 88D certificate fixture, grep for the 8 ids CALF, FOV, WD, CAM, MARK, FOVLIM, USET,
   NOTE (also as REC_<id>). Report every hit with file:line. STOP if any formula column, summary field, warning,
   custom function, report block, direction setting or round setting reads one of them.
c. In every test file from (a), list each line that names one of the 8 ids, the record-input count 34, the 6
   resolution labels, or the Thai-half lengths list. That list (with file:line) is the ONLY set of test lines that
   Task 3 may change.

## Task 2 — edit the base fixture (record inputs block only)
1. Remove the 8 text record inputs CALF, FOV, WD, CAM, MARK, FOVLIM, USET, NOTE. Keep every other input, its id,
   type, order and options exactly. NC stays (label unchanged). Result: 26 record inputs:
   INS1–INS8, R1–R3, R1DEC–R3DEC, NC, GLVAR, SPEC, INDIR, ANALOG, ASLEFT, LMAX, LMIN, LD, AB, AA, AI.
2. Replace ONLY the labels of the 6 number inputs, exactly (English / Thai; keep the fixture's convention of building
   non-ASCII characters with chars(...) / String.fromCharCode; "µ" = U+00B5):
   LMAX  Digital: highest reading l_max,obs, extensometer at rest, watched 10 s (mm; 0 if analog) / ดิจิทัล: ค่าสูงสุดที่อ่านได้ ขณะเอ็กซ์เทนโซมิเตอร์อยู่นิ่ง สังเกต 10 วินาที (mm; ใส่ 0 ถ้าเป็นแบบเข็ม)
   LMIN  Digital: lowest reading l_min,obs, extensometer at rest, watched 10 s (mm; 0 if analog) / ดิจิทัล: ค่าต่ำสุดที่อ่านได้ ขณะเอ็กซ์เทนโซมิเตอร์อยู่นิ่ง สังเกต 10 วินาที (mm; ใส่ 0 ถ้าเป็นแบบเข็ม)
   LD    Digital: one step of the last digit, used when highest = lowest (mm; 0 if analog) / ดิจิทัล: ค่า 1 ขั้นของหลักสุดท้าย ใช้เมื่อค่าสูงสุดเท่ากับค่าต่ำสุด (mm; ใส่ 0 ถ้าเป็นแบบเข็ม)
   AB    Analog: pointer width b (mm; 0 if digital) / แบบเข็ม: ความกว้างของเข็มชี้ b (mm; ใส่ 0 ถ้าเป็นดิจิทัล)
   AA    Analog: scale spacing a, distance between neighbouring scale marks (mm; 0 if digital) / แบบเข็ม: ระยะห่างระหว่างขีดสเกลที่อยู่ติดกัน a (mm; ใส่ 0 ถ้าเป็นดิจิทัล)
   AI    Analog: value of one scale interval i (µm/div; 0 if digital) / แบบเข็ม: ค่าของสเกล 1 ช่อง i (µm/ช่อง; ใส่ 0 ถ้าเป็นดิจิทัล)
   Separator between English and Thai is " / " (space slash space), as the INS labels.
   After writing, decode each of the 6 labels from the fixture with a scratch script and compare with the lines
   above character for character (copy the lines from this file, do not retype). Report "6 identical" or each diff.
3. Update the fixture's header comment only if it lists the removed inputs (one line: "88D2: 8 text inputs removed,
   resolution labels rewritten, owner rulings 2026-12-01/02"). No other edit in the file.

## Task 3 — adjust the pinned test lines (owner ruling T1, 2026-12-02)
Change ONLY the lines listed in Task 1 c:
  - expected record-input id lists / counts: 34 → 26, the 8 ids removed;
  - expected labels of LMAX…AI: the new labels from Task 2 (pin all 6, built the same way as the fixture);
  - expected Thai-half lengths: only if the list covers the 6 number inputs (INS lengths 66, 66, 53, 43, 67, 106, 56,
    61 must stay);
  - inputs supplied for a removed id (e.g. 88D case a CALF '1'): delete that supplied value;
  - a test case whose only purpose is a removed input (88D case d "CALF ''"): delete that case and name it in the RESULT.
Every expected calculated value, summary, class, warning, U, and every expected certificate sentence stays exactly
as it is. If any of those would have to change, STOP and report.

## Task 4 — spec docs/EXTENSOMETER_ISO9513_SPEC.md
- §0: add after X22:
  "Rulings 2026-12-01 / 2026-12-02 (88D2): X23 The record head has no non-contact text fields (FOV, WD, camera /
  lens, marker, FOV limits, user settings), no calibration factor and no note — ISO 9513:2012 12.1 does not require
  them; CP-02 3.11 is revised to match (owner). The Contact / Non-contact checkbox stays. X24 The 6 resolution inputs
  carry English / Thai labels explaining ISO 9513 8.5.1.2 / 8.5.1.3 (digital: watch 10 s at rest, r = (max − min)/2,
  last digit if equal; analog: r = b / a × i; unused = 0)."
- X1: append " — non-contact fields SUPERSEDED by X23." X12: append " SUPERSEDED by X23."
- §1 System block: delete "calibration factor used (text). Non-contact only: … (free text; print "-" for Contact)."
  so it reads "…indicator Digital / Analog." §1 Preliminary inspection: delete " + note".
No other spec edit.

## Task 5 — Final checks
    npx vitest run --reporter=dot   (whole suite — always)
    npx tsc --noEmit                (always)
    npm run build                   (required ONLY if Task 1 a found an importer outside __tests__/ and scripts/;
                                     otherwise not required — the fixture is test / import-script data only)
Read only each run's summary: test files / tests / failed, and the exit code. Expected: 332 files; tests = 6058 minus
the cases deleted in Task 3 (state the arithmetic). If anything fails, list the failing files, run each alone once,
report both results. Do not change them.
Also run the import script in REPORT-ONLY mode (no --apply; it writes nothing) and paste its count lines:
    npm.cmd run import:template -- --file src/services/__tests__/fixtures/extensometerIso9513CertificateTemplate.ts --export EXTENSOMETER_CERT_TEMPLATE --equipment-type "Extensometer" --by phase88d2@report.only
Expected: Sections 1, Columns 73, Custom functions 6, Summary fields 7, Rounds 18 (labelled settings: 18),
Record inputs 26, Directions 3, Direction inputs 14, "Report only - nothing written." If it needs credentials and
cannot run, say so and skip — do NOT set credentials, do NOT use --apply.

## Task 6 — Report
Write docs/PHASE_88D2_RESULT.md containing: pre-work output with HEAD and the git status line count; the baseline
(carried with the empty list, or run); Task 1 a/b/c lists with file:line; the 26 ids in order; the 6-label decode
check; every test line changed (file:line, before → after) and every case deleted; the spec diff; final counts;
whether build ran and why; the import report lines (or why skipped); git status before/after with every added or
changed line explained. End with the owner steps below, in Thai, copied as written.

Owner steps to put in the RESULT (Thai):
1. Settings → Recorder Templates → แถว "Extensometer ISO 9513" (draft) → Delete → OK
   (ต้องเห็น "Extensometer ISO 9513" deleted; ถ้าไม่ใช่ draft ให้หยุดแจ้ง planner)
2. PowerShell ที่ C:\Users\seela\Desktop\LIMS-New ตั้งคีย์เหมือน 88D แล้วรันคำสั่งนำเข้าแบบรายงาน (ไม่มี --apply)
   ด้วยอีเมลจริง ต้องเห็น Record inputs 26 และบรรทัดอื่นเหมือน 88D; ถ้าตรง รันซ้ำโดยเติม --apply
   ต้องจบด้วย Written: recorderTemplates/... (draft). Not published.
3. แจ้ง planner ให้ตรวจหน้าจอใน Chrome

## Constraints
  - Touch ONLY: the base fixture, the test lines listed in Task 1 c, docs/EXTENSOMETER_ISO9513_SPEC.md,
    docs/PHASE_88D2_RESULT.md. Anything else, stop and ask.
  - Do NOT edit extensometerIso9513CertificateTemplate.ts (it inherits the change through the spread).
  - Do NOT change any formula, column, summary field, warning, custom function, report block, direction, direction
    input, round, NC's label, any INS label, or any id.
  - Do NOT modify existing tests beyond Task 3. Do NOT add a new test file.
  - Do NOT add dependencies. Do NOT touch app code, Firestore, or run the import with --apply.
  - Do NOT commit. Local folder only.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. RESULT shows: gate passed (no formula/block reads the 8 ids), 26 inputs in order, "6 identical" labels, only
   Task 1 c test lines changed, every expected number and sentence unchanged, whole suite 0 failed, tsc 0, import
   report "Record inputs 26".
2. Owner deletes the old draft and imports with --apply (RESULT owner steps).
3. Planner Chrome check (dev server, read-only, Test Data, 88D inputs without CALF): record head shows 26 inputs, no
   FOV / WD / camera / marker / FOV limits / user settings / calibration factor / note, the 6 new English / Thai
   labels; U 0.078 / 0.077; Show certificate text Range 1 = the 88D five lines, no [unresolved].
