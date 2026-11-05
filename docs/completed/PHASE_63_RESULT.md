# Phase 63 — Result: Crosshead Displacement (ASTM E2309) recorder template

Date: 2026-10-24. Model: Claude Opus 5.5. Nothing committed. No app code, script, package.json or
Firestore change. The import script was NOT run.

**Outcome:** the template reaches every spec §9 value and every §6 warning with template rules only —
no STOP for an app change. One contradiction in the prompt was found and ruled on by the owner in
session (§5.1): a direction of class N/A shows no ⅓ warning.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

| Check | Result |
|---|---|
| `git branch` | `* feature/trace-ui` (others: feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git worktree list` | one: `C:/Users/seela/Desktop/LIMS-New  b0a48b8 [feature/trace-ui]` |
| `git status` | the expected uncommitted 61A/61B/62 work (21 modified, 16 untracked) — left alone |
| node processes | PID 13096 `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`; PID 19232 `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"`; PIDs 3600, 16736, 6120, 18372 `"C:\Program Files\nodejs\\node.exe" "C:\Program Files\nodejs\\node_modules\npm\bin\npx-cli.js" "-y" "@modelcontextprotocol/server-pdf" "--stdio"` and PIDs 28696, 9840, 15820, 12308 `"node" "C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\.bin\\..\@modelcontextprotocol\server-pdf\dist\index.js" --stdio` (PDF viewer tool, not the app) |
| LIMS-New-Backup | nothing runs from it. The dev server (Vite) runs from `C:\Users\seela\Desktop\LIMS-New` |

## 2. Gate and checks

| | Before | After |
|---|---|---|
| `npx vitest run --testTimeout=30000` | 238 files / 4083 tests, all pass | **239 files / 4110 tests, all pass, exit 0** (+1 file, +27 tests) |
| `npx tsc --noEmit` | exit 0 | exit 0 |
| `npm run build` | — | exit 0, `✓ built in 26.36s` (only the usual chunk-size warning) |

- One earlier "after" run (26 new tests then) also passed every test (239 / 4109), but vitest exited 1
  on an unhandled `[vitest-worker]: Timeout calling "onTaskUpdate"`. It was a load problem: I ran a
  separate tsc at the same time. Run alone, the final suite above had no error. No existing test or
  fixture was modified.

- tsc note: `tsconfig.json` excludes `src/**/__tests__/**`, so the project's tsc covers neither new file.
  I type-checked the two files on their own with a scratch tsconfig (outside the repo) that extends the
  project's and includes only them: **exit 0**, both files listed.
- Anchors in "Context", confirmed by content: Force fixture 12,643 B and test 14,194 B; test STANDARDS
  :55-64, `rowsOf` :66, `environment` :78, `ticks` :92, `recalc` :99; `standardCategories?` types :1200;
  `DMN` equipmentControlService.ts:140; `SummaryField.warning?` types :964-971 (the field itself is :971);
  recordRecalculation.ts `warnings?` :29, `recalculateRecord` :46, pass-through :98; `verifyTemplate`
  :561; `makeStandardKey` :225; `POINTS_WHERE` FORMULA_REFERENCE.md:791. One slip: the Force six
  checks are `forceIso7500Template.ts:28-64`, not :28-63 (line 64 closes INS6).
- Row-limit grep `git grep -n -i "maxRow\|rowLimit" -- src`: 23 hits, all local variables in
  `spreadsheetEngine.ts`, `trebDocumentUtils.ts` and `pdfTemplateRenderer.ts` (grid sizing). **No
  row-limit setting exists.** None added. Spec §1's "at most 20 rows per direction" is not enforced.

## 3. Files

| File | Change |
|---|---|
| `src/services/__tests__/fixtures/crossheadE2309Template.ts` | NEW — `CROSSHEAD_TEMPLATE` and its parts |
| `src/services/__tests__/phase63CrossheadTemplate.test.ts` | NEW — cases a–g, the N/A case and the owner check (27 tests) |
| `docs/PHASE_63_RESULT.md` | NEW — this file |

Nothing else was touched. Scratch scripts used to print the actual values live in the session
scratchpad, outside the repo.

### The template (as prompted, with the §5.1 ruling)
- id `crosshead-astm-e2309`, name `Crosshead Displacement ASTM E2309`, `equipmentTypeId ''`, roundCount 4,
  defaultRowCount 10, allowRowAdd, record number parts `['CHD']`, `standardCategories ['DMN']`, draft, v0.
- Record inputs INS1–INS6 (Force's text, INS5 the owner's displacement text; all `mustBeTicked`), ASC, DES.
  The Thai halves are written as char codes. A scratch check confirmed INS1–4 and INS6 equal Force's
  labels exactly and INS5 equals the prompt's text exactly.
- Directions AS/DS. Rounds `Ascending start`/`end` (ASC), `Descending start`/`end` (DES).
- Custom functions `clsres`, `clserr`, `letter`, `allow`, `llm`, `cmcd`, `up2`. The engine accepted
  every name. Section M: 5 typed + 32 formula columns in the prompt's order. Summary: CLSN, CLS, LL,
  LLW (+warning), T3W (+warning).
- Non-ASCII characters (Thai, ⅓) in values come from `String.fromCharCode`. Other non-ASCII characters
  appear only in comments, as in the Force fixtures. Line endings LF (0 CR bytes).
- `findMissingConversionFactorWarnings` gives `[]` (no `STD_C*` anywhere).

## 4. Case b — actual vs spec §9 (Ascending, CAL-DMN-001, r = 0.01 mm)

App values shown to 6 significant figures. Every value is within half a unit of the spec's printed last
digit. CLS and REPU are exact.

| A | B_avg | E_mm | E% | R% | Res% | Class | u_c mm | k | U mm | U% calc | Printed U% | ν_eff |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 25 | 25.0021 (25.00211) | −0.00232 (−0.00232) | −0.00927914 (−0.0093) | 0.00207982 (0.00208) | 0.04 (0.0400) | A | 0.0185410 (0.01854) | 2.000005 (2.00) | 0.0370821 (0.0371) | 0.148328 (0.148) | 0.36 | 1 000 000 |
| 50 | 49.9977 (49.99766) | 0.00264 (0.00264) | 0.00528028 (0.0053) | 0.000960045 (0.00096) | 0.02 (0.0200) | A | 0.0187512 (0.01875) | 2.000005 | 0.0375024 (0.0375) | 0.0750048 (0.075) | 0.36 | 1 000 000 |
| 75 | 74.961 (74.96100) | 0.03918 (0.03918) | 0.0522673 (0.0523) | 0.000506930 (0.00051) | 0.0133333 (0.0133) | A | 0.0277532 (0.02775) | 2.000005 | 0.0555066 (0.0555) | 0.0740088 (0.074) | 0.21 | 1 000 000 |
| 100 | 99.9284 (99.92842) | 0.07191 (0.07191) | 0.0719617 (0.0720) | 0.000570408 (0.00057) | 0.01 (0.0100) | A | 0.0368288 (0.03683) | 2.000005 | 0.0736578 (0.0737) | 0.0736578 (0.074) | 0.21 | 1 000 000 |
| 125 | 124.918 (124.91826) | 0.08221 (0.08221) | 0.0658113 (0.0658) | 0.000696455 (0.00070) | 0.008 (0.0080) | A | 0.0459343 (0.04593) | 2.000005 | 0.0918688 (0.0919) | 0.0734951 (0.073) | 0.21 | 1 000 000 |
| 150 | 149.931 (149.93102) | 0.06989 (0.06989) | 0.0466151 (0.0466) | 0.000953772 (0.00095) | 0.00666667 (0.0067) | A | 0.0550557 (0.05506) | 2.000005 | 0.110112 (0.1101) | 0.0734077 (0.073) | 0.21 | 1 000 000 |
| 175 | 174.957 (174.95659) | 0.05285 (0.05285) | 0.0302091 (0.0302) | 0.0157748 (0.01577) | 0.00571429 (0.0057) | A | 0.0648221 (0.06482) | **2.000485** (2.00) | 0.129676 (0.1297) | 0.0741004 (0.074) | 0.21 | **5 186.6** |
| 200 | 199.944 (199.94422) | 0.0564 (0.05640) | 0.0282080 (0.0282) | 0.000510142 (0.00051) | 0.005 (0.0050) | A | 0.0733173 (0.07332) | 2.000005 | 0.146635 (0.1466) | 0.0733175 (0.073) | 0.21 | 1 000 000 |
| 225 | 224.916 (224.91591) | 0.08426 (0.08426) | 0.0374629 (0.0375) | 0.000151168 (0.00015) | 0.00444444 (0.0044) | A | 0.0824545 (0.08245) | 2.000005 | 0.164909 (0.1649) | 0.0732930 (0.073) | 0.21 | 1 000 000 |
| 275 | 274.868 (274.86768) | 0.13264 (0.13264) | 0.0482560 (0.0483) | 0.000192820 (0.00019) | 0.00363636 (0.0036) | A | 0.100737 (0.10074) | 2.000005 | 0.201474 (0.2015) | 0.0732634 (0.073) | 0.21 | 1 000 000 |
| 300 | 299.883 (299.88266) | 0.11772 (0.11772) | 0.0392554 (0.0393) | 0.000326794 (0.00033) | 0.00333333 (0.0033) | A | 0.109881 (0.10988) | 2.000005 | 0.219762 (0.2198) | 0.0732540 (0.073) | 0.21 | 1 000 000 |

(spec §9 in brackets). The test compares B_avg against the spec's 5 decimals: for example 25 → 25.0021067
vs 25.00211, which is within 0.000005.
Summary: CLSN 1, CLS `A`, LL **4** (exactly), LLW 0, T3W 0, `warnings` `{}`. Descending (case c) gives
identical row and summary results.

Other cases, all passing: (d) synthetic standard k1 0.01, rows 2/3/25 mm → class A, LL 4,
`2, 3 mm are below the Lower Limit 4 mm` and `at 2, 3 mm the standard's U exceeds 1/3 of the allowed
error`; plus the N/A case from §5.1. (e) PT 2, B 2.02/2.02/2.02: |e| 0.02 mm ≤ 0.025 but |e%| 0.990 >
0.5 → class A. (f) PT 10, B 9.99/10.02/10.00: run 1 is the signed maximum (+0.1001 %), but run 2
(−0.1996 %) has the largest |e%| → RUN 2, EP −0.1996 %, EMM −0.02 mm. (g) up2: 0.148 → 0.15, 0.14 → 0.14,
0.07 → 0.07, 0.0731 → 0.074, through the template's own `up2` in a one-column probe template.

## 5. Statements in the prompt or spec found wrong or incomplete

1. **T3W contradicted the N/A rule (the error, ruled in session).** The prompt says "Direction class
   N/A: no LL ("-") and no LL or ⅓ warning". Its T3W formula `col_max(M_T3)` does not do that. With a
   2 mm clean row and a 50 mm row with a 5 mm error, the engine gave CLS `N/A` and LL `-`, but T3W 1 and
   the warning "at 2 mm the standard's U exceeds 1/3 of the allowed error". **Owner ruling (2026-10-24,
   in session): hide it.** T3W is now `0 if SUMMARY_CLSN >= 99 else col_max(M_T3)`, guarded like LLW.
   Case d has a test for it.
2. **The import command in Task 4 is incomplete.** `--export` and `--equipment-type` alone are refused:
   `parseArgs` also requires `--file` and `--by` (importRecorderTemplate.ts:77-112, USAGE :74-75). §6 gives
   the full command.
3. Anchor slip: the Force six checks are `forceIso7500Template.ts:28-64`, not :28-63.
4. Spec §1 "at most 20 rows per direction": no such setting exists (§2), so the limit is not enforced.
   As instructed, none was added.
5. Seen, not changed (outside this phase): the reference-standard **range check** never warns for a
   DMN standard. `checkOptionWarnings` (referenceStandardOptions.ts:225-230) converts through
   `forceUnitToNewtons`, which is `null` for `mm`, so it stays silent by design ("cannot convert"). A
   displacement outside CAL-DMN-001's calibrated range would get no amber "out of range" line. If that
   check is wanted for displacement, it needs its own phase.
6. Confirmed true, for the record: row 175 ν ≈ 5187 (5 186.6) and k = 2.00048 (2.000485); every other row
   is capped at 1 000 000, where k = 2.0000049 (not exactly 2, as PHASE_60_RESULT §1 B says); LL = 400 × 0.01
   is exactly 4 in floating point; `INT` is floor (builtins.ts:65), which `up2` needs.
7. Where warnings show: the ⅓ and LL warnings appear on the **record page only**. The Builder's Test
   Data tab does not show them (Phase 62 ruling, `showSummaryWarnings` opt-in). So the owner check
   below cannot show a warning. Case d proves the texts.

## 6. Owner check (ภาษาไทย)

ต้องตั้งค่า CAL-DMN-001 ใน Equipment Control ให้เสร็จก่อน (Category DMN, Reference standard, Conversion
Equation degree 1 C0 = 0 C1 = 1 Output Unit mm, Constants 0.0034 / 0.01 / 0.031 / 0.062) ตามตารางใน
"Done when" ข้อ 2 ของ prompt

1. เปิด PowerShell ที่ `C:\Users\seela\Desktop\LIMS-New` แล้วตั้ง key (ใส่ชื่อไฟล์ key ของคุณเอง):
   ```
   $env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\seela\keys\your-key-file.json"
   ```
2. รันแบบรายงานก่อน (ยังไม่เขียนอะไร) โดยแก้ `your.email@example.com` เป็นอีเมลที่ใช้ login LIMS:
   ```
   npm.cmd run import:template -- --file src/services/__tests__/fixtures/crossheadE2309Template.ts --export CROSSHEAD_TEMPLATE --equipment-type "Universal Testing Machine" --by your.email@example.com
   ```
   ต้องเห็น `Template: Crosshead Displacement ASTM E2309`, `Status / version: draft / 0`, `Columns: 37`,
   `Custom functions: 7`, `Summary fields: 5`, `Rounds: 4 (labelled settings: 4)`, `Record inputs: 8`,
   `Directions: 2`, `Direction inputs: 0` และบรรทัดสุดท้าย `Report only - nothing written.`
3. ถ้าถูกต้อง รันคำสั่งเดิมโดยเติม ` --apply` ท้ายคำสั่ง แล้วต้องเห็น `Written: recorderTemplates/... (draft). Not published.`
   (เลือก "Universal Testing Machine" ได้โดยไม่มีผลอะไร เพราะ template ที่เป็น draft ไม่ถูกใช้กับ record ใด ๆ
   ดูหมายเหตุ "Do NOT attach…" ใน docs/completed/PHASE_49I_RESULT.md) **ห้ามกด Publish**
4. ใน LIMS ไปที่ Settings → **Recorder Templates** ต้องเห็น "Crosshead Displacement ASTM E2309" สถานะ draft แล้วเปิดเข้าไป
5. ไปแท็บ **Test Data** ในช่อง **Job item (for testing)** ใส่ **Resolution** = `0.01` และ **Unit** = `mm`
6. ติ๊ก **Ascending performed** (ช่องตรวจ INS1–INS6 และอุณหภูมิไม่ต้องกรอกสำหรับการทดสอบนี้) จะมีตาราง Ascending ขึ้นมา
7. แถวที่ 1: คอลัมน์ **Machine reading A (mm)** = `25`, **Standard** = เลือก CAL-DMN-001,
   **Standard reading 1 (mm)** = `25.0018`, **Standard reading 2 (mm)** = `25.0022`, **Standard reading 3 (mm)** = `25.00232`
8. กด **+ Add Row** แล้วพิมพ์แถวที่ 2: `50`, เลือก CAL-DMN-001, `49.99736`, `49.99778`, `49.99784`
9. ในตาราง ต้องเห็นคอลัมน์ **Class** = `A` ทั้งสองแถว และ **Reported U (%)** = `0.36` ทั้งสองแถว
10. เปิดแท็บ **Summary** ด้านล่างของตาราง ต้องเห็น **Direction class** = `A` และ **Lower Limit of Verification (mm)** = `4`
    (และ **Points below the Lower Limit** = `0`, **Standard U over ⅓ of the allowed error** = `0`)
11. ถ้าค่าใดไม่ตรง ให้แจ้งค่าที่เห็นมา ไม่ต้องแก้ template เอง (คำเตือน ⅓ และ Lower Limit จะไม่ขึ้นใน Test Data
    ขึ้นเฉพาะหน้า record ตามที่ตัดสินไว้ใน Phase 62)

ค่าในข้อ 9–10 มาจาก test (case b ให้ผลแต่ละแถวแบบเดียวกัน และ test "owner check" ให้ผลกับสองแถวนี้อย่างเดียว)
