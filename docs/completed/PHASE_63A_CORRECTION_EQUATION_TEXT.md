# Phase 63A correction — the last load-cell / force wording on the Conversion Equation screen

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
Text-only, fully specified: two strings in one page and two warning messages in one service. High because
the service messages are also shown on the record page and one existing test asserts one of them.
**Stop, do not work around:** if any existing test other than the one named below asserts a text you
change (exactly or by pattern), stop and report it.

## Context for a fresh session
- Phase 63A (`docs/PHASE_63A_RESULT.md`) made four equation texts neutral. The owner's by-eye check
  (2026-10-26) found more load-cell / force wording. Owner decisions 2026-10-26: neutral text only (fields
  and stored values stay), and the two service warning messages become neutral too; he allows the one
  existing test that asserts a message to be updated to the new text.
- `src/pages/equipment/EquipmentDetailPage.tsx` (CRLF; keep it):
  - :2103 label `ค่าความไม่แน่นอน (%) — Stage D`
  - :2148 help `ค่าจาก LCDB ของมาตรฐานอ้างอิง ใช้คำนวณ Uncertainty Budget — เว้นว่างได้หากยังไม่ทราบค่า`
  - the comment above the section (`Stage D — LCDB u_cal/A/B/C`) is a code comment — leave it.
- `src/services/referenceStandardVariables.ts`:
  - `checkDivisorAgreement` message :556-560 — "...so forces from this equation would be off by a factor of ..."
  - `checkOutputUnitRecognised` message :578 — "...which is not a known force unit (N, kN, kgF, gF). Force cannot
    be converted until this is corrected."
- Existing test asserting the :578 text: `src/services/__tests__/phase61aDisplacementStandards.test.ts:196`
  (the only literal hit found by the planner; a pattern match elsewhere is unverified — Task 1 checks).
- Placeholders `e.g. 0.15 / 0.05 / 0.03 / 0.02` are numbers only — not changed.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1
  - docs/PHASE_63A_CORRECTION_EQUATION_TEXT.md — this file
  - src/pages/equipment/EquipmentDetailPage.tsx :2095-2150 only
  - src/services/referenceStandardVariables.ts :530-580 only
Do not survey anything else. Work only in C:\Users\seela\Desktop\LIMS-New on this PC.
Never use GitHub or any cloud copy. Do not commit, and do not ask the owner to commit.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup. Expected branch: feature/trace-ui.
Uncommitted 61A–63A work is expected — leave it alone.

## Task 1 — Gate
1. `npx vitest run --testTimeout=30000` and `npx tsc --noEmit` before; record results.
2. Confirm the four anchors above by content.
3. `git grep -n -i "Stage D\|LCDB\|force unit\|cannot be converted\|forces from this equation\|off by a factor" -- src`
   (tests and non-tests). Report every hit. Any TEST other than phase61aDisplacementStandards.test.ts:196
   that would fail on the new texts → STOP.

## Task 2 — Texts (exactly these)
  EquipmentDetailPage.tsx :2103  → `ค่าความไม่แน่นอน (%)`
  EquipmentDetailPage.tsx :2148  → `ค่าจากใบ certificate ของมาตรฐานอ้างอิง — เว้นว่างได้หากไม่ใช้`
  checkOutputUnitRecognised message →
    `${standard.displayName} has output unit "${standard.outputUnit}", which LIMS does not recognise. Values cannot be converted until this is corrected — choose an Output Unit from the list.`
  checkDivisorAgreement message: change only `so forces from this equation would be off` →
    `so values from this equation would be off` (the rest unchanged).
Write the Thai text with \u escapes or String.fromCharCode if the file already does so near that line;
otherwise as UTF-8 exactly as the surrounding Thai text is written. Keep each file's line endings.
Nothing else changes (no logic, no `kind`, no comments required).

## Task 3 — Tests
  - phase61aDisplacementStandards.test.ts:196: replace the expected message with the new text — the ONLY
    edit allowed to an existing test (owner permission 2026-10-26). No other line in it changes.
  - NEW file `src/services/__tests__/phase63aCorrectionTexts.test.ts`: checkOutputUnitRecognised on "kg"
    gives the new text; checkDivisorAgreement with divisor 1000 contains "values from this equation" and not
    "forces"; neither message contains "force" (any case). If rendering the equation modal is cheap with the
    harness in `src/pages/equipment/__tests__/phase63aEquationTexts.test.tsx` (copy its setup, do not edit
    it), also assert the two Thai texts render and "Stage D" / "LCDB" do not; otherwise say so.

## Task 4 — Report
Write docs/PHASE_63A_CORRECTION_RESULT.md: pre-work; tests before/after (files / tests / pass); tsc
before/after; `npm run build` after; files changed (diff of the test line); the Task 1 grep output; any
statement in this prompt found wrong; a Thai owner check of at most 4 steps.

## Constraints
  - Touch ONLY EquipmentDetailPage.tsx (2 strings), referenceStandardVariables.ts (2 messages),
    phase61aDisplacementStandards.test.ts (line 196), the new test file and the RESULT.
  - Do NOT change any calculation, unit list, warning `kind`, or when a warning appears.
  - Do NOT add dependencies. No GitHub, no cloud copy, no commit.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_63A_CORRECTION_RESULT.md`: test ทั้งหมดผ่าน แก้ test เดิมแค่บรรทัดเดียวที่อนุญาต tsc และ build ผ่าน
2. Equipment → Conversion Equations → Add Equation: หัวข้อเป็น "ค่าความไม่แน่นอน (%)" คำอธิบายเป็น
   "ค่าจากใบ certificate ของมาตรฐานอ้างอิง — เว้นว่างได้หากไม่ใช้" ไม่มีคำว่า Stage D หรือ LCDB
