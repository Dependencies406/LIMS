# Phase 50H1 correction — RESULT: residual force printed at the resolution converted to the reporting unit

Date: 2026-10-19 · Branch `feature/trace-ui` · Nothing committed, nothing imported, nothing deployed.

**Outcome: done.** The RESID block now prints the residual force with the decimals of r converted to the
reporting unit. The golden result is exactly `0.02333 kN`. The new case h (UUC unit kN) gives the three
strings the prompt names. No STOP condition occurred. No fact in the prompt proved wrong.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

```
git branch --show-current → feature/trace-ui
git worktree list         → C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]   (the only one)
git status                → 298 entries (earlier uncommitted phases, 50H1, and the correction prompt file)
node.exe processes        → six @modelcontextprotocol/server-pdf (npx-cli.js and its index.js, as in 50H1), and two new:
   PID 12480  "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev
   PID 30564  "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
```
The dev server (vite) runs from `C:\Users\seela\Desktop\LIMS-New`, the main project folder. Nothing ran from
`LIMS-New-Backup`. (In 50H1 no dev server was running; this one started since.)

Baseline `npm.cmd test`: **203 files / 3554 tests passed**, as expected.

Line numbers found in `phase50h1ForceCertificateText.test.ts` (located by content): the header table cell
**:32** (the A152 row), `const RESID` **:74**, section g **:387**. The prompt's numbers were right. Line
:388 (`.not.toBe('... mean of reference readings ... = 0.01 kN')`) is the Excel's old wording and stays.
`UUC_TO_N` and `REPORT_TO_N` are both set in `recordEnvironment.ts:157-160`.

## 2. Task 1 — the test changed first, and the failing run

Changed in the test: the header table cell (now "0.02333 kN", with a note "decimals of r in kN"), `RESID`
(:74), the section g assertion (:387), and one new `describe('h. UUC unit kN')` with one case, which
asserts RES, LLV and RESID plus that no entry of any of the 13 blocks is unresolved. The exact diff is in §5.

Run against the OLD block (3 failed, 14 passed):

```
 ×  b. the 49I golden inputs, both directions and Run 3′ ticked > Tension
 ×  b. the 49I golden inputs, both directions and Run 3′ ticked > Compression
 ×  g. where we differ from the Excel Report on purpose > G19/G27 ... A152 machine readings, mean
 ✓  h. UUC unit kN > the Excel A76 / A77 text and A152 value
Expected: "Residual force after unloading (mean of machine readings) = 0.02333 kN"
Received: "Residual force after unloading (mean of machine readings) = 0.02 kN"
```
In b the only line that differs is `RESID` (shown in the diff of the run). Case h already passed against the
old block, as it should: with the UUC unit kN, r in kN is 0.01, which is 2 decimals under both rules. It
guards the other half of the rule.

## 3. Task 2 — the block, and the passing run

In `forceIso7500CertificateTemplate.ts` only `DECIMALS(UUC_RES)` became
`DECIMALS(UUC_RES * UUC_TO_N / REPORT_TO_N)`, plus one comment line. Nothing else in the file changed.

```
 ✓ src/services/__tests__/phase50h1ForceCertificateText.test.ts (17 tests) 88ms
 Test Files  1 passed (1)
      Tests  17 passed (17)
```
Case h gave the three strings exactly. No floating-point surprise (no "1.0 kN"): 0.01 × 1000 / 1000 and
0.01 × 1 / 1000 both give a value whose `NUMTEXT` decimals are 2 and 5.

## 4. The new RESID block text, ONE line, to paste into the builder

164 characters, no line break:

```text
Residual force after unloading (mean of machine readings) = {FIXED(AVERAGE(DIR_IN_Z1, DIR_IN_Z2, DIR_IN_Z3), DECIMALS(UUC_RES * UUC_TO_N / REPORT_TO_N))} {DIR_UNIT}
```

## 5. Full `npm.cmd test` and the exact diffs

```
                     before            after
npm.cmd test         203 files         203 files
                     3554 tests        3555 tests     (+1: case h)
tsc (two files, temporary config in my scratch folder, as in 50H1)   exit 0
```
`npx tsc --noEmit` does not cover files under `__tests__` (tsconfig exclude), so I ran the same separate
check as in 50H1 on both files. One full run, green. (50H1's two full runs showed no flaky test.)

`fixtures/` is untracked, so these are `diff -u` of a copy taken before the change against the file now.

### forceIso7500CertificateTemplate.ts

```diff
--- /c/Users/seela/AppData/Local/Temp/claude/C--Users-seela-Desktop-LIMS-New/19f26441-fd20-4ba7-a713-701a150d18cf/scratchpad/template_before.ts	2026-10-19 09:00:40.815735300 +0700
+++ src/services/__tests__/fixtures/forceIso7500CertificateTemplate.ts	2026-10-19 09:03:19.735690500 +0700
@@ -124,9 +124,10 @@
   [
     'RESID',
     'Residual force',
-    // Z1–Z3 in the reporting unit, as SUMMARY_F0 reads them; printed at the decimals of r.
+    // Z1–Z3 in the reporting unit, as SUMMARY_F0 reads them; printed at the decimals of r
+    // converted to the reporting unit, as the Lower Limit is (50H1 correction).
     'Residual force after unloading (mean of machine readings) = ' +
-      '{FIXED(AVERAGE(DIR_IN_Z1, DIR_IN_Z2, DIR_IN_Z3), DECIMALS(UUC_RES))} {DIR_UNIT}',
+      '{FIXED(AVERAGE(DIR_IN_Z1, DIR_IN_Z2, DIR_IN_Z3), DECIMALS(UUC_RES * UUC_TO_N / REPORT_TO_N))} {DIR_UNIT}',
   ],
   [
     'F0',
```

### phase50h1ForceCertificateText.test.ts

```diff
--- /c/Users/seela/AppData/Local/Temp/claude/C--Users-seela-Desktop-LIMS-New/19f26441-fd20-4ba7-a713-701a150d18cf/scratchpad/test_before.ts	2026-10-19 09:00:40.854672000 +0700
+++ src/services/__tests__/phase50h1ForceCertificateText.test.ts	2026-10-19 09:02:54.755666000 +0700
@@ -29,8 +29,9 @@
  *   | A77        | "... = r × 100 = 1 kN for class 2"             | r converted to the reporting unit:           |
  *   |            |                                                | "... = r × 100 = 0.001 kN for class 2"       |
  *   | A103       | two sentences                                  | the second sentence removed (owner 2026-10-18) |
- *   | A152       | "(mean of reference readings) = 0.01 kN"       | "(mean of machine readings) = 0.02 kN",      |
- *   |            |                                                | the mean of Z1–Z3 in the reporting unit      |
+ *   | A152       | "(mean of reference readings) = 0.01 kN"       | "(mean of machine readings) = 0.02333 kN",   |
+ *   |            |                                                | the mean of Z1–Z3 in the reporting unit,     |
+ *   |            |                                                | decimals of r in kN (50H1 correction)        |
  *
  *   Every other sentence equals the Excel cell exactly (A153–A158, A247).
  */
@@ -71,7 +72,7 @@
 const RES = 'Machine Resolution, r:   0.01 N';
 const LLV = `The Lower Limit of Verification = r ${TIMES} 100 = 0.001 kN for class 2`;
 const FN = `F${SUB_N} = maximum force of the calibrated range = 50 kN.`;
-const RESID = 'Residual force after unloading (mean of machine readings) = 0.02 kN';
+const RESID = 'Residual force after unloading (mean of machine readings) = 0.02333 kN';
 const F0 = `Relative zero error, f${SUB_0} = 0.0600 % (maximum permissible for class 1 = ${PLUS_MINUS}0.1 %)  ${ARROW}  Class 1`;
 const REV_YES = `Reversibility error, v:  determined from the decreasing-force series (Run 3${PRIME}); values listed in the table above.`;
 const REV_NO = `Reversibility error, v:  not determined ${EM_DASH} no decreasing-force series was performed.`;
@@ -384,7 +385,37 @@
     expect(tension.RES).toBe('Machine Resolution, r:   0.01 N');
     expect(tension.RES).not.toBe('Machine Resolution, r:   0.01 kN');
     expect(tension.LLV).toBe(`The Lower Limit of Verification = r ${TIMES} 100 = 0.001 kN for class 2`);
-    expect(tension.RESID).toBe('Residual force after unloading (mean of machine readings) = 0.02 kN');
+    expect(tension.RESID).toBe('Residual force after unloading (mean of machine readings) = 0.02333 kN');
     expect(tension.RESID).not.toBe('Residual force after unloading (mean of reference readings) = 0.01 kN');
   });
 });
+
+// ── h. The same data with the UUC unit kN (50H1 correction) ─────────────────
+
+describe('h. UUC unit kN', () => {
+  it('the Excel A76 / A77 text and A152 value', () => {
+    const env = environmentToEnvMap(
+      environment(),
+      EXCEL.job.reportUnit,
+      { uucResolution: EXCEL.job.uucResolution, uucUnit: 'kN' },
+      { checkboxIds: CHECKBOX_IDS, values: ALL_TICKED },
+      {
+        directionIds: directionIds(FORCE_CERT_TEMPLATE),
+        current: 'T',
+        inputs: { ids: directionInputIds(FORCE_CERT_TEMPLATE), values: zerosOf('Tension') },
+      },
+    );
+    const texts = evaluateMockup(FORCE_CERT_TEMPLATE, rowsOf('Tension'), env, STANDARDS, {}, {
+      DIR_NAME: 'Tension',
+      DIR_UNIT: EXCEL.job.reportUnit,
+      UUC_UNIT: 'kN',
+      REMARK: '',
+    }).texts!;
+    expect({ RES: texts.RES, LLV: texts.LLV, RESID: texts.RESID }).toEqual({
+      RES: { text: 'Machine Resolution, r:   0.01 kN', unresolved: [] },
+      LLV: { text: `The Lower Limit of Verification = r ${TIMES} 100 = 1 kN for class 2`, unresolved: [] },
+      RESID: { text: 'Residual force after unloading (mean of machine readings) = 0.02 kN', unresolved: [] },
+    });
+    expect(Object.values(texts).flatMap((entry) => entry.unresolved)).toEqual([]);
+  });
+});
```

## 6. git status

`git status --short` before and after is identical (298 lines) apart from this RESULT: both changed files
were already untracked (the `fixtures/` folder, and the 50H1 test file), so they show as `??` before and
after. No tracked file changed. Only these files were edited: the RESID block in the template fixture, the
named lines plus case h in the 50H1 test, and this RESULT. Nothing was committed. No import was run.

`docs/PHASE_50H1_RESULT.md` still shows the old RESID text (it is a record of that phase), so §4 and the
test appendix there are out of date for this block. I did not edit it, per the constraints.

## 7. Owner steps

1. Open "Force ISO 7500-1 Rev.2" in the Recorder Template Builder. If you have not imported it yet, import
   it first (the file already holds the new block, so the steps in `PHASE_50H1_RESULT.md` §6 apply unchanged,
   and you then do not need step 2 below).
2. If it is already imported: replace the text of the `RESID` block with the line in §4 and Publish.
3. Test Data → tick Tension, enter zeros → "Show certificate text". With a resolution of 0.01 N and zeros
   of 0.02, 0.02 and 0.03 kN, the residual line reads `... = 0.02333 kN`.
