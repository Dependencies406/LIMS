# Phase 64A2 — Result: Crosshead temperature per run (3 runs per direction), certificate line as Force

Built 2026-10-26. Nothing committed, nothing imported, nothing published.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

```
git branch            → * feature/trace-ui   (others: feature/analysis-module, feature/calculation-trace,
                         feature/ci-test-gate, feature/data-recorder, master,
                         recovery-before-20251128-113145, recovery/20251128-115142)
git worktree list     → C:/Users/seela/Desktop/LIMS-New  b0a48b8 [feature/trace-ui]   (one worktree only)
git status            → 24 modified + 32 untracked, all from earlier phases (full list in §8)
node processes        →
  12840  "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
  11512  "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev
  30920, 13124, 4600, 26364, 27404, 22560  @modelcontextprotocol/server-pdf (npx cache, not the app)
```

The dev server (vite, PID 12840) runs from `C:\Users\seela\Desktop\LIMS-New`. Nothing runs from
`LIMS-New-Backup`. Branch as expected: `feature/trace-ui`.

## 2. Tests and checks

| | Before | After |
|---|---|---|
| `npx vitest run --testTimeout=30000` | 244 files / 4157 tests, all pass (see note) | **245 files / 4162 tests, all pass** (+1 file, +5 tests; see note) |
| The two changed/new tests + the three Phase 63 tests that must not change | — | 5 files / 73 tests, all pass |
| Scratch-tsconfig type check of the four files | — | **exit 0** |
| `npm.cmd run build` | — | **exit 0**, `✓ built in 35.31s` (only the usual chunk-size warning) |

+5 tests = the new file's 5. The 64A test still has 21 tests (none added or removed).
`phase63CrossheadTemplate.test.ts`, `phase63aReportUnit.test.ts` and `phase63aReportUnitBox.test.tsx` were not
edited and pass.

Note on the baseline: all 244 files / 4157 tests passed, but vitest exited 1 because of one
`Error: [vitest-worker]: Timeout calling "onTaskUpdate"` ("Vitest caught 1 unhandled error") — a worker
RPC timeout, not a test failure; no test is named in it. The after run shows the same single
`Timeout calling "onTaskUpdate"` error, again with every test passing and no `FAIL` / `×` line in the output.
It was there before this phase, so it is not caused by it.

The suite, tsc and build were run one after another, never at the same time.

### Task 1 gate

**a. `grep -n "ENV_TEMP" src/services/__tests__/fixtures/crossheadE2309Template.ts`** → no output, grep exit 1
(no hit). No formula in the recorder template reads a temperature, so renumbering the rounds changes no
calculation.

**b. Failing first.** The new test and the 64A test edits were written before either template was touched,
then run against the unchanged templates:

```
   × a. the environment rounds > roundCount is 12
   × a. the environment rounds > the 12 rounds are Run 1-3 start/end per direction, Ascending first
   ✓ b. Verify > verifyTemplate(CROSSHEAD_TEMPLATE) is []
   ✓ b. Verify > verifyTemplate(CROSSHEAD_CERT_TEMPLATE) is []
   ✓ c. no Run 3′ > no round label contains ′ and no record input is REV
   ...
   × b. SCS-CAL-26040, both directions ticked, rounds 1-12 = 26.4 °C, no remark > Ascending
   × b. SCS-CAL-26040, both directions ticked, rounds 1-12 = 26.4 °C, no remark > Descending (same rows)
   × c. ... > Ascending: the mean 26.45 rounds half away from zero to 26.5 ...
   × c. ... > Descending: the mean of rounds 7-12, 25.2; 25.6 - 25.2 = 0.4 is the larger
   × d. ... > only Ascending, rounds 7-12 not recorded
   × d. ... > only Descending, rounds 1-6 not recorded
   × owner check: Test Data, only Ascending ticked, ... rounds 1-6 = 26.4, 26.5, 26.4, 26.5, 26.4, 26.5
AssertionError: expected 4 to be 12
AssertionError: expected 'Ascending: Temperature 26.5 ± 2 °C' to be 'Ascending: Temperature 26.5 ± 0.1 °C'
AssertionError: expected 'Descending: Temperature 26.5 ± 2 °C' to be 'Descending: Temperature 25.2 ± 0.4 °C'
AssertionError: expected 'Ascending: Temperature 26.4 ± 2 °C' to be 'Ascending: Temperature 26.4 ± 0.0 °C'
AssertionError: expected { id: 'ENV', …(1) } to deeply equal { id: 'ENV', unresolved: [] }   (only Descending:
   the old template read rounds 3-4, which that case leaves out)
 Test Files  2 failed (2)
      Tests  9 failed | 17 passed (26)
```

Every failure is the round count or the ENV sentence; cases a, e, f, g, h and the template-shape checks
passed unchanged. After Task 2: **26 / 26 pass**.

**AVERAGE in the engine** (`src/modules/recorder/formula/builtins.ts` :95-99) is
`args.reduce((sum, v) => sum + v, 0) / args.length` — left to right from 0, the same order as the test's
`(26.4 + 26.5 + 26.4 + 26.5 + 26.4 + 26.5) / 6`, which is exactly `26.45` in JS (checked with node:
sum 158.7, mean 26.45). Case c passes, so the engine gives 26.45 → ROUND → 26.5. No STOP.

The Force-style mean ± half-spread needed nothing new: `ROUND`, `AVERAGE`, `MAX`, `MIN`, `FIXED` and
`X if c else Y` inside `{…}` already work (Force uses the same text). No formula-engine or PDF code was
touched.

### Scratch type check

`tsconfig.json` excludes `src/**/__tests__/**`, so the project's tsc covers none of the four files. A scratch
tsconfig outside the repo
(`C:\Users\seela\AppData\Local\Temp\claude\C--Users-seela-Desktop-LIMS-New\c5b5f28e-3020-428b-95b4-4eb33c35fd34\scratchpad\tsconfig.phase64a2.json`)
extends the project's and lists only the four files (`"files": [the four]`, `"include": []`, `"exclude": []`):
**exit 0**, no output. `--listFilesOnly` shows all four files were checked.

## 3. What changed

- `src/services/__tests__/fixtures/crossheadE2309Template.ts` — `CROSSHEAD_ENVIRONMENT_ROUNDS` 4 → 12 entries,
  `roundCount: 4` → `12`, the two comments above the rounds. Nothing else.
- `src/services/__tests__/fixtures/crossheadE2309CertificateTemplate.ts` — the `mean` helper replaced by
  Force's `R` / `rounds` / `byDirection` / `mean` / `halfSpread` (without the `REC_REV` branch), the ENV text,
  and its comment. ± and ° stay `PLUS_MINUS` / `DEGREE` (`String.fromCharCode`). Nothing else.
- `src/services/__tests__/phase64aCrossheadCertificateText.test.ts` — temperature parts only (diff in §6).
- `src/services/__tests__/phase64a2CrossheadRunTemperatures.test.ts` — new (Task 4: a, b, c).

### The 12 round labels (printed from the built `CROSSHEAD_CERT_TEMPLATE`, scratch script)

```
roundCount 12
1	Ascending Run 1 start	ASC
2	Ascending Run 1 end	ASC
3	Ascending Run 2 start	ASC
4	Ascending Run 2 end	ASC
5	Ascending Run 3 start	ASC
6	Ascending Run 3 end	ASC
7	Descending Run 1 start	DES
8	Descending Run 1 end	DES
9	Descending Run 2 start	DES
10	Descending Run 2 end	DES
11	Descending Run 3 start	DES
12	Descending Run 3 end	DES
```

(columns: round, label, requiredWhen)

## 4. The ENV text as built

Printed from `CROSSHEAD_CERT_TEMPLATE.reportBlocks` (block `ENV`) by a scratch script run with tsx, not
hand-copied. One line in the template; wrapped here only at the `if`/`else` for reading — the `±` is U+00B1
and the `°` U+00B0 (bytes `302 261` and `302 260` in the printed file):

```text
{DIR_NAME}: Temperature {FIXED(ROUND(AVERAGE(ENV_TEMP_R1, ENV_TEMP_R2, ENV_TEMP_R3, ENV_TEMP_R4, ENV_TEMP_R5, ENV_TEMP_R6), 1) if DIR_IS_AS == 1 else ROUND(AVERAGE(ENV_TEMP_R7, ENV_TEMP_R8, ENV_TEMP_R9, ENV_TEMP_R10, ENV_TEMP_R11, ENV_TEMP_R12), 1), 1)} ± {FIXED(ROUND(MAX(MAX(ENV_TEMP_R1, ENV_TEMP_R2, ENV_TEMP_R3, ENV_TEMP_R4, ENV_TEMP_R5, ENV_TEMP_R6) - ROUND(AVERAGE(ENV_TEMP_R1, ENV_TEMP_R2, ENV_TEMP_R3, ENV_TEMP_R4, ENV_TEMP_R5, ENV_TEMP_R6), 1), ROUND(AVERAGE(ENV_TEMP_R1, ENV_TEMP_R2, ENV_TEMP_R3, ENV_TEMP_R4, ENV_TEMP_R5, ENV_TEMP_R6), 1) - MIN(ENV_TEMP_R1, ENV_TEMP_R2, ENV_TEMP_R3, ENV_TEMP_R4, ENV_TEMP_R5, ENV_TEMP_R6)), 1) if DIR_IS_AS == 1 else ROUND(MAX(MAX(ENV_TEMP_R7, ENV_TEMP_R8, ENV_TEMP_R9, ENV_TEMP_R10, ENV_TEMP_R11, ENV_TEMP_R12) - ROUND(AVERAGE(ENV_TEMP_R7, ENV_TEMP_R8, ENV_TEMP_R9, ENV_TEMP_R10, ENV_TEMP_R11, ENV_TEMP_R12), 1), ROUND(AVERAGE(ENV_TEMP_R7, ENV_TEMP_R8, ENV_TEMP_R9, ENV_TEMP_R10, ENV_TEMP_R11, ENV_TEMP_R12), 1) - MIN(ENV_TEMP_R7, ENV_TEMP_R8, ENV_TEMP_R9, ENV_TEMP_R10, ENV_TEMP_R11, ENV_TEMP_R12)), 1), 1)} °C
```

Ascending reads only rounds 1-6 and Descending only rounds 7-12 (the branch is on `DIR_IS_AS`), so a
direction that is not ticked, with its rounds not typed, never makes the other direction's sentence
unresolved (case d proves both ways).

## 5. What the tests prove (every ENV string of Task 3, all equal)

| Case | Rounds | ENV |
|---|---|---|
| characters | — | `ENV('Ascending', '26.4', '0.0')` contains ` 26.4 ± 0.0 °C` |
| b, Ascending | 1-12 = 26.4 | `Ascending: Temperature 26.4 ± 0.0 °C` |
| b, Descending | 1-12 = 26.4 | `Descending: Temperature 26.4 ± 0.0 °C` |
| c, Ascending | 1-6 = 26.4, 26.5, 26.4, 26.5, 26.4, 26.5 (raw mean asserted = 26.45) | `Ascending: Temperature 26.5 ± 0.1 °C` |
| c, Descending | 7-12 = 25.0, 25.1, 25.1, 25.2, 25.2, 25.6 | `Descending: Temperature 25.2 ± 0.4 °C` |
| d, only ASC | 1-6 = 26.4, rounds 7-12 left out | `Ascending: Temperature 26.4 ± 0.0 °C` |
| d, only DES | 7-12 = 26.4, rounds 1-6 left out | `Descending: Temperature 26.4 ± 0.0 °C` |
| owner check | 1-6 = 26.4, 26.5, 26.4, 26.5, 26.4, 26.5, rounds 7-12 left out | `Ascending: Temperature 26.5 ± 0.1 °C` |

Every case also checks no block is `[unresolved]` (`textsOf`). New test: roundCount 12, the 12
`{ label, requiredWhen }` entries in order, `verifyTemplate` [] for both templates, no `′` in a label, no `REV`
record input.

## 6. Diff of phase64aCrossheadCertificateText.test.ts

The file is untracked (`??`, never committed), so `git diff` cannot show it. The original was rebuilt by
reversing this phase's exact edits on a scratch copy; the rebuilt original is **17,297 bytes**, the size the
prompt states for the file before this phase (the two fixtures rebuild to 13,785 and 3,237 bytes, also
exactly the prompt's sizes). `git diff --no-index -U1 <rebuilt original> <file now>`:

```diff
@@ -9,4 +9,5 @@
  *   a. Verify accepts it
- *   b. SCS-CAL-26040, both directions ticked, rounds 1-4 = 26.4 °C: every block
- *   c. a mean temperature that ends in 5 rounds half away from zero (Excel ROUND)
+ *   b. SCS-CAL-26040, both directions ticked, rounds 1-12 = 26.4 °C: every block
+ *   c. a mean temperature that ends in 5 rounds half away from zero (Excel ROUND);
+ *      the ± part is the larger distance from the mean to the highest or lowest round
  *   d. only one direction ticked, the other direction's rounds not recorded
@@ -32,4 +33,6 @@
  *   |            |                                               | e.g. "Ascending: 25-300 mm"                    |
- *   | D26        | temperature and humidity                      | humidity removed (owner 2026-10-22):           |
- *   |            |                                               | "Ascending: Temperature 26.4 ± 2 °C"           |
+ *   | D26        | temperature and humidity                      | humidity removed (owner 2026-10-22); mean ±    |
+ *   |            |                                               | half-spread of the direction's six rounds, as  |
+ *   |            |                                               | Force (owner 2026-10-26):                      |
+ *   |            |                                               | "Ascending: Temperature 26.5 ± 0.1 °C"         |
  *   | B68        | fixed "r * 400  = … for class A"              | class and multiplier from the direction's      |
@@ -62,3 +65,4 @@ const BLOCK_IDS = ['MODE', 'RANGE', 'ENV', 'RES', 'LLV', 'REM'];
 
-const ENV = (name: string, mean: string) => `${name}: Temperature ${mean} ${PLUS_MINUS} 2 ${DEGREE}C`;
+const ENV = (name: string, mean: string, spread: string) =>
+  `${name}: Temperature ${mean} ${PLUS_MINUS} ${spread} ${DEGREE}C`;
 const RES = 'Machine Resolution: 0.01 mm';
@@ -108,4 +112,4 @@ interface Variation {
   rows?: RecordRow[];
-  /** Rounds 1-4 (Ascending start/end, Descending start/end), °C; default all 26.4 (§9). */
-  temperatures?: [number, number, number, number];
+  /** Rounds 1-12 (Ascending Run 1-3 start/end, then Descending Run 1-3 start/end), °C; default all 26.4 (§9). */
+  temperatures?: number[];
   /** Rounds not recorded. */
@@ -119,3 +123,3 @@ interface Variation {
 function environment(variation: Variation): RoundEnvironment[] {
-  const temperatures = variation.temperatures ?? [26.4, 26.4, 26.4, 26.4];
+  const temperatures = variation.temperatures ?? Array.from({ length: 12 }, () => 26.4);
   return temperatures
@@ -155,3 +159,3 @@ it('the expected sentences use the stated code points and spacing', () => {
   expect([TIMES, PLUS_MINUS, DEGREE].map((c) => c.codePointAt(0))).toEqual([0xd7, 0xb1, 0xb0]);
-  expect(ENV('Ascending', '26.4')).toContain(` 26.4 ${PLUS_MINUS} 2 ${DEGREE}C`);
+  expect(ENV('Ascending', '26.4', '0.0')).toContain(` 26.4 ${PLUS_MINUS} 0.0 ${DEGREE}C`);
   expect(LLV('400', '4', 'A')).toContain(`= r ${TIMES} 400 = 4 mm for`);
@@ -159,3 +163,3 @@ it('the expected sentences use the stated code points and spacing', () => {
   const allowed = new Set([TIMES, PLUS_MINUS, DEGREE]);
-  for (const sentence of [ENV('Ascending', '26.4'), RES, LLV('400', '4', 'A')]) {
+  for (const sentence of [ENV('Ascending', '26.4', '0.0'), RES, LLV('400', '4', 'A')]) {
     expect([...sentence].filter((c) => c.charCodeAt(0) > 127 && !allowed.has(c))).toEqual([]);
@@ -205,3 +209,3 @@ describe('a. Verify', () => {
 
-describe('b. SCS-CAL-26040, both directions ticked, rounds 1-4 = 26.4 °C, no remark', () => {
+describe('b. SCS-CAL-26040, both directions ticked, rounds 1-12 = 26.4 °C, no remark', () => {
   const COMMON = { RES, LLV: LLV('400', '4', 'A'), REM: '' };
@@ -212,3 +216,3 @@ describe('b. SCS-CAL-26040, both directions ticked, rounds 1-4 = 26.4 °C, no re
       RANGE: 'Ascending: 25-300 mm',
-      ENV: ENV('Ascending', '26.4'),
+      ENV: ENV('Ascending', '26.4', '0.0'),
       ...COMMON,
@@ -221,3 +225,3 @@ describe('b. SCS-CAL-26040, both directions ticked, rounds 1-4 = 26.4 °C, no re
       RANGE: 'Descending: 25-300 mm',
-      ENV: ENV('Descending', '26.4'),
+      ENV: ENV('Descending', '26.4', '0.0'),
       ...COMMON,
@@ -236,12 +240,15 @@ describe('b. SCS-CAL-26040, both directions ticked, rounds 1-4 = 26.4 °C, no re
 
-describe('c. rounds 26.4, 26.5, 25.0, 25.2', () => {
-  const variation: Variation = { temperatures: [26.4, 26.5, 25.0, 25.2] };
+describe('c. rounds 1-6 = 26.4, 26.5, 26.4, 26.5, 26.4, 26.5; rounds 7-12 = 25.0, 25.1, 25.1, 25.2, 25.2, 25.6', () => {
+  const variation: Variation = {
+    temperatures: [26.4, 26.5, 26.4, 26.5, 26.4, 26.5, 25.0, 25.1, 25.1, 25.2, 25.2, 25.6],
+  };
 
-  it('Ascending: the mean 26.45 rounds half away from zero to 26.5, as Excel ROUND', () => {
-    expect((26.4 + 26.5) / 2).toBe(26.45);
-    expect(textsOf('AS', variation).ENV).toBe(ENV('Ascending', '26.5'));
+  it('Ascending: the mean 26.45 rounds half away from zero to 26.5, as Excel ROUND; 26.5 - 26.4 = 0.1 is the larger', () => {
+    // Summed left to right, as AVERAGE does.
+    expect((26.4 + 26.5 + 26.4 + 26.5 + 26.4 + 26.5) / 6).toBe(26.45);
+    expect(textsOf('AS', variation).ENV).toBe(ENV('Ascending', '26.5', '0.1'));
   });
 
-  it('Descending: the mean of rounds 3 and 4, 25.1', () => {
-    expect(textsOf('DS', variation).ENV).toBe(ENV('Descending', '25.1'));
+  it('Descending: the mean of rounds 7-12, 25.2; 25.6 - 25.2 = 0.4 is the larger', () => {
+    expect(textsOf('DS', variation).ENV).toBe(ENV('Descending', '25.2', '0.4'));
   });
@@ -252,12 +259,12 @@ describe('c. rounds 26.4, 26.5, 25.0, 25.2', () => {
 describe("d. only one direction ticked, the other direction's rounds not recorded", () => {
-  it('only Ascending, rounds 3-4 not recorded', () => {
-    const texts = textsOf('AS', { ticked: { DES: false }, leaveOut: [3, 4] });
+  it('only Ascending, rounds 7-12 not recorded', () => {
+    const texts = textsOf('AS', { ticked: { DES: false }, leaveOut: [7, 8, 9, 10, 11, 12] });
     expect(texts.MODE).toBe('Ascending');
-    expect(texts.ENV).toBe(ENV('Ascending', '26.4'));
+    expect(texts.ENV).toBe(ENV('Ascending', '26.4', '0.0'));
   });
 
-  it('only Descending, rounds 1-2 not recorded', () => {
-    const texts = textsOf('DS', { ticked: { ASC: false }, leaveOut: [1, 2] });
+  it('only Descending, rounds 1-6 not recorded', () => {
+    const texts = textsOf('DS', { ticked: { ASC: false }, leaveOut: [1, 2, 3, 4, 5, 6] });
     expect(texts.MODE).toBe('Descending');
-    expect(texts.ENV).toBe(ENV('Descending', '26.4'));
+    expect(texts.ENV).toBe(ENV('Descending', '26.4', '0.0'));
   });
@@ -341,5 +348,5 @@ describe('h. buildTemplateDocument', () => {
 
-describe('owner check: Test Data, only Ascending ticked, the 25 mm and 50 mm rows, rounds 1-2 = 26.4', () => {
+describe('owner check: Test Data, only Ascending ticked, the 25 mm and 50 mm rows, rounds 1-6 = 26.4, 26.5, 26.4, 26.5, 26.4, 26.5', () => {
   it('the six sentences', () => {
-    // Test Data: only "Ascending performed" ticked (INS1-6 left blank), rounds 3-4 not typed.
+    // Test Data: only "Ascending performed" ticked (INS1-6 left blank), rounds 7-12 not typed.
     const nothingTicked = Object.fromEntries(CHECKBOX_IDS.map((id) => [id, false]));
@@ -348,3 +355,4 @@ describe('owner check: Test Data, only Ascending ticked, the 25 mm and 50 mm row
       ticked: { ...nothingTicked, ASC: true },
-      leaveOut: [3, 4],
+      temperatures: [26.4, 26.5, 26.4, 26.5, 26.4, 26.5],
+      leaveOut: [7, 8, 9, 10, 11, 12],
     });
@@ -353,3 +361,3 @@ describe('owner check: Test Data, only Ascending ticked, the 25 mm and 50 mm row
       RANGE: 'Ascending: 25-50 mm',
-      ENV: ENV('Ascending', '26.4'),
+      ENV: ENV('Ascending', '26.5', '0.1'),
       RES,
```

Only the header list, the D26 table row, the ENV helper, `Variation.temperatures` and `environment()`'s
default, the characters check, and the ENV expectations/titles/comments of b, c, d and the owner check
changed. Cases a, e, f, g, h, the harness, STANDARDS, SPEC_INPUTS and rowsOf are untouched.

## 7. Owner steps (ภาษาไทย) — ห้ามรัน `--apply` ก่อนตรวจรายงาน และห้ามกด Publish

ต้องมีอุปกรณ์ CAL-DMN-001 ตั้งค่าไว้แล้วตาม Phase 63 (ใช้ใน Test Data ข้อ 6)

1. **ลบ draft เก่า** ใน LIMS ไปที่ Settings → **Recorder Templates** หา "Crosshead Displacement ASTM E2309"
   (draft ของ Phase 64A ที่มีอุณหภูมิ 4 รอบ) แล้วลบทิ้งเอง ถ้ายังไม่ลบ สคริปต์ในข้อ 3 จะหยุดและแจ้ง
   `A recorder template named 'Crosshead Displacement ASTM E2309' already exists, so nothing is created:`
   โดยไม่เขียนอะไร
2. เปิด PowerShell ที่ `C:\Users\seela\Desktop\LIMS-New` แล้วตั้ง key (ใส่ชื่อไฟล์ key ของคุณเอง):
   ```
   $env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\seela\keys\your-key-file.json"
   ```
3. รันแบบรายงานก่อน (ยังไม่เขียนอะไร) โดยแก้ `your.email@example.com` เป็นอีเมลที่ใช้ login LIMS:
   ```
   npm.cmd run import:template -- --file src/services/__tests__/fixtures/crossheadE2309CertificateTemplate.ts --export CROSSHEAD_CERT_TEMPLATE --equipment-type "UTM-Crosshead Displacement" --by your.email@example.com
   ```
   ต้องเห็น (บรรทัด **Rounds ต้องเป็น 12** — ถ้ายังเป็น 4 แปลว่าไฟล์ไม่ใช่ฉบับนี้ ให้หยุด):
   ```
   Template:          Crosshead Displacement ASTM E2309
   Equipment type:    UTM-Crosshead Displacement (id ...)
   Status / version:  draft / 0
   Sections:          1
   Columns:           37
   Custom functions:  7
   Summary fields:    5
   Rounds:            12 (labelled settings: 12)
   Record inputs:     8
   Directions:        2
   Direction inputs:  0
   Report only - nothing written. Add --apply to write.
   ```
   (บรรทัด `createdBy:` อยู่ระหว่าง Equipment type กับ Status ด้วย แสดง uid และอีเมลที่ใส่)
   ถ้าขึ้น `Equipment type 'UTM-Crosshead Displacement': 0 active match(es)` สคริปต์หยุดและไม่เขียนอะไร
   ให้ตรวจชื่อชนิดอุปกรณ์ใน LIMS ว่าสะกดตรงกันทุกตัว และเป็นชนิดที่ active
4. ถ้าถูกต้อง รันคำสั่งเดิมโดยเติม ` --apply` ท้ายคำสั่ง ต้องเห็นบรรทัดเดิมทั้งหมด และบรรทัดสุดท้าย
   `Written: recorderTemplates/... (draft). Not published.`
5. ใน LIMS ไปที่ Settings → **Recorder Templates** ต้องเห็น "Crosshead Displacement ASTM E2309" สถานะ draft
   แล้วเปิดเข้าไป ไปแท็บ **Test Data**
6. ในช่อง **Job item (for testing)** ใส่ **Resolution** = `0.01` และ **Unit** = `mm`
   แล้วติ๊ก **Ascending performed** อย่างเดียว (ช่องตรวจ INS1–INS6 ไม่ต้องติ๊ก)
   - **กล่องอุณหภูมิ (Environment Condition)** ต้องมี **12 ช่อง** เรียงเป็นสองแถว:
     - แถว **Before (°C)** (รอบเลขคี่ = ต้น run): `Ascending Run 1 start` (ENV_TEMP_R1),
       `Ascending Run 2 start` (R3), `Ascending Run 3 start` (R5), `Descending Run 1 start` (R7),
       `Descending Run 2 start` (R9), `Descending Run 3 start` (R11)
     - แถว **After (°C)** (รอบเลขคู่ = ท้าย run): `Ascending Run 1 end` (R2), `Ascending Run 2 end` (R4),
       `Ascending Run 3 end` (R6), `Descending Run 1 end` (R8), `Descending Run 2 end` (R10),
       `Descending Run 3 end` (R12)
     - ใต้ชื่อแต่ละช่องมีตัวหนังสือสีเทาเล็ก `ENV_TEMP_R1` … `ENV_TEMP_R12`
     - เมื่อติ๊ก Ascending อย่างเดียว: ช่อง **Ascending ทั้งหก** เป็นสีเหลือง พิมพ์ได้
       ช่อง **Descending ทั้งหก** (R7–R12) เป็น **สีเทา กดไม่ได้** แสดง `–` ชื่อหัวช่องเป็นสีเทาจาง
       และเมื่อชี้เมาส์ขึ้น `Not needed: its box is not ticked`
     - ด้านซ้ายขึ้น `0 of 6 round(s) recorded` และหายไปเมื่อกรอกครบหกช่อง
   - **กรอกอุณหภูมิ**: แถว Before ช่อง Ascending ทั้งสาม (Run 1/2/3 start) = `26.4`
     แถว After ช่อง Ascending ทั้งสาม (Run 1/2/3 end) = `26.5`
     (คือรอบ 1–6 = 26.4, 26.5, 26.4, 26.5, 26.4, 26.5)
   - แถวที่ 1: **Machine reading A (mm)** = `25`, **Standard** = CAL-DMN-001, `25.0018`, `25.0022`, `25.00232`
   - กด **+ Add Row** แถวที่ 2: `50`, CAL-DMN-001, `49.99736`, `49.99778`, `49.99784`
   - ช่อง Remark ของ Ascending ปล่อยว่าง
7. กด **Show certificate text** ต้องเห็นกล่อง **Ascending** มีหกบรรทัดนี้ (ไม่มีสีแดง [unresolved]):
   ```
   MODE   Ascending
   RANGE  Ascending: 25-50 mm
   ENV    Ascending: Temperature 26.5 ± 0.1 °C
   RES    Machine Resolution: 0.01 mm
   LLV    The Lower Limit of Verification = r × 400 = 4 mm for class A
   REM    (ว่าง)
   ```
   26.5 = ค่าเฉลี่ย 26.45 ปัดครึ่งขึ้นเป็น 26.5 และ 0.1 = 26.5 − 26.4 (ระยะที่มากกว่า)
   ค่าเหล่านี้มาจาก test "owner check" ในไฟล์ phase64aCrossheadCertificateText.test.ts
8. **ห้ามกด Publish** ถ้าค่าใดไม่ตรง ให้แจ้งข้อความที่เห็นมาทั้งบรรทัด ไม่ต้องแก้ template เอง

## 8. git status

Before (pre-work): 24 ` M` + 32 `??` = 56 lines. The two fixtures and the 64A test were already `??`
(untracked, never committed), so editing them does not change their status line.

After: the same 56 lines plus two new `??` lines:

```
?? docs/PHASE_64A2_RESULT.md
?? src/services/__tests__/phase64a2CrossheadRunTemperatures.test.ts
```

Checked: 58 lines now (24 ` M`, 34 `??`); the 24 ` M` lines are the same files as before, and a diff of the
status taken after the new test against the final status shows only the RESULT line added.

Files touched by this phase: the two fixtures, the 64A test, the new test, this RESULT. No other file.

## 9. What in the prompt proved wrong or needs a note

1. **"git status = the four named src files + the RESULT" (Done when, Task 6).** git status cannot show this:
   the two fixtures and the 64A test are untracked (`??`) since Phase 63/64A, so their changes are invisible
   to `git status` and `git diff`, and the working tree already had 24 modified + 32 untracked files from
   earlier phases. What changes in git status is two new `??` lines (§8). The diff of the 64A test was made
   from a rebuilt original instead (§6), checked against the prompt's own byte counts.
2. **Line anchors in the 64A test** for b, c and d end two lines late (b is :206-233, c :237-248,
   d :252-264; the prompt's :235 / :250 / :265 are the next section's comment line). The starts are right;
   nothing depended on it.
3. **Baseline exit code.** The baseline suite's tests all passed but vitest exited 1 on one worker RPC
   timeout (§2), so "244 files / 4157 tests" is right but the run was not a clean exit 0.
4. Everything else checked out: the `ENV_TEMP` grep (no hit), every other line anchor in both fixtures and in
   the Force files, the expected strings (b, c, d, owner check all equal what the rule gives — c: mean 26.45
   in JS and in the engine's AVERAGE, ROUND → 26.5, MAX(0.0, 0.1) → 0.1; DS: mean 25.2, MAX(0.4, 0.2) → 0.4),
   and the spec §1/§7/§9 text (6 rounds per direction, "Temperature m ± v °C" as Force, all 6 rounds 26.4
   in §9).
