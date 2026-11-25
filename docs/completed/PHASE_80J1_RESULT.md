# Phase 80J1 — RESULT: Verification Report content and HTML file (pure code)

Date: 2026-11-23 · Model: Claude Opus 5.5 · Effort: High
Status: **built, all checks green.** Nothing in the app imports the new code yet (80J2 adds the button). Not committed.

## 1. Pre-work

| Check | Output |
|---|---|
| `git branch` | `* feature/trace-ui` (others: claude/phase-75-email-code-login-5aad3b, feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git rev-parse --short HEAD` | `4cf4cb4` (as expected) |
| `git worktree list` | `C:/Users/seela/Desktop/LIMS-New 4cf4cb4 [feature/trace-ui]`; `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b 0a77e73 [claude/phase-75-email-code-login-5aad3b]` (the known leftover, left alone) |
| `git status --short` lines | **219** at pre-work (the prompt says 218; I did not find which line is the extra — the untracked prompt file itself is one candidate, not verified). 220 after this phase (+ the new test file; the two new files in `src/services/templateVerification/` sit in an already-untracked folder). |
| node processes | 34464 `npm run dev`; 11000 `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js`; the rest are the PDF-viewer MCP server (`npm-cache\_npx\...\server-pdf`). Nothing runs from LIMS-New-Backup. |

Worked only in `C:\Users\seela\Desktop\LIMS-New`.

## 2. Baseline

HEAD is 4cf4cb4 and the change list (files newer than `docs/completed/PHASE_80I3C_RESULT.md`, outside docs/) was **empty**:

```
(no output)
```

So the suite was not run first; the baseline is the previous RESULT's: **319 files / 5824 tests, 0 failed, tsc 0** (confirmed in PHASE_80I3C_RESULT.md:480).

## 3. Files created (LF only, 0 CR bytes each)

| File | Lines |
|---|---|
| A `src/services/templateVerification/verificationReportContent.ts` | 1204 |
| B `src/services/templateVerification/verificationReportHtml.ts` | 295 |
| C `src/services/__tests__/phase80j1VerificationReport.test.ts` | 620 |

No existing file was edited. After the phase, the change list above shows exactly these three files.
A imports only `src/types`, `src/modules/recorder/formula`, `src/services/templateVerification/*`; B imports only A. Neither imports `src/services/validationReport/` or `TemplateValidationPage.tsx`. No `new Date()` without an argument, no `Date.now`, no `Math.random`.

## 4. Exports and the content shape

A: `buildVerificationReportContent(input)`, `verificationReportFileName(record)` (`${record.id}_verification-report.html`), `VerificationReportInput` (exactly the prompt's fields), `VerificationReportContent` and its part types, plus helpers used by B and the tests: `conditionTexts(item, labels)`, `formulaNameLabels(template)`, `readNameOf(name, template)`, `reportDate(date)`, `safeDrawing(url)`, `stepListText(nos)`, `PENDING_TEXT`, `DRAFT_MARK_TEXT`.
B: `buildVerificationReportHtml(content)`, `escapeHtml(text)`, `relativeDifferenceHtml(value)`.

`VerificationReportContent` (plain data; every date already a `YYYY-MM-DD HH:mm` string; JSON round-trips, tested):

- top: `title, fileName, recordId, draftMark, draftText, watermark, supersededLine, printed {label,text}, company, pendingText`
- `identification` — `fields: {label, text|null}[]` (null = pending): record no., template, version, issue, procedure, CP code, requirement, acceptance criterion (from the stored JSON), calculator, scope, totals, Platform Validation Report, status
- `testData` — statement, `notLocked`, fields (locked at/by, sample confirmed at/by, sets with no step), `sets[]` (`values` table of non-row leaves + one table per direction, `leafCount`), `edits` table
- `cpConfirmation` — `items[]` in inventory order: kind, name, formula, decimals, `latest` (null = pending), `earlier[]`
- `formulaSteps` — intro, `pending`, `steps[]`: stepNo, setId, direction, row, name, formula, functions, **`result` (null when the step has no hand value)** holding inputs, aggregates (values only), branches, app value, hand value, relative difference, agree, evidence, entered by/at
- `coverage` — totals, `complete`, `pending`, `items[]` (name, steps, conditions {no, text, trueSteps, falseSteps}) — empty unless every step has a hand value
- `mismatches` — corrections table, disagreeing steps, `none`
- `notCovered` — the two V4 statements
- `conclusion` — text (null = pending), details, problem (from `storedConclusion`)
- `signatures` — prepared / approved blocks: signed, drawing (png/jpeg data URL or null), name, position, date

## 5. Task 1 — G1-G8 (all pass)

| Test | Result |
|---|---|
| G1 | Force **103 steps / 57 items**, E2309 **77 / 46**, E2658 **60 / 45**. For every step: app value = `appShown`, hand value = latest `valueText`, relative difference and agree = `stepResults`'s `comparison`. Every leaf of every plan set printed once (`= editableLeaves(...).length`). Force wrong value `12345` then correction: section 6 row `[step, 12345, corrected, reason, "Somchai Preparer · 2026-11-23 09:15"]`, section 4 shows the corrected value, agree. |
| G2 | k = 5, all three fixtures: steps > 5 have `result: null` and exactly the 8 keys stepNo/setId/direction/row/name/formula/functions/result; `"appValue"`, `"inputs"`, `"aggregates"`, `"branches"` each appear exactly 5 times in the steps JSON; coverage `complete false`, `items []`, totals `… entered 5 / N` + "แสดงเมื่อกรอกครบทุกขั้น / shown once every step has a hand value". |
| G3 | Every condition's printed source parses (`parseExpression`) to the app's condition node, positions ignored (functions checked against `parseFunctionDefinition(customFunctionToSource(fn)).body`). Counts **Force 36 + 16 = 52, E2309 20 + 22 = 42, E2658 4 + 17 = 21** — match the planner measurement. |
| G4 | Full records: every key of `allBranchKeys` appears exactly once (item order × condition index × true/false), with exactly the steps whose `outcomes` hold it; each item's steps = steps whose covers hold it; printed condition texts = `conditionTexts(...).readable`. |
| G5 | draft / prepared → `draftMark` true, approved → false; correctionNo 3 → "แก้ไขครั้งที่ 2 / Correction 2" with its reason and supersedes id; `supersededBy` → the line (null without it); `planJson` null → sections 4 and 5 "รอกรอก — ข้อมูลทดสอบยังไม่ล็อก / Pending — test data not locked", stored sets shown and marked not locked, no throw; `cpCode` null → pending. |
| G6 | Stored conclusion `{stepsDisagree:[7], allAgree:false}` while `conclusionOf` says all agree → report says "ไม่ตรงกัน / Do not agree", step 7; unreadable JSON → no text, the problem sentence. |
| G7 | Every unlabelled read name in the three full plans has a table name (list below). |
| G8 | Same input twice → deep-equal; JSON round trip equal; no `MOCK-`, `seed`, `fixture`, `/\b(V|R)\d{1,3}\b|ADR-/`, `itemKey`, `\buid\b` in `JSON.stringify(content)` (full approved and 5-step drafts, all three fixtures). **No exception was needed** (no user-typed data tripped it). |

G7 names (one table in A: fixed names + patterns; round / input / direction / record-standard labels come from the template):

| Fixture | Name | Short name |
|---|---|---|
| Force | STD_C0 … STD_C5 | สัมประสิทธิ์เครื่องมาตรฐาน C0 … C5 / Std coefficient C0 … C5 |
| Force | STD_TO_N | ตัวแปลงหน่วยของเครื่องมาตรฐานเป็นนิวตัน / Std unit to N |
| Force | REPORT_TO_N | ตัวแปลงหน่วยรายงานผลเป็นนิวตัน / Report unit to N |
| Force | REC_REV | ข้อมูลประจำใบบันทึก Customer requested reverse run 3′ (ติ๊ก = 1) / Record input Customer requested reverse run 3′ (ticked = 1) |
| Force, E2309, E2658 | UUC_RES | ความละเอียดของเครื่องที่สอบเทียบ / UUC resolution |
| Force | UUC_TO_N | ตัวแปลงหน่วยของเครื่องที่สอบเทียบเป็นนิวตัน / UUC unit to N |
| Force | DIR_IS_T | กำลังคำนวณทิศทาง Tension (ใช่ = 1) / Direction is Tension (yes = 1) |
| Force | DIR_IN_Z1, Z2, Z3 | ค่าที่กรอกของทิศทาง Zero after Run n / Direction input Zero after Run n |
| Force | ENV_TEMP_R1 … R16 | อุณหภูมิ {round label} / Temperature, {round label}: R1 "Tension Run 1 start", R2 "… Run 1 end" … R6 "Tension Run 3 end", R7 / R8 "Tension Run 3′ start / end", R9-R14 "Compression Run 1 start" … "Compression Run 3 end", R15 / R16 "Compression Run 3′ start / end" (no label → "อุณหภูมิรอบที่ n / Temperature, round n") |
| all three | STD_K1 … STD_K4 | ค่าคงที่ของเครื่องมาตรฐาน kn / Std constant kn |
| E2658 | RSTD_SW_K1 … K3 | ค่าคงที่ kn ของ Stopwatch / Stopwatch constant kn |

(The table also holds STD_UCAL, STD_RESOLUTION, UUC_UNIT, DIR_NAME, DIR_UNIT, REMARK, unused by these plans.) Read sources in plain words: std / rstd / env / rec / dir / uuc → "(test data)", `*_TO_N` → "ค่าแปลงหน่วย / Unit conversion", a formula column or summary → "ค่าจากแอป / App value", an input column → "ข้อมูลทดสอบ / Test data".

## 6. Task 2 — H1-H5 (all pass)

| Test | Result |
|---|---|
| H1 | The nine `<h2>` V4 headings present and in order; banner + `.wm` mark only for draft / prepared; superseded line (`class="sup"`) only when given, above section 1; starts `<!DOCTYPE html>\n<html lang="th"><head><meta charset="utf-8">`; `@page{size:A4…}`. |
| H2 | A column label, a text-step hand value, a correction reason and a user name holding `<b>&"'x` all come out as `&lt;b&gt;&amp;&quot;&#39;x`; the raw string never appears; no `<script` anywhere (a user name holding `<script>` included). |
| H3 | Drawings `javascript:alert(1)` and `data:text/html,<script>…` are not in the file; a png data URL is, as `<img class="sig" src="data:image/png;base64,…">`. |
| H4 | Same content (and its JSON copy) twice → the same string; no `http://`, `https://`, `<script`, `MOCK-`. Relative difference: 0 → `0`, null → `—`, 1.234e-9 → `1.2 × 10<sup>−9</sup>`. |
| H5 | `printedAt` 2026-11-23T06:30:00Z prints `2026-11-23 13:30`. |

Print rules: `@page{size:A4;margin:12mm}`; `.step` has `page-break-inside:avoid; break-inside:avoid`; `thead{display:table-header-group}` (every data table has a `<thead>`); `.wm` is `position:fixed`. Whether Chrome repeats the mark on every printed page is the owner's check (Done-when 2); not verified here.

Visual spot-check (scratchpad sample, not in docs/): Force section 5 rows for `poly` (2, 3, 4, 61) and `cls` (13, 67, 71, 73, 100; condition 1 true 67, false 13, 71, 73, 100) are identical to V4 lines 1309-1310.

## 7. Final checks

| Command | Result | Exit |
|---|---|---|
| `npx vitest run src/services/__tests__/phase80j1VerificationReport.test.ts` | 1 file / 28 tests passed | 0 |
| `npx vitest run --reporter=dot` (whole suite) | **320 files passed / 5852 tests passed / 0 failed** (baseline 319 / 5824 + this file, 28 tests) | 0 |
| `npx tsc --noEmit` | no output | **0** |
| `npm run build` | not run (not required: new files only, nothing imports them) | — |

## 8. Deviations and errors found in the prompt

Errors / conflicts in the prompt:
1. **V4 section-4 wording vs rule 4.** V4 line 252 says "App values are shown at full precision"; rule 4 requires the app value as `shownValue` (12 significant digits, V73). Printing the V4 sentence would be false, so the intro says "ค่าที่ใช้คำนวณแสดง 12 เลขนัยสำคัญ / Values are shown at 12 significant digits" (rest of the sentence unchanged). The comparison itself still uses the full stored value (relative difference 0 for a full-precision hand value). Owner to confirm the wording.
2. **Names of signers.** "Names: people through input.userName", but each signature stores the name frozen at signing (`signerName`, like `signerPosition`). Section 9 prints the stored `signerName`, falling back to `userName(signedByUid)` when it is empty. All other people (locked by, confirmed by, entered by, edited by) go through `userName`. Owner to confirm.
3. Minor anchor: the page's name function is `TemplateVerificationPage.tsx:217-222` (216 is its comment). Status count 219, not 218 (section 1).

Deviations (choices the prompt left open):
4. **Condition texts of functions.** The inventory's ternary positions for a function refer to `customFunctionToSource(fn)` (body on line 2), which lives in `src/services/recorderTemplateValidation.ts` — outside what A may import. A parses the stored expression itself, checks the count equals the inventory's (throws otherwise), and finds `if` / `else` with `tokenize`. G3 checks the result against the app's own parse (`parseFunctionDefinition(customFunctionToSource(fn))`).
5. **Round names** for `ENV_TEMP_R{n}`: `environmentRoundName` is in `src/services/recordEnvironment.ts` (not importable); A reads the same rule from the template (round label, else "round n").
6. **Mock standards**: named "เครื่องมาตรฐานสมมติ n (direction labels) / Mock standard n (direction labels)" per set (n = order in the set's standards; a record standard gets its declared label, e.g. Stopwatch). Applied to row standard cells, standard leaves' places, record-standard picks and set edits; a final pass replaces any other `MOCK-…` text.
7. **Section 2 layout**: row cells are in the direction tables, every other leaf (set id, UUC, record inputs, temperatures, standards, direction inputs, report unit, rows-added-for) in one place / value table; together = every leaf once. "Rows added for" values are printed as readable condition outcomes, not raw keys. A set's line "Steps using this set: n (a–b)" was added (V4 has that column).
8. **Section 3 layout**: V4 lines 188-249 were not to be read, so section 3 is one block per formula (kind, formula, decimals, result, CP clause, description, note, reason, confirmed by / date, earlier confirmations). The owner's look check covers it. `decimalsText` is English only; A prefixes a Thai rendering.
9. **Section 4, a step without a hand value** prints formula and functions, then pending for hand value / relative difference / result / evidence / entered by — no app value, values put in, aggregates or outcomes.
10. **Totals** in section 5 when complete: "Formulas checked x / y · condition outcomes checked x / y · not covered: none" from the plan's covers (V4 wording). Before the lock, section 1 totals say steps come "once the test data is locked".
11. The **company logo** is printed only if it is a png / jpeg data URL (same rule as drawings); an empty name / address / logo prints nothing; all three empty → no header block.
12. Read the V4 file's `<h2>` lines with one grep (all nine headings) to print section 3's heading exactly; no other V4 lines beyond those listed.

## 9. What 80J2 needs

- Load for the record: **all `entries`** and **all `cpConfirmations`** (subcollections, every n — the report shows corrections and earlier confirmations), the **user list** for `userName` (the page's function: display name → first + last → e-mail → uid; '—' for null), the **company** (name, address, logo as a png / jpeg data URL — a logo URL must be fetched and turned into a data URL first, or it is not printed), **`cpCode`** (V111: typed by the approver, to be stored in 80J2), **`supersededBy`** (the newer correction record of the same version whose `supersedes` is this id: `{id, correctionNo}`), and `printedAt` (the click time — the only place a clock is read).
- Then `buildVerificationReportHtml(buildVerificationReportContent(input))` and download it as a `text/html;charset=utf-8` Blob named `verificationReportFileName(record)`.
- Any user who can open the page may print it (V108); a draft / prepared record prints with the draft banner and mark.
- Owner checks (Done-when 2): planner builds the two Force samples into docs/, owner prints to PDF in Chrome and compares with V4 (draft mark on every page; items 1, 2 and 8 above).
