# Phase 99E — RESULT

SCS form codes removed from the Equipment and Staff screens, the two CSV file names and the Builder description of
"Training Records Table". Done 2026-12-17. Nothing committed, staged or deployed.

## 1. Pre-work
- Project path: `C:\Users\seela\Desktop\LIMS-New`. Branch `feature/trace-ui`, HEAD `53b74df` (as expected).
- `git worktree list`:
  - `C:/Users/seela/Desktop/LIMS-New` 53b74df [feature/trace-ui]
  - `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b` 0a77e73 (detached HEAD) — left alone.
- `git status --short`: 215 lines (before this phase's edits).
- node processes (full paths): PID 4496 `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`;
  PID 16400 `node "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"`. Nothing runs from LIMS-New-Backup.
- MD5 of the nine files before any edit — all nine equal the Context:

| File | MD5 (before) | Same as Context |
|---|---|---|
| CalibrationPlanPage.tsx | 9779430c82451fcf8d52ea6668766ade | yes |
| EquipmentDashboardPage.tsx | 94f554c6781f4372db59ad22c14ae9f5 | yes |
| EquipmentDetailPage.tsx | 68a8b2763202c1ed9da000740b34a57c | yes |
| RegistrationWizardPage.tsx | 62f1e670e7aa3d7bac757ccd3b25cc69 | yes |
| RetirementPage.tsx | c388be67ea30c467a44e825c88e3f26e | yes |
| UsageLogHistoryPage.tsx | 6dcb684ad3312427882c054b617f5479 | yes |
| UsageLogNewPage.tsx | 4fdd68a2fe5f6d8e06e8e1c442b7724d | yes |
| StaffPage.tsx | 2997e7d800d399f891460fec4a8957f0 | yes |
| StaffSection.tsx | c88979fa84429f8921640d8c4793cd9b | yes |

MD5 after the edits (for the planner's next comparison): CalibrationPlanPage 2eb7d613930ceb61ed32c8aecbbd5f7f ·
EquipmentDashboardPage 8f1cc95b6369cfa8ab8709718cdb5076 · EquipmentDetailPage 0062ef68dc64da51aa74457e27342c91 ·
RegistrationWizardPage c79c8e0b03d1f6400f6156c53164dc15 · RetirementPage 77e72487ec9364c3932182cd3019c82b ·
UsageLogHistoryPage c69d9216bb6659982b1c6a006e930bad · UsageLogNewPage 34ab08b28a75ffa372fcbfbce7a713a2 ·
StaffPage d764596120ae3def1f5f21a6283df445 · StaffSection 878d9560d0041ee88d8d94a7fc046dc7.

## 2. Baseline — carried
HEAD is 53b74df. The change list since `docs\completed\PHASE_99D_RESULT.md` (written 12/17/2026 12:05:02) was
**empty** (`git ls-files -m -o --exclude-standard -- . ":(exclude)docs"` filtered by LastWriteTime: no output).
The suite was not run for a baseline. Baseline: 371 files / 6,843 tests / 0 failed (99D RESULT).

## 3. The gate
File: `src/pages/equipment/__tests__/phase99eNoFormCodes.test.ts` (node environment, source text, CRLF → LF).
- (a) 9 tests, one per file, named after the file: no `/LAB-FM-QP-\d/` outside block comments and whole-line `//` comments.
- (b) 17 tests (`it.each`, rows 1-17 of the Task 2 table): old text absent, new text present; row 2 only checks that
  "reviewed every 4 months" is absent. Rows 3 and 13 are plain quoted strings.
- (c) 1 test: the three comments E4 keeps are still there.
- Total 27.

Run on today's code (before Task 2): **27 tests, 26 failed, 1 passed** — all 9 of (a) and all 17 of (b) failed, (c) passed.
First failure message: `expected 'import React, { useCallback, useEffec…' not to match /LAB-FM-QP-\d/`
(CalibrationPlanPage.tsx, (a)). The (b) failures read "not to contain '<old text>'". The reason is the old texts still
being in the files; no path/import/regex error.

Run after Task 2: **27 passed (27)**, 1 file.

## 4. The 17 edits
All 17 old texts were at the stated line (planner's line numbers held; no line had moved). Each was changed in place.

| # | File | Line | Before → After | Old text at stated line |
|---|---|---|---|---|
| 1 | CalibrationPlanPage.tsx | 148 | `Plan Documents (LAB-FM-QP-05-007)` → `Plan Documents` | yes |
| 2 | CalibrationPlanPage.tsx | 105 | `<p …>LAB-FM-QP-05-007 — reviewed every 4 months</p>` → line deleted (`<div>` :103-106 stays; file now 234 lines) | yes |
| 3 | EquipmentDashboardPage.tsx | 143 | `` `LAB-FM-QP-05-003_Register_${…}.csv` `` → `` `equipment_register_${…}.csv` `` | yes |
| 4 | EquipmentDashboardPage.tsx | 185 | `LAB-FM-QP-05-003 — Equipment Registry` → `Equipment Registry` | yes |
| 5 | EquipmentDetailPage.tsx | 672 | `'LAB-FM-QP-05-001 — Verification'` → `'Verification'` | yes |
| 6 | EquipmentDetailPage.tsx | 673 | `'LAB-FM-QP-05-002 — Registration Request'` → `'Registration Request'` | yes |
| 7 | EquipmentDetailPage.tsx | 676 | `'LAB-FM-QP-05-008 — Retirement Request'` → `'Retirement Request'` | yes |
| 8 | RegistrationWizardPage.tsx | 181 | `LAB-FM-QP-05-001 Verification Form <span` → `Verification Form <span` | yes |
| 9 | RegistrationWizardPage.tsx | 366 | `…creates the LAB-FM-QP-05-003 equipment registry record.` → `…creates the equipment registry record.` | yes |
| 10 | RegistrationWizardPage.tsx | 496 | `…status label (LAB-FM-QP-05-004).` → `…status label.` | yes |
| 11 | RegistrationWizardPage.tsx | 610 | `label="LAB-FM-QP-05-002 Registration Request Form (.xlsx)"` → `label="Registration Request Form (.xlsx)"` | yes |
| 12 | RetirementPage.tsx | 208 | `LAB-FM-QP-05-008 Retirement Request Form (.xlsx)` → `Retirement Request Form (.xlsx)` | yes |
| 13 | UsageLogHistoryPage.tsx | 78 | `` `LAB-FM-QP-05-006_${id}_${…}.csv` `` → `` `usage_log_${id}_${…}.csv` `` | yes |
| 14 | UsageLogHistoryPage.tsx | 153 | `{equipment?.name} — LAB-FM-QP-05-006 monitoring view` → `{equipment?.name} — monitoring view` | yes |
| 15 | UsageLogNewPage.tsx | 199 | `LAB-FM-QP-05-005 — Pre-use Check` → `Pre-use Check` | yes |
| 16 | StaffPage.tsx | 243 | `LAB-FM-QP-03-005 · บันทึกการอบรมบุคลากร` → `บันทึกการอบรมบุคลากร` | yes |
| 17 | StaffSection.tsx | 149 | `'Full training history as a table (LAB-FM-QP-03-005). Columns are configurable.'` → `'Full training history as a table. Columns are configurable.'` | yes |

Line endings and BOM unchanged: EquipmentDashboardPage (413 CRLF) and EquipmentDetailPage (3214 CRLF, BOM) keep CRLF;
the other seven files are LF with the same BOM state as before (CR/LF byte counts checked before and after; only
CalibrationPlanPage's LF count dropped by one, the deleted line).

## 5. Final checks
- `npx vitest run`: **372 files / 6,870 tests, 0 failed**, exit 0. Arithmetic: 6,843 + 27 (new gate) = 6,870; 371 + 1 = 372 files.
- `npx tsc --noEmit`: exit 0.
- `npm run build`: exit 0 (built in 41.53s; only the usual chunk-size warning).
- `git grep -n "LAB-FM-QP" -- src/pages src/modules/pdf-template-builder/components/sections/StaffSection.tsx` — exactly the three kept comments:
  ```
  src/pages/StaffPage.tsx:6: *   1. Training Records  — per LAB-FM-QP-03-005
  src/pages/equipment/RegistrationWizardPage.tsx:255:// ─── Step 3 — Registration Detail (= LAB-FM-QP-05-003) ──────
  src/pages/equipment/RegistrationWizardPage.tsx:608:        {/* LAB-FM-QP-05-002 */}
  ```
- `git diff --stat` of the nine files (against HEAD 53b74df; it includes the earlier uncommitted phases 99A-99D in the
  same files, so it is not the size of this phase's change): 9 files, 398 insertions, 85 deletions —
  StaffSection 2 · StaffPage 106 · CalibrationPlanPage 85 · EquipmentDashboardPage 25 · EquipmentDetailPage 163 ·
  RegistrationWizardPage 46 · RetirementPage 4 · UsageLogHistoryPage 25 · UsageLogNewPage 27.
  This phase's own change is the 17 lines above plus the new untracked gate file.

## 6. Where this prompt was wrong
None found. Every line number, old text, hash and count held. One note: `git diff --stat` cannot show this phase alone
because the nine files already had uncommitted changes from earlier phases; the proof of "only 17 lines" is the
before/after table, the unchanged pre-edit MD5s, and the CR/LF counts.

Not done (by design): no browser check (planner's), no commit, no deploy; code comments with codes (E4) and the manual
chapters 6 and 7 untouched.
